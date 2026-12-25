// 千本鳥居自己的東西：石板和石階、鳥居隧道、狐狸、奧社、整片樹林。
import { Vector3, type BufferGeometry } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { BLACK, blob, mapleTree, torii, tuft, type Lamp, type Plants } from '../build';
import { Geo } from '../geo';
import { TEXT_COLUMNS } from '../textures';
import { LENGTH, PATH, SHRINE_S, TUNNEL, frameAt, groundAt, halfWidth, heightAt, nearest, toWorld } from './inariPath';

const RED = ['#ea5a34', '#e4522e', '#ef653d', '#dd4d2b', '#ec6a43', '#d5573a'];

// ── 石板、石階、路緣石 ──
export function paving(g: Geo): void {
  const r = seeded(311);
  const tones = ['#b9b3a8', '#aaa498', '#c4beb2', '#b0a99c', '#a39d92'];
  const DEPTH = 0.42;
  for (let s = -9; s < SHRINE_S - 2.6; s += DEPTH) {
    const f = frameAt(s + DEPTH / 2);
    const y = heightAt(s + DEPTH / 2);
    g.at(f.x, y, f.z, Math.atan2(-f.tx, -f.tz));
    // 一排三、四塊，寬度不一樣
    let x = -1.55;
    while (x < 1.5) {
      let w = 0.62 + r() * 0.62;
      if (1.55 - (x + w) < 0.45) w = 1.55 - x;
      const lift = r() * 0.014;
      const tone = tones[Math.floor(r() * tones.length)]!;
      g.box(x + w / 2, -0.17 + lift, 0, w - 0.02, 0.36, DEPTH - 0.012, { color: tone, ao: 0.62, noBottom: true });
      x += w;
    }
  }
  for (let s = 12.4; s < 63; s += 0.86) {
    for (const side of [-1, 1]) {
      const f = frameAt(s);
      g.at(f.x, heightAt(s), f.z, Math.atan2(-f.tx, -f.tz) + (r() - 0.5) * 0.08);
      g.box(side * (1.72 + r() * 0.05), -0.06 + r() * 0.05, 0, 0.24, 0.42, 0.8, { color: tones[Math.floor(r() * tones.length)]!, ao: 0.6, top: r() < 0.4 ? '#98a27c' : '#b5afa2', noBottom: true });
    }
  }
}

// 隧道裡面的半寬
const HALF_IN = 1.42;

