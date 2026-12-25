// 金澤的路線和地形：東茶屋街（筆直的石板路）→ 梅之橋、淺野川 → 兼六園的園門 → 沿著曲水 → 霞之池南岸。往裡走是 -z。
// 池子的水面在 y = 0；淺野川低一點。給鏡頭用的地面是 groundAt（河、池子上停在水面），畫出來的地形是 landAt。
import { makePath, noise, smooth, type Path } from '../path';

type P2 = readonly [number, number];
// 茶屋的牆離路中間多遠、街到哪裡
export const WALL = 3.6;
export const STREET = { from: -9, to: 36.6 };
export const RIVER = { z0: -15.6, z1: -25.4, y: -2.1 };
export const BRIDGE = { from: 39, to: 50 };
export const GATE_S = 57;
export const PLAZA_S = 95;

let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 24], [0, 14], [0, 4], [0, -6], [0, -14], [0, -20], [0, -27], [0.4, -33.5], [2.6, -40.5], [7.4, -46.5], [13.2, -51.5], [18, -57.5], [20.6, -64.5], [21, -71.9],
  ],
  // 橋微微拱起來
  profile: [
    [0, 0], [38, 0], [39.6, 0.12], [41.4, 0.34], [43, 0.46], [44.5, 0.5], [46, 0.46], [47.6, 0.34], [49.4, 0.14], [51, 0.06], [56, 0.24], [63, 0.8], [78, 0.86], [92, 0.56], [96, 0.5], [200, 0.5],
  ],
  halfWidth: (s) => 2.95 - 1.45 * smooth(36.8, 38.8, s) + 0.3 * smooth(50, 53, s) + 3.8 * smooth(PLAZA_S - 2.4, PLAZA_S + 1.4, s) - 5.6 * smooth(end + 1.2, end + 2, s),
  slope: ({ x, z }) => Math.max(landAt(x, z), z < RIVER.z0 && z > RIVER.z1 ? RIVER.y : 0.02),
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const stepY = (s: number) => heightAt(s) + 0.02;

const segment = (x: number, z: number, [ax, az]: P2, [bx, bz]: P2) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return { t, d: Math.hypot(x - ax - dx * t, z - az - dz * t) };
};

// ── 霞之池：一個大橢圓，東邊伸出小岬（徽軫燈籠站在尖端）、裡面一座蓬萊島、西北是唐崎松的岸 ──
export const POND = { cx: 22, cz: -89.6, rx: 22, rz: 15.2 };
export const KOTOJI = { x: 24.3, z: -83.8 };
export const ISLAND = { x: 32.6, z: -95.5 };
export const PINE = { x: 10.2, z: -103.4 };
export const NIJI = { x: 29.2, z0: -75.2, z1: -82 };
// 離岸邊多遠：水裡是正的
export function pondIn(x: number, z: number): number {
  const [dx, dz] = [x - POND.cx, z - POND.cz];
  const R = Math.hypot(dx, dz);
  const k = Math.hypot(dx / POND.rx, dz / POND.rz) || 0.001;
  const wob = noise(x * 0.17 + 3, z * 0.17) * 1.3 * smooth(-77, -82, z);
  const body = Math.min(14, R / k - R) + wob;
  const cape = segment(x, z, [47, -85], [26.6, -84]);
  const land1 = cape.d - (1.35 + (1 - cape.t) * 2.6);
  const land2 = Math.hypot((x - ISLAND.x) / 1.35, z - ISLAND.z) - 2.6 + noise(x * 0.5, z * 0.5) * 0.4;
  return Math.min(body, land1, land2);
}

// ── 曲水：從園門旁邊的石頭間流出來，沿著路的右邊，流進池子 ──
export const STREAM: P2[] = [];
for (let s = 60; s <= 85; s += 2.5) { const q = toWorld(s, 4.5 + Math.sin(s * 0.42) * 0.75); STREAM.push([q.x, q.z]); }
STREAM.push([25.4, -58], [29.6, -63.6], [32.2, -69.6], [34.4, -74.8], [33.6, -79.4]);
const streamAt: number[] = [0];
for (let i = 1; i < STREAM.length; i += 1) streamAt.push(streamAt[i - 1]! + Math.hypot(STREAM[i]![0] - STREAM[i - 1]![0], STREAM[i]![1] - STREAM[i - 1]![1]));
export const STREAM_LEN = streamAt[streamAt.length - 1]!;
export const streamY = (u: number) => 0.56 - 0.55 * Math.min(1, u / (STREAM_LEN - 5));
export function stream(x: number, z: number): { d: number; u: number } {
  let best = { d: Infinity, u: 0 };
  for (let i = 0; i + 1 < STREAM.length; i += 1) {
    const q = segment(x, z, STREAM[i]!, STREAM[i + 1]!);
    if (q.d < best.d) best = { d: q.d, u: streamAt[i]! + q.t * (streamAt[i + 1]! - streamAt[i]!) };
  }
  return best;
}
export const streamHalf = (u: number) => 0.72 + 0.2 * Math.sin(u * 0.7) + 1.1 * smooth(STREAM_LEN - 7, STREAM_LEN, u);

// 畫出來的地形
export function landAt(x: number, z: number): number {
  if (z > RIVER.z0) return -0.06;
  if (z > RIVER.z1) return RIVER.y - 0.55 + noise(x * 0.12, z * 0.3) * 0.5;
  const n = nearest(x, z);
  const d = Math.max(0, n.dist - halfWidth(n.s));
  let y = heightAt(n.s) - 0.09 + smooth(0, 2.6, d) * (0.16 + noise(x * 0.15, z * 0.15) * 0.34 + noise(x * 0.5, z * 0.5) * 0.08);
  // 園子四周慢慢高起來
  y += smooth(-28, -42, z) * (smooth(-5, -26, x) * 3.4 + smooth(46, 66, x) * 3.6) + smooth(-106.5, -124, z) * 4.6;
  const w = pondIn(x, z);
  if (w > 0) return -0.14 - 0.9 * smooth(0, 3.4, w) + noise(x * 0.6, z * 0.6) * 0.07;
  // 小岬、島：矮矮的
  if (z < -79 && z > -101 && x > 24 && x < 47) y = Math.min(y, 0.42);
  const rim = smooth(0, 1.5, -w);
  y = 0.07 + (y - 0.07) * rim;
  const q = stream(x, z);
  const hw = streamHalf(q.u);
  if (q.d < hw + 1.5) {
    const level = streamY(q.u);
    const bed = level - 0.24;
    y = q.d < hw ? bed : bed + (Math.max(y, level + 0.08) - bed) * smooth(hw - 0.1, hw + 0.9, q.d);
  }
  return y;
}
// 給共用的種樹函式用：站在畫出來的地形上
export const LAND: Path = { ...PATH, groundAt: (x, z) => landAt(x, z) };
