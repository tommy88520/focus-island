// 大阪道頓堀的造型：貼圖、五家大招牌的店、戎橋、河岸木棧道和樓梯、電子看板、新世界的拱門、炸串店、比利肯、通天閣、觀光船。
// 店名、招牌的字、顏色都照 2D 的 osaka.ts、osakaArt.ts；街上其他大樓的正面沿用中洲屋台的（nakasuBuild.ts）。
import { CanvasTexture, LinearFilter, SRGBColorSpace, Vector3, type Texture } from 'three';
import { DOTON_SHOPS } from 'src/pages/index/pixel/osaka';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { limb } from '../build';
import { hull } from '../canal';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { bulb, neonTube, neonWords, runningLights, type NeonMode, type NeonWord, type NeonWords, type Runner } from '../signs';
import { paint, pick, tile } from '../textures';
import { paperLantern } from '../yatai';
import { City, NEON, planter, type Neon } from './nakasuBuild';
import { BRIDGE, CANAL, DECK, LANE, TOWER, TREAD, bridgeY, frameAt, heightAt, toWorld } from './osakaPath';

type V3 = [number, number, number];
type UV = [number, number][];
const UV1: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const STEEL = { hi: '#c8ced8', base: '#9aa0a8', dark: '#4a4f5a', deep: '#2a2d33' } as const;
const WOOD = { hi: '#c08a52', base: '#8a5a32', dark: '#5a3a22', deep: '#3a2a20' } as const;
const GOLD = { hi: '#f0d88a', base: '#e0bc5c', dark: '#c9a24a', deep: '#8a6a2a' } as const;
export const RED_LANTERN = '#e8402e';

// ═══════════════ 字：只用 2D 有的 ═══════════════
const WORDS: NeonWord[] = [
  { id: 'v-doton', text: '道頓堀', hue: '#ff6ad5', tall: true }, { id: 'v-tako', text: 'たこ焼', hue: '#ff4a3a', tall: true }, { id: 'v-kani', text: 'かに料理', hue: '#ff5a4a', tall: true, board: '#2a1014' },
  { id: 'v-okono', text: 'お好み焼', hue: '#ffb03a', tall: true }, { id: 'v-ramen', text: 'ラーメン', hue: '#4ad0ff', tall: true }, { id: 'v-kuida', text: '食い倒れ', hue: '#ffd23f', tall: true },
  { id: 'v-kushi', text: '串かつ', hue: '#7aee6a', tall: true }, { id: 'v-osaka', text: 'OSAKA', hue: '#b48aff', tall: true }, { id: 'v-ookini', text: 'おおきに', hue: '#ff6ad5', tall: true }, { id: 'v-shin', text: '新世界', hue: '#ffd23f', tall: true },
  { id: 'h-doton', text: '道頓堀', hue: '#5ad6ff' }, { id: 'h-osaka', text: 'OSAKA', hue: '#ffd23f' }, { id: 'h-kuida', text: '食い倒れ', hue: '#ff6a6a' }, { id: 'h-ookini', text: 'おおきに!', hue: '#7aee6a' }, { id: 'h-tako', text: 'たこ焼', hue: '#ffb03a' },
  { id: 'h-ramen', text: 'ラーメン', hue: '#ff6ad5' }, { id: 'h-kani', text: 'かに料理', hue: '#ff5a4a' }, { id: 'h-okono', text: 'お好み焼', hue: '#ffd23f' }, { id: 'h-kushi', text: '串かつ', hue: '#5ad6ff' },
  ...DOTON_SHOPS.map((s, i): NeonWord => ({ id: `shop${i}`, text: s.name, hue: '#fff6e4', board: s.color, plain: true })),
  { id: 'arch', text: '新世界 SHINSEKAI', hue: '#ffe08a', board: '#1f2a44' }, { id: 'tower', text: '通天閣', hue: '#ffffff', board: '#c8102e', plain: true },
  { id: 'kushi', text: '串かつ', hue: '#c8102e', board: '#f6c945', plain: true }, { id: 'ganso', text: '元祖', hue: '#2a1a14', board: '#f4efe2', plain: true }, { id: 'ebisu', text: '戎橋', hue: '#3a3430', board: '#d8d0c0', tall: true, plain: true },
];

// ═══════════════ 貼圖 ═══════════════
// 木棧道：一條一條的木板，釘子
export const plankTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let k = 0; k < 8; k += 1) {
    px(c, pick(['#e8dccb', '#dccdb8', '#f2e8da', '#d2c2ac', '#e2d4c0'], r()), 0, k * 8, 64, 8);
    for (let i = 0; i < 12; i += 1) px(c, pick(['#c8b69e', '#f8f0e4', '#bca88e'], r()), Math.floor(r() * 60), k * 8 + 1 + Math.floor(r() * 5), 4 + Math.floor(r() * 14), 1);
    px(c, '#8a7660', 0, k * 8 + 7, 64, 1);
    const x = Math.floor(r() * 64);
    px(c, '#8a7660', x, k * 8, 1, 8);
    for (const q of [2, 60]) px(c, '#9a8a78', q, k * 8 + 3);
  }
}, 451));
// 大街的石板：淺色大方塊，中間一條深一條淺
export const pavingTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  for (let j = 0; j < 8; j += 1) for (let i = 0; i < 4; i += 1) {
    const [x, y] = [i * 32 + (j % 2) * 16, j * 16];
    for (const q of [x, x - 128]) {
      px(c, pick(['#e4dfd8', '#d8d2ca', '#eee9e2', '#cfc8be', '#e0d8cc'], r()), q, y, 32, 16);
      px(c, '#f8f4ee', q, y, 31, 1);
      px(c, '#aaa298', q, y + 15, 32, 1);
      px(c, '#b0a89e', q + 31, y, 1, 16);
    }
    for (let k = 0; k < 8; k += 1) px(c, pick(['#c6beb2', '#f4f0ea', '#beb6aa'], r()), (x + 2 + Math.floor(r() * 27)) % 128, y + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 318));
// 店裡面（六種，每格 128×64）：章魚燒、螃蟹、大阪燒、拉麵、霓虹、炸串
export const shopTexture = (night: boolean): Texture => tile(paint(256, 192, (c, r) => {
  const HUE = [['#ffd08a', '#c8502c'], ['#ffe2b0', '#b05a34'], ['#ffcf80', '#a8502a'], ['#ffd89c', '#8a3c2c'], ['#e8b8ff', '#5a3a8a'], ['#ffd894', '#9a5228']] as const;
  for (let k = 0; k < 6; k += 1) {
    const [x, y] = [(k % 2) * 128, Math.floor(k / 2) * 64];
    const g = c.createLinearGradient(0, y, 0, y + 60);
    g.addColorStop(0, night ? HUE[k]![0] : '#c4a684');
    g.addColorStop(1, night ? HUE[k]![1] : '#6e5644');
    c.fillStyle = g;
    c.fillRect(x, y, 128, 64);
    const dark = night ? '#5a2614' : '#3a2a20';
    // 後牆的瓷磚、菜單、架子
    for (let q = 0; q < 128; q += 8) px(c, 'rgba(255,255,255,0.10)', x + q, y, 1, 40);
    for (let q = 0; q < 40; q += 8) px(c, 'rgba(255,255,255,0.10)', x, y + q, 128, 1);
    for (let q = 0; q < 13; q += 1) if (r() < 0.85) { px(c, night ? '#fff6dc' : '#e8dcc4', x + 6 + q * 9, y + 9, 6, 14); for (const j of [12, 15, 18, 20]) px(c, k === 1 ? '#c8382a' : '#a8623a', x + 8 + q * 9, y + j, 2, 2); }
    px(c, dark, x + 4, y + 33, 120, 1);
    for (let q = 0; q < 22; q += 1) if (r() < 0.75) { const h = 3 + Math.floor(r() * 5); px(c, pick(night ? ['#8a3a22', '#4a5a30', '#d8944c', '#5a2a20', '#f0e0c0'] : ['#5a3426', '#3c4a34', '#8a6a4a', '#d8ccb4'], r()), x + 6 + q * 5 + Math.floor(r() * 2), y + 33 - h, 3, h); }
    for (const q of [22, 64, 106]) { px(c, dark, x + q, y, 1, 5); px(c, night ? '#fffbe8' : '#e0d0b0', x + q - 5, y + 5, 11, 4); }
    // 客人、吧檯
    for (let q = 0; q < 6; q += 1) if (r() < 0.7) { const a = x + 8 + q * 20 + Math.floor(r() * 6); px(c, dark, a, y + 42, 11, 12); px(c, dark, a + 2, y + 35, 7, 7); px(c, night ? '#e8a878' : '#8a6a54', a + 3, y + 38, 5, 3); }
    px(c, night ? '#7a3a1e' : '#4a382c', x, y + 50, 128, 14);
    px(c, night ? '#f0a45c' : '#8a705a', x, y + 49, 128, 2);
    for (let q = 0; q < 128; q += 10) px(c, dark, x + q, y + 52, 1, 12);
  }
}, 77));
const roomUv = (k: number, half = 0): UV => { const [i, j] = [k % 2, Math.floor(k / 2)]; const [u0, u1] = half ? [i / 2 + (half - 1) / 4, i / 2 + half / 4] : [i / 2, (i + 1) / 2]; return [[u0, 1 - (j + 1) / 3], [u1, 1 - (j + 1) / 3], [u1, 1 - j / 3], [u0, 1 - j / 3]]; };
const winUv = (k: number): UV => { const [a, b] = [(k % 8) / 8, ((k % 8) + 1) / 8]; return [[a, 0.75], [b, 0.75], [b, 1], [a, 1]]; };

