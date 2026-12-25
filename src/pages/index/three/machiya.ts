// 京都、金澤共用的町家：格子窗、蟲籠窗、暖簾、瓦屋頂、犬矢來、紙燈籠、行燈、紙傘、野點傘、土牆。
// 每樣東西都畫在「目前的位置」：正面朝 +z、x 往右、地板 y = 0。店名、暖簾的字由每張地圖自己給。
import { Color, DoubleSide, Float32BufferAttribute, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Vector3, type Texture } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from './build';
import type { Kit } from './engine';
import { Geo } from './geo';
import { cutout, paint, pick, stoneTexture, tile, woodTexture } from './textures';

type V3 = [number, number, number];
type UV = [number, number];
const SERIF = '"Noto Serif TC", "Hiragino Mincho ProN", "Songti TC", serif';
const DARK = '#2a201a';

// ── 貼圖 ──
// 瓦：一片一片的波浪，四欄四列；一欄 0.28 公尺
const TILE = 1.12;
export const kawaraTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  const wave = ['#8f9298', '#a6a9af', '#c0c3c8', '#d8dade', '#eceef0', '#f4f5f6', '#e6e8ea', '#d2d4d8', '#c2c4c9', '#b6b9be', '#aeb1b7', '#a8abb1', '#a2a5ab', '#9a9da3', '#8c8f95', '#7c7f86'];
  for (let x = 0; x < 64; x += 1) px(c, wave[x % 16]!, x, 0, 1, 64);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) {
    const k = r();
    c.fillStyle = k < 0.3 ? 'rgba(40,46,60,.2)' : k < 0.5 ? 'rgba(255,255,255,.22)' : k < 0.58 ? 'rgba(120,130,90,.25)' : 'rgba(0,0,0,0)';
    c.fillRect(x * 16, y * 16, 16, 16);
    c.fillStyle = 'rgba(30,34,44,.62)';
    c.fillRect(x * 16, y * 16 + 14, 16, 2);
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(x * 16, y * 16 + 13, 16, 1);
  }
}, 311));
// 土牆、灰泥：細細的草筋、淡淡的水痕
export const plasterTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#efeae2', 0, 0, 64, 64);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#e6e0d6', '#f7f3ec', '#ddd6ca', '#eae4da'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 60; i += 1) px(c, pick(['#cfc5b4', '#d8cfc0'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
  for (let i = 0; i < 6; i += 1) { const x = Math.floor(r() * 62); px(c, '#e2dbcf', x, Math.floor(r() * 30), 2, 20 + Math.floor(r() * 20)); }
}, 312));
// 窗裡面透出來的光：0 障子、1 障子加人影、2 店裡的架子、3 素的（格子窗後面）
export const PANES = 4;
export const paneTexture = (): Texture => cutout(paint(32 * PANES, 48, (c, r) => {
  for (let k = 0; k < PANES; k += 1) {
    const x = k * 32;
    px(c, '#ffe6b4', x, 0, 32, 48);
    for (let y = 0; y < 48; y += 1) { c.fillStyle = `rgba(196,112,40,${(Math.abs(y - 18) / 48) * 0.62})`; c.fillRect(x, y, 32, 1); }
    if (k === 1) {
      c.fillStyle = 'rgba(120,64,30,.55)';
      c.fillRect(x + 11, 18, 8, 8); c.fillRect(x + 9, 26, 12, 22); c.fillRect(x + 21, 31, 5, 3);
    }
    if (k < 2) {
      for (const q of [0, 10, 21, 31]) px(c, '#6b4428', x + q, 0, 1, 48);
      for (const q of [0, 9, 18, 27, 36]) px(c, '#6b4428', x, q, 32, 1);
      px(c, '#7c5232', x, 38, 32, 10);
    }
    if (k === 2) {
      px(c, '#c98a4a', x, 0, 32, 48);
      px(c, '#ffe9bd', x + 2, 2, 28, 6);
      for (const y of [16, 28, 40]) {
        px(c, '#5a3822', x, y, 32, 2);
        for (let q = 1; q < 30; q += 4) { const h = 3 + Math.floor(r() * 5); px(c, pick(['#3f6a44', '#e9dcc0', '#8a4a34', '#c8a24a', '#5a6a80', '#b8503c', '#f3ead6'], r()), x + q, y - h, 3, h); }
      }
      px(c, '#7a4e2e', x, 42, 32, 6);
    }
    if (k === 3) for (let i = 0; i < 9; i += 1) { c.fillStyle = `rgba(150,84,36,${0.12 + r() * 0.2})`; c.fillRect(x + Math.floor(r() * 26), 14 + Math.floor(r() * 24), 3 + Math.floor(r() * 6), 6 + Math.floor(r() * 16)); }
  }
}, 313));
const paneUv = (k: number): UV[] => { const [a, b] = [(k + 0.02) / PANES, (k + 0.98) / PANES]; return [[a, 0.01], [b, 0.01], [b, 0.99], [a, 0.99]]; };

type Words = readonly (readonly [string, string, string])[];
// 招牌：8 個直的、8 個橫的 [字, 底色, 字色]
export const signTexture = (tall: Words, wide: Words): Texture => cutout(paint(512, 512, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  tall.forEach(([text, bg, fg], i) => {
    const x = i * 64;
    px(c, '#3a281c', x, 0, 64, 192);
    px(c, bg, x + 4, 4, 56, 184);
    c.fillStyle = fg;
    const n = text.length;
    c.font = `900 ${n <= 2 ? 48 : n === 3 ? 44 : 38}px ${SERIF}`;
    [...text].forEach((ch, k) => c.fillText(ch, x + 32, 96 + (k - (n - 1) / 2) * (180 / Math.max(3, n))));
  });
  wide.forEach(([text, bg, fg], i) => {
    const x = (i % 2) * 256;
    const y = 200 + Math.floor(i / 2) * 72;
    px(c, '#3a281c', x, y, 248, 64);
    px(c, bg, x + 4, y + 4, 240, 56);
    // 木板的紋路
    c.fillStyle = 'rgba(0,0,0,.09)';
    for (let q = 0; q < 6; q += 1) c.fillRect(x + 4, y + 8 + q * 9, 240, 2);
    c.fillStyle = fg;
    c.font = `900 46px ${SERIF}`;
    const n = text.length;
    [...text].forEach((ch, k) => c.fillText(ch, x + 124 + (k - (n - 1) / 2) * 55, y + 34));
  });
}, 1));
const tallUv = (i: number): UV[] => { const [u0, u1, v0] = [i / 8, (i + 1) / 8, 1 - 192 / 512]; return [[u0, v0], [u1, v0], [u1, 1], [u0, 1]]; };
const wideUv = (i: number): UV[] => { const x = (i % 2) * 256; const y = 200 + Math.floor(i / 2) * 72; const [u0, u1, v0, v1] = [x / 512, (x + 248) / 512, 1 - (y + 64) / 512, 1 - y / 512]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };

