// 高美濕地的造型：貼圖、海堤（草坡、石階、堤頂、消波塊）、紅白條紋的高美燈塔、遊客服務站、入口牌、攤販區的桌椅陽傘、停車場和候車亭、
// 木棧道和看夕陽的平台、泥灘（濕的地方映著天空）、雲林莞草、招潮蟹、白鷺鷥、小水鳥、木麻黃、對岸、星空。顏色和招牌文字都照 2D 的 gaomeiArt.ts。
import { BackSide, BufferGeometry, Color, CustomBlending, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, OneFactor, ShaderMaterial, SphereGeometry, Vector3, type MeshLambertMaterial, type Texture, type Vector2 } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { BOARD, CREST, DECK, DIKE, LENGTH, MARKS, STAIR, STEP, dikeY, heightAt, mudAt, shoreX, stepY, toWorld } from './gaomeiPath';

export type V3 = [number, number, number];
type UV = [number, number][];
type P2 = readonly [number, number];
const UV1: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const WOOD = { hi: '#d0a472', base: '#b88a58', mid: '#8f6440', dark: '#6a4628', deep: '#4a3220' };
const IRON = '#3a3d45';
const RED = '#c8352b';
const CREAM = '#f3efe6';

// ═══════════════ 貼圖 ═══════════════
const speckle = (size: number, base: string, tones: readonly string[], n: number, seed: number, w = 2) => (): Texture => tile(paint(size, size, (c, r) => {
  px(c, base, 0, 0, size, size);
  for (let i = 0; i < n; i += 1) px(c, pick(tones, r()), Math.floor(r() * size), Math.floor(r() * size), 1 + Math.floor(r() * w), 1);
}, seed));
export const concreteTexture = speckle(64, '#e9e5dc', ['#ddd8cd', '#f4f1ea', '#d2ccc0', '#e2ddd2', '#fbf9f4'], 700, 21, 3);
export const turfTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#7fa656', 0, 0, 128, 128);
  for (let i = 0; i < 3000; i += 1) px(c, pick(['#7aa354', '#95bb6a', '#6e9a4a', '#a2c478', '#86ad5e', '#668f44'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 1 + Math.floor(r() * 3));
  for (let i = 0; i < 34; i += 1) px(c, pick(['#f4e26a', '#f6f2e8', '#d690d0'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 2);
}, 63));
// 廣場、堤頂的石板
const slabs = (seed: number, tones: readonly string[], joint: string) => (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, joint, 0, 0, 128, 128);
  for (let row = 0; row < 8; row += 1) for (let k = -1; k < 6; k += 1) {
    const x = k * 24 + (row % 2) * 12 + 4;
    px(c, pick(tones, r()), x, row * 16, 23, 15);
    px(c, 'rgba(255,255,255,0.22)', x, row * 16, 23, 1);
    for (let i = 0; i < 6; i += 1) px(c, pick(['rgba(255,255,255,0.18)', 'rgba(90,72,52,0.12)'], r()), x + Math.floor(r() * 20), row * 16 + 1 + Math.floor(r() * 13), 1 + Math.floor(r() * 3), 1);
  }
}, seed));
export const plazaTexture = slabs(3, ['#ddd2bc', '#d3c7ae', '#e6dcc8', '#d9ccb2', '#cfc2a8'], '#b3a68c');
export const crestTexture = slabs(9, ['#d4cec1', '#c9c2b4', '#ddd8cc', '#d0c9bb'], '#aaa292');
export const roadTexture = speckle(64, '#64676e', ['#5b5e65', '#6d7077', '#55585e', '#767981'], 800, 9);
// 泥灘：沙紋、蟹洞旁邊的小沙球、鳥的腳印
export const mudTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#e2dcd2', 0, 0, 128, 128);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#d6cfc3', '#ece7de', '#cbc3b6', '#dcd5c9'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 2 + Math.floor(r() * 4), 1);
  for (let i = 0; i < 46; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    for (let k = 0; k < 9; k += 1) { const yy = Math.round(y + Math.sin(k * 0.9) * 1.6 + 128) % 128; px(c, '#b9b0a2', Math.round(x + k * 3) % 128, yy, 3, 1); px(c, '#f3efe7', Math.round(x + k * 3) % 128, (yy + 1) % 128, 3, 1); }
  }
  for (let i = 0; i < 90; i += 1) px(c, '#a89e8f', Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
  for (let t = 0; t < 5; t += 1) {
    let [x, y] = [r() * 110, r() * 110];
    const [dx, dy] = [(r() - 0.5) * 9, (r() - 0.5) * 9];
    for (let k = 0; k < 8; k += 1) { const X = Math.round(x + (k % 2) * 4) & 127; const Y = Math.round(y) & 127; px(c, '#8f8577', X, Y, 1, 3); px(c, '#8f8577', X - 1, Y, 1, 1); px(c, '#8f8577', X + 1, Y, 1, 1); x += dx; y += dy; }
  }
}, 7100));
// 一叢雲林莞草：直直的三角形莖，尖端有咖啡色的小穗
export const sedgeTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 30; i += 1) {
    const x0 = 3 + r() * 26;
    const h = 15 + r() * 15;
    const lean = (r() - 0.35) * 7;
    const col = pick(['#4f7f34', '#5f9140', '#6fa24a', '#83b558', '#94c066'], r());
    for (let k = 0; k < h; k += 1) px(c, col, Math.round(x0 + lean * (k / h) ** 2), 31 - k, 1, 1);
    if (r() < 0.34) { const x = Math.round(x0 + lean); px(c, '#a88c4a', x - 1, 31 - Math.round(h), 2, 3); px(c, '#c4a860', x, 30 - Math.round(h), 1, 1); }
  }
}, 500));
// 木麻黃：一串串往下垂的細針葉
export const needleTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 46; i += 1) {
    const [x, y] = [2 + r() * 27, r() * 17];
    const col = pick(['#35583a', '#3f6440', '#476e46', '#4f7a4c', '#5f8a56'], r());
    const n = 7 + r() * 8;
    for (let k = 0; k < n; k += 1) px(c, col, Math.round(x + Math.sin(k * 0.4 + i) * 0.7), Math.round(y + k), 1, 1);
  }
}, 12));

