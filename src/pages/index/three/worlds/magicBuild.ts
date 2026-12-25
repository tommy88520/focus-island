// 魔法世界（浮空書院）的造型：大書塔（外牆、裡面一圈圈的書牆）、三家店、星光大樹、星象儀、傳送陣、占卜亭、星空露台、吊橋、浮空島。
// 顏色、名字照 2D 的 pixel/magicArt.ts。
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { archShape, bookPile, closedBook, COVERS, Form, FormBag, GILT, moonShape, PAPER, starShape, type V3 } from '../books';
import { blob, tuft, type Lamp } from '../build';
import { Geo } from '../geo';
import { noise } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { BRIDGE, DECK, DOOR, deckAt, doorTop, edge, ISLET, MAIN, nearest, ORRERY, pavedAt, PORTAL, rimAt, rimOf, TOWER, topAt, TREAD, type Isle } from './magicPath';

type Rand = () => number;
export interface Glow extends Lamp { hue?: string }
export const STONE = { hi: '#f5ecdd', light: '#e6d9c6', base: '#d8c9b1', mid: '#bfae92', dark: '#a99a84' };
export const LILAC = { hi: '#efe8f5', light: '#d9cfe4', base: '#bab2cc', mid: '#9d92bc', dark: '#6e6490' };
export const GOLD = { hi: '#f3d98a', light: '#e8c25a', base: '#d9b65a', dark: '#a07a30' };
export const WOOD = { hi: '#c08552', light: '#a8703f', base: '#8a5a3a', dark: '#5a3624' };
const NAVY = '#2c2350';
const IRON = '#2e2a40';
export const CYAN = '#9fe6ff';
export const VIOLET = '#c9b4ff';

// ═══ 貼圖 ═══
// 塔的石磚（接近白，顏色用頂點色乘）：128 px = 4 公尺
export const ashlarTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#f2ede6', 0, 0, 128, 128);
  for (let y = 0, row = 0; y < 128; y += 16, row += 1) for (let x = (row % 2) * 16; x < 128 + 16; x += 32) {
    const k = r();
    px(c, k < 0.25 ? '#e6dfd6' : k < 0.5 ? '#fbf8f3' : k < 0.62 ? '#eadfd8' : '#f2ede6', x % 128, y, 32, 16);
    if (x + 32 > 128) px(c, '#f2ede6', 0, y, (x + 32) % 128, 16);
    for (let i = 0; i < 9; i += 1) px(c, pick(['#ddd4ca', '#ffffff', '#e4dbd2'], r()), Math.floor(x + r() * 28) % 128, y + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
    px(c, '#c9bdb0', x % 128, y, 1, 16);
    px(c, '#ffffff', (x + 1) % 128, y + 1, 1, 14);
    px(c, '#c9bdb0', x % 128, y + 15, 32, 1);
    if (x + 32 > 128) px(c, '#c9bdb0', 0, y + 15, (x + 32) % 128, 1);
    px(c, '#ffffff', x % 128, y, 31, 1);
  }
}, 311));
// 魚鱗瓦
export const scaleTexture = () => tile(paint(48, 48, (c, r) => {
  px(c, '#cfc8e4', 0, 0, 48, 48);
  for (let row = 0; row < 6; row += 1) for (let k = -1; k < 7; k += 1) {
    const x = k * 8 + (row % 2) * 4;
    const y = row * 8;
    const tone = pick(['#f4f0ff', '#e6e0f6', '#ffffff', '#dad2ee'], r());
    for (let j = 0; j < 8; j += 1) { const w = j < 4 ? 8 : j < 6 ? 6 : j < 7 ? 4 : 2; for (const ox of [-48, 0, 48]) px(c, j > 5 ? '#b0a6d0' : tone, x + (8 - w) / 2 + ox, y + j, w, 1); }
    for (const ox of [-48, 0, 48]) { px(c, '#8c82b4', x + ox, y, 1, 5); px(c, '#ffffff', x + 2 + ox, y + 1, 3, 1); }
  }
}, 312));
// 木板牆、木地板：直的一片片
export const plankTexture = () => tile(paint(64, 64, (c, r) => {
  for (let x = 0; x < 64; x += 8) {
    px(c, pick(['#f4eee8', '#e6ddd4', '#fffaf4', '#ded4ca'], r()), x, 0, 8, 64);
    px(c, '#a2968c', x, 0, 1, 64);
    px(c, '#ffffff', x + 1, 0, 1, 64);
    for (let i = 0; i < 7; i += 1) px(c, pick(['#cfc3b8', '#fffdfa', '#d8ccc0'], r()), x + 2 + Math.floor(r() * 5), Math.floor(r() * 56), 1, 5 + Math.floor(r() * 10));
    const y = Math.floor(r() * 60);
    px(c, '#a2968c', x, y, 8, 1);
    px(c, '#8a7e74', x + 2, y + 2, 1, 1);
    px(c, '#8a7e74', x + 6, y + 2, 1, 1);
  }
}, 313));
export const cliffTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#e8e2f2', 0, 0, 64, 64);
  for (let i = 0; i < 130; i += 1) px(c, pick(['#c4bad8', '#fbf8ff', '#d4cae6', '#a89cc4'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 4 + Math.floor(r() * 16), 1 + Math.floor(r() * 2));
  for (let i = 0; i < 14; i += 1) { let x = r() * 64; let y = r() * 64; for (let k = 0; k < 11; k += 1) { px(c, '#8a7eaa', Math.floor(x) % 64, Math.floor(y) % 64, 1, 2); x = (x + r() * 3 - 1 + 64) % 64; y = (y + 1.6) % 64; } }
}, 314));
// 草地：藍綠色，一點一點小花
export const meadowTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#5c9a7e', 0, 0, 128, 128);
  for (let i = 0; i < 60; i += 1) { const [x, y] = [r() * 128, r() * 128]; const tone = pick(['#548f74', '#67a688', '#4e8a6e'], r()); for (let k = 0; k < 70; k += 1) px(c, tone, Math.floor(x + (r() + r() - 1) * 16 + 128) % 128, Math.floor(y + (r() + r() - 1) * 13 + 128) % 128, 2, 1); }
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#6cad8c', '#4e8a6e', '#7cbe9a', '#478266'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 2);
  for (let i = 0; i < 34; i += 1) { const [x, y, q] = [Math.floor(r() * 124) + 1, Math.floor(r() * 124) + 1, pick(['#f7a8c8', '#a8d8f7', '#f7e08a', '#fdf6ff', '#c9a8f7'], r())]; px(c, q, x - 1, y, 3, 1); px(c, q, x, y - 1, 1, 3); }
}, 315));
// 廣場的石板：淡紫灰，大小不一，偶爾一塊金色的小星星
export const pavingTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#8d82a8', 0, 0, 128, 128);
  for (let row = 0; row < 8; row += 1) {
    let x = Math.floor(r() * 12);
    const from = x;
    while (x < 128 + from - 8) {
      const w = Math.min(128 + from - x, 13 + Math.floor(r() * 12));
      const tone = pick(['#d9cfe4', '#cdc2da', '#e4dcec', '#c4b8d4', '#d6c8d8'], r());
      for (const ox of [0, -128]) {
        px(c, tone, x + 1 + ox, row * 16 + 1, w - 2, 14);
        px(c, '#f4eefa', x + 1 + ox, row * 16 + 1, w - 2, 1);
        px(c, '#a99bbd', x + 1 + ox, row * 16 + 14, w - 2, 1);
        for (let i = 0; i < 5; i += 1) px(c, pick(['#bcb0cc', '#f0e8f6'], r()), x + 3 + ox + Math.floor(r() * (w - 6)), row * 16 + 3 + Math.floor(r() * 10), 2, 1);
      }
      if (r() < 0.09) { const [sx, sy] = [(x + Math.floor(w / 2)) % 128, row * 16 + 7]; px(c, '#d9b65a', sx - 3, sy, 7, 1); px(c, '#d9b65a', sx, sy - 3, 1, 7); px(c, '#fff0b0', sx - 1, sy - 1, 3, 3); }
      x += w;
    }
  }
}, 316));
// 會發光的葉子、花、草
export const starLeafTexture = () => cutout(paint(32, 32, (c, r) => {
  const tones = ['#285a64', '#2e6a70', '#3a7e7e', '#3f8a86', '#4c9c92', '#5fb0a0'];
  for (let i = 0; i < 88; i += 1) { const a = r() * 6.283; const d = Math.sqrt(r()) * 13; const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d * 0.92)]; px(c, pick(tones, Math.min(0.99, (i / 88) * 0.8 + r() * 0.2)), x, y, 3, 2); px(c, pick(tones, r()), x + 1, y + 2, 1, 1); }
  for (let i = 0; i < 7; i += 1) px(c, r() < 0.65 ? '#9ff0e0' : '#ffd6f2', Math.floor(5 + r() * 22), Math.floor(5 + r() * 22), 2, 1);
}, 317));
export const bushTexture = () => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 90; i += 1) { const a = r() * 6.283; const d = Math.sqrt(r()) * 13; px(c, pick(['#2e6a60', '#3f8a7a', '#4c9c88', '#64b49a', '#35756a'], Math.min(0.99, (i / 90) * 0.7 + r() * 0.3)), Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d), 3, 2); }
  for (let i = 0; i < 9; i += 1) { const [x, y, q] = [Math.floor(5 + r() * 21), Math.floor(5 + r() * 21), r() < 0.5 ? '#ffbef0' : '#bef0ff']; px(c, q, x, y, 2, 2); px(c, '#ffffff', x, y, 1, 1); }
}, 318));
export const bladeTexture = () => cutout(paint(24, 16, (c, r) => {
  for (let i = 0; i < 24; i += 1) { const [h, lean, q] = [5 + Math.floor(r() * 10), r() * 4 - 2, pick(['#4e8a6e', '#6cad8c', '#8cd2aa', '#3f7a5e', '#9fe8c0'], r())]; for (let k = 0; k < h; k += 1) px(c, q, Math.round(i + (lean * k * k) / 160), 15 - k); }
}, 319));
// 五種小花，一排
export const flowerTexture = () => cutout(paint(80, 24, (c, r) => {
  ['#f7a8c8', '#a8d8f7', '#f7e08a', '#fdf6ff', '#c9a8f7'].forEach((q, i) => {
    for (const [x, h] of [[4, 15], [8, 19], [12, 13]] as const) {
      const cx = i * 16 + x;
      px(c, '#3f7a5e', cx, 24 - h, 1, h);
      px(c, '#5c9a7e', cx - 1, 24 - Math.floor(h * 0.45), 1, 3);
      px(c, q, cx - 2, 23 - h, 5, 2);
      px(c, q, cx - 1, 22 - h, 3, 4);
      px(c, r() < 0.5 ? '#fff4c0' : '#ffffff', cx, 23 - h, 1, 1);
    }
  });
}, 320));
const smoothTex = (t: Texture): Texture => { t.magFilter = LinearFilter; return t; };
export const softTexture = () => smoothTex(cutout(paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.25, 0.62], [0.55, 0.22], [1, 0]] as const) g.addColorStop(k, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, 1)));
const line = (c: CanvasRenderingContext2D, color: string, w: number, pts: readonly (readonly [number, number])[], close = false) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.stroke(); };
const circle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | null, stroke?: string, w = 1) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } };
const starPath = (c: CanvasRenderingContext2D, x: number, y: number, r: number, inner: number, n: number, rot: number, fill: string) => { c.fillStyle = fill; c.beginPath(); for (let k = 0; k < n * 2; k += 1) { const a = rot + (k / (n * 2)) * Math.PI * 2 - Math.PI / 2; const q = k % 2 ? inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
const discMap = (canvas: HTMLCanvasElement): Texture => { const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.magFilter = NearestFilter; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
// 星象儀廣場的星座地磚
export const constellationTexture = () => discMap(paint(384, 384, (c, r) => {
  const R = 192;
  circle(c, R, R, R, '#8c7040');
  circle(c, R, R, R - 3, '#d9b65a');
  const g = c.createRadialGradient(R, R, 8, R, R, R);
  g.addColorStop(0, '#3c4a8c');
  g.addColorStop(1, '#1c2350');
  circle(c, R, R, R - 11, null);
  c.fillStyle = g;
  c.fill();
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.283; line(c, 'rgba(120,136,210,0.2)', 1, [[R, R], [R + Math.cos(a) * 180, R + Math.sin(a) * 180]]); }
  for (const q of [60, 100, 140]) circle(c, R, R, q, null, 'rgba(120,136,210,0.22)', 1);
  circle(c, R, R, R - 30, null, 'rgba(217,182,90,0.85)', 2);
  for (let k = 0; k < 24; k += 1) { const a = (k / 24) * 6.283; const [x, y] = [R + Math.cos(a) * (R - 20), R + Math.sin(a) * (R - 20)]; if (k % 3 === 0) circle(c, x, y, 4, '#e8c870'); else if (k % 3 === 1) { px(c, '#e8c870', x - 4, y - 1, 9, 3); px(c, '#e8c870', x - 1, y - 4, 3, 9); } else { px(c, '#e8c870', x - 4, y - 4, 3, 3); px(c, '#e8c870', x + 2, y - 4, 3, 3); px(c, '#e8c870', x - 1, y + 1, 3, 3); } }
  // 四組自己編的星座：跟 2D 一樣
  const groups = [[[-40, -22], [-30, -28], [-20, -24], [-14, -14], [-24, -8]], [[18, -30], [30, -24], [40, -26], [46, -16]], [[-46, 6], [-36, 14], [-26, 10], [-22, 22]], [[22, 16], [32, 8], [42, 14], [36, 24], [24, 26]]];
  for (const q of groups) { const p = q.map(([x, y]): [number, number] => [R + x! * 2.75, R + y! * 3.1]); line(c, 'rgba(232,200,112,0.75)', 2, p); for (const [x, y] of p) starPath(c, x, y, 7, 2.4, 4, 0, '#fff2b8'); }
  for (let i = 0; i < 130; i += 1) { const [a, d] = [r() * 6.283, Math.sqrt(r()) * 150]; px(c, 'rgba(255,255,255,0.6)', Math.floor(R + Math.cos(a) * d), Math.floor(R + Math.sin(a) * d), 1 + Math.floor(r() * 2), 1); }
  starPath(c, R, R, 54, 15, 4, Math.PI / 4, 'rgba(180,140,60,0.9)');
  starPath(c, R, R, 74, 17, 4, 0, '#e8c870');
}, 31));
// 塔裡的地板：米白和淡紫的石板、金線、中間一顆八角星；順著路的一條地毯
export const hallFloorTexture = () => discMap(paint(512, 512, (c, r) => {
  const R = 256;
  px(c, '#cbbfd4', 0, 0, 512, 512);
  for (let ring = 0; ring < 9; ring += 1) {
    const [r0, r1] = [ring * 28.5, (ring + 1) * 28.5];
    const n = Math.max(8, ring * 8);
    for (let k = 0; k < n; k += 1) {
      const [a0, a1] = [(k / n) * 6.2832, ((k + 1) / n) * 6.2832];
      c.beginPath(); c.arc(R, R, r1, a0, a1); c.arc(R, R, r0, a1, a0, true); c.closePath();
      c.fillStyle = (k + ring) % 2 ? pick(['#ece2d2', '#e4d8c6', '#f2eadc'], r()) : pick(['#b9a9cc', '#ae9dc4', '#c2b4d4'], r());
      c.fill();
      c.strokeStyle = '#8f80a4'; c.lineWidth = 1; c.stroke();
    }
  }
  for (const q of [114, 199.5]) circle(c, R, R, q, null, '#d9b65a', 4);
  circle(c, R, R, 250, null, '#6a4a2c', 12);
  // 地毯
  px(c, '#3a2f6e', R - 47, 0, 94, 512);
  for (let y = 0; y < 512; y += 2) for (const x of [R - 47, R + 46]) if (y % 4) px(c, '#2c2350', x, y, 1, 2);
  for (const x of [R - 42, R + 39]) px(c, '#d9b65a', x, 0, 3, 512);
  for (let y = 16; y < 512; y += 32) { if (Math.abs(y - R) < 84) continue; starPath(c, R, y, 8, 3, 4, 0, '#6a5ac0'); px(c, '#e8c25a', R - 1, y - 1, 3, 3); for (const x of [R - 26, R + 25]) { px(c, '#5648a0', x - 1, y + 14, 4, 4); px(c, '#5648a0', x, y + 12, 2, 8); } }
  circle(c, R, R, 72, '#2c2350', '#d9b65a', 4);
  starPath(c, R, R, 60, 24, 8, Math.PI / 8, '#8c7040');
  starPath(c, R, R, 64, 20, 8, 0, '#e8c25a');
  circle(c, R, R, 14, '#fff3c0', '#a07a30', 2);
}, 41));
// 傳送陣：外圈（轉的方向相反的兩層）
export const portalTexture = (inner: boolean) => discMap(paint(256, 256, (c) => {
  const R = 128;
  if (!inner) {
    circle(c, R, R, 122, null, '#c8f4ff', 5);
    circle(c, R, R, 100, null, '#a8ecff', 3);
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * 6.2832;
      c.save(); c.translate(R + Math.cos(a) * 111, R + Math.sin(a) * 111); c.rotate(a);
      px(c, '#e8fbff', -6, -2, k % 2 ? 12 : 5, 3);
      px(c, '#e8fbff', -2, -7, 3, k % 3 ? 14 : 6);
      if (k % 4 === 0) px(c, '#e8fbff', 3, 3, 3, 3);
      c.restore();
    }
    return;
  }
  for (let t = 0; t < 2; t += 1) line(c, '#d8c0ff', 4, Array.from({ length: 3 }, (_, k): [number, number] => { const a = t * Math.PI + (k / 3) * 6.2832; return [R + Math.cos(a) * 92, R + Math.sin(a) * 92]; }), true);
  circle(c, R, R, 44, null, '#d8c0ff', 3);
  starPath(c, R, R, 30, 9, 4, 0, '#f0fcff');
}, 1));
// 月亮：一格一格的，跟 2D 一樣的坑
export const moonTexture = () => cutout(paint(96, 96, (c) => {
  const disc = (x: number, y: number, q: number, color: string) => { for (let j = -q; j <= q; j += 1) { const w = Math.floor(Math.sqrt(q * q - j * j)); px(c, color, x - w, y + j, w * 2 + 1, 1); } };
  disc(48, 48, 46, '#fff4dc');
  c.globalCompositeOperation = 'source-atop';
  disc(57, 55, 40, '#f5e6c8');
  disc(44, 44, 36, '#fff4dc');
  for (const [dx, dy, q] of [[-16, -12, 9], [12, 9, 11], [-9, 20, 5], [20, -18, 6], [-26, 11, 4], [4, -27, 4], [28, 14, 4], [-4, 2, 3], [-30, -8, 3]] as const) { disc(48 + dx, 48 + dy, q, '#ecd9b6'); disc(48 + dx + 1, 48 + dy + 1, q - 2, '#f3e2c0'); px(c, '#fffaec', 48 + dx - q + 2, 48 + dy - q + 1, Math.max(1, q), 1); }
}, 1));
// 玫瑰窗、星盤
export const roseTexture = () => discMap(paint(256, 128, (c) => {
  circle(c, 64, 64, 63, '#f6eedf');
  circle(c, 64, 64, 55, '#3a2e6e');
  const tones = ['#6fa8ff', '#c08aff', '#ffd36a', '#ff8ab0'];
  for (let k = 0; k < 16; k += 1) for (const [r0, r1, i] of [[14, 32, 0], [34, 52, 1]] as const) { const [a, b] = [(k / 16) * 6.283 + 0.05, ((k + 1) / 16) * 6.283 - 0.05]; c.beginPath(); c.arc(64, 64, r1, a, b); c.arc(64, 64, r0, b, a, true); c.closePath(); c.fillStyle = tones[(k + i * 2) % 4]!; c.fill(); }
  circle(c, 64, 64, 12, '#e8c25a');
  circle(c, 64, 64, 6, '#fff3c0');
  circle(c, 192, 64, 63, '#e8c25a');
  circle(c, 192, 64, 55, '#1f2752');
  starPath(c, 192, 64, 46, 15, 8, 0, '#e8c25a');
  for (let k = 0; k < 12; k += 1) circle(c, 192 + Math.cos((k / 12) * 6.283) * 49, 64 + Math.sin((k / 12) * 6.283) * 49, 3, '#fff3c0');
  circle(c, 192, 64, 8, '#fff3c0');
}, 1));
// 欄杆（銅的，去背）：128 px = 1.24 公尺
export const railTexture = () => { const t = cutout(paint(128, 96, (c) => {
  for (let x = 0; x < 128; x += 16) { px(c, '#a07a30', x + 6, 6, 4, 90); px(c, '#e8c25a', x + 7, 6, 1, 90); }
  for (const x of [32, 96]) { circle(c, x, 50, 19, null, '#c9a24a', 4); starPath(c, x, 50, 15, 6, 4, 0, '#e8c25a'); }
  px(c, '#d9b65a', 0, 0, 128, 7); px(c, '#f3d98a', 0, 0, 128, 2);
  px(c, '#a07a30', 0, 86, 128, 6);
}, 1)); t.wrapS = RepeatWrapping; return t; };

// 招牌的字：一塊深紫底金字的牌子一個格子
const SIGN: Record<string, [number, number, number, number]> = { tower: [0, 0, 256, 48], cocoa: [0, 48, 160, 40], cookie: [160, 48, 160, 40], potion: [320, 48, 160, 40], seer: [256, 0, 80, 48], portal: [0, 88, 128, 34], orrery: [128, 88, 128, 34], islet: [256, 88, 128, 34], tree: [384, 88, 128, 34], book: [336, 0, 128, 48], deck: [0, 122, 128, 34] };
export const signTexture = (): Texture => smoothTex(cutout(paint(512, 160, (c) => {
  const put = (key: string, s: string, font: string, wood = false) => {
    const [x, y, w, h] = SIGN[key]!;
    px(c, wood ? '#8a5a3a' : NAVY, x, y, w, h);
    if (wood) { px(c, '#a8703f', x, y, w, 3); px(c, '#6a4028', x, y + h - 3, w, 3); } else { px(c, GOLD.base, x, y, w, 3); px(c, GOLD.base, x, y + h - 3, w, 3); px(c, GOLD.base, x, y, 3, h); px(c, GOLD.base, x + w - 3, y, 3, h); }
    c.fillStyle = wood ? '#fbf2dc' : GOLD.hi;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = font;
    c.fillText(s, x + w / 2, y + h / 2 + 1, w - 12);
  };
  const TC = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  put('tower', '浮 空 書 院', '900 33px "Noto Serif TC", "Songti TC", serif');
  put('book', '大書塔', `900 28px ${TC}`);
  put('cocoa', '星光可可', `900 28px ${TC}`);
  put('cookie', '月亮餅乾', `900 28px ${TC}`);
  put('potion', '冒泡魔藥', `900 28px ${TC}`);
  put('seer', '占卜', `900 28px ${TC}`);
  put('portal', '傳送陣', `900 23px ${TC}`, true);
  put('orrery', '星象儀', `900 23px ${TC}`, true);
  put('islet', '雲海小島', `900 23px ${TC}`, true);
  put('tree', '星光大樹', `900 23px ${TC}`, true);
  put('deck', '星空露台', `900 23px ${TC}`, true);
}, 1)));

// ═══ 一整袋材質 ═══
export class Bag extends FormBag {
  wood = new Form(1.2);
  plank = new Form(0.5);
  stone = new Form(0.25);
  roof = new Form(0.75);
  plain = new Form();
  books = new Form();
  rail = new Form();
  rock = new Form(0.2);
  bark = new Form(0.5);
  // 發光的：燈（暖黃）、窗戶、水晶
  lamp = new Form();
  warm = new Form();
  crystal = new Form();
  sign = new Form();
  leaf = new Geo();
  bush = new Geo();
  flower = new Geo();
  grass = new Geo();
  private readonly all = [this.wood, this.plank, this.stone, this.roof, this.plain, this.books, this.rail, this.rock, this.bark, this.lamp, this.warm, this.crystal, this.sign];
  protected forms() { return this.all; }
  get triangles(): number { return this.all.reduce((n, f) => n + f.triangles, 0); }
  label(key: string, x: number, y: number, z: number, w: number): void {
    const [sx, sy, sw, sh] = SIGN[key]!;
    const h = (w * sh) / sw;
    const [u0, u1, v0, v1] = [(sx + 0.5) / 512, (sx + sw - 0.5) / 512, 1 - (sy + sh - 0.5) / 160, 1 - (sy + 0.5) / 160];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], '#ffffff');
  }
  // 一顆水晶：六角柱、尖尖的頭；lean 往旁邊歪
  gem(x: number, y: number, z: number, h: number, w: number, color: string, ry = 0, lean = 0): void {
    this.in(x, y, z, ry, () => {
      this.crystal.lathe(0, 0, [[w * 0.36, 0], [w * 0.5, h * 0.62], [0, h]], 6, (j) => (j ? '#ffffff' : color), { flat: true, shade: (j, e) => (j ? 0.95 : e ? 1 : 0.62) });
    }, 0, lean);
  }
  // 上下都尖的水晶（浮著的、燈裡的）
  prism(x: number, y: number, z: number, h: number, w: number, color: string): void {
    this.crystal.lathe(x, z, [[0, y - h * 0.42], [w / 2, y + h * 0.08], [0, y + h * 0.58]], 6, (j) => (j ? '#f0fbff' : color), { flat: true, shade: (j) => (j ? 1 : 0.8) });
  }
}
// 站在圓牆上角度 a、離中心 R、高 y 的地方，朝外（inward 朝裡）
const C = TOWER;
const onWall = (b: Bag, a: number, R: number, y: number, draw: () => void, inward = false) => b.in(Math.sin(a) * R, y, Math.cos(a) * R, inward ? a + Math.PI : a, draw);

