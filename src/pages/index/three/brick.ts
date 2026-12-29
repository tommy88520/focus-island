// 立體實景共用的紅磚：英式砌法的磚牆、橋墩（花崗石的腰帶和帽）、磚拱、震斷的拱腳和參差的斷口、隧道的內壁和洞口。
// 貼圖座標一律照公尺算（一張圖 2 公尺），同一面牆上的磚縫會接起來。畫在 Geo「目前的位置」：x 沿著牆、y 往上、z 是厚度。
// 晚上打在磚上的燈光（washed）是在材質裡算的，遠處也看得到，不受引擎「只點亮最近幾盞」的限制。
import { Color, Vector3, Vector4, type MeshLambertMaterial, type Texture, type WebGLProgramParametersWithUniforms } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Geo } from './geo';
import { noise } from './path';
import { paint, pick, tile } from './textures';

export type V3 = [number, number, number];
type UV = [number, number];

// ── 貼圖 ──
// 一張圖 2 公尺見方：16 皮磚，一皮順磚、一皮丁磚；每塊顏色差一點，有燒黑的、長白華的、青苔
const SPAN = 2;
export const brickTexture = (seed = 1907): Texture => tile(paint(120, 128, (c, r) => {
  px(c, '#a98a78', 0, 0, 120, 128);
  const tones = ['#dc8a68', '#d27c5a', '#e6987a', '#c8704f', '#d98463', '#cd7a5c', '#e0906e'];
  for (let y = 0; y < 16; y += 1) {
    const w = y % 2 ? 12 : 24;
    const shift = y % 2 ? 6 : y % 4 ? 12 : 0;
    for (let x = -24; x < 120; x += w) {
      const k = r();
      const tone = k < 0.05 ? '#8d4c3a' : k < 0.09 ? '#edae92' : pick(tones, r());
      const [x0, y0] = [x + shift, y * 8];
      px(c, tone, x0, y0, w - 1, 7);
      // 每塊磚上緣亮、下緣暗，表面有小坑
      px(c, 'rgba(255,226,204,0.28)', x0, y0, w - 1, 1);
      px(c, 'rgba(70,24,14,0.26)', x0, y0 + 6, w - 1, 1);
      for (let i = 0; i < w / 6; i += 1) px(c, r() < 0.5 ? 'rgba(80,30,18,0.24)' : 'rgba(255,220,196,0.2)', x0 + Math.floor(r() * (w - 2)), y0 + 1 + Math.floor(r() * 5), 1 + Math.floor(r() * 2), 1);
    }
  }
  // 白華、水痕、磚縫裡的青苔
  for (let i = 0; i < 7; i += 1) { const [x, y] = [Math.floor(r() * 112), Math.floor(r() * 108)]; for (let k = 0; k < 16; k += 1) px(c, 'rgba(240,226,210,0.13)', x + Math.floor(r() * 7), y + Math.floor(r() * 18), 2, 2); }
  for (let i = 0; i < 6; i += 1) { const x = Math.floor(r() * 116); const y = Math.floor(r() * 80); px(c, 'rgba(58,30,24,0.12)', x, y, 3, 30 + Math.floor(r() * 18)); }
  for (let i = 0; i < 26; i += 1) px(c, 'rgba(110,130,72,0.42)', Math.floor(r() * 118), Math.floor(r() * 16) * 8 + 7, 2 + Math.floor(r() * 5), 1);
}, seed));

// 花崗石（切成一塊一塊）
export const blockTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#8f897d', 0, 0, 96, 96);
  for (let y = 0; y < 4; y += 1) for (let x = -1; x < 3; x += 1) {
    const [x0, y0] = [x * 48 + (y % 2 ? 24 : 0), y * 24];
    px(c, pick(['#d9d3c6', '#cec7b8', '#e2dcd0', '#c6bfb0'], r()), x0 + 1, y0 + 1, 46, 22);
    px(c, 'rgba(255,255,250,0.4)', x0 + 1, y0 + 1, 46, 1);
    px(c, 'rgba(60,54,44,0.25)', x0 + 1, y0 + 22, 46, 1);
  }
  for (let i = 0; i < 900; i += 1) px(c, pick(['rgba(90,84,74,0.2)', 'rgba(255,255,250,0.22)', 'rgba(120,112,98,0.2)'], r()), Math.floor(r() * 95), Math.floor(r() * 95), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 5; i += 1) { const [x, y] = [r() * 96, r() * 96]; for (let k = 0; k < 22; k += 1) px(c, 'rgba(120,136,84,0.35)', Math.floor(x + (r() + r() - 1) * 10 + 96) % 96, Math.floor(y + (r() + r() - 1) * 5 + 96) % 96, 2, 1); }
}, 1908));

