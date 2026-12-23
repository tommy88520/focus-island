// 隱藏地圖的祕訣和解鎖條件（只在前端判斷，跟護照、任務一樣是各自裝置算的）。
// - 魔法世界（浮空書院）：F1 月台中間兩張海報之間，有一塊畫著月亮的磁磚，對著它往牆裡走 1 秒多就穿過去；護照要先集滿 MAGIC_STAMPS 個章。
// - 異世界（起始之村）：主地圖 101 前面的馬路，偶爾有一台卡通卡車開過去，站在馬路上被它撞到就轉生；當天 3 個每日任務要先全做完。
//   沒做完的時候卡車會在你面前急煞、叭一聲，提示還差什麼。
import type { Stamp } from 'src/composables/usePlayerPrefs';
import { stampCount } from './passport';

export const MAGIC_STAMPS = 15;

// - 雲頂試煉塔：晚上在主地圖 101 正門前，對著門按住「往上」SKYTOWER_PUSH_S 秒，電梯就把你送上去；
//   累計專注要滿 SKYTOWER_MIN 分鐘（護照各地分鐘加總，伺服器核對過的）。晚上 101 頂端偶爾打出一道光當提示。
export const SKYTOWER_MIN = 30 * 60;
export const SKYTOWER_PUSH_S = 1.2;
export const SKYTOWER_DOOR_X = -13;
export const SKYTOWER_DOOR_Y = 9;
// 還差幾分鐘（0 = 開了）
export function skytowerMinutesLeft(stamps: Record<string, Stamp>): number {
  return minutesLeft(stamps, SKYTOWER_MIN);
}
function minutesLeft(stamps: Record<string, Stamp>, need: number): number {
  const total = Object.values(stamps).reduce((sum, s) => sum + (s?.min ?? 0), 0);
  return Math.max(0, need - Math.floor(total));
}
// - 浮雲群島：清晨（台灣時間 5:00–7:30，阿里山看得到日出的時候）走到阿里山月台東端，往北邊的雲海踏出去；
//   要連續 CLOUDISLES_STREAK 天有專注。不是清晨就什麼都不會發生（不給提示，保持神祕）。
export const CLOUDISLES_STREAK = 7;
export const SECRET_PUSH_S = 1.2;
export function taiwanHourAt(now: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', hour12: false, timeZone: 'Asia/Taipei' }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12) % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h + m / 60;
}
// - 運河水都：晚上（18 點到清晨 5 點）的基隆港，西邊欄杆的缺口偶爾停著一艘沒有名字的小船，走到缺口往船上踏就開走；
//   要先去過全部有碼頭的地圖（PIER_MAPS 的章都蓋到）。船不在就什麼都不會發生。
export const PIER_MAPS = ['keelungport', 'penghu', 'xiaoliuqiu', 'greenisland', 'matsu', 'lanyu'] as const;
export function piersLeft(stamps: Record<string, Stamp>): number {
  return PIER_MAPS.filter((id) => !stamps[id]).length;
}
// 小船每 NAMELESS_PERIOD 秒來一次、停 NAMELESS_STAY 秒（用真的時間算，大家看到的一樣），進出港各 NAMELESS_SAIL 秒
const NAMELESS_PERIOD = 600;
const NAMELESS_STAY = 240;
const NAMELESS_SAIL = 14;
// 回傳小船靠岸的程度：0 = 不在、1 = 停好了；leaving 是正要開走
export function namelessBoat(now: Date): { k: number; leaving: boolean } {
  const h = taiwanHourAt(now);
  const s = (now.getTime() / 1000) % NAMELESS_PERIOD;
  if ((h >= 5 && h < 18) || s > NAMELESS_STAY) return { k: 0, leaving: false };
  const leaving = s > NAMELESS_STAY / 2;
  return { k: Math.min(1, (leaving ? NAMELESS_STAY - s : s) / NAMELESS_SAIL), leaving };
}

// - 巨木之森：在阿里山繞著香林神木走完一圈，樹根會打開一個洞，ROOT_OPEN_S 秒內走進去；護照要先集滿 GIANTWOOD_STAMPS 個章（祕境的不算）。
export const GIANTWOOD_STAMPS = 30;
const ROOT_OPEN_S = 25;
let rootOpenedAt = -Infinity;
export function giantwoodStampsLeft(stamps: Record<string, Stamp>): number {
  return Math.max(0, GIANTWOOD_STAMPS - (stampCount(stamps) - ownStamps(stamps)));
}
export function openRoot(): void {
  rootOpenedAt = performance.now() / 1000;
}
// 樹根的洞開多大（0 = 關著、1 = 全開）
export function rootHole(): number {
  const t = performance.now() / 1000 - rootOpenedAt;
  return t > ROOT_OPEN_S ? 0 : Math.min(1, t / 1.2, (ROOT_OPEN_S - t) / 1.2);
}

// - 蒸汽飛空港：桃園機場的航班看板偶爾跳出一班「不存在的航班」，同時玻璃帷幕上多出一個登機門 0，走進去；
//   累計專注要滿 AIRSHIP_MIN 分鐘。航班每 GHOST_PERIOD 秒來一次、停 GHOST_STAY 秒（用真的時間算，大家看到的一樣），不在就什麼都沒有。
export const AIRSHIP_MIN = 60 * 60;
const GHOST_PERIOD = 600;
const GHOST_STAY = 180;
// 登機門出現的程度：0 = 沒有、1 = 完全出現
export function ghostFlight(now: Date): number {
  const s = (now.getTime() / 1000) % GHOST_PERIOD;
  return s > GHOST_STAY ? 0 : Math.min(1, s / 2, (GHOST_STAY - s) / 2);
}

