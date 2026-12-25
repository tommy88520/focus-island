// 立體實景共用的綿羊和牧羊犬：圓圓的 Q 版（跟 people.ts、deer.ts 的人和鹿搭），一團蓬蓬的白毛、黑臉黑腳；剪過毛的羊瘦一圈、奶油粉色。
// 這裡只管「怎麼動」：每隻羊這一刻該在哪裡、在不在吃草由地圖決定（pose），走路、跑步、低頭、趴下和「讓路」在這裡算。
// 用法：const flock = makeFlock(kit, 30, { ground }); update 裡叫 flock.update(t, me, (i) => ({ x, z, graze }))。
// 人走近羊會往旁邊讓，走過去再回來；羊不放進 kit.solid，走進羊群裡不會卡住。整群用 InstancedMesh，一種零件畫一次。
import {
  CanvasTexture, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, SphereGeometry, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from './engine';
import { paint } from './textures';

export interface SheepPose {
  x: number;
  z: number;
  // 比地面高多少（站在舞台上）
  lift?: number;
  graze?: boolean;
  // 原地跳起來多高（公尺）
  hop?: number;
  // 毛剩多少：1 蓬蓬的、0 剪光了
  wool?: number;
  sleep?: boolean;
  // 站著不動的時候朝哪邊（rotation.y）；不給就留在剛才走的方向
  face?: number;
}
export interface FlockOptions {
  ground: (x: number, z: number) => number;
  // 第 i 隻多大（預設 1：身體長約 1.1 公尺）、毛色
  size?: (i: number) => number;
  tone?: (i: number) => string;
  // 離人多近就讓開（公尺，預設 1.45）
  shy?: number;
}
export interface Flock {
  update: (t: number, me: { x: number; z: number }, pose: (i: number) => SheepPose) => void;
  // 現在真的站在哪裡（頭上要放泡泡的時候用）
  at: (i: number) => { x: number; y: number; z: number };
}
export interface DogPose { x: number; z: number; mode: 'run' | 'sit' | 'lie' | 'sleep'; face?: number }

const FACE = '#2b2730';
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ── 零件 ──
type Tint = string | ((x: number, y: number, z: number) => string);
function tint(g: BufferGeometry, color: Tint): BufferGeometry {
  const p = g.getAttribute('position');
  const out: number[] = [];
  const c = new Color();
  for (let i = 0; i < p.count; i += 1) {
    c.set(typeof color === 'string' ? color : color(p.getX(i), p.getY(i), p.getZ(i)));
    out.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(out, 3));
  g.deleteAttribute('uv');
  return g;
}
const ball = (rx: number, ry: number, rz: number, x: number, y: number, z: number, color: Tint, seg = 12, tilt = 0, roll = 0): BufferGeometry =>
  tint(new SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.7))).scale(rx, ry, rz).rotateX(tilt).rotateZ(roll).translate(x, y, z), color);
// 從 y＝0 往下長的腳
const limb = (r0: number, r1: number, h: number, color: Tint, seg = 8): BufferGeometry => tint(new CylinderGeometry(r0, r1, h, seg, 1, false).translate(0, -h / 2, 0), color);
const join = (list: BufferGeometry[]): BufferGeometry => {
  const g = mergeGeometries(list);
  list.forEach((x) => x.dispose());
  return g;
};
// 一顆蓬蓬的毛球：表面是一團一團的小圓頂，縫裡深一點、下面灰一點
export function fluff(rx: number, ry: number, rz: number, detail: number, puffs: number, bump: number, dark: string, light: string): BufferGeometry {
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-4);
  raw.dispose();
  const dots = Array.from({ length: puffs }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / puffs;
    const a = i * 2.39996 + Math.sin(i * 7.7) * 0.22;
    const q = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
  });
  const wide = 3.1 / Math.sqrt(puffs);
  const p = g.getAttribute('position');
  const v = new Vector3();
  const color: number[] = [];
  const [lo, hi, c] = [new Color(dark), new Color(light), new Color()];
  for (let i = 0; i < p.count; i += 1) {
    v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    let top = 0;
    for (const d of dots) { const a = Math.acos(Math.min(1, v.dot(d))) / wide; if (a < 1) top = Math.max(top, Math.sqrt(1 - a * a)); }
    const r = 1 - bump + bump * 1.35 * top;
    p.setXYZ(i, v.x * r * rx, v.y * r * ry * (v.y < 0 ? 0.92 : 1), v.z * r * rz);
    c.copy(lo).lerp(hi, Math.min(1, Math.max(0, top * 1.25 - 0.28))).multiplyScalar(0.86 + 0.14 * Math.min(1, v.y + 0.75));
    color.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g.toNonIndexed();
}
const flatten = (g: BufferGeometry) => { if (!g.index) return g; const n = g.toNonIndexed(); g.dispose(); return n; };

