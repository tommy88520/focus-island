// 清境草原的造型：貼圖、招牌、牧場鮮乳霜淇淋站、滇緬小館、雲上茶屋、羊舍、剪羊毛舞台、看台、高空步道、草、松樹、合歡山。
// 店名、牌子上的字、顏色照 2D 的 pixel/qingjingArt.ts。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Texture,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from '../build';
import { limb } from '../build';
import type { Air } from '../clouds';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cedarTexture, cutout, paint, pick, tile } from '../textures';
import {
  ARENA, BARN, BLEACHER_X, BLEACHER_Z, DECK_LEN, LENGTH, STAGE, TEA_S, TERRACE_S, YUNNAN_S, frameAt, halfWidth, hangAt, heightAt, nearest, terra, toWorld,
} from './qingjingPath';

type V3 = [number, number, number];
export interface Spot { x: number; z: number; r: number }
const DARK = '#5a3a22';
const LOG = '#9a6a3e';
const LOG2 = '#8a5a32';
const STEEL = '#4a4e58';

// ── 貼圖 ──
export const meadowTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6fae50', 0, 0, 128, 128);
  for (let i = 0; i < 46; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#68a44c', '#73b054'], ['#7fbb5c', '#78b456'], ['#5e9644', '#659f49']], r());
    for (let k = 0; k < 70; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 15 + 128) % 128, Math.floor(y + (r() + r() - 1) * 13 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#5e9644', '#8cc666', '#7fbb5c', '#568c3e', '#98cf70'], r()), Math.floor(r() * 128), Math.floor(r() * 127), 1, 1 + Math.floor(r() * 2));
}, 657));
export const trailTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#ccb98e', 0, 0, 128, 128);
  for (let i = 0; i < 1300; i += 1) px(c, pick(['#b8a47c', '#ddcca2', '#c2ae84', '#d5c398'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 70; i += 1) { const [x, y] = [Math.floor(r() * 124), Math.floor(r() * 124)]; px(c, '#a89470', x, y + 1, 3, 2); px(c, '#e6d8b4', x, y, 3, 1); }
  for (let i = 0; i < 60; i += 1) px(c, pick(['#8cb060', '#7ba452'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 151));
export const plankTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#e8e2da', 0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) {
    px(c, pick(['#efe9e2', '#dfd8cf', '#e6dfd6', '#f4f0ea'], r()), x, 0, 8, 64);
    for (let i = 0; i < 9; i += 1) px(c, pick(['#cfc6bb', '#f8f5f1', '#d6cec4'], r()), x + 1 + Math.floor(r() * 6), Math.floor(r() * 60), 1, 4 + Math.floor(r() * 14));
    px(c, '#a39788', x, 0, 1, 64);
  }
}, 57));
export const shingleTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  px(c, '#e6e0da', 0, 0, 32, 32);
  for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { const o = (y / 8) % 2 ? 4 : 0; px(c, pick(['#f4efea', '#ddd5cd', '#ebe5de', '#d2c9c0'], r()), (x + o) % 32, y, 7, 7); px(c, '#a2978c', (x + o) % 32, y + 7, 8, 1); px(c, '#b3a99e', (x + o + 7) % 32, y, 1, 7); }
}, 58));
// 白底黑斑（乳牛）
export const cowTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f8f6f0', 0, 0, 64, 64);
  for (let i = 0; i < 7; i += 1) {
    const [x, y, w] = [r() * 64, r() * 64, 4 + r() * 6];
    for (let yy = -8; yy < 9; yy += 1) for (let xx = -11; xx < 12; xx += 1) if ((xx / w) ** 2 + (yy / (w * 0.68)) ** 2 < 1 + Math.sin(xx * 0.9 + i) * 0.22 + Math.cos(yy * 1.1 + i) * 0.18) px(c, '#2b2730', Math.floor(x + xx + 64) % 64, Math.floor(y + yy + 64) % 64, 1, 1);
  }
}, 61));

// ── 牌子上的字 ──
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const SANS = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
const SIGNS = {
  gate: [0, 0, 256, 72], milk: [256, 0, 208, 52], yunnan: [0, 72, 256, 60], tea: [256, 52, 200, 48], stage: [0, 132, 288, 48], walk: [288, 100, 168, 64], menu: [456, 52, 56, 88], cha: [464, 0, 48, 52],
  barn: [288, 164, 96, 48], bus: [384, 164, 96, 88], peacock: [0, 180, 96, 76], heart: [96, 180, 128, 76],
} as const;
export type SignName = keyof typeof SIGNS;
export const signTexture = (): Texture => cutout(paint(512, 256, (c, r) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const word = (text: string, x: number, y: number, size: number, color: string, font = SANS, gap = 0) => { c.fillStyle = color; c.font = `900 ${size}px ${font}`; if (gap) [...text].forEach((ch, i) => c.fillText(ch, x + (i - (text.length - 1) / 2) * gap, y)); else c.fillText(text, x, y); };
  const base = (k: SignName, bg: string, edge?: string) => { const [x, y, w, h] = SIGNS[k]; px(c, bg, x, y, w, h); if (edge) { px(c, edge, x, y, w, 3); px(c, edge, x, y + h - 3, w, 3); px(c, edge, x, y, 3, h); px(c, edge, x + w - 3, y, 3, h); } };
  base('gate', '#7a5230', '#5a3a22');
  for (let i = 0; i < 60; i += 1) px(c, i % 2 ? '#8a5f3a' : '#6e4828', 4 + Math.floor(r() * 220), 4 + Math.floor(r() * 62), 10 + Math.floor(r() * 18), 1);
  word('青青草原', 128, 37, 46, '#fff6dc', SERIF, 56);
  base('milk', '#2f7a4a', '#f4f2ea'); word('牧場鮮乳', 360, 27, 33, '#f4f2ea', SANS, 42);
  base('yunnan', '#b82a24', '#e8c04a'); word('滇緬小館', 128, 103, 42, '#f6d860', SERIF, 54);
  base('tea', '#2f5a3a', '#c9a86a'); word('雲上茶屋', 356, 77, 31, '#f4ecd8', SERIF, 41);
  base('stage', '#f4ecd8', '#c0453a'); word('剪羊毛秀', 98, 157, 32, '#7a3a20', SANS, 38); word('SHEARING', 224, 158, 19, '#7a3a20');
  base('walk', '#2f5a3a', '#f4ecd8'); word('高空觀景步道', 372, 124, 24, '#f4ecd8'); word('SKYWALK', 372, 149, 16, '#cfe8c0');
  base('menu', '#f4ecd8', '#b8a47c'); ['米干', '大薄片', '破酥包', '椒麻雞'].forEach((s, i) => word(s, 484, 65 + i * 20, 15, '#7a3a20'));
  base('cha', '#e8d8b0', '#8a6a3e'); word('茶', 488, 27, 34, '#2f5a3a', SERIF);
  base('barn', '#f4ecd8', '#8a2e28'); word('羊舍', 336, 189, 32, '#7a3a20', SANS, 38);
  base('bus', '#f8f8f4', '#2f7a4a'); px(c, '#2f7a4a', 384, 164, 96, 30); word('公車', 432, 180, 19, '#ffffff'); word('清境農場', 432, 212, 19, '#26302a'); word('往台中', 432, 236, 15, '#5a645e');
  // 孔雀
  px(c, '#f0e0b8', 0, 180, 96, 76);
  for (let i = 0; i < 11; i += 1) for (let k = 3; k < 9; k += 1) { const a = -Math.PI * (0.08 + (i / 10) * 0.84); const [x, y] = [48 + Math.cos(a) * k * 4.6, 246 + Math.sin(a) * k * 6.6]; c.fillStyle = k > 7 ? '#1f5f9a' : k > 5 ? '#2a8a8a' : '#3f9a5a'; c.beginPath(); c.arc(x, y, k > 6 ? 5 : 3, 0, 7); c.fill(); if (k > 7) px(c, '#e8c04a', Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
  c.fillStyle = '#1f4f8a'; c.beginPath(); c.ellipse(48, 240, 7, 12, 0, 0, 7); c.fill(); c.beginPath(); c.arc(48, 224, 5, 0, 7); c.fill(); px(c, '#e8a03a', 47, 226, 3, 4);
  // 舞台布幕上的小羊
  px(c, '#2f7a4a', 96, 180, 128, 76);
  c.fillStyle = '#ffffff'; for (const [x, y, q] of [[140, 214, 13], [156, 208, 14], [172, 214, 13], [156, 222, 13]] as const) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
  c.fillStyle = '#26222a'; c.beginPath(); c.ellipse(188, 208, 8, 10, 0.4, 0, 7); c.fill(); for (const x of [142, 150, 164, 172]) px(c, '#26222a', x, 230, 4, 13);
  const img = c.getImageData(0, 0, 512, 256);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 110 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 77));
const signUv = (k: SignName): [number, number][] => { const [x, y, w, h] = SIGNS[k]; const [u0, u1, v0, v1] = [(x + 0.3) / 512, (x + w - 0.3) / 512, 1 - (y + h - 0.3) / 256, 1 - (y + 0.3) / 256]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };

// ── 一起移動的一組網格 ──
export class Parts {
  wood = new Geo(1.2);
  plank = new Geo(0.5);
  roof = new Geo(0.7);
  cow = new Geo(0.42);
  sign = new Geo();
  paint = new Geo();
  // 窗、小燈：晚上發亮
  glow = new Geo();
  lamp = new Geo();
  private all = [this.wood, this.plank, this.roof, this.cow, this.sign, this.paint, this.glow, this.lamp];
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  // 路上 s、偏 lat；正面（+z）朝著路中間
  on(s: number, lat: number, y = heightAt(s), turn = 0): this { const f = frameAt(s); const p = toWorld(s, lat); const k = lat > 0 ? -1 : 1; return this.at(p.x, y, p.z, Math.atan2(-f.tz * k, f.tx * k) + turn); }
  get m(): Matrix4 { return this.wood.m; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  board(k: SignName, x: number, y: number, z: number, w: number): void {
    const [, , sw, sh] = SIGNS[k];
    const h = (w * sh) / sw;
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], signUv(k), ['#ffffff'], [1]);
  }
}
const pole = (g: Geo, a: Vector3, b: Vector3, r: number, color: string) => limb(g, a, b, r, r, color);
const lampAt = (t: Parts, x: number, y: number, z: number, r: number, list: Lamp[]) => { const v = t.world(x, y, z); list.push({ x: v.x, y: v.y, z: v.z, r }); };

// ── 圍欄：圓木柱和兩根橫木，跟著地形 ──
export function fence(t: Parts, pts: readonly (readonly [number, number])[], h = 0.95, gap = 1.6, ground: (x: number, z: number) => number = terra): void {
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [[ax, az], [bx, bz]] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / gap));
    let last: Vector3 | null = null;
    for (let k = 0; k <= n; k += 1) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      const p = new Vector3(x, ground(x, z), z);
      if (k || !i) { t.at(x, p.y, z, Math.atan2(bx - ax, bz - az)); t.wood.cyl(0, -0.35, 0, 0.075, 0.068, h + 0.42, 7, LOG2, 0.65, '#c9a078'); }
      if (last) for (const y of [h * 0.48, h * 0.92]) pole(t.wood, last.clone().add(new Vector3(0, y, 0)), p.clone().add(new Vector3(0, y, 0)), 0.045, y > h * 0.6 ? '#b5804a' : LOG);
      last = p;
    }
  }
}

