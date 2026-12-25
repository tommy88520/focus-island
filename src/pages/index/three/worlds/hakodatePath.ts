// 函館・八幡坂：坡頂的石板廣場 → 筆直的石板坡道一路往下 → 過市電的馬路 → 港邊的廣場 → 往左轉到金森紅磚倉庫前的岸邊。
// 往港口走是 -z；整座山腳的町都跟著坡道往下斜，山在後面（+z）。
import { makePath, noise, smooth } from '../path';

export const TOP = 15;
// 馬路（路緣到路緣）、兩條軌道的中間、岸壁在哪（沿坡道幾公尺，也就是 -z）
export const ROAD = { from: 73.6, to: 82.2, west: 76.1, east: 79.7 };
export const QUAY = 110.6;
export const SEA_Y = -1.7;
// 坡道：石板的半寬、房子的牆離路中間多遠
export const LANE = 3.3;
export const WALL = 6.5;

// 坡度：上面陡、下面緩，站在坡頂才看得到整條路；頭尾慢慢接平
const N = 146;
const DS = 0.5;
const drop: number[] = [0];
for (let i = 0; i < N; i += 1) {
  const s = (i + 0.5) * DS;
  const g = (0.29 - 0.12 * Math.min(1, Math.max(0, (s - 6) / 60))) * smooth(1.4, 6.6, s) * (1 - smooth(63, 72.5, s));
  drop.push(drop[i]! + g * DS);
}
const K = TOP / drop[N]!;
export function hillAt(s: number): number {
  const k = Math.min(N, Math.max(0, s / DS));
  const i = Math.min(N - 1, Math.floor(k));
  return TOP - K * (drop[i]! + (drop[i + 1]! - drop[i]!) * (k - i));
}

// 函館山：山頂的展望台在 SUMMIT
export const SUMMIT = { x: -4, z: 172 };
const bell = (x: number, z: number, cx: number, cz: number, wx: number, wz: number) => Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz) / wz) ** 2);
export function mountainAt(x: number, z: number): number {
  const up = 60 * bell(x, z, SUMMIT.x, SUMMIT.z, 62, 58) + 34 * bell(x, z, 92, 150, 58, 60) + 30 * bell(x, z, -104, 160, 60, 62) + 12 * bell(x, z, -40, 96, 40, 34);
  const rough = noise(x * 0.05, z * 0.05) * 5 + noise(x * 0.13 + 7, z * 0.13) * 2;
  return smooth(24, 74, z) * (up + rough * Math.min(1, up / 16));
}
// 整片地：山腳的町、廣場、山；東西兩邊都是海
export function landAt(x: number, z: number): number {
  const s = -z;
  if (s > QUAY - 0.2) return -0.35;
  const a = Math.abs(x);
  const wild = smooth(8, 15, a) * smooth(3, 12, s) * (1 - smooth(60, 70, s));
  const h = hillAt(s) + mountainAt(x, z) + noise(x * 0.16, z * 0.16) * 0.35 * wild;
  const shore = smooth(112 + noise(z * 0.04, 3) * 10, 150 + noise(z * 0.05, 8) * 12, a);
  return h * (1 - shore) - 5 * shore - 0.1;
}

export const PATH = makePath({
  points: [[0, 0], [0, -20], [0, -40], [0, -60], [0, -80], [0, -92], [-1.3, -98.2], [-5, -102.6], [-10.6, -104.2], [-18, -104.4], [-30, -104.4], [-42, -104.4]],
  profile: Array.from({ length: 75 }, (_, i) => [i, hillAt(i)] as const),
  // 除了起點後面的廣場都算窄的：鏡頭順著路轉，貼邊斜走也會跟著路走
  halfWidth: (s) => 6.2 - 3.6 * smooth(-1.5, 1.2, s),
  slope: ({ x, z }) => landAt(x, z),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
