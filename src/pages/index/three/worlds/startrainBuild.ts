// 星空鐵道自己的東西：星空列車（車頭、切開看得到裡面的車廂、往台北的車廂）、站房、三個小攤子、月亮路燈、許願樹、星座牌、渾天儀、觀星台、水池、漂在旁邊的小島、發光的鐵軌。
// 名字、顏色、造型照 2D 地圖（pixel/startrainArt.ts）。全部原創。
import {
  AddEquation, AdditiveBlending, BufferGeometry, Color, CustomBlending, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, LinearFilter, Matrix3, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Shape,
  SphereGeometry, TorusGeometry, Vector3, type Texture,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { limb, type Lamp } from '../build';
import type { Kit } from '../engine';
import type { Galaxy } from '../galaxy';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import type { Line } from '../rail';
import { cutout, paint, pick, tile } from '../textures';
import { CAR, CAR2, DOME, GROUND, HOUSE, LOCO, NORTH, PLAT, POND, RAIL_Y, RAIL_Z, SOUTH, TERRACE, nearest, shore } from './startrainPath';

export type V3 = [number, number, number];
type UV = [number, number][];
const SQ: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const SANS = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

export const GOLD = { hi: '#fff0b8', light: '#f4d27c', base: '#d2a04c', dark: '#91693a' };
export const NAVY = { hi: '#8fa4ec', light: '#5468bc', base: '#33448e', dark: '#222f68', deep: '#171e4a' };
export const WOOD = { hi: '#dcaa84', light: '#b67f66', base: '#8f5f58', dark: '#64424d' };
export const STONE = { hi: '#e2dcf8', light: '#b9b1e0', base: '#9389c4', dark: '#665d9c', deep: '#423b72' };
export const CREAM = { hi: '#fffaf0', light: '#efe4e8', base: '#cfc2da', dark: '#9a8cb6' };
export const ROSE = { hi: '#ffc4d0', light: '#e8879e', base: '#bd5a80', dark: '#83406c' };
export const LEAF = { hi: '#8fe0c4', light: '#58b0a6', base: '#3a8290' };
export const FLOWERS = ['#bfe4ff', '#ffd2ea', '#fff2b8', '#d4c4ff', '#b8ffe4'] as const;

// ── 貼圖 ──
// 夜裡的草地：藍綠色，一根一根亮亮的草
export const meadowTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#35748a', 0, 0, 128, 128);
  for (let i = 0; i < 60; i += 1) { const [x, y] = [r() * 128, r() * 128]; const k = r() < 0.5 ? '#3f8a96' : '#2c627e'; for (let q = 0; q < 50; q += 1) px(c, k, Math.floor(x + (r() + r() - 1) * 14 + 128) % 128, Math.floor(y + (r() + r() - 1) * 10 + 128) % 128, 2, 1); }
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#285a78', '#4c9aa2', '#5fb4ae', '#3d8294', '#86d4c2'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 2 + Math.floor(r() * 2));
}, 41));
// 小路：淡紫色的圓石片
export const pathTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#5a5296', 0, 0, 128, 128);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#4e4686', '#665da4'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 2, 1);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 6; x += 1) {
    const [cx, cy] = [x * 21.33 + (y % 2) * 10 + 6 + r() * 4, y * 16 + 6 + r() * 3];
    const [w, h] = [8 + r() * 1.6, 5.4 + r() * 1.2];
    const tone = pick(['#a097d0', '#8f86c2', '#c2b9ea', '#a9a0d8'], r());
    for (let j = -8; j <= 8; j += 1) { const k = Math.sqrt(Math.max(0, 1 - (j / h) ** 2)) * w; if (k < 1) continue; for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { px(c, j > h * 0.55 ? '#6f66aa' : tone, Math.round(cx - k) + ox, Math.round(cy + j) + oy, Math.round(k * 2), 1); if (j < -h * 0.5) px(c, 'rgba(255,255,255,0.2)', Math.round(cx - k) + ox, Math.round(cy + j) + oy, Math.round(k * 2), 1); } }
  }
}, 63));
// 月台：月白色的石磚
export const brickTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#8f86c0', 0, 0, 96, 96);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 4; x += 1) {
    const x0 = x * 24 + (y % 2 ? 12 : 0) + 1;
    const tone = pick(['#d6d0f2', '#c8c1ea', '#bcb4e2', '#e2dcf8', '#cdc6ee'], r());
    for (const ox of [0, 96]) { px(c, tone, x0 + ox, y * 12 + 1, 23, 11); px(c, 'rgba(255,255,255,0.35)', x0 + ox, y * 12 + 1, 23, 1); px(c, 'rgba(60,50,120,0.18)', x0 + ox, y * 12 + 11, 23, 1); }
  }
  for (let i = 0; i < 260; i += 1) px(c, pick(['rgba(255,255,255,0.25)', 'rgba(70,60,130,0.14)'], r()), Math.floor(r() * 96), Math.floor(r() * 96), 1 + Math.floor(r() * 2), 1);
}, 17));
// 橫的木板（接近白色）
export const sidingTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f6f2f4', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) { px(c, '#ffffff', 0, y, 64, 2); px(c, '#b9aec4', 0, y + 7, 64, 1); px(c, '#ddd4de', Math.floor(r() * 64), y, 1, 7); }
}, 5));
// 瓦片：一片一片錯開，灑一點星塵
export const roofTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#8b90ac', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 7; x += 1) { const x0 = x * 10.67 + (y % 2) * 5; const t = pick(['#dfe2f4', '#cfd3ea', '#eceefb'], r()); px(c, t, x0, y * 8, 10, 7); px(c, '#ffffff', x0, y * 8 + 5, 10, 1.4); }
  for (let i = 0; i < 12; i += 1) px(c, '#fff6c8', Math.floor(r() * 64), Math.floor(r() * 64), 2, 2);
}, 29));
// 車廂的地毯：深藍、金邊、金色的星星。整張是一條走道的寬
export const carpetTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#46559f', 0, 0, 64, 64);
  for (let i = 0; i < 500; i += 1) px(c, pick(['#3b4896', '#5161ac', '#42509c'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 2);
  for (const x of [2, 60]) px(c, '#e0b45c', x, 0, 2, 64);
  const star = (x: number, y: number, k: number) => { px(c, '#f4d27c', x - k, y, k * 2 + 1, 1); px(c, '#f4d27c', x, y - k, 1, k * 2 + 1); px(c, '#fff0b8', x - 1, y - 1, 3, 3); };
  star(18, 14, 4); star(46, 30, 4); star(22, 48, 4); star(48, 58, 2); star(32, 31, 2); star(10, 32, 2); star(44, 8, 2);
}, 9));
// 岩石、水晶島的側面
export const rockTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#cfc8ee', 0, 0, 64, 64);
  for (let i = 0; i < 130; i += 1) px(c, pick(['#a79ed4', '#e6e0ff', '#b9b0e2', '#8f86c0'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 3 + Math.floor(r() * 9), 2 + Math.floor(r() * 3));
}, 83));
// 花：五種顏色，一格一朵
export const flowerTexture = (): Texture => cutout(paint(80, 24, (c) => FLOWERS.forEach((f, i) => {
  const x = i * 16 + 7;
  px(c, '#4c9c98', x, 9, 2, 15); px(c, '#3a8290', x - 3, 17, 3, 2); px(c, '#5fb4ae', x + 2, 14, 3, 2);
  px(c, f, x - 4, 4, 10, 4); px(c, f, x - 1, 1, 4, 10); px(c, f, x - 3, 2, 8, 8); px(c, '#ffffff', x - 2, 3, 2, 2); px(c, '#ffe07a', x, 5, 2, 2);
}), 84));
export const bladeTexture = (): Texture => cutout(paint(24, 16, (c, r) => {
  for (let i = 0; i < 24; i += 1) { const h = 5 + Math.floor(r() * 10); const lean = r() * 4 - 2; const color = pick(['#3a8a96', '#5fb4ae', '#8fe0c4', '#2c627e', '#74c8b8'], r()); for (let k = 0; k < h; k += 1) px(c, color, Math.round(i + (lean * k * k) / 160), 15 - k); }
}, 37));
// 許願樹的葉子：淡藍紫色
export const starLeafTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 90; i += 1) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * 13;
    const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d * 0.92)];
    const k = Math.min(0.999, Math.max(0, (i / 90) * 0.75 + (0.5 - y / 32) * 0.45 + r() * 0.2));
    px(c, pick(['#3c3f8c', '#5a5fb6', '#7078ca', '#8f97e0', '#b4bcf6', '#e0d8ff'], k), x, y, 2, 2);
    if (r() < 0.12) px(c, '#ffd8f0', x, y);
  }
}, 8));
// 車窗、房子的窗：上面亮、下面暖
export const windowTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  const g = c.createLinearGradient(0, 0, 0, 32);
  for (const [k, q] of [[0, '#fff0c0'], [0.45, '#ffdc98'], [1, '#f0a860']] as const) g.addColorStop(k, q);
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 30; i += 1) px(c, pick(['rgba(255,255,255,0.16)', 'rgba(190,110,60,0.12)'], r()), Math.floor(r() * 32), Math.floor(r() * 32), 2, 2);
}, 4));

