// 立體實景共用的雪：積雪（屋頂、欄杆、樹枝、燈籠頂上）、雪地和被踩實的步道、飄雪、腳印、熱氣、冰。
// 屋簷下（Shelter）不積雪、不下雪。網格都直接畫在世界座標裡（跟 Geo 一樣用 m 擺位置）。
import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, Points,
  ShaderMaterial, Vector3, Vector4, type MeshLambertMaterial, type PerspectiveCamera, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { noise } from './path';
import { cutout, paint, pick, tile } from './textures';

type V3 = readonly [number, number, number];
// 有遮蔽的地方：x、z 的範圍，y 以下沒有雪（最多 4 個）
export interface Shelter { x0: number; x1: number; z0: number; z1: number; y: number }

// ── 貼圖 ──
// 鬆鬆的新雪：很淡的藍灰斑點
export const snowTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f4f7fc', 0, 0, 64, 64);
  for (let i = 0; i < 420; i += 1) px(c, pick(['#e9eff9', '#ffffff', '#eef3fb', '#e2eaf6', '#fafcff'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 3), 1);
  for (let i = 0; i < 46; i += 1) px(c, '#d6e1f1', Math.floor(r() * 64), Math.floor(r() * 64), 2, 1);
}, 811));
// 被很多人踩過的雪：一個個小凹洞，左上暗、右下亮
export const packedTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#e3eaf5', 0, 0, 128, 128);
  for (let i = 0; i < 1300; i += 1) px(c, pick(['#d9e2f0', '#ecf1f9', '#d2dcec', '#e6ecf6', '#f3f6fc'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1 + Math.floor(r() * 4), 1);
  for (let i = 0; i < 90; i += 1) {
    const x = Math.floor(r() * 122);
    const y = Math.floor(r() * 122);
    const [w, h] = r() < 0.5 ? [3, 5] : [5, 3];
    px(c, '#bccae2', x, y, w, h);
    px(c, '#ccd8ea', x + 1, y + 1, w - 1, h - 1);
    px(c, '#f8fbff', x, y + h, w, 1);
  }
  for (let i = 0; i < 26; i += 1) px(c, pick(['#b9bcc4', '#c6c8cf'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 812));

// ── 材質 ──
// 細細的閃光：一小格一格的，只有照到陽光（或燈光）的地方、從某個角度看才亮；遠的不畫
const GLINT = `
  {
    vec3 gv = normalize(vSnowW - cameraPosition);
    float gd = distance(vSnowW, cameraPosition);
    vec3 gc = floor(vSnowW * 26.0);
    vec3 gh = fract(sin(vec3(dot(gc, vec3(12.99, 78.23, 37.72)), dot(gc, vec3(39.35, 11.14, 83.15)), dot(gc, vec3(73.16, 52.24, 9.15)))) * 43758.5453);
    float ga = fract(gh.x + dot(gv, gh.yzx * 2.0 - 1.0) * 2.6);
    float gl = smoothstep(0.972, 0.995, ga) * step(0.5, gh.z) * (1.0 - smoothstep(12.0, 30.0, gd)) * smoothstep(1.5, 3.5, gd);
    outgoingLight += reflectedLight.directDiffuse * gl * uGlint;
  }`;
export interface SnowUniforms { glint: { value: number } }
const snowShade = (sh: WebGLProgramParametersWithUniforms, glint: { value: number }): void => {
  sh.uniforms.uGlint = glint;
  sh.vertexShader = `varying vec3 vSnowW;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vSnowW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = `varying vec3 vSnowW;\nuniform float uGlint;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `${GLINT}\n#include <opaque_fragment>`);
};
// 積雪、雪雕用
export function snowMaterial(kit: Kit, glint = { value: 2.4 }): MeshLambertMaterial {
  const m = kit.lambert(snowTexture());
  kit.thin(m, 'snow', (sh) => snowShade(sh, glint));
  return m;
}
// 雪地：aPath（0～1）越大越像被踩實的步道
export function snowGround(kit: Kit, glint = { value: 2.4 }): MeshLambertMaterial {
  const m = kit.lambert(snowTexture());
  const packed = kit.keep(packedTexture());
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPacked = { value: packed };
    snowShade(sh, glint);
    sh.vertexShader = `attribute float aPath;\nvarying float vPath;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPath = aPath;');
    sh.fragmentShader = `uniform sampler2D uPacked;\nvarying float vPath;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `
      vec2 sCell = floor(vSnowW.xz * 12.0);
      float sDith = fract(sin(dot(sCell, vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor *= mix(texture2D(map, vSnowW.xz * 0.36), texture2D(uPacked, vSnowW.xz * 0.24), step(sDith * 0.86 + 0.07, vPath));`);
  };
  m.customProgramCacheKey = () => 'snow-ground';
  return m;
}
const MAX_SHELTER = 4;
const shelterUniforms = (list: readonly Shelter[]) => ({
  uShelter: { value: Array.from({ length: MAX_SHELTER }, (_, i) => { const q = list[i]; return q ? new Vector4(q.x0, q.x1, q.z0, q.z1) : new Vector4(1, 0, 1, 0); }) },
  uShelterY: { value: Array.from({ length: MAX_SHELTER }, (_, i) => list[i]?.y ?? -99) },
});
const SHELTERED = `uniform vec4 uShelter[${MAX_SHELTER}]; uniform float uShelterY[${MAX_SHELTER}];
  float sheltered(vec3 p){ float s = 0.0; for (int i = 0; i < ${MAX_SHELTER}; i++) { vec4 q = uShelter[i]; if (p.x > q.x && p.x < q.y && p.z > q.z && p.z < q.w && p.y < uShelterY[i]) s = 1.0; } return s; }`;
