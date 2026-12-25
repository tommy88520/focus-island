// 宮島自己的東西：海上大鳥居、朱紅迴廊、拜殿、五重塔、松樹、鹿、船，還有會倒映的水面和黃昏的天空。
import {
  BackSide, BufferGeometry, Color, Float32BufferAttribute, HalfFloatType, Matrix4, Mesh, PerspectiveCamera, Plane, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderTarget,
  type Texture,
} from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import { BLACK, blob, limb, type Lamp, type Plants } from '../build';
import type { Kit } from '../engine';
import type { Geo } from '../geo';
import type { Path } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { CORRIDOR, FLOOR, TORII, bedAt, landAt } from './miyajimaPath';

export type V3 = [number, number, number];
export const RED = '#d9452a';
export const RED_DARK = '#b23420';
export const BARK_ROOF = '#7d6656';
const WHITE = '#f1e7d6';
const BOARD = '#b08f70';

// ── 貼圖 ──
// 檜皮葺：一層一層壓著的樹皮（層次沿著屋脊走）
export const barkRoofTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#cfc6bd', 0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) { px(c, '#978b82', x, 0, 1, 64); px(c, '#e8e0d8', x + 1, 0, 1, 64); }
  for (let i = 0; i < 620; i += 1) px(c, pick(['#b9aea4', '#ddd4cb', '#a89c92', '#efe8e0', '#b5b795'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 1 + Math.floor(r() * 4));
}, 301));
// 退潮的沙：波紋、小洞、一點海草和貝殼
export const sandTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#c8b08c', 0, 0, 128, 128);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#bda37e', '#d4bf9c', '#b29873', '#cdb692'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 2 + Math.floor(r() * 4), 1);
  for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 1) { const k = y + Math.round(Math.sin((x / 128) * Math.PI * 4 + y) * 2); if (r() < 0.8) { px(c, '#a88d69', x, (k + 128) % 128); px(c, '#dfcba9', x, (k + 129) % 128); } }
  for (let i = 0; i < 26; i += 1) px(c, '#7d6547', Math.floor(r() * 127), Math.floor(r() * 127), 1, 1);
  for (let i = 0; i < 18; i += 1) px(c, pick(['#6f7a44', '#87904f'], r()), Math.floor(r() * 124), Math.floor(r() * 126), 3, 1);
  for (let i = 0; i < 12; i += 1) px(c, '#f0e6d2', Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 302));
// 連子窗：綠色的直格子，後面透光
export const latticeTexture = (): Texture => cutout(paint(32, 32, (c) => {
  px(c, '#ffe2ae', 0, 0, 32, 32);
  px(c, '#f2bf7c', 0, 20, 32, 12);
  for (let x = 0; x < 32; x += 4) { px(c, '#2f5a48', x, 0, 2, 32); px(c, '#4a7c64', x, 0, 1, 32); }
  for (const y of [0, 15, 30]) px(c, '#8c2c1c', 0, y, 32, 2);
}, 303));
// 扁額：深藍底金字（海那面、神社那面同一塊）
export const plaqueTexture = (): Texture => cutout(paint(48, 72, (c) => {
  px(c, '#c9983a', 0, 0, 48, 72);
  px(c, '#f0cf78', 1, 1, 46, 1);
  px(c, '#7a5520', 3, 3, 42, 66);
  px(c, '#18233c', 5, 5, 38, 62);
  c.fillStyle = '#f4cf6a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 25px "Noto Serif TC", "Songti TC", serif';
  [['嚴', 34, 21], ['島', 34, 50], ['神', 14, 21], ['社', 14, 50]].forEach(([ch, x, y]) => { c.save(); c.translate(x as number, y as number); c.scale(0.72, 1); c.fillText(ch as string, 0, 1); c.restore(); });
}, 1));

// ── 造型工具 ──
// 把一圈一圈的點連成一條：點的順序是「順著前進方向看，右手轉」（往前看時：上 → 右 → 下 → 左）
export function loft(g: Geo, rings: V3[][], color: (edge: number, ring: number) => string, o: { closed?: boolean; caps?: string; world?: boolean; scale?: number; shade?: (edge: number) => number } = {}): void {
  const { closed = true, scale = 0.5, world = false } = o;
  const n = rings[0]!.length;
  let v = 0;
  for (let i = 0; i + 1 < rings.length; i += 1) {
    const [a, b] = [rings[i]!, rings[i + 1]!];
    const len = Math.hypot(a[0]![0] - b[0]![0], a[0]![1] - b[0]![1], a[0]![2] - b[0]![2]) * scale;
    let u = 0;
    for (let j = 0; j < (closed ? n : n - 1); j += 1) {
      const [p, q] = [a[j]!, a[(j + 1) % n]!];
      const w = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * scale;
      g.quad([p, q, b[(j + 1) % n]!, b[j]!], [[u, v], [u + w, v], [u + w, v + len], [u, v + len]], [color(j, i)], [o.shade?.(j) ?? 1], undefined, world);
      u += w;
    }
    v += len;
  }
  if (!o.caps) return;
  const cap = (r: V3[], flip: boolean) => {
    const c: V3 = [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k]!, 0) / n) as V3;
    for (let j = 0; j < n; j += 1) {
      const [p, q] = flip ? [r[(j + 1) % n]!, r[j]!] : [r[j]!, r[(j + 1) % n]!];
      g.quad([p, q, c, c], [[0, 0], [0.2, 0], [0.1, 0.2], [0.1, 0.2]], [o.caps!], [0.95], undefined, world);
    }
  };
  cap(rings[0]!, true);
  cap(rings[rings.length - 1]!, false);
}
// 兩點之間的方木條
export function beam(g: Geo, a: V3, b: V3, w: number, h: number, color: string, world = false): void {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const right = d.clone().cross(new Vector3(0, 1, 0));
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize().multiplyScalar(w / 2);
  const up = right.clone().normalize().cross(d).multiplyScalar(h / 2);
  const ring = (p: V3): V3[] => ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([u, r]) => [p[0] + up.x * u + right.x * r, p[1] + up.y * u + right.y * r, p[2] + up.z * u + right.z * r]);
  loft(g, [ring(a), ring(b)], () => color, { caps: color, world, scale: 1 });
}
// 順著一條路掃過去的斷面：section 是 [lat, y]（上 → 右 → 下 → 左）
function sweep(path: Path, s0: number, s1: number, step: number, section: readonly (readonly [number, number])[]): V3[][] {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  return Array.from({ length: n + 1 }, (_, i) => section.map(([lat, y]): V3 => { const q = path.toWorld(s0 + ((s1 - s0) * i) / n, lat); return [q.x, y, q.z]; }));
}
const bar = (lat: number, y: number, w: number, h: number): [number, number][] => [[lat - w / 2, y + h / 2], [lat + w / 2, y + h / 2], [lat + w / 2, y - h / 2], [lat - w / 2, y - h / 2]];

