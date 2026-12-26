// 馬祖北海坑道的造型：花崗岩崖壁和「井」字坑道、坑道裡會倒映燈光的水、晚上會發光的海（藍眼淚）、閩東石頭屋、天后宮、媽祖巨神像、海堤、獨木舟。
import { BufferGeometry, Color, Euler, Float32BufferAttribute, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector2, Vector3, Vector4, type MeshLambertMaterial, type Texture } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Lamp, type Plants } from '../build';
import type { CanalSky } from '../canal';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { boreEdge, rough, type Bore, type Rock, type RockLight } from '../marble';
import { noise, smooth } from '../path';
import { SURF, laceTexture } from '../surf';
import { cutout, paint, pick, tile } from '../textures';
import {
  DECK, DECK_RIGHT, DOCK, HALLS, HALL_A, HALL_B, HALL_C1, HALL_C2, ISLET, LENGTH, S, SEA_Y, SLOGAN, STATUE, TEMPLE, ZN, ZS, deckLeft, frameAt, halfWidth, heightAt, inHall, inland, landAt, nearest, ridge, toWorld, village, type Hall,
} from './beihaiPath';

export type V3 = [number, number, number];
type Rand = () => number;
type Solid = { x: number; z: number; r: number }[];
const UV: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const STONES = ['#b8ae9c', '#a99f8c', '#c4bba9', '#b3a78f', '#c9b98f', '#9d9483'];
const [TILE, TILE_DARK, IRON, WOOD, WOOD_DARK] = ['#c0523a', '#86321f', '#3a3d42', '#9a6a42', '#5a3e26'];

// ═══ 貼圖 ═══
// 崖壁：灰色花崗岩，一塊塊的節理、鐵鏽色的水痕（跟大理石同一個大小：44 × 22 公尺）
export const graniteTexture = (): Texture => tile(paint(1024, 512, (c, r) => {
  px(c, '#a8a194', 0, 0, 1024, 512);
  const tones = ['#b4ada0', '#a29b8e', '#bdb6a9', '#989184', '#aea698', '#c2bbae', '#a59a86'];
  const wrap = (color: string, x: number, y: number, w: number, h: number) => { for (const dx of [0, -1024]) for (const dy of [0, -512]) px(c, color, x + dx, y + dy, w, h); };
  for (let i = 0; i < 620; i += 1) {
    const [x, y] = [Math.floor(r() * 1024), Math.floor(r() * 512)];
    const [w, h] = [14 + Math.floor(r() * 52), 8 + Math.floor(r() * 24)];
    wrap(pick(tones, r()), x, y, w, h);
    wrap('#d2ccc0', x, y, w, 1);
    wrap('#7a7468', x, y + h, w, 1);
    if (r() < 0.6) wrap('#857f73', x + w, y, 1, h);
  }
  // 鏽色、深色的水痕
  for (let i = 0; i < 90; i += 1) {
    let x = Math.floor(r() * 1024);
    const y = Math.floor(r() * 512);
    const color = r() < 0.4 ? 'rgba(168,118,70,0.24)' : 'rgba(70,66,62,0.22)';
    for (let k = 0; k < 20 + r() * 80; k += 1) { wrap(color, (x + 1024) % 1024, (y + k) % 512, 2 + Math.floor(r() * 3), 1); if (r() < 0.2) x += r() < 0.5 ? 1 : -1; }
  }
  // 花崗岩的顆粒
  for (let i = 0; i < 15000; i += 1) px(c, pick(['#efeae0', '#6f6a62', '#d8d2c6', '#8d877b', '#c9a98a'], r()), Math.floor(r() * 1024), Math.floor(r() * 512));
  // 斜斜的裂縫
  for (let i = 0; i < 40; i += 1) {
    let [x, y] = [r() * 1024, r() * 512];
    const lean = (r() - 0.5) * 1.4;
    for (let k = 0; k < 24 + r() * 80; k += 1) { px(c, '#5f5a52', Math.floor(x + 1024) % 1024, Math.floor(y) % 512); x += lean + (r() - 0.5); y += 1; }
  }
}, 820));
// 石頭屋的亂石牆（一張圖 3 公尺）
export const rubbleTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f685c', 0, 0, 128, 128);
  let y = 0;
  for (const rh of [13, 11, 15, 12, 14, 10, 13, 12, 15, 13]) {
    let x = Math.floor(r() * 12) - 12;
    while (x < 128) {
      const bw = 13 + Math.floor(r() * 18);
      const tone = pick(STONES, r());
      const [t, b] = [Math.floor(r() * 2), 1 + Math.floor(r() * 2)];
      px(c, tone, x, y + t, bw - 2, rh - t - b);
      px(c, 'rgba(255,255,255,0.28)', x + 1, y + t, bw - 4, 1);
      px(c, 'rgba(0,0,0,0.16)', x, y + rh - b - 1, bw - 2, 1);
      for (let k = 0; k < bw * 0.5; k += 1) px(c, r() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.13)', x + 1 + Math.floor(r() * (bw - 3)), y + t + 1 + Math.floor(r() * (rh - 4)));
      x += bw;
    }
    y += rh;
  }
}, 900));
// 整齊的條石（海堤、台基、拱圈；一張圖 2 公尺）
export const ashlarTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#e2ddd2', 0, 0, 64, 64);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#d4cec2', '#efebe2', '#c9c3b6', '#f6f3ec', '#bab3a5'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let k = 0; k < 4; k += 1) { px(c, '#a49d8e', 0, k * 16, 64, 1); px(c, '#f7f4ed', 0, k * 16 + 1, 64, 1); for (const x of k % 2 ? [10, 42] : [26, 58]) px(c, '#a49d8e', x, k * 16, 1, 16); }
}, 51));
// 石板路（一張圖 4 公尺）
export const flagTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#8f887b', 0, 0, 128, 128);
  let y = 0;
  for (const rh of [22, 18, 24, 20, 23, 21]) {
    let x = -Math.floor(r() * 26);
    const first = x;
    while (x < 128 + first) {
      const bw = Math.min(24 + Math.floor(r() * 22), 128 + first - x);
      const tone = pick(['#d6cfc1', '#c9c1b2', '#e0dacd', '#cfc5b2', '#beb7a9'], r());
      for (const dx of [0, 128]) { px(c, tone, x + dx, y, bw - 2, rh - 2); px(c, 'rgba(255,255,255,0.35)', x + dx, y, bw - 2, 1); px(c, 'rgba(0,0,0,0.12)', x + dx, y + rh - 3, bw - 2, 1); }
      x += bw;
    }
    y += rh;
  }
  for (let i = 0; i < 1500; i += 1) px(c, r() < 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(70,60,50,0.17)', Math.floor(r() * 128), Math.floor(r() * 128));
}, 33));
// 紅瓦：一排排的筒瓦
export const roofTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  px(c, '#e8dcd6', 0, 0, 32, 32);
  for (let x = 0; x < 32; x += 8) { px(c, '#8f7d76', x, 0, 1, 32); px(c, '#b8a69e', x + 1, 0, 1, 32); px(c, '#ffffff', x + 4, 0, 2, 32); px(c, '#c4b2aa', x + 7, 0, 1, 32); }
  for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 1) { px(c, 'rgba(80,40,30,0.4)', x, (y + ((x >> 3) % 2) * 2) % 32); if (r() < 0.1) px(c, 'rgba(255,255,255,0.35)', x, y + 3); }
}, 17));
// 山坡：草、露出來的石頭
export const hillTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#7f9450', 0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#728746', '#67803f'], ['#93a55c', '#a3ad66'], ['#889a50', '#7a9048'], ['#a59f62', '#969256']], r());
    for (let k = 0; k < 60; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 12 + 128) % 128, Math.floor(y + (r() + r() - 1) * 9 + 128) % 128, 1, 2);
  }
  for (let i = 0; i < 22; i += 1) { const [x, y] = [Math.floor(r() * 124), Math.floor(r() * 124)]; px(c, '#a49d8e', x, y, 3, 2); px(c, '#c2bbae', x, y, 2, 1); }
}, 61));
// 院子、礁石坡：碎石和沙
export const gritTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#b3aa98', 0, 0, 128, 128);
  for (let i = 0; i < 2300; i += 1) px(c, pick(['#a59c8a', '#c4bcab', '#978e7d', '#d2cbbb', '#ada28c'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 3), 1);
}, 62));