// ═══ 大書塔 ═══
// 圓牆：doors 是南北開兩個拱門（門的高度從 C.floor 算）
interface WallOpts { color: string; inside?: boolean; doors?: boolean; n?: number; turns?: number; v0?: number; v1?: number; shade?: (y: number) => number }
function wall(g: Form, R: number, y0: number, y1: number, o: WallOpts): void {
  const n = o.n ?? 72;
  const half = Math.asin(DOOR.half / R);
  const door = (a: number) => Math.min(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))));
  let list = Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2);
  if (o.doors) {
    list = list.filter((a) => door(a) > half + 0.01);
    for (let k = -8; k <= 8; k += 1) { const d = Math.asin((Math.sin((k / 8) * (Math.PI / 2)) * DOOR.half) / R); list.push(d < 0 ? d + Math.PI * 2 : d, Math.PI + d); }
    list.push(Math.PI * 2);
    list.sort((a, b) => a - b);
  }
  const turns = o.turns ?? Math.round(Math.PI * 2 * R * g.perMeter);
  const [v0, v1] = [o.v0 ?? y0 * g.perMeter, o.v1 ?? y1 * g.perMeter];
  for (let i = 0; i < list.length - 1; i += 1) {
    const [a, b] = [list[i]!, list[i + 1]!];
    if (b - a < 1e-6) continue;
    const open = o.doors && door((a + b) / 2) < half;
    const low = (q: number) => (open ? C.floor + doorTop(Math.max(-1.9999, Math.min(1.9999, Math.sin(q) * R))) : y0);
    const [la, lb] = [low(a), low(b)];
    g.surf(1, 1, (u, v) => { const q = a + (b - a) * u; const l = la + (lb - la) * u; return [Math.sin(q) * R, l + (y1 - l) * v, Math.cos(q) * R]; }, {
      color: o.color, flip: !!o.inside,
      shade: (u, v) => { const l = la + (lb - la) * u; return o.shade?.(l + (y1 - l) * v) ?? 1; },
      uv: (u, v) => { const l = la + (lb - la) * u; return [((a + (b - a) * u) / (Math.PI * 2)) * turns, v0 + ((l + (y1 - l) * v - y0) / (y1 - y0)) * (v1 - v0)]; },
    });
  }
}
// 突出來的一圈石簷：上面平、下面斜、金線
function ledge(b: Bag, R: number, y: number, out = 0.45): void {
  b.stone.lathe(0, 0, [[R, y - 0.35], [R + out * 0.7, y - 0.1], [R + out, y - 0.02], [R + out, y + 0.16]], 64, (j) => (j === 3 ? STONE.hi : STONE.mid), { shade: (j) => [0.75, 0.85, 1, 1][j]! });
  b.stone.disc(0, y + 0.16, 0, R + out, 64, STONE.hi, { r0: R - 1.6 });
  b.plain.ring(0, y - 0.03, 0, R + out + 0.01, 0.045, GOLD.light, 64, 5);
}
// 拱形的框（門框、窗框）：外寬 w、裡面空的寬 w0
const hoop = (w: number, h: number, w0: number, h0: number): [number, number][] => { const [o, i] = [archShape(w, h, 0, 0, 14), archShape(w0, h0, 0, 0, 14)]; return [[-w / 2, 0], ...o.slice(2).reverse(), [w / 2, 0], [w0 / 2, 0], ...i.slice(2), [-w0 / 2, 0]] as [number, number][]; };
// 拱形書架窗：一整格書
function bookArch(b: Bag, w: number, h: number, r: Rand): void {
  b.stone.slab(hoop(w + 0.34, h + 0.2, w, h), 0.16, 0.3, STONE.hi, { side: STONE.mid });
  const [c, q] = [Math.floor(r() * 8), Math.floor(r() * 3)];
  b.books.slab(archShape(w, h), 0.03, 0, '#ffffff', { uv: (x, y) => [(c + x / w + 0.5) / 8, (q + (y / h) * 0.99) / 3], shade: (_, y) => 0.72 + 0.3 * (y / h) });
}
function litArch(b: Bag, w: number, h: number): void {
  b.stone.slab(hoop(w + 0.3, h + 0.18, w, h), 0.14, 0.3, STONE.mid, { side: STONE.dark });
  b.warm.slab(archShape(w, h), 0.03, 0, '#ffd9a0');
  b.plain.box(0, h / 2, 0.05, 0.05, h * 0.98, 0.04, { color: '#a87840' });
  for (const k of [0.3, 0.6]) b.plain.box(0, h * k, 0.05, w, 0.05, 0.04, { color: '#a87840' });
}
const ROSE_UV = (k: 0 | 1, r: number) => (x: number, y: number): [number, number] => [(k + 0.5 + (x / r) * 0.495) / 2, 0.5 + (y / r) * 0.495];
const roundShape = (r: number, n = 28): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);

