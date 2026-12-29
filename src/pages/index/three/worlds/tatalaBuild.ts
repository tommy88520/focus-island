// 蘭嶼拼板舟自己東西的畫法：拼板舟（弧形船身、紅白黑的紋樣）、半埋在地下的家屋、工作房、涼台、船屋、飛魚架、水芋田、山羊、珠光鳳蝶、角鴞、飛魚、火把和水上的光。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { Air } from '../clouds';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { fluff } from '../sheep';
import { SURF } from '../surf';
import { cutout, paint, pick, tile } from '../textures';
import { type Rock, bar, noise3, type Parts, type V3 } from './yehliuBuild';
import { crag, lump, ridge, type Tone } from './zhaoriBuild';
import type { Plot } from './tatalaPath';

type Rand = () => number;
const FONT = '"Noto Sans TC", "PingFang TC", sans-serif';
// 拼板舟的三個顏色（跟 2D 一樣）
const WHITE = '#f3efe4';
const RED = '#b8322a';
const BLACK = '#1c1a1a';

// 在現在的座標裡（g.at 之後）畫一根棍子，畫完座標不變
export function lbar(g: Geo, a: V3, b: V3, radius: number, color: string, n = 6): void {
  const m = g.m.clone();
  const [p, q] = [new Vector3(...a).applyMatrix4(m), new Vector3(...b).applyMatrix4(m)];
  bar(g, [p.x, p.y, p.z], [q.x, q.y, q.z], radius, color, n);
  g.m.copy(m);
}

// ── 貼圖 ──
// 圓圓的海邊石頭砌起來的牆：縫裡深、上緣亮
export const pebbleTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  const N = 128;
  px(c, '#3d3a36', 0, 0, N, N);
  const tones = [['#8d8980', '#a9a498', '#6d6962'], ['#7b7a78', '#999894', '#5e5d5b'], ['#9a8f80', '#b8ac9a', '#746b5f'], ['#6f7672', '#8b938e', '#545a57'], ['#a39e94', '#c2bdb1', '#7c776e']] as const;
  const dot = (col: string, x: number, y: number, w: number) => { const X = ((x % N) + N) % N; const Y = ((y % N) + N) % N; px(c, col, X, Y, w, 1); if (X + w > N) px(c, col, 0, Y, X + w - N, 1); };
  for (let row = 0; row < 9; row += 1) {
    let x = Math.floor(r() * 12);
    const stop = x + N;
    while (x < stop - 6) {
      const w = Math.min(stop - x, 11 + Math.floor(r() * 9));
      const h = 11 + Math.floor(r() * 4);
      const [mid, hi, lo] = pick(tones, r());
      const y0 = Math.floor((row / 9) * N + r() * 3);
      for (let j = 0; j < h; j += 1) {
        const k = Math.sqrt(Math.max(0, 1 - ((j + 0.5 - h / 2) / (h / 2)) ** 2));
        const half = Math.max(1, Math.round((w / 2 - 0.6) * k ** 0.7));
        dot(j < h * 0.28 ? hi : j > h * 0.72 ? lo : mid, x + Math.floor(w / 2) - half, y0 + j, half * 2);
        if (r() < 0.6) dot(j < h * 0.5 ? hi : lo, x + Math.floor(w / 2) - half + Math.floor(r() * half * 2), y0 + j, 1);
      }
      if (r() < 0.26) for (let i = 0; i < 7; i += 1) dot(pick(['#5f7a3c', '#7b9450', '#4e6832'], r()), x + Math.floor(r() * w), y0 + h - 2 + Math.floor(r() * 3), 2);
      x += w;
    }
  }
}, 8101));
// 茅草屋頂：一層一層往下垂
export const thatchTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a48a5c', 0, 0, 64, 64);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#8f7549', '#b89d6c', '#c9b07e', '#7d6640', '#a08658', '#d4bd8c'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 3 + Math.floor(r() * 5));
  for (let y = 10; y < 64; y += 16) for (let x = 0; x < 64; x += 1) { px(c, '#63502f', x, y + Math.floor(r() * 3), 1, 2); if (r() < 0.5) px(c, '#d8c290', x, y - 2, 1, 2); }
}, 8102));
// 芋頭葉：大大的心形，葉脈亮亮的
export const taroTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) {
    const [u, v] = [(x - 15.5) / 15, (y - 3) / 28];
    // 上面兩個圓耳朵、下面尖尖的
    const w = v < 0.28 ? Math.sqrt(Math.max(0, 1 - ((v - 0.28) / 0.3) ** 2)) : Math.max(0, 1 - ((v - 0.28) / 0.72) ** 1.5);
    if (v < 0 || Math.abs(u) > w || (v < 0.2 && Math.abs(u) < 0.2 - v)) continue;
    const vein = Math.abs(u) < 0.05 || Math.abs(Math.abs(u) * 0.9 - Math.abs(v - 0.34) * 1.5) < 0.05;
    px(c, vein ? '#b4d684' : Math.abs(u) > w - 0.16 ? '#3f7a3a' : r() < 0.3 ? '#5d9f4c' : '#4f8f44', x, y, 1, 1);
  }
}, 8103));
// 曬乾的飛魚：頭朝下畫（貼的時候頭在上面掛著），剖開的身體有刀痕、兩邊張開的翅膀
export const driedTexture = (): Texture => cutout(paint(28, 40, (c, r) => {
  for (let y = 4; y < 38; y += 1) {
    const k = (y - 4) / 34;
    const w = Math.round(1 + 4.6 * Math.sin(Math.min(1, k * 1.12) * Math.PI) ** 0.6);
    for (let x = 14 - w; x < 14 + w; x += 1) px(c, r() < 0.2 ? '#e8c890' : x < 14 ? '#c89a5c' : '#b5834a', x, y, 1, 1);
    if (k > 0.2 && k < 0.8 && y % 5 === 0) px(c, '#7c5228', 14 - w + 1, y, w * 2 - 2, 1);
    px(c, '#8a9aa8', 14 - w, y, 1, 1); px(c, '#6f8090', 14 + w - 1, y, 1, 1);
  }
  // 尾巴（上面）、翅膀
  for (let i = 0; i < 6; i += 1) { px(c, '#7f8c96', 13 - i, 5 - i, 2, 2); px(c, '#94a2ac', 14 + Math.floor(i * 0.7), 5 - i, 2, 2); }
  for (let i = 0; i < 12; i += 1) { const h = Math.max(2, 9 - Math.floor(i * 0.7)); for (const s of [-1, 1]) for (let j = 0; j < h; j += 1) px(c, (i + j) % 3 ? '#9fb0bc' : '#d2dce0', s < 0 ? 10 - i : 17 + i, 28 - Math.floor(i * 0.8) - j + 4, 1, 1); }
  px(c, '#2a2624', 12, 35, 1, 1); px(c, '#2a2624', 15, 35, 1, 1);
}, 8104));

