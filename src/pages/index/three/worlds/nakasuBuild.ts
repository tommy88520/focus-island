// 福岡中洲屋台的造型：貼圖、中洲的霓虹大樓和直式招牌、巷子口的拱門、河岸的石牆和欄杆、橋、屋形船、柳樹、櫻花、福岡塔、遠處的城市。
// 招牌的字、顏色、大樓的顏色都照 2D 的 fukuokaArt.ts（店名是編的）。
import { Color, Matrix4, Vector3, type MeshBasicMaterial, type MeshLambertMaterial, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Lamp } from '../build';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { paperLantern } from '../yatai';
import { BRIDGE, bridgeY } from './nakasuPath';

type V3 = [number, number, number];
type UV = [number, number][];
const UV1: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
export interface HueLamp extends Lamp { hue: string }
export const NEON = { pink: '#ff5ab4', cyan: '#4ae0ff', yellow: '#ffd23f', red: '#ff4a3a', green: '#6aee8a', violet: '#b48aff' } as const;
export type Neon = keyof typeof NEON;
const AWNING = ['#c8102e', '#2a3a5a', '#1f6a4a', '#7a3a8a'] as const;
const FONT = '"Hiragino Sans", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

// ═══════════════ 貼圖 ═══════════════
// 小口磚的外牆（接近白色，顏色用頂點色乘上去）
export const wallTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#cfcac4', 0, 0, 64, 64);
  for (let row = 0; row < 16; row += 1) for (let k = -1; k < 8; k += 1) {
    const x = k * 8 + (row % 2) * 4;
    px(c, pick(['#f2eee8', '#e8e3dc', '#f8f5f0', '#e2dcd4', '#eee9e2'], r()), x, row * 4, 7, 3);
    if (r() < 0.12) px(c, '#d2cac0', x + 1, row * 4 + 1, 4, 1);
  }
}, 31));
// 石板地：大小不一的方塊
export const slabTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  for (let row = 0; row < 8; row += 1) for (let k = 0; k < 5; k += 1) {
    const x = k * 32 - (row % 2) * 16;
    px(c, pick(['#ece7de', '#e2dcd2', '#f4f0e8', '#dcd5ca', '#e8e2d8'], r()), x, row * 16, 32, 16);
    px(c, '#fbf8f2', x, row * 16, 31, 1);
    px(c, '#b9b1a5', x, row * 16 + 15, 32, 1);
    px(c, '#beb6aa', x + 31, row * 16, 1, 16);
    for (let i = 0; i < 9; i += 1) px(c, pick(['#d4ccc0', '#faf6f0', '#ccc4b8'], r()), x + 2 + Math.floor(r() * 27), row * 16 + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 97));
// 巷子的紅磚、草地、柏油
export const brickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#b9aca4', 0, 0, 64, 64);
  for (let row = 0; row < 8; row += 1) for (let k = -1; k < 4; k += 1) {
    const x = k * 16 + (row % 2) * 8;
    px(c, pick(['#f0e2dc', '#e2d0c8', '#fbf0ea', '#d6c2ba', '#e9d8d0'], r()), x, row * 8, 15, 7);
    px(c, '#fff6f0', x, row * 8, 15, 1);
    for (let i = 0; i < 3; i += 1) px(c, '#cdb9b0', x + 1 + Math.floor(r() * 12), row * 8 + 2 + Math.floor(r() * 4), 2, 1);
  }
}, 12));
export const lawnTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#dfe8cf', 0, 0, 64, 64);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#c6d6ac', '#eef4e0', '#b4c898', '#d6e2c0', '#f6faea'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 1 + Math.floor(r() * 3));
}, 7));
// 石牆：一塊一塊
export const blockTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let row = 0; row < 4; row += 1) for (let k = 0; k < 3; k += 1) {
    const x = k * 32 - (row % 2) * 16;
    px(c, pick(['#eee9e0', '#e2dcd2', '#f6f2ea', '#d8d1c6'], r()), x, row * 16, 32, 16);
    px(c, '#fffcf6', x, row * 16, 31, 1);
    px(c, '#a9a196', x, row * 16 + 15, 32, 1);
    px(c, '#b0a89c', x + 31, row * 16, 1, 16);
    for (let i = 0; i < 9; i += 1) px(c, pick(['#cfc7bb', '#fffaf2', '#c4bcae'], r()), x + 2 + Math.floor(r() * 26), row * 16 + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 17));

