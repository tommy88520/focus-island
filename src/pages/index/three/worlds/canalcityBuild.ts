// 運河水都的造型：貼圖、拱窗拱門、彩色石造樓、守時鐘樓、拱廊、貝殼噴泉、石橋、碼頭、船屋、攤船、玻璃工坊、造船屋、水門、路燈、樹、對岸剪影。
// 顏色和東西都照 2D 的 canalcityArt.ts，全部原創。
import { Matrix4, Vector3, type Color, type MeshLambertMaterial, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Lamp } from '../build';
import { hull } from '../canal';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { BRIDGE, CANAL, SIDE, bridgeY, sideY } from './canalcityPath';

type V3 = [number, number, number];
type UV = [number, number][];
export const STONE = { hi: '#fbf3e2', light: '#eee2ca', base: '#dfcfb2', mid: '#c6b293', dark: '#9d8a72', deep: '#6f6156' };
export const TILE = '#d8784f';
export const TEAL = { hi: '#8fd6c8', base: '#4fa79f', dark: '#33797a', deep: '#245a62' };
export const WOOD = { hi: '#d9a870', base: '#b07c4c', dark: '#7f5437', deep: '#533626' };
export const GOLD = { hi: '#ffeaa6', base: '#e9bd55', dark: '#ae8130' };
export const CORAL = '#d98663';
const IRON = '#2f5058';
const CREAM = '#fdf4e2';
const BLOOMS = ['#f2607a', '#ffd35c', '#ffffff', '#f79ac0', '#c79af0', '#ff9a5c'];
const UV1: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];

// ═══════════════ 貼圖（接近白色，顏色用頂點色乘上去）═══════════════
export const plasterTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f3eee6', 0, 0, 64, 64);
  for (let i = 0; i < 60; i += 1) px(c, pick(['#e9e2d8', '#fdfaf4', '#ece5da', '#f8f3ea'], r()), Math.floor(r() * 60), Math.floor(r() * 62), 3 + Math.floor(r() * 9), 1 + Math.floor(r() * 3));
  for (let i = 0; i < 90; i += 1) px(c, pick(['#ddd3c6', '#ffffff', '#d6cabc'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 3; i += 1) { let x = r() * 60; let y = r() * 40; for (let k = 0; k < 9; k += 1) { px(c, '#cdbfae', Math.floor(x), Math.floor(y)); x += r() * 2 - 1; y += 1; } }
}, 31));
// 一塊一塊的石頭（鐘樓、河岸的牆、橋）
export const blockTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let row = 0; row < 4; row += 1) for (let k = 0; k < 3; k += 1) {
    const x = k * 32 - (row % 2) * 16;
    px(c, pick(['#f4ecde', '#ebe1d0', '#f8f2e6', '#e6dbc8'], r()), x, row * 16, 32, 16);
    px(c, '#fffaf0', x, row * 16, 31, 1);
    px(c, '#c9bba4', x, row * 16 + 15, 32, 1);
    px(c, '#cfc2ac', x + 31, row * 16, 1, 16);
    for (let i = 0; i < 7; i += 1) px(c, pick(['#ddd0ba', '#fffaf0', '#d4c6ae'], r()), x + 2 + Math.floor(r() * 26), row * 16 + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 17));
export const barrelTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  for (let row = 0; row < 4; row += 1) for (let k = 0; k < 4; k += 1) {
    const [x, y] = [k * 8, row * 8];
    px(c, pick(['#f2ece6', '#e4dad2', '#fffaf4', '#ead9cc'], r()), x, y, 8, 8);
    px(c, '#ffffff', x + 2, y, 2, 6);
    px(c, '#a99a92', x + 7, y, 1, 8);
    px(c, '#c4b6ac', x, y, 1, 8);
    px(c, '#9c8c84', x + 1, y + 7, 6, 1);
  }
}, 5));
export const louverTexture = (): Texture => tile(paint(16, 32, (c) => {
  px(c, '#f4f0ea', 0, 0, 16, 32);
  for (let y = 2; y < 30; y += 3) { px(c, '#b9b2aa', 2, y + 1, 12, 1); px(c, '#ffffff', 2, y, 12, 1); }
  px(c, '#d2cbc2', 0, 0, 1, 32);
  px(c, '#cfc8c0', 15, 0, 1, 32);
  px(c, '#d8d0c8', 0, 15, 16, 2);
}, 1));
export const pavingTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  for (let row = 0; row < 8; row += 1) for (let x = -(row % 2) * 9; x < 128;) {
    const w = 16 + Math.floor(r() * 12);
    const y = row * 16;
    px(c, pick(['#e2d3b7', '#dccbad', '#e8dabf', '#d8c6a8', '#e0cdb0', '#d9cdb8'], r()), x, y, w, 16);
    px(c, '#efe4cd', x, y, w - 1, 1);
    px(c, '#b7a486', x + w - 1, y, 1, 16);
    px(c, '#b9a688', x, y + 15, w, 1);
    for (let i = 0; i < 4; i += 1) px(c, pick(['#cbb997', '#efe4cd', '#c9b698'], r()), x + 2 + Math.floor(r() * Math.max(1, w - 6)), y + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
    x += w;
  }
}, 97));
// 窗：0 有窗簾、1 有花瓶和人影、2 沒開燈、3 櫥窗。白天、晚上各一張，格子一樣
export const windowTexture = (night: boolean): Texture => tile(paint(128, 48, (c, r) => {
  for (let k = 0; k < 4; k += 1) {
    const x = k * 32;
    const lit = night && k !== 2;
    const wide = k === 3;
    px(c, night ? (lit ? '#ffcf7a' : '#26325a') : '#4b6a7c', x, 0, 32, 48);
    if (lit) { px(c, '#ffe6a8', x + 5, 14, 22, 20); px(c, '#ffb65c', x, 40, 32, 8); }
    if (!night) { for (const [dx, dy, h] of [[4, 6, 12], [18, 20, 14], [8, 30, 9]] as const) { px(c, '#83a9b6', x + dx, dy, 5, h); px(c, '#9fc3cc', x + dx + 5, dy - 2, 2, h); } }
    if (wide) {
      for (let j = 0; j < 6; j += 1) { px(c, pick(['#e9785c', '#f6d06a', '#7fb8a4', '#f0eadc', '#7aa0c8'], r()), x + 3 + j * 5, 33 - (j % 3) * 3, 4, 7 + (j % 3) * 3); px(c, pick(['#d86a50', '#e0b040', '#5a9a88'], r()), x + 4 + j * 5, 17, 3, 5); }
      px(c, night ? '#a5682f' : '#c9b48c', x, 40, 32, 2);
      px(c, night ? '#a5682f' : '#c9b48c', x, 22, 32, 1);
    } else {
      if (k === 0) { px(c, night ? '#fff0cc' : '#c9d6d2', x + 1, 2, 6, 40); px(c, night ? '#fff0cc' : '#c9d6d2', x + 25, 2, 6, 40); }
      if (k === 1) { px(c, night ? '#b06a34' : '#35505e', x + 7, 28, 6, 14); px(c, night ? '#8a9a4a' : '#5a8a5a', x + 5, 20, 10, 9); }
      const bar = night ? '#8a4f28' : '#efe6d2';
      px(c, bar, x + 15, 0, 2, 48);
      px(c, bar, x, 16, 32, 2);
      px(c, bar, x, 31, 32, 2);
    }
    const edge = night ? '#7a4524' : '#e6dcc8';
    px(c, edge, x, 0, 1, 48); px(c, edge, x + 31, 0, 1, 48); px(c, edge, x, 46, 32, 2);
  }
}, 61));
// 拱廊裡的書架（一格一格的書，中間一盞燈）
export const shelfTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#6a4630', 0, 0, 64, 64);
  for (let row = 0; row < 5; row += 1) {
    const y = row * 13;
    px(c, '#4a3022', 0, y + 2, 64, 10);
    for (let x = 1; x < 62;) { const w = 2 + Math.floor(r() * 3); const h = 6 + Math.floor(r() * 4); if (r() < 0.9) px(c, pick(['#d2694f', '#5fa39a', '#e9bd55', '#7a8fb0', '#f2e6cc', '#9c5560', '#4f7f6a'], r()), x, y + 12 - h, w, h); x += w + (r() < 0.2 ? 2 : 0); }
    px(c, '#8f6442', 0, y + 12, 64, 1);
  }
  for (const x of [0, 31, 63]) px(c, '#7f5437', x, 0, 1, 64);
}, 44));
export const bloomTexture = (): Texture => cutout(paint(24, 24, (c, r) => {
  for (let i = 0; i < 26; i += 1) {
    const [a, d] = [r() * 6.28, Math.sqrt(r()) * 9];
    const [x, y] = [Math.floor(11 + Math.cos(a) * d), Math.floor(11 + Math.sin(a) * d)];
    px(c, pick(['#ffffff', '#f4ecec', '#e2d2d4'], r()), x, y, 3, 2);
    px(c, '#ffffff', x + 1, y - 1, 1, 4);
    if (r() < 0.4) px(c, '#ffe9b0', x + 1, y);
  }
}, 9));
// 噴泉四周的鋪石：一圈一圈、貝殼的放射紋
export const mosaicTexture = (): Texture => cutout(paint(192, 192, (c) => {
  const m = 96;
  const img = c.createImageData(192, 192);
  const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] as const;
  for (let y = 0; y < 192; y += 1) for (let x = 0; x < 192; x += 1) {
    const [dx, dy] = [x - m + 0.5, y - m + 0.5];
    const d = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
    if (d > 95) continue;
    const ray = (a * 28) % 1;
    let col = '#eadcc0';
    if (d > 91) col = '#c9b08c';
    else if (d < 40) col = d > 36 ? '#d68e68' : '#eee0c6';
    else if (d < 66 && d > 61) col = '#8fbcb0';
    else if (ray < 0.05) col = '#c9b08c';
    else if (Math.abs(d - 78) < 5 - Math.abs(((a * 14) % 1) - 0.5) * 9) col = Math.floor(a * 14) % 2 ? '#d68e68' : '#5fa39a';
    else if (Math.floor(a * 28) % 2) col = '#e2d0ae';
    const k = 0.95 + (((x * 7 + y * 13) % 5) / 5) * 0.09;
    const [q, g, b] = rgb(col);
    img.data.set([q * k, g * k, b * k, 255], (y * 192 + x) * 4);
  }
  c.putImageData(img, 0, 0);
}, 3));
// 南岸步道的波浪紋（去背）
export const waveTexture = (): Texture => tile(paint(64, 32, (c) => {
  for (let x = 0; x < 64; x += 1) {
    const y = Math.round(12 + Math.sin((x / 64) * Math.PI * 2) * 6);
    px(c, '#5fa39a', x, y, 1, 4);
    px(c, '#d68e68', x, y + 7, 1, 3);
  }
}, 1));
export const clockTexture = (night: boolean): Texture => cutout(paint(96, 96, (c) => {
  const disc = (r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(48, 48, r, 0, 7); c.fill(); };
  disc(47, STONE.hi); disc(44, GOLD.dark); disc(42, GOLD.base); disc(37, night ? '#fff0bd' : '#2f6f84'); disc(23, night ? '#ffe39a' : '#3c8599');
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    c.save(); c.translate(48 + Math.sin(a) * 31, 48 - Math.cos(a) * 31); c.rotate(a);
    px(c, night ? '#a5602f' : GOLD.hi, i % 3 ? -1 : -2, -4, i % 3 ? 2 : 4, 8); c.restore();
  }
}, 1));

// ── 招牌 ──
const SIGNS = [
  ['水巷咖啡', 0], ['面具舖', 0], ['花市', 0], ['海圖行', 0], ['玻璃工坊', 0], ['造船屋', 0], ['水都書庫', 1], ['潮汐書院', 2], ['水上巴士碼頭', 1], ['水都 1 路', 0],
  ['老船夫烤魚船', 3], ['港口蘇打船', 4], ['鐘聲甜點船', 5], ['烤魚串', 0], ['港口蘇打', 0], ['杏仁塔', 0], ['東水門', 1], ['潮位柱', 0], ['小船搭乘處', 1],
] as const;
export type SignName = (typeof SIGNS)[number][0];
const STYLE = [[WOOD.deep, '#f8edd4', WOOD.deep], [GOLD.base, '#33797a', '#fff8e4'], [GOLD.base, '#4b6f92', '#fff8e4'], [CREAM, '#c0563e', '#fff8e4'], [CREAM, '#2f8796', '#fff8e4'], [CREAM, '#c8922e', '#fff8e4']] as const;
export const signTexture = (): Texture => cutout(paint(256, 40 * SIGNS.length, (c) => {
  SIGNS.forEach(([name, k], i) => {
    const [edge, bg, ink] = STYLE[k];
    px(c, edge, 0, i * 40, 256, 40);
    px(c, bg, 4, i * 40 + 4, 248, 32);
    c.fillStyle = ink;
    c.font = '900 27px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const gap = Math.min(40, 226 / name.length);
    [...name].forEach((ch, j) => c.fillText(ch, 128 + (j - (name.length - 1) / 2) * gap, i * 40 + 21));
  });
}, 1));

// ═══════════════ 一整組一起移動的網格 ═══════════════
export class Town {
  plaster = new Geo(0.35);
  stone = new Geo(0.5);
  shut = new Geo(1);
  roof = new Geo(0.55);
  wood = new Geo(1.1);
  flat = new Geo();
  glass = new Geo();
  // gem：路燈、燈籠、彩色玻璃（自己發光，每盞顏色差一點）
  gem = new Geo();
  sign = new Geo();
  leaf = new Geo();
  bloom = new Geo();
  shelf = new Geo();
  cloth = new Geo();
  bark = new Geo(0.5);
  all = [this.plaster, this.stone, this.shut, this.roof, this.wood, this.flat, this.glass, this.gem, this.sign, this.leaf, this.bloom, this.shelf, this.cloth, this.bark];
  private base = new Matrix4();
  private tmp = new Matrix4();
  at(x: number, y: number, z: number, ry = 0): void { this.base.makeRotationY(ry).setPosition(x, y, z); this.home(); }
  home(): void { for (const g of this.all) g.m.copy(this.base); }
  // 在目前這組裡面再移動、轉
  sub(x: number, y: number, z: number, ry = 0): void {
    this.tmp.makeRotationY(ry).setPosition(x, y, z).premultiply(this.base);
    for (const g of this.all) g.m.copy(this.tmp);
  }
  keep(run: () => void): void { const was = this.base.clone(); run(); this.base.copy(was); this.home(); }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.flat.m); }
  label(name: SignName, x: number, y: number, z: number, w: number, h: number): void {
    const i = SIGNS.findIndex((s) => s[0] === name);
    const [v0, v1] = [1 - (i + 1) / SIGNS.length + 0.0004, 1 - i / SIGNS.length - 0.0004];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[0, v0], [1, v0], [1, v1], [0, v1]], ['#ffffff'], [1]);
  }
}

