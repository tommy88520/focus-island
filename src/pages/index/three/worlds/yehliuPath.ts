// 野柳的路線：地質公園入口（高一層的平台）→ 走下海蝕平台、蕈狀岩群 → 往西彎到女王頭 → 燭台石、仙女鞋、豆腐岩 → 爬上岬角的小山、涼亭 → 繞過燈塔，盡頭回頭看整條岬角。
// 岬角往 -z 伸進海裡，西邊（-x）是夕陽和浪大的那一側，東邊（+x）是基隆嶼。
import { makePath, noise, smooth } from '../path';

type P2 = readonly [number, number];
export const SEA_Y = -1.25;
// 太陽（月亮）在哪個方位（跟鏡頭同一種角度：0 是 -z、往右是正）
export const SUN_YAW = -1.15;

// ── 海岸線（陸地的外框，一圈）──
const WEST: P2[] = [[-14, 10], [-13, 3], [-14, -5], [-17.5, -12], [-23, -18.5], [-28, -24], [-30.2, -31], [-28.4, -37], [-24, -43], [-20.4, -48.5], [-19.6, -54], [-20.8, -60], [-19, -67], [-14, -74], [-6, -78], [3, -78.6], [11, -75], [16.6, -68], [18.4, -59], [18, -50], [19.8, -42], [19.6, -34], [17, -26], [17.6, -16], [20.4, -6], [21.6, 4], [25, 13], [33, 21]];
const COAST: P2[] = [...WEST, [48, 26], [72, 32], [130, 44], [130, 150], [-150, 150], [-150, 8], [-120, 2], [-96, 6], [-76, 14], [-66, 26], [-19, 26], [-15.5, 17]];
export const CAPE = WEST;
// 離海岸多遠：陸地是正的、海是負的
export function inland(x: number, z: number): number {
  let bd = Infinity;
  let inside = false;
  for (let i = 0; i < COAST.length; i += 1) {
    const [ax, az] = COAST[i]!;
    const [bx, bz] = COAST[(i + 1) % COAST.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2);
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) inside = !inside;
  }
  return Math.sqrt(bd) * (inside ? 1 : -1);
}

// ── 陸地 ──
export const HILL = { x: -1, z: -59.6, h: 10 };
// 涼亭在小山東南邊凸出來的一塊
export const PAVILION = { x: 10.8, z: -46.8, yaw: -2.42, y: 4.72 };
export const hillAt = (x: number, z: number) => Math.max(HILL.h * (1 - smooth(3.5, 20, Math.hypot(x - HILL.x, (z - HILL.z) * 1.02))), (PAVILION.y - 0.1) * (1 - smooth(3.4, 9.5, Math.hypot(x - PAVILION.x, z - PAVILION.z))));
// 海邊：平台一層一層掉下去，最後沉到水裡
const LEDGE: P2[] = [[-5, -5], [-1.3, -3], [0, -1.7], [0.45, -0.95], [1.3, -0.72], [1.55, -0.38], [2.5, -0.26], [2.75, -0.04], [3.6, 0]];
function ledge(i: number): number {
  if (i <= LEDGE[0]![0]) return LEDGE[0]![1];
  for (let k = 1; k < LEDGE.length; k += 1) {
    const [b, h1] = LEDGE[k]!;
    const [a, h0] = LEDGE[k - 1]!;
    if (i <= b) return h0 + ((h1 - h0) * (i - a)) / (b - a);
  }
  return 0;
}
export function landAt(x: number, z: number, i = inland(x, z)): number {
  const rag = i + noise(x * 0.3, z * 0.3) * 1.25 + noise(x * 0.85 + 5, z * 0.85) * 0.5;
  // 平台：微微起伏，一層一層的岩層
  const roll = 0.14 + noise(x * 0.075 + 2, z * 0.075) * 0.3 + noise(x * 0.24, z * 0.24 + 9) * 0.14;
  let y = roll + (Math.round(roll / 0.2) * 0.2 - roll) * 0.62;
  // 入口那邊高一層；再往南是山
  y += 2.2 * smooth(-3.2, 4.8, z + noise(x * 0.4, 3) * 0.7) * smooth(0.5, 5, i) * (1 - smooth(24, 34, Math.abs(x)));
  y += 0.8 * smooth(24, 34, Math.abs(x)) * smooth(0, 4, i);
  const back = Math.max(0, i - 14) * smooth(24, 46, z + 0.16 * Math.abs(x));
  y += Math.min(46, back * 0.55) * (0.8 + noise(x * 0.03, z * 0.03) * 0.5) + noise(x * 0.1, z * 0.1) * 1.4 * smooth(0, 10, back);
  y += hillAt(x, z) * smooth(0.5, 7, i) + noise(x * 0.3 + 7, z * 0.3) * 0.35 * smooth(0.8, 3, hillAt(x, z));
  return y + ledge(rag);
}

