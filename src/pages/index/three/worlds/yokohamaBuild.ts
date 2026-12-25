// 橫濱港未來的造型：貼圖、紅磚倉庫、餐車、石椅、欄杆、瓦斯燈、銀杏、水之守護神、肉包蒸籠攤、老飯店、中華料理、善鄰門、冰川丸、遊覽船、
// 對岸的地標大廈、皇后廣場、帆船形飯店、海灣大橋。顏色、招牌文字都照 2D 的 yokohamaArt.ts，不用真的店名。
import { Matrix4, Vector3, type Color, type MeshLambertMaterial, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Lamp } from '../build';
import { hull } from '../canal';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';

export type V3 = [number, number, number];
type UV = [number, number][];
const UV1: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const STONE = { hi: '#efe7d8', base: '#ddd2bd', mid: '#c4b8a2', dark: '#9a948a' };
const IRON = '#2c3532';
const VERMILION = '#c8242a';
const JADE = '#2a7a62';
const JADE_DARK = '#1d5a48';
const GOLD = '#e0b03a';
const GOLD_LIGHT = '#f8dc78';
const WARM = '#ffd08a';

// ═══════════════ 貼圖 ═══════════════
export const brickTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a88674', 0, 0, 64, 64);
  for (let y = 0; y < 8; y += 1) for (let x = -1; x < 5; x += 1) {
    const x0 = x * 16 + (y % 2 ? 8 : 0) + 1;
    px(c, pick(['#c0604a', '#b0503a', '#ca6c54', '#a34834', '#b9583f', '#944030', '#c4654c'], r()), x0, y * 8 + 1, 15, 7);
    px(c, 'rgba(255,225,200,0.16)', x0, y * 8 + 1, 15, 1);
  }
  for (let i = 0; i < 150; i += 1) px(c, pick(['rgba(255,220,190,0.16)', 'rgba(40,12,6,0.18)'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 1911));
// 廣場、步道：大塊石板，深淺差一點
const slabs = (seed: number, tones: readonly string[], joint: string, rows: number, wide: number) => (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, joint, 0, 0, 128, 128);
  const h = 128 / rows;
  for (let row = 0; row < rows; row += 1) for (let k = -1; k < 128 / wide; k += 1) {
    const x = k * wide + (row % 2) * (wide / 2);
    px(c, pick(tones, r()), x, row * h, wide - 1, h - 1);
    px(c, 'rgba(255,255,255,0.2)', x, row * h, wide - 1, 1);
    for (let i = 0; i < 5; i += 1) px(c, pick(['rgba(255,255,255,0.16)', 'rgba(70,60,50,0.12)'], r()), x + Math.floor(r() * (wide - 4)), row * h + Math.floor(r() * (h - 2)), 1 + Math.floor(r() * 3), 1);
  }
}, seed));
export const plazaTexture = slabs(3, ['#cfc4b2', '#c4b8a4', '#d8cebd', '#c9bca6', '#d2c5b0', '#bfae9a'], '#a3967f', 8, 32);
export const promTexture = slabs(7, ['#d9cdb9', '#cfc0aa', '#e2d6c4', '#d4b8a4', '#d8cab4', '#c8b9a2'], '#a89a84', 16, 16);
export const roadTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#6d7078', 0, 0, 64, 64);
  for (let i = 0; i < 800; i += 1) px(c, pick(['#656870', '#767981', '#5f626a', '#7d8088'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
}, 9));
export const lawnTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#7fa858', 0, 0, 128, 128);
  for (let i = 0; i < 2600; i += 1) px(c, pick(['#719a4c', '#8db566', '#678e46', '#98be6e', '#7da254'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 1 + Math.floor(r() * 2));
  for (let i = 0; i < 26; i += 1) px(c, '#f2f0dc', Math.floor(r() * 128), Math.floor(r() * 128));
}, 63));
export const plasterTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f6f2ea', 0, 0, 64, 64);
  for (let y = 0; y < 64; y += 16) px(c, '#dcd4c6', 0, y, 64, 1);
  for (let i = 0; i < 90; i += 1) px(c, pick(['#ece6da', '#fffdf8', '#e6dfd2'], r()), Math.floor(r() * 60), Math.floor(r() * 64), 2 + Math.floor(r() * 6), 1);
}, 31));
export const slateTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) { px(c, pick(['#e2e4e8', '#d2d5da', '#eef0f2', '#d9dce1'], r()), x * 8, y * 8, 8, 8); px(c, '#a9adb5', x * 8 + 7, y * 8, 1, 8); px(c, '#9a9ea7', x * 8, y * 8 + 7, 8, 1); }
}, 5));
// 高樓的外牆：一格一扇窗（16×16 扇）；晚上另一張只有亮著的窗
export const towerTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f6f6f4', 0, 0, 64, 64);
  for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) { px(c, pick(['#8fa6b8', '#7e97ab', '#a3b7c6', '#88a0b4'], r()), x * 4 + 1, y * 4 + 1, 3, 2); if (r() < 0.16) px(c, '#d5e4ee', x * 4 + 1, y * 4 + 1, 2, 1); }
}, 12));
export const litTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#05070f', 0, 0, 64, 64);
  for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) if (r() < 0.55) px(c, pick(['#ffd98c', '#ffe6b4', '#ffc870', '#f2f4ff', '#ffdf9c'], r()), x * 4 + 1, y * 4 + 1, 3, 2);
}, 2002));
// 窗：0 拱窗、1 暗的、2 店面、3 餐廳、4 船的圓窗、5 整條玻璃
export const PANES = 6;
export const paneTexture = (night: boolean): Texture => tile(paint(32 * PANES, 48, (c, r) => {
  for (let k = 0; k < PANES; k += 1) {
    const x = k * 32;
    const lit = night && k !== 1;
    px(c, lit ? '#ffc56c' : night ? '#1f2a44' : '#41566a', x, 0, 32, 48);
    if (lit) { px(c, '#ffe2a2', x + 4, 10, 24, 22); px(c, '#f0a24e', x, 42, 32, 6); }
    if (!night) for (const [dx, dy, h] of [[4, 6, 13], [18, 20, 15], [8, 30, 9]] as const) { px(c, '#6f8ba0', x + dx, dy, 6, h); px(c, '#93b0c2', x + dx + 6, dy - 2, 2, h); }
    const bar = night ? '#8a4f28' : '#e8e0d0';
    if (k <= 1) { px(c, bar, x + 15, 0, 2, 48); for (const y of [12, 24, 36]) px(c, bar, x, y, 32, 1); }
    if (k === 2) {
      for (let j = 0; j < 6; j += 1) { px(c, pick(['#e8402e', '#f6c945', '#3b82f6', '#2bb673', '#f4ece0', '#ec6aa8'], r()), x + 3 + j * 5, 32 - (j % 3) * 3, 4, 8 + (j % 3) * 3); px(c, pick(['#c85a40', '#e0b040', '#5a9a88'], r()), x + 4 + j * 5, 17, 3, 5); }
      px(c, night ? '#8a5228' : '#b8a888', x, 40, 32, 2); px(c, night ? '#8a5228' : '#b8a888', x, 22, 32, 1); px(c, bar, x + 15, 0, 2, 48);
    }
    if (k === 3) { for (const dx of [5, 20]) { px(c, night ? '#a0522c' : '#2c3a48', x + dx, 27, 6, 15); px(c, night ? '#7a3a20' : '#24303c', x + dx + 1, 21, 4, 5); px(c, night ? '#fff4d0' : '#c8d4da', x + dx + 7, 32, 4, 2); } px(c, night ? '#ffffff' : '#9ab0bc', x + 15, 4, 2, 7); }
    if (k === 5) for (let y = 0; y < 48; y += 8) px(c, bar, x, y, 32, 1);
    if (k < 4) { const edge = night ? '#7a4524' : '#d8cfbd'; px(c, edge, x, 0, 1, 48); px(c, edge, x + 31, 0, 1, 48); px(c, edge, x, 46, 32, 2); }
  }
}, 61));
// 銀杏的葉子（接近白色，顏色照月份）
export const ginkgoTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 74; i += 1) {
    const [a, d] = [r() * 6.283, Math.sqrt(r()) * 13];
    const [x, y] = [Math.floor(16 + Math.cos(a) * d), Math.floor(16 + Math.sin(a) * d * 0.92)];
    const col = pick(['#b4b4ac', '#d0d0c6', '#e8e8de', '#ffffff'], Math.min(0.99, (i / 74) * 0.7 + r() * 0.3));
    px(c, col, x, y, 3, 1);
    px(c, col, x + 1, y + 1, 1, 1);
  }
}, 8));

// ── 招牌：[字, 底色, 字色, 框]，一排一個；直的招牌一個字一個字拿 ──
const SIGNS = [
  ['赤レンガ倉庫 2号館', '#2a2624', '#f2ece0', '#8a7a60'], ['赤レンガ倉庫 1号館', '#2a2624', '#f2ece0', '#8a7a60'], ['赤レンガ', '#ffffff', '#b5553f', '#c9ccd6'], ['肉まん・肉包', '#f6d23a', '#a8141a', '#c8242a'],
  ['HOTEL MINATO-NO-OKA', '#2f3a32', '#f0d27a', '#c8a040'], ['ホテル', '#2f5d46', '#f0d27a', '#c8a040'], ['中華料理', '#1f3a7a', '#f8dc78', '#e0b03a'], ['サンマーメン', '#1f3a7a', '#ffffff', '#1f3a7a'], ['生碼麵', '#f6d23a', '#a8141a', '#e0b03a'],
  ['中華街', '#1f3a7a', '#f8dc78', '#e0b03a'], ['親仁善鄰', '#1f3a7a', '#f8dc78', '#e0b03a'], ['氷川丸', '#1a1a1c', '#f4f2ec', '#1a1a1c'], ['HIKAWA MARU', '#1a1a1c', '#f4f2ec', '#1a1a1c'], ['COSMO CLOCK 21', '#1d2a4a', '#ffffff', '#c9d4e0'], ['山下公園', '#2f5d46', '#f8f4e8', '#e8e0cc'],
] as const;
export type SignName = (typeof SIGNS)[number][0];
export const signTexture = (): Texture => {
  const t = cutout(paint(320, 40 * SIGNS.length, (c) => {
    SIGNS.forEach(([name, bg, ink, edge], i) => {
      px(c, edge, 0, i * 40, 320, 40);
      px(c, bg, 3, i * 40 + 3, 314, 34);
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 28px "Noto Sans TC", "PingFang TC", "Hiragino Sans", sans-serif';
      if (/^[A-Z]/.test(name) || name.length > 8) c.fillText(name, 160, i * 40 + 21, 296);
      else { const gap = Math.min(64, 290 / name.length); [...name].forEach((ch, j) => c.fillText(ch, 160 + (j - (name.length - 1) / 2) * gap, i * 40 + 21)); }
    });
  }, 1));
  return t;
};

