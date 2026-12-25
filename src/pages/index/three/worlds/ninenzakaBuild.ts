// 二年坂自己的東西：八坂塔（五重塔）、石板坡和石階、兩旁町家的名單、甘味處的空地、土牆、貓、遠處的屋頂和東山。
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, mapleTree, tuft, type Plants } from '../build';
import type { Geo } from '../geo';
import { gardenWall, machiya, plainHouse, type Machi, type MachiyaOpts } from '../machiya';
import { pick } from '../textures';
import { GARDEN, LENGTH, STAIRS, TOWER_S, YARD, frameAt, groundAt, halfWidth, heightAt, nearest, toWorld, wallLat } from './ninenzakaPath';

type V3 = [number, number, number];
type Solid = { x: number; z: number; r: number }[];
export const SOY = '#4d3324';
const TONES = ['#686765', '#73716d', '#605f5e', '#7a756f'];

// 面向起點站在 (s, lat)
export function stand(t: Machi, s: number, lat: number, y = heightAt(s), turn = 0): { x: number; z: number } {
  const f = frameAt(s);
  const q = toWorld(s, lat);
  t.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn);
  return q;
}
const slopeAt = (s: number) => Math.atan((heightAt(s + 0.3) - heightAt(s - 0.3)) / 0.6);

// ── 路面：中間大石板、兩邊鑲邊的長條石、小石子的水溝；石階一格一格 ──
export function paving(g: Geo): void {
  const r = seeded(217);
  const tones = ['#a8a196', '#989187', '#b3aca0', '#8d877e', '#a19a8d', '#aca08f'];
  const D = 0.42;
  for (let i = -Math.ceil(12 / D); i * D < LENGTH + 1.4; i += 1) {
    const s = i * D;
    const m = s + D / 2;
    const step = m > STAIRS.from && m < STAIRS.to;
    const f = frameAt(m);
    const half = halfWidth(m) + 0.4;
    g.at(f.x, heightAt(m), f.z, Math.atan2(-f.tx, -f.tz), step ? 0 : slopeAt(m));
    const inner = Math.min(half - 0.62, 5);
    // 中間：交錯的石板；石階用長一點的石條
    let x = -inner;
    while (x < inner - 0.05) {
      let w = (step ? 0.95 : 0.52) + r() * (step ? 0.8 : 0.45);
      if (inner - (x + w) < 0.4) w = inner - x;
      const lift = step ? 0 : r() * 0.01;
      g.box(x + w / 2, -0.2 + lift, 0, w - 0.022, 0.4, D - 0.016, { color: tones[Math.floor(r() * tones.length)]!, ao: 0.55, noBottom: true });
      x += w;
    }
    g.box(0, -0.24, 0, half * 2, 0.4, D + 0.02, { color: '#5d574e', noBottom: true });
    for (const e of [-1, 1]) {
      // 鑲邊、排水溝、牆腳
      g.box(e * (inner + 0.14), -0.19, 0, 0.24, 0.42, D * 0.985, { color: i % 2 ? '#8b857a' : '#959083', ao: 0.6, noBottom: true });
      for (let q = 0; q < 2; q += 1) g.box(e * (inner + 0.33 + q * 0.12), -0.215, (r() - 0.5) * 0.06, 0.1, 0.38, D * 0.86, { color: pick(['#6d685f', '#777268', '#625d55'], r()), noBottom: true });
    }
  }
}

