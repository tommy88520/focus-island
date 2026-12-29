// 雲頂試煉塔的造型：天穹擂台（石牆、星圖圓頂、下沉式觀眾席、火盆）、塔身和石階、頂樓露台、玻璃電梯、遠方浮在雲上的山。
// 顏色、東西的樣子照 2D 的 skytowerArt.ts：暖灰的石頭、金色點綴、深紅的布、靛藍的瓦。
import { Color, CylinderGeometry, Float32BufferAttribute, Matrix4, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { disc, px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Lamp } from '../build';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { AT, BENCH_B, DOOR, GATE, HALL, LIFT, LIFT_AT, PATH, PIT_Y, PORCH, RING, STAGE_Y, SUN_B, TOP, UP, heightAt, polar, tierR, toWorld, vaultAt, type XZ } from './skytowerPath';

type V3 = [number, number, number];
type UV = [number, number];
export type Rand = () => number;
const D = Math.PI / 180;
const UV4: UV[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

export const STONE = { hi: '#f3ead9', light: '#e4d8c4', base: '#cdbfa8', mid: '#b4a48c', dark: '#8e7f6d', deep: '#665a4f' };
export const GOLD = { hi: '#fbe6a4', base: '#dcb158', dark: '#a2772d' };
export const RED = { hi: '#cc5a5e', base: '#a3343b', dark: '#73232d' };
export const INDIGO = { hi: '#6b70b2', base: '#40447f', dark: '#2a2c58' };
export const TEAL = { hi: '#6cc2b6', base: '#2f8a83', dark: '#1f5f5c' };
export const WOOD = { hi: '#c8925e', base: '#9a6a42', dark: '#6b472c', deep: '#4a3020' };
export const BRONZE = { hi: '#efcd85', base: '#b88d46', dark: '#7c5b2b' };
// 塔往下延伸到多深（整片藏在雲裡）
export const DEEP = -50;
const NECK = 7.3;

// ═══ 貼圖 ═══
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const SANS = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
// 石牆：一塊 1 × 0.5 公尺（貼圖 4 公尺一張），接近白色，顏色用頂點色乘上去
export const brickTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#b3a690', 0, 0, 64, 64);
  for (let j = 0; j < 8; j += 1) for (let i = -1; i < 5; i += 1) {
    const x = i * 16 + (j % 2) * 8;
    px(c, pick(['#f4eee2', '#ebe3d4', '#e2d8c6', '#f8f3ea', '#ece2d0'], r()), x, j * 8, 15, 7);
    px(c, '#fffcf4', x, j * 8, 15, 1);
    px(c, '#cfc3ae', x, j * 8 + 6, 15, 1);
    for (let k = 0; k < 3; k += 1) if (r() < 0.5) px(c, pick(['#d8ccb8', '#fffaf0'], r()), x + 1 + Math.floor(r() * 12), j * 8 + 2 + Math.floor(r() * 3), 1 + Math.floor(r() * 2), 1);
  }
}, 137));
// 大石板地（2 × 1 公尺一塊）
export const slabTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#b8a88e', 0, 0, 64, 64);
  for (let j = 0; j < 4; j += 1) for (let i = -1; i < 3; i += 1) {
    const x = i * 32 + (j % 2) * 16;
    px(c, pick(['#efe6d6', '#e6dcc9', '#f5ede0', '#e0d5c0'], r()), x, j * 16, 31, 15);
    px(c, '#fffaf0', x, j * 16, 31, 1);
    for (let k = 0; k < 9; k += 1) px(c, pick(['#d9cdb8', '#fbf5ea'], r()), x + 1 + Math.floor(r() * 28), j * 16 + 2 + Math.floor(r() * 12), 1 + Math.floor(r() * 3), 1);
  }
}, 138));
export const shingleTexture = () => tile(paint(32, 32, (c, r) => {
  px(c, '#8f93b8', 0, 0, 32, 32);
  for (let j = 0; j < 4; j += 1) for (let i = -1; i < 5; i += 1) {
    const x = i * 8 + (j % 2) * 4;
    const tone = pick(['#ffffff', '#eceef8', '#dcdff0'], r());
    px(c, tone, x, j * 8, 7, 6); px(c, tone, x + 1, j * 8 + 6, 5, 1); px(c, '#c0c4de', x, j * 8, 7, 1);
  }
}, 139));
// 圓頂裡面的星圖：靛藍底、金色的星座連線、一圈月相
export const domeTexture = () => tile(paint(512, 512, (c, r) => {
  const g = c.createRadialGradient(256, 256, 20, 256, 256, 256);
  g.addColorStop(0, '#6a70c0'); g.addColorStop(0.45, '#464b96'); g.addColorStop(1, '#2e3170');
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i += 1) px(c, pick(['#3b3f86', '#5157a4', '#33377a'], r()), Math.floor(r() * 512), Math.floor(r() * 512), 3, 2);
  for (let i = 0; i < 420; i += 1) { const a = r() * 6.283; const d = 40 + Math.sqrt(r()) * 200; px(c, pick(['#fff4d0', '#f6dc98', '#cfd4ff'], r()), Math.floor(256 + Math.cos(a) * d), Math.floor(256 + Math.sin(a) * d), r() < 0.2 ? 2 : 1, r() < 0.2 ? 2 : 1); }
  const circle = (rad: number, w: number, color: string) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(256, 256, rad, 0, 7); c.stroke(); };
  circle(52, 3, GOLD.base); circle(150, 2, '#b8934e'); circle(236, 4, GOLD.base); circle(228, 1, GOLD.hi);
  // 十二個星座：隨便連的虛構圖案
  for (let k = 0; k < 12; k += 1) {
    const a0 = (k / 12) * 6.283 + 0.26;
    const dots: UV[] = Array.from({ length: 6 }, (_, i) => { const a = a0 + (r() - 0.5) * 0.4; const d = 74 + i * 26 + r() * 12; return [256 + Math.cos(a) * d, 256 + Math.sin(a) * d]; });
    c.strokeStyle = 'rgba(240,206,130,0.75)';
    c.lineWidth = 1.5;
    c.beginPath();
    dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    for (const [x, y] of dots) { disc(c, GOLD.base, x, y, 4); disc(c, '#fff6d0', x, y, 2.4); }
    const m = (k / 12) * 6.283;
    const [mx, my] = [256 + Math.cos(m) * 212, 256 + Math.sin(m) * 212];
    disc(c, GOLD.hi, mx, my, 9);
    disc(c, '#353a7e', mx + (k - 6) * 2.6, my, 8.4);
  }
}, 140));
const star = (c: CanvasRenderingContext2D, x: number, y: number, long: number, short: number, inner: number) => {
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? short : long;
    for (const [s, color] of [[-1, GOLD.hi], [1, GOLD.dark]] as const) {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + (s * Math.PI) / 8) * inner, y + Math.sin(a + (s * Math.PI) / 8) * inner); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.closePath(); c.fill();
    }
  }
};
// 露台地上的羅盤（登頂碑站在中間）
export const compassTexture = () => cutout(paint(192, 192, (c) => {
  for (const [r, color] of [[95, STONE.deep], [92, GOLD.base], [89, INDIGO.dark], [68, GOLD.base], [66, '#efe6d3']] as const) disc(c, color, 96, 96, r);
  for (let i = 0; i < 24; i += 1) { const a = (i / 24) * 6.283; const n = i % 3 ? 2 : 5; px(c, i % 3 ? '#c8a860' : GOLD.hi, Math.round(96 + Math.cos(a) * 78 - n / 2), Math.round(96 + Math.sin(a) * 78 - n / 2), n, n); }
  star(c, 96, 96, 86, 48, 20);
}, 1));
// 擂台的檯面：金環、紅環、開始線、八角星
export const stageTexture = () => cutout(paint(192, 192, (c, r) => {
  disc(c, '#ece2cf', 96, 96, 95.5);
  for (let i = 0; i < 700; i += 1) { const a = r() * 6.283; const d = Math.sqrt(r()) * 92; px(c, pick(['#e2d6c0', '#f6eee0', '#d8cbb4'], r()), Math.floor(96 + Math.cos(a) * d), Math.floor(96 + Math.sin(a) * d), 2, 1); }
  const circle = (rad: number, w: number, color: string) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(96, 96, rad, 0, 7); c.stroke(); };
  circle(94, 3, STONE.mid); circle(82, 4, GOLD.base); circle(52, 5, '#b4525a');
  for (const x of [60, 130]) px(c, '#b4525a', x, 84, 2, 24);
  star(c, 96, 96, 26, 14, 6);
}, 6));
export const sandTexture = () => tile(paint(32, 32, (c, r) => {
  px(c, '#ecdcb8', 0, 0, 32, 32);
  for (let i = 0; i < 240; i += 1) px(c, pick(['#dfcca4', '#f6e9ca', '#d4bf96'], r()), Math.floor(r() * 32), Math.floor(r() * 32), 1 + Math.floor(r() * 2), 1);
}, 7));
// 紅色垂幕：金邊、雲上的一座塔、燕尾
export const bannerTexture = () => cutout(paint(48, 128, (c, r) => {
  px(c, RED.base, 0, 0, 48, 128);
  for (let i = 0; i < 90; i += 1) px(c, i % 2 ? '#ab3a42' : '#992f37', Math.floor(r() * 48), Math.floor(r() * 128), 1, 5);
  for (const x of [4, 42]) px(c, GOLD.base, x, 0, 2, 128);
  px(c, GOLD.base, 0, 0, 48, 3);
  // 塔
  px(c, GOLD.hi, 22, 36, 4, 6); px(c, GOLD.hi, 20, 42, 8, 8); px(c, GOLD.base, 18, 50, 12, 2); px(c, GOLD.hi, 18, 52, 12, 14); px(c, RED.dark, 23, 55, 2, 6);
  for (const [x, y, q] of [[14, 70, 5], [21, 67, 6], [29, 68, 6], [35, 71, 4]] as const) disc(c, GOLD.base, x, y, q);
  px(c, GOLD.base, 10, 71, 29, 4); px(c, GOLD.hi, 14, 79, 20, 2);
  c.clearRect(0, 127, 48, 1);
  for (let i = 0; i < 24; i += 1) c.clearRect(24 - i * 0.98 - 0.5, 128 - (24 - i) * 0.6, i * 1.96 + 1, 0.61);
}, 8));
// 字：匾、樓層牌、今日對戰、登頂
export const FLOORS = [['5F', '雲海之巔'], ['4F', '天穹擂台'], ['3F', '迷霧迴廊'], ['2F', '石像試煉'], ['1F', '報名大廳']] as const;
const AREA = { plaque: [0, 0, 176, 48], score: [0, 208, 256, 128], stele: [196, 0, 30, 60], floor: [0, 56, 176, 28] } as const;
export const signTexture = () => cutout(paint(256, 340, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  px(c, GOLD.base, 0, 0, 176, 48); px(c, INDIGO.dark, 4, 4, 168, 40); px(c, GOLD.dark, 7, 7, 162, 1); px(c, GOLD.dark, 7, 40, 162, 1);
  c.fillStyle = GOLD.hi; c.font = `900 30px ${SERIF}`; c.fillText('天穹擂台', 88, 26);
  FLOORS.forEach(([n, name], i) => {
    const y = 56 + i * 30;
    px(c, BRONZE.base, 0, y, 176, 28); px(c, INDIGO.dark, 2, y + 2, 172, 24); px(c, RED.base, 4, y + 4, 40, 20);
    c.fillStyle = '#fff4d8'; c.font = `900 18px ${SANS}`; c.fillText(n, 24, y + 15);
    c.fillStyle = GOLD.hi; c.font = `900 20px ${SERIF}`; c.fillText(name, 110, y + 15);
  });
  px(c, WOOD.dark, 0, 208, 256, 128); px(c, WOOD.hi, 0, 208, 256, 3); px(c, '#2e3058', 8, 216, 240, 112);
  c.fillStyle = GOLD.hi; c.font = `900 22px ${SERIF}`; c.fillText('今 日 對 戰', 128, 234);
  for (let k = 0; k < 3; k += 1) {
    const y = 252 + k * 25;
    px(c, RED.base, 24, y, 76, 18); px(c, '#efe6d3', 156, y, 76, 18);
    for (let i = 0; i < 3; i += 1) { px(c, '#fbe3d0', 34 + i * 21, y + 5, 14, 8); px(c, '#3a3150', 166 + i * 21, y + 5, 14, 8); }
    c.fillStyle = GOLD.base; c.font = `800 15px ${SANS}`; c.fillText('vs', 128, y + 9);
  }
  c.fillStyle = GOLD.dark; c.font = `900 27px ${SERIF}`; c.fillText('登', 211, 15); c.fillText('頂', 211, 45);
}, 9));
// 小花（白色的，顏色用頂點色）
export const flowerTexture = () => cutout(paint(32, 24, (c, r) => {
  for (let i = 0; i < 26; i += 1) { const x = Math.floor(r() * 30); const h = 3 + Math.floor(r() * 9); px(c, pick(['#4f7f52', '#6a9a5e', '#3f6a48'], r()), x, 24 - h, 1 + Math.floor(r() * 2), h); }
  for (let i = 0; i < 12; i += 1) { const x = 2 + Math.floor(r() * 26); const y = 4 + Math.floor(r() * 12); px(c, '#ffffff', x - 1, y, 3, 1); px(c, '#ffffff', x, y - 1, 1, 3); px(c, '#ffe08a', x, y, 1, 1); }
}, 11));