// ── 顏色 ──
const RED = new Color('#ffffff');
const tmp = new Color();
// 一大片一大片的深淺；k 再乘一次明暗
export function weather(x: number, y: number, z = 0, k = 1): string {
  const big = noise(x * 0.23 + z * 0.31, y * 0.27 + 4) * 0.13 + noise(x * 0.8 + z, y * 0.7) * 0.06;
  const damp = noise(x * 0.16 + 9, y * 0.12 + z * 0.2) > 0.42 ? 0.1 : 0;
  const v = Math.min(1.05, Math.max(0.3, (0.9 + big - damp) * k));
  tmp.copy(RED).multiplyScalar(v);
  if (damp) tmp.g *= 1.05;
  return `#${tmp.getHexString()}`;
}
const uvOf = (a: number, b: number): UV => [a / SPAN, b / SPAN];

// 一面牆：x0～x1、下緣和上緣各是一個函數（圓拱、斜邊都可以），分成小格上色。face：朝 +z（1）或 -z（-1）
export function panel(g: Geo, x0: number, x1: number, low: (x: number) => number, high: (x: number) => number, z: number | ((x: number, y: number) => number), face: 1 | -1, o: { dx?: number; dy?: number; shade?: (x: number, y: number) => number } = {}): void {
  const { dx = 0.8, dy = 1.3, shade = () => 1 } = o;
  const depth = typeof z === 'number' ? () => z : z;
  const n = Math.max(1, Math.ceil((x1 - x0) / dx));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
    const [la, lb, ha, hb] = [low(a), low(b), high(a), high(b)];
    const tall = Math.max(ha - la, hb - lb);
    if (tall <= 0.004) continue;
    const m = Math.max(1, Math.ceil(tall / dy));
    for (let k = 0; k < m; k += 1) {
      const at = (x: number, l: number, h: number, t: number): V3 => { const y = l + (h - l) * t; return [x, y, depth(x, y)]; };
      const p: V3[] = [at(a, la, ha, k / m), at(b, lb, hb, k / m), at(b, lb, hb, (k + 1) / m), at(a, la, ha, (k + 1) / m)];
      const uv = p.map((q) => uvOf(q[0] * face, q[1]));
      const c = p.map((q) => weather(q[0], q[1], q[2]));
      const s = p.map((q) => shade(q[0], q[1]));
      if (face < 0) { p.reverse(); uv.reverse(); c.reverse(); s.reverse(); }
      g.quad(p as [V3, V3, V3, V3], uv, c, s);
    }
  }
}
// 側面（朝 ±x 的牆）
function side(g: Geo, at: (y: number) => { x: number; z0: number; z1: number }, y0: number, y1: number, face: 1 | -1, k = 0.9): void {
  const n = Math.max(1, Math.ceil((y1 - y0) / 1.3));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n];
    const [p, q] = [at(a), at(b)];
    const c: V3[] = face > 0 ? [[p.x, a, p.z1], [p.x, a, p.z0], [q.x, b, q.z0], [q.x, b, q.z1]] : [[p.x, a, p.z0], [p.x, a, p.z1], [q.x, b, q.z1], [q.x, b, q.z0]];
    g.quad(c as [V3, V3, V3, V3], c.map((v) => uvOf(-v[2] * face, v[1])), c.map((v) => weather(v[2] + 7, v[1], v[0])), [k]);
  }
}

