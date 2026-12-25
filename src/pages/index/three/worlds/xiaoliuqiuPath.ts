// 小琉球：中澳沙灘（對著海裡的花瓶岩走）→ 走進淺水 → 在珊瑚礁之間浮潛（往左彎）→ 從另一頭的小沙灘上岸 → 美人洞的木棧道。
// 水面是 y = 0。游泳那一段 PATH 的高度是「人在水裡的高度」，真的海底是 bedAt。
import type { Vector3 } from 'three';
import { makePath, noise, smooth, type PathDef } from '../path';

type P2 = readonly [number, number];

const points: P2[] = [[0, 20], [0, 12], [0, 4], [0.2, -6], [0.6, -16], [-1.5, -28], [-8, -40], [-18, -48.5], [-28, -53], [-35.5, -57], [-39.6, -63.5], [-41, -72], [-41, -80], [-41, -90]];
const flat: Omit<PathDef, 'halfWidth'> = { points, profile: [[0, 0]], slope: ({ base }) => base };
const rough = makePath({ ...flat, halfWidth: () => 3 });

// ── 折線：離它多遠，左邊（陸地那邊）是正的 ──
function inside(line: readonly P2[], x: number, z: number): number {
  let bd = Infinity;
  let sign = 1;
  let sure = 0;
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[i + 1]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2;
    // 最近的是轉角的時候，看離哪一段的延長線比較遠，才分得出裡外
    const off = (dx * (z - az) - dz * (x - ax)) / Math.hypot(dx, dz);
    if (d < bd - 1e-6 || (d < bd + 1e-6 && Math.abs(off) > sure)) { bd = Math.min(d, bd); sure = Math.abs(off); sign = off < 0 ? 1 : -1; }
  }
  return Math.sqrt(bd) * sign;
}
// 海岸線：島的西南邊 → 沙灘 → 礁岩海岸 → 上岸的小沙灘 → 棧道外面 → 往遠處彎過去
const COAST: P2[] = [[60, 140], [52, 90], [40, 52], [29, 27], [20, 10], [12, 2], [4, 0], [-6, 0.4], [-13, -1], [-18, -5], [-23, -12], [-28, -22], [-30.5, -34], [-31.5, -44], [-33, -50], [-35, -55], [-37, -60], [-38, -66], [-38, -76], [-38.5, -90], [-42, -104], [-54, -118], [-80, -128], [-170, -138]];
export const inland = (x: number, z: number) => inside(COAST, x, z);
// 珊瑚礁崖的崖腳（往內陸是正的）：沙灘後面矮矮的，到美人洞最高。第三個數字是崖有多高
export const CLIFF: readonly (readonly [number, number, number])[] = [
  [48, 70, 3], [37, 50, 3], [27, 39, 2.6], [14, 34.5, 2.4], [2, 33, 2.4], [-8, 29, 2.6], [-14, 21, 3], [-16.5, 11, 3.6], [-19.5, 2.5, 4.6], [-25, -5, 6], [-30, -13, 7.4], [-34.5, -23, 8.6], [-36.8, -34, 9.4], [-37.6, -43, 9.8], [-39.4, -50.5, 10.4],
  [-41.8, -57, 11], [-43.6, -64, 11.4], [-44.2, -72, 11.6], [-44.2, -84, 11.8], [-44.6, -97, 11.6], [-49, -111, 11], [-64, -124, 10], [-100, -134, 9], [-170, -146, 8]];
const FOOT = CLIFF.map(([x, z]): P2 => [x, z]);
export const cliffIn = (x: number, z: number) => inside(FOOT, x, z);

export const S = {
  shore: rough.nearest(0, 0.2).s,
  // 腳離地、上岸的地方
  float: rough.nearest(0.2, -8.6).s,
  land: rough.nearest(-34.3, -56.3).s,
  bench: [rough.nearest(-41, -71).s, rough.nearest(-41, -79.5).s] as const,
};
// 棧道：從小沙灘的木階梯上去，之後都是平的
export const WALK = { from: S.land + 1.6, up: S.land + 7, y: 1.75, half: 1.8 };
export const swim = (s: number) => smooth(S.float - 1.6, S.float + 2.6, s) * (1 - smooth(S.land - 9.5, S.land - 6, s));

