// 浮雲群島的造型：浮島（草地、一層層的土石、垂下來的石筍和藤蔓）、吊橋、發光的石板、小吃攤、熱氣球站、樹屋、瞭望塔、風車、花園、遠方的小島。
// 尺寸、顏色照 2D 的 cloudislesArt.ts。
import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, LinearFilter, Matrix4, SRGBColorSpace, Vector3, type Texture } from 'three';
import { disc, px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp } from '../build';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { BRIDGE, CLOUD_Y, GARDEN, LOOK, MAIN, TREE, deckAt, edge, halfWidth, nearest, rimAt, rimOf, topAt, type Isle } from './cloudislesPath';

export type V3 = [number, number, number];
export type Rand = () => number;
export interface Spot { x: number; z: number; r: number }
const UV4: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export const WOOD = { hi: '#d8a86e', base: '#b5814f', dark: '#86593a', deep: '#5c3c28' };
export const STONE = { hi: '#f6f2ea', light: '#e6dfd2', base: '#cfc5b4', mid: '#b2a796', dark: '#8a8090' };
export const ROOF = { hi: '#7cc3c0', base: '#4f9a9c', dark: '#357273' };
export const CORAL = { hi: '#ffc2ae', base: '#f39a84', dark: '#cf6f5d' };
export const SKYB = { hi: '#c4e3f6', base: '#8cc4e6', dark: '#5f97c2' };
export const HONEY = { hi: '#ffe39a', base: '#f2bf4f', dark: '#c48b2c' };
const ROPE = '#d9c08e';
const PETALS = ['#fff8ef', '#ffc6d8', '#ffe48a', '#d7c8ff', '#ffffff'];

// ═══ 貼圖 ═══
// 草地：一撮撮的草、幾簇小花
export const meadowTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#8ac46e', 0, 0, 128, 128);
  for (let i = 0; i < 60; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#96cd7a', '#9ed280'], ['#7db866', '#76b05f'], ['#a9d98c', '#9bd07e']], r());
    for (let k = 0; k < 70; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 15 + 128) % 128, Math.floor(y + (r() + r() - 1) * 12 + 128) % 128, 1, 2);
  }
  for (let i = 0; i < 520; i += 1) { const [x, y] = [Math.floor(r() * 126), Math.floor(r() * 125)]; px(c, '#5f9f55', x + 1, y + 1, 1, 2); px(c, '#b6e48e', x, y, 1, 1); }
  for (let i = 0; i < 16; i += 1) { const [x, y] = [Math.floor(r() * 120), Math.floor(r() * 120)]; const p = pick(PETALS, r()); for (let k = 0; k < 4; k += 1) { const [a, b] = [x + Math.floor(r() * 7), y + Math.floor(r() * 7)]; px(c, p, a, b, 2, 1); px(c, '#f6d36a', a, b + 1, 1, 1); } }
}, 91));
// 小路：沙色的土路上鋪著白石板
export const trailTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#dccb9c', 0, 0, 128, 128);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#d0bd8b', '#e8daae', '#c9b38a', '#efe2ba'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 2), 1);
  for (let j = 0; j < 7; j += 1) for (let i = 0; i < 6; i += 1) {
    const [x, y] = [(i * 21.3 + (j % 2) * 10 + r() * 5) % 128, j * 18.3 + r() * 4];
    const [w, h] = [8 + Math.floor(r() * 6), 6 + Math.floor(r() * 3)];
    for (let k = 0; k < h; k += 1) {
      const q = Math.round(Math.sqrt(1 - ((k + 0.5) / h * 2 - 1) ** 2 * 0.72) * w);
      for (let u = -q; u < q; u += 1) { const xx = Math.floor(x + u + 256) % 128; const yy = Math.floor(y + k) % 128; px(c, k === h - 1 ? '#b8a27a' : k === 0 ? '#fffaf0' : r() < 0.12 ? '#e6dcc6' : '#f3ebda', xx, yy, 1, 1); }
    }
  }
}, 17));
// 岩壁：接近白色，一層層的橫紋、嵌在裡面的石頭、裂縫
export const cliffTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#e2dcd8', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 1) { const k = r(); if (k < 0.5) px(c, k < 0.16 ? '#c8c0bc' : k < 0.34 ? '#d4ccc8' : '#f2eeea', 0, y, 64, 1); }
  for (let i = 0; i < 460; i += 1) px(c, pick(['#d0c8c4', '#f4f0ec', '#c2bab8', '#ddd6d2'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 15; i += 1) { const [x, y, w, h] = [Math.floor(r() * 56), Math.floor(r() * 58), 4 + Math.floor(r() * 6), 3 + Math.floor(r() * 3)]; px(c, '#a49ca2', x, y + 1, w + 1, h); px(c, '#ece6e4', x, y, w, h); px(c, '#ffffff', x, y, w - 1, 1); }
  for (let i = 0; i < 12; i += 1) { let [x, y] = [r() * 64, r() * 64]; for (let k = 0; k < 9; k += 1) { px(c, '#9d959c', Math.floor(x + 64) % 64, Math.floor(y) % 64); x += r() * 2 - 1; y += 1; } }
}, 29));
// 瞭望塔的石塊
export const masonryTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#a99d88', 0, 0, 64, 64);
  for (let j = 0; j < 8; j += 1) for (let i = -1; i < 5; i += 1) {
    const x = i * 16 + (j % 2) * 8 + Math.floor(r() * 2);
    px(c, pick(['#f1ebdf', '#e8dfcf', '#ded4c2', '#f6f1e7'], r()), x, j * 8, 15, 7);
    px(c, '#fffaf0', x, j * 8, 14, 1);
    px(c, '#cabfa9', x, j * 8 + 6, 15, 1);
    if (r() < 0.4) px(c, '#d2c7b2', x + 3 + Math.floor(r() * 7), j * 8 + 3, 2, 1);
  }
}, 37));
export const shingleTexture = () => tile(paint(32, 32, (c, r) => {
  px(c, '#a8b8b8', 0, 0, 32, 32);
  for (let j = 0; j < 4; j += 1) for (let i = -1; i < 5; i += 1) {
    const x = i * 8 + (j % 2) * 4;
    const tone = pick(['#ffffff', '#ecf2f0', '#dce6e4'], r());
    px(c, tone, x, j * 8, 7, 6);
    px(c, tone, x + 1, j * 8 + 6, 5, 1);
    px(c, '#c4d0d0', x, j * 8, 7, 1);
  }
}, 41));
// 一叢明亮的葉子
export const leavesTexture = () => cutout(paint(32, 32, (c, r) => {
  const tones = ['#4a8f50', '#5ba458', '#74b960', '#8ccb6c', '#a8dc80', '#c2ec98'];
  for (let i = 0; i < 96; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 13;
    const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d * 0.92)];
    const k = Math.min(0.999, Math.max(0, (i / 96) * 0.75 + (0.5 - y / 32) * 0.45 + r() * 0.2));
    px(c, tones[Math.floor(k * 6)]!, x, y, 3, 1);
    px(c, tones[Math.floor(k * 6)]!, x + (r() < 0.5 ? 0 : 1), y + 1, 2, 1);
  }
}, 8));
// 粉紅色的花、雲白色的花心
export const petalTexture = () => cutout(paint(32, 32, (c, r) => {
  const tones = ['#e08cb0', '#f0a4c4', '#f8bcd4', '#ffd0e2', '#ffe4ee', '#fff6fa'];
  for (let i = 0; i < 100; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 13;
    const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d * 0.92)];
    const k = Math.min(0.999, Math.max(0, (i / 100) * 0.75 + (0.5 - y / 32) * 0.45 + r() * 0.2));
    px(c, tones[Math.floor(k * 6)]!, x, y, 3, 1);
    px(c, tones[Math.floor(k * 6)]!, x + 1, y - 1, 1, 3);
  }
}, 18));
// 嫩綠的草
export const bladesTexture = () => cutout(paint(24, 16, (c, r) => {
  for (let i = 0; i < 24; i += 1) {
    const h = 4 + Math.floor(r() * 11);
    const lean = r() * 5 - 2.5;
    const tone = pick([['#5f9f55', '#7cba62', '#a6dc82'], ['#6cac5a', '#8cca6e', '#b8e894'], ['#579650', '#72b05c', '#98d078']], r());
    for (let k = 0; k < h; k += 1) px(c, tone[Math.min(2, Math.floor((k / h) * 3))]!, Math.round(i + (lean * k * k) / 160), 15 - k);
  }
}, 38));
// 一叢小花：花瓣接近白色，左半張花、右半張月光鈴蘭
export const flowerTexture = () => cutout(paint(64, 24, (c, r) => {
  for (let i = 0; i < 11; i += 1) {
    const x = 2 + Math.floor(r() * 27);
    const h = 7 + Math.floor(r() * 13);
    px(c, '#5a9450', x, 24 - h, 1, h);
    px(c, '#74b05e', x + (i % 2 ? 1 : -1), 24 - Math.floor(h * 0.45), 1, 2);
    px(c, '#ffffff', x - 1, 23 - h, 3, 1);
    px(c, '#f4f0f4', x, 22 - h, 1, 3);
    px(c, '#ffd860', x, 23 - h, 1, 1);
  }
  for (const [x, h, s] of [[38, 12, -1], [44, 19, 1], [50, 15, 1], [56, 10, 1], [47, 8, -1]] as const) {
    px(c, '#4f8a4c', x, 24 - h, 1, h);
    px(c, '#6aa85a', x - s * 2, 18, 2, 6);
    px(c, '#4f8a4c', Math.min(x, x + s * 2), 24 - h, 3, 1);
    px(c, '#ffffff', x + s * 3 - 1, 25 - h, 3, 3);
    px(c, '#e8e4f4', x + s * 3 - 2, 27 - h, 5, 1);
  }
}, 43));
// 垂下來的藤蔓（v = 1 在上面）
export const vineTexture = () => cutout(paint(32, 64, (c, r) => {
  for (let k = 0; k < 6; k += 1) {
    const [x0, len, p] = [3 + k * 5, 22 + r() * 40, r() * 6];
    for (let y = 0; y < len; y += 1) {
      const x = Math.round(x0 + Math.sin(y * 0.3 + p) * 1.4);
      px(c, y < 6 ? '#5ba458' : '#4f8f4c', x, y, 1, 1);
      if (y % 3 === 1) px(c, pick(['#74b960', '#5ea455', '#93cd74'], r()), x + (y % 6 === 1 ? -2 : 1), y, 2, 2);
    }
    if (r() < 0.5) px(c, '#ffe0ea', x0 - 1, Math.floor(len), 3, 2);
  }
}, 53));
// 廣場中間：一圈圈的石板、雲紋鑲嵌
export const plazaTexture = () => cutout(paint(256, 256, (c, r) => {
  for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1) {
    const [u, v] = [x - 127.5, y - 127.5];
    const d = Math.hypot(u, v);
    if (d > 126) continue;
    const ring = d < 46 ? 0 : d < 72 ? 1 : d < 99 ? 2 : 3;
    const n = [1, 12, 18, 24][ring]!;
    const a = ((Math.atan2(v, u) / (Math.PI * 2) + 1 + ring * 0.021) * n) % 1;
    const arc = (d * Math.PI * 2) / n;
    const joint = ring > 0 && (a * arc < 1.6 || Math.abs(d - [46, 72, 99, 126][ring - 1]!) < 1.2);
    const k = Math.sin(Math.floor((Math.atan2(v, u) / (Math.PI * 2) + 1 + ring * 0.021) * n) * 12.9 + ring * 7);
    px(c, d > 122 ? '#c2b094' : joint ? '#bba98b' : r() < 0.09 ? '#ddd2bd' : k > 0.35 ? '#f1e9da' : k > -0.4 ? '#e8dfcc' : '#ded3bd', x, y);
  }
  disc(c, '#cdb98f', 128, 128, 45);
  disc(c, '#8db8e4', 128, 128, 42);
  disc(c, '#a9cbee', 128, 127, 39);
  const curl = (x: number, y: number, q: number) => { disc(c, '#ffffff', x, y, q); disc(c, '#dbe6f6', x + 1, y + 2, Math.round(q * 0.62)); disc(c, '#ffffff', x - 1, y, Math.round(q * 0.4)); };
  curl(108, 134, 12); curl(148, 134, 12); curl(128, 126, 16);
  px(c, '#ffffff', 98, 140, 62, 7); px(c, '#c8d8ee', 100, 147, 58, 2);
  px(c, '#f2bf4f', 125, 94, 6, 12); px(c, '#f2bf4f', 122, 97, 12, 6); px(c, '#ffe39a', 126, 96, 3, 4);
}, 3));
// 招牌
const SIGNS: Record<string, readonly [x: number, y: number, w: number, h: number]> = { candy: [0, 0, 256, 60], fizz: [0, 60, 256, 60], bun: [0, 120, 256, 60], station: [0, 180, 256, 60], tree: [256, 0, 128, 40], tower: [256, 40, 128, 40], flower: [256, 80, 128, 40], rug0: [256, 128, 112, 112], rug1: [384, 128, 112, 112] };
export const signTexture = (): Texture => {
  const t = cutout(paint(512, 256, (c) => {
    const plate = (key: string, text: string, ink: string, stripe: string) => {
      const [x, y, w, h] = SIGNS[key]!;
      px(c, '#fffaf2', x, y, w, h);
      px(c, stripe, x, y, w, 9);
      px(c, stripe, x, y + h - 4, w, 4);
      c.fillStyle = ink;
      c.font = '900 40px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x + w / 2, y + h / 2 + 4, w - 14);
    };
    plate('candy', '棉花雲糖', '#c4607f', '#f59ab8');
    plate('fizz', '星星汽水', '#4a7fae', '#8cc4e6');
    plate('bun', '蜂蜜麵包', '#a87222', '#f2bf4f');
    plate('station', '熱氣球站', '#c4607f', '#f39a84');
    // 指路牌：只畫樹、塔、花
    for (const k of ['tree', 'tower', 'flower']) { const [x, y, w, h] = SIGNS[k]!; px(c, WOOD.dark, x, y, w, h); px(c, '#f6efdf', x + 3, y + 3, w - 6, h - 6); }
    disc(c, '#4c9550', 320, 14, 9); disc(c, '#66ae5a', 317, 12, 6); px(c, WOOD.dark, 318, 22, 5, 11);
    px(c, STONE.mid, 313, 56, 14, 18); px(c, STONE.light, 313, 56, 6, 18); px(c, ROOF.base, 310, 50, 20, 6); px(c, ROOF.base, 315, 45, 10, 5);
    for (const [x, col] of [[303, '#f59ab8'], [320, '#f7c873'], [337, '#b8a2f2']] as const) { px(c, '#5f9f55', x, 102, 2, 12); disc(c, col, x + 1, 99, 6); disc(c, '#fff6d0', x + 1, 99, 2); }
    // 圓地毯
    for (const [k, col, e] of [['rug0', '#e9d6b4', CORAL.base], ['rug1', '#dfe6f2', SKYB.base]] as const) {
      const [x, y] = SIGNS[k]!;
      disc(c, e, x + 56, y + 56, 55); disc(c, col, x + 56, y + 56, 49); disc(c, e, x + 56, y + 56, 36); disc(c, col, x + 56, y + 56, 33);
      for (let a = 0; a < 12; a += 1) disc(c, e, Math.round(x + 56 + Math.cos(a * 0.5236) * 42), Math.round(y + 56 + Math.sin(a * 0.5236) * 42), 2);
    }
  }, 5));
  t.minFilter = LinearFilter;
  return t;
};
// 石板上淡藍色的風紋：發光用
export const runeTexture = () => cutout(paint(32, 32, (c) => {
  const w = '#ffffff';
  px(c, w, 7, 15, 18, 2); px(c, w, 15, 8, 2, 16); px(c, w, 23, 10, 2, 5); px(c, w, 19, 8, 4, 2); px(c, w, 7, 17, 2, 5); px(c, w, 9, 22, 4, 2); px(c, w, 11, 11, 2, 2); px(c, w, 19, 19, 2, 2);
}, 2));
export function softTexture(): Texture {
  const t = new CanvasTexture(paint(64, 64, (c) => {
    for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) { const d = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 32); px(c, `rgba(255,255,255,${((1 - d) ** 1.6).toFixed(3)})`, x, y); }
  }, 1));
  t.colorSpace = SRGBColorSpace;
  return t;
}