// ═══ 造型工具 ═══
export class Shape extends Geo {
  constructor(private k = 1) { super(k); }
  // 世界座標的四邊形：n 是正面朝哪邊，點的順序自己轉
  face(p: readonly [V3, V3, V3, V3], n: V3, color: string, uv: readonly UV[] = UV4, shade: readonly number[] = [1]): void {
    const [a, b] = [new Vector3(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]), new Vector3(p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2])];
    if (a.cross(b).dot(new Vector3(...n)) >= 0) { this.quad(p, uv as UV[], [color], shade, n, true); return; }
    const s = (i: number) => shade[i % shade.length]!;
    this.quad([p[3], p[2], p[1], p[0]], [uv[3]!, uv[2]!, uv[1]!, uv[0]!], [color], [s(3), s(2), s(1), s(0)], n, true);
  }
  // 弧形的牆面：半徑 r、方位 b0 到 b1、從 y0 到 y1；inward 是朝裡面看得到
  curve(c: XZ, r: number, y0: number, y1: number, b0: number, b1: number, o: { color: string; inward?: boolean; step?: number; lift?: number; shade?: (y: number) => number }): void {
    const n = Math.max(1, Math.ceil(((b1 - b0) * D * r) / (o.step ?? 0.7)));
    const rows = Math.max(1, Math.ceil((y1 - y0) / (o.lift ?? 6)));
    const f = o.shade ?? (() => 1);
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [b0 + ((b1 - b0) * i) / n, b0 + ((b1 - b0) * (i + 1)) / n];
      const [p, q, m] = [polar(c, a, r), polar(c, b, r), polar({ x: 0, z: 0 }, (a + b) / 2, o.inward ? -1 : 1)];
      const [u0, u1] = [a * D * r * this.k, b * D * r * this.k];
      for (let j = 0; j < rows; j += 1) {
        const [l, h] = [y0 + ((y1 - y0) * j) / rows, y0 + ((y1 - y0) * (j + 1)) / rows];
        this.face([[p.x, l, p.z], [q.x, l, q.z], [q.x, h, q.z], [p.x, h, p.z]], [m.x, 0, m.z], o.color, [[u0, l * this.k], [u1, l * this.k], [u1, h * this.k], [u0, h * this.k]], [f(l), f(l), f(h), f(h)]);
      }
    }
  }
  // 平的環（r0 = 0 是圓盤）
  ring(c: XZ, r0: number, r1: number, y: number, b0: number, b1: number, color: string, o: { down?: boolean; step?: number; shade?: number; unit?: boolean } = {}): void {
    const n = Math.max(1, Math.ceil(((b1 - b0) * D * r1) / (o.step ?? 0.7)));
    const uv = (p: XZ): UV => (o.unit ? [0.5 + (p.x - c.x) / (2 * r1), 0.5 - (p.z - c.z) / (2 * r1)] : [p.x * this.k, p.z * this.k]);
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [b0 + ((b1 - b0) * i) / n, b0 + ((b1 - b0) * (i + 1)) / n];
      const q = [polar(c, a, r0), polar(c, b, r0), polar(c, b, r1), polar(c, a, r1)] as const;
      this.face(q.map((p): V3 => [p.x, y, p.z]) as [V3, V3, V3, V3], [0, o.down ? -1 : 1, 0], color, q.map(uv), [o.shade ?? 1]);
    }
  }
  // 弧形的塊：四面加兩端
  arc(c: XZ, r0: number, r1: number, y0: number, y1: number, b0: number, b1: number, o: { color: string; top?: string; ends?: boolean; under?: boolean; step?: number; ao?: number }): void {
    const shade = (y: number) => (y <= y0 + 0.001 ? o.ao ?? 1 : 1);
    const opt = { color: o.color, ...(o.step ? { step: o.step } : {}), shade };
    this.curve(c, r1, y0, y1, b0, b1, opt);
    this.curve(c, r0, y0, y1, b0, b1, { ...opt, inward: true });
    this.ring(c, r0, r1, y1, b0, b1, o.top ?? o.color, o.step ? { step: o.step } : {});
    if (o.under) this.ring(c, r0, r1, y0, b0, b1, o.color, { down: true, shade: 0.7, ...(o.step ? { step: o.step } : {}) });
    if (o.ends) for (const [b, s] of [[b0, -1], [b1, 1]] as const) {
      const [p, q, n] = [polar(c, b, r0), polar(c, b, r1), polar({ x: 0, z: 0 }, b + 90 * s, 1)];
      this.face([[p.x, y0, p.z], [q.x, y0, q.z], [q.x, y1, q.z], [p.x, y1, p.z]], [n.x, 0, n.z], o.color, [[0, y0 * this.k], [(r1 - r0) * this.k, y0 * this.k], [(r1 - r0) * this.k, y1 * this.k], [0, y1 * this.k]]);
    }
  }
  // 沿著路的面：從 s0 到 s1，兩條線（lat、高度）之間；n 是朝哪邊（1 右、-1 左、0 上）
  along(s0: number, s1: number, a: (s: number) => readonly [number, number], b: (s: number) => readonly [number, number], side: -1 | 0 | 1, color: string, step = 0.6, mirror = false): void {
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let i = 0; i < n; i += 1) {
      const [u, v] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
      const at = (s: number, q: readonly [number, number]): V3 => { const p = toWorld(s, q[0]); return [mirror ? -p.x : p.x, q[1], p.z]; };
      const f = PATH.frameAt((u + v) / 2);
      const nn: V3 = side ? [-f.tz * side * (mirror ? -1 : 1), 0, f.tx * side] : [0, 1, 0];
      const q: [V3, V3, V3, V3] = [at(u, a(u)), at(v, a(v)), at(v, b(v)), at(u, b(u))];
      this.face(q, nn, color, side ? q.map((p, k): UV => [(k === 1 || k === 2 ? v : u) * this.k, p[1] * this.k]) : q.map((p): UV => [p[0] * this.k, p[2] * this.k]));
    }
  }
  // 上小下大的方柱（在 m 的座標裡）
  taper(x: number, y: number, z: number, w0: number, w1: number, h: number, color: string, top = color, d0 = w0, d1 = w1): void {
    const p = (sx: number, sz: number, t: number): V3 => [x + (sx * (t ? w1 : w0)) / 2, y + t * h, z + (sz * (t ? d1 : d0)) / 2];
    for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]] as const) this.quad([p(a[0], a[1], 0), p(b[0], b[1], 0), p(b[0], b[1], 1), p(a[0], a[1], 1)], [[0, 0], [w0 * this.k, 0], [w0 * this.k, h * this.k], [0, h * this.k]], [color], [0.82, 0.82, 1, 1]);
    this.quad([p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1), p(-1, -1, 1)], UV4, [top], [1]);
  }
}
// 有洞（拱門、拱窗）的圓牆：half 半寬、sill 窗台、spring 拱從哪裡開始
export interface Hole { b: number; half: number; sill: number; spring: number }
const archAt = (h: Hole, d: number) => h.spring + Math.sqrt(Math.max(0, h.half * h.half - d * d));
function piercedWall(inner: Shape, outer: Shape, trim: Shape, holes: readonly Hole[], y0: number, y1: number, low: number, high: number): void {
  const [ri, ro] = [HALL.r, HALL.out];
  const edges = new Set<number>();
  for (let b = 0; b <= 360; b += 2.5) edges.add(b);
  const wide = (h: Hole, d: number) => (d / ri) / D;
  for (const h of holes) for (let k = -8; k <= 8; k += 1) edges.add((h.b + wide(h, h.half * Math.sin((k / 8) * Math.PI / 2)) + 360) % 360);
  const list = [...edges].sort((a, b) => a - b).filter((b, i, all) => !i || b - all[i - 1]! > 0.02);
  const ao = (y: number) => 0.8 + 0.2 * smooth(0, 1.6, y);
  for (let i = 0; i < list.length - 1; i += 1) {
    const [a, b] = [list[i]!, list[i + 1]!];
    const mid = (a + b) / 2;
    const hole = holes.find((h) => Math.abs((((mid - h.b + 540) % 360) - 180) * D * ri) < h.half);
    const off = (x: number) => (hole ? (((x - hole.b + 540) % 360) - 180) * D * ri : 0);
    const [P0, P1, Q0, Q1] = [polar(HALL, a, ri), polar(HALL, b, ri), polar(HALL, a, ro), polar(HALL, b, ro)];
    const out = polar({ x: 0, z: 0 }, mid, 1);
    const put = (g: Shape, p: XZ, q: XZ, r: number, sign: number, l: number, h0: number, h1: number, color: string, f: (y: number) => number) => {
      const rows = Math.max(1, Math.ceil((Math.max(h0, h1) - l) / 6));
      for (let j = 0; j < rows; j += 1) {
        const at = (top: number, k: number) => l + ((top - l) * k) / rows;
        const [a0, b0, b1, a1] = [at(h0, j), at(h1, j), at(h1, j + 1), at(h0, j + 1)];
        g.face([[p.x, a0, p.z], [q.x, b0, q.z], [q.x, b1, q.z], [p.x, a1, p.z]], [out.x * sign, 0, out.z * sign], color, [[a * D * r * 0.25, a0 * 0.25], [b * D * r * 0.25, b0 * 0.25], [b * D * r * 0.25, b1 * 0.25], [a * D * r * 0.25, a1 * 0.25]], [f(a0), f(b0), f(b1), f(a1)]);
      }
    };
    // 牆的一段從 l 到兩邊的高度；拱上面那塊底邊是彎的
    const above = (g: Shape, p: XZ, q: XZ, r: number, sign: number, ha: number, hb: number, top: number, color: string) => g.face([[p.x, ha, p.z], [q.x, hb, q.z], [q.x, top, q.z], [p.x, top, p.z]], [out.x * sign, 0, out.z * sign], color, [[a * D * r * 0.25, ha * 0.25], [b * D * r * 0.25, hb * 0.25], [b * D * r * 0.25, top * 0.25], [a * D * r * 0.25, top * 0.25]]);
    if (!hole) {
      put(inner, P0, P1, ri, -1, y0, y1, y1, STONE.light, ao);
      put(outer, Q0, Q1, ro, 1, low, high, high, STONE.light, () => 1);
      continue;
    }
    if (hole.sill > y0) {
      put(inner, P0, P1, ri, -1, y0, hole.sill, hole.sill, STONE.light, ao);
      trim.face([[P0.x, hole.sill, P0.z], [P1.x, hole.sill, P1.z], [Q1.x, hole.sill, Q1.z], [Q0.x, hole.sill, Q0.z]], [0, 1, 0], STONE.hi);
    }
    put(outer, Q0, Q1, ro, 1, low, hole.sill, hole.sill, STONE.light, () => 1);
    const [ha, hb] = [archAt(hole, off(a)), archAt(hole, off(b))];
    above(inner, P0, P1, ri, -1, ha, hb, y1, STONE.light);
    above(outer, Q0, Q1, ro, 1, ha, hb, high, STONE.light);
    trim.face([[P0.x, ha, P0.z], [P1.x, hb, P1.z], [Q1.x, hb, Q1.z], [Q0.x, ha, Q0.z]], [0, -1, 0], STONE.base, UV4, [0.8]);
    for (const [e, s] of [[a, -1], [b, 1]] as const) if (Math.abs(Math.abs(off(e)) - hole.half) < 0.02 && Math.sign(off(e)) === s) {
      const [p, q, n] = [polar(HALL, e, ri), polar(HALL, e, ro), polar({ x: 0, z: 0 }, e - 90 * s, 1)];
      trim.face([[p.x, hole.sill, p.z], [q.x, hole.sill, q.z], [q.x, hole.spring, q.z], [p.x, hole.spring, p.z]], [n.x, 0, n.z], STONE.base, UV4, [0.8]);
    }
  }
}
// 圓滑的東西（圓頂、灌木、觀眾）
export class Round {
  private list: BufferGeometry[] = [];
  private c = new Color();
  put(g: BufferGeometry, color: string, m: Matrix4, low = 0.72): void {
    const p = g.getAttribute('position');
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const col: number[] = [];
    this.c.set(color);
    for (let i = 0; i < p.count; i += 1) { const k = low + (1 - low) * smooth(box.min.y, box.max.y, p.getY(i)); col.push(this.c.r * k, this.c.g * k, this.c.b * k); }
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.applyMatrix4(m);
    this.list.push(g);
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: string, seg = 14, cut = Math.PI): void {
    this.put(new SphereGeometry(1, seg, Math.round(seg * 0.7), 0, Math.PI * 2, 0, cut), color, new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeScale(rx, ry, rz)));
  }
  tube(x: number, y: number, z: number, r1: number, r0: number, h: number, color: string, seg = 10): void { this.put(new CylinderGeometry(r1, r0, h, seg, 1), color, new Matrix4().makeTranslation(x, y + h / 2, z)); }
  build(): BufferGeometry { const g = mergeGeometries(this.list); this.list.forEach((x) => x.dispose()); return g; }
}

