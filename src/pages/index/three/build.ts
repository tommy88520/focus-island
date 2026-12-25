// 立體實景共用的東西：地形、鳥居、石燈籠、長椅、樹和草。都是靜態的網格，位置照每張地圖的路（path）算。
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { Geo } from './geo';
import { noise, type Path } from './path';

export const BLACK = '#2a2220';

export interface Lamp { x: number; y: number; z: number; r: number }

// 讓 Geo 站到路上 s、往旁邊 lat 的地方，面向起點
export function place(path: Path, g: Geo, s: number, lat = 0, y?: number, turn = 0): { x: number; y: number; z: number; ry: number } {
  const f = path.frameAt(s);
  const p = path.toWorld(s, lat);
  const ry = Math.atan2(-f.tx, -f.tz) + turn;
  const py = y ?? path.groundAt(p.x, p.z);
  g.at(p.x, py, p.z, ry);
  return { ...p, y: py, ry };
}

// ── 地形 ──
// 範圍 [x0, x1, z0, z1]（z0 是靠鏡頭那頭）
export function terrain(path: Path, [X0, X1, Z0, Z1]: readonly [number, number, number, number], STEP = 0.62): BufferGeometry {
  const { nearest, groundAt, halfWidth } = path;
  const nx = Math.round((X1 - X0) / STEP);
  const nz = Math.round((Z0 - Z1) / STEP);
  const pos: number[] = [];
  const onPath: number[] = [];
  const tint: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const x = X0 + ((X1 - X0) * i) / nx;
    const z = Z0 + ((Z1 - Z0) * j) / nz;
    const n = nearest(x, z);
    pos.push(x, groundAt(x, z, n), z);
    const hw = halfWidth(n.s);
    const wob = noise(x * 0.8, z * 0.8) * 0.5;
    onPath.push(Math.min(1, Math.max(0, (hw + 0.35 + wob - n.dist) / 0.9)));
    const k = 0.86 + noise(x * 0.23 + 4, z * 0.23) * 0.16 + noise(x * 0.9, z * 0.9 + 7) * 0.08;
    tint.push(k, k, k * 0.96);
    if (i < nx && j < nz) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(onPath, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ── 鳥居：兩根柱子（底下包黑）、貫、額束、島木＋笠木（兩端微微翹起，上面一層黑）──
export function torii(g: Geo, half: number, H: number, radius: number, red: string, cap: string): void {
  for (const sx of [-1, 1]) {
    g.cyl(sx * half, 0, 0, radius, radius * 0.92, H * 0.9, 10, red, 0.72);
    g.cyl(sx * half, -0.25, 0, radius * 1.16, radius * 1.13, 0.25 + H * 0.115, 10, BLACK, 0.8, BLACK);
    g.cyl(sx * half, H * 0.86, 0, radius * 1.28, radius * 1.28, H * 0.03, 10, red);
  }
  const bar = H * 0.05;
  g.box(0, H * 0.76, 0, (half + radius * 3.6) * 2, bar, radius * 1.25, { color: red, along: true, ao: 0.7 });
  for (const sx of [-1, 1]) g.box(sx * (half + radius * 1.5), H * 0.76 + bar * 0.62, 0, radius * 0.9, bar * 0.4, radius * 1.4, { color: BLACK });
  g.box(0, H * 0.832, 0, radius * 1.1, H * 0.1, radius * 0.9, { color: red });
  // 笠木分五段，越外面越翹
  const reach = half + radius * 4.6;
  const segs = 7;
  const lift = (t: number) => Math.abs(t) ** 2.6 * H * 0.045;
  const zt = radius * 1.35;
  for (let i = 0; i < segs; i += 1) {
    const t0 = (i / segs) * 2 - 1;
    const t1 = ((i + 1) / segs) * 2 - 1;
    const slab = (y: number, h: number, w: number, depth: number, color: string, top: string) => {
      const [x0, x1] = [t0 * w, t1 * w];
      const [a, b] = [y + lift(t0), y + lift(t1)];
      const uv = [[0, x0], [0, x1], [h, x1], [h, x0]] as [number, number][];
      g.quad([[x0, a, depth], [x1, b, depth], [x1, b + h, depth], [x0, a + h, depth]], uv, [color], [0.85, 0.85, 1, 1]);
      g.quad([[x1, b, -depth], [x0, a, -depth], [x0, a + h, -depth], [x1, b + h, -depth]], uv, [color], [0.85, 0.85, 1, 1]);
      g.quad([[x0, a + h, depth], [x1, b + h, depth], [x1, b + h, -depth], [x0, a + h, -depth]], uv, [top], [1]);
      g.quad([[x0, a, -depth], [x1, b, -depth], [x1, b, depth], [x0, a, depth]], uv, [color], [0.7]);
      if (i === 0) g.quad([[x0, a, -depth], [x0, a, depth], [x0, a + h, depth], [x0, a + h, -depth]], uv, [color], [0.9]);
      if (i === segs - 1) g.quad([[x1, b, depth], [x1, b, -depth], [x1, b + h, -depth], [x1, b + h, depth]], uv, [color], [0.9]);
    };
    slab(H * 0.89, H * 0.052, reach * 0.95, zt, red, red);
    slab(H * 0.942, H * 0.034, reach, zt * 1.25, cap, cap);
  }
}

// ── 石燈籠（春日型，六角）──
export function lantern(g: Geo, lamps: Geo, at: { x: number; y: number; z: number; ry: number }, lampsAt: Lamp[], k = 1): void {
  const stone = '#b1ab9f';
  const moss = '#97a079';
  g.cyl(0, -0.15, 0, 0.36 * k, 0.33 * k, 0.28 * k, 6, stone, 0.55, moss);
  g.cyl(0, 0.12 * k, 0, 0.17 * k, 0.12 * k, 0.12 * k, 6, stone, 0.8, stone);
  g.cyl(0, 0.2 * k, 0, 0.115 * k, 0.105 * k, 0.72 * k, 8, stone, 0.75);
  g.cyl(0, 0.9 * k, 0, 0.14 * k, 0.31 * k, 0.12 * k, 6, stone, 0.7);
  g.cyl(0, 1.02 * k, 0, 0.31 * k, 0.3 * k, 0.07 * k, 6, stone, 0.9, stone);
  // 火袋：六根角柱中間透光
  for (let i = 0; i < 6; i += 1) {
    const a = ((i + 0.0) / 6) * Math.PI * 2;
    g.box(Math.sin(a) * 0.195 * k, 1.23 * k, Math.cos(a) * 0.195 * k, 0.07 * k, 0.3 * k, 0.07 * k, { color: stone, ao: 0.8 });
  }
  lamps.m.copy(g.m);
  lamps.cyl(0, 1.1 * k, 0, 0.17 * k, 0.17 * k, 0.26 * k, 6, '#ffffff');
  g.cyl(0, 1.36 * k, 0, 0.47 * k, 0.4 * k, 0.06 * k, 6, stone, 0.7);
  g.cyl(0, 1.42 * k, 0, 0.42 * k, 0.1 * k, 0.2 * k, 6, stone, 0.92, moss);
  g.cyl(0, 1.6 * k, 0, 0.075 * k, 0.1 * k, 0.07 * k, 6, stone);
  g.cyl(0, 1.67 * k, 0, 0.1 * k, 0.015 * k, 0.15 * k, 6, stone);
  lampsAt.push({ x: at.x, y: at.y + 1.25 * k, z: at.z, r: 1 });
}

// 鋪紅布的長椅
export function bench(g: Geo): void {
  g.box(0, 0.42, 0, 1.9, 0.08, 0.62, { color: '#8a5a38', along: true });
  g.box(0, 0.475, 0, 1.6, 0.03, 0.66, { color: '#cf3527' });
  for (const s of [-1, 1]) { g.box(0, 0.4, s * 0.335, 1.6, 0.17, 0.02, { color: '#b92c20' }); for (const z of [-0.22, 0.22]) g.box(s * 0.8, 0.18, z, 0.08, 0.44, 0.08, { color: '#6b442a', ao: 0.7 }); }
}

// ── 樹 ──
export interface Plants { bark: Geo; maple: Geo; green: Geo; cedar: Geo; fern: Geo; grass: Geo }
export interface Leafy { x: number; y: number; z: number; rx: number; ry: number; n: number; size: number; tones: readonly string[] }
// 一團葉子：葉片朝各個方向，法線從中心往外（整團看起來是圓的）
export function blob(g: Geo, b: Leafy, r: () => number, inner = 0.5): void {
  for (let i = 0; i < b.n; i += 1) {
    const a = r() * Math.PI * 2;
    const v = r() * 1.7 - 0.7;
    const q = Math.sqrt(Math.max(0, 1 - v * v));
    const d = inner + (1 - inner) * Math.sqrt(r());
    const n = new Vector3(Math.cos(a) * q, v, Math.sin(a) * q);
    const p = new Vector3(b.x + n.x * b.rx * d, b.y + n.y * b.ry * d, b.z + n.z * b.rx * d);
    // 葉片的平面：大致面向外，再隨機歪一點
    const f = n.clone().add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3)).normalize();
    const u = new Vector3(0, 1, 0).cross(f).normalize();
    if (u.lengthSq() < 0.1) u.set(1, 0, 0);
    const w = f.clone().cross(u);
    const spin = r() * 0.8 - 0.4;
    const uu = u.clone().multiplyScalar(Math.cos(spin)).addScaledVector(w, Math.sin(spin));
    const ww = w.clone().multiplyScalar(Math.cos(spin)).addScaledVector(u, -Math.sin(spin));
    const h = (b.size * (0.8 + r() * 0.45)) / 2;
    const c = (su: number, sw: number): [number, number, number] => [p.x + (uu.x * su + ww.x * sw) * h, p.y + (uu.y * su + ww.y * sw) * h, p.z + (uu.z * su + ww.z * sw) * h];
    const shade = (0.62 + 0.38 * (v * 0.5 + 0.5)) * (0.72 + 0.28 * d);
    const flip = r() < 0.5;
    const m = n.clone().add(new Vector3(0, 0.35, 0)).normalize();
    g.quad([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], flip ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]], [b.tones[Math.floor(r() * b.tones.length)]!], [shade], [m.x, m.y, m.z], true);
  }
}
// 斜的樹枝
export function limb(g: Geo, a: Vector3, b: Vector3, r0: number, r1: number, color: string): void {
  const dir = b.clone().sub(a);
  const len = dir.length();
  dir.normalize();
  const rz = Math.acos(Math.min(1, Math.max(-1, dir.y)));
  g.at(a.x, a.y, a.z, Math.atan2(dir.x, dir.z), rz);
  g.cyl(0, 0, 0, r0, r1, len, 7, color, 0.85);
}

