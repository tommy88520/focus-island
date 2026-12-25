// 春日大社自己的東西：石燈籠（三種樣子）、吊著的銅燈籠、南門和迴廊、中門、紫藤架、茶屋、鹿仙貝攤子、大杉樹、若草山、遠處的大佛殿和五重塔。
import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Vector3, type Material, type Matrix4, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { BLACK, blob, limb, tuft, type Lamp, type Plants } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { mountain } from '../sea';
import { cutout, gravelTexture, paint, pick, tile } from '../textures';
import { COURT, GATE_S, LENGTH, STEPS, TEA_S, TORII_S, frameAt, groundAt, halfWidth, heightAt, nearest, onSand, teaYard, toWorld } from './naraPath';

type V3 = [number, number, number];
type UV = [number, number][];
export interface Spot { x: number; z: number; r: number }

const RED = '#d8492c';
const RED2 = '#c93f26';
const WHITE = '#f4eee0';
const GREEN = '#3f7f62';
const GOLD = '#e7b23c';
const STONE = ['#a6a397', '#9b988c', '#b0ada0', '#918f84'] as const;
const MOSS = ['#7c9150', '#6b8245', '#8b9d5c', '#5d7540'] as const;

// ── 貼圖 ──
// 公園的草皮：短短的、被鹿啃得很整齊，零星小花
export const lawnTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#8cab4c', 0, 0, 128, 128);
  for (let i = 0; i < 60; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#82a146', '#7b9a42'], ['#98b555', '#a0bc5c'], ['#8aa84a', '#93b052']], r());
    for (let k = 0; k < 70; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 16 + 128) % 128, Math.floor(y + (r() + r() - 1) * 13 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 900; i += 1) px(c, pick(['#728f3c', '#a7c264', '#7d9a44', '#b3ca70'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 1 + Math.floor(r() * 2));
  for (let i = 0; i < 26; i += 1) px(c, pick(['#fff6d8', '#f4dc72', '#ffffff'], r()), Math.floor(r() * 127), Math.floor(r() * 127), 1, 1);
}, 61));
// 森林的地面：青苔、杉樹的落葉和小枝
export const mossTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#5f7a3c', 0, 0, 128, 128);
  for (let i = 0; i < 84; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#6d8a42', '#7a984b'], ['#546c38', '#4b6133'], ['#6b6542', '#77704a'], ['#86a352', '#7a984b']], r());
    for (let k = 0; k < 62; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 12 + 128) % 128, Math.floor(y + (r() + r() - 1) * 10 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 260; i += 1) px(c, pick(['#8a6a44', '#74583a', '#9a7a4e', '#a08a58'], r()), Math.floor(r() * 126), Math.floor(r() * 126), r() < 0.5 ? 3 : 1, r() < 0.5 ? 1 : 2);
}, 62));
// 長青苔的石頭
export const oldStoneTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#dedcd2', 0, 0, 64, 64);
  for (let i = 0; i < 1000; i += 1) px(c, pick(['#cfccc0', '#eae8df', '#c3c0b4', '#d6d3c8', '#b8b5a8'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 13; i += 1) {
    const [x, y] = [r() * 64, r() * 64];
    for (let k = 0; k < 34; k += 1) px(c, pick(['#a3b176', '#b4c08b', '#8c9d60', '#c2caa0'], r()), Math.floor(x + (r() + r() - 1) * 8 + 64) % 64, Math.floor(y + (r() + r() - 1) * 7 + 64) % 64, 1 + Math.floor(r() * 2), 1);
  }
  for (let i = 0; i < 34; i += 1) px(c, pick(['#f6f4ea', '#a5a295'], r()), Math.floor(r() * 62), Math.floor(r() * 62), 2, 2);
}, 63));
// 杉樹皮：灰褐色直條，底下和背光面有青苔
export const cedarBark = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#b3a08e', 0, 0, 64, 64);
  for (let i = 0; i < 230; i += 1) px(c, pick(['#97836f', '#c4b2a0', '#a38f7c', '#867260', '#d0bfae'], r()), Math.floor(r() * 64), Math.floor(r() * 64) - 8, 1 + Math.floor(r() * 2), 8 + Math.floor(r() * 26));
  for (let i = 0; i < 60; i += 1) px(c, pick(['#97a272', '#a9b384'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 2 + Math.floor(r() * 3));
}, 64));
// 屋頂：檜皮一層一層
export const barkRoofTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#dcd6ce', 0, 0, 64, 64);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#cbc4ba', '#e8e3dc', '#bfb7ac', '#d4cdc3'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 2 + Math.floor(r() * 5));
  for (let y = 0; y < 64; y += 8) { px(c, '#a59c90', 0, y, 64, 1); px(c, '#efeae3', 0, y + 1, 64, 1); }
  for (let i = 0; i < 22; i += 1) { const [x, y] = [Math.floor(r() * 60), Math.floor(r() * 60)]; px(c, '#b9c295', x, y, 4, 2); px(c, '#a8b380', x + 1, y + 1, 2, 2); }
}, 65));
// 燈籠的紙窗：木格子後面透光
export const paperTexture = (): Texture => cutout(paint(16, 16, (c) => {
  px(c, '#ffdf9c', 0, 0, 16, 16);
  px(c, '#fff0c6', 2, 2, 12, 12);
  px(c, '#fffbe8', 5, 4, 6, 9);
  px(c, '#6b4526', 0, 0, 16, 1); px(c, '#6b4526', 0, 15, 16, 1); px(c, '#6b4526', 0, 0, 1, 16); px(c, '#6b4526', 15, 0, 1, 16);
  px(c, '#a87542', 5, 1, 1, 14); px(c, '#a87542', 10, 1, 1, 14); px(c, '#a87542', 1, 8, 14, 1);
}, 1));
const wisteriaTexture = (): Texture => cutout(paint(24, 64, (c, r) => {
  // 一串：上面胖、下面尖，越下面越淡
  for (let y = 0; y < 63; y += 1) {
    const w = 10.5 * (1 - (y / 63) ** 1.5) + 0.8;
    for (let k = 0; k < 5; k += 1) {
      if (r() < 0.12) continue;
      const x = 12 + (r() * 2 - 1) * w;
      px(c, pick(['#6a4ca8', '#8264c4', '#9c80d8', '#b8a0e8', '#d8c8f6'], r() * 0.55 + (y / 63) * 0.42), Math.floor(x), y, 2, 2);
    }
  }
}, 66));

const SERIF = '"Noto Serif TC", "Songti TC", serif';
// 直的 8 塊（32×96）、橫的（128×32）
const TALL: [string, string | null, string][] = [['鹿仙貝', '#2c4a78', '#fff6e2'], ['春日大社', null, '#3a3730'], ['葛餅', '#f4ead2', '#8a2a1c'], ['奉納', null, '#4c4a40'], ['鹿御籤', '#c23a26', '#fff6e2'], ['御茶', '#4a6a3a', '#fff6e2'], ['一之鳥居', null, '#3a3730'], ['參道', '#5a3a26', '#ffe6a8']];
const WIDE: [string, string, string][] = [['茶屋', '#2a3f66', '#fff6e2'], ['奈良公園', '#5a3a26', '#ffe6a8'], ['鹿仙貝', '#a8452c', '#fff0d0'], ['春日大社', '#241c18', '#f2cf72'], ['吉野葛餅', '#5a3a26', '#ffe6a8'], ['南門', '#241c18', '#f2cf72']];
export const signTexture = (): Texture => cutout(paint(256, 224, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  TALL.forEach(([text, bg, fg], i) => {
    const x = i * 32;
    if (bg) { px(c, bg, x, 0, 32, 96); px(c, fg, x, 0, 32, 3); }
    c.fillStyle = fg;
    const n = text.length;
    c.font = `900 ${n <= 2 ? 27 : n === 3 ? 25 : 21}px ${SERIF}`;
    [...text].forEach((ch, k) => c.fillText(ch, x + 16, 50 + (k - (n - 1) / 2) * (92 / Math.max(3, n))));
  });
  WIDE.forEach(([text, bg, fg], i) => {
    const [x, y] = [(i % 2) * 128, 100 + Math.floor(i / 2) * 36];
    px(c, fg, x, y, 128, 32);
    px(c, bg, x + 2, y + 2, 124, 28);
    c.fillStyle = fg;
    c.font = `900 24px ${SERIF}`;
    const n = text.length;
    [...text].forEach((ch, k) => c.fillText(ch, x + 64 + (k - (n - 1) / 2) * 29, y + 17));
  });
  const img = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 110 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 1));
export const tallUv = (i: number): UV => { const [u0, u1, v0, v1] = [i / 8, (i + 1) / 8, 1 - 96 / 224, 1]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
export const wideUv = (i: number): UV => { const [u, v] = [(i % 2) / 2, 1 - (100 + Math.floor(i / 2) * 36) / 224]; return [[u, v - 32 / 224], [u + 0.5, v - 32 / 224], [u + 0.5, v], [u, v]]; };

// ── 一起移動的一組網格 ──
export class Parts {
  wood = new Geo(1.2);
  stone = new Geo(0.62);
  roofs = new Geo(0.5);
  sign = new Geo();
  // 晚上透光的紙門、窗
  glow = new Geo();
  lamp = new Geo();
  private all = [this.wood, this.stone, this.roofs, this.sign, this.glow, this.lamp];
  at(x: number, y: number, z: number, ry = 0): this {
    for (const g of this.all) g.at(x, y, z, ry);
    return this;
  }
  // 站到路上 s、lat 的地方；turn 0 是面向起點
  on(s: number, lat: number, y = heightAt(s) - 0.1, turn = 0): this {
    const f = frameAt(s);
    const p = toWorld(s, lat);
    return this.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz) + turn);
  }
  use(m: Matrix4): void { for (const g of this.all) g.m.copy(m); }
  get m(): Matrix4 { return this.wood.m; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  panel(x: number, y: number, z: number, w: number, h: number, uv: UV): void {
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], uv, ['#ffffff'], [1]);
  }
}

// n 角柱（一面一面平的，石頭才有稜角）；顏色由下往上變
function prism(g: Geo, n: number, y0: number, y1: number, r0: number, r1: number, c0: string, c1: string, s0 = 1, s1 = 1, cap?: string): void {
  const p = (i: number, r: number, y: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  for (let i = 0; i < n; i += 1) {
    const u = (i * 0.31) % 1;
    const w = Math.max(r0, r1) * 1.1;
    const h = Math.max(0.05, Math.hypot(y1 - y0, r1 - r0));
    g.quad([p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1)], [[u, y0], [u + w, y0], [u + w, y0 + h], [u, y0 + h]], [c0, c0, c1, c1], [s0, s0, s1, s1]);
    if (cap) g.quad([p(i, r1, y1), p(i + 1, r1, y1), [0, y1, 0], [0, y1, 0]], [[u, 0], [u + r1, 0], [u, r1], [u, r1]], [cap], [1]);
  }
}
// n 面的紙窗
function panes(g: Geo, n: number, y0: number, y1: number, r: number, wide = 0.86): void {
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 1) / n) * Math.PI * 2;
    const d = r * Math.cos(Math.PI / n);
    const w = r * Math.sin(Math.PI / n) * wide;
    const p = (s: number, y: number): V3 => [Math.sin(a) * d + Math.cos(a) * w * s, y, Math.cos(a) * d - Math.sin(a) * w * s];
    g.quad([p(-1, y0), p(1, y0), p(1, y1), p(-1, y1)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  }
}

