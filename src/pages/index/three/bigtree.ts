// 立體實景共用的巨木：大到要走進去的樹幹（樹皮溝紋、青苔、可以開洞）、爬在地上的大樹根、粗樹枝和葉子、垂下來的藤、大大小小的蘑菇。
// Loft 是平滑的網格（一圈一圈的點），樹幹、樹根用 barkMaterial，沒有貼圖的東西（蘑菇、小東西）用頂點色。
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3, type MeshLambertMaterial, type Texture, type WebGLProgramParametersWithUniforms } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import type { Geo } from './geo';
import { noise, smooth } from './path';
import { cutout, paint, pick, tile } from './textures';

export type V3 = [number, number, number];
export type Rand = () => number;
export const BARK = { hi: '#c79a6c', light: '#ab7d54', base: '#8d6345', mid: '#754f3a', dark: '#5a3b30', deep: '#402a27' };
export const MOSS = { hi: '#c3dc7e', light: '#9cc465', base: '#77a950', dark: '#528540', deep: '#376539' };
export const LEAF = { hi: '#a8d67a', light: '#7dbb62', base: '#569a54', dark: '#3a7a4b', deep: '#285a42' };

// ── 貼圖 ──
// 樹皮：一片片又長又直的鱗片，中間是深色的溝
export const barkTexture = (): Texture => tile(paint(64, 128, (c, r) => {
  px(c, BARK.light, 0, 0, 64, 128);
  const put = (col: string, x: number, y: number, w: number, h: number) => { for (const dy of [0, -128]) for (const dx of [0, -64]) px(c, col, x + dx, y + dy, w, h); };
  for (let i = 0; i < 230; i += 1) put(pick(['#b98a5e', '#a3764f', '#c4966a', '#98704c', '#b08058'], r()), Math.floor(r() * 64), Math.floor(r() * 128), 1 + Math.floor(r() * 3), 10 + Math.floor(r() * 34));
  // 鱗片的邊：左邊亮、右邊一條深溝
  for (let i = 0; i < 34; i += 1) {
    let x = Math.floor(r() * 64);
    const y0 = Math.floor(r() * 128);
    const len = 22 + Math.floor(r() * 52);
    for (let k = 0; k < len; k += 1) {
      if (r() < 0.1) x += r() < 0.5 ? 1 : -1;
      const [xx, y] = [(x + 64) % 64, (y0 + k) % 128];
      px(c, k % 5 ? '#6a4736' : '#553629', xx, y, 1, 1);
      px(c, '#805a42', (xx + 63) % 64, y, 1, 1);
      if (k > 2) px(c, k % 3 ? '#d3a678' : BARK.hi, (xx + 1) % 64, y, 1, 1);
    }
    // 鱗片底下翹起來的影子
    put('#6a4736', x + 1, (y0 + len) % 128, 4, 1);
  }
}, 909));
// 青苔：一團一團絨絨的，夾幾根小草和白色小花
export const mossTexture = (): Texture => tile(paint(64, 128, (c, r) => {
  px(c, MOSS.base, 0, 0, 64, 128);
  for (let i = 0; i < 110; i += 1) {
    const [x, y, t] = [r() * 64, r() * 128, pick([[MOSS.dark, '#5f9446'], [MOSS.light, '#8bb75a'], [MOSS.base, '#86b356'], [MOSS.deep, MOSS.dark]], r())];
    for (let k = 0; k < 34; k += 1) px(c, pick(t, r()), Math.floor(x + (r() + r() - 1) * 7 + 64) % 64, Math.floor(y + (r() + r() - 1) * 6 + 128) % 128, 1 + Math.floor(r() * 2), 1);
  }
  for (let i = 0; i < 130; i += 1) px(c, pick([MOSS.hi, '#d6ea9a', MOSS.light], r()), Math.floor(r() * 64), Math.floor(r() * 128), 1, 1 + Math.floor(r() * 2));
}, 620));
// 一叢闊葉（去背）
export const broadTexture = (): Texture => cutout(paint(40, 40, (c, r) => {
  const tones = [LEAF.deep, '#30694a', LEAF.dark, LEAF.base, '#69ab5a', LEAF.light, LEAF.hi, '#c2e48e'];
  for (let i = 0; i < 96; i += 1) {
    const [a, d] = [r() * 6.283, Math.sqrt(r()) * 16];
    const [x, y] = [Math.floor(19 + Math.cos(a) * d), Math.floor(19 + Math.sin(a) * d * 0.92)];
    const col = pick(tones, Math.min(0.99, Math.max(0, (i / 96) * 0.7 + (0.5 - y / 40) * 0.5 + r() * 0.22)));
    px(c, col, x, y, 4, 2);
    px(c, col, x + 1, y - 1, 2, 4);
    px(c, 'rgba(255,255,220,0.22)', x + 1, y, 2, 1);
  }
}, 71));
// 樹冠裡面實心的那一團（不去背）
export const canopyTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#336f48', 0, 0, 64, 64);
  for (let i = 0; i < 620; i += 1) {
    const [x, y] = [Math.floor(r() * 64), Math.floor(r() * 64)];
    const col = pick([LEAF.deep, '#2f664a', LEAF.dark, '#458a4e', LEAF.base, '#6fae5c'], Math.min(0.99, (i / 620) * 0.6 + r() * 0.4));
    for (const dx of [0, -64]) for (const dy of [0, -64]) { px(c, col, x + dx, y + dy, 4, 2); px(c, col, x + 1 + dx, y - 1 + dy, 2, 4); }
  }
}, 72));

