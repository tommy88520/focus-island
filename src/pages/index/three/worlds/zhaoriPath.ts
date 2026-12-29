// 綠島朝日溫泉的路線：草原坡頂的觀景停車處（環島公路旁）→ 沿著海崖的木階梯走下去 → 礁岩平台上的三個圓形溫泉池 → 木棧道盡頭看日出的平台。
// 海平面 y = 0。往 -z 走，右邊（+x）是太平洋，左邊是長滿草的海崖；整座小島在左後方，環島公路繞一圈（騎機車）。
import { CatmullRomCurve3, Vector3 } from 'three';
import { makePath, noise, smooth } from '../path';

type P2 = readonly [number, number];
// 太陽（月亮）在哪個方位（跟鏡頭同一種角度：0 是 -z、往右是正）
export const SUN_YAW = 0.64;

// ── 一圈的框：離它多遠，裡面是正的 ──
function inside(line: readonly P2[], x: number, z: number): number {
  let bd = Infinity;
  let within = false;
  for (let i = 0; i < line.length; i += 1) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[(i + 1) % line.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2);
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) within = !within;
  }
  return Math.sqrt(bd) * (within ? 1 : -1);
}
// 海岸線：東岸（溫泉的礁岩平台）→ 燈塔的岬角 → 西岸 → 漁港 → 南岸 → 回到東岸
export const COAST: readonly P2[] = [
  [22, 34], [20.5, 20], [19.5, 8], [18, -4], [16.5, -16], [16, -28], [18, -40], [20, -52], [18.5, -64], [13, -74], [7, -83], [3.5, -92], [-3, -99], [-11, -104], [-20, -107], [-30, -107.5], [-44, -108], [-61, -104], [-76, -93], [-87, -77], [-92, -60],
  [-90, -46], [-86.5, -32], [-89, -14], [-94, 0], [-93, 17], [-88, 32], [-75, 46], [-58, 55], [-38, 59], [-18, 59.5], [2, 54], [14, 45],
];
export const inland = (x: number, z: number) => inside(COAST, x, z);
// 海崖的邊：右半邊（溫泉這一側）最高，西邊漁港矮矮的
const BLUFF: readonly P2[] = [
  [13, 30], [12.5, 12], [10.5, 0], [6.5, -10], [0, -17], [-6.5, -21], [-10.5, -27], [-11.5, -34], [-11.5, -42], [-12.5, -50], [-14.5, -58], [-15.6, -68], [-15, -78], [-14, -86], [-13.4, -94], [-17, -99], [-27, -101], [-42, -101.5], [-58, -97.5], [-71, -88],
  [-80, -74], [-84.5, -58], [-83.6, -44], [-82.4, -30], [-85.6, -12], [-88.5, 0], [-87.5, 14], [-82, 28], [-71, 40], [-56, 48], [-38, 52], [-20, 52.5], [-2, 47], [9, 38],
];
export const bluffIn = (x: number, z: number) => inside(BLUFF, x, z);

