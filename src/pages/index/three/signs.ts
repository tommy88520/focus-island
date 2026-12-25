// 立體實景共用的大招牌：會動的螃蟹（腳一開一合、鉗子夾）、章魚（觸手捲）、龍（頭擺、嘴巴開合）、大阪燒（柴魚片飄、鏟子翻），還有霓虹字、會跑的燈管。造型都是原創的。
// 用法：const crab = crabSign(kit, [{ x, y, z, ry, k }])；update 裡 crab.update(t)、換日夜 crab.setNight(v)。
// (x, y, z) 是招牌正中間貼牆的那一點，ry 是正面朝哪（0 朝 +z），k 是放大幾倍。k = 1 的時候螃蟹寬 6.2 高 4.8、章魚寬 5.2 高 4.6、龍寬 6.4 高 4.4、大阪燒直徑 4.4。
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial, Object3D, Vector3, type Mesh, type MeshLambertMaterial, type Texture,
} from 'three';
import type { Kit } from './engine';
import { Geo } from './geo';
import { cutout, paint, tile } from './textures';

type V3 = readonly [number, number, number];
type UV = [number, number][];
export interface SignSpot { x: number; y: number; z: number; ry?: number; k?: number }

// ═══════════════ 會動的造型：全部用「一根管子」組成，每幀重算中心線 ═══════════════
// rings 幾圈、sides 幾邊；line 把每一圈的中心填進 p；r 半徑、flat 前後壓扁多少；a 是繞一圈的位置（0 朝外、0.25 朝下或右）
interface Tube {
  rings: number;
  sides: number;
  line: (t: number, p: Vector3[]) => void;
  r: (u: number, t: number) => number;
  flat?: number;
  color: (u: number, a: number, ring: number, side: number) => string;
  // 「朝外」是哪邊（預設 +z）；管子不能跟它平行
  out?: V3;
}
class Puppet {
  private tubes: Tube[] = [];
  private rows: Vector3[][] = [];
  private pos = new Float32Array(0);
  private nor = new Float32Array(0);
  geometry = new BufferGeometry();