// ── 招牌：一張圖，用 [x, y, 寬, 高] 拿 ──
const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
export const SIGN = { gate: [0, 0, 384, 112], hut: [0, 116, 256, 40], bus: [0, 160, 256, 40], board: [260, 116, 252, 148], flag0: [392, 0, 48, 112], flag1: [444, 0, 48, 112], park: [0, 204, 56, 56], man: [62, 204, 40, 56], lady: [106, 204, 40, 56], map: [150, 204, 100, 56] } as const;
const SW = 512;
const SH = 268;
export const signTexture = (): Texture => cutout(paint(SW, SH, (c) => {
  const word = (s: string, x: number, y: number, size: number, col: string, gap = 0) => {
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${size}px ${FONT}`;
    if (gap) [...s].forEach((ch, i) => c.fillText(ch, x + (i - (s.length - 1) / 2) * gap, y)); else c.fillText(s, x, y);
  };
  // 入口牌：左邊是夕陽、海、風車
  px(c, '#f4ead2', 0, 0, 384, 112);
  for (let y = 0; y < 112; y += 4) px(c, ['#fbd8b0', '#fad0a4', '#f8c496', '#f6b886', '#f5ac78', '#f3a46e'][Math.min(5, Math.floor(y / 14))]!, 0, y, 104, 4);
  c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(42, 72, 19, 0, 7); c.fill();
  px(c, '#5f7fa4', 0, 80, 104, 32);
  for (let i = 0; i < 6; i += 1) px(c, '#ffe2ac', 42 - 15 + i * 2, 84 + i * 4, 30 - i * 4, 2);
  for (const [x, h, L] of [[82, 52, 24], [62, 32, 14]] as const) {
    px(c, '#ffffff', x - 1, 82 - h, 3, h);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    for (let k = 0; k < 3; k += 1) { const a = 0.5 + (k * Math.PI * 2) / 3; c.beginPath(); c.moveTo(x, 82 - h); c.lineTo(x + Math.cos(a) * L, 82 - h + Math.sin(a) * L); c.stroke(); }
  }
  word('高美濕地', 244, 46, 52, '#2f4a6a', 62);
  word('GAOMEI WETLANDS', 244, 91, 21, '#8a5a32');
  px(c, '#2f5a3a', 0, 116, 256, 40); word('遊客服務站', 128, 137, 29, '#f4ecd0', 42);
  px(c, '#1f5fa8', 0, 160, 256, 40); px(c, '#3a7ac8', 0, 160, 256, 4); word('高美濕地', 128, 182, 28, '#ffffff', 40);
  // 解說牌：雲林莞草、招潮蟹
  px(c, '#f2ecd8', 260, 116, 252, 148);
  word('高美濕地', 386, 138, 26, '#3a5a2a', 32);
  for (let i = 0; i < 16; i += 1) px(c, ['#5f9140', '#6fa24a', '#4f7f34'][i % 3]!, 282 + i * 5, 172 + ((i * 7) % 5) * 5, 3, 56 - ((i * 7) % 5) * 5);
  px(c, '#a89a80', 276, 228, 96, 5);
  px(c, '#4a5a70', 412, 194, 42, 22); px(c, '#6c7e96', 416, 194, 34, 6); px(c, '#2a2420', 420, 184, 4, 10); px(c, '#2a2420', 442, 184, 4, 10);
  px(c, '#f08a3a', 456, 172, 28, 18); px(c, '#f08a3a', 454, 188, 8, 14); px(c, '#f08a3a', 400, 200, 10, 8);
  for (let i = 0; i < 3; i += 1) { px(c, '#3a3430', 402 + i * 5, 216 + i * 3, 10, 3); px(c, '#3a3430', 452 - i * 2, 216 + i * 3, 12, 3); }
  for (const [x, w] of [[278, 92], [398, 94]] as const) for (let i = 0; i < 3; i += 1) px(c, '#b7ab90', x, 240 + i * 7, w - i * 18, 3);
  // 直立旗
  for (const [x, col, a, b] of [[392, RED, '米', '糕'], [444, '#7b4fb0', '芋', '酥']] as const) { px(c, col, x, 0, 48, 112); px(c, '#ffffff', x, 0, 48, 5); word(a, x + 24, 38, 36, '#fff6d8'); word(b, x + 24, 80, 36, '#fff6d8'); }
  px(c, '#1f5fa8', 0, 204, 56, 56); word('P', 28, 234, 46, '#ffffff');
  for (const [x, col] of [[62, '#2f6ab0'], [106, '#c84a4a']] as const) { px(c, col, x, 204, 40, 56); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + 20, 217, 6, 0, 7); c.fill(); px(c, '#ffffff', x + 13, 225, 14, 16); if (col === '#c84a4a') px(c, '#ffffff', x + 9, 234, 22, 8); px(c, '#ffffff', x + 15, 241, 4, 13); px(c, '#ffffff', x + 21, 241, 4, 13); }
  px(c, '#e8f2f8', 150, 204, 100, 56); px(c, '#3a7ac8', 158, 230, 84, 4); for (let i = 0; i < 6; i += 1) px(c, i === 5 ? RED : '#1f5fa8', 157 + i * 16, 227, 7, 10);
}, 1));

// ═══════════════ 一整組一起移動的網格 ═══════════════
export class Parts {
  stone = new Geo(0.5);
  wood = new Geo(0.9);
  flat = new Geo();
  gem = new Geo();
  lens = new Geo();
  sign = new Geo();
  leaf = new Geo();
  bark = new Geo(0.5);
  all = [this.stone, this.wood, this.flat, this.gem, this.lens, this.sign, this.leaf, this.bark];
  private base = new Matrix4();
  private tmp = new Matrix4();
  at(x: number, y: number, z: number, ry = 0): this { this.base.makeRotationY(ry).setPosition(x, y, z); this.home(); return this; }
  home(): void { for (const g of this.all) g.m.copy(this.base); }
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
  label(name: keyof typeof SIGN, x: number, y: number, z: number, w: number, h: number): void {
    const [sx, sy, sw, sh] = SIGN[name];
    const [u0, u1, v0, v1] = [(sx + 0.5) / SW, (sx + sw - 0.5) / SW, 1 - (sy + sh - 0.5) / SH, 1 - (sy + 0.5) / SH];
    this.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
  }
}
// 夜裡自己亮一點，越靠近地面越亮（引擎只點亮最近幾盞燈）
export function washed(m: MeshLambertMaterial, wash: { value: Color }): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uWash = wash;
    sh.vertexShader = `varying float vWashY;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWashY = (modelMatrix * vec4(position, 1.0)).y;');
    sh.fragmentShader = `uniform vec3 uWash;\nvarying float vWashY;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uWash * (.3 + .7 * exp(-max(0., vWashY) * .14));');
  };
  m.customProgramCacheKey = () => `${key}-gm`;
  return m;
}
export function ball(g: Geo, x: number, y: number, z: number, r: number, color: string, ky = 1, n = 10, m = 6, kz = 1): void {
  const P = (i: number, j: number): V3 => { const [a, b] = [(i / n) * Math.PI * 2, (j / m) * Math.PI - Math.PI / 2]; return [x + Math.sin(a) * Math.cos(b) * r, y + Math.sin(b) * r * ky, z + Math.cos(a) * Math.cos(b) * r * kz]; };
  for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) {
    const q = P(i + 0.5, j + 0.5);
    g.quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], UV1, [color], [0.82 + (j / m) * 0.22], [q[0] - x, (q[1] - y) / ky, (q[2] - z) / kz]);
  }
}
// 旋轉體：[半徑, 高度] 一圈一圈接起來，n 邊形（八角塔 n = 8，每一面是平的）
function lathe(g: Geo, profile: readonly P2[], n: number, color: (ring: number) => string, turn = 0): void {
  for (let j = 0; j + 1 < profile.length; j += 1) for (let i = 0; i < n; i += 1) {
    const [p, q] = [profile[j]!, profile[j + 1]!];
    const P = (k: number, c: P2): V3 => { const a = (k / n) * Math.PI * 2 + turn; return [Math.sin(a) * c[0], c[1], Math.cos(a) * c[0]]; };
    const w = (2 * Math.PI * p[0]) / n;
    g.quad([P(i, p), P(i + 1, p), P(i + 1, q), P(i, q)], [[0, p[1] * 0.5], [w * 0.5, p[1] * 0.5], [w * 0.5, q[1] * 0.5], [0, q[1] * 0.5]], [color(j)], [1]);
  }
}

// ═══════════════ 地：草地、廣場、停車場、海堤 ═══════════════
export interface Floors { turf: Geo; plaza: Geo; crest: Geo; road: Geo }
const sheet = (g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, k: number, color = '#ffffff') => g.quad([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [[x0 * k, -z1 * k], [x1 * k, -z1 * k], [x1 * k, -z0 * k], [x0 * k, -z0 * k]], [color], [1], [0, 1, 0], true);
export function floors(t: Parts, f: Floors): void {
  const r = seeded(31);
  // 東邊的田：一塊一塊深淺不同，中間是田埂和水溝
  for (let x = -276; x < 268; x += 34) for (let z = 58; z < 290; z += 26) {
    sheet(f.turf, x, x + 34, z, z + 26, -0.08, 0.13, '#a9a27c');
    sheet(f.turf, x + 1, x + 33, z + 1, z + 25, -0.05, 0.13, pick(['#c4d088', '#a8c47c', '#d8d890', '#b4cc8c', '#98b870'], r()));
  }
  for (let x = -276; x < 268; x += 16) sheet(f.turf, x, x + 16, DIKE.land, 58, -0.03, 0.13);
  sheet(f.plaza, -25, 6.5, DIKE.land, 38, 0, 0.13);
  sheet(f.plaza, 6.5, 12, 15.6, 24, 0, 0.13);
  // 廣場的邊：一條石頭
  for (const [x, z, w, d] of [[-25, 24.8, 0.24, 26.4], [6.5, 13.6, 0.24, 4], [6.5, 31, 0.24, 14], [9.3, 24, 5.6, 0.24], [9.3, 15.6, 5.6, 0.24]] as const) { t.at(x, 0, z); t.stone.box(0, 0.05, 0, w, 0.16, d, { color: '#cfc4ae' }); }
  // 停車場、公路
  sheet(f.road, -25, 6.5, 38, 47, 0.004, 0.16);
  sheet(f.road, -276, 268, 48.6, 56, 0.004, 0.16, '#e2e2e2');
  sheet(f.road, -8, -3, 47, 49, 0.004, 0.16);
  sheet(f.plaza, -25, -8, 47, 48.6, 0.05, 0.13, '#e6e4de');
  sheet(f.plaza, -3, 20, 47, 48.6, 0.05, 0.13, '#e6e4de');
  t.at(0, 0, 0);
  for (let x = -24.6; x < 7; x += 2.9) t.flat.box(x, 0.008, 40.6, 0.1, 0.006, 4.6, { color: '#f0f0ee' });
  t.flat.box(-9.3, 0.008, 38.4, 31, 0.006, 0.1, { color: '#f0f0ee' });
  for (const z of [49, 55.6]) t.flat.box(-4, 0.008, z, 540, 0.006, 0.12, { color: '#f0f0ee' });
  for (let x = -120; x < 120; x += 6) t.flat.box(x, 0.008, 52.3, 3, 0.006, 0.14, { color: '#e0b432' });
}

// 海堤：一段一段的長條；石階、木階的地方開口
export function seawall(t: Parts, f: Floors): void {
  const { land, top0, top1, sea, foot } = DIKE;
  const run = Math.hypot(land - top0, CREST);
  const wet = Math.hypot(top1 - sea, CREST - foot);
  const [a, b] = [STAIR.x - STAIR.half, STAIR.x + STAIR.half];
  const strip = (x0: number, x1: number, grass: boolean) => {
    const k = 0.13;
    if (grass) f.turf.quad([[x0, 0, land], [x1, 0, land], [x1, CREST, top0], [x0, CREST, top0]], [[x0 * k, 0], [x1 * k, 0], [x1 * k, run * k], [x0 * k, run * k]], ['#ffffff'], [0.92, 0.92, 1, 1], undefined, true);
    sheet(f.crest, x0, x1, top1, top0, CREST, 0.14);
    // 靠海的斜坡：一階一階的水泥
    t.at(0, 0, 0);
    const N = 9;
    for (let i = 0; i < N; i += 1) {
      const [u, v] = [i / N, (i + 1) / N];
      const [z0, z1, y0, y1] = [top1 + (sea - top1) * u, top1 + (sea - top1) * v, CREST + (foot - CREST) * u, CREST + (foot - CREST) * v];
      const tone = i > 6 ? '#8f9474' : i > 5 ? '#a3a38c' : i % 2 ? '#bdb7aa' : '#c8c2b5';
      t.stone.quad([[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]], [[x1 * 0.5, 0], [x0 * 0.5, 0], [x0 * 0.5, 0.2], [x1 * 0.5, 0.2]], [tone], [0.78], [0, 0, -1], true);
      t.stone.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0 * 0.5, 0], [x1 * 0.5, 0], [x1 * 0.5, wet / N / 2], [x0 * 0.5, wet / N / 2]], [tone], [1], [0, 1, 0], true);
    }
  };
  const cuts = [-262, -190, -130, -86, -56, -36, -24, a, b, -6, -1.75, 1.75, 6, 14, 26, 40, 66];
  for (let i = 0; i + 1 < cuts.length; i += 1) {
    const [x0, x1] = [cuts[i]!, cuts[i + 1]!];
    strip(x0, x1, x0 !== a);
    if (x0 === -1.75) continue;
    // 堤頂靠海那邊的矮牆：比坐著的視線低
    t.at((x0 + x1) / 2, CREST, top1 + 0.12);
    t.stone.box(0, 0.19, 0, x1 - x0, 0.38, 0.24, { color: '#aaa497', ao: 0.8 });
    t.stone.box(0, 0.41, 0, x1 - x0, 0.09, 0.34, { color: '#e8e3d8' });
  }
  // 靠陸地那邊一條收邊石
  for (const [x0, x1] of [[-262, a], [b, 66]] as const) { t.at((x0 + x1) / 2, CREST, top0 - 0.1); t.stone.box(0, 0.02, 0, x1 - x0, 0.12, 0.26, { color: '#dcd6ca' }); }
  // ── 石階：每一階跟腳踩的高度一樣 ──
  t.at(0, 0, 0);
  for (let s = Math.floor(MARKS.stair0 / STEP) * STEP; s < MARKS.stair1 + 0.4; s += STEP) {
    const y = stepY(s + STEP / 2) - 0.02;
    if (y < 0.02) continue;
    const z = 33.5 - s - STEP / 2;
    t.stone.box(STAIR.x, y - 0.14, z, STAIR.half * 2, 0.28, STEP + 0.02, { color: '#cbc4b4', top: '#e2dccd', ao: 0.74 });
    t.stone.box(STAIR.x, y - 0.012, z + STEP / 2, STAIR.half * 2 - 0.3, 0.03, 0.05, { color: '#f2ecde' });
  }
  for (const s of [-1, 1]) {
    const x = STAIR.x + s * (STAIR.half + 0.16);
    const H = 0.3;
    t.stone.quad([[x - 0.16, H, land + 0.2], [x + 0.16, H, land + 0.2], [x + 0.16, CREST + H, top0], [x - 0.16, CREST + H, top0]], [[0, 0], [0.16, 0], [0.16, run / 2], [0, run / 2]], ['#dcd5c6'], [1]);
    for (const e of [-0.16, 0.16]) { const p: [V3, V3, V3, V3] = [[x + e, -0.1, land + 0.2], [x + e, CREST - 0.1, top0], [x + e, CREST + H, top0], [x + e, H, land + 0.2]]; t.stone.quad(e > 0 ? p : [p[1], p[0], p[3], p[2]], [[0, 0], [run / 2, 0], [run / 2, 0.2], [0, 0.2]], ['#bdb6a6'], [0.9]); }
    t.stone.box(x, 0.3, land + 0.36, 0.46, 0.8, 0.46, { color: '#d2cbbb', top: '#ece6d8', ao: 0.75 });
    t.stone.box(x, CREST + 0.24, top0 - 0.1, 0.46, 0.52, 0.46, { color: '#d2cbbb', top: '#ece6d8', ao: 0.75 });
  }
}
// 消波塊：四隻胖胖的腳（一塊 88 個三角形）
export function tetrapod(): BufferGeometry {
  const g = new Geo(0.5);
  const legs: V3[] = [[0, 1, 0], [0.94, -0.34, 0], [-0.47, -0.34, 0.82], [-0.47, -0.34, -0.82]];
  for (const d of legs) {
    limb(g, new Vector3(0, 0, 0), new Vector3(...d).multiplyScalar(0.86), 0.33, 0.22, '#c9c4b8');
    g.cyl(0, 0.855, 0, 0.22, 0.17, 0.05, 7, '#dcd8cd', 1, '#e4e0d6');
  }
  return g.build();
}

// ═══════════════ 高美燈塔 ═══════════════
// 八角塔、七段紅白條紋、陽台、燈室、紅色圓頂；光從 LENS_Y 高的地方出來
export const LENS_Y = 9.35;
export function lighthouse(t: Parts): void {
  const O = Math.PI / 8;
  const g = t.stone;
  lathe(g, [[2.2, 0], [2.2, 0.42], [1.72, 0.42], [1.72, 0.84], [0.01, 0.84]], 8, (j) => (j % 2 ? '#e2ddd2' : '#bab5a9'), O);
  const [y0, y1, r0, r1] = [0.84, 8.1, 1.28, 0.84];
  const N = 7;
  for (let i = 0; i < N; i += 1) {
    const at = (u: number): P2 => [r0 + (r1 - r0) * u, y0 + (y1 - y0) * u];
    lathe(g, [at(i / N), at((i + 1) / N)], 8, () => (i % 2 ? CREAM : RED), O);
  }
  // 門、小窗：貼在朝廣場的那一面
  const face = (y: number) => (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * Math.cos(O);
  t.flat.box(0, 1.62, face(1.6) + 0.02, 0.86, 1.56, 0.1, { color: '#e8e2d4' });
  t.wood.box(0, 1.56, face(1.6) + 0.06, 0.66, 1.42, 0.08, { color: '#5a4436' });
  t.flat.cyl(0.22, 1.5, face(1.6) + 0.12, 0.03, 0.03, 0.06, 6, '#e0b03a');
  for (let i = 0; i < 2; i += 1) t.stone.box(0, 0.32 - i * 0.2, 1.86 + i * 0.32 + 0.1, 1.1, 0.24, 0.36, { color: '#d6d0c2' });
  for (const y of [3.7, 6]) { t.flat.box(0, y, face(y) + 0.02, 0.46, 0.7, 0.12, { color: CREAM }); t.lens.box(0, y, face(y) + 0.05, 0.3, 0.52, 0.1, { color: '#9fb4c4' }); t.flat.box(0, y, face(y) + 0.11, 0.03, 0.52, 0.02, { color: CREAM }); }
  // 陽台：托架、地板、欄杆
  const Y = 8.1;
  lathe(g, [[0.84, Y - 0.3], [1.36, Y], [1.42, Y], [1.42, Y + 0.12], [0.6, Y + 0.12]], 8, () => '#5a616e', O);
  for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2 + O; const q = i % 2 ? 1.3 * Math.cos(O) : 1.3; t.flat.box(Math.sin(a) * q, Y + 0.44, Math.cos(a) * q, 0.035, 0.66, 0.035, { color: '#2f3540' }); }
  for (const y of [0.42, 0.78]) for (let i = 0; i < 8; i += 1) { const [a, b] = [(i / 8) * Math.PI * 2 + O, ((i + 1) / 8) * Math.PI * 2 + O]; t.rod([Math.sin(a) * 1.3, Y + y, Math.cos(a) * 1.3], [Math.sin(b) * 1.3, Y + y, Math.cos(b) * 1.3], 0.025, 0.025, '#2f3540'); }
  // 燈室、圓頂
  lathe(g, [[0.72, Y + 0.12], [0.72, Y + 0.6]], 8, () => CREAM, O);
  lathe(t.lens, [[0.64, Y + 0.6], [0.64, Y + 1.75]], 8, () => '#ffffff', O);
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + O; t.flat.box(Math.sin(a) * 0.67, Y + 1.18, Math.cos(a) * 0.67, 0.05, 1.16, 0.05, { color: '#2f3540' }); }
  lathe(g, [[0.9, Y + 1.72], [0.92, Y + 1.82], [0.8, Y + 2.14], [0.54, Y + 2.42], [0.2, Y + 2.58], [0.02, Y + 2.62]], 16, (j) => (j < 1 ? '#9a2620' : j > 2 ? '#e0584a' : RED));
  t.flat.cyl(0, Y + 2.58, 0, 0.03, 0.02, 0.5, 6, '#2f3540');
  ball(t.flat, 0, Y + 3.1, 0, 0.09, '#2f3540', 1, 8, 5);
}
// 光束：一根越來越淡的長錐子，邊緣和近的一頭都是淡的
export function beamMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor,
    uniforms: { uTint: { value: new Color('#fff0c4') }, uK: { value: 0.34 } },
    vertexShader: 'varying float vU; varying vec3 vN; varying vec3 vP; void main(){ vU = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); vP = p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 uTint; uniform float uK; varying float vU; varying vec3 vN; varying vec3 vP; void main(){ float e = abs(dot(normalize(vN), normalize(vP))); float a = smoothstep(.0, .75, e) * pow(clamp(1. - vU, 0., 1.), 1.7) * smoothstep(0., .03, vU) * smoothstep(3., 14., length(vP)); gl_FragColor = vec4(uTint * a * uK, 0.); }',
  });
}
export function beamGeometry(len: number, r0: number, r1: number): BufferGeometry {
  const g = new BufferGeometry();
  const [pos, nor, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const N = 20;
  for (let i = 0; i <= N; i += 1) for (const u of [0, 1]) {
    const a = (i / N) * Math.PI * 2;
    const r = r0 + (r1 - r0) * u;
    pos.push(Math.cos(a) * r, Math.sin(a) * r, u * len);
    nor.push(Math.cos(a), Math.sin(a), -(r1 - r0) / len);
    uv.push(i / N, u);
    if (i < N && !u) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ═══════════════ 廣場上的東西 ═══════════════
// 木板條的長椅，面朝 +z；椅面 0.46
export function bench(t: Parts, w = 1.5): void {
  for (const z of [-0.16, 0, 0.16]) t.wood.box(0, 0.46, z + 0.04, w, 0.05, 0.13, { color: '#a8703f', top: '#c08a54', along: true });
  for (const y of [0.64, 0.8]) t.wood.box(0, y, -0.25 - (y - 0.6) * 0.18, w, 0.11, 0.04, { color: '#8a5a32', top: '#b5804a', along: true });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.12);
    t.flat.box(x, 0.22, 0.2, 0.05, 0.44, 0.05, { color: IRON });
    t.flat.box(x, 0.42, -0.24, 0.05, 0.86, 0.05, { color: IRON });
    t.flat.box(x, 0.415, -0.02, 0.05, 0.04, 0.46, { color: IRON });
    t.flat.box(x, 0.64, 0, 0.05, 0.04, 0.48, { color: '#4a4d55' });
    t.flat.box(x, 0.54, 0.21, 0.05, 0.2, 0.05, { color: IRON });
  }
}
// 入口牌：木框、屋簷，正面 +z
export function gateSign(t: Parts): void {
  for (const x of [-1.72, 1.72]) { t.wood.box(x, 1.05, 0, 0.2, 2.1, 0.2, { color: '#7a5432', ao: 0.7 }); t.stone.box(x, 0.1, 0, 0.42, 0.24, 0.42, { color: '#b5ae9f' }); }
  t.wood.box(0, 1.58, 0, 3.94, 1.2, 0.14, { color: WOOD.dark, along: true });
  t.wood.box(0, 2.24, 0, 4.2, 0.1, 0.42, { color: WOOD.mid, top: '#a8764c', along: true });
  t.label('gate', 0, 1.57, 0.08, 3.6, 1.05);
  t.wood.box(0, 0.8, 0, 3.3, 0.1, 0.1, { color: WOOD.dark, along: true });
}
// 花、草：路邊一小叢一小叢
export function flowerBed(t: Parts, x0: number, x1: number, z0: number, z1: number, n: number, seed: number, lift = 0): void {
  const r = seeded(seed);
  t.at(0, 0, 0);
  for (let i = 0; i < n; i += 1) {
    const [x, z] = [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)];
    const y = dikeY(z) + lift;
    for (let k = 0; k < 3; k += 1) t.flat.box(x + (k - 1) * 0.07, y + 0.12, z + (r() - 0.5) * 0.14, 0.03, 0.26, 0.03, { color: '#5f8f42' });
    t.flat.box(x, y + 0.29, z, 0.1, 0.09, 0.1, { color: pick(['#f4e26a', '#f6f2e8', '#d690d0', '#f0a860'], r()) });
  }
}
// 石頭花台
export function planter(t: Parts, x: number, z: number, w: number, seed: number): void {
  t.at(x, 0, z);
  t.stone.box(0, 0.17, 0, w, 0.34, 0.9, { color: '#c8beac', top: '#dcd4c4' });
  t.flat.box(0, 0.345, 0, w - 0.2, 0.02, 0.7, { color: '#6a5442' });
  flowerBed(t, x - w / 2 + 0.2, x + w / 2 - 0.2, z - 0.28, z + 0.28, Math.round(w * 9), seed, 0.34);
}
// 圓桌、陽傘、塑膠凳；凳子在 (sx, sz)
export function table(t: Parts, color: string, stools: readonly P2[]): void {
  const g = t.flat;
  g.cyl(0, 0, 0, 0.3, 0.26, 0.05, 12, '#6a7080', 1, '#7a8090');
  g.cyl(0, 0.05, 0, 0.05, 0.05, 0.62, 8, '#9aa3b2');
  g.cyl(0, 0.66, 0, 0.62, 0.64, 0.05, 20, '#b4bbc7', 0.9, '#e2e5ec');
  // 免洗碗、醬料瓶
  g.cyl(-0.3, 0.71, 0.16, 0.08, 0.12, 0.07, 10, '#f4f1e8', 0.9, '#8a5230');
  g.cyl(0.26, 0.71, 0.2, 0.09, 0.11, 0.05, 10, '#f4f1e8', 0.9, '#c8a0e0');
  g.cyl(0.12, 0.71, -0.24, 0.035, 0.03, 0.17, 8, '#c62828');
  g.cyl(0.21, 0.71, -0.2, 0.035, 0.03, 0.15, 8, '#e8b03a');
  g.cyl(0, 0.7, 0, 0.025, 0.025, 1.72, 6, '#e8e4da');
  // 傘面：八片，深淺兩色輪流，邊緣垂一截
  const N = 8;
  const [R, y0, y1] = [1.42, 2.06, 2.52];
  for (let i = 0; i < N; i += 1) {
    const P = (k: number, q: number, y: number): V3 => { const a = (k / N) * Math.PI * 2; return [Math.sin(a) * q, y, Math.cos(a) * q]; };
    const c = i % 2 ? '#f4efe2' : color;
    const [m, my] = [R * 0.55, y0 + (y1 - y0) * 0.66];
    g.quad([P(i, R, y0), P(i + 1, R, y0), P(i + 1, m, my), P(i, m, my)], UV1, [c], [0.94, 0.94, 1, 1]);
    g.quad([P(i, m, my), P(i + 1, m, my), [0, y1, 0], [0, y1, 0]], UV1, [c], [1]);
    g.quad([P(i, R, y0 - 0.13), P(i + 1, R, y0 - 0.13), P(i + 1, R, y0), P(i, R, y0)], UV1, [c], [0.86]);
  }
  ball(g, 0, y1 + 0.03, 0, 0.05, '#e8e4da', 1, 6, 4);
  for (const [x, z] of stools) {
    g.cyl(x, 0.39, z, 0.18, 0.17, 0.05, 12, '#2f8a8a', 1, '#48a4a2');
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) t.rod([x + dx * 0.16, 0, z + dz * 0.16], [x + dx * 0.1, 0.4, z + dz * 0.1], 0.02, 0.02, '#267272');
  }
}
export function banner(t: Parts, which: 'flag0' | 'flag1'): void {
  t.flat.cyl(0, 0, 0, 0.16, 0.13, 0.1, 10, '#5a5e66', 1, '#6a6e78');
  t.flat.cyl(0, 0.08, 0, 0.022, 0.018, 2.75, 6, '#8a8e98');
  t.flat.box(0.27, 2.76, 0, 0.56, 0.025, 0.025, { color: '#8a8e98' });
  t.label(which, 0.28, 2.12, 0.012, 0.52, 1.24);
  t.in(0.28, 0, 0, Math.PI, () => t.label(which, 0, 2.12, 0.012, 0.52, 1.24));
}
export function streetLamp(t: Parts, lamps: Lamp[], x: number, y: number, z: number, ry: number, h = 3): void {
  t.at(x, y, z, ry);
  t.flat.cyl(0, 0, 0, 0.11, 0.09, 0.3, 8, '#3d424c');
  t.flat.cyl(0, 0.3, 0, 0.05, 0.04, h - 0.3, 8, '#545a66');
  t.flat.box(0, h, 0.26, 0.1, 0.07, 0.72, { color: '#2f333b' });
  t.gem.box(0, h - 0.055, 0.42, 0.16, 0.045, 0.34, { color: '#ffe2a6' });
  const p = t.world(0, h - 0.2, 0.42);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.1 });
}
// 遊客服務站：直條木板牆、灰瓦斜屋頂、招牌、廁所；正面 +z
export function hut(t: Parts): void {
  const [W, D, H] = [7, 4, 2.7];
  t.stone.box(0, 0.1, 0, W + 0.5, 0.24, D + 0.5, { color: '#c4bcab', noBottom: true });
  t.wood.box(0, H / 2 + 0.1, 0, W, H, D, { color: '#e6dcc8', ao: 0.8, noBottom: true });
  for (let x = -W / 2 + 0.06; x <= W / 2; x += 0.5) for (const s of [-1, 1]) t.wood.box(x, H / 2 + 0.1, s * (D / 2 + 0.015), 0.05, H, 0.05, { color: '#d2c6ae' });
  for (let z = -D / 2 + 0.06; z <= D / 2; z += 0.5) for (const s of [-1, 1]) t.wood.box(s * (W / 2 + 0.015), H / 2 + 0.1, z, 0.05, H, 0.05, { color: '#d2c6ae' });
  const [x1, z1, y0, y1] = [W / 2 + 0.6, D / 2 + 0.7, H, H + 1.5];
  const [p, q]: [V3, V3] = [[-W / 2 + 1.3, y1, 0], [W / 2 - 1.3, y1, 0]];
  const c = '#5a6470';
  const roof = (a: V3, b: V3, d: V3, e: V3) => {
    // 一排一排的瓦
    const N = 7;
    const mix = (u: V3, v: V3, k: number): V3 => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k];
    for (let i = 0; i < N; i += 1) t.stone.quad([mix(a, e, i / N), mix(b, d, i / N), mix(b, d, (i + 1) / N), mix(a, e, (i + 1) / N)], [[0, 0], [2, 0], [2, 0.2], [0, 0.2]], [i % 2 ? c : '#687380'], [0.84, 0.84, 1.05, 1.05]);
  };
  roof([-x1, y0, z1], [x1, y0, z1], q, p);
  roof([x1, y0, -z1], [-x1, y0, -z1], p, q);
  roof([x1, y0, z1], [x1, y0, -z1], q, q);
  roof([-x1, y0, -z1], [-x1, y0, z1], p, p);
  t.stone.box(0, y1, 0, W - 2.4, 0.16, 0.26, { color: '#7a8490' });
  t.flat.box(0, y0 - 0.03, 0, x1 * 2, 0.08, z1 * 2, { color: '#4a535e' });
  t.in(0, 0, D / 2, 0, () => {
    t.flat.box(0, 2.36, 0.1, 3.9, 0.66, 0.08, { color: '#234530' });
    t.label('hut', 0, 2.36, 0.15, 3.7, 0.56);
    for (const [x, w] of [[-2.5, 1.2], [-0.2, 0]] as const) if (w) { t.flat.box(x, 1.5, 0.04, w + 0.16, 1.06, 0.08, { color: '#ffffff' }); t.lens.box(x, 1.5, 0.07, w, 0.9, 0.06, { color: '#9fc0d4' }); t.flat.box(x, 1.5, 0.11, 0.05, 0.9, 0.03, { color: '#6a5a44' }); }
    t.wood.box(-0.7, 1.15, 0.05, 1, 2.06, 0.1, { color: '#5a4a38' });
    t.lens.box(-0.7, 1.56, 0.1, 0.72, 0.8, 0.04, { color: '#a8c4d4' });
    for (const [x, name] of [[1.2, 'man'], [2.5, 'lady']] as const) { t.wood.box(x, 1.05, 0.05, 0.8, 1.86, 0.1, { color: '#4a3a2c' }); t.label(name, x, 1.62, 0.115, 0.42, 0.58); }
  });
}
// 停好的車：車頭朝 +z
export function car(t: Parts, color: string): void {
  const g = t.flat;
  g.box(0, 0.52, 0, 1.7, 0.5, 4, { color, ao: 0.82 });
  g.box(0, 0.98, -0.2, 1.5, 0.46, 2.1, { color: '#4a6a82' });
  g.box(0, 1.23, -0.24, 1.44, 0.06, 1.8, { color });
  for (const x of [-0.73, 0.73]) for (const z of [-1.18, -0.2, 0.8]) g.box(x, 0.98, z, 0.06, 0.48, 0.08, { color });
  for (const x of [-0.6, 0.6]) { g.box(x, 0.58, 2.01, 0.36, 0.16, 0.03, { color: '#fff6dc' }); g.box(x, 0.6, -2.01, 0.34, 0.14, 0.03, { color: '#e23a2a' }); }
  for (const z of [2.02, -2.02]) { g.box(0, 0.4, z, 0.56, 0.16, 0.03, { color: '#f2f2f2' }); g.box(0, 0.28, z, 1.6, 0.12, 0.06, { color: '#33363e' }); }
  for (const x of [-0.78, 0.78]) for (const z of [-1.25, 1.25]) for (let k = 0; k < 3; k += 1) t.in(x, 0.32, z, 0, () => { g.box(0, 0, 0, 0.2, k === 1 ? 0.64 : 0.42, k === 1 ? 0.3 : 0.56, { color: k ? '#15171f' : '#2a2d36' }); });
}
export function scooter(t: Parts, color: string): void {
  const g = t.flat;
  for (const z of [-0.6, 0.6]) for (const k of [0, 1]) g.box(0, 0.24, z, 0.1, k ? 0.46 : 0.28, k ? 0.28 : 0.46, { color: '#1c1e26' });
  g.box(0, 0.36, 0, 0.3, 0.1, 0.8, { color: '#33363e' });
  g.box(0, 0.6, -0.42, 0.32, 0.4, 0.62, { color });
  g.box(0, 0.83, -0.4, 0.3, 0.08, 0.66, { color: '#22242c' });
  g.box(0, 0.68, 0.46, 0.36, 0.66, 0.12, { color });
  g.box(0, 1.04, 0.42, 0.62, 0.05, 0.05, { color: '#22242c' });
  g.box(0, 0.94, 0.52, 0.16, 0.12, 0.08, { color: '#fff6dc' });
}
// 候車亭：藍色頂棚、玻璃背板、長椅、站牌；正面 +z
export function busStop(t: Parts, lamps: Lamp[]): void {
  for (const x of [-2.1, 2.1]) for (const z of [-0.6, 0.6]) t.flat.cyl(x, 0, z, 0.05, 0.05, 2.5, 8, '#7a8a96');
  t.flat.box(0, 2.6, 0.1, 4.9, 0.16, 1.9, { color: '#1f5fa8', top: '#3a7ac8' });
  t.label('bus', 0, 2.6, 1.07, 3, 0.46);
  t.flat.box(0, 2.6, 1.05, 3.1, 0.52, 0.02, { color: '#1f5fa8' });
  for (let i = 0; i < 3; i += 1) t.flat.box(-1.4 + i * 1.4, 1.35, -0.62, 1.3, 1.5, 0.03, { color: '#c4dcea' });
  t.label('map', 0.7, 1.5, -0.58, 1, 0.56);
  t.wood.box(-0.5, 0.45, -0.25, 2.4, 0.07, 0.42, { color: '#9a7a52', along: true });
  for (const x of [-1.5, 0.5]) t.flat.box(x, 0.21, -0.25, 0.06, 0.42, 0.36, { color: '#5a5e66' });
  t.gem.box(0, 2.5, 0.1, 3.6, 0.03, 0.12, { color: '#e6f0ff' });
  const p = t.world(0, 2.2, 0.2);
  lamps.push({ x: p.x, y: p.y, z: p.z, r: 1 });
  t.flat.cyl(3, 0, 0.6, 0.04, 0.04, 2.5, 8, '#7a8a96');
  t.flat.box(3, 2.5, 0.6, 0.62, 0.62, 0.05, { color: '#1f5fa8' });
  t.label('bus', 3, 2.5, 0.63, 0.6, 0.2);
}
// 木麻黃：細高的樹幹，一層層往下垂的針葉
export function casuarina(t: Parts, x: number, z: number, H: number, seed: number, y = dikeY(z)): void {
  const r = seeded(seed * 131 + 7);
  t.at(0, 0, 0);
  const top = new Vector3(x + (r() - 0.5) * 0.7, y + H, z + 0.3 + r() * 0.5);
  const foot = new Vector3(x, y - 0.1, z);
  limb(t.bark, foot, top, 0.16, 0.04, '#a08068');
  const N = 7;
  for (let i = 0; i < N; i += 1) {
    const u = 0.32 + (i / (N - 1)) * 0.66;
    const p = foot.clone().lerp(top, u);
    const w = (1.5 - u * 1.05) * (H / 7) * (0.85 + r() * 0.3);
    const a = r() * 6.28;
    blob(t.leaf, { x: p.x + Math.cos(a) * w * 0.42, y: p.y, z: p.z + Math.sin(a) * w * 0.42, rx: w, ry: H * 0.1, n: 11, size: 1.3 * (H / 7), tones: ['#ffffff', '#e4f0da', '#cfe2c8'] }, r);
  }
}

// ═══════════════ 木棧道、平台 ═══════════════
const P = (s: number, lat: number, y: number): V3 => { const q = toWorld(s, lat); return [q.x, y, q.z]; };
// 北邊凸出去的一小塊：遊客在這裡跟風車拍照
export const BAY = { s0: 71, s1: 75.4, lat: 3.3 } as const;
export const HALF = 1.62;
const RAIL = 0.7;
function railing(t: Parts, list: readonly (readonly [s: number, lat: number])[], high: (s: number) => number): void {
  t.at(0, 0, 0);
  const at = (p: readonly [number, number], dy: number): V3 => P(p[0], p[1], high(p[0]) + dy);
  list.forEach((p, i) => {
    t.rod(at(p, -0.2), at(p, RAIL + 0.03), 0.05, 0.045, '#7c6248', t.wood);
    const q = list[i + 1];
    if (!q) return;
    t.rod(at(p, RAIL), at(q, RAIL), 0.045, 0.045, '#ab8e6c', t.wood);
    t.rod(at(p, RAIL * 0.52), at(q, RAIL * 0.52), 0.026, 0.026, '#8c7256', t.wood);
  });
}
// 矮燈柱：0.6 公尺，光往下照
export function bollard(t: Parts, lamps: Lamp[], s: number, lat: number): void {
  const q = toWorld(s, lat);
  t.at(q.x, heightAt(s), q.z);
  t.flat.cyl(0, -0.1, 0, 0.075, 0.07, 0.56, 8, '#5a4a3a');
  t.gem.cyl(0, 0.46, 0, 0.078, 0.078, 0.1, 8, '#ffe2a4');
  t.flat.cyl(0, 0.56, 0, 0.11, 0.09, 0.055, 8, '#3a3028', 1, '#4a4036');
  lamps.push({ x: q.x, y: heightAt(s) + 0.5, z: q.z, r: 0.8 });
}
export function boardwalk(t: Parts, lamps: Lamp[]): void {
  const r = seeded(7601);
  const TONES = ['#c0a484', '#b09474', '#ccb292', '#b89c7c', '#a88c6e'];
  const plank = (s0: number, s1: number, l0: number, l1: number, y: number) => {
    const u = r() * 4;
    const w = l1 - l0;
    t.wood.quad([P(s0, l0, y), P(s0, l1, y), P(s1, l1, y), P(s1, l0, y)], [[u, 0], [u, w * 0.5], [u + (s1 - s0) * 1.6, w * 0.5], [u + (s1 - s0) * 1.6, 0]], [pick(TONES, r())], [0.94 + r() * 0.1], [0, 1, 0], true);
  };
  const side = (s0: number, s1: number, lat: number, y0: number, y1: number, h: number) => {
    const p: [V3, V3, V3, V3] = [P(s0, lat, y0 - h), P(s1, lat, y1 - h), P(s1, lat, y1), P(s0, lat, y0)];
    t.wood.quad(lat > 0 ? p : [p[1], p[0], p[3], p[2]], [[0, 0], [0, s1 - s0], [h, s1 - s0], [h, 0]], ['#80674e'], [0.72, 0.72, 1, 1], undefined, true);
  };
  t.at(0, 0, 0);
  // 木階：從堤頂下到棧道
  const top = Math.floor(MARKS.steps0 / STEP) * STEP;
  const low = Math.ceil(MARKS.steps1 / STEP) * STEP;
  for (let s = top - STEP * 2; s < low + STEP; s += STEP) {
    const flat = stepY(s + STEP / 2) - 0.02;
    // 跟堤頂石板一樣高的那幾片墊高一點，才不會閃
    const y = flat > CREST - 0.01 ? flat + 0.016 : flat;
    plank(s - 0.02, s + STEP * 0.48, -HALF, HALF, y);
    plank(s + STEP * 0.5, s + STEP, -HALF, HALF, y);
    const next = stepY(s + STEP * 1.5) - 0.02;
    if (y - next > 0.01) t.wood.quad([P(s + STEP, HALF, next), P(s + STEP, -HALF, next), P(s + STEP, -HALF, y), P(s + STEP, HALF, y)], [[0, 0], [0, 2], [0.15, 2], [0.15, 0]], ['#80674e'], [0.85], undefined, true);
    for (const l of [-HALF, HALF]) side(s, s + STEP, l, heightAt(s) + 0.1, heightAt(s + STEP) + 0.1, 0.36);
  }
  // 棧道：一片片橫的木板
  const W = 0.3;
  for (let s = low + STEP; s < MARKS.deck + 0.4; s += W) {
    plank(s, s + W - 0.022, -HALF, HALF, BOARD);
    if (s > BAY.s0 && s < BAY.s1) plank(s, s + W - 0.022, HALF + 0.02, BAY.lat, BOARD);
  }
  // 板縫下面暗暗的
  const under = (a: number, b: number, l0: number, l1: number) => {
    const n = Math.max(1, Math.round((b - a) / 1.5));
    for (let i = 0; i < n; i += 1) { const [s, e] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]; t.wood.quad([P(s, l0, BOARD - 0.03), P(s, l1, BOARD - 0.03), P(e, l1, BOARD - 0.03), P(e, l0, BOARD - 0.03)], UV1, ['#4a3a2c'], [0.5], [0, 1, 0], true); }
  };
  under(low, MARKS.deck + 0.4, -HALF, HALF);
  under(BAY.s0 + 0.1, BAY.s1 + 0.1, HALF, BAY.lat);
  under(MARKS.deck + 0.4, LENGTH + 1.5, -DECK.half, DECK.half);
  for (let s = low; s < MARKS.deck; s += 1.5) for (const l of [-HALF, HALF]) { if (l > 0 && s > BAY.s0 - 1.5 && s < BAY.s1) continue; side(s, Math.min(MARKS.deck, s + 1.5), l, BOARD, BOARD, 0.24); }
  side(BAY.s0, BAY.s1, BAY.lat, BOARD, BOARD, 0.24);
  // 平台：直的木板，跟棧道分得出來
  const end = LENGTH + 1.5;
  for (let lat = -DECK.half; lat < DECK.half - 0.05; lat += 0.4) for (let s = MARKS.deck + 0.4; s < end - 0.1; s += 3.8) {
    const e = Math.min(end, s + 3.77);
    const u = r() * 4;
    t.wood.quad([P(s, lat, BOARD), P(s, lat + 0.378, BOARD), P(e, lat + 0.378, BOARD), P(e, lat, BOARD)], [[u, 0], [u + 0.55, 0], [u + 0.55, 1.9], [u, 1.9]], [pick(TONES, r())], [0.95 + r() * 0.1], [0, 1, 0], true);
  }
  for (const l of [-DECK.half, DECK.half]) side(MARKS.deck + 0.4, end, l, BOARD, BOARD, 0.26);
  for (const [s, k] of [[MARKS.deck + 0.4, 1], [end, -1]] as const) { const p: [V3, V3, V3, V3] = [P(s, -DECK.half, BOARD - 0.26), P(s, DECK.half, BOARD - 0.26), P(s, DECK.half, BOARD), P(s, -DECK.half, BOARD)]; t.wood.quad(k > 0 ? p : [p[1], p[0], p[3], p[2]], [[0, 0], [0, 4], [0.26, 4], [0.26, 0]], ['#80674e'], [0.8], undefined, true); }
  // 木樁：插進泥裡
  const pile = (s: number, lat: number) => { const q = toWorld(s, lat); t.at(q.x, 0, q.z); t.wood.cyl(0, -2, 0, 0.1, 0.095, heightAt(s) + 1.92, 7, '#6e5842', 0.6); };
  for (let s = MARKS.steps0 + 2; s < MARKS.deck; s += 3.1) for (const l of [-1.45, 1.45]) pile(s, l);
  for (const s of [BAY.s0 + 0.3, BAY.s1 - 0.3]) pile(s, BAY.lat - 0.14);
  for (let s = MARKS.deck + 0.7; s < end; s += 3.4) for (const l of [-4.4, -1.5, 1.5, 4.4]) pile(s, l);
  // 欄杆：高度到腰，坐著也看得過去
  const evenly = (a: number, b: number, gap: number) => { const n = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
  const E = HALF - 0.08;
  const D = DECK.half - 0.1;
  const s0 = MARKS.steps0 - 0.2;
  const across = (s: number, a: number, b: number) => evenly(Math.min(a, b), Math.max(a, b), 1.9).map((l) => [s, l] as const);
  const left = [...evenly(s0, MARKS.deck + 0.5, 2.1).map((s) => [s, -E] as const), ...across(MARKS.deck + 0.5, -D, -E).reverse().slice(1), ...evenly(MARKS.deck + 0.5, end - 0.1, 2.1).slice(1).map((s) => [s, -D] as const)];
  const right = [...evenly(s0, BAY.s0, 2.1).map((s) => [s, E] as const), [BAY.s0, BAY.lat - 0.1] as const, ...evenly(BAY.s0, BAY.s1, 2.1).slice(1).map((s) => [s, BAY.lat - 0.1] as const), ...evenly(BAY.s1, MARKS.deck + 0.5, 2.1).map((s) => [s, E] as const), ...across(MARKS.deck + 0.5, E, D).slice(1), ...evenly(MARKS.deck + 0.5, end - 0.1, 2.1).slice(1).map((s) => [s, D] as const)];
  railing(t, left, heightAt);
  railing(t, right, heightAt);
  railing(t, across(end - 0.1, -D, D), heightAt);
  // 矮燈：左右輪流；下木階的地方兩邊都有
  for (const l of [-1, 1]) bollard(t, lamps, MARKS.steps0 + 0.5, l * (HALF + 0.12));
  for (let s = MARKS.steps1 + 1, i = 0; s < MARKS.deck - 1; s += 4.7, i += 1) { const on = i % 2 ? -1 : 1; bollard(t, lamps, s, on > 0 && s > BAY.s0 - 0.3 && s < BAY.s1 + 0.3 ? BAY.lat + 0.1 : on * (HALF + 0.12)); }
  // 平台兩側、最前面的角落
  for (const s of [MARKS.deck + 7.4, end - 0.25]) for (const l of [-1, 1]) bollard(t, lamps, s, l * (DECK.half + 0.12));
}
// 平台入口兩邊的高燈柱、解說牌
export function deckThings(t: Parts, lamps: Lamp[]): void {
  for (const l of [-1, 1]) {
    const q = toWorld(MARKS.deck + 0.6, l * (DECK.half - 0.25));
    t.at(q.x, BOARD, q.z);
    t.flat.cyl(0, 0, 0, 0.055, 0.045, 2.2, 8, '#5a4a3a');
    t.flat.box(0, 2.24, 0, 0.3, 0.06, 0.3, { color: '#2a221c' });
    t.gem.box(0, 2.38, 0, 0.22, 0.22, 0.22, { color: '#ffe2a4' });
    t.flat.box(0, 2.52, 0, 0.36, 0.07, 0.36, { color: '#2a221c' });
    lamps.push({ x: q.x, y: BOARD + 2.3, z: q.z, r: 1.1 });
  }
  const q = toWorld(MARKS.deck + 2, DECK.half - 0.45);
  t.at(q.x, BOARD, q.z, -Math.PI / 2 + 0.35);
  // 矮矮的一塊：側面視角才不會擋到人
  for (const x of [-0.4, 0.4]) t.wood.box(x, 0.3, 0, 0.08, 0.6, 0.08, { color: WOOD.deep });
  t.wood.box(0, 0.7, 0, 1.12, 0.7, 0.08, { color: WOOD.dark, along: true });
  t.label('board', 0, 0.7, 0.047, 1.0, 0.59);
}

// ═══════════════ 泥灘 ═══════════════
export interface MudColors { hor: Color; away: Color; glint: Color; foam: Color; level: { value: number }; sun: Vector2 }
// 近的地方格子小、遠的大
export function mudGeometry(): BufferGeometry {
  const xs: number[] = [];
  const zs: number[] = [];
  for (let x = 0; x < 48; x += 0.5 + Math.max(0, x - 14) * 0.05) xs.push(x);
  xs.push(50);
  for (let x = 0.5; x < 262; x += 0.5 + Math.max(0, x - 14) * 0.05) xs.unshift(-x);
  for (let out = 0; out < 124; out += 0.55 + Math.max(0, out - 66) * 0.05) zs.push(DIKE.sea + 0.9 - out);
  const [pos, uv, col, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const [a, b, c, q] = [new Color('#a89a80'), new Color('#867d6e'), new Color('#6a665f'), new Color()];
  const moss = new Color('#7d8a56');
  const nx = xs.length;
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const y = mudAt(x, z);
    pos.push(x, y, z);
    uv.push(x * 0.16, -z * 0.16);
    const out = DIKE.sea - z;
    const u = Math.min(1, Math.max(0, out / 66));
    if (u < 0.5) q.lerpColors(a, b, u * 2); else q.lerpColors(b, c, u * 2 - 1);
    // 堤腳的綠藻
    q.lerp(moss, 0.5 * (1 - smooth(1, 6, out)) * (0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(x * 0.23) * 3)));
    col.push(q.r, q.g, q.b);
    if (i + 1 < nx && j + 1 < zs.length) { const k = j * nx + i; idx.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); }
  }));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 剛退潮的泥是濕的：顏色深、斜斜看過去映著天空；水邊一條細細的白沫
export function wetMud(m: MeshLambertMaterial, c: MudColors, time: { value: number }): MeshLambertMaterial {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uLevel: c.level, uHor: { value: c.hor }, uAway: { value: c.away }, uShine: { value: c.glint }, uFoam: { value: c.foam }, uSunXZ: { value: c.sun }, uTime: time });
    sh.vertexShader = `varying vec3 vMud;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMud = position;');
    sh.fragmentShader = `uniform float uLevel, uTime; uniform vec3 uHor, uAway, uShine, uFoam; uniform vec2 uSunXZ; varying vec3 vMud;
      float mh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      ${sh.fragmentShader}`
      .replace('#include <color_fragment>', '#include <color_fragment>\n float wet = smoothstep(.34, .03, vMud.y - uLevel); diffuseColor.rgb *= 1. - .34 * wet;')
      .replace('#include <opaque_fragment>', `
        vec3 vd = normalize(vMud - cameraPosition);
        float fr = pow(1. - clamp(-vd.y, 0., 1.), 4.);
        vec2 cell = floor(vMud.xz * vec2(2.4, 5.));
        float grain = mh(cell);
        float side = max(0., dot(normalize(vd.xz), uSunXZ));
        outgoingLight = mix(outgoingLight, mix(uAway, uHor, side * side), wet * fr * (.42 + .34 * grain));
        outgoingLight += uShine * pow(side, 70.) * wet * fr * step(.62, mh(cell + 3.)) * .8;
        float rim = vMud.y - uLevel - .012 - .01 * sin(uTime * 1.2 + vMud.x * .9 + vMud.z * .6);
        outgoingLight = mix(outgoingLight, uFoam, smoothstep(.02, .004, abs(rim)) * step(.25, mh(floor(vMud.xz * 7.))) * .55);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'gaomei-mud';
  return m;
}

// ═══════════════ 雲林莞草 ═══════════════
// 2D 的 11 片，搬到棧道兩邊（x、z、半徑）；再加遠一點的
export const SEDGE: readonly (readonly [x: number, z: number, rx: number, rz: number])[] = [
  [13.5, -21, 5.4, 4.2], [-12.5, -26, 6, 4.6], [16, -39, 6.4, 5], [-14, -42, 5, 6], [12, -55, 3.6, 4.4], [-17, -58, 6, 5], [20, -64, 7, 5], [-13, -13.5, 4.6, 2.6], [8.5, -13, 3.2, 2.2], [-10.5, -72, 4, 3], [30, -29, 7, 6],
  [-32, -20, 8, 5], [-36, -44, 9, 7], [-30, -70, 8, 6], [-58, -30, 12, 8], [-60, -62, 12, 9], [34, -52, 7, 8], [-88, -40, 14, 10], [26, -14, 6, 3], [36, -80, 7, 6],
];
export function sedge(g: Geo, mobile: boolean): void {
  const r = seeded(500);
  for (const [cx, cz, rx, rz] of SEDGE) {
    const far = Math.hypot(cx, cz + 35) > 34;
    const n = Math.round(rx * rz * (far ? 2.4 : 5.6) * (mobile ? 0.7 : 1));
    for (let i = 0; i < n; i += 1) {
      const [a, d] = [r() * 6.283, Math.sqrt(r())];
      const wob = 1 + 0.22 * Math.sin(a * 3 + cx) + 0.12 * Math.sin(a * 7 + cz);
      const [x, z] = [cx + Math.cos(a) * d * rx * wob, cz + Math.sin(a) * d * rz * wob];
      if (Math.abs(x) < 6.4 && Math.abs(x - 1.4) < 4.2) continue;
      const k = far ? 1.7 : 1;
      tuft(g, r, x, Math.max(-1.35, mudAt(x, z)) - 0.05, z, (0.62 + r() * 0.3) * k, (0.72 + r() * 0.42) * (1.1 - d * 0.35), pick(['#ffffff', '#e6f2d6', '#f6f0c8', '#d4e8c4'], r()), 2);
    }
  }
}
// 草坡上的草
export function slopeGrass(g: Geo, mobile: boolean): void {
  const r = seeded(77);
  const n = mobile ? 420 : 820;
  for (let i = 0; i < n; i += 1) {
    const x = -46 + r() * 78;
    const z = DIKE.top0 + 0.1 + r() ** 0.8 * 9.4;
    if (Math.abs(x - STAIR.x) < STAIR.half + 0.6 || (z > DIKE.land && x > -25 && x < 6.5)) continue;
    tuft(g, r, x, dikeY(z) - 0.03, z, 0.5 + r() * 0.3, 0.28 + r() * 0.28, pick(['#ffffff', '#e8f4c8', '#d8ecb8', '#f4e8b0'], r()), 2);
  }
}

// ═══════════════ 動物 ═══════════════
// 招潮蟹：藍灰的殼、眼柄、八隻腳；大螯另外畫（會揮）。面朝 +z，寬約 0.3 公尺
export function crab(): { body: BufferGeometry; claw: BufferGeometry } {
  const g = new Geo();
  ball(g, 0, 0.1, 0, 0.13, '#5a6e8a', 0.55, 10, 5, 0.72);
  ball(g, 0, 0.125, -0.01, 0.1, '#7e92ae', 0.5, 8, 4, 0.7);
  for (const s of [-1, 1]) {
    g.box(s * 0.045, 0.19, 0.07, 0.014, 0.1, 0.014, { color: '#8a7a68' });
    g.box(s * 0.045, 0.25, 0.07, 0.03, 0.035, 0.03, { color: '#1c1814' });
    for (let k = 0; k < 4; k += 1) {
      const z = 0.06 - k * 0.045;
      limb(g, new Vector3(s * 0.1, 0.09, z), new Vector3(s * 0.2, 0.14, z * 1.5), 0.014, 0.011, '#6a5a50');
      limb(g, new Vector3(s * 0.2, 0.14, z * 1.5), new Vector3(s * 0.25, 0, z * 1.9), 0.011, 0.006, '#4a403a');
    }
    g.m.identity();
  }
  // 小螯
  limb(g, new Vector3(-0.08, 0.08, 0.08), new Vector3(-0.05, 0.05, 0.14), 0.016, 0.012, '#d8a070');
  // 大螯：原點在肩膀，往外往上伸
  const c = new Geo();
  limb(c, new Vector3(0, 0, 0), new Vector3(0.1, 0.01, 0.05), 0.022, 0.026, '#ffffff');
  c.m.identity();
  ball(c, 0.13, 0.03, 0.08, 0.062, '#ffffff', 0.9, 8, 5, 0.6);
  limb(c, new Vector3(0.15, 0.05, 0.08), new Vector3(0.12, 0.19, 0.08), 0.032, 0.008, '#ffffff');
  limb(c, new Vector3(0.18, 0.04, 0.08), new Vector3(0.2, 0.18, 0.08), 0.028, 0.008, '#f4e4d8');
  return { body: g.build(), claw: c.build() };
}
// 蟹洞：黑黑的洞口，旁邊一顆顆小沙球
export function burrow(): BufferGeometry {
  const g = new Geo();
  g.cyl(0, 0.012, 0, 0.12, 0.085, 0.024, 9, '#8a7e6c', 1, '#1a1612');
  const r = seeded(9);
  for (let i = 0; i < 9; i += 1) { const a = 0.5 + r() * 3.6; const d = 0.18 + r() * 0.2; ball(g, Math.sin(a) * d, 0.012, Math.cos(a) * d, 0.02 + r() * 0.012, '#c9bda4', 1, 5, 3); }
  return g.build();
}
// 白鷺鷥：站著（原點在腳底，面朝 +z）、頭另外畫（會低頭啄）
export function egret(): { body: BufferGeometry; neck: BufferGeometry } {
  const g = new Geo();
  for (const s of [-1, 1]) { g.cyl(s * 0.05, 0, 0, 0.013, 0.015, 0.52, 5, '#2a2a2a'); g.box(s * 0.05, 0.008, 0.05, 0.05, 0.016, 0.13, { color: '#d8b83a' }); }
  ball(g, 0, 0.64, 0, 0.15, '#fbfbf8', 0.82, 10, 6, 1.6);
  limb(g, new Vector3(0, 0.66, -0.14), new Vector3(0, 0.56, -0.42), 0.09, 0.02, '#eceae2');
  const n = new Geo();
  // 原點在胸口
  const bend: V3[] = [[0, 0, 0], [0, 0.14, 0.1], [0, 0.3, 0.05], [0, 0.44, 0.09], [0, 0.5, 0.16]];
  for (let i = 0; i + 1 < bend.length; i += 1) limb(n, new Vector3(...bend[i]!), new Vector3(...bend[i + 1]!), 0.055 - i * 0.008, 0.047 - i * 0.008, '#fbfbf8');
  n.m.identity();
  ball(n, 0, 0.51, 0.17, 0.046, '#ffffff', 0.9, 8, 5, 1.4);
  limb(n, new Vector3(0, 0.505, 0.21), new Vector3(0, 0.47, 0.4), 0.018, 0.004, '#e8c43a');
  n.m.identity();
  for (const s of [-1, 1]) n.box(s * 0.04, 0.525, 0.19, 0.01, 0.016, 0.016, { color: '#1a1a1a' });
  return { body: g.build(), neck: n.build() };
}
// 飛著的鳥：翅膀的 y 用來拍動；面朝 +z，翅膀張開 1 公尺
export function flyer(): BufferGeometry {
  const g = new Geo();
  ball(g, 0, 0, 0, 0.075, '#ffffff', 0.8, 7, 4, 2.2);
  g.box(0, 0.01, 0.22, 0.035, 0.03, 0.14, { color: '#ffffff' });
  g.box(0, 0, 0.33, 0.016, 0.016, 0.12, { color: '#e8c43a' });
  g.box(0, -0.01, -0.28, 0.03, 0.016, 0.26, { color: '#4a4a4a' });
  for (const s of [-1, 1]) for (const [a, b, ya, yb, w0, w1] of [[0.04, 0.26, 0, 0.16, 0.11, 0.1], [0.26, 0.52, 0.16, 0.1, 0.1, 0.02]] as const) g.quad([[s * a, ya, w0], [s * b, yb, w1 * 0.8], [s * b, yb, -w1], [s * a, ya, -w0]], UV1, ['#fbfbf8'], [1], [0, 1, 0]);
  return g.build();
}
// 小水鳥（鷸、鴴）：圓圓的，咖啡色背、白肚子
export function plover(): BufferGeometry {
  const g = new Geo();
  for (const s of [-1, 1]) g.box(s * 0.025, 0.05, 0, 0.01, 0.1, 0.01, { color: '#2a2420' });
  ball(g, 0, 0.13, 0, 0.062, '#f6f2ea', 0.85, 8, 5, 1.35);
  ball(g, 0, 0.148, -0.01, 0.06, '#8a7458', 0.7, 8, 4, 1.4);
  ball(g, 0, 0.2, 0.075, 0.036, '#8a7458', 1, 7, 5);
  g.box(0, 0.196, 0.13, 0.01, 0.01, 0.06, { color: '#1a1a1a' });
  g.box(0, 0.145, -0.11, 0.045, 0.014, 0.07, { color: '#6a563f' });
  return g.build();
}

// ═══════════════ 對岸 ═══════════════
// 北邊低低的海岸：海堤、一整排防風林、幾間矮房子；越往西越靠近正前方
export function farShore(g: Geo, glow: Geo, mobile: boolean): P2[] {
  const r = seeded(808);
  const lights: P2[] = [];
  const Z: number[] = [];
  for (let z = 14; z > -560; z -= 12) Z.push(z);
  Z.push(-600);
  const w = (z: number) => Math.max(0, 1 - smooth(-520, -600, z) * 1);
  for (let i = 0; i + 1 < Z.length; i += 1) {
    const [a, b] = [Z[i]!, Z[i + 1]!];
    const [xa, xb] = [shoreX(a), shoreX(b)];
    g.quad([[xa - 3, -1.8, a], [xa, 0.9, a], [xb, 0.9, b], [xb - 3, -1.8, b]], UV1, ['#a49c8c'], [0.8, 1, 1, 0.8], [-0.7, 0.7, 0], true);
    g.quad([[xa, 0.9, a], [xa + 190, 0.9, a], [xb + 190, 0.9, b], [xb, 0.9, b]], UV1, ['#76876c'], [1], [0, 1, 0], true);
    // 防風林：前面一排大的、後面補滿
    const close = a > -210;
    const n = (close ? 7 : 5) - (mobile ? 2 : 0);
    for (let k = 0; k < n; k += 1) {
      const u = (k + r()) / n;
      const z = a + (b - a) * u;
      if (w(z) < r() * 0.9) continue;
      const R = 1.5 + r() * 1.5;
      const x = shoreX(z) + 4 + r() * 6;
      const tone = pick(['#7f9670', '#8fa47a', '#6f8864', '#9cab80', '#768c74'], r());
      ball(g, x, 0.5 + R * 0.7, z, R * 1.15, tone, 1, 7, 4, 1.3);
      // 上面再疊一兩球，樹頂才會高高低低
      if (close) ball(g, x + r() * 0.8, 0.8 + R * (1.5 + r() * 0.5), z + (r() - 0.5) * R * 1.2, R * (0.62 + r() * 0.25), pick(['#93a87c', '#a4b288', '#86a072'], r()), 1.15, 7, 4);
      if (close && r() < 0.6) ball(g, x - 0.8, 0.5 + R * 0.4, z + (r() - 0.5) * R * 2.2, R * 0.6, '#6c8260', 0.9, 6, 4, 1.4);
    }
    if (i % 4 === 2 && i < 40) { const z = (a + b) / 2; const x = shoreX(z) + 2.4; g.box(x, 2.1, z, 0.12, 2.6, 0.12, { color: '#5a6070' }); glow.box(x, 3.5, z, 0.5, 0.34, 0.5, { color: '#ffc47a' }); lights.push([x, z]); }
  }
  g.m.identity();
  for (const [z, d, h, c] of [[-34, 9, 4.4, '#d8cbb8'], [-88, 11, 3.8, '#c9b8a8'], [-140, 8, 5, '#dcd2c4'], [-202, 12, 4.2, '#c4b4a4']] as const) {
    const x = shoreX(z) + 12;
    g.box(x, 0.9 + h / 2, z, 9, h, d, { color: c, top: '#8a7f78' });
    for (let k = -d / 2 + 1.4; k < d / 2 - 0.6; k += 2.2) glow.box(x - 4.52, 0.9 + h * 0.56, z + k, 0.08, 1, 1.1, { color: '#ffd08a' });
  }
  return lights;
}

// ═══════════════ 晚上的星空 ═══════════════
// 銀河斜斜跨過西邊的天空、一格一格的星星；只往上加亮度，水面的倒影用同一片
export function starDome(kit: Kit): Mesh<SphereGeometry, ShaderMaterial> {
  const m = new Mesh(kit.keep(new SphereGeometry(50, 32, 20)), kit.keep(new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, fog: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor,
    uniforms: { uTime: kit.time },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; gl_Position.z *= .99998; }',
    fragmentShader: `uniform float uTime; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec3 d = normalize(vD); if (d.y < 0.) discard;
        // 銀河這一圈的座標：w 離中線多遠、u 沿著它走多遠
        vec3 pole = normalize(vec3(.8, .46, .36));
        float w = dot(d, pole);
        vec3 e1 = normalize(cross(pole, vec3(0., 1., 0.)));
        float u = atan(dot(d, cross(pole, e1)), dot(d, e1)) * 3.;
        float dust = n2(vec2(u * 1.6, w * 7.)) * .55 + n2(vec2(u * 4.2 + 7., w * 17.)) * .3 + n2(vec2(u * 11., w * 40.)) * .15;
        float band = exp(-w * w * 26.) * smoothstep(.22, .72, dust);
        float lane = exp(-pow((w + .03 + (dust - .5) * .16) * 15., 2.)) * .75;
        vec3 c = mix(vec3(.17, .16, .34), vec3(.42, .30, .36), smoothstep(.4, .8, dust)) * band * (1. - lane) * .85;
        vec3 q = floor(d * 170.);
        float s = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float more = exp(-w * w * 14.);
        float on = step(.9962 - .006 * more, s);
        float big = step(.55, fract(s * 7919.));
        c += on * mix(vec3(.42, .5, .74), vec3(1.25, 1.12, .95), big) * (.7 + .3 * sin(uTime * 1.7 + s * 9000.));
        gl_FragColor = vec4(c * smoothstep(.0, .16, d.y), 0.);
      }`,
  })));
  m.renderOrder = -4;
  m.frustumCulled = false;
  kit.scene.add(m);
  return m;
}