// ── 石燈籠：高約 2 公尺，火袋都在 1.2～1.45，發光的石頭才對得上 ──
export const FIRE_Y = 1.32;
function lanternShape(kind: number): { stone: Geo; window: Geo } {
  const g = new Geo(0.9);
  const w = new Geo();
  const [st, dk, mo, md] = ['#b4b1a4', '#8d8b7f', '#82964f', '#5f763c'];
  if (kind === 0) {
    // 六角的春日型：細長的柱子、屋頂的角往上捲
    prism(g, 6, -0.3, 0.14, 0.42, 0.4, dk, st, 0.5, 0.85, mo);
    prism(g, 6, 0.14, 0.25, 0.3, 0.19, mo, st);
    g.cyl(0, 0.25, 0, 0.125, 0.115, 0.74, 9, st, 0.8);
    prism(g, 9, 0.58, 0.66, 0.15, 0.15, st, st, 0.85, 1, st);
    prism(g, 6, 0.98, 1.1, 0.15, 0.35, dk, st, 0.7, 0.9);
    prism(g, 6, 1.1, 1.17, 0.37, 0.37, st, st, 0.95, 1, mo);
    for (let i = 0; i < 6; i += 1) { const a = ((i + 0.5) / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.21, 1.31, Math.cos(a) * 0.21, 0.06, 0.3, 0.06, { color: st, ao: 0.85, noBottom: true }); }
    panes(w, 6, 1.18, 1.46, 0.2);
    prism(g, 6, 1.45, 1.49, 0.2, 0.5, dk, dk, 0.7, 0.8);
    prism(g, 6, 1.49, 1.55, 0.52, 0.52, st, mo);
    prism(g, 6, 1.55, 1.65, 0.52, 0.3, mo, md);
    prism(g, 6, 1.65, 1.78, 0.3, 0.09, md, st);
    for (let i = 0; i < 6; i += 1) { const a = ((i + 0.5) / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.51, 1.6, Math.cos(a) * 0.51, 0.08, 0.12, 0.08, { color: mo, noBottom: true }); }
  } else if (kind === 1) {
    // 四角的：方柱子刻著奉納
    prism(g, 4, -0.3, 0.16, 0.56, 0.54, dk, st, 0.5, 0.85, mo);
    prism(g, 4, 0.16, 0.26, 0.38, 0.27, mo, st);
    prism(g, 4, 0.26, 1.0, 0.24, 0.2, st, st, 0.75, 1);
    prism(g, 4, 1.0, 1.11, 0.22, 0.46, dk, st, 0.7, 0.9);
    prism(g, 4, 1.11, 1.18, 0.48, 0.48, st, st, 0.95, 1, mo);
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * 0.18, 1.32, z * 0.18, 0.075, 0.29, 0.075, { color: st, ao: 0.85, noBottom: true });
    panes(w, 4, 1.18, 1.46, 0.25, 0.8);
    prism(g, 4, 1.45, 1.49, 0.26, 0.64, dk, dk, 0.7, 0.8);
    prism(g, 4, 1.49, 1.57, 0.66, 0.65, st, mo);
    prism(g, 4, 1.57, 1.68, 0.65, 0.34, mo, md);
    prism(g, 4, 1.68, 1.8, 0.34, 0.1, md, st);
  } else {
    // 圓屋頂的：像一朵香菇，青苔最厚
    prism(g, 8, -0.3, 0.12, 0.46, 0.42, dk, mo, 0.5, 0.85, mo);
    g.cyl(0, 0.12, 0, 0.19, 0.16, 0.88, 9, '#a5a693', 0.75);
    prism(g, 9, 0.3, 0.37, 0.2, 0.2, st, st, 0.9, 1, mo);
    prism(g, 9, 0.82, 0.89, 0.19, 0.19, st, st, 0.9, 1, mo);
    prism(g, 8, 0.98, 1.1, 0.18, 0.38, dk, st, 0.7, 0.9);
    prism(g, 8, 1.1, 1.17, 0.39, 0.39, st, st, 0.95, 1, mo);
    for (let i = 0; i < 4; i += 1) { const a = ((i + 0.5) / 4) * Math.PI * 2; g.box(Math.sin(a) * 0.23, 1.31, Math.cos(a) * 0.23, 0.1, 0.3, 0.1, { color: st, ao: 0.85, noBottom: true }); }
    panes(w, 8, 1.18, 1.46, 0.225);
    prism(g, 10, 1.45, 1.48, 0.25, 0.55, dk, dk, 0.7, 0.8);
    prism(g, 10, 1.48, 1.56, 0.57, 0.55, mo, mo);
    prism(g, 10, 1.56, 1.68, 0.55, 0.38, mo, md);
    prism(g, 10, 1.68, 1.78, 0.38, 0.12, md, mo);
  }
  // 頂上的寶珠
  prism(g, 6, 1.76, 1.82, 0.13, 0.13, st, mo, 0.8, 1, mo);
  prism(g, 6, 1.82, 1.9, 0.075, 0.115, st, st, 0.8);
  prism(g, 6, 1.9, 2.03, 0.115, 0.012, st, mo);
  return { stone: g, window: w };
}
export interface StoneLantern { x: number; y: number; z: number; ry: number; k: number; kind: number; tone: string }
export const LANTERN_KINDS = 3;

// 排石燈籠：參道兩旁前後三排、石階兩旁兩排、鳥居前後和南門前各幾座。avoid 是大樹
export function layLanterns(avoid: readonly Spot[], lampsAt: Lamp[]): StoneLantern[] {
  const r = seeded(3000);
  const out: StoneLantern[] = [];
  const put = (s: number, lat: number, k: number, kind = Math.floor(r() * 2.7), light = 0) => {
    const q = toWorld(s, lat);
    if (avoid.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r + 0.4)) return;
    const f = frameAt(s);
    const ry = Math.atan2(-f.tx, -f.tz) + (lat < 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.12;
    const y = groundAt(q.x, q.z);
    out.push({ ...q, y, ry, k, kind, tone: pick(['#ffffff', '#f0f4e4', '#e4e2da', '#dfe8cc', '#d2d6c4'], r()) });
    if (light) { const p = toWorld(s, lat - Math.sign(lat) * 0.55); lampsAt.push({ x: p.x, y: y + 1.45 * k, z: p.z, r: light }); }
  };
  const tea = (s: number) => s > 41.6 && s < 55.6;
  for (const side of [-1, 1]) {
    let i = 0;
    for (let s = 19.4 + (side > 0 ? 0.6 : 0); s < 66.4; s += 1.18) {
      i += 1;
      if (side > 0 && tea(s)) continue;
      put(s, side * (halfWidth(s) + 0.62 + r() * 0.12), 0.88 + r() * 0.22, undefined, i % 4 === (side > 0 ? 1 : 3) ? 2 : 0);
    }
    for (let s = 20; s < 66; s += 1.32) if (!(side > 0 && tea(s))) put(s + r() * 0.3, side * (halfWidth(s) + 1.85 + r() * 0.3), 1.06 + r() * 0.24);
    for (let s = 21; s < 66; s += 1.75) if (!(side > 0 && tea(s)) && r() < 0.86) put(s + r() * 0.5, side * (halfWidth(s) + 3.25 + r() * 0.7), 1.2 + r() * 0.3);
    // 石階兩旁
    i = 0;
    for (let s = 67.2; s < 80.6; s += 1.24) { i += 1; put(s, side * (halfWidth(s) + 0.85), 0.95 + r() * 0.2, undefined, i % 3 === (side > 0 ? 0 : 2) ? 2 : 0); }
    for (let s = 68; s < 80; s += 1.5) put(s, side * (halfWidth(s) + 2.15 + r() * 0.3), 1.12 + r() * 0.25);
    // 鳥居前面：大的
    put(12.4, side * 3.5, 1.3, 1, 1.7);
    put(15, side * 3.75, 1.45, 0, 1.7);
    put(18.2, side * 3.4, 1.2, 1, 1.5);
    // 南門前，橫的一排
    for (let k = 0; k < 6; k += 1) put(82.2, side * (6.4 + k * 1.3), 1.1 + r() * 0.2, undefined, k === 0 ? 1.8 : 0);
    for (let k = 0; k < 5; k += 1) put(80.9, side * (7 + k * 1.35), 1.25 + r() * 0.2);
  }
  return out;
}