export class Parts {
  brick = new Shape(0.25); brickIn = new Shape(0.25); slab = new Shape(0.25); slabIn = new Shape(0.25);
  plain = new Shape(); plainIn = new Shape(); wood = new Shape(1.2); woodIn = new Shape(1.2); tile = new Shape(0.5); vault = new Shape(); sand = new Shape(0.4);
  lamp = new Shape(); glow = new Shape(); sign = new Shape(); signIn = new Shape(); cloth = new Shape(); clothIn = new Shape(); flag = new Shape(); leaf = new Geo(); bark = new Geo(); flower = new Geo(); glass = new Shape();
  compass = new Shape(); stage = new Shape(); round = new Round(); roundIn = new Round();
  private all = [this.brick, this.brickIn, this.slab, this.slabIn, this.plain, this.plainIn, this.wood, this.woodIn, this.tile, this.lamp, this.glow, this.sign, this.signIn, this.cloth, this.clothIn, this.flag, this.leaf, this.bark, this.flower, this.glass];
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  // 圓的牆邊：in 面向中心、out 面向外面
  onRing(c: XZ, b: number, r: number, y: number, out = false): XZ { const p = polar(c, b, r); this.at(p.x, y, p.z, out ? Math.PI - b * D : -b * D); return p; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.plain.m); }
}
const region = (g: Shape, w: number, h: number, a: readonly [number, number, number, number], x: number, y: number, z: number) => {
  const [u0, u1, v0, v1] = [a[0] / 256, (a[0] + a[2]) / 256, 1 - (a[1] + a[3]) / 340, 1 - a[1] / 340];
  g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
};
const floorArea = (i: number): readonly [number, number, number, number] => [AREA.floor[0], AREA.floor[1] + i * 30, AREA.floor[2], AREA.floor[3]];
// 垂幕：w 寬、h 高，y 是桿子
function banner(t: Parts, cloth: Shape, pole: Shape, w: number, h: number, y: number, z = 0.14): void {
  const N = 8;
  for (let i = 0; i < N; i += 1) { const [a, b] = [i / N, (i + 1) / N]; cloth.quad([[-w / 2, y - h * b, z], [w / 2, y - h * b, z], [w / 2, y - h * a, z], [-w / 2, y - h * a, z]], [[0, 1 - b], [1, 1 - b], [1, 1 - a], [0, 1 - a]], ['#ffffff'], [1]); }
  pole.box(0, y + 0.03, z, w + 0.34, 0.07, 0.07, { color: BRONZE.dark });
  for (const s of [-1, 1]) pole.box(s * (w / 2 + 0.2), y + 0.03, z, 0.13, 0.13, 0.13, { color: GOLD.hi });
}
// 牆上的盲窗（石框、深色玻璃，晚上亮）：在 onRing(out) 的座標裡，y 是窗台
function blindWindow(t: Parts, w: number, h: number, y = 0): void {
  const half = w / 2;
  const N = 8;
  const at = (k: number, r: number): UV => { const a = Math.PI - (k / N) * Math.PI; return [Math.cos(a) * r, y + h - half + Math.sin(a) * r]; };
  const n = 6;
  for (let i = 0; i < n; i += 1) { const [a, b] = [-half + (w * i) / n, -half + (w * (i + 1)) / n]; const top = (x: number) => y + h - half + Math.sqrt(Math.max(0, half * half - x * x)); t.glow.quad([[a, y, 0.05], [b, y, 0.05], [b, top(b), 0.05], [a, top(a), 0.05]], UV4, ['#ffffff'], [0.7, 0.7, 1, 1]); }
  const o = half + 0.17;
  for (let i = 0; i < N; i += 1) {
    const [a, b, c, d] = [at(i, half), at(i + 1, half), at(i + 1, o), at(i, o)];
    t.plain.quad([[a[0], a[1], 0.15], [b[0], b[1], 0.15], [c[0], c[1], 0.15], [d[0], d[1], 0.15]], UV4, [STONE.hi], [1], [0, 0, 1]);
    t.plain.quad([[d[0], d[1], 0.15], [c[0], c[1], 0.15], [c[0], c[1], -0.05], [d[0], d[1], -0.05]], UV4, [STONE.light], [0.9]);
    t.plain.quad([[b[0], b[1], 0.15], [a[0], a[1], 0.15], [a[0], a[1], 0.02], [b[0], b[1], 0.02]], UV4, [STONE.mid], [0.8]);
  }
  for (const s of [-1, 1]) t.plain.box(s * (half + 0.085), y + (h - half) / 2, 0.05, 0.17, h - half, 0.2, { color: STONE.hi });
  t.plain.box(0, y - 0.07, 0.1, w + 0.6, 0.14, 0.34, { color: STONE.hi, ao: 0.7 });
  t.plain.box(0, y + h + 0.1, 0.09, 0.2, 0.26, 0.2, { color: GOLD.base });
  t.plain.box(0, y + h / 2, 0.07, 0.05, h - 0.1, 0.05, { color: BRONZE.dark });
  t.plain.box(0, y + (h - half) * 0.55, 0.07, w, 0.05, 0.05, { color: BRONZE.dark });
}
// 壁燈：銅托架、一團火（火自己畫）
export interface Fire { x: number; y: number; z: number; w: number; h: number; p: number }
function sconce(t: Parts, g: Shape, y: number, lampsAt: Lamp[], fires: Fire[], r = 1): void {
  g.box(0, y - 0.2, 0.12, 0.09, 0.42, 0.09, { color: BRONZE.dark });
  g.box(0, y - 0.05, 0.2, 0.08, 0.08, 0.26, { color: BRONZE.dark });
  g.cyl(0, y - 0.04, 0.32, 0.08, 0.17, 0.14, 8, BRONZE.base, 0.7, '#4a2a1a');
  g.cyl(0, y + 0.08, 0.32, 0.18, 0.18, 0.04, 8, BRONZE.hi);
  const p = t.world(0, y + 0.1, 0.32);
  fires.push({ x: p.x, y: p.y, z: p.z, w: 0.36, h: 0.55, p: p.x * 3 + p.z });
  const l = t.world(0, y + 0.3, 0.75);
  lampsAt.push({ x: l.x, y: l.y, z: l.z, r });
}
export function pot(t: Parts, round: Round, g: Shape, k: number, r: Rand): void {
  g.cyl(0, 0, 0, 0.2, 0.36, 0.5, 14, INDIGO.base, 0.7);
  g.cyl(0, 0.5, 0, 0.36, 0.33, 0.08, 14, INDIGO.base);
  g.cyl(0, 0.56, 0, 0.42, 0.42, 0.08, 14, INDIGO.hi, 0.9, '#5a4030');
  g.cyl(0, 0.36, 0, 0.345, 0.365, 0.04, 14, '#dfe2f2');
  const spots: V3[] = k % 2 ? [[-0.2, 0.86, 0], [0.2, 0.92, 0.08], [0, 1.22, 0], [0.02, 0.84, -0.2]] : [[-0.24, 0.84, 0.05], [0.24, 0.84, 0], [0, 1.02, 0.02], [0, 0.82, -0.22]];
  for (const [x, y, z] of spots) { const p = t.world(x, y, z); round.ball(p.x, p.y, p.z, 0.3 + r() * 0.06, 0.28, 0.3, pick(['#487a4e', '#56895a', '#3f6e48'], r()), 12); }
}