// ── 牌子 ──
const [SW, SH] = [512, 320];
export const SIGN = { gate: [0, 0, 384, 96], look: [0, 96, 256, 72], ride: [256, 96, 256, 72], taro: [0, 168, 192, 48], house: [192, 168, 256, 48], reef: [0, 216, 256, 48], goat: [448, 168, 48, 48], fish: [256, 216, 192, 48], season: [0, 264, 384, 48] } as const;
export const signTexture = (): Texture => cutout(paint(SW, SH, (c, r) => {
  const word = (t: string, x: number, y: number, font: string, color: string) => { c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const plank = ([x, y, w, h]: readonly [number, number, number, number], bg: string, edge: string) => { px(c, edge, x, y, w, h); px(c, bg, x + 4, y + 4, w - 8, h - 8); for (let i = 0; i < w * 0.7; i += 1) px(c, 'rgba(40,20,10,0.13)', x + 4 + Math.floor(r() * (w - 30)), y + 4 + Math.floor(r() * (h - 8)), 10 + Math.floor(r() * 16), 1); };
  // 上下一排紅黑三角
  const teeth = (x: number, y: number, w: number, up: boolean) => { for (let i = 0; i * 12 < w; i += 1) { c.fillStyle = i % 2 ? RED : BLACK; c.beginPath(); c.moveTo(x + i * 12, up ? y + 9 : y); c.lineTo(x + i * 12 + 12, up ? y + 9 : y); c.lineTo(x + i * 12 + 6, up ? y : y + 9); c.fill(); } };
  px(c, '#4a3020', 0, 0, 384, 96); px(c, WHITE, 5, 5, 374, 86);
  teeth(6, 8, 372, false); teeth(6, 79, 372, true);
  word('蘭嶼', 104, 50, `900 46px ${FONT}`, BLACK);
  word('PONSO NO TAO', 262, 40, `900 24px ${FONT}`, RED);
  word('人之島', 262, 64, `900 19px ${FONT}`, BLACK);
  plank(SIGN.look, WHITE, RED);
  word('拼板舟', 58, 133, `900 30px ${FONT}`, RED);
  word('請只看不碰', 180, 122, `900 24px ${FONT}`, BLACK);
  word('LOOK, DON’T TOUCH', 180, 148, `800 13px ${FONT}`, '#5a4a40');
  plank(SIGN.ride, '#8a5a34', '#4f301a');
  word('體驗船上船處', 384, 124, `900 30px ${FONT}`, '#fff1cc');
  word('族人帶你划出海', 384, 151, `800 18px ${FONT}`, '#f0d49a');
  plank(SIGN.taro, '#8a5a34', '#4f301a');
  word('水芋田', 96, 193, `900 29px ${FONT}`, '#fff1cc');
  plank(SIGN.house, '#8a5a34', '#4f301a');
  word('傳統家屋・拍照先問', 320, 193, `900 24px ${FONT}`, '#fff1cc');
  plank(SIGN.reef, '#5a5a5e', '#36363a');
  word('礁岩海岸 →', 128, 241, `900 27px ${FONT}`, '#f4f0e4');
  plank(SIGN.fish, WHITE, '#2f5f8f');
  word('曬飛魚乾', 352, 241, `900 28px ${FONT}`, '#2f5f8f');
  plank(SIGN.season, '#8a5a34', '#4f301a');
  word('飛魚季 3–6 月・請尊重部落的規矩', 192, 289, `900 21px ${FONT}`, '#fff1cc');
  // 小心山羊
  c.fillStyle = '#d8281e'; c.beginPath(); c.moveTo(472, 169); c.lineTo(495, 213); c.lineTo(449, 213); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(472, 177); c.lineTo(488, 209); c.lineTo(456, 209); c.fill();
  px(c, BLACK, 466, 196, 11, 6); px(c, BLACK, 466, 201, 2, 7); px(c, BLACK, 475, 201, 2, 7); px(c, BLACK, 475, 191, 5, 5); px(c, BLACK, 474, 187, 1, 5); px(c, BLACK, 477, 187, 1, 4); px(c, BLACK, 464, 194, 2, 3);
}, 8105));
export function panel(t: Parts, key: keyof typeof SIGN, x: number, y: number, z: number, w: number): void {
  const [sx, sy, sw, sh] = SIGN[key];
  const h = (w * sh) / sw;
  if (key !== 'goat') t.wood.box(x, y, z - 0.028, w + 0.02, h + 0.02, 0.045, { color: '#6e4526', along: true });
  t.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[sx / SW, 1 - (sy + sh) / SH], [(sx + sw) / SW, 1 - (sy + sh) / SH], [(sx + sw) / SW, 1 - sy / SH], [sx / SW, 1 - sy / SH]], ['#ffffff'], [1]);
}

