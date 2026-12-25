// 阿里山自己的東西：扭曲的巨大紅檜（樹瘤、樹洞、連在一起的兩棵、板根、青苔）、木造車站和月台、紅色小火車、木棧道、神木的圍欄和木牌、觀日台、玉山群峰的剪影、帝雉。
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3, type Matrix4, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp, type Plants } from '../build';
import type { Air } from '../clouds';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { DECK_END, LENGTH, PLAZA, TRACK, VIEW_S, WOODS, frameAt, groundAt, halfWidth, heightAt, nearest, rim, toWorld } from './alishanPath';

export type V3 = [number, number, number];
export interface Spot { x: number; z: number; r: number }

const LOG = '#a5764a';
const LOG2 = '#8d623c';
const DARK = '#6b4428';

// ── 貼圖 ──
// 紅檜的樹皮：紅褐色、一條一條又長又深的縱裂
export const cypressBark = (): Texture => tile(paint(64, 128, (c, r) => {
  px(c, '#c4a594', 0, 0, 64, 128);
  for (let x = 0; x < 64; x += 1) { const k = r(); if (k < 0.5) px(c, k < 0.14 ? '#94705e' : k < 0.3 ? '#ae8c7a' : '#d6bbaa', x, 0, 1, 128); }
  for (let i = 0; i < 260; i += 1) px(c, pick(['#a88472', '#dcc4b4', '#8a6656', '#b89684', '#e6d2c4'], r()), Math.floor(r() * 64), Math.floor(r() * 128) - 14, 1 + Math.floor(r() * 2), 12 + Math.floor(r() * 40));
  // 裂縫：深色、慢慢歪掉
  for (let i = 0; i < 17; i += 1) {
    let x = r() * 64;
    const y0 = Math.floor(r() * 128);
    const len = 30 + Math.floor(r() * 60);
    for (let k = 0; k < len; k += 1) { px(c, k % 7 ? '#6a4a3c' : '#563a2e', (Math.floor(x) + 64) % 64, (y0 + k) % 128, 1 + (k % 11 > 4 ? 1 : 0), 1); x += (r() - 0.5) * 0.7; }
  }
  for (let i = 0; i < 46; i += 1) px(c, pick(['#a3aa78', '#b7bb90'], r()), Math.floor(r() * 64), Math.floor(r() * 128), 1, 2 + Math.floor(r() * 3));
}, 2300));
// 檜木林的地面：厚厚的青苔、紅褐色的落葉和小枝
export const mossTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#56733f', 0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#64874a', '#719552'], ['#4a653a', '#435b36'], ['#6d5a40', '#7a6446'], ['#7da058', '#6d914c'], ['#5d4b37', '#6b5740']], r());
    for (let k = 0; k < 62; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 12 + 128) % 128, Math.floor(y + (r() + r() - 1) * 10 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 300; i += 1) px(c, pick(['#8a5f44', '#74503a', '#a07452', '#94a860'], r()), Math.floor(r() * 126), Math.floor(r() * 126), r() < 0.5 ? 3 : 1, r() < 0.5 ? 1 : 2);
}, 2301));
// 鐵軌旁的小路：踩硬的泥土和碎石
export const trailTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#9a836a', 0, 0, 128, 128);
  for (let i = 0; i < 2400; i += 1) px(c, pick(['#8a745d', '#ab957b', '#7c6853', '#b7a38a', '#92907f'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 60; i += 1) { const [x, y] = [Math.floor(r() * 124), Math.floor(r() * 124)]; px(c, '#b9b2a4', x, y, 3, 2); px(c, '#857e72', x, y + 2, 3, 1); }
  for (let i = 0; i < 40; i += 1) px(c, pick(['#6b8a4a', '#8a5f44'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 2302));
// 道碴：一顆一顆的碎石
export const ballastTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a8a298', 0, 0, 64, 64);
  for (let i = 0; i < 420; i += 1) { const [x, y] = [Math.floor(r() * 64), Math.floor(r() * 64)]; px(c, pick(['#c4beb4', '#b2aca2', '#d4cfc6', '#9a948a'], r()), x, y, 3, 2); px(c, '#7c766e', x, y + 2, 3, 1); }
}, 2303));
// 木板：一塊一塊直的，中間有縫
export const plankTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#ece2d6', 0, 0, 64, 64);
  for (let i = 0; i < 170; i += 1) px(c, pick(['#d8cab9', '#f8f0e6', '#cdbda9', '#e2d5c5'], r()), Math.floor(r() * 64), Math.floor(r() * 64) - 6, 1, 8 + Math.floor(r() * 26));
  for (let x = 0; x < 64; x += 8) { px(c, '#a08a74', x, 0, 1, 64); px(c, '#fbf5ec', x + 1, 0, 1, 64); }
  for (let i = 0; i < 9; i += 1) { const [x, y] = [Math.floor(r() * 60), Math.floor(r() * 60)]; px(c, '#b7a28c', x, y, 2, 2); }
}, 2304));
// 灰瓦
export const tileRoofTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  px(c, '#dfe2e8', 0, 0, 32, 32);
  for (let y = 0; y < 32; y += 8) { px(c, '#a2a8b4', 0, y, 32, 2); for (let x = (y / 8) % 2 ? 4 : 0; x < 32; x += 8) px(c, '#b2b8c4', x, y, 1, 8); }
  for (let i = 0; i < 60; i += 1) px(c, pick(['#c8ccd6', '#f0f2f6', '#b9c0a8'], r()), Math.floor(r() * 32), Math.floor(r() * 32), 2, 1);
}, 2305));
// 紅檜的葉子：扁扁的、一片一片往下垂的鱗葉
export const cypressTexture = (): Texture => cutout(paint(40, 32, (c, r) => {
  for (let i = 0; i < 46; i += 1) {
    let x = 20 + (r() + r() - 1) * 15;
    let y = 3 + r() * 13;
    const dir = x < 20 ? -1 : 1;
    const tone = Math.min(0.99, r() * 0.5 + (i / 46) * 0.5);
    for (let k = 0; k < 7 + r() * 5; k += 1) {
      px(c, pick(['#27463a', '#335a42', '#43704a', '#578654', '#74a062'], tone), Math.floor(x), Math.floor(y), 2, 2);
      if (k % 2) { px(c, pick(['#2e5240', '#4a7a50'], r()), Math.floor(x) - 1, Math.floor(y) + 1, 1, 2); px(c, pick(['#2e5240', '#64905a'], r()), Math.floor(x) + 2, Math.floor(y) + 1, 1, 2); }
      x += dir * r() * 1.3;
      y += 0.8 + r() * 0.9;
      if (y > 29) break;
    }
  }
}, 2306));
export const cherryTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 96; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 14;
    const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d)];
    px(c, pick(['#e58aae', '#f2a4c0', '#f8bcd2', '#fcd4e2', '#fff0f5'], Math.min(0.99, (i / 96) * 0.7 + r() * 0.3)), x, y, 2, 2);
    if (r() < 0.2) px(c, '#c8557e', x, y);
  }
}, 2307));
// 遠處的檜木（一整棵的剪影，左右兩種）
const cardTexture = (): Texture => cutout(paint(96, 128, (c, r) => {
  for (const [ox, seed] of [[0, 0], [48, 1]] as const) {
    px(c, '#5a4438', ox + 22, 14, 3, 114);
    px(c, '#7a5f4e', ox + 22, 30, 1, 98);
    const n = seed ? 12 : 15;
    for (let k = 0; k < n; k += 1) {
      const y = 6 + (k / n) * (seed ? 74 : 92);
      const half = 3 + (k / n) * 17 * (0.65 + r() * 0.5);
      for (let i = 0; i < half * 5; i += 1) {
        const u = (r() + r() - 1) * half;
        px(c, pick(['#24423a', '#2f5444', '#3d684e', '#4f7c56'], r() * 0.8 + (u < 0 ? 0.2 : 0)), Math.floor(ox + 23 + u), Math.floor(y + Math.abs(u) * 0.35 + r() * 5), 2, 2);
      }
    }
  }
}, 2308));

// ── 字：站牌、車站的匾、車身、神木牌、路標 ──
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const SIGNS = { name: [0, 0, 256, 128], gable: [256, 0, 160, 40], car: [256, 40, 224, 32], sacred: [0, 128, 64, 128], trail: [256, 72, 160, 40], tree: [256, 112, 160, 40], view: [256, 152, 160, 40], plate: [256, 192, 64, 32], info: [80, 136, 160, 96], time: [336, 192, 96, 64] } as const;
export type SignName = keyof typeof SIGNS;
export const signTexture = (): Texture => cutout(paint(512, 256, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const write = (text: string, x: number, y: number, size: number, color: string, gap = size * 1.08) => { c.fillStyle = color; c.font = `900 ${size}px ${SERIF}`; [...text].forEach((ch, i) => c.fillText(ch, x + (i - (text.length - 1) / 2) * gap, y)); };
  const word = (text: string, x: number, y: number, size: number, color: string) => { c.fillStyle = color; c.font = `700 ${size}px ${SERIF}`; c.fillText(text, x, y); };
  // 站牌：白底黑字，下面是前後站
  px(c, '#f8f4e8', 0, 0, 256, 128);
  px(c, '#2f6a4a', 0, 90, 256, 38);
  px(c, '#2f6a4a', 0, 0, 256, 6);
  write('阿里山', 128, 38, 50, '#1c1a18', 66);
  word('ALISHAN', 128, 76, 17, '#3a3632');
  write('神木', 36, 109, 20, '#fff8e6');
  write('沼平', 220, 109, 20, '#fff8e6');
  word('海拔 2216 公尺', 128, 109, 15, '#e6f0d8');
  px(c, '#e03a2a', 70, 100, 6, 18); px(c, '#e03a2a', 180, 100, 6, 18);
  const wood = (k: SignName, bg: string) => { const [x, y, w, h] = SIGNS[k]; px(c, bg, x, y, w, h); for (let i = 0; i < 26; i += 1) px(c, i % 2 ? 'rgba(60,30,10,0.14)' : 'rgba(255,230,190,0.12)', x + ((i * 37) % w), y + ((i * 11) % h), Math.min(30, w - ((i * 37) % w)), 1); };
  wood('gable', '#f4ecd8');
  write('阿里山車站', 336, 21, 25, '#2a211c', 29);
  write('阿里山森林鐵路', 368, 57, 24, '#fbeecb', 30);
  wood('sacred', '#7a4f30');
  ['香', '林', '神', '木'].forEach((ch, i) => { c.fillStyle = '#fff3d2'; c.font = `900 22px ${SERIF}`; c.fillText(ch, 38, 147 + i * 30); });
  ['紅', '檜', '樹', '齡', '兩', '千', '餘', '年'].forEach((ch, i) => { c.fillStyle = '#f0d8a4'; c.font = `700 10px ${SERIF}`; c.fillText(ch, 14, 146 + i * 13); });
  wood('trail', '#6b4428'); write('巨木棧道', 336, 93, 25, '#fff3d2', 31);
  wood('tree', '#6b4428'); write('神木', 318, 133, 25, '#fff3d2', 32); word('→', 384, 131, 26, '#ffd98a');
  wood('view', '#6b4428'); write('觀日台', 336, 173, 27, '#fff3d2', 38);
  px(c, '#f6e9c6', 256, 192, 64, 32); write('28', 288, 209, 25, '#8a1a20', 18);
  wood('info', '#f2e8cf'); write('森林鐵路', 160, 156, 20, '#7a2a1c', 24);
  for (let i = 0; i < 5; i += 1) px(c, i % 2 ? '#8a7a64' : '#a4947c', 96, 174 + i * 10, 128 - ((i * 23) % 40), 3);
  px(c, '#f8f4e8', 336, 192, 96, 64); write('時刻表', 384, 204, 15, '#2a211c', 17);
  for (let i = 0; i < 4; i += 1) { px(c, '#b8ae9c', 344, 216 + i * 9, 80, 1); px(c, '#3a3632', 346, 219 + i * 9, 18, 4); px(c, '#b0301e', 372, 219 + i * 9, 24, 4); px(c, '#3a3632', 404, 219 + i * 9, 16, 4); }
  const img = c.getImageData(0, 0, 512, 256);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 110 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 1));