// ═══ 圓圓的東西（雲、羊毛、樹冠的小花）：法線平滑，上面亮、下面帶一點紫 ═══
export class Round {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  m = new Matrix4();
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, top = '#ffffff', bottom = '#cfd1ee', n = 14, k = 9): void {
    const base = this.pos.length / 3;
    const [a, b, c, v, q] = [new Color(top), new Color(bottom), new Color(), new Vector3(), new Vector3()];
    for (let j = 0; j <= k; j += 1) for (let i = 0; i <= n; i += 1) {
      const [t, p] = [(j / k) * Math.PI, (i / n) * Math.PI * 2];
      q.set(Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p));
      v.set(x + q.x * rx, y + q.y * ry, z + q.z * rz).applyMatrix4(this.m);
      this.pos.push(v.x, v.y, v.z);
      v.set(q.x / rx, q.y / ry, q.z / rz).normalize().transformDirection(this.m);
      this.nor.push(v.x, v.y, v.z);
      c.copy(b).lerp(a, smooth(-0.75, 0.55, q.y));
      this.col.push(c.r, c.g, c.b);
      if (i < n && j < k) { const o = base + j * (n + 1) + i; this.idx.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1); }
    }
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

// ═══ 一整組網格：一種材質一塊 ═══
export class Parts {
  wood = new Geo(1.3);
  stone = new Geo(0.5);
  roof = new Geo(0.9);
  rock = new Geo(0.24);
  plain = new Geo();
  sign = new Geo();
  lamp = new Geo();
  glow = new Geo();
  bark = new Geo(0.5);
  leaf = new Geo();
  petal = new Geo();
  vine = new Geo();
  flower = new Geo();
  bell = new Geo();
  grass = new Geo();
  puff = new Round();
  m = new Matrix4();
  private readonly geos = [this.wood, this.stone, this.roof, this.rock, this.plain, this.sign, this.lamp, this.glow, this.bark];
  private sync(): this { for (const g of this.geos) g.m.copy(this.m); this.puff.m.copy(this.m); return this; }
  at(x: number, y: number, z: number, ry = 0): this { this.m.makeRotationY(ry).setPosition(x, y, z); return this.sync(); }
  // 在現在的座標裡再搬一次，畫完搬回來
  in(x: number, y: number, z: number, ry: number, draw: () => void, rx = 0, rz = 0): void {
    const old = this.m.clone();
    const q = new Matrix4().makeRotationY(ry).setPosition(x, y, z);
    if (rx) q.multiply(new Matrix4().makeRotationX(rx));
    if (rz) q.multiply(new Matrix4().makeRotationZ(rz));
    this.m.multiply(q);
    this.sync();
    draw();
    this.m.copy(old);
    this.sync();
  }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  rod(a: V3, b: V3, r: number, color: string, g: Geo = this.plain, n = 5): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    this.in(a[0], a[1], a[2], Math.atan2(d.x, d.z), () => g.cyl(0, 0, 0, r, r, len, n, color), Math.acos(Math.min(1, Math.max(-1, d.y / len))));
  }
  // 往下垂的繩子
  rope(a: V3, b: V3, sag: number, r: number, color = ROPE, n = 6): V3[] {
    const at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
    const pts = Array.from({ length: n + 1 }, (_, i) => at(i / n));
    for (let i = 0; i < n; i += 1) this.rod(pts[i]!, pts[i + 1]!, r, color, this.plain, 4);
    return pts;
  }
  label(key: string, x: number, y: number, z: number, w: number, flat = false): void {
    const [sx, sy, sw, sh] = SIGNS[key]!;
    const h = (w * sh) / sw;
    const [u0, u1, v0, v1] = [sx / 512 + 0.001, (sx + sw) / 512 - 0.001, 1 - (sy + sh) / 256 + 0.002, 1 - sy / 256 - 0.002];
    const p: [V3, V3, V3, V3] = flat ? [[x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], [x + w / 2, y, z - h / 2], [x - w / 2, y, z - h / 2]] : [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]];
    this.sign.quad(p, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
  }
  // 圓圓的紙燈籠：y 是掛點
  lantern(x: number, y: number, z: number, k = 1, lampsAt?: Lamp[], bright = 1): void {
    const l = this.lamp;
    l.cyl(x, y - 0.34 * k, z, 0.08 * k, 0.15 * k, 0.09 * k, 10, '#ffffff');
    l.cyl(x, y - 0.25 * k, z, 0.15 * k, 0.15 * k, 0.1 * k, 10, '#ffffff');
    l.cyl(x, y - 0.15 * k, z, 0.15 * k, 0.08 * k, 0.09 * k, 10, '#ffffff');
    for (const dy of [-0.375, -0.07]) this.plain.cyl(x, y + dy * k, z, 0.085 * k, 0.085 * k, 0.035 * k, 8, CORAL.dark, 1, CORAL.dark);
    this.plain.box(x, y - 0.02 * k, z, 0.015, 0.08 * k, 0.015, { color: '#5c4a3c' });
    if (lampsAt) { const v = this.world(x, y - 0.2 * k, z); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: bright }); }
  }
}

// ═══ 浮島 ═══
const STRATA = ['#8a5e42', '#a67350', '#bd8a60', '#cfa57e', '#bfa79a', '#ad9ba6', '#a196b2', '#a29ac4', '#b8b2dc'];
// 底下的土石：從邊緣往下收，一層一層往外凸，底下掛著石筍
export function underside(g: Geo, i: Isle, r: Rand, fine = 1): void {
  const N = Math.round(88 * fine);
  const M = Math.round(18 * fine);
  const color = (y: number, x: number, z: number) => STRATA[Math.min(STRATA.length - 1, Math.max(0, Math.floor(((i.y - y) / i.depth) * 8.4 + noise(x * 0.35, z * 0.35) * 0.55)))]!;
  const cache: V3[] = [];
  for (let j = 0; j <= M; j += 1) for (let n = 0; n < N; n += 1) {
    const a = (n / N) * Math.PI * 2;
    const v = j / M;
    const bell = Math.sin(Math.PI * Math.min(1, v * 1.02));
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    let k = (1 - v ** 1.5) ** 0.95;
    k += bell * (noise(ca * 2.6 + i.seed * 3, sa * 2.6 + v * 3.2) * 0.13 + noise(ca * 8 + i.seed, sa * 8 + v * 8) * 0.075);
    // 一階一階的地層
    k += 0.035 * bell * Math.sign(Math.sin(v * 21 + noise(ca * 3, sa * 3) * 2));
    const e = edge(a, i.seed) * Math.max(0, k);
    const y = i.y - 0.62 - i.depth * 0.86 * v + bell * noise(ca * 3.3 + 7, sa * 3.3 + i.seed) * i.depth * 0.11;
    cache.push([i.x + ca * i.rx * e, y, i.z + sa * i.rz * e]);
  }
  const at = (j: number, n: number) => cache[j * N + (n % N)]!;
  const w = ((i.rx + i.rz) * Math.PI) / N;
  for (let j = 0; j < M; j += 1) for (let n = 0; n < N; n += 1) {
    const p = at(j, n);
    const h = (i.depth * 0.86) / M;
    const s = 0.86 + r() * 0.2;
    g.quad([at(j + 1, n + 1), at(j + 1, n), p, at(j, n + 1)], [[(n + 1) * w * 0.24, -(j + 1) * h * 0.24], [n * w * 0.24, -(j + 1) * h * 0.24], [n * w * 0.24, -j * h * 0.24], [(n + 1) * w * 0.24, -j * h * 0.24]], [color(p[1], p[0], p[2])], [s], undefined, true);
  }
  // 倒垂的石筍
  const S = Math.round(15 * fine);
  for (let q = 0; q < S; q += 1) {
    const a = (q / S) * Math.PI * 2 + r() * 0.5;
    const k = 0.12 + r() * 0.6;
    const v = Math.min(0.96, (1 - k) ** 0.72);
    const [x, z] = [i.x + Math.cos(a) * i.rx * k, i.z + Math.sin(a) * i.rz * k];
    const top = i.y - 0.4 - i.depth * 0.86 * v;
    const len = i.depth * (0.16 + r() * 0.24);
    const wide = (0.35 + r() * 0.6) * (i.rx / 12) + 0.15;
    g.at(x, 0, z, r() * 3, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12);
    const [c0, c1] = [color(top - len, x, z), color(top - len * 0.4, x, z)];
    g.cyl(0, top - len, 0, 0.03, wide * 0.45, len * 0.55, 6, c0, 0.95);
    g.cyl(0, top - len * 0.46, 0, wide * 0.45, wide, len * 0.46 + 0.9, 6, c1, 0.9);
  }
}
// 邊緣垂下來的草和藤蔓
export function fringe(p: Parts, i: Isle, r: Rand, vines: number, gap?: (x: number, z: number) => boolean): void {
  const N = Math.round((i.rx + i.rz) * 5);
  for (let n = 0; n < N; n += 1) {
    const a = (n / N) * Math.PI * 2;
    const q = rimAt(i, a, 1.012);
    if (gap?.(q.x, q.z)) continue;
    const [tx, tz] = [-Math.sin(a), Math.cos(a)];
    const w = 0.52;
    const h = 0.5 + r() * 0.5;
    const y = i.y - 0.42;
    p.grass.quad([[q.x + tx * w, y, q.z + tz * w], [q.x - tx * w, y, q.z - tz * w], [q.x - tx * w + Math.cos(a) * 0.1, y - h, q.z - tz * w + Math.sin(a) * 0.1], [q.x + tx * w + Math.cos(a) * 0.1, y - h, q.z + tz * w + Math.sin(a) * 0.1]], UV4, ['#c8f0a0', '#b4e08c'], [0.95, 0.95, 0.7, 0.7], [Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6], true);
  }
  for (let n = 0; n < vines; n += 1) {
    const a = r() * Math.PI * 2;
    const q = rimAt(i, a, 1.02);
    if (gap?.(q.x, q.z)) continue;
    const [tx, tz] = [-Math.sin(a), Math.cos(a)];
    const w = 0.5 + r() * 0.5;
    const h = 1.2 + r() * r() * i.depth * 0.42;
    const y = i.y - 0.45;
    const tone = pick(['#ffffff', '#e8f8dc', '#d8f0c8'], r());
    p.vine.quad([[q.x + tx * w, y - h, q.z + tz * w], [q.x - tx * w, y - h, q.z - tz * w], [q.x - tx * w, y, q.z - tz * w], [q.x + tx * w, y, q.z + tz * w]], UV4, [tone], [0.8, 0.8, 1, 1], [Math.cos(a), 0.3, Math.sin(a)], true);
  }
}
// 頂面：一圈一圈的格子。路、草地用 aPath 混；trails 是旁邊的小路 [x0, z0, x1, z1, 半寬]
export type Trail = readonly [number, number, number, number, number];
export class Tops {
  private pos: number[] = [];
  private col: number[] = [];
  private way: number[] = [];
  private idx: number[] = [];
  add(i: Isle, height: (x: number, z: number) => number, onTrail: (x: number, z: number) => number, N = 104, M = 30): void {
    const base = this.pos.length / 3;
    for (let j = 0; j <= M + 1; j += 1) for (let n = 0; n <= N; n += 1) {
      const a = (n / N) * Math.PI * 2;
      const k = Math.min(1, j / M);
      const q = rimAt(i, a, j > M ? 1.022 : k);
      const y = j > M ? i.y - 0.98 : height(q.x, q.z);
      this.pos.push(q.x, y, q.z);
      const s = 0.9 + noise(q.x * 0.21 + 4, q.z * 0.21) * 0.15 + noise(q.x * 0.9, q.z * 0.9 + 7) * 0.07 - (j > M ? 0.3 : 0);
      this.col.push(s, s, s * 0.95);
      this.way.push(onTrail(q.x, q.z));
      if (n < N && j <= M) { const o = base + j * (N + 1) + n; this.idx.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1); }
    }
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    const n = this.pos.length / 3;
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPath', new Float32BufferAttribute(this.way, 1));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}
const seg = (x: number, z: number, [x0, z0, x1, z1]: Trail) => { const [dx, dz] = [x1 - x0, z1 - z0]; const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t); };
export const TRAILS: Record<'main' | 'tree' | 'look' | 'garden', Trail[]> = {
  main: [[1.6, -3.5, 6, -10.4, 1], [1.4, 9.6, -1.4, 10.4, 0.7], [1.4, 9.6, 3.6, 10.4, 0.7], [0, 4, -2.8, 4.4, 0.6], [2, 4, 5, 4.4, 0.6], [0, 0, -2.6, -0.4, 0.6], [6, -7, 8, -5.4, 0.6]],
  tree: [[-24, -31, -30.5, -39, 0.6]],
  look: [[-8.4, -63.6, -12.4, -65.4, 0.65], [-6.6, -66.6, 1.4, -65.4, 0.65], [-6, -72, -9.4, -71.6, 0.7], [-6, -72, -2.6, -71.6, 0.7]],
  garden: [[6.4, -48.4, 9.6, -45.6, 0.6], [9.6, -45.6, 15.5, -46, 0.55]],
};
export const wayAt = (list: readonly Trail[], x: number, z: number, main = true) => {
  const n = nearest(x, z);
  const wob = noise(x * 0.8, z * 0.8) * 0.35;
  let d = main ? n.dist - Math.min(1.15, halfWidth(n.s) - 0.2) : 9;
  for (const t of list) d = Math.min(d, seg(x, z, t) - t[4]);
  return Math.min(1, Math.max(0, (0.4 + wob - d) / 0.8));
};
// 草叢、小花：避開路、廣場和放了東西的地方
export function meadow(p: Parts, i: Isle, list: readonly Trail[], main: boolean, busy: readonly Spot[], n: number, r: Rand): void {
  for (let k = 0; k < n; k += 1) {
    const q = rimAt(i, r() * Math.PI * 2, Math.sqrt(r()) * 0.97);
    if (wayAt(list, q.x, q.z, main) > 0.05 || busy.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < b.r)) continue;
    const y = topAt(i, q.x, q.z) - 0.03;
    const near = rimOf(i, q.x, q.z);
    if (k % 3 === 0) {
      const tone = PETALS[Math.floor(r() * 5)]!;
      for (let f = 0; f < 3; f += 1) { const [x, z] = [q.x + (r() - 0.5) * 1.1, q.z + (r() - 0.5) * 1.1]; if (rimOf(i, x, z) < 0.97) flowers(p, r, x, topAt(i, x, z) - 0.03, z, tone); }
    } else tuft(p.grass, r, q.x, y, q.z, 0.55 + r() * 0.5, 0.2 + r() * 0.24 + near * 0.08, pick(['#d8ffb0', '#c4f09c', '#e8ffc4'], r()), 3);
  }
}
export function flowers(p: Parts, r: Rand, x: number, y: number, z: number, tone: string, k = 1, bell = false): void {
  const a0 = r() * 3;
  const [w, h] = [0.62 * k, 0.42 * k];
  for (let i = 0; i < 2; i += 1) {
    const [dx, dz] = [(Math.cos(a0 + i * 1.57) * w) / 2, (Math.sin(a0 + i * 1.57) * w) / 2];
    (bell ? p.bell : p.flower).quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz]], bell ? [[0.52, 0], [1, 0], [1, 1], [0.52, 1]] : [[0, 0], [0.49, 0], [0.49, 1], [0, 1]], [tone], [0.8, 0.8, 1, 1], [0, 1, 0], true);
  }
}
// 灌木、小樹
export function bush(p: Parts, r: Rand, x: number, y: number, z: number, k: number, flower: string): void {
  blob(p.leaf, { x, y: y + 0.42 * k, z, rx: 0.75 * k, ry: 0.55 * k, n: 30, size: 0.62 * k, tones: ['#ffffff', '#e8f8dc', '#d4eccc'] }, r);
  for (let i = 0; i < 7; i += 1) { const a = r() * 6.28; flowers(p, r, x + Math.cos(a) * 0.55 * k, y + (0.35 + r() * 0.5) * k, z + Math.sin(a) * 0.55 * k, flower, 0.6 * k); }
}
export function smallTree(p: Parts, r: Rand, x: number, y: number, z: number, H: number, pink = false): void {
  limb(p.bark, new Vector3(x, y - 0.2, z), new Vector3(x + 0.15, y + H * 0.6, z), H * 0.05, H * 0.03, '#b08a6a');
  const tones = pink ? ['#ffffff', '#ffeaf2', '#f8dcec'] : ['#ffffff', '#e4f6d8', '#d0ecc4'];
  for (const [dx, dy, dz, w] of [[0, 0.78, 0, 0.36], [-0.2, 0.62, 0.1, 0.26], [0.22, 0.64, -0.06, 0.26], [0.02, 0.98, 0.02, 0.24]] as const) blob(pink ? p.petal : p.leaf, { x: x + dx * H, y: y + dy * H, z: z + dz * H, rx: w * H, ry: w * H * 0.78, n: 34, size: H * 0.24, tones }, r);
}
// 浮在空中的小石塊：上面一點草，底下尖尖的
export function pebble(p: Parts, r: Rand, x: number, y: number, z: number, w: number, green = true): void {
  p.rock.at(x, y, z, r() * 3, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2);
  p.rock.cyl(0, -w * 0.35, 0, w * 0.92, w, w * 0.35, 7, green ? '#a06f45' : '#c4bcd0', 0.9, green ? '#8fcb70' : '#e6e0ee');
  p.rock.cyl(0, -w * 1.1, 0, w * 0.45, w * 0.92, w * 0.75, 7, '#978589', 0.9);
  p.rock.cyl(0, -w * 1.9, 0, 0.02, w * 0.45, w * 0.8, 7, '#8c84a8', 0.95);
}

