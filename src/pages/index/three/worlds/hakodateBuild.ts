// 函館自己的東西：和洋折衷的老房子、東正教會、舊公會堂、金森紅磚倉庫、摩周丸、市電、烏賊船、路燈、行道樹、港灣的燈海。
// 店名和字都跟 2D 地圖一樣（hakodateArt.ts）。
import {
  AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh, ShaderMaterial, Vector3, type Material, type Texture,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Lamp, type Plants } from '../build';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { LANE, QUAY, ROAD, SEA_Y, SUMMIT, TOP, WALL, hillAt, landAt, mountainAt } from './hakodatePath';

type V3 = [number, number, number];
type UV = [number, number][];
type C = CanvasRenderingContext2D;
const SERIF = '"Noto Serif TC", "Songti TC", "Hiragino Mincho ProN", serif';
const SANS = '"Noto Sans TC", "PingFang TC", "Hiragino Sans", sans-serif';

const WHITE = '#f6f4ee';
const DARK = '#2b2d33';
const COPPER = '#5fae90';
const COPPER_DARK = '#3f8068';
const YELLOW = '#ecc64e';
const HALL_BLUE = '#8ea6c2';

// ── 貼圖 ──
// 坡道的石板：一排一排、錯開的長方形花崗岩
export const settsTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#8d887e', 0, 0, 96, 96);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) {
    const x0 = x * 24 + (y % 2 ? 12 : 0) + 1;
    const tone = pick(['#bdb8ae', '#aca79d', '#c9c4ba', '#a29d93', '#b6b1a6', '#c2bcb0'], r());
    for (const dx of [0, 96]) {
      px(c, tone, x0 + dx, y * 12 + 1, 22, 10);
      px(c, 'rgba(255,255,255,0.22)', x0 + dx, y * 12 + 1, 22, 1);
      px(c, 'rgba(40,36,30,0.16)', x0 + dx, y * 12 + 10, 22, 1);
    }
  }
  for (let i = 0; i < 420; i += 1) px(c, pick(['rgba(255,255,255,0.18)', 'rgba(50,46,40,0.14)', 'rgba(90,84,74,0.2)'], r()), Math.floor(r() * 96), Math.floor(r() * 96), 1 + Math.floor(r() * 2), 1);
}, 1859));
// 人行道的紅磚
export const paverTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#8d4836', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) px(c, pick(['#bb6a52', '#b05e48', '#c67a60', '#a85641', '#b96650'], r()), x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 14, 6);
  for (let i = 0; i < 210; i += 1) px(c, pick(['rgba(255,235,220,0.2)', 'rgba(60,24,14,0.18)'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 27));
// 廣場、岸邊的大石板
export const slabTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a89e8c', 0, 0, 64, 64);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) {
    px(c, pick(['#d9d0bf', '#d0c6b3', '#e0d8c9', '#c9bfac', '#d6ccba'], r()), x * 16, y * 16, 15, 15);
    px(c, 'rgba(255,255,255,0.25)', x * 16, y * 16, 15, 1);
  }
  for (let i = 0; i < 220; i += 1) px(c, pick(['rgba(255,255,255,0.2)', 'rgba(80,70,54,0.14)'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 33));
export const asphaltTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#5a5d66', 0, 0, 64, 64);
  for (let i = 0; i < 900; i += 1) px(c, pick(['#52555e', '#646770', '#4c4f57', '#6c6f78'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
}, 41));
// 雨淋板：一條一條橫的木板（接近白色，顏色用頂點色乘）
export const sidingTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f4f2ee', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    px(c, '#ffffff', 0, y, 64, 2);
    px(c, '#c4c1ba', 0, y + 7, 64, 1);
    px(c, '#e2dfd8', 0, y + 6, 64, 1);
    px(c, '#d6d3cb', Math.floor(r() * 64), y, 1, 7);
  }
  for (let i = 0; i < 90; i += 1) px(c, pick(['#e8e5de', '#ffffff'], r()), Math.floor(r() * 60), Math.floor(r() * 64), 3 + Math.floor(r() * 5), 1);
}, 5));
// 屋頂：金屬瓦，直的立縫和橫的搭接
export const metalRoofTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#dcdfe4', 0, 0, 64, 64);
  for (let i = 0; i < 260; i += 1) px(c, pick(['#cfd3d9', '#e8eaee', '#c6cad1'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 4), 1);
  for (let x = 0; x < 64; x += 16) { px(c, '#a4a9b2', x, 0, 1, 64); px(c, '#f6f7f9', x + 1, 0, 1, 64); }
  for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) px(c, '#b0b5bd', x, y + ((x / 16) % 2 ? 8 : 0), 16, 1);
}, 91));
export const redBrickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#8f6a58', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) px(c, pick(['#b4553a', '#a8472f', '#c0634a', '#9a3f2a', '#b85a40', '#8a3826'], r()), x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 15, 7);
  for (let i = 0; i < 120; i += 1) px(c, pick(['rgba(255,220,190,0.2)', 'rgba(40,12,6,0.2)'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 1909));
export const lawnTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#7da35a', 0, 0, 128, 128);
  for (let i = 0; i < 2400; i += 1) px(c, pick(['#6f964f', '#8bb066', '#668b48', '#96ba6e', '#7a9e56'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 1 + Math.floor(r() * 2));
  for (let i = 0; i < 40; i += 1) px(c, pick(['#f2f0e0', '#e8d46a', '#c8a8dc'], r()), Math.floor(r() * 128), Math.floor(r() * 128));
}, 63));
// 山上的樹林：一團一團的樹冠
export const canopyTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#4c7a48', 0, 0, 128, 128);
  for (let i = 0; i < 620; i += 1) {
    const x = Math.floor(r() * 128);
    const y = Math.floor(r() * 128);
    const [a, b, d] = pick([['#5f9152', '#76a860', '#3f6a40'], ['#548550', '#6a9c5a', '#38603c'], ['#4a7848', '#5e9054', '#335838'], ['#6d9c56', '#88b468', '#48724a']] as const, r());
    for (const [ox, oy] of [[0, 0], [-128, 0], [0, -128], [-128, -128]] as const) {
      px(c, d, x + ox, y + oy + 2, 7, 4);
      px(c, a, x + ox, y + oy, 6, 4);
      px(c, b, x + ox + 1, y + oy, 3, 2);
    }
  }
}, 334));
// 對岸的樓房：整面都是小窗；晚上那張只剩亮著的窗
export const cityTexture = (night: boolean): Texture => tile(paint(64, 64, (c, r) => {
  px(c, night ? '#000000' : '#ffffff', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) {
    const k = r();
    if (night) { if (k < 0.52) px(c, pick(['#ffd27a', '#ffe6ae', '#ffbe62', '#dcebff'], r()), x * 8 + 2, y * 8 + 2, 4, 4); } else px(c, pick(['#8fa4b6', '#a3b5c4', '#7e94a8'], k), x * 8 + 2, y * 8 + 2, 4, 4);
  }
}, 12));

// 窗戶：八格一排。0 上下推的窗、1 有窗簾、2 暗著的、3 格子門窗（和式）、4 店面的玻璃門、5 拱窗、6 倉庫的店裡、7 電車和船的窗
const CELLS = 8;
export const windowTexture = (night: boolean): Texture => cutout(paint(32 * CELLS, 48, (c, r) => {
  for (let k = 0; k < CELLS; k += 1) {
    const x = k * 32;
    const lit = night && k !== 2;
    const [a, b, d] = lit ? (k === 3 ? ['#ffdf9e', '#ffefc4', '#f2b866'] : k === 6 ? ['#ffc873', '#ffe2a4', '#e09a48'] : ['#ffd58a', '#ffeab8', '#eeb064']) : night ? ['#28324e', '#344060', '#1f2840'] : ['#5b7d9a', '#8fb4cc', '#46637e'];
    px(c, a, x, 0, 32, 48);
    if (!lit) { // 天空的倒影
      px(c, d, x, 28, 32, 20);
      px(c, b, x, 0, 32, 12);
      for (let i = 0; i < 9; i += 1) px(c, b, x + 6 + i, 34 - i * 2, 7, 2);
    } else {
      px(c, b, x + 6, 4, 20, 14);
      px(c, d, x, 36, 32, 12);
      for (let i = 0; i < 14; i += 1) px(c, d, x + Math.floor(r() * 30), 20 + Math.floor(r() * 26), 2, 2);
    }
    if (k === 0 || k === 1 || k === 2) {
      if (k === 1) for (const e of [0, 22]) { px(c, night ? '#e89c54' : '#e6e2d6', x + e, 0, 10, 48); px(c, night ? '#cf8240' : '#cfcabb', x + e + 3, 0, 1, 48); px(c, night ? '#cf8240' : '#cfcabb', x + e + 7, 0, 1, 48); }
      if (k === 0) { px(c, night ? '#6a9a4a' : '#5f8f4c', x + 10, 36, 12, 6); px(c, night ? '#b05c30' : '#b8683c', x + 12, 41, 8, 5); }
      px(c, '#f6f4ee', x + 15, 0, 2, 48);
      px(c, '#f6f4ee', x, 22, 32, 3);
      px(c, 'rgba(0,0,0,0.2)', x, 25, 32, 1);
    } else if (k === 3) {
      px(c, '#4a3220', x, 0, 32, 3);
      px(c, '#4a3220', x, 24, 32, 2);
      for (let i = 1; i < 32; i += 4) px(c, '#5a3e2a', x + i, 0, 2, 48);
    } else if (k === 4) {
      px(c, '#5a3e2a', x, 38, 32, 10);
      for (const e of [0, 15, 30]) px(c, '#5a3e2a', x + e, 0, 2, 48);
      px(c, '#5a3e2a', x, 0, 32, 2);
      px(c, '#6e4c34', x + 3, 40, 11, 6);
      px(c, '#6e4c34', x + 18, 40, 11, 6);
    } else if (k === 5) {
      for (const e of [10, 20]) px(c, night ? '#3a2a22' : '#2e3438', x + e, 0, 2, 48);
      for (const e of [10, 22, 34]) px(c, night ? '#3a2a22' : '#2e3438', x, e, 32, 2);
    } else if (k === 6) {
      // 店裡：層架、箱子、玻璃瓶
      if (!night) { px(c, '#4a4038', x, 0, 32, 48); px(c, '#6a5a4a', x + 4, 3, 24, 10); }
      for (const y of [16, 27, 38]) { px(c, '#7a5638', x, y + 7, 32, 2); for (let i = 0; i < 7; i += 1) px(c, pick(['#c8452e', '#e8dcc0', '#3f7a62', '#d99a3c', '#4a6a94'], r()), x + 2 + i * 4, y + Math.floor(r() * 3), 3, 6); }
      px(c, '#2a2624', x + 15, 0, 2, 48);
    } else {
      px(c, night ? '#fff2cc' : '#a8c4d6', x + 3, 5, 26, 8);
    }
    px(c, 'rgba(0,0,0,0.28)', x, 0, 32, 1);
  }
}, 1900));

// 字：一格一格排在同一張圖上
interface Label { key: string; text: string; w: number; h: number; bg: string; fg: string; line?: string; size: number; tall?: boolean; sans?: boolean }
const LABELS: Label[] = [
  { key: 'ramenbig', text: '函館 塩らーめん', w: 192, h: 32, bg: '#2a2624', fg: '#f4ecd8', line: '#c8a040', size: 21 },
  { key: 'kanemori', text: '金森倉庫', w: 128, h: 32, bg: '#1e1c1c', fg: '#f2ece0', line: '#8a7a5c', size: 23 },
  { key: 'redbrick', text: 'RED BRICK', w: 128, h: 32, bg: '#1e1c1c', fg: '#f2ece0', line: '#8a7a5c', size: 20, sans: true },
  { key: 'gable', text: 'KANEMORI', w: 128, h: 24, bg: '#8a3826', fg: '#f2ece0', size: 19, sans: true },
  { key: 'ika', text: 'いかめし', w: 128, h: 32, bg: '#b8322a', fg: '#fff6e0', size: 24 },
  { key: 'asa', text: '函館朝市', w: 160, h: 40, bg: '#1f4a86', fg: '#ffffff', line: '#ffd86a', size: 31 },
  { key: 'ship', text: '摩周丸', w: 96, h: 32, bg: '#f4f2ec', fg: '#1f2a44', size: 26 },
  { key: 'shipen', text: 'MASHU MARU', w: 160, h: 24, bg: '#f4f2ec', fg: '#1f2a44', size: 19, sans: true },
  { key: 'yunokawa', text: '湯の川', w: 64, h: 20, bg: '#1f2a44', fg: '#ffd86a', size: 15, sans: true },
  { key: 'dokku', text: '函館どつく前', w: 96, h: 20, bg: '#1f2a44', fg: '#ffd86a', size: 14, sans: true },
  { key: 'stop', text: '末広町', w: 64, h: 24, bg: '#ffffff', fg: '#1f2a44', line: '#2f8a5a', size: 16, sans: true },
  { key: 'ropeway', text: '函館山ロープウェイ', w: 224, h: 32, bg: '#c8302a', fg: '#ffffff', size: 22, sans: true },
  { key: 'menu', text: '塩 醤油 味噌', w: 64, h: 64, bg: '#23352c', fg: '#f4ecd8', line: '#8a6a4a', size: 14, tall: true },
  { key: 'slope', text: '八幡坂', w: 32, h: 96, bg: '#a8a49a', fg: '#26221f', size: 27, tall: true },
  { key: 'nramen', text: '塩ラーメン', w: 32, h: 112, bg: '#1f3e6e', fg: '#ffffff', size: 21, tall: true },
  { key: 'nika', text: 'いかめし', w: 32, h: 112, bg: '#c8302a', fg: '#fff6e0', size: 23, tall: true },
  { key: 'nkaisen', text: '活いか', w: 32, h: 112, bg: '#f4f0e4', fg: '#1f4a86', size: 25, tall: true },
  { key: 'n1', text: '塩', w: 32, h: 32, bg: '#1f3e6e', fg: '#ffffff', size: 25 },
  { key: 'n2', text: 'ら', w: 32, h: 32, bg: '#1f3e6e', fg: '#ffffff', size: 25 },
  { key: 'n3', text: '〜', w: 32, h: 32, bg: '#1f3e6e', fg: '#ffffff', size: 22 },
  { key: 'n4', text: 'めん', w: 32, h: 32, bg: '#1f3e6e', fg: '#ffffff', size: 15 },
];
const SHEET = 512;
const spots = new Map<string, { x: number; y: number; w: number; h: number }>();
{
  let x = 0;
  let y = 0;
  let row = 0;
  for (const l of LABELS) {
    if (x + l.w > SHEET) { x = 0; y += row; row = 0; }
    spots.set(l.key, { x, y, w: l.w, h: l.h });
    x += l.w;
    row = Math.max(row, l.h);
  }
}
// 人孔蓋（函館的烏賊圖案）畫在最下面
const HOLE = { x: 0, y: SHEET - 64, w: 64, h: 64 };
export const signTexture = (): Texture => cutout(paint(SHEET, SHEET, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const l of LABELS) {
    const q = spots.get(l.key)!;
    px(c, l.line ?? l.bg, q.x, q.y, q.w, q.h);
    if (l.line) px(c, l.bg, q.x + 2, q.y + 2, q.w - 4, q.h - 4);
    c.fillStyle = l.fg;
    c.font = `900 ${l.size}px ${l.sans ? SANS : SERIF}`;
    if (l.key === 'menu') l.text.split(' ').forEach((t, i) => c.fillText(t, q.x + q.w / 2, q.y + 14 + i * 18, q.w - 8));
    else if (l.tall) [...l.text].forEach((ch, i) => c.fillText(ch, q.x + q.w / 2, q.y + ((i + 0.5) * q.h) / l.text.length + 1));
    else c.fillText(l.text, q.x + q.w / 2, q.y + q.h / 2 + 1, q.w - 6);
  }
  squidCover(c, HOLE.x, HOLE.y);
}, 1));
function squidCover(c: C, x: number, y: number): void {
  for (let j = 0; j < 64; j += 1) for (let i = 0; i < 64; i += 1) {
    const d = Math.hypot(i - 31.5, j - 31.5);
    if (d < 31) px(c, d > 28 ? '#4c4e54' : (i + j) % 8 < 2 ? '#5e6167' : '#6c7076', x + i, y + j);
  }
  const squid = (cx: number, cy: number) => {
    for (let k = 0; k < 7; k += 1) px(c, '#aeb0ac', x + cx - k, y + cy + k, 2 * k + 1, 1);
    px(c, '#aeb0ac', x + cx - 4, y + cy + 7, 9, 13);
    for (let k = 0; k < 5; k += 1) px(c, '#aeb0ac', x + cx - 5 + k * 2 + (k > 2 ? 1 : 0), y + cy + 20, 1, 8 + (k % 2) * 3);
    px(c, '#2a2c30', x + cx - 3, y + cy + 16, 2, 2);
    px(c, '#2a2c30', x + cx + 2, y + cy + 16, 2, 2);
  };
  squid(31, 14);
  squid(17, 22);
  squid(46, 22);
}
export const labelUv = (key: string): UV => {
  const q = spots.get(key) ?? HOLE;
  const [u0, u1, v0, v1] = [q.x / SHEET, (q.x + q.w) / SHEET, 1 - (q.y + q.h) / SHEET, 1 - q.y / SHEET];
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
};