// 布：8 條暖簾、8 面旗子 [字, 底色, 字色]
export const clothTexture = (noren: Words, flags: Words): Texture => cutout(paint(256, 256, (c, r) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const weave = (x: number, y: number, w: number, h: number) => { for (let i = 0; i < (w * h) / 18; i += 1) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.fillRect(x + Math.floor(r() * w), y + Math.floor(r() * h), 1 + Math.floor(r() * 4), 1); } };
  noren.forEach(([text, bg, fg], i) => {
    const x = (i % 2) * 128;
    const y = Math.floor(i / 2) * 44;
    px(c, bg, x, y, 128, 44);
    weave(x, y, 128, 44);
    c.fillStyle = fg;
    c.fillRect(x, y + 3, 128, 1);
    const n = text.length;
    c.font = `900 ${n === 1 ? 32 : 28}px ${SERIF}`;
    if (n === 1) { c.beginPath(); c.arc(x + 64, y + 24, 17.5, 0, 7); c.lineWidth = 2; c.strokeStyle = fg; c.stroke(); c.font = `900 23px ${SERIF}`; }
    [...text].forEach((ch, k) => c.fillText(ch, x + 64 + (k - (n - 1) / 2) * (n === 3 ? 42 : 60), y + 25));
  });
  flags.forEach(([text, bg, fg], i) => {
    const x = i * 32;
    px(c, bg, x, 176, 32, 80);
    weave(x, 176, 32, 80);
    c.fillStyle = fg;
    c.fillRect(x, 176, 32, 2);
    c.fillRect(x, 253, 32, 3);
    const n = text.length;
    c.font = `900 ${n <= 3 ? 23 : 18}px ${SERIF}`;
    [...text].forEach((ch, k) => c.fillText(ch, x + 16, 216 + (k - (n - 1) / 2) * (74 / Math.max(3, n)) + 1));
  });
}, 314));
// 紙燈籠：一圈一圈的竹骨，前後各一個字（四種）
export const lanternTexture = (words: readonly (readonly [string, string])[]): Texture => tile(paint(256, 64, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  words.forEach(([text, ink], i) => {
    const x = i * 64;
    px(c, '#fff2d6', x, 0, 64, 64);
    c.fillStyle = 'rgba(214,150,80,.28)';
    c.fillRect(x, 44, 64, 20);
    c.fillStyle = ink;
    c.font = `900 25px ${SERIF}`;
    for (const q of [16, 48]) c.fillText(text, x + q, 33);
    c.fillStyle = 'rgba(120,70,30,.32)';
    for (let y = 4; y < 64; y += 6) c.fillRect(x, y, 64, 1);
    px(c, ink, x, 0, 64, 5);
    px(c, ink, x, 59, 64, 5);
  });
}, 1));