// ── 參差的斷口：一格一格磚頭高低不同（height 給每一格多高，NaN＝沒有）──
export function rubble(g: Geo, box: readonly [x0: number, x1: number, z0: number, z1: number], cell: readonly [number, number], low: (x: number) => number, height: (x: number, z: number, i: number, j: number) => number): void {
  const [x0, x1, z0, z1] = box;
  const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / cell[0])), Math.max(1, Math.round((z1 - z0) / cell[1]))];
  const [w, d] = [(x1 - x0) / nx, (z1 - z0) / nz];
  const top: number[] = [];
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) top.push(height(x0 + (i + 0.5) * w, z0 + (j + 0.5) * d, i, j));
  const get = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= nz ? NaN : top[j * nx + i]!);
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const h = get(i, j);
    if (Number.isNaN(h)) continue;
    const [a, b, c, e] = [x0 + i * w, x0 + (i + 1) * w, z0 + j * d, z0 + (j + 1) * d];
    const [la, lb] = [low(a), low(b)];
    if (h <= Math.min(la, lb) + 0.02) continue;
    const tone = weather(a, h, c, 0.94);
    g.quad([[a, h, e], [b, h, e], [b, h, c], [a, h, c]], [uvOf(a, e), uvOf(b, e), uvOf(b, c), uvOf(a, c)], [weather(a, h, c, 1.06)], [1]);
    const wall = (p: [V3, V3, V3, V3], u: (v: V3) => UV, near: number, k: number) => {
      const from = Number.isNaN(near) ? -Infinity : near;
      if (from >= h - 0.004) return;
      const q = p.map((v): V3 => [v[0], v[1] === h ? h : Math.max(v[1], from), v[2]]) as [V3, V3, V3, V3];
      g.quad(q, q.map(u), [tone], [k]);
    };
    wall([[a, la, e], [b, lb, e], [b, h, e], [a, h, e]], (v) => uvOf(v[0], v[1]), get(i, j + 1), 1);
    wall([[b, lb, c], [a, la, c], [a, h, c], [b, h, c]], (v) => uvOf(-v[0], v[1]), get(i, j - 1), 1);
    wall([[b, lb, e], [b, lb, c], [b, h, c], [b, h, e]], (v) => uvOf(-v[2], v[1]), get(i + 1, j), 0.88);
    wall([[a, la, c], [a, la, e], [a, h, e], [a, h, c]], (v) => uvOf(v[2], v[1]), get(i - 1, j), 0.88);
    // 底面（拱腹）
    if (Number.isFinite(la)) g.quad([[a, la, c], [b, lb, c], [b, lb, e], [a, la, e]], [uvOf(a, c), uvOf(b, c), uvOf(b, e), uvOf(a, e)], [weather(a, la, c, 0.8)], [0.62]);
  }
}

