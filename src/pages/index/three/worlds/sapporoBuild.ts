// 札幌自己的東西：電視塔（數字時鐘）、大通公園（雪雕、噴水池、掛燈的樹、烤玉米攤車）、薄野的大樓和霓虹、拉麵橫丁的小店。
// 店名都是通稱（味噌、醤油、塩…），不用真的店。每樣東西畫在 City 目前的位置：正面朝 +z、x 往右、地板 y = 0。
import { Color, Matrix4, Vector3, type Texture } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import { limb, type Lamp } from '../build';
import { Geo } from '../geo';
import { Machi } from '../machiya';
import { Snow } from '../snow';
import { cutout, paint, pick, tile } from '../textures';
import { ALLEY_FROM, CART, FOUNTAIN, FRONT, HALL, LENGTH, OWL, STREET_FROM, TOWER, frameAt, groundAt, halfWidth, toWorld } from './sapporoPath';

type V3 = [number, number, number];
type UV = [number, number];
type R = () => number;
type Solid = { x: number; z: number; r: number }[];
// 燈的顏色；day：白天也亮（巷子裡）
export type Lit = Lamp & { c?: Color; day?: boolean };
const GOTHIC = '"Noto Sans TC", "Hiragino Kaku Gothic StdN", "Hiragino Sans", "PingFang TC", sans-serif';
const SERIF = '"Noto Serif TC", "Hiragino Mincho ProN", "Songti TC", serif';
const RED = '#d9492a';
const RED_D = '#b23a20';
const INK = '#2a201c';

// ── 貼圖 ──
// 大樓外牆：8×8 扇窗，一扇佔 2.3×3 公尺；lit 那張是晚上亮著的窗
const CELL_W = 2.3;
const CELL_H = 3;
export const facadeTexture = (): Texture => tile(paint(256, 256, (c, r) => {
  px(c, '#eceae6', 0, 0, 256, 256);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#e2dfda', '#f4f2ee', '#dad6d0'], r()), Math.floor(r() * 256), Math.floor(r() * 256), 1 + Math.floor(r() * 5), 1);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    const [a, b] = [x * 32 + 5, y * 32 + 7];
    px(c, '#b9b4ac', a - 1, b - 1, 24, 19);
    px(c, '#50627c', a, b, 22, 17);
    px(c, pick(['#6d86a4', '#7f98b4', '#5d748f'], r()), a, b, 22, 7);
    px(c, '#a9c0d6', a + 2 + Math.floor(r() * 10), b + 1, 4, 5);
    px(c, '#c9c5be', a + 10, b, 2, 17);
    px(c, '#ffffff', a - 2, b + 17, 26, 2);
    px(c, '#b0aba2', a - 2, b + 19, 26, 1);
  }
  for (let y = 0; y < 8; y += 1) px(c, '#cfcac2', 0, y * 32, 256, 2);
}, 821));
export const facadeLitTexture = (): Texture => tile(paint(256, 256, (c, r) => {
  px(c, '#000000', 0, 0, 256, 256);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    if (r() < 0.5) continue;
    const [a, b] = [x * 32 + 5, y * 32 + 7];
    const [light, mid] = pick([['#ffe2a8', '#e8a85a'], ['#ffd48a', '#d8904a'], ['#dcecff', '#8fb0dc'], ['#fff0cc', '#e8b870']] as const, r());
    px(c, mid, a, b, 22, 17);
    px(c, light, a, b, 22, 8);
    if (r() < 0.4) px(c, '#3a2a20', a + 3 + Math.floor(r() * 12), b + 8, 5, 9);
    px(c, '#000000', a + 10, b, 2, 17);
  }
}, 822));

// 霓虹：8 個直的（64×256）、8 個橫的（256×64）
const NEON_V = [['カラオケ', '#ff5ab0'], ['居酒屋', '#ff8a4a'], ['焼肉', '#ff5a48'], ['ラーメン', '#8cf27a'], ['スナック', '#c892ff'], ['BAR', '#62dcff'], ['寿司', '#ffe07a'], ['味噌', '#ff9a4a']] as const;
const NEON_H = [['すすきの', '#ffd84a'], ['♪スナック', '#d09aff'], ['BAR', '#62dcff'], ['ラーメン横丁', '#ffe9a8'], ['とうきび', '#6a3410'], ['WELCOME', '#ffffff'], ['雪まつり', '#3a78c8'], ['味噌', '#fff0c8']] as const;
export const NEON_RGB = NEON_V.map(([, c]) => c);
export const neonTexture = (): Texture => cutout(paint(512, 512, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const glow = (text: string, x: number, y: number, color: string) => {
    c.shadowColor = color;
    c.shadowBlur = 9;
    c.fillStyle = color;
    c.fillText(text, x, y);
    c.shadowBlur = 0;
  };
  NEON_V.forEach(([text, color], i) => {
    const x = i * 64;
    px(c, '#0d0e16', x, 0, 64, 256);
    px(c, color, x + 3, 3, 58, 3); px(c, color, x + 3, 250, 58, 3); px(c, color, x + 3, 3, 3, 250); px(c, color, x + 58, 3, 3, 250);
    const n = text.length;
    c.font = `900 ${n <= 2 ? 52 : n === 3 ? 48 : 46}px ${GOTHIC}`;
    [...text].forEach((ch, k) => glow(ch, x + 32, 129 + (k - (n - 1) / 2) * (n <= 2 ? 88 : n === 3 ? 74 : 58), color));
  });
  NEON_H.forEach(([text, color], i) => {
    const x = (i % 2) * 256;
    const y = 256 + Math.floor(i / 2) * 64;
    const plate = i === 3 ? '#a01c14' : i === 4 ? '#f6cf4e' : i === 6 ? '#f2f7ff' : i === 7 ? '#8a2016' : '#0d0e16';
    px(c, plate, x, y, 256, 64);
    if (i === 5) for (let k = 0; k < 32; k += 1) { c.fillStyle = `hsl(${k * 11}, 90%, 58%)`; c.fillRect(x + k * 8, y, 7, 64); }
    const edge = i === 3 || i === 7 ? '#f0bc48' : color;
    px(c, edge, x + 2, y + 2, 252, 3); px(c, edge, x + 2, y + 59, 252, 3); px(c, edge, x + 2, y + 2, 3, 60); px(c, edge, x + 251, y + 2, 3, 60);
    const n = text.length;
    c.font = `900 ${n > 5 ? 38 : 44}px ${i === 3 || i === 7 ? SERIF : GOTHIC}`;
    if (i === 5) { px(c, '#0d0e16', x + 14, y + 12, 228, 40); }
    if (/^[A-Z]+$/.test(text)) glow(text, x + 128, y + 34, color);
    else [...text].forEach((ch, k) => (i === 4 || i === 6 ? (c.fillStyle = color, c.fillText(ch, x + 128 + (k - (n - 1) / 2) * 54, y + 34)) : glow(ch, x + 128 + (k - (n - 1) / 2) * (n > 5 ? 40 : n > 4 ? 46 : 56), y + 34, color)));
  });
}, 1));
const vUv = (i: number): UV[] => { const [a, b] = [i / 8, (i + 1) / 8]; return [[a, 0.5], [b, 0.5], [b, 1], [a, 1]]; };
const hUv = (i: number): UV[] => { const [a, y] = [(i % 2) / 2, 0.5 - Math.floor(i / 2) / 8]; return [[a, y - 0.125], [a + 0.5, y - 0.125], [a + 0.5, y], [a, y]]; };

// 牆上的菜單紙條、海報（8 張，32×96）
const MENU = [['味噌', '九百円'], ['醤油', '八百円'], ['塩', '八百円'], ['餃子', '四百円'], ['辛味噌', '千円'], ['コーン', '百円'], ['バター', '百円'], ['チャーシュー', '千百円']] as const;
export const menuTexture = (): Texture => cutout(paint(256, 96, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  MENU.forEach(([name, price], i) => {
    const x = i * 32;
    px(c, i % 3 === 2 ? '#f6d25a' : '#f8f0dc', x, 0, 31, 96);
    px(c, '#c8321e', x, 0, 31, 3);
    const n = name.length;
    c.fillStyle = '#2a1a14';
    c.font = `900 ${n <= 2 ? 22 : n === 3 ? 18 : 10}px ${SERIF}`;
    [...name].forEach((ch, k) => c.fillText(ch, x + 16, 33 + (k - (n - 1) / 2) * (n <= 2 ? 25 : n === 3 ? 18 : 10)));
    c.fillStyle = '#c8321e';
    c.font = `900 10px ${SERIF}`;
    [...price].forEach((ch, k) => c.fillText(ch, x + 16, 70 + (k - (price.length - 1) / 2) * 9));
  });
}, 1));
// 紅燈籠（四種）：給 Machi.paperLantern 用
export const redLanternTexture = (): Texture => tile(paint(256, 64, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  ['味噌', '麺', '札幌', '塩'].forEach((text, i) => {
    const x = i * 64;
    px(c, '#ec4426', x, 0, 64, 64);
    c.fillStyle = 'rgba(255,190,90,.4)';
    c.fillRect(x, 18, 64, 26);
    c.fillStyle = '#fff4dc';
    c.font = `900 ${text.length > 1 ? 21 : 28}px ${SERIF}`;
    for (const q of [16, 48]) [...text].forEach((ch, k) => c.fillText(ch, x + q, 33 + (k - (text.length - 1) / 2) * 21));
    c.fillStyle = 'rgba(90,10,0,.3)';
    for (let y = 4; y < 64; y += 5) c.fillRect(x, y, 64, 1);
    px(c, '#2a1612', x, 0, 64, 5);
    px(c, '#2a1612', x, 59, 64, 5);
  });
}, 1));
// 街上、巷子的地面：濕濕的方磚
export const wetTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d6d8de', 0, 0, 64, 64);
  for (let i = 0; i < 900; i += 1) px(c, pick(['#c6c9d1', '#e2e4e9', '#b9bdc6', '#eceef2'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let y = 0; y < 4; y += 1) { px(c, '#8d919c', 0, y * 16, 64, 1); px(c, '#eef0f4', 0, y * 16 + 1, 64, 1); for (let x = 0; x < 2; x += 1) px(c, '#8d919c', (x * 32 + (y % 2) * 16) % 64, y * 16, 1, 16); }
}, 823));

// ── 數字時鐘：5×7 的點陣 ──
const DIGITS = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11110000010000101110000010000111110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '01110100001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010000101110'];
// 日本時間（跟 2D 的電視塔一樣）
export function drawClock(c: CanvasRenderingContext2D, now: Date): void {
  const { width: W, height: H } = c.canvas;
  px(c, '#0c0d13', 0, 0, W, H);
  const text = `${String((now.getUTCHours() + 9) % 24).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}`;
  const k = 4;
  [...text].forEach((ch, i) => {
    const x0 = 6 + i * 24 + (i > 1 ? 14 : 0);
    [...DIGITS[Number(ch)]!].forEach((b, q) => { if (b === '1') px(c, '#fff2c4', x0 + (q % 5) * k, 6 + Math.floor(q / 5) * k, k, k); });
  });
  if (now.getSeconds() % 2 === 0) { px(c, '#fff2c4', 57, 13, k, k); px(c, '#fff2c4', 57, 24, k, k); }
}