export function toriiRow(g: Geo, text: Geo, lamps: Geo, lampsAt: Lamp[]): void {
  const r = seeded(77);
  let i = 0;
  for (let s = TUNNEL.from; s < TUNNEL.to; s += 0.64) {
    const f = frameAt(s);
    const y = heightAt(s) - 0.04;
    const ry = Math.atan2(-f.tx, -f.tz) + (r() - 0.5) * 0.02;
    const H = 3.3 + (r() - 0.5) * 0.12;
    // 有新漆的、也有褪色的
    const red = r() < 0.13 ? '#cf6d50' : RED[Math.floor(r() * RED.length)]!;
    const radius = 0.125 + r() * 0.025;
    g.at(f.x, y, f.z, ry);
    torii(g, HALF_IN, H, radius, red, BLACK);
    // 背面（下山時看得到）的字：左邊奉納、右邊日期
    text.at(f.x, y, f.z, ry + Math.PI);
    const n = Math.floor(r() * (TEXT_COLUMNS / 2));
    [[-HALF_IN, n * 2], [HALF_IN, n * 2 + 1]].forEach(([x = 0, col = 0]) => {
      const w = 0.2;
      const z = radius + 0.006;
      const [u0, u1] = [col / TEXT_COLUMNS, (col + 1) / TEXT_COLUMNS];
      text.quad([[x - w / 2, 0.75, z], [x + w / 2, 0.75, z], [x + w / 2, 2.2, z], [x - w / 2, 2.2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], ['#ffffff'], [1]);
    });
    // 每八座掛一盞小燈
    if (i % 8 === 4) {
      const side = i % 16 === 4 ? -1 : 1;
      g.at(f.x, y, f.z, ry);
      g.box(side * 1.16, 2.38, 0, 0.22, 0.03, 0.22, { color: BLACK });
      g.box(side * 1.16, 2.08, 0, 0.2, 0.03, 0.2, { color: BLACK });
      g.box(side * 1.28, 2.41, 0, 0.3, 0.03, 0.03, { color: BLACK });
      lamps.at(f.x, y, f.z, ry);
      lamps.box(side * 1.16, 2.23, 0, 0.17, 0.27, 0.17, { color: '#ffffff' });
      const p = toWorld(s, side * 0.85);
      lampsAt.push({ x: p.x, y: y + 2.15, z: p.z, r: 1 });
    }
    i += 1;
  }
}

// ── 狐狸：坐著的白狐，圍紅色圍兜，用小方塊堆 ──
const inEll = (x: number, y: number, z: number, c: readonly [number, number, number], r: readonly [number, number, number]) => ((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2 < 1;
function foxAt(x: number, y: number, z: number, gem: boolean): string | null {
  const ax = Math.abs(x);
  const white = y < 0.2 ? '#d8d0c4' : y < 0.5 ? '#e9e2d7' : '#f6f1e8';
  // 臉
  if (inEll(x, y, z, [0, 0.855, 0.355], [0.032, 0.03, 0.035])) return '#2a2220';
  if (gem && inEll(x, y, z, [0, 0.775, 0.3], [0.055, 0.05, 0.05])) return '#e7b23c';
  if (ax > 0.068 && ax < 0.145 && y > 0.895 + (ax - 0.068) * 0.5 && y < 0.93 + (ax - 0.068) * 0.5 && z > 0.13 && inEll(x, y, z, [0, 0.9, 0.09], [0.185, 0.145, 0.165])) return '#8a2a20';
  if (inEll(x, y, z, [0, 0.838, 0.25], [0.07, 0.055, 0.125])) return '#fbf7f0';
  if (inEll(x, y, z, [0, 0.9, 0.09], [0.182, 0.142, 0.16])) return white;
  // 耳朵
  const ear = (y - 0.955) / 0.215;
  if (ear > 0 && ear < 1 && Math.abs(ax - 0.118 - ear * 0.012) < 0.078 * (1 - ear * 0.9) && Math.abs(z - 0.05) < 0.045 * (1 - ear * 0.5)) return z > 0.06 && ear < 0.62 && Math.abs(ax - 0.118) < 0.036 * (1 - ear) ? '#c8463a' : white;
  // 圍兜
  if (y > 0.56 && y < 0.76 && z > -0.02 && inEll(x, y, z, [0, 0.6, 0.1], [0.185, 0.24, 0.165])) return y > 0.735 ? '#f0c45a' : y < 0.585 ? '#a52619' : '#d8382a';
  if (inEll(x, y, z, [0, 0.7, 0.07], [0.115, 0.17, 0.115])) return white;
  // 身體、後腿
  if (inEll(x, y, z, [0, 0.46, 0.0], [0.165, 0.33, 0.18])) return white;
  if (inEll(x, y, z, [0, 0.22, -0.12], [0.215, 0.24, 0.25])) return white;
  if (ax > 0.1 && inEll(ax, y, z, [0.17, 0.15, -0.02], [0.08, 0.16, 0.19])) return white;
  // 前腳
  if (y < 0.5 && Math.hypot(ax - 0.085, z - 0.17) < 0.052) return white;
  if (y < 0.075 && ax > 0.03 && ax < 0.15 && z > 0.12 && z < 0.27) return '#efe8dd';
  // 尾巴：往上彎的火焰形
  for (let k = 0; k <= 10; k += 1) {
    const t = k / 10;
    const ty = 0.12 + t * 0.95;
    const tz = -0.36 - Math.sin(t * Math.PI) * 0.1 + t * t * 0.1;
    const rr = 0.055 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.085;
    if (inEll(x, y, z, [0, ty, tz], [rr * 0.9, 0.085, rr])) return t > 0.72 ? '#ffffff' : white;
  }
  return null;
}
export function fox(gem: boolean): BufferGeometry {
  const size = 0.035;
  const g = new Geo();
  g.voxels([20, 36, 29], size, [-10 * size, 0, -0.6], (x, y, z) => foxAt(x, y, z, gem));
  return g.build();
}
// 台座
export function pedestal(g: Geo): void {
  g.box(0, 0.12, 0, 1.3, 0.34, 1.5, { color: '#a39d92', ao: 0.55, noBottom: true });
  g.box(0, 0.52, 0, 0.96, 0.5, 1.16, { color: '#b9b3a8', ao: 0.7, noBottom: true });
  g.box(0, 0.84, 0, 1.12, 0.16, 1.32, { color: '#c8c2b7', ao: 0.8 });
}
export const PEDESTAL_H = 0.92;

// ── 奧社：石台、朱紅的柱子和欄杆、白牆、往前流下來的檜皮屋頂、注連繩、鈴、賽錢箱 ──
export function shrine(g: Geo, stone: Geo, lamps: Geo, paper: Geo, base: { x: number; y: number; z: number; ry: number }, lampsAt: Lamp[]): void {
  const at = (gg: Geo) => gg.at(base.x, base.y, base.z, base.ry);
  at(g); at(stone); at(lamps); at(paper);
  const red = '#dd4529';
  stone.box(0, 0.12, 0, 6.2, 0.7, 4.6, { color: '#aaa498', ao: 0.6, noBottom: true });
  stone.box(0, 0.52, 0, 5.8, 0.16, 4.2, { color: '#c4beb2' });
  for (let i = 0; i < 3; i += 1) stone.box(0, 0.02 + i * 0.17, 2.95 - i * 0.28, 2.6, 0.2, 0.34, { color: '#bdb7ab', ao: 0.7, noBottom: true });
  const F = 0.6;
  // 高床、前面的階梯
  g.box(0, F + 0.42, -0.35, 4.4, 0.14, 2.5, { color: '#c98f5a', along: true, ao: 0.8 });
  for (const x of [-2, -0.7, 0.7, 2]) for (const z of [-1.4, 0.7]) g.cyl(x, F, z, 0.09, 0.09, 0.4, 8, red, 0.7);
  for (let i = 0; i < 3; i += 1) g.box(0, F + 0.08 + i * 0.13, 1.28 - i * 0.2, 1.5, 0.09, 0.24, { color: '#b87c4a', along: true });
  // 柱子、梁
  const y0 = F + 0.49;
  const wallH = 1.75;
  for (const x of [-1.75, -0.62, 0.62, 1.75]) { g.cyl(x, y0, -1.3, 0.085, 0.085, wallH, 8, red); g.cyl(x, y0, 0.1, 0.085, 0.085, wallH, 8, red, 0.85); }
  for (const x of [-1.75, 1.75]) g.cyl(x, 0.6, 1.5, 0.095, 0.095, wallH + 0.55, 8, red, 0.75);
  for (const z of [-1.3, 0.1]) for (const y of [0.1, wallH - 0.32, wallH - 0.02]) g.box(0, y0 + y, z, 3.75, 0.13, 0.13, { color: red, along: true });
  g.box(0, 0.6 + wallH + 0.4, 1.5, 4.3, 0.17, 0.14, { color: red, along: true });
  for (const x of [-1.75, 1.75]) {
    g.box(x, y0 + wallH - 0.02, 0.1, 0.12, 0.13, 2.9, { color: red });
    g.box(x, y0 + 0.1, -0.6, 0.12, 0.13, 1.5, { color: red });
  }
  // 白牆、正面的格子門
  g.box(0, y0 + wallH / 2, -1.3, 3.5, wallH, 0.05, { color: '#f4ede2', ao: 0.8 });
  for (const x of [-1.75, 1.75]) g.box(x, y0 + wallH / 2, -0.6, 0.05, wallH, 1.4, { color: '#f4ede2', ao: 0.8 });
  for (const x of [-1.19, 1.19]) {
    g.box(x, y0 + wallH / 2 - 0.1, 0.09, 1.02, wallH - 0.2, 0.04, { color: '#f4ede2', ao: 0.8 });
    for (let k = 0; k < 7; k += 1) g.box(x - 0.42 + k * 0.14, y0 + 0.88, 0.13, 0.045, 0.85, 0.04, { color: '#3f7a5c' });
  }
  g.box(0, y0 + wallH / 2 - 0.16, 0.0, 1.14, wallH - 0.32, 0.04, { color: '#5a3322' });
  for (let k = 0; k < 6; k += 1) g.box(-0.45 + k * 0.18, y0 + 0.72, 0.05, 0.035, 1.35, 0.05, { color: '#8a4a2c' });
  for (let k = 0; k < 5; k += 1) g.box(0, y0 + 0.2 + k * 0.27, 0.055, 1.1, 0.03, 0.04, { color: '#8a4a2c' });
  for (const x of [-0.5, 0.5]) g.box(x, y0 + 0.75, 0.1, 0.07, 0.1, 0.03, { color: '#e7b23c' });
  // 欄杆
  for (const x of [-2.12, 2.12]) {
    g.box(x, y0 + 0.42, -0.35, 0.07, 0.07, 2.5, { color: red });
    g.box(x, y0 + 0.2, -0.35, 0.05, 0.05, 2.5, { color: red });
    for (const z of [-1.5, -0.7, 0.1, 0.85]) g.cyl(x, y0, z, 0.045, 0.045, 0.52, 6, red);
  }
  for (const s of [-1, 1]) {
    g.box(s * 1.48, y0 + 0.42, 0.85, 1.28, 0.07, 0.07, { color: red, along: true });
    g.box(s * 1.48, y0 + 0.2, 0.85, 1.28, 0.05, 0.05, { color: red, along: true });
    g.cyl(s * 0.84, y0, 0.85, 0.055, 0.055, 0.6, 6, red);
    g.cyl(s * 0.84, y0 + 0.6, 0.85, 0.075, 0.02, 0.14, 6, '#e7b23c');
  }
  // 屋頂：從屋脊往前流（流造），兩端微微翹
  const prof: [number, number][] = [[-2.35, 2.42], [-1.75, 2.72], [-1.15, 3.12], [-0.62, 3.62], [-0.1, 3.16], [0.55, 2.8], [1.3, 2.52], [2.2, 2.34]];
  const HALF = 2.75;
  const SEG = 26;
  const ry = (z: number, y: number, x: number) => y + F + Math.abs(x / HALF) ** 3 * 0.2 * (1 + Math.abs(z) * 0.1);
  for (let i = 0; i < prof.length - 1; i += 1) for (let k = 0; k < SEG; k += 1) {
    const [za, ya] = prof[i]!;
    const [zb, yb] = prof[i + 1]!;
    const xa = (k / SEG) * 2 * HALF - HALF;
    const xb = ((k + 1) / SEG) * 2 * HALF - HALF;
    const front = i >= 3;
    const tone = ['#6b5546', '#654f41', '#705948', '#69533f'][(i * 3 + k * 7 + (k >> 2)) % 4]!;
    const p = (x: number, z: number, y: number, d: number): [number, number, number] => [x, ry(z, y, x) - d, z];
    const uv: [number, number][] = [[xa * 2, i], [xb * 2, i], [xb * 2, i + 1], [xa * 2, i + 1]];
    g.quad([p(xa, zb, yb, 0), p(xb, zb, yb, 0), p(xb, za, ya, 0), p(xa, za, ya, 0)], uv, [tone], front ? [0.9, 0.9, 1.08, 1.08] : [1]);
    g.quad([p(xa, za, ya, 0.16), p(xb, za, ya, 0.16), p(xb, zb, yb, 0.16), p(xa, zb, yb, 0.16)], uv, ['#c9583c'], [0.7]);
    // 屋簷的邊
    if (i === prof.length - 2) g.quad([p(xa, zb, yb, 0.2), p(xb, zb, yb, 0.2), p(xb, zb, yb, 0), p(xa, zb, yb, 0)], [[0, xa], [0, xb], [0.2, xb], [0.2, xa]], ['#8a6a50'], [1]);
    if (i === 0) g.quad([p(xb, za, ya, 0.2), p(xa, za, ya, 0.2), p(xa, za, ya, 0), p(xb, za, ya, 0)], [[0, xa], [0, xb], [0.2, xb], [0.2, xa]], ['#8a6a50'], [1]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i += 1) {
    const [za, ya] = prof[i]!;
    const [zb, yb] = prof[i + 1]!;
    const x = s * HALF;
    const a = ry(za, ya, x);
    const b = ry(zb, yb, x);
    const o = s * 0.02;
    const pts: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]] = s > 0
      ? [[x + o, b - 0.26, zb], [x + o, a - 0.26, za], [x + o, a + 0.03, za], [x + o, b + 0.03, zb]]
      : [[x + o, a - 0.26, za], [x + o, b - 0.26, zb], [x + o, b + 0.03, zb], [x + o, a + 0.03, za]];
    g.quad(pts, [[0, 0], [0, 1], [0.3, 1], [0.3, 0]], [red], [1]);
  }
  // 屋脊、千木、鰹木
  g.box(0, F + 3.72, -0.62, HALF * 2 + 0.2, 0.2, 0.26, { color: '#4a3a30', along: true });
  for (const s of [-1, 1]) {
    g.box(s * (HALF + 0.1), F + 3.76, -0.62, 0.07, 0.26, 0.32, { color: '#e7b23c' });
    for (const t of [-1, 1]) {
      g.at(base.x, base.y, base.z, base.ry);
      g.m.multiply(new Geo().at(s * (HALF - 0.12), F + 4.02, -0.62, 0, t * 0.75).m);
      g.box(0, 0, 0, 0.09, 1.0, 0.13, { color: '#4a3a30' });
      g.box(0, 0.5, 0, 0.1, 0.05, 0.14, { color: '#e7b23c' });
      at(g);
    }
  }
  for (const x of [-1.5, -0.5, 0.5, 1.5]) { g.box(x, F + 3.9, -0.62, 0.17, 0.17, 0.72, { color: '#5a473a' }); for (const s of [-1, 1]) g.box(x, F + 3.9, -0.62 + s * 0.37, 0.18, 0.18, 0.03, { color: '#e7b23c' }); }
  // 注連繩和紙垂
  const ropeY = (x: number) => 0.6 + wallH + 0.22 - (1 - (x / 1.7) ** 2) * 0.16;
  for (let k = 0; k < 22; k += 1) {
    const x = -1.65 + k * 0.157;
    const fat = 0.1 + (1 - Math.abs(x) / 1.7) * 0.08;
    g.box(x, ropeY(x), 1.62, 0.15, fat, fat, { color: k % 2 ? '#d9bf7c' : '#c6a862' });
  }
  for (const x of [-1.15, -0.4, 0.4, 1.15]) for (let k = 0; k < 4; k += 1) {
    const w = 0.13;
    const xx = x + (k % 2 ? 0.06 : -0.02);
    const y = ropeY(x) - 0.12 - k * 0.12;
    paper.quad([[xx - w / 2, y - 0.13, 1.66], [xx + w / 2, y - 0.13, 1.66], [xx + w / 2, y, 1.66], [xx - w / 2, y, 1.66]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  }
  // 鈴和紅白的繩子、賽錢箱
  g.cyl(0, 0.6 + wallH - 0.1, 1.4, 0.1, 0.12, 0.16, 8, '#e7b23c', 0.8, '#e7b23c');
  for (let k = 0; k < 12; k += 1) g.cyl(0, 1.02 + k * 0.105, 1.4, 0.04, 0.04, 0.105, 6, k % 2 ? '#f6f1e8' : '#d8382a');
  g.box(0, 0.88, 1.78, 1.15, 0.52, 0.5, { color: '#7a4a2c', along: true, ao: 0.7 });
  g.box(0, 1.16, 1.78, 1.25, 0.06, 0.6, { color: '#8f5a36', along: true });
  for (let k = 0; k < 7; k += 1) g.box(-0.48 + k * 0.16, 1.2, 1.78, 0.05, 0.04, 0.5, { color: '#5c3620' });
  // 兩邊的紅燈籠
  for (const s of [-1, 1]) {
    lamps.cyl(s * 2.05, 1.86, 1.62, 0.17, 0.25, 0.14, 10, '#ffffff');
    lamps.cyl(s * 2.05, 2.0, 1.62, 0.25, 0.25, 0.24, 10, '#ffffff');
    lamps.cyl(s * 2.05, 2.24, 1.62, 0.25, 0.17, 0.14, 10, '#ffffff');
    g.cyl(s * 2.05, 2.38, 1.62, 0.13, 0.13, 0.06, 8, BLACK, 1, BLACK);
    g.cyl(s * 2.05, 1.81, 1.62, 0.13, 0.13, 0.05, 8, BLACK, 1, BLACK);
    const v = new Vector3(s * 2.05, 2.1, 1.9).applyMatrix4(g.m);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.3 });
  }
}

export function forest(p: Plants, solid: { x: number; z: number; r: number }[]): void {
  const r = seeded(2027);
  const taken: { x: number; z: number; r: number }[] = [...solid];
  const free = (x: number, z: number, rr: number) => taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + rr) ** 2);
  // 楓樹：先放廣場、隧道口、奧社旁邊這幾棵取景用的，再沿路隨機
  const maples: [number, number, number, number][] = [[7.5, -6.2, 6, 2.5], [12.5, 4.6, 5.6, 2.3], [15.5, -4.3, 5.4, 2.1], [22, -4.6, 5.8, 2.3], [34, -4.4, 5.6, 2.2], [46, -4.6, 5.8, 2.3], [58, -4.6, 5.6, 2.3], [LENGTH - 6, 7.2, 6.4, 2.7], [LENGTH - 4, -7.3, 6.2, 2.6], [LENGTH + 2, 3.8, 6.6, 2.5]];
  for (const [s, lat, H, spread] of maples) {
    const q = toWorld(s, lat);
    mapleTree(PATH, p, q.x, q.z, H, spread, r);
    taken.push({ ...q, r: 1.6 });
  }
  for (let i = 0; i < 60; i += 1) {
    const ms = r() * (LENGTH + 6) - 3;
    // 陽光從右邊來：隧道右邊不要種，光才照得進柱子中間
    const q = toWorld(ms, (r() < 0.5 || (ms > 12 && ms < 60) ? -1 : 1) * (4 + r() * 12));
    if (nearest(q.x, q.z).dist < halfWidth(nearest(q.x, q.z).s) + 2.4 || !free(q.x, q.z, 2.4)) continue;
    mapleTree(PATH, p, q.x, q.z, 4.8 + r() * 2.2, 1.8 + r() * 0.8, r);
    taken.push({ ...q, r: 1.7 });
    if (i > 26) break;
  }
  // 杉樹：直直的高樹幹，葉子在很上面
  const cedarTones = ['#ffffff', '#e6f2e0', '#d2e6d6', '#f2ffe6'];
  for (let i = 0; i < 520; i += 1) {
    const x = -34 + r() * 70;
    const z = 30 - r() * 112;
    const near = nearest(x, z);
    const d = near.dist - halfWidth(near.s);
    if (d < 2.6 || near.dist > 27 || !free(x, z, 1.25)) continue;
    // 右邊是側面、高空視角站的地方：留空，只零星幾棵
    if (near.lat > 0 && near.s > 6 && near.s < LENGTH - 2 && near.dist < 12 && r() < 0.86) continue;
    const y = groundAt(x, z, near) - 0.3;
    const H = 12 + r() * 6;
    const rad = 0.24 + r() * 0.26;
    p.bark.at(x, y, z, r() * 6);
    p.bark.cyl(0, 0, 0, rad * 1.55, rad, 0.7, 8, '#d8c4b4', 0.6);
    p.bark.cyl(0, 0.7, 0, rad, rad * 0.45, H - 0.7, 8, ['#d8c4b4', '#c8b0a0', '#e4d2c4'][Math.floor(r() * 3)]!, 0.95);
    const from = 5.2 + r() * 2.4;
    for (let k = 0; k < 6; k += 1) {
      const t = k / 5;
      blob(p.cedar, { x, y: y + from + (H + 1 - from) * t, z, rx: (2.3 - t * 1.75) * (0.85 + r() * 0.25), ry: 1.05, n: 6 - Math.floor(k * 0.6), size: 2.3 - t * 1.0, tones: cedarTones }, r, 0.35);
    }
    taken.push({ x, z, r: 1.25 });
  }
  // 矮樹叢、蕨、草
  const bushTones = ['#ffffff', '#f0ffe2', '#e2f0d8'];
  for (let i = 0; i < 420; i += 1) {
    const s = r() * (LENGTH + 10) - 5;
    const near = r() < 0.5;
    const lat = (r() < 0.5 ? -1 : 1) * (halfWidth(s) + (near ? 0.55 + r() * 0.5 : 2.6 + r() * 9));
    const q = toWorld(s, lat);
    const rad = near ? 0.26 + r() * 0.22 : 0.5 + r() * 0.65;
    const n = nearest(q.x, q.z);
    if (n.dist < halfWidth(n.s) + rad + 0.12 || !free(q.x, q.z, rad * 0.6)) continue;
    blob(r() < 0.13 ? p.maple : p.green, { ...q, y: groundAt(q.x, q.z, n) + rad * 0.45, rx: rad, ry: rad * 0.8, n: near ? 12 : 17, size: rad * 1.35, tones: bushTones }, r, 0.6);
    if (!near) taken.push({ ...q, r: rad * 0.6 });
  }
  for (let i = 0; i < 520; i += 1) {
    const x = -30 + r() * 60;
    const z = 24 - r() * 104;
    const n = nearest(x, z);
    const rad = 0.55 + r() * 0.75;
    if (n.dist < halfWidth(n.s) + 3 || n.dist > 27 || !free(x, z, rad * 0.7)) continue;
    blob(r() < 0.12 ? p.maple : p.green, { x, z, y: groundAt(x, z, n) + rad * 0.4, rx: rad, ry: rad * 0.75, n: 14, size: rad * 1.4, tones: bushTones }, r, 0.6);
    taken.push({ x, z, r: rad * 0.7 });
  }
  for (let i = 0; i < 2100; i += 1) {
    const s = r() * (LENGTH + 12) - 6;
    const lat = (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.2 + r() ** 1.8 * 9);
    const q = i % 5 ? toWorld(s, lat) : { x: -18 + r() * 36, z: 22 - r() * 98 };
    const n = nearest(q.x, q.z);
    if (n.dist < halfWidth(n.s) + 0.16 || solid.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r)) continue;
    const y = groundAt(q.x, q.z, n) - 0.04;
    const tone = ['#ffffff', '#eef8dc', '#fff6d8', '#d8e8c8'][Math.floor(r() * 4)]!;
    if (r() < 0.36) { const w = 0.75 + r() * 0.6; tuft(p.fern, r, q.x, y, q.z, w, w * 0.62, tone, 3); } else { const w = 0.5 + r() * 0.35; tuft(p.grass, r, q.x, y, q.z, w, 0.22 + r() * 0.2, tone, 2); }
  }
}