// 窗（上排 8 種）和一樓的店面（下面兩排 8 種）。白天、晚上各一張，格子一樣
export const glassTexture = (night: boolean): Texture => tile(paint(256, 192, (c, r) => {
  const LIT = ['#ffd890', '#ffe7b4', '', '#ff9ac8', '', '#ffc878', '#cfe8ff', ''];
  for (let k = 0; k < 8; k += 1) {
    const x = k * 32;
    const lit = LIT[k]!;
    const on = night && !!lit;
    px(c, on ? lit : night ? '#232c48' : pick(['#5d7f96', '#6b8ca6', '#547488'], r()), x, 0, 32, 48);
    if (!night) { for (const [dx, h] of [[5, 16], [19, 26]] as const) for (let q = 0; q < h; q += 1) px(c, 'rgba(255,255,255,0.32)', x + dx + Math.floor(q / 3), 40 - q, 4, 1); }
    else if (!on) px(c, '#35426a', x + 4, 6, 3, 30);
    if (k % 4 === 0) for (const dx of [1, 24]) { px(c, on ? '#fff3d0' : night ? '#2e3858' : '#d8dfe2', x + dx, 0, 7, 48); px(c, on ? '#e8b868' : 'rgba(0,0,0,0.12)', x + dx + 3, 0, 1, 48); }
    if (k % 4 === 1) for (let y = 1; y < 30; y += 3) px(c, on ? '#f0bf74' : night ? '#1c2440' : '#b9c8d0', x + 1, y, 30, 1);
    if (k === 5 || k === 3) { px(c, on ? '#8a4a30' : '#3f5668', x + 11, 24, 9, 24); px(c, on ? '#8a4a30' : '#3f5668', x + 12, 16, 7, 8); }
    if (k === 6) { px(c, on ? '#ffffff' : '#9db4c0', x + 4, 6, 24, 3); px(c, on ? '#8fb0c8' : '#4a6474', x, 34, 32, 14); }
    const bar = night ? '#2a2632' : '#e6e2da';
    px(c, bar, x + 15, 0, 2, 48);
    px(c, bar, x, 0, 32, 2); px(c, bar, x, 46, 32, 2); px(c, bar, x, 0, 1, 48); px(c, bar, x + 31, 0, 1, 48);
  }
  // 店面：木格子門、吧檯和客人、掛暖簾的門、玻璃門。裡面上面亮、下面暗
  for (let k = 0; k < 8; k += 1) {
    const [x, y] = [(k % 4) * 64, 48 + Math.floor(k / 4) * 64];
    const g = c.createLinearGradient(0, y, 0, y + 58);
    const [hi, lo] = night ? ([['#ffd894', '#a85c30'], ['#ffc070', '#8a4426'], ['#ffe0a8', '#b06a3a'], ['#ffb48a', '#8a3c3a'], ['#ffd08a', '#9a5430'], ['#ffcf90', '#7e4028'], ['#ffe6b8', '#a8683c'], ['#d8b0e8', '#6a3a62']] as const)[k]! : (['#b89c7e', '#6a5444'] as const);
    g.addColorStop(0, hi);
    g.addColorStop(1, lo);
    c.fillStyle = g;
    c.fillRect(x, y, 64, 64);
    const dark = night ? '#5a2a18' : '#33271f';
    // 吊燈、牆上的菜單、架上幾支瓶子
    for (const q of [13, 32, 51]) { px(c, dark, x + q, y, 1, 7); px(c, night ? '#fff6d8' : '#c8b498', x + q - 3, y + 7, 7, 3); }
    for (let q = 0; q < 8; q += 1) if (r() < 0.75) { px(c, night ? '#fff0cc' : '#d8c8ac', x + 5 + q * 7, y + 14, 3, 9); for (const j of [16, 18, 20]) px(c, night ? '#b8703c' : '#8a6a50', x + 6 + q * 7, y + j, 1, 1); }
    px(c, dark, x + 3, y + 33, 58, 1);
    for (let q = 0; q < 10; q += 1) if (r() < 0.7) { const h = 3 + Math.floor(r() * 4); px(c, pick(night ? ['#7a3a22', '#4a5a30', '#c8843c', '#5a2a20'] : ['#5a3426', '#3c4a34', '#8a6a4a'], r()), x + 5 + q * 5 + Math.floor(r() * 2), y + 33 - h, 2, h); }
    // 吧檯、坐著的人影
    px(c, night ? '#6a361e' : '#42342a', x, y + 47, 64, 17);
    px(c, night ? '#e89a54' : '#76604c', x, y + 46, 64, 2);
    if (k % 2) for (const dx of [12, 28, 45]) if (r() < 0.8) { px(c, dark, x + dx, y + 40, 9, 12); px(c, dark, x + dx + 1, y + 34, 7, 7); }
    if (k % 4 === 0) { for (let q = 0; q <= 64; q += 6) px(c, night ? '#5a2e1a' : '#7a5a3e', x + q, y, 2, 64); for (const q of [20, 42]) px(c, night ? '#5a2e1a' : '#7a5a3e', x, y + q, 64, 2); }
    if (k % 4 === 2) { const cloth = AWNING[Math.floor(k / 4) * 2]!; for (let q = 0; q < 4; q += 1) { px(c, cloth, x + 2 + q * 15, y, 14, 22); px(c, 'rgba(255,255,255,0.65)', x + 6 + q * 15, y + 6, 6, 6); } }
    if (k % 4 === 3 && !night) for (let q = 0; q < 30; q += 1) px(c, 'rgba(255,255,255,0.22)', x + 8 + Math.floor(q / 3), y + 44 - q, 6, 1);
    px(c, night ? '#3a2018' : '#4a3c32', x, y + 58, 64, 6);
    for (const q of [0, 31, 62]) px(c, night ? '#3a2018' : '#4a3c32', x + q, y, 2, 64);
    px(c, night ? '#3a2018' : '#4a3c32', x, y, 64, 2);
  }
}, 61));
const winUv = (k: number): UV => { const [a, b] = [(k % 8) / 8, ((k % 8) + 1) / 8]; return [[a, 0.75], [b, 0.75], [b, 1], [a, 1]]; };
const shopUv = (k: number): UV => { const [i, j] = [k % 4, Math.floor((k % 8) / 4)]; const [v1, v0] = [1 - (48 + j * 64) / 192, 1 - (112 + j * 64) / 192]; return [[i / 4, v0], [(i + 1) / 4, v0], [(i + 1) / 4, v1], [i / 4, v1]]; };
// 遠一點的大樓：一格一格的窗，4 欄 4 層
export const blockWindows = (night: boolean): Texture => tile(paint(64, 64, (c, r) => {
  px(c, night ? '#000000' : '#eae6e0', 0, 0, 64, 64);
  for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) {
    const [x, y] = [i * 16 + 3, j * 16 + 4];
    const lit = r() < 0.5;
    px(c, night ? (lit ? pick(['#ffd890', '#ffe7b4', '#ffb870', '#cfe4ff'], r()) : '#0c1024') : '#7b8fa2', x, y, 10, 8);
    if (!night) { px(c, '#a5b8c6', x, y, 10, 2); px(c, '#cfcac2', x, y + 9, 10, 1); }
    if (night && lit) px(c, '#8a5a34', x + 4, y, 1, 8);
  }
}, 88));

// ── 霓虹招牌：[字, 顏色]。直的一格 48×232，橫的在下面 ──
const WORDS = [
  ['居酒屋', 'red'], ['カラオケ', 'cyan'], ['スナック', 'pink'], ['焼肉', 'yellow'], ['酒場', 'green'], ['ラウンジ', 'violet'], ['博多', 'yellow'], ['BAR', 'cyan'], ['ホルモン', 'red'], ['寿司', 'green'],
  ['餃子', 'yellow'], ['クラブ', 'pink'], ['月あかり', 'violet'], ['カラオケ', 'green'], ['焼鳥', 'yellow'], ['水炊き', 'cyan'], ['BAR', 'red'], ['旅館', 'violet'], ['中洲屋台', 'red'], ['居酒屋', 'yellow'],
] as const;
export type Word = (typeof WORDS)[number][0];
const WIDE = [['中洲 NAKASU', 'pink', 0, 240, 400], ['那珂川', 'cyan', 410, 240, 260], ['中洲 · NAKASU', 'pink', 0, 312, 460]] as const;
const [SW, SH] = [1024, 384];
export const signTexture = (night: boolean): Texture => {
  const t = tile(paint(SW, SH, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const board = (x: number, y: number, w: number, h: number, hue: string) => {
      px(c, night ? '#17101e' : '#f8f4ea', x, y, w, h);
      c.strokeStyle = hue;
      c.lineWidth = 4;
      c.strokeRect(x + 3, y + 3, w - 6, h - 6);
    };
    const letter = (ch: string, x: number, y: number, size: number, hue: string) => {
      c.font = `900 ${size}px ${FONT}`;
      if (night) {
        c.shadowColor = hue; c.shadowBlur = 9; c.fillStyle = hue;
        c.fillText(ch, x, y); c.fillText(ch, x, y);
        c.shadowBlur = 0; c.globalAlpha = 0.55; c.fillStyle = '#ffffff';
        c.font = `700 ${size}px ${FONT}`;
        c.fillText(ch, x, y);
        c.globalAlpha = 1;
      } else { c.fillStyle = `#${new Color(hue).multiplyScalar(0.62).getHexString()}`; c.fillText(ch, x, y); }
    };
    WORDS.forEach(([w, n], i) => {
      const chars = [...w];
      board(i * 48, 0, 48, 8 + chars.length * 44, NEON[n]);
      chars.forEach((ch, k) => letter(ch, i * 48 + 24, 27 + k * 44, 36, NEON[n]));
    });
    for (const [w, n, x, y, W] of WIDE) { board(x, y, W, 64, NEON[n]); letter(w, x + W / 2, y + 34, 46, NEON[n]); }
  }, 1));
  t.anisotropy = 8;
  return t;
};
// 發光的圓：霓虹打在牆上的光暈
export const haloTexture = (): Texture => cutout(paint(32, 32, (c) => {
  const img = c.createImageData(32, 32);
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const a = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); img.data.set([255, 255, 255, Math.round(a * a * 255)], (y * 32 + x) * 4); }
  c.putImageData(img, 0, 0);
}, 1));
export const bloomTexture = (): Texture => cutout(paint(24, 24, (c, r) => {
  for (let i = 0; i < 30; i += 1) {
    const [a, d] = [r() * 6.28, Math.sqrt(r()) * 9];
    const [x, y] = [Math.floor(11 + Math.cos(a) * d), Math.floor(11 + Math.sin(a) * d)];
    px(c, pick(['#ffffff', '#f8e8ec', '#eed4da'], r()), x, y, 3, 2);
    px(c, '#ffffff', x + 1, y - 1, 1, 4);
    if (r() < 0.3) px(c, '#f0a0b0', x + 1, y);
  }
}, 9));
// 柳枝：貼圖的上緣是垂下去的尖端
export const willowTexture = (): Texture => cutout(paint(24, 96, (c, r) => {
  for (const x0 of [5, 12, 18]) for (let y = Math.floor(r() * 16); y < 96; y += 1) {
    const x = x0 + Math.sin(y * 0.08 + x0) * 1.6;
    px(c, '#5f7a3a', Math.round(x), y, 1, 1);
    if (y % 3 === 0) { const s = (y / 3) % 2 ? 1 : -1; const color = pick(['#6aa04e', '#7ab05a', '#8cc46a', '#5a8f44', '#a2d07c'], r()); for (let k = 1; k < 4; k += 1) px(c, color, Math.round(x + s * k), y - k + 1, 1, 2); }
  }
}, 579));

