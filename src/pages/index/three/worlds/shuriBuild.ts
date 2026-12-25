// 首里城自己的東西：琉球紅瓦屋頂、弧形的石灰岩城牆、守禮門、城門、正殿（兩層紅瓦、唐破風、金色龍柱）、御庭、
// 國際通的店、沖繩麵食堂、那霸的紅瓦屋、風獅爺、椰子樹、扶桑花、單軌電車、渡輪、海邊的淺灘、積雲。名稱和招牌都照 2D 的沖繩。
import { BackSide, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, ShaderMaterial, SphereGeometry, Vector3, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp, type Plants } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { CASTLE_L, CASTLE_R, CX, FRONT, GATE_Z, HALL_Z, SEA_Y, SHUREI_S, STEP, TOP, edgeL, edgeR, frameAt, groundAt, halfWidth, heightAt, inCastle, nearest, onStairs, shoreX, toWorld } from './shuriPath';

export type V3 = [number, number, number];
type UV = [number, number][];
type Rand = () => number;
type Solid = { x: number; z: number; r: number }[];

export const [RED, DEEP, TILE, TILE_DARK, MORTAR, GOLD, GOLD_DARK] = ['#b8301f', '#861f16', '#d0603c', '#a8442a', '#f1e7d8', '#e8bc4c', '#c08c28'];
const LIME = ['#d6cfbd', '#cbc4b2', '#dfd9c9', '#c4bca8', '#d2cab4'];
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const SANS = '"PingFang TC", "Noto Sans TC", "Hiragino Sans", sans-serif';

// ── 貼圖 ──
// 紅瓦：一列列圓瓦（直的），接縫抹白灰泥。一張是 2 公尺：8 列、6 排
export const akaTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let k = 0; k < 8; k += 1) {
    const x = k * 8;
    ['#8a7a72', '#b9a9a0', '#f2e6de', '#ffffff', '#f0e2d8', '#c4b2a8', '#97867c', '#776860'].forEach((t, i) => px(c, t, x + i, 0, 1, 64));
    for (let j = 0; j < 6; j += 1) {
      const y = Math.round(j * 10.67) + (k % 2) * 2;
      const tone = pick(['rgba(255,255,255,.14)', 'rgba(70,20,10,.12)', 'rgba(70,20,10,.2)', 'rgba(255,220,190,.1)'], r());
      px(c, tone, x + 1, y, 6, 10);
      // 瓦尾的影子、白灰泥
      px(c, '#6c564c', x, (y + 9) % 64, 8, 1);
      px(c, '#fffaf2', x + 1, (y + 10) % 64, 5, 1);
      if (r() < 0.5) px(c, '#efe6da', x + 6, (y + 8) % 64, 1, 2);
    }
  }
}, 1429));
// 琉球石灰岩：大小不一的多角形石塊緊緊砌在一起（相方積）。一張 4 公尺
export const limeTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  const N = 78;
  const seeds: [number, number, number][] = [];
  for (let k = 0; k < 4000 && seeds.length < N; k += 1) {
    const [x, y] = [r() * 128, r() * 128];
    if (seeds.every(([a, b]) => { const dx = Math.min(Math.abs(a - x), 128 - Math.abs(a - x)); const dy = Math.min(Math.abs(b - y), 128 - Math.abs(b - y)); return dx * dx * 0.7 + dy * dy * 1.2 > 118; })) seeds.push([x, y, r()]);
  }
  const base = ['#e9e5da', '#dcd7ca', '#f3f0e8', '#d2ccbd', '#e3dccb', '#cdc8bc'].map((t) => new Color(t));
  const hex = new Color();
  for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) {
    let [a, b] = [1e9, 1e9];
    let id = 0;
    seeds.forEach(([sx, sy], i) => {
      let dx = Math.abs(sx - x); dx = Math.min(dx, 128 - dx);
      let dy = Math.abs(sy - y); dy = Math.min(dy, 128 - dy);
      const d = Math.sqrt(dx * dx * 0.7 + dy * dy * 1.2);
      if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d;
    });
    const s = seeds[id]!;
    const edge = b - a;
    const n = r();
    hex.copy(base[Math.floor(s[2] * base.length)]!);
    // 石頭表面坑坑洞洞的，下緣暗一點
    let k = 0.96 + n * 0.08 + (y > s[1] + 3 ? -0.05 : 0.03);
    if (n < 0.05) k *= 0.8;
    if (edge < 0.9) k = 0.5; else if (edge < 1.8) k *= 0.82;
    hex.multiplyScalar(k);
    c.fillStyle = `#${hex.getHexString()}`;
    c.fillRect(x, y, 1, 1);
  }
}, 77));
// 一塊石板（四塊不一樣的拼一張）：邊邊有一圈深的縫
export const slabTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let k = 0; k < 4; k += 1) {
    const [x, y] = [(k % 2) * 32, Math.floor(k / 2) * 32];
    px(c, '#8f897b', x, y, 32, 32);
    px(c, '#f0ece2', x + 1, y + 1, 30, 30);
    for (let i = 0; i < 150; i += 1) px(c, pick(['#e2ddd0', '#faf8f2', '#d3cdbd', '#e9e4d8'], r()), x + 1 + Math.floor(r() * 28), y + 1 + Math.floor(r() * 29), 1 + Math.floor(r() * 2), 1);
    for (let i = 0; i < 16; i += 1) px(c, '#b9b2a0', x + 2 + Math.floor(r() * 27), y + 2 + Math.floor(r() * 27));
    px(c, '#ffffff', x + 1, y + 1, 30, 1);
    px(c, '#c9c2b2', x + 1, y + 30, 30, 1);
  }
}, 31));
export const lawnTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f9a48', 0, 0, 128, 128);
  for (let i = 0; i < 1900; i += 1) px(c, pick(['#7fab52', '#628c40', '#8cb75c', '#577f3a', '#9cc06a', '#74a04c'], r()), Math.floor(r() * 127), Math.floor(r() * 126), 1 + Math.floor(r() * 2), 1 + Math.floor(r() * 3));
  for (let i = 0; i < 36; i += 1) px(c, pick(['#f4e27a', '#ffffff', '#d8c890'], r()), Math.floor(r() * 127), Math.floor(r() * 127));
}, 58));
export const sandTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#e6d9bd', 0, 0, 128, 128);
  for (let i = 0; i < 2200; i += 1) px(c, pick(['#f2e8d0', '#d8c9a8', '#efe3c8', '#cbbb98', '#fbf4e2'], r()), Math.floor(r() * 127), Math.floor(r() * 128), 1 + Math.floor(r() * 2), 1);
}, 59));
export const frondTexture = (): Texture => cutout(paint(64, 32, (c, r) => {
  for (let i = 0; i < 62; i += 1) {
    if (i % 3 === 2) continue;
    const len = Math.min(15, 5 + i * 0.7, 4 + (62 - i) * 0.55);
    for (const s of [-1, 1]) for (let k = 0; k < len; k += 1) px(c, pick(['#3f7a34', '#5a9a42', '#7ab852', '#9ccc62'], r() * 0.5 + (s > 0 ? 0.1 : 0.45)), Math.min(63, Math.round(i + k * 0.55)), Math.round(15.5 + s * (0.5 + k)));
  }
  px(c, '#b8c46a', 0, 15, 62, 2);
}, 814));

type Cell = readonly [number, number, number, number];
// 正殿、城門的門窗和彩繪（256×256）
const FACE = { door: [0, 0, 64, 96], lat: [66, 0, 60, 96], win: [128, 0, 64, 48], cloud: [128, 52, 128, 24], line: [128, 80, 128, 12], gable: [0, 100, 256, 96], wood: [196, 0, 56, 48] } as const satisfies Record<string, Cell>;
export const faceTexture = (): Texture => tile(paint(256, 256, (c, r) => {
  // 格子門：上面金色格子、下面雕花板
  px(c, '#7a1a12', 0, 0, 64, 96);
  for (const x0 of [3, 33]) {
    px(c, '#b02a1c', x0, 3, 28, 90);
    px(c, '#5a120c', x0 + 3, 6, 22, 50);
    for (let x = 0; x < 6; x += 1) px(c, '#e0b04a', x0 + 5 + x * 4, 6, 1, 50);
    for (let y = 0; y < 13; y += 1) px(c, y % 3 ? '#a8752c' : '#e0b04a', x0 + 3, 8 + y * 4, 22, 1);
    px(c, '#8a1f14', x0 + 3, 60, 22, 30);
    px(c, '#e0b04a', x0 + 5, 62, 18, 1); px(c, '#e0b04a', x0 + 5, 87, 18, 1); px(c, '#e0b04a', x0 + 5, 62, 1, 26); px(c, '#e0b04a', x0 + 22, 62, 1, 26);
    for (const [x, y, w, h] of [[11, 70, 6, 10], [9, 72, 10, 6], [12, 66, 4, 18]] as const) px(c, '#c8962a', x0 + x, y, w, h);
    px(c, '#f4dc8a', x0 + 12, 73, 4, 4);
  }
  // 直格子窗
  px(c, '#7a1a12', 66, 0, 60, 96);
  px(c, '#4c100c', 69, 4, 54, 62);
  for (let x = 0; x < 11; x += 1) px(c, x % 2 ? '#c43a26' : '#a82a1a', 71 + x * 5, 4, 3, 62);
  for (const y of [14, 34, 54]) { px(c, '#d8a840', 69, y, 54, 2); px(c, '#8a5a18', 69, y + 2, 54, 1); }
  px(c, '#a82a1a', 69, 70, 54, 23);
  for (const x of [71, 98]) { px(c, '#e0b04a', x, 73, 23, 1); px(c, '#e0b04a', x, 89, 23, 1); px(c, '#e0b04a', x, 73, 1, 17); px(c, '#e0b04a', x + 22, 73, 1, 17); px(c, '#2f7a5a', x + 7, 79, 9, 5); px(c, '#e0b04a', x + 9, 80, 5, 3); }
  // 二樓的窗
  px(c, '#8a1f14', 128, 0, 64, 48);
  px(c, '#48100c', 131, 4, 58, 34);
  for (let x = 0; x < 12; x += 1) px(c, '#b83422', 133 + x * 5, 4, 2, 34);
  for (const y of [12, 28]) px(c, '#e0b04a', 131, y, 58, 2);
  for (let x = 0; x < 8; x += 1) px(c, x % 2 ? '#2f7a5a' : '#e0b04a', 132 + x * 7, 41, 5, 4);
  // 樑上的彩繪：五色的雲
  px(c, '#9c2418', 128, 52, 128, 24);
  for (let k = 0; k < 8; k += 1) {
    const x = 128 + k * 16;
    const t = ['#2f8a72', '#3f6ab8', '#e0a83a', '#6aa05a'][k % 4]!;
    px(c, t, x + 2, 60, 12, 6); px(c, t, x + 5, 57, 7, 3); px(c, '#fff0cc', x + 3, 61, 9, 1); px(c, '#fff0cc', x + 6, 58, 4, 1); px(c, '#f0c860', x + 6, 63, 3, 2);
    px(c, '#e8c060', x, 68, 16, 1);
  }
  px(c, '#e8c060', 128, 53, 128, 2); px(c, '#5a120c', 128, 73, 128, 3);
  px(c, '#b02a1c', 128, 80, 128, 12);
  for (let x = 0; x < 16; x += 1) { px(c, '#e0b04a', 129 + x * 8, 82, 6, 1); px(c, '#e0b04a', 129 + x * 8, 88, 6, 1); px(c, '#2f8a72', 131 + x * 8, 84, 2, 3); }
  // 唐破風裡：紅底，兩條金龍朝著中間的火焰寶珠，底下是雲
  px(c, '#a82616', 0, 100, 256, 96);
  for (let i = 0; i < 260; i += 1) px(c, pick(['#b42c1a', '#961f12'], r()), Math.floor(r() * 254), 100 + Math.floor(r() * 95), 2, 1);
  const cloud = (x: number, y: number, w: number, t: string) => { px(c, t, x, y, w, 5); px(c, t, x + 3, y - 3, w - 8, 3); px(c, '#ffe9a8', x + 1, y, w - 3, 1); };
  for (let k = 0; k < 11; k += 1) cloud(6 + k * 23, 180 + (k % 2) * 6, 21, k % 3 ? GOLD : '#d09a34');
  for (const s of [-1, 1]) {
    // 龍身：一節一節的弧線
    for (let i = 0; i < 90; i += 1) {
      const u = i / 90;
      const x = 128 + s * (22 + u * 88);
      const y = 152 + Math.sin(u * 9 + 0.6) * (13 - u * 6) + u * 14;
      const w = 9 * (1 - u * 0.75) + 1;
      px(c, i % 4 < 2 ? '#f0cc62' : '#d8a238', Math.round(x - w / 2), Math.round(y - w / 2), Math.ceil(w), Math.ceil(w));
      if (i % 5 === 0) px(c, '#ffeeb4', Math.round(x), Math.round(y - w / 2 - 2), 2, 2);
    }
    // 龍頭、角、爪
    const hx = 128 + s * 24;
    px(c, '#f4d470', hx - 8, 143, 16, 13); px(c, '#d8a238', s > 0 ? hx - 14 : hx + 6, 148, 8, 6); px(c, '#ffffff', hx - s * 3 - 1, 146, 3, 3); px(c, '#1a1410', hx - s * 4, 147, 2, 2);
    px(c, '#f4d470', hx + s * 6 - 1, 136, 3, 8); px(c, '#f4d470', hx + s * 10 - 1, 133, 3, 6); px(c, '#2f8a72', hx + s * 8 - 2, 154, 5, 5);
    for (const u of [0.35, 0.7]) { const x = Math.round(128 + s * (22 + u * 88)); px(c, '#f0cc62', x - 3, 166, 3, 8); px(c, '#f0cc62', x - 6, 173, 9, 2); }
  }
  for (const [x, y, w, h, t] of [[118, 128, 20, 26, '#e8402a'], [122, 120, 12, 10, '#e8402a'], [126, 114, 4, 8, '#f08a3a'], [120, 136, 16, 16, '#ffd860'], [123, 139, 10, 10, '#fff6d0']] as const) px(c, t, x, y, w, h);
  px(c, '#8a1f14', 196, 0, 56, 48);
  for (let x = 0; x < 7; x += 1) px(c, '#a82a1a', 198 + x * 8, 2, 5, 44);
}, 2));

