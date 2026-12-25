// 平溪十分自己的東西：老街的水泥店屋（鐵窗、鐵皮雨遮、直式招牌、鐵捲門）、攤子上的吃的、天燈架、機車、電線杆、平交道、
// 平溪線的柴聯車、十分車站、靜安吊橋、河邊石階、礦車、觀瀑台、花生捲攤車、山上的樹。店名和招牌照 2D 地圖（pixel/shifen.ts、shifenArt.ts）。
import { Matrix4, Vector3, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp, type Plants } from '../build';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { BRIDGE, DECK, DECK_Y, FALLS, FRONT, LENGTH, REST, STEPS, STREET, WATER, frameAt, halfWidth, heightAt, landAt, nearest, onBridge, riverHalf, riverX, toWorld, TRACK, PORTAL, PORTAL2, inTunnel } from './shifenPath';

export type V3 = [number, number, number];
export type Rand = () => number;
export interface Spot { x: number; z: number; r: number }
const DARK = '#2b2d33';

// ── 貼圖 ──
// 水泥牆：雨水的髒痕、補過的一塊一塊
export const wallTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#eeebe4', 0, 0, 64, 64);
  for (let i = 0; i < 420; i += 1) px(c, pick(['#e2ded5', '#f6f4ee', '#d8d3c8', '#eae6dd'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 9; i += 1) { const x = Math.floor(r() * 62); const y = Math.floor(r() * 50); for (let k = 0; k < 14; k += 1) px(c, 'rgba(96,86,70,0.10)', x + (r() < 0.3 ? 1 : 0), y + k, 2, 1); }
  for (let i = 0; i < 4; i += 1) px(c, 'rgba(255,255,255,0.28)', Math.floor(r() * 50), Math.floor(r() * 54), 9, 6);
}, 311));
// 二丁掛：一小條一小條的磁磚
export const tileTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#c9c4ba', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 4; x += 1) px(c, pick(['#f2eee6', '#e8e3d9', '#fbf8f1', '#ddd7cb'], r()), x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 15, 6);
}, 312));
// 紅磚
export const brickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#c0b6aa', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) px(c, pick(['#efe6df', '#f8f1eb', '#dcd0c8', '#cfc2b8'], r()), x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 14, 6);
  for (let i = 0; i < 150; i += 1) px(c, pick(['#cfc4bb', '#ffffff'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 310));
// 鐵皮浪板：一條一條的凸起，有點生鏽
export const tinTexture = (): Texture => tile(paint(32, 64, (c, r) => {
  for (let x = 0; x < 32; x += 1) px(c, ['#ffffff', '#f2f2f2', '#d2d2d4', '#a8a8ac'][Math.floor((x % 8) / 2)]!, x, 0, 1, 64);
  for (let i = 0; i < 26; i += 1) px(c, 'rgba(150,84,44,0.3)', Math.floor(r() * 32), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1 + Math.floor(r() * 6));
  px(c, 'rgba(0,0,0,0.16)', 0, 63, 32, 1);
}, 313));
// 老街的水泥地：一塊一塊、有裂縫和污漬
export const slabTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d9d4c8', 0, 0, 64, 64);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#cbc5b8', '#e4e0d5', '#c2bbad', '#d2ccbf'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 3; i += 1) { let x = r() * 64; let y = r() * 64; for (let k = 0; k < 16; k += 1) { px(c, '#a39c8e', Math.floor(x) & 63, Math.floor(y) & 63); x += r() * 2 - 0.6; y += r() * 1.6 - 0.3; } }
  for (let i = 0; i < 7; i += 1) px(c, 'rgba(70,60,48,0.12)', Math.floor(r() * 56), Math.floor(r() * 58), 6, 4);
}, 314));
export const ballastTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a49c90', 0, 0, 64, 64);
  for (let i = 0; i < 620; i += 1) { const x = Math.floor(r() * 62); const y = Math.floor(r() * 62); const k = pick(['#c9c1b4', '#8e8679', '#b6ada0', '#d8d2c6', '#79726a'], r()); px(c, k, x, y, 2, 2); px(c, 'rgba(0,0,0,0.22)', x, y + 2, 2, 1); }
}, 315));
// 山上的草地、林地
export const hillTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#587a3f', 0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#4c6d38', '#456433'], ['#6b8e49', '#628544'], ['#7a9a52', '#6f9049'], ['#5d6b3c', '#536236']], r());
    for (let k = 0; k < 64; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 12 + 128) % 128, Math.floor(y + (r() + r() - 1) * 9 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 90; i += 1) px(c, pick(['#8f7a4c', '#9db565', '#7d6a42'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 316));
// 遠山：一團一團的樹冠
export const canopyTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f9a68', 0, 0, 128, 128);
  for (let i = 0; i < 330; i += 1) {
    const [x, y] = [Math.floor(r() * 128), Math.floor(r() * 128)];
    const w = 4 + Math.floor(r() * 7);
    const [lo, mid, hi] = pick([['#4f7a4e', '#6b9862', '#92bb7e'], ['#5a855a', '#7ba673', '#a3c88c'], ['#47704a', '#5f8c5a', '#83ad74']] as const, r());
    for (let k = 0; k < w; k += 1) { const h = Math.round(Math.sqrt(1 - ((k - w / 2) / (w / 2)) ** 2) * w * 0.6); px(c, lo, (x + k) & 127, y & 127, 1, 2); px(c, mid, (x + k) & 127, (y - h) & 127, 1, Math.max(1, h)); px(c, hi, (x + k) & 127, (y - h) & 127, 1, 1 + (h >> 2)); }
  }
}, 317));

// 窗戶：0 鋁窗、1 窗簾、2 有人住的（花瓶）、3 毛玻璃、4 店門的玻璃、5 火車的窗
const CELLS = 6;
export const windowTexture = (night: boolean): Texture => cutout(paint(32 * CELLS, 32, (c, r) => {
  const glass = night ? ['#ffe2a0', '#ffd98c', '#ffeab8', '#f6d79a', '#fff0c8', '#ffeec4'] : ['#7fa6b8', '#8fb2bf', '#86a9b6', '#b4c9cc', '#6d8f9c', '#4a6270'];
  for (let k = 0; k < CELLS; k += 1) {
    const x = k * 32;
    px(c, glass[k]!, x, 0, 32, 32);
    if (!night) { px(c, 'rgba(255,255,255,0.35)', x + 3, 3, 7, 3); px(c, 'rgba(255,255,255,0.22)', x + 3, 6, 4, 6); px(c, 'rgba(20,30,40,0.18)', x, 20, 32, 12); }
    if (k === 1) { px(c, night ? '#e8a45c' : '#c9b8a0', x, 0, 9, 32); px(c, night ? '#e8a45c' : '#c9b8a0', x + 23, 0, 9, 32); for (const q of [2, 6, 25, 29]) px(c, 'rgba(90,50,20,0.25)', x + q, 0, 1, 32); }
    if (k === 2) { px(c, night ? '#8a5a34' : '#54646a', x + 19, 18, 6, 9); px(c, '#5f8f4a', x + 17, 10, 10, 8); px(c, '#e8705a', x + 21, 9, 3, 3); }
    if (k === 3) for (let i = 0; i < 90; i += 1) px(c, 'rgba(255,255,255,0.25)', x + Math.floor(r() * 32), Math.floor(r() * 32), 1, 2);
    if (k === 4) { px(c, night ? '#c98a4a' : '#5a7078', x + 3, 20, 26, 2); for (let i = 0; i < 6; i += 1) px(c, pick(['#e8402e', '#f6c945', '#4f8fe0', '#f4efe2'], r()), x + 4 + i * 4, 15, 3, 5); }
    if (k === 5) { px(c, night ? '#f2cf8a' : '#38505e', x, 22, 32, 10); if (night) for (const q of [6, 20]) { px(c, '#8a6a48', x + q, 14, 6, 6); px(c, '#6a86a8', x + q - 1, 20, 8, 12); } continue; }
    // 鋁框、中間一根
    px(c, '#d2d6da', x, 0, 32, 2); px(c, '#b4b8be', x, 30, 32, 2);
    for (const q of [0, 15, 30]) { px(c, '#d2d6da', x + q, 0, 2, 32); px(c, '#8c9096', x + q + 1, 0, 1, 32); }
  }
}, 320));

// ── 字：一格一格排在同一張圖上 ──
interface Label { key: string; text: string; w: number; h: number; bg: string; fg: string; line?: string; size: number; tall?: boolean; sub?: string }
const LABELS: Label[] = [
  { key: 'lantern', text: '天燈', w: 224, h: 48, bg: '#c8102e', fg: '#ffe08a', line: '#ffe08a', size: 38 },
  { key: 'wing', text: '雞翅包飯', w: 224, h: 48, bg: '#f6c945', fg: '#b0201a', line: '#b0201a', size: 37 },
  { key: 'sausage', text: '烤香腸', w: 224, h: 48, bg: '#fbfaf6', fg: '#c8102e', line: '#2a7a46', size: 38 },
  { key: 'souvenir', text: '老街', w: 224, h: 48, bg: '#1f3a5a', fg: '#ffffff', size: 38 },
  { key: 'lantern2', text: '放天燈', w: 224, h: 48, bg: '#d8382a', fg: '#ffffff', line: '#ffe08a', size: 38 },
  { key: 'tea', text: '茶', w: 224, h: 48, bg: '#4a3020', fg: '#f4e2b8', line: '#c9a86a', size: 38 },
  { key: 'wish', text: '許願天燈', w: 224, h: 48, bg: '#c8102e', fg: '#fff6d8', line: '#ffe08a', size: 37 },
  { key: 'ice', text: '冰淇淋', w: 224, h: 48, bg: '#2a7a46', fg: '#fff6d8', line: '#fff6d8', size: 37 },
  { key: 'inn', text: '老街民宿', w: 224, h: 48, bg: '#d97a1a', fg: '#fff6d8', size: 36 },
  { key: 'paint', text: '天燈彩繪', w: 224, h: 48, bg: '#1f5fa8', fg: '#fff6d8', line: '#ffe08a', size: 37 },
  { key: 'snack', text: '古早味', w: 224, h: 48, bg: '#8a3aa8', fg: '#fff6d8', size: 38 },
  { key: 'cafe', text: '咖啡館', w: 224, h: 48, bg: '#3a2a20', fg: '#fff6d8', line: '#c8a070', size: 37 },
  { key: 'peanut', text: '花生捲冰淇淋', w: 256, h: 48, bg: '#e8a020', fg: '#fff8e4', line: '#8a4a1a', size: 36 },
  { key: 'station', text: '十分車站', w: 224, h: 48, bg: '#f8f6f0', fg: '#1f3a7a', line: '#2a4a8a', size: 37 },
  { key: 'bridge', text: '靜安吊橋', w: 224, h: 48, bg: '#e8e4da', fg: '#c8102e', size: 39 },
  { key: 'falls', text: '十分瀑布', w: 224, h: 48, bg: '#8a6038', fg: '#fbf3da', line: '#a6784a', size: 38 },
  { key: 'route', text: '平溪線', w: 128, h: 32, bg: '#1c2a3a', fg: '#ffd46a', size: 25 },
  { key: 'coal', text: '礦車', w: 96, h: 48, bg: '#f4e8cc', fg: '#4a3020', line: '#6a4a2a', size: 34 },
  { key: 'stop', text: '停看聽', w: 128, h: 40, bg: '#f6c945', fg: '#1c1c20', line: '#1c1c20', size: 30 },
  { key: 'board', text: '十分', w: 192, h: 96, bg: '#fbfaf6', fg: '#15171f', line: '#2a2e36', size: 46, sub: 'Shifen' },
  { key: 'vlantern', text: '天燈', w: 40, h: 128, bg: '#c8102e', fg: '#ffe08a', line: '#ffe08a', size: 32, tall: true },
  { key: 'vwing', text: '雞翅包飯', w: 40, h: 128, bg: '#f6c945', fg: '#b0201a', line: '#b0201a', size: 29, tall: true },
  { key: 'vsausage', text: '烤香腸', w: 40, h: 128, bg: '#fbfaf6', fg: '#c8102e', line: '#c8102e', size: 32, tall: true },
  { key: 'vlaunch', text: '放天燈', w: 40, h: 128, bg: '#d8382a', fg: '#ffffff', line: '#ffffff', size: 32, tall: true },
  { key: 'vtea', text: '茶', w: 40, h: 72, bg: '#4a3020', fg: '#f4e2b8', line: '#c9a86a', size: 32, tall: true },
  { key: 'vice', text: '冰品', w: 40, h: 96, bg: '#2a7a46', fg: '#ffffff', line: '#ffffff', size: 32, tall: true },
  { key: 'vinn', text: '民宿', w: 40, h: 96, bg: '#d97a1a', fg: '#ffffff', line: '#ffffff', size: 32, tall: true },
  { key: 'vsnack', text: '小吃', w: 40, h: 96, bg: '#8a3aa8', fg: '#ffffff', line: '#ffe08a', size: 32, tall: true },
  { key: 'vcafe', text: '咖啡', w: 40, h: 96, bg: '#3a2a20', fg: '#f4e2b8', line: '#c8a070', size: 32, tall: true },
  { key: 'stone', text: '十分瀑布', w: 40, h: 144, bg: '#8a857a', fg: '#c8102e', size: 33, tall: true },
];
const SHEET = 1024;
const spots = new Map<string, { x: number; y: number; w: number; h: number }>();
{
  let [x, y, row] = [0, 0, 0];
  for (const l of LABELS) {
    if (x + l.w > SHEET) { x = 0; y += row + 2; row = 0; }
    spots.set(l.key, { x, y, w: l.w, h: l.h });
    x += l.w + 2;
    row = Math.max(row, l.h);
  }
}
const SANS = '"Noto Sans TC", "PingFang TC", "Heiti TC", sans-serif';
export const signTexture = (): Texture => cutout(paint(SHEET, SHEET / 2, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const l of LABELS) {
    const q = spots.get(l.key)!;
    px(c, l.line ?? l.bg, q.x, q.y, q.w, q.h);
    if (l.line) px(c, l.bg, q.x + 3, q.y + 3, q.w - 6, q.h - 6);
    c.fillStyle = l.fg;
    c.font = `900 ${l.size}px ${SANS}`;
    const n = l.text.length;
    if (l.key === 'board') {
      c.fillText(l.text, q.x + q.w / 2, q.y + 30);
      c.font = `700 17px ${SANS}`;
      c.fillText(l.sub!, q.x + q.w / 2, q.y + 61);
      px(c, '#1f5fa8', q.x + 3, q.y + 72, q.w - 6, 21);
      c.fillStyle = '#ffffff';
      c.fillText('◂ 平溪', q.x + 48, q.y + 83);
      c.fillText('大華 ▸', q.x + q.w - 48, q.y + 83);
    } else if (l.tall) [...l.text].forEach((ch, i) => c.fillText(ch, q.x + q.w / 2, q.y + q.h / 2 + (i - (n - 1) / 2) * Math.min(l.size * 1.16, (q.h - 8) / n) + 1));
    else { const gap = Math.min(l.size * 1.25, (q.w - 14) / n); [...l.text].forEach((ch, i) => c.fillText(ch, q.x + q.w / 2 + (i - (n - 1) / 2) * gap, q.y + q.h / 2 + 2)); }
  }
}, 1));