// ── 環島公路（一圈，海永遠在右手邊）──
const ROAD_AT: readonly (readonly [number, number, number])[] = [
  [-11, 9.4, -3], [-13.4, 9.5, -14], [-17.4, 9.8, -25], [-20, 10.4, -38], [-21.6, 11, -52], [-23, 11.6, -66], [-26, 12, -79], [-33, 12, -90], [-44, 10.6, -94.5], [-56, 9, -91], [-66, 7, -82], [-74, 5, -69], [-78, 3.7, -54], [-77.6, 3, -38], [-77.4, 2.9, -22], [-80.6, 2.9, -7], [-82, 3, 8], [-77.4, 3.4, 22],
  [-67.4, 4, 33.6], [-54, 4.6, 41.4], [-38, 5.6, 45.4], [-21, 7, 46], [-6, 8.4, 39.6], [0.8, 9.2, 28], [-3.6, 9.4, 13],
];
export const ROAD = new CatmullRomCurve3(ROAD_AT.map(([x, y, z]) => new Vector3(x, y, z)), true, 'centripetal');
ROAD.arcLengthDivisions = 900;
export const ROAD_LEN = ROAD.getLength();
export const ROAD_HALF = 2.5;
const NR = 560;
const samples = ROAD.getSpacedPoints(NR);
export interface OnRoad { u: number; y: number; d: number }
// 離公路多遠（正的是裡面、靠山那邊）、那裡的路面高度、在第幾公尺
export function roadNear(x: number, z: number): OnRoad {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < NR; i += 1) {
    const p = samples[i]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const [a, b] = [samples[(best + NR - 1) % NR]!, samples[(best + 1) % NR]!];
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const p = samples[best]!;
  const [tx, tz] = [(b.x - a.x) / len, (b.z - a.z) / len];
  const [dx, dz] = [x - p.x, z - p.z];
  const along = dx * tx + dz * tz;
  // 往右（海那邊）是負的
  return { u: (best / NR) * ROAD_LEN + along, y: p.y + ((b.y - a.y) / len) * along, d: dx * tz - dz * tx };
}
export function roadAt(u: number, side = 0): { x: number; y: number; z: number; tx: number; tz: number } {
  const k = (((u % ROAD_LEN) + ROAD_LEN) % ROAD_LEN) / ROAD_LEN;
  const p = ROAD.getPointAt(k);
  const t = ROAD.getTangentAt(k);
  const len = Math.hypot(t.x, t.z) || 1;
  const [tx, tz] = [t.x / len, t.z / len];
  // side 往右是正
  return { x: p.x - tz * side, y: p.y, z: p.z + tx * side, tx, tz };
}

// ── 溫泉池：[x, z, 半徑, 水面] ──
export interface Pool { x: number; z: number; r: number; y: number }
export const POOLS: readonly Pool[] = [{ x: 8, z: -56.5, r: 4.4, y: 1.72 }, { x: -7.6, z: -62.4, r: 2.7, y: 2.02 }, { x: 5.4, z: -71.2, r: 3, y: 1.62 }];
export const DECK_Y = 2.3;
const REEF_Y = 1.3;

// ── 陸地 ──
const LEDGE: readonly P2[] = [[-9, -6], [-4, -3.4], [-1.6, -1.5], [-0.2, -0.5], [0.4, 0.35], [1.5, 0.62], [2, 1.02], [4.4, 1.16], [5, REEF_Y], [9, REEF_Y + 0.12]];
function ledge(i: number): number {
  if (i <= LEDGE[0]![0]) return LEDGE[0]![1];
  for (let k = 1; k < LEDGE.length; k += 1) {
    const [b, h1] = LEDGE[k]!;
    const [a, h0] = LEDGE[k - 1]!;
    if (i <= b) return h0 + ((h1 - h0) * (i - a)) / (b - a);
  }
  return LEDGE[LEDGE.length - 1]![1];
}
// 山：靠裡面慢慢高上去；燈塔岬角和路旁的草原平緩
export function hillAt(x: number, z: number, road: OnRoad): number {
  const d = Math.max(0, road.d - 5);
  const soft = 0.24 + 0.46 * smooth(-58, -36, z) * smooth(-12, -26, x) + 0.3 * smooth(-30, 0, z) * smooth(-14, -30, x);
  const up = d * soft;
  return Math.min(up, 21 + up * 0.12) * (0.82 + 0.42 * noise(x * 0.055 + 3, z * 0.055)) + noise(x * 0.16, z * 0.16) * Math.min(1.1, d * 0.12);
}
export function landAt(x: number, z: number, i = inland(x, z)): number {
  const rag = i + noise(x * 0.28, z * 0.28) * 1.3 + noise(x * 0.8 + 5, z * 0.8) * 0.55;
  const low = ledge(rag) + (noise(x * 0.42, z * 0.42 + 4) * 0.16 + noise(x * 1.1, z * 1.1) * 0.08) * smooth(1, 4, i);
  if (i < -2) return low;
  const b = bluffIn(x, z) + noise(x * 0.36 + 8, z * 0.36) * 0.8;
  if (b < -2.4) return low;
  const road = roadNear(x, z);
  // 靠海的那一側：草地微微起伏，往崖邊低一點
  const off = Math.max(0, -road.d - ROAD_HALF - 0.8);
  const top = road.d > 0 ? road.y + hillAt(x, z, road) : road.y + (noise(x * 0.2, z * 0.2 + 7) * 0.34 - 0.05) * Math.min(1, off * 0.35);
  const k = smooth(-2.2, 2.4, b);
  // 崖面一層一層的
  const step = k + (Math.round(k * 5) / 5 - k) * 0.55 * (1 - Math.abs(k * 2 - 1) ** 3);
  return low + (top - low) * step - 0.07 * (1 - smooth(ROAD_HALF - 0.3, ROAD_HALF + 0.5, Math.abs(road.d)));
}