// ── 橋墩 ──
export interface PierShape {
  x: number;
  // 底座的下緣、牆身從哪裡開始、收窄到哪裡（起拱的高度）、最上面
  bottom: number; foot: number; spring: number; top: number;
  // 起拱那裡的半寬、半厚；往下每公尺寬多少
  half: number; deep: number; batter?: number;
  // 腰帶（花崗石）在哪個高度
  bands?: readonly number[];
  // 起拱以上不畫（震掉了），改成參差的斷口
  broken?: { jag: number; seed: number };
}
export const pierHalf = (p: PierShape, y: number): { x: number; z: number } => { const b = Math.max(0, p.spring - y) * (p.batter ?? 0.045); return { x: p.half + b, z: p.deep + b * 0.9 }; };
export function pier(g: Geo, stone: Geo, p: PierShape): void {
  const to = p.broken ? p.top - p.broken.jag : p.spring;
  // 正面、背面：中間凹進去一條
  const slot = Math.min(0.42, p.half * 0.3);
  for (const f of [1, -1] as const) {
    const face = (y: number, y1: number, cut: boolean) => {
      const n = Math.max(1, Math.ceil((y1 - y) / 1.2));
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [y + ((y1 - y) * i) / n, y + ((y1 - y) * (i + 1)) / n];
        const [q, r] = [pierHalf(p, a), pierHalf(p, b)];
        const strip = (u0: number, u1: number, v0: number, v1: number, back: number, k: number) => {
          const c: V3[] = [[p.x + u0 * f, a, (q.z - back) * f], [p.x + u1 * f, a, (q.z - back) * f], [p.x + v1 * f, b, (r.z - back) * f], [p.x + v0 * f, b, (r.z - back) * f]];
          g.quad(c as [V3, V3, V3, V3], c.map((v) => uvOf(v[0] * f, v[1])), c.map((v) => weather(v[0], v[1], v[2])), [k]);
        };
        if (!cut) { strip(-q.x, q.x, -r.x, r.x, 0, 1); continue; }
        strip(-q.x, -slot, -r.x, -slot, 0, 1);
        strip(slot, q.x, slot, r.x, 0, 1);
        strip(-slot, slot, -slot, slot, 0.16, 0.8);
        for (const e of [-1, 1]) {
          const x = p.x + e * slot * f;
          const c: V3[] = [[x, a, (q.z - 0.16) * f], [x, a, q.z * f], [x, b, r.z * f], [x, b, (r.z - 0.16) * f]];
          if (e > 0) c.reverse();
          g.quad(c as [V3, V3, V3, V3], c.map((v) => uvOf(v[2], v[1])), [weather(x, a, 0, 0.8)], [0.7]);
        }
      }
    };
    const [c0, c1] = [p.foot + 1.1, to - 0.7];
    if (c1 - c0 > 1) { face(p.foot, c0, false); face(c0, c1, true); face(c1, to, false); } else face(p.foot, to, false);
    side(g, (y) => { const q = pierHalf(p, y); return { x: p.x + q.x * f, z0: -q.z, z1: q.z }; }, p.foot, to, f, 0.9);
  }
  // 底座、腰帶
  const base = pierHalf(p, p.foot);
  stone.box(p.x, (p.bottom + p.foot) / 2, 0, (base.x + 0.42) * 2, p.foot - p.bottom, (base.z + 0.42) * 2, { color: '#cfc8ba', ao: 0.62, top: '#dcd6c8' });
  stone.box(p.x, p.foot + 0.12, 0, (base.x + 0.18) * 2, 0.24, (base.z + 0.18) * 2, { color: '#d6cfc1', top: '#e4ded0' });
  for (const y of p.bands ?? []) { const q = pierHalf(p, y); stone.box(p.x, y, 0, (q.x + 0.1) * 2, 0.34, (q.z + 0.1) * 2, { color: '#d9d2c4', ao: 0.82, top: '#e8e2d5' }); }
  if (!p.broken) return;
  const r = seeded(p.broken.seed);
  const q = pierHalf(p, to);
  // 一邊高、一邊低，斷面一階一階
  const lean = r() * 6;
  rubble(g, [p.x - q.x, p.x + q.x, -q.z, q.z], [0.3, 0.42], () => to - 0.02, (x, z) => to + Math.max(0.12, Math.round((0.5 + 0.42 * Math.sin((x - p.x) * 1.1 + z * 0.55 + lean) + (r() - 0.5) * 0.5) * p.broken!.jag * 8) / 8));
}