// 低的一段（門廳那一層，一直都在）放 low；上面的放 up（人在塔裡的時候收起來）；玫瑰窗、星盤放 rose
export function towerOuter(low: Bag, up: Bag, rose: Form, lamps: Glow[]): void {
  const r = seeded(4242);
  low.at(C.x, 0, C.z);
  // 石台
  low.stone.lathe(0, 0, [[C.plinth + 0.12, -0.6], [C.plinth + 0.12, 0.34], [C.plinth, 0.4], [C.plinth, 0.5]], 72, STONE.mid, { shade: () => 0.92 });
  low.stone.disc(0, 0.5, 0, C.plinth, 72, STONE.light, { r0: C.rin - 0.4 });
  low.plain.ring(0, 0.45, 0, C.plinth + 0.02, 0.035, GOLD.base, 72, 5);
  // 一樓：石牆、壁柱、亮著燈的長窗
  wall(low.stone, C.rout, 0.5, 7.2, { color: STONE.light, doors: true, shade: (y) => 0.8 + 0.2 * Math.min(1, (y - 0.5) / 2) });
  low.stone.lathe(0, 0, [[C.rout + 0.16, 0.5], [C.rout + 0.16, 1.05], [C.rout, 1.2]], 20, STONE.mid, { a0: 0.28, a1: Math.PI - 0.28 });
  low.stone.lathe(0, 0, [[C.rout + 0.16, 0.5], [C.rout + 0.16, 1.05], [C.rout, 1.2]], 20, STONE.mid, { a0: Math.PI + 0.28, a1: Math.PI * 2 - 0.28 });
  for (const s of [-1, 1]) for (const base of [0, Math.PI]) {
    for (const d of [0.42, 0.78, 1.14, 1.5]) onWall(low, base + s * d, C.rout, 0.5, () => { low.stone.box(0, 3.3, 0.12, 0.55, 6.6, 0.4, { color: STONE.hi, ao: 0.8 }); low.stone.box(0, 6.15, 0.18, 0.75, 0.3, 0.55, { color: STONE.hi }); low.stone.box(0, 0.35, 0.18, 0.75, 0.7, 0.55, { color: STONE.mid }); });
    for (const d of [0.6, 0.96, 1.32]) onWall(low, base + s * d, C.rout, 1.9, () => litArch(low, 0.95, 3.1));
  }
  // 大門
  for (const s of [1, -1]) low.in(0, C.floor, s * C.rout, s > 0 ? 0 : Math.PI, () => {
    low.stone.slab(hoop(5.1, 5.5, 4, DOOR.top), 0.42, 0.75, STONE.hi, { side: STONE.mid });
    low.plain.slab(hoop(4.5, 5.0, 4.26, 4.86), 0.46, 0.05, GOLD.light);
    for (const x of [-1, 1]) { low.stone.lathe(x * 2.62, 0.35, [[0.3, 0], [0.3, 0.3], [0.2, 0.42], [0.18, 2.9], [0.3, 3.1], [0.3, 3.3]], 12, STONE.hi); lantern(low, x * 2.62, 3.75, 0.35, 0.9); const p = low.world(x * 2.62, 3.7, 1.1); lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.1 }); }
    // 匾額
    low.wood.box(0, 6.02, 0.2, 5.0, 0.98, 0.3, { color: WOOD.dark });
    low.label(s > 0 ? 'tower' : 'book', 0, 6.02, 0.37, s > 0 ? 4.7 : 2.3);
    // 打開的兩片木門：金釘、上面的扇形窗
    for (const x of [-1, 1]) low.in(x * 2.05, 0, 0.4, x > 0 ? 1.95 : Math.PI - 1.95, () => {
      const top = (q: number) => doorTop(DOOR.half - Math.min(1.999, q) - 0.001) - 0.06;
      const shape: [number, number][] = [[0, 0.02], [1.95, 0.02], ...Array.from({ length: 9 }, (_, i): [number, number] => { const q = 1.95 * (1 - i / 8); return [q, top(q)]; })];
      low.plank.slab(shape, 0.05, 0.1, '#7a4a30', { back: true, side: WOOD.dark });
      for (const z of [0.07, -0.08]) { for (const y of [0.5, 1.7, 2.75]) { low.plain.box(0.9, y, z, 1.7, 0.1, 0.03, { color: GOLD.dark }); for (let i = 0; i < 6; i += 1) low.plain.ball([0.2 + i * 0.3, y, z + Math.sign(z) * 0.02], 0.045, GOLD.light, 6); } }
      low.plain.ball([1.72, 1.35, 0.13], 0.09, GOLD.light, 10);
      low.plain.ball([1.72, 1.35, -0.13], 0.09, GOLD.light, 10);
    });
  });
  // 門洞的裡面
  for (const s of [1, -1]) {
    const pts: [number, number][] = [[-DOOR.half, 0], [-DOOR.half, DOOR.spring], ...Array.from({ length: 13 }, (_, i): [number, number] => { const x = -Math.cos((i / 12) * Math.PI) * DOOR.half; return [x, doorTop(Math.max(-1.9999, Math.min(1.9999, x)))]; }), [DOOR.half, 0]];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [p, q] = [pts[i]!, pts[i + 1]!];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3) continue;
      const [z0, z1] = [s * 9.05, s * 11.2];
      const f: [V3, V3, V3, V3] = [[p[0], C.floor + p[1], z1], [q[0], C.floor + q[1], z1], [q[0], C.floor + q[1], z0], [p[0], C.floor + p[1], z0]];
      low.stone.quad(s > 0 ? [f[1], f[0], f[3], f[2]] : f, null, STONE.base, 0.86);
    }
    low.stone.quad(s > 0 ? [[-2, 0.505, 11.3], [2, 0.505, 11.3], [2, 0.505, 9], [-2, 0.505, 9]] : [[2, 0.505, -11.3], [-2, 0.505, -11.3], [-2, 0.505, -9], [2, 0.505, -9]], null, LILAC.light);
  }
  // 上塔的三階
  low.at(0, 0, 0);
  for (let i = 0; i < 3; i += 1) { const y = ((i + 1) * C.floor) / 3; const z0 = -2.95 - i * TREAD; low.stone.box(0, y / 2 - 0.1, (z0 - 5) / 2, 5.4 - i * 0.2, y + 0.2, z0 + 5, { color: i % 2 ? STONE.light : STONE.hi, ao: 0.8 }); low.plain.box(0, y - 0.03, z0 + 0.01, 5.4 - i * 0.2, 0.04, 0.03, { color: GOLD.base }); }

  // 二到五層：一圈圈的書架窗，越上面越窄
  up.at(C.x, 0, C.z);
  ledge(low.at(C.x, 0, C.z), C.rout, 7.2, 0.55);
  const tier = (R: number, y0: number, y1: number, n: number, w: number, skip?: (a: number) => boolean) => {
    wall(up.stone, R, y0, y1, { color: STONE.light, shade: (y) => 0.82 + 0.18 * Math.min(1, (y - y0) / 1.2) });
    for (let i = 0; i < n; i += 1) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      if (!skip?.(a)) onWall(up, a, R - 0.06, y0 + 0.35, () => bookArch(up, w, y1 - y0 - 0.85, r));
      onWall(up, (i / n) * Math.PI * 2, R, y0, () => { up.stone.box(0, (y1 - y0) / 2, 0.02, 0.34, y1 - y0, 0.26, { color: STONE.hi, ao: 0.85 }); });
    }
    ledge(up, R, y1, 0.5);
  };
  const front = (a: number) => Math.min(Math.abs(Math.sin(a / 2)), Math.abs(Math.sin((a - Math.PI) / 2))) < 0.17;
  tier(10.1, 7.3, 12.2, 14, 2.5);
  tier(9.1, 12.3, 16.7, 14, 2.1, front);
  tier(8, 16.8, 20.4, 12, 2.1);
  tier(6.9, 20.5, 23.6, 12, 1.7, front);
  for (const s of [0, Math.PI]) {
    up.in(0, 14.5, 0, s, () => { up.stone.slab(roundShape(2.25), 9.5, 0.9, STONE.hi, { side: STONE.mid }); });
    up.in(0, 22.05, 0, s, () => { up.stone.slab(roundShape(1.62), 7.2, 0.8, STONE.mid, { side: STONE.dark }); });
    rose.at(C.x, 14.5, C.z, s);
    rose.slab(roundShape(2.02), 9.52, 0, '#ffffff', { uv: ROSE_UV(0, 2.02) });
    rose.at(C.x, 22.05, C.z, s);
    rose.slab(roundShape(1.48), 7.22, 0, '#ffffff', { uv: ROSE_UV(1, 1.48) });
  }
  // 陽台的欄杆
  up.stone.lathe(0, 0, [[7.35, 23.7], [7.7, 23.85], [7.7, 24.05]], 48, STONE.mid);
  up.stone.disc(0, 24.05, 0, 7.7, 48, STONE.hi);
  for (let i = 0; i < 40; i += 1) { const a = (i / 40) * 6.2832; up.stone.cyl(Math.sin(a) * 7.45, 24.05, Math.cos(a) * 7.45, 0.09, 0.07, 0.72, 5, STONE.hi, 0.8); }
  up.stone.ring(0, 24.82, 0, 7.45, 0.12, STONE.hi, 48, 6);
  // 尖頂：深紫藍的魚鱗瓦、金色的稜線、小老虎窗
  const Y0 = 24.05;
  const Y1 = 34;
  const cone = (k: number) => 6.7 * (1 - k) ** 1.5 + 0.12;
  up.roof.lathe(0, 0, Array.from({ length: 13 }, (_, i): [number, number] => [cone(i / 12), Y0 + (Y1 - Y0) * (i / 12)]), 40, (j) => (j % 4 === 3 ? '#5a50ae' : '#6a5fc4'), { round: 20 });
  for (let i = 0; i < 8; i += 1) { const a = ((i + 0.5) / 8) * 6.2832; up.plain.tube((k) => [Math.sin(a) * (cone(k) + 0.03), Y0 + (Y1 - Y0) * k, Math.cos(a) * (cone(k) + 0.03)], 0.075, GOLD.light, 12, 5); }
  up.plain.ring(0, Y0 + 0.1, 0, 6.85, 0.12, GOLD.light, 48, 5);
  for (let i = 0; i < 4; i += 1) onWall(up, (i / 4) * 6.2832 + 0.4, 4.1, 26.2, () => {
    up.stone.box(0, 0.7, 0, 1.3, 1.6, 2, { color: STONE.light });
    up.warm.slab(archShape(0.7, 1.05), 1.02, 0, '#ffd48a');
    up.in(0, 1.45, 0, 0, () => { for (const s of [-1, 1]) up.roof.quad(s > 0 ? [[0.95, -0.1, 1.2], [0.95, -0.1, -1], [0, 1, -1], [0, 1, 1.2]] : [[-0.95, -0.1, -1], [-0.95, -0.1, 1.2], [0, 1, 1.2], [0, 1, -1]], null, '#5a50ae'); up.stone.slab([[-0.8, 0], [0.8, 0], [0, 0.85]], 1.05, 0.05, STONE.hi); });
  });
  up.plain.rod([0, 33.6, 0], [0, 35.3, 0], 0.13, GOLD.light, 8, 0.05);
  up.plain.ball([0, 34, 0], 0.32, GOLD.light, 12);

  // 兩邊的小角塔
  for (const s of [-1, 1]) {
    low.at(s * 9.7, 0, C.z + 8.9);
    low.stone.lathe(0, 0, [[2.1, -0.4], [2.1, 0.9], [1.8, 1.1], [1.8, 6.4], [2.05, 6.6], [2.05, 6.9], [1.8, 7.1], [1.8, 13.4], [2.15, 13.8], [2.15, 14.3]], 24, (j) => ([0, 4, 5, 8].includes(j) ? STONE.hi : STONE.light));
    low.stone.disc(0, 14.3, 0, 2.15, 24, STONE.hi);
    low.roof.lathe(0, 0, Array.from({ length: 8 }, (_, i): [number, number] => { const k = i / 7; return [2.35 * (1 - k) ** 1.35 + 0.05, 14.2 + 5.4 * k]; }), 20, '#6a5fc4', { round: 8 });
    low.plain.ring(0, 14.25, 0, 2.35, 0.08, GOLD.light, 24, 5);
    low.plain.rod([0, 19.4, 0], [0, 20.4, 0], 0.06, GOLD.light, 6);
    low.prism(0, 20.9, 0, 0.9, 0.5, CYAN);
    for (const [a, y] of [[0, 2.2], [0, 8.6], [s * 1.2, 5], [s * 1.2, 10.8], [-s * 0.9, 10.8]] as const) low.in(Math.sin(a) * 1.76, y, Math.cos(a) * 1.76, a, () => litArch(low, 0.55, 1.7));
  }
}
// 掛著的小燈籠：y 是燈的中間
export function lantern(b: Bag, x: number, y: number, z: number, k = 1): void {
  b.lamp.cyl(x, y - 0.17 * k, z, 0.11 * k, 0.15 * k, 0.34 * k, 6, '#ffffff');
  b.plain.cyl(x, y - 0.23 * k, z, 0.1 * k, 0.17 * k, 0.07 * k, 6, GOLD.dark, 1, GOLD.dark);
  b.plain.cyl(x, y + 0.17 * k, z, 0.21 * k, 0.04 * k, 0.17 * k, 6, GOLD.base);
  for (let i = 0; i < 6; i += 1) { const a = ((i + 0.0) / 6) * 6.2832; b.plain.rod([x + Math.sin(a) * 0.12 * k, y - 0.17 * k, z + Math.cos(a) * 0.12 * k], [x + Math.sin(a) * 0.16 * k, y + 0.18 * k, z + Math.cos(a) * 0.16 * k], 0.012 * k, GOLD.dark, 4); }
}

