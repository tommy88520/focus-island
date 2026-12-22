// 隱藏地圖的祕訣和解鎖條件（只在前端判斷，跟護照、任務一樣是各自裝置算的）。
// - 魔法世界（浮空書院）：F1 月台中間兩張海報之間，有一塊畫著月亮的磁磚，對著它往牆裡走 1 秒多就穿過去；護照要先集滿 MAGIC_STAMPS 個章。
// - 異世界（起始之村）：主地圖 101 前面的馬路，偶爾有一台卡通卡車開過去，站在馬路上被它撞到就轉生；當天 3 個每日任務要先全做完。
//   沒做完的時候卡車會在你面前急煞、叭一聲，提示還差什麼。
import type { Stamp } from 'src/composables/usePlayerPrefs';
import { stampCount } from './passport';

export const MAGIC_STAMPS = 15;

// 還差幾個章（0 = 開了）；隱藏地圖自己的章不算
export function magicStampsLeft(stamps: Record<string, Stamp>): number {
  const own = ['magic', 'isekai', 'skytower'].filter((id) => stamps[id]).length;
  return Math.max(0, MAGIC_STAMPS - (stampCount(stamps) - own));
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