// ═══════════════ 拱、欄杆、球 ═══════════════
const ARC = 7;
const arc = (w: number, spring: number, i: number, n = ARC): [number, number] => { const a = Math.PI * (1 - i / n); return [(Math.cos(a) * w) / 2, spring + (Math.sin(a) * w) / 2]; };
// 填滿的拱（門、玻璃、暗的洞）；x 中間、y 底
export function archFill(g: Geo, x: number, y: number, w: number, h: number, z: number, color: string, uv: readonly [number, number, number, number] = [0, 0, 1, 1]): void {
  const spring = h - w / 2;
  const U = (dx: number, dy: number): [number, number] => [uv[0] + (dx / w + 0.5) * (uv[2] - uv[0]), uv[1] + (dy / h) * (uv[3] - uv[1])];
  g.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + spring, z], [x - w / 2, y + spring, z]], [U(-w / 2, 0), U(w / 2, 0), U(w / 2, spring), U(-w / 2, spring)], [color], [1]);
  for (let i = 0; i < ARC; i += 1) {
    const [a, b] = [arc(w, spring, i), arc(w, spring, i + 1)];
    g.quad([[x, y + spring, z], [x + b[0], y + b[1], z], [x + a[0], y + a[1], z], [x + a[0], y + a[1], z]], [U(0, spring), U(...b), U(...a), U(...a)], [color], [1]);
  }
}
// 拱的石框：厚 t、從 z 往前凸 deep
export function archFrame(g: Geo, x: number, y: number, w: number, h: number, t: number, z: number, deep: number, color: string, jambs = true): void {
  const spring = h - w / 2;
  if (jambs) for (const s of [-1, 1]) g.box(x + s * (w / 2 + t / 2), y + spring / 2, z + deep / 2, t, spring, deep, { color, ao: 0.86 });
  for (let i = 0; i < ARC; i += 1) {
    const [a, b, c, d] = [arc(w, spring, i), arc(w, spring, i + 1), arc(w + t * 2, spring, i), arc(w + t * 2, spring, i + 1)];
    const P = (p: [number, number], k: number): V3 => [x + p[0], y + p[1], z + k];
    const k = i === (ARC - 1) / 2 ? 1.04 : 0.96;
    g.quad([P(a, deep), P(b, deep), P(d, deep), P(c, deep)], [[i * 0.2, 0], [i * 0.2 + 0.2, 0], [i * 0.2 + 0.2, 0.2], [i * 0.2, 0.2]], [color], [k]);
    g.quad([P(c, deep), P(d, deep), P(d, 0), P(c, 0)], UV1, [color], [1]);
    g.quad([P(a, 0), P(b, 0), P(b, deep), P(a, deep)], UV1, [color], [0.7]);
  }
}
// 拱上面的牆：從拱邊補到 top
export function archWall(g: Geo, x: number, y: number, w: number, h: number, top: number, z: number, color: string, k = 0.35): void {
  const spring = h - w / 2;
  for (let i = 0; i < ARC; i += 1) {
    const [a, b] = [arc(w, spring, i), arc(w, spring, i + 1)];
    g.quad([[x + a[0], y + a[1], z], [x + b[0], y + b[1], z], [x + b[0], top, z], [x + a[0], top, z]], [[(x + a[0]) * k, (y + a[1]) * k], [(x + b[0]) * k, (y + b[1]) * k], [(x + b[0]) * k, top * k], [(x + a[0]) * k, top * k]], [color], [0.94, 0.94, 1, 1]);
  }
}
export function ball(g: Geo, x: number, y: number, z: number, r: number, color: string, ky = 1, n = 10, m = 6): void {
  const P = (i: number, j: number): V3 => { const [a, b] = [(i / n) * Math.PI * 2, (j / m) * Math.PI - Math.PI / 2]; return [x + Math.sin(a) * Math.cos(b) * r, y + Math.sin(b) * r * ky, z + Math.cos(a) * Math.cos(b) * r]; };
  for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) {
    const n0 = P(i + 0.5, j + 0.5);
    g.quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], UV1, [color], [0.84 + (j / m) * 0.2], [n0[0] - x, (n0[1] - y) / ky, n0[2] - z]);
  }
}
// 一圈一圈轉出來的（圓頂、水盤、鐘）：profile 是 [半徑, 高]
export function lathe(g: Geo, x: number, y: number, z: number, profile: readonly (readonly [number, number])[], n: number, color: (ring: number, side: number) => string): void {
  for (let j = 0; j + 1 < profile.length; j += 1) for (let i = 0; i < n; i += 1) {
    const P = (k: number, p: readonly [number, number]): V3 => { const a = (k / n) * Math.PI * 2; return [x + Math.sin(a) * p[0], y + p[1], z + Math.cos(a) * p[0]]; };
    const [p, q] = [profile[j]!, profile[j + 1]!];
    const mid = ((i + 0.5) / n) * Math.PI * 2;
    const [dr, dy] = [q[0] - p[0], q[1] - p[1]];
    const len = Math.hypot(dr, dy) || 1;
    g.quad([P(i, p), P(i + 1, p), P(i + 1, q), P(i, q)], [[i * 0.3, p[1] * 0.5], [i * 0.3 + 0.3, p[1] * 0.5], [i * 0.3 + 0.3, q[1] * 0.5], [i * 0.3, q[1] * 0.5]], [color(j, i)], [1], [(Math.sin(mid) * dy) / len, -dr / len, (Math.cos(mid) * dy) / len]);
  }
}
// 石欄杆：沿 x 從 x0 到 x1
export function balustrade(g: Geo, x0: number, x1: number, y: number, z: number, h: number, color = STONE.hi, gap = 0.34): void {
  const w = x1 - x0;
  g.box((x0 + x1) / 2, y + h - 0.05, z, w, 0.1, 0.2, { color });
  g.box((x0 + x1) / 2, y + 0.05, z, w, 0.1, 0.18, { color, ao: 0.8 });
  const n = Math.max(1, Math.round(w / gap));
  for (let i = 0; i < n; i += 1) {
    const x = x0 + ((i + 0.5) / n) * w;
    g.cyl(x, y + 0.1, z, 0.04, 0.075, (h - 0.2) * 0.45, 6, color, 0.8);
    g.cyl(x, y + 0.1 + (h - 0.2) * 0.45, z, 0.075, 0.035, (h - 0.2) * 0.55, 6, color);
  }
}

// ═══════════════ 花、樹、路燈、小東西 ═══════════════
export function flowers(t: Town, x: number, y: number, z: number, w: number, seed: number, hang = 0): void {
  const r = seeded(seed * 71 + 11);
  const n = Math.max(1, Math.round(w / 0.42));
  const tone = BLOOMS[seed % BLOOMS.length]!;
  for (let i = 0; i < n; i += 1) {
    const p = t.world(x + ((i + 0.5) / n - 0.5) * w, y, z);
    blob(t.leaf, { x: p.x, y: p.y + 0.06 - hang * 0.4, z: p.z, rx: 0.2, ry: 0.13 + hang * 0.5, n: 5 + hang * 4, size: 0.34, tones: ['#ffffff', '#e4f4d4', '#cfe4c0'] }, r, 0.3);
    blob(t.bloom, { x: p.x, y: p.y + 0.13 - hang * 0.3, z: p.z, rx: 0.22, ry: 0.12 + hang * 0.4, n: 5 + hang * 2, size: 0.26, tones: [tone, tone, BLOOMS[(seed + 2) % BLOOMS.length]!] }, r, 0.5);
  }
}
export function tree(t: Town, x: number, z: number, H: number, pink: boolean, seed: number, planter = true): void {
  const r = seeded(seed * 37 + 5);
  if (planter) {
    t.at(x, 0, z, seed * 0.3);
    t.stone.cyl(0, 0, 0, 0.98, 0.98, 0.44, 8, STONE.light, 0.8);
    t.stone.cyl(0, 0.44, 0, 1.06, 1.06, 0.1, 8, STONE.hi, 1, '#6a5240');
    for (let i = 0; i < 5; i += 1) { const a = (i / 5) * 6.28; flowers(t, Math.cos(a) * 0.68, 0.6, Math.sin(a) * 0.68, 0.4, seed + i); }
  }
  const top = new Vector3(x + (r() - 0.5) * 0.4, H * 0.5, z + (r() - 0.5) * 0.4);
  limb(t.bark, new Vector3(x, 0.4, z), top, 0.17, 0.12, '#a58a76');
  const g = pink ? t.bloom : t.leaf;
  const tones = pink ? ['#f7b4c4', '#fbd0d8', '#ee9ab0', '#ffe6ea'] : ['#ffffff', '#e8ffd8', '#d2ecc0'];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * 6.28 + r();
    const q = new Vector3(x + Math.cos(a) * H * 0.24, H * (0.62 + r() * 0.12), z + Math.sin(a) * H * 0.24);
    limb(t.bark, top, q, 0.07, 0.03, '#a58a76');
    blob(g, { x: q.x, y: q.y, z: q.z, rx: H * 0.2, ry: H * 0.15, n: 26, size: H * 0.17, tones }, r);
  }
  blob(g, { x, y: H * 0.84, z, rx: H * 0.24, ry: H * 0.17, n: 34, size: H * 0.18, tones }, r);
}
// 路燈的玻璃是工坊燒的，每一盞的顏色都差一點
export const LAMP_HUES = ['#ffc070', '#ffb05c', '#ffd488', '#ff9c78', '#ffc878', '#ff94a0', '#ffd890', '#9fe4cc', '#ffb870', '#c8b0ff'];
export interface HueLamp extends Lamp { hue: string }
export function lampPost(t: Town, lamps: HueLamp[], x: number, z: number, i: number, y = 0, h = 2.55): void {
  t.at(x, y, z, (i % 4) * 0.4);
  const hue = LAMP_HUES[i % LAMP_HUES.length]!;
  const g = t.flat;
  g.cyl(0, 0, 0, 0.17, 0.13, 0.16, 8, IRON, 0.8);
  g.cyl(0, 0.16, 0, 0.09, 0.05, 0.2, 8, IRON);
  g.cyl(0, 0.3, 0, 0.042, 0.036, h - 0.62, 6, '#3b666c');
  g.cyl(0, h * 0.55, 0, 0.065, 0.065, 0.06, 6, GOLD.dark);
  g.cyl(0, h - 0.36, 0, 0.05, 0.17, 0.1, 6, IRON);
  t.gem.cyl(0, h - 0.26, 0, 0.12, 0.17, 0.34, 6, hue, 1);
  for (let k = 0; k < 6; k += 1) { const a = (k / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.152, h - 0.09, Math.cos(a) * 0.152, 0.018, 0.35, 0.018, { color: IRON }); }
  g.cyl(0, h + 0.08, 0, 0.23, 0.05, 0.17, 6, IRON);
  ball(g, 0, h + 0.28, 0, 0.05, GOLD.base, 1, 6, 4);
  lamps.push({ x, y: y + h - 0.1, z, r: 1.15, hue });
}
// 牆上的小燈
export function wallLamp(t: Town, x: number, y: number, z: number, i: number): void {
  t.flat.box(x, y + 0.2, z + 0.12, 0.05, 0.05, 0.26, { color: IRON });
  t.gem.box(x, y, z + 0.22, 0.15, 0.24, 0.15, { color: LAMP_HUES[i % LAMP_HUES.length]! });
  t.flat.cyl(x, y + 0.12, z + 0.22, 0.14, 0.03, 0.1, 6, IRON);
}
export function lemonPot(t: Town, x: number, z: number, seed: number): void {
  t.at(x, 0, z, seed);
  t.flat.cyl(0, 0, 0, 0.2, 0.29, 0.42, 10, '#c9785a', 0.8, '#5a4032');
  t.flat.cyl(0, 0.36, 0, 0.32, 0.32, 0.09, 10, '#e59a78');
  t.flat.cyl(0, 0.4, 0, 0.035, 0.03, 0.55, 6, WOOD.dark);
  const r = seeded(seed * 13 + 3);
  blob(t.leaf, { x, y: 1.18, z, rx: 0.36, ry: 0.36, n: 26, size: 0.36, tones: ['#ffffff', '#e8ffd8', '#cfe8bc'] }, r);
  for (let i = 0; i < 7; i += 1) { const [a, b] = [r() * 6.28, r() * 1.6 - 0.6]; ball(t.flat, Math.cos(a) * 0.38 * Math.cos(b), 1.16 + Math.sin(b) * 0.36, Math.sin(a) * 0.38 * Math.cos(b), 0.058, '#ffd94a', 1.2, 6, 4); }
}
export function crates(t: Town, x: number, z: number, ry: number): void {
  t.at(x, 0, z, ry);
  for (const [dx, dy, col] of [[-0.38, 0, '#f08c4a'], [0.38, 0, '#b8d060'], [-0.05, 0.42, '#f2607a']] as const) {
    t.wood.box(dx, dy + 0.21, 0, 0.7, 0.42, 0.5, { color: WOOD.base, ao: 0.75, along: true, top: WOOD.dark });
    for (const y of [0.1, 0.3]) t.wood.box(dx, dy + y, 0.255, 0.7, 0.07, 0.02, { color: WOOD.hi });
    if (dy || dx > 0) for (let i = 0; i < 8; i += 1) ball(t.flat, dx - 0.24 + (i % 4) * 0.16, dy + 0.44, -0.12 + Math.floor(i / 4) * 0.22, 0.08, col, 1, 6, 4);
  }
}
export function easel(t: Town, x: number, z: number, ry: number): void {
  t.at(x, 0, z, ry);
  for (const s of [-1, 1]) t.wood.box(s * 0.28, 0.72, 0.02, 0.05, 1.45, 0.05, { color: WOOD.dark });
  t.wood.box(0, 0.62, -0.32, 0.05, 1.3, 0.05, { color: WOOD.dark });
  t.wood.box(0, 0.62, 0.07, 0.74, 0.05, 0.12, { color: WOOD.base });
  const g = t.flat;
  g.box(0, 1, 0.06, 0.72, 0.62, 0.035, { color: '#fffaf0' });
  g.box(0, 1.17, 0.082, 0.62, 0.22, 0.01, { color: '#f9d9b8' });
  g.box(0, 0.9, 0.082, 0.62, 0.3, 0.01, { color: '#4fa0a8' });
  g.box(-0.16, 1.06, 0.09, 0.16, 0.14, 0.01, { color: '#e08560' });
  g.box(0.08, 1.1, 0.09, 0.1, 0.22, 0.01, { color: '#efcf86' });
}

