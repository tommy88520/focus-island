// 蘭嶼拼板舟的路線：山腳的環島公路、水芋田 → 石階往下穿過半埋在地下的傳統家屋 → 沙灘上一整排拼板舟 → 礁岩岬角看海蝕拱門。
// 海平面 y = 0。往 -z 是海，背後（+z）是山；到了沙灘往右（+x）走。
import { CatmullRomCurve3, Vector3 } from 'three';
import { makePath, noise, smooth } from '../path';

type P2 = readonly [number, number];
type Table = readonly P2[];
const read = (t: Table, v: number): number => {
  if (v <= t[0]![0]) return t[0]![1];
  for (let k = 1; k < t.length; k += 1) {
    const [b, h1] = t[k]!;
    const [a, h0] = t[k - 1]!;
    if (v <= b) return h0 + ((h1 - h0) * (v - a)) / (b - a);
  }
  return t[t.length - 1]![1];
};

// ── 海岸線：沙灘 → 上船的小灣 → 礁岩岬角 ──
export const COAST: readonly P2[] = [
  [-150, 26], [-122, 4], [-104, -6], [-84, -12], [-66, -24], [-50, -38], [-36, -48], [-22, -54], [-8, -57.5], [6, -58.5], [18, -58], [28, -56.5], [35, -53.2], [40, -51.4], [44.4, -52.6], [47, -57], [49, -63], [53, -68], [58.5, -70], [63.5, -67], [67, -60], [69, -50],
  [74, -40], [84, -33], [98, -28], [118, -22], [140, -6], [168, 16],
];
// 離海多遠：陸地是正的
export function inland(x: number, z: number): number {
  let bd = Infinity;
  let land = z > 20;
  for (let i = 0; i + 1 < COAST.length; i += 1) {
    const [ax, az] = COAST[i]!;
    const [bx, bz] = COAST[i + 1]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2);
    if (x >= ax && x < bx) land = z > az + ((x - ax) / dx) * dz;
  }
  return Math.sqrt(bd) * (land ? 1 : -1);
}