// ═══ 天穹擂台 ═══
// 牆邊一格 18 度：窗、柱子之間的東西輪流放；北邊外面接著塔身，不開窗
export const WINDOWS = [54, 72, 90, 108, 126, 144, 216, 234, 252, 270, 288, 306, 324];
const holes: Hole[] = [
  { b: GATE.b, half: GATE.half, sill: 0, spring: GATE.spring }, { b: DOOR.b, half: DOOR.half, sill: 0, spring: DOOR.spring },
  ...WINDOWS.map((b): Hole => ({ b, half: 0.95, sill: 1.35, spring: 3.75 })),
];
export const BRAZIERS: V3[] = [45, 135, 225, 315].map((b) => { const p = polar(HALL, b, 4.95); return [p.x, PIT_Y, p.z]; });
// 走道：下到擂台邊的階梯
const AISLES = [0, 61, 119, 180, 241, 299];
export const GONG = polar(HALL, 279, 14.15);
export function hall(t: Parts, r: Rand, lampsAt: Lamp[], fires: Fire[]): void {
  piercedWall(t.brickIn, t.brick, t.plainIn, holes, 0, HALL.wall + 0.05, DEEP, HALL.wall + 0.5);
  // 牆腳、窗台下的金線、牆頂的簷口
  const solidArc = (from: number, to: number, y0: number, y1: number, d: number, color: string) => t.plainIn.arc(HALL, HALL.r - d, HALL.r + 0.02, y0, y1, from, to, { color, under: true, ends: true });
  for (const [a, b] of [[-168, 15.8], [34.6, 168]] as const) { solidArc(a, b, 0, 0.32, 0.12, STONE.mid); solidArc(a, b, 0.98, 1.05, 0.05, GOLD.base); }
  solidArc(0, 360, HALL.wall - 0.55, HALL.wall - 0.12, 0.28, STONE.hi);
  solidArc(0, 360, HALL.wall - 0.12, HALL.wall + 0.05, 0.44, STONE.light);
  solidArc(0, 360, HALL.wall - 0.72, HALL.wall - 0.6, 0.12, GOLD.base);
  // 窗框的石邊、銅格子
  for (const b of WINDOWS) {
    t.onRing(HALL, b, HALL.r + 0.5, 0);
    for (const y of [2.15, 2.95, 3.75]) t.plainIn.box(0, y, 0, 1.92, 0.05, 0.05, { color: BRONZE.base });
    for (const x of [-0.32, 0.32]) t.plainIn.box(x, 2.95, 0, 0.05, 3.2, 0.05, { color: BRONZE.base });
    t.onRing(HALL, b, HALL.r, 0);
    t.plainIn.box(0, 1.3, 0.1, 2.3, 0.12, 0.34, { color: STONE.hi, ao: 0.7 });
    for (let i = 0; i < 9; i += 1) { const a = ((i + 0.5) / 9) * Math.PI; t.plainIn.at(...t.world(Math.cos(a) * 1.08, 3.75 + Math.sin(a) * 1.08, 0.05).toArray() as V3, -b * D, 0, a); t.plainIn.box(0, 0, 0, 0.2, 0.4, 0.14, { color: i === 4 ? GOLD.base : i % 2 ? STONE.hi : STONE.light }); }
    t.onRing(HALL, b, HALL.r, 0);
    for (const s of [-1, 1]) t.plainIn.box(s * 1.05, 2.55, 0.04, 0.2, 2.4, 0.12, { color: STONE.hi });
  }
  // 兩個門的拱邊
  for (const d of [GATE, DOOR]) for (const rr of [HALL.r, HALL.out]) {
    t.onRing(HALL, d.b, rr, 0, rr > HALL.r);
    const g = rr > HALL.r && d !== GATE ? t.plain : t.plainIn;
    const base = t.plain.m.clone();
    const turn = rr > HALL.r ? Math.PI - d.b * D : -d.b * D;
    for (let i = 0; i < 15; i += 1) { const a = ((i + 0.5) / 15) * Math.PI; const p = new Vector3(Math.cos(a) * (d.half + 0.2), d.spring + Math.sin(a) * (d.half + 0.2), -0.03).applyMatrix4(base); g.at(p.x, p.y, p.z, turn, 0, a); g.box(0, 0, 0, 0.44, 0.7, 0.34, { color: i === 7 ? GOLD.base : i % 2 ? STONE.hi : STONE.light }); }
    g.m.copy(base);
    for (const s of [-1, 1]) { g.box(s * (d.half + 0.22), d.spring / 2, -0.08, 0.44, d.spring, 0.42, { color: STONE.light, ao: 0.8 }); g.box(s * (d.half + 0.22), d.spring - 0.06, -0.06, 0.56, 0.16, 0.5, { color: GOLD.base }); }
  }
  // 柱子：每兩扇窗中間一根，頂著圓頂的肋
  for (let b = 9; b < 360; b += 18) {
    if (Math.abs(b - 27) < 2 || b === 171 || b === 189) continue;
    t.onRing(HALL, b, HALL.r - 0.1, 0);
    for (const s of [-1, 1]) t.brickIn.box(s * 0.98, 2.75, 0.06, 0.3, 5.1, 0.26, { color: STONE.hi, ao: 0.8 });
  }
  // 圓頂：裡面是星圖，外面靛藍的瓦；正中間開一個圓洞
  const N = 72;
  const hole = 1.9;
  const M = 13;
  const rad = (j: number) => hole + (HALL.r - hole) * Math.sin(((j / M) * Math.PI) / 2);
  const outY = (q: number) => HALL.wall + 0.35 + 5.05 * Math.sqrt(Math.max(0, 1 - (q / 16.5) ** 2));
  for (let j = 0; j < M; j += 1) for (let i = 0; i < N; i += 1) {
    const [a, b] = [(i / N) * 360, ((i + 1) / N) * 360];
    const [r0, r1] = [rad(j), rad(j + 1)];
    const quad = (f: (q: number) => number, k: number) => ([[a, r0], [b, r0], [b, r1], [a, r1]] as const).map(([v, q]): V3 => { const p = polar(HALL, v, q * k); return [p.x, f(q * k), p.z]; }) as [V3, V3, V3, V3];
    const mid = polar({ x: 0, z: 0 }, (a + b) / 2, (r0 + r1) / 2 / HALL.r);
    const up = Math.sqrt(Math.max(0.05, 1 - ((r0 + r1) / 2 / HALL.r) ** 2)) * 2;
    const n = new Vector3(mid.x, up, mid.z).normalize();
    const q = quad(vaultAt, 1);
    t.vault.face(q, [-n.x, -n.y, -n.z], '#ffffff', q.map(([x, , z]): UV => [0.5 + x / 31, 0.5 + z / 31]));
    const o = quad(outY, 16.4 / 15);
    t.tile.face(o, [n.x, n.y, n.z], i % 6 ? INDIGO.hi : '#8a8fd0', [[(a / 360) * 26, r0 * 0.5], [(b / 360) * 26, r0 * 0.5], [(b / 360) * 26, r1 * 0.5], [(a / 360) * 26, r1 * 0.5]]);
  }
  for (let b = 9; b < 360; b += 36) {
    const e = polar({ x: 0, z: 0 }, b + 90, 0.16);
    for (let j = 0; j < M; j += 1) {
      const [p, q] = [polar(HALL, b, rad(j)), polar(HALL, b, rad(j + 1))];
      const [y0, y1] = [vaultAt(rad(j)) - 0.2, vaultAt(rad(j + 1)) - 0.2];
      const n = new Vector3(-p.x, -HALL.r, -p.z).normalize();
      t.plainIn.face([[p.x - e.x, y0, p.z - e.z], [p.x + e.x, y0, p.z + e.z], [q.x + e.x, y1, q.z + e.z], [q.x - e.x, y1, q.z - e.z]], [n.x, n.y, n.z], GOLD.base);
      for (const s of [-1, 1]) t.plainIn.face([[p.x + e.x * s, y0, p.z + e.z * s], [q.x + e.x * s, y1, q.z + e.z * s], [q.x + e.x * s, y1 + 0.3, q.z + e.z * s], [p.x + e.x * s, y0 + 0.3, p.z + e.z * s]], [e.x * s, 0, e.z * s], GOLD.dark);
    }
  }
  t.plainIn.arc(HALL, hole - 0.1, hole + 0.3, vaultAt(hole) - 0.28, vaultAt(hole) + 0.9, 0, 360, { color: GOLD.base, under: true, step: 0.4 });
  t.plain.arc(HALL, hole, hole + 0.55, outY(hole) - 0.4, outY(hole) + 0.55, 0, 360, { color: STONE.light, step: 0.4 });
  t.plain.arc(HALL, hole - 0.05, hole + 0.66, outY(hole) + 0.5, outY(hole) + 0.66, 0, 360, { color: GOLD.base, step: 0.4, under: true });
  // 圓洞上面的銅罩：四根彎的肋、頂上一顆金球
  for (let k = 0; k < 4; k += 1) for (let j = 0; j < 6; j += 1) {
    const f = (i: number) => { const a = (i / 12) * Math.PI; const p = polar(HALL, k * 90 + 45, Math.cos(a) * 2.2); return new Vector3(p.x, outY(hole) + 0.6 + Math.sin(a) * 1.5, p.z); };
    limb(t.plain, f(j), f(j + 1), 0.07, 0.07, BRONZE.base);
  }
  t.round.ball(0, outY(hole) + 2.25, 0, 0.3, 0.34, 0.3, GOLD.hi);
  t.plain.at(0, outY(hole) + 2.4, 0); t.plain.cyl(0, 0, 0, 0.05, 0.01, 0.9, 6, GOLD.base);
  // 外牆頂的簷口
  t.plain.arc(HALL, 15.6, 16.5, HALL.wall - 0.1, HALL.wall + 0.42, 0, 360, { color: STONE.light, under: true });
  t.plain.arc(HALL, 15.6, 16.56, HALL.wall - 0.22, HALL.wall - 0.1, 0, 360, { color: GOLD.base, under: true });

  // ── 地板、觀眾席 ──
  t.slabIn.ring(HALL, RING.r, HALL.out + 0.1, 0, 0, 360, '#d2c3a9');
  t.plainIn.arc(HALL, RING.r - 0.3, RING.r + 0.08, 0, 0.16, 0, 360, { color: STONE.light, top: STONE.hi });
  t.plainIn.arc(HALL, RING.r - 0.16, RING.r - 0.06, 0.1, 0.175, 0, 360, { color: GOLD.base });
  const nearAisle = (b: number, w: number) => AISLES.some((a) => Math.abs(((b - a + 540) % 360) - 180) < w);
  for (let k = 0; k < RING.tiers; k += 1) {
    const [y, r0, r1] = [-RING.drop * k, tierR(k + 1), tierR(k)];
    t.slabIn.ring(HALL, r0, r1, y, 0, 360, k % 2 ? '#d9c9ad' : '#e4d6bb');
    t.brickIn.curve(HALL, r0, y - RING.drop, y, 0, 360, { color: '#c4b094', inward: true, shade: (v) => (v < y - 0.1 ? 0.7 : 1) });
    t.plainIn.arc(HALL, r0 - 0.02, r0 + 0.1, y - 0.07, y + 0.012, 0, 360, { color: STONE.hi });
    // 一格一個紅坐墊
    const n = Math.round((2 * Math.PI * (r0 + r1)) / 2 / 0.98);
    for (let i = 0; i < n; i += 1) {
      const b = ((i + 0.5) / n) * 360;
      if (nearAisle(b, 47 / (r0 + 0.5)) || (k === 1 && Math.min(b, 360 - b) < 26 && Math.min(b, 360 - b) > 11)) continue;
      t.onRing(HALL, b, r0 + 0.42, y);
      t.plainIn.box(0, 0.045, 0, 0.56, 0.09, 0.5, { color: ['#8f3940', '#9b4046', '#86343b'][(i + k) % 3]!, top: RED.hi });
    }
    for (const b of AISLES) { t.onRing(HALL, b, r0, y); t.plainIn.box(0, -0.105, 0.24, 1.3, 0.21, 0.5, { color: '#ece0c8', ao: 0.7 }); t.plainIn.box(0, 0.006, -0.5, 1.3, 0.014, 0.92, { color: '#efe4ce' }); }
  }
  // 四個座位的坐墊大一點、墊著金邊
  for (const b of STAND_B) { t.onRing(HALL, b, STAND_R, -RING.drop); t.plainIn.box(0, 0.04, 0, 0.74, 0.08, 0.66, { color: GOLD.base }); t.plainIn.box(0, 0.09, 0, 0.66, 0.1, 0.58, { color: RED.base, top: RED.hi }); }
  // 坑底的沙、擂台
  t.sand.ring(HALL, 0, tierR(RING.tiers) + 0.05, PIT_Y, 0, 360, '#e2cfa6');
  for (const q of [4.4, 5.0, 5.5]) t.plainIn.ring(HALL, q, q + 0.05, PIT_Y + 0.012, 0, 360, '#c4a878');
  t.brickIn.curve(HALL, RING.stage, PIT_Y, STAGE_Y, 0, 360, { color: '#c9b79a', step: 0.35, shade: (v) => (v < PIT_Y + 0.1 ? 0.6 : 1) });
  t.plainIn.arc(HALL, RING.stage - 0.1, RING.stage + 0.09, STAGE_Y - 0.16, STAGE_Y - 0.01, 0, 360, { color: STONE.hi, step: 0.35, under: true });
  t.plainIn.arc(HALL, RING.stage - 0.1, RING.stage + 0.05, STAGE_Y - 0.32, STAGE_Y - 0.25, 0, 360, { color: GOLD.base, step: 0.35, under: true });
  t.stage.ring(HALL, 0, RING.stage + 0.05, STAGE_Y, 0, 360, '#ffffff', { step: 0.35, unit: true });
  // 紅地毯：大門到觀眾席
  for (const [z0, z1] of [[RING.r + 0.1, PORCH.back - 1.2]] as const) {
    t.plainIn.at(0, 0, 0);
    const len = z1 - z0;
    t.plainIn.box(0, 0.012, z0 + len / 2, 2.3, 0.024, len, { color: RED.dark, top: RED.base });
    for (const s of [-1, 1]) t.plainIn.box(s * 0.92, 0.02, z0 + len / 2, 0.07, 0.03, len, { color: GOLD.base });
    for (let z = z0 + 0.8; z < z1; z += 1.5) { t.plainIn.at(0, 0, z, Math.PI / 4); t.plainIn.box(0, 0.021, 0, 0.24, 0.03, 0.24, { color: GOLD.base }); }
  }
  // 四角的火盆：石座、銅柱、銅碗
  BRAZIERS.forEach(([x, y, z], i) => {
    t.at(x, y, z, Math.PI / 4);
    t.plainIn.box(0, 0.24, 0, 0.7, 0.48, 0.7, { color: STONE.mid, top: STONE.light, ao: 0.6 });
    t.plainIn.box(0, 0.3, 0, 0.73, 0.06, 0.73, { color: GOLD.base });
    t.plainIn.cyl(0, 0.48, 0, 0.13, 0.1, 0.5, 10, BRONZE.dark);
    t.plainIn.cyl(0, 0.94, 0, 0.12, 0.44, 0.34, 14, BRONZE.base, 0.6);
    t.plainIn.cyl(0, 1.28, 0, 0.48, 0.48, 0.07, 14, BRONZE.hi, 1, '#5a2a14');
    fires.push({ x, y: y + 1.28, z, w: 0.95, h: 1.35, p: i * 2.1 });
  });

  // ── 牆邊的東西 ──
  const wall = (b: number, rr = 14.2) => t.onRing(HALL, b, rr, 0);
  // 正對大門：匾和三面垂幕
  t.onRing(HALL, 0, HALL.r, 0);
  t.woodIn.box(0, 4.75, 0.12, 3.5, 1.0, 0.14, { color: WOOD.dark });
  region(t.signIn, 3.3, 0.9, AREA.plaque, 0, 4.75, 0.2);
  banner(t, t.clothIn, t.plainIn, 1.35, 3.1, 4.05);
  for (const b of [-9, 9, 162, 198]) { t.onRing(HALL, b, HALL.r, 0); banner(t, t.clothIn, t.plainIn, 1.1, 3.6, 5.1); }
  for (const b of [-18, 16.6, 34, 153, 207, 225, 243, 261, 297, 315, 63, 81, 99, 117, 135]) { t.onRing(HALL, b, HALL.r, 0); sconce(t, t.plainIn, b === 16.6 || b === 34 ? 3.2 : 3, lampsAt, fires, 1); }
  // 木人樁
  for (const b of [222.6, 227.4]) {
    wall(b);
    t.plainIn.cyl(0, 0, 0, 0.34, 0.3, 0.16, 12, STONE.mid, 0.7, STONE.light);
    t.woodIn.cyl(0, 0.1, 0, 0.1, 0.1, 1.5, 8, WOOD.base, 0.8);
    t.plainIn.cyl(0, 0.62, 0, 0.23, 0.25, 0.66, 12, '#d8b878', 0.8, '#ecd29a');
    for (const y of [0.78, 1.06]) t.plainIn.cyl(0, y, 0, 0.25, 0.25, 0.05, 12, '#8a6a3a');
    t.woodIn.box(-0.38, 1.12, 0.05, 0.4, 0.08, 0.08, { color: WOOD.dark });
    t.woodIn.box(0.38, 0.92, 0.05, 0.4, 0.08, 0.08, { color: WOOD.dark });
    const p = t.world(0, 1.56, 0);
    t.roundIn.ball(p.x, p.y, p.z, 0.2, 0.2, 0.2, '#dcbc7e');
    t.plainIn.cyl(0, 1.5, 0, 0.206, 0.206, 0.05, 12, RED.base);
  }
  // 木棍架
  wall(243, 14.35);
  for (const s of [-1, 1]) t.woodIn.box(s * 0.92, 0.85, 0, 0.12, 1.7, 0.12, { color: WOOD.dark });
  t.woodIn.box(0, 1.62, 0, 2.1, 0.12, 0.16, { color: WOOD.base, top: WOOD.hi, along: true });
  t.woodIn.box(0, 0.45, 0, 1.9, 0.1, 0.24, { color: WOOD.base, along: true });
  ['#b07a46', '#8a5a34', '#c49060', '#9a6a42', '#7a4e2e'].forEach((c, i) => { const x = -0.64 + i * 0.32; t.woodIn.cyl(x, 0.5, 0.09, 0.035, 0.035, 1.7 - (i % 2) * 0.14, 7, c, 0.9, WOOD.hi); t.plainIn.cyl(x, 1.12, 0.09, 0.042, 0.042, 0.14, 7, RED.base); });
  // 銅鑼的架子（鑼會動，另外畫）
  t.at(GONG.x, 0, GONG.z, -279 * D);
  for (const s of [-1, 1]) { t.plainIn.box(s * 1.08, 0.12, 0, 0.42, 0.24, 0.6, { color: STONE.mid, top: STONE.light }); t.plainIn.box(s * 1.08, 1.3, 0, 0.2, 2.2, 0.2, { color: RED.base, ao: 0.75 }); t.plainIn.box(s * 1.42, 2.62, 0, 0.24, 0.22, 0.26, { color: RED.dark, top: GOLD.hi }); }
  t.plainIn.box(0, 2.46, 0, 2.8, 0.2, 0.26, { color: RED.dark, top: RED.base });
  t.plainIn.box(0, 2.34, 0, 2.6, 0.05, 0.28, { color: GOLD.base });
  t.woodIn.box(1.42, 0.62, 0.22, 0.07, 1.1, 0.07, { color: WOOD.base });
  { const p = t.world(1.42, 1.2, 0.22); t.roundIn.ball(p.x, p.y, p.z, 0.15, 0.15, 0.15, RED.base, 10); }
  // 今日對戰表：木框、小屋頂、兩邊燈籠
  wall(48, 14.3);
  for (const s of [-1, 1]) t.woodIn.box(s * 1.15, 0.6, 0, 0.16, 1.2, 0.16, { color: WOOD.deep });
  t.woodIn.box(0, 1.92, -0.02, 3.2, 1.7, 0.16, { color: WOOD.dark });
  region(t.signIn, 3.0, 1.5, AREA.score, 0, 1.9, 0.075);
  for (const s of [-1, 1]) t.plainIn.quad(s > 0 ? [[-1.85, 2.76, 0.42], [1.85, 2.76, 0.42], [1.55, 3.12, 0], [-1.55, 3.12, 0]] : [[1.85, 2.76, -0.42], [-1.85, 2.76, -0.42], [-1.55, 3.12, 0], [1.55, 3.12, 0]], UV4, [RED.base], [0.85, 0.85, 1.1, 1.1]);
  t.plainIn.box(0, 2.76, 0, 3.72, 0.06, 0.88, { color: GOLD.base });
  for (const s of [-1, 1]) { t.lamp.cyl(s * 1.72, 2.12, 0.2, 0.16, 0.16, 0.38, 10, '#ffffff', 1, '#ffffff'); t.plainIn.cyl(s * 1.72, 2.5, 0.2, 0.11, 0.08, 0.06, 10, GOLD.base); t.plainIn.cyl(s * 1.72, 2.06, 0.2, 0.08, 0.11, 0.06, 10, GOLD.base); const l = t.world(s * 1.72, 2.2, 0.6); lampsAt.push({ x: l.x, y: l.y, z: l.z, r: 0.7 }); }
  [[261, 0], [291, 1], [297, 0], [315, 1], [333, 0], [-13.5, 1], [66, 0], [99, 1], [135, 0]].forEach(([b, k]) => { wall(b!, 14.35); pot(t, t.roundIn, t.plainIn, k!, r); });

  // ── 門廳：兩邊的牆、拱頂、關著的大門 ──
  const { half: H, spring: S, back: Z } = PORCH;
  const z0 = HALL.out - 0.6;
  t.slabIn.face([[-H, 0, z0], [H, 0, z0], [H, 0, Z], [-H, 0, Z]], [0, 1, 0], '#cdbda2', [[-H * 0.25, z0 * 0.25], [H * 0.25, z0 * 0.25], [H * 0.25, Z * 0.25], [-H * 0.25, Z * 0.25]]);
  const K = 14;
  for (const s of [-1, 1]) {
    t.brickIn.face([[s * H, 0, z0], [s * H, 0, Z], [s * H, S, Z], [s * H, S, z0]], [-s, 0, 0], STONE.base, [[z0 * 0.25, 0], [Z * 0.25, 0], [Z * 0.25, S * 0.25], [z0 * 0.25, S * 0.25]], [0.75, 0.75, 1, 1]);
    for (let y = DEEP; y < S + 1.2; y += 6) { const h = Math.min(y + 6, S + 1.2); t.brick.face([[s * (H + 0.9), y, z0], [s * (H + 0.9), y, Z + 0.9], [s * (H + 0.9), h, Z + 0.9], [s * (H + 0.9), h, z0]], [s, 0, 0], STONE.light, [[z0 * 0.25, y * 0.25], [(Z + 0.9) * 0.25, y * 0.25], [(Z + 0.9) * 0.25, h * 0.25], [z0 * 0.25, h * 0.25]]); }
    t.tile.face([[s * (H + 1.2), S + 1.1, z0], [s * (H + 1.2), S + 1.1, Z + 1.2], [0, S + H + 1.3, Z + 1.2], [0, S + H + 1.3, z0]], [s * 0.7, 0.7, 0], INDIGO.hi, [[z0 * 0.5, 0], [(Z + 1.2) * 0.5, 0], [(Z + 1.2) * 0.5, 2.6], [z0 * 0.5, 2.6]]);
    t.plain.at(0, 0, 0); t.plain.box(s * (H + 0.95), S + 1.05, (z0 + Z + 0.9) / 2, 0.5, 0.2, Z - z0 + 1.4, { color: GOLD.base });
    for (const z of PORCH.piers) { t.at(s * H, 0, z, -s * Math.PI / 2); t.plainIn.box(0, S / 2, 0.06, 0.42, S, 0.24, { color: STONE.light, ao: 0.8 }); sconce(t, t.plainIn, 2.15, lampsAt, fires, 1); }
  }
  for (let i = 0; i < K; i += 1) {
    const [a, b] = [(i / K) * Math.PI, ((i + 1) / K) * Math.PI];
    const p = (v: number, z: number): V3 => [Math.cos(v) * H, S + Math.sin(v) * H, z];
    t.brickIn.face([p(a, z0), p(b, z0), p(b, Z), p(a, Z)], [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0], STONE.base, [[z0 * 0.25, a * H * 0.25], [z0 * 0.25, b * H * 0.25], [Z * 0.25, b * H * 0.25], [Z * 0.25, a * H * 0.25]], [0.9]);
    for (const z of PORCH.piers) { const m = (a + b) / 2; t.plainIn.at(Math.cos(m) * (H - 0.08), S + Math.sin(m) * (H - 0.08), z, 0, 0, m); t.plainIn.box(0, 0, 0, 0.2, 0.7, 0.42, { color: i % 2 ? STONE.light : STONE.hi }); }
    // 門板（木頭、金色的釘子）和上面的半圓
    t.woodIn.face([[Math.cos(a) * H, S, Z - 0.05], [Math.cos(b) * H, S, Z - 0.05], [Math.cos(b) * H, S + Math.sin(b) * H, Z - 0.05], [Math.cos(a) * H, S + Math.sin(a) * H, Z - 0.05]], [0, 0, -1], WOOD.dark, [[Math.cos(a) * 3, 0], [Math.cos(b) * 3, 0], [Math.cos(b) * 3, 3], [Math.cos(a) * 3, 3]]);
  }
  t.at(0, 0, Z - 0.1, Math.PI);
  for (const s of [-1, 1]) {
    t.woodIn.box(s * 1.46, S / 2, 0, 2.86, S, 0.12, { color: WOOD.base, ao: 0.8 });
    for (const y of [0.4, 1.3, 2.2]) { t.plainIn.box(s * 1.46, y, 0.07, 2.86, 0.12, 0.05, { color: BRONZE.dark }); for (const x of [0.3, 1, 1.7, 2.4]) t.plainIn.box(s * x, y, 0.11, 0.12, 0.12, 0.05, { color: GOLD.hi }); }
    t.plainIn.cyl(s * 0.24, 1.0, 0.16, 0.08, 0.08, 0.3, 8, GOLD.base);
  }
  t.plainIn.box(0, S + 0.05, 0.02, 5.9, 0.16, 0.2, { color: GOLD.base });
  for (let y = DEEP; y < S + 1.2; y += 6) { const h = Math.min(y + 6, S + 1.2); t.brick.face([[-H - 0.9, y, Z + 0.9], [H + 0.9, y, Z + 0.9], [H + 0.9, h, Z + 0.9], [-H - 0.9, h, Z + 0.9]], [0, 0, 1], STONE.light, [[0, y * 0.25], [1.9, y * 0.25], [1.9, h * 0.25], [0, h * 0.25]]); }
  t.brick.face([[-H - 0.9, S + 1.2, Z + 0.9], [H + 0.9, S + 1.2, Z + 0.9], [0.1, S + H + 1.2, Z + 0.9], [-0.1, S + H + 1.2, Z + 0.9]], [0, 0, 1], STONE.light, [[0, 0], [1.9, 0], [1, 1], [0.9, 1]]);
}
// 觀眾席的四個座位：北邊第二排，跟 2D 一樣從西到東
export const STAND_R = tierR(2) + 0.42;
export const STAND_B = [-24.5, -16.2, 16.2, 24.5];