// ── 平滑的網格 ──
export interface Skin { p: V3; uv: readonly [number, number]; c: string; s?: number; moss?: number }
export interface SkinOpts {
  // 頭尾接起來（一圈）：縫的地方法線取平均
  closed?: boolean;
  // 面朝另一邊
  flip?: boolean;
  // 這一格不要（洞口）；給的是格子中心
  skip?: (x: number, y: number, z: number) => boolean;
}
export interface TubeOpts { color?: (t: number, up: number) => string; moss?: (t: number, up: number) => number; wob?: number; caps?: boolean; tile?: number; shade?: number }
const col = new Color();
export class Loft {
  private pos: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private moss: number[] = [];
  private idx: number[] = [];
  private seams: [number, number][] = [];
  get empty(): boolean { return !this.idx.length; }
  get triangles(): number { return this.idx.length / 3; }

  // rows 圈、每圈 n 格。i 往右（從外面看是逆時針）、k 往上，面朝外
  skin(rows: number, n: number, at: (i: number, k: number) => Skin, o: SkinOpts = {}): void {
    const base = this.pos.length / 3;
    for (let k = 0; k <= rows; k += 1) {
      for (let i = 0; i <= n; i += 1) {
        const q = at(i, k);
        const s = q.s ?? 1;
        this.pos.push(...q.p);
        this.uv.push(q.uv[0], q.uv[1]);
        col.set(q.c);
        this.col.push(col.r * s, col.g * s, col.b * s);
        this.moss.push(q.moss ?? 0);
      }
      if (o.closed) this.seams.push([base + k * (n + 1), base + k * (n + 1) + n]);
    }
    for (let k = 0; k < rows; k += 1) for (let i = 0; i < n; i += 1) {
      const a = base + k * (n + 1) + i;
      const [b, d, e] = [a + 1, a + n + 1, a + n + 2];
      if (o.skip) {
        const m = (j: number) => (this.pos[a * 3 + j]! + this.pos[b * 3 + j]! + this.pos[d * 3 + j]! + this.pos[e * 3 + j]!) / 4;
        if (o.skip(m(0), m(1), m(2))) continue;
      }
      if (o.flip) this.idx.push(a, e, b, a, d, e);
      else this.idx.push(a, b, e, a, e, d);
    }
  }