const HIP = 0.4;
// 脖子的位置：頭繞著這裡低下去
const NECK = { y: 0.7, z: 0.4 };
function sheepParts() {
  const wool = fluff(0.4, 0.37, 0.56, 4, 62, 0.17, '#b9b1a3', '#fffdf6').translate(0, 0.68, 0);
  // 剪過毛的身體：瘦瘦的、奶油粉色，看得到一道道剪過的痕跡
  const bare = tint(new SphereGeometry(1, 16, 12).scale(0.245, 0.24, 0.45).translate(0, 0.63, 0), (_x, y, z) => (y < 0.5 ? '#dcc3ad' : Math.sin(z * 46) > 0.75 ? '#e4cdb8' : '#f3e2d0'));
  const eye = (s: number) => [ball(0.036, 0.042, 0.024, s * 0.098, 0.055, 0.17, '#fbf8f0', 7), ball(0.019, 0.025, 0.018, s * 0.106, 0.053, 0.186, '#17141b', 6)];
  // 頭：黑臉往前下方伸，耳朵往兩邊平平地長
  const head = join([
    ball(0.128, 0.148, 0.165, 0, 0.03, 0.08, FACE, 9, 0.35),
    ball(0.086, 0.088, 0.125, 0, -0.05, 0.2, '#383340', 8, 0.45),
    ball(0.034, 0.012, 0.014, 0, -0.045, 0.318, '#6d5f6c', 6),
    ball(0.1, 0.036, 0.055, 0.2, 0.09, 0.02, FACE, 7, 0, -0.28), ball(0.1, 0.036, 0.055, -0.2, 0.09, 0.02, FACE, 7, 0, 0.28),
    ball(0.066, 0.016, 0.034, 0.205, 0.079, 0.042, '#a98d92', 5, 0, -0.28), ball(0.066, 0.016, 0.034, -0.205, 0.079, 0.042, '#a98d92', 5, 0, 0.28),
    ...eye(1), ...eye(-1),
  ]);
  const tuft = join([fluff(0.135, 0.1, 0.12, 3, 14, 0.2, '#c4bcae', '#fffdf6').translate(0, 0.17, 0.02)]);
  const leg = join([limb(0.056, 0.042, HIP, FACE), tint(new CylinderGeometry(0.052, 0.058, 0.07, 8).translate(0, -HIP + 0.035, 0), '#17141b')]);
  const tail = fluff(0.075, 0.12, 0.07, 2, 10, 0.18, '#c4bcae', '#fbf7ee').translate(0, -0.07, -0.03);
  return { wool: flatten(wool), bare: flatten(bare), head: flatten(head), tuft: flatten(tuft), leg: flatten(leg), tail: flatten(tail) };
}
// 貼到鏡頭前面的慢慢淡掉，不會整個畫面都是羊
function fading(kit: Kit, key: string, glow: number, instanced: boolean): MeshLambertMaterial {
  const m = kit.keep(new MeshLambertMaterial({ vertexColors: true }));
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh) => {
    const at = instanced ? 'instanceMatrix[3].xyz' : 'vec3(0.0)';
    sh.vertexShader = `varying float vNear;\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>\n vNear = -(modelViewMatrix * vec4(${at}, 1.0)).z;`);
    sh.fragmentShader = `varying float vNear;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      { float dn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy / 2.0), vec2(0.06711056, 0.00583715)))); if (dn > smoothstep(0.6, 1.5, vNear)) discard; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(3)};`);
  };
  return m;
}
function shadowMaterial(kit: Kit): MeshBasicMaterial {
  const blob = new CanvasTexture(paint(32, 32, (c) => {
    const img = c.createImageData(32, 32);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; img.data[(y * 32 + x) * 4 + 3] = Math.round(255 * Math.max(0, 1 - d) ** 1.2); }
    c.putImageData(img, 0, 0);
  }, 1));
  return kit.keep(new MeshBasicMaterial({ map: kit.keep(blob), color: '#0c1a08', transparent: true, opacity: 0.55, depthWrite: false }));
}
// 腳下的影子順著坡：量前後左右的高度
const lay = (o: Object3D, ground: FlockOptions['ground'], x: number, y: number, z: number, w: number, l: number, ry: number) => {
  const e = 0.45;
  const up = new Vector3(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize();
  const f = new Vector3(Math.sin(ry), 0, Math.cos(ry));
  const side = up.clone().cross(f).normalize();
  o.matrix.makeBasis(side, up, side.clone().cross(up)).scale(new Vector3(w, 1, l)).setPosition(x, y, z);
};

// 讓路：要去的點離人太近就往旁邊推開；真的快碰到就直接擠開
function yieldTo(d: { ox: number; oz: number; seed: number }, x: number, z: number, me: { x: number; z: number }, room: number, dt: number): void {
  let [dx, dz] = [x + d.ox - me.x, z + d.oz - me.z];
  let far = Math.hypot(dx, dz);
  if (far < 0.05) { dx = Math.cos(d.seed); dz = Math.sin(d.seed); far = 1; }
  let [wx, wz] = [0, 0];
  const own = Math.hypot(x - me.x, z - me.z);
  if (own < room) { wx = me.x + (dx / far) * room - x; wz = me.z + (dz / far) * room - z; }
  const k = 1 - Math.exp(-dt * (own < room ? 5.5 : 1.3));
  d.ox += (wx - d.ox) * k;
  d.oz += (wz - d.oz) * k;
  dx = x + d.ox - me.x;
  dz = z + d.oz - me.z;
  far = Math.hypot(dx, dz);
  const least = room * 0.6;
  if (far < least && far > 0.001) { d.ox += (dx / far) * (least - far); d.oz += (dz / far) * (least - far); }
}

interface State { x: number; y: number; z: number; ox: number; oz: number; ry: number; speed: number; gait: number; neck: number; look: number; low: number; seed: number; since: number }
const LEGS: [number, number, number][] = [[-0.17, 0.3, 0], [0.17, 0.3, Math.PI], [-0.17, -0.3, Math.PI], [0.17, -0.3, 0]];

export function makeFlock(kit: Kit, n: number, o: FlockOptions): Flock {
  const { scene, keep } = kit;
  const g = sheepParts();
  const mat = fading(kit, 'sheep', 0.13, true);
  const tone = new Color();
  const inst = (geo: BufferGeometry, each = 1, dyed = true) => {
    const mesh = new InstancedMesh(keep(geo), mat, n * each);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    for (let i = 0; i < n * each; i += 1) mesh.setColorAt(i, tone.set(dyed ? (o.tone?.(Math.floor(i / each)) ?? '#ffffff') : '#ffffff'));
    scene.add(mesh);
    return keep(mesh);
  };
  const mesh = { wool: inst(g.wool), bare: inst(g.bare), head: inst(g.head, 1, false), tuft: inst(g.tuft), leg: inst(g.leg, 4, false), tail: inst(g.tail) };
  const shade = keep(new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), shadowMaterial(kit), n));
  shade.instanceMatrix.setUsage(DynamicDrawUsage);
  shade.frustumCulled = false;
  scene.add(shade);

  // 一副骨架，每隻羊輪流擺姿勢、抄下位置
  const root = new Object3D();
  const node = (parent: Object3D, x = 0, y = 0, z = 0) => { const a = new Object3D(); a.position.set(x, y, z); parent.add(a); return a; };
  const trunk = node(root);
  const wool = node(trunk);
  const neck = node(trunk, 0, NECK.y, NECK.z);
  const head = node(neck, 0, 0.17, 0.13);
  const tail = node(trunk, 0, 0.82, -0.5);
  const legs = LEGS.map(([x, z]) => node(root, x, HIP, z));
  const flat = new Object3D();
  const herd: State[] = Array.from({ length: n }, (_, i) => ({ x: NaN, y: 0, z: 0, ox: 0, oz: 0, ry: i * 2.4, speed: 0, gait: i, neck: 0, look: 0, low: 0, seed: i * 1.93 + 0.7, since: 0 }));
  const shy = o.shy ?? 1.45;

  function move(d: State, p: SheepPose, t: number, dt: number, me: { x: number; z: number }): void {
    if (dt) yieldTo(d, p.x, p.z, me, shy, dt);
    const [x, z] = [p.x + d.ox, p.z + d.oz];
    const step = Math.hypot(x - d.x, z - d.z);
    // 剛進場、日夜切換：直接到那裡
    const jump = !(step < 2.5);
    const v = jump || !dt ? 0 : Math.min(7, step / dt);
    d.speed += (v - d.speed) * (jump ? 1 : 1 - Math.exp(-dt * 9));
    let to: number | null = d.speed > 0.22 && step > 1e-5 ? Math.atan2(x - d.x, z - d.z) : (p.face ?? null);
    if (jump) { d.x = x; d.z = z; d.y = o.ground(x, z) + (p.lift ?? 0); d.ry = p.face ?? d.seed * 2.1; to = null; }
    if (to !== null) d.ry += norm(to - d.ry) * (1 - Math.exp(-dt * (d.speed > 1.5 ? 9 : 5)));
    d.x = x;
    d.z = z;
    d.y += (o.ground(x, z) + (p.lift ?? 0) - d.y) * (dt ? 1 - Math.exp(-dt * 14) : 0);
    d.gait += d.speed * dt * (d.speed > 1.8 ? 4.6 : 6.6);
    // 人在旁邊：抬頭看一下
    const gap = Math.hypot(me.x - x, me.z - z);
    const turn = gap < 3.6 ? Math.max(-1, Math.min(1, norm(Math.atan2(me.x - x, me.z - z) - d.ry))) : Math.sin(t * 0.4 + d.seed * 3) * 0.4;
    d.look += (turn - d.look) * (1 - Math.exp(-dt * 3));
    d.low += ((p.sleep ? 1 : 0) - d.low) * (jump ? 1 : 1 - Math.exp(-dt * 3));
    const down = p.graze && d.speed < 0.6 && gap > 2.1 ? 1 : 0;
    d.neck += (down - d.neck) * (1 - Math.exp(-dt * 3.4));
  }
  function pose(d: State, i: number, p: SheepPose, t: number): void {
    const k = o.size?.(i) ?? 1;
    const run = Math.min(1, Math.max(0, (d.speed - 1.2) / 1.6));
    const walk = Math.min(1, d.speed / 0.7);
    const fur = p.wool ?? 1;
    const full = fur > 0.1;
    const hop = p.hop ?? 0;
    root.position.set(d.x, d.y + hop + run * Math.abs(Math.sin(d.gait)) * 0.13, d.z);
    root.rotation.y = d.ry;
    root.scale.setScalar(k);
    const low = d.low * (HIP - 0.08);
    trunk.position.y = -low + Math.abs(Math.sin(d.gait)) * 0.02 * walk + Math.sin(t * 1.7 + d.seed) * 0.006;
    trunk.rotation.set(run * Math.sin(d.gait + 0.6) * 0.12 + d.neck * 0.07, 0, Math.sin(d.gait) * 0.03 * walk * (1 - run));
    wool.scale.set(0.7 + 0.3 * fur, 0.74 + 0.26 * fur, 0.84 + 0.16 * fur);
    wool.position.y = 0.68 * (0.26 - 0.26 * fur);
    // 吃草：頭低到地上，一下一下地啃
    const chew = Math.sin(t * 5.2 + d.seed * 4) * 0.05 * d.neck;
    neck.rotation.set(d.neck * 1.75 + chew + d.low * 0.55 - run * 0.12, 0, 0);
    head.rotation.set(-d.neck * 0.62 - d.low * 0.2, d.look * (1 - d.neck * 0.7) * (1 - d.low * 0.6), 0);
    head.scale.setScalar(k < 0.85 ? 1.22 : 1.06);
    const wag = Math.max(0, Math.sin(t * 0.9 + d.seed * 2) - 0.6) * 2.4;
    tail.rotation.set(0.5, 0, Math.sin(t * 15) * 0.4 * wag);
    legs.forEach((a, j) => {
      const [x, z, ph] = LEGS[j]!;
      // 走路是對角線一起動，跑起來前腳、後腳各一起
      const swing = Math.sin(d.gait + ph) * walk * 0.5 * (1 - run) + Math.sin(d.gait + (z > 0 ? 0.5 : Math.PI + 0.3)) * run * 0.85;
      a.position.set(x * (full ? 1 : 0.8), HIP - low, z);
      a.rotation.set(swing + (hop > 0.02 ? (z > 0 ? -0.7 : 0.7) * Math.min(1, hop * 5) : 0) + d.low * (z > 0 ? -1.4 : 1.4), 0, 0);
      a.scale.set(1, 1 - d.low * 0.55, 1);
    });
    root.updateMatrixWorld(true);
    mesh.wool.setMatrixAt(i, full ? wool.matrixWorld : NONE);
    mesh.bare.setMatrixAt(i, fur < 0.95 ? trunk.matrixWorld : NONE);
    mesh.head.setMatrixAt(i, head.matrixWorld);
    mesh.tuft.setMatrixAt(i, fur > 0.3 ? head.matrixWorld : NONE);
    mesh.tail.setMatrixAt(i, tail.matrixWorld);
    legs.forEach((a, j) => mesh.leg.setMatrixAt(i * 4 + j, a.matrixWorld));
    lay(flat, o.ground, d.x, d.y + 0.045, d.z, 1.05 * k * (1 - hop * 0.5), 1.55 * k * (1 - hop * 0.5), d.ry);
    shade.setMatrixAt(i, flat.matrix);
  }

  let last = -1;
  return {
    update(t, me, want) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last));
      last = t;
      herd.forEach((d, i) => { const p = want(i); move(d, p, t, dt, me); pose(d, i, p, t); });
      for (const m of [...Object.values(mesh), shade]) m.instanceMatrix.needsUpdate = true;
    },
    at: (i) => herd[i]!,
  };
}
const NONE = new Object3D().matrix.clone().makeScale(0, 0, 0);