// 把石燈籠放進場景：一種樣子一個 InstancedMesh；晚上火袋附近的石頭被照得暖暖的
export function lanternMeshes(kit: Kit, list: readonly StoneLantern[], sign: Texture): { setNight: (v: boolean) => void; triangles: number } {
  const { scene, keep, lambert, thin, time } = kit;
  const glow = { value: 0 };
  const near = (sh: { fragmentShader: string }) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float dn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy / 2.0), vec2(0.06711056, 0.00583715)))); if (dn > smoothstep(0.5, 1.3, vHoleZ)) discard; }`);
  };
  const stone = thin(lambert(oldStoneTexture()), 'lantern', (sh) => {
    near(sh);
    sh.uniforms.uGlow = glow;
    sh.vertexShader = `varying float vFire;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n vFire = exp(-pow((position.y - ${FIRE_Y.toFixed(2)}) / 0.2, 2.0)) * smoothstep(0.75, 0.2, length(position.xz)) + 0.1 * step(position.y, 1.1);`);
    sh.fragmentShader = `uniform float uGlow;\nvarying float vFire;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.46, 0.15) * vFire * uGlow;');
  });
  const paper = thin(keep(new MeshBasicMaterial({ map: keep(paperTexture()) })), 'paper', (sh) => {
    near(sh);
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\nvarying float vFlick;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float fp = instanceMatrix[3].x * 3.7 + instanceMatrix[3].z * 5.3;
      vFlick = 0.9 + 0.07 * sin(uTime * 5.3 + fp) + 0.05 * sin(uTime * 11.0 + fp * 2.0);
      #else
      vFlick = 1.0;
      #endif`);
    sh.fragmentShader = `varying float vFlick;\n${sh.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vFlick;');
  });
  const carved = thin(keep(new MeshLambertMaterial({ map: sign, alphaTest: 0.5 })), 'carved', near);
  const dummy = new Object3D();
  const tone = new Color();
  const r = seeded(88);
  let triangles = 0;
  const inst = (g: BufferGeometry, m: Material, at: readonly StoneLantern[], cast: boolean, paint2: boolean) => {
    const mesh = new InstancedMesh(keep(g), m, at.length);
    at.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z);
      dummy.rotation.set((r() - 0.5) * 0.05, l.ry, (r() - 0.5) * 0.05);
      dummy.scale.setScalar(l.k);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, paint2 ? tone.set(l.tone) : tone.setScalar(0.82 + ((i * 7) % 10) * 0.03));
    });
    mesh.castShadow = cast;
    mesh.receiveShadow = cast;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    keep(mesh);
    triangles += ((g.index?.count ?? 0) / 3) * at.length;
  };
  // 近的一段一段分開，看不到的就不用畫
  for (let kind = 0; kind < LANTERN_KINDS; kind += 1) {
    const shape = lanternShape(kind);
    const [sg, wg] = [shape.stone.build(), shape.window.build()];
    const mine = list.filter((l) => l.kind === kind);
    inst(sg, stone, mine, true, true);
    inst(wg, paper, mine, false, false);
    if (kind === 1) {
      const t = new Geo();
      t.quad([[-0.115, 0.32, 0.173], [0.115, 0.32, 0.173], [0.115, 0.96, 0.15], [-0.115, 0.96, 0.15]], tallUv(3), ['#ffffff'], [1]);
      inst(t.build(), carved, mine, false, false);
    }
  }
  return {
    triangles,
    setNight(v) {
      glow.value = v ? 1.5 : 0;
      if (v) paper.color.setRGB(3.3, 1.85, 0.78); else paper.color.set('#d9cfb4');
    },
  };
}

// ── 吊著的銅燈籠 ──
export interface Hanging { x: number; y: number; z: number; ry: number; k: number; tone: string }
export function hangingMeshes(kit: Kit, list: readonly Hanging[]): { setNight: (v: boolean) => void } {
  const { scene, keep, time } = kit;
  const g = new Geo(1);
  const w = new Geo();
  g.box(0, -0.09, 0, 0.014, 0.18, 0.014, { color: '#6a6458' });
  prism(g, 6, -0.24, -0.17, 0.1, 0.02, '#ffffff', '#e8e8e8', 0.95, 1);
  prism(g, 6, -0.31, -0.24, 0.215, 0.1, '#e4e4e4', '#ffffff', 0.85, 1);
  prism(g, 6, -0.33, -0.31, 0.13, 0.215, '#b8b8b8', '#c8c8c8', 0.6, 0.7);
  for (let i = 0; i < 6; i += 1) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    g.box(Math.sin(a) * 0.137, -0.455, Math.cos(a) * 0.137, 0.024, 0.25, 0.024, { color: '#f0f0f0' });
    g.box(Math.sin(a) * 0.214, -0.285, Math.cos(a) * 0.214, 0.03, 0.05, 0.03, { color: '#ffffff' });
    const b = (i / 6) * Math.PI * 2;
    g.box(Math.sin(b) * 0.12, -0.55, Math.cos(b) * 0.12, 0.13, 0.05, 0.13, { color: '#d8d8d8' });
  }
  prism(g, 6, -0.62, -0.58, 0.13, 0.19, '#cfcfcf', '#ffffff', 0.7, 1, '#dddddd');
  panes(w, 6, -0.57, -0.34, 0.135, 0.9);
  const swing = (sh: { uniforms: Record<string, { value: unknown }>; vertexShader: string }) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      transformed.x += sin(uTime * 1.5 + instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.7) * 0.055 * -position.y;
      #endif`);
  };
  const metal = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#ff9a3c'), emissiveIntensity: 0 }));
  metal.onBeforeCompile = swing;
  metal.customProgramCacheKey = () => 'nara-bronze';
  const paper = keep(new MeshBasicMaterial({ map: keep(paperTexture()) }));
  paper.onBeforeCompile = swing;
  paper.customProgramCacheKey = () => 'nara-bronze-paper';
  const dummy = new Object3D();
  const tone = new Color();
  for (const [geo, m] of [[g.build(), metal], [w.build(), paper]] as const) {
    const mesh = new InstancedMesh(keep(geo), m, list.length);
    list.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z);
      dummy.rotation.set(0, l.ry, 0);
      dummy.scale.setScalar(l.k);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, m === metal ? tone.set(l.tone) : tone.setScalar(1));
    });
    mesh.computeBoundingSphere();
    scene.add(mesh);
    keep(mesh);
  }
  return { setNight(v) { metal.emissiveIntensity = v ? 0.1 : 0; if (v) paper.color.setRGB(2.9, 1.6, 0.66); else paper.color.set('#e2d6b8'); } };
}

// ── 屋頂：屋簷微微往上翹。gable 是兩端的山牆離屋簷多遠（0＝沒有四面的屋簷，兩邊直直切掉）──
interface RoofOpts { w: number; d: number; y: number; rise: number; gable?: number; lift?: number; tones: readonly string[]; under?: string; wall?: string; verge?: string; z?: number; x?: number; ridge?: string }
export function roof(t: Parts, o: RoofOpts): void {
  const { w, d, y, rise, tones, gable = 0, lift = 0.25, under = '#b8472c', wall = WHITE, z: oz = 0, x: ox = 0, ridge = '#4a4038', verge = RED } = o;
  const [hw, hd] = [w / 2, d / 2];
  const bg = gable / hd;
  const prof = (k: number) => rise * (0.6 * k + 0.4 * k * k);
  const X = (k: number) => (k < bg ? hw - hd * k : hw - gable);
  const T = 0.16;
  const up = (e: number, k: number) => lift * Math.abs(e) ** 4 * Math.max(0, 1 - k) ** 2;
  const K = 8;
  const U = 14;
  const stops = [...new Set([...Array.from({ length: K + 1 }, (_, i) => i / K), ...(bg > 0 && bg < 1 ? [bg] : [])])].sort((a, b) => a - b);
  const face = (p: [V3, V3, V3, V3], uv: UV, i: number, edge: boolean) => {
    t.roofs.quad(p, uv, [pick(tones, ((i * 7919) % 101) / 101)], [0.93, 0.93, 1.04, 1.04]);
    const low = p.map(([a, b, c]): V3 => [a, b - T, c]) as [V3, V3, V3, V3];
    t.wood.quad([low[1], low[0], low[3], low[2]], uv, [under], [0.72]);
    if (edge) t.wood.quad([low[0], low[1], p[1], p[0]], uv, ['#8a6248'], [1]);
  };
  for (let i = 0; i + 1 < stops.length; i += 1) {
    const [a, b] = [stops[i]!, stops[i + 1]!];
    for (const s of [1, -1]) for (let j = 0; j < U; j += 1) {
      const [u0, u1] = [((j / U) * 2 - 1) * s, (((j + 1) / U) * 2 - 1) * s];
      const p = (u: number, k: number): V3 => [ox + u * X(k), y + prof(k) + up(u, k), oz + s * hd * (1 - k)];
      face([p(u0, a), p(u1, a), p(u1, b), p(u0, b)], [[u0 * X(a) * 0.5, a * hd * 0.6], [u1 * X(a) * 0.5, a * hd * 0.6], [u1 * X(b) * 0.5, b * hd * 0.6], [u0 * X(b) * 0.5, b * hd * 0.6]], i * 31 + j, i === 0);
    }
    if (b <= bg + 1e-6) for (const s of [1, -1]) for (let j = 0; j < 10; j += 1) {
      const [v0, v1] = [-((j / 10) * 2 - 1) * s, -(((j + 1) / 10) * 2 - 1) * s];
      const p = (v: number, k: number): V3 => [ox + s * (hw - hd * k), y + prof(k) + up(v, k), oz + v * hd * (1 - k)];
      face([p(v0, a), p(v1, a), p(v1, b), p(v0, b)], [[v0 * hd * 0.5, a * hd * 0.6], [v1 * hd * 0.5, a * hd * 0.6], [v1 * hd * 0.5, b * hd * 0.6], [v0 * hd * 0.5, b * hd * 0.6]], i * 17 + j, i === 0);
    }
    if (b > bg + 1e-6) for (const s of [1, -1]) {
      // 山牆和旁邊的板子
      const x = ox + s * (X(1) - 0.32);
      const e = ox + s * X(1);
      const [za, zb, ya, yb] = [hd * (1 - a), hd * (1 - b), y + prof(a), y + prof(b)];
      const q: [V3, V3, V3, V3] = s > 0 ? [[x, ya - T, oz + za], [x, ya - T, oz - za], [x, yb - T, oz - zb], [x, yb - T, oz + zb]] : [[x, ya - T, oz - za], [x, ya - T, oz + za], [x, yb - T, oz + zb], [x, yb - T, oz - zb]];
      t.wood.quad(q, [[0, 0], [za, 0], [zb, 0.3], [0, 0.3]], [wall], [0.85]);
      t.wood.quad([q[1], q[0], q[3], q[2]], [[0, 0], [za, 0], [zb, 0.3], [0, 0.3]], [under], [0.6]);
      const lf = up(1, a);
      const lg = up(1, b);
      for (const f of [1, -1]) {
        const h = 0.26;
        const m: [V3, V3, V3, V3] = [[e, ya + lf - h, oz + f * za], [e, yb + lg - h, oz + f * zb], [e, yb + lg + 0.03, oz + f * zb], [e, ya + lf + 0.03, oz + f * za]];
        t.wood.quad(s * f > 0 ? m : [m[1], m[0], m[3], m[2]], [[0, 0], [0, 1], [0.2, 1], [0.2, 0]], [verge], [1]);
      }
    }
  }
  // 山牆縮在裡面，下面補一片才不會看到天空
  if (bg > 0 && bg < 1) for (const s of [1, -1]) t.wood.box(ox + s * (X(1) - 0.17), y + prof(bg) - T, oz, 0.4, 0.05, 2 * hd * (1 - bg), { color: under });
  const L = 2 * X(1);
  t.roofs.box(ox, y + rise + 0.08, oz, L + 0.12, 0.26, 0.34, { color: ridge });
  t.roofs.box(ox, y + rise + 0.23, oz, L + 0.2, 0.07, 0.46, { color: ridge });
  for (const s of [-1, 1]) { t.wood.box(ox + s * (L / 2 + 0.08), y + rise + 0.14, oz, 0.1, 0.42, 0.4, { color: '#3c342c' }); t.wood.box(ox + s * (L / 2 + 0.14), y + rise + 0.16, oz, 0.04, 0.16, 0.16, { color: GOLD }); }
}
// 屋簷下一根一根的椽子，頭是黃色的
function rafters(t: Parts, w: number, d: number, y: number, step = 0.4): void {
  const n = Math.round(w / step);
  for (let i = 0; i <= n; i += 1) for (const s of [-1, 1]) {
    const x = -w / 2 + (i / n) * w;
    t.wood.box(x, y, s * (d / 2 - 0.5), 0.09, 0.1, 0.95, { color: RED2 });
    t.wood.box(x, y, s * (d / 2 - 0.02), 0.092, 0.102, 0.02, { color: '#f0c860' });
  }
}
// 白牆上的綠格子窗（連子窗），兩面都看得到
function lattice(t: Parts, x: number, y: number, z: number, w: number, h: number): void {
  t.glow.box(x, y, z, w, h, 0.07, { color: '#c9b27e' });
  const n = Math.round(w / 0.13);
  for (let i = 0; i < n; i += 1) t.wood.box(x - w / 2 + ((i + 0.5) / n) * w, y, z, 0.066, h, 0.15, { color: GREEN, noBottom: true });
  for (const s of [-1, 1]) { t.wood.box(x, y + s * (h / 2 + 0.05), z, w + 0.2, 0.1, 0.2, { color: RED, along: true }); t.wood.box(x + s * (w / 2 + 0.05), y, z, 0.1, h, 0.2, { color: RED }); }
}
const BRONZE = ['#c99a48', '#d6ac58', '#7d9a84', '#8aa68c', '#b08a4c', '#a07c44'];
const ROOF_TONES = ['#7d6a56', '#76634f', '#83705b', '#6f5d4a'] as const;

function hang(t: Parts, list: Hanging[], ry: number, x: number, y: number, z: number, i: number, k = 1): void {
  const v = t.world(x, y, z);
  list.push({ x: v.x, y: v.y, z: v.z, ry, k, tone: BRONZE[(i * 5 + Math.floor(Math.abs(x) * 3)) % BRONZE.length]! });
}

