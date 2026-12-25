// 海生館自己的東西：水底光影（caustics）、圓圓的魚和珊瑚、鯨鯊、水母、玻璃、招牌、房間。
// 水裡的東西都用同一組顏色（Sea）：離鏡頭越遠越融進水色，跟背景的水接在一起。
import {
  AdditiveBlending, BackSide, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Matrix3, Matrix4, MeshLambertMaterial,
  Points, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type Material, type Mesh, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from '../engine';
import type { Geo } from '../geo';
import { noise } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { arch, at } from './aquariumPath';

type V3 = readonly [number, number, number];
type C = CanvasRenderingContext2D;

// ── 水的顏色和光紋 ──
export function makeSea(time: { value: number }) {
  return { uTime: time, uDeep: { value: new Color() }, uShal: { value: new Color() }, uCausC: { value: new Color() }, uMurk: { value: 0.05 }, uLift: { value: 0 } };
}
export type Sea = ReturnType<typeof makeSea>;
const LIB = `uniform float uTime; uniform vec3 uDeep, uShal, uCausC; uniform float uMurk, uLift;
  vec3 waterAt(float y){ return mix(uDeep, uShal, smoothstep(-3.0, 9.5, y)); }
  float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // 水面的光紋：一格一格的
  float caus(vec2 w){
    vec2 q = floor(w * 20.0) / 20.0;
    vec2 p = mod(q * 1.75, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float tt = uTime * 0.55 + 20.0;
    for (int n = 0; n < 4; n++) {
      float t = tt * (1.0 - 3.5 / float(n + 1));
      i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
    }
    return pow(abs(1.17 - pow(c / 4.0, 1.4)), 7.0);
  }`;

export const plain = (kit: Kit) => kit.keep(new MeshLambertMaterial({ vertexColors: true }));
export interface Mirror { p: Vector3; n: Vector3; a: Vector3; half: number; h: number; k: number }
interface AquaOpts {
  key: string;
  // 光紋多亮
  caus?: number;
  // 在水裡：越遠越融進水色
  water?: boolean;
  // 表面一格一格的深淺（不會動的東西才用）
  grain?: boolean;
  // 變形：給 aqP（位置）、aqN（法線）
  body?: string;
  head?: string;
  // 打亮的地板：倒映一面水族箱，光紋也從那邊打過來
  mirror?: Mirror;
  uniforms?: Record<string, { value: unknown }>;
}
// 讓一般的材質多了光紋、水色、變形
export function aqua<M extends Material>(m: M, sea: Sea, o: AquaOpts): M {
  const prev = m.onBeforeCompile.bind(m);
  const mir = o.mirror;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, sea, o.uniforms, mir ? { uMP: { value: mir.p }, uMN: { value: mir.n }, uMA: { value: mir.a }, uMS: { value: new Vector3(mir.half, mir.h, mir.k) } } : {});
    sh.vertexShader = `varying vec3 vAqW;\nuniform float uTime;\n${o.head ?? ''}\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vAqW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    if (o.body) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `vec3 aqP = position; vec3 aqN = normal;\n${o.body}\nvec3 objectNormal = aqN;`).replace('#include <begin_vertex>', 'vec3 transformed = aqP;');
    let light = '';
    if (o.grain) light += 'outgoingLight *= 0.86 + 0.26 * h21(floor(vAqW.xz * 15.0) + floor(vAqW.y * 15.0) * 7.3);\n';
    // 水裡的東西晚上自己有一點亮（螢光珊瑚）
    if (o.water) light += 'outgoingLight += diffuseColor.rgb * uLift;\n';
    if (o.caus || mir) {
      light += `float aqUp = inverseTransformDirection(normal, viewMatrix).y;
        float aqC = caus(vAqW.xz + vAqW.y * vec2(0.6, 0.45)) * ${(o.caus ?? 0).toFixed(2)};\n`;
      if (mir) light += 'float aqD = dot(uMP - vAqW, uMN); aqC *= exp(-max(0.0, aqD) * 0.13) * smoothstep(uMS.x + 4.0, uMS.x - 1.0, abs(dot(vAqW - uMP, uMA)));\n';
      light += 'outgoingLight += (diffuseColor.rgb * 0.8 + 0.2) * uCausC * aqC * smoothstep(-0.3, 0.7, aqUp);\n';
    }
    if (mir) light += `{ vec3 vv = normalize(vAqW - cameraPosition);
        vec3 wob = vec3(h21(floor(vAqW.xz * 1.25)) - 0.5, 0.0, h21(floor(vAqW.xz * 1.25) + 3.7) - 0.5) * 0.035;
        vec3 rr = reflect(vv, normalize(vec3(0.0, 1.0, 0.0) + wob)); float dn = dot(rr, uMN);
        if (dn > 0.01) { vec3 hh = vAqW + rr * (aqD / dn); vec3 rel = hh - uMP; float ma = abs(dot(rel, uMA));
          float inn = smoothstep(uMS.x + 0.6, uMS.x * 0.55, ma) * smoothstep(-0.3, 1.2, rel.y) * smoothstep(uMS.y + 0.3, uMS.y * 0.45, rel.y);
          outgoingLight += waterAt(hh.y) * (0.75 + 0.6 * caus(vec2(dot(rel, uMA), rel.y) * 0.6)) * inn * uMS.z * (0.2 + 0.8 * pow(1.0 - max(0.0, -vv.y), 2.5)); } }\n`;
    sh.fragmentShader = `varying vec3 vAqW;\n${LIB}\n${mir ? 'uniform vec3 uMP, uMN, uMA, uMS;' : ''}\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `${light}\n#include <opaque_fragment>`);
    if (o.water) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(waterAt(vAqW.y), gl_FragColor.rgb, exp(-distance(vAqW, cameraPosition) * uMurk));');
  };
  m.customProgramCacheKey = () => `aqua-${o.key}`;
  return m;
}
// 水的盡頭：四面牆和水面。牆上有一道一道往下淡掉的光，水面有光紋
export const waterShell = (sea: Sea): ShaderMaterial => new ShaderMaterial({
  fog: false, side: DoubleSide, uniforms: { ...sea },
  vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vW; varying vec3 vN; ${LIB}
    void main(){
      vec3 c = waterAt(vW.y);
      if (abs(vN.y) > 0.5) {
        float k = caus(vW.xz * 0.45) + caus(vW.zx * 0.21 + 3.0) * 0.7;
        c = c * 1.15 + uCausC * k * 0.55 * exp(-distance(vW, cameraPosition) * uMurk * 0.8);
      } else {
        float a = floor(dot(vW.xz, vec2(vN.z, -vN.x)) * 7.0) / 7.0 + vW.y * 0.22;
        float ray = pow(max(0.0, sin(a * 0.8 + sin(uTime * 0.13) * 2.0) * 0.5 + sin(a * 2.1 - uTime * 0.17) * 0.3 + sin(a * 4.7 + uTime * 0.1) * 0.2), 2.0);
        c += uShal * ray * 0.5 * smoothstep(-1.0, 8.5, vW.y);
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// ── 圓圓的造型：一個一個球、管子、鰭收集成一塊網格（平滑的法線、頂點色）──
type Tint = string | ((x: number, y: number, z: number) => string);
const col = new Color();
const UP = new Vector3(0, 1, 0);
export class Soft {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];
  private idx: number[] = [];
  m = new Matrix4();

  // 顏色可以照原本的座標決定；sway：越往上越會被水推動（記在 uv.y）
  put(g: BufferGeometry, tint: Tint, m: Matrix4, sway?: (y: number) => number): void {
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const base = this.pos.length / 3;
    const all = this.m.clone().multiply(m);
    const nm = new Matrix3().getNormalMatrix(all);
    const v = new Vector3();
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i);
      col.set(typeof tint === 'string' ? tint : tint(v.x, v.y, v.z));
      this.uv.push(0, sway ? sway(v.y) : 0);
      v.applyMatrix4(all);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.nor.push(v.x, v.y, v.z);
      this.col.push(col.r, col.g, col.b);
    }
    const ix = g.getIndex();
    if (ix) for (let i = 0; i < ix.count; i += 1) this.idx.push(base + ix.getX(i));
    g.dispose();
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, tint: Tint, seg = 12): void {
    this.put(new SphereGeometry(1, seg, Math.max(3, Math.round(seg * 0.65))), tint, new Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z));
  }
  // 兩點之間的圓管，頭是圓的；sway 是兩頭的搖擺量
  tube(a: Vector3, b: Vector3, r: number, color: string, tip = color, seg = 6, sway: [number, number] = [0, 0]): void {
    const d = b.clone().sub(a);
    const len = d.length();
    const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(UP, d.normalize()), new Vector3(1, 1, 1));
    this.put(new CapsuleGeometry(r, len, seg > 5 ? 2 : 1, seg), (_x, y) => (y > len * 0.3 ? tip : color), m, (y) => sway[0] + (sway[1] - sway[0]) * Math.min(1, Math.max(0, y / len + 0.5)));
  }
  // 頂點直接給
  mesh(verts: { p: V3; n: V3; c: string; uv?: readonly [number, number] }[], idx: number[]): void {
    const base = this.pos.length / 3;
    const nm = new Matrix3().getNormalMatrix(this.m);
    const v = new Vector3();
    for (const q of verts) {
      v.set(...q.p).applyMatrix4(this.m);
      this.pos.push(v.x, v.y, v.z);
      v.set(...q.n).applyMatrix3(nm).normalize();
      this.nor.push(v.x, v.y, v.z);
      col.set(q.c);
      this.col.push(col.r, col.g, col.b);
      this.uv.push(...(q.uv ?? [0, 0]));
    }
    for (const i of idx) this.idx.push(base + i);
  }
  // 身體：沿著 z 一圈一圈；[z, 半寬, 半高, 中心高度]。tint(u, z)：u 0 是肚子、1 是背
  loft(rings: readonly (readonly [number, number, number, number])[], around: number, tint: (u: number, z: number) => string, uv?: (u: number, z: number) => [number, number]): void {
    const verts: { p: V3; n: V3; c: string; uv?: [number, number] }[] = [];
    const idx: number[] = [];
    rings.forEach(([z, w, h, y], k) => {
      const a = rings[Math.max(0, k - 1)]!;
      const b = rings[Math.min(rings.length - 1, k + 1)]!;
      // 變細的地方法線往外偏
      const lean = -((b[1] + b[2]) - (a[1] + a[2])) / 2 / (b[0] - a[0] || 1);
      for (let i = 0; i <= around; i += 1) {
        const t = (i / around) * Math.PI * 2;
        const u = (1 - Math.cos(t)) / 2;
        verts.push({ p: [Math.sin(t) * w, y - Math.cos(t) * h, z], n: [Math.sin(t) * h, -Math.cos(t) * w, lean * Math.min(w, h)], c: tint(u, z), ...(uv ? { uv: uv(u, z) } : {}) });
        if (k && i < around) {
          const q = k * (around + 1) + i;
          const o = q - around - 1;
          // z 由大到小、由小到大都要朝外
          if (rings[k]![0] > rings[k - 1]![0]) idx.push(o, o + 1, q + 1, o, q + 1, q); else idx.push(o, q + 1, o + 1, o, q, q + 1);
        }
      }
    });
    this.mesh(verts, idx);
  }
  // 鰭：前緣從 a、後緣從 b 開始，往 tip 收尖；厚厚的、邊緣圓圓的
  fin(a: V3, b: V3, tip: V3, thick: number, tint: string, uv?: readonly [number, number], fine = false): void {
    const [A, B, T] = [new Vector3(...a), new Vector3(...b), new Vector3(...tip)];
    const n = A.clone().sub(B).cross(T.clone().sub(B)).normalize();
    const N = fine ? 6 : 3;
    const M = fine ? 4 : 2;
    for (const s of [1, -1]) {
      const verts: { p: V3; n: V3; c: string; uv?: readonly [number, number] }[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= N; i += 1) for (let j = 0; j <= M; j += 1) {
        const t = i / N;
        const k = j / M;
        // 尖端留一點寬度，看起來圓圓的
        const w = Math.sqrt(1 - t * t * 0.97);
        const mid = A.clone().lerp(B, 0.5).lerp(T, t);
        const p = mid.addScaledVector(A.clone().sub(B), (0.5 - k) * w * (1 - t * 0.45));
        const f = Math.sin(k * Math.PI) * thick * w;
        p.addScaledVector(n, s * f);
        const nn = n.clone().multiplyScalar(s).addScaledVector(A.clone().sub(B).normalize(), Math.cos(k * Math.PI) * 0.6);
        verts.push({ p: [p.x, p.y, p.z], n: [nn.x, nn.y, nn.z], c: tint, ...(uv ? { uv: [uv[0] + k * 0.1, uv[1] + t * 0.1] as const } : {}) });
        if (i < N && j < M) { const q = i * (M + 1) + j; if (s > 0) idx.push(q, q + 1, q + M + 2, q, q + M + 2, q + M + 1); else idx.push(q, q + M + 2, q + 1, q, q + M + 1, q + M + 2); }
      }
      this.mesh(verts, idx);
    }
  }
  // 眼睛：黑眼珠加一點白光
  eyes(x: number, y: number, z: number, r: number): void {
    for (const s of [-1, 1]) {
      this.ball(s * x, y, z, r * 0.6, r, r, '#141a2c', r > 0.05 ? 12 : 6);
      this.ball(s * (x + r * 0.42), y + r * 0.35, z + r * 0.3, r * 0.3, r * 0.32, r * 0.32, '#ffffff', 4);
    }
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// ── 魚（頭朝 +z，長度約 1）──
type Rings = [number, number, number, number][];
const FISH: Rings = [[-0.42, 0.012, 0.035, 0], [-0.3, 0.035, 0.07, 0], [-0.08, 0.075, 0.145, 0], [0.16, 0.09, 0.165, 0], [0.34, 0.07, 0.12, -0.005], [0.46, 0.03, 0.05, -0.01], [0.48, 0.004, 0.006, -0.01]];
const scaled = (rings: Rings, w: number, h: number): Rings => rings.map(([z, a, b, y]) => [z, a * w, b * h, y]);
export function sardine(): BufferGeometry {
  const g = new Soft();
  g.loft(scaled(FISH, 0.8, 0.72), 6, (u) => (u > 0.72 ? '#5f8fb0' : u > 0.5 ? '#cfe4ee' : '#f4fbff'));
  g.fin([0, 0.02, -0.38], [0, -0.02, -0.38], [0, 0.13, -0.56], 0.004, '#9fc0d2');
  g.fin([0, 0.02, -0.38], [0, -0.02, -0.38], [0, -0.13, -0.56], 0.004, '#9fc0d2');
  return g.build();
}
export function reefFish(kind: 'butterfly' | 'clown' | 'tang' | 'anthias'): BufferGeometry {
  const g = new Soft();
  const look = {
    butterfly: { w: 1, h: 2.25, tail: '#ffe14a', fin: '#ffc81e', c: (_u: number, z: number) => (Math.abs(z - 0.32) < 0.06 ? '#23262e' : z > 0.38 ? '#fff6d0' : z < -0.28 ? '#23262e' : '#ffd92e') },
    clown: { w: 1.5, h: 1.35, tail: '#ff8a24', fin: '#ff7a14', c: (_u: number, z: number) => (Math.abs(z - 0.2) < 0.055 || Math.abs(z + 0.06) < 0.055 || Math.abs(z + 0.3) < 0.04 ? '#ffffff' : '#ff7a1c') },
    tang: { w: 1, h: 1.8, tail: '#ffe03a', fin: '#1f4fd8', c: (u: number, z: number) => (z < -0.3 ? '#ffe03a' : u > 0.55 && z < 0.25 && z > -0.2 ? '#16245c' : '#2f6df0') },
    anthias: { w: 1.1, h: 1.2, tail: '#ff9ac0', fin: '#ff7fae', c: (u: number, z: number) => (z > 0.1 && u > 0.5 ? '#ffb060' : '#ff6f9c') },
  }[kind];
  const rings: Rings = [];
  for (let i = 0; i < FISH.length - 1; i += 1) for (const k of [0, 0.5]) { const [a, b] = [FISH[i]!, FISH[i + 1]!]; rings.push([0, 1, 2, 3].map((q) => a[q]! + (b[q]! - a[q]!) * k) as [number, number, number, number]); }
  rings.push(FISH[FISH.length - 1]!);
  g.loft(scaled(rings, look.w, look.h), 8, look.c);
  const H = 0.15 * look.h;
  for (const s of [1, -1]) g.fin([0, 0.03, -0.36], [0, -0.03, -0.36], [0, s * 0.17, -0.6], 0.01, look.tail);
  g.fin([0, H * 0.8, 0.2], [0, H * 0.55, -0.24], [0, H * 1.55, -0.16], 0.012, look.fin);
  g.fin([0, -H * 0.8, 0.05], [0, -H * 0.5, -0.24], [0, -H * 1.4, -0.18], 0.012, look.fin);
  for (const s of [-1, 1]) g.fin([s * 0.07 * look.w, -0.03, 0.18], [s * 0.07 * look.w, -0.06, 0.06], [s * 0.2 * look.w, -0.09, 0], 0.008, look.fin);
  g.eyes(0.052 * look.w, 0.035, 0.34, 0.042);
  return g.build();
}
export function shark(): BufferGeometry {
  const g = new Soft();
  g.loft([[-0.42, 0.012, 0.022, 0.01], [-0.3, 0.03, 0.04, 0.008], [-0.12, 0.062, 0.075, 0], [0.08, 0.086, 0.1, 0], [0.24, 0.085, 0.092, 0], [0.38, 0.062, 0.058, 0.004], [0.47, 0.034, 0.026, 0.008], [0.495, 0.004, 0.004, 0.008]], 14, (u) => (u > 0.5 ? '#6f8597' : u > 0.38 ? '#93a6b4' : '#f0f5f7'));
  g.fin([0, 0.085, 0.13], [0, 0.085, -0.03], [0, 0.215, -0.06], 0.009, '#667c8e');
  g.fin([0, 0.03, -0.24], [0, 0.03, -0.31], [0, 0.075, -0.33], 0.005, '#667c8e');
  g.fin([0, 0.025, -0.38], [0, -0.01, -0.42], [0, 0.2, -0.6], 0.008, '#667c8e');
  g.fin([0, 0.02, -0.38], [0, -0.015, -0.42], [0, -0.1, -0.53], 0.007, '#667c8e');
  for (const s of [-1, 1]) g.fin([s * 0.07, -0.04, 0.2], [s * 0.07, -0.04, 0.07], [s * 0.27, -0.1, 0], 0.009, '#7b90a1');
  g.eyes(0.05, 0.02, 0.4, 0.013);
  return g.build();
}
// 魟魚：扁扁的菱形，翅膀上下拍（寬約 1）
export function ray(): BufferGeometry {
  const g = new Soft();
  const [NX, NZ] = [12, 7];
  const r = seeded(77);
  const spots = Array.from({ length: 16 }, () => [r() * 1 - 0.5, r() * 0.7 - 0.4] as const);
  for (const s of [1, -1]) {
    const verts: { p: V3; n: V3; c: string }[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= NX; i += 1) for (let j = 0; j <= NZ; j += 1) {
      const x = (i / NX) * 2 - 1;
      const q = j / NZ;
      const c = 0.42 * (1 - Math.abs(x) ** 1.5) + 0.012;
      const z = 0.06 - Math.abs(x) * 0.12 + (0.5 - q) * 2 * c * (q < 0.5 ? 0.95 : 0.85);
      const y = s * Math.sin(q * Math.PI) * 0.085 * (1 - Math.abs(x)) ** 1.1 * (s > 0 ? 1 : 0.5);
      const spot = spots.some(([a, b]) => Math.hypot(a - x * 0.5, b - z) < 0.045);
      verts.push({ p: [x * 0.5, y, z], n: [x * 0.5, s, (0.5 - q) * 0.5], c: s < 0 ? '#eef4f2' : spot ? '#7fd8ff' : '#a98a5c' });
      if (i < NX && j < NZ) { const k = i * (NZ + 1) + j; if (s > 0) idx.push(k, k + NZ + 2, k + NZ + 1, k, k + 1, k + NZ + 2); else idx.push(k, k + NZ + 1, k + NZ + 2, k, k + NZ + 2, k + 1); }
    }
    g.mesh(verts, idx.reverse());
  }
  g.tube(new Vector3(0, 0, -0.28), new Vector3(0, 0.02, -0.95), 0.012, '#8a7048', '#5c4a30', 5);
  for (const s of [-1, 1]) { g.ball(s * 0.075, 0.075, 0.26, 0.035, 0.035, 0.04, '#a98a5c', 8); g.ball(s * 0.092, 0.085, 0.275, 0.02, 0.024, 0.024, '#141a2c', 6); }
  return g.build();
}
export function turtle(): BufferGeometry {
  const g = new Soft();
  // 殼：六角形的花紋
  g.ball(0, 0.04, 0, 0.33, 0.17, 0.4, (x, y, z) => (y < -0.1 ? '#f2e4b4' : Math.min(Math.abs(Math.sin(x * 4.4)), Math.abs(Math.sin(z * 4.2 + (Math.abs(x) > 0.35 ? 1.1 : 0)))) < 0.2 ? '#4a3a22' : '#8a7a3a'), 26);
  g.ball(0, -0.04, 0, 0.28, 0.09, 0.35, '#f2e4b4', 14);
  g.ball(0, 0.03, 0.47, 0.095, 0.09, 0.12, (x, y, z) => (y > 0.1 && Math.sin(x * 9) * Math.sin(z * 9) > 0 ? '#5f7a44' : '#a8bc7c'), 14);
  g.tube(new Vector3(0, 0.01, 0.3), new Vector3(0, 0.02, 0.42), 0.06, '#b8c890');
  g.eyes(0.078, 0.05, 0.5, 0.024);
  for (const s of [-1, 1]) {
    g.fin([s * 0.24, 0, 0.3], [s * 0.27, 0, 0.13], [s * 0.72, -0.02, -0.02], 0.022, '#7f9a5a');
    g.fin([s * 0.18, -0.01, -0.26], [s * 0.1, -0.01, -0.36], [s * 0.34, -0.03, -0.55], 0.018, '#7f9a5a');
  }
  return g.build();
}

// 身體的擺動
export const WAVE = {
  fish: 'aqP.x += sin(uTime * 9.0 + position.z * 6.0 + aS.z) * 0.07 * smoothstep(0.35, -0.5, position.z);',
  shark: 'aqP.x += sin(uTime * 2.4 + position.z * 5.0 + aS.z) * 0.06 * smoothstep(0.4, -0.5, position.z);',
  ray: 'aqP.y += sin(uTime * 1.9 + aS.z - abs(position.x) * 3.2) * position.x * position.x * 0.8;',
  turtle: 'aqP.y += sin(uTime * 1.5 + aS.z) * max(0.0, abs(position.x) - 0.28) * 0.75; aqP.z -= cos(uTime * 1.5 + aS.z) * max(0.0, abs(position.x) - 0.28) * 0.3;',
} as const;
// 一隻一隻繞著橢圓游：位置、方向都在 shader 裡算
export interface Swim { x: number; y: number; z: number; rot: number; a: number; b: number; phase: number; speed: number; size: number; bob: number; seed: number }
export function swimmers(kit: Kit, sea: Sea, g: BufferGeometry, wave: keyof typeof WAVE, list: Swim[]): Mesh {
  const ig = new InstancedBufferGeometry();
  for (const n of ['position', 'normal', 'color'] as const) ig.setAttribute(n, g.getAttribute(n));
  ig.setIndex(g.getIndex());
  ig.instanceCount = list.length;
  ig.setAttribute('aE', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.x, s.y, s.z, s.rot])), 4));
  ig.setAttribute('aR', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.a, s.b, s.phase, s.speed])), 4));
  ig.setAttribute('aS', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.size, s.bob, s.seed])), 3));
  const m = aqua(plain(kit), sea, {
    key: `swim-${wave}`, water: true, caus: 0.4,
    head: 'attribute vec4 aE; attribute vec4 aR; attribute vec3 aS;',
    body: `${WAVE[wave]}
      float th = aR.z + aR.w * uTime; vec2 lp = vec2(aR.x * cos(th), aR.y * sin(th)); vec2 ld = normalize(vec2(-aR.x * sin(th), aR.y * cos(th))) * sign(aR.w);
      float cr = cos(aE.w), sr = sin(aE.w); mat2 rm = mat2(cr, sr, -sr, cr); lp = rm * lp; ld = rm * ld;
      vec3 T = normalize(vec3(ld.x, cos(uTime * 0.5 + aS.z) * aS.y * 0.35, ld.y)); vec3 R = normalize(vec3(T.z, 0.0, -T.x)); vec3 U = cross(T, R);
      aqP *= aS.x; aqP = aE.xyz + vec3(lp.x, sin(uTime * 0.5 + aS.z) * aS.y, lp.y) + R * aqP.x + U * aqP.y + T * aqP.z;
      aqN = R * aqN.x + U * aqN.y + T * aqN.z;`,
  });
  const mesh = kit.add(ig, m, false, false);
  mesh.frustumCulled = false;
  return mesh;
}