// ═══ 拼板舟 ═══
// 紋樣：四種船各一排。橫的從船尾到船頭，直的從龍骨（下）到船舷（上）
const [HW, HH] = [512, 72];
export const hullTexture = (): Texture => {
  const t = tile(paint(HW, HH * 4, (c, r) => {
    const grain = (y0: number) => { for (let i = 0; i < 900; i += 1) px(c, pick(['#e6e0d0', '#fbf8f0', '#dcd5c4'], r()), Math.floor(r() * HW), y0 + Math.floor(r() * HH), 3 + Math.floor(r() * 9), 1); };
    const disc = (x: number, y: number, R: number, col: string) => { for (let j = -R; j <= R; j += 1) { const w = Math.floor(Math.sqrt(R * R - j * j + 0.5)); px(c, col, x - w, y + j, w * 2 + 1, 1); } };
    // 船眼：一圈圈的同心圓，外面一圈放射的尖齒
    const eye = (x: number, y: number, R: number) => {
      for (let k = 0; k < 16; k += 1) { const a = (k / 16) * Math.PI * 2; c.fillStyle = k % 2 ? RED : BLACK; c.beginPath(); c.moveTo(x + 0.5 + Math.cos(a - 0.19) * R, y + 0.5 + Math.sin(a - 0.19) * R); c.lineTo(x + 0.5 + Math.cos(a) * (R + 6), y + 0.5 + Math.sin(a) * (R + 6)); c.lineTo(x + 0.5 + Math.cos(a + 0.19) * R, y + 0.5 + Math.sin(a + 0.19) * R); c.fill(); }
      disc(x, y, R, BLACK); disc(x, y, R - 2, WHITE); disc(x, y, R - 4, RED); disc(x, y, R - 7, WHITE); disc(x, y, R - 9, BLACK);
    };
    const teeth = (x0: number, x1: number, y: number, w: number, h: number, up: boolean, a = BLACK, b = RED) => { for (let i = 0; x0 + i * w < x1; i += 1) for (let j = 0; j < h; j += 1) { const q = Math.round((w / 2) * (1 - (j + 0.5) / h)); px(c, i % 2 ? b : a, x0 + i * w + Math.round(w / 2) - q, up ? y - j : y + j, q * 2, 1); } };
    const zig = (x0: number, x1: number, y: number, w: number, h: number, col: string) => { for (let x = x0; x < x1; x += 1) { const k = Math.abs((((x - x0) % w) / w) * 2 - 1); px(c, col, x, y + Math.round(k * h), 1, 2); } };
    const diamond = (x: number, y: number, R: number, col: string) => { for (let j = -R; j <= R; j += 1) { const w = R - Math.abs(j); px(c, col, x - w, y + j, w * 2 + 1, 1); } };
    // 人形紋：手和腳捲成螺旋
    const man = (x: number, y: number) => {
      disc(x, y - 13, 3, BLACK);
      px(c, BLACK, x - 1, y - 10, 3, 14);
      for (const s of [-1, 1]) {
        const at = (dx: number, dy: number, w = 2, h = 2) => px(c, BLACK, s > 0 ? x + dx : x - dx - w + 1, y + dy, w, h);
        for (const [dx, dy] of [[2, -8], [4, -9], [6, -10], [8, -11], [10, -12], [11, -14], [10, -16], [8, -16], [7, -14]] as const) at(dx, dy);
        for (const [dx, dy] of [[2, 4], [3, 6], [5, 7], [7, 8], [9, 8], [11, 6], [11, 4], [9, 3], [8, 5]] as const) at(dx, dy);
      }
    };
    for (let k = 0; k < 4; k += 1) {
      const y = k * HH;
      px(c, WHITE, 0, y, HW, HH);
      grain(y);
      // 拼板的縫：一條條順著船身
      for (const h of [20, 38, 55]) for (let x = 0; x < HW; x += 1) px(c, k === 3 ? '#b9ae9a' : '#8f8474', x, y + h, 1, 1);
      if (k === 3) { px(c, '#cfc6b4', 0, y, HW, 2); for (const x of [96, 190, 320, 416]) px(c, '#b9ae9a', x, y + 20, 1, 18); continue; }
      // 船舷、龍骨
      px(c, BLACK, 0, y, HW, 3);
      px(c, RED, 0, y + 3, HW, 2);
      px(c, RED, 0, y + 60, HW, 12);
      px(c, BLACK, 0, y + 58, HW, 2);
      if (k === 0) {
        teeth(0, HW, y + 7, 12, 8, false);
        zig(110, 402, y + 24, 14, 5, BLACK); zig(110, 402, y + 30, 14, 5, RED);
        teeth(100, 412, y + 53, 12, 8, true, RED, BLACK);
        for (const x of [84, 428]) eye(x, y + 34, 15);
        for (const [a, b] of [[0, 52], [460, HW]] as const) { teeth(a, b, y + 53, 10, 9, true); zig(a, b, y + 28, 10, 4, RED); }
      } else if (k === 1) {
        teeth(0, HW, y + 7, 14, 10, false, RED, BLACK);
        for (const x of [74, 438]) eye(x, y + 35, 17);
        for (const x of [150, 256, 362]) man(x, y + 41);
        for (const x of [203, 309]) { eye(x, y + 37, 11); }
        for (const x of [120, 178, 232, 282, 336, 392]) for (const h of [27, 37, 47]) diamond(x, y + h, 4, h === 37 ? RED : BLACK);
        for (const [a, b] of [[0, 42], [470, HW]] as const) teeth(a, b, y + 54, 12, 12, true);
      } else {
        for (const [h, up] of [[7, false], [18, true]] as const) teeth(0, HW, y + h, 10, 6, up, BLACK, BLACK);
        px(c, RED, 0, y + 21, HW, 3);
        for (let x = 118; x < 400; x += 24) { diamond(x, y + 34, 8, (x / 24) % 2 < 1 ? RED : BLACK); diamond(x, y + 34, 4, WHITE); diamond(x, y + 34, 2, BLACK); }
        px(c, BLACK, 104, y + 45, 304, 2);
        zig(104, 408, y + 49, 12, 5, RED);
        for (const x of [78, 434]) eye(x, y + 38, 14);
        for (const [a, b] of [[0, 48], [466, HW]] as const) teeth(a, b, y + 54, 12, 10, true, RED, BLACK);
      }
    }
  }, 8106));
  t.anisotropy = 8;
  return t;
};
export interface Tatala { hull: BufferGeometry; wood: BufferGeometry; seat: V3; row: V3 }
// kind 第幾種紋樣、L 船長、W 船寬、G 船中間的船舷高、T 兩頭翹多高。船頭朝 +z，龍骨最低的地方 y = 0
export function tatala(kind: number, L: number, W: number, G: number, T: number, o: { feathers?: boolean; oars?: boolean; n?: number } = {}): Tatala {
  const n = o.n ?? 34;
  const m = 9;
  const rise = T * 0.44;
  const at = (t: number, v: number, inset = 0): V3 => {
    const a = Math.abs(t);
    const b = (W / 2) * Math.max(0, 1 - a ** 2.5) ** 0.78;
    const [ky, gy] = [rise * a ** 3.1, G + (T - G) * (0.62 * a ** 2.8 + 0.38 * a ** 8)];
    const q = v * Math.PI * 0.5;
    return [b * Math.sin(q) ** 0.72 * (1 - inset * 0.09), ky + (gy - ky) * (1 - Math.cos(q)) ** 0.86 + inset * 0.03, t * (L / 2) * (0.94 + 0.06 * v) * (1 - inset * 0.012)];
  };
  const [pos, uv, col, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const s of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) {
      const t = (i / n) * 2 - 1;
      const v = j / m;
      const p = at(t, v);
      pos.push(p[0] * s, p[1], p[2]);
      // 圖的上面是船舷
      uv.push(0.004 + (i / n) * 0.992, 1 - (kind * HH + 0.5 + (1 - v) * (HH - 1)) / (HH * 4));
      const k = 0.72 + 0.28 * v;
      col.push(k, k, k);
      if (i < n && j < m) { const a = base + i * (m + 1) + j; const b = a + m + 1; if (s > 0) idx.push(a, a + 1, b + 1, a, b + 1, b); else idx.push(a, b + 1, a + 1, a, b, b + 1); }
    }
  }
  const hull = new BufferGeometry();
  hull.setAttribute('position', new Float32BufferAttribute(pos, 3));
  hull.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  hull.setAttribute('color', new Float32BufferAttribute(col, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();
  // 裡面：木頭的顏色，船底鋪平
  const g = new Geo(0.9);
  const floor = G * 0.42;
  const inside = (t: number, v: number, s: number): V3 => { const p = at(t, v, 1); return [p[0] * s, Math.max(p[1], floor + rise * Math.abs(t) ** 3 * 0.9), p[2]]; };
  for (const s of [1, -1]) for (let i = 1; i < n - 1; i += 1) {
    const [t0, t1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    for (let j = 0; j < 4; j += 1) {
      const [v0, v1] = [[0, 0.5, 0.68, 0.84, 1][j]!, [0, 0.5, 0.68, 0.84, 1][j + 1]!];
      const q: [V3, V3, V3, V3] = [inside(t0, v0, s), inside(t1, v0, s), inside(t1, v1, s), inside(t0, v1, s)];
      const nx = -s * (j ? 0.92 : 0.05);
      g.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], [[v0, t0 * 2], [v0, t1 * 2], [v1, t1 * 2], [v1, t0 * 2]], [j === 3 ? '#c25a48' : '#c69a6a'], [j ? 0.8 + v0 * 0.2 : 0.72, j ? 0.8 + v0 * 0.2 : 0.72, 0.8 + v1 * 0.2, 0.8 + v1 * 0.2], [nx, Math.sqrt(1 - nx * nx), 0]);
    }
    // 船舷的上緣
    const [a, b, c, d] = [at(t0, 1), at(t1, 1), at(t1, 1, 1), at(t0, 1, 1)];
    const w = (p: V3, y: number): V3 => [p[0] * s, y, p[2]];
    g.quad(s > 0 ? [w(a, a[1] + 0.012), w(b, b[1] + 0.012), w(c, b[1] + 0.012), w(d, a[1] + 0.012)].reverse() as unknown as [V3, V3, V3, V3] : [w(a, a[1] + 0.012), w(b, b[1] + 0.012), w(c, b[1] + 0.012), w(d, a[1] + 0.012)], [[0, 0], [0, 0.2], [0.1, 0.2], [0.1, 0]], [WHITE], [0.95], [0, 1, 0]);
  }
  // 橫的坐板、槳架
  const wide = (z: number) => { const t = z / (L / 2); return at(t, 0.8, 1)[0] * 2 - 0.04; };
  const thwart = (z: number) => g.box(0, G * 0.72, z, wide(z), 0.055, 0.26, { color: '#b98a58', along: true });
  const [rowZ, seatZ] = [L * 0.13, -L * 0.14];
  thwart(rowZ); thwart(seatZ);
  if (L > 7) { thwart(rowZ + 1.5); thwart(seatZ - 1.5); }
  for (const s of [-1, 1]) for (const z of L > 7 ? [rowZ - 0.42, rowZ + 1.1, seatZ - 0.45] : [rowZ - 0.42]) { const p = at(z / (L / 2), 1); g.box(p[0] * s, p[1] + 0.1, z - 0.07, 0.05, 0.2, 0.05, { color: '#8a5a34' }); g.box(p[0] * s, p[1] + 0.1, z + 0.07, 0.05, 0.2, 0.05, { color: '#8a5a34' }); }
  // 收在船裡的槳
  if (o.oars) for (const s of [-1, 1]) { lbar(g, [s * W * 0.2, G * 0.82, -L * 0.24], [s * W * 0.13, G * 0.86, L * 0.24], 0.024, '#d2a878'); g.at(s * W * 0.12, G * 0.87, L * 0.29); g.box(0, 0, 0, 0.13, 0.025, 0.6, { color: '#e0ba8a' }); g.at(0, 0, 0); }
  // 船頭船尾插的羽飾
  if (o.feathers) for (const s of [-1, 1]) {
    const z = s * (L / 2) * 0.985;
    lbar(g, [0, T - 0.12, z], [0, T + 0.62, z + s * 0.05], 0.018, '#5a3a22');
    for (let k = 0; k < 4; k += 1) for (const d of [-1, 1]) lbar(g, [0, T + 0.08 + k * 0.13, z], [d * (0.17 - k * 0.022), T + 0.2 + k * 0.13, z + s * 0.03], 0.021, k % 2 ? '#2a2422' : '#f8f4ea', 4);
    lbar(g, [0, T + 0.58, z], [0, T + 0.86, z + s * 0.09], 0.03, '#f8f4ea', 4);
  }
  return { hull, wood: g.build(), seat: [0, G * 0.75, seatZ], row: [0, G * 0.75, rowZ] };
}
// 把好幾塊網格（位置、法線、貼圖、顏色）搬到定點合成一塊
export function bake(list: readonly { g: BufferGeometry; m: Matrix4 }[]): BufferGeometry {
  const all = list.map(({ g, m }) => g.clone().applyMatrix4(m));
  const out = mergeGeometries(all);
  all.forEach((x) => x.dispose());
  return out;
}