// ═══ 吊橋：座標是世界座標，跟著 shader 晃 ═══
export interface BridgeParts { wood: Geo; rope: Geo; bulb: Geo }
export const BRIDGE_HALF = 1.12;
export function bridge(t: Parts, p: BridgeParts, lampsAt: Lamp[], solid: Spot[], r: Rand): void {
  const { a, b, len } = BRIDGE;
  const [dx, dz] = [(b.x - a.x) / len, (b.z - a.z) / len];
  const ry = Math.atan2(-dx, -dz);
  const HW = BRIDGE_HALF;
  // u：橋上 0～1；lat：往右（正）
  const at = (u: number, lat: number, y: number): V3 => [a.x + dx * len * u - dz * lat, y, a.z + dz * len * u + dx * lat];
  const n = Math.round(len / 0.3);
  const slope = (u: number) => Math.atan((deckAt(u + 0.01) - deckAt(u - 0.01)) / (0.02 * len));
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) / n;
    const q = at(u, (r() - 0.5) * 0.06, deckAt(u) - 0.035);
    p.wood.at(q[0], q[1], q[2], ry + (r() - 0.5) * 0.03, slope(u), (r() - 0.5) * 0.02);
    p.wood.box(0, 0, 0, HW * 2 - (i % 4 === 1 ? 0.12 : 0), 0.07, 0.255, { color: pick([WOOD.base, '#a87547', '#bd8a58', '#c4935f', '#9c6c42'], r()), ao: 0.8, along: true });
  }
  const rod = (p0: V3, p1: V3, w: number, color: string, k = 5) => { const d = new Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const l = d.length(); p.rope.at(p0[0], p0[1], p0[2], Math.atan2(d.x, d.z), Math.acos(Math.min(1, Math.max(-1, d.y / l)))); p.rope.cyl(0, 0, 0, w, w, l, k, color); };
  const rail = (u: number) => deckAt(u) + 0.92 + 0.5 * (2 * u - 1) ** 4;
  const N = 20;
  for (const s of [-1, 1]) for (let i = 0; i < N; i += 1) {
    const [u, v] = [i / N, (i + 1) / N];
    const e = s * (HW + 0.05);
    rod(at(u, s * HW * 0.78, deckAt(u) - 0.1), at(v, s * HW * 0.78, deckAt(v) - 0.1), 0.045, '#7a5a3c');
    rod(at(u, e, rail(u)), at(v, e, rail(v)), 0.042, '#e2cc9c', 6);
    rod(at(u, e, deckAt(u) + (rail(u) - deckAt(u)) * 0.5), at(v, e, deckAt(v) + (rail(v) - deckAt(v)) * 0.5), 0.024, ROPE, 4);
    if (i) {
      rod(at(u, e, deckAt(u) - 0.1), at(u, e, rail(u)), 0.026, ROPE, 4);
      // 繩結
      p.rope.at(...at(u, e, rail(u) - 0.05));
      p.rope.cyl(0, 0, 0, 0.065, 0.065, 0.1, 6, '#b8965e', 1, '#cdae78');
    }
    rod(at(u, e, deckAt(u) - 0.06), at(v, e, rail(v)), 0.012, '#c8ae7c', 3);
    // 小燈籠：左右輪流，掛在扶手的繩子上
    if (i % 4 === (s > 0 ? 1 : 3)) {
      const q = at(v, e, rail(v));
      p.bulb.at(q[0], q[1] - 0.34, q[2]);
      p.bulb.cyl(0, 0, 0, 0.055, 0.1, 0.07, 8, '#ffffff'); p.bulb.cyl(0, 0.07, 0, 0.1, 0.1, 0.08, 8, '#ffffff'); p.bulb.cyl(0, 0.15, 0, 0.1, 0.055, 0.07, 8, '#ffffff');
      p.rope.at(q[0], q[1], q[2]);
      p.rope.cyl(0, -0.13, 0, 0.055, 0.055, 0.03, 8, CORAL.dark); p.rope.cyl(0, -0.37, 0, 0.055, 0.055, 0.03, 8, CORAL.dark);
      lampsAt.push({ x: q[0], y: q[1] - 0.1, z: q[2], r: 0.75 });
    }
  }
  // 兩頭的木樁、紙燈籠、往後拉的繩子
  for (const [u, back, y] of [[0, -1, MAIN.y], [1, 1, TREE.y]] as const) for (const s of [-1, 1]) {
    const q = at(u, s * (HW + 0.12), y);
    t.at(q[0], y, q[2], ry);
    t.wood.cyl(0, -0.9, 0, 0.17, 0.14, 2.75, 8, WOOD.base, 0.7, WOOD.hi);
    t.wood.box(0, 1.86, 0, 0.42, 0.09, 0.42, { color: WOOD.dark, top: WOOD.base });
    for (const k of [0.86, 1.36]) t.plain.cyl(0, k, 0, 0.18, 0.18, 0.13, 8, '#cdb68a', 0.85, '#cdb68a');
    t.rod([0, 1.7, 0], [s * 0.4, 0.05, -back * 2.3], 0.03, ROPE);
    t.wood.box(s * 0.4, 0.05, -back * 2.35, 0.13, 0.42, 0.13, { color: WOOD.dark });
    if (s === back) { t.wood.box(0, 2.3, 0, 0.08, 0.9, 0.08, { color: WOOD.dark }); t.wood.box(-s * 0.2, 2.72, 0, 0.55, 0.07, 0.07, { color: WOOD.dark }); t.lantern(-s * 0.38, 2.68, 0, 1.25, lampsAt, 1.2); }
    solid.push({ x: q[0], z: q[2], r: 0.4 });
  }
}

// ═══ 雲朵長椅（正面朝 +z，兩個位子）═══
export function cloudBench(t: Parts): void {
  const p = t.puff;
  for (const x of [-0.85, 0.85]) t.wood.box(x, 0.14, 0, 0.12, 0.36, 0.4, { color: WOOD.deep, ao: 0.7 });
  // 坐墊
  for (const [x, w] of [[-0.78, 0.46], [-0.27, 0.5], [0.27, 0.5], [0.78, 0.46]] as const) p.ball(x, 0.31, 0.03, w, 0.16, 0.42, '#ffffff', '#b9bbe4', 14, 8);
  // 椅背：四團雲、上面再疊幾團
  for (const [x, y, q] of [[-0.86, 0.56, 0.32], [-0.3, 0.64, 0.36], [0.32, 0.64, 0.35], [0.88, 0.55, 0.31], [0, 0.5, 0.36], [-0.62, 0.8, 0.17], [0.02, 0.9, 0.18], [0.58, 0.82, 0.17], [-1.12, 0.44, 0.2], [1.14, 0.43, 0.2]] as const) p.ball(x, y, -0.42, q, q * 0.84, q * 0.66, '#ffffff', '#c6c9ec', 14, 9);
}
// 瞭望島的長椅：扶手上刻著小雲朵
export function lookBench(t: Parts): void {
  for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.44, -0.17 + k * 0.17, 1.9, 0.06, 0.155, { color: k % 2 ? WOOD.base : '#c08d5a', along: true });
  for (const [y, z] of [[0.68, -0.33], [0.87, -0.37]] as const) t.wood.box(0, y, z, 1.9, 0.13, 0.05, { color: '#c08d5a', top: WOOD.hi, along: true });
  for (const s of [-0.9, 0.9]) {
    t.wood.box(s, 0.21, 0.14, 0.1, 0.46, 0.1, { color: WOOD.dark, ao: 0.7 });
    t.wood.box(s, 0.5, -0.34, 0.1, 1.04, 0.09, { color: WOOD.dark, ao: 0.7 });
    t.wood.box(s, 0.66, -0.08, 0.09, 0.06, 0.56, { color: WOOD.base });
    for (const [z, q] of [[-0.09, 0.07], [0, 0.085], [0.09, 0.065]] as const) t.puff.ball(s, 0.74, z + 0.1, 0.06, q, q, '#ffffff', '#d8d8f0', 8, 6);
    for (const x of [-0.1, 0, 0.1]) t.puff.ball(s + x * 0.9, 1.06, -0.35, 0.09, 0.07 + (x ? 0 : 0.03), 0.06, '#ffffff', '#d8d8f0', 8, 6);
  }
}