// ── 牧羊犬（邊境牧羊犬）：黑背、白胸白頸、白尾巴尖。跑、坐、趴、睡 ──
export function makeSheepdog(kit: Kit, o: Pick<FlockOptions, 'ground' | 'shy'>): { update: (t: number, me: { x: number; z: number }, p: DogPose) => void } {
  const { scene, keep } = kit;
  const mat = fading(kit, 'sheepdog', 0.1, false);
  const [K, W] = ['#24212a', '#f6f3ea'];
  const root = new Object3D();
  const part = (parent: Object3D, list: BufferGeometry[], x: number, y: number, z: number) => {
    const m = new Mesh(keep(flatten(join(list))), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.moves = true;
    parent.add(m);
    return m;
  };
  const L = 0.32;
  const trunk = new Object3D();
  root.add(trunk);
  // 身體以屁股為中心：坐下的時候前半身抬起來
  const body = part(trunk, [
    ball(0.135, 0.145, 0.22, 0, 0.03, 0.02, K, 14), ball(0.14, 0.155, 0.2, 0, 0.045, 0.27, (_x, y, z) => (z > 0.32 || y < -0.02 ? W : K), 14),
    ball(0.105, 0.13, 0.1, 0, 0.0, 0.42, W, 12), ball(0.115, 0.13, 0.11, 0, 0.14, 0.38, (_x, _y, z) => (z > 0.33 ? W : K), 12, 0.4), ball(0.125, 0.06, 0.24, 0, -0.07, 0.14, W, 10),
  ], 0, L + 0.04, -0.2);
  const eye = (s: number) => [ball(0.02, 0.024, 0.014, s * 0.062, 0.035, 0.113, '#5a3620', 7), ball(0.008, 0.009, 0.006, s * 0.066, 0.044, 0.125, '#ffffff', 5)];
  const head = part(body, [
    ball(0.115, 0.108, 0.125, 0, 0.01, 0, (x, y) => (Math.abs(x) < 0.03 && y > -0.02 ? W : K), 18), ball(0.056, 0.05, 0.095, 0, -0.03, 0.135, W, 12), ball(0.022, 0.018, 0.016, 0, -0.012, 0.225, '#17141b', 7),
    ball(0.026, 0.008, 0.05, 0, -0.072, 0.165, '#e8707c', 6, 0.35),
    // 耳朵：尖尖的、前面折下來
    ball(0.04, 0.075, 0.024, 0.08, 0.115, -0.02, K, 8, 0.25, -0.35), ball(0.04, 0.075, 0.024, -0.08, 0.115, -0.02, K, 8, 0.25, 0.35), ...eye(1), ...eye(-1),
  ], 0, 0.27, 0.45);
  const tail = part(body, [ball(0.05, 0.05, 0.15, 0, 0, -0.13, K, 10), ball(0.055, 0.055, 0.09, 0, 0.015, -0.28, W, 10)], 0, 0.07, -0.17);
  const legs = ([[-0.075, 0.33, 0], [0.075, 0.33, 0.5], [-0.08, -0.06, Math.PI], [0.08, -0.06, Math.PI + 0.5]] as const).map(([x, z, ph]) => ({
    ph, front: z > 0, m: part(trunk, [limb(0.045, 0.032, L, z > 0 ? W : K, 8), ball(0.04, 0.026, 0.055, 0, -L + 0.022, 0.02, W, 8), ...(z > 0 ? [] : [ball(0.062, 0.1, 0.085, 0, -0.03, 0, K, 9)])], x, L, z - 0.12),
  }));
  root.scale.setScalar(1.12);
  scene.add(root);
  const shade = new Mesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), shadowMaterial(kit));
  shade.matrixAutoUpdate = false;
  shade.userData.moves = true;
  scene.add(shade);
  const d = { x: NaN, y: 0, z: 0, ox: 0, oz: 0, ry: 0, speed: 0, gait: 0, sit: 0, low: 0, seed: 1 };
  let last = -1;
  return {
    update(t, me, p) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last));
      last = t;
      if (dt) yieldTo(d, p.x, p.z, me, o.shy ?? 1.2, dt);
      const [x, z] = [p.x + d.ox, p.z + d.oz];
      const step = Math.hypot(x - d.x, z - d.z);
      const jump = !(step < 3);
      const ease = (r: number) => (jump ? 1 : 1 - Math.exp(-dt * r));
      d.speed += ((jump || !dt ? 0 : Math.min(9, step / dt)) - d.speed) * ease(9);
      const to = d.speed > 0.3 && step > 1e-5 && !jump ? Math.atan2(x - d.x, z - d.z) : (p.face ?? d.ry);
      d.ry += norm(to - d.ry) * ease(9);
      d.x = x;
      d.z = z;
      d.y += (o.ground(x, z) - d.y) * ease(14);
      d.gait += d.speed * dt * 3.7;
      const moving = Math.min(1, d.speed / 1.4);
      d.sit += ((p.mode === 'sit' && moving < 0.2 ? 1 : 0) - d.sit) * ease(5);
      d.low += ((p.mode === 'lie' || p.mode === 'sleep' ? 1 : 0) - d.low) * ease(4);
      const [s, low] = [d.sit, d.low];
      root.position.set(d.x, d.y + 0.01 + moving * Math.abs(Math.sin(d.gait)) * 0.1, d.z);
      root.rotation.set(moving * Math.sin(d.gait + 0.5) * 0.14, d.ry, 0);
      trunk.position.y = -low * (L - 0.06);
      body.position.set(0, L + 0.04 - s * 0.17, -0.2);
      body.rotation.x = -s * 0.82;
      body.scale.y = 1 + Math.sin(t * (p.mode === 'sleep' ? 1.6 : 5.5)) * 0.014;
      head.position.set(0, 0.27 - low * 0.12, 0.45 + low * 0.04);
      head.rotation.set(s * 0.72 + (p.mode === 'sleep' ? 0.5 * low : 0) - moving * 0.1, moving > 0.3 || p.mode === 'sleep' ? 0 : Math.sin(t * 0.6) * 0.5, p.mode === 'sleep' ? 0.35 * low : 0);
      tail.rotation.set(0.55 - s * 0.9 - moving * 0.5, Math.sin(t * (moving > 0.3 ? 9 : 5)) * (p.mode === 'sleep' ? 0 : 0.45), 0);
      legs.forEach(({ m, ph, front }) => {
        m.rotation.x = Math.sin(d.gait * 1 + ph) * 0.95 * moving + low * (front ? -1.45 : 1.45) + (front ? 0 : -s * 1.35);
        m.position.y = L + (front ? s * 0.04 : -s * 0.24);
        m.scale.y = 1 - low * 0.2;
      });
      lay(shade, o.ground, d.x, d.y + 0.04, d.z, 0.62, 1.15, d.ry);
      shade.matrixWorldNeedsUpdate = true;
    },
  };
}