// 一起移動的一組網格
export class Shrine {
  constructor(public wood: Geo, public roof: Geo, public stone: Geo, public glow: Geo, public lamps: Geo) {}
  at(x: number, y: number, z: number, ry = 0): void {
    for (const g of [this.wood, this.roof, this.stone, this.glow, this.lamps]) g.at(x, y, z, ry);
  }
  // 吊燈籠：六角的銅燈，中間透光
  hang(x: number, y: number, z: number, k = 1): void {
    const g = this.wood;
    g.cyl(x, y + 0.28 * k, z, 0.012, 0.012, 0.34 * k, 4, BLACK);
    g.cyl(x, y + 0.15 * k, z, 0.21 * k, 0.05 * k, 0.12 * k, 6, '#8f7a44', 0.8);
    g.cyl(x, y + 0.26 * k, z, 0.05 * k, 0.03 * k, 0.05 * k, 6, '#c9a24a');
    g.cyl(x, y - 0.2 * k, z, 0.1 * k, 0.17 * k, 0.05 * k, 6, '#8f7a44', 0.7);
    this.lamps.cyl(x, y - 0.15 * k, z, 0.125 * k, 0.125 * k, 0.3 * k, 6, '#ffffff');
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; g.box(x + Math.sin(a) * 0.135 * k, y, z + Math.cos(a) * 0.135 * k, 0.026 * k, 0.32 * k, 0.026 * k, { color: '#6f6238' }); }
  }
}