const SIGN = {
  shurei: [0, 0, 200, 54], soba: [0, 58, 240, 46], noren: [0, 108, 132, 58], shuri: [140, 108, 44, 124], koku: [190, 108, 60, 60], menu: [190, 172, 60, 76],
  s0: [256, 0, 124, 32], s1: [384, 0, 124, 32], s2: [256, 34, 124, 32], s3: [384, 34, 124, 32], s4: [256, 68, 124, 32], s5: [384, 68, 124, 32], s6: [256, 102, 124, 32], s7: [384, 102, 124, 32],
} as const satisfies Record<string, Cell>;
export type SignKey = keyof typeof SIGN;
const STORES = [['お土産', '#c62828', '#f2ece0', 5.5], ['泡盛', '#1f5fa8', '#e6eef2', 5], ['シーサー', '#d97a1a', '#f4e6cc', 5.6], ['紅型', '#8a3aa8', '#f6e2dc', 4.6], ['黒糖', '#5a3a22', '#efe8d6', 5.6], ['ちんすこう', '#e07a1f', '#f4efc8', 5], ['かりゆし', '#2a7a46', '#f2ece0', 5.8], ['三線', '#15171f', '#e2eadf', 6]] as const;
export const signTexture = (): Texture => cutout(paint(512, 256, (c) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const board = ([x, y, w, h]: Cell, bg: string, edge: string, k = 3) => { px(c, edge, x, y, w, h); px(c, bg, x + k, y + k, w - k * 2, h - k * 2); };
  const words = (t: string, x: number, y: number, size: number, color: string, gap = 0, font = SERIF) => { c.font = `900 ${size}px ${font}`; c.fillStyle = color; if (!gap) c.fillText(t, x, y); else [...t].forEach((ch, i) => c.fillText(ch, x + (i - (t.length - 1) / 2) * gap, y)); };
  board(SIGN.shurei, '#1d1512', '#d8a83c', 4);
  words('守禮之邦', 100, 28, 38, '#f4d47a', 45);
  board(SIGN.soba, '#f4ecd8', '#5a3a22');
  words('沖縄そば 食堂', 120, 82, 31, '#5a2a14');
  px(c, '#2a3a6a', 0, 108, 132, 58);
  for (const x of [32, 65, 98]) c.clearRect(x, 126, 2, 40);
  words('そば', 66, 138, 38, '#ffffff', 50, SANS);
  [...'首里城'].forEach((ch, i) => words(ch, 162, 132 + i * 38, 34, '#3a3228'));
  board(SIGN.koku, '#1f6ab0', '#ffffff');
  words('國際通', 220, 138, 17, '#ffffff', 0, SANS);
  board(SIGN.menu, '#23362c', '#8a5a32', 4);
  words('沖繩麵', 220, 188, 14, '#fff4d8', 0, SANS); words('苦瓜炒蛋', 220, 208, 12, '#ffe08a', 0, SANS); px(c, '#f4efe2', 206, 222, 28, 12); px(c, '#e8c46a', 209, 222, 22, 3); px(c, '#a8483a', 214, 220, 10, 3);
  STORES.forEach(([t, col], i) => { const q = SIGN[`s${i}` as SignKey]; board(q, '#ffffff', col); words(t, q[0] + 62, q[1] + 17, t.length > 4 ? 21 : 24, col, 0, SANS); });
}, 1));

// 透光的：食堂裡面、店裡面、樓上的窗、遠處房子的窗（256×64）
const PANE = { soba: [0, 0, 96, 48], shop: [98, 0, 96, 48], blind: [196, 0, 30, 24], far: [228, 0, 14, 12], far2: [244, 0, 12, 12] } as const satisfies Record<string, Cell>;
export const paneTexture = (): Texture => cutout(paint(256, 64, (c, r) => {
  px(c, '#f8e4b8', 0, 0, 96, 48);
  px(c, '#e8c88c', 0, 30, 96, 18);
  for (let x = 0; x < 96; x += 12) px(c, '#d8b478', x, 0, 1, 30);
  for (let k = 0; k < 7; k += 1) { px(c, '#fff8e0', 6 + k * 13, 5, 7, 11); px(c, '#8a3a24', 8 + k * 13, 7, 3, 7); }
  for (const x of [8, 40, 70]) { px(c, '#8a5a32', x, 34, 20, 3); px(c, '#6a4428', x + 2, 37, 2, 11); px(c, '#6a4428', x + 16, 37, 2, 11); px(c, '#ffffff', x + 3, 31, 5, 3); px(c, '#ffffff', x + 12, 31, 5, 3); }
  for (const [x, t] of [[24, '#3a6a9a'], [57, '#a84a3a'], [86, '#4a7a4a']] as const) { px(c, t, x, 25, 8, 14); px(c, '#4a3020', x + 1, 18, 6, 4); px(c, '#e8b48a', x + 1, 21, 6, 4); }
  px(c, '#fbeccb', 98, 0, 96, 48);
  for (let x = 0; x < 12; x += 1) { px(c, pick(['#e8402e', '#3f86d0', '#f6c945', '#2bb673', '#ff8ad5', '#ffffff'], r()), 100 + x * 8, 5, 7, 11); px(c, 'rgba(255,255,255,.6)', 102 + x * 8, 8, 2, 3); }
  for (const y of [22, 34]) { px(c, '#8a5a32', 98, y + 8, 96, 2); for (let x = 0; x < 19; x += 1) px(c, pick(['#c98a3c', '#7a9a5a', '#b07ad0', '#d8382a', '#e8d8a8', '#4a90b8'], r()), 99 + x * 5, y + Math.floor(r() * 3), 4, 8); }
  px(c, '#d8eaf0', 196, 0, 30, 24);
  for (let y = 0; y < 24; y += 3) px(c, '#ffffff', 196, y, 30, 1);
  px(c, '#6a5444', 210, 0, 2, 24);
  px(c, '#fff0c8', 228, 0, 14, 12); px(c, '#c8a878', 234, 0, 2, 12); px(c, '#ffe0a0', 244, 0, 12, 12); px(c, '#b88a5a', 244, 5, 12, 1);
}, 3));
// 旗子：上下兩條邊，中間一朵扶桑花（顏色用頂點色）
export const flagTexture = (): Texture => cutout(paint(64, 32, (c) => {
  px(c, '#ffffff', 0, 0, 64, 32);
  px(c, '#f6dc7a', 0, 0, 64, 3); px(c, '#f6dc7a', 0, 29, 64, 3);
  for (const [x, y, w, h] of [[27, 6, 10, 9], [20, 11, 10, 9], [34, 11, 10, 9], [23, 18, 9, 8], [32, 18, 9, 8]] as const) px(c, '#f6dc7a', x, y, w, h);
  px(c, '#ffffff', 30, 14, 5, 5); px(c, '#ffffff', 34, 9, 2, 6);
}, 4));

const cellUv = ([x, y, w, h]: Cell, W: number, H: number): UV => [[(x + 0.2) / W, 1 - (y + h - 0.2) / H], [(x + w - 0.2) / W, 1 - (y + h - 0.2) / H], [(x + w - 0.2) / W, 1 - (y + 0.2) / H], [(x + 0.2) / W, 1 - (y + 0.2) / H]];

interface Hip { w: number; d: number; y: number; rise: number; over: number; ridge: number; deep?: number; lift?: number; rows?: number; cols?: number; tone?: string; ends?: boolean; z?: number }

