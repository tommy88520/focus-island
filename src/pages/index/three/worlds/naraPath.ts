// 春日大社石燈籠參道的路線和地形：奈良公園草地 → 一之鳥居 → 森林裡的參道（往右彎）→ 兩段石階 → 南門 → 門裡的院子。往裡走是 -z。
import { makePath, noise, smooth } from '../path';

// 一之鳥居、茶屋、石階、南門、院子在哪（沿路幾公尺）
export const TORII_S = 16.5;
export const TEA_S = 48.4;
export const STEPS = [[67, 72.4], [75.4, 81]] as const;
export const GATE_S = 90.6;
export const COURT = { from: 93.4, to: 107 };

const bump = (s: number, a: number, b: number, c: number, d: number) => smooth(a, b, s) - smooth(c, d, s);
// 茶屋前面的院子（右邊）：平的、沒有土堤
export const teaYard = (s: number, lat: number) => (lat > 0 ? bump(s, 41.5, 43, 54, 55.5) : 0);
export const PATH = makePath({
  points: [
    [0, 20], [0, 12], [0, 4], [2, -4], [7, -12], [13, -19], [19, -26.5], [23.5, -35], [25, -44], [25, -54], [25, -64], [25, -74], [25, -78],
  ],
  profile: [[0, 0], [18, 0], [40, 0.5], [54, 0.6], [67, 1.1], [72.4, 2.9], [75.4, 2.95], [81, 4.8], [86, 4.85], [200, 4.85]],
  // 公園、茶屋前、南門前、院子裡比較寬；南門中間窄
  halfWidth: (s) => 2.35 + 4.05 * (1 - smooth(11, 15, s)) + 1.25 * bump(s, 41, 44, 54, 57) + 0.4 * smooth(64, 67, s) + 2.8 * bump(s, 80.5, 83, 85.4, 88) - 0.85 * bump(s, 85.4, 88, 93, 95) + 2.8 * smooth(93, 95.5, s),
  slope: ({ x, z, near: { s, lat, dist }, base, d }) => {
    const woods = bump(s, 14, 20, 79, 83);
    const k = smooth(0, 2.5, d);
    const tea = teaYard(s, lat) * (1 - smooth(9, 13, d));
    // 參道兩邊墊高一點（石燈籠站在土堤上），左邊慢慢平掉、右邊往春日山上去
    const bank = 0.42 * smooth(0.05, 0.6, d) * woods * (1 - tea) + 0.06 * smooth(0, 0.5, d) * (1 - woods);
    const f = Math.abs(lat) / Math.max(0.01, dist);
    const rise = woods * (1 - tea) * k * f * (lat < 0 ? 0.05 * Math.min(d, 9) : 0.1 * Math.min(d, 26));
    const wave = (noise(x * 0.3, z * 0.3) * (0.1 + 0.2 * woods) * (1 - tea) + noise(x * 1.1 + 9, z * 1.1) * 0.06 * (1 - tea)) * k;
    const flat = lat < 0 ? smooth(15, 42, d) : 0;
    return (base + bank + rise) * (1 - flat) + wave * (1 - smooth(30, 45, d)) - 0.1 * flat;
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 沙地（公園、南門前、院子）走在地面上；參道和石階走在石板上
export const onSand = (s: number) => s < 14.7 || s > 81;
const STEP = 0.42;
export const stepY = (s: number) => heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + (onSand(s) ? -0.06 : 0.02);
