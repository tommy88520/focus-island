// 玩家自己的偏好：每日目標、角色外觀、勿擾。存在這個瀏覽器，整個 App 共用同一份。

import { ref, watch } from 'vue';
import { cleanTower, type TowerProgress } from 'src/pages/index/tower';

const STORAGE_KEY = 'focus_island_player_prefs_v1';

export const DAILY_GOAL_OPTIONS = [2, 4, 6, 8, 10] as const;

export interface GardenPlacement {
  id: string;
  x: number;
  y: number;
}

function isPlacement(v: unknown): v is GardenPlacement {
  const p = v as GardenPlacement | null;
  return !!p && typeof p.id === 'string' && Number.isInteger(p.x) && Number.isInteger(p.y);
}

// 旅行護照的一個章：第一次到的時間、最後一次來的時間（毫秒）、在那裡專注的分鐘數
export interface Stamp {
  at: number;
  last: number;
  min: number;
}

function isStamp(v: unknown): v is Stamp {
  const s = v as Stamp | null;
  return !!s && Number.isFinite(s.at) && Number.isFinite(s.last) && Number.isInteger(s.min) && s.min >= 0;
}

// 兩份護照合起來（雲端同步用）：最早的第一次、最晚的最後一次、分鐘數取大的
export function mergeStamps(a: Record<string, Stamp> = {}, b: Record<string, Stamp> = {}): Record<string, Stamp> {
  const out: Record<string, Stamp> = { ...a };
  for (const [id, s] of Object.entries(b ?? {})) {
    if (!isStamp(s)) continue;
    const o = out[id];
    out[id] = o ? { at: Math.min(o.at, s.at), last: Math.max(o.last, s.last), min: Math.max(o.min, s.min) } : s;
  }
  return out;
}

// 每日任務：今天（本地日期）在各地圖專注的分鐘數、已經完成（發過幣）的任務 id
export interface QuestDay {
  day: string;
  places: Record<string, number>;
  done: string[];
}

function isQuestDay(v: unknown): v is QuestDay {
  const q = v as QuestDay | null;
  return !!q && typeof q.day === 'string' && !!q.places && typeof q.places === 'object' && Array.isArray(q.done);
}

function cleanQuestDay(v: unknown): QuestDay {
  if (!isQuestDay(v)) return { day: '', places: {}, done: [] };
  const places = Object.fromEntries(Object.entries(v.places).filter(([id, m]) => /^[a-z0-9]{1,20}$/.test(id) && Number.isInteger(m) && m >= 0).slice(0, 100));
  return { day: v.day.slice(0, 10), places, done: v.done.filter((d): d is string => typeof d === 'string').slice(0, 20) };
}

// 兩台裝置的每日任務合起來：同一天就分鐘取大、完成的合起來；不同天取比較新的那天
export function mergeQuestDay(a: unknown, b: unknown): QuestDay {
  const x = cleanQuestDay(a);
  const y = cleanQuestDay(b);
  if (x.day !== y.day) return x.day > y.day ? x : y;
  const places = { ...x.places };
  for (const [id, m] of Object.entries(y.places)) places[id] = Math.max(places[id] ?? 0, m);
  return { day: x.day, places, done: [...new Set([...x.done, ...y.done])] };
}

// 外觀四個欄位（家裡衣櫃的草稿用）
export type Look = Pick<PlayerPrefs, 'hair' | 'shirt' | 'body' | 'acc'>;

export interface PlayerPrefs {
  dailyGoalHours: number;
  // 調色盤編號（pixelArt 的 LOOK_HAIRS／LOOK_SHIRTS）
  hair: number;
  shirt: number;
  // 0 男生、1 女生（長髮、裙子、海灘穿比基尼）
  body: number;
  // 戴著的配件（pixelArt 的 ACCESSORIES，0 = 不戴）、買過的配件
  acc: number;
  ownedAcc: number[];
  // 悄悄話：關掉就收不到；blocked 是不想再收到的人（userId，也會擋之後的一起看 YouTube 邀請）
  whispersOff: boolean;
  blocked: string[];
  // 一起看 YouTube：關掉就不會跳出別人的邀請
  watchInvitesOff: boolean;
  // 開 F1 時的賽車塗裝（f1Car.ts 的 LIVERIES 編號）
  carLivery: number;
  // 自己的家：花園裡擺的東西（GARDEN_ITEMS 的 id＋格子座標）。存在帳號裡（雲端同步），之後好友互訪再搬到後端
  garden: GardenPlacement[];
  // 回過家了（第一次回家送花園擺設，只送一次）
  homeVisited: boolean;
  // villa 的專屬花園套過了（只套一次）
  villaGarden: boolean;
  // 勿擾：別人的招呼不會出現在你的畫面上，你的名牌旁會有 🔕
  doNotDisturb: boolean;
  // 一起專注：番茄鐘跟著時鐘走（整點、半點開始）
  groupFocus: boolean;
  // 番茄鐘結束、一起專注開始時跳瀏覽器通知（頁面在背景時）
  notifications: boolean;
  // 場景的光線跟著真實時間（白天、黃昏、夜晚）；關掉就跟著網站的深淺色
  sceneClock: boolean;
  // 專注幣：每專注 1 分鐘 +1，可以在夜市買東西
  coins: number;
  // 2026-10-16 起基礎專注幣改成 300：舊的人第一次載入時補到 300（補過就記著，之後花掉不會再補）
  coinFloor300: boolean;
  // 旅行護照：去過的地圖（scene id）→ 章
  stamps: Record<string, Stamp>;
  // 每日任務（今天的進度）
  quest: QuestDay;
  // 隱身：好友看不到我在線、在哪（存在雲端，後端讀）
  hidePresence: boolean;
  // 連續天數的獎勵發過哪些（「連續開始那天:天數」，同一段連續只發一次）
  streakPaid: string[];
  // 農曆新年紅包領過的年份（"2027"…；一年只發一次，雲端同步取聯集）
  redEnvelopes: string[];
  // 雲頂試煉塔過了哪幾關（tower.ts）
  tower: TowerProgress;
}

