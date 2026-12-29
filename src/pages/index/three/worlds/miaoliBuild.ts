// 苗栗舊山線自己的東西：勝興老街的磚屋和木屋（擂茶、粄條、麻糬、木雕）、屋簷一排虎牙板的日式木造站房、月台、紅磚隧道、龍騰斷橋、鐵橋、觀景台、鐵道自行車、油桐樹。
// 名字、招牌、造型照 2D 地圖（pixel/miaoli.ts、miaoliArt.ts）；磚的東西在 ../brick.ts。
import { Matrix4, Vector3, type Texture } from 'three';
import { tungBloom } from 'src/pages/index/pixel/miaoliArt';
import { px } from 'src/pages/index/pixel/pixelUtil';
import { arch, crown, lining, panel, pier, portal, rubble, stub, type ArchShape, type PierShape, type Wash } from '../brick';
import { blob, limb, tuft, type Lamp, type Plants } from '../build';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import {
  AXIS, BRIDGE_RY, IRON, IRON_V, LENGTH, PIERS, PLATFORM, RIVER, SP, STATION, STREET_X, TOWN_Y, TRACK, TRACK_Y, TUN, bridgeAt, frameAt, halfWidth, heightAt, inHill, landAt, meshAt, nearest, toWorld,
} from './miaoliPath';

export type V3 = [number, number, number];
export type Rand = () => number;
export interface Spot { x: number; z: number; r: number }
export interface Smoke { x: number; y: number; z: number; size?: number; rise?: number; spread?: number }
// 油桐花季（4、5 月）
export const BLOOM = tungBloom();
const DARK = '#2f333b';
const INDIGO_EDGE = '#3a2a1e';

// ── 貼圖 ──
export const hillTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6d9148', 0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#5f8440', '#587a3b'], ['#7fa555', '#769b4e'], ['#8db05c', '#83a655'], ['#6f7c45', '#647240']], r());
    for (let k = 0; k < 64; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 12 + 128) % 128, Math.floor(y + (r() + r() - 1) * 9 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 80; i += 1) px(c, pick(['#a08a58', '#a9c06e', '#f4e27a', '#8d7a4a'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 416));
export const canopyTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f9663', 0, 0, 128, 128);
  for (let i = 0; i < 330; i += 1) {
    const [x, y, w] = [Math.floor(r() * 128), Math.floor(r() * 128), 4 + Math.floor(r() * 7)];
    const [lo, mid, hi] = pick([['#52784a', '#6e955c', '#94b976'], ['#5e8452', '#7ea26c', '#a6c886'], ['#4c6e46', '#648a54', '#88ac6e']] as const, r());
    const white = BLOOM && r() < 0.22;
    for (let k = 0; k < w; k += 1) { const h = Math.round(Math.sqrt(1 - ((k - w / 2) / (w / 2)) ** 2) * w * 0.6); px(c, lo, (x + k) & 127, y & 127, 1, 2); px(c, mid, (x + k) & 127, (y - h) & 127, 1, Math.max(1, h)); px(c, white ? '#f4f5ea' : hi, (x + k) & 127, (y - h) & 127, 1, white ? Math.max(1, h >> 1) : 1 + (h >> 2)); }
  }
}, 417));
// 老街的石板、月台的水泥
export const slabTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#a89e88', 0, 0, 96, 96);
  for (let y = 0; y < 6; y += 1) for (let x = -1; x < 3; x += 1) {
    const [x0, y0] = [x * 36 + (y % 2) * 17 + 2, y * 16];
    px(c, pick(['#ddd5c2', '#d3cab6', '#e4ddcc', '#cbc2ad'], r()), x0, y0 + 1, 35, 15);
    px(c, 'rgba(255,255,250,0.3)', x0, y0 + 1, 35, 1);
  }
  for (let i = 0; i < 800; i += 1) px(c, pick(['rgba(120,108,86,0.18)', 'rgba(255,252,240,0.2)'], r()), Math.floor(r() * 95), Math.floor(r() * 95), 2, 1);
  for (let i = 0; i < 24; i += 1) px(c, 'rgba(118,136,78,0.45)', Math.floor(r() * 90), Math.floor(r() * 6) * 16, 3 + Math.floor(r() * 5), 1);
}, 418));
export const concreteTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d9d3c6', 0, 0, 64, 64);
  for (let i = 0; i < 600; i += 1) px(c, pick(['#cbc5b7', '#e5e0d4', '#c2bbad', '#d2ccbe'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  px(c, 'rgba(90,82,68,0.4)', 0, 0, 64, 1); px(c, 'rgba(90,82,68,0.4)', 0, 0, 1, 64);
  for (let i = 0; i < 3; i += 1) { let [x, y] = [r() * 64, r() * 64]; for (let k = 0; k < 18; k += 1) { px(c, 'rgba(90,82,68,0.45)', Math.floor(x) & 63, Math.floor(y) & 63); x += r() * 2 - 0.6; y += r() * 1.6 - 0.3; } }
}, 419));
export const ballastTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a49c90', 0, 0, 64, 64);
  for (let i = 0; i < 620; i += 1) { const [x, y] = [Math.floor(r() * 62), Math.floor(r() * 62)]; px(c, pick(['#c9c1b4', '#8e8679', '#b6ada0', '#d8d2c6', '#79726a'], r()), x, y, 2, 2); px(c, 'rgba(0,0,0,0.22)', x, y + 2, 2, 1); }
}, 420));
// 布：左半藍染（白色的花）、右半客家花布（紅底牡丹）
export const clothTexture = (): Texture => cutout(paint(128, 64, (c, r) => {
  px(c, '#2b4080', 0, 0, 64, 64);
  for (let i = 0; i < 160; i += 1) px(c, pick(['#26386a', '#344c92'], r()), Math.floor(r() * 62), Math.floor(r() * 63), 2, 1);
  const bloom = (x: number, y: number, k: number, petal: string, mid: string) => { for (let a = 0; a < 5; a += 1) px(c, petal, Math.round(x + Math.cos(a * 1.257 - 1.57) * k * 1.5 - k / 2), Math.round(y + Math.sin(a * 1.257 - 1.57) * k * 1.5 - k / 2), k + 1, k + 1); px(c, mid, Math.round(x - 1), Math.round(y - 1), 3, 3); };
  for (const [x, y, k] of [[14, 20, 4], [46, 16, 5], [30, 42, 6], [54, 48, 4], [9, 52, 3]] as const) bloom(x, y, k, '#eef2fa', '#2b4080');
  px(c, '#eef2fa', 0, 60, 64, 1);
  px(c, '#cf2c3e', 64, 0, 64, 64);
  for (let i = 0; i < 12; i += 1) { const [x, y] = [68 + r() * 54, 4 + r() * 54]; px(c, '#2a8a4a', Math.round(x), Math.round(y), 6, 3); px(c, '#4fae5c', Math.round(x) + 1, Math.round(y) - 2, 3, 3); }
  for (const [x, y, k] of [[78, 16, 6], [108, 14, 5], [94, 36, 7], [118, 44, 5], [73, 48, 5]] as const) { bloom(x, y, k, '#f6a0c0', '#ffe08a'); bloom(x, y, Math.max(2, k - 3), '#fde0ea', '#f6c945'); }
}, 421));
// 一叢油桐花（去背）：白色五瓣，中間一點紅
export const flowerTexture = (): Texture => cutout(paint(56, 56, (c, r) => {
  for (let i = 0; i < 58; i += 1) {
    const [a, d] = [r() * 6.28, Math.sqrt(r()) * 25];
    const [x, y] = [Math.round(28 + Math.cos(a) * d), Math.round(28 + Math.sin(a) * d)];
    const shade = r() < 0.3 ? '#dfe2d2' : '#fbfaf2';
    px(c, shade, x - 2, y - 1, 5, 3); px(c, shade, x - 1, y - 2, 3, 5);
    px(c, r() < 0.6 ? '#e07a6a' : '#f0c860', x, y, 1, 1);
  }
}, 422));
// 一朵落花（從上面看）
export const petalTexture = (): Texture => cutout(paint(12, 12, (c) => {
  for (const [x, y] of [[4, 0], [0, 4], [8, 4], [2, 8], [7, 8]] as const) { px(c, '#fdfcf6', x, y, 4, 4); px(c, '#e6e4d6', x + 1, y + 3, 2, 1); }
  px(c, '#fdfcf6', 4, 4, 4, 4); px(c, '#e07a6a', 5, 5, 2, 2);
}, 423));
// 窗：0 站房的上下推窗、1 木格窗、2 老屋的窗
const CELLS = 3;
export const windowTexture = (night: boolean): Texture => cutout(paint(32 * CELLS, 40, (c, r) => {
  const lit = ['#ffdf9c', '#ffd48a', '#ffe4ae'];
  for (let k = 0; k < CELLS; k += 1) {
    const x = k * 32;
    px(c, night ? lit[k]! : ['#5f7788', '#6c6656', '#87a9b0'][k]!, x, 0, 32, 40);
    if (!night) { px(c, 'rgba(255,255,255,0.32)', x + 4, 4, 9, 4); px(c, 'rgba(255,255,255,0.2)', x + 4, 8, 5, 8); px(c, 'rgba(20,26,34,0.22)', x, 26, 32, 14); }
    if (k === 0) { for (const q of [0, 15, 30]) px(c, '#efe8d6', x + q, 0, 2, 40); for (const y of [0, 19, 38]) px(c, '#efe8d6', x, y, 32, 2); }
    if (k === 1) { for (let q = 1; q < 32; q += 5) px(c, '#5a3e26', x + q, 0, 2, 40); for (const y of [0, 12, 25, 38]) px(c, '#5a3e26', x, y, 32, 2); }
    if (k === 2) { for (let q = 0; q < 32; q += 6) px(c, '#4a3020', x + q, 0, 1, 40); px(c, '#4a3020', x, 0, 32, 2); px(c, '#4a3020', x, 38, 32, 2); for (let i = 0; i < 4; i += 1) px(c, night ? '#c98a4a' : '#6a7f84', x + 4 + Math.floor(r() * 22), 26, 5, 12); }
  }
}, 424));

// ── 字 ──
interface Label { key: string; w: number; h: number; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void }
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const SANS = '"Noto Sans TC", "PingFang TC", "Heiti TC", sans-serif';
const word = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, wide = 999, font = SERIF, weight = 900) => {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const n = [...text].length;
  const gap = Math.min(size * 1.18, (wide - size) / Math.max(1, n - 1));
  if (/^[\x20-\x7e]+$/.test(text)) c.fillText(text, x, y, wide); else [...text].forEach((ch, i) => c.fillText(ch, x + (i - (n - 1) / 2) * gap, y));
};
const plate = (key: string, text: string, w: number, bg: string, fg: string, edge: string): Label => ({ key, w, h: 48, draw: (c, W, H) => { px(c, edge, 0, 0, W, H); px(c, bg, 3, 3, W - 6, H - 6); word(c, text, W / 2, H / 2 + 2, 35, fg, W - 16); } });
const LABELS: Label[] = [
  plate('station', '勝興車站', 224, '#f4efe2', '#1a1410', '#3a2a1e'),
  plate('tea', '客家擂茶', 224, '#4a3222', '#f2d27a', '#8a6238'),
  plate('banTiao', '粄條・米食', 256, '#f4efe2', '#a8201e', '#c62828'),
  plate('mochi', '麻糬', 128, '#8f2a24', '#fff4dc', '#f2d27a'),
  plate('carving', '木雕', 128, '#3a2a1e', '#f2d27a', '#7a5634'),
  { key: 'hand', w: 96, h: 48, draw: (c, W, H) => { word(c, '手工', W / 2, H / 2 + 1, 36, '#f4efe2', W - 8); } },
  { key: 'bridge', w: 224, h: 96, draw: (c, W, H) => { px(c, '#7a4a2a', 0, 0, W, H); px(c, '#f0e2c0', 4, 4, W - 8, H - 8); word(c, '龍騰斷橋', W / 2, 37, 42, '#5a2a16', W - 24); word(c, 'Longteng Bridge', W / 2, 75, 19, '#7a4a2a', W - 24, SANS, 700); } },
  { key: 'board', w: 256, h: 128, draw: (c, W, H) => { px(c, '#2a2c32', 0, 0, W, H); px(c, '#f6f6f2', 5, 5, W - 10, H - 10); word(c, '勝興', W / 2, 38, 52, '#15171f', 170); word(c, 'Shengxing', W / 2, 80, 21, '#3a3d45', 200, SANS, 700); px(c, '#1f5fa8', 5, 97, W - 10, 26); word(c, '◀三義', 58, 111, 19, '#ffffff', 80, SANS, 700); word(c, '泰安▶', W - 58, 111, 19, '#ffffff', 80, SANS, 700); } },
  { key: 'top', w: 112, h: 176, draw: (c, W) => { word(c, '縱貫線', W / 2, 28, 28, '#3a3d45', 100, SANS); word(c, '最高點', W / 2, 66, 32, '#b02a1e', 108, SANS); word(c, '海拔', W / 2, 108, 24, '#3a3d45', 80, SANS, 700); word(c, '402.326', W / 2, 138, 25, '#b02a1e', 104, SANS); word(c, '公尺', W / 2, 163, 19, '#b02a1e', 60, SANS); } },
];
const SHEET = 512;
const cells = new Map<string, { x: number; y: number; w: number; h: number }>();
{
  let [x, y, row] = [0, 0, 0];
  for (const l of LABELS) {
    if (x + l.w > SHEET) { x = 0; y += row + 2; row = 0; }
    cells.set(l.key, { x, y, w: l.w, h: l.h });
    x += l.w + 2;
    row = Math.max(row, l.h);
  }
}
export const signTexture = (): Texture => {
  const t = cutout(paint(SHEET, SHEET, (c) => { for (const l of LABELS) { const q = cells.get(l.key)!; c.save(); c.translate(q.x, q.y); l.draw(c, q.w, q.h); c.restore(); } }, 1));
  t.anisotropy = 4;
  return t;
};