// ── 塔的裡面 ──
export const GROUND_H = 5.4;
export const TIER = 3;
export const tierY = (k: number) => C.floor + GROUND_H + TIER * (k - 1);
const BAYS = 24;
// 一圈一圈：第 k 層（1 開始）的走廊、銅欄杆、柱子、書牆
function tierRing(b: Bag, k: number, fine: boolean): void {
  const y = tierY(k);
  const R = C.rin;
  wall(b.books, R, y, y + TIER, { color: '#ffffff', inside: true, n: 48, turns: 3, v0: (k % 3) / 3, v1: (k % 3) / 3 + 1 / 3 });
  const n = fine ? 72 : 48;
  // 走廊：底下的木板、邊邊的金線
  b.wood.lathe(0, 0, [[R, y - 0.42], [R - 0.3, y - 0.3], [R - 0.82, y - 0.16], [R - 0.82, y + 0.1]], n, (j) => (j === 3 ? '#8a5636' : '#6e4428'), { inside: true, shade: (j) => [0.6, 0.72, 1, 1][j]! });
  b.wood.disc(0, y + 0.1, 0, R, n, '#8a5636', { r0: R - 0.82 });
  b.plain.ring(0, y + 0.1, 0, R - 0.84, 0.045, GOLD.light, n, 5);
  b.plain.ring(0, y - 0.16, 0, R - 0.82, 0.03, GOLD.base, n, 4);
  b.rail.surf(n, 1, (u, v) => { const a = u * 6.2832; return [Math.sin(a) * (R - 0.76), y + 0.1 + v * 0.86, Math.cos(a) * (R - 0.76)]; }, { color: '#ffffff', flip: true, uv: (u, v) => [u * 44, v * 0.985] });
  if (fine) b.plain.ring(0, y + 0.97, 0, R - 0.76, 0.04, GOLD.hi, n, 5);
  for (let i = 0; i < BAYS; i += 1) {
    const a = (i / BAYS) * 6.2832;
    onWall(b, a, R, y, () => {
      b.wood.box(0, TIER / 2, 0.08, 0.26, TIER, 0.24, { color: '#8a5636', noBottom: true });
      if (fine) { b.wood.box(0, TIER - 0.52, 0.14, 0.4, 0.14, 0.36, { color: '#a86c42' }); b.plain.box(0, TIER - 0.62, 0.15, 0.36, 0.05, 0.34, { color: GOLD.base }); }
    }, true);
    // 每三格一盞小燈
    if (i % 3 === k % 3) onWall(b, a + Math.PI / BAYS, R - 0.7, y - 0.32, () => { b.lamp.ball([0, 0, 0], fine ? 0.1 : 0.12, '#ffffff', fine ? 8 : 6); b.plain.cyl(0, 0.07, 0, 0.1, 0.03, 0.1, 6, GOLD.light); });
  }
}
// 一樓的書牆（兩層高）、滑動的梯子、門框、地上的書堆、地球儀
export function hallLow(b: Bag, lamps: Glow[], solid: { x: number; z: number; r: number }[]): void {
  const r = seeded(99);
  const [R, y0, y1] = [C.rin, C.floor, C.floor + GROUND_H];
  b.at(C.x, 0, C.z);
  wall(b.books, R, y0, y1, { color: '#ffffff', inside: true, doors: true, turns: 3, v0: 0, v1: 2 / 3 });
  b.wood.lathe(0, 0, [[R, y0], [R - 0.14, y0], [R - 0.14, y0 + 0.24], [R, y0 + 0.3]], 40, '#5e3822', { inside: true, a0: 0.24, a1: Math.PI - 0.24 });
  b.wood.lathe(0, 0, [[R, y0], [R - 0.14, y0], [R - 0.14, y0 + 0.24], [R, y0 + 0.3]], 40, '#5e3822', { inside: true, a0: Math.PI + 0.24, a1: Math.PI * 2 - 0.24 });
  for (let i = 0; i < BAYS; i += 1) {
    if (i % 12 === 0) continue;
    const a = (i / BAYS) * 6.2832;
    onWall(b, a, R, y0, () => {
      b.wood.box(0, GROUND_H / 2, 0.1, 0.32, GROUND_H, 0.28, { color: '#8a5636', noBottom: true, ao: 0.8 });
      for (const y of [GROUND_H * 0.5, GROUND_H - 0.55]) { b.wood.box(0, y, 0.16, 0.48, 0.18, 0.42, { color: '#a86c42' }); b.plain.box(0, y - 0.12, 0.17, 0.44, 0.05, 0.4, { color: GOLD.base }); }
      if (i % 3 === 0) { b.plain.rod([0, 2.0, 0.2], [0, 2.15, 0.55], 0.03, GOLD.light); lantern(b, 0, 2.42, 0.56, 0.85); const p = b.world(0, 2.4, 1.0); lamps.push({ x: p.x, y: p.y, z: p.z, r: 1 }); }
    }, true);
  }
  // 從架上凸出來的書：近看才是立體的
  for (let i = 0; i < 260; i += 1) {
    const a = r() * 6.2832;
    if (Math.min(Math.abs(Math.sin(a / 2)), Math.abs(Math.sin((a - Math.PI) / 2))) < 0.14) continue;
    const bay = ((a / 6.2832) * BAYS) % 1;
    if (bay < 0.1 || bay > 0.9) continue;
    const step = (GROUND_H / 2) * 0.868 / 5;
    const [row, shelf] = [Math.floor(r() * 2), Math.floor(r() * 5)];
    const y = y0 + row * (GROUND_H / 2) + 0.142 + shelf * step + 0.06;
    onWall(b, a, R, y, () => { const [w, h] = [0.07 + r() * 0.09, step * (0.6 + r() * 0.24)]; const color = pick(COVERS, r()); b.in(0, 0, 0, 0, () => { b.plain.box(0, h / 2, 0.02, w, h, 0.14, { color, ao: 0.8 }); b.plain.box(0, h * 0.8, 0.021, w + 0.002, 0.02, 0.142, { color: GILT }); }, 0, (r() - 0.5) * 0.12); }, true);
  }
  // 門的裡面：木框、上面的彎月
  for (const s of [0, Math.PI]) onWall(b, s, R - 0.22, C.floor, () => { b.wood.slab(hoop(4.9, 5.2, 4, DOOR.top), 0.1, 0.36, '#8a5636', { side: '#6a4028' }); b.plain.slab(hoop(4.36, 4.92, 4.18, 4.8), 0.13, 0.04, GOLD.light); b.plain.slab(moonShape(0.24, 0, 4.98), 0.2, 0.08, GOLD.light); }, true);
  // 滑動的梯子
  for (const a of [1.75, 4.75]) {
    onWall(b, a, R - 0.35, C.floor, () => {
      for (const x of [-0.3, 0.3]) { b.wood.rod([x, 0, 1.05], [x, 4.7, 0.05], 0.045, '#a8703f'); b.plain.ball([x, 0.07, 1.05], 0.09, GOLD.dark, 8); }
      for (let i = 1; i < 13; i += 1) { const k = i / 13; b.wood.rod([-0.3, 4.7 * k, 1.05 - k], [0.3, 4.7 * k, 1.05 - k], 0.03, '#c08552'); }
    }, true);
    const p = b.world(Math.sin(a) * (R - 1), 0, Math.cos(a) * (R - 1));
    solid.push({ x: p.x, z: p.z, r: 0.7 });
  }
  b.plain.lathe(0, 0, [[R - 0.36, 4.75 + C.floor], [R - 0.32, 4.8 + C.floor], [R - 0.36, 4.85 + C.floor]], 60, GOLD.base, { inside: true });
  // 牆邊的書堆
  for (const [a, d, n, k] of [[0.42, 8.3, 7, 1.5], [0.55, 8.6, 4, 1.4], [0.8, 8.5, 5, 1.4], [2.55, 8.4, 8, 1.5], [2.72, 8.2, 4, 1.4], [3.6, 8.4, 6, 1.5], [3.74, 8.1, 3, 1.4], [4.55, 8.6, 5, 1.4], [5.7, 8.4, 7, 1.5], [5.86, 8.1, 4, 1.4]] as const) bookPile(b, Math.sin(a) * d, C.floor, Math.cos(a) * d, n, k, r);
  // 星星地球儀
  for (const a of [2.25, 3.98]) {
    const [x, z] = [Math.sin(a) * 7.9, Math.cos(a) * 7.9];
    b.wood.lathe(x, z, [[0.42, C.floor], [0.4, C.floor + 0.08], [0.09, C.floor + 0.2], [0.07, C.floor + 0.66]], 12, WOOD.dark);
    b.plain.ball([x, C.floor + 1.12, z], 0.44, '#2f3f86', 18);
    b.plain.tube((k) => { const q = k * 6.2832; return [x + Math.sin(q) * 0.5, C.floor + 1.12 + Math.cos(q) * 0.5, z + Math.sin(q) * 0.12]; }, 0.025, GOLD.light, 24, 5);
    for (let i = 0; i < 14; i += 1) { const [u, v] = [r() * 6.28, r() * 2 - 1]; const q = Math.sqrt(1 - v * v); b.plain.ball([x + Math.cos(u) * q * 0.445, C.floor + 1.12 + v * 0.445, z + Math.sin(u) * q * 0.445], 0.022, GOLD.hi, 5); }
  }
}
export const TIERS = 20;
export function shaft(near: Bag, far: Bag): void {
  for (let k = 1; k <= TIERS; k += 1) { const b = k <= 2 ? near : far; b.at(C.x, 0, C.z); tierRing(b, k, k <= 6); }
}
// 塔中間一盞盞吊著的星星燈：越上面越多
export const HANGING: readonly (readonly [number, number, number, number])[] = [[2.6, 0.5, 9.6, 1], [3.2, 2.7, 11.4, 0.85], [2.2, 4.4, 13, 0.9], [4.2, 5.6, 14.6, 1], [1.2, 1.4, 16.4, 0.8], [4.4, 1.6, 18.2, 1.05], [3.6, 3.6, 20.4, 0.9], [1.6, 5.4, 22.6, 1], [4.6, 0.2, 25, 1.1], [2.8, 4.7, 27.8, 1], [3.4, 2.1, 31, 1.1], [2, 6, 35, 1.1], [3.8, 4, 39, 1.2], [1.4, 2.6, 44, 1.2]];
export function hangingStars(b: Bag): void {
  b.at(C.x, 0, C.z);
  for (const [d, a, y, k] of HANGING) {
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    b.plain.rod([x, y + 0.4 * k, z], [x, 62, z], 0.014, GOLD.dark, 4);
    b.lamp.lathe(x, z, [[0, y - 0.5 * k], [0.3 * k, y], [0, y + 0.5 * k]], 4, '#ffffff', { flat: true });
    b.plain.ring(x, y, z, 0.42 * k, 0.03 * k, GOLD.light, 16, 5);
    b.plain.ball([x, y + 0.52 * k, z], 0.06 * k, GOLD.light, 6);
  }
}