// ── 入口的木牌樓、柵欄、公車站、路 ──
export function entrance(t: Parts, solid: Spot[], lamps: Lamp[]): void {
  const S0 = 11.4;
  const f = frameAt(S0);
  const p = toWorld(S0, 0);
  const y = heightAt(S0) - 0.1;
  t.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz));
  for (const s of [-1, 1]) {
    t.wood.cyl(s * 4.1, -0.4, 0, 0.17, 0.14, 4.5, 9, LOG2, 0.7, '#c9a078');
    t.wood.box(s * 3.55, 3.35, 0, 0.1, 0.1, 0.1, { color: DARK });
    pole(t.wood, t.world(s * 4.05, 3, 0), t.world(s * 3.2, 3.82, 0), 0.07, LOG);
    solid.push({ ...toWorld(S0, s * 4.1), r: 0.45 });
  }
  t.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz));
  pole(t.wood, t.world(-4.8, 3.92, 0), t.world(4.8, 3.92, 0), 0.13, LOG);
  t.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz));
  t.wood.box(0, 3.36, 0, 3.5, 0.98, 0.09, { color: DARK, along: true });
  t.board('gate', 0, 3.36, 0.052, 3.36);
  for (const s of [-1.4, 1.4]) t.paint.box(s, 3.86, 0, 0.03, 0.12, 0.03, { color: STEEL });
  for (const s of [-1, 1]) { t.lamp.cyl(s * 4.1, 3.05, 0.26, 0.09, 0.11, 0.22, 8, '#ffffff', 1, '#ffffff'); t.paint.cyl(s * 4.1, 3.27, 0.26, 0.15, 0.03, 0.12, 8, '#3a3d45'); t.paint.box(s * 4.1, 3.36, 0.14, 0.03, 0.03, 0.28, { color: '#3a3d45' }); lampAt(t, s * 3.9, 2.9, 0.5, 1.3, lamps); }
  const wing = (s: number, list: readonly (readonly [number, number])[]) => fence(t, list.map(([ds, lat]) => { const q = toWorld(S0 + ds, lat * s); return [q.x, q.z] as const; }));
  wing(-1, [[0, 4.4], [0.4, 8], [2, 12.5], [3.4, 18]]);
  wing(1, [[0, 4.4], [0.4, 8], [2, 13], [3.4, 20]]);
  // 公車站牌和小棚子
  t.at(6.6, terra(6.6, 49.4), 49.4, 0);
  t.paint.cyl(0, 0, 0, 0.045, 0.045, 2.6, 8, STEEL);
  t.paint.box(0, 2.15, 0, 0.94, 0.88, 0.05, { color: '#d8dcd8' });
  t.board('bus', 0, 2.15, 0.03, 0.9);
  t.at(6.6, terra(6.6, 49.4), 49.4, Math.PI);
  t.board('bus', 0, 2.15, 0.03, 0.9);
  // 護欄
  for (let x = -40; x < 46; x += 2) {
    t.at(x, terra(x, 59.4), 59.4, 0);
    t.paint.box(0, 0.35, 0, 0.12, 0.8, 0.1, { color: '#9aa0a4', ao: 0.7 });
    t.paint.box(1, 0.62, 0.02, 2.02, 0.14, 0.05, { color: '#d6dadc' });
    t.paint.box(1, 0.46, 0.02, 2.02, 0.1, 0.05, { color: '#b9bec2' });
  }
}
export function road(kit: Kit): void {
  const g = new Geo(0.5);
  const y = 3.04;
  for (let x = -52; x < 60; x += 2) {
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const strip = (z0: number, z1: number, up: number, color: string, x1 = x + 2) => g.quad([[x, y + up, z1], [x1, y + up, z1], [x1, y + up, z0], [x, y + up, z0]], uv, [color], [1], [0, 1, 0]);
    strip(52.2, 58.4, 0, '#6c6f76');
    strip(52.45, 52.58, 0.012, '#f2f2ee');
    strip(58.02, 58.15, 0.012, '#f2f2ee');
    if ((x / 2) % 2 === 0) strip(55.2, 55.34, 0.012, '#f0c84a', x + 1.4);
  }
  kit.add(g.build(), kit.lambert(trailGrey()), false);
}
const trailGrey = (): Texture => tile(paint(64, 64, (c, r) => { px(c, '#e4e4e4', 0, 0, 64, 64); for (let i = 0; i < 700; i += 1) px(c, pick(['#cfcfcf', '#f4f4f4', '#d8d8d8', '#bfbfbf'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 1); }, 14));

// 一圈一圈的霜淇淋：沿著螺旋鼓起來
function swirl(R: number, H: number): BufferGeometry {
  const [N, M] = [40, 46];
  const [pos, col, idx]: number[][] = [[], [], []];
  const [lo, hi, c] = [new Color('#e2d3b4'), new Color('#fffaf0'), new Color()];
  for (let j = 0; j <= M; j += 1) for (let i = 0; i <= N; i += 1) {
    const [u, a] = [j / M, (i / N) * Math.PI * 2];
    const turn = u * 3.4 - a / (Math.PI * 2);
    const ridge = Math.abs(Math.sin(turn * Math.PI));
    const r = R * (1 - u) ** 0.72 * (0.8 + 0.26 * ridge ** 0.6) * smooth(-0.12, 0.08, u);
    pos!.push(Math.cos(a) * r + 0.1 * R * u * u, H * u, Math.sin(a) * r);
    c.copy(lo).lerp(hi, ridge ** 0.5);
    col!.push(c.r, c.g, c.b);
    if (i < N && j < M) { const q = j * (N + 1) + i; idx!.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('color', new Float32BufferAttribute(col!, 3));
  g.setIndex(idx!);
  g.computeVertexNormals();
  return g;
}

// ── 牧場鮮乳霜淇淋站：白牆黑斑、紅白條紋屋頂、屋頂上一支大霜淇淋 ──
export const KIOSK = { s: 5.4, lat: -6.3 };
export function kiosk(kit: Kit, t: Parts, solid: Spot[], lamps: Lamp[]): Vector3 {
  t.on(KIOSK.s, KIOSK.lat, terra(toWorld(KIOSK.s, KIOSK.lat).x, toWorld(KIOSK.s, KIOSK.lat).z) + 0.04);
  const [W, D] = [4.8, 2.7];
  t.plank.box(0, 0.05, 0.1, W + 0.6, 0.14, D + 1, { color: '#b5a088', along: true });
  // 後牆、側牆、櫃台、窗戶上面那一截
  t.cow.box(0, 1.4, -D / 2, W, 2.7, 0.14, { color: '#ffffff', ao: 0.8 });
  for (const s of [-1, 1]) t.cow.box(s * (W / 2), 1.4, 0, 0.14, 2.7, D, { color: '#ffffff', ao: 0.8 });
  t.cow.box(0, 0.58, D / 2, W, 1.06, 0.14, { color: '#ffffff', ao: 0.8 });
  for (const s of [-1, 1]) t.cow.box(s * (W / 2 - 0.35), 1.6, D / 2, 0.7, 1.0, 0.14, { color: '#ffffff' });
  t.cow.box(0, 2.42, D / 2, W, 0.66, 0.14, { color: '#ffffff' });
  t.paint.box(0, 1.14, D / 2 + 0.14, W - 0.9, 0.07, 0.62, { color: '#d9dde4', top: '#eef0f4' });
  for (const s of [-1, 1]) t.wood.box(s * (W / 2 - 0.68), 1.62, D / 2 + 0.03, 0.09, 0.96, 0.18, { color: DARK });
  t.wood.box(0, 2.08, D / 2 + 0.03, W - 1.3, 0.09, 0.18, { color: DARK });
  // 裡面：層架上一排排牛奶瓶、霜淇淋機
  t.wood.box(0, 1.2, -D / 2 + 0.3, W - 0.6, 0.06, 0.4, { color: '#c9945a', along: true });
  t.wood.box(0, 1.72, -D / 2 + 0.26, W - 0.6, 0.06, 0.32, { color: '#c9945a', along: true });
  for (let k = 0; k < 13; k += 1) for (const y of [1.23, 1.75]) { const x = -1.9 + k * 0.32; t.paint.cyl(x, y, -D / 2 + 0.3, 0.07, 0.07, 0.2, 8, '#fdfdfb', 0.9); t.paint.cyl(x, y + 0.2, -D / 2 + 0.3, 0.065, 0.035, 0.06, 8, '#fdfdfb'); t.paint.cyl(x, y + 0.26, -D / 2 + 0.3, 0.042, 0.042, 0.035, 8, '#3a8ad8', 1, '#3a8ad8'); }
  t.paint.box(1.25, 1.52, 0.72, 0.5, 0.7, 0.42, { color: '#e6e9ee', ao: 0.8 }); t.paint.box(1.25, 1.62, 0.94, 0.36, 0.22, 0.04, { color: '#c0453a' }); t.paint.cyl(1.25, 1.26, 0.98, 0.04, 0.03, 0.14, 8, '#8f949c');
  for (const [x, c] of [[-1.5, '#3a8ad8'], [-1.24, '#3a8ad8'], [-0.98, '#3a8ad8']] as const) { t.paint.cyl(x, 1.18, D / 2 + 0.3, 0.075, 0.075, 0.2, 8, '#fdfdfb', 0.9); t.paint.cyl(x, 1.38, D / 2 + 0.3, 0.07, 0.04, 0.07, 8, '#fdfdfb'); t.paint.cyl(x, 1.45, D / 2 + 0.3, 0.045, 0.045, 0.04, 8, c, 1, c); }
  t.glow.box(0, 2.66, -0.1, W - 1, 0.05, 0.3, { color: '#fff4d8' });
  // 屋頂：紅白條紋，前面多伸出來一截、垂著一排半圓的邊
  const n = 14;
  const X = W / 2 + 0.45;
  const at = (z: number) => 2.86 + 0.34 * (1 - (z + D / 2 + 0.3) / (D + 1.6));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [-X + (i / n) * 2 * X, -X + ((i + 1) / n) * 2 * X];
    const color = i % 2 ? '#fbf8f0' : '#cf4a3e';
    const [z0, z1] = [-D / 2 - 0.3, D / 2 + 1.1];
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    t.paint.quad([[a, at(z1), z1], [b, at(z1), z1], [b, at(z0), z0], [a, at(z0), z0]], uv, [color], [1]);
    t.paint.quad([[a, at(z0) - 0.09, z0], [b, at(z0) - 0.09, z0], [b, at(z1) - 0.09, z1], [a, at(z1) - 0.09, z1]], uv, [color], [0.6]);
    t.paint.quad([[a, at(z1) - 0.2, z1 + 0.03], [b, at(z1) - 0.2, z1 + 0.03], [b, at(z1), z1], [a, at(z1), z1]], uv, [color], [0.94]);
    t.paint.quad([[a + 0.05, at(z1) - 0.33, z1 + 0.03], [b - 0.05, at(z1) - 0.33, z1 + 0.03], [b, at(z1) - 0.2, z1 + 0.03], [a, at(z1) - 0.2, z1 + 0.03]], uv, [color], [0.9]);
  }
  for (const s of [-1, 1]) t.wood.box(s * (X - 0.15), 1.4, D / 2 + 0.98, 0.09, 2.7, 0.09, { color: '#f4f2ea', ao: 0.8 });
  t.board('milk', 0, 2.42, D / 2 + 0.085, 2.5);
  // 大霜淇淋：甜筒格子
  for (let i = 0; i < 6; i += 1) t.paint.cyl(0, 3.05 + i * 0.2, 0.1, 0.13 + i * 0.075, 0.13 + (i + 1) * 0.075, 0.2, 14, i % 2 ? '#d9a25a' : '#cf944a', 1);
  t.paint.cyl(0, 4.2, 0.1, 0.62, 0.66, 0.14, 16, '#e6b56e', 1, '#e6b56e');
  const top = t.world(0, 4.3, 0.1);
  const cream = kit.keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#3a3424') }));
  kit.add(swirl(0.74, 1.55).translate(top.x, top.y, top.z), cream);
  // 門口：小桌子和一塊立牌
  t.on(KIOSK.s + 3.3, KIOSK.lat + 1.3, terra(toWorld(KIOSK.s + 3.3, KIOSK.lat + 1.3).x, toWorld(KIOSK.s + 3.3, KIOSK.lat + 1.3).z), 0.3);
  t.wood.cyl(0, 0, 0, 0.09, 0.07, 0.72, 8, DARK); t.wood.cyl(0, 0.72, 0, 0.46, 0.46, 0.05, 16, '#c9945a', 0.8, '#dcb07a');
  for (const [x, z] of [[-0.75, 0], [0.72, 0.15]] as const) t.wood.cyl(x, 0, z, 0.2, 0.19, 0.44, 12, LOG, 0.7, '#d9b484');
  t.on(KIOSK.s, KIOSK.lat, terra(toWorld(KIOSK.s, KIOSK.lat).x, toWorld(KIOSK.s, KIOSK.lat).z) + 0.04);
  lampAt(t, 0, 2.2, D / 2 + 0.7, 1.6, lamps);
  for (const x of [-1.6, 0, 1.6]) { const v = t.world(x, 0, 0); solid.push({ x: v.x, z: v.z, r: 1.9 }); }
  return t.world(-0.2, 0.12, 0.55);
}

// 彎彎的廡殿頂：四角往上翹（擺夷風）
function swoop(t: Parts, w: number, d: number, y: number, h: number, flare: number, color: string, gold = true): void {
  const [N, M] = [22, 14];
  const top = (u: number, v: number) => {
    const [x, z] = [Math.abs(u) * (w / 2), Math.abs(v) * (d / 2)];
    const m = Math.min(1, Math.max(0, Math.max((x - (w - d) / 2) / (d / 2), z / (d / 2))));
    return y + h * (1 - m) ** 1.35 + flare * Math.abs(u) ** 7 * Math.abs(v) ** 5 + flare * 0.32 * Math.abs(u) ** 9;
  };
  const p = (i: number, j: number): V3 => { const [u, v] = [(i / N) * 2 - 1, (j / M) * 2 - 1]; return [(u * w) / 2, top(u, v), (v * d) / 2]; };
  for (let j = 0; j < M; j += 1) for (let i = 0; i < N; i += 1) {
    const q: [V3, V3, V3, V3] = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)];
    const side = Math.abs((i + 0.5) / N - 0.5) * w > Math.abs((j + 0.5) / M - 0.5) * d + (w - d) / 2;
    const uv: [number, number][] = q.map(([x, yy, z]) => (side ? [z * 0.8, yy * 1.1] : [x * 0.8, yy * 1.1]));
    t.roof.quad(q, uv, [color], [0.9 + 0.1 * ((i + j) % 2)]);
    t.paint.quad([q[3], q[2], q[1], q[0]].map(([x, yy, z]) => [x, yy - 0.07, z]) as [V3, V3, V3, V3], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#4a3226'], [0.7]);
  }
  if (!gold) return;
  const edge = (a: V3, b: V3) => { const [m0, m1] = [t.world(...a), t.world(...b)]; const keep = t.paint.m.clone(); limb(t.paint, m0, m1, 0.055, 0.055, '#d9a83a'); t.paint.m.copy(keep); };
  for (let i = 0; i < N; i += 1) { edge(p(i, M), p(i + 1, M)); edge(p(i, 0), p(i + 1, 0)); }
  for (let j = 0; j < M; j += 1) { edge(p(0, j), p(0, j + 1)); edge(p(N, j), p(N, j + 1)); }
}
// ── 滇緬小館：深色木屋、兩層翹起來的屋簷、金色尖頂、紅底金字、孔雀圖、門口兩支火把 ──
export const YUNNAN_LAT = 7.1;
export function yunnan(t: Parts, solid: Spot[], lamps: Lamp[], fires: Vector3[]): Vector3 {
  const y = heightAt(YUNNAN_S) - 0.06;
  t.on(YUNNAN_S, YUNNAN_LAT, y);
  const [W, D, H] = [6.4, 3.6, 2.7];
  t.plank.box(0, -0.75, 0.3, W + 0.9, 1.7, D + 1.3, { color: '#8a6a4c', ao: 0.5, along: true });
  t.plank.box(0, 0.1 + H / 2, -D / 2, W, H, 0.16, { color: '#7a4e2e', ao: 0.75 });
  for (const s of [-1, 1]) {
    t.plank.box((s * W) / 2, 0.1 + H / 2, 0, 0.16, H, D, { color: '#7a4e2e', ao: 0.75 });
    t.plank.box(s * (W / 2 - 0.85), 0.1 + H / 2, D / 2, 1.7, H, 0.16, { color: '#7a4e2e', ao: 0.75 });
  }
  t.plank.box(0, 0.62, D / 2, W - 3.4, 1.05, 0.16, { color: '#6a4226', ao: 0.75 });
  t.plank.box(0, 2.5, D / 2, W - 3.4, 0.62, 0.16, { color: '#6a4226' });
  for (const s of [-1, 1]) for (const x of [W / 2, 1.5]) t.wood.box(s * x, 0.1 + H / 2, D / 2 + 0.06, 0.15, H, 0.15, { color: '#4a2e1c', ao: 0.7 });
  t.wood.box(0, 1.2, D / 2 + 0.16, W - 3, 0.08, 0.56, { color: '#b07a4c', top: '#c08a58', along: true });
  // 碗裡的米干、辣椒罐
  for (const [x, c] of [[-0.95, '#f6ead0'], [-0.5, '#f6ead0'], [0.75, '#c0392b'], [1.02, '#7a9a3a']] as const) { t.paint.cyl(x, 1.24, D / 2 + 0.2, 0.07, 0.13, 0.09, 12, '#fbf8f0', 0.85); t.paint.cyl(x, 1.32, D / 2 + 0.2, 0.115, 0.115, 0.012, 12, c, 1, c); }
  t.glow.box(0, 1.7, -D / 2 + 0.14, 2.7, 0.75, 0.04, { color: '#ffdfa0' });
  for (let k = 0; k < 5; k += 1) t.wood.box(-1.2 + k * 0.6, 1.7, -D / 2 + 0.17, 0.06, 0.8, 0.04, { color: DARK });
  // 織布條
  for (let i = 0; i < 26; i += 1) { const x = -W / 2 + 0.16 + (i * (W - 0.32)) / 25; t.paint.box(x, 2.73, D / 2 + 0.2, (W - 0.3) / 25 + 0.005, i % 2 ? 0.2 : 0.26, 0.03, { color: ['#c0392b', '#e8c04a', '#2a8a8a', '#7a3aa8'][i % 4]! }); }
  swoop(t, W + 1.8, D + 1.9, 2.82, 1.35, 0.62, '#6a4634');
  t.plank.box(0, 4, 0, 2.6, 0.7, 1.3, { color: '#7a4e2e' });
  swoop(t, 4.2, 2.6, 4.25, 1.1, 0.5, '#7a5240');
  for (const x of [-0.85, 0, 0.85]) { t.paint.cyl(x, 5.1 - Math.abs(x) * 0.1, 0, 0.11, 0.09, 0.24, 10, '#e8c04a'); t.paint.cyl(x, 5.34 - Math.abs(x) * 0.1, 0, 0.14, 0.1, 0.07, 10, '#f2d468'); t.paint.cyl(x, 5.4 - Math.abs(x) * 0.1, 0, 0.06, 0.008, 0.5 - Math.abs(x) * 0.15, 8, '#f2d468'); }
  t.paint.box(0, 2.38, D / 2 + 0.16, 2.66, 0.66, 0.08, { color: '#7a1a16' });
  t.board('yunnan', 0, 2.38, D / 2 + 0.205, 2.6);
  t.wood.box(-W / 2 + 0.85, 1.72, D / 2 + 0.1, 1.24, 1.02, 0.05, { color: '#4a2e1c' });
  t.board('peacock', -W / 2 + 0.85, 1.72, D / 2 + 0.13, 1.14);
  t.wood.box(W / 2 - 0.85, 1.68, D / 2 + 0.1, 0.82, 1.24, 0.05, { color: '#4a2e1c' });
  t.board('menu', W / 2 - 0.85, 1.68, D / 2 + 0.13, 0.74);
  // 火把
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.55);
    t.wood.cyl(x, -0.5, D / 2 + 1, 0.055, 0.05, 2.5, 8, '#a8884a', 0.8);
    for (let k = 0; k < 4; k += 1) t.wood.cyl(x, 0.2 + k * 0.45, D / 2 + 1, 0.062, 0.062, 0.04, 8, '#6a4a22');
    t.wood.cyl(x, 1.95, D / 2 + 1, 0.09, 0.15, 0.26, 10, DARK, 0.9, '#ff9a3a');
    fires.push(t.world(x, 2.2, D / 2 + 1));
    lampAt(t, x, 2.45, D / 2 + 1.1, 1.5, lamps);
    solid.push({ x: t.world(x, 0, D / 2 + 1).x, z: t.world(x, 0, D / 2 + 1).z, r: 0.5 });
  }
  return t.world(0.1, 0.12, 0.75);
}