// ── 環島公路 ──
const ROAD_AT: readonly (readonly [number, number, number])[] = [
  [-150, 7, 50], [-122, 6.2, 30], [-100, 6, 19], [-78, 6.4, 11], [-58, 7.8, 5], [-38, 9.2, 2.6], [-18, 9.7, 4.6], [0, 9.7, 6.6], [20, 9.7, 7.4], [38, 9.4, 8], [54, 8.4, 6], [70, 7, -4], [86, 6, -12], [104, 6, -11], [124, 6.4, -2], [150, 7, 18],
];
const ROAD = new CatmullRomCurve3(ROAD_AT.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal');
ROAD.arcLengthDivisions = 700;
export const ROAD_LEN = ROAD.getLength();
export const ROAD_HALF = 2.4;
const NR = 420;
const samples = ROAD.getSpacedPoints(NR);
export interface OnRoad { u: number; y: number; d: number }
// 正的是靠山那邊
export function roadNear(x: number, z: number): OnRoad {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i <= NR; i += 1) {
    const p = samples[i]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const [a, b] = [samples[Math.max(0, best - 1)]!, samples[Math.min(NR, best + 1)]!];
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const p = samples[best]!;
  const [tx, tz] = [(b.x - a.x) / len, (b.z - a.z) / len];
  const [dx, dz] = [x - p.x, z - p.z];
  const along = dx * tx + dz * tz;
  return { u: (best / NR) * ROAD_LEN + along, y: p.y + ((b.y - a.y) / len) * along, d: -dx * tz + dz * tx };
}
// side 正的是靠山那邊
export function roadAt(u: number, side = 0): { x: number; y: number; z: number; tx: number; tz: number } {
  const k = Math.min(1, Math.max(0, u / ROAD_LEN));
  const p = ROAD.getPointAt(k);
  const t = ROAD.getTangentAt(k);
  const len = Math.hypot(t.x, t.z) || 1;
  const [tx, tz] = [t.x / len, t.z / len];
  return { x: p.x - tz * side, y: p.y, z: p.z + tx * side, tx, tz };
}

// ── 傳統家屋的地：挖下去的長方形。g 地面、f 坑底 ──
export interface Plot { x0: number; x1: number; z0: number; z1: number; g: number; f: number; near?: boolean }
export const PLOTS: readonly Plot[] = [
  { x0: -15, x1: -5.4, z0: -21.4, z1: -12.8, g: 8, f: 6.2, near: true },
  { x0: 5.6, x1: 15.2, z0: -31.2, z1: -22.6, g: 5.9, f: 4.1, near: true },
  { x0: -14.6, x1: -5, z0: -41.8, z1: -33.4, g: 4.05, f: 2.25, near: true },
  { x0: -31, x1: -21.6, z0: -20, z1: -11.8, g: 7.8, f: 6 },
  { x0: 20.4, x1: 29.8, z0: -30.6, z1: -22.4, g: 5.9, f: 4.1 },
  { x0: 19.4, x1: 28.8, z0: -14.8, z1: -6.6, g: 8.7, f: 6.9 },
  { x0: -31.6, x1: -22.2, z0: -36.4, z1: -28.2, g: 4.3, f: 2.5 },
];
// 水芋田 [x0, x1, z0, z1, 水面]
export const PADDIES: readonly (readonly [number, number, number, number, number])[] = [[6.4, 17, -2.8, 3, 9.44], [6.2, 16.8, -9.4, -3.6, 9.1]];
const outOf = (p: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => Math.max(p.x0 - x, x - p.x1, p.z0 - z, z - p.z1);

// ── 陸地 ──
const SAND: Table = [[-14, -3.4], [-6, -1.7], [0, 0], [3, 0.52], [8, 1.45], [11, 1.85], [15, 2.1]];
const ROCK: Table = [[-9, -6], [-3, -2.8], [-0.8, -1.1], [0, 0.3], [0.7, 1.5], [1.5, 2.3], [2.8, 2.66], [5, 2.8], [15, 2.9]];
// 部落的坡：一階一階的平台
const RISE: Table = [[15, 2.1], [17, 2.1], [20.6, 4], [24.4, 4], [28, 5.9], [33.4, 5.9], [38, 8], [46.2, 8], [49.8, 9.6], [66, 9.7]];
export const sandy = (x: number) => smooth(-33, -25, x) * (1 - smooth(41.6, 46.5, x));
export function hillAt(x: number, z: number, d: number): number {
  const up = Math.max(0, d - 3.4);
  const h = up * (0.36 + 0.4 * smooth(0, 34, up));
  const peak = 40 + 22 * noise(x * 0.017 + 2, 1.5) + 12 * noise(x * 0.05, 7);
  return Math.min(h, peak * (1 - Math.exp(-h / peak))) * (0.92 + 0.26 * noise(x * 0.045 + 3, z * 0.045)) + noise(x * 0.15, z * 0.15) * Math.min(1.3, up * 0.12);
}
export function landAt(x: number, z: number, i = inland(x, z)): number {
  const wob = noise(x * 0.27, z * 0.27);
  const s = sandy(x);
  const low = (s > 0 ? read(SAND, i + wob * 0.7) * s : 0) + (s < 1 ? (read(ROCK, i + wob * 1.3 + noise(x * 0.8 + 5, z * 0.8) * 0.55) + noise(x * 0.5, z * 0.5 + 4) * 0.2 * smooth(1, 4, i)) * (1 - s) : 0);
  if (i < 13) return low;
  const road = roadNear(x, z);
  let y = i < 15 ? low : Math.max(low, read(RISE, i));
  // 部落外面的坡沒有平台，一路斜上去
  const wild = 1 - smooth(-40, -33, x) * (1 - smooth(31, 39, x));
  if (wild > 0) y += (2.4 + Math.max(0, i - 13) * 0.16 + wob * 0.5 - y) * wild;
  y += noise(x * 0.36, z * 0.36 + 9) * 0.09;
  if (road.d > 0) y = road.y + hillAt(x, z, road.d);
  else y += (road.y - y) * (1 - smooth(ROAD_HALF + 0.4, ROAD_HALF + 5, -road.d));
  for (const p of PLOTS) { const o = outOf(p, x, z); if (o < 4.6) y += (p.g - y) * (1 - smooth(1.7, 4.6, o)); }
  for (const [x0, x1, z0, z1, w] of PADDIES) { const o = outOf({ x0, x1, z0, z1 }, x, z); if (o < 2) y += (w + 0.2 - y) * (1 - smooth(0.5, 2, o)); }
  return y - 0.07 * (1 - smooth(ROAD_HALF - 0.3, ROAD_HALF + 0.5, Math.abs(road.d)));
}

let end = Infinity;
export const PATH = makePath({
  points: [[0, 0], [0, -7], [-1.2, -13], [-1.2, -19], [0.6, -25], [0.8, -31], [1.6, -37], [3.2, -41.4], [7.6, -44.6], [15, -45.6], [24, -45.2], [32, -44.2], [39.6, -44.4], [45.8, -47.2], [50, -52.2], [53.2, -58], [55.6, -63.6]],
  profile: [[0, 9.62], [8, 9.62], [11.6, 8.02], [20.4, 8.02], [25, 5.92], [30.6, 5.92], [34.2, 4.05], [38, 4.05], [41.8, 2.12], [48, 1.92], [84, 1.92], [92, 2.86], [300, 2.92]],
  halfWidth: (s) => 3 - 1.3 * smooth(6.8, 8.6, s) + 0.4 * smooth(11.4, 12.6, s) * (1 - smooth(18.8, 20.2, s)) + 0.4 * smooth(25, 26, s) * (1 - smooth(29, 30.4, s)) + 0.8 * smooth(41.4, 44, s) - 0.4 * smooth(82, 87, s) + 1.2 * smooth(end - 8.5, end - 6, s),
  slope: ({ x, z, base, d }) => base + (landAt(x, z) - base) * smooth(0, 2.4, d),
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
const at = (x: number, z: number) => nearest(x, z).s;
export const S = { beach: at(7.6, -44.6), cove: at(39.6, -44.4), rock: at(47.4, -48.8), end: end - 8.5 };
// 石階一階一階
export const STEP = 0.36;
const FLIGHTS = [[8, 11.6], [20.4, 25], [30.6, 34.2], [38, 41.8]] as const;
export const stairs = (s: number) => FLIGHTS.some(([a, b]) => s > a && s < b);
export const stepY = (s: number) => (stairs(s) ? heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + 0.03 : heightAt(s) + 0.03);
export { FLIGHTS };

// 畫出來的地面：家屋的坑、水芋田挖下去（坑邊的斜面藏在石牆裡）
export const nearPath = (x: number, z: number) => x > -8 && x < 66 && z > -74 && z < 8;
export function meshY(x: number, z: number, i = inland(x, z)): number {
  for (const p of PLOTS) if (outOf(p, x, z) < 0.72) return p.f - 0.3;
  for (const [x0, x1, z0, z1, w] of PADDIES) if (outOf({ x0, x1, z0, z1 }, x, z) < 0.1) return w - 0.4;
  if (!nearPath(x, z) || z > 1.4) return landAt(x, z, i);
  const q = nearest(x, z);
  return q.dist > halfWidth(q.s) + 2.6 ? landAt(x, z, i) : groundAt(x, z, q);
}

// ── 體驗船繞的一圈：小灣 → 沿著沙灘外面 → 穿過海蝕拱門 → 岬角前面 → 回小灣 ──
// 拱門：路過的時候從沙灘、石階上剛好看穿過去。tx、tz 是船穿過去的方向
export const ARCH = { x: 30.5, z: -98, tx: 0.06, tz: -0.998 };
const ROUTE = new CatmullRomCurve3(([
  [40.4, -53.9], [34.4, -57.8], [25, -66], [21.4, -75], [25.6, -84], [29.4, -91], [ARCH.x, ARCH.z], [32.2, -105], [39, -112], [50, -112], [58, -105], [62, -94], [61, -83.4], [54.4, -76.6], [46.8, -71.4], [43.8, -64.4], [44.6, -57.6],
] as const).map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
ROUTE.arcLengthDivisions = 700;
export const ROUTE_LEN = ROUTE.getLength();
const routePts = ROUTE.getSpacedPoints(160);
export const fromRoute = (x: number, z: number) => Math.sqrt(routePts.reduce((m, p) => Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2), Infinity));
export function routeAt(u: number): { x: number; z: number; tx: number; tz: number } {
  const k = (((u % ROUTE_LEN) + ROUTE_LEN) % ROUTE_LEN) / ROUTE_LEN;
  const p = ROUTE.getPointAt(k);
  const t = ROUTE.getTangentAt(k);
  const len = Math.hypot(t.x, t.z) || 1;
  return { x: p.x, z: p.z, tx: t.x / len, tz: t.z / len };
}

// ── 鏡頭：不鑽進坡裡 ──
export function confine(cam: Vector3): void {
  const floor = nearPath(cam.x, cam.z) && cam.z < 1.4 ? groundAt(cam.x, cam.z) : landAt(cam.x, cam.z);
  cam.y = Math.max(cam.y, Math.max(floor, 0.3) + 0.6);
}
