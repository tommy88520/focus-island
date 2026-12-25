// 立體實景共用的「書」：造型工具 Form（球、環、曲面、任意形狀的板子）、書牆貼圖、會飛的書、閱覽桌、檯燈、一疊疊的書。
// 會飛的書：const flock = flyingBooks(kit, 120, (i, t, o) => { o.position.set(…); o.rotation.set(…); })，update 裡叫 flock.update(t)。
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, MeshLambertMaterial, NearestFilter, Object3D, RepeatWrapping, SRGBColorSpace, ShapeUtils, Vector2, Vector3,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { paint, pick, tile } from './textures';

export type V3 = readonly [number, number, number];
type UV = readonly [number, number];
type Rand = () => number;
export const COVERS = ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#f2b134', '#2f8f83', '#d9776a', '#5a6fa8', '#e8e0d0', '#b5651d'] as const;
export const PAPER = '#fbf6e8';
export const GILT = '#d9b65a';

// ── 造型工具：跟 Geo 一樣把東西收集成一整塊網格，多了球、環、曲面和任意形狀的板子；法線是平滑的 ──
export interface BoxOpts { color: string; top?: string; ao?: number; along?: boolean; noBottom?: boolean }
export class Form {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  private seed = 7;
  private readonly c = new Color();
  private readonly v = new Vector3();
  m = new Matrix4();
  // perMeter：貼圖一公尺重複幾次
  constructor(readonly perMeter = 1) {}
  get empty(): boolean { return !this.idx.length; }
  get triangles(): number { return this.idx.length / 3; }
  at(x: number, y: number, z: number, ry = 0): this { this.m.makeRotationY(ry).setPosition(x, y, z); return this; }
  private off(): UV { this.seed = (this.seed * 16807) % 2147483647; return [(this.seed % 997) / 997, (this.seed % 691) / 691]; }
  vert(p: V3, n: V3, u: number, v: number, color: string, shade = 1): number {
    this.v.set(...p).applyMatrix4(this.m);
    this.pos.push(this.v.x, this.v.y, this.v.z);
    this.v.set(...n).transformDirection(this.m);
    this.nor.push(this.v.x, this.v.y, this.v.z);
    this.uv.push(u, v);
    this.c.set(color).multiplyScalar(shade);
    this.col.push(this.c.r, this.c.g, this.c.b);
    return this.pos.length / 3 - 1;
  }
  // 四個角逆時針
  quad(p: readonly [V3, V3, V3, V3], uv: readonly [UV, UV, UV, UV] | null, color: string, shade: number | readonly number[] = 1, normal?: V3): void {
    const [a, b, d] = [p[0], p[1], p[3]];
    const [e, f] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]] as const;
    const n: V3 = normal ?? [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    let q = uv;
    if (!q) { const [u, v] = this.off(); const [w, h] = [Math.hypot(...e) * this.perMeter, Math.hypot(...f) * this.perMeter]; q = [[u, v], [u + w, v], [u + w, v + h], [u, v + h]]; }
    const i = p.map((x, k) => this.vert(x, n, q[k]![0], q[k]![1], color, typeof shade === 'number' ? shade : shade[k]!))[0]!;
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // 曲面：u、v 各走 nu、nv 格；法線用附近的點算（flip 換一面）
  surf(nu: number, nv: number, f: (u: number, v: number) => V3, o: { color: string | ((u: number, v: number) => string); shade?: (u: number, v: number) => number; uv?: (u: number, v: number) => UV; flip?: boolean; flat?: boolean }): void {
    const e = 1e-3;
    const [a, b, n] = [new Vector3(), new Vector3(), new Vector3()];
    const normal = (u: number, v: number): V3 => {
      const [u0, u1, v0, v1] = [Math.max(0, u - e), Math.min(1, u + e), Math.max(0, v - e), Math.min(1, v + e)];
      a.set(...f(u1, v)).sub(b.set(...f(u0, v)));
      if (a.lengthSq() < 1e-14) { const w = Math.min(0.999, Math.max(0.001, v)) + (v > 0.5 ? -0.02 : 0.02); a.set(...f(u1, w)).sub(b.set(...f(u0, w))); }
      n.set(...f(u, v1)).sub(b.set(...f(u, v0)));
      a.cross(n).normalize();
      if (o.flip) a.negate();
      return [a.x, a.y, a.z];
    };
    const put = (u: number, v: number, nn: V3) => { const q = o.uv?.(u, v) ?? [u, v]; return this.vert(f(u, v), nn, q[0], q[1], typeof o.color === 'string' ? o.color : o.color(u, v), o.shade?.(u, v) ?? 1); };
    const link = (i: number, j: number, k: number, l: number) => { if (o.flip) this.idx.push(i, k, j, i, l, k); else this.idx.push(i, j, k, i, k, l); };
    if (o.flat) {
      for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
        const [u0, u1, v0, v1] = [i / nu, (i + 1) / nu, j / nv, (j + 1) / nv];
        const nn = normal((u0 + u1) / 2, (v0 + v1) / 2);
        link(put(u0, v0, nn), put(u1, v0, nn), put(u1, v1, nn), put(u0, v1, nn));
      }
      return;
    }
    const base = this.pos.length / 3;
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) put(i / nu, j / nv, normal(i / nu, j / nv));
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const q = base + j * (nu + 1) + i; link(q, q + 1, q + nu + 2, q + nu + 1); }
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts): void {
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2];
    const ao = o.ao ?? 1;
    const k = this.perMeter;
    const face = (p: readonly [V3, V3, V3, V3], a: number, b: number, color: string, shade: number | readonly number[]) => {
      const [u, v] = this.off();
      this.quad(p, o.along ? [[u, v], [u, v + a * k], [u + b * k, v + a * k], [u + b * k, v]] : [[u, v], [u + a * k, v], [u + a * k, v + b * k], [u, v + b * k]], color, shade);
    };
    const s = [ao, ao, 1, 1];
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], w, h, o.color, s);
    face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], w, h, o.color, s);
    face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], d, h, o.color, s);
    face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], d, h, o.color, s);
    face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], w, d, o.top ?? o.color, 1);
    if (!o.noBottom) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], w, d, o.color, ao * 0.8);
  }
  // 車出來的形狀：profile 是 [半徑, 高度]，由下往上；inside 是只看得到裡面
  lathe(x: number, z: number, profile: readonly UV[], n: number, color: string | ((seg: number) => string), o: { a0?: number; a1?: number; inside?: boolean; flat?: boolean; shade?: (seg: number, end: 0 | 1) => number; round?: number } = {}): void {
    const [a0, a1] = [o.a0 ?? 0, o.a1 ?? Math.PI * 2];
    let run = 0;
    for (let j = 0; j < profile.length - 1; j += 1) {
      const [[r0, y0], [r1, y1]] = [profile[j]!, profile[j + 1]!];
      const len = Math.hypot(r1 - r0, y1 - y0);
      const turns = o.round ?? Math.max(1, Math.round((a1 - a0) * Math.max(r0, r1) * this.perMeter));
      const v0 = run * this.perMeter;
      run += len;
      const v1 = run * this.perMeter;
      this.surf(n, 1, (u, v) => { const [a, r] = [a0 + (a1 - a0) * u, r0 + (r1 - r0) * v]; return [x + Math.sin(a) * r, y0 + (y1 - y0) * v, z + Math.cos(a) * r]; },
        { color: typeof color === 'string' ? color : color(j), flip: !!o.inside, flat: !!o.flat, shade: (_, v) => o.shade?.(j, v < 0.5 ? 0 : 1) ?? 1, uv: (u, v) => [u * turns, v0 + (v1 - v0) * v] });
    }
  }
  cyl(x: number, y0: number, z: number, r0: number, r1: number, h: number, n: number, color: string, ao = 1, top?: string): void {
    this.lathe(x, z, [[r0, y0], [r1, y0 + h]], n, color, { shade: (_, e) => (e ? 1 : ao) });
    if (top) this.disc(x, y0 + h, z, r1, n, top);
  }
  // 平平的圓（朝上；down 朝下）
  disc(x: number, y: number, z: number, r: number, n: number, color: string, o: { down?: boolean; r0?: number; uv?: (x: number, z: number) => UV } = {}): void {
    const r0 = o.r0 ?? 0;
    this.surf(n, 1, (u, v) => { const a = u * Math.PI * 2; const q = r + (r0 - r) * v; return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; },
      { color, flip: !!o.down, uv: (u, v) => { const a = u * Math.PI * 2; const q = r + (r0 - r) * v; const [dx, dz] = [Math.sin(a) * q, Math.cos(a) * q]; return o.uv?.(dx, dz) ?? [dx * this.perMeter, dz * this.perMeter]; } });
  }
  ball(p: V3, r: V3 | number, color: string, n = 12, bright = 1): void {
    const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r;
    const base = this.pos.length / 3;
    const M = Math.max(4, Math.round(n * 0.6));
    for (let j = 0; j <= M; j += 1) for (let i = 0; i <= n; i += 1) {
      const [a, b] = [(i / n) * Math.PI * 2, (j / M) * Math.PI - Math.PI / 2];
      const d: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
      this.vert([p[0] + d[0] * rx, p[1] + d[1] * ry, p[2] + d[2] * rz], [d[0] / rx, d[1] / ry, d[2] / rz], i / n, j / M, color, bright * (0.86 + 0.14 * d[1]));
    }
    for (let j = 0; j < M; j += 1) for (let i = 0; i < n; i += 1) { const q = base + j * (n + 1) + i; this.idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
  }
  // 細長的桿子：從 a 到 b
  rod(a: V3, b: V3, r: number, color: string, n = 6, r1 = r): void {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const old = this.m.clone();
    this.m.multiply(new Matrix4().makeRotationY(Math.atan2(d.x, d.z)).setPosition(...a)).multiply(new Matrix4().makeRotationX(Math.acos(Math.min(1, Math.max(-1, d.y / len)))));
    this.cyl(0, 0, 0, r, r1, len, n, color);
    this.m.copy(old);
  }
  // 沿著一條線的管子
  tube(f: (k: number) => V3, r: number | ((k: number) => number), color: string, along = 20, n = 6): void {
    const [p, q, t, s, w] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    this.surf(n, along, (u, v) => {
      p.set(...f(v));
      t.set(...f(Math.min(1, v + 0.01))).sub(q.set(...f(Math.max(0, v - 0.01)))).normalize();
      s.set(0, 1, 0).cross(t);
      if (s.lengthSq() < 1e-3) s.set(1, 0, 0).cross(t);
      s.normalize();
      w.copy(t).cross(s);
      const [a, k] = [u * Math.PI * 2, typeof r === 'number' ? r : r(v)];
      return [p.x + (s.x * Math.cos(a) + w.x * Math.sin(a)) * k, p.y + (s.y * Math.cos(a) + w.y * Math.sin(a)) * k, p.z + (s.z * Math.cos(a) + w.z * Math.sin(a)) * k];
    }, { color, uv: (u, v) => [u, v * along * 0.3] });
  }
  // 平躺的環
  ring(x: number, y: number, z: number, R: number, r: number, color: string, n = 32, k = 6): void {
    this.tube((q) => [x + Math.sin(q * Math.PI * 2) * R, y, z + Math.cos(q * Math.PI * 2) * R], r, color, n, k);
  }
  // 任意形狀的板子：外框 [x, y]（逆時針），正面在 z、往後厚 depth；uv 不給就用公尺
  slab(shape: readonly UV[], z: number, depth: number, color: string, o: { side?: string; back?: boolean; uv?: (x: number, y: number) => UV; shade?: (x: number, y: number) => number } = {}): void {
    const pts = shape.map(([a, b]) => new Vector2(a, b));
    if (ShapeUtils.isClockWise(pts)) pts.reverse();
    const uv = o.uv ?? ((a: number, b: number): UV => [a * this.perMeter, b * this.perMeter]);
    const faces = ShapeUtils.triangulateShape(pts, []);
    const put = (zz: number, nz: number, flip: boolean) => {
      const base = this.pos.length / 3;
      for (const p of pts) this.vert([p.x, p.y, zz], [0, 0, nz], ...uv(p.x, p.y), color, o.shade?.(p.x, p.y) ?? 1);
      for (const [a, b, c] of faces as [number, number, number][]) this.idx.push(base + a, base + (flip ? c : b), base + (flip ? b : c));
    };
    put(z, 1, false);
    if (o.back) put(z - depth, -1, true);
    if (depth > 0) pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!; this.quad([[p.x, p.y, z - depth], [q.x, q.y, z - depth], [q.x, q.y, z], [p.x, p.y, z]], null, o.side ?? color, 0.92); });
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}
// 一疊材質一起搬位置：B.at(…) 之後每一塊都在同一個座標裡畫
export abstract class FormBag {
  m = new Matrix4();
  protected abstract forms(): readonly { m: Matrix4 }[];
  private sync(): this { for (const f of this.forms()) f.m.copy(this.m); return this; }
  at(x: number, y: number, z: number, ry = 0): this { this.m.makeRotationY(ry).setPosition(x, y, z); return this.sync(); }
  // 在現在的座標裡再搬一次，畫完搬回來
  in(x: number, y: number, z: number, ry: number, draw: () => void, rx = 0, rz = 0): void {
    const old = this.m.clone();
    this.m.multiply(new Matrix4().makeRotationY(ry).setPosition(x, y, z));
    if (rx) this.m.multiply(new Matrix4().makeRotationX(rx));
    if (rz) this.m.multiply(new Matrix4().makeRotationZ(rz));
    this.sync();
    draw();
    this.m.copy(old);
    this.sync();
  }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
}
// 常用的外框
export const starShape = (r: number, inner: number, points: number, rot = 0, cx = 0, cy = 0): UV[] => Array.from({ length: points * 2 }, (_, k) => { const a = rot + (k / (points * 2)) * Math.PI * 2 + Math.PI / 2; const q = k % 2 ? inner : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
// 拱門形：底邊中間在 (cx, y0)
export const archShape = (w: number, h: number, y0 = 0, cx = 0, n = 10): UV[] => {
  const r = w / 2;
  const s = Math.max(0, h - r);
  return [[cx - r, y0], [cx + r, y0], ...Array.from({ length: n + 1 }, (_, i): UV => { const a = (i / n) * Math.PI; return [cx + Math.cos(a) * r, y0 + s + Math.sin(a) * Math.min(r, h)]; })];
};
export const moonShape = (r: number, cx = 0, cy = 0, n = 18): UV[] => {
  const out = Array.from({ length: n + 1 }, (_, i): UV => { const a = 0.55 + (i / n) * (Math.PI * 2 - 1.9); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const [p, q] = [out[0]!, out[n]!];
  const inner = Array.from({ length: n - 1 }, (_, i): UV => { const k = (i + 1) / n; const bx = q[0] + (p[0] - q[0]) * k; const by = q[1] + (p[1] - q[1]) * k; const bow = Math.sin(k * Math.PI) * r * 0.62; const [dx, dy] = [p[0] - q[0], p[1] - q[1]]; const l = Math.hypot(dx, dy); const s = Math.sign((cx - (p[0] + q[0]) / 2) * dy - (cy - (p[1] + q[1]) / 2) * dx) || 1; return [bx + (dy / l) * bow * s, by - (dx / l) * bow * s]; });
  return [...out, ...inner];
};

// ── 書牆貼圖：cols 格寬、rows 層高，每格一個木框的書架，暖暖的燈從上面照下來。橫的、直的都接得起來 ──
export interface ShelfOptions { cols?: number; rows?: number; shelves?: number; seed?: number; wood?: readonly [string, string, string]; covers?: readonly string[] }
export function bookWallTexture(o: ShelfOptions = {}): CanvasTexture {
  const { cols = 8, rows = 3, shelves = 5, seed = 4242, wood = ['#a8703f', '#7a4a2c', '#472a1c'], covers = COVERS } = o;
  const [W, H] = [128, 152];
  const canvas = paint(W * cols, H * rows, (c, r) => {
    const book = (x: number, base: number, w: number, h: number) => {
      const color = pick(covers, r());
      px(c, color, x, base - h, w, h);
      px(c, 'rgba(255,255,255,0.28)', x, base - h, 1, h);
      px(c, 'rgba(20,8,20,0.34)', x + w - 1, base - h, 1, h);
      px(c, 'rgba(255,255,255,0.22)', x, base - h, w, 1);
      if (w > 3 && r() < 0.7) { const g = r() < 0.6 ? '#f0cf74' : 'rgba(255,248,230,0.8)'; px(c, g, x + 1, base - h + 3, w - 2, 1); if (r() < 0.6) px(c, g, x + 1, base - 4, w - 2, 1); if (r() < 0.4) px(c, g, x + 1, base - Math.floor(h * 0.55), w - 2, 3); }
    };
    for (let row = 0; row < rows; row += 1) for (let col = 0; col < cols; col += 1) {
      const [x0, y0] = [col * W, row * H];
      px(c, wood[1], x0, y0, W, H);
      const [top, floor] = [y0 + 12, y0 + H - 8];
      const step = (floor - top) / shelves;
      px(c, '#23121a', x0 + 7, top, W - 14, floor - top);
      for (let k = 0; k < shelves; k += 1) {
        const base = Math.round(top + step * (k + 1)) - 3;
        const tall = Math.round(step) - 5;
        let x = x0 + 8;
        const end = x0 + W - 8;
        while (x < end - 2) {
          const q = r();
          if (q < 0.07) { x += 3 + Math.floor(r() * 6); continue; }
          if (q < 0.12 && x < end - 16) {
            // 平放的一小疊、小玩意
            const n = 2 + Math.floor(r() * 3);
            for (let j = 0; j < n; j += 1) { px(c, pick(covers, r()), x + (j % 2), base - 3 * (j + 1), 14, 3); px(c, 'rgba(20,8,20,0.35)', x + (j % 2), base - 3 * j - 1, 14, 1); }
            x += 17;
            continue;
          }
          if (q < 0.14) { px(c, '#e8c25a', x + 1, base - 8, 6, 8); px(c, '#9fe6ff', x + 2, base - 13, 4, 5); px(c, '#ffffff', x + 3, base - 12, 1, 2); x += 10; continue; }
          const w = Math.min(end - x, 3 + Math.floor(r() * 5));
          book(x, base, w, Math.round(tall * (0.66 + r() * 0.32)));
          x += w;
        }
        // 層板：上面亮、下面有影子
        px(c, wood[0], x0 + 6, base, W - 12, 1);
        px(c, wood[1], x0 + 6, base + 1, W - 12, 2);
        px(c, 'rgba(10,4,16,0.55)', x0 + 7, base + 3, W - 14, 2);
      }
      // 燈光：上面中間最亮，往兩邊、往下暗
      const g = c.createRadialGradient(x0 + W / 2, top, 6, x0 + W / 2, top + 30, W * 0.85);
      g.addColorStop(0, 'rgba(255,214,140,0.42)');
      g.addColorStop(0.45, 'rgba(255,190,120,0.12)');
      g.addColorStop(1, 'rgba(24,6,40,0.42)');
      c.fillStyle = g;
      c.fillRect(x0 + 6, top, W - 12, floor - top);
      // 木框：左右的柱子、上面的楣板和金線
      for (const x of [x0, x0 + W - 7]) { px(c, wood[1], x, y0, 7, H); px(c, wood[0], x + 2, y0, 2, H); px(c, wood[2], x + (x === x0 ? 6 : 0), y0, 1, H); }
      px(c, wood[1], x0, y0, W, 12);
      px(c, wood[0], x0, y0 + 1, W, 2);
      px(c, '#e0b85c', x0, y0 + 9, W, 1);
      px(c, wood[2], x0 + 7, y0 + 11, W - 14, 1);
      px(c, '#e8c25a', x0 + W / 2 - 5, y0 + 4, 10, 4);
      px(c, wood[2], x0, y0 + H - 6, W, 6);
      px(c, wood[0], x0, y0 + H - 7, W, 2);
    }
  }, seed);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = NearestFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}

// ── 會飛的書：攤開的書，兩邊像翅膀一樣拍。一群一次畫完 ──
const WING = 0.5;
const LONG = 0.74;
function openBook(): BufferGeometry {
  const f = new Form();
  const marks: number[] = [];
  const mark = (v: number, draw: () => void) => { draw(); const n = f.build().getAttribute('position').count; while (marks.length < n) marks.push(v); };
  // 左右兩頁：微微鼓起來
  const bulge = (k: number) => 0.075 * Math.sin(Math.PI * Math.min(1, k * 1.1 + 0.06)) + 0.02;
  for (const s of [-1, 1]) {
    mark(1, () => f.surf(5, 1, (u, v) => { const k = s > 0 ? u : 1 - u; return [s * k * WING, bulge(k), LONG / 2 - v * LONG]; }, { color: '#ffffff', uv: (u, v) => [0.02 + u * 0.96, 0.27 + v * 0.71], shade: (u) => 0.8 + 0.2 * Math.min(1, (s > 0 ? u : 1 - u) * 5) }));
    // 書口（側邊一頁一頁的線）
    mark(1, () => {
      for (const z of [-1, 1]) for (let i = 0; i < 5; i += 1) { const [a, b] = [i / 5, (i + 1) / 5]; const p: [V3, V3, V3, V3] = [[s * a * WING, 0.012, (z * LONG) / 2], [s * b * WING, 0.012, (z * LONG) / 2], [s * b * WING, bulge(b), (z * LONG) / 2], [s * a * WING, bulge(a), (z * LONG) / 2]]; f.quad(s * z > 0 ? p : [p[1], p[0], p[3], p[2]], [[0.1, 0.05], [0.2, 0.05], [0.2, 0.2], [0.1, 0.2]], '#d8ccb0'); }
      const e: [V3, V3, V3, V3] = [[s * WING, 0.012, LONG / 2], [s * WING, 0.012, -LONG / 2], [s * WING, bulge(1), -LONG / 2], [s * WING, bulge(1), LONG / 2]];
      f.quad(s > 0 ? e : [e[1], e[0], e[3], e[2]], [[0.1, 0.05], [0.2, 0.05], [0.2, 0.2], [0.1, 0.2]], '#d8ccb0');
    });
    // 封面：底下一片，比書頁大一點
    mark(0, () => {
      const w = WING + 0.045;
      const l = LONG / 2 + 0.035;
      f.surf(4, 1, (u, v) => [s * u * w, 0.008, (s > 0 ? 1 : -1) * (l - v * 2 * l)], { color: '#ffffff', uv: () => [0.5, 0.1] });
      f.surf(4, 1, (u, v) => [s * u * w, -0.016, (s > 0 ? -1 : 1) * (l - v * 2 * l)], { color: '#ffffff', uv: () => [0.5, 0.1], shade: () => 0.82 });
    });
    mark(2, () => f.quad([[s * 0.3, -0.02, -0.12 * s], [s * 0.3, -0.02, 0.12 * s], [s * 0.42, -0.02, 0], [s * 0.42, -0.02, 0]], [[0.5, 0.1], [0.5, 0.1], [0.5, 0.1], [0.5, 0.1]], GILT, 1, [0, -1, 0]));
  }
  const g = f.build();
  g.setAttribute('aPage', new Float32BufferAttribute(marks, 1));
  return g;
}
// 書頁上的字（下面四分之一是空白，給封面用）
const pageTexture = () => tile(paint(32, 48, (c, r) => {
  px(c, '#ffffff', 0, 0, 32, 48);
  px(c, '#fbf6e8', 0, 0, 32, 35);
  for (let y = 4; y < 31; y += 3) px(c, '#a89c88', 4, y, 14 + Math.floor(r() * 11), 1);
  if (r() < 2) { px(c, '#c98a5a', 5, 13, 9, 8); px(c, '#f2d9a0', 7, 15, 5, 4); }
}, 77));
export interface FlockOptions { flap?: number; rest?: number; speed?: number; glow?: number; covers?: readonly string[]; seed?: number }
export function flyingBooks(kit: Kit, count: number, pose: (i: number, t: number, o: Object3D) => void, o: FlockOptions = {}) {
  const r = seeded(o.seed ?? 1701);
  const glow = { value: o.glow ?? 0.25 };
  const mat = kit.keep(new MeshLambertMaterial({ map: kit.keep(pageTexture()), vertexColors: true, side: DoubleSide }));
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: kit.time, uGlow: glow, uFlap: { value: new Vector2(o.rest ?? 0.32, o.flap ?? 0.55) } });
    sh.vertexShader = `attribute float aPage; attribute vec2 aBeat; uniform float uTime; uniform vec2 uFlap;
      float wingAt(float x){ return uFlap.x + uFlap.y * sin(uTime * aBeat.y + aBeat.x - abs(x) * .9); }
      ${sh.vertexShader}`
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { float an = wingAt(position.x) * (position.x < 0. ? -1. : 1.); objectNormal = vec3(objectNormal.x * cos(an) - objectNormal.y * sin(an), objectNormal.x * sin(an) + objectNormal.y * cos(an), objectNormal.z); }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n { float an = wingAt(position.x) * (position.x < 0. ? -1. : 1.); transformed.xy = vec2(position.x * cos(an) - position.y * sin(an), position.x * sin(an) + position.y * cos(an)); }')
      .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = aPage > 1.5 ? vec3(.8, .55, .16) : aPage > .5 ? color.rgb : vColor.rgb;');
    sh.fragmentShader = `uniform float uGlow;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  mat.customProgramCacheKey = () => 'flying-book';
  const geo = kit.keep(openBook());
  geo.setAttribute('aBeat', new InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, () => [r() * 6.283, (o.speed ?? 5) * (0.75 + r() * 0.5)]).flat()), 2));
  const mesh = new InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { ghost: true, moves: true });
  const c = new Color();
  for (let i = 0; i < count; i += 1) mesh.setColorAt(i, c.set((o.covers ?? COVERS)[i % (o.covers ?? COVERS).length]!));
  kit.scene.add(mesh);
  kit.keep(mesh);
  const dummy = new Object3D();
  return {
    mesh, glow,
    update(t: number) {
      for (let i = 0; i < count; i += 1) { dummy.scale.setScalar(1); pose(i, t, dummy); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// ── 桌上的東西 ──
export interface BookForms { wood: Form; plain: Form; lamp: Form }
// 闔起來的書：平放，中心在 (x, z)、底在 y。書背朝 -x
export function closedBook(g: Form, x: number, y: number, z: number, w: number, h: number, d: number, color: string): void {
  const t = Math.min(0.12, h * 0.14);
  g.box(x + t * 0.5, y + h / 2, z, w - t, h - t * 2, d - t * 1.4, { color: PAPER, ao: 0.86 });
  g.box(x, y + t / 2, z, w, t, d, { color, ao: 0.8 });
  g.box(x, y + h - t / 2, z, w, t, d, { color });
  g.box(x - w / 2 + t / 2, y + h / 2, z, t, h, d, { color, ao: 0.9 });
  for (const s of [-0.32, 0.32]) g.box(x - w / 2 + t * 0.4, y + h / 2, z + s * d, t * 0.95, h + 0.004, d * 0.05, { color: GILT });
}
// 一疊書：每本轉一點
export function bookPile(b: BookForms & FormBag, x: number, y: number, z: number, n: number, k: number, r: Rand): number {
  let h = y;
  for (let i = 0; i < n; i += 1) {
    const [w, t, d] = [(0.3 - i * 0.012) * k, (0.055 + r() * 0.035) * k, (0.4 - i * 0.015) * k];
    const color = pick(COVERS, r());
    b.in(x + (r() - 0.5) * 0.04 * k, h, z + (r() - 0.5) * 0.04 * k, (r() - 0.5) * 0.7, () => closedBook(b.plain, 0, 0, 0, w, t, d, color));
    h += t;
  }
  return h;
}
// 攤開放著的書：兩頁微微鼓起
export function readingBook(b: BookForms & FormBag, x: number, y: number, z: number, ry: number, cover: string, k = 1): void {
  b.in(x, y, z, ry, () => {
    const g = b.plain;
    g.box(0, 0.012 * k, 0, 0.56 * k, 0.024 * k, 0.38 * k, { color: cover });
    for (const s of [-1, 1]) {
      g.surf(5, 1, (u, v) => { const q = s > 0 ? u : 1 - u; return [s * q * 0.26 * k, (0.026 + 0.034 * Math.sin(Math.PI * Math.min(1, q * 1.08 + 0.05))) * k, (0.175 - v * 0.35) * k]; }, { color: PAPER, shade: (u) => 0.82 + 0.18 * Math.min(1, (s > 0 ? u : 1 - u) * 4) });
      for (let i = 0; i < 6; i += 1) g.quad([[(s * 0.13 - 0.085) * k, 0.0625 * k, (-0.115 + i * 0.042) * k], [(s * 0.13 + 0.085 - (i % 3) * 0.02) * k, 0.0625 * k, (-0.115 + i * 0.042) * k], [(s * 0.13 + 0.085 - (i % 3) * 0.02) * k, 0.0625 * k, (-0.127 + i * 0.042) * k], [(s * 0.13 - 0.085) * k, 0.0625 * k, (-0.127 + i * 0.042) * k]], null, '#b0a490', 1, [0, 1, 0]);
    }
  });
}
// 檯燈：銅的底座、彎彎的脖子、綠玻璃燈罩，下面露出一圈光
export function deskLamp(b: BookForms & FormBag, x: number, y: number, z: number, shade = '#2f8f83', k = 1): void {
  b.in(x, y, z, 0, () => {
    b.plain.cyl(0, 0, 0, 0.1 * k, 0.085 * k, 0.03 * k, 14, '#c9a24a', 0.8, '#e8c25a');
    b.plain.cyl(0, 0.03 * k, 0, 0.016 * k, 0.014 * k, 0.32 * k, 8, '#d9b65a');
    b.plain.lathe(0, 0, [[0.17 * k, 0.33 * k], [0.155 * k, 0.4 * k], [0.09 * k, 0.455 * k], [0.02 * k, 0.47 * k]], 16, shade);
    b.plain.ring(0, 0.33 * k, 0, 0.168 * k, 0.009 * k, '#e8c25a', 18, 5);
    b.plain.ball([0, 0.485 * k, 0], 0.02 * k, '#e8c25a', 8);
    b.lamp.disc(0, 0.338 * k, 0, 0.155 * k, 14, '#ffffff', { down: true });
    b.lamp.ball([0, 0.34 * k, 0], [0.06 * k, 0.045 * k, 0.06 * k], '#ffffff', 10);
  });
}
// 閱覽長桌：桌面 w × d，正面（人坐的那邊）朝 -z；桌上有攤開的書、書堆、墨水瓶、檯燈。回傳桌面高度
export function readingTable(b: BookForms & FormBag, w: number, d: number, r: Rand, o: { cloth?: string; lamp?: string } = {}): number {
  const H = 0.62;
  const top = H + 0.07;
  b.wood.box(0, H + 0.035, 0, w, 0.07, d, { color: '#a86c42', top: '#c08552', along: true });
  b.wood.box(0, H - 0.05, 0, w - 0.18, 0.12, d - 0.16, { color: '#7a4a2e', along: true });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [lx, lz] = [x * (w / 2 - 0.13), z * (d / 2 - 0.13)];
    b.wood.lathe(lx, lz, [[0.06, 0], [0.075, 0.05], [0.045, 0.12], [0.07, 0.3], [0.05, 0.46], [0.08, 0.55]], 10, '#7a4a2e');
  }
  b.wood.box(0, 0.16, 0, w - 0.3, 0.06, 0.08, { color: '#6a4028', along: true });
  // 桌巾：中間一條，兩邊垂下來
  const cloth = o.cloth ?? '#4a3a7a';
  b.plain.box(0, top + 0.004, 0, 0.62, 0.012, d + 0.03, { color: cloth });
  for (const s of [-1, 1]) { b.plain.box(0, top - 0.13, s * (d / 2 + 0.012), 0.62, 0.27, 0.012, { color: cloth, ao: 0.8 }); b.plain.box(0, top - 0.24, s * (d / 2 + 0.018), 0.62, 0.025, 0.014, { color: GILT }); }
  for (const s of [-1, 1]) b.plain.box(s * 0.29, top + 0.008, 0, 0.022, 0.013, d + 0.03, { color: GILT });
  readingBook(b, -w * 0.25, top, -d * 0.2, Math.PI + 0.06, '#4f81bd');
  readingBook(b, w * 0.25, top, -d * 0.2, Math.PI - 0.08, '#c0504d');
  bookPile(b, -w * 0.4, top, d * 0.24, 4, 0.9, r);
  bookPile(b, w * 0.41, top, d * 0.2, 3, 0.9, r);
  deskLamp(b, 0, top + 0.01, d * 0.12, o.lamp ?? '#2f8f83');
  // 墨水瓶和羽毛筆
  b.plain.cyl(w * 0.13, top, d * 0.16, 0.05, 0.04, 0.07, 10, '#1f2752', 0.9, '#34407a');
  b.plain.rod([w * 0.13, top + 0.05, d * 0.16], [w * 0.13 + 0.09, top + 0.36, d * 0.16 + 0.03], 0.006, '#f4f0e6', 5);
  b.plain.slab([[0, 0], [0.07, 0.06], [0.06, 0.2], [0.0, 0.26], [-0.03, 0.12]].map(([x, y]) => [x! + w * 0.13 + 0.05, y! + top + 0.18] as UV), d * 0.16 + 0.025, 0.004, '#f4f0e6', { back: true });
  return top;
}
// 閱覽椅：椅面朝 +z，矮矮的椅背（鏡頭在後面也看得到人）
export function readingChair(b: BookForms & FormBag, cushion = '#6a4a9a'): void {
  b.wood.box(0, 0.4, 0, 0.56, 0.07, 0.52, { color: '#7a4a2e', along: true });
  b.plain.box(0, 0.455, 0.01, 0.48, 0.055, 0.44, { color: cushion, ao: 0.85 });
  for (const x of [-0.23, 0.23]) { for (const z of [-0.2, 0.2]) b.wood.box(x, 0.19, z, 0.055, 0.38, 0.055, { color: '#6a4028', ao: 0.7 }); b.wood.box(x, 0.62, -0.23, 0.05, 0.42, 0.05, { color: '#7a4a2e' }); b.plain.ball([x, 0.86, -0.23], 0.036, '#e8c25a', 8); }
  b.wood.box(0, 0.76, -0.235, 0.46, 0.1, 0.04, { color: '#8a5636', along: true });
  b.plain.box(0, 0.63, -0.225, 0.38, 0.12, 0.05, { color: cushion });
}