// ── 迴廊：中間一道牆、兩邊紅柱子、屋簷下一整排銅燈籠。沿著 x 蓋，長 L ──
function corridor(t: Parts, L: number, ry: number, list: Hanging[], lampsAt: Lamp[]): void {
  const n = Math.round(L / 1.95);
  const step = L / n;
  t.stone.box(0, -0.1, 0, L + 0.3, 0.56, 4, { color: '#a9a598', ao: 0.6, top: '#b8b4a6' });
  t.wood.box(0, 1.5, 0, L, 2.7, 0.08, { color: WHITE, ao: 0.82 });
  for (const y of [0.32, 0.95, 2.2, 2.78]) t.wood.box(0, y, 0, L, 0.12, 0.16, { color: RED, along: true });
  for (let i = 0; i <= n; i += 1) {
    const x = -L / 2 + i * step;
    t.wood.cyl(x, 0.15, 0, 0.115, 0.115, 2.75, 8, RED, 0.8);
    for (const z of [-1.5, 1.5]) {
      t.wood.cyl(x, 0.15, z, 0.115, 0.11, 2.62, 9, RED, 0.72);
      t.wood.cyl(x, 0.12, z, 0.17, 0.15, 0.09, 8, '#d8d2c2', 1, '#d8d2c2');
      t.wood.box(x, 2.68, z, 0.3, 0.13, 0.3, { color: RED2 });
      t.wood.box(x, 2.5, z / 2, 0.1, 0.14, 1.5, { color: RED });
    }
    if (i < n) lattice(t, x + step / 2, 1.58, 0, step - 0.62, 1.02);
  }
  for (const z of [-1.5, 1.5]) {
    t.wood.box(0, 2.8, z, L + 0.3, 0.14, 0.16, { color: RED, along: true });
    t.wood.box(0, 2.34, z, L, 0.1, 0.09, { color: RED, along: true });
    t.wood.box(0, 0.66, z, L, 0.07, 0.07, { color: RED2, along: true });
    t.wood.box(0, 0.42, z, L, 0.055, 0.055, { color: RED2, along: true });
  }
  const m = Math.round(L / 0.86);
  for (let i = 0; i < m; i += 1) {
    const x = -L / 2 + ((i + 0.5) / m) * L;
    for (const s of [-1, 1]) {
      hang(t, list, ry, x, 2.72, s * 2.02, i + (s > 0 ? 0 : 3));
      if (i % 2) hang(t, list, ry, x + 0.2, 2.62, s * 0.82, i + 2, 0.92);
    }
  }
  for (const u of [-0.32, 0, 0.32]) for (const s of [-1, 1]) { const v = t.world(u * L, 2.0, s * 2.45); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.6 }); }
  rafters(t, L, 5.2, 2.93, 0.36);
  roof(t, { w: L + 0.5, d: 5.3, y: 3.02, rise: 1.35, lift: 0, tones: ROOF_TONES });
}

// ── 南門：兩層的朱紅樓門，中間走過去；左右接迴廊 ──
export function southGate(t: Parts, list: Hanging[], lampsAt: Lamp[]): void {
  t.on(GATE_S, 0);
  const base = t.m.clone();
  const ry = Math.atan2(-frameAt(GATE_S).tx, -frameAt(GATE_S).tz);
  const PX = [-4.2, -1.98, 1.98, 4.2];
  const H = 3.95;
  for (const x of PX) for (const z of [-1.75, 0, 1.75]) {
    t.stone.cyl(x, -0.06, z, 0.3, 0.26, 0.2, 10, '#b8b4a6', 0.7, '#c8c4b6');
    t.wood.cyl(x, 0.1, z, 0.185, 0.175, H, 12, RED, 0.72);
    t.wood.cyl(x, 0.12, z, 0.195, 0.195, 0.24, 12, '#3a322c');
    t.wood.box(x, H + 0.02, z, 0.5, 0.18, 0.5, { color: RED2 });
    t.wood.box(x, H + 0.2, z, 0.9, 0.16, 0.2, { color: RED });
    for (const s of [-1, 1]) t.wood.box(x + s * 0.46, H + 0.2, z, 0.02, 0.17, 0.21, { color: '#f0c860' });
  }
  for (const s of [-1, 1]) {
    // 兩邊的房間：石台、白牆、綠格子
    t.stone.box(s * 3.1, 0.05, 0, 2.3, 0.5, 3.6, { color: '#a9a598', ao: 0.6 });
    t.wood.box(s * 3.1, 2.1, 0, 2.1, 3.7, 0.08, { color: WHITE, ao: 0.82 });
    lattice(t, s * 3.1, 2.2, 0, 1.5, 1.5);
    for (const z of [-1.75, 1.75]) {
      for (const y of [0.62, 0.9]) t.wood.box(s * 3.1, y, z, 2.2, 0.08, 0.08, { color: RED2, along: true });
      t.wood.box(s * 3.1, 3.18, z, 2.2, 0.2, 0.16, { color: RED, along: true });
    }
    for (const z of [-0.88, 0.88]) for (const y of [0.62, 0.9, 3.18]) t.wood.box(s * 1.98, y, z, 0.09, 0.12, 1.7, { color: RED2 });
  }
  for (const z of [-1.75, 0, 1.75]) {
    t.wood.box(0, H - 0.36, z, 8.9, 0.26, 0.2, { color: RED, along: true });
    for (const s of [-1, 1]) t.wood.box(s * 4.46, H - 0.36, z, 0.03, 0.28, 0.22, { color: GOLD });
  }
  // 門楣上的匾
  t.wood.box(0, 3.42, 1.86, 2.1, 0.62, 0.1, { color: '#3a2a1e' });
  t.panel(0, 3.42, 1.93, 1.96, 0.49, wideUv(3));
  t.wood.box(0, 3.42, -1.86, 2.1, 0.62, 0.1, { color: '#3a2a1e' });
  // 天花板、二樓的走廊和欄杆
  t.wood.box(0, H + 0.36, 0, 9.4, 0.16, 5, { color: '#c77a4c', along: true, ao: 0.8 });
  rafters(t, 9.4, 5.4, H + 0.24, 0.42);
  t.wood.box(0, H + 0.5, 0, 9.9, 0.13, 5.5, { color: RED2, along: true });
  const F = H + 0.56;
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const k = Math.round(len / 0.8);
    const along = x0 !== x1;
    for (const [y, h] of [[0.2, 0.06], [0.42, 0.06], [0.66, 0.09]] as const) t.wood.box((x0 + x1) / 2, F + y, (z0 + z1) / 2, along ? len + 0.3 : h, h, along ? h : len + 0.3, { color: RED, along });
    for (let i = 0; i <= k; i += 1) t.wood.box(x0 + ((x1 - x0) * i) / k, F + 0.34, z0 + ((z1 - z0) * i) / k, 0.08, 0.68, 0.08, { color: RED2 });
    for (const [x, z] of [[x0, z0], [x1, z1]] as const) { t.wood.cyl(x, F, z, 0.07, 0.07, 0.84, 8, RED); t.wood.cyl(x, F + 0.84, z, 0.09, 0.02, 0.16, 8, GOLD); }
  };
  rail(-4.8, 2.6, 4.8, 2.6);
  rail(-4.8, -2.6, 4.8, -2.6);
  rail(-4.8, -2.6, -4.8, 2.6);
  rail(4.8, -2.6, 4.8, 2.6);
  // 二樓：白牆、紅柱、綠窗、中間的門
  t.wood.box(0, F + 0.95, 0, 7.6, 1.9, 3.1, { color: WHITE, ao: 0.8, noBottom: true });
  for (const x of [-3.8, -1.5, 1.5, 3.8]) for (const z of [-1.55, 1.55]) { t.wood.cyl(x, F, z, 0.13, 0.13, 1.95, 10, RED, 0.85); t.wood.box(x, F + 1.98, z, 0.42, 0.16, 0.42, { color: RED2 }); t.wood.box(x, F + 2.14, z, 0.2, 0.15, 1.1, { color: RED }); }
  for (const z of [-1.58, 1.58]) {
    for (const y of [0.1, 0.5, 1.6, 1.86]) t.wood.box(0, F + y, z, 7.8, 0.12, 0.12, { color: RED, along: true });
    for (const s of [-1, 1]) lattice(t, s * 2.65, F + 1.05, z, 1.5, 0.76);
    t.wood.box(0, F + 1.0, z, 2.5, 1.5, 0.1, { color: '#a8361f' });
    for (const s of [-1, 1]) { t.wood.box(s * 0.62, F + 1.0, z + Math.sign(z) * 0.05, 1.1, 1.4, 0.06, { color: RED }); for (const y of [0.5, 1, 1.5]) t.wood.box(s * 0.62, F + y, z + Math.sign(z) * 0.09, 1.1, 0.05, 0.02, { color: GOLD }); }
  }
  rafters(t, 10.2, 6.6, F + 2.28, 0.34);
  roof(t, { w: 11.2, d: 7.4, y: F + 2.36, rise: 2.5, gable: 1.9, lift: 0.42, tones: ROOF_TONES });
  // 門裡外吊著的燈籠
  for (let i = 0; i < 9; i += 1) for (const z of [-2.35, 2.35]) hang(t, list, ry, -4 + i, H + 0.2, z, i, 1.15);
  for (let i = 0; i < 4; i += 1) for (const s of [-1, 1]) hang(t, list, ry, s * 1.5, 3.72, -1.3 + i * 0.87, i, 1);
  for (const z of [-2.6, 0, 2.6]) { const v = t.world(0, 2.7, z); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.9 }); }
  // 左右的迴廊
  const L = 13.4;
  for (const s of [-1, 1]) {
    t.use(base);
    const p = t.world(s * (4.75 + L / 2), 0, 0);
    t.at(p.x, p.y, p.z, ry);
    corridor(t, L, ry, list, lampsAt);
  }
}