  // 沿著一串點的管子：樹根、樹枝、藤、洞口捲起來的邊
  tube(pts: readonly Vector3[], radius: (t: number) => number, n: number, o: TubeOpts = {}): void {
    const rows = pts.length - 1;
    if (rows < 1) return;
    let u = new Vector3();
    let along = 0;
    const cols = pts.map((p, k) => {
      const dir = pts[Math.min(rows, k + 1)]!.clone().sub(pts[Math.max(0, k - 1)]!).normalize();
      if (!k) u.crossVectors(dir, Math.abs(dir.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)).normalize();
      else { u = u.clone().addScaledVector(dir, -u.dot(dir)).normalize(); along += p.distanceTo(pts[k - 1]!); }
      return { u: u.clone(), v: new Vector3().crossVectors(u, dir), along };
    });
    const k0 = o.tile ?? 2.6;
    const around = Math.max(0.25, Math.round(((radius(0) * 6.283) / k0) * 4) / 4);
    const shade = o.shade ?? 0.34;
    const at = (i: number, k: number, r: number): Skin => {
      const a = (i / n) * Math.PI * 2;
      const { u: uu, v, along: l } = cols[k]!;
      const q = r * (1 + (o.wob ?? 0) * (Math.sin(a * 3 + k * 1.3) + 0.6 * Math.sin(a * 5 - k * 0.7)));
      const [ox, oy, oz] = [uu.x * Math.sin(a) + v.x * Math.cos(a), uu.y * Math.sin(a) + v.y * Math.cos(a), uu.z * Math.sin(a) + v.z * Math.cos(a)];
      const p = pts[k]!;
      const t = k / rows;
      return { p: [p.x + ox * q, p.y + oy * q, p.z + oz * q], uv: [(i / n) * around, l / (k0 * 2)], c: o.color?.(t, oy) ?? '#ffffff', s: 1 - shade + shade * oy, moss: o.moss?.(t, oy) ?? 0 };
    };
    this.skin(rows, n, (i, k) => at(i, k, radius(k / rows)), { closed: true });
    if (o.caps) for (const k of [0, rows]) this.skin(1, n, (i, j) => { const q = at(i, k, (k ? 1 - j : j) * radius(k / rows)); return { ...q, moss: 0 }; }, { closed: true });
  }

  // 轉一圈的造型（蘑菇、燈、碗）：prof 從下往上、從外往內 [半徑, 高, 顏色]，照 m 放到世界裡
  revolve(m: Matrix4, prof: readonly (readonly [number, number, string])[], n: number, o: { wob?: number; shade?: (k: number) => number; flip?: boolean } = {}): void {
    const v = new Vector3();
    this.skin(prof.length - 1, n, (i, k) => {
      const a = ((i % n) / n) * Math.PI * 2;
      const [r, y, c] = prof[k]!;
      const q = r * (1 + (o.wob ?? 0) * (Math.sin(a * 2 + 1) + 0.6 * Math.sin(a * 5 + 2)));
      v.set(Math.sin(a) * q, y, Math.cos(a) * q).applyMatrix4(m);
      return { p: [v.x, v.y, v.z], uv: [i / n, k / prof.length], c, s: o.shade?.(k) ?? 1 };
    }, { closed: true, ...(o.flip ? { flip: true } : {}) });
  }
  // 一顆（壓扁的）球
  ball(m: Matrix4, rx: number, ry: number, rz: number, c: string, n = 12, dark = 0.72): void {
    const v = new Vector3();
    const rows = Math.max(3, Math.round(n * 0.5));
    this.skin(rows, n, (i, k) => {
      const a = ((i % n) / n) * Math.PI * 2;
      const b = (k / rows - 0.5) * Math.PI;
      v.set(Math.sin(a) * Math.cos(b) * rx, Math.sin(b) * ry, Math.cos(a) * Math.cos(b) * rz).applyMatrix4(m);
      return { p: [v.x, v.y, v.z], uv: [(i / n) * 2, (k / rows) * 2], c, s: dark + (1 - dark) * (k / rows) };
    }, { closed: true });
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMoss', new Float32BufferAttribute(this.moss, 1));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const nor = g.getAttribute('normal');
    for (const [a, b] of this.seams) {
      const v = new Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
      nor.setXYZ(a, v.x, v.y, v.z);
      nor.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  }
}
// 放東西的矩陣：位置、轉、歪、大小
export const spot = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, k = 1): Matrix4 => new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).scale(new Vector3(k, k, k)).setPosition(x, y, z);