// ── 兩旁的町家 ──
interface House extends Omit<MachiyaOpts, 'w' | 'seed' | 'ground'> { s0: number; s1: number; side: -1 | 1; back?: number; tall?: number; flag?: number }
const [CREAM, OCHRE, SAND, WHITE, BENGARA] = ['#f0e7d4', '#d8bb8c', '#e6d5b4', '#f6f1e8', '#874a38'];
const [W1, W2, W3, W4] = ['#7d583e', '#684a36', '#8c6545', '#5a4235'];
const H = (side: -1 | 1, s0: number, s1: number, wood: string, wall: string, bays: MachiyaOpts['bays'], more: Partial<House> = {}): House => ({ side, s0, s1, wood, wall, bays, depth: 6.4, tone: TONES[Math.abs(Math.round(s0 * 7)) % 4]!, ...more });
const HOUSES: House[] = [
  // 左邊
  H(-1, -9.5, -1.4, W2, SAND, ['koshi', 'door', 'wall'], { upper: 'mushiko' }),
  H(-1, -1.1, 5.2, W1, CREAM, ['koshi', 'door', 'koshi'], { upper: 'mushiko', noren: 3, inuyarai: true, lanterns: 1, lanternKind: 0 }),
  H(-1, 5.5, 11.6, W3, OCHRE, ['shop', 'door', 'shop'], { upper: 'sudare', noren: 0, goods: 'matcha', board: 1, tall: 0, lanterns: 3, lanternKind: 2, flag: 0 }),
  H(-1, 11.9, 17.4, W2, WHITE, ['door', 'koshi', 'koshi'], { upper: 'koshi', inuyarai: true, noren: 6, tall: 6 }),
  H(-1, 17.7, 24.2, BENGARA, SAND, ['koshi', 'shop', 'door'], { upper: 'mushiko', noren: 4, goods: 'wagashi', board: 4, tall: 1, lanterns: 2, lanternKind: 3 }),
  H(-1, 24.5, 28.8, W1, CREAM, ['koshi', 'door'], { upper: 'shoji', noren: 3 }),
  H(-1, 29.1, 33.4, W4, OCHRE, ['koshi', 'door'], { upper: 'mushiko', lanterns: 1, lanternKind: 0 }),
  H(-1, 33.7, 39.6, W3, WHITE, ['shop', 'door', 'koshi'], { upper: 'koshi', noren: 5, goods: 'pottery', board: 3, tall: 2, lanterns: 2 }),
  H(-1, 39.9, 45.4, W2, SAND, ['koshi', 'koshi', 'door'], { upper: 'mushiko', inuyarai: true, noren: 6, lanterns: 1, lanternKind: 0 }),
  H(-1, 45.7, 51.6, W1, CREAM, ['shop', 'door', 'shop'], { upper: 'sudare', noren: 7, goods: 'umbrella', board: 6, tall: 5, lanterns: 3, lanternKind: 0 }),
  H(-1, 51.9, 58.4, W4, OCHRE, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 3 }),
  H(-1, 58.7, 65, BENGARA, CREAM, ['koshi', 'shop', 'door'], { upper: 'koshi', noren: 1, goods: 'wagashi', board: 2, tall: 1, lanterns: 2, lanternKind: 3 }),
  H(-1, 65.3, 71.4, W2, WHITE, ['door', 'koshi', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 6, lanterns: 1 }),
  H(-1, 71.7, 78, W3, SAND, ['shop', 'door', 'koshi'], { upper: 'shoji', noren: 6, goods: 'fan', board: 5, tall: 4, lanterns: 2 }),
  H(-1, 78.3, 85.4, W1, CREAM, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 3, sides: true, lanterns: 1 }),
  // 右邊
  H(1, -9.5, -1, W1, OCHRE, ['wall', 'door', 'koshi'], { upper: 'koshi' }),
  H(1, -0.7, 5, W4, WHITE, ['shop', 'door', 'koshi'], { upper: 'sudare', noren: 7, goods: 'umbrella', board: 6, tall: 5, lanterns: 2, lanternKind: 0 }),
  H(1, 5.3, 10.6, W2, SAND, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 3 }),
  H(1, 10.9, 17, BENGARA, CREAM, ['shop', 'shop', 'door'], { upper: 'mushiko', noren: 1, goods: 'wagashi', board: 2, tall: 1, lanterns: 3, lanternKind: 3, flag: 1 }),
  H(1, 17.3, 23.4, W3, WHITE, ['door', 'koshi', 'koshi'], { upper: 'koshi', inuyarai: true, noren: 4, lanterns: 1 }),
  H(1, 23.7, 28, W2, OCHRE, ['door', 'shop'], { upper: 'mushiko', noren: 5, goods: 'pottery', tall: 2, lanterns: 1 }),
  H(1, 28.3, 32.8, W1, CREAM, ['door', 'koshi'], { upper: 'sudare', noren: 3 }),
  H(1, 33.1, 38.4, W4, SAND, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 6, lanterns: 1 }),
  H(1, 38.7, 44.6, W1, WHITE, ['shop', 'door', 'shop'], { upper: 'koshi', noren: 0, goods: 'matcha', board: 1, tall: 0, lanterns: 2, lanternKind: 2 }),
  H(1, 44.9, 49.7, W3, CREAM, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 4, sides: true, lanterns: 1, lanternKind: 0 }),
  // 甘味處：往後退，前面是擺長凳的空地
  H(1, YARD.from, YARD.to, W2, CREAM, ['koshi', 'koshi', 'shop', 'door', 'shop'], { upper: 'shoji', noren: 2, goods: 'wagashi', board: 0, boardW: 2.9, lanterns: 6, lanternKind: 1, back: 4.6, sides: true }),
  H(1, 70.3, 76.6, W4, SAND, ['koshi', 'door', 'koshi'], { upper: 'mushiko', inuyarai: true, noren: 3, sides: true, lanterns: 1 }),
  H(1, 76.9, 84.6, W1, WHITE, ['shop', 'door', 'koshi', 'koshi'], { upper: 'koshi', noren: 5, goods: 'pottery', board: 3, tall: 2, lanterns: 3, lanternKind: 0, sides: true }),
];

export function buildHouses(t: Machi): void {
  HOUSES.forEach((h, i) => {
    const mid = (h.s0 + h.s1) / 2;
    const w = h.s1 - h.s0;
    const steep = Math.max(0, (heightAt(h.s1) - heightAt(h.s0)) / 2);
    const y = heightAt(mid) + Math.max(0.02, steep - 0.28);
    stand(t, mid, h.side * (wallLat(mid) + (h.back ?? 0)), y, h.side < 0 ? Math.PI / 2 : -Math.PI / 2);
    // 往上坡是 x 的哪一邊
    const up = h.side < 0 ? 1 : -1;
    const ground = (x: number) => heightAt(mid + up * x) - y;
    machiya(t, { ...h, w, seed: i + 3, ground });
    // 直招牌掛在二樓靠下坡那頭；旗子立在門口
    if (h.tall !== undefined) t.tallSign(-up * (w / 2 - 0.3), 3.95, 0.1, 1.35, h.tall);
    if (h.flag !== undefined) t.flag(-up * (w / 2 - 0.15), 0.42, h.flag, ground(-up * (w / 2 - 0.15)));
  });
  // 起點後面橫著一間，回頭看不會空空的
  stand(t, -11.5, 0, heightAt(0), Math.PI);
  machiya(t, { w: 9, depth: 6, wood: W2, wall: CREAM, tone: TONES[0]!, bays: ['koshi', 'koshi', 'door', 'koshi'], upper: 'mushiko', noren: 3, lanterns: 3, seed: 77 });
}