// ═══════════════ 一整組一起移動的網格：中洲那套加上會跑的燈、字、店裡 ═══════════════
export class Doton extends City {
  room = new Geo();
  deck = new Geo(0.5);
  names: NeonWords;
  run: Runner;
  constructor(kit: Kit) {
    super();
    this.names = neonWords(kit, WORDS);
    this.run = runningLights(kit);
    this.all.push(this.room, this.deck, this.names.geo, this.run.geo);
  }
  // 光暈貼著腳下的地（木棧道比街道低）
  override pool(kind: Neon | 'warm', x: number, z: number, r: number, k: number, y?: number): void {
    const p = this.world(x, 0, z);
    this.pools[kind].push([p.x, y ?? p.y + 0.03, p.z, r, k]);
  }
  glow(x: number, y: number, z: number, hw: number, hh: number, hue: string, k = 1): void {
    this.halo.quad([[x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z]], UV1, [hue], [k]);
  }
}
export function ball(g: Geo, x: number, y: number, z: number, r: number, color: string, ky = 1, n = 12, m = 7): void {
  for (let i = 0; i < m; i += 1) {
    const [a, b] = [(i / m) * Math.PI, ((i + 1) / m) * Math.PI];
    g.cyl(x, y - Math.cos(a) * r * ky, z, Math.max(0.001, Math.sin(a) * r), Math.max(0.001, Math.sin(b) * r), (Math.cos(a) - Math.cos(b)) * r * ky, n, color, 0.72 + (i / m) * 0.36);
  }
}
const hex = (n: Neon) => NEON[n];

// ── 招牌：貼牆的、伸出來的（都不低於 3.5 公尺）──
export function wallWord(t: Doton, id: string, hue: Neon, x: number, y: number, size: number, o: { mode?: NeonMode; z?: number; light?: boolean } = {}): void {
  const z = o.z ?? 0.72;
  const { w, h } = t.names.put(id, x, y, z + 0.1, size, o.mode ? { mode: o.mode } : {});
  t.flat.box(x, y + h / 2, z, w + 0.07, h + 0.07, 0.18, { color: '#26222e' });
  for (const s of [-0.34, 0.34]) t.flat.box(x + s * w, y + h * 0.5, z / 2 - 0.05, 0.07, 0.07, z, { color: STEEL.dark });
  t.glow(x, y + h / 2, 0.08, w * 0.8 + 1.1, h * 0.8 + 0.9, hex(hue));
  if (o.light !== false) t.light(x, y + h * 0.35, z + 1, hex(hue), 0.7);
}
export function bladeWord(t: Doton, id: string, hue: Neon, x: number, y: number, size: number, mode?: NeonMode): void {
  t.keep(() => {
    t.sub(x, 0, 0.3 + size / 2, Math.PI / 2);
    const { h } = t.names.put(id, 0, y, 0.12, size, { both: true, ...(mode ? { mode } : {}) });
    t.flat.box(0, y + h / 2, 0, size + 0.06, h + 0.06, 0.21, { color: '#26222e' });
    for (const k of [0.12, 0.88]) t.flat.box(size / 2 + 0.16, y + h * k, 0, 0.36, 0.06, 0.06, { color: STEEL.dark });
    t.light(0, y + h * 0.25, 0.6, hex(hue), 0.7);
  });
  t.pool(hue, x, 1.4, 2.4, 0.3);
}
export function lanternRow(t: Doton, x0: number, x1: number, y: number, z: number, n: number): void {
  t.flat.box((x0 + x1) / 2, y + 0.55, z, x1 - x0 + 0.2, 0.05, 0.05, { color: '#2a211d' });
  for (let i = 0; i < n; i += 1) paperLantern(t.neon, t.flat, x0 + ((x1 - x0) * (i + 0.5)) / n, y, z, 0.16, 0.42, i % 2 ? '#ff5a40' : RED_LANTERN);
}

