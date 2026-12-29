// 蒸汽飛空港自己的東西：玻璃拱頂的候船大廳、鐘塔和一樓的齒輪咖啡館、三家小店、鍋爐、平台和底下的鐵架、大飛空艇晨星號、接駁小艇、遠方的煙囪城。
// 造型、顏色、招牌的字照 2D 的 airshipArt.ts；齒輪、管線、煤氣燈在共用的 brass.ts。
import { Matrix4, Vector3, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { BRASS, COPPER, IRON, VERDI, boiler, fireDoor, gasLamp, gauge, lampHead, pipe, truss, valve, type GearTrain, type Tone } from '../brass';
import { Form, FormBag, archShape, starShape, type V3 } from '../books';
import type { Lamp } from '../build';
import { noise, smooth } from '../path';
import type { SteamSpot } from '../snow';
import { cutout, paint, pick, tile } from '../textures';
import { BOILER, CABIN, CAFE, DOCK, GANG, HALL, HELM, MAST, SHIP, SLABS, TOWER, beamAt } from './airshipPath';

type Rand = () => number;
type P2 = readonly [number, number];
export const WOOD: Tone = { hi: '#e8bd86', light: '#cd9860', base: '#a97446', dark: '#7a4e33', deep: '#4f3226' };
export const CREAM: Tone = { hi: '#fffaea', light: '#fbeecb', base: '#eed9aa', dark: '#cbab7c', deep: '#94744f' };
export const TEAL: Tone = { hi: '#8fd6d0', light: '#4fa6a8', base: '#2f7f88', dark: '#225f6c', deep: '#184553' };
export const RED: Tone = { hi: '#f7a58a', light: '#dd6b57', base: '#b9443f', dark: '#873037', deep: '#5a2330' };
const FONT = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

// ═══ 貼圖 ═══
export const brickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a89c94', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < 64; x += 16) {
    const k = pick(['#f4ece6', '#e6dad2', '#fffaf4', '#d8c8c0', '#ece0d8'], r());
    px(c, k, x, y, 15, 7); px(c, '#ffffff', x, y, 15, 1); px(c, '#c4b4ac', x, y + 6, 15, 1);
    if (r() < 0.3) px(c, '#cbbab0', x + 3 + Math.floor(r() * 6), y + 2, 4, 2);
  }
}, 929));
export const plankTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f0e6da', 0, 0, 64, 64);
  for (let x = 0; x < 64; x += 16) {
    px(c, pick(['#e4d6c4', '#f6eee2', '#eadccb'], r()), x, 0, 16, 64);
    for (let i = 0; i < 26; i += 1) px(c, pick(['#d6c5b0', '#fbf5ec', '#cdbaa4'], r()), x + 1 + Math.floor(r() * 14), Math.floor(r() * 64) - 6, 1, 6 + Math.floor(r() * 20));
    px(c, '#8f7862', x, 0, 1, 64); px(c, '#fffaf2', x + 1, 0, 1, 64);
    const y = Math.floor(r() * 60); px(c, '#8f7862', x, y, 16, 1); for (const q of [y - 3, y + 3]) for (const d of [4, 11]) px(c, '#8a7460', x + d, (q + 64) % 64, 1, 1);
  }
}, 313));
// 廣場的石板：一塊 1.1 × 0.5 公尺，暖暖的沙岩色
export const pavingTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#97795f', 0, 0, 128, 128);
  for (let j = 0; j < 8; j += 1) for (let x = j % 2 ? -16 : 0; x < 128; x += 32) {
    const k = r();
    const y = j * 16;
    const col = k < 0.15 ? '#dcc6a4' : k < 0.5 ? '#cdb490' : k < 0.86 ? '#c2a884' : '#b2967a';
    px(c, col, x, y, 31, 15); if (x < 0) px(c, col, 128 + x, y, 16, 15);
    px(c, 'rgba(255,248,224,0.4)', x, y, 31, 1); px(c, 'rgba(110,84,66,0.22)', x, y + 14, 31, 1);
    for (let i = 0; i < 12; i += 1) px(c, r() < 0.5 ? 'rgba(255,246,226,0.3)' : 'rgba(120,92,72,0.22)', x + 1 + Math.floor(r() * 27), y + 1 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 4411));
// 大廳的菱格磚
export const diamondTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) {
    const d = Math.abs(((x + 32) % 64) - 32) + Math.abs(((y + 32) % 64) - 32);
    const line = Math.abs(d - 32) < 1.2;
    const k = r();
    px(c, line ? '#b99a6a' : d < 32 ? (k < 0.1 ? '#7db4ac' : d < 14 ? '#5d9a95' : '#6fa9a2') : k < 0.1 ? '#fff0cf' : '#f0dfba', x, y);
  }
}, 12));
// 走道地毯：暗紅、兩條黃銅線、中間一顆顆菱形；橫的一張、直的重複
export const carpetTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, RED.base, 0, 0, 64, 64);
  for (let i = 0; i < 260; i += 1) px(c, r() < 0.5 ? '#c4504a' : '#a83c3a', Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
  for (const x of [0, 60]) px(c, RED.dark, x, 0, 4, 64);
  for (const x of [6, 55]) { px(c, BRASS.light, x, 0, 3, 64); px(c, BRASS.dark, x + 2, 0, 1, 64); }
  for (let y = -13; y <= 13; y += 1) { const w = 13 - Math.abs(y); px(c, w < 3 ? BRASS.light : BRASS.base, 32 - w, 32 + y, w * 2, 1); if (w > 5) px(c, RED.dark, 32 - w + 4, 32 + y, w * 2 - 8, 1); }
  for (const y of [0, 62]) px(c, BRASS.base, 27, y, 10, 2);
}, 61));
// 廣場的主走道：橘紅磚、兩邊黃銅線
export const laneTexture = (): Texture => tile(paint(96, 64, (c, r) => {
  px(c, '#a5674e', 0, 0, 96, 64);
  for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < 96; x += 16) { const k = r(); px(c, k < 0.2 ? '#d29673' : k < 0.75 ? '#c48764' : '#b8795b', x, y, 15, 7); px(c, 'rgba(255,236,210,0.28)', x, y, 15, 1); }
  for (const x of [0, 90]) { px(c, BRASS.dark, x, 0, 6, 64); px(c, BRASS.light, x + 1, 0, 3, 64); for (let y = 3; y < 64; y += 16) px(c, BRASS.deep, x + 2, y, 2, 2); }
}, 324));
// 廣場中間的黃銅羅盤（沒有寫東西南北）
export const compassTexture = (): Texture => tile(paint(256, 256, (c) => {
  const dot = (q: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, q, 0, 7); c.fill(); };
  c.fillStyle = BRASS.base;
  for (let i = 0; i < 28; i += 1) { c.save(); c.translate(128, 128); c.rotate((i / 28) * Math.PI * 2); c.fillRect(-7, -126, 14, 22); c.restore(); }
  dot(114, BRASS.dark); dot(111, BRASS.light); dot(106, BRASS.dark); dot(103, '#2d5f6d'); dot(80, BRASS.base); dot(77, '#3a7683'); dot(74, '#356e7b');
  for (let i = 0; i < 32; i += 1) { c.save(); c.translate(128, 128); c.rotate((i / 32) * Math.PI * 2); c.fillStyle = BRASS.light; c.fillRect(i % 4 ? -1 : -2, -99, i % 4 ? 2 : 4, i % 4 ? 11 : 15); c.restore(); }
  for (const i of [1, 3, 5, 7, 0, 2, 4, 6]) {
    const [l, b] = [i % 2 ? 48 : 92, 17];
    c.save(); c.translate(128, 128); c.rotate((i / 8) * Math.PI * 2);
    for (const s of [-1, 1]) { c.fillStyle = i % 2 ? (s < 0 ? COPPER.light : COPPER.dark) : s < 0 ? BRASS.hi : BRASS.dark; c.beginPath(); c.moveTo(0, 0); c.lineTo(s * b * 0.7, -b); c.lineTo(0, -l); c.fill(); }
    c.restore();
  }
  dot(17, BRASS.deep); dot(13, RED.light); dot(8, RED.hi);
  const img = c.getImageData(0, 0, 256, 256);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 120 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 5));