const signUv = (k: SignName): [number, number][] => { const [x, y, w, h] = SIGNS[k]; const [u0, u1, v0, v1] = [x / 512, (x + w) / 512, 1 - (y + h) / 256, 1 - y / 256]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };

// ── 一起移動的一組網格 ──
export class Parts {
  wood = new Geo(1.2);
  // 直的木板牆、甲板
  plank = new Geo(0.5);
  stone = new Geo(0.62);
  roof = new Geo(0.8);
  sign = new Geo();
  // 沒有貼圖的（油漆、小東西）
  paint = new Geo();
  // 窗、燈：晚上發亮
  glow = new Geo();
  lamp = new Geo();
  private all = [this.wood, this.plank, this.stone, this.roof, this.sign, this.paint, this.glow, this.lamp];
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  // 站到路上 s、lat；turn 0 面向起點、+π/2 面向右邊
  on(s: number, lat: number, turn = 0, y = heightAt(s)): this { const f = frameAt(s); const p = toWorld(s, lat); return this.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz) + turn); }
  get m(): Matrix4 { return this.wood.m; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  board(k: SignName, x: number, y: number, z: number, w: number, both = false): void {
    const [, , sw, sh] = SIGNS[k];
    const h = (w * sh) / sw;
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], signUv(k), ['#ffffff'], [1]);
    if (both) this.sign.quad([[x + w / 2, y - h / 2, z - 0.1], [x - w / 2, y - h / 2, z - 0.1], [x - w / 2, y + h / 2, z - 0.1], [x + w / 2, y + h / 2, z - 0.1]], signUv(k), ['#ffffff'], [1]);
  }
}
// 兩點之間的一根圓木
export function pole(g: Geo, a: Vector3, b: Vector3, r: number, color: string, n = 6): void {
  const d = b.clone().sub(a);
  const len = d.length();
  g.at(a.x, a.y, a.z, Math.atan2(d.x, d.z), Math.acos(Math.min(1, Math.max(-1, d.y / len))));
  g.cyl(0, 0, 0, r, r, len, n, color, 0.9);
}

// ── 可以彎、可以凹的網格（樹幹、樹根）：一圈一圈的點，法線是平滑的 ──
const tmpC = new Color();
export class Loft {
  private pos: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  private seams: [number, number][] = [];
  // rows 圈、每圈 n 格；at 回傳位置、貼圖座標、顏色、明暗
  skin(rows: number, n: number, at: (i: number, k: number) => { p: V3; uv: [number, number]; c: Color; s: number }): void {
    const base = this.pos.length / 3;
    for (let k = 0; k <= rows; k += 1) {
      for (let i = 0; i <= n; i += 1) {
        const q = at(i, k);
        this.pos.push(...q.p);
        this.uv.push(...q.uv);
        this.col.push(q.c.r * q.s, q.c.g * q.s, q.c.b * q.s);
        if (i < n && k < rows) { const a = base + k * (n + 1) + i; this.idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
      }
      this.seams.push([base + k * (n + 1), base + k * (n + 1) + n]);
    }
  }
  // 沿著一串點的管子：樹根、樹枝、倒木
  tube(pts: readonly Vector3[], radius: (t: number) => number, n: number, color: (t: number, up: number) => string, wob = 0): void {
    const rows = pts.length - 1;
    const cols = Array.from({ length: rows + 1 }, (_, k) => {
      const dir = pts[Math.min(rows, k + 1)]!.clone().sub(pts[Math.max(0, k - 1)]!).normalize();
      const u = new Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)).normalize();
      return { u, v: new Vector3().crossVectors(u, dir) };
    });
    this.skin(rows, n, (i, k) => {
      const a = (i / n) * Math.PI * 2;
      const t = k / rows;
      const { u, v } = cols[k]!;
      const r = radius(t) * (1 + wob * Math.sin(a * 3 + k * 1.3));
      const o = u.clone().multiplyScalar(Math.sin(a) * r).addScaledVector(v, Math.cos(a) * r);
      const p = pts[k]!;
      return { p: [p.x + o.x, p.y + o.y, p.z + o.z], uv: [(i / n) * 0.5, k * 0.35], c: tmpC.set(color(t, o.y / Math.max(0.001, r))), s: 0.72 + 0.28 * (o.y / Math.max(0.001, r)) };
    });
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    // 頭尾接起來的那條縫：兩邊的法線取平均
    const nor = g.getAttribute('normal');
    for (const [a, b] of this.seams) {
      const v = new Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
      nor.setXYZ(a, v.x, v.y, v.z);
      nor.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  }
}

// ── 紅檜 ──
export interface Giant {
  x: number; z: number; R: number; H: number; seed: number;
  // 往哪裡歪（每公尺）、扭多少、樹洞朝哪邊（弧度，0 是 +z）
  lean?: [number, number]; twist?: number; hollow?: number; seg?: number; rows?: number; lobes?: number;
}
const BARK = ['#b99484', '#ab8677', '#c2a090', '#a48172'].map((x) => new Color(x));
const MOSS = ['#7fa045', '#94b256', '#6b8c3c'].map((x) => new Color(x));
const HOLE = new Color('#2a1b14');
export function trunk(L: Loft, t: Giant, y: number): void {
  const r = seeded(t.seed);
  const [n, rows, m] = [t.seg ?? 40, t.rows ?? 18, t.lobes ?? 6 + Math.floor(r() * 3)];
  const [p1, p2, p3, side] = [r() * 6, r() * 6, r() * 6, r() * 6];
  const tw = t.twist ?? 0.05 + r() * 0.07;
  const [lx, lz] = t.lean ?? [(r() - 0.5) * 0.04, (r() - 0.5) * 0.04];
  const around = Math.max(2, Math.round((2 * Math.PI * t.R) / 2.2));
  const burls = Array.from({ length: 4 }, () => ({ a: r() * Math.PI * 2, h: 1.4 + r() * 7, k: 0.14 + r() * 0.2, w: 0.35 + r() * 0.3 }));
  const bark = pick(BARK, r());
  const moss = pick(MOSS, r());
  const c = new Color();
  const [cx, cz] = [Math.sin(p1) * 0.22 * t.R, Math.cos(p1) * 0.22 * t.R];
  L.skin(rows, n, (i, k) => {
    const h = t.H * (k / rows) ** 1.85;
    const a = ((i % n) / n) * Math.PI * 2;
    const b = a + tw * h;
    const foot = Math.exp(-h / (0.55 + 0.42 * t.R));
    const rib = 0.5 + 0.5 * Math.cos(m * b + p1 + 0.8 * Math.sin(b * 2 + p2));
    const lump = noise(Math.cos(a) * 1.7 + t.seed, Math.sin(a) * 1.7 + h * 0.33);
    let rad = t.R * (1 - (0.42 * h) / t.H) * (1 + 0.62 * foot + 0.16 * Math.exp(-h / 4)) * (1 + (0.12 + 0.36 * foot) * (rib * 2 - 1) * 0.8 + 0.035 * Math.cos((2 * m + 3) * b + p3) + 0.09 * lump);
    for (const q of burls) { const da = Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)); rad += t.R * q.k * Math.exp(-((da / q.w) ** 2) - ((h - q.h) / (0.5 * t.R + 0.2)) ** 2); }
    // 樹洞：下寬上尖，凹進去、裡面是暗的
    let hole = 0;
    if (t.hollow !== undefined) {
      const top = 1.9 + t.R * 0.9;
      const da = Math.abs(Math.atan2(Math.sin(a - t.hollow), Math.cos(a - t.hollow)));
      const wide = 0.56 * Math.max(0, 1 - (h / top) ** 1.6);
      hole = h < top ? smooth(wide + 0.1, wide - 0.08, da) : 0;
      rad *= 1 - 0.68 * hole;
    }
    const green = Math.min(1, Math.max(0, foot * 1.1 + 0.55 * Math.exp(-h / 5) * (0.5 + 0.5 * Math.cos(a - side)) + noise(a * 2 + t.seed, h * 0.5) * 0.35 - 0.12));
    c.copy(bark).lerp(moss, green).lerp(HOLE, hole * 0.94);
    return {
      p: [t.x + Math.sin(a) * rad + lx * h + cx * Math.sin(h * 0.16), y + h, t.z + Math.cos(a) * rad + lz * h + cz * Math.sin(h * 0.16)],
      uv: [(i / n) * around, h / 4.4 + tw * 0.4 * a],
      c, s: (0.42 + 0.62 * rib ** 0.8) * (0.62 + 0.38 * Math.min(1, h / 0.9)),
    };
  });
}
// 板根：從樹幹往外爬、貼著地面慢慢鑽進土裡
function roots(L: Loft, t: Giant, r: () => number, count: number): void {
  const p0 = r() * 6;
  for (let k = 0; k < count; k += 1) {
    const a0 = p0 + (k / count) * Math.PI * 2 + (r() - 0.5) * 0.4;
    if (t.hollow !== undefined && Math.cos(a0 - t.hollow) > 0.75) continue;
    const reach = t.R * (1.5 + r() * 1.3) + 0.5;
    const thick = 0.1 * t.R + 0.09 + r() * 0.07;
    const pts: Vector3[] = [];
    const N = 7;
    let a = a0;
    let [x, z] = [t.x + Math.sin(a) * t.R * 0.5, t.z + Math.cos(a) * t.R * 0.5];
    for (let i = 0; i <= N; i += 1) {
      const u = i / N;
      const q = nearest(x, z);
      if (i > 1 && q.dist < halfWidth(q.s) + 0.3) break;
      pts.push(new Vector3(x, groundAt(x, z, q) + 0.42 * t.R * (1 - u) ** 2.4 + thick * (0.55 - 0.9 * u), z));
      a += (r() - 0.5) * 0.36;
      x += Math.sin(a) * (reach / N);
      z += Math.cos(a) * (reach / N);
    }
    if (pts.length > 3) L.tube(pts, (u) => thick * 1.25 * Math.max(0.03, 1 - u ** 2.2), 7, (u, up) => (up > 0.1 ? (u < 0.3 ? '#a09c74' : '#7c9850') : '#8f6f60'), 0.03);
  }
}
const LEAF = ['#ffffff', '#e8f4e0', '#d2e6d0', '#c2dac8'];
// 樹枝和一層一層扁扁的葉子
function branches(L: Loft, leaf: Geo, t: Giant, y: number, r: () => number, from: number, count: number, reach: number, dense = 1): void {
  const [lx, lz] = t.lean ?? [0, 0];
  for (let k = 0; k < count; k += 1) {
    const h = from + (t.H * 0.97 - from) * ((k + r() * 0.6) / count);
    const a = k * 2.4 + r();
    const len = reach * (1.15 - (0.75 * (h - from)) / (t.H - from)) * (0.75 + r() * 0.5);
    const rad = t.R * (1 - (0.42 * h) / t.H) * 0.8;
    const p0 = new Vector3(t.x + lx * h + Math.sin(a) * rad, y + h, t.z + lz * h + Math.cos(a) * rad);
    const dir = new Vector3(Math.sin(a), 0, Math.cos(a));
    const pts = [0, 0.35, 0.7, 1].map((u) => p0.clone().addScaledVector(dir, len * u).add(new Vector3(0, len * (0.42 * u - 0.5 * u * u), 0)));
    L.tube(pts, (u) => (0.07 + 0.09 * t.R) * (1 - 0.7 * u), t.R > 0.75 ? 5 : 3, () => '#a87c62');
    for (const [u, w] of [[1, 1], [0.62, 0.85]] as const) {
      const q = p0.clone().addScaledVector(dir, len * u);
      blob(leaf, { x: q.x, y: q.y + len * (0.42 * u - 0.5 * u * u) + 0.1, z: q.z, rx: len * 0.44 * w + 0.5, ry: 0.55 + len * 0.08, n: Math.round((9 + len * 2) * w * dense), size: 1.5 + len * 0.16, tones: LEAF }, r, 0.3);
    }
  }
}