// ── 雲上茶屋：奶油色的牆、深褐木構、尖屋頂、煙囪、花台 ──
export const TEA_LAT = 7.2;
export function teahouse(t: Parts, lamps: Lamp[]): { keeper: Vector3; smoke: Vector3 } {
  const y = heightAt(TEA_S) - 0.05;
  t.on(TEA_S, TEA_LAT, y);
  const [W, D, H] = [4.9, 4, 2.6];
  t.paint.box(0, -0.4, 0.15, W + 0.5, 0.98, D + 0.7, { color: '#a89c88', ao: 0.5 });
  t.paint.box(0, H / 2, -0.05, W, H, D - 0.1, { color: '#f4e8cc', ao: 0.82 });
  const beam = (x: number, yy: number, w: number, h: number) => t.wood.box(x, yy, D / 2 - 0.06, w, h, 0.12, { color: '#6a4428', along: w > h });
  for (const x of [-W / 2 + 0.08, -0.55, W / 2 - 0.08]) beam(x, H / 2, 0.16, H);
  beam(0, H - 0.05, W, 0.16); beam(0, 0.18, W, 0.14);
  for (const s of [-1, 1]) for (const z of [-D / 2 + 0.1, 0, D / 2 - 0.1]) t.wood.box((s * W) / 2, H / 2, z, 0.12, H, 0.16, { color: '#6a4428' });
  for (const s of [-1, 1]) { t.wood.box((s * W) / 2, H - 0.05, 0, 0.12, 0.16, D, { color: '#6a4428', along: true }); t.glow.box((s * W) / 2, 1.5, -1, 0.06, 0.9, 1, { color: '#ffe6ae' }); t.wood.box((s * W) / 2, 1.5, -1, 0.09, 0.95, 0.06, { color: '#5a3a22' }); }
  // 大窗、門、花台
  t.glow.box(-1.5, 1.45, D / 2 - 0.09, 1.55, 1.05, 0.06, { color: '#ffe6ae' });
  for (const x of [-2.27, -1.5, -0.73]) t.wood.box(x, 1.45, D / 2 - 0.02, 0.07, 1.14, 0.08, { color: DARK });
  for (const yy of [0.9, 1.5, 2]) t.wood.box(-1.5, yy, D / 2 - 0.02, 1.62, 0.06, 0.08, { color: DARK, along: true });
  t.wood.box(-1.5, 0.76, D / 2 + 0.14, 1.7, 0.18, 0.24, { color: '#8a5a32', along: true });
  for (let k = 0; k < 9; k += 1) { t.paint.cyl(-2.25 + k * 0.19, 0.84, D / 2 + 0.14 + (k % 2) * 0.05, 0.075, 0.03, 0.12, 6, '#5f9a48'); t.paint.cyl(-2.25 + k * 0.19, 0.94, D / 2 + 0.14 + (k % 2) * 0.05, 0.05, 0.065, 0.06, 7, k % 2 ? '#f06a7a' : '#ffffff', 1, k % 2 ? '#ff93a0' : '#ffe27a'); }
  // 門開著一扇，老闆站在門口的小櫃台
  t.wood.box(0.6, 1.1, D / 2 - 0.04, 0.95, 2.1, 0.08, { color: '#5a3a22' });
  t.glow.box(0.6, 1.1, D / 2, 0.76, 1.95, 0.03, { color: '#ffdf9c' });
  t.wood.box(1.75, 0.52, D / 2 + 0.55, 1.1, 0.9, 0.42, { color: '#9a6a3e', ao: 0.75, top: '#c9945a', along: true });
  t.paint.cyl(1.5, 0.97, D / 2 + 0.55, 0.1, 0.12, 0.12, 10, '#7a4e2e'); t.paint.cyl(1.5, 1.09, D / 2 + 0.55, 0.11, 0.04, 0.05, 10, '#8a5a38');
  for (const x of [1.85, 2.02]) t.paint.cyl(x, 0.97, D / 2 + 0.6, 0.035, 0.05, 0.06, 8, '#f4f2ea', 1, '#c9a83a');
  // 尖屋頂（山牆朝前）、山牆的小窗
  const [R, E, z0, z1] = [2.75, 0.55, -D / 2 - 0.45, D / 2 + 0.5];
  const up: V3 = [0, H + R, 0];
  const slope = R / (W / 2);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + E);
    const yy = H - E * slope;
    const uv: [number, number][] = [[0, 0], [z1 - z0, 0], [z1 - z0, 3.6], [0, 3.6]].map(([a, b]) => [a! * 0.7, b! * 0.7]);
    const out: [V3, V3, V3, V3] = [[x, yy, s * z1 > 0 ? z1 : z0], [x, yy, s * z1 > 0 ? z0 : z1], [0, up[1], s * z1 > 0 ? z0 : z1], [0, up[1], s * z1 > 0 ? z1 : z0]];
    t.roof.quad(out, uv, ['#8a5a44'], [0.86, 0.86, 1.05, 1.05]);
    t.wood.quad([out[3], out[2], out[1], out[0]].map(([a, b, c]) => [a, b - 0.12, c]) as [V3, V3, V3, V3], uv, ['#6a4428'], [0.65]);
    for (const z of [z0, z1]) { const [a, b] = [t.world(x, yy - 0.04, z), t.world(0, up[1] - 0.04, z)]; const keep = t.wood.m.clone(); limb(t.wood, a, b, 0.1, 0.1, '#5a3426'); t.wood.m.copy(keep); }
    const g = z1 - 0.52;
    t.paint.quad(s > 0 ? [[0, H, g], [W / 2, H, g], [0, up[1], g], [0, up[1], g]] : [[-W / 2, H, g], [0, H, g], [0, up[1], g], [0, up[1], g]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#f4e8cc'], [1], [0, 0, 1]);
    t.paint.quad(s > 0 ? [[W / 2, H, -D / 2], [0, H, -D / 2], [0, up[1], -D / 2], [0, up[1], -D / 2]] : [[0, H, -D / 2], [-W / 2, H, -D / 2], [0, up[1], -D / 2], [0, up[1], -D / 2]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#f4e8cc'], [1], [0, 0, -1]);
    const [a, b] = [t.world(s * 1.7, H + 0.1, g + 0.04), t.world(s * 0.55, H + 1.5, g + 0.04)];
    const keep = t.wood.m.clone(); limb(t.wood, a, b, 0.06, 0.06, '#6a4428'); t.wood.m.copy(keep);
  }
  t.wood.box(0, H + 1.25, D / 2 + 0.02, 0.86, 0.86, 0.08, { color: '#6a4428' });
  t.glow.box(0, H + 1.25, D / 2 + 0.07, 0.68, 0.68, 0.03, { color: '#ffe6ae' });
  t.wood.box(0, H + 1.25, D / 2 + 0.09, 0.05, 0.7, 0.03, { color: '#6a4428' });
  t.wood.box(0, H + 1.25, D / 2 + 0.09, 0.7, 0.05, 0.03, { color: '#6a4428' });
  t.paint.box(0, H + 0.28, D / 2 + 0.1, 2.36, 0.62, 0.08, { color: '#24452c' });
  t.board('tea', 0, H + 0.28, D / 2 + 0.145, 2.3);
  // 掛著的木牌
  t.paint.box(1.75, 2.2, D / 2 + 0.3, 0.04, 0.04, 0.7, { color: '#3a3d45' });
  t.board('cha', 1.75, 1.86, D / 2 + 0.5, 0.42);
  // 煙囪
  t.paint.box(1.35, H + 1.9, -0.9, 0.55, 2.2, 0.55, { color: '#9a5a42', ao: 0.8 });
  t.paint.box(1.35, H + 3.02, -0.9, 0.7, 0.14, 0.7, { color: '#7a4432' });
  for (let k = 0; k < 5; k += 1) t.paint.box(1.35, H + 1.3 + k * 0.38, -0.9, 0.565, 0.03, 0.565, { color: '#7f4634' });
  lampAt(t, 0.3, 2.3, D / 2 + 1, 1.5, lamps);
  return { keeper: t.world(1.75, 0.06, D / 2 + 0.05), smoke: t.world(1.35, H + 3.15, -0.9) };
}
// 茶屋的露台：木台、三張小圓桌和木椅、高高的陽傘（紅、綠、藍）
export const CAFE_AT = [-2.45, 0, 2.45];
export function terrace(t: Parts, lamps: Lamp[]): { x: number; y: number; z: number; face: number }[] {
  const seats: { x: number; y: number; z: number; face: number }[] = [];
  // 平台比旁邊的草地高一階，前面有一整排踏階
  const y = heightAt(TERRACE_S) + 0.52;
  const Z = 5.9;
  t.on(TERRACE_S, Z, y);
  t.wood.box(0, -0.6, 2.08, 8.3, 0.7, 0.46, { color: '#9a744e', top: '#b89268', along: true, ao: 0.6 });
  for (let k = 0; k < 9; k += 1) { t.on(TERRACE_S, Z, y); t.wood.box(0, -0.52, -1.42 + k * 0.38, 8.3, 1, 0.36, { color: k % 2 ? '#b08a62' : '#a37d56', along: true, ao: 0.6 }); }
  CAFE_AT.forEach((x, i) => {
    t.on(TERRACE_S, Z, y);
    // 椅子
    t.wood.box(x, 0.43, -0.35, 0.52, 0.06, 0.48, { color: '#a8703f' });
    for (const [dx, dz] of [[-0.21, -0.15], [0.21, -0.15], [-0.21, -0.55], [0.21, -0.55]] as const) t.wood.box(x + dx, 0.2, dz, 0.06, 0.42, 0.06, { color: '#6a4428' });
    for (const dx of [-0.21, 0.21]) t.wood.box(x + dx, 0.64, -0.58, 0.06, 0.42, 0.05, { color: '#6a4428' });
    for (const yy of [0.62, 0.78]) t.wood.box(x, yy, -0.58, 0.48, 0.09, 0.04, { color: '#a8703f', along: true });
    // 桌子、茶壺、杯子
    t.paint.cyl(x, -0.02, 0.5, 0.24, 0.2, 0.05, 14, '#3a3d45', 1, '#3a3d45');
    t.paint.cyl(x, 0, 0.5, 0.035, 0.035, 0.7, 8, '#3a3d45');
    t.paint.cyl(x, 0.68, 0.5, 0.48, 0.48, 0.04, 22, '#e6dfd0', 0.9, '#f8f4ea');
    t.paint.cyl(x - 0.14, 0.72, 0.52, 0.085, 0.1, 0.11, 10, '#7a4e2e', 0.8); t.paint.cyl(x - 0.14, 0.83, 0.52, 0.095, 0.03, 0.05, 10, '#8a5a38'); t.paint.box(x - 0.01, 0.79, 0.52, 0.09, 0.025, 0.025, { color: '#7a4e2e' });
    t.paint.cyl(x + 0.17, 0.72, 0.44, 0.03, 0.045, 0.055, 8, '#ffffff', 1, '#c9a83a');
    // 陽傘：很高，坐著看出去是上面一截遮陽，不擋山
    const c = ['#c0453a', '#2f7a4a', '#2f4a6a'][i]!;
    t.paint.cyl(x + 0.62, -0.02, 0.72, 0.2, 0.18, 0.1, 10, '#8f8a80', 0.8, '#a8a398');
    t.wood.cyl(x + 0.62, 0, 0.72, 0.035, 0.03, 3.9, 8, '#6a4428');
    const N = 8;
    for (let k = 0; k < N; k += 1) {
      const [a0, a1] = [(k / N) * Math.PI * 2, ((k + 1) / N) * Math.PI * 2];
      const rim = (a: number, r: number, yy: number): V3 => [x + 0.62 + Math.sin(a) * r, yy, 0.72 + Math.cos(a) * r];
      const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const col = k % 2 ? '#f4f2ea' : c;
      t.paint.quad([rim(a0, 1.22, 3.47), rim(a1, 1.22, 3.47), rim(a1, 0.03, 3.95), rim(a0, 0.03, 3.95)], uv, [col], [0.94, 0.94, 1.05, 1.05]);
      t.paint.quad([rim(a1, 1.2, 3.45), rim(a0, 1.2, 3.45), rim(a0, 0.03, 3.92), rim(a1, 0.03, 3.92)], uv, [col], [0.72]);
      t.paint.quad([rim(a0, 1.22, 3.33), rim(a1, 1.22, 3.33), rim(a1, 1.22, 3.47), rim(a0, 1.22, 3.47)], uv, [col], [0.9]);
      t.paint.quad([rim(a1, 1.215, 3.33), rim(a0, 1.215, 3.33), rim(a0, 1.215, 3.47), rim(a1, 1.215, 3.47)], uv, [col], [0.7]);
    }
    t.lamp.cyl(x + 0.05, 0.72, 0.68, 0.045, 0.045, 0.1, 8, '#ffffff', 1, '#ffffff');
    if (i !== 1) lampAt(t, x, 1.1, 0.6, 0.8, lamps);
    const v = t.world(x, 0.46, -0.35);
    const w = t.world(x, 0.46, 0.65);
    seats.push({ x: v.x, y: v.y, z: v.z, face: Math.atan2(w.x - v.x, w.z - v.z) });
  });
  return seats;
}

// ── 羊舍：紅色的穀倉、斜折的屋頂、白邊、X 形的門、閣樓的乾草 ──
export function barn(t: Parts, lamps: Lamp[]): void {
  const { x, z, w: W, d: D } = BARN;
  const turn = 0.32;
  t.at(x, terra(x, z) + 0.02, z, turn);
  const H = 2.5;
  const prof: [number, number][] = [[-W / 2 - 0.35, H - 0.25], [-W / 2 + 0.75, H + 1.45], [0, H + 2.35], [W / 2 - 0.75, H + 1.45], [W / 2 + 0.35, H - 0.25]];
  for (const s of [-1, 1]) {
    t.plank.box((s * W) / 2, H / 2 - 0.2, 0, 0.14, H + 0.4, D, { color: '#b8443a', ao: 0.7 });
    t.plank.box(0, H / 2 - 0.2, (s * D) / 2, W, H + 0.4, 0.14, { color: '#b8443a', ao: 0.7 });
    // 山牆：梯形加三角形
    const zz = (s * D) / 2 + s * 0.07;
    const wall = (p: [V3, V3, V3, V3]) => t.plank.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], p.map(([a, b]): [number, number] => [a * 0.5, b * 0.5]), ['#b8443a'], [1]);
    wall([[-W / 2, H, zz], [W / 2, H, zz], [W / 2 - 0.75, H + 1.4, zz], [-W / 2 + 0.75, H + 1.4, zz]]);
    wall([[-W / 2 + 0.75, H + 1.4, zz], [W / 2 - 0.75, H + 1.4, zz], [0, H + 2.3, zz], [0, H + 2.3, zz]]);
    for (const c of [-1, 1]) t.wood.box((c * W) / 2, H / 2 - 0.2, zz, 0.2, H + 0.4, 0.12, { color: '#f4f2ea', ao: 0.8 });
    t.wood.box(0, H, zz, W, 0.16, 0.1, { color: '#f4f2ea', along: true });
  }
  for (let i = 0; i < 4; i += 1) {
    const [[ax, ay], [bx, by]] = [prof[i]!, prof[i + 1]!];
    const [z0, z1] = [-D / 2 - 0.4, D / 2 + 0.45];
    const len = Math.hypot(bx - ax, by - ay);
    const uv: [number, number][] = [[0, 0], [(z1 - z0) * 0.7, 0], [(z1 - z0) * 0.7, len * 0.7], [0, len * 0.7]];
    const up = i < 2;
    const q: [V3, V3, V3, V3] = up ? [[ax, ay, z0], [ax, ay, z1], [bx, by, z1], [bx, by, z0]] : [[bx, by, z1], [bx, by, z0], [ax, ay, z0], [ax, ay, z1]];
    t.roof.quad(q, uv, ['#7a5248'], [0.9, 0.9, 1.05, 1.05]);
    t.wood.quad([q[3], q[2], q[1], q[0]].map(([a, b, c]) => [a, b - 0.1, c]) as [V3, V3, V3, V3], uv, ['#8a6a52'], [0.62]);
    for (const zz of [z0, z1]) { const keep = t.wood.m.clone(); limb(t.wood, t.world(ax, ay - 0.03, zz), t.world(bx, by - 0.03, zz), 0.1, 0.1, '#f4f2ea'); t.wood.m.copy(keep); }
  }
  const F = D / 2 + 0.1;
  const X = (x0: number, w: number, y0: number, h: number, zz: number) => {
    for (const s of [-1, 1]) { const keep = t.wood.m.clone(); limb(t.wood, t.world(x0 - (s * w) / 2, y0, zz), t.world(x0 + (s * w) / 2, y0 + h, zz), 0.055, 0.055, '#f4f2ea'); t.wood.m.copy(keep); }
    for (const yy of [y0, y0 + h]) t.wood.box(x0, yy, zz, w + 0.12, 0.12, 0.08, { color: '#f4f2ea', along: true });
    for (const s of [-1, 1]) t.wood.box(x0 + (s * w) / 2, y0 + h / 2, zz, 0.12, h, 0.08, { color: '#f4f2ea' });
  };
  t.plank.box(0, 1, F, 2.7, 2.05, 0.08, { color: '#8a2e28' });
  X(-0.68, 1.26, 0.08, 1.9, F + 0.07); X(0.68, 1.26, 0.08, 1.9, F + 0.07);
  t.paint.box(0, H + 1, F, 1.2, 0.95, 0.06, { color: '#3a2a22' });
  for (let k = 0; k < 7; k += 1) t.paint.box(-0.48 + k * 0.16, H + 0.75 + (k % 3) * 0.05, F + 0.05, 0.2, 0.42 + (k % 2) * 0.12, 0.1, { color: k % 2 ? '#e8c86a' : '#d4b050' });
  for (const s of [-1, 1]) { t.wood.box(s * 0.62, H + 1, F + 0.04, 0.1, 1.05, 0.08, { color: '#f4f2ea' }); t.wood.box(0, H + 1 + s * 0.5, F + 0.04, 1.34, 0.1, 0.08, { color: '#f4f2ea', along: true }); }
  t.wood.box(-2.15, 1.75, F, 1.06, 0.58, 0.05, { color: '#8a2e28' });
  t.board('barn', -2.15, 1.75, F + 0.04, 0.98);
  t.lamp.cyl(0, 2.42, F + 0.32, 0.1, 0.14, 0.14, 10, '#ffffff', 1); t.paint.cyl(0, 2.56, F + 0.32, 0.2, 0.05, 0.12, 10, '#3a3d45'); t.paint.box(0, 2.66, F + 0.16, 0.04, 0.04, 0.34, { color: '#3a3d45' });
  lampAt(t, 0, 2.2, F + 0.8, 1.7, lamps);
}
// 乾草捆
export function hay(t: Parts, x: number, z: number, ry: number): void {
  t.at(x, terra(x, z), z, ry);
  t.paint.box(0, 0.26, 0, 1.05, 0.54, 0.6, { color: '#d9b85a', top: '#ecd27a', ao: 0.7 });
  for (const s of [-0.27, 0.27]) t.paint.box(s, 0.265, 0, 0.035, 0.555, 0.615, { color: '#a07a32' });
  for (let k = 0; k < 16; k += 1) t.paint.box(-0.46 + ((k * 0.37) % 0.92), 0.08 + ((k * 0.23) % 0.42), 0.305, 0.16, 0.02, 0.01, { color: k % 2 ? '#f2dc8a' : '#bd9a44' });
}