// ── 一起移動的一組網格 ──
export class Parts {
  brick = new Geo(0.5);
  stone = new Geo(0.42);
  wood = new Geo(1.2);
  plain = new Geo();
  roof = new Geo();
  glass = new Geo();
  sign = new Geo();
  lamp = new Geo();
  inside = new Geo();
  cloth = new Geo();
  concrete = new Geo(0.4);
  // 紅燈籠（自己發光、有顏色）
  red = new Geo();
  readonly all = { brick: this.brick, stone: this.stone, wood: this.wood, plain: this.plain, roof: this.roof, glass: this.glass, sign: this.sign, lamp: this.lamp, inside: this.inside, cloth: this.cloth, concrete: this.concrete, red: this.red };
  m = new Matrix4();
  private sync(): this { for (const g of Object.values(this.all)) g.m.copy(this.m); return this; }
  at(x: number, y: number, z: number, ry = 0): this { this.m.makeRotationY(ry).setPosition(x, y, z); return this.sync(); }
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
  // 站在路上 (s, lat)，面向起點
  stand(s: number, lat: number, y = heightAt(s), turn = 0): { x: number; z: number } {
    const f = frameAt(s);
    const q = toWorld(s, lat);
    this.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn);
    return q;
  }
  rod(a: V3, b: V3, r: number, color: string, g: Geo = this.plain, n = 6): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    this.in(a[0], a[1], a[2], Math.atan2(d.x, d.z), () => g.cyl(0, 0, 0, r, r, len, n, color), Math.acos(Math.min(1, Math.max(-1, d.y / len))));
  }
  // 方的鋼材：從 a 到 b
  beam(a: V3, b: V3, w: number, h: number, color: string, g: Geo = this.plain): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    this.in((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(d.x, d.z), () => g.box(0, 0, 0, w, h, len, { color, ao: 0.82 }), -Math.asin(Math.min(1, Math.max(-1, d.y / len))));
  }
  label(key: string, x: number, y: number, z: number, w: number): number {
    const q = cells.get(key)!;
    const h = (w * q.h) / q.w;
    const [u0, u1, v0, v1] = [q.x / SHEET, (q.x + q.w) / SHEET, 1 - (q.y + q.h) / SHEET, 1 - q.y / SHEET];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
    return h;
  }
  win(x: number, y: number, z: number, w: number, h: number, kind: number, frame = '#efe8d6'): void {
    const [u0, u1] = [kind / CELLS + 0.003, (kind + 1) / CELLS - 0.003];
    this.glass.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], ['#ffffff'], [1]);
    for (const e of [-1, 1]) { this.plain.box(x + e * (w / 2 + 0.04), y, z, 0.09, h + 0.16, 0.1, { color: frame }); this.plain.box(x, y + e * (h / 2 + 0.04), z + (e < 0 ? 0.03 : 0), w + 0.24, 0.09, e < 0 ? 0.18 : 0.1, { color: frame }); }
  }
  // 掛著的布：kind 0 藍染、1 花布；上緣固定、下緣會飄
  drape(x0: number, x1: number, y0: number, y1: number, z: number, kind: 0 | 1, o: { back?: number; u?: number } = {}): void {
    const zt = z - (o.back ?? 0);
    const span = Math.min(0.5, (x1 - x0) * 0.47);
    const u0 = kind / 2 + Math.min(0.5 - span, o.u ?? 0);
    const v0 = Math.max(0, 1 - Math.hypot(y1 - y0, z - zt) * 0.94);
    this.cloth.quad([[x0, y0, z], [x1, y0, z], [x1, y1, zt], [x0, y1, zt]], [[u0 + 0.004, v0], [u0 + span - 0.004, v0], [u0 + span - 0.004, 1], [u0 + 0.004, 1]], ['#ffffff'], [0.86, 0.86, 1, 1]);
  }
  // 一片瓦屋頂：四個角從屋簷左、屋簷右、屋脊右、屋脊左（從外面看）
  tiles(p: [V3, V3, V3, V3], tone = '#5c6068'): void {
    const a = new Vector3(...p[0]);
    const along = new Vector3(...p[1]).sub(a).normalize();
    const uv = p.map((v): [number, number] => { const d = new Vector3(...v).sub(a); const u = d.dot(along); return [u / 1.12, d.addScaledVector(along, -u).length() / 1.12]; });
    this.roof.quad(p, uv, [tone], [0.92, 0.92, 1.06, 1.06]);
    // 底面
    const low = p.map((v): V3 => [v[0], v[1] - 0.14, v[2]]).reverse() as [V3, V3, V3, V3];
    this.wood.quad(low, [[0, 0], [2, 0], [2, 1], [0, 1]], ['#8a6a4a'], [0.58]);
    // 屋簷的邊
    this.wood.quad([[p[0][0], p[0][1] - 0.14, p[0][2]], [p[1][0], p[1][1] - 0.14, p[1][2]], p[1], p[0]], [[0, 0], [0, 3], [0.14, 3], [0.14, 0]], ['#4a3c30'], [0.9]);
  }
  // 虎牙板：一排尖尖的木板，掛在 a、b 之間（兩面都看得到）
  teeth(a: V3, b: V3, w = 0.21, drop = 0.36): void {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.round(len / w));
    const at = (t: number, d: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - d, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i += 1) {
      const [t0, t1, tm] = [(i + 0.05) / n, (i + 0.95) / n, (i + 0.5) / n];
      const tone = i % 3 ? '#e2d6b6' : '#d4c7a4';
      const board: [V3, V3, V3, V3] = [at(t0, drop * 0.52), at(t1, drop * 0.52), at(t1, 0), at(t0, 0)];
      const tip: [V3, V3, V3, V3] = [at(tm, drop), at(tm, drop), at(t1, drop * 0.52), at(t0, drop * 0.52)];
      for (const q of [board, tip]) {
        const uv: [number, number][] = [[0, 0], [0.2, 0], [0.2, 0.3], [0, 0.3]];
        const flat = q === tip ? ([q[3], q[0], q[2], q[2]] as [V3, V3, V3, V3]) : q;
        this.plain.quad(flat, uv, [tone], [0.94]);
        this.plain.quad([...flat].reverse() as [V3, V3, V3, V3], uv, [tone], [0.8]);
      }
    }
  }
}

// ── 小東西 ──
function redLantern(t: Parts, x: number, y: number, z: number, lampsAt?: Lamp[]): void {
  t.plain.box(x, y + 0.3, z, 0.02, 0.24, 0.02, { color: DARK });
  t.plain.cyl(x, y + 0.17, z, 0.09, 0.07, 0.05, 8, '#3a2a1e');
  t.red.cyl(x, y - 0.14, z, 0.1, 0.17, 0.12, 10, '#d8301e'); t.red.cyl(x, y - 0.02, z, 0.17, 0.17, 0.08, 10, '#f0452c'); t.red.cyl(x, y + 0.06, z, 0.17, 0.1, 0.12, 10, '#d8301e');
  t.plain.cyl(x, y - 0.18, z, 0.07, 0.09, 0.05, 8, '#3a2a1e');
  t.plain.box(x, y - 0.27, z, 0.03, 0.16, 0.03, { color: '#e8b03a' });
  if (lampsAt) { const v = t.world(x, y - 0.1, z + 0.3); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 0.8 }); }
}
function pot(t: Parts, plants: Plants, x: number, z: number, k: number, r: Rand): void {
  t.plain.cyl(x, 0, z, 0.15 * k, 0.21 * k, 0.32 * k, 9, pick(['#a85a3c', '#8a4a34', '#c9a87a'], r()), 0.7, '#4a3a2c');
  const q = t.world(x, 0.52 * k, z);
  blob(plants.green, { x: q.x, y: q.y, z: q.z, rx: 0.27 * k, ry: 0.3 * k, n: 12, size: 0.36 * k, tones: ['#ffffff', '#eaffd8', '#d8f0c8'] }, r, 0.4);
}
// 擂缽和擂棍
function mortar(t: Parts, x: number, y: number, z: number, k: number): void {
  t.plain.cyl(x, y, z, 0.15 * k, 0.27 * k, 0.2 * k, 14, '#8a4a2a', 0.75);
  t.plain.cyl(x, y + 0.2 * k, z, 0.29 * k, 0.29 * k, 0.04 * k, 14, '#9a5632', 1, '#6a3420');
  t.plain.cyl(x, y + 0.2 * k, z, 0.22 * k, 0.22 * k, 0.045 * k, 12, '#9ab87a', 1, '#a9c886');
  t.rod([x + 0.03 * k, y + 0.12 * k, z], [x + 0.26 * k, y + 0.78 * k, z + 0.08 * k], 0.03 * k, '#d2a878');
}
const bowl = (t: Parts, x: number, y: number, z: number, fill: string) => { t.plain.cyl(x, y, z, 0.05, 0.095, 0.07, 10, '#f4efe2', 0.9); t.plain.cyl(x, y + 0.055, z, 0.085, 0.085, 0.012, 10, fill, 1, fill); };