// 路邊的巨木：[s, lat, 半徑, 高, 種子, 樣子]
type Row = [number, number, number, number, number, ('hollow' | 'twin' | 'twist')?];
const GIANTS: Row[] = [
  [31.5, -5.4, 1.05, 25, 11], [37.5, -4.9, 1.45, 30, 12, 'twist'], [46.6, 4.6, 1.5, 30, 14, 'hollow'], [45.5, -4.7, 1.35, 29, 13], [51.5, 4.9, 1.2, 27, 24],
  [57.8, 5.4, 1.35, 31, 15, 'twin'], [64.2, 4.5, 1.45, 30, 17, 'twist'], [65.2, -6.4, 1.5, 31, 16], [51, -6.4, 1.2, 28, 18, 'hollow'], [71.4, 6.2, 1.6, 32, 19],
  [53.5, 10.8, 1.5, 30, 20], [61, 12.2, 1.7, 32, 21, 'hollow'], [42.6, -10.6, 1.5, 30, 22], [55.8, -11.5, 1.4, 30, 23], [67.5, 12.5, 1.5, 31, 25], [66, -11.8, 1.5, 31, 26], [72.4, -14.5, 1.35, 30, 27],
  [85.2, 4.8, 1.3, 29, 28, 'twist'], [83.8, -5.4, 1.45, 30, 29], [89.6, -5.3, 1.15, 26, 30], [90.4, 5.6, 1.2, 26, 31], [80.5, -11.6, 1.3, 29, 32], [36, -11.5, 1.2, 27, 33], [48.5, 11, 1.25, 28, 34],
];
export const SACRED: Giant = { x: -6.4, z: -65.4, R: 2.95, H: 36, seed: 2300, seg: 84, rows: 30, lobes: 9, twist: 0.045, lean: [0.012, 0.01], hollow: 0.95 };
// 月台後面、鐵軌對面幾棵
const EXTRA: [number, number, number, number, number][] = [[8.6, 10, 1.1, 26, 41], [9.2, -6, 1.25, 28, 42], [-13.4, -4.5, 1.2, 27, 43], [10.4, 25, 1, 24, 44], [-12.8, 23.5, 1.1, 25, 45], [-15.6, 9, 1.2, 27, 46], [13.6, 2, 1.3, 29, 47], [7.6, -15.5, 1.1, 27, 48], [12.6, -24, 1.4, 30, 49], [2.4, -27.6, 1.15, 28, 50]];

export function giants(): Spot[] {
  const out = GIANTS.map(([s, lat, R]) => ({ ...toWorld(s, lat), r: R }));
  return [...out, ...EXTRA.map(([x, z, R]) => ({ x, z, r: R })), { x: SACRED.x, z: SACRED.z, r: SACRED.R }];
}