// ── 一起移動的一組網格 ──
export class Parts {
  wood = new Geo(1.5);
  tile = new Geo(0.5);
  lime = new Geo(0.25);
  stone = new Geo(0.62);
  plain = new Geo();
  gold = new Geo();
  sign = new Geo();
  face = new Geo();
  glass = new Geo();
  lamp = new Geo();
  all = [this.wood, this.tile, this.lime, this.stone, this.plain, this.gold, this.sign, this.face, this.glass, this.lamp];
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  // 站在路上 s、往右 lat 的地方，面向起點
  on(s: number, lat = 0, y = heightAt(s), turn = 0): V3 {
    const f = frameAt(s);
    const q = toWorld(s, lat);
    this.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn);
    return [q.x, y, q.z];
  }
  get m(): Matrix4 { return this.wood.m; }
  // 在原本的位置裡再移動一下，做完放回去
  inner(x: number, y: number, z: number, ry: number, draw: () => void, rz = 0): void {
    const was = this.m.clone();
    const now = was.clone().multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
    if (rz) now.multiply(new Matrix4().makeRotationZ(rz));
    for (const g of this.all) g.m.copy(now);
    draw();
    for (const g of this.all) g.m.copy(was);
  }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  private quadUp(g: Geo, uv: UV, x: number, y: number, z: number, w: number, h: number): void {
    g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], uv, ['#ffffff'], [1]);
  }
  label(k: SignKey, x: number, y: number, z: number, w: number): void { const q = SIGN[k]; this.quadUp(this.sign, cellUv(q, 512, 256), x, y, z, w, (w * q[3]) / q[2]); }
  panel(k: keyof typeof FACE, x: number, y: number, z: number, w: number, h: number): void { this.quadUp(this.face, cellUv(FACE[k], 256, 256), x, y, z, w, h); }
  pane(k: keyof typeof PANE, x: number, y: number, z: number, w: number, h: number): void { this.quadUp(this.glass, cellUv(PANE[k], 256, 64), x, y, z, w, h); }

  // 任意方向的一根方條
  bar(g: Geo, a: V3, b: V3, w: number, h: number, color: string): void {
    const [A, B] = [new Vector3(...a), new Vector3(...b)];
    const dir = B.clone().sub(A).normalize();
    const side = dir.clone().cross(new Vector3(0, 1, 0));
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);
    side.normalize();
    const up = side.clone().cross(dir);
    const c = (s: number, u: number, p: Vector3): V3 => [p.x + (side.x * s * w) / 2 + (up.x * u * h) / 2, p.y + (side.y * s * w) / 2 + (up.y * u * h) / 2, p.z + (side.z * s * w) / 2 + (up.z * u * h) / 2];
    const L = A.distanceTo(B);
    const uv: UV = [[0, 0], [w, 0], [w, L], [0, L]];
    const f = (p: [V3, V3, V3, V3], s: number) => g.quad(p, uv, [color], [s]);
    f([c(-1, 1, A), c(1, 1, A), c(1, 1, B), c(-1, 1, B)], 1);
    f([c(1, -1, A), c(-1, -1, A), c(-1, -1, B), c(1, -1, B)], 0.7);
    f([c(1, -1, A), c(1, -1, B), c(1, 1, B), c(1, 1, A)], 0.92);
    f([c(-1, -1, B), c(-1, -1, A), c(-1, 1, A), c(-1, 1, B)], 0.92);
    f([c(-1, -1, B), c(-1, 1, B), c(1, 1, B), c(1, -1, B)], 0.95);
    f([c(-1, -1, A), c(1, -1, A), c(1, 1, A), c(-1, 1, A)], 0.95);
  }

  // 紅瓦的四坡屋頂：屋面微微往下凹、四個角翹起來，屋脊和垂脊抹白灰泥。deep＞0 的是下層屋簷（中間留給樓上）
  hip(o: Hip): void {
    const { w, d, y, rise, over, ridge, deep = 0, lift = 0, rows = 3, cols = 6, tone = TILE, z = 0 } = o;
    const [W, D, R, I] = [w / 2 + over, d / 2 + over, ridge / 2, deep / 2];
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const h = (t: number) => y + rise * (0.7 * t + 0.3 * t * t);
    for (let k = 0; k < 4; k += 1) {
      const A = (t: number) => (k % 2 ? mix(D, I, t) : mix(W, R, t));
      const B = (t: number) => (k % 2 ? mix(W, R, t) : mix(D, I, t));
      const pt = (u: number, t: number, drop = 0): V3 => {
        const [a, b] = [u * A(t), B(t)];
        const [px0, pz] = k === 0 ? [a, b] : k === 1 ? [b, -a] : k === 2 ? [-a, -b] : [-b, a];
        return [px0, h(t) + lift * Math.abs(u) ** 4 * (1 - t) ** 2 - drop, z + pz];
      };
      const L = Math.hypot(rise, B(0) - B(1));
      const n = Math.max(2, Math.round(cols * (k % 2 ? D / W : 1)));
      const tin = Math.min(0.9, (over + 0.1) / Math.max(0.2, B(0) - B(1)));
      const low = (u: number, t: number): V3 => pt(u, t, 0.17);
      for (let j = 0; j < n; j += 1) {
        const [u0, u1] = [(j / n) * 2 - 1, ((j + 1) / n) * 2 - 1];
        for (let i = 0; i < rows; i += 1) {
          const [t0, t1] = [i / rows, (i + 1) / rows];
          this.tile.quad([pt(u0, t0), pt(u1, t0), pt(u1, t1), pt(u0, t1)], [[u0 * A(t0) * 0.5, t0 * L * 0.5], [u1 * A(t0) * 0.5, t0 * L * 0.5], [u1 * A(t1) * 0.5, t1 * L * 0.5], [u0 * A(t1) * 0.5, t1 * L * 0.5]], [tone], [0.94, 0.94, 1.04, 1.04]);
        }
        // 簷底、簷口
        this.wood.quad([low(u1, 0), low(u0, 0), low(u0, tin), low(u1, tin)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#9c3a26'], [0.62]);
        this.wood.quad([low(u0, 0), low(u1, 0), pt(u1, 0), pt(u0, 0)], [[0, 0], [1, 0], [1, 0.2], [0, 0.2]], ['#8c2c1c'], [1]);
        if (!o.ends) continue;
        // 簷口一顆顆的瓦當和白灰泥
        const m = Math.max(1, Math.round(((u1 - u0) * A(0)) / 0.3));
        const ry = [0, Math.PI / 2, Math.PI, -Math.PI / 2][k]!;
        for (let q = 0; q < m; q += 1) {
          const v = pt(u0 + ((q + 0.5) / m) * (u1 - u0), 0);
          this.inner(v[0], v[1], v[2], ry, () => { this.plain.box(0, 0.03, 0.02, 0.17, 0.17, 0.08, { color: q % 2 ? '#c9583a' : '#d4694a', noBottom: true }); this.plain.box(0, 0.03, 0.055, 0.08, 0.08, 0.03, { color: MORTAR, noBottom: true }); });
        }
      }
      if (k % 2 === 0) for (const u of [-1, 1]) for (let i = 0; i < rows; i += 1) this.bar(this.plain, pt(u, i / rows, -0.07), pt(u, (i + 1) / rows, -0.07), 0.24, 0.22, MORTAR);
    }
    // 牆往上接到屋面，簷底才不會透光
    const wallTop = h(Math.min(0.9, over / Math.max(0.2, D - I), over / Math.max(0.2, W - R)));
    this.wood.box(0, (y + wallTop) / 2 - 0.12, z, w - 0.04, wallTop - y + 0.16, d - 0.04, { color: DEEP });
    if (deep) return;
    this.plain.box(0, h(1) + 0.12, z, ridge + 0.5, 0.36, 0.34, { color: MORTAR });
    this.tile.box(0, h(1) + 0.34, z, ridge + 0.3, 0.12, 0.22, { color: TILE_DARK });
  }
  // 單邊的小雨庇
  pent(w: number, y: number, z: number, out: number): void {
    const [a, b] = [-w / 2, w / 2];
    const drop = out * 0.45;
    this.tile.quad([[a, y - drop, z + out], [b, y - drop, z + out], [b, y, z], [a, y, z]], [[a * 0.5, 0], [b * 0.5, 0], [b * 0.5, out * 0.55], [a * 0.5, out * 0.55]], [TILE], [1]);
    this.wood.quad([[b, y - drop - 0.1, z + out], [a, y - drop - 0.1, z + out], [a, y - 0.1, z], [b, y - 0.1, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#7a4a34'], [0.6]);
    this.plain.box(0, y - drop - 0.03, z + out, w, 0.13, 0.06, { color: MORTAR });
    this.plain.box(0, y + 0.03, z + 0.05, w, 0.12, 0.14, { color: MORTAR });
  }
  // 白紙燈籠（晚上會亮）
  paper(x: number, y: number, z: number, k = 1): void {
    this.lamp.cyl(x, y - 0.17 * k, z, 0.1 * k, 0.17 * k, 0.12 * k, 9, '#ffffff');
    this.lamp.cyl(x, y - 0.05 * k, z, 0.17 * k, 0.17 * k, 0.1 * k, 9, '#ffffff');
    this.lamp.cyl(x, y + 0.05 * k, z, 0.17 * k, 0.1 * k, 0.12 * k, 9, '#ffffff');
    this.plain.cyl(x, y + 0.17 * k, z, 0.1 * k, 0.08 * k, 0.04 * k, 8, '#5a2a1c', 1, '#5a2a1c');
    this.plain.cyl(x, y - 0.21 * k, z, 0.07 * k, 0.1 * k, 0.04 * k, 8, '#5a2a1c');
    this.plain.box(x, y - 0.3 * k, z, 0.03, 0.18 * k, 0.03, { color: '#d8382a' });
  }
}

// ── 城牆：順著弧線砌，下寬上窄，頂端微微往外翻，轉角尖尖地翹起來 ──
export interface Along { x: number; z: number; top: number }
export class Rampart {
  g = new Geo();
  private up: number[] = [];
  private put(p: [V3, V3, V3, V3], uv: UV, colors: string[], shade: number[], up: number[]): void {
    this.g.quad(p, uv, colors, shade, undefined, true);
    this.up.push(...up);
  }
  run(line: readonly Along[], thick: number, o: { seed?: number; lean?: number; flare?: number; step?: number; glow?: number } = {}): void {
    const { lean = 0.09, flare = 0.24, step = 0.75, seed = 1, glow = 1 } = o;
    const r = seeded(seed * 331);
    const curve = new CatmullRomCurve3(line.map((q) => new Vector3(q.x, q.top, q.z)), false, 'centripetal');
    const L = curve.getLength();
    const N = Math.max(2, Math.round(L / step));
    const pts = curve.getSpacedPoints(N);
    const K = 6;
    const rows = pts.map((p, i) => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(N, i + 1)]!];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      // 右手邊
      const [nx, nz] = [-(b.z - a.z) / len, (b.x - a.x) / len];
      const side = (e: 1 | -1) => {
        const reach = thick / 2 + 0.75;
        const low = Math.min(groundAt(p.x + nx * e * reach, p.z + nz * e * reach), p.y - 0.4);
        const y0 = low - 0.5;
        return Array.from({ length: K + 1 }, (_, k): V3 => {
          const y = y0 + (p.y - y0) * (k / K) ** 0.85;
          const out = thick / 2 + lean * Math.min(5, p.y - y) + flare * smooth(1.3, 0, p.y - y) ** 2;
          return [p.x + nx * e * out, y, p.z + nz * e * out];
        });
      };
      return { right: side(1), left: side(-1) };
    });
    const c = new Color();
    const tone = (y: number, base: number, top: number, u: number) => {
      c.set(pick(LIME, r()));
      // 頂端一條條黑黑的水痕、牆腳有青苔
      const streak = smooth(0.35, 0.8, noise(u * 0.9 + seed * 7, 3)) * smooth(2.6, 0, top - y);
      c.lerp(new Color('#8c8878'), streak * 0.45);
      c.lerp(new Color('#9aa27a'), smooth(1.4, 0.3, y - base) * (0.3 + 0.3 * noise(u * 0.7, seed)));
      return `#${c.getHexString()}`;
    };
    for (let i = 0; i < N; i += 1) {
      const [A, B] = [rows[i]!, rows[i + 1]!];
      const [u0, u1] = [(i / N) * L, ((i + 1) / N) * L];
      for (const e of [1, -1] as const) {
        const [a, b] = e > 0 ? [A.right, B.right] : [B.left, A.left];
        const [ua, ub] = e > 0 ? [u0, u1] : [-u1, -u0];
        const [ba, bb] = [a[0]![1] + 0.5, b[0]![1] + 0.5];
        const top = a[K]![1];
        const lit = (q: V3, base: number, u: number) => glow * Math.exp(-Math.max(0, q[1] - base) * 0.36) * (0.3 + 0.7 * (0.5 + 0.5 * Math.cos((u * Math.PI * 2) / 4.6)) ** 2);
        for (let k = 0; k < K; k += 1) {
          const p: [V3, V3, V3, V3] = [a[k]!, b[k]!, b[k + 1]!, a[k + 1]!];
          const far = (j: number) => j === 1 || j === 2;
          this.put(p, p.map((q, j): [number, number] => [(far(j) ? ub : ua) * 0.25, q[1] * 0.25]), p.map((q, j) => tone(q[1], far(j) ? bb : ba, top, far(j) ? ub : ua)), [k ? 1 : 0.72, k ? 1 : 0.72, k === K - 1 ? 1.06 : 1, k === K - 1 ? 1.06 : 1], p.map((q, j) => lit(q, far(j) ? bb : ba, far(j) ? ub : ua)));
        }
      }
      const t = thick * 0.25;
      this.put([A.left[K]!, A.right[K]!, B.right[K]!, B.left[K]!], [[0, u0 * 0.25], [t, u0 * 0.25], [t, u1 * 0.25], [0, u1 * 0.25]], [pick(['#e6e0d0', '#dcd6c6', '#ece7da'], r())], [1.02], [0, 0, 0, 0]);
    }
    // 兩頭
    for (const [row, e] of [[rows[0]!, -1], [rows[N]!, 1]] as const) for (let k = 0; k < K; k += 1) {
      const [a, b] = e > 0 ? [row.right, row.left] : [row.left, row.right];
      const w = Math.hypot(a[k]![0] - b[k]![0], a[k]![2] - b[k]![2]) * 0.25;
      this.put([a[k]!, b[k]!, b[k + 1]!, a[k + 1]!], [[0, a[k]![1] * 0.25], [w, b[k]![1] * 0.25], [w, b[k + 1]![1] * 0.25], [0, a[k + 1]![1] * 0.25]], [pick(LIME, r())], [0.98], [0, 0, 0, 0]);
    }
  }
  build(): BufferGeometry {
    const g = this.g.build();
    g.setAttribute('aUp', new Float32BufferAttribute(this.up, 1));
    return g;
  }
}

// 每一段城牆
export function ramparts(w: Rampart): void {
  // 石階右邊的高牆：從守禮門後面一路彎上去，到展望台前面慢慢收掉；轉角翹起來
  const right: Along[] = [];
  for (let s = 21.6; s <= 46.4; s += 1.55) right.push({ ...toWorld(s, edgeR(s) + 0.1), top: Math.max(5.9, heightAt(s) + 3.3) - 2.7 * smooth(42, 46.4, s) + 0.75 * smooth(23.4, 21.6, s) });
  w.run(right, 1.05, { seed: 3 });
  // 小丘前面那道，往東彎過去
  w.run(FRONT.map(([x, z], i) => ({ x, z, top: i === 0 ? 6.65 : i === 1 ? 5.85 : i < 5 ? 5.95 : 6 + (i - 4) * 1.9 })), 1.1, { seed: 4, glow: 0.8 });
  // 石階左邊：一開始高一點夾著石階，再放低看得到海；展望台往外凸
  const left: Along[] = [];
  for (let s = 21.6; s <= 62.4; s += 1.36) left.push({ ...toWorld(s, -edgeL(s) - 0.32), top: heightAt(s) + 2.1 - 1.3 * smooth(25, 34, s) - 0.16 * smooth(45, 48, s) + 0.5 * smooth(23.4, 21.6, s) });
  w.run(left, 0.62, { seed: 5, flare: 0.1, glow: 0.9 });
  // 御庭外面那一圈
  const high = (list: readonly (readonly [number, number])[], horn: number) => list.map(([x, z], i) => ({ x, z, top: TOP + (i === 0 ? 1.9 : 1.35) + (i === horn ? 0.7 : 0) }));
  w.run(high(CASTLE_L, 4), 1.5, { seed: 6 });
  w.run(high(CASTLE_R, 3), 1.5, { seed: 7 });
}

// ── 石板路和石階、廣場的地磚、御庭的紅白條紋 ──
const slabUv = (r: Rand): UV => { const [u, v] = [r() < 0.5 ? 0 : 0.5, r() < 0.5 ? 0 : 0.5]; return [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]]; };
export function paving(g: Geo): void {
  const r = seeded(1429);
  const tones = ['#c9c1ad', '#bdb5a1', '#d3ccba', '#b4ab96', '#c4bba4'];
  const quad = (p: [V3, V3, V3, V3], color: string, shade = 1) => g.quad(p, slabUv(r), [color], [shade], undefined, true);
  for (let i = Math.floor(14.6 / STEP); i * STEP < 85.6; i += 1) {
    const [s0, s1] = [i * STEP, (i + 1) * STEP];
    const m = (s0 + s1) / 2;
    const st = onStairs(m);
    const [y0, y1] = st ? [heightAt(m), heightAt(m)] : [heightAt(s0), heightAt(s1)];
    const [l, rr] = [m < 21 ? halfWidth(m) + 0.5 : edgeL(m) + 0.3, m < 21 ? halfWidth(m) + 0.5 : m < 46 ? edgeR(m) - 0.2 : halfWidth(m) + 0.35];
    let x = -l;
    while (x < rr - 0.05) {
      let w = (st ? 1 : 0.6) + r() * 0.75;
      if (rr - x - w < 0.5) w = rr - x;
      const [a, b, c, d] = [toWorld(s0, x), toWorld(s0, x + w), toWorld(s1, x + w), toWorld(s1, x)];
      const color = pick(tones, r());
      const lift = st ? 0 : r() * 0.012;
      quad([[a.x, y0 + lift, a.z], [b.x, y0 + lift, b.z], [c.x, y1 + lift, c.z], [d.x, y1 + lift, d.z]], color);
      if (st) quad([[a.x, y0 - 0.24, a.z], [b.x, y0 - 0.24, b.z], [b.x, y0, b.z], [a.x, y0, a.z]], color, 0.62);
      x += w;
    }
  }
}
// 珊瑚色地磚的廣場
export function plazaFloor(g: Geo): void {
  const r = seeded(1430);
  for (let x = -11; x < 11; x += 1) for (let z = 32; z > 7.6; z -= 1) {
    // 守禮門前面往路中間收
    if (Math.abs(x + 0.5) > 11 - 7.6 * smooth(13.6, 9, z)) continue;
    const ring = Math.abs(Math.abs(x + 0.5) - 4.5) < 0.6 || z % 6 < 0.5;
    g.quad([[x, 0.012, z], [x + 1, 0.012, z], [x + 1, 0.012, z - 1], [x, 0.012, z - 1]], slabUv(r), [ring ? pick(['#d29a78', '#c98e6c'], r()) : pick(['#ecd8bc', '#e6cfae', '#f0dfc6', '#e2c8a4'], r())], [1], undefined, true);
  }
  // 三線的小舞台
  for (let k = 0; k < 2; k += 1) g.at(-5.7, 0, 17.9).cyl(0, 0.012, 0, 1.55 - k * 0.3, 1.5 - k * 0.3, 0.09 + k * 0.08, 20, k ? '#e2d2b2' : '#c8b490', 0.8, k ? '#eadcc0' : '#d6c2a0');
}
export function court(g: Geo): void {
  const r = seeded(77);
  const [z0, z1] = [-42, -66.6];
  const n = 16;
  const W = 29.2 / (n * 2);
  const y = TOP + 0.015;
  // 紅白條紋，一路往正殿收過去
  for (let i = 0; i < n * 2; i += 1) {
    const x = CX - 14.6 + i * W;
    if (Math.abs(x + W / 2 - CX) < 1.3) continue;
    for (let z = z0; z > z1; z -= 1.23) g.quad([[x, y, z], [x + W, y, z], [x + W, y, z - 1.23], [x, y, z - 1.23]], slabUv(r), [i % 2 === 0 ? pick(['#c4553a', '#b84c33', '#cc6044'], r()) : pick(['#f0e7d6', '#e6dcc8', '#f6efe2'], r())], [1], undefined, true);
  }
  // 中間的浮道：比兩旁高一點
  for (let z = z0 + 1.2; z > -64.5; z -= 0.82) {
    for (let k = 0; k < 3; k += 1) g.at(CX - 0.86 + k * 0.86, y, z - 0.41).box(0, 0, 0, 0.862, 0.04, 0.824, { color: pick(['#a04a34', '#94422e', '#a8533c'], r()), noBottom: true });
    for (const e of [-1, 1]) g.at(CX + e * 1.42, y, z - 0.41).box(0, 0, 0, 0.26, 0.05, 0.81, { color: '#e2dac8', noBottom: true });
  }
}