// ── 鯨鯊：背上一格一格的白點，嘴寬寬的，肚子白白的 ──
export const whaleTexture = (): Texture => tile(paint(256, 96, (c, r) => {
  const edge = (x: number) => 62 + Math.sin(x * 0.06) * 3;
  for (let x = 0; x < 256; x += 1) for (let y = 0; y < 96; y += 1) px(c, y > edge(x) + (r() < 0.5 ? 2 : 0) ? '#f3f8f8' : y > edge(x) - 7 && r() < 0.5 ? '#7ea6bf' : pick(['#3d6c92', '#416f95', '#38668c'], r()), x, y);
  // 直的、橫的淡淡的線，格子中間一顆點
  for (let x = 6; x < 250; x += 13) for (let y = 0; y < 56; y += 1) if (y % 9 !== 4) px(c, '#5b8bac', x, y);
  for (let y = 9; y < 60; y += 13) for (let x = 0; x < 250; x += 1) if (x % 7 !== 2) px(c, '#5687a8', x, y);
  for (let x = 12; x < 250; x += 13) for (let y = 3; y < 60; y += 13) { px(c, '#e9f6fb', x - 1, y, 4, 3); px(c, '#ffffff', x, y, 2, 3); }
  // 頭上的點小小密密的
  for (let i = 0; i < 90; i += 1) px(c, '#e4f2f8', 214 + Math.floor(r() * 36), Math.floor(r() * 56), 2, 2);
  // 鰓
  for (let i = 0; i < 5; i += 1) px(c, '#234a69', 196 + i * 4, 34, 1, 20);
}, 41));
export const WHALE_LEN = 7;
export function whale(): BufferGeometry {
  const g = new Soft();
  const key: Rings = [[-3.35, 0.07, 0.15, 0.08], [-2.9, 0.16, 0.24, 0.06], [-2.2, 0.36, 0.42, 0.03], [-1.2, 0.66, 0.68, 0], [0, 0.94, 0.86, 0], [1.1, 1.08, 0.88, 0], [2.1, 1.14, 0.78, -0.02], [2.8, 1.12, 0.6, -0.04], [3.2, 1.03, 0.44, -0.05], [3.42, 0.9, 0.3, -0.06], [3.5, 0.78, 0.2, -0.07]];
  const rings: Rings = [];
  for (let i = 0; i < key.length - 1; i += 1) for (const k of [0, 0.34, 0.67]) { const e = k * k * (3 - 2 * k) * 0.4 + k * 0.6; const [a, b] = [key[i]!, key[i + 1]!]; rings.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e]); }
  rings.push(key[key.length - 1]!);
  g.loft(rings, 28, () => '#ffffff', (u, z) => [(z + 3.5) / 7, u]);
  // 嘴：寬寬的一條，裡面深色、嘴唇白白的
  const plain: [number, number] = [0.52, 0.06];
  const flat = (y: number, rx: number, ry: number, z: number, c: string) => g.ball(0, y, z, rx, ry, 0.07, c, 20);
  flat(-0.07, 0.8, 0.21, 3.5, '#dfeef2');
  flat(-0.07, 0.72, 0.13, 3.535, '#1b3048');
  const back: [number, number] = [0.4, 0.62];
  g.fin([0, 0.72, -0.2], [0, 0.62, -1.05], [0, 1.5, -1.15], 0.07, '#ffffff', back, true);
  g.fin([0, 0.36, -2.05], [0, 0.3, -2.45], [0, 0.72, -2.6], 0.04, '#ffffff', back, true);
  g.fin([0, 0.24, -2.95], [0, 0.02, -3.4], [0, 1.6, -4.15], 0.07, '#ffffff', back, true);
  g.fin([0, 0.12, -3.0], [0, -0.06, -3.4], [0, -0.75, -3.75], 0.06, '#ffffff', back, true);
  for (const s of [-1, 1]) {
    g.fin([s * 0.9, -0.38, 1.75], [s * 0.9, -0.42, 0.85], [s * 2.35, -0.95, 0.35], 0.08, '#ffffff', back, true);
    g.fin([s * 0.4, -0.45, -1.35], [s * 0.36, -0.45, -1.7], [s * 0.75, -0.7, -1.95], 0.04, '#ffffff', plain);
  }
  g.eyes(1.07, -0.06, 2.95, 0.1);
  return g.build();
}
export const SPINE = 17;
const REACH = 8.4;
// 鯨鯊的背脊：沿著一圈路線彎，尾巴慢慢擺
export class Loop {
  private pts: Vector3[];
  LENGTH: number;
  constructor(list: Vector3[]) {
    this.pts = list;
    this.LENGTH = list.reduce((sum, p, i) => sum + p.distanceTo(list[(i + 1) % list.length]!), 0);
  }
  at(d: number, to: Vector3): Vector3 {
    const n = this.pts.length;
    const u = ((((d / this.LENGTH) % 1) + 1) % 1) * n;
    const i = Math.floor(u) % n;
    return to.lerpVectors(this.pts[i]!, this.pts[(i + 1) % n]!, u - Math.floor(u));
  }
  // 離某一點最近的地方是第幾公尺
  near(p: Vector3): number {
    let best = 0;
    this.pts.forEach((q, i) => { if (q.distanceTo(p) < this.pts[best]!.distanceTo(p)) best = i; });
    return (best / this.pts.length) * this.LENGTH;
  }
}
export function pose(spine: Vector3[], loop: Loop, d: number, t: number): void {
  const side = new Vector3();
  const ahead = new Vector3();
  spine.forEach((p, i) => {
    const z = (i / (SPINE - 1) - 0.5) * REACH;
    loop.at(d + z, p);
    loop.at(d + z + 0.3, ahead).sub(p);
    side.set(ahead.z, 0, -ahead.x).normalize();
    const tail = Math.min(1, Math.max(0, (1.6 - z) / 5.8));
    p.addScaledVector(side, Math.sin(t * 1.25 + z * 0.55) * 0.55 * tail * tail);
  });
}
export function whaleMaterial(kit: Kit, sea: Sea, spine: Vector3[], water: boolean): Material {
  const map = whaleTexture();
  // 大廳吊著的那隻：高空視角會開洞
  const m = water ? kit.lambert(map) : kit.building(map);
  return aqua(m, sea, {
    key: water ? 'whale' : 'whale-dry', water, caus: water ? 0.8 : 0.12, uniforms: { uSp: { value: spine } },
    head: `uniform vec3 uSp[${SPINE}];`,
    body: `float sf = clamp((position.z / ${REACH.toFixed(1)} + 0.5) * ${(SPINE - 1).toFixed(1)}, 0.0, ${(SPINE - 1.001).toFixed(3)}); int si = int(floor(sf)); float sk = sf - floor(sf);
      vec3 s0 = uSp[max(si - 1, 0)], s1 = uSp[si], s2 = uSp[min(si + 1, ${SPINE - 1})], s3 = uSp[min(si + 2, ${SPINE - 1})];
      vec3 T = normalize(mix(s2 - s0, s3 - s1, sk)); vec3 R = normalize(vec3(T.z, 0.0, -T.x)); vec3 U = cross(T, R);
      aqP = mix(s1, s2, sk) + R * position.x + U * position.y; aqN = R * normal.x + U * normal.y + T * normal.z;`,
  });
}