// ═══ 塔身、石階 ═══
const INNER = -1.92;
export const OUTER = 1.76;
export const stepTop = (s: number) => heightAt(Math.floor(s / 0.42) * 0.42 + 0.21);
const railY = (s: number) => heightAt(s) + 0.84;
export function tower(t: Parts, r: Rand, lampsAt: Lamp[], fires: Fire[]): void {
  // 上面那截塔的牆：往下一直伸進雲裡
  t.brick.curve(UP, UP.r, DEEP, TOP, 0, 360, { color: STONE.light });
  // 接著擂台和上面那截的牆（兩邊對稱）
  const s0 = AT.door + 0.5;
  const s1 = AT.door + 8.4;
  for (const mirror of [false, true]) {
    for (let y = DEEP; y < NECK; y += 6) t.brick.along(s0, s1, () => [INNER, y], () => [INNER, Math.min(NECK, y + 6)], 1, STONE.light, 0.8, mirror);
    t.plain.along(s0, s1, () => [INNER + 0.14, NECK - 0.3], () => [INNER + 0.14, NECK], 1, STONE.hi, 0.8, mirror);
    t.plain.along(s0, s1, () => [INNER + 0.18, NECK - 0.42], () => [INNER + 0.18, NECK - 0.3], 1, GOLD.base, 0.8, mirror);
    t.plain.along(s0, s1, () => [INNER, NECK], () => [INNER + 0.18, NECK], 0, STONE.hi, 0.8, mirror);
  }
  for (let i = 0; i < 12; i += 1) { const [a, b] = [toWorld(s0 + ((s1 - s0) * i) / 12, INNER), toWorld(s0 + ((s1 - s0) * (i + 1)) / 12, INNER)]; t.slab.face([[a.x, NECK, a.z], [b.x, NECK, b.z], [-b.x, NECK, b.z], [-a.x, NECK, a.z]], [0, 1, 0], STONE.base, [[a.x / 4, a.z / 4], [b.x / 4, b.z / 4], [-b.x / 4, b.z / 4], [-a.x / 4, a.z / 4]]); }
  // 側門外的平台
  t.slab.along(AT.door + 0.7, AT.up0 + 0.3, () => [INNER, 0], () => [OUTER, 0], 0, '#e2d6c1');
  // 門檻：圓牆和直的平台中間的三角縫
  t.slab.along(AT.door - 0.5, AT.door + 1.7, () => [INNER - 0.5, -0.015], () => [OUTER + 0.4, -0.015], 0, '#dccfb8');
  // 石階：踏面、立面
  for (let k = Math.floor(AT.up0 / 0.42); k * 0.42 < AT.up1 + 0.3; k += 1) {
    const [a, b] = [k * 0.42, (k + 1) * 0.42];
    const [y, below] = [stepTop(a + 0.1), stepTop(a - 0.1)];
    if (y <= 0.001) continue;
    t.slab.along(a, b, () => [INNER, y], () => [OUTER, y], 0, k % 2 ? '#efe4d0' : '#e2d6c0', 0.5);
    const [p, q] = [toWorld(a, INNER), toWorld(a, OUTER)];
    const f = PATH.frameAt(a);
    if (y > below) { t.plain.face([[p.x, below, p.z], [q.x, below, q.z], [q.x, y, q.z], [p.x, y, p.z]], [-f.tx, 0, -f.tz], '#b8a88e', UV4, [0.85, 0.85, 1, 1]); }
  }
  // 外側的矮牆和下面的塔壁
  const from = AT.door + 0.45;
  const to = AT.up1 + 0.35;
  t.plain.along(from, to, (s) => [OUTER, heightAt(s) - 0.3], (s) => [OUTER, railY(s)], -1, STONE.base);
  t.plain.along(from, to, (s) => [OUTER - 0.05, railY(s)], (s) => [OUTER + 0.41, railY(s)], 0, STONE.hi);
  t.plain.along(from, to, (s) => [OUTER - 0.05, railY(s) - 0.12], (s) => [OUTER - 0.05, railY(s)], -1, STONE.hi);
  t.plain.along(from, to, (s) => [OUTER - 0.02, railY(s) - 0.24], (s) => [OUTER - 0.02, railY(s) - 0.18], -1, GOLD.base);
  t.plain.along(from, to, (s) => [OUTER + 0.41, railY(s) - 0.14], (s) => [OUTER + 0.41, railY(s)], 1, STONE.hi);
  for (let y = DEEP; y < TOP; y += 5) t.brick.along(from, to, (s) => [OUTER + 0.35, Math.min(railY(s), y)], (s) => [OUTER + 0.35, Math.min(railY(s), y + 5)], 1, STONE.light);
  t.plain.along(from, to, (s) => [OUTER + 0.46, heightAt(s) - 0.55], (s) => [OUTER + 0.46, heightAt(s) - 0.25], 1, STONE.hi);
  t.plain.along(from, to, (s) => [OUTER + 0.46, heightAt(s) - 0.62], (s) => [OUTER + 0.46, heightAt(s) - 0.55], 1, GOLD.base);
  // 矮牆上的小燈柱
  for (let s = AT.up0 + 0.6; s < AT.up1 + 1; s += 5.2) {
    const p = toWorld(s, OUTER + 0.18);
    t.at(p.x, railY(s), p.z, r());
    t.plain.taper(0, -0.05, 0, 0.44, 0.36, 0.3, STONE.light, STONE.hi);
    lantern(t, 0.25, lampsAt);
  }
  // 石階頂端的平台：外牆、盡頭的牆
  const [b0, b1] = [13, 39];
  const R = UP.stair + OUTER;
  t.slab.ring(UP, UP.r - 0.7, R + 0.02, TOP, b0, b1, '#e6dac5');
  t.plain.arc(UP, R, R + 0.35, TOP, TOP + 0.78, b0, b1, { color: STONE.base, top: STONE.hi });
  t.plain.arc(UP, R - 0.05, R + 0.41, TOP + 0.72, TOP + 0.86, b0, b1, { color: STONE.hi, under: true });
  t.brick.curve(UP, R + 0.35, DEEP, TOP, b0, b1, { color: STONE.light });
  for (let y = DEEP; y < TOP; y += 5) { const [p, q, n] = [polar(UP, b0, UP.r - 0.4), polar(UP, b0, R + 0.35), polar({ x: 0, z: 0 }, b0 - 90, 1)]; const h = Math.min(TOP, y + 5); t.brick.face([[p.x, y, p.z], [q.x, y, q.z], [q.x, h, q.z], [p.x, h, p.z]], [n.x, 0, n.z], STONE.light, [[0, y / 4], [1, y / 4], [1, h / 4], [0, h / 4]]); }
  { const p = polar(UP, b0, 13.95); t.at(p.x, TOP, p.z, (180 - b0) * D); t.plain.box(0, 0.4, 0, 0.36, 0.8, 4.2, { color: STONE.base }); t.plain.box(0, 0.82, 0, 0.48, 0.12, 4.3, { color: STONE.hi }); }
  // 塔壁的窗、垂幕、壁燈（石階旁邊）
  const onWall = (b: number) => stepTop(PATH.nearest(polar(UP, b, UP.stair).x, polar(UP, b, UP.stair).z).s);
  for (const b of [116, 98, 80]) { t.onRing(UP, b, UP.r, onWall(b), true); blindWindow(t, 1.15, 2.3, 1.35); }
  for (const b of [107, 89, 71]) { t.onRing(UP, b, UP.r, onWall(b), true); banner(t, t.cloth, t.plain, 0.95, b === 71 ? 1.9 : 2.7, b === 71 ? 3.2 : 4.1); }
  for (const b of [111.5, 93.5, 75.5, 60]) { t.onRing(UP, b, UP.r, onWall(b), true); sconce(t, t.plain, 2.1, lampsAt, fires, 1.1); }
  { const s = AT.door + 3.6; const f = PATH.frameAt(s); const p = toWorld(s, INNER); t.at(p.x, 0, p.z, Math.atan2(-f.tz, f.tx)); banner(t, t.cloth, t.plain, 1.1, 3.4, 5.4); t.at(p.x + f.tx * 1.9, 0, p.z + f.tz * 1.9, Math.atan2(-f.tz, f.tx)); sconce(t, t.plain, 2.3, lampsAt, fires, 1.1); }
  // 塔壁外面：窗、腰帶、垂幕（從電梯和窗戶看得到）
  for (const y of [-24, -14, -4.6, 3.2]) {
    for (let b = -172; b < 8; b += 20) {
      if (Math.abs(b - LIFT.b) < 14) continue;
      t.onRing(UP, b, UP.r, y, true); blindWindow(t, 1.1, 2.5);
    }
    t.plain.arc(UP, UP.r - 0.1, UP.r + 0.3, y - 1.5, y - 1.1, -190, 12, { color: STONE.hi, under: true });
    t.plain.arc(UP, UP.r - 0.1, UP.r + 0.34, y - 1.62, y - 1.5, -190, 12, { color: GOLD.base, under: true });
    if (y < 3) for (let b = 100; b < 320; b += 18) { if (Math.abs(b - 180) < 16) continue; t.onRing(HALL, b, HALL.out, y, true); blindWindow(t, 1.1, 2.5); }
    if (y < 3) { t.plain.arc(HALL, 15.9, 16.3, y - 1.5, y - 1.1, 34, 326, { color: STONE.hi, under: true }); t.plain.arc(HALL, 15.9, 16.34, y - 1.62, y - 1.5, 34, 326, { color: GOLD.base, under: true }); }
  }
  for (const b of [-62, -42, -22, -142]) { t.onRing(UP, b, UP.r, TOP - 1, true); banner(t, t.cloth, t.plain, 1.3, 4.2, 0); }
}
// 小燈：銅底座、玻璃燈籠、尖頂；y 是底
function lantern(t: Parts, y: number, lampsAt: Lamp[], k = 1): void {
  t.plain.cyl(0, y, 0, 0.13 * k, 0.1 * k, 0.07 * k, 8, BRONZE.dark);
  t.lamp.cyl(0, y + 0.07 * k, 0, 0.1 * k, 0.12 * k, 0.26 * k, 6, '#ffffff', 1, '#ffffff');
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; t.plain.box(Math.sin(a) * 0.122 * k, y + 0.2 * k, Math.cos(a) * 0.122 * k, 0.022, 0.28 * k, 0.022, { color: BRONZE.dark }); }
  t.plain.cyl(0, y + 0.33 * k, 0, 0.17 * k, 0.03, 0.16 * k, 6, BRONZE.base);
  t.plain.cyl(0, y + 0.48 * k, 0, 0.035, 0.035, 0.07, 6, GOLD.hi);
  const p = t.world(0, y + 0.2 * k, 0);
  lampsAt.push({ x: p.x, y: p.y + 0.15, z: p.z, r: 1 });
}

