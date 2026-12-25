// 平溪十分的路線：十分老街（人走在鐵軌上）→ 往右離開鐵軌 → 靜安吊橋跨過基隆河 → 林間步道 → 十分瀑布的觀瀑台。往前走是 -z，河在右邊（+x）。
import { makePath, noise, smooth, type Near } from '../path';
import { makeLine } from '../rail';

// 河面、瀑布頂的河面、瀑布的位置（正面朝 +z）
export const WATER = -5;
export const UPPER = 8.6;
export const FALLS = { x: 28, z: -94, half: 17.5 };
// 店面離鐵軌中心多遠；老街從 s 幾公尺到幾公尺（s = 20 - z）
export const FRONT = 3.5;
export const STREET = { from: -5, to: 38 };
export const DECK_Y = -2.2;

// 鐵軌：車站後面 → 老街正中間 → 往左彎進山裡的隧道 → 從瀑布旁邊的山壁出來，停在河邊看得到瀑布的地方
export const TRACK_Y = -0.16;
export const TRACK = makeLine([
  [0, TRACK_Y, 96], [0, TRACK_Y, 70], [0, TRACK_Y, 44], [0, TRACK_Y, 20], [0, TRACK_Y, 0], [0, TRACK_Y, -20], [-0.7, TRACK_Y, -32], [-4.4, TRACK_Y, -43], [-10.8, TRACK_Y, -51.6], [-19.6, TRACK_Y, -57.8], [-24.6, TRACK_Y, -61.8], [-26, TRACK_Y, -67.4], [-22.8, TRACK_Y, -72], [-17, TRACK_Y, -73.5], [-10, TRACK_Y, -73.3], [-2, TRACK_Y, -72.9], [5, TRACK_Y, -72.6],
], 480);
export const PORTAL = TRACK.nearest(-17.5, -56.6).d;
// 隧道另一頭；不在隧道裡的才要整平、不種樹
export const PORTAL2 = TRACK.nearest(-13, -73.4).d;
export const inTunnel = (d: number, pad = 0) => d > PORTAL + pad && d < PORTAL2 - pad;

export const riverX = (z: number) => 24 + 0.14 * Math.max(0, z + 31) - 8.5 * smooth(33, 60, -z) + 12.5 * smooth(64, 80, -z);
export const riverHalf = (z: number) => 6.3 + noise(z * 0.13, 5) * 0.5 + 13.2 * smooth(66, 81, -z);

// 沒有路的時候地面長什麼樣子
export function landAt(x: number, z: number): number {
  const n = noise(x * 0.17 + 3, z * 0.17) * 0.7 + noise(x * 0.5 + 9, z * 0.5) * 0.2;
  const east = x > riverX(z);
  const wild = smooth(11, 17, Math.abs(x + 1)) + smooth(24, 34, -z) * (1 - smooth(11, 17, Math.abs(x + 1)));
  let y = n * wild;
  if (east) {
    y += DECK_Y * smooth(36, 62, -z);
    y += Math.max(0, x - 46) * 0.55 + Math.max(0, z + 12) * 0.3 * smooth(34, 44, x);
  } else {
    y += Math.max(0, -12.5 - x) * 0.55;
    y += Math.max(0, -z - 45) * 0.44 * smooth(-10, 2, -x);
    // 瀑布旁邊的河岸：矮一點，火車上看得到瀑布
    y -= Math.max(0, y + 0.5) * smooth(-9, -1, x) * smooth(63, 70, -z);
  }
  y += Math.max(0, z - 60) * 0.35 * smooth(4, 12, Math.abs(x));
  y += (noise(x * 0.06 + 20, z * 0.06) * 2.4) * smooth(3, 14, y);
  // 鐵軌那一條是平的，到隧道口為止
  const q = TRACK.nearest(x, z);
  if (!inTunnel(q.d, 1)) {
    const flat = (1 - smooth(1.9, 6, q.dist)) * (q.d < PORTAL2 - 1 ? 1 - smooth(PORTAL - 0.5, PORTAL + 0.8, q.d) : smooth(PORTAL2 - 0.8, PORTAL2 + 0.5, q.d));
    y += (TRACK_Y - 0.3 - y) * flat;
  }
  const across = Math.abs(x - FALLS.x);
  if (z < FALLS.z) {
    // 瀑布頂上：河床，兩邊是林子
    const bank = UPPER + 1.2 + n + Math.max(0, across - 20) * 0.32 + Math.max(0, -z - 112) * 0.12;
    return UPPER - 0.7 + (Math.max(bank, y) - UPPER + 0.7) * smooth(FALLS.half - 0.5, FALLS.half + 2.5, across);
  }
  // 瀑布兩邊的岩壁
  y = Math.max(y, (UPPER + 1.4 + n) * smooth(83, 93, -z) * smooth(FALLS.half + 0.4, FALLS.half + 3.4, across) + y * (1 - smooth(83, 93, -z)));
  const e = Math.abs(x - riverX(z)) - riverHalf(z);
  return WATER - 1.3 + (y - WATER + 1.3) * smooth(-1.4, 3, e + noise(x * 0.4, z * 0.4) * 0.5);
}