// ── 珊瑚、海葵、石頭、海草 ──
const HUES = [['#ff7f9c', '#ffc0cc'], ['#ff9a4a', '#ffd9a0'], ['#a878e8', '#dcc4ff'], ['#ffd24a', '#fff0b0'], ['#4ad0c0', '#c0fff0'], ['#f25c6e', '#ffb0a0'], ['#6a9af0', '#cce0ff']] as const;
export function rock(g: Soft, x: number, y: number, z: number, w: number, h: number, r: () => number, tones: readonly [string, string] = ['#5a6480', '#a58aa0']): void {
  const b = new SphereGeometry(1, 14, 10);
  const p = b.getAttribute('position');
  const k = r() * 90;
  for (let i = 0; i < p.count; i += 1) {
    const [a, c, d] = [p.getX(i), p.getY(i), p.getZ(i)];
    // 接縫的兩邊要用同一個數字
    const f = 1 + noise(a * 1.7 + k, c * 1.7 + d * 1.3) * 0.3 + noise(d * 3.4 + k, a * 2.6 + c * 3) * 0.12;
    p.setXYZ(i, a * f, c * f, d * f);
  }
  b.computeVertexNormals();
  g.put(b, (_a, c) => (c > 0.45 ? tones[1] : tones[0]), new Matrix4().makeRotationY(r() * 6).scale(new Vector3(w, h, w * (0.75 + r() * 0.4))).setPosition(x, y, z));
}
export function coral(g: Soft, weed: Soft, x: number, y: number, z: number, k: number, kind: number, r: () => number): void {
  const [c0, c1] = pick(HUES, r());
  const v = (a: number, b: number, c: number) => new Vector3(x + a * k, y + b * k, z + c * k);
  if (kind === 0) {
    // 鹿角珊瑚
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * 6.28 + r();
      const tilt = 0.25 + r() * 0.55;
      const mid = v(Math.sin(a) * tilt * 0.5, 0.35 + r() * 0.15, Math.cos(a) * tilt * 0.5);
      g.tube(v(Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05), mid, 0.055 * k, c0, c0, 6);
      for (const s of [-0.5, 0.5]) g.tube(mid, mid.clone().add(new Vector3(Math.sin(a + s) * tilt * 0.45, 0.28 + r() * 0.22, Math.cos(a + s) * tilt * 0.45).multiplyScalar(k)), 0.042 * k, c0, c1, 5);
    }
  } else if (kind === 1) {
    // 腦珊瑚：圓圓的、一條一條的紋
    g.ball(x, y + 0.12 * k, z, 0.5 * k, 0.4 * k, 0.48 * k, (a, b, c) => (Math.sin(a * 13 + Math.sin(c * 7) * 1.6) > 0.1 ? c0 : b > 0.2 ? c1 : c0), 24);
  } else if (kind === 2) {
    // 桌形珊瑚
    g.tube(v(0, 0, 0), v(0, 0.45, 0), 0.09 * k, c0);
    for (const [q, w] of [[0.5, 0.75], [0.62, 0.5]] as const) g.put(new CylinderGeometry(w * k, w * 0.72 * k, 0.09 * k, 14), (_a, b) => (b > 0 ? c1 : c0), new Matrix4().makeRotationZ((r() - 0.5) * 0.25).setPosition(x + (q - 0.5) * 2 * k, y + q * k, z));
  } else if (kind === 3) {
    // 管海綿
    for (let i = 0; i < 6; i += 1) {
      const [a, h, w] = [(i / 6) * 6.28, 0.45 + r() * 0.6, 0.1 + r() * 0.05];
      const m = new Matrix4().makeRotationZ((r() - 0.5) * 0.3).setPosition(x + Math.sin(a) * 0.2 * k, y + (h / 2) * k, z + Math.cos(a) * 0.2 * k);
      g.put(new CylinderGeometry(w * 1.15 * k, w * k, h * k, 9), (q, b, c) => (Math.hypot(q, c) < 0.01 ? '#3a2438' : b > 0 ? c1 : c0), m);
    }
  } else if (kind === 4) {
    // 海扇：一整片，跟著水搖
    const ry = r() * 3;
    const grow = (p: Vector3, a: number, len: number, lv: number, sw: number) => {
      const q = p.clone().add(new Vector3(Math.sin(a) * len * Math.cos(ry), Math.cos(a) * len, Math.sin(a) * len * Math.sin(ry)));
      weed.tube(p, q, 0.012 * k * (4 - lv) + 0.006, c0, lv > 1 ? c1 : c0, 4, [sw, sw + 0.2]);
      if (lv < 3) for (const s of lv < 2 ? [-0.5, 0.05, 0.55] : [-0.35, 0.35]) grow(q, a + s * (0.8 + r() * 0.3), len * 0.78, lv + 1, sw + 0.2);
    };
    grow(v(0, 0, 0), 0, 0.36 * k, 0, 0);
  } else {
    // 海葵：軟軟的觸手
    g.ball(x, y + 0.05 * k, z, 0.26 * k, 0.16 * k, 0.26 * k, '#b0607a', 10);
    const [t0, t1] = pick([['#c8e070', '#f6ffd0'], ['#f0a0c8', '#fff0fa'], ['#80e0d0', '#f0fffc']] as const, r());
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4;
      const d = Math.sqrt(i / 26) * 0.25;
      weed.tube(v(Math.sin(a) * d, 0.12, Math.cos(a) * d), v(Math.sin(a) * d * 2.1, 0.44 - d * 0.5 + r() * 0.08, Math.cos(a) * d * 2.1), 0.028 * k, t0, t1, 5, [0, 0.55]);
    }
  }
}
export function seaweed(weed: Soft, x: number, y: number, z: number, h: number, r: () => number, tone = pick(['#3f9a5a', '#5ab06a', '#2f8a6a', '#8aa84a'], r())): void {
  for (let i = 0; i < 4; i += 1) {
    const [a, lean, hh] = [r() * 6.28, 0.12 + r() * 0.2, h * (0.6 + r() * 0.5)];
    let p = new Vector3(x + Math.sin(a) * 0.1, y, z + Math.cos(a) * 0.1);
    for (let k = 0; k < 4; k += 1) {
      const q = p.clone().add(new Vector3(Math.sin(a) * lean * 0.3, hh / 4, Math.cos(a) * lean * 0.3));
      weed.tube(p, q, 0.034 * (1.25 - k * 0.22), tone, tone, 5, [k * 0.35, (k + 1) * 0.35]);
      p = q;
    }
  }
}
export const swayMaterial = (kit: Kit, sea: Sea): Material => aqua(plain(kit), sea, { key: 'sway', water: true, caus: 0.7, body: 'aqP.x += sin(uTime * 0.9 + position.x * 1.3 + position.z) * 0.1 * uv.y; aqP.z += cos(uTime * 0.7 + position.z * 1.7) * 0.08 * uv.y;', head: '' });