// 店屋的殼：正面朝 +z、中間開口 [ox0, ox1]、屋脊跟街平行；回傳屋簷的高度
interface House { w: number; d: number; h: number; skin: 'brick' | 'wood'; tone: string; open: readonly [number, number]; high?: number; eave?: number; roof?: string; rise?: number }
function shell(t: Parts, o: House): void {
  const { w, d, h, tone, open: [a, b], high = 2.35, eave = 0.85, rise = 1.35 } = o;
  const g = t[o.skin];
  const half = w / 2;
  const IN = 1.9;
  const along = false;
  for (const [x0, x1] of [[-half, a], [b, half]] as const) if (x1 - x0 > 0.02) g.box((x0 + x1) / 2, h / 2 - 0.2, -IN / 2, x1 - x0, h + 0.4, IN, { color: tone, ao: 0.66, noBottom: true, along });
  if (b > a) g.box((a + b) / 2, (high + h) / 2, -0.15, b - a, h - high, 0.3, { color: tone });
  g.box(0, h / 2 - 0.2, -(IN + d) / 2, w, h + 0.4, d - IN, { color: tone, ao: 0.66, noBottom: true });
  // 山牆的三角形
  const mid = -d / 2;
  for (const s of [-1, 1]) {
    const x = s * half;
    const p: [V3, V3, V3, V3] = s > 0 ? [[x, h, 0], [x, h, -d], [x, h + rise, mid], [x, h + rise, mid]] : [[x, h, -d], [x, h, 0], [x, h + rise, mid], [x, h + rise, mid]];
    const k = o.skin === 'brick' ? 0.5 : 1.2;
    g.quad(p, [[0, h * k], [d * k, h * k], [(d / 2) * k, (h + rise) * k], [(d / 2) * k, (h + rise) * k]], [tone], [0.92]);
  }
  t.stone.box(0, 0.08, -d / 2, w + 0.2, 0.34, d + 0.2, { color: '#b8b2a6', ao: 0.8 });
  // 屋頂
  const over = 0.3;
  const drop = (rise / (d / 2)) * eave;
  const [L, R] = [-half - over, half + over];
  t.tiles([[L, h - drop, eave], [R, h - drop, eave], [R, h + rise, mid], [L, h + rise, mid]], o.roof);
  t.tiles([[R, h - drop, -d - eave], [L, h - drop, -d - eave], [L, h + rise, mid], [R, h + rise, mid]], o.roof);
  t.roof.box(0, h + rise + 0.06, mid, w + over * 2 + 0.1, 0.2, 0.3, { color: '#4a4d55' });
  for (const s of [-1, 1]) for (const z of [0, 1]) t.beam([s * (half + over), h - drop - 0.05, z ? -d - eave : eave], [s * (half + over), h + rise - 0.02, mid], 0.07, 0.2, '#4a3c30', t.wood);
  // 屋簷下的椽木
  for (let x = -half + 0.2; x < half; x += 0.55) t.beam([x, h - drop - 0.1, eave - 0.05], [x, h - 0.06, 0], 0.07, 0.09, '#6a4e36', t.wood);
  if (b <= a) return;
  // 店裡
  const z1 = -IN + 0.02;
  const warm = '#c9a878';
  t.inside.quad([[a, 0.24, z1], [b, 0.24, z1], [b, high, z1], [a, high, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [warm], [0.6, 0.6, 1, 1]);
  t.inside.quad([[a, 0.24, 0], [a, 0.24, z1], [a, high, z1], [a, high, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [warm], [0.5, 0.5, 0.85, 0.85]);
  t.inside.quad([[b, 0.24, z1], [b, 0.24, 0], [b, high, 0], [b, high, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [warm], [0.5, 0.5, 0.85, 0.85]);
  t.inside.quad([[a, 0.26, 0], [b, 0.26, 0], [b, 0.26, z1], [a, 0.26, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#a08a68'], [0.8]);
  t.inside.quad([[b, high, 0], [a, high, 0], [a, high, z1], [b, high, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [warm], [0.7]);
  t.lamp.box((a + b) / 2, high - 0.09, -1, Math.min(1.6, (b - a) * 0.4), 0.06, 0.12, { color: '#ffffff' });
}
function shelf(t: Parts, x0: number, x1: number, y: number, z: number, tones: readonly string[], r: Rand, size = 0.22): void {
  t.inside.box((x0 + x1) / 2, y - 0.03, z, x1 - x0, 0.05, 0.36, { color: '#7a5434' });
  for (let x = x0 + size * 0.7; x < x1 - size * 0.4; x += size * 1.35) t.inside.cyl(x, y, z, size * 0.42, size * 0.46, size * (0.9 + r() * 0.5), 8, pick(tones, r()), 0.75, '#5a3a24');
}

// ── 老街：店在街的哪一邊、沿路幾公尺（中間）、正面離路中間多遠 ──
export interface Shop { kind: 'tea' | 'banTiao' | 'mochi' | 'carving' | 'house' | 'house2'; side: -1 | 1; s: number; out: number }
export const SHOPS: Shop[] = [
  { kind: 'tea', side: -1, s: 9, out: 6.5 },
  { kind: 'house', side: -1, s: 18.2, out: 4.2 },
  { kind: 'house2', side: -1, s: -6.5, out: 4.6 },
  { kind: 'banTiao', side: 1, s: 6, out: 4 },
  { kind: 'mochi', side: 1, s: 12.4, out: 4 },
  { kind: 'carving', side: 1, s: 18.3, out: 4 },
  { kind: 'house2', side: 1, s: -4.6, out: 4.4 },
];
export const TEA_TABLES = [6.7, 11.4];
export const TEA_LAT = -4.55;
export const shopAt = (h: Shop) => ({ x: STREET_X + h.side * h.out, z: 36 - h.s, ry: h.side < 0 ? Math.PI / 2 : -Math.PI / 2 });

export function street(t: Parts, plants: Plants, lampsAt: Lamp[], smoke: Smoke[], solid: Spot[], r: Rand): void {
  const puff = (x: number, y: number, z: number, o: Partial<Smoke> = {}) => { const q = t.world(x, y, z); smoke.push({ x: q.x, y: q.y, z: q.z, ...o }); };
  for (const h of SHOPS) {
    const q = shopAt(h);
    t.at(q.x, TOWN_Y, q.z, q.ry);
    if (h.kind === 'tea') {
      // 擂茶店：紅磚牆、木匾、藍染布簾，檯子上擺擂缽、擂棍、茶碗
      shell(t, { w: 9.2, d: 5.2, h: 3.15, skin: 'brick', tone: '#f0e6e0', open: [-2.3, 2.3], rise: 1.5, eave: 1 });
      t.wood.box(0, 2.88, 1.08, 2.75, 0.66, 0.12, { color: '#6a4a30' });
      t.label('tea', 0, 2.88, 1.15, 2.55);
      for (let k = 0; k < 4; k += 1) t.drape(-2.24 + k * 1.13, -1.17 + k * 1.13, 1.68, 2.36, 0.05, 0, { u: (k % 2) * 0.12 });
      t.wood.box(0, 2.38, 0.05, 4.8, 0.07, 0.09, { color: INDIGO_EDGE });
      for (const y of [1.02, 1.5, 1.98]) shelf(t, -2.1, 2.1, y, -1.66, ['#c98a3c', '#6a8a5a', '#d8c8a0', '#8a4a2a'], r);
      t.wood.box(0, 0.68, -0.42, 4.3, 0.9, 0.62, { color: '#9a6a40', ao: 0.7, along: true });
      t.wood.box(0, 1.15, -0.4, 4.5, 0.07, 0.78, { color: '#c08a58', along: true });
      mortar(t, -1.1, 1.18, -0.4, 1.35);
      for (let k = 0; k < 4; k += 1) bowl(t, 0.1 + k * 0.32, 1.18, -0.3, '#9ac070');
      mortar(t, 1.65, 1.18, -0.45, 0.85);
      puff(0.3, 1.3, -0.3, { size: 0.24, rise: 0.8 });
      for (const x of [-3.45, 3.45]) t.win(x, 1.65, 0.05, 1.35, 1.35, 1, '#4a3020');
      for (const x of [3, 4.3]) redLantern(t, x, 2.24, 0.72, x > 4 ? lampsAt : undefined);
      { const v = t.world(0, 2, 0.7); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.2 }); }
      pot(t, plants, -4.3, 0.55, 1.3, r); pot(t, plants, 2.75, 0.4, 1.1, r); pot(t, plants, 4.2, 0.5, 1.4, r);
    } else if (h.kind === 'banTiao') {
      // 粄條店：木板店面、兩根紅磚柱、冒煙的湯鍋
      shell(t, { w: 6.6, d: 5, h: 3, skin: 'wood', tone: '#9a7350', open: [-2.3, 2.3], rise: 1.3, eave: 0.95 });
      for (const x of [-2.85, 2.85]) t.brick.box(x, 1.4, 0.03, 0.9, 3.1, 0.24, { color: '#f0e6e0', ao: 0.7 });
      t.wood.box(0, 2.8, 1.03, 2.9, 0.62, 0.1, { color: '#8a3a2a' });
      t.label('banTiao', 0, 2.8, 1.09, 2.8);
      for (let k = 0; k < 3; k += 1) t.drape(-2.24 + k * 1.5, -0.8 + k * 1.5, 1.72, 2.34, 0.04, 0, { u: 0.02 });
      t.label('hand', 0, 2.03, 0.075, 0.86);
      t.wood.box(0, 2.36, 0.04, 4.8, 0.06, 0.08, { color: INDIGO_EDGE });
      shelf(t, -2.1, 2.1, 1.35, -1.66, ['#f4efe2', '#c98a3c', '#c62828'], r); shelf(t, -2.1, 2.1, 1.85, -1.66, ['#f4efe2', '#6a8a5a'], r);
      t.concrete.box(0, 0.66, -0.4, 4.3, 0.92, 0.7, { color: '#d8d2c6', ao: 0.7, top: '#e8e4da' });
      for (const x of [-1.5, -0.65]) { t.plain.cyl(x, 1.12, -0.4, 0.33, 0.35, 0.42, 14, '#8a8d96', 0.8, '#d8c090'); t.plain.cyl(x, 1.5, -0.4, 0.37, 0.37, 0.05, 14, '#b4b8c0', 1, '#e8d8a8'); puff(x, 1.65, -0.35, { size: 0.5, rise: 1.5, spread: 0.2 }); }
      for (let k = 0; k < 6; k += 1) t.plain.box(0.75 + (k % 2) * 0.07, 1.15 + k * 0.055, -0.4, 0.62, 0.05, 0.42, { color: k % 2 ? '#f6f2e6' : '#ebe6d6' });
      for (let k = 0; k < 3; k += 1) bowl(t, 1.45 + k * 0.26, 1.12, -0.25, '#e0c860');
      for (const x of [-2.9, 2.9]) redLantern(t, x, 2.12, 0.66, x > 0 ? lampsAt : undefined);
      { const v = t.world(0, 2, 0.6); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.1 }); }
      pot(t, plants, 2.95, 0.5, 1.2, r);
    } else if (h.kind === 'mochi') {
      // 麻糬攤：紅磚小屋、客家花布的棚子
      shell(t, { w: 4.8, d: 4.4, h: 2.95, skin: 'brick', tone: '#efe4de', open: [-1.85, 1.85], rise: 1.15, eave: 0.6 });
      t.wood.box(0, 2.93, 0.7, 1.66, 0.7, 0.1, { color: '#6a2a20' });
      t.label('mochi', 0, 2.93, 0.76, 1.5);
      const N = 5;
      for (let k = 0; k < N; k += 1) { const [a, b] = [-2.25 + k * 0.9, -1.35 + k * 0.9]; t.drape(a, b, 1.98, 2.36, 1.02, 1, { back: 0.98, u: (k % 3) * 0.1 }); t.drape(a, b, 1.72, 1.98, 1.03, 1, { u: ((k + 1) % 3) * 0.1 }); }
      for (const x of [-2.2, 2.2]) t.rod([x, 0, 1], [x, 2, 1], 0.03, '#5a4030');
      t.wood.box(0, 0.6, 0.12, 3.9, 0.95, 0.7, { color: '#9a6a40', ao: 0.7, along: true });
      t.wood.box(0, 1.1, 0.14, 4.1, 0.07, 0.86, { color: '#c08a58', along: true });
      for (let i = 0; i < 9; i += 1) for (let k = 0; k < 2; k += 1) t.plain.cyl(-1.6 + i * 0.22, 1.13, 0.05 + k * 0.24, 0.09, 0.055, 0.1, 9, k ? '#fbfaf4' : '#ecd3a0', 0.85, k ? '#ffffff' : '#e0bd80');
      t.plain.box(1.15, 1.16, 0.12, 0.8, 0.07, 0.5, { color: '#d8b070', top: '#e8c890' });
      t.wood.cyl(1.4, 0.24, -0.9, 0.3, 0.34, 0.55, 12, '#a8784a', 0.7, '#f6f2e6');
      shelf(t, -1.7, 1.7, 1.45, -1.66, ['#f6a0c0', '#f4efe2', '#c98a3c'], r);
      { const v = t.world(0, 1.9, 0.9); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.1 }); }
      for (const x of [-2.1, 2.1]) redLantern(t, x, 1.55, 1.15);
    } else if (h.kind === 'carving') {
      // 木雕店：櫥窗裡的小木雕，門口一尊貓頭鷹、一尊戴斗笠的老農
      shell(t, { w: 5.8, d: 4.8, h: 3, skin: 'wood', tone: '#a98560', open: [-0.72, 0.72], rise: 1.25, eave: 0.9 });
      t.wood.box(0, 2.84, 0.98, 1.75, 0.72, 0.1, { color: '#5a3e26' });
      t.label('carving', 0, 2.84, 1.04, 1.55);
      for (const x of [-1.8, 1.8]) {
        t.inside.box(x, 1.45, 0.04, 1.7, 1.45, 0.06, { color: '#d8c49a' });
        for (const e of [-1, 1]) { t.wood.box(x + e * 0.9, 1.45, 0.14, 0.1, 1.65, 0.3, { color: '#4a3020' }); t.wood.box(x, 1.45 + e * 0.77, 0.14, 1.9, 0.1, 0.34, { color: '#4a3020', along: true }); }
        t.wood.box(x, 1.42, 0.16, 1.7, 0.05, 0.22, { color: '#7a5434', along: true });
        for (let k = 0; k < 4; k += 1) for (const y of [0.76, 1.45]) { const w = 0.1 + r() * 0.06; const tone = pick(['#b8844a', '#9a6a3a', '#c99a60', '#8a5a32'], r()); t.plain.cyl(x - 0.6 + k * 0.4, y, 0.17, w * 0.8, w, 0.16 + r() * 0.2, 7, tone, 0.8); t.plain.cyl(x - 0.6 + k * 0.4, y + 0.3, 0.17, w * 0.5, w * 0.62, 0.13, 7, tone, 1, tone); }
      }
      t.wood.box(0.45, 1.3, -0.12, 0.6, 2.1, 0.05, { color: '#6a4a30' });
      shelf(t, -0.65, 0.65, 1.2, -1.7, ['#b8844a', '#9a6a3a'], r); shelf(t, -0.65, 0.65, 1.7, -1.7, ['#c99a60', '#8a5a32'], r);
      t.in(-2.35, 0, 1.05, 0.25, () => owl(t)); t.in(2.35, 0, 1.05, -0.25, () => farmer(t));
      for (const x of [-2.35, 2.35]) { const v = t.world(x, 0, 1.05); solid.push({ x: v.x, z: v.z, r: 0.55 }); }
      { const v = t.world(0, 2, 0.6); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 0.9 }); }
      for (const x of [-2.7, 2.7]) redLantern(t, x, 2.14, 0.6);
    } else {
      // 老屋：紅磚、木門、門上貼紅紙
      const w = h.kind === 'house' ? 5.4 : 7;
      shell(t, { w, d: 5, h: 2.95, skin: 'brick', tone: h.kind === 'house' ? '#ece0da' : '#e2d4cc', open: [0, 0], rise: 1.3, eave: 0.8 });
      t.wood.box(0, 1.3, 0.04, 1.6, 2.2, 0.1, { color: '#4a3020' });
      for (const x of [-0.36, 0.36]) { t.wood.box(x, 1.27, 0.09, 0.66, 2.02, 0.07, { color: '#8a5a38' }); t.plain.box(x, 1.55, 0.135, 0.26, 0.46, 0.01, { color: '#c62828' }); }
      t.plain.box(0, 2.5, 0.08, 1.7, 0.24, 0.04, { color: '#c62828' });
      for (const x of [-w / 2 + 1, w / 2 - 1]) t.win(x, 1.6, 0.05, 1.1, 1, 2, '#4a3020');
      for (const x of [-w / 2 + 0.7, w / 2 - 0.75]) pot(t, plants, x, 0.5, 1.2 + r() * 0.3, r);
      for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) redLantern(t, x, 2.16, 0.52, x > 0 ? lampsAt : undefined);
    }
  }
  // 店前的紅磚水溝邊
  for (const s of [-1, 1]) for (let z = 13.4; z < 47; z += 2) { t.at(STREET_X + s * 3.62, TOWN_Y, z + 1); t.brick.box(0, 0, 0, 0.24, 0.1, 1.98, { color: '#ead8ce', noBottom: true }); }
  // 擂茶店前的兩張木桌、四張木凳
  for (const s of TEA_TABLES) {
    const z = 36 - s;
    t.at(STREET_X + TEA_LAT, TOWN_Y, z);
    t.wood.box(0, 0.68, 0, 0.92, 0.08, 1.15, { color: '#b9854f', along: true });
    for (const [x, q] of [[-0.36, -0.45], [0.36, -0.45], [-0.36, 0.45], [0.36, 0.45]] as const) t.wood.box(x, 0.32, q, 0.09, 0.64, 0.09, { color: '#7a5434', ao: 0.7 });
    mortar(t, 0, 0.72, 0, 0.8);
    for (const q of [-0.4, 0.4]) bowl(t, 0.26, 0.72, q, '#9ac070');
    solid.push({ x: STREET_X + TEA_LAT, z, r: 0.75 });
    for (const q of [-1, 1]) { t.in(0, 0, q * 1.08, 0, () => { t.wood.cyl(0, 0.42, 0, 0.23, 0.23, 0.07, 12, '#a8743f', 1, '#c08a58'); for (const [x, y] of [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]] as const) t.wood.box(x, 0.2, y, 0.05, 0.42, 0.05, { color: '#7a5434', ao: 0.7 }); }); solid.push({ x: STREET_X + TEA_LAT, z: z + q * 1.08, r: 0.4 }); }
  }
  // 老街的路燈（木頭電線桿）
  for (const [s, side] of [[1.6, 1], [14.6, -1], [22.3, 1], [22.3, -1]] as const) {
    const lat = side * (s > 20 ? 5.2 : 3.55);
    t.at(STREET_X + lat, TOWN_Y, 36 - s, side > 0 ? Math.PI : 0);
    t.wood.cyl(0, -0.1, 0, 0.1, 0.075, 4.4, 8, '#7a6048', 0.8);
    t.beam([0, 4, 0], [0.75, 4.08, 0], 0.05, 0.05, DARK);
    t.plain.cyl(0.72, 3.9, 0, 0.2, 0.06, 0.13, 10, '#3a5a48');
    t.lamp.cyl(0.72, 3.78, 0, 0.09, 0.1, 0.13, 8, '#ffffff', 1, '#ffffff');
    const v = t.world(0.72, 3.6, 0); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.4 });
    solid.push({ x: STREET_X + lat, z: 36 - s, r: 0.35 });
  }
}
function owl(t: Parts): void {
  t.wood.cyl(0, 0, 0, 0.34, 0.32, 0.22, 10, '#6a4424', 0.8, '#7a5030');
  const [body, face] = ['#b07844', '#e0b880'];
  t.wood.cyl(0, 0.22, 0, 0.2, 0.3, 0.24, 12, body, 0.8); t.wood.cyl(0, 0.46, 0, 0.3, 0.29, 0.3, 12, body); t.wood.cyl(0, 0.76, 0, 0.29, 0.25, 0.22, 12, body); t.wood.cyl(0, 0.98, 0, 0.25, 0.1, 0.12, 12, body, 1, body);
  for (const s of [-1, 1]) {
    t.wood.cyl(s * 0.17, 1.02, 0, 0.07, 0.01, 0.18, 6, body);
    t.in(s * 0.105, 0.86, 0.235, s * 0.3, () => { t.plain.cyl(0, 0, 0, 0.1, 0.1, 0.04, 12, face, 1, face); t.plain.cyl(0, 0.03, 0, 0.045, 0.045, 0.03, 10, '#2a1a10', 1, '#2a1a10'); }, Math.PI / 2);
    t.wood.box(s * 0.29, 0.52, 0, 0.07, 0.42, 0.26, { color: '#8a5a32' });
  }
  t.plain.box(0, 0.78, 0.29, 0.06, 0.09, 0.08, { color: '#6a4424' });
  for (let k = 0; k < 9; k += 1) t.wood.box(-0.12 + (k % 3) * 0.12, 0.4 + Math.floor(k / 3) * 0.12, 0.285, 0.05, 0.05, 0.03, { color: '#8a5a32' });
}
function farmer(t: Parts): void {
  t.wood.cyl(0, 0, 0, 0.32, 0.3, 0.2, 10, '#6a4424', 0.8, '#7a5030');
  t.wood.cyl(0, 0.2, 0, 0.23, 0.17, 0.62, 10, '#9a6a3a', 0.75); t.wood.cyl(0, 0.82, 0, 0.13, 0.14, 0.24, 10, '#b8844a');
  t.wood.cyl(0, 1, 0, 0.36, 0.02, 0.24, 14, '#d2a870', 0.9);
  t.plain.box(-0.05, 0.93, 0.135, 0.03, 0.03, 0.02, { color: '#3a2414' }); t.plain.box(0.05, 0.93, 0.135, 0.03, 0.03, 0.02, { color: '#3a2414' });
  t.rod([0.27, 0.2, 0.1], [0.27, 1.25, 0.1], 0.025, '#7a4a22');
  t.beam([0.14, 0.66, 0.04], [0.27, 0.6, 0.12], 0.08, 0.08, '#9a6a3a', t.wood); t.beam([-0.16, 0.7, 0.02], [-0.22, 0.42, 0.1], 0.08, 0.08, '#9a6a3a', t.wood);
}