// ── 一起移動的一組網格 ──
export class Parts {
  siding = new Geo(0.5);
  wood = new Geo(1.2);
  stone = new Geo(0.5);
  roof = new Geo(0.45);
  brick = new Geo(1);
  plain = new Geo();
  glass = new Geo();
  sign = new Geo();
  lamp = new Geo();
  private all = [this.siding, this.wood, this.stone, this.roof, this.brick, this.plain, this.glass, this.sign, this.lamp];
  m = new Matrix4();
  at(x: number, y: number, z: number, ry = 0): this {
    this.m.makeRotationY(ry).setPosition(x, y, z);
    return this.sync();
  }
  private sync(): this {
    for (const g of this.all) g.m.copy(this.m);
    return this;
  }
  // 在現在的座標裡再搬一次，畫完搬回來
  in(x: number, y: number, z: number, ry: number, draw: () => void): void {
    const old = this.m.clone();
    this.m.multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
    this.sync();
    draw();
    this.m.copy(old);
    this.sync();
  }
  world(x: number, y: number, z: number): Vector3 {
    return new Vector3(x, y, z).applyMatrix4(this.m);
  }
  light(lampsAt: Lamp[], x: number, y: number, z: number, r: number): void {
    const v = this.world(x, y, z);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r });
  }
  win(x: number, y: number, z: number, w: number, h: number, cell: number): void {
    const [u0, u1] = [cell / CELLS, (cell + 1) / CELLS];
    this.glass.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], ['#ffffff'], [1]);
  }
  // 有框、窗台、上面小小飛簷的洋窗
  sash(x: number, y: number, w: number, h: number, cell: number, trim: string, z = 0): void {
    this.win(x, y, z + 0.03, w, h, cell);
    for (const s of [-1, 1]) this.plain.box(x + s * (w / 2 + 0.05), y, z + 0.04, 0.11, h + 0.1, 0.1, { color: trim });
    this.plain.box(x, y + h / 2 + 0.09, z + 0.06, w + 0.34, 0.15, 0.16, { color: trim });
    this.plain.box(x, y + h / 2 + 0.2, z + 0.09, w + 0.46, 0.07, 0.24, { color: trim });
    this.plain.box(x, y - h / 2 - 0.07, z + 0.08, w + 0.36, 0.11, 0.22, { color: trim, ao: 0.8 });
  }
  label(key: string, x: number, y: number, z: number, w: number): void {
    const q = spots.get(key)!;
    const h = (w * q.h) / q.w;
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], labelUv(key), ['#ffffff'], [1]);
  }
  // 拱形的一片（下面方、上面半圓）
  arch(g: Geo, x: number, y0: number, z: number, w: number, h: number, color: string, cell = -1): void {
    const r = w / 2;
    const top = y0 + h - r;
    const uv = (px0: number, py: number): [number, number] => (cell < 0 ? [px0 * 0.5, py * 0.5] : [(cell + 0.02 + ((px0 - x + r) / w) * 0.96) / CELLS, (py - y0) / h]);
    const quad = (p: [V3, V3, V3, V3]) => g.quad(p, p.map((q) => uv(q[0], q[1])), [color], [1]);
    quad([[x - r, y0, z], [x + r, y0, z], [x + r, top, z], [x - r, top, z]]);
    for (let i = 0; i < 8; i += 1) {
      const p = (k: number): V3 => [x + Math.cos((k / 8) * Math.PI) * r, top + Math.sin((k / 8) * Math.PI) * r, z];
      quad([[x, top, z], p(i), p(i + 1), p(i + 1)]);
    }
  }
  // 四面斜的屋頂；底是 x ±w/2、z 0～-d（over 是屋簷伸出去多少）
  hip(w: number, d: number, y: number, rise: number, over: number, tone: string, trim = WHITE): void {
    const [x1, z0, z1] = [w / 2 + over, over, -d - over];
    const flat = Math.max(0, (w - d) / 2);
    const deep = Math.max(0, (d - w) / 2);
    const [ra, rb]: [V3, V3] = [[-flat, y + rise, -d / 2 + deep], [flat, y + rise, -d / 2 - deep]];
    const face = (p: [V3, V3, V3, V3]) => {
      const u = new Vector3(...p[1]).sub(new Vector3(...p[0])).normalize();
      const uv = p.map((q): [number, number] => { const v = new Vector3(...q).sub(new Vector3(...p[0])); const a = v.dot(u); return [a * 0.45, Math.sqrt(Math.max(0, v.lengthSq() - a * a)) * 0.45]; });
      this.roof.quad(p, uv, [tone], [0.92, 0.92, 1.05, 1.05]);
    };
    if (deep > 0) {
      face([[-x1, y, z0], [x1, y, z0], ra, ra]);
      face([[x1, y, z1], [-x1, y, z1], rb, rb]);
      face([[x1, y, z0], [x1, y, z1], rb, ra]);
      face([[-x1, y, z1], [-x1, y, z0], ra, rb]);
    } else {
      face([[-x1, y, z0], [x1, y, z0], rb, ra]);
      face([[x1, y, z1], [-x1, y, z1], ra, rb]);
      face([[x1, y, z0], [x1, y, z1], rb, rb]);
      face([[-x1, y, z1], [-x1, y, z0], ra, ra]);
    }
    this.plain.box(0, y - 0.09, -d / 2, w + over * 2, 0.18, d + over * 2, { color: trim, ao: 0.8 });
  }
  // 山牆朝前的屋頂（屋脊跟 z 平行）＋前後兩片三角牆
  gable(w: number, d: number, y: number, rise: number, over: number, tone: string, wall: Geo, wallColor: string, k = 1): void {
    const L = Math.hypot(w / 2 + over, rise);
    const drop0 = (rise * over) / (w / 2);
    const [z0, z1] = [over, -d - over];
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + over);
      const [a, b, c, e]: [V3, V3, V3, V3] = [[x, y - drop0, z0], [x, y - drop0, z1], [0, y + rise, z1], [0, y + rise, z0]];
      const uv: UV = [[0, 0], [(z0 - z1) * 0.45, 0], [(z0 - z1) * 0.45, L * 0.45], [0, L * 0.45]];
      if (s > 0) this.roof.quad([a, b, c, e], uv, [tone], [0.92, 0.92, 1.05, 1.05]);
      else this.roof.quad([b, a, e, c], [uv[1]!, uv[0]!, uv[3]!, uv[2]!], [tone], [0.92, 0.92, 1.05, 1.05]);
      // 屋簷的厚度
      for (const z of [z0, z1]) {
        const lo = (p: V3): V3 => [p[0], p[1] - 0.2, z];
        const [p, q]: [V3, V3] = [[x, y - drop0, z], [0, y + rise, z]];
        const f: [V3, V3, V3, V3] = s * (z === z0 ? 1 : -1) > 0 ? [lo(q), lo(p), p, q] : [lo(p), lo(q), q, p];
        this.plain.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], [WHITE], [0.95]);
      }
      const [i, j]: [V3, V3] = [[x, y - drop0 - 0.2, z0], [x, y - drop0 - 0.2, z1]];
      this.plain.quad(s > 0 ? [i, j, b, a] : [j, i, a, b], [[0, 0], [1, 0], [1, 1], [0, 1]], [WHITE], [0.9]);
      this.plain.quad(s > 0 ? [[0, y + rise - 0.2, z0], [0, y + rise - 0.2, z1], j, i] : [i, j, [0, y + rise - 0.2, z1], [0, y + rise - 0.2, z0]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#b8b2a6'], [0.6]);
    }
    const hw = w / 2;
    wall.quad([[-hw, y, 0], [hw, y, 0], [0, y + rise, 0], [0, y + rise, 0]], [[0, 0], [w * k, 0], [hw * k, rise * k], [hw * k, rise * k]], [wallColor], [1]);
    wall.quad([[hw, y, -d], [-hw, y, -d], [0, y + rise, -d], [0, y + rise, -d]], [[0, 0], [w * k, 0], [hw * k, rise * k], [hw * k, rise * k]], [wallColor], [1]);
  }
}

// 順著坡鋪的一片：x0～x1、s0～s1
export function strip(g: Geo, x0: number, x1: number, s0: number, s1: number, lift: number, color: string, k: number, step = 1): void {
  for (let s = s0; s < s1 - 1e-3; s += step) {
    const e = Math.min(s1, s + step);
    const [a, b] = [hillAt(s) + lift, hillAt(e) + lift];
    g.quad([[x0, a, -s], [x1, a, -s], [x1, b, -e], [x0, b, -e]], [[x0 * k, s * k], [x1 * k, s * k], [x1 * k, e * k], [x0 * k, e * k]], [color], [1], undefined, true);
  }
}
const flat = (g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, color: string, k: number) =>
  g.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0 * k, -z0 * k], [x1 * k, -z0 * k], [x1 * k, -z1 * k], [x0 * k, -z1 * k]], [color], [1], [0, 1, 0], true);