// ── 從水面打下來的光束 ──
export function beams(kit: Kit, sea: Sea, list: { p: V3; w: number; h: number }[]): ShaderMaterial {
  const [pos, uv, wh, ph]: number[][] = [[], [], [], []];
  const idx: number[] = [];
  list.forEach((b, i) => {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { pos!.push(...b.p); uv!.push(u, v); wh!.push(b.w, b.h); ph!.push(i * 1.7); }
    const k = i * 4;
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  g.setAttribute('aWH', new Float32BufferAttribute(wh!, 2));
  g.setAttribute('aP', new Float32BufferAttribute(ph!, 1));
  g.setIndex(idx);
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { ...sea, uK: { value: 0.3 } },
    vertexShader: `attribute vec2 aWH; attribute float aP; varying vec2 vUv; varying float vP; varying float vNear;
      void main(){ vUv = uv; vP = aP; vec3 d = cameraPosition - position; vec3 rt = normalize(vec3(d.z, 0.0, -d.x)); vNear = smoothstep(1.5, 5.0, length(d.xz));
      vec3 p = position + rt * (uv.x - 0.5) * aWH.x * (1.6 - uv.y * 0.6) + vec3(0.24, 1.0, 0.1) * (uv.y - 1.0) * aWH.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vP; varying float vNear; uniform float uK; ${LIB}
      void main(){ float x = floor(vUv.x * 26.0) / 26.0 + 0.02; float s = pow(max(0.0, sin(x * 3.1416)), 2.0) * (0.65 + 0.35 * sin(x * 17.0 + uTime * 0.3 + vP));
      float a = s * smoothstep(0.0, 0.75, vUv.y) * (0.6 + 0.4 * sin(uTime * 0.4 + vP)) * vNear * uK; gl_FragColor = vec4(uCausC * a, 1.0); }`,
  }));
  kit.add(g, m, false, false).frustumCulled = false;
  return m;
}
// ── 氣泡（往上冒）和懸浮的小光點 ──
export function bubbles(kit: Kit, sea: Sea, list: { p: V3; rise: number; size: number; h: number }[]): void {
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(list.flatMap((b) => [...b.p]), 3));
  g.setAttribute('aB', new Float32BufferAttribute(list.flatMap((b) => [b.rise, b.size, b.h]), 3));
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...sea },
    vertexShader: `attribute vec3 aB; varying float vD; varying float vBig; uniform float uTime;
      void main(){ vec3 p = position; float k = fract(p.x * 7.13 + p.z * 3.7 + uTime * aB.x / aB.z); p.y += k * aB.z; p.x += sin(uTime * 0.7 + position.z * 5.0 + k * 9.0) * 0.1; p.z += cos(uTime * 0.5 + position.x * 5.0) * 0.1;
      vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; vBig = step(0.035, aB.y); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aB.y * 620.0 / vD, 1.0, 26.0) * step(1.2, vD); }`,
    fragmentShader: `varying float vD; varying float vBig; ${LIB}
      void main(){ vec2 q = floor(gl_PointCoord * 8.0) / 8.0 + 0.0625 - 0.5; float d = length(q); if (d > 0.5) discard;
      float a = vBig > 0.5 ? smoothstep(0.22, 0.46, d) * 0.6 + step(length(q - vec2(-0.16, -0.16)), 0.12) : 0.5; gl_FragColor = vec4((uShal * 0.6 + uCausC * 0.3) * a * exp(-vD * uMurk * 1.6), 1.0); }`,
  }));
  const pts = new Points(g, m);
  pts.frustumCulled = false;
  kit.scene.add(pts);
}