// ── 剪羊毛的舞台、圍欄、看台 ──
export function arena(t: Parts): void {
  const { x0, x1, z0, z1, gate0, gate1 } = ARENA;
  fence(t, [[gate1, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0], [gate0, z0]], 1, 1.55);
  for (const x of [gate0, gate1]) { t.at(x, terra(x, z0), z0); t.wood.cyl(0, -0.3, 0, 0.12, 0.11, 1.75, 9, DARK, 0.7, '#c9a078'); }
  const [cx, cz, W, D] = [(STAGE.x0 + STAGE.x1) / 2, (STAGE.z0 + STAGE.z1) / 2, STAGE.x1 - STAGE.x0, STAGE.z1 - STAGE.z0];
  t.at(cx, ARENA.y, cz);
  t.plank.box(0, STAGE.h / 2 - 0.1, 0, W, STAGE.h + 0.18, D, { color: '#9a7048', ao: 0.6, top: '#c9a070' });
  for (let k = 0; k <= 8; k += 1) t.wood.box(-W / 2 + (k * W) / 8, STAGE.h / 2, D / 2 + 0.03, 0.08, STAGE.h, 0.05, { color: DARK, ao: 0.7 });
  t.wood.box(0, STAGE.h, D / 2 + 0.02, W + 0.08, 0.07, 0.1, { color: '#dcb07a', along: true });
  // 斜坡（羊從左邊走上來）
  t.plank.quad([[-W / 2 - 1.3, 0, D / 2 - 0.3], [-W / 2, STAGE.h + 0.0, D / 2 - 0.3], [-W / 2, STAGE.h + 0.0, -D / 2 + 0.5], [-W / 2 - 1.3, 0, -D / 2 + 0.5]], [[0, 0], [0.7, 0], [0.7, 0.9], [0, 0.9]], ['#b5804a'], [1]);
  // 背板：木框、綠色布幕、招牌、小羊圖案
  const B = -D / 2 + 0.12;
  for (const s of [-1, 1]) t.wood.box(s * (W / 2 - 0.12), 1.7, B, 0.18, 3, 0.18, { color: '#6a4428', ao: 0.75 });
  for (let k = 0; k < 30; k += 1) t.paint.box(-W / 2 + 0.3 + (k + 0.5) * ((W - 0.6) / 30), 1.55, B + (k % 2) * 0.05, (W - 0.6) / 30 + 0.01, 2.05, 0.08, { color: k % 2 ? '#3a8a56' : '#2f7a4a', ao: 0.8 });
  t.wood.box(0, 2.98, B + 0.05, 4.7, 0.86, 0.1, { color: '#6a4428', along: true });
  t.board('stage', 0, 2.98, B + 0.11, 4.56);
  t.board('heart', 1.6, 1.66, B + 0.1, 1.7);
  // 麥克風架
  t.paint.cyl(-W / 2 + 0.95, STAGE.h, 0.72, 0.13, 0.13, 0.03, 10, '#2a2d33', 1, '#2a2d33'); t.paint.cyl(-W / 2 + 0.95, STAGE.h, 0.72, 0.014, 0.014, 1.05, 6, '#5a5d66'); t.paint.cyl(-W / 2 + 0.95, STAGE.h + 1.04, 0.72, 0.035, 0.045, 0.1, 8, '#15171f', 1, '#3a3d45');
  // 看台：最上面一排是座位（一人一張長板凳），下面三排是木頭階梯椅
  for (const x of BLEACHER_X) { t.at(x, heightAt(46) - 0.1, BLEACHER_Z); plankBench(t, 2.3); }
  for (const [z, a, b] of [[3.7, 4.4, 17.2], [2.3, 5, 16.8], [0.95, 5.6, 16.4]] as const) for (let x = a; x < b - 1; x += 3.2) {
    const y = terra(x + 1.4, z);
    t.at(x + 1.4, y, z);
    t.wood.box(0, 0.3, 0, 2.9, 0.09, 0.36, { color: '#b5804a', top: '#c9945a', along: true });
    for (const s of [-1.1, 1.1]) t.wood.box(s, 0.02, 0, 0.12, 0.52, 0.3, { color: DARK, ao: 0.6 });
    t.wood.box(0, -0.08, 0.32, 3.1, 0.36, 0.1, { color: '#7a5230', along: true, ao: 0.7 });
  }
}
function plankBench(t: Parts, w: number): void {
  for (const z of [-0.12, 0.12]) t.wood.box(0, 0.44, z, w, 0.07, 0.22, { color: '#b5804a', top: '#c9945a', along: true });
  for (const s of [-1, 1]) { t.wood.box(s * (w / 2 - 0.3), 0.18, 0, 0.12, 0.48, 0.36, { color: DARK, ao: 0.6 }); t.wood.box(s * (w / 2 - 0.3), 0.36, 0, 0.1, 0.08, 0.44, { color: '#6a4428' }); }
}
// 坡頂看山的原木長椅（一整根，坐兩個人）
export function logBench(t: Parts): void {
  const keep = t.wood.m.clone();
  limb(t.wood, t.world(-1.4, 0.3, 0), t.world(1.4, 0.3, 0), 0.21, 0.2, '#8a5a32');
  t.wood.m.copy(keep);
  t.wood.box(0, 0.46, 0, 2.74, 0.06, 0.36, { color: '#a8703f', top: '#bb8450', along: true });
  for (const s of [-1, 1]) t.wood.box(s * 0.95, 0.06, 0, 0.26, 0.3, 0.5, { color: '#6a4428', ao: 0.6 });
}
// 有椅背的木長椅，面朝 +z
export function woodBench(t: Parts): void {
  for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.44, -0.17 + k * 0.17, 1.9, 0.06, 0.155, { color: k % 2 ? '#9a6a3e' : '#b5804a', along: true });
  for (const [y, z] of [[0.64, -0.32], [0.8, -0.36]] as const) t.wood.box(0, y, z, 1.9, 0.12, 0.05, { color: '#a8703f', along: true });
  for (const s of [-0.78, 0.78]) { t.paint.box(s, 0.2, 0.12, 0.07, 0.44, 0.07, { color: '#3a3d45', ao: 0.7 }); t.paint.box(s, 0.43, -0.31, 0.07, 0.86, 0.06, { color: '#3a3d45', ao: 0.7 }); t.paint.box(s, 0.38, -0.08, 0.06, 0.06, 0.5, { color: '#3a3d45' }); }
}