// ── 招牌：一張大圖 ──
const SHEET = 512;
type Spot = { x: number; y: number; w: number; h: number };
const spots = new Map<string, Spot>();
export const signTexture = (): Texture => {
  const t = cutout(paint(SHEET, SHEET, (c) => {
    spots.clear();
    let [x, y, row] = [0, 0, 0];
    const put = (key: string, w: number, h: number, draw: () => void) => {
      if (x + w > SHEET) { x = 0; y += row + 2; row = 0; }
      spots.set(key, { x, y, w, h });
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      draw();
      c.restore();
      x += w + 2;
      row = Math.max(row, h);
    };
    const word = (s: string, cx: number, cy: number, size: number, color: string, max: number) => { c.font = `900 ${size}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, cx, cy, max); };
    const plate = (key: string, s: string, w: number, h: number, size: number) => put(key, w, h, () => { px(c, GOLD.base, 0, 0, w, h); px(c, GOLD.hi, 0, 0, w, 2); px(c, '#1a1f50', 4, 4, w - 8, h - 8); word(s, w / 2, h / 2 + 2, size, '#ffeeb4', w - 14); });
    plate('station', '星空車站', 236, 58, 40);
    plate('taipei', '往 台北', 150, 44, 28);
    plate('candy', '流星糖', 150, 44, 30);
    plate('milk', '月光牛奶', 150, 44, 30);
    plate('donut', '甜甜圈', 150, 44, 30);
    plate('loco', '銀河 7 號', 150, 40, 27);
    const star5 = (cx: number, cy: number, q: number, color: string) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? q * 0.48 : q; c.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } c.fill(); };
    put('stop', 236, 84, () => {
      px(c, NAVY.deep, 0, 0, 236, 84);
      px(c, '#f6f0ff', 5, 5, 226, 74);
      px(c, '#e8c468', 5, 55, 226, 14);
      star5(118, 62, 13, '#ffffff');
      word('星空', 118, 32, 36, '#2a2f6c', 90);
      word('地上', 36, 32, 20, '#6a68a8', 50);
      word('銀河', 200, 32, 20, '#6a68a8', 50);
    });
    // 星座牌：貓座和幾行字
    put('board', 208, 118, () => {
      px(c, '#1a1f50', 0, 0, 208, 118);
      for (let i = 0; i < 60; i += 1) px(c, 'rgba(210,220,255,0.6)', (i * 53) % 208, (i * 31) % 118, 1, 1);
      const pts: [number, number][] = [[18, 62], [30, 24], [52, 46], [78, 46], [98, 24], [108, 62], [84, 92], [44, 92]];
      c.strokeStyle = '#bed6ff';
      c.lineWidth = 2;
      c.beginPath();
      [...pts, pts[0]!].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
      c.stroke();
      for (const [a, b] of pts) star5(a, b, 6, '#fff4c4');
      word('這裡的星座', 158, 22, 16, '#ffe9b0', 90);
      ['貓座', '茶壺座', '書座', '鯨魚座'].forEach((s, i) => word(s, 158, 45 + i * 19, 14, '#dfe4ff', 80));
    });
  }, 1));
  t.minFilter = t.magFilter = LinearFilter;
  return t;
};
const uvOf = (key: string): UV => {
  const q = spots.get(key)!;
  const [u0, u1, v0, v1] = [q.x / SHEET, (q.x + q.w) / SHEET, 1 - (q.y + q.h) / SHEET, 1 - q.y / SHEET];
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
};

// ── 圓的東西（球、圓環、星星）合成一塊：顏色寫在頂點上 ──
export class Solids {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  m = new Matrix4();
  get empty(): boolean { return !this.idx.length; }
  // power 大於 1：在暗的地方也亮（遠遠的窗、小燈）
  add(g: BufferGeometry, color: string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], size: V3 | number = 1, power = 1): void {
    const s: V3 = typeof size === 'number' ? [size, size, size] : size;
    const local = new Matrix4().makeRotationY(rot[1]).multiply(new Matrix4().makeRotationX(rot[0])).multiply(new Matrix4().makeRotationZ(rot[2])).scale(new Vector3(...s)).setPosition(...at);
    const m = this.m.clone().multiply(local);
    const nm = new Matrix3().getNormalMatrix(m);
    const [p, n, ix] = [g.getAttribute('position'), g.getAttribute('normal'), g.getIndex()];
    const base = this.pos.length / 3;
    const [v, c] = [new Vector3(), new Color(color).multiplyScalar(power)];
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.nor.push(v.x, v.y, v.z);
      this.col.push(c.r, c.g, c.b);
    }
    if (ix) for (let i = 0; i < ix.count; i += 1) this.idx.push(base + ix.getX(i));
    else for (let i = 0; i < p.count; i += 1) this.idx.push(base + i);
    g.dispose();
  }
  ball(at: V3, r: V3 | number, color: string, seg = 16, power = 1): void { this.add(new SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))), color, at, [0, 0, 0], r, power); }
  ring(at: V3, R: number, tube: number, color: string, rot: V3 = [0, 0, 0], seg = 32): void { this.add(new TorusGeometry(R, tube, 6, seg), color, at, rot); }
  // 沿著 x 軸躺著的圓柱
  barrel(x0: number, x1: number, y: number, z: number, r0: number, r1: number, color: string, seg = 24): void { this.add(new CylinderGeometry(r1, r0, x1 - x0, seg), color, [(x0 + x1) / 2, y, z], [0, 0, -Math.PI / 2]); }
  // 立體的五角星，面朝 +z
  star(at: V3, r: number, color: string, rot: V3 = [0, 0, 0], depth = 0.3, power = 1): void { this.add(starGeometry(depth), color, at, rot, r, power); }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}
export function starGeometry(depth = 0.3): BufferGeometry {
  const s = new Shape();
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const k = i % 2 ? 0.5 : 1; if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// ── 一起放的一組網格 ──
export class Bag {
  plain = new Geo();
  wood = new Geo(1.2);
  board = new Geo(0.5);
  stone = new Geo(0.5);
  roof = new Geo(0.4);
  warm = new Geo();
  glow = new Geo();
  sign = new Geo();
  round = new Solids();
  m = new Matrix4();
  private all = [this.plain, this.wood, this.board, this.stone, this.roof, this.warm, this.glow, this.sign, this.round];
  at(x: number, y: number, z: number, ry = 0): this { this.m.makeRotationY(ry).setPosition(x, y, z); return this.sync(); }
  private sync(): this { for (const g of this.all) g.m.copy(this.m); return this; }
  in(x: number, y: number, z: number, ry: number, draw: () => void): void {
    const old = this.m.clone();
    this.m.multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
    this.sync();
    draw();
    this.m.copy(old);
    this.sync();
  }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  light(lamps: Lamp[], x: number, y: number, z: number, r: number): void { const v = this.world(x, y, z); lamps.push({ x: v.x, y: v.y, z: v.z, r }); }
  // 一片朝 +z 的招牌、窗
  label(key: string, x: number, y: number, z: number, w: number): void { const q = spots.get(key)!; const h = (w * q.h) / q.w; this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], uvOf(key), ['#ffffff'], [1]); }
  pane(x: number, y: number, z: number, w: number, h: number, tone = '#ffffff'): void { this.warm.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], SQ, [tone], [1]); }
  // 金色的框，中間亮亮的窗
  window(x: number, y: number, z: number, w: number, h: number, frame = GOLD.light, bars = true): void {
    this.pane(x, y, z + 0.02, w, h);
    for (const s of [-1, 1]) { this.plain.box(x + (s * (w + 0.08)) / 2, y, z + 0.03, 0.08, h + 0.16, 0.08, { color: frame }); this.plain.box(x, y + (s * (h + 0.08)) / 2, z + 0.03, w + 0.16, 0.08, 0.08, { color: frame }); }
    if (bars) { this.plain.box(x, y, z + 0.03, 0.04, h, 0.04, { color: frame }); this.plain.box(x, y + h * 0.08, z + 0.03, w, 0.04, 0.04, { color: frame }); }
  }
}

// ═══════════════════ 島 ═══════════════════
// 地面：照著島的外圍一排一排鋪，邊緣才會整齊
export function ground(): BufferGeometry {
  const [NX, NZ] = [170, 54];
  const [pos, col, on, uv, idx]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  for (let j = 0; j <= NZ; j += 1) {
    const z = NORTH + ((SOUTH - NORTH) * j) / NZ;
    const [a, b] = shore(z);
    for (let i = 0; i <= NX; i += 1) {
      const x = a + ((b - a) * i) / NX;
      const n = nearest(x, z);
      const e = Math.min(x - a, b - x, SOUTH - z);
      const wild = smooth(3, 6, n.dist) * smooth(0, 3, e);
      const pond = Math.hypot((x - POND.x) / (POND.rx + 0.9), (z - POND.z) / (POND.rz + 0.9));
      pos.push(x, GROUND + (noise(x * 0.13, z * 0.13) * 0.16 + noise(x * 0.4, z * 0.4) * 0.05) * wild * smooth(0.95, 1.5, pond) - 0.5 * (1 - smooth(0.7, 0.92, pond)), z);
      const wob = noise(x * 0.8, z * 0.8) * 0.5;
      const way = n.s < 27 || z < 6 ? (2.0 + wob - n.dist) / 0.9 : 0;
      const pool = (0.16 - Math.abs(pond - 1.06)) / 0.1 + wob * 0.4;
      const branch = z > 3 && z < 8.4 ? (1.1 + wob - Math.abs(z - 6.2 - Math.sin(x * 0.16) * 0.7)) / 0.9 : 0;
      const step = z > HOUSE.z + 2 && n.dist < 7 && n.s < 27 ? (1.1 + wob * 0.6 - Math.abs(x - HOUSE.x)) / 0.7 : 0;
      on.push(Math.min(1, Math.max(0, way, pool, step, x > -24 && x < 26 ? branch : 0)));
      const k = 0.9 + noise(x * 0.23 + 4, z * 0.23) * 0.2 + noise(x * 0.9, z * 0.9 + 7) * 0.09 + 0.35 * (1 - smooth(0, 0.7, e));
      col.push(k, k, k);
      uv.push(0, 0);
      if (i < NX && j < NZ) { const q = j * (NX + 1) + i; idx.push(q, q + NX + 2, q + 1, q, q + NX + 1, q + NX + 2); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(on, 1));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 島的側面：一圈往下收的岩石，嵌著水晶
export function rim(g: Geo, b: Bag): void {
  const edge: [number, number][] = [];
  const step = 1.1;
  for (let z = NORTH; z < SOUTH; z += step) edge.push([shore(z)[0], z]);
  const [a0, a1] = shore(SOUTH);
  for (let k = 0; k <= 26; k += 1) edge.push([a0 + ((a1 - a0) * k) / 26, SOUTH]);
  for (let z = SOUTH - step; z > NORTH; z -= step) edge.push([shore(z)[1], z]);
  const [b0, b1] = shore(NORTH);
  for (let k = 0; k <= 60; k += 1) edge.push([b1 + ((b0 - b1) * k) / 60, NORTH]);
  const mid: [number, number] = [-6, 11];
  const ring = (i: number, k: number): V3 => {
    const [x, z] = edge[(i + edge.length) % edge.length]!;
    const spur = 0.5 + 0.5 * noise(i * 0.31, 3);
    const [y, inn] = [[0, -0.01], [-0.32, -0.012], [-1.5 - spur, 0.05], [-4 - spur * 5, 0.2], [-7 - spur * 9, 0.42]][k] as [number, number];
    const w = k > 1 ? noise(i * 0.7, k * 3) * 0.05 : 0;
    return [x + (mid[0] - x) * (inn + w), GROUND + y, z + (mid[1] - z) * (inn + w)];
  };
  const tones = [LEAF.hi, '#6a5cae', '#54478e', '#3a3070'];
  for (let i = 0; i < edge.length; i += 1) for (let k = 0; k < 4; k += 1) {
    const [p, q, s, t] = [ring(i, k), ring(i + 1, k), ring(i + 1, k + 1), ring(i, k + 1)];
    g.quad([t, s, q, p], [[i * 0.5, k + 1], [i * 0.5 + 0.5, k + 1], [i * 0.5 + 0.5, k], [i * 0.5, k]], [tones[k]!], [0.85, 0.85, 1, 1], undefined, true);
  }
  // 邊邊的水晶
  const r = seeded(33);
  for (let i = 4; i < edge.length; i += 9) {
    const [x, y, z] = ring(i, 1);
    b.at(x, y - 0.2, z, r() * 6);
    for (let k = 0; k < 3; k += 1) crystal(b, (k - 1) * 0.35, 0, (r() - 0.5) * 0.4, 0.45 + r() * 0.6, pick(['#8fd8ff', '#c0a8ff', '#ffb8e0'], r()), (k - 1) * 0.45);
  }
}
export function crystal(b: Bag, x: number, y: number, z: number, h: number, color: string, lean = 0): void {
  b.round.add(new CylinderGeometry(0.17, 0.12, 1, 6), color, [x + lean * h * 0.3, y + h * 0.4, z], [0, 0, -lean], [h, h, h], 1.9);
  b.round.add(new CylinderGeometry(0.001, 0.17, 0.4, 6), color, [x + lean * h * 0.95, y + h * 1.02, z], [0, 0, -lean], [h, h, h], 2.6);
}

// 月台：西邊的邊照著樓梯斜切
export function platform(b: Bag, edgeLine: { a: [number, number]; c: [number, number] }): void {
  b.at(0, 0, 0);
  const { x1, z0, z1 } = PLAT;
  const cut = -19.4;
  const top = (p: [V3, V3, V3, V3], color: string, y = 0) => b.stone.quad(p.map((q): V3 => [q[0], y, q[2]]) as [V3, V3, V3, V3], p.map((q): [number, number] => [q[0] * 0.42, q[2] * 0.42]), [color], [1], [0, 1, 0]);
  const { a, c } = edgeLine;
  top([[a[0], 0, a[1]], [c[0], 0, c[1]], [cut, 0, z1], [cut, 0, z0]], '#ffffff');
  for (let x = cut; x < x1 - 0.01; x += (x1 - cut) / 12) { const n = x + (x1 - cut) / 12; top([[x, 0, z1], [n, 0, z1], [n, 0, z0], [x, 0, z0]], '#ffffff'); }
  // 側面
  const wall = (p: [number, number], q: [number, number], y0: number) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.stone.quad([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]]], [[0, 0], [l * 0.42, 0], [l * 0.42, -y0 * 0.42], [0, -y0 * 0.42]], [STONE.light], [0.6, 0.6, 1, 1]); };
  wall(a, c, GROUND);
  wall(c, [cut, z1], GROUND);
  wall([cut, z1], [x1, z1], GROUND);
  wall([x1, z1], [x1, z0], GROUND);
  wall([x1, z0], a, GROUND - 0.6);
  // 石頭的收邊、黃色警戒線
  const w = x1 - a[0];
  b.plain.box(a[0] + w / 2, 0.012, z0 + 0.12, w, 0.05, 0.26, { color: STONE.hi });
  b.plain.box(cut + (x1 - cut) / 2, 0.012, z1 - 0.1, x1 - cut, 0.05, 0.22, { color: STONE.hi });
  b.plain.box(a[0] + w / 2 + 0.5, 0.006, z0 + 0.62, w - 1, 0.02, 0.24, { color: '#ffd868' });
  for (let x = a[0] + 1; x < x1 - 0.2; x += 0.5) b.plain.box(x, 0.012, z0 + 0.62, 0.22, 0.02, 0.1, { color: '#fff8d4' });
}

// ── 木露台：板子一條一條、欄杆 ──
export function terrace(b: Bag): void {
  const r = seeded(77);
  const deck = (x0: number, x1: number, z0: number, z1: number) => {
    for (let z = z0 + 0.15; z < z1; z += 0.3) for (let x = x0 - r() * 1.6; x < x1; x += 2.4) {
      const [p, q] = [Math.max(x0, x) + 0.01, Math.min(x1, x + 2.4) - 0.01];
      if (q - p > 0.05) b.wood.box((p + q) / 2, -0.05, z, q - p, 0.1, 0.285, { color: pick(['#c08a80', '#cc9a88', '#b27e78', '#d2a48c'], r()), along: true, noBottom: true });
    }
    b.wood.box((x0 + x1) / 2, -0.24, (z0 + z1) / 2, x1 - x0, 0.28, z1 - z0, { color: WOOD.dark });
  };
  b.at(0, 0, 0);
  const T = TERRACE;
  deck(T.x0, T.x1, T.z0, T.z1);
  deck(33, T.x0, PLAT.z1, 7.6);
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(l / 1.7);
    const flat = Math.abs(z1 - z0) < 0.1;
    for (let i = 0; i <= n; i += 1) {
      const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
      b.plain.box(x, 0.42, z, 0.09, 0.84, 0.09, { color: NAVY.base });
      b.round.ball([x, 0.9, z], 0.075, GOLD.light, 8, 1.3);
    }
    for (const y of [0.78, 0.42]) b.plain.box((x0 + x1) / 2, y, (z0 + z1) / 2, flat ? l : 0.05, 0.05, flat ? 0.05 : l, { color: y > 0.6 ? GOLD.light : GOLD.base });
  };
  rail(T.x0 + 0.1, T.z0 + 0.08, T.x1 - 0.08, T.z0 + 0.08);
  rail(T.x1 - 0.08, T.z0 + 0.08, T.x1 - 0.08, T.z1 - 0.08);
  rail(T.x0 + 0.1, T.z1 - 0.08, T.x1 - 0.08, T.z1 - 0.08);
  // 撐在星空上的柱子
  for (const [x, z] of [[41, 10.4], [46.8, 10.4], [46.8, 1.2], [46.8, 5.8]] as const) { b.plain.box(x, -1.6, z, 0.24, 2.6, 0.24, { color: WOOD.dark }); }
  // 小望遠鏡
  b.at(46.2, 0, 4.2, -0.75);
  for (const a of [0, 2.1, 4.2]) b.round.add(new CylinderGeometry(0.03, 0.035, 1.05, 8), WOOD.light, [Math.sin(a) * 0.2, 0.5, Math.cos(a) * 0.2], [Math.cos(a) * -0.4, 0, Math.sin(a) * 0.4]);
}
// 立起來的小望遠鏡鏡筒（另外算角度）
export function scope(b: Bag): void {
  b.at(46.2, 1.22, 4.2, 0.95);
  const g = new CylinderGeometry(0.11, 0.09, 1.05, 16);
  b.round.add(g, NAVY.light, [0, 0, 0], [0, 0, -1.05]);
  for (const [k, q, c] of [[-0.55, 0.1, GOLD.light], [0.52, 0.135, GOLD.light], [0.05, 0.125, GOLD.base]] as const) b.round.add(new CylinderGeometry(q, q, 0.09, 16), c, [Math.sin(1.05) * k, Math.cos(1.05) * k, 0], [0, 0, -1.05]);
}

// ── 長椅：木頭椅背、軟墊、兩邊金色的柱子頂著星星 ──
export function bench(b: Bag, tone: { base: string; light: string; dark: string }): void {
  for (let i = 0; i < 3; i += 1) b.wood.box(0, 0.62 + i * 0.17, -0.3, 1.86, 0.13, 0.05, { color: i % 2 ? WOOD.light : WOOD.hi, along: true });
  b.wood.box(0, 0.36, 0, 1.9, 0.08, 0.6, { color: WOOD.base, along: true });
  b.plain.box(0, 0.43, 0.02, 1.8, 0.08, 0.56, { color: tone.base, top: tone.light });
  b.plain.box(0, 0.33, 0.29, 1.8, 0.13, 0.03, { color: tone.dark });
  for (const s of [-1, 1]) { b.round.add(new CylinderGeometry(0.045, 0.05, 0.98, 10), GOLD.base, [s * 0.98, 0.49, -0.3]); b.round.star([s * 0.98, 1.08, -0.3], 0.11, GOLD.light, [0, 0, 0], 0.3, 1.5); b.plain.box(s * 0.84, 0.17, 0.05, 0.08, 0.36, 0.44, { color: GOLD.dark }); }
}

// ── 月亮路燈：藍色的柱子，彎彎的鉤上掛一顆燈 ──
export function moonLamp(b: Bag, lamps: Lamp[], r = 1): void {
  b.round.add(new CylinderGeometry(0.16, 0.2, 0.16, 12), GOLD.base, [0, 0.08, 0]);
  b.round.add(new CylinderGeometry(0.045, 0.06, 2.5, 10), NAVY.light, [0, 1.3, 0]);
  for (const y of [0.55, 2.3]) b.round.add(new CylinderGeometry(0.075, 0.075, 0.07, 10), GOLD.light, [0, y, 0]);
  b.round.add(new TorusGeometry(0.3, 0.036, 6, 20, Math.PI), NAVY.light, [0.3, 2.55, 0]);
  b.round.add(new CylinderGeometry(0.05, 0.13, 0.1, 12), GOLD.light, [0.6, 2.5, 0]);
  b.glow.cyl(0.6, 2.12, 0, 0.1, 0.16, 0.12, 12, '#ffffff');
  b.glow.cyl(0.6, 2.24, 0, 0.16, 0.11, 0.2, 12, '#ffffff');
  b.round.star([0.6, 2.06, 0], 0.07, GOLD.light, [0, 0, 0], 0.4, 1.4);
  b.light(lamps, 0.6, 2.2, 0, r);
}

// ═══════════════════ 站房 ═══════════════════
export function house(b: Bag, lamps: Lamp[]): void {
  const { x, z, w, d } = HOUSE;
  const [hw, H] = [w / 2, 2.5];
  b.at(x, GROUND, z);
  b.stone.box(0, 0.2, 0, w + 0.3, 0.4, d + 0.3, { color: STONE.light, ao: 0.7, noBottom: true });
  b.board.box(0, 0.4 + H / 2, 0, w, H, d, { color: '#f0e4e6', ao: 0.8, noBottom: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.wood.box(sx * (hw - 0.02), 0.4 + H / 2, sz * (d / 2 - 0.02), 0.22, H, 0.22, { color: WOOD.light });
  const front = (side: 1 | -1) => b.in(0, 0, side * (d / 2), side > 0 ? 0 : Math.PI, () => {
    for (const q of [-1.05, 1.05]) b.wood.box(q, 0.4 + H / 2, 0.03, 0.18, H, 0.14, { color: WOOD.light });
    // 雙開門
    b.wood.box(0, 1.35, 0.05, 1.7, 2.0, 0.08, { color: NAVY.light });
    b.plain.box(0, 1.35, 0.1, 0.05, 2, 0.03, { color: GOLD.base });
    for (const q of [-0.42, 0.42]) { b.window(q, 1.65, 0.09, 0.46, 0.8, GOLD.light, false); b.round.ball([q * 0.35, 1.2, 0.14], 0.045, GOLD.hi, 8, 1.4); }
    for (const q of [-3.6, -2.1, 2.1, 3.6]) {
      b.window(q, 1.75, 0.02, 1.0, 1.05, CREAM.hi);
      b.wood.box(q, 1.05, 0.2, 1.3, 0.2, 0.3, { color: WOOD.base });
      for (let i = 0; i < 6; i += 1) b.round.ball([q - 0.5 + i * 0.2, 1.24 + (i % 2) * 0.05, 0.22], 0.095, FLOWERS[i % 5]!, 6, 1.25);
    }
    b.label('station', 0, 2.6, 0.9, 2.3);
    b.plain.box(0, 2.6, 0.84, 2.4, 0.66, 0.1, { color: GOLD.dark });
    b.stone.box(0, 0.12, 0.5, 2.2, 0.24, 0.8, { color: STONE.hi, ao: 0.8 });
    for (const q of [-1.35, 1.35]) { b.glow.cyl(q, 2.0, 0.2, 0.07, 0.09, 0.2, 10, '#ffffff'); b.round.add(new CylinderGeometry(0.03, 0.12, 0.08, 10), GOLD.light, [q, 2.25, 0.2]); }
    b.light(lamps, 0, 2.1, 0.9, 1.15);
  });
  front(1);
  front(-1);
  for (const s of [-1, 1]) b.in(s * hw, 0, 0, (s * Math.PI) / 2, () => { for (const q of [-1.2, 1.2]) b.window(q, 1.75, 0.02, 1.0, 1.05, CREAM.hi); });
  // 四面斜的藍瓦屋頂
  const [ex, ez, y0, y1, rx] = [hw + 0.7, d / 2 + 0.7, 0.4 + H - 0.1, 5.0, hw - 1.5];
  const face = (p: [V3, V3, V3, V3], len: number, tall: number, inset: number) => b.roof.quad(p, [[0, 0], [len * 0.42, 0], [(len - inset) * 0.42, tall * 0.42], [inset * 0.42, tall * 0.42]], ['#6a7ccc'], [0.8, 0.8, 1.05, 1.05]);
  const tall = Math.hypot(ez, y1 - y0);
  face([[-ex, y0, ez], [ex, y0, ez], [rx, y1, 0], [-rx, y1, 0]], ex * 2, tall, ex - rx);
  face([[ex, y0, -ez], [-ex, y0, -ez], [-rx, y1, 0], [rx, y1, 0]], ex * 2, tall, ex - rx);
  face([[ex, y0, ez], [ex, y0, -ez], [rx, y1, 0], [rx, y1, 0]], ez * 2, tall, ez);
  face([[-ex, y0, -ez], [-ex, y0, ez], [-rx, y1, 0], [-rx, y1, 0]], ez * 2, tall, ez);
  b.wood.box(0, y0 - 0.06, 0, ex * 2 + 0.06, 0.16, ez * 2 + 0.06, { color: WOOD.light });
  b.plain.box(0, y1 + 0.03, 0, rx * 2 + 0.2, 0.14, 0.18, { color: GOLD.light });
  // 中間的山牆和鐘
  for (const s of [1, -1] as const) b.in(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
    const [gz, gy, gw] = [d / 2 + 0.74, y0, 1.9];
    b.board.quad([[-gw, gy, gz], [gw, gy, gz], [0, gy + 2.15, gz], [0, gy + 2.15, gz]], [[0, 0], [1.9, 0], [0.95, 1.1], [0.95, 1.1]], [CREAM.light], [1]);
    const q = (e: number): [V3, V3, V3, V3] => (e > 0 ? [[gw + 0.3, gy - 0.3, gz + 0.16], [gw + 0.3, gy - 0.3, 0], [0, gy + 2.36, 0], [0, gy + 2.36, gz + 0.16]] : [[-gw - 0.3, gy - 0.3, 0], [-gw - 0.3, gy - 0.3, gz + 0.16], [0, gy + 2.36, gz + 0.16], [0, gy + 2.36, 0]]);
    for (const e of [1, -1]) {
      b.roof.quad(q(e), [[0, 0], [1.4, 0], [1.4, 1.4], [0, 1.4]], ['#6a7ccc'], [0.85, 0.85, 1.05, 1.05]);
      const [p0, p1]: [V3, V3] = [[e * (gw + 0.3), gy - 0.3, gz + 0.17], [0, gy + 2.36, gz + 0.17]];
      const lo = (p: V3): V3 => [p[0], p[1] - 0.2, p[2]];
      b.plain.quad(e > 0 ? [lo(p0), p0, p1, lo(p1)].reverse() as [V3, V3, V3, V3] : [lo(p0), p0, p1, lo(p1)], SQ, [WOOD.hi], [1], [0, 0, 1]);
    }
    b.round.add(new CylinderGeometry(0.62, 0.62, 0.1, 32), GOLD.base, [0, gy + 0.78, gz + 0.04], [Math.PI / 2, 0, 0]);
    b.round.add(new CylinderGeometry(0.52, 0.52, 0.12, 32), '#fffbe8', [0, gy + 0.78, gz + 0.05], [Math.PI / 2, 0, 0], 1, 1.35);
    for (let i = 0; i < 12; i += 1) b.plain.box(Math.sin((i / 6) * Math.PI) * 0.42, gy + 0.78 + Math.cos((i / 6) * Math.PI) * 0.42, gz + 0.115, 0.04, 0.04, 0.01, { color: WOOD.dark });
    b.round.star([0, gy + 2.7, gz], 0.32, GOLD.light, [0, 0, 0], 0.3, 1.6);
  });
  // 煙囪
  b.stone.box(2.9, 4.8, -0.7, 0.6, 1.5, 0.6, { color: '#a88a9a', ao: 0.8 });
  b.plain.box(2.9, 5.6, -0.7, 0.8, 0.14, 0.8, { color: STONE.light });
}
// 鐘在世界的哪裡（指針另外轉）
export const CLOCK = { y: GROUND + 0.4 + 2.5 - 0.1 + 0.78, dz: HOUSE.d / 2 + 0.74 + 0.13 };

// ═══════════════════ 小攤子 ═══════════════════
export type StallKind = 'candy' | 'milk' | 'donut';
export function stall(b: Bag, lamps: Lamp[], kind: StallKind): void {
  const p = { candy: ROSE, milk: { hi: '#f4f0ff', light: STONE.hi, base: STONE.light, dark: STONE.base }, donut: { ...LEAF, dark: '#295f78' } }[kind];
  // 檯子：一塊一塊的直板、金色的邊
  for (let i = 0; i < 8; i += 1) b.wood.box(-1.05 + i * 0.3, 0.45, 0.42, 0.29, 0.9, 0.1, { color: i % 2 ? p.base : p.dark, ao: 0.75 });
  for (const s of [-1, 1]) b.wood.box(s * 1.16, 0.45, 0, 0.1, 0.9, 0.94, { color: p.dark, ao: 0.75 });
  b.plain.box(0, 0.93, 0.18, 2.6, 0.08, 0.76, { color: GOLD.base, top: '#ffe9b8' });
  b.plain.box(0, 0.42, 0.485, 1.52, 0.5, 0.04, { color: GOLD.dark });
  b.label(kind, 0, 0.42, 0.515, 1.44);
  // 後面的架子
  b.wood.box(0, 1.1, -0.86, 2.4, 2.2, 0.08, { color: '#8a5f78', ao: 0.8 });
  for (const y of [1.3, 1.75]) { b.wood.box(0, y, -0.72, 2.2, 0.05, 0.24, { color: WOOD.hi, along: true }); for (let i = 0; i < 9; i += 1) b.round.ball([-0.95 + i * 0.24, y + 0.12, -0.72], [0.08, 0.1, 0.08], FLOWERS[(i + (y > 1.5 ? 2 : 0)) % 5]!, 8, 1.2); }
  for (const x of [-1.16, 1.16]) for (const z of [-0.8, 0.5]) b.round.add(new CylinderGeometry(0.05, 0.05, 2.15, 8), GOLD.light, [x, 1.08, z]);
  // 雨棚
  const n = 8;
  for (let i = 0; i < n; i += 1) {
    const [x0, x1] = [-1.36 + (i / n) * 2.72, -1.36 + ((i + 1) / n) * 2.72];
    const c = i % 2 ? CREAM.hi : p.light;
    b.plain.quad([[x0, 2.02, 0.95], [x1, 2.02, 0.95], [x1, 2.36, -0.9], [x0, 2.36, -0.9]], SQ, [c], [0.95, 0.95, 1, 1]);
    b.plain.quad([[x1, 2.0, 0.95], [x0, 2.0, 0.95], [x0, 2.34, -0.9], [x1, 2.34, -0.9]], SQ, [c], [0.75]);
    b.plain.box((x0 + x1) / 2, 1.93, 0.95, x1 - x0, 0.2, 0.03, { color: c });
    b.round.ball([(x0 + x1) / 2, 1.83, 0.95], [0.16, 0.08, 0.02], c, 8);
  }
  for (const s of [-1, 1]) { b.glow.cyl(s * 1.05, 1.52, 0.86, 0.075, 0.1, 0.2, 10, '#ffffff'); b.round.add(new CylinderGeometry(0.03, 0.13, 0.08, 10), GOLD.light, [s * 1.05, 1.77, 0.86]); }
  b.light(lamps, 0, 1.75, 0.95, 1.05);
  if (kind === 'candy') {
    // 一顆大星星坐在雨棚上，笑笑的
    b.round.star([0, 3.05, 0.1], 0.86, GOLD.light, [0, 0, 0.06], 0.3, 1.35);
    for (const x of [-0.17, 0.17]) b.round.ball([x, 3.12, 0.36], [0.05, 0.08, 0.03], '#5a3a4a', 8);
    b.round.add(new TorusGeometry(0.1, 0.02, 6, 14, Math.PI), '#5a3a4a', [0, 2.98, 0.36], [0, 0, Math.PI]);
    for (const x of [-0.95, -0.6, 0.6, 0.95]) {
      b.round.add(new CylinderGeometry(0.13, 0.13, 0.26, 14), '#b8d0f0', [x, 1.1, 0.22]);
      b.round.add(new CylinderGeometry(0.1, 0.12, 0.07, 14), WOOD.hi, [x, 1.26, 0.22]);
      for (let k = 0; k < 6; k += 1) b.round.star([x + Math.sin(k * 1.05) * 0.11, 1.03 + (k % 3) * 0.07, 0.22 + Math.cos(k * 1.05) * 0.11], 0.05, ['#ffd86a', '#ff9ec0', '#8fe0ff'][k % 3]!, [0, k * 1.05, k], 0.4, 1.5);
    }
  } else if (kind === 'milk') {
    // 彎彎的月亮躺在屋頂上
    const s = new Shape();
    s.absarc(0, 0, 1.3, Math.PI * 1.02, Math.PI * 1.98, false);
    s.absarc(0, 0.42, 1.34, -0.36, Math.PI + 0.36, true);
    s.closePath();
    const g = new ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 20 });
    g.translate(0, 0, -0.25);
    b.round.add(g, '#ffeeb8', [0, 3.5, 0], [0, 0, 0], 1, 1.35);
    b.round.star([0, 3.35, 0.05], 0.26, GOLD.light, [0, 0, 0.1], 0.3, 1.7);
    for (const x of [-1, -0.8, 0.55, 0.75, 0.95]) { b.round.add(new CylinderGeometry(0.065, 0.07, 0.2, 12), '#ffffff', [x, 1.07, 0.24], [0, 0, 0], 1, 1.2); b.round.add(new CylinderGeometry(0.035, 0.055, 0.09, 12), '#e4ecff', [x, 1.21, 0.24]); b.round.add(new CylinderGeometry(0.045, 0.045, 0.03, 12), GOLD.light, [x, 1.27, 0.24]); b.round.add(new CylinderGeometry(0.072, 0.072, 0.05, 12), '#9ab0f0', [x, 1.06, 0.24]); }
  } else {
    // 帶環的行星
    b.round.add(new SphereGeometry(0.95, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), LEAF.light, [0, 2.72, 0], [0, 0, 0.12], 1, 1.15);
    for (const [y, q] of [[2.95, 0.93], [3.28, 0.78]] as const) b.round.ring([0, y, 0], q, 0.05, LEAF.hi, [Math.PI / 2, 0, 0]);
    b.round.add(new TorusGeometry(1.42, 0.085, 6, 44), GOLD.light, [0, 2.86, 0], [Math.PI / 2 - 0.18, 0, 0.1], [1, 1, 0.5], 1.3);
    b.round.add(new TorusGeometry(1.22, 0.05, 6, 44), ROSE.light, [0, 2.86, 0], [Math.PI / 2 - 0.18, 0, 0.1], [1, 1, 0.5], 1.2);
    for (let i = 0; i < 7; i += 1) {
      const x = -1.05 + i * 0.2 + (i > 2 ? 0.7 : 0);
      if (x > 1.1) break;
      b.round.ring([x, 1.02, 0.24], 0.075, 0.042, '#d89a62', [Math.PI / 2, 0, 0], 16);
      b.round.ring([x, 1.035, 0.24], 0.075, 0.038, ['#ff9ec0', '#a8c8ff', '#fff0b8'][i % 3]!, [Math.PI / 2, 0, 0], 16);
      b.round.ring([x, 1.03, 0.24], 0.145, 0.01, GOLD.light, [Math.PI / 2 - 0.25, 0, 0], 20);
    }
  }
}

// ═══════════════════ 花園裡的東西 ═══════════════════
export const TREE = { x: -15.6, z: 13.4 };
export function wishTree(b: Bag): { x: number; y: number; z: number; r: number }[] {
  const { x, z } = TREE;
  const y = GROUND - 0.1;
  const r = seeded(717);
  const v = (a: number, h: number, c: number) => new Vector3(x + a, y + h, z + c);
  const bark = WOOD.hi;
  limb(b.wood, v(0, 0, 0), v(-0.25, 1.3, 0.05), 0.42, 0.3, bark);
  limb(b.wood, v(-0.25, 1.25, 0.05), v(0.12, 2.5, -0.05), 0.31, 0.24, bark);
  for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + 0.4; limb(b.wood, v(0, 0.35, 0), v(Math.cos(a) * 0.95, -0.05, Math.sin(a) * 0.95), 0.17, 0.05, bark); }
  const tufts: { x: number; y: number; z: number; r: number }[] = [];
  for (let i = 0; i < 7; i += 1) {
    const a = i * 0.9 + r() * 0.4;
    const [d, h] = [1.5 + r() * 0.8, 3.1 + (i % 3) * 0.5 + r() * 0.3];
    limb(b.wood, v(0.08, 2.35, -0.03), v(Math.cos(a) * d, h, Math.sin(a) * d), 0.13, 0.05, bark);
    tufts.push({ x: x + Math.cos(a) * d, y: y + h + 0.25, z: z + Math.sin(a) * d, r: 1.25 + r() * 0.35 });
  }
  tufts.push({ x, y: y + 4.6, z, r: 1.7 });
  return tufts;
}
export function signBoard(b: Bag, lamps: Lamp[]): void {
  for (const s of [-1, 1]) b.wood.box(s * 0.85, 0.75, 0, 0.12, 1.5, 0.12, { color: WOOD.light, ao: 0.7 });
  b.wood.box(0, 1.2, 0, 1.98, 1.14, 0.1, { color: WOOD.base });
  b.label('board', 0, 1.2, 0.06, 1.8);
  b.wood.box(0, 1.84, 0.06, 2.3, 0.1, 0.42, { color: WOOD.hi });
  b.glow.box(0, 1.76, 0.2, 1.1, 0.04, 0.06, { color: '#ffffff' });
  b.light(lamps, 0, 1.6, 0.6, 0.6);
}
export function stopSign(b: Bag): void {
  for (const s of [-1, 1]) b.round.add(new CylinderGeometry(0.05, 0.05, 1.9, 8), NAVY.light, [s * 1.0, 0.95, 0]);
  b.plain.box(0, 1.42, 0, 2.36, 0.88, 0.08, { color: NAVY.deep });
  b.label('stop', 0, 1.42, 0.05, 2.28);
  b.in(0, 0, 0, Math.PI, () => b.label('stop', 0, 1.42, 0.05, 2.28));
  for (const s of [-1, 1]) b.round.star([s * 1.0, 2.0, 0], 0.13, GOLD.light, [0, 0, 0], 0.3, 1.5);
}
export function sphereStand(b: Bag): void {
  b.stone.cyl(0, 0, 0, 0.95, 0.9, 0.24, 20, STONE.light, 0.7, STONE.hi);
  b.stone.cyl(0, 0.24, 0, 0.6, 0.55, 0.3, 20, STONE.light, 0.8, STONE.hi);
  b.round.add(new CylinderGeometry(0.07, 0.14, 0.4, 12), GOLD.base, [0, 0.72, 0]);
}
// 圓滾滾的小星獸，尾巴是一顆星
export function pet(s: Solids): void {
  const [a, c] = ['#a79ee6', '#dcd4ff'];
  s.ball([0, 0.2, 0], [0.42, 0.24, 0.32], a, 20);
  s.ball([0.02, 0.23, 0.02], [0.39, 0.23, 0.3], c, 20);
  s.ball([-0.3, 0.24, 0.12], [0.22, 0.19, 0.2], '#efeaff', 18);
  for (const x of [-0.42, -0.2]) s.add(new CylinderGeometry(0.005, 0.07, 0.16, 8), a, [x, 0.44, 0.1], [0, 0, x < -0.3 ? 0.25 : -0.2]);
  for (const x of [-0.38, -0.22]) s.add(new TorusGeometry(0.035, 0.009, 5, 10, Math.PI), '#5a508e', [x, 0.25, 0.31], [0, 0, Math.PI]);
  s.ball([-0.3, 0.2, 0.32], [0.022, 0.016, 0.02], '#ff9ab8', 8);
  s.add(new TorusGeometry(0.2, 0.035, 6, 16, Math.PI * 0.9), c, [0.5, 0.22, 0], [0, 0, 0.2]);
  s.star([0.68, 0.5, 0], 0.13, '#ffe48a', [0, 0.4, 0.2], 0.35, 1.7);
}

// ── 觀星台：圓牆、打開一條縫的圓頂、伸出來的望遠鏡 ──
export function observatory(b: Bag, lamps: Lamp[]): void {
  const { x, z, r } = DOME;
  b.at(x, GROUND, z);
  b.stone.cyl(0, 0, 0, r + 0.25, r + 0.2, 0.34, 36, STONE.light, 0.7, STONE.hi);
  b.board.cyl(0, 0.34, 0, r, r, 2.3, 36, '#efe2e8', 0.8);
  b.round.ring([0, 2.66, 0], r + 0.05, 0.13, GOLD.light, [Math.PI / 2, 0, 0], 48);
  b.round.add(new SphereGeometry(r - 0.02, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#9a94dc', [0, 2.7, 0], [0, 0, 0], [1, 0.92, 1]);
  for (let i = 0; i < 10; i += 1) b.round.add(new TorusGeometry(r, 0.035, 4, 20, Math.PI / 2), '#5d5aa8', [0, 2.7, 0], [0, (i / 10) * Math.PI * 2, 0], [1, 0.92, 1]);
  for (const k of [0.35, 0.68]) b.round.ring([0, 2.7 + Math.sin(k * 1.57) * r * 0.92, 0], Math.cos(k * 1.57) * r + 0.02, 0.03, '#5d5aa8', [Math.PI / 2, 0, 0], 40);
  // 縫朝北（月台那邊）
  for (let i = 0; i < 12; i += 1) {
    const [a0, a1] = [0.16 + (i / 12) * 1.5, 0.16 + ((i + 1) / 12) * 1.5];
    const at = (a: number, w: number, k: number): V3 => [w, 2.7 + Math.sin(a) * (r + k) * 0.92, -Math.cos(a) * (r + k)];
    b.plain.quad([at(a0, 0.62, 0.03), at(a0, -0.62, 0.03), at(a1, -0.62, 0.03), at(a1, 0.62, 0.03)], SQ, ['#1b2058'], [1]);
    for (const s of [-1, 1]) { const m = (a0 + a1) / 2; b.round.add(new CylinderGeometry(0.06, 0.06, r * 0.135, 6), GOLD.light, at(m, s * 0.68, 0.05), [-(Math.PI / 2 - m) + Math.PI / 2, 0, 0]); }
    if (i % 3 === 1) b.round.star(at(a0, i % 2 ? 0.25 : -0.3, 0.08), 0.07, '#ffeeb8', [a0 - Math.PI, 0, 0], 0.2, 2);
  }
  const tube = (from: number, to: number, q: number, c: string) => { const m = (from + to) / 2; b.round.add(new CylinderGeometry(q, q, to - from, 20), c, [0, 2.9 + Math.sin(0.72) * m, -Math.cos(0.72) * m], [-(Math.PI / 2 - 0.72), 0, 0]); };
  tube(2, 5.6, 0.42, NAVY.light);
  tube(5.4, 7.3, 0.5, NAVY.base);
  for (const k of [4.6, 5.5, 7.2]) tube(k, k + 0.18, 0.56, GOLD.light);
  tube(7.36, 7.4, 0.44, '#a8d8ff');
  // 門朝北，圓窗一圈
  b.in(0, 0.34, -r, Math.PI, () => {
    b.wood.box(0, 1, 0.02, 1.7, 2.0, 0.2, { color: GOLD.base });
    b.pane(0, 1, 0.14, 1.4, 1.9);
    b.wood.box(-0.52, 1, 0.17, 0.36, 1.9, 0.05, { color: WOOD.hi });
    b.stone.box(0, -0.2, 0.7, 2.2, 0.26, 1.0, { color: STONE.hi });
    b.light(lamps, 0, 1.6, 0.9, 1.1);
  });
  for (const a of [-1.45, -0.98, -0.52, 0.52, 0.98, 1.45]) {
    const [sx, sz] = [Math.sin(a), -Math.cos(a)];
    b.in(sx * r, 1.6, sz * r, Math.atan2(sx, sz), () => { b.round.add(new CylinderGeometry(0.44, 0.44, 0.1, 24), GOLD.light, [0, 0, 0], [Math.PI / 2, 0, 0]); b.round.add(new CylinderGeometry(0.35, 0.35, 0.12, 24), '#ffdf98', [0, 0, 0.01], [Math.PI / 2, 0, 0], 1, 2.2); b.plain.box(0, 0, 0.08, 0.04, 0.7, 0.02, { color: GOLD.base }); b.plain.box(0, 0, 0.08, 0.7, 0.04, 0.02, { color: GOLD.base }); });
  }
}

// ── 水池：映著銀河和月亮，一圈一圈的漣漪；邊邊一圈石頭 ──
export function pond(b: Bag): void {
  const r = seeded(303);
  b.at(0, 0, 0);
  for (let i = 0; i < 44; i += 1) {
    const a = (i / 44) * Math.PI * 2;
    b.round.ball([POND.x + Math.cos(a) * (POND.rx + 0.15), GROUND + 0.04, POND.z + Math.sin(a) * (POND.rz + 0.15)], [0.4 + r() * 0.1, 0.16 + r() * 0.08, 0.34 + r() * 0.08], r() < 0.5 ? STONE.light : '#cfc7f0', 10);
  }
}
export function pondMesh(kit: Kit, sky: Galaxy): { geometry: BufferGeometry; material: ShaderMaterial } {
  const { keep, time } = kit;
  const [pos, uv, idx]: [number[], number[], number[]] = [[POND.x, GROUND + 0.05, POND.z], [0, 0], []];
  const N = 48;
  for (let i = 0; i <= N; i += 1) { const a = (i / N) * Math.PI * 2; pos.push(POND.x + Math.cos(a) * POND.rx, GROUND + 0.05, POND.z + Math.sin(a) * POND.rz); uv.push(Math.cos(a), Math.sin(a)); if (i) idx.push(0, i + 1, i); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const material = keep(new ShaderMaterial({
    fog: false, uniforms: { uTime: time, ...sky.uniforms },
    vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vW; varying vec2 vUv; ${sky.glsl}
      float ring(vec2 c, float ph){ float u = fract(uTime * 0.13 + ph); float d = length((vUv - c) * vec2(${POND.rx.toFixed(1)}, ${POND.rz.toFixed(1)})); return exp(-pow((d - u * 2.4) * 5.0, 2.0)) * (1.0 - u); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 v = normalize(vW - cameraPosition);
        float rings = ring(vec2(0.45, 0.2), 0.0) + ring(vec2(-0.3, -0.4), 0.37) + ring(vec2(-0.5, 0.35), 0.7);
        vec2 q = floor(vW.xz * 9.0) / 9.0;
        vec3 n = normalize(vec3(0.012 * sin(q.x * 2.7 + uTime) + 0.05 * rings, 1.0, 0.014 * sin(q.y * 3.3 + uTime * 1.2 + q.x) + 0.04 * rings));
        vec3 r = reflect(v, n); r.y = abs(r.y);
        vec3 c = galaxyAt(r) * 1.05 + vec3(0.02, 0.03, 0.1);
        vec2 cell = floor(vW.xz * 13.0); float s = h2(cell);
        c += step(0.975, s) * max(0.0, 0.35 + 0.65 * sin(uTime * (1.0 + s * 3.0) + s * 40.0)) * vec3(0.9, 0.9, 0.75);
        // 月亮的倒影：一條一條晃
        vec2 m = (vUv - vec2(-0.12, -0.05)) * vec2(5.0, 3.5); float row = floor(m.y * 7.0); m.x += sin(uTime * 1.3 + row * 0.8) * 0.13;
        float disc = step(length(m), 0.85) * (1.0 - step(length(m - vec2(0.42, -0.28)), 0.74)) * step(0.28, fract(m.y * 7.0));
        c = mix(c, vec3(1.35, 1.15, 0.72), disc * 0.85);
        c += rings * vec3(0.12, 0.14, 0.24);
        float e = length(vUv); c *= 1.0 - 0.5 * smoothstep(0.86, 1.0, e);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  return { geometry: g, material };
}

// ═══════════════════ 星空列車 ═══════════════════
function wheel(b: Bag, x: number, z: number, r: number): void {
  const y = RAIL_Y + 0.25 + r;
  b.round.add(new CylinderGeometry(r, r, 0.16, 28), NAVY.deep, [x, y, z], [Math.PI / 2, 0, 0]);
  b.round.ring([x, y, z + 0.09], r * 0.86, r * 0.09, GOLD.base, [0, 0, 0], 28);
  for (let i = 0; i < 4; i += 1) b.round.add(new CylinderGeometry(0.035, 0.035, r * 1.66, 6), GOLD.base, [x, y, z + 0.1], [0, 0, (i / 4) * Math.PI]);
  b.round.ball([x, y, z + 0.1], r * 0.2, GOLD.hi, 10);
}
export function loco(b: Bag, lamps: Lamp[]): V3 {
  b.at(0, 0, 0);
  const z = RAIL_Z;
  const F = LOCO.front;
  const by = 1.12;
  const R = 0.95;
  // 底盤、玫瑰色的走板
  b.plain.box(-0.9, 0.0, z, 10.4, 0.34, 1.9, { color: NAVY.deep });
  b.plain.box(-0.8, 0.22, z, 10.5, 0.12, 2.7, { color: ROSE.base, top: ROSE.light });
  for (const s of [-1, 1]) b.plain.box(-0.8, 0.3, z + s * 1.34, 10.5, 0.05, 0.04, { color: GOLD.light });
  // 鍋爐：一節一節，金色的箍
  b.round.barrel(F + 0.55, 0.4, by, z, R, R, NAVY.light, 32);
  for (const x of [F + 1.6, F + 3, F + 4.4, F + 5.8]) b.round.add(new CylinderGeometry(R + 0.035, R + 0.035, 0.14, 32), GOLD.light, [x, by, z], [0, 0, Math.PI / 2]);
  b.round.barrel(F + 0.42, F + 0.6, by, z, R + 0.05, R + 0.05, GOLD.base, 32);
  b.round.barrel(F + 0.32, F + 0.44, by, z, R - 0.12, R - 0.04, NAVY.base, 32);
  b.round.star([F + 0.26, by, z], 0.56, GOLD.light, [0, -Math.PI / 2, 0], 0.18, 1.5);
  // 煙囪、兩顆圓頂、汽笛
  b.round.add(new CylinderGeometry(0.52, 0.3, 1.35, 20), NAVY.base, [F + 1.5, by + R + 0.55, z]);
  b.round.add(new CylinderGeometry(0.6, 0.56, 0.16, 20), GOLD.light, [F + 1.5, by + R + 1.24, z]);
  for (const [x, q] of [[F + 3.7, 0.46], [F + 5.1, 0.38]] as const) { b.round.add(new CylinderGeometry(q, q * 1.1, 0.4, 20), GOLD.base, [x, by + R + 0.1, z]); b.round.ball([x, by + R + 0.3, z], [q, q * 0.85, q], GOLD.light, 20); }
  b.round.add(new CylinderGeometry(0.06, 0.06, 0.4, 8), GOLD.hi, [F + 6, by + R + 0.18, z]);
  // 車頭燈：一顆星
  b.plain.box(F + 0.7, by + R + 0.2, z, 0.5, 0.5, 0.56, { color: NAVY.dark });
  b.round.add(new CylinderGeometry(0.34, 0.34, 0.2, 20), GOLD.light, [F + 0.42, by + R + 0.24, z], [0, 0, Math.PI / 2]);
  b.glow.at(F + 0.32, by + R + 0.24, z, 0, 0, Math.PI / 2);
  b.glow.cyl(0, 0, 0, 0.26, 0.26, 0.02, 18, '#ffffff', 1, '#ffffff');
  b.glow.m.copy(b.m);
  b.light(lamps, F - 0.7, by + R + 0.1, z, 1.3);
  // 排障器
  for (let i = -4; i <= 4; i += 1) b.round.add(new CylinderGeometry(0.035, 0.035, 1.25, 6), i % 2 ? GOLD.light : GOLD.base, [F - 0.28 + Math.abs(i) * 0.075, -0.2, z + i * 0.27], [0, 0, -0.72]);
  b.plain.box(F - 0.55, -0.62, z, 0.1, 0.1, 2.3, { color: GOLD.base });
  b.plain.box(F + 0.2, 0.05, z, 0.14, 0.3, 2.5, { color: ROSE.dark });
  // 駕駛室
  const [cx, cw, ch] = [2.3, 3.7, 2.7];
  b.wood.box(cx, 0.28 + ch / 2, z, cw, ch, 3.0, { color: NAVY.light, ao: 0.85 });
  b.plain.box(cx, 0.95, z, cw + 0.04, 0.07, 3.04, { color: GOLD.light });
  b.plain.box(cx, 0.28 + ch + 0.06, z, cw + 0.7, 0.16, 3.7, { color: GOLD.base });
  b.round.add(new CylinderGeometry(2.6, 2.6, cw + 0.6, 24, 1, false, -Math.PI / 2 - 0.72, 1.44), NAVY.base, [cx, 0.28 + ch - 1.82, z], [0, 0, -Math.PI / 2]);
  for (const s of [1, -1] as const) b.in(cx, 0, z + s * 1.5, s > 0 ? 0 : Math.PI, () => {
    b.window(-0.75, 1.95, 0.02, 1.1, 1.1);
    b.window(0.75, 1.95, 0.02, 1.1, 1.1);
    b.label('loco', 0, 0.62, 0.05, 1.9);
  });
  b.in(cx - cw / 2, 0, z, -Math.PI / 2, () => { for (const s of [-1.12, 1.12]) b.window(s, 2.3, 0.02, 0.5, 0.7, GOLD.light, false); });
  b.light(lamps, cx, 2, z + 2.3, 0.8);
  // 輪子、連桿
  for (const s of [1, -1]) {
    for (const x of [F + 0.9, F + 2.0]) wheel(b, x, z + s * 0.98, 0.42);
    for (const x of [F + 3.7, F + 5.5, F + 7.3, F + 9.2]) wheel(b, x, z + s * 0.98, 0.72);
    b.plain.box(F + 5.5, RAIL_Y + 0.85, z + s * 1.16, 3.8, 0.12, 0.07, { color: GOLD.light });
    b.plain.box(F + 2.6, RAIL_Y + 1.0, z + s * 1.16, 2.3, 0.08, 0.06, { color: GOLD.hi });
    b.round.barrel(F + 0.8, F + 2.1, 0.02, z + s * 1.12, 0.3, 0.3, NAVY.base, 16);
    for (const x of [F + 0.78, F + 2.12]) b.round.barrel(x - 0.05, x + 0.05, 0.02, z + s * 1.12, 0.33, 0.33, GOLD.light, 16);
  }
  b.plain.box(4.8, -0.15, z, 1, 0.24, 0.4, { color: NAVY.deep });
  return [F + 1.5, by + R + 1.35, z];
}

// 圓拱的車頂：下緣在 y0、中間高 rise
function arcRoof(b: Bag, x0: number, x1: number, y0: number, rise: number, inside: string | null): void {
  const half = (CAR.z1 - CAR.z0) / 2 + 0.22;
  const zc = (CAR.z0 + CAR.z1) / 2;
  const n = 12;
  const p = (i: number): [number, number] => { const a = (i / n) * Math.PI; return [zc - Math.cos(a) * half, y0 + Math.sin(a) ** 0.8 * rise]; };
  for (let i = 0; i < n; i += 1) {
    const [[za, ya], [zb, yb]] = [p(i), p(i + 1)];
    b.roof.quad([[x0, yb, zb], [x1, yb, zb], [x1, ya, za], [x0, ya, za]], [[x0 * 0.4, i * 0.2 + 0.2], [x1 * 0.4, i * 0.2 + 0.2], [x1 * 0.4, i * 0.2], [x0 * 0.4, i * 0.2]], ['#5f72c4'], [1]);
    if (inside) b.plain.quad([[x0, ya - 0.1, za], [x1, ya - 0.1, za], [x1, yb - 0.1, zb], [x0, yb - 0.1, zb]], SQ, [inside], [1]);
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
      const q: [V3, V3, V3, V3] = [[x, y0 - 0.02, za], [x, y0 - 0.02, zb], [x, yb, zb], [x, ya, za]];
      b.plain.quad(s < 0 ? q : [q[1], q[0], q[3], q[2]], SQ, [NAVY.light], [1]);
      b.plain.quad(s < 0 ? [q[1], q[0], q[3], q[2]] : q, SQ, [NAVY.base], [1]);
    }
  }
  for (const s of [-1, 1]) b.plain.box((x0 + x1) / 2, y0 - 0.02, zc + s * half, x1 - x0 + 0.1, 0.12, 0.1, { color: GOLD.light });
  for (const x of [x0, x1]) b.plain.box(x, y0 - 0.04, zc, 0.1, 0.1, half * 2, { color: GOLD.light });
}
function clerestory(b: Bag, x0: number, x1: number, y: number): void {
  const zc = (CAR.z0 + CAR.z1) / 2;
  b.plain.box((x0 + x1) / 2, y + 0.22, zc, x1 - x0, 0.44, 1.5, { color: NAVY.base, top: NAVY.light });
  b.plain.box((x0 + x1) / 2, y + 0.46, zc, x1 - x0 + 0.24, 0.07, 1.72, { color: GOLD.base, top: NAVY.light });
  for (const s of [1, -1] as const) b.in((x0 + x1) / 2, y + 0.22, zc + s * 0.75, s > 0 ? 0 : Math.PI, () => { const n = Math.floor((x1 - x0) / 0.95); for (let i = 0; i < n; i += 1) b.pane((i - (n - 1) / 2) * 0.95, 0, 0.02, 0.62, 0.22); });
}
export const WINDOWS = [9.85, 13.95, 18.05, 22.15];
export const WIN = { w: 3.84, y0: 0.86, y1: 2.82 };
export const TABLES = [WINDOWS[1]!, WINDOWS[2]!];
export const SEAT_Z = -4.5;
const curtain = (b: Bag, x: number, dir: 1 | -1, y0: number, y1: number, z: number, wide = 0.42) => {
  // 上面寬、中間用金色的帶子綁起來、下面再散開
  const w = (v: number) => wide * (v > 0.42 ? 0.36 + 0.64 * smooth(0.42, 1, v) : 0.36 + 0.22 * smooth(0.42, 0, v));
  const [folds, rows] = [5, 9];
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < folds; i += 1) {
    const [v0, v1] = [j / rows, (j + 1) / rows];
    const at = (k: number, v: number): V3 => [x + dir * w(v) * k, y0 + (y1 - y0) * v, z + (Math.round(k * folds) % 2 ? 0.07 : 0)];
    const q: [V3, V3, V3, V3] = [at(i / folds, v0), at((i + 1) / folds, v0), at((i + 1) / folds, v1), at(i / folds, v1)];
    b.plain.quad(dir > 0 ? q : [q[1], q[0], q[3], q[2]], SQ, [i % 2 ? ROSE.base : ROSE.light], [0.82 + v0 * 0.18, 0.82 + v0 * 0.18, 0.82 + v1 * 0.18, 0.82 + v1 * 0.18]);
  }
  b.plain.box(x + dir * wide * 0.18, y0 + (y1 - y0) * 0.42, z + 0.05, wide * 0.42, 0.07, 0.1, { color: GOLD.light });
};
// 看星星的車廂。靠月台那一面切開，只留矮牆和柱子；靠銀河那一面和前後的牆只畫朝裡面的那一面，鏡頭從背後看得穿
export function starCar(b: Bag, top: Bag, carpet: Geo, lamps: Lamp[]): void {
  const { x0, in0, in1, x1, z0, z1 } = CAR;
  const zc = (z0 + z1) / 2;
  const mid = (in0 + in1) / 2;
  const len = in1 - in0;
  b.at(0, 0, 0);
  top.at(0, 0, 0);
  // 底盤、地板、地毯
  b.plain.box((x0 + x1) / 2, -0.2, zc, x1 - x0, 0.3, z1 - z0, { color: NAVY.deep });
  b.plain.box((x0 + x1) / 2, -0.12, z1 + 0.02, x1 - x0, 0.12, 0.06, { color: GOLD.light });
  b.wood.box((x0 + x1) / 2, -0.03, zc, x1 - x0, 0.06, z1 - z0, { color: '#a8706a', along: true });
  carpet.quad([[in0 + 0.1, 0.012, -1.85], [in1 - 0.1, 0.012, -1.85], [in1 - 0.1, 0.012, -3.75], [in0 + 0.1, 0.012, -3.75]], [[0, 0], [0, len / 1.9], [1, len / 1.9], [1, 0]], ['#ffffff'], [1]);
  for (const [a, c] of [[x0, in0], [in1, x1]] as const) b.plain.box((a + c) / 2, 0.01, (PLAT.z0 + z1) / 2, 1.9, 0.05, 0.5, { color: GOLD.base, top: GOLD.light });
  for (const s of [1, -1]) for (const x of [x0 + 1.4, x0 + 3.2, x1 - 3.2, x1 - 1.4]) wheel(b, x, RAIL_Z + s * 0.98, 0.33);
  // 靠銀河的牆：下半木板、上半藕紫、四扇大窗
  const inner = (g: Geo, a: number, c: number, y0: number, y1: number, color: string, k = 0.5, shade: number[] = [1]) => g.quad([[a, y0, z0], [c, y0, z0], [c, y1, z0], [a, y1, z0]], [[a * k, y0 * k], [c * k, y0 * k], [c * k, y1 * k], [a * k, y1 * k]], [color], shade);
  inner(b.wood, in0, in1, 0, WIN.y0 - 0.04, WOOD.base, 1, [0.6, 0.6, 1, 1]);
  inner(b.board, in0, in1, WIN.y1, CAR.top + 0.1, '#b48cc0');
  for (let x = in0 + 0.4; x < in1; x += 0.8) { b.wood.box(x, 0.42, z0 + 0.03, 0.66, 0.56, 0.05, { color: WOOD.light }); }
  b.plain.box(mid, WIN.y0 - 0.03, z0 + 0.09, len, 0.07, 0.2, { color: GOLD.light });
  const edges = [in0, ...WINDOWS.flatMap((x) => [x - WIN.w / 2, x + WIN.w / 2]), in1];
  for (let i = 0; i < edges.length; i += 2) inner(b.board, edges[i]!, edges[i + 1]!, WIN.y0, WIN.y1, '#a87eb6');
  for (const x of WINDOWS) {
    for (const s of [-1, 1]) b.plain.box(x + (s * WIN.w) / 2, (WIN.y0 + WIN.y1) / 2, z0 + 0.03, 0.09, WIN.y1 - WIN.y0, 0.1, { color: GOLD.light });
    b.plain.box(x, WIN.y1, z0 + 0.05, WIN.w + 0.3, 0.09, 0.14, { color: GOLD.light });
    curtain(b, x - WIN.w / 2 - 0.12, 1, WIN.y0 + 0.02, WIN.y1 + 0.02, z0 + 0.1);
    curtain(b, x + WIN.w / 2 + 0.12, -1, WIN.y0 + 0.02, WIN.y1 + 0.02, z0 + 0.1);
  }
  // 前後的牆：中間是門
  const [d0, d1, dh] = [-3.4, -1.64, 2.3];
  for (const [x, s] of [[in0, 1], [in1, -1]] as const) {
    const face = (g: Geo, a: number, c: number, y0: number, y1: number, color: string, k = 0.5) => {
      const q: [V3, V3, V3, V3] = s > 0 ? [[x, y0, c], [x, y0, a], [x, y1, a], [x, y1, c]] : [[x, y0, a], [x, y0, c], [x, y1, c], [x, y1, a]];
      g.quad(q, [[0, y0 * k], [(c - a) * k, y0 * k], [(c - a) * k, y1 * k], [0, y1 * k]], [color], [1]);
    };
    for (const [a, c] of [[z0, d0], [d1, z1]] as const) { face(b.wood, a, c, 0, 0.86, WOOD.base, 1); face(b.board, a, c, 0.86, dh, '#b48cc0'); }
    face(b.board, z0, z1, dh, CAR.top + 0.1, '#b48cc0');
    for (const z of [d0, d1]) b.plain.box(x, dh / 2, z, 0.12, dh, 0.09, { color: GOLD.light });
    b.plain.box(x, dh + 0.03, (d0 + d1) / 2, 0.14, 0.1, d1 - d0 + 0.18, { color: GOLD.light });
    b.round.star([x + s * 0.08, dh + 0.42, (d0 + d1) / 2], 0.22, GOLD.light, [0, (s * Math.PI) / 2, 0], 0.2, 1.7);
  }
  // 靠月台：矮牆（外面深藍、金色的星星）、柱子
  b.wood.box(mid, 0.4, z1 - 0.06, len, 0.8, 0.08, { color: WOOD.base });
  b.plain.box(mid, 0.4, z1, len, 0.8, 0.05, { color: NAVY.light, ao: 0.9 });
  b.plain.box(mid, 0.84, z1 - 0.03, len + 0.1, 0.08, 0.2, { color: GOLD.light });
  for (let i = 0; i < 13; i += 1) b.round.star([in0 + 0.65 + i * 1.26, 0.42, z1 + 0.035], i % 2 ? 0.1 : 0.17, GOLD.light, [0, 0, i * 0.4], 0.12, 1.35);
  for (const x of [in0, in0 + len / 4, mid, in1 - len / 4, in1]) { b.plain.box(x, CAR.top / 2 + 0.42, z1 - 0.03, 0.12, CAR.top - 0.84, 0.12, { color: NAVY.light }); b.plain.box(x, CAR.top - 0.3, z1 - 0.03, 0.2, 0.08, 0.2, { color: GOLD.light }); }
  // 前後的小露臺：金色的柱子、欄杆
  for (const [x, inn] of [[x0 + 0.08, in0], [x1 - 0.08, in1]] as const) {
    for (const z of [z0 + 0.08, z1 - 0.08]) b.round.add(new CylinderGeometry(0.055, 0.055, CAR.top, 10), GOLD.light, [x, CAR.top / 2, z]);
    const rail = (ax: number, az: number, cx: number, cz: number) => { const l = Math.hypot(cx - ax, cz - az); const flat = Math.abs(cz - az) < 0.01; for (const y of [0.88, 0.2]) b.plain.box((ax + cx) / 2, y, (az + cz) / 2, flat ? l : 0.06, 0.06, flat ? 0.06 : l, { color: GOLD.light }); for (let k = 1; k < l / 0.28; k += 1) b.plain.box(ax + ((cx - ax) * k * 0.28) / l, 0.54, az + ((cz - az) * k * 0.28) / l, 0.03, 0.66, 0.03, { color: GOLD.base }); };
    rail(x, z0 + 0.08, x, z1 - 0.08);
    rail(Math.min(x, inn), z0 + 0.08, Math.max(x, inn), z0 + 0.08);
  }
  // 椅子、桌子
  TABLES.forEach((tx, k) => {
    for (const s of [-1, 1]) {
      const cx = tx + s * 0.98;
      b.wood.box(cx, 0.17, SEAT_Z, 0.62, 0.34, 0.92, { color: WOOD.dark });
      b.plain.box(cx - s * 0.02, 0.41, SEAT_Z, 0.66, 0.14, 0.96, { color: ROSE.base, top: ROSE.light });
      b.plain.box(cx + s * 0.36, 0.78, SEAT_Z, 0.13, 0.76, 0.94, { color: ROSE.base });
      for (const z of [-0.24, 0, 0.24]) b.plain.box(cx + s * 0.285, 0.8, SEAT_Z + z, 0.03, 0.6, 0.18, { color: ROSE.light });
      b.wood.box(cx + s * 0.37, 1.2, SEAT_Z, 0.18, 0.1, 1.0, { color: WOOD.hi, along: true });
      for (const z of [-0.5, 0.5]) b.round.ball([cx + s * 0.37, 1.29, SEAT_Z + z], 0.06, GOLD.light, 8, 1.3);
    }
    b.round.add(new CylinderGeometry(0.05, 0.05, 0.7, 10), GOLD.light, [tx, 0.35, SEAT_Z - 0.12]);
    b.round.add(new CylinderGeometry(0.24, 0.28, 0.05, 16), GOLD.base, [tx, 0.03, SEAT_Z - 0.12]);
    b.plain.box(tx, 0.72, SEAT_Z - 0.16, 0.86, 0.05, 1.12, { color: CREAM.hi });
    b.plain.box(tx, 0.685, SEAT_Z - 0.16, 0.9, 0.03, 1.16, { color: GOLD.light });
    // 小檯燈（靠窗）、書、茶
    b.round.add(new CylinderGeometry(0.09, 0.11, 0.04, 14), GOLD.light, [tx, 0.76, SEAT_Z - 0.52]);
    b.round.add(new CylinderGeometry(0.018, 0.018, 0.24, 8), GOLD.light, [tx, 0.88, SEAT_Z - 0.52]);
    b.glow.cyl(tx, 0.98, SEAT_Z - 0.52, 0.15, 0.085, 0.17, 14, '#ffffff', 1, '#ffffff');
    b.light(lamps, tx, 1.12, SEAT_Z - 0.35, 0.42);
    const book = (x: number, z: number, c: string) => { b.plain.box(x, 0.765, z, 0.26, 0.035, 0.2, { color: c, top: '#fffaf0' }); b.plain.box(x, 0.785, z, 0.006, 0.006, 0.2, { color: '#b8a8c8' }); };
    const cup = (x: number, z: number) => { b.round.add(new CylinderGeometry(0.05, 0.038, 0.08, 14), '#ffffff', [x, 0.79, z]); b.round.add(new CylinderGeometry(0.042, 0.042, 0.01, 14), '#c98a66', [x, 0.828, z]); b.round.add(new CylinderGeometry(0.075, 0.075, 0.012, 14), '#ffffff', [x, 0.752, z]); };
    book(tx - 0.2, SEAT_Z + 0.12, k ? '#5f7fd0' : '#58b0a6');
    cup(tx + 0.24, SEAT_Z + 0.08);
    if (k) cup(tx - 0.26, SEAT_Z - 0.3);
  });
  // 兩頭的窗下：矮書櫃、星球儀、盆花
  const r = seeded(12);
  for (const [x, w] of [[WINDOWS[0]! - 0.5, 2.6], [WINDOWS[3]! + 0.5, 2.6]] as const) {
    b.wood.box(x, 0.38, z0 + 0.28, w, 0.76, 0.42, { color: WOOD.dark });
    b.wood.box(x, 0.78, z0 + 0.3, w + 0.1, 0.05, 0.5, { color: WOOD.hi, along: true });
    for (const y of [0.1, 0.44]) for (let q = -w / 2 + 0.1; q < w / 2 - 0.12;) { const t = 0.05 + r() * 0.06; const h = 0.2 + r() * 0.08; b.plain.box(x + q + t / 2, y + h / 2, z0 + 0.45, t * 0.92, h, 0.12, { color: pick(['#5f7fd0', '#e8879e', '#f4d27c', '#58b0a6', '#cfc2da', '#8f5f58', '#a88ad0'], r()) }); q += t; }
  }
  b.round.add(new CylinderGeometry(0.1, 0.13, 0.06, 14), GOLD.base, [22.9, 0.84, z0 + 0.32]);
  b.round.ball([22.9, 1.1, z0 + 0.32], 0.2, NAVY.light, 20, 1.2);
  b.round.ring([22.9, 1.1, z0 + 0.32], 0.24, 0.015, GOLD.light, [0.5, 0.5, 0]);
  for (let i = 0; i < 5; i += 1) b.round.ball([22.9 + Math.sin(i * 2.4) * 0.17, 1.12 + Math.cos(i * 1.7) * 0.1, z0 + 0.32 + Math.abs(Math.cos(i * 2.4)) * 0.17], 0.02, '#fff0b8', 6, 2);
  for (const x of [8.5, 23.7]) { b.round.add(new CylinderGeometry(0.13, 0.09, 0.2, 12), STONE.light, [x, 0.9, z0 + 0.32]); for (let i = 0; i < 9; i += 1) b.round.ball([x + Math.sin(i * 2.4) * 0.14, 1.06 + (i % 3) * 0.07, z0 + 0.32 + Math.cos(i * 2.4) * 0.11], 0.075, i % 3 ? LEAF.light : FLOWERS[i % 5]!, 7, 1.1); }
  // 車頂（從高空看的時候藏起來）
  arcRoof(top, x0 - 0.15, x1 + 0.15, CAR.top, 0.68, NAVY.base);
  clerestory(top, x0 + 1.6, x1 - 1.6, CAR.top + 0.64);
  for (let i = 0; i < 30; i += 1) { const a = 0.35 + r() * 2.4; top.round.star([in0 + 0.4 + r() * (len - 0.8), CAR.top + Math.sin(a) ** 0.8 * 0.68 - 0.12, zc - Math.cos(a) * 2.12], 0.04 + r() * 0.05, GOLD.light, [Math.PI / 2, 0, r() * 3], 0.2, 1.8); }
  for (const x of [8.2, 12, 16, 20, 23.8]) top.plain.box(x, CAR.top + 0.36, zc, 0.07, 0.05, 3.2, { color: GOLD.base });
}
// 吊燈（會晃）：掛點在原點
export function hangLamp(s: Solids, g: Geo): void {
  s.add(new CylinderGeometry(0.012, 0.012, 0.5, 6), GOLD.light, [0, -0.25, 0]);
  s.add(new CylinderGeometry(0.05, 0.24, 0.16, 18), GOLD.light, [0, -0.56, 0], [0, 0, 0], 1, 1.2);
  s.ring([0, -0.64, 0], 0.24, 0.02, GOLD.hi, [Math.PI / 2, 0, 0], 24);
  g.at(0, -0.8, 0);
  g.cyl(0, 0, 0, 0.07, 0.13, 0.08, 12, '#ffffff', 1);
  g.cyl(0, 0.08, 0, 0.13, 0.1, 0.09, 12, '#ffffff', 1);
}
// 往台北的車廂：關著的，窗戶都亮著
export function carTaipei(b: Bag, lamps: Lamp[]): void {
  const { x0, x1 } = CAR2;
  const [xc, w, zc] = [(x0 + x1) / 2, x1 - x0, (CAR.z0 + CAR.z1) / 2];
  b.at(0, 0, 0);
  b.plain.box(xc, -0.2, zc, w, 0.3, 3.8, { color: NAVY.deep });
  b.board.box(xc, 1.5, zc, w, 3.1, 3.8, { color: NAVY.light, ao: 0.85 });
  for (const y of [0.98, 0.1]) b.plain.box(xc, y, zc, w + 0.05, 0.08, 3.86, { color: GOLD.light });
  b.in(xc, 0, zc + 1.9, 0, () => {
    for (const q of [-4, -2.35, 2.35, 4]) { b.window(q, 1.9, 0.02, 1.3, 1.36, GOLD.light, false); curtain(b, q - 0.66, 1, 1.24, 2.56, 0.05, 0.36); curtain(b, q + 0.66, -1, 1.24, 2.56, 0.05, 0.36); }
    // 開著的門
    b.plain.box(0, 1.3, 0.02, 1.7, 2.66, 0.08, { color: GOLD.base });
    b.pane(0, 1.28, 0.07, 1.4, 2.4);
    for (const s of [-1, 1]) {
      b.wood.box(s * 0.48, 1.24, 0.12, 0.44, 2.36, 0.05, { color: NAVY.base });
      b.plain.box(s * 0.48, 1.62, 0.15, 0.32, 1.02, 0.02, { color: GOLD.light });
      b.pane(s * 0.48, 1.62, 0.17, 0.25, 0.94);
      b.round.star([s * 0.48, 0.66, 0.16], 0.15, GOLD.light, [0, 0, 0], 0.14, 1.4);
      b.plain.box(s * 0.3, 1.06, 0.17, 0.03, 0.26, 0.04, { color: GOLD.hi });
    }
    b.label('taipei', 0, 2.86, 0.12, 1.7);
    b.plain.box(0, 0.02, 0.24, 1.9, 0.06, 0.5, { color: GOLD.light });
    b.light(lamps, 0, 1.9, 1.0, 1);
  });
  b.in(x1, 0, zc, Math.PI / 2, () => { b.window(-1.1, 1.9, 0.02, 0.9, 1.2, GOLD.light, false); b.window(1.1, 1.9, 0.02, 0.9, 1.2, GOLD.light, false); b.plain.box(0, 1.2, 0.03, 0.9, 2.3, 0.05, { color: NAVY.base }); });
  arcRoof(b, x0 - 0.12, x1 + 0.12, CAR.top, 0.68, null);
  clerestory(b, x0 + 1.4, x1 - 1.4, CAR.top + 0.64);
  for (const s of [1, -1]) for (const x of [x0 + 1.2, x0 + 2.6, x1 - 2.6, x1 - 1.2]) wheel(b, x, RAIL_Z + s * 0.98, 0.33);
  // 車尾的小露台和尾燈
  b.plain.box(x1 + 0.7, -0.06, zc, 1.4, 0.14, 3.4, { color: GOLD.base });
  for (const z of [-1.6, -0.8, 0, 0.8, 1.6]) b.round.add(new CylinderGeometry(0.035, 0.035, 0.95, 8), GOLD.light, [x1 + 1.36, 0.45, zc + z]);
  b.plain.box(x1 + 1.36, 0.93, zc, 0.07, 0.07, 3.3, { color: GOLD.light });
  for (const z of [-1.6, 1.6]) { b.plain.box(x1 + 0.7, 0.93, zc + z, 1.4, 0.07, 0.07, { color: GOLD.light }); b.round.ball([x1 + 1.36, 1.12, zc + z], [0.11, 0.15, 0.11], '#ff9ab0', 12, 3); }
}

// ── 搭著繞島一圈的星星小車：月亮形的敞車，車頭一顆星。往 +z 開、椅面在 CART_SEAT ──
export const CART_SEAT: V3 = [0, 0.86, -0.3];
export function cart(b: Bag): void {
  b.at(0, 0, 0);
  for (const z of [-0.75, 0.75]) for (const s of [-1, 1]) { b.round.add(new CylinderGeometry(0.22, 0.22, 0.1, 18), GOLD.base, [s * 0.5, 0.22, z], [0, 0, Math.PI / 2]); b.round.ball([s * 0.56, 0.22, z], 0.07, GOLD.hi, 8); }
  b.plain.box(0, 0.36, 0, 1.3, 0.12, 2.3, { color: NAVY.deep });
  // 船一樣的側板：前後翹起來
  const n = 14;
  const at = (i: number, up: number, s: number): V3 => { const u = (i / n) * 2 - 1; return [s * (0.72 - 0.42 * Math.abs(u) ** 3), 0.4 + up * (0.42 + 0.5 * u * u * (u > 0 ? 1.1 : 1.3)), u * 1.5]; };
  for (let i = 0; i < n; i += 1) for (const s of [-1, 1]) {
    const q: [V3, V3, V3, V3] = [at(i, 0, s), at(i + 1, 0, s), at(i + 1, 1, s), at(i, 1, s)];
    const back: [V3, V3, V3, V3] = [q[1], q[0], q[3], q[2]];
    b.plain.quad(s > 0 ? back : q, SQ, [NAVY.light], [0.75, 0.75, 1, 1]);
    b.plain.quad(s > 0 ? q : back, SQ, ['#c98f86'], [0.8]);
    const m = at(i + 0.5, 1, s);
    b.round.ball(m, [0.05, 0.05, 0.16], GOLD.light, 8, 1.3);
  }
  for (const u of [0, n]) { const [p, q] = [at(u, 0, -1), at(u, 1, 1)]; b.plain.box(0, (p[1] + q[1]) / 2, p[2], Math.abs(p[0]) * 2, q[1] - p[1], 0.06, { color: NAVY.light }); }
  b.wood.box(0, 0.62, -0.34, 1.1, 0.34, 0.5, { color: WOOD.base });
  b.plain.box(0, 0.81, -0.32, 1.12, 0.07, 0.54, { color: ROSE.base, top: ROSE.light });
  b.round.star([0, 1.42, 1.56], 0.24, GOLD.light, [0, 0, 0], 0.3, 2.4);
  b.round.star([0, 0.86, -1.55], 0.25, GOLD.light, [0, Math.PI, 0], 0.16, 1.7);
  b.plain.box(0, 1.36, -1.5, 0.66, 0.06, 0.1, { color: GOLD.light });
  b.round.add(new CylinderGeometry(0.03, 0.03, 0.9, 8), GOLD.light, [0.5, 1.15, -1.05]);
  b.round.ball([0.5, 1.68, -1.05], [0.12, 0.15, 0.12], '#ffe6a0', 12, 3.4);
}

// ═══════════════════ 漂著的小島（窗外慢慢流過去的） ═══════════════════
// 漂在空中的岩石：一圈一圈往下收，每一面平平的（一塊一塊的石頭）
function crag(s: Solids, at: V3, R: number, H: number, seed: number, tones: readonly string[]): void {
  const n = 11;
  const rows = [[0, 1.02], [0.1, 1.08], [0.24, 0.9], [0.42, 0.66], [0.62, 0.4], [0.82, 0.2], [1, 0.02]] as const;
  const p = (i: number, j: number): V3 => { const a = (i % n) / n; const k = 0.82 + noise((i % n) * 3.1 + seed * 7, j * 2.3) * 0.36; const t = a * 6.283 + j * 0.16; return [at[0] + Math.cos(t) * R * rows[j]![1] * k + rows[j]![0] ** 2 * R * 0.25 * Math.sin(seed), at[1] - H * rows[j]![0] * (0.92 + k * 0.08), at[2] + Math.sin(t) * R * rows[j]![1] * k]; };
  for (let j = 0; j < rows.length - 1; j += 1) for (let half = 0; half < 2; half += 1) {
    const pos: number[] = [];
    for (let i = half; i < n; i += 2) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    s.add(g, new Color(tones[Math.min(tones.length - 1, j)]).multiplyScalar(half ? 1 : 1.14).getStyle());
  }
}
export const ISLETS = 7;
export function islet(s: Solids, kind: number): void {
  const r = seeded(90 + kind * 17);
  const R = 2 + (kind % 3) * 0.6;
  // 倒過來的岩石：一圈一圈往下收
  const tones = ['#4a9a98', '#8a7cd0', '#7a6cc4', '#6658ac', '#54489a', '#463c86'];
  crag(s, [0, 0, 0], R, 3.4 + (kind % 2) * 0.8, kind + 1, tones);
  crag(s, [R * 0.72, -0.5, 0.2], R * 0.42, 1.7, kind + 9, tones.slice(1));
  crag(s, [-R * 0.62, -0.75, -0.3], R * 0.5, 2.2, kind + 17, tones.slice(1));
  // 草皮、旁邊跟著漂的小石頭、發光的小花
  s.add(new CylinderGeometry(R * 0.93, R * 1.02, 0.16, 18), LEAF.light, [0, 0, 0]);
  for (let i = 0; i < 9; i += 1) { const a = r() * 6.28; const d = R * (0.3 + r() * 0.55); s.ball([Math.cos(a) * d, 0.1, Math.sin(a) * d], [0.34, 0.15, 0.34], i % 2 ? LEAF.base : LEAF.light, 8, 1.15); s.ball([Math.cos(a + 0.4) * d, 0.24, Math.sin(a + 0.4) * d], 0.07, pick(FLOWERS, r()), 6, 2.2); }
  for (let i = 0; i < 3; i += 1) crag(s, [Math.cos(i * 2.2 + kind) * R * 1.55, -0.9 - i * 0.7, Math.sin(i * 2.2 + kind) * R * 1.2], 0.24 + r() * 0.2, 0.6, kind * 3 + i, tones.slice(2));
  for (let i = 0; i < 4; i += 1) { const a = r() * 6.28; const h = 0.6 + r() * 0.7; s.add(new CylinderGeometry(0.16 * h, 0.1, h, 6), pick(['#8fd8ff', '#c0a8ff', '#ffb8e0'], r()), [Math.cos(a) * R * 0.8, -0.5 - r() * 1.2, Math.sin(a) * R * 0.8], [r() - 0.5, 0, r() - 0.5], 1, 2.2); }
  const tree = (x: number, z: number, k: number, c: string, d: string) => { s.add(new CylinderGeometry(0.08 * k, 0.13 * k, 1.1 * k, 7), WOOD.light, [x, 0.5 * k, z]); s.ball([x, 1.5 * k, z], [0.75 * k, 0.62 * k, 0.75 * k], c, 10, 1.1); s.ball([x - 0.2 * k, 1.8 * k, z + 0.2 * k], [0.45 * k, 0.36 * k, 0.45 * k], d, 9, 1.3); };
  if (kind % 4 === 0) {
    // 小屋，窗戶亮著
    s.add(new CylinderGeometry(0.72, 0.72, 0.95, 8), CREAM.light, [0, 0.47, 0]);
    s.add(new CylinderGeometry(0.02, 1.05, 0.95, 8), NAVY.light, [0, 1.42, 0]);
    s.star([0, 2.05, 0], 0.2, GOLD.light, [0, 0, 0], 0.3, 2.4);
    for (const a of [0.2, 1.4, -1]) s.ball([Math.sin(a) * 0.7, 0.55, Math.cos(a) * 0.7], [0.2, 0.22, 0.2], '#ffd98a', 8, 4);
    tree(-1.3, 0.3, 0.7, '#7078ca', '#b4bcf6');
  } else if (kind % 4 === 1) { tree(0, 0, 1.4, '#7078ca', '#c4c8fa'); for (let i = 0; i < 7; i += 1) s.star([Math.sin(i * 0.9) * 1.05, 1.75 + Math.cos(i * 2.1) * 0.5, 0.75], 0.12, pick(['#ffe48a', '#ffc0dc', '#b8e4ff'], r()), [0, 0, i], 0.3, 2.6); } else if (kind % 4 === 2) {
    // 一大叢水晶
    for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.28; const h = 1 + r() * 1.6; const lean = 0.28; s.add(new CylinderGeometry(0.02, 0.26, h, 6), pick(['#8fd8ff', '#c0a8ff', '#ffb8e0'], r()), [Math.cos(a) * 0.55, h / 2, Math.sin(a) * 0.55], [Math.sin(a) * lean, 0, -Math.cos(a) * lean], 1, 2.6); }
  } else { tree(0.7, 0.2, 1, '#58b0a6', '#8fe0c4'); tree(-0.8, -0.3, 0.8, '#e8879e', '#ffc4d0'); s.add(new CylinderGeometry(0.05, 0.06, 1.7, 8), NAVY.light, [-0.1, 0.85, 1]); s.ball([-0.1, 1.85, 1], 0.2, '#ffe2a0', 10, 4); }
}
// 遠遠飛過去的另一班車：車頭在 -x
export function farTrain(s: Solids): void {
  const car = (x: number, w: number) => { s.add(new CylinderGeometry(1, 1, w, 10), NAVY.light, [x, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.9]); for (let q = -w / 2 + 0.7; q < w / 2 - 0.3; q += 1) s.ball([x + q, 0.2, 0.85], [0.34, 0.36, 0.14], '#ffd98a', 8, 4.5); };
  car(-9, 5);
  s.add(new CylinderGeometry(0.4, 0.28, 1.2, 10), GOLD.light, [-10.5, 1.4, 0]);
  s.ball([-11.7, 0.2, 0], 0.45, '#fff2c0', 10, 6);
  for (let i = 0; i < 4; i += 1) car(-2.4 + i * 6.6, 6);
}

// ═══════════════════ 光 ═══════════════════
// 地上的光暈
export function pools(kit: Kit, list: readonly { x: number; y: number; z: number; r: number; color: string; k: number }[], here: { value: number }): { geometry: BufferGeometry; material: ShaderMaterial } {
  const [pos, uv, col, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const c = new Color();
  list.forEach((p, i) => {
    c.set(p.color).multiplyScalar(p.k);
    for (const [e, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(p.x + e * p.r, p.y, p.z + v * p.r); uv.push(e, v); col.push(c.r, c.g, c.b); }
    idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aCol', new Float32BufferAttribute(col, 3));
  geometry.setIndex(idx);
  const material = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide, uniforms: { uHere: here },
    vertexShader: 'attribute vec3 aCol; varying vec3 vC; varying vec2 vUv; void main(){ vC = aCol; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uHere; varying vec3 vC; varying vec2 vUv; void main(){ float d = 1.0 - min(1.0, length(vUv)); gl_FragColor = vec4(vC * d * d * uHere, 1.0); }',
  }));
  return { geometry, material };
}
// 發光的鐵軌：中間一段平的（枕木跟著車子往後退），兩頭往銀河彎上去；車子開的時候兩頭換成直的
export function starTrack(kit: Kit, ends: readonly Line[], loop: Line, stream: { value: number }, run: { value: number }): { geometry: BufferGeometry; material: ShaderMaterial } {
  const { keep, time } = kit;
  const [pos, col, dat, uv, idx]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const c = new Color();
  // set：0 一直都在、1 停著才有、2 開的時候才有；mode：0 實心的線、1 柔柔的光、2 會動的枕木
  const quad = (p: [V3, V3, V3, V3], color: string, k: number, a: number, set: number, mode: number, u: readonly [number, number, number, number]) => {
    const b = pos.length / 3;
    c.set(color).multiplyScalar(k);
    p.forEach((q, i) => { pos.push(...q); col.push(c.r, c.g, c.b, a); dat.push(set, mode); uv.push(i === 0 || i === 3 ? -1 : 1, u[i]!); });
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const GAP = 0.8;
  const lay = (at: (d: number) => { x: number; y: number; z: number; tx: number; tz: number }, from: number, to: number, set: number, step: number, fade: (d: number) => number, wide = 0.72, ties = true) => {
    const side = (d: number, lat: number, up: number): V3 => { const p = at(d); return [p.x - p.tz * lat, p.y + up, p.z + p.tx * lat]; };
    for (let d = from; d < to - 0.001; d += step) {
      const e = Math.min(to, d + step);
      const [f0, f1] = [fade(d), fade(e)];
      quad([side(d, -wide * 2.6, 0.1), side(d, wide * 2.6, 0.1), side(e, wide * 2.6, 0.1), side(e, -wide * 2.6, 0.1)], '#8f9cff', 0.42, 0, set, 1, [f0, f0, f1, f1]);
      for (const s of [-1, 1]) quad([side(d, s * wide - 0.05, 0.24), side(d, s * wide + 0.05, 0.24), side(e, s * wide + 0.05, 0.24), side(e, s * wide - 0.05, 0.24)], '#ffe08a', 1.9, 1, set, 0, [f0, f0, f1, f1]);
    }
    if (ties) for (let d = from; d < to - 0.3; d += GAP) { const f = fade(d); quad([side(d, -wide * 1.55, 0.16), side(d, wide * 1.55, 0.16), side(d + 0.26, wide * 1.55, 0.16), side(d + 0.26, -wide * 1.55, 0.16)], '#a79cf4', 0.85, 0.9, set, set === 1 ? 0 : 2, [f, f, f, f]); }
  };
  const flat = (d: number) => ({ x: d, y: RAIL_Y, z: RAIL_Z, tx: 1, tz: 0 });
  lay(flat, -48, 48, 0, 8, () => 1);
  lay(flat, -170, -48, 2, 8, (d) => smooth(-170, -90, d));
  lay(flat, 48, 170, 2, 8, (d) => 1 - smooth(90, 170, d));
  for (const l of ends) lay(l.at, 0, l.LENGTH, 1, 1.2, (d) => 1 - smooth(l.LENGTH * 0.5, l.LENGTH, d));
  lay(loop.at, 0, loop.LENGTH, 1, 1.6, () => 0.62, 0.5, false);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setAttribute('aCol', new Float32BufferAttribute(col, 4));
  geometry.setAttribute('aKind', new Float32BufferAttribute(dat, 2));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  const material = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, premultipliedAlpha: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendEquation: AddEquation,
    uniforms: { uTime: time, uStream: stream, uRun: run },
    vertexShader: `uniform float uStream, uRun; attribute vec4 aCol; attribute vec2 aKind; varying vec4 vC; varying vec3 vK; varying vec3 vP;
      void main(){ vec3 p = position; if (aKind.y > 1.5) p.x += mod(uStream, ${GAP.toFixed(2)});
        float on = aKind.x < 0.5 ? 1.0 : aKind.x < 1.5 ? 1.0 - smoothstep(0.0, 0.12, uRun) : smoothstep(0.1, 0.5, uRun);
        vC = aCol * uv.y * on; vK = vec3(uv.x, aKind.y, 0.0); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec4 vC; varying vec3 vK; varying vec3 vP;
      void main(){ float glint = 0.85 + 0.3 * sin(uTime * 1.6 + (vP.x + vP.z) * 0.35); float soft = 1.0 - abs(vK.x);
        vec4 c = vK.y > 0.5 && vK.y < 1.5 ? vC * soft * soft : vC * glint; if (vK.y < 0.5 || vK.y > 1.5) c.a = min(1.0, vC.a); gl_FragColor = c; }`,
  }));
  return { geometry, material };
}
// 煙囪冒出來的星塵：一顆一顆亮亮的，車子開的時候往後飄
export function stardust(kit: Kit, sky: Galaxy, from: V3, run: { value: number }, n: number): Points {
  const { keep, time } = kit;
  const r = seeded(77);
  const [pos, kind]: [number[], number[]] = [[], []];
  for (let i = 0; i < n; i += 1) { pos.push(...from); kind.push(i / n, r() * 6.283, r() < 0.55 ? 1 : 0); }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aKind', new Float32BufferAttribute(kind, 3));
  const m = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, uniforms: { uTime: time, uScale: sky.scale, uRun: run },
    vertexShader: `uniform float uTime, uScale, uRun; attribute vec3 aKind; varying vec3 vC; varying float vKind;
      void main(){ float u = fract(uTime * 0.14 + aKind.x); vec3 p = position; float w = aKind.y;
        p.x += sin(w * 3.0 + uTime * 0.5) * (0.15 + u * 0.9) + u * u * 1.6 + uRun * u * 16.0; p.y += u * (4.6 - uRun * 2.4); p.z += cos(w * 5.0 + uTime * 0.4) * (0.15 + u * 0.8);
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vKind = aKind.z;
        float s = mix(0.95 + u * 1.7, 0.42 * (1.0 - u * 0.5), aKind.z) * 780.0 / max(1.0, -mv.z); gl_PointSize = min(s, 90.0) * uScale;
        vC = mix(vec3(0.16, 0.13, 0.26), vec3(1.5, 1.25, 0.7), aKind.z) * sin(min(1.0, u * 6.0) * 1.57) * (1.0 - u) * (0.7 + 0.3 * sin(uTime * 4.0 + w * 9.0)); }`,
    fragmentShader: `varying vec3 vC; varying float vKind; void main(){ vec2 q = abs(gl_PointCoord - 0.5) * 2.0; float puff = max(0.0, 1.0 - dot(q, q)); float star = max(0.0, 1.0 - (q.x + q.y + 9.0 * q.x * q.y)) * 1.6 + exp(-dot(q, q) * 26.0); float a = mix(puff * puff, star, vKind); if (a < 0.02) discard; gl_FragColor = vec4(vC * a, a); }`,
  }));
  return sky.ghost(new Points(g, m), 3);
}
// 車頭燈的光：往前散開的一道
export function headBeam(kit: Kit): Mesh {
  const g = kit.keep(new CylinderGeometry(0.22, 2.6, 15, 24, 1, true));
  g.rotateZ(-Math.PI / 2).translate(LOCO.front + 0.3 - 7.5, 2.25, RAIL_Z);
  const m = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(max(0.0, vUv.y), 2.4) * f * 0.17; gl_FragColor = vec4(vec3(1.0, 0.88, 0.6) * a, a); }',
  }));
  return new Mesh(g, m);
}
// 車窗玻璃上斜斜的反光
export function glassMesh(kit: Kit): { geometry: BufferGeometry; material: ShaderMaterial } {
  const g = new Geo();
  for (const x of WINDOWS) g.quad([[x - WIN.w / 2, WIN.y0, CAR.z0 + 0.02], [x + WIN.w / 2, WIN.y0, CAR.z0 + 0.02], [x + WIN.w / 2, WIN.y1, CAR.z0 + 0.02], [x - WIN.w / 2, WIN.y1, CAR.z0 + 0.02]], SQ, ['#ffffff'], [1]);
  const material = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float u = vUv.x * 1.8 - vUv.y * 0.55; float a = step(0.2, u) * step(u, 0.36) + 0.6 * step(0.42, u) * step(u, 0.47); gl_FragColor = vec4(vec3(0.7, 0.8, 1.0) * (a * 0.045 + 0.012), 1.0); }',
  }));
  return { geometry: g.build(), material };
}