const SIGNS = { cave: [0, 0, 320, 88], noodle: [328, 0, 160, 54], pastry: [328, 60, 160, 54], slogan: [0, 96, 360, 108], temple: [368, 120, 132, 44], kayak: [368, 170, 132, 40] } as const;
export type SignName = keyof typeof SIGNS;
export const signTexture = (): Texture => cutout(paint(512, 256, (c) => {
  const serif = '"Noto Serif TC", "Songti TC", serif';
  const sans = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const word = (t: string, x: number, y: number, size: number, color: string, font: string) => { c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${size}px ${font}`; c.fillText(t, x, y); };
  px(c, '#c9c2b2', 0, 0, 320, 88); px(c, '#ece6d8', 4, 4, 312, 78);
  [...'北海坑道'].forEach((t, i) => word(t, 46 + i * 76, 45, 66, '#b8281e', serif));
  for (const [y, t, color] of [[0, '魚麵', '#1f5fa8'], [60, '芙蓉酥', '#a8382a']] as const) { px(c, color, 328, y, 160, 54); px(c, '#f4efe2', 331, y + 6, 154, 45); word(t, 408, y + 29, 38, color, sans); }
  px(c, '#9a968c', 0, 96, 360, 108); px(c, '#f6f4ee', 4, 100, 352, 98);
  [...'枕戈待旦'].forEach((t, i) => word(t, 48 + i * 88, 151, 76, '#c8281e', serif));
  px(c, '#e8c060', 368, 120, 132, 44); px(c, '#1f3a6a', 371, 123, 126, 38); word('天后宮', 434, 143, 32, '#f2d27a', serif);
  px(c, WOOD_DARK, 368, 170, 132, 40); px(c, '#8a5f3c', 371, 173, 126, 34); word('獨木舟', 434, 191, 28, '#fdf6e4', sans);
}, 1));
export function sign(g: Geo, name: SignName, x: number, y: number, z: number, w: number): void {
  const [sx, sy, sw, sh] = SIGNS[name];
  const h = (w * sh) / sw;
  const [u0, u1, v0, v1] = [sx / 512, (sx + sw) / 512, 1 - (sy + sh) / 256, 1 - sy / 256];
  g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
}
// 窗、門：左半是平常的樣子，另一張是晚上亮的地方（同一個位置）
const PANES = { red: [0, 0, 40, 46], blue: [44, 0, 40, 46], door: [88, 0, 64, 92], hall: [156, 0, 96, 112], goods: [0, 50, 84, 62] } as const;
type PaneName = keyof typeof PANES;
export const paneTextures = (): [Texture, Texture] => {
  const draw = (glow: boolean) => cutout(paint(256, 128, (c, r) => {
    px(c, glow ? '#000000' : '#6a4a2e', 0, 0, 256, 128);
    for (const [x0, frame] of [[0, '#a8382a'], [44, '#3a6a9a']] as const) {
      if (!glow) px(c, frame, x0, 0, 40, 46);
      for (const [x, y] of [[4, 4], [22, 4], [4, 25], [22, 25]] as const) { px(c, glow ? '#ffc070' : '#2f3a48', x0 + x, y, 14, 17); if (glow) px(c, '#ffe2a8', x0 + x + 3, y + 3, 8, 8); else px(c, '#5a6c80', x0 + x + 1, y + 1, 5, 4); }
    }
    if (!glow) {
      // 木板門、兩邊的春聯、門楣
      px(c, '#6a4a2e', 88, 0, 64, 92);
      for (let k = 0; k < 6; k += 1) { px(c, k % 2 ? '#7a5636' : '#70502f', 101 + k * 6.4, 14, 6, 78); px(c, '#4a3220', 101 + k * 6.4, 14, 1, 78); }
      px(c, '#2e2018', 119, 14, 2, 78); px(c, '#d8b060', 115, 52, 2, 4); px(c, '#d8b060', 123, 52, 2, 4);
      for (const x of [90, 142]) { px(c, '#c83a2a', x, 16, 8, 60); for (let k = 0; k < 5; k += 1) px(c, '#3a1410', x + 2, 20 + k * 11, 4, 6); }
      px(c, '#c83a2a', 104, 3, 32, 8); for (let k = 0; k < 4; k += 1) px(c, '#3a1410', 107 + k * 7, 5, 4, 4);
      // 廟的中門：紅門、金色門釘、門神
      px(c, '#2a1a14', 156, 0, 96, 112); px(c, '#9a2a1e', 159, 3, 90, 109); px(c, '#2a1a14', 203, 3, 2, 109);
      for (let y = 10; y < 108; y += 10) for (let x = 164; x < 246; x += 8) if (Math.abs(x - 182) > 13 && Math.abs(x - 225) > 13) px(c, '#e2b14a', x, y, 2, 2);
      for (const x of [172, 215]) { px(c, '#f0c8a0', x + 6, 26, 9, 9); px(c, '#e2b14a', x + 4, 19, 13, 8); px(c, '#2f6a8a', x, 35, 21, 40); px(c, '#c83a2a', x + 3, 48, 15, 14); px(c, '#e2b14a', x + 2, 44, 17, 3); px(c, '#2a1a14', x + 3, 75, 5, 14); px(c, '#2a1a14', x + 13, 75, 5, 14); }
      // 店裡的架子
      px(c, '#7a5230', 0, 50, 84, 62);
      for (const y of [68, 88, 108]) px(c, '#4a3220', 0, y, 84, 3);
      for (let x = 3; x < 80; x += 9) for (const y of [68, 88, 108]) { const h = 6 + Math.floor(r() * 7); px(c, pick(['#e8dcc0', '#c86a3a', '#d8a84a', '#8a5a3a', '#f0e8d8', '#6f9a8a'], r()), x, y - h, 6, h); }
    } else { px(c, '#5a3416', 0, 50, 84, 62); px(c, '#3a1c0c', 159, 3, 90, 109); }
  }, 7));
  return [draw(false), draw(true)];
};
const paneOn = (g: Geo, name: PaneName, x: number, y: number, z: number, w: number, h: number, ry = 0) => {
  const [sx, sy, sw, sh] = PANES[name];
  const [u0, u1, v0, v1] = [sx / 256, (sx + sw) / 256, 1 - (sy + sh) / 128, 1 - sy / 128];
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const p = (a: number, b: number): V3 => [x + a * c, y + b, z - a * s];
  g.quad([p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
};

// ═══ 收集網格 ═══
export class Parts {
  rubble = new Geo(1 / 3);
  ashlar = new Geo(0.5);
  flag = new Geo(0.25);
  roof = new Geo(1);
  wood = new Geo(1.2);
  plain = new Geo();
  sign = new Geo();
  pane = new Geo();
  lamp = new Geo();
  private all = [this.rubble, this.ashlar, this.flag, this.roof, this.wood, this.plain, this.sign, this.pane, this.lamp];
  x = 0; y = 0; z = 0; ry = 0;
  at(x: number, y: number, z: number, ry = 0): this { Object.assign(this, { x, y, z, ry }); for (const g of this.all) g.at(x, y, z, ry); return this; }
  // 站到路上：+z 朝起點、+x 是路的右邊；turn 再轉（π/2＝面向右邊）
  on(s: number, lat: number, turn = 0, y = heightAt(s)): this { const q = toWorld(s, lat); const f = frameAt(s); return this.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn); }
  world(x: number, y: number, z: number): V3 { const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)]; return [this.x + x * c + z * s, this.y + y, this.z - x * s + z * c]; }
}
// 圓圓的東西：頂點共用、算平滑的法線（神像、船身、蓮花座）
export class Soft {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  // rows 圈、每圈 n 點；at 給位置，color 給顏色
  tube(rows: number, n: number, at: (j: number, a: number) => V3, color: (j: number, a: number) => string, cap: readonly [boolean, boolean] = [true, true]): void {
    const base = this.pos.length / 3;
    const c = new Color();
    for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2; this.pos.push(...at(j, a)); c.set(color(j, a)); this.col.push(c.r, c.g, c.b); }
    for (let j = 0; j + 1 < rows; j += 1) for (let i = 0; i < n; i += 1) { const [a, b] = [base + j * n + i, base + j * n + ((i + 1) % n)]; this.idx.push(a, b, b + n, a, b + n, a + n); }
    [0, rows - 1].forEach((j, k) => {
      if (!cap[k]) return;
      const m = this.pos.length / 3;
      const p = [0, 0, 0];
      for (let i = 0; i < n; i += 1) for (const e of [0, 1, 2]) p[e]! += this.pos[(base + j * n + i) * 3 + e]! / n;
      this.pos.push(...p); c.set(color(j, 0)); this.col.push(c.r, c.g, c.b);
      for (let i = 0; i < n; i += 1) { const [a, b] = [base + j * n + i, base + j * n + ((i + 1) % n)]; if (k) this.idx.push(a, b, m); else this.idx.push(b, a, m); }
    });
  }
  // 一圈一圈疊起來：[高度, 半寬, 半深, 往前多少]
  stack(rings: readonly (readonly [number, number, number, number?])[], n: number, color: string, x = 0, fold = 0, folds = 14): void {
    this.tube(rings.length, n, (j, a) => { const [y, rx, rz, dz = 0] = rings[j]!; const k = 1 + fold * Math.cos(a * folds) * (1 - j / rings.length); return [x + Math.sin(a) * rx * k, y, dz + Math.cos(a) * rz * k]; }, () => color);
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: string, n = 16): void {
    const m = Math.ceil(n / 2) + 1;
    this.tube(m, n, (j, a) => { const b = ((j + 0.02) / (m - 0.96) - 0.5) * Math.PI; return [x + Math.sin(a) * Math.cos(b) * rx, y + Math.sin(b) * ry, z + Math.cos(a) * Math.cos(b) * rz]; }, () => color);
  }
  rod(a: V3, b: V3, r0: number, r1: number, color: string, n = 10): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const u = new Vector3(0, 1, 0).cross(d);
    if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
    u.normalize();
    const w = d.clone().normalize().cross(u);
    this.tube(2, n, (j, t) => { const [p, r] = j ? [b, r1] : [a, r0]; const [c, s] = [Math.cos(t) * r, Math.sin(t) * r]; return [p[0] + w.x * c + u.x * s, p[1] + w.y * c + u.y * s, p[2] + w.z * c + u.z * s]; }, () => color);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}
// 沿著路鋪一條（世界座標）
function strip(g: Geo, s0: number, s1: number, l0: (s: number) => number, l1: (s: number) => number, up: number, color: string, k: number, shade: (s: number) => number = () => 1, m = 4): void {
  const n = Math.max(1, Math.ceil((s1 - s0) / 0.7));
  const p = (s: number, t: number): V3 => { const q = toWorld(s, l0(s) + (l1(s) - l0(s)) * t); return [q.x, heightAt(s) + up, q.z]; };
  const u = (s: number, t: number): [number, number] => [(l0(s) + (l1(s) - l0(s)) * t) * k, s * k];
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    for (let j = 0; j < m; j += 1) { const [t0, t1] = [j / m, (j + 1) / m]; g.quad([p(a, t0), p(a, t1), p(b, t1), p(b, t0)], [u(a, t0), u(a, t1), u(b, t1), u(b, t0)], [color], [shade(a), shade(a), shade(b), shade(b)], [0, 1, 0], true); }
  }
}
// 沿著路的一道直牆：lat 那條線，從 y0 到 y1；side 是面朝哪邊（1 右、-1 左）
function curtain(g: Geo, s0: number, s1: number, lat: (s: number) => number, y0: number, y1: (s: number) => number, side: 1 | -1, color: string, k: number): void {
  const n = Math.ceil((s1 - s0) / 0.8);
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    const [p, q] = [toWorld(a, lat(a)), toWorld(b, lat(b))];
    const [A, B, C, D]: V3[] = [[p.x, y0, p.z], [q.x, y0, q.z], [q.x, y1(b), q.z], [p.x, y1(a), p.z]];
    const [ua, ub]: [[number, number], [number, number]] = [[a * k, y0 * k], [b * k, y1(b) * k]];
    const uv: [number, number][] = [[ua[0], ua[1]], [ub[0], ua[1]], [ub[0], ub[1]], [ua[0], ub[1]]];
    if (side > 0) g.quad([A!, B!, C!, D!], uv, [color], [0.6, 0.6, 1, 1], undefined, true);
    else g.quad([B!, A!, D!, C!], [uv[1]!, uv[0]!, uv[3]!, uv[2]!], [color], [0.6, 0.6, 1, 1], undefined, true);
  }
}

// ═══ 燈 ═══
// c：燈光的顏色（不寫就是暖黃）；day：白天也亮（坑道裡）；tear：藍眼淚照上來的光
export interface Glow extends Lamp { c?: Color; day?: boolean; tear?: boolean }
export const CAVE_LAMPS: V3[] = [
  ...[-9.4, -17.6, -26.4, -39.8, -46.6].map((z): V3 => [2.72, 2.35, z]),
  ...[-22, -42.6].map((z): V3 => [-8.95, 2.1, z]),
  [9.6, 1.9, HALL_C2.c - 2.5], [-15.5, 2, HALL_C2.c - 2.6], [-24.5, 2.2, HALL_C2.c - 2.7],
  [-17.4, 1.9, HALL_C1.c - 2.5], [-10.8, 2, HALL_C1.c - 2.5], [-27.8, 1.9, -20],
];
export const caveLights = (): RockLight[] => CAVE_LAMPS.map(([x, y, z]) => ({ x: x - Math.sign(x + 3) * 0.35, y, z, r: 7.4, color: '#ffbd78', k: 2.5 }));

// ═══ 岩石 ═══
const boreOf = (h: Hall, pad = 0): Bore => ({ from: 0, to: 0, half: h.half + pad, spring: h.spring, top: h.top + pad });
// 坑道的洞壁：只往外挖，一鑿一鑿的；碰到另一條坑道的地方開洞
function hall(rock: Rock, h: Hall, ends: readonly [boolean, boolean]): void {
  const len = Math.abs(h.to - h.from);
  const [n, m] = [Math.round(len / 0.55), Math.round((h.spring * 2 + h.half * 3) / 0.62)];
  const b = boreOf(h);
  rock.sheet(n, m, (i, j) => {
    const run = h.from + ((h.to - h.from) * i) / n;
    const e = boreEdge(b, j / m);
    // 往 -z 走右手邊是 +x；往 +x 走右手邊是 +z
    const p: V3 = h.axis === 'z' ? [h.c + e.lat, h.y0 + e.y, run] : [run, h.y0 + e.y, h.c + e.lat];
    const [a, z] = [Math.abs(run - h.from), Math.abs(h.to - run)];
    const near = Math.min(a, z);
    const wild = smooth(0, 2.4, near);
    const cut = wild * (0.1 + Math.max(0, 0.36 + rough(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3) * 0.95));
    const out: V3 = h.axis === 'z' ? [p[0] + e.nl * cut, p[1] + e.ny * cut, p[2]] : [p[0], p[1] + e.ny * cut, p[2] + e.nl * cut];
    const k = 0.24 + 0.6 * Math.max(ends[0] ? Math.exp(-a * 0.38) : 0, ends[1] ? Math.exp(-z * 0.34) : 0) - 0.08 * smooth(3, 7, e.y);
    const wet = 0.6 + 0.4 * smooth(SEA_Y + 0.05, SEA_Y + 0.55, p[1]);
    return { p: out, uv: [run, e.run], amp: 0, tint: [k * wet, k * wet * 0.98, k * wet * 0.95] };
  }, { skip: (x, y, z) => HALLS.some((o) => o !== h && inHall(o, x, y, z, -0.35)) });
}
// 坑道盡頭：封起來的岩壁
function plug(rock: Rock, h: Hall, at: number, flip: boolean): void {
  rock.sheet(12, 12, (i, j) => {
    const lat = (i / 12 - 0.5) * 2 * (h.half + 0.9);
    const y = h.y0 + (j / 12) * (h.top + 0.8);
    return { p: h.axis === 'z' ? [h.c + lat, y, at] : [at, y, h.c + lat], uv: [lat, y], amp: 0.5, tint: [0.2, 0.19, 0.18] };
  }, { flip });
}
export function caves(rock: Rock): void {
  hall(rock, HALL_A, [true, true]);
  hall(rock, HALL_B, [false, true]);
  hall(rock, HALL_C1, [false, false]);
  hall(rock, HALL_C2, [false, false]);
  plug(rock, HALL_B, HALL_B.from, false);
  plug(rock, HALL_C1, HALL_C1.from, false);
  plug(rock, HALL_C2, HALL_C2.from, false);
  plug(rock, HALL_C2, HALL_C2.to, true);
}
// 崖壁：一大片直的花崗岩，頂上往後彎、蓋住山坡的邊；坑道口挖開
export function cliffs(rock: Rock): void {
  const face = (x0: number, x1: number, z0: number, dir: 1 | -1, holes: readonly Hall[], foot: number) => {
    const nu = Math.round((x1 - x0) / 0.5);
    const [nv, cap] = [20, 6];
    rock.sheet(nu, nv + cap, (i, j) => {
      const x = x0 + ((x1 - x0) * i) / nu;
      const top = ridge(x, z0 - dir * 2.4) - 0.1;
      const base = dir > 0 ? village(x, z0 + 0.5) - 0.7 : foot;
      const bulge = noise(x * 0.16 + 3 * dir, 5) * 0.7;
      if (j <= nv) {
        const y = base + ((top - base) * j) / nv;
        // 洞口附近要平，拱圈才貼得住
        const flat = Math.min(1, ...holes.map((h) => smooth(h.half + 0.6, h.half + 3, Math.hypot(x - h.c, Math.max(0, y - h.y0 - h.spring) * 0.9))));
        return { p: [x, y, z0 + dir * ((bulge + 0.5 - (j / nv) * 1.1) * flat)], uv: [x, y], amp: 0.2 + 0.75 * flat, tint: [1, 0.985, 0.95] };
      }
      const k = (j - nv) / cap;
      const z = z0 - dir * (0.6 + k * 3.4);
      return { p: [x, k > 0.9 ? landAt(x, z) - 0.25 : Math.max(top, landAt(x, z)) + 0.18 * (1 - k), z], uv: [x, top + k * 3.4], amp: 0.3 * (1 - k), tint: [0.98, 0.97, 0.92] };
    }, { flip: dir < 0, green: 0.8, skip: (x, y) => holes.some((h) => inHall({ ...h, from: -99, to: 99 }, x, y, 0, 0.3)) });
  };
  face(-34, 11.5, ZS, 1, [HALL_A], 0);
  face(-38, 16.5, ZN, -1, [HALL_A, HALL_B], SEA_Y - 1);
}
// 拱口一圈條石
export function archRing(g: Geo, h: Hall, z: number, dir: 1 | -1, thick: number, tone: readonly string[], r: Rand): void {
  const b = boreOf(h, 0.02);
  const n = Math.round((h.spring * 2 + h.half * 3.4) / 0.72);
  // 面朝哪邊由 nn 決定，順序反了就倒過來
  const face = (p: [V3, V3, V3, V3], uv: [number, number][], c: string[], s: [number, number, number, number], nn: V3) => {
    const [a, d] = [new Vector3(...p[1]).sub(new Vector3(...p[0])), new Vector3(...p[3]).sub(new Vector3(...p[0]))];
    if (a.cross(d).dot(new Vector3(...nn)) >= 0) g.quad(p, uv, c, s, nn, true);
    else g.quad([p[1], p[0], p[3], p[2]], [uv[1]!, uv[0]!, uv[3]!, uv[2]!], c, [s[1], s[0], s[3], s[2]], nn, true);
  };
  for (let k = 0; k < n; k += 1) {
    const [e0, e1] = [boreEdge(b, k / n), boreEdge(b, (k + 1) / n)];
    const t = thick * (0.92 + r() * 0.16);
    const o = 0.42 + r() * 0.08;
    const P = (e: typeof e0, off: number, zz: number): V3 => [h.c + e.lat + e.nl * off, h.y0 + e.y + e.ny * off, z + zz * dir];
    const color = pick(tone, r());
    const s = 0.9 + r() * 0.14;
    const [f, i] = [o, -0.7];
    face([P(e0, 0, f), P(e1, 0, f), P(e1, t, f), P(e0, t, f)], [[k, 0], [k + 0.36, 0], [k + 0.36, 0.45], [k, 0.45]], [color], [s, s, s, s], [0, 0, dir]);
    face([P(e0, 0, i), P(e1, 0, i), P(e1, 0, f), P(e0, 0, f)], [[k, 0], [k + 0.36, 0], [k + 0.36, 0.5], [k, 0.5]], [color], [0.42 * s, 0.42 * s, 0.66 * s, 0.66 * s], [-e0.nl, -e0.ny, 0]);
    face([P(e0, t, f), P(e1, t, f), P(e1, t, i), P(e0, t, i)], [[k, 0], [k + 0.36, 0], [k + 0.36, 0.5], [k, 0.5]], [color], [0.86 * s, 0.86 * s, 0.86 * s, 0.86 * s], [e0.nl, e0.ny, 0]);
  }
}
// 岸邊、礁島的大石頭
export function boulders(rock: Rock, r: Rand): void {
  const put = (x: number, z: number, k: number, y = SEA_Y) => rock.boulder(x, y + k * 0.22, z, k * (0.9 + r() * 0.5), k * (0.6 + r() * 0.45), k * (0.8 + r() * 0.4), r() * 6, { fine: k > 1.6 ? 1.3 : 0.8, wet: SEA_Y + 0.2, tint: [0.98, 0.96, 0.9], amp: 1.1 });
  // 坑道口外面
  for (const [x, z, k] of [[-11.2, -50.8, 1.5], [-13.6, -51.6, 2.1], [-16.6, -51, 1.4], [-19.2, -51.4, 1.1], [-29.8, -51, 1.7], [-32.4, -52.6, 2.4], [-36, -54, 2.2], [-41, -55.4, 2.8], [-46, -56.6, 3], [-51.5, -57.4, 2.4], [-57, -58.6, 3.2], [-63, -56.4, 2.6], [-70, -52, 3]] as const) put(x, z, k);
  // 礁島：一堆花崗岩，中間最高
  for (const [x, z, k, y] of [[0, 0, 3.2, 0], [-2.6, 0.9, 2.2, 0], [2.7, 0.5, 2.3, 0], [1.1, -2.1, 2.2, 0], [-4.4, 0.1, 1.2, 0], [4.7, 1.2, 1.1, 0], [-1.4, 2.3, 1.2, 0], [0.7, 0.3, 1.9, 2.1], [-1.4, 0.2, 1.4, 1.6]] as const) put(ISLET.x + x, ISLET.z + z, k, SEA_Y + y);
  // 海堤過去的礁石岸
  for (const [x, z] of [[37.4, -57], [40.6, -53.2], [45.5, -47.4], [50, -43.4], [57, -40.4], [65, -39.6], [74, -42.4], [82, -51], [86.4, -63], [87.6, -76], [85.4, -90], [84.6, -101]] as const) { put(x, z, 1.4 + r() * 1.5); put(x + (r() - 0.5) * 5, z - 1.5 - r() * 2, 0.8 + r() * 1.1); }
  // 山坡上露出來的石頭
  for (let i = 0, n = 0; i < 400 && n < 34; i += 1) { const [x, z] = [-34 + r() * 78, 20 - r() * 66]; const q = nearest(x, z); if (q.dist < 10 || (z < ZS && z > ZN && x < 4 && x > -9)) continue; const k = 0.5 + r() * 0.9; rock.boulder(x, landAt(x, z) + k * 0.12, z, k * 1.2, k * 0.75, k, r() * 6, { fine: 0.7 }); n += 1; }
}

// ═══ 地形：近的細、遠的粗；坑道口的上面挖開，由崖壁蓋住 ═══
export function terrainMeshes(mobile: boolean): BufferGeometry[] {
  const FINE = [-39, 51, 33, -62] as const;
  const make = ([X0, X1, Z0, Z1]: readonly [number, number, number, number], step: number, hole: boolean) => {
    const [nx, nz] = [Math.round((X1 - X0) / step), Math.round((Z0 - Z1) / step)];
    const [pos, tint, mix, idx, sea]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
    for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
      const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
      const d = inland(x, z);
      const inner = hole && x > FINE[0] - 2 && x < FINE[1] + 2 && z < FINE[2] + 2 && z > FINE[3] - 2;
      const plaza = x > -11 && x < 5.5 && z > ZS - 0.6 && z < 2.5 ? 0.16 : 0;
      const y = landAt(x, z, d) - (inner ? 0.7 : 0) - plaza;
      pos.push(x, y, z);
      sea.push(d);
      const e = 0.9;
      const steep = Math.hypot(landAt(x + e, z) - landAt(x - e, z), landAt(x, z + e) - landAt(x, z - e)) / (2 * e);
      const w = noise(x * 0.4, z * 0.4) * 0.4;
      const yard = z > ZS && x < 30 ? 1 - smooth(8.5, 10.5, Math.abs(nearest(x, z).lat) + w * 2) : 0;
      mix.push(Math.min(1, Math.max(smooth(0.9, 1.5, steep + w), smooth(4.5, 1.2, d + w * 3), yard * 0.96, z < ZN + 1 && x > -3 ? 1 - smooth(4.6, 6.4, Math.min(nearest(x, z).dist, 4.6 + Math.max(0, Math.abs(x - TEMPLE.x) - 9)) + w * 2) : 0)));
      const k = 0.9 + noise(x * 0.16 + 4, z * 0.16) * 0.15 + noise(x * 0.7, z * 0.7 + 7) * 0.07;
      tint.push(k, k, k * 0.96);
      if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    }
    const keep: number[] = [];
    for (let q = 0; q < idx.length; q += 6) {
      const a = idx[q]!;
      const four = [a, a + 1, a + nx + 1, a + nx + 2];
      if (four.every((v) => sea[v]! < -6)) continue;
      const [x, z] = [pos[a * 3]! + step / 2, pos[a * 3 + 2]! - step / 2];
      if (hole && x > FINE[0] + 3 && x < FINE[1] - 3 && z < FINE[2] - 3 && z > FINE[3] + 3) continue;
      const ys = four.map((v) => pos[v * 3 + 1]!);
      const jump = Math.max(...ys) - Math.min(...ys);
      // 崖壁那兩條線：太陡的不畫
      if (!hole && jump > 1.1 && ((Math.abs(z - ZS + 0.6) < 1.8 && x > -33 && x < 11) || (Math.abs(z - ZN) < 1.6 && x > -37 && x < 16))) continue;
      keep.push(...idx.slice(q, q + 6));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(tint, 3));
    g.setAttribute('aPath', new Float32BufferAttribute(mix, 1));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(keep);
    g.computeVertexNormals();
    return g;
  };
  return [make(FINE, mobile ? 0.95 : 0.75, false), make([-168, 228, 128, -134], 4, true)];
}

// ═══ 海：晚上的浪花是藍眼淚 ═══
export const BOATS = 4;
export function tearUniforms(kit: Kit) {
  return {
    uTime: kit.time, uMe: { value: new Vector2(999, 999) }, uTear: { value: 0 },
    uBoat: { value: Array.from({ length: BOATS }, () => new Vector4(999, 999, 0, 1)) }, uGo: { value: new Array<number>(BOATS).fill(0) },
  };
}
export type Tears = ReturnType<typeof tearUniforms>;
const GLOW = `
uniform vec2 uMe; uniform float uTear; uniform vec4 uBoat[${BOATS}]; uniform float uGo[${BOATS}];
const vec3 TEAR = vec3(.05, .62, 1.5);
const vec3 HOT = vec3(.5, 1.5, 2.1);
float cHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// 船尾拖著的光：兩條往外張開，中間一團一團的
float wakes(vec2 p, float web){
  float g = 0.;
  for (int i = 0; i < ${BOATS}; i++) {
    vec2 q = p - uBoat[i].xy; float back = -dot(q, uBoat[i].zw); float side = abs(dot(q, vec2(uBoat[i].w, -uBoat[i].z)));
    float on = smoothstep(-2.6, -1.4, back) * smoothstep(13., .5, back) * uGo[i];
    float arm = smoothstep(.3, .02, abs(side - .36 - max(0., back) * .2));
    float mid = smoothstep(.75, .0, side) * smoothstep(9., 1., back);
    g += on * (arm * (.35 + .65 * web) + mid * web * .8);
  }
  return g;
}`;
// 泡在水裡的岩石、海堤：晚上貼著水的地方被照成藍的
export function tearLit<T extends MeshLambertMaterial>(m: T, u: Tears, key: string): T {
  const prev = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, { uTear: u.uTear, uTearT: u.uTime, uMeT: u.uMe });
    sh.vertexShader = `varying vec3 vTearW;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTearW = position;');
    sh.fragmentShader = `uniform float uTear, uTearT; uniform vec2 uMeT; varying vec3 vTearW;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      float tk = exp(-max(0., vTearW.y - (${SEA_Y.toFixed(2)})) * 2.9) * (.55 + .45 * sin(vTearW.x * .5 + vTearW.z * .4 - uTearT * .9));
      vec2 tq = vTearW.xz - uMeT;
      outgoingLight += (diffuseColor.rgb + .06) * vec3(.05, .62, 1.3) * uTear * tk * step(vTearW.z, ${(ZN + 0.5).toFixed(1)}) * (.9 + .9 * exp(-dot(tq, tq) / 60.));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `tear-${key}`;
  return m;
}
const color = () => ({ value: new Color() });
export const offShore = (x: number, z: number): number => {
  // 坑道裡面另外畫，只伸進去幾公尺，兩種水才接得起來
  const gap = Math.max(Math.min(x + 11.2, -1.9 - x), Math.min(x + 30.2, -18.8 - x)) * 1.6;
  if (z > ZN - 0.6 && x > -34 && x < 14) return z < ZN + 14 && gap > -1.5 ? gap + 1.6 : -9;
  return Math.min(Math.max(-inland(x, z), z > ZN - 9 ? gap + 1.6 - smooth(ZN - 3, ZN - 9, z) * 9 : -9), Math.max(0.05, Math.hypot(x - ISLET.x, (z - ISLET.z) * 1.35) - ISLET.r * 0.86));
};
// 這一點的浪有幾成：坑道口、這一塊的邊慢慢變平，才接得起來
const SEA_BOX = { x0: -44, x1: 92, z0: -34, z1: -126 } as const;
const seaEdge = (x: number, z: number) => smooth(0, 12, Math.min(x - SEA_BOX.x0, SEA_BOX.x1 - x, SEA_BOX.z0 - z + 4, z - SEA_BOX.z1)) * (1 - (1 - smooth(1, 17, ZN - z)) * smooth(3, -3, x));
// 跟海的 vertexShader 的 lift、surf.ts 的 SURF 同一條算式：船要浮在浪上（數字照顯示卡的精度算，波浪的大小才會一樣）
const fr = Math.fround;
const fract = (v: number) => v - Math.floor(v);
const hash = (x: number, y: number) => { const [a, b] = [fract(fr(x * fr(123.34))), fract(fr(y * fr(456.21)))]; const d = fr(a * (a + 45.32) + b * (b + 45.32)); return fract(fr(fr(a + d) * fr(b + d))); };
const field = (x: number, y: number) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const f = (v: number) => v * v * (3 - 2 * v);
  const [u, v] = [f(x - ix), f(y - iy)];
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), u), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
};
const [PERIOD, SPACING] = [6.4, 9.5];
// off：離船中心多遠（船旁邊的浪頭壓低了）
export function seaLift(x: number, z: number, t: number, off = 0): number {
  const edge = seaEdge(x, z);
  if (edge <= 0) return 0;
  const d = offShore(x, z);
  const c = t / PERIOD + d / SPACING + field(x * 0.045 + 40, z * 0.045 + 40) * 1.7;
  const [n, y] = [Math.floor(c), fract(c)];
  const force = (k: number) => 0.22 + 0.78 * smooth(0.3, 0.74, field(x * 0.06 + (k % 61) * 7.3 + 90, z * 0.06 + (k % 37) * 3.1 + 50));
  const surf = Math.max(0, 1 - y / 0.8) ** 1.7 * force(n) + smooth(0.8, 1, y) * force(n + 1);
  const near = smooth(26, 8, d) * smooth(-2.5, 3, d);
  const swell = 0.11 * Math.sin(x * 0.23 + z * 0.15 + t * 0.8) + 0.08 * Math.sin(-x * 0.13 + z * 0.36 + t * 1.05) + 0.05 * Math.sin(x * 0.55 - z * 0.24 - t * 1.5);
  return (surf * near * 0.5 * (1 - 0.8 * Math.exp((-off * off) / 7)) + swell * (1 - 0.5 * near)) * edge;
}
export function makeSea(kit: Kit, sky: CanalSky, tears: Tears) {
  const { keep, scene, mobile } = kit;
  const u = { ...sky.u, ...tears, uLace: { value: keep(laceTexture()) }, uDeep: color(), uShallow: color(), uCrest: color(), uFoam: color(), uFoamShade: color(), uGlint: { value: new Vector3() } };
  const mat = keep(new ShaderMaterial({
    fog: false, uniforms: u,
    vertexShader: `uniform float uTime; uniform vec4 uBoat[${BOATS}]; attribute float aShore, aEdge; varying vec3 vW; varying float vD, vH; varying vec2 vG;
      ${SURF}
      float calm(vec2 p){ float k = 0.; for (int i = 0; i < ${BOATS}; i++) { vec2 q = p - uBoat[i].xy; k = max(k, exp(-dot(q, q) / 7.)); } return 1. - .8 * k; }
      float lift(vec2 p, float d){
        vec2 w = wave(p, d);
        float surf = pow(max(0., 1. - w.y / .8), 1.7) * force(p, w.x) + smoothstep(.8, 1., w.y) * force(p, w.x + 1.);
        float near = smoothstep(26., 8., d) * smoothstep(-2.5, 3., d);
        float swell = .11 * sin(dot(p, vec2(.23, .15)) + uTime * .8) + .08 * sin(dot(p, vec2(-.13, .36)) + uTime * 1.05) + .05 * sin(dot(p, vec2(.55, -.24)) - uTime * 1.5);
        return (surf * near * .5 * calm(p) + swell * (1. - .5 * near)) * aEdge;
      }
      void main(){
        vec2 p = position.xz; float h = lift(p, aShore);
        vG = vec2(lift(p + vec2(.7, 0.), aShore) - h, lift(p + vec2(0., .7), aShore) - h) / .7;
        vH = h; vD = aShore;
        vec4 w = modelMatrix * vec4(position + vec3(0., h, 0.), 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uLace; uniform vec3 uDeep, uShallow, uCrest, uFoam, uFoamShade, uGlint, cTop, cMid, cHor, cAway, uDisk; varying vec3 vW; varying float vD, vH; varying vec2 vG;
      ${SURF}
      ${GLOW}
      float side(vec2 d){ return dot(normalize(d + 1e-5), normalize(uDisk.xz)) * .5 + .5; }
      vec3 horizon(vec2 d){ return mix(cAway, cHor, smoothstep(.1, 1., side(d))); }
      vec3 airAt(vec3 d){ return mix(mix(horizon(d.xz), cMid, smoothstep(0., .25, d.y)), cTop, smoothstep(.14, .75, d.y)); }
      void main(){
        vec3 v = vW - cameraPosition; float dist = length(v); vec3 dir = v / dist;
        float lod = exp2(max(0., floor(log2(dist / 11.))));
        vec2 cs = vec2(.15) * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        vec2 fs = vec2(.08) * exp2(max(0., floor(log2(dist / 26.))));
        vec2 fp = (floor(vW.xz / fs) + .5) * fs;
        float gust = .4 + .6 * smoothstep(.25, .8, sNoise(p * .05 + uTime * .06));
        vec2 n = vec2(sin(p.x * 1.4 + p.y * .9 + uTime * 1.5) + .7 * sin(p.x * 3.3 - p.y * 2.1 - uTime * 2.3), sin(p.y * 1.7 - uTime * 1.3 + p.x * .6) + .7 * sin(p.y * 3.9 + p.x * 1.9 + uTime * 2.6)) * gust;
        vec3 N = normalize(vec3(-vG.x - n.x * .06, 1., -vG.y - n.y * .06));
        vec3 r = reflect(dir, N); r.y = abs(r.y);
        float fres = .05 + .7 * pow(1. - clamp(dot(-dir, N), 0., 1.), 3.6);
        vec3 body = mix(uShallow, uDeep, smoothstep(.5, 22., vD + sNoise(p * .12) * 9.));
        body *= .9 + .2 * step(.55, cHash(floor(vW.xz / cs) + floor(uTime * .6) * 7.));
        body = mix(body, uCrest, clamp(smoothstep(.1, .6, vH), 0., 1.) * .6);
        vec3 c = mix(body, airAt(r), fres);
        float line = max(0., dot(normalize(v.xz), normalize(uDisk.xz)));
        float road = pow(line, 46.) * .5 + pow(line, 420.) * 1.1;
        float tw = cHash(floor(vW.xz / cs) + mod(floor(uTime * 2.6), 97.) * 13.);
        c += uGlint * road * step(.76 - road * .3, tw);
        c += uGlint * .22 * step(.985, tw) * smoothstep(260., 20., dist);
        // 白沫
        vec2 w = wave(p, vD);
        float zone = smoothstep(12., 5., vD);
        float back = force(p, w.x);
        float amt = zone * max(back * .7 * (1. - smoothstep(0., .62, w.y)), force(p, w.x + 1.) * smoothstep(.88, .97, w.y));
        amt = max(amt, zone * back * smoothstep(.09, .0, w.y));
        amt = max(amt, smoothstep(2.6, .1, vD) * (.3 + .42 * back * (1. - w.y)));
        vec2 slide = vec2(sin(uTime * .21), uTime * .02) * .06;
        float lace = texture2D(uLace, fp * .115 + slide).r;
        float foam = step(1. - amt * .97, lace);
        c = mix(c, mix(uFoamShade, uFoam, clamp(.45 + .5 * amt + vH * .3, 0., 1.)), foam * .92 * (1. - uTear * .75));
        // ── 藍眼淚：浪花、一道一道的浪頭、外面海上一片片的微光、人走過和船划過的地方更亮 ──
        if (uTear > .001) {
          vec2 q = vW.xz - uMe; float close = exp(-dot(q, q) / 200.);
          float fine = texture2D(uLace, vW.xz * .19 - slide * 2.).r;
          float web = smoothstep(.5, .95, fine);
          float soft = smoothstep(1.02 - amt, 1.3 - amt * .9, lace);
          vec3 t = TEAR * (amt * .14 + soft * .8 * amt) + HOT * foam * amt * .5 * smoothstep(.45, .95, lace + amt * .3);
          // 浪頭：離岸遠的也有，細細一條
          float w2 = fract(uTime / 9.5 + vD / 15. + sNoise(p * .03) * 2.2);
          float crest = (1. - smoothstep(0., .1, w2) * 1.) + smoothstep(.95, 1., w2);
          crest *= smoothstep(.3, .75, sNoise(vec2(p.x * .05 + 9., p.y * .05 + floor(vD / 15.)))) * smoothstep(75., 12., vD) * smoothstep(2., 7., vD);
          t += TEAR * crest * (.35 + 1.4 * web);
          // 一片一片的
          float field = smoothstep(.3, .75, sNoise(vW.xz * .045 + vec2(uTime * .015, 3.))) * smoothstep(240., 30., vD);
          float swirl = smoothstep(.35, .0, abs(sNoise(vW.xz * .11 + vec2(0., uTime * .04)) - .5) * 5.);
          t += TEAR * field * (.26 + .75 * swirl + .95 * swirl * web);
          vec2 bq = vW.xz / max(.055, dist * .0032);
          float blink = cHash(floor(bq) + 3.) * step(length(fract(bq) - .5), .42);
          float tick = pow(max(0., sin(uTime * (.8 + blink * 1.7) + blink * 90.)), 12.);
          t += HOT * step(.988, blink) * tick * (.25 + .9 * field + 1.2 * close) * smoothstep(120., 15., dist);
          t += TEAR * close * (.05 + .4 * web * (.5 + .5 * sin(uTime * 1.3 + p.x)));
          t += mix(TEAR, HOT, .45) * wakes(vW.xz, web) * 1.3;
          t *= 1. + .45 * close;
          c += t / (1. + .36 * t.b) * uTear;
        }
        c = mix(c, horizon(v.xz), (1. - exp(-pow(dist / 330., 2.2))) * .95);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const [X0, X1, Z0, Z1, STEP] = [SEA_BOX.x0, SEA_BOX.x1, SEA_BOX.z0, SEA_BOX.z1, mobile ? 1.6 : 1.05];
  const [nx, nz] = [Math.round((X1 - X0) / STEP), Math.round((Z0 - Z1) / STEP)];
  const [pos, shore, edge, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    pos.push(x, 0, z);
    shore.push(offShore(x, z));
    edge.push(seaEdge(x, z));
  }
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const a = j * (nx + 1) + i;
    if (Math.max(shore[a]!, shore[a + 1]!, shore[a + nx + 1]!, shore[a + nx + 2]!) < -4) continue;
    idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aShore', new Float32BufferAttribute(shore, 1));
  g.setAttribute('aEdge', new Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  const F = 900;
  const meshes = [new Mesh(g, mat), ...([[-F, F, Z1, -F], [-F, X0, 0, Z1], [X1, F, 0, Z1]] as const).map(([a, b, c, d]) => {
    const q = keep(new PlaneGeometry(b - a, c - d).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2));
    q.setAttribute('aShore', new Float32BufferAttribute([80, 80, 80, 80], 1));
    q.setAttribute('aEdge', new Float32BufferAttribute([0, 0, 0, 0], 1));
    return new Mesh(q, mat);
  })];
  for (const m of meshes) { m.position.y = SEA_Y; m.frustumCulled = false; scene.add(m); }
  return u;
}

// ═══ 坑道裡的水：反射的光線真的去碰洞壁，看那裡有沒有燈，所以燈會在水裡拉成一條 ═══
export function caveWater(kit: Kit, tears: Tears) {
  const { keep, scene } = kit;
  const L = CAVE_LAMPS.length;
  // 每條坑道的範圍 [x0, x1, z0, z1]：兩邊多算一點，岩壁是往外挖的
  const PAD = 0.8;
  const span = (h: Hall) => [h.c - h.half - PAD, h === HALL_A ? 2.9 : h.c + h.half + PAD] as const;
  const boxes = HALLS.map((h) => { const [a, b] = span(h); const [f, t] = [Math.min(h.from, h.to), Math.max(h.from, h.to)]; return h.axis === 'z' ? new Vector4(a, b, f, t) : new Vector4(f, t, a, b); });
  const u = { ...tears, uBox: { value: boxes }, uTop: { value: HALLS.map((h) => h.y0 + h.top - 1.2) }, uLamp: { value: CAVE_LAMPS.map((p) => new Vector3(...p)) }, uWarm: { value: new Color('#ffa850') }, uRock: color(), uDeep: color(), uSee: color(), uOut: color(), uIn: color() };
  const mat = keep(new ShaderMaterial({
    fog: false, transparent: true, uniforms: u,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uLamp[${L}]; uniform vec3 uWarm, uRock, uDeep, uSee, uOut, uIn; uniform vec4 uBox[4]; uniform float uTop[4]; varying vec3 vW;
      ${SURF}
      ${GLOW}
      vec3 lamps(vec3 h){ float g = 0.; for (int i = 0; i < ${L}; i++) { float d = distance(h, uLamp[i]); g += pow(max(0., 1. - d / 7.4), 2.); } return uWarm * g; }
      void main(){
        vec3 v = vW - cameraPosition; float dist = length(v); vec3 dir = v / dist;
        float cs = .07 * exp2(max(0., floor(log2(dist / 7.))));
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        vec2 n = vec2(sin(p.x * 2.1 + p.y * 1.3 + uTime * 1.1) + .6 * sin(p.x * 5.3 - p.y * 3.7 - uTime * 1.7), sin(p.y * 2.6 - uTime * .9 + p.x * .8) + .6 * sin(p.y * 6.1 + p.x * 2.4 + uTime * 1.9));
        n += (cHash(floor(vW.xz / cs) + mod(floor(uTime * 2.), 97.) * 13.) - .5) * .9;
        vec3 r = normalize(reflect(dir, normalize(vec3(n.x * .032, 1., n.y * .042))));
        r.y = max(r.y, .01);
        // 一路走到碰到岩壁為止：走出這條坑道，如果還在另一條裡面就繼續走，所以交叉口的水面沒有接縫
        vec3 o = vec3(p.x, vW.y, p.y);
        vec2 way = vec2(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.z) < 1e-4 ? 1e-4 : r.z);
        float t = 0.;
        for (int k = 0; k < 3; k++) {
          vec3 q = o + r * (t + .02);
          for (int i = 0; i < 4; i++) {
            vec4 b = uBox[i];
            if (q.x < b.x || q.x > b.y || q.z < b.z || q.z > b.w || q.y > uTop[i]) continue;
            t = max(t, min((uTop[i] - o.y) / r.y, min(((way.x > 0. ? b.y : b.x) - o.x) / way.x, ((way.y > 0. ? b.w : b.z) - o.z) / way.y)));
          }
        }
        // 棧道高出水面一公尺：低的光線先碰到它，高的越過去
        if (way.x > 0. && o.x < ${DECK.x0.toFixed(2)}) { float td = (${DECK.x0.toFixed(2)} - o.x) / way.x; if (o.y + r.y * td < 0. && abs(o.z + r.z * td - (${HALL_C2.c.toFixed(2)})) > 2.7) t = min(t, td); }
        vec3 h = o + r * t;
        float grain = sNoise(h.xy * 1.6 + h.z) * .6 + sNoise(h.zy * 3.1 + 5.) * .4;
        float open = 4. * exp(-abs(h.z - (${ZN.toFixed(1)})) * .28) + 2.5 * exp(-abs(h.z - (${ZS.toFixed(1)})) * .4);
        vec3 see = uRock * (.45 + 1.1 * grain) * (1. + open) + lamps(h) * (.12 + .3 * grain) * .8;
        // 看到洞口外面
        float north = step(h.z, ${(ZN + 0.05).toFixed(2)});
        float south = step(${(ZS - 0.05).toFixed(2)}, h.z);
        see = mix(see, uOut, north * smoothstep(-.6, .4, h.y)); see = mix(see, uIn, .6 * south * smoothstep(.9, 1.3, h.y));
        // 燈泡本身的倒影
        for (int i = 0; i < ${L}; i++) { vec3 q = uLamp[i] - vec3(p.x, vW.y, p.y); float a = dot(q, r); float d2 = dot(q, q) - a * a; see += uWarm * step(0., a) * (exp(-d2 * 9.) * 2.2 + exp(-d2 * 1.4) * .22); }
        float fres = .2 + .75 * pow(1. - clamp(-dir.y, 0., 1.), 2.4);
        vec3 body = uDeep * (.8 + .4 * sNoise(p * .5 + uTime * .05)) + lamps(vW) * uSee * 1.6;
        // 洞口附近照得到外面的光
        body += uSee * (exp(-abs(p.y - (${ZN.toFixed(1)})) * .22) * uOut + exp(-abs(p.y - (${ZS.toFixed(1)})) * .4) * uIn) * .8;
        vec3 c = mix(body, see, fres);
        if (uTear > .001) {
          float web = smoothstep(.5, .85, sNoise(vW.xz * 3.3 + uTime * .25) * .55 + sNoise(vW.xz * 9.7 - uTime * .3) * .45);
          vec2 q = vW.xz - uMe; float close = exp(-dot(q, q) / 26.);
          float blink = cHash(floor(vW.xz / .07) + 3.);
          float tick = pow(max(0., sin(uTime * (.8 + blink * 1.7) + blink * 90.)), 12.);
          // 離岩壁多遠（交叉口的地方不算）
          float in0 = -9.;
          for (int i = 0; i < 4; i++) {
            vec4 b = uBox[i];
            vec2 e = vec2(min(vW.x - b.x, b.y - vW.x), min(vW.z - b.z, b.w - vW.z));
            if (i == 0) e.x = min(e.x, ${DECK.x0.toFixed(2)} + ${PAD.toFixed(1)} - vW.x);
            if (i < 2) { if (e.y > 0.) in0 = max(in0, e.x); } else if (e.x > 0.) in0 = max(in0, e.y);
          }
          float rim = smoothstep(.5, .0, in0 - ${PAD.toFixed(1)});
          c += (HOT * step(.985, blink) * tick * (.3 + close) + TEAR * (close * web * .16 + rim * web * .14 + exp(-abs(p.y - (${ZN.toFixed(1)})) * .24) * (.08 + web * .26)) + mix(TEAR, HOT, .45) * wakes(vW.xz, web) * 1.2) * uTear;
        }
        // 出海口：慢慢變成外面的海
        gl_FragColor = vec4(c, smoothstep(${(ZN - 0.8).toFixed(1)}, ${(ZN + 13).toFixed(1)}, vW.z));
      }`,
  }));
  const [pos, idx]: [number[], number[]] = [[], []];
  const quad = (x0: number, x1: number, z0: number, z1: number) => {
    const k = pos.length / 3;
    pos.push(x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z0);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // 橫的只畫兩條直的中間，才不會疊在一起
  quad(-11, DECK.x0 + 0.05, ZN - 1.2, ZS + 0.2);
  quad(-30, -19, ZN - 1.2, HALL_B.from + 1);
  quad(-19, -11, HALL_C1.c - 4.6, HALL_C1.c + 4.6);
  quad(-19, -11, HALL_C2.c - 4.6, HALL_C2.c + 4.6);
  quad(DECK.x0 + 0.05, 14, HALL_C2.c - 4.6, HALL_C2.c + 4.6);
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new Mesh(g, mat);
  m.position.y = SEA_Y + 0.015;
  m.frustumCulled = false;
  scene.add(m);
  return u;
}

// ═══ 路面、棧道、海堤 ═══
const caveShade = (s: number) => {
  const { z } = toWorld(s, 0);
  let k = 0.44 + 0.5 * Math.max(Math.exp(-Math.max(0, s - S.mouth + 1) * 0.3), Math.exp(-Math.max(0, S.out - s) * 0.3));
  for (const [x, , lz] of CAVE_LAMPS) if (x > 0 && x < 4) k += 0.26 * Math.max(0, 1 - Math.abs(z - lz) / 3.6);
  return Math.min(1, k);
};
export function ways(t: Parts): void {
  // 村子的石板路，到坑道口鋪滿整個拱口前面
  strip(t.flag, -16, S.mouth, () => -3.05, () => 3.05, 0, '#ffffff', 0.25, (s) => 0.95 + 0.05 * Math.sin(s));
  for (const side of [-1, 1]) strip(t.ashlar, -16, S.mouth - 5, () => side * 3.05 - 0.14, () => side * 3.05 + 0.14, 0.05, '#c9c2b2', 0.5, () => 1, 1);
  for (let i = 0; i < 8; i += 1) for (let j = 0; j < 5; j += 1) {
    const [x, z] = [-9.6 + i * 1.6, ZS + 0.3 + j * 1.5];
    const n = nearest(x + 0.8, z + 0.75);
    if (n.lat < -9 || n.lat > 4.6) continue;
    t.flag.quad([[x, -0.045, z + 1.5], [x + 1.6, -0.045, z + 1.5], [x + 1.6, -0.045, z], [x, -0.045, z]], [[x / 4, z / 4], [(x + 1.6) / 4, z / 4], [(x + 1.6) / 4, (z + 1.5) / 4], [x / 4, (z + 1.5) / 4]], ['#e8e2d6'], [0.95], [0, 1, 0], true);
  }
  // 坑道裡的棧道
  strip(t.flag, S.mouth - 0.6, S.out + 1, () => DECK.x0, () => 3.4, 0, '#cfc8ba', 0.25, caveShade);
  t.at(0, 0, 0);
  const [c0, c1] = [HALL_C2.c + 2.7, HALL_C2.c - 2.7];
  const body = (z0: number, z1: number, y0: number) => { const n = Math.ceil((z0 - z1) / 2); for (let i = 0; i < n; i += 1) { const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n]; const k = caveShade(nearest(0, (a + b) / 2).s) * 0.9; t.ashlar.box((DECK.x0 + 3.3) / 2, (y0 - 0.02) / 2, (a + b) / 2, 3.3 - DECK.x0, -0.02 - y0, a - b, { color: `#${new Color('#a59d8e').multiplyScalar(k).getHexString()}`, ao: 0.55 }); } };
  body(ZS + 0.6, c0, SEA_Y - 0.6);
  body(c0, c1, -0.34);
  body(c1, ZN - 2.6, SEA_Y - 0.6);
  // 棧道邊的石樁和繩子；碼頭那一段空著，過交叉口的橋兩邊都有
  const dim = '#8a8478';
  const rope = (x: number, z0: number, z1: number) => {
    const n = Math.round((z0 - z1) / 2.3);
    for (let i = 0; i <= n; i += 1) {
      const z = z0 + ((z1 - z0) * i) / n;
      t.ashlar.box(x, 0.36, z, 0.2, 0.78, 0.2, { color: dim, ao: 0.7 });
      if (i === n) break;
      for (let k = 0; k < 4; k += 1) { const [a, b] = [k / 4, (k + 1) / 4]; const y = (v: number) => 0.62 - Math.sin(v * Math.PI) * 0.13; const step = (z1 - z0) / n; t.plain.quad([[x - 0.02, y(a), z + step * a], [x - 0.02, y(b), z + step * b], [x - 0.02, y(b) + 0.05, z + step * b], [x - 0.02, y(a) + 0.05, z + step * a]], UV, ['#8a6a44'], [0.8], [-1, 0, 0]); t.plain.quad([[x + 0.02, y(b), z + step * b], [x + 0.02, y(a), z + step * a], [x + 0.02, y(a) + 0.05, z + step * a], [x + 0.02, y(b) + 0.05, z + step * b]], UV, ['#8a6a44'], [0.8], [1, 0, 0]); t.plain.quad([[x - 0.025, y(a) + 0.05, z + step * a], [x - 0.025, y(b) + 0.05, z + step * b], [x + 0.025, y(b) + 0.05, z + step * b], [x + 0.025, y(a) + 0.05, z + step * a]], UV, ['#a5825a'], [0.9], [0, 1, 0]); }
    }
  };
  const X = DECK.x0 + 0.16;
  rope(X, ZS - 1.2, DOCK.z + 2.4);
  rope(X, DOCK.z - 2.4, ZN - 0.4);
  rope(2.42, c0 + 0.1, c1 - 0.1);
  // 小碼頭：兩階石階、一塊浮台、牌子
  t.ashlar.box(-2.42, -0.72, DOCK.z, 0.5, 0.9, 3.4, { color: '#8d8679' });
  t.wood.box(-2.78, -0.86, DOCK.z, 0.36, 0.12, 3.8, { color: '#8a6440', along: true });
  for (const z of [-1.6, 1.6]) t.wood.box(-2.72, -0.6, DOCK.z + z, 0.12, 0.7, 0.12, { color: WOOD_DARK });
  // 拱口靠水道那一半：矮石牆，下面就是水
  t.ashlar.box(-5.95, -0.42, ZS + 0.28, 7.4, 2.7, 0.55, { color: '#b8b1a3', ao: 0.7 });
  t.ashlar.box(-5.95, 0.98, ZS + 0.28, 7.5, 0.14, 0.72, { color: '#cfc8b9' });

  // ── 海堤 ──
  const [a, b] = [S.out + 0.8, LENGTH + 1.9];
  strip(t.flag, a, b, (s) => -deckLeft(s), () => DECK_RIGHT, 0, '#efe9dd', 0.25, () => 1, 6);
  curtain(t.ashlar, a, b, (s) => -deckLeft(s), SEA_Y - 1.4, () => 0.02, -1, '#b5ada0', 0.5);
  // 外緣的矮墩、裡面的擋土牆
  const lip = (s: number) => 0.44 * smooth(S.bend + 1.5, S.bend + 3, s);
  const from = S.bend + 1.4;
  curtain(t.ashlar, from, b, (s) => -deckLeft(s) - 0.02, 0, lip, -1, '#c4bdaf', 0.5);
  curtain(t.ashlar, from, b, (s) => -deckLeft(s) + 0.42, 0, lip, 1, '#c4bdaf', 0.5);
  {
    const n = Math.ceil((b - from) / 0.8);
    for (let i = 0; i < n; i += 1) {
      const [p, q] = [from + ((b - from) * i) / n, from + ((b - from) * (i + 1)) / n];
      const at = (s: number, off: number): V3 => { const w = toWorld(s, -deckLeft(s) + off); return [w.x, lip(s), w.z]; };
      t.ashlar.quad([at(p, -0.06), at(p, 0.46), at(q, 0.46), at(q, -0.06)], [[0, p / 2], [0.25, p / 2], [0.25, q / 2], [0, q / 2]], ['#ddd7ca'], [1], [0, 1, 0], true);
    }
  }
  // 盡頭：矮牆
  t.on(b, (DECK_RIGHT - deckLeft(b)) / 2);
  t.ashlar.box(0, -0.6, 0, DECK_RIGHT + deckLeft(b), 2.1, 0.45, { color: '#bdb5a7', ao: 0.6 });
}
// 海堤上的長椅：石頭腳、木板；回傳座位的地方
export const BENCHES = [18.4, 27.4].map((x) => { let best = S.wall; for (let s = S.wall; s < LENGTH; s += 0.05) if (Math.abs(toWorld(s, 0).x - x) < Math.abs(toWorld(best, 0).x - x)) best = s; return best; });
export const BENCH_LAT = -2.75;
export function seawallThings(t: Parts, lampsAt: Glow[], solid: Solid, pools: [number, number, number, number, number][]): void {
  for (const s of BENCHES) {
    // 面向海（路的左邊）
    t.on(s, BENCH_LAT, -Math.PI / 2);
    for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.43, -0.17 + k * 0.17, 1.9, 0.07, 0.15, { color: k % 2 ? '#b5804a' : '#c08c56', along: true });
    for (const x of [-0.7, 0.7]) t.ashlar.box(x, 0.2, 0, 0.22, 0.4, 0.46, { color: '#b4ac9e', ao: 0.66 });
    for (const x of [-0.6, 0, 0.6]) { const q = t.world(x, 0, 0); solid.push({ x: q[0], z: q[2], r: 0.5 }); }
  }
  // 靠山那邊矮矮的石燈，光很小，才看得到藍眼淚
  for (const s of [S.wall - 1.4, S.wall + 7, BENCHES[1]! - 5.2, LENGTH + 0.4]) {
    t.on(s, DECK_RIGHT - 0.3);
    t.ashlar.box(0, 0.32, 0, 0.3, 0.66, 0.3, { color: '#b4ac9e', ao: 0.66 });
    t.lamp.box(0, 0.74, 0, 0.2, 0.16, 0.2, { color: '#ffffff' });
    t.ashlar.box(0, 0.87, 0, 0.36, 0.09, 0.36, { color: '#c4bdaf' });
    const q = t.world(0, 0.8, 0);
    lampsAt.push({ x: q[0], y: 0.8, z: q[2], r: 0.55 });
    pools.push([q[0], 0.02, q[2], 2.2, 0.35]);
    solid.push({ x: q[0], z: q[2], r: 0.35 });
  }
}
// 消波塊：四隻胖胖的腳，堆在海堤腳下
export function tetrapods(g: Geo, r: Rand): void {
  const leg = (h: number) => g.cyl(0, 0.05, 0, 0.3, 0.2, h, 7, pick(['#a9a8a2', '#bdbcb5', '#9a9993'], r()), 0.8, '#c4c3bc');
  for (let s = S.wall - 1; s < LENGTH + 1; s += 1.5) for (const row of [0, 1]) {
    if (row && r() < 0.4) continue;
    const q = toWorld(s + r() * 0.7, -deckLeft(s) - 1.05 - row * 1.15 - r() * 0.3);
    const y = SEA_Y + 0.3 - row * 0.22 + r() * 0.15;
    // 四隻腳朝四面體的四個角，每顆亂轉一個方向
    const turn = new Quaternion().setFromEuler(new Euler(r() * 6, r() * 6, r() * 6));
    for (const [a, b, c] of [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]] as const) { const d = new Vector3(a, b, c).normalize().applyQuaternion(turn); g.at(q.x, y, q.z, Math.atan2(d.x, d.z), Math.acos(d.y)); leg(0.86); }
  }
}

// ═══ 閩東石頭屋 ═══
interface HouseOpts { w: number; d: number; h: number; blue: boolean; shop?: 'noodle' | 'pastry'; floors?: 1 | 2; plain?: boolean }
// 門面朝 +z，前緣在 z = 0，往 -z 蓋；t 先站好位置
function house(t: Parts, o: HouseOpts, r: Rand, lampsAt: Glow[]): void {
  const { w, d, h } = o;
  const frame: PaneName = o.blue ? 'blue' : 'red';
  if (o.shop) {
    // 開著的店面：兩邊的牆、門楣、裡面的地板和架子
    const [open, tall] = [3, 2.2];
    const side = (w - open) / 2;
    for (const s of [-1, 1]) t.rubble.box(s * (open / 2 + side / 2), h / 2 - 0.4, -d / 2, side, h + 0.8, d, { color: '#ffffff', ao: 0.72 });
    t.rubble.box(0, (h + tall) / 2, -d / 2, open, h - tall, d, { color: '#ffffff' });
    t.rubble.box(0, h / 2 - 0.4, -d + 0.15, open, h + 0.8, 0.3, { color: '#d8cfc0' });
    t.ashlar.box(0, tall + 0.1, 0.02, open + 0.7, 0.26, 0.16, { color: '#d8d0bf' });
    for (const s of [-1, 1]) t.ashlar.box(s * (open / 2 + 0.12), tall / 2 - 0.05, 0.02, 0.26, tall, 0.16, { color: '#d8d0bf' });
    t.wood.box(0, 0.04, -1.5, open, 0.08, 3, { color: '#8a6440' });
    paneOn(t.pane, 'goods', 0, 1.2, -2.35, open, 2.2);
    for (const s of [-1, 1]) t.plain.quad(s < 0 ? [[-1.49, 0, 0], [-1.49, 0, -2.35], [-1.49, tall, -2.35], [-1.49, tall, 0]] : [[1.49, 0, -2.35], [1.49, 0, 0], [1.49, tall, 0], [1.49, tall, -2.35]], UV, ['#a8865e'], [0.7]);
    t.plain.quad([[-1.5, tall - 0.01, -2.35], [1.5, tall - 0.01, -2.35], [1.5, tall - 0.01, 0], [-1.5, tall - 0.01, 0]], UV, ['#7a5a3a'], [0.7], [0, -1, 0]);
    // 檯面
    t.wood.box(0.35, 0.45, -0.62, 2.1, 0.82, 0.56, { color: '#a87848', ao: 0.75 });
    t.wood.box(0.35, 0.89, -0.6, 2.24, 0.07, 0.72, { color: '#c9a070', along: true });
    // 招牌、兩盞燈
    t.wood.box(0, tall + 0.52, 0.42, 2.35, 0.78, 0.1, { color: WOOD_DARK });
    sign(t.sign, o.shop, 0, tall + 0.52, 0.48, 2.15);
    t.lamp.cyl(-0.9, 1.72, -1.1, 0.1, 0.1, 0.2, 9, '#ffffff', 1, '#ffffff');
    t.lamp.cyl(1.3, 1.72, -1.1, 0.1, 0.1, 0.2, 9, '#ffffff', 1, '#ffffff');
    const q = t.world(0, 1.7, 0.5);
    lampsAt.push({ x: q[0], y: q[1], z: q[2], r: 1.25 });
    for (const s of [-1, 1]) if (side > 1.1) { t.ashlar.box(s * (open / 2 + side / 2 + 0.1), 1.55, 0, 0.9, 1.05, 0.08, { color: '#d8d0bf' }); paneOn(t.pane, frame, s * (open / 2 + side / 2 + 0.1), 1.55, 0.05, 0.7, 0.84); }
  } else {
    t.rubble.box(0, h / 2 - 0.5, -d / 2, w, h + 1, d, { color: '#ffffff', ao: 0.72 });
    const floors = o.floors ?? 1;
    for (let f = 0; f < floors; f += 1) {
      const y = f * 2.35 + 1.5;
      for (const s of [-1, 1]) { t.ashlar.box(s * w * 0.31, y, 0, 0.92, 1.08, 0.08, { color: '#d8d0bf' }); paneOn(t.pane, frame, s * w * 0.31, y, 0.05, 0.72, 0.86); }
      if (f && w > 4.6) { t.ashlar.box(0, y, 0, 0.92, 1.08, 0.08, { color: '#d8d0bf' }); paneOn(t.pane, frame, 0, y, 0.05, 0.72, 0.86); }
      if (!o.plain) for (const s of [-1, 1]) { t.ashlar.box(s * w / 2, y, -d / 2, 0.08, 1.08, 0.92, { color: '#d8d0bf' }); paneOn(t.pane, frame, s * (w / 2 + 0.05), y, -d / 2, 0.72, 0.86, (s * Math.PI) / 2); }
    }
    t.ashlar.box(0, 1.08, 0, 1.6, 2.24, 0.1, { color: '#d8d0bf' });
    paneOn(t.pane, 'door', 0, 1.02, 0.06, 1.4, 2.02);
    t.ashlar.box(0, 0.02, 0.35, 1.7, 0.16, 0.7, { color: '#c9c2b2' });
  }
  // 牆角的大條石
  if (!o.plain) for (const s of [-1, 1]) for (let k = 0; k * 0.5 < h; k += 1) t.ashlar.box(s * (w / 2 - (k % 2 ? 0.14 : 0.22)), k * 0.5 + 0.24, -0.1 - (k % 2 ? 0.1 : 0), k % 2 ? 0.34 : 0.5, 0.47, k % 2 ? 0.5 : 0.3, { color: '#d3cab8' });
  // 四面坡的紅瓦、屋脊、壓瓦的石頭
  const [a, b, rise] = [w / 2 + 0.34, d / 2 + 0.34, 1.05 + d * 0.09];
  const c = Math.max(0.5, a - b * 0.95);
  const Y = h - 0.06;
  const top = h + rise;
  const P = (x: number, y: number, z: number): V3 => [x, y, z - d / 2];
  const slope = Math.hypot(b, rise);
  for (const s of [1, -1]) {
    t.roof.quad([P(-a * s, Y, b * s), P(a * s, Y, b * s), P(c * s, top, 0), P(-c * s, top, 0)], [[-a, 0], [a, 0], [c, slope], [-c, slope]], [TILE], [0.82, 0.82, 1, 1]);
    t.roof.quad([P(a * s, Y, b * s), P(a * s, Y, -b * s), P(c * s, top, 0), P(c * s, top, 0)], [[-b, 0], [b, 0], [0, slope], [0, slope]], [TILE], [0.78, 0.78, 0.95, 0.95]);
    t.plain.box(0, Y - 0.04, -d / 2 + s * (b - 0.03), a * 2, 0.1, 0.08, { color: TILE_DARK });
    t.plain.box(s * (a - 0.03), Y - 0.04, -d / 2, 0.08, 0.1, b * 2, { color: TILE_DARK });
  }
  t.plain.quad([P(-a, Y - 0.08, -b), P(a, Y - 0.08, -b), P(a, Y - 0.08, b), P(-a, Y - 0.08, b)], UV, ['#6a4a38'], [0.6], [0, -1, 0]);
  t.roof.box(0, top + 0.05, -d / 2, c * 2 + 0.2, 0.2, 0.24, { color: '#a8442e' });
  const stones = o.plain ? 6 : 20;
  for (let k = 0; k < stones; k += 1) {
    const s = k % 2 ? 1 : -1;
    const v = 0.1 + r() * 0.72;
    const x = (r() * 2 - 1) * (a + (c - a) * v - 0.25);
    t.rubble.box(x, Y + rise * v + 0.07, -d / 2 + s * b * (1 - v), 0.24 + r() * 0.1, 0.15, 0.2 + r() * 0.08, { color: pick(['#b3ada0', '#9a958a', '#c4beb0'], r()) });
  }
}
// 店門口、座位的位置
export const TABLE = { s: 7.6, lat: -4, gap: 0.86 } as const;
export const HOUSES = { noodle: { s: 7.4, lat: -5.7, w: 5.6 }, pastry: { s: 9.2, lat: 4.5, w: 5 } } as const;
export function villageHouses(t: Parts, r: Rand, lampsAt: Glow[], solid: Solid, pools: [number, number, number, number, number][]): void {
  const left = (s: number, lat: number, up: number, o: HouseOpts, turn = 0) => { t.on(s, lat, Math.PI / 2 + turn, heightAt(Math.max(0, s)) + up); house(t, o, r, lampsAt); };
  const right = (s: number, lat: number, up: number, o: HouseOpts, turn = 0) => { t.on(s, lat, -Math.PI / 2 + turn, heightAt(Math.max(0, s)) + up); house(t, o, r, lampsAt); };
  // 下排：魚麵、芙蓉酥，其他是住家
  left(HOUSES.noodle.s, HOUSES.noodle.lat, 0, { w: HOUSES.noodle.w, d: 4.4, h: 3.15, blue: true, shop: 'noodle' });
  left(1.1, -5.7, 0, { w: 5.2, d: 4.4, h: 3, blue: false });
  left(-5, -5.4, 0, { w: 5.4, d: 4.6, h: 5.1, blue: true, floors: 2 });
  right(HOUSES.pastry.s, HOUSES.pastry.lat, 0, { w: HOUSES.pastry.w, d: 4.4, h: 3.1, blue: false, shop: 'pastry' });
  right(3.2, 4.5, 0, { w: 5.2, d: 4.6, h: 3.1, blue: true });
  right(-2.9, 4.8, 0, { w: 5.4, d: 4.8, h: 5.2, blue: false, floors: 2 });
  // 上排：民宿，兩層樓，前面的露台
  ([[-9, 5.4, true, 2], [-2.8, 5.2, false, 2], [3.2, 5, true, 2], [9.2, 5.2, false, 2], [15, 4.6, true, 1]] as const).forEach(([s, w, blue, floors]) => left(s, -13.2, 3.1, { w, d: 4.6, h: floors === 2 ? 5.1 : 3.1, blue, floors }));
  ([[-6, 5.2, false, 1], [0.4, 5, true, 2], [6.6, 5.4, false, 1], [12.6, 4.8, true, 2]] as const).forEach(([s, w, blue, floors]) => left(s, -21.6, 6.4, { w, d: 4.4, h: floors === 2 ? 5 : 3, blue, floors, plain: true }));
  // 起點後面：路轉上去的地方也是房子
  for (const [s, lat, up, w, blue, floors] of [[-19, 0.6, 1.1, 6, false, 2], [-17.4, 8.4, 0.7, 5.2, true, 2], [-17, -7.8, 1, 5.2, true, 1], [-27, -4, 3.4, 5.4, false, 2], [-26, 5, 3, 5.4, true, 2], [-25, 13, 3.2, 5, false, 2], [-34, 1, 6.6, 5.4, true, 2], [-33, 10, 6, 5.2, false, 1]] as const) {
    const q = toWorld(s, lat);
    t.on(s, lat, Math.PI, Math.max(landAt(q.x, q.z), heightAt(0) + up - 0.2));
    house(t, { w, d: 4.8, h: floors === 2 ? 5.1 : 3.1, blue, floors, plain: true }, r, lampsAt);
  }
  ([[-9.4, 5.2, true], [-1.6, 5, false]] as const).forEach(([s, w, blue]) => right(s, 12.6, 0.1, { w, d: 4.6, h: 3.1, blue, plain: true }));
  // 平台的石牆（亂石砌的）
  for (const [lat, y0, up] of [[-10.55, -0.6, 3.16], [-19.35, 2.7, 6.44]] as const) for (let s = -13; s < 23; s += 1.5) {
    const y = heightAt(Math.max(0, s + 0.75));
    t.on(s + 0.75, lat, Math.PI / 2);
    t.rubble.box(0, y + (y0 + up) / 2, -0.2, 1.62, up - y0 + 0.4, 0.5, { color: '#f0e8dc', ao: 0.6 });
  }
  strip(t.flag, -13, 22.5, () => -13.4, () => -10.6, 3.13, '#e2dbce', 0.25);
  strip(t.flag, -13, 22.5, () => -21.8, () => -19.4, 6.43, '#e2dbce', 0.25);
  // 露台的咖啡桌和帆布椅
  for (const s of [3.2, 9.2]) {
    t.on(s, -11.7, Math.PI / 2, heightAt(s) + 3.1);
    t.plain.cyl(0, 0.02, 0, 0.05, 0.05, 0.68, 6, IRON); t.plain.cyl(0, 0.7, 0, 0.42, 0.42, 0.05, 14, '#f2efe8', 1, '#ffffff');
    for (const x of [-0.8, 0.8]) { t.wood.box(x, 0.4, 0, 0.46, 0.05, 0.46, { color: WOOD }); t.plain.box(x + Math.sign(x) * 0.2, 0.72, 0, 0.05, 0.5, 0.46, { color: '#3a7aa8' }); for (const z of [-0.19, 0.19]) t.wood.box(x, 0.2, z, 0.05, 0.4, 0.05, { color: WOOD_DARK }); }
  }
  // 魚麵店門口的矮桌、兩張木凳
  t.on(TABLE.s, TABLE.lat);
  t.wood.box(0, 0.56, 0, 0.94, 0.07, 0.84, { color: '#b07a46', along: true });
  for (const [x, z] of [[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]] as const) t.wood.box(x, 0.27, z, 0.08, 0.54, 0.08, { color: WOOD_DARK });
  for (const z of [-0.2, 0.2]) { t.plain.cyl(0.02, 0.6, z, 0.1, 0.16, 0.1, 14, '#f4f0e6', 0.85); t.plain.cyl(0.02, 0.675, z, 0.14, 0.14, 0.012, 14, '#e8cf98', 1, '#f0dcae'); t.wood.box(0.24, 0.605, z, 0.02, 0.02, 0.26, { color: '#c98a4a' }); }
  for (const z of [-TABLE.gap, TABLE.gap]) { t.wood.cyl(0, 0.33, z, 0.23, 0.24, 0.08, 12, '#b07a46', 0.9, '#c48e58'); for (let k = 0; k < 4; k += 1) { const a = k * 1.571 + 0.78; t.wood.box(Math.sin(a) * 0.14, 0.17, z + Math.cos(a) * 0.14, 0.06, 0.34, 0.06, { color: WOOD_DARK }); } }
  { const q = t.world(0, 0, 0); solid.push({ x: q[0], z: q[2], r: 0.8 }); for (const z of [-TABLE.gap, TABLE.gap]) { const p = t.world(0, 0, z); solid.push({ x: p[0], z: p[2], r: 0.4 }); } }
  // 店裡的鍋子、芙蓉酥的盒子
  t.on(HOUSES.noodle.s, HOUSES.noodle.lat, Math.PI / 2);
  t.plain.cyl(-0.3, 0.92, -0.6, 0.26, 0.28, 0.26, 14, '#8f979c', 0.8, '#5a4a34'); for (const x of [0.4, 0.75, 1.1]) t.plain.cyl(x, 0.92, -0.55, 0.09, 0.14, 0.09, 12, '#f4f0e6', 0.9, '#f0e0b8');
  t.on(HOUSES.pastry.s, HOUSES.pastry.lat, -Math.PI / 2);
  for (let k = 0; k < 5; k += 1) { t.wood.box(-0.45 + k * 0.4, 0.96, -0.52, 0.34, 0.07, 0.4, { color: '#d8b070' }); for (let q = 0; q < 6; q += 1) t.plain.box(-0.53 + k * 0.4 + (q % 2) * 0.15, 1.03, -0.64 + Math.floor(q / 2) * 0.12, 0.12, 0.07, 0.09, { color: ['#f2d8a0', '#e8c070', '#f6e6c4'][k % 3]! }); }
  // 路燈
  for (const [s, lat] of [[-2.4, -3.4], [12.6, -3.7], [13.2, 3.6], [S.mouth - 5.4, 4.2]] as const) lampPost(t, s, lat, lampsAt, solid, pools);
  for (const [k, lat] of [[HOUSES.noodle.s, -4.4], [HOUSES.pastry.s, 3.4]] as const) { const q = toWorld(k, lat); pools.push([q.x, heightAt(k) + 0.03, q.z, 2.6, 0.55]); }
}
function lampPost(t: Parts, s: number, lat: number, lampsAt: Glow[], solid: Solid, pools: [number, number, number, number, number][]): void {
  t.on(s, lat, lat < 0 ? Math.PI / 2 : -Math.PI / 2, heightAt(Math.max(0, s)));
  t.ashlar.box(0, 0.14, 0, 0.34, 0.34, 0.34, { color: '#b4ac9e' });
  t.plain.cyl(0, 0.25, 0, 0.055, 0.04, 2.7, 8, IRON);
  t.plain.box(0, 2.92, 0.26, 0.05, 0.05, 0.56, { color: IRON });
  t.plain.cyl(0, 2.72, 0.5, 0.2, 0.05, 0.14, 10, IRON, 1, IRON);
  t.lamp.cyl(0, 2.56, 0.5, 0.1, 0.13, 0.16, 9, '#ffffff', 1, '#ffffff');
  const q = t.world(0, 2.5, 0.55);
  lampsAt.push({ x: q[0], y: q[1], z: q[2], r: 1.15 });
  pools.push([q[0], heightAt(Math.max(0, s)) + 0.03, q[2], 2.9, 0.6]);
  solid.push({ x: t.x, z: t.z, r: 0.35 });
}

// 坑道口：刻字、獨木舟架、軍人銅像、牌子
export function mouthThings(t: Parts, hull: Geo, solid: Solid, lampsAt: Glow[], pools: [number, number, number, number, number][]): void {
  t.at(HALL_A.c, 0, ZS + 1.02);
  t.ashlar.box(0, 9.05, -0.35, 5.7, 1.75, 0.5, { color: '#c9c2b2' });
  sign(t.sign, 'cave', 0, 9.05, -0.08, 5.4);
  // 拱口兩邊的燈
  for (const x of [HALL_A.c - HALL_A.half - 0.5, HALL_A.c + HALL_A.half + 0.55]) {
    t.at(x, 2.9, ZS + 0.75);
    t.plain.box(0, 0.16, -0.1, 0.1, 0.08, 0.5, { color: IRON });
    t.lamp.cyl(0, -0.12, 0.1, 0.1, 0.1, 0.24, 9, '#ffffff', 1, '#ffffff');
    t.plain.cyl(0, 0.12, 0.1, 0.16, 0.04, 0.1, 9, IRON);
    lampsAt.push({ x, y: 2.8, z: ZS + 1.3, r: 1.2 });
    pools.push([x * 0.9, 0.03, ZS + 1.7, 2.8, 0.55]);
  }
  // 軍人銅像：扛著十字鎬
  t.at(6.6, landAt(6.6, -4.4) + 0.05, -4.4, 0.25);
  t.ashlar.box(0, 0.4, 0, 1.3, 1, 1.1, { color: '#b8b2a5' });
  t.ashlar.box(0, 0.94, 0, 1.44, 0.12, 1.24, { color: '#c9c2b2' });
  const [bronze, hi] = ['#7a6038', '#94764a'];
  for (const x of [-0.14, 0.14]) { t.plain.box(x, 1.38, 0, 0.2, 0.8, 0.24, { color: bronze, ao: 0.7 }); t.plain.box(x, 1.05, 0.06, 0.22, 0.12, 0.36, { color: '#5a4628' }); }
  t.plain.box(0, 2.06, 0, 0.54, 0.66, 0.32, { color: hi, ao: 0.75 });
  t.plain.box(0, 1.76, 0.01, 0.56, 0.08, 0.34, { color: '#5a4628' });
  t.plain.box(-0.36, 2.02, 0.02, 0.16, 0.62, 0.2, { color: bronze });
  t.plain.box(0.36, 2.2, 0.12, 0.16, 0.34, 0.3, { color: bronze });
  t.plain.box(0, 2.56, 0, 0.3, 0.32, 0.3, { color: hi });
  t.plain.box(0, 2.72, 0, 0.44, 0.12, 0.44, { color: '#5a4628' }); t.plain.box(0, 2.8, 0, 0.34, 0.1, 0.34, { color: '#5a4628' });
  t.plain.at(t.world(0.32, 2.5, 0.05)[0], t.y + 2.5, t.world(0.32, 2.5, 0.05)[2], 0.25, 0.25);
  t.plain.box(0, 0, 0, 0.05, 1.2, 0.05, { color: '#6a5230' }); t.plain.box(0, 0.58, 0, 0.06, 0.09, 0.78, { color: '#5a4628' });
  solid.push({ x: 6.6, z: -4.4, r: 0.95 });
  // 架子上的獨木舟
  const [kx, kz] = [-7.4, -4.4];
  t.at(kx, 0, kz, 0);
  for (const x of [-1.5, 1.5]) { for (const z of [-0.45, 0.45]) t.wood.box(x, 0.75, z, 0.1, 1.6, 0.1, { color: WOOD_DARK }); for (const y of [0.45, 1.05]) t.wood.box(x, y, 0, 0.1, 0.09, 1.0, { color: WOOD }); }
  [['#e8b42a', 0.72, -0.22], ['#d8402e', 0.72, 0.28], ['#2f86c0', 1.32, 0.02]].forEach(([c, y, z]) => { hull.at(kx, y as number, kz + (z as number), Math.PI / 2); kayak(hull, c as string); });
  solid.push({ x: kx - 1.4, z: kz, r: 0.9 }, { x: kx, z: kz, r: 0.9 }, { x: kx + 1.4, z: kz, r: 0.9 });
  // 小碼頭的牌子
  t.at(DECK.x0 - 0.36, 0, DOCK.z + 2.1, 0.3);
  t.wood.box(0, 0.25, 0, 0.09, 2.5, 0.09, { color: WOOD_DARK });
  t.wood.box(0, 1.42, 0, 1.06, 0.4, 0.06, { color: WOOD_DARK });
  sign(t.sign, 'kayak', 0, 1.42, 0.04, 1);
}
// 坑道裡的燈：鐵網罩的老燈
export function caveLamps(t: Parts): void {
  for (const [x, y, z] of CAVE_LAMPS) {
    const cross = Math.abs(z - HALL_C2.c) < 3 || Math.abs(z - HALL_C1.c) < 3;
    t.at(x, y, z, cross ? 0 : x > -3 ? -Math.PI / 2 : Math.PI / 2);
    t.plain.box(0, 0.2, -0.2, 0.3, 0.06, 0.6, { color: '#4a4843' });
    t.lamp.cyl(0, -0.1, 0, 0.09, 0.09, 0.24, 8, '#ffffff', 1, '#ffffff');
    t.plain.cyl(0, 0.13, 0, 0.13, 0.13, 0.05, 8, IRON);
    for (let k = 0; k < 4; k += 1) { const a = k * 1.571; t.plain.box(Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12, 0.015, 0.28, 0.015, { color: IRON }); }
  }
}

// ═══ 獨木舟：船頭朝 +z，水線在 y = 0 ═══
export function kayak(g: Geo, tint: string): void {
  const [N, M] = [14, 5];
  const ring = (i: number): V3[] => {
    const v = (i / N) * 2 - 1;
    const w = 0.37 * Math.max(0.02, 1 - Math.abs(v) ** 2.5) ** 0.8;
    const [top, low] = [0.2 + 0.17 * Math.abs(v) ** 3, -0.14 + 0.24 * Math.abs(v) ** 5];
    // 右邊船底中間 → 舷 → 甲板中間
    return Array.from({ length: M }, (_, k): V3 => { const a = (k / (M - 1)) * Math.PI; const y = (top + low) / 2 - (Math.cos(a) * (top - low)) / 2; return [Math.sin(a) ** 0.8 * w, y + (k === M - 1 ? 0.05 : 0), v * 2.25]; });
  };
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let k = 0; k + 1 < M; k += 1) for (const s of [1, -1]) {
      const f = (p: V3): V3 => [p[0] * s, p[1], p[2]];
      const q: [V3, V3, V3, V3] = s > 0 ? [f(b[k]!), f(a[k]!), f(a[k + 1]!), f(b[k + 1]!)] : [f(a[k]!), f(b[k]!), f(b[k + 1]!), f(a[k + 1]!)];
      g.quad(q, UV, [k === 1 ? '#f4efe4' : tint], [[0.6, 0.86, 0.95, 1.05][k]!]);
    }
  }
  // 座艙：黑黑的洞、一圈邊
  for (let k = 0; k < 14; k += 1) {
    const [a, b] = [(k / 14) * Math.PI * 2, ((k + 1) / 14) * Math.PI * 2];
    const p = (t: number, r: number, y: number): V3 => [Math.sin(t) * 0.25 * r, y, Math.cos(t) * 0.46 * r + 0.05];
    g.quad([[0, 0.268, 0.05], p(a, 1, 0.268), p(b, 1, 0.268), [0, 0.268, 0.05]], UV, ['#221c1a'], [1], [0, 1, 0]);
    g.quad([p(a, 1, 0.3), p(a, 1.13, 0.3), p(b, 1.13, 0.3), p(b, 1, 0.3)], UV, ['#2e2a2a'], [1], [0, 1, 0]);
    g.quad([p(a, 1.13, 0.2), p(b, 1.13, 0.2), p(b, 1.13, 0.3), p(a, 1.13, 0.3)], UV, ['#3a3432'], [0.8]);
  }
}
// 槳：桿子沿著 x，兩頭的葉片差一個角度
export function paddle(g: Geo): void {
  g.box(0, 0, 0, 1.9, 0.035, 0.035, { color: '#d8c080' });
  for (const s of [-1, 1]) { g.box(s * 1.06, 0, 0, 0.4, s > 0 ? 0.17 : 0.03, s > 0 ? 0.03 : 0.17, { color: '#f0a030' }); g.box(s * 0.84, 0, 0, 0.12, 0.08, 0.08, { color: '#f0a030' }); }
}

// ═══ 媽祖巨神像：白色花崗岩，頭戴冕旒、手捧如意，腳下是船形的觀景平台 ═══
export function mazu(): BufferGeometry {
  const g = new Soft();
  const [W, SH, DP] = ['#f1ede4', '#d8d2c5', '#a89f8f'];
  // 船形的平台：船頭朝前
  const deck = (y0: number, y1: number, k: number, c: string) => g.tube(2, 40, (j, a) => { const [s, co] = [Math.sin(a), Math.cos(a)]; const z = co > 0 ? co * 17 * k : Math.sign(co) * Math.abs(co) ** 0.4 * 10 * k; const x = s * 9.5 * k * (co > 0 ? 1 - co ** 2.6 * 0.25 : 1); return [x, j ? y1 : y0, z]; }, () => c);
  deck(-5, 0.6, 1, '#b8b1a2');
  deck(0.6, 1, 1.04, W);
  for (let k = 0; k < 40; k += 1) { const a = (k / 40) * Math.PI * 2; const co = Math.cos(a); const p: V3 = [Math.sin(a) * 9.6 * (co > 0 ? 1 - co ** 2.6 * 0.25 : 1), 1, co > 0 ? co * 17.2 : Math.sign(co) * Math.abs(co) ** 0.4 * 10.1]; g.rod(p, [p[0], 2.3, p[2]], 0.14, 0.14, W, 5); }
  g.tube(2, 40, (j, a) => { const co = Math.cos(a); return [Math.sin(a) * 9.65 * (co > 0 ? 1 - co ** 2.6 * 0.25 : 1), j ? 2.45 : 2.2, co > 0 ? co * 17.3 : Math.sign(co) * Math.abs(co) ** 0.4 * 10.15]; }, () => W, [false, true].map(() => false) as [boolean, boolean]);
  // 台座、蓮花
  g.stack([[0.9, 6.2, 5.6], [3.2, 6, 5.4], [3.2, 6.4, 5.8], [3.7, 6.4, 5.8]], 8, '#ddd8cc');
  for (const [n, y, R, h] of [[16, 3.6, 5.5, 1.9], [16, 4.2, 5, 1.8]] as const) for (let k = 0; k < n; k += 1) { const a = ((k + (n === 16 && y > 4 ? 0.5 : 0)) / n) * Math.PI * 2; g.ball(Math.sin(a) * R, y + h * 0.35, Math.cos(a) * R * 0.88, 0.95, h * 0.62, 0.8, k % 2 ? '#e8e3d8' : '#dcd6ca', 8); }
  const Y = 5;
  const up = (r: readonly (readonly [number, number, number, number?])[]) => r.map(([y, a, b, d]) => [y + Y, a, b, d ?? 0] as const);
  // 袍子：下襬寬、往上收，一條條的衣褶
  g.stack(up([[0, 4.9, 3.9], [0.5, 4.7, 3.7], [2.4, 4.3, 3.35], [5, 3.95, 3], [8, 3.55, 2.65], [11, 3.2, 2.35], [12.4, 3.1, 2.3], [15, 3.35, 2.35], [17.4, 3.5, 2.2], [18.5, 3, 1.9], [19.1, 1.7, 1.4], [19.6, 1, 1], [20.4, 0.95, 0.95]]), 48, W, 0, 0.055, 16);
  // 腰帶、前面的蔽膝
  g.stack(up([[11.7, 3.36, 2.55], [12.6, 3.36, 2.55]]), 28, SH);
  g.tube(7, 4, (j, a) => { const k = j / 6; const q = Math.round((a / (Math.PI * 2)) * 4); const w = 1.05 + (1 - k) * 0.35; return [(q === 0 || q === 3 ? 1 : -1) * w, Y + 0.6 + k * 11.2, (q < 2 ? 0.18 : -0.3) + 3.95 - k * 1.42]; }, () => '#e6e1d6');
  for (const s of [-1, 1]) {
    // 大袖子：從肩膀垂到大腿
    g.stack(up([[6.4, 1.15, 1.25, 1.7], [6.9, 1.55, 1.75, 1.75], [9.6, 1.5, 1.7, 1.5], [12.6, 1.35, 1.45, 1.05], [15.4, 1.15, 1.2, 0.5], [17.4, 0.95, 1, 0.1], [18.2, 0.5, 0.6, 0]]), 18, s < 0 ? '#f6f3ec' : '#e6e1d6', s * 3.95, 0.05, 6);
    g.rod([s * 4, Y + 11.6, 1.7], [s * 0.7, Y + 13.6, 3.2], 1.25, 0.8, W, 12);
    // 肩上垂下來的飄帶、頭髮
    g.rod([s * 1.6, Y + 18.7, 1.7], [s * 1.9, Y + 13.8, 2.55], 0.22, 0.26, SH, 6);
    g.rod([s * 1.55, Y + 23, -0.1], [s * 1.75, Y + 18.7, 0.2], 0.48, 0.62, SH, 8);
  }
  // 如意：斜斜捧在胸前
  g.ball(0, Y + 13.6, 3.55, 1.1, 0.85, 0.7, W, 12);
  g.rod([1.7, Y + 11.2, 3.7], [-1.5, Y + 17.6, 3.1], 0.26, 0.26, W, 8);
  for (const [x, y, r] of [[-1.9, 18.1, 0.85], [-1.1, 18.5, 0.75], [-2.2, 17.2, 0.65]] as const) g.ball(x, Y + y, 3, r, r * 0.85, 0.42, W, 10);
  // 頭：臉、頭髮、五官
  g.ball(0, Y + 22.1, 0.15, 1.6, 1.95, 1.6, '#f6f3ec', 24);
  g.ball(0, Y + 22.5, -0.35, 1.78, 1.95, 1.62, SH, 20);
  for (const s of [-1, 1]) {
    g.rod([s * 0.28, Y + 22.62, 1.7], [s * 0.95, Y + 22.66, 1.42], 0.05, 0.05, DP, 5);
    g.rod([s * 0.3, Y + 22.2, 1.72], [s * 0.92, Y + 22.18, 1.46], 0.075, 0.06, '#8a8071', 5);
  }
  g.ball(0, Y + 21.8, 1.76, 0.17, 0.36, 0.16, W, 8);
  g.rod([-0.3, Y + 21.12, 1.62], [0.3, Y + 21.12, 1.62], 0.07, 0.07, '#a0907f', 5);
  // 冠、冕板、一串串的珠子
  g.stack(up([[23.2, 1.85, 1.75], [23.7, 1.9, 1.8], [24.9, 1.7, 1.6], [25.3, 1.1, 1]]), 20, '#ebe7de');
  g.tube(2, 4, (j, a) => { const q = Math.round((a / (Math.PI * 2)) * 4); return [(q === 0 || q === 3 ? 1 : -1) * 3, Y + 25.3 + j * 0.42, (q < 2 ? 1 : -1) * 2.35 + 0.1]; }, () => W);
  for (const z of [2.2, -2]) for (let k = 0; k < 9; k += 1) { const x = -2.7 + k * 0.675; const n = Math.abs(x) < 1.2 && z > 0 ? 2 : 5; for (let q = 0; q < n; q += 1) g.ball(x, Y + 24.95 - q * 0.42, z, 0.15, 0.17, 0.15, SH, 5); }
  return g.build();
}

// ═══ 天后宮：紅瓦燕尾脊、兩邊起伏的白色封火山牆 ═══
export function temple(t: Parts, lampsAt: Glow[], solid: Solid, pools: [number, number, number, number, number][]): void {
  const { x, y, z } = TEMPLE;
  // 面海：朝 -z
  t.at(x, y, z, Math.PI);
  t.ashlar.box(0, -0.5, 0.2, 16.6, 1.24, 12.2, { color: '#c9c2b2', top: '#d8d1c3', ao: 0.65 });
  for (let k = 0; k < 4; k += 1) t.ashlar.box(0, 0.02 - k * 0.27, 6.45 + k * 0.36, 5.6 + k * 0.4, 0.27, 0.4, { color: k % 2 ? '#d6d0c2' : '#c4bdae', ao: 0.8 });
  const F = 2.6;
  // 正殿：紅牆、柱子、門
  t.plain.box(0, 2.1, F - 3.9, 8.6, 4.1, 5, { color: '#b8382a', ao: 0.7 });
  for (const px0 of [-4, -1.75, 1.75, 4]) { t.ashlar.cyl(px0, 0.1, F, 0.34, 0.3, 0.32, 10, '#c9c2b2', 0.8, '#d8d1c3'); t.plain.cyl(px0, 0.42, F, 0.2, 0.19, 3.5, 12, '#d0402e', 0.8); }
  paneOn(t.pane, 'hall', 0, 1.62, F - 1.36, 2.5, 2.92);
  for (const s of [-1, 1]) paneOn(t.pane, 'hall', s * 2.9, 1.45, F - 1.36, 1.6, 2.5);
  // 斗拱、匾
  t.plain.box(0, 3.98, F, 8.8, 0.26, 0.24, { color: '#2a3a4a' });
  for (let k = 0; k < 18; k += 1) t.plain.box(-4.1 + k * 0.482, 4.2, F + 0.05, 0.3, 0.2, 0.4, { color: k % 2 ? '#2f8a7a' : '#3a5fa8' });
  t.wood.box(0, 3.45, F + 0.16, 2.5, 0.9, 0.1, { color: '#e8c060' });
  sign(t.sign, 'temple', 0, 3.45, F + 0.22, 2.35);
  // 紅瓦：兩面坡，兩頭往上翹
  const N = 12;
  const lift = (u: number) => Math.abs(u) ** 3 * 0.75;
  const [Zf, Zb, R, E] = [F + 1, F - 7.2, F - 3, 4.7];
  for (let i = 0; i < N; i += 1) {
    const [u, v] = [(i / N) * 2 - 1, ((i + 1) / N) * 2 - 1];
    const p = (a: number, zz: number, yy: number, w: number): V3 => [a * w, yy + lift(a), zz];
    const uvs: [number, number][] = [[u * E, 0], [v * E, 0], [v * E, 4.6], [u * E, 4.6]];
    t.roof.quad([p(u, Zf, 4.2, E), p(v, Zf, 4.2, E), p(v, R, 6.4, E * 0.96), p(u, R, 6.4, E * 0.96)], uvs, [TILE], [0.85, 0.85, 1, 1]);
    t.roof.quad([p(v, Zb, 4.1, E), p(u, Zb, 4.1, E), p(u, R, 6.4, E * 0.96), p(v, R, 6.4, E * 0.96)], uvs, [TILE], [0.85, 0.85, 1, 1]);
    t.plain.quad([p(u, Zf, 4.04, E), p(v, Zf, 4.04, E), p(v, Zf, 4.22, E), p(u, Zf, 4.22, E)], UV, ['#7a8f5a'], [1]);
    t.plain.quad([p(v, Zf, 4.03, E), p(u, Zf, 4.03, E), p(u, R, 6.2, E), p(v, R, 6.2, E)], UV, ['#5a3426'], [0.6]);
    // 燕尾脊
    const h = (a: number) => 6.36 + Math.abs(a) ** 4 * 1.5;
    const w = (a: number) => a * E * 1.06;
    for (const s of [1, -1]) { const q: [V3, V3, V3, V3] = [[w(u), h(u), R + s * 0.16], [w(v), h(v), R + s * 0.16], [w(v), h(v) + 0.42, R + s * 0.16], [w(u), h(u) + 0.42, R + s * 0.16]]; t.plain.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], UV, [i % 2 ? '#a8442e' : '#9a3a24'], [1]); }
    t.plain.quad([[w(u), h(u) + 0.42, R + 0.16], [w(v), h(v) + 0.42, R + 0.16], [w(v), h(v) + 0.42, R - 0.16], [w(u), h(u) + 0.42, R - 0.16]], UV, ['#3a8a6a'], [1], [0, 1, 0]);
  }
  // 脊上的寶塔、兩隻青龍
  t.plain.cyl(0, 6.7, R, 0.28, 0.2, 0.7, 8, '#e2b14a'); t.plain.cyl(0, 7.4, R, 0.24, 0.05, 0.5, 8, '#c83a2a');
  for (const s of [-1, 1]) for (let k = 0; k < 8; k += 1) t.plain.box(s * (0.9 + k * 0.24), 6.98 + Math.sin(k * 0.9) * 0.18 + (k === 0 ? 0.22 : 0), R, 0.27, 0.24 - k * 0.014, 0.2, { color: k ? '#2f8a5a' : '#e2b14a' });
  // 封火山牆：前高後低的馬鞍形，黑瓦壓頂
  for (const s of [-1, 1]) {
    const X = s * 5.35;
    const M = 26;
    const crest = (k: number) => { const v = k / M; return 5.1 + 1.5 * Math.sin(v * Math.PI) + 0.62 * Math.sin(v * Math.PI * 3) + (v < 0.06 || v > 0.94 ? 0.35 : 0); };
    for (let k = 0; k < M; k += 1) {
      const [z0, z1] = [F + 1.3 - (k / M) * 9.2, F + 1.3 - ((k + 1) / M) * 9.2];
      const m = (crest(k) + crest(k + 1)) / 2;
      t.plain.box(X, m / 2, (z0 + z1) / 2, 0.55, m, z0 - z1 + 0.01, { color: '#f2efe8', ao: 0.86 });
      t.plain.box(X, m + 0.1, (z0 + z1) / 2, 0.84, 0.22, z0 - z1 + 0.03, { color: '#3a3a42', top: '#5a5a62' });
      t.plain.box(X, m - 0.3, (z0 + z1) / 2, 0.58, 0.1, z0 - z1 + 0.01, { color: '#5a7fa0' });
      t.ashlar.box(X, 0.5, (z0 + z1) / 2, 0.62, 1, z0 - z1 + 0.01, { color: '#c2bba9' });
    }
    // 兩邊的廂房：白牆、圓窗
    t.plain.box(s * 6.7, 2, F - 3.4, 2.4, 4, 6.4, { color: '#f2efe8', ao: 0.8 });
    t.ashlar.box(s * 6.7, 0.5, F - 3.4, 2.5, 1, 6.5, { color: '#c2bba9' });
    t.plain.box(s * 6.7, 4.1, F - 3.4, 2.8, 0.24, 6.8, { color: '#3a3a42', top: '#5a5a62' });
    t.plain.box(s * 6.7, 3.6, F - 0.18, 2.42, 0.14, 0.06, { color: '#5a7fa0' });
    for (let k = 0; k < 14; k += 1) { const a = (k / 14) * Math.PI * 2; t.plain.box(s * 6.7 + Math.sin(a) * 0.5, 2.3 + Math.cos(a) * 0.5, F - 0.17, 0.24, 0.24, 0.08, { color: '#8a3a2a' }); }
    t.plain.cyl(s * 6.7, 2.3, F - 0.19, 0.01, 0.01, 0.01, 3, '#2e2420'); t.plain.box(s * 6.7, 2.3, F - 0.2, 0.86, 0.86, 0.04, { color: '#2e2420' });
    for (let k = -1; k <= 1; k += 1) t.plain.box(s * 6.7 + k * 0.24, 2.3, F - 0.16, 0.06, 0.9, 0.04, { color: '#c9a24a' });
    // 紅燈籠、石獅
    t.lamp.cyl(s * 2.9, 3.05, F + 0.75, 0.24, 0.24, 0.42, 12, '#ff5a3a', 1, '#ff5a3a');
    t.plain.cyl(s * 2.9, 3.46, F + 0.75, 0.17, 0.12, 0.07, 10, '#f2d27a'); t.plain.cyl(s * 2.9, 2.99, F + 0.75, 0.12, 0.17, 0.07, 10, '#f2d27a');
    const q = t.world(s * 2.9, 3, F + 1);
    lampsAt.push({ x: q[0], y: q[1], z: q[2], r: 1.1 });
    const lion = t.world(s * 3.4, 0, F + 2.6);
    t.ashlar.box(s * 3.4, 0.42, F + 2.6, 0.8, 0.7, 1.1, { color: '#b4ac9e' });
    t.ashlar.box(s * 3.4, 1.06, F + 2.45, 0.5, 0.62, 0.7, { color: '#cfc8b9' }); t.ashlar.box(s * 3.4, 1.52, F + 2.8, 0.58, 0.54, 0.54, { color: '#d8d1c3' }); t.ashlar.box(s * 3.4, 1.42, F + 3.1, 0.34, 0.24, 0.16, { color: '#c4bdae' });
    for (const e of [-1, 1]) t.plain.box(s * 3.4 + e * 0.15, 1.62, F + 3.08, 0.08, 0.08, 0.03, { color: '#3a3430' });
    solid.push({ x: lion[0], z: lion[2], r: 0.7 });
  }
  { const q = t.world(0, 0, F + 1.4); pools.push([q[0], y + 0.14, q[2], 5, 0.7]); }
}
// 廟埕的天公爐
export const CENSER = { x: TEMPLE.x, z: TEMPLE.z - 5.6 } as const;
export function censer(t: Parts): void {
  t.at(CENSER.x, TEMPLE.y + 0.12, CENSER.z, Math.PI);
  for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [0, 0.42]] as const) t.plain.box(x, 0.2, z, 0.14, 0.42, 0.14, { color: '#5a4a2e' });
  t.plain.cyl(0, 0.4, 0, 0.5, 0.68, 0.42, 14, '#7a663c', 0.8, '#d8c8a8');
  t.plain.cyl(0, 0.8, 0, 0.72, 0.72, 0.07, 14, '#a88a4a');
  for (const x of [-0.72, 0.72]) t.plain.box(x, 0.98, 0, 0.1, 0.42, 0.24, { color: '#8a7444' });
  for (let k = 0; k < 5; k += 1) t.plain.cyl(-0.16 + k * 0.08, 0.82, (k % 2) * 0.1, 0.012, 0.012, 0.4, 5, '#c83a2a');
}