// ═══ 頂樓露台 ═══
const fwd = polar({ x: 0, z: 0 }, BENCH_B, 1);
const right = polar({ x: 0, z: 0 }, BENCH_B + 90, 1);
const onTerrace = (f: number, r: number): XZ => ({ x: UP.x + fwd.x * f + right.x * r, z: UP.z + fwd.z * f + right.z * r });
export const BENCHES = [onTerrace(7.6, -3.25), onTerrace(7.6, 3.25)];
export const SCOPE = onTerrace(10.5, 1.5);
export const FLAG_AT = [-81, -22, 62, 131].map((b) => polar(UP, b, 11.62));
const GAP = { from: LIFT.b - 7.5, to: LIFT.b + 8.5 };
export function terrace(t: Parts, r: Rand, lampsAt: Lamp[], solid: { x: number; z: number; r: number }[]): void {
  t.slab.ring(UP, 0, UP.r, TOP, 0, 360, '#e9ddc9', { step: 1 });
  // 女兒牆：0.62 公尺高，坐著看出去不會擋；兩個開口（石階、電梯）
  const runs: [number, number][] = [[39 - 360, GAP.from], [GAP.to, 13]];
  for (const [a, b] of runs) {
    t.brick.arc(UP, 11.4, 11.95, TOP - 0.02, TOP + 0.52, a, b, { color: STONE.light, ends: true });
    t.plain.arc(UP, 11.33, 12.04, TOP + 0.5, TOP + 0.62, a, b, { color: STONE.hi, ends: true, under: true });
    t.plain.arc(UP, 11.36, 11.42, TOP + 0.3, TOP + 0.36, a, b, { color: GOLD.base, under: true });
    t.plain.arc(UP, 11.85, 12.4, TOP - 0.75, TOP - 0.35, a + (a < -200 ? 14 : 0), b, { color: STONE.hi, under: true, ends: true });
    t.plain.arc(UP, 11.85, 12.45, TOP - 0.87, TOP - 0.75, a + (a < -200 ? 14 : 0), b, { color: GOLD.base, under: true, ends: true });
    for (const e of [a, b]) { t.onRing(UP, e, 11.68, TOP); t.plain.taper(0, 0, 0, 0.72, 0.62, 0.95, STONE.light, STONE.hi); t.plain.box(0, 0.98, 0, 0.82, 0.1, 0.82, { color: STONE.hi }); lantern(t, 1.03, lampsAt, 1.25); }
  }
  // 垛口只放在南半邊，看夕陽的那面整排空著
  for (let b = 46; b < 238; b += 7) { t.onRing(UP, b, 11.68, TOP + 0.62); t.plain.box(0, 0.14, 0, 0.8, 0.28, 0.6, { color: STONE.light, top: STONE.hi }); }
  // 羅盤和登頂碑
  t.compass.ring(UP, 0, 3.1, TOP + 0.012, 0, 360, '#ffffff', { step: 0.5, unit: true });
  t.at(UP.x, TOP, UP.z, -BENCH_B * D);
  t.plain.taper(0, 0, 0, 1.25, 1.15, 0.26, STONE.mid, STONE.light);
  t.plain.taper(0, 0.26, 0, 0.95, 0.88, 0.14, STONE.light, STONE.hi);
  t.brick.taper(0, 0.4, 0, 0.66, 0.46, 2.15, STONE.hi);
  t.plain.taper(0, 2.5, 0, 0.6, 0.6, 0.08, GOLD.base);
  t.plain.taper(0, 2.58, 0, 0.5, 0.02, 0.55, GOLD.hi);
  t.plain.box(0, 0.46, 0, 0.72, 0.06, 0.72, { color: GOLD.base });
  for (const s of [0, 1]) { t.at(UP.x, TOP, UP.z, (180 - BENCH_B) * D + s * Math.PI); region(t.sign, 0.36, 0.72, AREA.stele, 0, 1.6, 0.292); }
  solid.push({ x: UP.x, z: UP.z, r: 0.95 });
  // 長椅：面向夕陽
  BENCHES.forEach((p, i) => {
    t.at(p.x, TOP, p.z, (180 - BENCH_B) * D);
    for (const s of [-1, 1]) {
      t.plain.box(s * 1.18, 0.22, 0.05, 0.1, 0.44, 0.5, { color: '#3a3444' });
      t.plain.box(s * 1.3, 0.62, -0.24, 0.09, 1.0, 0.09, { color: '#3a3444' });
      const q = t.world(s * 1.3, 1.18, -0.24); t.round.ball(q.x, q.y, q.z, 0.085, 0.085, 0.085, GOLD.hi, 10);
      t.plain.box(s * 1.3, 0.72, 0.0, 0.08, 0.07, 0.56, { color: '#3a3444', top: GOLD.dark });
    }
    for (const z of [-0.14, 0.06, 0.26]) t.wood.box(0, 0.45, z, 2.62, 0.06, 0.17, { color: WOOD.base, top: WOOD.hi, along: true });
    for (const y of [0.66, 0.86]) t.wood.box(0, y, -0.24, 2.62, 0.13, 0.06, { color: WOOD.base, top: WOOD.hi, along: true });
    for (const x of [-0.6, 0.6]) solid.push({ ...xzOf(t.world(x, 0, 0)), r: 0.7 });
    // 兩邊的花台
    for (const s of [-1, 1]) {
      const x = s * 2.02;
      if (i === 0 ? s < 0 : s > 0) continue;
      t.plain.box(x, 0.26, 0, 0.9, 0.52, 0.8, { color: STONE.mid, top: '#6a4a34', ao: 0.75 });
      t.plain.box(x, 0.5, 0, 1.0, 0.09, 0.9, { color: STONE.hi, top: '#6a4a34' });
      t.plain.box(x, 0.28, 0, 0.93, 0.05, 0.83, { color: GOLD.base });
      for (let k = 0; k < 16; k += 1) { const [a, fx, fz] = [r() * 3.14, x + (r() - 0.5) * 0.7, (r() - 0.5) * 0.6]; const [dx, dz] = [Math.cos(a) * 0.24, Math.sin(a) * 0.24]; t.flower.quad([[fx - dx, 0.5, fz - dz], [fx + dx, 0.5, fz + dz], [fx + dx, 0.9, fz + dz], [fx - dx, 0.9, fz - dz]], UV4, [pick(['#ffc0d4', '#fff4f0', '#ffe08a', '#ff9ec0'], r())], [0.7, 0.7, 1, 1], [0, 1, 0]); }
      solid.push({ ...xzOf(t.world(x, 0, 0)), r: 0.75 });
    }
  });
  // 望遠鏡
  t.at(SCOPE.x, TOP, SCOPE.z, (180 - SUN_B) * D);
  t.plain.cyl(0, 0, 0, 0.3, 0.26, 0.08, 12, BRONZE.dark, 1, BRONZE.base);
  t.plain.cyl(0, 0.08, 0, 0.06, 0.05, 0.78, 8, BRONZE.base, 0.8);
  t.plain.box(0, 0.98, 0, 0.42, 0.24, 0.36, { color: BRONZE.base, top: BRONZE.hi });
  for (const s of [-1, 1]) { t.plain.box(s * 0.11, 0.98, 0.24, 0.15, 0.15, 0.16, { color: '#2b2335' }); t.plain.box(s * 0.11, 1.0, -0.22, 0.1, 0.1, 0.12, { color: '#2b2335' }); }
  solid.push({ x: SCOPE.x, z: SCOPE.z, r: 0.45 });
  // 石盆裡被風吹彎的松
  ([[152, 9.2, 1], [208, 9.3, -1], [62, 9.3, -1], [-3, 9.7, 1]] as const).forEach(([b, d, flip]) => {
    const p = polar(UP, b, d);
    t.at(p.x, TOP, p.z, b * D);
    t.plain.taper(0, 0, 0, 1.5, 1.62, 0.55, STONE.mid, '#5a4030', 1.05, 1.15);
    t.plain.box(0, 0.54, 0, 1.76, 0.1, 1.28, { color: STONE.light, top: '#5a4030' });
    t.plain.box(0, 0.3, 0, 1.6, 0.06, 1.12, { color: GOLD.base });
    const v = (x: number, y: number, z = 0) => t.world(x * flip, y, z);
    const spine = [v(0, 0.5), v(-0.34, 1.0), v(-0.36, 1.4, 0.05), v(0.02, 1.85, 0.08), v(0.42, 2.2, 0.02)];
    for (let i = 0; i < 4; i += 1) limb(t.bark, spine[i]!, spine[i + 1]!, 0.13 - i * 0.025, 0.105 - i * 0.025, '#8a6a50');
    limb(t.bark, spine[1]!, v(-0.85, 1.32, 0.1), 0.06, 0.03, '#8a6a50');
    limb(t.bark, spine[3]!, v(0.95, 1.78, -0.1), 0.06, 0.03, '#8a6a50');
    for (const [x, y, z, q] of [[-0.85, 1.4, 0.1, 0.5], [0.45, 2.32, 0, 0.62], [1.02, 1.86, -0.1, 0.44], [-0.1, 2.0, 0.22, 0.46], [-0.4, 1.75, -0.24, 0.36]] as const) { const c = v(x, y, z); blob(t.leaf, { x: c.x, y: c.y, z: c.z, rx: q, ry: q * 0.36, n: 34, size: 0.4, tones: ['#ffffff', '#dcecc8', '#c8e0b8'] }, r, 0.3); }
    solid.push({ x: p.x, z: p.z, r: 1.1 });
  });
  // 角樓：石牆、靛藍尖頂
  for (const b of [92, 180, 236]) {
    const p = polar(UP, b, 11.8);
    t.at(p.x, TOP - 2.2, p.z, (180 - b) * D);
    t.plain.cyl(0, -0.9, 0, 0.5, 1.12, 0.95, 14, STONE.mid, 0.8);
    t.brick.cyl(0, 0, 0, 1.12, 1.12, 5.4, 16, STONE.light);
    t.plain.cyl(0, 5.3, 0, 1.3, 1.34, 0.24, 16, STONE.hi, 0.8, STONE.hi);
    t.plain.cyl(0, 5.2, 0, 1.2, 1.24, 0.12, 16, GOLD.base);
    t.tile.cyl(0, 5.54, 0, 1.46, 0.04, 2.3, 16, INDIGO.hi, 0.85);
    t.plain.cyl(0, 7.75, 0, 0.06, 0.03, 0.55, 6, GOLD.base);
    const q = t.world(0, 8.35, 0); t.round.ball(q.x, q.y, q.z, 0.13, 0.13, 0.13, GOLD.hi, 10);
    for (const a of [0, Math.PI]) { t.at(p.x, TOP - 2.2, p.z, (180 - b) * D + a); t.glow.box(0, 3.9, 1.1, 0.4, 0.8, 0.06, { color: '#ffffff' }); t.plain.box(0, 3.45, 1.12, 0.62, 0.1, 0.16, { color: STONE.hi }); }
    solid.push({ x: p.x, z: p.z, r: 1.35 });
  }
  // 風旗：細長的三角旗往東飄
  FLAG_AT.forEach((p, k) => {
    t.at(p.x, TOP + 0.6, p.z);
    t.plain.taper(0, 0, 0, 0.42, 0.36, 0.26, STONE.light, STONE.hi);
    t.plain.cyl(0, 0.2, 0, 0.05, 0.035, 4.3, 7, '#6a5444');
    const q = t.world(0, 4.56, 0); t.round.ball(q.x, q.y, q.z, 0.1, 0.1, 0.1, GOLD.hi, 10);
    const N = 14;
    const [L, H] = [2.7, 0.95];
    const c = k % 2 ? INDIGO : RED;
    for (let i = 0; i < N; i += 1) {
      const [u, v] = [i / N, (i + 1) / N];
      const [h0, h1] = [H * (1 - u * 0.9), H * (1 - v * 0.9)];
      const y = 4.4;
      t.flag.quad([[u * L, y - h0, 0], [v * L, y - h1, 0], [v * L, y, 0], [u * L, y, 0]], [[u, 0], [v, 0], [v, 1], [u, 1]], [i % 4 === 3 ? c.hi : c.base], [1]);
      t.flag.quad([[u * L, y - h0 * 0.66, 0.012], [v * L, y - h1 * 0.66, 0.012], [v * L, y - h1 * 0.54, 0.012], [u * L, y - h0 * 0.54, 0.012]], [[u, 0], [v, 0], [v, 1], [u, 1]], [GOLD.base], [1]);
    }
  });
}
const xzOf = (v: Vector3): XZ => ({ x: v.x, z: v.z });