// ═══════════════ 房子 ═══════════════
export interface House {
  x: number; z: number; ry: number; w: number; d: number; floors: number;
  wall: string; shutter: string; roof: 'tile' | 'gable' | 'terrace'; awning?: string; sign?: SignName; seed: number;
  // 兩邊、後面也有窗
  sides?: boolean; back?: boolean;
}
const G0 = 2.9;
const FL = 2.35;
function windowAt(t: Town, x: number, y: number, h: House, seed: number, rich: boolean): void {
  const [w, H] = [0.78, 1.45];
  const col = [0, 1, 0, 2, 1][seed % 5]!;
  archFill(t.glass, x, y, w, H, 0.03, '#ffffff', [col / 4 + 0.004, 0, (col + 1) / 4 - 0.004, 1]);
  archFrame(t.stone, x, y, w, H, 0.11, 0, 0.09, STONE.hi);
  t.stone.box(x, y - 0.07, 0.1, 1.22, 0.13, 0.26, { color: STONE.hi, ao: 0.8 });
  for (const s of [-1, 1]) t.shut.quad([[x + s * 0.72 - 0.2, y + 0.03, 0.09], [x + s * 0.72 + 0.2, y + 0.03, 0.09], [x + s * 0.72 + 0.2, y + 1.22, 0.09], [x + s * 0.72 - 0.2, y + 1.22, 0.09]], UV1, [h.shutter], [0.95, 0.95, 1.05, 1.05]);
  if (!rich) return;
  t.flat.box(x, y + 0.02, 0.27, 1.06, 0.17, 0.2, { color: '#b5674a', ao: 0.8 });
  flowers(t, x, y + 0.14, 0.28, 1, seed, seed % 3 === 0 ? 1 : 0);
}
function hipRoof(t: Town, w: number, d: number, y: number, h: number, color: string, over = 0.38): void {
  const [x0, x1, z0, z1] = [-w / 2 - over, w / 2 + over, -d - over, over];
  const inset = Math.min(w, d) * 0.42;
  const [a, b]: [V3, V3] = w >= d ? [[x0 + inset, y + h, -d / 2], [x1 - inset, y + h, -d / 2]] : [[0, y + h, z1 - inset], [0, y + h, z0 + inset]];
  const k = 0.55;
  const L = Math.hypot(h, d / 2) * k;
  const g = t.roof;
  if (w >= d) {
    g.quad([[x0, y, z1], [x1, y, z1], b, a], [[0, 0], [(x1 - x0) * k, 0], [(x1 - x0 - inset) * k, L], [inset * k, L]], [color], [0.94, 0.94, 1.06, 1.06]);
    g.quad([[x1, y, z0], [x0, y, z0], a, b], [[0, 0], [(x1 - x0) * k, 0], [(x1 - x0 - inset) * k, L], [inset * k, L]], [color], [0.94, 0.94, 1.06, 1.06]);
    for (const s of [0, 1]) { const [p, q, e]: [V3, V3, V3] = s ? [[x1, y, z1], [x1, y, z0], b] : [[x0, y, z0], [x0, y, z1], a]; g.quad([p, q, e, e], [[0, 0], [(z1 - z0) * k, 0], [((z1 - z0) / 2) * k, L], [((z1 - z0) / 2) * k, L]], [color], [0.94, 0.94, 1.02, 1.02]); }
  } else {
    for (const s of [0, 1]) { const [p, q, e, f]: [V3, V3, V3, V3] = s ? [[x1, y, z1], [x1, y, z0], b, a] : [[x0, y, z0], [x0, y, z1], a, b]; g.quad([p, q, e, f], [[0, 0], [(z1 - z0) * k, 0], [(z1 - z0 - inset) * k, L], [inset * k, L]], [color], [0.94, 0.94, 1.06, 1.06]); }
    for (const s of [0, 1]) { const [p, q, e]: [V3, V3, V3] = s ? [[x0, y, z1], [x1, y, z1], a] : [[x1, y, z0], [x0, y, z0], b]; g.quad([p, q, e, e], [[0, 0], [(x1 - x0) * k, 0], [((x1 - x0) / 2) * k, L], [((x1 - x0) / 2) * k, L]], [color], [0.94, 0.94, 1.02, 1.02]); }
  }
  // 屋脊、簷口的瓦頭、底面
  t.flat.box((a[0] + b[0]) / 2, y + h + 0.05, (a[2] + b[2]) / 2, Math.abs(b[0] - a[0]) + 0.24, 0.16, Math.abs(b[2] - a[2]) + 0.24, { color: '#ee9c70' });
  t.flat.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], UV1, ['#8a5a48'], [0.7]);
  for (let x = x0 + 0.14; x < x1; x += 0.33) for (const z of [z1, z0]) t.flat.box(x, y + 0.02, z, 0.2, 0.13, 0.08, { color: '#c0623f' });
}
function chimney(t: Town, x: number, y: number, z: number, wall: string): void {
  t.plaster.box(x, y + 0.75, z, 0.5, 1.7, 0.5, { color: wall, ao: 0.85 });
  t.roof.cyl(x, y + 1.55, z, 0.3, 0.62, 0.75, 8, TILE, 0.9, '#4a3432');
  t.stone.cyl(x, y + 2.28, z, 0.66, 0.66, 0.1, 8, STONE.light, 1, '#4a3432');
}
export function house(t: Town, h: House): void {
  t.at(h.x, 0, h.z, h.ry);
  const { w, d, floors: n, seed } = h;
  const H = G0 + (n - 1) * FL + 0.3;
  t.plaster.box(0, H / 2, -d / 2, w, H, d, { color: h.wall, noBottom: true });
  t.stone.box(0, 0.22, -d / 2, w + 0.14, 0.44, d + 0.14, { color: STONE.mid, ao: 0.7, noBottom: true });
  for (let f = 0; f < n - 1; f += 1) t.stone.box(0, G0 + f * FL, -d / 2, w + 0.12, 0.13, d + 0.12, { color: STONE.light });
  t.stone.box(0, H, -d / 2, w + 0.34, 0.24, d + 0.34, { color: STONE.hi, ao: 0.8 });
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.36) t.stone.box(x, H - 0.2, 0.08, 0.16, 0.17, 0.18, { color: STONE.base });
  // 牆角的石塊
  for (let y = 0.6, j = 0; y < H - 0.4; y += 0.42, j += 1) for (const s of [-1, 1]) for (const z of [0, -d]) t.stone.box(s * (w / 2 - (j % 2 ? 0.13 : 0.2)), y, z, j % 2 ? 0.34 : 0.48, 0.36, 0.1, { color: j % 2 ? STONE.light : STONE.hi });
  // 掉了灰泥露出來的磚
  const r = seeded(seed * 97 + 5);
  for (let i = 0; i < 3; i += 1) { const [bx, by] = [(r() - 0.5) * (w - 1.6), 0.6 + r() * 0.5 + (i === 2 ? G0 - 0.2 : 0)]; for (let j = 0; j < 4; j += 1) for (let m = 0; m < 2 + (j % 2); m += 1) t.flat.box(bx + m * 0.25 + (j % 2) * -0.1, by + j * 0.1, 0.005, 0.22, 0.08, 0.02, { color: m % 2 ? '#c27a60' : '#ad6450' }); }
  const cols = Math.max(2, Math.round(w / 1.95));
  const rows = (count: number, width: number, from: number, rich: boolean, k: number) => { for (let f = from; f < n; f += 1) for (let i = 0; i < count; i += 1) windowAt(t, ((i + 0.5) / count - 0.5) * width, (f ? G0 + (f - 1) * FL : 0) + 0.55, h, seed * 5 + f * 3 + i * 2 + k, rich && (seed + f + i) % 2 === 0); };
  rows(cols, w, 1, true, 0);
  // 一樓：門、櫥窗、遮陽棚、招牌
  const doorX = seed % 2 ? w / 2 - 1.05 : -w / 2 + 1.05;
  const shopX = seed % 2 ? -0.62 : 0.62;
  archFill(t.shut, doorX, 0.06, 1, 2.15, 0.05, h.shutter, [0, 0, 2, 2]);
  archFrame(t.stone, doorX, 0, 1, 2.2, 0.17, 0, 0.16, STONE.hi);
  t.stone.box(doorX, 0.06, 0.3, 1.5, 0.12, 0.6, { color: STONE.hi });
  ball(t.flat, doorX + 0.32, 1.02, 0.1, 0.05, GOLD.base, 1, 6, 4);
  wallLamp(t, doorX + (seed % 2 ? -0.85 : 0.85), 2.1, 0, seed);
  const sw = Math.min(2.5, w - 2.4);
  t.glass.quad([[shopX - sw / 2, 0.72, 0.04], [shopX + sw / 2, 0.72, 0.04], [shopX + sw / 2, 2.05, 0.04], [shopX - sw / 2, 2.05, 0.04]], [[0.754, 0.04], [0.996, 0.04], [0.996, 0.96], [0.754, 0.96]], ['#ffffff'], [1]);
  for (const [bx, by, bw, bh] of [[0, 0.66, sw + 0.3, 0.16], [0, 2.12, sw + 0.3, 0.14], [-sw / 2 - 0.07, 1.38, 0.14, 1.4], [sw / 2 + 0.07, 1.38, 0.14, 1.4], [0, 1.38, 0.07, 1.35]] as const) t.wood.box(shopX + bx, by, 0.08, bw, bh, 0.16, { color: h.shutter, along: bw > bh });
  if (h.awning) {
    const N = 9;
    const aw = sw + 0.6;
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [shopX - aw / 2 + (i / N) * aw, shopX - aw / 2 + ((i + 1) / N) * aw];
      const c = i % 2 ? CREAM : h.awning;
      t.flat.quad([[a, 2.08, 1.1], [b, 2.08, 1.1], [b, 2.6, 0.1], [a, 2.6, 0.1]], UV1, [c], [1]);
      t.flat.quad([[a, 1.9, 1.11], [b, 1.9, 1.11], [b, 2.08, 1.1], [a, 2.08, 1.1]], UV1, [c], [0.92]);
    }
  } else flowers(t, shopX, 0.82, 0.24, sw, seed + 2);
  if (h.sign) { t.wood.box(shopX, 2.98, 0.13, 2.2, 0.5, 0.1, { color: WOOD.deep }); t.label(h.sign, shopX, 2.98, 0.19, 2.1, 0.42); }
  // 兩邊、後面
  for (const s of [-1, 1]) if (h.sides) t.keep(() => { t.sub(s * (w / 2), 0, -d / 2, (s * Math.PI) / 2); rows(Math.max(2, Math.round(d / 2.4)), d, 0, true, 3 + s); });
  if (h.back) t.keep(() => { t.sub(0, 0, -d, Math.PI); rows(cols, w, 0, true, 7); });
  if (h.roof === 'tile') {
    hipRoof(t, w, d, H + 0.12, 1.55, TILE);
    chimney(t, seed % 2 ? -w / 4 : w / 4, H + 0.4, -d * 0.34, h.wall);
  } else if (h.roof === 'gable') {
    // 弧線的山牆，中間一扇圓窗；後面是直的瓦屋頂
    const shape = (u: number) => (Math.abs(u) > 0.62 ? 0.45 + (1 - Math.abs(u)) * 0.7 : 0.72 + Math.cos((u / 0.62) * Math.PI * 0.5) ** 0.8 * 2.15);
    const N = 18;
    for (let i = 0; i < N; i += 1) {
      const [u, v] = [(i / N) * 2 - 1, ((i + 1) / N) * 2 - 1];
      const [xa, xb, ya, yb] = [(u * w) / 2, (v * w) / 2, H + shape(u), H + shape(v)];
      for (const z of [0.02, -0.34]) t.plaster.quad([[xa, H, z], [xb, H, z], [xb, yb, z], [xa, ya, z]], [[xa * 0.35, H * 0.35], [xb * 0.35, H * 0.35], [xb * 0.35, yb * 0.35], [xa * 0.35, ya * 0.35]], [h.wall], [1]);
      t.stone.quad([[xa, ya, 0.1], [xb, yb, 0.1], [xb, yb, -0.4], [xa, ya, -0.4]], UV1, [STONE.hi], [1]);
      t.stone.quad([[xa, ya - 0.17, 0.1], [xb, yb - 0.17, 0.1], [xb, yb, 0.1], [xa, ya, 0.1]], UV1, [STONE.hi], [0.96]);
    }
    const [cy, R] = [H + 1.35, 0.46];
    for (let i = 0; i < 12; i += 1) {
      const [a, b] = [(i / 12) * 6.2832, ((i + 1) / 12) * 6.2832];
      const p = (q: number, k: number, z: number): V3 => [Math.cos(q) * k, cy + Math.sin(q) * k, z];
      const m = (q: number): [number, number] => [0.125 + Math.cos(q) * 0.1, 0.5 + Math.sin(q) * 0.3];
      t.glass.quad([[0, cy, 0.05], p(a, R, 0.05), p(b, R, 0.05), p(b, R, 0.05)], [[0.125, 0.5], m(a), m(b), m(b)], ['#ffffff'], [1]);
      t.stone.quad([p(a, R, 0.12), p(a, R + 0.14, 0.12), p(b, R + 0.14, 0.12), p(b, R, 0.12)], UV1, [STONE.hi], [1]);
    }
    ball(t.flat, 0, H + 3.05, -0.14, 0.17, GOLD.base, 1, 8, 5);
    const top = H + 2;
    for (const s of [-1, 1]) t.roof.quad(s > 0 ? [[w / 2 + 0.3, H + 0.1, -0.3], [w / 2 + 0.3, H + 0.1, -d - 0.3], [0, top, -d - 0.3], [0, top, -0.3]] : [[-w / 2 - 0.3, H + 0.1, -d - 0.3], [-w / 2 - 0.3, H + 0.1, -0.3], [0, top, -0.3], [0, top, -d - 0.3]], [[0, 0], [d * 0.55, 0], [d * 0.55, 1.8], [0, 1.8]], [TILE], [0.94, 0.94, 1.06, 1.06]);
    t.plaster.quad([[w / 2, H, -d], [-w / 2, H, -d], [0, top - 0.1, -d], [0, top - 0.1, -d]], [[0, 0], [2, 0], [1, 1], [1, 1]], [h.wall], [0.95]);
    chimney(t, w * 0.28, H + 0.4, -d * 0.6, h.wall);
  } else {
    // 屋頂露台：石欄杆、木架、藤和花、曬的布
    balustrade(t.stone, -w / 2, w / 2, H + 0.12, 0.02, 0.72);
    balustrade(t.stone, -w / 2, w / 2, H + 0.12, -d, 0.72, STONE.hi, 0.6);
    for (const s of [-1, 1]) t.keep(() => { t.sub(s * (w / 2), 0, -d / 2, (s * Math.PI) / 2); balustrade(t.stone, -d / 2, d / 2, H + 0.12, 0, 0.72, STONE.hi, 0.5); });
    const [px0, pw] = [w / 2 - 0.55, w - 1.1];
    for (const x of [-px0, px0]) for (const z of [-0.7, -3.1]) t.wood.box(x, H + 1.3, z, 0.12, 2.4, 0.12, { color: WOOD.dark });
    for (const z of [-0.7, -3.1]) t.wood.box(0, H + 2.5, z, pw + 0.4, 0.13, 0.1, { color: WOOD.base, along: true });
    for (let x = -px0; x <= px0 + 0.01; x += pw / 7) t.wood.box(x, H + 2.6, -1.9, 0.08, 0.1, 3, { color: WOOD.hi, along: true });
    flowers(t, 0, H + 2.7, -0.6, pw, seed + 3, 1);
    flowers(t, 0, H + 2.7, -2.2, pw, seed + 1);
    t.wood.box(0, H + 0.75, -1.8, 1.5, 0.08, 0.9, { color: WOOD.hi });
    for (const [x, c] of [[-0.9, '#e9785c'], [0, '#fbf3e0'], [0.9, '#7fc0b4']] as const) t.cloth.quad([[x - 0.35, H + 1.35, -3.1], [x + 0.35, H + 1.35, -3.1], [x + 0.35, H + 2.42, -3.1], [x - 0.35, H + 2.42, -3.1]], [[0, 1], [1, 1], [1, 0], [0, 0]], [c], [1]);
    for (const s of [-1, 1]) flowers(t, s * w * 0.3, H + 0.95, 0.1, 1.2, seed + 4 + s, 1);
  }
}
// 後排、遠一點的房子：只有牆、屋頂、幾扇亮的窗
export function plainHouse(t: Town, x: number, z: number, w: number, d: number, floors: number, wall: string, seed: number, ry = 0): void {
  t.at(x, 0, z, ry);
  const H = G0 + (floors - 1) * FL;
  t.plaster.box(0, H / 2, -d / 2, w, H, d, { color: wall, noBottom: true });
  t.stone.box(0, H, -d / 2, w + 0.3, 0.2, d + 0.3, { color: STONE.light });
  const pane = (cx: number, y: number, col: number) => {
    t.stone.box(cx, y + 0.7, 0.01, 1.02, 1.66, 0.06, { color: STONE.hi });
    t.glass.quad([[cx - 0.38, y, 0.05], [cx + 0.38, y, 0.05], [cx + 0.38, y + 1.4, 0.05], [cx - 0.38, y + 1.4, 0.05]], [[col / 4 + 0.004, 0], [(col + 1) / 4 - 0.004, 0], [(col + 1) / 4 - 0.004, 1], [col / 4 + 0.004, 1]], ['#ffffff'], [1]);
  };
  const side = (len: number, k: number) => { const n = Math.max(2, Math.round(len / 2.1)); for (let f = 0; f < floors; f += 1) for (let i = 0; i < n; i += 1) pane(((i + 0.5) / n - 0.5) * len, (f ? G0 + (f - 1) * FL : 0) + 0.7, [0, 2, 1, 0, 2, 1, 1][(seed + f * 3 + i * 5 + k) % 7]!); };
  side(w, 0);
  for (const s of [-1, 1]) t.keep(() => { t.sub(s * (w / 2), 0, -d / 2, (s * Math.PI) / 2); side(d, 2 + s); });
  t.keep(() => { t.sub(0, 0, -d, Math.PI); side(w, 5); });
  hipRoof(t, w, d, H + 0.1, 1.5, seed % 4 === 1 ? '#c86a48' : TILE);
  if (seed % 2) chimney(t, w * 0.24, H + 0.3, -d * 0.4, wall);
}