// ── 一整座城的網格 ──
export class City extends Machi {
  // 店裡（自己有一點暖光）、大樓外牆、鐵塔、霓虹、樹上的小燈、發光的燈泡、菜單、冰、雪雕、濕的地面、積雪
  room = new Geo(1.1);
  facade = new Geo();
  metal = new Geo(0.6);
  neon = new Geo();
  bulb = new Geo();
  lampG = new Geo();
  menu = new Geo();
  ice = new Geo();
  carve = new Geo(0.6);
  snow = new Snow();
  // 霓虹每個點什麼時候閃（0：一直亮）
  blink: number[] = [];
  // 地上的光：位置、大小、顏色
  spots: { x: number; z: number; r: number; c: string }[] = [];
  private extra = [this.room, this.facade, this.metal, this.neon, this.bulb, this.lampG, this.menu, this.ice, this.carve, this.snow];
  private sync(): void {
    for (const g of this.extra) g.m.copy(this.m);
  }
  override at(x: number, y: number, z: number, ry = 0): void {
    super.at(x, y, z, ry);
    this.sync();
  }
  override push(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, scale = 1): void {
    super.push(x, y, z, ry, rx, rz, scale);
    this.sync();
  }
  override pop(): void {
    super.pop();
    this.sync();
  }
  // 有顏色的燈
  glow(x: number, y: number, z: number, r: number, c: string, day = false): void {
    const v = this.world(x, y, z);
    const l: Lit = { x: v.x, y: v.y, z: v.z, r, c: new Color(c), day };
    this.lamps.push(l);
  }
  spot(x: number, z: number, r: number, c: string): void {
    const v = this.world(x, 0, z);
    this.spots.push({ x: v.x, z: v.z, r, c });
  }
  private sign2(g: Geo, p: [V3, V3, V3, V3], uv: UV[]): void {
    g.quad(p, uv, ['#ffffff'], [1]);
  }
  // 貼在牆上的橫霓虹
  neonH(i: number, x: number, y: number, z: number, w: number, blink = 0, h = w / 4): void {
    this.metal.box(x, y, z - 0.09, w + 0.16, h + 0.16, 0.18, { color: '#30323c' });
    this.sign2(this.neon, [[x - w / 2, y - h / 2, z + 0.012], [x + w / 2, y - h / 2, z + 0.012], [x + w / 2, y + h / 2, z + 0.012], [x - w / 2, y + h / 2, z + 0.012]], hUv(i));
    this.blink.push(blink, blink, blink, blink);
    this.snow.cap(x, y + h / 2 + 0.08, z - 0.06, w + 0.2, 0.28, 0.12, { cell: 0.7 });
  }
  // 往街上伸出去的直霓虹，兩面都有字
  neonV(i: number, x: number, y: number, z: number, h: number, blink = 0): void {
    const w = h / 4;
    const [z0, z1] = [z + 0.25, z + 0.25 + w];
    this.metal.box(x, y, (z0 + z1) / 2, 0.22, h + 0.14, w + 0.14, { color: '#30323c' });
    for (const q of [-0.35, 0.35]) this.metal.box(x, y + q * h, z + 0.12, 0.08, 0.08, 0.3, { color: '#30323c' });
    for (const s of [-1, 1]) {
      const X = x + s * 0.118;
      const [a, b] = s > 0 ? [z1, z0] : [z0, z1];
      this.sign2(this.neon, [[X, y - h / 2, a], [X, y - h / 2, b], [X, y + h / 2, b], [X, y + h / 2, a]], vUv(i));
      this.blink.push(blink, blink, blink, blink);
    }
    this.snow.cap(x, y + h / 2 + 0.07, (z0 + z1) / 2, 0.3, w + 0.2, 0.13);
  }
  strip(i: number, x: number, y: number, z: number, h: number): void {
    const w = h / 3;
    this.sign2(this.menu, [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[i / 8, 0], [(i + 0.97) / 8, 0], [(i + 0.97) / 8, 1], [i / 8, 1]]);
  }
  // 屋簷的冰柱
  icicles(x0: number, x1: number, y: number, z: number, r: R, many = 0.16): void {
    for (let x = x0; x < x1; x += many * (0.6 + r())) {
      if (r() < 0.35) continue;
      const h = 0.06 + r() ** 2 * 0.3;
      this.ice.cyl(x, y - h, z, 0.003, 0.012 + h * 0.05, h, 4, '#dff0ff');
    }
  }
  // 紅燈籠：頂上一小坨雪
  red(x: number, y: number, z: number, k = 1, kind = 0, capped = true): void {
    this.paperLantern(x, y, z, k, kind);
    if (capped) this.snow.lump(x, y - 0.1 * k, z, 0.115 * k, 0.075 * k, 0.115 * k, 8);
  }
  bowl(x: number, y: number, z: number, k = 1, soup = '#d8923a'): void {
    this.room.cyl(x, y, z, 0.045 * k, 0.05 * k, 0.018 * k, 10, '#b8321e');
    this.room.cyl(x, y + 0.018 * k, z, 0.055 * k, 0.118 * k, 0.062 * k, 14, '#c8371f', 0.7);
    this.room.cyl(x, y + 0.08 * k, z, 0.118 * k, 0.122 * k, 0.012 * k, 14, '#f8eedc', 1, soup);
    const top = y + 0.094 * k;
    // 麵、叉燒、蛋、海苔、玉米、奶油
    this.room.box(x - 0.02 * k, top, z + 0.01 * k, 0.12 * k, 0.012 * k, 0.09 * k, { color: '#f2d684' });
    this.room.cyl(x - 0.055 * k, top, z - 0.03 * k, 0.04 * k, 0.04 * k, 0.014 * k, 9, '#a8604a', 1, '#c98a70');
    this.room.cyl(x + 0.05 * k, top, z - 0.045 * k, 0.026 * k, 0.026 * k, 0.018 * k, 8, '#fbf6ea', 1, '#f2a53a');
    this.room.box(x + 0.085 * k, top + 0.04 * k, z + 0.01 * k, 0.01 * k, 0.11 * k, 0.075 * k, { color: '#1f3328' });
    for (let i = 0; i < 6; i += 1) this.room.box(x + (0.015 + (i % 3) * 0.022) * k, top + 0.008 * k, z + (0.045 + Math.floor(i / 3) * 0.02) * k, 0.014 * k, 0.014 * k, 0.014 * k, { color: '#ffd23a' });
    this.room.box(x - 0.045 * k, top + 0.014 * k, z + 0.052 * k, 0.034 * k, 0.026 * k, 0.034 * k, { color: '#fff0a8' });
  }
}

const dark = (c: string, k: number) => `#${new Color(c).multiplyScalar(k).getHexString()}`;
// 任意兩點之間的方鐵管
function strut(g: Geo, a: V3, b: V3, w: number, color: string): void {
  const m = g.m.clone();
  const d = new Vector3(...b).sub(new Vector3(...a));
  const len = d.length();
  g.m.copy(m).multiply(new Matrix4().makeRotationY(Math.atan2(d.x, d.z)).setPosition(...a)).multiply(new Matrix4().makeRotationX(Math.acos(d.y / len)));
  g.box(0, len / 2, 0, w, len, w, { color });
  g.m.copy(m);
}

// ── 電視塔：四隻腳、拱、數字時鐘、展望台、天線 ──
export const PANEL = { y: 21.4, w: 9.4, h: 3.3 };
export function tvTower(t: City): void {
  t.at(TOWER.x, -0.1, TOWER.z);
  const g = t.metal;
  const [LEG, NECK, DECK, TOP] = [13.4, 2.35, 26.6, 34.6];
  const half = (y: number) => (y < LEG ? NECK + (TOWER.half - NECK) * (1 - y / LEG) ** 1.12 : y < DECK ? NECK - 0.65 * ((y - LEG) / (DECK - LEG)) : 1.25 - 0.8 * ((y - DECK - 3) / (TOP - DECK - 3)));
  const corner = (y: number, k: number): V3 => [half(y) * [1, 1, -1, -1][k % 4]!, y, half(y) * [1, -1, -1, 1][k % 4]!];
  const lattice = (ys: readonly number[], w: number, thin: number) => {
    for (let i = 0; i + 1 < ys.length; i += 1) for (let k = 0; k < 4; k += 1) {
      const [a, b] = [ys[i]!, ys[i + 1]!];
      strut(g, corner(a, k), corner(b, k), w, RED);
      strut(g, corner(b, k), corner(b, k + 1), thin * 1.25, RED);
      strut(g, corner(a, k), corner(b, k + 1), thin, RED_D);
      strut(g, corner(a, k + 1), corner(b, k), thin, RED_D);
    }
  };
  lattice([0, 3.6, 7, 10.4, LEG], 0.62, 0.2);
  lattice([LEG, 16.2, 19, 21.8, 24.4, DECK], 0.42, 0.17);
  lattice([DECK + 3.3, 31.6, 33.2, TOP], 0.24, 0.1);
  for (let k = 0; k < 4; k += 1) {
    const [x, , z] = corner(0, k);
    t.stone.box(x, 0.35, z, 2, 1.1, 2, { color: '#b9b6b0', ao: 0.7 });
    t.snow.cap(x, 0.88, z, 2.1, 2.1, 0.32);
    // 腳之間的拱
    for (let i = 0; i < 12; i += 1) {
      const p = (u: number): V3 => {
        const a = corner(1 + Math.sin(u * Math.PI) * 6.6, k);
        const b = corner(1 + Math.sin(u * Math.PI) * 6.6, k + 1);
        return [a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u];
      };
      strut(g, p(i / 12), p((i + 1) / 12), 0.26, RED);
    }
  }
  // 塔下的玻璃屋
  t.plaster.box(0, 1.6, 0, 6.4, 3.4, 6.4, { color: '#dfe3e8', ao: 0.7 });
  for (const s of [0, 1, 2, 3]) { t.push(0, 0, 0, (s * Math.PI) / 2); for (const x of [-2.1, 0, 2.1]) t.pane(x, 1.65, 3.22, 1.9, 2.2, 3, true); t.pop(); }
  t.snow.cap(0, 3.3, 0, 6.8, 6.8, 0.5, { cell: 1 });
  // 時鐘的框（數字另外畫）
  t.metal.box(0, PANEL.y, 0, PANEL.w + 0.7, PANEL.h + 0.7, 5.2, { color: '#e9e6df' });
  t.snow.cap(0, PANEL.y + PANEL.h / 2 + 0.35, 0, PANEL.w + 0.8, 5.3, 0.4, { cell: 1.2 });
  // 展望台：外寬、一圈窗
  g.box(0, DECK + 0.2, 0, 8, 0.5, 8, { color: RED });
  t.plaster.box(0, DECK + 1.75, 0, 7.4, 2.7, 7.4, { color: '#f0ede6' });
  for (const s of [0, 1, 2, 3]) {
    t.push(0, DECK, 0, (s * Math.PI) / 2);
    for (let i = 0; i < 6; i += 1) t.pane(-2.95 + i * 1.18, 1.95, 3.72, 1.06, 1.25, 3, true);
    for (let i = 0; i <= 6; i += 1) t.plaster.box(-3.54 + i * 1.18, 1.95, 3.76, 0.1, 1.4, 0.1, { color: '#ffffff' });
    t.pop();
  }
  g.box(0, DECK + 3.2, 0, 8, 0.36, 8, { color: RED });
  t.snow.cap(0, DECK + 3.36, 0, 8.1, 8.1, 0.6, { cell: 1.2 });
  t.plaster.box(0, TOP + 0.2, 0, 1.8, 0.6, 1.8, { color: '#f0ede6' });
  t.snow.cap(0, TOP + 0.5, 0, 1.9, 1.9, 0.24);
  for (let i = 0; i < 6; i += 1) g.cyl(0, TOP + 0.5 + i * 0.85, 0, 0.17 - i * 0.02, 0.15 - i * 0.02, 0.85, 6, i % 2 ? '#f4f1ea' : RED, 1);
  t.push(0, TOP + 5.6, 0);
  t.bulb.box(0, 0.15, 0, 0.3, 0.3, 0.3, { color: '#ff3a22' });
  t.pop();
}