// ═══ 小吃攤（正面朝 +z）：白木檯子、條紋布棚、雲朵波浪邊 ═══
export type StallKind = 'candy' | 'fizz' | 'bun';
const AWN: Record<StallKind, { hi: string; base: string; dark: string }> = { candy: { hi: '#ffd2e2', base: '#f59ab8', dark: '#c4607f' }, fizz: SKYB, bun: HONEY };
export const STALL_W = 2.7;
export function stall(t: Parts, kind: StallKind, lampsAt: Lamp[]): void {
  const awn = AWN[kind];
  const W = STALL_W;
  const p = t.puff;
  // 檯子
  t.wood.box(0, 0.44, 0.42, W, 0.88, 0.5, { color: '#ddcbac', ao: 0.72 });
  for (let x = -W / 2 + 0.14; x < W / 2; x += 0.27) t.plain.box(x, 0.44, 0.675, 0.22, 0.82, 0.02, { color: '#efe2ca', ao: 0.85 });
  t.wood.box(0, 0.92, 0.42, W + 0.16, 0.08, 0.66, { color: '#f4ebdb', top: '#fffaf0', along: true });
  t.wood.box(0, 0.03, 0.42, W + 0.06, 0.08, 0.56, { color: WOOD.dark });
  t.label(kind, 0, 0.56, 0.695, 1.72);
  // 後面的架子
  t.wood.box(0, 1.1, -0.72, W - 0.1, 2.1, 0.07, { color: '#e8dac2', ao: 0.75 });
  for (let x = -W / 2 + 0.3; x < W / 2; x += 0.36) t.plain.box(x, 1.1, -0.68, 0.03, 2, 0.02, { color: '#d2c0a0' });
  t.wood.box(0, 1.42, -0.56, W - 0.3, 0.05, 0.3, { color: WOOD.base, top: WOOD.hi, along: true });
  for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.62], [1, 0.62]] as const) t.wood.box((x * (W - 0.12)) / 2, 1.18, z, 0.09, 2.36, 0.09, { color: WOOD.dark, ao: 0.75 });
  // 條紋布棚：中間高、前後垂
  const N = 11;
  const half = W / 2 + 0.22;
  const strip = (z0: number, y0: number, z1: number, y1: number, up: number) => {
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [-half + (i / N) * half * 2, -half + ((i + 1) / N) * half * 2];
      const c = i % 2 ? '#fffaf2' : awn.base;
      t.plain.quad([[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], UV4, [c], [0.97, 0.97, 1, 1], [0, 0.8, up]);
      t.plain.quad([[b, y0 - 0.02, z0], [a, y0 - 0.02, z0], [a, y1 - 0.02, z1], [b, y1 - 0.02, z1]], UV4, [c], [0.7], [0, 0.2, up]);
    }
  };
  strip(1.12, 2.22, -0.1, 2.72, 0.6);
  t.in(0, 0, 0, Math.PI, () => strip(1.02, 2.3, 0.1, 2.72, 0.6));
  for (const s of [-1, 1]) t.plain.quad(s > 0 ? [[half, 2.2, 1.12], [half, 2.28, -1.02], [half, 2.72, -0.1], [half, 2.72, -0.1]] : [[-half, 2.28, -1.02], [-half, 2.2, 1.12], [-half, 2.72, -0.1], [-half, 2.72, -0.1]], UV4, [awn.dark], [1]);
  t.wood.box(0, 2.74, -0.1, half * 2 + 0.06, 0.07, 0.1, { color: awn.dark, along: true });
  // 雲朵形的下襬
  for (let i = 0; i < 10; i += 1) p.ball(-half + 0.16 + (i / 9) * (half * 2 - 0.32), 2.17, 1.1, 0.21, 0.15, 0.11, '#ffffff', '#cfd1ee', 10, 7);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) p.ball(s * half, 2.2 + Math.sin((i / 5) * Math.PI) * 0.12, 0.9 - i * 0.36, 0.1, 0.13, 0.2, '#ffffff', '#cfd1ee', 8, 6);
  // 棚頂的雲朵牌子
  for (const [x, y, q] of [[-0.42, 2.94, 0.2], [0, 3.04, 0.28], [0.42, 2.94, 0.2], [-0.7, 2.86, 0.13], [0.7, 2.86, 0.13]] as const) p.ball(x, y, -0.06, q, q * 0.8, q * 0.6, '#ffffff', '#d4d6f0', 12, 8);
  // 小紙燈籠
  for (const s of [-1, 1]) t.lantern(s * (half - 0.22), 2.06, 0.94, 0.95, s > 0 ? lampsAt : undefined, 1.15);

  // 賣的東西
  const y0 = 0.96;
  if (kind === 'candy') {
    const pastel = ['#ffd2e2', '#e6f0ff', '#fff4d8', '#e6dcff'];
    for (const [i, x] of [-1.12, -0.88, -0.64, 0.66, 0.9, 1.14].entries()) {
      t.plain.box(x, y0 + 0.14, 0.52, 0.03, 0.3, 0.03, { color: '#e4cda8' });
      const c = pastel[i % 4]!;
      p.ball(x, y0 + 0.38, 0.52, 0.13, 0.12, 0.12, '#ffffff', c, 10, 7);
      p.ball(x - 0.07, y0 + 0.32, 0.55, 0.09, 0.08, 0.09, c, c, 8, 6); p.ball(x + 0.07, y0 + 0.32, 0.5, 0.09, 0.08, 0.09, c, c, 8, 6);
    }
    // 捲雲糖的機器
    t.plain.cyl(0, y0, 0.36, 0.36, 0.42, 0.14, 18, '#c8c4dc', 0.8, '#e6e2f0');
    t.plain.cyl(0, y0 + 0.14, 0.36, 0.09, 0.05, 0.1, 10, '#a49cc4', 1, '#c8c0e0');
    p.ball(0.05, y0 + 0.24, 0.4, 0.2, 0.13, 0.2, '#ffffff', '#ffe0ec', 12, 8);
    for (let i = 0; i < 7; i += 1) p.ball(-0.98 + i * 0.33, 1.6, -0.56, 0.13, 0.13, 0.12, '#ffffff', pastel[i % 4], 10, 7);
  } else if (kind === 'fizz') {
    for (const [i, x] of [-1.12, -0.9, -0.68, 0.3, 0.55, 0.8, 1.05].entries()) {
      t.plain.cyl(x, y0, 0.52, 0.07, 0.09, 0.27, 10, i % 2 ? '#9fd4f2' : '#c0b0f4', 0.8, '#e8f6ff');
      p.ball(x, y0 + 0.29, 0.52, 0.09, 0.05, 0.09, '#ffffff', '#e4f2ff', 8, 6);
      t.plain.box(x, y0 + 0.14, 0.605, 0.075, 0.03, 0.03, { color: '#ffd84a' }); t.plain.box(x, y0 + 0.14, 0.605, 0.03, 0.075, 0.03, { color: '#ffd84a' });
      t.plain.box(x + 0.04, y0 + 0.36, 0.5, 0.02, 0.2, 0.02, { color: CORAL.base });
    }
    // 裝星星的玻璃罐
    t.plain.cyl(-0.16, y0, 0.32, 0.2, 0.2, 0.34, 14, '#bfe3f6', 0.85, '#dff2fc');
    t.plain.cyl(-0.16, y0 + 0.34, 0.32, 0.21, 0.21, 0.05, 14, WOOD.base, 1, WOOD.hi);
    for (let i = 0; i < 7; i += 1) { const a = i * 1.9; t.plain.box(-0.16 + Math.sin(a) * 0.2, y0 + 0.07 + (i % 4) * 0.07, 0.32 + Math.cos(a) * 0.2, 0.05, 0.05, 0.05, { color: '#ffe27a' }); }
    for (let i = 0; i < 9; i += 1) { t.plain.cyl(-1.04 + i * 0.26, 1.45, -0.56, 0.07, 0.06, 0.24, 8, ['#bfe3f6', '#d8ccf6', '#ffd2e2'][i % 3]!, 0.85, '#ffffff'); t.plain.cyl(-1.04 + i * 0.26, 1.69, -0.56, 0.03, 0.03, 0.07, 6, WOOD.base, 1, WOOD.hi); }
  } else {
    for (const [i, x] of [-1.08, -0.78, 0.5, 0.8, 1.1].entries()) {
      t.plain.cyl(x, y0, 0.5, 0.15, 0.17, 0.03, 12, '#fff8ec', 0.9, '#fffdf6');
      p.ball(x, y0 + 0.08, 0.5, 0.14, 0.1, 0.13, '#e8a856', '#b87830', 10, 7);
      p.ball(x - 0.02, y0 + 0.145, 0.52, 0.09, 0.05, 0.08, '#ffe39a', '#f2bf4f', 8, 6);
      if (i % 2) p.ball(x + 0.1, y0 + 0.07, 0.6, 0.1, 0.08, 0.1, '#e8a856', '#b87830', 10, 6);
    }
    // 蜂蜜罐
    t.plain.cyl(-0.24, y0, 0.36, 0.17, 0.19, 0.26, 12, '#f2bf4f', 0.8, '#ffe39a'); t.plain.cyl(-0.24, y0 + 0.26, 0.36, 0.2, 0.2, 0.05, 12, '#fff4dc', 1, '#fffaf0');
    t.rod([-0.2, y0 + 0.22, 0.36], [-0.06, y0 + 0.56, 0.4], 0.018, WOOD.base); t.wood.cyl(0.14, y0, 0.36, 0.17, 0.19, 0.12, 12, WOOD.base, 0.8, '#7a4c2e');
    for (let i = 0; i < 8; i += 1) p.ball(-1 + i * 0.29, 1.51, -0.56, 0.13, 0.085, 0.11, '#e8b060', '#b87830', 10, 6);
  }
}