// ═══════════════ 守時鐘樓 ═══════════════
export const TOWER = { x: BRIDGE.x, z: -54.2, half: 2.35, clockY: 11.4, bellY: 15.9 } as const;
export function clockTower(t: Town): void {
  const { half: a } = TOWER;
  t.at(TOWER.x, 0, TOWER.z - a);
  const S = t.stone;
  const body = 13.6;
  S.box(0, body / 2, 0, a * 2, body, a * 2, { color: '#efdcbc', ao: 0.92, noBottom: true });
  S.box(0, 0.4, 0, a * 2 + 0.6, 0.8, a * 2 + 0.6, { color: STONE.mid, ao: 0.7 });
  // 珊瑚色的腰帶
  for (const y of [4.3, 8.7, body - 0.1]) {
    S.box(0, y + 0.34, 0, a * 2 + 0.5, 0.2, a * 2 + 0.5, { color: STONE.hi });
    t.flat.box(0, y + 0.08, 0, a * 2 + 0.3, 0.34, a * 2 + 0.3, { color: CORAL });
    S.box(0, y - 0.16, 0, a * 2 + 0.36, 0.14, a * 2 + 0.36, { color: STONE.light });
  }
  for (let k = 0; k < 4; k += 1) t.keep(() => {
    t.sub(0, 0, 0, (k * Math.PI) / 2);
    const z = a;
    // 壁柱、窗、鐘面的框
    for (const s of [-1, 1]) for (const [y0, h] of [[0.8, 3.3], [4.8, 3.6], [9.2, 4.1]] as const) S.box(s * (a - 0.24), y0 + h / 2, z + 0.06, 0.46, h, 0.18, { color: STONE.hi });
    for (const x of [-0.85, 0.85]) { archFill(t.glass, x, 5.2, 0.8, 2.6, z + 0.03, '#ffffff', [0.004, 0, 0.246, 1]); archFrame(S, x, 5.2, 0.8, 2.6, 0.15, z, 0.12, STONE.hi); S.box(x, 5.12, z + 0.1, 1.2, 0.16, 0.28, { color: STONE.hi }); }
    if (k) archFill(t.glass, 0, 1.3, 0.9, 2.3, z + 0.03, '#ffffff', [0.254, 0, 0.496, 1]);
    if (k) archFrame(S, 0, 1.3, 0.9, 2.3, 0.16, z, 0.12, STONE.hi);
    // 鐘室：四根柱子、每邊一個拱
    const y0 = body + 0.3;
    for (const s of [-1, 1]) S.box(s * (a - 0.42), y0 + 1.65, a - 0.42, 0.72, 3.3, 0.72, { color: '#ecd9b8' });
    archWall(S, 0, y0, 2.9, 2.75, y0 + 3.3, a - 0.1, '#ecd9b8', 0.5);
    archFrame(S, 0, y0, 2.9, 2.75, 0.2, a - 0.12, 0.12, STONE.hi, false);
    balustrade(S, -1.5, 1.5, y0, a - 0.2, 0.7);
    // 角落的小尖頂
    S.cyl(a - 0.1, body + 3.75, a - 0.1, 0.24, 0.2, 0.5, 6, STONE.hi);
    t.flat.cyl(a - 0.1, body + 4.25, a - 0.1, 0.24, 0.02, 0.75, 6, TEAL.base);
  });
  const top = body + 3.6;
  S.box(0, top + 0.12, 0, a * 2 + 0.6, 0.3, a * 2 + 0.6, { color: STONE.hi });
  S.box(0, body + 0.24, 0, a * 2 - 0.2, 0.16, a * 2 - 0.2, { color: STONE.mid });
  // 青綠色的圓頂、金色的尖
  S.cyl(0, top + 0.27, 0, 2.05, 2.05, 0.55, 16, STONE.light, 0.9);
  lathe(t.flat, 0, top + 0.8, 0, [[2.2, 0], [2.22, 0.5], [2.02, 1.2], [1.6, 1.85], [1.02, 2.4], [0.42, 2.72], [0.3, 2.8]], 16, (j, i) => (i % 4 === 0 ? TEAL.hi : j % 2 ? TEAL.base : '#489c95'));
  S.cyl(0, top + 3.55, 0, 0.34, 0.3, 0.6, 8, STONE.hi);
  t.flat.cyl(0, top + 4.15, 0, 0.42, 0.06, 0.7, 8, TEAL.dark);
  ball(t.flat, 0, top + 4.95, 0, 0.19, GOLD.hi, 1, 8, 6);
  t.flat.cyl(0, top + 5.05, 0, 0.05, 0.015, 1.1, 6, GOLD.base);
  // 鐘室裡的燈
  for (const s of [-1, 1]) t.gem.box(s * 1.1, body + 3.1, 0, 0.26, 0.34, 0.26, { color: '#ffc070' });
  // 大門
  archFill(t.shut, 0, 0.1, 1.9, 3.3, a + 0.06, TEAL.dark, [0, 0, 3, 3]);
  archFrame(S, 0, 0, 1.9, 3.4, 0.34, a, 0.34, STONE.hi);
  archFrame(t.flat, 0, 0, 2.58, 3.74, 0.14, a, 0.26, CORAL);
  ball(t.flat, 0, 3.75, a + 0.36, 0.2, GOLD.base, 1, 8, 5);
  for (const s of [-1, 1]) wallLamp(t, s * 1.75, 2.3, a, 2 + s);
  for (const [y, w, z] of [[0.09, 4, 0.9], [0.27, 3.2, 0.6]] as const) S.box(0, y, a + z, w, 0.18, 0.9, { color: STONE.hi });
}
// 兩翼的拱廊：一樓五個拱、裡面是書架；二樓長窗、石欄杆
export function hall(t: Town, x: number, w: number, side: 0 | 1): void {
  const z = -53.4;
  t.at(x, 0, z);
  const wall = side ? '#f0d9b8' : '#f3e0c0';
  const S = t.stone;
  const [G, H, d, deep] = [3.6, 7.1, 7.5, 1.7];
  const n = 5;
  const step = w / n;
  t.plaster.box(0, (G + H) / 2, -d / 2, w, H - G, d, { color: wall });
  t.plaster.box(0, G / 2, -deep - (d - deep) / 2, w, G, d - deep, { color: wall, noBottom: true });
  for (let i = 0; i <= n; i += 1) {
    const px0 = -w / 2 + i * step;
    for (const zz of [-0.22]) { S.box(px0, 1.2, zz, 0.42, 2.4, 0.44, { color: STONE.hi, ao: 0.85 }); S.box(px0, 2.42, zz, 0.54, 0.16, 0.54, { color: STONE.light }); S.box(px0, 0.12, zz, 0.56, 0.24, 0.56, { color: STONE.mid }); }
  }
  for (let i = 0; i < n; i += 1) {
    const cx = -w / 2 + (i + 0.5) * step;
    const aw = step - 0.42;
    archWall(t.plaster, cx, 0, aw, 2.45 + aw / 2, G, 0, wall);
    archFrame(S, cx, 0, aw, 2.45 + aw / 2, 0.13, -0.06, 0.12, STONE.hi, false);
    // 書架、長凳、吊燈
    t.shelf.quad([[cx - aw / 2, 0.1, -deep + 0.05], [cx + aw / 2, 0.1, -deep + 0.05], [cx + aw / 2, 2.7, -deep + 0.05], [cx - aw / 2, 2.7, -deep + 0.05]], [[i * 0.3, 0], [i * 0.3 + 0.9, 0], [i * 0.3 + 0.9, 1], [i * 0.3, 1]], ['#ffffff'], [1]);
    t.flat.cyl(cx, 2.75, -0.95, 0.012, 0.012, 0.8, 4, IRON);
    t.gem.cyl(cx, 2.5, -0.95, 0.08, 0.13, 0.26, 6, LAMP_HUES[(i * 3 + side) % LAMP_HUES.length]!);
    t.wood.box(cx, 0.36, -1.25, aw * 0.8, 0.07, 0.36, { color: WOOD.base, along: true });
    archFill(t.glass, cx, G + 0.55, 0.92, 2.15, 0.03, '#ffffff', [[0, 0.25, 0, 0.25, 0][i]! + 0.004, 0, [0, 0.25, 0, 0.25, 0][i]! + 0.246, 1]);
    archFrame(S, cx, G + 0.55, 0.92, 2.15, 0.14, 0, 0.1, STONE.hi);
  }
  S.box(0, G + 0.05, 0.12, w + 0.3, 0.22, 0.7, { color: STONE.hi, ao: 0.8 });
  balustrade(S, -w / 2, w / 2, G + 0.14, 0.36, 0.62);
  S.box(0, H, -d / 2, w + 0.4, 0.26, d + 0.4, { color: STONE.hi });
  for (let q = -w / 2 + 0.2; q < w / 2; q += 0.4) S.box(q, H - 0.22, 0.1, 0.18, 0.18, 0.2, { color: STONE.base });
  hipRoof(t, w, d, H + 0.13, 1.7, TILE);
  for (const q of [-w / 2 + 0.4, 0, w / 2 - 0.4]) { S.box(q, H + 0.45, 0.2, 0.34, 0.6, 0.34, { color: STONE.light }); ball(S, q, H + 0.95, 0.2, 0.22, STONE.hi, 1, 8, 5); }
  t.wood.box(0, G - 0.18, 0.5, 2.7, 0.6, 0.08, { color: WOOD.deep });
  t.label(side ? '潮汐書院' : '水都書庫', 0, G - 0.18, 0.55, 2.6, 0.52);
}
export const FOUNTAIN = { x: BRIDGE.x, z: -49.4 } as const;
export function fountain(t: Town): void {
  t.at(FOUNTAIN.x, 0, FOUNTAIN.z);
  lathe(t.stone, 0, 0, 0, [[1.95, 0], [2, 0.12], [1.85, 0.2], [1.85, 0.46], [2, 0.52], [2, 0.62], [1.7, 0.62], [1.66, 0.3]], 20, (j) => (j === 3 || j === 5 ? STONE.hi : STONE.light));
  lathe(t.stone, 0, 0, 0, [[0.5, 0.1], [0.42, 0.5], [0.24, 0.7], [0.22, 1.15], [0.34, 1.3]], 10, () => STONE.hi);
  // 扇貝造型的水盤：一瓣一瓣
  const N = 16;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [(i / N) * 6.2832, ((i + 1) / N) * 6.2832];
    const m = (a + b) / 2;
    const p = (q: number, r: number, y: number): V3 => [Math.sin(q) * r, y, Math.cos(q) * r];
    const c = i % 2 ? '#f4cfb8' : '#fbe6d4';
    t.flat.quad([p(a, 0.3, 1.25), p(b, 0.3, 1.25), p(b, 0.95, 1.62), p(a, 0.95, 1.62)], UV1, [c], [0.8, 0.8, 1, 1]);
    t.flat.quad([p(a, 0.95, 1.62), p(m, 1.1, 1.7), p(b, 0.95, 1.62), p(b, 0.8, 1.6)], UV1, ['#fff2e4'], [1], [0, 1, 0]);
    t.flat.quad([p(a, 0.95, 1.62), p(b, 0.95, 1.62), p(b, 0, 1.55), p(a, 0, 1.55)], UV1, ['#7cc8c8'], [1], [0, 1, 0]);
    t.flat.quad([p(a, 1.7, 0.5), p(b, 1.7, 0.5), p(b, 0, 0.5), p(a, 0, 0.5)], UV1, [i % 3 ? '#58b0b6' : '#6cc0c2'], [1], [0, 1, 0]);
  }
  ball(t.gem, 0, 1.86, 0, 0.22, '#fff2e0', 1, 10, 7);
}