// ═══════════════ 一整組一起移動的網格 ═══════════════
export class City {
  wall = new Geo(0.5);
  flat = new Geo();
  stone = new Geo(0.5);
  wood = new Geo(1.1);
  glass = new Geo();
  sign = new Geo();
  // 自己發光的（燈籠、燈泡、霓虹燈管）
  neon = new Geo();
  halo = new Geo();
  block = new Geo();
  leaf = new Geo();
  bloom = new Geo();
  strands = new Geo();
  bark = new Geo(0.5);
  all = [this.wall, this.flat, this.stone, this.wood, this.glass, this.sign, this.neon, this.halo, this.block, this.leaf, this.bloom, this.strands, this.bark];
  lamps: HueLamp[] = [];
  // 地上的光暈：[x, y, z, 半徑, 亮度]，照顏色分
  pools: Record<Neon | 'warm', [number, number, number, number, number][]> = { pink: [], cyan: [], yellow: [], red: [], green: [], violet: [], warm: [] };
  private n = 0;
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.flat.m); }
  keep(run: () => void): void { const was = this.flat.m.clone(); run(); for (const g of this.all) g.m.copy(was); }
  sub(x: number, y: number, z: number, ry = 0): void { const m = this.flat.m.clone().multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z)); for (const g of this.all) g.m.copy(m); }
  // 每塊招牌一個亂數：綠色那格記著，閃的時間才會不一樣
  private seed(): string { this.n += 1; const k = Math.floor((((this.n * 0.618) % 1) * 0.9 + 0.05) * 255); return `#ff${k.toString(16).padStart(2, '0')}00`; }
  // 直式招牌的面：左右中心 x、底 y、朝 +z；回傳高度
  words(word: Word, hue: Neon, x: number, y: number, z: number, k: number, both = false): number {
    const i = Math.max(0, WORDS.findIndex((w) => w[0] === word && w[1] === hue));
    const len = 8 + [...word].length * 44;
    const [h, w] = [(len / 48) * k, k];
    const [u0, u1, v1, v0] = [(i * 48) / SW, ((i + 1) * 48) / SW, 1, 1 - len / SH];
    const s = this.seed();
    const uv: UV = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    this.sign.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], uv, [s], [1]);
    if (both) this.sign.quad([[x + w / 2, y, -z], [x - w / 2, y, -z], [x - w / 2, y + h, -z], [x + w / 2, y + h, -z]], uv, [s], [1]);
    return h;
  }
  wide(k: 0 | 1 | 2, x: number, y: number, z: number, h: number, both = false): number {
    const [, , ux, uy, uw] = WIDE[k];
    const w = (uw / 64) * h;
    const uv: UV = [[ux / SW, 1 - (uy + 64) / SH], [(ux + uw) / SW, 1 - (uy + 64) / SH], [(ux + uw) / SW, 1 - uy / SH], [ux / SW, 1 - uy / SH]];
    const s = this.seed();
    this.sign.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], uv, [s], [1]);
    if (both) this.sign.quad([[x + w / 2, y, -z], [x - w / 2, y, -z], [x - w / 2, y + h, -z], [x + w / 2, y + h, -z]], uv, [s], [1]);
    return w;
  }
  light(x: number, y: number, z: number, hue: string, r = 1): void { const p = this.world(x, y, z); this.lamps.push({ x: p.x, y: p.y, z: p.z, r, hue }); }
  pool(kind: Neon | 'warm', x: number, z: number, r: number, k: number, y = 0.03): void { const p = this.world(x, 0, z); this.pools[kind].push([p.x, y, p.z, r, k]); }
}

// 貼在牆上的直式招牌：(x, y) 是底邊中間，牆在 z = 0
export function flatSign(t: City, word: Word, hue: Neon, x: number, y: number, k = 0.86, z = 0.8): void {
  const h = t.words(word, hue, x, y, z + 0.09, k);
  t.flat.box(x, y + h / 2, z, k + 0.06, h + 0.06, 0.16, { color: '#2b2832' });
  for (const yy of [0.18, 0.82]) for (const s of [-0.3, 0.3]) t.flat.box(x + s * k, y + h * yy, z / 2 - 0.02, 0.06, 0.06, z, { color: '#3a3d45' });
  halo(t, x, y + h / 2, 0.07, k * 2.4 + 1.2, h * 0.9 + 1.1, NEON[hue]);
  t.light(x, y + h * 0.4, z + 0.9, NEON[hue], 0.75);
}
// 從牆上伸出來的招牌（兩面都有字，走路的時候看得到）
export function blade(t: City, word: Word, hue: Neon, x: number, y: number, k = 0.72, light = true): void {
  t.keep(() => {
    t.sub(x, 0, 0.24 + k / 2, Math.PI / 2);
    const h = t.words(word, hue, 0, y, 0.085, k, true);
    t.flat.box(0, y + h / 2, 0, k + 0.05, h + 0.05, 0.15, { color: '#2b2832' });
    for (const yy of [0.12, 0.88]) t.flat.box(k / 2 + 0.12, y + h * yy, 0, 0.3, 0.05, 0.05, { color: '#3a3d45' });
    if (light) t.light(0, y + h * 0.3, 0.4, NEON[hue], 0.8);
  });
  t.pool(hue, x, 1.1, 2.2, 0.3);
}
function halo(t: City, x: number, y: number, z: number, hw: number, hh: number, hue: string): void {
  t.halo.quad([[x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z]], UV1, [hue], [1]);
}
// 霓虹燈管畫的圖：一段一段的管子
function tube(t: City, pts: readonly [number, number][], z: number, color: string, w = 0.055): void {
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / len) * w * 0.5, ((b[0] - a[0]) / len) * w * 0.5];
    t.neon.quad([[a[0] + nx, a[1] + ny, z], [a[0] - nx, a[1] - ny, z], [b[0] - nx, b[1] - ny, z], [b[0] + nx, b[1] + ny, z]], UV1, [color], [1]);
  }
}
const arcPts = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
// 拉麵碗、啤酒杯：沒有字的霓虹圖
export function neonBowl(t: City, x: number, y: number, k = 1): void {
  t.flat.box(x, y + 0.75 * k, 0.16, 2.1 * k, 1.9 * k, 0.1, { color: '#221d2a' });
  const p = (list: [number, number][]) => list.map(([a, b]): [number, number] => [x + a * k, y + b * k]);
  tube(t, p([[-0.8, 0.72], [0.8, 0.72]]), 0.24, '#fff0c8');
  tube(t, p(arcPts(0, 0.72, 0.8, 0.62, Math.PI, Math.PI * 2, 12)), 0.24, '#ff5a4a');
  tube(t, p([[-0.32, 0.08], [0.32, 0.08]]), 0.24, '#ff5a4a');
  for (const q of [-0.36, -0.05, 0.26]) tube(t, p(Array.from({ length: 7 }, (_, i): [number, number] => [q + Math.sin(i * 1.05) * 0.07, 0.9 + i * 0.09])), 0.24, '#8ae8ff', 0.045);
  tube(t, p([[0.3, 0.76], [0.92, 1.42]]), 0.24, '#ffd23f', 0.04);
  tube(t, p([[0.42, 0.76], [0.98, 1.34]]), 0.24, '#ffd23f', 0.04);
  halo(t, x, y + 0.7 * k, 0.24, 1.7 * k, 1.5 * k, '#ff8a5a');
}
export function neonMug(t: City, x: number, y: number, k = 1): void {
  t.flat.box(x, y + 0.75 * k, 0.16, 1.9 * k, 1.9 * k, 0.1, { color: '#221d2a' });
  const p = (list: [number, number][]) => list.map(([a, b]): [number, number] => [x + a * k, y + b * k]);
  tube(t, p([[-0.5, 1.12], [-0.44, 0.1], [0.32, 0.1], [0.38, 1.12]]), 0.24, '#ffc02f');
  for (const q of [-0.22, 0.0, 0.2]) tube(t, p([[q, 0.28], [q, 0.92]]), 0.24, '#ff9a2f', 0.04);
  tube(t, p([...arcPts(-0.38, 1.16, 0.16, 0.16, Math.PI, 0.4, 5), ...arcPts(-0.08, 1.22, 0.2, 0.2, 2.8, 0.4, 6), ...arcPts(0.26, 1.16, 0.18, 0.16, 2.6, -0.4, 5)]), 0.24, '#ffffff');
  tube(t, p(arcPts(0.4, 0.62, 0.32, 0.3, 1.4, -1.4, 7)), 0.24, '#ffc02f');
  halo(t, x, y + 0.7 * k, 0.24, 1.6 * k, 1.5 * k, '#ffb040');
}

