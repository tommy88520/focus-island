// 巨木之森自己的東西：樹洞圖書室（弧形書牆、桌椅、吊燈）、大蘑菇店、苔蘚長椅、樹根隧道和鼴鼠列車、樹幹外面的樓梯、棧道、藤蔓吊橋、兩間樹屋、
// 年輪台、發光蘑菇圈、貓頭鷹館長、松鼠、蝸牛、瀑布和小溪、整座森林。造型和顏色照 2D 的 giantwoodArt.ts。
import { BackSide, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, ShaderMaterial, Vector3, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import {
  BARK, MOSS, Loft, archAt, archway, bigRoot, bigTrunk, bough, broadTexture, canopyTexture, inArch, mushroom, mushroomCap, sagLine, shelfFungus, spot, trunkRadius, vineLeaves, type BigTrunk, type Rand, type Shroom, type V3,
} from '../bigtree';
import { blob, tuft, type Lamp, type Plants } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import {
  AT, BACK, CREEK_HALF, FALLS, LENGTH, MOUTH, PORTAL_E, PORTAL_W, ROOM_R, STEP, TOP, TRACK, TRUNK_R, WATER, creekAt, creekPoint, frameAt, halfWidth, heightAt, inTunnel, landAt, meshAt, nearest, toWorld,
} from './giantwoodPath';

export interface Spot { x: number; z: number; r: number }
const WOOD = { hi: '#e0b27a', base: '#b98453', dark: '#875a39', deep: '#573826' };
const GOLD = { hi: '#ffeaa6', base: '#e9bd55', dark: '#ae8130' };
const UV: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

// ── 貼圖 ──
// 林間空地：短短的草、一塊一塊深淺、小花
export const grassGround = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f9f55', 0, 0, 128, 128);
  for (let i = 0; i < 80; i += 1) {
    const [x, y, t] = [r() * 128, r() * 128, pick([['#7fae5c', '#8aba62'], ['#5f8f4e', '#578648'], ['#76a558', '#6a994f'], ['#95bf66', '#83b05a']], r())];
    for (let k = 0; k < 70; k += 1) px(c, pick(t, r()), Math.floor(x + (r() + r() - 1) * 14 + 128) % 128, Math.floor(y + (r() + r() - 1) * 11 + 128) % 128, 1, 2);
  }
  for (let i = 0; i < 620; i += 1) { const [x, y] = [Math.floor(r() * 127), Math.floor(r() * 125)]; px(c, r() < 0.5 ? '#a9cf72' : '#4d7f46', x, y, 1, 2 + Math.floor(r() * 2)); }
  for (let i = 0; i < 26; i += 1) { const [x, y] = [Math.floor(r() * 124), Math.floor(r() * 124)]; px(c, ['#ffffff', '#ffe58a', '#d7b6f0', '#ffc4cf'][i % 4]!, x, y, 2, 2); px(c, '#f2b03c', x, y, 1, 1); }
}, 640));
// 踩出來的小路：淺褐色的土、壓平的石片
export const dirtGround = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#bd9a68', 0, 0, 128, 128);
  for (let i = 0; i < 1900; i += 1) px(c, pick(['#b28e5c', '#c9a774', '#a98554', '#d0b080'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 46; i += 1) {
    const [x, y, w, h] = [Math.floor(r() * 118), Math.floor(r() * 120), 5 + Math.floor(r() * 7), 3 + Math.floor(r() * 4)];
    px(c, '#97774d', x, y + 1, w, h); px(c, r() < 0.5 ? '#dcc190' : '#cfb07c', x, y, w, h); px(c, '#ead3a6', x + 1, y, w - 2, 1); px(c, '#bd9a68', x, y, 1, 1); px(c, '#bd9a68', x + w - 1, y, 1, 1);
  }
  for (let i = 0; i < 60; i += 1) px(c, pick(['#7da454', '#93b964'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 222));
// 木板（接近白色，顏色用頂點色）：一塊 0.25 公尺，有縫、有釘子
export const plankTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#ece2d6', 0, 0, 64, 64);
  for (let i = 0; i < 190; i += 1) px(c, pick(['#d8cab9', '#f8f0e6', '#cbbba7', '#e2d5c5'], r()), Math.floor(r() * 64), Math.floor(r() * 64) - 6, 1, 8 + Math.floor(r() * 26));
  for (let x = 0; x < 64; x += 16) { px(c, '#8f7862', x, 0, 1, 64); px(c, '#fdf8f0', x + 1, 0, 1, 64); for (const y of [6, 38]) px(c, '#8a7460', x + 8, y + (x % 32 ? 9 : 0), 1, 1); }
}, 57));
// 茅草、苔蘚屋頂：往下梳的一撮一撮
export const thatchTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d6c8b0', 0, 0, 64, 64);
  for (let i = 0; i < 520; i += 1) { const [x, y] = [Math.floor(r() * 64), Math.floor(r() * 64)]; const k = pick(['#f4ead4', '#b8a88c', '#e6d9c0', '#9c8c72', '#fff8e6'], r()); const h = 5 + Math.floor(r() * 9); px(c, k, x, y, 1, h); if (y + h > 64) px(c, k, x, y - 64, 1, h); }
  for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 1) if (r() < 0.75) px(c, '#8c7c64', x, y + Math.floor(r() * 3), 1, 2);
}, 61));
// 招牌、菜單：木框、米色底、深褐色的字
const SIGNS = ['樹洞圖書室', '鼴鼠列車站', '熊蜂餅乾屋', '莓果茶屋', '菇菇湯鍋', '蜂蜜堅果餅', '莓果茶', '蘑菇濃湯'] as const;
export type SignName = (typeof SIGNS)[number];
export const signTexture = (): Texture => cutout(paint(512, 256, (c, r) => {
  SIGNS.forEach((name, i) => {
    const [x, y] = [(i % 2) * 256, Math.floor(i / 2) * 64];
    px(c, WOOD.deep, x, y, 256, 64);
    px(c, WOOD.hi, x + 4, y + 4, 248, 56);
    px(c, '#f3dcab', x + 8, y + 8, 240, 48);
    for (let k = 0; k < 40; k += 1) px(c, 'rgba(150,100,54,0.2)', x + 8 + Math.floor(r() * 210), y + 9 + Math.floor(r() * 46), 8 + Math.floor(r() * 22), 1);
    for (const [a, b] of [[14, 14], [238, 14], [14, 46], [238, 46]] as const) px(c, WOOD.dark, x + a, y + b, 4, 4);
    c.fillStyle = WOOD.deep;
    c.font = `900 ${name.length > 4 ? 38 : 42}px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, x + 128, y + 33, 206);
  });
}, 12));
const signUv = (k: SignName): [number, number][] => { const i = SIGNS.indexOf(k); const [u, v] = [(i % 2) / 2, 1 - Math.floor(i / 2) / 4]; return [[u, v - 0.25], [u + 0.5, v - 0.25], [u + 0.5, v], [u, v]]; };
// 年輪
export const ringsTexture = (): Texture => cutout(paint(96, 96, (c, r) => {
  const dot = (x: number, y: number, q: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); };
  dot(48, 48, 47, BARK.dark); dot(48, 48, 44, BARK.base); dot(48, 48, 42, '#e9c48c');
  for (let q = 41; q > 2; q -= 1.8 + r() * 2.2) { c.strokeStyle = r() < 0.3 ? '#9a6238' : '#c99a62'; c.lineWidth = 1; c.beginPath(); c.ellipse(48 - (41 - q) * 0.14, 48 + (41 - q) * 0.1, q, q * 0.95, 0.2, 0, 7); c.stroke(); }
  dot(43, 52, 2, '#8a5432');
  px(c, '#9a6238', 44, 52, 22, 1); px(c, '#9a6238', 62, 53, 18, 1);
  // 切成像素的邊
  const img = c.getImageData(0, 0, 96, 96);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 120 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 12));
// 遠方的森林：三層樹影、樹腳的霧、斜斜的光（跟 2D 的背景一樣）
export const backdropTexture = (): Texture => tile(paint(1024, 160, (c, r) => {
  const g = c.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, '#c0dcaa'); g.addColorStop(0.4, '#e4f0c4'); g.addColorStop(0.75, '#c2dcae'); g.addColorStop(1, '#86b08a');
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 160);
  for (const [tone, edge, n, w0, w1, foot] of [['#bfdcb0', '#cbe5ba', 46, 5, 10, 126], ['#a3c99c', '#b1d4a8', 34, 8, 16, 138], ['#82ad84', '#93bb92', 24, 11, 22, 152]] as const) {
    for (let i = 0; i < n; i += 1) {
      const x = Math.floor(((i + r() * 0.8) / n) * 1024);
      const w = w0 + r() * (w1 - w0);
      for (let y = 0; y < foot; y += 1) { const k = w * (0.4 + 0.55 * Math.max(0, (y / foot - 0.75) / 0.25) ** 2); px(c, tone, Math.round(x - k), y, Math.round(k * 2), 1); if (y % 9 < 7) px(c, edge, Math.round(x - k * 0.86), y, Math.max(1, Math.round(k * 0.3)), 1); }
      for (let k = 0; k < 3; k += 1) {
        const [y, d] = [10 + r() * foot * 0.5, r() < 0.5 ? -1 : 1];
        for (let q = 0; q < w * 1.7; q += 1) px(c, tone, Math.round(x + d * q), Math.round(y - q * 0.4), 2, Math.max(1, Math.round(w * 0.2)));
        for (let q = 0; q < 24; q += 1) px(c, r() < 0.3 ? edge : tone, Math.round(x + d * w * 1.7 + (r() - 0.5) * w * 2), Math.round(y - w * 0.7 + (r() - 0.5) * w), 3, 2);
      }
    }
    for (let x = 0; x < 1024; x += 5) { const h = 6 + r() * 10; px(c, tone, x, Math.round(foot - h), 7, 60); if (r() < 0.5) px(c, edge, x + 1, Math.round(foot - h), 3, 1); }
  }
}, 3301));

// ── 一起移動的一組網格：一種材質一塊 ──
export class Parts {
  wood = new Geo(1.2);
  plank = new Geo(1);
  plain = new Geo();
  sign = new Geo();
  // 窗戶那種暖暖的光、燈（引擎換日夜）
  glow = new Geo();
  lamp = new Loft();
  bark = new Loft();
  smooth = new Loft();
  // 會發光的蘑菇
  shine = new Loft();
  leaf = new Geo();
  roof = new Loft();
  private geos = [this.wood, this.plank, this.plain, this.sign, this.glow, this.leaf];
  m = new Matrix4();
  at(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): this { for (const g of this.geos) g.at(x, y, z, ry, rx, rz); this.m.copy(this.wood.m); return this; }
  on(s: number, lat: number, turn = 0, y = heightAt(s)): this { const f = frameAt(s); const p = toWorld(s, lat); return this.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz) + turn); }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  // 在目前的位置上再放一個小東西
  put(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, k = 1): Matrix4 { return this.m.clone().multiply(spot(x, y, z, ry, rx, rz, k)); }
  board(k: SignName, x: number, y: number, z: number, w: number, both = false): void {
    const h = w / 4;
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], signUv(k), ['#ffffff'], [1]);
    this.wood.box(x, y, z - 0.04, w + 0.06, h + 0.06, 0.06, { color: WOOD.dark, along: true });
    if (both) this.sign.quad([[x + w / 2, y - h / 2, z - 0.08], [x - w / 2, y - h / 2, z - 0.08], [x - w / 2, y + h / 2, z - 0.08], [x + w / 2, y + h / 2, z - 0.08]], signUv(k), ['#ffffff'], [1]);
  }
}
// 橡實燈：掛在 p（帽子頂端）下面
export function acorn(t: Parts, p: Vector3, lampsAt: Lamp[] | null, k = 1, r = 0.9): void {
  const m = spot(p.x, p.y, p.z, 0, 0, 0, k);
  t.lamp.revolve(m, [[0.01, -0.38, '#fff6d8'], [0.06, -0.35, '#fff2cc'], [0.115, -0.26, '#ffe6ac'], [0.125, -0.16, '#ffcf80'], [0.11, -0.1, '#f0a850']], 10);
  t.smooth.revolve(m, [[0.1, -0.11, BARK.dark], [0.155, -0.1, BARK.mid], [0.15, -0.04, BARK.base], [0.08, 0.01, BARK.light], [0.02, 0.03, BARK.dark], [0.012, 0.1, BARK.dark]], 10);
  if (lampsAt) lampsAt.push({ x: p.x, y: p.y - 0.25 * k, z: p.z, r });
}
// 樹枝做的圓木（兩點之間）
export const stick = (L: Loft, a: Vector3, b: Vector3, r0: number, r1 = r0, moss = 0.2, n = 5): void => L.tube([a, a.clone().lerp(b, 0.5), b], (t) => r0 + (r1 - r0) * t, n, { moss: (_t, up) => moss * Math.max(0, up), caps: true });
// 粗樹枝綁的欄杆：柱子、兩根橫的、有些地方纏藤
export function rail(t: Parts, pts: readonly Vector3[], r: Rand, h = 0.92): void {
  for (const [y, q] of [[h, 0.05], [h * 0.52, 0.034]] as const) t.bark.tube(pts.map((p, i) => new Vector3(p.x, p.y + y + 0.02 * Math.sin(i * 2.3 + y * 9), p.z)), () => q, 6, { moss: (_t, up) => 0.35 * Math.max(0, up) });
  pts.forEach((p, i) => { if (i % 2 === 0 || i === pts.length - 1) stick(t.bark, new Vector3(p.x, p.y - 0.16, p.z), new Vector3(p.x, p.y + h + 0.1, p.z), 0.062, 0.05, 0.3); });
  for (let i = 0; i + 3 < pts.length; i += 1) if (r() < 0.42) vineLeaves(t.leaf, [0, 1, 2, 3].map((k) => { const p = pts[i + k]!; return new Vector3(p.x, p.y + h - 0.05 - 0.16 * Math.sin((k / 3) * Math.PI), p.z); }), 0.075, 0.105, r, 0.12);
}

// ═══════════════════ 巨木 ═══════════════════
export const GIANT: BigTrunk = {
  x: 0, z: 0, y: -0.35, R: TRUNK_R, H: 46, seed: 909, lobes: 13, seg: 180, rows: 68, taper: 0.62, moss: 0.62, arches: [MOUTH, BACK],
  // 樓梯那一側的樹腳收一點，其他地方張得很開
  flare: (a) => { const b = Math.atan2(Math.sin(a - 3.5), Math.cos(a - 3.5)); return 3.7 - 2.9 * (1 - smooth(1.15, 1.7, Math.abs(b))); },
};
const deckBough = (): Vector3[] => [[-5.2, 6.4, 2.6], [-8.2, 7.3, 4.6], [-10.9, 7.55, 7], [-13.8, 7.3, 10.2], [-17.2, 7.8, 13.6], [-20.6, 9.2, 15.6], [-23.4, 10.8, 16.6]].map(([x, y, z]) => new Vector3(x, y, z));
export function giant(t: Parts, leaf: Geo, core: Loft, r: Rand, mobile: boolean): void {
  const L = t.bark;
  bigTrunk(L, GIANT);
  archway(L, GIANT, MOUTH, ROOM_R, 0.62);
  archway(L, GIANT, BACK, ROOM_R, 0.42);
  const rad = trunkRadius(GIANT);
  // 大樹根：正面兩邊、東邊西邊
  const roots: [number, number, number, number, number][] = [
    [0.62, 14.6, 0.86, 1.05, 2.1], [-0.52, 12.2, -0.58, 0.8, 1.5], [1.02, 13.6, 1.3, 0.95, 1.8], [-1.5, 15.5, -1.62, 1.15, 2], [-1.9, 14.5, -2.12, 0.9, 1.6], [1.56, 15.2, 1.7, 1.1, 2], [2.02, 13.4, 1.94, 0.9, 1.6],
  ];
  roots.forEach(([a, reach, a1, k, y], i) => {
    const r0 = rad(a, y) - 0.7;
    bigRoot(L, new Vector3(Math.sin(a) * r0, y - 0.35, Math.cos(a) * r0), new Vector3(Math.sin(a1) * reach, 0, Math.cos(a1) * reach), k, (x, z) => meshAt(x, z), 31 + i * 5);
  });
  // 樹節
  for (const [a, h, q] of [[-0.62, 7.4, 0.7], [0.5, 9.4, 0.8], [0.72, 4.6, 0.55], [-1.05, 3.9, 0.6], [0.2, 13.4, 0.75], [-1.2, 11.6, 0.7]] as const) {
    // 樹皮高高低低：取這一塊的平均，外圈做成緩緩的鼓包埋進去
    const d = [-1.4, -0.7, 0, 0.7, 1.4].reduce((n, k) => n + rad(a + (k * q) / 8.5, h) / 5, 0) + 0.06;
    const m = spot(Math.sin(a) * d, h - 0.35, Math.cos(a) * d, a, Math.PI / 2);
    t.smooth.revolve(m, [[q * 0.5, -0.22, '#2c1c1d'], [q * 0.56, 0.05, BARK.deep], [q * 0.78, 0.13, BARK.light], [q * 1.05, 0.06, BARK.mid], [q * 1.45, -0.1, '#8a6246'], [q * 2.1, -0.55, BARK.mid]].map(([x, y, c]) => [x as number, y as number, c as string] as const).reverse(), 16, { wob: 0.05 });
    t.smooth.revolve(m, [[q * 0.6, -0.02, '#2c1c1d'], [0.01, -0.02, '#1c1214']], 14);
  }
  // 粗樹枝：棧道底下那根，和往四面八方撐開樹冠的
  const low = deckBough();
  bough(L, low, 1.15, 0.24);
  const tuftAt = (p: Vector3, w: number, k = 1) => {
    core.ball(spot(p.x, p.y, p.z, r() * 6), w * 0.74, w * 0.42, w * 0.74, pick(['#ffffff', '#e4f0d8', '#d4e8d0'], r()), 7, 0.55);
    blob(leaf, { x: p.x, y: p.y, z: p.z, rx: w, ry: w * 0.56, n: Math.round((mobile ? 26 : 40) * k), size: 1.25 + w * 0.32, tones: ['#ffffff', '#eef8dc', '#dcefd2', '#f8ffd8'] }, r, 0.62);
  };
  low.slice(4).forEach((p, i) => tuftAt(p.clone().add(new Vector3(-0.4, 0.7 + i * 0.3, 1.2)), 1.7 + i * 0.3));
  const arms: [number, number, number, number][] = [[0.25, 17.5, 21, 0.95], [-0.62, 15.4, 22, 1.05], [-1.5, 17, 20, 1], [-2.3, 14.5, 19, 0.95], [3.05, 17, 19, 1], [2.2, 15.2, 21, 0.95], [1.35, 16.2, 22, 1.05], [0.82, 21, 19, 0.9], [-0.15, 23.5, 18, 0.85], [-1.1, 22.5, 19, 0.85], [-1.95, 23, 18, 0.85], [2.7, 23, 18, 0.85], [1.75, 24, 17, 0.8]];
  arms.forEach(([a, h, len, q], i) => {
    const d0 = rad(a, h) - 0.6;
    const bend = (r() - 0.5) * 0.5;
    const pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8; const b = a + bend * u; const d = d0 + (len - d0) * u; return new Vector3(Math.sin(b) * d, h + 4.6 * u - 2.4 * u * u + 0.4 * Math.sin(u * 7 + i), Math.cos(b) * d); });
    bough(L, pts, q, 0.16, 0.6);
    pts.slice(3).forEach((p, k) => { for (let j = 0; j < 2; j += 1) tuftAt(p.clone().add(new Vector3((r() - 0.5) * 5, 0.8 + r() * 1.6, (r() - 0.5) * 5)), 2.3 + r() * 1.1 - k * 0.05, 0.9); });
    // 垂下來的藤
    for (let k = 0; k < 3; k += 1) {
      const p = pts[3 + k * 2] ?? pts[8]!;
      if (nearest(p.x, p.z).dist < 2.4) continue;
      const l = 2 + r() * 4.6;
      const line = Array.from({ length: 9 }, (_, j) => new Vector3(p.x + 0.12 * Math.sin(j), p.y - (l * j) / 8, p.z + 0.1 * Math.cos(j * 1.4)));
      t.bark.tube(line, () => 0.022, 4, { color: () => '#6f8f5a' });
      vineLeaves(t.leaf, line, 0.13, 0.2, r, 0.08);
    }
  });
  // 樹冠：再往上、往外補滿，中間留幾個透光的洞
  for (let i = 0; i < (mobile ? 54 : 84); i += 1) {
    const a = i * 2.39996;
    const d = 5 + 19 * Math.sqrt((i + 0.5) / 84);
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    if (noise(x * 0.13 + 5, z * 0.13 + 2) > 0.36) continue;
    tuftAt(new Vector3(x, 27 + r() * 5 - d * 0.2, z), 3 + r() * 1.3);
  }
  // 樹幹上的層菇：一叢一叢往上爬（晚上會亮）
  for (const [a, h, n] of [[0.42, 6.6, 5], [-0.75, 5.2, 5], [-2.2, 9.6, 5], [-1.35, 13, 4], [0.95, 8.8, 4], [0.1, 9.9, 4], [-0.33, 11.8, 4], [-2.75, 7.6, 4]] as const) for (let k = 0; k < n; k += 1) {
    const [b, y] = [a + (k % 2 ? 0.075 : -0.03) + (r() - 0.5) * 0.04, h + k * 0.62];
    const d = rad(b, y + 0.35) - 0.12;
    const [c, e] = SHROOMS[(k + n) % 2 ? 0 : 3];
    shelfFungus(t.shine, Math.sin(b) * d, y, Math.cos(b) * d, b, 0.36 + r() * 0.3, c, e);
  }
  // 招牌、貓頭鷹的洞
  {
    const d = Math.max(...[-0.2, -0.1, 0, 0.1, 0.2].map((a) => rad(a, MOUTH.top + 1.7) * Math.cos(a))) + 0.62;
    t.at(0, MOUTH.top + 1.5, d, 0, 0.08);
    t.board('樹洞圖書室', 0, 0, 0, 3.5);
    for (const x of [-1.5, 1.5]) stick(t.bark, t.world(x, 0.4, -0.05), t.world(x * 0.92, 1.3, -0.95), 0.045);
    vineLeaves(t.leaf, sagLine(t.world(-1.8, 0.52, 0.03), t.world(1.8, 0.52, 0.03), 0.12, 10), 0.07, 0.13, r, 0.2);
  }
}
export const OWL = (() => { const h = 8.6; return { x: 0.3, y: h, z: trunkRadius(GIANT)(0.035, h + 0.35) }; })();
export function owlHole(t: Parts): void {
  const m = spot(OWL.x, OWL.y + 0.62, OWL.z - 0.06, 0.035, Math.PI / 2);
  t.smooth.revolve(m, [[1.12, -0.35, BARK.dark], [1.08, 0.02, BARK.mid], [0.94, 0.16, BARK.hi], [0.8, 0.08, BARK.light], [0.74, -0.2, '#2c1c1d']], 20, { wob: 0.04 });
  t.smooth.revolve(m, [[0.84, 0.02, '#2c1c1d'], [0.01, 0.02, '#1a1012']], 18);
  stick(t.bark, new Vector3(OWL.x - 0.95, OWL.y - 0.14, OWL.z + 0.2), new Vector3(OWL.x + 0.95, OWL.y - 0.1, OWL.z + 0.2), 0.1, 0.08, 0.5);
}

// ═══════════════════ 樹洞圖書室 ═══════════════════
// 兩張桌子（圓心）、椅子的顏色；檯燈的位置給牆上的光用
export const TABLES = [{ x: -3.35, z: 0.55 }, { x: 3.3, z: 2.35 }] as const;
const BOOKS = ['#c9604a', '#e0a24c', '#5b9a86', '#6c86b8', '#e9dcbc', '#93619a', '#8fae5a', '#b8473e', '#3f7a74'];
export const WINDOW = { a: -2.62, y: 3.35 };
export function library(t: Parts, lampsAt: Lamp[], r: Rand): Vector3[] {
  const arches = [MOUTH, BACK];
  const skip = (pad: number) => (x: number, y: number, z: number) => arches.some((q) => inArch(q, x, y, z, pad));
  // 弧形的牆：上面收成圓頂，看得到樹裡面的木紋
  const N = 116;
  t.smooth.skin(34, N, (i, k) => {
    const y = 12 * (k / 34) - 0.1;
    const a = ((i % N) / N) * Math.PI * 2;
    const d = k === 34 ? 0.001 : ROOM_R * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 5.4) / 6.6) ** 2)) * (1 + 0.012 * Math.sin(a * 13 + y * 0.6)) + 0.001;
    const grain = 0.5 + 0.5 * Math.sin(y * 7 + 1.6 * Math.sin(a * 3) + a * 2);
    return { p: [Math.sin(a) * d, y, Math.cos(a) * d], uv: [(i / N) * 24, y], c: grain > 0.62 ? '#a87450' : grain > 0.25 ? '#8f5f42' : '#754a36', s: 0.95 - 0.35 * smooth(5, 11.5, y) };
  }, { closed: true, flip: true, skip: skip(0) });
  // 洞口內側的木頭邊框：牆是一格一格挖的，邊緣像階梯，用它蓋住
  const FRAME: [number, number, string][] = [[-0.06, -0.12, '#6b4230'], [-0.06, 0.16, '#8a5a3c'], [0.08, 0.27, '#b98453'], [0.3, 0.29, '#a87450'], [0.5, 0.22, '#8f5f42'], [0.62, -0.03, '#6b4230']];
  for (const q of arches) {
    const [s, c] = [Math.sin(q.a), Math.cos(q.a)];
    t.smooth.skin(FRAME.length - 1, 44, (i, k) => {
      const [grow, out, col] = FRAME[k]!;
      const { u, v } = archAt({ ...q, half: q.half + grow, top: q.top + grow }, i / 44);
      const wall = ROOM_R * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 5.4) / 6.6) ** 2));
      const d = Math.sqrt(Math.max(1, wall * wall - u * u)) - out * (1 + 0.14 * Math.sin(i * 1.7 + k));
      return { p: [c * u + s * d, v - (i % 44 ? 0 : 0.05), -s * u + c * d], uv: [i / 5, k * 0.3], c: col, s: 0.86 + 0.1 * Math.sin(i * 2.3) };
    }, { flip: true });
  }
  // 地板：木板，一直鋪到兩個洞口
  const C = 0.4;
  for (let ix = -26; ix < 26; ix += 1) for (let iz = -26; iz < 26; iz += 1) {
    const [x, z] = [(ix + 0.5) * C, (iz + 0.5) * C];
    const d = Math.hypot(x, z);
    if (d > ROOM_R + 0.35 && !(d < 10.1 && skip(0.15)(x, 0.1, z))) continue;
    const row = Math.floor((x + 40) / 0.4);
    const k = 0.86 + ((row * 37 + Math.floor((z + (row % 3) * 0.8) / 2.4) * 17) % 10) * 0.022;
    const edge = 1 - 0.35 * smooth(4.6, ROOM_R, d) * (d < ROOM_R + 0.3 ? 1 : 0.7);
    const [x0, x1, z0, z1] = [ix * C, (ix + 1) * C, iz * C, (iz + 1) * C];
    t.plank.quad([[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]].map(([u, v]) => [u! * 0.62, v! * 0.4] as [number, number]), ['#c08e5e'], [k * edge]);
  }
  // 門檻
  for (const [q, d, w] of [[MOUTH, 10.05, 5.2], [BACK, 9.5, 3.2]] as const) { t.at(Math.sin(q.a) * d, -0.06, Math.cos(q.a) * d, q.a); t.wood.box(0, 0, 0, w, 0.13, 0.42, { color: '#a87a50', along: true, top: '#bd8c5e' }); }
  // 地板底下的土：從樹根隧道裡抬頭看不到房間
  for (let i = 0; i < 24; i += 1) { const [a, b] = [(i / 24) * 6.2832, ((i + 1) / 24) * 6.2832]; t.plain.quad([[0, -0.3, 0], [Math.sin(a) * 7.6, -0.3, Math.cos(a) * 7.6], [Math.sin(b) * 7.6, -0.3, Math.cos(b) * 7.6], [0, -0.3, 0]].reverse() as [V3, V3, V3, V3], UV, ['#5a3b30'], [0.6]); }
  // 圓地毯
  t.at(0, 0, 0);
  const bands: [number, string][] = [[2.75, '#a34c46'], [2.55, '#e6c98e'], [2.4, '#b95b50'], [1.5, '#d98a68'], [1.36, '#b95b50'], [0.82, '#e6c98e'], [0.6, '#a34c46']];
  bands.forEach(([q, c], i) => t.plain.cyl(0.3, 0.004 + i * 0.0035, 0.6, q, q, 0.003, 40, c, 1, c));
  for (let i = 0; i < 40; i += 1) { const a = (i / 40) * 6.283; t.plain.cyl(0.3 + Math.sin(a) * 1.95, 0.026, 0.6 + Math.cos(a) * 1.95, i % 2 ? 0.1 : 0.06, i % 2 ? 0.1 : 0.06, 0.004, 8, i % 2 ? '#e6c98e' : '#7f3a3c', 1, i % 2 ? '#e6c98e' : '#7f3a3c'); }

  // 書牆：一格一格繞一圈，洞口和窗戶讓開
  const BAYS = 36;
  const W = (2 * Math.PI * (ROOM_R - 0.36)) / BAYS;
  const ROWS = 8;
  const H = 0.62;
  for (let i = 0; i < BAYS; i += 1) {
    const a = ((i + 0.5) / BAYS) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const open = (y: number) => arches.some((q) => { const da = Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)); return Math.abs(da) < 1 && Math.abs(Math.sin(da) * ROOM_R) < q.half + 0.62 && y < q.top + 0.35; });
    const dw = Math.atan2(Math.sin(a - WINDOW.a), Math.cos(a - WINDOW.a));
    const pane = (y: number) => Math.hypot(dw * ROOM_R, y + 0.3 - WINDOW.y) < 1.25;
    // 正面朝房間中間
    t.at(s * (ROOM_R - 0.36), 0, c * (ROOM_R - 0.36), a + Math.PI);
    let last = false;
    for (let k = 0; k < ROWS; k += 1) {
      const y = 0.12 + k * H;
      if (open(y) || pane(y)) { last = false; continue; }
      const shade = 0.96 - 0.05 * k;
      t.plain.quad([[-W / 2, y, -0.2], [W / 2, y, -0.2], [W / 2, y + H, -0.2], [-W / 2, y + H, -0.2]], UV, ['#4a2d24'], [shade * 0.8]);
      t.wood.box(0, y, 0, W + 0.02, 0.055, 0.44, { color: WOOD.base, top: WOOD.hi, along: true, ao: 0.8 });
      for (const x of [-1, 1]) t.wood.box((x * W) / 2, y + H / 2, 0, 0.05, H, 0.42, { color: '#9c6a42', ao: 0.8 });
      last = true;
      // 書：高高低低，有的斜著、有的躺著，偶爾放一盆小草或一個罐子
      let x = -W / 2 + 0.06;
      const end = W / 2 - 0.05;
      const odd = r();
      if (odd < 0.1) {
        if (odd < 0.05) { t.plain.cyl(0, y + 0.03, 0.02, 0.09, 0.12, 0.16, 9, '#c9765a'); vineLeaves(t.leaf, [t.world(-0.12, y + 0.22, 0.02), t.world(0, y + 0.34, 0.06), t.world(0.12, y + 0.22, 0.02)], 0.03, 0.12, r, 0.1); }
        else mushroom(t.smooth, t.shine, t.shine, ...(t.world(0, y + 0.02, 0.04).toArray() as V3), { r: 0.15, dome: 0.13, h: 0.2, stem: 0.035, cap: SHROOMS[i % 4]![0], hi: SHROOMS[i % 4]![1], dark: SHROOMS[i % 4]![0], n: 10 });
        if (r() < 0.5) continue;
        x = 0.2;
      }
      while (x < end - 0.05) {
        const w = 0.045 + r() * 0.055;
        const h = 0.34 + r() * 0.18;
        const col = pick(BOOKS, r());
        if (r() < 0.05 && x < end - 0.34) { for (let q = 0; q < 3; q += 1) t.plain.box(x + 0.16, y + 0.06 + q * 0.065, 0.03, 0.3, 0.06, 0.24, { color: pick(BOOKS, r()) }); x += 0.34; continue; }
        t.plain.box(x + w / 2, y + 0.028 + h / 2, 0.02 + r() * 0.05, w * 0.94, h, 0.26, { color: col, ao: 0.82, noBottom: true });
        if (w > 0.075) t.plain.quad([[x + w * 0.14, y + 0.01 + h * 0.74, 0.21], [x + w * 0.86, y + 0.01 + h * 0.74, 0.21], [x + w * 0.86, y + 0.045 + h * 0.74, 0.21], [x + w * 0.14, y + 0.045 + h * 0.74, 0.21]], UV, [GOLD.base], [1]);
        x += w + (r() < 0.07 ? 0.09 : 0.004);
      }
    }
    // 最上面一圈的木簷，擺著發光的菌菇
    const y = 0.12 + ROWS * H;
    if (last) {
      t.wood.box(0, y, 0.04, W + 0.04, 0.1, 0.56, { color: WOOD.base, top: WOOD.hi, along: true, ao: 0.75 });
      if (i % 2 === 0) for (let q = 0; q < 3; q += 1) {
        const [cap, hi] = SHROOMS[(i / 2 + (q ? 1 : 0)) % 4]!;
        const p = t.world((q - 1) * 0.2 + r() * 0.06, y + 0.05, 0.02 + r() * 0.1);
        mushroom(t.smooth, t.shine, t.shine, p.x, p.y, p.z, { r: q === 1 ? 0.2 : 0.12, dome: q === 1 ? 0.19 : 0.12, h: q === 1 ? 0.34 : 0.18, stem: 0.035, cap, hi, dark: cap, n: 10 });
      }
    }
  }
  // 圓窗：外面森林的光照進來
  {
    const d = ROOM_R - 0.16;
    const a = WINDOW.a;
    t.at(Math.sin(a) * d, WINDOW.y, Math.cos(a) * d, a + Math.PI);
    const ring = (q: number) => Array.from({ length: 25 }, (_, i) => t.world(Math.sin((i / 24) * 6.283) * q, Math.cos((i / 24) * 6.283) * q, 0.12));
    t.smooth.tube(ring(1), () => 0.13, 8, { color: () => WOOD.hi, shade: 0.4 });
    t.smooth.tube(ring(0.84), () => 0.05, 6, { color: () => WOOD.dark });
    const M = 20;
    for (let i = 0; i < M; i += 1) { const [p, q] = [(i / M) * 6.283, ((i + 1) / M) * 6.283]; t.glow.quad([[0, 0, 0.02], [Math.cos(p) * 0.95, Math.sin(p) * 0.95, 0.02], [Math.cos(q) * 0.95, Math.sin(q) * 0.95, 0.02], [0, 0, 0.02]], UV, [Math.sin((p + q) / 2) > 0.2 ? '#e6f6c0' : Math.sin((p + q) / 2) < -0.5 ? '#9cc88c' : '#cdeab0'], [1]); }
    t.wood.box(0, 0, 0.1, 0.07, 1.8, 0.06, { color: WOOD.hi });
    t.wood.box(0, 0, 0.1, 1.8, 0.07, 0.06, { color: WOOD.hi, along: true });
    t.wood.box(0, -1.12, 0.2, 2.1, 0.09, 0.4, { color: WOOD.hi, along: true });
    for (const x of [-0.6, 0.62]) { t.plain.cyl(x, -1.07, 0.22, 0.1, 0.13, 0.17, 9, '#c9765a'); vineLeaves(t.leaf, sagLine(t.world(x - 0.2, -0.76, 0.22), t.world(x + 0.2, -0.76, 0.28), -0.1, 5), 0.025, 0.14, r, 0.3); }
  }
  // 梯子：靠在書牆上
  {
    const a = 1.62;
    const p = (y: number, q: number, x: number) => new Vector3(Math.sin(a) * q + Math.cos(a) * x, y, Math.cos(a) * q - Math.sin(a) * x);
    for (const x of [-0.26, 0.26]) stick(t.smooth, p(0, ROOM_R - 1.5, x), p(5.2, ROOM_R - 0.62, x), 0.04);
    for (let k = 1; k < 13; k += 1) stick(t.smooth, p(k * 0.4, ROOM_R - 1.5 + 0.88 * ((k * 0.4) / 5.2), -0.26), p(k * 0.4, ROOM_R - 1.5 + 0.88 * ((k * 0.4) / 5.2), 0.26), 0.028);
  }

  // 桌子、兩張面對面的小沙發、檯燈、攤開的書
  const glows: Vector3[] = [];
  TABLES.forEach((q, i) => {
    t.at(q.x, 0, q.z);
    logTable(t, lampsAt, i + 1);
    glows.push(t.world(0.2, 1.1, 0));
    const [c, hi] = i ? ['#a34c56', '#d07c80'] : ['#4f7f6c', '#7cb096'];
    for (const z of [1, -1]) { t.at(q.x, 0, q.z + z * 0.98, z > 0 ? Math.PI : 0); armchair(t, c, hi); }
    t.at(q.x, 0, q.z);
    t.plain.cyl(0, 0.006, 0, 1.75, 1.75, 0.004, 30, i ? '#7f5a78' : '#4f7a78', 1, i ? '#7f5a78' : '#4f7a78');
    t.plain.cyl(0, 0.0105, 0, 1.6, 1.6, 0.004, 30, '#e2c68e', 1, '#e2c68e');
    t.plain.cyl(0, 0.015, 0, 1.5, 1.5, 0.004, 30, i ? '#9a7090' : '#6a9890', 1, i ? '#9a7090' : '#6a9890');
  });
  // 地上一疊一疊的書
  for (const [x, z, n] of [[-1.9, -4.2, 6], [-4.5, 2.7, 4], [4.9, 0.5, 5], [-2.6, 4.1, 4], [4.6, -1.4, 3]] as const) for (let k = 0; k < n; k += 1) { t.at(x + (r() - 0.5) * 0.06, 0, z + (r() - 0.5) * 0.06, r() * 3); t.plain.box(0, 0.045 + k * 0.08, 0, 0.42 - k * 0.02, 0.075, 0.3, { color: pick(BOOKS, r()) }); t.plain.box(0.012, 0.045 + k * 0.08, 0.004, 0.41 - k * 0.02, 0.05, 0.302, { color: '#f4ead2' }); }
  // 從圓頂垂下來的橡實燈，高高低低
  for (const [x, y, z, k, on] of [[0.2, 5.5, 0.2, 1.8, 1], [-1.5, 6, -1.4, 1.3, 1], [1.7, 6.3, -0.8, 1.3, 0], [-1.2, 6.8, 1.8, 1.2, 0], [1.9, 5.8, 2.4, 1.4, 1], [-2.7, 6.1, 0.4, 1.1, 0], [0.6, 7, -2, 1.1, 0]] as const) {
    acorn(t, new Vector3(x, y, z), on ? lampsAt : null, k, 1);
    t.smooth.tube([new Vector3(x, y, z), new Vector3(x * 0.9, (y + 11.6) / 2, z * 0.9), new Vector3(x * 0.7, 11.6, z * 0.7)], () => 0.014, 4, { color: () => '#5d4a30' });
    if (on) glows.push(new Vector3(x, y - 0.3 * k, z));
  }
  // 繞著圓頂往上轉的一串小燈
  for (let i = 0; i < 96; i += 1) { const [a, y] = [i * 0.2, 5.75 + i * 0.045]; const d = (ROOM_R - 0.28) * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 5.4) / 6.6) ** 2)); t.lamp.ball(spot(Math.sin(a) * d, y + 0.05 * Math.sin(i * 0.8), Math.cos(a) * d), 0.035, 0.045, 0.035, '#ffffff', 5); }
  return glows;
}
// 剖開的原木桌：書、墨水、橡實檯燈
export function logTable(t: Parts, lampsAt: Lamp[], k: number): void {
  const s = t.smooth;
  s.revolve(t.put(0, 0, 0), [[0.36, 0, BARK.dark], [0.27, 0.1, BARK.mid], [0.24, 0.4, BARK.base], [0.32, 0.6, BARK.mid]], 12, { wob: 0.05 });
  s.revolve(t.put(0, 0.6, 0), [[0.3, 0, BARK.deep], [0.6, 0.01, BARK.dark], [0.64, 0.06, BARK.mid], [0.61, 0.11, BARK.light], [0.57, 0.115, '#d8ab70'], [0.4, 0.117, '#e9c48c'], [0.38, 0.118, '#cf9f66'], [0.2, 0.119, '#e9c48c'], [0.01, 0.12, '#c99a62']], 20, { wob: 0.02 });
  const col = ['#5b9a86', '#c9604a', '#6c86b8'][k % 3]!;
  for (const z of [0.3, -0.3]) {
    const f = Math.sign(z);
    for (const x of [-0.1, 0.1]) t.plain.quad([[x - 0.1, 0.735, z - 0.12], [x - 0.1, 0.735, z + 0.12], [x + 0.1, 0.735, z + 0.12], [x + 0.1, 0.735, z - 0.12]].map(([a, b, c]) => [a! * f - 0.1, b! + (Math.abs(a!) > 0.15 ? 0 : 0.016), c!] as V3) as [V3, V3, V3, V3], UV, ['#fbf3df'], [x * f < 0 ? 1 : 0.93], [0, 1, 0]);
    t.plain.box(-0.1, 0.727, z, 0.43, 0.012, 0.27, { color: col });
    for (let i = 0; i < 4; i += 1) for (const x of [-0.2, 0]) t.plain.box(x, 0.748, z - 0.075 + i * 0.048, 0.12, 0.002, 0.008, { color: '#b8a888' });
  }
  t.plain.box(-0.42, 0.75, 0.02, 0.2, 0.06, 0.26, { color: BOOKS[(k * 3) % 9]! });
  t.plain.box(-0.41, 0.805, 0.01, 0.18, 0.05, 0.24, { color: BOOKS[(k * 5 + 2) % 9]! });
  // 彎彎的小樹枝撐著檯燈
  s.tube([t.world(0.44, 0.72, 0), t.world(0.5, 0.98, 0), t.world(0.42, 1.24, 0), t.world(0.2, 1.3, 0)], (u) => 0.03 - 0.012 * u, 6, { color: () => BARK.mid });
  s.revolve(t.put(0.44, 0.715, 0), [[0.11, 0, BARK.dark], [0.09, 0.03, BARK.light], [0.02, 0.045, BARK.mid]], 10);
  acorn(t, t.world(0.2, 1.27, 0), lampsAt, 0.9, 0.95);
}
// 小沙發：面朝 +z
function armchair(t: Parts, c: string, hi: string): void {
  const s = t.smooth;
  s.ball(t.put(0, 0.3, 0.02), 0.44, 0.17, 0.4, c, 16, 0.6);
  s.ball(t.put(0, 0.385, 0.05), 0.36, 0.09, 0.33, hi, 14, 0.8);
  s.ball(t.put(0, 0.66, -0.34, 0, -0.14), 0.46, 0.46, 0.15, c, 18, 0.62);
  s.ball(t.put(0, 0.72, -0.27, 0, -0.14), 0.32, 0.3, 0.12, hi, 14, 0.8);
  for (const x of [-1, 1]) { s.ball(t.put(x * 0.42, 0.44, -0.02), 0.12, 0.15, 0.37, c, 12, 0.62); for (const z of [-0.24, 0.26]) t.plain.cyl(x * 0.28, 0, z, 0.03, 0.045, 0.2, 7, WOOD.deep); }
}

// ═══════════════════ 蘑菇 ═══════════════════
export const SHROOMS = [['#7fd8d4', '#c8f6ee'], ['#b79bea', '#e4d6ff'], ['#f3a3c0', '#ffdbe6'], ['#a5dc7c', '#e2fac2']] as const;
export const GLOWS = ['#58e6e0', '#a884ff', '#ff86b4', '#9cf060'] as const;
export interface Pool { x: number; y: number; z: number; r: number; color: string }
// 一叢三朵（跟 2D 一樣）：中間高、兩邊矮
export function cluster(t: Parts, pools: Pool[], x: number, z: number, k: number, size: number, r: Rand, y = meshAt(x, z)): void {
  const [cap, hi] = SHROOMS[k % 4]!;
  const turn = r() * 6;
  for (const [d, h, q, a] of [[0, 1.05, 0.5, 0], [0.42, 0.55, 0.3, 0], [0.4, 0.5, 0.27, 2.6], [0.62, 0.26, 0.15, 1.3]] as const) {
    const [px1, pz1] = [x + Math.sin(turn + a) * d * size, z + Math.cos(turn + a) * d * size];
    mushroom(t.shine, t.shine, t.shine, px1, y - 0.03, pz1, { r: q * size, dome: q * 0.95 * size, h: h * size, stem: 0.085 * size * (0.5 + q), cap, hi, dark: cap, ...(q > 0.2 ? { dots: '#ffffff' } : {}), seed: Math.round(x * 7 + z * 3), n: q > 0.2 ? 11 : 8 }, d ? 0.16 : 0.05, turn + a, hi);
  }
  pools.push({ x, y: y + 0.08, z, r: 1.5 * size + 0.5, color: GLOWS[k % 4]! });
}
type StallKey = 'cookie' | 'tea' | 'soup';
const STALL: Record<StallKey, { cap: string; hi: string; dark: string; sign: SignName; menu: SignName }> = {
  cookie: { cap: '#e0a040', hi: '#f6cc78', dark: '#b0742a', sign: '熊蜂餅乾屋', menu: '蜂蜜堅果餅' },
  tea: { cap: '#8a78c8', hi: '#b8a8ea', dark: '#6354a0', sign: '莓果茶屋', menu: '莓果茶' },
  soup: { cap: '#d2574a', hi: '#f08a74', dark: '#a03a38', sign: '菇菇湯鍋', menu: '蘑菇濃湯' },
};
export interface Puff { x: number; y: number; z: number; size: number; rise: number }
// 大蘑菇店：正面朝 ry 的 +z；回傳老闆站的地方
export function stall(t: Parts, key: StallKey, x: number, z: number, ry: number, lampsAt: Lamp[], puffs: Puff[], r: Rand): { x: number; y: number; z: number; ry: number } {
  const o = STALL[key];
  const y0 = meshAt(x, z) - 0.05;
  t.at(x, y0, z, ry);
  const s = t.smooth;
  // 胖胖的菇柄，前面挖空當店面
  const N = 44;
  const rad = (y: number) => 1.32 + 0.42 * Math.exp(-y / 0.45) + 0.12 * smooth(1.9, 2.8, y);
  const hole = (u: number, y: number, pad = 0) => Math.abs(u) < 1.02 + pad && (Math.abs(u) / (1.02 + pad)) ** 3 + (Math.abs(y - 1.55) / (0.62 + pad)) ** 3 < 1;
  const inv = t.m.clone().invert();
  const v = new Vector3();
  const local = (px1: number, py: number, pz: number) => v.set(px1, py, pz).applyMatrix4(inv);
  s.skin(22, N, (i, k) => {
    const [y, a] = [(k / 22) * 2.85, ((i % N) / N) * 6.283];
    const d = rad(y) * (1 + 0.012 * Math.sin(a * 9));
    const p = t.world(Math.sin(a) * d, y, Math.cos(a) * d);
    return { p: [p.x, p.y, p.z], uv: [0, 0], c: Math.sin(a * 9) > 0.3 ? '#f4e8cc' : '#e9d9b6', s: 0.74 + 0.26 * smooth(0, 0.7, y) - 0.16 * smooth(2.2, 2.85, y) };
  }, { closed: true, skip: (a, b, c) => { const q = local(a, b, c); return q.z > 0 && hole(q.x, q.y); } });
  // 裡面：暖暖的木頭色，一排架子
  s.skin(4, 20, (i, k) => { const a = ((i % 20) / 20) * 6.283; const p = t.world(Math.sin(a) * 1.2, 0.5 + k * 0.6, Math.cos(a) * 1.2); return { p: [p.x, p.y, p.z], uv: [0, 0], c: '#9a6a4a', s: 0.75 + 0.06 * k }; }, { closed: true, flip: true, skip: (a, b, c) => { const q = local(a, b, c); return q.z > 0.4; } });
  // 窗框
  const rim = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 6.283; const [sn, cs] = [Math.sin(a), Math.cos(a)]; const [u, y] = [1.04 * Math.sign(sn) * Math.abs(sn) ** 0.667, 1.55 + 0.64 * Math.sign(cs) * Math.abs(cs) ** 0.667]; return t.world(u, y, Math.sqrt(Math.max(0.1, rad(y) ** 2 - u * u)) + 0.02); });
  s.tube(rim, () => 0.085, 7, { color: () => WOOD.dark, shade: 0.3 });
  for (const y of [1.62, 1.98]) t.wood.box(0, y, -0.86, 1.5, 0.04, 0.3, { color: WOOD.hi, along: true });
  for (let i = 0; i < 9; i += 1) for (const y of [1.64, 2]) if (r() < 0.85) t.plain.cyl(-0.66 + i * 0.165, y, -0.84, 0.055, 0.06, 0.15 + r() * 0.08, 8, pick(['#f0dcae', '#d98a68', '#8fae5a', '#e0a24c', '#8a78c8'], r()), 0.9, '#fbf0d8');
  // 檯面：剖開的原木，前面掛菜單
  t.wood.box(0, 0.98, 1.5, 2.7, 0.11, 0.66, { color: WOOD.base, top: WOOD.hi, along: true, ao: 0.8 });
  for (const q of [-1.2, 1.2]) stick(t.bark, t.world(q, -0.1, 1.62), t.world(q, 0.94, 1.62), 0.08, 0.07);
  t.board(o.menu, 0, 0.62, 1.8, 1.55);
  // 傘：稍微歪一邊
  const cap = t.put(0, 2.72, -0.05, 0, 0.05, 0.035);
  const shape: Shroom = { r: 2.45, dome: 1.62, h: 0, stem: 1.25, cap: o.cap, hi: o.hi, dark: o.dark, dots: '#fff4dc', seed: 40 + key.length * 7, n: 40 };
  mushroomCap(s, s, cap, shape);
  t.board(o.sign, 0, 2.42, 1.92, 1.9);
  for (const q of [-0.8, 0.8]) stick(s, t.world(q, 2.62, 1.9), t.world(q * 0.95, 2.86, 1.75), 0.016);
  // 兩盞橡實燈、腳邊的小蘑菇
  for (const q of [-1.62, 1.62]) { const p = t.world(q, 2.42, 1.35); acorn(t, p, q > 0 ? lampsAt : null, 1.1, 1.15); s.tube([p, t.world(q, 2.72, 1.3)], () => 0.012, 4, { color: () => BARK.dark }); }
  for (const [a, d, k] of [[1.9, 1.95, 1], [-2.1, 2, 0.8], [2.5, 1.85, 0.7]] as const) { const p = t.world(Math.sin(a) * d, 0, Math.cos(a) * d); mushroom(s, s, s, p.x, meshAt(p.x, p.z) - 0.02, p.z, { r: 0.3 * k, dome: 0.26 * k, h: 0.42 * k, stem: 0.08 * k, cap: o.cap, hi: o.hi, dark: o.dark, dots: '#fff4dc', n: 14 }, 0.12, a); }
  // 賣的東西
  const top = 1.036;
  if (key === 'cookie') {
    for (const q of [-0.85, 0.05, 0.85]) {
      t.wood.box(q, top + 0.02, 1.56, 0.62, 0.035, 0.42, { color: '#d8a868', along: true });
      for (let i = 0; i < 6; i += 1) for (let k = 0; k < 2; k += 1) {
        const [cx, cz] = [q - 0.2 + (i % 3) * 0.2 + k * 0.03, 1.46 + Math.floor(i / 3) * 0.2];
        t.plain.cyl(cx, top + 0.04 + k * 0.04, cz, 0.088, 0.082, 0.034, 12, '#b9783a', 0.9, '#edbe72');
        if (k) for (const [a, b] of [[-0.03, 0.02], [0.03, -0.01], [0, -0.04]] as const) t.plain.box(cx + a, top + 0.118, cz + b, 0.022, 0.012, 0.022, { color: '#7c4a26', noBottom: true });
      }
    }
    // 蜂蜜罐
    t.plain.cyl(-0.4, top, 1.32, 0.1, 0.1, 0.2, 12, '#f0b03c', 0.9, '#ffd97a'); t.plain.cyl(-0.4, top + 0.2, 1.32, 0.11, 0.09, 0.05, 12, WOOD.dark, 1, WOOD.base);
  } else if (key === 'tea') {
    for (let i = 0; i < 8; i += 1) {
      const q = -1 + i * 0.285;
      const [c1, c2] = i % 2 ? ['#cf4f78', '#e8708f'] : ['#6a62c8', '#8a80e8'];
      t.plain.cyl(q, top, 1.6, 0.062, 0.078, 0.2, 12, c1, 0.92, c2);
      t.plain.cyl(q, top + 0.2, 1.6, 0.082, 0.084, 0.05, 12, '#f2f8ee', 1);
      s.ball(t.put(q + 0.05, top + 0.25, 1.6), 0.034, 0.034, 0.034, i % 2 ? '#8a80e8' : '#e8708f', 8);
      if (i % 3 === 0) puffs.push({ ...xyz(t.world(q, top + 0.3, 1.6)), size: 0.2, rise: 0.55 });
    }
    s.ball(t.put(0.1, top + 0.16, 1.32), 0.2, 0.17, 0.2, '#e9dcbc', 14); s.tube([t.world(0.28, top + 0.14, 1.32), t.world(0.4, top + 0.2, 1.32), t.world(0.46, top + 0.31, 1.32)], () => 0.028, 6, { color: () => '#e9dcbc' });
  } else {
    const q = 0.72;
    s.revolve(t.put(q, top, 1.5), [[0.3, 0, '#3f4448'], [0.37, 0.08, '#4c5258'], [0.38, 0.28, '#5c646a'], [0.41, 0.31, '#6c747a'], [0.37, 0.33, '#4c5258'], [0.35, 0.27, '#eccf98'], [0.01, 0.275, '#f2dcae']], 22);
    for (const [a, b] of [[0.1, 0.05], [-0.13, 0.08], [0.02, -0.14]] as const) s.ball(t.put(q + a, top + 0.28, 1.5 + b), 0.06, 0.03, 0.06, '#b8784a', 8);
    for (let i = 0; i < 3; i += 1) puffs.push({ ...xyz(t.world(q - 0.1 + i * 0.1, top + 0.36, 1.5)), size: 0.42, rise: 1.15 });
    for (let i = 0; i < 4; i += 1) { t.plain.cyl(-1.05 + i * 0.32, top, 1.58, 0.07, 0.125, 0.09, 12, '#f2ead6', 0.85); t.plain.cyl(-1.05 + i * 0.32, top + 0.08, 1.58, 0.112, 0.112, 0.012, 12, '#eccf98', 1, '#eccf98'); s.ball(t.put(-1.05 + i * 0.32, top + 0.095, 1.58), 0.04, 0.02, 0.04, '#b8784a', 7); }
  }
  const p = t.world(0, 0.36, 0.42);
  return { x: p.x, y: p.y, z: p.z, ry };
}
export const xyz = (v: Vector3) => ({ x: v.x, y: v.y, z: v.z });

// ═══════════════════ 空地上的東西 ═══════════════════
// 苔蘚長椅：面朝 +z，倒下的樹根當椅背
export function mossBench(t: Parts, r: Rand): void {
  const arc = Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return t.world(u * 1.28, 0.42 + 0.42 * (1 - u * u) ** 0.7, -0.36 + 0.12 * u * u); });
  t.bark.tube(arc, (u) => 0.15 + 0.06 * Math.sin(u * Math.PI), 10, { caps: true, wob: 0.06, moss: (u, up) => 0.9 * Math.max(0, up) * (0.7 + 0.4 * Math.sin(u * 14)) });
  t.bark.tube([-1.08, -0.4, 0.4, 1.08].map((x) => t.world(x, 0.27, 0.04)), () => 0.25, 14, { caps: true, moss: (_u, up) => (up > 0.2 ? 1 : 0.2) });
  for (const x of [-0.8, 0.8]) t.bark.tube([t.world(x, 0.12, -0.32), t.world(x, 0.12, 0.34)], () => 0.13, 9, { caps: true });
  // 厚厚的苔蘚坐墊
  for (let i = 0; i < 26; i += 1) { const x = -0.98 + r() * 1.96; t.smooth.ball(t.put(x, 0.455 + r() * 0.02, -0.06 + (r() - 0.5) * 0.26), 0.13 + r() * 0.06, 0.05, 0.12 + r() * 0.05, pick([MOSS.base, MOSS.light, MOSS.dark, MOSS.light], r()), 8, 0.7); }
  for (const x of [-1.05, 0.95]) mushroom(t.smooth, t.smooth, t.smooth, ...(t.world(x, 0.02, 0.42).toArray() as V3), { r: 0.1, dome: 0.1, h: 0.14, stem: 0.03, cap: '#d2574a', hi: '#f08a74', dark: '#a03a38', dots: '#fff4dc', n: 10 });
  for (let i = 0; i < 9; i += 1) { const u = r() * 2 - 1; vineLeaves(t.leaf, [t.world(u * 1.1, 0.95 - u * u * 0.3, -0.3), t.world(u * 1.1 + 0.1, 0.9 - u * u * 0.3, -0.22)], 0.06, 0.09, r, 0.5); }
}
// 彎彎的樹枝路燈，掛一盞橡實
export function branchLamp(t: Parts, x: number, z: number, turn: number, lampsAt: Lamp[], pools: Pool[]): void {
  const y = meshAt(x, z);
  t.at(x, y - 0.1, z, turn);
  bough(t.bark, [t.world(-0.08, 0, 0), t.world(-0.16, 0.8, 0.02), t.world(-0.1, 1.6, -0.02), t.world(0.08, 2.15, 0), t.world(0.36, 2.35, 0), t.world(0.56, 2.24, 0)], 0.1, 0.03, 0.5);
  vineLeaves(t.leaf, [t.world(-0.12, 1.7, 0), t.world(0.05, 2.2, 0.03), t.world(0.4, 2.38, 0)], 0.05, 0.14, seeded(Math.round(x * 9 + z)), 0.15);
  const p = t.world(0.56, 2.22, 0);
  acorn(t, p, lampsAt, 1.25, 1.2);
  pools.push({ x: p.x, y: meshAt(p.x, p.z) + 0.07, z: p.z, r: 2.3, color: '#ff9a48' });
}
// 年輪台：立起來的巨木切片，插著小旗。正面朝 +z
export function ringStand(t: Parts, ring: Geo, r: Rand): void {
  ring.m.copy(t.m);
  const y = 1.42;
  const m = t.put(0, y, 0, 0, Math.PI / 2 - 0.1);
  t.bark.revolve(m, [[1.28, -0.2, '#ffffff'], [1.32, 0, '#ffffff'], [1.28, 0.2, '#ffffff']], 30, { wob: 0.02 });
  for (const [z, f] of [[0.215, 1], [-0.215, -1]] as const) ring.quad([[-1.3 * f, y - 1.3 + 0, z + 0.13], [1.3 * f, y - 1.3, z + 0.13], [1.3 * f, y + 1.3, z - 0.13], [-1.3 * f, y + 1.3, z - 0.13]], UV, ['#ffffff'], [1]);
  for (const [x, py, c] of [[0.2, 1.62, '#d2574a'], [0.5, 1.9, '#5b9a86'], [0.78, 1.42, '#6c86b8'], [-0.42, 2, '#e0a040']] as const) { t.plain.box(x, py + 0.1, 0.33, 0.02, 0.26, 0.02, { color: WOOD.deep }); t.plain.quad([[x + 0.01, py + 0.09, 0.33], [x + 0.2, py + 0.16, 0.36], [x + 0.01, py + 0.23, 0.33], [x + 0.01, py + 0.09, 0.33]], UV, [c], [1]); }
  for (const x of [-0.95, 0.95]) stick(t.bark, t.world(x, -0.15, 0.55), t.world(x * 0.72, 0.62, -0.05), 0.13, 0.1, 0.8);
  for (let i = 0; i < 16; i += 1) t.smooth.ball(t.put(-1.1 + i * 0.145, 0.06 + r() * 0.06, 0.05 + (r() - 0.5) * 0.4), 0.17, 0.12, 0.17, pick([MOSS.base, MOSS.dark, MOSS.light], r()), 8);
}
// 會發光的蘑菇圈
export const FAIRY = { x: 6.9, z: 13.4, r: 1.95 };
export function fairyRing(t: Parts, pools: Pool[], r: Rand): void {
  for (let i = 0; i < 13; i += 1) {
    const a = (i / 13) * 6.283 + 0.29;
    const [x, z, k, q] = [FAIRY.x + Math.sin(a) * FAIRY.r, FAIRY.z + Math.cos(a) * FAIRY.r, i % 4, 0.5 + (i % 3) * 0.16];
    const [cap, hi] = SHROOMS[k]!;
    mushroom(t.shine, t.shine, t.shine, x, meshAt(x, z) - 0.02, z, { r: 0.42 * q, dome: 0.4 * q, h: 0.75 * q, stem: 0.08 * q, cap, hi, dark: cap, dots: '#ffffff', seed: i, n: 14 }, 0.08 + r() * 0.1, a, hi);
    if (r() < 0.8) mushroom(t.shine, t.shine, t.shine, x + 0.22 * (r() - 0.5) + 0.2, meshAt(x, z) - 0.02, z + 0.2 * (r() - 0.5), { r: 0.17 * q, dome: 0.18 * q, h: 0.3 * q, stem: 0.04 * q, cap, hi, dark: cap, n: 9 }, 0.1, a, hi);
    if (i % 2) pools.push({ x, y: meshAt(x, z) + 0.06, z, r: 1.3, color: GLOWS[k]! });
  }
  pools.push({ x: FAIRY.x, y: meshAt(FAIRY.x, FAIRY.z) + 0.05, z: FAIRY.z, r: 2.7, color: '#7ee6a0' });
}

// ═══════════════════ 樹根隧道、車站 ═══════════════════
// d 是洞口在鐵軌上的位置，out 是從洞口往外的方向（沿著 d 變大是 1）
export function portal(t: Parts, d: number, out: 1 | -1, sign: boolean, seed: number): void {
  const p = TRACK.at(d);
  const ry = Math.atan2(p.tx * out, p.tz * out);
  t.at(p.x, p.y, p.z, ry);
  const r = seeded(seed);
  // 一圈石頭
  const ST = 13;
  for (let i = 0; i < ST; i += 1) {
    const a = ((i + 0.5) / ST - 0.5) * Math.PI;
    const m = t.put(Math.sin(a) * 1.62, 1.12 + Math.cos(a) * 1.62, 0.05, 0, 0, -a);
    for (const g of [t.plain]) { g.m.copy(m); g.box(0, 0, 0, 0.4, 0.44, 0.66, { color: i % 2 ? '#a9a294' : '#c3bcab', ao: 0.85 }); }
  }
  t.plain.m.copy(t.m);
  for (const x of [-1.62, 1.62]) for (let k = 0; k < 4; k += 1) t.plain.box(x + (r() - 0.5) * 0.05, 0.92 - k * 0.36, 0.05, 0.46, 0.34, 0.68, { color: k % 2 ? '#a9a294' : '#c3bcab', ao: 0.8 });
  // 長滿草的土丘，洞的地方挖開
  const inv = t.m.clone().invert();
  const v = new Vector3();
  const [N, K] = [40, 14];
  t.bark.skin(K, N, (i, k) => {
    const a = ((i % N) / N) * 6.283;
    const b = (k / K) * (Math.PI / 2);
    const w = 1 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + k);
    const q = t.world(Math.sin(a) * Math.cos(b) * 3.7 * w, -0.9 + Math.sin(b) ** 0.8 * 4.5, -2.3 + Math.cos(a) * Math.cos(b) * 2.55 * w);
    return { p: [q.x, q.y, q.z], uv: [(i / N) * 7, k * 0.12], c: '#e6f0d8', s: 0.72 + 0.28 * (k / K), moss: 1 };
  }, { closed: true, skip: (x, y, z) => { const q = v.set(x, y, z).applyMatrix4(inv); const front = Math.abs(q.x) < 1.6 && q.y < 1.12 + Math.sqrt(Math.max(0, 1.6 * 1.6 - q.x * q.x)) && q.z > -2; if (front) return true; const n = TRACK.nearest(x, z); return n.dist < 1.75 && y < TRACK.at(n.d).y + 1.12 + Math.sqrt(Math.max(0, 1.75 * 1.75 - n.dist * n.dist)); } });
  // 抱著土丘的大樹根
  for (const [x0, y0, z0, x1, z1, w] of [[-1.9, 3.6, -2.8, -3.3, 0.9, 0.5], [2.1, 3.5, -2.8, 3, 1.1, 0.46], [0.4, 3.9, -2.6, 2.2, 0.75, 0.3]] as const) {
    const pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; const q = t.world(x0 + (x1 - x0) * u ** 0.8, 0, z0 + (z1 - z0) * u); return new Vector3(q.x, p.y + y0 * (1 - u ** 2.1) + 0.5 * Math.sin(u * Math.PI) - 0.3 * u, q.z); });
    bough(t.bark, pts, w, w * 0.45, 0.7);
  }
  if (sign) {
    t.board('鼴鼠列車站', 0, 3.08, 0.62, 2.4);
    for (const x of [-0.9, 0.9]) stick(t.bark, t.world(x, 3.3, 0.55), t.world(x, 3.9, -0.6), 0.03);
  }
}
// 樹根底下的隧道：深褐色的土、露出來的根，一路都是發光的菌菇
export function tunnel(t: Parts, r: Rand): void {
  const [a, b] = [PORTAL_E - 0.2, PORTAL_W + 0.4];
  const M = 34;
  const at = (k: number, ang: number, q: number) => { const p = TRACK.at(a + ((b - a) * k) / M); return new Vector3(p.x - p.tz * Math.sin(ang) * q, p.y + 1.12 + Math.cos(ang) * q, p.z + p.tx * Math.sin(ang) * q); };
  const n = 18;
  // 朝裡面
  t.bark.skin(M, n, (i, k) => { const ang = (i / n) * 6.283; const p = at(k, ang, 1.56 + 0.07 * Math.sin(i * 2.1 + k * 1.7)); if (p.y < TRACK.at(a + ((b - a) * k) / M).y) p.y = TRACK.at(a + ((b - a) * k) / M).y - 0.05; return { p: [p.x, p.y, p.z], uv: [(i / n) * 3, k * 0.2], c: '#a88468', s: 0.72, moss: 0.35 * Math.max(0, Math.cos(ang)) + 0.2 * r() }; }, { closed: true, flip: true });
  for (let k = 1; k < M; k += 1) {
    const ang = (r() - 0.5) * 3.6;
    const p = at(k + r() * 0.6, ang, 1.44);
    const kind = Math.floor(r() * 4);
    const [cap, hi] = SHROOMS[kind]!;
    const q = 0.1 + r() * 0.12;
    t.shine.ball(spot(p.x, p.y, p.z), q, q * 0.8, q, cap, 9, 0.8);
    t.shine.ball(spot(p.x, p.y - q * 0.3, p.z), q * 0.6, q * 0.5, q * 0.6, hi, 7, 0.9);
    if (k % 3 === 0) bough(t.bark, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((u) => at(k + u * 0.1, -1.9 + u * 0.475, 1.46 + 0.03 * Math.sin(u * 2 + k))), 0.09, 0.06, 0.2);
  }
}
// 把穿過隧道的樹根、樹幹、土挖掉：列車經過的那一管要是空的
export function bore(g: BufferGeometry): BufferGeometry {
  const [pos, index] = [g.getAttribute('position'), g.getIndex()!];
  const inside = (x: number, y: number, z: number) => {
    if (y > 4 || Math.hypot(x, z) > 17) return false;
    const { d, dist } = TRACK.nearest(x, z);
    if (dist > 1.36 || (d < PORTAL_E - 1.5 && d > 1.5)) return false;
    return Math.hypot(dist, y - TRACK.at(d).y - 1.12) < 1.36 && y > TRACK.at(d).y + 0.3;
  };
  const kept: number[] = [];
  const v = [0, 1, 2].map(() => new Vector3());
  for (let i = 0; i < index.count; i += 3) {
    const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    t.forEach((k, j) => v[j]!.fromBufferAttribute(pos, k));
    const [a, b, c] = v as [Vector3, Vector3, Vector3];
    const hit = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.34, 0.33, 0.33], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]].some(([p, q, r]) => inside(a.x * p! + b.x * q! + c.x * r!, a.y * p! + b.y * q! + c.y * r!, a.z * p! + b.z * q! + c.z * r!));
    if (!hit) kept.push(...t);
  }
  g.setIndex(kept);
  return g;
}
// 車站月台：從小路旁邊伸到鐵軌
export const DOCK = { x: -3.9, z: 14.6 };
export function station(t: Parts, lampsAt: Lamp[], pools: Pool[]): void {
  t.at(DOCK.x, 0, DOCK.z);
  for (let k = 0; k < 19; k += 1) { const z = -2.7 + k * 0.3; t.wood.box(0.35 + (k % 3) * 0.02, 0.1, z, 2.95, 0.09, 0.28, { color: ['#c4915c', '#b5804e', '#ca9861'][k % 3]!, along: true, ao: 0.7 }); }
  for (const z of [-2.5, 2.6]) for (const x of [-0.95, 1.7]) stick(t.bark, t.world(x, -0.3, z), t.world(x, 0.2, z), 0.1, 0.1, 0.6);
  // 站牌：一根樹枝、一塊木牌、一盞燈
  stick(t.bark, t.world(-0.75, 0.1, -2.45), t.world(-0.75, 2.55, -2.45), 0.08, 0.06, 0.4);
  t.board('鼴鼠列車站', -0.05, 2.2, -2.42, 1.5, true);
  const p = new Vector3(DOCK.x - 0.75, 2.9, DOCK.z + 2.5);
  stick(t.bark, new Vector3(p.x, 0.1, p.z), new Vector3(p.x, 2.95, p.z), 0.08, 0.05, 0.4);
  acorn(t, new Vector3(p.x + 0.2, 2.75, p.z), lampsAt, 1.2, 1.2);
  pools.push({ x: p.x + 0.4, y: 0.17, z: p.z - 0.2, r: 2.2, color: '#ff9a48' });
}

// ── 鼴鼠列車：圓滾滾的車頭、兩節小敞車。車頭朝 +z，y = 0 是軌頂 ──
export interface Car { body: Loft; lamp: Loft; wood: Geo }
const newCar = (): Car => ({ body: new Loft(), lamp: new Loft(), wood: new Geo(1.2) });
const wheel = (L: Loft, x: number, z: number, q = 0.17): void => L.revolve(spot(x, q, z, 0, 0, Math.PI / 2), [[0.02, 0.05, GOLD.base], [q * 0.6, 0.05, '#5a4f52'], [q, 0.04, '#3a3236'], [q, -0.04, '#3a3236'], [q * 0.6, -0.05, '#5a4f52'], [0.02, -0.05, '#5a4f52']].map(([a, b, c]) => [a as number, b as number, c as string] as const).reverse(), 12);
export const CAR = { head: 1.05, len: 1.75, gap: 0.24 };
export function moleHead(): Car {
  const c = newCar();
  const L = c.body;
  // 身體：前面圓、後面平
  const N = 26;
  const prof: [number, number][] = [[-1, 0.02], [-1, 0.62], [-0.9, 0.7], [-0.3, 0.74], [0.25, 0.72], [0.6, 0.62], [0.85, 0.44], [0.98, 0.22], [1.02, 0.01]];
  L.skin(prof.length - 1, N, (i, k) => {
    const a = ((i % N) / N) * 6.283;
    const [z, q] = prof[k]!;
    const y = 0.86 + Math.cos(a) * q * 0.98;
    return { p: [-Math.sin(a) * q * 0.95, Math.max(0.24, y), z], uv: [0, 0], c: Math.cos(a) > 0.35 ? '#6ba398' : '#4f7f78', s: 0.8 + 0.2 * Math.cos(a) };
  }, { closed: true });
  L.tube(Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.5) * 3.5; return new Vector3(Math.sin(a) * 0.71, 0.86 + Math.cos(a) * 0.735, -0.3); }), () => 0.035, 6, { color: () => GOLD.base });
  L.tube(Array.from({ length: 19 }, (_, i) => { const a = (i / 18 - 0.5) * 3.1; return new Vector3(Math.sin(a) * 0.72, 0.42, -0.1 + Math.cos(a) * 1.02); }), () => 0.05, 6, { color: () => GOLD.base });
  // 大大的眼睛就是車燈
  for (const x of [-0.33, 0.33]) {
    const m = spot(x, 1.12, 0.66, x * 0.9, Math.PI / 2 - 0.35);
    L.revolve(m, [[0.25, -0.14, GOLD.dark], [0.265, 0.05, GOLD.base], [0.23, 0.1, GOLD.hi], [0.19, 0.06, GOLD.base]], 18);
    c.lamp.revolve(m, [[0.2, 0.05, '#ffffff'], [0.14, 0.1, '#ffffff'], [0.01, 0.12, '#ffffff']], 16);
  }
  // 粉紅鼻子、鬍鬚、小耳朵、兩隻小手
  L.ball(spot(0, 0.86, 1.06), 0.14, 0.115, 0.12, '#f1a6ae', 14, 0.85);
  L.ball(spot(-0.035, 0.92, 1.15), 0.035, 0.025, 0.02, '#ffffff', 7, 1);
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) L.tube([new Vector3(s * 0.14, 0.82 + k * 0.03, 1), new Vector3(s * 0.4, 0.82 + k * 0.07, 1.04), new Vector3(s * 0.62, 0.79 + k * 0.13, 0.96)], () => 0.009, 4, { color: () => '#e9e2cf' });
    L.ball(spot(s * 0.42, 1.52, 0.02), 0.12, 0.13, 0.07, '#4f7f78', 10);
    L.ball(spot(s * 0.42, 1.52, 0.05), 0.07, 0.08, 0.05, '#f1a6ae', 8);
    L.ball(spot(s * 0.5, 0.36, 0.78), 0.16, 0.09, 0.2, '#f1a6ae', 10);
    for (const z of [-0.62, 0.32]) wheel(L, s * 0.36, z);
  }
  // 小煙囪、鈴鐺
  L.revolve(spot(0, 1.5, -0.55), [[0.09, 0, '#3a3236'], [0.08, 0.2, '#4c5258'], [0.13, 0.26, GOLD.base], [0.13, 0.31, GOLD.hi], [0.02, 0.31, '#2a2226']], 12);
  return c;
}
export const LANTERN: V3 = [0.56, 1.34, 0.5];
export const RIDER: V3 = [0, 0.66, -0.12];
export function moleCar(k: number): Car {
  const c = newCar();
  const L = c.body;
  // 半顆橡實殼一樣的車廂：上面開著
  const N = 30;
  const col = k ? '#b8794a' : '#c98d50';
  const oval = (a: number, q: number): [number, number] => { const [s, d] = [Math.sin(a), Math.cos(a)]; return [Math.sign(s) * Math.abs(s) ** 0.62 * 0.58 * q, Math.sign(d) * Math.abs(d) ** 0.62 * (CAR.len / 2) * q]; };
  const put = (prof: [number, number, string][], flip: boolean) => L.skin(prof.length - 1, N, (i, j) => { const [x, z] = oval(((i % N) / N) * 6.283, prof[j]![0]); return { p: [x, prof[j]![1], z], uv: [0, 0], c: prof[j]![2], s: 1 }; }, { closed: true, ...(flip ? { flip: true } : {}) });
  put([[0.62, 0.22, BARK.dark], [0.86, 0.3, BARK.mid], [0.98, 0.5, col], [1, 0.78, col], [1.04, 0.84, WOOD.hi], [0.98, 0.88, WOOD.hi], [0.9, 0.84, WOOD.base]], false);
  put([[0.5, 0.34, '#7a5238'], [0.86, 0.36, '#8a5e40'], [0.9, 0.84, '#a87850']], true);
  put([[0.88, 0.35, '#8a5e40'], [0.01, 0.35, '#9a6c48']], false);
  // 兩排木椅
  for (const z of [-0.12, 0.62]) { c.wood.at(0, 0, 0); c.wood.box(0, 0.6, z - (z > 0 ? 0.12 : 0), 0.96, 0.06, 0.34, { color: WOOD.hi, along: true }); c.wood.box(0, 0.47, z - (z > 0 ? 0.12 : 0), 0.9, 0.22, 0.05, { color: WOOD.dark }); c.wood.box(0, 0.86, z - 0.3, 0.98, 0.34, 0.05, { color: WOOD.base, along: true }); }
  L.tube(Array.from({ length: 25 }, (_, i) => { const [x, z] = oval((i / 24) * 6.283, 1.03); return new Vector3(x, 0.62, z); }), () => 0.03, 5, { color: () => GOLD.base });
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) wheel(L, s * 0.36, z);
  c.wood.at(0, 0, 0);
  c.wood.box(0, 0.24, CAR.len / 2 + 0.1, 0.07, 0.06, CAR.gap + 0.2, { color: '#4c4446' });
  // 車頭那側掛一盞、車尾兩盞小燈
  if (k) { L.tube([new Vector3(LANTERN[0], 0.8, LANTERN[2]), new Vector3(LANTERN[0] + 0.05, 1.3, LANTERN[2]), new Vector3(LANTERN[0] + 0.02, 1.46, LANTERN[2] + 0.1)], () => 0.022, 5, { color: () => BARK.dark }); c.lamp.ball(spot(LANTERN[0], LANTERN[1], LANTERN[2] + 0.1), 0.075, 0.1, 0.075, '#ffffff', 9, 1); L.ball(spot(LANTERN[0], LANTERN[1] + 0.1, LANTERN[2] + 0.1), 0.1, 0.05, 0.1, BARK.mid, 9); }
  if (k) for (const x of [-0.4, 0.4]) { c.lamp.ball(spot(x, 0.6, -0.9), 0.06, 0.07, 0.05, '#ffffff', 8, 1); L.ball(spot(x, 0.67, -0.88), 0.08, 0.04, 0.08, BARK.mid, 8); }
  return c;
}

// ═══════════════════ 樓梯、棧道、吊橋、樹屋 ═══════════════════
const TREAD = ['#cf9c66', '#c39059', '#c8965f', '#bb8650'];
const edgeLine = (s0: number, s1: number, side: number, gap: number, y: (s: number) => number): Vector3[] => { const n = Math.max(1, Math.round((s1 - s0) / gap)); return Array.from({ length: n + 1 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / n; const p = toWorld(s, side * (halfWidth(s) + 0.02)); return new Vector3(p.x, y(s), p.z); }); };
export function walkways(t: Parts, lampsAt: Lamp[], pools: Pool[], r: Rand): void {
  // 後門的小平台
  for (let s = AT.back + 1.9; s < AT.up0; s += 0.3) { t.on(s, 0); t.wood.box(0, -0.04, 0, 2 * halfWidth(s) + 0.3, 0.09, 0.32, { color: pick(TREAD, r()), along: true, ao: 0.7 }); }
  rail(t, edgeLine(AT.back + 2.2, AT.up0 - 0.2, 1, 0.62, () => 0), r);
  // 木樓梯：一階一階、兩邊的斜樑、撐在樹幹上的斜木
  const n = Math.round((AT.up1 - AT.up0) / STEP);
  for (let i = 0; i < n; i += 1) {
    const s = AT.up0 + (i + 0.5) * STEP;
    const y = heightAt(AT.up0 + (i + 1) * STEP);
    t.on(s, 0, 0, y);
    t.wood.box(0, -0.035, 0, 2.72, 0.07, STEP + 0.07, { color: TREAD[i % 4]!, along: true, ao: 0.8, top: TREAD[(i + 1) % 4]! });
    t.wood.box(0, -0.14, STEP / 2 - 0.02, 2.6, 0.16, 0.03, { color: '#7d5236', along: true });
    if (i % 6 === 3) {
      // 從外面那邊斜斜撐回樹幹
      const p = t.world(1.2, -0.2, 0);
      const d = Math.hypot(p.x, p.z);
      const q = Math.max(-0.3, y - 2.6);
      stick(t.bark, p, new Vector3((p.x / d) * 8.1, q, (p.z / d) * 8.1), 0.13, 0.16, 0.5, 7);
      const e = t.world(-1.3, -0.2, 0);
      stick(t.bark, t.world(1.35, -0.16, 0), new Vector3(e.x * 0.9, e.y - 0.05, e.z * 0.9), 0.09, 0.1, 0.3);
    }
  }
  for (const side of [-1, 1]) t.bark.tube(edgeLine(AT.up0, AT.up1, side, 0.7, (s) => heightAt(s) - 0.12), () => 0.12, 7, { moss: (_u, up) => 0.5 * Math.max(0, up) });
  rail(t, edgeLine(AT.up0 + 0.2, AT.up1, 1, 0.62, (s) => heightAt(s) + 0.05), r, 0.95);
  // 棧道、平台：一片一片的木板
  const deck = (a: number, b: number) => { for (let s = a; s < b; s += 0.3) { t.on(s, 0); t.wood.box(r() * 0.03, -0.045, 0, 2 * halfWidth(s) + 0.24 + r() * 0.08, 0.09, 0.285, { color: pick(TREAD, r()), along: true, ao: 0.7 }); } for (const side of [-1, 1]) t.bark.tube(edgeLine(a, b, side * 0.92, 0.6, (s) => heightAt(s) - 0.18), () => 0.11, 7, { moss: () => 0.3, caps: true }); };
  deck(AT.up1, AT.br0 + 0.1);
  deck(AT.br1 - 0.1, LENGTH + 0.35);
  const y = (s: number) => heightAt(s);
  rail(t, edgeLine(AT.up1, AT.br0, 1, 0.62, y), r);
  rail(t, edgeLine(AT.up1 + 0.6, AT.br0, -1, 0.62, y), r);
  rail(t, edgeLine(AT.br1, AT.west - 1.6, 1, 0.62, y), r);
  rail(t, edgeLine(AT.west + 3.6, LENGTH + 0.3, 1, 0.62, y), r);
  rail(t, edgeLine(AT.br1, LENGTH + 0.3, -1, 0.62, y), r);
  { const [a, b] = [toWorld(LENGTH + 0.3, -3.05), toWorld(LENGTH + 0.3, 1)]; rail(t, Array.from({ length: 7 }, (_, i) => new Vector3(a.x + ((b.x - a.x) * i) / 6, TOP + 0.5, a.z + ((b.z - a.z) * i) / 6)), r); }
  // 棧道上的橡實燈
  for (const [s, side] of [[AT.back + 2.6, 1], [AT.up0 + 4.2, 1], [AT.up0 + 9.6, 1], [AT.up0 + 15, 1], [AT.look - 2.6, 1], [AT.look + 2.6, -1], [AT.br1 + 0.9, 1], [AT.west + 3.4, -1], [AT.west + 8, 1], [AT.east - 3.4, 1]] as const) {
    const q = toWorld(s, side * (halfWidth(s) + 0.05));
    const h = heightAt(s);
    const f = frameAt(s);
    const [ix, iz] = [f.tz * side * 0.32, -f.tx * side * 0.32];
    bough(t.bark, [new Vector3(q.x, h - 0.1, q.z), new Vector3(q.x - ix * 0.2, h + 1.2, q.z - iz * 0.2), new Vector3(q.x, h + 2.02, q.z), new Vector3(q.x + ix, h + 2.12, q.z + iz)], 0.075, 0.03, 0.4);
    acorn(t, new Vector3(q.x + ix, h + 2.1, q.z + iz), lampsAt, 1.15, 1.1);
    const c = toWorld(s, side * (halfWidth(s) - 0.5));
    if (s > AT.up1 || s < AT.up0) pools.push({ x: c.x, y: h + 0.03, z: c.z, r: 1.7, color: '#ff9a48' });
  }
}
// 藤蔓吊橋：木板、粗藤當扶手、一條一條垂下來的藤和花（畫在自己那幾塊網格，才能一起晃）
export function vineBridge(wood: Geo, vine: Loft, leaf: Geo, r: Rand): void {
  const L = AT.br1 - AT.br0;
  const n = Math.round(L / 0.36);
  const T = new Parts();
  for (let i = 0; i < n; i += 1) { const s = AT.br0 + ((i + 0.5) * L) / n; T.on(s, 0); wood.m.copy(T.m); wood.box((r() - 0.5) * 0.06, -0.035, 0, 1.92 + r() * 0.12, 0.07, 0.3, { color: pick(TREAD, r()), along: true, ao: 0.7 }); }
  for (const side of [-1, 1]) {
    const at = (s: number, h: number) => { const q = toWorld(s, side * 0.98); return new Vector3(q.x, heightAt(s) + h, q.z); };
    const M = 20;
    const line = (h0: number, h1: number, off = 0) => Array.from({ length: M + 1 }, (_, i) => { const u = i / M; const p = at(AT.br0 - 0.1 + (L + 0.2) * u, h1 + (h0 - h1) * (2 * u - 1) ** 2); p.y += off * Math.sin(u * 30); return p; });
    const top = line(1.32, 0.92);
    vine.tube(top, () => 0.052, 7, { color: () => '#8a9a68', moss: () => 0.55 });
    vine.tube(line(1.3, 0.94, 0.045), () => 0.028, 5, { color: () => '#7a9a58', moss: () => 0.7 });
    vine.tube(line(0.02, 0.02), () => 0.05, 6, { color: () => '#8a7a58', moss: () => 0.4 });
    vineLeaves(leaf, top, 0.05, 0.13, r, 0.2);
    for (let i = 1; i < M; i += 1) { const a = top[i]!; const b = at(AT.br0 + (L * i) / M, 0); const seg = [a, a.clone().lerp(b, 0.5).add(new Vector3(0.03 * Math.sin(i * 3), 0, 0.03)), b]; vine.tube(seg, () => 0.016, 4, { color: () => '#7a9a58' }); if (i % 2) vineLeaves(leaf, seg, 0.12, 0.09, r, 0.25); }
  }
}
// 橋頭的柱子
export function bridgePosts(t: Parts): void {
  for (const s of [AT.br0 - 0.12, AT.br1 + 0.12]) for (const side of [-1, 1]) { const q = toWorld(s, side * 1.02); stick(t.bark, new Vector3(q.x, TOP - 0.5, q.z), new Vector3(q.x, TOP + 1.55, q.z), 0.13, 0.1, 0.5, 8); t.smooth.ball(spot(q.x, TOP + 1.56, q.z), 0.15, 0.09, 0.15, MOSS.base, 9); }
}
// 樹屋：圓圓的木板牆、又大又彎的屋頂，稍微歪。正面朝 +z；k 0 西（茅草、紅門）、1 東（苔蘚、綠門）
export function hut(t: Parts, k: 0 | 1, lampsAt: Lamp[], puffs: Puff[], r: Rand): void {
  const [R, H] = [1.72, 2.25];
  const wall = k ? '#d9b07a' : '#cf9f6c';
  const n = 22;
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [(i / n) * 6.283, ((i + 1) / n) * 6.283];
    const tone = pick([wall, '#c89662', '#dcb27c'], r());
    t.plank.quad([[Math.sin(a) * R, 0, Math.cos(a) * R], [Math.sin(b) * R, 0, Math.cos(b) * R], [Math.sin(b) * R, H, Math.cos(b) * R], [Math.sin(a) * R, H, Math.cos(a) * R]], [[i * 0.49, 0], [i * 0.49 + 0.49, 0], [i * 0.49 + 0.49, H], [i * 0.49, H]], [tone], [0.72, 0.72, 0.9, 0.9]);
  }
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.283 + 0.44; stick(t.bark, t.world(Math.sin(a) * R, -0.1, Math.cos(a) * R), t.world(Math.sin(a) * R, H + 0.1, Math.cos(a) * R), 0.1, 0.08, 0.4, 7); }
  // 屋頂：越往上越尖，屋簷往上翹一點
  const roof = k ? ['#7d9446', '#8fa650', '#a3b85c'] : ['#a87a42', '#c2914e', '#d8ab68'];
  t.roof.revolve(t.put(0, H - 0.12, 0, 0.6, 0.04, k ? -0.07 : 0.06), [
    [1.5, 0.22, BARK.dark], [2.62, -0.1, BARK.mid], [2.74, 0, roof[0]!], [2.6, 0.2, roof[1]!], [2.1, 0.62, roof[1]!], [1.55, 1.22, roof[1]!], [1.02, 1.95, roof[2]!], [0.55, 2.7, roof[2]!], [0.24, 3.25, roof[2]!], [0.1, 3.4, roof[1]!], [0.01, 3.44, roof[1]!],
  ], 26, { wob: 0.02 });
  t.smooth.ball(t.put(0.2 * (k ? 1 : -1), H + 3.4, 0.1), 0.13, 0.13, 0.13, GOLD.base, 10);
  if (!k) for (let i = 0; i < 16; i += 1) { const a = r() * 6.283; t.smooth.ball(t.put(Math.sin(a) * 2.35, H + 0.22, Math.cos(a) * 2.35, a, 0.6), 0.34, 0.09, 0.24, pick([MOSS.base, MOSS.dark, MOSS.light], r()), 9); }
  // 圓門
  const door = (a: number, make: () => void) => { const keep = t.m.clone(); const p = t.world(Math.sin(a) * R, 0, Math.cos(a) * R); const base = Math.atan2(keep.elements[8], keep.elements[10]); t.at(p.x, p.y, p.z, base + a); make(); t.at(keep.elements[12], keep.elements[13], keep.elements[14], base); };
  door(k ? -0.42 : 0.42, () => {
    const c = k ? '#5f8f6c' : '#b85f4a';
    const M = 18;
    const out = (q: number, z: number) => Array.from({ length: M + 1 }, (_, i) => { const a = (i / M - 0.5) * Math.PI * 1.32; return t.world(Math.sin(a) * q, 0.86 + Math.cos(a) * q, z); });
    t.smooth.tube(out(0.66, 0.03), () => 0.075, 7, { color: () => WOOD.deep });
    for (let i = 0; i < M; i += 1) { const [a, b] = [(i / M) * 6.283, ((i + 1) / M) * 6.283]; t.plain.quad([[0, 0.8, 0.06], [Math.sin(b) * 0.64, 0.8 - Math.cos(b) * 0.64, 0.05], [Math.sin(a) * 0.64, 0.8 - Math.cos(a) * 0.64, 0.05], [0, 0.8, 0.06]].reverse() as [V3, V3, V3, V3], UV, [c], [1], [0, 0, 1]); }
    t.plain.quad([[-0.55, 0, 0.055], [0.55, 0, 0.055], [0.62, 0.8, 0.055], [-0.62, 0.8, 0.055]], UV, [c], [0.85, 0.85, 1, 1]);
    for (const x of [-0.3, 0, 0.3]) t.plain.box(x, 0.74, 0.062, 0.02, 1.3, 0.01, { color: k ? '#46705a' : '#8f4636' });
    for (let i = 0; i < 12; i += 1) { const [a, b] = [(i / 12) * 6.283, ((i + 1) / 12) * 6.283]; t.glow.quad([[0, 1.02, 0.075], [Math.cos(a) * 0.2, 1.02 + Math.sin(a) * 0.2, 0.075], [Math.cos(b) * 0.2, 1.02 + Math.sin(b) * 0.2, 0.075], [0, 1.02, 0.075]], UV, ['#ffe08c'], [1]); }
    t.smooth.ball(t.put(0.42, 0.7, 0.09), 0.04, 0.04, 0.04, GOLD.base, 8);
  });
  door(k ? 0.5 : -0.5, () => {
    const q0 = 0.42;
    t.smooth.tube(Array.from({ length: 21 }, (_, i) => t.world(Math.sin((i / 20) * 6.283) * q0, 1.28 + Math.cos((i / 20) * 6.283) * q0, 0.05)), () => 0.065, 7, { color: () => WOOD.hi });
    for (let i = 0; i < 16; i += 1) { const [a, b] = [(i / 16) * 6.283, ((i + 1) / 16) * 6.283]; t.glow.quad([[0, 1.28, 0.05], [Math.cos(a) * q0, 1.28 + Math.sin(a) * q0, 0.05], [Math.cos(b) * q0, 1.28 + Math.sin(b) * q0, 0.05], [0, 1.28, 0.05]], UV, ['#ffdf8c'], [1]); }
    t.wood.box(0, 1.28, 0.07, 0.045, 0.8, 0.03, { color: WOOD.hi }); t.wood.box(0, 1.28, 0.07, 0.8, 0.045, 0.03, { color: WOOD.hi, along: true });
    t.wood.box(0, 0.76, 0.16, 0.95, 0.16, 0.22, { color: WOOD.dark, along: true });
    vineLeaves(t.leaf, [t.world(-0.45, 0.88, 0.16), t.world(0, 0.93, 0.2), t.world(0.45, 0.88, 0.16)], 0.018, 0.13, r, 0.4);
  });
  // 煙囪、簷下的燈
  const cx = k ? -0.95 : 0.95;
  for (let i = 0; i < 5; i += 1) { t.plain.box(cx, H + 0.7 + i * 0.28, -0.3, 0.42 - (i % 2) * 0.03, 0.27, 0.4, { color: ['#9a938a', '#b0a99e', '#8a837a'][i % 3]! }); }
  t.plain.box(cx, H + 2.08, -0.3, 0.54, 0.1, 0.52, { color: '#6f6a66' });
  for (let i = 0; i < 3; i += 1) puffs.push({ ...xyz(t.world(cx, H + 2.2, -0.3)), size: 0.62, rise: 2.4 });
  const l = t.world(k ? 0.1 : -0.1, H - 0.1, R + 0.55);
  acorn(t, l, lampsAt, 1.25, 1.3);
}
// 東樹屋的長椅：面朝 +z
export function hutBench(t: Parts): void {
  for (const x of [-0.98, 0.98]) { stick(t.bark, t.world(x, 0, -0.26), t.world(x, 1.04, -0.36), 0.06, 0.05, 0.3); stick(t.bark, t.world(x, 0, 0.24), t.world(x, 0.42, 0.24), 0.055, 0.05, 0.3); }
  for (const y of [0.66, 0.9]) t.wood.box(0, y, -0.31 - (y - 0.66) * 0.16, 2.1, 0.17, 0.05, { color: WOOD.base, along: true });
  for (const z of [-0.16, 0.06, 0.26]) t.wood.box(0, 0.42, z, 2.14, 0.055, 0.19, { color: WOOD.hi, along: true });
  for (const [x, c, hi] of [[-0.5, '#c9604a', '#e88a70'], [0.5, '#e0a24c', '#f6cc84']] as const) { t.smooth.ball(t.put(x, 0.47, 0.03), 0.42, 0.05, 0.27, c, 14, 0.7); t.smooth.ball(t.put(x, 0.495, 0.03), 0.34, 0.035, 0.2, hi, 12, 0.9); }
}
export function stump(t: Parts): void {
  t.smooth.revolve(t.put(0, 0, 0), [[0.36, 0, BARK.dark], [0.3, 0.08, BARK.mid], [0.27, 0.38, BARK.base], [0.29, 0.44, BARK.light], [0.26, 0.455, '#d8ab70'], [0.17, 0.457, '#e9c48c'], [0.15, 0.458, '#c99a62'], [0.01, 0.46, '#e9c48c']], 14, { wob: 0.04 });
}
// 樹屋下面的圓平台
export function roundDeck(t: Parts, x: number, z: number, q: number, y: number, r: Rand): void {
  for (let i = -Math.floor(q / 0.3); i <= q / 0.3; i += 1) { const w = Math.sqrt(Math.max(0.05, q * q - (i * 0.3) ** 2)); t.at(x, y, z + i * 0.3); t.wood.box(0, -0.06, 0, w * 2, 0.09, 0.285, { color: pick(TREAD, r()), along: true, ao: 0.7 }); }
}

// ═══════════════════ 動物 ═══════════════════
export function squirrel(L: Loft): void {
  L.ball(spot(0, 0.17, 0), 0.115, 0.15, 0.13, '#b86c38', 14);
  L.ball(spot(0, 0.16, 0.055), 0.08, 0.115, 0.09, '#f0d6ac', 12);
  L.ball(spot(0, 0.36, 0.05), 0.095, 0.085, 0.1, '#b86c38', 14);
  L.ball(spot(0, 0.335, 0.12), 0.05, 0.04, 0.05, '#f0d6ac', 10);
  L.ball(spot(0, 0.35, 0.168), 0.014, 0.012, 0.012, '#2c1c1d', 6);
  for (const s of [-1, 1]) {
    L.ball(spot(s * 0.052, 0.375, 0.128), 0.017, 0.02, 0.012, '#2c1c1d', 7, 1);
    L.ball(spot(s * 0.06, 0.455, 0.02), 0.026, 0.05, 0.018, '#a8602f', 8);
    L.ball(spot(s * 0.06, 0.2, 0.13), 0.026, 0.026, 0.06, '#a8602f', 7);
    L.ball(spot(s * 0.07, 0.04, 0.06), 0.045, 0.035, 0.09, '#a8602f', 8);
  }
  L.tube([new Vector3(0, 0.07, -0.1), new Vector3(0, 0.12, -0.26), new Vector3(0, 0.34, -0.3), new Vector3(0, 0.48, -0.2), new Vector3(0, 0.46, -0.13)], (u) => 0.05 + 0.075 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.86), 10, { color: (u) => (u > 0.5 ? '#d08a4c' : '#a8602f') });
  // 手上的橡實
  L.ball(spot(0, 0.215, 0.2), 0.035, 0.042, 0.035, '#7c4a26', 8);
}
export function snail(L: Loft): void {
  L.tube([new Vector3(0, 0.035, -0.26), new Vector3(0, 0.05, -0.05), new Vector3(0, 0.055, 0.16), new Vector3(0, 0.13, 0.25)], (u) => 0.025 + 0.045 * Math.sin((0.15 + u * 0.75) * Math.PI), 8, { color: () => '#e8d2a0', caps: true });
  L.ball(spot(0, 0.15, 0.26), 0.05, 0.05, 0.055, '#e8d2a0', 9);
  for (const s of [-1, 1]) { L.tube([new Vector3(s * 0.02, 0.18, 0.27), new Vector3(s * 0.045, 0.27, 0.3)], () => 0.009, 5, { color: () => '#c9ad78' }); L.ball(spot(s * 0.045, 0.275, 0.3), 0.016, 0.016, 0.016, '#3a2a22', 6); }
  // 一圈一圈的殼
  L.tube(Array.from({ length: 34 }, (_, i) => { const a = i * 0.42; const q = 0.135 * (1 - i / 38); return new Vector3(0.03 * (i / 34) * (i % 2 ? 1 : 1), 0.19 + Math.cos(a) * q * 0.8, -0.04 + Math.sin(a) * q * 0.8); }), (u) => 0.078 * (1 - u * 0.72), 9, { color: (u) => (u < 0.4 ? '#d98a68' : u < 0.75 ? '#f0b48e' : '#b8634a') });
}
export function owl(): { body: Loft; head: Loft; lid: Loft } {
  const [body, head, lid] = [new Loft(), new Loft(), new Loft()];
  body.ball(spot(0, 0.42, 0), 0.36, 0.44, 0.3, '#9a7452', 18);
  body.ball(spot(0, 0.38, 0.09), 0.26, 0.34, 0.24, '#ead2a6', 16);
  for (let i = 0; i < 9; i += 1) body.ball(spot(((i % 3) - 1) * 0.12 + (Math.floor(i / 3) % 2) * 0.05, 0.24 + Math.floor(i / 3) * 0.13, 0.31), 0.026, 0.04, 0.02, '#b98d62', 6);
  for (const s of [-1, 1]) { body.ball(spot(s * 0.33, 0.42, -0.02, 0, 0, s * 0.12), 0.09, 0.33, 0.2, '#7f5c40', 12); for (const k of [-1, 0, 1]) body.ball(spot(s * 0.13 + k * 0.045, 0.02, 0.24), 0.025, 0.03, 0.06, '#d98a34', 6); }
  head.ball(spot(0, 0.14, 0), 0.35, 0.27, 0.29, '#9a7452', 18);
  for (const s of [-1, 1]) {
    head.ball(spot(s * 0.145, 0.15, 0.19), 0.165, 0.165, 0.09, '#f5e6c4', 14, 0.9);
    head.ball(spot(s * 0.145, 0.15, 0.245), 0.105, 0.105, 0.05, '#f2b03c', 14, 0.95);
    head.ball(spot(s * 0.14, 0.15, 0.28), 0.062, 0.066, 0.03, '#231a1c', 12, 1);
    head.ball(spot(s * 0.14 - 0.025, 0.18, 0.305), 0.02, 0.02, 0.01, '#ffffff', 6, 1);
    head.revolve(spot(s * 0.22, 0.31, 0.02, 0, 0, -s * 0.5), [[0.075, 0, '#9a7452'], [0.045, 0.1, '#7f5c40'], [0.005, 0.2, '#5a3b30']], 8);
    lid.ball(spot(s * 0.145, 0.15, 0.245), 0.115, 0.115, 0.075, '#b98d62', 12, 0.9);
  }
  head.revolve(spot(0, 0.09, 0.27, 0, 2.2), [[0.045, 0, '#d98a34'], [0.03, 0.06, '#e8a04a'], [0.004, 0.12, '#b86c24']], 8);
  return { body, head, lid };
}

// ═══════════════════ 水 ═══════════════════
const WATER_NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`;
// uv.x 橫過溪面（-1～1）、uv.y 沿著水流（公尺）；aFall 1 是瀑布
export function water(kit: Kit): { set: (night: boolean, fog: Color, density: number) => void } {
  const [pos, uv, fall, idx]: number[][] = [[], [], [], []];
  const strip = (rows: number, at: (k: number, u: number) => { p: V3; v: number; f: number }) => {
    const base = pos!.length / 3;
    const n = 8;
    for (let k = 0; k <= rows; k += 1) for (let i = 0; i <= n; i += 1) { const q = at(k, (i / n) * 2 - 1); pos!.push(...q.p); uv!.push((i / n) * 2 - 1, q.v); fall!.push(q.f); if (i < n && k < rows) { const a = base + k * (n + 1) + i; idx!.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
  };
  strip(110, (k, u) => { const c = creekPoint(k / 110); const w = CREEK_HALF + 0.75 + 1.3 * (1 - smooth(0, 0.08, k / 110)); return { p: [c.x - c.tz * u * w, WATER + 0.02 * Math.sin(k), c.z + c.tx * u * w], v: k * 0.62, f: 0 }; });
  strip(16, (k, u) => { const q = k / 16; const h = FALLS.top - 0.25 + (WATER - FALLS.top + 0.2) * q; return { p: [FALLS.x + u * (1.45 + 0.5 * q), h, FALLS.z + 0.2 + 1.5 * q ** 0.55], v: q * 7, f: 1 }; });
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  g.setAttribute('aFall', new Float32BufferAttribute(fall!, 1));
  g.setIndex(idx!);
  const u = { uTime: kit.time, uDark: { value: new Color() }, uBase: { value: new Color() }, uLight: { value: new Color() }, uFoam: { value: new Color() }, uFog: { value: new Color() }, uD: { value: 0.01 } };
  const m = kit.keep(new ShaderMaterial({
    side: DoubleSide, uniforms: u,
    vertexShader: 'attribute float aFall; varying vec2 vU; varying float vF, vZ; varying vec3 vW; void main(){ vU = uv; vF = aFall; vW = position; vec4 p = modelViewMatrix * vec4(position, 1.); vZ = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float uTime, uD; uniform vec3 uDark, uBase, uLight, uFoam, uFog; varying vec2 vU; varying float vF, vZ; varying vec3 vW; ${WATER_NOISE}
      void main(){
        float speed = mix(1.3, 5.5, vF);
        vec2 q = vec2(vU.x * 2.2, vU.y - uTime * speed);
        vec2 cell = vec2(floor(q.x * mix(6., 7., vF)) / mix(6., 7., vF), floor(q.y * mix(5., 1.6, vF)) / mix(5., 1.6, vF));
        float n = vn(vec2(cell.x * 3.1, cell.y * .55)) * .6 + vn(vec2(cell.x * 7., cell.y * 1.3)) * .4;
        float mid = 1. - abs(vU.x);
        vec3 c = mix(uDark, uBase, smoothstep(.0, .55, mid));
        c = mix(c, uLight, step(.62, n) * .75);
        float edge = step(mid + (n - .5) * .3, .24);
        float foam = max(edge * .7 * (1. - vF), step(.74, n));
        // 瀑布腳下的白沫
        foam = max(foam, (1. - vF) * step(vU.y + n * 2.4, 2.6));
        foam = max(foam, vF * step(.5, n) * .8);
        c = mix(c, uFoam, foam * .85);
        gl_FragColor = vec4(mix(uFog, c, exp(-uD * uD * vZ * vZ)), 1.);
      }`,
  }));
  const mesh = new Mesh(g, m);
  mesh.matrixAutoUpdate = false;
  kit.scene.add(mesh);
  return { set(night, fog, d) { u.uDark.value.set(night ? '#0f3a4c' : '#2f7c8a'); u.uBase.value.set(night ? '#1a5a6c' : '#4fa9ae'); u.uLight.value.set(night ? '#4aa8b8' : '#8fd8d0'); u.uFoam.value.set(night ? '#9adce4' : '#f0fffa'); u.uFog.value.copy(fog); u.uD.value = d; } };
}
const rockTone = ['#8f9a8c', '#7f8a80', '#a3ab9c', '#6f7a72'];
export function rock(L: Loft, x: number, y: number, z: number, w: number, h: number, r: Rand, moss = 0.6): void {
  const [p1, p2, turn, tone] = [r() * 6, r() * 6, r() * 6, pick(rockTone, r())];
  const [n, k0] = [11, 6];
  const m = spot(x, y, z, turn);
  const v = new Vector3();
  L.skin(k0, n, (i, k) => {
    const a = ((i % n) / n) * 6.283;
    const b = (k / k0 - 0.5) * Math.PI;
    const q = 1 + 0.16 * Math.sin(a * 2 + p1) + 0.13 * Math.sin(a * 5 + k + p2);
    v.set(Math.sin(a) * Math.cos(b) ** 0.75 * w * q, Math.sin(b) * h, Math.cos(a) * Math.cos(b) ** 0.75 * w * 0.8 * q).applyMatrix4(m);
    const up = Math.sin(b);
    return { p: [v.x, v.y, v.z], uv: [i * 0.2, k * 0.2], c: up > 0.55 - moss * 0.4 && noise(x + i, z + k) > -0.35 ? pick([MOSS.base, MOSS.dark, MOSS.light], r()) : tone, s: 0.68 + 0.32 * (k / k0) };
  }, { closed: true });
}
export function cliff(L: Loft, r: Rand): void {
  const { x, z, top } = FALLS;
  for (let i = 0; i < 46; i += 1) {
    const right = r() < 0.5;
    const u = right ? 1.9 + r() ** 1.3 * 9 : -1.9 - r() ** 1.3 * 6;
    const h = r();
    rock(L, x + u, WATER + h * (top - 0.4 - WATER) * (1 - 0.045 * Math.abs(u)), z + 1.5 * (1 - h) + r() * 0.5 - 0.3, 1 + r() * 1.1, 0.8 + r() * 0.7, r, 0.7);
  }
  for (const u of [-2.3, 2.2]) rock(L, x + u, top - 0.2, z - 0.2, 1.3, 0.8, r, 1);
  for (let i = 0; i < 46; i += 1) { const k = 0.02 + r() * 0.9; const c = creekPoint(k); const s = r() < 0.5 ? -1 : 1; const q = CREEK_HALF + 0.1 + r() * 0.9; const [px1, pz1] = [c.x - c.tz * s * q, c.z + c.tx * s * q]; rock(L, px1, WATER + 0.05 + r() * 0.15, pz1, 0.22 + r() * 0.42, 0.18 + r() * 0.26, r); }
}

// ═══════════════════ 森林 ═══════════════════
// 樹屋、托著它們的大樹
export const HUTS = [{ x: -17, z: 23.2, ry: Math.PI / 2 - 0.1 }, { x: 2.3, z: 37.2, ry: -2.5 }] as const;
export const HOSTS = [{ x: -17.2, z: 18.4, R: 1.35, H: 27 }, { x: -5, z: 41, R: 1.4, H: 28 }] as const;
const loopPts = Array.from({ length: 60 }, (_, i) => TRACK.at((i / 60) * TRACK.LENGTH));
// 鐵軌圍起來的空地裡面
export function inClearing(x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = 59; i < 60; j = i, i += 1) { const [a, b] = [loopPts[i]!, loopPts[j]!]; if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; }
  return c;
}
export function free(x: number, z: number, pad: number, taken: readonly Spot[]): boolean {
  if (Math.hypot(x, z) < 12.8 + pad) return false;
  const n = nearest(x, z);
  if (n.s < AT.up0 + 2 && n.dist < halfWidth(n.s) + pad + 0.4) return false;
  const q = TRACK.nearest(x, z);
  if (!inTunnel(q.d) && q.dist < 1.5 + pad) return false;
  if (creekAt(x, z).dist < CREEK_HALF + 0.5 + pad) return false;
  if (Math.abs(x - FALLS.x) < 3.4 + pad && z > FALLS.z - 6 && z < FALLS.z + 7) return false;
  return taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + pad) ** 2);
}
// 鐵軌上、隧道口那一段
const onRail = (x: number, z: number) => { const q = TRACK.nearest(x, z); return q.dist < 1.9 && (!inTunnel(q.d) || q.d < PORTAL_E + 6 || q.d > PORTAL_W - 7); };
export interface TreeAt { x: number; y: number; z: number; k: number; turn: number; tone: string }
// 一棵樹（高 7 公尺左右）：彎彎的樹幹、三四團圓圓的樹冠
export function treeShape(kind: number): { bark: Loft; core: Loft; leaf: Geo } {
  const r = seeded(700 + kind * 13);
  const [bark, core, leaf] = [new Loft(), new Loft(), new Geo()];
  const top = new Vector3((r() - 0.5) * 0.9, 4.1, (r() - 0.5) * 0.9);
  bark.tube([new Vector3(0, -0.6, 0), new Vector3(0.06, 0.3, 0), new Vector3(0.12, 2, 0.05), top], (u) => 0.34 * (1 - u * 0.62) + 0.14 * Math.exp(-u * 9), 8, { moss: (u) => 0.7 * (1 - u) });
  const puff = (x: number, y: number, z: number, w: number) => {
    core.ball(spot(x, y, z, r() * 6), w * 0.8, w * 0.62, w * 0.8, pick(['#ffffff', '#e8f4dc'], r()), 7, 0.5);
    blob(leaf, { x, y, z, rx: w, ry: w * 0.76, n: 22, size: 1.1 + w * 0.34, tones: ['#ffffff', '#f0fae0', '#e0f0d4', '#fbffe0'] }, r, 0.72);
  };
  puff(top.x, 5.7, top.z, 1.75);
  const n = 3;
  for (let i = 0; i < n; i += 1) { const a = (i / n) * 6.283 + r(); const q = 1.25 + r() * 0.4; puff(top.x + Math.sin(a) * q, 4.2 + r() * 0.8, top.z + Math.cos(a) * q, 1.45 + r() * 0.35); }
  return { bark, core, leaf };
}
export function forest(kit: Kit, t: Parts, leaf: Geo, core: Loft, p: Plants, taken: Spot[], pools: Pool[], r: Rand): TreeAt[] {
  const { mobile } = kit;
  const L = t.bark;
  // 托著樹屋的兩棵
  HOSTS.forEach((h, i) => {
    const y = landAt(h.x, h.z) - 0.4;
    bigTrunk(L, { x: h.x, z: h.z, y, R: h.R, H: h.H, seed: 61 + i, lobes: 7, seg: 34, rows: 26, taper: 0.5, moss: 0.7 });
    for (let k = 0; k < 6; k += 1) { const a = k * 1.05 + i; bigRoot(L, new Vector3(h.x + Math.sin(a) * h.R * 0.7, y + 1, h.z + Math.cos(a) * h.R * 0.7), new Vector3(h.x + Math.sin(a) * h.R * 3, 0, h.z + Math.cos(a) * h.R * 3), 0.34, meshAt, 80 + k); }
    // 撐著平台的斜枝
    const deck = i ? [[-7, 35.2], [-2, 36.6], [2.3, 37.4], [0, 35]] : [[-15, 22.4], [-17, 23.4], [-12.6, 20.4], [-14, 25.5]];
    for (const [x, z] of deck) bough(L, [new Vector3(h.x, y + 5.6, h.z), new Vector3((h.x + x!) / 2, y + 7, (h.z + z!) / 2), new Vector3(x, TOP - 0.25 + i * 0.5, z)], 0.36, 0.2, 0.6);
    for (let k = 0; k < 11; k += 1) {
      const [a, d, up] = [k * 2.4, 2.4 + r() * 3.4, 17 + r() * 8];
      const q = new Vector3(h.x + Math.sin(a) * d, y + up, h.z + Math.cos(a) * d);
      bough(L, [new Vector3(h.x, y + up - 3.4, h.z), new Vector3((h.x + q.x) / 2, y + up - 1, (h.z + q.z) / 2), q], 0.26, 0.08, 0.3);
      core.ball(spot(q.x, q.y, q.z), 1.6, 1, 1.6, '#ffffff', 9, 0.5);
      blob(leaf, { x: q.x, y: q.y, z: q.z, rx: 2.3, ry: 1.3, n: mobile ? 26 : 38, size: 1.7, tones: ['#ffffff', '#eef8dc', '#dcefd2'] }, r, 0.6);
    }
    taken.push({ x: h.x, z: h.z, r: h.R * 2.2 });
  });
  // 遠遠近近的大樹幹：一根一根站在霧裡
  const far: [number, number, number][] = [];
  for (let i = 0; i < 700 && far.length < 34; i += 1) {
    const [a, d] = [r() * 6.283, 30 + r() ** 0.8 * 48];
    const [x, z] = [2 + Math.sin(a) * d, 10 + Math.cos(a) * d];
    const R = 0.9 + r() * 1.5;
    if (!free(x, z, R * 1.6, taken) || nearest(x, z).dist < 12 || far.some((q) => Math.hypot(q[0] - x, q[1] - z) < 7.5)) continue;
    far.push([x, z, R]);
    const y = landAt(x, z) - 0.5;
    const H = 40 + r() * 8;
    const near = d < 46;
    const lean: [number, number] = [(r() - 0.5) * 0.03, (r() - 0.5) * 0.03];
    const rad = bigTrunk(L, { x, z, y, R, H, seed: 200 + i, lobes: 5, seg: near ? 20 : 13, rows: near ? 14 : 9, taper: 0.55, moss: 0.6, lean });
    for (let k = 0; k < (near ? 9 : 6); k += 1) {
      const [b, e, up] = [k * 2.4 + r(), 2.6 + r() * 3.4, 12 + r() * 16];
      const q = new Vector3(x + Math.sin(b) * e, y + up, z + Math.cos(b) * e);
      bough(L, [new Vector3(x, y + up - 1.8, z), q], 0.2 + R * 0.08, 0.08, 0.3);
      core.ball(spot(q.x, q.y, q.z), 1.7, 0.95, 1.7, '#ffffff', 7, 0.5);
      blob(leaf, { x: q.x, y: q.y, z: q.z, rx: 2.5, ry: 1.3, n: mobile ? 16 : 24, size: 2, tones: ['#ffffff', '#eef8dc', '#dcefd2'] }, r, 0.6);
    }
    // 樹幹上一點一點的層菇：晚上遠遠也看得到
    for (let k = 0; k < 5; k += 1) { const b = Math.atan2(2 - x, 12 - z) + (r() - 0.5) * 1.3; const h = 1.4 + k * 0.9 + r() * 5; const [c, e] = SHROOMS[(i + (k > 3 ? 1 : 0)) % 4]!; const d = rad(b, h) * 0.9; shelfFungus(t.shine, x + Math.sin(b) * d + lean[0] * h, y + h, z + Math.cos(b) * d + lean[1] * h, b, 0.4 + r() * 0.36, c, e); }
    taken.push({ x, z, r: R * 1.7 });
  }
  // 一般的樹：圍著空地，近的矮一點，從樹上看下去是一片圓圓的樹冠
  const trees: TreeAt[] = [];
  const want = mobile ? 225 : 265;
  for (let i = 0; i < 6000 && trees.length < want; i += 1) {
    const a = r() * 6.283;
    const d = 11 + r() ** 0.62 * 66;
    const [x, z] = [1 + Math.sin(a) * d, 13 + Math.cos(a) * d];
    if (inClearing(x, z) || Math.hypot(x, z) < 15.5) continue;
    const n = nearest(x, z);
    const c = Math.hypot(x - 2, z - 12);
    const k = Math.min(1.75, (0.62 + r() * 0.4) * (1 + 0.55 * smooth(34, 62, c)));
    const y = landAt(x, z) - 0.15;
    // 樓上的路旁邊：樹冠要在腳下；從空地看過去也不要擋住巨木
    const limit = n.s > AT.up0 && n.dist < 12 ? heightAt(n.s) - 1.6 - y : 99;
    if (7.6 * k > limit || !free(x, z, 1.15 * k, taken)) continue;
    trees.push({ x, y, z, k, turn: r() * 6.283, tone: pick(['#ffffff', '#e6f2d2', '#d2ead2', '#f6f4c4', '#c6e2cc', '#eafad0'], r()) });
    taken.push({ x, z, r: 1.5 * k });
  }
  // 灌木
  const tones = ['#ffffff', '#e4f2d8', '#cfe4cc', '#f4f8cc'];
  for (let i = 0, n = 0; i < 2400 && n < (mobile ? 260 : 420); i += 1) {
    const s = r() * TRACK.LENGTH;
    const q = TRACK.at(s);
    const out = (r() < 0.24 ? -1 : 1) * (1.9 + r() ** 1.5 * 20);
    const [x, z] = [q.x + q.tz * -out, q.z + q.tx * out];
    const w = 0.35 + r() * 0.6;
    if (inTunnel(s) || (inClearing(x, z) && (TRACK.nearest(x, z).dist > 2.6 || w > 0.6)) || !free(x, z, w * 0.75, taken)) continue;
    blob(p.green, { x, y: landAt(x, z) + w * 0.42, z, rx: w, ry: w * 0.85, n: 15, size: w * 1.35, tones }, r, 0.55);
    taken.push({ x, z, r: w * 0.5 });
    n += 1;
  }
  for (let i = 0; i < 300; i += 1) {
    const s = -3 + r() * (AT.mouth + 1);
    const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.6 + r() * 4));
    if (!free(q.x, q.z, 0.2, taken)) continue;
    if (i % 9 === 0) { const w = 0.28 + r() * 0.24; blob(p.green, { x: q.x, y: meshAt(q.x, q.z) + w * 0.4, z: q.z, rx: w, ry: w * 0.8, n: 13, size: w * 1.4, tones }, r, 0.55); }
  }
  // 瀑布兩邊的陡坡：一叢一叢垂著長
  for (let i = 0; i < 64; i += 1) {
    const u = (i % 2 ? 1 : -1) * (2.6 + r() ** 0.8 * 14);
    const [x, z, w] = [FALLS.x + u, FALLS.z + 0.6 - r() * 3.6, 0.6 + r() * 0.8];
    blob(p.green, { x, y: landAt(x, z) + w * 0.25, z, rx: w, ry: w * 0.75, n: 14, size: w * 1.3, tones }, r, 0.55);
  }
  // 蕨、草
  const fern = ['#ffffff', '#e4f6d0', '#cfeac4', '#f2ffe0'];
  for (let i = 0; i < (mobile ? 2600 : 4300); i += 1) {
    const [a, d] = [r() * 6.283, 3 + r() ** 0.72 * 40];
    const [x, z] = [2 + Math.sin(a) * d, 13 + Math.cos(a) * d];
    if (!free(x, z, -0.5, taken) || Math.hypot(x, z) < 11.4 || onRail(x, z)) continue;
    const open = inClearing(x, z);
    const n = nearest(x, z);
    if (n.s < AT.up0 && n.dist < halfWidth(n.s) + 0.15) continue;
    const y = meshAt(x, z, n) - 0.04;
    if (open ? r() < 0.12 : r() < 0.6) { const w = open ? 0.5 + r() * 0.3 : 0.65 + r() * 0.9; tuft(p.fern, r, x, y, z, w, w * 0.62, pick(fern, r()), 3); } else tuft(p.grass, r, x, y, z, 0.4 + r() * 0.35, 0.13 + r() * 0.2, pick(['#ffffff', '#e6f6c4', '#d2ecb4'], r()), 2);
  }
  // 巨木腳邊、樹根旁的蕨
  for (let i = 0; i < 260; i += 1) {
    const [a, d] = [r() * 6.283, 11 + r() * 3.4];
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    const n = nearest(x, z);
    if ((n.s < AT.up0 + 3 && n.dist < halfWidth(n.s) + 0.4) || onRail(x, z)) continue;
    const w = 0.7 + r() * 0.9;
    tuft(p.fern, r, x, meshAt(x, z, n) - 0.05, z, w, w * 0.66, pick(fern, r()), 3);
  }
  // 空地上的小花
  for (let i = 0; i < 520; i += 1) {
    const [a, d] = [r() * 6.283, r() ** 0.6 * 17];
    const [x, z] = [6 + Math.sin(a) * d, 21 + Math.cos(a) * d];
    const n = nearest(x, z);
    if (!inClearing(x, z) || (n.s < AT.up0 && n.dist < halfWidth(n.s) + 0.1) || !free(x, z, -0.4, taken)) continue;
    const [y, h, c] = [meshAt(x, z, n), 0.12 + r() * 0.12, pick(['#ffffff', '#ffe58a', '#d7b6f0', '#ffc4cf'], r())];
    t.plain.m.identity();
    t.plain.box(x, y + h / 2, z, 0.012, h, 0.012, { color: '#5f9446', noBottom: true });
    t.plain.box(x, y + h, z, 0.075, 0.025, 0.075, { color: c }); t.plain.box(x, y + h + 0.018, z, 0.03, 0.02, 0.03, { color: '#f2b03c' });
  }
  // 林子裡也有一叢一叢會發光的蘑菇
  for (let i = 0, n = 0; i < 900 && n < (mobile ? 17 : 23); i += 1) {
    const [a, d] = [r() * 6.283, 14 + r() * 26];
    const [x, z] = [3 + Math.sin(a) * d, 14 + Math.cos(a) * d];
    if (inClearing(x, z) || !free(x, z, 0.5, taken)) continue;
    cluster(t, pools, x, z, n, 0.8 + r() * 0.7, r, landAt(x, z));
    taken.push({ x, z, r: 0.8 });
    n += 1;
  }
  return trees;
}
export function plantTrees(kit: Kit, list: readonly TreeAt[], mats: { bark: Parameters<Kit['add']>[1]; core: Parameters<Kit['add']>[1]; leaf: Parameters<Kit['add']>[1] }): void {
  const o = new Object3D();
  const c = new Color();
  const KINDS = 4;
  for (let k = 0; k < KINDS; k += 1) {
    const mine = list.filter((_, i) => i % KINDS === k);
    const s = treeShape(k);
    for (const [g, m, cast] of [[s.bark.build(), mats.bark, true], [s.core.build(), mats.core, true], [s.leaf.build(), mats.leaf, false]] as const) {
      const mesh = new InstancedMesh(kit.keep(g), m, mine.length);
      mine.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.turn, 0); o.scale.setScalar(q.k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (m !== mats.bark) mesh.setColorAt(i, c.set(q.tone)); });
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.computeBoundingSphere();
      kit.scene.add(mesh);
      kit.keep(mesh);
    }
  }
}
// 最遠的一圈：畫在大圓筒上的樹影
export function backdrop(kit: Kit): (night: boolean) => void {
  const g = kit.keep(new BufferGeometry());
  const [pos, uv, idx]: number[][] = [[], [], []];
  const N = 48;
  for (let i = 0; i <= N; i += 1) { const a = (i / N) * 6.283185; for (const k of [0, 1]) { pos!.push(2 + Math.sin(a) * 96, k ? 96 : -5, 12 + Math.cos(a) * 96); uv!.push((i / N) * 2, k); } if (i < N) idx!.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); }
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  g.setIndex(idx!);
  const m = kit.keep(new MeshBasicMaterial({ map: kit.keep(backdropTexture()), side: BackSide, fog: false }));
  const mesh = new Mesh(g, m);
  mesh.matrixAutoUpdate = false;
  mesh.userData.ghost = true;
  kit.scene.add(mesh);
  return (night) => { m.color.set(night ? '#2c5a6c' : '#fff8e4'); };
}
export const canopyMats = (kit: Kit) => ({ leaf: kit.leafy(broadTexture(), 0.043), core: kit.thin(kit.lambert(canopyTexture()), 'gw-core') });