// ── 海上大鳥居（兩部鳥居）：兩根略彎的樟木主柱，前後各兩根袖柱；高 16.6、笠木長 24 公尺 ──
export function greatTorii(g: Geo, sign: Geo, y0: number): void {
  g.at(TORII.x, y0, TORII.z);
  sign.at(TORII.x, y0, TORII.z);
  const H = 16.6;
  const half = 5.45;
  const WET = '#5c5344';
  // 樟木：一圈的半徑不規則、往上變細、微微彎
  const tone = (y: number) => (y < 1.1 ? WET : y < 1.9 ? '#8a4a34' : RED);
  for (const sx of [-1, 1]) {
    const N = 20;
    const rings: V3[][] = [];
    for (let k = 0; k <= 26; k += 1) {
      const y = -1 + (k / 26) * (H * 0.79 + 1);
      const t = Math.max(0, y / (H * 0.79));
      const bend = Math.sin(t * Math.PI * 1.15 + (sx > 0 ? 0.4 : 0)) * 0.24;
      const cx = sx * (half - t * 0.45) + bend * sx * 0.9;
      const cz = Math.sin(t * 4.4 + sx) * 0.13;
      const r = 1.36 - 0.42 * t + 0.55 * Math.max(0, 1 - t * 7) ** 2;
      rings.push(Array.from({ length: N }, (_, i): V3 => {
        const a = (i / N) * Math.PI * 2;
        const lump = 1 + Math.sin(a * 2 + sx + t * 2) * 0.05 + Math.sin(a * 5 + t * 6 + sx * 2) * 0.028 * (1 + 2 * Math.max(0, 1 - t * 4));
        return [cx + Math.sin(a) * r * lump, y, cz + Math.cos(a) * r * lump];
      }));
    }
    loft(g, rings, (_, i) => tone(-1 + (i / 26) * (H * 0.79 + 1)), { scale: 0.32 });
    // 台輪：柱頭的黑圓盤
    g.cyl(sx * (half - 0.42), H * 0.765, 0, 1.2, 1.34, 0.34, 18, BLACK, 0.9, BLACK);
    // 袖柱（四腳）：方柱、小屋頂、跟主柱連起來的兩層貫
    for (const sz of [-1, 1]) {
      const z = sz * 4.5;
      const x = sx * (half + 0.05);
      loft(g, [-1, 1.1, 1.9, 7.5].map((y) => { const r = 0.62 - y * 0.018; return ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).flatMap(([a, b], j): V3[] => { const c = 0.72; const p: V3 = [x + a * r, y, z - sz * y * 0.05 + b * r * c]; const q: V3 = [x + a * r * c, y, z - sz * y * 0.05 + b * r]; return j % 2 ? [q, p] : [p, q]; }); }), (_, i) => [WET, '#8a4a34', RED][i]!, { scale: 0.4 });
      const zt = z - sz * 0.38;
      // 袖柱頂上的小屋頂（檜皮）
      const cap = (hx: number, hz: number, y: number): V3[] => [[x - hx, y, zt + hz], [x + hx, y, zt + hz], [x + hx, y, zt - hz], [x - hx, y, zt - hz]];
      loft(g, [cap(0.7, 0.7, 7.45), cap(1.02, 1.02, 7.7)], () => RED_DARK, { caps: RED_DARK });
      loft(g, [cap(1.12, 1.12, 7.7), cap(1.1, 1.1, 7.92), cap(0.5, 0.62, 8.35), cap(0.08, 0.2, 8.62)], () => BARK_ROOF, { caps: BARK_ROOF });
      for (const [y, h] of [[3.5, 0.62], [6.1, 0.68]] as const) beam(g, [x, y, sz * 5.75], [x, y, 0], 0.4, h, RED);
      // 楔子
      for (const y of [3.5, 6.1]) g.box(x, y + 0.42, sz * 4.98, 0.5, 0.2, 0.3, { color: BLACK });
    }
    // 貫穿出主柱外面、兩邊的楔子
    g.box(sx * (half + 1.62), H * 0.585 + 0.72, 0, 0.7, 0.3, 0.8, { color: BLACK });
    g.box(sx * (half - 1.95), H * 0.585 + 0.72, 0, 0.6, 0.26, 0.8, { color: BLACK });
  }
  // 貫、額束、扁額
  beam(g, [-8.6, H * 0.585, 0], [8.6, H * 0.585, 0], 0.66, 1.18, RED);
  g.box(0, H * 0.7, 0, 0.95, H * 0.17, 0.72, { color: RED });
  for (const s of [-1, 1]) {
    const [w, h, y, z] = [0.92, 1.38, H * 0.697, s * 0.62];
    g.box(0, y, s * 0.46, 2.06, 2.98, 0.24, { color: '#c9983a' });
    sign.quad([[-w * s, y - h, z], [w * s, y - h, z], [w * s, y + h, z], [-w * s, y + h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  }
  // 島木、笠木、檜皮屋頂：兩端往上翹
  const lift = (x: number) => Math.abs(x / 12) ** 2.7 * 1.05;
  const along = (reach: number, section: [number, number][], n = 28) => Array.from({ length: n + 1 }, (_, i) => { const x = -reach + (2 * reach * i) / n; return section.map(([y, z]): V3 => [x * (1 + (y - H * 0.8) * 0.012), y + lift(x), z]); });
  const y1 = H * 0.785;
  loft(g, along(10.9, [[y1 + 0.92, 0.72], [y1, 0.66], [y1, -0.66], [y1 + 0.92, -0.72]]), () => RED, { caps: RED, scale: 0.4 });
  const y2 = y1 + 0.92;
  loft(g, along(11.5, [[y2 + 0.62, 1.0], [y2, 0.9], [y2, -0.9], [y2 + 0.62, -1.0]]), () => RED, { caps: '#e8b04a', scale: 0.4 });
  // 白色的一條線讓屋頂浮起來
  loft(g, along(11.62, [[y2 + 0.78, 1.12], [y2 + 0.62, 1.12], [y2 + 0.62, -1.12], [y2 + 0.78, -1.12]]), () => WHITE, { caps: WHITE });
  const y3 = y2 + 0.78;
  loft(g, along(12.1, [[y3 + 1.22, 0], [y3 + 0.72, 0.8], [y3 + 0.36, 1.72], [y3, 1.66], [y3, -1.66], [y3 + 0.36, -1.72], [y3 + 0.72, -0.8]]), (j) => (j === 3 ? RED_DARK : j === 2 || j === 4 ? '#54443a' : BARK_ROOF), { caps: '#54443a', scale: 0.5 });
  loft(g, along(12.2, [[y3 + 1.5, 0.22], [y3 + 1.14, 0.3], [y3 + 1.14, -0.3], [y3 + 1.5, -0.22]]), () => '#4a4038', { caps: '#4a4038' });
}

// ── 迴廊：順著 CORRIDOR 從 s0 到 s1 ──
export const POST = 1.95;
const EAVE = 2.95;
export const CEIL = 3.02;
export function corridor(t: Shrine, lampsAt: Lamp[], posts: number[], open: (s: number, side: number) => boolean, noRail: (s: number, side: number) => boolean): void {
  const g = t.wood;
  const P = CORRIDOR;
  const [a, b] = [posts[0]! - 0.6, posts[posts.length - 1]! + 0.6];
  g.at(0, 0, 0);
  t.roof.at(0, 0, 0);
  const top = (R: number, m: number, e: number): [number, number][] => [[-EAVE, e - 0.17], [-EAVE, e], [-1.45, m], [0, R], [1.45, m], [EAVE, e], [EAVE, e - 0.17]];
  const Y = FLOOR + CEIL;
  // 屋頂：上面檜皮、下面白木板＋一根根朱紅的椽
  loft(t.roof, sweep(P, a, b, 0.9, top(Y + 1.55, Y + 0.68, Y + 0.02)), () => BARK_ROOF, { closed: false, world: true });
  loft(g, sweep(P, a, b, 0.9, [[EAVE, Y - 0.15], [1.45, Y + 0.48], [0, Y + 1.3], [-1.45, Y + 0.48], [-EAVE, Y - 0.15]]), () => '#e9d5b8', { closed: false, world: true, shade: () => 0.82 });
  loft(t.roof, sweep(P, a, b, 0.9, [[-0.2, Y + 1.72], [0.2, Y + 1.72], [0.26, Y + 1.46], [-0.26, Y + 1.46]]), () => '#5c4c42', { world: true, caps: '#5c4c42' });
  for (let s = a + 0.2; s < b; s += 0.42) for (const side of [-1, 1]) {
    const w = (lat: number, y: number): V3 => { const q = P.toWorld(s, lat * side); return [q.x, y, q.z]; };
    beam(g, w(EAVE - 0.05, Y - 0.2), w(1.45, Y + 0.42), 0.08, 0.1, RED, true);
    beam(g, w(1.45, Y + 0.42), w(0.02, Y + 1.24), 0.08, 0.1, RED, true);
  }
  // 山牆：兩頭的朱紅破風
  for (const [s, k] of [[a, -1], [b, 1]] as const) for (const side of [-1, 1]) {
    const w = (lat: number, y: number): V3 => { const q = P.toWorld(s + k * 0.06, lat * side); return [q.x, y, q.z]; };
    beam(g, w(EAVE + 0.05, Y - 0.1), w(1.45, Y + 0.58), 0.12, 0.3, RED, true);
    beam(g, w(1.45, Y + 0.58), w(0, Y + 1.46), 0.12, 0.3, RED, true);
  }
  // 縱向的樑、地板的側邊
  for (const side of [-1, 1]) {
    loft(g, sweep(P, a + 0.3, b - 0.3, 0.9, bar(side * POST, FLOOR + 2.72, 0.2, 0.26)), () => RED, { world: true, caps: RED, scale: 1 });
    loft(g, sweep(P, a + 0.3, b - 0.3, 0.9, bar(side * POST, FLOOR + 2.33, 0.1, 0.13)), () => RED, { world: true, caps: RED, scale: 1 });
    loft(g, sweep(P, a, b, 0.9, bar(side * 2.2, FLOOR - 0.16, 0.12, 0.3)), () => RED_DARK, { world: true, caps: RED_DARK, scale: 1 });
  }
  floorBoards(g, (s, lat) => P.toWorld(s, lat), a, b, 2.16);
  loft(g, sweep(P, a, b, 0.9, [[-2.14, FLOOR - 0.05], [2.14, FLOOR - 0.05], [2.14, FLOOR - 0.24], [-2.14, FLOOR - 0.24]]), () => '#5a4636', { world: true });
  posts.forEach((s, i) => {
    const f = P.frameAt(s);
    const ry = Math.atan2(-f.tx, -f.tz);
    const next = posts[i + 1];
    t.at(f.x, 0, f.z, ry);
    for (const side of [-1, 1]) {
      if (!open(s, side)) {
        g.cyl(side * POST, FLOOR, 0, 0.145, 0.135, 2.72, 12, RED, 0.8);
        g.cyl(side * POST, FLOOR, 0, 0.17, 0.165, 0.2, 12, BLACK, 1, BLACK);
        g.box(side * POST, FLOOR + 2.56, 0, 0.5, 0.12, 0.2, { color: RED });
      }
      // 水裡的柱腳：石頭礎石
      const q = P.toWorld(s, side * POST);
      const bed = bedAt(q.x, q.z);
      g.cyl(side * POST, bed - 0.2, 0, 0.15, 0.15, FLOOR - bed, 8, '#8c4632', 0.6);
      t.stone.box(side * POST, bed + 0.08, 0, 0.62, 0.5, 0.62, { color: '#9c978c', ao: 0.6 });
    }
    // 橫樑（虹樑）、中間的短柱
    beam(g, [-POST - 0.35, FLOOR + 2.74, 0], [POST + 0.35, FLOOR + 2.74, 0], 0.18, 0.26, RED);
    g.box(0, FLOOR + 3.35, 0, 0.18, 1.0, 0.18, { color: RED });
    beam(g, [-1.2, FLOOR + 3.24, 0], [1.2, FLOOR + 3.24, 0], 0.14, 0.18, RED);
    if (next === undefined) return;
    const mid = (s + next) / 2;
    const fm = P.frameAt(mid);
    for (const side of [-1, 1]) {
      if (noRail(mid, 0)) continue;
      t.at(fm.x, 0, fm.z, Math.atan2(-fm.tx, -fm.tz));
      t.hang(side * 1.72, FLOOR + 1.98, 0, 1.05);
      const q = P.toWorld(mid, side * 1.6);
      lampsAt.push({ x: q.x, y: FLOOR + 1.75, z: q.z, r: 0.92 });
      if (open(s, side) || open(next, side) || noRail(mid, side)) continue;
      for (const [y, w, h] of [[0.72, 0.1, 0.09], [0.46, 0.07, 0.06], [0.16, 0.09, 0.08]] as const) loft(g, sweep(P, s, next, 0.8, bar(side * POST, FLOOR + y, w, h)), () => RED, { world: true, scale: 1 });
      g.at(0, 0, 0);
      const m = P.toWorld(mid, side * POST);
      g.box(m.x, FLOOR + 0.37, m.z, 0.08, 0.72, 0.08, { color: RED });
    }
  });
}
// 一條一條的木地板：順著走的方向，每條顏色差一點、接縫錯開
export function floorBoards(g: Geo, at: (s: number, lat: number) => { x: number; z: number }, s0: number, s1: number, half: number): void {
  const n = Math.round(half / 0.21);
  const w = (half * 2) / n;
  const tones = ['#b08f70', '#a58465', '#bb9b7c', '#9c7d60', '#b5987c'];
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < n; k += 1) {
    const l0 = -half + k * w;
    let s = s0;
    while (s < s1 - 0.01) {
      const e = Math.min(s1, s + 1.4 + r() * 1.6);
      const m = Math.max(1, Math.ceil((e - s) / 1.1));
      const c = tones[Math.floor(r() * tones.length)]!;
      const u = r();
      for (let i = 0; i < m; i += 1) {
        const [p, q] = [s + ((e - s) * i) / m, s + ((e - s) * (i + 1)) / m - (i === m - 1 ? 0.018 : 0)];
        const v = (a: number, l: number): V3 => { const o = at(a, l); return [o.x, FLOOR, o.z]; };
        g.quad([v(p, l0 + 0.012), v(p, l0 + w - 0.012), v(q, l0 + w - 0.012), v(q, l0 + 0.012)], [[u, p], [u + 0.3, p], [u + 0.3, q], [u, q]], [c], [1], [0, 1, 0], true);
      }
      s = e;
    }
  }
}

// ── 屋頂是檜皮葺的殿（拜殿、能舞台、岸上的老房子）：正面朝 +z（ry 轉），屋脊沿著 x ──
export interface HallOpts { w: number; d: number; wall: number; rise: number; over: number; floor: number; open?: boolean; legs?: boolean; roof?: string; post?: string; plain?: boolean }
export function hall(t: Shrine, x: number, z: number, ry: number, o: HallOpts, lampsAt?: Lamp[]): void {
  t.at(x, 0, z, ry);
  const g = t.wood;
  const { w, d, wall, rise, over, floor } = o;
  const post = o.post ?? RED;
  const roof = o.roof ?? BARK_ROOF;
  const y = floor + wall;
  const reach = w / 2 + over * 0.75;
  const lift = (u: number) => Math.abs(u / reach) ** 3 * rise * 0.12;
  const hz = d / 2 + over;
  // 斷面：屋脊 → 微微凹 → 屋簷
  const prof = (k: number): [number, number] => [y - 0.15 + rise * (1 - k) ** 1.45 + 0.12 * k, hz * k];
  const ks = [0, 0.22, 0.45, 0.7, 1];
  const line: [number, number][] = [...ks.slice(1).reverse().map((k): [number, number] => [prof(k)[0], -prof(k)[1]]), ...ks.map((k) => prof(k))];
  const rings = (dy: number, flip: boolean) => Array.from({ length: 15 }, (_, i) => { const u = -reach + (2 * reach * i) / 14; const l = line.map(([py, pz]): V3 => [u, py + dy + lift(u), pz]); return flip ? l.reverse() : l; });
  const th = 0.16 + rise * 0.05;
  loft(t.roof, rings(th, false), () => roof, { closed: false });
  loft(g, rings(0, true), () => '#dcc4a2', { closed: false, shade: () => 0.62 });
  for (const s of [-1, 1]) loft(t.roof, Array.from({ length: 15 }, (_, i) => { const u = s * (-reach + (2 * reach * i) / 14); const [py, pz] = prof(1); return [[u, py + th + lift(u), s * pz], [u, py + lift(u), s * pz]] as V3[]; }), () => '#5c4c42', { closed: false });
  loft(t.roof, Array.from({ length: 15 }, (_, i) => { const u = -reach - 0.1 + ((2 * reach + 0.2) * i) / 14; const [py] = prof(0); const b = py + th + lift(u); return [[u, b + 0.1 + rise * 0.1, 0.2], [u, b - 0.12, 0.34], [u, b - 0.12, -0.34], [u, b + 0.1 + rise * 0.1, -0.2]] as V3[]; }), () => '#5c4c42', { caps: '#5c4c42' });
  // 兩頭：白牆、朱紅破風
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < line.length; i += 1) {
      const [p, q] = [line[i]!, line[i + 1]!];
      beam(g, [s * reach, p[0] + th * 0.4 + lift(reach), p[1]], [s * reach, q[0] + th * 0.4 + lift(reach), q[1]], 0.14, th + 0.24, post);
      const gx = (s * w) / 2;
      const cl = (v: [number, number]): V3 => [gx, Math.max(y - 0.1, v[0]), Math.max(-d / 2, Math.min(d / 2, v[1]))];
      const [a, b] = [cl(p), cl(q)];
      const low = (v: V3): V3 => [v[0], y - 0.2, v[2]];
      const f: [V3, V3, V3, V3] = s > 0 ? [low(b), low(a), a, b] : [low(a), low(b), b, a];
      g.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], [WHITE], [0.95]);
    }
    beam(g, [(s * w) / 2 + s * 0.05, y + rise * 0.22, -d * 0.3], [(s * w) / 2 + s * 0.05, y + rise * 0.22, d * 0.3], 0.12, 0.2, post);
    beam(g, [(s * w) / 2 + s * 0.05, y, 0], [(s * w) / 2 + s * 0.05, y + rise * 0.86, 0], 0.16, 0.16, post);
  }
  // 柱子、樑、牆
  const side = (len: number, off: number, turn: number, front: boolean) => {
    const n = Math.max(2, Math.round(len / 2.1));
    const m = new Matrix4().makeRotationY(turn).setPosition(Math.sin(turn) * off, 0, Math.cos(turn) * off);
    const base = g.m.clone();
    for (const k of [g, t.glow, t.lamps, t.stone]) k.m.copy(base).multiply(m);
    for (let i = 0; i <= n; i += 1) {
      const px0 = -len / 2 + (len * i) / n;
      g.cyl(px0, floor, 0, 0.17, 0.16, wall, 10, post, 0.8);
      if (o.legs) g.cyl(px0, -3.4, 0, 0.17, 0.17, floor + 3.4, 8, '#8c4632', 0.6);
      if (i === n) break;
      const cx = px0 + len / n / 2;
      const bw = len / n - 0.3;
      if (!o.open) {
        g.box(cx, floor + wall * 0.86, -0.02, bw + 0.1, wall * 0.26, 0.08, { color: WHITE });
        t.glow.quad([[cx - bw / 2, floor + 0.35, 0.02], [cx + bw / 2, floor + 0.35, 0.02], [cx + bw / 2, floor + wall * 0.72, 0.02], [cx - bw / 2, floor + wall * 0.72, 0.02]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
        g.box(cx, floor + 0.18, 0, bw + 0.1, 0.34, 0.1, { color: post });
        g.box(cx, floor + wall * 0.725, 0.02, bw + 0.2, 0.13, 0.14, { color: post });
      }
      if (front) {
        t.hang(cx, floor + wall - 0.75, over * 0.45, 1.15);
        const v = new Vector3(cx, floor + wall - 1, over * 0.45 + 0.3).applyMatrix4(g.m);
        if (i % 2 === 0) lampsAt?.push({ x: v.x, y: v.y, z: v.z, r: 1.1 });
      }
    }
    g.box(0, y - 0.14, 0, len + 0.3, 0.3, 0.24, { color: post, along: true });
    for (const k of [g, t.glow, t.lamps, t.stone]) k.m.copy(base);
  };
  side(w, d / 2, 0, !o.plain);
  side(w, d / 2, Math.PI, false);
  side(d, w / 2, Math.PI / 2, false);
  side(d, w / 2, -Math.PI / 2, false);
  if (o.legs) {
    g.box(0, floor - 0.14, 0, w + 1.8, 0.24, d + 1.8, { color: post === RED ? RED_DARK : post, top: BOARD });
    for (const s of [-1, 1]) for (const [yy, hh] of [[0.62, 0.08], [0.36, 0.06]] as const) {
      g.box(0, floor + yy, s * (d / 2 + 0.8), w + 1.7, hh, 0.08, { color: post, along: true });
      g.box(s * (w / 2 + 0.8), floor + yy, 0, 0.08, hh, d + 1.7, { color: post });
    }
  } else t.stone.box(0, floor - 0.6, 0, w + 0.8, 1.2, d + 0.8, { color: '#a49d8f', ao: 0.6 });
}

// ── 五重塔 ──
export function pagoda(t: Shrine, x: number, y: number, z: number, lampsAt: Lamp[]): void {
  t.at(x, y, z, 0.35);
  for (const k of [t.wood, t.roof, t.stone, t.glow]) k.m.scale(new Vector3(0.86, 0.86, 0.86));
  const g = t.wood;
  t.stone.box(0, -0.4, 0, 8.4, 1.4, 8.4, { color: '#a8a294', ao: 0.6 });
  let base = 0.3;
  const square = (h: number, yy: number, up: number): V3[] => ([[-1, 1], [-0.6, 1], [0, 1], [0.6, 1], [1, 1], [1, 0.6], [1, 0], [1, -0.6], [1, -1], [0.6, -1], [0, -1], [-0.6, -1], [-1, -1], [-1, -0.6], [-1, 0], [-1, 0.6]] as const).map(([a, b]): V3 => [a * h, yy + up * (Math.abs(a * b) > 0.9 ? 1 : Math.abs(a * b) > 0.5 ? 0.25 : 0), b * h]);
  for (let n = 0; n < 5; n += 1) {
    const w = 5.2 - n * 0.55;
    const h = n ? 1.75 : 2.7;
    g.box(0, base + h / 2, 0, w, h, w, { color: WHITE, ao: 0.8, noBottom: true });
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2;
      const at0 = g.m.clone();
      const turn = new Matrix4().makeRotationY(a);
      g.m.multiply(turn);
      t.glow.m.copy(g.m);
      for (const q of [-0.5, -0.17, 0.17, 0.5]) g.box(q * w, base + h / 2, w / 2, 0.26, h, 0.26, { color: RED });
      for (const q of [0.06, 0.94]) g.box(0, base + h * q, w / 2, w + 0.3, 0.24, 0.3, { color: RED });
      for (const q of [-0.33, 0.33]) t.glow.quad([[q * w - w * 0.13, base + h * 0.24, w / 2 + 0.03], [q * w + w * 0.13, base + h * 0.24, w / 2 + 0.03], [q * w + w * 0.13, base + h * 0.76, w / 2 + 0.03], [q * w - w * 0.13, base + h * 0.76, w / 2 + 0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
      g.box(0, base + h * 0.45, w / 2, w * 0.28, h * 0.72, 0.1, { color: '#7a3020' });
      if (n) g.box(0, base + 0.42, w / 2 + 0.42, w + 0.9, 0.08, 0.08, { color: RED });
      g.m.copy(at0);
      t.glow.m.copy(at0);
    }
    const e = w / 2 + 1.75;
    const y0 = base + h;
    loft(g, [square(w / 2 - 0.2, y0 + 0.18, 0), square(e, y0 - 0.02, 0.42)], () => RED_DARK, { shade: () => 0.8 });
    loft(t.roof, [square(e, y0 - 0.02, 0.42), square(e, y0 + 0.24, 0.42), square(e * 0.72, y0 + 0.68, 0.12), square(w / 2 - 0.35, y0 + 1.35, 0)], (_, i) => (i ? BARK_ROOF : '#54443a'));
    base = y0 + 1.2;
  }
  loft(t.roof, [square(1.35, base + 0.12, 0), square(0.5, base + 0.95, 0), square(0.05, base + 1.2, 0)], () => BARK_ROOF);
  g.cyl(0, base + 0.9, 0, 0.09, 0.05, 6.4, 6, '#a8843c');
  for (let k = 0; k < 9; k += 1) g.cyl(0, base + 1.9 + k * 0.42, 0, 0.52 - k * 0.03, 0.52 - k * 0.03, 0.12, 10, '#c9a24a', 1, '#c9a24a');
  lampsAt.push({ x, y: y + 2, z: z - 4, r: 1 });
}

// ── 黑松：彎彎的樹幹、一層一層扁扁的針葉 ──
export function pine(p: Plants, x: number, y: number, z: number, H: number, lean: number, dir: number, r: () => number): void {
  const at = (t: number) => new Vector3(x + Math.cos(dir) * lean * t * t + Math.sin(t * 5 + dir) * 0.28 * t, y + H * t, z + Math.sin(dir) * lean * t * t + Math.cos(t * 4.4) * 0.24 * t);
  for (let k = 0; k < 6; k += 1) limb(p.bark, at(k / 6).add(new Vector3(0, k ? 0 : -0.3, 0)), at((k + 1) / 6), 0.27 - k * 0.032, 0.24 - k * 0.032, '#9a8270');
  const tones = ['#a9c79c', '#93b68c', '#bcd2a4', '#86a884'];
  for (let k = 0; k < 9; k += 1) {
    const t = 0.42 + (k / 9) * 0.55;
    const a = dir + k * 2.4;
    const out = (1.15 - t * 0.75) * H * 0.42;
    const from = at(t);
    const to = from.clone().add(new Vector3(Math.cos(a) * out, 0.15 + r() * 0.3, Math.sin(a) * out));
    limb(p.bark, from, to, 0.075, 0.03, '#8f7866');
    blob(p.green, { x: to.x, y: to.y + 0.2, z: to.z, rx: out * 0.62 + 0.3, ry: 0.34, n: 17, size: 0.85, tones }, r, 0.3);
  }
  const top = at(1);
  blob(p.green, { x: top.x, y: top.y, z: top.z, rx: H * 0.16, ry: 0.42, n: 16, size: 0.85, tones }, r, 0.3);
}

// ── 鹿（小方塊）：身體、頭分開，頭會點 ──
export function deerBody(g: Geo): void {
  const S = 0.05;
  const e = (x: number, y: number, z: number, c: V3, s: V3) => ((x - c[0]) / s[0]) ** 2 + ((y - c[1]) / s[1]) ** 2 + ((z - c[2]) / s[2]) ** 2 < 1;
  g.voxels([8, 21, 25], S, [-0.2, 0, -0.62], (x, y, z) => {
    if (z < -0.5 && y > 0.7 && y < 0.88 && Math.abs(x) < 0.08) return '#f8f2e6';
    if (e(x, y, z, [0, 0.74, -0.08], [0.19, 0.19, 0.46])) {
      if (y < 0.62) return '#ead9bd';
      const h = Math.sin(Math.floor(x / S) * 12.9 + Math.floor(z / S) * 78.2 + Math.floor(y / S) * 37.7) * 43758.5;
      return y > 0.74 && h - Math.floor(h) > 0.8 ? '#f2e4c8' : y > 0.86 ? '#8e5a36' : '#a86f45';
    }
    if (y < 0.66 && Math.abs(Math.abs(x) - 0.1) < 0.05 && (Math.abs(z - 0.22) < 0.05 || Math.abs(z + 0.4) < 0.05)) return y < 0.1 ? '#3a2c24' : '#9a6540';
    return null;
  });
}
// 頭的原點在脖子根
export function deerHead(g: Geo, buck: boolean): void {
  const S = 0.045;
  g.voxels([14, 24, 14], S, [-0.315, -0.06, -0.12], (x, y, z) => {
    const ax = Math.abs(x);
    // 脖子往前往上
    if (y < 0.4 && ax < 0.085 && Math.abs(z - y * 0.42) < 0.1) return z > y * 0.42 + 0.04 ? '#ead9bd' : '#a86f45';
    if (y >= 0.34 && y < 0.54 && z > 0.04 && z < 0.42 - Math.max(0, y - 0.42) * 0.9 && ax < 0.095 - Math.max(0, z - 0.2) * 0.2) {
      if (z > 0.38) return '#2c211c';
      if (ax > 0.06 && y > 0.44 && y < 0.5 && z > 0.17 && z < 0.24) return '#1d1512';
      return y < 0.39 ? '#ead9bd' : '#a86f45';
    }
    if (y > 0.5 && y < 0.62 && ax > 0.08 && ax < 0.21 && Math.abs(z - 0.09) < 0.035 && Math.abs(y - 0.5 - (ax - 0.08) * 0.6) < 0.05) return '#8e5a36';
    if (buck && z > 0.02 && z < 0.12) {
      if (y > 0.52 && y < 0.98 && Math.abs(ax - 0.06 - (y - 0.52) * 0.42) < 0.026) return '#d8c6a0';
      if (Math.abs(y - 0.74 - (ax - 0.15) * -0.9) < 0.03 && ax > 0.06 && ax < 0.15) return '#d8c6a0';
    }
    return null;
  });
}

// ── 船：牡蠣筏、小漁船、白色渡輪（x 是船頭方向）──
export function hull(g: Geo, L: number, B: number, D: number, color: string, deck: string): void {
  const st = [-1, -0.7, -0.2, 0.4, 0.8, 1];
  const wd = [0.7, 0.9, 1, 0.94, 0.55, 0.06];
  const rings = st.map((u, i): V3[] => { const h = D * (1 + (u > 0.2 ? (u - 0.2) * 0.55 : 0)); const w = (B / 2) * wd[i]!; return [[(u * L) / 2, h, -w], [(u * L) / 2, h, w], [(u * L) / 2 - (u > 0.5 ? (u - 0.5) * L * 0.1 : 0), -0.2 * D, w * 0.6], [(u * L) / 2 - (u > 0.5 ? (u - 0.5) * L * 0.1 : 0), -0.2 * D, -w * 0.6]]; });
  loft(g, rings, (j) => (j === 0 ? deck : color), { caps: color });
}
export function ferry(g: Geo, win: Geo): void {
  hull(g, 26, 8, 2.2, '#f2f1ec', '#c8c4b8');
  g.box(0, 1.35, 0, 24.4, 0.4, 8.04, { color: '#c8382a' });
  g.box(-1, 3.4, 0, 19, 2.4, 6.8, { color: '#f7f5ef' });
  g.box(-1, 4.75, 0, 20, 0.24, 7.4, { color: '#dcd8ce' });
  g.box(1.5, 6, 0, 9, 2.2, 5.6, { color: '#f7f5ef' });
  g.box(1.5, 7.2, 0, 10, 0.24, 6.2, { color: '#dcd8ce' });
  g.box(-5, 7.4, 0, 2, 2.4, 1.8, { color: '#c8382a' });
  g.cyl(4, 7.2, 0, 0.1, 0.07, 3.4, 5, '#8a8a8a');
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k += 1) win.box(-9.2 + k * 2.05, 3.6, s * 3.42, 1.4, 0.95, 0.06, { color: '#ffffff' });
    for (let k = 0; k < 4; k += 1) win.box(-1.6 + k * 2.05, 6.2, s * 2.82, 1.4, 0.95, 0.06, { color: '#ffffff' });
  }
}
export function oysterRaft(g: Geo): void {
  for (let i = 0; i <= 8; i += 1) beam(g, [-9 + i * 2.25, 0.42, -4.6], [-9 + i * 2.25, 0.42, 4.6], 0.18, 0.18, '#8a7a5c');
  for (let i = 0; i <= 9; i += 1) beam(g, [-9.6, 0.6, -4.2 + i * 0.93], [9.6, 0.6, -4.2 + i * 0.93], 0.16, 0.16, '#a39270');
  for (let i = 0; i < 5; i += 1) for (const z of [-3.4, 0, 3.4]) g.cyl(-8 + i * 4, -0.2, z, 0.5, 0.5, 0.6, 8, '#3f5a6a', 1, '#567486');
}

// ── 天空（黃昏、晚上）：地平線的顏色跟著太陽的方向變、一條條的雲、太陽／月亮、星星。水面的倒影也用同一個函式 ──
const SKY = `
uniform vec3 sTop, sMid, sHor, sAway, sGlow, sCloud, sDisk, sunAt; uniform float sNight, sDiskSize, uTime;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
vec3 skyAt(vec3 d, float detail){
  // 一格一格的（像素風）：角度取整
  float az = atan(d.x, -d.z), y = max(d.y, 0.);
  vec2 cell = floor(vec2(az, y) * 230.) / 230.;
  float g = max(0., dot(d, sunAt));
  float toward = dot(normalize(d.xz + 1e-5), normalize(sunAt.xz)) * .5 + .5;
  vec3 hor = mix(sAway, sHor, smoothstep(.35, 1., toward));
  vec3 c = mix(hor, sMid, smoothstep(0., .24, y));
  c = mix(c, sTop, smoothstep(.12, .72, y));
  float n = vn(vec2(cell.x * 2.6 + uTime * .006, cell.y * 26.)) * .6 + vn(vec2(cell.x * 7. - uTime * .01, cell.y * 60. + 3.)) * .4;
  float m = smoothstep(.5, .72, n) * smoothstep(.03, .1, y) * (1. - smoothstep(.4, .62, y));
  c = mix(c, sCloud * (.75 + .9 * pow(toward, 4.)), m * .72);
  c += sGlow * (pow(g, 7.) * .16 + pow(g, 48.) * .34 + pow(g, 420.) * .7);
  if (detail > .5) {
    c = mix(c, sDisk, smoothstep(sDiskSize - .00012, sDiskSize, g));
    c += sNight * step(.9972, h21(floor(vec2(az, y) * 130.))) * smoothstep(.06, .4, y) * vec3(.85, .92, 1.1) * (.7 + .3 * sin(uTime * 2. + az * 90.));
  }
  return c;
}`;
export interface SkyColors { top: string; mid: string; hor: string; away: string; glow: string; cloud: string; disk: [number, number, number]; diskSize: number; at: readonly [number, number, number] }
const col = () => ({ value: new Color() });
export function skyUniforms(time: { value: number }) {
  return { uTime: time, sTop: col(), sMid: col(), sHor: col(), sAway: col(), sGlow: col(), sCloud: col(), sDisk: { value: new Vector3() }, sunAt: { value: new Vector3() }, sNight: { value: 0 }, sDiskSize: { value: 0.999 } };
}
export type SkyUniforms = ReturnType<typeof skyUniforms>;
export function setSky(u: SkyUniforms, c: SkyColors, night: boolean): void {
  u.sTop.value.set(c.top); u.sMid.value.set(c.mid); u.sHor.value.set(c.hor); u.sAway.value.set(c.away); u.sGlow.value.set(c.glow); u.sCloud.value.set(c.cloud);
  u.sDisk.value.set(...c.disk);
  u.sunAt.value.set(...c.at).normalize();
  u.sNight.value = night ? 1 : 0;
  u.sDiskSize.value = c.diskSize;
}
export function skyDome(kit: Kit, u: SkyUniforms): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, transparent: true, fog: false, uniforms: u,
    // 永遠畫在最遠的地方
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `${SKY}\nvarying vec3 vDir; void main(){ gl_FragColor = vec4(skyAt(normalize(vDir), 1.), 1.); }`,
  }));
  const dome = new Mesh(kit.keep(new SphereGeometry(60, 32, 20)), mat);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  kit.scene.add(dome);
  return dome;
}