// ═══ 枕戈待旦的白牆、碉堡 ═══
export function slogan(t: Parts): void {
  const y = Math.max(SLOGAN.y, landAt(SLOGAN.x, SLOGAN.z) + 0.2);
  t.at(SLOGAN.x, y, SLOGAN.z, SLOGAN.ry);
  t.ashlar.box(0, 1.2, -0.4, 13.4, 6.4, 0.6, { color: '#c4c0b4' });
  sign(t.sign, 'slogan', 0, 2.2, -0.06, 12.8);
  for (const x of [-5, 0, 5]) t.ashlar.box(x, -0.6, -1.2, 0.6, 5, 1.4, { color: '#9a968c' });
}
export function bunker(t: Parts, solid: Solid): void {
  const s = LENGTH - 1.2;
  t.on(s, DECK_RIGHT + 2.6, -Math.PI / 2, 0);
  const R = 2.3;
  for (let k = 0; k < 8; k += 1) {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    const [cx, cz] = [Math.sin(a) * R * 0.92, Math.cos(a) * R * 0.92];
    const b = t.world(cx, 0, cz);
    for (const g of [t.ashlar, t.plain]) g.at(b[0], 0, b[2], t.ry + a);
    const camo = ['#8a8a72', '#6a6e52', '#8a8a72', '#9a8a62'][k % 4]!;
    t.ashlar.box(0, 0.5, 0, 1.86, 1.3, 0.5, { color: camo, ao: 0.7 });
    t.ashlar.box(0, 1.78, 0, 1.86, 0.62, 0.5, { color: ['#6a6e52', '#8a8a72', '#9a8a62', '#8a8a72'][k % 4]! });
    for (const x of [-0.76, 0.76]) t.ashlar.box(x, 1.3, 0, 0.36, 0.4, 0.5, { color: camo });
    t.plain.box(0, 1.3, -0.1, 1.2, 0.36, 0.1, { color: '#15171f' });
  }
  t.on(s, DECK_RIGHT + 2.6, -Math.PI / 2, 0);
  t.ashlar.cyl(0, 2.05, 0, R * 1.16, R * 1.02, 0.36, 8, '#7a7a64', 0.8, '#7d8a5c');
  const q = t.world(0, 0, 0);
  solid.push({ x: q[0], z: q[2], r: 2.6 });
}

