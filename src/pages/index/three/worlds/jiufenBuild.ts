// 九份自己的東西：石階、木造茶樓和老屋（黑屋頂、木陽台、格子窗）、紅燈籠、招牌、電線杆、觀景台、海和島。
// 店名、招牌都是自己取的（跟 2D 地圖一樣），不用真的店。
import { Matrix4, Vector3, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { BLACK, blob, tuft, type Lamp, type Plants } from '../build';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { LENGTH, SEA_Y, TERRACE, WALLS, frameAt, groundAt, halfWidth, heightAt, nearest, toWorld } from './jiufenPath';

type V3 = [number, number, number];

// ── 貼圖 ──
// 黑屋頂：油毛氈一條一條壓著木條
export const roofTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d2d2d6', 0, 0, 64, 64);
  for (let i = 0; i < 420; i += 1) px(c, pick(['#c2c2c8', '#dedee2', '#b4b4bc', '#cacace'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let y = 0; y < 64; y += 16) { px(c, '#8e8e98', 0, y, 64, 1); px(c, '#eeeef2', 0, y + 1, 64, 1); }
  for (let x = 0; x < 64; x += 16) { px(c, '#a2a2aa', x, 0, 1, 64); px(c, '#e6e6ea', x + 1, 0, 1, 64); }
}, 91));
// 紅磚
export const brickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#b9ada0', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) px(c, pick(['#e8e0da', '#f6efe9', '#d6cbc3', '#c9bcb3', '#efe6df'], r()), x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 14, 6);
  for (let i = 0; i < 160; i += 1) px(c, pick(['#c9beb6', '#ffffff'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 92));
// 格子窗：木格子後面透光，有的有窗簾、人影（左右四格）
export const WINDOWS = 4;
export const windowTexture = (): Texture => cutout(paint(32 * WINDOWS, 32, (c, r) => {
  for (let k = 0; k < WINDOWS; k += 1) {
    const x = k * 32;
    px(c, '#ffe9bf', x, 0, 32, 32);
    px(c, '#fff6dc', x + 6, 4, 20, 10);
    px(c, '#f0c483', x, 23, 32, 9);
    if (k === 1) { px(c, '#e8a45c', x, 0, 8, 32); px(c, '#e8a45c', x + 24, 0, 8, 32); px(c, '#d48f4a', x + 6, 0, 2, 32); px(c, '#d48f4a', x + 24, 0, 2, 32); }
    if (k === 2) { px(c, '#7a4a2c', x + 11, 14, 7, 7); px(c, '#7a4a2c', x + 8, 21, 13, 11); }
    if (k === 3) { px(c, '#c98a4a', x + 3, 20, 26, 2); for (let i = 0; i < 6; i += 1) px(c, pick(['#8a5a34', '#5f7f4a', '#a8482f'], r()), x + 4 + i * 4, 16, 3, 4); }
    // 木格子
    for (const gx of [0, 7, 15, 16, 24, 31]) px(c, '#3a2719', x + gx, 0, 1, 32);
    for (const gy of [0, 1, 10, 20, 30, 31]) px(c, '#3a2719', x, gy, 32, 1);
  }
}, 93));

// 招牌：直的 8 塊（每塊 32×96）、橫的 8 塊（每塊 96×32），都在一張 256×256 的圖上
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const TALL: [string, string, string][] = [['海景茶座', '#1f1a16', '#f2d27a'], ['烏龍茶', '#8a2a1c', '#fff0d0'], ['芋圓', '#6a4a86', '#fff6e6'], ['手作糕餅', '#f0e2c0', '#5a2a1c'], ['老街茶行', '#2a4a34', '#f4e6b8'], ['魚丸', '#f4ead2', '#b0301e'], ['草仔粿', '#3f6a3a', '#fff6dc'], ['山城', '#1f1a16', '#f2d27a']];
const WIDE: [string, string, string][] = [['雲海茶樓', '#1f1a16', '#f2d27a'], ['山城茶館', '#2a3a2a', '#f2d27a'], ['豎崎路', '#4a2f20', '#ffe08a'], ['芋圓', '#6a4a86', '#fff6e6'], ['草仔粿', '#3f6a3a', '#fff6dc'], ['伴手禮', '#a8482f', '#fff0d0'], ['觀景台', '#4a2f20', '#ffe08a'], ['茶', '#8a2a1c', '#fff0d0']];
export const signTexture = (): Texture => cutout(paint(256, 256, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  TALL.forEach(([text, bg, fg], i) => {
    const x = i * 32;
    px(c, fg, x, 0, 32, 96);
    px(c, bg, x + 2, 2, 28, 92);
    c.fillStyle = fg;
    const n = text.length;
    const size = n <= 2 ? 25 : n === 3 ? 24 : 20;
    c.font = `900 ${size}px ${SERIF}`;
    [...text].forEach((ch, k) => c.fillText(ch, x + 16, 48 + (k - (n - 1) / 2) * (92 / Math.max(3, n)) + 1));
  });
  WIDE.forEach(([text, bg, fg], i) => {
    const x = (i % 2) * 128;
    const y = 100 + Math.floor(i / 2) * 36;
    px(c, fg, x, y, 124, 32);
    px(c, bg, x + 2, y + 2, 120, 28);
    c.fillStyle = fg;
    c.font = `900 23px ${SERIF}`;
    const n = text.length;
    [...text].forEach((ch, k) => c.fillText(ch, x + 62 + (k - (n - 1) / 2) * 28, y + 17));
  });
}, 1));
const tallUv = (i: number): [number, number][] => { const [u0, u1, v0, v1] = [(i * 32) / 256, (i * 32 + 32) / 256, 1 - 96 / 256, 1]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
const wideUv = (i: number): [number, number][] => { const x = (i % 2) * 128; const y = 100 + Math.floor(i / 2) * 36; const [u0, u1, v0, v1] = [x / 256, (x + 124) / 256, 1 - (y + 32) / 256, 1 - y / 256]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };

// ── 一起移動的一組網格 ──
export class Town {
  wood = new Geo(1.5);
  brick = new Geo(0.55);
  stone = new Geo(0.62);
  roof = new Geo(0.5);
  glass = new Geo();
  sign = new Geo();
  lantern = new Geo();
  lamp = new Geo();
  private all = [this.wood, this.brick, this.stone, this.roof, this.glass, this.sign, this.lantern, this.lamp];
  at(x: number, y: number, z: number, ry = 0): void {
    for (const g of this.all) g.at(x, y, z, ry);
  }
  get m(): Matrix4 {
    return this.wood.m;
  }
  world(x: number, y: number, z: number): Vector3 {
    return new Vector3(x, y, z).applyMatrix4(this.m);
  }

  // 紅燈籠：圓鼓鼓的身體、上下黑蓋、金色流蘇
  redLantern(x: number, y: number, z: number, k = 1): void {
    const g = this.lantern;
    const N = 10;
    const R = [0.09, 0.165, 0.19, 0.165, 0.09];
    const H = 0.075 * k;
    for (let i = 0; i < 4; i += 1) g.cyl(x, y - 0.15 * k + i * H, z, R[i]! * k, R[i + 1]! * k, H, N, ['#e0301c', '#f23c22', '#f23c22', '#e0301c'][i]!);
    this.wood.cyl(x, y + 0.145 * k, z, 0.095 * k, 0.085 * k, 0.035 * k, 8, BLACK, 1, BLACK);
    this.wood.cyl(x, y - 0.18 * k, z, 0.085 * k, 0.095 * k, 0.035 * k, 8, BLACK);
    this.wood.box(x, y - 0.27 * k, z, 0.03 * k, 0.18 * k, 0.03 * k, { color: '#e7b23c' });
  }
  window(x: number, y: number, z: number, w: number, h: number, kind: number): void {
    const [u0, u1] = [kind / WINDOWS, (kind + 1) / WINDOWS];
    this.glass.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], ['#ffffff'], [1]);
  }
  // 往路上伸出去的直招牌（兩面都有字）；wide＝貼在牆上的橫招牌
  tallSign(x: number, y: number, z: number, h: number, i: number): void {
    const w = h / 3;
    this.wood.box(x, y, z + w / 2 + 0.12, 0.07, h + 0.06, w + 0.06, { color: '#4a3324' });
    this.wood.box(x, y + h / 2 - 0.12, z + 0.05, 0.05, 0.05, 0.3, { color: BLACK });
    const uv = tallUv(i);
    const [z0, z1] = [z + 0.12, z + 0.12 + w];
    this.sign.quad([[x - 0.045, y - h / 2, z0], [x - 0.045, y - h / 2, z1], [x - 0.045, y + h / 2, z1], [x - 0.045, y + h / 2, z0]], uv, ['#ffffff'], [1]);
    this.sign.quad([[x + 0.045, y - h / 2, z1], [x + 0.045, y - h / 2, z0], [x + 0.045, y + h / 2, z0], [x + 0.045, y + h / 2, z1]], uv, ['#ffffff'], [1]);
  }
  wideSign(x: number, y: number, z: number, w: number, i: number): void {
    const h = w * (32 / 124);
    this.wood.box(x, y, z - 0.03, w + 0.1, h + 0.1, 0.06, { color: '#3a2719' });
    this.sign.quad([[x - w / 2, y - h / 2, z + 0.01], [x + w / 2, y - h / 2, z + 0.01], [x + w / 2, y + h / 2, z + 0.01], [x - w / 2, y + h / 2, z + 0.01]], wideUv(i), ['#ffffff'], [1]);
  }
  // 斜屋頂：屋脊跟正面平行；前面一片、後面一片、兩邊的三角牆
  gable(w: number, depth: number, y: number, rise: number, over: number, tone: string, wall: Geo, wallColor: string): void {
    const zr = -depth / 2;
    const x0 = -w / 2 - 0.22;
    const x1 = w / 2 + 0.22;
    const slope = (za: number, zb: number, flip: boolean) => {
      const yb = y - (Math.abs(zb - (flip ? -depth : 0)) * rise) / (depth / 2);
      const L = Math.hypot(zb - za, rise) * 0.5;
      const uv: [number, number][] = [[x0 * 0.5, 0], [x1 * 0.5, 0], [x1 * 0.5, L], [x0 * 0.5, L]];
      const top: [V3, V3, V3, V3] = flip ? [[x1, yb, zb], [x0, yb, zb], [x0, y + rise, za], [x1, y + rise, za]] : [[x0, yb, zb], [x1, yb, zb], [x1, y + rise, za], [x0, y + rise, za]];
      this.roof.quad(top, uv, [tone], [0.92, 0.92, 1.06, 1.06]);
      const low = top.map(([px0, py, pz]): V3 => [px0, py - 0.13, pz]) as [V3, V3, V3, V3];
      this.wood.quad([low[1], low[0], low[3], low[2]], uv, ['#6b4a34'], [0.6]);
      // 屋簷的邊
      this.wood.quad([low[0], low[1], top[1], top[0]], uv, ['#5a3f2e'], [1]);
      for (const e of [0, 1]) this.wood.quad(e ? [low[1], low[2], top[2], top[1]] : [low[3], low[0], top[0], top[3]], uv, ['#5a3f2e'], [1]);
    };
    slope(zr, over, false);
    slope(zr, -depth - over, true);
    this.roof.box(0, y + rise + 0.03, zr, w + 0.5, 0.12, 0.3, { color: '#4a4a54' });
    for (const s of [-1, 1]) {
      const x = (s * w) / 2;
      const p: [V3, V3, V3, V3] = s > 0 ? [[x, y - 0.05, 0], [x, y - 0.05, -depth], [x, y + rise - 0.1, zr], [x, y + rise - 0.1, zr]] : [[x, y - 0.05, -depth], [x, y - 0.05, 0], [x, y + rise - 0.1, zr], [x, y + rise - 0.1, zr]];
      wall.quad(p, [[0, 0], [depth * 0.6, 0], [depth * 0.3, 1], [depth * 0.3, 1]], [wallColor], [0.9]);
    }
  }
  // 一整排小屋簷
  eave(w: number, y: number, z: number, out: number, tone: string): void {
    const [x0, x1] = [-w / 2 - 0.1, w / 2 + 0.1];
    const uv: [number, number][] = [[x0 * 0.5, 0], [x1 * 0.5, 0], [x1 * 0.5, out * 0.5], [x0 * 0.5, out * 0.5]];
    const [a, b] = [y, y - out * 0.42];
    this.roof.quad([[x0, b, z + out], [x1, b, z + out], [x1, a, z], [x0, a, z]], uv, [tone], [0.95, 0.95, 1.05, 1.05]);
    this.wood.quad([[x1, b - 0.07, z + out], [x0, b - 0.07, z + out], [x0, a - 0.07, z], [x1, a - 0.07, z]], uv, ['#6b4a34'], [0.6]);
    this.wood.quad([[x0, b - 0.07, z + out], [x1, b - 0.07, z + out], [x1, b, z + out], [x0, b, z + out]], uv, ['#5a3f2e'], [1]);
  }
}