// ── 勝興車站：深色木板牆、黑瓦，正面一個大山牆，屋簷一圈虎牙板；中間走得過去 ──
export function station(t: Parts, lampsAt: Lamp[], plants: Plants, solid: Spot[], r: Rand): void {
  t.at(STREET_X, TOWN_Y, STATION.front);
  const D = STATION.front - STATION.back;
  const [H, DOOR, W] = [3.3, 2.5, 6.6];
  const wall = '#8a6c50';
  for (const s of [-1, 1]) {
    const [mid, w] = [s * (DOOR + W) / 2, W - DOOR];
    t.wood.box(mid, H / 2, -D / 2, w, H, D, { color: wall, ao: 0.66, noBottom: true, along: true });
    t.stone.box(mid, 0.1, -D / 2, w + 0.16, 0.42, D + 0.16, { color: '#b8b2a6', ao: 0.75 });
    // 木板一條一條的壓縫、柱子
    for (const f of [0.03, -D - 0.03]) { for (let y = 0.5; y < H - 0.2; y += 0.26) t.wood.box(mid, y, f, w, 0.035, 0.05, { color: '#5c4634', along: true }); for (const x of [DOOR + 0.09, 4.55, W - 0.08]) t.wood.box(s * x, H / 2, f, 0.18, H, 0.12, { color: '#4a382a' }); }
    for (const x of [3.5, 5.6]) { t.win(s * x, 1.75, 0.07, 1, 1.35, 0); t.in(s * x, 0, -D, Math.PI, () => t.win(0, 1.75, 0.07, 1, 1.35, 0)); }
    t.in(s * W, 0, -D / 2, (s * Math.PI) / 2, () => { for (let y = 0.5; y < H - 0.2; y += 0.26) t.wood.box(0, y, 0.03, D, 0.035, 0.05, { color: '#5c4634', along: true }); t.win(0, 1.75, 0.07, 1.4, 1.35, 0); });
    // 候車室裡：下半截木牆裙、長椅、售票口
    t.in(s * DOOR, 0, -D / 2, (-s * Math.PI) / 2, () => {
      t.wood.box(0, 0.62, 0.03, D - 0.1, 1.05, 0.05, { color: '#6a4e38', along: true });
      t.wood.box(0, 1.18, 0.05, D - 0.1, 0.07, 0.1, { color: '#4a382a', along: true });
      if (s < 0) { t.win(0, 1.85, 0.07, 1.3, 0.95, 0); t.wood.box(0, 1.3, 0.16, 1.6, 0.07, 0.34, { color: '#a87a50', along: true }); } else { t.plain.box(0, 1.95, 0.05, 1.9, 0.95, 0.05, { color: '#efe8d6' }); for (let k = 0; k < 6; k += 1) t.plain.box(-0.72 + k * 0.29, 1.95, 0.08, 0.05, 0.72, 0.01, { color: k % 2 ? '#3a3d45' : '#b02a1e' }); }
      t.wood.box(1.5 * (s < 0 ? 1 : 0), 0.44, 0.24, 1.5, 0.07, 0.36, { color: '#9a7048', along: true });
    });
  }
  // 門楣、天花板、兩根門柱
  for (const f of [-0.1, -D + 0.1]) t.wood.box(0, (2.95 + H) / 2, f, DOOR * 2, H - 2.95, 0.22, { color: '#6a4e38', along: true });
  t.wood.box(0, H - 0.04, -D / 2, DOOR * 2, 0.08, D - 0.2, { color: '#a88660', along: true });
  for (const z of [-1.2, -D + 1.2]) { t.plain.cyl(0, H - 0.5, z, 0.02, 0.02, 0.42, 5, DARK); t.plain.cyl(0, H - 0.56, z, 0.24, 0.07, 0.12, 12, '#eceae2'); t.lamp.cyl(0, H - 0.64, z, 0.09, 0.1, 0.1, 10, '#ffffff'); }
  { const v = t.world(0, 2.3, -D / 2); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.5 }); }
  { const v = t.world(0, 2.4, 1.4); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.3 }); }
  { const v = t.world(0, 2.4, -D - 1); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.2 }); }
  // 寄棟屋頂
  const [E, Y0, Y1] = [0.95, H - 0.12, 5.75];
  const [x1, z0, z1, rx, zm] = [W + E, E, -D - E, W - 2.4, -D / 2];
  t.tiles([[-x1, Y0, z0], [x1, Y0, z0], [rx, Y1, zm], [-rx, Y1, zm]]);
  t.tiles([[x1, Y0, z1], [-x1, Y0, z1], [-rx, Y1, zm], [rx, Y1, zm]]);
  t.tiles([[x1, Y0, z0], [x1, Y0, z1], [rx, Y1, zm], [rx, Y1, zm]]);
  t.tiles([[-x1, Y0, z1], [-x1, Y0, z0], [-rx, Y1, zm], [-rx, Y1, zm]]);
  t.roof.box(0, Y1 + 0.08, zm, rx * 2 + 0.4, 0.3, 0.36, { color: '#4a4d55' });
  for (const a of [-1, 1]) for (const z of [z0, z1]) t.beam([a * x1, Y0 + 0.06, z], [a * rx, Y1 + 0.06, zm], 0.24, 0.16, '#4a4d55', t.roof);
  const y = Y0 - 0.12;
  t.teeth([-x1, y, z0 + 0.03], [-3.9, y, z0 + 0.03]); t.teeth([3.9, y, z0 + 0.03], [x1, y, z0 + 0.03]);
  t.teeth([-x1, y, z1 - 0.03], [x1, y, z1 - 0.03]);
  for (const s of [-1, 1]) t.teeth([s * (x1 + 0.03), y, z0], [s * (x1 + 0.03), y, z1]);
  // 正面的山牆（入口上方突出來）：木板三角形、站名木牌、兩根柱子撐著
  const [gw, gz, gy, ridge] = [3.9, 1.75, Y0 - 0.02, 6.35];
  for (const s of [-1, 1]) {
    const face: [V3, V3, V3, V3] = s > 0 ? [[gw, gy, gz + 0.3], [gw, gy, zm], [0, ridge, zm], [0, ridge, gz + 0.3]] : [[-gw, gy, zm], [-gw, gy, gz + 0.3], [0, ridge, gz + 0.3], [0, ridge, zm]];
    t.tiles(face);
    t.beam([s * gw, gy - 0.02, gz + 0.3], [0, ridge + 0.02, gz + 0.3], 0.1, 0.26, '#d8cbaa', t.plain);
    t.teeth([s * gw, gy - 0.12, gz + 0.36], [s * 0.1, ridge - 0.14, gz + 0.36], 0.22, 0.42);
    t.wood.box(s * 2.95, H / 2 - 0.1, gz - 0.1, 0.22, H + 0.2, 0.22, { color: '#5c4634', ao: 0.7 });
    t.stone.box(s * 2.95, 0.12, gz - 0.1, 0.42, 0.34, 0.42, { color: '#b8b2a6' });
    t.beam([s * 2.95, 2.5, gz - 0.1], [s * 2.2, H - 0.12, gz - 0.1], 0.12, 0.12, '#5c4634', t.wood);
    const v = t.world(s * 2.95, 0, gz - 0.1); solid.push({ x: v.x, z: v.z, r: 0.42 });
  }
  t.wood.box(0, H - 0.1, gz - 0.1, 6.3, 0.26, 0.24, { color: '#5c4634', along: true });
  t.wood.quad([[-gw + 0.45, gy + 0.02, gz], [gw - 0.45, gy + 0.02, gz], [0, ridge - 0.4, gz], [0, ridge - 0.4, gz]], [[0, 0], [8, 0], [4, 3.4], [4, 3.4]], ['#b08c66'], [0.96]);
  for (let x = -3; x <= 3; x += 0.3) { const top = gy + (ridge - 0.45 - gy) * (1 - Math.abs(x) / (gw - 0.45)); if (top > gy + 0.1) t.wood.box(x, (gy + top) / 2, gz + 0.015, 0.05, top - gy, 0.04, { color: '#8a6a4a' }); }
  t.wood.box(0, 4.08, gz + 0.07, 2.76, 0.72, 0.1, { color: '#3a2a1e' });
  t.label('station', 0, 4.08, gz + 0.13, 2.66);
  t.roof.box(0, ridge + 0.06, (gz + zm) / 2 + 0.2, 0.32, 0.26, gz - zm + 0.3, { color: '#4a4d55' });
  t.plain.box(0, ridge + 0.32, gz + 0.3, 0.12, 0.42, 0.12, { color: '#d8cbaa' });
  t.lamp.box(0, 3.05, gz + 0.02, 0.22, 0.2, 0.2, { color: '#ffffff' });
  // 背面（月台這邊）也有站名
  t.in(0, 0, -D - 0.02, Math.PI, () => { t.wood.box(0, 3.12, 0.12, 2.16, 0.5, 0.08, { color: '#3a2a1e' }); t.label('station', 0, 3.12, 0.17, 2.06); });
  for (const [x, z] of [[-5.6, 1.25], [5.6, 1.25], [-4, 1.2], [4.1, 1.2]] as const) { pot(t, plants, x, z, 1.5, r); const v = t.world(x, 0, z); solid.push({ x: v.x, z: v.z, r: 0.45 }); }
}