// ── 甘味處的空地：石板、兩張紅長凳、野點傘、行燈、盆栽 ──
export function pottedPlant(t: Machi, p: Plants, x: number, y: number, z: number, k: number, r: () => number, maple = false): void {
  t.at(x, y, z, r() * 3);
  t.stone.cyl(0, -0.05, 0, 0.14 * k, 0.2 * k, 0.32 * k, 9, pick(['#5a6a7a', '#8a5a40', '#4a4540', '#b8a88a', '#6a7a68'], r()), 0.7, '#3f3226');
  blob(maple ? p.maple : p.green, { x, y: y + 0.32 * k + 0.24 * k, z, rx: 0.27 * k, ry: 0.32 * k, n: 13, size: 0.4 * k, tones: maple ? ['#ffffff', '#ffe2c8'] : ['#ffffff', '#eaffd8', '#d8f0c8'] }, r, 0.4);
}
export function streetThings(t: Machi, stone: Geo, p: Plants, solid: Solid, r: () => number): void {
  // 起點的石標「二年坂」
  {
    const q = stand(t, 5.35, -1.95, heightAt(5.35), 0.25);
    t.stone.box(0, 0.08, 0, 0.62, 0.34, 0.56, { color: '#8f897e', ao: 0.6 });
    t.stone.box(0, 0.98, 0, 0.36, 1.55, 0.32, { color: '#b5aea2', ao: 0.75 });
    t.stone.cyl(0, 1.75, 0, 0.23, 0.02, 0.12, 4, '#b5aea2');
    t.sign.quad([[-0.15, 0.36, 0.165], [0.15, 0.36, 0.165], [0.15, 1.62, 0.165], [-0.15, 1.62, 0.165]], [[7 / 8 + 0.008, 0.633], [0.992, 0.633], [0.992, 0.99], [7 / 8 + 0.008, 0.99]], ['#ffffff'], [1]);
    solid.push({ ...q, r: 0.5 });
  }
  // 空地的石板（比路高一點點）
  const mid = (YARD.from + YARD.to) / 2;
  const f = frameAt(mid);
  const q0 = toWorld(mid, 5.2);
  stone.at(q0.x, heightAt(mid), q0.z, Math.atan2(-f.tx, -f.tz), Math.atan((heightAt(YARD.to) - heightAt(YARD.from)) / (YARD.to - YARD.from)));
  for (let x = -2.1; x < 2.8; x += 0.7) for (let z = -6.3; z < 6.2; z += 0.7) stone.box(x + 0.35, -0.3, z + 0.35, 0.685, 0.62, 0.685, { color: pick(['#b0a898', '#a39c8e', '#bcb3a2', '#988f82'], r()), ao: 0.6, noBottom: true });
  // 牆腳的盆栽、行燈
  const pots: [number, number][] = [[2.4, -1], [7.2, 1], [9.6, 1], [12.2, -1], [16.6, -1], [22.2, -1], [23.2, 1], [25.2, 1], [35.6, 1], [36.4, -1], [40.4, -1], [44.2, 1], [46.2, -1], [53.4, -1], [59.2, -1], [66.4, -1], [70.8, 1], [72.4, -1], [77.4, 1], [79, -1], [84, 1]];
  pots.forEach(([s, side], i) => { const q = toWorld(s, side * (wallLat(s) - 0.36)); pottedPlant(t, p, q.x, heightAt(s), q.z, 0.8 + r() * 0.5, r, i % 4 === 1); });
  for (const [s, side] of [[4.6, 1], [14.8, 1], [19, -1], [31.8, 1], [38, -1], [46.4, 1], [57.6, -1], [64.2, -1], [73.6, 1], [82.2, -1]] as [number, 1 | -1][]) {
    stand(t, s, side * (wallLat(s) - 0.42), heightAt(s) - 0.02, 0.2 * side);
    t.andon(0, 0, 0, 0.7);
  }
  // 店門口撐開晾著的紙傘
  const open: [number, number, string[], number][] = [[1.2, 1.95, ['#5a2a6a', '#7a4a8a', '#efe6d2', '#7a4a8a'], 0.5], [46.8, -2.45, ['#a8281f', '#c83a2c', '#efe6d2', '#c83a2c'], 0.55], [50.6, -2.5, ['#27485a', '#3a6478', '#efe6d2', '#3a6478'], 0.5]];
  for (const [s, lat, rings, R] of open) {
    const q = stand(t, s, lat, heightAt(s) + 0.5, lat < 0 ? 0.6 : -0.6);
    t.push(0, 0, 0, 0, 1.12);
    t.wood.cyl(0, -0.62, 0, 0.014, 0.014, 0.6, 5, '#3a2018');
    t.canopy(R, 0.18, rings, 16);
    t.pop();
    solid.push({ ...q, r: 0.5 });
  }
}