const MAPLE_TONES = [['#ffffff', '#ffe9dc', '#ffd9c8'], ['#ffffff', '#fff0c8', '#ffe2a0'], ['#ffd2c4', '#ffb9a8', '#ffe4d8']] as const;
export function mapleTree(path: Path, p: Plants, x: number, z: number, H: number, spread: number, r: () => number): void {
  const y = path.groundAt(x, z) - 0.15;
  const lean = new Vector3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9);
  const fork = new Vector3(x, y + H * 0.42, z).add(lean);
  limb(p.bark, new Vector3(x, y, z), fork, 0.2, 0.13, '#a08a78');
  const tones = MAPLE_TONES[Math.floor(r() * MAPLE_TONES.length)]!;
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + r();
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.62, y + H * (0.62 + r() * 0.2), fork.z + Math.sin(a) * spread * 0.62);
    limb(p.bark, fork, q, 0.09, 0.04, '#a08a78');
    blob(p.maple, { x: q.x, y: q.y + 0.15, z: q.z, rx: spread * 0.55, ry: spread * 0.34, n: 26, size: 1.15, tones }, r);
  }
  blob(p.maple, { x: fork.x, y: y + H * 0.92, z: fork.z, rx: spread * 0.62, ry: spread * 0.4, n: 30, size: 1.2, tones }, r);
}

// 一叢草、蕨：幾片交叉的片
export function tuft(g: Geo, r: () => number, x: number, y: number, z: number, w: number, h: number, tone: string, blades: number): void {
  const a0 = r() * Math.PI;
  for (let k = 0; k < blades; k += 1) {
    const a = a0 + (k / blades) * Math.PI;
    const dx = (Math.cos(a) * w) / 2;
    const dz = (Math.sin(a) * w) / 2;
    g.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [tone], [0.62, 0.62, 1, 1], [0, 1, 0], true);
  }
}