// ═══ 熱氣球站：圓頂小木屋、售票窗口、郵筒、包裹（正面朝 +z）═══
export function booth(t: Parts, lampsAt: Lamp[]): void {
  const [W, D, H] = [2.7, 2.1, 2.25];
  t.wood.box(0, 0.06, 0, W + 0.3, 0.16, D + 0.3, { color: WOOD.dark, top: WOOD.base });
  t.plain.box(0, H / 2 + 0.1, 0, W, H, D, { color: '#c6def0', ao: 0.72 });
  for (let y = 0.34; y < H; y += 0.26) for (const s of [-1, 1]) { t.plain.box(0, y, s * (D / 2 + 0.005), W + 0.02, 0.035, 0.02, { color: '#a9c8e2' }); t.plain.box(s * (W / 2 + 0.005), y, 0, 0.02, 0.035, D, { color: '#a9c8e2' }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) t.wood.box((x * W) / 2, H / 2 + 0.1, (z * D) / 2, 0.14, H + 0.02, 0.14, { color: '#f2f6fa', ao: 0.8 });
  // 窗口
  t.wood.box(-0.2, 1.38, D / 2 + 0.03, 1.5, 1.06, 0.08, { color: WOOD.base });
  t.glow.box(-0.2, 1.38, D / 2 + 0.05, 1.3, 0.88, 0.08, { color: '#5a5f90' });
  t.wood.box(-0.2, 0.86, D / 2 + 0.2, 1.7, 0.08, 0.42, { color: WOOD.base, top: WOOD.hi, along: true });
  for (const x of [-0.9, 0.5]) t.rod([x, 0.5, D / 2 + 0.02], [x, 0.84, D / 2 + 0.34], 0.03, WOOD.dark);
  for (const [x, c] of [[-0.66, '#fffaf0'], [-0.5, CORAL.base], [0.24, '#dbe8f4']] as const) t.plain.box(x, 0.92, D / 2 + 0.22, 0.13, 0.05, 0.2, { color: c });
  for (const s of [-1, 1]) { t.glow.box(s * (W / 2 + 0.02), 1.45, 0, 0.05, 0.62, 0.62, { color: '#5a5f90' }); t.wood.box(s * (W / 2 + 0.03), 1.45, 0, 0.05, 0.07, 0.76, { color: '#f2f6fa' }); t.wood.box(s * (W / 2 + 0.03), 1.45, 0, 0.05, 0.76, 0.07, { color: '#f2f6fa' }); }
  // 珊瑚色圓頂：一瓣一瓣
  const R = 1.92;
  const y = H + 0.1;
  t.roof.cyl(0, y - 0.04, 0, R, R, 0.1, 20, CORAL.dark, 1, CORAL.dark);
  let k0 = 0;
  for (const k1 of [0.28, 0.56, 0.8, 0.95]) {
    const w = (k: number) => Math.sqrt(1 - k * k) * (R - 0.05);
    t.roof.cyl(0, y + 0.06 + k0 * 1.35, 0, w(k0), w(k1), (k1 - k0) * 1.35, 20, k0 ? (k0 > 0.6 ? CORAL.hi : '#f7a892') : CORAL.base, 0.95, k1 > 0.9 ? CORAL.hi : undefined);
    k0 = k1;
  }
  t.plain.cyl(0, y + 1.3, 0, 0.07, 0.05, 0.3, 8, HONEY.base); t.puff.ball(0, y + 1.68, 0, 0.13, 0.13, 0.13, HONEY.hi, HONEY.dark, 10, 8);
  // 招牌掛在屋簷外面，才不會被圓頂遮住
  t.plain.box(0, 2.34, D / 2 + 1, 2.16, 0.56, 0.06, { color: WOOD.dark });
  t.label('station', 0, 2.34, D / 2 + 1.035, 2.06);
  for (const s of [-1, 1]) t.wood.box(s * 0.9, 2.24, D / 2 + 0.5, 0.07, 0.07, 1, { color: WOOD.dark });
  t.lantern(1.42, 2.24, D / 2 + 0.62, 1.1, lampsAt, 1.3);
  // 郵筒：天空藍
  t.in(1.9, 0, 0.8, 0, () => {
    t.wood.cyl(0, 0, 0, 0.07, 0.07, 0.5, 8, WOOD.dark);
    t.plain.cyl(0, 0.46, 0, 0.27, 0.27, 0.66, 14, SKYB.base, 0.85); t.plain.cyl(0, 1.12, 0, 0.27, 0.12, 0.16, 14, SKYB.dark, 1, SKYB.dark);
    t.plain.box(0, 0.96, 0.25, 0.3, 0.05, 0.05, { color: '#2a3048' });
    t.plain.box(0, 0.74, 0.262, 0.26, 0.18, 0.03, { color: '#ffffff' }); t.plain.box(0, 0.8, 0.275, 0.26, 0.04, 0.02, { color: CORAL.base });
  });
  // 一疊包裹
  for (const [x, yy, z, w, c] of [[-1.85, 0.25, 0.7, 0.5, '#d9ad78'], [-1.8, 0.67, 0.68, 0.36, '#e3c08a'], [-1.95, 0.2, 0.1, 0.4, '#c99a64'], [-1.4, 0.17, 1.42, 0.34, '#e3c08a']] as const) {
    t.plain.box(x, yy, z, w, w * 0.85, w * 0.9, { color: c, ao: 0.8, top: '#f0d4a4' });
    t.plain.box(x, yy, z, w + 0.01, w * 0.86, 0.05, { color: CORAL.base }); t.plain.box(x, yy, z, 0.05, w * 0.86, w * 0.91, { color: CORAL.base });
  }
}

// 碼頭：木棧道往雲裡伸出去（往 -z），盡頭兩根繫纜樁
export const DOCK = { x: 6, z: -10.6, ry: -0.532, len: 6.4, half: 1.25 };
export function dock(t: Parts, lampsAt: Lamp[], r: Rand): void {
  const { len: L, half: W } = DOCK;
  t.at(DOCK.x, 0, DOCK.z, DOCK.ry);
  const n = Math.round((L + 1) / 0.28);
  for (let i = 0; i < n; i += 1) t.wood.box((r() - 0.5) * 0.05, 0.03, 1 - (i + 0.5) * 0.28, W * 2, 0.08, 0.255, { color: pick([WOOD.base, '#c08d5a', '#ab794a', '#c99963'], r()), ao: 0.8, along: true });
  for (const s of [-1, 1]) {
    t.wood.box(s * (W - 0.2), -0.12, 1 - (L + 1) / 2, 0.16, 0.2, L + 1, { color: WOOD.dark });
    for (const z of [-2.2, -4.6]) { t.wood.cyl(s * (W - 0.2), -1.5, z, 0.1, 0.1, 1.5, 7, WOOD.dark); t.rod([s * (W - 0.2), -0.2, z - 0.4], [s * 0.5, -4.6, 0.9], 0.09, WOOD.dark, t.wood, 6); }
    // 欄杆：木樁和繩子
    let last: V3 | null = null;
    for (const z of [0.4, -1.5, -3.4, -5.3]) {
      t.wood.cyl(s * (W + 0.02), -0.1, z, 0.075, 0.065, 1.05, 7, WOOD.base, 0.75, WOOD.hi);
      if (last) { t.rope(last, [s * (W + 0.02), 0.86, z], 0.09, 0.022, ROPE, 5); t.rope([last[0], 0.48, last[2]], [s * (W + 0.02), 0.48, z], 0.07, 0.016, ROPE, 5); }
      last = [s * (W + 0.02), 0.86, z];
    }
    // 繫纜樁
    t.wood.cyl(s * (W - 0.05), -0.4, -L + 0.25, 0.14, 0.12, 1.75, 8, WOOD.deep, 0.8, WOOD.base);
    t.plain.cyl(s * (W - 0.05), 0.72, -L + 0.25, 0.16, 0.16, 0.16, 8, '#cdb68a', 0.9, '#cdb68a');
    t.wood.box(s * (W - 0.05), 1.62, -L + 0.25, 0.06, 0.6, 0.06, { color: WOOD.dark });
    t.wood.box(s * (W + 0.06), 1.9, -L + 0.25, 0.34, 0.05, 0.05, { color: WOOD.dark });
    t.lantern(s * (W + 0.18), 1.88, -L + 0.25, 1, lampsAt, 1);
  }
}

// 指路牌：樹、塔、花
export function signpost(t: Parts): void {
  t.wood.cyl(0, -0.1, 0, 0.08, 0.06, 2.5, 8, WOOD.base, 0.7);
  t.puff.ball(0, 2.44, 0, 0.11, 0.11, 0.11, HONEY.hi, HONEY.dark, 10, 7);
  ([['tree', 2.12, 0.62], ['tower', 1.68, 0.1], ['flower', 1.24, -0.55]] as const).forEach(([k, y, a]) => t.in(0, y, 0, a, () => { t.plain.box(0.1, 0, 0.07, 1.14, 0.34, 0.05, { color: WOOD.dark }); t.label(k, 0.1, 0, 0.1, 1.06); t.in(0.1, 0, 0.04, Math.PI, () => t.label(k, 0, 0, 0.0, 1.06)); }));
}
// 燈柱
export function lampPost(t: Parts, lampsAt: Lamp[], side = 1): void {
  t.wood.cyl(0, -0.15, 0, 0.075, 0.055, 2.35, 8, WOOD.dark, 0.7);
  t.wood.box(side * 0.18, 2.16, 0, 0.56, 0.06, 0.06, { color: WOOD.dark });
  t.lantern(side * 0.4, 2.13, 0, 1.2, lampsAt, 1.25);
}

// ═══ 樹屋島 ═══
export const TRUNK = { x: -33.6, z: -32 };
export const DECK = { x0: -29, x1: -24.5, z0: -37.9, z1: -29.3 };
export const TABLES = [{ x: -26.4, z: -31.5 }, { x: -26.4, z: -36 }] as const;
export function oldTree(t: Parts, r: Rand, lampsAt: Lamp[]): void {
  const { x, z } = TRUNK;
  const y = TREE.y;
  const V = (dx: number, dy: number, dz: number) => new Vector3(x + dx, y + dy, z + dz);
  const bark = ['#a07a5a', '#8f6b4e', '#b08a68'];
  // 樹幹：好幾股扭在一起
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    limb(t.bark, V(c * 0.75, -0.4, s * 0.75), V(Math.cos(a + 0.4) * 0.5, 3.4, Math.sin(a + 0.4) * 0.5), 0.62, 0.46, bark[i % 3]!);
    limb(t.bark, V(Math.cos(a + 0.4) * 0.5, 3.2, Math.sin(a + 0.4) * 0.5), V(Math.cos(a + 0.8) * 0.38, 6.6, Math.sin(a + 0.8) * 0.38), 0.46, 0.34, bark[(i + 1) % 3]!);
  }
  limb(t.bark, V(0, -0.5, 0), V(0, 7, 0), 1.05, 0.6, bark[0]!);
  // 根：往四邊爬，幾條從島邊垂到雲裡
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const len = 2.2 + r() * 1.9;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    if (x + c * len > DECK.x0 - 0.2 && Math.abs(z + s * len + 33.6) < 5) continue;
    limb(t.bark, V(c * 0.7, 0.75, s * 0.7), V(c * len * 0.62, 0.12, s * len * 0.62), 0.36, 0.2, bark[i % 3]!);
    limb(t.bark, V(c * len * 0.6, 0.14, s * len * 0.6), V(c * len, -0.3, s * len), 0.2, 0.09, bark[i % 3]!);
  }
  for (let i = 0; i < 16; i += 1) {
    const a = 1.7 + (i / 16) * 5.2 + r() * 0.2;
    const q = rimAt(TREE, a, 0.99);
    let p = new Vector3(q.x, y - 0.7 - r(), q.z);
    let w = 0.12 + r() * 0.12;
    for (let k = 0; k < 5; k += 1) { const n = p.clone().add(new Vector3((r() - 0.62) * 0.9 * Math.cos(a), -1.2 - r() * 1.3, (r() - 0.62) * 0.9 * Math.sin(a))); limb(t.bark, p, n, w, w * 0.72, bark[k % 3]!); p = n; w *= 0.72; }
  }
  // 枝
  const boughs: [number, number, number, number][] = [[4.6, 7.2, 1.4, 0.34], [-4.2, 7.8, 1, 0.32], [1.2, 8.4, -4.4, 0.32], [-0.6, 8.2, 4.5, 0.32], [3, 10, -2, 0.26], [-2.6, 10.4, -2.4, 0.24], [0.6, 11.6, 1.2, 0.26]];
  for (const [dx, dy, dz, w] of boughs) { limb(t.bark, V(dx * 0.06, 4.9, dz * 0.06), V(dx * 0.55, dy * 0.82, dz * 0.55), w, w * 0.7, bark[1]!); limb(t.bark, V(dx * 0.53, dy * 0.81, dz * 0.53), V(dx, dy + 0.4, dz), w * 0.7, w * 0.35, bark[0]!); }
  // 樹冠：一團一團，外圈亮
  const tones = ['#ffffff', '#ecfadf', '#d9f0cb', '#c6e6b8'];
  for (const [dx, dy, dz, w] of [[5.2, 8.6, 1.6, 2.6], [-4.9, 8.8, 1.2, 2.6], [1.4, 9.2, -5, 2.6], [-0.6, 9, 5.2, 2.6], [4, 10.6, -2.6, 2.4], [-3.6, 11, -3, 2.4], [3, 11.2, 3.4, 2.3], [-3.2, 11, 3.6, 2.3], [0.4, 12.9, 0.4, 2.9], [0, 10.2, 0, 2.8], [6.4, 7.3, -1.6, 1.6], [-6.2, 7.6, -1.6, 1.7]] as const)
    blob(t.leaf, { x: x + dx, y: y + dy, z: z + dz, rx: w, ry: w * 0.74, n: Math.round(w * 44), size: 1.15, tones }, r, 0.62);
  // 開在外圈的粉紅色花
  for (let i = 0; i < 30; i += 1) { const a = r() * 6.28; const u = r(); const q = 2.6 + 4 * Math.sin(u * 2.6 + 0.3); blob(t.petal, { x: x + Math.cos(a) * q, y: y + 7.5 + u * 5.6, z: z + Math.sin(a) * q, rx: 0.85, ry: 0.6, n: 13, size: 0.75, tones: ['#ffffff', '#ffeaf2'] }, r); }
  // 樹屋：搭在往路那邊伸的枝上
  t.at(x + 2.5, y + 5.5, z + 0.5, Math.PI / 2);
  treehouse(t, lampsAt);
  // 繩梯
  t.at(x + 1.55, y, z + 2, Math.PI / 2);
  for (const s of [-0.22, 0.22]) t.plain.box(s, 2.75, 0, 0.035, 5.5, 0.035, { color: ROPE });
  for (let k = 0.3; k < 5.4; k += 0.36) t.wood.box(0, k, 0, 0.54, 0.05, 0.08, { color: WOOD.base, along: true });
}
function treehouse(t: Parts, lampsAt: Lamp[]): void {
  t.wood.box(0, 0, 0, 4.6, 0.14, 3.6, { color: WOOD.dark, top: WOOD.base, along: true });
  for (let x = -2.1; x <= 2.2; x += 0.42) t.wood.box(x, 0.09, 0, 0.36, 0.05, 3.6, { color: pick([WOOD.base, '#c08d5a', '#a87547'], (x + 3) % 1) });
  for (const s of [-1, 1]) { t.rod([s * 1.9, -0.05, 1.2], [s * 0.5, -1.7, -1.5], 0.09, WOOD.dark, t.wood, 6); t.rod([s * 1.9, -0.05, -1.2], [s * 0.4, -1.4, -2], 0.09, WOOD.dark, t.wood, 6); }
  t.wood.box(-0.2, 1.16, -0.35, 2.9, 2.1, 2.3, { color: '#dcb27c', ao: 0.78 });
  for (let y = 0.4; y < 2.2; y += 0.27) t.plain.box(-0.2, y, 0.805, 2.92, 0.035, 0.02, { color: '#c4955f' });
  for (const s of [-1, 1]) t.wood.box(-0.2 + s * 1.45, 1.16, 0.8, 0.13, 2.14, 0.1, { color: WOOD.dark });
  // 圓窗、門
  t.in(-0.95, 1.3, 0.82, 0, () => { t.wood.cyl(0, 0, 0, 0.46, 0.46, 0.06, 16, WOOD.deep, 1, WOOD.deep); t.glow.cyl(0, 0.05, 0, 0.36, 0.36, 0.03, 16, '#5a5f90', 1, '#5a5f90'); t.wood.box(0, 0.09, 0, 0.74, 0.03, 0.05, { color: WOOD.deep }); t.wood.box(0, 0.09, 0, 0.05, 0.03, 0.74, { color: WOOD.deep }); }, Math.PI / 2);
  t.wood.box(0.55, 0.9, 0.82, 0.86, 1.62, 0.06, { color: WOOD.deep });
  t.wood.box(0.55, 0.88, 0.85, 0.72, 1.52, 0.05, { color: '#8a5a3a' });
  t.glow.box(0.55, 1.32, 0.88, 0.3, 0.3, 0.02, { color: '#5a5f90' });
  t.plain.box(0.8, 0.85, 0.89, 0.06, 0.06, 0.04, { color: HONEY.base });
  // 藍綠色的屋頂
  gable(t, -0.2, 2.18, -0.35, 1.85, 1.6, 1.62);
  t.stone.box(0.7, 3.3, -0.6, 0.4, 1.1, 0.4, { color: STONE.mid, top: STONE.light });
  // 門廊的欄杆
  const posts: V3[] = [[-2.2, 0, 1.7], [-1.1, 0, 1.7], [0, 0, 1.7], [1.1, 0, 1.7], [2.2, 0, 1.7], [2.2, 0, 0.5], [2.2, 0, -0.7], [2.2, 0, -1.7]];
  posts.forEach((p, i) => { t.wood.box(p[0], 0.5, p[2], 0.08, 0.9, 0.08, { color: WOOD.dark }); if (i) { const q = posts[i - 1]!; t.rod([q[0], 0.92, q[2]], [p[0], 0.92, p[2]], 0.035, WOOD.base, t.wood); t.rod([q[0], 0.5, q[2]], [p[0], 0.5, p[2]], 0.025, WOOD.base, t.wood); } });
  t.lantern(-0.2, 2.06, 1.3, 1.2, lampsAt, 1.3);
  t.rod([-0.2, 2.06, 0.8], [-0.2, 2.1, 1.34], 0.025, WOOD.dark);
}
// 山形屋頂：屋脊沿著 x；half 半寬（z）、long 半長（x）、h 高
function gable(t: Parts, x: number, y: number, z: number, half: number, long: number, h: number): void {
  for (const s of [-1, 1]) {
    const p: [V3, V3, V3, V3] = s > 0 ? [[x - long - 0.25, y - 0.12, z + half], [x + long + 0.25, y - 0.12, z + half], [x + long + 0.25, y + h, z], [x - long - 0.25, y + h, z]] : [[x + long + 0.25, y - 0.12, z - half], [x - long - 0.25, y - 0.12, z - half], [x - long - 0.25, y + h, z], [x + long + 0.25, y + h, z]];
    const uv: [number, number][] = [[0, 0], [long * 1.8, 0], [long * 1.8, 2], [0, 2]];
    t.roof.quad(p, uv, [s > 0 ? ROOF.base : ROOF.dark, s > 0 ? ROOF.base : ROOF.dark, ROOF.hi, ROOF.hi], [1]);
    t.roof.quad([p[1], p[0], p[3], p[2]], uv, [ROOF.dark], [0.6]);
    t.wood.quad(s > 0 ? [[x + long, y, z + half * 0.86], [x + long, y, z - half * 0.86], [x + long, y + h * 0.88, z], [x + long, y + h * 0.88, z]] : [[x - long, y, z - half * 0.86], [x - long, y, z + half * 0.86], [x - long, y + h * 0.88, z], [x - long, y + h * 0.88, z]], UV4, ['#c99c68'], [0.9]);
    t.rod([x - long - 0.27, y - 0.12, z + s * half], [x + long + 0.27, y - 0.12, z + s * half], 0.05, ROOF.dark);
  }
  t.rod([x - long - 0.3, y + h + 0.02, z], [x + long + 0.3, y + h + 0.02, z], 0.08, ROOF.dark, t.plain, 6);
}
// 樹屋平台：木板、兩張小桌、板凳、書架、燈串、盆栽
export function treeDeck(t: Parts, r: Rand, lampsAt: Lamp[], solid: Spot[]): void {
  const y = TREE.y;
  const { x0, x1, z0, z1 } = DECK;
  t.at(0, y, 0);
  let k = 0;
  for (let z = z0; z < z1 - 0.1; z += 0.3) { t.wood.box((x0 + x1) / 2, 0.0, z + 0.15, x1 - x0, 0.1, 0.28, { color: [WOOD.base, '#c08d5a', '#ab794a'][k % 3]!, along: true, ao: 0.8 }); k += 1; }
  for (const x of [x0, x1]) t.wood.box(x, 0, (z0 + z1) / 2, 0.12, 0.13, z1 - z0 + 0.1, { color: WOOD.dark });
  for (const z of [z0, z1]) t.wood.box((x0 + x1) / 2, 0, z, x1 - x0 + 0.1, 0.13, 0.12, { color: WOOD.dark });
  const cushions = [CORAL.base, SKYB.base, HONEY.base, CORAL.base];
  TABLES.forEach((q, i) => {
    t.label(`rug${i}`, q.x, 0.06, q.z, 2.9, true);
    t.wood.cyl(q.x, 0.05, q.z, 0.22, 0.07, 0.08, 10, WOOD.dark); t.wood.cyl(q.x, 0.1, q.z, 0.06, 0.06, 0.56, 8, WOOD.deep);
    t.wood.cyl(q.x, 0.64, q.z, 0.5, 0.52, 0.06, 18, WOOD.base, 0.9, '#dcaa74');
    // 茶、攤開的筆記本、小盆花
    t.plain.cyl(q.x + 0.2, 0.7, q.z - 0.2, 0.05, 0.06, 0.09, 10, '#f2f2f6', 1, '#c9a27a'); t.plain.cyl(q.x - 0.15, 0.7, q.z + 0.26, 0.05, 0.06, 0.09, 10, '#f2f2f6', 1, '#c9a27a');
    t.in(q.x - 0.06, 0.715, q.z - 0.1, i ? 0.4 : -0.3, () => { t.plain.box(-0.12, 0, 0, 0.23, 0.02, 0.3, { color: '#fbf6ea' }); t.plain.box(0.12, 0, 0, 0.23, 0.02, 0.3, { color: '#f4eee0' }); for (let l = 0; l < 4; l += 1) t.plain.box(-0.12, 0.012, -0.1 + l * 0.06, 0.16, 0.004, 0.012, { color: '#8a94b8' }); });
    solid.push({ x: q.x, z: q.z, r: 0.8 });
    for (const s of [-1, 1]) {
      const z = q.z + s * 0.98;
      for (const [a, b] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]] as const) t.wood.box(q.x + a, 0.2, z + b, 0.06, 0.34, 0.06, { color: WOOD.deep });
      t.wood.box(q.x, 0.38, z, 0.46, 0.05, 0.42, { color: WOOD.base }); t.plain.box(q.x, 0.43, z, 0.42, 0.06, 0.38, { color: cushions[i * 2 + (s > 0 ? 1 : 0)]! });
      solid.push({ x: q.x, z, r: 0.45 });
    }
  });
  // 書架：背靠大樹那邊
  const cols = [CORAL.base, SKYB.dark, HONEY.base, ROOF.base, '#b09ae8', '#f2ead8', CORAL.dark, SKYB.base];
  t.at(x0 + 0.32, y + 0.05, -33.75, Math.PI / 2);
  t.wood.box(0, 0.62, -0.14, 1.7, 1.24, 0.05, { color: WOOD.deep });
  for (const s of [-1, 1]) t.wood.box(s * 0.85, 0.62, 0.02, 0.07, 1.28, 0.36, { color: WOOD.base, ao: 0.8 });
  for (const yy of [0.06, 0.62, 1.24]) t.wood.box(0, yy, 0.02, 1.76, 0.06, 0.38, { color: WOOD.base, top: WOOD.hi, along: true });
  for (let row = 0; row < 2; row += 1) for (let i = 0; i < 13; i += 1) { if ((i + row * 3) % 7 === 5) continue; const h = 0.3 + ((i * 5 + row * 2) % 4) * 0.035; t.plain.box(-0.74 + i * 0.12, 0.09 + row * 0.56 + h / 2, 0.02, 0.095, h, 0.24, { color: cols[(i * 3 + row * 5) % 8]! }); }
  t.plain.cyl(0.7, 1.27, 0, 0.08, 0.1, 0.15, 10, '#c46f52', 0.9, '#7a5238');
  { const v = t.world(0.7, 1.5, 0); blob(t.leaf, { x: v.x, y: v.y, z: v.z, rx: 0.13, ry: 0.12, n: 10, size: 0.2, tones: ['#ffffff'] }, r); }
 
  solid.push({ x: x0 + 0.32, z: -33.75, r: 0.9 });
  // 平台角落的盆栽、兩桌中間的紙燈
  for (const [x, z] of [[x0 + 0.3, z0 + 0.35], [x0 + 0.3, z1 - 0.35], [x1 - 0.2, z0 - 0.1]] as const) { t.at(x, y + 0.05, z); t.plain.cyl(0, 0, 0, 0.2, 0.27, 0.42, 12, '#d47c5e', 0.8, '#7a5238'); bush(t, r, x, y + 0.36, z, 0.6, '#ffd0e0'); }
  t.at(x0 + 1.5, y + 0.05, -33.75);
  t.lamp.box(0, 0.24, 0, 0.26, 0.4, 0.26, { color: '#ffffff' });
  for (const [a, b] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]] as const) t.wood.box(a, 0.24, b, 0.03, 0.46, 0.03, { color: WOOD.dark });
  for (const yy of [0.02, 0.46]) t.wood.box(0, yy, 0, 0.34, 0.04, 0.34, { color: WOOD.deep });
  lampsAt.push({ x: x0 + 1.5, y: y + 0.6, z: -33.75, r: 1 });
  // 燈串：樹幹到平台的燈柱
  const [px0, pz] = [x1 + 0.05, -34.5];
  t.at(px0, y, pz);
  t.wood.cyl(0, -0.1, 0, 0.07, 0.055, 3.3, 8, WOOD.dark, 0.7, WOOD.base);
  solid.push({ x: px0, z: pz, r: 0.35 });
  t.at(0, 0, 0);
  for (const [ax, ay, az] of [[TRUNK.x + 0.5, y + 4.4, TRUNK.z + 0.9], [TRUNK.x + 0.5, y + 4.4, TRUNK.z - 0.9], [SWING.x + 0.7, y + 2.5, SWING.z]] as const) {
    const pts = t.rope([px0, y + 3.1, pz], [ax, ay, az], 0.5, 0.014, '#6a5444', 14);
    pts.forEach((q, i) => { if (i % 2 === 1) { t.lamp.cyl(q[0], q[1] - 0.17, q[2], 0.04, 0.065, 0.12, 7, ['#ffe2a0', '#ffc6d8', '#c6e6ff', '#fff2c8'][((i - 1) / 2) % 4]!); } });
    const mid = pts[5]!;
    lampsAt.push({ x: mid[0], y: mid[1] - 0.3, z: mid[2], r: 0.95 });
  }
}
// 鞦韆的木架（座板另外畫，會晃）
export const SWING = { x: -29.6, z: -41.1, y: 2.35 };
export function swingFrame(t: Parts): void {
  t.at(SWING.x, topAt(TREE, SWING.x, SWING.z), SWING.z, 0.5);
  for (const s of [-1, 1]) for (const e of [-1, 1]) t.rod([s * 1, -0.2, e * 0.5], [s * 0.8, 2.5, 0], 0.06, WOOD.dark, t.wood, 6);
  t.rod([-1.05, 2.45, 0], [1.05, 2.45, 0], 0.07, WOOD.base, t.wood, 7);
}

