// 金澤自己的東西：茶屋（木蟲籠細格子、簾子、欄杆）、金箔店、煤氣燈、柳樹、梅之橋、園門、徽軫燈籠、虹橋、雪吊的松樹、
// 內橋亭、石川門的櫓、石頭和苔地、會倒映的水面、由下往上的夜間點燈、鯉魚和水鳥。
import {
  BackSide, BufferGeometry, Color, Float32BufferAttribute, HalfFloatType, Matrix4, Mesh, MeshBasicMaterial, MeshPhongMaterial, PerspectiveCamera, Plane, ShaderMaterial, SphereGeometry,
  Vector2, Vector3, Vector4, WebGLRenderTarget, type Material, type MeshLambertMaterial, type Object3D, type Texture,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, type Plants } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { Machi } from '../machiya';
import { noise } from '../path';
import { cutout, paint, pick, tile, woodTexture } from '../textures';
import { BRIDGE, KOTOJI, NIJI, RIVER, STREAM, WALL, frameAt, halfWidth, heightAt, landAt, nearest, pondIn, stream, streamHalf, streamY, toWorld } from './kanazawaPath';

export type V3 = [number, number, number];
type UV = [number, number];
export type Rand = () => number;
export interface Spot { x: number; z: number; r: number }
// 倒影只拍這一層的東西
export const MIRROR = 1;
export const mirrorOn = <T extends Object3D>(m: T): T => { m.layers.enable(MIRROR); return m; };

// ── 貼圖 ──
export const mossTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#5c7340', 0, 0, 128, 128);
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [r() * 128, r() * 128];
    const tone = pick([['#50683a', '#465d34'], ['#6d8647', '#647d43'], ['#7b914e', '#6d8647'], ['#5b6639', '#66713f']], r());
    for (let k = 0; k < 70; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 14 + 128) % 128, Math.floor(y + (r() + r() - 1) * 11 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 500; i += 1) px(c, pick(['#8ba258', '#3f5530', '#7f9850'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 1);
  for (let i = 0; i < 46; i += 1) px(c, pick(['#c8452a', '#dc7a2e', '#e0a63c', '#a83c26'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 573));
// 濕濕的細砂石
export const wetGravel = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#aca598', 0, 0, 128, 128);
  for (let i = 0; i < 3000; i += 1) px(c, pick(['#98917f', '#bdb6a8', '#8b8475', '#cbc4b6', '#a39c8d', '#8f9194'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 26; i += 1) px(c, pick(['#c4512c', '#d9782f', '#dba03f'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 574));
// 花崗岩石板：冷一點的灰
export const slabTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#d6d5d2', 0, 0, 64, 64);
  for (let i = 0; i < 1100; i += 1) px(c, pick(['#c6c6c4', '#e4e3df', '#b9babb', '#cfcecb', '#eeede9'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 90; i += 1) px(c, pick(['#a4a6a8', '#b4aea4'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 575));
// 簾子：橫的細竹片、直的編線、下面的布邊
export const blindTexture = (): Texture => cutout(paint(64, 96, (c, r) => {
  for (let y = 0; y < 96; y += 1) { px(c, y % 3 === 2 ? '#80694a' : pick(['#c9b38a', '#bda67c', '#d4c09a', '#b39b72'], r()), 0, y, 64, 1); }
  for (const x of [7, 19, 32, 45, 56]) for (let y = 0; y < 96; y += 2) px(c, '#7a4a34', x, y, 1, 1);
  px(c, '#5a2430', 0, 0, 64, 5); px(c, '#5a2430', 0, 90, 64, 6); px(c, '#5a2430', 0, 0, 2, 96); px(c, '#5a2430', 62, 0, 2, 96);
  px(c, '#b8904a', 0, 5, 64, 1); px(c, '#b8904a', 0, 89, 64, 1);
}, 576));
// 金箔：一張一張方方的，邊緣有折痕
export const goldTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) {
    const [x, y] = [i * 16, j * 16];
    px(c, pick(['#f2c84e', '#e8b93e', '#f6d264', '#dfae36'], r()), x, y, 16, 16);
    for (let k = 0; k < 16; k += 1) px(c, pick(['#ffe48a', '#d49f2c', '#f8d566', '#c8932a'], r()), x + Math.floor(r() * 14), y + Math.floor(r() * 15), 1 + Math.floor(r() * 4), 1);
    px(c, '#b98424', x, y, 16, 1); px(c, '#ffeaa2', x, y + 1, 16, 1); px(c, '#c18c28', x, y, 1, 16);
  }
}, 577));
// 松針：一束一束往外張開
export const pineTexture = (): Texture => cutout(paint(32, 32, (c, r) => {
  for (let i = 0; i < 40; i += 1) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 10.5;
    const [x, y] = [16 + Math.cos(a) * d, 17 + Math.sin(a) * d * 0.85];
    const tone = Math.min(0.999, (i / 40) * 0.6 + r() * 0.4);
    for (let k = 0; k < 7; k += 1) {
      const b = -Math.PI * (0.02 + (k / 6) * 0.96);
      const color = pick(['#17301f', '#21432a', '#2d5834', '#3d6e3c', '#548648'], tone);
      for (let q = 0; q < 5; q += 1) px(c, color, Math.round(x + Math.cos(b) * q), Math.round(y + Math.sin(b) * q), 1, 1);
    }
  }
}, 578));
// 柳枝：下面（貼圖的上緣）是尖尖的，會搖
const willowTexture = (): Texture => cutout(paint(24, 96, (c, r) => {
  for (const x0 of [5, 12, 18]) {
    const top = Math.floor(r() * 16);
    for (let y = top; y < 96; y += 1) {
      const x = x0 + Math.sin(y * 0.08 + x0) * 1.6;
      px(c, '#7a7a3a', Math.round(x), y, 1, 1);
      if (y % 3 === 0) { const s = (y / 3) % 2 ? 1 : -1; const color = pick(['#7f9640', '#93a648', '#abb04e', '#6a8238', '#c2b854'], r()); for (let k = 1; k < 4; k += 1) px(c, color, Math.round(x + s * k), y - k + 1, 1, 2); }
    }
  }
}, 579));

// ── 夜間點燈：幾盞往上照的燈，直接算在材質裡（不多開燈）──
const SPOTS = 14;
export class UpLights {
  readonly at = Array.from({ length: SPOTS }, () => new Vector4(0, -99, 0, 1));
  readonly color = Array.from({ length: SPOTS }, () => new Vector3());
  readonly on = { value: 0 };
  private n = 0;
  add(x: number, y: number, z: number, reach: number, color: string, k = 1): void {
    const c = new Color(color);
    this.at[this.n]?.set(x, y, z, reach);
    this.color[this.n]?.set(c.r * k, c.g * k, c.b * k);
    this.n += 1;
  }
  // 讓一種材質吃得到這些燈。soft：背光也透（葉子）
  lit<T extends Material>(m: T, soft: number): T {
    const before = m.onBeforeCompile.bind(m);
    const key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, gl) => {
      before(sh, gl);
      sh.uniforms.uSpot = { value: this.at };
      sh.uniforms.uSpotC = { value: this.color };
      sh.uniforms.uSpotOn = this.on;
      sh.vertexShader = `uniform vec4 uSpot[${SPOTS}];\nuniform vec3 uSpotC[${SPOTS}];\nuniform float uSpotOn;\nvarying vec3 vSpot;\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
        vSpot = vec3(0.0);
        if (uSpotOn > 0.0) {
          vec3 spotP = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vec3 spotN = normalize(mat3(modelMatrix) * normal);
          for (int i = 0; i < ${SPOTS}; i++) {
            vec3 toSpot = uSpot[i].xyz - spotP;
            float fall = max(0.0, 1.0 - dot(toSpot, toSpot) / (uSpot[i].w * uSpot[i].w));
            vSpot += uSpotC[i] * fall * fall * (${soft.toFixed(2)} + ${(1 - soft).toFixed(2)} * max(0.0, dot(spotN, normalize(toSpot))));
          }
        }`);
      sh.fragmentShader = `uniform float uSpotOn;\nvarying vec3 vSpot;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vSpot * uSpotOn;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => `${key}-up${soft.toFixed(2)}`;
    return m;
  }
}

// ── 細格子（木蟲籠）：直接在材質裡一根一根算，近看有厚度、斜著看看不進去，遠看不會閃 ──
export function latticeMaterial(kit: Kit): { mat: MeshLambertMaterial; glow: { value: number } } {
  const glow = { value: 0 };
  const mat = kit.building(woodTexture());
  const before = mat.onBeforeCompile.bind(mat);
  mat.onBeforeCompile = (sh, gl) => {
    before(sh, gl);
    sh.uniforms.uLat = glow;
    sh.vertexShader = `varying vec3 vLatP;\nvarying vec3 vLatN;\nvarying vec2 vLat;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLat = uv; vLatP = position; vLatN = normal;');
    sh.fragmentShader = `uniform float uLat;\nvarying vec3 vLatP;\nvarying vec3 vLatN;\nvarying vec2 vLat;\nfloat latH(float n) { return fract(sin(n * 78.233) * 43758.5453); }\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec3 latV = normalize(cameraPosition - vLatP);
        vec3 latN = normalize(vLatN);
        float slope = -dot(latV, normalize(cross(vec3(0.0, 1.0, 0.0), latN))) / max(0.08, dot(latV, latN));
        float latX = vLat.x / 0.066;
        float latW = fwidth(latX);
        float room = floor(vLat.x / 16.0);
        float f = fract(latX);
        const float B = 0.47;
        float shift = abs(slope) * 0.036 / 0.066;
        float off = abs(f - B * 0.5);
        off = min(off, 1.0 - off);
        float front = 1.0 - smoothstep(B * 0.5 - latW * 0.6, B * 0.5 + latW * 0.6 + 0.001, off);
        float edge = slope > 0.0 ? 1.0 - f : f - B;
        float flank = (1.0 - front) * (1.0 - smoothstep(shift - latW * 0.5, shift + latW * 0.5 + 0.001, edge));
        float blurred = smoothstep(0.4, 1.0, latW);
        front = mix(front, B, blurred);
        flank = mix(flank, min(1.0 - B, shift), blurred);
        float gap = clamp(1.0 - front - flank, 0.0, 1.0);
        vec3 grain = texture2D(map, vec2(latX * 0.37, vLat.y * 0.8)).rgb;
        float each = 0.86 + 0.26 * latH(floor(latX) + room * 7.0);
        diffuseColor.rgb *= grain * (front * each * 1.12 + flank * 0.3) + gap * 0.018;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float hot = 0.55 + 0.75 * latH(room + 3.0);
        hot *= 0.55 + 0.55 * smoothstep(0.0, 1.5, vLat.y) + 0.35 * sin(vLat.x * 1.7 + room) * sin(vLat.x * 0.6 + room * 2.0);
        totalEmissiveRadiance += (gap + flank * 0.12) * hot * uLat * vec3(1.0, 0.56, 0.2);`);
  };
  mat.customProgramCacheKey = () => 'kz-lattice';
  return { mat, glow };
}

// ── 街上的網格 ──
export class Town extends Machi {
  lattice = new Geo();
  blind = new Geo();
  gold = new Geo(1);
  flame = new Geo();
  private id = 0;
  private sync(g: Geo): Geo { g.m.copy(this.m); return g; }
  lat(x: number, y: number, z: number, w: number, h: number, color: string): void {
    this.id += 1;
    const u = (this.id % 40) * 16 + 4;
    this.sync(this.lattice).quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u, 0], [u + w, 0], [u + w, h], [u, h]], [color], [0.85, 0.85, 1.05, 1.05]);
  }
  sudare(x: number, y1: number, z: number, w: number, h: number, tone: string): void {
    const g = this.sync(this.blind);
    const uv: UV[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad([[x - w / 2, y1 - h, z], [x + w / 2, y1 - h, z], [x + w / 2, y1, z], [x - w / 2, y1, z]], uv, [tone], [1]);
    g.quad([[x + w / 2, y1 - h, z - 0.015], [x - w / 2, y1 - h, z - 0.015], [x - w / 2, y1, z - 0.015], [x + w / 2, y1, z - 0.015]], uv, [tone], [0.6]);
    this.wood.box(x, y1 - h, z, w + 0.05, 0.045, 0.045, { color: '#8a6a3e', along: true });
    this.wood.box(x, y1, z, w + 0.05, 0.05, 0.05, { color: '#6a4a2c', along: true });
    for (const s of [-1, 1]) this.wood.box(x + s * w * 0.3, y1 - h - 0.09, z + 0.02, 0.035, 0.16, 0.035, { color: '#8e2f3c' });
  }
  leaf(): Geo { return this.sync(this.gold); }
  fire(): Geo { return this.sync(this.flame); }
}