// ── 樹皮的材質：aMoss 多的地方一格一格換成青苔 ──
// extra 可以再加自己的（晚上往上打的燈…）；裡面有 vAt（世界座標）可以用
export function barkMaterial(kit: Kit, key: string, extra?: (sh: WebGLProgramParametersWithUniforms) => void): MeshLambertMaterial {
  const moss = kit.keep(mossTexture());
  return kit.thin(kit.lambert(barkTexture()), `bigbark-${key}`, (sh) => {
    sh.uniforms.uMoss = { value: moss };
    sh.vertexShader = `attribute float aMoss;\nvarying float vMoss;\nvarying vec3 vAt;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMoss = aMoss; vAt = position;');
    sh.fragmentShader = `uniform sampler2D uMoss;\nvarying float vMoss;\nvarying vec3 vAt;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `
      { vec2 mc = floor(vMapUv * vec2(64., 128.)); float md = .6 * fract(sin(dot(mc, vec2(12.9898, 78.233))) * 43758.5453) + .4 * fract(sin(dot(floor(mc / 5.), vec2(39.346, 11.135))) * 24634.6345);
        float mk = mix(step(md * .7 + .15, vMoss), smoothstep(.15, .85, vMoss), smoothstep(8., 26., vHoleZ));
        diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uMoss, vMapUv), mk); }`);
    extra?.(sh);
  });
}