export function forest(L: Loft, leaf: Geo, blossom: Geo, card: Geo, p: Plants, blocked: readonly Spot[], mobile: boolean): Spot[] {
  const r = seeded(2216);
  const low = (x: number, z: number, R: number) => Math.min(...[0, 1.6, 3.1, 4.7].map((a) => groundAt(x + Math.sin(a) * R * 1.3, z + Math.cos(a) * R * 1.3))) - 0.25;
  const taken: Spot[] = [...blocked];
  const put = (g: Giant, from: number, count: number, reach: number, rootN: number) => {
    const y = low(g.x, g.z, g.R);
    trunk(L, g, y);
    roots(L, g, r, rootN);
    branches(L, leaf, g, y, r, from, count, reach);
    taken.push({ x: g.x, z: g.z, r: g.R * 1.75 });
  };
  for (const [s, lat, R, H, seed, kind] of GIANTS) {
    const q = toWorld(s, lat);
    const f = frameAt(s);
    // 樹洞朝著路
    const hollow = kind === 'hollow' ? Math.atan2(f.tz * lat, -f.tx * lat) + (lat > 0 ? 0.35 : -0.35) : undefined;
    const near = Math.abs(lat) < 8;
    if (kind === 'twin') {
      // 兩棵連在一起：底下合成一棵，上面分開
      const [ux, uz] = [f.tx, f.tz];
      put({ x: q.x - ux * R * 0.72, z: q.z - uz * R * 0.72, R, H, seed, lean: [-ux * 0.045, -uz * 0.045], seg: 48, rows: 20 }, 9, 7, 3.6, 5);
      put({ x: q.x + ux * R * 0.72, z: q.z + uz * R * 0.72, R: R * 0.9, H: H - 3, seed: seed + 100, lean: [ux * 0.06, uz * 0.06], seg: 48, rows: 20 }, 8, 7, 3.6, 5);
    } else put({ x: q.x, z: q.z, R, H, seed, ...(hollow === undefined ? {} : { hollow }), ...(kind === 'twist' ? { twist: 0.2 } : {}), seg: near ? 52 : 30, rows: near ? 22 : 14 }, 8 + r() * 3, 8, 3.6, near ? 8 : 4);
  }
  for (const [x, z, R, H, seed] of EXTRA) put({ x, z, R, H, seed, seg: 34, rows: 16 }, 6.5 + r() * 2, 9, 3.8, 5);
  {
    // 神木：底下很粗、上面斷過好幾次，枝葉稀稀的
    const y = low(SACRED.x, SACRED.z, SACRED.R);
    trunk(L, SACRED, y);
    roots(L, SACRED, r, 13);
    branches(L, leaf, SACRED, y, r, 11, 13, 5.4);
    taken.push({ x: SACRED.x, z: SACRED.z, r: SACRED.R * 2 });
  }
  // 鐵路開進去的深處也要有樹（搭車才看得到）
  const far = seeded(88);
  const free = (x: number, z: number, rr: number) => taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + rr) ** 2);
  // 房子、桌子、月台佔的地方；觀日台前面要空著
  const kept = (x: number, z: number, pad: number) => (x < 3 + pad && x > -10.6 - pad && z > -8 && z < 27) || TRACK.nearest(x, z).dist < 2 + pad;
  const view = (x: number, z: number) => x < -24 && Math.abs(z + 57) < 9 + Math.max(0, -26 - x) * 0.95;
  // 中等的樹：柱子一樣站在霧裡
  for (let i = 0; i < 1100; i += 1) {
    const [x, z] = [-40 + r() * 92, 60 - r() * 150];
    const n = nearest(x, z);
    const R = 0.28 + r() * 0.42;
    if (n.dist < halfWidth(n.s) + 2.6 || kept(x, z, 1.4) || view(x, z) || !free(x, z, 1.9) || x < rim(z) + 0.5) continue;
    const H = 16 + r() * 9;
    const g: Giant = { x, z, R, H, seed: 500 + i, seg: 10, rows: 8, lobes: 4 };
    const y = groundAt(x, z, n) - 0.25;
    trunk(L, g, y);
    branches(L, leaf, g, y, r, 4.5 + r() * 3.5, mobile ? 5 : 7, 2.6, mobile ? 0.7 : 0.8);
    taken.push({ x, z, r: 1.1 });
  }
  for (let i = 0; i < 420; i += 1) {
    const [x, z] = [50 + far() * 42, -30 - far() * 50];
    const near = TRACK.nearest(x, z).dist;
    if (near < 2.6 || near > 24 || !free(x, z, near < 7 ? 1.6 : 1.9)) continue;
    const R = 0.4 + far() * 0.75;
    const g: Giant = { x, z, R, H: 18 + far() * 9, seed: 1700 + i, seg: 10, rows: 8, lobes: 4 };
    const y = groundAt(x, z) - 0.25;
    trunk(L, g, y);
    branches(L, leaf, g, y, far, 4.5 + far() * 3.5, mobile ? 4 : 6, 2.6, mobile ? 0.7 : 0.8);
    taken.push({ x, z, r: 1.1 });
  }
  // 更遠的一圈：整棵的剪影
  for (let i = 0; i < 1500; i += 1) {
    const [x, z] = [-46 + r() * 116, 64 - r() * 174];
    const n = nearest(x, z);
    if (n.dist < 15 || kept(x, z, 2.5) || view(x, z) || !free(x, z, 0.7) || x < rim(z) + 0.4) continue;
    const h = 13 + r() * 10;
    const w = h * 0.375;
    const y = groundAt(x, z, n) - 0.4;
    const [u, a0] = [r() < 0.5 ? 0 : 0.5, r() * 3];
    const tone = pick(['#ffffff', '#dfeadf', '#c8dcd0', '#eef2dc'], r());
    for (const a of [a0, a0 + Math.PI / 2]) {
      const [dx, dz] = [(Math.cos(a) * w) / 2, (Math.sin(a) * w) / 2];
      card.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz]], [[u, 0], [u + 0.5, 0], [u + 0.5, 1], [u, 1]], [tone], [0.7, 0.7, 1, 1], [0, 1, 0], true);
    }
    taken.push({ x, z, r: 0.7 });
  }
  // 觀日台兩邊的樹：站在懸崖邊，把雲海框起來
  for (const [x, z, H] of [[-33.5, -47.4, 10.5], [-36.8, -45.2, 8.6], [-30.6, -44.4, 13], [-34.4, -67.4, 11], [-31, -69.6, 13.5], [-37.4, -70, 8], [-26.6, -46.6, 14], [-26.4, -68, 14.5]] as const) {
    const g: Giant = { x, z, R: 0.24 + H * 0.012, H, seed: Math.round(900 + x * 3 + z), seg: 10, rows: 8, lobes: 4, lean: [-0.03, 0] };
    const y = groundAt(x, z) - 0.4;
    trunk(L, g, y);
    branches(L, leaf, g, y, r, 1.6, 13, 2.5, 1.1);
  }
  // 山櫻花：月台兩頭
  for (const [x, z, H, sp] of [[-8.6, -8.6, 4.8, 2.2], [7.8, 17.6, 5.2, 2.3], [-7.6, 26.6, 5, 2.2], [8.2, -2, 4.6, 2]] as const) {
    const y = groundAt(x, z) - 0.15;
    const fork = new Vector3(x + 0.2, y + H * 0.36, z);
    limb(p.bark, new Vector3(x, y, z), fork, 0.17, 0.12, '#8a7468');
    for (let k = 0; k < 6; k += 1) {
      const a = k * 1.05 + r();
      const q = new Vector3(fork.x + Math.cos(a) * sp * 0.62, y + H * (0.62 + r() * 0.26), fork.z + Math.sin(a) * sp * 0.62);
      limb(p.bark, fork, q, 0.07, 0.03, '#8a7468');
      blob(blossom, { x: q.x, y: q.y, z: q.z, rx: sp * 0.5, ry: sp * 0.36, n: 24, size: 0.95, tones: ['#ffffff', '#fff0f4', '#ffe0ea'] }, r, 0.35);
    }
    taken.push({ x, z, r: 1.4 });
  }
  // 灌木、小樹
  const tones = ['#ffffff', '#e4f2d8', '#cfe4cc'];
  for (let i = 0; i < (mobile ? 420 : 620); i += 1) {
    const s = -4 + r() * (LENGTH + 2);
    const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 1.7 + r() ** 1.4 * 15));
    const n = nearest(q.x, q.z);
    const rad = 0.4 + r() * 0.75;
    if (n.dist < halfWidth(n.s) + rad + 0.5 || kept(q.x, q.z, rad * 0.6) || !free(q.x, q.z, rad * 0.7) || (n.s > WOODS.to && q.x < -31 && Math.abs(q.z + 57) < 9)) continue;
    const flat = view(q.x, q.z) ? 0.55 : 0.85;
    blob(p.green, { x: q.x, y: groundAt(q.x, q.z, n) + rad * 0.35 * flat, z: q.z, rx: rad, ry: rad * flat, n: 13, size: rad * 1.3, tones }, r, 0.5);
    taken.push({ x: q.x, z: q.z, r: rad * 0.6 });
  }
  // 蕨類：路邊、樹根旁一大叢一大叢的；草
  const fernTones = ['#ffffff', '#e4f6d0', '#cfeac4', '#f2ffe0'];
  for (let i = 0; i < (mobile ? 2600 : 4200); i += 1) {
    const s = -4 + r() * (LENGTH + 4);
    const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.25 + r() ** 1.7 * 12));
    const n = nearest(q.x, q.z);
    if (n.dist < halfWidth(n.s) + 0.2 || kept(q.x, q.z, -0.35) || q.x < rim(q.z) - 3) continue;
    const y = groundAt(q.x, q.z, n) - 0.05;
    const wild = n.s > 27 && n.s < 97;
    if (wild ? r() < 0.62 : r() < 0.2) { const w = 0.6 + r() * 0.8; tuft(p.fern, r, q.x, y, q.z, w, w * 0.62, pick(fernTones, r()), 3); } else tuft(p.grass, r, q.x, y, q.z, 0.45 + r() * 0.4, 0.16 + r() * (n.s > 92 ? 0.55 : 0.28), pick(n.s > 92 ? ['#fff4c8', '#f4e8b0', '#e8f0c0'] : ['#ffffff', '#dff0c0', '#cfe4b0'], r()), 2);
  }
  // 大樹腳邊的蕨
  for (const g of giants()) for (let k = 0; k < 14; k += 1) {
    const a = r() * 6.3;
    const d = g.r * (1.45 + r() * 0.8);
    const [x, z] = [g.x + Math.sin(a) * d, g.z + Math.cos(a) * d];
    const n = nearest(x, z);
    if (n.dist < halfWidth(n.s) + 0.3 || kept(x, z, -0.3)) continue;
    const w = 0.7 + r() * 0.8;
    tuft(p.fern, r, x, groundAt(x, z, n) - 0.04, z, w, w * 0.66, pick(fernTones, r()), 3);
  }
  // 倒木（長滿青苔和蕨）、伐木留下的大樹頭
  for (const [s, lat, a, len, rad] of [[41.2, -4.4, 0.5, 6.4, 0.42], [55, -4.6, 1.15, 5.4, 0.36], [66.4, 4.2, 0.2, 5, 0.34], [86.8, 4.6, 1.4, 5.6, 0.4]] as const) {
    const q = toWorld(s, lat);
    const f = frameAt(s);
    const ang = Math.atan2(f.tx, f.tz) + a;
    const pts = Array.from({ length: 8 }, (_, i) => { const u = (i / 7 - 0.5) * len; const [x, z] = [q.x + Math.sin(ang) * u, q.z + Math.cos(ang) * u]; return new Vector3(x, groundAt(x, z) + rad * 0.7, z); }).filter((v) => { const n = nearest(v.x, v.z); return n.dist > halfWidth(n.s) + rad + 0.2; });
    if (pts.length < 3) continue;
    L.tube([pts[0]!.clone(), ...pts, pts[pts.length - 1]!.clone()], (u) => (u < 0.02 || u > 0.98 ? 0.02 : rad * (1 - 0.2 * u)), 11, (_u, up) => (up > 0.25 ? '#8fae50' : '#a57a60'), 0.08);
    for (let k = 0; k < 9; k += 1) { const v = pts[Math.floor(r() * pts.length)]!; tuft(p.fern, r, v.x + (r() - 0.5) * 0.3, v.y + rad * 0.8, v.z + (r() - 0.5) * 0.3, 0.55, 0.36, pick(fernTones, r()), 3); }
  }
  for (const [s, lat, R] of [[33.6, -3.6, 0.72], [49.4, -3.9, 0.9]] as const) {
    const q = toWorld(s, lat);
    const y = low(q.x, q.z, R);
    trunk(L, { ...q, R, H: 1.25, seed: 700 + s, seg: 26, rows: 6 }, y);
    const top = [0.96, 0.72, 0.46, 0.2];
    top.forEach((k, i) => { p.bark.at(q.x, y + 1.22 + i * 0.004, q.z); p.bark.cyl(0, 0, 0, R * k * 0.62, R * k * 0.6, 0.02, 14, i % 2 ? '#d9b48c' : '#e8c8a0', 1, i % 2 ? '#d9b48c' : '#e8c8a0'); });
    blob(p.green, { x: q.x + 0.2, y: y + 1.6, z: q.z, rx: 0.42, ry: 0.4, n: 12, size: 0.5, tones }, r, 0.4);
  }
  return taken;
}
export const cards = (kit: Kit) => kit.lambert(cardTexture(), { alphaTest: 0.5, side: DoubleSide });