// ── 茶屋 ──
type Bay = 'k' | 'd' | 'g';
interface Chaya { side: -1 | 1; s0: number; s1: number; wood: string; wall: string; up: 'sudare' | 'koshi'; bays: string; noren?: number; sign?: number; lantern?: number; ends?: boolean }
const KAWARA = ['#4a4c53', '#44464d', '#505259', '#474950'];
const F1 = 2.86;
export const EAVE = 5.95;
const PITCH = 0.44;
function chaya(t: Town, o: Chaya, seed: number): void {
  const r = seeded(seed * 131 + 7);
  const W = o.s1 - o.s0 - 0.08;
  const D = 6.4;
  const H = EAVE;
  const { wood } = o;
  const dark = `#${new Color(wood).multiplyScalar(0.55).getHexString()}`;
  const tone = KAWARA[seed % 4]!;
  t.stone.box(0, -0.98, -D / 2, W, 2.4, D + 0.12, { color: '#8d8b87', ao: 0.6, noBottom: true });
  t.plaster.box(0, H / 2, -D / 2, W, H, D, { color: o.wall, ao: 0.8, noBottom: true });

  // 一樓：整面往外凸一點點的細格子
  const bays = [...o.bays] as Bay[];
  const unit = W / bays.length;
  t.stone.box(0, 0.12, 0.13, W, 0.24, 0.36, { color: '#9c9a95', ao: 0.7 });
  t.wood.box(0, 0.32, 0.12, W, 0.16, 0.24, { color: dark, along: true, ao: 0.7 });
  t.wood.box(0, 2.42, 0.13, W, 0.13, 0.22, { color: dark, along: true });
  t.wood.box(0, F1 - 0.03, 0.1, W, 0.12, 0.2, { color: dark, along: true });
  t.lat(0, 2.64, 0.12, W - 0.1, 0.32, wood);
  for (let i = 0; i <= bays.length; i += 1) t.wood.box(-W / 2 + i * unit + (i === 0 ? 0.07 : i === bays.length ? -0.07 : 0), F1 / 2, 0.13, 0.13, F1, 0.2, { color: dark, ao: 0.75 });
  bays.forEach((kind, i) => {
    const x = -W / 2 + (i + 0.5) * unit;
    const w = unit - 0.13;
    if (kind === 'k') {
      t.lat(x, 1.38, 0.17, w, 1.95, wood);
      for (const y of [0.44, 0.98, 1.72, 2.32]) t.wood.box(x, y, 0.195, w, 0.042, 0.04, { color: dark, along: true });
      const n = Math.max(1, Math.round(w / 0.95));
      for (let q = 1; q < n; q += 1) t.wood.box(x - w / 2 + (q / n) * w, 1.38, 0.19, 0.06, 1.95, 0.06, { color: dark, noBottom: true });
    } else if (kind === 'd') {
      // 門口：拉門（下面木板、上面細格子）、暖簾、踏石
      t.wood.box(x, 0.72, 0.06, w, 0.64, 0.06, { color: wood, ao: 0.7 });
      t.lat(x, 1.68, 0.07, w, 1.3, wood);
      t.wood.box(x, 1.36, 0.1, 0.09, 2, 0.05, { color: dark });
      for (const y of [1.03, 1.68]) t.wood.box(x, y, 0.095, w, 0.05, 0.05, { color: dark, along: true });
      if (o.noren !== undefined) t.noren(x, 2.33, 0.27, w - 0.04, 0.78, o.noren, 3);
      t.stone.box(x, 0.06, 0.52, w + 0.16, 0.18, 0.5, { color: '#a5a39e', ao: 0.7 });
      // 門口兩撮鹽
      for (const s of [-1, 1]) t.plaster.cyl(x + s * (w / 2 + 0.02), 0.15, 0.62, 0.042, 0.004, 0.06, 7, '#ffffff');
      t.light(x, 1.9, 0.85, 0.62);
    } else {
      // 金箔牆：一整面方方的金箔
      const g = t.leaf();
      g.quad([[x - w / 2, 0.42, 0.13], [x + w / 2, 0.42, 0.13], [x + w / 2, 2.34, 0.13], [x - w / 2, 2.34, 0.13]], [[0, 0], [w / 1.28, 0], [w / 1.28, 1.5], [0, 1.5]], ['#ffffff'], [1]);
      for (const y of [0.42, 2.34]) t.wood.box(x, y, 0.17, w, 0.07, 0.1, { color: '#17120f', along: true });
      for (const s of [-1, 1]) t.wood.box(x + s * (w / 2 - 0.02), 1.38, 0.17, 0.07, 1.9, 0.1, { color: '#17120f' });
      t.light(x, 2, 0.95, 1.1);
    }
  });

  // 一樓的瓦簷
  const [ea, eb] = [2.62, F1 + 0.24];
  t.tiles(-W / 2 - 0.04, W / 2 + 0.04, [ea, 1.08], [eb, 0], tone, { wood: dark });
  const slant = Math.atan2(eb - ea, 1.08);
  const raf = Math.round(W / 0.36);
  for (let i = 0; i <= raf; i += 1) { t.push(-W / 2 + 0.06 + (i / raf) * (W - 0.12), (ea + eb) / 2 - 0.14, 0.52, 0, slant); t.wood.box(0, 0, 0, 0.045, 0.055, 1.1, { color: wood, ao: 0.8 }); t.pop(); }

  // 二樓
  const y0 = eb + 0.06;
  const up = Math.max(3, Math.round(W / 1.55));
  const step = (W - 0.16) / up;
  t.wood.box(0, H - 0.1, 0.05, W, 0.2, 0.16, { color: dark, along: true });
  t.wood.box(0, y0 + 0.06, 0.05, W, 0.12, 0.14, { color: dark, along: true });
  for (let i = 0; i <= up; i += 1) t.wood.box(-W / 2 + 0.08 + i * step, (y0 + H) / 2, 0.06, 0.11, H - y0, 0.13, { color: dark });
  if (o.up === 'koshi') {
    for (let i = 0; i < up; i += 1) {
      const x = -W / 2 + 0.08 + (i + 0.5) * step;
      t.lat(x, (y0 + H) / 2, 0.07, step - 0.1, H - y0 - 0.3, wood);
      for (const y of [y0 + 0.75, H - 0.72]) t.wood.box(x, y, 0.09, step, 0.05, 0.05, { color: dark, along: true });
    }
  } else {
    // 紙門、往外伸的走道、欄杆、一整排簾子
    for (let i = 0; i < up; i += 1) t.pane(-W / 2 + 0.08 + (i + 0.5) * step, (y0 + H) / 2, 0.012, step - 0.1, H - y0 - 0.26, r() < 0.3 ? 1 : 0);
    t.wood.box(0, y0 + 0.13, 0.36, W - 0.06, 0.08, 0.66, { color: wood, along: true });
    for (const [y, h, d] of [[y0 + 0.92, 0.07, 0.08], [y0 + 0.72, 0.035, 0.04], [y0 + 0.3, 0.05, 0.05]] as const) t.wood.box(0, y, 0.64, W - 0.04, h, d, { color: d > 0.07 ? dark : wood, along: true });
    const n = Math.round(W / 0.17);
    for (let i = 0; i <= n; i += 1) t.wood.box(-W / 2 + 0.06 + (i / n) * (W - 0.12), y0 + 0.5, 0.64, 0.028, 0.44, 0.028, { color: wood, noBottom: true });
    for (let i = 0; i <= up; i += 1) t.wood.box(-W / 2 + 0.08 + i * step, y0 + 0.55, 0.64, 0.08, 0.86, 0.08, { color: dark });
    const y1 = H - (0.76 * PITCH) - 0.08;
    for (let i = 0; i < up; i += 1) t.sudare(-W / 2 + 0.08 + (i + 0.5) * step, y1, 0.76, step - 0.07, 1.2 + (r() < 0.22 ? -0.45 : 0), pick(['#ffffff', '#f4e8d0', '#fff6e4'], r()));
  }

  // 大屋頂
  const over = 1.12;
  const zr = -D / 2;
  const top = H + (D / 2) * PITCH + 0.04;
  const lo: [number, number] = [top - (D / 2 + over) * PITCH, over];
  t.tiles(-W / 2 - 0.03, W / 2 + 0.03, lo, [top, zr], tone, { wood: dark });
  for (let i = 0; i <= raf; i += 1) { t.push(-W / 2 + 0.06 + (i / raf) * (W - 0.12), lo[0] + 0.08, over - 0.6, 0, Math.atan(PITCH)); t.wood.box(0, 0, 0, 0.05, 0.07, 1.25, { color: wood }); t.pop(); }
  t.push(0, 0, -D, Math.PI);
  t.tiles(-W / 2 - 0.03, W / 2 + 0.03, [top - (D / 2 + 0.6) * PITCH, 0.6], [top, zr], tone, { wood: dark, ribs: false });
  t.pop();
  t.ridge(W + 0.06, top, zr, tone);
  for (const s of [-1, 1]) {
    const x = (s * W) / 2;
    const p: [V3, V3, V3, V3] = s > 0 ? [[x, H - 0.05, 0], [x, H - 0.05, -D], [x, top - 0.08, zr], [x, top - 0.08, zr]] : [[x, H - 0.05, -D], [x, H - 0.05, 0], [x, top - 0.08, zr], [x, top - 0.08, zr]];
    t.plaster.quad(p, [[0, 0], [D * 0.5, 0], [D * 0.25, 1], [D * 0.25, 1]], [o.wall], [0.9]);
    if (!o.ends) continue;
    // 看得到的側牆：直的木板、橫木
    const n = Math.round(D / 0.3);
    for (let q = 0; q < n; q += 1) t.wood.box(x + s * 0.015, 1.5, -(q + 0.5) * (D / n), 0.05, 2.7, D / n - 0.02, { color: q % 3 ? wood : dark, ao: 0.7 });
    for (const y of [2.9, 4.4, H - 0.1]) t.wood.box(x + s * 0.02, y, zr, 0.09, 0.14, D, { color: dark });
    for (const q of [0.01, 0.34, 0.67, 0.99]) t.wood.box(x + s * 0.02, H / 2, -D * q, 0.1, H, 0.14, { color: dark });
  }
  const door = bays.indexOf('d');
  if (o.sign !== undefined) t.tallSign(-W / 2 + 0.24, 1.62, 0.24, 0.9, o.sign);
  if (o.lantern !== undefined && door >= 0) t.paperLantern(-W / 2 + (door + (door ? 0 : 1)) * unit, ea - 0.02, 0.86, 1.02, o.lantern);
}
const [B1, B2, B3, B4] = ['#994c37', '#803d2d', '#a85842', '#65372a'];
const [WA, WB] = ['#6c4234', '#8a5d48'];
const C = (side: -1 | 1, s0: number, s1: number, wood: string, up: Chaya['up'], bays: string, more: Partial<Chaya> = {}): Chaya => ({ side, s0, s1, wood, up, bays, wall: wood === B3 ? WB : WA, ...more });
// 左邊第三間是金箔店；柳樹那裡的房子退後一點
const STREET_TO = 36.4;
export const GOLD_S = { from: 15.4, to: 22.6 };
const STREET_ROW: Chaya[] = [
  C(-1, -9, -2.5, B2, 'sudare', 'kkd', { noren: 0 }),
  C(-1, -2.5, 4.3, B1, 'sudare', 'kdkk', { noren: 6, lantern: 0 }),
  C(-1, 4.3, 10.6, B4, 'koshi', 'kkdk', { noren: 0, lantern: 2 }),
  C(-1, 10.6, 15.4, B3, 'sudare', 'kdk', { noren: 2, lantern: 0, sign: 2 }),
  C(-1, GOLD_S.from, GOLD_S.to, B4, 'koshi', 'dggk', { noren: 1, lantern: 1, sign: 1 }),
  C(-1, 22.6, 29.2, B1, 'sudare', 'kkdk', { noren: 7, lantern: 0 }),
  C(-1, 29.2, STREET_TO, B2, 'sudare', 'kdkk', { noren: 5, lantern: 3, ends: true }),
  C(1, -9, -3.4, B1, 'koshi', 'kdk', { noren: 0 }),
  C(1, -3.4, 2.8, B4, 'sudare', 'kkdk', { noren: 0, lantern: 0 }),
  C(1, 2.8, 9.6, B1, 'sudare', 'kkdk', { noren: 3, lantern: 0, sign: 3 }),
  C(1, 9.6, 14.8, B2, 'koshi', 'dkk', { noren: 6, lantern: 2 }),
  C(1, 14.8, 21.6, B3, 'sudare', 'kkdk', { noren: 4, lantern: 0, sign: 4 }),
  C(1, 21.6, 28.4, B4, 'sudare', 'kdkk', { noren: 0, lantern: 0 }),
  C(1, 28.4, STREET_TO, B1, 'koshi', 'kkdk', { noren: 5, lantern: 3, sign: 5, ends: true }),
];