// ═══ 山坡上的草、灌木、矮樹 ═══
export function greenery(p: Plants, r: Rand, mobile: boolean): void {
  const clear = (x: number, z: number) => {
    const n = nearest(x, z);
    if (n.dist < halfWidth(n.s) + 1.6) return false;
    // 坑道口前面的廣場、房子、廟、海堤
    if (z > ZS - 0.4 && n.s > -40 && n.s < 30 && n.lat > -27 && n.lat < (n.s < 13 ? 19 : 6)) return false;
    if (z < ZN + 0.6 && x < 16) return false;
    if (Math.abs(x - TEMPLE.x) < 10 && Math.abs(z - TEMPLE.z) < 8.6) return false;
    return inland(x, z) > 1.5;
  };
  // 從起點看媽祖像的那條線上不要長高的東西
  const seen = (x: number, z: number) => { const [dx, dz] = [x + 16, z - 14]; const k = Math.atan2(dx, -dz); return k > 0.66 && k < 0.98 && Math.hypot(dx, dz) < 90; };
  const G = ['#d8e0a8', '#c8d490', '#e6dfa4', '#b8cc84'];
  for (let i = 0, n = 0; i < 9000 && n < (mobile ? 700 : 1700); i += 1) {
    const [x, z] = [-40 + r() * 92, 26 - r() * 82];
    if (!clear(x, z)) continue;
    const y = landAt(x, z);
    tuft(p.grass, r, x, y - 0.05, z, 0.8 + r() * 0.5, 0.4 + r() * 0.4, pick(G, r()), 3);
    n += 1;
  }
  const bush = (x: number, z: number, k: number, y = landAt(x, z)) => blob(p.green, { x, y: y + k * 0.35, z, rx: k, ry: k * 0.72, n: Math.round(16 + k * 9), size: 0.95, tones: ['#dfe8b8', '#c6d89a', '#eef0c8', '#b4cc8c'] }, r);
  for (let i = 0, n = 0; i < 2400 && n < (mobile ? 60 : 120); i += 1) {
    const [x, z] = [-42 + r() * 96, 26 - r() * 84];
    if (!clear(x, z) || (seen(x, z) && r() < 0.8)) continue;
    bush(x, z, seen(x, z) ? 0.6 : 0.8 + r() * 0.9);
    n += 1;
  }
  // 崖頂往下垂的一叢
  for (let i = 0; i < 26; i += 1) { const x = -27 + i * 1.25 + r(); if (x < 4) bush(x, ZS - 0.7 - r(), 0.55 + r() * 0.4, ridge(x, ZS - 2.4) - 0.35); }
  for (let i = 0; i < 24; i += 1) { const x = -34 + i * 1.7 + r(); bush(x, ZN + 1 + r(), 0.6 + r() * 0.5, ridge(x, ZN + 2.4) - 0.3); }
  // 矮樹：相思樹那種圓圓的
  const tree = (x: number, z: number, H: number) => {
    const y = landAt(x, z) - 0.1;
    const lean = r() * 0.8 - 0.4;
    limb(p.bark, new Vector3(x, y, z), new Vector3(x + lean, y + H * 0.55, z), 0.17, 0.1, '#b0a294');
    for (let k = 0; k < 4; k += 1) { const a = k * 1.6 + r(); blob(p.green, { x: x + lean + Math.cos(a) * H * 0.24, y: y + H * (0.68 + r() * 0.16), z: z + Math.sin(a) * H * 0.24, rx: H * 0.3, ry: H * 0.2, n: 26, size: 1.1, tones: ['#d2e0a8', '#bcd090', '#e4ecc0'] }, r); }
  };
  for (const [x, z, H] of [[-13.6, -4.4, 4], [-22, -2.6, 4.6], [-33, 2, 5], [9.6, 14, 4.4], [17, 20, 4.8], [-18, -14, 4.4], [-13, -22, 4], [-30, -30, 4.6], [-19, -40, 4.2], [8, -38, 3.8], [33, -44, 4.4], [41, -42, 4.2], [10.4, -45.5, 3.6], [36.5, -50, 3.6], [80, -24, 4.4]] as const) tree(x, z, H);
  // 對岸的岬角：一團一團的樹叢
  for (let i = 0; i < (mobile ? 45 : 90); i += 1) { const [a, d] = [r() * 6.28, 12 + r() * 18]; const [x, z] = [STATUE.x + Math.cos(a) * d, STATUE.z + Math.sin(a) * d * 1.3]; if (inland(x, z) > 4) blob(p.green, { x, y: landAt(x, z) + 0.6, z, rx: 1.8 + r() * 1.4, ry: 1.2, n: 16, size: 2.2, tones: ['#c6d89a', '#b4cc8c', '#dfe8b8'] }, r); }
}