// ── 地上鋪的東西：老街石板、站房地板、月台、斜坡、軌道旁的木板 ──
export function floors(t: Parts, slab: Geo, r: Rand): void {
  const Y = TOWN_Y - 0.015;
  for (let z = 12.6; z < 47; z += 2) for (const [a, b] of [[-8, -3.72], [-3.72, 0], [0, 3.72], [3.72, 8]] as const) {
    const k = (Math.abs(a + b) > 6 ? 0.8 : 1) * (0.94 + r() * 0.08);
    const p: [V3, V3, V3, V3] = [[STREET_X + a, Y, z + 2], [STREET_X + b, Y, z + 2], [STREET_X + b, Y, z], [STREET_X + a, Y, z]];
    slab.quad(p, p.map((v) => [v[0] * 0.36, v[2] * 0.36]), ['#ffffff'], [k], [0, 1, 0], true);
  }
  t.at(0, 0, 0);
  // 月台：靠鐵道的白邊、黃線
  const { x0, x1, z0, z1 } = PLATFORM;
  for (let x = x0; x < x1 - 0.1; x += 2.1) {
    const e = Math.min(x1, x + 2.1);
    const m = (x + e) / 2;
    const deep = z1 - z0 + (m > -48.6 && m < -35.4 ? 5.4 : 0);
    t.concrete.box(m, 0, z0 + deep / 2, e - x, TOWN_Y * 2 - 0.02, deep, { color: '#cfc8ba', ao: 0.6, top: pick(['#d8d2c4', '#d0c9bb', '#dcd6c9'], r()) });
    t.stone.box(m, TOWN_Y - 0.13, z0 + 0.16, e - x, 0.29, 0.5, { color: '#ece6d8', ao: 0.75 });
    t.plain.box(m, TOWN_Y + 0.004, z0 + 0.62, e - x, 0.012, 0.1, { color: '#e8c33a' });
  }
  // 月台尾巴的斜坡
  const [a, b] = [x1, x1 + 3.5];
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    const [p, q] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
    const h = (x: number) => TOWN_Y * (1 - (x - a) / (b - a)) - 0.012;
    t.concrete.quad([[p, h(p), 2.6], [q, h(q), 2.6], [q, h(q), z0], [p, h(p), z0]], [[p * 0.4, 0], [q * 0.4, 0], [q * 0.4, 2], [p * 0.4, 2]], ['#d0c9bb'], [1]);
    t.concrete.quad([[p, -0.6, z0], [p, h(p), z0], [q, h(q), z0], [q, -0.6, z0]], [[0, 0], [0, 0.4], [0.3, 0.4], [0.3, 0]], ['#a89f90'], [0.8]);
    t.concrete.quad([[q, -0.6, 2.6], [q, h(q), 2.6], [p, h(p), 2.6], [p, -0.6, 2.6]], [[0, 0], [0, 0.4], [0.3, 0.4], [0.3, 0]], ['#a89f90'], [0.8]);
  }
  // 可以走上鐵軌的木板（平交道）
  for (const z of [-4.72, -4.0, -3.4, -2.68]) for (let k = 0; k < 2; k += 1) t.wood.box(-19.4 + k * 1.5, 0.02, z, 1.46, 0.08, z < -4.5 || z > -2.9 ? 0.44 : 0.3, { color: pick(['#8a6a4a', '#7c5e42', '#96745a'], r()), along: true });
}

// ── 月台上的東西 ──
export const PLATFORM_BENCHES = [-34.6, -28.4];
export const PLATFORM_BENCH_Z = 1.55;
export function plankBench(t: Parts, w = 2.3): void {
  t.wood.box(0, 0.44, 0, w, 0.07, 0.46, { color: '#b07a46', along: true });
  t.wood.box(0, 0.36, 0, w - 0.3, 0.1, 0.1, { color: '#7a5434', along: true });
  for (const s of [-1, 1]) { t.wood.box(s * (w / 2 - 0.28), 0.2, 0, 0.1, 0.42, 0.4, { color: '#6e4626', ao: 0.7 }); }
}
export function platform(t: Parts, lampsAt: Lamp[], plants: Plants, solid: Spot[], r: Rand): void {
  for (const x of PLATFORM_BENCHES) { t.at(x, TOWN_Y, PLATFORM_BENCH_Z, Math.PI); plankBench(t); for (const e of [-0.6, 0.6]) solid.push({ x: x + e, z: PLATFORM_BENCH_Z, r: 0.5 }); }
  // 站名牌、「縱貫線最高點」石碑
  t.at(-24.6, -0.55, -6.3, -0.32);
  for (const s of [-1, 1]) t.plain.box(s * 1.05, 1.5, 0, 0.1, 3, 0.1, { color: '#3a3d45', ao: 0.7 });
  t.plain.box(0, 2.3, 0, 2.5, 1.26, 0.08, { color: '#2a2c32' });
  t.label('board', 0, 2.3, 0.05, 2.42); t.in(0, 0, 0, Math.PI, () => t.label('board', 0, 2.3, 0.05, 2.42));
  t.at(-25.7, TOWN_Y, 2.8, -Math.PI / 2 - 0.35);
  t.stone.box(0, 0.14, 0, 1.6, 0.34, 1, { color: '#a8a296', ao: 0.8, top: '#c4beb0' });
  t.stone.box(0, 1.2, 0, 1.1, 1.85, 0.4, { color: '#d9d4c8', ao: 0.8 });
  t.stone.box(0, 2.18, 0, 1.26, 0.18, 0.54, { color: '#c4beb0', top: '#e0dbd0' });
  t.label('top', 0, 1.26, 0.21, 1.06);
  solid.push({ x: -25.7, z: 2.8, r: 0.85 });
  // 老式路燈（白色燈罩）
  for (const [x, z] of [[-46.8, -1.7], [-36.4, 5.6], [-30.2, 5.6], [-24.9, -2.1]] as const) {
    t.at(x, TOWN_Y, z, z > 0 ? Math.PI : 0);
    t.plain.cyl(0, 0, 0, 0.11, 0.08, 0.28, 8, DARK); t.plain.cyl(0, 0.28, 0, 0.045, 0.04, 2.75, 8, DARK);
    t.beam([0, 3, 0], [0, 3.06, 0.42], 0.05, 0.05, DARK);
    t.plain.cyl(0, 2.94, 0.42, 0.25, 0.07, 0.15, 12, '#f0ede4'); t.lamp.cyl(0, 2.83, 0.42, 0.08, 0.1, 0.12, 8, '#ffffff', 1, '#ffffff');
    const v = t.world(0, 2.7, 0.5); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.35 });
    solid.push({ x, z, r: 0.3 });
  }
  // 月台後面的木籬笆、盆栽、行李推車
  for (const [a, b] of [[-54, -49], [-35, -24.8]] as const) for (let x = a; x < b; x += 0.34) { t.at(x, TOWN_Y, 6.9); t.wood.box(0, 0.48, 0, 0.13, 0.96 + (Math.round(x * 3) % 2) * 0.06, 0.04, { color: '#d8cdb4', ao: 0.7 }); if (Math.round((x - a) / 0.34) % 6 === 0) for (const y of [0.3, 0.74]) t.wood.box(Math.min(1, (b - x) / 2), y, 0.05, Math.min(2.1, b - x), 0.08, 0.04, { color: '#c4b898', along: true }); }
  for (const x of [-34.2, -32.6, -27, -50.6]) { t.at(x, TOWN_Y, 6.2); pot(t, plants, 0, 0, 1.7, r); }
  t.at(-47.4, TOWN_Y, 3.6, 0.6);
  t.wood.box(0, 0.46, 0, 1.5, 0.07, 0.85, { color: '#a87a4c', along: true });
  for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) t.in(x, 0.2, z, 0, () => t.plain.cyl(0, -0.03, 0, 0.2, 0.2, 0.06, 12, '#3a3d45', 1, '#5a5d66'), Math.PI / 2);
  t.rod([0.72, 0.48, -0.3], [1, 1.05, -0.3], 0.03, DARK); t.rod([0.72, 0.48, 0.3], [1, 1.05, 0.3], 0.03, DARK); t.rod([1, 1.05, -0.3], [1, 1.05, 0.3], 0.03, DARK);
  t.wood.box(-0.3, 0.72, 0, 0.6, 0.45, 0.5, { color: '#c49a64' }); t.plain.box(0.32, 0.65, 0.05, 0.45, 0.32, 0.36, { color: '#8a3a2a' });
  solid.push({ x: -47.4, z: 3.6, r: 0.95 });
  // 空地上：號誌、舊枕木堆
  t.at(-21, -0.08, 3.5, 0.1);
  for (let k = 0; k < 3; k += 1) for (let i = 0; i < 4 - k; i += 1) t.wood.box(0, 0.12 + k * 0.21, -0.45 + i * 0.3 + k * 0.15, 2.1, 0.19, 0.25, { color: pick(['#6e5240', '#7c5f4a', '#5f4636'], r()), along: true, ao: 0.7 });
  solid.push({ x: -21.5, z: 3.5, r: 0.8 }, { x: -20.5, z: 3.5, r: 0.8 });
  t.at(-23.2, -0.3, -6.4);
  t.plain.box(0, 1.9, 0, 0.13, 3.8, 0.13, { color: '#e8e4da', ao: 0.7 });
  t.in(0, 3.4, 0.1, 0, () => { t.plain.box(-0.62, 0, 0, 1.25, 0.22, 0.04, { color: '#c8322a' }); t.plain.box(-0.98, 0, 0.005, 0.14, 0.22, 0.045, { color: '#ffffff' }); }, 0, 0.5);
}

// ── 隧道 ──
export const BULBS = [2.9, 8, 13.1].map((d) => ({ x: TUN.x0 + d, y: 3.35, z: TUN.z + TUN.half - 0.32 }));
export function tunnel(t: Parts, tube: { brick: Geo; stone: Geo; floor: Geo }, lampsAt: Lamp[], r: Rand): void {
  const len = TUN.x1 - TUN.x0;
  const light = (d: number) => 0.17 + 0.8 * Math.max(Math.exp(-d * 0.55), Math.exp(-(len - d) * 0.42));
  lining(tube.brick, tube.stone, TUN, len, (d) => ({ x: TUN.x0 + d, y: 0, z: TUN.z, tx: 1, tz: 0 }), light, 4.05);
  // 走的那半邊鋪石板，中間一排欄杆
  const [a, b] = [-1.98, TUN.z + TUN.half];
  for (let d = 0; d < len; d += 1) {
    const l = [light(d), light(d + 1)] as const;
    const x = TUN.x0 + d;
    for (let k = 0; k < 3; k += 1) { const [p, q] = [a + ((b - a) * k) / 3, a + ((b - a) * (k + 1)) / 3]; const g = 0.92 + r() * 0.12; tube.floor.quad([[x, -0.02, q], [x + 1, -0.02, q], [x + 1, -0.02, p], [x, -0.02, p]], [[x * 0.5, q * 0.5], [x * 0.5 + 0.5, q * 0.5], [x * 0.5 + 0.5, p * 0.5], [x * 0.5, p * 0.5]], ['#d8d0c0'], [l[0] * g, l[1] * g, l[1] * g, l[0] * g], [0, 1, 0], true); }
    tube.floor.quad([[x, -0.5, a], [x, -0.02, a], [x + 1, -0.02, a], [x + 1, -0.5, a]].reverse() as [V3, V3, V3, V3], [[0, 0], [0.5, 0], [0.5, 0.2], [0, 0.2]], ['#a89f8f'], [l[1] * 0.8, l[1] * 0.8, l[0] * 0.8, l[0] * 0.8], [0, 0, -1], true);
    tube.floor.quad([[x, -0.45, a], [x + 1, -0.45, a], [x + 1, -0.45, TUN.z - TUN.half], [x, -0.45, TUN.z - TUN.half]], [[0, 0], [0.5, 0], [0.5, 2], [0, 2]], ['#7a7266'], [l[0], l[1], l[1], l[0]], [0, 1, 0], true);
  }
  t.at(0, 0, 0);
  for (let x = TUN.x0 + 0.4; x < TUN.x1; x += 1.9) { t.plain.box(x, 0.46, -1.86, 0.06, 0.96, 0.06, { color: '#6a5a4a', ao: 0.7 }); }
  for (const y of [0.52, 0.92]) t.plain.box((TUN.x0 + TUN.x1) / 2, y, -1.86, len - 0.6, 0.045, 0.045, { color: '#8a7662' });
  for (const q of BULBS) {
    t.at(q.x, q.y, q.z);
    t.plain.box(0, 0.1, 0.2, 0.16, 0.2, 0.3, { color: '#3a3d45' }); t.plain.cyl(0, 0.02, 0, 0.17, 0.06, 0.1, 10, '#4a5a50'); t.lamp.cyl(0, -0.1, 0, 0.07, 0.09, 0.13, 8, '#ffffff', 1, '#ffffff');
    lampsAt.push({ x: q.x, y: q.y - 0.25, z: q.z - 0.35, r: 1.15 });
  }
  // 兩頭的洞口；左右牆寬到山坡蓋住為止
  t.at(TUN.x0 - 0.3, 0, TUN.z, -Math.PI / 2);
  portal(t.brick, t.stone, { ...TUN, left: -11.4, right: 11, high: 7.4 });
  t.at(TUN.x1 + 0.3, 0, TUN.z, Math.PI / 2);
  portal(t.brick, t.stone, { ...TUN, left: -11.6, right: 12.4, high: 7.4 });
}