// ── 一起移動的一組網格 ──
export interface Hung { m: Matrix4; pair: number; word: number; swing: number; lit: number }
export class Town {
  wall = new Geo(0.4);
  tile = new Geo(0.9);
  brick = new Geo(0.55);
  tin = new Geo(0.9);
  wood = new Geo(1.5);
  stone = new Geo(0.62);
  plain = new Geo();
  glass = new Geo();
  sign = new Geo();
  lamp = new Geo();
  // 店裡面：自己有光（晚上亮）
  inside = new Geo();
  readonly all = { wall: this.wall, tile: this.tile, brick: this.brick, tin: this.tin, wood: this.wood, stone: this.stone, plain: this.plain, glass: this.glass, sign: this.sign, lamp: this.lamp, inside: this.inside };
  hung: Hung[] = [];
  m = new Matrix4();
  private sync(): this { for (const g of Object.values(this.all)) g.m.copy(this.m); return this; }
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
  // 站在路上 (s, lat)，面向起點；turn 再轉
  stand(s: number, lat: number, y = heightAt(s), turn = 0): { x: number; z: number } {
    const f = frameAt(s);
    const q = toWorld(s, lat);
    this.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn);
    return q;
  }
  rod(a: V3, b: V3, r: number, color: string, g: Geo = this.plain, n = 5): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    this.in(a[0], a[1], a[2], Math.atan2(d.x, d.z), () => g.cyl(0, 0, 0, r, r, len, n, color), Math.acos(Math.min(1, Math.max(-1, d.y / len))));
  }
  label(key: string, x: number, y: number, z: number, w: number, shade = 1): number {
    const q = spots.get(key)!;
    const h = (w * q.h) / q.w;
    const [u0, u1, v0, v1] = [q.x / SHEET, (q.x + q.w) / SHEET, 1 - (q.y + q.h) / (SHEET / 2), 1 - q.y / (SHEET / 2)];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [shade]);
    return h;
  }
  // 往街上伸出去的直招牌（兩面都有字）
  blade(key: string, x: number, y: number, z: number, h: number): void {
    const q = spots.get(key)!;
    const w = (h * q.w) / q.h;
    this.plain.box(x, y, z + 0.16 + w / 2, 0.1, h + 0.05, w + 0.05, { color: '#e6e2d8' });
    for (const e of [-0.36, 0.36]) this.plain.box(x, y + e * h, z + 0.08, 0.04, 0.04, 0.2, { color: DARK });
    for (const s of [-1, 1]) this.in(x + s * 0.056, y, z + 0.16 + w / 2, (s * Math.PI) / 2, () => { this.label(key, 0, 0, 0, w); });
  }
  win(x: number, y: number, z: number, w: number, h: number, kind: number): void {
    const [u0, u1] = [kind / CELLS + 0.002, (kind + 1) / CELLS - 0.002];
    this.glass.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], ['#ffffff'], [1]);
  }
  // 掛一盞天燈：(x, y, z) 是線綁的地方
  hang(x: number, y: number, z: number, k: number, pair: number, o: { word?: number; swing?: number; lit?: number; ry?: number } = {}): void {
    const m = this.m.clone().multiply(new Matrix4().makeRotationY(o.ry ?? 0).setPosition(x, y - 1.06 * k - 0.03, z)).multiply(new Matrix4().makeScale(k, k, k));
    this.hung.push({ m, pair, word: o.word ?? pair, swing: o.swing ?? 0.035, lit: o.lit ?? 0.82 });
    this.plain.box(x, y, z, 0.012, 0.08, 0.012, { color: DARK });
  }
  // 斜斜的鐵皮：從牆上 (y) 往外伸 out、往下斜 drop
  awning(x0: number, x1: number, y: number, z: number, out: number, drop: number, tone: string): void {
    const n = 2;
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      const uv: [number, number][] = [[a, 0], [b, 0], [b, out * 0.5], [a, out * 0.5]];
      this.tin.quad([[a, y - drop, z + out], [b, y - drop, z + out], [b, y, z], [a, y, z]], uv, [tone], [1, 1, 0.92, 0.92]);
      this.tin.quad([[b, y - drop - 0.03, z + out], [a, y - drop - 0.03, z + out], [a, y - 0.03, z], [b, y - 0.03, z]], uv, [tone], [0.62]);
    }
    this.plain.box((x0 + x1) / 2, y - drop - 0.05, z + out, x1 - x0, 0.1, 0.03, { color: tone });
  }
}

// ── 老街的店 ──
type Kind = 'lantern' | 'wing' | 'sausage' | 'souvenir' | 'lantern2' | 'tea' | 'wish' | 'ice' | 'inn' | 'paint' | 'snack' | 'cafe';
interface Shop {
  kind: Kind; side: -1 | 1; s0: number; s1: number; floors: number; skin: 'wall' | 'tile' | 'brick'; color: string; awning: string; blade?: string;
  // 店面往後退（前面空出來放桌椅）
  back?: number; roof?: 'tin' | 'tank' | 'flat'; tin?: string;
}
// s ＝ 2D 的 x - 18；北邊在左手邊、南邊在右手邊
export const SHOPS: Shop[] = [
  { kind: 'lantern', side: -1, s0: -5, s1: 2.4, floors: 2, skin: 'wall', color: '#eadfc6', awning: '#c8102e', blade: 'vlantern', roof: 'tin', tin: '#5f7f8f' },
  { kind: 'wing', side: -1, s0: 2.4, s1: 9.4, floors: 2, skin: 'tile', color: '#ecd9ae', awning: '#e8a020', blade: 'vwing', roof: 'tank' },
  { kind: 'sausage', side: -1, s0: 9.4, s1: 15.6, floors: 2, skin: 'wall', color: '#d3d6cc', awning: '#2a7a46', blade: 'vsausage', roof: 'tin', tin: '#9a5a42' },
  { kind: 'souvenir', side: -1, s0: 15.6, s1: 22.4, floors: 3, skin: 'tile', color: '#dcb890', awning: '#1f5fa8', roof: 'tank' },
  { kind: 'lantern2', side: -1, s0: 22.4, s1: 30.6, floors: 2, skin: 'wall', color: '#efe2cc', awning: '#d97a1a', blade: 'vlaunch', roof: 'tin', tin: '#8a8f96' },
  { kind: 'tea', side: -1, s0: 30.6, s1: 38, floors: 2, skin: 'brick', color: '#c98a70', awning: '#6a4a2a', blade: 'vtea', roof: 'tin', tin: '#6a5a4a' },
  { kind: 'wish', side: 1, s0: -4.4, s1: 4.6, floors: 2, skin: 'tile', color: '#e8dcc4', awning: '#c8102e', blade: 'vlantern', roof: 'tin', tin: '#8a8f96' },
  { kind: 'ice', side: 1, s0: 4.6, s1: 11, floors: 1, skin: 'wall', color: '#cfdccf', awning: '#2a7a46', blade: 'vice', back: 2.3, roof: 'tin', tin: '#7a5a48' },
  { kind: 'inn', side: 1, s0: 11, s1: 16.4, floors: 3, skin: 'wall', color: '#eec9a8', awning: '#d97a1a', blade: 'vinn', roof: 'tank' },
  { kind: 'paint', side: 1, s0: 19, s1: 25, floors: 2, skin: 'wall', color: '#e6e2d6', awning: '#1f5fa8', blade: 'vlaunch', roof: 'tin', tin: '#9a6a4a' },
  { kind: 'snack', side: 1, s0: 25, s1: 31, floors: 2, skin: 'tile', color: '#e6d6a4', awning: '#8a3aa8', blade: 'vsnack', roof: 'tank' },
  { kind: 'cafe', side: 1, s0: 31, s1: 37, floors: 2, skin: 'brick', color: '#c07a5e', awning: '#c8102e', blade: 'vcafe', roof: 'tin', tin: '#6a7a6a' },
];
const G = 2.78;
const FLOOR = 2.55;
const GOODS = ['#e8402e', '#f6c945', '#ff8fb8', '#4f8fe0', '#f08a2a', '#7ab86a'];
export interface Smoke { x: number; y: number; z: number; size?: number; rise?: number; spread?: number }