// ── 風獅爺：坐著的獅子，鬃毛捲捲的；open 張嘴（阿）、不然閉嘴（吽）。臉朝 +z，高約 k 公尺 ──
export function shisa(g: Geo, x: number, y: number, z: number, ry: number, k: number, open: boolean, coat: readonly [string, string] = ['#d0713f', '#8a3a1e'], cell = 0.055): void {
  g.at(x, y, z, ry);
  const [body, mane] = coat;
  const size = cell * k;
  const e = (p: V3, c: V3, s: V3) => ((p[0] - c[0]) / s[0]) ** 2 + ((p[1] - c[1]) / s[1]) ** 2 + ((p[2] - c[2]) / s[2]) ** 2 < 1;
  const [nx, ny, nz] = [Math.ceil(0.64 / cell / 2) * 2 + 1, Math.ceil(1.04 / cell), Math.ceil(0.84 / cell)];
  g.voxels([nx, ny, nz], size, [(-nx * size) / 2, 0, -0.42 * k], (vx, vy, vz) => {
    const p: V3 = [vx / k, vy / k, vz / k];
    const [a, b, c] = p;
    const ax = Math.abs(a);
    const curl = (Math.round(a / 0.11) + Math.round(b / 0.11) + Math.round(c / 0.11)) % 2;
    if (e(p, [0, 0.66, 0.2], [0.185, 0.17, 0.19])) {
      if (c > 0.27 && b > 0.52 && b < 0.6 && ax < 0.13) return open ? (b > 0.57 ? '#fff6e6' : '#8a1c14') : '#5a2414';
      if (c > 0.26 && Math.abs(b - 0.72) < 0.035 && Math.abs(ax - 0.085) < 0.04) return ax > 0.09 ? '#fff6e6' : '#1a1512';
      if (c > 0.31 && ax < 0.055 && b > 0.62 && b < 0.68) return mane;
      return body;
    }
    if (e(p, [0, 0.68, 0.03], [0.3, 0.28, 0.2])) return curl ? mane : body;
    if (ax > 0.13 && ax < 0.24 && b > 0.86 && b < 1 && Math.abs(c - 0.05) < 0.05) return body;
    if (e(p, [0, 0.36, 0.02], [0.18, 0.28, 0.18])) return b < 0.46 && c > 0.12 && ax < 0.07 ? '#e8b080' : body;
    if (e(p, [0, 0.17, -0.12], [0.24, 0.19, 0.22])) return body;
    if (ax > 0.06 && ax < 0.19 && Math.abs(c - 0.17) < 0.06 && b < 0.36) return body;
    if (ax > 0.05 && ax < 0.21 && c > 0.1 && c < 0.31 && b < 0.08) return b < 0.04 && c > 0.26 ? mane : body;
    if (e(p, [0, 0.52, -0.29], [0.12, 0.26, 0.09])) return curl ? mane : body;
    return null;
  });
}

// ── 龍 ──
function dragonHead(p: Parts, k: number): void {
  const g = p.gold;
  const b = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) => g.box(x * k, y * k, z * k, w * k, h * k, d * k, { color });
  b(0, 0.1, 0, 0.46, 0.38, 0.46, GOLD);
  b(0, 0.06, 0.36, 0.36, 0.2, 0.36, '#f2cf6a');
  b(0, 0.18, 0.5, 0.26, 0.1, 0.12, GOLD);
  b(0, -0.17, 0.28, 0.3, 0.09, 0.34, GOLD_DARK);
  b(0, -0.08, 0.26, 0.24, 0.1, 0.3, '#a82418');
  for (const s of [-1, 1]) {
    b(s * 0.17, 0.25, 0.2, 0.13, 0.11, 0.1, '#ffffff');
    b(s * 0.18, 0.25, 0.255, 0.06, 0.07, 0.02, '#15110e');
    b(s * 0.17, 0.34, 0.18, 0.18, 0.06, 0.16, '#2f8a5a');
    b(s * 0.12, -0.05, 0.5, 0.05, 0.1, 0.04, '#fff6e0');
    p.bar(g, [s * 0.14 * k, 0.28 * k, -0.05 * k], [s * 0.26 * k, 0.62 * k, -0.34 * k], 0.07 * k, 0.07 * k, '#f8e0a0');
    p.bar(g, [s * 0.18 * k, 0.04 * k, 0.5 * k], [s * 0.5 * k, 0.2 * k, 0.62 * k], 0.035 * k, 0.035 * k, '#f8e0a0');
    for (const [y, z] of [[0.24, -0.2], [0.06, -0.26], [-0.12, -0.22]] as const) b(s * 0.27, y, z, 0.14, 0.13, 0.26, y > 0.1 ? '#2f8a5a' : GOLD_DARK);
  }
}
// 龍盤著柱子往上爬：柱子半徑 r、從 y0 到 y1，頭朝 +z
function coil(p: Parts, x: number, z: number, y0: number, y1: number, r: number, turn: number, k = 1): void {
  const N = 40;
  const at = (i: number): V3 => { const t = i / N; const a = (1 - t) * Math.PI * 5 * turn; const R = r + 0.09 * k; return [x + Math.sin(a) * R, y0 + (y1 - y0) * t, z + Math.cos(a) * R]; };
  for (let i = 0; i < N; i += 1) {
    const w = (0.1 + 0.15 * Math.min(1, i / 14)) * k;
    p.bar(p.gold, at(i), at(i + 1.15), w, w, i % 2 ? GOLD : '#d2a036');
    if (i % 2 || i < 4) continue;
    const q = at(i);
    const [ox, oz] = [q[0] - x, q[2] - z];
    const l = Math.hypot(ox, oz);
    p.bar(p.gold, q, [x + (ox / l) * (r + 0.27 * k), q[1] + 0.09, z + (oz / l) * (r + 0.27 * k)], 0.05, 0.1, '#f8e0a0');
  }
  const h = at(N);
  p.inner(h[0], h[1] + 0.16 * k, h[2] + 0.06, -turn * 0.25, () => dragonHead(p, 0.78 * k));
}

// 唐破風：中間鼓起來、兩邊往外翹的弧形山牆，往前伸出來
function karahafu(p: Parts, o: { w: number; h: number; y: number; z0: number; z1: number }): void {
  const N = 26;
  const f = (u: number) => o.y + o.h * (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 0.92 + 0.3 * u ** 8;
  const X = (u: number) => (u * o.w) / 2;
  const box01: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  let arc = 0;
  const front = o.z1 + 0.16;
  for (let i = 0; i < N; i += 1) {
    const [u0, u1] = [(i / N) * 2 - 1, ((i + 1) / N) * 2 - 1];
    const [x0, x1, a, b] = [X(u0), X(u1), f(u0), f(u1)];
    const [v0, v1] = [arc * 0.5, (arc + Math.hypot(x1 - x0, b - a)) * 0.5];
    arc = v1 * 2;
    p.tile.quad([[x0, a, front], [x1, b, front], [x1, b, o.z0], [x0, a, o.z0]], [[o.z1 * 0.5, v0], [o.z1 * 0.5, v1], [o.z0 * 0.5, v1], [o.z0 * 0.5, v0]], [TILE], [1.02]);
    p.wood.quad([[x1, b - 0.2, front], [x0, a - 0.2, front], [x0, a - 0.2, o.z0], [x1, b - 0.2, o.z0]], box01, ['#a83422'], [0.62]);
    const band = (d0: number, d1: number, z: number, g: Geo, color: string) => g.quad([[x0, a - d1, z], [x1, b - d1, z], [x1, b - d0, z], [x0, a - d0, z]], box01, [color], [1]);
    band(-0.1, 0.06, front + 0.02, p.plain, MORTAR);
    band(0.05, 0.44, front, p.wood, '#c23a26');
    band(0.4, 0.48, front + 0.02, p.gold, GOLD);
    p.plain.quad([[x0, a + 0.1, front + 0.02], [x1, b + 0.1, front + 0.02], [x1, b + 0.1, front - 0.22], [x0, a + 0.1, front - 0.22]], box01, [MORTAR], [1.02]);
    // 裡面的金龍
    const low = o.y - 0.45;
    const [ta, tb] = [Math.max(low, a - 0.3), Math.max(low, b - 0.3)];
    const [cx, cy, cw, ch] = FACE.gable;
    const U = (x: number) => (cx + (0.5 + x / o.w) * cw) / 256;
    const V = (y: number) => 1 - (cy + ch - ((y - low) / (o.h + 0.2)) * ch) / 256;
    p.face.quad([[x0, low, o.z1 - 0.24], [x1, low, o.z1 - 0.24], [x1, tb, o.z1 - 0.24], [x0, ta, o.z1 - 0.24]], [[U(x0), V(low)], [U(x1), V(low)], [U(x1), V(tb)], [U(x0), V(ta)]], ['#ffffff'], [1.05]);
    // 簷口的瓦當
    p.plain.box((x0 + x1) / 2, (a + b) / 2 + 0.02, front + 0.05, 0.13, 0.13, 0.05, { color: '#d4694a' });
  }
  const top = o.y + o.h;
  p.plain.box(0, top + 0.16, (o.z0 + o.z1) / 2, 0.36, 0.3, o.z1 - o.z0 + 0.3, { color: MORTAR });
  p.inner(0, top + 0.42, o.z1 + 0.12, 0, () => dragonHead(p, 1.15));
  // 正中間垂下來的金色懸魚
  for (const [y, w] of [[-0.55, 0.9], [-0.75, 0.6], [-0.95, 0.3]] as const) p.gold.box(0, top + y, front + 0.04, w, 0.24, 0.06, { color: GOLD });
  for (const s of [-1, 1]) for (const u of [0.36, 0.72]) p.gold.box(s * X(u), f(u) - 0.24, front + 0.03, 0.34, 0.2, 0.04, { color: GOLD });
}

// 一面牆：一根根柱子、中間一格格門窗，上面一條彩繪的樑。面朝 +z、牆面在 z
function bays(p: Parts, w: number, n: number, y: number, h: number, z: number, kind: (i: number) => keyof typeof FACE, o: { r?: number; column?: string; sill?: number; clouds?: number } = {}): void {
  const { r = 0.19, column = RED, sill = 0.12, clouds = 0.62 } = o;
  const step = w / n;
  for (let i = 0; i <= n; i += 1) {
    const x = -w / 2 + i * step;
    p.wood.cyl(x, y, z + 0.1, r, r * 0.94, h, 10, column, 0.8);
    p.stone.cyl(x, y - 0.02, z + 0.1, r * 1.5, r * 1.35, 0.14, 10, '#d8d0be', 0.8, '#d8d0be');
    p.gold.cyl(x, y + h - clouds - 0.16, z + 0.1, r * 1.08, r * 1.08, 0.08, 10, GOLD);
    if (i === n) break;
    const c = x + step / 2;
    p.panel(kind(i), c, y + sill + (h - clouds - sill - 0.1) / 2, z + 0.04, step - r * 1.6, h - clouds - sill - 0.1);
    p.panel('cloud', c, y + h - clouds / 2, z + 0.19, step, clouds);
  }
  p.wood.box(0, y + h - clouds / 2, z + 0.08, w + r * 2, clouds, 0.18, { color: DEEP, along: true });
  p.wood.box(0, y + sill / 2, z + 0.06, w, sill, 0.16, { color: DEEP, along: true });
}

// ── 正殿：站在正面的中間（一樓牆面 z = 0），台基、石階往前 ──
export function seiden(p: Parts, solid: Solid): void {
  p.at(CX, TOP, HALL_Z);
  const B = 1.6;
  const LIGHT = '#eae4d4';
  p.lime.box(0, B / 2, -4.6, 31, B, 17.4, { color: '#ddd6c4', ao: 0.7, noBottom: true });
  p.stone.box(0, B + 0.03, -4.6, 31.4, 0.14, 17.8, { color: LIGHT });
  p.stone.box(0, 0.12, -4.6, 31.5, 0.24, 17.9, { color: '#cfc7b4', noBottom: true });
  for (let i = 0; i < 12; i += 1) p.stone.box((i < 6 ? -1 : 1) * (3.8 + (i % 6) * 2.06), 0.86, 4.12, 1.5, 0.7, 0.08, { color: '#e4ddcb' });
  // 石階、兩旁的欄杆
  for (let i = 0; i < 8; i += 1) p.stone.box(0, (B - i * 0.2) / 2, 4.3 + i * 0.33 + 0.16, 5.2, B - i * 0.2, 0.33, { color: i % 2 ? '#dcd5c3' : '#e6dfce', ao: 0.85, top: LIGHT, noBottom: true });
  const post = (x: number, y: number, z: number, k = 1) => {
    p.stone.box(x, y + 0.5 * k, z, 0.24, 1.02 * k, 0.24, { color: '#e2dbca', ao: 0.8 });
    p.stone.cyl(x, y + 1 * k, z, 0.13, 0.17, 0.08, 8, LIGHT);
    p.stone.cyl(x, y + 1.08 * k, z, 0.17, 0.05, 0.2, 8, LIGHT, 1, LIGHT);
  };
  const rail = (a: V3, b: V3) => { for (const [h, w] of [[0.76, 0.14], [0.34, 0.1]] as const) p.bar(p.stone, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], w, w, '#e6dfce'); };
  for (const s of [-1, 1]) {
    post(s * 2.75, B, 4.1); post(s * 2.75, 0, 7.05, 1.15); post(s * 2.75, 0.72, 5.6);
    rail([s * 2.75, B, 4.1], [s * 2.75, 0.1, 7.05]);
    p.stone.box(s * 2.75, 0.4, 5.4, 0.3, 0.9, 2.6, { color: '#d8d0be', noBottom: true });
    for (let k = 0; k < 6; k += 1) { const [a, b] = [2.75 + k * 2.09, 2.75 + (k + 1) * 2.09]; post(s * b, B, 4.1); rail([s * a, B, 4.1], [s * b, B, 4.1]); for (const q of [0.33, 0.67]) p.stone.box(s * (a + (b - a) * q), B + 0.4, 4.1, 0.1, 0.7, 0.1, { color: '#dcd5c3' }); }
    for (let k = 0; k < 7; k += 1) { const z = 4.1 - k * 2.3; rail([s * 15.3, B, z], [s * 15.3, B, z - 2.3]); post(s * 15.3, B, z - 2.3); }
    // 石階前面一對金色的大龍柱
    const [dx, dz] = [s * 3.7, 7.6];
    p.stone.cyl(dx, 0, dz, 0.75, 0.66, 0.34, 8, '#d8d0be', 0.7, LIGHT);
    p.stone.cyl(dx, 0.34, dz, 0.55, 0.48, 0.2, 8, '#e6dfce', 0.9, LIGHT);
    p.gold.cyl(dx, 0.5, dz, 0.24, 0.2, 2.7, 10, GOLD_DARK, 0.8, GOLD);
    coil(p, dx, dz, 0.6, 3.15, 0.2, s, 1.25);
    const w = p.world(dx, 0, dz);
    solid.push({ x: w.x, z: w.z, r: 1 });
  }
  // 一樓
  p.wood.box(0, B + 2.2, -6.6, 26, 4.4, 13, { color: '#9c2a1c', ao: 0.7, noBottom: true });
  bays(p, 26, 11, B, 4.4, 0, (i) => (i > 3 && i < 7 ? 'door' : 'lat'));
  for (const s of [-1, 1]) p.inner(s * 13, 0, -6.6, (s * Math.PI) / 2, () => bays(p, 13, 5, B, 4.4, 0, () => 'lat'));
  // 簷下的椽子
  const rafters = (w: number, y: number, z: number, out: number, drop: number) => { const n = Math.round(w / 0.52); for (let i = 0; i <= n; i += 1) p.bar(p.wood, [-w / 2 + (i / n) * w, y, z], [-w / 2 + (i / n) * w, y - drop, z + out], 0.1, 0.12, i % 2 ? '#c4442e' : '#a8301f'); };
  rafters(28, 6.28, 0, 2, 0.32);
  p.hip({ w: 26, d: 13, y: B + 4.4, rise: 2.4, over: 2.2, ridge: 21.4, deep: 9, z: -6.5, lift: 0.55, rows: 3, cols: 18, ends: true });
  // 二樓
  const Y2 = 8.9;
  p.wood.box(0, Y2 + 1.2, -6.5, 21, 4.2, 8.6, { color: '#9c2a1c', noBottom: true });
  const upper = { r: 0.16, clouds: 0.6, sill: 0.5 };
  p.inner(0, 0, -2.2, 0, () => { bays(p, 21, 11, Y2, 3.3, 0, () => 'win', upper); rafters(24, Y2 + 3.62, 0, 2.2, 0.34); });
  for (const s of [-1, 1]) p.inner(s * 10.5, 0, -6.5, (s * Math.PI) / 2, () => bays(p, 8.6, 4, Y2, 3.3, 0, () => 'win', upper));
  p.hip({ w: 21, d: 8.6, y: Y2 + 3.3, rise: 5.2, over: 2.5, ridge: 13.6, z: -6.5, lift: 0.8, rows: 5, cols: 18, ends: true });
  // 屋脊：白灰泥、兩端和中間的金色龍頭
  const top = Y2 + 8.5;
  p.plain.box(0, top + 0.42, -6.5, 13.8, 0.5, 0.44, { color: MORTAR });
  for (let i = 0; i < 12; i += 1) p.gold.box(-6 + i * 1.09, top + 0.42, -6.26, 0.5, 0.2, 0.04, { color: i % 2 ? GOLD : '#2f8a5a' });
  p.tile.box(0, top + 0.72, -6.5, 14, 0.14, 0.3, { color: TILE_DARK });
  for (const s of [-1, 1]) p.inner(s * 6.9, top + 0.95, -6.5, (s * Math.PI) / 2, () => dragonHead(p, 2));
  p.inner(0, top + 1.05, -6.4, 0, () => dragonHead(p, 1.75));
  // 正面的唐破風、向拜的柱子（中間兩根盤著金龍）
  for (const s of [-1, 1]) for (const x of [1.85, 4.3]) {
    p.wood.cyl(s * x, B, 2.95, 0.24, 0.22, 4.3, 12, RED, 0.85);
    p.stone.cyl(s * x, B, 2.95, 0.42, 0.34, 0.26, 10, LIGHT, 0.8, LIGHT);
    if (x < 2) coil(p, s * x, 2.95, B + 0.35, B + 3.2, 0.22, s, 0.95);
    p.bar(p.wood, [s * x, B + 3.95, 2.95], [s * x, B + 3.95, 0], 0.3, 0.34, RED);
    p.gold.cyl(s * x, B + 3.5, 2.95, 0.26, 0.26, 0.1, 12, GOLD);
  }
  p.wood.box(0, B + 3.98, 2.95, 9.4, 0.46, 0.34, { color: DEEP, along: true });
  for (let i = 0; i < 4; i += 1) p.panel('cloud', -3.45 + i * 2.3, B + 3.98, 3.14, 2.3, 0.44);
  for (const x of [-3.1, 0, 3.1]) { p.gold.box(x, B + 4.38, 3, 0.7, 0.22, 0.3, { color: GOLD }); p.wood.box(x, B + 4.3, 2.95, 1.1, 0.2, 0.3, { color: '#2f7a5a' }); }
  karahafu(p, { w: 10.6, h: 2.55, y: B + 4.75, z0: -2.1, z1: 3.5 });
}