// ── 拱：c 是圓心的 x，r 內半徑，spring 起拱的高度，top 牆頂；from／to 是從左邊拱腳算起畫到幾成（0～1，斷掉的只畫一截）──
export interface ArchShape { c: number; r: number; spring: number; top: number; deep: number; rise?: number }
export const archY = (a: ArchShape, x: number) => a.spring + Math.sqrt(Math.max(0, 1 - ((x - a.c) / a.r) ** 2)) * a.r * (a.rise ?? 1);
export function arch(g: Geo, stone: Geo | null, a: ArchShape): void {
  const [x0, x1] = [a.c - a.r, a.c + a.r];
  const N = 16;
  const at = (k: number) => a.c - Math.cos((k / N) * Math.PI) * a.r;
  for (let k = 0; k < N; k += 1) {
    const [p, q] = [at(k), at(k + 1)];
    for (const f of [1, -1] as const) panel(g, p, q, (x) => archY(a, x), () => a.top, a.deep * f, f, { dx: 2, dy: 1.2, shade: (x, y) => 0.8 + 0.2 * Math.min(1, (y - archY(a, x)) / 0.6) });
    const [yp, yq] = [archY(a, p), archY(a, q)];
    const n = 3;
    for (let j = 0; j < n; j += 1) {
      const [u, v] = [-a.deep + (2 * a.deep * j) / n, -a.deep + (2 * a.deep * (j + 1)) / n];
      g.quad([[p, yp, u], [q, yq, u], [q, yq, v], [p, yp, v]], [uvOf(u, k * 0.5), uvOf(u, k * 0.5 + 0.5), uvOf(v, k * 0.5 + 0.5), uvOf(v, k * 0.5)], [weather(p, yp, u, 0.86)], [0.66]);
    }
  }
  ring(g, a, 0, N, N);
  // 頂面
  g.quad([[x0, a.top, a.deep], [x1, a.top, a.deep], [x1, a.top, -a.deep], [x0, a.top, -a.deep]], [uvOf(x0, 0), uvOf(x1, 0), uvOf(x1, a.deep), uvOf(x0, a.deep)], [weather(x0, a.top, 0)], [1]);
  if (stone) for (const f of [1, -1]) stone.box(a.c, a.top - 0.02, f * (a.deep - 0.12), a.r * 2, 0.26, 0.5, { color: '#d9d2c4', top: '#e8e2d5' });
}
// 拱圈：立起來砌的一圈磚，比牆面凸一點、深一點
function ring(g: Geo, a: ArchShape, k0: number, k1: number, N: number, thick = 0.5): void {
  for (let k = k0; k < k1; k += 1) for (const f of [1, -1]) {
    const [t, u] = [(k / N) * Math.PI, ((k + 1) / N) * Math.PI];
    const e = a.rise ?? 1;
    const at = (w: number, q: number): V3 => [a.c - Math.cos(w) * (a.r + q), a.spring + Math.sin(w) * (a.r + q) * e, (a.deep + 0.045) * f];
    const c: V3[] = [at(t, 0), at(u, 0), at(u, thick), at(t, thick)];
    const uv: UV[] = [[0, k * 0.22], [0, k * 0.22 + 0.22], [thick / SPAN, k * 0.22 + 0.22], [thick / SPAN, k * 0.22]];
    if (f < 0) { c.reverse(); uv.reverse(); }
    g.quad(c as [V3, V3, V3, V3], uv, [weather(c[0]![0], c[0]![1], f, k % 2 ? 0.8 : 0.88)], [1]);
  }
}
// 斷掉的拱：只剩從橋墩伸出去的一截。way：往右（1）或往左（-1）伸；reach：伸到拱的幾成（0.5 是拱頂）
export function stub(g: Geo, a: ArchShape, way: 1 | -1, reach: number, seed: number): void {
  const r = seeded(seed);
  const N = 16;
  const foot = a.c - way * a.r;
  const len = (1 - Math.cos(reach * Math.PI)) * a.r;
  const nz = Math.max(4, Math.round((a.deep * 2) / 0.46));
  // 每一層厚度斷在不同的地方
  const cut = Array.from({ length: nz }, () => len * (0.72 + r() * 0.34));
  const [x0, x1] = way > 0 ? [foot, foot + len] : [foot - len, foot];
  rubble(g, [x0, x1, -a.deep, a.deep], [0.26, (a.deep * 2) / nz], (x) => archY(a, x), (x, _z, _i, j) => {
    const d = Math.abs(x - foot);
    if (d > cut[j]!) return NaN;
    const y = archY(a, x);
    // 靠近斷口一階一階往下
    const left = (cut[j]! - d) / len;
    const h = Math.min(a.top, y + 0.45 + (a.top - y) * Math.min(1, left * 1.7 + (r() - 0.5) * 0.26));
    return Math.min(a.top, y + Math.max(0.36, Math.round((h - y) * 8) / 8));
  });
  const done = Math.floor(Math.min(...cut.map((c) => Math.acos(Math.max(-1, 1 - c / a.r)) / Math.PI)) * N);
  if (way > 0) ring(g, a, 0, done, N); else ring(g, a, N - done, N, N);
}
// 起拱以上、兩個拱中間的那塊牆
export function crown(g: Geo, stone: Geo | null, p: PierShape): void {
  for (const f of [1, -1] as const) {
    panel(g, p.x - p.half, p.x + p.half, () => p.spring, () => p.top, p.deep * f, f, { dx: 1.3 });
    side(g, () => ({ x: p.x + p.half * f, z0: -p.deep, z1: p.deep }), p.spring, p.top, f);
  }
  if (stone) stone.box(p.x, p.top + 0.1, 0, p.half * 2 + 0.3, 0.3, p.deep * 2 + 0.3, { color: '#d9d2c4', ao: 0.85, top: '#ebe5d8' });
  else g.quad([[p.x - p.half, p.top, p.deep], [p.x + p.half, p.top, p.deep], [p.x + p.half, p.top, -p.deep], [p.x - p.half, p.top, -p.deep]], [[0, 0], [1, 0], [1, 1], [0, 1]], [weather(p.x, p.top)], [1]);
}