// ═══ 瞭望島 ═══
export const TOWER = { x: -14, z: -67, ry: 1.05 };
export const MILL = { x: 2.7, z: -67, ry: -0.42, hub: 4.75 };
export function tower(t: Parts, lampsAt: Lamp[], r: Rand): void {
  const { x, z, ry } = TOWER;
  const y = LOOK.y;
  t.at(x, y, z, ry);
  const g = t.stone;
  g.cyl(0, -0.5, 0, 2.35, 2.2, 0.95, 24, STONE.base, 0.7, STONE.light);
  g.cyl(0, 0.4, 0, 2.05, 1.72, 6.9, 24, '#ffffff', 0.72);
  g.cyl(0, 6.3, 0, 1.74, 2.55, 0.9, 24, '#efe6d6', 0.7);
  g.cyl(0, 7.2, 0, 2.62, 2.62, 0.22, 24, STONE.light, 0.9, STONE.hi);
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; t.in(Math.sin(a) * 2, 6.55, Math.cos(a) * 2, a, () => g.box(0, 0, 0.1, 0.22, 0.7, 0.62, { color: '#d8ccb6', ao: 0.7 })); }
  // 觀景台欄杆
  const N = 16;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    const at = (q: number, yy: number): V3 => [Math.sin(q) * 2.45, yy, Math.cos(q) * 2.45];
    t.wood.cyl(Math.sin(a) * 2.45, 7.4, Math.cos(a) * 2.45, 0.05, 0.05, 0.82, 6, WOOD.dark);
    t.rod(at(a, 8.22), at(b, 8.22), 0.055, WOOD.base, t.wood); t.rod(at(a, 7.82), at(b, 7.82), 0.03, WOOD.base, t.wood);
  }
  // 燈室、尖頂
  g.cyl(0, 7.4, 0, 1.3, 1.26, 2.05, 16, '#fbf4e6', 0.85);
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; t.in(Math.sin(a) * 1.25, 8.6, Math.cos(a) * 1.25, a, () => { t.glow.box(0, 0, 0, 0.62, 0.9, 0.08, { color: '#5c628e' }); t.wood.box(0, 0, 0.05, 0.05, 0.92, 0.03, { color: '#f4ead8' }); t.wood.box(0, -0.5, 0.05, 0.76, 0.08, 0.12, { color: WOOD.base }); }); }
  t.roof.cyl(0, 9.32, 0, 2.02, 1.98, 0.12, 20, ROOF.dark, 1);
  t.roof.cyl(0, 9.42, 0, 1.98, 1.02, 1.42, 20, ROOF.base, 0.95);
  t.roof.cyl(0, 10.84, 0, 1.02, 0.06, 1.72, 20, ROOF.hi, 0.9);
  t.roof.cyl(0, 9.31, 0, 1.98, 1.98, 0.012, 20, ROOF.dark, 0.6);
  t.plain.cyl(0, 12.5, 0, 0.07, 0.05, 0.4, 8, HONEY.base); t.puff.ball(0, 13, 0, 0.16, 0.16, 0.16, HONEY.hi, HONEY.dark, 10, 8);
  t.wood.cyl(0, 13.1, 0, 0.035, 0.03, 1.5, 6, '#6b5a4a');
  // 門（拱形）、階梯、窗
  t.in(0, 0, 2.02, 0, () => {
    g.box(0, 1.2, -0.06, 1.5, 2.2, 0.3, { color: '#efe6d6', ao: 0.8 }); t.in(0, 2.25, 0.09, 0, () => { g.cyl(0, 0, 0, 0.75, 0.75, 0.02, 14, '#efe6d6', 1, '#efe6d6'); t.wood.cyl(0, 0.02, 0, 0.55, 0.55, 0.04, 14, WOOD.dark, 1, WOOD.dark); }, Math.PI / 2);
    t.wood.box(0, 1.25, 0.1, 1.1, 1.98, 0.08, { color: WOOD.base, ao: 0.8 }); for (const s of [-0.27, 0, 0.27]) t.wood.box(s, 1.25, 0.145, 0.04, 1.96, 0.02, { color: WOOD.dark });
    t.plain.box(0.38, 1.2, 0.17, 0.08, 0.08, 0.08, { color: HONEY.base });
    g.box(0, 0.12, 0.42, 1.8, 0.26, 0.8, { color: STONE.base, top: STONE.hi }); g.box(0, 0.02, 0.85, 2.1, 0.2, 0.6, { color: STONE.base, top: STONE.light });
    t.lantern(0.98, 2.35, 0.32, 1.1, lampsAt, 1.4); t.wood.box(0.98, 2.38, 0.16, 0.05, 0.05, 0.4, { color: WOOD.dark });
  });
  for (const [a, yy] of [[0, 3.9], [0.15, 5.5], [2.1, 2.6], [-1.5, 3.2], [2.2, 4.8], [-1.5, 5.3], [3.8, 3.6]] as const) { const w = 2.05 - (0.33 * yy) / 6.9; t.in(Math.sin(a) * w, yy, Math.cos(a) * w, a, () => { g.box(0, 0, 0, 0.68, 0.98, 0.14, { color: '#fffaf0' }); t.glow.box(0, 0.02, 0.04, 0.44, 0.74, 0.1, { color: '#5c628e' }); g.box(0, -0.52, 0.08, 0.78, 0.1, 0.24, { color: STONE.light }); }); }
  // 長春藤
  for (const [a0, h] of [[-0.9, 4.6], [2.7, 3.4], [1.1, 2.4]] as const) for (let k = 0; k < h * 5; k += 1) { const yy = k / 5; const a = a0 + Math.sin(k * 0.5) * 0.18 + (r() - 0.5) * 0.35; const w = 2.1 - (0.33 * yy) / 6.9 + 0.05; const v = t.world(Math.sin(a) * w, yy, Math.cos(a) * w); blob(t.leaf, { x: v.x, y: v.y, z: v.z, rx: 0.16, ry: 0.16, n: 4, size: 0.42, tones: ['#ffffff', '#dcf0cc'] }, r); }
  // 塔腳的木桶、箱子
  t.in(1.9, 0, 1.7, 0.4, () => { t.wood.cyl(0, 0, 0, 0.3, 0.34, 0.4, 12, WOOD.base, 0.75); t.wood.cyl(0, 0.4, 0, 0.34, 0.29, 0.4, 12, WOOD.base, 1, WOOD.hi); for (const q of [0.14, 0.62]) t.plain.cyl(0, q, 0, 0.35, 0.35, 0.05, 12, '#6b6274'); });
}
export function millBody(t: Parts, lampsAt: Lamp[]): void {
  t.at(MILL.x, LOOK.y, MILL.z, MILL.ry);
  t.stone.cyl(0, -0.4, 0, 1.9, 1.78, 0.85, 12, STONE.base, 0.75, STONE.light);
  t.plain.cyl(0, 0.42, 0, 1.66, 1.12, 4.1, 12, '#f3e9d6', 0.78);
  for (let y = 0.9; y < 4.5; y += 0.55) { const w = 1.66 - (0.54 * (y - 0.42)) / 4.1; t.wood.cyl(0, y, 0, w + 0.025, w + 0.02, 0.06, 12, '#d8c8aa'); }
  t.roof.cyl(0, 4.48, 0, 1.4, 1.36, 0.14, 14, CORAL.dark, 1);
  t.roof.cyl(0, 4.6, 0, 1.34, 1.06, 0.62, 14, CORAL.base, 0.95); t.roof.cyl(0, 5.22, 0, 1.06, 0.56, 0.5, 14, '#f7a892', 1); t.roof.cyl(0, 5.72, 0, 0.56, 0.05, 0.26, 14, CORAL.hi, 1, CORAL.hi);
  t.in(0, 0, 1.6, 0, () => { t.wood.box(0, 1.15, -0.02, 1, 1.72, 0.2, { color: WOOD.deep }); t.wood.box(0, 1.12, 0.07, 0.84, 1.6, 0.1, { color: WOOD.base }); t.plain.box(0.28, 1.1, 0.14, 0.07, 0.07, 0.05, { color: HONEY.base }); t.stone.box(0, 0.12, 0.35, 1.3, 0.24, 0.7, { color: STONE.base, top: STONE.hi }); });
  for (const [a, y] of [[0, 3], [1.9, 2.2], [-1.9, 2.6]] as const) { const w = 1.62 - (0.54 * (y - 0.42)) / 4.1; t.in(Math.sin(a) * w, y, Math.cos(a) * w, a, () => { t.wood.box(0, 0, 0, 0.62, 0.72, 0.14, { color: WOOD.base }); t.glow.box(0, 0, 0.04, 0.44, 0.54, 0.1, { color: '#5c628e' }); t.wood.box(0, 0, 0.1, 0.05, 0.56, 0.02, { color: WOOD.base }); }); }
  t.rod([0, MILL.hub, 0.6], [0, MILL.hub, 1.62], 0.13, WOOD.deep, t.wood, 8);
  t.lantern(-0.78, 2.3, 1.7, 1, lampsAt, 1.1); t.wood.box(-0.78, 2.33, 1.55, 0.05, 0.05, 0.36, { color: WOOD.dark });
}
// 四片帆（繞 z 軸轉）
export function millSails(wood: Geo, cloth: Geo): void {
  for (let k = 0; k < 4; k += 1) {
    for (const g of [wood, cloth]) g.at(0, 0, 0, 0, 0, (k * Math.PI) / 2);
    wood.box(1.75, 0, 0, 3.4, 0.09, 0.09, { color: WOOD.dark, along: true });
    for (let i = 0; i < 6; i += 1) wood.box(0.85 + i * 0.5, 0.34, 0.01, 0.045, 0.72, 0.045, { color: WOOD.base });
    wood.box(2.1, 0.7, 0, 2.6, 0.05, 0.05, { color: WOOD.base, along: true });
    const c = k % 2 ? '#fffaf0' : '#f6e6d8';
    cloth.quad([[0.8, 0.03, 0.02], [3.4, 0.03, 0.02], [3.4, 0.7, 0.02], [0.8, 0.7, 0.02]], UV4, [c], [1]);
    cloth.quad([[3.4, 0.03, -0.01], [0.8, 0.03, -0.01], [0.8, 0.7, -0.01], [3.4, 0.7, -0.01]], UV4, [c], [0.85]);
  }
  wood.at(0, 0, 0, 0, Math.PI / 2);
  wood.cyl(0, -0.1, 0, 0.2, 0.16, 0.3, 10, WOOD.deep, 1, HONEY.base);
}
// 黃銅望遠鏡（朝 -z）
export function scope(t: Parts): void {
  for (const a of [0.3, 2.4, 4.5]) t.rod([Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], [0, 1, 0], 0.035, WOOD.dark, t.wood);
  t.wood.cyl(0, 0.96, 0, 0.12, 0.1, 0.12, 10, WOOD.base, 1, WOOD.hi);
  t.in(0, 1.16, 0.32, 0, () => { t.plain.cyl(0, 0, 0, 0.075, 0.075, 0.34, 12, '#a87d36', 1, '#2e2a40'); t.plain.cyl(0, 0.32, 0, 0.1, 0.1, 0.42, 12, '#d9ad57', 1); t.plain.cyl(0, 0.72, 0, 0.125, 0.125, 0.1, 12, '#f2d58a', 1, '#3a4a70'); t.plain.cyl(0, 0.3, 0, 0.112, 0.112, 0.05, 12, '#7c5b2b', 1); }, -Math.PI / 2 + 0.12);
}
// 北緣的木樁和繩子
export function fence(t: Parts): void {
  let last: V3 | null = null;
  for (let k = 0; k <= 15; k += 1) {
    const a = -Math.PI * 0.94 + (k / 15) * Math.PI * 0.88;
    const q = rimAt(LOOK, a, 0.915);
    const y = topAt(LOOK, q.x, q.z);
    t.at(q.x, y, q.z, r01(k));
    t.wood.cyl(0, -0.25, 0, 0.09, 0.075, 0.98, 7, WOOD.base, 0.7, WOOD.hi);
    t.at(0, 0, 0);
    const p: V3 = [q.x, y + 0.6, q.z];
    if (last) { t.rope(last, p, 0.11, 0.024, ROPE, 6); t.rope([last[0], last[1] - 0.3, last[2]], [p[0], p[1] - 0.3, p[2]], 0.09, 0.018, ROPE, 6); }
    last = p;
  }
}
const r01 = (k: number) => (Math.sin(k * 12.9) * 43758.5) % 1;

