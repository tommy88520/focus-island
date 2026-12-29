// 立體實景共用的蒸汽龐克零件：黃銅／紅銅／鐵的顏色和會反光的材質、咬著轉的齒輪組、帶鉚釘的鐵板、管線、鐵架、壓力表、鍋爐、煤氣燈。造型都是原創的。
// 造型畫在 books.ts 的 Form 裡（一種材質一塊），畫的時候都用 Form 現在的位置 m；齒輪組自己一批 InstancedMesh：
//   const g = gearTrains(kit, metal, [{ x, y, z, ry, m: 0.12, speed: 0.3, list: [{ n: 16, tone: BRASS }, { n: 10, tone: COPPER, from: 0, dir: 0.4 }] }]); update 裡 g.update(t)
import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, type Material, type Texture, type WebGLProgramParametersWithUniforms } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { V3 } from './books';
import type { Form } from './books';
import type { Lamp } from './build';
import type { Kit } from './engine';
import { paint, pick, tile } from './textures';

// 跟 2D 的飛空港同一組顏色
export interface Tone { hi: string; light: string; base: string; dark: string; deep: string }
export const BRASS: Tone = { hi: '#fff0b8', light: '#f0ca6e', base: '#cf9a40', dark: '#94632c', deep: '#5e3c22' };
export const COPPER: Tone = { hi: '#ffc39c', light: '#e39368', base: '#c0694a', dark: '#853f35', deep: '#552a2b' };
export const VERDI: Tone = { hi: '#c4ead2', light: '#8accb6', base: '#5ba697', dark: '#387a76', deep: '#24545a' };
export const IRON: Tone = { hi: '#a4b2c4', light: '#76859c', base: '#546178', dark: '#3b455c', deep: '#272e42' };

// ── 貼圖（接近白色，顏色用頂點色）──
// 磨過的金屬：橫的細刮痕、幾塊斑
export const metalTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#f2efea', 0, 0, 64, 64);
  for (let i = 0; i < 260; i += 1) px(c, pick(['#e2ddd6', '#ffffff', '#d8d2ca', '#f8f6f2'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 3 + Math.floor(r() * 12), 1);
  for (let i = 0; i < 9; i += 1) { const [x, y] = [r() * 60, r() * 60]; for (let k = 0; k < 14; k += 1) px(c, '#d2cbc2', Math.floor(x + (r() + r()) * 5) % 64, Math.floor(y + (r() + r()) * 4) % 64, 2, 1); }
}, 401));
// 鐵板：一塊一公尺（64 點），四邊一排鉚釘、接縫
export const plateTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#e4e2e0', 0, 0, 128, 128);
  for (let i = 0; i < 700; i += 1) px(c, pick(['#d6d3d0', '#f2f0ee', '#dcd9d6', '#cac6c2'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 2 + Math.floor(r() * 9), 1);
  for (let j = 0; j < 2; j += 1) for (let i = 0; i < 2; i += 1) {
    const [x, y] = [i * 64, j * 64];
    const k = r();
    px(c, k < 0.5 ? 'rgba(90,80,90,0.10)' : 'rgba(255,250,240,0.16)', x, y, 64, 64);
    px(c, '#7d7a7c', x, y, 64, 2); px(c, '#7d7a7c', x, y, 2, 64);
    px(c, '#ffffff', x + 2, y + 2, 62, 1); px(c, '#ffffff', x + 2, y + 2, 1, 62);
    for (let q = 7; q < 64; q += 10) for (const [a, b] of [[q, 6], [q, 57], [6, q], [57, q]] as const) { px(c, '#8d898a', x + a, y + b, 3, 3); px(c, '#ffffff', x + a, y + b, 2, 1); px(c, '#c9c5c2', x + a, y + b + 1, 2, 1); }
  }
}, 402));