// ── 一條街的網格：一種材質一塊 ──
export class Machi {
  wood = new Geo(1.5);
  plaster = new Geo(0.5);
  stone = new Geo(0.62);
  roof = new Geo(0.9);
  glass = new Geo();
  // 格子後面：白天是暗的屋裡，晚上才透光
  inner = new Geo();
  sign = new Geo();
  // 紙傘、畫紙（兩面都看得到）
  paper = new Geo();
  cloth = new Geo();
  lantern = new Geo();
  // 布的每個點飄多少
  sway: number[] = [];
  lamps: Lamp[];
  private all = [this.wood, this.plaster, this.stone, this.roof, this.glass, this.inner, this.sign, this.paper, this.cloth, this.lantern];
  private stack: Matrix4[] = [];
  constructor(lamps: Lamp[]) {
    this.lamps = lamps;
  }
  get m(): Matrix4 {
    return this.wood.m;
  }
  private set(m: Matrix4): void {
    for (const g of this.all) g.m.copy(m);
  }
  at(x: number, y: number, z: number, ry = 0): void {
    this.set(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }
  // 在目前的位置裡再移動一層；pop 回來
  push(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, scale = 1): void {
    this.stack.push(this.m.clone());
    const m = this.m.clone().multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
    if (rx) m.multiply(new Matrix4().makeRotationX(rx));
    if (rz) m.multiply(new Matrix4().makeRotationZ(rz));
    if (scale !== 1) m.multiply(new Matrix4().makeScale(scale, scale, scale));
    this.set(m);
  }
  pop(): void {
    this.set(this.stack.pop()!);
  }
  world(x: number, y: number, z: number): Vector3 {
    return new Vector3(x, y, z).applyMatrix4(this.m);
  }
  light(x: number, y: number, z: number, r: number): void {
    const v = this.world(x, y, z);
    this.lamps.push({ x: v.x, y: v.y, z: v.z, r });
  }

  pane(x: number, y: number, z: number, w: number, h: number, kind: number, paper = false): void {
    (kind === 3 && !paper ? this.inner : this.glass).quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], paneUv(kind), ['#ffffff'], [1]);
  }
  // 一片瓦：從屋簷（低、外）到上面（高、內）。ribs：立體的瓦稜和圓圓的瓦當
  tiles(x0: number, x1: number, lo: readonly [number, number], hi: readonly [number, number], tone: string, o: { ribs?: boolean; wood?: string; thick?: number } = {}): void {
    const { ribs = true, wood = '#4a3324', thick = 0.1 } = o;
    const L = Math.hypot(hi[0] - lo[0], lo[1] - hi[1]);
    const uv: UV[] = [[x0 / TILE, 0], [x1 / TILE, 0], [x1 / TILE, L / TILE], [x0 / TILE, L / TILE]];
    const top: [V3, V3, V3, V3] = [[x0, lo[0], lo[1]], [x1, lo[0], lo[1]], [x1, hi[0], hi[1]], [x0, hi[0], hi[1]]];
    this.roof.quad(top, uv, [tone], [0.8, 0.8, 1.05, 1.05]);
    const low = top.map(([x, y, z]): V3 => [x, y - thick, z]) as [V3, V3, V3, V3];
    this.wood.quad([low[1], low[0], low[3], low[2]], uv, [wood], [0.75, 0.75, 0.5, 0.5]);
    this.roof.quad([low[0], low[1], top[1], top[0]], uv.map(([u]) => [u, 0.1] as UV), [tone], [0.6]);
    this.wood.quad([low[1], low[2], top[2], top[1]], uv, [wood], [1]);
    this.wood.quad([low[3], low[0], top[0], top[3]], uv, [wood], [1]);
    if (!ribs) return;
    const [ny, nz] = [((lo[1] - hi[1]) / L) * 0.052, ((hi[0] - lo[0]) / L) * 0.052];
    const n = Math.max(2, Math.round((x1 - x0) / 0.28));
    for (let i = 0; i <= n; i += 1) {
      const x = x0 + ((x1 - x0) * i) / n;
      const u: UV[] = [[0.08, 0], [0.09, 0], [0.09, L / TILE], [0.08, L / TILE]];
      const w = 0.058;
      this.roof.quad([[x - w, lo[0], lo[1]], [x, lo[0] + ny, lo[1] + nz], [x, hi[0] + ny, hi[1] + nz], [x - w, hi[0], hi[1]]], u, [tone], [1.0, 1.0, 1.18, 1.18]);
      this.roof.quad([[x, lo[0] + ny, lo[1] + nz], [x + w, lo[0], lo[1]], [x + w, hi[0], hi[1]], [x, hi[0] + ny, hi[1] + nz]], u, [tone], [1.0, 1.0, 1.18, 1.18]);
      this.roof.box(x, lo[0] - 0.005, lo[1] + 0.012, 0.115, 0.115, 0.03, { color: tone, noBottom: true });
    }
  }
  // 屋脊：疊兩層，兩頭有鬼瓦
  ridge(w: number, y: number, z: number, tone: string): void {
    this.roof.box(0, y + 0.06, z, w, 0.18, 0.3, { color: tone, ao: 0.8 });
    this.roof.box(0, y + 0.19, z, w + 0.06, 0.1, 0.2, { color: tone });
    for (const s of [-1, 1]) { this.roof.box((s * w) / 2, y + 0.16, z, 0.14, 0.44, 0.4, { color: tone, ao: 0.8 }); this.roof.box((s * w) / 2, y + 0.42, z, 0.12, 0.14, 0.16, { color: tone }); }
  }
  // 暖簾：分成幾片，各自飄
  noren(x: number, y: number, z: number, w: number, h: number, kind: number, panels = 4): void {
    const [u0, v1] = [(kind % 2) / 2, 1 - (Math.floor(kind / 2) * 44) / 256];
    this.wood.box(x, y + 0.02, z, w + 0.22, 0.045, 0.045, { color: '#8a6a44', along: true });
    const ROWS = 4;
    for (let p = 0; p < panels; p += 1) for (let q = 0; q < ROWS; q += 1) {
      const [a, b] = [p / panels + 0.006, (p + 1) / panels - 0.006];
      const [t0, t1] = [q / ROWS, (q + 1) / ROWS];
      const X = (k: number) => x - w / 2 + k * w;
      const U = (k: number) => u0 + k * 0.5;
      const V = (t: number) => v1 - (t * 43.5) / 256;
      this.cloth.quad([[X(a), y - t1 * h, z], [X(b), y - t1 * h, z], [X(b), y - t0 * h, z], [X(a), y - t0 * h, z]], [[U(a), V(t1)], [U(b), V(t1)], [U(b), V(t0)], [U(a), V(t0)]], ['#ffffff'], [1]);
      const k = 1 + ((p * 7) % 3) * 0.12;
      this.sway.push(t1 * t1 * k, t1 * t1 * k, t0 * t0 * k, t0 * t0 * k);
    }
  }
  // 直立的旗子：竹竿、布從竿子往外飄
  flag(x: number, z: number, kind: number, y0 = 0, H = 2.5): void {
    this.wood.cyl(x, y0, z, 0.02, 0.018, H, 6, '#9a8250');
    this.wood.box(x + 0.22, y0 + H - 0.05, z, 0.5, 0.022, 0.022, { color: '#9a8250' });
    this.stone.box(x, y0 + 0.05, z, 0.34, 0.12, 0.34, { color: '#7c776e', ao: 0.7 });
    const [w, h] = [0.44, 1.5];
    const [NX, NY] = [2, 5];
    for (let i = 0; i < NX; i += 1) for (let j = 0; j < NY; j += 1) {
      const P = (a: number, b: number): V3 => [x + 0.02 + a * w, y0 + H - 0.07 - b * h, z];
      const T = (a: number, b: number): UV => [(kind + 0.01 + a * 0.98) / 8, (80 - b * 79.5) / 256];
      const W = (a: number, b: number) => a * (0.35 + b * 1.2);
      const [a0, a1, b0, b1] = [i / NX, (i + 1) / NX, j / NY, (j + 1) / NY];
      this.cloth.quad([P(a0, b1), P(a1, b1), P(a1, b0), P(a0, b0)], [T(a0, b1), T(a1, b1), T(a1, b0), T(a0, b0)], ['#ffffff'], [1]);
      this.sway.push(W(a0, b1), W(a1, b1), W(a1, b0), W(a0, b0));
    }
  }
  // 紙燈籠：長圓形，y 是掛的地方
  paperLantern(x: number, y: number, z: number, k = 1, kind = 0): void {
    const R = [0.085, 0.142, 0.165, 0.165, 0.142, 0.085];
    const H = 0.092 * k;
    const y0 = y - 0.1 * k - H * 5;
    const N = 12;
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < N; i += 1) {
      const [a, b] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
      const p = (q: number, m: number): V3 => [x + Math.sin(q) * R[m]! * k, y0 + m * H, z + Math.cos(q) * R[m]! * k];
      const U = (q: number) => (kind + ((q / (Math.PI * 2)) % 1)) / 4;
      const u1 = U(b) <= U(a) ? (kind + 1) / 4 : U(b);
      this.lantern.quad([p(a, j), p(b, j), p(b, j + 1), p(a, j + 1)], [[U(a), j / 5], [u1, j / 5], [u1, (j + 1) / 5], [U(a), (j + 1) / 5]], ['#ffffff'], [1]);
    }
    this.wood.cyl(x, y - 0.115 * k, z, 0.09 * k, 0.08 * k, 0.035 * k, 8, DARK, 1, DARK);
    this.wood.cyl(x, y0 - 0.03 * k, z, 0.08 * k, 0.09 * k, 0.035 * k, 8, DARK);
    this.wood.box(x, y - 0.04, z, 0.012, 0.1 * k, 0.012, { color: DARK });
  }
  // 行燈：木框、四面和紙
  andon(x: number, y: number, z: number, h = 0.72, ry = 0): void {
    this.push(x, y, z, ry);
    const w = h * 0.42;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) this.wood.box((a * w) / 2, h / 2, (b * w) / 2, 0.035, h, 0.035, { color: DARK });
    for (const q of [0.12, h - 0.03]) for (const s of [-1, 1]) { this.wood.box(0, q, (s * w) / 2, w, 0.035, 0.035, { color: DARK }); this.wood.box((s * w) / 2, q, 0, 0.035, 0.035, w, { color: DARK }); }
    for (let k = 0; k < 4; k += 1) { this.push(0, 0, 0, (k * Math.PI) / 2); this.pane(0, h / 2 + 0.04, w / 2 - 0.01, w - 0.03, h - 0.16, 3, true); this.wood.box(0, h / 2 + 0.04, w / 2, 0.012, h - 0.16, 0.012, { color: DARK }); this.pop(); }
    this.wood.box(0, h + 0.01, 0, w + 0.08, 0.03, w + 0.08, { color: DARK });
    this.light(0, h * 0.7, w, 0.8);
    this.pop();
  }
  wideSign(x: number, y: number, z: number, w: number, i: number, rx = 0): void {
    const h = (w * 64) / 248;
    this.push(x, y, z, 0, rx);
    this.wood.box(0, 0, -0.035, w + 0.1, h + 0.1, 0.07, { color: '#3a281c' });
    this.sign.quad([[-w / 2, -h / 2, 0.006], [w / 2, -h / 2, 0.006], [w / 2, h / 2, 0.006], [-w / 2, h / 2, 0.006]], wideUv(i), ['#ffffff'], [1]);
    this.pop();
  }
  // 往路上伸出去的直招牌
  tallSign(x: number, y: number, z: number, h: number, i: number): void {
    const w = h / 3;
    this.wood.box(x, y, z + w / 2, 0.06, h + 0.05, w + 0.05, { color: '#3a281c' });
    this.roof.box(x, y + h / 2 + 0.05, z + w / 2, 0.2, 0.05, w + 0.16, { color: '#4a4e56' });
    const uv = tallUv(i);
    const [z0, z1] = [z, z + w];
    this.sign.quad([[x - 0.034, y - h / 2, z0], [x - 0.034, y - h / 2, z1], [x - 0.034, y + h / 2, z1], [x - 0.034, y + h / 2, z0]], uv, ['#ffffff'], [1]);
    this.sign.quad([[x + 0.034, y - h / 2, z1], [x + 0.034, y - h / 2, z0], [x + 0.034, y + h / 2, z0], [x + 0.034, y + h / 2, z1]], uv, ['#ffffff'], [1]);
  }
  // 犬矢來：從牆腳彎出來的竹片
  inuyarai(x: number, w: number, y0 = 0, z = 0.13, h = 0.78, out = 0.46): void {
    const n = Math.round(w / 0.062);
    const SEG = 5;
    const P = (t: number): [number, number] => [y0 + h * Math.cos((t * Math.PI) / 2), z + out * Math.sin((t * Math.PI) / 2) * (0.75 + 0.25 * t)];
    for (let i = 0; i < n; i += 1) {
      const a = x - w / 2 + (i / n) * w;
      const b = a + (w / n) * 0.86;
      const tone = ['#bfa26e', '#ad8f5c', '#cbb284', '#b69a66', '#9c8152'][(i * 7) % 5]!;
      for (let j = 0; j < SEG; j += 1) {
        const [y1, z1] = P(j / SEG);
        const [y2, z2] = P((j + 1) / SEG);
        this.wood.quad([[a, y2, z2], [b, y2, z2], [b, y1, z1], [a, y1, z1]], [[i * 0.07, (j + 1) * 0.12], [i * 0.07 + 0.05, (j + 1) * 0.12], [i * 0.07 + 0.05, j * 0.12], [i * 0.07, j * 0.12]], [tone], [j === SEG - 1 ? 0.62 : 0.95, j === SEG - 1 ? 0.62 : 0.95, 1, 1]);
      }
    }
    for (const t of [0.04, 0.42, 0.78]) { const [y, zz] = P(t); this.wood.box(x, y + 0.015, zz + 0.012, w, 0.045, 0.045, { color: '#8a6a38', along: true }); }
    for (const s of [-1, 1]) this.wood.box(x + (s * w) / 2, y0 + h * 0.42, z + out * 0.3, 0.05, h * 0.86, 0.05, { color: '#8a6a38' });
  }
  // 傘面：中心在 (0,0,0)、往下垂 drop；rings 由內到外的顏色。竹骨在下面
  canopy(R: number, drop: number, rings: readonly string[], n = 18): void {
    const K = rings.length;
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const p = (q: number, t: number): V3 => [Math.sin(q) * R * t, -drop * t ** 1.25, Math.cos(q) * R * t];
      for (let j = 0; j < K; j += 1) {
        const [t0, t1] = [j / K, (j + 1) / K];
        const s = i % 2 ? 1 : 0.93;
        this.paper.quad([p(a, t1), p(b, t1), p(b, t0 + 0.001), p(a, t0 + 0.001)], [[0, 0], [1, 0], [1, 1], [0, 1]], [rings[j]!], [s]);
      }
      const [q0, q1] = [p(a, 0.06), p(a, 1.015)];
      const e: V3 = [Math.cos(a) * 0.012, 0, -Math.sin(a) * 0.012];
      this.wood.quad([[q1[0] - e[0], q1[1] - 0.012, q1[2] - e[2]], [q0[0] - e[0], q0[1] - 0.012, q0[2] - e[2]], [q0[0] + e[0], q0[1] - 0.012, q0[2] + e[2]], [q1[0] + e[0], q1[1] - 0.012, q1[2] + e[2]]], [[0, 0], [0, 1], [0.1, 1], [0.1, 0]], ['#d8bd84'], [0.9]);
    }
    this.wood.cyl(0, -0.03, 0, 0.05, 0.03, 0.1, 8, DARK, 1, DARK);
  }
  // 野點傘：立在地上的大紅傘
  nodate(x: number, z: number, y0 = 0, R = 1.35, H = 2.55): void {
    this.push(x, y0, z, 0.2);
    this.wood.cyl(0, 0, 0, 0.035, 0.03, H, 8, '#3a2018');
    this.stone.cyl(0, 0, 0, 0.3, 0.24, 0.16, 10, '#8f8a80', 0.7, '#a39d92');
    this.push(0, H, 0, 0, 0.05);
    this.canopy(R, 0.42, ['#a81f1a', '#c8281f', '#d2332a', '#c8281f', '#e8dcc4'], 24);
    this.pop();
    this.pop();
  }
  // 鋪紅毛氈的長凳（床几）：面朝 +z，坐兩個人；椅面 y0 + 0.49
  redBench(y0 = 0): void {
    this.wood.box(0, y0 + 0.4, 0, 1.96, 0.09, 0.78, { color: '#7a5236', along: true });
    this.paper.box(0, y0 + 0.468, 0, 1.7, 0.044, 0.82, { color: '#c62a22' });
    for (const s of [-1, 1]) {
      this.paper.box(0, y0 + 0.37, s * 0.408, 1.7, 0.2, 0.012, { color: '#ad211b' });
      for (const z of [-0.3, 0.3]) this.wood.box(s * 0.84, y0 + 0.18, z, 0.08, 0.38, 0.08, { color: '#5a3a26', ao: 0.7 });
      this.wood.box(s * 0.84, y0 + 0.14, 0, 0.06, 0.06, 0.6, { color: '#5a3a26' });
    }
    // 中間的托盤：抹茶碗、一串糰子
    this.wood.box(0, y0 + 0.503, 0.1, 0.3, 0.02, 0.24, { color: '#2a1512' });
    this.stone.cyl(-0.06, y0 + 0.51, 0.1, 0.035, 0.055, 0.06, 9, '#5a5248', 1, '#7fa045');
    for (let i = 0; i < 3; i += 1) this.plaster.box(0.08, y0 + 0.53, 0.04 + i * 0.05, 0.045, 0.045, 0.045, { color: ['#f0a8b0', '#f6f0e2', '#9cbc6a'][i]! });
  }
}