// ── 高空步道：木板、鋼架、欄杆、地上的小燈 ──
export function skywalk(t: Parts, lamps: Lamp[], solid: Spot[]): Vector3[] {
  const glows: Vector3[] = [];
  const from = 77.4;
  const to = LENGTH + 0.55;
  const step = 0.31;
  const n = Math.round((to - from) / step);
  const wide = (s: number) => Math.max(1.72, Math.min(4.65, halfWidth(Math.min(s, LENGTH - 0.1)))) + 0.12;
  for (let i = 0; i <= n; i += 1) {
    const s = from + i * step;
    const f = frameAt(s);
    const p = toWorld(s, 0);
    t.wood.at(p.x, heightAt(s) - 0.045, p.z, Math.atan2(-f.tx, -f.tz));
    // 彎的地方外側的木板寬一點，才不會露出縫
    t.wood.box(0, 0, 0, wide(s) * 2, 0.085, step * 1.1, { color: ['#b88e64', '#ad8459', '#c1986c', '#a67d54'][(i * 7) % 4]!, along: true, ao: 0.7 });
  }
  // 兩邊的路線
  const deck = LENGTH - DECK_LEN;
  const edge = (side: number) => {
    const list: Vector3[] = [];
    const put = (s: number, lat: number) => { const q = toWorld(s, lat * side); list.push(new Vector3(q.x, heightAt(s) - 0.02, q.z)); };
    for (let s = 80.4; s < deck + 0.1; s += 1.45) put(s, wide(s) - 0.06);
    put(deck + 0.75, 3.2);
    for (const d of [1.5, 3, 4.5, 6]) put(deck + d, 4.7);
    put(LENGTH + 0.42, 4.7);
    return list;
  };
  const [L, R] = [edge(-1), edge(1)];
  const last = LENGTH + 0.42;
  const front = [-4.7, -3.13, -1.57, 0, 1.57, 3.13, 4.7].map((lat) => { const q = toWorld(last, lat); return new Vector3(q.x, heightAt(last) - 0.02, q.z); });
  const rail = (pts: Vector3[]) => pts.forEach((p, i) => {
    const q = pts[i + 1];
    const ry = q ? Math.atan2(q.x - p.x, q.z - p.z) : 0;
    t.at(p.x, p.y, p.z, ry);
    t.paint.box(0, 0.45, 0, 0.06, 1.1, 0.06, { color: STEEL, ao: 0.7 });
    if (!q) return;
    const up = (y: number, r: number, color: string, g: Geo) => { const keep = g.m.clone(); limb(g, p.clone().setY(p.y + y), q.clone().setY(q.y + y), r, r, color); g.m.copy(keep); };
    const len = p.distanceTo(q);
    t.at((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, ry);
    t.wood.box(0, 1.03, 0, 0.13, 0.07, len + 0.06, { color: '#a8703f', top: '#c08a58' });
    for (const y of [0.24, 0.48, 0.72]) up(y, 0.014, '#9aa0aa', t.paint);
  });
  rail(L); rail(R); rail(front);
  // 地上的小燈：兩邊輪流，一路亮到觀景台
  const small = (p: Vector3, power: number) => {
    t.at(p.x, p.y, p.z);
    t.paint.cyl(0, 0.02, 0, 0.08, 0.08, 0.2, 8, '#3a3d45'); t.lamp.cyl(0, 0.2, 0, 0.066, 0.066, 0.1, 8, '#ffffff', 1, '#ffffff'); t.paint.cyl(0, 0.3, 0, 0.1, 0.06, 0.04, 8, '#3a3d45', 1, '#3a3d45');
    glows.push(new Vector3(p.x, p.y + 0.045, p.z));
    if (power) lamps.push({ x: p.x, y: p.y + 0.55, z: p.z, r: power });
  };
  const inside = (p: Vector3, s: number) => { const c = toWorld(s, 0); return p.clone().add(new Vector3(c.x - p.x, 0, c.z - p.z).normalize().multiplyScalar(0.17)); };
  for (let i = 1; i < L.length; i += 2) small(inside(L[i]!, Math.min(LENGTH - 2, 80.4 + i * 1.45)), 0.62);
  for (let i = 2; i < R.length; i += 2) small(inside(R[i]!, Math.min(LENGTH - 2, 80.4 + i * 1.45)), 0.62);
  for (const i of [1, 5]) small(inside(front[i]!, LENGTH - 2), 0.7);
  // 鋼架：兩條主樑、橫樑、斜撐到山壁；觀景台底下是柱子
  const beam = (a: Vector3, b: Vector3, r: number, color = STEEL) => { const keep = t.paint.m.clone(); limb(t.paint, a, b, r, r, color); t.paint.m.copy(keep); };
  const under = (s: number, lat: number, y: number) => { const q = toWorld(s, lat); return new Vector3(q.x, heightAt(s) + y, q.z); };
  for (let s = 79; s < deck; s += 2.4) {
    const e = Math.min(deck, s + 2.4);
    for (const lat of [-1.3, 1.3]) beam(under(s, lat, -0.26), under(e, lat, -0.26), 0.1);
    beam(under(s, -1.8, -0.2), under(s, 1.8, -0.2), 0.07, '#5a5e68');
    // 隔一段一根柱子站到山坡上，兩邊各一根斜撐
    if (Math.round(s / 2.4) % 2) {
      const c = toWorld(s, 0);
      const [top, foot] = [heightAt(s) - 0.3, Math.max(-20, terra(c.x, c.z) - 0.5)];
      beam(new Vector3(c.x, top, c.z), new Vector3(c.x, foot, c.z), 0.13);
      if (top - foot > 2.6) for (const lat of [-1.6, 1.6]) beam(under(s, lat, -0.28), new Vector3(c.x, top - 1.9, c.z), 0.06);
    }
  }
  for (const lat of [-4.2, -1.4, 1.4, 4.2]) beam(under(deck + 0.8, lat, -0.27), under(LENGTH + 0.4, lat, -0.27), 0.11);
  for (const s of [deck + 1.2, LENGTH - 2.8, LENGTH + 0.2]) {
    beam(under(s, -4.6, -0.25), under(s, 4.6, -0.25), 0.1);
    for (const lat of [-3.4, 3.4]) { const q = toWorld(s, lat); beam(new Vector3(q.x, heightAt(s) - 0.3, q.z), new Vector3(q.x, -20, q.z), 0.16); }
    beam(under(s, -3.4, -0.4), under(s, 3.4, -7), 0.07); beam(under(s, 3.4, -0.4), under(s, -3.4, -7), 0.07);
  }
  // 入口的牌子
  t.on(77.6, -3.1, heightAt(77.6) - 0.08, -0.55);
  t.wood.box(0, 0.8, 0, 0.12, 2, 0.12, { color: DARK, ao: 0.7 });
  t.paint.box(0, 1.72, 0.07, 1.98, 0.8, 0.07, { color: '#24452c' });
  t.board('walk', 0, 1.72, 0.11, 1.9);
  // 觀景台角落的望遠鏡
  const scope = toWorld(LENGTH - 0.7, 3.5);
  t.at(scope.x, heightAt(LENGTH), scope.z, Math.PI + 0.5);
  t.paint.cyl(0, 0, 0, 0.22, 0.18, 0.07, 12, '#2f6a5a', 1, '#2f6a5a'); t.paint.cyl(0, 0.05, 0, 0.06, 0.05, 1.02, 10, '#3f8a76'); t.paint.box(0, 1.14, 0, 0.17, 0.17, 0.2, { color: '#2f6a5a' });
  t.paint.m.multiply(new Matrix4().makeTranslation(0, 1.32, 0)).multiply(new Matrix4().makeRotationX(Math.PI / 2 - 0.1));
  t.paint.cyl(0, -0.3, 0, 0.075, 0.105, 0.62, 12, '#3f8a76', 1, '#20262a'); t.paint.cyl(0, 0.24, 0, 0.12, 0.12, 0.1, 12, '#2f6a5a', 1, '#20262a');
  solid.push({ ...scope, r: 0.55 });
  return glows;
}

// ── 矮矮的步道燈、歐風路燈 ──
export function pathLamp(t: Parts, lamps: Lamp[], glows: Vector3[], s: number, lat: number, r = 1): void {
  const q = toWorld(s, lat);
  t.on(s, lat, terra(q.x, q.z));
  t.wood.box(0, 0.35, 0, 0.13, 1.1, 0.13, { color: '#6a4428', ao: 0.7 });
  t.lamp.box(0, 0.99, 0, 0.17, 0.2, 0.17, { color: '#ffffff' });
  for (const [x, z] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]] as const) t.wood.box(x, 0.99, z, 0.03, 0.22, 0.03, { color: '#3a2a1c' });
  t.wood.box(0, 1.12, 0, 0.28, 0.05, 0.28, { color: '#4a3020' });
  t.wood.cyl(0, 1.14, 0, 0.17, 0.02, 0.1, 4, '#4a3020');
  lampAt(t, 0, 1.15, 0.1, r, lamps);
  glows.push(t.world(0, 0.06, 0.3));
}