interface House {
  s0: number;
  s1: number;
  side: -1 | 1;
  floors: number;
  depth: number;
  // 茶樓：每層木陽台、一整排燈籠
  tea?: { name: number; wood: string; dark: string };
  wall: 'wood' | 'brick' | 'stone' | 'plaster';
  color: string;
  wide?: number;
  tall?: number;
  tank?: boolean;
  awning?: [string, string];
}
const HOUSES: House[] = [
  { s0: 7, s1: 11.6, side: -1, floors: 2, depth: 5, wall: 'brick', color: '#d08f72', wide: 3, tall: 2, awning: ['#7a5696', '#f4ead8'], tank: true },
  { s0: 11.9, s1: 17, side: -1, floors: 2, depth: 5, wall: 'wood', color: '#b08a68', wide: 4, tall: 6, awning: ['#4a7a44', '#f4ead8'] },
  { s0: 17.3, s1: 23.4, side: -1, floors: 2, depth: 5.4, wall: 'stone', color: '#b3a890', tall: 3, tank: true },
  { s0: 23.8, s1: 32.6, side: -1, floors: 3, depth: 6.5, wall: 'wood', color: '#6e4a34', tea: { name: 0, wood: '#6e4a34', dark: '#4a2f20' }, tall: 0 },
  { s0: 33, s1: 38, side: -1, floors: 2, depth: 5, wall: 'plaster', color: '#e6dcc4', tall: 1, tank: true },
  { s0: 38.3, s1: 44.6, side: -1, floors: 2, depth: 5.4, wall: 'brick', color: '#c98468', wide: 5, tall: 4, awning: ['#a8482f', '#f4ead8'] },
  { s0: 45, s1: 49.8, side: -1, floors: 2, depth: 5, wall: 'stone', color: '#a89e88', tall: 7 },
  { s0: 50.1, s1: 55, side: -1, floors: 1, depth: 5, wall: 'wood', color: '#b8906c', tall: 1 },
  { s0: 7, s1: 12, side: 1, floors: 2, depth: 5, wall: 'wood', color: '#a07a5c', wide: 5, tall: 5, awning: ['#b0402c', '#f4ead8'] },
  { s0: 12.3, s1: 17.4, side: 1, floors: 1, depth: 4.6, wall: 'stone', color: '#b0a68e', tall: 6, tank: true },
  { s0: 17.7, s1: 24.4, side: 1, floors: 2, depth: 5, wall: 'brick', color: '#cf9078', wide: 7, tall: 4, awning: ['#3f6a5a', '#f4ead8'] },
  { s0: 31.6, s1: 38.2, side: 1, floors: 1, depth: 4.8, wall: 'plaster', color: '#dccfb2', tall: 3 },
  { s0: 38.7, s1: 46.4, side: 1, floors: 3, depth: 6, wall: 'wood', color: '#5e4630', tea: { name: 1, wood: '#5e4630', dark: '#3c2c1e' }, tall: 1 },
  { s0: 46.8, s1: 51, side: 1, floors: 1, depth: 4.6, wall: 'brick', color: '#cc8a70', tall: 2, tank: true },
  { s0: 51.3, s1: 55, side: 1, floors: 1, depth: 4.4, wall: 'stone', color: '#b3a890' },
];
const FLOOR = 2.75;
const ROOFS = ['#4e4e58', '#565660', '#484852', '#5c5a62'];