// ── 隧道 ──
export interface Tube { half: number; spring: number; top: number }
// 輪廓上的一點：t 0～1 從左邊地上繞到右邊地上；nx、ny 往外
export function tubeEdge(b: Tube, t: number): { x: number; y: number; nx: number; ny: number; run: number } {
  const rise = b.top - b.spring;
  const arc = Math.PI * Math.sqrt((b.half ** 2 + rise ** 2) / 2);
  const run = t * (b.spring * 2 + arc);
  if (run < b.spring) return { x: -b.half, y: run, nx: -1, ny: 0, run };
  if (run > b.spring + arc) return { x: b.half, y: b.spring * 2 + arc - run, nx: 1, ny: 0, run };
  const a = Math.PI * (1 - (run - b.spring) / arc);
  return { x: Math.cos(a) * b.half, y: b.spring + Math.sin(a) * rise, nx: Math.cos(a), ny: Math.sin(a), run };
}
// 內壁：at(d) 給中心線（tx、tz 是往前的方向）；light(d) 是那裡多亮。牆腳三皮石頭，每隔 rib 公尺一圈凸出來的拱肋
export function lining(g: Geo, stone: Geo, b: Tube, len: number, at: (d: number) => { x: number; y: number; z: number; tx: number; tz: number }, light: (d: number) => number, rib = 4): void {
  const [n, m] = [Math.ceil(len / 0.8), 24];
  const put = (d: number, t: number, out = 0): V3 => { const [q, e] = [at(d), tubeEdge(b, t)]; const x = e.x - e.nx * out; return [q.x - q.tz * x, q.y + e.y - e.ny * out, q.z + q.tx * x]; };
  for (let i = 0; i < n; i += 1) for (let k = 0; k < m; k += 1) {
    const [d0, d1, t0, t1] = [(i / n) * len, ((i + 1) / n) * len, k / m, (k + 1) / m];
    const [r0, r1] = [tubeEdge(b, t0).run, tubeEdge(b, t1).run];
    // 頂上被煙燻黑
    const soot = (t: number) => 1 - 0.34 * Math.max(0, tubeEdge(b, t).ny) ** 2;
    const c = [weather(d0, r0, 3), weather(d0, r1, 3), weather(d1, r1, 3), weather(d1, r0, 3)];
    g.quad([put(d0, t0), put(d0, t1), put(d1, t1), put(d1, t0)], [uvOf(d0, r0), uvOf(d0, r1), uvOf(d1, r1), uvOf(d1, r0)], c, [light(d0) * soot(t0), light(d0) * soot(t1), light(d1) * soot(t1), light(d1) * soot(t0)], undefined, true);
  }
  for (let d = rib; d < len - 1; d += rib) for (let k = 0; k < m; k += 1) {
    const [t0, t1] = [k / m, (k + 1) / m];
    const [r0, r1] = [tubeEdge(b, t0).run, tubeEdge(b, t1).run];
    const l = light(d);
    const w = 0.24;
    const faces: [V3, V3, V3, V3][] = [[put(d - w, t0, 0.13), put(d - w, t1, 0.13), put(d + w, t1, 0.13), put(d + w, t0, 0.13)], [put(d - w, t0), put(d - w, t1), put(d - w, t1, 0.13), put(d - w, t0, 0.13)], [put(d + w, t0, 0.13), put(d + w, t1, 0.13), put(d + w, t1), put(d + w, t0)]];
    faces.forEach((p, j) => g.quad(p, [uvOf(0, r0), uvOf(0, r1), uvOf(w * 2, r1), uvOf(w * 2, r0)], [weather(d, r0, 5, j ? 0.7 : 0.94)], [l], undefined, true));
  }
  for (const s of [0, 1]) for (let i = 0; i < n; i += 1) {
    const [d0, d1] = [(i / n) * len, ((i + 1) / n) * len];
    const p = (d: number, out: number, y: number): V3 => { const v = put(d, s, out); return [v[0], v[1] + y, v[2]]; };
    const c: V3[] = [p(d0, 0.2, -0.3), p(d0, 0.2, 0.5), p(d1, 0.2, 0.5), p(d1, 0.2, -0.3)];
    const u: V3[] = [p(d0, 0.2, 0.5), p(d0, 0, 0.5), p(d1, 0, 0.5), p(d1, 0.2, 0.5)];
    if (s) { c.reverse(); u.reverse(); }
    const l = s ? [light(d1), light(d1), light(d0), light(d0)] : [light(d0), light(d0), light(d1), light(d1)];
    stone.quad(c as [V3, V3, V3, V3], c.map((_, j) => [(s ? 3 - j : j) > 1 ? d1 * 0.4 : d0 * 0.4, j === 1 || j === 2 ? 0.5 : 0]), ['#b8b0a2'], l, undefined, true);
    stone.quad(u as [V3, V3, V3, V3], [[0, 0], [0.1, 0], [0.1, 0.4], [0, 0.4]], ['#cbc3b5'], l, undefined, true);
  }
}
// 洞口（面向 +z，洞的中心線在 x = 0、地面 y = 0）：石頭的擋土牆、三圈磚的拱圈、拱心石、兩邊的壁柱、牆頂的石簷
export interface PortalShape extends Tube { left: number; right: number; high: number; thick?: number; bottom?: number }
export function portal(g: Geo, stone: Geo, p: PortalShape): void {
  const { thick = 0.7, bottom = -1.2 } = p;
  const rise = p.top - p.spring;
  const RING = 0.72;
  const hole = (x: number, pad: number) => (Math.abs(x) >= p.half + pad ? -1 : p.spring + Math.sqrt(Math.max(0, 1 - (x / (p.half + pad)) ** 2)) * (rise + pad));
  // 石牆：洞上面一條一條、兩邊整塊
  const N = 20;
  const wide = p.half + RING;
  const slab = (x0: number, x1: number, y0: (x: number) => number, y1: number) => {
    const m = Math.ceil((y1 - Math.min(y0(x0), y0(x1))) / 1.5);
    for (let k = 0; k < m; k += 1) {
      const at = (x: number, t: number): V3 => [x, y0(x) + (y1 - y0(x)) * t, thick / 2];
      const c: [V3, V3, V3, V3] = [at(x0, k / m), at(x1, k / m), at(x1, (k + 1) / m), at(x0, (k + 1) / m)];
      stone.quad(c, c.map((v) => [v[0] * 0.42, v[1] * 0.42]), c.map((v) => { const s = 0.86 + noise(v[0] * 0.4, v[1] * 0.4) * 0.14; return `#${new Color('#cfc7b7').multiplyScalar(s).getHexString()}`; }), c.map((v) => 0.72 + 0.28 * Math.min(1, Math.max(0, (v[1] + 0.4) / 2))));
    }
  };
  for (let i = 0; i < N; i += 1) { const [a, b] = [-Math.cos((i / N) * Math.PI) * wide, -Math.cos(((i + 1) / N) * Math.PI) * wide]; slab(a, b, (x) => Math.max(p.spring, hole(x * 0.9999, RING)), p.high); }
  for (const [a, b] of [[p.left, -wide], [wide, p.right]] as const) { const n = Math.ceil((b - a) / 1.6); for (let i = 0; i < n; i += 1) slab(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, () => bottom, p.high); }
  // 牆腳到起拱：磚砌的門柱
  for (const s of [-1, 1]) g.box(s * (p.half + RING / 2), (p.spring + bottom) / 2, 0, RING, p.spring - bottom, thick + 0.16, { color: '#e8e0da', ao: 0.7 });
  // 三圈立磚
  for (let q = 0; q < 3; q += 1) for (let i = 0; i < 30; i += 1) {
    const [t, u] = [(i / 30) * Math.PI, ((i + 1) / 30) * Math.PI];
    const [a, b] = [(q * RING) / 3, ((q + 1) * RING) / 3];
    const at = (w: number, e: number): V3 => [-Math.cos(w) * (p.half + e), p.spring + Math.sin(w) * (rise + e), thick / 2 + 0.08 + q * 0.025];
    g.quad([at(t, a), at(u, a), at(u, b), at(t, b)], [[0, i * 0.17], [0, i * 0.17 + 0.17], [0.12, i * 0.17 + 0.17], [0.12, i * 0.17]], [weather(i * 0.6, q * 1.7, 2, (i + q) % 2 ? 0.86 : 1)], [1]);
    // 拱圈往洞裡的厚度
    if (!q) g.quad([[...at(t, 0).slice(0, 2), -thick] as V3, [...at(u, 0).slice(0, 2), -thick] as V3, at(u, 0), at(t, 0)], [[0, i * 0.17], [0, i * 0.17 + 0.17], [0.4, i * 0.17 + 0.17], [0.4, i * 0.17]], [weather(i, 2, 1, 0.8)], [0.66]);
  }
  // 拱心石、起拱石
  stone.box(0, p.top + RING * 0.52, thick / 2 + 0.1, 0.62, RING * 1.3, 0.34, { color: '#ddd6c8' });
  for (const s of [-1, 1]) stone.box(s * (p.half + RING / 2), p.spring, 0.02, RING + 0.16, 0.3, thick + 0.36, { color: '#ddd6c8', top: '#ebe5d8' });
  // 壁柱、石簷
  for (const x of [-(p.half + RING + 0.75), p.half + RING + 0.75]) if (x > p.left && x < p.right) {
    g.box(x, (p.high + bottom) / 2, 0.12, 0.92, p.high - bottom, thick + 0.24, { color: '#efe6e0', ao: 0.72 });
    stone.box(x, p.high - 0.05, 0.14, 1.16, 0.34, thick + 0.5, { color: '#ddd6c8', top: '#ebe5d8' });
    stone.box(x, 0.2, 0.14, 1.1, 0.5, thick + 0.42, { color: '#cfc8ba' });
  }
  const mid = (p.left + p.right) / 2;
  stone.box(mid, p.high + 0.12, 0.04, p.right - p.left, 0.36, thick + 0.36, { color: '#ddd6c8', ao: 0.8, top: '#ebe5d8' });
  g.box(mid, p.high - 0.34, 0.03, p.right - p.left, 0.4, thick + 0.12, { color: '#e2d8d0' });
}