// ── 月台、車站 ──
export const TABLES = [16.4, 21.4] as const;
const REST = { from: 14.2, to: 24.2, lat: -7.2 };
export function platform(t: Parts, lampsAt: Lamp[], solid: Spot[]): void {
  const r = seeded(1912);
  // 甲板：一塊一塊橫的木板；中間有休息區的那一段比較寬
  for (let s = -8; s < DECK_END; s += 0.36) {
    const wide = s > REST.from && s < REST.to;
    const [l, e] = [wide ? REST.lat : -4.7, 2.5];
    const f = frameAt(s + 0.18);
    t.wood.at(f.x, 0, f.z, Math.atan2(-f.tx, -f.tz));
    const cut = l + 1.4 + r() * 3.4;
    for (const [a, b] of [[l, cut], [cut, e]] as const) t.wood.box((a + b) / 2, -0.045 + r() * 0.008, 0, b - a - 0.015, 0.09, 0.345, { color: pick(['#a27e5e', '#ae8a68', '#967253', '#b79474', '#9b7a5c'], r()), along: true, noBottom: true });
  }
  const edge = (s0: number, s1: number, lat: number, h: number, w: number, y: number, color: string) => { const m = (s0 + s1) / 2; t.on(m, lat, 0, 0); t.wood.box(0, y, 0, w, h, s1 - s0, { color }); };
  // 靠鐵軌的邊：白線、粗樑、柱子
  edge(-8, DECK_END, 2.52, 0.24, 0.16, -0.12, '#7a5a42');
  edge(-8, DECK_END, 2.24, 0.012, 0.16, 0.006, '#f2ead4');
  for (let s = -7.6; s < DECK_END; s += 1.9) { t.on(s, 2.46, 0, 0); t.wood.box(0, -0.5, 0, 0.2, 0.8, 0.2, { color: '#5f4636', ao: 0.6 }); t.on(s, -4.6, 0, 0); if (s < REST.from || s > REST.to) t.wood.box(0, -0.4, 0, 0.18, 0.7, 0.18, { color: '#5f4636', ao: 0.6 }); }
  edge(-8, REST.from, -4.7, 0.22, 0.12, -0.12, '#7a5a42');
  edge(REST.to, DECK_END, -4.7, 0.22, 0.12, -0.12, '#7a5a42');
  edge(REST.from, REST.to, REST.lat, 0.5, 0.12, -0.27, '#7a5a42');
  // 走下月台的斜坡
  for (let s = DECK_END; s < 29.2; s += 0.36) { t.on(s + 0.18, 0, 0); t.wood.box(0, -0.05, 0, 3.6, 0.1, 0.345, { color: pick(['#a27e5e', '#ae8a68', '#967253'], r()), along: true, noBottom: true }); }
  // 休息區的圍欄（後面和兩邊）
  const rail = (pts: [number, number][]) => fence(t, pts.map(([s, lat]) => { const q = toWorld(s, lat); return new Vector3(q.x, 0, q.z); }), 0.95);
  rail([[REST.from + 0.2, -4.9], [REST.from + 0.2, REST.lat + 0.15], [REST.to - 0.2, REST.lat + 0.15], [REST.to - 0.2, -4.75], [DECK_END, -4.55]]);
  rail([[-7.8, 2.2], [-7.8, -4.5], [3.6, -4.5]]);

  // 車站：原木色的牆、灰瓦、中間的山牆和站名；正面朝鐵軌
  const [S, W, D, H] = [9.1, 8.6, 4.2, 2.75];
  const wall = '#c99560';
  t.on(S, -5, Math.PI / 2, 0);
  t.stone.box(0, -0.3, -D / 2, W + 0.3, 0.8, D + 0.3, { color: '#a9a296', ao: 0.6 });
  t.plank.box(0, H / 2 + 0.05, -D / 2, W, H, D, { color: wall, ao: 0.75, noBottom: true });
  const frame = (x: number, y: number, z: number, w: number, h: number) => t.wood.box(x, y, z, w, h, 0.1, { color: DARK, along: w > h });
  for (const x of [-W / 2, -2.55, -1.05, 1.05, 2.55, W / 2]) frame(x, H / 2, 0.03, 0.14, H);
  frame(0, H - 0.05, 0.04, W + 0.1, 0.18);
  frame(0, 0.85, 0.03, W, 0.1);
  const pane = (x: number, y: number, z: number, w: number, h: number) => {
    t.glow.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffd99a', '#ffd99a', '#fff0cc', '#fff0cc'], [1]);
    for (const k of [-0.5, 0, 0.5]) t.wood.box(x + k * w, y, z + 0.02, 0.07, h + 0.08, 0.06, { color: DARK });
    for (const k of [-0.5, 0.05, 0.5]) t.wood.box(x, y + k * h, z + 0.02, w + 0.08, 0.06, 0.06, { color: DARK, along: true });
  };
  for (const x of [-3.42, -1.8, 1.8, 3.42]) pane(x, 1.62, 0.05, 1.15, 1.2);
  pane(0, 1.15, 0.05, 1.7, 2.1);
  // 兩邊的側牆也有窗
  for (const s of [-1, 1]) {
    t.on(S, -5, Math.PI / 2, 0);
    const c = t.world((s * W) / 2, 0, -D / 2);
    const ry = Math.PI / 2 + (s * Math.PI) / 2;
    t.at(c.x, 0, c.z, ry);
    pane(-0.85, 1.6, 0.04, 1.1, 1.15);
    pane(0.85, 1.6, 0.04, 1.1, 1.15);
    frame(0, 0.85, 0.03, D, 0.1);
    for (const x of [-D / 2, 0, D / 2]) frame(x, H / 2, 0.03, 0.14, H);
    // 山牆的三角
    t.plank.quad([[-D / 2 - 0.02, H, 0], [D / 2 + 0.02, H, 0], [0, H + 1.5, 0], [0, H + 1.5, 0]], [[0, 0], [D * 0.5, 0], [D * 0.25, 0.8], [D * 0.25, 0.8]], [wall], [0.9]);
    t.board('gable', 0, H + 0.42, 0.06, 1.7);
  }
  t.on(S, -5, Math.PI / 2, 0);
  const roofTone = '#7f8794';
  // 大屋頂：前面的屋簷伸出來遮住月台
  const slab = (x0: number, x1: number, z0: number, y0: number, z1: number, y1: number, flip = false) => {
    const L2 = Math.hypot(z1 - z0, y1 - y0);
    const top: [V3, V3, V3, V3] = flip ? [[x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1]] : [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]];
    const uv: [number, number][] = [[x0 * 0.8, 0], [x1 * 0.8, 0], [x1 * 0.8, L2 * 0.8], [x0 * 0.8, L2 * 0.8]];
    t.roof.quad(top, uv, [roofTone], [0.9, 0.9, 1.08, 1.08]);
    const under = top.map(([x, y, z]): V3 => [x, y - 0.12, z]) as [V3, V3, V3, V3];
    t.wood.quad([under[1], under[0], under[3], under[2]], uv, ['#8a6242'], [0.7]);
    t.wood.quad([under[0], under[1], top[1], top[0]], uv, [DARK], [1]);
    t.wood.quad([under[1], under[2], top[2], top[1]], uv, [DARK], [1]);
    t.wood.quad([under[3], under[0], top[0], top[3]], uv, [DARK], [1]);
  };
  const [X0, X1] = [-W / 2 - 0.5, W / 2 + 0.5];
  slab(X0, X1, 0.55, H - 0.02, -D / 2, H + 1.6);
  slab(X0, X1, -D - 0.55, H - 0.02, -D / 2, H + 1.6, true);
  t.wood.box(0, H + 1.64, -D / 2, W + 1.1, 0.14, 0.26, { color: '#5d636e', along: true });
  slab(X0, X1, 1.5, 2.5, 0.45, H + 0.06);
  for (const x of [-4.2, -1.5, 1.5, 4.2]) { t.wood.box(x, 1.24, 1.28, 0.15, 2.5, 0.15, { color: DARK, ao: 0.7 }); t.wood.box(x, 2.3, 0.9, 0.08, 0.08, 0.9, { color: DARK }); }
  // 中間的山牆：站名
  t.plank.quad([[-1.75, H + 0.05, 0.62], [1.75, H + 0.05, 0.62], [0, H + 1.72, 0.62], [0, H + 1.72, 0.62]], [[0, 0], [1.75, 0], [0.87, 0.85], [0.87, 0.85]], ['#d6a670'], [1]);
  for (const s of [-1, 1]) {
    const [a, b]: [V3, V3] = [[s * 2.05, H - 0.16, 0.85], [0, H + 1.86, 0.85]];
    const back = (v: V3, z: number): V3 => [v[0], v[1], z];
    const q: [V3, V3, V3, V3] = s > 0 ? [a, back(a, -1.6), back(b, -1.6), b] : [back(a, -1.6), a, b, back(b, -1.6)];
    t.roof.quad(q, [[0, 0], [2, 0], [2, 2.2], [0, 2.2]], [roofTone], [0.95, 0.95, 1.08, 1.08]);
    pole(t.wood, t.world(a[0], a[1], a[2]), t.world(b[0], b[1], b[2]), 0.07, DARK);
    t.on(S, -5, Math.PI / 2, 0);
  }
  t.board('gable', 0, H + 0.56, 0.7, 2.1);
  t.wood.box(0, H + 0.56, 0.65, 2.22, 0.64, 0.06, { color: DARK });
  // 屋簷下的燈、長椅、時刻表、花箱、行李
  for (const x of [-3, 0, 3]) { t.wood.box(x, 2.28, 0.95, 0.03, 0.3, 0.03, { color: '#3a2c24' }); t.paint.cyl(x, 2.08, 0.95, 0.2, 0.06, 0.1, 8, '#3f5a4a'); t.lamp.cyl(x, 1.99, 0.95, 0.1, 0.12, 0.09, 8, '#ffffff'); const v = t.world(x, 1.9, 1); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.25 }); }
  t.board('time', 2.55, 1.7, 0.12, 0.8);
  for (const x of [-3.4, 3.4]) {
    t.wood.box(x, 0.2, 0.34, 1.2, 0.3, 0.36, { color: LOG2, along: true });
    for (let k = 0; k < 9; k += 1) { t.paint.box(x - 0.52 + k * 0.13, 0.42, 0.34 + (r() - 0.5) * 0.18, 0.1, 0.16, 0.1, { color: pick(['#4f8a44', '#5f9a4e'], r()) }); t.paint.box(x - 0.52 + k * 0.13, 0.53, 0.34 + (r() - 0.5) * 0.18, 0.1, 0.09, 0.1, { color: pick(['#f08aa8', '#fff2f6', '#e8506a', '#f6c945'], r()) }); }
  }
  // 木箱、皮箱
  t.on(4.2, -3.9, 0.3, 0);
  for (const [x, y, z, w, h, c] of [[0, 0.22, 0, 0.7, 0.44, '#b98c5a'], [0.62, 0.17, 0.1, 0.5, 0.34, '#a87a4c'], [0.05, 0.58, 0, 0.5, 0.28, '#c49a66']] as const) { t.wood.box(x, y, z, w, h, 0.5, { color: c, along: true, ao: 0.8 }); t.wood.box(x, y, z + 0.255, w, 0.05, 0.02, { color: DARK }); }
  t.on(13.4, -4.2, 0.2, 0);
  t.paint.box(0, 0.24, 0, 0.62, 0.42, 0.24, { color: '#8a4a30', ao: 0.8 });
  t.paint.box(0.1, 0.56, 0, 0.44, 0.24, 0.2, { color: '#3f6a7a', ao: 0.8 });
  for (const x of [-0.16, 0.16]) t.paint.box(x, 0.24, 0.125, 0.05, 0.42, 0.02, { color: '#e2b45a' });

  // 站牌：月台左邊、斜斜對著走過來的人
  t.on(6.2, -2.95, 0.34, 0);
  for (const x of [-1.05, 1.05]) t.wood.box(x, 1, -0.05, 0.13, 2.05, 0.13, { color: DARK, ao: 0.8 });
  t.wood.box(0, 1.5, -0.05, 2.1, 1.08, 0.08, { color: '#e9e2d0' });
  t.board('name', 0, 1.5, 0, 2);
  t.wood.box(0, 2.1, -0.05, 2.5, 0.09, 0.34, { color: DARK, along: true });
  solid.push({ ...toWorld(6.2, -2.95), r: 1.2 });
  // 月台的燈柱
  for (const s of [1.2, 14.1, 25.6]) {
    t.on(s, -2.9, 0, 0);
    postLamp(t, lampsAt, 2.75);
    solid.push({ ...toWorld(s, -2.9), r: 0.35 });
  }
  // 往棧道的路標
  t.on(27.6, -2.35, 0.25);
  t.wood.box(0, 0.75, 0, 0.12, 2.1, 0.12, { color: DARK, ao: 0.7 });
  t.wood.box(0, 1.5, 0.05, 1.42, 0.38, 0.06, { color: DARK, along: true });
  t.board('trail', 0, 1.5, 0.09, 1.36);
}
// 老式的燈柱
export function postLamp(t: Parts, lampsAt: Lamp[], h: number, r = 1.3): void {
  t.wood.cyl(0, -0.4, 0, 0.075, 0.055, h + 0.4, 7, '#5a4636');
  t.wood.box(0.2, h - 0.1, 0, 0.5, 0.06, 0.06, { color: '#5a4636', along: true });
  t.paint.cyl(0.4, h - 0.22, 0, 0.21, 0.05, 0.12, 8, '#3f5a4a');
  t.lamp.cyl(0.4, h - 0.33, 0, 0.1, 0.13, 0.11, 8, '#ffffff');
  const v = t.world(0.4, h - 0.4, 0);
  lampsAt.push({ x: v.x, y: v.y, z: v.z, r });
}
// 圓木圍欄：柱子和兩根橫木
export function fence(t: Parts, pts: readonly Vector3[], h = 0.9, gap = 1.5): void {
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const d = b.clone().sub(a);
    const n = Math.max(1, Math.round(d.length() / gap));
    for (let k = i ? 1 : 0; k <= n; k += 1) { const p = a.clone().addScaledVector(d, k / n); t.wood.at(p.x, p.y, p.z, Math.atan2(d.x, d.z)); t.wood.cyl(0, -0.4, 0, 0.075, 0.07, h + 0.46, 7, LOG2, 0.7, '#c9a078'); }
    for (const y of [h * 0.52, h * 0.94]) pole(t.wood, a.clone().add(new Vector3(0, y, 0)), b.clone().add(new Vector3(0, y, 0)), 0.045, LOG);
  }
}
// 有靠背的木長椅：坐兩個人，面朝 +z
export function bench(t: Parts): void {
  for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.44, -0.17 + k * 0.17, 1.9, 0.06, 0.155, { color: k % 2 ? '#b0835a' : '#bb8f64', along: true });
  for (const [y, z] of [[0.68, -0.33], [0.86, -0.37]] as const) t.wood.box(0, y, z, 1.9, 0.13, 0.05, { color: '#b0835a', along: true });
  for (const s of [-0.78, 0.78]) { t.wood.box(s, 0.2, 0.12, 0.1, 0.44, 0.1, { color: DARK, ao: 0.7 }); t.wood.box(s, 0.46, -0.32, 0.1, 0.98, 0.09, { color: DARK, ao: 0.7 }); t.wood.box(s, 0.38, -0.08, 0.08, 0.08, 0.5, { color: DARK }); }
}
// 月台的木桌：長板凳面朝鐵軌，桌上有茶、便當、愛玉
export function table(t: Parts, k: number): void {
  for (let i = 0; i < 2; i += 1) t.wood.box(0, 0.44, -0.09 + i * 0.18, 1.7, 0.06, 0.17, { color: '#b0835a', along: true });
  for (const s of [-0.68, 0.68]) t.wood.box(s, 0.2, 0, 0.1, 0.42, 0.3, { color: DARK, ao: 0.7 });
  for (let i = 0; i < 4; i += 1) t.wood.box(0, 0.72, 0.62 + i * 0.17, 1.7, 0.05, 0.16, { color: i % 2 ? '#b98c62' : '#c4986c', along: true });
  for (const s of [-0.66, 0.66]) for (const z of [0.66, 1.08]) t.wood.box(s, 0.34, z, 0.09, 0.72, 0.09, { color: DARK, ao: 0.7 });
  // 木便當、茶壺和杯子、愛玉
  const cup = (x: number, z: number, c: string, tea: string) => { t.paint.cyl(x, 0.745, z, 0.04, 0.05, 0.08, 8, c, 0.9); t.paint.cyl(x, 0.815, z, 0.043, 0.043, 0.006, 8, tea, 1, tea); };
  const bento = (x: number, z: number) => { t.wood.box(x, 0.775, z, 0.28, 0.06, 0.2, { color: '#d2a878' }); t.paint.box(x - 0.06, 0.81, z, 0.13, 0.02, 0.17, { color: '#fbf6ea' }); t.paint.box(x - 0.06, 0.823, z, 0.03, 0.01, 0.03, { color: '#d8483a' }); t.paint.box(x + 0.07, 0.812, z - 0.04, 0.1, 0.03, 0.07, { color: '#a8622e' }); t.paint.box(x + 0.07, 0.812, z + 0.045, 0.1, 0.025, 0.07, { color: '#5f9a4e' }); };
  if (k) { cup(-0.5, 0.78, '#f4efe2', '#6a4428'); cup(0.36, 0.76, '#f4efe2', '#6a4428'); bento(-0.2, 0.92); t.paint.cyl(0.62, 0.745, 0.95, 0.07, 0.1, 0.09, 10, '#e8f0ea', 0.9); t.paint.cyl(0.62, 0.825, 0.95, 0.09, 0.09, 0.01, 10, '#f2cf62', 1, '#f2cf62'); } else {
    bento(0.44, 0.88); cup(-0.36, 0.78, '#6f8f7a', '#c9a83a'); cup(0.12, 0.8, '#6f8f7a', '#c9a83a');
    t.paint.cyl(-0.12, 0.745, 1.02, 0.08, 0.1, 0.07, 10, '#7a4a34', 0.8); t.paint.cyl(-0.12, 0.815, 1.02, 0.1, 0.05, 0.06, 10, '#8a5640'); t.paint.box(0.01, 0.82, 1.02, 0.1, 0.03, 0.03, { color: '#7a4a34' });
    t.paint.box(-0.62, 0.755, 1, 0.24, 0.02, 0.17, { color: '#f6f0de' }); t.paint.box(-0.62, 0.768, 1, 0.2, 0.004, 0.13, { color: '#8ab4c8' });
  }
}