// 御庭左右兩邊的長殿：面朝 +z、w 是寬
export function sideHall(p: Parts, w: number): void {
  p.stone.box(0, 0.25, -3.4, w + 1.4, 0.5, 8.4, { color: '#dcd5c3', ao: 0.7, noBottom: true });
  p.wood.box(0, 2.2, -3.5, w, 3.5, 7, { color: '#8a2c1e', ao: 0.75, noBottom: true });
  bays(p, w, Math.round(w / 2.2), 0.5, 3.4, 0, (i) => (i % 4 === 1 || i % 4 === 2 ? 'door' : 'lat'), { r: 0.15, column: '#a83624', clouds: 0.45 });
  p.hip({ w, d: 7, y: 3.9, rise: 2.5, over: 1.5, ridge: w - 5, z: -3.5, lift: 0.3, rows: 3, cols: 14, ends: true });
  for (const e of [-1, 1]) {
    const q = p.world((e * (w - 5)) / 2, 6.6, -3.5);
    const v = p.world((e * (w - 5)) / 2 + e, 6.6, -3.5).sub(q);
    shisa(p.plain, q.x, q.y, q.z, Math.atan2(v.x, v.z), 0.75, e > 0, undefined, 0.1);
  }
}

// ── 守禮門：四根紅柱、兩層紅瓦屋頂、「守禮之邦」的匾 ──
export function shureimon(p: Parts, solid: Solid): void {
  p.on(SHUREI_S);
  for (const x of [-3.75, -1.85, 1.85, 3.75]) {
    p.stone.box(x, 0.14, 0, 0.92, 0.32, 1.5, { color: '#cfc7b4', ao: 0.7 });
    p.stone.cyl(x, 0.3, 0, 0.34, 0.27, 0.2, 10, '#e2dbca');
    p.wood.cyl(x, 0.4, 0, 0.22, 0.2, 3.95, 12, RED, 0.85);
    // 前後的撐木
    for (const e of [-1, 1]) { p.wood.cyl(x, 0.3, e * 0.55, 0.09, 0.08, 1.7, 8, '#a8301f', 0.8); p.wood.box(x, 1.5, e * 0.3, 0.12, 0.14, 0.62, { color: DEEP }); p.gold.box(x, 2.02, e * 0.55, 0.2, 0.08, 0.2, { color: GOLD }); }
    p.gold.cyl(x, 2.9, 0, 0.23, 0.23, 0.08, 12, GOLD);
    const q = p.world(x, 0, 0);
    solid.push({ x: q.x, z: q.z, r: 0.55 });
  }
  p.wood.box(0, 3.15, 0, 8.6, 0.3, 0.24, { color: '#a8301f', along: true });
  p.wood.box(0, 3.95, 0, 8.4, 0.5, 0.3, { color: DEEP, along: true });
  for (const e of [0, Math.PI]) p.inner(0, 0, 0, e, () => {
    for (const [x, w] of [[-2.8, 1.6], [0, 3.4], [2.8, 1.6]] as const) { p.panel('cloud', x, 3.95, 0.17, w, 0.46); p.panel('line', x, 3.15, 0.13, w, 0.24); p.panel('wood', x, 3.52, 0.1, w, 0.36); }
    for (let k = 0; k < 15; k += 1) p.wood.box(-4.1 + k * 0.586, 4.24, 0.45, 0.12, 0.12, 0.9, { color: k % 2 ? '#c4442e' : '#a8301f' });
  });
  p.hip({ w: 8.4, d: 1.1, y: 4.25, rise: 0.95, over: 0.85, ridge: 6.8, deep: 0.5, lift: 0.22, rows: 2, cols: 12, ends: true });
  p.wood.box(0, 5.35, 0, 4.7, 0.95, 0.7, { color: '#9c2a1c' });
  for (const x of [-2.2, -1.45, 1.45, 2.2]) for (const e of [-1, 1]) p.wood.cyl(x, 4.85, e * 0.36, 0.1, 0.1, 0.95, 8, RED);
  for (const e of [0, Math.PI]) p.inner(0, 0, 0, e, () => { p.panel('cloud', 0, 5.72, 0.375, 4.4, 0.24); p.wood.box(0, 5.28, 0.4, 2.72, 0.78, 0.1, { color: '#8a5a1c' }); p.label('shurei', 0, 5.28, 0.46, 2.6); });
  p.hip({ w: 4.9, d: 1, y: 5.85, rise: 1.1, over: 0.95, ridge: 3.9, lift: 0.26, rows: 3, cols: 9, ends: true });
  for (const e of [-1, 1]) p.inner(e * 2, 7.2, 0, (e * Math.PI) / 2, () => dragonHead(p, 0.62));
}

// ── 城門：石砌的拱門，上面一座紅瓦的小樓 ──
export function castleGate(p: Parts, solid: Solid): void {
  p.at(CX, TOP, GATE_Z);
  const [half, spring, H, D] = [1.85, 1.75, 4.45, 3.8];
  const stone = '#d8d1bf';
  for (const s of [-1, 1]) {
    p.lime.box(s * (half + 1.5), H / 2 - 0.2, 0, 3, H + 0.4, D, { color: stone, ao: 0.75, noBottom: true });
    for (const z of [1.2, -1.2]) solid.push({ x: CX + s * (half + 0.5), z: GATE_Z + z, r: 0.62 });
    // 打開的木門
    p.wood.box(s * (half - 0.06), 1.35, -0.9, 0.09, 2.7, 1.7, { color: '#8a2418', ao: 0.8 });
    for (let k = 0; k < 9; k += 1) p.gold.box(s * (half - 0.12), 0.5 + Math.floor(k / 3) * 0.85, -1.5 + (k % 3) * 0.6, 0.05, 0.12, 0.12, { color: GOLD });
  }
  const N = 14;
  const arch = (t: number): [number, number] => { const a = Math.PI * (1 - t); return [Math.cos(a) * half, spring + Math.sin(a) * half]; };
  const uv = (x: number, y: number): [number, number] => [x * 0.25, y * 0.25];
  for (let i = 0; i < N; i += 1) {
    const [[x0, y0], [x1, y1]] = [arch(i / N), arch((i + 1) / N)];
    const a = Math.PI * (1 - (i + 0.5) / N);
    for (const e of [1, -1]) {
      const z = (e * D) / 2;
      const q: [V3, V3, V3, V3] = [[x0, y0, z], [x1, y1, z], [x1, H, z], [x0, H, z]];
      const t = [uv(x0, y0), uv(x1, y1), uv(x1, H), uv(x0, H)];
      if (e > 0) p.lime.quad(q, t, [stone], [0.96]); else p.lime.quad([q[1], q[0], q[3], q[2]], [t[1]!, t[0]!, t[3]!, t[2]!], [stone], [0.96]);
      // 一圈拱石
      p.inner(Math.cos(a) * (half + 0.24), spring + Math.sin(a) * (half + 0.24), z, 0, () => p.stone.box(0, 0, 0, 0.44, 0.52, 0.14, { color: i % 2 ? '#e8e1cf' : '#d6cebb' }), a - Math.PI / 2);
    }
    // 拱門裡面的頂
    p.lime.quad([[x0, y0, -D / 2], [x1, y1, -D / 2], [x1, y1, D / 2], [x0, y0, D / 2]], [[i * 0.1, 0], [i * 0.1 + 0.1, 0], [i * 0.1 + 0.1, 0.95], [i * 0.1, 0.95]], [stone], [0.62]);
  }
  p.stone.box(0, H + 0.02, 0, half * 2 + 6.5, 0.24, D + 0.5, { color: '#e6dfce' });
  // 小樓
  const y = H + 0.14;
  p.wood.box(0, y + 0.5, 0, 7.4, 1, 2.5, { color: '#9c2a1c' });
  for (const e of [0, Math.PI]) p.inner(0, 0, 0, e, () => bays(p, 7.4, 5, y, 1, 1.25, () => 'win', { r: 0.11, clouds: 0.3, sill: 0.08 }));
  p.hip({ w: 7.4, d: 2.5, y: y + 1, rise: 1.2, over: 1.05, ridge: 5.2, lift: 0.3, rows: 3, cols: 11, ends: true });
  for (const e of [-1, 1]) p.inner(e * 2.7, y + 2.6, 0, (e * Math.PI) / 2, () => dragonHead(p, 0.75));
}