// ═══ 海上的岩石 ═══
// 火山岩：深灰褐色；沙灘和牆頭的卵石淺一點
export const BASALT: Tone = { low: '#2e2926', mid: '#665a4d', top: '#978a78' };
export const PEBBLE: Tone = { low: '#56534e', mid: '#8a867e', top: '#bab4a8' };
const [cA, cB] = [new Color(), new Color()];
const toneOf = (k: number) => { const q = Math.min(1, Math.max(0, k)); return (q < 0.5 ? cA.set(BASALT.low).lerp(cB.set(BASALT.mid), q * 2) : cA.set(BASALT.mid).lerp(cB.set(BASALT.top), q * 2 - 1)).clone(); };
// 海蝕拱門：粗粗的兩腳、上面有一層層的岩架。tx、tz 是船穿過去的方向
export function seaArch(g: Rock, x: number, y: number, z: number, tx: number, tz: number, half: number, H: number): void {
  const rows = 60;
  const n = 26;
  g.skin(rows, n, (i, k) => {
    const v = (k / rows) * Math.PI;
    const a = (i / n) * Math.PI * 2;
    const up = Math.sin(v);
    const [px0, py0] = [-Math.cos(v) * half, up ** 0.62 * H - 1.5 * (1 - up)];
    const thick = 2.3 + 3 * (1 - up) ** 1.1 + 0.9 * noise3(v * 1.7, 3, 9) + (v > Math.PI / 2 ? 0.8 * (1 - up) : 0);
    const [ox, oy] = [-Math.cos(v), Math.sin(v)];
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    let d = 1 + noise3(v * 2.4 + 5, ca * 1.5, sa * 1.5) * 0.3 + noise3(v * 6 + 5, ca * 3.2, sa * 3.2) * 0.16 + noise3(v * 15, ca * 7, sa * 7) * 0.07;
    // 一層一層的岩架：高度每 1.7 公尺凸出來一點
    const lay = ((py0 + ca * thick * oy * 0.8 + 40) / 1.7) % 1;
    d *= 0.93 + 0.13 * (lay < 0.72 ? lay / 0.72 : (1 - lay) / 0.28);
    const out = ca * thick * d;
    const push = out < 0 ? out * 0.45 : out * 1.12;
    const [lx, ly, lz] = [px0 + ox * push, py0 + oy * push * 0.9, sa * thick * 1.3 * d];
    return { p: [x - tz * lx + tx * lz, y + ly, z + tx * lx + tz * lz], c: toneOf(0.4 + 0.3 * oy * ca + (d - 1) * 1.7 - (lay > 0.86 ? 0.22 : 0)), pit: 0.8 };
  }, true);
  // 兩腳旁邊崩下來的大石頭
  for (const [k, o, R, h, q] of [[half + 3.4, 3.4, 2.6, 5.6, 1], [half + 5.6, -1.2, 2.9, 4.6, 2], [half + 8.4, 1.4, 2.2, 3.2, 3], [-half - 3.6, -3.4, 2.4, 5, 4], [-half - 5.4, 1.4, 2.8, 4, 5], [-half - 8.2, -0.8, 1.9, 3, 6], [half + 1.2, 4.6, 1.5, 2.6, 7], [-half - 1.4, 4.8, 1.7, 3, 8]] as const) crag(g, x - tz * k + tx * o, y, z + tx * k + tz * o, R, h + 1.6, 200 + q * 7, BASALT, 17, 11);
}
// 雙獅岩的一隻：趴著、抬著頭（人面獅身那個姿勢）。頭朝 turn 的 +x
export function lionRock(g: Rock, x: number, z: number, turn: number, k: number, seed: number): void {
  const keys: V3[] = [[-11.6, -1.5, 1.4], [-10.6, 3.4, 2.8], [-8, 5.2, 3.7], [-4, 4.5, 3.4], [-1.2, 5.2, 3.6], [0.8, 8.2, 4.2], [2.6, 11, 4.4], [4.6, 11.8, 4], [6.4, 11, 3.2], [7.2, 9.3, 2.4], [9.2, 8.6, 2], [9.8, 6, 1.9], [10.2, 2.4, 3], [13.6, 1.8, 2.8], [15.4, 1.3, 2], [16.4, -1.5, 1]];
  ridge(g, x, z, turn, keys.map(([a, b, c]) => [a * k, b * k, c * k]), seed, BASALT);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  // 圓耳朵、垂下來的鬃毛、後腿
  for (const e of [-1, 1]) for (const [u, y, v, a, b, d] of [[3.6, 11.4, 2.3, 0.8, 1.1, 0.7], [-7.6, 2, 2.5, 3.4, 2.5, 1.7], [11.4, 0.6, 1.9, 3.4, 1.3, 0.9]] as const) lump(g, x + (u * c + v * e * s) * k, y * k, z + (-u * s + v * e * c) * k, a * k, b * k, d * k, seed + u + e, BASALT, 1.4, 14, 9);
}