// ── 龍騰斷橋 ──
const TOPS = [6, 6, 5.2, 1.1, 4.7];
const HALF = 1.15;
const DEEP = 1.85;
export const groundUnder = (u: number, v = 0) => { const q = bridgeAt(u, v); return landAt(q.x, q.z); };
export function brokenBridge(t: Parts, r: Rand): void {
  t.at(AXIS.x, 0, AXIS.z, BRIDGE_RY);
  const R = (PIERS[1]! - PIERS[0]! - HALF * 2) / 2;
  const shapes = PIERS.map((x, i): PierShape => {
    const top = TOPS[i]!;
    const g = Math.min(...[-1.6, 0, 1.6].flatMap((a) => [-2, 0, 2].map((b) => groundUnder(x + a, b))));
    const spring = i === 3 ? 1.1 : top - 3.7;
    return { x, bottom: g - 1, foot: Math.max(g, groundUnder(x, 0)) + 0.55, spring, top, half: HALF, deep: DEEP, bands: i === 3 ? [-4.2] : [spring - 0.2, spring - 5.4], ...(i === 3 ? { broken: { jag: 1.7, seed: 921 } } : {}) };
  });
  shapes.forEach((p, i) => { pier(t.brick, t.stone, p); if (i !== 3) crown(t.brick, i < 2 ? null : t.stone, p); });
  const span = (c: number, i: number): ArchShape => ({ c, r: R, spring: shapes[i]!.spring, top: shapes[i]!.top, deep: DEEP });
  const between = (i: number) => PIERS[i]! + HALF + R;
  // 北端還在的兩個拱、貼著山壁的橋台
  arch(t.brick, t.stone, span(between(0), 0));
  const first = PIERS[0]! - HALF - R;
  arch(t.brick, t.stone, span(first, 0));
  const wall = first - R;
  const low = Math.min(groundUnder(wall), groundUnder(wall, 2), groundUnder(wall, -2)) - 1;
  for (const f of [1, -1] as const) panel(t.brick, wall - 3.4, wall, () => low, () => 6, DEEP * f, f);
  panel(t.brick, -DEEP, DEEP, () => low, () => shapes[0]!.spring, 0, 1);
  // 橋台露在拱下面的那一面
  t.in(wall, 0, 0, Math.PI / 2, () => panel(t.brick, -DEEP, DEEP, () => low, () => shapes[0]!.spring, 0, 1));
  t.brick.quad([[wall - 3.4, 6, DEEP], [wall, 6, DEEP], [wall, 6, -DEEP], [wall - 3.4, 6, -DEEP]], [[0, 0], [1.7, 0], [1.7, 1.8], [0, 1.8]], ['#e8dcd4'], [1]);
  for (const f of [1, -1]) t.stone.box(wall - 1.7, 5.98, f * (DEEP - 0.12), 3.4, 0.26, 0.5, { color: '#d9d2c4', top: '#e8e2d5' });
  rubble(t.brick, [wall - 6.6, wall - 3.4, -DEEP, DEEP], [0.4, 0.53], () => low, (x) => { const k = (x - wall + 6.6) / 3.2; return Math.round((6 * k ** 0.7 - 2.6 * (1 - k) + (r() - 0.5) * 0.7) * 8) / 8; });
  // 斷掉的拱腳
  stub(t.brick, span(between(1), 1), 1, 0.4, 31);
  stub(t.brick, span(between(1), 2), -1, 0.31, 32);
  stub(t.brick, span(between(2), 2), 1, 0.43, 33);
  stub(t.brick, span(between(3), 4), -1, 0.36, 34);
  stub(t.brick, span(PIERS[4]! + HALF + R, 4), 1, 0.33, 35);
  // 散在谷底的磚塊
  for (let i = 0; i < 34; i += 1) {
    const [u, v] = [5 + r() * 9, (r() - 0.5) * 9];
    if (Math.abs(u - PIERS[3]!) < 2.4 && Math.abs(v) < 2.8) continue;
    const k = 0.25 + r() ** 2 * 0.8;
    t.in(u, groundUnder(u, v) + k * 0.2, v, r() * 3, () => t.brick.box(0, 0, 0, k * 1.5, k, k * 1.1, { color: pick(['#e8dcd4', '#d8c8be', '#f0e6e0'], r()), ao: 0.7 }), (r() - 0.5) * 0.9, (r() - 0.5) * 0.7);
  }
}
// 斷橋的投射燈：每座橋墩腳下兩邊各一盞
export const PIER_LIGHTS: Wash[] = [...PIERS, PIERS[0]! - 7.4].flatMap((u, i) => ([[0.4, 5.2, 13, 2.1], [-0.4, -4.6, 10.5, 1.3]] as const).map(([du, v, rr, k]) => { const q = bridgeAt(u + du, v); return { x: q.x, y: Math.max(groundUnder(u + du, v) + 1.4, -4.2), z: q.z, r: rr + 1.5, k: i === 3 ? k * 0.7 : k }; }));
// 長在橋墩頂上的草和小樹
export function crownPlants(p: Plants, r: Rand): void {
  PIERS.forEach((u, i) => {
    for (let k = 0; k < 7; k += 1) { const q = bridgeAt(u + (r() - 0.5) * 2, (r() - 0.5) * 3.2); tuft(k % 2 ? p.fern : p.grass, r, q.x, TOPS[i]! - (i === 3 ? 0.7 : -0.2), q.z, 0.8 + r() * 0.5, 0.5 + r() * 0.5, '#ffffff', 3); }
    const q = bridgeAt(u + (r() - 0.5), (r() - 0.5) * 2);
    if (i !== 2) blob(p.green, { x: q.x, y: TOPS[i]! + 0.45, z: q.z, rx: 0.7, ry: 0.5, n: 12, size: 0.8, tones: ['#ffffff', '#eaffd8'] }, r, 0.4);
  });
}

// ── 鐵橋（斷橋後面的那座）：混凝土橋墩、鋼板梁、中間一段桁架 ──
export function ironBridge(t: Parts, lampsAt: Lamp[], r: Rand): void {
  const o = bridgeAt(0, IRON_V);
  t.at(o.x, 0, o.z, BRIDGE_RY);
  const [U0, U1] = [-19, 28.5];
  const [STEEL, LIGHT, DEEPC] = ['#5a6b63', '#74867c', '#46544e'];
  const top = TRACK_Y + 0.02;
  for (const v of [-1.02, 1.02]) {
    t.plain.box((U0 + U1) / 2, top - 0.62, v, U1 - U0, 0.95, 0.1, { color: STEEL, ao: 0.75 });
    for (const y of [top - 0.12, top - 1.1]) t.plain.box((U0 + U1) / 2, y, v, U1 - U0, 0.08, 0.42, { color: LIGHT, ao: 0.7 });
    for (let u = U0; u < U1; u += 1.35) t.plain.box(u, top - 0.62, v * 1.09, 0.07, 0.9, 0.12, { color: DEEPC });
  }
  for (let u = U0 + 0.5; u < U1; u += 2.7) t.plain.box(u, top - 0.55, 0, 0.14, 0.7, 2, { color: DEEPC });
  // 兩邊的木頭步道和欄杆；停車看斷橋的那一段鋪滿木板
  for (let u = U0; u < U1; u += 0.34) for (const s of [-1, 1]) t.wood.box(u + 0.17, top + 0.1, s * 1.72, 0.31, 0.06, 1.24, { color: pick(['#8a6a4a', '#7c5e42', '#96745a', '#846246'], r()), noBottom: false });
  for (let u = 7.4; u < 16.8; u += 0.34) t.wood.box(u, top + 0.115, 0, 0.31, 0.06, 0.7, { color: pick(['#9a7650', '#8c6a48'], r()) });
  for (const s of [-1, 1]) {
    for (let u = U0; u <= U1; u += 1.7) t.plain.box(u, top + 0.6, s * 2.28, 0.07, 1.05, 0.07, { color: LIGHT, ao: 0.8 });
    for (const y of [0.62, 1.1]) t.plain.box((U0 + U1) / 2, top + y, s * 2.28, U1 - U0, 0.05, 0.06, { color: LIGHT });
  }
  // 桁架
  const [a, b, h, w, n] = [-13, 3.4, 4.2, 2.42, 6];
  const y0 = top - 0.1;
  const step = (b - a) / n;
  for (const s of [-1, 1]) {
    const v = s * w;
    t.beam([a, y0, v], [b, y0, v], 0.24, 0.34, STEEL);
    t.beam([a + step, y0 + h, v], [b - step, y0 + h, v], 0.24, 0.32, LIGHT);
    t.beam([a, y0, v], [a + step, y0 + h, v], 0.24, 0.28, LIGHT); t.beam([b, y0, v], [b - step, y0 + h, v], 0.24, 0.28, LIGHT);
    for (let k = 1; k < n; k += 1) {
      t.beam([a + k * step, y0, v], [a + k * step, y0 + h, v], 0.15, 0.15, STEEL);
      if (k < n - 1) { const [p, q] = k < n / 2 ? [y0 + h, y0] : [y0, y0 + h]; t.beam([a + k * step, p, v], [a + (k + 1) * step, q, v], 0.13, 0.15, DEEPC); }
      for (const y of [y0, y0 + h]) t.plain.box(a + k * step, y, v * 1.02, 0.6, 0.5, 0.1, { color: LIGHT });
    }
  }
  for (let k = 1; k < n; k += 1) t.beam([a + k * step, y0 + h, -w], [a + k * step, y0 + h, w], 0.16, 0.2, STEEL);
  for (let k = 1; k < n - 1; k += 1) t.beam([a + k * step, y0 + h, k % 2 ? -w : w], [a + (k + 1) * step, y0 + h, k % 2 ? w : -w], 0.09, 0.1, DEEPC);
  // 混凝土橋墩
  for (const u of [-13.4, 3.8, 19]) {
    const g = Math.min(groundUnder(u, IRON_V - 2), groundUnder(u, IRON_V + 2)) - 0.8;
    const H = top - 1.16 - g;
    const N = 6;
    for (let k = 0; k < N; k += 1) { const f = (k + 0.5) / N; t.concrete.box(u, g + H * f, 0, 2.5 - f * 0.9, H / N + 0.01, 5 - f * 1.5, { color: ['#c4beb2', '#cec8bc'][k % 2]!, ao: 0.92, noBottom: true }); }
    t.concrete.box(u, top - 1.32, 0, 2, 0.34, 3.9, { color: '#d8d2c6' });
  }
  // 兩頭的橋台
  for (const [u, s] of [[U0 - 0.6, -1], [U1 + 0.6, 1]] as const) t.concrete.box(u, top - 2.6, 0, 1.8, 5, 5.4, { color: '#c4beb2', ao: 0.7 + s * 0 });
  // 欄杆上的小燈
  for (let u = U0 + 1; u < U1; u += 4.25) for (const s of [-1, 1]) { t.lamp.cyl(u, top + 1.14, s * 2.28, 0.07, 0.085, 0.15, 7, '#ffffff', 1, '#ffffff'); if (s > 0 && Math.round(u) % 2 === 0) { const v = t.world(u, top + 1.2, s * 1.9); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 0.8 }); } }
}

