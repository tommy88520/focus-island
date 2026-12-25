// 沖繩・首里城的路線和地形：國際通廣場 → 守禮門 → 夾在弧形石牆中間的石階 → 城牆上的展望台 → 城門 → 御庭。往裡走是 -z，左手邊（-x）是那霸的紅瓦和海。
// 地形分三塊：廣場和町（往西一路低到海邊）、石階內側的小丘（前面有一道牆擋土）、城牆圍起來的御庭（平的）。
import { makePath, noise, smooth, type Near } from '../path';

type P2 = readonly [number, number];
export const TOP = 12;
export const SEA_Y = -10.6;
// 御庭、正殿、城門都在這條中線上
export const CX = 18;
export const GATE_Z = -40.2;
export const HALL_Z = -71;
export const SHUREI_S = 18;
export const LOOKOUT = { from: 47.5, to: 57 };
export const STAIRS = [[25, 35.5], [39, 47.2], [59.5, 69.5]] as const;

const PROFILE: [number, number][] = [[0, 0], [16, 0], [20, 0.12], [25, 0.25], [35.5, 4.2], [39, 4.6], [47.2, 7.8], [50, 8], [59.5, 8.2], [69.5, 11.4], [80, TOP], [300, TOP]];
const levelAt = (s: number) => {
  for (let i = 1; i < PROFILE.length; i += 1) {
    const [s1, h1] = PROFILE[i]!;
    const [s0, h0] = PROFILE[i - 1]!;
    if (s <= s1) return h0 + ((h1 - h0) * Math.max(0, s - s0)) / (s1 - s0);
  }
  return TOP;
};
const bulge = (s: number) => smooth(45, 48.6, s) * (1 - smooth(56, 59.4, s));
const half = (s: number) => 5.5 - 3.2 * smooth(12.6, 16.2, s) + 0.3 * smooth(20, 23, s) + 1.8 * bulge(s) - 0.3 * smooth(78, 81, s) + 6.6 * smooth(85.8, 88.6, s);
// 左邊矮牆離路中間多遠（展望台往外凸一塊）
export const edgeL = (s: number) => 3.15 + 3.7 * bulge(s);
export const edgeR = (s: number) => half(s) + 0.85;

// 城牆：御庭那一圈（左半、右半各從城門開始），小丘前面那道
export const CASTLE_L: P2[] = [[13.4, -40.2], [8, -37.8], [1.4, -35.6], [-4.6, -36], [-9.4, -40.4], [-11, -49], [-10.6, -64], [-9, -80], [-7, -96]];
export const CASTLE_R: P2[] = [[22.6, -40.2], [29, -38.8], [36, -40], [41.4, -45], [43.6, -58], [43.8, -78], [42, -96]];
export const FRONT: P2[] = [[3.3, 5.6], [9, 3.6], [18, 3.8], [27, 1.6], [35, -5], [40, -15], [42.4, -28], [41.6, -44]];

const inside = (poly: readonly P2[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, zi] = poly[i]!;
    const [xj, zj] = poly[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const away = (poly: readonly P2[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 0; i < poly.length; i += 1) {
    const [ax, az] = poly[i]!;
    const [bx, bz] = poly[(i + 1) % poly.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
export const CASTLE: P2[] = [...CASTLE_L, ...[...CASTLE_R].reverse()];
export const inCastle = (x: number, z: number) => inside(CASTLE, x, z);

// 町：廣場附近是平的，往西慢慢低到海邊，東邊和北邊有一點起伏
export const shoreX = (z: number) => -78 + noise(z * 0.021, 5) * 9 + noise(z * 0.07, 2) * 2.4;
export function townAt(x: number, z: number): number {
  const sx = shoreX(z);
  const t = Math.min(1, Math.max(0, (-20 - x) / (-20 - sx)));
  const wild = smooth(26, 60, Math.hypot(x, z - 18));
  const y = -9.7 * t ** 1.08 + smooth(48, 120, x) * 7 + (noise(x * 0.05, z * 0.05) * 1.1 + noise(x * 0.16, z * 0.16) * 0.3) * wild * (1 - t);
  return x < sx + 2 ? Math.max(-14, -9.5 - (sx + 2 - x) * 0.24) : y;
}
// 小丘上面的高度（石階的右邊）
const moundAt = (z: number) => 5 + 5.6 * smooth(-1, -31, z);
let mound: P2[] = [];

// 路以外的地（路上的由 makePath 管）
export function landAt(x: number, z: number, n: Near): number {
  if (inCastle(x, z)) return TOP - 0.1;
  const p = levelAt(n.s) - 0.1;
  const rough = noise(x * 0.22, z * 0.22) * 0.32 + noise(x * 0.6, z * 0.6) * 0.09;
  if (n.lat > 0 && n.s > 21 && inside(mound, x, z)) {
    const d = Math.max(0, n.lat - half(n.s));
    const b = moundAt(z) + rough * smooth(0.6, 3, d);
    // 下半段右邊是高牆，牆後面直接就是小丘；過了展望台是緩緩的草坡
    if (n.s < 46) return d < 1.25 ? p : b;
    return p + (b - p) * smooth(0.4, 7, d);
  }
  const town = townAt(x, z);
  const d = Math.max(0, n.lat < 0 ? -n.lat - edgeL(n.s) - 0.15 : Math.max(Math.abs(n.lat), n.dist) - half(n.s) - 0.1);
  const drop = Math.max(0, p - town);
  const a = town + drop * (1 - smooth(0, 3 + drop * 1.5, d));
  const c = town + Math.max(0, 10.6 - town) * (1 - smooth(1.5, 25, away(CASTLE, x, z)));
  const hill = Math.max(a, n.s > 58 && n.lat < 0 && d < 9 ? p + (Math.min(TOP - 1.2, p + 0.6) - p) * smooth(0, 5, d) : -99, n.s < 24 ? town : c);
  return hill + rough * smooth(0.5, 5, d) * smooth(0.4, 3, hill - town + 0.4);
}

let end = Infinity;
export const PATH = makePath({
  points: [[0, 28], [0, 22], [0, 14], [0, 6], [-3.5, -2], [-7.5, -9], [-8.5, -17], [-5, -24], [2, -28.5], [10, -31.2], [16.2, -35], [CX, -42], [CX, -50], [CX, -62]],
  profile: PROFILE,
  halfWidth: (s) => (s > end + 1.5 ? 0.5 : half(s)),
  slope: ({ x, z, near }) => landAt(x, z, near),
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
mound = [
  ...Array.from({ length: 31 }, (_, i): P2 => { const f = frameAt(21 + i * 2); return [f.x, f.z]; }),
  [22.6, -40.2], [29, -38.8], [36, -40], [41.4, -45], [41.6, -44],
  ...[...FRONT].reverse().slice(1),
];

// 石階一格一格踩，坡道是順的
export const STEP = 0.42;
export const onStairs = (s: number) => STAIRS.some(([a, b]) => s > a && s < b);
export const stepY = (s: number) => (onStairs(s) ? heightAt(Math.floor(s / STEP) * STEP + STEP / 2) : heightAt(s)) + 0.02;