// ═══════════════ 五家大招牌的店：x 從 0 到 w，牆在 z = 0、往 +z 凸 ═══════════════
export const SHOP_H = 10.6;
// 招牌正中間離地多高、離牆多遠
export const SIGN_Y = 6.55;
const WALLS = ['#f0e2c6', '#dfe6ee', '#f4d8c4', '#ecdcb8', '#3a3d50'] as const;
const PANEL = ['#ffce3a', '#f6efe0', '#c8202a', '#1f3f78', '#1f1a2a'] as const;
export function dotonShop(t: Doton, i: number, w: number, depth: number): void {
  const shop = DOTON_SHOPS[i]!;
  const [g, wall] = [t.flat, WALLS[i]!];
  const r = seeded(800 + i);
  const H = SHOP_H + [0.6, 0, 0.4, 0.8, 1.2][i]!;
  t.wall.box(w / 2, H / 2, -depth / 2, w - 0.04, H, depth, { color: wall, top: '#8f8b92' });
  for (const [y, h, c] of [[H + 0.12, 0.3, STEEL.dark], [9.42, 0.16, wall], [3.62, 0.2, shop.color]] as const) g.box(w / 2, y, 0.1, w, h, 0.26, { color: c });
  // 招牌的底板：一圈會跑的燈泡、放射的線
  const [y0, y1] = [3.86, 9.25];
  g.box(w / 2, (y0 + y1) / 2, 0.1, w - 0.36, y1 - y0, 0.2, { color: '#2a2630' });
  g.box(w / 2, (y0 + y1) / 2, 0.16, w - 0.66, y1 - y0 - 0.3, 0.16, { color: PANEL[i]! });
  if (i < 3) {
    const ray = ['#ffb52a', '#e8dcc0', '#dc3a30'][i]!;
    for (let k = 0; k < 14; k += 1) {
      const [a, b] = [(k / 14) * Math.PI * 2, ((k + 0.5) / 14) * Math.PI * 2];
      const at = (q: number): V3 => { const [X, Y] = [w / 2 - 0.36, (y1 - y0) / 2 - 0.18]; const m = Math.min(X / Math.max(0.01, Math.abs(Math.cos(q))), Y / Math.max(0.01, Math.abs(Math.sin(q)))); return [w / 2 + Math.cos(q) * m, (y0 + y1) / 2 + Math.sin(q) * m, 0.25]; };
      g.quad([[w / 2, (y0 + y1) / 2, 0.25], at(a), at(b), [w / 2, (y0 + y1) / 2, 0.25]], UV1, [ray], [1]);
    }
  } else if (i === 3) {
    // 龍的底板：金色的捲雲
    for (let k = 0; k < 9; k += 1) for (let q = 0; q < 5; q += 1) { const a = q * 1.1 + k; g.box(0.9 + ((k * 2.27) % (w - 1.8)) + Math.cos(a) * 0.3, y0 + 0.6 + ((k * 1.63) % 4.2) + Math.sin(a) * 0.22, 0.25, 0.3 - q * 0.03, 0.12, 0.03, { color: q % 2 ? '#e8b830' : '#f6c945' }); }
  }
  const N = Math.round((w * 2 + (y1 - y0) * 2) / 0.36);
  for (let k = 0; k < N; k += 1) {
    const L = (k / N) * 2 * (w - 0.5 + y1 - y0);
    const [W, T] = [w - 0.5, y1 - y0];
    const [x, y] = L < W ? [L, 0] : L < W + T ? [W, L - W] : L < W * 2 + T ? [W * 2 + T - L, T] : [0, 2 * (W + T) - L];
    bulb(t.run.geo, 0.25 + x, y0 + y, 0.25, i % 2 ? '#fff0c0' : '#ffd23f', k / 5);
  }
  // 照招牌的燈：上面伸出來的三支
  for (const x of [w * 0.2, w * 0.5, w * 0.8]) { g.box(x, 9.5, 0.75, 0.05, 0.05, 1.3, { color: STEEL.deep }); g.cyl(x, 9.28, 1.4, 0.16, 0.07, 0.22, 8, STEEL.dark); t.neon.cyl(x, 9.25, 1.4, 0.13, 0.13, 0.04, 8, '#fff2c8'); }
  // 頂樓的窗
  const cols = Math.floor(w / 1.3);
  for (let k = 0; k < cols; k += 1) { const x = ((k + 0.5) / cols) * w; t.glass.quad([[x - 0.42, 9.66, 0.03], [x + 0.42, 9.66, 0.03], [x + 0.42, H - 0.14, 0.03], [x - 0.42, H - 0.14, 0.03]], winUv(Math.floor(r() * 8)), ['#ffffff'], [0.85 + r() * 0.25]); g.box(x, 9.62, 0.08, 1, 0.07, 0.16, { color: '#fff4e4' }); }
  // ── 一樓：店裡、柱子、櫃檯、暖簾、招牌板 ──
  t.room.quad([[0.2, 0.05, 0.05], [w - 0.2, 0.05, 0.05], [w - 0.2, 2.6, 0.05], [0.2, 2.6, 0.05]], roomUv(i), ['#ffffff'], [1]);
  for (const x of [0.12, w - 0.12]) g.box(x, 1.75, 0.18, 0.26, 3.5, 0.36, { color: i === 4 ? '#4a3a6a' : WOOD.dark, ao: 0.75 });
  g.box(w / 2, 3.08, 0.24, w, 0.98, 0.36, { color: shop.color });
  for (const y of [2.62, 3.55]) g.box(w / 2, y, 0.3, w + 0.04, 0.07, 0.4, { color: '#ffe08a' });
  const { w: tw } = t.names.size(`shop${i}`, 0.84);
  t.names.put(`shop${i}`, w / 2, 2.67, 0.45, 0.84);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k += 1) { const x = w / 2 + s * (tw / 2 + 0.36 + k * 0.42); if (x > 0.3 && x < w - 0.3) ball(g, x, 3.09, 0.44, 0.13, '#fff6e4', 1, 8, 4); }
  lanternRow(t, 0.5, w - 0.5, 1.92, 0.62, Math.round(w / 1.05));
  // 門口在中間：白色的暖簾
  const door = i === 0 ? w * 0.8 : i === 2 ? w * 0.22 : w * 0.5;
  for (let k = 0; k < 4; k += 1) g.box(door - 0.6 + k * 0.4, 1.95, 0.34, 0.37, 0.66, 0.02, { color: i === 4 ? '#ff8ad8' : k % 2 ? '#f4efe2' : '#fffaf0' });
  g.box(door, 2.3, 0.34, 1.76, 0.05, 0.05, { color: WOOD.base });
  if (i === 0 || i === 2) counter(t, i, i === 0 ? 0.35 : w * 0.4, i === 0 ? w * 0.64 : w - 0.35);
  else if (i === 1) {
    // 螃蟹：玻璃水槽
    for (const x of [w * 0.2, w * 0.8]) { g.box(x, 0.35, 0.62, 1.9, 0.7, 0.6, { color: '#6a4a3a', ao: 0.8 }); t.neon.box(x, 0.98, 0.62, 1.84, 0.54, 0.54, { color: '#5ab4d8' }); for (const s of [-1, 1]) for (const q of [-1, 1]) g.box(x + s * 0.93, 0.98, 0.62 + q * 0.28, 0.05, 0.56, 0.05, { color: STEEL.hi }); g.box(x, 1.28, 0.62, 1.94, 0.06, 0.64, { color: STEEL.dark }); for (let k = 0; k < 4; k += 1) { const cx = x - 0.66 + k * 0.44; g.box(cx, 0.84 + (k % 2) * 0.12, 0.905, 0.22, 0.11, 0.03, { color: '#d9382a' }); for (const s of [-1, 1]) g.box(cx + s * 0.15, 0.82 + (k % 2) * 0.12, 0.905, 0.1, 0.03, 0.03, { color: '#d9382a' }); } }
  } else if (i === 3) {
    // 拉麵：餐券機、菜單立牌、大骨湯桶
    g.box(w * 0.16, 0.86, 0.5, 0.8, 1.72, 0.5, { color: '#c8202a' });
    for (let k = 0; k < 12; k += 1) t.neon.box(w * 0.16 - 0.24 + (k % 4) * 0.16, 1.44 - Math.floor(k / 4) * 0.2, 0.76, 0.12, 0.13, 0.02, { color: ['#ffd23f', '#fff6e4', '#7aee6a', '#ff8a6a'][(k * 3) % 4]! });
    for (const [k, x] of [w * 0.74, w * 0.88].entries()) { g.cyl(x, 0, 0.62, 0.3, 0.3, 0.72, 14, '#b8c0ca', 0.8, '#e8d8b0'); g.cyl(x, 0.68, 0.62, 0.33, 0.33, 0.05, 14, '#dfe5ec'); void k; }
  } else {
    // 霓虹：玻璃門、兩邊的燈管
    for (const x of [w * 0.18, w * 0.82]) { g.box(x, 1.2, 0.34, 1.6, 1.9, 0.1, { color: '#2a2440' }); for (let k = 0; k < 4; k += 1) neonTube(t.run.geo, [[x - 0.6 + k * 0.09, 0.4 + k * 0.11], [x + 0.6 - k * 0.09, 0.4 + k * 0.11], [x + 0.6 - k * 0.09, 2 - k * 0.11], [x - 0.6 + k * 0.09, 2 - k * 0.11], [x - 0.6 + k * 0.09, 0.4 + k * 0.11]], 0.4, [hex('pink'), hex('cyan'), hex('violet'), hex('yellow')][k]!, 0.05, k * 0.25); }
  }
  planter(t, 0.45, 0.72, i + 60);
  // 燈和地上的光
  const hue = (['yellow', 'red', 'yellow', 'green', 'pink'] as const)[i]!;
  t.light(w / 2, 4.6, 2.6, ['#ffc46a', '#ff8a6a', '#ffb060', '#8af0c0', '#ff8ae0'][i]!, 1.35);
  t.light(w / 2, 2.1, 1.3, '#ffb870', 0.9);
  t.pool(hue, w / 2, 2.6, 4.2, 0.4);
  t.pool('warm', w * 0.3, 1.2, 2.6, 0.5);
  t.pool('warm', w * 0.7, 1.2, 2.6, 0.5);
  t.glow(w / 2, (y0 + y1) / 2, 0.29, w * 0.62, 3.6, hex(hue), 0.5);
}
// 賣章魚燒、大阪燒的櫃檯：鐵板、做好的一盤一盤
function counter(t: Doton, i: number, x0: number, x1: number): void {
  const g = t.flat;
  const [x, w] = [(x0 + x1) / 2, x1 - x0];
  t.wood.box(x, 0.5, 0.74, w, 1, 0.68, { color: WOOD.base, ao: 0.7 });
  for (let k = 0; k <= Math.round(w / 0.5); k += 1) t.wood.box(x0 + k * (w / Math.round(w / 0.5)), 0.5, 1.09, 0.05, 0.94, 0.03, { color: WOOD.dark });
  g.box(x, 1.03, 0.76, w + 0.1, 0.07, 0.82, { color: STEEL.hi, top: '#dfe5ec' });
  const r = seeded(i + 5);
  if (i === 0) {
    for (const cx of [x - w * 0.24, x + w * 0.16]) {
      g.box(cx, 1.1, 0.7, 1.3, 0.09, 0.56, { color: '#2a2a30', top: '#3a3a42' });
      for (let k = 0; k < 32; k += 1) ball(g, cx - 0.56 + (k % 8) * 0.16, 1.16, 0.5 + Math.floor(k / 8) * 0.135, 0.062, r() < 0.25 ? '#f0cf90' : '#c9803a', 1, 7, 4);
    }
    for (let k = 0; k < 4; k += 1) { const cx = x0 + 0.3 + k * 0.5; g.box(cx, 1.1, 1.06, 0.4, 0.05, 0.2, { color: '#e8c890' }); for (let q = 0; q < 6; q += 1) ball(g, cx - 0.12 + (q % 3) * 0.12, 1.16, 1.01 + Math.floor(q / 3) * 0.1, 0.055, q % 2 ? '#6a3a1a' : '#8a4a20', 1, 7, 4); }
  } else {
    g.box(x, 1.1, 0.68, w * 0.86, 0.08, 0.54, { color: '#2a2a30', top: '#3c3c44' });
    for (let k = 0; k < 4; k += 1) { const cx = x - w * 0.31 + k * w * 0.205; g.cyl(cx, 1.13, 0.68, 0.23, 0.22, 0.05, 14, '#c47a3a', 1, k % 2 ? '#6a3a1a' : '#e8c070'); if (k % 2) for (const q of [-0.12, -0.04, 0.04, 0.12]) { g.box(cx + q, 1.185, 0.68, 0.02, 0.012, 0.34, { color: '#fff6d8' }); g.box(cx, 1.187, 0.68 + q, 0.34, 0.012, 0.02, { color: '#fff6d8' }); } }
  }
  // 醬料罐
  for (let k = 0; k < 3; k += 1) g.cyl(x1 - 0.2 - k * 0.15, 1.07, 0.98, 0.045, 0.03, 0.2, 7, ['#c8202a', '#f6e6c0', '#4a2414'][k]!, 1, '#ffffff');
}
// 屋頂上的大霓虹：鐵架子、一圈光環
export function roofSign(t: Doton, id: string, hue: Neon, x: number, y: number, size: number, mode: NeonMode = 'pulse'): void {
  const { w, h } = t.names.put(id, x, y + 0.5, 0.13, size, { mode });
  t.flat.box(x, y + 0.5 + h / 2, 0, w + 0.14, h + 0.14, 0.22, { color: '#26222e' });
  for (let i = 0; i < 5; i += 1) t.flat.box(x + (i / 4 - 0.5) * w * 0.9, y + 0.2, -0.1, 0.09, 1.2, 0.09, { color: STEEL.dark });
  t.glow(x, y + h / 2 + 0.4, 0.16, w * 0.85, h * 1.5, hex(hue), 0.5);
  t.light(x, y + 1, 1.2, hex(hue), 0.8);
}
// 牆上的扇形燈管（對岸）：一圈一圈往外亮
export function neonFan(t: Doton, x: number, y: number, R: number, hues: readonly Neon[]): void {
  hues.forEach((n, k) => { const q = R * (1 - k * 0.17); neonTube(t.run.geo, Array.from({ length: 15 }, (_, i): [number, number] => { const a = (i / 14) * Math.PI; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), 0.26, hex(n), 0.09, k * 0.22, 6); });
  for (let k = 0; k <= 8; k += 1) { const a = (k / 8) * Math.PI; neonTube(t.run.geo, [[x + Math.cos(a) * R * 0.2, y + Math.sin(a) * R * 0.2], [x + Math.cos(a) * R * 1.12, y + Math.sin(a) * R * 1.12]], 0.24, hex('yellow'), 0.05, 0, 2.2); }
  t.glow(x, y + R * 0.45, 0.2, R * 1.7, R * 1.4, hex(hues[0]!), 0.7);
}

// ═══════════════ 戎橋 ═══════════════
const RAIL = BRIDGE.half - 0.16;
export function ebisuBridge(t: Doton): void {
  t.at(0, 0, 0);
  const { half } = BRIDGE;
  const [Z0, Z1] = [DECK.south + 0.4, DECK.wall];
  const N = 26;
  const Z = (i: number) => Z0 + ((Z1 - Z0) * i) / N;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [Z(i), Z(i + 1)];
    const [ya, yb] = [bridgeY(a), bridgeY(b)];
    const v = (z: number) => -z * 0.25;
    // 橋面：中間淺、兩邊一條深色的邊
    t.deck.quad([[-half, ya, a], [half, ya, a], [half, yb, b], [-half, yb, b]], [[-half * 0.25, v(a)], [half * 0.25, v(a)], [half * 0.25, v(b)], [-half * 0.25, v(b)]], ['#d6cec4'], [i % 2 ? 0.96 : 1]);
    for (const s of [-1, 1]) t.flat.quad([[s * 2.5 - 0.09, ya + 0.012, a], [s * 2.5 + 0.09, ya + 0.012, a], [s * 2.5 + 0.09, yb + 0.012, b], [s * 2.5 - 0.09, yb + 0.012, b]], UV1, ['#7a4a3a'], [1]);
    t.stone.quad([[-half, yb - 0.5, b], [half, yb - 0.5, b], [half, ya - 0.5, a], [-half, ya - 0.5, a]], UV1, ['#8d887e'], [0.5]);
    for (const s of [-1, 1]) {
      const X = s * (half + 0.02);
      const f = (p: readonly [V3, V3, V3, V3]): [V3, V3, V3, V3] => (s > 0 ? [p[0], p[1], p[2], p[3]] : [p[1], p[0], p[3], p[2]]);
      t.stone.quad(f([[X, ya - 0.52, a], [X, yb - 0.52, b], [X, yb + 0.1, b], [X, ya + 0.1, a]]), [[a * 0.4, 0], [b * 0.4, 0], [b * 0.4, 0.3], [a * 0.4, 0.3]], ['#c9c2b4'], [0.95]);
      // 橋邊的一條光
      if (a < 14 && b > -0.8) { const Y = X + s * 0.03; t.run.geo.quad(f([[Y, ya - 0.36, a], [Y, yb - 0.36, b], [Y, yb - 0.26, b], [Y, ya - 0.26, a]]), [[i * 0.16, 0], [i * 0.16 + 0.16, 0], [i * 0.16 + 0.16, 1], [i * 0.16, 1]], [hex(i % 6 < 3 ? 'violet' : 'cyan')], [1]); }
      // 東邊往木棧道的樓梯口不能有欄杆
      const zm = (a + b) / 2;
      if (s > 0 && zm < -0.9 && zm > -5.7) continue;
      const x = s * RAIL;
      const ym = (ya + yb) / 2;
      t.flat.box(x, ym + 0.5, zm, 0.09, 1, 0.09, { color: STEEL.dark });
      t.flat.box(x, ym + 0.08, zm, 0.2, 0.16, Math.abs(b - a) + 0.02, { color: '#8d8578' });
      for (const [h, q, c] of [[1.02, 0.1, WOOD.hi], [0.72, 0.035, STEEL.base], [0.5, 0.035, STEEL.base], [0.29, 0.035, STEEL.base]] as const) limb(t.flat, new Vector3(x, ya + h, a), new Vector3(x, yb + h, b), q * 0.6, q * 0.6, c);
      t.at(0, 0, 0);
    }
  }
  // 橋頭的石柱：「戎橋」、上面一盞燈
  for (const [x, z] of [[-RAIL, 13.3], [RAIL, 13.3], [-RAIL, -0.5], [RAIL, -0.5], [-RAIL, 6.5], [RAIL, 6.5]] as const) {
    const y = bridgeY(z);
    const end = z !== 6.5;
    t.at(x, y, z);
    if (end) { t.stone.box(0, 0.65, 0, 0.5, 1.3, 0.5, { color: '#cfc8ba', ao: 0.75 }); t.stone.box(0, 1.33, 0, 0.6, 0.1, 0.6, { color: '#e2dccf' }); if (z > 0) t.keep(() => { t.sub(0, 0, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2); t.names.put('ebisu', 0, 0.3, 0.256, 0.36); }); }
    t.flat.cyl(0, end ? 1.36 : 0.9, 0, 0.055, 0.04, 1.5, 8, STEEL.deep);
    ball(t.neon, 0, end ? 3.02 : 2.56, 0, 0.21, '#fff0cc', 1, 12, 7);
    t.flat.cyl(0, end ? 2.8 : 2.34, 0, 0.07, 0.13, 0.08, 8, STEEL.dark);
    t.lamps.push({ x, y: y + 2.8, z, r: 0.95, hue: '#ffd6a0' });
    t.pools.warm.push([x * 0.7, y + 0.04, z, 3, 0.42]);
  }
  // 橋北邊：往大街那頭用矮柱子和鏈子圍起來
  for (let k = 0; k < 6; k += 1) {
    const x = -2.6 + k * 1.04;
    t.at(x, 0, -6);
    t.flat.cyl(0, 0, 0, 0.09, 0.09, 0.72, 9, STEEL.dark, 0.8, STEEL.hi);
    t.neon.cyl(0, 0.56, 0, 0.095, 0.095, 0.05, 9, '#ffd88a');
    if (k < 5) for (let q = 0; q < 6; q += 1) { const u = (q + 0.5) / 6; t.flat.box(u * 1.04, 0.6 - Math.sin(u * Math.PI) * 0.16, 0, 0.13, 0.035, 0.035, { color: STEEL.base }); }
  }
}
// 樓梯：一階一階照走路的高度；half 是踏面半寬、side 是兩邊石座多寬
export function stairs(t: Doton, s0: number, s1: number, half: number, side: number): void {
  const n = Math.round((s1 - s0) / TREAD);
  const rail: [Vector3, Vector3][] = [];
  for (let k = 0; k < n; k += 1) {
    const s = s0 + (k + 0.5) * TREAD;
    const f = frameAt(s);
    const [p, y, low] = [toWorld(s, 0), heightAt(s), DECK.y - 0.1];
    t.at(p.x, 0, p.z, Math.atan2(-f.tx, -f.tz));
    t.stone.box(0, (y + low) / 2, 0, half * 2, y - low, TREAD + 0.03, { color: k % 2 ? '#d2cabc' : '#dcd5c8', top: '#e6e0d4' });
    // 踏面邊緣：防滑條、每兩階一條小燈
    const edge = heightAt(s0 + 0.01) > heightAt(s1 - 0.01) ? -1 : 1;
    t.flat.box(0, y + 0.006, edge * (TREAD / 2 - 0.05), half * 2 - 0.1, 0.014, 0.05, { color: '#c9a24a' });
    if (k % 2) t.neon.box(0, y - 0.05, edge * (TREAD / 2 + 0.022), half * 1.7, 0.03, 0.012, { color: '#ffd08a' });
    for (const q of [-1, 1]) t.stone.box(q * (half + side / 2), (y + 0.32 + low) / 2, 0, side, y + 0.32 - low, TREAD + 0.03, { color: '#c2baac', top: '#d6cfc2' });
    if (k % 4 === 0 || k === n - 1) { const at = (q: number) => t.world(q * (half + side / 2), y + 0.32, 0); rail.push([at(-1), at(1)]); }
  }
  t.at(0, 0, 0);
  for (const q of [0, 1] as const) rail.forEach((r, i) => {
    const a = r[q];
    t.at(0, 0, 0);
    t.flat.box(a.x, a.y + 0.36, a.z, 0.055, 0.74, 0.055, { color: STEEL.dark });
    const b = rail[i + 1]?.[q];
    if (b) for (const h of [0.72, 0.4]) limb(t.flat, new Vector3(a.x, a.y + h, a.z), new Vector3(b.x, b.y + h, b.z), h > 0.5 ? 0.04 : 0.02, h > 0.5 ? 0.04 : 0.02, h > 0.5 ? WOOD.hi : STEEL.base);
  });
  t.at(0, 0, 0);
}
// 木棧道邊：一條木頭壓邊、會亮的燈條、矮欄杆（open 那幾段不要欄杆：座位前面、上船的地方）
export function deckEdge(t: Doton, x0: number, x1: number, z: number, dir: 1 | -1, open: readonly (readonly [number, number])[]): void {
  t.at(0, DECK.y, 0);
  for (let x = x0; x < x1; x += 6) { const w = Math.min(6, x1 - x); t.wood.box(x + w / 2, 0.07, z - dir * 0.14, w - 0.02, 0.18, 0.28, { color: WOOD.base, along: true }); t.neon.box(x + w / 2, -0.05, z + dir * 0.012, w - 0.1, 0.05, 0.02, { color: '#ffc27a' }); }
  for (let x = x0; x < x1 - 1.5; x += 1.6) {
    if (open.some(([a, b]) => x + 1.6 > a && x < b)) continue;
    for (const q of [x, x + 1.6]) t.flat.box(q, 0.5, z - dir * 0.16, 0.07, 0.8, 0.07, { color: STEEL.dark });
    t.flat.box(x + 0.8, 0.9, z - dir * 0.16, 1.6, 0.06, 0.08, { color: WOOD.hi });
    for (const y of [0.64, 0.42]) t.flat.box(x + 0.8, y, z - dir * 0.16, 1.6, 0.025, 0.025, { color: STEEL.base });
  }
}
// 木棧道的長椅：木頭椅面、椅背，椅腳底下一條光。坐的人面向 +z（對岸）
export function deckBench(t: Doton): void {
  for (const z of [-0.18, 0, 0.18]) t.wood.box(0, 0.45, z, 2.5, 0.055, 0.155, { color: '#a8703f', top: '#c08a52', along: true });
  for (const x of [-1, 1]) t.stone.box(x, 0.21, 0, 0.3, 0.42, 0.48, { color: '#cfc8ba' });
  t.neon.box(0, 0.4, 0, 1.6, 0.025, 0.1, { color: '#ffc27a' });
  t.pool('warm', 0, 0, 1.7, 0.5, DECK.y + 0.03);
}
export function deckLamp(t: Doton, x: number, z: number): void {
  t.at(x, DECK.y, z);
  t.flat.cyl(0, 0, 0, 0.14, 0.12, 0.2, 8, STEEL.deep);
  t.flat.cyl(0, 0.2, 0, 0.05, 0.04, 2.3, 8, STEEL.deep);
  t.neon.cyl(0, 2.5, 0, 0.13, 0.17, 0.4, 8, '#ffe2b0');
  t.flat.cyl(0, 2.9, 0, 0.22, 0.05, 0.14, 8, STEEL.deep);
  t.lamps.push({ x, y: DECK.y + 2.6, z, r: 0.85, hue: '#ffcf90' });
  t.pools.warm.push([x, DECK.y + 0.035, z, 2.8, 0.42]);
}
// 遠處的橋
export function plainBridge(t: Doton, x: number): void {
  t.at(x, 0, 0);
  const [z0, z1] = [DECK.wall, DECK.south];
  t.stone.box(0, -0.1, (z0 + z1) / 2, 6, 0.7, z1 - z0, { color: '#b8b2a6' });
  for (const z of [CANAL.n - 0.5, CANAL.s + 0.5]) t.stone.box(0, -1.9, z, 5.4, 3, 1, { color: '#a39d90' });
  for (const s of [-1, 1]) {
    for (const y of [0.6, 1.1]) t.flat.box(s * 2.9, y, (z0 + z1) / 2, 0.09, 0.08, z1 - z0, { color: '#8a3a30' });
    for (let k = 0; k <= 10; k += 1) { const z = z0 + ((z1 - z0) * k) / 10; t.flat.box(s * 2.9, 0.66, z, 0.1, 0.9, 0.1, { color: '#8a3a30' }); if (k % 3 === 0) { t.flat.cyl(s * 2.9, 1.1, z, 0.05, 0.05, 1.7, 6, STEEL.deep); t.neon.cyl(s * 2.9, 2.8, z, 0.16, 0.2, 0.36, 7, '#ffe2b0'); } }
    t.neon.box(s * 3.03, -0.3, (z0 + z1) / 2, 0.02, 0.07, 13, { color: hex('cyan') });
  }
}