// ═══ 小東西 ═══
export function crystalLamp(b: Bag, lamps: Glow[], hue: string, k = 1): void {
  b.plain.cyl(0, -0.1, 0, 0.17 * k, 0.12 * k, 0.24 * k, 8, IRON, 1, IRON);
  b.plain.cyl(0, 0.1 * k, 0, 0.05 * k, 0.04 * k, 1.85 * k, 8, '#443f62');
  b.plain.ring(0, 1.1 * k, 0, 0.06 * k, 0.02 * k, GOLD.base, 10, 4);
  b.plain.cyl(0, 1.93 * k, 0, 0.09 * k, 0.24 * k, 0.09 * k, 6, IRON, 1, IRON);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.2832; b.plain.rod([Math.sin(a) * 0.21 * k, 2 * k, Math.cos(a) * 0.21 * k], [Math.sin(a) * 0.21 * k, 2.62 * k, Math.cos(a) * 0.21 * k], 0.014 * k, IRON, 4); }
  b.plain.cyl(0, 2.62 * k, 0, 0.27 * k, 0.05 * k, 0.17 * k, 6, IRON);
  b.plain.ball([0, 2.84 * k, 0], 0.06 * k, GOLD.light, 8);
  b.prism(0, 2.28 * k, 0, 0.5 * k, 0.25 * k, hue);
  const p = b.world(0, 2.25 * k, 0);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 0.95, hue });
}
export function crystals(b: Bag, x: number, y: number, z: number, k: number, pink: boolean, r: Rand): void {
  const [a, d] = pink ? ['#f39ad0', '#d77ab8'] : ['#7fe0f0', '#5cc4dc'];
  b.at(x, y - 0.05, z, r() * 6);
  b.gem(0, 0, 0, 1.0 * k, 0.32 * k, a, 0, 0.05);
  for (let i = 0; i < 4; i += 1) { const q = i * 1.57 + r() * 0.6; b.gem(Math.sin(q) * 0.24 * k, 0, Math.cos(q) * 0.24 * k, (0.4 + r() * 0.36) * k, 0.22 * k, i % 2 ? d : a, q - Math.PI / 2, -0.28 - r() * 0.2); }
}
export function glowBush(b: Bag, r: Rand, x: number, y: number, z: number, k: number): void {
  blob(b.bush, { x, y: y + 0.38 * k, z, rx: 0.72 * k, ry: 0.52 * k, n: 30, size: 0.62 * k, tones: ['#ffffff', '#e2f6f0', '#d0ece8'] }, r);
}
const FLOWER_UV = (i: number): [number, number][] => [[i / 5, 0], [(i + 1) / 5, 0], [(i + 1) / 5, 1], [i / 5, 1]];
export function flowers(b: Bag, r: Rand, x: number, y: number, z: number, i: number, k = 1): void {
  const a0 = r() * 3;
  for (const a of [a0, a0 + Math.PI / 2]) { const [dx, dz] = [Math.cos(a) * 0.17 * k, Math.sin(a) * 0.17 * k]; b.flower.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + 0.44 * k, z + dz], [x - dx, y + 0.44 * k, z - dz]], FLOWER_UV(i), ['#ffffff'], [0.8, 0.8, 1, 1], [0, 1, 0], true); }
}
export function meadow(b: Bag, i: Isle, n: number, busy: (x: number, z: number) => boolean, r: Rand): void {
  for (let k = 0; k < n; k += 1) {
    const q = rimAt(i, r() * 6.2832, Math.sqrt(r()) * 0.97);
    if (pavedAt(q.x, q.z) > 0.05 || busy(q.x, q.z)) continue;
    const y = topAt(i, q.x, q.z) - 0.03;
    if (k % 4 === 0) { const f = Math.floor(noise(q.x * 0.2, q.z * 0.2) * 3 + r() * 2 + 5) % 5; for (let j = 0; j < 4; j += 1) { const [x, z] = [q.x + (r() - 0.5) * 1.2, q.z + (r() - 0.5) * 1.2]; if (rimOf(i, x, z) < 0.96 && pavedAt(x, z) < 0.05 && !busy(x, z)) flowers(b, r, x, topAt(i, x, z) - 0.03, z, f, 0.85 + r() * 0.3); } } else tuft(b.grass, r, q.x, y, q.z, 0.55 + r() * 0.4, 0.2 + r() * 0.24, pick(['#ffffff', '#e0fff0', '#c8f0dc'], r()), 2);
  }
}
// 欄杆：一段段的石頭小柱子、上面一條扶手、轉角的大柱子頂著金球
export function balustrade(b: Bag, pts: readonly (readonly [number, number])[], y: number, close = false): void {
  b.at(0, 0, 0);
  const all = close ? [...pts, pts[0]!] : pts;
  all.forEach(([x, z], i) => {
    if (!close || i < all.length - 1) { b.stone.box(x, y + 0.5, z, 0.32, 1, 0.32, { color: LILAC.light, ao: 0.8 }); b.stone.box(x, y + 1.02, z, 0.42, 0.1, 0.42, { color: LILAC.hi }); b.plain.ball([x, y + 1.19, z], 0.13, GOLD.light, 10); }
    const q = all[i + 1];
    if (!q) return;
    const [dx, dz] = [q[0] - x, q[1] - z];
    const l = Math.hypot(dx, dz);
    b.in((x + q[0]) / 2, y, (z + q[1]) / 2, Math.atan2(-dz, dx), () => {
      b.stone.box(0, 0.84, 0, l, 0.13, 0.24, { color: LILAC.hi });
      b.stone.box(0, 0.08, 0, l, 0.16, 0.24, { color: LILAC.base, ao: 0.8 });
      const n = Math.max(1, Math.round(l / 0.36));
      for (let k = 1; k < n; k += 1) b.stone.lathe(-l / 2 + (l * k) / n, 0, [[0.055, 0.15], [0.1, 0.32], [0.05, 0.55], [0.075, 0.78]], 6, LILAC.light);
    });
  });
}

// ═══ 三家店：正面朝 +z，中間在原點，櫃台在 z 1.4 左右 ═══
// 有條紋的布棚：前緣一個個半圓
function awning(b: Bag, w: number, y: number, z: number, d: number, a: string, c: string, n: number): void {
  for (let i = 0; i < n; i += 1) {
    const [x0, x1] = [-w / 2 + (w * i) / n, -w / 2 + (w * (i + 1)) / n];
    const color = i % 2 ? c : a;
    b.plain.quad([[x0, y, z + d], [x1, y, z + d], [x1, y + 0.42, z], [x0, y + 0.42, z]], null, color, [0.95, 0.95, 1, 1]);
    b.plain.quad([[x1, y - 0.03, z + d], [x0, y - 0.03, z + d], [x0, y + 0.39, z], [x1, y + 0.39, z]], null, color, 0.62);
    const m = (x0 + x1) / 2;
    const q = (x1 - x0) / 2;
    b.plain.slab([[x0, y + 0.02], ...Array.from({ length: 7 }, (_, k): [number, number] => [m - Math.cos((k / 6) * Math.PI) * q, y - Math.sin((k / 6) * Math.PI) * q * 0.8]), [x1, y + 0.02]], z + d + 0.02, 0.03, color, { back: true });
  }
}
// 木頭吧台
function counter(b: Bag, w: number, z: number, h: number, base: string, top: string): void {
  b.plank.box(0, h / 2, z, w, h, 0.62, { color: base, ao: 0.75 });
  b.wood.box(0, h + 0.04, z, w + 0.2, 0.09, 0.82, { color: top, along: true });
  for (let i = 0; i <= 4; i += 1) b.wood.box(-w / 2 + 0.05 + ((w - 0.1) * i) / 4, h / 2, z + 0.33, 0.1, h, 0.05, { color: WOOD.dark });
  b.plain.box(0, h - 0.03, z + 0.36, w, 0.05, 0.03, { color: GOLD.base });
}
const board = (b: Bag, key: string, x: number, y: number, z: number, w: number) => { b.wood.box(x, y, z - 0.06, w + 0.18, w * 0.25 + 0.18, 0.1, { color: WOOD.dark }); b.label(key, x, y, z, w); };
const CREAM = '#f4e6c8';

export function cocoaHouse(b: Bag, lamps: Glow[]): void {
  const [w, d] = [4.8, 3];
  const z0 = -1.9;
  // 牆：米白的灰泥、深色木頭的骨架
  const zf = z0 + d;
  b.stone.box(0, 0.15, z0 + d / 2, w + 0.2, 0.5, d + 0.2, { color: LILAC.base });
  b.plain.quad([[w / 2, 0.3, z0], [-w / 2, 0.3, z0], [-w / 2, 2.7, z0], [w / 2, 2.7, z0]], null, '#e2d2be', [0.8, 0.8, 1, 1]);
  for (const s of [-1, 1]) { b.plain.quad(s > 0 ? [[w / 2, 0.3, zf], [w / 2, 0.3, z0], [w / 2, 2.7, z0], [w / 2, 2.7, zf]] : [[-w / 2, 0.3, z0], [-w / 2, 0.3, zf], [-w / 2, 2.7, zf], [-w / 2, 2.7, z0]], null, '#f1e2cf', [0.8, 0.8, 1, 1]); for (const z of [z0, zf]) b.wood.box((s * w) / 2, 1.5, z, 0.2, 2.6, 0.2, { color: '#6b4430' }); b.wood.box((s * w) / 2, 1.5, z0 + d / 2, 0.14, 0.14, d, { color: '#6b4430', along: true }); b.in((s * w) / 2, 2.05, z0 + d / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => { b.warm.box(0, 0, 0.02, 0.9, 0.7, 0.06, { color: '#ffd9a0' }); b.wood.box(0, 0, 0.06, 0.06, 0.8, 0.05, { color: '#6b4430' }); b.wood.box(0, -0.4, 0.06, 1.1, 0.1, 0.14, { color: '#6b4430' }); }); }
  // 正面：左邊大窗（裡面有架子、杯子）、右邊圓頂的門
  b.plain.box(0, 2.5, zf, w, 0.4, 0.1, { color: '#f1e2cf' });
  b.plain.box(2.28, 1.4, zf, 0.3, 2.3, 0.1, { color: '#f1e2cf' });
  b.plain.box(0.92, 1.4, zf, 0.3, 2.3, 0.1, { color: '#f1e2cf' });
  b.wood.box(0, 2.28, zf + 0.06, w, 0.12, 0.08, { color: '#6b4430', along: true });
  for (const x of [-w / 2 + 0.08, 0.78, w / 2 - 0.08]) b.wood.box(x, 1.5, zf + 0.05, 0.16, 2.6, 0.12, { color: '#6b4430' });
  b.warm.quad([[-w / 2, 0.9, zf - 1.1], [0.8, 0.9, zf - 1.1], [0.8, 2.3, zf - 1.1], [-w / 2, 2.3, zf - 1.1]], null, '#c98a4c');
  b.plain.quad([[-w / 2, 0.92, zf], [0.8, 0.92, zf], [0.8, 0.92, zf - 1.1], [-w / 2, 0.92, zf - 1.1]], null, WOOD.light);
  for (const y of [1.35, 1.8]) { b.wood.box(-0.8, y, zf - 1, 3.1, 0.05, 0.24, { color: '#a06a42' }); for (let i = 0; i < 9; i += 1) b.plain.cyl(-2.15 + i * 0.34, y + 0.025, zf - 0.98, 0.07, 0.09, 0.18, 8, ['#f4f0e6', '#7ad0ff', '#f39ad0', '#f6c945'][(i + (y > 1.5 ? 1 : 0)) % 4]!); }
  b.plank.slab(archShape(1.1, 2.0, 0.3, 1.6), zf + 0.06, 0.1, '#7a4a30');
  b.warm.slab(archShape(0.6, 0.45, 1.6, 1.6), zf + 0.075, 0, '#ffd48a');
  b.plain.ball([1.98, 1.2, zf + 0.12], 0.05, GOLD.light, 8);
  b.stone.slab(hoop(1.5, 2.25, 1.1, 2.0).map(([x, y]) => [x + 1.6, y + 0.3]), zf + 0.09, 0.08, LILAC.light);
  // 屋頂：深紫的魚鱗瓦，屋簷往上翹
  const eave = 0.55;
  const ridge = z0 + d / 2;
  const roofAt = (v: number): [number, number] => [2.55 + 2.3 * v ** 1.35 + 0.16 * (1 - v) ** 4, (d / 2 + eave) * (1 - v)];
  for (const s of [-1, 1]) {
    b.roof.surf(1, 7, (u, v) => { const [y, q] = roofAt(v); return [(u - 0.5) * (w + 0.9) * (s > 0 ? 1 : -1), y, ridge + s * q]; }, { color: '#7d52a6', uv: (u, v) => [u * 4.2, v * 2.6] });
    b.roof.surf(1, 7, (u, v) => { const [y, q] = roofAt(v); return [(u - 0.5) * (w + 0.9) * (s > 0 ? 1 : -1), y - 0.1, ridge + s * q]; }, { color: '#4a2e66', flip: true, uv: (u, v) => [u * 4.2, v * 2.6] });
    // 山牆
    const g: [number, number][] = [...Array.from({ length: 6 }, (_, i): [number, number] => { const [y, q] = roofAt(i / 5); return [q, y - 0.08]; }), ...Array.from({ length: 5 }, (_, i): [number, number] => { const [y, q] = roofAt(1 - (i + 1) / 5); return [-q, y - 0.08]; })];
    b.in((s * w) / 2, 0, ridge, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => { b.plain.slab(g, 0.02, 0, '#f1e2cf'); b.wood.box(0, 2.72, 0.05, d, 0.14, 0.1, { color: '#6b4430', along: true }); b.wood.box(0, 3.5, 0.05, 0.14, 1.5, 0.1, { color: '#6b4430' }); });
  }
  b.plain.rod([-(w + 0.9) / 2, 4.87, ridge], [(w + 0.9) / 2, 4.87, ridge], 0.09, GOLD.base, 6);
  // 閣樓的圓窗
  b.in(-0.6, 3.1, ridge + 1.05, 0, () => {
    b.plain.slab([[-0.75, 0], [0.75, 0], [0.75, 0.75], [0, 1.5], [-0.75, 0.75]], 0.35, 1.2, '#f1e2cf');
    for (const s of [-1, 1]) b.roof.quad(s > 0 ? [[1, 0.62, 0.55], [1, 0.62, -1.1], [0, 1.68, -1.1], [0, 1.68, 0.55]] : [[-1, 0.62, -1.1], [-1, 0.62, 0.55], [0, 1.68, 0.55], [0, 1.68, -1.1]], null, '#7d52a6');
    b.warm.slab(roundShape(0.34, 18).map(([x, y]) => [x, y + 0.72]), 0.37, 0, '#ffd48a');
    b.wood.box(0, 0.72, 0.39, 0.05, 0.7, 0.04, { color: '#8a5a30' });
    b.wood.box(0, 0.72, 0.39, 0.7, 0.05, 0.04, { color: '#8a5a30' });
  });
  // 煙囪
  b.stone.box(1.5, 4.7, ridge - 0.5, 0.6, 2, 0.6, { color: '#b88898' });
  b.stone.box(1.5, 5.72, ridge - 0.5, 0.78, 0.16, 0.78, { color: '#d0a0b0' });
  // 棚子、吧台、杯子、招牌
  b.in(-0.8, 0, zf + 0.05, 0, () => {
    awning(b, 3.4, 2.18, 0, 0.95, '#2b3a7a', '#3e50a0', 8);
    for (let i = 0; i < 8; i += 1) b.plain.slab(starShape(0.075, 0.03, 5, 0, -1.49 + i * 0.425, 2.08), 1.0, 0.01, GOLD.hi);
    counter(b, 3.2, 0.42, 0.92, WOOD.base, WOOD.hi);
    for (const x of [-1.1, -0.35, 0.4]) { b.plain.cyl(x, 1.01, 0.55, 0.1, 0.13, 0.19, 12, '#f8f4ea', 0.85, '#6a3a22'); b.plain.tube((k) => [x + 0.12 + Math.sin(k * Math.PI) * 0.08, 1.05 + k * 0.12, 0.55], 0.018, '#f8f4ea', 6, 5); b.plain.slab(starShape(0.05, 0.022, 5, 0, 0, 0).map(([p, q]) => [x + p, 1.27 + q]), 0.56, 0.015, GOLD.hi, { back: true }); }
    b.plain.cyl(1.15, 1.01, 0.4, 0.17, 0.19, 0.3, 14, '#c98a4a', 0.8, '#6a3a22');
    b.plain.ring(1.15, 1.31, 0.4, 0.19, 0.02, GOLD.light, 16, 5);
    for (const x of [-1.62, 1.62]) lantern(b, x, 1.78, 0.9, 0.8);
  });
  board(b, 'cocoa', -0.8, 2.86, zf + 0.22, 2);
  b.plain.rod([w / 2, 2.5, zf + 0.05], [w / 2 + 0.1, 2.5, zf + 0.9], 0.03, IRON);
  b.in(w / 2 + 0.08, 2.05, zf + 0.62, Math.PI / 2, () => { b.plain.slab(roundShape(0.36, 20), 0.05, 0.1, NAVY, { back: true, side: GOLD.base }); for (const s of [0.06, -0.06]) { b.plain.box(-0.03, -0.06, s, 0.26, 0.24, 0.02, { color: '#f4f0e6' }); b.plain.slab(starShape(0.09, 0.04, 5, 0, 0, 0.2), s + 0.01, 0.02, GOLD.hi, { back: true }); } });
  const p = b.world(-0.8, 1.8, zf + 1.1);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.2 });
}