// ── 一間町家 ──
export type Bay = 'koshi' | 'door' | 'shop' | 'wall';
export interface MachiyaOpts {
  w: number;
  depth: number;
  floors?: 1 | 2;
  wood: string;
  wall: string;
  tone: string;
  // 一樓由左到右
  bays: readonly Bay[];
  // 二樓：蟲籠窗、格子窗、障子加欄杆、垂著竹簾
  upper?: 'mushiko' | 'koshi' | 'shoji' | 'sudare';
  noren?: number;
  inuyarai?: boolean;
  board?: number;
  boardW?: number;
  // 屋簷下掛幾顆燈籠、哪一種
  lanterns?: number;
  lanternKind?: number;
  goods?: 'wagashi' | 'matcha' | 'pottery' | 'umbrella' | 'fan';
  // 路面比地板高多少（坡道）
  ground?: (x: number) => number;
  // 兩側的牆看得到就畫柱子
  sides?: boolean;
  seed: number;
}
const PITCH = 0.46;
export const F1 = 2.72;
export function machiya(k: Machi, o: MachiyaOpts): { H: number } {
  let seed = o.seed * 7919 + 13;
  const r = () => { seed = (seed * 16807) % 2147483647; return (seed % 100000) / 100000; };
  const { w: W, depth: D, wood, wall, tone } = o;
  const up = o.upper ?? 'mushiko';
  const H = (o.floors ?? 2) === 1 ? F1 + 0.3 : F1 + (up === 'mushiko' ? 1.75 : 2.15);
  const gnd = o.ground ?? (() => 0);
  const c = new Color(wood);
  const dark = `#${c.clone().multiplyScalar(0.62).getHexString()}`;
  k.stone.box(0, -1.98, -D / 2, W + 0.04, 4.02, D + 0.1, { color: '#8f897e', ao: 0.55, noBottom: true });
  k.plaster.box(0, H / 2, -D / 2, W, H, D, { color: wall, ao: 0.78, noBottom: true });

  // 一樓
  const bw = W / o.bays.length;
  for (let i = 0; i <= o.bays.length; i += 1) k.wood.box(-W / 2 + i * bw + (i === 0 ? 0.06 : i === o.bays.length ? -0.06 : 0), F1 / 2, 0.05, 0.13, F1, 0.17, { color: dark, ao: 0.75 });
  k.wood.box(0, 2.3, 0.06, W, 0.13, 0.17, { color: dark, along: true });
  k.wood.box(0, F1 - 0.06, 0.05, W, 0.12, 0.15, { color: dark, along: true });
  k.wood.box(0, 0.06, 0.06, W, 0.16, 0.18, { color: dark, along: true, ao: 0.6 });
  o.bays.forEach((kind, i) => {
    const x = -W / 2 + (i + 0.5) * bw;
    const g = Math.max(0, gnd(x));
    const inner = bw - 0.15;
    if (kind === 'koshi') {
      k.wood.box(x, 0.36, 0.045, inner, 0.6, 0.06, { color: wood, ao: 0.7 });
      k.pane(x, 1.45, 0.012, inner, 1.6, 3);
      const n = Math.round(inner / 0.105);
      for (let q = 0; q < n; q += 1) k.wood.box(x - inner / 2 + ((q + 0.5) / n) * inner, 1.45, 0.09, q % 4 === 1 ? 0.05 : 0.032, 1.6, 0.05, { color: q % 4 === 1 ? dark : wood, noBottom: true });
      for (const y of [0.68, 1.12, 1.78]) k.wood.box(x, y, 0.1, inner, 0.045, 0.045, { color: dark, along: true });
      if (o.inuyarai) k.inuyarai(x, inner - 0.05, Math.min(gnd(x - bw / 2), gnd(x + bw / 2), 0.2) - 0.02 + 0.06);
    } else if (kind === 'wall') {
      for (let q = 0; q < Math.round(inner / 0.2); q += 1) k.wood.box(x - inner / 2 + (q + 0.5) * (inner / Math.round(inner / 0.2)), 0.55, 0.035, inner / Math.round(inner / 0.2) - 0.012, 0.98, 0.05, { color: q % 3 ? wood : dark, ao: 0.7 });
      k.wood.box(x, 1.07, 0.05, inner, 0.06, 0.09, { color: dark, along: true });
      if (r() < 0.6) {
        k.pane(x, 1.66, 0.012, inner * 0.55, 0.62, 0);
        for (const s of [-1, 1]) { k.wood.box(x, 1.66 + s * 0.34, 0.04, inner * 0.55 + 0.12, 0.06, 0.09, { color: dark }); k.wood.box(x + s * inner * 0.29, 1.66, 0.04, 0.06, 0.7, 0.09, { color: dark }); }
      }
      if (o.inuyarai) k.inuyarai(x, inner - 0.05, Math.min(gnd(x - bw / 2), gnd(x + bw / 2), 0.2) + 0.04);
    } else {
      const shop = kind === 'shop';
      k.pane(x, 1.2, 0.012, inner, 2.1, shop ? 2 : r() < 0.35 ? 1 : 0);
      if (!shop) {
        // 拉門：兩片、細木格
        for (const s of [-1, 1]) for (const e of [0.06, 0.94]) k.wood.box(x + s * (inner / 2) * e, 1.2, 0.05, 0.065, 2.1, 0.06, { color: wood });
        for (const y of [0.2, 0.62, 2.2]) k.wood.box(x, y, 0.05, inner, 0.07, 0.055, { color: wood, along: true });
      } else {
        // 開著的店面：木台子上排滿東西
        for (const s of [-1, 1]) k.wood.box(x + (s * inner) / 2, 1.2, 0.05, 0.07, 2.1, 0.07, { color: wood });
        const y0 = g + 0.62;
        k.wood.box(x, y0, 0.36, inner - 0.12, 0.06, 0.56, { color: '#8a6040', along: true });
        k.wood.box(x, y0 - 0.32, 0.34, inner - 0.2, 0.58, 0.46, { color: wood, ao: 0.6 });
        goods(k, o.goods ?? 'wagashi', x, y0 + 0.03, 0.36, inner - 0.25, r);
        k.light(x, 1.9, 0.8, 0.95);
      }
      if (o.noren !== undefined) k.noren(x, 2.24, shop ? 0.2 : 0.17, inner - 0.06, shop ? 0.42 : 0.74, o.noren, inner > 1.7 ? 4 : 3);
      if (!shop) { k.stone.box(x, g + 0.03, 0.42, inner, 0.16, 0.5, { color: '#a59f93', ao: 0.7 }); k.light(x, 1.8, 0.7, 0.55); }
    }
    // 門楣上面的小格子
    if (kind !== 'wall') for (let q = 0; q < Math.round(inner / 0.16); q += 1) k.wood.box(x - inner / 2 + (q + 0.5) * (inner / Math.round(inner / 0.16)), 2.49, 0.03, 0.03, 0.26, 0.04, { color: wood, noBottom: true });
  });
  // 一樓的瓦簷（庇）、下面的椽
  const [ea, eb] = [2.52, F1 + 0.32];
  k.tiles(-W / 2 - 0.06, W / 2 + 0.06, [ea, 0.98], [eb, 0], tone, { wood: dark });
  const slant = Math.atan2(eb - ea, 0.98);
  const raf = Math.round(W / 0.42);
  for (let i = 0; i <= raf; i += 1) { k.push(-W / 2 + 0.06 + (i / raf) * (W - 0.12), (ea + eb) / 2 - 0.14, 0.47, 0, slant); k.wood.box(0, 0, 0, 0.05, 0.06, 1.02, { color: wood, ao: 0.8 }); k.pop(); }
  k.wood.box(0, ea - 0.1, 0.86, W, 0.07, 0.07, { color: dark, along: true });

  // 二樓
  if (H > F1 + 1) {
    const y0 = eb + 0.04;
    const h2 = H - y0;
    for (const s of [-1, 1]) k.wood.box(s * (W / 2 - 0.06), y0 + h2 / 2, 0.03, 0.12, h2, 0.1, { color: dark });
    k.wood.box(0, y0 + 0.05, 0.03, W, 0.1, 0.1, { color: dark, along: true });
    k.wood.box(0, H - 0.1, 0.03, W, 0.14, 0.12, { color: dark, along: true });
    const n = Math.max(1, Math.round(W / 2.3));
    const step = (W - 0.3) / n;
    for (let i = 0; i < n; i += 1) {
      const x = -W / 2 + 0.15 + (i + 0.5) * step;
      if (up === 'mushiko') {
        const ww = step - 0.5;
        const hh = h2 - 0.62;
        const cy = y0 + 0.12 + hh / 2 + 0.1;
        k.pane(x, cy, 0.012, ww, hh, 3);
        const q = Math.round(ww / 0.17);
        for (let j = 0; j <= q; j += 1) k.plaster.box(x - ww / 2 + (j / q) * ww, cy, 0.032, 0.064, hh, 0.045, { color: wall, noBottom: true });
        for (const s of [-1, 1]) k.plaster.box(x, cy + s * (hh / 2 + 0.05), 0.055, ww + 0.2, 0.12, 0.11, { color: wall });
      } else {
        const ww = step - 0.24;
        const hh = h2 - 0.52;
        const cy = y0 + 0.16 + hh / 2;
        const lit = r();
        k.pane(x, cy, 0.012, ww, hh, up === 'koshi' ? 3 : lit < 0.3 ? 1 : 0);
        for (const s of [-1, 1]) { k.wood.box(x, cy + s * (hh / 2 + 0.03), 0.05, ww + 0.14, 0.07, 0.1, { color: dark, along: true }); k.wood.box(x + s * (ww / 2 + 0.03), cy, 0.05, 0.07, hh, 0.1, { color: dark }); }
        if (up === 'koshi') { const q = Math.round(ww / 0.12); for (let j = 0; j < q; j += 1) k.wood.box(x - ww / 2 + ((j + 0.5) / q) * ww, cy, 0.075, 0.034, hh, 0.045, { color: wood, noBottom: true }); }
        if (up === 'shoji') {
          for (const y of [0.12, 0.44]) k.wood.box(x, cy - hh / 2 + y, 0.3, ww + 0.2, 0.045, 0.045, { color: dark, along: true });
          k.wood.box(x, cy - hh / 2 - 0.02, 0.18, ww + 0.2, 0.05, 0.3, { color: dark, along: true });
          const q = Math.round(ww / 0.26);
          for (let j = 0; j <= q; j += 1) k.wood.box(x - ww / 2 + (j / q) * ww, cy - hh / 2 + 0.2, 0.3, 0.03, 0.44, 0.03, { color: wood, noBottom: true });
        }
        if (up === 'sudare') {
          const drop = hh * (0.55 + r() * 0.3);
          k.wood.box(x, cy + hh / 2 - drop / 2 + 0.04, 0.2, ww, drop, 0.02, { color: '#cbb07a', along: true });
          for (const y of [0, 0.5, 1]) k.wood.box(x, cy + hh / 2 + 0.04 - y * drop, 0.215, ww + 0.04, 0.035, 0.02, { color: '#7a5a34', along: true });
        }
      }
    }
  }

  // 大屋頂：屋脊跟街道平行
  const over = 0.72;
  const zr = -D / 2;
  const top = H + (D / 2) * PITCH + 0.04;
  const lo: [number, number] = [top - (D / 2 + over) * PITCH, over];
  k.tiles(-W / 2 - 0.12, W / 2 + 0.12, lo, [top, zr], tone, { wood: dark });
  for (let i = 0; i <= raf; i += 1) { k.push(-W / 2 + 0.06 + (i / raf) * (W - 0.12), lo[0] + 0.02, over - 0.42, 0, Math.atan(PITCH)); k.wood.box(0, 0, 0, 0.05, 0.07, 0.95, { color: wood }); k.pop(); }
  k.push(0, 0, -D, Math.PI);
  k.tiles(-W / 2 - 0.12, W / 2 + 0.12, lo, [top, zr], tone, { wood: dark });
  k.pop();
  k.ridge(W + 0.2, top, zr, tone);
  for (const s of [-1, 1]) {
    const x = (s * W) / 2;
    const p: [V3, V3, V3, V3] = s > 0 ? [[x, H - 0.05, 0], [x, H - 0.05, -D], [x, top - 0.08, zr], [x, top - 0.08, zr]] : [[x, H - 0.05, -D], [x, H - 0.05, 0], [x, top - 0.08, zr], [x, top - 0.08, zr]];
    k.plaster.quad(p, [[0, 0], [D * 0.5, 0], [D * 0.25, 1], [D * 0.25, 1]], [wall], [0.9]);
    if (o.sides) {
      for (let q = 0; q <= 3; q += 1) k.wood.box(x + s * 0.02, H / 2, -0.08 - (q / 3) * (D - 0.16), 0.08, H, 0.13, { color: dark });
      for (const y of [1.05, F1, H - 0.1]) k.wood.box(x + s * 0.02, y, zr, 0.07, 0.12, D, { color: dark });
      for (let q = 0; q < Math.round(D / 0.24); q += 1) k.wood.box(x + s * 0.012, 0.52, -0.12 - q * 0.24, 0.05, 1, 0.22, { color: q % 3 ? wood : dark, ao: 0.7 });
    }
  }
  if (o.board !== undefined) k.wideSign(0, eb + 0.34, 0.42, o.boardW ?? Math.min(2.5, W * 0.45), o.board, -0.1);
  const ln = o.lanterns ?? 0;
  for (let i = 0; i < ln; i += 1) {
    const x = ln === 1 ? -W / 2 + bw * (o.bays.indexOf('door') + 1) : -W / 2 + 0.5 + (i / (ln - 1)) * (W - 1);
    k.paperLantern(x, ea - 0.1, 0.8, 0.95, o.lanternKind ?? 0);
    if (i % 2 === 0) k.light(x, ea - 0.45, 1.05, 0.85);
  }
  return { H };
}