// ── 大樓 ──
// 街上店面的順序：不要兩間一樣的排在一起
const FRONTS = [0, 3, 1, 0, 4, 1, 2, 0, 1, 3] as const;
let frontNo = 0;
export function block(t: City, w: number, d: number, h: number, wall: string, r: R, o: { shops?: boolean; roof?: boolean } = {}): void {
  const far = o.roof === false;
  const [cols, rows] = [Math.max(1, Math.round(w / CELL_W)), Math.max(1, Math.round(h / CELL_H))];
  const deep = Math.max(1, Math.round(d / CELL_W));
  for (let s = 0; s < 4; s += 1) {
    const [fw, fd, n] = s % 2 ? [d, w, deep] : [w, d, cols];
    t.push(0, 0, 0, (s * Math.PI) / 2);
    const [u, v] = [Math.floor(r() * 8) / 8, Math.floor(r() * 8) / 8];
    t.facade.quad([[-fw / 2, -0.2, fd / 2], [fw / 2, -0.2, fd / 2], [fw / 2, h, fd / 2], [-fw / 2, h, fd / 2]], [[u, v], [u + n / 8, v], [u + n / 8, v + rows / 8], [u, v + rows / 8]], [wall], [0.72, 0.72, 1, 1]);
    t.pop();
  }
  t.plaster.box(0, h + 0.18, 0, w + 0.24, 0.4, d + 0.24, { color: wall });
  t.snow.cap(0, h + 0.36, 0, w + 0.34, d + 0.34, 0.5, { cell: far ? 6 : 2.2, lip: 0.14 });
  if (!far && w > 5) {
    const x = (r() - 0.5) * w * 0.4;
    t.plaster.box(x, h + 1.3, -d * 0.1, 2.4, 2.2, 2.2, { color: wall, ao: 0.8 });
    t.snow.cap(x, h + 2.38, -d * 0.1, 2.5, 2.3, 0.36);
    t.metal.cyl(x + 2, h + 0.4, d * 0.1, 0.05, 0.03, 3.2, 5, '#7d838e');
  }
  if (o.shops) {
    // 一樓的店面：玻璃、直柱、雨棚
    t.metal.box(0, 1.45, d / 2 + 0.03, w, 2.9, 0.1, { color: '#3c3f49' });
    const n = Math.max(2, Math.round(w / 2.1));
    for (let i = 0; i < n; i += 1) {
      const x = -w / 2 + ((i + 0.5) / n) * w;
      const kind = FRONTS[frontNo % FRONTS.length] ?? 0;
      frontNo += 1;
      const bw = w / n - 0.3;
      const z = d / 2 + 0.1;
      if (kind === 0) {
        // 居酒屋：拉門、暖簾、紅燈籠
        t.pane(x, 1.2, z, bw, 2.1, 1);
        for (let q = 0; q <= 4; q += 1) t.wood.box(x - bw / 2 + (q / 4) * bw, 1.2, z + 0.03, 0.06, 2.1, 0.06, { color: '#4a3020' });
        t.wood.box(x, 0.35, z + 0.03, bw, 0.6, 0.05, { color: '#6a4630' });
        t.noren(x, 2.24, z + 0.16, bw, 0.62, Math.floor(r() * 8), 4);
        t.red(x - bw / 2 - 0.02, 2.5, z + 0.34, 0.85, Math.floor(r() * 4), false);
      } else if (kind === 1) {
        // 櫥窗：下面是磚
        t.pane(x, 1.62, z, bw, 1.4, 2);
        t.stone.box(x, 0.46, z, bw, 0.9, 0.14, { color: '#a86a54', ao: 0.7 });
        t.wood.box(x, 0.93, z + 0.08, bw + 0.08, 0.07, 0.24, { color: '#e8e2d6' });
        for (let q = 0; q < 3; q += 1) t.strip(Math.floor(r() * 8), x - bw * 0.3 + q * bw * 0.3, 0.52, z + 0.09, 0.56);
      } else if (kind === 2) {
        // 拉下來的鐵門
        t.metal.box(x, 1.25, z - 0.02, bw, 2.3, 0.05, { color: '#8f97a4' });
        for (let q = 0; q < 14; q += 1) t.metal.box(x, 0.2 + q * 0.16, z + 0.02, bw, 0.03, 0.03, { color: '#747c8a' });
        t.strip(3, x - 0.3, 1.5, z + 0.05, 0.62);
        t.strip(5, x + 0.05, 1.42, z + 0.05, 0.62);
      } else {
        // 玻璃門
        t.pane(x, 1.28, z, bw, 2.2, kind === 3 ? 3 : 0, true);
        for (const q of [-0.5, 0, 0.5]) t.metal.box(x + q * bw, 1.28, z + 0.03, 0.07, 2.24, 0.06, { color: '#d8dde4' });
        t.metal.box(x + 0.1, 1.2, z + 0.06, 0.03, 0.5, 0.04, { color: '#30343c' });
      }
      if (kind % 2 && i % 3 !== 2) t.tallSign(x + bw / 2 + 0.12, 3.9, z, 1.5, Math.floor(r() * 8));
      if (r() < 0.55) {
        const c = pick(['#b8322a', '#2f5d8a', '#3f6a4a', '#c88a2a', '#6a3a6a'], r());
        t.push(x, 2.62, d / 2 + 0.42, 0, 0.42);
        t.metal.box(0, 0, 0, w / n - 0.12, 0.06, 0.86, { color: c });
        t.pop();
        t.snow.sheet([x - w / n / 2 + 0.06, 2.83, d / 2 + 0.05], [w / n - 0.12, 0, 0], [0, -0.36, 0.78], 0.14);
      }
    }
    t.metal.box(0, 2.98, d / 2 + 0.08, w, 0.22, 0.26, { color: '#5a5e6a' });
    t.snow.cap(0, 3.08, d / 2 + 0.1, w, 0.34, 0.14, { cell: 0.9 });
  }
}
// 整座城的大樓：[中心 x, z, 寬, 深, 高, 牆色, 朝哪邊, 一樓有店]
const E = -Math.PI / 2;
const W = Math.PI / 2;
const BLOCKS: readonly (readonly [number, number, number, number, number, string, number, boolean])[] = [
  // 街的北邊、南邊、盡頭
  [10, -35.6, 6.2, 7, 12, '#a7a3ad', 0, true], [16.6, -35.6, 6.6, 7, 15, '#c9b8a4', 0, true], [23.4, -35.6, 6.6, 7, 12, '#8d97a8', 0, true],
  [17, -19.1, 7, 8, 12, '#c3a89a', Math.PI, true], [24.1, -19.1, 6.8, 8, 9, '#d8d2c6', Math.PI, true], [31.4, -19.1, 7.4, 8, 15, '#9a93a2', Math.PI, true],
  [41.4, -34.4, 8.4, 8, 18, '#8f8894', E, true], [41.4, -25.6, 8.8, 8, 12, '#b9a894', E, true],
  // 巷子後面
  [44.6, -46.5, 11, 9, 12, '#a8a2a0', E, false], [44.6, -58, 11, 9, 15, '#b8a898', E, false], [44.6, -69.6, 11, 9, 12, '#8e96a4', E, false],
  [19, -48, 8, 8, 6, '#c8bcae', W, false], [17, -72, 8, 9, 6, '#a9a6b0', W, false], [31, -80, 9, 8, 15, '#9c8f98', 0, false], [41, -82, 10, 8, 9, '#bcb0a2', 0, false],
  // 公園右邊、左邊
  [25, 27, 11, 9, 12, '#c9c2b6', E, true], [25.4, 14.4, 12, 9, 15, '#b4a79c', E, true], [25, 2, 11, 9, 9, '#a5aab4', E, true], [24.6, -8.4, 8, 9, 12, '#cdbfae', E, false],
  [-31, 30, 12, 9, 9, '#b9b2a8', W, true], [-31.4, 16.6, 12, 9, 6, '#a7adb8', W, true], [-31, 4, 11, 9, 9, '#c4b3a2', W, true], [-34, -8.6, 10, 9, 6, '#9fa5b0', W, true],
  // 塔後面、背後
  [-40, -88, 12, 10, 6, '#aab0bc', 0, false], [-24, -100, 13, 10, 9, '#b7b2ae', 0, false], [-9, -104, 12, 10, 12, '#a6abb8', 0, false], [6, -102, 13, 10, 9, '#beb6ac', 0, false], [21, -99, 12, 10, 12, '#a2a7b3', 0, false],
  [-9, 52, 13, 10, 9, '#b3aca4', Math.PI, true], [6, 53, 13, 10, 12, '#a4a9b4', Math.PI, true], [20, 46, 10, 9, 9, '#c0b6aa', Math.PI, true],
];
export function downtown(t: City, r: R): void {
  frontNo = 0;
  for (const [x, z, w, d, h, wall, ry, shops] of BLOCKS) {
    t.at(x, 0, z, ry);
    block(t, w, d, h, wall, r, { shops });
  }
  // 很遠的樓：只有牆和雪
  for (let i = 0; i < 64; i += 1) {
    const a = -2.6 + (i / 64) * 5.6;
    const dist = 118 + r() * 46;
    // 左前方留給雪山
    if (a > -0.98 && a < -0.2 && r() < 0.8) continue;
    t.at(8 + Math.sin(a) * dist, -0.4, -20 - Math.cos(a) * dist, -a);
    block(t, 9 + r() * 9, 9, Math.round(2 + r() * 4) * CELL_H, pick(['#a9afbd', '#b8b4b6', '#9ea6b6', '#c0bab6'], r()), r, { roof: false });
  }

  // ── 霓虹 ──
  // 北邊（朝 +z，前面 z = -32.1）
  t.at(10, 0, -32.1);
  t.neonV(0, -1.9, 6.6, 0, 4.8, 0);
  t.neonH(1, 0.9, 5, 0.1, 3.8, 1.3);
  t.at(16.6, 0, -32.1);
  t.neonV(1, -2.6, 6.2, 0, 4.4, 0);
  t.neonH(1, 0.6, 4.7, 0.1, 3.4, 2.1);
  t.neonV(6, 2.6, 7.6, 0, 4.2, 3.7);
  t.at(23.4, 0, -32.1);
  t.neonV(3, -0.6, 6, 0, 4.4, 0);
  t.neonV(2, 2.7, 5.6, 0, 3.2, 2.6);
  // 南邊（朝 -z）
  t.at(17, 0, -23.1, Math.PI);
  t.neonV(4, 1.6, 6.4, 0, 4.4, 1.7);
  t.neonH(5, -1.2, 4.9, 0.1, 3.6, 0);
  t.at(24.1, 0, -23.1, Math.PI);
  t.neonV(5, 0.8, 5.6, 0, 3.6, 0);
  t.at(31.4, 0, -23.1, Math.PI);
  t.neonV(6, 2, 6.2, 0, 4.4, 0);
  // 盡頭那棟：大大的「すすきの」
  t.at(37.38, 0, -33.2, E);
  t.neonH(0, 0, 6.9, 0.1, 7.2, 0, 2);
  t.neonH(5, 0, 4.7, 0.1, 6, 0, 1.2);
  t.at(37.38, 0, -25, E);
  t.neonV(7, 1.6, 6.4, 0, 5, 3.1);
  // 面向公園的側牆：從公園就看得到一點霓虹
  t.at(6.85, 0, -35.6, E);
  t.neonH(0, 0, 9.4, 0.1, 5.6, 0, 1.7);
  t.at(13.45, 0, -19.1, E);
  t.neonH(2, 0.4, 8.6, 0.1, 4.4, 1.1, 1.3);
  for (const [s, lat, c, k] of [[54, -3.2, '#ff5ab0', 1.5], [59, 2.6, '#c892ff', 1.3], [61.5, -3, '#ff8a4a', 1.4], [66.5, 2.6, '#62b4ff', 1], [69, -2.6, '#ffb04a', 1.3], [73.5, 2.4, '#ffd84a', 1.7], [77.5, 2.6, '#ff9a4a', 1.4], [51, 2.8, '#62dcff', 0.9]] as const) {
    const q = toWorld(s, lat);
    t.at(q.x, 0, q.z);
    t.glow(0, 3.1, 0, k, c);
    t.spot(0, 0, 2.2 + k, dark(c, 0.55));
  }
  // 人孔蓋、自動販賣機、路邊推成一堆的雪
  for (let s = STREET_FROM + 3; s < ALLEY_FROM - 3; s += 1.9 + r() * 1.6) for (const side of [-1, 1]) {
    if (r() < 0.24 || (side < 0 && s > 70)) continue;
    const q = toWorld(s, side * (3.55 + r() * 0.25));
    const f = frameAt(s);
    t.at(q.x, -0.05, q.z, Math.atan2(-f.tx, -f.tz));
    t.snow.lump(0, 0, 0, 0.36 + r() * 0.24, 0.24 + r() * 0.34, 0.8 + r() * 0.7, 10, 0.3);
  }
  for (const [x, z, ry, c] of [[8.4, -31.6, 0, '#c8342a'], [9.4, -31.6, 0, '#e8ecf2'], [36.95, -29.3, E, '#2f6aa8']] as const) {
    t.at(x, 0, z, ry);
    t.metal.box(0, 0.95, 0, 0.86, 1.9, 0.66, { color: c, ao: 0.8 });
    t.lampG.box(0, 1.3, 0.335, 0.7, 0.86, 0.02, { color: '#dfe9ff' });
    for (let i = 0; i < 10; i += 1) t.metal.cyl(-0.27 + (i % 5) * 0.135, 1.0 + Math.floor(i / 5) * 0.36, 0.36, 0.04, 0.04, 0.19, 6, pick(['#c8342a', '#2f6aa8', '#e8b83a', '#3f7a4a', '#8a4a2a'], r()));
    t.metal.box(0, 0.42, 0.34, 0.6, 0.2, 0.02, { color: '#24262e' });
    t.snow.cap(0, 1.9, 0, 0.92, 0.72, 0.2);
    t.glow(0, 1.2, 0.9, 0.7, '#dfe9ff');
  }
}
export const MANHOLES = [57.5, 71].map((s, i) => toWorld(s, i ? -1.7 : 1.8));