// ── 沖繩麵食堂：木造平房、大大的紅瓦屋頂、藍色門簾。面朝 +z ──
export function shokudo(p: Parts, lampsAt: Lamp[]): void {
  const [w, d] = [9.4, 6];
  p.stone.box(0, 0.08, -d / 2 + 0.3, w + 0.8, 0.2, d + 1.2, { color: '#c8c0ac', noBottom: true });
  p.wood.box(0, 1.6, -d / 2, w, 3.1, d, { color: '#a8703f', ao: 0.75, noBottom: true });
  p.pane('soba', 0, 1.3, 0.03, w - 0.9, 2.1);
  for (let k = 0; k <= 6; k += 1) { const x = -w / 2 + 0.3 + (k * (w - 0.6)) / 6; p.wood.box(x, 1.55, 0.09, 0.17, 2.9, 0.2, { color: '#6a4428', ao: 0.8 }); if (k < 6 && k !== 2 && k !== 3) p.wood.box(x + 0.73, 0.55, 0.07, 1.3, 0.6, 0.1, { color: '#8a5a32', along: true }); }
  p.wood.box(0, 2.45, 0.1, w, 0.18, 0.24, { color: '#6a4428', along: true });
  p.hip({ w, d, y: 3.1, rise: 2.35, over: 1.15, ridge: 4.6, z: -d / 2, lift: 0.18, rows: 4, cols: 12, ends: true });
  p.wood.box(0, 2.92, 0.34, 3.7, 0.74, 0.08, { color: '#5a3a22' });
  p.label('soba', 0, 2.92, 0.39, 3.5);
  p.label('noren', 0, 2.02, 0.24, 1.75);
  for (const x of [-3.9, -2.6, 2.6, 3.9]) p.paper(x, 2.45, 0.75, 0.95);
  for (const x of [-3, 3]) { const q = p.world(x, 2.2, 1); lampsAt.push({ x: q.x, y: q.y, z: q.z, r: 1.1 }); }
  // 菜單板、醃漬的甕
  p.inner(-3.3, 0.18, 1.2, 0.4, () => { p.wood.box(0, 0.5, -0.04, 0.8, 1, 0.06, { color: '#8a5a32' }); p.label('menu', 0, 0.54, 0, 0.74); });
  for (const [x, k] of [[4.3, 1], [3.8, 0.75]] as const) { p.plain.cyl(x, 0.18, 0.5, 0.16 * k, 0.26 * k, 0.36 * k, 10, '#7a4a30', 0.8); p.plain.cyl(x, 0.18 + 0.36 * k, 0.5, 0.26 * k, 0.15 * k, 0.22 * k, 10, '#8a5638'); p.plain.cyl(x, 0.18 + 0.58 * k, 0.5, 0.17 * k, 0.17 * k, 0.08 * k, 10, '#c83a2a', 1, '#d8483a'); }
  const q = p.world(0, 5.75, -d / 2);
  const f = p.world(0, 5.75, 0).sub(q);
  shisa(p.plain, q.x, q.y, q.z, Math.atan2(f.x, f.z), 0.95, true, undefined, 0.07);
}
// 沖繩麵的木桌：兩碗麵、辣油；坐在 +z 那邊的木凳上往前（-z）看
export function sobaTable(p: Parts, steam: { x: number; y: number; z: number; size?: number }[]): void {
  p.wood.box(0, 0.62, -0.78, 1.95, 0.08, 0.78, { color: '#b5804a', along: true });
  for (const x of [-0.82, 0.82]) p.wood.box(x, 0.3, -0.78, 0.1, 0.6, 0.6, { color: '#7a4c2c', ao: 0.7 });
  p.wood.box(0, 0.24, -0.78, 1.6, 0.08, 0.08, { color: '#6a4428', along: true });
  for (const x of [-0.5, 0.5]) {
    p.plain.cyl(x, 0.66, -0.72, 0.1, 0.17, 0.11, 14, '#f4efe2', 0.8);
    p.plain.cyl(x, 0.755, -0.72, 0.155, 0.155, 0.012, 14, '#e8c46a', 1, '#ecc870');
    p.plain.box(x - 0.04, 0.785, -0.74, 0.13, 0.035, 0.1, { color: '#a8583a' });
    p.plain.box(x + 0.07, 0.782, -0.68, 0.06, 0.03, 0.06, { color: '#f4b0a0' });
    p.plain.box(x + 0.02, 0.785, -0.79, 0.09, 0.025, 0.05, { color: '#5fa04a' });
    p.plain.box(x + 0.27, 0.675, -0.72, 0.02, 0.015, 0.3, { color: '#8a3a24' });
    const q = p.world(x, 0.82, -0.72);
    steam.push({ x: q.x, y: q.y, z: q.z, size: 0.2 });
    // 木凳
    p.wood.cyl(x, 0.38, 0, 0.21, 0.21, 0.07, 14, '#c48a52', 0.9, '#c9965e');
    for (const [a, b] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]] as const) p.wood.box(x + a, 0.19, b, 0.05, 0.4, 0.05, { color: '#6a4428' });
  }
  p.plain.cyl(0, 0.66, -0.86, 0.045, 0.045, 0.15, 8, '#d8382a'); p.plain.cyl(0, 0.81, -0.86, 0.025, 0.03, 0.05, 8, '#ffffff', 1, '#ffffff');
}

// ── 國際通：對面一排伴手禮店、馬路、單軌電車的高架 ──
export function kokusai(p: Parts, lampsAt: Lamp[]): void {
  const r = seeded(300);
  p.at(0, 0, 0);
  const strip = (z0: number, z1: number, y: number, color: string) => { for (let x = -92; x < 92; x += 4) p.stone.quad([[x, y, z1], [x + 4, y, z1], [x + 4, y, z0], [x, y, z0]], [[0, 0], [2, 0], [2, (z1 - z0) * 0.5], [0, (z1 - z0) * 0.5]], [color], [1]); };
  strip(32, 33.2, 0.03, '#e2d6c0'); strip(33.2, 39.4, -0.03, '#6f7278'); strip(39.4, 41.7, 0.06, '#e2d6c0');
  for (let x = -90; x < 90; x += 3.4) p.plain.box(x, -0.02, 36.3, 1.8, 0.02, 0.14, { color: '#f2d24a' });
  for (let k = 0; k < 6; k += 1) p.plain.box(-2.6 + k * 1.05, -0.02, 36.3, 0.55, 0.021, 5.4, { color: '#f4f2ea' });
  for (let x = -92; x < 92; x += 4) for (const z of [33.2, 39.4]) p.stone.box(x + 2, 0, z, 3.98, 0.14, 0.2, { color: '#cfc7b4' });
  const total = STORES.reduce((a, s) => a + s[3], 0);
  const grey = ['#b8b0a0', '#7a7266'] as const;
  for (const row of [-1, 0, 1]) {
    let x = -total / 2 + row * (total + 0.6);
    STORES.forEach(([, col, wall, w], i) => {
      const cx = x + w / 2;
      x += w;
      if (cx < -52 || cx > 60) return;
      p.at(cx, 0.06, 41.8, Math.PI);
      const flat = i % 2 === 1;
      const H = flat ? 6.6 : 5.8;
      p.plain.box(0, H / 2, -3.4, w - 0.15, H, 6.8, { color: wall, ao: 0.8, noBottom: true });
      const n = Math.max(2, Math.round(w / 1.8));
      for (let k = 0; k < n; k += 1) { const wx = -w / 2 + ((k + 0.5) * w) / n; p.pane('blind', wx, 4.75, 0.03, 1.15, 1); p.wood.box(wx, 5.3, 0.05, 1.35, 0.09, 0.12, { color: '#6a5444' }); p.wood.box(wx, 4.2, 0.07, 1.35, 0.09, 0.18, { color: '#6a5444' }); }
      p.plain.box(0, 3.55, 0.08, w - 0.7, 0.95, 0.1, { color: '#ffffff' });
      p.label(`s${i}` as SignKey, 0, 3.55, 0.14, Math.min(w - 0.9, 3.4));
      p.pent(w - 0.1, 3, 0.02, 0.95);
      p.pane('shop', 0, 1.25, 0.04, w - 0.5, 2.3);
      p.plain.box(0, 0.32, 0.34, w - 1.6, 0.62, 0.5, { color: '#8a5a32' });
      for (let k = 0; k < 8; k += 1) p.plain.box(-(w - 1.9) / 2 + (k * (w - 1.9)) / 7, 0.7, 0.34, 0.3, 0.2, 0.36, { color: pick(['#c98a3c', '#7a9a5a', '#b07ad0', '#d8382a', '#f6c945', '#4a90b8'], r()) });
      if (flat) { p.plain.box(0, H + 0.2, -3.4, w, 0.5, 7, { color: wall }); p.plain.box(0, H + 0.02, 0.1, w, 0.1, 0.1, { color: col }); } else p.hip({ w: w - 0.2, d: 6.8, y: H, rise: 1.7, over: 0.4, ridge: Math.max(1, w - 4.6), z: -3.4, rows: 2, cols: 5 });
      if (row) return;
      const put = (sx: number, y: number, z: number, k: number, open: boolean, coat?: readonly [string, string]) => { const q = p.world(sx, y, z); shisa(p.plain, q.x, q.y, q.z, Math.PI, k, open, coat, 0.1); };
      if (flat) for (const e of [-1, 1]) put(e * (w / 2 - 0.6), H + 0.45, -0.3, 0.7, e < 0, grey); else put(0, H + 1.95, -3.4, 0.8, true);
      for (const e of [-1, 1]) put(e * (w / 2 - 0.35), 0, 0.75, 0.62, e < 0);
      if (i % 2 === 0) { const q = p.world(0, 2.2, 1.3); lampsAt.push({ x: q.x, y: q.y, z: q.z, r: 1 }); }
    });
  }
  // 單軌的高架
  p.at(0, 0, 0);
  for (let x = -88; x <= 88; x += 16) { const y = groundAt(x, 53); p.plain.box(x, (9 + y) / 2 - 1, 53, 1.2, 9 - y + 2, 1.1, { color: '#b4b9c0', ao: 0.8 }); p.plain.box(x, 8.75, 53, 1.6, 0.6, 2, { color: '#c4c9d0' }); }
  p.plain.box(0, 9.5, 53, 190, 1, 0.85, { color: '#c2c7ce', top: '#dde1e6' });
}
// 單軌電車（兩節，跨坐在梁上；車頭朝 -x）
export function monorail(g: Geo): void {
  for (const x of [-4.6, 4.6]) {
    g.box(x, 1.5, 0, 9, 2.6, 2.5, { color: '#f4f6f8', top: '#e2e6ea' });
    g.box(x, 0.2, 0, 8.6, 0.5, 2.6, { color: '#c9ccd2' });
    for (const s of [-1, 1]) {
      g.box(x, 1.95, s * 1.26, 8.4, 0.95, 0.03, { color: '#2f3d4c' });
      for (let q = 0; q < 4; q += 1) g.box(x - 3.2 + q * 2.1, 1.95, s * 1.28, 0.16, 0.95, 0.03, { color: '#e8eaee' });
      for (const q of [-2.1, 2.1]) g.box(x + q, 1.6, s * 1.29, 1.1, 1.9, 0.03, { color: '#dde0e4' });
      g.box(x, 0.86, s * 1.28, 9, 0.24, 0.04, { color: '#d8382a' });
      g.box(x, 0.62, s * 1.28, 9, 0.12, 0.04, { color: '#2aa198' });
    }
  }
  for (const s of [-1, 1]) { g.box(s * 9.3, 1.4, 0, 0.5, 2.2, 2.3, { color: '#f4f6f8' }); g.box(s * 9.57, 1.85, 0, 0.06, 1, 1.9, { color: '#2f3d4c' }); for (const z of [-0.8, 0.8]) g.box(s * 9.57, 0.8, z, 0.06, 0.22, 0.32, { color: s < 0 ? '#ffe08a' : '#ff6a4a' }); }
}