// - 星空鐵道：晚上的十分，偶爾有一盞藍色天燈沿著鐵軌慢慢飄過去；站在鐵軌上等它飄到頭上，星空列車就從天上開下來。
//   要曾經在一天之內專注滿 STARTRAIN_DAY_MIN 分鐘。天燈每 BLUE_PERIOD 秒來一次、飄 BLUE_DRIFT 秒（用真的時間算，大家看到的一樣）。
export const STARTRAIN_DAY_MIN = 4 * 60;
const BLUE_PERIOD = 600;
const BLUE_DRIFT = 150;
// 藍色天燈現在飄到哪（格；y 是燈底），沒有就回 null；a 是淡入淡出
export function blueLantern(now: Date): { x: number; y: number; a: number } | null {
  const h = taiwanHourAt(now);
  const s = (now.getTime() / 1000) % BLUE_PERIOD;
  if ((h >= 5 && h < 18) || s > BLUE_DRIFT) return null;
  return { x: 54 - (s / BLUE_DRIFT) * 40, y: 11.6 + Math.sin(s * 0.35) * 0.5, a: Math.min(1, s / 4, (BLUE_DRIFT - s) / 4) };
}
// 星空列車從天上開下來接人：從叫它的那一刻算 STAR_ARRIVE 秒到
export const STAR_ARRIVE = 4.5;
let starCall: { x: number; at: number } | null = null;
export function callStarTrain(x: number): void {
  starCall = { x, at: performance.now() / 1000 };
}
// 回傳要停在哪（x，格）和開到的程度 0–1；沒有就回 null
export function starTrainCall(): { x: number; k: number } | null {
  if (!starCall) return null;
  const t = performance.now() / 1000 - starCall.at;
  return t > STAR_ARRIVE + 3 ? null : { x: starCall.x, k: Math.min(1, t / STAR_ARRIVE) };
}

// 城市地圖裡的祕密出口：回 'open' 可以去、'quiet' 時候不對（什麼都不發生）、或還差多少（streakLeft 幾天、piersLeft 幾個碼頭、hoursLeft 幾小時）
export type SecretLock = 'open' | 'quiet' | { streakLeft: number } | { piersLeft: number } | { hoursLeft: number };
export function secretLock(to: string, ctx: { streak: number; now: Date; stamps: Record<string, Stamp> }): SecretLock {
  if (to === 'giantwood') return rootHole() > 0.5 ? 'open' : 'quiet';
  if (to === 'airship') {
    if (ghostFlight(ctx.now) < 0.5) return 'quiet';
    const left = minutesLeft(ctx.stamps, AIRSHIP_MIN);
    return left === 0 ? 'open' : { hoursLeft: Math.ceil(left / 60) };
  }
  if (to === 'canalcity') {
    if (namelessBoat(ctx.now).k < 1) return 'quiet';
    const left = piersLeft(ctx.stamps);
    return left === 0 ? 'open' : { piersLeft: left };
  }
  if (to === 'cloudisles') {
    const h = taiwanHourAt(ctx.now);
    if (h < 5 || h >= 7.5) return 'quiet';
    return ctx.streak >= CLOUDISLES_STREAK ? 'open' : { streakLeft: CLOUDISLES_STREAK - ctx.streak };
  }
  return 'quiet';
}

// 101 頂端的光：每 SKYTOWER_BEAM_PERIOD 秒打一次，亮 SKYTOWER_BEAM_ON 秒（每個人看到一樣）
export const SKYTOWER_BEAM_PERIOD = 45;
export const SKYTOWER_BEAM_ON = 9;
export function skytowerBeam(seconds: number): number {
  const t = seconds % SKYTOWER_BEAM_PERIOD;
  if (t > SKYTOWER_BEAM_ON) return 0;
  return Math.sin((t / SKYTOWER_BEAM_ON) * Math.PI);
}

// 還差幾個章（0 = 開了）；隱藏地圖自己的章不算
export function magicStampsLeft(stamps: Record<string, Stamp>): number {
  return Math.max(0, MAGIC_STAMPS - (stampCount(stamps) - ownStamps(stamps)));
}
function ownStamps(stamps: Record<string, Stamp>): number {
  return ['magic', 'isekai', 'skytower', 'cloudisles', 'canalcity', 'giantwood', 'airship', 'startrain'].filter((id) => stamps[id]).length;
}

// F1 月台的祕密磁磚（格）：在第 2、3 張海報中間的空牆
export const MAGIC_WALL_X = 22;
// 對著牆推多久才穿過去（秒）
export const MAGIC_PUSH_S = 1.2;

// ── 卡車（主地圖 101 前面的馬路，x -11 ~ -7 格，往南開）──
// 每 TRUCK_PERIOD 秒來一次，開過整條路要 TRUCK_RUN 秒；每個瀏覽器自己的（跟計程車一樣是裝飾，不用伺服器）
export const TRUCK_PERIOD = 75;
export const TRUCK_RUN = 4.5;
export const TRUCK_LANE_X = -8.5;
// 車頭撞到人的範圍（格）：左右半寬、前後長
export const TRUCK_HALF_W = 1.1;
export const TRUCK_LEN = 2.6;

// 現在卡車開到哪（y，格）；沒在路上回 null。y0、y1 是路的頭尾
export function truckY(seconds: number, y0: number, y1: number): number | null {
  const t = seconds % TRUCK_PERIOD;
  if (t > TRUCK_RUN) return null;
  return y0 + ((y1 - y0) * t) / TRUCK_RUN;
}