  add(tube: Tube): Vector3[] {
    const row = Array.from({ length: tube.rings }, () => new Vector3());
    this.tubes.push(tube);
    this.rows.push(row);
    return row;
  }
  // 橢圓球：中心會動
  ball(at: (t: number, o: Vector3) => void, rx: number, ry: number, rz: number, color: Tube['color'] | string, o: { n?: number; m?: number; squash?: (t: number) => number } = {}): void {
    const n = o.n ?? 8;
    const c = new Vector3();
    this.add({
      rings: n, sides: o.m ?? 12, flat: rz / rx,
      line: (t, p) => { at(t, c); const q = o.squash?.(t) ?? 1; p.forEach((v, i) => v.set(c.x, c.y - Math.cos((i / (n - 1)) * Math.PI) * ry * q, c.z)); },
      r: (u) => Math.sin(u * Math.PI) * rx,
      color: typeof color === 'string' ? () => color : color,
    });
  }
  build(): BufferGeometry {
    const idx: number[] = [];
    const col: number[] = [];
    const c = new Color();
    let base = 0;
    for (const { rings, sides, color } of this.tubes) {
      for (let i = 0; i < rings; i += 1) for (let j = 0; j < sides; j += 1) {
        c.set(color(i / (rings - 1), j / sides, i, j));
        col.push(c.r, c.g, c.b);
        if (i === rings - 1) continue;
        const [a, b] = [base + i * sides + j, base + i * sides + ((j + 1) % sides)];
        idx.push(a, b, b + sides, a, b + sides, a + sides);
      }
      base += rings * sides;
    }
    this.pos = new Float32Array(base * 3);
    this.nor = new Float32Array(base * 3);
    const g = this.geometry;
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(this.nor, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    this.pose(0);
    return g;
  }
  pose(t: number): void {
    const [T, S, N, R] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    let k = 0;
    this.tubes.forEach((tube, n) => {
      const { rings, sides, flat = 1 } = tube;
      const row = this.rows[n]!;
      tube.line(t, row);
      R.set(...(tube.out ?? [0, 0, 1]));
      for (let i = 0; i < rings; i += 1) {
        const [a, b] = [row[Math.max(0, i - 1)]!, row[Math.min(rings - 1, i + 1)]!];
        const [ua, ub] = [Math.max(0, i - 1) / (rings - 1), Math.min(rings - 1, i + 1) / (rings - 1)];
        T.copy(b).sub(a);
        const ds = T.length() || 1e-4;
        T.divideScalar(ds);
        S.crossVectors(T, R);
        if (S.lengthSq() < 1e-5) S.set(1, 0, 0);
        S.normalize();
        N.crossVectors(S, T);
        const r = Math.max(0, tube.r(i / (rings - 1), t));
        const dr = tube.r(ub, t) - tube.r(ua, t);
        const c = row[i]!;
        for (let j = 0; j < sides; j += 1) {
          const q = (j / sides) * Math.PI * 2;
          const [cs, sn] = [Math.cos(q), Math.sin(q)];
          this.pos[k] = c.x + (N.x * cs * flat + S.x * sn) * r;
          this.pos[k + 1] = c.y + (N.y * cs * flat + S.y * sn) * r;
          this.pos[k + 2] = c.z + (N.z * cs * flat + S.z * sn) * r;
          const [x, y, z] = [(N.x * (cs / flat) + S.x * sn) * ds - T.x * dr, (N.y * (cs / flat) + S.y * sn) * ds - T.y * dr, (N.z * (cs / flat) + S.z * sn) * ds - T.z * dr];
          const l = Math.hypot(x, y, z) || 1;
          this.nor[k] = x / l;
          this.nor[k + 1] = y / l;
          this.nor[k + 2] = z / l;
          k += 3;
        }
      }
    });
    if (this.geometry.attributes.position) this.geometry.attributes.position.needsUpdate = true;
    if (this.geometry.attributes.normal) this.geometry.attributes.normal.needsUpdate = true;
  }
}

export interface MovingSign {
  mesh: InstancedMesh;
  update: (t: number) => void;
  // 晚上打燈：自己亮多少（預設 0.42）
  setNight: (night: boolean, glow?: number) => void;
}
// 頂點色自己亮一點（晚上有燈打在招牌上）
function lit(m: MeshLambertMaterial, glow: { value: number }): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uLit = glow;
    sh.fragmentShader = `uniform float uLit;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLit;');
  };
  m.customProgramCacheKey = () => `${key}-lit`;
  return m;
}
function show(kit: Kit, puppet: Puppet, spots: readonly SignSpot[]): MovingSign {
  const { keep, building, scene } = kit;
  const glow = { value: 0.06 };
  const mesh = keep(new InstancedMesh(keep(puppet.build()), lit(building(null), glow), spots.length));
  const o = new Object3D();
  spots.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.ry ?? 0, 0); o.scale.setScalar(s.k ?? 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.userData.moves = true;
  scene.add(mesh);
  return { mesh, update: (t) => { if (mesh.visible) puppet.pose(t); }, setNight: (v, k = 0.42) => { glow.value = v ? k : 0.06; } };
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const wave = (t: number) => 0.5 + 0.5 * Math.sin(t);
const sphereR = (u: number) => Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);

// ═══════════════ 螃蟹 ═══════════════
export function crabSign(kit: Kit, spots: readonly SignSpot[]): MovingSign {
  const p = new Puppet();
  const bob = (t: number) => Math.sin(t * 1.6) * 0.05;
  const [RED, HI, DEEP, PALE, CREAM] = ['#dc3626', '#f2553c', '#b3261b', '#ff9a72', '#ffe6cc'];
  // 身體：上面亮、邊緣一圈奶油色的點，肚子淺色
  p.ball((t, o) => o.set(0, bob(t), 0.75), 1.42, 0.86, 0.62, (u, _, i, j) => (u < 0.2 ? PALE : u > 0.78 ? HI : u > 0.55 && (i * 5 + j * 3) % 7 === 0 ? PALE : u < 0.34 ? DEEP : RED), { n: 13, m: 24 });
  for (let i = 0; i < 7; i += 1) { const a = Math.PI * (0.2 + (i / 6) * 0.6); p.ball((t, o) => o.set(Math.cos(a) * 1.24, Math.sin(a) * 0.76 + bob(t), 0.86), 0.12, 0.13, 0.12, i % 2 ? CREAM : HI, { n: 6, m: 8 }); }
  // 眼睛：兩根柄左右晃
  for (const s of [-1, 1]) {
    const top = (t: number, o: Vector3) => o.set(s * 0.52 + Math.sin(t * 1.3 + s) * 0.05, 1.32 + bob(t) + Math.sin(t * 2.1 + s) * 0.03, 1.02);
    p.add({ rings: 5, sides: 8, line: (t, q) => { top(t, q[4]!); q.forEach((v, i) => v.set(mix(s * 0.42, q[4]!.x, i / 4), mix(0.6, q[4]!.y, i / 4), 0.95)); }, r: () => 0.1, color: (_, __, i) => (i % 2 ? HI : RED) });
    p.ball((t, o) => top(t, o), 0.27, 0.28, 0.26, '#fffdf6', { n: 9, m: 14 });
    p.ball((t, o) => { top(t, o); o.x += Math.sin(t * 0.8) * 0.07; o.y -= 0.03; o.z += 0.19; }, 0.13, 0.15, 0.09, '#17141c', { n: 7, m: 10 });
    p.ball((t, o) => { top(t, o); o.x += Math.sin(t * 0.8) * 0.07 + 0.05; o.y += 0.05; o.z += 0.27; }, 0.04, 0.045, 0.03, '#ffffff', { n: 5, m: 6 });
    // 臉頰
    p.ball((t, o) => o.set(s * 0.72, -0.06 + bob(t), 1.27), 0.17, 0.1, 0.05, '#ff8f86', { n: 6, m: 10 });
  }
  // 笑
  p.add({ rings: 9, sides: 6, line: (t, q) => q.forEach((v, i) => { const x = (i / 8 - 0.5) * 0.76; v.set(x, -0.2 + x * x * 0.95 + bob(t), 1.37 - x * x * 0.3); }), r: (u) => 0.045 * Math.min(1, sphereR(u) * 3), color: () => '#4a1410' });
  // 八隻腳：一開一合，三節
  for (const s of [-1, 1]) for (let k = 0; k < 4; k += 1) {
    const len = [1, 1.08, 1.02, 0.86][k]!;
    p.add({
      rings: 13, sides: 8,
      line: (t, q) => {
        const open = wave(t * 1.9 + k * 0.7 + (s > 0 ? 0 : 0.5));
        const a = [0.62 - k * 0.42 + open * 0.3, -0.18 - k * 0.32 - open * 0.12, -1.02 - k * 0.14 - open * 0.42];
        const l = [0.92 * len, 0.8 * len, 0.86 * len];
        let [x, y] = [1.02 - k * 0.09, -0.06 - k * 0.2 + bob(t)];
        q[0]!.set(x * s, y, 0.62);
        for (let i = 1; i < 13; i += 1) { const b = Math.floor((i - 1) / 4); x += (Math.cos(a[b]!) * l[b]!) / 4; y += (Math.sin(a[b]!) * l[b]!) / 4; q[i]!.set(x * s, y, 0.62 + Math.sin((i / 12) * Math.PI) * 0.34); }
      },
      r: (u) => (u > 0.68 ? 0.155 * (1 - (u - 0.68) / 0.33) + 0.012 : 0.2 - u * 0.07 + (Math.abs(u - 0.333) < 0.05 || Math.abs(u - 0.667) < 0.05 ? 0.045 : 0)),
      color: (u, a, i) => (u > 0.9 ? CREAM : i % 4 === 0 ? DEEP : a < 0.3 || a > 0.8 ? HI : RED),
    });
  }
  // 兩隻大鉗子：手臂舉高，鉗子開合
  for (const s of [-1, 1]) {
    const wrist = (t: number, o: Vector3) => o.set(s * (2.02 + Math.sin(t * 1.1 + s) * 0.1), 1.02 + Math.sin(t * 1.4 + s * 1.2) * 0.16, 1.02);
    const w = new Vector3();
    p.add({ rings: 9, sides: 9, line: (t, q) => { wrist(t, w); q.forEach((v, i) => { const u = i / 8; v.set(mix(mix(s * 0.98, s * 2.05, u), mix(s * 2.05, w.x, u), u), mix(mix(0.22, 0.12, u), mix(0.12, w.y, u), u) + bob(t) * (1 - u), mix(0.8, 1.02, u)); }); }, r: (u) => 0.21 + Math.sin(u * 9) * 0.03, color: (_, a, i) => (i % 4 === 0 ? DEEP : a < 0.3 || a > 0.8 ? HI : RED) });
    p.ball((t, o) => { wrist(t, o); o.y += 0.3; o.x -= s * 0.04; }, 0.47, 0.5, 0.34, (u, a, i, j) => (u < 0.24 ? DEEP : (i + j * 2) % 9 === 0 ? CREAM : a < 0.3 || a > 0.8 ? HI : RED), { n: 9, m: 14 });
    for (const f of [-1, 1]) p.add({
      rings: 9, sides: 9, flat: 0.8,
      line: (t, q) => {
        wrist(t, w);
        const open = 0.24 + 0.4 * Math.max(0, Math.sin(t * 2.3 + s)) ** 0.7;
        let a = Math.PI / 2 + f * (open + 0.3);
        let [x, y] = [w.x - s * 0.04 + f * -0.18, w.y + 0.5];
        q.forEach((v) => { v.set(x, y, w.z + 0.03); x += Math.cos(a) * 0.125; y += Math.sin(a) * 0.125; a -= f * 0.16; });
      },
      r: (u) => 0.25 * (1 - u) ** 0.62 + 0.014,
      color: (u, a, i) => (u > 0.72 ? CREAM : i % 3 === 0 && a > 0.1 && a < 0.4 ? CREAM : a < 0.3 || a > 0.8 ? HI : RED),
    });
  }
  return show(kit, p, spots);
}

// ═══════════════ 章魚：頭綁布巾，一隻手舉著章魚燒 ═══════════════
export function octopusSign(kit: Kit, spots: readonly SignSpot[]): MovingSign {
  const p = new Puppet();
  const [MAIN, HI, DEEP, PALE] = ['#e65443', '#f8776a', '#c63c30', '#ffd6c2'];
  const sway = (t: number) => Math.sin(t * 1.2) * 0.07;
  const lift = (t: number) => Math.sin(t * 2.4) * 0.04;
  const blink = (t: number) => (t % 4.3 < 0.16 ? 0.12 : 1);
  p.ball((t, o) => o.set(sway(t), 0.72 + lift(t), 0.95), 1.42, 1.34, 1.02, (u, a, i, j) => ((i * 7 + j * 11) % 23 === 0 ? DEEP : u > 0.72 ? HI : u < 0.2 ? DEEP : MAIN), { n: 15, m: 24 });
  p.ball((t, o) => o.set(sway(t) * 0.5, -0.42 + lift(t) * 0.5, 0.9), 1.18, 0.62, 0.82, (u) => (u > 0.6 ? MAIN : DEEP), { n: 9, m: 20 });
  // 布巾：藍白相間，右邊打結
  p.add({ rings: 25, sides: 7, flat: 0.62, out: [0, 1, 0], line: (t, q) => q.forEach((v, i) => { const a = (i / 24 - 0.5) * Math.PI * 1.36; v.set(Math.sin(a) * 1.3 + sway(t), 1.34 + lift(t) - Math.cos(a) * 0.08, 0.95 + Math.cos(a) * 0.95); }), r: () => 0.17, color: (_, __, i, j) => ((i + j) % 4 < 2 ? '#ffffff' : '#2f6fc0') });
  for (const f of [-1, 1]) p.add({ rings: 6, sides: 6, flat: 0.35, line: (t, q) => q.forEach((v, i) => { const u = i / 5; v.set(1.1 + sway(t) + u * 0.62, 1.4 + lift(t) + f * u * 0.4 + Math.sin(t * 3 + u * 3) * 0.06 * u, 1.5 - u * 0.1); }), r: (u) => 0.07 + u * 0.13, color: (_, __, i) => (i % 2 ? '#2f6fc0' : '#ffffff') });
  // 眼睛（會眨）、嘴、臉頰
  for (const s of [-1, 1]) {
    p.ball((t, o) => o.set(s * 0.52 + sway(t), 0.7 + lift(t), 1.82), 0.35, 0.37, 0.16, '#fffdf6', { n: 9, m: 16, squash: blink });
    p.ball((t, o) => o.set(s * 0.5 + sway(t) + Math.sin(t * 0.7) * 0.08, 0.68 + lift(t), 1.94), 0.18, 0.21, 0.08, '#17141c', { n: 8, m: 12, squash: blink });
    p.ball((t, o) => o.set(s * 0.5 + sway(t) + Math.sin(t * 0.7) * 0.08 + 0.06, 0.77 + lift(t), 2.01), 0.055, 0.06, 0.03, '#ffffff', { n: 5, m: 7, squash: blink });
    p.ball((t, o) => o.set(s * 0.88 + sway(t), 0.3 + lift(t), 1.62), 0.19, 0.11, 0.08, '#ff9c96', { n: 6, m: 10 });
  }
  p.ball((t, o) => o.set(sway(t), 0.2 + lift(t), 1.92), 0.25, 0.23 + 0, 0.2, '#ffab95', { n: 9, m: 14 });
  p.ball((t, o) => o.set(sway(t), 0.2 + lift(t), 2.07), 0.13, 0.12, 0.08, '#5a1814', { n: 7, m: 10 });
  // 觸手：從裙邊往外、往上捲；正面一排吸盤
  const skin: Tube['color'] = (u, a, i, j) => (j === 0 ? (i % 2 ? PALE : MAIN) : a > 0.2 && a < 0.55 ? DEEP : u > 0.8 ? HI : MAIN);
  const arm = (i: number, len: number) => {
    const s = i < 3.5 ? -1 : 1;
    const out = Math.abs(i - 3.5);
    p.add({
      rings: 20, sides: 9,
      line: (t, q) => {
        let [x, y] = [(i - 3.5) * 0.3, -0.52 + lift(t) * 0.5];
        let a = -Math.PI / 2 + (i - 3.5) * 0.3 + Math.sin(t * 1.3 + i) * 0.08;
        const curl = 0.135 + 0.075 * Math.sin(t * 1.5 + i * 1.3);
        q.forEach((v, n) => { const u = n / 19; v.set(x, y, 0.85 + out * -0.06 + Math.sin(u * 3) * 0.45); const step = len / 19; x += Math.cos(a) * step; y += Math.sin(a) * step; a += s * (0.02 + curl * u * u * 2.6); });
      },
      r: (u) => 0.31 * (1 - u) ** 0.8 + 0.045,
      color: skin,
    });
  };
  for (const [i, len] of [[0, 2.9], [1, 2.9], [2, 2.6], [3, 2.5], [4, 2.5], [5, 2.6], [6, 2.9]] as const) arm(i, len);
  // 舉高的那隻手和章魚燒
  const hand = new Vector3();
  p.add({
    rings: 20, sides: 9,
    line: (t, q) => {
      let [x, y] = [0.95, -0.35 + lift(t) * 0.5];
      let a = -0.35 + Math.sin(t * 1.3) * 0.08;
      q.forEach((v, n) => { const u = n / 19; v.set(x, y, 1 + Math.sin(u * 3) * 0.35); x += Math.cos(a) * 0.145; y += Math.sin(a) * 0.145; a += 0.05 + (u > 0.25 && u < 0.75 ? 0.13 : 0) + Math.sin(t * 1.7) * 0.012; });
      hand.copy(q[19]!);
    },
    r: (u) => 0.31 * (1 - u) ** 0.8 + 0.06,
    color: skin,
  });
  const stick = (t: number) => 0.12 + Math.sin(t * 1.7) * 0.1;
  p.add({ rings: 3, sides: 6, line: (t, q) => q.forEach((v, i) => v.set(hand.x + Math.sin(stick(t)) * (i * 0.8 - 0.3), hand.y + Math.cos(stick(t)) * (i * 0.8 - 0.3), hand.z + 0.08)), r: () => 0.045, color: () => '#e8c890' });
  p.ball((t, o) => o.set(hand.x + Math.sin(stick(t)) * 0.95, hand.y + 0.95 * Math.cos(stick(t)), hand.z + 0.1), 0.52, 0.5, 0.5, (u, a, i, j) => (u > 0.55 ? (u > 0.68 && (j + i) % 4 === 0 ? '#fff4d8' : (i * 3 + j * 5) % 11 === 0 ? '#4f8a3a' : '#5e2f16') : u > 0.45 && j % 3 ? '#5e2f16' : j % 2 ? '#d99a4c' : '#e2ab62'), { n: 13, m: 18 });
  return show(kit, p, spots);
}

// ═══════════════ 龍：從招牌左邊鑽出來，頭往街上擺，爪子端著一碗拉麵 ═══════════════
export function dragonSign(kit: Kit, spots: readonly SignSpot[]): MovingSign {
  const p = new Puppet();
  const [MAIN, HI, DEEP, BELLY, GOLD, RED] = ['#2bb673', '#52d692', '#188a54', '#f8dc86', '#f6c945', '#e8402e'];
  const N = 44;
  const body = p.add({
    rings: N, sides: 12,
    line: (t, q) => q.forEach((v, i) => {
      const u = i / (N - 1);
      const x = -3.05 + u * 4.55;
      const y = Math.sin(u * 7.4 + 0.6 - t * 1.1) * (0.62 * (1 - u * 0.45)) + 0.15 + u * u * 0.55;
      v.set(x, y, mix(0.12, 1.5, u ** 1.2) + Math.cos(u * 8 - t * 0.9) * 0.16 * u);
    }),
    r: (u) => 0.18 + 0.32 * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.5) - Math.max(0, u - 0.7) * 0.4,
    color: (_, a, i, j) => (a > 0.13 && a < 0.4 ? (i % 2 ? BELLY : '#eec05e') : (i + j) % 2 ? MAIN : (i * 3 + j) % 5 === 0 ? HI : DEEP),
  });
  // 背上的鰭
  for (let n = 1; n < 15; n += 1) { const i = Math.round((n / 15.5) * (N - 1)); p.add({ rings: 4, sides: 5, flat: 0.4, line: (_, q) => { const c = body[i]!; const e = body[Math.max(0, i - 1)]!; q.forEach((v, k) => v.set(c.x - k * 0.05 + (e.x - c.x) * 0.3, c.y + 0.24 + k * 0.17, c.z)); }, r: (u) => 0.17 * (1 - u) + 0.01, color: (u) => (u > 0.5 ? '#fff0a8' : GOLD) }); }
  // 頭：自己的座標（f 往前、u 往上、s 往旁邊）
  const [H, F, U, S] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let done = -1;
  const pose = (t: number) => {
    if (done === t) return;
    done = t;
    const c = body[N - 1]!;
    const yaw = 0.72 + Math.sin(t * 0.8) * 0.5;
    const nod = -0.12 + Math.sin(t * 1.1 + 1) * 0.16;
    F.set(Math.cos(yaw) * Math.cos(nod), Math.sin(nod), Math.sin(yaw) * Math.cos(nod));
    S.set(-Math.sin(yaw), 0, Math.cos(yaw));
    U.crossVectors(S, F).normalize();
    H.copy(c).addScaledVector(F, 0.24);
    H.y += 0.1;
  };
  const put = (o: Vector3, f: number, u: number, s: number) => o.copy(H).addScaledVector(F, f).addScaledVector(U, u).addScaledVector(S, s);
  const jaw = (t: number) => 0.16 + 0.2 * wave(t * 1.9);
  const bone = (n: number, sides: number, at: (u: number, t: number) => V3, r: Tube['r'], color: Tube['color'], flat = 1) => p.add({ rings: n, sides, flat, out: [0, 1, 0], line: (t, q) => { pose(t); q.forEach((v, i) => put(v, ...at(i / (n - 1), t))); }, r, color });
  const scale: Tube['color'] = (_, __, i, j) => ((i + j) % 3 === 0 ? HI : MAIN);
  bone(9, 12, (u) => [-0.5 + u * 1, 0.05, 0], (u) => 0.02 + sphereR(u) * 0.58, scale, 0.92);
  bone(8, 12, (u) => [0.16 + u * 1.02, 0.06 - u * 0.02, 0], (u) => (u > 0.86 ? 0.2 : 0.4 - u * 0.12), (u, a, i, j) => (a > 0.42 && a < 0.6 ? '#fff2d8' : scale(u, a, i, j)), 0.62);
  bone(7, 10, (u, t) => [0.1 + u * 0.96, -0.24 - u * Math.sin(jaw(t)) * 0.96, 0], (u) => (u > 0.9 ? 0.12 : 0.33 - u * 0.12), (_, a) => (a > 0.8 || a < 0.2 ? '#b8302a' : BELLY), 0.45);
  bone(6, 8, (u, t) => [0.3 + u * 0.8, -0.16 - u * (Math.sin(jaw(t)) * 0.62 + 0.04), Math.sin(t * 3) * 0.05 * u], (u) => 0.12 * (1 - u * 0.6), () => '#ff6a5a', 0.4);
  for (const s of [-1, 1]) {
    const eye = (o: Vector3, t: number, f: number, u: number, q: number) => { pose(t); put(o, f, u, s * q); };
    p.ball((t, o) => eye(o, t, 0.24, 0.34, 0.33), 0.2, 0.2, 0.2, '#fff6b8', { n: 8, m: 12 });
    p.ball((t, o) => eye(o, t, 0.38, 0.36, 0.42), 0.09, 0.12, 0.09, '#17141c', { n: 6, m: 9 });
    p.ball((t, o) => eye(o, t, 1.12, 0.2, 0.14), 0.12, 0.11, 0.12, HI, { n: 6, m: 9 });
    // 眉毛、角、耳朵、牙齒、長鬍鬚
    bone(5, 6, (u) => [0.42 - u * 0.6, 0.52 + u * 0.2, s * (0.26 + u * 0.24)], (u) => 0.12 * (1 - u) + 0.02, () => GOLD);
    bone(8, 7, (u) => [-0.08 - u * 1.05, 0.46 + Math.sin(u * 2.2) * 0.62, s * (0.22 + u * 0.2)], (u) => 0.12 * (1 - u) + 0.02, (_, __, i) => (i % 2 ? '#fff0b8' : GOLD));
    bone(4, 6, (u) => [-0.2 - u * 0.4, 0.22 + u * 0.1, s * (0.5 + u * 0.34)], (u) => 0.16 * (1 - u) + 0.01, () => HI);
    for (const f of [0.45, 0.72, 0.98]) bone(3, 5, (u) => [f, -0.08 - u * 0.17, s * 0.2], (u) => 0.055 * (1 - u) + 0.004, () => '#ffffff');
    bone(14, 5, (u, t) => [1.06 - u * 0.55, 0.14 + Math.sin(u * 5 - t * 2.4) * 0.22 * u - u * 0.35, s * (0.2 + u * 1.15)], (u) => 0.05 * (1 - u) + 0.012, () => GOLD);
  }
  // 鬃毛：一圈火焰
  for (let i = 0; i < 9; i += 1) { const a = (i / 8 - 0.5) * 4.4; bone(6, 6, (u, t) => [-0.34 - u * 0.75, Math.cos(a) * (0.42 + u * 0.42) + 0.05 + Math.sin(t * 2.6 + i + u * 3) * 0.07 * u, Math.sin(a) * (0.42 + u * 0.4)], (u) => 0.2 * (1 - u) ** 0.8 + 0.01, (_, __, k) => (k > 3 ? '#ffd86a' : i % 2 ? RED : '#f08a30')); }
  // 兩隻前爪端著拉麵；另一隻踩在招牌上
  const bowl = (t: number, o: Vector3) => o.set(0.1 + Math.sin(t * 1.1) * 0.06, -1.62 + Math.sin(t * 1.5) * 0.05, 1.35);
  const b = new Vector3();
  for (const s of [-1, 1]) p.add({ rings: 9, sides: 8, line: (t, q) => { bowl(t, b); const c = body[s < 0 ? 19 : 27]!; q.forEach((v, i) => { const u = i / 8; v.set(mix(c.x, b.x + s * 0.72, u) + Math.sin(u * Math.PI) * 0.34 * s, mix(c.y - 0.1, b.y + 0.12, u), mix(c.z, b.z, u) + Math.sin(u * Math.PI) * 0.12); }); }, r: (u) => 0.2 - u * 0.05, color: (u, _, i, j) => (u > 0.86 ? GOLD : (i + j) % 2 ? MAIN : DEEP) });
  const disc = (lines: [number, number][], color: Tube['color']) => p.add({ rings: lines.length, sides: 18, line: (t, q) => { bowl(t, b); q.forEach((v, i) => v.set(b.x, b.y + lines[i]![0], b.z)); }, r: (u) => lines[Math.round(u * (lines.length - 1))]![1], color });
  disc([[-0.42, 0.02], [-0.42, 0.34], [-0.3, 0.42], [-0.1, 0.68], [0.18, 0.84], [0.2, 0.8], [0.12, 0.76], [0.12, 0.02]], (_, __, i, j) => (i > 5 ? '#e8b25a' : i === 4 ? '#ffffff' : i === 3 && j % 3 === 0 ? GOLD : '#c8202a'));
  for (let i = 0; i < 6; i += 1) p.add({ rings: 9, sides: 5, line: (t, q) => { bowl(t, b); q.forEach((v, k) => { const a = (k / 8 - 0.5) * Math.PI; v.set(b.x - 0.42 + i * 0.16, b.y + 0.12 + Math.cos(a) * 0.12, b.z + Math.sin(a) * 0.52); }); }, out: [1, 0, 0], r: () => 0.05, color: () => '#ffe9a0' });
  p.ball((t, o) => { bowl(t, o); o.x += 0.3; o.y += 0.24; o.z += 0.34; }, 0.2, 0.12, 0.2, (u) => (u > 0.6 ? '#ffb02e' : '#fffaf0'), { n: 6, m: 10 });
  p.ball((t, o) => { bowl(t, o); o.x -= 0.3; o.y += 0.22; o.z += 0.36; }, 0.24, 0.07, 0.24, '#f4c0a0', { n: 6, m: 10 });
  return show(kit, p, spots);
}

// ═══════════════ 大阪燒：醬汁、美乃滋格子、會飄的柴魚片、兩支鏟子 ═══════════════
export function okonomiSign(kit: Kit, spots: readonly SignSpot[]): MovingSign {
  const p = new Puppet();
  // 整塊斜斜面向街上，慢慢晃
  const face = (t: number, o: Vector3, x: number, y: number, z: number) => {
    const [a, b] = [-0.16 + Math.sin(t * 0.9) * 0.05, Math.sin(t * 0.7) * 0.1];
    const [x1, z1] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    return o.set(x1, y * Math.cos(a) + z1 * Math.sin(a), 0.85 - y * Math.sin(a) + z1 * Math.cos(a));
  };
  const rim: [number, number][] = [[-0.3, 0.02], [-0.3, 1.8], [-0.16, 2.1], [0.06, 2.2], [0.24, 2.08], [0.32, 1.92], [0.36, 1.7], [0.38, 1.2], [0.39, 0.7], [0.4, 0.02]];
  p.add({
    rings: rim.length, sides: 40, out: [0, 1, 0],
    line: (t, q) => q.forEach((v, i) => face(t, v, 0, 0, rim[i]![0])),
    r: (u) => rim[Math.round(u * (rim.length - 1))]![1],
    color: (_, __, i, j) => (i < 5 ? ((i * 3 + j) % 5 === 0 ? '#a85f2a' : j % 2 ? '#d08a44' : '#c67c3a') : i === 5 ? (j % 3 ? '#6a3a1a' : '#c67c3a') : (i * 7 + j * 5) % 13 === 0 ? '#7d4722' : '#5e3217'),
  });
  const strip = (n: number, at: (u: number, t: number) => V3, r: number, color: string, flat = 0.6) => p.add({ rings: n, sides: 6, flat, line: (t, q) => q.forEach((v, i) => face(t, v, ...at(i / (n - 1), t))), r: (u) => r * Math.min(1, sphereR(u) * 6 + 0.1), color: () => color });
  // 美乃滋：兩個方向的斜線
  for (const d of [-1, 1]) for (let i = -3; i <= 3; i += 1) {
    const [c, half] = [i * 0.46, Math.sqrt(Math.max(0.1, 1.72 ** 2 - (i * 0.46) ** 2))];
    strip(9, (u) => { const m = (u * 2 - 1) * half; return [(m - c * d) * 0.7071, (m * d + c) * 0.7071 + Math.sin(u * 20) * 0.02, 0.42]; }, 0.06, '#fff4d0');
  }
  // 海苔粉、紅薑、蔥
  for (let i = 0; i < 34; i += 1) { const [a, r] = [i * 2.4, 0.28 * Math.sqrt(i) + 0.05]; const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]; p.ball((t, o) => { face(t, o, x, y, 0.45); }, i % 3 ? 0.055 : 0.085, i % 3 ? 0.05 : 0.07, 0.05, i % 5 === 0 ? '#ff7f9c' : i % 2 ? '#3f8a3c' : '#6fae4a', { n: 4, m: 5 }); }
  // 柴魚片：一片一片站著飄
  for (let i = 0; i < 13; i += 1) {
    const [a, r] = [i * 2.4 + 0.7, 0.36 * Math.sqrt(i) + 0.1];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    p.add({ rings: 7, sides: 6, flat: 0.12, line: (t, q) => q.forEach((v, k) => { const u = k / 6; face(t, v, x + Math.sin(t * 2.8 + i + u * 3) * 0.2 * u + (u - 0.5) * 0.2, y + u * 0.26 + Math.cos(t * 2.2 + i * 2 + u * 2) * 0.1 * u, 0.42 + u * 0.44); }), r: (u) => 0.17 * sphereR(0.1 + u * 0.8), color: (_, __, k) => (k % 2 ? '#f2c79a' : '#dc9c68'), out: [0.6, 0.6, 0.3] });
  }
  // 兩支鏟子（コテ）：輪流往上翻
  for (const s of [-1, 1]) {
    const at = (o: Vector3, t: number, d: number) => { const up = Math.max(0, Math.sin(t * 1.5 + (s > 0 ? 0 : Math.PI))) * 0.42; const a = s * (0.72 - up * 0.3); return o.set(Math.sin(a) * (1.35 + d), -Math.cos(a) * (1.35 + d) + 0.2 + up, 1.42 + up * 0.5 - d * 0.14); };
    p.add({ rings: 5, sides: 4, flat: 0.1, line: (t, q) => q.forEach((v, i) => at(v, t, i * 0.16)), r: (u) => 0.52 - u * 0.36, color: (u) => (u < 0.2 ? '#ffffff' : '#c4ccd6') });
    p.add({ rings: 3, sides: 6, line: (t, q) => q.forEach((v, i) => at(v, t, 0.6 + i * 0.16)), r: () => 0.065, color: () => '#aab2be' });
    p.add({ rings: 6, sides: 8, line: (t, q) => q.forEach((v, i) => at(v, t, 0.92 + i * 0.13)), r: (u) => 0.12 + Math.sin(u * 3) * 0.02, color: (u) => (u > 0.9 ? '#5a3420' : '#8a5230') });
  }
  return show(kit, p, spots);
}

// ═══════════════ 霓虹字 ═══════════════
const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
export interface NeonWord {
  id: string;
  text: string;
  // 字、框的顏色；底板（預設深色）
  hue: string;
  board?: string;
  // 直的
  tall?: boolean;
  // 不要發光的字（布條、木板）：晚上照樣看得到，但不刺眼
  plain?: boolean;
}
// 每塊怎麼閃：steady 偶爾閃一下、roll 一個字一個字亮、pulse 慢慢呼吸
export type NeonMode = 'steady' | 'roll' | 'pulse';
export interface NeonWords {
  geo: Geo;
  // 放一塊：(x, y) 是底邊的中間、朝 +z，size 是短邊幾公尺；回傳寬和高
  put: (id: string, x: number, y: number, z: number, size: number, o?: { both?: boolean; mode?: NeonMode }) => { w: number; h: number };
  size: (id: string, size: number) => { w: number; h: number };
  finish: () => Mesh | null;
  setNight: (night: boolean, power?: number) => void;
}
const CHAR = 58;
const units = (text: string) => [...text].reduce((n, ch) => n + (ch === ' ' ? 0.4 : /[ -~]/.test(ch) ? 0.74 : 1), 0);
export function neonWords(kit: Kit, words: readonly NeonWord[]): NeonWords {
  const W = 1024;
  // 排進同一張圖：先放直的，再放橫的
  const boxes = new Map<string, { x: number; y: number; w: number; h: number; tall: boolean }>();
  let [x, y, row] = [0, 0, 0];
  for (const tall of [true, false]) {
    for (const d of words) {
      if (!!d.tall !== tall) continue;
      const long = Math.ceil(units(d.text) * CHAR + 22);
      const [w, h] = tall ? [76, long] : [Math.min(W, long), 78];
      if (x + w > W) { x = 0; y += row + 2; row = 0; }
      boxes.set(d.id, { x, y, w, h, tall });
      x += w + 2;
      row = Math.max(row, h);
    }
    x = 0; y += row + 2; row = 0;
  }
  const H = Math.ceil(y / 64) * 64;
  const draw = (night: boolean): Texture => {
    const t = tile(paint(W, H, (c) => {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (const d of words) {
        const b = boxes.get(d.id)!;
        const glow = night && !d.plain;
        c.fillStyle = d.board ?? (night ? '#17101e' : '#2a2536');
        c.fillRect(b.x, b.y, b.w, b.h);
        c.lineWidth = 4;
        c.strokeStyle = glow ? d.hue : `#${new Color(d.hue).lerp(new Color('#ffffff'), 0.12).getHexString()}`;
        c.strokeRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8);
        const chars = [...d.text];
        let at = 11;
        for (const ch of chars) {
          const step = units(ch) * CHAR;
          const [cx, cy] = b.tall ? [b.x + b.w / 2, b.y + at + step / 2] : [b.x + at + step / 2, b.y + b.h / 2 + 2];
          at += step;
          c.save();
          c.translate(cx, cy);
          // 直的長音要轉過來
          if (b.tall && (ch === 'ー' || ch === '〜')) { c.rotate(Math.PI / 2); c.scale(1, -1); }
          c.font = `900 50px ${FONT}`;
          c.fillStyle = d.hue;
          if (glow) { c.shadowColor = d.hue; c.shadowBlur = 11; c.fillText(ch, 0, 0); c.fillText(ch, 0, 0); c.shadowBlur = 0; c.globalAlpha = 0.5; c.fillStyle = '#ffffff'; c.font = `700 48px ${FONT}`; }
          c.fillText(ch, 0, 0);
          c.restore();
        }
      }
    }, 1));
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return kit.keep(t);
  };
  const geo = new Geo();
  const night = { value: 0 };
  let tex: readonly [Texture, Texture] | null = null;
  let mat: MeshBasicMaterial | null = null;
  let n = 0;
  const size = (id: string, s: number) => { const b = boxes.get(id)!; const k = s / (b.tall ? b.w : b.h); return { w: b.w * k, h: b.h * k }; };
  return {
    geo,
    size,
    put(id, px, py, pz, s, o = {}) {
      const b = boxes.get(id)!;
      const { w, h } = size(id, s);
      n += 1;
      // 頂點色：紅是亂數、綠是沿著字的位置（0 頭 → 1 尾）、藍是怎麼閃
      const seed = Math.floor((((n * 0.618) % 1) * 0.9 + 0.05) * 255);
      const mode = { steady: 0, roll: 128, pulse: 255 }[o.mode ?? 'steady'];
      const c = (along: number) => `rgb(${seed}, ${Math.round(along * 255)}, ${mode})`;
      const [u0, u1, v0, v1] = [b.x / W, (b.x + b.w) / W, 1 - (b.y + b.h) / H, 1 - b.y / H];
      const uv: UV = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      const colors = b.tall ? [c(1), c(1), c(0), c(0)] : [c(0), c(1), c(1), c(0)];
      geo.quad([[px - w / 2, py, pz], [px + w / 2, py, pz], [px + w / 2, py + h, pz], [px - w / 2, py + h, pz]], uv, colors, [1]);
      if (o.both) geo.quad([[px + w / 2, py, -pz], [px - w / 2, py, -pz], [px - w / 2, py + h, -pz], [px + w / 2, py + h, -pz]], uv, colors, [1]);
      return { w, h };
    },
    finish() {
      if (geo.empty) return null;
      tex = [draw(false), draw(true)];
      const m = kit.keep(new MeshBasicMaterial({ map: tex[0], vertexColors: true }));
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = kit.time;
        sh.uniforms.uNight = night;
        sh.vertexShader = `varying vec3 vSign;\n${sh.vertexShader}`.replace('#include <color_vertex>', 'vColor = vec4(1.); vSign = pow(color, vec3(1. / 2.2));');
        sh.fragmentShader = `uniform float uTime, uNight; varying vec3 vSign;\n${sh.fragmentShader}`.replace('#include <color_fragment>', `
          float q = vSign.r * 91.;
          float tick = floor(uTime * 5. + q * 3.7);
          float on = 1. - .8 * (1. - step(.5, mod(tick, 67.)) * step(.5, mod(tick + 2., 67.)));
          if (vSign.b > .75) on = .72 + .28 * sin(uTime * 2.4 + q);
          else if (vSign.b > .3) { float k = fract(uTime / 7. + vSign.r) * 2.; on = k < 1. ? .16 + .84 * step(vSign.g, k * 1.25) : .16 + .84 * step(.32, fract((k - 1.) * 3.)) * step(k, 1.96); }
          diffuseColor.rgb *= mix(mix(1., on, .3), on, uNight);`);
      };
      m.customProgramCacheKey = () => 'neon-words';
      mat = m;
      return kit.add(geo.build(), m, false, false);
    },
    setNight(v, power = 1.7) {
      if (!mat || !tex) return;
      night.value = v ? 1 : 0;
      mat.map = tex[v ? 1 : 0];
      mat.color.setScalar(v ? power : 0.95);
    },
  };
}