// ── 出隧道之後：山谷那邊的木欄杆、油桐樹下的長椅、觀景台 ──
export const TUNG_SEAT = { s: SP.tung, lat: 2.75 };
export const DECK_SEAT = { s: LENGTH - 4.4, lat: 1.45 };
const POST = '#7a5a3c';
export function trail(t: Parts, lampsAt: Lamp[], solid: Spot[], r: Rand): void {
  // 欄杆：左邊是山谷
  for (let s = SP.out + 3.4; s < SP.deck - 0.6; s += 1.5) {
    const at = (q: number): V3 => { const p = toWorld(q, -halfWidth(q) + 0.12); return [p.x, heightAt(q), p.z]; };
    const [a, b] = [at(s), at(Math.min(SP.deck, s + 1.5))];
    t.at(a[0], a[1], a[2]);
    t.wood.cyl(0, -0.4, 0, 0.065, 0.06, 1.28, 7, POST, 0.8, '#a88660');
    t.at(0, 0, 0);
    for (const y of [0.4, 0.74]) t.rod([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.038, '#94704c', t.wood);
  }
  // 油桐樹下的長椅
  { const q = t.stand(TUNG_SEAT.s, TUNG_SEAT.lat, undefined, Math.PI / 2); plankBench(t, 2.3); const f = frameAt(TUNG_SEAT.s); for (const e of [-0.6, 0.6]) solid.push({ x: q.x + f.tx * e, z: q.z + f.tz * e, r: 0.5 }); }
  // 步道燈
  for (const [s, lat] of [[SP.out + 5.5, 1.95], [SP.tung - 4.4, 2.05], [SP.tung + 5.4, -1.95]] as const) {
    const q = t.stand(s, lat);
    t.wood.box(0, 0.5, 0, 0.15, 1.05, 0.15, { color: '#6a4c32', ao: 0.7 }); t.lamp.box(0, 1.14, 0, 0.17, 0.2, 0.17, { color: '#ffffff' }); t.wood.box(0, 1.28, 0, 0.27, 0.06, 0.27, { color: '#5a3e26' });
    lampsAt.push({ x: q.x, y: heightAt(s) + 1.25, z: q.z, r: 1.2 }); solid.push({ ...q, r: 0.32 });
  }
  // ── 觀景台：木頭地板、欄杆、底下的木柱 ──
  const [s0, s1] = [SP.deck - 1.1, LENGTH];
  const wide = (s: number) => halfWidth(Math.min(LENGTH - 0.2, s)) + 0.12;
  t.at(0, 0, 0);
  const N = Math.round((s1 - s0) / 0.29);
  const edge = (s: number, side: number, y: number): V3 => { const q = toWorld(s, side * wide(s)); return [q.x, heightAt(s) + y, q.z]; };
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [s0 + ((s1 - s0) * i) / N, s0 + ((s1 - s0) * (i + 0.93)) / N];
    const [p, q, u, v] = [edge(a, -1, 0), edge(b, -1, 0), edge(b, 1, 0), edge(a, 1, 0)];
    const tone = pick(['#c08c58', '#b27f4e', '#cc9a66', '#a87646'], r());
    const w = Math.hypot(p[0] - v[0], p[2] - v[2]) * 1.2;
    const o = r();
    t.wood.quad([p, v, u, q], [[o, 0], [o, w], [o + 0.3, w], [o + 0.3, 0]], [tone], [1], [0, 1, 0]);
    t.wood.quad([[q[0], q[1] - 0.09, q[2]], [u[0], u[1] - 0.09, u[2]], [v[0], v[1] - 0.09, v[2]], [p[0], p[1] - 0.09, p[2]]], [[o, 0], [o, w], [o + 0.3, w], [o + 0.3, 0]], [tone], [0.5]);
  }
  for (const side of [-1, 1]) {
    let last: V3 | null = null;
    const M = Math.round((s1 - s0) / 1.35);
    for (let i = 0; i <= M; i += 1) {
      const s = s0 + ((s1 - s0) * i) / M;
      const p = edge(s, side, 0);
      t.in(p[0], p[1], p[2], 0, () => { t.wood.box(0, 0.45, 0, 0.12, 1.12, 0.12, { color: '#7a5634', ao: 0.8 }); });
      if (last) { const l = last; for (const [y, w, h, c] of [[1, 0.15, 0.07, '#b07a46'], [0.62, 0.05, 0.06, '#8a6038'], [0.3, 0.05, 0.06, '#8a6038'], [-0.16, 0.12, 0.26, '#7a5634']] as const) t.beam([l[0], l[1] + y, l[2]], [p[0], p[1] + y, p[2]], w, h, c, t.wood); }
      last = p;
      if (i % 2 === 0) { const g = landAt(p[0], p[2]); if (g < p[1] - 0.6) { t.wood.cyl(p[0], g - 0.6, p[2], 0.17, 0.15, p[1] - g + 0.4, 8, '#7a5a3e', 0.7); if (p[1] - g > 3) { const c = edge(s, -side, -0.4); t.beam([p[0], g + 1, p[2]], [c[0], c[1], c[2]], 0.1, 0.12, '#6a4c32', t.wood); } } }
    }
  }
  { const [a, b] = [edge(s1, -1, 0), edge(s1, 1, 0)]; for (const [y, w, h, c] of [[1, 0.15, 0.07, '#b07a46'], [0.62, 0.05, 0.06, '#8a6038'], [0.3, 0.05, 0.06, '#8a6038'], [-0.16, 0.12, 0.26, '#7a5634']] as const) t.beam([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], w, h, c, t.wood); for (const k of [0.33, 0.67]) t.wood.box(a[0] + (b[0] - a[0]) * k, a[1] + 0.45, a[2] + (b[2] - a[2]) * k, 0.1, 1.05, 0.1, { color: '#7a5634' }); }
  // 欄杆角落的燈
  for (const [s, side] of [[s1, -1], [s1, 1], [s1 - 5.4, -1], [s1 - 5.4, 1], [s0, -1]] as const) {
    const p = edge(s, side, 1.04);
    t.at(p[0], p[1], p[2]);
    t.lamp.box(0, 0.13, 0, 0.17, 0.2, 0.17, { color: '#ffffff' }); t.wood.box(0, 0.27, 0, 0.27, 0.06, 0.27, { color: '#5a3e26' });
    lampsAt.push({ x: p[0], y: p[1] + 0.2, z: p[2], r: 1 });
  }
  { const q = t.stand(DECK_SEAT.s, DECK_SEAT.lat, undefined, Math.PI); plankBench(t, 2.3); const f = frameAt(DECK_SEAT.s); for (const e of [-0.6, 0.6]) solid.push({ x: q.x - f.tz * e, z: q.z + f.tx * e, r: 0.42 }); }
  // 「龍騰斷橋」木牌
  { const q = t.stand(SP.deck - 2.1, 2.65, undefined, -0.3); for (const x of [-0.72, 0.72]) t.wood.box(x, 0.85, -0.09, 0.11, 1.75, 0.11, { color: '#5a3e26', ao: 0.7 }); t.wood.box(0, 1.42, 0, 1.95, 0.86, 0.08, { color: '#8a5a32', along: true }); t.label('bridge', 0, 1.42, 0.05, 1.86); solid.push({ ...q, r: 0.75 }); }
}

// ── 鐵道自行車：車頭朝 +z，y = 0 是軌頂 ──
export const BIKE_SEATS = [-0.33, 0.33].map((x): V3 => [x, 0.72, -0.12]);
export const BIKE_COLORS = ['#e8402e', '#f6c945', '#2f8fd8'];
export function bike(t: Parts, color: string): void {
  t.at(0, 0, 0);
  const frame = '#3a3d45';
  for (const x of [-0.52, 0.52]) {
    t.plain.box(x, 0.32, 0, 0.09, 0.1, 2.1, { color: frame });
    for (const z of [-0.74, 0.74]) t.in(x * 0.98, 0.17, z, 0, () => { t.plain.cyl(0, -0.05, 0, 0.17, 0.17, 0.1, 16, '#5a5d66', 1, '#9aa0a8'); t.plain.cyl(0, x > 0 ? 0.05 : -0.09, 0, 0.21, 0.21, 0.04, 16, '#3a3d45', 1, '#7a7d86'); }, 0, Math.PI / 2);
  }
  for (const z of [-0.95, -0.35, 0.55, 1]) t.plain.box(0, 0.32, z, 1.1, 0.09, 0.09, { color: frame });
  t.wood.box(0, 0.39, 0.55, 1.05, 0.04, 0.85, { color: '#a87a4c' });
  // 兩張椅子
  for (const x of [-0.33, 0.33]) {
    t.plain.box(x, 0.66, -0.12, 0.44, 0.09, 0.42, { color, ao: 0.85 }); t.plain.box(x, 0.94, -0.36, 0.42, 0.46, 0.07, { color });
    t.plain.box(x, 0.5, -0.12, 0.09, 0.3, 0.09, { color: frame });
    t.plain.box(x, 0.56, 0.42, 0.07, 0.36, 0.07, { color: frame });
    t.rod([x, 0.7, 0.45], [x, 0.98, 0.36], 0.022, frame); t.rod([x - 0.17, 0.98, 0.36], [x + 0.17, 0.98, 0.36], 0.024, '#15171f');
  }
  // 前面的車燈板、後面的反光片
  t.plain.box(0, 0.5, 1.03, 0.9, 0.28, 0.06, { color }); t.plain.box(0, 0.5, 1.065, 0.8, 0.05, 0.01, { color: '#ffffff' });
  for (const x of [-0.38, 0.38]) t.plain.box(x, 0.46, -1.02, 0.14, 0.1, 0.03, { color: '#c8322a' });
  t.lamp.cyl(0, 0.6, 1.02, 0.08, 0.08, 0.12, 9, '#ffffff', 1, '#ffffff');
  // 棚子：高高的，看得到前面
  // 只用前面兩根管子撐，後面懸空：柱子在人後面的話，轉頭看斷橋時會擋在臉旁邊
  for (const x of [-0.68, 0.68]) {
    t.plain.box(x, 0.36, 0.52, 0.22, 0.05, 0.05, { color: frame });
    t.rod([x, 0.34, 0.52], [x, 2.7, 0.52], 0.026, '#c8ccd2');
    t.rod([x, 2.12, 0.52], [x, 2.7, -0.1], 0.02, '#c8ccd2');
    t.rod([x, 2.7, 0.56], [x, 2.7, -0.76], 0.022, '#c8ccd2');
  }
  for (const z of [0.52, -0.72]) t.rod([-0.68, 2.7, z], [0.68, 2.7, z], 0.02, '#c8ccd2');
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const at = (k: number): [number, number] => { const a = (k / n) * 2 - 1; return [a * 0.76, 2.72 + 0.14 * (1 - a * a)]; };
    const [[xa, ya], [xb, yb]] = [at(i), at(i + 1)];
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    t.plain.quad([[xa, ya, 0.6], [xb, yb, 0.6], [xb, yb, -0.8], [xa, ya, -0.8]], uv, [i % 2 ? '#fff6e6' : color], [1]);
    t.plain.quad([[xb, yb - 0.02, 0.6], [xa, ya - 0.02, 0.6], [xa, ya - 0.02, -0.8], [xb, yb - 0.02, -0.8]], uv, [i % 2 ? '#e8dcc8' : color], [0.72]);
    for (const [z, f] of [[0.6, 1], [-0.8, -1]] as const) { const p: V3[] = [[xa, ya - 0.13, z], [xb, yb - 0.13, z], [xb, yb, z], [xa, ya, z]]; t.plain.quad(p as [V3, V3, V3, V3], uv, [color], [0.95], [0, 0, f]); t.plain.quad([...p].reverse() as [V3, V3, V3, V3], uv, [color], [0.75], [0, 0, -f]); }
  }
}
// 踏板（會轉）
export function pedals(g: Geo): void { for (const s of [-1, 1]) { g.box(s * 0.13, s * 0.1, 0, 0.12, 0.03, 0.09, { color: '#15171f' }); g.box(s * 0.05, s * 0.05, 0, 0.03, 0.12, 0.03, { color: '#9aa0a8' }); } }

