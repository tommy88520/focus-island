// 清境草原的路線：路邊的鮮乳霜淇淋站 → 草坡往上 → 坡頂往右轉，沿著綿羊秀的看台走 → 看合歡山的長椅、滇緬小館、茶屋 → 往左上高空步道，走到凸出去的觀景台。
// 北（合歡山）是 -z、東是 +x，跟 2D 地圖同一個方向；圍欄、草坡、看台照 2D 的格子換算（mapX、mapZ）。
import { makePath, noise, smooth, type Near } from '../path';

const S = smooth;
// 2D 的格子 → 公尺：圍欄附近照比例，再往北的草坡拉長（2D 的草坡是斜斜看過去的）
export const mapX = (x: number) => 11 + (x - 23) * 1.15;
export const mapZ = (y: number) => (y >= 18.4 ? -1.5 - (25.4 - y) * 1.05 : y >= 16.4 ? -8.85 - (18.4 - y) * 2.2 : -13.25 - (16.4 - y) * 3.2);

// 綿羊秀的圍欄（北邊一道門）、剪羊毛的舞台、羊舍
export const ARENA = { x0: mapX(15), x1: mapX(31), z0: mapZ(18.4), z1: mapZ(25.4), gate0: mapX(16.4), gate1: mapX(19), y: 6.5 };
export const STAGE = { x0: mapX(23.4), x1: mapX(28.8), z0: mapZ(19.1), z1: mapZ(21.2) + 0.5, h: 0.5 };
export const BARN = { x: -5.6, z: -6.4, w: 6, d: 4.6 };
// 看台的五個座位（2D 的 BLEACHER_XS）、哪一條線上
export const BLEACHER_X = [18.4, 20.6, 22.8, 25, 27.2].map(mapX);
export const BLEACHER_Z = 5.25;

// 沿路的位置：看台、坡頂的長椅、滇緬小館、茶屋的露台、茶屋、高空步道、觀景台
export const SHOW = { from: 39, to: 56 };
export const YUNNAN_S = 59.6;
export const BENCH_S = 65.2;
export const TERRACE_S = 68.3;
export const TEA_S = 75.4;
export const WALK_S = 81;
export const DECK_LEN = 7.4;

let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 46], [0, 38], [-1.4, 30], [-2.2, 23], [-0.8, 16.4], [1.2, 11.4], [5.6, 8.6], [11.5, 8.1], [17.5, 8.1], [23.4, 7.4], [29.4, 5.4], [35.2, 2.6], [40.6, -1], [44.2, -6], [45.8, -12.4], [45.6, -19.4], [44.2, -26], [42.4, -32], [40.8, -37.4],
  ],
  profile: [
    [0, 3], [8, 3.05], [11, 3.4], [14, 4], [18, 5.05], [25, 7.2], [29, 8.45], [32, 9.1], [35, 9.4], [55, 9.45], [58, 9.75], [63, 10.95], [66, 11.35], [69, 11.5], [80, 11.6], [90, 11.8], [200, 12],
  ],
  // 草坡很寬，可以走進羊群裡；高空步道只有步道那麼寬
  halfWidth: (s) => 4.2 - 1 * S(9, 14, s) + 0.5 * S(56, 60, s) - 2 * S(76, WALK_S, s) + 2.9 * S(end - DECK_LEN, end - DECK_LEN + 1.2, s) - 4.4 * S(end + 0.4, end + 1, s),
  slope: ({ x, z, near, base, d }) => {
    const y = terra(x, z, near);
    const hang = hangAt(near.s);
    // 步道外面是懸崖：鏡頭往旁邊看的時候不跟著掉下去
    return hang > 0 ? y + (Math.max(y, base - 1.1) - y) * hang * (1 - S(5, 12, d)) : y;
  },
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const hangAt = (s: number) => S(78, 81.5, s);