export function cookieOven(b: Bag, lamps: Glow[], fire: Form): void {
  // 後面的木牆、磚窯、煙囪
  b.plank.box(0, 1.35, -1.55, 4.7, 2.7, 0.14, { color: '#9a6a48', ao: 0.8 });
  const [ox, oz] = [-1.15, -0.45];
  b.stone.lathe(ox, oz, [[1.35, 0], [1.35, 0.55], [1.22, 0.62]], 20, LILAC.mid);
  b.stone.lathe(ox, oz, Array.from({ length: 9 }, (_, i): [number, number] => { const a = (i / 8) * (Math.PI / 2); return [Math.cos(a) * 1.2 + 0.01, 0.6 + Math.sin(a) * 1.6]; }), 22, (j) => (j % 2 ? '#c87a5a' : '#b8684a'));
  b.stone.cyl(ox, 2.05, oz, 0.26, 0.22, 1.7, 10, LILAC.dark);
  b.stone.cyl(ox, 3.72, oz, 0.33, 0.33, 0.14, 10, LILAC.mid, 1, LILAC.dark);
  // 彎月形的窯口
  b.in(ox, 1.18, oz, 0.12, () => {
    b.plain.slab(roundShape(0.58, 22), 1.2, 0.2, '#6e3626', { side: '#8a4a36' });
    fire.m.copy(b.m);
    fire.slab(moonShape(0.47, -0.03, 0), 1.215, 0, '#ffffff');
    b.stone.box(0, -0.62, 1.15, 1.3, 0.1, 0.3, { color: LILAC.light });
  });
  // 棚子：奶油色和靛藍的條紋
  for (const x of [-2.25, 2.25]) for (const z of [-1.45, 1.55]) b.wood.box(x, 1.3, z, 0.13, 2.6, 0.13, { color: WOOD.dark });
  b.in(0, 0, 0, 0, () => awning(b, 4.9, 2.45, 0.35, 1.45, CREAM, '#3a4a8a', 11));
  b.plain.quad([[2.45, 2.87, 0.36], [2.45, 2.72, -1.7], [-2.45, 2.72, -1.7], [-2.45, 2.87, 0.36]], null, '#3a4a8a');
  b.plain.quad([[-2.45, 2.84, 0.36], [-2.45, 2.69, -1.7], [2.45, 2.69, -1.7], [2.45, 2.84, 0.36]], null, '#2c3a70', 0.7);
  counter(b, 4.3, 1.25, 0.92, '#b87a4c', '#dca878');
  // 一盤盤彎月餅乾
  for (const x of [-1.5, -0.35, 0.8]) {
    b.plain.box(x, 0.99, 1.3, 0.82, 0.03, 0.5, { color: '#d9d4cc' });
    for (let i = 0; i < 6; i += 1) b.in(x - 0.26 + (i % 3) * 0.26, 1.02, 1.18 + Math.floor(i / 3) * 0.23, 0.4 + i, () => b.plain.slab(moonShape(0.115), 0.04, 0.045, '#f0c060', { side: '#c98a3a' }), -Math.PI / 2);
  }
  b.plain.cyl(1.72, 0.96, 1.25, 0.18, 0.18, 0.34, 14, '#d8ecf6', 0.9, '#e8f4fa');
  b.plain.cyl(1.72, 0.97, 1.25, 0.185, 0.185, 0.18, 14, '#f0c060');
  b.plain.cyl(1.72, 1.3, 1.25, 0.2, 0.17, 0.08, 14, WOOD.base, 1, WOOD.light);
  for (const x of [-2.0, 2.0]) lantern(b, x, 2.0, 1.6, 0.8);
  b.in(-1.55, 3.35, 0.4, 0, () => { b.plain.slab(moonShape(0.52), 0.08, 0.16, GOLD.hi, { back: true, side: GOLD.dark }); b.plain.slab(starShape(0.14, 0.06, 5, 0, 0.26, 0.1), 0.06, 0.1, GOLD.hi, { back: true, side: GOLD.dark }); });
  board(b, 'cookie', 0.55, 3.16, 0.45, 2);
  const p = b.world(0, 1.9, 1.9);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.2 });
}

export const POTION_TONES = ['#7aff9a', '#c08aff', '#ff8ab0', '#7ad0ff', '#ffd36a'] as const;
export const KETTLE = { x: -2.55, z: 1.25 };
export function potionShop(b: Bag, lamps: Glow[]): void {
  const r = seeded(6262);
  const [x0, x1, z0, zf] = [-1.7, 2.3, -1.7, 0.75];
  const teal = '#5a8492';
  for (const [a, c, y0] of [[[x1, z0], [x0, z0], 0], [[x0, z0], [x0, zf], 0], [[x1, zf], [x1, z0], 0]] as const) b.plank.quad([[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], 2.6, c[1]], [a[0], 2.6, a[1]]], null, teal, [0.75, 0.75, 1, 1]);
  b.plank.box((x0 + x1) / 2, 2.35, zf, x1 - x0, 0.6, 0.08, { color: teal });
  for (const x of [x0, x1]) b.wood.box(x, 1.3, zf, 0.2, 2.6, 0.2, { color: '#3a2c30' });
  // 歪歪的尖屋頂：頂端往旁邊彎
  const cx = (x0 + x1) / 2;
  const cz = (z0 + zf) / 2;
  const corner = (u: number): [number, number] => { const q = u * 4; const i = Math.floor(Math.min(3.999, q)); const f = q - i; const P: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]]; return [P[i]![0] + (P[i + 1]![0] - P[i]![0]) * f, P[i]![1] + (P[i + 1]![1] - P[i]![1]) * f]; };
  b.roof.surf(4, 9, (u, v) => { const [a, c] = corner(u); const k = (1 - v) ** 1.45; const bend = v ** 3 * 0.95; return [cx + a * (2.55 * k + 0.02) + bend, 2.45 + 3.5 * v + 0.14 * (1 - v) ** 5, cz + c * (1.85 * k + 0.02)]; }, { color: '#5e5296', flat: true, uv: (u, v) => [u * 12, v * 3] });
  b.plain.quad([[cx - 2.5, 2.5, cz - 1.8], [cx + 2.5, 2.5, cz - 1.8], [cx + 2.5, 2.5, cz + 1.8], [cx - 2.5, 2.5, cz + 1.8]], null, '#2a2246', 0.8);
  for (const s of [-1, 1]) b.plain.box(cx, 2.5, cz + s * 1.86, 5.16, 0.07, 0.07, { color: GOLD.light });
  for (const s of [-1, 1]) b.plain.box(cx + s * 2.57, 2.5, cz, 0.07, 0.07, 3.76, { color: GOLD.light });
  b.crystal.ball([cx + 0.97, 6.0, cz], 0.14, '#9ff0a0', 10);
  // 裡面一排排發光的瓶子
  b.plain.quad([[x0, 0, z0 + 0.12], [x1, 0, z0 + 0.12], [x1, 2.5, z0 + 0.12], [x0, 2.5, z0 + 0.12]], null, '#22303a');
  for (const y of [0.95, 1.4, 1.85]) {
    b.wood.box(cx, y, z0 + 0.4, 3.8, 0.06, 0.42, { color: '#6e4630', along: true });
    for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.23 + r() * 0.08) {
      const q = pick(POTION_TONES, r());
      if (r() < 0.42) { b.crystal.cyl(x, y + 0.03, z0 + 0.42, 0.055, 0.05, 0.26, 8, q, 0.8); b.plain.cyl(x, y + 0.29, z0 + 0.42, 0.025, 0.03, 0.06, 6, '#c8a878'); } else { b.crystal.ball([x, y + 0.11, z0 + 0.42], 0.085, q, 9); b.plain.cyl(x, y + 0.18, z0 + 0.42, 0.028, 0.03, 0.09, 6, '#e8e0d0'); }
    }
  }
  b.in(cx, 0, 0, 0, () => counter(b, 3.7, 1.15, 0.92, '#5a4434', '#8a6850'));
  for (const [x, q] of [[-0.9, 0], [-0.5, 3], [0.35, 2], [1.3, 1], [1.7, 4]] as const) { b.crystal.ball([cx + x, 1.12, 1.25], 0.12, POTION_TONES[q], 12); b.plain.cyl(cx + x, 1.22, 1.25, 0.035, 0.045, 0.12, 8, '#e8e0d0'); b.plain.cyl(cx + x, 1.33, 1.25, 0.04, 0.035, 0.05, 8, WOOD.light); }
  board(b, 'potion', cx, 2.93, cz + 1.98, 2);
  for (const x of [x0 - 0.15, x1 + 0.15]) lantern(b, x, 1.98, 1.35, 0.8);
  // 三顆石頭架著的大黑鍋
  b.in(KETTLE.x, 0, KETTLE.z, 0, () => {
    for (let i = 0; i < 3; i += 1) { const a = i * 2.09 + 0.5; b.stone.box(Math.sin(a) * 0.42, 0.12, Math.cos(a) * 0.42, 0.28, 0.3, 0.28, { color: LILAC.base }); }
    b.plain.lathe(0, 0, [[0.2, 0.2], [0.46, 0.32], [0.62, 0.56], [0.6, 0.8], [0.5, 0.95], [0.56, 1.0], [0.58, 1.05], [0.5, 1.04]], 22, '#2a2a3c');
    b.plain.lathe(0, 0, [[0.5, 0.88], [0.5, 1.04]], 22, '#1a1a26', { inside: true });
    for (const s of [-1, 1]) b.plain.tube((k) => [s * (0.58 + Math.sin(k * Math.PI) * 0.13), 0.66 + k * 0.22, 0], 0.03, '#44445c', 8, 5);
    b.lamp.lathe(0, 0, [[0.2, 0.02], [0.05, 0.24]], 7, '#ffb060', { flat: true });
  });
  const p = b.world(cx, 1.9, 1.7);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.1, hue: '#b8ffd0' });
}

