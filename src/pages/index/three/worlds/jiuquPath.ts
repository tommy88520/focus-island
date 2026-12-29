// 鹿港九曲巷的路線：天后宮廟埕 → 往右轉進紅磚老街（埔頭街）→ 左轉鑽進九曲巷，彎五個彎（十宜樓的跑馬廊、意樓）→ 古厝茶坊的天井。
// 往裡走是 -z；整個鎮是平的。三輪車另外走一圈：廟埕 → 中山路 → 東邊的街 → 老街 → 廟埕。
import { CatmullRomCurve3, Vector3 } from 'three';
import { makePath, smooth } from '../path';

let end = Infinity;
export const S = { street: 26, streetEnd: 47, gate: 55.5, bridge: 76.4, yilou: 85.5, yard: 104 };
export const PATH = makePath({
  points: [
    [0, 14], [0, 8.4], [0.7, 3.4], [3.4, -0.9], [8, -3.2], [14, -3.8], [20, -3.4], [26.4, -4.1], [32.4, -5.6], [37.2, -7], [40.4, -9.6], [41.3, -13.8],
    [39.6, -17.8], [37, -21], [37.2, -25], [39.4, -28.8], [42.8, -31.2], [45.9, -34], [46.5, -38.6], [44.9, -42.6], [42.6, -46], [42.2, -50.4], [42.2, -58.6],
  ],
  profile: [[0, 0], [300, 0]],
  // 廟埕寬、老街中等、九曲巷窄、天井又寬
  halfWidth: (s) => 4.4 - 1.5 * smooth(9, 17, s) - 0.95 * smooth(48, 53, s) + 2.6 * smooth(S.yard, S.yard + 2, s) - 4.6 * smooth(end + 1, end + 1.8, s),
  slope: ({ base }) => base,
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 房子的牆離路中間多遠：老街、九曲巷
export const STREET_WALL = 4.05;
export const LANE_WALL = 2.02;

// ── 廟埕、天后宮、街區 ──
export const TEMPLE = { x: 1, z: -12.4, half: 11.2 };
export const PLAZA = { x0: -13.4, x1: 13.2, z0: 19, z1: -11 };
// 中山路（東西向）、東邊的街（南北向）
export const ZHONGSHAN = { z: 22.8, half: 3.2, x0: -46, x1: 70 };
export const EAST = { x: 47.4, half: 2.7, z0: 22.8, z1: -5.2 };
// 茶坊的天井
export const YARD = { x: 42.2, z0: -50.2, z1: -61, half: 6.2 };

// ── 三輪車繞一圈 ──
const LOOP = new CatmullRomCurve3(([
  [6.3, 5], [6.9, 9.2], [9.4, 14.6], [14, 20], [21, 22.7], [30, 22.9], [39, 22.7], [44.8, 20.6], [47.2, 15.4], [47.4, 7.6], [46.4, 0.4], [42.4, -4.1],
  [36.2, -5.4], [31.6, -4.3], [26, -2.9], [20, -2.2], [14, -2.3], [9.8, -0.7], [7.1, 1.9],
] as const).map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
export const LOOP_LEN = LOOP.getLength();
export function loopAt(u: number): { x: number; z: number; tx: number; tz: number } {
  const k = (((u % LOOP_LEN) + LOOP_LEN) % LOOP_LEN) / LOOP_LEN;
  const [p, t] = [LOOP.getPointAt(k), LOOP.getTangentAt(k)];
  const len = Math.hypot(t.x, t.z) || 1;
  return { x: p.x, z: p.z, tx: t.x / len, tz: t.z / len };
}
const around = LOOP.getSpacedPoints(160);
export function fromLoop(x: number, z: number): number {
  let best = Infinity;
  for (const p of around) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
  return Math.sqrt(best);
}
// 遠處的房子可不可以蓋在這裡（離路、廟、街、茶坊都夠遠）
export function vacant(x: number, z: number): boolean {
  if (x > PLAZA.x0 - 6 && x < 58 && z > -20 && z < 36) return false;
  if (x > -61 && x < 85 && z > ZHONGSHAN.z - 14 && z < ZHONGSHAN.z + 14) return false;
  if (x > TEMPLE.x - 19 && x < TEMPLE.x + 19 && z > -38 && z < 0) return false;
  if (Math.abs(x - EAST.x) < 11 && z > -20 && z < 40) return false;
  if (Math.abs(x - YARD.x) < 13 && z < -40 && z > -72) return false;
  return nearest(x, z).dist > 11.5;
}