// ═══════════════ 橋 ═══════════════
// 主運河的大石橋：一個大橋洞、磁磚腰線、石欄杆、四盞燈
export function grandBridge(t: Town, lamps: HueLamp[]): void {
  const { x: X, half: W, z0, z1 } = BRIDGE;
  t.at(0, 0, 0);
  const S = t.stone;
  const N = 34;
  const zs = Array.from({ length: N + 1 }, (_, i) => z0 + ((z1 - z0) * i) / N);
  const [R, C] = [5.75, CANAL.mid];
  // 橋洞的弧：從水面下 0.9 公尺起，中間到橋面下 0.42
  const under = (z: number) => { const q = (z - C) / R; return Math.abs(q) >= 1 ? -3 : -1 + (BRIDGE.rise - 0.42 + 1) * Math.sqrt(1 - q * q); };
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [zs[i]!, zs[i + 1]!];
    const [ya, yb] = [bridgeY(a), bridgeY(b)];
    // 橋面：中間一條磁磚，兩邊石板，一階一階的線
    const uv = (x: number, z: number): [number, number] => [x * 0.5, z * 0.5];
    for (const [x0, x1, c] of [[-W, -0.52, '#ecdfc6'], [-0.52, -0.4, STONE.hi], [-0.4, 0.4, '#67aca2'], [0.4, 0.52, STONE.hi], [0.52, W, '#ecdfc6']] as const) S.quad([[X + x0, ya, a], [X + x1, ya, a], [X + x1, yb, b], [X + x0, yb, b]], [uv(x0, a), uv(x1, a), uv(x1, b), uv(x0, b)], [c], [i % 2 ? 0.94 : 1.02]);
    S.box(X, ya + 0.012, a, W * 2, 0.03, 0.06, { color: STONE.mid });
    if (i % 2 && i > 1 && i < N - 1) { t.flat.box(X, ya + 0.016, (a + b) / 2, 0.42, 0.03, 0.42, { color: '#f3e3c4' }); t.flat.box(X, ya + 0.024, (a + b) / 2, 0.18, 0.03, 0.18, { color: '#d68e68' }); }
    for (const s of [-1, 1]) {
      const x = X + s * (W + 0.22);
      // 側牆：弧的兩邊細分，邊才圓
      for (let k = 0; k < 4; k += 1) {
        const [p, q] = [a + ((b - a) * k) / 4, a + ((b - a) * (k + 1)) / 4];
        const [up, uq] = [under(p), under(q)];
        const [tp, tq] = [bridgeY(p) + 0.04, bridgeY(q) + 0.04];
        S.quad([[x, up, p], [x, uq, q], [x, tq, q], [x, tp, p]], [[p * 0.5, up * 0.5], [q * 0.5, uq * 0.5], [q * 0.5, tq * 0.5], [p * 0.5, tp * 0.5]], ['#e6d5b4'], [0.86, 0.86, 1, 1], [s, 0, 0]);
        if (up > -3 && uq > -3) {
          // 拱圈的石塊、橋洞的底
          const [op, oq] = [Math.min(up + 0.42, tp), Math.min(uq + 0.42, tq)];
          const e = x + s * 0.07;
          S.quad([[e, up, p], [e, uq, q], [e, oq, q], [e, op, p]], UV1, [k % 2 ? STONE.hi : STONE.light], [1], [s, 0, 0]);
          if (s > 0) S.quad([[X - W - 0.29, up, p], [X + W + 0.29, up, p], [X + W + 0.29, uq, q], [X - W - 0.29, uq, q]], [[0, p * 0.5], [2.3, p * 0.5], [2.3, q * 0.5], [0, q * 0.5]], ['#cdb996'], [0.78]);
        }
      }
      // 腰線、欄杆
      S.quad([[x + s * 0.12, ya - 0.02, a], [x + s * 0.12, yb - 0.02, b], [x + s * 0.12, yb + 0.16, b], [x + s * 0.12, ya + 0.16, a]], UV1, [STONE.hi], [1], [s, 0, 0]);
      const rail = (y: number, h: number, w: number) => {
        const [l, r] = [x - w / 2, x + w / 2];
        S.quad([[l, ya + y + h, a], [r, ya + y + h, a], [r, yb + y + h, b], [l, yb + y + h, b]], UV1, [STONE.hi], [1.03], [0, 1, 0]);
        for (const q of [l, r]) S.quad([[q, ya + y, a], [q, yb + y, b], [q, yb + y + h, b], [q, ya + y + h, a]], UV1, [STONE.hi], [0.9, 0.9, 1, 1], [q === l ? -1 : 1, 0, 0]);
      };
      rail(0.03, 0.12, 0.34);
      rail(0.66, 0.12, 0.34);
      for (const k of [0.25, 0.75]) { const [z, y] = [a + (b - a) * k, ya + (yb - ya) * k + 0.14]; S.cyl(x, y, z, 0.05, 0.085, 0.24, 6, STONE.hi, 0.85); S.cyl(x, y + 0.24, z, 0.085, 0.045, 0.3, 6, STONE.hi); }
    }
  }
  // 橋頭的石柱（貝殼球）、中間的燈
  for (const s of [-1, 1]) {
    const x = X + s * (W + 0.22);
    for (const z of [z0 - 0.1, z1 + 0.1]) { S.box(x, 0.5, z, 0.56, 1, 0.56, { color: STONE.hi, ao: 0.8 }); S.box(x, 1.04, z, 0.68, 0.12, 0.68, { color: STONE.light }); ball(S, x, 1.26, z, 0.2, STONE.hi, 1, 10, 6); }
    // 拱頂的貝殼
    for (let i = 0; i < 5; i += 1) { const a = (i / 4 - 0.5) * 1.9; t.flat.box(x + s * 0.14, BRIDGE.rise - 0.28 + Math.cos(a) * 0.26, C + Math.sin(a) * 0.3, 0.1, 0.32, 0.17, { color: i % 2 ? '#fbe6d4' : '#f4cfb8' }); }
    ball(t.flat, x + s * 0.17, BRIDGE.rise - 0.36, C, 0.13, GOLD.base, 1, 8, 5);
  }
  let i = 0;
  for (const s of [-1, 1]) for (const z of [C - 4.6, C + 4.6]) { const x = X + s * (W + 0.22); const y = bridgeY(z); t.at(0, 0, 0); S.box(x, y + 0.42, z, 0.5, 0.9, 0.5, { color: STONE.hi }); lampPost(t, lamps, x, z, [0, 5, 7, 2][i]!, y + 0.86, 1.75); i += 1; }
}
// 小水道上的拱橋（東西向）；k 是沿著 z 的位置、x 是水道中間
export function smallBridge(t: Town, cx: number, z: number, W: number, high: (x: number) => number, x0: number, x1: number, water: number): void {
  t.at(0, 0, 0);
  const S = t.stone;
  const N = 20;
  const R = 1.8;
  const top = high(cx);
  const under = (x: number) => { const q = (x - cx) / R; return Math.abs(q) >= 1 ? -3 : water - 0.2 + (top - 0.3 - water + 0.2) * Math.sqrt(1 - q * q); };
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [x0 + ((x1 - x0) * i) / N, x0 + ((x1 - x0) * (i + 1)) / N];
    const [ya, yb] = [high(a), high(b)];
    S.quad([[a, ya, z + W], [b, yb, z + W], [b, yb, z - W], [a, ya, z - W]], [[a * 0.5, 0], [b * 0.5, 0], [b * 0.5, W], [a * 0.5, W]], ['#ecdfc6'], [i % 2 ? 0.94 : 1.02]);
    for (const s of [-1, 1]) {
      const q = z + s * (W + 0.16);
      for (let k = 0; k < 3; k += 1) {
        const [m, n] = [a + ((b - a) * k) / 3, a + ((b - a) * (k + 1)) / 3];
        S.quad([[m, under(m), q], [n, under(n), q], [n, high(n) + 0.05, q], [m, high(m) + 0.05, q]], [[m * 0.5, under(m) * 0.5], [n * 0.5, under(n) * 0.5], [n * 0.5, high(n) * 0.5], [m * 0.5, high(m) * 0.5]], ['#e6d5b4'], [0.86, 0.86, 1, 1], [0, 0, s]);
        if (s > 0 && under(m) > -3 && under(n) > -3) S.quad([[m, under(m), z - W], [n, under(n), z - W], [n, under(n), z + W], [m, under(m), z + W]], UV1, ['#cdb996'], [0.76]);
      }
      S.quad([[a, ya + 0.56, q + 0.15], [b, yb + 0.56, q + 0.15], [b, yb + 0.56, q - 0.15], [a, ya + 0.56, q - 0.15]], UV1, [STONE.hi], [1.03], [0, 1, 0]);
      for (const e of [-0.15, 0.15]) S.quad([[a, ya, q + e], [b, yb, q + e], [b, yb + 0.56, q + e], [a, ya + 0.56, q + e]], [[a * 0.5, 0], [b * 0.5, 0], [b * 0.5, 0.28], [a * 0.5, 0.28]], [STONE.light], [0.86, 0.86, 1, 1], [0, 0, Math.sign(e)]);
    }
  }
  for (const s of [-1, 1]) for (const x of [x0, x1]) { S.box(x, 0.42, z + s * (W + 0.16), 0.46, 0.84, 0.46, { color: STONE.hi, ao: 0.8 }); ball(S, x, 1, z + s * (W + 0.16), 0.2, STONE.hi, 1, 8, 5); }
}
export const sideBridge = (t: Town, water: number) => smallBridge(t, (SIDE.x0 + SIDE.x1) / 2, SIDE.z, SIDE.half, sideY, SIDE.x0, SIDE.x1, water);

// ═══════════════ 岸：石板地、面向水的石牆 ═══════════════
// 矩形的一塊地；open 是哪幾邊有水（北、東、南、西）
export function island(t: Town, paving: Geo, x0: number, x1: number, z0: number, z1: number, open: readonly [boolean, boolean, boolean, boolean]): [number, number, number, number][] {
  const k = 0.25;
  const [nx, nz] = [Math.ceil((x1 - x0) / 9), Math.ceil((z1 - z0) / 9)];
  for (let i = 0; i < nx; i += 1) for (let j = 0; j < nz; j += 1) {
    const [a, b, c, d] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    paving.quad([[a, 0, d], [b, 0, d], [b, 0, c], [a, 0, c]], [[a * k, -d * k], [b * k, -d * k], [b * k, -c * k], [a * k, -c * k]], ['#ffffff', '#fbf6ec', '#ffffff', '#f6efe2'], [1], [0, 1, 0], true);
  }
  const edges: [number, number, number, number][] = [];
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    // 從 a 走到 b，水在右手邊
    const len = Math.hypot(bx - ax, bz - az);
    const mid = [(ax + bx) / 2, (az + bz) / 2] as const;
    t.at(mid[0], 0, mid[1], Math.atan2(-(bz - az), bx - ax));
    const S = t.stone;
    const n = Math.ceil(len / 3);
    for (let i = 0; i < n; i += 1) {
      const [p, q] = [-len / 2 + (len * i) / n, -len / 2 + (len * (i + 1)) / n];
      const band = (y0: number, y1: number, c: readonly string[]) => S.quad([[p, y0, 0], [q, y0, 0], [q, y1, 0], [p, y1, 0]], [[p * 0.5, y0 * 0.5], [q * 0.5, y0 * 0.5], [q * 0.5, y1 * 0.5], [p * 0.5, y1 * 0.5]], c, [1]);
      band(-0.5, 0, ['#cbb798', '#cbb798', STONE.light, STONE.light]);
      band(-0.72, -0.5, ['#8fa07c', '#96a580', '#c6b293', '#c6b293']);
      band(-1.25, -0.72, ['#54785e', '#54785e', '#7c9a74', '#84a07a']);
      band(-3, -1.25, ['#3c5c58', '#3c5c58', '#54785e', '#54785e']);
    }
    S.box(0, -0.02, -0.2, len, 0.16, 0.56, { color: STONE.hi });
    for (let x = -len / 2 + 1.4; x < len / 2 - 0.5; x += 4.6) { t.flat.box(x, -0.3, 0.05, 0.2, 0.2, 0.05, { color: '#5a4a44' }); t.flat.box(x, -0.42, 0.07, 0.24, 0.06, 0.05, { color: '#d9b45c' }); }
    edges.push([ax, az, bx, bz]);
  };
  if (open[0]) wall(x1, z0, x0, z0);
  if (open[1]) wall(x1, z1, x1, z0);
  if (open[2]) wall(x0, z1, x1, z1);
  if (open[3]) wall(x0, z0, x0, z1);
  return edges;
}
// 條紋的繫船柱
export function pole(t: Town, x: number, z: number, color: string, top = 1.15): void {
  t.at(x, 0, z, x);
  for (let y = -1.6, i = 0; y < top; y += 0.34, i += 1) t.flat.cyl(0, y, 0, 0.085, 0.085, 0.34, 8, i % 2 ? '#fbf0da' : color);
  ball(t.flat, 0, top + 0.14, 0, 0.14, GOLD.base, 1, 8, 5);
}
export function bollard(t: Town, x: number, z: number): void {
  t.at(x, 0, z);
  t.flat.cyl(0, 0, 0, 0.13, 0.11, 0.34, 8, IRON, 0.8);
  t.flat.cyl(0, 0.34, 0, 0.18, 0.16, 0.12, 8, '#3b666c', 1, '#4a7a80');
}

// ═══════════════ 咖啡座、長椅 ═══════════════
export function cafeTable(t: Town, x: number, z: number, color: string): void {
  t.at(x, 0, z);
  const g = t.flat;
  g.cyl(0, 0, 0, 0.3, 0.26, 0.05, 10, '#5b7070');
  g.cyl(0, 0.05, 0, 0.045, 0.045, 0.6, 6, '#6b7f80');
  t.stone.cyl(0, 0.64, 0, 0.5, 0.5, 0.05, 16, '#fbf3e0', 1, '#fffaf0');
  // 陽傘
  g.cyl(0, 0.68, 0, 0.026, 0.026, 2.1, 6, '#efe4cd');
  const N = 12;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [(i / N) * 6.2832, ((i + 1) / N) * 6.2832];
    const p = (q: number, r: number, y: number): V3 => [Math.sin(q) * r, y, Math.cos(q) * r];
    const c = i % 2 ? CREAM : color;
    g.quad([p(a, 1.35, 2.36), p(b, 1.35, 2.36), p(b, 0.7, 2.7), p(a, 0.7, 2.7)], UV1, [c], [1]);
    g.quad([p(a, 0.7, 2.7), p(b, 0.7, 2.7), [0, 2.88, 0], [0, 2.88, 0]], UV1, [c], [1.03]);
    g.quad([p(a, 1.35, 2.22), p(b, 1.35, 2.22), p(b, 1.35, 2.36), p(a, 1.35, 2.36)], UV1, [c], [0.94]);
  }
  ball(g, 0, 2.94, 0, 0.07, GOLD.base, 1, 6, 4);
  // 咖啡、書、小花瓶
  for (const s of [-1, 1]) { g.cyl(s * 0.28, 0.69, 0.12 * s, 0.07, 0.07, 0.012, 10, '#ffffff', 1, '#f4ece0'); g.cyl(s * 0.28, 0.7, 0.12 * s, 0.035, 0.05, 0.07, 10, '#ffffff', 1, '#7a4a30'); }
  g.box(-0.1, 0.71, -0.24, 0.24, 0.045, 0.17, { color: '#5b9fa0', top: '#7cbcbc' });
  t.gem.cyl(0.06, 0.69, 0.02, 0.045, 0.05, 0.11, 8, '#ffd890');
  flowers(t, 0.1, 0.82, -0.12, 0.1, 3);
  // 椅子：坐在上面的人面對面
  for (const s of [-1, 1]) {
    const cx = s * 0.95;
    g.cyl(cx, 0.4, 0, 0.24, 0.24, 0.05, 12, color, 1, color);
    for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]] as const) g.cyl(cx + dx, 0, dz, 0.018, 0.018, 0.4, 5, '#4e6668');
    for (const dz of [-0.17, 0, 0.17]) g.box(cx + s * 0.22, 0.65, dz, 0.025, 0.5, 0.03, { color: '#4e6668' });
    g.box(cx + s * 0.22, 0.88, 0, 0.05, 0.16, 0.44, { color });
  }
}
// 廣場的貝殼長椅：靠背中間嵌一個貝殼；面向 +z
export function shellBench(t: Town, x: number, z: number): void {
  t.at(x, 0, z);
  const S = t.stone;
  S.box(0, 0.2, 0, 2.5, 0.4, 0.6, { color: STONE.light, ao: 0.75 });
  S.box(0, 0.42, 0.02, 2.62, 0.08, 0.68, { color: STONE.hi });
  // 矮矮的靠背：從後面看過去才看得到運河
  S.box(0, 0.62, -0.27, 2.5, 0.32, 0.13, { color: STONE.light });
  S.box(0, 0.79, -0.27, 2.6, 0.07, 0.19, { color: STONE.hi });
  t.flat.box(0, 0.64, -0.198, 2.3, 0.1, 0.02, { color: '#8fc3b6' });
  for (const s of [-1, 1]) t.flat.box(s * 0.62, 0.49, 0.04, 1.02, 0.07, 0.52, { color: '#d2694f', top: '#e58468' });
  for (let i = 0; i < 7; i += 1) { const a = (i / 6 - 0.5) * 2.3; for (const zz of [-0.19, -0.35]) t.flat.box(Math.sin(a) * 0.15, 0.8 + Math.cos(a) * 0.14, zz, 0.075, 0.17, 0.04, { color: i % 2 ? '#fbe6d4' : '#f4cfb8' }); }
}