// ── 會跑的燈：燈管、燈泡放進同一塊 Geo，uv.x 是沿路的位置，光一段一段往前跑 ──
export interface Runner { geo: Geo; finish: () => Mesh | null; setNight: (night: boolean, power?: number) => void }
export function runningLights(kit: Kit): Runner {
  const geo = new Geo();
  const night = { value: 0 };
  let mat: MeshBasicMaterial | null = null;
  return {
    geo,
    finish() {
      if (geo.empty) return null;
      const m = kit.keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = kit.time;
        sh.uniforms.uNight = night;
        sh.vertexShader = `varying float vRun;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRun = uv.x;');
        sh.fragmentShader = `uniform float uTime, uNight; varying float vRun;\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
          float k = fract(vRun - uTime * .55);
          diffuseColor.rgb *= mix(.8 + .2 * step(.5, k), .3 + .7 * smoothstep(.35, .6, k) * smoothstep(1., .9, k), uNight);`);
      };
      m.customProgramCacheKey = () => 'neon-run';
      mat = m;
      return kit.add(geo.build(), m, false, false);
    },
    setNight(v, power = 1.7) { night.value = v ? 1 : 0; mat?.color.setScalar(v ? power : 0.9); },
  };
}
// 一條燈管（折線），朝 +z；from 是起點在光的節奏裡的位置、every 是幾公尺一輪
export function neonTube(g: Geo, pts: readonly (readonly [number, number])[], z: number, color: string, w = 0.08, from = 0, every = 2.4): number {
  let d = from;
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-4;
    const [nx, ny] = [(-(b[1] - a[1]) / len) * w * 0.5, ((b[0] - a[0]) / len) * w * 0.5];
    const [tx, ty] = [((b[0] - a[0]) / len) * w * 0.3, ((b[1] - a[1]) / len) * w * 0.3];
    const e = d + len / every;
    g.quad([[a[0] + nx - tx, a[1] + ny - ty, z], [a[0] - nx - tx, a[1] - ny - ty, z], [b[0] - nx + tx, b[1] - ny + ty, z], [b[0] + nx + tx, b[1] + ny + ty, z]], [[d, 0], [d, 1], [e, 1], [e, 0]], [color], [1]);
    d = e;
  }
  return d;
}
// 一顆燈泡（小方塊）；at 是它在光的節奏裡的位置
export function bulb(g: Geo, x: number, y: number, z: number, color: string, at: number, r = 0.055): void {
  const uv: UV = [[at, 0], [at, 0], [at, 1], [at, 1]];
  const [x0, x1, y0, y1, z0, z1] = [x - r, x + r, y - r, y + r, z - r, z + r];
  g.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], uv, [color], [1]);
  g.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], uv, [color], [1]);
  g.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], uv, [color], [1]);
  g.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], uv, [color], [1]);
  g.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], uv, [color], [1]);
}
// 招牌背後打在牆上的光：一塊柔柔的圓（晚上才開）
export function haloMaterial(kit: Kit): MeshBasicMaterial {
  const map = cutout(paint(32, 32, (c) => {
    const img = c.createImageData(32, 32);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const a = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); img.data.set([255, 255, 255, Math.round(a * a * 255)], (y * 32 + x) * 4); }
    c.putImageData(img, 0, 0);
  }, 1));
  map.magFilter = LinearFilter;
  return kit.keep(new MeshBasicMaterial({ map: kit.keep(map), vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }));
}