// ── 路面：坡道的石板、兩旁的紅磚人行道、路緣石；廣場、市電的馬路、岸邊 ──
export function paving(o: { setts: Geo; paver: Geo; slab: Geo; asphalt: Geo; flat: Parts }): void {
  const { setts, paver, slab, asphalt } = o;
  const P = o.flat.plain;
  o.flat.at(0, 0, 0);
  // 兩邊多鋪一點，路緣石和廣場的縫裡才不會露出草地
  strip(setts, -LANE - 0.3, LANE + 0.3, -26, ROAD.from - 1.4, 0, '#ffffff', 0.4);
  // 坡頂的廣場
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-34, -LANE] : [LANE, 34];
    strip(slab, a, b, -26, 3, 0.02, '#ffffff', 0.32);
    const [c, d] = s < 0 ? [-WALL + 0.1, -LANE - 0.22] : [LANE + 0.22, WALL - 0.1];
    strip(paver, c, d, 3, ROAD.from - 1.4, 0.1, '#ffffff', 0.62);
    P.box((c + d) / 2, TOP - 0.02, -2.96, d - c, 0.24, 0.16, { color: '#d8d2c6' });
    // 路緣石（一塊一塊）
    const r = seeded(40 + s);
    for (let q = 3; q < ROAD.from - 1.6; q += 1) {
      const [h0, h1] = [hillAt(q), hillAt(q + 0.97)];
      const x0 = s < 0 ? -LANE - 0.24 : LANE;
      const x1 = x0 + 0.24;
      const tone = pick(['#d8d2c6', '#cbc5b9', '#e0dace'], r());
      P.quad([[x0, h0 + 0.12, -q], [x1, h0 + 0.12, -q], [x1, h1 + 0.12, -q - 0.97], [x0, h1 + 0.12, -q - 0.97]], [[0, 0], [1, 0], [1, 1], [0, 1]], [tone], [1], undefined, true);
      const x = s < 0 ? x1 : x0;
      const f: [V3, V3, V3, V3] = s < 0 ? [[x, h0 - 0.05, -q], [x, h1 - 0.05, -q - 0.97], [x, h1 + 0.12, -q - 0.97], [x, h0 + 0.12, -q]] : [[x, h1 - 0.05, -q - 0.97], [x, h0 - 0.05, -q], [x, h0 + 0.12, -q], [x, h1 + 0.12, -q - 0.97]];
      P.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], [tone], [0.72], undefined, true);
    }
  }
  // 中間的人孔蓋
  for (const [x, s] of [[-1.1, 10.4], [1.3, 24], [-0.9, 41], [1.2, 57]] as const) {
    const [a, b] = [hillAt(s - 0.42) + 0.015, hillAt(s + 0.42) + 0.015];
    o.flat.sign.quad([[x - 0.42, a, -s + 0.42], [x + 0.42, a, -s + 0.42], [x + 0.42, b, -s - 0.42], [x - 0.42, b, -s - 0.42]], labelUv('?'), ['#ffffff'], [1], undefined, true);
  }
  // 馬路兩邊的人行道、馬路
  const X = 128;
  for (const [a, b] of [[ROAD.from - 1.4, ROAD.from], [ROAD.to, ROAD.to + 1.9]] as const) {
    flat(slab, -X, X, -a, -b, 0.08, '#e6e2da', 0.32);
    P.box(0, 0, -(a < ROAD.from ? ROAD.from - 0.06 : ROAD.to + 0.06), X * 2, 0.19, 0.14, { color: '#bdb7ab' });
  }
  flat(asphalt, -X, X, -ROAD.from, -ROAD.to, 0.0, '#ffffff', 0.25);
  for (const s of [ROAD.west, ROAD.east]) {
    flat(setts, -X, X, -(s - 1.15), -(s + 1.15), 0.012, '#c4c0ba', 0.55);
    for (const e of [-0.53, 0.53]) { P.box(0, 0.014, -(s + e), X * 2, 0.02, 0.09, { color: '#d4d8de' }); P.box(0, 0.012, -(s + e * 0.86), X * 2, 0.012, 0.06, { color: '#4a4844' }); }
  }
  for (let x = -X; x < X; x += 4) if (Math.abs(x + 1) > 7) for (const s of [ROAD.from + 0.55, ROAD.to - 0.55]) P.box(x + 1, 0.016, -s, 2, 0.012, 0.12, { color: '#e8e8e2' });
  // 斑馬線
  for (let x = -3.4; x <= 3.5; x += 0.98) for (const [a, b] of [[ROAD.from + 0.25, ROAD.west - 0.62], [ROAD.west - 0.44, ROAD.west + 0.44], [ROAD.west + 0.62, ROAD.east - 0.62], [ROAD.east - 0.44, ROAD.east + 0.44], [ROAD.east + 0.62, ROAD.to - 0.25]] as const) P.box(x, 0.02, -(a + b) / 2, 0.52, 0.014, b - a, { color: '#eeeee8' });
  // 港邊：中間是坡道一路延伸下來的石板，兩邊是米色的石板；岸壁
  flat(setts, -7, 9, -ROAD.to - 1.9, -QUAY + 0.6, 0.03, '#ffffff', 0.4);
  flat(slab, -X, -7, -ROAD.to - 1.9, -QUAY + 0.6, 0.03, '#f4e8d6', 0.32);
  flat(slab, 9, X, -ROAD.to - 1.9, -QUAY + 0.6, 0.03, '#eeeae2', 0.32);
  const S = o.flat.stone;
  S.m.identity();
  for (let x = -X; x < X; x += 2) {
    S.box(x + 1, -1.9, -QUAY + 0.3, 1.97, 4, 0.7, { color: x % 4 ? '#c2bcb0' : '#b4aea2', top: '#dad4c8', ao: 0.55 });
    if (x % 8 === 0) P.box(x + 1, -1.1, -QUAY - 0.12, 0.34, 1.1, 0.24, { color: DARK });
  }
  for (const e of [-1, 1]) S.box(e * X, -2.4, -(ROAD.from + QUAY) / 2, 0.8, 5, QUAY - ROAD.from + 4, { color: '#b4aea2', ao: 0.5 });
}

