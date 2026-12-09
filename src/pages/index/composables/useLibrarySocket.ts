import { ref, computed, type ComputedRef, type Ref } from 'vue';
import { isSceneId, type SceneId } from 'src/pages/index/sceneRemotes';
import { backendApiUrl, backendWsUrl } from 'src/utils/backendUrl';
import type { QVueGlobals } from 'quasar';
import { useLocale, type LocaleKey } from 'src/composables/useLocale';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { usePomodoroStore } from 'src/stores/pomodoro';
import { SHOP_ITEM_EMOJI, type ShopItemId } from 'src/pages/index/pixel/pixelWorld';
import {
  clampOccupancy,
  getFloorLoadPercent as getFloorLoadPercentHelper,
} from 'src/pages/index/functions/uiHelpers';
import {
  fetchFloorTrafficAction,
  type FloorHeat,
  type FloorTrafficDto,
} from 'src/pages/index/actions/floorTrafficActions';
import { fetchSeatSnapshotAction, type SeatSnapshotItem } from 'src/pages/index/actions/seatSnapshotActions';
import { fetchWebSocketTokenAction } from 'src/pages/index/actions/webSocketTokenActions';
import { useAccount } from 'src/composables/useAccount';

const DEFAULT_FLOOR_CAPACITY = 288;
const TOKEN_RETRY_DELAYS_MS = [2000, 5000, 10000];
const DEFAULT_ZONE_CAPACITY = 104;
const FLOOR_POLL_INTERVAL_ACTIVE_MS = 8000;
const FLOOR_POLL_INTERVAL_BACKGROUND_MS = 30000;
const WS_HEARTBEAT_INTERVAL_MS = 25000;
const WS_RECONNECT_DELAY_MS = 3000;

export interface Zone {
  id: string;
  name: string;
  description: string;
  capacity: number;
  occupancy: string;
}

export interface Reader {
  userId: string;
  // 分頁專屬 id：同一個 userId 開兩個分頁、各自入座不同座位時，
  // 用這個欄位分辨是「哪一個分頁的座位」，避免互相覆蓋彼此的紀錄。
  sessionId?: string;
  displayName: string;
  seatId?: string;
  state: '專注' | '休息' | '待命';
  // 自己挑的角色顏色（調色盤編號）；沒挑過就依名字決定
  hair?: number;
  shirt?: number;
  body?: number;
  acc?: number;
  // 開了勿擾：不想被打招呼
  dnd?: boolean;
  // 名牌小卡：今天專注幾分鐘、連續幾天
  todayMin?: number;
  streak?: number;
}

// 從 JOIN／MOVE／SYNC_ALL 的 payload 讀出外觀與勿擾
function readerExtras(payload: Record<string, unknown> | undefined): Pick<Reader, 'hair' | 'shirt' | 'body' | 'acc' | 'dnd' | 'todayMin' | 'streak'> {
  const int = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : undefined);
  const hair = int(payload?.hair);
  const shirt = int(payload?.shirt);
  const body = int(payload?.body);
  const acc = int(payload?.acc);
  const todayMin = int(payload?.todayMin);
  const streak = int(payload?.streak);
  return {
    ...(hair === undefined ? {} : { hair }),
    ...(shirt === undefined ? {} : { shirt }),
    ...(body ? { body } : {}),
    ...(acc ? { acc } : {}),
    ...(payload?.dnd === true ? { dnd: true } : {}),
    ...(todayMin === undefined ? {} : { todayMin }),
    ...(streak === undefined ? {} : { streak }),
  };
}

export type SeatSnapshotMap = Record<
  string,
  {
    status: string;
    userId?: string;
    username?: string;
  }
>;

// Zone IDs (A/B/C/D) and their Chinese names are hardcoded on the backend
// (COMEANC13-backend library_handler.go zoneDefs) and stable across floors,
// so we key the display translation off the zone ID rather than matching on
// the backend-supplied name text.
const zoneLocaleMap: Record<string, { name: Record<LocaleKey, string>; description: Record<LocaleKey, string> }> = {
  A: {
    name: { 'zh-TW': '靜謐森林', 'en-US': 'Quiet Forest' },
    description: { 'zh-TW': '完全靜音深度專注', 'en-US': 'Silent, deep-focus zone' },
  },
  B: {
    name: { 'zh-TW': '城市咖啡', 'en-US': 'City Café' },
    description: { 'zh-TW': '環境音輕柔交流', 'en-US': 'Soft ambient sound, casual chat okay' },
  },
  C: {
    name: { 'zh-TW': '深海艙', 'en-US': 'Deep Sea Cabin' },
    description: { 'zh-TW': '封閉式專注座艙', 'en-US': 'Enclosed, cabin-style focus pod' },
  },
  D: {
    name: { 'zh-TW': '圖書館', 'en-US': 'Library' },
    description: { 'zh-TW': '書牆環繞的經典自習室', 'en-US': 'Classic study hall lined with bookshelves' },
  },
};

// 場景裡打招呼用的表情，跟後端 allowedEmotes 同一份清單
export const EMOTE_IDS = ['wave', 'cheer', 'coffee', 'thumbs'] as const;
// 悄悄話：點別人名牌送的固定句子（跟後端 allowedWhispers 對好）
export const WHISPER_IDS = ['hi', 'focus', 'cheer', 'break', 'thanks', 'night'] as const;
export type WhisperId = (typeof WHISPER_IDS)[number];
// 名牌小卡要的資料（站著的人、座位上的人都有這些欄位）
export interface ProfilePerson {
  displayName: string;
  userId?: string | undefined;
  state?: Reader['state'] | undefined;
  dnd?: boolean | undefined;
  todayMin?: number | undefined;
  streak?: number | undefined;
}
// 好友邀請一起專注：伺服器補上邀請人在哪（room、scene、x、y、home）；base／left 是對方番茄鐘的秒數
export interface IncomingInvite {
  fromUserId: string;
  name: string;
  room: string;
  scene: string;
  x: number;
  y: number;
  home: '' | 'own' | 'other';
  // home = 'other' 而我也進得去那個家：屋主的好友代碼
  homeCode: string;
  base: number;
  left: number;
  running: boolean;
  at: number;
}