// ── 遠遠的城堡民宿（霧之丘城堡）：兩座圓塔（紅、藍綠尖頂）、藍灰屋頂 ──
export function castle(t: Parts, x: number, z: number, ry: number): void {
  const y = terra(x, z) - 0.6;
  t.at(x, y, z, ry);
  const cream = '#f2e6cc';
  t.paint.box(0, 1.1, 0, 10, 2.8, 6, { color: '#b0a28a', ao: 0.7 });
  t.paint.box(0, 4.1, 0, 10, 3.6, 6, { color: cream });
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 8; k += 1) t.wood.box(-5 + k * 1.25, 4.8, s * 3.02, 0.14, 2.2, 0.08, { color: '#6a4428' });
    for (const yy of [3.65, 5.85]) t.wood.box(0, yy, s * 3.02, 10, 0.18, 0.1, { color: '#6a4428', along: true });
  }
  // 屋頂：四坡
  const [w, d, y0, y1] = [5.5, 3.5, 5.8, 9.4];
  const uv = (a: number, b: number): [number, number][] => [[0, 0], [a, 0], [a, b], [0, b]];
  t.roof.quad([[-w, y0, d], [w, y0, d], [w - 2.4, y1, 0], [-w + 2.4, y1, 0]], uv(7, 3), ['#6478a0'], [0.95, 0.95, 1.1, 1.1]);
  t.roof.quad([[w, y0, -d], [-w, y0, -d], [-w + 2.4, y1, 0], [w - 2.4, y1, 0]], uv(7, 3), ['#6478a0'], [0.95, 0.95, 1.1, 1.1]);
  t.roof.quad([[w, y0, d], [w, y0, -d], [w - 2.4, y1, 0], [w - 2.4, y1, 0]], uv(4, 3), ['#5a6c92'], [1]);
  t.roof.quad([[-w, y0, -d], [-w, y0, d], [-w + 2.4, y1, 0], [-w + 2.4, y1, 0]], uv(4, 3), ['#5a6c92'], [1]);
  for (const s of [-1, 1]) for (const yy of [2, 4.75]) for (const xx of [-3.1, -1, 1, 3.1]) { if (Math.abs(xx) < 2 && yy < 3) continue; t.wood.box(xx, yy, s * 3.03, 0.86, 1.2, 0.08, { color: '#e8dcc0' }); t.glow.box(xx, yy, s * 3.07, 0.62, 0.96, 0.06, { color: '#ffe2a4' }); }
  t.wood.box(0, 1.25, 3.05, 1.9, 2.5, 0.14, { color: '#8a5a32' }); t.glow.box(0, 1.9, 3.14, 1, 0.5, 0.04, { color: '#ffe2a4' });
  // 老虎窗
  for (const xx of [-2.3, 2.3]) { t.paint.box(xx, 7, 2.2, 1.1, 1.4, 1.4, { color: cream }); t.glow.box(xx, 6.95, 2.92, 0.5, 0.7, 0.05, { color: '#ffe2a4' }); t.paint.cyl(xx, 7.7, 2.2, 1, 0.02, 1, 4, '#4a5878'); }
  for (const [s, cone, high] of [[-1, '#c0453a', 9.6], [1, '#2a8a8a', 8.2]] as const) {
    t.paint.cyl(s * 5.4, 0, 1, 2, 1.85, high, 16, cream, 0.75);
    t.paint.cyl(s * 5.4, 0, 1, 2.08, 2.04, 2.2, 16, '#b0a28a', 0.7);
    t.wood.cyl(s * 5.4, high - 0.3, 1, 2, 2.2, 0.35, 16, '#6a4428');
    t.roof.cyl(s * 5.4, high, 1, 2.45, 0.03, 4.6, 16, cone, 0.85);
    t.paint.cyl(s * 5.4, high + 4.5, 1, 0.05, 0.04, 0.9, 6, '#e8c04a'); t.paint.box(s * 5.4 + 0.35, high + 5.2, 1, 0.7, 0.36, 0.03, { color: cone });
    for (const [yy, a] of [[3, 0], [5.6, 0.5], [high - 1.2, -0.3], [5, -0.9]] as const) t.glow.box(s * 5.4 + Math.sin(a) * 1.93, yy, 1 + Math.cos(a) * 1.93, 0.5, 0.95, 0.2, { color: '#ffe2a4' });
  }
}