// ── 院子：左右的迴廊、最裡面的中門、紫藤架、大杉樹 ──
export function court(t: Parts, plants: Plants, list: Hanging[], lampsAt: Lamp[], solid: Spot[], r: () => number): Geo {
  const f = frameAt(100);
  const ry = Math.atan2(-f.tx, -f.tz);
  const L = COURT.to - COURT.from + 1.6;
  for (const s of [-1, 1]) {
    t.on(COURT.from + L / 2, s * 8.35, undefined, Math.PI / 2);
    corridor(t, L, ry + Math.PI / 2, list, lampsAt);
  }
  // 中門：比院子高幾階，後面是白牆和本殿的屋頂
  t.on(COURT.to + 2.6, 0);
  const base = t.m.clone();
  t.stone.box(0, 0.2, -0.4, 22, 1.0, 5.4, { color: '#a9a598', ao: 0.55, top: '#bab6a8' });
  for (let i = 0; i < 4; i += 1) t.stone.box(0, i * 0.17 - 0.12, 3.5 - i * 0.34, 5.4, 0.36, 0.4, { color: '#b8b4a6', ao: 0.7, noBottom: true });
  const Y = 0.7;
  for (const x of [-3.2, -1.3, 1.3, 3.2]) for (const z of [-1.5, 1.6]) {
    t.wood.cyl(x, Y, z, 0.16, 0.15, 3.1, 12, RED, 0.75);
    t.wood.cyl(x, Y + 0.02, z, 0.175, 0.175, 0.2, 12, '#3a322c');
    t.wood.box(x, Y + 3.12, z, 0.44, 0.16, 0.44, { color: RED2 });
  }
  t.wood.box(0, Y + 1.55, -1.5, 6.4, 3.1, 0.08, { color: WHITE, ao: 0.8 });
  for (const s of [-1, 1]) lattice(t, s * 2.25, Y + 1.7, -1.5, 1.4, 1.4);
  // 中間的門：御簾（黃綠色的竹簾）和金色的飾金
  t.glow.box(0, Y + 1.35, -1.44, 2.3, 2.6, 0.06, { color: '#e0c884' });
  for (let i = 0; i < 17; i += 1) t.wood.box(0, Y + 1.25 + i * 0.09, -1.39, 2.3, 0.028, 0.03, { color: i % 6 ? '#a8a058' : '#c23a26', along: true });
  for (const s of [-1, 0, 1]) t.wood.box(s * 0.78, Y + 1.95, -1.36, 0.07, 1.55, 0.03, { color: '#8a2a3c' });
  for (const z of [-1.5, 1.6]) for (const y of [2.55, 3.0]) { t.wood.box(0, Y + y, z, 6.9, 0.17, 0.16, { color: RED, along: true }); for (const s of [-1, 1]) t.wood.box(s * 3.46, Y + y, z, 0.03, 0.19, 0.18, { color: GOLD }); }
  for (const x of [-3.2, 3.2]) for (const y of [2.55, 3.0]) t.wood.box(x, Y + y, 0, 0.15, 0.16, 3.2, { color: RED });
  for (const s of [-1, 1]) { for (const y of [0.32, 0.62]) t.wood.box(s * 2.25, Y + y, 1.6, 1.8, 0.08, 0.08, { color: RED2, along: true }); }
  // 賽錢箱
  t.wood.box(0, Y + 0.38, 1.1, 1.5, 0.6, 0.6, { color: '#7a4a2c', along: true, ao: 0.7 });
  for (let k = 0; k < 9; k += 1) t.wood.box(-0.64 + k * 0.16, Y + 0.72, 1.1, 0.06, 0.05, 0.6, { color: '#5c3620' });
  rafters(t, 8.2, 6, Y + 3.3, 0.36);
  roof(t, { w: 9, d: 6.6, y: Y + 3.4, rise: 2.3, gable: 1.7, lift: 0.4, tones: ROOF_TONES });
  for (let i = 0; i < 8; i += 1) hang(t, list, ry, -3.15 + i * 0.9, Y + 3.2, 2.35, i, 1.1);
  for (const x of [-2.2, 2.2]) { const v = t.world(x, Y + 2.0, 4.3); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.9 }); }
  // 兩邊的御廊
  for (const s of [-1, 1]) {
    t.use(base);
    const p = t.world(s * 7.3, 0.55, -0.6);
    t.at(p.x, p.y, p.z, ry);
    corridor(t, 7, ry, list, lampsAt);
  }

  // 紫藤架：木架子、綠葉的頂、一串一串垂到快碰到沙地的花
  const flowers = new Geo();
  t.on(99.6, -3.9, heightAt(99.6) - 0.1);
  const [aw, ad, ah] = [2.6, 5.4, 2.75];
  for (const x of [-aw / 2, aw / 2]) for (const z of [-ad / 2, 0, ad / 2]) {
    t.wood.cyl(x, -0.1, z, 0.075, 0.065, ah, 8, '#8a6a4c', 0.7);
    const v = t.world(x, 0, z);
    solid.push({ x: v.x, z: v.z, r: 0.36 });
  }
  for (const x of [-aw / 2, 0, aw / 2]) t.wood.box(x, ah - 0.05, 0, 0.09, 0.1, ad + 0.7, { color: '#9a7856' });
  for (let i = 0; i < 9; i += 1) t.wood.box(0, ah + 0.04, -ad / 2 - 0.2 + (i / 8) * (ad + 0.4), aw + 0.8, 0.07, 0.07, { color: '#a8845e', along: true });
  // 彎彎的老藤
  const vine = [t.world(-0.75, -0.1, -2), t.world(-0.4, 0.8, -1.8), t.world(-0.8, 1.7, -1.5), t.world(-0.3, 2.7, -1.2)];
  for (let i = 0; i < 3; i += 1) limb(plants.bark, vine[i]!, vine[i + 1]!, 0.15 - i * 0.025, 0.125 - i * 0.025, '#b09a86');
  solid.push({ x: vine[0]!.x, z: vine[0]!.z, r: 0.4 });
  for (let i = 0; i < 16; i += 1) {
    const v = t.world((r() - 0.5) * aw, ah + 0.18, (r() - 0.5) * ad);
    blob(plants.green, { x: v.x, y: v.y, z: v.z, rx: 0.75, ry: 0.22, n: 12, size: 0.7, tones: ['#ffffff', '#f0ffd8', '#ddf0c0'] }, r, 0.4);
  }
  for (let i = 0; i < 190; i += 1) {
    const v = t.world((r() - 0.5) * (aw + 0.5), ah - 0.05 - r() * 0.12, (r() - 0.5) * (ad + 0.4));
    const [h, w] = [0.85 + r() * 0.75, 0.26 + r() * 0.1];
    const a0 = r() * 3;
    for (const a of [a0, a0 + Math.PI / 2]) {
      const [dx, dz] = [Math.cos(a) * w * 0.5, Math.sin(a) * w * 0.5];
      flowers.quad([[v.x - dx, v.y - h, v.z - dz], [v.x + dx, v.y - h, v.z + dz], [v.x + dx, v.y, v.z + dz], [v.x - dx, v.y, v.z - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#ffffff', '#f4ecff', '#ffeefa'], r())], [1.08, 1.08, 0.9, 0.9], [0, 0.6, 0.8], true);
    }
  }
  // 籤詩的小架子
  t.on(96.8, 4.9, heightAt(96.8) - 0.1, -0.9);
  t.wood.box(0, 0.5, 0, 1.3, 0.9, 0.6, { color: '#8a5a38', along: true, ao: 0.7 });
  t.wood.box(0, 0.98, 0, 1.45, 0.07, 0.75, { color: '#c23a26' });
  for (let i = 0; i < 9; i += 1) { const [x, z] = [-0.52 + (i % 5) * 0.26, i < 5 ? 0.18 : -0.12]; t.wood.cyl(x, 1.01, z, 0.055, 0.045, 0.13, 8, '#c9884c', 0.9, '#c9884c'); t.wood.box(x, 1.18, z + 0.03, 0.08, 0.08, 0.1, { color: '#d79a5c' }); t.wood.box(x, 1.12, z + 0.05, 0.03, 0.05, 0.03, { color: '#fff6e2' }); }
  t.wood.box(-0.62, 1.3, -0.3, 0.05, 1.6, 0.05, { color: '#5a3a26' });
  t.panel(-0.42, 1.68, -0.28, 0.32, 0.96, tallUv(4));
  { const v = t.world(0, 0, 0); solid.push({ x: v.x, z: v.z, r: 0.95 }); }
  return flowers;
}
export const wisteria = (kit: Kit): Material => kit.leafy(wisteriaTexture(), 0.034);

// ── 茶屋：茅草屋頂、深藍門簾、紅傘和鋪紅毛氈的緣台 ──
export function teahouse(t: Parts, solid: Spot[], lampsAt: Lamp[], steam: Vector3[]): void {
  const y = heightAt(TEA_S) + 0.1;
  t.on(TEA_S, 9.6, y, -Math.PI / 2);
  const [W, D] = [7, 4.4];
  t.stone.box(0, -0.35, 0.2, W + 1.4, 1.0, D + 1.6, { color: '#9a978a', ao: 0.55, top: '#a9a698' });
  t.wood.box(0, 0.3, 0, W, 0.3, D, { color: '#a87a50', along: true, ao: 0.7 });
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) for (const z of [-D / 2, D / 2]) t.wood.box(x, 1.75, z, 0.17, 2.9, 0.17, { color: '#5a3d28' });
  // 後牆的紙門（晚上透光）、側牆
  t.wood.box(0, 1.75, -D / 2, W, 2.8, 0.07, { color: '#d8c8a4' });
  for (let i = 0; i < 6; i += 1) {
    const x = -W / 2 + 0.6 + (i + 0.5) * ((W - 1.2) / 6);
    t.glow.box(x, 1.55, -D / 2 + 0.06, 0.92, 1.9, 0.03, { color: '#fff2d2' });
    for (const u of [-0.46, -0.15, 0.15, 0.46]) t.wood.box(x + u, 1.55, -D / 2 + 0.09, 0.03, 1.9, 0.03, { color: '#5a3d28' });
    for (const v of [0.6, 1.08, 1.55, 2.02, 2.5]) t.wood.box(x, v, -D / 2 + 0.09, 0.94, 0.03, 0.03, { color: '#5a3d28' });
  }
  for (const s of [-1, 1]) { t.wood.box((s * W) / 2, 1.75, -0.5, 0.07, 2.8, D - 1, { color: '#cdb98f' }); t.glow.box(s * (W / 2 + 0.04), 1.7, -0.6, 0.03, 1.1, 1.5, { color: '#ffe8b8' }); for (const u of [-0.75, -0.25, 0.25, 0.75]) t.wood.box(s * (W / 2 + 0.06), 1.7, -0.6 + u, 0.04, 1.1, 0.05, { color: '#4a3020' }); }
  for (const z of [-D / 2, D / 2]) t.wood.box(0, 3.1, z, W + 0.3, 0.22, 0.2, { color: '#5a3d28', along: true });
  // 櫃台、茶壺、葛餅
  t.wood.box(-0.6, 0.95, 0.9, 4, 1.0, 0.6, { color: '#8a5f3e', along: true, ao: 0.7 });
  t.wood.box(-0.6, 1.48, 0.9, 4.2, 0.07, 0.75, { color: '#b98a5c', along: true });
  t.stone.cyl(-1.9, 1.51, 0.9, 0.17, 0.13, 0.22, 10, '#4a4a50', 1, '#5a5a62');
  steam.push(t.world(-1.9, 1.85, 0.9));
  for (let i = 0; i < 4; i += 1) { t.wood.box(-1.1 + i * 0.5, 1.53, 0.95, 0.36, 0.03, 0.28, { color: '#3c2c20' }); for (let k = 0; k < 3; k += 1) t.stone.box(-1.2 + i * 0.5 + k * 0.1, 1.59, 0.95, 0.085, 0.085, 0.13, { color: '#f0e4c4', top: '#c99c5a' }); }
  // 門口的踏腳石、竹籬、盆栽
  for (const [x, z] of [[0.1, 3.5], [-0.5, 4.1], [0.2, 4.75], [-0.3, 5.4], [2.4, 3.9], [-2.5, 3.8]] as const) t.stone.cyl(x, -0.24, z, 0.36, 0.33, 0.12, 9, '#a9a698', 0.7, '#b9b6a6');
  for (const s of [-1, 1]) for (let k = 0; k < 9; k += 1) { t.wood.cyl(s * 4.5, -0.2, 0.4 + k * 0.32, 0.045, 0.045, 1.15, 6, k % 2 ? '#b8ae6c' : '#a89e5c'); if (k === 4) for (const v of [0.25, 0.7]) t.wood.box(s * 4.5, v, 1.7, 0.05, 0.06, 2.9, { color: '#8a7a48' }); }
  // 門簾、招牌、旗子
  for (let i = 0; i < 5; i += 1) {
    const w = 0.92;
    const x = -1.9 + i * (w + 0.03);
    t.wood.box(x, 2.68, D / 2 + 0.12, w, 0.72, 0.02, { color: '#2a3f66' });
  }
  t.panel(0, 2.68, D / 2 + 0.145, 2.4, 0.6, wideUv(0));
  t.wood.box(2.75, 1.5, D / 2 + 0.55, 0.05, 2.4, 0.05, { color: '#5a3d28' });
  t.panel(2.98, 1.75, D / 2 + 0.56, 0.44, 1.32, tallUv(2));
  for (const s of [-1, 1]) {
    // 門口的紙燈籠
    t.lamp.cyl(s * 3.1, 2.1, D / 2 + 0.45, 0.13, 0.2, 0.12, 10, '#ffffff');
    t.lamp.cyl(s * 3.1, 2.22, D / 2 + 0.45, 0.2, 0.2, 0.22, 10, '#ffffff');
    t.lamp.cyl(s * 3.1, 2.44, D / 2 + 0.45, 0.2, 0.13, 0.12, 10, '#ffffff');
    t.wood.cyl(s * 3.1, 2.56, D / 2 + 0.45, 0.1, 0.1, 0.05, 8, BLACK, 1, BLACK);
    t.wood.cyl(s * 3.1, 2.06, D / 2 + 0.45, 0.1, 0.1, 0.05, 8, BLACK, 1, BLACK);
    const v = t.world(s * 2.6, 2.2, D / 2 + 1.1);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.7 });
  }
  { const v = t.world(0, 2.2, 0); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.6 }); }
  roof(t, { w: W + 2.2, d: D + 2.6, y: 3.2, rise: 2.7, gable: 1.5, lift: 0.1, tones: ['#b09a6c', '#a69064', '#b8a274', '#9c8a60'], under: '#7a5c3c', wall: '#8a6a48', verge: '#7a5c3c', ridge: '#7a6844' });
  for (let i = -2; i <= 2; i += 1) t.wood.box(i * 1.1, 6.14, 0, 0.16, 0.16, 1.1, { color: '#6a5238' });
  { const v = t.world(0, 0, 0); solid.push({ x: v.x, z: v.z, r: 4 }); }
}
// 一張緣台＋一支紅傘；回傳座位的位置
export function redBench(t: Parts, solid: Spot[], lampsAt: Lamp[], s: number, lat: number, turn: number, lamp: boolean): { seats: Vector3[]; ry: number } {
  const f = frameAt(s);
  const ry = Math.atan2(-f.tx, -f.tz) + turn;
  t.on(s, lat, heightAt(s) - 0.08, turn);
  t.wood.box(0, 0.42, 0, 2.1, 0.09, 0.86, { color: '#8a5a38', along: true });
  t.wood.box(0, 0.475, 0, 1.84, 0.035, 0.9, { color: '#d13a2a' });
  for (const z of [-1, 1]) t.wood.box(0, 0.39, z * 0.455, 1.84, 0.2, 0.02, { color: '#b92f22' });
  for (const x of [-0.9, 0.9]) for (const z of [-0.32, 0.32]) t.wood.box(x, 0.18, z, 0.09, 0.44, 0.09, { color: '#6b442a', ao: 0.7 });
  // 中間的小托盤：茶和葛餅
  t.wood.box(0, 0.51, 0.08, 0.34, 0.03, 0.3, { color: '#2c2019' });
  t.stone.cyl(-0.08, 0.525, 0.12, 0.04, 0.05, 0.08, 8, '#7f9a78', 1, '#5f8a3e');
  for (let k = 0; k < 2; k += 1) t.stone.box(0.05 + k * 0.08, 0.555, 0.06, 0.065, 0.06, 0.09, { color: '#f0e4c4', top: '#c99c5a' });
  // 椅子旁邊的紙罩燈
  if (lamp) {
    const ax = -1.55;
    for (const x of [-1, 1]) for (const z of [-1, 1]) t.wood.box(ax + x * 0.14, 0.36, z * 0.14 - 0.95, 0.035, 0.76, 0.035, { color: '#4a3020' });
    for (const h of [0.1, 0.74]) t.wood.box(ax, h, -0.95, 0.34, 0.04, 0.34, { color: '#4a3020' });
    t.lamp.box(ax, 0.42, -0.95, 0.25, 0.56, 0.25, { color: '#ffffff' });
    const v = t.world(ax, 1.0, 0.2);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.9 });
  }
  // 野點傘
  const [px0, pz] = [0, -0.72];
  t.wood.cyl(px0, 0, pz, 0.045, 0.04, 2.75, 8, '#3a2a20');
  t.stone.box(px0, 0.08, pz, 0.5, 0.2, 0.5, { color: '#a9a598', ao: 0.7 });
  const N = 16;
  const R = 1.55;
  const ring = [[R, 2.2], [R * 0.8, 2.36], [R * 0.74, 2.4], [0.06, 2.78]] as const;
  const at = (i: number, rr: number, y: number): V3 => { const a = (i / N) * Math.PI * 2; return [px0 + Math.sin(a) * rr, y, pz + 0.35 + Math.cos(a) * rr]; };
  for (let i = 0; i < N; i += 1) for (let k = 0; k < 3; k += 1) {
    const [[r0, y0], [r1, y1]] = [ring[k]!, ring[k + 1]!];
    const c = k === 1 ? '#fff2e0' : i % 2 ? '#d8392a' : '#cc3124';
    const q: [V3, V3, V3, V3] = [at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1)];
    t.wood.quad(q, [[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]], [c], [0.95, 0.95, 1.05, 1.05]);
    t.wood.quad([q[1], q[0], q[3], q[2]], [[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]], [k === 1 ? '#e8cfb4' : '#a82c20'], [0.8]);
  }
  t.wood.cyl(px0, 2.74, pz + 0.35, 0.07, 0.03, 0.14, 8, '#2a2220');
  const v = t.world(0, 0, 0);
  solid.push({ x: v.x, z: v.z, r: 0.85 });
  return { seats: [-0.5, 0.5].map((x) => t.world(x, 0.5, 0.05)), ry };
}