// ═══════════════ 一整組一起移動的網格 ═══════════════
export class Kitset {
  brick = new Geo(0.5);
  wall = new Geo(0.5);
  roof = new Geo(0.6);
  wood = new Geo(1.1);
  flat = new Geo();
  glass = new Geo();
  // 自己發光的：燈泡、燈籠、船的窗
  gem = new Geo();
  sign = new Geo();
  leaf = new Geo();
  bark = new Geo(0.5);
  tower = new Geo(0.018);
  all = [this.brick, this.wall, this.roof, this.wood, this.flat, this.glass, this.gem, this.sign, this.leaf, this.bark, this.tower];
  private base = new Matrix4();
  private tmp = new Matrix4();
  at(x: number, y: number, z: number, ry = 0): this { this.base.makeRotationY(ry).setPosition(x, y, z); this.home(); return this; }
  home(): void { for (const g of this.all) g.m.copy(this.base); }
  // 在目前這組裡面再移動、轉，畫完回到原本的位置
  in(x: number, y: number, z: number, ry: number, run: () => void): void {
    const was = this.base.clone();
    this.base.multiply(this.tmp.makeRotationY(ry).setPosition(x, y, z));
    this.home();
    run();
    this.base.copy(was);
    this.home();
  }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.base); }
  rod(a: V3, b: V3, r0: number, r1: number, color: string, g: Geo = this.flat): void { limb(g, this.world(...a), this.world(...b), r0, r1, color); this.home(); }
  pane(x: number, y: number, z: number, w: number, h: number, k: number, color = '#ffffff'): void {
    const [u0, u1] = [k / PANES + 0.002, (k + 1) / PANES - 0.002];
    this.glass.quad([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], [color], [1]);
  }
  label(name: SignName, x: number, y: number, z: number, w: number, h: number): void {
    const i = SIGNS.findIndex((s) => s[0] === name);
    const [v0, v1] = [1 - (i + 1) / SIGNS.length + 0.0006, 1 - i / SIGNS.length - 0.0006];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[0, v0], [1, v0], [1, v1], [0, v1]], ['#ffffff'], [1]);
  }
  // 直的招牌：從上往下一個字一格
  column(name: SignName, x: number, y: number, z: number, w: number): void {
    const i = SIGNS.findIndex((s) => s[0] === name);
    const n = name.length;
    const gap = Math.min(64, 290 / n);
    for (let j = 0; j < n; j += 1) {
      const u = (160 + (j - (n - 1) / 2) * gap) / 320;
      const [v0, v1] = [1 - (i * 40 + 37) / (40 * SIGNS.length), 1 - (i * 40 + 3) / (40 * SIGNS.length)];
      const y1 = y - j * w;
      this.sign.quad([[x - w / 2, y1 - w, z], [x + w / 2, y1 - w, z], [x + w / 2, y1, z], [x - w / 2, y1, z]], [[u - 17 / 320, v0], [u + 17 / 320, v0], [u + 17 / 320, v1], [u - 17 / 320, v1]], ['#ffffff'], [1]);
    }
  }
}
// 夜裡牆自己亮一點：越靠近地面越亮（引擎只點亮最近幾盞燈）
export function washed(m: MeshLambertMaterial, wash: { value: Color }, fall = 0.12): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uWash = wash;
    sh.vertexShader = `varying float vWashY;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWashY = (modelMatrix * vec4(position, 1.0)).y;');
    sh.fragmentShader = `uniform vec3 uWash;\nvarying float vWashY;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uWash * (.2 + .8 * exp(-max(0., vWashY) * ${fall.toFixed(3)}));`);
  };
  m.customProgramCacheKey = () => `${key}-yk-${fall}`;
  return m;
}
// 平的多邊形（凸的，逆時針或順時針都可以）：貼圖照世界座標鋪
export function floorPoly(g: Geo, pts: readonly (readonly [number, number])[], y: number, k: number, color = '#ffffff'): void {
  const uv = (p: readonly [number, number]): [number, number] => [p[0] * k, -p[1] * k];
  // 點的順序不拘：一律翻成朝上
  const area = pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]!; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
  const list = area > 0 ? [...pts].reverse() : pts;
  const [o] = list;
  for (let i = 1; i + 1 < list.length; i += 1) {
    const [a, b] = [list[i]!, list[i + 1]!];
    g.quad([[o![0], y, o![1]], [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, b[1]]], [uv(o!), uv(a), uv(b), uv(b)], [color], [1], [0, 1, 0], true);
  }
}
// 岸邊的石牆：沿著 a → b，陸地在左手邊；頂上一條石頭緣
export function seawall(t: Kitset, a: readonly [number, number], b: readonly [number, number], low: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  t.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
  t.wall.box(0, low / 2 - 0.08, 0.05, len, -low - 0.16, 0.3, { color: '#b3a68f', ao: 0.55 });
  t.wall.box(0, 0.01, -0.12, len + 0.1, 0.2, 0.62, { color: '#e4dac6', ao: 0.86 });
}

// ═══════════════ 拱、球、旋轉體 ═══════════════
const ARC = 6;
const arc = (w: number, spring: number, i: number): [number, number] => { const a = Math.PI * (1 - i / ARC); return [(Math.cos(a) * w) / 2, spring + (Math.sin(a) * w) / 2]; };
// 拱窗：玻璃＋石框（frame 是框的寬度，0 不畫）；x 中間、y 底
export function archWindow(t: Kitset, x: number, y: number, w: number, h: number, k: number, frame: number, color = STONE.hi): void {
  const spring = h - w / 2;
  const [u0, u1] = [k / PANES + 0.003, (k + 1) / PANES - 0.003];
  const U = (p: readonly [number, number]): [number, number] => [u0 + (p[0] / w + 0.5) * (u1 - u0), p[1] / h];
  const P = (p: readonly [number, number], z: number): V3 => [x + p[0], y + p[1], z];
  t.glass.quad([P([-w / 2, 0], 0.03), P([w / 2, 0], 0.03), P([w / 2, spring], 0.03), P([-w / 2, spring], 0.03)], [U([-w / 2, 0]), U([w / 2, 0]), U([w / 2, spring]), U([-w / 2, spring])], ['#ffffff'], [1]);
  for (let i = 0; i < ARC; i += 1) {
    const [a, b] = [arc(w, spring, i), arc(w, spring, i + 1)];
    t.glass.quad([P([0, spring], 0.03), P(b, 0.03), P(a, 0.03), P(a, 0.03)], [U([0, spring]), U(b), U(a), U(a)], ['#ffffff'], [1]);
    if (!frame) continue;
    const [c, d] = [arc(w + frame * 2, spring, i), arc(w + frame * 2, spring, i + 1)];
    t.wall.quad([P(a, 0.1), P(b, 0.1), P(d, 0.1), P(c, 0.1)], [[i * 0.2, 0], [i * 0.2 + 0.2, 0], [i * 0.2 + 0.2, 0.2], [i * 0.2, 0.2]], [color], [i % 2 ? 0.93 : 1.02]);
    t.wall.quad([P(c, 0.1), P(d, 0.1), P(d, 0), P(c, 0)], UV1, [color], [1]);
    t.wall.quad([P(a, 0), P(b, 0), P(b, 0.1), P(a, 0.1)], UV1, [color], [0.7]);
  }
  if (!frame) return;
  for (const s of [-1, 1]) t.wall.box(x + s * (w / 2 + frame / 2), y + spring / 2, 0.05, frame, spring, 0.1, { color, ao: 0.88, noBottom: true });
}
export function ball(g: Geo, x: number, y: number, z: number, r: number, color: string, ky = 1, n = 10, m = 6): void {
  const P = (i: number, j: number): V3 => { const [a, b] = [(i / n) * Math.PI * 2, (j / m) * Math.PI - Math.PI / 2]; return [x + Math.sin(a) * Math.cos(b) * r, y + Math.sin(b) * r * ky, z + Math.cos(a) * Math.cos(b) * r]; };
  for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) {
    const q = P(i + 0.5, j + 0.5);
    g.quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], UV1, [color], [0.84 + (j / m) * 0.2], [q[0] - x, (q[1] - y) / ky, q[2] - z]);
  }
}
export function lathe(g: Geo, y: number, profile: readonly (readonly [number, number])[], n: number, color: (ring: number, side: number) => string): void {
  for (let j = 0; j + 1 < profile.length; j += 1) for (let i = 0; i < n; i += 1) {
    const P = (k: number, p: readonly [number, number]): V3 => { const a = (k / n) * Math.PI * 2; return [Math.sin(a) * p[0], y + p[1], Math.cos(a) * p[0]]; };
    const [p, q] = [profile[j]!, profile[j + 1]!];
    const mid = ((i + 0.5) / n) * Math.PI * 2;
    const [dr, dy] = [q[0] - p[0], q[1] - p[1]];
    const len = Math.hypot(dr, dy) || 1;
    g.quad([P(i, p), P(i + 1, p), P(i + 1, q), P(i, q)], [[i * 0.3, p[1] * 0.5], [i * 0.3 + 0.3, p[1] * 0.5], [i * 0.3 + 0.3, q[1] * 0.5], [i * 0.3, q[1] * 0.5]], [color(j, i)], [1], [(Math.sin(mid) * dy) / len, -dr / len, (Math.cos(mid) * dy) / len]);
  }
}

// ═══════════════ 紅磚倉庫 ═══════════════
// 正面朝 +z、中間在 x = 0；L 長、D 深
export const WARE_H = 11.6;
export function warehouse(t: Kitset, L: number, D: number, which: 1 | 2): void {
  const H = WARE_H;
  const towers = (which === 2 ? [0.16, 0.5, 0.84] : [0.24, 0.76]).map((k) => (k - 0.5) * L);
  const TW = 2.7;
  const g = t.brick;
  g.box(0, H / 2, -D / 2, L, H, D, { color: '#ffffff', noBottom: true });
  // 石頭的基座、兩條石帶、簷口
  t.wall.box(0, 0.3, -D / 2, L + 0.2, 0.6, D + 0.2, { color: STONE.dark, top: '#b5afa4', ao: 0.7, noBottom: true });
  for (const y of [4.25, 7.95]) t.wall.box(0, y, -D / 2, L + 0.14, 0.2, D + 0.14, { color: STONE.base });
  t.wall.box(0, H - 0.1, -D / 2, L + 0.6, 0.42, D + 0.6, { color: '#e2d8c6', ao: 0.82 });
  for (let x = -L / 2 + 0.3; x < L / 2; x += 0.62) t.wall.box(x, H - 0.46, 0.14, 0.24, 0.3, 0.28, { color: STONE.base });
  // 灰色的屋頂：四面斜
  const [x0, x1, z0, z1, top] = [-L / 2 - 0.3, L / 2 + 0.3, -D - 0.3, 0.3, H + 2.7];
  const inn = D * 0.42;
  const [a, b]: [V3, V3] = [[x0 + inn, top, -D / 2], [x1 - inn, top, -D / 2]];
  const y = H + 0.1;
  const k = 0.6;
  const slope = Math.hypot(2.7, D / 2) * k;
  t.roof.quad([[x0, y, z1], [x1, y, z1], b, a], [[0, 0], [L * k, 0], [(L - inn) * k, slope], [inn * k, slope]], ['#6a7078'], [0.94, 0.94, 1.08, 1.08]);
  t.roof.quad([[x1, y, z0], [x0, y, z0], a, b], [[0, 0], [L * k, 0], [(L - inn) * k, slope], [inn * k, slope]], ['#6a7078'], [0.94, 0.94, 1.08, 1.08]);
  t.roof.quad([[x1, y, z1], [x1, y, z0], b, b], [[0, 0], [D * k, 0], [(D / 2) * k, slope], [(D / 2) * k, slope]], ['#626870'], [0.94]);
  t.roof.quad([[x0, y, z0], [x0, y, z1], a, a], [[0, 0], [D * k, 0], [(D / 2) * k, slope], [(D / 2) * k, slope]], ['#626870'], [0.94]);
  t.flat.box(0, top + 0.05, -D / 2, L - inn * 2 + 0.4, 0.18, 0.4, { color: '#858b94' });
  // 避雷針、天窗
  for (const x of [-L * 0.3, 0, L * 0.3]) { t.flat.cyl(x, top, -D / 2, 0.05, 0.02, 1.5, 5, '#4a4f58'); t.roof.box(x + 2, H + 1.7, -D * 0.22, 1.4, 0.8, 1.2, { color: '#7a8088' }); }
  // 樓梯間：往前凸、上面三角山牆、窄窗
  for (const x of towers) {
    const [w, d, h] = [TW, 0.9, H + 0.5];
    g.box(x, h / 2, d / 2, w, h, d, { color: '#f4e4de', noBottom: true });
    t.wall.box(x, 0.3, d / 2, w + 0.16, 0.6, d + 0.16, { color: STONE.dark, top: '#b5afa4', ao: 0.7 });
    g.quad([[x - w / 2 - 0.1, h, d + 0.02], [x + w / 2 + 0.1, h, d + 0.02], [x, h + 1.7, d + 0.02], [x, h + 1.7, d + 0.02]], [[0, 0], [w / 2, 0], [w / 4, 0.85], [w / 4, 0.85]], ['#f4e4de'], [1]);
    for (const s of [-1, 1]) {
      t.wall.quad(s > 0 ? [[x + w / 2 + 0.25, h - 0.15, d + 0.16], [x + w / 2 + 0.25, h - 0.15, -1.6], [x, h + 1.85, -1.6], [x, h + 1.85, d + 0.16]] : [[x - w / 2 - 0.25, h - 0.15, -1.6], [x - w / 2 - 0.25, h - 0.15, d + 0.16], [x, h + 1.85, d + 0.16], [x, h + 1.85, -1.6]], UV1, ['#e2d8c6'], [1]);
      t.wall.quad([[x + (s * (w / 2 + 0.25)), h - 0.4, d + 0.17], [x + (s * (w / 2 + 0.25)), h - 0.1, d + 0.17], [x, h + 1.88, d + 0.17], [x, h + 1.58, d + 0.17]], UV1, ['#e8dfce'], [1]);
    }
    t.in(0, 0, d, 0, () => {
      archWindow(t, x, 0.5, 1.15, 2.7, 0, 0.16);
      for (const wy of [4.75, 8.4]) archWindow(t, x, wy, 0.72, 2.3, 0, 0.15);
      ball(t.wall, x, h + 0.62, 0, 0.27, STONE.hi, 1, 10, 4);
    });
    for (const wy of [4.25, 7.95]) t.wall.box(x, wy, d / 2, w + 0.12, 0.2, d + 0.12, { color: STONE.base });
  }
  // 樓梯間中間的牆：拱窗、鐵陽台
  const edges = [-L / 2 + 0.4, ...towers.flatMap((x) => [x - TW / 2 - 0.15, x + TW / 2 + 0.15]), L / 2 - 0.4];
  for (let e = 0; e < edges.length; e += 2) {
    const [p, q] = [edges[e]!, edges[e + 1]!];
    const w = q - p;
    const n = Math.max(1, Math.floor(w / 1.95));
    for (let i = 0; i < n; i += 1) {
      const x = p + ((i + 0.5) / n) * w;
      archWindow(t, x, 4.75, 1.02, 2.3, (i * 5 + e) % 7 === 3 ? 1 : 0, 0.17);
      archWindow(t, x, 8.45, 1.02, 2.25, (i * 3 + e) % 5 === 2 ? 1 : 0, 0.17);
    }
    const m = Math.max(1, Math.floor(w / 2.5));
    for (let i = 0; i < m; i += 1) archWindow(t, p + ((i + 0.5) / m) * w, 0.32, 1.72, 3.2, 2, 0.2);
    for (const by of [4.42, 8.12]) {
      const c = (p + q) / 2;
      t.flat.box(c, by, 0.62, w - 0.1, 0.09, 1.16, { color: IRON, top: '#4a5552' });
      for (const ry of [1, 0.55]) t.flat.box(c, by + ry, 1.16, w - 0.1, 0.05, 0.05, { color: IRON });
      for (let x = p + 0.05; x <= q; x += 0.27) t.flat.box(x, by + 0.5, 1.16, 0.03, 1, 0.03, { color: IRON, noBottom: true });
      for (const x of [p + 0.06, q - 0.06]) t.flat.box(x, by + 1, 0.6, 0.05, 0.05, 1.1, { color: IRON });
      // 三角托架
      for (let x = p + 0.5; x < q; x += 2.1) { t.rod([x, by - 0.05, 1.05], [x, by - 0.9, 0.06], 0.035, 0.035, IRON); t.flat.box(x, by - 0.45, 0.05, 0.06, 0.9, 0.06, { color: IRON }); }
    }
  }
  // 招牌掛在陽台上
  const name: SignName = which === 2 ? '赤レンガ倉庫 2号館' : '赤レンガ倉庫 1号館';
  for (let e = 2; e < edges.length - 2; e += 2) t.label(name, (edges[e]! + edges[e + 1]!) / 2, 5.02, 1.24, 5, 0.66);
  // 兩頭、後面的牆：窗少一點
  const bare = (W: number) => {
    const n = Math.floor(W / 2.6);
    for (let i = 0; i < n; i += 1) { const x = -W / 2 + ((i + 0.5) / n) * W; archWindow(t, x, 0.6, 1.4, 2.8, i % 3 ? 2 : 1, 0.18); archWindow(t, x, 4.75, 1.02, 2.3, i % 4 === 1 ? 1 : 0, 0.17); archWindow(t, x, 8.45, 1.02, 2.25, i % 4 === 2 ? 1 : 0, 0.17); }
  };
  t.in(L / 2, 0, -D / 2, Math.PI / 2, () => bare(D));
  t.in(-L / 2, 0, -D / 2, -Math.PI / 2, () => bare(D));
  t.in(0, 0, -D, Math.PI, () => bare(L));
  // 牆腳往上打的燈
  for (let x = -L / 2 + 1.4; x < L / 2; x += 3.4) { t.flat.box(x, 0.1, 1.5, 0.36, 0.2, 0.3, { color: '#33383f' }); t.gem.box(x, 0.205, 1.5, 0.28, 0.02, 0.2, { color: '#ffb060' }); }
}

// ═══════════════ 椅子、欄杆、路燈、花、樹 ═══════════════
export function plazaBench(t: Kitset): void {
  for (const z of [-0.17, 0, 0.17]) t.wood.box(0, 0.45, z, 2.5, 0.06, 0.15, { color: '#c08a56', along: true });
  for (const y of [0.66, 0.82]) t.wood.box(0, y, -0.29, 2.5, 0.11, 0.05, { color: '#a8703f', along: true });
  for (const s of [-1, 1]) { t.flat.box(s * 1.08, 0.21, 0, 0.07, 0.42, 0.46, { color: '#3a3d45', ao: 0.7 }); t.flat.box(s * 1.08, 0.64, -0.26, 0.07, 0.46, 0.05, { color: '#3a3d45' }); }
}
export function stoneBench(t: Kitset): void {
  t.wall.box(0, 0.4, 0, 2.7, 0.17, 0.66, { color: '#c4beb2', top: '#d6d0c4', ao: 0.85 });
  for (const s of [-1, 1]) t.wall.box(s * 0.95, 0.16, 0, 0.42, 0.34, 0.5, { color: '#a29c90', ao: 0.65 });
}
// 石柱＋垂下來的鐵鍊：從 a 到 b
export function chainRail(t: Kitset, a: readonly [number, number], b: readonly [number, number], y = 0): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(len / 2.3));
  const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  const p = (k: number): readonly [number, number] => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
  for (let i = 0; i <= n; i += 1) {
    const q = p(i);
    t.at(q[0], y, q[1], ry);
    t.wall.box(0, 0.44, 0, 0.26, 0.9, 0.26, { color: '#b4aea2', ao: 0.7, noBottom: true });
    t.wall.box(0, 0.93, 0, 0.32, 0.1, 0.32, { color: '#d8d2c6' });
    if (i === n) break;
    const w = len / n;
    let was: V3 = [0.12, 0.76, 0];
    for (let k = 1; k <= 6; k += 1) { const x = 0.12 + ((w - 0.24) * k) / 6; const now: V3 = [x, 0.76 - Math.sin((k / 6) * Math.PI) * 0.3, 0]; const dx = now[0] - was[0]; t.flat.quad([[was[0], was[1] - 0.05, 0], [was[0] + dx, now[1] - 0.05, 0], [was[0] + dx, now[1], 0], [was[0], was[1], 0]], UV1, ['#3a3d45'], [1]); t.flat.quad([[was[0], was[1], -0.025], [now[0], now[1], -0.025], [now[0], now[1], 0.025], [was[0], was[1], 0.025]], UV1, ['#4a4e58'], [1]); was = now; }
  }
}
export function gasLamp(t: Kitset, lamps: Lamp[], x: number, z: number, y = 0): void {
  t.at(x, y, z);
  const g = t.flat;
  const [c, d] = ['#23262c', '#343942'];
  g.cyl(0, 0, 0, 0.19, 0.15, 0.2, 8, c, 0.8);
  g.cyl(0, 0.2, 0, 0.1, 0.055, 0.34, 8, d);
  g.cyl(0, 0.5, 0, 0.048, 0.04, 2.1, 6, d);
  g.box(0, 2.3, 0, 0.62, 0.04, 0.04, { color: c });
  g.cyl(0, 2.56, 0, 0.05, 0.18, 0.1, 6, c);
  t.gem.cyl(0, 2.66, 0, 0.13, 0.19, 0.4, 6, WARM, 1);
  for (let k = 0; k < 6; k += 1) { const a = (k / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.172, 2.86, Math.cos(a) * 0.172, 0.02, 0.42, 0.02, { color: c }); }
  g.cyl(0, 3.06, 0, 0.27, 0.06, 0.2, 6, c);
  ball(g, 0, 3.3, 0, 0.055, c, 1, 6, 4);
  lamps.push({ x, y: y + 2.8, z, r: 1.2 });
}
// 銀杏：下寬上窄
export function ginkgo(t: Kitset, x: number, z: number, H: number, yellow: boolean, seed: number): void {
  const r = seeded(seed * 53 + 9);
  const tones = yellow ? ['#ffd23e', '#ffdf6a', '#f2b828', '#ffe88c'] : ['#8fc06a', '#a6d27e', '#74a852', '#b8de92'];
  t.at(0, 0, 0);
  limb(t.bark, new Vector3(x, 0, z), new Vector3(x + 0.1, H * 0.62, z), 0.2, 0.09, '#9a8068');
  for (let i = 0; i < 9; i += 1) {
    const u = i / 9;
    const [a, R] = [i * 2.4 + r(), H * 0.2 * (1 - u * 0.86)];
    const p = new Vector3(x + Math.cos(a) * R, H * (0.36 + u * 0.54), z + Math.sin(a) * R);
    if (i < 6) limb(t.bark, new Vector3(x, p.y - H * 0.13, z), p, 0.06, 0.025, '#9a8068');
    blob(t.leaf, { x: p.x, y: p.y, z: p.z, rx: H * (0.17 - u * 0.09), ry: H * 0.11, n: 22 - i, size: H * 0.14, tones }, r);
  }
  t.at(x, 0, z);
  t.flat.cyl(0, 0, 0, 0.62, 0.62, 0.05, 10, '#8a8478', 1, '#6a5240');
  // 樹下的落葉
  if (yellow) for (let i = 0; i < 16; i += 1) { const [a, d] = [r() * 6.28, 0.5 + r() * 2]; t.in(Math.cos(a) * d, 0.055 + i * 0.0006, Math.sin(a) * d, r() * 6, () => t.flat.quad([[-0.09, 0, 0.07], [0.09, 0, 0.07], [0.09, 0, -0.07], [-0.09, 0, -0.07]], UV1, [pick(tones, r())], [1], [0, 1, 0])); }
}
export function roses(t: Kitset, x: number, z: number, w: number, d: number, ry: number, seed: number): void {
  t.at(x, 0, z, ry);
  t.wall.box(0, 0.12, 0, w + 0.24, 0.24, d + 0.24, { color: '#cfc6b4', top: '#5c4632', ao: 0.8 });
  const r = seeded(seed * 17 + 3);
  const reds = ['#e23a52', '#f4788c', '#ffffff', '#f6c04a', '#c81e3c'];
  const n = Math.round(w * d * 2.6);
  for (let i = 0; i < n; i += 1) {
    const p = t.world((r() - 0.5) * w * 0.92, 0.42 + r() * 0.12, (r() - 0.5) * d * 0.9);
    blob(t.leaf, { x: p.x, y: p.y, z: p.z, rx: 0.24, ry: 0.2, n: 5, size: 0.38, tones: ['#6a9a50', '#7fae60', '#588444'] }, r, 0.3);
    const c = reds[(i + seed) % reds.length]!;
    t.in(0, 0, 0, 0, () => { const q = new Vector3((r() - 0.5) * w * 0.9, 0.62 + r() * 0.12, (r() - 0.5) * d * 0.88); ball(t.flat, q.x, q.y, q.z, 0.085 + r() * 0.03, c, 0.85, 6, 3); });
  }
}
// 燈泡串：a → b，中間垂下來
export function lightString(t: Kitset, a: V3, b: V3, sag: number, n: number): void {
  t.at(0, 0, 0);
  let was = a;
  for (let i = 1; i <= n; i += 1) {
    const u = i / n;
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
    t.rod(was, p, 0.012, 0.012, '#3a3430');
    was = p;
    if (i < n) ball(t.gem, p[0], p[1] - 0.09, p[2], 0.075, WARM, 1.2, 6, 4);
  }
}
export function pole(t: Kitset, x: number, z: number, h: number): void {
  t.at(x, 0, z);
  t.flat.cyl(0, 0, 0, 0.16, 0.13, 0.3, 8, '#2c3038', 0.8);
  t.flat.cyl(0, 0.3, 0, 0.055, 0.045, h - 0.3, 6, '#3a3d45');
  ball(t.flat, 0, h, 0, 0.08, '#3a3d45', 1, 6, 4);
}

// ── 水之守護神：圓水池、台座、扛著水瓶的銅像 ──
export function fountain(t: Kitset, x: number, z: number, ry: number): Vector3 {
  t.at(x, 0, z, ry);
  lathe(t.wall, 0, [[2.75, 0], [2.75, 0.44], [2.86, 0.46], [2.86, 0.58], [2.45, 0.58], [2.4, 0.3]], 28, (j) => (j === 3 ? '#e6dfd0' : '#c9c1b0'));
  for (let i = 0; i < 24; i += 1) { const [a, b] = [(i / 24) * 6.2832, ((i + 1) / 24) * 6.2832]; t.flat.quad([[0, 0.4, 0], [0, 0.4, 0], [Math.sin(a) * 2.44, 0.4, Math.cos(a) * 2.44], [Math.sin(b) * 2.44, 0.4, Math.cos(b) * 2.44]], UV1, [i % 2 ? '#6aa8cc' : '#72b0d2'], [1], [0, 1, 0]); }
  t.wall.box(0, 1.05, 0, 0.96, 1.5, 0.96, { color: '#d6cfc0', ao: 0.75 });
  t.wall.box(0, 1.85, 0, 1.2, 0.16, 1.2, { color: '#e8e1d2' });
  t.wall.box(0, 0.5, 0, 1.24, 0.4, 1.24, { color: '#c4bcac' });
  const [bronze, dark] = ['#6fa08c', '#4f7c69'];
  const g = t.flat;
  lathe(g, 1.93, [[0.44, 0], [0.4, 0.3], [0.3, 0.75], [0.25, 1.05], [0.3, 1.32], [0.22, 1.5], [0.09, 1.56]], 12, (j, i) => (i % 3 === 0 ? dark : bronze));
  ball(g, 0, 3.68, 0.02, 0.19, bronze, 1.12, 10, 6);
  ball(g, 0, 3.74, -0.06, 0.2, dark, 0.95, 10, 6);
  t.rod([-0.28, 3.28, 0], [-0.42, 2.8, 0.12], 0.075, 0.06, bronze);
  t.rod([-0.42, 2.8, 0.12], [-0.2, 2.62, 0.3], 0.06, 0.05, bronze);
  t.rod([0.28, 3.28, 0], [0.52, 3.66, 0.06], 0.075, 0.06, bronze);
  // 水瓶
  t.rod([0.3, 3.86, 0], [0.82, 3.98, 0.06], 0.13, 0.17, dark);
  t.rod([0.82, 3.98, 0.06], [1, 3.98, 0.08], 0.09, 0.12, bronze);
  return t.world(1.02, 3.95, 0.08);
}

// ═══════════════ 餐車、肉包攤 ═══════════════
// 正面朝 +z（客人站的那邊）
export function foodTruck(t: Kitset, lamps: Lamp[]): void {
  const g = t.flat;
  const [red, cream] = ['#b5553f', '#f6efe0'];
  g.box(0, 0.92, -0.2, 3.5, 0.9, 1.7, { color: red, ao: 0.78 });
  g.box(0, 1.42, -0.2, 3.54, 0.1, 1.74, { color: '#e8c06a' });
  // 後牆、兩側、車頂
  g.box(0, 1.95, -1.02, 3.5, 1, 0.08, { color: cream });
  g.box(-1.32, 1.95, -0.2, 0.86, 1, 1.7, { color: cream });
  g.box(1.66, 1.95, -0.2, 0.18, 1, 1.7, { color: cream });
  g.box(0, 2.52, -0.2, 3.7, 0.16, 1.9, { color: red, top: '#c76a52' });
  g.box(0, 2.64, -0.2, 3.2, 0.1, 1.5, { color: cream });
  // 車頭的擋風玻璃和車燈（往 -x 開）
  t.in(-1.76, 0, -0.2, -Math.PI / 2, () => { t.pane(0, 1.55, 0.02, 1.3, 0.78, 5); for (const s of [-1, 1]) t.gem.cyl(s * 0.6, 0.86, 0.03, 0.12, 0.12, 0.16, 8, '#fff2d0', 1, '#ffffff'); g.box(0, 0.56, 0.06, 1.7, 0.14, 0.12, { color: '#c9ccd6' }); });
  // 窗口裡面：暖暖的光、架子
  t.pane(0.36, 1.5, -0.96, 2.4, 0.96, 3);
  t.gem.box(0.36, 2.4, -0.3, 1.7, 0.05, 0.1, { color: WARM });
  g.box(0.36, 1.46, 0.78, 2.5, 0.07, 0.42, { color: '#d6dae2' });
  // 條紋遮陽棚
  for (let i = 0; i < 10; i += 1) {
    const [a, b] = [-1 + i * 0.27, -1 + (i + 1) * 0.27];
    const c = i % 2 ? cream : red;
    g.quad([[a, 2.24, 1.42], [b, 2.24, 1.42], [b, 2.54, 0.66], [a, 2.54, 0.66]], UV1, [c], [1]);
    g.quad([[a, 2.08, 1.42], [b, 2.08, 1.42], [b, 2.24, 1.42], [a, 2.24, 1.42]], UV1, [c], [0.93]);
  }
  t.label('赤レンガ', 0.2, 0.98, 0.665, 1.9, 0.44);
  t.label('赤レンガ', 0, 2.86, 0.3, 2.2, 0.42);
  g.box(0, 2.86, 0.25, 2.3, 0.5, 0.06, { color: '#8f3f2e' });
  // 拿坡里麵、肉包
  for (const [x, c] of [[-0.5, '#e0602a'], [-0.08, '#f4efe2'], [0.34, '#e0602a'], [0.76, '#f4efe2'], [1.18, '#e0602a']] as const) { g.cyl(x, 1.5, 0.82, 0.09, 0.15, 0.05, 12, '#ffffff'); ball(g, x, 1.56, 0.82, 0.11, c, 0.6, 10, 4); }
  for (const x of [-1.12, 1.12]) for (const s of [-0.98, 0.62]) t.in(x, 0.36, s, 0, () => { for (const q of t.all) q.m.multiply(new Matrix4().makeRotationX(Math.PI / 2)); g.cyl(0, -0.02, 0, 0.35, 0.35, 0.18, 16, '#26282e', 1, '#34363d'); g.cyl(0, 0.15, 0, 0.19, 0.19, 0.03, 12, '#9aa0aa', 1, '#c8ccd4'); });
  // 燈泡
  for (let i = 0; i < 7; i += 1) ball(t.gem, -0.95 + i * 0.42, 2.02, 1.42, 0.06, WARM, 1.2, 6, 4);
  // 立著的菜單
  t.in(2.4, 0, 0.9, -0.3, () => { t.wood.box(0, 0.5, 0, 0.6, 0.95, 0.06, { color: '#7a4a2a' }); g.box(0, 0.54, 0.035, 0.5, 0.78, 0.01, { color: '#2c3a34' }); for (let i = 0; i < 5; i += 1) g.box(-0.03 + (i % 2) * 0.03, 0.82 - i * 0.13, 0.045, 0.34 - (i % 3) * 0.06, 0.035, 0.008, { color: i ? '#e8eee6' : '#f6d06a' }); });
  const p = t.world(0.3, 1.9, 1.2);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.3 });
}
// 肉包蒸籠攤：紅色的攤子、黃色招牌、三疊蒸籠；回傳冒熱氣的地方
export function bunStall(t: Kitset, lamps: Lamp[]): Vector3[] {
  const g = t.flat;
  g.box(0, 0.45, 0, 2.6, 0.9, 0.9, { color: VERMILION, ao: 0.7 });
  g.box(0, 0.93, 0, 2.74, 0.08, 1.04, { color: '#d6dae2', top: '#e6e9ee' });
  g.box(0, 0.06, 0.02, 2.62, 0.12, 0.92, { color: '#8a1a1e' });
  t.label('肉まん・肉包', 0, 0.5, 0.456, 2.1, 0.44);
  const tops: Vector3[] = [];
  for (const [x, n] of [[-0.86, 3], [-0.18, 4], [0.5, 2]] as const) {
    for (let k = 0; k < n; k += 1) {
      const y = 0.97 + k * 0.17;
      t.wood.cyl(x, y, 0.02, 0.3, 0.3, 0.15, 16, '#e2be84', 0.86);
      g.cyl(x, y + 0.02, 0.02, 0.306, 0.306, 0.03, 16, '#b08a52');
      g.cyl(x, y + 0.12, 0.02, 0.306, 0.306, 0.02, 16, '#c39a60');
    }
    const y = 0.97 + n * 0.17;
    if (n === 2) {
      // 掀開的那一籠：一顆顆的肉包
      g.cyl(x, y - 0.03, 0.02, 0.27, 0.27, 0.01, 14, '#caa368', 1, '#f0e2c4');
      for (let i = 0; i < 6; i += 1) { const a = i * 1.2566; const d = i === 5 ? 0 : 0.17; ball(g, x + Math.sin(a) * d, y + 0.03, 0.02 + Math.cos(a) * d, 0.092, '#fbf5e8', 0.78, 8, 4); g.box(x + Math.sin(a) * d, y + 0.1, 0.02 + Math.cos(a) * d, 0.02, 0.012, 0.02, { color: '#e0a060' }); }
    } else { t.wood.cyl(x, y - 0.02, 0.02, 0.31, 0.1, 0.09, 16, '#d4aa6c', 1, '#c89a5c'); g.cyl(x, y + 0.06, 0.02, 0.04, 0.05, 0.06, 8, '#8a6236', 1, '#a87a48'); }
    tops.push(t.world(x, y + 0.08, 0.02));
  }
  // 夾子、醬油
  g.cyl(1.02, 0.97, 0.2, 0.06, 0.05, 0.2, 8, '#7a2a1a', 1, '#c8242a');
  g.cyl(1.18, 0.97, 0.2, 0.06, 0.05, 0.2, 8, '#e0b03a', 1, '#c8242a');
  // 紅色棚子、燈籠
  for (const [x, z] of [[-1.26, -0.4], [1.26, -0.4], [-1.26, 0.46], [1.26, 0.46]] as const) g.box(x, 1.6, z, 0.07, 1.36, 0.07, { color: '#7a1a1e' });
  for (let i = 0; i < 11; i += 1) {
    const [a, b] = [-1.48 + i * 0.27, -1.48 + (i + 1) * 0.27];
    const c = i % 2 ? '#f8dc78' : VERMILION;
    g.quad([[a, 2.2, 0.86], [b, 2.2, 0.86], [b, 2.5, -0.6], [a, 2.5, -0.6]], UV1, [c], [1]);
    g.quad([[a, 2.02, 0.87], [b, 2.02, 0.87], [b, 2.2, 0.86], [a, 2.2, 0.86]], UV1, [c], [0.92]);
  }
  for (const x of [-1.3, 1.3]) lantern(t, x, 1.98, 0.9, 0.8);
  const p = t.world(0, 1.8, 1);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.2 });
  return tops;
}
// 紅燈籠：y 是頂端
export function lantern(t: Kitset, x: number, y: number, z: number, k = 1): void {
  ball(t.gem, x, y - 0.26 * k, z, 0.2 * k, '#ff5a34', 0.86, 10, 6);
  for (const dy of [-0.07, -0.46]) t.flat.cyl(x, y + dy * k, z, 0.1 * k, 0.1 * k, 0.045 * k, 8, GOLD, 1, GOLD_LIGHT);
  t.flat.box(x, y - 0.58 * k, z, 0.035 * k, 0.24 * k, 0.035 * k, { color: GOLD });
  t.flat.box(x, y + 0.04 * k, z, 0.014, 0.14 * k, 0.014, { color: '#3a3430' });
}

// ═══════════════ 老飯店、中華料理、善鄰門 ═══════════════
// 港之丘飯店：正面朝 +z
export function hotel(t: Kitset, lamps: Lamp[]): void {
  const [W, D, H] = [12.4, 8, 12.2];
  const w = t.wall;
  w.box(0, H / 2, -D / 2, W, H, D, { color: '#ecdfc2', noBottom: true });
  // 中間凸出來的一塊、三角山牆
  w.box(0, H / 2 + 0.2, 0.2, 4.6, H + 0.4, 0.4, { color: '#f4e9cf', noBottom: true });
  w.quad([[-2.6, H + 0.4, 0.42], [2.6, H + 0.4, 0.42], [0, H + 1.9, 0.42], [0, H + 1.9, 0.42]], [[0, 0], [2.6, 0], [1.3, 0.7], [1.3, 0.7]], ['#f4e9cf'], [1]);
  for (const s of [-1, 1]) t.rod([s * 2.75, H + 0.35, 0.46], [0, H + 1.98, 0.46], 0.1, 0.1, '#d2c39a');
  ball(t.flat, 0, H + 0.95, 0.44, 0.26, '#c8a040', 1, 10, 5);
  // 一樓：石砌的橫紋
  for (let y = 0.45; y < 3.7; y += 0.5) w.box(0, y, -D / 2, W + 0.1, 0.4, D + 0.1, { color: '#e0d0aa', ao: 0.88 });
  for (const y of [3.95, 6.7, 9.4]) w.box(0, y, -D / 2 + 0.1, W + 0.3, 0.18, D + 0.4, { color: '#f6eedb' });
  w.box(0, H, -D / 2, W + 0.7, 0.34, D + 0.7, { color: '#f6eedb', ao: 0.82 });
  for (let x = -W / 2 + 0.2; x < W / 2; x += 0.44) w.box(x, H - 0.3, 0.14, 0.2, 0.22, 0.3, { color: '#d8c89e' });
  for (let x = -W / 2 + 0.3; x < W / 2; x += 0.5) if (Math.abs(x) > 2.5) w.box(x, H + 0.55, 0.1, 0.16, 0.76, 0.16, { color: '#ecdfc2' });
  for (const s of [-1, 1]) w.box(s * (W / 4 + 1.2), H + 0.98, 0.1, W / 2 - 2.3, 0.12, 0.3, { color: '#f6eedb' });
  // 樓上三排窗
  [4.35, 7.05, 9.75].forEach((y, row) => {
    for (let i = 0; i < 7; i += 1) {
      const x = -5.1 + i * 1.7;
      t.in(0, 0, Math.abs(x) < 2.3 ? 0.4 : 0, 0, () => {
        if (row === 2) archWindow(t, x, y, 0.92, 1.85, (i + row) % 5 === 2 ? 1 : 0, 0.13, '#fbf4e2');
        else { t.pane(x, y, 0.03, 0.92, 1.75, (i * 2 + row) % 5 === 3 ? 1 : 0); for (const s of [-1, 1]) w.box(x + s * 0.53, y + 0.88, 0.05, 0.13, 1.8, 0.1, { color: '#fbf4e2' }); w.box(x, y + 1.84, 0.06, 1.3, 0.14, 0.14, { color: '#fbf4e2' }); }
        w.box(x, y - 0.06, 0.1, 1.24, 0.12, 0.24, { color: '#d8c89e' });
      });
    }
  });
  // 一樓的餐廳拱窗、綠白遮陽棚
  for (const s of [-1, 1]) {
    t.in(0, 0, 0.07, 0, () => { for (const x of [3.05, 4.85]) archWindow(t, s * x, 0.7, 1.3, 2.35, 3, 0.15, '#fbf4e2'); });
    for (let i = 0; i < 9; i += 1) {
      const a = s * 3.95 - 1.75 + i * 0.39;
      const c = i % 2 ? '#f4f1e8' : '#2f5d46';
      t.flat.quad([[a, 2.75, 1.15], [a + 0.39, 2.75, 1.15], [a + 0.39, 3.35, 0.06], [a, 3.35, 0.06]], UV1, [c], [1]);
      t.flat.quad([[a, 2.55, 1.15], [a + 0.39, 2.55, 1.15], [a + 0.39, 2.75, 1.15], [a, 2.75, 1.15]], UV1, [c], [0.92]);
    }
  }
  // 玄關：拱門、深綠的雨棚、旗子、招牌
  t.in(0, 0, 0.4, 0, () => {
    archWindow(t, 0, 0.12, 1.9, 3.1, 0, 0.24, '#fbf4e2');
    t.flat.box(0, 3.25, 0.85, 3, 0.26, 1.7, { color: '#2f5d46', top: '#3d7258' });
    t.flat.box(0, 3.1, 1.7, 3.02, 0.06, 0.06, { color: '#c8a040' });
    t.label('ホテル', 0, 3.26, 1.712, 1.5, 0.24);
    for (const s of [-1, 1]) { t.flat.cyl(s * 1.36, 0, 1.55, 0.06, 0.06, 3.15, 8, '#c8a040'); t.gem.box(s * 1.25, 2.2, 0.16, 0.18, 0.36, 0.18, { color: WARM }); }
    for (let i = 0; i < 2; i += 1) w.box(0, 0.08 - i * 0.04, 0.5 + i * 0.35, 2.6 + i * 0.4, 0.16 - i * 0.08, 0.9, { color: '#d8d0c0' });
    t.label('HOTEL MINATO-NO-OKA', 0, 4.02, 0.12, 4.3, 0.46);
    for (const [x, c] of [[-1.9, '#c8242a'], [1.9, '#1f4e9c']] as const) { t.rod([x, 6.1, 0.05], [x, 7.2, 1.05], 0.035, 0.03, '#8a8a90'); t.flat.quad([[x, 6.3, 0.95], [x + 0.02, 6.42, 0.34], [x + 0.02, 7.02, 0.9], [x, 6.95, 1.03]], UV1, [c], [1]); }
  });
  for (const s of [-1, 1]) t.in(s * (W / 2), 0, -D / 2, (s * Math.PI) / 2, () => { for (let i = 0; i < 4; i += 1) for (const y of [1, 4.35, 7.05, 9.75]) t.pane(-3 + i * 2, y, 0.06, 0.95, 1.8, (i + Math.floor(y)) % 3 === 1 ? 1 : 0); });
  t.in(0, 0, -D, Math.PI, () => { for (let i = 0; i < 6; i += 1) for (const y of [1, 4.35, 7.05, 9.75]) t.pane(-5 + i * 2, y, 0.06, 0.95, 1.8, (i + Math.floor(y)) % 3 === 1 ? 1 : 0); });
  for (const s of [-1, 1]) { const p = t.world(s * 3.6, 2.3, 1.7); lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.1 }); }
}
// 露台的小圓桌（綠白陽傘）
export function cafeTable(t: Kitset): void {
  const g = t.flat;
  g.cyl(0, 0, 0, 0.28, 0.24, 0.05, 10, '#3a3d45');
  g.cyl(0, 0.05, 0, 0.04, 0.04, 0.62, 6, '#3a3d45');
  g.cyl(0, 0.66, 0, 0.46, 0.46, 0.05, 16, '#ffffff', 1, '#fdfaf2');
  g.cyl(0, 0.7, 0, 0.026, 0.026, 1.8, 6, '#e8e0d0');
  for (let i = 0; i < 12; i += 1) { const [a, b] = [(i / 12) * 6.2832, ((i + 1) / 12) * 6.2832]; g.quad([[Math.sin(a) * 1.15, 2.2, Math.cos(a) * 1.15], [Math.sin(b) * 1.15, 2.2, Math.cos(b) * 1.15], [0, 2.62, 0], [0, 2.62, 0]], UV1, [i % 2 ? '#f4f1e8' : '#2f5d46'], [1]); }
  g.cyl(0.16, 0.71, 0.1, 0.1, 0.16, 0.03, 12, '#ffffff'); ball(g, 0.16, 0.75, 0.1, 0.11, '#e0602a', 0.5, 8, 4);
  for (const s of [-1, 1]) { g.cyl(s * 0.78, 0.4, 0, 0.21, 0.21, 0.05, 12, '#c89a5c', 1, '#d8ac70'); for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]] as const) g.cyl(s * 0.78 + dx, 0, dz, 0.016, 0.016, 0.4, 4, '#3a3d45'); g.box(s * 0.97, 0.7, 0, 0.04, 0.34, 0.36, { color: '#c89a5c' }); }
}
// 中式屋頂：四邊往上翹；y 是簷口的高度
export function cnRoof(t: Kitset, x: number, y: number, z: number, W: number, D: number, h: number, color = JADE): void {
  const N = 12;
  const lift = (u: number) => Math.abs(u) ** 3 * h * 0.42;
  const out = (u: number) => 1 + Math.abs(u) ** 3 * 0.05;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [(i / N) * 2 - 1, ((i + 1) / N) * 2 - 1];
    for (const s of [-1, 1]) {
      const P = (u: number, v: number): V3 => {
        // v：0 簷口、1 屋脊
        const half = (W / 2) * (1 - v * 0.24) * out(u);
        return [x + u * half, y + lift(u) * (1 - v) + h * v ** 1.45, z + s * (D / 2) * (1 - v)];
      };
      for (const [v0, v1] of [[0, 0.35], [0.35, 0.7], [0.7, 1]] as const) {
        const q: [V3, V3, V3, V3] = [P(a, v0), P(b, v0), P(b, v1), P(a, v1)];
        const uv: UV = [[a * W * 0.5, v0 * D * 0.4], [b * W * 0.5, v0 * D * 0.4], [b * W * 0.5, v1 * D * 0.4], [a * W * 0.5, v1 * D * 0.4]];
        t.roof.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], s > 0 ? uv : [uv[1]!, uv[0]!, uv[3]!, uv[2]!], [color], [0.9 + v0 * 0.2]);
      }
      const [e0, e1] = [P(a, 0), P(b, 0)];
      t.flat.quad([[e0[0], e0[1] - 0.13, e0[2] + s * 0.03], [e1[0], e1[1] - 0.13, e1[2] + s * 0.03], [e1[0], e1[1] + 0.03, e1[2] + s * 0.03], [e0[0], e0[1] + 0.03, e0[2] + s * 0.03]], UV1, [i % 2 ? GOLD : JADE_DARK], [1]);
    }
    t.flat.quad([[x + a * (W / 2) * out(a), y + lift(a), z - D / 2], [x + b * (W / 2) * out(b), y + lift(b), z - D / 2], [x + b * (W / 2) * out(b), y + lift(b), z + D / 2], [x + a * (W / 2) * out(a), y + lift(a), z + D / 2]], UV1, ['#8a2a22'], [0.8], [0, -1, 0]);
  }
  t.flat.box(x, y + h + 0.08, z, W * 0.78, 0.2, 0.2, { color: JADE_DARK });
  for (const s of [-1, 1]) { t.flat.box(x + s * W * 0.39, y + h + 0.24, z, 0.22, 0.42, 0.24, { color: GOLD }); t.flat.box(x + s * W * 0.41, y + h + 0.5, z, 0.14, 0.2, 0.18, { color: GOLD_LIGHT }); }
}
// 中華料理（三碼麵）：正面朝 +z
export function diner(t: Kitset, lamps: Lamp[]): void {
  const [W, D, H] = [6, 6.4, 8.6];
  const g = t.flat;
  t.wall.box(0, H / 2, -D / 2, W, H, D, { color: '#c2383a', noBottom: true });
  g.box(0, 0.16, -D / 2, W + 0.16, 0.32, D + 0.16, { color: '#8a8478' });
  cnRoof(t, 0, H, -D / 2, W + 1.4, D + 1.4, 1.7);
  // 二、三樓的格子窗、綠色欄杆
  for (const y of [3.9, 6.35]) {
    for (const x of [-1.95, -0.35, 1.25]) {
      t.pane(x, y, 0.05, 1.05, 1.6, 0);
      for (const s of [-1, 1]) g.box(x + s * 0.58, y + 0.8, 0.06, 0.1, 1.76, 0.12, { color: GOLD });
      g.box(x, y + 1.66, 0.06, 1.26, 0.1, 0.12, { color: GOLD });
    }
    g.box(-0.3, y - 0.12, 0.4, W - 1, 0.09, 0.84, { color: JADE });
    for (const q of [0.35, 0.72]) g.box(-0.3, y - 0.12 + q, 0.8, W - 1, 0.05, 0.05, { color: JADE });
    for (let x = -2.75; x < 2.2; x += 0.28) g.box(x, y + 0.2, 0.8, 0.035, 0.66, 0.035, { color: JADE });
  }
  // 橫的、直的招牌
  t.label('中華料理', -0.3, 3.32, 0.5, 4.4, 0.78);
  g.box(-0.3, 3.32, 0.25, 4.5, 0.86, 0.48, { color: '#7a1a1a' });
  g.box(2.62, 5.7, 0.55, 0.12, 2.7, 0.12, { color: GOLD });
  t.column('生碼麵', 2.62, 7, 0.67, 0.84);
  g.box(2.62, 5.74, 0.62, 0.9, 2.64, 0.08, { color: '#e0b03a' });
  // 一樓：亮亮的店面、藍色暖簾、門口的菜單和圓凳
  t.pane(-1.5, 0.35, 0.05, 2.4, 2.3, 3);
  t.pane(1.35, 0.35, 0.05, 2.4, 2.3, 2);
  for (const x of [-2.8, -0.1, 0.1, 2.8]) g.box(x, 1.5, 0.08, 0.14, 2.5, 0.16, { color: '#5a1a16' });
  for (let i = 0; i < 6; i += 1) g.quad([[-2.55 + i * 0.86, 1.85, 0.34], [-1.75 + i * 0.86, 1.85, 0.34], [-1.75 + i * 0.86, 2.72, 0.3], [-2.55 + i * 0.86, 2.72, 0.3]], UV1, ['#1f3a7a'], [1]);
  t.label('サンマーメン', -0.05, 2.34, 0.36, 3.4, 0.5);
  t.in(-2.2, 0, 1.15, 0.2, () => { t.wood.box(0, 0.62, 0, 0.9, 0.06, 0.6, { color: '#a87048' }); for (const x of [-0.36, 0.36]) t.wood.box(x, 0.3, 0, 0.06, 0.6, 0.5, { color: '#7a4a2a' }); g.cyl(-0.16, 0.65, 0, 0.09, 0.17, 0.1, 12, '#f4f1e8'); g.cyl(-0.16, 0.735, 0, 0.155, 0.155, 0.012, 12, '#a8642a', 1, '#b87432'); for (let i = 0; i < 7; i += 1) g.box(-0.16 + Math.sin(i * 2.4) * 0.07, 0.765, Math.cos(i * 2.4) * 0.07, 0.09, 0.02, 0.025, { color: i % 3 ? '#fbf6e0' : '#7ab05a' }); });
  t.column('生碼麵', 2.55, 1.75, 1.02, 0.42);
  g.box(2.55, 1.1, 0.98, 0.5, 1.4, 0.06, { color: '#a87a30' });
  for (const x of [-2.4, -0.3, 1.8]) lantern(t, x, 3.02, 1, 0.85);
  const p = t.world(-0.3, 2.3, 1.5);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.4 });
}
// 善鄰門：正面朝 +z，四根柱子、三個屋頂
export function gate(t: Kitset, lamps: Lamp[]): void {
  const g = t.flat;
  for (const [x, h] of [[-3.3, 4.4], [-1.95, 6], [1.95, 6], [3.3, 4.4]] as const) {
    g.cyl(x, 0.3, 0, 0.2, 0.18, h - 0.3, 12, VERMILION);
    g.box(x, 0.24, 0, 0.62, 0.5, 0.62, { color: '#b8b2a6', top: '#d4cec2', ao: 0.7 });
  }
  for (const s of [-1, 1]) {
    g.box(s * 2.62, 3.75, 0, 1.5, 0.3, 0.26, { color: VERMILION });
    g.box(s * 2.62, 3.5, 0, 1.5, 0.18, 0.22, { color: '#2a5aa8' });
    g.box(s * 2.62, 3.36, 0, 1.5, 0.08, 0.2, { color: GOLD });
    cnRoof(t, s * 2.7, 4.3, 0, 2.5, 1.9, 0.75);
    // 石獅子
    t.in(s * 2.6, 0, 1.1, 0, () => { g.box(0, 0.25, 0, 0.6, 0.5, 0.8, { color: '#b8b2a6' }); g.box(0, 0.75, -0.08, 0.4, 0.6, 0.5, { color: '#9a948a' }); ball(g, 0, 1.18, 0.14, 0.27, '#a8a298', 1, 8, 6); g.box(0, 1.1, 0.38, 0.2, 0.16, 0.16, { color: '#8a847a' }); });
  }
  g.box(0, 5.05, 0, 4.3, 0.34, 0.3, { color: VERMILION });
  g.box(0, 6.02, 0, 4.4, 0.2, 0.36, { color: VERMILION });
  for (let i = 0; i < 14; i += 1) for (const z of [-0.2, 0.2]) g.box(-1.95 + i * 0.3, 5.58, z, 0.22, 0.62, 0.3, { color: ['#2a5aa8', JADE, GOLD, '#e8402e'][i % 4]! });
  cnRoof(t, 0, 6.2, 0, 5.8, 2.6, 1.15);
  ball(g, 0, 7.72, 0, 0.26, GOLD_LIGHT, 1.2, 10, 6);
  for (const ry of [0, Math.PI]) t.in(0, 0, 0, ry, () => { t.label('中華街', 0, 4.42, 0.24, 2.7, 0.86); t.label('親仁善鄰', 0, 6.05, 1.36, 1.9, 0.36); });
  g.box(0, 4.42, 0, 2.8, 0.96, 0.42, { color: '#9a6a20' });
  for (const x of [-1.3, 0, 1.3]) lantern(t, x, 3.86, 0, 1.1);
  const p = t.world(0, 3.4, 1);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.4 });
}

// ═══════════════ 船 ═══════════════
// 冰川丸：船頭朝 +z、吃水線 y = 0；黑船身、白上層、黑底紅白帶的煙囪
export const SHIP = { L: 44, beam: 7.6 } as const;
export function hikawa(t: Kitset): void {
  const g = t.flat;
  hull(g, { len: SHIP.L, beam: SHIP.beam, depth: 3.7, color: '#25262b', trim: '#f2eee4', floor: '#a88458', bow: 1.9, stern: 0.9, deck: 3.35 });
  hull(g, { len: SHIP.L * 0.985, beam: SHIP.beam * 0.845, depth: 0.62, color: '#b8342c', trim: '#e8e4da', floor: '#25262b', bow: 0, stern: 0, deck: 0.1 });
  const white = '#f8f6f0';
  const deck = (z: number, y: number, len: number, w: number, h: number, step: number) => {
    g.box(0, y + h / 2, z, w, h, len, { color: white, ao: 0.93 });
    g.box(0, y + h + 0.05, z, w + 0.7, 0.12, len + 0.6, { color: '#d8d4ca', top: '#b89468' });
    for (const s of [-1, 1]) {
      for (let k = -len / 2 + step * 0.6; k < len / 2 - step * 0.3; k += step) t.in((s * w) / 2, y, z + k, (s * Math.PI) / 2, () => t.pane(0, h * 0.36, 0.03, step * 0.5, h * 0.4, 4));
      for (const q of [0.45, 0.85]) g.box(s * (w / 2 + 0.3), y + h + q, z, 0.045, 0.045, len + 0.5, { color: '#ffffff' });
      for (let k = -len / 2; k <= len / 2; k += 1.4) g.box(s * (w / 2 + 0.3), y + h + 0.45, z + k, 0.045, 0.85, 0.045, { color: '#ffffff' });
    }
    for (const s of [-1, 1]) t.in(0, y, z + (s * len) / 2, s > 0 ? 0 : Math.PI, () => { for (let x = -w / 2 + 0.8; x < w / 2 - 0.4; x += 1.1) t.pane(x, h * 0.36, 0.03, 0.62, h * 0.4, 4); });
  };
  deck(-0.6, 3.5, 27, 6, 2, 1.25);
  deck(-1, 5.6, 21, 5.2, 1.9, 1.15);
  deck(6.2, 7.6, 6.4, 5.6, 1.9, 0.9);
  g.box(0, 9.9, 5.4, 3, 0.9, 3, { color: white });
  // 煙囪：黑的，中間白帶夾兩條紅線
  for (const [y, h, c, r] of [[7.5, 2.6, '#1c1c20', 1.5], [10.1, 0.34, '#f6f4ee', 1.52], [10.44, 0.3, '#c8202a', 1.525], [10.74, 0.34, '#f6f4ee', 1.52], [11.08, 0.3, '#c8202a', 1.525], [11.38, 0.34, '#f6f4ee', 1.52], [11.72, 1.5, '#1c1c20', 1.5], [13.2, 0.16, '#33343a', 1.58]] as const) g.cyl(0, y, -1.6, r, r, h, 20, c, 1, '#101014');
  // 桅杆、吊桿、通風管、救生艇
  for (const [z, top] of [[15.4, 19.5], [-15.6, 18.6]] as const) {
    g.cyl(0, 3.4, z, 0.2, 0.09, top - 3.4, 8, '#8a6a44');
    g.box(0, top - 3.6, z, 3.4, 0.1, 0.1, { color: '#6a5034' });
    for (const s of [-1, 1]) for (const d of [-1, 1]) t.rod([s * 0.3, 5, z], [s * 1.6, 9.4, z + d * 4.4], 0.08, 0.05, '#c8b48a');
    for (const s of [-1, 1]) t.rod([s * 3.2, 3.6, z - 1], [0, top - 3.6, z], 0.02, 0.02, '#4a423c');
  }
  for (const [x, z] of [[-1.7, 2.6], [1.7, 2.6], [-1.6, -6.4], [1.6, -6.4]] as const) { g.cyl(x, 7.6, z, 0.24, 0.24, 1.3, 8, white); ball(g, x, 9, z + 0.14, 0.38, white, 0.9, 8, 5); ball(g, x, 9, z + 0.32, 0.27, '#c8202a', 0.9, 8, 5); }
  for (const s of [-1, 1]) for (const z of [-8.6, -4.8, -1, 2.8]) {
    t.in(s * 3, 8.2, z, 0, () => { hull(g, { len: 2.9, beam: 0.95, depth: 0.42, color: '#fbf8f0', trim: '#c8b48a', bow: 0.12, stern: 0.12, deck: 0.2 }); });
    for (const d of [-1.1, 1.1]) t.rod([s * 2.5, 7.6, z + d], [s * 3, 9.1, z + d], 0.05, 0.05, '#e8e4da');
  }
  // 舷窗、船名
  for (const s of [-1, 1]) for (let z = -15; z < 15; z += 1.5) { const half = (SHIP.beam / 2) * (1 - Math.abs((z * 2) / SHIP.L) ** 2.7) ** 0.72; t.gem.box(s * (half * 0.985 + 0.01), 2.5, z, 0.06, 0.26, 0.26, { color: '#ffcf80' }); }
  for (const s of [-1, 1]) t.in(s * 3.2, 0, 14.6, (s * Math.PI) / 2 - s * 0.16, () => t.label('氷川丸', 0, 3.35, 0.36, 3.2, 0.62));
  for (const s of [-1, 1]) t.in(s * 3.25, 0, -14.6, (s * Math.PI) / 2 + s * 0.17, () => t.label('HIKAWA MARU', 0, 3.3, 0.36, 3.6, 0.52));
}
// 滿船飾：船頭 → 前桅頂 → 後桅頂 → 船尾。白天是小旗子，晚上是燈泡
export function dressing(t: Kitset): void {
  const line: V3[] = [[0, 5.9, 21.6], [0, 19.4, 15.4], [0, 18.5, -15.6], [0, 5, -21.6]];
  const FLAG = ['#e8402e', '#f6c945', '#1f5fa8', '#f4f6f8', '#2a8a4a'];
  let k = 0;
  for (let i = 0; i < 3; i += 1) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const n = Math.round(Math.hypot(b[1] - a[1], b[2] - a[2]) / 0.95);
    let was = a;
    for (let j = 1; j <= n; j += 1) {
      const u = j / n;
      const p: V3 = [0, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * (i === 1 ? 2.4 : 0.6), a[2] + (b[2] - a[2]) * u];
      t.rod(was, p, 0.02, 0.02, '#4a423c');
      if (j < n) {
        ball(t.gem, 0, p[1] - 0.06, p[2], 0.13, '#fff0c0', 1, 6, 4);
        t.flat.quad([[0.02, p[1] - 0.72, p[2] - 0.26], [0.02, p[1] - 0.72, p[2] + 0.26], [0.02, p[1] - 0.16, p[2] + 0.26], [0.02, p[1] - 0.16, p[2] - 0.26]], UV1, [FLAG[(k += 1) % 5]!], [1]);
      }
      was = p;
    }
  }
}
// 遊覽船（紅白、兩層）、水上巴士（藍白）：船頭朝 +z
export function cruise(t: Kitset, big: boolean): void {
  const g = t.flat;
  if (big) hull(g, { len: 19, beam: 5, depth: 1.35, color: '#d23a32', trim: '#ffffff', floor: '#c8b48a', bow: 0.9, stern: 0.3, deck: 1.1 });
  else hull(g, { len: 10.5, beam: 3.2, depth: 0.9, color: '#1f6fd0', trim: '#ffffff', floor: '#c8b48a', bow: 0.4, stern: 0.15, deck: 0.7 });
  const cabin = (z: number, y: number, len: number, w: number, h: number) => {
    g.box(0, y + h / 2, z, w, h, len, { color: '#fbfaf6', ao: 0.94 });
    g.box(0, y + h + 0.05, z, w + 0.4, 0.12, len + 0.6, { color: big ? '#d23a32' : '#2a6fb0' });
    for (const s of [-1, 1]) for (let k = -len / 2 + 0.7; k < len / 2 - 0.3; k += 1.15) t.in((s * w) / 2, y, z + k, (s * Math.PI) / 2, () => t.pane(0, h * 0.34, 0.03, 0.84, h * 0.44, 4));
    t.in(0, y, z + len / 2, 0, () => { for (let x = -w / 2 + 0.55; x < w / 2; x += 0.9) t.pane(x, h * 0.34, 0.03, 0.66, h * 0.44, 4); });
  };
  if (big) {
    cabin(-0.6, 1.1, 12.4, 4, 1.7);
    cabin(1.4, 2.95, 7, 3.4, 1.6);
    for (const s of [-1, 1]) { g.box(s * 2, 3.75, -4.4, 0.05, 0.05, 4.6, { color: '#ffffff' }); for (let z = -6.6; z < -2; z += 0.8) g.box(s * 2, 3.35, z, 0.05, 0.8, 0.05, { color: '#ffffff' }); }
    g.cyl(0, 4.6, -1, 0.5, 0.42, 1.3, 12, '#ffffff', 1, '#33343a'); g.cyl(0, 5.2, -1, 0.475, 0.46, 0.34, 12, '#d23a32');
    g.cyl(0, 4.6, 3.6, 0.05, 0.03, 2.2, 6, '#e8e4da');
    for (let i = 0; i < 14; i += 1) for (const s of [-1, 1]) t.gem.box(s * 2.2, 2.75, -6.4 + i * 0.9, 0.1, 0.1, 0.1, { color: WARM });
  } else {
    cabin(-0.5, 0.75, 6.4, 2.5, 1.5);
    t.gem.box(0, 2.6, 2.2, 0.3, 0.2, 0.2, { color: '#ffffff' });
    g.cyl(0, 2.3, -2.4, 0.04, 0.03, 1.2, 5, '#e8e4da');
    g.quad([[0, 3, -2.4], [0, 3, -3.2], [0, 3.45, -3.2], [0, 3.45, -2.4]], UV1, ['#d23a32'], [1]);
  }
}

// ═══════════════ 對岸：港未來 21 ═══════════════
// 一段一段往上收的方塔：[半寬, 高]
function taper(g: Geo, rings: readonly (readonly [number, number])[], color: string, cut: number, corner: string, flat: Geo): void {
  for (let j = 0; j + 1 < rings.length; j += 1) {
    const [[a, y0], [b, y1]] = [rings[j]!, rings[j + 1]!];
    for (let i = 0; i < 4; i += 1) {
      const [s, c] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
      const P = (x: number, z: number, y: number): V3 => [x * c + z * s, y, -x * s + z * c];
      const [ia, ib] = [a * cut, b * cut];
      const k = 0.018;
      g.quad([P(-ia, a, y0), P(ia, a, y0), P(ib, b, y1), P(-ib, b, y1)], [[i * 0.25 - ia * k, y0 * k], [i * 0.25 + ia * k, y0 * k], [i * 0.25 + ib * k, y1 * k], [i * 0.25 - ib * k, y1 * k]], [color], [1]);
      // 四個角：石頭的柱子
      flat.quad([P(ia, a, y0), P(a, ia, y0), P(b, ib, y1), P(ib, b, y1)], UV1, [corner], [1]);
    }
  }
}
// 橫濱地標大廈：往上收窄，頂端中間挖空的皇冠
export function landmark(t: Kitset): void {
  const g = t.flat;
  // 底下的裙樓
  t.tower.box(4, 5, 4, 62, 10, 34, { color: '#e2d8c6', top: '#c8bfae' });
  t.tower.box(4, 11.5, 2, 48, 3, 26, { color: '#eee4d2', top: '#c8bfae' });
  taper(t.tower, [[14, 0], [13.2, 26], [12, 50], [10.4, 68], [9.4, 80]], '#ece4d6', 0.78, '#f4ecde', g);
  // 皇冠：四個角的塊，中間空的
  g.box(0, 80.4, 0, 19.4, 1, 19.4, { color: '#e2d9ca' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * 7, 84.4, z * 7, 5, 8, 5, { color: '#ded5c6' });
  for (const [x, z, w, d] of [[0, 7.6, 1.6, 3], [0, -7.6, 1.6, 3], [7.6, 0, 3, 1.6], [-7.6, 0, 3, 1.6]] as const) g.box(x, 84, z, w, 7, d, { color: '#ded5c6' });
  g.box(0, 88.6, 0, 19.6, 1.2, 19.6, { color: '#f4eee2' });
  t.gem.box(0, 84, 0, 12, 5.6, 12, { color: '#ffe0a0' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) t.gem.box(x * 9, 90, z * 9, 0.9, 0.9, 0.9, { color: '#ff4a4a' });
}
// 皇后廣場：三棟，一棟比一棟矮，屋頂往一邊斜
export function queens(t: Kitset, w: number, d: number, h: number): void {
  const drop = h * 0.12;
  const [x0, x1, z0, z1] = [-w / 2, w / 2, -d / 2, d / 2];
  const k = 0.018;
  const col = '#a9c4d8';
  const g = t.tower;
  g.quad([[x0, 0, z1], [x1, 0, z1], [x1, h - drop, z1], [x0, h, z1]], [[0, 0], [w * k, 0], [w * k, (h - drop) * k], [0, h * k]], [col], [1]);
  g.quad([[x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h - drop, z0]], [[0, 0], [w * k, 0], [w * k, h * k], [0, (h - drop) * k]], [col], [1]);
  g.quad([[x1, 0, z1], [x1, 0, z0], [x1, h - drop, z0], [x1, h - drop, z1]], [[0.3, 0], [0.3 + d * k, 0], [0.3 + d * k, (h - drop) * k], [0.3, (h - drop) * k]], [col], [0.95]);
  g.quad([[x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0]], [[0.3, 0], [0.3 + d * k, 0], [0.3 + d * k, h * k], [0.3, h * k]], [col], [0.95]);
  t.flat.quad([[x0, h, z1], [x1, h - drop, z1], [x1, h - drop, z0], [x0, h, z0]], UV1, ['#e8f0f6'], [1]);
  for (const z of [z0, z1]) t.rod([x0, h + 0.2, z], [x1, h - drop + 0.2, z], 0.4, 0.4, '#f2f7fb');
  t.gem.box(x0 + 0.5, h + 1.2, 0, 0.8, 0.8, 0.8, { color: '#ff4a4a' });
}
// 帆船形的飯店：照 2D 的外形，一層一層往上
export function sail(t: Kitset): void {
  const [H, N, D] = [54, 18, 9];
  // 左邊是鼓起來的帆、右邊幾乎直的
  const left = (v: number) => -17 + 27 * Math.max(0, (v - 0.34) / 0.66) ** 1.55;
  const right = (v: number) => 14 + 1.6 * Math.sin(v * Math.PI) - 2.6 * v;
  const k = 0.018;
  for (let i = 0; i < N; i += 1) {
    const [v0, v1] = [i / N, (i + 1) / N];
    const [a, b, c, d] = [left(v0), right(v0), right(v1), left(v1)];
    const [y0, y1] = [v0 * H, v1 * H];
    for (const s of [-1, 1]) {
      const z = (s * D) / 2;
      const q: [V3, V3, V3, V3] = [[a, y0, z], [b, y0, z], [c, y1, z], [d, y1, z]];
      const uv: UV = [[a * k, y0 * k * 1.4], [b * k, y0 * k * 1.4], [c * k, y1 * k * 1.4], [d * k, y1 * k * 1.4]];
      t.tower.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], s > 0 ? uv : [uv[1]!, uv[0]!, uv[3]!, uv[2]!], ['#f8fafc'], [1]);
    }
    t.flat.quad([[a, y0, -D / 2], [a, y0, D / 2], [d, y1, D / 2], [d, y1, -D / 2]], UV1, ['#ffffff'], [1]);
    t.flat.quad([[b, y0, D / 2], [b, y0, -D / 2], [c, y1, -D / 2], [c, y1, D / 2]], UV1, ['#dde5ec'], [1]);
    for (const z of [-D / 2, D / 2]) t.rod([a, y0, z], [d, y1, z], 0.42, 0.42, '#ffffff');
  }
  t.gem.box(12, H + 1.4, 0, 0.8, 0.8, 0.8, { color: '#ff4a4a' });
  t.flat.cyl(11.8, H, 0, 0.3, 0.12, 5, 6, '#f2f6fa');
  t.tower.box(0, 3.5, 1, 40, 7, 16, { color: '#eef2f6', top: '#d2dae2' });
}
// 弧形的白色飯店、波浪屋頂的會議場
export function curveHotel(t: Kitset): void {
  const N = 10;
  const top = (v: number) => 38 - 15 * v ** 2;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [i / N, (i + 1) / N];
    const [x0, x1] = [-10 + a * 20, -10 + b * 20];
    for (const s of [-1, 1]) { const q: [V3, V3, V3, V3] = [[x0, 0, s * 6], [x1, 0, s * 6], [x1, top(b), s * 6], [x0, top(a), s * 6]]; const uv: UV = [[x0 * 0.018, 0], [x1 * 0.018, 0], [x1 * 0.018, top(b) * 0.018], [x0 * 0.018, top(a) * 0.018]]; t.tower.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], s > 0 ? uv : [uv[1]!, uv[0]!, uv[3]!, uv[2]!], ['#f4f6f8'], [1]); }
    t.flat.quad([[x0, top(a), 6], [x1, top(b), 6], [x1, top(b), -6], [x0, top(a), -6]], UV1, ['#fbfcfd'], [1]);
  }
  t.tower.box(-10, 19, 0, 0.2, 38, 12, { color: '#e6eaee' });
  t.tower.box(10, 11.5, 0, 0.2, 23, 12, { color: '#e6eaee' });
}
export function hallWave(t: Kitset): void {
  t.tower.box(0, 5, 0, 44, 10, 18, { color: '#e6eaf0' });
  for (let i = 0; i < 22; i += 1) { const y = (x: number) => 11 + Math.sin(x * 0.42) * 1.6; const [a, b] = [-23 + i * 2.1, -23 + (i + 1) * 2.1]; t.flat.quad([[a, y(a), 10], [b, y(b), 10], [b, y(b), -10], [a, y(a), -10]], UV1, ['#f8fafc'], [1]); t.flat.quad([[a, y(a) - 1, 10], [b, y(b) - 1, 10], [b, y(b), 10], [a, y(a), 10]], UV1, ['#dfe6ee'], [1]); }
}
// 貨櫃碼頭的紅色起重機
export function crane(t: Kitset): void {
  const c = '#d8483a';
  for (const x of [-4, 4]) for (const z of [-3, 3]) t.flat.box(x, 10, z, 0.9, 20, 0.9, { color: c });
  for (const z of [-3, 3]) t.flat.box(0, 14, z, 9, 0.8, 0.8, { color: c });
  t.flat.box(3, 20.6, 0, 34, 1.4, 1.6, { color: c });
  t.flat.box(2, 25, 0, 0.9, 9, 0.9, { color: c });
  for (const x of [18, -12]) t.rod([2, 29, 0], [x, 21.3, 0], 0.16, 0.16, '#b83a30');
  t.gem.box(2, 30, 0, 0.8, 0.8, 0.8, { color: '#ff4a4a' });
}
// 橫濱海灣大橋：兩座 H 形的白色橋塔、斜張索，沿著 x
export function bayBridge(t: Kitset): void {
  const g = t.flat;
  const deck = 23;
  const c = '#f6f8fa';
  g.box(0, deck, 0, 300, 2.4, 9, { color: c, top: '#a8b0ba', ao: 0.85 });
  for (const x of [-64, 64]) {
    for (const s of [-1, 1]) { g.box(x, 34, s * 6.4, 3.4, 68, 2.6, { color: c }); for (let k = 1; k <= 7; k += 1) for (const d of [-1, 1]) t.rod([x, 66, s * 5.4], [x + d * k * 8.6, deck + 1, s * 4.6], 0.22, 0.22, '#e6ebf0'); }
    for (const y of [20, 48, 66]) g.box(x, y, 0, 3.2, 3, 12.6, { color: c });
    t.gem.box(x, 70, 0, 1.2, 1.2, 1.2, { color: '#ff4a4a' });
    for (const y of [30, 40, 56]) for (const s of [-1, 1]) t.gem.box(x, y, s * 7.8, 1.6, 3.4, 0.2, { color: '#9fc4ff' });
  }
  for (let x = -146; x <= 146; x += 24) if (Math.abs(Math.abs(x) - 64) > 8 && Math.abs(x) > 60) g.box(x, deck / 2 - 1, 0, 2.6, deck, 6, { color: '#dfe5ea' });
  for (let x = -145; x <= 145; x += 7) for (const s of [-1, 1]) t.gem.box(x, deck + 3, s * 4.8, 0.7, 0.7, 0.7, { color: '#ffd8a0' });
}
// 一般的大樓
export const TOWER_TONES = ['#c8d0d8', '#dcd8ce', '#bccad6', '#d2d6dc', '#e2dcd0', '#c4ccd6', '#d8c8b8'];
// 關內的老洋樓：正面朝 +z；一樓拱窗、樓上方窗、石頭簷口（what 是樓的顏色）
export function kaikan(t: Kitset, W: number, D: number, floors: number, color: string, seed: number): void {
  const H = 3.9 + floors * 2.7;
  const n = Math.round(W / 1.9);
  t.wall.box(0, H / 2, -D / 2, W, H, D, { color, ao: 0.86, noBottom: true });
  t.wall.box(0, 0.3, -D / 2, W + 0.2, 0.6, D + 0.2, { color: '#b8ae9c', ao: 0.7 });
  t.wall.box(0, 3.75, -D / 2, W + 0.26, 0.24, D + 0.26, { color: '#f2ead8' });
  t.wall.box(0, H, -D / 2, W + 0.7, 0.36, D + 0.7, { color: '#f2ead8', ao: 0.82 });
  t.roof.box(0, H + 0.5, -D / 2, W - 0.6, 0.8, D - 0.6, { color: '#6a7078' });
  for (let i = 0; i < n; i += 1) {
    const x = ((i + 0.5) / n - 0.5) * (W - 0.5);
    const door = i === (n >> 1);
    archWindow(t, x, door ? 0.1 : 0.75, 1.2, door ? 3.1 : 2.4, door ? 0 : 3, 0.14, '#f7f0df');
    for (let f = 0; f < floors; f += 1) {
      const y = 4.4 + f * 2.7;
      t.pane(x, y, 0.03, 0.95, 1.7, (i * 3 + f * 2 + seed) % 5 === 2 ? 1 : 0);
      t.wall.box(x, y + 1.78, 0.06, 1.3, 0.15, 0.14, { color: '#f7f0df' });
      t.wall.box(x, y - 0.06, 0.1, 1.2, 0.12, 0.22, { color: '#e2d6bc' });
    }
  }
  for (const s of [-1, 1]) t.wall.box(s * (W / 2 - 0.18), H / 2, 0.06, 0.36, H, 0.14, { color: '#f2ead8', noBottom: true });
  for (let i = 0; i < 8; i += 1) t.flat.quad([[-1.6 + i * 0.4, 3.0, 1.2], [-1.2 + i * 0.4, 3.0, 1.2], [-1.2 + i * 0.4, 3.55, 0.08], [-1.6 + i * 0.4, 3.55, 0.08]], UV1, [i % 2 ? '#f4f1e8' : ['#a83a32', '#2f5d46', '#2f4a72'][seed % 3]!], [1]);
}
// 南岸的街：顏色暖一點
export const TOWN_TONES = ['#f2d8b8', '#e6b898', '#f6e6cc', '#d8a488', '#efe0d0', '#dcc4a4', '#f0c8ac'];
export function block(t: Kitset, x: number, z: number, w: number, d: number, h: number, seed: number, ry = 0, tones: readonly string[] = TOWER_TONES): void {
  t.at(x, 0, z, ry);
  t.tower.box(0, h / 2, 0, w, h, d, { color: tones[seed % tones.length]!, top: '#9aa2ac', noBottom: true });
  t.flat.box(w * 0.1, h + 0.7, 0, w * 0.4, 1.4, d * 0.4, { color: '#aab0b8' });
  if (h > 34) t.gem.box(-w * 0.4, h + 0.7, 0, 0.7, 0.7, 0.7, { color: '#ff4a4a' });
}

// ═══════════════ 橋：白色的步道橋（沿著路，外面給中線的點）═══════════════
export function footbridge(t: Kitset, at: (s: number, lat: number) => { x: number; z: number }, h: (s: number) => number, s0: number, s1: number, half: number): void {
  const N = 22;
  t.at(0, 0, 0);
  const P = (s: number, lat: number, dy: number): V3 => { const q = at(s, lat); return [q.x, h(s) + dy, q.z]; };
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [s0 + ((s1 - s0) * i) / N, s0 + ((s1 - s0) * (i + 1)) / N];
    // 橋面：一條一條的木板
    t.wood.quad([P(a, -half, 0.02), P(a, half, 0.02), P(b, half, 0.02), P(b, -half, 0.02)], [[0, a * 1.1], [half * 2.2, a * 1.1], [half * 2.2, b * 1.1], [0, b * 1.1]], [i % 2 ? '#c49a6c' : '#cfa678'], [1], [0, 1, 0]);
    for (const s of [-1, 1]) {
      const e = half + 0.12;
      t.flat.quad([P(a, s * e, -0.62), P(b, s * e, -0.62), P(b, s * e, 0.14), P(a, s * e, 0.14)], UV1, ['#f2f5f8'], [0.8, 0.8, 1, 1]);
      t.flat.quad([P(a, s * e, 0.14), P(b, s * e, 0.14), P(b, s * (half - 0.08), 0.14), P(a, s * (half - 0.08), 0.14)], UV1, ['#ffffff'], [1], [0, 1, 0]);
      for (const [y, r] of [[1.08, 0.05], [0.76, 0.022], [0.46, 0.022]] as const) t.rod(P(a, s * half, y), P(b, s * half, y), r, r, '#f4f7fa');
      t.rod(P(a, s * half, 0.08), P(a, s * half, 1.08), 0.035, 0.035, '#f4f7fa');
      // 扶手下的一排小燈
      if (i % 2) { const q = P((a + b) / 2, s * (half - 0.06), 0.24); t.gem.box(q[0], q[1], q[2], 0.1, 0.06, 0.1, { color: '#fff0cc' }); }
    }
    t.flat.quad([P(a, -half, -0.6), P(a, half, -0.6), P(b, half, -0.6), P(b, -half, -0.6)], UV1, ['#8a94a0'], [0.7], [0, -1, 0]);
  }
  for (const s of [s0, s1]) for (const l of [-1, 1]) { const q = at(s, l * (half + 0.18)); t.at(q.x, 0, q.z); t.wall.box(0, 0.6, 0, 0.5, 1.2, 0.5, { color: '#e4dccc', ao: 0.7 }); ball(t.gem, 0, 1.36, 0, 0.17, '#d6c29a', 1, 14, 9); }
}
// 海鷗：翅膀的 y 用來拍動
export function gull(g: Geo): void {
  g.at(0, 0, 0);
  ball(g, 0, 0, 0, 0.1, '#ffffff', 0.8, 7, 4);
  g.box(0, 0, 0.13, 0.05, 0.05, 0.12, { color: '#f0c060' });
  for (const s of [-1, 1]) for (const [a, b, ya, yb] of [[0.05, 0.34, 0, 0.18], [0.34, 0.68, 0.18, 0.1]] as const) g.quad([[s * a, ya, 0.11], [s * b, yb, 0.05], [s * b, yb, -0.08], [s * a, ya, -0.11]], UV1, ['#f4f6f8'], [1], [0, 1, 0]);
}