// ── 草：一叢七片葉子，一整片用 InstancedMesh。遠的變稀，風吹過去一波一波，人走過去會往旁邊倒 ──
function tuftGeo(): BufferGeometry {
  const r = seeded(77);
  const [pos, col, nor]: number[][] = [[], [], []];
  const [lo, hi, c] = [new Color('#54863f'), new Color('#aecb7c'), new Color()];
  for (let k = 0; k < 8; k += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.24;
    const [x, z, h, w] = [Math.cos(a) * d, Math.sin(a) * d, 0.2 + r() * 0.2, 0.026 + r() * 0.016];
    const f = r() * Math.PI;
    const [dx, dz] = [Math.cos(f) * w, Math.sin(f) * w];
    const lean = 0.06 + r() * 0.12;
    const b = r() * Math.PI * 2;
    const p: [number, number, number][] = [[x - dx, -0.05, z - dz], [x + dx, -0.05, z + dz], [x + Math.cos(b) * lean, h, z + Math.sin(b) * lean]];
    p.forEach((v, i) => { pos!.push(...v); c.copy(lo).lerp(hi, i === 2 ? 0.75 + r() * 0.25 : 0.12); col!.push(c.r, c.g, c.b); nor!.push((v[0] - x) * 0.5, 1, 0.25); });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor!, 3));
  g.setAttribute('color', new Float32BufferAttribute(col!, 3));
  return g;
}
// 小花：細細的莖、四片花瓣
function flowerGeo(): BufferGeometry {
  const [pos, col, nor]: number[][] = [[], [], []];
  const put = (p: V3[], c: string) => { const q = new Color(c); for (const v of p) { pos!.push(...v); col!.push(q.r, q.g, q.b); nor!.push(0, 1, 0.2); } };
  put([[-0.012, 0, 0], [0.012, 0, 0], [0, 0.27, 0]], '#5f9a48');
  for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2; const s = (b: number, r: number, y: number): V3 => [Math.cos(b) * r, y, Math.sin(b) * r]; put([[0, 0.265, 0], s(a - 0.42, 0.062, 0.285), s(a + 0.42, 0.062, 0.285)], '#ffffff'); }
  put([[-0.02, 0.285, 0.015], [0.02, 0.285, 0.015], [0, 0.285, -0.022]], '#ffd84a');
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor!, 3));
  g.setAttribute('color', new Float32BufferAttribute(col!, 3));
  return g;
}
// 圍欄裡和看台底下的草被踩得短短的
const short = (x: number, z: number) => (x > ARENA.x0 - 1 && x < ARENA.x1 + 1.4 && z > ARENA.z0 && z < 6.6 ? 0.62 : 1);
export function meadow(kit: Kit, bare: (x: number, z: number, near: ReturnType<typeof nearest>) => number) {
  const { keep, scene, time, mobile } = kit;
  const me = { value: new Vector3() };
  const grass = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  grass.customProgramCacheKey = () => 'qj-grass';
  grass.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uMe = me;
    sh.vertexShader = `uniform float uTime;\nuniform vec3 uMe;\nvarying float vGust;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 gw = instanceMatrix[3].xyz; float gh = max(0., position.y);
        float gust = sin(uTime * .9 + gw.x * .19 - gw.z * .13) * .5 + sin(uTime * .55 + gw.x * .07 + gw.z * .11) * .5;
        float flick = sin(uTime * 3.1 + gw.x * 1.7 + gw.z * 2.3) * .25;
        vec3 push = vec3((gust + flick) * .42 * gh, 0., (gust * .5 - flick) * .3 * gh);
        vec2 off = gw.xz - uMe.xz; float pd = length(off);
        float press = (1. - smoothstep(.2, .95, pd)) * (1. - smoothstep(.5, 1.5, abs(gw.y - uMe.y)));
        push.xz += off / max(.05, pd) * press * gh * .9;
        transformed += (vec4(push, 0.) * instanceMatrix).xyz / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
        transformed.y *= 1. - .55 * press;
        vGust = gust * smoothstep(.02, .3, gh); }`);
    sh.fragmentShader = `varying float vGust;\n${sh.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1. + vGust * .16;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  };
  const [tuft, bloom] = [keep(tuftGeo()), keep(flowerGeo())];
  const r = seeded(664);
  const SIZE = 11;
  const chunks: { mesh: InstancedMesh; n: number; x: number; z: number }[] = [];
  const flowers: { x: number; y: number; z: number; c: string; k: number }[] = [];
  const [dummy, tone] = [new Object3D(), new Color()];
  const NEAR = mobile ? 3.5 : 6;
  for (let cz = -52; cz < 64; cz += SIZE) for (let cx = -44; cx < 62; cx += SIZE) {
    const list: { x: number; y: number; z: number; k: number; t: number }[] = [];
    const want = Math.round(SIZE * SIZE * NEAR);
    for (let i = 0; i < want; i += 1) {
      const [x, z] = [cx + r() * SIZE, cz + r() * SIZE];
      const pickAt = r();
      const n = nearest(x, z);
      // 離路越遠越稀、每叢大一點
      const thin = 1 - 0.62 * smooth(6, 16, n.dist) - 0.24 * smooth(18, 34, n.dist);
      if (pickAt > thin * bare(x, z, n)) continue;
      const y = terra(x, z, n);
      if (y < -4) continue;
      if (flowers.length < 1100 && r() < 0.018 + 0.05 * smooth(0.35, 0.75, noise(x * 0.16, z * 0.16 + 9))) flowers.push({ x, y, z, c: pick(['#ffffff', '#ffffff', '#f6e27a', '#f2a0b8', '#c8a0f0'], r()), k: 0.8 + r() * 0.6 });
      list.push({ x, y, z, k: (0.62 + r() * 0.42) * (1 + 0.8 * smooth(6, 20, n.dist)) * short(x, z), t: noise(x * 0.13, z * 0.13) * 0.5 + noise(x * 0.5, z * 0.5) * 0.25 });
    }
    if (list.length < 4) continue;
    const mesh = keep(new InstancedMesh(tuft, grass, list.length));
    list.forEach((g, i) => {
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(0, r() * 6.28, 0);
      dummy.scale.set(g.k, g.k * (0.85 + r() * 0.4), g.k);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tone.setRGB(1.02 + g.t * 0.5, 0.97 + g.t * 0.2, 0.96 - g.t * 0.22));
    });
    mesh.receiveShadow = true;
    mesh.userData.ghost = true;
    mesh.matrixAutoUpdate = false;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    chunks.push({ mesh, n: list.length, x: cx + SIZE / 2, z: cz + SIZE / 2 });
  }
  const blooms = keep(new InstancedMesh(bloom, grass, flowers.length));
  flowers.forEach((f, i) => { dummy.position.set(f.x, f.y, f.z); dummy.rotation.set(0, r() * 6.28, 0); dummy.scale.setScalar(f.k); dummy.updateMatrix(); blooms.setMatrixAt(i, dummy.matrix); blooms.setColorAt(i, tone.set(f.c)); });
  blooms.userData.ghost = true;
  blooms.computeBoundingSphere();
  scene.add(blooms);
  return {
    total: chunks.reduce((a, c) => a + c.n, 0),
    update(at: { x: number; y: number; z: number }, cam: { x: number; z: number }) {
      me.value.set(at.x, at.y, at.z);
      for (const c of chunks) {
        const d = Math.max(0, Math.hypot(c.x - cam.x, c.z - cam.z) - SIZE * 0.7);
        c.mesh.count = Math.round(c.n * Math.max(0, 1 - 0.7 * smooth(9, 30, d) - 0.3 * smooth(42, 68, d)));
        c.mesh.visible = c.mesh.count > 0;
      }
    },
  };
}

// ── 松樹：一圈一圈往下垂的枝葉。大小、顏色不同，用 InstancedMesh ──
export function pines(kit: Kit, spots: readonly { x: number; z: number; h: number }[]): void {
  const [bark, leaf] = [new Geo(0.5), new Geo()];
  const r = seeded(43);
  bark.at(0, 0, 0);
  bark.cyl(0, -0.08, 0, 0.026, 0.006, 1.02, 7, '#8a6a4c', 0.7);
  const R = 9;
  for (let j = 0; j < R; j += 1) {
    const u = j / (R - 1);
    const y = 0.17 + u * 0.72;
    const len = 0.235 * (1 - u) ** 0.85 + 0.045;
    const n = 9 - Math.floor(u * 4);
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + j * 0.7 + r() * 0.3;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const w = (len * 0.72 * Math.PI) / n + 0.035;
      const at = (d: number, side: number, yy: number): V3 => [c * d - s * side, yy, s * d + c * side];
      const drop = len * (0.62 + r() * 0.25);
      leaf.quad([at(len, -w, y - drop), at(len, w, y - drop), at(0.012, w * 0.35, y + 0.055), at(0.012, -w * 0.35, y + 0.055)], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#ffffff', '#e8f4d8', '#d8ecd0'], r())], [0.72, 0.72, 0.9 + u * 0.25, 0.9 + u * 0.25], [c * 0.75, 0.62, s * 0.75], true);
    }
  }
  const [bg, lg] = [kit.keep(bark.build()), kit.keep(leaf.build())];
  const trunkMat = kit.keep(new MeshLambertMaterial({ vertexColors: true }));
  const leafMat = kit.leafy(cedarTexture(), 0.004);
  const a = kit.keep(new InstancedMesh(bg, trunkMat, spots.length));
  const b = kit.keep(new InstancedMesh(lg, leafMat, spots.length));
  const d = new Object3D();
  const tone = new Color();
  spots.forEach((p, i) => {
    d.position.set(p.x, terra(p.x, p.z) - 0.1, p.z);
    d.rotation.set(0, r() * 6.28, 0);
    d.scale.set(p.h * (0.95 + r() * 0.35), p.h, p.h * (0.95 + r() * 0.35));
    d.updateMatrix();
    a.setMatrixAt(i, d.matrix);
    b.setMatrixAt(i, d.matrix);
    b.setColorAt(i, tone.setRGB(1.05 + r() * 0.35, 1.15 + r() * 0.3, 0.95 + r() * 0.2));
  });
  for (const m of [a, b]) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.ghost = true; kit.scene.add(m); }
}

// ── 合歡山和四周的群山：真的有起伏的一圈山，浮在雲海上。[離正北幾度（往右是正）, 多遠, 多高, 多寬] ──
const EYE = { x: 20, z: -8 };
const PEAKS: readonly (readonly [number, number, number, number])[] = [
  // 合歡山主峰、東峰、北峰、西邊的稜線；右邊尖尖的是奇萊山
  [3, 400, 88, 128], [15, 415, 74, 96], [-11, 420, 76, 112], [-25, 400, 58, 100], [40, 400, 84, 66], [49, 380, 94, 70], [59, 400, 72, 74],
  [-46, 350, 58, 90], [-74, 330, 66, 84], [84, 360, 60, 90], [114, 330, 50, 84], [150, 380, 54, 100], [181, 360, 46, 92], [-108, 350, 56, 92], [-146, 360, 48, 92],
  // 近一點、低低的，在雲海裡像一座座島
  [-33, 215, 15, 40], [27, 236, 17, 44], [72, 205, 14, 40], [-86, 190, 16, 42], [168, 190, 14, 44], [122, 200, 12, 40], [-130, 200, 13, 40],
];
const at3 = PEAKS.map(([a, d, h, w]) => { const k = (a * Math.PI) / 180; return { x: EYE.x + Math.sin(k) * d, z: EYE.z - Math.cos(k) * d, h: h + 42, w }; });
function ridged(x: number, z: number): number {
  let [v, amp, sum] = [0, 1, 0];
  for (const [f, ox] of [[1 / 74, 3], [1 / 34, 17], [1 / 16, 31], [1 / 7.5, 47]] as const) { const k = noise(x * f + ox, z * f - ox * 1.7); const n = 1 - (Math.sqrt(k * k + 0.012) - 0.11) * 1.25; v += n * n * amp; sum += amp; amp *= 0.5; }
  return v / sum;
}
export function peakAt(x: number, z: number): number {
  let v = 0;
  for (const p of at3) { const d = Math.hypot(x - p.x, z - p.z) / p.w; if (d < 3.4) v += (p.h * Math.exp(-(Math.sqrt(d * d + 0.22) - 0.47) * 1.4)) ** 4; }
  if (v < 1) return -42;
  // 最高的地方壓圓一點：合歡山是圓緩的大山，不是尖塔
  const y = -42 + v ** 0.25 * (0.66 + 0.4 * ridged(x, z));
  return y < 54 ? y : 54 + (y - 54) * (1 - 0.32 * smooth(54, 84, y));
}
export function mountains(kit: Kit, air: Air, cloudY: number) {
  const [A, R] = kit.mobile ? [480, 18] : [680, 22];
  const [r0, r1] = [140, 560];
  const [pos, nor, idx]: number[][] = [[], [], []];
  const e = 3;
  for (let j = 0; j <= R; j += 1) for (let i = 0; i <= A; i += 1) {
    const [a, d] = [(i / A) * Math.PI * 2, r0 + (r1 - r0) * (j / R)];
    const [x, z] = [EYE.x + Math.sin(a) * d, EYE.z - Math.cos(a) * d];
    pos!.push(x, peakAt(x, z), z);
    const n = new Vector3(peakAt(x - e, z) - peakAt(x + e, z), 2 * e, peakAt(x, z - e) - peakAt(x, z + e)).normalize();
    nor!.push(n.x, n.y, n.z);
    if (i < A && j < R) { const q = j * (A + 1) + i; idx!.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
  }
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor!, 3));
  g.setIndex(idx!);
  const mat = kit.keep(new ShaderMaterial({
    fog: false, side: DoubleSide,
    uniforms: { ...air, mWood: { value: new Color() }, mGrass: { value: new Color() }, mRock: { value: new Color() }, mSnow: { value: new Color() }, mSun: { value: new Color() }, mSky: { value: new Color() }, uSnow: { value: 0 }, uBase: { value: cloudY }, uHaze: { value: 0.0011 } },
    vertexShader: 'varying vec3 vN, vW; void main(){ vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 aHor, aAway, aSun, cLit, mWood, mGrass, mRock, mSnow, mSun, mSky; uniform float uSnow, uBase, uHaze; varying vec3 vN, vW;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec3 n = normalize(vN); float d = distance(vW, cameraPosition);
        // 一格一格的（像素風）林相
        vec3 q = floor(vW * vec3(.7, .9, .7)) / vec3(.7, .9, .7);
        float a = vn(q.xz * .11 + q.y * .05), b = vn(q.xz * .42 + q.y * .23), c1 = h21(q.xz + q.y);
        float steep = 1. - n.y;
        float up = vW.y + (a - .5) * 26. + (b - .5) * 10.;
        vec3 c = mix(mWood * (.8 + .4 * b), mGrass * (.84 + .32 * b), smoothstep(26., 48., up));
        c = mix(c, mRock * (.75 + .5 * b), smoothstep(.42, .66, steep + (b - .5) * .3) * smoothstep(20., 50., vW.y));
        // 冬天山頂有點白，其他時候是灰白的碎石
        float top = smoothstep(52. - 6. * uSnow, 74. - 10. * uSnow, up);
        c = mix(c, mix(mRock * 1.25, mSnow, uSnow), top * mix(.5, .96, uSnow) * (1. - smoothstep(.55, .85, steep + (a - .5) * .4)));
        c *= .95 + .1 * c1;
        float lit = max(0., dot(n, normalize(aSun)));
        c *= mSky * (.55 + .45 * n.y) + mSun * lit;
        vec3 v = normalize(vW - cameraPosition);
        float to = dot(normalize(v.xz + 1e-5), normalize(aSun.xz)) * .5 + .5;
        vec3 hor = mix(aAway, aHor, smoothstep(.3, 1., to));
        // 遠的藍一點、山腳在霧裡
        c = mix(c, hor, 1. - exp(-d * uHaze));
        c = mix(c, mix(hor, cLit, .35), (1. - smoothstep(uBase + 1., uBase + 26., vW.y)) * .8);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  kit.scene.add(mesh);
  const set = (name: string, c: string) => (mat.uniforms[name]!.value as Color).set(c);
  return {
    setNight(v: boolean) {
      set('mWood', v ? '#24406a' : '#3f6b4c'); set('mGrass', v ? '#3c5a80' : '#8aa35c'); set('mRock', v ? '#4a6088' : '#8f94a0'); set('mSnow', v ? '#aebfe6' : '#f8fbff');
      set('mSun', v ? '#8298d0' : '#fff2da'); set('mSky', v ? '#5a70a8' : '#a4bede');
      mat.uniforms.uHaze!.value = v ? 0.0008 : 0.0009;
    },
    snow: (k: number) => { mat.uniforms.uSnow!.value = k; },
  };
}

// ── 地上柔柔的光暈（晚上）和火把的火 ──
export function halos(kit: Kit, at: readonly { x: number; y: number; z: number; r?: number }[], strength = 0.5): InstancedMesh {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vP; void main(){ float a = max(0., 1. - length(vP)); gl_FragColor = vec4(vec3(1., .62, .26) * a * a * ${strength.toFixed(2)}, 1.); }`,
  }));
  const mesh = kit.keep(new InstancedMesh(kit.keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat, at.length));
  const d = new Object3D();
  at.forEach((v, i) => { d.position.set(v.x, v.y, v.z); d.scale.setScalar(v.r ?? 2.8); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); });
  mesh.computeBoundingSphere();
  kit.scene.add(mesh);
  return mesh;
}
export function flames(kit: Kit, at: readonly Vector3[]) {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: kit.time, uK: { value: 1 } },
    vertexShader: `varying vec2 vP; varying float vS; void main(){ vP = uv; vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); vS = c.x + c.z; vec3 to = cameraPosition - c.xyz; vec3 right = normalize(vec3(to.z, 0., -to.x));
      gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + right * (uv.x - .5) * .62 + vec3(0., uv.y * .86 - .08, 0.), 1.); }`,
    fragmentShader: `uniform float uTime, uK; varying vec2 vP; varying float vS;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      void main(){ vec2 q = floor(vP * vec2(18., 26.)) / vec2(18., 26.); float y = q.y; float x = (q.x - .5) * 2. + (vn(vec2(q.x * 2., y * 3. - uTime * 3.4 + vS)) - .5) * 1.1 * y;
        float w = .62 * pow(max(0., 1. - y), .75) * smoothstep(-.05, .16, y); float a = smoothstep(w, w * .35, abs(x)); if (a < .02) discard;
        vec3 c = mix(vec3(1., .3, .06), vec3(1., .85, .4), smoothstep(w, 0., abs(x)) * (1. - y * .7)); gl_FragColor = vec4(c * a * uK, 1.); }`,
  }));
  const mesh = kit.keep(new InstancedMesh(kit.keep(new PlaneGeometry(1, 1)), mat, at.length));
  const d = new Object3D();
  at.forEach((v, i) => { d.position.copy(v); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); });
  mesh.frustumCulled = false;
  kit.scene.add(mesh);
  return { set: (k: number) => { mat.uniforms.uK!.value = k; } };
}

