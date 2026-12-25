// 太魯閣：紅色鋼橋（斜斜跨過立霧溪）→ 穿過岩壁突出來那一塊的隧道 → 燕子口步道（貼著左邊岩壁、右邊是深谷）→ 右轉走上伸到溪上的觀景台，正對長春祠。
// 峽谷自己有一套座標：u 沿著溪往下游、w 往右偏多少（公尺）；兩邊岩壁的形狀都用 u、w 算，再換成世界座標。
import type { Vector3 } from 'three';
import type { Bore } from '../marble';
import { type Near, type Path, makePath, noise, smooth } from '../path';

export const WATER_Y = -7.6;
export const TOP_Y = 60;

// ── 溪谷的中心線 ──
const [U0, U1, DU] = [-96, 210, 0.25];
const TURN = 0.419;
const heading = (u: number) => TURN - 1.0 * smooth(-28, -70, u) + 0.3 * smooth(34, 60, u) - 0.36 * smooth(84, 125, u);
const axis: { x: number; z: number; h: number }[] = [];
{
  const n = Math.round((U1 - U0) / DU);
  let [x, z] = [0, 0];
  for (let i = 0; i <= n; i += 1) {
    const h = heading(U0 + i * DU);
    axis.push({ x, z, h });
    x += Math.sin(h + 0) * DU;
    z -= Math.cos(h) * DU;
  }
  // u = 0 是溪和鋼橋交叉的地方，放在原點
  const o = axis[Math.round(-U0 / DU)]!;
  const [ox, oz] = [o.x, o.z];
  for (const a of axis) { a.x -= ox; a.z -= oz; }
}
export function gorge(u: number, w: number): { x: number; z: number } {
  const f = Math.min(axis.length - 1.001, Math.max(0, (u - U0) / DU));
  const i = Math.floor(f);
  const [a, b] = [axis[i]!, axis[i + 1]!];
  const k = f - i;
  const h = a.h + (b.h - a.h) * k;
  return { x: a.x + (b.x - a.x) * k + Math.cos(h) * w, z: a.z + (b.z - a.z) * k + Math.sin(h) * w };
}
export const headingAt = heading;
// 世界座標 → 溪谷座標
export function gorgeAt(x: number, z: number): { u: number; w: number } {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < axis.length; i += 2) {
    const a = axis[i]!;
    const d = (a.x - x) ** 2 + (a.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const a = axis[best]!;
  const [dx, dz] = [x - a.x, z - a.z];
  return { u: U0 + best * DU + dx * Math.sin(a.h) - dz * Math.cos(a.h), w: dx * Math.cos(a.h) + dz * Math.sin(a.h) };
}

// ── 路：在溪谷裡的位置（w）──
const SLOPE = Math.tan(TURN);
const walkW = (u: number) => {
  let w = -SLOPE * Math.min(16, u);
  // 慢慢轉成跟溪谷平行：一小段一小段加起來
  const d = Math.min(12, Math.max(0, u - 16)) / 48;
  for (let k = 0; k < 48; k += 1) w -= SLOPE * (1 - smooth(16, 28, 16 + (k + 0.5) * d)) * d;
  return w;
};
export const LEDGE_W = walkW(28);
export const DECK_U = 66;
const ARC = 8;
export const VIEW_U = DECK_U + ARC;
const points: [number, number][] = [];
const put = (u: number, w: number) => { const q = gorge(u, w); points.push([q.x, q.z]); };
const START_U = -5;
for (let u = START_U; u < DECK_U - 0.5; u += 1.25) put(u, walkW(u));
for (let i = 0; i <= 10; i += 1) { const a = (i / 10) * (Math.PI / 2); put(DECK_U + ARC * Math.sin(a), LEDGE_W + ARC * (1 - Math.cos(a))); }
for (let w = 1.2; w <= 4.8; w += 1.2) put(VIEW_U, LEDGE_W + ARC + w);

export const [SPUR_IN, SPUR_OUT] = [17, 31] as const;
// 觀景台從哪裡開始、下坡的一段（s）
const flat = makePath({ points, profile: [[0, 0]], halfWidth: () => 2, slope: ({ base }) => base });
export const LENGTH = flat.LENGTH;
export const sOf = (u: number) => { const q = gorge(u, walkW(u)); return flat.nearest(q.x, q.z).s; };
export const S_IN = sOf(SPUR_IN);
export const S_OUT = sOf(SPUR_OUT);
export const S_DECK = LENGTH - 13;
export const DROP = 2.4;
export const DECK_HALF = 3.6;
// 走路算的半寬：3.1 以內引擎才會「貼到路邊就順著走」，不會頂著欄杆停住
const DECK_WALK = 3;

const plain = makePath({
  points,
  profile: [[0, 0], [S_DECK - 21, 0], [S_DECK, -DROP], [300, -DROP]],
  halfWidth: (s) => 2.3 - 0.2 * smooth(S_IN - 2, S_IN, s) * (1 - smooth(S_OUT, S_OUT + 2, s)) + (DECK_WALK - 2.3) * smooth(S_DECK - 1, S_DECK + 3, s),
  slope: ({ base }) => base,
});
// makePath 的方向是一小段一小段跳的，急彎上貼著邊走會一直被拉回去；這裡把方向接成連續的，nearest 也跟 toWorld 完全對得起來
const STEPS = 700;
const turns: number[] = [];
for (let i = 0; i <= STEPS; i += 1) {
  const e = LENGTH / STEPS;
  const [a, b] = [plain.frameAt(Math.max(0, (i - 0.5) * e)), plain.frameAt(Math.min(LENGTH - 0.01, (i + 0.5) * e))];
  turns.push(Math.atan2(a.tx + b.tx, -a.tz - b.tz));
}
const turnAt = (s: number) => {
  const f = Math.min(STEPS - 0.001, Math.max(0, (s / LENGTH) * STEPS));
  const i = Math.floor(f);
  return { yaw: turns[i]! + (turns[i + 1]! - turns[i]!) * (f - i), bend: s < 0 || s > LENGTH ? 0 : ((turns[i + 1]! - turns[i]!) * STEPS) / LENGTH };
};
function evenPath(p: Path): Path {
  const at = (s: number) => {
    const f = p.frameAt(s);
    const { yaw } = turnAt(s);
    return { x: f.x, z: f.z, tx: Math.sin(yaw), tz: -Math.cos(yaw) };
  };
  const near = (x: number, z: number): Near => {
    const first = p.nearest(x, z);
    let { s, lat } = first;
    for (let k = 0; k < 6; k += 1) {
      const f = at(s);
      const [dx, dz] = [x - f.x, z - f.z];
      lat = -dx * f.tz + dz * f.tx;
      if (k < 5) s += (dx * f.tx + dz * f.tz) / Math.min(3, Math.max(0.4, 1 - lat * turnAt(s).bend));
    }
    return { s, lat, dist: first.dist };
  };
  return {
    ...p,
    frameAt: at,
    toWorld: (s, lat) => { const f = at(s); return { x: f.x - f.tz * lat, z: f.z + f.tx * lat }; },
    nearest: near,
    groundAt: (x, z, n) => p.groundAt(x, z, n ?? near(x, z)),
  };
}
export const PATH = evenPath(plain);
export const { heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const pathYaw = (s: number) => { const f = frameAt(Math.min(LENGTH - 0.5, Math.max(0, s))); return Math.atan2(f.tx, -f.tz); };
export const END = LENGTH - 2.1;

// 隧道；橋的另一頭（起點後面）也是一個隧道口
export const BORE: Bore = { from: S_IN - 1.4, to: S_OUT + 1.2, half: 2.45, spring: 2.1, top: 4.3 };
export const BACK_U = -17.5;
export const S_BACK = -(BACK_U * -1.0946 - 5.47);
export const BACK_BORE: Bore = { from: S_BACK - 15, to: S_BACK + 1.2, half: 2.45, spring: 2.1, top: 4.3 };

// ── 兩邊的岩壁 ──
// 下面那片的位置、平台多高、平台裡面的牆、屋簷（凸出來的岩石）多高、屋簷的邊、最上面
export interface Wall { low: number; floor: number; inn: number; ceil: number; lip: number; top: number }
const band = (a: number, b: number, c: number, d: number, u: number) => smooth(a, b, u) * (1 - smooth(c, d, u));
// 走廊頭上有沒有岩石：頭尾有、中間一段是一線天
export const cover = (u: number) => Math.max(band(SPUR_OUT - 0.6, SPUR_OUT, 37.4, 39.8, u), band(58.8, 60.6, 65, 67.2, u));
// 一線天：兩邊的岩壁幾乎碰在一起
export const nose = (u: number) => band(39.5, 43, 46, 49, u);
export const INNER = 3.1;
export const INNER_OPEN = 3.9;
// 擺攤的地方往裡面多挖一點
export const innerAt = (u: number) => INNER_OPEN + (INNER - INNER_OPEN) * cover(u) + 2.1 * band(34, 35, 38.6, 39.6, u) + 2 * band(65, 66.5, 75, 80, u);
export const LIP = 1.1;

// 路這一邊（左）
export function nearWall(u: number): Wall {
  const spur = band(SPUR_IN - 0.6, SPUR_IN + 0.4, SPUR_OUT - 0.4, SPUR_OUT + 0.4, u);
  const before = 1 - smooth(SPUR_IN - 0.6, SPUR_IN + 0.4, u);
  const after = smooth(SPUR_OUT - 0.4, SPUR_OUT + 0.4, u);
  const bank = smooth(9.5, 11, u);
  const c = cover(u);
  const inn0 = -10.8 + noise(u * 0.11, 3) * 0.7;
  const inn = inn0 * before - 3.3 * spur + (LEDGE_W - innerAt(u)) * after - 1 * smooth(70, 84, u) + 2 * smooth(95, 130, u);
  const low = (inn0 + (-3.2 - inn0) * bank) * before - 3.3 * spur + (LEDGE_W + 2.55 + (inn - LEDGE_W - 2.55) * smooth(71, 81, u)) * after;
  const lip = inn + (LEDGE_W + LIP - inn) * c * after;
  const top = -9.5 + 5.6 * band(8, 20, 66, 84, u) - 3 * smooth(88, 120, u);
  return { low, floor: heightAt(sOf(Math.min(DECK_U + 6, u))) - 0.16, inn, ceil: 5, lip, top };
}
// 長春祠的平台
export const SHRINE = { u: VIEW_U, w: 19, y: 0.4, half: 8.6 };
// 對岸（右）
export function farWall(u: number): Wall {
  const spur = 1 - smooth(BACK_U - 0.4, BACK_U + 0.6, u);
  const bank = 1 - smooth(-11.5, -10, u);
  const basin = band(55.5, 64, 86, 99, u);
  const base = 9.8 - 1.4 * smooth(-8, 6, u) - 1.2 * smooth(12, 24, u) - 2.8 * smooth(33, 41, u) + noise(u * 0.13, 9) * 0.6 * (1 - basin);
  const plain = base + (SHRINE.w - base) * basin + 6 * smooth(92, 130, u);
  const shelf = band(SHRINE.u - SHRINE.half - 0.8, SHRINE.u - SHRINE.half + 0.4, SHRINE.u + SHRINE.half - 0.4, SHRINE.u + SHRINE.half + 0.8, u);
  const inn = plain * (1 - spur) + 3.4 * spur + 6.4 * shelf;
  const low = (plain + (3.3 - plain) * bank) * (1 - spur) + 3.4 * spur;
  const top = 12 - 6 * band(4, 20, 200, 201, u) - 5.6 * band(34, 44, 53, 62, u) + 18 * band(55, 68, 300, 301, u);
  return { low, floor: shelf > 0 ? SHRINE.y - 0.1 : -0.16, inn, ceil: 5 + 9 * shelf, lip: inn - 2.4 * shelf, top };
}

// ── 鏡頭：留在峽谷裡，不鑽進岩壁 ──
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  if (Math.hypot(cam.x - me.x, cam.z - me.z) < 1) return;
  const n = nearest(cam.x, cam.z);
  const { s } = n;
  let { lat } = n;
  const inside = s > BORE.from + 0.2 && s < BORE.to - 0.4;
  if (inside) {
    lat = Math.min(1.35, Math.max(-1.35, lat));
    cam.y = Math.min(me.y + 3.25, cam.y);
  } else {
    const low = cam.y - me.y < 3.4;
    const u = gorgeAt(cam.x, cam.z).u;
    if (s >= BORE.to - 0.4 && s < S_DECK - 2) {
      // 走廊：往岩壁這邊靠一點，畫面就會轉向溪谷
      const k = smooth(S_OUT + 1, S_OUT + 6, me.s) * (1 - smooth(S_DECK - 6, S_DECK, me.s));
      if (low && Math.abs(lat) < 1.8) lat -= 1.35 * k;
      lat = Math.min(8.6, Math.max(-(innerAt(u) - 0.75), lat));
      if (cover(u) > 0.1 && lat < 3) cam.y = Math.min(me.y + 3.7, cam.y);
    } else if (s < BORE.from && low && Math.abs(lat) < 1) {
      // 橋上：站高一點、偏左一點，看得到右前方的溪谷
      const k = (1 - smooth(S_IN - 11, S_IN - 3, me.s)) * smooth(-9, -3, s);
      lat -= 1.85 * k;
      cam.y += 0.75 * k;
    }
  }
  const q = toWorld(s, lat);
  cam.x = q.x;
  cam.z = q.z;
  if (inside) return;
  // 對岸和這一岸的岩壁
  const g = gorgeAt(cam.x, cam.z);
  const [a, b] = [nearWall(g.u), farWall(g.u)];
  const w = Math.min((cam.y > b.floor + 1 ? b.inn : b.low) - 1.7, Math.max(a.inn + 0.8, g.w));
  if (w !== g.w) { const p = gorge(g.u, w); cam.x = p.x; cam.z = p.z; }
}