// 面向起點站在 (s, lat)
export function stand(t: Machi, s: number, lat: number, y = heightAt(s), turn = 0): { x: number; z: number } {
  const f = frameAt(s);
  const q = toWorld(s, lat);
  t.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz) + turn);
  return q;
}
export function buildStreet(t: Town): void {
  STREET_ROW.forEach((h, i) => {
    stand(t, (h.s0 + h.s1) / 2, h.side * WALL, 0, h.side < 0 ? Math.PI / 2 : -Math.PI / 2);
    chaya(t, h, i + 3);
  });
  // 起點後面橫著一間
  stand(t, -10.5, 0, 0, Math.PI);
  chaya(t, C(1, 0, 9, B1, 'sudare', 'kkdkk', { noren: 0, lantern: 0 }), 31);
}

// ── 石板路：一塊一塊長方形的花崗岩，兩邊石頭水溝 ──
export function paving(g: Geo, r: Rand): void {
  const tones = ['#b4b3b0', '#a7a6a4', '#c0bfbb', '#9d9c9b', '#b9b5ae', '#aaacae'];
  const D = 0.46;
  g.at(0, 0, 0);
  for (let z = 35; z > -13.6; z -= D) {
    const row = Math.round(z / D);
    let x = -2.5 + (row % 2 ? 0 : 0.48);
    if (row % 2 === 0) g.box(-2.5 + 0.24, -0.2, z, 0.462, 0.4, D - 0.018, { color: pick(tones, r()), ao: 0.6, noBottom: true });
    while (x < 2.49) {
      const w = Math.min(0.96, 2.5 - x);
      g.box(x + w / 2, -0.2 + r() * 0.006, z, w - 0.018, 0.4, D - 0.018, { color: pick(tones, r()), ao: 0.6, noBottom: true });
      x += w;
    }
    for (const e of [-1, 1]) {
      g.box(e * 2.6, -0.19, z, 0.18, 0.4, D - 0.012, { color: '#8a8988', noBottom: true });
      g.box(e * 2.79, -0.24, z, 0.2, 0.4, D, { color: '#5c5b5a', noBottom: true });
      if (row % 2) g.box(e * 3.24, -0.19, z, 0.7, 0.4, D * 2 - 0.02, { color: pick(['#9a9893', '#a6a49e', '#8f8d89'], r()), noBottom: true });
    }
  }
  // 橋頭前面、河邊的路
  for (let x = -46; x < 46; x += 1.1) for (const z of [-14, -14.7]) g.box(x, -0.2, z, 1.08, 0.4, 0.68, { color: pick(tones, r()), ao: 0.6, noBottom: true });
}

// ── 煤氣燈：黑色鑄鐵柱、四面玻璃的燈頭 ──
export function gasLamp(t: Town, solid: Spot[], s: number, lat: number, r = 1.05): void {
  const q = stand(t, s, lat, heightAt(s));
  const iron = '#26282b';
  t.stone.box(0, 0.08, 0, 0.34, 0.24, 0.34, { color: '#8c8a86', ao: 0.7 });
  t.stone.cyl(0, 0.18, 0, 0.1, 0.075, 0.5, 8, iron, 0.8);
  t.stone.cyl(0, 0.66, 0, 0.1, 0.1, 0.06, 8, '#3a3d42', 1, iron);
  t.stone.cyl(0, 0.7, 0, 0.05, 0.042, 1.75, 8, iron);
  t.stone.cyl(0, 2.42, 0, 0.05, 0.11, 0.1, 8, iron);
  t.stone.box(0, 2.3, 0, 0.62, 0.035, 0.035, { color: iron });
  for (const e of [-1, 1]) t.stone.box(e * 0.31, 2.3, 0, 0.05, 0.07, 0.05, { color: '#4a4d52' });
  // 燈頭：下窄上寬
  const [y0, y1, a, b] = [2.54, 2.98, 0.13, 0.2];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) limbBox(t.stone, [x * a, y0, z * a], [x * b, y1, z * b], 0.03, iron);
  t.stone.box(0, y0, 0, 0.3, 0.04, 0.3, { color: iron });
  t.stone.cyl(0, y1, 0, 0.33, 0.12, 0.17, 4, iron, 0.9);
  t.stone.cyl(0, y1 + 0.17, 0, 0.09, 0.05, 0.1, 6, iron);
  t.stone.cyl(0, y1 + 0.26, 0, 0.03, 0.005, 0.12, 6, '#6a5a3a');
  const g = t.fire();
  for (let k = 0; k < 4; k += 1) {
    const [c, n] = [Math.cos((k * Math.PI) / 2), Math.sin((k * Math.PI) / 2)];
    const at = (x: number, y: number, z: number): V3 => [x * c + z * n, y, -x * n + z * c];
    g.quad([at(-a, y0, a), at(a, y0, a), at(b, y1, b), at(-b, y1, b)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [0.7, 0.7, 1, 1]);
  }
  t.light(0, 2.6, 0, r);
  solid.push({ ...q, r: 0.4 });
}
function limbBox(g: Geo, a: V3, b: V3, w: number, color: string): void {
  const h = w / 2;
  const q = (dx: number, dz: number, p: V3): V3 => [p[0] + dx * h, p[1], p[2] + dz * h];
  for (const [x0, z0, x1, z1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) g.quad([q(x0, z0, a), q(x1, z1, a), q(x1, z1, b), q(x0, z0, b)], [[0, 0], [0.1, 0], [0.1, 1], [0, 1]], [color], [1]);
}

// ── 金箔店門口：金箔霜淇淋的大模型、小台子上的金箔盒 ──
export function goldShop(t: Town, solid: Spot[]): V3 {
  const q = stand(t, GOLD_S.from + 1.95, -(WALL - 0.52), 0, Math.PI / 2);
  t.wood.box(0, 0.24, 0, 0.44, 0.48, 0.44, { color: '#1c1613', ao: 0.8 });
  const g = t.leaf();
  // 甜筒
  t.wood.cyl(0, 0.48, 0, 0.07, 0.2, 0.46, 10, '#c98b46');
  for (let i = 0; i < 4; i += 1) t.wood.cyl(0, 0.54 + i * 0.1, 0, 0.09 + i * 0.03, 0.095 + i * 0.03, 0.02, 10, '#8e5a26');
  // 一圈一圈包著金箔
  let y = 0.92;
  for (const [a, h] of [[0.25, 0.13], [0.23, 0.12], [0.19, 0.11], [0.14, 0.1], [0.085, 0.09]] as const) {
    g.cyl(0, y, 0, a * 0.84, a, h * 0.5, 12, '#ffffff', 0.85);
    g.cyl(0, y + h * 0.5, 0, a, a * 0.8, h * 0.5, 12, '#ffffff', 1, '#ffffff');
    y += h * 0.92;
  }
  g.cyl(0, y, 0, 0.05, 0.005, 0.12, 8, '#ffffff');
  solid.push({ x: q.x + 0.1, z: q.z, r: 0.5 });
  // 台子：一盒一盒的金箔
  stand(t, GOLD_S.from + 4.1, -WALL, 0, Math.PI / 2);
  t.wood.box(0, 0.62, 0.52, 2.5, 0.06, 0.5, { color: '#1c1613', along: true });
  for (const x of [-1.15, 1.15]) t.wood.box(x, 0.3, 0.52, 0.08, 0.6, 0.44, { color: '#2a201a' });
  t.cloth.quad([[-1.2, 0.16, 0.775], [1.2, 0.16, 0.775], [1.2, 0.6, 0.775], [-1.2, 0.6, 0.775]], [[0.503, 1 - 43 / 256], [0.7, 1 - 43 / 256], [0.7, 1 - 34 / 256], [0.503, 1 - 34 / 256]], ['#ffffff'], [1]);
  t.sway.push(0, 0, 0, 0);
  const box = t.leaf();
  for (let i = 0; i < 8; i += 1) {
    const x = -1.02 + i * 0.29;
    if (i % 3 === 1) { t.wood.box(x, 0.72, 0.45, 0.2, 0.14, 0.2, { color: '#8e2a22' }); box.box(x, 0.8, 0.45, 0.14, 0.02, 0.14, { color: '#ffffff' }); } else if (i % 3 === 2) { box.cyl(x, 0.65, 0.5, 0.055, 0.07, 0.17, 9, '#ffffff', 0.8); t.wood.cyl(x, 0.82, 0.5, 0.06, 0.05, 0.03, 9, '#17120f', 1, '#17120f'); } else { t.wood.box(x, 0.68, 0.5, 0.24, 0.06, 0.24, { color: '#17120f' }); box.box(x, 0.72, 0.5, 0.18, 0.03, 0.18, { color: '#ffffff' }); }
  }
  solid.push({ ...toWorld(GOLD_S.from + 3.5, -(WALL - 0.5)), r: 0.55 }, { ...toWorld(GOLD_S.from + 4.6, -(WALL - 0.5)), r: 0.55 });
  t.wideSign(0, F1 + 0.62, 0.5, 2.1, 0, -0.08);
  const at = t.world(0, 1.4, 0.8);
  return [at.x, at.y, at.z];
}

// ── 緣台：木頭的長凳，靠著格子；face 是坐著朝哪邊 ──
export function endai(t: Machi, x: number, y: number, z: number, face: number, felt: string | null, solid: Spot[]): Vector3[] {
  t.at(x, y, z, face);
  t.wood.box(0, 0.43, 0, 2.06, 0.07, 0.72, { color: '#9a6a44', along: true });
  for (let i = 0; i < 7; i += 1) t.wood.box(0, 0.468, -0.31 + i * 0.103, 2.06, 0.012, 0.088, { color: i % 2 ? '#a87650' : '#966640', along: true });
  for (const s of [-1, 1]) {
    for (const q of [-0.27, 0.27]) t.wood.box(s * 0.88, 0.2, q, 0.08, 0.42, 0.08, { color: '#5e3a28', ao: 0.7 });
    t.wood.box(s * 0.88, 0.32, 0, 0.06, 0.08, 0.62, { color: '#5e3a28' });
  }
  if (felt) { t.paper.box(0, 0.478, 0, 1.72, 0.018, 0.76, { color: felt }); for (const s of [-1, 1]) t.paper.box(0, 0.4, s * 0.378, 1.72, 0.17, 0.012, { color: felt }); }
  // 中間一個小托盤：棒茶、金箔的和菓子
  t.wood.box(0, 0.5, 0.04, 0.3, 0.02, 0.24, { color: '#2a1512' });
  t.stone.cyl(-0.07, 0.51, 0.04, 0.035, 0.05, 0.07, 9, '#e8e0cc', 1, '#8a4a22');
  t.plaster.box(0.07, 0.53, 0.04, 0.07, 0.04, 0.07, { color: '#e8c04a' });
  const [c, n] = [Math.cos(face), Math.sin(face)];
  for (const k of [-0.6, 0.6]) solid.push({ x: x + c * k, z: z - n * k, r: 0.62 });
  return [0.47, -0.47].map((dx) => t.world(dx, 0.485, 0));
}

// ── 梅之橋：木頭的橋面、欄杆、河裡的木樁 ──
export function woodBridge(t: Town, solid: Spot[], r: Rand): void {
  const g = t.wood;
  const half = 1.72;
  const y = (s: number) => heightAt(s);
  const D = 0.235;
  for (let s = BRIDGE.from - 1; s < BRIDGE.to + 0.9; s += D) {
    stand(t, s, 0, y(s));
    t.push(0, 0, 0, 0, Math.atan((y(s + 0.2) - y(s - 0.2)) / 0.4));
    g.box(0, -0.045, 0, half * 2 + 0.24, 0.09, D - 0.02, { color: pick(['#8f7258', '#83674e', '#9a7c60', '#7a6049', '#8a7364'], r()), along: true });
    t.pop();
  }
  const span = 1.56;
  for (let s = BRIDGE.from - 0.6; s < BRIDGE.to + 0.5; s += span) {
    const m = s + span / 2;
    const tilt = Math.atan((y(s + span) - y(s)) / span);
    stand(t, m, 0, y(m) * 0.5 + (y(s) + y(s + span)) * 0.25);
    t.push(0, 0, 0, 0, tilt);
    for (const e of [-1, 1]) {
      g.box(e * half, -0.24, 0, 0.2, 0.34, span + 0.02, { color: '#5a4232' });
      for (const [h, w, k] of [[1.02, 0.13, 0.1], [0.62, 0.07, 0.08], [0.3, 0.07, 0.08]] as const) g.box(e * half, h, 0, w, k, span + 0.02, { color: h > 1 ? '#7c5a42' : '#8a684e' });
    }
    t.pop();
    for (const e of [-1, 1]) {
      stand(t, s, 0, y(s));
      g.box(e * half, 0.5, 0, 0.14, 1.12, 0.14, { color: '#6a4c38' });
      g.box(e * half, 1.1, 0, 0.19, 0.06, 0.19, { color: '#54402f' });
    }
  }
  // 木樁
  for (const s of [41.6, 44.5, 47.4]) {
    stand(t, s, 0, 0);
    for (const x of [-1.5, 0, 1.5]) g.cyl(x, RIVER.y - 1, 0, 0.17, 0.15, y(s) - RIVER.y + 0.75, 8, '#6a5444', 0.6);
    g.box(0, y(s) - 0.5, 0, 3.7, 0.24, 0.26, { color: '#5a4232', along: true });
    g.box(0, RIVER.y + 0.7, 0, 3.4, 0.14, 0.12, { color: '#5a4232', along: true });
  }
  // 橋頭四盞小木燈
  for (const s of [BRIDGE.from - 0.6, BRIDGE.to + 0.4]) for (const e of [-1, 1]) {
    stand(t, s, e * (half + 0.02), y(s));
    t.andon(0, 1.12, 0, 0.44);
    solid.push({ ...toWorld(s, e * (half + 0.05)), r: 0.25 });
  }
}

// 河岸的石牆、河裡的石頭
export function riverBanks(stone: Geo, r: Rand): void {
  const tones = ['#8f8b82', '#7f7b73', '#9c988e', '#87847d', '#76736c'];
  for (const [z, dir] of [[RIVER.z0 + 0.1, -1], [RIVER.z1 - 0.1, 1]] as const) for (let x = -64; x < 64; x += 0.94) for (let k = 0; k < 4; k += 1) {
    const w = 0.92;
    stone.at(x + (k % 2 ? 0.47 : 0), RIVER.y - 0.35 + k * 0.62, z + dir * (0.18 - k * 0.05), 0);
    stone.box(0, 0.3, 0, w, 0.6, 0.62 + r() * 0.08, { color: pick(tones, r()), ao: 0.7, noBottom: true });
  }
  stone.at(0, 0, 0);
  for (const z of [RIVER.z0 + 0.15, RIVER.z1 - 0.15]) for (let x = -64; x < 64; x += 1.5) if (Math.abs(x + 0.75) > 2.4) stone.box(x + 0.75, 0.2, z, 1.48, 0.3, 0.55, { color: pick(['#a8a49a', '#9c988e', '#b2aea4'], r()), noBottom: true });
  for (let i = 0; i < 90; i += 1) {
    const x = (r() - 0.5) * 100;
    const z = pick([RIVER.z0 - 0.7 - r() * 1.5, RIVER.z1 + 0.7 + r() * 1.6, RIVER.z0 - 2 - r() * 6], r());
    const k = 0.25 + r() * 0.5;
    rock(stone, x, RIVER.y - 0.12, z, k, k * 0.6, k * 0.8, r, 0.25);
  }
}

// ── 石頭：一圈一圈歪歪的，朝上的面長青苔 ──
const ROCK = ['#8d8a82', '#7d7a74', '#9a968c', '#85837f', '#a09a8e'];
const MOSS = ['#73903f', '#64813a', '#86a24a', '#5a7434'];
export function rock(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, r: Rand, moss = 0.5): void {
  const [N, K] = [8, 4];
  const a0 = r() * 6.3;
  const wob = Array.from({ length: (K + 1) * N }, () => 0.8 + r() * 0.36);
  const at = (i: number, k: number): V3 => {
    const t = k / K;
    const a = (i / N) * Math.PI * 2;
    const q = Math.sqrt(Math.max(0, 1 - (t * 0.97) ** 2.4)) * wob[k * N + (i % N)]!;
    const [u, v] = [Math.sin(a) * w * q, Math.cos(a) * d * q];
    return [x + u * Math.cos(a0) + v * Math.sin(a0), y - 0.25 * h + t * 1.25 * h * (0.9 + 0.1 * wob[(i % N) + N]!), z - u * Math.sin(a0) + v * Math.cos(a0)];
  };
  const tone = pick(ROCK, r());
  for (let k = 0; k < K; k += 1) for (let i = 0; i < N; i += 1) {
    const green = k >= 2 && r() < moss;
    g.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[i * 0.4, k * 0.4], [i * 0.4 + 0.4, k * 0.4], [i * 0.4 + 0.4, k * 0.4 + 0.4], [i * 0.4, k * 0.4 + 0.4]], [green ? pick(MOSS, r()) : tone], [0.68 + k * 0.1, 0.68 + k * 0.1, 0.78 + k * 0.1, 0.78 + k * 0.1], undefined, true);
  }
}