// ── 公園：看鹿的長椅、鹿仙貝攤子、木牌、竹籬 ──
export function parkBench(t: Parts, solid: Spot[], x: number, z: number, ry: number): Vector3[] {
  t.at(x, groundAt(x, z), z, ry);
  for (let k = 0; k < 4; k += 1) t.wood.box(0, 0.44, -0.24 + k * 0.155, 2, 0.05, 0.13, { color: k % 2 ? '#a8784c' : '#b38356', along: true });
  for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.62 + k * 0.15, -0.36 - k * 0.035, 2, 0.12, 0.045, { color: '#a8784c', along: true });
  for (const s of [-0.8, 0.8]) { t.wood.box(s, 0.2, 0.14, 0.09, 0.44, 0.09, { color: '#4a4038', ao: 0.7 }); t.wood.box(s, 0.46, -0.36, 0.09, 0.98, 0.09, { color: '#4a4038', ao: 0.7 }); t.wood.box(s, 0.38, -0.1, 0.07, 0.07, 0.55, { color: '#4a4038' }); }
  solid.push({ x, z, r: 0.85 });
  return [-0.46, 0.46].map((dx) => t.world(dx, 0.48, 0.02));
}
export function crackerCart(t: Parts, solid: Spot[], lampsAt: Lamp[], s: number, lat: number): void {
  t.on(s, lat, 0, -0.75);
  t.wood.box(0, 0.72, 0, 2, 0.62, 0.95, { color: '#a8784c', along: true, ao: 0.7 });
  t.wood.box(0, 1.06, 0, 2.2, 0.07, 1.1, { color: '#c99c68', along: true });
  for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) t.wood.box(x, 1.75, z, 0.07, 1.5, 0.07, { color: '#7a5438' });
  // 輪子
  for (const z of [-0.54, 0.54]) for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2; const g = t.wood; g.box(0.5 + Math.cos(a) * 0.34, 0.36 + Math.sin(a) * 0.34, z, 0.16, 0.16, 0.07, { color: '#4a3324' }); if (k < 6) g.box(0.5 + Math.cos(a) * 0.17, 0.36 + Math.sin(a) * 0.17, z, 0.08, 0.08, 0.05, { color: '#8a5f40' }); }
  t.wood.box(-0.75, 0.2, 0, 0.08, 0.45, 0.6, { color: '#6b442a' });
  // 條紋布頂
  const n = 10;
  for (let k = 0; k < n; k += 1) {
    const [x0, x1] = [-1.25 + (k / n) * 2.5, -1.25 + ((k + 1) / n) * 2.5];
    const c = k % 2 ? '#fff4de' : '#cf4a30';
    for (const s2 of [1, -1]) {
      const p: [V3, V3, V3, V3] = [[s2 > 0 ? x0 : x1, 2.42, s2 * 0.8], [s2 > 0 ? x1 : x0, 2.42, s2 * 0.8], [s2 > 0 ? x1 : x0, 2.86, 0], [s2 > 0 ? x0 : x1, 2.86, 0]];
      t.wood.quad(p, [[0, 0], [0.2, 0], [0.2, 0.4], [0, 0.4]], [c], [1]);
      t.wood.quad([p[1], p[0], p[3], p[2]], [[0, 0], [0.2, 0], [0.2, 0.4], [0, 0.4]], [c], [0.65]);
      t.wood.box((x0 + x1) / 2, 2.34, s2 * 0.8, x1 - x0, 0.17, 0.02, { color: c });
    }
  }
  t.panel(0, 0.76, 0.49, 1.6, 0.4, wideUv(2));
  // 一疊一疊的鹿仙貝，外面一圈白紙條
  for (let i = 0; i < 12; i += 1) {
    const [x, z] = [-0.82 + (i % 6) * 0.32, i < 6 ? 0.22 : -0.18];
    const h = 0.18 + ((i * 5) % 3) * 0.04;
    for (let k = 0; k * 0.04 < h; k += 1) t.wood.cyl(x, 1.1 + k * 0.04, z, 0.125, 0.12, 0.034, 10, k % 2 ? '#dba860' : '#cf9850', 1, '#e2b26c');
    t.wood.box(x, 1.1 + h / 2, z, 0.262, h * 0.96, 0.05, { color: '#fbf6ea' });
  }
  t.lamp.cyl(-1.12, 1.85, 0.62, 0.1, 0.15, 0.1, 9, '#ffffff');
  t.lamp.cyl(-1.12, 1.95, 0.62, 0.15, 0.15, 0.16, 9, '#ffffff');
  t.lamp.cyl(-1.12, 2.11, 0.62, 0.15, 0.1, 0.1, 9, '#ffffff');
  const v = t.world(0, 0, 0);
  const l = t.world(-0.6, 2.0, 1.2);
  lampsAt.push({ x: l.x, y: l.y, z: l.z, r: 1.7 });
  solid.push({ x: v.x, z: v.z, r: 1.35 });
}
export function parkThings(t: Parts, solid: Spot[]): void {
  // 「奈良公園」的木牌
  t.on(9.4, -4.5, 0, 0.35);
  for (const s of [-1, 1]) t.wood.box(s * 0.95, 0.75, 0, 0.12, 1.7, 0.12, { color: '#5a3d28', ao: 0.7 });
  t.wood.box(0, 1.25, 0, 2.1, 0.62, 0.08, { color: '#5a3a26', along: true });
  t.wood.box(0, 1.66, 0, 2.5, 0.08, 0.34, { color: '#6a5238', along: true });
  t.panel(0, 1.25, 0.05, 1.96, 0.49, wideUv(1));
  { const v = t.world(0, 0, 0); solid.push({ x: v.x, z: v.z, r: 0.9 }); }
  // 「春日大社」的石柱
  t.on(14.3, 4.95, 0, 0);
  t.stone.box(0, 0.1, 0, 1, 0.4, 0.9, { color: '#9a978a', ao: 0.6, top: '#84965a' });
  t.stone.box(0, 1.7, 0, 0.62, 2.9, 0.5, { color: '#b8b5a8', ao: 0.75, top: '#84965a' });
  t.panel(0, 1.85, 0.256, 0.62, 1.86, tallUv(1));
  { const v = t.world(0, 0, 0); solid.push({ x: v.x, z: v.z, r: 0.8 }); }
}