// ═══ 玻璃電梯 ═══
// 井道的座標：-z 是正面（外面）、+z 是塔那邊
const turn = -LIFT.face * D;
export const liftMatrix = (y: number, m = new Matrix4()) => m.makeRotationY(turn).setPosition(LIFT_AT.x, y, LIFT_AT.z);
export function shaft(t: Parts, lampsAt: Lamp[]): void {
  const [W, Z] = [1.62, 1.78];
  const [y0, y1] = [LIFT.base - 1, TOP + 3.55];
  t.at(LIFT_AT.x, 0, LIFT_AT.z, turn);
  for (const x of [-W, W]) for (const z of [-Z, Z]) for (let y = y0; y < y1; y += 6) { const h = Math.min(y1, y + 6) - y; t.plain.box(x, y + h / 2, z, 0.13, h, 0.13, { color: BRONZE.base }); }
  // 橫的銅圈只繞後面和兩邊，正面留空，看出去才不會被擋
  for (let y = y0 + 0.4; y < y1; y += 3.45) {
    t.plain.box(0, y, Z, W * 2, 0.12, 0.1, { color: BRONZE.base });
    for (const s of [-1, 1]) t.plain.box(s * W, y, 0, 0.1, 0.12, Z * 2, { color: BRONZE.base });
  }
  // 固定在塔壁上的托架
  for (let y = y0 + 3.85; y < TOP - 2; y += 6.9) for (const x of [-1.1, 1.1]) t.plain.box(x, y, Z + 0.9, 0.16, 0.2, 1.9, { color: BRONZE.dark });
  for (const s of [-1, 1]) for (let y = y0; y < y1; y += 6) { const h = Math.min(y1, y + 6); t.glass.quad([[s * W, y, -Z], [s * W, y, Z], [s * W, h, Z], [s * W, h, -Z]], UV4, ['#ffffff'], [1]); }
  // 頂上的小機房：石牆、金色圓頂
  t.brick.box(0, TOP + 4.75, 0, 3.7, 2.0, 4.0, { color: STONE.light });
  t.plain.box(0, TOP + 3.68, 0, 3.95, 0.24, 4.25, { color: GOLD.base });
  t.plain.box(0, TOP + 5.82, 0, 4.1, 0.2, 4.4, { color: STONE.hi });
  t.plain.box(0, TOP + 5.7, 0, 3.98, 0.08, 4.28, { color: GOLD.base });
  t.round.ball(LIFT_AT.x, TOP + 5.9, LIFT_AT.z, 1.72, 1.35, 1.72, GOLD.base, 24, Math.PI / 2);
  t.plain.cyl(0, TOP + 7.2, 0, 0.09, 0.05, 0.4, 8, GOLD.dark);
  { const q = t.world(0, TOP + 7.7, 0); t.round.ball(q.x, q.y, q.z, 0.16, 0.16, 0.16, GOLD.hi, 10); }
  for (const s of [-1, 1]) { t.at(LIFT_AT.x, TOP + 4.0, LIFT_AT.z, turn + (s * Math.PI) / 2); t.glow.box(0, 0.75, 1.87, 0.7, 0.9, 0.05, { color: '#ffffff' }); t.plain.box(0, 0.22, 1.9, 1.0, 0.1, 0.18, { color: STONE.hi }); }
  // 上車的平台（頂樓）和一樓的門口
  for (const top of [TOP, LIFT.base]) {
    t.at(LIFT_AT.x, top, LIFT_AT.z, turn);
    t.plain.box(0, -0.12, 3.0, 2.5, 0.3, 2.7, { color: BRONZE.dark, top: '#d8b878' });
    for (let z = 1.9; z < 4.3; z += 0.4) t.plain.box(0, 0.035, z, 2.36, 0.012, 0.05, { color: BRONZE.dark });
    for (const s of [-1, 1]) {
      t.plain.box(s * 1.3, 0.5, 2.6, 0.08, 1.0, 1.7, { color: BRONZE.base, top: GOLD.hi });
      t.plain.box(s * 1.32, 1.35, 1.95, 0.16, 2.7, 0.16, { color: BRONZE.base });
      t.at(...t.world(s * 1.32, 2.6, 1.95).toArray() as V3, turn); lantern(t, 0.1, lampsAt, 1.1);
      t.at(LIFT_AT.x, top, LIFT_AT.z, turn);
    }
    t.plain.box(0, 2.72, 1.95, 2.8, 0.14, 0.16, { color: GOLD.base });
  }
  // 每一層的樓層牌：朝著電梯掛在塔壁上
  const levels = [TOP + 3.05, 0.6, -10.5, -19.5, LIFT.base + 3.7];
  levels.forEach((y, i) => {
    if (!i) { t.at(LIFT_AT.x, 0, LIFT_AT.z, turn); region(t.sign, 2.5, 0.4, floorArea(0), 0, TOP + 3.12, 2.06); return; }
    t.onRing(UP, LIFT.b, UP.r, y, true);
    t.wood.box(0, 0, 0.08, 2.9, 0.6, 0.12, { color: WOOD.dark });
    region(t.sign, 2.7, 0.43, floorArea(i), 0, 0, 0.16);
    if (i > 1 && i < 4) { t.onRing(UP, LIFT.b, UP.r, y - 3.4, true); blindWindow(t, 1.6, 2.7); }
  });
  // 一樓：報名大廳的拱門，裡面亮著
  t.onRing(UP, LIFT.b, UP.r, LIFT.base, true);
  blindWindow(t, 2.3, 3.1, 0.05);
  for (const b of [-12, 12]) { t.onRing(UP, LIFT.b + b, UP.r, LIFT.base, true); blindWindow(t, 1.1, 2.3, 0.6); }
  t.slab.ring(UP, UP.r - 0.1, UP.r + 2.5, LIFT.base - 0.05, LIFT.b - 22, LIFT.b + 22, '#e2d6c1');
  t.brick.arc(UP, UP.r - 0.1, UP.r + 2.5, LIFT.base - 1.4, LIFT.base - 0.06, LIFT.b - 22, LIFT.b + 22, { color: STONE.light, ends: true, under: true });
  for (const [a, b] of [[-22, -9], [9, 22]] as const) t.plain.arc(UP, UP.r + 2.2, UP.r + 2.5, LIFT.base, LIFT.base + 0.7, LIFT.b + a, LIFT.b + b, { color: STONE.hi, ends: true });
}
// 車廂（自己的座標：腳底是 y = 0）
export const RIDER: V3 = [0, 0.06, -0.72];
export const DIAL = { x: 0, y: 2.83, z: -LIFT.deep + 0.1, w: 0.2 };
export function liftCar(): { wood: Geo; metal: Shape; glass: Geo; lamp: Geo; dome: BufferGeometry } {
  const [wood, metal, glass, lamp, round] = [new Geo(1.2), new Shape(), new Geo(), new Geo(), new Round()];
  const { half: W, deep: Z } = LIFT;
  const H = 2.95;
  metal.box(0, -0.1, 0, W * 2, 0.16, Z * 2, { color: BRONZE.dark, top: '#8a5f3c' });
  wood.box(0, 0.02, 0, W * 2 - 0.1, 0.07, Z * 2 - 0.1, { color: '#b98558', top: '#cf9c68' });
  metal.cyl(0, 0.052, -0.2, 0.82, 0.82, 0.008, 28, GOLD.base, 1, GOLD.base);
  metal.cyl(0, 0.056, -0.2, 0.72, 0.72, 0.008, 28, RED.base, 1, RED.base);
  // 下半截木板（三面），上面一條細細的金邊，再上去整片玻璃
  const low = 0.4;
  const panel = (x: number, z: number, w: number, d: number) => { wood.box(x, low / 2, z, w, low, d, { color: WOOD.base, ao: 0.8 }); metal.box(x, low + 0.02, z, w + 0.03, 0.05, d + 0.03, { color: GOLD.base }); metal.box(x, low * 0.5, z, w * (w > d ? 0.8 : 1.2), 0.1, d * (w > d ? 1.2 : 0.8), { color: GOLD.dark }); };
  panel(0, -Z + 0.04, W * 2, 0.07);
  for (const s of [-1, 1]) panel(s * (W - 0.04), 0, 0.07, Z * 2);
  for (const x of [-W + 0.03, W - 0.03]) for (const z of [-Z + 0.03, Z - 0.03]) metal.box(x, H / 2, z, 0.085, H, 0.085, { color: GOLD.base });
  for (const s of [-1, 1]) { metal.box(s * (W - 0.03), H, 0, 0.12, 0.14, Z * 2, { color: GOLD.base }); glass.quad([[s * (W - 0.02), low, -Z], [s * (W - 0.02), low, Z], [s * (W - 0.02), H, Z], [s * (W - 0.02), H, -Z]], UV4, ['#ffffff'], [1]); }
  for (const z of [-Z + 0.03, Z - 0.03]) metal.box(0, H, z, W * 2, 0.14, 0.12, { color: GOLD.base });
  glass.quad([[-W, low, -Z + 0.01], [W, low, -Z + 0.01], [W, H, -Z + 0.01], [-W, H, -Z + 0.01]], UV4, ['#ffffff'], [1]);
  // 天花板、燈、金色圓頂
  metal.box(0, H + 0.1, 0, W * 2 + 0.1, 0.1, Z * 2 + 0.1, { color: '#efe4cf' });
  lamp.cyl(0, H - 0.1, 0.1, 0.3, 0.34, 0.1, 18, '#ffffff', 1, '#ffffff');
  lamp.quad([[-0.3, H - 0.1, -0.2], [0.3, H - 0.1, -0.2], [0.3, H - 0.1, 0.4], [-0.3, H - 0.1, 0.4]], UV4, ['#ffffff'], [1], [0, -1, 0]);
  metal.cyl(0, H - 0.04, 0.1, 0.4, 0.4, 0.06, 18, GOLD.base);
  // 樓層表：一排五格，現在在哪一層哪一格亮（格子自己畫）
  metal.box(0, DIAL.y - 0.02, DIAL.z - 0.03, 1.5, 0.2, 0.05, { color: INDIGO.dark });
  round.ball(0, H + 0.14, 0, W + 0.02, 0.5, Z + 0.02, GOLD.base, 24, Math.PI / 2);
  round.ball(0, H + 0.68, 0, 0.1, 0.12, 0.1, GOLD.hi, 10);
  return { wood, metal, glass, lamp, dome: round.build() };
}