// ═══ 花園島 ═══
export const POND = { x: 9.4, z: -42.6, rx: 1.9, rz: 1.35 };
export const FALL_A = 2.36;
export const CHIMES = { x: 6.6, z: -46.6, ry: -0.5 };
export function garden(t: Parts, r: Rand, lampsAt: Lamp[]): void {
  const top = (x: number, z: number) => topAt(GARDEN, x, z);
  // 風鈴架（風鈴另外畫，會擺）
  t.at(CHIMES.x, top(CHIMES.x, CHIMES.z), CHIMES.z, CHIMES.ry);
  for (const s of [-1, 1]) t.wood.box(s * 1.25, 1.2, 0, 0.16, 2.6, 0.16, { color: WOOD.dark, ao: 0.75 });
  t.wood.box(0, 2.5, 0, 3.2, 0.2, 0.24, { color: WOOD.base, top: WOOD.hi, along: true });
  { const v = t.world(0, 2.7, 0); for (let i = 0; i < 9; i += 1) { const w = t.world(-1.5 + i * 0.37, 2.66, 0); blob(t.leaf, { x: w.x, y: w.y, z: w.z, rx: 0.24, ry: 0.14, n: 6, size: 0.4, tones: ['#ffffff', '#e4f6d8'] }, r); } flowers(t, r, v.x, v.y, v.z, '#ffd0e0', 0.8); }
  // 花圃
  const bed = (x: number, z: number, w: number, d: number, ry: number, cols: string[]) => {
    const y = top(x, z);
    t.at(x, y, z, ry);
    t.wood.box(0, 0.08, 0, w + 0.14, 0.34, d + 0.14, { color: WOOD.base, top: '#7a5238' });
    for (let i = 0; i < w / 0.42; i += 1) for (let j = 0; j < d / 0.42; j += 1) { const v = t.world(-w / 2 + 0.22 + i * 0.42, 0.24, -d / 2 + 0.22 + j * 0.42); flowers(t, r, v.x, v.y, v.z, cols[(i + j) % cols.length]!, 0.95); }
  };
  bed(11.2, -48.9, 3.6, 1.5, 0.1, ['#f59ab8', '#fff3f6', '#f7c873']);
  bed(6.4, -43.6, 2.6, 1.2, 0.7, ['#b8a2f2', '#ffffff', '#f59ab8']);
  bed(14.8, -42.6, 2.8, 1.3, -0.4, ['#f7c873', '#ffffff', '#ffc6d8']);
  // 草編的蜂窩
  for (const [x, z] of [[17.6, -46.2], [18.4, -43.8]] as const) {
    t.at(x, top(x, z), z);
    t.wood.box(0, 0.24, 0, 0.9, 0.1, 0.9, { color: WOOD.base }); for (const s of [-0.34, 0.34]) t.wood.box(s, 0.08, 0, 0.1, 0.34, 0.8, { color: WOOD.dark });
    for (const [y, a, b] of [[0.29, 0.42, 0.45], [0.47, 0.45, 0.42], [0.65, 0.42, 0.33], [0.83, 0.33, 0.18]] as const) t.plain.cyl(0, y, 0, a, b, 0.19, 12, y % 0.36 < 0.2 ? HONEY.base : '#dca640', 0.85, '#f2d080');
    t.in(0, 0.42, 0.42, 0, () => t.plain.cyl(0, 0, 0, 0.08, 0.08, 0.05, 8, '#3a2a20', 1, '#3a2a20'), Math.PI / 2);
  }
  // 池塘邊的石頭
  for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2; if (Math.abs(a - FALL_A) < 0.36) continue; const [x, z] = [POND.x + Math.cos(a) * (POND.rx + 0.18), POND.z + Math.sin(a) * (POND.rz + 0.18)]; t.stone.at(x, top(x, z), z, r() * 3); t.stone.cyl(0, -0.15, 0, 0.32, 0.22, 0.32, 6, STONE.base, 0.8, STONE.hi); }
  // 養蜂人的小屋
  t.at(15.6, top(15.6, -49.3), -49.3, -0.45);
  cottage(t);
  for (const [x, z, s] of [[8.6, -47.2, 1], [16, -44.4, -1]] as const) { t.at(x, top(x, z), z); lampPost(t, lampsAt, s); }
  smallTree(t, r, 18.6, top(18.6, -48.6), -48.6, 3.4, true);
  smallTree(t, r, 5, top(5, -48.6), -48.6, 2.7);
}
// 小石屋：白牆、藍綠屋頂、圓窗、煙囪（正面朝 +z）
export function cottage(t: Parts): void {
  t.stone.box(0, 0.05, 0, 3.1, 0.3, 2.5, { color: STONE.base, top: STONE.light });
  t.plain.box(0, 1.05, 0, 2.7, 1.9, 2.1, { color: '#f8f1e4', ao: 0.78 });
  t.wood.box(0, 0.88, 1.06, 0.8, 1.44, 0.08, { color: WOOD.dark }); t.wood.box(0, 0.86, 1.09, 0.64, 1.34, 0.07, { color: WOOD.base });
  for (const s of [-1, 1]) t.in(s * 0.92, 1.25, 1.05, 0, () => { t.wood.cyl(0, 0, 0, 0.32, 0.32, 0.05, 14, WOOD.dark, 1, WOOD.dark); t.glow.cyl(0, 0.04, 0, 0.24, 0.24, 0.03, 14, '#6a7fb0', 1, '#6a7fb0'); }, Math.PI / 2);
  for (const s of [-1, 1]) t.glow.box(s * 1.36, 1.2, 0, 0.04, 0.5, 0.5, { color: '#6a7fb0' });
  gable(t, 0, 1.98, 0, 1.4, 1.42, 1.5);
  t.stone.box(0.85, 3, -0.5, 0.42, 1.3, 0.42, { color: STONE.mid, top: STONE.light });
}