// ── 水面：把第 1 層的東西（大鳥居、神社、山）從水面下倒著拍一次，畫的時候照波紋一格一格扭；淺的地方透明、岸邊有白沫 ──
export const MIRROR = 1;
export function water(kit: Kit, sky: SkyUniforms, near: BufferGeometry, box: readonly [number, number, number, number]) {
  const { keep, scene, mobile } = kit;
  const rt = keep(new WebGLRenderTarget(4, 4, { type: HalfFloatType }));
  const texM = new Matrix4();
  const mat = keep(new ShaderMaterial({
    transparent: true, fog: false,
    uniforms: { ...sky, uRef: { value: rt.texture }, uTex: { value: texM }, uY: { value: 0 }, deep: col(), shallow: col(), glint: col(), haze: { value: 0.002 } },
    vertexShader: 'attribute float aBed; uniform mat4 uTex; varying vec3 vW; varying vec4 vRef; varying float vBed; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vBed = aBed; vRef = uTex * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY}
      uniform sampler2D uRef; uniform float uY, haze; uniform vec3 deep, shallow, glint; varying vec3 vW; varying vec4 vRef; varying float vBed;
      void main(){
        float depth = uY - vBed;
        if (depth < 0.) discard;
        vec3 v = vW - cameraPosition; float d = length(v); vec3 dir = v / d;
        // 波紋一格一格的，遠的格子大一點才不會閃
        float lod = exp2(max(0., floor(log2(d / 9.))));
        vec2 cs = vec2(.34, .12) * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        float gust = .35 + .65 * smoothstep(.25, .8, vn(p * vec2(.06, .11) + uTime * .05));
        float still = smoothstep(0., .5, depth);
        vec2 n = vec2(sin(p.x * 1.3 + p.y * .8 + uTime * 1.1) + .7 * sin(p.x * 3.1 - p.y * 2.3 - uTime * 1.7), sin(p.y * 2.1 - uTime * .9 + p.x * .5) + .7 * sin(p.y * 5.3 + p.x * 1.4 + uTime * 1.9)) * gust * still;
        vec3 r = normalize(vec3(dir.x + n.x * .02, max(.004, -dir.y + n.y * .035), dir.z));
        vec2 uv = vRef.xy / vRef.w + vec2(n.x * .0035, n.y * .011);
        vec4 ref = texture2D(uRef, clamp(uv, .002, .998));
        vec3 mirror = ref.rgb + skyAt(r, 0.) * (1. - clamp(ref.a, 0., 1.));
        float fres = mix(.3, .93, pow(1. - clamp(-dir.y, 0., 1.), 2.6));
        vec3 body = mix(shallow, deep, smoothstep(.1, 2.6, depth));
        body *= .92 + .12 * step(.55, h21(p + floor(uTime * .5)));
        vec3 c = mix(body, mirror * .94, fres);
        // 太陽（月亮）的一條光：格子一閃一閃，遠的地方連成一片
        float line = max(0., dot(normalize(v.xz), normalize(sunAt.xz)));
        float road = pow(line, 90.) * .55 + pow(line, 900.);
        float tw = h21(p * 1.7 + floor(uTime * 2.4));
        c += glint * road * step(.72 - road * .3, tw) * (1. - ref.a * .85) * still;
        c += glint * .25 * pow(line, 10.) * step(.975, tw) * still;
        // 岸邊的白沫、退潮的水窪邊
        float foam = step(depth, .05 + .035 * sin(p.x * 1.1 + p.y * .9 + uTime * .8)) * step(.4, h21(p + 3.));
        c = mix(c, sHor * .55 + .3 * sCloud, foam * .5);
        c = mix(c, skyAt(vec3(dir.x, 0., dir.z), 0.), 1. - exp(-pow(d * haze, 2.)));
        gl_FragColor = vec4(c, mix(.62, .97, smoothstep(.02, 1.1, depth)));
      }`,
  }));
  const mesh = new Mesh(keep(near), mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  // 外面的大海：四塊，中間留給有海底深度的那塊
  const [x0, x1, z0, z1] = box;
  const F = 900;
  const far = [[-F, F, z1 - F, z1], [-F, x0, z1, z0], [x1, F, z1, z0], [-F, F, z0, z0 + 200]].map(([a, b, c, d]) => {
    const g = keep(new PlaneGeometry(b! - a!, d! - c!));
    g.rotateX(-Math.PI / 2);
    g.translate((a! + b!) / 2, 0, (c! + d!) / 2);
    g.setAttribute('aBed', new Float32BufferAttribute([-9, -9, -9, -9], 1));
    const m = new Mesh(g, mat);
    scene.add(m);
    return m;
  });

  // 倒影：跟 three 的 Reflector 一樣的算法，只拍第 1 層
  const cam = new PerspectiveCamera();
  cam.layers.set(MIRROR);
  const [C, N, view, target, rot, old] = [new Vector3(), new Vector3(0, 1, 0), new Vector3(), new Vector3(), new Matrix4(), new Color()];
  const [plane, clip, q, sz] = [new Plane(), new Vector4(), new Vector4(), new Vector2()];
  let lit = false;
  mesh.onBeforeRender = (renderer, sc, camera) => {
    const main = camera as PerspectiveCamera;
    const to = renderer.getRenderTarget();
    const Y = mat.uniforms.uY!.value as number;
    if (!lit) { lit = true; sc.traverse((x) => { if ((x as { isLight?: boolean }).isLight) x.layers.enable(MIRROR); }); }
    if (to) sz.set(to.width, to.height); else renderer.getDrawingBufferSize(sz);
    const k = mobile ? 0.4 : 0.5;
    rt.setSize(Math.max(4, Math.round(sz.x * k)), Math.max(4, Math.round(sz.y * k)));
    C.setFromMatrixPosition(main.matrixWorld);
    rot.extractRotation(main.matrixWorld);
    view.set(C.x, 2 * Y - C.y, C.z);
    target.set(0, 0, -1).applyMatrix4(rot).add(C);
    target.y = 2 * Y - target.y;
    cam.position.copy(view);
    cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N);
    cam.lookAt(target);
    cam.far = main.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(main.projectionMatrix);
    texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // 水面以下的不拍
    plane.setFromNormalAndCoplanarPoint(N, target.set(0, Y, 0)).applyMatrix4(cam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;
    renderer.getClearColor(old);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(sc, cam);
    renderer.setClearColor(old, alpha);
    renderer.setRenderTarget(to);
  };
  return {
    mat,
    setY(y: number) {
      mat.uniforms.uY!.value = y;
      for (const m of [mesh, ...far]) m.position.y = y;
    },
  };
}
// 一格一格的地面（沙灘、陸地、水面共用同一組格子，水邊才對得準）
export function grid([X0, X1, Z0, Z1]: readonly [number, number, number, number], step: number, height: (x: number, z: number) => number) {
  const nx = Math.round((X1 - X0) / step);
  const nz = Math.round((Z0 - Z1) / step);
  const pos: number[] = [];
  const idx: number[] = [];
  const hs: number[] = [];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const x = X0 + ((X1 - X0) * i) / nx;
    const z = Z0 + ((Z1 - Z0) * j) / nz;
    const y = height(x, z);
    pos.push(x, y, z);
    hs.push(y);
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const make = (flat: boolean) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(flat ? pos.map((v, i) => (i % 3 === 1 ? 0 : v)) : pos, 3));
    g.setIndex(idx);
    if (flat) g.setAttribute('aBed', new Float32BufferAttribute(hs, 1));
    else g.computeVertexNormals();
    return g;
  };
  return { ground: () => make(false), surface: () => make(true), pos };
}

// 山坡上的樹：遠的一團一團，近的有樹幹
export function forest(p: Plants, r: () => number, at: { x: number; z: number; i: number; k: number }): void {
  const { x, z, i, k } = at;
  const y = landAt(x, z, i);
  const maple = r() < 0.13;
  if (i < 40) limb(p.bark, new Vector3(x, y - 0.3, z), new Vector3(x + r() - 0.5, y + k * 1.1, z), 0.16, 0.1, '#8f7866');
  const tones = maple ? ['#ffffff', '#ffe9dc', '#ffd9c8'] : pick([['#ffffff', '#ecffdc', '#d8ecc8'], ['#b8d0b0', '#a4c09c', '#c8dcb8'], ['#e8f0c0', '#d8e4b0', '#f4f8d0']], r());
  blob(maple ? p.maple : p.green, { x, y: y + k * 1.35, z, rx: k, ry: k * 0.82, n: 15, size: k * 1.05, tones }, r, 0.55);
  if (i < 30) blob(maple ? p.maple : p.green, { x: x + (r() - 0.5) * k, y: y + k * 2, z: z + (r() - 0.5) * k, rx: k * 0.66, ry: k * 0.55, n: 11, size: k * 0.9, tones }, r, 0.5);
}