// ── 木棧道：橫的木板、兩邊的圓木扶手、小燈；神木前和觀日台是大平台 ──
export function boardwalk(t: Parts, lampsAt: Lamp[], gapAt: readonly { s: number; side: number }[]): Vector3[] {
  const r = seeded(77);
  for (let s = 40.6; s < LENGTH + 0.4; s += 0.3) {
    const f = frameAt(s + 0.15);
    const half = halfWidth(Math.min(s, LENGTH - 0.2)) + 0.08;
    t.wood.at(f.x, heightAt(s + 0.15), f.z, Math.atan2(-f.tx, -f.tz));
    // 彎的地方木板稍微寬一點才不會露出縫
    const open = s > PLAZA.from - 1 && s < PLAZA.to + 1.5 ? 0.45 : 0.315;
    const cut = half > 2.4 ? (r() - 0.5) * half : 0;
    const tone = () => pick(['#97775a', '#a38264', '#8b6c50', '#ab8b6c', '#9b8468'], r());
    if (half > 2.4) for (const [a, b] of [[-half, cut], [cut, half]] as const) t.wood.box((a + b) / 2, -0.05 + r() * 0.006, 0, b - a - 0.012, 0.1, open, { color: tone(), along: true, noBottom: true });
    else t.wood.box(0, -0.05 + r() * 0.006, 0, half * 2 + (r() - 0.5) * 0.05, 0.1, open, { color: tone(), along: true, noBottom: true });
  }
  // 底下的樑和樁
  for (let s = 41; s < 95; s += 2.4) for (const side of [-1, 1]) { t.on(s, side * (halfWidth(s) - 0.1)); t.wood.box(0, -0.5, 0, 0.16, 0.9, 0.16, { color: '#5f4a3a', ao: 0.6 }); }
  const lamps: Vector3[] = [];
  for (const side of [-1, 1]) {
    let run: Vector3[] = [];
    const flush = () => { if (run.length > 1) fence(t, run, 0.92, 9); run = []; };
    for (let s = 42.4; s < LENGTH - 0.1; s += 1.45) {
      if (gapAt.some((g) => g.side === side && Math.abs(g.s - s) < 1.5)) { flush(); continue; }
      const q = toWorld(s, side * (halfWidth(s) + 0.02));
      run.push(new Vector3(q.x, heightAt(s), q.z));
    }
    const q = toWorld(LENGTH, side * (halfWidth(LENGTH) + 0.02));
    run.push(new Vector3(q.x, heightAt(LENGTH), q.z));
    if (side > 0) { const e = toWorld(LENGTH, -halfWidth(LENGTH) - 0.02); const m = toWorld(LENGTH, 0); run.push(new Vector3(m.x, heightAt(LENGTH), m.z), new Vector3(e.x, heightAt(LENGTH), e.z)); }
    flush();
  }
  // 小燈：左右輪流，矮矮的，不擋景
  const posts: [number, number][] = [];
  for (let s = 43; s < LENGTH - 3; s += 3.3) posts.push([s, posts.length % 2 ? -1 : 1]);
  posts.push([LENGTH - 0.3, -1], [LENGTH - 0.3, 1]);
  for (const [s, side] of posts) {
    if (gapAt.some((g) => g.side === side && Math.abs(g.s - s) < 1.4)) continue;
    t.on(s, side * (halfWidth(s) - 0.18));
    t.wood.box(0, 0.24, 0, 0.13, 0.48, 0.13, { color: DARK, ao: 0.7 });
    t.lamp.box(0, 0.55, 0, 0.12, 0.13, 0.12, { color: '#ffffff' });
    t.wood.box(0, 0.65, 0, 0.2, 0.05, 0.2, { color: '#4a3324' });
    const v = t.world(-side * 0.3, 0.75, 0);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.15 });
    const g = t.world(-side * 0.5, 0.03, 0);
    lamps.push(g);
  }
  // 神木前的木牌、圍欄
  const base = heightAt(77.5);
  t.at(-9.7, base, -60.9, 0.58);
  for (const x of [-0.48, 0.48]) t.wood.box(x, 0.85, -0.06, 0.11, 2.1, 0.11, { color: DARK, ao: 0.7 });
  t.wood.box(0, 1.28, -0.04, 0.92, 1.72, 0.08, { color: '#5a3a24' });
  t.board('sacred', 0, 1.28, 0.02, 0.8);
  t.wood.box(0, 2.24, -0.04, 1.3, 0.08, 0.36, { color: DARK, along: true });
  { const v = t.world(0.2, 0.9, 1); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.5 }); lamps.push(t.world(0, 0.03, 0.8)); }
  // 觀日台：木牌、望遠鏡
  t.on(VIEW_S + 0.4, 3.7, -0.5);
  t.wood.box(0, 0.8, 0, 0.12, 1.8, 0.12, { color: DARK, ao: 0.7 });
  t.wood.box(0, 1.5, 0.05, 1.42, 0.4, 0.06, { color: DARK, along: true });
  t.board('view', 0, 1.5, 0.09, 1.36);
  t.on(LENGTH - 0.75, 2.9);
  t.paint.cyl(0, 0, 0, 0.2, 0.09, 0.12, 9, '#4a5a66', 0.7);
  t.paint.cyl(0, 0.1, 0, 0.055, 0.05, 0.95, 8, '#6a7c8a');
  t.paint.box(0, 1.12, 0, 0.16, 0.16, 0.3, { color: '#4f7a94' });
  { const [a, b] = [t.world(0, 1.18, 0.3), t.world(0, 1.24, -0.36)]; pole(t.paint, a, b, 0.09, '#5f8ca8', 9); pole(t.paint, b, b.clone().add(b.clone().sub(a).multiplyScalar(0.12)), 0.115, '#33424e', 9); }
  return lamps;
}