// ── 地面：公園踩實的步道、街上和巷子的方磚 ──
export function walkway(g: Snow, r: R): void {
  const [A, B] = [-14, STREET_FROM + 3];
  const DS = 0.42;
  const nv = Math.round((B - A) / DS) + 1;
  const NU = 23;
  g.at(0, 0, 0);
  const jit = Array.from({ length: nv * NU }, () => r() - 0.5);
  g.grid(NU, nv, (i, j) => {
    const s = A + j * DS;
    const u = (i / (NU - 1)) * 2 - 1;
    const hw = halfWidth(s) + 0.55;
    const q = toWorld(s, u * hw);
    const edge = Math.max(0, Math.abs(u) - 0.86) / 0.14;
    const dent = jit[j * NU + i]! * 0.034 * (1 - edge);
    const fade = Math.min(1, Math.max(0, (s - STREET_FROM + 0.6) / 1.2));
    return { p: new Vector3(q.x, dent + edge * edge * 0.12 - fade * 0.13, q.z), k: 0.72 + dent * 6 + edge * 0.25, packed: 1 - edge * 0.75 };
  });
}
export function paving(g: Geo, r: R): void {
  const DS = 0.9;
  for (let s = STREET_FROM; s < LENGTH + 0.4; s += DS) {
    const alley = Math.min(1, Math.max(0, (s - ALLEY_FROM + 3.5) / 3.5));
    const half = halfWidth(s) + 1.3 - 0.75 * alley;
    const half2 = halfWidth(s + DS) + 1.3 - 0.75 * Math.min(1, Math.max(0, (s + DS - ALLEY_FROM + 3.5) / 3.5));
    const n = 9;
    for (let i = 0; i < n; i += 1) {
      // 和雪地的交界不整齊
      if (s < STREET_FROM + 1.7 && r() < 0.42) continue;
      const [u0, u1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
      const P = (q: number, u: number, h: number): V3 => { const p = toWorld(q, u * h); return [p.x, 0.004, p.z]; };
      // 斑馬線
      const zebra = s > STREET_FROM + 1.7 && s < STREET_FROM + 4.6 && i % 2 === 0;
      const tone = zebra ? '#e6eaf2' : alley > 0.5 ? pick(['#978b86', '#877c79', '#a59891', '#8f8180'], r()) : pick(['#a2a9b8', '#959cac', '#b0b7c5', '#9aa1b1', '#c3cad8'], r());
      const k = 0.9 + r() * 0.16;
      g.quad([P(s, u0, half), P(s, u1, half), P(s + DS, u1, half2), P(s + DS, u0, half2)], [[u0 * half * 0.55, s * 0.55], [u1 * half * 0.55, s * 0.55], [u1 * half * 0.55, (s + DS) * 0.55], [u0 * half * 0.55, (s + DS) * 0.55]], [tone], [k], [0, 1, 0], true);
    }
  }
}

// ── 公園 ──
// 光禿禿的樹：樹枝上面積雪，纏著一圈圈小燈；berry 是結紅果子的七竈
function bareTree(t: City, bark: Geo, x: number, z: number, H: number, r: R, o: { bulbs?: string; berry?: boolean } = {}): void {
  const y = groundAt(x, z) - 0.1;
  t.at(0, 0, 0);
  const tips: Vector3[] = [];
  const grow = (a: Vector3, dir: Vector3, len: number, rad: number, depth: number) => {
    const b = a.clone().addScaledVector(dir, len);
    limb(bark, a, b, rad, rad * 0.7, '#9b918e');
    if (depth > 0) t.snow.along(a, b, rad * 0.86, Math.max(0.034, rad * 0.95));
    if (o.bulbs && rad > 0.022) {
      const turns = Math.max(3, Math.round(len / (depth ? 0.17 : 0.065)));
      const side = new Vector3(1, 0, 0).cross(dir).normalize();
      const up = dir.clone().cross(side);
      for (let i = 0; i < turns; i += 1) {
        const q = i * 1.9;
        const p = a.clone().addScaledVector(dir, ((i + 0.5) / turns) * len).addScaledVector(side, Math.cos(q) * (rad + 0.02)).addScaledVector(up, Math.sin(q) * (rad + 0.02));
        t.bulb.box(p.x, p.y, p.z, 0.042, 0.042, 0.042, { color: o.bulbs });
      }
    }
    if (depth === 3) { tips.push(b); return; }
    const n = depth === 0 ? 5 : 3;
    const spin = r() * 6;
    for (let i = 0; i < n; i += 1) {
      const ang = spin + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.6;
      const open = depth === 0 ? 0.75 + r() * 0.35 : 0.55 + r() * 0.45;
      const side = new Vector3(Math.cos(ang), 0, Math.sin(ang));
      const d = dir.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open)).add(new Vector3(0, 0.14, 0)).normalize();
      grow(b, d, len * (depth === 0 ? 0.74 : 0.74) * (0.8 + r() * 0.4), rad * 0.58, depth + 1);
    }
  };
  bark.at(0, 0, 0);
  grow(new Vector3(x, y, z), new Vector3((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), H * 0.34, H * 0.03, 0);
  t.snow.lump(x, y + 0.02, z, 0.55, 0.3, 0.55);
  if (o.berry) for (const p of tips) if (r() < 0.75) {
    for (let i = 0; i < 9; i += 1) t.metal.box(p.x + (r() - 0.5) * 0.24, p.y - 0.06 - r() * 0.16, p.z + (r() - 0.5) * 0.24, 0.07, 0.07, 0.07, { color: pick(['#d8281e', '#e8402a', '#b81c18'], r()) });
    t.snow.lump(p.x, p.y - 0.02, p.z, 0.17, 0.12, 0.17, 7);
  }
}
// 針葉樹：一層綠、一層雪
function conifer(t: City, x: number, z: number, H: number, r: R): void {
  t.at(x, groundAt(x, z) - 0.15, z, r() * 6);
  t.metal.cyl(0, 0, 0, H * 0.035, H * 0.025, H * 0.25, 6, '#5a463a');
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const u = i / n;
    const [y, R0] = [H * (0.12 + u * 0.8), H * 0.27 * (1 - u) + H * 0.03];
    t.metal.cyl(0, y, 0, R0, R0 * 0.3, H * 0.19, 9, pick(['#2f5a48', '#376651', '#2a5142'], r()), 0.6);
    t.snow.lump(0, y + H * 0.035, 0, R0 * 0.9, H * 0.13, R0 * 0.9, 9, 0.3);
  }
}
function parkLamp(t: City, x: number, z: number, solid: Solid): void {
  t.at(x, groundAt(x, z) - 0.1, z);
  const c = '#39424f';
  t.metal.cyl(0, 0, 0, 0.14, 0.1, 0.4, 8, c);
  t.metal.cyl(0, 0.4, 0, 0.05, 0.04, 2.6, 8, c);
  t.metal.box(0, 2.72, 0, 0.92, 0.05, 0.05, { color: c });
  t.snow.cap(0, 2.745, 0, 0.7, 0.07, 0.06);
  for (const s of [-1, 1]) {
    t.metal.cyl(s * 0.42, 2.72, 0, 0.05, 0.09, 0.08, 8, c);
    t.lampG.cyl(s * 0.42, 2.8, 0, 0.09, 0.16, 0.1, 10, '#ffffff');
    t.lampG.cyl(s * 0.42, 2.9, 0, 0.16, 0.12, 0.14, 10, '#ffffff', 1, '#ffffff');
    t.snow.lump(s * 0.42, 3.03, 0, 0.16, 0.12, 0.16, 9);
  }
  t.glow(0, 2.6, 0, 1.5, '#d6e4ff');
  t.spot(0, 0, 3.2, '#7fa4e8');
  solid.push({ x, z, r: 0.3 });
}
// 沒有椅背的長椅：椅面的雪掃開了，扶手上還留著一點
export function parkBench(t: City): void {
  for (let i = 0; i < 4; i += 1) t.wood.box(0, 0.46, -0.2 + i * 0.135, 1.96, 0.05, 0.115, { color: '#b07a4a', along: true });
  for (const s of [-0.88, 0.88]) {
    for (const z of [-0.2, 0.2]) t.metal.box(s, 0.3, z, 0.06, 0.64, 0.06, { color: '#30363f' });
    t.metal.box(s, 0.42, 0, 0.06, 0.05, 0.46, { color: '#30363f' });
    t.wood.box(s, 0.65, 0, 0.1, 0.05, 0.54, { color: '#b07a4a' });
    t.snow.cap(s, 0.67, 0, 0.11, 0.54, 0.075, { cell: 0.2, rough: 0.6 });
  }
  // 掃到兩邊、椅子後面的雪
  for (const s of [-1, 1]) t.snow.lump(s * 1.24, -0.04, 0.1, 0.36, 0.26, 0.5, 10, 0.3);
}
// 結冰的噴水池
function fountain(t: City, r: R): void {
  t.at(FOUNTAIN.x, -0.1, FOUNTAIN.z);
  const R0 = FOUNTAIN.r;
  const N = 24;
  for (let i = 0; i < N; i += 1) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    t.push(Math.sin(a) * R0, 0, Math.cos(a) * R0, a);
    t.stone.box(0, 0.3, 0, (Math.PI * 2 * R0) / N + 0.05, 0.64, 0.36, { color: '#c3beb6', ao: 0.7 });
    t.snow.cap(0, 0.61, 0, (Math.PI * 2 * R0) / N + 0.08, 0.42, 0.17, { lip: 0.03, rough: 0.6, cell: 0.3 });
    t.pop();
  }
  t.ice.cyl(0, 0.3, 0, R0 - 0.15, R0 - 0.15, 0.06, N, '#a9d2f0', 1, '#bfe0f6');
  for (let i = 0; i < 9; i += 1) { const a = r() * 6.3; t.snow.lump(Math.sin(a) * (0.9 + r() * 0.9), 0.34, Math.cos(a) * (0.9 + r() * 0.9), 0.3 + r() * 0.3, 0.1, 0.3 + r() * 0.2, 9, 0.3); }
  t.stone.cyl(0, 0.3, 0, 0.42, 0.24, 0.9, 12, '#b9b4ac');
  for (const [y, rad] of [[1.2, 1.12], [2.1, 0.66]] as const) {
    t.stone.cyl(0, y - 0.18, 0, 0.26, rad, 0.2, 16, '#c3beb6', 0.7);
    t.stone.cyl(0, y + 0.02, 0, rad, rad, 0.07, 16, '#cfcac2', 1, '#cfcac2');
    t.snow.lump(0, y + 0.07, 0, rad * 0.96, 0.17, rad * 0.96, 16);
    // 流到一半凍住的水
    for (let i = 0; i < rad * 26; i += 1) {
      const a = (i / Math.floor(rad * 26 + 1)) * Math.PI * 2 + r() * 0.1;
      const h = Math.min(y - 0.3, 0.25 + r() * 0.75);
      t.ice.cyl(Math.sin(a) * (rad + 0.01), y + 0.07 - h, Math.cos(a) * (rad + 0.01), 0.006, 0.045 + r() * 0.03, h, 5, pick(['#d2ebff', '#bfe0fa', '#e6f5ff'], r()));
    }
  }
  t.stone.cyl(0, 1.2, 0, 0.17, 0.12, 0.8, 10, '#b9b4ac');
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * 6.28; const p = (u: number): V3 => [Math.sin(a) * 0.52 * u, 2.2 + Math.sin(u * 2.4) * 0.62, Math.cos(a) * 0.52 * u]; for (let k = 0; k < 4; k += 1) strut(t.ice, p(k / 4), p((k + 1) / 4), 0.055, '#e0f2ff'); }
  t.ice.cyl(0, 2.2, 0, 0.08, 0.02, 0.95, 6, '#e6f5ff');
}
// 雪雕：圓頂、兩座塔的洋館（冰的窗戶晚上透出藍光）
function snowHall(t: City): void {
  t.at(HALL.x, -0.1, HALL.z, 0.95);
  const g = t.carve;
  const [A, B, C] = ['#ffffff', '#e4ecf8', '#c8d6ea'];
  t.snow.cap(0, 0, 0, 6.6, 4.4, 0.55, { cell: 0.8, lip: 0.2 });
  for (let i = 0; i < 4; i += 1) g.box(0, 0.5 + i * 0.13, 1.72 - i * 0.2, 2.5 - i * 0.14, 0.14, 0.7, { color: i % 2 ? B : A });
  g.box(0, 1.65, 0, 4.9, 2.1, 2.5, { color: A, ao: 0.82 });
  g.box(0, 2.76, 0, 5.15, 0.18, 2.75, { color: B });
  g.box(0, 0.75, 0, 5.15, 0.3, 2.75, { color: B });
  t.snow.cap(0, 2.84, 0, 5.2, 2.8, 0.24, { cell: 0.6 });
  for (let i = 0; i <= 8; i += 1) g.box(-2.36 + i * 0.59, 1.72, 1.29, 0.14, 1.9, 0.14, { color: B });
  for (let i = 0; i < 8; i += 1) if (i !== 3 && i !== 4) for (const y of [1.28, 2.14]) { t.ice.box(-2.065 + i * 0.59, y, 1.24, 0.27, 0.5, 0.08, { color: '#9fd0f6' }); g.box(-2.065 + i * 0.59, y - 0.29, 1.29, 0.36, 0.07, 0.12, { color: A }); }
  // 大門、門廊
  g.box(0, 1.98, 1.62, 1.5, 0.2, 0.8, { color: A });
  g.quad([[-0.85, 2.08, 2.04], [0.85, 2.08, 2.04], [0, 2.6, 2.04], [0, 2.6, 2.04]], [[0, 0], [1, 0], [0.5, 0.4], [0.5, 0.4]], [A], [1]);
  for (const s of [-1, 1]) { g.cyl(s * 0.62, 0.95, 1.9, 0.1, 0.085, 0.96, 8, A); g.quad(s < 0 ? [[-0.85, 2.08, 1.2], [-0.85, 2.08, 2.04], [0, 2.6, 2.04], [0, 2.6, 1.2]] : [[0.85, 2.08, 2.04], [0.85, 2.08, 1.2], [0, 2.6, 1.2], [0, 2.6, 2.04]], [[0, 0], [1, 0], [1, 1], [0, 1]], [A], [1]); }
  t.ice.box(0, 1.4, 1.27, 0.62, 0.95, 0.1, { color: '#8cc4f2' });
  // 兩邊的塔
  for (const s of [-1, 1]) {
    g.box(s * 2.25, 2.35, 0.2, 1.05, 3.5, 1.25, { color: A, ao: 0.85 });
    g.box(s * 2.25, 4.1, 0.2, 1.24, 0.16, 1.44, { color: B });
    t.ice.box(s * 2.25, 3.45, 0.8, 0.34, 0.62, 0.08, { color: '#9fd0f6' });
    g.cyl(s * 2.25, 4.18, 0.2, 0.84, 0.03, 1.15, 4, B);
    t.snow.lump(s * 2.25, 5.1, 0.2, 0.17, 0.26, 0.17, 8);
  }
  // 中間的圓頂
  g.cyl(0, 2.85, 0, 1.02, 1, 0.75, 16, A, 0.85);
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.283; g.box(Math.sin(a) * 1.02, 3.2, Math.cos(a) * 1.02, 0.12, 0.7, 0.12, { color: C }); }
  t.snow.lump(0, 3.58, 0, 1.14, 1.05, 1.14, 20, 0.02);
  g.cyl(0, 4.55, 0, 0.2, 0.18, 0.42, 8, A);
  g.cyl(0, 4.97, 0, 0.26, 0.01, 0.42, 8, B);
  t.glow(0, 1.6, 2.9, 1.7, '#5a9cff');
  t.glow(2.2, 1.2, 2.6, 0.9, '#b488ff');
  t.spot(0, 2.9, 4.2, '#5a8cf0');
}
// 雪的貓頭鷹（小方塊堆的）和雪人
function sculptures(t: City): void {
  t.at(OWL.x, -0.1, OWL.z, -0.55);
  t.snow.cap(0, 0, 0, 2.3, 2, 0.45, { cell: 0.5 });
  const e = (x: number, y: number, z: number, c: V3, s: V3) => ((x - c[0]) / s[0]) ** 2 + ((y - c[1]) / s[1]) ** 2 + ((z - c[2]) / s[2]) ** 2 < 1;
  const k = 0.085;
  t.carve.voxels([24, 32, 20], k, [-12 * k, 0.4, -10 * k], (x, y, z) => {
    const ax = Math.abs(x);
    const face = z > 0.35;
    if (face && Math.hypot(ax - 0.3, y - 1.95) < 0.13) return '#6d84a8';
    if (face && Math.hypot(ax - 0.3, y - 1.95) < 0.3 && z < 0.8) return '#d3dff0';
    if (ax < 0.1 && y > 1.58 && y < 1.82 && z > 0.5 && z < 0.86) return '#aebfd8';
    if (e(x, y, z, [0, 1.36, 0], [0.86, 1.18, 0.68])) return y < 1.35 && face && Math.sin(x * 17 + Math.floor(y * 6) * 1.6) > 0.55 ? '#cbd8ea' : '#ffffff';
    if (y > 2.1 && y < 2.75 && Math.abs(ax - 0.52) < 0.2 * (1 - (y - 2.1) / 0.65) && Math.abs(z) < 0.16) return '#f2f6fc';
    if (e(x, y, z, [Math.sign(x) * 0.82, 1.25, -0.06], [0.2, 0.8, 0.46])) return '#dfe8f5';
    return null;
  });
  t.glow(0, 1.2, 1.7, 1.2, '#8a9cff');
  t.spot(0, 1.4, 2.6, '#7a86f0');
  // 雪人：攤車旁邊、步道邊
  for (const [x, z, ry, scarf] of [[-7.9, 10.6, 0.8, '#c8322a'], [5.5, 13.8, -0.7, '#2f6aa8']] as const) {
    t.at(x, groundAt(x, z) - 0.05, z, ry);
    t.snow.lump(0, 0.3, 0, 0.44, 0.44, 0.44, 14, 0.04);
    t.snow.lump(0, 0.28, 0, 0.45, 0.02, 0.45, 14, 0.04);
    t.snow.lump(0, 0.86, 0, 0.3, 0.3, 0.3, 14, 0.03);
    t.metal.cyl(0, 0.7, 0, 0.32, 0.3, 0.12, 12, scarf);
    t.metal.box(0.2, 0.55, 0.3, 0.12, 0.3, 0.05, { color: scarf });
    for (const s of [-1, 1]) t.metal.box(s * 0.1, 0.98, 0.26, 0.05, 0.05, 0.04, { color: '#23242a' });
    for (const y of [0.45, 0.6]) t.metal.box(0, y, 0.42 - (y - 0.45) * 0.4, 0.05, 0.05, 0.04, { color: '#23242a' });
    t.push(0, 0.92, 0.27, 0, Math.PI / 2); t.metal.cyl(0, 0, 0, 0.035, 0.005, 0.24, 6, '#ee7f2c'); t.pop();
    t.metal.cyl(0, 1.12, 0, 0.29, 0.29, 0.04, 12, '#30333d', 1, '#30333d');
    t.metal.cyl(0, 1.14, 0, 0.19, 0.18, 0.24, 12, '#30333d', 1, '#30333d');
    t.snow.lump(0, 1.37, 0, 0.18, 0.06, 0.18, 9);
    for (const s of [-1, 1]) strut(t.metal, [s * 0.38, 0.6, 0], [s * 0.72, 0.86, 0.1], 0.035, '#6a4e3a');
  }
}
// 烤玉米攤車：條紋棚子（上面厚厚一層雪）、烤架、玉米、旗子
export function cornCart(t: City, solid: Solid): V3 {
  t.at(CART.x, -0.02, CART.z, 1.15);
  t.wood.box(0, 0.62, 0, 2.3, 0.72, 0.92, { color: '#d8a03a', along: true, ao: 0.7 });
  t.wood.box(0, 1.0, 0.04, 2.5, 0.07, 1.1, { color: '#a8703f', along: true });
  for (const s of [-1, 1]) {
    t.push(s * 0.8, 0.34, 0.5, 0, Math.PI / 2);
    t.wood.cyl(0, -0.03, 0, 0.34, 0.34, 0.07, 14, '#5a3a26', 1, '#8a5a3a');
    t.pop();
    for (const z of [-0.42, 0.42]) t.wood.box(s * 1.13, 1.5, z, 0.06, 1.0 + (z < 0 ? 0.24 : 0), 0.06, { color: '#5a3a26' });
  }
  // 棚子
  for (let i = 0; i < 9; i += 1) {
    const x = -1.35 + (i + 0.5) * 0.3;
    const c = i % 2 ? '#f8f2e2' : '#e8a82e';
    t.paper.quad([[x - 0.15, 1.96, 0.86], [x + 0.15, 1.96, 0.86], [x + 0.15, 2.3, -0.7], [x - 0.15, 2.3, -0.7]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
    t.paper.box(x, 1.88, 0.86, 0.3, 0.17, 0.02, { color: c });
  }
  t.snow.sheet([-1.38, 2.31, -0.72], [2.76, 0, 0], [0, -0.33, 1.5], 0.24, { cell: 0.35 });
  t.neonH(4, 0, 0.62, 0.52, 1.9, 0, 0.46);
  // 烤架、玉米
  t.metal.box(-0.45, 1.09, 0.06, 1.2, 0.14, 0.62, { color: '#4a4c54' });
  t.lampG.box(-0.45, 1.165, 0.06, 1.1, 0.012, 0.52, { color: '#ff7a3a' });
  for (let i = 0; i < 7; i += 1) t.metal.box(-0.95 + i * 0.165, 1.19, 0.06, 0.015, 0.02, 0.6, { color: '#8a8d96' });
  const corn = (x: number, y: number, z: number, ry: number, brown: boolean) => {
    t.push(x, y, z, ry, Math.PI / 2);
    t.metal.cyl(0, -0.15, 0, 0.032, 0.042, 0.08, 8, brown ? '#e8a42a' : '#ffd24a');
    t.metal.cyl(0, -0.07, 0, 0.042, 0.044, 0.12, 8, brown ? '#c87a22' : '#ffcf3e');
    t.metal.cyl(0, 0.05, 0, 0.044, 0.018, 0.12, 8, brown ? '#e8a42a' : '#ffd75e');
    t.metal.cyl(0, -0.27, 0, 0.012, 0.014, 0.12, 5, '#a8c86a');
    t.pop();
  };
  for (let i = 0; i < 6; i += 1) corn(-0.9 + i * 0.18, 1.24, 0.08, 0.05, i % 2 === 0);
  for (let i = 0; i < 9; i += 1) corn(0.42 + (i % 3) * 0.2 + (i > 5 ? 0.1 : 0), 1.09 + Math.floor(i / 3) * 0.075, 0.08, 0.1, false);
  t.red(-1.2, 1.9, 0.95, 0.9, 1, false);
  t.red(1.2, 1.9, 0.95, 0.9, 1, false);
  t.flag(1.75, 0.3, 5, 0, 2.5);
  t.glow(0, 1.75, 0.5, 1.5, '#ffab5c');
  t.spot(0, 1.1, 2.8, '#ff9a4a');
  solid.push({ x: CART.x, z: CART.z, r: 1.7 });
  const v = t.world(-0.45, 1.3, 0.06);
  return [v.x, v.y, v.z];
}
export function park(t: City, bark: Geo, solid: Solid, r: R): void {
  // 起點的木牌
  t.at(4.7, 0.15, 14.9, -0.42);
  for (const s of [-1, 1]) t.wood.box(s * 1.02, 0.62, 0, 0.12, 1.7, 0.12, { color: '#6a4a34' });
  t.wideSign(0, 1.08, 0.08, 1.95, 7);
  t.snow.cap(0, 1.4, 0.04, 2.25, 0.24, 0.17, { cell: 0.3 });
  fountain(t, r);
  snowHall(t);
  sculptures(t);
  // 樹：靠步道的纏著小燈
  const GOLD = '#ffd98a';
  const BLUE = '#8fc4ff';
  for (const [x, z, H, bulbs, berry] of [
    [-6.6, 16.4, 5, GOLD, false], [7.4, 9, 5.2, GOLD, false], [-7.4, 2, 5.4, GOLD, false], [6, -8.4, 4.8, GOLD, false], [-5.8, -19.5, 5.2, BLUE, false], [-5.4, -28, 5.4, GOLD, false], [5.6, -36, 5.2, BLUE, false], [-7, -38, 5, BLUE, false],
    [11.8, 16, 5, '', true], [12.4, 5.4, 4.6, '', true], [-11, 7.4, 5, '', true], [-12.6, 18, 5.4, '', false], [14.5, -8, 5, '', false], [-15.6, -3, 5.6, '', true], [-14, -24, 5.6, '', false], [14.6, 24, 5, '', false], [-9, 27, 5, GOLD, false], [9, 29, 5, GOLD, false], [-16, -36, 5.4, '', true],
  ] as const) bareTree(t, bark, x, z, H, r, { ...(bulbs ? { bulbs } : {}), berry });
  for (const [x, z, H] of [[-18, 12, 6.4], [-20.5, 5, 7.6], [-19, -14, 7], [-22, -22, 8.4], [-17.5, 24, 6.8], [16.4, 11, 5.6], [-12, -47, 7], [-18, -58, 8.4], [-24, -44, 8], [13, -52, 7], [17, -62, 7.6], [-15, -70, 7.4], [-26, -66, 9], [9.5, -47, 5.6], [-27, -34, 9], [-34, -52, 9], [-31, -76, 9], [16.5, 34, 7], [-16, 38, 7.6], [2, 41, 6.6], [-5, 39, 5.8]] as const) conifer(t, x, z, H, r);
  for (const z of [12.4, 2.2, -10.6, -19]) parkLamp(t, -4.5, z, solid);
  for (const z of [11.4, 2.4, -6, -17]) parkLamp(t, 4.6 + (z === -17 ? 1.3 : 0), z, solid);
  // 花壇：石頭圈裡一大塊雪，露出幾枝枯枝
  for (const [x, z, w, d] of [[8.2, 14.2, 3, 2.2], [-9.6, 13.2, 2.8, 2.2], [-9.8, -3.4, 3.2, 2.2]] as const) {
    t.at(x, groundAt(x, z) - 0.12, z, 0.1);
    for (const s of [-1, 1]) { t.stone.box(0, 0.22, s * d / 2, w, 0.6, 0.24, { color: '#b5aca0', ao: 0.7 }); t.stone.box(s * w / 2, 0.22, 0, 0.24, 0.6, d, { color: '#b5aca0', ao: 0.7 }); }
    t.snow.cap(0, 0.48, 0, w + 0.3, d + 0.3, 0.42, { cell: 0.35, rough: 0.5 });
    for (let i = 0; i < 12; i += 1) { const [a, b] = [(r() - 0.5) * w * 0.7, (r() - 0.5) * d * 0.7]; strut(t.wood, [a, 0.7, b], [a + (r() - 0.5) * 0.4, 1.12 + r() * 0.35, b + (r() - 0.5) * 0.4], 0.024, '#7a5a44'); }
  }
  // 冰燭：步道兩邊，冰塊裡點著小小的火
  for (let s = 5; s < 45; s += 4.1) for (const side of [-1, 1]) {
    const q = toWorld(s + (side > 0 ? 1.6 : 0), side * (halfWidth(s) + 0.42));
    if (Math.hypot(q.x - 3.15, q.z - 5) < 1.8 || Math.hypot(q.x + 3.15, q.z + 4.4) < 1.8 || Math.hypot(q.x - CART.x, q.z - CART.z) < 1.8) continue;
    t.at(q.x, groundAt(q.x, q.z) + 0.02, q.z, r() * 3);
    t.ice.cyl(0, 0, 0, 0.15, 0.125, 0.3, 10, '#cfe8ff');
    t.lampG.cyl(0, 0.05, 0, 0.05, 0.035, 0.15, 6, '#ffb24a');
    t.snow.lump(0, -0.05, 0, 0.25, 0.1, 0.25, 9);
    t.spot(0, 0, 0.95, '#ff9a4a');
  }
}

// ── 拉麵橫丁 ──
export interface Folk { x: number; y: number; z: number; face: number; kind: 'chef' | 'guest'; seed: number }
interface Shop { s0: number; s1: number; side: -1 | 1; name: number; noren: number; kind: 'bar' | 'door'; wood: string; H: number; guest?: boolean }
// 招牌、暖簾的編號照 sapporo.ts 的 WIDE、NOREN：0 味噌、1 札幌、2 醤油、3 塩、4 餃子、5 辛味噌、6 バター
const SHOPS: readonly Shop[] = [
  { s0: 84, s1: 89.4, side: 1, name: 3, noren: 3, kind: 'door', wood: '#7a5638', H: 5.1 },
  { s0: 89.4, s1: 94.6, side: 1, name: 2, noren: 2, kind: 'bar', wood: '#6a4a32', H: 5.6, guest: true },
  { s0: 94.6, s1: 99.6, side: 1, name: 4, noren: 4, kind: 'door', wood: '#5a3e2a', H: 5 },
  { s0: 99.6, s1: 105.4, side: 1, name: 1, noren: 1, kind: 'bar', wood: '#74523a', H: 5.7 },
  { s0: 105.4, s1: 110.6, side: 1, name: 6, noren: 6, kind: 'door', wood: '#6a4a32', H: 5.1 },
  { s0: 84, s1: 89, side: -1, name: 5, noren: 5, kind: 'bar', wood: '#5e4230', H: 3.9 },
  { s0: 89, s1: 94, side: -1, name: 0, noren: 0, kind: 'door', wood: '#74523a', H: 3.8 },
  { s0: 94, s1: 99.2, side: -1, name: 3, noren: 7, kind: 'bar', wood: '#6a4a32', H: 4, guest: true },
  { s0: 99.2, s1: 104.4, side: -1, name: 6, noren: 6, kind: 'door', wood: '#5a3e2a', H: 3.8 },
  { s0: 104.4, s1: 110.6, side: -1, name: 4, noren: 4, kind: 'door', wood: '#7a5638', H: 4 },
];

// 一間店，正面在 z = 0。bar：打開的吧台；door：拉門和窗
function ramenShop(t: City, o: { w: number; name: number; noren: number; kind: 'bar' | 'door'; wood: string; H: number; big?: boolean; guest?: boolean; stools: number }, r: R, folk: Folk[], steam: V3[]): void {
  const { w, wood, H } = o;
  const D = 2.7;
  const dk = dark(wood, 0.55);
  // 屋簷以上的牆、兩側、後面；屋頂厚厚一層雪
  t.wood.box(0, (H + 2.4) / 2, -D / 2, w, H - 2.4, D, { color: wood });
  for (const s of [-1, 1]) t.wood.box(s * (w / 2 - 0.05), 1.3, -D / 2, 0.1, 2.7, D, { color: wood, ao: 0.6 });
  t.wood.box(0, 1.3, -D, w, 2.7, 0.1, { color: wood, ao: 0.6 });
  for (let i = 0; i <= 3; i += 1) t.wood.box(-w / 2 + 0.07 + (i / 3) * (w - 0.14), (H + 2.7) / 2, 0.03, 0.13, H - 2.6, 0.12, { color: dk });
  t.wood.box(0, H + 0.03, -D / 2 + 0.1, w + 0.06, 0.2, D + 0.44, { color: dk, along: true });
  t.snow.cap(0, H + 0.12, -D / 2 + 0.1, w + 0.1, D + 0.56, 0.44, { cell: 0.55, lip: 0.13, seed: o.name });
  t.icicles(-w / 2 + 0.1, w / 2 - 0.1, H - 0.05, 0.36, r, 0.2);
  // 瓦的小屋簷、上面的雪、冰柱
  t.tiles(-w / 2 - 0.02, w / 2 + 0.02, [2.42, 0.95], [2.86, 0], '#5a5f6a', { wood: dk, thick: 0.08 });
  t.snow.sheet([-w / 2 + 0.02, 2.9, -0.02], [w - 0.04, 0, 0], [0, -0.42, 0.93], 0.27, { cell: 0.38, seed: o.name * 3, lip: 0.1 });
  t.icicles(-w / 2 + 0.1, w / 2 - 0.1, 2.34, 0.97, r);
  // 招牌、上面的小窗、通風管
  t.wideSign(0, o.big ? 3.75 : 3.42, 0.14, o.big ? 3.1 : Math.min(2.2, w * 0.44), o.name);
  t.snow.cap(0, (o.big ? 3.75 + 0.4 : 3.42 + 0.284) + 0.05, 0.12, (o.big ? 3.1 : Math.min(2.2, w * 0.44)) + 0.14, 0.2, 0.1, { cell: 0.3 });
  if (H > 4.6) for (const s of [-1, 1]) {
    const x = s * w * 0.36;
    t.pane(x, 3.95, 0.05, 0.86, 0.94, r() < 0.4 ? 1 : 0);
    for (const q of [-1, 1]) t.wood.box(x, 3.95 + q * 0.5, 0.08, 1.02, 0.08, 0.13, { color: dk });
    t.snow.cap(x, 3.5, 0.13, 0.98, 0.17, 0.08);
  }
  t.metal.cyl(w / 2 - 0.3, H, -0.8, 0.13, 0.13, 0.8, 9, '#9aa2ae');
  t.metal.cyl(w / 2 - 0.3, H + 0.8, -0.8, 0.2, 0.05, 0.14, 9, '#7d858f');
  t.metal.box(-w / 2 + 0.09, 1.5, 0.08, 0.07, 2.9, 0.07, { color: '#8a909a' });
  // 紅燈籠一排
  const n = o.big ? 5 : 4;
  const word = [0, 2, 1, 3, 1, 0, 1, 1][o.name] ?? 1;
  for (let i = 0; i < n; i += 1) {
    const x = -w / 2 + 0.42 + (i / (n - 1)) * (w - 0.84);
    t.red(x, 2.42, 0.86, o.kind === 'bar' ? 0.8 : 0.92, word, false);
  }
  t.glow(-w * 0.26, 2.0, 0.95, 0.72, '#ff9a4c', true);
  t.glow(w * 0.26, 2.0, 0.95, 0.72, '#ff9a4c', true);
  t.spot(-w * 0.25, 1.0, 1.7, '#ff9440');
  t.spot(w * 0.25, 1.0, 1.7, '#ff9c48');

  if (o.kind === 'door') {
    const dx = (r() < 0.5 ? -1 : 1) * w * 0.17;
    const [doorW, winW] = [w * 0.44, w * 0.38];
    t.wood.box(0, 1.35, -0.04, w, 2.7, 0.08, { color: wood, ao: 0.6 });
    const x1 = dx > 0 ? w / 2 - doorW / 2 - 0.2 : -w / 2 + doorW / 2 + 0.2;
    t.pane(x1, 1.1, 0.03, doorW, 2.1, 1);
    for (let i = 0; i <= 4; i += 1) t.wood.box(x1 - doorW / 2 + (i / 4) * doorW, 1.1, 0.06, i === 2 ? 0.1 : 0.055, 2.14, 0.06, { color: dk });
    for (const y of [0.1, 0.55, 2.18]) t.wood.box(x1, y, 0.06, doorW + 0.1, 0.09, 0.07, { color: dk, along: true });
    t.noren(x1, 2.26, 0.22, doorW + 0.1, 0.78, o.noren, 4);
    const x2 = dx > 0 ? -w / 2 + winW / 2 + 0.24 : w / 2 - winW / 2 - 0.24;
    t.pane(x2, 1.5, 0.03, winW, 1.05, 2);
    for (let i = 0; i <= 6; i += 1) t.wood.box(x2 - winW / 2 + (i / 6) * winW, 1.5, 0.07, i % 3 ? 0.03 : 0.07, 1.1, 0.05, { color: dk });
    for (const y of [0.94, 2.06]) t.wood.box(x2, y, 0.09, winW + 0.16, 0.09, 0.16, { color: dk, along: true });
    for (let i = 0; i < 4; i += 1) t.strip((i * 3 + o.name) % 8, x2 - winW * 0.36 + i * winW * 0.24, 0.6, 0.012, 0.52);
    t.glow(x1, 1.5, 0.75, 0.75, '#ffb060', true);
    // 門口的東西：啤酒箱、立牌、雪鏟
    const side = Math.sign(x2);
    for (let i = 0; i < 3; i += 1) { t.wood.box(x2 + side * 0.36, 0.15 + i * 0.27, 0.3, 0.46, 0.25, 0.34, { color: i % 2 ? '#d8a83a' : '#c8452a', ao: 0.8 }); t.wood.box(x2 + side * 0.36, 0.15 + i * 0.27, 0.475, 0.34, 0.09, 0.01, { color: '#fff2d8' }); }
    t.push(x2 - side * 0.35, 0, 0.42, 0, -0.16);
    t.wood.box(0, 0.42, 0, 0.44, 0.78, 0.05, { color: dk });
    t.strip((o.name + 5) % 8, -0.1, 0.44, 0.035, 0.6);
    t.strip((o.name + 2) % 8, 0.1, 0.44, 0.035, 0.6);
    t.pop();
    strut(t.wood, [x1 + Math.sign(x1) * doorW * 0.56, 0.1, 0.22], [x1 + Math.sign(x1) * doorW * 0.56, 1.35, 0.1], 0.035, '#b08a5a');
    t.metal.box(x1 + Math.sign(x1) * doorW * 0.56, 0.14, 0.25, 0.32, 0.36, 0.03, { color: '#3f7ab0' });
    return;
  }

  // ── 吧台 ──
  const iw = w - 0.24;
  const warm = '#c99a62';
  t.room.box(0, 1.35, -D + 0.12, iw, 2.5, 0.08, { color: warm });
  for (const s of [-1, 1]) t.room.box(s * (iw / 2 - 0.02), 1.35, -D / 2, 0.06, 2.5, D - 0.2, { color: '#b5844e' });
  t.room.box(0, 2.44, -D / 2, iw, 0.06, D - 0.1, { color: '#8a6440' });
  t.room.box(0, 0.09, -D / 2, iw, 0.1, D - 0.1, { color: '#8d8478' });
  for (let i = 0; i < 6; i += 1) t.room.box(-iw / 2 + ((i + 0.5) / 6) * iw, 1.35, -D + 0.17, 0.05, 2.5, 0.03, { color: '#a87a48' });
  // 後面：不鏽鋼台子、爐子、鍋子、抽風罩
  t.room.box(0, 0.47, -D + 0.5, iw - 0.1, 0.8, 0.66, { color: '#a9b0ba', top: '#cfd5dc', ao: 0.7 });
  const pots = o.big ? [-1.5, -0.72, 1.1] : [-1.35, -0.6];
  for (const x of pots) {
    t.room.cyl(x, 0.87, -D + 0.5, 0.27, 0.27, 0.05, 12, '#33353c');
    t.room.cyl(x, 0.92, -D + 0.5, 0.25, 0.25, 0.42, 14, '#c6ccd4', 0.75);
    t.room.cyl(x, 1.33, -D + 0.5, 0.265, 0.265, 0.03, 14, '#e6eaee', 1, x === pots[1] ? '#e8d6a8' : '#c98a3c');
    for (const s of [-1, 1]) t.room.box(x + s * 0.28, 1.2, -D + 0.5, 0.06, 0.04, 0.14, { color: '#8a919b' });
    const v = t.world(x, 1.4, -D + 0.55);
    steam.push([v.x, v.y, v.z]);
  }
  t.room.box((pots[0]! + pots[1]!) / 2, 2.16, -D + 0.5, 1.9, 0.36, 0.8, { color: '#9aa1ab', ao: 0.8 });
  // 架子：碗、瓶子
  for (const y of [1.5, 1.86]) {
    t.room.box(w * 0.2, y, -D + 0.32, w * 0.42, 0.04, 0.3, { color: '#7a5434' });
    for (let i = 0; i < 9; i += 1) {
      const x = w * 0.2 - w * 0.19 + i * w * 0.0475;
      if (y < 1.6) for (let k = 0; k < 3; k += 1) { if (i % 2 === 0) t.room.cyl(x, y + 0.02 + k * 0.045, -D + 0.32, 0.05, 0.1, 0.05, 10, k % 2 ? '#c8371f' : '#f4ecdc', 0.8, '#f8f2e6'); } else t.room.cyl(x, y + 0.02, -D + 0.32, 0.04, 0.036, 0.2, 7, pick(['#3f6a3a', '#8a3a24', '#c8a24a', '#2f3a5a', '#e8dcc0'], r()), 1, '#2a201a');
    }
  }
  for (let i = 0; i < 7; i += 1) t.strip((i + o.name) % 8, -iw / 2 + 0.32 + i * 0.27, 1.68, -D + 0.2, 0.42);
  // 吧台：木檯面、前面的木板、上面一階放碗
  t.room.box(0, 0.44, -0.16, iw, 0.84, 0.14, { color: '#9a3a26', ao: 0.6 });
  for (let i = 0; i < Math.round(iw / 0.24); i += 1) t.room.box(-iw / 2 + 0.12 + i * 0.24, 0.44, -0.08, 0.03, 0.8, 0.03, { color: '#7a2c1c' });
  t.room.box(0, 0.88, -0.08, iw, 0.07, 0.48, { color: '#d09a5c', along: true });
  t.room.box(0, 1.02, -0.38, iw, 0.2, 0.2, { color: '#b27a44', along: true });
  t.room.box(0, 1.135, -0.38, iw, 0.035, 0.28, { color: '#dcab6c', along: true });
  t.room.box(0, 0.24, 0.06, iw, 0.05, 0.05, { color: '#c8a24a' });
  // 前面的柱子、暖簾
  for (const s of [-1, 1]) t.wood.box(s * (w / 2 - 0.08), 1.3, 0.05, 0.17, 2.7, 0.17, { color: dk, ao: 0.6 });
  t.wood.box(0, 2.36, 0.05, w, 0.14, 0.17, { color: dk, along: true });
  const cloths = 3;
  for (let i = 0; i < cloths; i += 1) t.noren((i - 1) * ((w - 0.36) / cloths), 2.27, 0.17, (w - 0.36) / cloths - 0.1, 0.52, o.noren, 4);
  for (const x of [-iw * 0.27, iw * 0.27]) { t.room.cyl(x, 1.94, -0.9, 0.17, 0.05, 0.13, 10, '#3a5a4a'); t.lampG.cyl(x, 1.89, -0.9, 0.06, 0.08, 0.07, 8, '#ffffff'); t.room.box(x, 2.24, -0.9, 0.014, 0.4, 0.014, { color: INK }); }
  t.glow(0, 2.0, -0.25, 1.15, '#ffc27a', true);
  // 椅子、碗、筷子、調味料
  const gap = Math.min(1, (iw - 0.7) / o.stools);
  for (let i = 0; i < o.stools; i += 1) {
    const x = (i - (o.stools - 1) / 2) * gap;
    t.metal.cyl(x, 0, 0.5, 0.15, 0.13, 0.03, 10, '#6a7079', 1, '#8a909a');
    t.metal.cyl(x, 0.03, 0.5, 0.032, 0.032, 0.4, 7, '#b4bac2');
    t.room.cyl(x, 0.42, 0.5, 0.17, 0.18, 0.05, 12, '#c8401e', 0.8);
    t.room.cyl(x, 0.47, 0.5, 0.18, 0.16, 0.025, 12, '#dc5230', 1, '#d84c2a');
    const v = t.world(x, 1.02, -0.02);
    if (o.big || o.name === 1 || i === 1) { t.bowl(x, 0.915, -0.03, 1.12, o.name === 0 ? '#d8923a' : o.name === 2 ? '#8a4a22' : '#e2b45a'); steam.push([v.x, v.y, v.z]); t.room.box(x + 0.2, 0.922, 0.0, 0.012, 0.012, 0.22, { color: '#e8c88a' }); t.room.box(x + 0.225, 0.922, 0.0, 0.012, 0.012, 0.22, { color: '#e8c88a' }); }
    const xm = x + gap / 2;
    if (i + 1 < o.stools) {
      t.room.box(xm, 1.21, -0.4, 0.11, 0.12, 0.11, { color: '#5a3a24' });
      for (let k = 0; k < 4; k += 1) t.room.box(xm - 0.03 + k * 0.02, 1.32, -0.4 + (k % 2) * 0.025, 0.01, 0.16, 0.01, { color: '#e8c88a' });
      t.room.cyl(xm + 0.15, 1.15, -0.4, 0.03, 0.026, 0.12, 7, '#c8321e', 1, '#f4e8d0');
      t.room.cyl(xm - 0.15, 1.15, -0.4, 0.035, 0.03, 0.09, 7, '#f0e6d0', 1, '#6a3a20');
    }
  }
  const at = (x: number, y: number, z: number, kind: Folk['kind'], away: number) => { const v = t.world(x, y, z); const f = t.world(x, y, z + away).sub(v); folk.push({ x: v.x, y: v.y, z: v.z, face: Math.atan2(f.x, f.z), kind, seed: folk.length * 1.7 + 1 }); };
  at(o.big ? 0.05 : w * 0.05, 0.4, -1.15, 'chef', 1);
  if (o.guest) at(-0.5 * gap, 0.49, 0.5, 'guest', -1);
}

// 「札幌」店在右邊的哪裡（給座位用）；吧台椅中間兩張離店中間多遠
export const SAPPORO_BAR = { s: 102.5, gap: 0.5 };
export const MISO_GAP = 0.478;
export const STOOL = { z: 0.5, y: 0.49 };
export function alley(t: City, solid: Solid, r: R): { folk: Folk[]; steam: V3[] } {
  const folk: Folk[] = [];
  const steam: V3[] = [];
  for (const o of SHOPS) {
    const q = toWorld((o.s0 + o.s1) / 2, o.side * FRONT);
    t.at(q.x, 0, q.z, -o.side * (Math.PI / 2));
    ramenShop(t, { ...o, w: o.s1 - o.s0 - 0.06, stools: 4 }, r, folk, steam);
  }
  // 盡頭的「味噌」
  const end = toWorld(LENGTH, 0);
  t.at(end.x, 0, end.z);
  ramenShop(t, { w: 4.76, name: 0, noren: 0, kind: 'bar', wood: '#6e4a32', H: 5.4, big: true, stools: 4 }, r, folk, steam);
  // 吧台兩邊和旁邊店的牆接起來
  for (const s of [-1, 1]) { t.wood.box(s * (FRONT + 0.1), 2, 0.95, 0.24, 4, 2.2, { color: '#5a3e2a', ao: 0.6 }); t.snow.cap(s * (FRONT + 0.1), 4, 0.95, 0.4, 2.3, 0.3); }
  for (const [x, y, k] of [[-1.98, 4.05, 1.75], [1.98, 4.05, 1.75]] as const) {
    t.wood.box(x, y + 0.06, 0.4, 0.09, 0.09, 0.9, { color: INK });
    t.red(x, y, 0.62, k, 0);
  }
  t.glow(0, 3.1, 1.2, 0.9, '#ffa25a', true);

  // 兩邊的牆：海報、菜單、小燈
  for (const s of [-1, 1]) {
    t.push(s * (FRONT - 0.03), 0, 1.0, -s * (Math.PI / 2));
    for (let i = 0; i < 5; i += 1) t.strip((i * 3 + (s > 0 ? 1 : 4)) % 8, -0.72 + i * 0.34, 1.42 + (i % 2) * 0.1, 0.02, 0.72);
    t.wood.box(0, 2.0, 0.02, 2, 0.06, 0.05, { color: INK });
    t.wood.box(0, 0.5, 0.02, 2.1, 0.9, 0.05, { color: '#4a3020', ao: 0.6 });
    t.pop();
  }
  // 巷口左邊第一間的側牆：大招牌、海報、一排燈籠
  {
    const q = toWorld(84, -FRONT);
    t.at(q.x - 1.36, 0, q.z + 0.06, 0);
    t.neonH(7, 0, 2.95, 0.12, 2.3, 0);
    for (let i = 0; i < 6; i += 1) t.strip(i, -0.92 + i * 0.37, 1.5 + (i % 2) * 0.08, 0.03, 0.86);
    for (const x of [-1.05, -0.35, 0.35, 1.05]) t.red(x, 2.44, 0.3, 0.8, 0);
    t.wood.box(0, 2.46, 0.2, 2.6, 0.06, 0.06, { color: INK });
    t.glow(0, 1.9, 0.9, 1, '#ff9a4c', true);
    t.spot(0, 0.9, 1.8, '#ff9440');
    t.snow.lump(-0.6, -0.04, 0.35, 0.6, 0.34, 0.35);
    t.snow.lump(0.5, -0.04, 0.3, 0.4, 0.2, 0.3);
  }

  // 牌樓：紅底金字，一排燈籠
  const g = toWorld(ALLEY_FROM - 0.4, 0);
  t.at(g.x, 0, g.z, 0.02);
  for (const s of [-1, 1]) {
    t.wood.box(s * 2.62, 2.3, 0, 0.26, 4.7, 0.26, { color: '#3a2018', ao: 0.6 });
    t.stone.box(s * 2.62, 0.2, 0, 0.5, 0.5, 0.5, { color: '#8d8a88', ao: 0.7 });
    t.snow.cap(s * 2.62, 0.44, 0.2, 0.55, 0.3, 0.14);
    const v = t.world(s * 2.62, 0, 0);
    solid.push({ x: v.x, z: v.z, r: 0.36 });
    t.neonV(3, s * 3.0, 3.6, -0.15, 2.6, 0);
  }
  t.wood.box(0, 3.3, 0, 5.7, 0.2, 0.3, { color: '#3a2018', along: true });
  t.wood.box(0, 4.62, 0, 5.9, 0.2, 0.4, { color: '#3a2018', along: true });
  t.neonH(3, 0, 3.96, 0.16, 4.9, 0, 1.18);
  t.push(0, 0, 0, Math.PI);
  t.neonH(3, 0, 3.96, 0.16, 4.9, 0, 1.18);
  t.pop();
  t.tiles(-3.1, 3.1, [4.72, 0.62], [5.1, 0], '#5a5f6a', { ribs: false, wood: '#3a2018' });
  t.push(0, 0, 0, Math.PI);
  t.tiles(-3.1, 3.1, [4.72, 0.62], [5.1, 0], '#5a5f6a', { ribs: false, wood: '#3a2018' });
  t.pop();
  t.snow.sheet([-3.12, 4.76, 0.64], [6.24, 0, 0], [0, 0.36, -0.68], 0.3, { cell: 0.4 });
  t.snow.sheet([-3.12, 5.12, 0.02], [6.24, 0, 0], [0, -0.36, -0.68], 0.3, { cell: 0.4 });
  for (let i = 0; i < 6; i += 1) t.red(-2 + i * 0.8, 3.2, 0.08, 0.95, i % 2 ? 1 : 2);
  t.icicles(-3, 3, 4.68, 0.62, r, 0.22);
  t.glow(0, 3, 0.9, 1.4, '#ff8a48', true);
  t.spot(0, 0.6, 3, '#ff6a34');

  // 店和店之間掛幾串小燈泡，不要整條天空都是燈籠
  for (let s = 86.4; s < LENGTH - 3; s += 4.3) {
    const [a, b] = [toWorld(s, -FRONT), toWorld(s + 1.2, FRONT)];
    t.at(0, 0, 0);
    let last: V3 | null = null;
    for (let i = 0; i <= 14; i += 1) {
      const u = i / 14;
      const p: V3 = [a.x + (b.x - a.x) * u, 3.62 - Math.sin(u * Math.PI) * 0.34, a.z + (b.z - a.z) * u];
      if (last) strut(t.metal, last, p, 0.014, INK);
      if (i && i < 14) t.lampG.box(p[0], p[1] - 0.06, p[2], 0.065, 0.085, 0.065, { color: '#ffd9a0' });
      last = p;
    }
  }
  // 牆腳留著的雪
  for (let s = ALLEY_FROM + 1.5; s < LENGTH - 2.4; s += 1.1 + r()) for (const side of [-1, 1]) if (r() < 0.55) {
    const q = toWorld(s, side * (1.52 + r() * 0.12));
    const bar = SHOPS.find((o) => o.side === side && s > o.s0 && s < o.s1)?.kind === 'bar';
    if (bar) continue;
    t.at(q.x, -0.03, q.z);
    t.snow.lump(0, 0, 0, 0.16 + r() * 0.12, 0.08 + r() * 0.12, 0.3 + r() * 0.4, 9, 0.3);
  }
  return { folk, steam };
}

// ── 貓 ──
type Coat = readonly [string, string, string];
const inside = (p: V3, c: V3, s: V3) => ((p[0] - c[0]) / s[0]) ** 2 + ((p[1] - c[1]) / s[1]) ** 2 + ((p[2] - c[2]) / s[2]) ** 2 < 1;
export function catSitting(g: Geo, [base, patch, belly]: Coat): void {
  const size = 0.022;
  g.voxels([13, 23, 19], size, [-6.5 * size, 0, -0.23], (x, y, z) => {
    const p: V3 = [x, y, z];
    const ax = Math.abs(x);
    if (ax > 0.02 && ax < 0.055 && Math.abs(y - 0.345) < 0.015 && z > 0.11) return '#2b2a22';
    if (ax < 0.013 && Math.abs(y - 0.318) < 0.012 && z > 0.12) return '#e89a94';
    if (inside(p, [0, 0.34, 0.06], [0.095, 0.08, 0.085])) return y > 0.36 && x > 0 ? patch : y < 0.32 ? belly : base;
    if (y > 0.39 && y < 0.46 && Math.abs(ax - 0.06) < 0.034 * (1 - (y - 0.39) / 0.08) + 0.006 && Math.abs(z - 0.05) < 0.026) return x > 0 ? patch : base;
    if (inside(p, [0, 0.17, 0.02], [0.085, 0.16, 0.095])) return z > 0.07 ? belly : base;
    if (inside(p, [0, 0.1, -0.07], [0.11, 0.115, 0.125])) return x > 0.02 ? patch : base;
    if (y < 0.2 && Math.hypot(ax - 0.045, z - 0.09) < 0.028) return belly;
    return null;
  });
}
// 走路的貓：身體和頭（腳、尾巴另外動）
export function catWalking(g: Geo, [base, patch, belly]: Coat): void {
  const size = 0.022;
  g.voxels([11, 19, 27], size, [-5.5 * size, 0.1, -0.27], (x, y, z) => {
    const p: V3 = [x, y, z];
    const ax = Math.abs(x);
    if (ax > 0.018 && ax < 0.05 && Math.abs(y - 0.335) < 0.013 && z > 0.29) return '#2b2a22';
    if (inside(p, [0, 0.33, 0.24], [0.088, 0.078, 0.082])) return y > 0.35 && x > 0 ? patch : y < 0.305 ? belly : base;
    if (y > 0.38 && y < 0.45 && Math.abs(ax - 0.055) < 0.032 * (1 - (y - 0.38) / 0.08) + 0.005 && Math.abs(z - 0.23) < 0.024) return x > 0 ? patch : base;
    if (inside(p, [0, 0.225, 0], [0.08, 0.082, 0.235])) return y < 0.17 ? belly : Math.sin(z * 34) > 0.45 ? patch : base;
    return null;
  });
}
export function catTail(g: Geo, base: string, tip: string): void {
  for (let i = 0; i < 8; i += 1) g.box(Math.sin(i * 0.32) * 0.05, 0.03 + i * 0.012 + (i > 4 ? (i - 4) * 0.02 : 0), -0.02 - i * 0.034, 0.042, 0.042, 0.042, { color: i > 5 ? tip : base });
}