// ═══════════════ 戎橋正前方的大型電子看板 ═══════════════
export const SCREEN = { w: 11.6, h: 6.96, y: 4.3 } as const;
export function screenFrame(t: Doton): void {
  const { w, h, y } = SCREEN;
  const g = t.flat;
  g.box(0, y + h / 2, 0.24, w + 0.7, h + 0.7, 0.48, { color: STEEL.deep });
  for (const s of [-1, 1]) g.box(s * (w / 2 + 0.6), (y + h) / 2 + 0.4, 0.2, 0.34, y + h + 0.8, 0.4, { color: '#6b7280' });
  neonTube(t.run.geo, [[-w / 2 - 0.2, y - 0.2], [w / 2 + 0.2, y - 0.2], [w / 2 + 0.2, y + h + 0.2], [-w / 2 - 0.2, y + h + 0.2], [-w / 2 - 0.2, y - 0.2]], 0.5, hex('cyan'), 0.12, 0, 7);
  t.glow(0, y + h / 2, 0.02, w * 0.85, h * 0.95, '#ffe0b0', 0.8);
  t.light(0, 4.2, 3, '#ffe0b4', 1.4);
  t.pool('warm', 0, 4, 6.5, 0.5);
}
const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
// 三個畫面輪流（跟 2D 一樣）：OSAKA おおきに!、跳動的彩色方塊、食い倒れ 吃到倒為止
export function screenPicture(): { texture: Texture; draw: (seconds: number) => void } {
  const [W, H] = [320, 192];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const say = (s: string, x: number, y: number, size: number, color: string, edge = '#15171f') => { if (!c) return; c.font = `900 ${size}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = size / 7; c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y); };
  const dot = (x: number, y: number, r: number, color: string) => { if (!c) return; c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  // 章魚燒：滾來滾去
  const tako = (x: number, y: number, r: number, a: number) => { if (!c) return; dot(x, y, r, '#c9803a'); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#6a3a1a'; c.beginPath(); c.arc(0, 0, r * 0.86, Math.PI, 0); c.fill(); px(c, '#fff6d8', -r * 0.6, -r * 0.42, r * 1.2, 3); px(c, '#5a9a3a', -r * 0.3, -r * 0.66, 4, 4); px(c, '#5a9a3a', r * 0.24, -r * 0.6, 4, 4); c.restore(); };
  const crab = (x: number, y: number, k: number, s: number) => { if (!c) return; for (let q = -3; q <= 3; q += 2) px(c, '#c42e22', x + q * 9 * k - 2, y + 6 * k, 4 * k, (9 + Math.sin(s * 9 + q) * 4) * k); c.fillStyle = '#e8402e'; c.beginPath(); c.ellipse(x, y, 25 * k, 14 * k, 0, 0, Math.PI * 2); c.fill(); for (const q of [-1, 1]) { px(c, '#e8402e', x + q * 34 * k - 8 * k, y - (20 + Math.sin(s * 6 + q) * 5) * k, 16 * k, 12 * k); dot(x + q * 8 * k, y - 12 * k, 5 * k, '#ffffff'); dot(x + q * 8 * k + 1, y - 12 * k, 2.4 * k, '#15171f'); } };
  return {
    texture,
    draw(s) {
      if (!c) return;
      const scene = Math.floor(s / 4) % 3;
      const u = (s % 4) / 4;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (scene === 0) {
        // 旋轉的光芒
        px(c, '#d8302a', 0, 0, W, H);
        c.fillStyle = '#f0562e';
        for (let k = 0; k < 14; k += 1) { const a = (k / 14) * Math.PI * 2 + s * 0.35; c.beginPath(); c.moveTo(W / 2, 100); c.lineTo(W / 2 + Math.cos(a) * 260, 100 + Math.sin(a) * 260); c.lineTo(W / 2 + Math.cos(a + 0.22) * 260, 100 + Math.sin(a + 0.22) * 260); c.fill(); }
        [...'OSAKA'].forEach((ch, i) => say(ch, 48 + i * 56, 78 - Math.abs(Math.sin(s * 3 - i * 0.5)) * 14, 66, '#ffd23f'));
        say('おおきに!', W / 2, 146, 36, '#ffffff');
      } else if (scene === 1) {
        px(c, '#171a3a', 0, 0, W, H);
        const beat = Math.floor(s * 6);
        for (let k = 0; k < 12; k += 1) { const n = 2 + ((k * 7 + beat * 3) % 6); for (let q = 0; q < n; q += 1) px(c, ['#ff5a4a', '#ffd23f', '#5ad6ff', '#7aee6a', '#ff6ad5', '#ffffff'][(k + (q > n - 2 ? 1 : 0)) % 6]!, 10 + k * 25.4, H - 24 - q * 18, 20, 14); }
        for (let k = 0; k < 5; k += 1) tako(((u * 420 + k * 84) % 420) - 40, 46 + Math.abs(Math.sin(s * 5 + k)) * -20, 18, s * 5 + k);
      } else {
        px(c, '#ffd23f', 0, 0, W, H);
        for (let k = -2; k < 14; k += 1) { c.fillStyle = '#ffbe2a'; c.beginPath(); const x = k * 32 + ((s * 24) % 64); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x - 40, H); c.lineTo(x - 56, H); c.fill(); }
        const bump = 1 + Math.max(0, Math.sin(s * 6)) * 0.05;
        say('食い倒れ', W / 2, 62, 62 * bump, '#e8302a', '#fffaf0');
        say('吃到倒為止', W / 2, 116, 28, '#ffffff');
        crab(((u * 400) % 400) - 40, 160, 1, s);
        tako(((u * 400 + 200) % 400) - 40, 162, 16, s * 4);
      }
      // LED 的格線
      c.fillStyle = 'rgba(0,0,10,0.10)';
      for (let x = 0; x < W; x += 4) c.fillRect(x, 0, 1, H);
      for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
      texture.needsUpdate = true;
    },
  };
}

// ═══════════════ 新世界 ═══════════════
// 拱門：兩根鐵柱、深藍的板子「新世界 SHINSEKAI」、底下一排跑來跑去的燈。朝 +z
export function shinsekaiArch(t: Doton, half: number): void {
  const g = t.flat;
  for (const s of [-1, 1]) {
    g.cyl(s * half, 0, 0, 0.2, 0.16, 6.1, 12, '#6b7280', 0.75);
    t.stone.box(s * half, 0.35, 0, 0.66, 0.7, 0.66, { color: '#cfc8ba', ao: 0.75 });
    g.cyl(s * half, 0.7, 0, 0.26, 0.22, 0.12, 12, '#e8402e');
    paperLantern(t.neon, g, s * (half - 0.5), 3.55, 0.05, 0.26, 0.72, RED_LANTERN);
    g.box(s * (half - 0.26), 4.42, 0.05, 0.6, 0.05, 0.05, { color: STEEL.dark });
    ball(t.neon, s * half, 6.3, 0, 0.24, '#fff0c0', 1, 12, 7);
  }
  const W = half * 2 + 0.7;
  g.box(0, 5.16, 0, W, 1.36, 0.3, { color: '#1f2a44' });
  g.box(0, 5.9, 0, W + 0.1, 0.14, 0.4, { color: '#e8402e' });
  const size = Math.min(1.1, (W - 0.4) / (t.names.size('arch', 1).w));
  for (const a of [0, Math.PI]) t.keep(() => {
    t.sub(0, 0, 0, a);
    t.names.put('arch', 0, 5.18 - size / 2, 0.17, size, { mode: 'steady' });
    const n = Math.round(W / 0.32);
    for (let k = 0; k <= n; k += 1) { bulb(t.run.geo, -W / 2 + 0.1 + (k / n) * (W - 0.2), 4.48, 0.14, '#ffe08a', k / 3, 0.06); if (k % 2) bulb(t.run.geo, -W / 2 + 0.1 + (k / n) * (W - 0.2), 6.02, 0.14, '#ff8a5a', k / 3, 0.05); }
  });
  t.light(0, 4, 1.4, '#ffd890', 1.2);
  t.light(0, 4, -1.4, '#ffd890', 1.2);
  t.pool('yellow', 0, 0, 4.6, 0.4);
}
// 炸串店：黃色的大招牌、深色木頭的店面、「元祖」的布條、兩盞大燈籠。x 從 0 到 w
export function kushiShop(t: Doton, w: number, depth: number): void {
  const g = t.flat;
  const H = 7.4;
  t.wall.box(w / 2, H / 2, -depth / 2, w - 0.04, H, depth, { color: '#5a4030', top: '#6f6b72' });
  t.room.quad([[0.3, 0.05, 0.05], [w - 0.3, 0.05, 0.05], [w - 0.3, 2.7, 0.05], [0.3, 2.7, 0.05]], roomUv(5), ['#ffffff'], [1]);
  for (const x of [0.16, w * 0.34, w * 0.66, w - 0.16]) t.wood.box(x, 1.4, 0.14, 0.24, 2.8, 0.28, { color: WOOD.deep });
  // 屋簷：深色的瓦，一排燈籠
  for (let k = 0; k < Math.round(w / 0.4); k += 1) { const [a, b] = [k * 0.4, k * 0.4 + 0.4]; g.quad([[a, 2.86, 1.25], [b, 2.86, 1.25], [b, 3.3, 0], [a, 3.3, 0]], UV1, [k % 2 ? '#3d4249' : '#50565f'], [1]); g.quad([[b, 2.8, 1.25], [a, 2.8, 1.25], [a, 3.2, 0], [b, 3.2, 0]], UV1, [WOOD.base], [0.7]); }
  t.wood.box(w / 2, 2.82, 1.24, w, 0.1, 0.08, { color: WOOD.dark });
  // 靠桌子那頭留空：坐著的時候燈籠不會貼在鏡頭前面
  lanternRow(t, 3.9, w - 0.4, 2.02, 1.05, 5);
  // 黃色的大招牌
  const size = 2.1;
  g.box(w / 2, 4.72, 0.24, w - 0.2, 2.5, 0.4, { color: '#f6c945' });
  g.box(w / 2, 3.44, 0.3, w - 0.1, 0.18, 0.5, { color: '#c8102e' });
  g.box(w / 2, 6, 0.3, w - 0.1, 0.14, 0.5, { color: '#c8102e' });
  t.names.put('kushi', w / 2, 3.68, 0.46, size);
  for (let k = 0; k < Math.round(w / 0.4); k += 1) for (const y of [3.44, 6]) bulb(t.run.geo, 0.2 + k * 0.4, y, 0.58, '#fff0c0', k / 4 + (y > 5 ? 0.5 : 0));
  // 立體的大串炸串：左右各一支
  for (const s of [-1, 1]) { const x = w / 2 + s * (w / 2 - 0.95); g.cyl(x, 3.6, 0.66, 0.05, 0.05, 2.5, 7, '#e8c890'); for (let k = 0; k < 3; k += 1) ball(g, x, 4.12 + k * 0.62, 0.66, 0.34, k === 1 ? '#c8842c' : '#d9a040', 0.92, 12, 6); }
  // 暖簾、元祖
  const { w: gw } = t.names.size('ganso', 0.62);
  g.box(w * 0.76, 2.28, 0.32, w * 0.3, 0.05, 0.05, { color: WOOD.hi });
  for (const x of [w * 0.76]) { t.names.put('ganso', x, 1.62, 0.34, 0.62); g.box(x, 1.93, 0.32, gw, 0.62, 0.02, { color: '#f4efe2' }); }
  // 白色的大燈籠
  for (const x of [w - 0.75]) { paperLantern(t.neon, g, x, 1.1, 0.55, 0.36, 0.95, '#fff0d8'); g.box(x, 2.3, 0.5, 0.04, 0.5, 0.04, { color: WOOD.deep }); }
  // 頂樓的窗、啤酒箱
  for (let k = 0; k < 5; k += 1) { const x = w * (0.1 + k * 0.2); t.glass.quad([[x - 0.5, 6.3, 0.04], [x + 0.5, 6.3, 0.04], [x + 0.5, 7.2, 0.04], [x - 0.5, 7.2, 0.04]], winUv(k * 3 + 1), ['#ffffff'], [1]); }
  for (const [x, y, c] of [[1.7, 0.16, '#e8b83a'], [1.7, 0.47, '#e8b83a'], [2.25, 0.16, '#c8482f']] as const) g.box(x, y, 0.62, 0.5, 0.29, 0.38, { color: c, ao: 0.8 });
  t.light(w * 0.3, 2, 1.6, '#ffb870', 1.1);
  t.light(w * 0.75, 4, 1.8, '#ffd070', 1);
  t.pool('yellow', w / 2, 2.4, 4.4, 0.42);
  t.pool('warm', w * 0.3, 1.2, 2.6, 0.5);
  t.pool('warm', w * 0.72, 1.2, 2.6, 0.5);
  t.glow(w / 2, 4.7, 0.05, w * 0.7, 2.6, hex('yellow'), 0.5);
}
// 門口的桌子：客人坐在 -z 那邊、面向 +z（通天閣）
export function kushiTable(t: Doton): void {
  const g = t.flat;
  t.wood.box(0, 0.7, 0, 2, 0.07, 0.76, { color: WOOD.base, top: '#a8703f', along: true });
  for (const x of [-0.84, 0.84]) for (const z of [-0.28, 0.28]) t.wood.box(x, 0.34, z, 0.08, 0.68, 0.08, { color: WOOD.dark });
  // 醬汁鐵盒、炸串、啤酒
  g.box(0.02, 0.79, 0.12, 0.42, 0.11, 0.26, { color: '#9aa3b2' });
  g.box(0.02, 0.846, 0.12, 0.36, 0.01, 0.2, { color: '#3a2414' });
  for (const s of [-1, 1]) {
    g.box(s * 0.58, 0.755, 0.04, 0.5, 0.03, 0.26, { color: '#f4f2ea' });
    for (let k = 0; k < 4; k += 1) { const x = s * 0.58 - 0.17 + k * 0.115; g.box(x, 0.8, 0.02, 0.07, 0.065, 0.2, { color: k % 2 ? '#d9a040' : '#c8842c' }); g.box(x, 0.8, -0.16, 0.014, 0.014, 0.18, { color: '#f0dcb0' }); }
    g.cyl(s * 0.9, 0.735, 0.22, 0.07, 0.07, 0.2, 10, '#f0b83a', 0.9);
    g.cyl(s * 0.9, 0.93, 0.22, 0.075, 0.07, 0.06, 10, '#fffaf0', 1, '#ffffff');
    // 紅色的小板凳
    g.cyl(s * 0.55, 0.4, -0.72, 0.21, 0.21, 0.07, 14, '#e23a2a', 1, '#f05a48');
    for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]] as const) g.cyl(s * 0.55 + dx, 0, -0.72 + dz, 0.02, 0.018, 0.4, 5, STEEL.dark);
  }
  t.neon.cyl(-0.3, 0.735, 0.26, 0.06, 0.05, 0.13, 8, '#ffd890');
  t.pool('warm', 0, 0, 1.8, 0.45);
}
// 比利肯：尖尖的頭、瞇瞇眼、腳底朝外；坐在木台上，朝 +z
export function billiken(t: Doton): void {
  const g = t.flat;
  const SHINY = { hi: '#ffdc7a', base: '#f2b840', dark: '#dc9a30' } as const;
  t.wood.box(0, 0.3, 0, 1.3, 0.6, 1.1, { color: '#6b4428', ao: 0.75 });
  t.wood.box(0, 0.64, 0, 1.44, 0.09, 1.24, { color: '#8a5a38' });
  g.box(0, 0.32, 0.56, 0.8, 0.3, 0.02, { color: '#c8102e' });
  for (let k = 0; k < 5; k += 1) g.box(-0.28 + k * 0.14, 0.32, 0.575, 0.07, 0.07, 0.01, { color: SHINY.base });
  ball(g, 0, 1.06, -0.08, 0.44, SHINY.dark, 0.95, 16, 9);
  ball(g, 0, 1.68, -0.02, 0.38, SHINY.base, 0.95, 16, 9);
  g.cyl(0, 1.94, -0.04, 0.2, 0.03, 0.26, 12, SHINY.base);
  for (const s of [-1, 1]) {
    // 手臂垂在兩邊、短短的腿、朝外的腳底（磨得亮亮的）
    ball(g, s * 0.42, 1.12, 0.06, 0.15, SHINY.base, 1.9, 10, 6);
    ball(g, s * 0.24, 0.86, 0.3, 0.17, SHINY.dark, 0.9, 10, 6);
    g.box(s * 0.24, 0.92, 0.5, 0.24, 0.36, 0.1, { color: SHINY.hi });
    for (let k = 0; k < 4; k += 1) g.box(s * 0.24 - 0.085 + k * 0.057, 1.12, 0.5, 0.045, 0.06, 0.09, { color: '#fff0b8' });
    ball(g, s * 0.38, 1.66, 0, 0.09, SHINY.dark, 1.3, 8, 5);
    // 往上翹的瞇瞇眼、眉毛
    for (let k = 0; k < 3; k += 1) { g.box(s * (0.09 + k * 0.045), 1.73 + k * 0.014, 0.352 - k * 0.022, 0.05, 0.024, 0.02, { color: '#3a2a20' }); g.box(s * (0.09 + k * 0.045), 1.82 + k * 0.022, 0.33 - k * 0.022, 0.05, 0.02, 0.02, { color: GOLD.deep }); }
  }
  ball(g, 0, 1.66, 0.36, 0.055, SHINY.hi, 1, 8, 5);
  for (let k = -3; k <= 3; k += 1) g.box(k * 0.045, 1.545 + k * k * 0.006, 0.342 - Math.abs(k) * 0.01, 0.05, 0.022, 0.02, { color: '#3a2a20' });
  t.light(0, 2.1, 0.9, '#ffe0a0', 0.7);
  t.pool('warm', 0, 0.8, 1.9, 0.5);
}

// ═══════════════ 通天閣：拱形的腳、格子鐵架的塔身、展望台、塔頂會換顏色的燈。朝 +z ═══════════════
export interface TowerParts { iron: Geo; deck: Geo; lights: Geo; cap: Geo }
export function tsutenkaku(t: Doton, p: TowerParts): void {
  const g = p.iron;
  const K = TOWER.h / 31;
  const y = (v: number) => v * K;
  // 腳往上收：每一層的半寬
  const half = (v: number) => (v < 10.6 ? 5.6 - (v / 10.6) ** 0.72 * 3.7 : 1.9 - ((v - 10.6) / 13) * 0.42) * K;
  const beam = (a: V3, b: V3, r: number, color: string) => { limb(g, new Vector3(...a).applyMatrix4(t.flat.m), new Vector3(...b).applyMatrix4(t.flat.m), r, r, color); };
  const [HI, BASE, DARK] = ['#d4d9e2', '#b5bbc4', '#8a909a'];
  const rows = [0, 2.4, 4.8, 7, 9, 10.6, 12.4, 14.2, 16, 17.8, 19.6, 21.4, 23.2];
  for (let i = 0; i + 1 < rows.length; i += 1) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    const [ha, hb] = [half(a), half(b)];
    for (let k = 0; k < 4; k += 1) {
      const turn = (h: number, u: number): [number, number] => { const q = (k * Math.PI) / 2; const [x, z] = [u * h, h]; return [x * Math.cos(q) + z * Math.sin(q), -x * Math.sin(q) + z * Math.cos(q)]; };
      const at = (h: number, u: number, v: number): V3 => { const [x, z] = turn(h, u); return [x, y(v), z]; };
      beam(at(ha, 1, a), at(hb, 1, b), 0.2 * K, HI);
      beam(at(hb, -1, b), at(hb, 1, b), 0.11 * K, BASE);
      if (i > 3) { beam(at(ha, -1, a), at(hb, 1, b), 0.075 * K, DARK); beam(at(ha, 1, a), at(hb, -1, b), 0.075 * K, DARK); }
      else {
        // 腳：內側的柱子、斜撐；中間空著是拱門
        const inner = (v: number) => Math.min(0.94, 0.56 - (v / 9) ** 1.6 * 0.56);
        for (const s of [-1, 1]) { beam(at(ha, s * Math.max(0, inner(a)), a), at(hb, s * Math.max(0, inner(b)), b), 0.13 * K, BASE); beam(at(ha, s, a), at(hb, s * Math.max(0, inner(b)), b), 0.07 * K, DARK); beam(at(ha, s * Math.max(0, inner(a)), a), at(hb, s, b), 0.07 * K, DARK); }
      }
    }
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) t.stone.box(x * half(0), 0.5, z * half(0), 1.7, 1, 1.7, { color: '#cfc8ba' });
  // 展望台：白色、一圈深色的窗，上面紅色的「通天閣」
  const d = p.deck;
  const box = (v: number, h: number, w: number, color: string) => d.box(0, y(v + h / 2), 0, w * K, h * K, w * K, { color });
  box(23.1, 0.3, 4.6, '#d0d4da');
  box(23.4, 2, 5.4, '#f4f2ec');
  box(23.95, 0.85, 5.5, '#2a3a4a');
  box(25.4, 0.2, 5.8, '#d0d4da');
  box(25.6, 2.7, 4, '#e2e5ea');
  box(26.1, 1.6, 4.12, '#c8102e');
  box(28.3, 0.24, 4.5, '#f4f2ec');
  g.cyl(0, y(28.5), 0, 0.8 * K, 0.42 * K, 1.1 * K, 10, BASE);
  g.cyl(0, y(29.6), 0, 0.16 * K, 0.07 * K, 4.2 * K, 7, HI);
  for (let k = 0; k < 4; k += 1) t.keep(() => {
    t.sub(0, 0, 0, (k * Math.PI) / 2);
    t.names.put('tower', 0, y(26.2), 2.08 * K, 1.4 * K);
    p.lights.m.copy(t.flat.m);
    // 展望台的窗：一格一格亮著
    for (let q = 0; q < 8; q += 1) p.lights.box((-2.3 + q * 0.657) * K, y(24.37), 2.76 * K, 0.5 * K, 0.6 * K, 0.03, { color: q % 3 ? '#ffe2a0' : '#ffd070' });
    for (const v of [23.45, 25.3, 28.35]) for (let q = 0; q <= 12; q += 1) bulb(t.run.geo, (-2.6 + q * 0.433) * (v > 28 ? 0.82 : 1) * K, y(v), (v > 28 ? 2.3 : 2.78) * K, '#ffd870', q / 6, 0.1 * K);
    // 塔身的霓虹線
    for (const s of [-1, 1]) neonTube(t.run.geo, [[s * half(10.6) * 0.98, y(10.6)], [s * half(23) * 0.98, y(23)]], half(10.6) + 0.12, hex('pink'), 0.2 * K, 0, 9);
    for (let q = 0; q < 6; q += 1) { const v = 11.6 + q * 1.9; neonTube(t.run.geo, [[-half(v) * 0.7, y(v)], [0, y(v + 1)], [half(v) * 0.7, y(v)]], half(v) + 0.1, hex((['cyan', 'yellow', 'green'] as const)[q % 3]!), 0.15 * K, q * 0.16, 9); }
    // 拱門的燈
    neonTube(t.run.geo, Array.from({ length: 13 }, (_, q): [number, number] => { const a = (q / 12) * Math.PI; return [Math.cos(a) * 3.1 * K, y(0.4 + Math.sin(a) * 7.6)]; }), half(3.6) + 0.35, hex('yellow'), 0.16 * K, 0, 6);
  });
  // 塔頂的燈：另外一塊，顏色由外面換
  p.cap.m.copy(t.flat.m);
  p.cap.cyl(0, y(29.2), 0, 0.95 * K, 0.95 * K, 0.42 * K, 14, '#ffffff', 1, '#ffffff');
  p.cap.cyl(0, y(30.1), 0, 0.62 * K, 0.62 * K, 0.36 * K, 14, '#ffffff', 1, '#ffffff');
  ball(p.cap, 0, y(33.7), 0, 0.34 * K, '#ffffff', 1, 10, 6);
  t.halo.quad([[-9 * K, y(14), 3 * K], [9 * K, y(14), 3 * K], [9 * K, y(38), 3 * K], [-9 * K, y(38), 3 * K]], UV1, ['#ffb0c8'], [0.5]);
  t.pool('yellow', 0, 0, 9, 0.5);
}

// ═══════════════ 觀光船：白色船身、藍色的邊（照 2D），沒有頂棚才看得到兩岸。船頭朝 +z，水線 y = 0 ═══════════════
export const BOAT_SEAT: V3 = [0, 0.6, -0.9];
export const SKIPPER: V3 = [-0.62, 0.24, 2];
export function tourBoat(g: Geo, glow: Geo): void {
  g.at(0, 0, 0);
  glow.at(0, 0, 0);
  hull(g, { len: 8.4, beam: 2.4, depth: 0.62, color: '#f4f6f8', trim: '#1f6fa8', floor: '#c89a68', bow: 0.5, stern: 0.16, deck: 0.22 });
  // 一排排的長椅
  for (const [z, w] of [[-0.9, 1.7], [0.35, 1.8], [-2.15, 1.6]] as const) {
    g.box(0, 0.4, z, w, 0.32, 0.5, { color: '#e8eef6' });
    g.box(0, 0.58, z, w, 0.07, 0.54, { color: '#c8202a', top: '#e8483a' });
    if (z > 0) continue;
    g.box(0, 0.78, z - 0.3, w, 0.4, 0.07, { color: '#c8202a' });
  }
  // 方向盤、小擋風板、船頭船尾的燈、船邊一條光
  g.box(-0.62, 0.62, 2.55, 0.46, 0.8, 0.24, { color: '#e8eef6' });
  g.cyl(-0.62, 1.02, 2.44, 0.17, 0.17, 0.035, 12, STEEL.deep, 1, STEEL.dark);
  g.cyl(0, 0.9, 3.7, 0.028, 0.028, 0.7, 6, STEEL.deep);
  glow.box(0, 1.66, 3.7, 0.17, 0.2, 0.17, { color: '#fff0c8' });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k += 1) { const z = -2.8 + k * 0.62; glow.box(s * 1.24, 0.42, z, 0.03, 0.09, 0.46, { color: k % 2 ? '#7ad8ff' : '#9fd8ff' }); }
    for (const z of [-3, 1.6]) g.cyl(s * 1.02, 0.6, z, 0.025, 0.025, 0.5, 5, STEEL.hi);
    g.box(s * 1.02, 1.1, -0.7, 0.035, 0.035, 4.6, { color: STEEL.hi });
    paperLantern(glow, g, s * 1.02, 0.7, -3.12, 0.13, 0.32, RED_LANTERN);
  }
}
// 上船的地方：木牌上畫一艘船（2D 沒有寫字的牌子，就不寫字）
export function boatPost(t: Doton): void {
  const g = t.flat;
  t.wood.box(0, 0.95, 0, 0.1, 1.9, 0.1, { color: WOOD.dark });
  t.wood.box(0, 1.62, 0.07, 1.16, 0.74, 0.06, { color: '#1f6fa8' });
  for (const s of [-1, 1]) t.wood.box(0, 1.62 + s * 0.37, 0.09, 1.22, 0.05, 0.08, { color: '#f4f6f8' });
  g.box(0, 1.5, 0.11, 0.7, 0.13, 0.02, { color: '#ffffff' });
  g.box(-0.04, 1.65, 0.11, 0.44, 0.12, 0.02, { color: '#9fd8ff' });
  g.box(0.41, 1.55, 0.11, 0.12, 0.06, 0.02, { color: '#ffffff' });
  for (let k = 0; k < 5; k += 1) g.box(-0.4 + k * 0.2, 1.37 + (k % 2) * 0.03, 0.11, 0.13, 0.03, 0.02, { color: '#9fd8ff' });
  t.light(0, 1.9, 0.6, '#9fd8ff', 0.5);
}
// 樓梯巷兩邊的牆：海報、壁燈
export function laneWall(t: Doton, side: -1 | 1): void {
  t.at(LANE.x + side * LANE.half, 0, -8.6, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  const g = t.flat;
  for (const [x, c, d] of [[-1.3, '#e8402e', '#ffd23f'], [-0.35, '#1f6fa8', '#fff6e4'], [0.6, '#f6c945', '#c8102e']] as const) { g.box(x, 1.75, 0.03, 0.78, 1.06, 0.03, { color: '#f4efe2' }); g.box(x, 1.88, 0.05, 0.66, 0.62, 0.02, { color: c }); ball(g, x, 1.88, 0.02, 0.19, d, 1, 10, 6); for (let k = 0; k < 3; k += 1) g.box(x, 1.46 - k * 0.07, 0.05, 0.56 - k * 0.1, 0.03, 0.02, { color: '#5a4a44' }); }
  for (const x of [-1.8, 1.4]) { g.box(x, 2.72, 0.14, 0.07, 0.07, 0.28, { color: STEEL.deep }); t.neon.cyl(x, 2.42, 0.28, 0.1, 0.13, 0.26, 8, '#ffe2b0'); g.cyl(x, 2.68, 0.28, 0.17, 0.04, 0.1, 8, STEEL.deep); t.light(x, 2.4, 0.6, '#ffcf90', 0.8); }
}