function house(t: Town, h: House, i: number, r: () => number, lampsAt: Lamp[]): void {
  const mid = (h.s0 + h.s1) / 2;
  const f = frameAt(mid);
  const p = toWorld(mid, h.side * 2.12);
  // 石階是斜的：地板照低的那一頭，高的那頭就埋進坡裡
  const y = heightAt(h.s0) - 0.02;
  t.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz) + (h.side < 0 ? Math.PI / 2 : -Math.PI / 2));
  // 往上坡是哪一邊
  const up = h.side < 0 ? 1 : -1;
  const w = h.s1 - h.s0;
  const H = h.floors * FLOOR;
  const D = h.depth;
  const body = h.wall === 'brick' ? t.brick : h.wall === 'wood' ? t.wood : t.stone;
  const tone = ROOFS[i % ROOFS.length]!;
  // 地基往下很深，東邊的山坡才不會懸空
  t.stone.box(0, -3.5, -D / 2, w + 0.1, 7.1, D + 0.1, { color: '#9a9284', ao: 0.5, noBottom: true });
  body.box(0, H / 2, -D / 2, w, H, D, { color: h.color, ao: 0.72, along: h.wall === 'wood', noBottom: true });
  // 石階升到哪：低於它的窗戶、門不畫
  const rise = (x: number) => heightAt(mid + up * x) - y;
  const trim = h.tea?.dark ?? (h.wall === 'wood' ? '#4a3324' : '#5f4632');

  for (let n = 0; n < h.floors; n += 1) {
    const base = n * FLOOR;
    // 窗戶一格一格排
    const count = Math.max(2, Math.round(w / (h.tea ? 1.25 : 1.9)));
    const step = (w - 0.5) / count;
    for (let k = 0; k < count; k += 1) {
      const x = -w / 2 + 0.25 + (k + 0.5) * step;
      const cy = base + 1.55;
      const ww = h.tea ? step - 0.12 : Math.min(1.25, step - 0.4);
      const hh = h.tea ? 1.55 : 1.15;
      if (cy - hh / 2 < rise(x) + 0.35) {
        // 一樓平地那邊放門
        if (n === 0 && rise(x) < 0.55) {
          t.window(x, rise(x) + 1.02, 0.045, 0.95, 1.95, 0);
          t.wood.box(x, rise(x) + 2.06, 0.05, 1.12, 0.12, 0.12, { color: trim });
          for (const s of [-1, 1]) t.wood.box(x + s * 0.53, rise(x) + 1.02, 0.05, 0.1, 2.0, 0.12, { color: trim });
        }
        continue;
      }
      t.window(x, cy, 0.03, ww, hh, Math.floor(r() * WINDOWS));
      t.wood.box(x, cy + hh / 2 + 0.05, 0.04, ww + 0.16, 0.1, 0.12, { color: trim });
      t.wood.box(x, cy - hh / 2 - 0.05, 0.06, ww + 0.22, 0.09, 0.18, { color: trim });
      for (const s of [-1, 1]) t.wood.box(x + s * (ww / 2 + 0.04), cy, 0.04, 0.09, hh, 0.12, { color: trim });
      // 窗台的花
      if (!h.tea && r() < 0.5) for (let q = 0; q < 4; q += 1) t.wood.box(x - 0.36 + q * 0.24, cy - hh / 2 + 0.06, 0.16, 0.16, 0.16, 0.14, { color: pick(['#d8483a', '#f0a0b4', '#5f8a44', '#7aa250', '#f2c14e'], r()) });
    }
    if (h.tea) {
      // 木柱、樓板、陽台
      for (let k = 0; k <= count; k += 1) t.wood.box(-w / 2 + 0.25 + k * step, base + FLOOR / 2, 0.06, 0.14, FLOOR, 0.16, { color: h.tea.dark });
      t.wood.box(0, base + FLOOR - 0.1, 0.05, w + 0.1, 0.24, 0.24, { color: h.tea.dark, along: true });
      if (n > 0) {
        const out = 0.62;
        t.wood.box(0, base + 0.02, out / 2, w + 0.1, 0.12, out, { color: '#7a5438', along: true, ao: 0.7 });
        t.wood.box(0, base + 0.92, out, w + 0.1, 0.09, 0.09, { color: h.tea.dark, along: true });
        t.wood.box(0, base + 0.34, out, w + 0.1, 0.06, 0.06, { color: h.tea.dark, along: true });
        const bars = Math.round(w / 0.34);
        for (let k = 0; k <= bars; k += 1) t.wood.box(-w / 2 + (k / bars) * w, base + 0.5, out, 0.05, 0.84, 0.05, { color: k % 4 ? '#8a5f40' : h.tea.dark });
      }
      // 每層屋簷下一排燈籠
      const ey = base + FLOOR + 0.02;
      if (n < h.floors - 1) t.eave(w, ey + 0.06, 0.1, 0.72, tone);
      const ln = Math.round(w / 0.86);
      for (let k = 0; k < ln; k += 1) {
        const x = -w / 2 + ((k + 0.5) / ln) * w;
        if (base + 2.1 > rise(x) + 1.9) t.redLantern(x, base + FLOOR - 0.5, 0.66, 1);
      }
      for (const q of [-0.28, 0.28]) { const v = t.world(q * w, base + FLOOR - 0.5, 0.9); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.15 }); }
    }
  }
  if (!h.tea) {
    // 一樓的遮雨棚：條紋布，或一片小屋簷
    const ay = Math.max(2.45, rise((up * w) / 2) + 2.05);
    if (h.awning && ay < H - 0.2) {
      const n = Math.round(w / 0.32);
      for (let k = 0; k < n; k += 1) {
        const x0 = -w / 2 + (k / n) * w;
        const x1 = -w / 2 + ((k + 1) / n) * w;
        const c = h.awning[k % 2]!;
        t.wood.quad([[x0, ay - 0.34, 0.8], [x1, ay - 0.34, 0.8], [x1, ay, 0.02], [x0, ay, 0.02]], [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]], [c], [1]);
        t.wood.quad([[x1, ay - 0.36, 0.8], [x0, ay - 0.36, 0.8], [x0, ay - 0.02, 0.02], [x1, ay - 0.02, 0.02]], [[0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2]], [c], [0.6]);
        t.wood.box((x0 + x1) / 2, ay - 0.42, 0.8, x1 - x0, 0.15, 0.02, { color: c });
      }
    } else if (ay < H - 0.1) t.eave(w, ay, 0.02, 0.6, tone);
    if (h.wide !== undefined && ay + 0.75 < H) t.wideSign(up * -0.15 * w, ay + 0.42, 0.12, 2.1, h.wide);
    // 門口兩顆燈籠
    for (const s of [-1, 1]) { const x = s * (w / 2 - 0.45); if (ay - 0.55 > rise(x) + 1.75) t.redLantern(x, ay - 0.55, 0.62, 0.92); }
  } else {
    t.wideSign(0, 2 * FLOOR + 0.5, 0.74, 3, h.tea.name);
  }
  if (h.tall !== undefined) {
    const x = -up * (w / 2 - 0.35);
    t.tallSign(x, Math.max(3.25, Math.min(H - 0.8, 3.75)), h.tea ? 0.62 : 0.02, h.tea ? 1.9 : 1.6, h.tall);
  }
  // 街口那兩棟：面對廣場的側牆也有窗、燈籠
  if (h.s0 === 7) {
    const at0 = t.m.clone();
    const turn = new Matrix4().makeRotationY(-up * (Math.PI / 2)).setPosition(-up * (w / 2), 0, -D / 2);
    for (const g of [t.wood, t.glass, t.lantern, t.sign, t.roof]) g.m.copy(at0).multiply(turn);
    for (let n = 0; n < h.floors; n += 1) for (const x of [-1.45, 0, 1.45]) {
      const cy = n * FLOOR + 1.6;
      t.window(x, cy, 0.03, 1.1, 1.2, (n + (x > 0 ? 1 : x < 0 ? 3 : 0)) % WINDOWS);
      for (const q of [-1, 1]) { t.wood.box(x, cy + q * 0.65, 0.05, 1.3, 0.1, 0.14, { color: trim }); t.wood.box(x + q * 0.6, cy, 0.05, 0.1, 1.2, 0.12, { color: trim }); }
    }
    t.eave(D - 0.3, FLOOR + 0.28, 0.02, 0.8, tone);
    for (const x of [-1.9, -0.95, 0, 0.95, 1.9]) t.redLantern(x, FLOOR - 0.38, 0.74, 1);
    const v = t.world(0, FLOOR - 0.6, 1.1);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.5 });
    for (const g of [t.wood, t.glass, t.lantern, t.sign, t.roof]) g.m.copy(at0);
  }
  t.gable(w, D, H, 1.15 + (i % 3) * 0.16, 0.5, tone, body, h.color);
  // 屋頂的不鏽鋼水塔
  if (h.tank) {
    const [x, z] = [w * 0.22 * (i % 2 ? 1 : -1), -D * 0.72];
    for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] as const) t.wood.box(x + a, H + 0.8, z + b, 0.07, 1.4, 0.07, { color: '#7a8088' });
    t.stone.cyl(x, H + 1.45, z, 0.62, 0.62, 1.15, 12, '#dfe6ec', 0.85);
    t.stone.cyl(x, H + 2.6, z, 0.62, 0.12, 0.24, 12, '#eef3f6');
  }
}