// ═══════════════ 大樓的正面：x 從 0 到 L，牆在 z = 0、往 +z 凸 ═══════════════
export const [GROUND, FLOOR] = [3.05, 2.45];
export interface FrontOpts { L: number; floors: number; wall: string; seed: number; shops?: boolean }
export function front(t: City, o: FrontOpts): void {
  const { L, floors, wall, seed } = o;
  const r = seeded(seed * 131 + 17);
  const trim = `#${new Color(wall).multiplyScalar(0.62).getHexString()}`;
  const pale = `#${new Color(wall).lerp(new Color('#ffffff'), 0.45).getHexString()}`;
  const g = t.flat;
  // 每層一條線、最上面的女兒牆
  for (let f = 0; f <= floors; f += 1) t.wall.box(L / 2, GROUND + f * FLOOR, 0.05, L, 0.14, 0.14, { color: f === floors ? trim : pale });
  const cols = Math.max(2, Math.floor((L - 0.5) / 1.62));
  const step = (L - 0.3) / cols;
  for (let f = 0; f < floors; f += 1) {
    const y = GROUND + f * FLOOR + 0.62;
    const balcony = (seed + f) % 3 === 1;
    if (balcony) {
      t.wall.box(L / 2, y - 0.5, 0.36, L - 0.5, 0.12, 0.66, { color: pale });
      for (let i = 0; i <= (L - 0.6) / 0.24; i += 1) g.box(0.3 + i * 0.24, y - 0.1, 0.66, 0.03, 0.7, 0.03, { color: trim });
      g.box(L / 2, y + 0.26, 0.66, L - 0.5, 0.05, 0.06, { color: trim });
    }
    for (let i = 0; i < cols; i += 1) {
      const x = 0.15 + step * (i + 0.5);
      const [w, h] = [step * 0.7, balcony ? 1.5 : 1.22];
      const y0 = balcony ? y - 0.4 : y;
      t.glass.quad([[x - w / 2, y0, 0.03], [x + w / 2, y0, 0.03], [x + w / 2, y0 + h, 0.03], [x - w / 2, y0 + h, 0.03]], winUv(Math.floor(r() * 8)), ['#ffffff'], [0.75 + r() * 0.3]);
      g.box(x, y0 - 0.04, 0.09, w + 0.16, 0.08, 0.18, { color: pale });
      g.box(x, y0 + h + 0.03, 0.06, w + 0.12, 0.06, 0.12, { color: trim });
      for (const s of [-1, 1]) g.box(x + s * (w / 2 + 0.03), y0 + h / 2, 0.05, 0.06, h, 0.1, { color: trim });
      const q = r();
      if (q < 0.26) aircon(t, x + (r() - 0.5) * 0.3, y0 - (balcony ? -0.24 : 0.36), balcony ? 0.42 : 0.24);
      else if (q < 0.34 && !balcony) for (let k = 0; k < 4; k += 1) g.box(x, y0 + 0.12 + k * 0.12, 0.14, w, 0.025, 0.025, { color: '#3a3d45' });
    }
  }
  // 水管、電線
  for (const x of [0.1, L - 0.12]) { g.cyl(x, 0, 0.1, 0.05, 0.05, GROUND + floors * FLOOR, 6, pale, 0.8); for (let k = 0; k < floors + 1; k += 1) g.box(x, 1 + k * 2.4, 0.1, 0.16, 0.05, 0.14, { color: trim }); }
  if (o.shops === false) return;
  // 一樓：雨遮、店面、門口的東西
  const n = Math.max(1, Math.round(L / 3.1));
  const W = L / n;
  for (let i = 0; i < n; i += 1) {
    const x = W * (i + 0.5);
    const k = Math.floor(r() * 8);
    const color = AWNING[(seed + i) % 4]!;
    g.box(x, 1.36, 0.02, W, 2.72, 0.05, { color: '#2a242c' });
    t.glass.quad([[x - W * 0.42, 0.12, 0.07], [x + W * 0.42, 0.12, 0.07], [x + W * 0.42, 2.3, 0.07], [x - W * 0.42, 2.3, 0.07]], shopUv(k), ['#ffffff'], [1]);
    g.box(x, 0.07, 0.12, W * 0.88, 0.14, 0.24, { color: '#8d8790', top: '#a9a3ac' });
    for (const s of [-1, 1]) g.box(x + s * W * 0.45, 1.3, 0.1, 0.16, 2.6, 0.2, { color: ['#5a3a2a', '#3a3d45', '#6a5a52'][(seed + i) % 3]!, ao: 0.75 });
    // 斜的雨遮：一條深一條淺
    const m = 8;
    for (let j = 0; j < m; j += 1) {
      const [a, b] = [x - W * 0.46 + (j / m) * W * 0.92, x - W * 0.46 + ((j + 1) / m) * W * 0.92];
      const c = j % 2 ? '#f2ece0' : color;
      g.quad([[a, 2.36, 0.85], [b, 2.36, 0.85], [b, 2.72, 0.08], [a, 2.72, 0.08]], UV1, [c], [0.95, 0.95, 1.05, 1.05]);
      g.quad([[b, 2.33, 0.83], [a, 2.33, 0.83], [a, 2.69, 0.08], [b, 2.69, 0.08]], UV1, [c], [0.6]);
      g.quad([[a, 2.2, 0.86], [b, 2.2, 0.86], [b, 2.36, 0.85], [a, 2.36, 0.85]], UV1, [c], [0.86]);
    }
    t.neon.box(x, 2.27, 0.3, W * 0.6, 0.04, 0.06, { color: k % 3 ? '#ffe2b0' : '#ffb0d4' });
    const kind = Math.floor(r() * 5);
    const px0 = x + (r() < 0.5 ? -1 : 1) * W * 0.4;
    if (kind === 0) planter(t, px0, 0.42, seed + i);
    else if (kind === 1) standSign(t, px0, 0.5, AWNING[(seed + i + 1) % 4]!);
    else if (kind === 2) crates(t, px0, 0.4, seed + i);
    else if (kind === 3) { paperLantern(t.neon, t.flat, px0, 1.5, 0.45, 0.17, 0.46, '#e8341e'); g.box(px0, 2.1, 0.45, 0.02, 0.3, 0.02, { color: '#2a211d' }); }
    t.pool('warm', x, 1.2, 2.3, 0.3);
  }
}
function aircon(t: City, x: number, y: number, z: number): void {
  const g = t.flat;
  g.box(x, y, z, 0.72, 0.48, 0.28, { color: '#d9d6d0', top: '#efece6' });
  g.box(x - 0.1, y, z + 0.145, 0.4, 0.4, 0.01, { color: '#6a6d76' });
  for (const k of [-0.12, 0, 0.12]) g.box(x - 0.1, y + k, z + 0.152, 0.4, 0.02, 0.01, { color: '#c4c1bc' });
  g.box(x, y - 0.27, z - 0.06, 0.66, 0.04, 0.3, { color: '#6a6d76' });
}
export function planter(t: City, x: number, z: number, seed: number): void {
  const r = seeded(seed * 7 + 3);
  t.flat.cyl(x, 0, z, 0.17, 0.23, 0.36, 9, pick(['#b8583a', '#4a6a7a', '#e8e0d0'], r()), 0.75, '#4a3626');
  const c = t.world(x, 0.62, z);
  blob(r() < 0.35 ? t.bloom : t.leaf, { x: c.x, y: c.y, z: c.z, rx: 0.3, ry: 0.36, n: 16, size: 0.36, tones: ['#ffffff', '#e2f2cc', '#cfe4b4'] }, r);
}
// 門口的立牌：上面一盞燈、下面的紙
function standSign(t: City, x: number, z: number, color: string): void {
  t.flat.box(x, 0.52, z, 0.46, 0.96, 0.2, { color: '#2e2a34' });
  t.neon.box(x, 0.56, z + 0.1, 0.38, 0.78, 0.02, { color: '#fff0d0' });
  t.flat.box(x, 0.84, z + 0.115, 0.34, 0.16, 0.01, { color });
  for (let k = 0; k < 4; k += 1) t.flat.box(x - 0.03 + (k % 2) * 0.04, 0.66 - k * 0.1, z + 0.115, 0.24 - (k % 2) * 0.06, 0.03, 0.01, { color: '#5a4a44' });
}
export function crates(t: City, x: number, z: number, seed: number): void {
  const g = t.flat;
  for (let k = 0; k < 2 + (seed % 2); k += 1) {
    const [y, c] = [0.15 + k * 0.29, ['#d8a53a', '#c8482f', '#4a7a5a'][(seed + k) % 3]!];
    g.box(x + (k % 2) * 0.04, y, z, 0.5, 0.27, 0.36, { color: c, ao: 0.8 });
    for (const s of [-0.15, 0, 0.15]) g.box(x + s + (k % 2) * 0.04, y, z + 0.183, 0.09, 0.15, 0.01, { color: '#3a2620' });
  }
}
export function vending(t: City, x: number, z: number, color: string): void {
  const g = t.flat;
  g.box(x, 0.92, z, 0.92, 1.84, 0.66, { color });
  t.neon.box(x, 1.22, z + 0.335, 0.78, 0.86, 0.01, { color: '#93b4cc' });
  for (let j = 0; j < 3; j += 1) for (let i = 0; i < 6; i += 1) { g.cyl(x - 0.31 + i * 0.124, 0.9 + j * 0.27, z + 0.36, 0.038, 0.038, 0.17, 7, ['#d8382a', '#2f6fb8', '#e8b83a', '#3a8a4a', '#ffffff', '#8a4a2a'][(i * 5 + j * 2) % 6]!, 1, '#d6dae2'); }
  g.box(x, 0.42, z + 0.335, 0.6, 0.2, 0.02, { color: '#23262e' });
  t.pool('cyan', x, z + 0.9, 1.5, 0.35);
}
// 屋頂上的東西：水塔、機器、天線
export function rooftop(t: City, L: number, D: number, H: number, seed: number): void {
  const r = seeded(seed * 17 + 9);
  const g = t.flat;
  t.wall.box(L * 0.3, H + 0.95, -D * 0.5, 2.6, 1.9, 2.8, { color: '#a9a4a4' });
  g.box(L * 0.3, H + 1.95, -D * 0.5, 2.9, 0.14, 3.1, { color: '#6f6b72' });
  const x = L * 0.72;
  for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]] as const) g.box(x + dx, H + 0.5, -2.4 + dz, 0.09, 1, 0.09, { color: '#5a5d66' });
  g.cyl(x, H + 1, -2.4, 0.86, 0.86, 1.25, 14, '#c9cfd6', 0.8);
  g.cyl(x, H + 2.25, -2.4, 0.9, 0.12, 0.35, 14, '#dfe4ea');
  for (let i = 0; i < 3; i += 1) aircon(t, 0.8 + i * 1.1, H + 0.3, -0.9 - r() * 0.6);
  g.cyl(L * 0.52, H, -1.6, 0.03, 0.02, 2.8, 5, '#8d95a2');
  for (let k = 0; k < 4; k += 1) g.box(L * 0.52, H + 1.7 + k * 0.28, -1.6, 0.9 - k * 0.16, 0.025, 0.025, { color: '#8d95a2' });
}
// 遠一點的大樓：四面都是一格一格的窗
export function plainBlock(t: City, x: number, z: number, w: number, d: number, h: number, color: string, seed: number): void {
  t.at(x, 0, z);
  const g = t.block;
  const [o, q] = [(seed % 4) / 4, ((seed * 3) % 4) / 4];
  const face = (a: V3, b: V3, len: number) => g.quad([a, b, [b[0], h, b[2]], [a[0], h, a[2]]], [[o, q], [o + len / 7.2, q], [o + len / 7.2, q + h / 10], [o, q + h / 10]], [color], [0.86, 0.86, 1, 1]);
  const [X, Z] = [w / 2, d / 2];
  face([-X, 0, Z], [X, 0, Z], w);
  face([X, 0, -Z], [-X, 0, -Z], w);
  face([X, 0, Z], [X, 0, -Z], d);
  face([-X, 0, -Z], [-X, 0, Z], d);
  t.flat.box(0, h + 0.1, 0, w + 0.3, 0.3, d + 0.3, { color: '#7d7a82', top: '#8f8c92' });
  if (seed % 2) t.flat.box(w * 0.2, h + 0.95, 0, w * 0.32, 1.6, d * 0.4, { color: '#9a969c' });
  if (seed % 3 === 0) t.flat.cyl(-w * 0.25, h + 0.2, 0, 0.7, 0.7, 1.5, 10, '#c0c6ce', 0.8, '#d6dbe2');
}