export interface IncomingWhisper {
  fromUserId: string;
  name: string;
  phrase: WhisperId;
  at: number;
}
// 一起看 YouTube：同房間別人分享的影片（stop＝他停止分享了）
export interface IncomingWatch {
  key: string;
  fromUserId: string;
  name: string;
  videoId: string;
  t: number;
  playing: boolean;
  stop: boolean;
  // 家裡（自己家或朋友家）的邀請：後端只送給同一個家的人
  home: boolean;
  at: number;
}
export interface WatchState {
  videoId: string;
  t: number;
  playing: boolean;
}
export type EmoteId = (typeof EMOTE_IDS)[number];

export function isEmoteId(value: unknown): value is EmoteId {
  return typeof value === 'string' && (EMOTE_IDS as readonly string[]).includes(value);
}

export interface SeatEmote {
  // 送的人：站著的話用 senderKey 找到他在地圖上的位置，坐著就用座位
  senderKey: string;
  seatId?: string;
  emote: EmoteId;
  at: number;
}

export type RemoteVehicle = 'bike' | 'cart' | 'boat';

// 同房間其他人站著（或騎車）時的位置，以格為單位
export interface RemotePlayer {
  key: string;
  // 同一個人（同一個瀏覽器）可能有好幾個分頁、或重新整理前留下的舊連線
  userId: string;
  displayName: string;
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  moving: boolean;
  vehicle?: RemoteVehicle;
  lying?: boolean;
  // 躺在地板上（不是躺椅或懶骨頭）
  floor?: boolean;
  // 在家裡的浴缸泡澡
  bath?: boolean;
  // 手上拿著的夜市小吃
  item?: ShopItemId;
  // 在 F1 賽車場／環河公園（沒有的話在主地圖）；在 F1 開車時 car＝true、angle 是車頭方向
  scene?: SceneId;
  car?: boolean;
  angle?: number;
  // 開 F1 時選的塗裝（f1Car.ts 的 LIVERIES）
  livery?: number;
  hair?: number;
  shirt?: number;
  body?: number;
  acc?: number;
  dnd?: boolean;
  todayMin?: number;
  streak?: number;
  state?: Reader['state'];
  // 收到的時間，太久沒更新就當作離開了
  at: number;
}

export interface MyPosition {
  x: number;
  y: number;
  facing: RemotePlayer['facing'];
  moving: boolean;
  vehicle?: RemoteVehicle | 'f1';
  lying?: boolean;
  pose?: 'floor' | 'bath';
  scene?: SceneId;
  angle?: number;
  livery?: number;
  item?: ShopItemId;
  hidden?: boolean;
}

// 後端傳的是 FOCUS／READY／BREAK，這裡換成 Reader 用的中文狀態
export function toReaderState(raw: unknown, fallback: Reader['state']): Reader['state'] {
  if (raw === 'FOCUS' || raw === '專注') return '專注';
  if (raw === 'BREAK' || raw === '休息') return '休息';
  if (raw === 'READY' || raw === '待命') return '待命';
  return fallback;
}

export function normalizeSeatId(seatId?: string | null) {
  if (!seatId) return '';
  const value = seatId.trim();
  const matched = value.match(/^(\d+)-?([A-Za-z])-?(\d{1,3})$/);
  if (!matched) return value;

  const [, floorRaw = '0', zoneRaw = 'A', indexRaw = '0'] = matched;
  return `${Number(floorRaw)}-${zoneRaw.toUpperCase()}-${indexRaw.padStart(2, '0')}`;
}

export function buildSeatId(floor: number, zoneId: string, index: number) {
  return `${floor}-${zoneId.toUpperCase()}-${String(index).padStart(2, '0')}`;
}

interface UseLibrarySocketOptions {
  userId: Ref<string>;
  sessionId: string;
  displayName: Ref<string>;
  currentFloor: Ref<number>;
  activeZoneId: Ref<string>;
  selectedSeatId: Ref<string | null>;
  isLoading: Ref<boolean>;
  quasar: QVueGlobals;
  onSelfLeave: () => void;
  onSeatStolen: () => void;
  debugSeatIdSync: boolean;
}

/**
 * Owns everything about talking to the library backend: floor/zone traffic
 * polling, the seat snapshot REST call, and the WebSocket connection
 * (token fetch, connect, reconnect-with-backoff, heartbeat, and the
 * SYNC_ALL/JOIN/MOVE/LEAVE/ERROR message handlers that keep `readers` and
 * `seatSnapshotMap` in sync). IndexPage.vue still orchestrates *when* to
 * call `reconnectRoomSession`/`stopWebSocketConnection` (floor/zone change,
 * page leave, mount) — this composable is the toolbox, not the scheduler.
 */