// 塑膠椅：紅的、藍的
export function stool(t: Town, x: number, z: number, color: string, y = 0): void {
  t.plain.box(x, y + 0.4, z, 0.3, 0.05, 0.3, { color, ao: 0.9 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) t.plain.box(x + a * 0.125, y + 0.19, z + b * 0.125, 0.055, 0.38, 0.055, { color, ao: 0.6 });
  t.plain.box(x, y + 0.3, z, 0.26, 0.05, 0.26, { color, ao: 0.7 });
}
function pot(t: Town, plants: Plants, x: number, z: number, k: number, r: Rand, y = 0): void {
  t.brick.cyl(x, y, z, 0.13 * k, 0.18 * k, 0.32 * k, 8, pick(['#c8704a', '#e8e4da', '#5f7f9a', '#a85a3c'], r()), 0.7, '#4a3a2c');
  const q = t.world(x, y + 0.5 * k, z);
  blob(plants.green, { x: q.x, y: q.y, z: q.z, rx: 0.25 * k, ry: 0.3 * k, n: 10, size: 0.36 * k, tones: ['#ffffff', '#eaffd8', '#d8f0c8'] }, r, 0.4);
}

function goods(t: Town, h: Shop, w: number, r: Rand, smoke: Smoke[], plants: Plants): void {
  const puff = (x: number, y: number, z: number, o: Partial<Smoke> = {}) => { const q = t.world(x, y, z); smoke.push({ x: q.x, y: q.y, z: q.z, ...o }); };
  const W = w - 0.8;
  const IN = t.inside;
  // 靠牆的貨架
  const shelves = (rows: number, tones: readonly string[], bw: number, bh: number, y0 = 0.55) => {
    for (let k = 0; k < rows; k += 1) {
      const y = y0 + k * (bh + 0.16);
      IN.box(0, y - 0.03, -2.12, W, 0.05, 0.42, { color: '#8a6a48' });
      for (let x = -W / 2 + bw * 0.6; x < W / 2 - bw * 0.3; x += bw * 1.12) if (r() < 0.93) IN.box(x, y + bh / 2, -2.1, bw, bh * (0.75 + r() * 0.25), 0.3, { color: pick(tones, r()), ao: 0.72 });
    }
  };
  const counter = (color: string, top: string, x0 = -W / 2, x1 = W / 2, z = -0.35, y = 0.88) => {
    t.plain.box((x0 + x1) / 2, y / 2, z, x1 - x0, y, 0.62, { color, ao: 0.6 });
    t.plain.box((x0 + x1) / 2, y + 0.025, z, x1 - x0 + 0.08, 0.05, 0.72, { color: top });
  };
  if (h.kind === 'lantern' || h.kind === 'lantern2' || h.kind === 'wish') {
    // 一疊一疊摺好的天燈、寫字的桌子（毛筆、墨汁）、店裡撐開的天燈
    shelves(4, GOODS, 0.5, 0.26);
    const x0 = -W / 2 + 0.7;
    for (const x of [x0, x0 + 1.7]) {
      t.wood.box(x, 0.74, -0.5, 1.35, 0.06, 0.66, { color: '#a87a4c', along: true });
      for (const a of [-0.6, 0.6]) for (const b of [-0.75, -0.25]) t.wood.box(x + a, 0.36, b, 0.06, 0.72, 0.06, { color: '#7a5434', ao: 0.7 });
      t.plain.box(x - 0.25, 0.785, -0.5, 0.62, 0.02, 0.46, { color: pick(GOODS, r()) });
      t.plain.cyl(x + 0.42, 0.77, -0.6, 0.06, 0.06, 0.13, 7, '#1c1c20', 1, '#0c0c10');
      t.plain.box(x + 0.42, 0.96, -0.6, 0.02, 0.24, 0.02, { color: '#b88a54' });
      t.plain.box(x + 0.1, 0.8, -0.42, 0.24, 0.02, 0.02, { color: '#b88a54' });
    }
    for (let k = 0; k < 3; k += 1) t.hang(W / 2 - 0.5 - k * 0.9, 2.6, -1.1, 0.62, k * 3 + h.s0, { lit: 0.7, swing: 0.01, ry: 0.3 * k });
  } else if (h.kind === 'wing') {
    shelves(2, ['#e8e4da', '#c9ccd2', '#b0201a'], 0.6, 0.4, 1.0);
    counter('#c3c8d0', '#e8ecf0', -W / 2, W / 2 - 1.4);
    // 烤台：一排金黃的雞翅包飯
    for (let k = 0; k < 11; k += 1) {
      const x = -W / 2 + 0.3 + k * 0.37;
      if (x > W / 2 - 1.7) break;
      for (const z of [-0.5, -0.2]) { t.plain.box(x, 0.97, z, 0.26, 0.13, 0.15, { color: r() < 0.3 ? '#a85f22' : '#c87a2a', top: '#e8a84a', ao: 0.8 }); t.plain.box(x + 0.13, 0.97, z + 0.02, 0.1, 0.07, 0.07, { color: '#d8903a' }); }
    }
    for (const x of [-W / 2 + 0.7, -W / 2 + 2.2]) puff(x, 1.1, -0.35, { size: 0.42, rise: 1.5, spread: 0.2 });
    t.in(W / 2 - 0.6, 0, -0.1, -0.35, () => { t.plain.box(0, 0.55, 0, 0.7, 1.1, 0.05, { color: '#23352c' }); t.label('wing', 0, 0.85, 0.03, 0.62); for (let k = 0; k < 3; k += 1) t.plain.box(-0.06, 0.55 - k * 0.14, 0.03, 0.44, 0.03, 0.01, { color: '#f4ecd8' }); });
  } else if (h.kind === 'sausage') {
    shelves(2, ['#e8e4da', '#9a2a24', '#d8b46a'], 0.44, 0.34, 1.05);
    // 炭火烤台：紅紅的炭、一串串香腸
    t.plain.box(-0.5, 0.42, -0.35, W - 1.2, 0.84, 0.66, { color: '#8d939c', ao: 0.6 });
    t.plain.box(-0.5, 0.85, -0.35, W - 1.3, 0.05, 0.6, { color: '#2a2a2e' });
    for (let x = -W / 2 + 0.3; x < W / 2 - 1.3; x += 0.17) IN.box(x, 0.885, -0.35 + (r() - 0.5) * 0.34, 0.12, 0.05, 0.12, { color: pick(['#ff7a2a', '#e8502a', '#7a2a1a', '#ffae4a'], r()) });
    for (let x = -W / 2 + 0.35; x < W / 2 - 1.35; x += 0.24) { t.plain.box(x, 0.99, -0.34, 0.09, 0.09, 0.36, { color: pick(['#9a2a24', '#b43a2a', '#8a2420'], r()), top: '#d0584a' }); t.plain.box(x, 0.985, -0.02, 0.02, 0.02, 0.36, { color: '#d8b88a' }); }
    for (const x of [-W / 2 + 0.6, -W / 2 + 1.7, -W / 2 + 2.8]) puff(x, 1.1, -0.35, { size: 0.5, rise: 1.7, spread: 0.24 });
    // 蒜頭一籃
    t.wood.cyl(W / 2 - 0.65, 0.7, -0.35, 0.2, 0.27, 0.16, 9, '#b88a54', 0.8);
    for (let k = 0; k < 9; k += 1) t.plain.box(W / 2 - 0.65 + (r() - 0.5) * 0.32, 0.88, -0.35 + (r() - 0.5) * 0.32, 0.09, 0.08, 0.09, { color: '#f4efe2' });
    t.wood.box(W / 2 - 0.65, 0.35, -0.35, 0.5, 0.7, 0.5, { color: '#8a6a48' });
  } else if (h.kind === 'souvenir') {
    shelves(5, ['#e8b830', '#c8102e', '#2a7a46', '#f4efe2', '#8a3aa8', '#4f8fe0'], 0.3, 0.24, 0.45);
    // 門口斜斜的架子：明信片、小天燈吊飾
    for (const x of [-W / 4, W / 4]) t.in(x, 0, -0.35, 0, () => {
      t.wood.box(0, 0.5, 0, W / 2 - 0.35, 0.95, 0.06, { color: '#9a7048' });
      for (let i = 0; i < 6; i += 1) for (let k = 0; k < 3; k += 1) t.plain.box(-W / 4 + 0.42 + i * 0.4, 0.24 + k * 0.3, 0.05, 0.28, 0.2, 0.04, { color: pick(GOODS, r()) });
    }, -0.3);
    for (let k = 0; k < 9; k += 1) t.hang(-W / 2 + 0.35 + k * (W / 9), 2.55, -0.25, 0.2, k, { lit: 0.7, swing: 0.02 });
  } else if (h.kind === 'tea') {
    shelves(3, ['#8a5a34', '#4a6a44', '#c9a86a', '#a8482f'], 0.32, 0.36);
    counter('#6a4a2a', '#9a7448');
    for (let x = -W / 2 + 0.4; x < W / 2 - 0.3; x += 0.62) { t.plain.cyl(x, 0.93, -0.35, 0.05, 0.075, 0.1, 7, '#f4efe2', 1, '#a8783a'); if (r() < 0.5) { t.plain.cyl(x + 0.28, 0.93, -0.42, 0.11, 0.08, 0.17, 8, '#7a3a26', 1, '#8a4a34'); t.plain.box(x + 0.42, 1.03, -0.42, 0.12, 0.04, 0.04, { color: '#7a3a26' }); } }
    puff(-0.4, 1.1, -0.4, { size: 0.22, rise: 0.8 });
  } else if (h.kind === 'ice') {
    shelves(2, ['#f4efe2', '#ff8fb8', '#8fc7d0'], 0.5, 0.36, 1.0);
    counter('#e4ece8', '#f8fbfa');
    for (let x = -W / 2 + 0.4; x < W / 2 - 0.4; x += 0.5) { t.plain.box(x, 0.98, -0.35, 0.42, 0.1, 0.46, { color: '#c9ccd2', top: pick(['#f4efe2', '#ffb8cc', '#a8d8b0', '#c8a0d8', '#f6d98a'], r()) }); }
    // 門口的大冰淇淋
    t.in(W / 2 - 0.35, 0, 0.55, 0, () => { t.plain.cyl(0, 0, 0, 0.24, 0.24, 0.08, 10, '#8a4a2a', 1, '#8a4a2a'); t.wood.cyl(0, 0.08, 0, 0.06, 0.24, 0.72, 10, '#d8a050'); for (const [y, q, c] of [[0.8, 0.3, '#fff4e0'], [1.02, 0.24, '#ffd8e4'], [1.22, 0.16, '#fff4e0']] as const) { t.plain.cyl(0, y - 0.1, 0, q * 0.8, q, 0.14, 10, c); t.plain.cyl(0, y + 0.04, 0, q, q * 0.55, 0.13, 10, c, 1, c); } });
  } else if (h.kind === 'inn') {
    // 一邊鐵捲門拉下來、一邊是門
    t.tin.quad([[-W / 2, 0, -0.12], [-0.2, 0, -0.12], [-0.2, 2.4, -0.12], [-W / 2, 2.4, -0.12]], [[0, 0], [0, W / 2], [2.4, W / 2], [2.4, 0]], ['#c9ced2'], [0.72, 0.72, 1, 1]);
    t.plain.box(-W / 4 - 0.1, 2.5, -0.1, W / 2, 0.24, 0.24, { color: '#a4a9ae' });
    t.wood.box(W / 4, 1.12, -0.5, 1.5, 2.24, 0.08, { color: '#6a4630', along: false });
    for (const x of [-0.36, 0.36]) t.win(W / 4 + x, 1.25, -0.45, 0.56, 1.5, 4);
    for (const x of [-0.85, 1]) pot(t, plants, W / 4 + x, -0.1, 1.2, r);
  } else if (h.kind === 'paint') {
    shelves(3, GOODS, 0.46, 0.26, 0.9);
    // 架著的天燈：正在寫願望
    for (const x of [-W / 4 - 0.2, W / 4 + 0.1]) t.in(x, 0, -0.3, 0, () => {
      for (const e of [-0.52, 0.52]) t.wood.box(e, 0.85, 0, 0.06, 1.7, 0.06, { color: '#7a5434' });
      for (const y of [0.42, 1.66]) t.wood.box(0, y, 0, 1.1, 0.06, 0.06, { color: '#8a6038' });
      t.hang(0, 1.62, 0, 1, x > 0 ? 1 : 3, { word: x > 0 ? 1 : 2, swing: 0.012, lit: 0.55 });
    });
    for (let k = 0; k < 4; k += 1) t.plain.cyl(-0.18 + k * 0.13, 0, 0.05, 0.05, 0.055, 0.13, 7, pick(GOODS, r()), 1, '#1c1c20');
  } else if (h.kind === 'snack') {
    shelves(2, ['#e8e4da', '#c8102e', '#d8b46a'], 0.4, 0.3, 1.1);
    counter('#c3c8d0', '#e8ecf0', -W / 2, W / 2 - 0.2);
    for (const x of [-W / 2 + 0.6, -W / 2 + 1.5, -W / 2 + 2.6]) { t.plain.cyl(x, 0.93, -0.35, 0.26, 0.28, 0.3, 11, '#b8bec6', 0.85, '#6a4a30'); puff(x, 1.3, -0.35, { size: 0.42, rise: 1.3, spread: 0.18 }); }
    for (let k = 0; k < 4; k += 1) t.plain.cyl(W / 2 - 0.9, 0.95 + k * 0.05, -0.35, 0.09, 0.12, 0.05, 9, '#f4efe2', 1, '#ffffff');
  } else {
    shelves(3, ['#5a3a28', '#f4efe2', '#8a5a34', '#c9a86a'], 0.26, 0.3);
    counter('#5a3a28', '#a87a4c', -W / 2, W / 2 - 1.2);
    t.plain.box(-W / 2 + 0.6, 1.14, -0.4, 0.62, 0.42, 0.42, { color: '#c3c8d0', top: '#e0e4e8' });
    for (let k = 0; k < 4; k += 1) t.plain.cyl(-0.3 + k * 0.24, 0.93, -0.3, 0.05, 0.06, 0.11, 8, '#f4efe2', 1, '#5a3a28');
    puff(-0.1, 1.1, -0.3, { size: 0.2, rise: 0.7 });
  }
}

function shop(t: Town, h: Shop, i: number, r: Rand, lampsAt: Lamp[], smoke: Smoke[], plants: Plants): void {
  const mid = (h.s0 + h.s1) / 2;
  const front = FRONT + (h.back ?? 0);
  t.at(h.side * front, 0, 20 - mid, h.side < 0 ? Math.PI / 2 : -Math.PI / 2);
  const w = h.s1 - h.s0;
  const D = 6.4 - (h.back ?? 0) * 0.4;
  const H = G + (h.floors - 1) * FLOOR + 0.35;
  const skin = t[h.skin];
  const trim = '#8d939c';
  // 樓上、後半間、兩邊的柱子；一樓前面挖空
  if (h.floors > 1) skin.box(0, (G + H) / 2, -D / 2, w - 0.04, H - G, D, { color: h.color, ao: 0.85 });
  else skin.box(0, (G + H) / 2, -D / 2, w - 0.04, H - G, D, { color: h.color });
  skin.box(0, G / 2 - 0.2, -(2.4 + D) / 2, w - 0.04, G + 0.4, D - 2.4, { color: h.color, ao: 0.6, noBottom: true });
  for (const s of [-1, 1]) skin.box(s * (w / 2 - 0.17), G / 2 - 0.2, -1.2, 0.3, G + 0.4, 2.4, { color: h.color, ao: 0.62, noBottom: true });
  // 店裡：後牆、地板、日光燈
  const cosy = h.kind === 'tea' || h.kind === 'cafe' ? '#a87a4c' : '#d8c8a4';
  t.inside.quad([[-w / 2 + 0.3, 0, -2.36], [w / 2 - 0.3, 0, -2.36], [w / 2 - 0.3, G, -2.36], [-w / 2 + 0.3, G, -2.36]], [[0, 0], [1, 0], [1, 1], [0, 1]], [cosy], [0.62, 0.62, 1, 1]);
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.315); const p: [V3, V3, V3, V3] = s < 0 ? [[x, 0, 0], [x, 0, -2.36], [x, G, -2.36], [x, G, 0]] : [[x, 0, -2.36], [x, 0, 0], [x, G, 0], [x, G, -2.36]]; t.inside.quad(p, [[0, 0], [1, 0], [1, 1], [0, 1]], [cosy], [0.5, 0.5, 0.82, 0.82]); }
  t.inside.quad([[-w / 2 + 0.3, 0.015, 0], [w / 2 - 0.3, 0.015, 0], [w / 2 - 0.3, 0.015, -2.36], [-w / 2 + 0.3, 0.015, -2.36]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#b4a88e'], [0.7, 0.7, 0.9, 0.9]);
  t.inside.quad([[w / 2 - 0.3, G - 0.01, 0], [-w / 2 + 0.3, G - 0.01, 0], [-w / 2 + 0.3, G - 0.01, -2.36], [w / 2 - 0.3, G - 0.01, -2.36]], [[0, 0], [1, 0], [1, 1], [0, 1]], [cosy], [0.8]);
  if (h.kind !== 'inn') for (const x of [-w / 4, w / 4]) t.lamp.box(x, G - 0.08, -1.1, 1.25, 0.06, 0.1, { color: '#ffffff' });
  { const v = t.world(0, 2.1, 0.5); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: h.kind === 'inn' ? 0.7 : 1.05 }); }
  goods(t, h, w, r, smoke, plants);

  // ── 樓上：鋁窗、鐵窗花、冷氣、盆栽、曬的衣服 ──
  for (let n = 1; n < h.floors; n += 1) {
    const base = G + 0.35 + (n - 1) * FLOOR;
    const count = Math.max(2, Math.round(w / 2.5));
    const step = (w - 0.7) / count;
    for (let k = 0; k < count; k += 1) {
      const x = -w / 2 + 0.35 + (k + 0.5) * step;
      const y = base + (n === 1 ? 1.62 : 1.3);
      const [ww, hh] = [Math.min(1.5, step - 0.45), n === 1 ? 0.95 : 1.15];
      t.win(x, y, 0.03, ww, hh, Math.floor(r() * 4));
      for (const e of [-1, 1]) { t.plain.box(x + e * (ww / 2 + 0.03), y, 0.03, 0.07, hh + 0.12, 0.1, { color: trim }); t.plain.box(x, y + e * (hh / 2 + 0.03), 0.05, ww + 0.16, 0.07, 0.14, { color: trim }); }
      const kind = r();
      if (kind < 0.62) {
        // 鐵窗：往外凸一格，裡面放盆栽
        const out = 0.32;
        const c = pick(['#6a7078', '#8a5a48', '#4f6a5c', '#9aa0a8'], r());
        for (let q = 0; q <= 7; q += 1) t.plain.box(x - ww / 2 - 0.02 + (q / 7) * (ww + 0.04), y, out, 0.022, hh + 0.1, 0.022, { color: c });
        for (const q of [-0.5, -0.17, 0.17, 0.5]) t.plain.box(x, y + q * (hh + 0.1), out, ww + 0.08, 0.026, 0.026, { color: c });
        for (const e of [-1, 1]) for (const q of [-0.5, 0.5]) t.plain.box(x + e * (ww / 2 + 0.02), y + q * (hh + 0.1), out / 2, 0.026, 0.026, out, { color: c });
        t.plain.box(x, y - hh / 2 - 0.04, out / 2, ww + 0.06, 0.03, out, { color: c });
        for (let q = 0; q < 3; q += 1) if (r() < 0.75) { t.plain.box(x - 0.42 + q * 0.4, y - hh / 2 + 0.08, 0.2, 0.17, 0.16, 0.16, { color: '#b8623e' }); t.plain.box(x - 0.42 + q * 0.4, y - hh / 2 + 0.25, 0.2, 0.2, 0.2, 0.2, { color: pick(['#5f8f44', '#7aa250', '#4c7a3c'], r()), top: pick(['#e86a5a', '#8fbf5a', '#f2c14e'], r()) }); }
      } else if (kind < 0.85) {
        t.plain.box(x, y - hh / 2 - 0.3, 0.2, 0.78, 0.46, 0.36, { color: '#e6e8ea', ao: 0.8 });
        t.plain.box(x + 0.1, y - hh / 2 - 0.3, 0.385, 0.4, 0.36, 0.02, { color: '#9aa0a8' });
      } else {
        t.plain.box(x, y - 0.1, 0.55, ww + 0.2, 0.03, 0.03, { color: '#c9ccd2' });
        for (let q = 0; q < 4; q += 1) t.plain.box(x - ww / 2 + 0.15 + q * 0.36, y - 0.38, 0.55, 0.28, 0.5, 0.03, { color: pick(['#f4f2ec', '#7fa8d8', '#e88a9a', '#f0c860', '#4a5a7a'], r()) });
      }
    }
    t.plain.box(0, base - 0.02, 0.03, w - 0.04, 0.14, 0.12, { color: '#b8b2a4' });
  }
  // 水管、電錶
  t.plain.box(w / 2 - 0.42, (G + H) / 2 + 0.3, 0.06, 0.07, H - G - 0.4, 0.07, { color: '#b4b8bc' });
  // 女兒牆、屋頂
  const back = t.m.clone();
  if (h.roof === 'tin') {
    // 頂樓加蓋的鐵皮
    const tone = h.tin!;
    const [z0, z1] = [-0.7, -D + 0.3];
    if (h.floors > 1) t.wall.box(0, H + 0.25, -0.08, w - 0.04, 0.5, 0.14, { color: h.color, top: '#b8b2a4' });
    for (const [x, z] of [[-1, z0], [1, z0], [-1, z1], [1, z1]] as const) t.plain.box(x * (w / 2 - 0.3), H + 0.8, z, 0.08, 1.6, 0.08, { color: '#7a8088' });
    t.tin.box(0, H + 0.72, (z0 + z1) / 2 - 0.5, w - 0.7, 1.44, Math.abs(z1 - z0) - 1.1, { color: '#c6cac8', ao: 0.8 });
    const [xa, xb] = [-w / 2 - 0.12, w / 2 + 0.12];
    const len = Math.abs(z1 - z0) + 1;
    t.tin.quad([[xa, H + 1.38, z0 + 0.55], [xb, H + 1.38, z0 + 0.55], [xb, H + 1.98, z1 - 0.45], [xa, H + 1.98, z1 - 0.45]], [[xa, 0], [xb, 0], [xb, len * 0.5], [xa, len * 0.5]], [tone], [1]);
    t.tin.quad([[xb, H + 1.34, z0 + 0.55], [xa, H + 1.34, z0 + 0.55], [xa, H + 1.94, z1 - 0.45], [xb, H + 1.94, z1 - 0.45]], [[xa, 0], [xb, 0], [xb, len * 0.5], [xa, len * 0.5]], [tone], [0.5]);
    t.plain.box(0, H + 1.33, z0 + 0.56, xb - xa, 0.12, 0.04, { color: tone });
  } else {
    t.wall.box(0, H + 0.3, -0.08, w - 0.04, 0.6, 0.14, { color: h.color, top: '#b8b2a4' });
    for (const s of [-1, 1]) t.wall.box(s * (w / 2 - 0.1), H + 0.3, -D / 2, 0.14, 0.6, D, { color: h.color, top: '#b8b2a4' });
    if (h.roof === 'tank') {
      // 不鏽鋼水塔
      const [x, z] = [w * 0.2 * (i % 2 ? 1 : -1), -D * 0.5];
      for (const a of [-0.42, 0.42]) for (const b of [-0.42, 0.42]) t.plain.box(x + a, H + 0.6, z + b, 0.07, 1.2, 0.07, { color: '#7a8088' });
      t.plain.cyl(x, H + 1.2, z, 0.66, 0.66, 1.2, 12, '#dfe6ec', 0.8);
      t.plain.cyl(x, H + 2.4, z, 0.66, 0.14, 0.26, 12, '#eef3f6');
      for (const y of [1.5, 1.9]) t.plain.cyl(x, H + y, z, 0.675, 0.675, 0.04, 12, '#b0b8c0');
    }
  }
  // 魚骨天線
  t.plain.box(-w / 2 + 0.8, H + 1.6, -D * 0.6, 0.04, 2.6, 0.04, { color: '#9aa0a8' });
  for (let k = 0; k < 4; k += 1) t.plain.box(-w / 2 + 0.8, H + 2.5 + k * 0.12, -D * 0.6, 0.9 - k * 0.16, 0.025, 0.025, { color: '#9aa0a8' });

  // ── 雨遮、橫招牌、直招牌、雨遮下的燈 ──
  t.awning(-w / 2 + 0.06, w / 2 - 0.06, G + 0.1, 0.02, 1.02, 0.34, h.awning);
  for (const x of [-w / 2 + 0.35, w / 2 - 0.35]) t.rod([x, G - 0.52, 0.02], [x, G - 0.2, 0.9], 0.018, '#7a8088');
  {
    const sw = Math.min(w - 1.1, 4.3);
    const y = G + 0.12 + (sw * 48) / 224 / 2;
    t.plain.box(0, y, 0.12, sw + 0.12, (sw * 48) / 224 + 0.1, 0.16, { color: '#e6e2d8' });
    t.label(h.kind, 0, y, 0.205, sw);
  }
  if (h.blade) t.blade(h.blade, h.side < 0 ? -w / 2 + 0.42 : w / 2 - 0.42, h.back ? 3.5 : 4.55, 0.02, h.blade === 'vtea' ? 1.0 : 1.5);
  const sky = h.kind === 'lantern' || h.kind === 'lantern2' || h.kind === 'wish' || h.kind === 'paint';
  const n = sky ? Math.floor(w * 1.05) : 2;
  for (let k = 0; k < n; k += 1) {
    const x = n === 2 ? (k ? 1 : -1) * (w / 2 - 0.55) : -w / 2 + 0.5 + (k * (w - 1)) / (n - 1);
    t.hang(x, G - 0.24, 0.82, sky ? 0.42 : 0.36, k + i, { swing: 0.03 });
  }
  t.m.copy(back);
}