// ── 那霸的房子：紅瓦的平房、白色水泥方盒子（屋頂有黑色水塔）──
function townHouse(p: Parts, w: number, d: number, floors: number, tiled: boolean, wall: string, r: Rand): void {
  const H = floors * 2.7;
  p.plain.box(0, H / 2 - 1.5, 0, w, H + 3, d, { color: wall, ao: 0.75, noBottom: true, top: '#d8d4ca' });
  for (let k = 0; k < 4; k += 1) p.inner(0, 0, 0, (k * Math.PI) / 2, () => {
    const [W, D] = k % 2 ? [d, w] : [w, d];
    for (let f = 0; f < floors; f += 1) for (const x of W > 5 ? [-0.3, 0, 0.3] : [-0.22, 0.22]) if (r() < 0.75) p.pane(r() < 0.5 ? 'far' : 'far2', x * W, f * 2.7 + 1.5, D / 2 + 0.03, 0.95, 0.95);
  });
  if (tiled) { p.hip({ w, d, y: H, rise: Math.min(w, d) * 0.27, over: 0.55, ridge: Math.max(0.8, w - d * 0.9), rows: 2, cols: 3, tone: pick([TILE, '#d86a44', '#c4563a'], r()) }); return; }
  for (const s of [-1, 1]) { p.plain.box(0, H + 0.2, s * (d / 2 - 0.08), w, 0.45, 0.16, { color: wall }); p.plain.box(s * (w / 2 - 0.08), H + 0.2, 0, 0.16, 0.45, d, { color: wall }); }
  if (r() < 0.75) { const [x, z] = [w * (r() - 0.5) * 0.5, d * (r() - 0.5) * 0.5]; p.plain.box(x, H + 0.4, z, 1.1, 0.5, 1.1, { color: '#a8a8a4' }); p.plain.cyl(x, H + 0.6, z, 0.55, 0.55, 1, 8, '#2a2d33', 1, '#44484f'); }
}
// 展望台坐著往海看的那一片：東西最高只能到哪（其他地方不限）
const seaView = (x: number, z: number) => {
  const [dx, dz] = [x + 11.4, z + 23.5];
  const d = Math.hypot(dx, dz);
  return d < 1 || (dx * -0.88 + dz * -0.48) / d < 0.72 ? 99 : 9.5 - d * 0.13;
};
export function town(p: Parts, plants: Plants, frond: Geo, r: Rand): void {
  const taken: { x: number; z: number; r: number }[] = [];
  const free = (x: number, z: number, R: number) => taken.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > (q.r + R) ** 2);
  const ok = (x: number, z: number) => {
    if (z > 31 && z < 57 && x > -95 && x < 95) return false;
    if (nearest(x, z).dist < 17 || inCastle(x, z) || (x > 3 && x < 48 && z < 12 && z > -100)) return false;
    return x > shoreX(z) + 7;
  };
  for (let i = 0; i < 1500 && taken.length < 250; i += 1) {
    const west = r() < 0.72;
    const x = west ? -21 - r() * 52 : -20 + r() * 116;
    const z = west ? 78 - r() * 190 : 100 - r() * 190;
    if (!ok(x, z)) continue;
    const y = groundAt(x, z);
    // 展望台前面太陡的坡不蓋
    if (y > 2.4 && x < 10) continue;
    const [w, d] = [4.6 + r() * 3, 4 + r() * 2];
    const roof = seaView(x, z);
    if (y + 4.6 > roof) continue;
    if (!free(x, z, Math.max(w, d) * 0.6 + 0.3)) continue;
    const low = y + 7.6 > roof;
    const tiled = r() < 0.56 || roof < 50;
    p.at(x, y, z, Math.round(r() * 3) * (Math.PI / 2) + 0.12 + noise(x * 0.02, z * 0.02) * 0.5);
    townHouse(p, w, d, low ? 1 : tiled ? (r() < 0.8 ? 1 : 2) : r() < 0.6 ? 2 : 3, tiled, pick(['#f2efe8', '#e8e4da', '#f4e2d0', '#e2ecef', '#f2e6b8', '#f6f2ea'], r()), r);
    taken.push({ x, z, r: Math.max(w, d) * 0.6 });
  }
  for (let i = 0; i < 620; i += 1) {
    const x = -72 + r() * 150;
    const z = 80 - r() * 200;
    const k = 1 + r() * 1.1;
    if (!ok(x, z) || !free(x, z, k)) continue;
    blob(plants.green, { x, y: groundAt(x, z) + k * 0.75, z, rx: k, ry: k * 0.95, n: 11, size: k * 1.25, tones: TREE }, r, 0.55);
  }
  for (let i = 0; i < 60; i += 1) {
    const z = 84 - r() * 180;
    const x = i % 2 ? shoreX(z) + 8 + r() * 4 : -70 + r() * 50;
    if (!ok(x, z) || !free(x, z, 0.5) || groundAt(x, z) + 8 > seaView(x, z)) continue;
    palm(plants.bark, frond, p.plain, x, groundAt(x, z), z, 5 + r() * 2.5, 0.6 + r(), r() * 6, r, 9);
  }
}

// ── 樹、花 ──
const TREE = ['#ffffff', '#ecffdc', '#d8ecc8', '#f0f8c0'];
export function palm(bark: Geo, frond: Geo, nuts: Geo, x: number, y: number, z: number, H: number, lean: number, dir: number, r: Rand, fronds = 14): void {
  const at = (t: number) => new Vector3(x + Math.sin(dir) * lean * t * t, y - 0.2 + H * t, z - Math.cos(dir) * lean * t * t);
  const N = fronds > 10 ? 8 : 3;
  for (let i = 0; i < N; i += 1) limb(bark, at(i / N), at((i + 1.05) / N), 0.19 - 0.08 * (i / N) + (i ? 0 : 0.06), 0.175 - 0.08 * (i / N), i % 2 ? '#d8c8b0' : '#c4b298');
  const top = at(1);
  if (N > 3) for (let k = 0; k < 6; k += 1) nuts.at(top.x + Math.sin(k * 1.05) * 0.24, top.y - 0.28, top.z + Math.cos(k * 1.05) * 0.24).cyl(0, 0, 0, 0.1, 0.12, 0.2, 7, k % 2 ? '#8aa84a' : '#a8903f', 0.8, '#a8b85a');
  for (let i = 0; i < fronds; i += 1) {
    const a = (i / fronds) * Math.PI * 2 + r() * 0.25;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const L = 2.4 + r() * 0.7;
    const S = N > 3 ? 5 : 3;
    let q = top.clone();
    let tilt = i % 3 === 0 ? 0.9 : i % 3 === 1 ? 0.45 : 0.05;
    for (let k = 0; k < S; k += 1) {
      const n = q.clone().add(new Vector3(dx * Math.cos(tilt), Math.sin(tilt), dz * Math.cos(tilt)).multiplyScalar(L / S));
      for (const s of [-1, 1]) {
        const [sx, sz] = [dz * s * 0.6, -dx * s * 0.6];
        const v = s > 0 ? 1 : 0;
        frond.quad([[q.x, q.y, q.z], [n.x, n.y, n.z], [n.x + sx, n.y - 0.26, n.z + sz], [q.x + sx, q.y - 0.26, q.z + sz]], [[k / S, 0.5], [(k + 1) / S, 0.5], [(k + 1) / S, v], [k / S, v]], [pick(['#ffffff', '#f2ffd8', '#e2f4c4'], r())], [i % 3 === 2 ? 0.8 : 1], [0, 1, 0], true);
      }
      q = n;
      tilt -= 1.8 / S;
    }
  }
}
export function roundTree(plants: Plants, x: number, y: number, z: number, H: number, k: number, r: Rand): void {
  const top = new Vector3(x + (r() - 0.5) * 0.6, y + H * 0.6, z + (r() - 0.5) * 0.6);
  limb(plants.bark, new Vector3(x, y - 0.2, z), top, 0.17 * k, 0.1 * k, '#a89888');
  for (let i = 0; i < 5; i += 1) { const a = i * 1.26 + r(); const d = i ? 0.75 * k : 0; blob(plants.green, { x: top.x + Math.sin(a) * d, y: y + H * (i ? 0.7 : 0.88), z: top.z + Math.cos(a) * d, rx: k * 0.85, ry: k * 0.68, n: 22, size: 0.95 * k, tones: TREE }, r, 0.5); }
}
// 榕樹（ガジュマル）：好幾根樹幹、垂下來的氣根、寬寬的樹冠
function banyan(plants: Plants, x: number, y: number, z: number, r: Rand): void {
  const fork = new Vector3(x, y + 2.3, z);
  for (let i = 0; i < 9; i += 1) { const a = i * 0.7; const d = 0.45 + (i % 3) * 0.22; limb(plants.bark, new Vector3(x + Math.sin(a) * d, y - 0.3, z + Math.cos(a) * d), new Vector3(fork.x + Math.sin(a + 0.5) * 0.24, fork.y + (i % 2) * 0.3, fork.z + Math.cos(a + 0.5) * 0.24), 0.19, 0.13, i % 2 ? '#b8a898' : '#a09080'); }
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.698 + 0.2;
    const d = 1.7 + (i % 3) * 0.65;
    const q = new Vector3(x + Math.sin(a) * d, y + 3.4 + (i % 2) * 0.5, z + Math.cos(a) * d);
    limb(plants.bark, fork, q, 0.13, 0.06, '#a09080');
    for (let k = 0; k < 3; k += 1) { const v = new Vector3().lerpVectors(fork, q, 0.45 + k * 0.2); limb(plants.bark, v, new Vector3(v.x + (r() - 0.5) * 0.2, y + (k === 1 ? -0.1 : 0.9 + r()), v.z + (r() - 0.5) * 0.2), 0.028, 0.018, '#c4b4a0'); }
    blob(plants.green, { x: q.x, y: q.y + 0.35, z: q.z, rx: 1.45, ry: 0.85, n: 44, size: 0.95, tones: TREE }, r, 0.45);
  }
  blob(plants.green, { x, y: y + 4.6, z, rx: 2, ry: 0.95, n: 60, size: 1, tones: TREE }, r, 0.45);
}
// 扶桑花：矮灌木上面開紅花
export function hibiscus(plants: Plants, flower: Geo, x: number, y: number, z: number, k: number, r: Rand): void {
  blob(plants.green, { x, y: y + 0.42 * k, z, rx: 0.62 * k, ry: 0.5 * k, n: 26, size: 0.5 * k, tones: ['#ffffff', '#d8ecc8', '#c4deb0'] }, r, 0.5);
  const sq: UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < 9; i += 1) {
    const a = r() * Math.PI * 2;
    const v = 0.15 + r() * 0.85;
    const q = Math.sqrt(1 - v * v * 0.8);
    const n = new Vector3(Math.sin(a) * q, v, Math.cos(a) * q).normalize();
    const c = new Vector3(x + n.x * 0.66 * k, y + (0.42 + n.y * 0.55) * k, z + n.z * 0.66 * k);
    const u = new Vector3(0, 1, 0).cross(n);
    if (u.lengthSq() < 0.001) u.set(1, 0, 0);
    u.normalize();
    const w = n.clone().cross(u);
    const color = r() < 0.78 ? '#e8302e' : '#ff8ab0';
    const R = 0.12 * k;
    const pt = (t: number, m: number, out: number): V3 => { const [s, e] = [Math.sin(t) * m, Math.cos(t) * m]; return [c.x + u.x * s + w.x * e + n.x * out, c.y + u.y * s + w.y * e + n.y * out, c.z + u.z * s + w.z * e + n.z * out]; };
    for (let j = 0; j < 5; j += 1) { const t = (j / 5) * Math.PI * 2; flower.quad([pt(t, 0, 0), pt(t - 0.55, R, 0.03), pt(t, R * 1.25, 0.05), pt(t + 0.55, R, 0.03)], sq, [j % 2 ? color : '#d8241f'], [1.05], [n.x, n.y, n.z], true); }
    flower.quad([pt(0, 0.02, 0.01), pt(1.6, 0.02, 0.01), pt(1.6, 0.012, 0.15 * k), pt(0, 0.012, 0.15 * k)], sq, ['#ffd23f'], [1.1], [n.x, n.y, n.z], true);
  }
}

// 小丘、山坡、城牆外面的樹和草
export function greenery(p: Parts, plants: Plants, frond: Geo, flower: Geo, r: Rand): void {
  // 小丘：從起點往正殿看過去的那條線留矮的，兩旁種高的
  const tall: [number, number, number, number][] = [[27, -3, 3.4, 1.7], [31, -9, 4.2, 2], [24, -10, 3, 1.5], [36, -14, 4.6, 2.1], [29, -18, 3.6, 1.8], [37, -24, 4.4, 2], [33, -31, 3.4, 1.7], [38, -34, 4, 1.9], [27, -27, 2.8, 1.5], [1.6, -8, 3, 1.4], [0.6, -16, 3.2, 1.5]];
  for (const [x, z, H, k] of tall) roundTree(plants, x, groundAt(x, z), z, H, k, r);
  for (const [x, z, H] of [[22, 0.6, 4.4], [33.5, -3.4, 5.4], [39, -20, 5.6]] as const) palm(plants.bark, frond, p.plain, x, groundAt(x, z), z, H, 0.7, 1.2, r);
  // 展望台後面的榕樹
  { const q = toWorld(52.4, 7.6); banyan(plants, q.x, groundAt(q.x, q.z), q.z, r); }
  for (let i = 0; i < 300; i += 1) {
    const [x, z] = [-1 + r() * 42, 3 - r() * 40];
    const n = nearest(x, z);
    if (inCastle(x, z) || n.lat < edgeR(n.s) + (n.s < 48 ? 1.4 : 0.8) || n.dist < halfWidth(n.s) + 0.9 || groundAt(x, z, n) < 4 || CASTLE_R.some(([a, b]) => Math.hypot(a - x, b - z) < 2)) continue;
    const k = 0.35 + r() * 0.5;
    if (r() < 0.3) hibiscus(plants, flower, x, groundAt(x, z, n), z, 0.9 + r() * 0.4, r);
    else blob(plants.green, { x, y: groundAt(x, z, n) + k * 0.6, z, rx: k * 1.3, ry: k, n: 12, size: k * 1.2, tones: TREE }, r, 0.5);
  }
  // 城牆外的山坡：西邊、北邊、東邊
  for (let i = 0; i < 900; i += 1) {
    const [x, z] = [-32 + r() * 92, 6 - r() * 116];
    const n = nearest(x, z);
    if (inCastle(x, z) || (n.lat > 0 && x < 43 && z > -42 && z < 6) || (n.lat < 0 && -n.lat < edgeL(n.s) + 2.2) || n.dist < 4) continue;
    const g = groundAt(x, z, n);
    if (g < 0.5 || (z < -34 && z > -40 && x > -4 && x < 16)) continue;
    // 展望台前面的不要長太高，擋到海
    const eye = Math.hypot(x + 13, z + 19);
    const cap = Math.min(seaView(x, z) - g, x < -10 && eye < 22 ? Math.max(0.3, 7.7 - eye * 0.16 - g) : 9);
    const k = Math.min(0.8 + r() * 1.1, cap * 0.6);
    if (k < 0.35) continue;
    if (cap > 7 && (x < -14 || x > 44) && r() < 0.12) palm(plants.bark, frond, p.plain, x, g, z, 4.5 + r() * 2, 0.8, r() * 6, r, 11);
    else blob(plants.green, { x, y: g + k * 0.55, z, rx: k * 1.15, ry: k * 0.9, n: 13, size: k * 1.15, tones: TREE }, r, 0.55);
  }
  // 城門前面的草坡：扶桑花、幾叢草
  for (const [x, z] of [[2.6, -32.6], [5.4, -34.4], [8.6, -35.2], [11.6, -36.9], [-1.4, -31.6], [24.8, -36.8], [28, -35.6]] as const) hibiscus(plants, flower, x, groundAt(x, z), z, 1.15, r);
  for (let i = 0; i < 1500; i += 1) {
    const s = r() * 82;
    const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.6 + r() * 8));
    if (inCastle(q.x, q.z) || (s < 22 && Math.abs(q.x) < 11.2 && q.z > 8)) continue;
    const n = nearest(q.x, q.z);
    if (n.lat < 0 ? -n.lat < edgeL(n.s) + 0.9 : n.lat < (n.s > 21 && n.s < 47 ? edgeR(n.s) + 0.9 : halfWidth(n.s) + 0.5)) continue;
    tuft(plants.grass, r, q.x, groundAt(q.x, q.z, n) - 0.04, q.z, 0.5 + r() * 0.4, 0.25 + r() * 0.35, pick(['#ffffff', '#e0ecc4', '#f4ffd0'], r()), 2);
  }
  // 往城門的石階左邊：一排扶桑花
  for (let s = 58.6; s < 78; s += 1.7) { const q = toWorld(s, -(edgeL(s) + 1 + (s % 2) * 0.5)); hibiscus(plants, flower, q.x, groundAt(q.x, q.z), q.z, 0.85 + r() * 0.4, r); }
  // 御庭後面、長殿後面的樹
  for (const [x, z, H] of [[-6, -88, 6], [2, -91, 7], [11, -92, 6.4], [25, -92, 6.6], [34, -91, 7.2], [41, -86, 6], [41.4, -52, 4.6], [-8, -54, 4.6], [-7.6, -70, 5.6], [41.4, -72, 5.6]] as const) roundTree(plants, x, TOP, z, H, 2.3, r);
}