export function useLibrarySocket(options: UseLibrarySocketOptions) {
  const { t, locale } = useLocale();
  const { session: accountSession } = useAccount();
  const {
    userId,
    sessionId,
    displayName,
    currentFloor,
    activeZoneId,
    selectedSeatId,
    isLoading,
    quasar: $q,
    onSelfLeave,
    onSeatStolen,
    debugSeatIdSync,
  } = options;

  const floorHeatData = ref<FloorHeat[]>([]);
  const floorMetaData = ref<FloorTrafficDto[]>([]);
  const readers = ref<Reader[]>([]);
  const seatSnapshotMap = ref<SeatSnapshotMap>({});

  let socket: WebSocket | null = null;
  let floorHeatTimer: number | null = null;
  let reconnectTimer: number | null = null;
  let heartbeatTimer: number | null = null;
  let connectionVersion = 0;
  let socketCloseWasIntentional = false;
  // 同一個帳號在別的裝置／分頁連上了，這條被伺服器關掉（4001）：不自己重連，等使用者按「在這裡繼續」
  const replaced = ref(false);

  const roomID = computed(() => `${currentFloor.value}-${activeZoneId.value}`);

  function logSeatIdNormalization(
    source: string,
    rawSeatId: string | undefined | null,
    normalizedSeatId: string,
    meta?: Record<string, unknown>,
  ) {
    if (!debugSeatIdSync) return;
    console.log('[SeatSync]', { source, rawSeatId, normalizedSeatId, ...meta });
  }

  function getUniqueZoneOccupancy(zoneId: string) {
    const uniqueUsers = new Set<string>();
    readers.value.forEach((reader) => {
      if (!reader.userId || !reader.seatId) return;
      if (normalizeSeatId(reader.seatId).startsWith(`${currentFloor.value}-${zoneId}-`)) {
        uniqueUsers.add(reader.userId);
      }
    });
    return uniqueUsers.size;
  }

  const floorZones: ComputedRef<Zone[]> = computed(() =>
    (floorMetaData.value.find((floor) => floor.floor === currentFloor.value)?.zones || []).map(
      (zoneMeta) => {
        const zoneId = zoneMeta.zone || 'A';
        const zoneLocale = zoneLocaleMap[zoneId];
        const zoneName = zoneLocale?.name[locale.value] || zoneMeta.name || `Zone ${zoneId}`;
        const zoneDescription = zoneLocale?.description[locale.value] || t.value.common.customZone;
        const zoneCapacity =
          typeof zoneMeta.capacity === 'number' && zoneMeta.capacity > 0
            ? zoneMeta.capacity
            : DEFAULT_ZONE_CAPACITY;

        const occupiedFromApi =
          typeof zoneMeta.occupancy === 'number'
            ? clampOccupancy(zoneMeta.occupancy, zoneCapacity)
            : null;
        const occupiedFallback = getUniqueZoneOccupancy(zoneId);
        const occupied = occupiedFromApi ?? occupiedFallback;

        return {
          id: zoneId,
          name: zoneName,
          description: zoneDescription,
          capacity: zoneCapacity,
          occupancy: `${occupied}/${zoneCapacity}`,
        };
      },
    ),
  );

  const currentZone = computed<Zone | undefined>(() =>
    floorZones.value.find((z) => z.id === activeZoneId.value),
  );

  const isMe = (id: string) => id === userId.value;
  const getMateAtSeat = (seatId: string) =>
    readers.value.find(
      (r) => normalizeSeatId(r.seatId) === normalizeSeatId(seatId) && !isMe(r.userId),
    );

  function updateCurrentFloorHeatByReaders() {
    const roomOccupied = getUniqueZoneOccupancy(activeZoneId.value);

    floorMetaData.value = floorMetaData.value.map((floor) => {
      if (floor.floor !== currentFloor.value) return floor;

      const zones = (floor.zones || []).map((zone) => {
        if (zone.zone !== activeZoneId.value) return zone;
        const zoneCapacity =
          typeof zone.capacity === 'number' && zone.capacity > 0 ? zone.capacity : DEFAULT_ZONE_CAPACITY;
        const occupancy = clampOccupancy(roomOccupied, zoneCapacity);
        return {
          ...zone,
          occupancy,
          available: Math.max(0, zoneCapacity - occupancy),
        };
      });

      const floorCapacity =
        typeof floor.capacity === 'number' && floor.capacity > 0 ? floor.capacity : DEFAULT_FLOOR_CAPACITY;
      const floorOccupancy = zones.reduce((sum, zone) => {
        const zoneOcc = typeof zone.occupancy === 'number' ? zone.occupancy : 0;
        return sum + zoneOcc;
      }, 0);

      return {
        ...floor,
        zones,
        occupancy: clampOccupancy(floorOccupancy, floorCapacity),
        available: Math.max(0, floorCapacity - floorOccupancy),
      };
    });

    floorHeatData.value = floorHeatData.value.map((item) => {
      if (item.floor !== currentFloor.value) return item;
      const floorMeta = floorMetaData.value.find((floor) => floor.floor === item.floor);
      const occupancy =
        typeof floorMeta?.occupancy === 'number'
          ? clampOccupancy(floorMeta.occupancy, item.capacity)
          : item.occupancy;
      return { floor: item.floor, occupancy, capacity: item.capacity };
    });
  }

  function normalizeSeatSnapshot(snapshot: SeatSnapshotItem[]) {
    const nextSeatMap: SeatSnapshotMap = {};
    const nextReaders: Reader[] = [];

    snapshot.forEach((seat) => {
      const normalizedSeatId = normalizeSeatId(seat.seatId);
      logSeatIdNormalization('snapshot', seat.seatId, normalizedSeatId, {
        status: seat.status,
        userId: seat.userId,
        username: seat.username,
      });
      if (!normalizedSeatId) return;

      nextSeatMap[normalizedSeatId] = {
        status: seat.status,
        ...(seat.userId ? { userId: seat.userId } : {}),
        ...(seat.username ? { username: seat.username } : {}),
      };

      if (seat.userId && seat.status !== 'AVAILABLE') {
        nextReaders.push({
          userId: seat.userId,
          displayName: seat.username || seat.userId,
          seatId: normalizedSeatId,
          state: seat.status === 'FOCUS' ? '專注' : seat.status === 'READY' ? '待命' : '休息',
        });
      }
    });

    seatSnapshotMap.value = nextSeatMap;
    readers.value = nextReaders;
  }

  async function fetchSeatSnapshot() {
    try {
      const apiBaseUrl = backendApiUrl();
      const wsBaseUrl = backendWsUrl();
      const snapshot = await fetchSeatSnapshotAction({
        roomID: roomID.value,
        ...(apiBaseUrl ? { apiBaseUrl } : {}),
        ...(wsBaseUrl ? { wsBaseUrl } : {}),
      });
      if (!snapshot) return;

      normalizeSeatSnapshot(snapshot.seats);
      updateCurrentFloorHeatByReaders();
    } catch {
      // ignore seat snapshot failures and continue with websocket sync
    }
  }

  function getFloorLoadPercent(floor: FloorHeat) {
    return getFloorLoadPercentHelper(floor);
  }

  async function fetchFloorTraffic() {
    try {
      const apiBaseUrl = backendApiUrl();
      const wsBaseUrl = backendWsUrl();
      const result = await fetchFloorTrafficAction({
        defaultFloorCapacity: DEFAULT_FLOOR_CAPACITY,
        ...(apiBaseUrl ? { apiBaseUrl } : {}),
        ...(wsBaseUrl ? { wsBaseUrl } : {}),
      });
      if (!result) return;

      floorHeatData.value = result.normalized.map((item) => ({
        floor: item.floor,
        occupancy: item.occupancy,
        capacity: item.capacity,
      }));

      floorMetaData.value = result.floors;

      if (!floorHeatData.value.some((f) => f.floor === currentFloor.value) && floorHeatData.value.length) {
        currentFloor.value = floorHeatData.value[0]!.floor;
      }

      if (!floorZones.value.some((zone) => zone.id === activeZoneId.value) && floorZones.value.length) {
        activeZoneId.value = floorZones.value[0]!.id;
      }
    } catch {
      // API 端點未就緒時維持現有畫面，不中斷互動
    }
  }

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function clearHeartbeatTimer() {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function stopWebSocketConnection(intentional = true) {
    socketCloseWasIntentional = intentional;
    clearReconnectTimer();
    clearHeartbeatTimer();

    if (socket) {
      const currentSocket = socket;
      socket = null;
      try {
        currentSocket.close();
      } catch {
        // ignore
      }
    }
  }

  function startHeartbeat() {
    clearHeartbeatTimer();
    heartbeatTimer = window.setInterval(() => {
      if (socket?.readyState !== WebSocket.OPEN) return;
      // 分頁在背景時畫面迴圈不跑、不會送位置：靠這裡保持別人看得到你（別人那邊 45 秒沒消息就把你拿掉）
      if (Date.now() - lastPosSentAt > 15_000) resendPosition();

      socket.send(
        JSON.stringify({
          type: 'HEARTBEAT',
          userId: userId.value,
          sessionId,
          roomID: roomID.value,
          timestamp: Date.now(),
        }),
      );
    }, WS_HEARTBEAT_INTERVAL_MS);
  }

  async function requestWebSocketToken() {
    try {
      const apiBaseUrl = backendApiUrl();
      const wsBaseUrl = backendWsUrl();
      if (import.meta.env.DEV) {
        console.log('[WS Token Request] Config:', {
          apiBaseUrl: apiBaseUrl || '(not set)',
          wsBaseUrl: wsBaseUrl || '(not set)',
          roomID: roomID.value,
          userId: userId.value,
        });
      }
      return await fetchWebSocketTokenAction({
        roomID: roomID.value,
        userId: userId.value,
        ...(apiBaseUrl ? { apiBaseUrl } : {}),
        ...(wsBaseUrl ? { wsBaseUrl } : {}),
        clientNonce: `${userId.value}-${Date.now()}`,
        // 登入的帳號（g_…）帶 session：伺服器核對後才記全服排行的專注時間
        ...(userId.value.startsWith('g_') && accountSession.value ? { authToken: accountSession.value } : {}),
      });
    } catch (err) {
      console.error('[WS Token Request] Unexpected error:', err);
      return null;
    }
  }

  const playerPrefs = usePlayerPrefs();
  const pomodoro = usePomodoroStore();
  const myLook = () => ({
    hair: playerPrefs.value.hair,
    shirt: playerPrefs.value.shirt,
    body: playerPrefs.value.body,
    acc: playerPrefs.value.acc,
    dnd: playerPrefs.value.doNotDisturb,
    todayMin: Math.floor(pomodoro.todayFocusedSeconds / 60),
    streak: pomodoro.currentStreak,
  });

  // 別人在房間裡打的招呼（自己送的不會收到這裡）；場景用座位位置畫泡泡
  const lastEmote = ref<SeatEmote | null>(null);
  const lastWhisper = ref<IncomingWhisper | null>(null);
  const lastInvite = ref<IncomingInvite | null>(null);
  const lastWatch = ref<IncomingWatch | null>(null);
  const remotePlayers = ref<Record<string, RemotePlayer>>({});
  // 有新的人進房：場景要再送一次自己的位置，對方才看得到站著的你
  const peerJoinedAt = ref(0);
  const seatedItems = ref<Record<string, { item: ShopItemId; until: number }>>({});
  let lastConnectedRoom = '';

  // 最後一次要送的位置：連線還沒好時先記著，連上就補送；有人進房、或分頁在背景（畫面迴圈停了）時由這裡重送
  let lastPos: MyPosition | null = null;
  let lastPosSentAt = 0;
  function writePosition(pos: MyPosition): boolean {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(
      JSON.stringify({ type: 'POS', userId: userId.value, sessionId, payload: { ...pos, username: displayName.value, ...myLook() } }),
    );
    lastPosSentAt = Date.now();
    return true;
  }

  function sendPosition(pos: MyPosition) {
    lastPos = pos;
    writePosition(pos);
  }

  // 現在在誰的家（g_<id>，空的 = 不在家）：重連後要再報一次
  let homeOwner = '';
  // homeFocus：在家的書桌前專注（家裡沒有圖書館座位），伺服器靠這個幫登入的人計時
  let homeFocus = false;
  function writeHome(): void {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'HOME', userId: userId.value, sessionId, payload: { owner: homeOwner, ...(homeOwner && homeFocus ? { focus: true } : {}) } }));
  }
  function sendHomeFocus(on: boolean): void {
    if (on === homeFocus) return;
    homeFocus = on;
    if (homeOwner) writeHome();
  }
  function sendHome(owner: string): void {
    if (owner === homeOwner) return;
    homeOwner = owner;
    // 換家（或出門）：家裡的人先清掉，等新家的人報位置
    const rest: Record<string, RemotePlayer> = {};
    for (const [k, r] of Object.entries(remotePlayers.value)) if (r.scene !== 'home') rest[k] = r;
    remotePlayers.value = rest;
    writeHome();
  }

  // 站著的人才需要重送（坐下的那則 hidden 送過一次就好）
  function resendPosition() {
    if (lastPos && !lastPos.hidden) writePosition({ ...lastPos, moving: false });
  }

  // 從別的 App／分頁切回來：馬上報到一次，別人畫面上的 💤 就會消失
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') resendPosition();
    });
  }

  // 悄悄話：只送給 to 這個人（後端擋頻率、只收固定句子）
  function sendWhisper(to: string, phrase: WhisperId) {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'WHISPER', userId: userId.value, sessionId, payload: { to, phrase, username: displayName.value } }));
  }

  // 邀請好友一起專注（後端只讓好友收得到、10 秒一次）
  function sendInvite(to: string, timer: { base: number; left: number; running: boolean }): boolean {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify({ type: 'INVITE', userId: userId.value, sessionId, payload: { to, username: displayName.value, ...timer } }));
    return true;
  }

  // 一起看：分享自己在看的影片（state＝null 是停止分享）。後端只收影片 ID、秒數、播放狀態，換片至少隔 30 秒
  function sendWatch(state: WatchState | null): boolean {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    const payload = state ? { v: state.videoId, t: state.t, playing: state.playing, username: displayName.value } : { stop: true, username: displayName.value };
    socket.send(JSON.stringify({ type: 'WATCH', userId: userId.value, sessionId, payload }));
    return true;
  }

  function sendEmote(emote: EmoteId) {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: 'EMOTE', userId: userId.value, sessionId, payload: { emote } }));
  }

  function sendMove(seatId: string, state: string, username = displayName.value) {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(
      JSON.stringify({
        type: 'MOVE',
        userId: userId.value,
        sessionId,
        payload: { seatId, state, username, ...myLook() },
      }),
    );
  }

  function connectWebSocket(token: string, version: number) {
    const baseUrl = backendWsUrl() || 'ws://localhost:8080';
    // v=2：認得 4001（被取代就不重連）。背景分頁（看不到的）連線時標 passive：帳號已經在別處在線就讓自己被擋，不去踢正在用的那邊
    const passive = typeof document !== 'undefined' && document.visibilityState === 'hidden' ? '&passive=1' : '';
    const url = `${baseUrl}/api/v1/library/ws?floor=${currentFloor.value}&zone=${activeZoneId.value}&userId=${userId.value}&sessionId=${encodeURIComponent(sessionId)}&token=${encodeURIComponent(token)}&v=2${passive}`;

    if (import.meta.env.DEV) {
      console.log('[WS Connect] Connecting to:', url);
    }

    const currentSocket = new WebSocket(url);
    socket = currentSocket;

    currentSocket.onopen = () => {
      if (socket !== currentSocket || version !== connectionVersion) return;

      console.log('[WS Connect] Connected successfully');
      socketCloseWasIntentional = false;
      clearReconnectTimer();
      startHeartbeat();

      currentSocket.send(
        JSON.stringify({
          type: 'JOIN',
          userId: userId.value,
          sessionId,
          payload: {
            state: 'READY',
            username: displayName.value,
            seatId: selectedSeatId.value,
            ...myLook(),
          },
        }),
      );
      // 人在家裡：重連後再告訴伺服器一次在誰家（要先講，家裡的位置才送得到）
      if (homeOwner) writeHome();
      // 連線前送不出去的位置，連上就補送
      if (lastPos) writePosition(lastPos);

      isLoading.value = false;
    };

    currentSocket.onmessage = (event) => {
      if (socket !== currentSocket || version !== connectionVersion) return;

      try {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
          case 'SYNC_ALL': {
            const synchronizedReaders: Reader[] = [];
            Object.keys(msg.data).forEach((sid) => {
              const payload =
                typeof msg.data[sid] === 'string' ? JSON.parse(msg.data[sid]) : msg.data[sid];
              const normalizedSeatId = normalizeSeatId(payload.seatId);
              const readerUserId = payload.userId || sid;
              logSeatIdNormalization('ws:SYNC_ALL', payload.seatId, normalizedSeatId, {
                sessionId: sid,
                userId: readerUserId,
                username: payload.username || payload.name,
                state: payload.state,
              });
              synchronizedReaders.push({
                userId: readerUserId,
                sessionId: sid,
                displayName: payload.username || payload.name || readerUserId,
                ...(normalizedSeatId ? { seatId: normalizedSeatId } : {}),
                state: toReaderState(payload.state, '專注'),
                ...readerExtras(payload),
              });
            });
            readers.value = synchronizedReaders;
            // 同一個房間斷線重連：還在房間裡（快照有他）的人留在地圖上，不然對方在背景、沒馬上回報位置的話會突然不見；
            // 快照裡沒有的（斷線這段時間走掉的）拿掉。換房間的話 reconnectRoomSession 已經清空了
            const stillHere = new Set(Object.keys(msg.data));
            remotePlayers.value = Object.fromEntries(Object.entries(remotePlayers.value).filter(([key]) => stillHere.has(key)));
            const nextSeatMap: SeatSnapshotMap = {};
            synchronizedReaders.forEach((reader) => {
              if (!reader.seatId) return;
              nextSeatMap[normalizeSeatId(reader.seatId)] = {
                status: reader.state === '專注' ? 'FOCUS' : 'READY',
                userId: reader.userId,
                username: reader.displayName,
              };
            });
            seatSnapshotMap.value = nextSeatMap;
            updateCurrentFloorHeatByReaders();
            break;
          }

          case 'JOIN': {
            const joinKey = msg.sessionId || msg.userId;
            const joinIdx = readers.value.findIndex((r) => (r.sessionId || r.userId) === joinKey);
            const previousSeatId = joinIdx !== -1 ? readers.value[joinIdx]?.seatId : undefined;
            const normalizedJoinSeatId = normalizeSeatId(msg.payload?.seatId);
            logSeatIdNormalization('ws:JOIN', msg.payload?.seatId, normalizedJoinSeatId, {
              userId: msg.userId,
              sessionId: msg.sessionId,
              username: msg.payload?.username,
              previousSeatId,
            });
            const joinReader: Reader = {
              userId: msg.userId,
              sessionId: msg.sessionId,
              displayName: msg.payload?.username || msg.userId,
              ...(normalizedJoinSeatId ? { seatId: normalizedJoinSeatId } : {}),
              state: toReaderState(msg.payload?.state, '待命'),
              ...readerExtras(msg.payload),
            };

            if (joinIdx !== -1) readers.value[joinIdx] = joinReader;
            else readers.value.push(joinReader);

            if (joinReader.seatId) {
              if (previousSeatId && previousSeatId !== joinReader.seatId) {
                seatSnapshotMap.value[normalizeSeatId(previousSeatId)] = { status: 'AVAILABLE' };
              }
              seatSnapshotMap.value[joinReader.seatId] = {
                status: joinReader.state === '專注' ? 'FOCUS' : 'READY',
                userId: joinReader.userId,
                username: joinReader.displayName,
              };
            }

            if (msg.sessionId !== sessionId) {
              peerJoinedAt.value = Date.now();
              // 馬上告訴新來的人我站在哪（不用等畫面迴圈；分頁在背景也送得到）
              resendPosition();
            }

            if (msg.userId !== userId.value) {
              $q.notify({
                message: t.value.librarySocket.newReaderJoined(joinReader.displayName),
                color: 'amber-9',
                icon: 'sensors',
                position: 'top-right',
                timeout: 2500,
                classes: 'font-black tracking-tighter',
              });
            }
            updateCurrentFloorHeatByReaders();
            break;
          }

          case 'MOVE': {
            const isSomeoneElse = msg.userId !== userId.value;
            const normalizedIncomingSeatId = normalizeSeatId(msg.payload?.seatId);
            logSeatIdNormalization('ws:MOVE', msg.payload?.seatId, normalizedIncomingSeatId, {
              userId: msg.userId,
              sessionId: msg.sessionId,
              username: msg.payload?.username,
              state: msg.payload?.state,
            });
            const isTargetingMySeat = normalizedIncomingSeatId === normalizeSeatId(selectedSeatId.value);

            if (isSomeoneElse && isTargetingMySeat) {
              onSeatStolen();
              $q.notify({
                message: t.value.librarySocket.seatTakenBySomeoneWhileYouWereAway,
                color: 'negative',
                icon: 'priority_high',
                position: 'top',
                timeout: 2000,
                classes: 'font-black',
              });
            }

            const moveKey = msg.sessionId || msg.userId;
            const moveIdx = readers.value.findIndex((r) => (r.sessionId || r.userId) === moveKey);
            const moveReader: Reader = {
              userId: msg.userId,
              sessionId: msg.sessionId,
              displayName: msg.payload?.username || msg.userId,
              ...(normalizedIncomingSeatId ? { seatId: normalizedIncomingSeatId } : {}),
              state: toReaderState(msg.payload?.state, '專注'),
              ...readerExtras(msg.payload),
            };

            const previousSeatId = moveIdx !== -1 ? readers.value[moveIdx]?.seatId : undefined;
            if (moveIdx !== -1) readers.value[moveIdx] = moveReader;
            else readers.value.push(moveReader);

            if (previousSeatId && previousSeatId !== moveReader.seatId) {
              seatSnapshotMap.value[normalizeSeatId(previousSeatId)] = { status: 'AVAILABLE' };
            }

            if (moveReader.seatId) {
              seatSnapshotMap.value[moveReader.seatId] = {
                status: moveReader.state === '專注' ? 'FOCUS' : 'READY',
                userId: moveReader.userId,
                username: moveReader.displayName,
              };
            }

            updateCurrentFloorHeatByReaders();
            break;
          }

          // 有人進了我在的家：馬上告訴他我在哪
          case 'HOMEJOIN': {
            if (msg.sessionId !== sessionId) {
              // 家裡正在分享 YouTube 的人也要馬上報一次
              peerJoinedAt.value = Date.now();
              resendPosition();
            }
            break;
          }

          // 有人離開我在的家
          case 'HOMELEAVE': {
            const key: string = msg.sessionId || msg.userId;
            if (remotePlayers.value[key]) {
              const rest = { ...remotePlayers.value };
              delete rest[key];
              remotePlayers.value = rest;
            }
            break;
          }

          case 'LEAVE': {
            const leaveKey = msg.sessionId || msg.userId;
            const leavingReader = readers.value.find((r) => (r.sessionId || r.userId) === leaveKey);
            const vacatedSeatId = msg.seatId
              ? normalizeSeatId(msg.seatId)
              : leavingReader?.seatId
                ? normalizeSeatId(leavingReader.seatId)
                : '';
            logSeatIdNormalization('ws:LEAVE', msg.seatId, vacatedSeatId, {
              userId: msg.userId,
              sessionId: msg.sessionId,
            });
            if (vacatedSeatId) {
              seatSnapshotMap.value[vacatedSeatId] = { status: 'AVAILABLE' };
            }
            readers.value = readers.value.filter((r) => (r.sessionId || r.userId) !== leaveKey);
            if (seatedItems.value[leaveKey]) {
              const items = { ...seatedItems.value };
              delete items[leaveKey];
              seatedItems.value = items;
            }
            if (remotePlayers.value[leaveKey]) {
              const rest = { ...remotePlayers.value };
              delete rest[leaveKey];
              remotePlayers.value = rest;
            }
            updateCurrentFloorHeatByReaders();

            const isThisTabsSession = msg.sessionId ? msg.sessionId === sessionId : msg.userId === userId.value;
            if (isThisTabsSession) {
              onSelfLeave();
            }
            break;
          }

          case 'WHISPER': {
            const phrase: unknown = msg.payload?.phrase;
            if (typeof msg.userId !== 'string' || !(WHISPER_IDS as readonly unknown[]).includes(phrase)) break;
            const name = typeof msg.payload?.username === 'string' && msg.payload.username ? msg.payload.username : msg.userId;
            lastWhisper.value = { fromUserId: msg.userId, name, phrase: phrase as WhisperId, at: Date.now() };
            break;
          }

          case 'INVITE': {
            const p = msg.payload ?? {};
            if (typeof msg.userId !== 'string') break;
            const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
            lastInvite.value = {
              fromUserId: msg.userId,
              name: typeof p.username === 'string' && p.username ? p.username : msg.userId,
              room: typeof p.room === 'string' ? p.room : '',
              scene: typeof p.scene === 'string' ? p.scene : '',
              x: num(p.x),
              y: num(p.y),
              home: p.home === 'own' || p.home === 'other' ? p.home : '',
              homeCode: typeof p.homeCode === 'string' ? p.homeCode : '',
              base: num(p.base),
              left: num(p.left),
              running: p.running === true,
              at: Date.now(),
            };
            break;
          }

          case 'WATCH': {
            if (msg.sessionId === sessionId || typeof msg.userId !== 'string') break;
            const w = msg.payload ?? {};
            const stop = w.stop === true;
            const videoId = typeof w.v === 'string' && /^[\w-]{11}$/.test(w.v) ? w.v : '';
            if (!stop && !videoId) break;
            lastWatch.value = {
              key: msg.sessionId || msg.userId,
              fromUserId: msg.userId,
              name: typeof w.username === 'string' && w.username ? w.username : msg.userId,
              videoId,
              t: typeof w.t === 'number' && Number.isFinite(w.t) ? Math.max(0, w.t) : 0,
              playing: w.playing === true,
              stop,
              home: w.home === true,
              at: Date.now(),
            };
            break;
          }

          case 'EMOTE': {
            if (msg.sessionId === sessionId) break;
            const emote: unknown = msg.payload?.emote;
            if (!isEmoteId(emote)) break;
            const senderKey = msg.sessionId || msg.userId;
            const sender = readers.value.find((r) => (r.sessionId || r.userId) === senderKey);
            lastEmote.value = {
              senderKey,
              ...(sender?.seatId ? { seatId: normalizeSeatId(sender.seatId) } : {}),
              emote,
              at: Date.now(),
            };
            break;
          }

          case 'POS': {
            if (msg.sessionId === sessionId) break;
            const key: string = msg.sessionId || msg.userId;
            const pos = msg.payload ?? {};
            if (pos.hidden) {
              const rest = { ...remotePlayers.value };
              delete rest[key];
              remotePlayers.value = rest;
              // 坐下了：人改畫在座位上，手上的小吃另外記著（拿著的時間跟送的人那邊一樣是 3 分鐘）
              const items = { ...seatedItems.value };
              if (typeof pos.item === 'string' && pos.item in SHOP_ITEM_EMOJI) items[key] = { item: pos.item as ShopItemId, until: Date.now() + 180_000 };
              else delete items[key];
              seatedItems.value = items;
              break;
            }
            const facings = ['up', 'down', 'left', 'right'];
            if (typeof pos.x !== 'number' || typeof pos.y !== 'number' || !facings.includes(pos.facing)) break;
            // 站起來了：手上的東西改跟著人畫
            if (seatedItems.value[key]) {
              const items = { ...seatedItems.value };
              delete items[key];
              seatedItems.value = items;
            }
            const reader = readers.value.find((r) => (r.sessionId || r.userId) === key);
            remotePlayers.value = {
              ...remotePlayers.value,
              [key]: {
                key,
                userId: msg.userId,
                displayName: (typeof pos.username === 'string' && pos.username) || reader?.displayName || msg.userId,
                x: pos.x,
                y: pos.y,
                facing: pos.facing,
                moving: pos.moving === true,
                ...(['bike', 'cart', 'boat'].includes(pos.vehicle) ? { vehicle: pos.vehicle as RemoteVehicle } : {}),
                ...(pos.lying === true ? { lying: true } : {}),
                ...(pos.pose === 'floor' ? { floor: true } : {}),
                ...(pos.pose === 'bath' ? { bath: true } : {}),
                ...(isSceneId(pos.scene) ? { scene: pos.scene } : {}),
                ...(pos.vehicle === 'f1' ? { car: true } : {}),
                ...(typeof pos.angle === 'number' && Number.isFinite(pos.angle) ? { angle: pos.angle } : {}),
                ...(Number.isInteger(pos.livery) && pos.livery >= 0 && pos.livery <= 15 ? { livery: pos.livery as number } : {}),
                ...(typeof pos.item === 'string' && pos.item in SHOP_ITEM_EMOJI ? { item: pos.item as ShopItemId } : {}),
                ...(reader ? readerExtras(reader as unknown as Record<string, unknown>) : {}),
                ...readerExtras(pos),
                ...(reader ? { state: reader.state } : {}),
                at: Date.now(),
              },
            };
            break;
          }

          case 'ERROR': {
            if (msg.message === 'SEAT_TAKEN') {
              onSeatStolen();
              $q.notify({
                message: t.value.librarySocket.seatTakenBySomeoneElse,
                color: 'negative',
                icon: 'block',
                position: 'top',
                timeout: 2500,
                classes: 'font-black tracking-tighter',
              });
            }
            break;
          }
        }
      } catch (err) {
        console.error('WebSocket 訊息解析失敗:', err);
      }
    };

    currentSocket.onclose = (event) => {
      if (socket === currentSocket) {
        socket = null;
      }

      clearHeartbeatTimer();

      if (version !== connectionVersion) return;

      if (event.code === 4001) {
        console.warn('[WS Close] Replaced by another connection of the same account');
        replaced.value = true;
        isLoading.value = false;
        clearReconnectTimer();
        onSelfLeave();
        return;
      }

      if (socketCloseWasIntentional) {
        console.log('[WS Close] Connection closed intentionally');
        socketCloseWasIntentional = false;
        onSelfLeave();
        return;
      }

      onSelfLeave();

      console.warn('[WS Close] Connection closed unexpectedly, scheduling reconnect...');
      isLoading.value = false;
      clearReconnectTimer();
      reconnectTimer = window.setTimeout(() => {
        if (version !== connectionVersion) return;
        isLoading.value = true;
        void reconnectRoomSession();
      }, WS_RECONNECT_DELAY_MS);
    };

    currentSocket.onerror = (error) => {
      if (socket !== currentSocket || version !== connectionVersion) return;

      console.error('[WS Error] WebSocket 發生錯誤:', {
        error,
        readyState: currentSocket.readyState,
        url: currentSocket.url,
        state: ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'][currentSocket.readyState],
      });
      $q.notify({
        message: t.value.librarySocket.connectionError,
        color: 'negative',
        icon: 'wifi_off',
        position: 'top',
        timeout: 1800,
      });
    };
  }

  // 被別的裝置取代後，使用者按「在這裡繼續」：重新連上（這次換把那邊踢掉）
  function resumeHere() {
    replaced.value = false;
    isLoading.value = true;
    void reconnectRoomSession();
  }

  async function reconnectRoomSession() {
    replaced.value = false;
    const version = ++connectionVersion;
    stopWebSocketConnection(true);
    // 換房間：上一個房間的人不要留在地圖上（同一個房間重連就保留，見 SYNC_ALL）
    if (roomID.value !== lastConnectedRoom) remotePlayers.value = {};
    lastConnectedRoom = roomID.value;
    selectedSeatId.value = null;
    seatSnapshotMap.value = {};

    void fetchFloorTraffic();

    // 座位快照跟連線權杖同時要（各要等後端將近 1 秒，排隊的話進房就多等 1 秒）
    const [, firstToken] = await Promise.all([fetchSeatSnapshot(), requestWebSocketToken()]);

    if (version !== connectionVersion) return;

    // 申請失敗（例如短時間內換太多次房間被限流）：等一下再試，最後還是失敗才跳通知
    let tokenPayload = firstToken;
    for (const delay of TOKEN_RETRY_DELAYS_MS) {
      if (tokenPayload?.token || version !== connectionVersion) break;
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (version !== connectionVersion) return;
      tokenPayload = await requestWebSocketToken();
    }
    if (version !== connectionVersion) return;

    if (!tokenPayload?.token) {
      isLoading.value = false;
      console.error('[WS Connect] Token payload missing or invalid:', {
        hasPayload: !!tokenPayload,
        hasToken: !!tokenPayload?.token,
      });
      $q.notify({
        message: t.value.librarySocket.tokenFetchFailed,
        color: 'negative',
        icon: 'vpn_key_off',
        position: 'top',
        timeout: 2200,
      });
      return;
    }

    if (import.meta.env.DEV) {
      console.log('[WS Connect] Token acquired, initiating connection...');
    }
    connectWebSocket(tokenPayload.token, version);
  }

  function clearFloorPollingTimer() {
    if (floorHeatTimer !== null) {
      window.clearInterval(floorHeatTimer);
      floorHeatTimer = null;
    }
  }

  function startFloorPollingTimer() {
    clearFloorPollingTimer();
    const interval = document.hidden ? FLOOR_POLL_INTERVAL_BACKGROUND_MS : FLOOR_POLL_INTERVAL_ACTIVE_MS;
    floorHeatTimer = window.setInterval(() => {
      void fetchFloorTraffic();
    }, interval);
  }

  function handleVisibilityChange() {
    startFloorPollingTimer();
  }

  return {
    // state
    floorHeatData,
    floorMetaData,
    readers,
    seatSnapshotMap,
    lastEmote,
    lastWhisper,
    sendWhisper,
    lastInvite,
    sendInvite,
    lastWatch,
    sendWatch,
    sendHome,
    remotePlayers,
    seatedItems,
    peerJoinedAt,
    roomID,
    floorZones,
    currentZone,
    // helpers
    isMe,
    getMateAtSeat,
    getFloorLoadPercent,
    // actions
    sendMove,
    sendHomeFocus,
    sendEmote,
    sendPosition,
    reconnectRoomSession,
    stopWebSocketConnection,
    replaced,
    resumeHere,
    startFloorPollingTimer,
    clearFloorPollingTimer,
    handleVisibilityChange,
  };
}

export type LibrarySocket = ReturnType<typeof useLibrarySocket>;