// ═══════════════ 巷子口的拱門「中洲 · NAKASU」（底在 y = 0、寬 half*2）═══════════════
export const ARCH_BULBS = 26;
export function alleyArch(t: City, half: number): V3[] {
  const g = t.flat;
  for (const s of [-1, 1]) {
    g.cyl(s * half, 0, 0, 0.12, 0.09, 3.7, 10, '#3a3d45', 0.8);
    g.cyl(s * half, 0, 0, 0.2, 0.17, 0.3, 10, '#8f897d', 0.8, '#a8a294');
    g.cyl(s * half, 1.9, 0, 0.12, 0.12, 0.08, 10, '#c9a24a');
  }
  const w = t.wide(2, 0, 3.42, 0.13, 0.56, true);
  g.box(0, 3.7, 0, w + 0.14, 0.7, 0.22, { color: '#2a2e36' });
  g.box(0, 3.3, 0, half * 2, 0.07, 0.12, { color: '#3a3d45' });
  g.box(0, 4.12, 0, half * 2, 0.07, 0.12, { color: '#c9a24a' });
  for (const s of [-1, 1]) { g.box(s * (half * 0.5 + w * 0.25 + 0.02), 3.7, 0, 0.06, 0.8, 0.06, { color: '#3a3d45' }); paperLantern(t.neon, t.flat, s * (half - 0.05), 2.55, 0.34, 0.2, 0.56, '#e8341e'); }
  t.light(0, 3.1, 0.3, NEON.pink, 1.1);
  t.pool('pink', 0, 0.4, 3.4, 0.28);
  // 下緣一排小燈泡
  return Array.from({ length: ARCH_BULBS }, (_, i) => { const p = t.world(-half + 0.12 + ((i % 13) / 12) * (half * 2 - 0.24), 3.22, i < 13 ? 0.08 : -0.08); return [p.x, p.y, p.z]; });
}
// 橫過巷子的一串紅燈籠
export function lanternString(t: City, half: number, y: number, n: number): void {
  let was: V3 = [-half, y, 0];
  for (let i = 1; i <= n * 2; i += 1) {
    const u = i / (n * 2);
    const p: V3 = [-half + u * half * 2, y - Math.sin(u * Math.PI) * 0.45, 0];
    t.flat.quad([[was[0], was[1], 0.01], [p[0], p[1], 0.01], [p[0], p[1] + 0.025, 0.01], [was[0], was[1] + 0.025, 0.01]], UV1, ['#231a18'], [1]);
    t.flat.quad([[p[0], p[1], 0], [was[0], was[1], 0], [was[0], was[1] + 0.025, 0], [p[0], p[1] + 0.025, 0]], UV1, ['#231a18'], [1]);
    if (i % 2) paperLantern(t.neon, t.flat, p[0], p[1] - 0.46, 0, 0.16, 0.4, i % 4 === 1 ? '#e8341e' : '#fff0d4');
    was = p;
  }
}