// ── 會反光的金屬：看得到一條亮亮的天空、太陽一點反光，底下暗。包在任何 MeshLambertMaterial 外面 ──
export interface Shine { sky: { value: Color }; sun: { value: Vector3 }; glint: { value: Color } }
export const shine = (sun: readonly [number, number, number]): Shine => ({ sky: { value: new Color('#ffe2b4') }, sun: { value: new Vector3(...sun).normalize() }, glint: { value: new Color('#fff0cc') } });
// 在原本的改法後面再加一段（seeThrough 之類的不會被蓋掉）
export function also<T extends Material>(m: T, key: string, extra: (sh: WebGLProgramParametersWithUniforms) => void): T {
  const old = m.onBeforeCompile.bind(m);
  const name = m.customProgramCacheKey.bind(m);
  const was = name();
  m.onBeforeCompile = (sh, renderer) => { old(sh, renderer); extra(sh); };
  m.customProgramCacheKey = () => `${was}+${key}`;
  return m;
}
export function shiny<T extends Material>(m: T, s: Shine, k = 1): T {
  return also(m, `brass-${k}`, (sh) => {
    Object.assign(sh.uniforms, { bSky: s.sky, bSun: s.sun, bGlint: s.glint });
    sh.fragmentShader = `uniform vec3 bSky, bSun, bGlint;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `{
        vec3 bn = normalize(vNormal); vec3 bv = normalize(vViewPosition);
        vec3 br = inverseTransformDirection(reflect(-bv, bn), viewMatrix);
        float by = br.y + .05 * sin(br.x * 9.) * cos(br.z * 7.);
        float band = smoothstep(-.02, .1, by) * (1. - smoothstep(.22, .6, by)) + .35 * smoothstep(.72, .95, by);
        outgoingLight *= 1. - .3 * smoothstep(.0, -.35, by);
        outgoingLight += diffuseColor.rgb * (bSky * band * .55 + bGlint * pow(max(0., dot(br, bSun)), 18.) * 1.3) * ${k.toFixed(2)};
      }
      #include <opaque_fragment>`);
  });
}