// ═══ 水晶占卜亭：正面朝 +z ═══
export function tent(b: Bag, lamps: Glow[]): void {
  const N = 16;
  const R = 1.95;
  const r = seeded(5150);
  for (let i = 0; i < N; i += 1) {
    const [a0, a1] = [(i / N) * 6.2832, ((i + 1) / N) * 6.2832];
    const color = i % 2 ? '#6e46ac' : '#54308c';
    const at = (u: number, v: number): V3 => { const a = a0 + (a1 - a0) * u; const q = (R + 0.35) * (1 - v) ** 1.25 + 0.03; return [Math.sin(a) * q, 2.25 + 1.75 * v, Math.cos(a) * q]; };
    b.plain.surf(2, 6, at, { color });
    b.plain.surf(2, 6, (u, v) => { const p = at(u, v); return [p[0], p[1] - 0.05, p[2]]; }, { color: '#34205a', flip: true });
    // 金色的半圓花邊
    const am = (a0 + a1) / 2;
    b.in(Math.sin(am) * (R + 0.35), 2.27, Math.cos(am) * (R + 0.35), am, () => { const q = ((R + 0.35) * Math.PI) / N; b.plain.slab([[-q, 0], ...Array.from({ length: 7 }, (_, k): [number, number] => [-Math.cos((k / 6) * Math.PI) * q, -Math.sin((k / 6) * Math.PI) * 0.26]), [q, 0]], 0.02, 0.03, GOLD.light, { back: true }); b.plain.ball([0, -0.32, 0], 0.045, GOLD.hi, 7); });
    // 後面、兩邊的布牆（正面空著）
    const front = Math.abs(Math.atan2(Math.sin(am), Math.cos(am)));
    if (front < 0.85) continue;
    const drape = (u: number, v: number): V3 => { const a = a0 + (a1 - a0) * u; const q = R - 0.05 + Math.sin(u * Math.PI * 4) * 0.05; return [Math.sin(a) * q, v * 2.3, Math.cos(a) * q]; };
    b.plain.surf(6, 1, drape, { color: i % 2 ? '#7a3680' : '#6a2e6e', shade: (_, v) => 0.75 + 0.25 * v });
    b.plain.surf(6, 1, (u, v) => { const p = drape(u, v); return [p[0] * 0.98, p[1], p[2] * 0.98]; }, { color: '#2e1c54', flip: true });
  }
  for (let i = 0; i < 26; i += 1) { const a = r() * 6.28; const v = 0.08 + r() * 0.5; const q = (R + 0.35) * (1 - v) ** 1.25 + 0.06; b.in(Math.sin(a) * q, 2.25 + 1.75 * v, Math.cos(a) * q, a, () => b.plain.slab(starShape(0.075 + r() * 0.04, 0.03, i % 3 ? 4 : 5), 0.03, 0.01, GOLD.hi), -0.75); }
  b.plain.rod([0, 3.95, 0], [0, 4.35, 0], 0.035, GOLD.light);
  b.plain.slab(moonShape(0.2, 0, 4.52), 0.03, 0.06, GOLD.hi, { back: true });
  for (const s of [-1, 1]) { const a = s * 0.82; b.wood.cyl(Math.sin(a) * R, 0, Math.cos(a) * R, 0.06, 0.06, 2.3, 8, WOOD.dark); lantern(b, Math.sin(a) * R, 1.95, Math.cos(a) * R + 0.16, 0.7); }
  // 桌子、水晶球的座（球在 magic.ts，會發光）
  b.plain.cyl(0, 0, 0.75, 0.62, 0.56, 0.74, 18, '#2a3a7a', 0.7, '#3a4c94');
  b.plain.ring(0, 0.1, 0.75, 0.62, 0.03, GOLD.light, 20, 5);
  b.plain.cyl(0, 0.74, 0.75, 0.17, 0.11, 0.1, 12, GOLD.base, 1, GOLD.light);
  b.in(-1.75, 0, 1.75, 0.25, () => { b.wood.box(0, 0.5, 0, 0.07, 1, 0.07, { color: WOOD.dark }); b.wood.box(0, 1.16, 0, 0.92, 0.58, 0.07, { color: WOOD.dark }); b.label('seer', 0, 1.16, 0.045, 0.82); });
  const p = b.world(0, 1.7, 1.2);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 0.9, hue: '#d8b8ff' });
}

// ═══ 星光大樹 ═══
export interface Crown { x: number; y: number; z: number; r: number }
export function starTree(b: Bag, x: number, y: number, z: number, r: Rand): Crown[] {
  b.at(x, y, z);
  // 扭轉的銀紫色樹幹：三股纏在一起
  for (let i = 0; i < 3; i += 1) b.bark.tube((k) => { const a = i * 2.09 + k * 2.6; const q = 0.62 * (1 - k * 0.45) ** 1.3; return [Math.sin(a) * q, -0.3 + k * 5.2, Math.cos(a) * q]; }, (k) => 0.74 * (1 - k * 0.5) + 0.35 * (1 - k) ** 5, i ? '#8a7298' : '#a48cb4', 16, 9);
  for (let i = 0; i < 7; i += 1) { const a = i * 0.9 + 0.3; b.bark.tube((k) => [Math.sin(a) * (0.7 + k * 1.9), 0.5 * (1 - k) ** 2 - 0.12, Math.cos(a) * (0.7 + k * 1.9)], (k) => 0.3 * (1 - k * 0.8), '#7a6488', 6, 6); }
  const crowns: Crown[] = [];
  const arms: [number, number, number, number][] = [[0.3, 3.6, 6.4, 2.5], [1.5, 3.4, 6.9, 2.4], [2.7, 3.7, 6.2, 2.4], [3.9, 3.3, 7, 2.5], [5.1, 3.6, 6.5, 2.4], [0.9, 1.5, 8.7, 2.5], [3.4, 1.7, 8.9, 2.6], [5.6, 1.2, 9.5, 2.2]];
  for (const [a, d, h, q] of arms) {
    b.bark.tube((k) => [Math.sin(a) * d * k ** 0.8, 4 + (h - 4.2) * k ** 1.3, Math.cos(a) * d * k ** 0.8], (k) => 0.34 * (1 - k * 0.75), '#8a7298', 8, 7);
    const c = { x: x + Math.sin(a) * d, y: y + h, z: z + Math.cos(a) * d, r: q };
    crowns.push(c);
    blob(b.leaf, { x: c.x, y: c.y, z: c.z, rx: q, ry: q * 0.66, n: 78, size: 1.05, tones: ['#ffffff', '#e4fbf8', '#d2f0f4', '#fff0fa'] }, r, 0.6);
  }
  return crowns;
}
export function stoneBench(b: Bag): void {
  for (const x of [-0.72, 0.72]) b.stone.box(x, 0.19, 0, 0.34, 0.42, 0.46, { color: LILAC.dark, ao: 0.7 });
  b.stone.box(0, 0.44, 0, 2.2, 0.15, 0.62, { color: LILAC.light, top: LILAC.hi });
  for (const [x, z, w] of [[-0.86, 0.16, 0.4], [0.84, -0.12, 0.46], [0.2, -0.24, 0.3]] as const) b.plain.ball([x, 0.52, z], [w * 0.5, 0.025, 0.1], '#6fae86', 8);
  for (const x of [-0.98, 1.0]) b.plain.ball([x, 0.56, 0.12], 0.04, x < 0 ? '#ffd6f2' : '#bff6ff', 6);
}
// 露台的木長椅：矮椅背在後面（-z），兩邊深藍的柱子、金球
export function moonBench(b: Bag): void {
  for (const x of [-1.12, 1.12]) { b.plain.box(x, 0.42, -0.22, 0.09, 0.84, 0.09, { color: IRON }); b.plain.box(x, 0.22, 0.2, 0.09, 0.44, 0.09, { color: IRON }); b.plain.box(x, 0.6, 0, 0.07, 0.05, 0.5, { color: IRON }); b.plain.ball([x, 0.9, -0.22], 0.07, GOLD.light, 9); }
  for (let i = 0; i < 4; i += 1) b.wood.box(0, 0.44, -0.18 + i * 0.13, 2.24, 0.05, 0.115, { color: i % 2 ? '#c08552' : '#b5794a', along: true });
  for (const y of [0.62, 0.78]) b.wood.box(0, y, -0.235, 2.24, 0.1, 0.045, { color: '#b07a4c', along: true });
}

// ═══ 星象儀（不動的部分）：石座、黃銅柱、子午環 ═══
export const SUN_Y = 3.35;
export function orreryBase(b: Bag): void {
  b.at(ORRERY.x, 0, ORRERY.z, 0.95);
  b.stone.lathe(0, 0, [[1.05, 0], [1.05, 0.3], [0.85, 0.36], [0.85, 0.62], [0.6, 0.7], [0.5, 0.95]], 8, (j) => (j % 2 ? LILAC.light : LILAC.base), { flat: true });
  b.plain.lathe(0, 0, [[0.34, 0.95], [0.16, 1.1], [0.11, 1.6], [0.18, 1.75], [0.1, 1.9], [0.08, SUN_Y - 0.4]], 14, GOLD.base);
  b.plain.tube((k) => { const a = (k - 0.5) * 1.36 * Math.PI; return [Math.sin(a) * 3.1, SUN_Y + Math.cos(a) * 3.1, 0]; }, 0.06, GOLD.dark, 40, 6);
  b.plain.rod([-0.95, 1.05, 0], [-2.61, SUN_Y - 1.66, 0], 0.045, GOLD.dark);
  b.plain.rod([0.95, 1.05, 0], [2.61, SUN_Y - 1.66, 0], 0.045, GOLD.dark);
}

// ═══ 傳送陣的石台、四根水晶石柱 ═══
export const PILLARS: readonly (readonly [number, number])[] = [[-3.5, -1.9], [3.5, -1.9], [-3.3, 2.5], [3.3, 2.5]];
export function portalStage(b: Bag): void {
  b.at(PORTAL.x, 0, PORTAL.z);
  b.stone.disc(0, 0.014, 0, PORTAL.r + 0.25, 48, LILAC.mid);
  b.stone.disc(0, 0.02, 0, PORTAL.r + 0.05, 48, '#6a5f92');
  b.plain.ring(0, 0.012, 0, PORTAL.r + 0.24, 0.03, GOLD.base, 48, 4);
  for (const [x, z] of PILLARS) {
    b.stone.box(x, 0.12, z, 0.72, 0.28, 0.72, { color: LILAC.dark });
    b.stone.box(x, 0.85, z, 0.46, 1.3, 0.46, { color: LILAC.light, ao: 0.7 });
    b.stone.box(x, 1.55, z, 0.64, 0.16, 0.64, { color: LILAC.hi });
    for (const [dx, dz] of [[0.235, 0], [-0.235, 0], [0, 0.235], [0, -0.235]] as const) b.crystal.box(x + dx, 0.9, z + dz, dx ? 0.02 : 0.07, 0.62, dz ? 0.02 : 0.07, { color: CYAN });
  }
}
export function signpost(b: Bag): void {
  b.wood.cyl(0, -0.1, 0, 0.09, 0.07, 2.9, 8, WOOD.dark);
  b.plain.ball([0, 2.88, 0], 0.11, GOLD.light, 10);
  for (const [key, y, ry, s] of [['orrery', 2.5, 0.5, 1], ['tree', 2.08, -0.45, -1], ['islet', 1.66, 0.2, 1], ['portal', 1.24, -0.12, -1]] as const) b.in(0, y, 0, ry, () => { b.label(key, s * 0.72, 0, 0.12, 1.3); b.wood.slab(s > 0 ? [[0.03, -0.19], [1.4, -0.19], [1.62, 0], [1.4, 0.19], [0.03, 0.19]] : [[-0.03, -0.19], [-0.03, 0.19], [-1.4, 0.19], [-1.62, 0], [-1.4, -0.19]], 0.11, 0.07, WOOD.base, { back: true, side: WOOD.dark }); });
}
// 大書堆：三本巨大的書疊在一起，最上面一本攤開、夾著絲帶
export function giantBooks(b: Bag): void {
  b.in(0, 0, 0, 0.1, () => closedBook(b.plain, 0, 0, 0, 3.4, 0.86, 2.5, '#8064a2'));
  b.in(0.15, 0.86, 0, -0.22, () => closedBook(b.plain, 0, 0, 0, 2.9, 0.72, 2.2, '#2f8f83'));
  b.in(-0.1, 1.58, 0, 0.16, () => closedBook(b.plain, 0, 0, 0, 2.6, 0.62, 2, '#c0504d'));
  b.in(0, 2.2, 0, 0.45, () => {
    b.plain.box(0, 0.04, 0, 2, 0.08, 1.4, { color: '#5a3a7a' });
    for (const s of [-1, 1]) b.plain.surf(6, 1, (u, v) => { const q = s > 0 ? u : 1 - u; return [s * q * 0.95, 0.09 + 0.17 * Math.sin(Math.PI * Math.min(1, q * 1.05 + 0.06)), 0.66 - v * 1.32]; }, { color: PAPER, shade: (u) => 0.82 + 0.18 * Math.min(1, (s > 0 ? u : 1 - u) * 4) });
    b.plain.box(0.4, -0.25, 0.71, 0.12, 0.7, 0.02, { color: '#d8382a' });
  });
}
export function flyingDais(b: Bag): void {
  b.stone.lathe(0, 0, [[1.75, -0.2], [1.75, 0.16], [1.6, 0.22]], 28, LILAC.base);
  b.stone.disc(0, 0.22, 0, 1.6, 28, LILAC.hi);
  b.plain.ring(0, 0.22, 0, 1.45, 0.035, GOLD.light, 32, 4);
  b.in(0, 0.232, 0, 0, () => b.plain.slab(starShape(1.1, 0.42, 8), 0, 0, GOLD.base), -Math.PI / 2);
}