// 地面：草地、步道、圍欄裡踩禿的地
export const LAND: readonly [number, number, number, number] = [-84, 98, 98, -82];
export function ground(kit: Kit): void {
  const [X0, X1, Z0, Z1] = LAND;
  const S = kit.mobile ? 1.3 : 1.1;
  const [nx, nz] = [Math.round((X1 - X0) / S), Math.round((Z0 - Z1) / S)];
  const [pos, mix, tint, idx]: number[][] = [[], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    const n = nearest(x, z);
    const y = terra(x, z, n);
    pos!.push(x, y, z);
    mix!.push(Math.max(trailAt(n, x, z), wornAt(x, z)));
    // 起伏的明暗：一個個小山坡、深深淺淺；往山谷下去變成深綠的森林
    const k = 0.93 + noise(x * 0.09 + 4, z * 0.09) * 0.12 + noise(x * 0.4, z * 0.4 + 7) * 0.05;
    const w = noise(x * 0.05 + 11, z * 0.05) * 0.5 + 0.5;
    const deep = smooth(3, -5, y);
    tint!.push((k * (1 + 0.24 * w)) * (1 - 0.5 * deep), k * (0.9 + 0.05 * w) * (1 - 0.36 * deep), k * (1.06 - 0.16 * w) * (1 - 0.3 * deep));
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx!.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint!, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(mix!, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos!.length / 3) * 2), 2));
  g.setIndex(idx!);
  g.computeVertexNormals();
  kit.add(g, kit.groundMat(meadowTexture(), trailTexture()), false);
}
// 步道有多寬：入口和小店前面寬，草坡上窄
const trailWide = (s: number) => 1.15 + 2.5 * smooth(11, 6, s) + 1.5 * smooth(56, 60, s);
export function trailAt(n: { s: number; dist: number }, x: number, z: number): number {
  const wob = noise(x * 0.7, z * 0.7) * 0.45;
  return Math.min(1, Math.max(0, (trailWide(n.s) + wob - n.dist) / 0.9)) * (1 - hangAt(n.s)) * smooth(-4.5, -2, n.s);
}
export function wornAt(x: number, z: number): number {
  const { x0, x1, z0, z1, gate0, gate1 } = ARENA;
  const inside = Math.min(x - x0, x1 - x, z - z0, z1 - z);
  const pen = inside > 0 ? 0.3 + 0.34 * noise(x * 0.4, z * 0.4) + 0.25 * smooth(4, 0, Math.hypot(x - (gate0 + gate1) / 2, z - z0)) : 0;
  const gate = 0.75 * smooth(4.6, 0.6, Math.hypot((x - (gate0 + gate1) / 2) * 1.1, z - z0 + 1.4));
  const yard = 0.6 * smooth(3.4, 0.6, Math.hypot(x - BARN.x - 1.1, (z - BARN.z - 3.4) * 1.2));
  return Math.max(0, pen, gate, yard);
}