// ── 打在牆上的燈光 ──
export interface Wash { x: number; y: number; z: number; r: number; k?: number }
// 在材質上加幾盞算好的燈（最多十來盞）；level 是現在多亮、tone 是燈的顏色
export function washed<T extends MeshLambertMaterial>(m: T, lights: readonly Wash[], u: { level: { value: number }; tone: { value: Color } }, key: string): T {
  if (!lights.length) return m;
  const n = lights.length;
  const uWash = { value: lights.map((l) => new Vector4(l.x, l.y, l.z, l.r)) };
  const uWashK = { value: lights.map((l) => l.k ?? 1) };
  const before = m.onBeforeCompile.bind(m);
  const was = m.customProgramCacheKey();
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    before(sh, r);
    Object.assign(sh.uniforms, { uWash, uWashK, uLevel: u.level, uTone: u.tone });
    sh.vertexShader = `varying vec3 vWash;\nvarying vec3 vWashN;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWash = position; vWashN = normal;');
    sh.fragmentShader = `uniform vec4 uWash[${n}];\nuniform float uWashK[${n}];\nuniform float uLevel;\nuniform vec3 uTone;\nvarying vec3 vWash;\nvarying vec3 vWashN;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      if (uLevel > 0.001) {
        float wash = 0.0;
        vec3 wn = normalize(vWashN);
        for (int i = 0; i < ${n}; i += 1) {
          vec3 wd = uWash[i].xyz - vWash;
          float wl = length(wd);
          float wk = max(0.0, 1.0 - wl / uWash[i].w);
          wash += wk * wk * (0.22 + 0.78 * max(0.0, dot(wd / max(wl, 0.01), wn))) * uWashK[i];
        }
        outgoingLight += diffuseColor.rgb * uTone * wash * uLevel;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${was}-wash-${key}-${n}`;
  return m;
}
export const vec = (v: V3) => new Vector3(...v);