// ═══ 會浮沉的小島（2D 的六座裝飾島）═══
export type Deco = 'arch' | 'cottage' | 'tree' | 'lamp' | 'rocks';
export const ISLETS: { isle: Isle; deco: Deco; fall?: number; face?: number }[] = [
  { isle: { x: -1.6, z: -34, rx: 3.1, rz: 2.6, y: -1.4, depth: 4.6, seed: 21 }, deco: 'arch', face: -0.5 },
  { isle: { x: -8.4, z: 33.5, rx: 5, rz: 4.2, y: -1.2, depth: 7, seed: 23 }, deco: 'cottage', fall: -2.4, face: 2.9 },
  { isle: { x: 13, z: 41, rx: 3.4, rz: 3, y: -3, depth: 5, seed: 25 }, deco: 'tree' },
  { isle: { x: -20.5, z: -101, rx: 3.9, rz: 3.4, y: 3.6, depth: 6.4, seed: 27 }, deco: 'lamp', face: 0.3 },
  { isle: { x: 6.6, z: -103, rx: 4.6, rz: 3.9, y: 2.6, depth: 7, seed: 29 }, deco: 'tree', fall: 2.1 },
  { isle: { x: -23, z: 8, rx: 2, rz: 1.7, y: -2.4, depth: 3.4, seed: 33 }, deco: 'rocks' },
];
export function islet(p: Parts, tops: Tops, k: number, r: Rand): void {
  const { isle: i, deco, face = 0 } = ISLETS[k]!;
  const h = (x: number, z: number) => { const u = rimOf(i, x, z); return i.y + 0.18 * (1 - u) - 0.5 * smooth(0.8, 1, u) ** 2; };
  tops.add(i, h, () => 0, 40, 10);
  underside(p.rock, i, r, 0.5);
  fringe(p, i, r, 9);
  for (let n = 0; n < i.rx * 9; n += 1) { const q = rimAt(i, r() * 6.283, Math.sqrt(r()) * 0.92); if (Math.hypot(q.x - i.x, q.z - i.z) < 1.4) continue; const y = h(q.x, q.z) - 0.03; if (n % 3) tuft(p.grass, r, q.x, y, q.z, 0.6, 0.3, '#d8ffb0', 2); else flowers(p, r, q.x, y, q.z, pick(PETALS, r())); }
  p.at(i.x, i.y + 0.08, i.z, face);
  if (deco === 'tree') {
    smallTree(p, r, i.x - 0.4, i.y, i.z - 0.4, 4.4, k === 4);
    smallTree(p, r, i.x + i.rx * 0.45, i.y, i.z + 0.6, 2.3, k !== 4);
  } else if (deco === 'cottage') {
    p.in(0.2, 0, 0, 0, () => cottage(p));
    bush(p, r, i.x + 2.6, i.y, i.z - 1, 1.1, '#ffd0e0'); smallTree(p, r, i.x - 2.9, i.y, i.z + 0.6, 3, false);
  } else if (deco === 'arch') {
    // 小石拱門，中間吊一顆風鈴
    for (const s of [-1, 1]) { p.stone.box(s * 1.05, 0.95, 0, 0.46, 2, 0.5, { color: STONE.light, ao: 0.75 }); p.stone.box(s * 1.05, 0.05, 0, 0.66, 0.24, 0.7, { color: STONE.base, top: STONE.hi }); }
    for (let n = 0; n < 9; n += 1) { const a = ((n + 0.5) / 9) * Math.PI; p.in(Math.cos(a) * 1.05, 1.9 + Math.sin(a) * 1.05, 0, 0, () => p.stone.box(0, 0, 0, 0.46, 0.4, 0.5, { color: n === 4 ? STONE.hi : STONE.light }), 0, a); }
    p.plain.box(0, 2.45, 0, 0.02, 0.6, 0.02, { color: '#7a6a5a' }); p.plain.cyl(0, 1.95, 0, 0.13, 0.08, 0.24, 8, '#bfe3f6'); p.plain.box(0, 1.72, 0, 0.1, 0.28, 0.02, { color: '#fff8ea' });
    bush(p, r, i.x + 1.9, i.y, i.z + 0.6, 0.9, '#fff6d8'); bush(p, r, i.x - 1.9, i.y, i.z + 0.3, 0.8, '#d7c8ff');
  } else if (deco === 'lamp') {
    // 小燈塔：白身、珊瑚色的條紋、藍綠頂
    p.stone.cyl(0, -0.2, 0, 1.15, 1.05, 0.5, 14, STONE.base, 0.8, STONE.light);
    const w = (y: number) => 0.92 - y * 0.075;
    [['#fbf5ea', 0.3, 1.1], [CORAL.base, 1.4, 0.6], ['#fbf5ea', 2, 1], [CORAL.base, 3, 0.6], ['#fbf5ea', 3.6, 0.8]].forEach(([c, y, q]) => p.plain.cyl(0, y as number, 0, w(y as number), w((y as number) + (q as number)), q as number, 14, c as string, 0.9));
    p.plain.cyl(0, 4.4, 0, 0.86, 0.86, 0.12, 14, ROOF.dark, 1, ROOF.base); p.lamp.cyl(0, 4.52, 0, 0.46, 0.46, 0.78, 10, '#ffffff', 1); p.roof.cyl(0, 5.3, 0, 0.72, 0.04, 0.86, 14, ROOF.base, 1);
    p.wood.box(0, 0.9, 0.9, 0.5, 1.1, 0.1, { color: WOOD.dark });
    bush(p, r, i.x + 2.3, i.y, i.z + 0.5, 1, '#ffe48a');
  } else { p.stone.cyl(-0.4, -0.1, 0, 0.6, 0.4, 0.7, 7, STONE.mid, 0.8, STONE.light); bush(p, r, i.x + 0.7, i.y, i.z + 0.3, 0.8, '#ffd0e0'); }
}

// ═══ 遠方的小島：一種造型畫一次，擺很多座。body 是頂點色，glow 是晚上亮的窗 ═══
export function farIsle(kind: number): { body: Geo; glow: Geo } {
  const [g, lit] = [new Geo(), new Geo()];
  const r = seeded(300 + kind * 17);
  const seed = kind * 3.1 + 1;
  const N = 22;
  const at = (n: number, j: number): V3 => { const a = (n / N) * Math.PI * 2; const v = j / 7; const e = edge(a * 1, seed) * (1 + noise(Math.cos(a) * 2 + seed, Math.sin(a) * 2 + v * 4) * 0.22) * Math.max(0, (1 - v ** 1.4) ** 0.9); return [Math.cos(a) * 5 * e, j ? -0.25 - v * (4.6 + kind * 0.7) : 0, Math.sin(a) * 4.2 * e]; };
  const tone = ['#8a6248', '#a07656', '#b08c70', '#a08c88', '#948698', '#9088a8', '#a09ac0'];
  for (let j = 0; j < 7; j += 1) for (let n = 0; n < N; n += 1) g.quad([at(n + 1, j + 1), at(n, j + 1), at(n, j), at(n + 1, j)], UV4, [tone[j]!], [0.9 + r() * 0.16], undefined, true);
  for (let n = 0; n < N; n += 1) g.quad([[0, 0.55, 0], [0, 0.55, 0], at(n + 1, 0), at(n, 0)], UV4, [n % 3 ? '#8fcb70' : '#7fbf66'], [1], [0, 1, 0], true);
  const tree = (x: number, z: number, h: number) => { g.at(x, 0.3, z); g.cyl(0, 0, 0, 0.12, 0.08, h * 0.5, 5, '#8a6548'); for (const [y, w0, w1, c] of [[0.36, 0.2, 0.4, '#5a9e54'], [0.54, 0.4, 0.42, '#6cb05c'], [0.72, 0.42, 0.33, '#84c46a'], [0.9, 0.33, 0.14, '#9cd67c']] as const) g.cyl(0, h * y, 0, h * w0, h * w1, h * 0.18, 9, c, 1, '#a8dc80'); };
  if (kind === 0) { tree(-1.6, 0.6, 2.6); tree(1.3, -0.8, 1.8); tree(2.6, 0.9, 1.3); } else if (kind === 1) {
    g.at(0.5, 0.35, 0, 0.4); g.box(0, 0.7, 0, 1.9, 1.5, 1.5, { color: '#f4ede0', ao: 0.8 });
    g.cyl(0, 1.45, 0, 1.5, 0.1, 1.3, 4, ROOF.base, 0.95); lit.m.copy(g.m); for (const s of [-1, 1]) for (const x of [-0.45, 0.45]) lit.box(x, 0.8, s * 0.76, 0.34, 0.42, 0.05, { color: '#ffffff' });
    tree(-2.4, 0.4, 2.2); tree(2.9, -0.6, 1.5);
  } else { g.at(0, 0.3, 0); g.cyl(-0.6, 0, 0, 0.9, 0.62, 3.6, 10, '#f1ebdf', 0.8); g.cyl(-0.6, 3.6, 0, 1.05, 1.05, 0.16, 10, '#d8ccb6', 1); g.cyl(-0.6, 4.4, 0, 0.95, 0.04, 1.4, 10, ROOF.base, 1); lit.at(0, 0.3, 0); lit.cyl(-0.6, 3.76, 0, 0.55, 0.55, 0.66, 8, '#ffffff'); tree(1.8, 0.5, 2); }
  return { body: g, glow: lit };
}

// ═══ 動物 ═══
export function sheep(body: Round, legs: Geo): void {
  for (const [x, y, z, q] of [[0, 0.62, -0.32, 0.3], [0, 0.72, 0, 0.35], [0, 0.63, 0.3, 0.3], [-0.2, 0.55, 0.08, 0.26], [0.2, 0.55, 0.08, 0.26], [0, 0.5, -0.16, 0.3]] as const) body.ball(x, y, z, q, q * 0.88, q, '#ffffff', '#cdc8e0', 12, 8);
  for (const [x, z] of [[-0.17, -0.28], [0.17, -0.28], [-0.17, 0.28], [0.17, 0.28]] as const) legs.box(x, 0.17, z, 0.1, 0.36, 0.1, { color: '#4a4350' });
}
export function sheepHead(body: Round, face: Geo): void {
  body.ball(0, 0, 0.1, 0.13, 0.16, 0.19, '#5a5262', '#3a3440', 10, 8);
  body.ball(0, 0.14, 0.0, 0.15, 0.1, 0.14, '#ffffff', '#dcd8ea', 10, 7);
  for (const s of [-1, 1]) { face.box(s * 0.17, 0.04, 0.03, 0.14, 0.05, 0.07, { color: '#4a4350' }); face.box(s * 0.1, 0.04, 0.23, 0.04, 0.05, 0.03, { color: '#ffffff' }); }
}
export function rabbit(body: Round, coat: string, shade: string): void {
  body.ball(0, 0.17, -0.05, 0.13, 0.14, 0.18, coat, shade, 10, 8); body.ball(0, 0.29, 0.13, 0.1, 0.1, 0.11, coat, shade, 10, 7);
  for (const s of [-1, 1]) body.ball(s * 0.05, 0.46, 0.09, 0.026, 0.12, 0.035, coat, '#f3b8c8', 8, 6);
  body.ball(0, 0.18, -0.24, 0.06, 0.06, 0.05, '#ffffff', '#e8e4f0', 8, 6);
}

// 瀑布的簾幕：從島邊往外衝再往下掉。位置、方向（往外）、寬、多高
export interface Fall { x: number; y: number; z: number; a: number; w: number; h: number }
export function fallsGeo(list: readonly Fall[]): BufferGeometry {
  const [pos, uv, idx]: number[][] = [[], [], []];
  for (const f of list) for (const layer of [0, 1]) {
    const base = pos!.length / 3;
    const [ox, oz] = [Math.cos(f.a), Math.sin(f.a)];
    const [NX, NY] = [8, 18];
    for (let j = 0; j <= NY; j += 1) for (let i = 0; i <= NX; i += 1) {
      const [u, v] = [i / NX - 0.5, j / NY];
      const out = -0.7 + 1.5 * Math.sqrt(v) + layer * 0.16 - u * u * 0.7;
      const w = f.w * (1 + v * 0.35) * (layer ? 0.7 : 1);
      const y = v < 0.08 ? f.y - v * 0.5 : f.y - 0.04 - f.h * ((v - 0.08) / 0.92) ** 1.35;
      pos!.push(f.x + ox * out - oz * u * w, y, f.z + oz * out + ox * u * w);
      uv!.push(i / NX + layer * 3.7, v * f.h * 0.12 + (v < 0.001 ? 0 : 0));
      if (i < NX && j < NY) { const q = base + j * (NX + 1) + i; idx!.push(q, q + 1, q + NX + 2, q, q + NX + 2, q + NX + 1); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  // 0 在上、1 在最底下
  g.setAttribute('aV', new Float32BufferAttribute(list.flatMap(() => [0, 1].flatMap(() => Array.from({ length: 19 * 9 }, (_, q) => Math.floor(q / 9) / 18))), 1));
  g.setIndex(idx!);
  return g;
}
// 水面（池塘、小溪）：平平的一塊
export function pondGeo(): BufferGeometry {
  const [pos, idx]: number[][] = [[], []];
  const y = (x: number, z: number) => topAt(GARDEN, x, z) + 0.07;
  const lvl = y(POND.x, POND.z);
  pos!.push(POND.x, lvl, POND.z);
  for (let n = 0; n <= 28; n += 1) { const a = (n / 28) * Math.PI * 2; pos!.push(POND.x + Math.cos(a) * POND.rx, lvl, POND.z + Math.sin(a) * POND.rz); if (n) idx!.push(0, n + 1, n); }
  const [p, q] = [{ x: POND.x + Math.cos(FALL_A) * POND.rx * 0.8, z: POND.z + Math.sin(FALL_A) * POND.rz * 0.8 }, rimAt(GARDEN, FALL_A, 1.0)];
  const L = Math.hypot(q.x - p.x, q.z - p.z);
  const [dx, dz] = [(q.x - p.x) / L, (q.z - p.z) / L];
  for (let k = 0; k <= 10; k += 1) {
    const u = k / 10;
    const [cx, cz] = [p.x + dx * L * u - dz * Math.sin(u * 3.1) * 0.35, p.z + dz * L * u + dx * Math.sin(u * 3.1) * 0.35];
    const o = pos!.length / 3;
    for (const s of [-1, 1]) pos!.push(cx - dz * s * 0.62, Math.min(lvl, y(cx, cz) + 0.02), cz + dx * s * 0.62);
    if (k) idx!.push(o - 2, o - 1, o + 1, o - 2, o + 1, o);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setIndex(idx!);
  return g;
}
export const stoneGeo = (): Geo => {
  const g = new Geo(0.6);
  g.cyl(0, -0.16, 0, 0.8, 0.84, 0.16, 9, '#d6cfe4', 0.9, '#f0ecf6');
  g.cyl(0, -0.62, 0, 0.36, 0.8, 0.46, 9, '#a69ec2', 0.85);
  g.cyl(0, -1.05, 0, 0.04, 0.36, 0.43, 9, '#8c84a8', 0.9);
  return g;
};
// 島的影子落在雲上：[x, z, 半徑 x, 半徑 z]
export const SHADES: [number, number, number, number][] = [...[MAIN, TREE, LOOK, GARDEN].map((i): [number, number, number, number] => [i.x + 7, i.z + 1, i.rx * 1.5, i.rz * 1.5]), ...ISLETS.map(({ isle: i }): [number, number, number, number] => [i.x + 4, i.z, i.rx * 1.6, i.rz * 1.6])];
export const SHADE_Y = CLOUD_Y + 2.4;