export function buildStreet(t: Town, r: Rand, lampsAt: Lamp[], smoke: Smoke[], plants: Plants): void {
  SHOPS.forEach((h, i) => shop(t, h, i, r, lampsAt, smoke, plants));
  // 民宿的側牆（坐在南邊長椅上看得到）：招牌、一排天燈、樓上一扇窗
  t.at(4.62, 0, 9.03);
  t.plain.box(0, 2.72, 0.03, 1.98, 0.5, 0.06, { color: '#e6e2d8' });
  t.label('lantern2', 0, 2.72, 0.07, 1.9);
  t.rod([-1, 2.36, 0.24], [1, 2.36, 0.24], 0.012, '#2a2422', t.plain, 3);
  for (let k = 0; k < 4; k += 1) t.hang(-0.75 + k * 0.5, 2.34, 0.24, 0.4, k * 3 + 1, { word: k + 2, swing: 0.03 });
  t.plain.box(0, 4.35, 0.03, 1.3, 1.3, 0.06, { color: '#5f6a70' });
  t.win(0, 4.35, 0.07, 1.16, 1.16, 0);
  t.tin.box(0, 5.12, 0.3, 1.6, 0.06, 0.62, { color: '#7a5a48' });
}

// ── 街面：鐵軌兩邊一塊一塊的水泥板，比枕木高一點 ──
export function streetFloor(g: Geo, r: Rand): void {
  const tones = ['#c2b8a4', '#b8ae9a', '#cbc2b0', '#aea48f', '#bdb29c'];
  g.at(0, 0, 0);
  const D = 1.15;
  for (let z = 25.4; z > -19.2; z -= D) {
    const s = 20 - z;
    for (const e of [-1, 1]) {
      // 右邊退後的那間：前面的空地也鋪
      const to = e > 0 && s > 4.4 && s < 11.2 ? 6.4 : e > 0 && s > 16.2 && s < 19.2 ? 9.6 : s > 37.4 ? (e > 0 ? 1.45 : 6) : 3.9;
      for (let x = 1.42; x < to - 0.05;) {
        const w = Math.min(to - x, 0.95 + r() * 0.5);
        g.box(e * (x + w / 2), -0.2 + r() * 0.008, z, w - 0.02, 0.4, D - 0.02, { color: pick(tones, r()), ao: 0.55, noBottom: true });
        x += w;
      }
      // 靠鐵軌的那一條邊
      g.box(e * 1.36, -0.2, z, 0.12, 0.41, D - 0.01, { color: '#8f887a', ao: 0.5, noBottom: true });
    }
  }
}
// 離開鐵軌以後的石板路：一塊一塊、邊邊長草；下坡的地方是石階
export function trailStones(g: Geo, wood: Geo, r: Rand): void {
  const tones = ['#b9ae98', '#aca28d', '#c4baa5', '#a2988a', '#b2aa9a'];
  const D = 0.46;
  for (let s = 37.6; s < DECK.from - 0.3; s += D) {
    if (s > BRIDGE.from - 0.3 && s < BRIDGE.to + 0.2) continue;
    const f = frameAt(s + D / 2);
    const step = s > BRIDGE.to ? 0.92 : D;
    const y = heightAt(s > BRIDGE.to ? Math.floor(s / step) * step + step / 2 : s);
    const half = Math.min(halfWidth(s), 2.6) - 0.25;
    g.at(f.x, y, f.z, Math.atan2(-f.tx, -f.tz));
    for (let x = -half - r() * 0.3; x < half;) {
      const w = 0.55 + r() * 0.6;
      g.box(x + w / 2, -0.19 + r() * 0.014, 0, w - 0.03, 0.4, D - 0.015, { color: pick(tones, r()), ao: 0.5, noBottom: true });
      x += w;
    }
  }
  // 林間步道右邊的木扶手
  const posts: Vector3[] = [];
  for (let s = BRIDGE.to + 3; s < DECK.from - 1; s += 1.7) { if (Math.abs(s - REST.s) < 4.2) { posts.push(new Vector3(NaN)); continue; } const q = toWorld(s, -halfWidth(s) - 0.05); posts.push(new Vector3(q.x, heightAt(s), q.z)); }
  posts.forEach((p, i) => {
    if (Number.isNaN(p.x)) return;
    wood.at(p.x, p.y, p.z);
    wood.cyl(0, -0.3, 0, 0.065, 0.055, 1.18, 7, '#7a5a3c', 0.7, '#8f6c48');
    const q = posts[i + 1];
    if (!q || Number.isNaN(q.x)) return;
    const d = q.clone().sub(p);
    const len = d.length();
    for (const h of [0.42, 0.78]) { wood.at(p.x, p.y + h, p.z, Math.atan2(d.x, d.z), Math.acos(d.y / len)); wood.cyl(0, 0, 0, 0.04, 0.04, len, 6, '#8f6c48'); }
  });
}

// ── 天燈一排一排拉過街，還有電線杆、電線 ──
// 放天燈的地方上面不拉線
export const LAUNCH_S = [14.2, 21.4, 33.4];
export function strings(t: Town, lampsAt: Lamp[]): void {
  let i = 0;
  for (let s = -4; s < STREET.to - 0.5; s += 1.85) {
    if (LAUNCH_S.some((q) => Math.abs(q - s) < 1.15)) continue;
    const y = 4.62 + (i % 3) * 0.2;
    const right = s > 4.4 && s < 11.2 ? FRONT + 2.3 : FRONT;
    t.at(0, 0, 20 - s);
    const at = (k: number): V3 => [-FRONT + (FRONT + right) * k, y - Math.sin(k * Math.PI) * 0.4, (k - 0.5) * (i % 2 ? 0.7 : -0.7)];
    for (let k = 0; k < 8; k += 1) t.rod(at(k / 8), at((k + 1) / 8), 0.011, '#2a2422', t.plain, 3);
    const n = right > FRONT ? 7 : 6;
    for (let k = 0; k < n; k += 1) { const p = at((k + 0.5) / n); t.hang(p[0], p[1] - 0.02, p[2], 0.47, i * 3 + k * 5 + (k >> 1), { word: i + k, swing: 0.05, ry: ((i * 7 + k * 3) % 5) * 0.12 - 0.24 }); }
    if (i % 2 === 0) lampsAt.push({ x: 0, y: y - 0.95, z: 20 - s, r: 1.25 });
    i += 1;
  }
}
export function poles(t: Town): void {
  const at: V3[] = [[-3.25, 0, 25.9], [3.2, 0, 2.6], [-3.3, 0, -19.4], [-6.5, 0, -33]];
  for (const [x, y, z] of at) {
    t.at(x, y, z);
    t.stone.cyl(0, -0.6, 0, 0.16, 0.1, 9.2, 9, '#c4c0b6', 0.8);
    // 黃黑相間的反光條
    for (let k = 0; k < 6; k += 1) t.plain.cyl(0, 0.3 + k * 0.2, 0, 0.166 - k * 0.001, 0.165 - k * 0.001, 0.2, 9, k % 2 ? '#1c1c20' : '#f2c53a');
    for (const h of [7.3, 7.95]) { t.plain.box(0, h, 0, 1.6, 0.09, 0.09, { color: '#7a766c' }); for (const e of [-0.7, 0, 0.7]) t.plain.cyl(e, h + 0.04, 0, 0.04, 0.05, 0.14, 6, '#e8e4dc'); }
    t.plain.cyl(0.36, 5.9, 0, 0.21, 0.21, 0.62, 9, '#8e9498', 1, '#a2a8ac');
  }
  t.at(0, 0, 0);
  for (let k = 0; k + 1 < at.length; k += 1) for (const e of [-0.7, 0, 0.7]) for (const h of [7.45, 8.1]) {
    const [a, b] = [at[k]!, at[k + 1]!];
    const p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u + e, h - Math.sin(u * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * u];
    for (let i = 0; i < 9; i += 1) t.rod(p(i / 9), p((i + 1) / 9), 0.013, '#1f1d1c', t.plain, 3);
  }
}

// 機車：台灣老街一定有幾台
export function scooter(t: Town, color: string): void {
  const wheel = (z: number) => t.in(-0.045, 0.2, z, 0, () => { t.plain.cyl(0, 0, 0, 0.2, 0.2, 0.09, 12, '#1c1c20', 1, '#8d939c'); }, 0, -Math.PI / 2);
  wheel(-0.52); wheel(0.52);
  t.plain.box(0, 0.3, 0.02, 0.24, 0.09, 0.5, { color: '#3a3d45' });
  t.plain.box(0, 0.46, -0.42, 0.3, 0.3, 0.56, { color, ao: 0.8 });
  t.plain.box(0, 0.66, -0.36, 0.27, 0.1, 0.66, { color: '#26262c', top: '#34343c' });
  t.in(0, 0.56, 0.36, 0, () => { t.plain.box(0, 0, 0, 0.34, 0.58, 0.08, { color, ao: 0.8 }); t.plain.box(0, -0.18, 0.1, 0.16, 0.12, 0.3, { color }); }, -0.24);
  t.plain.box(0, 0.88, 0.32, 0.2, 0.14, 0.16, { color });
  t.plain.box(0, 0.88, 0.41, 0.13, 0.08, 0.02, { color: '#f4efe2' });
  t.plain.box(0, 0.93, 0.27, 0.56, 0.035, 0.035, { color: '#26262c' });
  for (const s of [-1, 1]) { t.plain.box(s * 0.24, 1.05, 0.26, 0.015, 0.2, 0.015, { color: '#8d939c' }); t.plain.box(s * 0.26, 1.15, 0.25, 0.11, 0.07, 0.02, { color: '#26262c' }); }
  t.plain.box(0, 0.5, -0.71, 0.16, 0.05, 0.02, { color: '#e2382a' });
  t.plain.box(0, 0.36, -0.73, 0.2, 0.12, 0.015, { color: '#f4f2ec' });
}
// 擺著一格一格天燈的架子
function rack(t: Town, seed: number): void {
  for (const x of [-0.95, 0.95]) t.wood.box(x, 0.85, 0, 0.07, 1.7, 0.34, { color: '#6a4a2a', ao: 0.7 });
  for (const y of [0.12, 0.9, 1.7]) t.wood.box(0, y, 0, 1.96, 0.06, 0.38, { color: '#7a5634', along: true });
  for (let k = 0; k < 3; k += 1) for (const [row, y] of [[0, 0.72], [1, 1.52]] as const) t.hang(-0.6 + k * 0.6, y, 0, 0.5, seed + k + row * 3, { swing: 0, lit: 0.6, word: seed + k * 2 + row });
}
export function bench(t: Town, w = 2): void {
  // 沒有椅背的木長椅
  for (const z of [-0.14, 0.03, 0.2]) t.wood.box(0, 0.45, z, w, 0.055, 0.155, { color: '#b5804a', along: true, top: '#c08c54' });
  for (const s of [-1, 1]) { t.wood.box(s * (w / 2 - 0.22), 0.21, 0.03, 0.09, 0.42, 0.44, { color: '#7a4a28', ao: 0.6 }); }
  t.wood.box(0, 0.26, 0.03, w - 0.5, 0.06, 0.07, { color: '#7a4a28', along: true });
}