// ── 園子裡的植物：比共用的多一種松針 ──
export interface Garden extends Plants { pine: Geo }
export const newGarden = (): Garden => ({ bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo(), pine: new Geo() });
const PINE = ['#ffffff', '#e8f4dc', '#d4e6cc', '#f4f2cc'];
const BARK = '#8a6c58';
// 松樹的一層枝葉：扁扁的、雲朵一樣
function pad(p: Garden, x: number, y: number, z: number, rx: number, r: Rand, n = 22): void {
  blob(p.pine, { x, y, z, rx, ry: 0.16 + rx * 0.13, n: Math.round(n * 1.35), size: 0.72, tones: PINE }, r, 0.2);
}
// 綠樹、比較大的楓樹（tones 是紅、橘、黃）
export function tree(p: Garden, kind: 'maple' | 'green', x: number, z: number, H: number, spread: number, tones: readonly string[], r: Rand, y = landAt(x, z) - 0.15): void {
  const leaf = kind === 'maple' ? p.maple : p.green;
  const lean = new Vector3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9);
  const fork = new Vector3(x, y + H * 0.4, z).add(lean);
  limb(p.bark, new Vector3(x, y, z), fork, 0.06 * H ** 0.7, 0.036 * H ** 0.7, BARK);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + r();
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.64, y + H * (0.55 + r() * 0.25), fork.z + Math.sin(a) * spread * 0.64);
    limb(p.bark, fork, q, 0.09, 0.035, BARK);
    blob(leaf, { x: q.x, y: q.y + 0.15, z: q.z, rx: spread * 0.54, ry: spread * 0.33, n: 26, size: 1.05, tones }, r);
  }
  blob(leaf, { x: fork.x, y: y + H * 0.9, z: fork.z, rx: spread * 0.62, ry: spread * 0.42, n: 32, size: 1.1, tones }, r);
}
export const RED = ['#ffffff', '#ffd2c4', '#ffb9a8'];
export const ORANGE = ['#ffffff', '#ffe9c8', '#ffe2a0'];
export const GREENS = [['#ffffff', '#ecffdc', '#d8ecc8'], ['#b8d0b0', '#a4c09c', '#c8dcb8'], ['#e8f0c0', '#d8e4b0', '#f4f8d0']] as const;