// ═══════════════ 河岸、橋 ═══════════════
// 一格一格的地：顏色每格差一點點
export function floorTiles(g: Geo, x0: number, x1: number, z0: number, z1: number, size: number, color: string, scale: number, y = 0, seed = 1, vary = 0.1): void {
  const r = seeded(seed * 53 + 11);
  g.at(0, 0, 0);
  for (let x = x0; x < x1 - 0.01; x += size) for (let z = z0; z < z1 - 0.01; z += size) {
    const [a, b] = [Math.min(x1, x + size), Math.min(z1, z + size)];
    g.quad([[x, y, b], [a, y, b], [a, y, z], [x, y, z]], [[x * scale, -b * scale], [a * scale, -b * scale], [a * scale, -z * scale], [x * scale, -z * scale]], [color], [1 - r() * vary], [0, 1, 0]);
  }
}
// 河邊的石牆：dir 1 是朝南（+z）、-1 朝北；上面一條壓邊的石頭
export function quay(t: City, x0: number, x1: number, z: number, dir: 1 | -1, low: number): void {
  t.at(0, 0, 0);
  for (let x = x0; x < x1; x += 12) {
    const b = Math.min(x1, x + 12);
    const p: [V3, V3] = dir > 0 ? [[x, low, z], [b, low, z]] : [[b, low, z], [x, low, z]];
    const uv: UV = [[p[0][0] * 0.4 * dir, low * 0.4], [p[1][0] * 0.4 * dir, low * 0.4], [p[1][0] * 0.4 * dir, 0], [p[0][0] * 0.4 * dir, 0]];
    t.stone.quad([p[0], p[1], [p[1][0], 0.02, z], [p[0][0], 0.02, z]], uv, ['#a59f92'], [0.5, 0.5, 1, 1]);
  }
  for (let x = x0; x < x1; x += 1.6) t.stone.box(x + 0.8, 0.06, z - dir * 0.2, 1.57, 0.16, 0.5, { color: '#b9b3a6', top: '#cac4b6' });
}
export function railing(t: City, x0: number, x1: number, z: number): void {
  const g = t.flat;
  const n = Math.round((x1 - x0) / 1.9);
  const d = (x1 - x0) / n;
  t.at(0, 0, 0);
  for (let i = 0; i <= n; i += 1) { const x = x0 + i * d; g.box(x, 0.58, z, 0.1, 0.94, 0.1, { color: '#4a4d55' }); g.cyl(x, 1.05, z, 0.075, 0.02, 0.09, 8, '#6a6e78'); }
  for (const [y, h] of [[0.96, 0.06], [0.66, 0.035], [0.4, 0.035]] as const) g.box((x0 + x1) / 2, y, z, x1 - x0, h, 0.05, { color: '#5a5d66' });
}
export function streetLamp(t: City, x: number, z: number, y = 0): void {
  const g = t.flat;
  t.at(x, y, z);
  g.cyl(0, 0, 0, 0.16, 0.13, 0.28, 8, '#3a3d45', 0.8, '#4a4d55');
  g.cyl(0, 0.28, 0, 0.055, 0.045, 2.35, 8, '#3f434c', 0.85);
  g.cyl(0, 2.6, 0, 0.13, 0.18, 0.06, 8, '#3a3d45');
  t.neon.cyl(0, 2.66, 0, 0.12, 0.17, 0.34, 8, '#ffe3b0');
  g.cyl(0, 3, 0, 0.23, 0.05, 0.16, 8, '#3a3d45');
  t.lamps.push({ x, y: y + 2.7, z, r: 0.9, hue: '#ffcf90' });
  t.pools.warm.push([x, y + 0.035, z, 3, 0.4]);
}
// 橋：微微拱起的石板橋面、紅棕色的欄杆，四個角有燈
export function bridge(t: City): void {
  const { x, half, z0, z1 } = BRIDGE;
  const N = 18;
  t.at(x, 0, 0);
  const Z = (i: number) => z0 + ((z1 - z0) * i) / N;
  const [red, hi, deep] = ['#7a3a2a', '#a85a3e', '#5a2a1e'];
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [Z(i), Z(i + 1)];
    const [ya, yb] = [bridgeY(a), bridgeY(b)];
    const under = (z: number, y: number) => y - 0.32 - 0.5 * (1 - Math.sin(((z - z0) / (z1 - z0)) * Math.PI)) ** 2;
    const [ua, ub] = [under(a, ya), under(b, yb)];
    t.stone.quad([[-half, yb, b], [half, yb, b], [half, ya, a], [-half, ya, a]], [[0, b * 0.5], [half, b * 0.5], [half, a * 0.5], [0, a * 0.5]], ['#d2cabc'], [i % 2 ? 0.95 : 1]);
    t.stone.quad([[-half, ua, a], [half, ua, a], [half, ub, b], [-half, ub, b]], UV1, ['#9a9488'], [0.55]);
    for (const s of [-1, 1]) {
      const X = s * half;
      const f = (p: readonly [V3, V3, V3, V3], c: string, k: number) => t.stone.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], [[0, 0], [0.5, 0], [0.5, 0.3], [0, 0.3]], [c], [k]);
      f([[X, ub, b], [X, ua, a], [X, ya, a], [X, yb, b]], '#b4aca0', 0.95);
      // 地伏、中間的橫桿、扶手
      for (const [y, h, w, c] of [[0.07, 0.14, 0.2, red], [0.5, 0.08, 0.08, red], [0.86, 0.12, 0.18, hi]] as const) slope(t.flat, s * (half - 0.14), a, b, ya + y, yb + y, w, h, c);
      const [zm, ym] = [(a + b) / 2, (ya + yb) / 2];
      t.flat.box(s * (half - 0.14), ym + 0.44, zm, 0.12, 0.88, 0.12, { color: red });
      t.flat.box(s * (half - 0.14), ya + 0.36, a, 0.06, 0.6, 0.06, { color: deep });
    }
  }
  // 四根大柱子：金色的寶珠、上面一盞燈
  for (const s of [-1, 1]) for (const z of [z0, z1]) {
    const X = s * (half - 0.14);
    t.stone.box(X, 0.6, z, 0.42, 1.2, 0.42, { color: '#b9b3a6', ao: 0.7 });
    t.flat.box(X, 1.24, z, 0.5, 0.1, 0.5, { color: red });
    t.flat.cyl(X, 1.28, z, 0.05, 0.05, 0.86, 8, '#3a3d45');
    t.neon.cyl(X, 2.14, z, 0.13, 0.17, 0.32, 8, '#ffe3b0');
    t.flat.cyl(X, 2.46, z, 0.23, 0.05, 0.16, 8, red);
    t.lamps.push({ x: x + X, y: 2.2, z, r: 1, hue: '#ffcf90' });
    t.pools.warm.push([x + X, 0.04, z, 2.8, 0.4]);
  }
}
// 跟著橋面斜斜的長方條（沿著 z）
function slope(g: Geo, x: number, za: number, zb: number, ya: number, yb: number, w: number, h: number, color: string): void {
  const [l, r] = [x - w / 2, x + w / 2];
  const [a0, a1, b0, b1] = [ya - h / 2, ya + h / 2, yb - h / 2, yb + h / 2];
  g.quad([[l, b1, zb], [r, b1, zb], [r, a1, za], [l, a1, za]], UV1, [color], [1.1]);
  g.quad([[l, a0, za], [r, a0, za], [r, b0, zb], [l, b0, zb]], UV1, [color], [0.6]);
  g.quad([[r, b0, zb], [r, a0, za], [r, a1, za], [r, b1, zb]], UV1, [color], [0.92]);
  g.quad([[l, a0, za], [l, b0, zb], [l, b1, zb], [l, a1, za]], UV1, [color], [0.92]);
}
// 遠遠的另一座橋：只看得到剪影和一排燈
export function farBridge(t: City, x: number): void {
  t.at(x, 0, 0);
  t.stone.box(0, 0.35, 7, 5, 0.6, 18, { color: '#b0aa9e' });
  for (const z of [4.6, 9.4]) t.stone.box(0, -1, z, 4, 2.4, 0.9, { color: '#9a9488' });
  for (const s of [-1, 1]) { t.flat.box(s * 2.3, 1.1, 7, 0.1, 0.1, 17, { color: '#5a5d66' }); for (let k = 0; k < 7; k += 1) { t.flat.box(s * 2.3, 0.9, -1 + k * 2.66, 0.1, 0.6, 0.1, { color: '#5a5d66' }); if (k % 2 === 0) { t.flat.cyl(s * 2.3, 1.1, -1 + k * 2.66, 0.05, 0.05, 2.2, 6, '#3a3d45'); t.neon.cyl(s * 2.3, 3.3, -1 + k * 2.66, 0.2, 0.24, 0.4, 7, '#ffe3b0'); } } }
}