export function streetThings(t: Town, plants: Plants, r: Rand, solid: Spot[]): void {
  const put = (s: number, lat: number, ry: number, rad: number, draw: () => void) => { t.at(lat, 0, 20 - s, ry); draw(); if (rad) solid.push({ x: lat, z: 20 - s, r: rad }); };
  // 冰品店前面：摺疊桌、塑膠椅
  for (const [s, lat] of [[5.9, 4.6], [10.2, 4.75]] as const) put(s, lat, 0.2, 0, () => {
    t.plain.cyl(0, 0.66, 0, 0.42, 0.42, 0.04, 14, '#c43a2e', 1, '#d8483a');
    for (const e of [-1, 1]) t.rod([e * 0.28, 0, -0.2], [-e * 0.2, 0.66, 0.2], 0.018, '#b8bec6');
    for (const [x, z, c] of [[-0.62, 0.1, '#c8302a'], [0.6, -0.15, '#3a78c4'], [0.05, 0.66, '#c8302a']] as const) stool(t, x, z, c);
    t.plain.cyl(0.1, 0.7, 0.05, 0.06, 0.1, 0.08, 8, '#f4efe2', 1, '#ffb8cc');
  });
  // 巷口的機車
  put(17.3, 4.5, 2.5, 0, () => scooter(t, '#d8e4ec'));
  put(18.2, 4.9, 2.4, 0, () => scooter(t, '#c8302a'));
  put(17.8, 6.8, 0.4, 0, () => scooter(t, '#3f6a8a'));
  // 門口的盆栽、椅子
  for (const [s, lat] of [[-4.6, -3.2], [2.4, -3.24], [9.4, -3.24], [22.4, -3.24], [30.7, -3.24], [37.6, -3.2], [4.3, 3.2], [11.2, 3.3], [16.1, 3.2], [19.2, 3.25], [31, 3.25], [36.7, 3.2]] as const) { t.at(lat, 0, 20 - s); pot(t, plants, 0, 0, 0.85 + r() * 0.4, r); }
  for (const [s, lat, c] of [[7.6, -3.05, '#c8302a'], [8.1, -3.1, '#c8302a'], [13.4, -3.05, '#3a78c4'], [29.5, 3.05, '#c8302a'], [30.1, 3.1, '#3a78c4'], [26.4, 3.1, '#c8302a']] as const) { t.at(lat, 0, 20 - s); stool(t, 0, 0, c); }
  // 天燈架：街尾和離開鐵軌的地方
  put(39.4, -3.6, 0.5, 0.9, () => rack(t, 1));
  // 平交道的警示燈（燈的閃爍另外畫）
  for (const c of CROSSINGS) {
    t.at(c.x, 0, c.z, c.ry);
    t.plain.cyl(0, 0, 0, 0.055, 0.05, 3.1, 8, '#e8e4da');
    for (let k = 0; k < 6; k += 1) t.plain.cyl(0, 0.2 + k * 0.22, 0, 0.06, 0.06, 0.22, 8, k % 2 ? '#f2c53a' : '#1c1c20');
    for (const a of [-1, 1]) t.in(0, 2.85, 0.05, 0, () => { for (let k = 0; k < 5; k += 1) t.plain.box((k - 2) * 0.22, 0, 0, 0.22, 0.13, 0.03, { color: k % 2 ? '#1c1c20' : '#f2c53a' }); }, 0, a * 0.62);
    t.plain.box(0, 2.25, 0.03, 0.86, 0.3, 0.07, { color: '#1c1c20' });
    for (const s of [-1, 1]) t.plain.box(s * 0.26, 2.42, 0.14, 0.26, 0.03, 0.18, { color: '#1c1c20' });
    // 警鈴
    t.plain.cyl(0, 3.1, 0, 0.13, 0.05, 0.13, 9, '#8d939c', 1, '#b8bec6');
    t.label('stop', 0, 1.85, 0.07, 0.72);
    solid.push({ x: c.x, z: c.z, r: 0.4 });
  }
}
export const CROSSINGS = [{ x: -2.55, z: -18.9, ry: 0.35 }, { x: 2.75, z: 24.6, ry: Math.PI - 0.3 }] as const;

// ── 十分車站：起點後面的月台、小站房、站名牌 ──
export function station(t: Town, lampsAt: Lamp[], plants: Plants, r: Rand): void {
  // 月台：水泥、黃色的警戒線
  t.at(-3.1, 0, 41, 0);
  t.stone.box(0, 0.04, 0, 3.1, 0.84, 28, { color: '#cbc5b7', ao: 0.6, top: '#d6d0c2' });
  t.plain.box(1.38, 0.465, 0, 0.3, 0.02, 28, { color: '#e8e2d2' });
  t.plain.box(0.95, 0.465, 0, 0.26, 0.02, 28, { color: '#f2c53a' });
  for (let k = 0; k < 3; k += 1) t.stone.box(0, -0.12 + k * 0.15, 14.5 * -1 - 0.45 + k * 0.3 * 1, 2.6, 0.3, 0.32, { color: '#b8b2a4', ao: 0.7 });
  // 站房
  t.at(-7.2, 0.46, 39, Math.PI / 2);
  const [w, d, h] = [10, 4.8, 3];
  t.wall.box(0, h / 2, -d / 2 + 2, w, h, d, { color: '#efe7d2', ao: 0.8, noBottom: true });
  t.stone.box(0, -0.2, -d / 2 + 2, w + 0.3, 0.9, d + 0.3, { color: '#9a948a', ao: 0.6 });
  t.wall.box(0, 0.4, -d / 2 + 2, w + 0.05, 0.8, d + 0.05, { color: '#b8a88c', ao: 0.7 });
  // 四坡的灰瓦屋頂
  {
    const [x, z0, z1, y0, y1, k] = [w / 2 + 0.7, 2.9, -d + 1.1, h - 0.15, h + 1.7, 2.4];
    const zm = (z0 + z1) / 2;
    const quad = (p: [V3, V3, V3, V3], l: number) => t.tin.quad(p, [[0, 0], [l, 0], [l, 1.6], [0, 1.6]], ['#5a6270'], [0.92, 0.92, 1.08, 1.08]);
    quad([[-x, y0, z0], [x, y0, z0], [x - k, y1, zm], [-x + k, y1, zm]], w);
    quad([[x, y0, z1], [-x, y0, z1], [-x + k, y1, zm], [x - k, y1, zm]], w);
    quad([[x, y0, z0], [x, y0, z1], [x - k, y1, zm], [x - k, y1, zm]], d);
    quad([[-x, y0, z1], [-x, y0, z0], [-x + k, y1, zm], [-x + k, y1, zm]], d);
    t.plain.box(0, y0 - 0.04, zm, x * 2, 0.1, z0 - z1, { color: '#3a404c' });
    t.plain.box(0, y1 + 0.02, zm, (x - k) * 2 + 0.2, 0.14, 0.24, { color: '#7a8290' });
  }
  for (const x of [-3.4, 3.4]) { t.win(x, 1.55, 2.02, 1.7, 1.3, 0); for (const e of [-1, 1]) { t.plain.box(x + e * 0.9, 1.55, 2.03, 0.12, 1.5, 0.1, { color: '#3d6b4f' }); t.plain.box(x, 1.55 + e * 0.7, 2.03, 1.9, 0.12, 0.1, { color: '#3d6b4f' }); } }
  for (const x of [-0.55, 0.55]) t.win(x, 1.1, 2.02, 1, 2.2, 4);
  for (const x of [-1.12, 0, 1.12]) t.plain.box(x, 1.12, 2.04, 0.12, 2.3, 0.1, { color: '#3d6b4f' });
  t.label('station', 0, 2.62, 2.06, 2.7);
  { const v = t.world(0, 2.2, 2.7); lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.4 }); }
  // 站名牌
  t.at(-3.7, 0.46, 30.2, Math.PI / 2);
  for (const x of [-1, 1]) t.plain.box(x, 0.7, 0, 0.09, 1.5, 0.09, { color: '#3d424c' });
  t.plain.box(0, 1.35, 0, 2.3, 1.2, 0.08, { color: '#2a2e36' });
  t.label('board', 0, 1.35, 0.05, 2.2);
  t.at(-3.7, 0.46, 34, Math.PI / 2);
  bench(t);
  for (const z of [28, 45]) { t.at(-4.2, 0.46, z); lampPost(t, lampsAt); }
  for (const z of [32.2, 45.8]) { t.at(-4.6, 0.46, z); pot(t, plants, 0, 0, 1.5, r); }
}
// 路燈：綠色燈杆、圓圓的燈
export function lampPost(t: Town, lampsAt: Lamp[], r = 1.25): void {
  t.plain.cyl(0, 0, 0, 0.11, 0.08, 0.3, 8, '#2f4a3c');
  t.plain.cyl(0, 0.3, 0, 0.05, 0.04, 2.35, 8, '#3a5a48');
  t.plain.cyl(0, 2.62, 0, 0.1, 0.13, 0.06, 8, '#2f4a3c');
  t.lamp.cyl(0, 2.68, 0, 0.11, 0.17, 0.18, 8, '#ffffff');
  t.lamp.cyl(0, 2.86, 0, 0.17, 0.1, 0.13, 8, '#ffffff');
  t.plain.cyl(0, 2.98, 0, 0.2, 0.04, 0.12, 8, '#2f4a3c');
  const v = t.world(0, 2.6, 0);
  lampsAt.push({ x: v.x, y: v.y, z: v.z, r });
}
// 鐵軌進山的隧道口：紅磚拱、石頭擋土牆
export function portal(t: Town, d: number, face: 1 | -1): void {
  const p = TRACK.at(d);
  t.at(p.x, p.y, p.z, Math.atan2(p.tx * face, p.tz * face));
  const [R, base] = [TUBE.r, TUBE.base];
  const N = 12;
  const arc = (k: number, q: number): V3 => { const a = Math.PI * (1 - k / N); return [Math.cos(a) * q, base + Math.sin(a) * q, 0.12]; };
  for (let k = 0; k < N; k += 1) {
    const [a, b, c, e0] = [arc(k, R), arc(k + 1, R), arc(k + 1, R + 0.55), arc(k, R + 0.55)];
    t.brick.quad([b, a, e0, c], [[0, 0], [0.5, 0], [0.5, 0.4], [0, 0.4]], [k % 2 ? '#b8694c' : '#a85c42'], [1], [0, 0, 1]);
    const [e, f] = [arc(k, R + 0.55), arc(k + 1, R + 0.55)];
    t.stone.quad([[e[0], e[1], 0.08], [f[0], f[1], 0.08], [f[0], 5.6, 0.08], [e[0], 5.6, 0.08]].reverse() as [V3, V3, V3, V3], [[e[0] * 0.6, e[1] * 0.6], [f[0] * 0.6, f[1] * 0.6], [f[0] * 0.6, 3.4], [e[0] * 0.6, 3.4]], ['#97917f'], [0.9], [0, 0, 1]);
  }
  for (const s of [-1, 1]) {
    t.brick.box(s * (R + 0.27), base / 2 - 0.5, 0, 0.55, base + 1, 0.3, { color: '#a85c42', ao: 0.7 });
    t.stone.box(s * (R + 2.2), 2.2, -0.1, 3.3, 6.8, 0.36, { color: '#97917f', ao: 0.6 });
  }
  t.stone.box(0, 5.75, 0, 11.4, 0.34, 0.7, { color: '#aaa492' });
  // 洞口後面的頂：蓋住地面挖開的那一塊
  t.stone.box(0, 5.2, -2.6, 7.4, 0.9, 5, { color: '#7f8a5a' });
}
// 隧道裡：一圈一圈的磚，每隔幾公尺一盞燈（自己有光，不靠太陽）
const TUBE = { r: 2.05, base: 1.9 };
export function tunnel(t: Town, g: Geo): void {
  const [N, STEP, EVERY] = [9, 1.1, 6.6];
  const n = Math.ceil((PORTAL2 - PORTAL) / STEP);
  const ring = (i: number): V3[] => {
    const p = TRACK.at(PORTAL + ((PORTAL2 - PORTAL) * i) / n);
    const at = (x: number, y: number): V3 => [p.x + p.tz * x, p.y + y, p.z - p.tx * x];
    return [at(-TUBE.r, -0.2), ...Array.from({ length: N + 1 }, (_, k) => { const a = Math.PI * (1 - k / N); return at(Math.cos(a) * TUBE.r, TUBE.base + Math.sin(a) * TUBE.r); }), at(TUBE.r, -0.2)];
  };
  t.at(0, 0, 0);
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [ring(i), ring(i + 1)];
    const lit = (j: number) => { const d = (((j * STEP) % EVERY) + EVERY) % EVERY; const near = Math.min(d, EVERY - d); const mouth = Math.max(0, 1 - Math.min(j, n - j) / 5); return 0.16 + 0.75 * Math.exp(-near * 0.75) + 0.3 * mouth; };
    for (let k = 0; k + 1 < a.length; k += 1) {
      const tone = k < 1 || k + 2 >= a.length ? '#8f8a80' : ['#b0705a', '#ab6b55', '#b4745e'][(i * 2 + k) % 3]!;
      const [w0, w1] = [i * STEP * 0.5, (i + 1) * STEP * 0.5];
      const [u, v] = [lit(i), lit(i + 1)];
      g.quad([a[k]!, b[k]!, b[k + 1]!, a[k + 1]!], [[w0, k * 0.4], [w1, k * 0.4], [w1, k * 0.4 + 0.4], [w0, k * 0.4 + 0.4]], [tone], [u, v, v, u], undefined, true);
      g.quad([b[k]!, a[k]!, a[k + 1]!, b[k + 1]!], [[w1, k * 0.4], [w0, k * 0.4], [w0, k * 0.4 + 0.4], [w1, k * 0.4 + 0.4]], [tone], [v, u, u, v], undefined, true);
    }
  }
  for (let d = PORTAL + EVERY; d < PORTAL2 - 1; d += EVERY) { const p = TRACK.at(d); t.at(p.x, p.y, p.z, Math.atan2(p.tx, p.tz)); for (const s of [-1, 1]) t.lamp.box(s * 1.93, 2.1, 0, 0.12, 0.2, 0.3, { color: '#ffffff' }); }
}
// 瀑布那一頭：鐵軌的盡頭、河邊的欄杆
export function lookout(t: Town, lampsAt: Lamp[]): void {
  const e = TRACK.at(TRACK.LENGTH - 0.5);
  t.at(e.x, e.y, e.z, Math.atan2(e.tx, e.tz));
  t.wood.box(0, 0.85, 0, 2.3, 0.34, 0.24, { color: '#7a5236', along: true });
  for (const s of [-1, 1]) { t.wood.box(s * 0.7, 0.4, 0, 0.2, 1.1, 0.2, { color: '#5f4030' }); t.plain.box(s * 0.7, 0.85, -0.13, 0.36, 0.26, 0.03, { color: '#c8322a' }); }
  for (let d = PORTAL2 + 4; d < TRACK.LENGTH; d += 2) {
    const [p, q] = [TRACK.at(d), TRACK.at(d + 2)];
    for (const s of [-1, 1]) {
      const side = (v: typeof p): V3 => [v.x + v.tz * s * 2.5, v.y - 0.3, v.z - v.tx * s * 2.5];
      const [a, b] = [side(p), side(q)];
      t.at(...a);
      t.wood.cyl(0, -0.4, 0, 0.07, 0.06, 1.4, 7, '#7a5a3c', 0.7, '#8f6c48');
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (const h of [0.5, 0.88]) t.in(0, h, 0, Math.atan2(b[0] - a[0], b[2] - a[2]), () => t.wood.cyl(0, 0, 0, 0.04, 0.04, len, 6, '#8f6c48'), Math.PI / 2);
    }
  }
  for (const d of [PORTAL2 + 5, TRACK.LENGTH - 2]) { const p = TRACK.at(d); t.at(p.x - p.tz * 2.7, p.y - 0.3, p.z + p.tx * 2.7); lampPost(t, lampsAt); }
}