// ── 廣場的東西：路燈、燈籠串、矮牆、石標、路牌 ──
export function streetLamp(p: Parts, lampsAt: Lamp[], solid?: Solid): void {
  p.stone.cyl(0, 0, 0, 0.2, 0.15, 0.4, 8, '#cfc7b4', 0.8, '#d8d0be');
  p.plain.cyl(0, 0.4, 0, 0.055, 0.045, 2.7, 8, '#4a3a34');
  for (const s of [-1, 1]) { p.plain.box(s * 0.2, 3, 0, 0.4, 0.05, 0.05, { color: '#4a3a34' }); p.paper(s * 0.38, 2.74, 0, 0.95); }
  p.plain.cyl(0, 3.1, 0, 0.07, 0.01, 0.16, 6, '#4a3a34');
  const q = p.world(0, 2.6, 0.1);
  lampsAt.push({ x: q.x, y: q.y, z: q.z, r: 1.2 });
  solid?.push({ x: q.x, z: q.z, r: 0.4 });
}
export function plazaThings(p: Parts, w: Rampart, plants: Plants, frond: Geo, flower: Geo, lampsAt: Lamp[], solid: Solid, r: Rand): void {
  for (const [x, z] of [[-6.8, 26.4], [8.3, 27.8], [-7.6, 15.6], [-4.6, 11.4], [4.9, 11.6]] as const) { p.at(x, 0, z, x < 0 ? 0.4 : -0.4); streetLamp(p, lampsAt, solid); }
  // 西邊的矮石牆、扶桑花、椰子樹
  w.run([{ x: -11.4, z: 31.6, top: 1.25 }, { x: -11.7, z: 24, top: 0.95 }, { x: -11.6, z: 17, top: 0.95 }, { x: -10, z: 11.4, top: 0.95 }, { x: -6.4, z: 8.4, top: 1.05 }, { x: -3.5, z: 7, top: 1.5 }], 0.6, { seed: 9, flare: 0.08 });
  for (const [x, z, k] of [[-10.6, 29, 1.2], [-10.7, 25.6, 1.1], [-10.8, 21.6, 1.3], [-10.6, 13.4, 1.1], [7.4, 9.4, 1.1], [10.4, 8, 1.2], [13.6, 7.8, 1.1], [17.2, 8, 1.3], [8.6, 30.2, 1.2], [-8.2, 10.4, 0.9]] as const) hibiscus(plants, flower, x, groundAt(x, z), z, k, r);
  for (const [x, z, H, lean, dir] of [[-9.4, 23.8, 6, 0.9, 1.6], [-13.4, 17.6, 6.8, 1.2, 4.6], [-9.8, 30.6, 5.6, 0.7, 1], [13.4, 10.4, 6.2, 0.9, 1.4], [-14, 5.6, 6.4, 1, 5.2], [19.6, 9, 5.2, 0.8, 2], [27, 8.6, 6, 0.9, 1.5], [-17, 27, 6.4, 1, 4]] as const) palm(plants.bark, frond, p.plain, x, groundAt(x, z), z, H, lean, dir, r);
  // 左邊兩串紙燈籠
  const string = (a: V3, b: V3, n: number) => {
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.55, a[2] + (b[2] - a[2]) * t];
    p.at(0, 0, 0);
    for (let i = 0; i < 12; i += 1) p.bar(p.plain, at(i / 12), at((i + 1) / 12), 0.025, 0.025, '#3a3028');
    for (let i = 0; i < n; i += 1) { const q = at((i + 0.5) / n); p.paper(q[0], q[1] - 0.24, q[2], 0.95); }
    for (const q of [a, b]) p.wood.cyl(q[0], 0, q[2], 0.07, 0.055, q[1] + 0.1, 8, '#6a4428');
    const m = at(0.5);
    lampsAt.push({ x: m[0], y: m[1] - 0.3, z: m[2], r: 1 });
  };
  string([-8.6, 3.7, 29.4], [-8.8, 3.6, 22], 6);
  string([-8.8, 3.6, 22], [-8.4, 3.7, 14.6], 6);
  // 石標「首里城」（守禮門右邊）
  p.at(4.9, 0, 9.4, -0.25);
  p.stone.box(0, 0.2, 0, 1.1, 0.42, 0.8, { color: '#b8b09c', ao: 0.7 });
  p.stone.box(0, 1.25, 0, 0.62, 1.75, 0.34, { color: '#e6dfce', ao: 0.85 });
  p.label('shuri', 0, 1.3, 0.18, 0.52);
  // 路牌
  p.at(-7.6, 0, 31.2, 0);
  p.plain.cyl(0, 0, 0, 0.05, 0.05, 2.8, 8, '#8a9098');
  p.plain.box(0, 2.5, 0, 0.92, 0.92, 0.05, { color: '#ffffff' });
  for (const e of [0, Math.PI]) p.inner(0, 0, 0, e, () => p.label('koku', 0, 2.5, 0.03, 0.88));
  // 廣場西邊的紅瓦屋
  for (const [x, z, ww] of [[-17.5, 20.4, 7.4], [-18, 10.6, 6.2]] as const) { p.at(x, groundAt(x, z), z, Math.PI / 2 - 0.05); townHouse(p, ww, 5.2, 1, true, '#f2ece0', r); }
}

// 石階旁的小地燈：石座上一盞方方的燈
export function footLamp(p: Parts, lampsAt: Lamp[], r = 0.75): void {
  p.stone.box(0, 0.24, 0, 0.26, 0.5, 0.26, { color: '#d8d0be', ao: 0.7 });
  p.lamp.box(0, 0.6, 0, 0.2, 0.22, 0.2, { color: '#ffffff' });
  for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]] as const) p.stone.box(a, 0.6, b, 0.045, 0.24, 0.045, { color: '#c4bca8' });
  p.stone.box(0, 0.75, 0, 0.34, 0.07, 0.34, { color: '#e2dbca' });
  p.stone.cyl(0, 0.78, 0, 0.16, 0.03, 0.1, 4, '#d8d0be');
  const q = p.world(0, 0.9, 0);
  lampsAt.push({ x: q.x, y: q.y, z: q.z, r });
}

// ── 淺灘：岸邊的藍綠色、拍上來的白線、外面一道珊瑚礁的白浪 ──
export function lagoon(kit: Kit): { mesh: Mesh; night: { value: number } } {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const [Z0, Z1, S, C] = [190, -230, 3, 6];
  const n = Math.round((Z0 - Z1) / S);
  for (let j = 0; j <= n; j += 1) for (let i = 0; i <= C; i += 1) {
    const z = Z0 - j * S;
    const u = i / C;
    pos.push(shoreX(z) + 3.5 - u * (46 + noise(z * 0.03, 9) * 9), SEA_Y + 0.06, z);
    uv.push(u, z);
    if (i < C && j < n) { const a = j * (C + 1) + i; idx.push(a, a + 1, a + C + 2, a, a + C + 2, a + C + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const night = { value: 0 };
  const m = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime: kit.time, uNight: night },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uNight; varying vec2 vUv; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 cell = floor(vW.xz * vec2(1.6, .9)) / vec2(1.6, .9);
        float u = vUv.x;
        float w = sin(cell.y * .32 + uTime * .5) * .5 + sin(cell.y * .11 - uTime * .3) * .5;
        vec3 c = mix(vec3(.34, .84, .74), vec3(.07, .5, .64), smoothstep(.05, .8, u + w * .05));
        // 珊瑚礁的暗塊、水面的光
        c *= 1. - .22 * step(.8, hash(floor(cell / 3.2))) * smoothstep(.2, .4, u);
        c += .12 * step(.94, hash(cell + floor(uTime * .8)));
        float a = .92 * (1. - smoothstep(.55, 1., u));
        float wash = .05 + .035 * sin(uTime * .55 + vW.z * .05);
        float foam = 1. - smoothstep(0., .018, abs(u - wash)) + .55 * (1. - smoothstep(0., .012, abs(u - wash - .06 - .02 * w)));
        float reef = (1. - smoothstep(0., .03, abs(u - .84 - .02 * w))) * step(.35, hash(cell * 1.3 + floor(uTime * 1.2)));
        float f = clamp(foam + reef, 0., 1.);
        c = mix(c, vec3(1.), f);
        c = mix(c, c * vec3(.13, .24, .46), uNight);
        gl_FragColor = vec4(c, max(a, f * .9));
      }`,
  }));
  const mesh = new Mesh(kit.keep(g), m);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return { mesh, night };
}

// ── 天空的積雲（一格一格的），晚上有月亮 ──
export function cloudDome(kit: Kit): { mesh: Mesh; lit: Color; shade: Color; amount: { value: number }; moon: { value: number } } {
  const u = { uTime: kit.time, lit: { value: new Color('#ffffff') }, shade: { value: new Color('#b8cfe6') }, amount: { value: 1 }, moon: { value: 0 }, moonAt: { value: new Vector3(-0.86, 0.3, -0.42).normalize() } };
  const m = kit.keep(new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `uniform float uTime, amount, moon; uniform vec3 lit, shade, moonAt; varying vec3 vDir;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      float fbm(vec2 p){ return vn(p) * .52 + vn(p * 2.1 + 7.) * .27 + vn(p * 4.3 + 3.) * .14 + vn(p * 8.7) * .07; }
      float puff(vec2 q){ float band = smoothstep(.0, .05, q.y) * (1. - smoothstep(.2, .52, q.y)); return fbm(vec2(q.x * 3.4 + uTime * .004, q.y * 8.5)) * band + band * .06; }
      void main(){
        vec3 d = normalize(vDir);
        vec2 q = floor(vec2(atan(d.x, -d.z), d.y) * 170.) / 170.;
        // 正後方接起來，不要有一條縫
        float seam = smoothstep(2.5, 3.14, q.x);
        float n = mix(puff(q), puff(q - vec2(6.2832, 0.)), seam);
        float a = smoothstep(.525, .57, n);
        // 上面亮、底下平平的一層陰影
        float up = clamp((n - mix(puff(q + vec2(.012, .05)), puff(q + vec2(-6.2712, .05)), seam)) * 5. + .55, 0., 1.);
        vec3 c = mix(shade, lit, floor(up * 4. + .5) / 4.);
        float g = acos(clamp(dot(d, moonAt), -1., 1.));
        float disk = moon * (1. - smoothstep(.03, .033, g));
        float halo = moon * exp(-g * 9.) * .5;
        float al = a * amount * smoothstep(.01, .08, d.y);
        c = mix(c, vec3(1.5, 1.45, 1.25), disk);
        gl_FragColor = vec4(mix(vec3(.75, .82, 1.), c, clamp(al + disk, 0., 1.)), clamp(al * .94 + disk + halo, 0., 1.));
      }`,
  }));
  const mesh = new Mesh(kit.keep(new SphereGeometry(300, 32, 20)), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return { mesh, lit: u.lit.value, shade: u.shade.value, amount: u.amount, moon: u.moon };
}

// 渡輪（船頭朝 -z）
export function ferry(g: Geo): void {
  g.box(0, 1.4, 0, 7, 3.4, 26, { color: '#f4f6f8', top: '#d8dce2' });
  g.box(0, 0.4, 0, 7.1, 1, 26.2, { color: '#2a6ab0' });
  for (let k = 0; k < 4; k += 1) g.box(0, 1.6 + k * 0.2, -13.4 - k * 0.6, 5.6 - k * 1.4, 3 - k * 0.3, 1.4, { color: '#f4f6f8' });
  g.box(0, 4.3, 1, 6, 2.6, 17, { color: '#ffffff', top: '#e2e6ea' });
  g.box(0, 6.6, -2, 5, 2.2, 8, { color: '#ffffff', top: '#e2e6ea' });
  for (const s of [-1, 1]) { g.box(s * 3.02, 4.5, 1, 0.05, 0.9, 15.6, { color: '#3a4a5a' }); g.box(s * 2.52, 6.8, -2, 0.05, 0.9, 7, { color: '#3a4a5a' }); }
  g.box(0, 6.9, -6.03, 4.4, 0.9, 0.05, { color: '#3a4a5a' });
  g.box(0, 8.6, 1.4, 1.8, 2.4, 2.4, { color: '#2aa198' });
}