// ═══ 星空露台：木地板、欄杆、底下的支架 ═══
export function deck(b: Bag): void {
  b.at(0, 0, 0);
  const { x0, x1, z0, z1, y } = DECK;
  b.plank.box((x0 + x1) / 2, y - 0.06, (z0 + z1) / 2, x1 - x0, 0.12, z0 - z1, { color: '#a98c8e', ao: 0.8 });
  for (const [x, z, w, d] of [[(x0 + x1) / 2, z1, x1 - x0, 0.2], [x0, (z0 + z1) / 2, 0.2, z0 - z1], [x1, (z0 + z1) / 2, 0.2, z0 - z1]] as const) b.wood.box(x, y - 0.2, z, w + 0.1, 0.42, d + 0.1, { color: WOOD.dark });
  // 伸出島外的部分：斜斜的撐木
  for (let x = x0 + 0.6; x < x1; x += 2.9) { b.wood.rod([x, y - 0.2, z1 + 0.2], [x * 0.75, -6, z1 + 4.6], 0.15, '#6a4028', 7); b.wood.box(x, y - 0.3, z1 + 3, 0.2, 0.26, 6, { color: WOOD.dark }); }
  for (const z of [-30, -34, -42]) b.wood.rod([x1, y - 0.2, z], [x1 - 3, -5, z + 0.5], 0.14, '#6a4028', 7);
  const rail = (from: readonly [number, number], to: readonly [number, number]) => { const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3.2)); return Array.from({ length: n + 1 }, (_, i): [number, number] => [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]); };
  balustrade(b, rail([x0 + 0.2, -27], [x0 + 0.2, z1 + 0.2]), y);
  balustrade(b, rail([x0 + 0.2, z1 + 0.2], [x1 - 0.2, z1 + 0.2]).slice(1), y);
  balustrade(b, rail([x1 - 0.2, z1 + 0.2], [x1 - 0.2, -40.8]).slice(1), y);
  balustrade(b, rail([x1 - 0.2, -37], [x1 - 0.2, -27]), y);
}
// 望遠鏡：黃銅的，對著月亮
export function telescope(b: Bag): void {
  for (let i = 0; i < 3; i += 1) { const a = i * 2.094 + 0.4; b.wood.rod([Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], [0, 1.15, 0], 0.035, WOOD.base); }
  b.plain.ball([0, 1.2, 0], 0.09, GOLD.dark, 9);
  b.in(0, 1.28, 0, 0, () => { b.plain.cyl(0, -0.5, 0, 0.075, 0.095, 0.62, 12, GOLD.dark); b.plain.cyl(0, 0.1, 0, 0.1, 0.12, 0.62, 12, GOLD.base); b.plain.ring(0, 0.72, 0, 0.12, 0.02, GOLD.hi, 14, 5); b.crystal.disc(0, 0.715, 0, 0.11, 12, CYAN); }, -1.2);
}

// ═══ 吊橋：木板（wood）、繩子和柱子（rope）都會晃 ═══
export function bridge(b: Bag, planks: Form, ropes: Form): void {
  const { a, b: e, len } = BRIDGE;
  const [ux, uz] = [(e.x - a.x) / len, (e.z - a.z) / len];
  const ry = Math.atan2(-uz, ux);
  const n = Math.round(len / 0.36);
  for (let i = 0; i <= n; i += 1) { const u = i / n; planks.at(a.x + ux * len * u, deckAt(u), a.z + uz * len * u, ry); planks.box(0, -0.03, 0, 0.3, 0.07, 2.3, { color: ['#b07a4c', '#c08a58', '#a06c42'][i % 3]!, along: false }); }
  const P = (u: number, lat: number, y: number): V3 => [a.x + ux * len * u - uz * lat, deckAt(u) + y, a.z + uz * len * u + ux * lat];
  ropes.at(0, 0, 0);
  for (const s of [-1, 1]) {
    ropes.tube((k) => P(k, s * 1.12, 0.92 + 0.16 * (2 * k - 1) ** 2), 0.035, '#d8c49a', 24, 5);
    ropes.tube((k) => P(k, s * 1.12, 0.45), 0.02, '#c4ae82', 24, 4);
    ropes.tube((k) => P(k, s * 1.05, -0.06), 0.04, '#a08a62', 24, 4);
    for (let i = 1; i < 16; i += 1) ropes.rod(P(i / 16, s * 1.12, -0.05), P(i / 16, s * 1.12, 0.93), 0.016, '#c4ae82', 4);
  }
  b.at(0, 0, 0);
  for (const [u, k] of [[0, -0.12], [1, 0.12]] as const) for (const s of [-1, 1]) { const q = P(u, s * 1.2, 0); const [x, z] = [q[0] + ux * k, q[2] + uz * k]; b.wood.cyl(x, q[1] - 0.8, z, 0.13, 0.11, 2.2, 8, WOOD.dark); b.plain.rod([x, q[1] + 1.3, z], [x - uz * s * 0.42, q[1] + 1.36, z + ux * s * 0.42], 0.03, IRON); lantern(b, x - uz * s * 0.42, q[1] + 1.08, z + ux * s * 0.42, 0.85); }
}

// ═══ 浮空島 ═══
// 島的頂面：一圈圈的格子
export function isleTop(list: readonly Isle[], fine: number): BufferGeometry {
  const [pos, paved, tint, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const i of list) {
    const base = pos.length / 3;
    const [N, M] = [Math.round((i.rz > 20 ? 190 : 60) * fine), Math.round((i.rz > 20 ? 72 : 20) * fine)];
    for (let j = 0; j <= M; j += 1) for (let n = 0; n < N; n += 1) {
      const p = rimAt(i, (n / N) * 6.283185, j / M);
      pos.push(p.x, topAt(i, p.x, p.z), p.z);
      paved.push(pavedAt(p.x, p.z));
      const k = 0.9 + noise(p.x * 0.23 + 4, p.z * 0.23) * 0.14 + noise(p.x * 0.9, p.z * 0.9 + 7) * 0.07;
      tint.push(k, k, k * 1.02);
      if (j < M) { const [a, b] = [base + j * N + n, base + j * N + ((n + 1) % N)]; idx.push(a, b, b + N, a, b + N, a + N); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(paved, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const STRATA = ['#6f8a7a', '#9a86bc', '#8a76ae', '#7d6a9e', '#8672a8', '#6c5a92', '#5e4e84', '#524478', '#45386a'];
// 島底下：一層層的紫色岩石、倒掛的尖石、嵌在裡面的水晶
export function underside(b: Bag, i: Isle, r: Rand, fine = 1): void {
  const [N, M] = [Math.round((i.rz > 20 ? 110 : 48) * fine), Math.round((i.rz > 20 ? 26 : 14) * fine)];
  const at = (n: number, j: number): V3 => {
    const [a, v] = [((n % N) / N) * 6.283185, j / M];
    const bell = Math.sin(Math.PI * Math.min(1, v * 1.02));
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const k = Math.max(0, (1 - v ** 1.7) ** 0.85 + bell * (noise(ca * 2.6 + i.seed * 3, sa * 2.6 + v * 3) * 0.17 + noise(ca * 9 + i.seed, sa * 9 + v * 9) * 0.08) + 0.03 * bell * Math.sign(Math.sin(v * 24 + noise(ca * 3, sa * 3) * 2)));
    const e = edge(a, i.seed) * k;
    return [i.x + ca * i.rx * e, i.y - 0.62 - i.depth * 0.9 * v + bell * noise(ca * 3.3 + 7, sa * 3.3 + i.seed) * i.depth * 0.13, i.z + sa * i.rz * e];
  };
  b.at(0, 0, 0);
  const g = b.rock;
  const cell = (2 * Math.PI * Math.sqrt((i.rx ** 2 + i.rz ** 2) / 2)) / N;
  for (let j = 0; j < M; j += 1) for (let n = 0; n < N; n += 1) {
    const p = at(n, j);
    const tone = STRATA[Math.min(8, Math.max(0, Math.floor(((i.y - p[1]) / i.depth) * 9 + noise(p[0] * 0.3, p[2] * 0.3) * 0.7)))]!;
    const [u, v, w, h] = [n * cell * 0.2, -j * (i.depth / M) * 0.2, cell * 0.2, (i.depth / M) * 0.2];
    g.quad([at(n + 1, j + 1), at(n, j + 1), p, at(n + 1, j)], [[u + w, v - h], [u, v - h], [u, v], [u + w, v]], tone, 0.88 + r() * 0.2);
    if (j > 0 && j < M * 0.6 && r() < (i.rz > 20 ? 0.02 : 0.03)) {
      const out = Math.atan2(p[0] - i.x, p[2] - i.z);
      b.in(p[0], p[1], p[2], out, () => { const pink = r() < 0.4; b.gem(0, 0, 0, 1 + r() * 1.1, 0.42, pink ? '#f39ad0' : '#7fe0f0'); b.gem(0.32, 0, 0, 0.7, 0.3, pink ? '#d77ab8' : '#5cc4dc', 0, -0.4); b.gem(-0.28, 0, 0, 0.55, 0.28, pink ? '#ffc0e6' : '#b8f3ff', 0, 0.5); }, 1.15);
    }
  }
  for (let q = 0; q < (i.rz > 20 ? 22 : 8); q += 1) {
    const p = rimAt(i, r() * 6.283, 0.12 + r() * 0.62);
    const k = Math.hypot((p.x - i.x) / i.rx, (p.z - i.z) / i.rz);
    const y = i.y - i.depth * (0.84 - 0.55 * k * k);
    g.lathe(p.x, p.z, [[0.05, y - i.depth * (0.14 + r() * 0.2)], [i.depth * (0.035 + r() * 0.03), y + 1.6]], 7, STRATA[6 + (q % 3)]!, { flat: true });
  }
}
// 邊緣垂下來的藤蔓
export function fringe(b: Bag, i: Isle, n: number, r: Rand): void {
  for (let k = 0; k < n; k += 1) {
    const a = r() * 6.283;
    const p = rimAt(i, a, 1.0);
    tuft(b.grass, r, p.x, i.y - 0.75, p.z, 0.9, 0.5, '#d8f4e4', 2);
    if (k % 3) continue;
    const l = 1 + r() * 3;
    b.at(0, 0, 0);
    b.plain.tube((q) => [p.x + Math.cos(a) * 0.12 + Math.sin(q * 5 + k) * 0.08, i.y - 0.6 - q * l, p.z + Math.sin(a) * 0.12], 0.03, '#4c7a5c', 6, 3);
    for (let j = 1; j < 5; j += 1) blob(b.bush, { x: p.x + Math.cos(a) * 0.15, y: i.y - 0.6 - (j / 5) * l, z: p.z + Math.sin(a) * 0.15, rx: 0.16, ry: 0.16, n: 3, size: 0.34, tones: ['#ffffff'] }, r);
  }
}
// 遠方的小島：0 小屋、1 樹、2 石拱門。半徑 5 公尺
export function farIsle(kind: number): { body: Form; glow: Form } {
  const [g, lit] = [new Form(), new Form()];
  const r = seeded(300 + kind * 17);
  const seed = kind * 3.1 + 1;
  const N = 20;
  const at = (n: number, j: number): V3 => { const a = ((n % N) / N) * 6.2832; const v = j / 7; const e = edge(a, seed) * (1 + noise(Math.cos(a) * 2 + seed, Math.sin(a) * 2 + v * 4) * 0.2) * Math.max(0, (1 - v ** 1.4) ** 0.9); return [Math.cos(a) * 5 * e, j ? -0.2 - v * (5 + kind) : 0, Math.sin(a) * 5 * e]; };
  for (let j = 0; j < 7; j += 1) for (let n = 0; n < N; n += 1) g.quad([at(n + 1, j + 1), at(n, j + 1), at(n, j), at(n + 1, j)], null, ['#5a8a70', '#8a78ae', '#7d6a9e', '#8672a8', '#6c5a92', '#5e4e84', '#524478'][j]!, 0.9 + r() * 0.16);
  for (let n = 0; n < N; n += 1) g.quad([[0, 0.5, 0], [0, 0.5, 0], at(n + 1, 0), at(n, 0)], null, n % 3 ? '#6cad8c' : '#5c9a7e', 1, [0, 1, 0]);
  const tree = (x: number, z: number, h: number) => { g.cyl(x, 0.2, z, 0.16, 0.1, h * 0.5, 5, '#6a5478'); g.ball([x, h * 0.72, z], [h * 0.34, h * 0.3, h * 0.34], '#3f8a86', 8); g.ball([x - h * 0.1, h * 0.86, z + h * 0.08], [h * 0.22, h * 0.18, h * 0.22], '#5fb0a0', 7); };
  if (kind === 0) { g.box(-0.6, 1.3, 0, 2.4, 2, 2, { color: '#efe2d0', ao: 0.8 }); g.lathe(-0.6, 0, [[2.05, 2.2], [0.05, 4.5]], 4, '#5c52aa', { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25 }); lit.box(-0.9, 1.3, 1.01, 0.5, 0.7, 0.05, { color: '#ffffff' }); lit.box(-0.9, 1.3, -1.01, 0.5, 0.7, 0.05, { color: '#ffffff' }); lit.box(0.62, 1.3, 0, 0.05, 0.7, 0.5, { color: '#ffffff' }); tree(2.4, 0.5, 2.6); } else if (kind === 1) { tree(0.2, 0, 4.6); tree(-2.4, 0.8, 2.2); tree(2.3, -1, 2.6); } else {
    for (const s of [-1, 1]) g.box(s * 1.3, 1.6, 0, 0.7, 3, 0.8, { color: '#d9cfe4', ao: 0.8 });
    g.slab(hoop(3.3, 1.75, 1.9, 1.0).map(([x, y]) => [x, y + 3]), 0.4, 0.8, '#d9cfe4', { back: true, side: '#bab2cc' });
    lit.slab(archShape(1.86, 3.6, 0.4), 0, 0, '#a8dcff', { back: true });
    tree(3, 0.4, 1.8);
  }
  return { body: g, glow: lit };
}
// 瀑布：一條條從島邊掉進雲裡。x、z 是島邊、y 上面、a 朝外的角度（cos、sin）
export interface Fall { x: number; y: number; z: number; a: number; w: number; h: number }
export function fallsGeo(list: readonly Fall[]): BufferGeometry {
  const f = new Form();
  for (const q of list) for (const layer of [0, 1]) f.surf(6, 16, (u, v) => { const k = 1 - v; const s = u - 0.5; const out = -0.7 + 1.6 * Math.sqrt(k) + layer * 0.16 - s * s * 0.7; const w = q.w * (1 + k * 0.4) * (layer ? 0.7 : 1); return [q.x + Math.cos(q.a) * out + Math.sin(q.a) * s * w, q.y - q.h * k ** 1.35, q.z + Math.sin(q.a) * out - Math.cos(q.a) * s * w]; }, { color: '#ffffff', uv: (u, v) => [u + layer * 3, 1 - v], shade: () => q.h / 30 });
  return f.build();
}
export const onDeck = (x: number, z: number) => x > DECK.x0 - 0.4 && x < DECK.x1 + 0.4 && z < DECK.z0 && z > DECK.z1 - 0.4;
export const nearWay = (x: number, z: number, d: number) => nearest(x, z).dist < d;
export const islandOf = (x: number, z: number): Isle => (rimOf(ISLET, x, z) < 1.05 ? ISLET : MAIN);