export function buildHouses(t: Town, r: () => number, lampsAt: Lamp[]): void {
  HOUSES.forEach((h, i) => house(t, h, i, r, lampsAt));
}

// ── 石階：濕濕的石板，兩邊水溝蓋、扶手 ──
export function stairs(g: Geo, wood: Geo): void {
  const r = seeded(512);
  const tones = ['#8f8a84', '#827d78', '#9b958c', '#77736f', '#88837a'];
  const D = 0.42;
  for (let s = -7; s < LENGTH + 0.4; s += D) {
    const f = frameAt(s + D / 2);
    const y = heightAt(s + D / 2);
    const half = halfWidth(s) + 0.12;
    g.at(f.x, y, f.z, Math.atan2(-f.tx, -f.tz));
    let x = -half;
    while (x < half - 0.05) {
      let w = 0.6 + r() * 0.75;
      if (half - (x + w) < 0.45) w = half - x;
      g.box(x + w / 2, -0.2 + r() * 0.012, 0, w - 0.02, 0.42, D - 0.01 + (s > 60 ? 0.04 : 0), { color: tones[Math.floor(r() * tones.length)]!, ao: 0.55, noBottom: true });
      x += w;
    }
  }
  // 中間的鐵扶手（平台的地方斷開）
  const rail: [number, number][] = [[7.5, 14.6], [17.8, 24.4], [31.4, 39.4], [45.2, 53.4]];
  for (const [a, b] of rail) {
    const side = 1.72;
    for (let s = a; s < b; s += 1.3) {
      const q = toWorld(s, side);
      const f = frameAt(s);
      wood.at(q.x, heightAt(s), q.z, Math.atan2(-f.tx, -f.tz));
      wood.cyl(0, 0, 0, 0.03, 0.03, 0.88, 6, '#4f6a5c');
      if (s + 1.3 < b) {
        const n = toWorld(s + 1.3, side);
        const d = new Vector3(n.x - q.x, heightAt(s + 1.3) - heightAt(s), n.z - q.z);
        const len = d.length();
        wood.at(q.x, heightAt(s) + 0.88, q.z, Math.atan2(d.x, d.z), Math.acos(d.y / len));
        wood.cyl(0, 0, 0, 0.032, 0.032, len, 6, '#5b7a6a');
      }
    }
  }
}

