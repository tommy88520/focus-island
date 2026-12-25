// 立體實景共用的大理石：灰白底、深灰和金褐色彎曲褶皺的貼圖、有大塊稜角的岩壁（Rock.sheet）、溪裡的大石頭（Rock.boulder）、鑿出來的隧道（Rock.tunnel）。
// 岩壁的網格一公尺以內一格，貼圖座標（uv）的單位是公尺；岩石的稜角用面的方向算光（flatShading）。
// 晚上的燈照在岩石上的暖光是事先算好的（glow），遠處的燈也看得到，不受「只點亮最近幾盞」的限制。
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, NoColorSpace, Vector3, type MeshLambertMaterial, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { noise, smooth, type Path } from './path';
import { paint, tile } from './textures';

type V3 = readonly [number, number, number];
const frac = (v: number) => v - Math.floor(v);

// ── 貼圖 ──
// 一張圖蓋多大（公尺）
const SPAN = { w: 44, h: 22 };
const [TW, TH] = [1024, 512];

// 會接起來的雜訊（週期是整數格），值 0～1
function wrapNoise(seed: number) {
  const r = seeded(seed);
  const N = 4096;
  const table = Float32Array.from({ length: N }, () => r());
  const at = (x: number, y: number) => table[(x * 57 + y * 131 + x * y * 7) % N]!;
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number, px0: number, py0: number) => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [fade(x - ix), fade(y - iy)];
    const m = (a: number, n: number) => ((a % n) + n) % n;
    const [x0, x1, y0, y1] = [m(ix, px0), m(ix + 1, px0), m(iy, py0), m(iy + 1, py0)];
    return (at(x0, y0) * (1 - u) + at(x1, y0) * u) * (1 - v) + (at(x0, y1) * (1 - u) + at(x1, y1) * u) * v;
  };
}

// 褶皺的岩紋：一層一層的帶子先彎來彎去，再填上灰白、深灰、金褐
const RAMP: [number, string][] = [[0, '#5f6468'], [0.16, '#868b8d'], [0.3, '#aeb1af'], [0.42, '#cfcfca'], [0.52, '#e4e2db'], [0.66, '#f3f0e8'], [0.76, '#ddd3bf'], [0.86, '#b99a6a'], [1, '#86663f']];
export const marbleTexture = (): Texture => tile(paint(TW, TH, (c, r) => {
  const n = wrapNoise(611);
  const shades = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23;
    const k = RAMP.findIndex(([a]) => t <= a);
    const [a, b] = [RAMP[Math.max(0, k - 1)]!, RAMP[Math.max(0, k)]!];
    return new Color(a[1]).lerp(new Color(b[1]), k <= 0 ? 0 : (t - a[0]) / (b[0] - a[0])).getHex();
  });
  const img = c.createImageData(TW, TH);
  for (let y = 0; y < TH; y += 1) for (let x = 0; x < TW; x += 1) {
    const [fx, fy] = [x / TW, 1 - y / TH];
    const big = n(fx * 5, fy * 2, 5, 2);
    const mid = n(fx * 13 + 0.4, fy * 6, 13, 6);
    const fine = n(fx * 60, fy * 22, 60, 22);
    // 褶皺：往上拱、往下折，中間夾幾個很急的彎
    const t = fy * 5 + (big - 0.5) * 2.5 + (mid - 0.5) * 0.72 + (fine - 0.5) * 0.09 + Math.sin((fx * 6 + big * 1.4) * Math.PI * 2) * 0.16;
    const tone = n(t * 4, 0.5, 20, 7) * 0.42 + n(t * 11, 3.5, 55, 7) * 0.33 + n(t * 31, 5.5, 155, 7) * 0.25;
    const gold = n(fx * 7 + 3, fy * 3, 7, 3);
    let v = (tone - 0.5) * 1.6 + 0.57;
    // 金褐色只在某幾帶出現
    if (v > 0.7) v = 0.7 + (v - 0.7) * (0.2 + 1.5 * smooth(0.45, 0.75, gold));
    v += (r() - 0.5) * 0.07;
    let k = 1;
    const line = Math.abs(frac(t * 7 + fine * 0.25) - 0.5);
    if (line < 0.045 && n(fx * 21, fy * 9 + 0.7, 21, 9) > 0.5) k = 0.68;
    // 層理：突出來的一層，下面是影子、上緣亮亮的
    const bed = frac(t * 1.6);
    const show = n(fx * 11, fy * 5 + 0.3, 11, 5);
    if (show > 0.46) { if (bed < 0.028) k *= 0.5; else if (bed > 0.972) k *= 1.14; else if (bed < 0.1) k *= 0.8; }
    const hex = shades[Math.min(23, Math.max(0, Math.round(v * 23)))]!;
    img.data.set([Math.min(255, ((hex >> 16) & 255) * k), Math.min(255, ((hex >> 8) & 255) * k), Math.min(255, (hex & 255) * k), 255], (y * TW + x) * 4);
  }
  c.putImageData(img, 0, 0);
  // 裂縫：歪歪的直線，旁邊一條亮邊
  for (let i = 0; i < 46; i += 1) {
    let x = r() * TW;
    let y = r() * TH;
    const lean = (r() - 0.5) * 0.9;
    const len = 20 + r() * 90;
    for (let k = 0; k < len; k += 1) {
      const [a, b] = [Math.floor(x + TW) % TW, Math.floor(y + TH) % TH];
      px(c, 'rgba(48,46,44,0.62)', a, b, r() < 0.25 ? 2 : 1, 1);
      px(c, 'rgba(255,255,250,0.4)', (a + 1) % TW, b, 1, 1);
      x += lean + (r() - 0.5) * 1.8;
      y += 1;
    }
  }
}, 611));