// ── 雪吊：從柱子頂端拉下來的繩子。每條是一片永遠朝著鏡頭的細帶子，遠遠也看得到 ──
export class Ropes {
  private pos: number[] = [];
  private dir: number[] = [];
  private side: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  // u：從上到下 0～1，晚上下面比較亮
  add(a: Vector3, b: Vector3, w = 0.022): void {
    const n = this.pos.length / 3;
    const d = b.clone().sub(a).normalize();
    for (const [p, u] of [[a, 0], [b, 1]] as const) for (const s of [-1, 1]) {
      this.pos.push(p.x, p.y, p.z);
      this.dir.push(d.x, d.y, d.z);
      this.side.push(s * w);
      this.col.push(u, u, u);
    }
    this.idx.push(n, n + 1, n + 3, n, n + 3, n + 2);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aDir', new Float32BufferAttribute(this.dir, 3));
    g.setAttribute('aSide', new Float32BufferAttribute(this.side, 1));
    g.setAttribute('aDown', new Float32BufferAttribute(this.col.filter((_, i) => i % 3 === 0), 1));
    g.setIndex(this.idx);
    return g;
  }
}
export function ropeMaterial(kit: Kit): MeshBasicMaterial & { userData: { night: { value: number } } } {
  const night = { value: 0 };
  const m = kit.keep(new MeshBasicMaterial({ color: '#f4e3b4', side: 2 }));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = night;
    sh.vertexShader = `attribute vec3 aDir;\nattribute float aSide;\nattribute float aDown;\nvarying float vDown;\n${sh.vertexShader}`.replace('#include <project_vertex>', `
      vDown = aDown;
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      vec3 across = normalize(cross((modelViewMatrix * vec4(aDir, 0.0)).xyz, mvPosition.xyz));
      mvPosition.xyz += across * sign(aSide) * max(abs(aSide), -mvPosition.z * 0.00074);
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = `uniform float uNight;\nvarying float vDown;\n${sh.fragmentShader}`.replace('#include <map_fragment>', 'diffuseColor.rgb *= mix(vec3(0.86 + 0.14 * vDown), vec3(1.0, 0.8, 0.5) * (0.3 + 0.75 * vDown), uNight);');
  };
  m.customProgramCacheKey = () => 'kz-rope';
  m.userData.night = night;
  return m as ReturnType<typeof ropeMaterial>;
}
// 柱子頂端的稻草帽和垂下來的穗
function strawCap(wood: Geo, x: number, y: number, z: number, k: number): void {
  wood.at(x, y, z);
  wood.cyl(0, -0.5 * k, 0, 0.2 * k, 0.07 * k, 0.5 * k, 9, '#e0bc6c', 0.75);
  wood.cyl(0, -0.03 * k, 0, 0.09 * k, 0.1 * k, 0.1 * k, 9, '#8a5a34');
  wood.cyl(0, 0.07 * k, 0, 0.09 * k, 0.15 * k, 0.16 * k, 9, '#e8c87c');
  wood.cyl(0, 0.23 * k, 0, 0.15 * k, 0.015 * k, 0.34 * k, 9, '#d8b05c');
  for (const s of [-1, 1]) wood.box(s * 0.17 * k, -0.62 * k, 0, 0.05 * k, 0.46 * k, 0.05 * k, { color: '#c89c4c' });
}
// 唐崎松：低低往水面伸的長枝、撐著的木柱，中間一根高柱子拉下三圈繩子
export function karasaki(p: Garden, wood: Geo, ropes: Ropes, x: number, z: number, r: Rand): { top: number } {
  const y = landAt(x, z);
  const at = (t: number) => new Vector3(x + Math.sin(t * 3.4) * 0.55 + t * 0.35, y + t * 6.4, z + Math.cos(t * 4) * 0.4 - 0.4);
  for (let k = 0; k < 8; k += 1) limb(p.bark, at(k / 8).add(new Vector3(0, k ? 0 : -0.4, 0)), at((k + 1) / 8), 0.42 - k * 0.04, 0.38 - k * 0.04, '#7a5f4e');
  const X = 1.16;
  const rings = [{ n: 11, R: 5.3, h: 1.75, from: 0.3 }, { n: 8, R: 3.9, h: 3.2, from: 0.48 }, { n: 6, R: 2.5, h: 4.6, from: 0.68 }] as const;
  rings.forEach((g, k) => {
    for (let i = 0; i < g.n; i += 1) {
      const a = (i / g.n) * Math.PI * 2 + k * 0.4;
      const R = g.R * (0.88 + r() * 0.14);
      const from = at(g.from + r() * 0.05);
      const tip = new Vector3(x + Math.cos(a) * R * X, y + g.h + (r() - 0.5) * 0.35, z + Math.sin(a) * R);
      const mid = from.clone().lerp(tip, 0.5).add(new Vector3((r() - 0.5) * 0.4, 0.42 - k * 0.1, (r() - 0.5) * 0.4));
      limb(p.bark, from, mid, 0.15 - k * 0.03, 0.1 - k * 0.02, '#7a5f4e');
      limb(p.bark, mid, tip, 0.1 - k * 0.02, 0.05, '#7a5f4e');
      pad(p, tip.x, tip.y + 0.12, tip.z, 1.25 - k * 0.12, r, 26);
      pad(p, mid.x, mid.y + 0.22, mid.z, 1.1 - k * 0.12, r, 20);
      // 撐住長枝的木柱（面向池子那邊）
      if (k === 0 && Math.sin(a) > -0.2) {
        const foot = landAt(tip.x, tip.z) - 0.5;
        wood.at(tip.x, foot, tip.z + 0.1, a);
        wood.cyl(0, 0, 0, 0.055, 0.05, tip.y - foot - 0.12, 6, '#a08058', 0.7);
        wood.box(0, tip.y - foot - 0.14, 0, 0.5, 0.08, 0.1, { color: '#8a6a46', along: true });
      }
    }
  });
  const crown = at(1);
  pad(p, crown.x, crown.y - 0.15, crown.z, 1.5, r, 30);
  pad(p, crown.x + 0.1, crown.y + 0.4, crown.z, 0.9, r, 18);
  // 柱子、稻草帽、繩子
  const top = y + 11.2;
  wood.at(x + 0.2, y, z + 0.3);
  wood.cyl(0, 0, 0, 0.085, 0.065, top - y, 8, '#c4a468', 0.8);
  strawCap(wood, x + 0.2, top, z + 0.3, 1.5);
  const T = new Vector3(x + 0.2, top - 0.3, z + 0.3);
  for (const [n, R, h] of [[42, 5.95, 1.72], [28, 4.4, 3.2], [18, 2.95, 4.65]] as const) for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + R;
    const k = 0.98 + r() * 0.04;
    ropes.add(T, new Vector3(x + Math.cos(a) * R * k * X, y + h + (r() - 0.5) * 0.14, z + Math.sin(a) * R * k));
  }
  return { top };
}
// 小松樹＋圓錐形的雪吊：繩子綁在下面一圈竹子上
export function yukiPine(p: Garden, wood: Geo, ropes: Ropes, x: number, z: number, H: number, r: Rand): void {
  const y = landAt(x, z);
  limb(p.bark, new Vector3(x, y - 0.2, z), new Vector3(x + 0.1, y + H * 0.92, z), 0.1 + H * 0.018, 0.05, '#7a5f4e');
  const R = H * 0.46;
  for (const [t, k, n] of [[0.32, 1, 7], [0.55, 0.74, 5], [0.76, 0.46, 4]] as const) for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + t * 9;
    const d = R * k * 0.72;
    const tip = new Vector3(x + Math.cos(a) * d, y + H * t, z + Math.sin(a) * d);
    limb(p.bark, new Vector3(x, y + H * (t - 0.06), z), tip, 0.06, 0.03, '#7a5f4e');
    pad(p, tip.x, tip.y + 0.08, tip.z, R * k * 0.42 + 0.12, r, 12);
  }
  pad(p, x + 0.1, y + H * 0.95, z, R * 0.42, r, 14);
  const top = y + H * 1.62;
  wood.at(x, y, z);
  wood.cyl(0, 0, 0, 0.05, 0.04, top - y, 7, '#c4a468', 0.8);
  strawCap(wood, x, top, z, 0.95);
  const T = new Vector3(x, top - 0.2, z);
  const rim = (i: number, n: number) => new Vector3(x + Math.cos((i / n) * Math.PI * 2) * R * 1.12, y + H * 0.24, z + Math.sin((i / n) * Math.PI * 2) * R * 1.12);
  for (let i = 0; i < 30; i += 1) ropes.add(T, rim(i, 30), 0.016);
  for (let i = 0; i < 24; i += 1) ropes.add(rim(i, 24), rim(i + 1, 24), 0.024);
}

// ── 徽軫燈籠：長腳踩在水裡、短腳踩在石頭上，寬寬的笠。面朝 +z ──
export function kotoji(stone: Geo, glow: Geo, r: Rand): void {
  const K = 1.32;
  const base = new Matrix4().makeRotationY(-0.12).setPosition(KOTOJI.x, 0, KOTOJI.z).multiply(new Matrix4().makeScale(K, K, K));
  const put = (m?: Matrix4) => { stone.m.copy(base); if (m) stone.m.multiply(m); glow.m.copy(stone.m); };
  const [S, L, D] = ['#b0aa9c', '#c2bcae', '#928c80'];
  // 腳：從中台下面往外彎下去，方方的斷面
  const leg = (points: V3[], w0: number, w1: number) => {
    put();
    const n = points.length - 1;
    const ring = (i: number): V3[] => {
      const p = points[i]!;
      const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(n, i + 1)]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const w = w0 + ((w1 - w0) * i) / n;
      const [nx, ny] = [(-(b[1] - a[1]) / len) * w, ((b[0] - a[0]) / len) * w];
      return ([[1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55], [-1, -0.55], [-0.55, -1], [0.55, -1], [1, -0.55]] as const).map(([u, v]): V3 => [p[0] + nx * u, p[1] + ny * u, p[2] + v * w]);
    };
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [ring(i), ring(i + 1)];
      for (let j = 0; j < 8; j += 1) {
        const k = (j + 1) % 8;
        const c: [V3, V3, V3, V3] = [a[j]!, a[k]!, b[k]!, b[j]!];
        // 法線一律朝外
        const mid = c.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4, s[2] + q[2] / 4] as V3, [0, 0, 0] as V3);
        const o = [(points[i]![0] + points[i + 1]![0]) / 2, (points[i]![1] + points[i + 1]![1]) / 2, 0];
        const u = new Vector3(c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]).cross(new Vector3(c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]));
        const out = u.x * (mid[0] - o[0]!) + u.y * (mid[1] - o[1]!) + u.z * (mid[2] - o[2]!) > 0;
        const wet = points[i]![1] < 0.35 && points[0]![0] < 0;
        stone.quad(out ? c : [c[1], c[0], c[3], c[2]], [[j * 0.1, i * 0.2], [j * 0.1 + 0.1, i * 0.2], [j * 0.1 + 0.1, i * 0.2 + 0.2], [j * 0.1, i * 0.2 + 0.2]], [wet ? D : r() < 0.1 ? MOSS[1]! : S], [1]);
      }
    }
  };
  leg([[-0.14, 1.52, 0], [-0.34, 1.38, 0], [-0.5, 1.12, 0], [-0.64, 0.75, 0], [-0.78, 0.35, 0], [-0.94, -0.1, 0], [-1.12, -0.6, 0]], 0.15, 0.115);
  leg([[0.14, 1.52, 0], [0.34, 1.38, 0], [0.5, 1.14, 0], [0.62, 0.86, 0], [0.72, 0.56, 0]], 0.15, 0.125);
  put();
  stone.box(0, 1.5, 0, 0.62, 0.18, 0.4, { color: S, ao: 0.8 });
  // 中台
  stone.cyl(0, 1.56, 0, 0.3, 0.5, 0.12, 6, S, 0.75);
  stone.cyl(0, 1.68, 0, 0.5, 0.48, 0.11, 6, L, 0.95, L);
  // 火袋：六根柱子，中間透光
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    stone.box(Math.sin(a) * 0.29, 1.96, Math.cos(a) * 0.29, 0.1, 0.36, 0.1, { color: S, ao: 0.85 });
  }
  glow.cyl(0, 1.8, 0, 0.255, 0.255, 0.34, 6, '#ffffff');
  stone.cyl(0, 2.12, 0, 0.34, 0.36, 0.05, 6, S, 0.9);
  // 笠：寬寬的六角，邊緣微微翹
  const prof: [number, number][] = [[1.02, 2.2], [1.06, 2.27], [0.8, 2.33], [0.55, 2.43], [0.34, 2.56], [0.17, 2.7]];
  const at = (i: number, k: number): V3 => {
    const a = (i / 12) * Math.PI * 2;
    const [R, y] = prof[k]!;
    const corner = i % 2 === 0;
    return [Math.sin(a) * R * (corner ? 1 : 0.9), y + (corner && k < 2 ? 0.05 : 0), Math.cos(a) * R * (corner ? 1 : 0.9)];
  };
  for (let k = 0; k + 1 < prof.length; k += 1) for (let i = 0; i < 12; i += 1) stone.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[i * 0.2, k * 0.2], [i * 0.2 + 0.2, k * 0.2], [i * 0.2 + 0.2, k * 0.2 + 0.2], [i * 0.2, k * 0.2 + 0.2]], [k > 0 && r() < 0.3 ? pick(MOSS, r()) : k === 0 ? D : L], [1]);
  for (let i = 0; i < 12; i += 1) { const [a, b] = [at(i, 0), at(i + 1, 0)]; stone.quad([b, a, [0, 2.15, 0], [0, 2.15, 0]], [[0, 0], [0.2, 0], [0.1, 0.4], [0.1, 0.4]], [D], [0.7]); }
  // 寶珠
  stone.cyl(0, 2.68, 0, 0.2, 0.17, 0.06, 8, S);
  stone.cyl(0, 2.74, 0, 0.09, 0.15, 0.1, 8, L);
  stone.cyl(0, 2.84, 0, 0.15, 0.02, 0.17, 8, L);
  // 短腳下面的石頭
  const foot = new Vector3(0.76, 0.5, 0).applyMatrix4(base);
  rock(stone, foot.x, 0.02, foot.z, 0.62, 0.62, 0.55, r, 0.3);
}
// 虹橋：微微拱起的一整條石板
export function nijiBridge(stone: Geo, r: Rand): void {
  const { x, z0, z1 } = NIJI;
  const n = 12;
  const y = (t: number) => 0.42 + Math.sin(t * Math.PI) * 0.62;
  const [w, h] = [0.95, 0.3];
  const P = (t: number, sx: number, dy: number): V3 => [x + sx * w, y(t) + dy, z0 + (z1 - z0) * t];
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [i / n, (i + 1) / n];
    const uv: UV[] = [[0, i * 0.35], [1.2, i * 0.35], [1.2, i * 0.35 + 0.35], [0, i * 0.35 + 0.35]];
    const c = pick(['#bdb7a9', '#b2ac9e', '#c6c0b2'], r());
    stone.quad([P(a, -1, 0), P(a, 1, 0), P(b, 1, 0), P(b, -1, 0)], uv, [c], [1], undefined, true);
    stone.quad([P(b, -1, -h), P(b, 1, -h), P(a, 1, -h), P(a, -1, -h)], uv, ['#87817a'], [0.7], undefined, true);
    stone.quad([P(b, -1, -h), P(a, -1, -h), P(a, -1, 0), P(b, -1, 0)], uv, ['#a59f92'], [0.8, 0.8, 1, 1], undefined, true);
    stone.quad([P(a, 1, -h), P(b, 1, -h), P(b, 1, 0), P(a, 1, 0)], uv, ['#a59f92'], [0.8, 0.8, 1, 1], undefined, true);
  }
  for (const z of [z0 + 0.15, z1 - 0.15]) for (const e of [-1, 1]) rock(stone, x + e * 1.05, 0.05, z, 0.7, 0.62, 0.6, r, 0.5);
}

// ── 園門：兩根柱子、瓦頂；旁邊一根石柱刻著園名 ──
export function gate(t: Machi, s: number): void {
  stand(t, s, 0, heightAt(s));
  const [W, D] = ['#6a4a38', '#4a3226'];
  for (const e of [-1, 1]) {
    t.stone.box(e * 1.98, 0.02, 0, 0.62, 0.36, 0.62, { color: '#a5a097', ao: 0.7 });
    t.wood.box(e * 1.98, 1.72, 0, 0.32, 3.2, 0.32, { color: W, ao: 0.8 });
    t.wood.box(e * 1.98, 1.4, -1.15, 0.2, 2.7, 0.2, { color: D, ao: 0.8 });
    for (const y of [0.9, 2.3]) t.wood.box(e * 1.98, y, -0.6, 0.12, 0.14, 1.2, { color: D });
    // 打開靠在兩邊的門板
    t.wood.box(e * 1.86, 1.42, -0.82, 0.08, 2.4, 1.35, { color: '#7a5844' });
    for (let q = 0; q < 6; q += 1) t.wood.box(e * 1.81, 1.42, -0.24 - q * 0.23, 0.03, 2.3, 0.05, { color: D });
  }
  t.wood.box(0, 3.24, 0, 4.9, 0.3, 0.28, { color: W, along: true });
  t.wood.box(0, 3.62, 0, 4.3, 0.12, 0.2, { color: D, along: true });
  for (const x of [-1.98, -0.66, 0.66, 1.98]) t.wood.box(x, 3.5, 0, 0.16, 0.2, 2.1, { color: D });
  for (const back of [0, 1]) {
    t.push(0, 0, 0, back * Math.PI);
    t.tiles(-2.75, 2.75, [3.55, 1.45], [4.3, 0], '#55585f', { wood: D });
    for (let i = 0; i <= 14; i += 1) { t.push(-2.6 + i * 0.371, 3.72, 0.95, 0, 0.477); t.wood.box(0, 0, 0, 0.06, 0.08, 1.1, { color: W }); t.pop(); }
    t.pop();
  }
  t.ridge(5.6, 4.3, 0, '#55585f');
  // 簷下兩顆燈籠
  for (const e of [-1, 1]) { t.paperLantern(e * 1.42, 3.12, 0.36, 1.15, 2); t.light(e * 1.3, 2.6, 0.7, 0.95); }
  // 石柱
  const q = toWorld(s - 2.6, -3.1);
  const f = frameAt(s - 2.6);
  t.at(q.x, heightAt(s - 2.6), q.z, Math.atan2(-f.tx, -f.tz) + 0.25);
  t.stone.box(0, 0.05, 0, 0.9, 0.36, 0.8, { color: '#908c83', ao: 0.7 });
  t.stone.box(0, 1.15, 0, 0.46, 1.95, 0.4, { color: '#b5b0a5', ao: 0.8 });
  t.stone.cyl(0, 2.12, 0, 0.3, 0.03, 0.14, 4, '#b5b0a5');
  t.sign.quad([[-0.2, 0.42, 0.206], [0.2, 0.42, 0.206], [0.2, 1.98, 0.206], [-0.2, 1.98, 0.206]], [[0.008, 0.633], [0.117, 0.633], [0.117, 0.99], [0.008, 0.99]], ['#ffffff'], [1]);
}

// ── 內橋亭：池邊的小茶室，腳踩在水裡 ──
export function pavilion(t: Machi, x: number, z: number, ry: number): void {
  t.at(x, 0, z, ry);
  const [W, D] = [5.2, 3.8];
  const [wood, dark] = ['#7a5a44', '#4a3428'];
  for (let i = 0; i < 4; i += 1) for (const k of [-1, 1]) t.stone.cyl(-W / 2 + 0.3 + (i * (W - 0.6)) / 3, -1.2, k * (D / 2 - 0.3), 0.13, 0.12, 1.9, 7, '#8f8b80', 0.7);
  t.wood.box(0, 0.78, 0, W + 1, 0.14, D + 1, { color: wood, along: true });
  t.wood.box(0, 0.68, 0, W + 0.7, 0.14, D + 0.7, { color: dark });
  t.plaster.box(0, 2.05, 0, W - 0.1, 2.4, D - 0.1, { color: '#d8c8a4' });
  for (let k = 0; k < 4; k += 1) {
    const side = k % 2;
    const [w, d] = side ? [D, W] : [W, D];
    t.push(0, 0, 0, (k * Math.PI) / 2);
    const n = side ? 2 : 3;
    for (let i = 0; i <= n; i += 1) t.wood.box(-w / 2 + (i * w) / n, 2.05, d / 2, 0.14, 2.45, 0.14, { color: dark });
    for (let i = 0; i < n; i += 1) t.pane(-w / 2 + ((i + 0.5) * w) / n, 1.95, d / 2 - 0.02, w / n - 0.12, 1.75, i % 2);
    for (const y of [0.95, 2.86, 3.2]) t.wood.box(0, y, d / 2, w, 0.12, 0.12, { color: dark, along: true });
    // 矮欄杆
    for (const y of [1.08, 1.38]) t.wood.box(0, y, d / 2 + 0.45, w + 0.9, 0.06, 0.06, { color: wood, along: true });
    for (let i = 0; i <= 6; i += 1) t.wood.box(-w / 2 - 0.45 + (i * (w + 0.9)) / 6, 1.12, d / 2 + 0.45, 0.06, 0.6, 0.06, { color: wood });
    t.pop();
  }
  for (const back of [0, 1]) { t.push(0, 0, 0, back * Math.PI); t.tiles(-W / 2 - 0.8, W / 2 + 0.8, [2.98, D / 2 + 0.95], [4.55, 0], '#6a5c4c', { wood: dark }); t.pop(); }
  t.ridge(W + 1.7, 4.55, 0, '#5c5044');
  for (const s of [-1, 1]) {
    const e = (s * W) / 2;
    const p: [V3, V3, V3, V3] = s > 0 ? [[e, 3.2, D / 2], [e, 3.2, -D / 2], [e, 4.45, 0], [e, 4.45, 0]] : [[e, 3.2, -D / 2], [e, 3.2, D / 2], [e, 4.45, 0], [e, 4.45, 0]];
    t.plaster.quad(p, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], ['#d8c8a4'], [0.9]);
  }
  t.light(0, 2.2, D / 2 + 0.6, 1);
}
// 石川門的櫓：高高的石牆、白牆、灰白的鉛瓦
export function castle(t: Machi, x: number, y: number, z: number, ry: number): void {
  t.at(x, y, z, ry);
  const tones = ['#8f8b80', '#7f7b72', '#9d998e', '#868278'];
  let seed = 3;
  const r = () => { seed = (seed * 16807) % 2147483647; return (seed % 1000) / 1000; };
  for (let k = 0; k < 9; k += 1) {
    const w = 22 - k * 0.42;
    for (let i = 0; i < 16; i += 1) t.stone.box(-w / 2 + (i + 0.5 + (k % 2 ? 0.15 : 0)) * (w / 16), k * 1.02, 6 - k * 0.2, w / 16 - 0.05, 1, 1, { color: pick(tones, r()), noBottom: true });
    t.stone.box(0, k * 1.02, 0, w - 0.4, 1.02, 11.6 - k * 0.4, { color: '#827e75', noBottom: true });
  }
  const tier = (w: number, d: number, y0: number, h: number, over: number) => {
    t.plaster.box(0, y0 + h / 2, 0, w, h, d, { color: '#f6f3ea' });
    // 海鼠壁：下半截深灰、白格子
    t.wood.box(0, y0 + h * 0.24, 0, w + 0.12, h * 0.46, d + 0.12, { color: '#5d646c' });
    const n = Math.round(w / 0.62);
    for (let i = 0; i <= n; i += 1) t.plaster.box(-w / 2 + (i / n) * w, y0 + h * 0.24, d / 2 + 0.08, 0.09, h * 0.46, 0.05, { color: '#ffffff' });
    for (const q of [0.03, 0.17, 0.31, 0.46]) t.plaster.box(0, y0 + h * q, d / 2 + 0.08, w + 0.1, 0.09, 0.05, { color: '#ffffff' });
    for (const q of [-0.28, 0.28]) { t.wood.box(q * w, y0 + h * 0.68, d / 2 + 0.02, 0.9, h * 0.28, 0.08, { color: '#2e3136' }); for (let i = 0; i < 4; i += 1) t.plaster.box(q * w - 0.3 + i * 0.2, y0 + h * 0.68, d / 2 + 0.08, 0.07, h * 0.28, 0.04, { color: '#ffffff' }); }
    for (let k = 0; k < 4; k += 1) { const [a, b] = k % 2 ? [d, w] : [w, d]; t.push(0, 0, 0, (k * Math.PI) / 2); t.tiles(-a / 2 - over * 0.7, a / 2 + over * 0.7, [y0 + h - 0.25, b / 2 + over], [y0 + h + 0.75, b / 2 - 0.7], '#d3dadd', { wood: '#e9e6dc', ribs: false }); t.pop(); }
  };
  t.push(-4.5, 0, 0);
  tier(8, 7, 9, 3.4, 1.1);
  tier(6.2, 5.4, 13, 3, 1);
  for (const back of [0, 1]) { t.push(0, 0, 0, back * Math.PI); t.tiles(-4, 4, [15.9, 3.6], [18.2, 0], '#d3dadd', { wood: '#e9e6dc', ribs: false }); t.pop(); }
  t.ridge(8, 18.2, 0, '#c2cacd');
  t.pop();
  t.push(4.5, 0, 0);
  t.plaster.box(0, 10.6, 0, 11, 2.8, 4.6, { color: '#f6f3ea' });
  t.wood.box(0, 9.8, 0, 11.1, 1.3, 4.72, { color: '#5d646c' });
  for (let i = 0; i <= 17; i += 1) t.plaster.box(-5.5 + i * 0.647, 9.8, 2.4, 0.09, 1.3, 0.05, { color: '#ffffff' });
  for (const back of [0, 1]) { t.push(0, 0, 0, back * Math.PI); t.tiles(-6, 6, [11.8, 3.3], [13.5, 0], '#d3dadd', { wood: '#e9e6dc', ribs: false }); t.pop(); }
  t.ridge(12, 13.5, 0, '#c2cacd');
  t.pop();
}

// ── 柳樹：往下垂的枝條一片一片，越下面搖得越大 ──
export function willow(p: Garden, strands: Geo, x: number, z: number, H: number, spread: number, r: Rand, y = 0, low = 1.5): void {
  const fork = new Vector3(x + 0.2, y + H * 0.52, z);
  limb(p.bark, new Vector3(x, y - 0.3, z), fork, 0.27, 0.19, '#7d6a56');
  strands.at(0, 0, 0);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.4;
    const q = new Vector3(fork.x + Math.cos(a) * spread * 0.5, y + H * (0.82 + r() * 0.16), fork.z + Math.sin(a) * spread * 0.5);
    const e = new Vector3(fork.x + Math.cos(a) * spread, q.y - 0.3 - r() * 0.4, fork.z + Math.sin(a) * spread);
    limb(p.bark, fork, q, 0.1, 0.05, '#7d6a56');
    limb(p.bark, q, e, 0.05, 0.02, '#7d6a56');
    blob(p.green, { x: (q.x + e.x) / 2, y: q.y + 0.1, z: (q.z + e.z) / 2, rx: spread * 0.42, ry: 0.42, n: 11, size: 0.8, tones: ['#ffd67c', '#f2cc70', '#ffe090'] }, r, 0.3);
    for (let k = 0; k < 10; k += 1) {
      const at = k < 4 ? q.clone().lerp(fork, r() * 0.35) : q.clone().lerp(e, r());
      const [ox, oz] = [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9];
      const top = at.y + 0.15 + r() * 0.2;
      const bottom = Math.max(y + low + r() * 0.8, top - 3.4 - r() * 1.6);
      const b = r() * Math.PI;
      const [dx, dz] = [Math.cos(b) * 0.36, Math.sin(b) * 0.36];
      const n = new Vector3(Math.cos(a), 0.55, Math.sin(a)).normalize();
      const [X, Z] = [at.x + ox, at.z + oz];
      strands.quad([[X - dx, bottom, Z - dz], [X + dx, bottom, Z + dz], [X + dx, top, Z + dz], [X - dx, top, Z - dz]], [[0, 1], [1, 1], [1, 0], [0, 0]], [pick(['#ffffff', '#f4f6d0', '#e4ecc0'], r())], [0.95, 0.95, 0.75, 0.75], [n.x, n.y, n.z], true);
    }
  }
}
export function willowMaterial(kit: Kit): MeshLambertMaterial {
  return kit.thin(kit.lambert(willowTexture(), { alphaTest: 0.5, side: 2 }), 'willow', (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float breeze = sin(uTime * 0.9 + position.x * 0.5 + position.z * 0.4) + 0.4 * sin(uTime * 2.1 + position.x * 1.9);
      transformed.x += breeze * 0.17 * uv.y;
      transformed.z += cos(uTime * 0.7 + position.x * 0.8) * 0.1 * uv.y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  });
}

// ── 天空：雨後的早晨，雲慢慢散開；晚上有星星 ──
const SKY = `
uniform vec3 sTop, sMid, sHor, sCloud, sShade; uniform float sNight, uTime;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
vec3 skyAt(vec3 d, float detail){
  float y = max(d.y, 0.);
  vec3 c = mix(sHor, sMid, smoothstep(0., .2, y));
  c = mix(c, sTop, smoothstep(.12, .7, y));
  vec2 p = d.xz / (y + .3) * 1.35;
  p = (floor(p * 46.) + .5) / 46. * vec2(.9, 1.3) + vec2(uTime * .006, 0.);
  float n = vn(p) * .55 + vn(p * 2.3 + 4.) * .28 + vn(p * 5.1 + 9.) * .17;
  float m = smoothstep(.5, .68, n) * smoothstep(.015, .14, y);
  c = mix(c, mix(sCloud, sShade, smoothstep(.6, .86, n) * .75), m * .82);
  if (detail > .5) c += sNight * (1. - m) * step(.9973, h21(floor(vec2(atan(d.x, -d.z), y) * 130.))) * smoothstep(.06, .4, y) * vec3(.85, .92, 1.1);
  return c;
}`;
const color = (c = '#000000') => ({ value: new Color(c) });
export const newSky = (time: { value: number }) => ({ uTime: time, sTop: color(), sMid: color(), sHor: color(), sCloud: color(), sShade: color(), sNight: { value: 0 } });
export type Sky = ReturnType<typeof newSky>;
export function skyDome(kit: Kit, sky: Sky): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, transparent: true, fog: false, uniforms: sky,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `${SKY}\nvarying vec3 vDir; void main(){ gl_FragColor = vec4(skyAt(normalize(vDir), 1.), 1.); }`,
  }));
  const dome = new Mesh(kit.keep(new SphereGeometry(50, 32, 20)), mat);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  kit.scene.add(dome);
  return dome;
}

// ── 霞之池的水面：把園子（第 1 層）從水面下倒著拍一次，再順著很輕的水波扭一點點 ──
export const RINGS = 5;
export function pondWater(kit: Kit, sky: Sky) {
  const { keep, scene, mobile } = kit;
  const [X0, X1, Z0, Z1] = [-3, 48, -72, -107];
  const [nx, nz] = [64, 44];
  const [pos, bed, idx]: [number[], number[], number[]] = [[], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    pos.push(x, 0, z);
    bed.push(landAt(x, z));
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; if (Math.max(pondIn(x, z), pondIn(x + 0.8, z - 0.8), pondIn(x, z - 0.8), pondIn(x + 0.8, z)) > -1.6) idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aBed', new Float32BufferAttribute(bed, 1));
  g.setIndex(idx);
  const rt = keep(new WebGLRenderTarget(4, 4, { type: HalfFloatType }));
  const texM = new Matrix4();
  const rings = Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0));
  const mat = keep(new ShaderMaterial({
    transparent: true, fog: false, depthWrite: false,
    uniforms: { ...sky, uRef: { value: rt.texture }, uTex: { value: texM }, uOn: { value: 0 }, uRing: { value: rings }, deep: color(), shallow: color() },
    vertexShader: 'attribute float aBed; uniform mat4 uTex; varying vec3 vW; varying vec4 vRef; varying float vBed; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vBed = aBed; vRef = uTex * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY}
      uniform sampler2D uRef; uniform float uOn; uniform vec4 uRing[${RINGS}]; uniform vec3 deep, shallow; varying vec3 vW; varying vec4 vRef; varying float vBed;
      void main(){
        float depth = -vBed;
        vec3 v = vW - cameraPosition; float d = length(v); vec3 dir = v / d;
        // 很細的波紋：一格一格的，遠的格子大一點才不會閃
        float lod = exp2(max(0., floor(log2(d / 9.))));
        vec2 cs = vec2(.2, .07) * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        float gust = .25 + .75 * smoothstep(.45, .8, vn(p * vec2(.09, .16) + uTime * .06));
        vec2 n = vec2(sin(p.x * 1.1 + p.y * .7 + uTime * .7) + .6 * sin(p.x * 2.7 - p.y * 2.1 - uTime * 1.1), sin(p.y * 1.9 - uTime * .6 + p.x * .4) + .6 * sin(p.y * 4.7 + p.x * 1.2 + uTime * 1.3)) * gust;
        // 水鳥、鯉魚游過的圓圈
        float ring = 0.;
        for (int i = 0; i < ${RINGS}; i++) {
          float q = distance(p, uRing[i].xy); float age = uTime - uRing[i].z; float R = age * .55;
          ring += uRing[i].w * sin((q - R) * 9.) * smoothstep(.55, 0., abs(q - R)) * exp(-age * .55) * step(0., age);
        }
        n += ring * 2.6;
        vec2 uv = vRef.xy / vRef.w + vec2(n.x * .0011, n.y * .0034);
        vec4 ref = texture2D(uRef, clamp(uv, .002, .998)) * uOn;
        vec3 r = normalize(vec3(dir.x + n.x * .01, max(.01, -dir.y + n.y * .02), dir.z));
        vec3 mirror = ref.rgb + skyAt(r, 0.) * (1. - clamp(ref.a, 0., 1.));
        float fres = mix(.26, .97, pow(1. - clamp(-dir.y, 0., 1.), 2.1));
        vec3 body = mix(shallow, deep, smoothstep(.1, .85, depth));
        vec3 c = mix(body, mirror * .95, fres);
        // 岸邊一點點亮邊
        float edge = 1. - smoothstep(.0, .09, depth);
        c = mix(c, mirror * .7 + .08, edge * .4);
        c = mix(c, sHor, 1. - exp(-pow(d * .0042, 2.)));
        gl_FragColor = vec4(c, mix(.5, .985, max(smoothstep(.1, .8, depth) * .55 + .25, fres)));
      }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);

  // 倒影：跟 three 的 Reflector 一樣的算法，只拍第 1 層
  const cam = new PerspectiveCamera();
  cam.layers.set(MIRROR);
  const [C0, N, view, target, rot, old] = [new Vector3(), new Vector3(0, 1, 0), new Vector3(), new Vector3(), new Matrix4(), new Color()];
  const [plane, clip, q, sz] = [new Plane(), new Vector4(), new Vector4(), new Vector2()];
  const state = { live: false };
  let lit = false;
  mesh.onBeforeRender = (renderer, sc, camera) => {
    mat.uniforms.uOn!.value = state.live ? 1 : 0;
    if (!state.live) return;
    const main = camera as PerspectiveCamera;
    const to = renderer.getRenderTarget();
    if (!lit) { lit = true; sc.traverse((x) => { if ((x as { isLight?: boolean }).isLight) x.layers.enable(MIRROR); }); }
    if (to) sz.set(to.width, to.height); else renderer.getDrawingBufferSize(sz);
    const k = mobile ? 0.42 : 0.6;
    const [w, h] = [Math.max(4, Math.round(sz.x * k)), Math.max(4, Math.round(sz.y * k))];
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    C0.setFromMatrixPosition(main.matrixWorld);
    rot.extractRotation(main.matrixWorld);
    view.set(C0.x, -C0.y, C0.z);
    target.set(0, 0, -1).applyMatrix4(rot).add(C0);
    target.y = -target.y;
    cam.position.copy(view);
    cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N);
    cam.lookAt(target);
    cam.far = main.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(main.projectionMatrix);
    texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // 水面以下的不拍
    plane.setFromNormalAndCoplanarPoint(N, target.set(0, 0.01, 0)).applyMatrix4(cam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;
    renderer.getClearColor(old);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(sc, cam);
    renderer.setClearColor(old, alpha);
    renderer.setRenderTarget(to);
  };
  return { mat, rings, state };
}

// ── 會流的水（淺野川、曲水）：順著 uv.x 往下流的一條條波紋 ──
export function flowMaterial(kit: Kit, sky: Sky, speed: number): ShaderMaterial {
  return kit.keep(new ShaderMaterial({
    transparent: true, fog: false,
    uniforms: { ...sky, deep: color(), shallow: color(), uSpeed: { value: speed }, haze: { value: 0.006 } },
    vertexShader: 'varying vec3 vW; varying vec2 vF; void main(){ vF = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY}
      uniform vec3 deep, shallow; uniform float uSpeed, haze; varying vec3 vW; varying vec2 vF;
      void main(){
        vec3 v = vW - cameraPosition; float d = length(v); vec3 dir = v / d;
        float lod = exp2(max(0., floor(log2(d / 10.))));
        vec2 cs = vec2(.16, .05) * lod;
        vec2 p = (floor(vF / cs) + .5) * cs;
        float t = uTime * uSpeed;
        float a = vn(vec2(p.x * .9 - t, p.y * 3.4)) * .6 + vn(vec2(p.x * 2.3 - t * 1.5, p.y * 7.)) * .4;
        vec3 r = normalize(vec3(dir.x + (a - .5) * .3, max(.05, -dir.y), dir.z + (a - .5) * .3));
        float fres = mix(.16, .85, pow(1. - clamp(-dir.y, 0., 1.), 3.));
        vec3 c = mix(mix(deep, shallow, smoothstep(.3, .75, a)), skyAt(r, 0.), fres);
        // 白白的水花：一條一條往下流
        float foam = smoothstep(.7, .78, a) * step(.45, vn(vec2(p.x * .35 - t * .4, p.y * 1.3)));
        c = mix(c, sHor * .8 + .15 * sCloud, foam * .6);
        c = mix(c, sHor, 1. - exp(-pow(d * haze, 2.)));
        gl_FragColor = vec4(c, mix(.72, .97, fres));
      }`,
  }));
}
export function streamGeometry(): BufferGeometry {
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  let u = 0;
  const rows: { x: number; z: number; tx: number; tz: number; u: number }[] = [];
  for (let i = 0; i + 1 < STREAM.length; i += 1) {
    const [[ax, az], [bx, bz]] = [STREAM[i]!, STREAM[i + 1]!];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.ceil(len / 0.6);
    for (let k = 0; k < n; k += 1) rows.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, tx: (bx - ax) / len, tz: (bz - az) / len, u: u + (len * k) / n });
    u += len;
  }
  rows.forEach((q, i) => {
    const w = streamHalf(q.u) + 0.85;
    for (const s of [-1, 1]) { pos.push(q.x - q.tz * s * w, streamY(q.u), q.z + q.tx * s * w); uv.push(q.u, s * w); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ── 微濕的石板：反光用算的（兩邊是茶屋的牆、上面是天空），晚上格子的光映在地上 ──
export function wetStone(kit: Kit, sky: Sky, map: Texture): MeshPhongMaterial {
  const m = kit.keep(new MeshPhongMaterial({ map: kit.keep(map), vertexColors: true, shininess: 60, specular: new Color('#5a5650') }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, sky);
    sh.vertexShader = `varying vec3 vWet;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWet = position;');
    sh.fragmentShader = `${SKY}\nvarying vec3 vWet;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      vec3 wd = normalize(vWet - cameraPosition);
      vec2 wc = floor(vWet.xz * 16.0) / 16.0;
      float film = smoothstep(0.34, 0.66, vn(wc * 0.9) * 0.6 + vn(wc * 3.1) * 0.4);
      film = 0.3 + 0.7 * film;
      vec2 jig = vec2(vn(vWet.xz * 9.0) - 0.5, vn(vWet.xz * 9.0 + 7.0) - 0.5) + 0.35 * vec2(h21(wc) - 0.5, h21(wc + 7.0) - 0.5);
      vec3 wr = normalize(vec3(wd.x + jig.x * 0.07, max(0.03, -wd.y), wd.z + jig.y * 0.12));
      vec3 seen = skyAt(wr, 0.0);
      float wall = wr.x > 0.0 ? ${WALL.toFixed(2)} : -${WALL.toFixed(2)};
      vec3 hit = vWet + wr * ((wall - vWet.x) / (abs(wr.x) < 0.001 ? 0.001 : wr.x));
      if (hit.z > -12.4 && hit.z < 33.0 && hit.y < 8.0) {
        float h = hit.y;
        float inside = smoothstep(0.35, 0.5, h) * (1.0 - smoothstep(2.3, 2.5, h)) + 0.85 * smoothstep(3.2, 3.4, h) * (1.0 - smoothstep(4.6, 5.6, h));
        float each = 0.5 + 0.8 * h21(vec2(floor(hit.z / 1.6), wall));
        vec3 dayW = mix(vec3(0.05, 0.045, 0.045), vec3(0.24, 0.085, 0.05), inside);
        vec3 nightW = mix(vec3(0.012, 0.01, 0.018), vec3(1.05, 0.5, 0.16) * each, inside);
        seen = mix(mix(dayW, nightW, sNight), seen, smoothstep(5.2, 8.0, h));
      }
      float fr = 0.05 + 0.95 * pow(1.0 - clamp(-wd.y, 0.0, 1.0), 3.4);
      outgoingLight = mix(outgoingLight * (1.0 - 0.3 * film), seen, clamp(fr * film * 0.82, 0.0, 1.0));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kz-wet';
  return m;
}
// 金箔：一格一格的，跟著看的角度閃
export function goldMaterial(kit: Kit): MeshPhongMaterial {
  const m = kit.keep(new MeshPhongMaterial({ map: kit.keep(goldTexture()), vertexColors: true, shininess: 24, specular: new Color('#ffcf70'), emissive: new Color('#ff9a20') }));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `varying vec3 vGold;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGold = position;');
    sh.fragmentShader = `uniform float uTime;\nvarying vec3 vGold;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      vec3 gd = normalize(vGold - cameraPosition);
      vec3 leafAt = floor(vGold * 6.2);
      vec3 tilt = fract(sin(vec3(dot(leafAt, vec3(12.98, 78.23, 37.7)), dot(leafAt, vec3(39.3, 11.1, 83.1)), dot(leafAt, vec3(73.1, 52.2, 9.1)))) * 43758.5) - 0.5;
      float sheen = 0.5 + 0.5 * sin(dot(gd, tilt) * 40.0 + tilt.x * 20.0);
      outgoingLight *= 0.72 + 0.6 * sheen;
      vec3 dot3 = floor(vGold * 26.0);
      float tw = fract(sin(dot(dot3, vec3(12.98, 78.23, 37.7))) * 43758.5);
      outgoingLight += vec3(2.4, 1.9, 0.9) * step(0.975, tw) * pow(max(0.0, sin(uTime * (1.0 + tw * 1.5) + tw * 900.0 + dot(gd, tilt) * 30.0)), 18.0);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kz-gold';
  return m;
}

// ── 動物：鯉魚、鴨子、蒼鷺、貓 ──
export function koiGeometry(): BufferGeometry {
  const g = new Geo();
  const [w, o] = ['#ffffff', '#e8e4dc'];
  g.box(0, 0, 0.06, 0.11, 0.1, 0.3, { color: w });
  g.box(0, 0, 0.24, 0.08, 0.08, 0.1, { color: o });
  g.box(0, 0, -0.14, 0.07, 0.08, 0.14, { color: w });
  g.box(0, 0, -0.27, 0.02, 0.11, 0.14, { color: o });
  for (const s of [-1, 1]) g.box(s * 0.09, -0.01, 0.1, 0.1, 0.015, 0.07, { color: o });
  g.box(0, 0.055, 0.02, 0.06, 0.02, 0.1, { color: '#ffb8a0' });
  return g.build();
}
const inside = (p: V3, c: V3, s: V3) => ((p[0] - c[0]) / s[0]) ** 2 + ((p[1] - c[1]) / s[1]) ** 2 + ((p[2] - c[2]) / s[2]) ** 2 < 1;
export function duck(g: Geo, drake: boolean): void {
  const k = 0.026;
  g.voxels([11, 15, 21], k, [-5.5 * k, -0.06, -0.3], (x, y, z) => {
    const p: V3 = [x, y, z];
    if (y < 0.23 && y > 0.185 && Math.abs(x) < 0.03 && z > 0.235) return '#e8a23a';
    if (Math.abs(Math.abs(x) - 0.045) < 0.014 && Math.abs(y - 0.24) < 0.014 && Math.abs(z - 0.2) < 0.016) return '#17140f';
    if (inside(p, [0, 0.225, 0.175], [0.062, 0.062, 0.068])) return drake ? '#2f6a4c' : '#8a6a48';
    if (inside(p, [0, 0.13, 0.15], [0.048, 0.09, 0.05])) return drake ? (y > 0.14 ? '#f4f0e6' : '#6a4632') : '#93724e';
    if (inside(p, [0, 0.03, -0.03], [0.12, 0.09, 0.2])) return y > 0.07 ? (drake ? '#9a9890' : '#7a5c3e') : z < -0.14 ? '#2a2622' : drake ? '#c8c4b8' : '#a08058';
    if (Math.abs(x) < 0.04 && z < -0.18 && y > 0.04 && y < 0.1) return drake ? '#f2efe6' : '#6a4e36';
    return null;
  });
}
export function heron(g: Geo): void {
  const [a, b, c] = ['#8f9aa6', '#e6e8e8', '#2c3038'];
  for (const s of [-1, 1]) g.box(s * 0.05, 0.22, 0, 0.025, 0.46, 0.025, { color: '#8a7a4a' });
  g.box(0, 0.58, -0.04, 0.2, 0.22, 0.4, { color: a });
  g.box(0, 0.54, -0.28, 0.14, 0.13, 0.2, { color: '#6f7a86' });
  g.box(0, 0.62, 0.14, 0.14, 0.2, 0.12, { color: b });
  g.box(0, 0.8, 0.2, 0.07, 0.24, 0.07, { color: b });
  g.box(0, 0.95, 0.16, 0.065, 0.16, 0.065, { color: b });
  g.box(0, 1.06, 0.2, 0.08, 0.08, 0.14, { color: b });
  g.box(0, 1.1, 0.14, 0.086, 0.03, 0.18, { color: c });
  g.box(0, 1.04, 0.36, 0.028, 0.03, 0.2, { color: '#d8a83c' });
}
export function cat(g: Geo, [base, patch, belly]: readonly [string, string, string]): void {
  const k = 0.022;
  g.voxels([13, 23, 19], k, [-6.5 * k, 0, -0.23], (x, y, z) => {
    const p: V3 = [x, y, z];
    const ax = Math.abs(x);
    if (ax > 0.02 && ax < 0.055 && Math.abs(y - 0.345) < 0.015 && z > 0.11) return '#2b2a22';
    if (ax < 0.013 && Math.abs(y - 0.318) < 0.012 && z > 0.12) return '#e89a94';
    if (inside(p, [0, 0.34, 0.06], [0.095, 0.08, 0.085])) return y > 0.36 && x > 0 ? patch : y < 0.32 ? belly : base;
    if (y > 0.39 && y < 0.46 && Math.abs(ax - 0.06) < 0.034 * (1 - (y - 0.39) / 0.08) + 0.006 && Math.abs(z - 0.05) < 0.026) return x > 0 ? patch : base;
    if (inside(p, [0, 0.17, 0.02], [0.085, 0.16, 0.095])) return z > 0.07 ? belly : base;
    if (inside(p, [0, 0.1, -0.07], [0.11, 0.115, 0.125])) return x > 0.02 ? patch : base;
    if (y < 0.2 && Math.hypot(ax - 0.045, z - 0.09) < 0.028) return belly;
    return null;
  });
}
export function catTail(base: string, tip: string): Geo {
  const g = new Geo();
  for (let i = 0; i < 8; i += 1) g.box(Math.sin(i * 0.32) * 0.07, 0.03 + i * 0.012 + (i > 4 ? (i - 4) * 0.02 : 0), -0.02 - i * 0.034, 0.042, 0.042, 0.042, { color: i > 5 ? tip : base });
  return g;
}

// ── 地形網格：路附近細、外面粗；街和園子分兩塊（倒影只要園子）──
const lines = (list: readonly (readonly [number, number, number])[]): number[] => {
  const out: number[] = [];
  for (const [a, b, step] of list) { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); for (let i = 0; i < n; i += 1) out.push(a + ((b - a) * i) / n); }
  out.push(list[list.length - 1]![1]);
  return out;
};
export function ground(garden: boolean): BufferGeometry {
  const xs = garden ? lines([[-110, -50, 10], [-50, -8, 2.6], [-8, 50, 0.62], [50, 72, 2.6], [72, 130, 10]]) : lines([[-130, 130, 10]]);
  const zs = garden ? lines([[-25.2, -34, 0.9], [-34, -108, 0.62], [-108, -126, 1.6], [-126, -190, 8]]) : lines([[110, -15.2, 9], [-15.2, -15.8, 0.6], [-15.8, -25, 3], [-25, -25.2, 0.2]]);
  const [pos, on, tint, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const y = landAt(x, z);
    pos.push(x, y, z);
    if (garden) {
      const n = nearest(x, z);
      const wob = noise(x * 0.8, z * 0.8) * 0.4;
      on.push(Math.min(1, Math.max(0, (halfWidth(n.s) + 0.25 + wob - n.dist) / 0.7, (0.25 - y) * 3 * (pondIn(x, z) > 0 ? 1 : 0), 1.5 - stream(x, z).d * 1.4)));
    } else on.push(1);
    const far = garden ? 1 - 0.3 * Math.min(1, Math.max(0, nearest(x, z).dist - 6) / 9) : 1;
    const k = (0.92 + noise(x * 0.23 + 4, z * 0.23) * 0.17 + noise(x * 0.9, z * 0.9 + 7) * 0.07) * far;
    tint.push(k, k, k * 0.97);
    if (i + 1 < xs.length && j + 1 < zs.length) { const a = j * xs.length + i; const w = xs.length; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  }));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(on, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 地上的落葉
export function litter(g: Geo, x: number, y: number, z: number, r: Rand): void {
  const a = r() * 6.3;
  const k = 0.05 + r() * 0.04;
  const [cx, cz] = [Math.cos(a) * k, Math.sin(a) * k];
  g.quad([[x - cx - cz, y, z - cz + cx], [x + cx - cz, y, z + cz + cx], [x + cx + cz, y + 0.012, z + cz - cx], [x - cx + cz, y + 0.012, z - cz - cx]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#d8472a', '#e8743a', '#b83426', '#eaa648', '#c85a30'], r())], [1], [0, 1, 0], true);
}