// ═══ 部落 ═══
export interface Town { pebble: Geo; thatch: Geo }
// 茅草屋頂：屋脊沿 x。z0 後簷、z1 前簷（z1 < z0，前面是海）；y 是各自的高度
export function thatchRoof(k: Town, t: Parts, w: number, z0: number, y0: number, zr: number, yr: number, z1: number, y1: number, tone = '#ffffff'): void {
  const g = k.thatch;
  const h = 0.17;
  const side = (za: number, ya: number, zb: number, yb: number) => {
    const len = Math.hypot(za - zb, ya - yb);
    // 兩段：下面那段再往外垂一點
    const n = 3;
    for (let i = 0; i < n; i += 1) {
      const p = (q: number): [number, number] => [zb + (za - zb) * q, yb + (ya - yb) * q - Math.sin(q * Math.PI) * 0.07];
      const [[a, b], [c, d]] = [p(i / n), p((i + 1) / n)];
      const v: [V3, V3, V3, V3] = za < zb ? [[w / 2, d, c], [-w / 2, d, c], [-w / 2, b, a], [w / 2, b, a]] : [[-w / 2, d, c], [w / 2, d, c], [w / 2, b, a], [-w / 2, b, a]];
      const s = [0.86 + 0.14 * (1 - (i + 1) / n), 0.86 + 0.14 * (1 - i / n)] as const;
      g.quad(v, [[0, -(len * (i + 1)) / n], [w, -(len * (i + 1)) / n], [w, -(len * i) / n], [0, -(len * i) / n]].map(([x, y]) => [x! * 0.7, y! * 0.7] as [number, number]), [tone], [s[0], s[0], s[1], s[1]]);
      // 底面
      const u = v.map(([x, y, z]) => [x, y - h, z] as V3);
      g.quad([u[1]!, u[0]!, u[3]!, u[2]!], [[0, 0], [w * 0.7, 0], [w * 0.7, 0.5], [0, 0.5]], [tone], [0.42]);
      // 兩邊、簷口的厚度
      for (const e of [-1, 1]) { const x = (e * w) / 2; const q: [V3, V3, V3, V3] = [[x, d - h, c], [x, b - h, a], [x, b, a], [x, d, c]]; g.quad((za < zb) === (e < 0) ? [q[1], q[0], q[3], q[2]] : q, [[0, 0], [0.6, 0], [0.6, 0.12], [0, 0.12]], [tone], [0.66]); }
      if (i === n - 1) g.quad(za < zb ? [[w / 2, d - h, c], [-w / 2, d - h, c], [-w / 2, d, c], [w / 2, d, c]] : [[-w / 2, d - h, c], [w / 2, d - h, c], [w / 2, d, c], [-w / 2, d, c]], [[0, 0], [w * 0.7, 0], [w * 0.7, 0.12], [0, 0.12]], [tone], [0.6]);
    }
  };
  side(z0, y0, zr, yr);
  side(z1, y1, zr, yr);
  // 屋脊壓一排木條和繩子
  t.wood.box(0, yr + 0.05, zr, w + 0.1, 0.09, 0.2, { color: '#6b5232', along: true });
  for (let x = -w / 2 + 0.5; x < w / 2; x += 1.15) for (const s of [-1, 1]) lbar(t.wood, [x, yr + 0.1, zr], [x + 0.05, yr - 0.3, zr + s * 0.62 * (s > 0 ? (z0 - zr) / Math.max(0.6, yr - y0) : (zr - z1) / Math.max(0.6, yr - y1)) * 0.55], 0.028, '#7a6040');
}
// 一排紅白黑的三角紋（掛在板子上）
function band(g: Geo, x0: number, x1: number, y: number, h: number, z: number): void {
  const n = Math.round((x1 - x0) / (h * 1.1));
  const w = (x1 - x0) / n;
  g.box((x0 + x1) / 2, y + h / 2, z + 0.012, x1 - x0, h + 0.05, 0.02, { color: WHITE });
  for (let i = 0; i < n; i += 1) { const a = x0 + i * w; g.quad([[a + w, y, z], [a, y, z], [a + w / 2, y + h, z], [a + w / 2, y + h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [i % 2 ? RED : BLACK], [1], [0, 0, -1]); }
}
// 傳統家屋：石牆圍起來的坑、三層石階、矮矮的主屋（屋頂剛好跟地面差不多高）、鋪石頭的前庭
export function pitHouse(k: Town, t: Parts, p: Plot, r: Rand, o: { stair: -1 | 1; dark?: boolean; rocks: Rock }): void {
  const [w, d, D] = [p.x1 - p.x0, p.z1 - p.z0, p.g - p.f];
  const all = [k.pebble, k.thatch, t.stone, t.wood, t.paint, t.sign, t.glow, t.lamp];
  for (const g of all) g.at((p.x0 + p.x1) / 2, p.f, (p.z0 + p.z1) / 2);
  const g = k.pebble;
  const P = '#ffffff';
  const T = 1.5;
  // 四面擋土牆（蓋住地形的斜面）；前面靠海那邊留一個出口的樓梯
  const [hx, hz] = [w / 2, d / 2];
  const wall = (x: number, z: number, ww: number, dd: number, top: number) => g.box(x, top / 2 - 0.2, z, ww, top + 0.4, dd, { color: P, ao: 0.62, top: '#e4ecd0' });
  wall(0, hz + T / 2, w + T * 2, T, D + 0.1);
  for (const s of [-1, 1]) wall(s * (hx + T / 2), 0, T, d, D + 0.08);
  wall(0, -hz - T / 2, w + T * 2, T, D + 0.02);
  // 裡面再兩層矮的
  for (const s of [-1, 1]) { g.box(s * (hx - 0.3), D * 0.32, 0, 0.6, D * 0.64, d, { color: '#f0ece4', ao: 0.6, top: '#dfe8c8' }); if (s !== o.stair) g.box(s * (hx - 0.75), D * 0.15, -hz * 0.3, 0.5, D * 0.32, d * 0.7, { color: '#f6f2ea', ao: 0.6 }); }
  g.box(0, D * 0.3, -hz + 0.28, w - 1, D * 0.55, 0.56, { color: '#f0ece4', ao: 0.6, top: '#dfe8c8' });
  // 牆頭一顆顆圓圓的石頭
  const many = p.near ? 34 : 14;
  for (let i = 0; i < many; i += 1) {
    const along = r();
    const q = i % 4;
    const [x, z] = q < 2 ? [(q ? 1 : -1) * (hx + 0.12 + r() * 0.24), (along - 0.5) * (d + 1)] : [(along - 0.5) * (w + 1), (q === 2 ? 1 : -1) * (hz + 0.12 + r() * 0.24)];
    const s = 0.17 + r() * 0.17;
    lump(o.rocks, (p.x0 + p.x1) / 2 + x, p.f + D + 0.1 + s * 0.3, (p.z0 + p.z1) / 2 + z, s * 1.35, s * 0.72, s, i + p.x0, PEBBLE, 0.4, 7, 4);
  }
  t.stone.at((p.x0 + p.x1) / 2, p.f, (p.z0 + p.z1) / 2);
  // 鋪石頭的地
  g.quad([[-hx, 0.02, hz], [hx, 0.02, hz], [hx, 0.02, -hz], [-hx, 0.02, -hz]], [[0, 0], [w * 0.9, 0], [w * 0.9, d * 0.9], [0, d * 0.9]], ['#e8e2d4'], [0.92]);
  // 樓梯
  for (let i = 0; i < 6; i += 1) t.stone.box(o.stair * (hx - 0.18 - i * 0.34), D * (1 - (i + 0.5) / 6.4) / 2, -hz + 1.15, 0.38, D * (1 - (i + 0.5) / 6.4), 1.1, { color: i % 2 ? '#a8a296' : '#b6b0a2', ao: 0.6 });
  // ── 主屋：靠著後面的牆 ──
  const W = w - 1.9;
  const zf = -0.35;
  const [yr, back, front] = [D + 0.72, hz + 0.25, zf - 1.05];
  const cx = -o.stair * 0.35;
  const shift = (h: number) => { for (const q of all) { q.at((p.x0 + p.x1) / 2 + cx * h, p.f, (p.z0 + p.z1) / 2); } };
  shift(1);
  thatchRoof(k, t, W + 0.7, back, D + 0.16, 1.05, yr, front, 1.42, o.dark ? '#a8a4a0' : '#fff6e2');
  // 山牆
  for (const s of [-1, 1]) {
    const x = (s * W) / 2;
    const v = (yy: number, z: number): V3 => [x, yy, z];
    t.wood.quad(s > 0 ? [v(0.1, hz), v(0.1, zf), v(1.55, zf), v(D + 0.02, hz)] : [v(0.1, zf), v(0.1, hz), v(D + 0.02, hz), v(1.55, zf)], [[0, 0], [0, 2.4], [1, 2.4], [1, 0]], ['#8f6c48'], [0.6, 0.6, 1, 1]);
    t.wood.quad(s > 0 ? [v(D + 0.02, hz), v(1.55, zf), v(yr - 0.18, 1.05), v(yr - 0.18, 1.05)] : [v(1.55, zf), v(D + 0.02, hz), v(yr - 0.18, 1.05), v(yr - 0.18, 1.05)], [[0, 0], [0, 2.4], [1, 1.2], [1, 1.2]], ['#8f6c48'], [0.9]);
  }
  // 架高的地板和前廊
  t.wood.box(0, 0.24, zf - 0.4, W, 0.09, 1.0, { color: '#b08a5e', along: true, ao: 0.7 });
  for (let x = -W / 2 + 0.2; x <= W / 2; x += (W - 0.4) / 5) t.stone.box(x, 0.1, zf - 0.72, 0.26, 0.24, 0.26, { color: '#8e8a82', ao: 0.7 });
  // 正面：一塊塊直的木板、四個小門
  t.wood.box(0, 0.86, zf, W, 1.24, 0.1, { color: '#9a7650', ao: 0.7 });
  const doors = 4;
  for (let i = 0; i < doors; i += 1) {
    const x = -W / 2 + (W * (i + 0.5)) / doors;
    t.paint.box(x, 0.72, zf - 0.06, 0.62, 0.74, 0.03, { color: '#1a1512' });
    for (const s of [-1, 1]) t.wood.box(x + s * 0.35, 0.74, zf - 0.08, 0.09, 0.84, 0.07, { color: '#6e4e30' });
    t.wood.box(x, 1.13, zf - 0.08, 0.8, 0.07, 0.07, { color: '#6e4e30', along: true });
    if (i % 2) t.wood.box(x + 0.14, 0.72, zf - 0.09, 0.36, 0.7, 0.03, { color: '#b58d60' });
  }
  band(t.paint, -W / 2 + 0.1, W / 2 - 0.1, 1.2, 0.17, zf - 0.065);
  for (let i = 0; i <= 4; i += 1) t.wood.cyl(-W / 2 + 0.12 + ((W - 0.24) * i) / 4, 0, zf - 0.86, 0.065, 0.06, 1.42, 7, '#7c5b3a', 0.7);
  // 屋簷下一盞小燈
  t.lamp.box(0, 1.2, zf - 0.8, 0.13, 0.17, 0.13, { color: '#ffffff' });
  // 前庭：靠背石、陶甕、木柴
  for (const s of [-1, 1]) { t.stone.at((p.x0 + p.x1) / 2 + s * 0.9 + cx, p.f, (p.z0 + p.z1) / 2 - hz + 1.35, 0, s * 0.02 - 0.22); t.stone.box(0, 0.42, 0, 0.6, 0.95, 0.17, { color: s > 0 ? '#aaa498' : '#9c968a', ao: 0.6, top: '#bcb6a8' }); }
  shift(1);
  t.stone.cyl(W / 2 - 0.5, 0, zf - 1.25, 0.17, 0.25, 0.24, 9, '#8a5a3c', 0.7); t.stone.cyl(W / 2 - 0.5, 0.24, zf - 1.25, 0.25, 0.14, 0.2, 9, '#9a6846', 0.9, '#5a3a26');
  for (let i = 0; i < 6; i += 1) lbar(t.wood, [-W / 2 + 0.2, 0.08 + Math.floor(i / 3) * 0.13, zf - 1.3 - (i % 3) * 0.14], [-W / 2 + 1.15, 0.08 + Math.floor(i / 3) * 0.13, zf - 1.28 - (i % 3) * 0.14], 0.06, i % 2 ? '#8a6a48' : '#a07e58');
}
// 工作房：架高的地板、木板牆、茅草屋頂，前面有小露台（t 已經放好，海在 -z）
export function workshop(k: Town, t: Parts): void {
  for (const x of [-1.35, 0, 1.35]) for (const z of [-1.7, 0, 1.4]) t.wood.cyl(x, -0.5, z, 0.09, 0.085, 1.5, 7, '#6e5236', 0.65);
  t.wood.box(0, 0.98, -0.15, 3.1, 0.1, 3.5, { color: '#ae8658', along: true, ao: 0.7 });
  t.wood.box(0, 1.68, -0.75, 2.8, 1.3, 0.08, { color: '#9a7650', ao: 0.8 });
  t.wood.box(0, 1.68, 1.5, 2.8, 1.3, 0.08, { color: '#9a7650', ao: 0.8 });
  for (const s of [-1, 1]) t.wood.box(s * 1.38, 1.68, 0.38, 0.08, 1.3, 2.2, { color: '#936f4a', ao: 0.8 });
  for (const x of [-0.65, 0.65]) { t.paint.box(x, 1.6, -0.8, 0.66, 0.8, 0.02, { color: '#1a1512' }); t.wood.box(x, 2.04, -0.82, 0.84, 0.08, 0.05, { color: '#6e4e30', along: true }); }
  band(t.paint, -1.3, 1.3, 2.12, 0.17, -0.8);
  for (const x of [-1.42, 1.42]) t.wood.cyl(x, 1, -1.75, 0.06, 0.055, 1.35, 7, '#7c5b3a', 0.8);
  thatchRoof(k, t, 3.5, 2.0, 2.3, 0, 3.45, -2.15, 2.25);
  for (let i = 0; i < 4; i += 1) t.wood.box(0, 0.16 + i * 0.24, -2.45 + i * 0.13, 0.8, 0.05, 0.16, { color: '#a07e58', along: true });
  for (const s of [-1, 1]) lbar(t.wood, [s * 0.42, -0.1, -2.62], [s * 0.42, 1.02, -1.95], 0.045, '#7c5b3a');
}
// 涼台：四根柱子撐高的木板台、草棚、看海（海在 -z）。板子的高度
export const LOOK_H = 1.5;
export function lookout(k: Town, t: Parts, w = 4): void {
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) for (const z of [-1.1, 1.1]) t.wood.cyl(x, -0.7, z, 0.1, 0.075, 4.05, 8, '#7a5a3a', 0.65);
  for (let i = 0; i < 9; i += 1) t.wood.box(0, LOOK_H, -1.12 + i * 0.28, w, 0.07, 0.26, { color: pick(['#b8905f', '#ac8455', '#c39c6c'], (i * 0.37) % 1), along: true, ao: 0.8 });
  for (const z of [-1.16, 1.16]) t.wood.box(0, LOOK_H - 0.1, z, w + 0.2, 0.12, 0.1, { color: '#7a5a3a', along: true });
  // 兩側矮矮的欄杆；前後空著
  for (const y of [0.36, 0.66]) { for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) lbar(t.wood, [x, LOOK_H + y, 1.1], [x, LOOK_H + y, -1.1], 0.03, '#8f6c48'); }
  thatchRoof(k, t, w + 0.5, 1.6, LOOK_H + 1.62, 0, LOOK_H + 2.42, -1.6, LOOK_H + 1.62);
  for (const s of [-1, 1]) t.wood.box(s * (w / 2 - 0.12), LOOK_H + 1.72, 0, 0.09, 0.09, 2.7, { color: '#7a5a3a' });
}
// 船屋：海邊的草棚，裡面停一艘船（海在 -z）
export function boatShed(k: Town, t: Parts, L: number): void {
  for (const x of [-1.25, 1.25]) for (const z of [-L / 2 + 0.2, 0, L / 2 - 0.2]) t.wood.cyl(x, -0.6, z, 0.09, 0.08, 2.5, 7, '#7a5a3a', 0.65);
  for (const s of [-1, 1]) { k.pebble.box(s * 1.5, 0.22, 0, 0.5, 0.9, L - 0.3, { color: '#ffffff', ao: 0.6, top: '#e4ecd0' }); t.wood.box(s * 1.25, 1.86, 0, 0.1, 0.1, L, { color: '#7a5a3a' }); }
  k.pebble.box(0, 0.4, L / 2 - 0.1, 3.4, 1.3, 0.5, { color: '#ffffff', ao: 0.6, top: '#e4ecd0' });
  // 屋脊朝海：轉九十度再畫
  const m = k.thatch.m.clone();
  const turn = new Matrix4().makeRotationY(Math.PI / 2);
  for (const g of [k.thatch, t.wood]) g.m.copy(m).multiply(turn);
  thatchRoof(k, t, L + 0.5, 1.85, 1.62, 0, 2.7, -1.85, 1.62);
  for (const g of [k.thatch, t.wood]) g.m.copy(m);
}
// 曬飛魚的架子：a、b 是兩頭（地面的位置）；兩層橫桿，一條一條掛著
export function fishRack(t: Parts, fish: Geo, a: V3, b: V3, H: number, r: Rand, rows = 2): void {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.max(1, Math.round(len / 2.2));
  const [ux, uz] = [(b[0] - a[0]) / len, (b[2] - a[2]) / len];
  const p = (k: number, h: number, off = 0): V3 => [a[0] + (b[0] - a[0]) * k - uz * off, a[1] + (b[1] - a[1]) * k + h, a[2] + (b[2] - a[2]) * k + ux * off];
  for (let i = 0; i <= n; i += 1) { for (const o of [-0.42, 0.42]) bar(t.wood, p(i / n, -0.3, o * 1.5), p(i / n, H + 0.12, -o * 0.16), 0.045, '#8a6a48'); }
  for (let j = 0; j < rows; j += 1) {
    const [h, off] = [H - j * 0.06, rows > 1 ? (j - 0.5) * 0.5 : 0];
    bar(t.wood, p(-0.03, h, off), p(1.03, h, off), 0.032, '#a5845a');
    for (let q = 0.14; q < len - 0.1; q += 0.27) {
      const c = p(q / len, h - 0.02, off);
      const [w, fh] = [0.17 + r() * 0.03, 0.5 + r() * 0.07];
      const tw = (r() - 0.5) * 0.5;
      const [dx, dz] = [(ux * Math.cos(tw) - uz * Math.sin(tw)) * w, (uz * Math.cos(tw) + ux * Math.sin(tw)) * w];
      // 掛著的那頭 uv.y = 0：風吹的時候上面不動、下面晃
      fish.quad([[c[0] - dx, c[1], c[2] - dz], [c[0] + dx, c[1], c[2] + dz], [c[0] + dx, c[1] - fh, c[2] + dz], [c[0] - dx, c[1] - fh, c[2] - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#ffffff', '#fff0d8', '#f0e4d4'], r())], [1], [-uz, 0.35, ux], true);
    }
  }
}
// 水芋：一叢五六片大葉子
export function taro(g: Geo, stem: Geo, x: number, y: number, z: number, k: number, r: Rand): void {
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + r() * 0.8;
    const [H, out] = [k * (0.42 + r() * 0.34), k * (0.14 + r() * 0.2)];
    const c: V3 = [x + Math.sin(a) * out, y + H, z + Math.cos(a) * out];
    stem.at(0, 0, 0);
    bar(stem, [x + Math.sin(a) * 0.03, y - 0.1, z + Math.cos(a) * 0.03], c, 0.014 * k + 0.004, '#7a9a58', 3);
    const [L, w] = [k * (0.32 + r() * 0.14), k * (0.15 + r() * 0.06)];
    const [sx, sz] = [Math.cos(a), -Math.sin(a)];
    const p = (l: number, s: number, dy: number): V3 => [c[0] + Math.sin(a) * l * L + sx * s * w, c[1] + dy, c[2] + Math.cos(a) * l * L + sz * s * w];
    g.quad([p(1, -1, -0.17 * k), p(1, 1, -0.17 * k), p(-0.25, 1, 0.1 * k), p(-0.25, -1, 0.1 * k)], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#ffffff', '#e4f6cc', '#f4ffd8', '#d0e8b8'], r())], [1], [Math.sin(a) * 0.25, 0.95, Math.cos(a) * 0.25], true);
  }
}

// ── 水芋田的水：映著天空，一格一格的波紋 ──
export function paddyWater(kit: Kit, air: Air, list: readonly (readonly [number, number, number, number, number])[], mud: { value: Color }): void {
  const mat = kit.keep(new ShaderMaterial({
    fog: false, uniforms: { uTime: kit.time, uMud: mud, uHor: air.aHor, uAway: air.aAway, uMid: air.aMid, uUp: air.aTop, uSun: air.aSun, uGlow: air.aGlow },
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: `uniform float uTime; uniform vec3 uMud, uHor, uAway, uMid, uUp, uSun, uGlow; varying vec3 vW;
      ${SURF}
      void main(){
        vec2 p = (floor(vW.xz * 18.) + .5) / 18.;
        vec3 d = normalize(vW - cameraPosition);
        vec2 n = vec2(sin(p.x * 7. + p.y * 3. + uTime * 1.3), sin(p.y * 8. - p.x * 2. - uTime * 1.1)) * .02 + (vec2(sNoise(p * 2.4 + uTime * .3), sNoise(p * 2.4 + 20. - uTime * .3)) - .5) * .05;
        vec3 r = normalize(vec3(d.x + n.x, abs(d.y), d.z + n.y));
        vec3 sky = mix(mix(uAway, uMid, smoothstep(.0, .25, r.y)), uUp, smoothstep(.2, .8, r.y));
        float f = .28 + .6 * pow(1. - abs(d.y), 2.2);
        vec3 c = mix(uMud * (.8 + .4 * sNoise(p * 1.6)), sky, f);
        // 浮萍
        c = mix(c, vec3(.36, .52, .2) * (.4 + .6 * dot(sky, vec3(.33))), step(.66, sNoise(p * .9 + 9.) * .7 + sHash(p) * .3) * .8);
        c += uGlow * .5 * step(.992, sHash(p + floor(uTime * 1.6)));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  for (const [x0, x1, z0, z1, y] of list) {
    const m = new Mesh(kit.keep(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2)), mat);
    m.matrixAutoUpdate = false;
    m.userData.ghost = true;
    kit.scene.add(m);
  }
}

// ── 白白胖胖的積雲：上面亮、底下平平的帶一點藍灰 ──
export function cumulus(kit: Kit, list: readonly { x: number; y: number; z: number; k: number; seed: number }[]): { group: Mesh; color: Color } {
  const parts: BufferGeometry[] = [];
  const kinds = [0, 1, 2].map((i) => fluff(1, 0.9, 1, 4, 15 + i * 5, 0.2, '#c8d8ea', '#ffffff'));
  const o = new Object3D();
  const [lo, mid, hi, tmp] = [new Color('#8fb0d2'), new Color('#dbe8f4'), new Color('#ffffff'), new Color()];
  for (const c of list) {
    const n = 15;
    const yaw = Math.atan2(c.x, -c.z);
    for (let i = 0; i < n; i += 1) {
      const h = (q: number) => { const v = Math.sin((c.seed * 13.7 + i * 7.3 + q) * 12.9898) * 43758.5; return v - Math.floor(v); };
      const u = ((i + h(5) * 0.8) / n) * 2 - 1;
      const tall = Math.max(0, 1 - u * u) ** 0.8;
      const size = c.k * (0.14 + 0.24 * tall * (0.5 + 0.5 * h(1)) + 0.1 * h(6));
      const side = u * c.k * 1.45;
      o.position.set(c.x + Math.cos(yaw) * side + (h(2) - 0.5) * c.k * 0.3, c.y + size * 0.55 + tall * h(3) ** 0.8 * c.k * 0.62, c.z + Math.sin(yaw) * side);
      o.scale.set(size * 1.2, size, size);
      o.rotation.set(0, h(4) * 6, 0);
      o.updateMatrix();
      const g = kinds[i % 3]!.clone().applyMatrix4(o.matrix);
      const [p, q] = [g.getAttribute('position'), g.getAttribute('color')];
      for (let v = 0; v < p.count; v += 1) {
        // 整朵雲的高度決定亮暗，每一團自己的縫再深一點；底下切平
        const t = (p.getY(v) - c.y) / (c.k * 0.95);
        if (t < 0) p.setY(v, c.y + t * c.k * 0.12);
        tmp.copy(lo).lerp(mid, Math.min(1, Math.max(0, t * 3.2))).lerp(hi, Math.min(1, Math.max(0, t * 1.7 - 0.25)));
        q.setXYZ(v, tmp.r * (0.55 + 0.45 * q.getX(v)), tmp.g * (0.6 + 0.4 * q.getY(v)), tmp.b * (0.68 + 0.32 * q.getZ(v)));
      }
      parts.push(g);
    }
  }
  const mat = kit.keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  const m = new Mesh(kit.keep(mergeGeometries(parts)), mat);
  [...kinds, ...parts].forEach((g) => g.dispose());
  m.frustumCulled = false;
  m.userData.ghost = true;
  m.renderOrder = -8;
  kit.scene.add(m);
  return { group: m, color: mat.color };
}

// ═══ 會動的 ═══
// 山羊：一團身體、四隻腳、彎彎的角、小鬍子；頭另外一塊會低下去吃草
export interface Goat { x: number; z: number; ry: number; tone: 0 | 1 | 2; k?: number; y?: number }
export function goats(kit: Kit, list: readonly Goat[], ground: (x: number, z: number) => number): { update: (t: number, me: { x: number; z: number }) => void } {
  const TONE = [['#4a3428', '#6a4c38', '#2c2220'], ['#efe6d6', '#fffaf0', '#8a7a6a'], ['#2e2a2c', '#4a4446', '#1a1718']] as const;
  const shell = (rx: number, ry: number, rz: number, x: number, y: number, z: number, lo: string, hi: string, detail = 3) => fluff(rx, ry, rz, detail, 26, 0.07, lo, hi).translate(x, y, z);
  const solidOf = (f: (g: Geo) => void) => { const g = new Geo(); f(g); const q = g.build().toNonIndexed(); q.deleteAttribute('uv'); return q; };
  const mat = kit.keep(new MeshLambertMaterial({ vertexColors: true }));
  const dummy = new Object3D();
  const sets = ([0, 1, 2] as const).map((tone) => {
    const mine = list.filter((g) => g.tone === tone);
    if (!mine.length) return null;
    const [lo, hi, dark] = TONE[tone];
    const body = mergeGeometries([
      shell(0.2, 0.22, 0.36, 0, 0.58, 0, lo, hi), shell(0.13, 0.17, 0.15, 0, 0.74, 0.32, lo, hi),
      solidOf((g) => {
        for (const [x, z] of [[-0.11, 0.24], [0.11, 0.24], [-0.11, -0.24], [0.11, -0.24]] as const) { g.cyl(x, 0.06, z, 0.032, 0.05, 0.46, 6, lo, 0.8); g.cyl(x, 0, z, 0.042, 0.038, 0.07, 6, dark); }
        lbar(g, [0, 0.7, -0.34], [0, 0.84, -0.42], 0.035, hi, 5);
      }),
    ]);
    const head = mergeGeometries([
      shell(0.095, 0.1, 0.15, 0, 0.05, 0.1, lo, hi), shell(0.06, 0.055, 0.075, 0, 0.0, 0.23, hi, hi, 2),
      solidOf((g) => {
        for (const s of [-1, 1]) {
          lbar(g, [s * 0.045, 0.12, 0.05], [s * 0.075, 0.26, -0.01], 0.022, '#b8a88c', 5); lbar(g, [s * 0.075, 0.26, -0.01], [s * 0.1, 0.32, -0.12], 0.015, '#8a7a62', 5);
          lbar(g, [s * 0.08, 0.08, 0.03], [s * 0.2, 0.05, 0.0], 0.03, lo, 5);
          g.box(s * 0.083, 0.075, 0.15, 0.02, 0.036, 0.036, { color: '#f2c84a' }); g.box(s * 0.09, 0.075, 0.152, 0.016, 0.016, 0.03, { color: '#17141b' });
        }
        lbar(g, [0, -0.05, 0.19], [0, -0.17, 0.17], 0.024, dark, 5);
      }),
    ]);
    const mk = (g: BufferGeometry) => { const m = kit.keep(new InstancedMesh(kit.keep(g), mat, mine.length)); m.castShadow = true; m.frustumCulled = false; m.userData.moves = true; kit.scene.add(m); return m; };
    const [a, b] = [mk(body), mk(head)];
    b.instanceMatrix.setUsage(DynamicDrawUsage);
    mine.forEach((g, i) => { dummy.position.set(g.x, g.y ?? ground(g.x, g.z), g.z); dummy.rotation.set(0, g.ry, 0); dummy.scale.setScalar(g.k ?? 1); dummy.updateMatrix(); a.setMatrixAt(i, dummy.matrix); });
    return { mine, head: b };
  });
  const [m, base] = [new Matrix4(), new Matrix4()];
  return {
    update(t, me) {
      for (const s of sets) {
        if (!s) continue;
        s.mine.forEach((g, i) => {
          const seed = g.x * 1.7 + g.z;
          const near = Math.hypot(g.x - me.x, g.z - me.z) < 4.5;
          // 一下低頭吃草、一下抬頭看
          const eat = near ? 0 : Math.max(0, Math.min(1, Math.sin(t * 0.31 + seed) * 3));
          const look = near ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(me.x - g.x, me.z - g.z) - g.ry), Math.cos(Math.atan2(me.x - g.x, me.z - g.z) - g.ry)))) : Math.sin(t * 0.4 + seed * 2) * 0.5 * (1 - eat);
          dummy.position.set(g.x, g.y ?? ground(g.x, g.z), g.z); dummy.rotation.set(0, g.ry, 0); dummy.scale.setScalar(g.k ?? 1); dummy.updateMatrix();
          base.copy(dummy.matrix);
          dummy.position.set(0, 0.86 - eat * 0.42, 0.38 + eat * 0.12); dummy.rotation.set(eat * 0.95 + (eat > 0.9 ? Math.sin(t * 7 + seed) * 0.05 : 0), look, 0, 'YXZ'); dummy.scale.setScalar(1); dummy.updateMatrix();
          s.head.setMatrixAt(i, m.multiplyMatrices(base, dummy.matrix));
        });
        s.head.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// 飛魚：藍背銀肚、張開的翅膀。頭朝 +z，長 0.5 公尺左右
export function flyingFish(): BufferGeometry {
  const g = new Geo();
  const ring = (z: number, w: number, h: number): V3[] => [[0, h, z], [w, 0.01, z], [0, -h * 0.8, z], [-w, 0.01, z]];
  const rows = [ring(-0.24, 0.008, 0.012), ring(-0.1, 0.03, 0.036), ring(0.08, 0.042, 0.05), ring(0.2, 0.026, 0.032), ring(0.26, 0.004, 0.006)];
  for (let k = 0; k + 1 < rows.length; k += 1) for (let i = 0; i < 4; i += 1) { const [a, b, c, d] = [rows[k]![i]!, rows[k]![(i + 1) % 4]!, rows[k + 1]![(i + 1) % 4]!, rows[k + 1]![i]!]; g.quad([a, b, c, d], [[0, 0], [1, 0], [1, 1], [0, 1]], [i === 0 || i === 3 ? '#3f74b8' : '#e4eef4'], [1]); }
  const fin = (p: [V3, V3, V3, V3], col: string) => { g.quad(p, [[0, 0], [1, 0], [1, 1], [0, 1]], [col], [1], [0, 1, 0]); g.quad([p[3], p[2], p[1], p[0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [col], [0.9], [0, 1, 0]); };
  for (const s of [-1, 1]) { fin([[s * 0.03, 0.02, 0.12], [s * 0.34, 0.09, 0.0], [s * 0.3, 0.07, -0.1], [s * 0.03, 0.015, 0.02]], '#9cc6e8'); fin([[s * 0.02, 0.0, -0.08], [s * 0.14, 0.02, -0.16], [s * 0.11, 0.015, -0.2], [s * 0.02, 0.0, -0.13]], '#b8d8ee'); }
  fin([[0, 0.0, -0.22], [0.0, 0.1, -0.34], [0.0, 0.05, -0.3], [0, -0.1, -0.36]], '#6f9cc8');
  return g.build();
}
// 珠光鳳蝶：黑色的前翅、金黃色的後翅（換個角度會閃藍綠光）。翅膀在顯示卡上拍
export function butterflies(kit: Kit, n: number): { mesh: InstancedMesh; dim: { value: number } } {
  const [pos, uv, wing, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const s of [-1, 1]) { const b = pos.length / 3; for (const [x, z] of [[0, -0.17], [0.26, -0.17], [0.26, 0.17], [0, 0.17]] as const) { pos.push(x * s, 0, z); uv.push(x / 0.26, (z + 0.17) / 0.34); wing.push(s); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('aWing', new Float32BufferAttribute(wing, 1));
  g.setIndex(idx);
  const dim = { value: 1 };
  const mat = kit.keep(new ShaderMaterial({
    side: DoubleSide, uniforms: { uTime: kit.time, uDim: dim },
    vertexShader: `uniform float uTime; attribute float aWing; varying vec2 vP; varying float vA;
      void main(){ vP = uv; float id = instanceMatrix[3].x * .3 + float(gl_InstanceID) * 2.3; float beat = sin(uTime * 9. + id) * .5 + .5; float glide = smoothstep(-.2, .5, sin(uTime * .7 + id));
        float a = mix(.15, mix(-.35, 1.25, beat), glide); vA = a;
        vec3 p = vec3(aWing * abs(position.x) * cos(a), abs(position.x) * sin(a), position.z);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uDim; varying vec2 vP; varying float vA;
      void main(){ vec2 q = (floor(vP * vec2(13., 17.)) + .5) / vec2(13., 17.);
        // 前翅（上半）尖尖長長，後翅（下半）圓圓的
        float fore = step(length((q - vec2(.1, .62)) / vec2(.92, .36 + .1 * q.x)), 1.);
        float hind = step(length((q - vec2(.2, .3)) / vec2(.56, .32)), 1.);
        if (fore + hind < .5) discard;
        vec3 black = vec3(.07, .06, .07), gold = mix(vec3(1., .76, .12), vec3(.35, .95, .75), smoothstep(.5, 1.2, vA) * .7);
        vec3 c = black;
        if (hind > .5 && q.y < .46 && length((q - vec2(.2, .3)) / vec2(.44, .23)) < 1.) c = gold;
        else if (fore > .5 && fract(q.x * 3.2 + q.y * 2.) < .16) c = vec3(.34, .34, .36);
        gl_FragColor = vec4(c * uDim, 1.); }`,
  }));
  const mesh = kit.keep(new InstancedMesh(g, mat, n));
  mesh.frustumCulled = false;
  mesh.userData.moves = true;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  kit.scene.add(mesh);
  return { mesh, dim };
}
// 蘭嶼角鴞：晚上停在柱子上，圓圓的黃眼睛
export function owl(): { body: BufferGeometry; eyes: BufferGeometry } {
  const g = mergeGeometries([
    fluff(0.115, 0.15, 0.1, 3, 30, 0.08, '#5a3e2a', '#9a7450').translate(0, 0.15, 0), fluff(0.105, 0.095, 0.095, 3, 26, 0.07, '#6a4a32', '#a88058').translate(0, 0.33, 0.01),
    (() => { const q = new Geo(); for (const s of [-1, 1]) { lbar(q, [s * 0.055, 0.39, 0], [s * 0.095, 0.48, -0.01], 0.022, '#6a4a32', 4); q.cyl(s * 0.04, 0, 0.05, 0.02, 0.02, 0.03, 5, '#c8a868'); } q.box(0, 0.315, 0.108, 0.026, 0.04, 0.03, { color: '#4a4038' }); const b = q.build().toNonIndexed(); b.deleteAttribute('uv'); return b; })(),
  ]);
  const e = new Geo();
  for (const s of [-1, 1]) { e.box(s * 0.046, 0.345, 0.092, 0.056, 0.056, 0.02, { color: '#ffd23c' }); e.box(s * 0.046, 0.345, 0.104, 0.024, 0.03, 0.004, { color: '#100c0a' }); }
  return { body: g, eyes: e.build() };
}

// ── 火：營火、火把。一直朝著鏡頭的一片，火舌一格一格往上竄 ──
export function flames(kit: Kit, n: number): { mesh: Mesh; set: (i: number, x: number, y: number, z: number, size: number) => void; done: () => void } {
  const g = kit.keep(new BufferGeometry());
  const [pos, uv, at, idx] = [new Float32Array(n * 12), new Float32Array(n * 8), new Float32Array(n * 16), [] as number[]];
  for (let i = 0; i < n; i += 1) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const a = new Float32BufferAttribute(at, 4);
  a.setUsage(DynamicDrawUsage);
  g.setAttribute('aAt', a);
  g.setIndex(idx);
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uTime: kit.time },
    vertexShader: `attribute vec4 aAt; varying vec2 vP; varying float vS;
      void main(){ vP = uv; vS = aAt.x * 1.7 + aAt.z; vec3 d = cameraPosition - aAt.xyz; vec2 r = normalize(vec2(d.z, -d.x)); vec3 p = aAt.xyz + vec3(r.x, 0., r.y) * (uv.x - .5) * aAt.w + vec3(0., (uv.y - .12) * aAt.w * 1.5, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vP; varying float vS;
      ${SURF}
      void main(){ vec2 q = (floor(vP * vec2(18., 27.)) + .5) / vec2(18., 27.);
        float n = sNoise(vec2(q.x * 5. + vS, q.y * 4. - uTime * 3.4)) * .65 + sNoise(vec2(q.x * 11. - vS, q.y * 9. - uTime * 6.)) * .35;
        float x = abs(q.x - .5 + (n - .5) * .3 * q.y) * 2.;
        float shape = (1. - x / (.86 * pow(max(0., 1. - q.y), .62) + .001)) + (n - .5) * .9 * (.3 + q.y);
        float base = smoothstep(.0, .1, q.y);
        float k = clamp(shape, 0., 1.) * base;
        vec3 c = mix(vec3(.9, .16, .03), vec3(2.2, 1.1, .22), smoothstep(.2, .55, k)); c = mix(c, vec3(3., 2.5, 1.4), smoothstep(.6, .95, k));
        // 外面一圈光
        float halo = pow(max(0., 1. - length((vP - vec2(.5, .3)) / vec2(.5, .5))), 2.) * .3;
        gl_FragColor = vec4(c * step(.12, k) + vec3(1., .42, .1) * halo, 1.); }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.userData.ghost = true;
  mesh.renderOrder = 6;
  kit.scene.add(mesh);
  return {
    mesh,
    set(i, x, y, z, size) { for (let k = 0; k < 4; k += 1) a.setXYZW(i * 4 + k, x, y, z, size); },
    done() { a.needsUpdate = true; },
  };
}
// ── 水上的倒影：每盞火往鏡頭這邊拉一條碎碎的光 ──
export function reflections(kit: Kit, n: number, y: number): { mesh: Mesh; set: (i: number, x: number, z: number, power: number) => void; done: () => void } {
  const g = kit.keep(new BufferGeometry());
  const [uv, at, idx] = [new Float32Array(n * 8), new Float32Array(n * 12), [] as number[]];
  for (let i = 0; i < n; i += 1) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 12), 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  const a = new Float32BufferAttribute(at, 3);
  a.setUsage(DynamicDrawUsage);
  g.setAttribute('aAt', a);
  g.setIndex(idx);
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: kit.time },
    vertexShader: `attribute vec3 aAt; varying vec2 vP; varying vec3 vK;
      void main(){ vP = uv; vec2 d = cameraPosition.xz - aAt.xy; float far = length(d); d /= max(far, .01); float len = min(far * .62, 22.);
        vec2 p = aAt.xy + d * (uv.y * len - .6) + vec2(d.y, -d.x) * (uv.x - .5) * (1.1 + uv.y * 2.);
        vK = vec3(len, aAt.z, aAt.x); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, ${y.toFixed(2)}, p.y, 1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vP; varying vec3 vK;
      ${SURF}
      void main(){ float row = floor(vP.y * vK.x * 3.2); float t = floor(uTime * 5.);
        float w = .25 + .75 * sHash(vec2(row, t + floor(vK.z)));
        float x = abs(vP.x - .5 + (sHash(vec2(row + 7., t)) - .5) * .34) * 2.;
        float k = step(x, w * .72) * step(.34, sHash(vec2(row + 3., t * .5))) * pow(1. - vP.y, 1.5) * vK.y;
        gl_FragColor = vec4(vec3(1.5, .72, .24) * k, 1.); }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.userData.ghost = true;
  mesh.renderOrder = 4;
  kit.scene.add(mesh);
  return {
    mesh,
    set(i, x, z, power) { for (let k = 0; k < 4; k += 1) a.setXYZ(i * 4 + k, x, z, power); },
    done() { a.needsUpdate = true; },
  };
}
// 遠遠的船上的人：幾個方塊就好（晚上點火把的船用）
export function sailor(g: Geo, z: number, shirt: string): void {
  g.box(0, 0.72, z, 0.36, 0.46, 0.24, { color: shirt, ao: 0.8 });
  g.box(0, 1.09, z, 0.27, 0.28, 0.27, { color: '#c98f64' });
  g.box(0, 1.23, z - 0.02, 0.3, 0.1, 0.3, { color: '#231c1a' });
  for (const s of [-1, 1]) lbar(g, [s * 0.18, 0.86, z], [s * 0.3, 0.66, z - 0.32], 0.05, '#c98f64', 5);
  g.box(0, 0.5, z - 0.22, 0.32, 0.15, 0.4, { color: '#3a4458' });
}