// ═══════════════ 碼頭、門架、水上巴士 ═══════════════
// 都用碼頭自己的座標：x 往右、z 往起點那頭
export function pierDeck(t: Town, len0: number, len1: number, half: number): void {
  // z 從 -len1（靠岸）到 -len0（外海那頭）
  for (let z = -len1, i = 0; z < -len0; z += 0.26, i += 1) t.wood.box(0, -0.06, z + 0.13, half * 2, 0.12, 0.24, { color: ['#d2a26c', '#c99662', '#cf9d68', '#c08d5a'][(i * 7) % 4]!, along: true });
  for (const s of [-1, 1]) t.wood.box(s * (half - 0.06), 0.03, -(len0 + len1) / 2, 0.14, 0.12, len1 - len0, { color: WOOD.hi, along: true });
  t.wood.box(0, -0.24, -len0 - 0.1, half * 2, 0.24, 0.16, { color: WOOD.dark, along: true });
  for (let z = -len1 + 1; z < -len0 + 0.4; z += 3.2) for (const s of [-1, 1]) { t.wood.cyl(s * (half - 0.15), -3, z, 0.13, 0.13, 2.95, 7, WOOD.deep, 0.7); t.wood.box(0, -0.28, z, half * 2 - 0.1, 0.2, 0.18, { color: WOOD.dark, along: true }); }
}
export function pierGate(t: Town): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i += 1) t.flat.cyl(s * 1.88, i * 0.38, 0, 0.12, 0.12, 0.38, 10, i % 2 ? '#fbf3e0' : '#4f9fa0');
    ball(t.flat, s * 1.88, 3.62, 0, 0.22, GOLD.base, 1, 10, 6);
    t.gem.box(s * 1.5, 2.5, 0.05, 0.2, 0.3, 0.2, { color: s > 0 ? '#ffd488' : '#ffb05c' });
    t.flat.cyl(s * 1.5, 2.64, 0.05, 0.18, 0.03, 0.12, 6, IRON);
  }
  t.wood.box(0, 3.08, 0, 3.6, 0.74, 0.14, { color: TEAL.deep, along: true });
  t.label('水上巴士碼頭', 0, 3.08, 0.08, 3.4, 0.62);
  t.keep(() => { t.sub(0, 0, 0, Math.PI); t.label('水上巴士碼頭', 0, 3.08, 0.08, 3.4, 0.62); });
  for (let i = 0; i < 12; i += 1) { const x = -1.6 + (i / 11) * 3.2; t.cloth.quad([[x - 0.13, 2.7, 0.02], [x + 0.13, 2.7, 0.02], [x, 2.42, 0.02], [x, 2.42, 0.02]], [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], [['#e9785c', '#f6d06a', '#fbf3e0', '#7fc0b4'][i % 4]!], [1]); }
}
// 停在碼頭外面的水上巴士：長邊是 x
export function waterBus(t: Town): void {
  const g = t.flat;
  t.keep(() => {
    t.sub(0, -0.85, 0, Math.PI / 2);
    hull(g, { len: 10.4, beam: 2.9, depth: 0.86, color: '#f3e6cb', trim: '#e08560', floor: '#c4925e', bow: 0.35, stern: 0.15, deck: 0.6 });
  });
  t.sub(0, -0.85, 0);
  g.box(0, 0.35, 0, 9.2, 0.18, 2.86, { color: '#e08560' });
  t.wood.box(-0.3, 1.35, 0, 7.2, 1.55, 2.1, { color: '#fbf3e0' });
  for (const s of [-1, 1]) t.keep(() => { t.sub(-0.3, -0.85, s * 1.05, s > 0 ? 0 : Math.PI); for (let i = 0; i < 7; i += 1) { const x = -3 + i; t.flat.box(x, 1.55, 0.01, 0.88, 0.9, 0.04, { color: TEAL.dark }); t.glass.quad([[x - 0.36, 1.18, 0.04], [x + 0.36, 1.18, 0.04], [x + 0.36, 1.92, 0.04], [x - 0.36, 1.92, 0.04]], [[0.254, 0.1], [0.496, 0.1], [0.496, 0.9], [0.254, 0.9]], ['#ffffff'], [1]); } t.label('水都 1 路', 0, 2.62, 0.12, 2.2, 0.4); });
  t.sub(0, -0.85, 0);
  g.box(-0.3, 2.2, 0, 7.8, 0.16, 2.6, { color: TEAL.base, top: TEAL.hi });
  g.box(-0.3, 2.32, 0, 7.2, 0.1, 2.2, { color: TEAL.dark });
  g.box(-0.3, 2.62, 0, 2.4, 0.5, 2.3, { color: TEAL.deep });
  for (const x of [-4.4, 3.9]) t.gem.box(x, 1.7, 0, 0.2, 0.26, 0.2, { color: '#ffd488' });
}

// ═══════════════ 船屋 ═══════════════
// 船身長邊是 z、右邊（+x）靠碼頭；cabin 是船艙的 z 範圍
export function houseboat(t: Town, k: 0 | 1, L: number, cabin: readonly [number, number]): void {
  const col = k ? '#b0534d' : '#2f6a7e';
  const B = 1.85;
  const g = t.flat;
  // 船舷：中間直、兩頭收
  const prow = (z: number) => B * Math.min(1, (1 - Math.max(0, (Math.abs(z) - L / 2 + 1.5) / 1.5) ** 2.2 * 0.55));
  const N = 22;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [-L / 2 + (L * i) / N, -L / 2 + (L * (i + 1)) / N];
    const [wa, wb] = [prow(a), prow(b)];
    for (const s of [-1, 1]) {
      g.quad([[s * wa, 0.1, a], [s * wb, 0.1, b], [s * wb * 0.93, -1.5, b], [s * wa * 0.93, -1.5, a]], UV1, [col], [1, 1, 0.6, 0.6], [s, 0, 0]);
      g.quad([[s * wa * 1.03, 0.16, a], [s * wb * 1.03, 0.16, b], [s * wb * 1.03, 0, b], [s * wa * 1.03, 0, a]], UV1, ['#fbeccc'], [1], [s, 0, 0]);
      g.quad([[s * wa * 1.01, -0.2, a], [s * wb * 1.01, -0.2, b], [s * wb * 1.01, -0.26, b], [s * wa * 1.01, -0.26, a]], UV1, [GOLD.base], [1], [s, 0, 0]);
    }
    t.wood.quad([[-wa, 0.02, a], [-wb, 0.02, b], [wb, 0.02, b], [wa, 0.02, a]], [[-wa, a], [-wb, b], [wb, b], [wa, a]], [i % 2 ? '#c9985f' : '#c08e56'], [1], [0, 1, 0]);
  }
  for (const s of [-1, 1]) { const w = prow((s * L) / 2); g.quad([[-w, 0.16, (s * L) / 2], [w, 0.16, (s * L) / 2], [w * 0.93, -1.5, (s * L) / 2], [-w * 0.93, -1.5, (s * L) / 2]], UV1, [col], [1, 1, 0.6, 0.6], [0, 0, s]); }
  for (let i = 0; i < 6; i += 1) for (const s of [-1, 1]) { const z = -L / 2 + 1.6 + (i * (L - 3.2)) / 5; g.box(s * B * 0.985, -0.42, z, 0.05, 0.28, 0.28, { color: GOLD.base }); t.gem.box(s * B * 0.995, -0.42, z, 0.05, 0.18, 0.18, { color: '#ffc878' }); }
  // 船艙：木板牆、窗、門、屋頂花園
  const [z0, z1] = cabin;
  const [cz, cl, H] = [(z0 + z1) / 2, z1 - z0, 2.15];
  t.wood.box(-0.2, H / 2, cz, 2.6, H, cl, { color: k ? '#f3e2c0' : '#f0d9a6', ao: 0.85 });
  for (const s of [-1, 1]) t.keep(() => {
    t.sub(-0.2 + s * 1.3, 0, cz, (s * Math.PI) / 2);
    for (const x of [-cl / 4, cl / 4]) {
      t.wood.box(x, 1.32, 0.02, 1.05, 0.98, 0.07, { color: WOOD.dark });
      t.glass.quad([[x - 0.45, 0.9, 0.07], [x + 0.45, 0.9, 0.07], [x + 0.45, 1.74, 0.07], [x - 0.45, 1.74, 0.07]], [[0.004, 0.1], [0.246, 0.1], [0.246, 0.9], [0.004, 0.9]], ['#ffffff'], [1]);
      g.box(x, 0.78, 0.14, 1, 0.14, 0.18, { color: '#b5674a' });
      flowers(t, x, 0.9, 0.15, 0.9, k * 3 + (x > 0 ? 1 : 2));
    }
  });
  // 門開在甲板那一頭
  t.keep(() => { const front = k ? z1 : z0; t.sub(-0.2, 0, front, k ? 0 : Math.PI); t.wood.box(0.5, 0.88, 0.02, 0.86, 1.76, 0.08, { color: WOOD.dark }); t.wood.box(0.5, 0.86, 0.05, 0.7, 1.64, 0.06, { color: col }); t.gem.box(0.5, 1.3, 0.09, 0.26, 0.26, 0.04, { color: '#ffd488' }); wallLamp(t, -0.35, 1.65, 0.02, k + 2); });
  if (!k) t.keep(() => {
    t.sub(-0.2, 0, z1, 0);
    for (const x of [-0.62, 0.62]) {
      t.wood.box(x, 1.32, 0.02, 0.9, 0.98, 0.07, { color: WOOD.dark });
      t.glass.quad([[x - 0.38, 0.9, 0.07], [x + 0.38, 0.9, 0.07], [x + 0.38, 1.74, 0.07], [x - 0.38, 1.74, 0.07]], [[0.254, 0.1], [0.496, 0.1], [0.496, 0.9], [0.254, 0.9]], ['#ffffff'], [1]);
      g.box(x, 0.78, 0.14, 0.86, 0.14, 0.18, { color: '#b5674a' });
      flowers(t, x, 0.9, 0.15, 0.8, x > 0 ? 4 : 0);
    }
    g.box(0, 0.4, 0.02, 2.62, 0.08, 0.04, { color: col });
    wallLamp(t, 0, 1.72, 0.02, 2);
  });
  g.box(-0.2, H + 0.08, cz, 2.95, 0.2, cl + 0.35, { color: k ? '#8c4340' : '#285666' });
  const r = seeded(k * 31 + 8);
  for (let i = 0; i < 9; i += 1) { const p = t.world(-1.2 + (i % 3) * 1, H + 0.32, cz - cl / 2 + 0.4 + Math.floor(i / 3) * ((cl - 0.8) / 2)); blob(t.leaf, { x: p.x, y: p.y, z: p.z, rx: 0.55, ry: 0.26, n: 14, size: 0.5, tones: ['#ffffff', '#e8ffd8', '#cfe8bc'] }, r, 0.3); blob(t.bloom, { x: p.x, y: p.y + 0.16, z: p.z, rx: 0.55, ry: 0.16, n: 8, size: 0.3, tones: [BLOOMS[i % 6]!, BLOOMS[(i + 2) % 6]!] }, r, 0.4); }
  t.stone.cyl(-0.9, H + 0.1, cz, 0.14, 0.14, 0.95, 8, '#e8dcc4');
  g.cyl(-0.9, H + 1.05, cz, 0.22, 0.1, 0.16, 8, '#6c727c');
  // 欄杆：外側和兩頭；靠碼頭這邊開著
  const posts: V3[] = [];
  for (let z = -L / 2 + 0.3; z < L / 2; z += 0.95) posts.push([-prow(z) + 0.08, 0, z]);
  posts.forEach((p, i) => { g.box(p[0], 0.32, p[2], 0.06, 0.62, 0.06, { color: '#fbeccc' }); const q = posts[i + 1]; if (q) for (const y of [0.34, 0.62]) g.box((p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2, 0.05, 0.05, 1, { color: '#fbeccc' }); });
  // 救生圈
  const ringZ = k ? L / 2 - 1.2 : -L / 2 + 1.4;
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.2832; g.box(-prow(ringZ), 0.38 + Math.sin(a) * 0.24, ringZ + Math.cos(a) * 0.24, 0.1, 0.13, 0.13, { color: i % 3 ? '#f6f2ea' : '#e25f4c' }); }
}
// 一條燈串：兩點之間垂下來
export function lightString(t: Town, a: V3, b: V3, sag: number, n: number, seed: number): void {
  let was: V3 = a;
  for (let i = 1; i <= n; i += 1) {
    const u = i / n;
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
    limb(t.flat, new Vector3(...was), new Vector3(...p), 0.012, 0.012, '#6b5340');
    was = p;
    if (i === n) break;
    t.at(p[0], p[1] - 0.09, p[2]);
    t.gem.cyl(0, -0.05, 0, 0.055, 0.045, 0.12, 6, LAMP_HUES[(i + seed) % LAMP_HUES.length]!, 1);
  }
}