const COIN_FLOOR = 300;

// 還沒補過的補到 300。雲端同步合併完也要再跑一次（雲端那份可能是補之前的）
export function applyCoinFloor(p: PlayerPrefs): PlayerPrefs {
  return p.coinFloor300 ? p : { ...p, coins: Math.max(p.coins, COIN_FLOOR), coinFloor300: true };
}

const DEFAULTS: PlayerPrefs = { dailyGoalHours: 6, hair: 0, shirt: 0, body: 0, acc: 0, ownedAcc: [], whispersOff: false, blocked: [], watchInvitesOff: false, carLivery: 0, garden: [], homeVisited: false, villaGarden: false, doNotDisturb: false, groupFocus: false, notifications: false, sceneClock: true, coins: COIN_FLOOR, coinFloor300: true, stamps: {}, quest: { day: '', places: {}, done: [] }, streakPaid: [], hidePresence: false, redEnvelopes: [], tower: { passed: [], golemMin: 0 } };

function load(): PlayerPrefs {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<PlayerPrefs>;
    const int = (v: unknown, fallback: number) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : fallback);
    return {
      dailyGoalHours: int(parsed.dailyGoalHours, DEFAULTS.dailyGoalHours) || DEFAULTS.dailyGoalHours,
      hair: int(parsed.hair, DEFAULTS.hair),
      shirt: int(parsed.shirt, DEFAULTS.shirt),
      body: parsed.body === 1 ? 1 : 0,
      acc: int(parsed.acc, 0),
      whispersOff: parsed.whispersOff === true,
      watchInvitesOff: parsed.watchInvitesOff === true,
      carLivery: int(parsed.carLivery, 0) <= 15 ? int(parsed.carLivery, 0) : 0,
      homeVisited: parsed.homeVisited === true,
      villaGarden: parsed.villaGarden === true,
      garden: Array.isArray(parsed.garden) ? parsed.garden.filter(isPlacement).slice(0, 300) : [],
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked.filter((v): v is string => typeof v === 'string').slice(0, 200) : [],
      ownedAcc: Array.isArray(parsed.ownedAcc) ? parsed.ownedAcc.filter((v): v is number => Number.isInteger(v) && v > 0) : [],
      doNotDisturb: parsed.doNotDisturb === true,
      groupFocus: parsed.groupFocus === true,
      notifications: parsed.notifications === true,
      sceneClock: parsed.sceneClock !== false,
      coins: Number.isInteger(parsed.coins) && (parsed.coins as number) >= 0 ? (parsed.coins as number) : DEFAULTS.coins,
      coinFloor300: parsed.coinFloor300 === true,
      stamps: parsed.stamps && typeof parsed.stamps === 'object' ? Object.fromEntries(Object.entries(parsed.stamps).filter(([id, s]) => /^[a-z0-9]{1,20}$/.test(id) && isStamp(s)).slice(0, 200)) : {},
      quest: cleanQuestDay(parsed.quest),
      hidePresence: parsed.hidePresence === true,
      streakPaid: Array.isArray(parsed.streakPaid) ? parsed.streakPaid.filter((v): v is string => typeof v === 'string').slice(-40) : [],
      redEnvelopes: Array.isArray(parsed.redEnvelopes) ? parsed.redEnvelopes.filter((v): v is string => typeof v === 'string' && /^\d{4}$/.test(v)).slice(-20) : [],
      tower: cleanTower(parsed.tower),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

const prefs = ref<PlayerPrefs>(applyCoinFloor(load()));

watch(
  prefs,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // ignore storage errors (e.g. private mode)
    }
  },
  // immediate：載入時補到 300 的結果馬上存起來
  { deep: true, immediate: true },
);

export function usePlayerPrefs() {
  return prefs;
}