// 對岸看河的長椅（木頭椅面、椅背、鐵腳），坐的人面向 -z
export function riverBench(t: City): void {
  const w = t.wood;
  for (const z of [-0.17, 0, 0.17]) w.box(0, 0.45, z, 2.5, 0.05, 0.145, { color: '#8a5a32', top: '#a8703f', along: true });
  for (const y of [0.68, 0.86]) w.box(0, y, 0.27, 2.5, 0.12, 0.05, { color: '#a8703f', along: true });
  for (const x of [-1.05, 0, 1.05]) { t.flat.box(x, 0.22, 0, 0.07, 0.44, 0.42, { color: '#3a3d45' }); t.flat.box(x, 0.66, 0.31, 0.06, 0.52, 0.05, { color: '#3a3d45' }); }
}

// ═══════════════ 樹 ═══════════════
type Rand = () => number;
export function willow(t: City, x: number, z: number, H: number, spread: number, r: Rand, low = 1.7): void {
  const y = 0;
  const fork = new Vector3(x + 0.2, H * 0.52, z);
  limb(t.bark, new Vector3(x, y - 0.3, z), fork, 0.25, 0.17, '#8a7460');
  t.strands.at(0, 0, 0);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.4;
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.5, H * (0.82 + r() * 0.16), fork.z + Math.sin(a) * spread * 0.5);
    const e = new Vector3(fork.x + Math.cos(a) * spread, q.y - 0.3 - r() * 0.4, fork.z + Math.sin(a) * spread);
    limb(t.bark, fork, q, 0.09, 0.05, '#8a7460');
    limb(t.bark, q, e, 0.05, 0.02, '#8a7460');
    blob(t.leaf, { x: (q.x + e.x) / 2, y: q.y + 0.1, z: (q.z + e.z) / 2, rx: spread * 0.42, ry: 0.42, n: 10, size: 0.8, tones: ['#f2ffd8', '#e0f4c0', '#ffffff'] }, r, 0.3);
    for (let k = 0; k < 10; k += 1) {
      const at = k < 4 ? q.clone().lerp(fork, r() * 0.35) : q.clone().lerp(e, r());
      const top = at.y + 0.15 + r() * 0.2;
      const bottom = Math.max(low + r() * 0.8, top - 3.2 - r() * 1.6);
      const b = r() * Math.PI;
      const [dx, dz] = [Math.cos(b) * 0.36, Math.sin(b) * 0.36];
      const n = new Vector3(Math.cos(a), 0.55, Math.sin(a)).normalize();
      const [X, Z] = [at.x + (r() - 0.5) * 0.9, at.z + (r() - 0.5) * 0.9];
      t.strands.quad([[X - dx, bottom, Z - dz], [X + dx, bottom, Z + dz], [X + dx, top, Z + dz], [X - dx, top, Z - dz]], [[0, 1], [1, 1], [1, 0], [0, 0]], [pick(['#ffffff', '#f0f8d8', '#dcecc4'], r())], [0.95, 0.95, 0.72, 0.72], [n.x, n.y, n.z], true);
    }
  }
}
export function sakura(t: City, x: number, z: number, H: number, r: Rand): void {
  const top = new Vector3(x + (r() - 0.5) * 0.4, H * 0.42, z + (r() - 0.5) * 0.4);
  limb(t.bark, new Vector3(x, -0.2, z), top, 0.2, 0.14, '#7a6258');
  const tones = ['#f6b7c9', '#f9c9d6', '#fbdde5', '#ffeef2'];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * 6.28 + r();
    const q = new Vector3(x + Math.cos(a) * H * 0.27, H * (0.6 + r() * 0.12), z + Math.sin(a) * H * 0.27);
    limb(t.bark, top, q, 0.08, 0.03, '#7a6258');
    blob(t.bloom, { x: q.x, y: q.y, z: q.z, rx: H * 0.22, ry: H * 0.15, n: 26, size: H * 0.17, tones }, r);
  }
  blob(t.bloom, { x, y: H * 0.82, z, rx: H * 0.26, ry: H * 0.17, n: 36, size: H * 0.18, tones }, r);
}

// ═══════════════ 屋形船：船頭朝 +z，水線 y = 0 ═══════════════
export function yakatabune(body: Geo, glow: Geo): void {
  const [L, B] = [9.4, 2.1];
  const N = 12;
  const half = (u: number) => (B / 2) * (u > 0.62 ? Math.max(0.06, 1 - ((u - 0.62) / 0.38) ** 1.7) : u < 0.06 ? 0.86 : 1);
  const top = (u: number) => 0.5 + (u > 0.6 ? ((u - 0.6) / 0.4) ** 2 * 0.55 : 0);
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [i / N, (i + 1) / N];
    const [za, zb] = [(a - 0.5) * L, (b - 0.5) * L];
    for (const s of [-1, 1]) {
      const q = (p: [V3, V3, V3, V3], c: string, k: number[]) => body.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], UV1, [c], k);
      q([[s * half(b) * 0.8, -0.3, zb], [s * half(a) * 0.8, -0.3, za], [s * half(a), top(a), za], [s * half(b), top(b), zb]], '#6a4428', [0.7, 0.7, 1, 1]);
      q([[s * half(b) * 1.04, top(b) - 0.12, zb], [s * half(a) * 1.04, top(a) - 0.12, za], [s * half(a) * 1.04, top(a) + 0.04, za], [s * half(b) * 1.04, top(b) + 0.04, zb]], '#c0503a', [1]);
    }
    body.quad([[-half(b), top(b) - 0.06, zb], [half(b), top(b) - 0.06, zb], [half(a), top(a) - 0.06, za], [-half(a), top(a) - 0.06, za]], UV1, ['#8a5a32'], [i % 2 ? 0.9 : 1], [0, 1, 0]);
  }
  body.quad([[half(0), -0.3, -L / 2], [-half(0), -0.3, -L / 2], [-half(0), 0.5, -L / 2], [half(0), 0.5, -L / 2]], UV1, ['#5a3820'], [0.9]);
  // 船艙：米色的牆、一格一格亮著的紙窗
  const [z0, z1] = [-3.7, 2.2];
  const zc = (z0 + z1) / 2;
  body.box(0, 0.62, zc, 1.76, 0.3, z1 - z0, { color: '#f4f0e6' });
  body.box(0, 1.42, zc, 1.76, 0.1, z1 - z0, { color: '#6a4428' });
  for (const s of [-1, 1]) {
    glow.box(s * 0.82, 1.08, zc, 0.03, 0.62, z1 - z0 - 0.1, { color: '#ffdca0' });
    for (let k = 0; k <= 9; k += 1) body.box(s * 0.85, 1.08, z0 + 0.05 + (k / 9) * (z1 - z0 - 0.1), 0.07, 0.64, 0.07, { color: '#7a5232' });
    body.box(s * 0.85, 1.08, zc, 0.05, 0.03, z1 - z0, { color: '#7a5232' });
    glow.box(0, 1.05, s > 0 ? z1 - 0.02 : z0 + 0.02, 1.5, 0.56, 0.03, { color: '#ffdca0' });
    // 屋頂：兩邊斜的瓦
    const q = (p: [V3, V3, V3, V3], c: string, k: number) => body.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], UV1, [c], [k]);
    for (let k = 0; k < 16; k += 1) { const [a, b] = [z0 - 0.3 + (k / 16) * (z1 - z0 + 0.6), z0 - 0.3 + ((k + 1) / 16) * (z1 - z0 + 0.6)]; q([[s * 1.12, 1.44, b], [s * 1.12, 1.44, a], [0, 1.8, a], [0, 1.8, b]], k % 2 ? '#3d4249' : '#4d535b', 1); }
    body.box(s * 1.1, 1.45, zc, 0.06, 0.07, z1 - z0 + 0.62, { color: '#2e3238' });
    // 紅燈籠一整排
    for (let k = 0; k < 7; k += 1) paperLantern(glow, body, s * 1.12, 1.08, z0 + 0.25 + k * ((z1 - z0 - 0.5) / 6), 0.1, 0.26, '#e8341e');
  }
  body.box(0, 1.82, zc, 0.16, 0.1, z1 - z0 + 0.6, { color: '#2e3238' });
  for (const z of [z0 - 0.28, z1 + 0.28]) body.quad(z > 0 ? [[-1.1, 1.44, z], [1.1, 1.44, z], [0, 1.8, z], [0, 1.8, z]] : [[1.1, 1.44, z], [-1.1, 1.44, z], [0, 1.8, z], [0, 1.8, z]], UV1, ['#f4f0e6'], [1]);
  // 船頭的燈、船尾的舵手台
  body.cyl(0, 0.9, 3.9, 0.03, 0.03, 0.6, 6, '#3a3d45');
  glow.box(0, 1.5, 3.9, 0.16, 0.2, 0.16, { color: '#fff0c8' });
  body.box(0, 0.75, -4.25, 0.5, 0.5, 0.3, { color: '#8a5a32' });
}