// ── 巨木的樹幹 ──
// 洞口：朝哪邊（弧度，0 是 +z、往 +x 轉是正）、半寬、多高（圓拱形，從地面開始）
export interface Arch { a: number; half: number; top: number }
export interface BigTrunk {
  x: number; z: number; y: number;
  R: number; H: number; seed: number;
  // 溝有幾條、每圈幾格、幾圈
  lobes?: number; seg?: number; rows?: number;
  // 樹腳往外張開幾公尺（每個方向可以不一樣）
  flare?: (a: number) => number;
  // 到頂上剩幾成粗
  taper?: number;
  moss?: number;
  arches?: readonly Arch[];
  lean?: readonly [number, number];
  tint?: string;
}
export const archHalf = (q: Arch, v: number): number => (v >= q.top ? 0 : q.half * Math.sqrt(1 - Math.max(0, v / q.top) ** 3));
export const archAt = (q: Arch, u: number): { u: number; v: number } => { const th = Math.PI * (1 - u); return { u: q.half * Math.cos(th), v: q.top * Math.sin(th) ** (2 / 3) }; };
// 在洞口裡面嗎（x、z 相對樹的中心、v 是離地多高）；pad 放大一點
export function inArch(q: Arch, x: number, v: number, z: number, pad = 0): boolean {
  const [s, c] = [Math.sin(q.a), Math.cos(q.a)];
  if (x * s + z * c < 0) return false;
  return v < q.top + pad && Math.abs(x * c - z * s) < archHalf({ ...q, half: q.half + pad, top: q.top + pad }, v);
}
// 每個方向、每個高度的半徑
export function trunkRadius(t: BigTrunk): (a: number, h: number) => number {
  const m = t.lobes ?? 7;
  const taper = t.taper ?? 0.6;
  const p = seeded(t.seed)() * 6;
  return (a, h) => {
    const b = a + 0.012 * h;
    const rib = 0.5 + 0.5 * Math.cos(m * b + p + 1.1 * Math.sin(b * 2 + p) + 0.5 * Math.sin(h * 0.17 + b));
    const foot = Math.exp(-Math.max(0, h) / (0.7 + 0.13 * t.R));
    const f = t.flare?.(a) ?? t.R * 0.4;
    const lump = noise(Math.cos(a) * 2.2 + t.seed, Math.sin(a) * 2.2 + h * 0.2);
    const fine = Math.cos((3 * m + 1) * b + 2 * Math.sin(b * 5)) * 0.6 + Math.cos((5 * m + 3) * b + h * 0.2) * 0.4;
    return t.R * (1 - ((1 - taper) * h) / t.H) * (1 + (0.085 + 0.03 * foot) * (rib ** 0.7 * 2 - 1) + 0.035 * lump) + f * foot * (0.42 + 0.58 * rib) + 0.02 * t.R ** 0.7 * fine;
  };
}
export function bigTrunk(L: Loft, t: BigTrunk): (a: number, h: number) => number {
  const rad = trunkRadius(t);
  const [n, rows, m] = [t.seg ?? 32, t.rows ?? 14, t.lobes ?? 7];
  const around = Math.max(2, Math.round((2 * Math.PI * t.R) / 2.6));
  const p = seeded(t.seed)() * 6;
  const [lx, lz] = t.lean ?? [0, 0];
  const wet = t.moss ?? 0.5;
  L.skin(rows, n, (i, k) => {
    const h = t.H * (k / rows) ** 1.7;
    const a = ((i % n) / n) * Math.PI * 2;
    const r = rad(a, h);
    const b = a + 0.012 * h;
    const rib = 0.5 + 0.5 * Math.cos(m * b + p + 1.1 * Math.sin(b * 2 + p) + 0.5 * Math.sin(h * 0.17 + b));
    const foot = Math.exp(-h / (0.7 + 0.13 * t.R));
    // 樹腳、背光那邊、凹下去的地方青苔多
    const moss = wet * (1.25 * foot + 0.75 * Math.exp(-h / (t.R * 0.9 + 1)) + 0.5 * Math.max(0, noise(a * 2.2 + t.seed, h * 0.23))) * (0.6 + 0.8 * noise(a * 5, h * 0.6 + 4) ** 2 + 0.3 * rib);
    return { p: [t.x + Math.sin(a) * r + lx * h, t.y + h, t.z + Math.cos(a) * r + lz * h], uv: [(i / n) * around, h / 5.2], c: t.tint ?? '#ffffff', s: (0.5 + 0.55 * rib ** 0.7) * (0.7 + 0.3 * Math.min(1, h / 1.2)), moss };
  }, { closed: true, ...(t.arches ? { skip: (x: number, y: number, z: number) => t.arches!.some((q) => inArch(q, x - t.x, y - t.y, z - t.z)) } : {}) });
  return rad;
}
// 洞口：外面一圈捲起來的樹皮、中間穿過樹幹的通道、裡面一圈細一點的邊。inner 是裡面那面牆的半徑
export function archway(L: Loft, t: BigTrunk, q: Arch, inner: number, rim = 0.55): void {
  const rad = trunkRadius(t);
  const [s, c] = [Math.sin(q.a), Math.cos(q.a)];
  const put = (u: number, v: number, d: number): V3 => [t.x + c * u + s * d, t.y + v, t.z - s * u + c * d];
  // 樹皮那面在這裡離中心多遠
  const face = (u: number, v: number) => { let d = t.R; for (let k = 0; k < 7; k += 1) { const r = rad(q.a + Math.atan2(u, d), Math.max(0, v)); d = Math.sqrt(Math.max(1, r * r - u * u)); } return d; };
  const N = 40;
  const edge = Array.from({ length: N + 1 }, (_, i) => archAt(q, i / N));
  const line = (d: (u: number, v: number) => number, grow: number) => [{ u: edge[0]!.u, v: -0.7 }, ...edge, { u: edge[N]!.u, v: -0.7 }].map(({ u, v }) => new Vector3(...put(u * (1 + grow), v + (v > 0 ? grow * v : 0), d(u, v))));
  const curl = (tt: number) => 1 + 0.28 * Math.sin(tt * 17 + t.seed) + 0.16 * Math.sin(tt * 41);
  L.tube(line((u, v) => face(u, v) - 0.05, 0.05), (tt) => rim * curl(tt), 12, { wob: 0.1, moss: (tt, up) => 0.25 + 0.75 * Math.max(0, up) * (0.6 + 0.4 * Math.sin(tt * 23)) });
  L.tube(line((u, v) => face(u, v) + 0.22, 0.17), (tt) => rim * 0.62 * curl(1.3 - tt), 9, { wob: 0.12, color: () => '#d8b898', moss: (_t, up) => 0.5 * Math.max(0, up) });
  const M = 6;
  L.skin(M, N, (i, k) => {
    const { u, v } = edge[i]!;
    const [d0, d1] = [Math.sqrt(Math.max(1, inner * inner - u * u)) - 0.1, face(u, v) + 0.1];
    const d = d0 + ((d1 - d0) * k) / M;
    const w = 1 + 0.03 * Math.sin(i * 1.9 + k * 1.4);
    return { p: put(u * w, v * w, d), uv: [i / 9, d / 5.2], c: '#d9a878', s: 0.5 + 0.4 * (k / M), moss: 0.12 + 0.35 * (k / M) * Math.max(0, 1 - v / 1.6) };
  });
}