// ── 觀景敞車：沒有車頂，兩排木頭椅子，可以搭 ──
export const OPEN_SEAT = [0.5, 1.17, -0.3] as const;
export function openCar(t: Town, lamp: Geo, tail: Geo): void {
  const [L, W] = [CAR.len / 2, CAR.half];
  t.at(0, 0, 0);
  lamp.at(0, 0, 0);
  tail.at(0, 0, 0);
  bogies(t);
  t.plain.box(0, 0.7, 0, W * 2 - 0.06, 0.07, L * 2 - 0.1, { color: '#8f6c48', top: '#a87c50' });
  for (let k = 0; k < 14; k += 1) t.plain.box(0, 0.738, -L + 0.36 + k * 0.61, W * 2 - 0.1, 0.006, 0.025, { color: '#6a4c32' });
  // 矮矮的車身：白、藍腰帶、橘線，上面一根扶手
  for (const s of [-1, 1]) {
    t.plain.box(s * W, 0.98, 0, 0.07, 0.56, L * 2, { color: '#f4f2ea', ao: 0.9 });
    t.plain.box(s * (W + 0.006), 1.06, 0, 0.08, 0.2, L * 2 + 0.01, { color: '#1f5fa8' });
    t.plain.box(s * (W + 0.008), 0.92, 0, 0.08, 0.05, L * 2 + 0.01, { color: '#f08a2a' });
    t.plain.box(s * W, 1.46, 0, 0.05, 0.05, L * 2, { color: '#f2c02a' });
    for (let k = 0; k < 8; k += 1) t.plain.box(s * W, 1.36, -L + 0.06 + (k * (L * 2 - 0.12)) / 7, 0.04, 0.24, 0.04, { color: '#f2c02a' });
  }
  for (const e of [-1, 1]) {
    t.plain.box(0, 0.98, e * L, W * 2 + 0.03, 0.58, 0.08, { color: '#f2c02a', ao: 0.85 });
    t.plain.box(0, 1.46, e * L, W * 2, 0.05, 0.05, { color: '#f2c02a' });
    for (const x of [-0.58, 0, 0.58]) t.plain.box(x, 1.36, e * L, 0.04, 0.24, 0.04, { color: '#f2c02a' });
    t.plain.box(0, 0.7, e * (L + 0.2), 0.24, 0.2, 0.3, { color: '#54565e' });
  }
  for (const s of [-1, 1]) {
    t.plain.box(s * 0.82, 1.02, L + 0.05, 0.44, 0.24, 0.05, { color: '#2a2e36' });
    lamp.box(s * 0.74, 1.02, L + 0.085, 0.2, 0.18, 0.03, { color: '#ffffff' });
    tail.box(s * 0.95, 1.02, L + 0.085, 0.12, 0.14, 0.03, { color: '#ffffff' });
  }
  // 椅子：面向瀑布那一頭，左右各一張，中間走道
  for (const z of SEAT_ROWS) for (const s of [-1, 1]) {
    for (const k of [0, 1, 2]) t.plain.box(s * 0.62, 1.14, z - 0.15 + k * 0.15, 0.84, 0.05, 0.13, { color: k % 2 ? '#c08a56' : '#b57f4c' });
    for (const k of [0, 1]) t.plain.box(s * 0.62, 1.34 + k * 0.17, z - 0.25 - k * 0.02, 0.84, 0.13, 0.04, { color: '#b57f4c' });
    for (const x of [0.24, 1]) { t.plain.box(s * x, 0.92, z, 0.05, 0.4, 0.38, { color: '#3a3d45' }); t.plain.box(s * x, 1.32, z - 0.28, 0.05, 0.5, 0.04, { color: '#3a3d45' }); }
  }
}
export const SEAT_ROWS = [2.7, 1.2, -0.3, -1.8, -3.3] as const;
function bogies(t: Town): void {
  const [L, W] = [CAR.len / 2, CAR.half];
  for (const z of [-L * 0.62, L * 0.62]) {
    t.plain.box(0, 0.42, z, 1.5, 0.2, 1.9, { color: DARK });
    for (const e of [-0.62, 0.62]) for (const s of [-1, 1]) t.in(s * 0.52 - (s > 0 ? 0 : 0.1), 0.3, z + e, 0, () => t.plain.cyl(0, 0, 0, 0.3, 0.3, 0.1, 12, '#3c3e44', 1, '#8a8e96'), 0, -Math.PI / 2);
    for (const s of [-1, 1]) t.plain.box(s * 0.74, 0.4, z, 0.08, 0.16, 1.7, { color: '#4a4c54' });
  }
  t.plain.box(0, 0.42, 0, 1.7, 0.34, 2.4, { color: '#34363c' });
  t.plain.box(0, 0.66, 0, W * 2 - 0.12, 0.14, L * 2 - 0.06, { color: '#54565e' });
}

// ── 平溪線的柴聯車：白色車身、藍色腰帶、橘色細線，車頭下半黃色。原點在軌頂，車頭朝 +z ──
export const CAR = { len: 8.7, half: 1.16, gap: 0.5 };
export function railcar(t: Town, cab: boolean, lamp: Geo, tail: Geo): void {
  const [L, W] = [CAR.len / 2, CAR.half];
  t.at(0, 0, 0);
  lamp.at(0, 0, 0);
  tail.at(0, 0, 0);
  // 轉向架、輪子、車底的設備
  bogies(t);
  // 車身
  t.plain.box(0, 1.55, 0, W * 2, 1.68, L * 2, { color: '#f4f2ea', ao: 0.9 });
  t.plain.box(0, 1.17, 0, W * 2 + 0.024, 0.34, L * 2 + 0.024, { color: '#1f5fa8' });
  t.plain.box(0, 0.965, 0, W * 2 + 0.028, 0.07, L * 2 + 0.028, { color: '#f08a2a' });
  t.plain.box(0, 2.43, 0, W * 2 - 0.1, 0.12, L * 2 - 0.02, { color: '#d6d9dc' });
  t.plain.box(0, 2.54, 0, W * 2 - 0.5, 0.12, L * 2 - 0.12, { color: '#c9ccd2', top: '#d8dbe0' });
  for (const z of [-L * 0.45, L * 0.45]) { t.plain.box(0, 2.7, z, 1.1, 0.22, 1.7, { color: '#b4b8be', top: '#c6cacf' }); for (let k = 0; k < 5; k += 1) t.plain.box(0, 2.815, z - 0.6 + k * 0.3, 0.9, 0.02, 0.08, { color: '#7a8088' }); }
  for (const s of [-1, 1]) t.in(s * W, 0, 0, (s * Math.PI) / 2, () => {
    // 門兩個、中間一排窗
    for (const x of [-L + 1.35, L - 1.35]) {
      t.plain.box(x, 1.58, 0.005, 1.02, 1.6, 0.03, { color: '#c9ccd2' });
      for (const e of [-0.25, 0.25]) t.win(x + e, 1.86, 0.026, 0.36, 0.76, 5);
      t.plain.box(x, 1.58, 0.025, 0.03, 1.6, 0.02, { color: '#6a7078' });
    }
    for (let k = 0; k < 5; k += 1) { const x = -1.92 + k * 0.96; t.plain.box(x, 1.86, 0.004, 0.86, 0.68, 0.02, { color: '#9aa0a8' }); t.win(x, 1.86, 0.02, 0.78, 0.6, 5); }
    for (const x of [-L + 0.42, L - 0.42]) t.win(x, 1.86, 0.015, 0.44, 0.56, 5);
  });
  // 兩頭：有駕駛座的那頭是大玻璃、黃色的車頭
  t.in(0, 0, L, 0, () => {
    if (!cab) { t.plain.box(0, 1.5, 0.12, 0.9, 1.6, 0.3, { color: '#3a3d45' }); return; }
    t.plain.box(0, 0.98, 0.03, W * 2 + 0.03, 0.62, 0.1, { color: '#f2c02a', ao: 0.85 });
    t.plain.box(0, 1.3, 0.035, W * 2 + 0.035, 0.08, 0.1, { color: '#1f5fa8' });
    t.plain.box(0, 1.86, 0.02, W * 2 - 0.2, 0.86, 0.05, { color: '#26323c' });
    for (const x of [-0.72, 0.72]) t.win(x, 1.86, 0.05, 0.7, 0.72, 5);
    t.plain.box(0, 1.62, 0.04, 0.66, 1.36, 0.06, { color: '#e4e2da' });
    t.win(0, 1.9, 0.075, 0.42, 0.6, 5);
    t.plain.box(0, 2.42, 0.03, 1, 0.24, 0.1, { color: '#1c2a3a' });
    t.label('route', 0, 2.42, 0.085, 0.84);
    t.plain.box(0, 0.6, 0.1, W * 2 - 0.3, 0.2, 0.2, { color: '#3a3d45' });
    t.plain.box(0, 0.7, 0.24, 0.24, 0.2, 0.2, { color: '#54565e' });
    for (const s of [-1, 1]) {
      t.plain.box(s * 0.82, 1.02, 0.08, 0.44, 0.24, 0.05, { color: '#2a2e36' });
      lamp.box(s * 0.74, 1.02, L + 0.11, 0.2, 0.18, 0.03, { color: '#ffffff' });
      tail.box(s * 0.95, 1.02, L + 0.11, 0.12, 0.14, 0.03, { color: '#ffffff' });
    }
  });
  t.in(0, 0, -L, Math.PI, () => { t.plain.box(0, 1.5, 0.12, 0.9, 1.6, 0.3, { color: '#3a3d45' }); });
}

// ── 靜安吊橋 ──
export interface BridgeParts { wood: Geo; steel: Geo; bulb: Geo }
const deckAt = (k: number) => -BRIDGE.sag * 4 * k * (1 - k);
export function bridge(t: Town, p: BridgeParts, lampsAt: Lamp[], solid: Spot[], r: Rand): void {
  const { x0, x1, z } = BRIDGE;
  const L = x1 - x0;
  const HW = 1.18;
  const TOP = 4.35;
  p.wood.at(0, 0, 0);
  p.steel.at(0, 0, 0);
  p.bulb.at(0, 0, 0);
  // 木板一片一片，顏色有深有淺；底下兩根縱樑
  const n = Math.round(L / 0.24);
  for (let i = 0; i < n; i += 1) {
    const x = x0 + ((i + 0.5) / n) * L;
    p.wood.box(x, deckAt((i + 0.5) / n) - 0.035, z + (r() - 0.5) * 0.03, 0.215, 0.07, HW * 2, { color: pick(['#a07a50', '#8f6b45', '#ae885c', '#7f5e3e', '#987248'], r()), along: true, ao: 0.8 });
  }
  const rod = (a: V3, b: V3, rad: number, color: string, g: Geo, sides = 5) => { const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length(); g.at(a[0], a[1], a[2], Math.atan2(d.x, d.z), Math.acos(Math.min(1, Math.max(-1, d.y / len)))); g.cyl(0, 0, 0, rad, rad, len, sides, color); };
  const main = (k: number) => 1.18 + (TOP - 1.18) * (2 * k - 1) ** 2 - BRIDGE.sag * 0.7;
  const N = 22;
  for (const s of [-1, 1]) {
    const e = z + s * (HW + 0.06);
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [i / N, (i + 1) / N];
      const [xa, xb] = [x0 + a * L, x0 + b * L];
      rod([xa, deckAt(a) - 0.14, z + s * HW * 0.8], [xb, deckAt(b) - 0.14, z + s * HW * 0.8], 0.06, '#5f6670', p.steel);
      // 主索、扶手、下面的鋼索
      rod([xa, main(a) + (a === 0 ? BRIDGE.sag * 0.7 : 0), e], [xb, main(b) + (b === 1 ? BRIDGE.sag * 0.7 : 0), e], 0.05, '#4a4f58', p.steel, 6);
      rod([xa, deckAt(a) + 1.05, e], [xb, deckAt(b) + 1.05, e], 0.034, '#8d939c', p.steel);
      rod([xa, deckAt(a) + 0.55, e], [xb, deckAt(b) + 0.55, e], 0.016, '#8d939c', p.steel, 4);
      rod([xa, deckAt(a) + 0.12, e], [xb, deckAt(b) + 0.12, e], 0.016, '#8d939c', p.steel, 4);
      // 晚上亮的小燈泡：掛在主索上
      for (const k of [0.25, 0.75]) p.bulb.cyl(xa + (xb - xa) * k, main(a) + (main(b) - main(a)) * k - 0.17, e, 0.045, 0.06, 0.1, 6, '#ffffff');
      // 吊桿；扶手的網
      if (i) rod([xa, deckAt(a) - 0.1, e], [xa, main(a), e], 0.02, '#6a707a', p.steel, 4);
      rod([xa, deckAt(a) + 0.12, e], [xb, deckAt(b) + 1.05, e], 0.009, '#9aa0a8', p.steel, 3);
      rod([xb, deckAt(b) + 0.12, e], [xa, deckAt(a) + 1.05, e], 0.009, '#9aa0a8', p.steel, 3);
    }
  }
  // 兩頭的白色水泥門型橋塔、紅字的橋名
  for (const [x, out] of [[x0, -1], [x1, 1]] as const) {
    t.at(x, 0, z, out < 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const s of [-1, 1]) {
      t.wall.box(s * (HW + 0.3), 1.2, 0, 0.44, 6.6, 0.5, { color: '#e4e0d6', ao: 0.7 });
      t.plain.box(s * (HW + 0.3), 4.6, 0, 0.6, 0.22, 0.66, { color: '#c8102e' });
      t.wall.box(s * (HW + 0.3), 0.3, 0, 0.6, 0.6, 0.66, { color: '#cfcabd', ao: 0.7 });
      t.lamp.cyl(s * (HW + 0.3), 4.72, 0, 0.11, 0.11, 0.2, 8, '#ffffff');
      const v = t.world(s * (HW + 0.3), 4.4, 0.5);
      if (s > 0) lampsAt.push({ x, y: v.y - 0.8, z, r: 1.5 });
      solid.push({ x, z: z + s * (HW + 0.3), r: 0.5 });
    }
    t.wall.box(0, 3.72, 0, HW * 2 + 0.3, 0.72, 0.4, { color: '#e4e0d6' });
    t.label('bridge', 0, 3.72, 0.21, 2.3);
    t.in(0, 3.72, -0.21, Math.PI, () => { t.label('bridge', 0, 0, 0, 2.3); });
    // 橋台
    t.stone.box(0, -2.3, 0.7, HW * 2 + 1.7, 4.5, 2.6, { color: '#a8a294', ao: 0.45 });
    // 往後拉的鋼索、地錨
    for (const s of [-1, 1]) { t.rod([s * (HW + 0.3), 4.3, 0.1], [s * (HW + 0.75), 0.25, 3.4], 0.045, '#4a4f58'); t.stone.box(s * (HW + 0.78), 0.15, 3.5, 0.6, 0.7, 0.8, { color: '#b4ae9e', ao: 0.7 }); }
  }
}