// ── 樹 ──
const TUNG: readonly (readonly string[])[] = [['#ffffff', '#f0ffe0', '#e2f4d0'], ['#f4ffe4', '#dcf0c8', '#ffffff']];
const ACACIA: readonly (readonly string[])[] = [['#d8dca0', '#c8d090', '#e4e8b4'], ['#c4c88c', '#b4bc80', '#d4d8a0']];
const WILD: readonly (readonly string[])[] = [['#ffffff', '#ecffdc', '#d8ecc8'], ['#c4dcb8', '#b0cca8', '#d4e8c4'], ['#e8eec0', '#d8e4b0', '#f4f8d0']];
export type Kind = 'tung' | 'acacia' | 'wild';
export function tree(p: Plants, bloom: Geo, x: number, y: number, z: number, H: number, spread: number, kind: Kind, r: Rand, fine = 1): void {
  const lean = new Vector3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9);
  const fork = new Vector3(x, y + H * 0.45, z).add(lean);
  const bark = kind === 'tung' ? '#c4b6a6' : '#8a7866';
  limb(p.bark, new Vector3(x, y - 0.2, z), fork, 0.08 + H * 0.022, 0.06 + H * 0.014, bark);
  const tones = pick(kind === 'tung' ? TUNG : kind === 'acacia' ? ACACIA : WILD, r());
  const flower = BLOOM && kind === 'tung';
  const crownBlob = (cx: number, cy: number, cz: number, rx: number, ry: number, n: number) => {
    blob(p.green, { x: cx, y: cy, z: cz, rx, ry, n: Math.round((flower ? 0.8 : 1) * n * fine), size: 0.5 + spread * 0.33, tones }, r);
    // 花開在葉子外面、朝上的那一面
    if (flower) blob(bloom, { x: cx, y: cy + ry * 0.2, z: cz, rx: rx * 1.08, ry: ry * 1.05, n: Math.round(n * 0.95 * fine), size: 0.42 + spread * 0.2, tones: ['#ffffff', '#fffdf4', '#f4f6ea'] }, r, 0.82);
  };
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + r();
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.62, y + H * (0.62 + r() * 0.17), fork.z + Math.sin(a) * spread * 0.62);
    limb(p.bark, fork, q, 0.075, 0.035, bark);
    crownBlob(q.x, q.y + 0.1, q.z, spread * 0.56, spread * 0.34, 22);
  }
  crownBlob(fork.x, y + H * 0.92, fork.z, spread * 0.64, spread * 0.42, 26);
}
// 落花：每一朵的位置
export const fallen: { x: number; y: number; z: number; k: number }[] = [];
const yAt = (x: number, z: number) => meshAt(x, z, nearest(x, z));
// 哪裡不能長樹
export function clear(x: number, z: number, pad = 0): boolean {
  if (x > PLATFORM.x0 - 1 - pad && x < -20.5 && z > -6.6 - pad && z < 8 + pad) return false;
  if (Math.abs(x - STREET_X) < 13.5 + pad && z > 7 && z < 50) return false;
  if (inHill(x) && Math.abs(z - TUN.z) < 14) return true;
  if (Math.abs(x - (x < -8 ? TUN.x0 : TUN.x1)) < 1.6 && Math.abs(z - TUN.z) < 12) return false;
  const q = TRACK.nearest(x, z);
  if (q.dist < 3 + pad) return false;
  if (RIVER.nearest(x, z).dist < 3.2 + pad) return false;
  const [dx, dz] = [x - AXIS.x, z - AXIS.z];
  const [u, v] = [dx * 0.5766 + dz * 0.817, -dx * 0.817 + dz * 0.5766];
  if (u > -26 && u < 21 && Math.abs(v) < 4.4 + pad) return false;
  const n = nearest(x, z);
  return n.dist > halfWidth(n.s) + 0.8 + pad;
}
// 從隧道口、步道、觀景台看斷橋的那一片，還有斷橋和鐵橋中間：只長矮的
export function openView(x: number, z: number): boolean {
  const [dx, dz] = [x - AXIS.x, z - AXIS.z];
  const [u, v] = [dx * 0.5766 + dz * 0.817, -dx * 0.817 + dz * 0.5766];
  const n = nearest(x, z);
  if (v > -21 && v <= 2 && u > -24 && u < 30) return true;
  return v > 0 && v < 46 && u > -30 && u < 24 && n.lat < 0 && x > 0.5 && z < 24;
}
export function greenery(p: Plants, bloom: Geo, r: Rand, mobile: boolean): void {
  const taken: Spot[] = [];
  const free = (x: number, z: number, d: number) => taken.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + d);
  const plant = (x: number, z: number, H: number, k: number, kind: Kind, fine = 1) => { taken.push({ x, z, r: k * 0.62 }); tree(p, bloom, x, yAt(x, z), z, H, k, kind, r, fine); };
  // 指定的幾棵油桐：長椅旁的大樹、出隧道右手邊的山坡、老街
  { const q = toWorld(SP.tung + 3.5, 4.4); plant(q.x, q.z, 6.4, 3.1, 'tung', 1.3); }
  for (const [x, z, H, k] of [[5.4, 9.6, 6, 2.6], [8.6, 15.2, 6.4, 2.8], [3.6, 15.4, 6, 2.6], [11, 21.6, 5.6, 2.5], [6.2, 22, 6.6, 2.9], [15.4, 25.4, 6, 2.6], [22, 26.6, 5.6, 2.5], [-49.4, 34.6, 5.4, 2.4], [-52, 27.4, 6, 2.6], [-50.4, 15.6, 5.2, 2.2], [-32.6, 11.2, 5, 2.2], [-28.6, 13.6, 5.8, 2.5], [-24.6, 10.2, 5.4, 2.4], [-31, 20, 6, 2.6], [-31.6, 29.4, 6, 2.5]] as const) plant(x, z, H, k, 'tung', 1.1);
  // 山坡上一棵一棵的樹：近的
  for (let i = 0; i < (mobile ? 500 : 900) && taken.length < (mobile ? 95 : 150); i += 1) {
    const [x, z] = [-64 + r() * 100, -30 + r() * 72];
    const n = nearest(x, z);
    if (n.dist > 26 || !clear(x, z, 0.9) || openView(x, z)) continue;
    const near = n.dist < 12;
    if (!free(x, z, near ? 1.5 : 1.9)) continue;
    const kind: Kind = z < -5 ? (r() < 0.55 ? 'acacia' : r() < 0.6 ? 'tung' : 'wild') : r() < 0.78 ? 'tung' : 'wild';
    plant(x, z, 4.6 + r() * 2.6, 1.9 + r() * 0.9, kind, near ? 1 : 0.8);
  }
  // 遠一點的山坡：一團一團的樹冠
  const crowns = mobile ? 850 : 1500;
  for (let i = 0; i < crowns; i += 1) {
    const [x, z] = [-88 + r() * 196, -78 + r() * 152];
    if (!clear(x, z, 1.7) || openView(x, z)) continue;
    const d = nearest(x, z).dist;
    if (d < 9 || !free(x, z, 0.6)) continue;
    const valley = yAt(x, z) < -7;
    const k = (1.6 + r() * 1.6) * (d > 40 ? 1.35 : 1) * (valley ? 0.7 : 1);
    const y = yAt(x, z);
    const kind: Kind = z > 2 && x < 30 ? 'tung' : r() < 0.4 ? 'tung' : r() < 0.6 ? 'acacia' : 'wild';
    const tones = pick(kind === 'tung' ? TUNG : kind === 'acacia' ? ACACIA : WILD, r());
    const far = d > 34;
    blob(p.green, { x, y: y + k * 0.62, z, rx: k, ry: k * 0.84, n: far ? 10 : 15, size: k * 1.1, tones }, r, 0.6);
    if (r() < 0.45) blob(p.green, { x: x + (r() - 0.5) * k, y: y + k * 1.35, z: z + (r() - 0.5) * k, rx: k * 0.62, ry: k * 0.55, n: 8, size: k * 0.95, tones }, r, 0.5);
    if (BLOOM && kind === 'tung') blob(bloom, { x, y: y + k * 0.85, z, rx: k * 1.05, ry: k * 0.86, n: far ? 9 : 16, size: k * 0.62, tones: ['#ffffff', '#fffdf4', '#f4f6ea'] }, r, 0.85);
  }
  // 矮的：芒草、蕨、灌木
  for (let i = 0; i < (mobile ? 1000 : 2000); i += 1) {
    const s = (r() < 0.62 ? SP.out + r() * (LENGTH - SP.out) : r() * SP.in);
    const lat = (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.15 + r() ** 1.5 * 13);
    const q = toWorld(s, lat);
    if (!clear(q.x, q.z, -0.7) || (s < 58 && !clear(q.x, q.z, 0))) continue;
    const y = yAt(q.x, q.z) - 0.06;
    const d = Math.abs(lat) - halfWidth(s);
    // 看斷橋的那一邊只長矮矮的
    if (s > SP.out - 1 && lat < 0) { if (r() < 0.6) tuft(r() < 0.5 ? p.fern : p.grass, r, q.x, y, q.z, 0.7 + r() * 0.6, 0.16 + r() * 0.2, pick(['#ffffff', '#f0f4c8', '#dcecc0'], r()), 3); continue; }
    if (r() < 0.36) tuft(p.fern, r, q.x, y, q.z, 0.8 + r() * 0.7, 0.45 + r() * 0.45, pick(['#ffffff', '#e4f0d0', '#d0e0b8'], r()), 3);
    else tuft(p.grass, r, q.x, y, q.z, 0.6 + r() * 0.8, 0.2 + r() * 0.32 + Math.min(0.45, d * 0.06), pick(['#ffffff', '#f0f4c8', '#dcecc0'], r()), 3);
  }
  // 隧道口右邊的陡坡：草長得密一點
  for (let i = 0; i < (mobile ? 130 : 260); i += 1) {
    const [x, z] = [-24 + r() * 7.6, 2.4 + r() ** 1.2 * 9];
    const n = nearest(x, z);
    if (n.dist < halfWidth(n.s) + 0.1 || z < 2.4) continue;
    tuft(r() < 0.5 ? p.fern : p.grass, r, x, yAt(x, z) - 0.1, z, 0.9 + r() * 0.7, 0.3 + r() * 0.45, pick(['#ffffff', '#e4f0d0', '#dcecc0'], r()), 3);
  }
  // 山谷裡、橋下：灌木和草，鐵軌兩旁的草
  for (let i = 0; i < (mobile ? 420 : 900); i += 1) {
    const [x, z] = [2 + r() * 74, -40 + r() * 76];
    if (!clear(x, z, -0.6) || nearest(x, z).dist < halfWidth(nearest(x, z).s) + 1) continue;
    const y = yAt(x, z);
    const front = openView(x, z) && y > -5;
    if (front) tuft(p.grass, r, x, y - 0.06, z, 0.9 + r() * 0.8, 0.2 + r() * 0.22, pick(['#ffffff', '#f0f4c8', '#dcecc0'], r()), 3);
    else if (r() < 0.34) { const k = 0.6 + r() * 0.8; blob(p.green, { x, y: y + k * 0.4, z, rx: k, ry: k * 0.65, n: 9, size: k * 1.1, tones: pick(WILD, r()) }, r, 0.5); } else tuft(r() < 0.3 ? p.fern : p.grass, r, x, y - 0.06, z, 0.9 + r() * 1.1, 0.5 + r() * 0.6, pick(['#ffffff', '#f0f4c8', '#dcecc0'], r()), 3);
  }
  for (let i = 0; i < (mobile ? 220 : 480); i += 1) {
    const d = 12 + r() * (IRON.from - 12);
    const at = TRACK.at(d);
    const lat = (r() < 0.5 ? -1 : 1) * (2 + r() ** 1.4 * 4);
    const [x, z] = [at.x - at.tz * lat, at.z + at.tx * lat];
    if (inHill(x) || (x > -55 && x < -20 && z > -5) || nearest(x, z).dist < halfWidth(nearest(x, z).s) + 0.5) continue;
    tuft(r() < 0.35 ? p.fern : p.grass, r, x, yAt(x, z) - 0.06, z, 0.6 + r() * 0.7, 0.3 + r() * 0.45, pick(['#ffffff', '#f0f4c8', '#dcecc0'], r()), 3);
  }
  // 隧道口牆頂垂下來的草、樹籬
  for (const x of [TUN.x0 - 0.2, TUN.x1 + 0.2]) for (let z = -13; z < 10; z += 0.55) tuft(r() < 0.5 ? p.fern : p.grass, r, x + (r() - 0.5) * 0.4, 7.55, z, 0.9 + r() * 0.5, 0.45 + r() * 0.5, '#ffffff', 3);
  for (const [a, b, z] of [[-54, -49.6, 8.4], [-34.6, -25, 8.4]] as const) for (let x = a; x < b; x += 0.9) blob(p.green, { x, y: TOWN_Y + 0.55, z: z + (r() - 0.5) * 0.4, rx: 0.75, ry: 0.65, n: 13, size: 0.8, tones: ['#ffffff', '#e4f4d4'] }, r, 0.5);
  if (!BLOOM) return;
  // 落花：油桐樹下最多，步道上也有
  const drop = (x: number, z: number, y: number) => fallen.push({ x, y, z, k: 0.13 + r() * 0.07 });
  for (const q of taken.slice(0, 16)) for (let i = 0; i < (mobile ? 34 : 70); i += 1) { const [a, d] = [r() * 6.28, r() ** 0.7 * 3.4]; const [x, z] = [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d]; const n = nearest(x, z); if (n.s > SP.deck && n.dist < halfWidth(n.s)) continue; drop(x, z, n.dist < halfWidth(n.s) - 0.1 && n.s > SP.out ? heightAt(n.s) - 0.02 : Math.abs(x - STREET_X) < 8 && z > 12.6 && z < 47 ? TOWN_Y : yAt(x, z) + 0.05); }
  for (let i = 0; i < (mobile ? 420 : 950); i += 1) { const s = SP.out + 1 + r() * (LENGTH - SP.out - 2); const side = r() < 0.5 ? -1 : 1; const q = toWorld(s, side * halfWidth(s) * r() ** 0.6); drop(q.x, q.z, heightAt(s) + (s > SP.deck ? 0.012 : -0.02)); }
  for (let i = 0; i < (mobile ? 60 : 160); i += 1) { const s = 1 + r() * 21; const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (1.6 + r() * 4)); drop(q.x, q.z, TOWN_Y + 0.006); }
}

// ── 會飛的：白鷺鷥、蝴蝶（翅膀在 x 方向，材質會拍）──
export function egret(): Geo {
  const g = new Geo();
  g.box(0, 0, 0, 0.12, 0.12, 0.5, { color: '#ffffff' }); g.box(0, 0.07, 0.32, 0.06, 0.07, 0.26, { color: '#ffffff' }); g.box(0, 0.09, 0.5, 0.025, 0.025, 0.16, { color: '#e8b03a' }); g.box(0, -0.01, -0.4, 0.03, 0.03, 0.36, { color: '#3a3d45' });
  for (const s of [-1, 1]) for (const [a, b, w] of [[0.05, 0.45, 0.3], [0.45, 0.85, 0.2]] as const) { const p: V3[] = [[s * a, 0.04, 0.17], [s * b, 0.04, 0.15], [s * b, 0.04, 0.15 - w], [s * a, 0.04, -0.15]]; g.quad((s > 0 ? p : p.reverse()) as [V3, V3, V3, V3], [[0, 0], [1, 0], [1, 1], [0, 1]], [b > 0.8 ? '#eef2f6' : '#ffffff'], [1]); }
  return g;
}
export function butterfly(): Geo {
  const g = new Geo();
  g.box(0, 0, 0, 0.02, 0.02, 0.12, { color: '#2a2420' });
  for (const s of [-1, 1]) for (const [z0, z1, w] of [[0.01, 0.1, 0.12], [-0.08, 0.02, 0.09]] as const) { const p: V3[] = [[s * 0.01, 0, z0], [s * w, 0, z0], [s * w, 0, z1], [s * 0.01, 0, z1]]; g.quad((s > 0 ? p.reverse() : p) as [V3, V3, V3, V3], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]); }
  return g;
}
// 坐著的貓（朝 +z）
export function cat(g: Geo, [coat, dark, pale]: readonly [string, string, string]): void {
  g.cyl(0, 0, -0.03, 0.15, 0.14, 0.1, 10, coat, 0.75); g.cyl(0, 0.1, -0.02, 0.14, 0.085, 0.16, 10, coat, 1, coat);
  g.cyl(0, 0.02, 0.07, 0.07, 0.055, 0.2, 8, pale, 0.85, pale);
  g.cyl(0, 0.24, 0.04, 0.085, 0.12, 0.05, 12, coat); g.cyl(0, 0.29, 0.04, 0.12, 0.115, 0.06, 12, coat); g.cyl(0, 0.35, 0.04, 0.115, 0.06, 0.05, 12, coat, 1, dark);
  g.box(0, 0.285, 0.15, 0.08, 0.05, 0.03, { color: pale }); g.box(0, 0.3, 0.168, 0.02, 0.014, 0.01, { color: '#e08a8a' });
  for (const s of [-1, 1]) { g.box(s * 0.045, 0.02, 0.13, 0.055, 0.045, 0.08, { color: pale }); g.cyl(s * 0.07, 0.37, 0.03, 0.036, 0.004, 0.075, 5, dark); g.box(s * 0.052, 0.325, 0.146, 0.024, 0.034, 0.02, { color: '#2a2420' }); g.box(s * 0.13, 0.08, 0, 0.05, 0.1, 0.14, { color: dark }); }
  g.box(0.13, 0.03, -0.1, 0.07, 0.05, 0.14, { color: dark }); g.box(0.17, 0.03, 0.02, 0.05, 0.05, 0.16, { color: dark });
}