// ═══ 觀眾（坐著的小人，一群一起畫）═══
export function spectator(k: number): BufferGeometry {
  const g = new Round();
  const shirt = ['#40447f', '#a3343b', '#2f8a83', '#d9a440'][k]!;
  const hair = ['#2f2a3a', '#7a4a30', '#e8d6a8', '#3a3344'][k]!;
  g.tube(0, 0.05, 0, 0.12, 0.17, 0.4, shirt, 12);
  for (const s of [-1, 1]) { g.ball(s * 0.09, 0.08, 0.2, 0.07, 0.07, 0.2, '#46557a', 8); g.ball(s * 0.19, 0.3, 0.09, 0.05, 0.13, 0.08, shirt, 8); g.ball(s * 0.12, 0.2, 0.2, 0.045, 0.045, 0.045, '#f8d5b6', 8); }
  g.ball(0, 0.68, 0.01, 0.25, 0.24, 0.24, '#f8d5b6', 14);
  g.ball(0, 0.72, -0.04, 0.272, 0.26, 0.262, hair, 14, Math.PI * 0.62);
  for (const s of [-1, 1]) g.ball(s * 0.095, 0.66, 0.235, 0.028, 0.042, 0.016, '#2b2135', 8);
  if (k % 2) g.ball(0, 0.62, -0.1, 0.25, 0.28, 0.17, hair, 10);
  return g.build();
}
// 觀眾坐在哪：避開走道、座位前後，和鏡頭看擂台的那一片
export function crowd(r: Rand): { b: number; r: number; y: number; k: number }[] {
  const out: { b: number; r: number; y: number; k: number }[] = [];
  for (let k = 0; k < RING.tiers; k += 1) {
    const rr = tierR(k + 1) + 0.42;
    const n = Math.round((2 * Math.PI * (rr + 0.07)) / 0.98);
    for (let i = 0; i < n; i += 1) {
      const b = ((i + 0.5) / n) * 360;
      const off = Math.min(b, 360 - b);
      if (off < 46 || AISLES.some((a) => Math.abs(((b - a + 540) % 360) - 180) < 60 / rr) || r() > 0.42) continue;
      out.push({ b, r: rr, y: -RING.drop * k + 0.09, k: Math.floor(r() * 4) });
    }
  }
  return out;
}

// ═══ 遠方的山 ═══
// [方位, 多遠, 山頂多高, 多寬]；照 2D 的地平線：太陽後面一座矮的、右邊最高那座山頂站著另一座試煉塔
const SCALE = 1.12;
const PEAKS: readonly [number, number, number, number, boolean?][] = [
  [-124, 250, 25, 78], [-90, 290, 21, 74], [-66, 380, 14, 70], [-37, 240, 44, 88, true], [-9, 270, 28, 92], [14, 330, 19, 66],
  [46, 260, 30, 84], [82, 300, 38, 96], [113, 250, 22, 70], [146, 290, 33, 88], [178, 330, 24, 80], [208, 260, 30, 80],
];
export function peaks(): { body: Shape; lit: Shape } {
  const [body, lit] = [new Shape(), new Shape()];
  const sun = polar({ x: 0, z: 0 }, SUN_B, 1);
  const c = new Color();
  const haze = new Color('#d9aebc');
  PEAKS.forEach(([b, dist, h0, w0, tall], k) => {
    const o = polar({ x: 0, z: -20 }, b, dist);
    const [top, w] = [h0 * SCALE + 4, w0 * 0.95];
    const [N, M] = [22, 9];
    const base = -58;
    const rise = seeded(40 + k);
    const ph = rise() * 9;
    // 一條條的山脊：角度的起伏往下越來越明顯
    const at = (i: number, j: number): V3 => {
      const a = ((i % N) / N) * Math.PI * 2;
      const u = j / M;
      const ridge = 1 + (0.3 * Math.sin(a * 3 + ph) + 0.2 * Math.sin(a * 5 + ph * 2) + 0.34 * noise(Math.cos(a) * 2.4 + k * 7, Math.sin(a) * 2.4 + u * 3)) * smooth(0, 0.5, u);
      const q = w * 0.62 * u ** 0.92 * ridge;
      return [o.x + Math.cos(a) * q, top - (top - base) * u ** 1.18 + noise(i * 1.7 + k, j * 2.3) * 2.4 * Math.min(1, u * 3), o.z + Math.sin(a) * q];
    };
    for (let j = 0; j < M; j += 1) for (let i = 0; i < N; i += 1) {
      const p: [V3, V3, V3, V3] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
      const n = new Vector3(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]).cross(new Vector3(p[3][0] - p[1][0], p[3][1] - p[1][1], p[3][2] - p[1][2])).normalize();
      // 朝外（不能只看 y：陡的山脊會翻面，被剔除以後就是一個洞）
      if (n.x * (p[0][0] + p[2][0] - o.x * 2) + n.z * (p[0][2] + p[2][2] - o.z * 2) < 0) n.negate();
      const face = n.x * sun.x + n.z * sun.z;
      const snow = j < 2 || (j === 2 && noise(i * 0.9, k) > 0);
      c.set(snow ? '#d9c6e2' : '#7a689f').lerp(new Color(snow ? '#ffdcc0' : '#d08a94'), smooth(-0.1, 0.75, face) * 0.75).lerp(new Color(snow ? '#a894c8' : '#5d4f8a'), smooth(0.1, -0.7, face) * 0.7);
      c.lerp(haze, Math.min(0.62, dist / 720 + smooth(20, -20, (p[0][1] + p[2][1]) / 2) * 0.28));
      body.face(p, [n.x, n.y, n.z], `#${c.getHexString()}`);
    }
    if (!tall) return;
    // 遠方另一座試煉塔
    const y = top - 3;
    for (const g of [body, lit]) g.at(o.x, y, o.z, 0.4);
    const [dark, gold] = ['#75629c', '#c79a72'];
    body.cyl(0, 0, 0, 3.4, 3.1, 7.5, 12, dark, 1, dark); body.cyl(0, 7.3, 0, 3.7, 3.7, 0.8, 12, '#9682b8', 1, '#9682b8');
    body.cyl(0, 8, 0, 2.3, 2.1, 6.4, 12, dark, 1, dark); body.cyl(0, 14.2, 0, 2.6, 2.6, 0.7, 12, '#9682b8', 1, '#9682b8');
    body.cyl(0, 14.8, 0, 1.2, 1.2, 2.2, 10, dark); body.cyl(0, 17, 0, 1.7, 0.05, 3.2, 10, '#5a4f8e'); body.cyl(0, 20, 0, 0.16, 0.1, 1.4, 6, gold);
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.283; for (const [q, yy] of [[3.3, 4.2], [2.25, 11]] as const) if (i % 2 || q < 3) lit.box(Math.sin(a) * q, yy, Math.cos(a) * q, 0.62, 1.2, 0.62, { color: '#ffffff' }); }
  });
  return { body, lit };
}