// ═══════════════ 福岡塔（遠景）：三角形的塔身、展望台、天線 ═══════════════
export const TOWER = { x: -14, z: -262, h: 122, bands: 20 } as const;
export function tower(g: Geo): void {
  const { x, z, h } = TOWER;
  g.at(x, 0, z);
  const R = (y: number) => 9.5 - (y / h) * 4.6;
  const P = (k: number, y: number): V3 => { const a = (k / 3) * Math.PI * 2 + Math.PI; return [Math.sin(a) * R(y), y, Math.cos(a) * R(y)]; };
  for (let j = 0; j < 14; j += 1) for (let k = 0; k < 3; k += 1) { const [a, b] = [(j / 14) * h, ((j + 1) / 14) * h]; g.quad([P(k, a), P(k + 1, a), P(k + 1, b), P(k, b)], UV1, [['#8fb2cf', '#a4c3da', '#7fa3c2'][k]!], [j % 2 ? 0.94 : 1.04]); }
  g.box(0, 5, 0, 26, 10, 22, { color: '#b8c2cc' });
  g.box(0, h * 0.66, 0, 12.5, 6, 11, { color: '#dfe8ef' });
  g.cyl(0, h, 0, 1, 0.3, 34, 6, '#c9ccd2');
}

// 遠處一整圈的城市剪影，窗戶另外一塊
export function skyline(g: Geo, lights: Geo, cx: number, cz: number, R: number, scale: number, color: string, seed: number, lit: boolean): void {
  const r = seeded(seed);
  for (let a = 0; a < Math.PI * 2;) {
    const [w, h] = [(5 + r() * 8) * scale, (4.5 + r() * r() * 13) * scale];
    const [x, z] = [cx + Math.sin(a) * R, cz + Math.cos(a) * R];
    for (const q of [g, lights]) q.at(x, -1.4, z, a + Math.PI);
    const shade = 0.92 + r() * 0.14;
    g.quad([[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]], UV1, [color], [shade]);
    if (r() < 0.4) g.quad([[-w * 0.2, h, 0], [w * 0.2, h, 0], [w * 0.2, h + 1.4 * scale, 0], [-w * 0.2, h + 1.4 * scale, 0]], UV1, [color], [shade]);
    if (lit) for (let k = 0; k < 9; k += 1) if (r() < 0.6) { const [lx, ly] = [(r() - 0.5) * w * 0.82, h * (0.16 + r() * 0.74)]; lights.quad([[lx - 0.55, ly, 0.4], [lx + 0.55, ly, 0.4], [lx + 0.55, ly + 0.8, 0.4], [lx - 0.55, ly + 0.8, 0.4]], UV1, [pick(['#ffd890', '#ffb870', '#ffe7b4', '#cfe4ff', '#ff8ac0', '#7ae0ff'], r())], [0.6 + r() * 0.6]); }
    a += w / R;
  }
}
// 橘貓、三花貓：蜷著睡
export function cat(t: City, x: number, y: number, z: number, ry: number, coat: readonly [string, string]): void {
  t.at(x, y, z, ry);
  const g = t.flat;
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 1.7; const R = 0.115; g.box(Math.cos(a) * R, 0.075 + Math.sin(i * 0.5) * 0.008, Math.sin(a) * R, 0.12, 0.14 - i * 0.004, 0.12, { color: i % 4 === 1 ? coat[1] : coat[0] }); }
  g.box(0.13, 0.12, 0.02, 0.13, 0.115, 0.12, { color: coat[0] });
  for (const s of [-1, 1]) g.box(0.13, 0.19, 0.02 + s * 0.04, 0.035, 0.045, 0.03, { color: coat[1] });
}
export function bird(g: Geo): void {
  g.at(0, 0, 0);
  for (const s of [-1, 1]) { const p: V3[] = [[0, 0, 0.09], [0, 0, -0.1], [s * 0.42, 0.12, -0.06], [s * 0.24, 0.1, 0.08]]; g.quad(s < 0 ? [p[0]!, p[1]!, p[2]!, p[3]!] : [p[1]!, p[0]!, p[3]!, p[2]!], UV1, ['#ffffff'], [1]); }
  g.box(0, 0, 0, 0.07, 0.06, 0.3, { color: '#f4f6f8' });
}

// ═══════════════ 材質 ═══════════════
// 晚上整條街自己亮一點（越高越弱）：引擎只點亮最近幾盞燈
export function washed(m: MeshLambertMaterial, wash: { value: Color }, fall = 0.1): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uWash = wash;
    sh.vertexShader = `varying float vWashY;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWashY = (modelMatrix * vec4(position, 1.0)).y;');
    sh.fragmentShader = `uniform vec3 uWash;\nvarying float vWashY;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uWash * (.25 + .75 * exp(-max(0., vWashY) * ${fall.toFixed(3)}));`);
  };
  m.customProgramCacheKey = () => `${key}-nk-${fall}`;
  return m;
}
// 霓虹招牌：每塊偶爾閃一下（頂點色的紅是亮度、綠是亂數）
export function flicker(m: MeshBasicMaterial, time: { value: number }, night: { value: number }): MeshBasicMaterial {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uNight = night;
    sh.vertexShader = `uniform float uTime;\nuniform float uNight;\n${sh.vertexShader}`.replace('#include <color_vertex>', `
      float q = color.g * 91.;
      float tick = floor(uTime * 5. + q * 3.7);
      float off = 1. - step(.5, mod(tick, 61.)) * step(.5, mod(tick + 2., 61.));
      vColor = vec4(vec3(color.r * (1. - off * .8 * uNight)), 1.);`);
  };
  m.customProgramCacheKey = () => 'nakasu-sign';
  return m;
}
