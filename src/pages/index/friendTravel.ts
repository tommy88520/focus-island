// 去找好友：用跟「分享位置」一樣的連結（樓層分區＋地圖＋位置），整頁換過去，到了就站在他旁邊。
// 接受「一起專注」邀請時，先把對方的番茄鐘記在 sessionStorage，到了再對齊（只留 3 分鐘）。

import { buildShareLink } from 'src/pages/index/shareLocation';
import { isSceneId } from 'src/pages/index/sceneRemotes';


export interface MeetSpot {
  room: string;
  scene: string;
  x: number;
  y: number;
  inHome?: '' | 'own' | 'other';
  homeCode?: string;
}

// 這個位置能不能直接過去：在線、知道房間；在別人家的話要那個家我也進得去（伺服器給了屋主代碼）。
// 在他自己家走「去他家」那顆鈕，不算這裡。賽車地圖也能去（到了在自己的車旁邊，不會剛好站他旁邊）
export function canMeet(spot: MeetSpot): boolean {
  if (spot.inHome === 'own') return false;
  if (spot.inHome === 'other') return !!spot.homeCode;
  return /^\d{1,2}-[A-Za-z]$/.test(spot.room);
}

export function meetLink(spot: MeetSpot, name: string): string | null {
  if (!canMeet(spot) || spot.inHome) return null;
  const [floor, zone] = spot.room.split('-');
  const scene = isSceneId(spot.scene) && spot.scene !== 'home' ? spot.scene : 'library';
  // 主地圖的位置沒報過（0,0）就用車站前面
  const at = spot.x === 0 && spot.y === 0 ? { x: 16, y: 5.2 } : { x: spot.x + 1, y: spot.y };
  return buildShareLink({ floor: Number(floor), zoneId: (zone ?? 'A').toUpperCase(), scene, x: at.x, y: at.y, name });
}

// 「走去找他」的過場：出發前記一下，換頁後接著播「到了」（30 秒內有效）
const MEET_TR_KEY = 'focus_island_meet_transition_v1';

export function markMeetArrival(name: string): void {
  try {
    sessionStorage.setItem(MEET_TR_KEY, JSON.stringify({ name, at: Date.now() }));
  } catch {
    // 無痕模式：到了就不播
  }
}

export function takeMeetArrival(): string | null {
  try {
    const raw = sessionStorage.getItem(MEET_TR_KEY);
    sessionStorage.removeItem(MEET_TR_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { name?: unknown; at?: unknown };
    if (typeof v.at !== 'number' || Date.now() - v.at > 30_000) return null;
    return typeof v.name === 'string' ? v.name : '';
  } catch {
    return null;
  }
}

const PENDING_KEY = 'focus_island_invite_timer_v1';
const PENDING_TTL_MS = 3 * 60_000;

export interface PendingTimer {
  base: number;
  left: number;
  running: boolean;
  name: string;
  at: number;
}

export function savePendingTimer(t: PendingTimer): void {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(t));
  } catch {
    // 無痕模式：對不齊就算了
  }
}

// 讀一次就清掉；對方的番茄鐘在跑的話，扣掉換頁花掉的時間
export function takePendingTimer(): PendingTimer | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as PendingTimer;
    const elapsed = Date.now() - t.at;
    if (!(t.base > 0) || !(t.left >= 0) || elapsed > PENDING_TTL_MS || elapsed < 0) return null;
    const left = t.running ? Math.max(0, Math.round(t.left - elapsed / 1000)) : t.left;
    return left >= 60 ? { ...t, left } : null;
  } catch {
    return null;
  }
}