// ── 紅燈籠一串一串拉過石階 ──
function string(t: Town, a: Vector3, b: Vector3, sag: number, n: number, lampsAt: Lamp[], light: boolean): void {
  const at = (k: number) => new Vector3().lerpVectors(a, b, k).add(new Vector3(0, -Math.sin(k * Math.PI) * sag, 0));
  t.at(0, 0, 0);
  const SEG = 10;
  for (let i = 0; i < SEG; i += 1) {
    const [p, q] = [at(i / SEG), at((i + 1) / SEG)];
    const d = q.clone().sub(p);
    const len = d.length();
    t.wood.at(p.x, p.y, p.z, Math.atan2(d.x, d.z), Math.acos(d.y / len));
    t.wood.cyl(0, 0, 0, 0.012, 0.012, len, 4, BLACK);
  }
  t.at(0, 0, 0);
  for (let i = 0; i < n; i += 1) {
    const p = at((i + 0.5) / n);
    t.redLantern(p.x, p.y - 0.22, p.z, 1);
  }
  if (light) { const p = at(0.5); lampsAt.push({ x: p.x, y: p.y - 0.5, z: p.z, r: 1.5 }); }
}
export function lanternStrings(t: Town, lampsAt: Lamp[]): void {
  let i = 0;
  for (let s = WALLS.from + 1.6; s < WALLS.to; s += 2.35) {
    const y = heightAt(s) + 3.75 + (i % 3) * 0.16;
    const l = toWorld(s - 0.35 + (i % 2) * 0.7, -2.05);
    const open = s > TERRACE.from && s < TERRACE.to;
    const q = toWorld(s + 0.35 - (i % 2) * 0.7, open ? 2.35 : 2.05);
    string(t, new Vector3(l.x, y, l.z), new Vector3(q.x, y - 0.1, q.z), 0.42, 5, lampsAt, true);
    if (open) {
      t.at(q.x, heightAt(s), q.z);
      t.wood.cyl(0, 0, 0, 0.06, 0.05, 3.75 + (i % 3) * 0.16, 7, '#4a3324');
    }
    i += 1;
  }
}