// ═══ 海鷗、遠遠的客輪和漁船 ═══
export function gull(): BufferGeometry {
  const g = new Geo();
  g.box(0, 0, 0, 0.13, 0.12, 0.42, { color: '#f6f6f2' });
  g.box(0, 0.05, 0.25, 0.1, 0.1, 0.14, { color: '#ffffff' });
  g.box(0, 0.04, 0.35, 0.04, 0.035, 0.09, { color: '#e8a030' });
  for (const s of [-1, 1]) {
    g.quad([[s * 0.05, 0.03, 0.12], [s * 0.42, 0.03, 0.1], [s * 0.42, 0.03, -0.08], [s * 0.05, 0.03, -0.12]], UV, ['#cfd6dc'], [1], [0, 1, 0]);
    g.quad([[s * 0.42, 0.03, 0.1], [s * 0.86, 0.03, -0.1], [s * 0.8, 0.03, -0.17], [s * 0.42, 0.03, -0.08]], UV, ['#9aa4ae'], [1], [0, 1, 0]);
  }
  return g.build();
}
// 白色的客貨船：船頭朝 +x，長 30
export function ferry(g: Geo, lamp: Geo): void {
  const slab = (x0: number, x1: number, y0: number, y1: number, w: number, c: string) => g.box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, w, { color: c });
  slab(-15, 11, -1, 1, 6, '#1f4a7a'); slab(-15, 12, 1, 3.4, 6.2, '#f4f4f0');
  for (let k = 0; k < 5; k += 1) { slab(11 + k * 0.9, 12 + k * 0.9, -0.8 + k * 0.4, 1, 5.4 - k * 1.1, '#1f4a7a'); slab(12 + k * 0.9, 13 + k * 0.9, 1, 3.5 + k * 0.1, 5.4 - k * 1.1, '#f4f4f0'); }
  slab(-13, 6, 3.4, 5.6, 5.4, '#ffffff'); slab(-11, 4, 5.6, 7.4, 4.8, '#f4f4f0'); slab(0.5, 4.6, 7.4, 9, 4.6, '#ffffff'); slab(-8.5, -5.5, 7.4, 10.4, 2.2, '#c83a2a');
  for (const [y, x0, x1, z] of [[2.4, -13, 10, 3.13], [4.6, -12, 5, 2.73], [6.6, -10, 3, 2.43]] as const) for (let x = x0; x < x1; x += 1.7) for (const s of [-1, 1]) lamp.box(x, y, s * z, 0.9, 0.62, 0.06, { color: '#ffffff' });
}
export function fishingBoat(g: Geo, lamp: Geo): void {
  g.box(0, 0.4, 0, 7, 1.4, 2.2, { color: '#2f6a8a' }); g.box(3.9, 0.7, 0, 1.2, 1.2, 1.2, { color: '#2f6a8a' }); g.box(-1.4, 2, 0, 2.4, 2, 1.7, { color: '#f0eee6' });
  g.box(1, 2.8, 0, 0.12, 3.6, 0.12, { color: '#8a8a88' }); g.box(1, 4, 0, 5.4, 0.08, 0.08, { color: '#8a8a88' });
  for (let k = 0; k < 6; k += 1) lamp.box(-1.4 + k * 0.96, 3.75, 0, 0.42, 0.42, 0.42, { color: '#ffffff' });
}