// 薄薄一層雪：朝上的面自己變白（窗台、招牌頂、欄杆）。包在任何材質外面，不會蓋掉原本的改法。網格要在世界座標裡
export function dusted<T extends MeshLambertMaterial | MeshPhongMaterial>(m: T, shelters: readonly Shelter[] = [], amount = 1): T {
  const before = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, gl) => {
    before(sh, gl);
    Object.assign(sh.uniforms, shelterUniforms(shelters));
    sh.uniforms.uDust = { value: amount };
    sh.vertexShader = `varying vec4 vDust;\n${SHELTERED}\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vDust = vec4(transformed.xz, normal.y, sheltered(transformed));');
    sh.fragmentShader = `varying vec4 vDust;\nuniform float uDust;\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 dCell = floor(vDust.xy * 22.0);
      float dn = fract(sin(dot(dCell, vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 1.0) * (0.94 + 0.06 * dn), step(0.5, smoothstep(0.45, 0.85, vDust.z) + (dn - 0.5) * 0.5) * (1.0 - vDust.w) * uDust);`);
  };
  m.customProgramCacheKey = () => `dust-${key()}`;
  return m;
}
// 冰：半透明、淡藍、很亮的反光
export function iceMaterial(kit: Kit): MeshPhongMaterial {
  return kit.keep(new MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.78, shininess: 90, specular: new Color('#ffffff'), emissive: new Color('#5f9ad8'), emissiveIntensity: 0.12, depthWrite: true }));
}

// ── 積雪的造型：一塊塊蓬鬆的雪，法線是平滑的 ──
export class Snow {
  private pos: number[] = [];
  private col: number[] = [];
  private path: number[] = [];
  private idx: number[] = [];
  private tone = new Color();
  m = new Matrix4();
  constructor(private high = '#ffffff', private low = '#c3d2ea') {}
  get empty(): boolean {
    return !this.idx.length;
  }
  at(x: number, y: number, z: number, ry = 0): this {
    this.m.makeRotationY(ry).setPosition(x, y, z);
    return this;
  }
  // k：0 靠邊（藍）、1 頂上（白）
  private vert(p: Vector3, k: number, packed = 0, c?: Color): void {
    p.applyMatrix4(this.m);
    this.pos.push(p.x, p.y, p.z);
    if (c) this.tone.copy(c); else this.tone.set(this.low).lerp(new Color(this.high), Math.min(1, Math.max(0, k)));
    this.col.push(this.tone.r, this.tone.g, this.tone.b);
    this.path.push(packed);
  }
  // nu × nv 個點的網格；flip 換正反面
  grid(nu: number, nv: number, at: (i: number, j: number) => { p: Vector3; k: number; packed?: number; c?: Color }, flip = false, loop = false): void {
    const base = this.pos.length / 3;
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const q = at(i, j); this.vert(q.p, q.k, q.packed, q.c); }
    for (let j = 0; j + 1 < nv; j += 1) for (let i = 0; i < (loop ? nu : nu - 1); i += 1) {
      const [a, b] = [base + j * nu + i, base + j * nu + ((i + 1) % nu)];
      const [c, d] = [a + nu, b + nu];
      if (flip) this.idx.push(a, b, d, a, d, c); else this.idx.push(a, d, b, a, c, d);
    }
  }
  // 一片雪：躺在 a 開始、往 u 和 v 兩個方向的面上，厚 thick，四邊圓圓地垂下來一點
  sheet(a: V3, u: V3, v: V3, thick: number, o: { lip?: number; rough?: number; seed?: number; cell?: number } = {}): void {
    const { lip = Math.min(0.07, thick * 0.45), rough = 0.35, seed = 0, cell = 0.45 } = o;
    const [U, V] = [new Vector3(...u), new Vector3(...v)];
    const [lu, lv] = [U.length(), V.length()];
    const [eu, ev] = [U.clone().divideScalar(lu), V.clone().divideScalar(lv)];
    const row = (len: number): [number, number][] => {
      const soft = Math.min(thick * 0.9, len * 0.32);
      const n = Math.max(1, Math.round((len - soft * 2) / cell));
      const head: [number, number][] = [[0.01, -0.22], [-lip, 0.12], [-lip * 0.5, 0.6], [soft * 0.45, 0.9]];
      const mid = Array.from({ length: n + 1 }, (_, i): [number, number] => [soft + ((len - soft * 2) * i) / n, 1]);
      return [...head, ...mid, ...head.map(([t, h]): [number, number] => [len - t, h]).reverse()];
    };
    const [ru, rv] = [row(lu), row(lv)];
    const o0 = new Vector3(...a);
    this.grid(ru.length, rv.length, (i, j) => {
      const [tu, hu] = ru[i]!;
      const [tv, hv] = rv[j]!;
      const h = Math.min(hu, hv);
      const p = o0.clone().addScaledVector(eu, tu).addScaledVector(ev, tv);
      const w = p.clone().applyMatrix4(this.m);
      const k = Math.max(0, h) * (1 + (noise(w.x * 1.7 + seed, w.z * 1.7 + w.y) + noise(w.x * 4 + w.y, w.z * 4 + seed) * 0.4) * rough) + Math.min(0, h);
      // 邊緣也彎彎的
      if (h < 0.7) p.addScaledVector(eu, noise(tv * 2.3 + seed, tu > lu / 2 ? 5 : 1) * lip * (hu < 0.7 ? 0.8 : 0)).addScaledVector(ev, noise(tu * 2.3 + seed, tv > lv / 2 ? 9 : 3) * lip * (hv < 0.7 ? 0.8 : 0));
      p.y += k * thick;
      return { p, k: 0.35 + h * 0.65 };
    }, eu.z * ev.x - eu.x * ev.z > 0);
  }
  // 平的雪帽：中心 (x, z)、放在 y 上，寬 w 深 d
  cap(x: number, y: number, z: number, w: number, d: number, thick: number, o: { lip?: number; rough?: number; seed?: number; cell?: number } = {}): void {
    this.sheet([x - w / 2, y, z - d / 2], [w, 0, 0], [0, 0, d], thick, o);
  }
  // 圓圓的一坨：燈籠頂、路燈、石墩、雪堆
  lump(x: number, y: number, z: number, rx: number, ry: number, rz = rx, n = 12, rough = 0.12): void {
    const rows = [[1, -0.16], [1.03, 0.08], [0.94, 0.4], [0.7, 0.75], [0.36, 0.94], [0.02, 1]] as const;
    this.grid(n, rows.length, (i, j) => {
      const a = (i / n) * Math.PI * 2;
      const [r, h] = rows[j]!;
      const p = new Vector3(x + Math.sin(a) * rx * r, y, z + Math.cos(a) * rz * r);
      const w = p.clone().applyMatrix4(this.m);
      const f = 1.15 / Math.max(0.35, Math.min(rx, rz));
      const k = 1 + noise(w.x * f + w.y, w.z * f) * rough;
      p.set(x + Math.sin(a) * rx * r * k, y + ry * h * k, z + Math.cos(a) * rz * r * k);
      return { p, k: 0.3 + h * 0.75 };
    }, true, true);
  }
  // 斜斜的樹枝、欄杆、電線上面的一條雪
  along(a: Vector3, b: Vector3, r: number, thick = r * 1.5): void {
    const dir = b.clone().sub(a).normalize();
    const side = dir.clone().cross(new Vector3(0, 1, 0));
    if (side.lengthSq() < 0.04) return;
    side.normalize();
    const n = 5;
    const seg = 4;
    this.grid(n, seg, (i, j) => {
      const t = (i / (n - 1)) * Math.PI;
      const taper = j === 0 || j === seg - 1 ? 0.35 : 1;
      const p = a.clone().lerp(b, 0.03 + (j / (seg - 1)) * 0.94).addScaledVector(side, Math.cos(t) * r * 1.02);
      p.y += r * 0.25 + Math.sin(t) * thick * taper;
      return { p, k: 0.4 + Math.sin(t) * 0.6 };
    });
  }
  // 遠處的雪山：放射狀的稜線、背光的藍影子、山腳下深色的樹林
  peak(x: number, z: number, y0: number, w: number, h: number, stretch: number, ry: number, seed: number): void {
    const [N, R] = [84, 24];
    const [snow, shade, trees] = [new Color('#ffffff'), new Color('#8298c4'), new Color('#5d7396')];
    const [co, si] = [Math.cos(ry), Math.sin(ry)];
    this.grid(N, R + 1, (i, j) => {
      const a = (i / N) * Math.PI * 2;
      const t = 1 - (j / R) ** 0.85;
      const wob = 1 + noise(Math.sin(a) * 1.6 + seed, Math.cos(a) * 1.6) * 0.3;
      const [px0, pz] = [Math.sin(a) * w * stretch * t * wob, Math.cos(a) * w * t * wob];
      const ridge = 1 - Math.abs(noise(px0 / (w * 0.3) + seed * 7, pz / (w * 0.3))) * 2;
      const fine = 1 - Math.abs(noise(px0 / (w * 0.11) + seed, pz / (w * 0.11) + 3)) * 2;
      const mid = Math.sin(Math.min(1, t * 1.05) * Math.PI) ** 0.7;
      const y = y0 + h * ((1 - t) ** 1.25 * 0.86 + mid * (ridge * 0.17 + fine * 0.06) + 0.06 * (1 - t));
      const low = Math.min(1, Math.max(0, (t - 0.55) * 4)) * (noise(px0 * 0.16, pz * 0.16 + seed) > -0.15 ? 1 : 0.25);
      const c = snow.clone().lerp(shade, Math.min(1, Math.max(0, 0.6 - ridge * 0.5 - fine * 0.5))).lerp(trees, low * 0.75);
      return { p: new Vector3(x + px0 * co + pz * si, y, z - px0 * si + pz * co), k: 1, c };
    }, true, true);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPath', new Float32BufferAttribute(this.path, 1));
    const uv: number[] = [];
    for (let i = 0; i < this.pos.length; i += 3) uv.push(this.pos[i]! * 0.6 + this.pos[i + 1]! * 0.23, this.pos[i + 2]! * 0.6 + this.pos[i + 1]! * 0.37);
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// ── 飄雪：跟著鏡頭的一大盒雪花，在顯示卡上算位置 ──
export interface Snowfall { points: Points; color: Color; set: (o: { size?: number; amount?: number; alpha?: number }) => void }
export function snowfall(kit: Kit, o: { count: number; box?: V3; fall?: number; wind?: readonly [number, number]; size?: number; shelters?: readonly Shelter[] }): Snowfall {
  const { count, box = [26, 13, 26], fall = 0.95, wind = [0.35, 0.18], size = 0.05, shelters = [] } = o;
  const r = seeded(2718);
  const g = kit.keep(new BufferGeometry());
  const seeds = Array.from({ length: count * 4 }, () => r());
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSeed', new Float32BufferAttribute(seeds, 4));
  const m = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uTime: kit.time, uBox: { value: new Vector3(...box) }, uDrift: { value: new Vector3(wind[0], -fall, wind[1]) }, uSize: { value: size }, uPx: { value: 600 }, uAmount: { value: 1 }, uAlpha: { value: 0.95 },
      uColor: { value: new Color('#ffffff') }, ...shelterUniforms(shelters),
    },
    vertexShader: `uniform float uTime, uSize, uPx, uAmount; uniform vec3 uBox, uDrift; attribute vec4 aSeed; varying float vA; ${SHELTERED}
      void main(){
        // 盒子大半在鏡頭前面
        vec3 ahead = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
        vec3 c = cameraPosition + normalize(vec3(ahead.x, 0.0001, ahead.z)) * uBox.z * 0.36;
        vec3 q = aSeed.xyz * uBox + uDrift * uTime * vec3(1.0, 0.65 + 0.7 * aSeed.w, 1.0);
        vec3 p = mod(q - c, uBox) - uBox * 0.5 + c;
        p.x += sin(uTime * (0.6 + aSeed.w) + aSeed.x * 40.0) * 0.22;
        p.z += cos(uTime * (0.5 + aSeed.w * 0.8) + aSeed.z * 40.0) * 0.18;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = -mv.z;
        vec3 e = abs(p - c) / (uBox * 0.5);
        vA = smoothstep(1.3, 3.2, d) * (1.0 - smoothstep(0.75, 1.0, max(e.x, e.z))) * (1.0 - sheltered(p)) * step(fract(aSeed.w * 7.3 + aSeed.x), uAmount);
        gl_Position = vA > 0.0 ? projectionMatrix * mv : vec4(0.0, 0.0, -2.0, 1.0);
        gl_PointSize = max(1.6, uSize * (0.6 + 0.8 * fract(aSeed.w * 13.7)) * uPx * projectionMatrix[1][1] / max(0.2, d));
      }`,
    fragmentShader: 'uniform vec3 uColor; uniform float uAlpha; varying float vA; void main(){ vec2 q = abs(gl_PointCoord - 0.5); if (q.x + q.y > 0.62) discard; gl_FragColor = vec4(uColor, vA * uAlpha); }',
  }));
  const points = new Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.onBeforeRender = (renderer) => {
    const h = (renderer.getRenderTarget()?.height ?? 600) / 2;
    if (m.uniforms.uPx!.value !== h) { m.uniforms.uPx!.value = h; m.uniformsNeedUpdate = true; }
  };
  kit.scene.add(points);
  return {
    points,
    color: m.uniforms.uColor!.value as Color,
    set(v) {
      if (v.size !== undefined) m.uniforms.uSize!.value = v.size;
      if (v.amount !== undefined) m.uniforms.uAmount!.value = v.amount;
      if (v.alpha !== undefined) m.uniforms.uAlpha!.value = v.alpha;
    },
  };
}

// ── 腳印 ──
export interface Print { x: number; z: number; heading: number }
export interface Footprints { update: (t: number, me: { x: number; z: number }) => void; color: Color }
// ground 回傳那一點的雪面高度，沒有雪（石板、街上）回 null。old 是本來就有的腳印（不會消失）
export function footprints(kit: Kit, o: { ground: (x: number, z: number) => number | null; count?: number; life?: number; old?: readonly Print[] }): Footprints {
  const { ground, count = 72, life = 55, old = [] } = o;
  const map = kit.keep(cutout(paint(16, 32, (c) => {
    // 中間凹下去的影子、右下邊緣一圈亮的
    px(c, 'rgba(255,255,255,.55)', 5, 3, 8, 14);
    px(c, 'rgba(255,255,255,.55)', 6, 20, 7, 10);
    px(c, '#46629c', 4, 3, 7, 13);
    px(c, '#46629c', 3, 5, 9, 9);
    px(c, '#46629c', 5, 20, 6, 9);
    px(c, '#46629c', 4, 21, 8, 6);
    for (const y of [6, 9, 12, 23, 26]) px(c, '#6f8cc4', 4, y, 7, 1);
  }, 1)));
  const g = kit.keep(new PlaneGeometry(0.15, 0.3));
  g.rotateX(-Math.PI / 2);
  const total = old.length + count;
  const fade = new InstancedBufferAttribute(new Float32Array(total), 1);
  fade.setUsage(DynamicDrawUsage);
  g.setAttribute('aFade', fade);
  const m = kit.keep(new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float aFade;\nvarying float vFade;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade = aFade;');
    sh.fragmentShader = `varying float vFade;\n${sh.fragmentShader}`.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vFade;');
  };
  m.customProgramCacheKey = () => 'footprint';
  const mesh = new InstancedMesh(g, m, total);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  kit.keep(mesh);
  kit.scene.add(mesh);
  const dummy = new Object3D();
  const born = new Float32Array(total).fill(-1e9);
  const put = (i: number, p: Print, strength: number): boolean => {
    const y = ground(p.x, p.z);
    if (y === null) return false;
    dummy.position.set(p.x, y + 0.014, p.z);
    dummy.rotation.set(0, -p.heading, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
    fade.setX(i, strength);
    fade.needsUpdate = true;
    return true;
  };
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < total; i += 1) mesh.setMatrixAt(i, dummy.matrix);
  dummy.scale.setScalar(1);
  old.forEach((p, i) => put(i, p, 0.34 + ((i * 7) % 5) * 0.05));
  let last: { x: number; z: number } | null = null;
  let left = 1;
  let next = 0;
  return {
    color: m.color,
    update(t, me) {
      if (!last || Math.hypot(me.x - last.x, me.z - last.z) > 1.6) last = { x: me.x, z: me.z };
      const [dx, dz] = [me.x - last.x, me.z - last.z];
      if (Math.hypot(dx, dz) > 0.4) {
        const heading = Math.atan2(dx, -dz);
        left = -left;
        const i = old.length + next;
        // 左右腳各偏一點
        if (put(i, { x: me.x + Math.cos(heading) * 0.085 * left, z: me.z + Math.sin(heading) * 0.085 * left, heading: heading + left * 0.1 }, 0.85)) { born[i] = t; next = (next + 1) % count; }
        last = { x: me.x, z: me.z };
      }
      for (let i = old.length; i < total; i += 1) {
        const age = t - born[i]!;
        if (age > life + 1) continue;
        fade.setX(i, 0.85 * Math.max(0, 1 - Math.max(0, age - life * 0.25) / (life * 0.75)));
        fade.needsUpdate = true;
      }
    },
  };
}

// ── 熱氣：鍋子、拉麵碗、人孔蓋 ──
export interface SteamSpot { x: number; y: number; z: number; size?: number; rise?: number; spread?: number }
export interface Steam { update: (t: number, me: { x: number; z: number }, camera: PerspectiveCamera) => void; material: MeshBasicMaterial }
export function steam(kit: Kit, spots: readonly SteamSpot[], puffs = 7, near = 24): Steam {
  const map = kit.keep(cutout(paint(20, 20, (c) => {
    for (let y = 0; y < 20; y += 1) for (let x = 0; x < 20; x += 1) {
      const d = Math.min(1, Math.hypot(x - 9.5, y - 9.5) / 10);
      const a = Math.round((1 - d * d * (3 - 2 * d)) * 9) / 9;
      c.fillStyle = `rgba(255,255,255,${(a * 0.72).toFixed(2)})`;
      c.fillRect(x, y, 1, 1);
    }
  }, 1)));
  const material = kit.keep(new MeshBasicMaterial({ map, transparent: true, opacity: 0.4, depthWrite: false, side: DoubleSide }));
  const mesh = new InstancedMesh(kit.keep(new PlaneGeometry(1, 1)), material, spots.length * puffs);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  kit.keep(mesh);
  kit.scene.add(mesh);
  const dummy = new Object3D();
  return {
    material,
    update(t, me, camera) {
      let n = 0;
      spots.forEach((q, i) => {
        if (Math.hypot(q.x - me.x, q.z - me.z) > near) return;
        const { size = 0.32, rise = 1.1, spread = 0.14 } = q;
        for (let k = 0; k < puffs; k += 1) {
          const u = (t * (0.24 + (i % 3) * 0.03) + k / puffs + i * 0.137) % 1;
          dummy.position.set(q.x + Math.sin(t * 0.7 + k * 2.1 + i + u * 3) * spread * (0.3 + u), q.y + u * rise, q.z + Math.cos(t * 0.55 + k * 1.7 + i) * spread * (0.3 + u));
          const d = dummy.position.distanceTo(camera.position);
          if (d < 1.1) continue;
          dummy.quaternion.copy(camera.quaternion);
          dummy.scale.setScalar(size * Math.sin(Math.min(1, u * 1.1 + 0.05) * Math.PI) ** 0.6 * (0.45 + u * 1.2) * Math.min(1, (d - 1.1) / 1.2) + 0.0001);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          n += 1;
        }
      });
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