// ── 街口的牌樓、盆栽、電線杆、貓 ──
export function streetThings(t: Town, solid: { x: number; z: number; r: number }[], plants: Plants, r: () => number): void {
  // 「豎崎路」木牌橫在石階起點
  {
    const f = frameAt(6.2);
    t.at(f.x, heightAt(6.2), f.z, Math.atan2(-f.tx, -f.tz));
    for (const s of [-1, 1]) {
      t.stone.box(s * 2.5, 0.25, 0, 0.55, 0.6, 0.55, { color: '#9a9284', ao: 0.6 });
      t.wood.box(s * 2.5, 2.2, 0, 0.26, 3.6, 0.26, { color: '#5a3a28' });
      t.redLantern(s * 1.95, 3.05, 0.1, 1.25);
      solid.push({ ...toWorld(6.2, s * 2.5), r: 0.45 });
    }
    t.wood.box(0, 3.72, 0, 6, 0.24, 0.3, { color: '#5a3a28', along: true });
    t.wood.box(0, 4.5, 0, 5.4, 0.16, 0.26, { color: '#5a3a28', along: true });
    t.wideSign(0, 4.12, 0.12, 2.35, 2);
    t.eave(6.1, 4.95, -0.02, 0.62, '#4e4e58');
    t.at(f.x, heightAt(6.2), f.z, Math.atan2(-f.tx, -f.tz) + Math.PI);
    t.eave(6.1, 4.95, -0.02, 0.62, '#4e4e58');
  }
  // 牆腳的盆栽
  for (const [s, lat] of [[9, -1.78], [13.4, -1.8], [16.2, 1.78], [16.6, -1.8], [19, -1.8], [24.9, -1.75], [30.6, -1.75], [35.4, -1.8], [40.6, 1.76], [43.8, 1.76], [43.6, -1.78], [48, -1.8], [53.4, -1.8], [55.6, 1.7], [55.8, -1.7]] as [number, number][]) {
    const q = toWorld(s, lat);
    const y = heightAt(s);
    t.at(q.x, y, q.z, r() * 3);
    const k = 0.75 + r() * 0.5;
    t.brick.cyl(0, -0.05, 0, 0.15 * k, 0.21 * k, 0.36 * k, 9, pick(['#c8704a', '#a85a3c', '#7a8a94', '#d8c8a8'], r()), 0.7, '#4a3a2c');
    blob(r() < 0.2 ? plants.maple : plants.green, { x: q.x, y: y + 0.36 * k + 0.2, z: q.z, rx: 0.26 * k, ry: 0.28 * k, n: 11, size: 0.4 * k, tones: ['#ffffff', '#eaffd8', '#d8f0c8'] }, r, 0.5);
  }
  // 電線杆和電線（東邊）
  const poles = [18.2, 38.4, 56.2].map((s) => { const q = toWorld(s, 2.35); return new Vector3(q.x, heightAt(s), q.z); });
  poles.forEach((p) => {
    t.at(p.x, p.y, p.z);
    t.stone.cyl(0, -0.5, 0, 0.15, 0.1, 9, 8, '#b8b4ac');
    for (const y of [7.4, 8]) t.wood.box(0, y, 0, 1.5, 0.09, 0.09, { color: '#6a665e' });
    for (const y of [7.4, 8]) for (const x of [-0.65, 0, 0.65]) t.stone.cyl(x, y + 0.04, 0, 0.04, 0.05, 0.13, 6, '#e8e4dc');
    t.stone.cyl(0.32, 5.9, 0, 0.2, 0.2, 0.6, 8, '#8e9498', 1, '#a2a8ac');
  });
  for (let k = 0; k + 1 < poles.length; k += 1) for (const x of [-0.65, 0, 0.65]) for (const h of [7.55, 8.15]) {
    const [a, b] = [poles[k]!, poles[k + 1]!];
    for (let i = 0; i < 12; i += 1) {
      const pt = (u: number) => new Vector3().lerpVectors(a, b, u).add(new Vector3(x, h - Math.sin(u * Math.PI) * 0.75, 0));
      const d = pt((i + 1) / 12).sub(pt(i / 12));
      const p = pt(i / 12);
      const len = d.length();
      t.wood.at(p.x, p.y, p.z, Math.atan2(d.x, d.z), Math.acos(d.y / len));
      t.wood.cyl(0, 0, 0, 0.014, 0.014, len, 3, BLACK);
    }
  }
}