// ── 地形 ──
// 草坡的最高點、懸崖的邊在哪裡
const CREST: readonly [number, number][] = [[-30, 14], [-12, 12.6], [-2, 11.5], [6, 10.3], [13, 9], [20, 7.6], [28, 6.6], [60, 6]];
const line = (pts: readonly [number, number][], v: number) => {
  for (let i = 1; i < pts.length; i += 1) {
    const [x1, y1] = pts[i]!;
    const [x0, y0] = pts[i - 1]!;
    if (v <= x1) { const t = S(0, 1, (v - x0) / (x1 - x0)); return y0 + (y1 - y0) * t; }
  }
  return pts[pts.length - 1]![1];
};
export const rimNorth = (x: number) => -36.5 + noise(x * 0.09, 5) * 2.4;
const rimEast = (z: number) => 41.4 + noise(z * 0.13, 9) * 1.2 + 15 * S(4, 20, z);
function land(x: number, z: number): number {
  // 南邊的長坡、坡頂的平地
  const south = 3 + 6.4 * Math.min(1, Math.max(0, (37 - z) / 23));
  const hills = 3.4 * S(-7, -26, x) * S(46, 24, z) + 2.4 * S(12, 34, x) * S(48, 26, z);
  const top = (z > 14 ? south : 9.4) + hills * S(8, 18, z) + 2 * S(22, 32, x) * S(20, 8, z);
  // 圍欄所在的低地和後面升上去的草坡
  const rise = (line(CREST, x) - ARENA.y) * S(-11.5, -34, z);
  const bowl = ARENA.y + rise;
  const west = 9.4 + 2.4 * S(-12, -30, x) + rise * 0.6;
  let y = top + ((bowl + (west - bowl) * S(-11, -17, x)) - top) * S(5.4, -0.6, z);
  // 長椅前面：往北慢慢低下去的山坳（從這裡看得到雲海）
  const dip = top + (4.6 - top) * S(2.5, -26, z);
  y += (dip - y) * S(21.5, 27, x);
  // 高空步道靠著的那座小山
  const spur = 11.5 - 8.5 * S(-9, -30, z);
  y += (Math.min(spur, top) - y) * S(30, 36, x) * S(8, 1, z);
  // 小小的起伏（圍欄裡是平的）
  const flat = S(2, 6, Math.max(ARENA.x0 - x, x - ARENA.x1, ARENA.z0 - z, z - ARENA.z1));
  y += (noise(x * 0.12 + 3, z * 0.12) * 0.6 + noise(x * 0.36 + 9, z * 0.36) * 0.16) * flat;
  // 四邊都往下掉進雲海
  const drop = (out: number, k: number) => (out > 0 ? out * k * S(0, 5, out) : 0);
  y -= drop(rimNorth(x) - z, 1.15) + drop(x - rimEast(z), 1.7) + drop(-34 + noise(z * 0.08, 2) * 3 - x, 0.8) + drop(z - 62 - noise(x * 0.08, 4) * 2, 0.75);
  // 台 14 甲線那一條是平的（兩頭彎進樹林裡）
  const road = S(47.5, 51, z) * S(63, 60, z) * S(70, 54, Math.abs(x - 3));
  y += (2.95 - y) * road;
  return Math.max(-34, y + noise(x * 0.21, z * 0.21 + 30) * 0.9 * S(5, -6, y));
}
// 畫出來的地面：路兩邊跟路一樣高、慢慢接到地形；高空步道下面是真的山坡
export function terra(x: number, z: number, near: Near = nearest(x, z)): number {
  const base = heightAt(near.s) - 0.1;
  const d = Math.max(0, near.dist - halfWidth(near.s));
  const hang = hangAt(near.s);
  let y = land(x, z);
  y += (base - y) * (1 - S(0, 5, d)) * (1 - hang);
  if (hang > 0) y += (Math.min(y, base - 0.5) - y) * hang * (1 - S(1.5, 5, d));
  return y;
}