// 牆邊的楓樹、土牆
export function gardens(t: Machi, p: Plants, solid: Solid, r: () => number): void {
  const wallRun = (a: [number, number], b: [number, number], y: number, h = 1.75, tone = TONES[1]!, color = SAND) => {
    const [A, B] = [toWorld(...a), toWorld(...b)];
    t.at((A.x + B.x) / 2, y, (A.z + B.z) / 2, Math.atan2(-(B.z - A.z), B.x - A.x));
    gardenWall(t, Math.hypot(B.x - A.x, B.z - A.z), color, tone, h);
  };
  // 甘味處旁邊的院子：矮牆後面兩棵楓樹
  const g = (GARDEN.from + GARDEN.to) / 2;
  wallRun([GARDEN.from, 3.75], [GARDEN.to, 3.6], heightAt(g) - 0.05, 1.5);
  wallRun([GARDEN.from + 0.1, 3.8], [GARDEN.from + 0.1, 8.2], heightAt(GARDEN.from), 1.5);
  const tree = (s: number, lat: number, height: number, spread: number) => { const q = toWorld(s, lat); mapleTree({ groundAt } as never, p, q.x, q.z, height, spread, r); };
  tree(66.4, 6.6, 5.4, 2.5);
  tree(64.4, 10.5, 6, 2.6);
  tree(69, 10.8, 5.6, 2.4);
  // 塔下的空地：兩邊土牆、楓樹
  const y = heightAt(LENGTH);
  for (const e of [-1, 1]) {
    wallRun([86.2, e * 6.7], [LENGTH + 1.6, e * 6.9], y - 0.05, 1.8, TONES[0], WHITE);
    wallRun([86, e * 3.7], [86, e * 6.6], y - 0.05, 1.8, TONES[0], WHITE);
  }
  tree(88.8, 9.2, 5.8, 2.6);
  tree(93.6, -9.4, 6.2, 2.8);
  tree(LENGTH + 2, 10.6, 5.6, 2.5);
  tree(LENGTH + 4, -11, 5.8, 2.5);
  // 塔的圍籬：石座、木欄杆；中間一段是關著的小門
  for (let i = 0; i < 14; i += 1) {
    const lat = -6.5 + i;
    if (Math.abs(lat) < 1.2) continue;
    stand(t, LENGTH + 0.95, lat, y);
    t.stone.box(0, 0.1, 0, 1, 0.5, 0.42, { color: '#a59e91', ao: 0.6 });
    t.wood.box(0.5, 0.85, 0, 0.12, 1.1, 0.12, { color: SOY });
    for (const h of [0.6, 1.2]) t.wood.box(0, h, 0, 1, 0.08, 0.07, { color: '#6a4832', along: true });
    for (let q = 0; q < 6; q += 1) t.wood.box(-0.42 + q * 0.165, 0.85, 0, 0.045, 0.95, 0.04, { color: '#7a5539', noBottom: true });
  }
  stand(t, LENGTH + 0.95, 0, y);
  for (const e of [-1, 1]) {
    t.wood.box(e * 1.05, 0.95, 0, 0.2, 2, 0.2, { color: SOY });
    t.wood.box(e * 0.5, 0.82, 0, 0.88, 1.3, 0.07, { color: '#6a4832' });
    for (let q = 0; q < 5; q += 1) t.wood.box(e * (0.16 + q * 0.17), 0.82, 0.05, 0.045, 1.3, 0.04, { color: SOY });
    solid.push({ ...toWorld(LENGTH + 0.95, e * 1.05), r: 0.4 });
  }
  t.wood.box(0, 1.98, 0, 2.7, 0.14, 0.24, { color: SOY, along: true });
}