// 氣囊：橫的是船頭到船尾、直的是繞一圈（上下兩邊是頂、中間是底）
export function bagTexture(p: Tone, band: Tone, seed: number, W = 768): Texture {
  return tile(paint(W, 256, (c, r) => {
    for (let y = 0; y < 256; y += 1) {
      // 0 在頂、1 在底
      const k = 1 - Math.abs(y - 128) / 128;
      const inBand = Math.abs(k - 0.53) < 0.075;
      const edge = !inBand && Math.abs(k - 0.53) < 0.088;
      px(c, edge ? BRASS.light : inBand ? (k > 0.57 ? band.dark : band.base) : k < 0.2 ? p.hi : k < 0.42 ? p.light : k < 0.72 ? p.base : p.dark, 0, y, W, 1);
      if (!inBand && !edge) for (let i = 0; i < 9; i += 1) px(c, r() < 0.5 ? 'rgba(255,252,240,0.25)' : 'rgba(120,80,60,0.08)', Math.floor(r() * W), y, 6 + Math.floor(r() * 30), 1);
    }
    for (let x = 0; x < W; x += 48) { px(c, 'rgba(90,56,50,0.42)', x, 0, 2, 256); px(c, 'rgba(255,255,248,0.4)', x + 2, 0, 1, 256); for (let y = 3; y < 256; y += 8) px(c, 'rgba(90,56,50,0.35)', x + 5, y, 1, 3); }
    for (let i = 0; i < 16; i += 1) px(c, 'rgba(90,56,50,0.2)', 0, i * 16, W, 1);
    // 補丁
    for (let i = 0; i < 7; i += 1) { const [x, y] = [30 + r() * (W - 90), 20 + r() * 200]; px(c, r() < 0.5 ? p.dark : band.light, x, y, 22, 14); px(c, 'rgba(255,255,255,0.35)', x, y, 22, 1); for (let q = 0; q < 22; q += 4) { px(c, BRASS.deep, x + q, y - 1, 2, 1); px(c, BRASS.deep, x + q, y + 14, 2, 1); } }
  }, seed));
}
// 船身的木殼：上面是船緣；一條藍綠色的漆、黃銅線
export const hullTexture = (): Texture => tile(paint(1024, 160, (c, r) => {
  const rows = [WOOD.hi, WOOD.light, WOOD.light, '#c08a55', WOOD.base, '#a06c42', '#94613c', '#875638', WOOD.dark, '#6c4530'];
  rows.forEach((k, i) => {
    px(c, k, 0, i * 16, 1024, 16);
    for (let q = 0; q < 90; q += 1) px(c, r() < 0.5 ? 'rgba(255,232,196,0.16)' : 'rgba(70,40,30,0.16)', Math.floor(r() * 1024), i * 16 + Math.floor(r() * 15), 10 + Math.floor(r() * 50), 1);
    px(c, 'rgba(50,28,24,0.6)', 0, i * 16 + 15, 1024, 1);
    for (let x = (i % 2) * 48; x < 1024; x += 96) { px(c, 'rgba(50,28,24,0.5)', x, i * 16, 1, 16); for (const d of [-4, 4]) px(c, BRASS.dark, x + d, i * 16 + 7, 2, 2); }
  });
  px(c, TEAL.dark, 0, 34, 1024, 44); px(c, TEAL.base, 0, 36, 1024, 32); px(c, TEAL.light, 0, 36, 1024, 2);
  for (let q = 0; q < 120; q += 1) px(c, 'rgba(255,255,255,0.09)', Math.floor(r() * 1024), 40 + Math.floor(r() * 26), 20 + Math.floor(r() * 40), 1);
  for (const y of [30, 78]) { px(c, BRASS.light, 0, y, 1024, 4); px(c, BRASS.dark, 0, y + 3, 1024, 1); }
}, 88));
const LABELS = { hall: '候船大廳', cafe: '齒輪咖啡館', bun: '蒸汽包子', cookie: '齒輪餅乾', tea: '鍋爐奶茶', gate: '登船口 →', ship: '晨星號', home: '回台北' } as const;
export type Label = keyof typeof LABELS;
const KEYS = Object.keys(LABELS) as Label[];
export const labelTexture = (): Texture => cutout(paint(512, 256, (c) => {
  KEYS.forEach((k, i) => {
    const [x, y] = [(i % 2) * 256, Math.floor(i / 2) * 64];
    const shop = k === 'bun' || k === 'cookie' || k === 'tea';
    px(c, BRASS.deep, x, y, 256, 64); px(c, BRASS.light, x + 3, y + 3, 250, 58); px(c, BRASS.base, x + 3, y + 34, 250, 27); px(c, shop ? CREAM.light : TEAL.deep, x + 9, y + 9, 238, 46);
    for (const [a, b] of [[4, 4], [247, 4], [4, 55], [247, 55]] as const) px(c, BRASS.deep, x + a, y + b, 4, 4);
    c.fillStyle = shop ? WOOD.deep : '#ffe9ae';
    c.font = `900 ${LABELS[k].length > 4 ? 37 : 41}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(LABELS[k], x + 128, y + 33, 222);
  });
}, 1));
// 翻牌告示板：跟 2D 同一組航班，幾秒翻一行
const BOARD: readonly P2_[] = [['06:10', '雲上燈塔'], ['09:45', '暖風群島'], ['13:20', '北極星站'], ['18:05', '月背港'], ['??:??', '台北']];
type P2_ = readonly [string, string];
export const BOARD_SIZE = [320, 200] as const;
// 現在該畫成什麼樣子（字串一樣就不用重畫）
export function boardKey(t: number): string {
  return [0, 1, 2].map((k) => { const f = t / 5 + k * 0.12; const u = f % 1; return `${(Math.floor(f) + k) % BOARD.length}${u < 0.03 ? 'a' : u < 0.06 ? 'b' : ''}`; }).join();
}
export function drawBoard(c: CanvasRenderingContext2D, key: string): void {
  px(c, '#1c2633', 0, 0, 320, 200);
  c.textBaseline = 'middle';
  c.font = `900 26px ${FONT}`;
  c.textAlign = 'center';
  c.fillStyle = '#ffd98a';
  c.fillText('出航時刻', 160, 24);
  px(c, BRASS.dark, 14, 43, 292, 2);
  key.split(',').forEach((s, k) => {
    const row = BOARD[Number.parseInt(s, 10)]!;
    const y = 52 + k * 49;
    px(c, '#2b394a', 12, y, 296, 42); px(c, '#374860', 12, y, 296, 20);
    if (!s.endsWith('a') && !s.endsWith('b')) {
      c.font = `800 30px ${FONT}`;
      c.textAlign = 'left'; c.fillStyle = '#ffd98a'; c.fillText(row[0], 24, y + 22);
      c.textAlign = 'right'; c.fillStyle = '#f4efe0'; c.fillText(row[1], 298, y + 22, 168);
    } else px(c, s.endsWith('a') ? '#46597a' : '#1a2430', 12, y + (s.endsWith('a') ? 10 : 20), 296, 14);
    px(c, '#151d28', 12, y + 20, 296, 2);
    for (const x of [12, 304]) px(c, BRASS.base, x, y + 16, 4, 10);
  });
}

// ═══ 一整組網格：一種材質一塊 ═══
export class Bag extends FormBag {
  metal = new Form(1);
  plate = new Form(0.5);
  wood = new Form(1.2);
  plank = new Form(0.9);
  brick = new Form(0.62);
  stone = new Form(0.22);
  paint = new Form(1);
  lamp = new Form();
  // 晚上亮的窗戶、鐘面、火
  glow = new Form();
  dial = new Form();
  fire = new Form();
  // 屋裡看出去的窗
  pane = new Form();
  sign = new Form();
  private readonly all = [this.metal, this.plate, this.wood, this.plank, this.brick, this.stone, this.paint, this.lamp, this.glow, this.dial, this.fire, this.pane, this.sign];
  protected forms() { return this.all; }
  get triangles(): number { return this.all.reduce((n, f) => n + f.triangles, 0); }
  // 招牌：正中間在 (x, y, z)、寬 w，朝 +z
  label(key: Label, x: number, y: number, z: number, w: number): void {
    const i = KEYS.indexOf(key);
    const [u, v] = [(i % 2) / 2, 1 - Math.floor(i / 2) / 4];
    const h = w / 4;
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u, v - 0.25], [u + 0.5, v - 0.25], [u + 0.5, v], [u, v]], '#ffffff');
    this.metal.box(x, y, z - 0.05, w * 0.99, h * 0.96, 0.08, { color: BRASS.dark });
  }
}
// 拱窗：底邊中間在 (x, y, z)，朝 +z
function window_(B: Bag, into: Form, x: number, y: number, z: number, w: number, h: number, frame: Tone, glass = '#ffffff'): void {
  B.metal.slab(archShape(w + 0.26, h + 0.2, y - 0.08, x), z + 0.05, 0.1, frame.base, { side: frame.dark });
  into.slab(archShape(w, h, y, x), z + 0.07, 0, glass);
  B.metal.box(x, y + h / 2, z + 0.09, 0.06, h, 0.05, { color: frame.light });
  for (let q = 0.25; q < 0.95; q += 0.25) B.metal.box(x, y + (h - w * 0.3) * q, z + 0.09, w, 0.05, 0.05, { color: frame.light });
  B.metal.box(x, y - 0.1, z + 0.12, w + 0.4, 0.1, 0.22, { color: frame.light });
}
// 欄杆：一根根鐵柱、黃銅的扶手和小圓球
export function fence(B: Bag, a: V3, b: V3, h = 0.86, gap = 1.7, post: Tone = IRON): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (len < 0.2) return;
  const n = Math.max(1, Math.round(len / gap));
  const at = (k: number, y: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + y, a[2] + (b[2] - a[2]) * k];
  for (let i = 0; i <= n; i += 1) { B.metal.rod(at(i / n, 0), at(i / n, h), 0.036, post.base, 5); B.metal.ball(at(i / n, h + 0.05), 0.062, BRASS.light, 6); }
  B.metal.rod(at(0, h - 0.06), at(1, h - 0.06), 0.034, BRASS.base, 5);
  B.metal.rod(at(0, h * 0.5), at(1, h * 0.5), 0.018, post.light, 4);
}

// ═══ 平台 ═══
// 外框（東南角開始，往北、往西繞一圈）
const RIM: readonly P2[] = [[11.5, 12], [11.5, -24], [9, -24], [9, -47.3], [16.5, -47.3], [16.5, -61], [-22, -61], [-22, -65.5], [-30, -65.5], [-30, -52], [-22, -52], [-22, -24], [-11.5, -24], [-11.5, 12]];
export const BELLS: readonly (readonly [x: number, z: number, r: number])[] = [[6.6, 5, 2.3], [-5.5, -3, 2.6], [5.4, -17, 2.1], [4.6, -36, 2.5], [-15.5, -31, 3], [-14, -53, 2.7], [8.5, -57.5, 1.9], [-26, -59, 1.9]];
export function platform(B: Bag): void {
  for (const [x0, x1, z0, z1] of SLABS) {
    const [nx, nz] = [Math.round((x1 - x0) / 1.6), Math.round((z0 - z1) / 1.6)];
    B.at(0, 0, 0);
    B.stone.surf(nx, nz, (u, v) => [x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * v], {
      color: '#fff6ea', uv: (u, v) => [(x0 + (x1 - x0) * u) * 0.22, (z0 + (z1 - z0) * v) * 0.22],
      shade: (u, v) => { const [x, z] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v]; return 0.94 + noise(x * 0.21 + 3, z * 0.21) * 0.1 + noise(x * 0.7, z * 0.7 + 8) * 0.05; },
    });
    B.plate.quad([[x0, -1.5, z1], [x1, -1.5, z1], [x1, -1.5, z0], [x0, -1.5, z0]], [[0, 0], [(x1 - x0) / 2, 0], [(x1 - x0) / 2, (z0 - z1) / 2], [0, (z0 - z1) / 2]], '#8d7468', 1, [0, -1, 0]);
    // 裡面一道一道的橫樑
    for (let z = z0 - 5; z > z1 + 2; z -= 7) truss(B.metal, [x0 + 0.4, -1.5, z], [x1 - 0.4, -1.5, z], 2.6, Math.round((x1 - x0) / 4), { ...IRON, base: '#7a6a68', light: '#8a7a74', dark: '#5e5258' }, 0.09);
  }
  RIM.forEach((a, i) => {
    const b = RIM[(i + 1) % RIM.length]!;
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const L = Math.hypot(dx, dz);
    // 外側朝 +z
    B.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-dz, dx));
    const [l, r] = [-L / 2, L / 2];
    B.metal.box(0, -0.13, 0.05, L + 0.24, 0.3, 0.24, { color: BRASS.base, top: BRASS.light, ao: 0.7 });
    B.plate.box(0, 0.012, -0.42, L, 0.05, 0.76, { color: '#7d8494' });
    B.plate.box(0, -0.9, 0, L, 1.24, 0.14, { color: '#a98a78', ao: 0.75 });
    for (let x = l + 1.6; x < r - 1; x += 3.2) B.metal.box(x, -0.9, 0.1, 0.22, 1.3, 0.14, { color: COPPER.base, ao: 0.7 });
    truss(B.metal, [l + 0.2, -1.55, -0.12], [r - 0.2, -1.55, -0.12], 3, Math.max(1, Math.round(L / 3.1)), { ...IRON, base: '#8a7c7c', light: '#9c8c86', dark: '#6c6068' }, 0.1);
    if (L > 8) pipe(B.metal, [[l + 0.4, -4.75, 0.16], [r - 0.4, -4.75, 0.16]], 0.2, COPPER, { every: 4.2 });
  });
  B.at(0, 0, 0);
}
// 平台底下：升力爐的大銅鐘罩（往下吹熱氣）、中間的大鍋爐、管線
export function under(B: Bag, puffs: SteamSpot[]): void {
  for (const [x, z, r] of BELLS) {
    B.at(x, 0, z);
    B.metal.cyl(0, -4.6, 0, r * 0.5, r * 0.5, 3.1, 16, IRON.base);
    B.metal.lathe(0, 0, [[r, -4.6 - r * 1.15], [r * 0.72, -4.6 - r * 0.85], [r * 0.56, -4.6 - r * 0.4], [r * 0.48, -4.6]], 24, COPPER.base);
    B.metal.lathe(0, 0, [[r, -4.6 - r * 1.15], [r * 0.7, -4.6 - r * 0.85], [r * 0.5, -4.6 - r * 0.4]], 24, COPPER.dark, { inside: true });
    for (const [q, y, w] of [[1, 1.15, 0.13], [0.585, 0.4, 0.1], [0.5, 0, 0.12]] as const) B.metal.ring(0, -4.6 - r * y, 0, r * q, w, BRASS.light, 24, 5);
    B.fire.disc(0, -4.6 - r * 0.86, 0, r * 0.74, 20, '#ff9a48', { down: true });
    B.fire.disc(0, -4.6 - r * 0.88, 0, r * 0.45, 16, '#ffe08a', { down: true });
    for (let k = 0; k < 2; k += 1) puffs.push({ x: x + (k - 0.5) * r * 0.7, y: -4.8 - r * 1.2, z, size: r * 0.8, rise: -5, spread: r * 0.6 });
  }
  // 整座港口的動力：掛在平台中間的大爐
  B.at(-3, 0, -40);
  B.plate.cyl(0, -8.4, 0, 4.2, 4.6, 7, 28, '#b0785c', 0.7);
  B.metal.lathe(0, 0, [[0.05, -12.4], [0.8, -12], [1.6, -10.8], [3.2, -9.4], [4.2, -8.4]], 28, COPPER.base);
  for (const y of [-8.4, -5.4, -2.2]) B.metal.ring(0, y, 0, 4.4, 0.24, BRASS.light, 32, 6);
  B.metal.ball([0, -12.6, 0], 0.5, BRASS.light, 10);
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2; B.in(Math.sin(a) * 4.36, -7, Math.cos(a) * 4.36, a, () => { B.fire.slab(archShape(0.9, 1.3), 0.08, 0, i % 2 ? '#ff9a48' : '#ffb765'); B.metal.slab(archShape(1.24, 1.56, -0.14), 0.05, 0.1, BRASS.base); }); }
  B.at(0, 0, 0);
  pipe(B.metal, [[7.4, -2.2, 9], [10.8, -2.6, 9], [10.8, -2.6, -20], [6, -5, -24], [1.4, -5, -36.4]], 0.34, COPPER, { every: 5 });
  pipe(B.metal, [[8.2, -3.4, -52], [8.2, -3.4, -30], [2.2, -6, -36.6]], 0.26, VERDI, { every: 5 });
  pipe(B.metal, [[-20.5, -3, -58], [-20.5, -3, -40], [-7, -6.4, -40]], 0.34, COPPER, { every: 5 });
}
// 掛在平台邊緣外面咬著轉的大齒輪：小艇會從旁邊飛過去（這時候 +z 那面的「右邊」是 -z）
const E = Math.PI / 2;
export const UNDER_GEARS: readonly GearTrain[] = [
  { x: 12.1, y: -4.4, z: 3.5, ry: E, m: 0.27, speed: 0.22, list: [{ n: 24, tone: BRASS, thick: 0.5 }, { n: 14, tone: COPPER, from: 0, dir: 0.35, thick: 0.44 }, { n: 20, tone: IRON, from: 1, dir: -0.55, thick: 0.44 }, { n: 12, tone: BRASS, from: 2, dir: 0.5, thick: 0.4 }, { n: 16, tone: COPPER, from: 3, dir: -0.3, thick: 0.4 }] },
  { x: 9.6, y: -3.6, z: -30, ry: E, m: 0.24, speed: -0.26, list: [{ n: 20, tone: COPPER, thick: 0.4 }, { n: 14, tone: BRASS, from: 0, dir: -0.6, thick: 0.4 }, { n: 24, tone: BRASS, from: 1, dir: 0.4, thick: 0.44 }, { n: 12, tone: IRON, from: 2, dir: -0.2, thick: 0.4 }] },
  { x: -5, y: -4, z: 12.6, m: 0.27, speed: 0.24, list: [{ n: 24, tone: BRASS, thick: 0.46 }, { n: 16, tone: COPPER, from: 0, dir: 0.3, thick: 0.4 }, { n: 20, tone: IRON, from: 1, dir: -0.4, thick: 0.4 }] },
  { x: 0, y: -4, z: -61.6, ry: Math.PI, m: 0.25, speed: 0.22, list: [{ n: 24, tone: BRASS, thick: 0.44 }, { n: 14, tone: COPPER, from: 0, dir: 0.3, thick: 0.4 }, { n: 20, tone: BRASS, from: 0, dir: 2.9, thick: 0.4 }] },
];

// ═══ 候船大廳 ═══
export interface HallBag { frame: Bag; glass: Form; fan: Form }
const HW = HALL.half;
const ribZ = (i: number) => HALL.z0 + ((HALL.z1 - HALL.z0) * i) / HALL.bays;
export function hall(B: Bag, glass: Form, fan: Form, lampsAt: Lamp[], r: Rand): void {
  const [z0, z1, wall] = [HALL.z0, HALL.z1, HALL.wall];
  const L = z0 - z1;
  const zm = (z0 + z1) / 2;
  B.at(0, 0, 0);
  // 牆：裡面奶油色和護牆板、外面磚牆
  for (const s of [-1, 1]) {
    B.at(0, 0, 0);
    B.brick.box(s * (HW + 0.25), wall / 2, zm, 0.3, wall, L + 0.6, { color: '#c67c64', ao: 0.75 });
    B.at(s * HW, 0, zm, s > 0 ? -E : E);
    // 這時候 +z 朝屋裡
    B.paint.box(0, wall / 2, -0.05, L + 0.5, wall, 0.2, { color: '#f0deb4', ao: 0.86 });
    B.wood.box(0, 0.72, 0.09, L, 1.44, 0.1, { color: WOOD.base, ao: 0.62 });
    B.wood.box(0, 1.48, 0.12, L, 0.12, 0.2, { color: WOOD.light, top: WOOD.hi });
    B.wood.box(0, 0.1, 0.13, L, 0.2, 0.1, { color: WOOD.deep });
    B.metal.box(0, wall - 0.12, 0.1, L + 0.4, 0.3, 0.3, { color: VERDI.base, top: VERDI.light });
    for (let i = 0; i < HALL.bays; i += 1) {
      const x = -L / 2 + (i + 0.5) * (L / HALL.bays);
      window_(B, B.pane, x, 1.8, 0.04, 1.5, 1.95, VERDI);
      for (const d of [-0.72, 0, 0.72]) B.wood.box(x + d, 0.78, 0.15, 0.56, 0.98, 0.05, { color: WOOD.light, ao: 0.8 });
    }
    // 外牆的窗：晚上亮
    B.at(s * (HW + 0.42), 0, zm, s > 0 ? E : -E);
    for (let i = 0; i < HALL.bays; i += 1) { const x = -L / 2 + (i + 0.5) * (L / HALL.bays); window_(B, B.glow, x, 1.7, -0.03, 1.5, 2, BRASS, '#ffe3a8'); }
    B.metal.box(0, wall, 0, L + 0.8, 0.36, 0.5, { color: VERDI.base, top: VERDI.light, ao: 0.8 });
  }
  B.at(0, 0, 0);
  // 拱頂的骨架：退役飛空艇的肋骨
  const arc = (a: number, R: number = HW): V3 => [Math.cos(a) * R, wall + Math.sin(a) * R, 0];
  for (let i = 0; i <= HALL.bays; i += 1) {
    const z = ribZ(i);
    const main = i === 0 || i === HALL.bays;
    B.metal.tube((k) => { const p = arc(k * Math.PI, HW + 0.04); return [p[0], p[1], z]; }, main ? 0.2 : 0.11, main ? VERDI.base : VERDI.light, 20, main ? 6 : 4);
    if (!main) B.metal.tube((k) => { const p = arc(0.2 + k * (Math.PI - 0.4), HW - 0.62); return [p[0], p[1], z]; }, 0.05, VERDI.base, 16, 4);
    if (!main) for (let k = 1; k < 12; k += 1) { const a = 0.2 + (k / 12) * (Math.PI - 0.4); const [p, q] = [arc(a - (k % 2 ? 0.05 : -0.05), HW - 0.62), arc(a + (k % 2 ? 0.05 : -0.05))]; B.metal.rod([p[0], p[1], z], [q[0], q[1], z], 0.03, VERDI.base, 4); }
    for (const s of [-1, 1]) {
      B.metal.cyl(s * (HW - 0.18), 0, z, 0.2, 0.17, wall, 10, VERDI.base, 0.7);
      for (const [y, h] of [[0, 0.34], [1.5, 0.12], [wall - 0.5, 0.2]] as const) B.metal.cyl(s * (HW - 0.18), y, z, 0.27, 0.25, h, 10, BRASS.base, 0.8, BRASS.light);
    }
  }
  for (let k = 1; k < 10; k += 1) { const p = arc((k / 10) * Math.PI, HW + 0.05); B.metal.rod([p[0], p[1], z0], [p[0], p[1], z1], k === 5 ? 0.12 : 0.055, k === 5 ? BRASS.base : VERDI.base, 5); if (k % 2) for (let i = 1; i < HALL.bays; i += 1) B.metal.ball([p[0] * 0.985, p[1] - 0.05, ribZ(i)], 0.11, BRASS.light, 6); }
  glass.surf(20, HALL.bays, (u, v) => { const p = arc(u * Math.PI, HW + 0.08); return [p[0], p[1], z0 - L * v]; }, { color: '#ffffff', uv: (u, v) => [u * 9, v * HALL.bays] });
  // 正面和後面的扇形窗
  for (const [z, ry] of [[z1, Math.PI], [z0, 0]] as const) {
    B.at(0, 0, z, ry);
    fan.at(0, 0, z, ry);
    fan.slab(Array.from({ length: 25 }, (_, i): P2 => { const p = arc((i / 24) * Math.PI); return [p[0], p[1]]; }), 0, 0, '#ffffff');
    for (let i = 1; i < 12; i += 1) { const a = (i / 12) * Math.PI; const p = arc(a); B.metal.rod([Math.cos(a) * 1.2, wall + Math.sin(a) * 1.2, 0], [p[0], p[1], 0], 0.05, VERDI.light, 4); B.metal.ball([p[0], p[1], 0.14], 0.14, BRASS.light, 7); }
    for (const q of [2.9, 5.5]) B.metal.tube((k) => { const p = arc(k * Math.PI, q); return [p[0], p[1], 0]; }, 0.06, VERDI.base, 18, 4);
    B.metal.slab(Array.from({ length: 17 }, (_, i): P2 => { const p = arc((i / 16) * Math.PI, 1.3); return [p[0], p[1]]; }), 0.1, 0.2, BRASS.base, { back: true });
    for (let i = 1; i < 8; i += 1) { const a = (i / 8) * Math.PI; B.metal.rod([0, wall, 0.13], [Math.cos(a) * 1.25, wall + Math.sin(a) * 1.25, 0.13], 0.035, BRASS.dark, 4); }
    // 橫梁、鉚釘
    B.metal.box(0, wall + 0.08, 0, HW * 2 + 0.9, 0.62, 0.5, { color: VERDI.base, top: VERDI.light });
    for (let x = -HW; x <= HW; x += 0.5) for (const s of [-1, 1]) B.metal.ball([x, wall + 0.08, s * 0.26], 0.05, VERDI.hi, 5);
  }
  // 正面：兩邊的柱子，中間整片打開；招牌裡外都有
  B.at(0, 0, z1, Math.PI);
  B.label('hall', 0, wall + 0.1, 0.36, 4.4);
  B.at(0, 0, z1);
  B.label('hall', 0, wall + 0.1, 0.36, 3.6);
  for (const s of [-1, 1]) {
    B.brick.box(s * (HW - 0.55), wall / 2, 0, 1.3, wall, 0.5, { color: '#c67c64', ao: 0.7 });
    B.metal.cyl(s * (HW - 1.35), 0, 0, 0.26, 0.22, wall, 12, VERDI.base, 0.7);
    for (const [y, h] of [[0, 0.4], [1.6, 0.14], [wall - 0.6, 0.26]] as const) B.metal.cyl(s * (HW - 1.35), y, 0, 0.36, 0.33, h, 12, BRASS.base, 0.8, BRASS.light);
  }
  // 後牆：大木門（回去的路）
  B.at(0, 0, z0, Math.PI);
  B.brick.box(0, wall / 2, -0.25, HW * 2 + 0.6, wall, 0.3, { color: '#c67c64' });
  B.paint.box(0, wall / 2, 0, HW * 2, wall, 0.2, { color: '#f0deb4', ao: 0.86 });
  B.wood.box(0, 0.72, 0.13, HW * 2, 1.44, 0.1, { color: WOOD.base, ao: 0.62 });
  for (const s of [-1, 1]) {
    B.wood.slab(archShape(1.5, 3.2, 0, s * 0.78), 0.24, 0.1, WOOD.light, { side: WOOD.dark });
    B.metal.ring(0, -9, 0, 0.01, 0.01, BRASS.base, 3, 3);
    B.pane.slab(archShape(0.8, 1, 1.7, s * 0.78), 0.26, 0, '#ffffff');
    B.metal.ball([s * 0.2, 1.3, 0.3], 0.07, BRASS.light, 7);
    window_(B, B.pane, s * 4.4, 1.8, 0.14, 1.6, 1.95, VERDI);
  }
  // 地板、地毯
  B.at(0, 0, 0);
  // 屋頂上的風向小飛空艇、後面兩支磚煙囪
  B.metal.cyl(0, wall + HW, z1 + 0.2, 0.09, 0.06, 1.5, 6, BRASS.base);
  B.paint.ball([0, wall + HW + 1.9, z1 + 0.2], [0.42, 0.42, 1.05], RED.base, 12);
  B.wood.box(0, wall + HW + 1.36, z1 + 0.2, 0.26, 0.16, 0.6, { color: WOOD.dark });
  for (const x of [-5.6, 5.2]) {
    const top = x < 0 ? 14.6 : 16;
    B.brick.box(x, top / 2, z0 + 1.6, 1.5, top, 1.5, { color: '#b5695a', ao: 0.8 });
    B.metal.box(x, top, z0 + 1.6, 1.9, 0.5, 1.9, { color: IRON.base, top: IRON.dark });
    B.metal.box(x, top - 2, z0 + 1.6, 1.62, 0.24, 1.62, { color: BRASS.base });
  }
  // 吊燈：一圈齒輪，四盞煤氣燈
  for (const [k, i] of [2, 5, 8].entries()) {
    const z = ribZ(i);
    for (const s of [-1, 1]) {
      B.at(s * 4.3, 0, z);
      B.metal.rod([0, 5.35, 0], [0, 10.2, 0], 0.025, BRASS.dark, 4);
      B.metal.ring(0, 5.2, 0, 0.72, 0.05, BRASS.base, 20, 5);
      for (let q = 0; q < 14; q += 1) { const a = (q / 14) * Math.PI * 2; B.metal.box(Math.sin(a) * 0.8, 5.2, Math.cos(a) * 0.8, 0.1, 0.1, 0.1, { color: BRASS.base }); }
      for (let q = 0; q < 4; q += 1) { const a = (q / 4) * Math.PI * 2 + 0.4; B.metal.rod([0, 5.35, 0], [Math.sin(a) * 0.72, 5.2, Math.cos(a) * 0.72], 0.03, BRASS.dark, 4); B.lamp.ball([Math.sin(a) * 0.72, 5.02, Math.cos(a) * 0.72], [0.12, 0.16, 0.12], '#ffffff', 8); }
      lampsAt.push({ x: s * 3.6, y: 4.5, z, r: 1.15 + k * 0.05 });
    }
  }
  // 告示板的框：站在右前方，微微朝中間
  B.at(BOARD_AT.x, 0, BOARD_AT.z, BOARD_AT.ry);
  const [bw, bh] = [3.4, 2.12];
  B.metal.box(0, 1.35 + bh / 2, -0.08, bw + 0.3, bh + 0.3, 0.16, { color: BRASS.base, top: BRASS.light });
  B.metal.box(0, 1.35 + bh / 2, 0, bw + 0.06, bh + 0.06, 0.06, { color: BRASS.deep });
  B.in(0, 1.35 + bh / 2, -0.17, Math.PI, () => { B.plate.box(0, 0, 0, bw - 0.1, bh - 0.1, 0.05, { color: IRON.light }); cog(B.metal, 0.78, 14, BRASS.light, 0, 0.12); cog(B.metal, 0.36, 9, COPPER.light, 0.2, 0.2); });
  for (const s of [-1, 1]) { B.metal.cyl(s * 1.5, 0, -0.08, 0.09, 0.07, 1.4, 8, IRON.base); B.metal.cyl(s * 1.5, 0, -0.08, 0.24, 0.16, 0.12, 8, BRASS.base, 0.8, BRASS.light); B.metal.ball([s * 1.86, 3.66, -0.08], 0.12, BRASS.light, 8); }
  // 老式暖爐：左牆
  B.at(-6.7, 0, -4.4, E);
  B.metal.cyl(0, 0.24, 0, 0.62, 0.55, 1.2, 14, IRON.base, 0.7);
  B.metal.cyl(0, 1.42, 0, 0.68, 0.6, 0.12, 14, BRASS.base, 0.9, IRON.dark);
  B.metal.cyl(0, 0.16, 0, 0.7, 0.66, 0.12, 14, BRASS.base, 0.8, BRASS.light);
  for (const s of [-0.4, 0.4]) for (const q of [-0.4, 0.4]) B.metal.box(s, 0.08, q, 0.12, 0.18, 0.12, { color: IRON.dark });
  fireDoor(B.metal, B.fire, 0.82, 0.62, 0.26);
  pipe(B.metal, [[0, 1.5, -0.1], [0, 3.6, -0.1], [0, 3.6, -1.1]], 0.13, IRON, { every: 1.4 });
  lampsAt.push({ x: -5.7, y: 0.9, z: -4.4, r: 0.8 });
  // 行李架、皮箱
  const cases: readonly (readonly [number, number, number, number, Tone])[] = [[-6.9, 0, -17.6, 1.1, COPPER], [-6.9, 0.62, -17.5, 0.9, TEAL], [-6.8, 0, -18.9, 0.8, WOOD], [6.8, 0, -11.2, 1.1, RED], [6.9, 0.64, -11.1, 0.8, WOOD], [6.7, 0, -12.5, 0.9, TEAL], [6.8, 0, 1.6, 1, WOOD], [6.9, 0, 2.8, 0.8, COPPER], [-6.8, 0, 3, 1.1, RED]];
  for (const [x, y, z, w, t] of cases) suitcase(B, x, y, z, w, t, (r() - 0.5) * 0.4 + E);
  for (const [x, z] of [[-6.9, -20.6], [6.9, -20.6], [-6.9, -10.8], [6.9, -3.6], [-6.9, 6.8], [6.9, 6.8]] as const) { B.at(x, 0, z); topiary(B, r); }
  B.at(0, 0, 0);
}
export const BOARD_AT = { x: 5.85, z: -16.4, ry: -0.3 } as const;
function suitcase(B: Bag, x: number, y: number, z: number, w: number, t: Tone, ry: number): void {
  B.at(x, y, z, ry);
  B.paint.box(0, w * 0.3, 0, w, w * 0.6, 0.34, { color: t.base, top: t.light, ao: 0.75 });
  for (const s of [-0.3, 0.3]) B.paint.box(s * w, w * 0.3, 0, 0.08, w * 0.62, 0.36, { color: CREAM.dark });
  for (const s of [-1, 1]) for (const q of [0.05, 0.55]) B.metal.box(s * w * 0.48, w * q, 0, 0.07, 0.07, 0.37, { color: BRASS.light });
  B.metal.box(0, w * 0.6 + 0.05, 0, 0.22, 0.04, 0.05, { color: BRASS.light });
}
// 銅盆裡的修剪樹
export function topiary(B: Bag, r: Rand): void {
  B.metal.lathe(0, 0, [[0.26, 0], [0.34, 0.4], [0.4, 0.42], [0.4, 0.5], [0.33, 0.5]], 12, COPPER.base);
  B.paint.disc(0, 0.46, 0, 0.34, 10, '#5a4030');
  B.wood.cyl(0, 0.44, 0, 0.05, 0.05, 0.8, 5, WOOD.dark);
  for (const [y, q] of [[0.98, 0.42], [1.5, 0.3]] as const) {
    B.paint.ball([0, y, 0], [q, q * 0.9, q], '#3f7f62', 10);
    for (let i = 0; i < 16; i += 1) { const [a, b] = [r() * 6.28, r() * 2 - 0.7]; const c = Math.sqrt(Math.max(0, 1 - Math.min(1, b) ** 2)); B.paint.ball([Math.sin(a) * c * q, y + Math.min(1, b) * q * 0.9, Math.cos(a) * c * q], q * 0.22, pick(['#4c9070', '#6fb283', '#86c18a', '#3a7a5e'], r()), 5); }
  }
}
// 長椅：站在 m 的原點，坐的人面朝 +z。寬 2.3 公尺、椅面 0.46
export function pew(B: Bag, p: Tone): void {
  B.wood.box(0, 0.4, 0, 2.3, 0.08, 0.6, { color: WOOD.base, along: true });
  B.paint.box(0, 0.47, 0.02, 2.2, 0.1, 0.56, { color: p.base, top: p.light, ao: 0.85 });
  for (const x of [-0.55, 0, 0.55]) B.metal.ball([x, 0.525, 0.05], 0.025, BRASS.light, 5);
  B.in(0, 0.5, -0.3, 0, () => {
    B.wood.box(0, 0.36, 0, 2.3, 0.62, 0.07, { color: WOOD.base, along: true });
    B.wood.box(0, 0.7, 0, 2.4, 0.1, 0.12, { color: WOOD.light, top: WOOD.hi, along: true });
    for (let x = -0.9; x < 1; x += 0.36) B.wood.box(x, 0.36, 0.04, 0.24, 0.46, 0.03, { color: WOOD.light });
  }, -0.14);
  for (const s of [-1, 1]) {
    for (const z of [-0.26, 0.24]) B.metal.rod([s * 1.12, 0, z * 1.2], [s * 1.12, 0.66, z], 0.045, BRASS.base, 6);
    B.metal.rod([s * 1.12, 0.67, -0.34], [s * 1.12, 0.67, 0.32], 0.05, BRASS.light, 6);
    B.metal.ball([s * 1.12, 0.67, 0.34], 0.075, BRASS.light, 7);
  }
}

// ═══ 鐘塔和一樓的齒輪咖啡館 ═══
export function tower(B: Bag, glass: Form, lampsAt: Lamp[], spots: SteamSpot[]): void {
  const { x0, x1, z0, z1, h } = CAFE;
  const [cx, cz, W, D] = [(x0 + x1) / 2, (z0 + z1) / 2, z0 - z1, x1 - x0];
  B.at(0, 0, 0);
  // 地板、天花板
  B.plank.box(cx, 0.02, cz, D, 0.06, W, { color: '#c8925e', top: '#d29c68', along: true });
  B.plank.box(cx, h + 0.1, cz, D + 0.7, 0.2, W + 0.7, { color: WOOD.dark });
  for (let z = z1 + 1.2; z < z0; z += 2) B.wood.box(cx, h - 0.12, z, D, 0.26, 0.22, { color: WOOD.base });
  // 後牆、南牆：磚；北牆：矮牆加大玻璃，看得到飛空艇
  B.brick.box(x0, h / 2, cz, 0.4, h, W, { color: '#b3705e', ao: 0.7 });
  B.brick.box(cx, h / 2, z0, D, h, 0.4, { color: '#b3705e', ao: 0.7 });
  B.brick.box(cx, 0.4, z1, D, 0.8, 0.4, { color: '#b3705e', ao: 0.7 });
  B.brick.box(cx, h - 0.3, z1, D, 0.6, 0.4, { color: '#b3705e' });
  B.metal.box(cx, 0.84, z1, D, 0.1, 0.5, { color: BRASS.base, top: BRASS.light });
  for (let i = 0; i <= 4; i += 1) B.metal.box(x0 + (D * i) / 4, h / 2, z1, 0.14, h, 0.16, { color: VERDI.base });
  B.metal.box(cx, 2.9, z1, D, 0.09, 0.12, { color: VERDI.base });
  glass.quad([[x0, 0.8, z1], [x1, 0.8, z1], [x1, h - 0.6, z1], [x0, h - 0.6, z1]], [[0, 0], [5, 0], [5, 2], [0, 2]], '#ffffff');
  // 南牆外面兩扇亮窗
  B.at(cx, 0, z0 + 0.2);
  for (const x of [-2.2, 1.6]) window_(B, B.glow, x, 1.2, 0, 1.4, 2.2, BRASS, '#ffd98a');
  // 正面：鐵柱、紅銅橫梁、招牌
  B.at(x1, 0, cz, E);
  for (const s of [-1, 1]) {
    B.plate.box(s * (W / 2 - 0.1), h / 2, 0, 0.5, h, 0.5, { color: IRON.light, ao: 0.7 });
    for (const [y, q] of [[0.2, 0.4], [2.4, 0.16], [h - 0.5, 0.2]] as const) B.metal.box(s * (W / 2 - 0.1), y, 0, 0.62, q, 0.62, { color: BRASS.base, top: BRASS.light });
  }
  B.metal.box(0, h, 0.1, W + 1, 0.62, 0.56, { color: COPPER.base, top: COPPER.light });
  for (let x = -W / 2; x <= W / 2; x += 0.55) B.metal.ball([x, h - 0.16, 0.38], 0.05, COPPER.hi, 5);
  B.label('cafe', 0, h + 0.12, 0.44, 4.6);
  // 前緣一小截雨棚
  for (let i = 0; i < 16; i += 1) { const [a, b] = [-W / 2 + (i / 16) * W, -W / 2 + ((i + 1) / 16) * W]; const c = i % 2 ? CREAM.light : TEAL.base; B.paint.quad([[a, h - 0.85, 1.25], [b, h - 0.85, 1.25], [b, h - 0.3, 0.36], [a, h - 0.3, 0.36]], null, c); B.paint.quad([[b, h - 0.85, 1.25], [a, h - 0.85, 1.25], [a, h - 0.3, 0.34], [b, h - 0.3, 0.34]], null, c, 0.66); B.paint.box((a + b) / 2, h - 0.95, 1.25, b - a, 0.2, 0.02, { color: c }); }
  // 屋頂：往塔身斜上去的銅綠屋面
  B.at(0, 0, 0);
  const [T0, T1] = [TOWER.half, 7];
  const eave = { x0: x0 - 0.45, x1: x1 + 0.45, z0: z0 + 0.45, z1: z1 - 0.45 };
  const [a, b, c, d]: V3[] = [[eave.x0, h + 0.2, eave.z0], [eave.x1, h + 0.2, eave.z0], [eave.x1, h + 0.2, eave.z1], [eave.x0, h + 0.2, eave.z1]];
  const [e, f, g, k]: V3[] = [[TOWER.x - T0, T1, TOWER.z + T0], [TOWER.x + T0, T1, TOWER.z + T0], [TOWER.x + T0, T1, TOWER.z - T0], [TOWER.x - T0, T1, TOWER.z - T0]];
  for (const [p, q, r, s, t] of [[a, b, f, e, VERDI.light], [b, c, g, f, VERDI.base], [c, d, k, g, VERDI.base], [d, a, e, k, VERDI.dark]] as const) {
    B.metal.quad([p!, q!, r!, s!], null, t);
    for (let i = 1; i < 12; i += 1) { const u = i / 12; const [m, n] = [mixV(p!, q!, u), mixV(s!, r!, u)]; B.metal.rod(m, n, 0.05, VERDI.dark, 4); }
  }
  // 塔身
  const S = TOWER.half;
  B.at(TOWER.x, 0, TOWER.z);
  B.brick.box(0, (TOWER.top + h) / 2, 0, S * 2, TOWER.top - h, S * 2, { color: '#c67c64', ao: 0.86 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.plate.box(sx * S, (TOWER.top + h) / 2, sz * S, 0.8, TOWER.top - h, 0.8, { color: IRON.light });
  for (const [y, w, q, t] of [[TOWER.top, 0.9, 0.6, BRASS], [TOWER.top - 0.5, 0.6, 0.3, BRASS], [12.7, 0.5, 0.36, IRON], [9, 0.5, 0.36, IRON]] as const) B.metal.box(0, y, 0, S * 2 + w, q, S * 2 + w, { color: t.base, top: t.light });
  for (let i = 0; i < 4; i += 1) {
    B.at(TOWER.x, 0, TOWER.z, i * E);
    for (let x = -S; x <= S + 0.1; x += 0.6) B.metal.box(x, TOWER.top - 0.72, S + 0.24, 0.28, 0.3, 0.2, { color: BRASS.dark });
    for (const x of [-2, 0, 2]) window_(B, B.glow, x, 9.7, S, 1.05, 2, BRASS, '#ffd070');
    clockFace(B, TOWER.clock, S);
  }
  // 圓頂：銅綠、八條肋、四個小圓窗、尖塔
  B.at(TOWER.x, TOWER.top + 0.3, TOWER.z);
  const dome: P2[] = Array.from({ length: 11 }, (_, i) => { const q = i / 10; return [3.95 * Math.cos(q * 1.32) ** 0.8, 4.3 * Math.sin(q * 1.32)]; });
  B.metal.lathe(0, 0, dome, 32, VERDI.base);
  for (let i = 0; i < 8; i += 1) { const w = (i / 8) * Math.PI * 2 + 0.39; B.metal.tube((q) => { const [r, y] = dome[Math.min(10, Math.round(q * 10))]!; return [Math.sin(w) * r * 1.01, y + 0.02, Math.cos(w) * r * 1.01]; }, 0.08, VERDI.light, 10, 4); }
  for (let i = 0; i < 4; i += 1) B.in(0, 1.5, 0, i * E, () => { B.in(0, 0, 3.4, 0, () => { B.metal.cyl(0, -0.3, 0, 0.62, 0.62, 0.62, 14, BRASS.base, 1, BRASS.light); B.glow.disc(0, 0.34, 0, 0.44, 14, '#ffe7a6'); }, E - 0.5); });
  const cap = dome[10]!;
  B.metal.cyl(0, cap[1] - 0.1, 0, 1.15, 1.05, 0.4, 16, BRASS.base, 0.9, BRASS.light);
  B.glow.cyl(0, cap[1] + 0.3, 0, 0.72, 0.72, 0.9, 10, '#ffe3a0');
  for (let i = 0; i < 8; i += 1) { const w = (i / 8) * Math.PI * 2; B.metal.rod([Math.sin(w) * 0.8, cap[1] + 0.3, Math.cos(w) * 0.8], [Math.sin(w) * 0.8, cap[1] + 1.2, Math.cos(w) * 0.8], 0.05, BRASS.base, 4); }
  B.metal.lathe(0, 0, [[1.1, cap[1] + 1.2], [0.6, cap[1] + 1.7], [0.16, cap[1] + 2.9], [0.05, cap[1] + 4.6]], 16, VERDI.base);
  for (const [y, q] of [[3, 0.24], [3.8, 0.16], [4.65, 0.2]] as const) B.metal.ball([0, cap[1] + y, 0], q, BRASS.light, 9);

  // 咖啡館裡面：吧台、銅咖啡機、層架
  B.at(x0 + 0.2, 0, cz, E);
  B.wood.box(0, 1.5, 0.2, 4.8, 3, 0.34, { color: WOOD.dark, ao: 0.7 });
  for (const y of [1.15, 1.85, 2.55]) {
    B.wood.box(0, y, 0.42, 4.7, 0.08, 0.34, { color: WOOD.light });
    for (let i = 0; i < 15; i += 1) { const t = [CREAM, TEAL, COPPER, BRASS, RED][(i * 3 + Math.round(y * 4)) % 5]!; const q = 0.16 + ((i * 7) % 4) * 0.05; if ((i + Math.round(y * 3)) % 6) B.paint.cyl(-2.15 + i * 0.307, y + 0.04, 0.44, 0.08, 0.09, q, 7, t.base, 0.85, t.light); }
  }
  B.wood.box(0, 0.5, 1.95, 5, 1, 0.7, { color: WOOD.base, ao: 0.7 });
  for (let i = 0; i < 6; i += 1) B.wood.box(-2.08 + i * 0.83, 0.5, 2.32, 0.7, 0.74, 0.05, { color: WOOD.light, ao: 0.8 });
  B.metal.box(0, 1.05, 1.98, 5.2, 0.1, 0.9, { color: BRASS.base, top: BRASS.light });
  B.metal.cyl(-1.4, 1.1, 1.9, 0.36, 0.36, 0.8, 16, COPPER.base, 0.9);
  B.metal.lathe(-1.4, 1.9, [[0.36, 1.9], [0.3, 2.06], [0.08, 2.14], [0.05, 2.3]], 16, COPPER.light);
  for (const y of [1.2, 1.84]) B.metal.cyl(-1.4, y, 1.9, 0.385, 0.385, 0.06, 16, BRASS.light, 1, BRASS.light);
  gauge(B.metal, B.paint, -1.4, 1.55, 2.24, 0.14);
  B.metal.rod([-1.4, 1.3, 2.2], [-1.4, 1.24, 2.42], 0.035, BRASS.light, 5);
  for (const x of [-0.6, -0.35, 1.5, 1.75, 2]) B.paint.cyl(x, 1.1, 2.12, 0.07, 0.085, 0.13, 8, CREAM.hi, 0.9, '#7a4a30');
  { const p = B.world(-1.4, 2.4, 1.9); spots.push({ x: p.x, y: p.y, z: p.z, size: 0.34, rise: 1 }); }
  for (const s of [-1, 1]) pipe(B.metal, [[s * 5.7, 0.1, 0.3], [s * 5.7, 3.9, 0.3], [s * 2.6, 3.9, 0.3]], 0.1, COPPER, { every: 1.5 });
  // 吊燈
  for (const [x, z] of [[-9.6, -34.2], [-9.6, -39.6], [-13.4, -37]] as const) {
    B.at(x, 0, z);
    B.metal.rod([0, 3.15, 0], [0, h, 0], 0.02, IRON.dark, 4);
    B.metal.lathe(0, 0, [[0.34, 2.9], [0.12, 3.12], [0.05, 3.2]], 14, COPPER.base);
    B.metal.lathe(0, 0, [[0.34, 2.9], [0.12, 3.1]], 14, BRASS.hi, { inside: true });
    B.lamp.ball([0, 2.9, 0], 0.11, '#ffffff', 8);
    lampsAt.push({ x, y: 2.7, z, r: 0.95 });
  }
  B.at(0, 0, 0);
}
const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const CLOCK_R = 2.55;
function clockFace(B: Bag, y: number, z: number): void {
  B.in(0, y, z, 0, () => {
    for (const [r, q, t, up] of [[CLOCK_R + 0.32, 0.2, BRASS.dark, BRASS.base], [CLOCK_R + 0.16, 0.3, BRASS.base, BRASS.light], [CLOCK_R - 0.02, 0.32, BRASS.dark, BRASS.dark]] as const) B.metal.cyl(0, 0, 0, r, r, q, 40, t, 1, up);
    B.dial.disc(0, 0.33, 0, CLOCK_R - 0.12, 36, '#fff3d0');
  }, E);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const [q0, q1, w] = i % 3 ? [2.02, 2.26, 0.05] : [1.84, 2.3, 0.09];
    B.metal.rod([Math.sin(a) * q0, y + Math.cos(a) * q0, z + 0.35], [Math.sin(a) * q1, y + Math.cos(a) * q1, z + 0.35], w, IRON.deep, 4);
    B.metal.ball([Math.sin(a + 0.26) * (CLOCK_R + 0.24), y + Math.cos(a + 0.26) * (CLOCK_R + 0.24), z + 0.24], 0.07, BRASS.hi, 6);
  }
}
// 時針、分針、秒針：軸心在原點、指著上面、朝 +z
export function clockHand(k: 0 | 1 | 2): Form {
  const f = new Form();
  const [len, w, z, c] = ([[1.3, 0.13, 0.4, IRON.deep], [1.95, 0.085, 0.45, IRON.deep], [2.08, 0.03, 0.5, RED.base]] as const)[k];
  f.slab([[-w, -len * 0.2], [w, -len * 0.2], [w * 1.2, len * 0.7], [0, len], [-w * 1.2, len * 0.7]], z, 0.03, c);
  if (k === 2) f.lathe(0, 0, [[0.001, 0]], 3, c);
  f.m = new Matrix4().makeRotationX(E);
  f.cyl(0, z - 0.06, 0, 0.2, 0.2, 0.1 + k * 0.02, 12, BRASS.base, 1, BRASS.hi);
  return f;
}
// 塔上咬著轉的齒輪：東面、南面的兩側，咖啡館牆上，鐘面裡
export const TOWER_GEARS: readonly GearTrain[] = [
  ...([[TOWER.x + TOWER.half + 0.3, 0, E], [TOWER.x, TOWER.half + 0.3, 0]] as const).flatMap(([x, dz, ry]): GearTrain[] => {
    const at = (u: number): Pick<GearTrain, 'x' | 'z'> => ({ x: x + Math.cos(ry) * u, z: TOWER.z + dz - Math.sin(ry) * u });
    return [
      { ...at(-4.5), y: 9.6, ry, m: 0.2, speed: 0.35, list: [{ n: 18, tone: BRASS, thick: 0.34 }, { n: 11, tone: COPPER, from: 0, dir: -2.3, thick: 0.3 }, { n: 12, tone: COPPER, from: 0, dir: 1.2, thick: 0.3 }] },
      { ...at(4.6), y: 9, ry, m: 0.2, speed: -0.38, list: [{ n: 16, tone: COPPER, thick: 0.34 }, { n: 11, tone: BRASS, from: 0, dir: -0.9, thick: 0.3 }, { n: 10, tone: BRASS, from: 0, dir: 1.7, thick: 0.3 }] },
    ];
  }),
  ...[0, 1, 2, 3].map((i): GearTrain => ({ x: TOWER.x + Math.sin(i * E) * (TOWER.half + 0.36), z: TOWER.z + Math.cos(i * E) * (TOWER.half + 0.36), y: TOWER.clock - 0.85, ry: i * E, m: 0.075, speed: 0.4, list: [{ n: 14, tone: BRASS, thick: 0.05 }, { n: 11, tone: COPPER, from: 0, dir: 0.3, thick: 0.05 }] })),
  { x: CAFE.x0 + 0.34, y: 2.35, z: -33.1, ry: E, m: 0.125, speed: 0.4, list: [{ n: 18, tone: BRASS }, { n: 11, tone: COPPER, from: 0, dir: 0.9 }, { n: 12, tone: IRON, from: 0, dir: 2.5 }] },
  { x: CAFE.x0 + 0.34, y: 2.3, z: -41, ry: E, m: 0.125, speed: -0.4, list: [{ n: 18, tone: COPPER }, { n: 11, tone: BRASS, from: 0, dir: 2.2 }, { n: 10, tone: BRASS, from: 0, dir: 0.5 }] },
];
// 齒輪當桌面的咖啡桌（桌面的齒輪另外放）、椅子（坐的人面朝 +z）
export function cafeTable(B: Bag, k: number, lampsAt: Lamp[], spots: SteamSpot[]): void {
  B.metal.cyl(0, 0.04, 0, 0.34, 0.1, 0.12, 12, IRON.base, 0.7);
  B.metal.cyl(0, 0.1, 0, 0.06, 0.06, 0.62, 8, IRON.light);
  B.metal.cyl(0, 0.78, 0, 0.46, 0.46, 0.02, 20, BRASS.light, 1, '#f6e7bd');
  B.metal.cyl(-0.12, 0.8, 0, 0.1, 0.03, 0.05, 8, BRASS.dark);
  B.metal.cyl(-0.12, 0.84, 0, 0.018, 0.018, 0.2, 5, BRASS.base);
  B.lamp.ball([-0.12, 1.12, 0], [0.085, 0.11, 0.085], '#ffffff', 8);
  const z = k ? 0.26 : -0.26;
  B.paint.cyl(0.18, 0.8, z, 0.1, 0.12, 0.015, 10, CREAM.hi);
  B.paint.cyl(0.18, 0.81, z, 0.05, 0.065, 0.1, 9, CREAM.hi, 0.9, '#7a4a30');
  B.paint.box(0.05, 0.815, -z, 0.26, 0.03, 0.34, { color: k ? TEAL.base : RED.base, top: '#fff6e0' });
  const p = B.world(0.18, 0.95, z);
  spots.push({ x: p.x, y: p.y, z: p.z, size: 0.16, rise: 0.5, spread: 0.05 });
  const l = B.world(-0.12, 1.2, 0);
  lampsAt.push({ x: l.x, y: l.y, z: l.z, r: 0.55 });
}
export function cafeChair(B: Bag, p: Tone): void {
  B.metal.cyl(0, 0.36, 0, 0.27, 0.28, 0.06, 14, BRASS.base);
  B.paint.cyl(0, 0.41, 0, 0.27, 0.25, 0.08, 14, p.base, 0.9, p.light);
  for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI * 2 + 0.78; B.metal.rod([Math.sin(a) * 0.3, 0.04, Math.cos(a) * 0.3], [Math.sin(a) * 0.2, 0.37, Math.cos(a) * 0.2], 0.022, IRON.light, 5); }
  for (const s of [-1, 1]) B.metal.rod([s * 0.2, 0.38, -0.2], [s * 0.2, 0.98, -0.3], 0.024, IRON.light, 5);
  B.in(0, 0.82, -0.29, 0, () => { B.paint.box(0, 0, 0, 0.44, 0.3, 0.07, { color: p.base, top: p.light }); }, -0.12);
}

// ═══ 廣場上的東西 ═══
export type StallKey = 'bun' | 'cookie' | 'tea';
const STALL: Record<StallKey, Tone> = { bun: RED, cookie: BRASS, tea: TEAL };
const COOKIE = '#dba25a';
// 小店：站在 m 的原點，正面朝 +z，寬 3.4。回傳店員站的地方
export function stall(B: Bag, key: StallKey, lampsAt: Lamp[], spots: SteamSpot[]): Vector3 {
  const p = STALL[key];
  B.wood.box(0, 1.2, -0.85, 3, 2.4, 0.1, { color: WOOD.base, ao: 0.7 });
  for (const s of [-1, 1]) B.wood.box(s * 1.5, 0.6, -0.3, 0.08, 1.2, 1.1, { color: WOOD.base, ao: 0.7 });
  for (const y of [1.35, 1.85]) {
    B.wood.box(0, y, -0.68, 2.8, 0.06, 0.28, { color: WOOD.light });
    for (let i = 0; i < 10; i += 1) { const t = [CREAM.light, COPPER.light, TEAL.light, BRASS.light][(i + (y > 1.5 ? 1 : 0)) % 4]!; B.paint.cyl(-1.25 + i * 0.278, y + 0.03, -0.66, 0.08, 0.085, 0.17 + (i % 3) * 0.05, 7, t, 0.85, WOOD.dark); }
  }
  // 檯子
  B.wood.box(0, 0.45, 0.42, 3.1, 0.9, 0.7, { color: WOOD.base, ao: 0.65 });
  for (let i = 0; i < 6; i += 1) B.wood.box(-1.29 + i * 0.516, 0.45, 0.79, 0.44, 0.76, 0.05, { color: i % 2 ? WOOD.light : '#b57e4d', ao: 0.8 });
  B.metal.box(0, 0.95, 0.44, 3.3, 0.09, 0.9, { color: BRASS.base, top: BRASS.light });
  B.label(key, 0, 0.5, 0.86, 1.7);
  for (const s of [-1, 1]) for (const z of [-0.8, 0.78]) { B.metal.cyl(s * 1.6, 0, z, 0.06, 0.05, z < 0 ? 2.75 : 2.42, 7, BRASS.base, 0.8); B.metal.cyl(s * 1.6, 0, z, 0.12, 0.1, 0.12, 7, BRASS.light); }
  // 條紋雨棚
  const N = 10;
  for (let i = 0; i < N; i += 1) {
    const [a, b, a0, b0] = [-1.9 + (i / N) * 3.8, -1.9 + ((i + 1) / N) * 3.8, -1.6 + (i / N) * 3.2, -1.6 + ((i + 1) / N) * 3.2];
    const c = i % 2 ? CREAM.light : p.light;
    B.paint.quad([[a, 2.3, 1.2], [b, 2.3, 1.2], [b0, 2.86, -0.9], [a0, 2.86, -0.9]], null, c);
    B.paint.quad([[b, 2.28, 1.2], [a, 2.28, 1.2], [a0, 2.84, -0.9], [b0, 2.84, -0.9]], null, c, 0.62);
    B.paint.slab([[a, 2.31], [a, 2.14], [a + 0.09, 2.05], [b - 0.09, 2.05], [b, 2.14], [b, 2.31]], 1.21, 0.02, i % 2 ? CREAM.base : p.base, { back: true });
  }
  B.metal.box(0, 2.9, -0.9, 3.4, 0.1, 0.12, { color: BRASS.light });
  // 兩邊的燈
  for (const s of [-1, 1]) { B.metal.rod([s * 1.6, 2.2, 0.8], [s * 1.6, 2.2, 1.02], 0.02, BRASS.dark, 4); B.lamp.ball([s * 1.6, 2.02, 1.02], [0.1, 0.13, 0.1], '#ffffff', 8); B.metal.lathe(s * 1.6, 1.02, [[0.13, 2.1], [0.03, 2.2]], 8, BRASS.base); }
  { const q = B.world(0, 1.95, 0.7); lampsAt.push({ x: q.x, y: q.y, z: q.z, r: 1.05 }); }
  if (key === 'bun') {
    for (const [x, n] of [[-1.05, 4], [-0.45, 2], [1, 3]] as const) {
      for (let i = 0; i < n; i += 1) { B.wood.cyl(x, 1 + i * 0.17, 0.42, 0.26, 0.26, 0.15, 14, WOOD.light, 0.8, WOOD.hi); B.wood.cyl(x, 1.05 + i * 0.17, 0.42, 0.268, 0.268, 0.03, 14, WOOD.dark); }
      for (let i = 0; i < 4; i += 1) { const a = i * 1.57; B.paint.ball([x + Math.sin(a) * 0.12, 1.03 + n * 0.17, 0.42 + Math.cos(a) * 0.12], [0.1, 0.075, 0.1], '#fffaf0', 8); }
      const q = B.world(x, 1.1 + n * 0.17, 0.42); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.34, rise: 0.9 });
    }
    // 汽笛
    B.metal.cyl(1.3, 2.88, -0.85, 0.11, 0.11, 0.55, 10, BRASS.base); B.metal.ball([1.3, 3.48, -0.85], [0.16, 0.1, 0.16], BRASS.light, 9); B.metal.rod([1.3, 3.2, -0.85], [1.3, 3.36, -0.6], 0.035, COPPER.light, 5);
    const q = B.world(1.3, 3.55, -0.85); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.3, rise: 1.1 });
  } else if (key === 'cookie') {
    for (let i = 0; i < 9; i += 1) B.in(-1.2 + i * 0.3, 1.14, 0.52, 0, () => cog(B.paint, 0.14, 8, COOKIE, i));
    for (const x of [-0.9, 0.9]) { B.paint.cyl(x, 1, 0.22, 0.24, 0.26, 0.04, 12, CREAM.hi); for (let i = 0; i < 5; i += 1) B.paint.cyl(x + Math.sin(i * 1.3) * 0.12, 1.04 + (i % 2) * 0.05, 0.22 + Math.cos(i * 1.3) * 0.1, 0.09, 0.09, 0.04, 8, COOKIE, 0.9, '#f2c987'); }
  } else {
    // 退休的老鍋爐：立在店後面
    B.in(0.85, 0, -1.5, 0, () => {
      const top = boiler(B.metal, B.plate, 0.62, 2.7);
      B.metal.cyl(0, top - 0.1, 0, 0.13, 0.13, 0.9, 8, IRON.base, 0.9, IRON.dark);
      B.metal.cyl(0, top + 0.66, 0, 0.2, 0.2, 0.1, 8, BRASS.base, 1, BRASS.dark);
      gauge(B.metal, B.paint, 0, 2.95, 0.6, 0.2);
      const q = B.world(0, top + 0.85, 0); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.55, rise: 1.8 });
    });
    for (let i = 0; i < 4; i += 1) { const x = -1.15 + i * 0.26; B.paint.cyl(x, 1, 0.5, 0.07, 0.09, 0.22, 9, CREAM.hi, 0.9); B.paint.cyl(x, 1.17, 0.5, 0.082, 0.085, 0.045, 9, '#c89468', 1, '#d8a878'); if (i % 2) { const q = B.world(x, 1.25, 0.5); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.18, rise: 0.5, spread: 0.05 }); } }
    B.metal.cyl(0.95, 1, 0.42, 0.2, 0.22, 0.42, 14, COPPER.base, 0.9, COPPER.light); B.metal.rod([0.95, 1.12, 0.6], [0.95, 1.08, 0.82], 0.035, BRASS.light, 5);
  }
  return B.world(0, 0, -0.35);
}
// 齒輪形的片（朝 +z，圓心在原點）
function cog(f: Form, r: number, n: number, color: string, turn = 0, depth = 0.05): void {
  const pts: P2[] = [];
  for (let i = 0; i < n; i += 1) for (const [d, q] of [[-0.28, 0.78], [-0.16, 1], [0.16, 1], [0.28, 0.78]] as const) { const a = ((i + d) / n) * Math.PI * 2 + turn; pts.push([Math.cos(a) * r * q, Math.sin(a) * r * q]); }
  f.slab(pts, depth / 2, depth, color, { back: true });
}
export function cookieSign(): Form {
  const f = new Form();
  cog(f, 0.62, 10, COOKIE, 0, 0.14);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + 0.3; f.ball([Math.cos(a) * 0.3, Math.sin(a) * 0.3, s * 0.07], 0.055, '#7a4a28', 6); }
  f.m = new Matrix4().makeRotationX(E); f.cyl(0, -0.085, 0, 0.13, 0.13, 0.17, 10, '#a66c36', 1, '#f5d091');
  return f;
}
// 港口的心臟：廣場邊的大鍋爐
export function bigBoiler(B: Bag, lampsAt: Lamp[], spots: SteamSpot[]): void {
  const { x, z } = BOILER;
  // 火門朝廣場
  B.at(x, 0, z, 0.95);
  const top = boiler(B.metal, B.plate, 1.5, 3.9);
  fireDoor(B.metal, B.fire, 1.25, 1.52, 0.56);
  gauge(B.metal, B.paint, 0, 2.75, 1.47, 0.42);
  valve(B.metal, 1.02, 1.9, 1.32, 0.3, RED.light);
  B.brick.box(0, top + 1.6, 0, 0.8, 3.6, 0.8, { color: '#b5695a' });
  B.metal.box(0, top + 3.4, 0, 1.06, 0.34, 1.06, { color: IRON.base, top: IRON.dark });
  const s = B.world(0, top + 3.7, 0); spots.push({ x: s.x, y: s.y, z: s.z, size: 1.1, rise: 4.2, spread: 0.5 });
  const l = B.world(0, 1.2, 2.4); lampsAt.push({ x: l.x, y: l.y, z: l.z, r: 1 });
  B.at(0, 0, 0);
  pipe(B.metal, [[x + 0.6, 3.4, z + 1], [x + 0.6, 6.2, z + 1], [x + 0.6, 6.2, z + 4.6], [-8.6, 4.9, HALL.z1 + 1]], 0.2, COPPER);
  pipe(B.metal, [[x - 0.4, 3.2, z - 1.2], [x - 0.4, 6.6, z - 1.2], [x - 0.4, 6.6, CAFE.z0 - 1.4]], 0.24, COPPER);
  // 煤、鏟子
  for (let i = 0; i < 16; i += 1) B.paint.ball([x - 2.4 + ((i * 37) % 11) * 0.13, 0.12 + (i % 3) * 0.13, z + 1.6 + ((i * 23) % 9) * 0.13], 0.18, i % 2 ? '#3a3440' : '#2a2630', 6);
}
// 貨物：木箱、木桶
export function crates(B: Bag, ry: number): void {
  const box = (x: number, y: number, z: number, w: number, t: Tone, q = 0) => B.in(x, y, z, q, () => {
    B.wood.box(0, w / 2, 0, w, w, w, { color: t.base, top: t.light, ao: 0.7 });
    for (const s of [-1, 1]) { for (const k of [0.07, 0.93]) { B.wood.box(0, w * k, s * w * 0.5, w * 1.03, w * 0.14, 0.05, { color: t.light }); B.wood.box(s * w * 0.5, w * k, 0, 0.05, w * 0.14, w * 1.03, { color: t.light }); } for (const v of [-1, 1]) for (const k of [0.07, 0.93]) B.metal.box(s * w * 0.46, w * k, v * w * 0.52, 0.09, 0.09, 0.04, { color: BRASS.light }); }
  });
  void ry;
  box(-0.55, 0, 0, 1, WOOD); box(0.55, 0, 0.08, 0.8, COPPER, 0.2); box(-0.3, 1, -0.05, 0.68, TEAL, -0.25);
}
export function barrels(B: Bag): void {
  for (const [x, z] of [[-0.45, 0], [0.42, 0.16], [0.1, -0.6]] as const) {
    B.wood.lathe(x, z, [[0.34, 0], [0.42, 0.3], [0.42, 0.62], [0.34, 0.92]], 12, WOOD.base, { shade: (k, e) => (k === 0 && !e ? 0.7 : 1) });
    B.wood.disc(x, 0.88, z, 0.34, 12, WOOD.light);
    for (const y of [0.16, 0.7]) B.metal.cyl(x, y, z, 0.41, 0.42, 0.07, 12, BRASS.dark);
  }
}
// 登船口：路邊的立牌、上小艇的踏板
export function gate(B: Bag, lampsAt: Lamp[]): void {
  const { x, z } = DOCK.gate;
  for (const s of [-1, 1]) {
    B.at(x + 1.5, 0, z + s * 1.35);
    B.metal.cyl(0, 0, 0, 0.13, 0.1, 2.9, 8, IRON.base, 0.8);
    for (const y of [0, 1.2, 2.6]) B.metal.cyl(0, y, 0, 0.19, 0.17, 0.14, 8, BRASS.base, 0.8, BRASS.light);
    B.in(0, 0.65, 0, 0, () => lampHead(B.metal, B.lamp, 2.36, 0.9));
  }
  lampsAt.push({ x: x + 1.2, y: 2.9, z, r: 1 });
  // 招牌朝路（-x）
  B.at(x + 1.5, 0, z, -E);
  B.metal.box(0, 2.72, 0, 2.7, 0.12, 0.12, { color: BRASS.base });
  B.label('gate', 0, 2.36, 0.1, 2.2);
  B.at(0, 0, 0);
  B.plank.box(9.35, 0.03, z, 1.5, 0.08, 1.7, { color: WOOD.light, top: WOOD.hi });
  for (const s of [-1, 1]) fence(B, [8.7, 0.05, z + s * 0.95], [9.9, 0.05, z + s * 0.95], 0.8, 1.1);
}
// 繫著晨星號船頭的鐵架塔
export function mast(B: Bag): void {
  const { x, z } = MAST;
  B.at(x, 0, z);
  const top = SHIP.bag.y + 0.4;
  const w = (y: number) => 1.5 - (y / top) * 1.05;
  B.metal.box(0, 0.2, 0, 3.7, 0.4, 3.7, { color: IRON.base, top: IRON.light });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) B.metal.rod([sx * w(0), 0.3, sz * w(0)], [sx * w(top), top, sz * w(top)], 0.11, IRON.light, 5);
  const N = 9;
  for (let i = 0; i < N; i += 1) {
    const [y0, y1] = [0.4 + ((top - 0.4) * i) / N, 0.4 + ((top - 0.4) * (i + 1)) / N];
    const [a, b] = [w(y0), w(y1)];
    for (let k = 0; k < 4; k += 1) B.in(0, 0, 0, k * E, () => { B.metal.rod([-a, y0, a], [b, y1, b], 0.05, IRON.base, 4); B.metal.rod([a, y0, a], [-b, y1, b], 0.05, IRON.base, 4); B.metal.rod([-b, y1, b], [b, y1, b], 0.06, IRON.light, 4); });
  }
  B.metal.cyl(0, top, 0, 0.9, 0.8, 0.4, 10, BRASS.base, 0.9, BRASS.light);
  B.metal.cyl(0, top + 0.4, 0, 0.12, 0.05, 2.2, 6, BRASS.base);
  // 伸到船鼻的吊臂
  B.at(0, 0, 0);
  const nose: V3 = [SHIP.bag.x - SHIP.bag.len - 0.6, SHIP.bag.y, SHIP.z];
  truss(B.metal, [x, top + 0.4, z], [nose[0], nose[1] + 0.5, nose[2] + 0.4], 0.7, 8, IRON, 0.05);
  B.metal.ball([nose[0], nose[1] + 0.1, nose[2]], 0.5, BRASS.base, 10);
}
// 三角旗：一串一串，uv.y 是離繩子多遠（被風吹）
export function bunting(f: Form, rope: Form, a: V3, b: V3, sag: number): void {
  const at = (k: number): V3 => { const p = mixV(a, b, k); return [p[0], p[1] - sag * 4 * k * (1 - k), p[2]]; };
  rope.tube(at, 0.02, IRON.dark, 14, 3);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.round(len / 0.72);
  for (let i = 1; i < n; i += 1) {
    const [p, q] = [at((i - 0.32) / n), at((i + 0.32) / n)];
    const m = at(i / n);
    const c = [RED.light, CREAM.light, TEAL.light, BRASS.light][i % 4]!;
    f.quad([p, q, [m[0], m[1] - 0.62, m[2]], [m[0], m[1] - 0.62, m[2]]], [[0, 0], [0, 0], [0, 1], [0, 1]], c, 1, [0, 0.4, 0.9]);
  }
}

// ═══ 大飛空艇晨星號（畫在世界座標裡，飄的時候 shader 一起動）═══
const bagR = (u: number) => (u < 0.42 ? Math.sqrt(Math.max(0, 1 - ((0.42 - u) / 0.42) ** 2.1)) : Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.3) ** 0.82);
// 氣囊：船頭在 -x。中心 (cx, cy, cz)、半長、半徑
export function envelope(f: Form, cx: number, cy: number, cz: number, len: number, R: number, nu = 40, nv = 40): void {
  f.surf(nu, nv, (u, v) => {
    // 兩頭的格子密一點
    const q = 0.5 - 0.5 * Math.cos(u * Math.PI);
    const a = v * Math.PI * 2;
    const r = R * bagR(q) * (1 + 0.012 * Math.cos(a * 16));
    return [cx - len + 2 * len * q, cy + Math.cos(a) * r, cz + Math.sin(a) * r];
  }, { color: '#ffffff', flip: true, uv: (u, v) => [0.5 - 0.5 * Math.cos(u * Math.PI), v] });
}
// 尾翼：四片
export function fins(f: Form, cx: number, cy: number, cz: number, len: number, R: number, t: Tone): void {
  for (let i = 0; i < 4; i += 1) {
    const old = f.m.clone();
    f.m.multiply(new Matrix4().makeTranslation(cx, cy, cz)).multiply(new Matrix4().makeRotationX(i * E + 0.0));
    f.slab([[len * 0.6, R * 0.5], [len * 1.06, R * 0.18], [len * 1.13, R * 1.02], [len * 0.92, R * 1.1]], R * 0.022, R * 0.044, t.base, { back: true, side: t.light });
    for (const k of [0.3, 0.62]) f.rod([len * (0.66 + k * 0.1), R * (0.3 + k * 0.45), 0], [len * 1.11, R * (0.12 + k * 1.1), 0], R * 0.03, t.dark, 4);
    f.m.copy(old);
  }
}
const keelAt = (x: number) => { const bow = Math.min(1, Math.max(0, (-6 - x) / 14.5)); const aft = Math.min(1, Math.max(0, (x - 12) / 9.5)); return 3.7 * (1 - 0.72 * bow ** 1.7) * (1 - 0.35 * aft * aft); };
export function ship(B: Bag, bag: Form, hull: Form, lampsAt: Lamp[], spots: SteamSpot[]): void {
  const { x0, x1, y, z, bag: G } = SHIP;
  const N = 44;
  const X = (u: number) => x0 + (x1 - x0) * u;
  B.at(0, 0, 0);
  envelope(bag, G.x, G.y, z, G.len, G.r);
  fins(B.paint, G.x, G.y, z, G.len, G.r, RED);
  // 船身
  for (const s of [-1, 1]) {
    hull.surf(N, 9, (u, v) => {
      const x = X(u);
      const a = Math.max(0, v - 0.06) / 0.94 * E;
      return [x, v < 0.06 ? y + 0.3 - (v / 0.06) * 0.1 : y + 0.2 - (keelAt(x) + 0.2) * Math.sin(a) ** 1.15, z + s * (beamAt(x) + 0.1) * Math.max(0.015, Math.cos(a)) ** 0.62];
    }, { color: '#ffffff', flip: s < 0, uv: (u, v) => [u * 1.6, 1 - v * 0.98] });
    // 船緣的黃銅條、裡面的矮邊
    B.metal.tube((k) => { const x = X(k); return [x, y + 0.32, z + s * (beamAt(x) + 0.06)]; }, 0.09, BRASS.light, N, 5);
    B.wood.surf(N, 1, (u, v) => { const x = X(u); return [x, y + v * 0.3, z + s * (beamAt(x) - 0.02)]; }, { color: WOOD.base, flip: s > 0 });
    // 舷窗
    for (let x = 17; x > -13; x -= 2.7) {
      if (s > 0 && Math.abs(x - GANG.x) < 2.2) continue;
      const [b, k] = [beamAt(x), 0.24];
      B.at(x, y - 1.32, z + s * (b * 0.93 + 0.1), s > 0 ? 0 : Math.PI);
      B.in(0, 0, 0, 0, () => { B.metal.cyl(0, -0.06, 0, 0.36, 0.33, 0.16, 14, BRASS.base, 1, BRASS.light); B.glow.disc(0, 0.11, 0, k, 12, '#ffe3a0'); }, E - 0.2);
      B.at(0, 0, 0);
    }
    B.at(-3.6, y - 2.35, z + s * (SHIP.half * 0.86), s > 0 ? 0 : Math.PI);
    B.in(0, 0, 0.12, 0, () => B.label('ship', 0, 0, 0.1, 3.2), 0.5);
    B.at(0, 0, 0);
    // 欄杆（舷梯那裡留一個口）
    const pts: V3[] = [];
    for (let i = 0; i <= 30; i += 1) { const x = X(0.01 + (i / 30) * 0.98); pts.push([x, y + 0.3, z + s * Math.max(0.05, beamAt(x) - 0.02)]); }
    for (let i = 0; i < 30; i += 1) { const [p, q] = [pts[i]!, pts[i + 1]!]; if (s > 0 && p[0] > GANG.x - GANG.half - 0.6 && q[0] < GANG.x + GANG.half + 0.6) continue; fence(B, p, q, 0.55, 1.4, BRASS); }
  }
  B.metal.tube((k) => { const x = X(k); return [x, y - keelAt(x) - 0.02, z]; }, 0.14, COPPER.base, N, 5);
  // 船尾的平面、舵
  B.at(x0, 0, z, E);
  B.wood.slab(Array.from({ length: 13 }, (_, i): P2 => { const a = (i / 12) * Math.PI; return [Math.cos(a) * beamAt(x0), y + 0.3 - Math.sin(a) ** 0.8 * (keelAt(x0) + 0.3)]; }).map(([a, b]): P2 => [a, b]), 0, 0, WOOD.dark);
  B.at(x0 + 0.02, 0, z, E);
  B.wood.slab([[-3, y + 0.3], [-2.8, y - 1.2], [-1.4, y - 2.1], [1.4, y - 2.1], [2.8, y - 1.2], [3, y + 0.3]], 0, 0.1, WOOD.base);
  for (const x of [-1.6, 0, 1.6]) window_(B, B.glow, x, y - 1.2, 0, 0.9, 1, BRASS, '#ffe3a0');
  B.at(x0 + 0.2, 0, z);
  B.paint.slab([[0, y - 2.6], [2.6, y - 3.2], [3, y + 0.6], [1.6, y + 1.2], [0, y - 0.4]], 0.09, 0.18, RED.base, { back: true, side: RED.light });
  B.at(0, 0, 0);
  // 甲板
  B.plank.surf(N, 6, (u, v) => { const x = X(u); return [x, y, z + (1 - 2 * v) * beamAt(x)]; }, { color: '#dcb27c', flip: true, uv: (u, v) => [((1 - 2 * v) * beamAt(X(u))) * 0.9, X(u) * 0.36] });
  // 船頭：斜桅和一顆黃銅的星
  B.wood.rod([x1 + 1.6, y + 0.3, z], [x1 - 2.6, y + 1.5, z], 0.16, WOOD.light, 8, 0.08);
  B.at(x1 - 2.7, y + 1.55, z, -E);
  B.metal.slab(starShape(0.5, 0.18, 4), 0.07, 0.14, BRASS.light, { back: true });
  B.at(0, 0, 0);
  // 船艙：弧形的紅銅屋頂、門、窗
  {
    const [a, b] = [CABIN.x0, CABIN.x1];
    B.wood.box((a + b) / 2, y + 1.15, z, b - a, 2.3, 4.6, { color: WOOD.base, ao: 0.75 });
    B.metal.surf(12, 1, (u, v) => { const q = (u - 0.5) * 2; return [a - 0.3 + (b - a + 0.6) * v, y + 2.3 + 0.55 * (1 - q * q), z + q * 2.65]; }, { color: COPPER.base });
    for (const x of [a - 0.3, b + 0.3]) B.metal.tube((k) => { const q = (k - 0.5) * 2; return [x, y + 2.3 + 0.55 * (1 - q * q), z + q * 2.65]; }, 0.09, BRASS.light, 12, 5);
    B.at(a, y, z, -E);
    B.paint.slab(archShape(1.05, 1.9), 0.07, 0.08, TEAL.base, { side: TEAL.dark });
    B.metal.slab(archShape(1.25, 2, -0.02), 0.03, 0.06, BRASS.base);
    B.in(0, 1.35, 0.08, 0, () => { B.metal.cyl(0, 0, 0, 0.24, 0.24, 0.05, 12, BRASS.base, 1, BRASS.light); B.glow.disc(0, 0.06, 0, 0.17, 12, '#ffe3a0'); }, E);
    B.metal.ball([0.36, 0.95, 0.12], 0.05, BRASS.hi, 6);
    for (const x of [-1.5, 1.5]) window_(B, B.glow, x, 0.9, 0, 0.8, 0.95, BRASS, '#ffe3a0');
    for (const s of [-1, 1]) { B.at((a + b) / 2, y, z + s * 2.3, s > 0 ? 0 : Math.PI); for (const x of [-1, 1]) window_(B, B.glow, x, 0.85, 0, 0.95, 1, BRASS, '#ffe3a0'); }
    B.at(0, 0, 0);
    B.metal.cyl(b - 0.8, y + 2.7, z + 1.2, 0.17, 0.15, 1.1, 8, IRON.base, 1, IRON.dark);
    spots.push({ x: b - 0.8, y: y + 3.95, z: z + 1.2, size: 0.5, rise: 1.8 });
    lampsAt.push({ x: a - 1, y: y + 2, z, r: 1 });
  }
  // 舵輪的座（輪子另外轉）
  B.at(HELM.x, y, z);
  B.wood.cyl(0, 0, 0, 0.3, 0.22, 0.95, 8, WOOD.base, 0.8, WOOD.light);
  for (const q of [0.02, 0.86]) B.metal.cyl(0, q, 0, 0.34 - q * 0.08, 0.32 - q * 0.08, 0.12, 8, BRASS.base, 0.9, BRASS.light);
  B.metal.cyl(-0.55, 0, 0.75, 0.13, 0.1, 0.8, 8, BRASS.base); B.metal.ball([-0.55, 0.92, 0.75], 0.2, BRASS.light, 10);
  // 甲板上的燈、貨
  B.at(0, 0, 0);
  for (const [x, s] of [[6.6, 1], [-3, 1], [-12.6, 1], [-3, -1], [-13.6, -1]] as const) {
    B.at(x, y + 0.2, z + s * (beamAt(x) - 0.18));
    B.metal.cyl(0, 0, 0, 0.05, 0.045, 1.5, 6, BRASS.base);
    lampHead(B.metal, B.lamp, 1.5, 0.8);
    lampsAt.push({ x, y: y + 1.95, z: z + s * (beamAt(x) - 0.4), r: 0.85 });
  }
  B.at(0.6, y, z + 3.05); B.in(0, 0, 0, 0.1, () => { B.wood.box(0, 0.3, 0, 0.6, 0.6, 0.6, { color: WOOD.base, top: WOOD.light, ao: 0.7 }); B.wood.box(0.75, 0.22, 0, 0.44, 0.44, 0.44, { color: COPPER.base, top: COPPER.light, ao: 0.7 }); });
  B.at(-8.4, y, z + 2.95); for (const q of [0.05, 0.14, 0.23]) B.paint.ring(0, q, 0, 0.36, 0.05, CREAM.dark, 18, 5);
  // 吊索、氣囊上的箍
  B.at(0, 0, 0);
  for (let i = 0; i < 9; i += 1) {
    const x = G.x + (i - 4) * 4.1;
    const q = (x - (G.x - G.len)) / (2 * G.len);
    const r = G.r * bagR(q);
    const dx = Math.min(19.5, Math.max(-17.5, G.x + (i - 4) * 4.4));
    for (const s of [-1, 1]) {
      const a = 2.05;
      B.metal.rod([x, G.y + Math.cos(a) * r, z + s * Math.sin(a) * r], [dx, y + 0.4, z + s * beamAt(dx)], 0.028, IRON.deep, 4);
    }
    if (i % 2 === 0) B.metal.tube((k) => { const a = 2.05 + k * (Math.PI * 2 - 4.1); return [x, G.y + Math.cos(a) * (r + 0.05), z + Math.sin(a) * (r + 0.05)]; }, 0.09, BRASS.base, 16, 4);
  }
  // 機鼻的黃銅帽
  B.metal.ball([G.x - G.len + 0.25, G.y, z], [0.85, 1.5, 1.5], BRASS.base, 14);
  // 徽章：齒輪裡一顆星（兩面都有）
  for (const s of [-1, 1]) {
    const q = 0.4;
    const r = G.r * bagR(q);
    const phi = 0.42;
    B.at(G.x - G.len + 2 * G.len * q, G.y + Math.sin(phi) * r, z + s * Math.cos(phi) * r, s > 0 ? 0 : Math.PI);
    B.in(0, 0, 0.06, 0, () => { cog(B.metal, 2.2, 14, BRASS.base, 0, 0.3); B.paint.slab(Array.from({ length: 24 }, (_, i): P2 => [Math.cos(i * 0.2618) * 1.55, Math.sin(i * 0.2618) * 1.55]), 0.2, 0.05, TEAL.dark); B.metal.slab(starShape(1.4, 0.48, 4), 0.28, 0.1, BRASS.hi); }, -phi);
  }
  // 吊在氣囊下面的兩具引擎
  for (const [ex, ez] of NACELLES) {
    B.at(ex, ENGINE_Y, ez, E);
    // 這時候 +z 朝船尾（+x）
    B.in(0, 0, 0, 0, () => { B.metal.lathe(0, 0, [[0.05, -1.7], [0.5, -1.4], [0.72, -0.6], [0.72, 0.7], [0.5, 1.35], [0.2, 1.5]], 16, COPPER.base); for (const q of [-0.7, 0.55]) B.metal.cyl(0, q, 0, 0.77, 0.77, 0.16, 16, BRASS.light); }, E);
    B.at(ex, ENGINE_Y, ez);
    const up = Math.sign(ez - z);
    for (const d of [-0.7, 0.7]) B.metal.rod([d, 0.6, 0], [d * 0.6, 3.4, -up * 1.1], 0.08, IRON.base, 5);
    B.metal.cyl(-0.4, 0.6, 0, 0.12, 0.1, 0.55, 6, IRON.dark);
    spots.push({ x: ex - 0.4, y: ENGINE_Y + 1.2, z: ez, size: 0.5, rise: 1.3 });
  }
  // 舷梯：木板、一條條止滑的橫木、欄杆
  B.at(0, 0, 0);
  const [gz0, gz1] = [GANG.z0, GANG.z1 + 0.25];
  const gy = (q: number) => 0.02 + (y - 0.02) * q;
  B.plank.quad([[GANG.x - GANG.half, gy(0), gz0], [GANG.x + GANG.half, gy(0), gz0], [GANG.x + GANG.half, gy(1), gz1], [GANG.x - GANG.half, gy(1), gz1]], [[0, 0], [2.8, 0], [2.8, 3.4], [0, 3.4]], '#dcb27c');
  B.plank.quad([[GANG.x + GANG.half, gy(0) - 0.14, gz0], [GANG.x - GANG.half, gy(0) - 0.14, gz0], [GANG.x - GANG.half, gy(1) - 0.14, gz1], [GANG.x + GANG.half, gy(1) - 0.14, gz1]], [[0, 0], [2.8, 0], [2.8, 3.4], [0, 3.4]], WOOD.dark);
  for (let i = 1; i < 16; i += 1) { const q = i / 16; B.wood.box(GANG.x, gy(q) + 0.012, gz0 + (gz1 - gz0) * q, GANG.half * 2, 0.05, 0.09, { color: WOOD.base }); }
  for (const s of [-1, 1]) {
    const x = GANG.x + s * GANG.half;
    B.wood.rod([x, gy(0) - 0.05, gz0], [x, gy(1) - 0.05, gz1], 0.1, WOOD.dark, 4);
    fence(B, [x, gy(0), gz0], [x, gy(1), gz1], 0.86, 1.5);
  }
}
export const ENGINE_Y = 12.4;
export const NACELLES = [[-9.5, SHIP.z + 5.4], [9.5, SHIP.z + 5.4], [-9.5, SHIP.z - 5.4], [9.5, SHIP.z - 5.4]] as const;
// 舵輪：軸心在原點，朝 +z
export function helmWheel(): Form {
  const f = new Form(1.2);
  f.tube((k) => [Math.cos(k * Math.PI * 2) * 0.44, Math.sin(k * Math.PI * 2) * 0.44, 0], 0.05, WOOD.light, 24, 6);
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; f.rod([0, 0, 0], [Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0], 0.03, WOOD.base, 5); f.ball([Math.cos(a) * 0.67, Math.sin(a) * 0.67, 0], 0.045, WOOD.hi, 6); }
  f.ball([0, 0, 0], [0.11, 0.11, 0.09], BRASS.hi, 9);
  return f;
}
// 三片葉的螺旋槳：軸朝 +z
export function propeller(r: number): Form {
  const f = new Form();
  for (let i = 0; i < 3; i += 1) { const old = f.m.clone(); f.m.multiply(new Matrix4().makeRotationZ((i / 3) * Math.PI * 2)).multiply(new Matrix4().makeRotationY(0.4)); f.slab([[r * 0.06, r * 0.1], [r * 0.17, r * 0.6], [r * 0.1, r], [-r * 0.08, r], [-r * 0.12, r * 0.5], [-r * 0.05, r * 0.1]], 0.02, 0.04, WOOD.light, { back: true }); f.m.copy(old); }
  f.ball([0, 0, 0.04], [r * 0.14, r * 0.14, r * 0.22], BRASS.light, 8);
  return f;
}

// ═══ 接駁小艇：船頭朝 +z，甲板在 y = 0。長 5.6、寬 2.4；氣囊吊得很高，不擋視線 ═══
export const SHUTTLE = { seat: [0, 0.36, -0.25] as V3, pilot: [-0.52, 0, 1.25] as V3, lamp: [0, 1.1, 2.3] as V3, bag: 6.1, prop: [0, 0.35, -3.2] as V3 };
export function shuttle(B: Bag, bag: Form): void {
  const L = 2.8;
  const half = (t: number) => 1.2 * Math.max(0.03, 1 - Math.abs(t) ** (t > 0 ? 2.2 : 4)) ** 0.7;
  const deep = (t: number) => 0.95 * (1 - 0.6 * Math.max(0, t) ** 2);
  B.at(0, 0, 0);
  for (const s of [-1, 1]) {
    B.wood.surf(20, 5, (u, v) => { const t = u * 2 - 1; const a = v * E; return [s * half(t) * Math.max(0.02, Math.cos(a)) ** 0.6, 0.5 + 0.22 * Math.max(0, t) ** 3 - (deep(t) + 0.5) * Math.sin(a), t * L]; }, { color: (_, v) => (v < 0.3 ? WOOD.hi : v < 0.5 ? RED.light : v < 0.7 ? RED.base : WOOD.base), flip: s < 0 });
    B.wood.surf(20, 1, (u, v) => { const t = u * 2 - 1; return [s * (half(t) - 0.05), v * (0.5 + 0.22 * Math.max(0, t) ** 3), t * L]; }, { color: WOOD.light, flip: s < 0 });
    B.metal.tube((k) => { const t = k * 2 - 1; return [s * half(t), 0.52 + 0.22 * Math.max(0, t) ** 3, t * L]; }, 0.055, BRASS.light, 20, 5);
    // 吊索只在前後兩頭，不經過人的前面
    for (const [z, q] of [[2.3, 2.5], [-2.35, -2.6]] as const) B.metal.rod([s * half(z / L), 0.5, z], [s * 0.95, SHUTTLE.bag - 1.6, q], 0.02, IRON.dark, 5);
  }
  B.plank.surf(20, 1, (u, v) => { const t = u * 2 - 1; return [(1 - 2 * v) * (half(t) - 0.05), 0, t * L]; }, { color: '#dcb27c', flip: true, uv: (u, v) => [(1 - 2 * v) * 1.1, u * 2.4] });
  // 船頭、船尾的木柱
  B.wood.rod([0, -0.12, L - 0.05], [0, 0.8, L], 0.1, WOOD.dark, 6);
  B.wood.rod([0, -0.3, -L + 0.03], [0, 0.6, -L + 0.03], 0.1, WOOD.dark, 6);
  // 椅子：一張紅的長椅
  B.wood.box(0, 0.18, -0.3, 1.5, 0.3, 0.52, { color: WOOD.base, ao: 0.7 });
  B.paint.box(0, 0.36, -0.28, 1.5, 0.08, 0.54, { color: RED.base, top: RED.light });
  B.wood.box(0, 0.56, -0.58, 1.5, 0.34, 0.07, { color: WOOD.light, along: true });
  // 船尾的小鍋爐、螺旋槳的軸
  B.in(0, 0, -1.9, 0, () => { boiler(B.metal, B.plate, 0.36, 0.62); B.metal.cyl(0, 1, 0, 0.08, 0.07, 0.42, 7, IRON.base, 1, IRON.dark); });
  B.metal.rod([0, 0.35, -2.6], [0, 0.35, -3.2], 0.07, IRON.light, 6);
  // 船頭的燈、駕駛的把手
  B.metal.rod([0, 0.7, 2.6], [0, 1.35, 2.62], 0.035, BRASS.base, 5);
  B.in(0, 1.02, 2.62, 0, () => lampHead(B.metal, B.lamp, 0, 0.6));
  B.metal.rod([-0.52, 0, 1.75], [-0.52, 0.72, 1.7], 0.045, IRON.base, 6); valve(B.metal, -0.52, 0.76, 1.66, 0.19, BRASS.light);
  // 「回台北」的牌子：兩側
  for (const s of [-1, 1]) B.in(s * 1.2, 0.08, -0.4, s * E, () => B.label('home', 0, 0, 0.1, 1.3));
  // 氣囊（畫的時候船頭在 -x，轉過來）
  const old = bag.m.clone();
  bag.m.multiply(new Matrix4().makeRotationY(E));
  envelope(bag, 0, SHUTTLE.bag, 0, 4.4, 1.95, 26, 28);
  bag.m.copy(old);
  B.in(0, 0, 0, E, () => fins(B.paint, 0, SHUTTLE.bag, 0, 4.4, 1.95, TEAL));
  for (const q of [-2.6, 0, 2.5]) { const r = 1.95 * bagR((-q + 4.4) / 8.8) + 0.03; B.metal.tube((k) => [Math.sin(k * 6.2832) * r, SHUTTLE.bag + Math.cos(k * 6.2832) * r, q], 0.045, BRASS.base, 24, 4); }
}
// 遠遠飛過的小飛空艇：船頭朝 +z
export function smallShip(tone: Tone, band: Tone): { body: Form; glow: Form } {
  const [body, glow] = [new Form(), new Form()];
  const R = 2;
  body.surf(20, 16, (u, v) => { const a = v * Math.PI * 2; const r = R * bagR(u); return [Math.sin(a) * r, 3.4 + Math.cos(a) * r, 5 - u * 10]; }, { color: (_, v) => { const k = Math.abs(v - 0.5) * 2; return k > 0.4 && k < 0.58 ? band.base : k > 0.7 ? tone.hi : k > 0.3 ? tone.light : tone.dark; } });
  body.m = new Matrix4().makeRotationY(-E);
  fins(body, 0, 3.4, 0, 5, R, band);
  body.m = new Matrix4();
  body.box(0, 0.1, 0.2, 1.3, 0.8, 4, { color: WOOD.base, top: WOOD.light, ao: 0.6 });
  body.box(0, 0.1, 2.5, 0.7, 0.6, 0.8, { color: WOOD.base, top: WOOD.light });
  for (const s of [-1, 1]) for (const z of [-1.5, 1.7]) body.rod([s * 0.6, 0.4, z], [s * 0.8, 1.9, z * 1.2], 0.04, IRON.dark, 4);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) glow.box(s * 0.66, 0.16, -1.3 + i * 0.9, 0.04, 0.32, 0.42, { color: '#ffe3a0' });
  return { body, glow };
}

// ═══ 遠方的煙囪城：從雲裡長出來的剪影（y 0 是雲的高度），窗戶另外一塊 ═══
export function chimneyCity(body: Form, wins: Form, smokes: { x: number; y: number; z: number; k: number }[], cx: number, cz: number, base: number): void {
  const r = seeded(77);
  // [方向, 左右多寬（弧度）, 幾棟, 多遠, 多高]
  for (const [yaw, wide, n, d0, tall] of [[-0.28, 0.3, 26, 215, 1.15], [0.42, 0.2, 17, 270, 1.2], [-1.25, 0.24, 17, 250, 1.05], [1.45, 0.26, 18, 240, 1.1], [2.5, 0.2, 13, 300, 1.2], [-2.5, 0.24, 15, 290, 1.15]] as const) {
    for (let i = 0; i < n; i += 1) {
      const q = r() + r() - 1;
      const a = yaw + q * wide;
      const d = d0 + (r() - 0.5) * 60;
      const [x, z] = [cx + Math.sin(a) * d, cz - Math.cos(a) * d];
      const w = 5 + r() * 8;
      const h = (16 + r() * 26) * tall * (1.1 - Math.abs(q) * 0.75);
      const m = new Matrix4().makeRotationY(-a).setPosition(x, base, z);
      body.m.copy(m); wins.m.copy(m);
      const tone = r() < 0.5 ? '#ffffff' : '#e4e4e4';
      const kind = Math.floor(r() * 5);
      body.box(0, h / 2 - 8, 0, w, h + 16, w * 0.8, { color: tone, noBottom: true });
      if (kind === 0) body.lathe(0, 0, [[w * 0.8, h], [0.05, h + w * 0.9]], 4, tone, { flat: true });
      else if (kind === 1) { body.ball([0, h, 0], [w * 0.52, w * 0.42, w * 0.44], tone, 12); body.cyl(0, h, 0, 0.3, 0.1, w * 0.95, 4, tone); }
      else if (kind === 2) for (const s of [-1, 1]) { const top = h + 7 + r() * 9; body.cyl(s * w * 0.28, h - 1, 0, 1.15, 0.85, top - h, 8, tone); body.cyl(s * w * 0.28, top - 1, 0, 1.25, 1.25, 0.9, 8, tone); if (s > 0) { const v = new Vector3(s * w * 0.28, top, 0).applyMatrix4(m); smokes.push({ x: v.x, y: v.y, z: v.z, k: 0.7 + r() * 0.6 }); } }
      else if (kind === 3) { body.box(0, h + 1, 0, 0.7, 5, 0.7, { color: tone }); cog2(body, h + 4, w * 0.42, tone); }
      else body.box(w * 0.1, h + 2, 0, w * 0.6, 6, w * 0.5, { color: tone });
      for (let k = 0; k < h * 0.7; k += 1) if (r() < 0.55) wins.box((r() - 0.5) * w * 0.8, 3 + r() * (h - 5), w * 0.41, 0.5, 0.75, 0.1, { color: '#ffffff' });
    }
  }
  body.m = new Matrix4(); wins.m = new Matrix4();
}
function cog2(f: Form, y: number, r: number, color: string): void {
  const old = f.m.clone();
  f.m.multiply(new Matrix4().makeTranslation(0, y, 0));
  cog(f, r, 10, color, 0, 1);
  f.m.copy(old);
}

// ═══ 會動的小東西 ═══
// 發條搬運機器人：面朝 +z。身體一塊、輪子（齒輪）和背上的發條另外轉
export function robot(B: Bag): void {
  B.metal.cyl(0, 0.3, 0, 0.3, 0.32, 0.6, 14, BRASS.base, 0.85, BRASS.light);
  for (const y of [0.32, 0.82]) B.metal.cyl(0, y, 0, 0.34, 0.34, 0.07, 14, BRASS.light);
  gauge(B.metal, B.paint, 0, 0.62, 0.3, 0.13);
  B.metal.cyl(0, 0.9, 0, 0.1, 0.1, 0.1, 8, IRON.base);
  B.metal.box(0, 1.17, 0, 0.5, 0.36, 0.42, { color: COPPER.base, top: COPPER.light });
  for (const s of [-1, 1]) { B.lamp.ball([s * 0.12, 1.19, 0.21], [0.065, 0.065, 0.04], '#fff3b0', 8); B.metal.rod([s * 0.34, 0.8, 0], [s * 0.44, 0.5, 0.2], 0.045, IRON.light, 5); }
  B.metal.rod([0, 1.35, 0], [0, 1.55, 0], 0.02, BRASS.light, 4); B.paint.ball([0, 1.59, 0], 0.055, RED.light, 7);
  B.in(0.44, 0, 0.26, 0, () => { B.paint.box(0, 0.34, 0, 0.2, 0.34, 0.5, { color: RED.base, top: RED.light }); B.metal.box(0, 0.53, 0, 0.05, 0.04, 0.16, { color: BRASS.light }); });
}
export function windKey(): Form {
  const f = new Form();
  f.rod([0, 0, 0], [0, 0, -0.24], 0.035, BRASS.dark, 5);
  for (const s of [-1, 1]) f.tube((k) => [s * 0.12 + Math.cos(k * Math.PI * 2) * 0.1, Math.sin(k * Math.PI * 2) * 0.12, -0.26], 0.028, BRASS.light, 14, 5);
  return f;
}
// 機械貓：趴著，頭朝 +x
export function gearCat(B: Bag): void {
  B.metal.ball([0, 0.17, 0], [0.4, 0.19, 0.2], COPPER.base, 14);
  B.metal.ball([0.36, 0.28, 0], [0.19, 0.17, 0.18], COPPER.light, 12);
  for (const s of [-1, 1]) {
    B.metal.lathe(0.36, s * 0.1, [[0.07, 0.38], [0.005, 0.54]], 4, COPPER.dark, { flat: true });
    B.lamp.ball([0.52, 0.31, s * 0.075], 0.032, '#c8ffe0', 6);
    B.metal.ball([0.28, 0.06, s * 0.17], [0.16, 0.06, 0.06], COPPER.base, 8);
  }
  B.metal.ball([0.55, 0.25, 0], 0.03, RED.base, 6);
  for (const s of [-1, 1]) B.in(-0.05, 0.2, s * 0.19, s > 0 ? 0 : Math.PI, () => cog(B.metal, 0.12, 8, BRASS.light, 0, 0.05));
}
export { E };
export { gasLamp };
export const ease = smooth;