// 河邊的石階：一階一階往下到水邊；回傳階面的高度
export function riverSteps(g: Geo, r: Rand): void {
  const { x, z0, z1, rise, run, n } = STEPS;
  g.at(0, 0, 0);
  for (let i = 0; i < n; i += 1) {
    const y = -(i + 0.0) * rise;
    for (let z = z0; z < z1 - 0.1;) {
      const w = Math.min(z1 - z, 0.8 + r() * 0.7);
      g.box(x + (i + 0.5) * run, y - 0.6, z + w / 2, run + 0.02, 1.2 + r() * 0.012, w - 0.02, { color: pick(['#c9c1ae', '#bdb5a2', '#d2cab8', '#b2aa98'], r()), ao: 0.6, noBottom: true });
      z += w;
    }
    for (const z of [z0 - 0.25, z1 + 0.25]) g.box(x + (i + 0.5) * run, y - 0.45, z, run + 0.02, 1.12, 0.46, { color: '#9a9282', ao: 0.6, top: '#b8b0a0' });
  }
}

// 礦車：短短一段鐵軌、一車煤、小牌子
export function coalCart(t: Town): void {
  for (let k = 0; k < 7; k += 1) t.wood.box(-1.5 + k * 0.5, 0.04, 0, 0.16, 0.08, 1.2, { color: '#5e4630' });
  for (const z of [-0.36, 0.36]) t.plain.box(0, 0.11, z, 3.4, 0.07, 0.06, { color: '#8a8078', top: '#a0a6ae' });
  for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) t.in(x, 0.3, z - 0.04, 0, () => t.plain.cyl(0, 0, 0, 0.17, 0.17, 0.08, 10, '#2b2d33', 1, '#6a6e76'), Math.PI / 2);
  const [a, b, y0, y1] = [0.62, 0.88, 0.42, 1.14];
  const [c, d] = [0.4, 0.55];
  const side = (p: [V3, V3, V3, V3], s: number) => t.plain.quad(p, [[0, 0], [1, 0], [1, 1], [0, 1]], ['#4a4f58'], [s * 0.8, s * 0.8, s, s]);
  side([[-a, y0, c], [a, y0, c], [b, y1, d], [-b, y1, d]], 1);
  side([[a, y0, -c], [-a, y0, -c], [-b, y1, -d], [b, y1, -d]], 0.9);
  side([[a, y0, c], [a, y0, -c], [b, y1, -d], [b, y1, d]], 0.8);
  side([[-a, y0, -c], [-a, y0, c], [-b, y1, d], [-b, y1, -d]], 0.95);
  for (const z of [-d, d]) t.plain.box(0, y1, z, b * 2 + 0.1, 0.07, 0.07, { color: '#6a707a' });
  for (const x of [-b, b]) t.plain.box(x, y1, 0, 0.07, 0.07, d * 2 + 0.1, { color: '#6a707a' });
  const r = seeded(77);
  for (let k = 0; k < 46; k += 1) { const q = r() * 6.3; const e = Math.sqrt(r()); t.plain.box(Math.sin(q) * e * 0.76, 1.1 + (1 - e) * 0.26 + r() * 0.05, Math.cos(q) * e * 0.44, 0.17, 0.14, 0.16, { color: pick(['#1c1c20', '#2a2a30', '#141418'], r()), top: pick(['#3a3a42', '#26262c'], r()) }); }
  t.in(1.5, 0, 0.45, 0.2, () => { t.wood.box(0, 0.35, 0, 0.07, 0.7, 0.07, { color: '#6a4a2a' }); t.wood.box(0, 0.86, 0, 0.74, 0.4, 0.05, { color: '#6a4a2a' }); t.label('coal', 0, 0.86, 0.03, 0.68); });
}

// 花生捲冰淇淋的攤車
export function peanutCart(t: Town, lampsAt: Lamp[]): void {
  t.wood.box(0, 0.62, 0, 2.1, 0.62, 0.9, { color: '#e8a020', ao: 0.75, along: true });
  t.wood.box(0, 0.96, 0, 2.25, 0.07, 1.02, { color: '#b5804a', along: true });
  for (const s of [-1, 1]) t.in(s * 0.72, 0.3, -0.4, 0, () => { t.plain.cyl(0, 0, 0, 0.3, 0.3, 0.07, 14, '#26262c', 1, '#c9ccd2'); }, Math.PI / 2);
  for (const s of [-1, 1]) t.in(s * 0.72, 0.3, 0.46, 0, () => { t.plain.cyl(0, 0, 0, 0.3, 0.3, 0.07, 14, '#26262c', 1, '#c9ccd2'); }, Math.PI / 2);
  for (const x of [-1, 1]) for (const z of [-0.42, 0.42]) t.plain.box(x, 1.62, z, 0.06, 1.4, 0.06, { color: '#d6dae2' });
  for (let k = 0; k < 8; k += 1) { const x = -1.24 + k * 0.31; t.tin.quad([[x, 2.24, 0.78], [x + 0.31, 2.24, 0.78], [x + 0.31, 2.52, 0], [x, 2.52, 0]], [[0, 0], [0.1, 0], [0.1, 0.5], [0, 0.5]], [k % 2 ? '#fff4dc' : '#e8a020'], [1]); t.tin.quad([[x + 0.31, 2.24, -0.78], [x, 2.24, -0.78], [x, 2.52, 0], [x + 0.31, 2.52, 0]], [[0, 0], [0.1, 0], [0.1, 0.5], [0, 0.5]], [k % 2 ? '#fff4dc' : '#e8a020'], [1]); t.plain.box(x + 0.155, 2.17, 0.78, 0.31, 0.16, 0.02, { color: k % 2 ? '#fff4dc' : '#e8a020' }); }
  t.label('peanut', 0, 0.63, 0.456, 1.95);
  // 一大塊花生糖（刨子放在上面）、冰淇淋桶、捲好的花生捲、香菜
  t.plain.box(-0.62, 1.1, -0.05, 0.56, 0.22, 0.4, { color: '#c98a4a', top: '#dca45e' });
  t.plain.box(-0.62, 1.24, 0.02, 0.2, 0.06, 0.12, { color: '#7a5434' });
  for (const [x, c] of [[0.02, '#c8a0d8'], [0.32, '#f6e2a4'], [0.62, '#e8d2b0']] as const) t.plain.cyl(x, 0.99, -0.12, 0.13, 0.13, 0.2, 10, '#c9ccd2', 1, c);
  for (let k = 0; k < 3; k += 1) t.plain.box(0.1 + k * 0.26, 1.04, 0.3, 0.2, 0.09, 0.09, { color: '#f4ead2' });
  t.plain.box(0.86, 1.07, 0.1, 0.2, 0.14, 0.24, { color: '#5f9a4a', top: '#7ab86a' });
  t.lamp.cyl(0, 2.05, 0.1, 0.07, 0.07, 0.12, 8, '#ffffff');
  const v = t.world(0, 1.9, 0.6);
  lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.4 });
}

// ── 觀瀑台：木棧板、欄杆、長椅、花盆、解說牌、石碑 ──
export function deck(t: Town, plants: Plants, lampsAt: Lamp[], solid: Spot[], r: Rand): void {
  const s0 = DECK.from - 0.9;
  const half = 5.75;
  const y = DECK_Y;
  const D = 0.27;
  for (let s = s0; s < LENGTH + 0.4; s += D) {
    const f = frameAt(s + D / 2);
    t.at(f.x, y, f.z, Math.atan2(-f.tx, -f.tz));
    const h = Math.min(half, halfWidth(Math.min(s, LENGTH - 0.2)) + 0.3);
    const cut = -h + r() * h * 2;
    t.wood.box((-h + cut) / 2, -0.045, 0, cut + h - 0.012, 0.09, D - 0.02, { color: pick(['#a6784a', '#9a6e44', '#b28454', '#8f663e'], r()), along: true, ao: 0.8 });
    t.wood.box((h + cut) / 2, -0.045, 0, h - cut - 0.012, 0.09, D - 0.02, { color: pick(['#a6784a', '#9a6e44', '#b28454', '#8f663e'], r()), along: true, ao: 0.8 });
  }
  // 外圍的欄杆
  const rim: [number, number][] = [[DECK.from + 0.4, -half], [LENGTH + 0.35, -half], [LENGTH + 0.35, half], [DECK.from + 0.4, half]];
  for (let k = 0; k < 3; k += 1) {
    const [a, b] = [toWorld(...rim[k]!), toWorld(...rim[k + 1]!)];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(len / 1.5));
    t.at(a.x, y, a.z, Math.atan2(b.x - a.x, b.z - a.z));
    for (let i = 0; i <= n; i += 1) {
      const z = (i / n) * len;
      t.wood.box(0, 0.5, z, 0.12, 1.06, 0.12, { color: '#7a5634', ao: 0.7, top: '#8f6a44' });
      // 底下撐著的柱子
      if (i % 2 === 0) t.wood.box(0, -2.2, z, 0.2, 4.3, 0.2, { color: '#5f452c', ao: 0.4 });
    }
    t.wood.box(0, 1.03, len / 2, 0.17, 0.06, len + 0.14, { color: '#8a6a42' });
    for (const h of [0.36, 0.68]) t.wood.box(0, h, len / 2, 0.05, 0.07, len, { color: '#7a5634' });
    t.wood.box(0, -0.2, len / 2, 0.16, 0.24, len, { color: '#6a4a2a' });
  }
  const put = (s: number, lat: number, turn: number, rad: number, draw: () => void) => { const q = t.stand(s, lat, y, turn); draw(); if (rad) solid.push({ ...q, r: rad }); };
  for (const [s, lat] of [[LENGTH - 0.4, -5], [LENGTH - 0.4, 5], [DECK.from + 1, 5]] as const) put(s, lat, 0, 0.6, () => {
    t.wood.box(0, 0.22, 0, 1, 0.44, 0.5, { color: '#7a5634', ao: 0.7, top: '#4a3a2c' });
    const q = t.world(0, 0.62, 0);
    blob(plants.green, { x: q.x, y: q.y, z: q.z, rx: 0.5, ry: 0.28, n: 20, size: 0.4, tones: ['#ffffff', '#eaffd8', '#d8f0c8'] }, r, 0.4);
    for (let k = 0; k < 7; k += 1) t.plain.box(-0.4 + r() * 0.8, 0.72 + r() * 0.16, (r() - 0.5) * 0.4, 0.09, 0.08, 0.09, { color: pick(['#ff8fb8', '#f6c945', '#e8402e'], r()) });
  });
  // 解說牌、石碑
  put(DECK.from + 1.9, 5, -0.9, 0.6, () => {
    for (const x of [-0.5, 0.5]) t.plain.box(x, 0.45, 0, 0.07, 0.9, 0.07, { color: '#4a4f58' });
    t.in(0, 1.05, 0, 0, () => { t.plain.box(0, 0, 0, 1.4, 0.82, 0.06, { color: '#2f5a3e' }); t.plain.box(0, 0, 0.035, 1.26, 0.68, 0.01, { color: '#f4efe2' }); t.plain.box(-0.3, 0.02, 0.045, 0.5, 0.44, 0.01, { color: '#8fc7d0' }); for (let k = 0; k < 6; k += 1) t.plain.box(-0.5 + k * 0.08, 0.04, 0.052, 0.035, 0.36, 0.01, { color: '#ffffff' }); for (let k = 0; k < 5; k += 1) t.plain.box(0.32, 0.22 - k * 0.11, 0.045, 0.5 - (k % 2) * 0.12, 0.035, 0.01, { color: '#6a6e76' }); }, -0.35);
  });
  put(DECK.from + 0.9, -4.7, 0.35, 0.9, () => {
    rock(t.stone, 0, 0, 0, 0.95, 2.1, 0.42, r, '#a19b8e', false);
    t.label('stone', 0, 1.05, 0.46, 0.46);
  });
  for (const [s, lat] of [[LENGTH - 0.3, 3.2], [LENGTH - 0.3, -5.4], [DECK.from + 0.2, 2.6]] as const) put(s, lat, 0, 0.35, () => lampPost(t, lampsAt, 1.1));
}

// ── 石頭 ──
const ROCK = ['#8d8a82', '#7d7a74', '#9a968c', '#85837f', '#a09a8e'];
export function rock(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, r: Rand, tone = pick(ROCK, r()), world = true, moss = 0.35): void {
  const [N, K] = [9, 4];
  const a0 = world ? r() * 6.3 : 0;
  const wob = Array.from({ length: (K + 1) * N }, () => 0.82 + r() * 0.32);
  const at = (i: number, k: number): V3 => {
    const t = k / K;
    const a = (i / N) * Math.PI * 2;
    const q = k === K ? 0.03 : Math.sqrt(1 - (t * 0.97) ** 2.6) * wob[k * N + (i % N)]!;
    const [u, v] = [Math.sin(a) * w * q, Math.cos(a) * d * q];
    return [x + u * Math.cos(a0) + v * Math.sin(a0), y - 0.2 * h + t * 1.2 * h * (0.92 + 0.08 * wob[(i % N) + N]!), z - u * Math.sin(a0) + v * Math.cos(a0)];
  };
  for (let k = 0; k < K; k += 1) for (let i = 0; i < N; i += 1) {
    const green = k >= 2 && r() < moss;
    g.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[i * 0.4, k * 0.4], [i * 0.4 + 0.4, k * 0.4], [i * 0.4 + 0.4, k * 0.4 + 0.4], [i * 0.4, k * 0.4 + 0.4]], [green ? pick(['#73903f', '#64813a', '#86a24a'], r()) : tone], [0.66 + k * 0.1, 0.66 + k * 0.1, 0.78 + k * 0.1, 0.78 + k * 0.1], undefined, world);
  }
}
export interface Boulder extends Spot { y: number }
export function riverRocks(g: Geo, r: Rand): Boulder[] {
  const list: Boulder[] = [];
  const put = (x: number, z: number, k: number) => { rock(g, x, WATER - 0.25, z, k * (0.9 + r() * 0.5), k * (0.7 + r() * 0.5), k * (0.8 + r() * 0.5), r); list.push({ x, z, r: k, y: WATER }); };
  // 河裡的大石頭、兩岸一排、水潭邊
  for (const [x, z, k] of [[21.4, -26, 1.1], [27.6, -23.6, 1.4], [25.6, -36.4, 1.2], [20.2, -40.2, 0.9], [22.4, -47.6, 1.3], [15.4, -53.6, 1], [27.4, -13.6, 1.5], [22.6, -17, 1], [17.6, -60, 1.1], [13.6, -65.4, 0.8], [20.4, -73.6, 1.5], [12.4, -77.6, 1.9], [13.4, -84, 1.5], [42.4, -79.6, 2], [44, -85.6, 1.7], [24.4, -90.6, 1.3], [33.6, -90.8, 1.5], [38.6, -89.4, 1.1], [18, -89.8, 1.2], [36.8, -76.6, 1]] as const) put(x, z, k);
  for (let z = 22; z > -92; z -= 1.9) for (const s of [-1, 1]) {
    const x = riverX(z) + s * (riverHalf(z) + 0.1 + r() * 1.1);
    if (Math.abs(z - BRIDGE.z) < 1.6 || (s < 0 && z > STEPS.z0 - 0.8 && z < STEPS.z1 + 0.8) || r() < 0.18) continue;
    const near = nearest(x, z);
    if (near.dist < halfWidth(near.s) + 0.4 && near.s < DECK.from) continue;
    put(x, z + r(), 0.45 + r() * 0.75);
  }
  return list;
}