// ═══════════════ 水上市場的攤船 ═══════════════
// y = 0 是水面；船身沿著 x，客人在 +z 那頭
export const STALLS = [
  { x: -4, awn: '#d2694f', col: '#2f6476', sign: '老船夫烤魚船', food: '烤魚串', look: [3, 2, 0, 2] },
  { x: 1.3, awn: '#3f9aa8', col: '#e0a24c', sign: '港口蘇打船', food: '港口蘇打', look: [1, 1, 1, 3] },
  { x: 6.6, awn: '#e3b04b', col: '#9c5560', sign: '鐘聲甜點船', food: '杏仁塔', look: [4, 0, 1, 4] },
] as const;
export const STALL_Z = -26.45;
export function stallBoat(t: Town, i: 0 | 1 | 2): void {
  const { x, awn, col, sign, food } = STALLS[i];
  const g = t.flat;
  t.at(x, 0, STALL_Z, i % 2 ? -Math.PI / 2 : Math.PI / 2);
  hull(g, { len: 5, beam: 1.7, depth: 0.76, color: col, trim: '#f8e8c8', bow: 0.5, stern: 0.4, deck: 0.62 });
  t.at(x, 0, STALL_Z);
  for (const px0 of [-1.5, 1.5]) for (const z of [-0.6, 0.72]) t.wood.box(px0, 1.6, z, 0.075, 2, 0.075, { color: WOOD.dark });
  // 檯面
  t.wood.box(0, 1.05, 0.72, 3, 0.62, 0.12, { color: WOOD.base, along: true });
  t.wood.box(0, 1.39, 0.66, 3.2, 0.08, 0.56, { color: WOOD.hi, along: true });
  t.label(food, 0, 1.08, 0.79, 1.7, 0.34);
  // 有弧度的條紋棚
  const N = 11;
  const up = (u: number) => 2.62 + Math.sin(u * Math.PI) * 0.36;
  for (let k = 0; k < N; k += 1) {
    const [a, b] = [k / N, (k + 1) / N];
    const [xa, xb] = [-1.85 + a * 3.7, -1.85 + b * 3.7];
    const c = k % 2 ? CREAM : awn;
    g.quad([[xa, up(a) - 0.12, 1.12], [xb, up(b) - 0.12, 1.12], [xb, up(b), -0.95], [xa, up(a), -0.95]], UV1, [c], [1]);
    for (const [z, d] of [[1.12, 0.12], [-0.95, 0]] as const) g.quad([[xa + 0.03, up(a) - d - 0.24, z], [xb - 0.03, up(b) - d - 0.24, z], [xb, up(b) - d, z], [xa, up(a) - d, z]], UV1, [c], [0.93]);
  }
  t.wood.box(0, 3.17, 1.0, 2.7, 0.52, 0.08, { color: WOOD.deep });
  t.label(sign, 0, 3.17, 1.05, 2.6, 0.44);
  // 兩盞燈
  for (const s of [-1, 1]) { t.gem.cyl(s * 1.72, 2.02, 1.02, 0.1, 0.13, 0.28, 8, s > 0 ? '#ffd488' : '#ffb05c'); g.cyl(s * 1.72, 2.3, 1.02, 0.15, 0.04, 0.08, 8, awn); g.cyl(s * 1.72, 2.36, 1.02, 0.01, 0.01, 0.14, 4, IRON); }
  const y = 1.43;
  if (i === 0) {
    // 炭爐、烤魚串、冰上的魚
    g.box(-0.85, y + 0.09, 0.64, 1.05, 0.18, 0.4, { color: '#4a4448' });
    t.gem.box(-0.85, y + 0.185, 0.64, 0.95, 0.02, 0.3, { color: '#ff7a3a' });
    for (let k = 0; k < 6; k += 1) { ball(g, -1.27 + k * 0.17, y + 0.25, 0.62, 0.07, k % 2 ? '#d99a5a' : '#c07c40', 0.6, 7, 4); g.box(-1.27 + k * 0.17, y + 0.22, 0.84, 0.02, 0.02, 0.24, { color: '#f0dcb4' }); }
    g.box(0.8, y + 0.05, 0.64, 1.1, 0.1, 0.42, { color: '#e8f2f4' });
    for (let k = 0; k < 6; k += 1) ball(g, 0.42 + (k % 3) * 0.36, y + 0.14, 0.54 + Math.floor(k / 3) * 0.2, 0.12, k % 2 ? '#9fb8c8' : '#7f9fb4', 0.45, 8, 4);
    for (const k of [0, 1, 2]) ball(g, 0.1, y + 0.07, 0.5 + k * 0.13, 0.06, '#ffd94a', 1, 6, 4);
  } else if (i === 1) {
    for (let k = 0; k < 7; k += 1) { const bx = -1.3 + k * 0.42; g.cyl(bx, y, 0.62, 0.075, 0.085, 0.28, 8, ['#58b8d8', '#5ad0c0', '#7aa8ec'][k % 3]!); g.cyl(bx, y + 0.28, 0.62, 0.085, 0.09, 0.08, 8, '#eefafc', 1, '#ffffff'); g.box(bx + 0.03, y + 0.44, 0.62, 0.02, 0.2, 0.02, { color: '#f2607a' }); if (k % 2) ball(g, bx - 0.06, y + 0.38, 0.66, 0.05, '#ffd94a', 0.8, 6, 4); }
    t.gem.box(1.38, y + 0.2, 0.55, 0.2, 0.36, 0.2, { color: '#7fe0ea' });
  } else {
    for (let k = 0; k < 9; k += 1) for (const j of [0, 1]) { if (j && k % 3 === 1) continue; const bx = -1.3 + k * 0.32; g.cyl(bx, y + j * 0.11, 0.62, 0.1, 0.13, 0.08, 10, '#c88645', 1, '#f6dc94'); g.box(bx, y + j * 0.11 + 0.09, 0.62, 0.05, 0.03, 0.03, { color: '#fff6e0' }); }
    g.cyl(1.32, y + 0.02, 0.5, 0.03, 0.14, 0.18, 10, GOLD.base);
  }
}

// ═══════════════ 玻璃工坊、造船屋、潮位柱、水門 ═══════════════
export function workshop(t: Town, kind: 'glass' | 'yard', x: number, z: number, ry: number): void {
  t.at(x, 0, z, ry);
  const g = kind === 'glass';
  const [w, d, H] = [8.4, 5.4, 3.7];
  if (g) t.plaster.box(0, H / 2, -d / 2, w, H, d, { color: '#e2a88c', noBottom: true });
  else t.wood.box(0, H / 2, -d / 2, w, H, d, { color: '#d9c49a', ao: 0.85, noBottom: true });
  t.stone.box(0, 0.2, -d / 2, w + 0.14, 0.4, d + 0.14, { color: STONE.mid, ao: 0.75, noBottom: true });
  hipRoof(t, w, d, H, 1.7, g ? TILE : '#5fa8a0');
  if (g) {
    const r = seeded(5);
    for (let i = 0; i < 46; i += 1) t.flat.box((r() - 0.5) * (w - 0.4), 0.5 + Math.floor(r() * 26) * 0.12, 0.006, 0.22, 0.09, 0.02, { color: r() < 0.5 ? '#cf8b70' : '#eabda6' });
    // 大拱門裡的窯：從來不熄火
    archFill(t.flat, -1.95, 0.05, 2.9, 3, 0.05, '#4a3038');
    archFrame(t.stone, -1.95, 0, 2.9, 3.05, 0.24, 0, 0.3, STONE.light);
    lathe(t.flat, -1.95, 0.02, 0.1, [[1.05, 0], [1.05, 0.7], [0.85, 1.3], [0.45, 1.65], [0.3, 1.9]], 12, (j) => (j % 2 ? '#9c5c4c' : '#8c5244'));
    archFill(t.gem, -1.95, 0.35, 0.8, 0.9, 1.13, '#ff8a34');
    archFill(t.gem, -1.95, 0.35, 0.5, 0.62, 1.15, '#ffd27a');
    // 櫥窗、一排彩色玻璃
    t.glass.quad([[0.4, 0.95, 0.04], [3.6, 0.95, 0.04], [3.6, 2.3, 0.04], [0.4, 2.3, 0.04]], [[0.51, 0.05], [0.74, 0.05], [0.74, 0.5], [0.51, 0.5]], ['#ffffff'], [1]);
    for (const [bx, by, bw, bh] of [[2, 0.88, 3.5, 0.16], [2, 2.36, 3.5, 0.14], [0.36, 1.62, 0.14, 1.4], [3.64, 1.62, 0.14, 1.4]] as const) t.stone.box(bx, by, 0.1, bw, bh, 0.24, { color: STONE.hi });
    t.wood.box(2, 0.9, 0.34, 3.3, 0.08, 0.42, { color: WOOD.base, along: true });
    const GLASS = ['#ff6a62', '#48c0dc', '#ffc04a', '#9a86f0', '#5cd8a0', '#ff9cc4'];
    GLASS.forEach((c, i) => { const bx = 0.7 + i * 0.52; if (i % 2) { ball(t.gem, bx, 1.1, 0.36, 0.14, c, 1.1, 10, 6); t.gem.cyl(bx, 1.2, 0.36, 0.05, 0.08, 0.3, 8, c); } else { t.gem.cyl(bx, 0.95, 0.36, 0.11, 0.06, 0.36, 8, c); t.gem.cyl(bx, 1.31, 0.36, 0.06, 0.12, 0.14, 8, c); } });
    // 屋簷下掛著的玻璃燈
    for (let i = 0; i < 7; i += 1) { const bx = -0.1 + i * 0.6; t.flat.cyl(bx, 2.95, 0.42, 0.008, 0.008, 0.75 - (i % 3) * 0.12, 4, IRON); ball(t.gem, bx, 2.86, 0.42, 0.12, GLASS[(i * 2 + 1) % 6]!, 1.15, 8, 5); }
    t.plaster.box(2.9, H + 1.7, -2.6, 0.9, 3, 0.9, { color: '#b86a52', ao: 0.85 });
    t.stone.box(2.9, H + 3.25, -2.6, 1.15, 0.24, 1.15, { color: STONE.light, top: '#3a2a2a' });
  } else {
    t.flat.box(-1.8, 1.4, 0.03, 4.1, 2.7, 0.06, { color: '#4c3a34' });
    for (const [bx, by, bw, bh] of [[-1.8, 2.82, 4.4, 0.2], [-3.95, 1.4, 0.2, 2.8], [0.35, 1.4, 0.2, 2.8]] as const) t.wood.box(bx, by, 0.12, bw, bh, 0.26, { color: WOOD.dark, along: bw > bh });
    // 造到一半的船：龍骨、肋骨、木架
    t.keep(() => {
      t.sub(-1.8, 0.55, 1.5, Math.PI / 2);
      t.wood.box(0, 0.05, 0, 0.12, 0.14, 3.8, { color: '#e2b67c', along: true });
      for (let i = 0; i < 9; i += 1) { const zz = -1.6 + i * 0.4; const b = 0.72 * (1 - Math.abs(zz / 2.1) ** 2.4); for (const s of [-1, 1]) { t.wood.box(s * b * 0.5, 0.12, zz, b, 0.07, 0.07, { color: '#d8a468' }); t.wood.box(s * b, 0.42, zz, 0.07, 0.62, 0.07, { color: '#c8955c' }); } }
      for (const s of [-1, 1]) for (const [y, k] of [[0.3, 0.97], [0.68, 1]] as const) for (let i = 0; i < 8; i += 1) { const zz = -1.4 + i * 0.4; const b = 0.75 * (1 - Math.abs(zz / 2.1) ** 2.4) * k; t.wood.box(s * b, y, zz, 0.04, 0.16, 0.42, { color: '#e8bf88' }); }
      for (const zz of [-1, 1]) t.wood.box(0, -0.28, zz, 1.3, 0.5, 0.16, { color: WOOD.dark });
    });
    t.glass.quad([[1.15, 1, 0.04], [3.5, 1, 0.04], [3.5, 2.3, 0.04], [1.15, 2.3, 0.04]], [[0.254, 0], [0.496, 0], [0.496, 1], [0.254, 1]], ['#ffffff'], [1]);
    for (const [bx, by, bw, bh] of [[2.32, 0.94, 2.6, 0.14], [2.32, 2.36, 2.6, 0.14], [1.1, 1.65, 0.12, 1.4], [3.55, 1.65, 0.12, 1.4]] as const) t.wood.box(bx, by, 0.08, bw, bh, 0.18, { color: WOOD.dark, along: bw > bh });
    for (let i = 0; i < 4; i += 1) t.wood.box(3.1, 0.12 + i * 0.13, 1.3, 0.34, 0.1, 2.4, { color: [WOOD.hi, WOOD.base][i % 2]!, along: true });
  }
  t.wood.box(2.1, 2.98, 0.5, 2.7, 0.62, 0.08, { color: WOOD.deep });
  t.label(g ? '玻璃工坊' : '造船屋', 2.1, 2.98, 0.55, 2.6, 0.54);
  wallLamp(t, 0.05, 2.35, 0.05, g ? 1 : 4);
  wallLamp(t, w / 2 - 0.25, 2.35, 0.05, 3);
  // 面向內港的後面：幾扇窗、花
  t.keep(() => { t.sub(0, 0, -d, Math.PI); for (const bx of [-2.7, 0, 2.7]) windowAt(t, bx, 1.2, { x: 0, z: 0, ry: 0, w, d, floors: 1, wall: '', shutter: g ? '#4f8f8a' : '#b0604a', roof: 'tile', seed: 1 }, bx + 5 > 5 ? 5 : 6, true); });
  for (const s of [-1, 1]) t.keep(() => { t.sub((s * w) / 2, 0, -d / 2, (s * Math.PI) / 2); windowAt(t, 0, 1.2, { x: 0, z: 0, ry: 0, w, d, floors: 1, wall: '', shutter: g ? '#4f8f8a' : '#b0604a', roof: 'tile', seed: 1 }, 5, true); });
}
export const GAUGE = { x: 16.3, z: -23.1 } as const;
export function gauge(t: Town): void {
  t.at(GAUGE.x, 0, GAUGE.z);
  const S = t.stone;
  S.box(0, 0.15, 0, 1.1, 0.3, 1.1, { color: STONE.mid });
  S.box(0, 0.36, 0, 0.94, 0.14, 0.94, { color: STONE.hi });
  for (const s of [-1, 1]) for (const z of [-1, 1]) S.box(s * 0.3, 1.5, z * 0.3, 0.16, 2.2, 0.16, { color: STONE.base });
  S.box(0, 2.68, 0, 0.94, 0.18, 0.94, { color: STONE.hi });
  t.flat.cyl(0, 2.77, 0, 0.62, 0.02, 0.8, 4, TEAL.base);
  ball(t.flat, 0, 3.62, 0, 0.12, GOLD.base, 1, 8, 5);
  for (let i = 0; i < 6; i += 1) t.flat.box(0.24, 0.75 + i * 0.32, 0.24, i % 2 ? 0.1 : 0.18, 0.03, 0.03, { color: '#a5703c' });
}
// 東水門：兩座尖頂小塔，中間的機房有金色大齒輪，木閘門放下來一半
export function waterGate(t: Town, x: number, z: number): void {
  t.at(x, 0, z);
  const S = t.stone;
  for (const s of [-1, 1]) {
    S.box(s * 2.9, 2.1, 0, 1.5, 8.2, 1.8, { color: '#ead7b6', ao: 0.9 });
    S.box(s * 2.9, 6.3, 0, 1.8, 0.24, 2.1, { color: STONE.hi });
    t.flat.cyl(s * 2.9, 6.42, 0, 1.25, 0.03, 2.6, 4, TEAL.base);
    ball(t.flat, s * 2.9, 9.1, 0, 0.16, GOLD.base, 1, 8, 5);
    archFill(t.glass, s * 2.9, 3.6, 0.6, 1.4, 0.93, '#ffffff', [0.004, 0, 0.246, 1]);
    archFrame(S, s * 2.9, 3.6, 0.6, 1.4, 0.12, 0.9, 0.08, STONE.hi);
    wallLamp(t, s * 2.9, 2.6, 0.9, 1 + s);
  }
  t.plaster.box(0, 4.6, 0, 4.4, 1.9, 1.5, { color: '#d9886a' });
  t.keep(() => { t.sub(0, 0, 0.75); hipRoof(t, 4.4, 1.5, 5.55, 0.8, TILE, 0.25); });
  S.box(0, 3.55, 0, 4.4, 0.3, 1.8, { color: STONE.hi });
  for (let i = 0; i < 6; i += 1) t.wood.box(-1.8 + i * 0.72, 2.4, 0.3, 0.68, 2.6, 0.12, { color: i % 2 ? WOOD.base : '#a37045' });
  for (const y of [1.5, 3]) t.flat.box(0, y, 0.38, 4.4, 0.12, 0.06, { color: '#6c727c' });
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.2832; t.flat.box(Math.cos(a) * 0.62, 4.6 + Math.sin(a) * 0.62, 0.82, 0.22, 0.22, 0.12, { color: GOLD.base }); t.flat.box(Math.cos(a) * 0.78, 4.6 + Math.sin(a) * 0.78, 0.82, 0.13, 0.13, 0.1, { color: GOLD.dark }); if (i % 3 === 0) t.flat.box(Math.cos(a) * 0.3, 4.6 + Math.sin(a) * 0.3, 0.8, 0.3, 0.3, 0.08, { color: GOLD.dark }); }
  t.label('東水門', 1.45, 4.6, 0.77, 1.2, 0.34);
}
// 內港外面的燈塔小島
export const ISLET = { x: -51, z: -5.5 } as const;
export function islet(t: Town): void {
  t.at(ISLET.x, -0.85, ISLET.z);
  const r = seeded(9);
  lathe(t.flat, 0, -0.6, 0, [[6.2, 0], [5.9, 0.8], [5, 1.25], [2.5, 1.7], [0, 1.85]], 18, (j, i) => (j === 0 ? ['#b8a68a', '#a08e78', '#cbb99a'][i % 3]! : j === 1 ? ['#8fb870', '#cbb99a'][i % 2]! : ['#7fb262', '#8dbd6c'][i % 2]!));
  for (let i = 0; i < 22; i += 1) { const a = (i / 22) * 6.28; ball(t.stone, Math.cos(a) * (5.6 + r() * 0.7), 0.1 + r() * 0.2, Math.sin(a) * (5.6 + r() * 0.7), 0.4 + r() * 0.4, pick([STONE.mid, STONE.base, STONE.dark], r()), 0.7, 7, 4); }
  const P = t.plaster;
  P.cyl(-1, 0.9, 0, 1.15, 0.72, 5.2, 14, '#fbf3e2', 0.85);
  t.flat.cyl(-1, 2.6, 0, 1.02, 0.93, 1.1, 14, '#e08560');
  t.stone.cyl(-1, 6.1, 0, 1.05, 1.05, 0.2, 14, STONE.light, 1, STONE.light);
  t.gem.cyl(-1, 6.3, 0, 0.5, 0.5, 0.9, 8, '#ffe8a0');
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * 6.28; t.flat.box(-1 + Math.sin(a) * 0.54, 6.75, Math.cos(a) * 0.54, 0.05, 0.9, 0.05, { color: TEAL.dark }); t.flat.box(-1 + Math.sin(a) * 0.98, 6.45, Math.cos(a) * 0.98, 0.04, 0.5, 0.04, { color: TEAL.dark }); }
  t.flat.cyl(-1, 7.2, 0, 0.82, 0.04, 0.9, 10, TEAL.base);
  ball(t.flat, -1, 8.2, 0, 0.12, GOLD.base, 1, 6, 4);
  for (const [dx, dz, h] of [[2.4, -0.6, 3], [3.2, 1.3, 2.4], [1.6, 1.9, 2.2]] as const) { const p = t.world(dx, 0.8, dz); limb(t.bark, p, p.clone().add(new Vector3(0, h * 0.6, 0)), 0.12, 0.07, '#8f7866'); blob(t.leaf, { x: p.x, y: p.y + h * 0.75, z: p.z, rx: h * 0.36, ry: h * 0.32, n: 40, size: h * 0.3, tones: ['#ffffff', '#e4f8d4', '#c8e0b4'] }, r); }
}