// ── 玻璃：邊緣亮亮的、幾道斜斜的反光（加上去的光，不會擋住後面）──
export const glassMaterial = (kit: Kit, sea: Sea, streak: number): ShaderMaterial => kit.keep(new ShaderMaterial({
  fog: false, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { ...sea, uG: { value: new Color('#9fe8ff') } },
  vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec2 vUv; void main(){ vW = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vW; varying vec3 vN; varying vec2 vUv; uniform vec3 uG; ${LIB}
    void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), v)), 3.0) * 0.34 + 0.012;
    vec2 q = floor(vUv * 24.0) / 24.0; float k = q.x + q.y * 0.45 + dot(v.xz, vec2(0.6, 0.8)) * 1.2;
    f += (smoothstep(0.86, 0.9, fract(k * 0.21)) * 0.6 + smoothstep(0.94, 0.95, fract(k * 0.21 + 0.4)) * 0.4) * ${streak.toFixed(3)};
    gl_FragColor = vec4(uG * f * (0.4 + 0.6 * uShal), 1.0); }`,
}));

// ── 水母 ──
export function jellies(kit: Kit, list: { p: V3; h: number; size: number; hue: number }[]): ShaderMaterial {
  const g = new Soft();
  const N = 16;
  const dome: Rings = [];
  for (let i = 0; i <= 7; i += 1) { const a = (i / 7) * 1.75; dome.push([Math.cos(a), Math.max(0.002, Math.sin(a)), Math.max(0.002, Math.sin(a)), 0]); }
  g.m.makeRotationX(-Math.PI / 2);
  g.loft(dome, N, () => '#ffffff', (_u, z) => [0, Math.max(0, 0.25 - z * 0.25)]);
  g.m.identity();
  const strip = (x: number, z: number, w: number, len: number, a: number, c: string) => {
    const S = 7;
    const verts: { p: V3; n: V3; c: string; uv: [number, number] }[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= S; i += 1) for (const s of [-1, 1]) {
      verts.push({ p: [x + Math.cos(a) * w * s * (1 - (i / S) * 0.7), -(i / S) * len, z + Math.sin(a) * w * s * (1 - (i / S) * 0.7)], n: [-Math.sin(a), 0, Math.cos(a)], c, uv: [1, i / S] });
      if (i && s > 0) { const k = i * 2; idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
    }
    g.mesh(verts, idx);
  };
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * 6.283; strip(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.025, 2.6, a, '#c0c0c0'); }
  for (let i = 0; i < 4; i += 1) { const a = (i / 4) * 6.283; strip(Math.sin(a) * 0.22, Math.cos(a) * 0.22, 0.13, 2, a + 0.8, '#ffffff'); }
  const src = g.build();
  const ig = new InstancedBufferGeometry();
  for (const n of ['position', 'normal', 'color', 'uv'] as const) ig.setAttribute(n, src.getAttribute(n));
  ig.setIndex(src.getIndex());
  ig.instanceCount = list.length;
  ig.setAttribute('aE', new InstancedBufferAttribute(new Float32Array(list.flatMap((j) => [...j.p, j.size])), 4));
  ig.setAttribute('aJ', new InstancedBufferAttribute(new Float32Array(list.flatMap((j, i) => [j.h, j.hue, i * 2.7])), 3));
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime: kit.time, uK: { value: 1 } },
    vertexShader: `attribute vec4 aE; attribute vec3 aJ; attribute vec3 color; varying vec3 vN; varying vec3 vV; varying float vT; varying float vH; varying float vL; uniform float uTime;
      void main(){ float beat = sin(uTime * 1.9 + aJ.z); vec3 p = position; float arm = uv.x; float w = uv.y;
      p.xz *= 1.0 + beat * 0.12 * (arm > 0.5 ? 1.0 - w * 0.5 : w * 2.0); p.y *= 1.0 - beat * 0.1;
      p.x += arm * sin(uTime * 1.3 + w * 4.0 + aJ.z) * 0.3 * w; p.z += arm * cos(uTime * 1.1 + w * 3.4 + aJ.z) * 0.3 * w;
      p = p * aE.w + aE.xyz; p.y += (sin(uTime * 0.22 + aJ.z) * 0.5 + 0.5) * aJ.x + beat * 0.02; p.x += sin(uTime * 0.17 + aJ.z * 2.0) * 0.12; p.z += cos(uTime * 0.2 + aJ.z) * 0.12;
      vN = normal; vV = cameraPosition - p; vT = arm * w; vH = aJ.y; vL = color.r; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vT; varying float vH; varying float vL; uniform float uK, uTime;
      void main(){ float f = 0.28 + 0.9 * pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
      vec3 c = mix(vec3(0.45, 0.75, 1.5), vec3(1.4, 0.5, 1.1), 0.5 + 0.5 * sin(vH * 6.28 + uTime * 0.12)); gl_FragColor = vec4(c * f * vL * (1.0 - vT * 0.85) * uK, 1.0); }`,
  }));
  kit.add(ig, m, false, false).frustumCulled = false;
  return m;
}
// 圓柱缸裡面的水：中間亮、上下深
export const jellyWater = (kit: Kit): ShaderMaterial => kit.keep(new ShaderMaterial({
  fog: false, side: BackSide, uniforms: { uTime: kit.time, uK: { value: 1 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vC; void main(){ vUv = uv; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  vertexColors: true,
  fragmentShader: `varying vec2 vUv; varying vec3 vC; uniform float uK, uTime; void main(){ float y = floor(vUv.y * 40.0) / 40.0; vec3 c = mix(vec3(0.02, 0.07, 0.3), vec3(0.08, 0.36, 0.85), pow(max(0.0, sin(y * 3.1416)), 0.8));
    c = mix(c, c.bgr * vec3(0.75, 0.5, 1.0), (0.5 + 0.5 * sin(uTime * 0.12 + vC.r * 6.28)) * 0.55); gl_FragColor = vec4(c * uK, 1.0); }`,
}));

// ── 貼圖 ──
const speck = (c: C, r: () => number, n: number, tones: readonly string[], w = 64, h = 64) => { for (let i = 0; i < n; i += 1) px(c, pick(tones, r()), Math.floor(r() * w), Math.floor(r() * h), 1 + Math.floor(r() * 2), 1); };
// 磨石子地磚
export const floorTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (const [x, y, k] of [[0, 0, '#e2e8ee'], [32, 0, '#d6dee6'], [0, 32, '#d9e0e8'], [32, 32, '#e6ecf1']] as const) px(c, k, x, y, 32, 32);
  speck(c, r, 420, ['#c2ced8', '#f6fafc', '#b0c0ce', '#cfe6ee', '#eadfd2']);
  for (const k of [0, 32]) { px(c, '#a9b8c6', k, 0, 1, 64); px(c, '#a9b8c6', 0, k, 64, 1); }
}, 61));
export const carpetTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d0d6e2', 0, 0, 64, 64);
  speck(c, r, 1500, ['#bcc4d4', '#e2e8f0', '#aab4c8', '#c8d0de']);
  for (let y = 8; y < 64; y += 16) for (let x = 0; x < 64; x += 1) px(c, '#f4fbff', x, Math.round(y + Math.sin((x / 64) * Math.PI * 4) * 2.4), 1, 1);
}, 62));
// 牆板：直的接縫
export const panelTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#dfe4ea', 0, 0, 64, 64);
  speck(c, r, 260, ['#d8dde4', '#e8ecf0', '#d2d8e0']);
  for (const x of [0, 32]) { px(c, '#9aa6b4', x, 0, 1, 64); px(c, '#f6f9fc', x + 1, 0, 1, 64); }
  px(c, '#a8b4c2', 0, 0, 64, 1);
}, 63));
export const sandTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#e6d8b8', 0, 0, 64, 64);
  speck(c, r, 900, ['#d8c8a4', '#f2e8cc', '#c8b48c', '#fff8e4', '#dccfb0']);
  for (let y = 5; y < 64; y += 11) for (let x = 0; x < 64; x += 1) px(c, '#cbb890', x, Math.round(y + Math.sin((x / 64) * Math.PI * 2 + y) * 2), 1, 1);
}, 64));

// 招牌和海報：都在一張圖上
const SANS = '"PingFang TC", "Noto Sans TC", sans-serif';
export const SIGNS = {
  main: [0, 0, 320, 56], taiwan: [0, 60, 200, 34], tunnel: [204, 60, 168, 34], ocean: [0, 98, 200, 34], gift: [204, 98, 168, 34], jelly: [324, 0, 100, 34], exit: [376, 60, 56, 26],
  p0: [0, 136, 60, 80], p1: [64, 136, 60, 80], p2: [128, 136, 60, 80], p3: [192, 136, 60, 80], p4: [256, 136, 60, 80], p5: [320, 136, 60, 80], door: [384, 136, 64, 96],
} as const;
export type SignName = keyof typeof SIGNS;
export const signTexture = (): Texture => cutout(paint(448, 256, (c, r) => {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const plate = (n: SignName, bg: string, edge: string) => { const [x, y, w, h] = SIGNS[n]; px(c, edge, x, y, w, h); px(c, bg, x + 2, y + 2, w - 4, h - 4); return [x, y, w, h] as const; };
  const words = (n: SignName, zh: string, en: string, size: number, bg: string, fg: string) => {
    const [x, y, w, h] = plate(n, bg, fg);
    // 底下一排小波浪
    for (let i = 3; i < w - 3; i += 1) px(c, '#3fb0dc', x + i, Math.round(y + h - 6 + Math.sin(i * 0.4) * 1.6), 1, 2);
    c.fillStyle = fg;
    c.font = `900 ${size}px ${SANS}`;
    c.fillText(zh, x + w / 2, y + h * 0.42);
    if (en) { c.font = `700 ${Math.round(size * 0.36)}px ${SANS}`; c.fillText(en, x + w / 2, y + h * 0.42 + size * 0.68); }
  };
  words('main', '屏東海生館', 'AQUARIUM', 32, '#0b3a66', '#e6fbff');
  words('taiwan', '台灣水域館', '', 23, '#0f4a5c', '#e6fff4');
  words('tunnel', '海底隧道', '', 23, '#0b3a66', '#e6fbff');
  words('ocean', '大洋池', '', 23, '#0b2f5c', '#e6fbff');
  words('gift', '紀念品店', '', 23, '#c8553a', '#fff4dc');
  words('jelly', '水母', '', 21, '#3a2a6c', '#f4e6ff');
  words('exit', '出口', '', 17, '#0c7a4a', '#eafff2');
  // 海報：一種魚一張
  const fish = (n: SignName, bg: [string, string], body: string, mark: string, w: number, h: number, name: string) => {
    const [x, y, W] = plate(n, bg[0], '#d8ecf4');
    for (let i = 0; i < 26; i += 1) px(c, bg[1], x + 2, y + 2 + i * 2, W - 4, i % 2);
    for (let i = 0; i < 9; i += 1) px(c, '#bfeaf8', x + 5 + Math.floor(r() * 48), y + 5 + Math.floor(r() * 44), 2, 2);
    const [cx, cy] = [x + 27, y + 30];
    for (let i = -w; i <= w; i += 1) { const k = Math.round(h * Math.sqrt(1 - (i / (w + 0.5)) ** 2)); px(c, body, cx - i, cy - k, 1, k * 2); if (Math.abs(i) % 7 < 2) px(c, mark, cx - i, cy - k + 1, 1, Math.max(1, k * 2 - 3)); }
    for (let i = 0; i < 9; i += 1) px(c, body, cx + w + i, cy - Math.floor(i * 0.9), 1, Math.max(1, Math.floor(i * 1.8)));
    px(c, '#141a2c', cx - w + 4, cy - 3, 3, 3);
    px(c, '#ffffff', cx - w + 4, cy - 3, 1, 1);
    px(c, '#0a2a44', x + 2, y + 58, W - 4, 20);
    c.fillStyle = '#eafcff';
    c.font = `900 13px ${SANS}`;
    c.fillText(name, x + W / 2, y + 68);
  };
  fish('p0', ['#1f78a8', '#2f8cba'], '#ffd92e', '#23262e', 15, 13, '蝶魚');
  fish('p1', ['#176a8c', '#237e9e'], '#ff7a1c', '#ffffff', 15, 9, '小丑魚');
  fish('p2', ['#0f5a8c', '#1c6c9e'], '#4a7ca2', '#e9f6fb', 21, 8, '鯨鯊');
  fish('p3', ['#2a8a94', '#3c9ca4'], '#8a9a4a', '#5a6a2a', 14, 11, '海龜');
  fish('p4', ['#14507c', '#22628c'], '#dcecf4', '#7fa6bc', 17, 5, '沙丁魚');
  fish('p5', ['#1a6480', '#287690'], '#a98a5c', '#7fd8ff', 16, 10, '魟魚');
  // 霧面玻璃門
  const [dx, dy, dw, dh] = SIGNS.door;
  px(c, '#cfeaf4', dx, dy, dw, dh);
  for (let i = 0; i < 30; i += 1) px(c, pick(['#e4f6fb', '#bfe0ee', '#d8f0f8'], r()), dx + Math.floor(r() * 50), dy + i * 3, 14, 2);
  for (let i = 0; i < dw; i += 1) px(c, '#5fb8d8', dx + i, Math.round(dy + 62 + Math.sin(i * 0.2) * 3), 1, 6);
  px(c, '#7f97a8', dx, dy, dw, 3); px(c, '#7f97a8', dx, dy + dh - 5, dw, 5);
  for (const x of [0, 30, 60]) px(c, '#7f97a8', dx + x, dy, 4, dh);
}, 5));
const signUv = (n: SignName): [number, number][] => { const [x, y, w, h] = SIGNS[n]; const [u0, u1, v0, v1] = [x / 448, (x + w) / 448, 1 - (y + h) / 256, 1 - y / 256]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
// 貼在 Geo 現在的座標上，面向 +z
export function sign(g: Geo, n: SignName, x: number, y: number, z: number, w: number): void {
  const [, , a, b] = SIGNS[n];
  const h = (w * b) / a;
  g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], signUv(n), ['#ffffff'], [1]);
}

// ── 牆、地板：世界座標的四邊形，自動轉成面向 dir ──
export function face(g: Geo, p: readonly [V3, V3, V3, V3], dir: V3, color: string, k: number, shade: readonly number[] = [1]): void {
  const [a, b, , d] = p.map((v) => new Vector3(...v)) as [Vector3, Vector3, Vector3, Vector3];
  const u = b.clone().sub(a);
  const v = d.clone().sub(a);
  const [lu, lv] = [u.length() * k, v.length() * k];
  const uv: [number, number][] = [[0, 0], [lu, 0], [lu, lv], [0, lv]];
  const s = [0, 1, 2, 3].map((i) => shade[i % shade.length]!);
  if (u.cross(v).dot(new Vector3(...dir)) >= 0) g.quad(p, uv, [color], s, undefined, true);
  else g.quad([p[0], p[3], p[2], p[1]], [uv[0]!, uv[3]!, uv[2]!, uv[1]!], [color], [s[0]!, s[3]!, s[2]!, s[1]!], undefined, true);
}
// 沿著路的一片（牆、天花板、地板）：從 (lat0, y0) 到 (lat1, y1)
export function strip(g: Geo, s0: number, s1: number, a: readonly [number, number], b: readonly [number, number], dir: V3, color: string, k: number, step = 100, shade: readonly number[] = [1]): void {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  for (let i = 0; i < n; i += 1) {
    const [p, q] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    face(g, [at(p, a[0], a[1]), at(q, a[0], a[1]), at(q, b[0], b[1]), at(p, b[0], b[1])], dir, color, k, shade);
  }
}
// 橫著擋住的牆，中間可以有方形的門
export function endWall(g: Geo, s: number, lo: number, hi: number, y0: number, y1: number, dir: V3, color: string, k: number, door?: { lo: number; hi: number; top: number }): void {
  const part = (a: number, b: number, c: number, d: number) => { if (b - a > 0.001 && d - c > 0.001) face(g, [at(s, a, c), at(s, b, c), at(s, b, d), at(s, a, d)], dir, color, k); };
  if (!door) { part(lo, hi, y0, y1); return; }
  part(lo, door.lo, y0, y1);
  part(door.hi, hi, y0, y1);
  part(door.lo, door.hi, door.top, y1);
}
// 中間是拱門的牆
export function archWall(g: Geo, s: number, lo: number, hi: number, y0: number, y1: number, dir: V3, color: string, k: number, off = 0): void {
  const list = arch(off, y0);
  const mid = Math.floor(list.length / 2);
  list.slice(0, -1).forEach((p, i) => {
    const q = list[i + 1]!;
    // 左右兩邊接到牆邊，上面接到天花板
    const out = (e: { lat: number; y: number }, side: number): [number, number] => (side ? [side < 0 ? lo : hi, e.y] : [e.lat, y1]);
    const side = i < mid ? -1 : 1;
    if (Math.abs(p.y - q.y) > 0.001) face(g, [at(s, p.lat, p.y), at(s, q.lat, q.y), at(s, ...out(q, side)), at(s, ...out(p, side))], dir, color, k);
  });
  const topY = list[mid]!.y;
  face(g, [at(s, lo, topY), at(s, hi, topY), at(s, hi, y1), at(s, lo, y1)], dir, color, k);
}
// 拱形的一段：off 往外推；inward 面向裡面
export function archStrip(g: Geo, s0: number, s1: number, off: number, color: string, k: number, step = 100, from?: number): void {
  const list = arch(off, from);
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  for (let j = 0; j < n; j += 1) for (let i = 0; i < list.length - 1; i += 1) {
    const [a, b] = [list[i]!, list[i + 1]!];
    const [p, q] = [s0 + ((s1 - s0) * j) / n, s0 + ((s1 - s0) * (j + 1)) / n];
    const c = at((p + q) / 2, 0, 1.2);
    const m = at((p + q) / 2, (a.lat + b.lat) / 2, (a.y + b.y) / 2);
    face(g, [at(p, a.lat, a.y), at(q, a.lat, a.y), at(q, b.lat, b.y), at(p, b.lat, b.y)], [c[0] - m[0], c[1] - m[1], c[2] - m[2]], color, k);
  }
}
// 拱形的一圈邊（從 off0 到 off1），面向 dir
export function archRing(g: Geo, s: number, off0: number, off1: number, dir: V3, color: string, from?: number): void {
  const [a, b] = [arch(off0, from), arch(off1, from)];
  for (let i = 0; i < a.length - 1; i += 1) { const [p, q, u, v] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!]; face(g, [at(s, p.lat, p.y), at(s, q.lat, q.y), at(s, u.lat, u.y), at(s, v.lat, v.y)], dir, color, 1); }
}
// 起伏的沙地：s、lat 的一格一格，高度由 y 決定
export function bed(s0: number, s1: number, l0: number, l1: number, step: number, y: (s: number, lat: number) => number): BufferGeometry {
  const [nx, ny] = [Math.ceil((s1 - s0) / step), Math.ceil((l1 - l0) / step)];
  const [pos, uv, tint]: number[][] = [[], [], []];
  const idx: number[] = [];
  for (let i = 0; i <= nx; i += 1) for (let j = 0; j <= ny; j += 1) {
    const [s, l] = [s0 + ((s1 - s0) * i) / nx, l0 + ((l1 - l0) * j) / ny];
    const p = at(s, l, y(s, l));
    pos!.push(...p);
    uv!.push(p[0] * 0.4, p[2] * 0.4);
    const k = 0.85 + noise(p[0] * 0.5, p[2] * 0.5) * 0.18;
    tint!.push(k, k, k);
    if (i < nx && j < ny) { const a = i * (ny + 1) + j; idx.push(a, a + 1, a + ny + 2, a, a + ny + 2, a + ny + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv!, 2));
  g.setAttribute('color', new Float32BufferAttribute(tint!, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