// ── 石板、石階、兩邊長青苔的矮石牆 ──
export function paving(g: Geo): void {
  const r = seeded(311);
  const D = 0.42;
  for (let i = Math.floor(14.7 / D); i * D < 107; i += 1) {
    const s = i * D;
    const mid = s + D / 2;
    const f = frameAt(mid);
    const stairs = STEPS.some(([a, b]) => mid > a - 0.3 && mid < b + 0.1);
    const half = stairs ? halfWidth(mid) + 0.35 : onSand(mid) ? 1.5 : halfWidth(mid) - 0.32;
    g.at(f.x, heightAt(mid) - (onSand(mid) ? 0.08 : 0), f.z, Math.atan2(-f.tx, -f.tz));
    let x = -half;
    while (x < half - 0.05) {
      let w = (stairs ? 0.8 : 0.5) + r() * 0.7;
      if (half - (x + w) < 0.4) w = half - x;
      const edge = Math.abs(x + w / 2) / half;
      const mossy = r() < edge * edge * 0.75 - 0.1;
      const tone = pick(STONE, r());
      g.box(x + w / 2, -0.21 + r() * 0.014, 0, w - 0.025, 0.42, D - (stairs ? 0.005 : 0.018), { color: tone, ao: stairs ? 0.62 : 0.5, noBottom: true, top: mossy ? pick(['#8d9d68', '#9aa676', '#7f925a'], r()) : stairs ? '#bcb9ac' : tone });
      x += w;
    }
  }
  // 矮石牆：擋住土堤，上面是青苔
  for (const side of [-1, 1]) for (let s = 19; s < 81; s += 0.7) {
    const lat = side * (halfWidth(s) + 0.2);
    if (teaYard(s, lat) > 0.3 || (s > 80.2)) continue;
    const q = toWorld(s, lat);
    const f = frameAt(s);
    g.at(q.x, heightAt(s), q.z, Math.atan2(-f.tx, -f.tz) + (r() - 0.5) * 0.16);
    const h = 0.3 + r() * 0.12;
    g.box(0, h - 0.4, 0, 0.36 + r() * 0.08, 0.8, 0.72, { color: pick(STONE, r()), ao: 0.5, top: pick(MOSS, r()), noBottom: true });
  }
}

// ── 地面：草皮、青苔、沙，三種混在一起 ──
export function ground(kit: Kit): void {
  const [X0, X1, Z0, Z1, S] = [-66, 74, 66, -118, 0.85];
  const [nx, nz] = [Math.round((X1 - X0) / S), Math.round((Z0 - Z1) / S)];
  const pos: number[] = [];
  const mix: number[] = [];
  const tint: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const x = X0 + ((X1 - X0) * i) / nx;
    const z = Z0 + ((Z1 - Z0) * j) / nz;
    const n = nearest(x, z);
    pos.push(x, groundAt(x, z, n), z);
    const lat = Math.abs(n.lat);
    // 沙的寬度：公園是一條路，參道、石階照路寬，南門前和院子鋪滿
    const sand = 2.3 + (halfWidth(n.s) - 1.9) * smooth(13, 16, n.s) + 10 * smooth(81, 84, n.s) + 3.6 * teaYard(n.s, n.lat);
    const wob = noise(x * 0.8, z * 0.8) * (n.s > 83 ? 0.2 : 0.5);
    mix.push(Math.min(1, Math.max(0, (sand + 0.3 + wob - lat) / 0.9)) * (n.s > 113 ? 0 : 1));
    mix.push(woods(x, z, n) ? 1 : smooth(10, 19, n.s) * (1 - smooth(8, 26, n.dist)));
    const k = 0.9 + noise(x * 0.16 + 4, z * 0.16) * 0.14 + noise(x * 0.7, z * 0.7 + 7) * 0.07;
    tint.push(k, k, k * 0.96);
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('aMix', new Float32BufferAttribute(mix, 2));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = kit.lambert(lawnTexture());
  const [moss, sand] = [kit.keep(mossTexture()), kit.keep(gravelTexture())];
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uMoss = { value: moss };
    sh.uniforms.uSand = { value: sand };
    sh.vertexShader = `attribute vec2 aMix;\nvarying vec2 vMix;\nvarying vec2 vGround;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = aMix; vGround = position.xz;');
    sh.fragmentShader = `uniform sampler2D uMoss, uSand;\nvarying vec2 vMix;\nvarying vec2 vGround;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `
      float dith = fract(sin(dot(floor(vGround * 14.0), vec2(12.9898, 78.233))) * 43758.5453) * 0.86 + 0.07;
      vec4 wild = mix(texture2D(map, vGround * 0.2), texture2D(uMoss, vGround * 0.2), step(dith, vMix.y));
      diffuseColor *= mix(wild, texture2D(uSand, vGround * 0.22) * vec4(1.02, 1.0, 0.94, 1.0), step(dith, vMix.x));`);
  };
  kit.add(g, m, false);
  // 更遠的地：一大片草地，地形的邊藏在下面
  const wide = kit.keep(new PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2));
  const uv = wide.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 180, uv.getY(i) * 180);
  const far = kit.add(wide, kit.keep(new MeshLambertMaterial({ map: kit.keep(lawnTexture()) })), false, false);
  far.position.y = -0.36;
  far.updateMatrix();
}

// 森林在哪：左邊從鳥居開始慢慢變寬（起點才看得到若草山），右邊一路都是
export function woods(x: number, z: number, n = nearest(x, z)): boolean {
  const d = Math.abs(n.lat);
  if (n.s > LENGTH) return n.dist < 36;
  if (n.lat < 0) return n.s > 17 && d < 8 + smooth(18, 38, n.s) * 20;
  return (n.s > 16 && d < 34) || (n.s > -8 && d > 17 && d < 34);
}

// ── 大樹先種（石燈籠要讓開），再種整片森林 ──
const BIG: [number, number, number][] = [
  [21.5, -4.9, 0.72], [24.4, 5.4, 0.85], [29.6, -5.6, 0.95], [33.4, 4.7, 0.7], [37.6, -4.6, 0.8], [40.6, 5.2, 0.9], [46.2, -7.4, 0.95], [53.2, -6.2, 0.75], [57.4, 5.6, 0.95], [59.6, -4.8, 0.8], [64.6, 5, 0.85],
  [66.2, -5.6, 0.95], [71, 6.2, 0.8], [74, -6.4, 0.9], [78.6, 6.8, 1], [79, -8.2, 0.85], [84.6, -13.5, 0.9], [84.8, 13, 1],
];
export function bigTrees(): Spot[] {
  // 最後一棵是院子裡的神木
  return [...BIG, [101.6, 4.1, 1.15] as const].map(([s, lat, r]) => ({ ...toWorld(s, lat), r }));
}
const CEDAR = ['#ffffff', '#ecf6e4', '#d6e8d4', '#f4ffe2'];
function cedar(bark: Geo, p: Plants, x: number, z: number, rad: number, H: number, from: number, r: () => number): void {
  const y = groundAt(x, z) - 0.3;
  bark.at(x, y, z, r() * 6);
  const tone = pick(['#ffffff', '#ece2d8', '#dcd4cc'], r());
  const n = rad > 0.5 ? 14 : 8;
  if (rad > 0.5) {
    // 板根：底下往外張開，長滿青苔
    bark.cyl(0, 0, 0, rad * 1.5, rad * 1.2, 0.55, n, '#9aa86c', 0.6);
    bark.cyl(0, 0.55, 0, rad * 1.2, rad * 1.02, 0.9, n, '#c6c89a', 0.95);
    bark.cyl(0, 1.45, 0, rad * 1.02, rad * 0.5, H - 1.45, n, tone, 1);
    for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2 + r(); bark.box(Math.sin(a) * rad * 1.35, 0.32, Math.cos(a) * rad * 1.35, 0.34, 0.5, 0.34, { color: '#93a264', ao: 0.6, noBottom: true }); }
  } else {
    bark.cyl(0, 0, 0, rad * 1.45, rad, 0.8, n, '#a8b07c', 0.6);
    bark.cyl(0, 0.8, 0, rad, rad * 0.45, H - 0.8, n, tone, 0.95);
  }
  const big = rad > 0.5 ? 1.35 : 1;
  for (let k = 0; k < 7; k += 1) {
    const t = k / 6;
    blob(p.cedar, { x: x + (r() - 0.5) * 0.8, y: y + from + (H + 1 - from) * t, z: z + (r() - 0.5) * 0.8, rx: (2.7 - t * 2.0) * big * (0.85 + r() * 0.25), ry: 1.15, n: Math.round((9 - k) * big), size: (2.3 - t * 1.0) * big, tones: CEDAR }, r, 0.3);
  }
}
// 公園的闊葉樹
function oak(p: Plants, x: number, z: number, H: number, spread: number, r: () => number): void {
  const y = groundAt(x, z) - 0.15;
  const fork = new Vector3(x + (r() - 0.5) * 0.5, y + H * 0.4, z + (r() - 0.5) * 0.5);
  limb(p.bark, new Vector3(x, y, z), fork, 0.27, 0.18, '#b8a898');
  const tones = pick([['#ffffff', '#f0ffd8', '#e2f0c4'], ['#f4ffd0', '#ffffff', '#fff6c8'], ['#dcefd0', '#ffffff', '#cfe4c4']], r());
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + r();
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.6, y + H * (0.6 + r() * 0.18), fork.z + Math.sin(a) * spread * 0.6);
    limb(p.bark, fork, q, 0.11, 0.05, '#b8a898');
    blob(p.green, { x: q.x, y: q.y + 0.2, z: q.z, rx: spread * 0.52, ry: spread * 0.36, n: 26, size: 1.2, tones }, r, 0.5);
  }
  blob(p.green, { x: fork.x, y: y + H * 0.88, z: fork.z, rx: spread * 0.66, ry: spread * 0.42, n: 34, size: 1.3, tones }, r, 0.5);
}