// ── 樹根：從樹幹往外爬，貼著地面慢慢鑽進土裡 ──
export function bigRoot(L: Loft, from: Vector3, to: Vector3, r0: number, ground: (x: number, z: number) => number, seed: number, o: { rise?: number; n?: number; moss?: number } = {}): void {
  const r = seeded(seed);
  const N = o.n ?? 16;
  const [bend, ph] = [(r() - 0.5) * 0.5, r() * 6];
  const d = to.clone().sub(from);
  const side = new Vector3(-d.z, 0, d.x);
  const rad = (t: number) => r0 * Math.max(0.05, (1 - t) ** 0.8 * 0.92 + 0.08 * (1 - t));
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N;
    const k = bend * Math.sin(t * Math.PI) + 0.07 * Math.sin(t * 9 + ph) * t;
    const p = from.clone().addScaledVector(d, t).addScaledVector(side, k);
    const g = ground(p.x, p.z);
    p.y = Math.max(g + rad(t) * (0.35 - 0.7 * t), from.y + (g - from.y) * smooth(0, 0.45, t) + (o.rise ?? 0) * Math.sin(Math.min(1, t * 1.6) * Math.PI));
    return p;
  });
  L.tube(pts, rad, r0 > 0.5 ? 12 : 7, { wob: 0.07, moss: (t, up) => (o.moss ?? 0.75) * Math.max(0, up + 0.25) * (0.7 + 0.4 * Math.sin(t * 13 + ph)) });
}

// ── 樹枝：一串點，越外面越細；回傳上面的點，方便掛東西 ──
export function bough(L: Loft, pts: readonly Vector3[], r0: number, r1: number, moss = 0.8): void {
  L.tube(pts, (t) => r0 + (r1 - r0) * t ** 0.85, r0 > 0.6 ? 14 : r0 > 0.2 ? 8 : 5, { wob: 0.05, moss: (t, up) => moss * Math.max(0, up) * (0.65 + 0.45 * Math.sin(t * 19 + r0 * 7)) });
}
// 兩點之間往下垂的線（藤、吊橋的繩子）
export function sagLine(a: Vector3, b: Vector3, sag: number, n: number): Vector3[] {
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); return p; });
}
// 藤上的葉子和小花（一片一片）；leaf 是 Geo，不用貼圖
export function vineLeaves(g: Geo, pts: readonly Vector3[], gap: number, size: number, r: Rand, flowers = 0.14): void {
  let left = gap * r();
  for (let i = 1; i < pts.length; i += 1) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const len = a.distanceTo(b);
    for (; left < len; left += gap * (0.7 + r() * 0.6)) {
      const p = a.clone().lerp(b, left / len);
      const flower = r() < flowers;
      const [t, k, c] = [r() * 6.283, size * (0.7 + r() * 0.6), flower ? pick(['#f7a8bc', '#ffffff', '#ffd6e2'], r()) : pick([LEAF.base, LEAF.light, LEAF.dark, LEAF.hi], r())];
      const [dx, dz] = [Math.cos(t) * k, Math.sin(t) * k];
      const drop = flower ? 0 : k * (0.5 + r() * 0.7);
      const mid: V3 = [p.x + dx * 0.5 - dz * 0.36, p.y - drop * 0.4, p.z + dz * 0.5 + dx * 0.36];
      const mid2: V3 = [p.x + dx * 0.5 + dz * 0.36, p.y - drop * 0.4, p.z + dz * 0.5 - dx * 0.36];
      const tip: V3 = [p.x + dx, p.y - drop, p.z + dz];
      const uv = [[0, 0], [1, 0], [1, 1], [0, 1]] as [number, number][];
      g.quad([[p.x, p.y, p.z], mid, tip, mid2], uv, [c], [1, 0.9, 0.8, 0.9], [dx, 0.7, dz], true);
      g.quad([[p.x, p.y, p.z], mid2, tip, mid], uv, [c], [0.8, 0.7, 0.62, 0.7], [dx, 0.4, dz], true);
    }
    left -= len;
  }
}