// ── 齒輪 ──
// 一個齒輪的網格：模數 1（半徑 n / 2）、厚 1，正面朝 +z、第 0 齒朝 +x。spokes 0 是實心的
export function gearGeometry(n: number, spokes = n < 11 ? 0 : n < 18 ? 5 : 6): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const quad = (p: readonly [V3, V3, V3, V3], nn: V3, k: number) => {
    const b = pos.length / 3;
    for (const v of p) { pos.push(...v); nor.push(...nn); col.push(k, k, k); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const [R, rim] = [n / 2, spokes ? n / 2 - 1.25 - Math.max(1.1, n * 0.07) : 0];
  const [root, tip] = [R - 1.15, R + 0.95];
  const at = (a: number, r: number, z: number): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
  const side = (a: V3, b: V3, k: number, inward = false) => {
    // 從 a 到 b 是逆時針：外側的面
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const q: [V3, V3, V3, V3] = [[a[0], a[1], -0.5], [b[0], b[1], -0.5], [b[0], b[1], 0.5], [a[0], a[1], 0.5]];
    if (inward) quad([q[1], q[0], q[3], q[2]], [-dy / l, dx / l, 0], k); else quad(q, [dy / l, -dx / l, 0], k);
  };
  const flat = (p: readonly [V3, V3, V3, V3], k: number) => {
    const up = (z: number) => p.map(([x, y]): V3 => [x, y, z]) as [V3, V3, V3, V3];
    quad(up(0.5), [0, 0, 1], k);
    const [a, b, c, d] = up(-0.5);
    quad([b, a, d, c], [0, 0, -1], k * 0.9);
  };
  const step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i += 1) {
    const c = i * step;
    // 齒根、齒頂、齒頂、齒根、下一齒的齒根
    const ring: [number, number][] = [[c - step * 0.29, root], [c - step * 0.15, tip], [c + step * 0.15, tip], [c + step * 0.29, root], [c + step * 0.71, root]];
    for (let k = 0; k < 4; k += 1) {
      const [[a0, r0], [a1, r1]] = [ring[k]!, ring[k + 1]!];
      side(at(a0, r0, 0), at(a1, r1, 0), k === 1 ? 1 : 0.86);
      flat([at(a0, rim, 0), at(a0, r0, 0), at(a1, r1, 0), at(a1, rim, 0)], 1);
      if (rim && k !== 1) side(at(a0, rim, 0), at(a1, rim, 0), 0.7, true);
    }
    if (rim) side(at(ring[1]![0], rim, 0), at(ring[2]![0], rim, 0), 0.7, true);
  }
  const hub = Math.max(1.1, n * 0.13);
  if (spokes) for (let i = 0; i < spokes; i += 1) {
    // 輻條：靠中間寬、靠外面窄，薄一點
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = (u: number, v: number, z: number): V3 => [c * u - s * v, s * u + c * v, z];
    const [w0, w1, z] = [hub * 0.55, hub * 0.32, 0.3];
    quad([p(hub * 0.8, -w0, z), p(rim, -w1, z), p(rim, w1, z), p(hub * 0.8, w0, z)], [0, 0, 1], 0.95);
    quad([p(hub * 0.8, w0, -z), p(rim, w1, -z), p(rim, -w1, -z), p(hub * 0.8, -w0, -z)], [0, 0, -1], 0.86);
    quad([p(hub * 0.8, -w0, -z), p(rim, -w1, -z), p(rim, -w1, z), p(hub * 0.8, -w0, z)], [s, -c, 0], 0.76);
    quad([p(rim, w1, -z), p(hub * 0.8, w0, -z), p(hub * 0.8, w0, z), p(rim, w1, z)], [-s, c, 0], 0.76);
  }
  // 軸心凸出來一截
  const H = 12;
  for (let i = 0; i < H; i += 1) {
    const [a, b] = [(i / H) * Math.PI * 2, ((i + 1) / H) * Math.PI * 2];
    const m = (a + b) / 2;
    const ring = (r: number, z0: number, z1: number, k: number) => quad([at(a, r, z0), at(b, r, z0), at(b, r, z1), at(a, r, z1)], [Math.cos(m), Math.sin(m), 0], k);
    ring(hub, -0.85, 0.85, 0.82);
    quad([at(a, 0, 0.85), at(a, hub, 0.85), at(b, hub, 0.85), at(b, 0, 0.85)], [0, 0, 1], 1.08);
    quad([at(b, 0, -0.85), at(b, hub, -0.85), at(a, hub, -0.85), at(a, 0, -0.85)], [0, 0, -1], 0.9);
    ring(hub * 0.42, 0.85, 1.35, 0.7);
    quad([at(a, 0, 1.35), at(a, hub * 0.42, 1.35), at(b, hub * 0.42, 1.35), at(b, 0, 1.35)], [0, 0, 1], 0.72);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new Float32BufferAttribute(pos.flatMap((v, i) => (i % 3 === 2 ? [] : [v * 0.12])), 2));
  g.setIndex(idx);
  return g;
}
export interface GearSpec {
  n: number; tone: Tone;
  // 咬著第幾個、在它的哪個方向（弧度，0 是右邊、逆時針）；沒有 from 的自己轉
  from?: number; dir?: number;
  // 往前移多少、多厚（公尺）
  dz?: number; thick?: number;
}
export interface GearTrain {
  // 第 0 個齒輪的中心、正面朝哪（0 朝 +z）
  x: number; y: number; z: number; ry?: number;
  // 平躺的（像桌面）
  flat?: boolean;
  // 模數：一齒的大小（公尺），半徑是 m × n / 2；第 0 個一秒轉幾弧度
  m: number; speed: number; list: readonly GearSpec[];
}
export function gearTrains(kit: Kit, material: Material, trains: readonly GearTrain[]) {
  const groups = new Map<number, { base: Matrix4; ratio: number; zero: number; speed: number; tone: Tone }[]>();
  const radii: { x: number; y: number; z: number; r: number }[] = [];
  for (const t of trains) {
    const frame = new Matrix4().makeRotationY(t.ry ?? 0).setPosition(t.x, t.y, t.z);
    if (t.flat) frame.multiply(new Matrix4().makeRotationX(-Math.PI / 2));
    const done: { x: number; y: number; ratio: number; zero: number; n: number }[] = [];
    for (const g of t.list) {
      const p = g.from === undefined ? null : done[g.from]!;
      const dir = g.dir ?? 0;
      const d = p ? (t.m * (p.n + g.n)) / 2 : 0;
      const at = p
        ? { x: p.x + Math.cos(dir) * d, y: p.y + Math.sin(dir) * d, ratio: (-p.ratio * p.n) / g.n, zero: dir + Math.PI - Math.PI / g.n + (p.n / g.n) * (dir - p.zero), n: g.n }
        : { x: 0, y: 0, ratio: 1, zero: 0, n: g.n };
      done.push(at);
      const thick = g.thick ?? t.m * 1.5;
      const base = frame.clone().multiply(new Matrix4().makeTranslation(at.x, at.y, g.dz ?? 0)).multiply(new Matrix4().makeScale(t.m, t.m, thick));
      const list = groups.get(g.n) ?? [];
      list.push({ base, ratio: at.ratio, zero: at.zero, speed: t.speed, tone: g.tone });
      groups.set(g.n, list);
      const c = new Vector3().setFromMatrixPosition(base);
      radii.push({ x: c.x, y: c.y, z: c.z, r: (t.m * g.n) / 2 });
    }
  }
  const [q, rot, m4, one, none] = [new Quaternion(), new Matrix4(), new Matrix4(), new Vector3(1, 1, 1), new Vector3()];
  const axis = new Vector3(0, 0, 1);
  const c = new Color();
  const sets = [...groups].map(([n, list]) => {
    const mesh = new InstancedMesh(kit.keep(gearGeometry(n)), material, list.length);
    mesh.userData.moves = true;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    list.forEach((g, i) => { mesh.setColorAt(i, c.set(g.tone.base).lerp(new Color(g.tone.light), 0.45)); mesh.setMatrixAt(i, g.base); });
    mesh.computeBoundingSphere();
    kit.scene.add(mesh);
    kit.keep(mesh);
    return { mesh, list };
  });
  return {
    radii,
    update(t: number) {
      for (const { mesh, list } of sets) {
        list.forEach((g, i) => {
          rot.compose(none, q.setFromAxisAngle(axis, g.zero + g.ratio * g.speed * t), one);
          mesh.setMatrixAt(i, m4.copy(g.base).multiply(rot));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ── 管線：一段段直的，轉角一顆球、兩頭和中間有法蘭 ──
export function pipe(f: Form, pts: readonly V3[], r: number, tone: Tone, o: { n?: number; every?: number } = {}): void {
  const n = o.n ?? 8;
  for (let i = 1; i < pts.length; i += 1) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d);
    f.rod(a, b, r, tone.base, n);
    if (i < pts.length - 1) f.ball(b, r * 1.12, tone.light, n);
    const every = o.every ?? 2.6;
    const k = Math.max(1, Math.round(len / every));
    for (let j = 0; j <= k; j += 1) {
      const u = Math.min(len - 0.05, Math.max(0.05, (j / k) * len)) / len;
      const w = 0.045 / len;
      const p = (q: number): V3 => [a[0] + d[0] * q, a[1] + d[1] * q, a[2] + d[2] * q];
      f.rod(p(u - w), p(u + w), r * 1.42, BRASS.base, n);
    }
  }
}
// 一格鐵架：四個角 a、b（上弦）和往下 depth 的下弦，中間打叉
export function truss(f: Form, a: V3, b: V3, depth: number, bays: number, tone: Tone, r = 0.07): void {
  const p = (k: number, low: boolean): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - (low ? depth : 0), a[2] + (b[2] - a[2]) * k];
  f.rod(p(0, false), p(1, false), r * 1.3, tone.base, 4);
  f.rod(p(0, true), p(1, true), r * 1.3, tone.base, 4);
  for (let i = 0; i <= bays; i += 1) {
    f.rod(p(i / bays, true), p(i / bays, false), r, tone.light, 4);
    if (i === bays) break;
    f.rod(p(i / bays, true), p((i + 1) / bays, false), r * 0.8, tone.dark, 4);
    f.rod(p((i + 1) / bays, true), p(i / bays, false), r * 0.8, tone.dark, 4);
  }
}
// 壓力表：正面朝 +z，針另外會動的話把 needle 關掉
export function gauge(metal: Form, face: Form, x: number, y: number, z: number, r: number, turn = -0.6): void {
  const old = metal.m.clone();
  const at = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2));
  metal.m.multiply(at); face.m.copy(metal.m);
  metal.cyl(0, 0, 0, r, r, 0.07, 18, BRASS.base, 1);
  metal.disc(0, 0.07, 0, r, 18, BRASS.light, { r0: r * 0.8 });
  face.disc(0, 0.055, 0, r * 0.82, 18, '#fffaea');
  metal.m.copy(old); face.m.copy(old);
  for (let i = 0; i < 9; i += 1) { const a = -0.7 + (i / 8) * 4.5; face.box(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, z + 0.06, r * 0.07, r * 0.07, 0.01, { color: i > 6 ? '#b9443f' : '#3b455c' }); }
  face.rod([x - Math.cos(turn) * r * 0.16, y - Math.sin(turn) * r * 0.16, z + 0.075], [x + Math.cos(turn) * r * 0.6, y + Math.sin(turn) * r * 0.6, z + 0.075], r * 0.045, '#b9443f', 4);
}
// 手輪（閥門）：正面朝 +z
export function valve(f: Form, x: number, y: number, z: number, r: number, color: string): void {
  f.tube((k) => [x + Math.cos(k * Math.PI * 2) * r, y + Math.sin(k * Math.PI * 2) * r, z], r * 0.13, color, 16, 5);
  for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI * 2; f.rod([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], r * 0.08, color, 4); }
  f.rod([x, y, z - r * 0.7], [x, y, z + r * 0.15], r * 0.16, BRASS.light, 6);
}
// 立著的鍋爐：銅的圓筒、三道黃銅箍、圓頂；站在 m 的原點，火門朝 +z（火自己另外畫）。回傳圓頂的高度
export function boiler(metal: Form, plate: Form, r: number, h: number, tone: Tone = COPPER): number {
  const n = 22;
  metal.cyl(0, 0, 0, r * 1.14, r * 1.14, 0.22, n, IRON.dark, 0.8, IRON.base);
  plate.cyl(0, 0.22, 0, r, r, h, n, tone.light, 0.72);
  metal.lathe(0, 0, [[r, 0.22 + h], [r * 0.94, 0.22 + h + r * 0.26], [r * 0.7, 0.22 + h + r * 0.46], [r * 0.3, 0.22 + h + r * 0.56], [0.001, 0.22 + h + r * 0.58]], n, tone.base);
  for (const k of [0.06, 0.5, 0.94]) metal.cyl(0, 0.22 + h * k - 0.09, 0, r * 1.035, r * 1.035, 0.18, n, BRASS.base, 0.95, BRASS.light);
  for (const k of [0.06, 0.5, 0.94]) for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2; metal.ball([Math.sin(a) * r * 1.04, 0.22 + h * k, Math.cos(a) * r * 1.04], 0.035, BRASS.light, 5); }
  return 0.22 + h + r * 0.58;
}
// 火門：鐵框、格柵，火光畫在 fire 裡（發光的材質）。圓心在 (0, y, z)，朝 +z
export function fireDoor(metal: Form, fire: Form, y: number, z: number, r: number): void {
  const ring = (q: number, w: number, zz: number, color: string) => metal.tube((k) => [Math.cos(k * Math.PI * 2) * q, y + Math.sin(k * Math.PI * 2) * q, zz], w, color, 20, 5);
  ring(r, r * 0.17, z, IRON.dark);
  ring(r * 1.16, r * 0.07, z - 0.02, BRASS.base);
  const old = fire.m.clone();
  fire.m.multiply(new Matrix4().makeTranslation(0, y, z - 0.03)).multiply(new Matrix4().makeRotationX(Math.PI / 2));
  fire.disc(0, 0, 0, r, 16, '#ff8a3a');
  fire.disc(0, 0.01, r * 0.2, r * 0.62, 12, '#ffcf6a');
  fire.m.copy(old);
  for (const dx of [-0.5, 0, 0.5]) metal.rod([dx * r, y - r * 0.85, z + 0.04], [dx * r, y + r * 0.85, z + 0.04], r * 0.07, IRON.deep, 4);
}