// 坐著的貓（小方塊）：side 朝哪邊
export function cat(g: Geo, x: number, y: number, z: number, ry: number, coat: readonly [string, string, string]): void {
  g.at(x, y, z, ry);
  const [base, patch, belly] = coat;
  const e = (px0: number, py: number, pz: number, c: V3, s: V3) => ((px0 - c[0]) / s[0]) ** 2 + ((py - c[1]) / s[1]) ** 2 + ((pz - c[2]) / s[2]) ** 2 < 1;
  const size = 0.024;
  g.voxels([13, 21, 19], size, [-6.5 * size, 0, -0.26], (vx, vy, vz) => {
    const ax = Math.abs(vx);
    if (ax > 0.02 && ax < 0.055 && Math.abs(vy - 0.345) < 0.016 && vz > 0.11) return '#2b2a22';
    if (ax < 0.014 && Math.abs(vy - 0.318) < 0.013 && vz > 0.12) return '#e89a94';
    if (e(vx, vy, vz, [0, 0.34, 0.06], [0.095, 0.08, 0.085])) return vy > 0.36 && vx > 0 ? patch : vy < 0.32 ? belly : base;
    if (vy > 0.39 && vy < 0.46 && Math.abs(ax - 0.06) < 0.034 * (1 - (vy - 0.39) / 0.08) + 0.006 && Math.abs(vz - 0.05) < 0.026) return vx > 0 ? patch : base;
    if (e(vx, vy, vz, [0, 0.17, 0.02], [0.085, 0.16, 0.095])) return vz > 0.07 ? belly : base;
    if (e(vx, vy, vz, [0, 0.1, -0.07], [0.11, 0.115, 0.125])) return vx > 0.02 ? patch : base;
    if (vy < 0.2 && Math.hypot(ax - 0.045, vz - 0.09) < 0.028) return belly;
    if (vy < 0.05 && vz < 0.02 && Math.hypot(vx - 0.12, vz + 0.08) < 0.05) return patch;
    return null;
  });
}