// ── 蘑菇 ──
export interface Shroom {
  // 傘的半徑、傘多高、整朵多高（到傘的邊緣）、菇柄的粗細
  r: number; dome: number; h: number; stem: number;
  cap: string; hi: string; dark: string; dots?: string; seed?: number; n?: number;
}
// 傘：底下是一圈菌褶，上面圓圓的、有斑點。原點在傘的邊緣中間；body 是一般的、dots 畫斑點（可以給發光的那塊）
export function mushroomCap(body: Loft, dots: Loft, m: Matrix4, o: Shroom): void {
  const n = o.n ?? 18;
  const { r, dome } = o;
  // 菌褶：一條亮一條暗
  const v = new Vector3();
  // 小朵的少切一點
  const small = n <= 14;
  const G = small ? n : n * 2;
  body.skin(2, G, (i, k) => {
    const a = ((i % G) / G) * Math.PI * 2;
    const q = [o.stem * 0.9, r * 0.6, r * 0.97][k]!;
    v.set(Math.sin(a) * q, [0.16 * dome, 0.02 * dome, -0.1 * dome][k]!, Math.cos(a) * q).applyMatrix4(m);
    return { p: [v.x, v.y, v.z], uv: [0, 0], c: i % 2 ? '#efe0c0' : '#cdb48a', s: [0.55, 0.78, 0.95][k]! };
  }, { closed: true });
  const K = small ? 6 : 9;
  body.revolve(m, Array.from({ length: K + 1 }, (_, k) => {
    const b = (k / K) * (Math.PI / 2);
    col.set(o.dark).lerp(new Color(o.cap), smooth(0, 0.35, k / K)).lerp(new Color(o.hi), smooth(0.45, 1, k / K) * 0.75);
    return [Math.max(0.001, r * Math.cos(b) ** 0.72), -0.1 * dome + dome * 1.1 * Math.sin(b), `#${col.getHexString()}`] as const;
  }), n, { wob: 0.018 });
  if (!o.dots) return;
  const rand = seeded(o.seed ?? 5);
  const D = small ? 6 : 9;
  for (let k = 0; k < D; k += 1) {
    const [a, u] = [k * 2.4 + rand() * 0.8, 0.18 + 0.72 * ((k + 0.5) / D) ** 0.7];
    const b = (1 - u) * (Math.PI / 2);
    const [q, y] = [r * Math.cos(b) ** 0.72, -0.1 * dome + dome * 1.1 * Math.sin(b)];
    const size = r * (0.1 + rand() * 0.1);
    const tilt = Math.atan2(u ** 1.6 * 1.9, r / dome);
    const at = m.clone().multiply(spot(Math.sin(a) * q, y, Math.cos(a) * q, a, tilt));
    if (small) dots.revolve(at, [[size, -size * 0.05, o.dots], [size * 0.6, size * 0.2, o.dots], [0.001, size * 0.26, o.dots]], 6);
    else dots.ball(at, size, size * 0.26, size, o.dots, 8, 0.9);
  }
}
// 一朵完整的蘑菇：腳站在 (x, y, z)，稍微歪
export function mushroom(body: Loft, cap: Loft, dots: Loft, x: number, y: number, z: number, o: Shroom, tilt = 0, turn = 0, stem = '#f4ead2'): void {
  const m = spot(x, y, z, turn, tilt);
  const n = Math.max(7, Math.round((o.n ?? 18) * 0.6));
  body.revolve(m, [[o.stem * 1.45, -0.04, '#cdbb96'], [o.stem * 1.25, o.h * 0.1, '#e2d3b0'], [o.stem, o.h * 0.35, stem], [o.stem * 0.86, o.h * 0.75, stem], [o.stem * 0.9, o.h + o.dome * 0.14, '#fff7e4']], n);
  mushroomCap(cap, dots, m.clone().multiply(spot(0, o.h, 0)), o);
}
// 長在樹幹上的層菇：半圓的，一層一層
export function shelfFungus(cap: Loft, x: number, y: number, z: number, a: number, r: number, c: string, edge: string): void {
  const m = spot(x, y, z, a);
  const v = new Vector3();
  const N = 8;
  const prof: [number, number, string][] = [[0.05, -r * 0.34, c], [r * 0.7, -r * 0.2, edge], [r, 0, edge], [r * 0.8, r * 0.14, c], [0.02, r * 0.24, c]];
  cap.skin(prof.length - 1, N, (i, k) => {
    const t = (i / N - 0.5) * Math.PI * 1.06;
    const [q, h, tone] = prof[k]!;
    v.set(Math.sin(t) * q, h, Math.cos(t) * q * 0.86).applyMatrix4(m);
    return { p: [v.x, v.y, v.z], uv: [0, 0], c: tone, s: k < 2 ? 0.75 : 1 };
  });
}