// ── 和洋折衷的老房子 ──
type HouseKind = 'green' | 'pink' | 'yellow' | 'blue' | 'cream' | 'ramen';
const WALLS: Record<HouseKind, string> = { green: '#a6d3b0', pink: '#f0bab0', yellow: '#f2d885', blue: '#a4c6e4', cream: '#f1e4c2', ramen: '#c6e0c0' };
interface House { s: number; w: number; side: -1 | 1; kind: HouseKind; roof: string; front?: 'gable' }
export const HOUSES: House[] = [
  { s: 17.4, w: 7.6, side: -1, kind: 'green', roof: '#5d6874' },
  { s: 25.9, w: 7.4, side: -1, kind: 'cream', roof: '#8a4a42', front: 'gable' },
  { s: 34.3, w: 7.8, side: -1, kind: 'pink', roof: '#56606c' },
  { s: 46.6, w: 7.4, side: -1, kind: 'blue', roof: '#4c5866', front: 'gable' },
  { s: 55, w: 7.8, side: -1, kind: 'yellow', roof: '#5d6874' },
  { s: 63.8, w: 8, side: -1, kind: 'green', roof: '#7a4840' },
  { s: 18.2, w: 7.6, side: 1, kind: 'yellow', roof: '#56606c', front: 'gable' },
  { s: 26.6, w: 7.6, side: 1, kind: 'blue', roof: '#5d6874' },
  { s: 35, w: 7.4, side: 1, kind: 'green', roof: '#4c5866' },
  { s: 47, w: 7.6, side: 1, kind: 'pink', roof: '#5d6874' },
  { s: 55.5, w: 7.6, side: 1, kind: 'cream', roof: '#4f6a62', front: 'gable' },
  { s: 64.4, w: 8.2, side: 1, kind: 'ramen', roof: '#56606c' },
];
const F1 = 2.9;
const F2 = 2.8;
function house(p: Parts, h: House, lampsAt: Lamp[], r: () => number): void {
  const y = hillAt(h.s) + 0.12;
  // 牆面朝著坡道；dn：下坡在自己的左邊還是右邊
  p.at(h.side * WALL, y, -h.s, -h.side * (Math.PI / 2));
  const dn = h.side < 0 ? 1 : -1;
  const [W, D] = [h.w, 8.2];
  const H = F1 + F2;
  const wall = WALLS[h.kind];
  const wood = pick(['#6a4a34', '#5e4230', '#74523a'], r());
  p.stone.box(0, -1.75, -D / 2, W + 0.16, 3.5, D + 0.16, { color: '#aaa498', ao: 0.55, noBottom: true });
  p.wood.box(0, F1 / 2, -D / 2, W, F1, D, { color: wood, ao: 0.75, noBottom: true });
  p.siding.box(0, F1 + F2 / 2, -D / 2, W, F2, D, { color: wall, noBottom: true });
  // 一樓：柱子、格子窗、拉門
  const posts = 5;
  for (let k = 0; k < posts; k += 1) p.wood.box(-W / 2 + 0.08 + (k / (posts - 1)) * (W - 0.16), F1 / 2, 0.05, 0.16, F1, 0.14, { color: '#4a3324' });
  p.wood.box(0, 2.34, 0.06, W, 0.16, 0.14, { color: '#4a3324' });
  const lattice = (x: number, w: number, y0: number, hh: number) => {
    p.win(x, y0 + hh / 2, 0.03, w, hh, 3);
    const n = Math.round(w / 0.16);
    for (let k = 0; k <= n; k += 1) p.wood.box(x - w / 2 + (k / n) * w, y0 + hh / 2, 0.09, 0.05, hh, 0.05, { color: '#5a3e2a' });
    for (const e of [0, hh]) p.wood.box(x, y0 + e, 0.09, w + 0.12, 0.09, 0.12, { color: '#4a3324' });
  };
  const door = h.kind === 'ramen' ? dn * 0.5 : dn * W * 0.14;
  const dw = h.kind === 'ramen' ? 2.5 : 1.6;
  p.win(door, 1.08, 0.035, dw, 2.16, h.kind === 'ramen' ? 4 : 3);
  if (h.kind === 'ramen') p.win(door, 1.08, 0.04, dw, 2.16, 4);
  p.stone.box(door, -0.14, 0.4, dw + 0.5, 0.2, 0.8, { color: '#bdb7ab' });
  p.stone.box(door, -0.4, 0.55, dw + 0.9, 0.4, 1.1, { color: '#aaa498' });
  if (h.kind !== 'ramen') {
    lattice(-dn * W * 0.24, W * 0.36, 1.05, 1.15);
    lattice(dn * W * 0.38, W * 0.17, 0.75, 1.4);
  } else {
    lattice(-dn * W * 0.32, W * 0.24, 1.15, 1.05);
    lattice(dn * W * 0.4, W * 0.13, 0.75, 1.4);
  }
  // 樓層中間的小瓦簷、托架
  const ey = F1 + 0.1;
  p.roof.quad([[-W / 2 - 0.12, ey - 0.36, 0.84], [W / 2 + 0.12, ey - 0.36, 0.84], [W / 2 + 0.12, ey, 0], [-W / 2 - 0.12, ey, 0]], [[0, 0], [W * 0.45, 0], [W * 0.45, 0.42], [0, 0.42]], ['#5a636e'], [1]);
  p.wood.quad([[W / 2 + 0.12, ey - 0.44, 0.84], [-W / 2 - 0.12, ey - 0.44, 0.84], [-W / 2 - 0.12, ey - 0.08, 0], [W / 2 + 0.12, ey - 0.08, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#5a3e2a'], [0.6]);
  p.wood.box(0, ey - 0.4, 0.84, W + 0.24, 0.1, 0.05, { color: '#4a3324' });
  for (let k = 0; k < posts; k += 1) p.wood.box(-W / 2 + 0.08 + (k / (posts - 1)) * (W - 0.16), ey - 0.4, 0.4, 0.08, 0.1, 0.8, { color: '#4a3324' });
  // 二樓：白色的轉角、腰帶、上下推的窗
  for (const s of [-1, 1]) { p.plain.box((s * W) / 2, F1 + F2 / 2, 0, 0.24, F2, 0.12, { color: WHITE }); p.plain.box((s * W) / 2, F1 + F2 / 2, -D, 0.24, F2, 0.12, { color: WHITE }); }
  p.plain.box(0, F1 + 0.2, 0.03, W, 0.16, 0.1, { color: WHITE });
  p.plain.box(0, H - 0.16, 0.05, W + 0.1, 0.3, 0.14, { color: WHITE });
  for (let k = 0; k < 12; k += 1) p.plain.box(-W / 2 + ((k + 0.5) / 12) * W, H - 0.28, 0.2, 0.12, 0.2, 0.26, { color: WHITE });
  const n = h.kind === 'ramen' ? 0 : h.front ? 2 : 3;
  for (let k = 0; k < n; k += 1) {
    const x = -W / 2 + ((k + 0.5) / n) * W;
    p.sash(x, F1 + 1.38, 0.98, 1.42, r() < 0.2 ? 2 : r() < 0.6 ? 1 : 0, WHITE);
    if (h.front) for (const s of [-1, 1]) p.plain.box(x + s * 0.86, F1 + 1.38, 0.05, 0.42, 1.5, 0.07, { color: pick(['#4a7a68', '#3f6a8a'], h.s % 1) });
    else if (k !== 1) for (let q = 0; q < 5; q += 1) p.plain.box(x - 0.44 + q * 0.22, F1 + 0.68, 0.24, 0.18, 0.18, 0.16, { color: pick(['#e0607a', '#f0a0b4', '#6a9a4a', '#f2c14e', '#7aa250'], r()) });
  }
  // 兩邊的牆：往下看、往回看都看得到
  for (const s of [-1, 1]) p.in((s * W) / 2, 0, -D / 2, (s * Math.PI) / 2, () => {
    for (const x of [-2.3, 0.1, 2.4]) p.sash(x, F1 + 1.38, 0.92, 1.36, r() < 0.3 ? 2 : r() < 0.6 ? 0 : 1, WHITE);
    p.plain.box(0, F1 + 0.1, 0.03, D, 0.16, 0.08, { color: WHITE });
    p.wood.box(0, 1.3, 0.03, D, 0.1, 0.06, { color: '#4a3324' });
    if (s === dn) for (const x of [-1.9, 1.6]) lattice(x, 1.3, 1.1, 1.05);
  });
  if (h.front) {
    p.gable(W, D, H, 2.1, 0.45, h.roof, p.siding, wall, 0.5);
    p.sash(0, H + 0.72, 0.62, 0.8, 0, WHITE);
  } else p.hip(W, D, H + 0.1, 1.9, 0.5, h.roof);
  // 煙囪
  p.brick.box(W * 0.24, H + 1.5, -D * 0.62, 0.62, 2, 0.62, { color: '#ffffff' });
  p.plain.box(W * 0.24, H + 2.52, -D * 0.62, 0.76, 0.12, 0.76, { color: '#cfc9bd' });
  // 門口：小燈、盆栽
  if (h.kind !== 'ramen') {
    const x = door + dn * (dw / 2 + 0.24);
    p.lamp.box(x, 1.92, 0.24, 0.17, 0.26, 0.17, { color: '#ffffff' });
    p.plain.box(x, 2.09, 0.22, 0.25, 0.06, 0.27, { color: DARK });
    p.light(lampsAt, x, 1.9, 0.5, 0.55);
    for (const [dx, tone] of [[-dn * (dw / 2 + 0.3), '#5f9a4a'], [dn * (dw / 2 + 0.75), '#6fae58']] as const) {
      const py = hillAt(h.s + dn * (door + dx)) - hillAt(h.s);
      p.plain.box(door + dx, py + 0.14, 0.42, 0.34, 0.34, 0.34, { color: '#a8603c', ao: 0.7 });
      for (let q = 0; q < 6; q += 1) p.plain.box(door + dx + (r() - 0.5) * 0.3, py + 0.42 + r() * 0.3, 0.42 + (r() - 0.5) * 0.3, 0.2, 0.2, 0.2, { color: q === 5 ? pick(['#a884d8', '#f0a0b4', '#ffffff'], r()) : tone });
    }
  } else ramenFront(p, W, door, lampsAt);
}
// 鹽味拉麵店：藍色的暖簾、紅燈籠、二樓的大招牌、菜單板
function ramenFront(p: Parts, W: number, door: number, lampsAt: Lamp[]): void {
  p.wood.box(door, 2.3, 0.24, 3, 0.05, 0.05, { color: '#4a3324' });
  (['n1', 'n2', 'n3', 'n4'] as const).forEach((k, i) => p.label(k, door - 1.05 + i * 0.7, 1.96, 0.26, 0.66));
  p.wood.box(0, F1 + 1.15, 0.14, 5.7, 1.05, 0.12, { color: '#2a2624' });
  p.label('ramenbig', 0, F1 + 1.15, 0.21, 5.5);
  for (const x of [-2.2, 0, 2.2]) { p.plain.box(x, F1 + 1.86, 0.5, 0.06, 0.06, 0.7, { color: DARK }); p.lamp.box(x, F1 + 1.8, 0.84, 0.2, 0.12, 0.16, { color: '#ffffff' }); }
  p.light(lampsAt, 0, F1 + 0.9, 1.3, 0.9);
  for (const s of [-1, 1]) {
    const x = door + s * 1.62;
    for (let i = 0; i < 5; i += 1) p.plain.cyl(x, 1.42 + i * 0.12, 0.42, [0.12, 0.2, 0.23, 0.23, 0.2][i]!, [0.2, 0.23, 0.23, 0.2, 0.12][i]!, 0.12, 10, i % 2 ? '#e2382a' : '#d02e22');
    p.plain.cyl(x, 2.02, 0.42, 0.12, 0.12, 0.05, 8, DARK);
    p.plain.cyl(x, 1.37, 0.42, 0.12, 0.12, 0.05, 8, DARK);
    p.lamp.cyl(x, 1.66, 0.42, 0.236, 0.236, 0.05, 10, '#ff9a70');
    p.light(lampsAt, x, 1.7, 0.8, 0.8);
  }
  // 抽風管（熱氣從這裡冒出來）
  p.plain.cyl(-W * 0.36, 2.2, 0.3, 0.13, 0.13, 3.8, 8, '#c4c8ce');
  p.plain.cyl(-W * 0.36, 6, 0.3, 0.22, 0.13, 0.2, 8, '#a4a8ae');
}
export const RAMEN = HOUSES[HOUSES.length - 1]!;

export function buildHouses(p: Parts, lampsAt: Lamp[]): void {
  const r = seeded(1910);
  for (const h of HOUSES) house(p, h, lampsAt, r);
}

// ── 町：坡道兩旁後面一整片簡單的房子，順著山坡往海邊下去；馬路兩邊、港邊的房子 ──
const PASTEL = ['#efe4c8', '#c2dcc6', '#eec4ba', '#b4cde4', '#f0dc9e', '#e6e2d8', '#d6cce0', '#dfe8ea', '#d9c4a8'];
const ROOFS = ['#56606c', '#4f5a68', '#8a4a42', '#5a7a72', '#6a5a52', '#46607c', '#7a4a3e'];
function plainHouse(p: Parts, x: number, y: number, z: number, ry: number, w: number, d: number, floors: number, r: () => number): void {
  p.at(x, y, z, ry);
  const h = floors * 2.7;
  const wall = pick(PASTEL, r());
  p.stone.box(0, -2, -d / 2, w + 0.1, 4.2, d + 0.1, { color: '#a8a296', ao: 0.6, noBottom: true });
  p.siding.box(0, h / 2, -d / 2, w, h, d, { color: wall, ao: 0.82, noBottom: true });
  const side = (len: number) => {
    const n = Math.max(2, Math.round(len / 2.5));
    for (let f = 0; f < floors; f += 1) for (let k = 0; k < n; k += 1) {
      const wx = -len / 2 + ((k + 0.5) / n) * len;
      const c = r();
      p.win(wx, f * 2.7 + 1.6, 0.03, 1, 1.25, c < 0.34 ? 2 : c < 0.7 ? 1 : 0);
      p.plain.box(wx, f * 2.7 + 0.92, 0.05, 1.3, 0.1, 0.14, { color: WHITE });
      p.plain.box(wx, f * 2.7 + 2.28, 0.05, 1.3, 0.1, 0.14, { color: WHITE });
    }
  };
  side(w);
  p.in(0, 0, -d, Math.PI, () => side(w));
  for (const s of [-1, 1]) p.in((s * w) / 2, 0, -d / 2, (s * Math.PI) / 2, () => side(d));
  const tone = pick(ROOFS, r());
  if (r() < 0.45) p.gable(w, d, h, 1.5 + r() * 0.8, 0.4, tone, p.siding, wall, 0.5);
  else p.hip(w, d, h + 0.08, 1.4 + r() * 0.6, 0.4, tone);
  if (r() < 0.5) p.brick.box(w * 0.2, h + 1.2, -d * 0.6, 0.55, 1.7, 0.55, { color: '#ffffff' });
}
export function buildTown(p: Parts, trees: { x: number; z: number; k: number }[]): void {
  const r = seeded(270);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i += 1) for (let j = 0; j < 6; j += 1) {
    const x = side * (20.5 + i * 10.6 + r() * 1.8);
    const s = 9 + j * 11.2 + r() * 2;
    if (Math.abs(x) > 104 || s > 66) continue;
    if (r() < 0.14) { for (let k = 0; k < 3; k += 1) trees.push({ x: x + (r() - 0.5) * 7, z: -s + (r() - 0.5) * 6, k: 0.8 + r() * 0.5 }); continue; }
    const [w, d] = [6 + r() * 2, 6.4 + r() * 1.6];
    // 門口朝著坡下或坡上
    plainHouse(p, x, landAt(x, -s) + 0.3, -s, Math.PI, w, d, r() < 0.8 ? 2 : 1, r);
    if (r() < 0.6) trees.push({ x: x + side * 5.2, z: -s + 3, k: 0.7 + r() * 0.5 });
  }
  // 馬路靠山那邊、靠海那邊
  for (const side of [-1, 1]) {
    for (let x = 19; x < 118; x += 9.4) plainHouse(p, side * x, 0.1, -(ROAD.from - 9.4), Math.PI, 7.8, 7, 2 + Math.floor(r() * 2), r);
    for (let x = side < 0 ? 52 : 64; x < 122; x += 11) plainHouse(p, side * x, 0.1, -(ROAD.to + 2.6), 0, 9, 8.6, 1 + Math.floor(r() * 3), r);
  }
}

// ── 函館東正教會：白牆、綠色銅板屋頂、鐘樓和洋蔥頂。正面是 +z（底在地上）──
function onion(p: Parts, x: number, y: number, z: number, w: number): void {
  const R = [0.36, 0.45, 0.5, 0.5, 0.46, 0.39, 0.3, 0.21, 0.135, 0.08, 0.04, 0.012];
  const h = w * 1.2;
  const n = R.length - 1;
  for (let i = 0; i < n; i += 1) p.plain.cyl(x, y + (i / n) * h, z, R[i]! * w, R[i + 1]! * w, h / n, 16, i % 2 ? '#64b496' : COPPER, 0.98);
  p.plain.cyl(x, y - 0.12, z, w * 0.4, w * 0.4, 0.14, 16, COPPER_DARK, 1, COPPER_DARK);
  // 八端十字
  const g = '#f0cc62';
  const k = Math.max(0.7, w / 3);
  p.plain.box(x, y + h + 0.62 * k, z, 0.09 * k, 1.3 * k, 0.09 * k, { color: g });
  p.plain.box(x, y + h + 1.02 * k, z, 0.42 * k, 0.08 * k, 0.08 * k, { color: g });
  p.plain.box(x, y + h + 0.78 * k, z, 0.72 * k, 0.09 * k, 0.08 * k, { color: g });
  p.plain.box(x, y + h + 0.34 * k, z, 0.4 * k, 0.08 * k, 0.08 * k, { color: g });
}
function archWin(p: Parts, x: number, y0: number, w: number, h: number, z = 0): void {
  p.arch(p.plain, x, y0 - 0.12, z + 0.03, w + 0.34, h + 0.3, '#e8e2d4');
  p.arch(p.glass, x, y0, z + 0.06, w, h, '#ffffff', 5);
}
export function church(p: Parts, x: number, y: number, z: number, ry: number): void {
  p.at(x, y, z, ry);
  const plaster = '#fbfaf5';
  p.stone.box(1.6, 0.15, -6, 17.4, 0.9, 13.4, { color: '#c4beb2' });
  // 本堂（右邊）
  p.plain.box(5, 3.1, -6, 9.4, 5.4, 9, { color: plaster, ao: 0.86 });
  p.in(5, 5.8, -1.5, 0, () => p.hip(9.4, 9, 0, 1.9, 0.45, '#6cc0a2', '#dcd8ce'));
  for (const k of [-3.3, -1.1, 1.1, 3.3]) archWin(p, 5 + k, 1.6, 0.86, 2.7, -1.5);
  for (const k of [-4.6, -2.2, 0, 2.2, 4.6]) p.plain.box(5 + k, 3.1, -1.46, 0.3, 5.4, 0.2, { color: '#ffffff' });
  p.plain.box(5, 5.3, -1.44, 9.6, 0.24, 0.26, { color: '#e8e2d4' });
  for (const s of [-1, 1]) p.in(5 + s * 4.7, 0, -6, (s * Math.PI) / 2, () => { for (const k of [-3, 0, 3]) archWin(p, k, 1.6, 0.86, 2.7); });
  for (const [dx, dz, w] of [[-2.2, -6, 1.7], [2, -6, 2.4], [0.2, -8.4, 1.5]] as const) {
    p.plain.cyl(5 + dx, 6.6, dz, w * 0.42, w * 0.42, 2 + w * 0.3, 8, plaster, 0.9);
    for (let a = 0; a < 8; a += 1) p.in(5 + dx, 0, dz, (a / 8) * Math.PI * 2, () => p.win(0, 7.7 + w * 0.2, w * 0.43, 0.2 * w, 0.44 * w, 5));
    onion(p, 5 + dx, 8.7 + w * 0.3, dz, w);
  }
  // 鐘樓（左邊）：方形的底、鐘的那層、八角鼓座、大洋蔥頂
  const T = -3.4;
  p.plain.box(T, 3.9, -3.4, 5, 7.2, 5, { color: plaster, ao: 0.86 });
  for (const s of [-1, 1]) for (const zz of [-0.88, -5.92]) p.plain.box(T + s * 2.4, 3.9, zz, 0.4, 7.2, 0.24, { color: '#ffffff' });
  p.plain.box(T, 7.55, -3.4, 5.5, 0.26, 5.5, { color: COPPER_DARK });
  p.in(T, 7.68, -0.9, 0, () => p.hip(5, 5, 0, 1.2, 0.3, '#6cc0a2', '#dcd8ce'));
  p.arch(p.plain, T, 0.55, -0.87, 2.3, 3.4, '#e8e2d4');
  p.arch(p.plain, T, 0.55, -0.83, 1.7, 3, '#3f7a62');
  p.plain.box(T, 1.9, -0.8, 0.06, 2.6, 0.04, { color: '#2f5e4a' });
  archWin(p, T, 4.6, 0.9, 1.9, -0.9);
  p.plain.box(T, 8.9, -3.4, 3.5, 2.6, 3.5, { color: plaster });
  for (let a = 0; a < 4; a += 1) p.in(T, 0, -3.4, (a * Math.PI) / 2, () => {
    for (const k of [-0.9, 0, 0.9]) { p.arch(p.plain, k, 8.3, 1.77, 0.58, 1.4, '#2a3038'); p.plain.cyl(k, 8.75, 1.78, 0.2, 0.09, 0.32, 8, '#d8ac48', 1, '#d8ac48'); }
    if (a) archWin(p, 0, 3, 0.9, 2.2, 2.5);
  });
  p.plain.box(T, 10.3, -3.4, 4, 0.22, 4, { color: COPPER_DARK });
  p.in(T, 10.4, -1.65, 0, () => p.hip(3.5, 3.5, 0, 0.9, 0.25, '#6cc0a2', '#dcd8ce'));
  p.plain.cyl(T, 10.8, -3.4, 1.05, 1.05, 1.5, 8, plaster, 0.9);
  for (let a = 0; a < 8; a += 1) p.in(T, 0, -3.4, (a / 8) * Math.PI * 2, () => p.win(0, 11.55, 1.06, 0.3, 0.8, 5));
  onion(p, T, 12.35, -3.4, 2.9);
  // 前面的白圍牆、綠色鐵門
  for (const [a, b] of [[-7, -5], [-1.8, 11]] as const) {
    p.plain.box((a + b) / 2, 0.55, 2.6, b - a, 1.1, 0.24, { color: '#f4f2ea', ao: 0.8 });
    p.plain.box((a + b) / 2, 1.14, 2.6, b - a + 0.1, 0.1, 0.36, { color: COPPER_DARK });
  }
  for (const s of [-1, 1]) { p.plain.box(T + s * 1.6, 0.95, 2.6, 0.42, 1.9, 0.42, { color: '#ffffff' }); p.plain.box(T + s * 1.6, 1.95, 2.6, 0.56, 0.12, 0.56, { color: COPPER_DARK }); }
}

// ── 舊函館區公會堂：藍灰色的牆、黃色的窗框和柱子、中間的陽台 ──
export function publicHall(p: Parts, x: number, y: number, z: number, ry: number): void {
  p.at(x, y, z, ry);
  const [W, D] = [20, 9];
  p.stone.box(0, 0.2, -D / 2, W + 0.5, 1, D + 0.5, { color: '#c4beb2' });
  p.siding.box(0, 4.3, -D / 2, W, 7.4, D, { color: HALL_BLUE, ao: 0.86, noBottom: true });
  p.hip(W, D, 8.05, 2.8, 0.6, '#6a727c', YELLOW);
  const front = (len: number, n: number, skip: (k: number) => boolean) => {
    for (let k = 0; k <= n; k += 1) p.plain.box(-len / 2 + (k / n) * len, 4.3, 0.04, 0.3, 7.4, 0.16, { color: YELLOW });
    for (const yy of [0.75, 4.35, 7.85]) p.plain.box(0, yy, 0.05, len, 0.26, 0.2, { color: YELLOW });
    for (let k = 0; k < n; k += 1) {
      if (skip(k)) continue;
      const wx = -len / 2 + ((k + 0.5) / n) * len;
      for (const yy of [2.5, 6]) {
        p.sash(wx, yy, 0.98, 1.9, (k + (yy > 4 ? 1 : 0)) % 3 ? 0 : 1, YELLOW);
        p.plain.box(wx, yy + 1.28, 0.08, 1.1, 0.18, 0.18, { color: '#fff4c0' });
      }
    }
  };
  front(W, 8, (k) => k === 3 || k === 4);
  for (const s of [-1, 1]) p.in((s * W) / 2, 0, -D / 2, (s * Math.PI) / 2, () => front(D, 4, () => false));
  // 屋頂的老虎窗
  for (const dx of [-6.6, -3.9, 3.9, 6.6]) {
    p.siding.box(dx, 9.1, -1.2, 1.2, 1.2, 2, { color: HALL_BLUE });
    p.win(dx, 9.1, -0.18, 0.66, 0.8, 0);
    p.in(dx, 9.7, -0.2, 0, () => p.gable(1.2, 2.2, 0, 0.6, 0.16, '#6a727c', p.siding, HALL_BLUE, 0.5));
  }
  // 中間凸出來的玄關：列柱、二樓陽台、三角山牆
  const E = 5;
  p.siding.box(0, 6.2, 0.7, E, 3.6, 1.4, { color: '#9ab4d0' });
  p.in(0, 8, 1.4, 0, () => p.gable(E, 2.8, 0, 1.9, 0.35, '#6a727c', p.siding, '#9ab4d0', 0.5));
  p.plain.box(0, 8, 1.44, E + 0.5, 0.26, 0.2, { color: YELLOW });
  p.in(0, 0, 1.4, 0, () => {
    p.arch(p.plain, 0, 8.45, 0.05, 0.9, 0.95, YELLOW);
    p.arch(p.glass, 0, 8.55, 0.09, 0.66, 0.72, '#ffffff', 5);
    for (const k of [-1.5, 0, 1.5]) p.sash(k, 6.2, 0.9, 2.1, 0, YELLOW);
  });
  p.win(0, 1.9, 0.05, 2.2, 2.7, 4);
  p.plain.box(0, 4.45, 1.9, E + 0.9, 0.3, 3.4, { color: YELLOW, ao: 0.7 });
  for (const s of [-1, 1]) {
    for (const k of [1, 2.5]) for (const zz of [1.7, 3.4]) {
      p.plain.cyl(s * k, 0.7, zz, 0.17, 0.14, 3.6, 10, YELLOW, 0.86);
      p.plain.box(s * k, 0.76, zz, 0.46, 0.2, 0.46, { color: '#fff8e0' });
      p.plain.box(s * k, 4.26, zz, 0.46, 0.16, 0.46, { color: '#fff8e0' });
    }
    p.plain.box(s * (E / 2 + 0.35), 5.4, 1.9, 0.09, 0.09, 3.3, { color: WHITE });
    for (let q = 0; q < 9; q += 1) p.plain.box(s * (E / 2 + 0.35), 5, 0.5 + q * 0.38, 0.06, 0.8, 0.06, { color: WHITE });
  }
  p.plain.box(0, 5.4, 3.5, E + 0.8, 0.09, 0.09, { color: WHITE });
  for (let q = 0; q <= 18; q += 1) p.plain.box(-E / 2 - 0.35 + (q / 18) * (E + 0.7), 5, 3.5, 0.06, 0.8, 0.06, { color: WHITE });
  for (let q = 0; q < 4; q += 1) p.stone.box(0, 0.56 - q * 0.19, 3.9 + q * 0.34, E + 1 + q * 0.5, 0.2, 0.5, { color: '#ddd8cc' });
}

// ── 金森紅磚倉庫：山牆朝前，拱形的大門和窗、黑色的鐵窗板 ──
export const WAREHOUSES = [{ x: -13.2, w: 11 }, { x: -24.8, w: 11.6 }, { x: -36.4, w: 11 }] as const;
export const WARE_Z = -97.2;
function wareFront(p: Parts, w: number, k: number, H: number, rise: number): void {
  p.plain.box(0, 3.95, 0.05, w, 0.22, 0.14, { color: '#e2d8c6' });
  p.stone.box(0, 0.25, 0.06, w + 0.1, 0.6, 0.2, { color: '#b5afa4' });
  for (const s of [-1, 1]) for (let q = 0; q < 12; q += 1) p.plain.box(s * (w / 2 - 0.16), 0.75 + q * 0.42, 0.04, q % 2 ? 0.3 : 0.46, 0.38, 0.12, { color: '#d8cdb8' });
  // 樓上的拱窗：鐵窗板往兩邊打開
  for (const x of [-w * 0.32, 0, w * 0.32]) {
    p.arch(p.plain, x, 4.36, 0.03, 1.28, 1.72, '#e2d8c6');
    p.arch(p.glass, x, 4.46, 0.07, 0.98, 1.5, '#ffffff', 5);
    for (const s of [-1, 1]) p.plain.box(x + s * 0.93, 5.05, 0.09, 0.5, 1.24, 0.06, { color: '#22201f' });
  }
  // 一樓的大門：裡面是店
  for (const [x, dw, dh] of [[-w * 0.3, 1.8, 2.9], [0, 2.5, 3.3], [w * 0.3, 1.8, 2.9]] as const) {
    p.arch(p.plain, x, 0.05, 0.05, dw + 0.44, dh + 0.24, '#e2d8c6');
    p.arch(p.glass, x, 0.05, 0.09, dw, dh, '#ffffff', 6);
    for (const s of [-1, 1]) {
      p.plain.box(x + s * (dw / 2 + 0.36), 1.25, 0.14, 0.62, 2.3, 0.08, { color: '#22201f' });
      for (const yy of [0.5, 1.25, 2]) p.plain.box(x + s * (dw / 2 + 0.36), yy, 0.19, 0.5, 0.05, 0.03, { color: '#56504e' });
    }
  }
  // 山牆：屋號的圓牌、招牌
  p.in(0, H + rise * 0.36, 0, 0, () => {
    for (let a = 0; a < 12; a += 1) {
      const [c0, s0, c1, s1] = [Math.cos((a / 6) * Math.PI), Math.sin((a / 6) * Math.PI), Math.cos(((a + 1) / 6) * Math.PI), Math.sin(((a + 1) / 6) * Math.PI)];
      p.plain.quad([[0, 0, 0.06], [c0 * 0.78, s0 * 0.78, 0.06], [c1 * 0.78, s1 * 0.78, 0.06], [c1 * 0.78, s1 * 0.78, 0.06]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#efe6d4'], [1]);
    }
    p.plain.box(0, -0.1, 0.09, 0.6, 0.6, 0.03, { color: '#2a2624' });
    p.plain.box(0, -0.1, 0.11, 0.36, 0.36, 0.03, { color: '#efe6d4' });
  });
  p.label(k === 1 ? 'kanemori' : k === 0 ? 'redbrick' : 'gable', 0, H + 0.3, 0.1, 3.2);
}
export function warehouses(p: Parts, lampsAt: Lamp[]): void {
  WAREHOUSES.forEach((b, k) => {
    const [D, H, rise] = [12.4, 6.3, k === 1 ? 3.6 : 3.1];
    p.at(b.x, 0.03, WARE_Z, Math.PI);
    p.brick.box(0, H / 2, -D / 2, b.w, H, D, { color: '#ffffff', ao: 0.84, noBottom: true });
    p.gable(b.w, D, H, rise, 0.35, '#6e747d', p.brick, '#ffffff');
    wareFront(p, b.w, k, H, rise);
    p.in(0, 0, -D, Math.PI, () => wareFront(p, b.w, k, H, rise));
    for (const s of [-1, 1]) {
      const x = s * b.w * 0.15;
      p.plain.box(x, 3.6, 0.3, 0.05, 0.05, 0.5, { color: DARK });
      p.lamp.box(x, 3.42, 0.5, 0.18, 0.26, 0.18, { color: '#ffffff' });
      p.plain.box(x, 3.58, 0.5, 0.28, 0.05, 0.28, { color: DARK });
    }
    p.light(lampsAt, 0, 2.9, 1.4, 1.3);
    p.light(lampsAt, 0, 2.9, -D - 1.2, 1);
    for (const s of [-1, 1]) p.in((s * b.w) / 2, 0, -D / 2, (s * Math.PI) / 2, () => {
      for (const x of [-4, 0, 4]) {
        p.arch(p.plain, x, 1.5, 0.03, 1.3, 2.1, '#e2d8c6');
        p.arch(p.glass, x, 1.62, 0.07, 1, 1.84, '#ffffff', 5);
        for (const e of [-1, 1]) p.plain.box(x + e * 0.96, 2.4, 0.09, 0.54, 1.5, 0.06, { color: '#22201f' });
      }
      p.plain.box(0, 3.95, 0.05, D, 0.22, 0.12, { color: '#e2d8c6' });
    });
    // 門口的木桶、花
    for (const x of [-b.w * 0.44, b.w * 0.44]) {
      p.wood.cyl(x, 0, 0.75, 0.34, 0.38, 0.4, 10, '#9a6a42', 0.8);
      p.wood.cyl(x, 0.4, 0.75, 0.38, 0.33, 0.34, 10, '#9a6a42');
      const r = seeded(Math.round(b.x * 10 + x));
      for (let q = 0; q < 12; q += 1) p.plain.box(x + (r() - 0.5) * 0.6, 0.84 + r() * 0.36, 0.75 + (r() - 0.5) * 0.6, 0.2, 0.2, 0.2, { color: pick(['#5f9a4a', '#7ab25a', '#9a7ad0', '#b898e4', '#f4f0ff'], r()) });
    }
  });
}

// ── 函館朝市（廣場右邊）：藍色的大招牌、條紋棚、水槽和螃蟹 ──
export function market(p: Parts, lampsAt: Lamp[]): void {
  const [W, D] = [13, 22];
  p.at(13, 0.03, -98, -Math.PI / 2);
  p.siding.box(0, 2.4, -D / 2, W, 4.8, D, { color: '#e9e4d8', ao: 0.8, noBottom: true });
  p.gable(W, D, 4.8, 1.7, 0.4, '#4c6f92', p.siding, '#e9e4d8', 0.5);
  const face = (len: number, big: boolean) => {
    p.win(0, 1.25, 0.03, len - 1.2, 2.4, 6);
    for (let k = 0; k <= 4; k += 1) p.wood.box(-len / 2 + 0.5 + (k / 4) * (len - 1), 1.4, 0.08, 0.2, 2.8, 0.2, { color: '#7a5a40' });
    const n = Math.round(len / 0.5);
    for (let k = 0; k < n; k += 1) {
      const [x0, x1] = [-len / 2 + (k / n) * len, -len / 2 + ((k + 1) / n) * len];
      const c = k % 2 ? '#f6f4ee' : '#2f6fb0';
      p.plain.quad([[x0, 2.55, 1.7], [x1, 2.55, 1.7], [x1, 3.1, 0.05], [x0, 3.1, 0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
      p.plain.quad([[x1, 2.52, 1.7], [x0, 2.52, 1.7], [x0, 3.07, 0.05], [x1, 3.07, 0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [0.62]);
      p.plain.box((x0 + x1) / 2, 2.45, 1.7, x1 - x0, 0.22, 0.03, { color: c });
    }
    if (big) { p.plain.box(0, 4.05, 0.1, 6, 1.6, 0.16, { color: DARK }); p.label('asa', 0, 4.05, 0.2, 5.8); }
    // 攤子：保麗龍箱、螃蟹、鮭魚卵、水槽
    const r = seeded(90 + Math.round(len));
    for (let k = 0; k < Math.floor(len / 1.3); k += 1) {
      const x = -len / 2 + 0.9 + k * 1.3;
      if (Math.abs(x) < 1 && !big) continue;
      p.wood.box(x, 0.34, 1.1, 1.2, 0.68, 0.9, { color: '#9a7a58', ao: 0.7 });
      p.plain.box(x, 0.76, 1.1, 1.14, 0.2, 0.86, { color: '#f4f8fa' });
      const c = pick(['#d8472c', '#ff7a3c', '#e8e0d4', '#f0a890', '#cf3a24'], r());
      for (let q = 0; q < 9; q += 1) p.plain.box(x + (r() - 0.5) * 0.9, 0.9, 1.1 + (r() - 0.5) * 0.6, 0.2 + r() * 0.12, 0.1, 0.16, { color: c });
    }
    for (let k = 0; k < Math.floor(len / 2); k += 1) { const x = -len / 2 + 1.2 + k * 2; p.lamp.cyl(x, 2.12, 1.2, 0.1, 0.15, 0.22, 8, '#ffffff'); p.plain.cyl(x, 2.34, 1.2, 0.2, 0.05, 0.1, 8, DARK); }
  };
  face(W, true);
  p.light(lampsAt, -3, 2, 1.9, 0.9);
  p.light(lampsAt, 3, 2, 1.9, 0.9);
  p.in(-W / 2, 0, -D / 2, -Math.PI / 2, () => face(D - 1, false));
  p.in(W / 2, 0, -D / 2, Math.PI / 2, () => face(D - 1, false));
}

// ── 路燈（黑色的柱子、燈籠形的燈罩）、行道樹、長椅、石碑 ──
export function streetLamp(p: Parts, lampsAt: Lamp[], r = 1.25): void {
  const g = p.plain;
  g.cyl(0, 0, 0, 0.17, 0.13, 0.42, 8, DARK, 0.8);
  g.cyl(0, 0.42, 0, 0.065, 0.05, 2.5, 8, '#30343c');
  g.cyl(0, 1.1, 0, 0.09, 0.09, 0.07, 8, DARK);
  g.box(0, 2.78, 0, 0.62, 0.045, 0.045, { color: DARK });
  g.cyl(0, 2.9, 0, 0.1, 0.17, 0.09, 6, DARK);
  p.lamp.cyl(0, 2.99, 0, 0.13, 0.19, 0.4, 6, '#ffffff');
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.175, 3.19, Math.cos(a) * 0.175, 0.03, 0.42, 0.03, { color: DARK }); }
  g.cyl(0, 3.39, 0, 0.27, 0.06, 0.2, 6, DARK);
  g.cyl(0, 3.59, 0, 0.035, 0.01, 0.14, 6, DARK);
  p.light(lampsAt, 0, 3, 0, r);
}
const TREE = [['#ecffd2', '#d2f0b4', '#ffffff'], ['#f6ffd8', '#e2f8bc', '#c6eab0'], ['#dcf4c4', '#c2e4ac', '#eeffd8']] as const;
export function roundTree(plants: Plants, x: number, y: number, z: number, k: number, r: () => number, dense = 1): void {
  limb(plants.bark, new Vector3(x, y - 0.1, z), new Vector3(x + (r() - 0.5) * 0.14, y + 2 * k, z + (r() - 0.5) * 0.14), 0.11 * k, 0.07 * k, '#a89078');
  const tones = TREE[Math.floor(r() * TREE.length)]!;
  const n = Math.round(30 * dense);
  for (const [dx, dy, dz, q] of [[0, 2.75, 0, 0.95], [0.45, 2.2, 0.3, 0.72], [-0.45, 2.25, -0.25, 0.72]] as const) blob(plants.green, { x: x + dx * k, y: y + dy * k, z: z + dz * k, rx: q * k, ry: q * k * 0.9, n: q > 0.9 ? n : Math.round(n * 0.62), size: 0.82 * k, tones }, r);
}
// 木條長椅（有靠背）：坐著朝 +z
export function bench(p: Parts): void {
  for (let k = 0; k < 4; k += 1) p.wood.box(0, 0.44, -0.2 + k * 0.145, 1.95, 0.055, 0.12, { color: '#a8784c', along: true });
  for (const y of [0.62, 0.78]) p.wood.box(0, y, -0.32 - (y - 0.6) * 0.2, 1.95, 0.12, 0.05, { color: '#a8784c', along: true });
  for (const s of [-1, 1]) {
    for (const z of [-0.26, 0.22]) p.plain.box(s * 0.82, 0.2, z, 0.06, 0.44, 0.06, { color: DARK });
    p.plain.box(s * 0.82, 0.62, -0.35, 0.05, 0.5, 0.05, { color: DARK });
    p.plain.box(s * 0.9, 0.62, -0.03, 0.05, 0.05, 0.5, { color: DARK });
    p.plain.box(s * 0.9, 0.5, 0.2, 0.05, 0.26, 0.05, { color: DARK });
  }
}
export function marker(p: Parts): void {
  p.stone.box(0, 0.14, 0, 0.86, 0.3, 0.7, { color: '#a49e92' });
  p.stone.box(0, 1.1, 0, 0.5, 1.7, 0.34, { color: '#b8b3a8', ao: 0.8 });
  p.stone.cyl(0, 1.95, 0, 0.27, 0.04, 0.12, 4, '#b8b3a8');
  p.label('slope', 0, 1.14, 0.175, 0.46);
  p.in(0, 0, 0, Math.PI, () => p.label('slope', 0, 1.14, 0.175, 0.46));
}
// 烏賊飯餐車：紅白條紋棚、鍋子、布條。前面是 +z
export function squidCart(p: Parts, lampsAt: Lamp[]): void {
  p.wood.box(0, 0.72, 0, 2.3, 0.86, 1.1, { color: '#b8402e', ao: 0.8 });
  p.plain.box(0, 1.17, 0, 2.5, 0.07, 1.3, { color: '#f0e2c4' });
  for (const s of [-1, 1]) {
    for (const z of [-0.5, 0.5]) p.wood.box(s * 1.12, 1.7, z, 0.07, 1.1, 0.07, { color: '#7a5638' });
    // 輪子：一圈木頭加輪輻
    for (let k = 0; k < 14; k += 1) {
      const a = (k / 14) * Math.PI * 2;
      p.wood.m.copy(p.m).multiply(new Matrix4().makeRotationZ(a).setPosition(s * 0.72, 0.36, 0.64));
      p.wood.box(0, 0.31, 0, 0.16, 0.08, 0.08, { color: '#4a3324' });
      if (k % 2) p.wood.box(0, 0.15, 0, 0.04, 0.28, 0.05, { color: '#7a5638' });
    }
    p.wood.m.copy(p.m);
    p.plain.box(s * 0.72, 0.36, 0.66, 0.12, 0.12, 0.1, { color: '#d8ac48' });
  }
  const n = 9;
  for (let k = 0; k < n; k += 1) {
    const [x0, x1] = [-1.4 + (k / n) * 2.8, -1.4 + ((k + 1) / n) * 2.8];
    const c = k % 2 ? '#fbf6ea' : '#d43a2c';
    for (const s of [-1, 1]) {
      const f: [V3, V3, V3, V3] = s > 0 ? [[x0, 2.2, 0.95], [x1, 2.2, 0.95], [x1, 2.62, 0], [x0, 2.62, 0]] : [[x1, 2.2, -0.95], [x0, 2.2, -0.95], [x0, 2.62, 0], [x1, 2.62, 0]];
      p.plain.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
      p.plain.quad([f[1], f[0], f[3], f[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [0.65]);
      p.plain.box((x0 + x1) / 2, 2.11, s * 0.95, x1 - x0, 0.2, 0.03, { color: c });
    }
  }
  p.label('ika', 0, 0.76, 0.565, 1.7);
  // 滷鍋、串好的烏賊飯
  p.plain.cyl(-0.65, 1.2, 0.05, 0.34, 0.36, 0.26, 12, '#4a4e56', 1, '#6a3a1c');
  for (let k = 0; k < 6; k += 1) {
    const x = 0.1 + (k % 3) * 0.34;
    const z = k < 3 ? 0.3 : -0.1;
    p.plain.box(x, 1.27, z, 0.17, 0.13, 0.3, { color: '#b86a34', top: '#cf8244' });
    p.plain.box(x, 1.25, z + 0.2, 0.1, 0.08, 0.12, { color: '#e2b48a' });
  }
  p.lamp.cyl(0.5, 1.92, 0.3, 0.1, 0.14, 0.22, 8, '#ffffff');
  p.lamp.cyl(-0.5, 1.92, 0.3, 0.1, 0.14, 0.22, 8, '#ffffff');
  p.light(lampsAt, 0, 1.9, 1, 1);
}

// ── 岸邊：鐵鍊欄杆、繫纜樁、燈、掛燈串 ──
export function quayside(p: Parts, lampsAt: Lamp[]): void {
  const z = -QUAY + 0.75;
  p.at(0, 0.03, 0);
  for (let x = -62; x <= 40; x += 2) {
    p.plain.cyl(x, 0, z, 0.08, 0.07, 0.86, 8, DARK, 0.8);
    p.plain.cyl(x, 0.86, z, 0.1, 0.03, 0.09, 8, DARK);
    for (const y of [0.42, 0.78]) for (let k = 0; k < 6; k += 1) p.plain.box(x + (k + 0.5) / 3, y - Math.sin(((k + 0.5) / 6) * Math.PI) * 0.1, z, 0.25, 0.045, 0.045, { color: '#565b66' });
  }
  for (let x = -58; x < 60; x += 9.5) {
    p.plain.cyl(x + 4.4, 0, -QUAY + 0.35, 0.24, 0.18, 0.4, 10, '#3a3d45', 0.8);
    p.plain.cyl(x + 4.4, 0.4, -QUAY + 0.35, 0.3, 0.26, 0.14, 10, '#3a3d45', 1, '#4a4e58');
  }
  for (const x of [-46, -36.5, -23.2, -9.6, 5, 14, 26]) { p.at(x, 0.03, -QUAY + 1.5); streetLamp(p, lampsAt); }
  // 倉庫和路燈中間一條一條的燈串
  const wire = (a: V3, b: V3, sag: number, n: number) => {
    p.at(0, 0, 0);
    let last: V3 = a;
    for (let k = 1; k <= n; k += 1) {
      const u = k / n;
      const q: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
      const w = 0.012;
      const f: [V3, V3, V3, V3] = [[last[0], last[1] - w, last[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [last[0], last[1] + w, last[2]]];
      for (const e of [f, [f[1], f[0], f[3], f[2]] as [V3, V3, V3, V3]]) p.plain.quad(e, [[0, 0], [1, 0], [1, 1], [0, 1]], [DARK], [1], [0, 1, 0]);
      if (k < n) { p.lamp.box(q[0], q[1] - 0.08, q[2], 0.095, 0.12, 0.095, { color: '#ffffff' }); }
      last = q;
    }
  };
  const poles: [number, number][] = [[-9.6, -8.2], [-23.2, -19], [-23.2, -30.6], [-36.5, -41.4]];
  for (const [x, wx] of poles) {
    const pz = -QUAY + 1.5;
    p.at(x, 0.03, pz);
    p.plain.cyl(0, 3.6, 0, 0.03, 0.03, 0.9, 6, DARK);
    wire([wx, 5.7, WARE_Z], [x, 4.4, pz], 0.75, 15);
  }
  for (const i of [1, 3]) wire([poles[i - 1]![0], 4.4, -QUAY + 1.5], [poles[i]![0], 4.4, -QUAY + 1.5], 0.55, 13);
}

// 廣場中間的羅盤、錨；走道盡頭的紅白燈塔
export function plazaThings(p: Parts, lampsAt: Lamp[], sparks: Spark[]): void {
  p.at(0, 0.045, -93);
  const ring = (r0: number, r1: number, color: string) => { for (let i = 0; i < 28; i += 1) { const [a, b] = [(i / 28) * Math.PI * 2, ((i + 1) / 28) * Math.PI * 2]; p.plain.quad([[Math.sin(a) * r0, 0, Math.cos(a) * r0], [Math.sin(a) * r1, 0, Math.cos(a) * r1], [Math.sin(b) * r1, 0, Math.cos(b) * r1], [Math.sin(b) * r0, 0, Math.cos(b) * r0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [i % 2 || r1 - r0 < 0.2 ? color : '#c8c0b0'], [1], [0, 1, 0]); } };
  ring(2.7, 3, '#8a4a38');
  ring(2.2, 2.3, '#5a6a7c');
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 ? 1.5 : 2.55;
    const pt = (t: number, d: number): V3 => [Math.sin(t) * d, 0.008 + (i % 2 ? 0 : 0.006), Math.cos(t) * d];
    for (const e of [-1, 1]) { const q: [V3, V3, V3, V3] = [[0, 0.014, 0], pt(a, len), pt(a + (e * Math.PI) / 8, 0.62), pt(a + (e * Math.PI) / 8, 0.62)]; p.plain.quad(e > 0 ? q : [q[0], q[2], q[1], q[1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [e > 0 ? '#3f6a94' : '#ece6d8'], [1], [0, 1, 0]); }
  }
  // 錨的紀念碑
  p.at(5.6, 0.03, -103.6, Math.PI * 0.86);
  p.stone.box(0, 0.3, 0, 2, 0.6, 1.3, { color: '#b4aea2', ao: 0.8 });
  p.plain.box(0, 1.75, 0, 0.18, 2.4, 0.18, { color: '#2f3a4a' });
  p.plain.box(0, 2.6, 0, 1.2, 0.15, 0.15, { color: '#2f3a4a' });
  for (let k = 0; k < 10; k += 1) { const a = ((k + 0.5) / 10) * Math.PI; p.in(Math.cos(a) * 0.9, 1.52 - Math.sin(a) * 0.86, 0, 0, () => p.plain.box(0, 0, 0, 0.3, 0.26, 0.2, { color: '#2f3a4a' })); }
  for (const e of [-1, 1]) p.plain.box(e * 0.92, 1.66, 0, 0.42, 0.26, 0.24, { color: '#2f3a4a' });
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; p.plain.box(Math.cos(a) * 0.17, 3.1 + Math.sin(a) * 0.17, 0, 0.12, 0.12, 0.1, { color: '#2f3a4a' }); }
  // 花箱
  const r = seeded(77);
  for (const [x, z] of [[5.4, -89], [5.4, -92.4], [5.4, -95.8], [-5.4, -88.4], [-5.4, -92]] as const) {
    p.at(x, 0.03, z);
    p.wood.box(0, 0.26, 0, 0.8, 0.52, 1.9, { color: '#9a7450', ao: 0.7 });
    for (let q = 0; q < 40; q += 1) p.plain.box((r() - 0.5) * 0.66, 0.58 + r() * 0.3, (r() - 0.5) * 1.7, 0.13, 0.2, 0.13, { color: pick(['#8a6cc8', '#a486dc', '#6fa05a', '#f4f0ff', '#7fb466'], r()) });
  }
  // 燈塔
  p.at(-69, 0.03, -104.4);
  p.stone.cyl(0, 0, 0, 3.4, 3.2, 0.7, 14, '#c8c2b6', 0.8, '#d6d0c4');
  for (let k = 0; k < 7; k += 1) p.plain.cyl(0, 0.7 + k * 1.35, 0, 1.75 - k * 0.12, 1.63 - k * 0.12, 1.35, 16, k % 2 ? '#d83a2e' : '#fbfaf5');
  p.plain.cyl(0, 10.15, 0, 1.5, 1.5, 0.24, 16, '#fbfaf5', 0.8, '#d8d4ca');
  p.lamp.cyl(0, 10.4, 0, 0.72, 0.72, 1.1, 10, '#ffffff');
  for (let k = 0; k < 10; k += 1) p.plain.box(Math.sin(k * 0.628) * 1.4, 10.8, Math.cos(k * 0.628) * 1.4, 0.06, 0.8, 0.06, { color: '#ffffff' });
  p.plain.cyl(0, 11.5, 0, 0.95, 0.1, 0.8, 14, '#d83a2e');
  p.arch(p.plain, 0, 0.7, 1.8, 0.9, 1.9, '#3f6a94');
  sparks.push({ x: -69, y: 11, z: -104.4, size: 3, color: '#fff2c0' });
  p.light(lampsAt, 2.6, 2, 0, 1);
}

// ── 電線杆和市電的架空線、停車場的站牌 ──
export function tramWires(p: Parts): void {
  for (let x = -112; x <= 112; x += 16) {
    if (Math.abs(x) < 6) continue;
    for (const s of [ROAD.from - 0.5, ROAD.to + 0.5]) { p.at(x, 0, -s); p.plain.cyl(0, 0, 0, 0.1, 0.07, 6.2, 8, '#4a5a56', 0.8); p.plain.cyl(0, 0, 0, 0.16, 0.16, 0.5, 8, '#3a4844'); }
    p.at(x, 5.9, -(ROAD.from + ROAD.to) / 2);
    p.plain.box(0, 0, 0, 0.025, 0.025, ROAD.to - ROAD.from + 1, { color: DARK });
  }
  p.at(0, 0, 0);
  for (const s of [ROAD.west, ROAD.east]) p.plain.box(0, 5.55, -s, 250, 0.022, 0.022, { color: DARK });
  // 末廣町的站牌
  for (const [x, s] of [[-8.4, ROAD.from - 0.7], [8.4, ROAD.to + 0.8]] as const) {
    p.at(x, 0.08, -s, x < 0 ? 0 : Math.PI);
    p.plain.cyl(0, 0, 0, 0.05, 0.05, 2.5, 8, '#2f8a5a');
    p.plain.box(0, 2.2, 0, 1.36, 0.54, 0.07, { color: '#2f8a5a' });
    p.label('stop', 0, 2.2, 0.04, 1.26);
    p.in(0, 0, 0, Math.PI, () => p.label('stop', 0, 2.2, 0.04, 1.26));
  }
}

// ── 市電：retro 是箱館ハイカラ號那種綠色箱型的，另一台是白底綠帶。往 +x 開，中心在原點 ──
export const TRAM_HALF = { retro: 4.5, modern: 5.6 };
export function tram(p: Parts, retro: boolean): void {
  const L = retro ? TRAM_HALF.retro : TRAM_HALF.modern;
  const W = 1.14;
  p.at(0, 0, 0);
  for (const x of [-L * 0.45, L * 0.45]) {
    p.plain.box(x, 0.36, 0, 1.9, 0.36, 1.7, { color: '#2a2a2e' });
    for (const s of [-1, 1]) for (const e of [-0.55, 0.55]) p.in(x + e, 0.32, s * 0.72, 0, () => { p.plain.box(0, 0, 0, 0.5, 0.5, 0.16, { color: '#3c3e44' }); p.plain.box(0, 0, s * 0.09, 0.24, 0.24, 0.03, { color: '#8a8e96' }); });
  }
  if (retro) {
    const B = L - 0.9;
    // 車廂只畫朝外的四面：站在前面車門邊搭車的時候，鏡頭在車廂裡，看得穿
    const shell = (g: Geo, y: number, w: number, h: number, d: number, color: string) => {
      const [x, z, y0, y1] = [w / 2, d / 2, y - h / 2, y + h / 2];
      const uv = (len: number): [number, number][] => [[0, 0], [len, 0], [len, h], [0, h]];
      g.quad([[-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z]], uv(w), [color], [1]);
      g.quad([[x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z]], uv(w), [color], [1]);
      g.quad([[x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z]], uv(d), [color], [1]);
      g.quad([[-x, y0, -z], [-x, y0, z], [-x, y1, z], [-x, y1, -z]], uv(d), [color], [1]);
    };
    shell(p.siding, 1.12, B * 2, 1.05, W * 2, '#2f6a46');
    shell(p.plain, 1.66, B * 2 + 0.05, 0.09, W * 2 + 0.06, '#d8ac48');
    shell(p.plain, 2.16, B * 2, 0.95, W * 2, '#f1e4c2');
    p.plain.box(0, 0.58, 0, L * 2, 0.12, W * 2, { color: '#3a2e26' });
    p.plain.box(0, 2.76, 0, L * 2, 0.2, W * 2 + 0.2, { color: '#4a3a30', top: '#6a564a' });
    p.plain.box(0, 2.98, 0, B * 1.7, 0.28, W * 1.2, { color: '#5a463a', top: '#6a564a' });
    for (const s of [-1, 1]) p.in(0, 0, s * W, s > 0 ? 0 : Math.PI, () => {
      for (let k = 0; k < 7; k += 1) { const x = -B + 0.5 + (k * (B * 2 - 1)) / 6; p.win(x, 2.14, 0.02, 0.76, 0.72, 7); p.plain.box(x + 0.48, 2.14, 0.02, 0.07, 0.8, 0.05, { color: '#7a5638' }); }
    });
    for (const s of [-1, 1]) {
      for (const z of [-W + 0.06, W - 0.06]) p.plain.box(s * (L - 0.06), 1.6, z, 0.07, 2.1, 0.07, { color: '#3a2e26' });
      p.siding.box(s * (L - 0.04), 1.02, 0, 0.08, 0.84, W * 2, { color: '#2f6a46' });
      p.in(s * B, 0, 0, (s * Math.PI) / 2, () => { p.win(0, 1.9, 0.02, 0.9, 1.4, 7); p.win(-0.76, 2.14, 0.02, 0.4, 0.8, 7); p.win(0.76, 2.14, 0.02, 0.4, 0.8, 7); });
    }
    p.plain.box(-0.6, 3.9, 0, 0.07, 1.6, 0.07, { color: DARK });
  } else {
    p.plain.box(0, 1.9, 0, L * 2, 2.5, W * 2, { color: '#f6f5f0' });
    p.plain.box(0, 1.02, 0, L * 2 + 0.03, 0.46, W * 2 + 0.03, { color: '#2f8a5a' });
    p.plain.box(0, 1.32, 0, L * 2 + 0.03, 0.13, W * 2 + 0.03, { color: '#e8b830' });
    p.plain.box(0, 3.24, 0, L * 2 - 0.3, 0.2, W * 2 - 0.2, { color: '#cfd2d4' });
    p.plain.box(-1.6, 3.44, 0, 2.4, 0.3, 1.4, { color: '#c0c4c8' });
    for (const s of [-1, 1]) p.in(0, 0, s * W, s > 0 ? 0 : Math.PI, () => {
      for (let k = 0; k < 8; k += 1) { const x = -L + 0.8 + (k * (L * 2 - 1.6)) / 7; if (k === 1 || k === 5) { p.win(x, 1.95, 0.03, 1, 2.1, 7); p.plain.box(x, 1.95, 0.04, 0.05, 2.1, 0.03, { color: '#6a7078' }); } else p.win(x, 2.2, 0.03, 1.14, 0.98, 7); }
    });
    for (const s of [-1, 1]) p.in(s * L, 0, 0, (s * Math.PI) / 2, () => { p.win(0, 2.15, 0.03, 1.8, 1.1, 7); p.label(s > 0 ? 'yunokawa' : 'dokku', 0, 2.92, 0.04, 1.1); });
    for (const s of [-1, 1]) p.plain.box(1 + s * 0.3, 4.1, 0, 0.06, 1.4, 0.06, { color: DARK });
  }
  p.plain.box(retro ? -0.6 : 1, 5.4 - (retro ? 0.7 : 0.62), 0, 0.1, 0.06, 1.3, { color: DARK });
  for (const s of [-1, 1]) for (const z of retro ? [0] : [-0.72, 0.72]) p.lamp.box(s * (L + 0.04), 1.12, z, 0.06, 0.24, 0.24, { color: '#ffffff' });
}

// ── 摩周丸：下半藍、上半白的船身、奶油色的煙囪。船頭朝 +x、吃水線是 y=0 ──
export const SHIP_L = 62;
export function mashu(p: Parts, bulbs: Vector3[]): void {
  p.at(0, 0, 0);
  const N = 40;
  const half = SHIP_L / 2;
  const beam = (t: number) => 5 * (t < 0.1 ? 0.78 + 2.2 * t : t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)) : 1);
  const top = (t: number) => 6 + 1.7 * Math.max(0, (t - 0.68) / 0.32) ** 2;
  const at = (t: number, v: number, s: number): V3 => {
    const flare = 1 - (1 - v) * 0.3 * Math.max(0, (t - 0.62) / 0.38);
    return [-half + t * SHIP_L * (0.955 + 0.045 * v), v * top(t), s * beam(t) * flare];
  };
  const bands: [number, number, string][] = [[-0.06, 0.05, '#a8302a'], [0.05, 0.44, '#2a62a4'], [0.44, 0.5, '#f6d25a'], [0.5, 0.98, '#f7f5ef'], [0.98, 1.06, '#d8d4ca']];
  for (let i = 0; i < N; i += 1) for (const s of [-1, 1]) for (const [v0, v1, c] of bands) {
    const [a, b] = [i / N, (i + 1) / N];
    const q: [V3, V3, V3, V3] = [at(a, v0, s), at(b, v0, s), at(b, v1, s), at(a, v1, s)];
    p.plain.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
  }
  for (let i = 0; i < N; i += 1) p.plain.quad([at(i / N, 0.98, 1), at((i + 1) / N, 0.98, 1), at((i + 1) / N, 0.98, -1), at(i / N, 0.98, -1)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#7fa08c'], [1]);
  p.plain.quad([at(0, -0.06, -1), at(0, -0.06, 1), at(0, 1.06, 1), at(0, 1.06, -1)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#e9e6dd'], [1]);
  // 船艙三層＋船橋
  const deck = (x: number, y: number, len: number, w: number, h: number, step: number) => {
    p.plain.box(x, y + h / 2, 0, len, h, w, { color: '#fbfaf6', ao: 0.94 });
    p.plain.box(x, y + h + 0.06, 0, len + 0.8, 0.14, w + 0.9, { color: '#dcd8ce', top: '#8aa894' });
    for (const s of [-1, 1]) p.in(x, 0, (s * w) / 2, s > 0 ? 0 : Math.PI, () => { for (let k = -len / 2 + step * 0.7; k < len / 2 - step * 0.4; k += step) p.win(k, y + h * 0.56, 0.04, step * 0.56, h * 0.42, Math.floor(k * 7) % 5 === 0 ? 2 : 7); });
    for (const s of [-1, 1]) { p.plain.box(x, y + h + 0.75, s * (w / 2 + 0.36), len + 0.7, 0.07, 0.07, { color: '#ffffff' }); for (let k = -len / 2; k <= len / 2; k += 1.6) p.plain.box(x + k, y + h + 0.44, s * (w / 2 + 0.36), 0.06, 0.66, 0.06, { color: '#ffffff' }); }
  };
  deck(-3, 6, 45, 8.6, 2.3, 1.5);
  deck(-3.5, 8.4, 36, 7.8, 2.2, 1.5);
  deck(12, 10.7, 8.4, 8.6, 2.3, 1.05);
  p.in(16.2, 0, 0, Math.PI / 2, () => { for (let k = -3; k <= 3; k += 1) p.win(k * 1.15, 12, 0.04, 0.9, 1.1, 7); });
  p.plain.box(-6, 11.3, 0, 12, 1, 5, { color: '#f3f1ea' });
  // 煙囪：奶油色、紅色的帶、黑色的頂
  for (const [y, h, c, r0, r1] of [[11.6, 2.6, '#f2e2a6', 1.95, 1.86], [14.2, 1, '#c8302a', 1.87, 1.83], [15.2, 1.1, '#f2e2a6', 1.83, 1.8], [16.3, 0.7, '#26262a', 1.84, 1.8]] as const) p.plain.cyl(-6, y, 0, r0, r1, h, 18, c, 1, '#1a1a1c');
  // 桅杆、雷達、救生艇
  const masts: [number, number, number][] = [[13.4, 13, 21.6], [-17.5, 10.6, 19.4]];
  for (const [x, y0, y1] of masts) { p.plain.cyl(x, y0, 0, 0.18, 0.1, y1 - y0, 8, '#f0e6cc'); p.plain.box(x, y0 + (y1 - y0) * 0.7, 0, 0.12, 0.12, 4.4, { color: '#f0e6cc' }); }
  p.plain.box(13.4, 16.4, 0, 0.3, 0.3, 2.6, { color: '#e8e4da' });
  for (const x of [-15.4, -11.4, 1, 5]) for (const s of [-1, 1]) {
    p.plain.box(x, 11.7, s * 3.9, 3, 0.76, 1.1, { color: '#ec7430', top: '#f8f4ea' });
    for (const e of [-1.2, 1.2]) p.plain.box(x + e, 11.9, s * 3.3, 0.1, 1.5, 0.1, { color: WHITE });
  }
  // 舷窗、船名
  for (const s of [-1, 1]) p.in(0, 0, s * 5, s > 0 ? 0 : Math.PI, () => {
    for (let k = -22; k < 11; k += 2) p.win(k * s, 4.4, 0.03, 0.46, 0.46, 7);
    p.label('shipen', s * -16, 5.12, 0.05, 9);
    p.label('ship', s * 7.2, 5.02, 0.06, 4.8);
  });
  // 從船頭到桅杆到船尾：白天是信號旗，晚上是燈泡
  const line: V3[] = [[half - 0.6, 8.2, 0], [13.4, 21.4, 0], [-17.5, 19.2, 0], [-half + 0.6, 7, 0]];
  const FLAG = ['#d8382c', '#f6d25a', '#2f6ac0', '#ffffff', '#3a9a5a'];
  let k = 0;
  for (let i = 0; i < 3; i += 1) {
    const [a, b] = [new Vector3(...line[i]!), new Vector3(...line[i + 1]!)];
    const n = Math.round(a.distanceTo(b) / 1.15);
    for (let j = 0; j <= n; j += 1) {
      const q = a.clone().lerp(b, j / n);
      q.y -= Math.sin((j / n) * Math.PI) * 0.8;
      if (j % 2) p.plain.box(q.x, q.y - 0.36, 0, 0.62, 0.62, 0.05, { color: FLAG[(k += 1) % 5]! });
      bulbs.push(q);
    }
  }
}

// ── 烏賊船：白船身、藍色的船艙、一整排集魚燈。船頭朝 +x、吃水線 y=0 ──
export function squidBoat(p: Parts): void {
  p.at(0, 0, 0);
  const L = 5;
  for (let i = 0; i < 10; i += 1) {
    const [a, b] = [i / 10, (i + 1) / 10];
    const w = (t: number) => 1.35 * (t > 0.6 ? Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2)) : 0.9 + t * 0.16);
    const h = (t: number) => 1.1 + Math.max(0, t - 0.5) * 1.5;
    for (const s of [-1, 1]) for (const [v0, v1, c] of [[-0.3, 0.12, '#a8302a'], [0.12, 0.3, '#2a5aa8'], [0.3, 1, '#f6f4ee']] as const) {
      const q: [V3, V3, V3, V3] = [[-L + a * L * 2, v0 * h(a), s * w(a)], [-L + b * L * 2, v0 * h(b), s * w(b)], [-L + b * L * 2, v1 * h(b), s * w(b)], [-L + a * L * 2, v1 * h(a), s * w(a)]];
      p.plain.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
    }
    p.plain.quad([[-L + a * L * 2, h(a) - 0.2, w(a)], [-L + b * L * 2, h(b) - 0.2, w(b)], [-L + b * L * 2, h(b) - 0.2, -w(b)], [-L + a * L * 2, h(a) - 0.2, -w(a)]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#8aa0a8'], [1]);
  }
  p.plain.box(-1.4, 1.9, 0, 2.6, 2, 1.8, { color: '#2f64b0', top: '#f6f4ee' });
  p.plain.box(-1.2, 3.2, 0, 1.6, 0.9, 1.5, { color: '#f6f4ee', top: '#2f64b0' });
  for (const x of [-3.9, 3.4]) p.plain.cyl(x, 0.9, 0, 0.07, 0.05, 3.4, 6, DARK);
  for (const s of [-1, 1]) {
    p.plain.box(-0.2, 3.9, s * 0.8, 7.4, 0.05, 0.05, { color: DARK });
    for (let k = 0; k < 9; k += 1) p.lamp.cyl(-3.6 + k * 0.85, 3.4, s * 0.8, 0.13, 0.19, 0.4, 6, '#ffffff');
  }
}

// ── 函館山：地形另外一塊網格，樹、展望台、電視塔、纜車站 ──
export function mountainMesh(): BufferGeometry {
  const [X, Z0, Z1, D] = [186, 22, 300, 4.6];
  const nx = Math.round((X * 2) / D);
  const nz = Math.round((Z1 - Z0) / D);
  const [pos, col, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const c = new Color();
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const x = -X + i * D;
    const z = Z0 + j * D;
    const h = landAt(x, z);
    pos.push(x, h, z);
    uv.push(x / 15, (z + h * 0.8) / 15);
    const k = 0.86 + Math.sin(x * 0.07 + z * 0.05) * 0.06 + (mountainAt(x, z) / 70) * 0.22;
    c.setRGB(k * 0.98, k, k * 0.94);
    col.push(c.r, c.g, c.b);
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 2, a + 1, a, a + nx + 1, a + nx + 2); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const ROPE = { x: 34, z: 36 };
export function mountainThings(p: Parts, conifers: Geo, sparks: Spark[]): void {
  const r = seeded(1958);
  const top = landAt(SUMMIT.x, SUMMIT.z);
  // 展望台：一層一層的白色圓樓、玻璃帶
  p.at(SUMMIT.x, top - 1, SUMMIT.z - 3, Math.PI);
  p.plain.box(0, 1.6, 0, 20, 5, 9, { color: '#e9e6dd', ao: 0.8 });
  p.plain.cyl(6, 0, 1, 5.4, 5.4, 7, 14, '#f3f1ea', 0.9, '#dcd8ce');
  p.plain.box(0, 4.3, 0, 21, 0.5, 10, { color: '#c9c5ba' });
  for (let k = 0; k < 9; k += 1) p.win(-8.8 + k * 2, 2.6, 4.56, 1.7, 1.6, 7);
  for (let k = -4; k <= 4; k += 1) p.in(6, 0, 1, k * 0.32, () => p.win(0, 5.4, 5.42, 1.6, 1.7, 7));
  for (const [x, h] of [[-7, 20], [-26, 15], [-31, 17]] as const) {
    const y = landAt(SUMMIT.x - x, SUMMIT.z - 3) - top + 1;
    for (let k = 0; k < 8; k += 1) p.plain.cyl(x, y + (k * h) / 8, 0, 0.62 - k * 0.055, 0.56 - k * 0.055, h / 8, 5, k % 2 ? '#f6f4ee' : '#d8432e');
    const v = p.world(x, y + h + 0.5, 0);
    sparks.push({ x: v.x, y: v.y, z: v.z, size: 1.5, color: '#ff4a3a', blink: 1 });
  }
  for (let k = 0; k < 26; k += 1) sparks.push({ x: SUMMIT.x - 11 + k * 0.9, y: top + 3.6 + (k % 3) * 0.9, z: SUMMIT.z - 8.4, size: 0.9, color: '#ffe2a0' });
  // 山路：之字形，晚上路燈連成一條光
  const DRIVE = [[78, 60], [30, 88], [72, 108], [18, 124], [52, 140], [6, 158]] as const;
  for (let i = 1; i < DRIVE.length; i += 1) {
    const [a, b] = [DRIVE[i - 1]!, DRIVE[i]!];
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.2);
    for (let k = 0; k < n; k += 1) { const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; sparks.push({ x, y: landAt(x, z) + 2.4, z, size: 0.85, color: '#ffce7a' }); }
  }
  // 山腳到山腰的樹
  for (let i = 0; i < 520; i += 1) {
    const x = (r() - 0.5) * 230;
    const z = 27 + r() ** 1.6 * 110;
    if (Math.abs(x - ROPE.x) < 9 && z < ROPE.z + 14) continue;
    const y = landAt(x, z) - 0.4;
    if (y < 2) continue;
    const k = 0.8 + r() * 0.8;
    const tone = pick(['#4f8a52', '#5f9a58', '#3f7648', '#74a85e', '#86b866'], r());
    conifers.at(x, y, z, r() * 3);
    if (r() < 0.45) for (const [h0, r0, hh] of [[1, 1.7, 2.6], [2.6, 1.35, 2.4], [4.2, 0.95, 2.2]] as const) conifers.cyl(0, h0 * k, 0, r0 * k, 0.1, hh * k, 7, tone, 0.62);
    else {
      conifers.cyl(0, 0, 0, 0.2 * k, 0.16 * k, 1.8 * k, 5, '#7a5c44');
      for (const [h0, r0, r1, hh] of [[1.4, 0.9, 1.9, 0.9], [2.3, 1.9, 1.6, 1.2], [3.5, 1.6, 0.5, 0.9]] as const) conifers.cyl(0, h0 * k, 0, r0 * k, r1 * k, hh * k, 8, tone, 0.72, tone);
    }
  }
  // 纜車山麓站
  const y0 = landAt(ROPE.x, ROPE.z);
  p.at(ROPE.x, y0, ROPE.z, Math.PI);
  p.plain.box(0, 2.6, -4, 15, 6.4, 8, { color: '#ebe7dd', ao: 0.8 });
  p.plain.box(0, 5.9, -4, 15.6, 0.3, 8.6, { color: '#c9c3b6' });
  p.plain.box(-3.6, 7.4, -4, 7, 3, 7, { color: '#8a929c' });
  p.plain.box(-3.6, 9, -4, 7.8, 0.3, 7.8, { color: '#6a727c' });
  for (let k = 0; k < 6; k += 1) p.win(-6 + k * 2.4, 4.6, 0.04, 1.8, 1.3, 7);
  for (let k = 0; k < 5; k += 1) p.win(-4 + k * 2, 1, 0.04, 1.8, 2.2, 4);
  p.plain.box(0, 2.95, 0.12, 10.6, 1.5, 0.16, { color: '#8a201c' });
  p.label('ropeway', 0, 2.95, 0.22, 10.2);
}
// 纜車的纜索：u 0 是山腳、1 是山頂
export function cableAt(u: number, off: number): Vector3 {
  const a = new Vector3(ROPE.x + 3.6 + off, landAt(ROPE.x, ROPE.z) + 9.4, ROPE.z + 5);
  const b = new Vector3(SUMMIT.x + 9 + off, landAt(SUMMIT.x, SUMMIT.z) + 5, SUMMIT.z - 4);
  const q = a.lerp(b, u);
  q.y += -Math.sin(u * Math.PI) * 4.5 + 6 * Math.sin(u * Math.PI) ** 0.5 * 1.6;
  return q;
}

// ── 港灣：右邊彎過去的市區、對岸的燈海 ──
export interface Spark { x: number; y: number; z: number; size: number; color: string; blink?: number }
// 岸線：從右邊的碼頭往外彎到正前方的對岸，再到左邊
const SHORE: [number, number][] = [[118, -116], [150, -158], [196, -214], [226, -290], [206, -368], [140, -428], [48, -462], [-60, -474], [-170, -462], [-290, -430], [-396, -370], [-440, -280], [-430, -180], [-390, -80]];
const shoreAt = (u: number): { x: number; z: number; nx: number; nz: number } => {
  const k = Math.min(SHORE.length - 1.001, u * (SHORE.length - 1));
  const i = Math.floor(k);
  const [a, b] = [SHORE[i]!, SHORE[i + 1]!];
  const f = k - i;
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dz);
  return { x: a[0] + dx * f, z: a[1] + dz * f, nx: -dz / l, nz: dx / l };
};
const LIGHTS = ['#ffcf7a', '#ffe2a8', '#ffb95a', '#fff2d4', '#dcebff', '#ff9a4a'];
export function farShore(land: Geo, city: Geo, sparks: Spark[], glints: Spark[]): void {
  const r = seeded(1859);
  const n = 120;
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [shoreAt(i / n), shoreAt((i + 1) / n)];
    // 岸：低低的一條，外面慢慢高起來
    const row = (q: typeof a, d: number, y: number): V3 => [q.x + q.nx * d, y, q.z + q.nz * d];
    for (const [d0, y0, d1, y1, c] of [[0, SEA_Y - 0.4, 1.5, SEA_Y + 1.1, '#b8b4a8'], [1.5, SEA_Y + 1.1, 70, 1.5, '#a8bc90'], [70, 1.5, 190, 13, '#9cbc8a']] as const) land.quad([row(a, d0, y0), row(b, d0, y0), row(b, d1, y1), row(a, d1, y1)], [[i, 0], [i + 1, 0], [i + 1, d1 / 20], [i, d1 / 20]], [c], [1], [0, 1, 0], true);
  }
  for (let i = 0; i < 620; i += 1) {
    const u = r();
    const q = shoreAt(u);
    const d = 4 + r() ** 1.4 * 74;
    const [x, z] = [q.x + q.nx * d, q.z + q.nz * d];
    const h = 3 + r() ** 3 * (u < 0.42 ? 22 : 13);
    const w = 7 + r() * 9;
    city.at(x, SEA_Y + 1, z, r() * 0.6 - Math.atan2(q.nz, q.nx));
    city.box(0, h / 2, 0, w, h, 7 + r() * 5, { color: pick(['#f0ece2', '#dfe4e8', '#e6d8c4', '#cfd8de', '#f4f0ea', '#d8c4b4'], r()), top: '#8a929c', noBottom: true });
  }
  for (let i = 0; i < 3000; i += 1) {
    const q = shoreAt(r());
    const d = r() ** 1.7 * 150;
    sparks.push({ x: q.x + q.nx * d, y: SEA_Y + 2 + r() * 3 + Math.max(0, d - 60) * 0.09 + (r() < 0.12 ? r() * 14 : 0), z: q.z + q.nz * d, size: 2 + r() * 2.4, color: pick(LIGHTS, r()) });
  }
  // 岸邊的路燈：等距一排，倒映在水裡
  for (let i = 0; i < 210; i += 1) {
    const q = shoreAt((i + 0.5) / 210);
    const s: Spark = { x: q.x + q.nx * 2, y: SEA_Y + 4, z: q.z + q.nz * 2, size: 3.8, color: pick(i % 9 === 0 ? ['#7af0c0', '#ff7a5a', '#8ac8ff'] : ['#ffd284', '#ffc062', '#ffe6b4'], r()) };
    sparks.push(s);
    glints.push(s);
  }
}

// 一點一點的燈（像素的小方塊，會閃）
export function sparkMesh(list: readonly Spark[], keep: <T extends { dispose: () => void }>(x: T) => T, time: { value: number }, scale: { value: number }): { geometry: BufferGeometry; material: ShaderMaterial } {
  const g = keep(new BufferGeometry());
  const c = new Color();
  g.setAttribute('position', new Float32BufferAttribute(list.flatMap((s) => [s.x, s.y, s.z]), 3));
  g.setAttribute('aCol', new Float32BufferAttribute(list.flatMap((s) => { c.set(s.color); return [c.r, c.g, c.b]; }), 3));
  g.setAttribute('aKind', new Float32BufferAttribute(list.flatMap((s, i) => [s.size, (i * 1.618) % 6.283, s.blink ?? 0]), 3));
  const material = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    uniforms: { uTime: time, uScale: scale },
    vertexShader: `uniform float uTime, uScale; attribute vec3 aCol; attribute vec3 aKind; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float s = aKind.x * 690.0 / -mv.z;
        gl_PointSize = clamp(s, 1.5, 7.0) * uScale;
        float tw = 0.82 + 0.18 * sin(uTime * (1.2 + fract(aKind.y * 3.7) * 2.6) + aKind.y);
        float bl = mix(1.0, step(0.0, sin(uTime * 3.6)) * 2.0 + 0.1, aKind.z);
        vC = aCol * tw * bl * 2.3 * min(1.0, 0.45 + s * 0.3); }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 q = abs(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.24, 0.5, max(q.x, q.y)); gl_FragColor = vec4(vC * a, a); }`,
  }));
  return { geometry: g, material };
}
// 水面上的燈光倒影：從燈往看的人那邊拉一條，一段一段地閃
export function glintMesh(list: readonly { x: number; z: number; color: string; w: number; len: number; k: number }[], eye: { x: number; z: number }, keep: <T extends { dispose: () => void }>(x: T) => T, time: { value: number }): { geometry: BufferGeometry; material: ShaderMaterial } {
  const [pos, uv, col, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const c = new Color();
  for (const s of list) {
    const d = Math.hypot(eye.x - s.x, eye.z - s.z);
    const [dx, dz] = [(eye.x - s.x) / d, (eye.z - s.z) / d];
    const b = pos.length / 3;
    c.set(s.color).multiplyScalar(s.k);
    for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) {
      const w = s.w * (0.6 + v * 0.7);
      pos.push(s.x + dx * s.len * v - dz * w * e, SEA_Y + 0.12, s.z + dz * s.len * v + dx * w * e);
      uv.push(e, v);
      col.push(c.r, c.g, c.b);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('aCol', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const material = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: 2,
    uniforms: { uTime: time },
    vertexShader: 'attribute vec3 aCol; varying vec3 vC; varying vec2 vUv; varying vec3 vW; void main(){ vC = aCol; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vC; varying vec2 vUv; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float d = distance(vW.xz, cameraPosition.xz);
        float cs = 0.5 + floor(d / 45.0) * 0.55;
        float row = floor(vW.z / cs);
        float on = step(0.36, hash(vec2(row, floor(uTime * 2.4 + hash(vec2(row, 3.0)) * 4.0))));
        float wob = (hash(vec2(row, floor(uTime * 1.6))) - 0.5) * 0.7;
        float a = max(0.0, 1.0 - abs(vUv.x + wob)) * pow(1.0 - vUv.y, 1.25) * on;
        gl_FragColor = vec4(vC * a, a);
      }`,
  }));
  return { geometry: g, material };
}

// 一組 Parts 變成一個可以動的 Group（電車、船）
export function groupOf(p: Parts, mats: Partial<Record<keyof Parts, Material>>, keep: <T extends { dispose: () => void }>(x: T) => T): Group {
  const g = new Group();
  for (const key of ['siding', 'wood', 'stone', 'roof', 'brick', 'plain', 'glass', 'sign', 'lamp'] as const) {
    const m = mats[key];
    if (p[key].empty || !m) continue;
    const mesh = new Mesh(keep(p[key].build()), m);
    mesh.receiveShadow = key !== 'glass' && key !== 'lamp';
    g.add(mesh);
  }
  return g;
}