// 近看的細節。紅：顆粒和小坑（0.5 是不變）；綠：一條條往下流的水痕
export const marbleDetail = (): Texture => {
  const t = tile(paint(128, 128, (c, r) => {
    const n = wrapNoise(87);
    const img = c.createImageData(128, 128);
    for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) {
      const grain = n(x / 8, y / 4, 16, 32) * 0.4 + n(x / 2, y / 2, 64, 64) * 0.3 + r() * 0.3;
      const seep = n(x / 5, y / 32, 25, 4) * 0.62 + n(x / 1.6, y / 16, 80, 8) * 0.38;
      img.data.set([Math.round(70 + grain * 120), Math.round(seep * 255), 0, 255], (y * 128 + x) * 4);
    }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 46; i += 1) {
      const [x, y, w] = [Math.floor(r() * 124), Math.floor(r() * 125), 1 + Math.floor(r() * 3)];
      px(c, 'rgb(24,120,0)', x, y, w, 1 + Math.floor(r() * 2));
      px(c, 'rgb(212,120,0)', x, y + 2, w, 1);
    }
    for (let i = 0; i < 7; i += 1) {
      let [x, y] = [r() * 128, r() * 128];
      for (let k = 0; k < 26; k += 1) { px(c, 'rgb(30,120,0)', Math.floor(x + 128) % 128, Math.floor(y + 128) % 128); x += (r() - 0.35) * 2.2; y += r() * 1.4; }
    }
  }, 87));
  t.colorSpace = NoColorSpace;
  return t;
};