let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 11], [0, 5.6], [0.3, 0], [0, -8], [-2.8, -14.8], [-7.8, -19.6], [-13, -23.6], [-16.4, -28.8], [-16.2, -33.8], [-12.6, -38], [-6.6, -40.4], [0, -42.6], [5.2, -46.2], [8.2, -51.2], [9, -57], [8.2, -61.8], [4.8, -65.2], [-0.4, -66.4], [-5.6, -66.2], [-9.2, -63.6], [-10.8, -60], [-11.8, -55.8], [-12.4, -52],
  ],
  profile: [[0, 2.35], [6, 2.35], [14, 0.2], [61, 0.2], [64, 0.45], [77, 4.7], [82, 4.8], [96, 7.3], [101, 7.4], [200, 7.4]],
  halfWidth: (s) => 3.2 - 1.2 * smooth(4.4, 6, s) + 0.6 * smooth(13, 16, s) - 0.35 * smooth(34, 38, s) - 0.75 * smooth(60, 64, s) + 0.9 * smooth(end - 8, end - 5.5, s) - 2.7 * smooth(end + 0.4, end + 1, s),
  slope: ({ x, z, near: { s }, base, d }) => {
    const y = landAt(x, z);
    // 山上的步道邊坡陡一點，平台上慢慢接起來
    return base + (y - base) * smooth(0, 2.6 - 0.8 * smooth(61, 67, s), d);
  },
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 走到哪一段（公尺）：下到平台、女王頭、小山的石階、涼亭、盡頭的觀景平台
const at = (x: number, z: number) => nearest(x, z).s;
export const S = { flat: 14, queen: at(-16.6, -30.5), hill: 62.5, pavilion: at(6.9, -48.4), deck: end - 7 };
// 地標
export const QUEEN = { x: -23, z: -30.2 };
// 女王的臉朝哪邊：從路上看過去是正側面
export const QUEEN_FACE = 0.28;
export const LIGHT = { x: -4.4, z: -60.6 };
export const SHOE = { x: -13, z: -42.8 };
export const CANDLES: readonly (readonly [number, number, number])[] = [[-9, -34.2, 1], [-17.6, -42.2, 0.86], [-20.4, -45, 0.66], [2.2, -37.4, 0.74]];
export const TOFU = { x: -3.6, z: -34.4, ry: 0.42 };
export const PRINCESS = { x: -19.6, z: -37.4 };
export const STATUE = { x: 8.6, z: -9.6 };
// 石階一階一階；平台上走在岩石上
const STEP = 0.42;
export const stairs = (s: number) => (s > 6 && s < 14) || (s > 63.5 && s < 77) || (s > 82 && s < 96);
export const stepY = (s: number) => (stairs(s) ? heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + 0.02 : heightAt(s) + 0.02 - 0.1 * smooth(13.6, 14.6, s) * (1 - smooth(62.4, 63.4, s)));