// 吊橋、花生捲攤車的小空地、觀瀑台從 s 幾公尺開始（路量好以後填進來）
export const BRIDGE = { from: 0, to: 0, x0: 15.5, x1: 32.5, z: -31, sag: 0.62 };
export const REST = { s: 0 };
export const DECK = { from: 0 };
const profile: [number, number][] = [[0, 0]];
let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 20], [0, 12], [0, 4], [0, -4], [0, -11], [0, -17], [1, -22], [4.2, -26.8], [9, -30], [14.5, -31], [19, -31], [24, -31], [29, -31], [33, -31.1], [36.8, -32.6], [39.3, -36], [39.4, -41], [37.2, -46.4], [33.8, -51.4], [31, -57], [29.5, -63], [29, -70.4],
  ],
  profile,
  halfWidth: (s) => 3.2 - 0.8 * smooth(36, 40, s) + 0.7 * smooth(45, 48, s) - 1.9 * smooth(BRIDGE.from - 2.2, BRIDGE.from - 0.2, s) + 0.7 * smooth(BRIDGE.to, BRIDGE.to + 1.6, s)
    + 1.6 * smooth(REST.s - 4, REST.s - 1.5, s) * (1 - smooth(REST.s + 1.5, REST.s + 4, s)) + 3.7 * smooth(DECK.from - 1.8, DECK.from, s) - 5.6 * smooth(end + 0.2, end + 0.7, s),
  slope: ({ x, z, near: { s }, base, d }) => {
    const land = landAt(x, z);
    if (s > BRIDGE.from && s < BRIDGE.to) return Math.min(land, base);
    return base + (land - base) * smooth(0, 3.4, d);
  },
});
{
  const at = (x: number, z: number) => PATH.nearest(x, z).s;
  end = PATH.LENGTH;
  BRIDGE.from = at(BRIDGE.x0, BRIDGE.z);
  BRIDGE.to = at(BRIDGE.x1, BRIDGE.z);
  REST.s = at(35.4, -49);
  DECK.from = end - 9.6;
  profile.push([BRIDGE.from, 0]);
  for (let k = 1; k < 10; k += 1) profile.push([BRIDGE.from + ((BRIDGE.to - BRIDGE.from) * k) / 10, -BRIDGE.sag * 4 * (k / 10) * (1 - k / 10)]);
  profile.push([BRIDGE.to, 0], [BRIDGE.to + 4, -0.02], [REST.s - 3, -1.05], [REST.s + 3, -1.1], [DECK.from - 2, DECK_Y], [400, DECK_Y]);
}
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const onBridge = (s: number) => s > BRIDGE.from && s < BRIDGE.to;

// 吊橋旁邊往河邊的石階：從 x 往河那邊 n 階
export const STEPS = { x: 13.1, z0: -28.7, z1: -22.6, rise: 0.42, run: 0.62, n: 13 };

// 畫出來的地面：街上鋪了石板和道碴、觀瀑台和吊橋是架高的，都比走的地方低
export function meshAt(x: number, z: number, near: Near): number {
  const land = landAt(x, z);
  if (Math.abs(x) < 9 && z > -18.6 && z < 27) return -0.55;
  if (x > STEPS.x - 0.3 && x < 23 && z > STEPS.z0 - 0.3 && z < STEPS.z1 + 0.3) return Math.min(land, -0.75 - (x - STEPS.x) * (STEPS.rise / STEPS.run));
  const { s, dist } = near;
  if (onBridge(s)) return Math.min(land, -0.5);
  const base = heightAt(s) - 0.12;
  const y = base + (land - base) * smooth(0, 3.4, Math.max(0, dist - halfWidth(s)));
  if (s > DECK.from - 0.8 && dist < 9) return Math.min(y, DECK_Y - 0.45, land);
  return y;
}

// ── 吊橋輕輕晃：畫面（shader）和走在上面的人用同一個算法 ──
export const swing = { t: 0, k: 0.03 };
export const bounce = (u: number, t: number, k: number) => Math.sin(Math.PI * u) * k * (Math.sin(t * 2.1 + u * 5) + 0.55 * Math.sin(t * 3.3 - u * 9));
export const stepY = (s: number) => {
  const y = heightAt(s) + 0.02;
  return onBridge(s) ? y + bounce((s - BRIDGE.from) / (BRIDGE.to - BRIDGE.from), swing.t, swing.k) : y;
};