// ── 小火車：車頭朝 +z，y 0 是鐵軌頂 ──
const RED = '#cf2436';
const RED2 = '#a81c2c';
const CREAM = '#f6e6bd';
// 沿著 z 拉長的形狀；最後一個參數是兩頭的顏色
function extrude(g: Geo, prof: readonly (readonly [number, number, string])[], z0: number, z1: number, cap?: string): void {
  const n = prof.length;
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [prof[i]!, prof[(i + 1) % n]!];
    g.quad([[a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]], [[0, 0], [0, 1], [1, 1], [1, 0]], [a[2]], [1]);
  }
  if (!cap) return;
  const cy = prof.reduce((v, q) => v + q[1], 0) / n;
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [prof[i]!, prof[(i + 1) % n]!];
    g.quad([[a[0], a[1], z1], [b[0], b[1], z1], [0, cy, z1], [0, cy, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [cap], [1], [0, 0, 1]);
    g.quad([[b[0], b[1], z0], [a[0], a[1], z0], [0, cy, z0], [0, cy, z0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [cap], [1], [0, 0, -1]);
  }
}
// 躺著的圓盤（輪子、車燈）：軸朝 x 或 z
function disc(g: Geo, x: number, y: number, z: number, r: number, w: number, axis: 'x' | 'z', color: string, face: string, n = 14): void {
  const at = (a: number, k: number, rr: number): V3 => (axis === 'x' ? [x + k, y + Math.cos(a) * rr, z + Math.sin(a) * rr] : [x + Math.sin(a) * rr, y + Math.cos(a) * rr, z + k]);
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad([at(b, -w / 2, r), at(a, -w / 2, r), at(a, w / 2, r), at(b, w / 2, r)], uv, [color], [0.9], axis === 'x' ? [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)] : [Math.sin((a + b) / 2), Math.cos((a + b) / 2), 0]);
    g.quad([at(b, w / 2, r), at(a, w / 2, r), at(a, w / 2, 0), at(a, w / 2, 0)], uv, [face], [1], axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
    g.quad([at(a, -w / 2, r), at(b, -w / 2, r), at(b, -w / 2, 0), at(b, -w / 2, 0)], uv, [face], [1], axis === 'x' ? [-1, 0, 0] : [0, 0, -1]);
  }
}
export interface Car { body: Geo; glass: Geo; lamp: Geo; sign: Geo }
export const newCar = (): Car => ({ body: new Geo(), glass: new Geo(), lamp: new Geo(), sign: new Geo() });
export const LOCO = 5.6;
export const COACH = 6.3;
export const COUPLE = 0.45;
export const STACK: V3 = [0, 2.42, 1.55];
function bogie(g: Geo, z: number): void {
  for (const dz of [-0.48, 0.48]) for (const s of [-1, 1]) { disc(g, s * 0.42, 0.3, z + dz, 0.3, 0.1, 'x', '#6a6a70', '#3a3a40'); disc(g, s * 0.49, 0.3, z + dz, 0.11, 0.05, 'x', '#8a3038', '#c8b070', 8); }
  for (const s of [-1, 1]) { g.box(s * 0.58, 0.36, z, 0.08, 0.18, 1.5, { color: '#2e2e34', ao: 0.7 }); g.box(s * 0.6, 0.4, z, 0.1, 0.26, 0.3, { color: '#45454c' }); }
}
const quadZ = (g: Geo, x: number, y: number, z: number, w: number, h: number, color: string, dir: 1 | -1 = 1) => g.quad(dir > 0 ? [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]] : [[x + w / 2, y - h / 2, z], [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [color], [1]);
const quadX = (g: Geo, x: number, y: number, z: number, w: number, h: number, color: string, s: 1 | -1, uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) => g.quad(s > 0 ? [[x, y - h / 2, z + w / 2], [x, y - h / 2, z - w / 2], [x, y + h / 2, z - w / 2], [x, y + h / 2, z + w / 2]] : [[x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x, y + h / 2, z + w / 2], [x, y + h / 2, z - w / 2]], uv, [color], [1]);

// 紅色柴油機車頭：長長的引擎蓋、奶油色的帶子、圓圓的大燈
export function loco(c: Car): void {
  const g = c.body;
  bogie(g, 1.55);
  bogie(g, -1.55);
  g.box(0, 0.68, 0, 1.75, 0.2, LOCO, { color: '#26262c', ao: 0.8, top: '#4a4a52' });
  for (const s of [-1, 1] as const) {
    // 頭尾的保險桿：黃黑斜紋、連結器、排障器
    const z = (s * LOCO) / 2;
    g.box(0, 0.66, z + s * 0.05, 1.8, 0.34, 0.1, { color: '#e8b92e' });
    for (let k = -4; k <= 4; k += 1) if (k % 2) quadZ(g, k * 0.2, 0.66, z + s * 0.104, 0.19, 0.34, '#26262c', s);
    g.box(0, 0.58, z + s * 0.2, 0.2, 0.2, 0.3, { color: '#3a3a40' });
    g.box(0, 0.3, z - s * 0.02, 1.5, 0.3, 0.1, { color: '#3a3a40' });
  }
  const hood = (hw: number, y0: number, y1: number, z0: number, z1: number) => {
    const b = 0.17;
    const m = y0 + (y1 - y0) * 0.36;
    extrude(g, [[-hw, y0, RED2], [hw, y0, RED2], [hw, m, CREAM], [hw, m + 0.16, RED], [hw, y1 - b, '#dd3a4a'], [hw - b, y1, RED], [-hw + b, y1, '#dd3a4a'], [-hw, y1 - b, RED], [-hw, m + 0.16, CREAM], [-hw, m, RED2]], z0, z1, RED);
  };
  hood(0.68, 0.78, 2.05, 0.35, 2.62);
  hood(0.68, 0.78, 1.72, -2.62, -1.5);
  // 駕駛室
  extrude(g, [[-0.9, 0.78, RED2], [0.9, 0.78, RED2], [0.9, 1.24, CREAM], [0.9, 1.4, RED], [0.9, 2.4, RED], [-0.9, 2.4, RED], [-0.9, 1.4, CREAM], [-0.9, 1.24, RED2]], -1.5, 0.35, RED);
  extrude(g, [[-1, 2.38, '#5a5e66'], [1, 2.38, '#5a5e66'], [0.92, 2.52, '#6a6e78'], [0.45, 2.66, '#7a7e88'], [-0.45, 2.66, '#6a6e78'], [-0.92, 2.52, '#5a5e66']], -1.68, 0.53, '#4a4e56');
  for (const s of [-1, 1] as const) {
    for (const z of [-1.02, -0.13]) { quadX(g, s * 0.905, 1.86, z, 0.72, 0.68, CREAM, s); quadX(c.glass, s * 0.912, 1.86, z, 0.6, 0.56, '#ffffff', s); }
    for (const x of [-0.5, 0.5]) { const z = s > 0 ? 0.356 : -1.506; const y = s > 0 ? 2.2 : 2.06; quadZ(g, x, y, z, 0.56, s > 0 ? 0.32 : 0.52, CREAM, s); quadZ(c.glass, x, y, z + s * 0.006, 0.46, s > 0 ? 0.22 : 0.42, '#ffffff', s); }
    // 引擎蓋旁邊的百葉、走道和白扶手
    for (let k = 0; k < 7; k += 1) quadX(g, s * 0.686, 1.66, 0.78 + k * 0.2, 0.12, 0.42, '#8a1826', s);
    for (let k = 0; k < 6; k += 1) g.cyl(s * 0.84, 0.78, 0.5 + k * 0.42, 0.018, 0.018, 0.72, 5, '#f4f0e6');
    g.box(s * 0.84, 1.5, 1.55, 0.035, 0.035, 2.14, { color: '#f4f0e6' });
    for (let k = 0; k < 3; k += 1) g.box(s * 0.86, 0.34 + k * 0.16, -1.9, 0.12, 0.03, 0.4, { color: '#4a4a52' });
  }
  // 車頭的臉：散熱格、奶油色 V 字、大燈、小紅燈、號碼
  const F = 2.62;
  g.box(0, 1.42, F + 0.01, 0.86, 0.5, 0.04, { color: '#3a2024' });
  for (let k = 0; k < 6; k += 1) g.box(0, 1.22 + k * 0.08, F + 0.04, 0.82, 0.03, 0.03, { color: '#b8a888' });
  for (const s of [-1, 1]) g.quad(s > 0 ? [[0, 0.86, F + 0.012], [0.68, 1.24, F + 0.012], [0.68, 1.4, F + 0.012], [0, 1.02, F + 0.012]] : [[-0.68, 1.24, F + 0.012], [0, 0.86, F + 0.012], [0, 1.02, F + 0.012], [-0.68, 1.4, F + 0.012]], [[0, 0], [1, 0], [1, 1], [0, 1]], [CREAM], [1]);
  disc(g, 0, 1.92, F - 0.02, 0.21, 0.26, 'z', '#d8c890', '#f4ecd0', 16);
  disc(c.lamp, 0, 1.92, F + 0.115, 0.155, 0.02, 'z', '#ffffff', '#ffffff', 14);
  for (const s of [-1, 1]) { disc(g, s * 0.52, 0.98, F + 0.03, 0.09, 0.08, 'z', '#3a3a40', '#ff6a4a', 9); }
  c.sign.quad([[-0.24, 0.84, F + 0.02], [0.24, 0.84, F + 0.02], [0.24, 1.08, F + 0.02], [-0.24, 1.08, F + 0.02]], signUv('plate'), ['#ffffff'], [1]);
  // 煙囪、汽笛、鈴
  g.cyl(STACK[0], 2.02, STACK[2], 0.13, 0.13, 0.34, 10, '#2e2e34');
  g.cyl(STACK[0], 2.32, STACK[2], 0.18, 0.18, 0.07, 10, '#c8a850', 1, '#26262c');
  g.cyl(0.3, 2.02, 0.75, 0.035, 0.035, 0.24, 7, '#d8b050');
  g.cyl(0.3, 2.24, 0.75, 0.06, 0.05, 0.08, 7, '#f0d070');
  g.cyl(-0.3, 2.02, 0.75, 0.1, 0.05, 0.15, 8, '#d8b050');
}
// 紅色客車：下面紅、窗戶那一帶奶油色、灰屋頂
export function coach(c: Car): void {
  const g = c.body;
  const [hw, L] = [0.96, COACH / 2];
  bogie(g, 2);
  bogie(g, -2);
  g.box(0, 0.62, 0, 1.7, 0.18, COACH, { color: '#26262c', ao: 0.8 });
  for (const s of [-1, 1]) g.box(0, 0.58, s * (L + 0.14), 0.18, 0.18, 0.3, { color: '#3a3a40' });
  extrude(g, [[-hw, 0.7, RED2], [hw, 0.7, RED2], [hw, 0.78, RED], [hw, 1.32, CREAM], [hw, 2.14, RED2], [hw, 2.28, RED2], [-hw, 2.28, RED2], [-hw, 2.14, CREAM], [-hw, 1.32, RED], [-hw, 0.78, RED2]], -L, L, RED);
  extrude(g, [[-hw - 0.08, 2.26, '#5a5e66'], [hw + 0.08, 2.26, '#5a5e66'], [hw - 0.02, 2.42, '#7a7e88'], [0.5, 2.58, '#8a8e98'], [-0.5, 2.58, '#7a7e88'], [-hw + 0.02, 2.42, '#5a5e66']], -L - 0.14, L + 0.14, '#4a4e56');
  for (const z of [-1.9, 0, 1.9]) g.cyl(0, 2.56, z, 0.14, 0.18, 0.12, 8, '#8e929c', 1, '#a2a6b0');
  for (const s of [-1, 1] as const) {
    for (let k = 0; k < 7; k += 1) {
      const z = -2.46 + k * 0.82;
      quadX(g, s * (hw + 0.004), 1.76, z, 0.66, 0.62, '#8a2430', s);
      quadX(c.glass, s * (hw + 0.01), 1.76, z, 0.56, 0.52, '#ffffff', s);
      g.box(s * (hw + 0.012), 1.8, z, 0.02, 0.03, 0.56, { color: '#8a2430' });
    }
    // 直的木板縫、窗下的字
    for (let k = 0; k < 15; k += 1) quadX(g, s * (hw + 0.003), 1.03, -2.94 + k * 0.42, 0.025, 0.5, RED2, s);
    const uv = signUv('car');
    quadX(c.sign, s * (hw + 0.012), 1.04, 0, 2.7, 0.386, '#ffffff', s, uv);
    // 車門
    quadZ(g, 0, 1.46, s * (L + 0.004), 0.62, 1.4, CREAM, s);
    quadZ(c.glass, 0, 1.76, s * (L + 0.01), 0.42, 0.6, '#ffffff', s);
    for (const x of [-0.62, 0.62]) quadZ(c.glass, x, 1.76, s * (L + 0.01), 0.36, 0.52, '#ffffff', s);
  }
}

// 觀光敞車：沒有屋頂的木頭車廂，矮矮的紅邊、銅扶手、兩排朝前的長椅（車頭那邊是 -z）
export const OPEN_SEAT: V3 = [0.34, 1.2, 0.35];
export function openCar(c: Car): void {
  const g = c.body;
  const [hw, L] = [0.96, COACH / 2];
  bogie(g, 2);
  bogie(g, -2);
  g.box(0, 0.62, 0, 1.7, 0.18, COACH, { color: '#26262c', ao: 0.8 });
  for (const s of [-1, 1]) g.box(0, 0.58, s * (L + 0.14), 0.18, 0.18, 0.3, { color: '#3a3a40' });
  for (let k = 0; k < 18; k += 1) g.box(0, 0.735, -L + (k + 0.5) * (COACH / 18), hw * 2, 0.05, COACH / 18 - 0.012, { color: k % 3 ? '#b98a60' : '#a87a52' });
  // 紅色的矮牆、奶油色的帶子
  for (const s of [-1, 1] as const) {
    // 靠月台那邊中間留一個上車的缺口
    for (const [a, b] of [[-L, -0.42], [0.42, L]] as const) {
      const [m, w] = [(a + b) / 2, b - a];
      g.box(s * hw, 1, m, 0.07, 0.56, w, { color: RED, ao: 0.85 });
      g.box(s * (hw + 0.01), 1.17, m, 0.08, 0.1, w, { color: CREAM });
      g.box(s * hw, 1.42, m, 0.045, 0.045, w, { color: '#d8b050' });
      for (let k = 0; k <= 3; k += 1) g.box(s * hw, 1.34, a + 0.04 + (k / 3) * (w - 0.08), 0.04, 0.18, 0.04, { color: '#d8b050' });
    }
    g.box(s * (hw + 0.06), 0.46, 0, 0.16, 0.05, 0.8, { color: '#4a4a52' });
    g.box(0, 1, s * L, hw * 2, 0.56, 0.07, { color: RED, ao: 0.85 });
    g.box(0, 1.17, s * (L + 0.01), hw * 2, 0.1, 0.08, { color: CREAM });
    g.box(0, 1.42, s * L, hw * 2, 0.045, 0.045, { color: '#d8b050' });
    for (const x of [-1, 1]) { g.cyl(x * (hw - 0.02), 0.72, s * (L - 0.02), 0.035, 0.035, 0.86, 8, '#d8b050', 1, '#f0d070'); c.lamp.box(x * (hw - 0.02), 1.64, s * (L - 0.02), 0.11, 0.12, 0.11, { color: '#ffffff' }); }
  }
  // 長椅：椅背在 +z 那邊，坐著的人看車頭前面
  for (const z of [-1.75, 0.35 - 0.02, 2.1]) for (const x of [-0.46, 0.46]) {
    g.box(x, 1.16, z, 0.8, 0.06, 0.42, { color: '#c08a58', top: '#d09a66' });
    for (const y of [1.36, 1.5]) g.box(x, y, z + 0.24, 0.8, 0.1, 0.04, { color: '#c08a58' });
    for (const dx of [-0.34, 0.34]) { g.box(x + dx, 0.95, z, 0.05, 0.4, 0.36, { color: '#3a3a40' }); g.box(x + dx, 1.34, z + 0.25, 0.04, 0.42, 0.04, { color: '#3a3a40' }); }
  }
}

// ── 玉山群峰的剪影：一層一層的山稜（越遠越淡），山腳融進雲海 ──
export function ridges(kit: Kit, air: Air, eye: { x: number; z: number }, foot: number) {
  // 距離、山塊 [離正西多少弧度（往右是正）、幾度高、多寬]、山峰（尖的，加在山塊上面）、第幾層
  const list = [
    { d: 470, seed: 3, mass: [[-0.75, 4.4, 0.4], [0.1, 3.2, 0.5], [0.72, 4.8, 0.4]], peaks: [[-0.62, 1.4, 0.07], [0.42, 1.8, 0.07], [0.7, 1.5, 0.08], [0.02, 1, 0.05]], tone: 0 },
    // 玉山主峰和旁邊的東峰、北峰、南峰
    { d: 390, seed: 7, mass: [[-0.24, 6, 0.24], [0.2, 3.7, 0.2], [0.42, 2.4, 0.24]], peaks: [[-0.23, 4.4, 0.05], [-0.31, 2.6, 0.04], [-0.14, 2.2, 0.045], [-0.42, 1.6, 0.05], [0.21, 1.2, 0.05], [-0.04, 0.9, 0.04]], tone: 1 },
    { d: 290, seed: 11, mass: [[-0.82, 6, 0.3], [0.78, 6.4, 0.34]], peaks: [[-0.7, 1.4, 0.06], [0.66, 1.5, 0.07], [0.9, 1.8, 0.08]], tone: 2 },
    { d: 175, seed: 19, mass: [[-1.14, 6.4, 0.24], [1.14, 6.6, 0.24]], peaks: [[-1, 1.2, 0.05], [1.02, 1.2, 0.05]], tone: 3 },
  ] as const;
  const [pos, meta, idx]: number[][] = [[], [], []];
  const N = 560;
  const ROWS = 5;
  for (const m of list) {
    const base = pos!.length / 3;
    for (let i = 0; i <= N; i += 1) {
      const a = -1.35 + (2.7 * i) / N;
      // 沒有山的地方沉到雲下面
      let e = -5;
      for (const [c, h, w] of m.mass) e = Math.max(e, -5 + (h + 5) * Math.exp(-(((a - c) / w) ** 2) * 1.1));
      for (const [c, h, w] of m.peaks) { const q = Math.abs(a - c) / w; e += h * Math.exp(-(q ** 1.15) * 1.1); }
      // 稜線：一節一節的山脊（尖的在上面）加細碎的岩石
      const crest = (f: number, k: number) => 0.5 - Math.abs(noise(a * f + m.seed * k, k * 3.7));
      e += (crest(11, 1) * 1.5 + crest(27, 2) * 0.85 + crest(66, 3) * 0.42 + crest(150, 4) * 0.2) * smooth(-4, 3, e);
      const yaw = -Math.PI / 2 + a;
      // 沒有山的地方整段沉到雲海底下（近的那層不然會在雲的低處露出一條平的）
      const top = 7 + Math.tan((e * Math.PI) / 180) * m.d - 40 * smooth(-2.5, -5, e);
      for (let k = 0; k <= ROWS; k += 1) { pos!.push(eye.x + Math.sin(yaw) * m.d, foot + (Math.max(foot, top) - foot) * (k / ROWS), eye.z - Math.cos(yaw) * m.d); meta!.push(m.tone, a * 60 + m.seed); }
      if (i < N) for (let k = 0; k < ROWS; k += 1) { const q = base + i * (ROWS + 1) + k; idx!.push(q, q + ROWS + 1, q + ROWS + 2, q, q + ROWS + 2, q + 1); }
    }
  }
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('aMeta', new Float32BufferAttribute(meta!, 2));
  g.setIndex(idx!);
  const mat = kit.keep(new ShaderMaterial({
    fog: false, side: DoubleSide,
    uniforms: { ...air, mNear: { value: new Color() }, mFar: { value: new Color() }, uFoot: { value: foot } },
    vertexShader: 'attribute vec2 aMeta; varying vec2 vM; varying vec3 vW; void main(){ vM = aMeta; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 aHor, aAway, aSun, aGlow, cShade, mNear, mFar; uniform float uFoot; varying vec2 vM; varying vec3 vW;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vW - cameraPosition);
        float to = dot(normalize(d.xz), normalize(aSun.xz)) * .5 + .5;
        vec3 hor = mix(aAway, aHor, smoothstep(.3, 1., to));
        vec3 c = mix(mFar, mNear, vM.x / 3.);
        // 斜斜的山谷、一塊塊的岩壁（像素風的格子）
        vec2 q = floor(vec2(vM.y * 3., vW.y * .55)) / vec2(3., .55);
        float rock = vn(vec2(q.x * 1.1 + q.y * .09, q.y * .07)) * .6 + vn(vec2(q.x * 3.1 - q.y * .16, q.y * .2)) * .4;
        c *= .72 + .56 * rock;
        c += aGlow * pow(clamp(dot(d, aSun), 0., 1.), 90.) * .5;
        // 山腳的霧氣
        float up = clamp((vW.y - uFoot - 9.) / (22. + 22. * (1. - vM.x / 3.)), 0., 1.);
        c = mix(hor * .96, c, smoothstep(.1, 1., up) * (.62 + .38 * vM.x / 3.));
        // 雲海下面的部分跟雲的陰影同一個顏色
        c = mix(c, mix(cShade, hor, .42), 1. - smoothstep(uFoot + 8., uFoot + 15., vW.y));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  kit.scene.add(mesh);
  return { mesh, set: (near: string, far: string) => { mat.uniforms.mNear!.value.set(near); mat.uniforms.mFar!.value.set(far); } };
}

// ── 帝雉：藍黑色的公鳥，臉是紅的，長長的尾巴有白條紋。原點在腳下、頭朝 +z；頭和腳另外動 ──
export function pheasant(): { body: Geo; head: Geo; leg: Geo } {
  const [body, head, leg] = [new Geo(), new Geo(), new Geo()];
  const S = 0.026;
  const e = (x: number, y: number, z: number, c: V3, s: V3) => ((x - c[0]) / s[0]) ** 2 + ((y - c[1]) / s[1]) ** 2 + ((z - c[2]) / s[2]) ** 2 < 1;
  body.voxels([12, 15, 42], S, [-6 * S, 0.1, -0.86], (x, y, z) => {
    // 尾巴：一節黑一節白
    if (z < -0.12 && z > -0.84) { const u = (-0.12 - z) / 0.72; if (Math.abs(x) < 0.05 * (1 - u * 0.65) && Math.abs(y - 0.3 - 0.1 * u + u * u * 0.12) < 0.028) return Math.floor((-z * 100) / 8) % 2 ? '#e8ecf2' : '#1c2238'; }
    if (e(x, y, z, [0, 0.27, 0], [0.105, 0.105, 0.19])) { if (Math.abs(x) > 0.06 && y > 0.24 && y < 0.31 && z < 0.04) return (Math.round(z * 38) % 3) ? '#26305a' : '#e8ecf2'; return y < 0.21 ? '#1a1e34' : z > 0.08 ? '#2a4a8a' : '#233066'; }
    return null;
  });
  head.voxels([7, 13, 11], S, [-3.5 * S, -0.03, -0.09], (x, y, z) => {
    const ax = Math.abs(x);
    if (y < 0.16 && ax < 0.045 && Math.abs(z - y * 0.25) < 0.05) return '#243c7c';
    if (e(x, y, z, [0, 0.19, 0.045], [0.06, 0.055, 0.07])) { if (ax > 0.03 && z > 0.035) return y > 0.19 && y < 0.215 && z < 0.075 ? '#ffe9a0' : '#d8283a'; return '#1f3066'; }
    if (ax < 0.018 && Math.abs(y - 0.18) < 0.02 && z > 0.1 && z < 0.16) return '#d8c890';
    return null;
  });
  leg.box(0, -0.07, 0, 0.024, 0.15, 0.024, { color: '#8a7a60' });
  leg.box(0, -0.145, 0.025, 0.06, 0.014, 0.08, { color: '#8a7a60' });
  return { body, head, leg };
}

// 地形：青苔的林地、踩出來的小路
export const LAND: readonly [number, number, number, number] = [-62, 106, 64, -112];
export const onTrail = (s: number) => smooth(26, 28, s) * (1 - smooth(41, 42.5, s));