// ═══════════════ 對岸的剪影：圓頂、尖塔、屋頂，圍一整圈 ═══════════════
export function skyline(g: Geo, lights: Geo, cx: number, cz: number, R: number, scale: number, color: string, seed: number, lit: boolean): void {
  const r = seeded(seed);
  for (let a = 0; a < Math.PI * 2;) {
    const w = (4.5 + r() * 8) * scale;
    const h = (3 + r() * 5) * scale;
    const [x, z] = [cx + Math.sin(a) * R, cz + Math.cos(a) * R];
    for (const q of [g, lights]) q.at(x, -1, z, a + Math.PI);
    const box = (x0: number, x1: number, y0: number, y1: number) => g.quad([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], UV1, [color], [1]);
    const tri = (x0: number, x1: number, y0: number, top: number) => g.quad([[x0, y0, 0], [x1, y0, 0], [(x0 + x1) / 2, top, 0], [(x0 + x1) / 2, top, 0]], UV1, [color], [1]);
    box(-w / 2, w / 2, 0, h);
    const kind = r();
    if (kind < 0.16) {
      const q = w * 0.34;
      box(-q, q, h, h + 1.6 * scale);
      for (let i = 0; i < 8; i += 1) { const [p, o] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI]; g.quad([[0, h + 1.6 * scale, 0], [Math.cos(p) * q, h + 1.6 * scale + Math.sin(p) * q * 1.15, 0], [Math.cos(o) * q, h + 1.6 * scale + Math.sin(o) * q * 1.15, 0], [Math.cos(o) * q, h + 1.6 * scale + Math.sin(o) * q * 1.15, 0]], UV1, [color], [1]); }
      tri(-0.35 * scale, 0.35 * scale, h + 1.6 * scale + q, h + 4.4 * scale + q);
    } else if (kind < 0.3) {
      const q = 1.2 * scale;
      box(-q, q, h, h + 8 * scale);
      tri(-q * 1.2, q * 1.2, h + 8 * scale, h + 13 * scale);
    } else if (kind < 0.75) tri(-w / 2, w / 2, h, h + 1.9 * scale);
    if (lit) for (let i = 0; i < 2; i += 1) { const lx = (i - 0.5) * w * 0.5; lights.quad([[lx - 0.3, 1.9, 0.3], [lx + 0.3, 1.9, 0.3], [lx + 0.3, 2.7, 0.3], [lx - 0.3, 2.7, 0.3]], UV1, [LAMP_HUES[Math.floor(r() * LAMP_HUES.length)]!], [1.5]); }
    if (lit) for (let i = 0; i < 7; i += 1) if (r() < 0.62) { const [lx, ly] = [(r() - 0.5) * w * 0.8, h * (0.2 + r() * 0.65)]; lights.quad([[lx - 0.34, ly, 0.3], [lx + 0.34, ly, 0.3], [lx + 0.34, ly + 0.85, 0.3], [lx - 0.34, ly + 0.85, 0.3]], UV1, [LAMP_HUES[Math.floor(r() * LAMP_HUES.length)]!], [0.5 + r() * 0.5]); }
    a += w / R;
    if (r() < 0.14) a += (4 + r() * 12) * scale / R;
  }
}

// ═══════════════ 來往的小船 ═══════════════
// 撐船的人、客人：一整塊的小人（遠遠看，不用動）；面向 +z
function figure(g: Geo, x: number, y: number, z: number, shirt: string, hair: string, o: { sit?: boolean; hat?: boolean } = {}): void {
  const q = o.sit ? y - 0.22 : y;
  if (!o.sit) for (const s of [-1, 1]) g.box(x + s * 0.09, q + 0.2, z, 0.12, 0.4, 0.14, { color: '#46557a' });
  else g.box(x, q + 0.42, z + 0.16, 0.3, 0.14, 0.34, { color: '#46557a' });
  g.cyl(x, q + 0.38, z, 0.17, 0.12, 0.42, 9, shirt, 0.9);
  for (const s of [-1, 1]) g.box(x + s * 0.18, q + 0.58, z + 0.09, 0.08, 0.1, 0.3, { color: shirt });
  ball(g, x, q + 1.02, z, 0.24, '#f8d5b6', 1, 10, 6);
  ball(g, x, q + 1.07, z - 0.035, 0.262, hair, 0.95, 10, 6);
  if (o.hat) { g.cyl(x, q + 1.2, z, 0.38, 0.36, 0.035, 12, '#e9cf96', 1, '#e9cf96'); g.cyl(x, q + 1.22, z, 0.2, 0.17, 0.15, 10, '#d8b878', 1, '#e9cf96'); g.cyl(x, q + 1.23, z, 0.205, 0.2, 0.05, 10, '#c0563e'); }
}
export interface BoatKind { col: string; trim: string; kind: 'ferry' | 'flowers' | 'crates' }
// y = 0 是水面、船頭朝 +z
export function smallBoat(g: Geo, gem: Geo, k: number, b: BoatKind): void {
  g.at(0, 0, 0);
  gem.at(0, 0, 0);
  hull(g, { len: 4.7, beam: 1.24, depth: 0.42, color: b.col, trim: b.trim });
  figure(g, 0, 0.16, -1.35, ['#f0eadc', '#d2694f', '#4f8f98', '#e9bd55'][k % 4]!, ['#3a2a24', '#8a5a34', '#2b2135', '#c08a4a'][k % 4]!, { hat: true });
  if (b.kind === 'ferry') { for (const z of [0.05, 0.95]) { g.box(0, 0.32, z - 0.05, 0.9, 0.07, 0.34, { color: WOOD.hi }); figure(g, z > 0.5 ? -0.16 : 0.18, 0.36, z - 0.05, z > 0.5 ? '#e98aa0' : '#6aa0c8', z > 0.5 ? '#6a4430' : '#2b2135', { sit: true }); } } else if (b.kind === 'flowers') {
    const r = seeded(k + 3);
    for (let i = 0; i < 34; i += 1) { const [x, z] = [(r() - 0.5) * 0.85, -0.6 + r() * 2.1]; ball(g, x, 0.42 + r() * 0.16, z, 0.13, i % 3 ? pick(BLOOMS, r()) : '#6fa957', 0.9, 6, 4); }
  } else for (let i = 0; i < 3; i += 1) { const z = -0.45 + i * 0.68; g.box(0, 0.38, z, 0.72, 0.42, 0.52, { color: WOOD.base, top: WOOD.dark }); for (let j = 0; j < 6; j += 1) ball(g, -0.22 + (j % 3) * 0.22, 0.63, z - 0.1 + Math.floor(j / 3) * 0.2, 0.1, ['#f08c4a', '#f3c84f', '#9cc65a'][i]!, 1, 6, 4); }
  // 船頭的燈
  g.cyl(0, 0.5, 1.72, 0.022, 0.022, 0.85, 5, '#5a4636');
  gem.cyl(0, 1.32, 1.72, 0.09, 0.12, 0.24, 8, LAMP_HUES[(k * 3) % LAMP_HUES.length]!, 1, '#fff0c0');
  g.cyl(0, 1.56, 1.72, 0.15, 0.03, 0.1, 8, '#5a4636');
}
export function oar(g: Geo): void {
  g.at(0, 0, 0);
  g.cyl(0, -1.35, 0, 0.022, 0.026, 2.1, 5, WOOD.dark);
  g.box(0, -1.45, 0, 0.17, 0.5, 0.035, { color: WOOD.base });
}
// 搭的那艘：座位在中間偏後、船夫站在前面左邊，前面、兩旁都看得到
export const SEAT: V3 = [0.12, 0.5, -0.75];
export const ROWER: V3 = [-0.34, 0.18, 1.55];
export function rideBoat(g: Geo, gem: Geo): void {
  g.at(0, 0, 0);
  gem.at(0, 0, 0);
  hull(g, { len: 6.4, beam: 1.56, depth: 0.46, color: '#23586a', trim: GOLD.base, floor: '#b98a58', bow: 0.75, stern: 0.5, deck: 0.18 });
  // 貝殼造型的椅背、墊子
  g.box(0, 0.32, -0.8, 1.1, 0.26, 0.56, { color: WOOD.base });
  g.box(0, 0.47, -0.78, 1.08, 0.07, 0.56, { color: '#d2694f', top: '#e58468' });
  for (let i = 0; i < 9; i += 1) { const a = (i / 8 - 0.5) * 2.5; g.box(Math.sin(a) * 0.44, 0.6 + Math.cos(a) * 0.22, -1.12, 0.13, 0.42, 0.05, { color: i % 2 ? '#fbe6d4' : '#f4cfb8' }); }
  for (const s of [-1, 1]) ball(g, s * 0.36, 0.56, -0.95, 0.12, s > 0 ? '#f6d06a' : '#4f9fa0', 0.8, 8, 5);
  g.box(0.1, 0.24, 0.75, 0.62, 0.1, 0.42, { color: WOOD.hi });
  for (let i = 0; i < 12; i += 1) ball(g, 0.1 + ((i % 4) - 1.5) * 0.13, 0.34 + (i % 3) * 0.03, 0.62 + Math.floor(i / 4) * 0.13, 0.075, BLOOMS[i % 6]!, 1, 6, 4);
  g.cyl(0, 0.6, 2.62, 0.024, 0.024, 0.9, 5, '#5a4636');
  gem.cyl(0, 1.44, 2.62, 0.1, 0.13, 0.26, 8, '#ffc878', 1, '#fff0c0');
  g.cyl(0, 1.7, 2.62, 0.17, 0.03, 0.12, 8, '#5a4636');
  for (const s of [-1, 1]) gem.box(s * 0.72, 0.62, -1.7, 0.09, 0.13, 0.09, { color: '#ffb05c' });
}

// ═══════════════ 動物 ═══════════════
export function swan(g: Geo): void {
  g.at(0, 0, 0);
  ball(g, 0, 0.16, 0, 0.34, '#ffffff', 0.62, 12, 7);
  ball(g, 0, 0.2, 0.2, 0.22, '#ffffff', 0.8, 10, 6);
  for (const s of [-1, 1]) ball(g, s * 0.16, 0.27, -0.1, 0.24, '#eef0f2', 0.6, 10, 6);
  for (const [y, z, r] of [[0.3, 0.36, 0.085], [0.44, 0.42, 0.072], [0.58, 0.4, 0.064], [0.7, 0.36, 0.06], [0.8, 0.38, 0.082]] as const) ball(g, 0, y, z, r, '#ffffff', 1.25, 8, 5);
  g.box(0, 0.79, 0.49, 0.05, 0.045, 0.13, { color: '#ee8a3c' });
  g.box(0, 0.82, 0.44, 0.09, 0.03, 0.04, { color: '#3a3238' });
}
export function pigeon(g: Geo): void {
  g.at(0, 0, 0);
  ball(g, 0, 0.13, 0, 0.1, '#a7b1c4', 0.85, 8, 5);
  g.box(0, 0.12, -0.13, 0.07, 0.03, 0.12, { color: '#7a869e' });
  ball(g, 0, 0.235, 0.08, 0.052, '#8290aa', 1, 7, 5);
  g.box(0, 0.23, 0.14, 0.02, 0.02, 0.04, { color: '#e8a03c' });
  for (const s of [-1, 1]) g.box(s * 0.03, 0.03, 0.01, 0.014, 0.06, 0.014, { color: '#d0605a' });
}
export function bird(g: Geo): void {
  g.at(0, 0, 0);
  ball(g, 0, 0, 0, 0.09, '#ffffff', 0.8, 7, 4);
  g.box(0, 0, 0.12, 0.05, 0.05, 0.12, { color: '#ffffff' });
  // 翅膀：y 用來拍動（整隻的 y 會被縮放）
  for (const s of [-1, 1]) for (const [a, b, ya, yb] of [[0.05, 0.3, 0, 0.16], [0.3, 0.58, 0.16, 0.1]] as const) g.quad([[s * a, ya, 0.1], [s * b, yb, 0.05], [s * b, yb, -0.07], [s * a, ya, -0.1]], UV1, ['#f4f6f8'], [1], [0, 1, 0]);
}
export function sleepingCat(t: Town, x: number, z: number, ry: number): void {
  t.at(x, 0, z, ry);
  const g = t.flat;
  ball(g, 0, 0.12, 0, 0.23, '#e8a25a', 0.6, 10, 6);
  ball(g, 0.2, 0.14, 0.08, 0.12, '#e8a25a', 0.9, 9, 6);
  for (const s of [-1, 1]) g.box(0.2 + s * 0.06, 0.26, 0.08, 0.05, 0.07, 0.04, { color: '#c47c3a' });
  for (let i = 0; i < 3; i += 1) g.box(-0.1 + i * 0.09, 0.245, 0, 0.035, 0.03, 0.26, { color: '#c47c3a' });
  for (let i = 0; i < 6; i += 1) { const a = 2.4 + i * 0.36; ball(g, Math.cos(a) * 0.25, 0.06, Math.sin(a) * 0.25, 0.045, i > 3 ? '#fff2dc' : '#d99048', 1, 6, 4); }
}

// 晚上牆自己亮一點（窗戶、路燈照上去的暖光），越高越淡
export function washed(m: MeshLambertMaterial, wash: { value: Color }, fall = 0.1): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uWash = wash;
    sh.vertexShader = `varying float vWashY;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWashY = (modelMatrix * vec4(position, 1.0)).y;');
    sh.fragmentShader = `uniform vec3 uWash;\nvarying float vWashY;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uWash * (.22 + .78 * exp(-max(0., vWashY) * ${fall.toFixed(3)}));`);
  };
  m.customProgramCacheKey = () => `${key}-wash-${fall}`;
  return m;
}