// ── 植物 ──
const GREENS = [['#ffffff', '#ecffdc', '#d8ecc8'], ['#c4dcb8', '#b0cca8', '#d4e8c4'], ['#f0f6c8', '#e0ecb8', '#ffffff'], ['#a8c8a8', '#98b898', '#bcd8b4']] as const;
export function broadleaf(p: Plants, x: number, z: number, H: number, spread: number, r: Rand, y = landAt(x, z) - 0.15): void {
  const lean = new Vector3((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2);
  const fork = new Vector3(x, y + H * 0.46, z).add(lean);
  limb(p.bark, new Vector3(x, y, z), fork, 0.09 + H * 0.02, 0.07 + H * 0.012, '#9a8a78');
  const tones = pick(GREENS, r());
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + r();
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.6, y + H * (0.64 + r() * 0.18), fork.z + Math.sin(a) * spread * 0.6);
    limb(p.bark, fork, q, 0.07, 0.035, '#9a8a78');
    blob(p.green, { x: q.x, y: q.y + 0.1, z: q.z, rx: spread * 0.56, ry: spread * 0.36, n: 22, size: 0.5 + spread * 0.32, tones }, r);
  }
  blob(p.green, { x: fork.x, y: y + H * 0.92, z: fork.z, rx: spread * 0.62, ry: spread * 0.42, n: 26, size: 0.5 + spread * 0.34, tones }, r);
}
// 筆筒樹：平溪山裡到處都是的大型蕨類，頂上一圈往外彎的大葉子
export function treeFern(p: Plants, x: number, z: number, H: number, r: Rand): void {
  const y = landAt(x, z) - 0.1;
  const top = new Vector3(x + (r() - 0.5) * 0.7, y + H, z + (r() - 0.5) * 0.7);
  limb(p.bark, new Vector3(x, y, z), top, 0.13, 0.1, '#6a5a4a');
  const n = 13;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3;
    const len = 1.7 + r() * 0.7;
    const up = 0.55 + (i % 3) * 0.28;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (k: number, w: number): V3 => { const d = len * k; const h = up * k * 1.6 - 1.25 * k * k * (1.5 - up * 0.4); return [top.x + c * d - s * w, top.y + h - Math.abs(w) * 0.25, top.z + s * d + c * w]; };
    for (let k = 0; k < 4; k += 1) {
      const [u, v] = [k / 4, (k + 1) / 4];
      const w = (t: number) => 0.42 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7;
      // 用葉子的貼圖：一片的上半張
      p.fern.quad([at(u, -w(u)), at(u, w(u)), at(v, w(v)), at(v, -w(v))], [[0.12, 0.15 + u * 0.7], [0.88, 0.15 + u * 0.7], [0.88, 0.15 + v * 0.7], [0.12, 0.15 + v * 0.7]], [pick(['#ffffff', '#e4f4d0', '#d0e8b8'], r())], [0.8, 0.8, 1, 1], [0, 1, 0], true);
    }
  }
}

// 哪裡不能長樹：路、河、鐵軌、房子，還有從吊橋、石階、步道看瀑布的那一片
export function clear(x: number, z: number, pad = 0): boolean {
  if (Math.abs(x) < 11.5 + pad && z > -21 && z < 56) return false;
  const q = TRACK.nearest(x, z);
  if (!inTunnel(q.d, 6) && q.dist < 3.4 + pad) return false;
  if (z > FALLS.z - 2 && Math.abs(x - riverX(z)) < riverHalf(z) + 1.4 + pad) return false;
  if (z <= FALLS.z - 2 && Math.abs(x - FALLS.x) < FALLS.half + 1 + pad) return false;
  if (Math.abs(x - 14) < 5 && z > -36 && z < -21) return false;
  const n = nearest(x, z);
  if (n.dist < halfWidth(n.s) + 0.9 + pad) return false;
  return true;
}
// 河跟步道中間：只長矮的，才看得到瀑布
export const lowOnly = (x: number, z: number): boolean => {
  const n = nearest(x, z);
  return (z < -34 && z > -92 && x < 47 && n.lat < 0 && n.s > BRIDGE.to - 1) || (z < -72 && z > FALLS.z && Math.abs(x - FALLS.x) < 20) || (x > 4 && x < riverX(z) && z < -31 && z > -72) || (x > -6 && x < riverX(z) && z < -62 && z > -79);
};
export function greenery(p: Plants, r: Rand, mobile: boolean): void {
  // 山坡上一團一團的樹冠：近的小、遠的大
  const hills = mobile ? 620 : 1150;
  for (let i = 0; i < hills; i += 1) {
    const [x, z] = [-60 + r() * 140, 66 - r() * 186];
    if (!clear(x, z, 1.6) || lowOnly(x, z)) continue;
    const y = landAt(x, z);
    const far = nearest(x, z).dist;
    if (far < 7 || (far < 14 && y < 1.2 && r() < 0.55)) continue;
    const k = 1.5 + r() * 1.7;
    blob(p.green, { x, y: y + k * 0.62, z, rx: k, ry: k * 0.86, n: far > 30 ? 9 : 14, size: k * 1.15, tones: pick(GREENS, r()) }, r, 0.6);
    if (r() < 0.4) blob(p.green, { x: x + (r() - 0.5) * k, y: y + k * 1.4, z: z + (r() - 0.5) * k, rx: k * 0.6, ry: k * 0.55, n: 8, size: k * 0.95, tones: pick(GREENS, r()) }, r, 0.5);
  }
  // 瀑布左邊的山壁：火車後面那一片
  for (let i = 0; i < (mobile ? 50 : 90); i += 1) {
    const [x, z] = [-30 + r() * 38, -78 - r() * 24];
    if (!clear(x, z, 1.2)) continue;
    const [y, k] = [landAt(x, z), 1.4 + r() * 1.5];
    if (y > 3) blob(p.green, { x, y: y + k * 0.5, z, rx: k, ry: k * 0.86, n: 10, size: k * 1.15, tones: pick(GREENS, r()) }, r, 0.6);
  }
  // 步道兩旁的樹：右邊是林子，左邊靠河只有幾棵
  const taken: Spot[] = [];
  const free = (x: number, z: number, d: number) => taken.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + d);
  for (let i = 0; i < 420; i += 1) {
    const s = 41 + r() * (DECK.from - 40);
    if (onBridge(s) || Math.abs(s - BRIDGE.from) < 7) continue;
    const side = s < BRIDGE.from ? (r() < 0.75 ? -1 : 1) : r() < 0.82 ? 1 : -1;
    const q = toWorld(s, side * (halfWidth(s) + 1.1 + r() * 8.5));
    if (!clear(q.x, q.z, 0.2) || lowOnly(q.x, q.z) || Math.abs(s - REST.s) < 3 && side > 0 && Math.abs(q.x - 38) < 3) continue;
    const fernTree = r() < 0.3;
    const gap = fernTree ? 0.9 : 1.5;
    if (!free(q.x, q.z, gap)) continue;
    taken.push({ x: q.x, z: q.z, r: gap });
    if (fernTree) treeFern(p, q.x, q.z, 2.6 + r() * 2, r);
    else broadleaf(p, q.x, q.z, 4.6 + r() * 3.4, 1.7 + r() * 1.1, r);
  }
  // 蕨、姑婆芋一樣的矮叢、芒草
  for (let i = 0; i < (mobile ? 700 : 1300); i += 1) {
    const s = 39 + r() * (LENGTH - 36);
    const lat = (r() < 0.5 ? -1 : 1) * (halfWidth(Math.min(s, LENGTH - 0.3)) + 0.25 + r() ** 1.6 * 7);
    const q = toWorld(Math.min(s, LENGTH - 0.3), lat);
    if (onBridge(s) || Math.abs(q.x - riverX(q.z)) < riverHalf(q.z) + 0.9 || TRACK.nearest(q.x, q.z).dist < 2) continue;
    if (q.x > STEPS.x - 2.4 && q.x < 22 && q.z > STEPS.z0 - 0.5 && q.z < STEPS.z1 + 3) continue;
    const n = nearest(q.x, q.z);
    if (n.dist < halfWidth(n.s) + 0.15 || (n.s > DECK.from - 1 && Math.abs(q.x - 29) < 6.4)) continue;
    const y = landAt(q.x, q.z) - 0.05;
    const base = n.dist < halfWidth(n.s) + 3.4 ? Math.max(y, heightAt(n.s) - 0.2 + (y - heightAt(n.s)) * Math.min(1, ((n.dist - halfWidth(n.s)) / 3.4) ** 1.5)) : y;
    if (r() < 0.45) tuft(p.fern, r, q.x, base, q.z, 0.8 + r() * 0.7, 0.45 + r() * 0.5, pick(['#ffffff', '#e4f0d0', '#d0e0b8'], r()), 3);
    else tuft(p.grass, r, q.x, base, q.z, 0.6 + r() * 0.7, 0.3 + r() * 0.45, pick(['#ffffff', '#e8f0c8', '#dcecc0'], r()), 3);
  }
  // 火車開到的河岸：山壁上的樹、鐵軌兩旁的草
  const bank: Spot[] = [];
  for (let i = 0; i < 160 && bank.length < 16; i += 1) {
    const [x, z] = [-20 + r() * 27, -56 - r() * 32];
    const q = TRACK.nearest(x, z);
    if (!inTunnel(q.d, -1) && q.dist < 4.2 || !clear(x, z, 0.5) || (x > -5 && z < -66) || bank.some((o) => Math.hypot(o.x - x, o.z - z) < 3)) continue;
    bank.push({ x, z, r: 1 });
    if (r() < 0.35) treeFern(p, x, z, 3 + r() * 2, r); else broadleaf(p, x, z, 4.6 + r() * 3, 1.8 + r(), r);
  }
  for (let i = 0; i < (mobile ? 170 : 340); i += 1) {
    const at = TRACK.at(PORTAL2 + 1 + r() * (TRACK.LENGTH - PORTAL2 + 2));
    const lat = (r() < 0.5 ? -1 : 1) * (1.75 + r() ** 1.4 * 6);
    const [x, z] = [at.x + at.tz * lat, at.z - at.tx * lat];
    if (Math.abs(x - riverX(z)) < riverHalf(z) + 0.6) continue;
    tuft(r() < 0.4 ? p.fern : p.grass, r, x, landAt(x, z) - 0.05, z, 0.6 + r() * 0.7, 0.3 + r() * 0.45, pick(['#ffffff', '#e8f0c8', '#dcecc0'], r()), 3);
  }
  // 房子後面、車站旁邊的樹
  for (const [x, z, H, k] of [[-12.6, 22, 6, 2.4], [-13.4, 10, 7, 2.6], [-12.8, -4, 6.4, 2.5], [-13, -14, 7, 2.6], [-8.6, -24, 6, 2.3], [-5.6, -28, 5, 2], [12.6, 20, 6, 2.4], [13.6, 8, 7, 2.6], [12.8, -4, 6, 2.3], [13, -13, 5.6, 2.2], [9.6, -21.4, 5, 2], [-12.8, 47, 6, 2.4], [7, 40, 6, 2.4], [6.6, 52, 7, 2.6], [8, 30, 5.4, 2.2]] as const) broadleaf(p, x, z, H, k, r);
  for (const [x, z, H] of [[-7, -22.4, 3.4], [-4.2, -25.4, 2.8], [6.2, -22, 3], [5.4, 34, 3.2], [5, 46, 3.6]] as const) treeFern(p, x, z, H, r);
}

// 坐著的貓（小方塊）、尾巴另外畫（會搖）
export function cat(g: Geo, [base, patch, belly]: readonly [string, string, string]): void {
  const k = 0.023;
  const e = (x: number, y: number, z: number, c: V3, s: V3) => ((x - c[0]) / s[0]) ** 2 + ((y - c[1]) / s[1]) ** 2 + ((z - c[2]) / s[2]) ** 2 < 1;
  g.voxels([13, 22, 19], k, [-6.5 * k, 0, -0.24], (x, y, z) => {
    const ax = Math.abs(x);
    if (ax > 0.02 && ax < 0.055 && Math.abs(y - 0.345) < 0.016 && z > 0.11) return '#2b2a22';
    if (ax < 0.014 && Math.abs(y - 0.318) < 0.013 && z > 0.12) return '#e89a94';
    if (e(x, y, z, [0, 0.34, 0.06], [0.095, 0.08, 0.085])) return y > 0.36 && x > 0 ? patch : y < 0.32 ? belly : base;
    if (y > 0.39 && y < 0.46 && Math.abs(ax - 0.06) < 0.034 * (1 - (y - 0.39) / 0.08) + 0.006 && Math.abs(z - 0.05) < 0.026) return x > 0 ? patch : base;
    if (e(x, y, z, [0, 0.17, 0.02], [0.085, 0.16, 0.095])) return z > 0.07 ? belly : base;
    if (e(x, y, z, [0, 0.1, -0.07], [0.11, 0.115, 0.125])) return x > 0.02 ? patch : base;
    if (y < 0.2 && Math.hypot(ax - 0.045, z - 0.09) < 0.028) return belly;
    return null;
  });
}
export function catTail(base: string, tip: string): Geo {
  const g = new Geo();
  for (let i = 0; i < 8; i += 1) g.box(Math.sin(i * 0.34) * 0.08, 0.03 + (i > 3 ? (i - 3) * 0.022 : 0), -0.01 - i * 0.032, 0.042, 0.042, 0.042, { color: i > 5 ? tip : base });
  return g;
}