// 晚上燈下面的地上一圈暖暖的光（石階上不畫）
// 地上的落葉：牆腳、空地、塔下
export function fallenLeaves(g: Geo, r: () => number): void {
  g.at(0, 0, 0);
  for (let i = 0; i < 620; i += 1) {
    const yard = r();
    const s = yard < 0.3 ? 51 + r() * 20 : yard < 0.75 ? 87 + r() * (LENGTH - 87) : r() * LENGTH;
    if (s > STAIRS.from - 0.5 && s < STAIRS.to + 0.5) continue;
    const e = r() < 0.5 && !(s > 51 && s < 71) ? -1 : 1;
    const w = halfWidth(s);
    const q = toWorld(s, e * (w - (r() * r()) * w * 1.1 + 0.15));
    const a = r() * 6.3;
    const k = 0.045 + r() * 0.035;
    const y = heightAt(s) + 0.03;
    const [cx, cz] = [Math.cos(a) * k, Math.sin(a) * k];
    g.quad([[q.x - cx - cz, y, q.z - cz + cx], [q.x + cx - cz, y, q.z + cz + cx], [q.x + cx + cz, y + 0.012, q.z + cz - cx], [q.x - cx + cz, y + 0.012, q.z - cz - cx]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#d8542c', '#e8883a', '#b8402a', '#e8b04a', '#a8643a'], r())], [1], [0, 1, 0]);
  }
}
export function lightPools(g: Geo, lamps: readonly { x: number; z: number; r: number }[]): void {
  for (const l of lamps) {
    const n = nearest(l.x, l.z);
    if (n.s < -8 || (n.s > STAIRS.from - 1 && n.s < STAIRS.to + 1)) continue;
    const lat = Math.sign(n.lat) * Math.min(Math.abs(n.lat), n.s > YARD.from && n.s < YARD.to && n.lat > 0 ? 6 : halfWidth(n.s) - 0.2);
    const q = toWorld(n.s, lat);
    const f = frameAt(n.s);
    g.at(q.x, heightAt(n.s) + 0.045, q.z, Math.atan2(-f.tx, -f.tz), slopeAt(n.s));
    const k = 2.1 * l.r;
    g.quad([[-k, 0, k], [k, 0, k], [k, 0, -k], [-k, 0, -k]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [Math.min(1, l.r)], [0, 1, 0]);
  }
}

// ── 八坂塔 ──
// 每層：身體半寬 b、屋簷半寬 R、牆高 h、屋頂升多少
const FLOORS = [
  { b: 1.78, R: 3.75, h: 2.55, rise: 1.22 },
  { b: 1.62, R: 3.52, h: 1.72, rise: 1.17 },
  { b: 1.47, R: 3.29, h: 1.64, rise: 1.12 },
  { b: 1.33, R: 3.06, h: 1.56, rise: 1.07 },
  { b: 1.2, R: 2.86, h: 1.5, rise: 1.95 },
];
export const TOWER_K = 1.2;
const LIFT = 0.36;
export function pagoda(t: Machi): number {
  const [WOOD, DEEP, PLAST, TONE] = ['#6b4732', '#462e22', '#e6dac2', '#666564'];
  // 石頭基壇、階梯
  t.stone.box(0, 0.1, 0, 6.6, 1.3, 6.6, { color: '#a49d90', ao: 0.55 });
  t.stone.box(0, 0.78, 0, 6.9, 0.14, 6.9, { color: '#b5aea1' });
  for (let i = 0; i < 4; i += 1) t.stone.box(0, 0.62 - i * 0.2, 3.5 + i * 0.3, 2, 0.24, 0.34, { color: '#aaa396', ao: 0.7 });
  let y = 0.85;
  FLOORS.forEach((f, n) => {
    const { b, R, h, rise } = f;
    const eave = y + h;
    const nb = n < 4 ? FLOORS[n + 1]!.b + 0.42 : 0.3;
    t.wood.box(0, y + h / 2 + 0.25, 0, b * 2, h + 0.5, b * 2, { color: WOOD, ao: 0.7, noBottom: true });
    const roofY = (u: number, v: number) => eave + rise * (0.52 * v + 0.48 * v * v) + LIFT * Math.abs(u) ** 3 * (1 - v) ** 2;
    const half = (v: number) => R + (nb - R) * v;
    const at = (u: number, v: number, off = 0): V3 => [u * half(v), roofY(u, v) + off, half(v)];
    // 斗栱的高度：牆的上緣到屋簷
    const by = eave - 0.62;
    for (let side = 0; side < 4; side += 1) {
      t.push(0, 0, 0, (side * Math.PI) / 2);
      // 瓦面
      const [NU, NV] = [12, 6];
      for (let i = 0; i < NU; i += 1) for (let j = 0; j < NV; j += 1) {
        const [u0, u1, v0, v1] = [(i / NU) * 2 - 1, ((i + 1) / NU) * 2 - 1, j / NV, (j + 1) / NV];
        const c = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] as [V3, V3, V3, V3];
        t.roof.quad(c, c.map(([x], q) => [x / 1.12, ((q < 2 ? v0 : v1) * (R - nb) * 1.1) / 1.12] as [number, number]), [TONE], [0.82 + v0 * 0.2, 0.82 + v0 * 0.2, 0.82 + v1 * 0.2, 0.82 + v1 * 0.2]);
      }
      // 瓦稜、瓦當
      const ribs = Math.round((R * 2) / 0.26);
      for (let i = 1; i < ribs; i += 1) {
        const x = -R + (i / ribs) * R * 2;
        const end = Math.min(1, (R - Math.abs(x)) / (R - nb));
        const SEG = 5;
        for (let j = 0; j < SEG; j += 1) {
          const p = (k: number, dx: number, dy: number): V3 => { const v = (k / SEG) * end; return [x + dx, roofY(Math.max(-1, Math.min(1, x / half(v))), v) + dy, half(v)]; };
          t.roof.quad([p(j, -0.055, 0), p(j, 0, 0.065), p(j + 1, 0, 0.065), p(j + 1, -0.055, 0)], [[0.08, 0], [0.09, 0], [0.09, 1], [0.08, 1]], [TONE], [1.12]);
          t.roof.quad([p(j, 0, 0.065), p(j, 0.055, 0), p(j + 1, 0.055, 0), p(j + 1, 0, 0.065)], [[0.08, 0], [0.09, 0], [0.09, 1], [0.08, 1]], [TONE], [1.12]);
        }
        t.roof.box(x, roofY(x / R, 0), R + 0.02, 0.11, 0.12, 0.04, { color: TONE, noBottom: true });
      }
      // 四個角的降棟
      for (let j = 0; j < 6; j += 1) {
        const [p, q] = [at(1, j / 6), at(1, (j + 1) / 6)];
        const e = 0.09;
        const hh = 0.2 + (j === 0 ? 0.08 : 0);
        const L = (v: V3, s: number, dy: number): V3 => [v[0] + e * s, v[1] + dy, v[2] - e * s];
        t.roof.quad([L(p, -1, 0), L(p, -1, hh), L(q, -1, hh), L(q, -1, 0)].reverse() as [V3, V3, V3, V3], [[0, 0], [0, 0.2], [0.5, 0.2], [0.5, 0]], [TONE], [0.8]);
        t.roof.quad([L(p, 1, 0), L(q, 1, 0), L(q, 1, hh), L(p, 1, hh)].reverse() as [V3, V3, V3, V3], [[0, 0], [0.5, 0], [0.5, 0.2], [0, 0.2]], [TONE], [0.8]);
        t.roof.quad([L(p, -1, hh), L(p, 1, hh), L(q, 1, hh), L(q, -1, hh)], [[0, 0], [0.2, 0], [0.2, 0.5], [0, 0.5]], [TONE], [1.15]);
      }
      { const c = at(1, 0); t.push(c[0], c[1], c[2], Math.PI / 4); t.roof.box(0, 0.16, 0.02, 0.3, 0.42, 0.14, { color: TONE }); t.wood.box(0, -0.42, 0, 0.09, 0.2, 0.09, { color: '#6f8068' }); t.wood.box(0, -0.24, 0, 0.02, 0.2, 0.02, { color: DEEP }); t.pop(); }
      // 屋簷的邊、簷下的木板
      for (let i = 0; i < NU; i += 1) {
        const [u0, u1] = [(i / NU) * 2 - 1, ((i + 1) / NU) * 2 - 1];
        const [p, q] = [at(u0, 0), at(u1, 0)];
        t.wood.quad([[p[0], p[1] - 0.17, p[2]], [q[0], q[1] - 0.17, q[2]], q, p], [[u0, 0], [u1, 0], [u1, 0.2], [u0, 0.2]], [DEEP], [1]);
        const [a0, a1] = [u0 * b, u1 * b];
        t.wood.quad([[q[0], q[1] - 0.17, q[2]], [p[0], p[1] - 0.17, p[2]], [a0, eave + 0.12, b], [a1, eave + 0.12, b]], [[u1, 0], [u0, 0], [u0, 1], [u1, 1]], ['#7a5238'], [0.85, 0.85, 0.5, 0.5]);
      }
      // 兩層椽
      const raf = Math.round((R * 2) / 0.24);
      for (let i = 1; i < raf; i += 1) {
        const x = -R + (i / raf) * R * 2;
        for (const [z0, z1, y0, y1] of [[Math.max(b, Math.abs(x) - 0.05), R * 0.8, eave + 0.02, eave - 0.2], [Math.max(R * 0.6, Math.abs(x) - 0.05), R - 0.05, eave - 0.04, eave - 0.2]] as const) {
          if (z1 - z0 < 0.12) continue;
          const l = (z: number) => LIFT * (Math.abs(x) / R) ** 3 * ((z - b) / (R - b)) ** 1.5;
          const w = 0.045;
          const P = (dx: number, z: number, yy: number): V3 => [x + dx, yy + l(z), z];
          const uv: [number, number][] = [[0, 0], [0.1, 0], [0.1, 1], [0, 1]];
          t.wood.quad([P(-w, z0, y0), P(w, z0, y0), P(w, z1, y1), P(-w, z1, y1)], uv, ['#8a5e40'], [0.75, 0.75, 1, 1]);
          t.wood.quad([P(w, z0, y0), P(w, z0, y0 + 0.1), P(w, z1, y1 + 0.1), P(w, z1, y1)], uv, ['#6b4732'], [0.8]);
          t.wood.quad([P(-w, z0, y0 + 0.1), P(-w, z0, y0), P(-w, z1, y1), P(-w, z1, y1 + 0.1)], uv, ['#6b4732'], [0.8]);
          t.wood.quad([P(-w, z1, y1), P(w, z1, y1), P(w, z1, y1 + 0.1), P(-w, z1, y1 + 0.1)], uv, ['#d8c8a4'], [1]);
        }
      }
      // 柱子、横木、白牆
      const cols = [-b, -b * 0.36, b * 0.36, b];
      for (const x of cols) t.wood.cyl(x, y, b, 0.12, 0.12, h - 0.3, 8, DEEP, 0.7);
      for (const [yy, th] of [[y + 0.1, 0.16], [y + h * 0.56, 0.13], [by - 0.06, 0.16]] as const) t.wood.box(0, yy, b + 0.05, b * 2 + 0.3, th, 0.16, { color: DEEP, along: true });
      t.plaster.box(0, by + 0.2, b + 0.01, b * 2, 0.36, 0.05, { color: PLAST });
      // 中間的門、兩邊的連子窗
      const y1 = y + 0.18;
      const y2 = by - 0.14;
      const dh = y2 - y1;
      t.wood.box(0, y1 + dh / 2, b + 0.02, b * 0.6, dh, 0.06, { color: '#7c4a32' });
      for (const x of [-0.5, 0.5]) for (const q of [0.25, 0.75]) t.wood.box(x * b * 0.3, y1 + dh * q, b + 0.06, b * 0.24, dh * 0.36, 0.03, { color: '#8f5a3c' });
      t.wood.box(0, y1 + dh / 2, b + 0.06, 0.05, dh, 0.05, { color: DEEP });
      for (const e of [-1, 1]) {
        const x = e * b * 0.68;
        t.plaster.box(x, y1 + dh / 2, b + 0.01, b * 0.5, dh, 0.05, { color: PLAST });
        t.wood.box(x, y1 + dh * 0.5, b + 0.04, b * 0.42, dh * 0.72, 0.05, { color: '#2c2420' });
        for (let q = 0; q < 6; q += 1) t.wood.box(x + (-0.42 + q * 0.168) * b * 0.42, y1 + dh * 0.5, b + 0.075, 0.035, dh * 0.72, 0.035, { color: '#6f8a68', noBottom: true });
      }
      // 斗栱：一層一層往外伸
      for (const x of [...cols, -b * 0.68, b * 0.68, 0]) {
        const main = cols.includes(x);
        const steps = main ? 3 : 1;
        t.wood.box(x, by + 0.06, b + 0.08, 0.26, 0.13, 0.24, { color: '#7a5238', ao: 0.7 });
        for (let q = 0; q < steps; q += 1) {
          const [yy, z] = [by + 0.19 + q * 0.14, b + 0.14 + q * 0.27];
          t.wood.box(x, yy, z, 0.11, 0.1, 0.42, { color: '#7a5238', ao: 0.8 });
          t.wood.box(x, yy + 0.02, z + 0.12, 0.56, 0.09, 0.1, { color: '#8a5e40', along: true, ao: 0.8 });
          for (const e of [-0.24, 0, 0.24]) t.wood.box(x + e, yy + 0.1, z + 0.12, 0.13, 0.08, 0.14, { color: '#966a48' });
        }
      }
      t.wood.box(0, by + 0.6, b + 0.82, b * 2 + 1.7, 0.1, 0.12, { color: '#7a5238', along: true });
      // 二樓以上的迴廊欄杆
      if (n > 0) {
        const g = b + 0.36;
        t.wood.box(0, y + 0.03, b + 0.2, g * 2, 0.1, 0.42, { color: '#6b4732', along: true });
        for (const [yy, th, ex] of [[y + 0.2, 0.05, 0], [y + 0.36, 0.05, 0], [y + 0.5, 0.07, 0.26]] as const) t.wood.box(0, yy, g, g * 2 + ex, th, 0.06, { color: '#8a4e36', along: true });
        for (let q = 0; q <= 6; q += 1) t.wood.box(-g + (q / 6) * g * 2, y + 0.28, g, 0.06, 0.46, 0.06, { color: DEEP });
      }
      t.pop();
    }
    // 角上的斜斗栱
    for (let q = 0; q < 4; q += 1) { t.push(0, 0, 0, Math.PI / 4 + (q * Math.PI) / 2); for (let k = 0; k < 3; k += 1) t.wood.box(0, by + 0.19 + k * 0.14, b * 1.414 + 0.2 + k * 0.36, 0.12, 0.11, 0.62, { color: '#7a5238', ao: 0.8 }); t.wood.box(0, eave - 0.04, b * 1.414 + (R - b) * 0.68, 0.13, 0.15, (R - b) * 1.36, { color: DEEP }); t.pop(); }
    y = eave + rise - 0.08;
  });
  // 相輪：露盤、伏鉢、九輪、水煙、寶珠
  const B = '#6d7f70';
  t.stone.box(0, y + 0.18, 0, 0.86, 0.42, 0.86, { color: B, ao: 0.7 });
  t.stone.cyl(0, y + 0.38, 0, 0.36, 0.2, 0.3, 12, B, 0.8);
  t.stone.cyl(0, y + 0.68, 0, 0.18, 0.3, 0.12, 12, B, 0.8, B);
  t.stone.cyl(0, y + 0.3, 0, 0.055, 0.03, 6.1, 8, '#59685c');
  for (let i = 0; i < 9; i += 1) {
    const rr = 0.46 - i * 0.026;
    const yy = y + 1.05 + i * 0.36;
    t.stone.cyl(0, yy, 0, rr * 0.92, rr, 0.06, 16, B, 0.75);
    t.stone.cyl(0, yy + 0.06, 0, rr, rr * 0.9, 0.05, 16, '#8a9c8a', 1, '#8a9c8a');
  }
  for (let q = 0; q < 4; q += 1) {
    t.push(0, y + 4.35, 0, (q * Math.PI) / 4);
    for (const e of [-1, 1]) for (const [x, h, w] of [[0.1, 0.95, 0.12], [0.22, 0.72, 0.1], [0.32, 0.42, 0.09]] as const) t.stone.box(e * x, h / 2 + (x - 0.1) * 0.7, 0, w, h, 0.02, { color: '#8a9c8a' });
    t.pop();
  }
  t.stone.cyl(0, y + 5.5, 0, 0.1, 0.15, 0.1, 10, B);
  t.stone.cyl(0, y + 5.6, 0, 0.15, 0.08, 0.12, 10, B);
  t.stone.cyl(0, y + 5.86, 0, 0.09, 0.16, 0.12, 10, '#a08a4a');
  t.stone.cyl(0, y + 5.98, 0, 0.16, 0.01, 0.3, 10, '#a08a4a');
  return (y + 6.3) * TOWER_K;
}

// ── 貓：坐著（尾巴另外做，會搖）、趴成一團 ──
const inside = (p: V3, c: V3, s: V3) => ((p[0] - c[0]) / s[0]) ** 2 + ((p[1] - c[1]) / s[1]) ** 2 + ((p[2] - c[2]) / s[2]) ** 2 < 1;
export function sittingCat(g: Geo, [base, patch, belly]: readonly [string, string, string]): void {
  const size = 0.022;
  g.voxels([13, 23, 19], size, [-6.5 * size, 0, -0.23], (x, y, z) => {
    const p: V3 = [x, y, z];
    const ax = Math.abs(x);
    if (ax > 0.02 && ax < 0.055 && Math.abs(y - 0.345) < 0.015 && z > 0.11) return '#2b2a22';
    if (ax < 0.013 && Math.abs(y - 0.318) < 0.012 && z > 0.12) return '#e89a94';
    if (inside(p, [0, 0.34, 0.06], [0.095, 0.08, 0.085])) return y > 0.36 && x > 0 ? patch : y < 0.32 ? belly : base;
    if (y > 0.39 && y < 0.46 && Math.abs(ax - 0.06) < 0.034 * (1 - (y - 0.39) / 0.08) + 0.006 && Math.abs(z - 0.05) < 0.026) return x > 0 ? patch : base;
    if (inside(p, [0, 0.17, 0.02], [0.085, 0.16, 0.095])) return z > 0.07 ? belly : base;
    if (inside(p, [0, 0.1, -0.07], [0.11, 0.115, 0.125])) return x > 0.02 ? patch : base;
    if (y < 0.2 && Math.hypot(ax - 0.045, z - 0.09) < 0.028) return belly;
    return null;
  });
}
export function catTail(g: Geo, base: string, tip: string): void {
  for (let i = 0; i < 8; i += 1) g.box(Math.sin(i * 0.32) * 0.07, 0.03 + i * 0.012 + (i > 4 ? (i - 4) * 0.02 : 0), -0.02 - i * 0.034, 0.042, 0.042, 0.042, { color: i > 5 ? tip : base });
}
export function loafCat(g: Geo, [base, patch, belly]: readonly [string, string, string]): void {
  const size = 0.024;
  g.voxels([15, 13, 21], size, [-7.5 * size, 0, -0.26], (x, y, z) => {
    const p: V3 = [x, y, z];
    const ax = Math.abs(x);
    if (ax > 0.02 && ax < 0.06 && Math.abs(y - 0.19) < 0.012 && z > 0.17) return '#2b2a22';
    if (inside(p, [0, 0.18, 0.13], [0.095, 0.08, 0.085])) return y < 0.16 ? belly : x < 0 ? patch : base;
    if (y > 0.23 && y < 0.3 && Math.abs(ax - 0.058) < 0.03 * (1 - (y - 0.23) / 0.08) + 0.006 && Math.abs(z - 0.12) < 0.026) return x < 0 ? patch : base;
    if (inside(p, [0, 0.08, -0.03], [0.14, 0.125, 0.2])) return Math.sin(z * 40) > 0.4 && y > 0.12 ? patch : base;
    if (y < 0.05 && Math.hypot(x - 0.13, (z + 0.05) * 0.5) < 0.05) return patch;
    return null;
  });
}

// ── 遠近的屋頂、院子裡的樹、牆腳的草 ──
export function surroundings(t: Machi, p: Plants, r: () => number, tower: { x: number; z: number }): void {
  const taken: Solid = [{ ...tower, r: 8.5 }];
  const busy = (x: number, z: number, pad: number) => taken.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + pad) ** 2);
  for (let i = 0; i < 420; i += 1) {
    const x = -46 + r() * 112;
    const z = 48 - r() * 158;
    const n = nearest(x, z);
    const gap = n.s > 50 && n.s < 73 && n.lat > 0 ? 15 : n.s > 84 ? 13.5 : 12.4;
    if (n.dist < gap || n.dist > 46 || busy(x, z, 3.7)) continue;
    const f = frameAt(n.s);
    const w = 5 + r() * 2.6;
    const d = 5 + r() * 1.4;
    t.at(x, groundAt(x, z, n) + 0.1, z, Math.atan2(-f.tx, -f.tz) + (r() < 0.75 ? (n.lat < 0 ? Math.PI / 2 : -Math.PI / 2) : 0));
    // 位置是房子正面中央：往後退半個深度，才會繞著中心
    t.push(0, 0, d / 2);
    plainHouse(t, w, d, r() < 0.62 ? 2 : 1, pick([CREAM, SAND, OCHRE, WHITE, '#8a6246'], r()), TONES[i % 4]!, r);
    t.pop();
    taken.push({ x, z, r: 3.6 });
  }
  const tones = ['#ffffff', '#ecffdc', '#d8ecc8', '#c4deb8'];
  for (let i = 0; i < 620; i += 1) {
    const x = -48 + r() * 118;
    const z = 48 - r() * 166;
    const n = nearest(x, z);
    const rad = 0.9 + r() * 1.5;
    const near = n.s > 86 ? 8.4 : 11.2;
    if (n.dist < near + rad || busy(x, z, rad * 0.5)) continue;
    const red = r() < 0.22;
    blob(red ? p.maple : p.green, { x, y: groundAt(x, z, n) + rad * 0.9, z, rx: rad, ry: rad * 1.1, n: 15, size: rad * 1.2, tones: red ? ['#ffffff', '#ffe0c0', '#fff0c8'] : tones }, r, 0.5);
  }
  // 塔後面一排樹
  for (let i = 0; i < 26; i += 1) {
    const q = toWorld(TOWER_S + 7 + r() * 5, -19 + i * 1.5);
    const rad = 1.8 + r() * 1.2;
    blob(i % 5 === 2 ? p.maple : p.green, { x: q.x, y: groundAt(q.x, q.z) + rad * 1.1, z: q.z, rx: rad, ry: rad * 1.25, n: 34, size: rad * 0.95, tones: i % 5 === 2 ? ['#ffffff', '#ffe0c0'] : tones }, r, 0.5);
  }
  // 牆腳、院子的草
  for (let i = 0; i < 260; i += 1) {
    const yard = r() < 0.4;
    const s = yard ? 64 + r() * 5.5 : 87 + r() * (LENGTH - 80);
    const lat = yard ? 4.3 + r() * 4 : (r() < 0.5 ? -1 : 1) * (s > LENGTH + 1.4 ? r() * 9 : 7.3 + r() * 4);
    const q = toWorld(s, lat);
    if (Math.hypot(q.x - tower.x, q.z - tower.z) < 5) continue;
    tuft(p.grass, r, q.x, groundAt(q.x, q.z) - 0.04, q.z, 0.5 + r() * 0.4, 0.25 + r() * 0.35, pick(['#ffffff', '#fff2cc', '#e0ecc4'], r()), 2);
  }
}
export const towerSpot = () => { const q = toWorld(TOWER_S, 0); return { ...q, y: heightAt(LENGTH) - 0.1 }; };