export function forest(bark: Geo, p: Plants, solid: readonly Spot[], lanterns: readonly StoneLantern[]): Spot[] {
  const r = seeded(2718);
  const taken: Spot[] = [...solid, ...lanterns.map((l) => ({ x: l.x, z: l.z, r: 0.5 }))];
  const free = (x: number, z: number, rr: number) => taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + rr) ** 2);
  // 房子和院子佔的地方
  const house = (n: { s: number; lat: number }) => (n.s > 80 && n.s < 113.5 && Math.abs(n.lat) < 13.2) || (n.s > 87.4 && n.s < 94 && Math.abs(n.lat) < 19.6) || (n.lat > 0 && n.lat < 13.4 && n.s > 42.4 && n.s < 54.6);
  const trees: Spot[] = [];
  bigTrees().forEach((q) => { cedar(bark, p, q.x, q.z, q.r * 0.82, 21 + r() * 5, 8.5 + r() * 2, r); trees.push({ x: q.x, z: q.z, r: q.r * 1.4 }); });
  taken.push(...trees);
  // 公園的樹：右邊幾棵、左邊遠處幾棵、起點後面
  for (const [x, z, H, sp] of [[9.6, 15.5, 6.6, 2.6], [12.6, 7.4, 7.2, 3], [10.4, 1.4, 6.2, 2.4], [15, 21, 7, 2.8], [-26, 9, 6.6, 2.8], [-31, -3, 7, 3], [-21, 24, 6.8, 2.7], [-9.5, 33, 6.6, 2.7], [9, 33, 7, 3], [-24, 40, 7.4, 3.2], [22, 38, 7, 3], [-40, 16, 7, 3], [-12.5, -7.5, 6, 2.4]] as const) {
    oak(p, x, z, H, sp, r);
    taken.push({ x, z, r: 1.4 });
    trees.push({ x, z, r: 0.8 });
  }
  for (let i = 0; i < 900; i += 1) {
    const x = -34 + r() * 104;
    const z = 30 - r() * 146;
    const n = nearest(x, z);
    const d = n.dist - halfWidth(n.s);
    if (!woods(x, z, n) || house(n) || d < 4.6 || !free(x, z, 1.5)) continue;
    const H = 14 + r() * 8;
    cedar(bark, p, x, z, 0.26 + r() * 0.3, H, 5 + r() * 3, r);
    taken.push({ x, z, r: 1.5 });
    trees.push({ x, z, r: 0.8 });
  }
  // 林子裡的小樹、馬醉木、蕨
  const tones = ['#ffffff', '#eefbdc', '#dcefce'];
  for (let i = 0; i < 800; i += 1) {
    const s = 17 + r() * 72;
    const side = r() < 0.5 ? -1 : 1;
    const lat = side * (halfWidth(s) + 4.4 + r() ** 1.3 * 14);
    const q = toWorld(s, lat);
    const n = nearest(q.x, q.z);
    const rad = 0.5 + r() * 0.8;
    if (!woods(q.x, q.z, n) || house(n) || n.dist < halfWidth(n.s) + 3.9 || !free(q.x, q.z, rad * 0.75)) continue;
    const y = groundAt(q.x, q.z, n);
    blob(p.green, { x: q.x, y: y + rad * 0.45, z: q.z, rx: rad, ry: rad * 0.8, n: 16, size: rad * 1.3, tones }, r, 0.55);
    if (r() < 0.3) {
      const top = y + 2.6 + r() * 0.8;
      limb(p.bark, new Vector3(q.x, y - 0.1, q.z), new Vector3(q.x + 0.3, top, q.z), 0.08, 0.04, '#b8a898');
      blob(p.green, { x: q.x + 0.3, y: top, z: q.z, rx: rad * 1.3, ry: rad * 0.95, n: 20, size: rad * 1.2, tones }, r, 0.4);
    }
    taken.push({ x: q.x, z: q.z, r: rad * 0.7 });
  }
  // 院子和茶屋後面、公園邊邊的灌木
  for (let i = 0; i < 240; i += 1) {
    const [x, z] = [-30 + r() * 64, 44 - r() * 46];
    const n = nearest(x, z);
    const rad = 0.45 + r() * 0.6;
    if (Math.abs(n.lat) < 8.6 || (n.lat < 0 && Math.abs(n.lat) < 24 && n.s > -3) || !free(x, z, rad * 0.8) || r() < 0.4) continue;
    blob(p.green, { x, y: groundAt(x, z, n) + rad * 0.4, z, rx: rad, ry: rad * 0.75, n: 13, size: rad * 1.3, tones }, r, 0.55);
    taken.push({ x, z, r: rad * 0.7 });
  }
  for (let i = 0; i < 3000; i += 1) {
    const forestSide = i % 4 > 0;
    const s = forestSide ? 15 + r() * 70 : -8 + r() * 24;
    const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (forestSide ? halfWidth(s) + 0.5 + r() ** 1.6 * 11 : 3 + r() * 20));
    const n = nearest(q.x, q.z);
    if (house(n) || n.dist < halfWidth(n.s) * (forestSide ? 1 : 0.45) + 0.45) continue;
    if (forestSide && lanterns.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < 0.34)) continue;
    if (!forestSide && r() < 0.35) continue;
    const y = groundAt(q.x, q.z, n) - 0.04;
    if (forestSide && r() < 0.5) { const w = 0.5 + r() * 0.65; tuft(p.fern, r, q.x, y, q.z, w, w * 0.6, pick(['#ffffff', '#eefbdc', '#e0f0cc'], r()), 3); } else tuft(p.grass, r, q.x, y, q.z, 0.4 + r() * 0.3, 0.1 + r() * (forestSide ? 0.2 : 0.12), pick(['#ffffff', '#eaffc8', '#dcf2b4'], r()), 2);
  }
  // 石燈籠頭頂、腳邊的青苔小草
  for (const l of lanterns) if (r() < 0.5) tuft(p.grass, r, l.x + (r() - 0.5) * 0.9, l.y - 0.03, l.z + (r() - 0.5) * 0.9, 0.4, 0.16 + r() * 0.12, '#dff2c0', 2);
  return [...trees, ...lanterns.map((l) => ({ x: l.x, z: l.z, r: 0.55 }))];
}

// ── 遠景：若草山（三層圓圓的草山）、後面的春日山、大佛殿、五重塔 ──
export function farAway(land: Geo, hill: Geo, t: Parts): void {
  const G = ['#f0e28c', '#e6d880', '#f6ea9a', '#dccf78'];
  // 三層：一層比一層高、往後退
  mountain(hill, -62, -84, -3, 50, 20, 1.35, 0.35, G, 21, 0.62);
  mountain(hill, -71, -102, 6, 38, 22, 1.35, 0.35, G, 22, 0.6);
  mountain(hill, -82, -122, 16, 28, 23, 1.3, 0.35, G, 23, 0.62);
  const F = ['#8fae74', '#84a36b', '#9ab880', '#7b9964'];
  mountain(land, 4, -205, -4, 62, 58, 1.5, 0.1, F, 24, 0.85);
  mountain(land, 158, -128, -4, 58, 56, 1.2, 0.5, F, 25, 0.85);
  mountain(land, 142, 20, -4, 48, 38, 1.5, 1.4, F, 26, 0.85);
  mountain(land, -150, -20, -4, 48, 24, 1.8, 1.2, F, 27, 0.8);
  mountain(land, -60, 170, -4, 60, 22, 2.2, 0.2, F, 28, 0.8);
  mountain(land, 90, 150, -4, 60, 24, 2, -0.5, F, 29, 0.8);
  // 大佛殿：白牆、兩層大屋頂、屋脊兩端金色的鴟尾
  t.at(-36, -0.2, -44, 0.42);
  const K = ['#6f7078', '#7a7b84', '#666770'] as const;
  t.stone.box(0, 0.4, 0, 27, 1.4, 17, { color: '#c4bfb0' });
  t.wood.box(0, 3.8, 0, 21, 6, 12, { color: '#f0e8d6', ao: 0.8 });
  for (let i = 0; i <= 11; i += 1) t.wood.box(-10.5 + i * (21 / 11), 3.8, 6.05, 0.5, 6, 0.3, { color: '#7a4630' });
  for (let i = 0; i <= 6; i += 1) for (const s of [-1, 1]) t.wood.box(s * 10.55, 3.8, -6 + i * 2, 0.3, 6, 0.5, { color: '#7a4630' });
  t.wood.box(0, 3, 6.1, 5, 4.6, 0.2, { color: '#4a2c20' });
  roof(t, { w: 27, d: 17.5, y: 6.4, rise: 3.6, gable: 6.4, lift: 0.7, tones: K, under: '#7a4630' });
  t.wood.box(0, 10.2, 0, 17, 3, 8.6, { color: '#f0e8d6', ao: 0.8 });
  for (let i = 0; i <= 9; i += 1) t.wood.box(-8.5 + i * (17 / 9), 10.2, 4.35, 0.4, 3, 0.3, { color: '#7a4630' });
  roof(t, { w: 23, d: 13.5, y: 11.4, rise: 5.2, gable: 4, lift: 0.7, tones: K, under: '#7a4630', ridge: '#5a5b64' });
  for (const s of [-1, 1]) { t.wood.box(s * 7.2, 17.5, 0, 0.7, 1.5, 0.7, { color: '#ffd23c' }); t.wood.box(s * 6.9, 18.3, 0, 0.7, 0.7, 0.6, { color: '#ffd23c' }); }
  // 五重塔（起點後面，回頭看得到）
  t.at(-19, -0.2, 82, 0.3);
  t.stone.box(0, 0.4, 0, 9.5, 1.4, 9.5, { color: '#b8b3a4' });
  for (let i = 0; i < 5; i += 1) {
    const [w, y] = [6 - i * 0.55, 1 + i * 4.1];
    t.wood.box(0, y + 1.5, 0, w, 3, w, { color: '#f0e8d6', ao: 0.8 });
    for (const x of [-0.5, -0.17, 0.17, 0.5]) for (const s of [-1, 1]) { t.wood.box(x * w, y + 1.5, s * w * 0.5, 0.32, 3, 0.2, { color: '#6a4030' }); t.wood.box(s * w * 0.5, y + 1.5, x * w, 0.2, 3, 0.32, { color: '#6a4030' }); }
    roof(t, { w: w + 4.6, d: w + 4.6, y: y + 2.8, rise: 2, gable: (w + 4.6) / 2 - 0.4, lift: 0.5, tones: K, under: '#6a4030' });
  }
  t.wood.cyl(0, 22, 0, 0.2, 0.08, 8, 8, '#8a8a70');
  for (let i = 0; i < 9; i += 1) t.wood.cyl(0, 23.4 + i * 0.6, 0, 0.75 - i * 0.05, 0.75 - i * 0.05, 0.16, 10, '#8a8a70', 1, '#9a9a80');
}

// 一之鳥居兩邊的石座、注連繩（柱子用共用的 torii）
export function toriiRope(t: Parts, paper: Geo, half: number, y: number): void {
  t.on(TORII_S, 0);
  paper.m.copy(t.m);
  const sag = (x: number) => y - (1 - (x / half) ** 2) * 0.34;
  for (let k = 0; k < 40; k += 1) {
    const x = -half + (k + 0.5) * ((half * 2) / 40);
    const fat = 0.11 + (1 - Math.abs(x) / half) * 0.12;
    t.wood.box(x, sag(x), 0, (half * 2) / 40 + 0.02, fat, fat, { color: k % 2 ? '#e2ca88' : '#cdb06c' });
  }
  for (const x of [-1.9, -0.65, 0.65, 1.9]) for (let k = 0; k < 4; k += 1) {
    const w = 0.2;
    const xx = x + (k % 2 ? 0.09 : -0.03);
    const yy = sag(x) - 0.14 - k * 0.17;
    paper.quad([[xx - w / 2, yy - 0.18, 0.03], [xx + w / 2, yy - 0.18, 0.03], [xx + w / 2, yy, 0.03], [xx - w / 2, yy, 0.03]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  }
}