// ── 煤氣燈：鐵柱、黃銅圈、四面玻璃的燈罩。站在 m 的原點；k 放大幾倍 ──
export function gasLamp(metal: Form, lamp: Form, lampsAt: Lamp[] | null, k = 1, r = 1): void {
  metal.cyl(0, 0, 0, 0.2 * k, 0.17 * k, 0.16 * k, 8, IRON.dark, 0.7, IRON.base);
  metal.cyl(0, 0.16 * k, 0, 0.12 * k, 0.07 * k, 0.4 * k, 8, IRON.base, 0.85);
  metal.cyl(0, 0.5 * k, 0, 0.055 * k, 0.045 * k, 1.75 * k, 7, IRON.base);
  for (const y of [0.52, 1.3, 2.1]) metal.cyl(0, y * k, 0, 0.09 * k, 0.09 * k, 0.07 * k, 8, BRASS.base, 0.9, BRASS.light);
  metal.rod([-0.27 * k, 2.04 * k, 0], [0.27 * k, 2.04 * k, 0], 0.022 * k, BRASS.dark, 5);
  for (const s of [-1, 1]) metal.ball([s * 0.27 * k, 2.04 * k, 0], 0.04 * k, BRASS.light, 6);
  lampHead(metal, lamp, 2.24 * k, k);
  if (lampsAt) { const p = new Vector3(0, 2.45 * k, 0).applyMatrix4(metal.m); lampsAt.push({ x: p.x, y: p.y, z: p.z, r }); }
}
// 燈罩：底在 y
export function lampHead(metal: Form, lamp: Form, y: number, k = 1): void {
  metal.cyl(0, y, 0, 0.14 * k, 0.16 * k, 0.06 * k, 4, BRASS.base, 0.8, BRASS.light);
  lamp.lathe(0, 0, [[0.12 * k, y + 0.06 * k], [0.185 * k, y + 0.42 * k]], 4, '#ffffff', { flat: true });
  for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI * 2; metal.rod([Math.sin(a) * 0.13 * k, y + 0.05 * k, Math.cos(a) * 0.13 * k], [Math.sin(a) * 0.2 * k, y + 0.43 * k, Math.cos(a) * 0.2 * k], 0.016 * k, BRASS.dark, 4); }
  metal.lathe(0, 0, [[0.25 * k, y + 0.42 * k], [0.2 * k, y + 0.47 * k], [0.07 * k, y + 0.6 * k], [0.05 * k, y + 0.66 * k], [0.001, y + 0.68 * k]], 4, BRASS.base, { flat: true });
  metal.disc(0, y + 0.42 * k, 0, 0.25 * k, 4, BRASS.dark, { down: true });
  metal.ball([0, y + 0.71 * k, 0], 0.045 * k, BRASS.hi, 6);
}