// glow：燈光照在岩石上的暖光開多大；wet：水痕多深
export interface RockUniforms { glow: { value: number }; wet: { value: number } }
export function marbleMaterial(kit: Kit, map: Texture, detail: Texture, u: RockUniforms, key = 'marble'): MeshLambertMaterial {
  const m = kit.building(map, { flatShading: true, side: DoubleSide });
  kit.keep(detail);
  // 高空視角在人的周圍開洞（跟建築一樣），再加自己的紋理
  const prev = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, { uDetail: { value: detail }, uGlow: u.glow, uWet: u.wet });
    sh.vertexShader = `attribute vec3 aGlow;\nvarying vec3 vGlow;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
    sh.fragmentShader = `uniform sampler2D uDetail;\nuniform float uGlow, uWet;\nvarying vec3 vGlow;\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec2 mq = vMapUv;
        vec3 mA = texture2D(map, mq / vec2(${SPAN.w.toFixed(1)}, ${SPAN.h.toFixed(1)})).rgb;
        vec3 mB = texture2D(map, mq / vec2(${(SPAN.w * 4.3).toFixed(1)}, ${(SPAN.h * 4.3).toFixed(1)}) + 0.31).rgb;
        float mD = texture2D(uDetail, mq * 0.36).r;
        // 有的地方花紋很明顯、有的地方幾乎全白
        mA = mix(vec3(0.6, 0.6, 0.58), mA, 0.42 + 0.58 * smoothstep(0.25, 0.75, texture2D(uDetail, mq * vec2(0.0045, 0.0078) + 0.13).g));
        // 滲水的痕跡：細細的、一條條往下
        float mS = smoothstep(0.55, 0.8, texture2D(uDetail, vec2(mq.x * 0.21, mq.y * 0.02)).g) * smoothstep(0.45, 0.65, texture2D(uDetail, vec2(mq.x * 0.013, mq.y * 0.004) + 0.4).g) * uWet;
        vec3 mc = mA * (0.74 + 0.52 * mB) * (0.56 + 0.98 * mD);
        diffuseColor.rgb *= mix(mc, mc * vec3(0.56, 0.55, 0.5), mS);`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vGlow * uGlow;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `rock-${key}`;
  return m;
}

// ── 稜角：空間切成一塊塊歪歪的石頭，每塊凸出來多少、往哪邊斜都不一樣 ──
function hash3(x: number, y: number, z: number, k: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(k, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function blocks(x: number, y: number, z: number, size: number): number {
  const [px0, py0, pz0] = [x / size, y / (size * 0.8), z / size];
  const [ix, iy, iz] = [Math.floor(px0), Math.floor(py0), Math.floor(pz0)];
  let best = 9;
  let out = 0;
  for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) for (let c = -1; c <= 1; c += 1) {
    const [cx, cy, cz] = [ix + a, iy + b, iz + c];
    const dx = px0 - cx - hash3(cx, cy, cz, 1);
    const dy = py0 - cy - hash3(cx, cy, cz, 2);
    const dz = pz0 - cz - hash3(cx, cy, cz, 3);
    const d = dx * dx + dy * dy + dz * dz;
    if (d >= best) continue;
    best = d;
    out = hash3(cx, cy, cz, 4) - 0.5 + dx * (hash3(cx, cy, cz, 5) - 0.5) * 0.9 + dy * (hash3(cx, cy, cz, 6) - 0.62) * 0.9 + dz * (hash3(cx, cy, cz, 7) - 0.5) * 0.9;
  }
  return out;
}
// 往外凸多少公尺（大約 -1～1）
export function rough(x: number, y: number, z: number): number {
  const bed = frac(y * 0.42 + noise(x * 0.05, z * 0.05) * 1.6 + noise(x * 0.17 + 5, z * 0.17) * 0.35);
  return blocks(x, y, z, 6.4) * 1.05 + blocks(x + 31, y, z, 2.4) * 0.42 + (0.5 - bed) * 0.24;
}

// ── 岩石的網格 ──
export interface RockLight { x: number; y: number; z: number; r: number; color: string; k: number }
export interface RockPoint {
  p: V3;
  // 貼圖座標（公尺）、稜角多大（0～1）、顏色
  uv: readonly [number, number];
  amp: number;
  tint?: readonly [number, number, number];
  // 長不長草（預設 1，乘上 SheetOptions.green）
  moss?: number;
}
export interface SheetOptions {
  // 反過來朝另一邊
  flip?: boolean;
  // 這一格不要畫（洞口）
  skip?: (x: number, y: number, z: number) => boolean;
  // 平的地方長草
  green?: number;
}
export interface Sheet { nu: number; nv: number; pos: Float32Array; nor: Float32Array }

export class Rock {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private glow: number[] = [];
  private idx: number[] = [];

  constructor(private lights: readonly RockLight[] = []) {}

  private lit(x: number, y: number, z: number, nx: number, ny: number, nz: number): [number, number, number] {
    const out: [number, number, number] = [0, 0, 0];
    for (const l of this.lights) {
      const [dx, dy, dz] = [l.x - x, l.y - y, l.z - z];
      const d = Math.hypot(dx, dy, dz);
      if (d > l.r) continue;
      const face = Math.max(0, (dx * nx + dy * ny + dz * nz) / (d || 1)) * 0.8 + 0.2;
      const k = (1 - d / l.r) ** 2 * face * l.k;
      const c = new Color(l.color);
      out[0] += c.r * k; out[1] += c.g * k; out[2] += c.b * k;
    }
    return out;
  }

  // 一片岩面：at(i, j) 給沒有稜角的位置；法線是 i 方向 × j 方向（flip 反過來）
  sheet(nu: number, nv: number, at: (i: number, j: number) => RockPoint, o: SheetOptions = {}): Sheet {
    const W = nu + 1;
    const pts: RockPoint[] = [];
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) pts.push(at(i, j));
    const pos = new Float32Array(pts.length * 3);
    const nor = new Float32Array(pts.length * 3);
    const base = this.pos.length / 3;
    const [a, b, n] = [new Vector3(), new Vector3(), new Vector3()];
    const get = (i: number, j: number) => pts[Math.min(nv, Math.max(0, j)) * W + Math.min(nu, Math.max(0, i))]!.p;
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) {
      const k = j * W + i;
      const q = pts[k]!;
      a.set(...get(i + 1, j)).sub(b.set(...get(i - 1, j)));
      const c = new Vector3(...get(i, j + 1)).sub(b.set(...get(i, j - 1)));
      n.crossVectors(a, c);
      if (n.lengthSq() < 1e-10) n.set(0, 1, 0); else n.normalize();
      if (o.flip) n.negate();
      const [x, y, z] = q.p;
      const bump = q.amp > 0 ? rough(x, y, z) : 0;
      // 格子歪一點，才不會看到整齊的三角形
      const [ja, jb] = q.amp > 0 && i > 0 && i < nu ? [(hash3(i, j, 1, 9) - 0.5) * 0.22, (hash3(i, j, 2, 9) - 0.5) * 0.22] : [0, 0];
      const d = bump * q.amp;
      const p: [number, number, number] = [x + n.x * d + a.x * ja + c.x * jb, y + n.y * d + a.y * ja + c.y * jb, z + n.z * d + a.z * ja + c.z * jb];
      pos.set(p, k * 3);
      nor.set([n.x, n.y, n.z], k * 3);
      this.pos.push(...p);
      this.nor.push(n.x, n.y, n.z);
      this.uv.push(...q.uv);
      const t = q.tint ?? [1, 1, 1];
      // 凹進去的暗、凸出來的亮；一大片一大片的深淺
      const shade = (0.8 + 0.2 * Math.max(-1.5, Math.min(1, bump * 1.3))) * (0.92 + noise(x * 0.07 + y * 0.05, z * 0.07 - y * 0.03) * 0.13);
      const moss = (o.green ?? 0) * (q.moss ?? 1) * smooth(0.45, 0.8, n.y + bump * 0.25) * smooth(-0.35, 0.3, noise(x * 0.4, z * 0.4 + y * 0.2));
      this.col.push(t[0] * shade * (1 - 0.62 * moss), t[1] * shade * (1 - 0.4 * moss), t[2] * shade * (1 - 0.78 * moss));
      this.glow.push(...this.lit(...p, n.x, n.y, n.z));
    }
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
      const k = j * W + i;
      const [A, B, C, D] = [k, k + 1, k + W + 1, k + W];
      if (o.skip) {
        const m = (e: 0 | 1 | 2) => (pos[A * 3 + e]! + pos[B * 3 + e]! + pos[C * 3 + e]! + pos[D * 3 + e]!) / 4;
        if (o.skip(m(0), m(1), m(2))) continue;
      }
      const tri = hash3(i, j, 5, 9) < 0.5 ? [A, B, C, A, C, D] : [A, B, D, B, C, D];
      if (o.flip) tri.reverse();
      for (const v of tri) this.idx.push(base + v);
    }
    return { nu, nv, pos, nor };
  }

  // 大石頭：有稜角的蛋，水線附近深一點
  boulder(x: number, y: number, z: number, rx: number, ry: number, rz: number, turn: number, o: { fine?: number; wet?: number; tint?: readonly [number, number, number]; amp?: number } = {}): void {
    const nu = Math.round(12 * (o.fine ?? 1));
    const nv = Math.round(8 * (o.fine ?? 1));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const t = o.tint ?? [1, 1, 1];
    const size = (rx + ry + rz) / 3;
    this.sheet(nu, nv, (i, j) => {
      const a = ((i % nu) / nu) * Math.PI * 2;
      const b = (j / nv - 0.5) * Math.PI;
      // 比球方一點
      const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.78;
      const [lx, ly, lz] = [sq(Math.cos(a) * Math.cos(b)), sq(Math.sin(b)), sq(-Math.sin(a) * Math.cos(b))];
      const k = 1 + blocks(x + lx * 1.4 + turn, y + ly * 1.2, z + lz * 1.4, 1.1) * 0.42 * (o.amp ?? 1);
      const py = y + ly * ry * k;
      const w = o.wet === undefined ? 1 : 0.58 + 0.42 * smooth(o.wet, o.wet + 0.35, py);
      return { p: [x + (lx * rx * c + lz * rz * s) * k, py, z + (-lx * rx * s + lz * rz * c) * k], uv: [(i / nu) * size * 6 + x * 3, (j / nv) * size * 3 + z * 2], amp: 0, tint: [t[0] * w, t[1] * w, t[2] * w] };
    });
  }

  // 鑿出來的隧道：沿著路的拱形洞，粗粗的岩壁；洞口附近照得到外面的光
  tunnel(path: Path, t: Bore, o: { day?: number; dark?: number; gap?: number; ends?: readonly [boolean, boolean] } = {}): void {
    const [n, m] = [Math.round((t.to - t.from) / 0.42), 26];
    const [lit, dark] = [o.day ?? 0.85, o.dark ?? 0.3];
    this.sheet(n, m, (i, j) => {
      const s = t.from + ((t.to - t.from) * i) / n;
      const e = boreEdge(t, j / m);
      const q = path.toWorld(s, e.lat);
      const y = path.heightAt(s) + e.y;
      // 只往外挖，不會凸進來；一鑿一鑿的痕跡
      const cut = Math.max(0, 0.2 + rough(q.x * 2.1, y * 2.1, q.z * 2.1) * 0.36);
      const out = path.toWorld(s, e.lat + e.nl * cut);
      const [a, b] = [o.ends?.[0] === false ? 9 : s - t.from, o.ends?.[1] === false ? 9 : t.to - s];
      const k = dark + (lit - dark) * Math.max(Math.exp(-a * 0.62), Math.exp(-b * 0.5));
      return { p: [out.x, y + e.ny * cut, out.z], uv: [s, e.run], amp: 0, tint: [k, k * 0.98, k * 0.95] };
    });
  }

  // 分成兩塊：會擋陽光的、不擋的（太高的岩壁讓一點光進來）；共用同一份頂點
  split(open: (x: number, y: number, z: number) => boolean): [BufferGeometry, BufferGeometry] {
    const lists: [number[], number[]] = [[], []];
    for (let i = 0; i < this.idx.length; i += 3) {
      const [a, b, c] = [this.idx[i]!, this.idx[i + 1]!, this.idx[i + 2]!];
      const m = (e: number) => (this.pos[a * 3 + e]! + this.pos[b * 3 + e]! + this.pos[c * 3 + e]!) / 3;
      lists[open(m(0), m(1), m(2)) ? 1 : 0].push(a, b, c);
    }
    const g = this.build();
    const h = new BufferGeometry();
    for (const [name, v] of Object.entries(g.attributes)) h.setAttribute(name, v);
    g.setIndex(lists[0]);
    h.setIndex(lists[1]);
    return [g, h];
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aGlow', new Float32BufferAttribute(this.glow, 3));
    g.setIndex(this.idx);
    return g;
  }
}

export interface Bore { from: number; to: number; half: number; spring: number; top: number }
// 洞的輪廓：直的牆到 spring，上面是拱；t 0～1 從左邊地上繞到右邊地上
export function boreEdge(b: Bore, t: number): { lat: number; y: number; nl: number; ny: number; run: number } {
  const rise = b.top - b.spring;
  const arc = Math.PI * ((b.half + rise) / 2);
  const total = b.spring * 2 + arc;
  const run = t * total;
  if (run < b.spring) return { lat: -b.half, y: run, nl: -1, ny: 0, run };
  if (run > b.spring + arc) return { lat: b.half, y: total - run, nl: 1, ny: 0, run };
  const a = Math.PI * (1 - (run - b.spring) / arc);
  return { lat: Math.cos(a) * b.half, y: b.spring + Math.sin(a) * rise, nl: Math.cos(a), ny: Math.sin(a), run };
}
export function inBore(b: Bore, lat: number, y: number, pad = 0): boolean {
  const w = b.half + pad;
  if (Math.abs(lat) > w || y > b.top + pad) return false;
  return y < b.spring || (lat / w) ** 2 + ((y - b.spring) / (b.top + pad - b.spring)) ** 2 < 1;
}