// ── 海底和陸地 ──
export function bedAt(x: number, z: number, i = inland(x, z)): number {
  const off = Math.max(0, -i);
  return -(0.11 * Math.min(off, 14) + 3.7 * smooth(8, 18, off) + 8 * smooth(36, 84, off)) + noise(x * 0.22, z * 0.22) * 0.34 * smooth(9, 18, off) + noise(x * 0.7, z * 0.7) * 0.07 * smooth(2, 8, off);
}
const cliffTop = (x: number, z: number) => {
  let best = CLIFF[0]!;
  let bd = Infinity;
  for (const c of CLIFF) { const d = (c[0] - x) ** 2 + (c[1] - z) ** 2; if (d < bd) { bd = d; best = c; } }
  return best[2];
};
export function landAt(x: number, z: number, i = inland(x, z)): number {
  const c = cliffIn(x, z);
  // 左邊的礁岩海岸比較凹凸
  const rocky = smooth(-14, -20, x) * smooth(1, 3, i);
  const low = Math.min(1.95, 0.092 * i) + rocky * (0.25 + noise(x * 0.5, z * 0.5) * 0.3) + noise(x * 0.3, z * 0.3) * 0.12 * smooth(4, 10, i);
  // 崖上的平台：被崖壁的網格蓋住的地方先低低的，進去一點才升起來
  const up = smooth(9, 13, c);
  return low + up * (cliffTop(x, z) - 1.6 + noise(x * 0.09, z * 0.09) * 2 + 7 * smooth(18, 60, c));
}
export const groundY = (x: number, z: number, i = inland(x, z)) => (i > 0 ? landAt(x, z, i) : bedAt(x, z, i));

// ── 路的高低：走在沙地上、浮在水裡、棧道 ──
const raw: number[] = [];
const N = Math.ceil(rough.LENGTH) + 8;
for (let s = -8; s <= N; s += 1) {
  const p = rough.toWorld(s, 0);
  const g = groundY(p.x, p.z);
  // 游泳的高度：離海底一段距離，中間慢慢上下；人的身體在這個高度上面半公尺
  const deep = Math.min(-1.25, Math.max(g + 1.35, -3.35 + Math.sin(s * 0.14 + 0.6) * 0.4));
  const w = swim(s);
  const walk = g + 0.1;
  const deck = smooth(WALK.from, WALK.up, s);
  raw.push(s > WALK.from ? walk + (WALK.y - walk) * deck : walk + (deep - walk) * w);
}
const soft = raw.map((_, i) => { const at = (k: number) => raw[Math.min(raw.length - 1, Math.max(0, k))]!; return (at(i - 2) + at(i - 1) * 2 + at(i) * 3 + at(i + 1) * 2 + at(i + 2)) / 9; });

export const PATH = makePath({
  points,
  profile: soft.map((h, i): [number, number] => [i - 8, h]),
  halfWidth: (s) => 3.6 - 1.7 * smooth(S.land - 4, WALK.from, s),
  slope: ({ x, z }) => groundY(x, z),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 花瓶岩
export const VASE = { x: 9.4, z: -18, h: 10.6 };

// ── 鏡頭：不鑽進大石頭和崖壁；不停在水面上（水上、水下一下子就穿過去）──
export interface Boulder { x: number; y: number; z: number; r: number; h: number }
export const boulders: Boulder[] = [];
const BAND = 0.42;
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const stuck = () => {
    if (me.s > S.land - 6 && cam.y < 13 && cliffIn(cam.x, cam.z) > -0.75) return true;
    return boulders.some((b) => ((cam.x - b.x) / (b.r + 0.35)) ** 2 + ((cam.y - b.y) / (b.h + 0.35)) ** 2 + ((cam.z - b.z) / (b.r + 0.35)) ** 2 < 1);
  };
  const y = me.y + 0.9;
  for (let k = 0; k < 14 && stuck(); k += 1) {
    cam.x += (me.x - cam.x) * 0.1;
    cam.z += (me.z - cam.z) * 0.1;
    cam.y += (y + 0.5 - cam.y) * 0.06;
  }
  // 剛下水的時候後面是淺灘：鏡頭往人這邊靠，不要貼在沙子上
  if (swim(me.s) > 0.45) for (let k = 0; k < 12 && groundY(cam.x, cam.z) > -1.35 && Math.hypot(cam.x - me.x, cam.z - me.z) > 2.4; k += 1) { cam.x += (me.x - cam.x) * 0.08; cam.z += (me.z - cam.z) * 0.08; }
  // 站在淺水裡看得到海面，開始游就整個到水裡
  if (Math.abs(cam.y) < BAND) cam.y = cam.y > (swim(me.s) > 0.45 ? 0.36 : -0.2) ? BAND : -BAND;
}