// ── 欄杆：沿著一段路的旁邊 ──
export function fence(t: Town, pts: Vector3[]): void {
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const d = b.clone().sub(a);
    const len = d.length();
    const n = Math.max(1, Math.round(len / 1.4));
    for (let k = 0; k <= n; k += 1) {
      const p = a.clone().addScaledVector(d, k / n);
      t.at(p.x, p.y, p.z, Math.atan2(d.x, d.z));
      t.stone.box(0, 0.42, 0, 0.2, 1.05, 0.2, { color: '#b5ad9c', ao: 0.7, top: '#c8c1b2' });
    }
    for (const y of [0.42, 0.82]) {
      t.wood.at(a.x, a.y + y, a.z, Math.atan2(d.x, d.z), Math.acos(d.y / len));
      t.wood.cyl(0, 0, 0, 0.05, 0.05, len, 7, '#7a5438');
    }
  }
}
// 石椅：面朝 +z，坐兩個人
export function stoneBench(t: Town): void {
  t.stone.box(0, 0.43, 0, 1.9, 0.13, 0.56, { color: '#c4bcab' });
  for (const s of [-1, 1]) t.stone.box(s * 0.7, 0.18, 0, 0.26, 0.42, 0.46, { color: '#a39b8a', ao: 0.6 });
}

// ── 山坡：芒草、樹叢、遠一點的山屋 ──
export function hillside(t: Town, p: Plants, r: () => number, solid: { x: number; z: number; r: number }[]): void {
  const taken = [...solid];
  // 房子佔的地方不長草
  const inHouse = (x: number, z: number, pad: number) => {
    const n = nearest(x, z);
    const d = Math.abs(n.lat);
    if (n.s < WALLS.from - 0.5 || n.s > WALLS.to + 0.5) return false;
    if (n.lat > 0 && n.s > TERRACE.from - 0.4 && n.s < TERRACE.to + 0.4) return d < 5.4 + pad;
    return d < 8.9 + pad;
  };
  // 遠近散落的小房子：只有牆、黑屋頂、亮著的窗
  for (let i = 0; i < 90; i += 1) {
    const x = -36 + r() * 78;
    const z = 34 - r() * 96;
    const n = nearest(x, z);
    if (n.dist < 13 || n.dist > 40 || inHouse(x, z, 4) || taken.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + 4.2) ** 2)) continue;
    // 觀景台前面看海的方向留空
    if (n.s > 60 && x > 22) continue;
    const y = groundAt(x, z, n);
    if (y < SEA_Y + 6) continue;
    const [w, d, fl] = [3.6 + r() * 2.4, 3.4 + r() * 1.6, r() < 0.45 ? 2 : 1];
    const H = fl * 2.5;
    const ry = (r() < 0.5 ? Math.PI / 2 : 0.15) + r() * 0.5;
    t.at(x, y + 0.4, z, ry);
    const wall = pick(['#d8ccb0', '#b0624a', '#a89e88', '#7c5840', '#c9bfa6'], r());
    t.stone.box(0, H / 2 - 2, -d / 2, w, H + 4, d, { color: wall, ao: 0.6, noBottom: true });
    t.gable(w, d, H, 1, 0.35, ROOFS[i % 4]!, t.stone, wall);
    for (let k = 0; k < fl; k += 1) for (const wx of [-0.24, 0.24]) if (r() < 0.8) t.window(wx * w, 1.4 + k * 2.5, 0.03, 0.95, 0.95, Math.floor(r() * WINDOWS));
    t.at(x, y + 0.4, z, ry);
    t.m.multiply(new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -d));
    t.glass.m.copy(t.m);
    for (const wx of [-0.24, 0.24]) if (r() < 0.7) t.window(wx * w, 1.4, 0.03, 0.95, 0.95, Math.floor(r() * WINDOWS));
    taken.push({ x, z, r: 3.4 });
  }
  const tones = ['#ffffff', '#ecffdc', '#d8ecc8', '#c4deb8'];
  for (let i = 0; i < 900; i += 1) {
    const x = -42 + r() * 92;
    const z = 40 - r() * 112;
    const n = nearest(x, z);
    const rad = 0.6 + r() * 1.3;
    if (n.dist < halfWidth(n.s) + 0.7 + rad || inHouse(x, z, rad * 0.5) || taken.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + rad * 0.7) ** 2)) continue;
    // 觀景台前面不要長太高擋住海
    const low = n.s > 58 && n.lat > -3 && n.dist < 14;
    const k = low ? 0.55 : 1;
    const y = groundAt(x, z, n);
    if (y < SEA_Y + 1) continue;
    blob(p.green, { x, y: y + rad * 0.4 * k, z, rx: rad * k, ry: rad * 0.8 * k, n: 13, size: rad * 1.35 * k, tones }, r, 0.55);
  }
  // 芒草
  for (let i = 0; i < 1100; i += 1) {
    const s = 54 + r() * (LENGTH - 48);
    const q = r() < 0.6 ? toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.4 + r() * 6)) : { x: -30 + r() * 66, z: 32 - r() * 96 };
    const n = nearest(q.x, q.z);
    if (n.dist < halfWidth(n.s) + 0.35 || inHouse(q.x, q.z, 0) || taken.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < k.r)) continue;
    const y = groundAt(q.x, q.z, n) - 0.05;
    const w = 0.5 + r() * 0.45;
    tuft(p.grass, r, q.x, y, q.z, w, 0.35 + r() * 0.5, pick(['#ffffff', '#fff2cc', '#f0e2b8', '#e0ecc4'], r()), 2);
  }
}