let end = Infinity;
const DECK = 9.5;
export const PATH = makePath({
  points: [[0, 0], [0, -7], [-2, -14], [-6.5, -20], [-9.4, -26.5], [-8.6, -33.5], [-4.8, -39.5], [-1, -45.5], [0.6, -52.5], [0.4, -60], [-1.4, -67], [-4.4, -73], [-6, -79.5], [-5.4, -88]],
  profile: [[0, 9.4], [18, 9.4], [21, 9.25], [46, 1.45], [73, 1.45], [79, DECK_Y], [300, DECK_Y]],
  halfWidth: (s) => 3.2 - 1.4 * smooth(16, 20.5, s) + 0.9 * smooth(45, 48.5, s) - 0.75 * smooth(66, 71, s) + 1.9 * smooth(end - DECK, end - DECK + 2.4, s),
  slope: ({ x, z, near: { s }, base, d }) => base + (landAt(x, z) - base) * smooth(0, 3 - 1.2 * smooth(18, 24, s) * (1 - smooth(44, 48, s)), d),
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
const at = (x: number, z: number) => nearest(x, z).s;
export const S = { steps: 20.6, reef: 46, pool: at(0.6, -56), walk: 73, deck: end - DECK };
// 木階梯一階一階
export const STEP = 0.5;
export const stairs = (s: number) => (s > 21 && s < 46) || (s > S.walk && s < 79);
export const stepY = (s: number) => (stairs(s) ? heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + 0.03 : heightAt(s) + 0.03);

// 畫出來的地面：棧道、階梯底下空著，看得到礁岩和崖壁；池子的地方挖下去
const near0 = (x: number, z: number) => x > -26 && x < 24 && z > -104 && z < 24;
const dig = (x: number, z: number, y: number) => POOLS.reduce((h, p) => Math.min(h, h + (p.y - 1.5 - h) * (1 - smooth(p.r - 0.2, p.r + 0.4, Math.hypot(x - p.x, z - p.z)))), y);
export function meshY(x: number, z: number, i = inland(x, z)): number {
  const land = landAt(x, z, i);
  if (!near0(x, z)) return land;
  const q = nearest(x, z);
  if (q.dist > halfWidth(q.s) + 3.2 || z > 1.5) return dig(x, z, land);
  const y = groundAt(x, z, q);
  const air = Math.max(smooth(S.walk, S.walk + 1.6, q.s), smooth(21, 23, q.s) * (1 - smooth(44.6, 46, q.s)));
  return dig(x, z, air > 0 ? y + (Math.min(land, heightAt(q.s) - 0.5) - y) * air : y);
}

export const LIGHT = { x: -19.6, z: -92.4 };
// 漁港的防波堤（海浪也用它擋）
export const DIKE = { x: -101, z0: -40, z1: -8 };

// ── 鏡頭：不鑽進崖壁和地底 ──
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const floor = (x: number, z: number) => Math.max(near0(x, z) ? groundAt(x, z) : landAt(x, z), 0.3);
  // 旁邊是崖壁：往人這邊靠，不要跳到崖頂上
  const g = floor(cam.x, cam.z);
  if (g + 1.3 > cam.y && g + 0.6 > me.y + 2.6) {
    for (let k = 0; k < 34 && floor(cam.x, cam.z) + 0.6 > me.y + 2.5; k += 1) { cam.x += (me.x - cam.x) * 0.06; cam.z += (me.z - cam.z) * 0.06; }
    cam.y = me.y + 2.5;
  }
  cam.y = Math.max(cam.y, floor(cam.x, cam.z) + 0.6);
}
