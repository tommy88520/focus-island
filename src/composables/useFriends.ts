// 好友：好友碼、邀請、同意、刪除，還有去好友家（後端 /me/friends、/friends/:code/home）

import { ref } from 'vue';
import { accountRequest } from 'src/composables/useAccount';
import type { GardenPlacement, Look } from 'src/composables/usePlayerPrefs';

export interface FriendProfile {
  code: string;
  // 帳號代號（g_<id>），跟名牌上的 userId 一樣
  userId: string;
  name: string;
  look: Look;
  theme?: 'villa';
}

// 好友在線、在哪（後端從即時連線拿；隱身或離線就是 online:false）
export interface FriendPresence {
  online: boolean;
  scene: string;
  room: string;
  x: number;
  y: number;
  seated: boolean;
  focusing: boolean;
  inHome: '' | 'own' | 'other';
  // 在別人家、而那個屋主我也進得去（是我的好友或就是我）：屋主的好友代碼
  homeCode: string;
}

// 好友清單的一列：公開資料＋在線＋最近 30 天每天專注秒數
export interface Friend extends FriendProfile {
  presence: FriendPresence;
  days: [string, number][];
}

export interface FocusStats {
  todayMin: number;
  weekMin: number;
  streak: number;
}

const dateKey = (d: Date) => d.toLocaleDateString('sv-SE');

// 從「每天專注秒數」算今天、本週（週一到今天，本地日期）、連續天數（今天還沒專注不算斷）
export function statsOf(days: [string, number][]): FocusStats {
  const byDate = new Map(days);
  const today = new Date();
  const todayMin = Math.floor((byDate.get(dateKey(today)) ?? 0) / 60);
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  let weekSec = 0;
  for (const d = new Date(monday); dateKey(d) <= dateKey(today); d.setDate(d.getDate() + 1)) weekSec += byDate.get(dateKey(d)) ?? 0;
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if ((byDate.get(dateKey(d)) ?? 0) > 0) streak++;
    else if (i > 0) break;
  }
  return { todayMin, weekMin: Math.floor(weekSec / 60), streak };
}

function parsePresence(raw: unknown): FriendPresence {
  const p = (raw ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  return {
    online: p.online === true,
    scene: typeof p.scene === 'string' ? p.scene : '',
    room: typeof p.room === 'string' ? p.room : '',
    x: num(p.x),
    y: num(p.y),
    seated: p.seated === true,
    focusing: p.focusing === true,
    inHome: p.inHome === 'own' || p.inHome === 'other' ? p.inHome : '',
    homeCode: typeof p.homeCode === 'string' ? p.homeCode : '',
  };
}

function parseFriend(raw: unknown): Friend | null {
  const base = parseProfile(raw);
  if (!base) return null;
  const r = raw as { presence?: unknown; days?: unknown };
  const days = Array.isArray(r.days)
    ? r.days.filter((d): d is [string, number] => Array.isArray(d) && typeof d[0] === 'string' && typeof d[1] === 'number').slice(-31)
    : [];
  return { ...base, presence: parsePresence(r.presence), days };
}

export interface FriendHome {
  profile: FriendProfile;
  garden: GardenPlacement[];
}

const myCode = ref('');
const friends = ref<Friend[]>([]);
const incoming = ref<FriendProfile[]>([]);
const outgoing = ref<FriendProfile[]>([]);
const loading = ref(false);

const int = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);

function parseProfile(raw: unknown): FriendProfile | null {
  const p = raw as { code?: unknown; userId?: unknown; name?: unknown; look?: Record<string, unknown>; theme?: unknown } | null;
  if (!p || typeof p.code !== 'string' || typeof p.name !== 'string') return null;
  const look = p.look ?? {};
  return {
    code: p.code,
    userId: typeof p.userId === 'string' ? p.userId : '',
    name: p.name,
    look: { hair: int(look.hair), shirt: int(look.shirt), body: look.body === 1 ? 1 : 0, acc: int(look.acc) },
    ...(p.theme === 'villa' ? { theme: 'villa' as const } : {}),
  };
}

const list = (raw: unknown) => (Array.isArray(raw) ? raw.map(parseProfile).filter((p): p is FriendProfile => !!p) : []);

export type AddResult = 'sent' | 'accepted' | 'pending' | 'already' | 'not_found' | 'self' | 'too_many' | 'error';

export function useFriends() {
  async function refresh(): Promise<void> {
    loading.value = true;
    try {
      const res = await accountRequest('/api/v1/me/friends');
      if (!res.ok) return;
      const body = (await res.json()) as Record<string, unknown>;
      myCode.value = typeof body.code === 'string' ? body.code : '';
      friends.value = Array.isArray(body.friends) ? body.friends.map(parseFriend).filter((p): p is Friend => !!p) : [];
      incoming.value = list(body.incoming);
      outgoing.value = list(body.outgoing);
    } catch {
      // 連不上就維持原本的
    } finally {
      loading.value = false;
    }
  }

  // 用好友碼加，或傳 { userId } 直接加名牌上的人
  async function add(code: string, userId?: string): Promise<AddResult> {
    try {
      const payload = userId ? { userId } : { code: code.trim().toUpperCase() };
      const res = await accountRequest('/api/v1/me/friends', { method: 'POST', body: JSON.stringify(payload) });
      const body = (await res.json()) as { status?: string; message?: string };
      await refresh();
      const result = (res.ok ? body.status : body.message) as AddResult | undefined;
      return result ?? 'error';
    } catch {
      return 'error';
    }
  }

  async function accept(code: string): Promise<void> {
    await accountRequest(`/api/v1/me/friends/${encodeURIComponent(code)}/accept`, { method: 'POST' }).catch(() => undefined);
    await refresh();
  }

  async function remove(code: string): Promise<void> {
    await accountRequest(`/api/v1/me/friends/${encodeURIComponent(code)}`, { method: 'DELETE' }).catch(() => undefined);
    await refresh();
  }

  async function loadHome(code: string): Promise<FriendHome | null> {
    try {
      const res = await accountRequest(`/api/v1/friends/${encodeURIComponent(code)}/home`);
      if (!res.ok) return null;
      const body = (await res.json()) as { profile?: unknown; garden?: unknown };
      const profile = parseProfile(body.profile);
      if (!profile) return null;
      const garden = Array.isArray(body.garden)
        ? body.garden.filter((g): g is GardenPlacement => !!g && typeof (g as GardenPlacement).id === 'string' && Number.isInteger((g as GardenPlacement).x) && Number.isInteger((g as GardenPlacement).y)).slice(0, 300)
        : [];
      return { profile, garden };
    } catch {
      return null;
    }
  }

  // 名牌上的人跟我的關係：friend 好友／incoming 他邀請我／outgoing 我邀請他／none
  function relationOf(userId: string): 'friend' | 'incoming' | 'outgoing' | 'none' {
    if (friends.value.some((p) => p.userId === userId)) return 'friend';
    if (incoming.value.some((p) => p.userId === userId)) return 'incoming';
    if (outgoing.value.some((p) => p.userId === userId)) return 'outgoing';
    return 'none';
  }

  return { myCode, friends, incoming, outgoing, loading, refresh, add, accept, remove, loadHome, relationOf };
}