// 店門口台子上的東西
function goods(k: Machi, kind: NonNullable<MachiyaOpts['goods']>, x: number, y: number, z: number, w: number, r: () => number): void {
  if (kind === 'umbrella') {
    const n = Math.floor(w / 0.3);
    for (let i = 0; i < n; i += 1) { const c = pick(['#b8322a', '#5a3a7a', '#e6d8b8', '#27485a', '#d88a3a'], r()); k.push(x - w / 2 + (i + 0.5) * (w / n), y, z, r() * 6, 0.1); k.paper.cyl(0, 0.05, 0, 0.02, 0.05, 0.62, 7, c); k.wood.cyl(0, 0.66, 0, 0.014, 0.014, 0.12, 5, '#3a2018'); k.pop(); }
    return;
  }
  const n = Math.floor(w / (kind === 'pottery' ? 0.24 : 0.3));
  for (let i = 0; i < n; i += 1) for (const row of [0, 1]) {
    const gx = x - w / 2 + (i + 0.5) * (w / n);
    const gz = z + (row ? -0.13 : 0.13);
    const gy = y + row * 0.12;
    if (row) k.wood.box(gx, y + 0.05, gz, w / n, 0.12, 0.24, { color: '#7a5236' });
    if (kind === 'pottery') {
      const c = pick(['#7a94a8', '#e8e0cc', '#4a5a6a', '#a8683c', '#6a8a6a', '#3a3430', '#c8b088'], r());
      const s = 0.8 + r() * 0.5;
      if (r() < 0.4) { k.stone.cyl(gx, gy, gz, 0.05 * s, 0.075 * s, 0.1 * s, 9, c, 0.8); k.stone.cyl(gx, gy + 0.1 * s, gz, 0.075 * s, 0.035 * s, 0.07 * s, 9, c, 1, c); } else k.stone.cyl(gx, gy, gz, 0.045 * s, 0.09 * s, 0.075 * s, 10, c, 0.8, '#4a3c30');
    } else if (kind === 'matcha') {
      const c = pick(['#3f6a3a', '#6f9a48', '#2f4a30', '#c8a24a'], r());
      k.stone.cyl(gx, gy, gz, 0.065, 0.065, 0.13, 9, c, 0.9, '#d8c48a');
    } else if (kind === 'fan') {
      const c = pick(['#d8584a', '#e8c25a', '#5a7aa0', '#8a5a9a', '#f0e6d0'], r());
      k.push(gx, gy + 0.01, gz, 0, -0.35);
      for (let q = 0; q < 6; q += 1) { const [a, b] = [-1 + q / 3, -1 + (q + 1) / 3]; k.paper.quad([[Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0], [Math.sin(b) * 0.05, Math.cos(b) * 0.05, 0], [Math.sin(b) * 0.17, Math.cos(b) * 0.17, 0], [Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [q % 2 ? 1 : 0.88]); }
      k.pop();
    } else {
      k.wood.box(gx, gy + 0.02, gz, 0.24, 0.04, 0.2, { color: '#4a2a1c' });
      for (let q = 0; q < 6; q += 1) k.plaster.box(gx - 0.07 + (q % 3) * 0.07, gy + 0.06, gz - 0.04 + Math.floor(q / 3) * 0.08, 0.05, 0.045, 0.05, { color: pick(['#f2a8b4', '#f8f0e0', '#9cbc6a', '#e8b84a', '#c8785a'], r()) });
    }
  }
}

// 遠一點的房子：牆、瓦屋頂、幾扇窗（省面數）
export function plainHouse(k: Machi, w: number, d: number, floors: number, wall: string, tone: string, r: () => number): void {
  const H = floors * 2.45;
  const top = H + (d / 2) * PITCH;
  k.plaster.box(0, H / 2 - 1, -d / 2, w, H + 2, d, { color: wall, ao: 0.7, noBottom: true });
  for (const back of [0, 1]) {
    k.push(0, 0, back ? -d : 0, back ? Math.PI : 0);
    k.tiles(-w / 2 - 0.25, w / 2 + 0.25, [top - (d / 2 + 0.55) * PITCH, 0.55], [top, -d / 2], tone, { ribs: false });
    for (let f = 0; f < floors; f += 1) {
      const n = Math.floor(w / 1.9);
      for (let i = 0; i < n; i += 1) if (r() < 0.6) {
        const x = -w / 2 + (i + 0.5) * (w / n);
        k.pane(x, 1.35 + f * 2.45, 0.02, 1.15, 1.05, r() < 0.5 ? 0 : 3);
        for (const s of [-1, 1]) k.wood.box(x, 1.35 + f * 2.45 + s * 0.56, 0.04, 1.3, 0.09, 0.1, { color: '#4a3324' });
        for (let q = -2; q <= 2; q += 1) k.wood.box(x + q * 0.27, 1.35 + f * 2.45, 0.04, 0.05, 1.05, 0.06, { color: '#4a3324', noBottom: true });
      }
    }
    if (floors > 1) k.tiles(-w / 2 - 0.05, w / 2 + 0.05, [2.35, 0.7], [2.68, 0], tone, { ribs: false });
    k.pop();
  }
  k.ridge(w + 0.4, top, -d / 2, tone);
  for (const s of [-1, 1]) {
    const x = (s * w) / 2;
    const p: [V3, V3, V3, V3] = s > 0 ? [[x, H - 0.05, 0], [x, H - 0.05, -d], [x, top - 0.08, -d / 2], [x, top - 0.08, -d / 2]] : [[x, H - 0.05, -d], [x, H - 0.05, 0], [x, top - 0.08, -d / 2], [x, top - 0.08, -d / 2]];
    k.plaster.quad(p, [[0, 0], [d * 0.5, 0], [d * 0.25, 1], [d * 0.25, 1]], [wall], [0.92]);
    for (const y of [0.9, 2.45, H - 0.08]) if (y < H) k.wood.box(x, y, -d / 2, 0.08, 0.12, d, { color: '#4a3324' });
    for (const q of [0.02, 0.35, 0.65, 0.98]) k.wood.box(x, H / 2, -d * q, 0.08, H, 0.13, { color: '#4a3324' });
    k.push(x, 0, -d / 2, (s * Math.PI) / 2);
    for (let f = 0; f < floors; f += 1) k.pane(0, 1.65 + f * 2.45, 0.03, d * 0.24, 0.9, 0);
    k.pop();
  }
}

// 土塀：石頭牆腳、灰泥牆、上面一排瓦；長 len，中心在原點，兩面都看得到
export function gardenWall(k: Machi, len: number, wall: string, tone: string, h = 1.75): void {
  k.stone.box(0, -0.72, 0, len, 1.9, 0.5, { color: '#8f897e', ao: 0.5, noBottom: true });
  k.plaster.box(0, 0.2 + h / 2, 0, len - 0.04, h, 0.36, { color: wall, ao: 0.8 });
  const n = Math.max(1, Math.round(len / 1.9));
  for (let i = 0; i <= n; i += 1) k.wood.box(-len / 2 + 0.05 + (i / n) * (len - 0.1), 0.2 + h / 2, 0, 0.12, h, 0.42, { color: '#4a3324' });
  k.wood.box(0, 0.2 + h, 0, len, 0.1, 0.46, { color: '#4a3324', along: true });
  for (const s of [0, 1]) { k.push(0, 0, 0, s * Math.PI); k.tiles(-len / 2, len / 2, [h + 0.24, 0.42], [h + 0.5, 0], tone, { thick: 0.06 }); k.pop(); }
  k.roof.box(0, h + 0.54, 0, len, 0.12, 0.16, { color: tone });
}

// ── 放進場景 ──
export interface MachiTextures { sign: Texture; cloth: Texture; lantern: Texture }
// 回傳換日夜的函式
export function addMachi(kit: Kit, k: Machi, tex: MachiTextures): (night: boolean) => void {
  const { keep, add, building, lambert, time } = kit;
  add(k.wood.build(), building(woodTexture()));
  add(k.plaster.build(), building(plasterTexture()));
  add(k.stone.build(), building(stoneTexture()));
  add(k.roof.build(), building(kawaraTexture()));
  const glass = keep(new MeshBasicMaterial({ map: keep(paneTexture()) }));
  add(k.glass.build(), glass, false, false);
  const inner = keep(new MeshBasicMaterial({ map: glass.map }));
  if (!k.inner.empty) add(k.inner.build(), inner, false, false);
  const sign = lambert(tex.sign, { emissive: new Color('#ffffff'), emissiveMap: tex.sign });
  if (!k.sign.empty) add(k.sign.build(), sign, false);
  const paper = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: new Color('#e02c1c') }));
  if (!k.paper.empty) add(k.paper.build(), paper);
  const wave = (m: MeshLambertMaterial, code: string, head: string) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = `uniform float uTime;${head}\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`);
    };
    m.customProgramCacheKey = () => code;
  };
  let cloth: MeshLambertMaterial | null = null;
  if (!k.cloth.empty) {
    cloth = lambert(tex.cloth, { side: DoubleSide, emissive: new Color('#ffb070'), emissiveMap: tex.cloth });
    wave(cloth, 'float gust = 0.55 + 0.45 * sin(uTime * 0.35 + position.z * 0.12); transformed += normal * (0.45 + sin(uTime * 1.9 + position.x * 1.5 + position.z * 1.2 + position.y * 1.6) * 0.75 + sin(uTime * 3.7 + position.x * 3.1 + position.z * 2.7) * 0.3) * aSway * gust * 0.11;', 'attribute float aSway;');
    const g = k.cloth.build();
    g.setAttribute('aSway', new Float32BufferAttribute(k.sway, 1));
    add(g, cloth, false).frustumCulled = false;
  }
  const lantern = lambert(tex.lantern, { emissive: new Color('#ffc480'), emissiveMap: tex.lantern });
  wave(lantern, 'transformed.x += sin(uTime * 1.3 + position.z * 1.1 + position.x * .4) * .016; transformed.z += cos(uTime * 1.1 + position.x * 1.3) * .013;', '');
  if (!k.lantern.empty) add(k.lantern.build(), lantern, false);
  return (night) => {
    if (night) glass.color.setRGB(1.3, 0.88, 0.5); else glass.color.set('#97999a');
    if (night) inner.color.setRGB(1.3, 0.88, 0.5); else inner.color.set('#4b4238');
    sign.emissiveIntensity = night ? 0.32 : 0.06;
    lantern.emissiveIntensity = night ? 1.05 : 0.12;
    if (cloth) cloth.emissiveIntensity = night ? 0.2 : 0.03;
    paper.emissiveIntensity = night ? 0.1 : 0;
  };
}
