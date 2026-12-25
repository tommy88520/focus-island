// 立體實景共用的鹿：圓圓的 Q 版（跟 people.ts 的人搭），棕色有白斑、白屁股、公鹿有角。
// 會慢慢走、低頭吃草、抬頭看、耳朵尾巴動；人走近就對人鞠躬。整群用 InstancedMesh，一種零件畫一次。
import {
  CanvasTexture, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D, PlaneGeometry, SRGBColorSpace,
  SphereGeometry, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { paint, pick } from './textures';

export interface DeerSpec {
  x: number;
  z: number;
  // 在家附近多遠的範圍散步（0＝站著不走）
  roam: number;
  ry?: number;
  size?: number;
  stag?: boolean;
  // 趴著休息
  lie?: boolean;
  // 站在路中間那隻：人走近先點頭，再慢慢讓到這裡
  aside?: { x: number; z: number };
  // 毛色深一點、淺一點（乘上去）
  tone?: string;
}
export interface HerdOptions {
  ground: (x: number, z: number) => number;
  // 那個點不能去（樹、石燈籠、路人走的地方）
  blocked: (x: number, z: number) => boolean;
}
export interface Herd { update: (t: number, me: { x: number; z: number }) => void }

const COAT = '#b9793f';
const CREAM = '#f6e8cf';
const DARK = '#33241c';

// ── 零件 ──
function tint(g: BufferGeometry, color: string | ((x: number, y: number, z: number) => string)): BufferGeometry {
  const p = g.getAttribute('position');
  const out: number[] = [];
  const c = new Color();
  for (let i = 0; i < p.count; i += 1) {
    c.set(typeof color === 'string' ? color : color(p.getX(i), p.getY(i), p.getZ(i)));
    out.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(out, 3));
  return g;
}
const ball = (rx: number, ry: number, rz: number, x: number, y: number, z: number, color: Parameters<typeof tint>[1], seg = 18): BufferGeometry => tint(new SphereGeometry(1, seg, Math.round(seg * 0.7)).scale(rx, ry, rz).translate(x, y, z), color);
const stick = (r0: number, r1: number, h: number, x: number, y: number, z: number, rx: number, rz: number, color: Parameters<typeof tint>[1], seg = 9): BufferGeometry => {
  // 底在 (x, y, z)，往上長 h，再歪一點
  const g = new CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0);
  return tint(g.rotateZ(rz).rotateX(rx).translate(x, y, z), color);
};
const join = (list: BufferGeometry[]): BufferGeometry => {
  const g = mergeGeometries(list);
  list.forEach((x) => x.dispose());
  return g;
};

// 身體的貼圖：直的是頭到尾、橫的是繞一圈（中間偏左是肚子、右邊 3/4 是背）
const coatTexture = () => {
  const t = new CanvasTexture(paint(96, 64, (c, r) => {
    px(c, COAT, 0, 0, 96, 64);
    for (let i = 0; i < 520; i += 1) px(c, pick(['#b1713a', '#c18246', '#ad6d37', '#c58a4e'], r()), Math.floor(r() * 96), Math.floor(r() * 64), 1, 1 + Math.floor(r() * 2));
    // 背脊深一點
    for (let y = 0; y < 64; y += 1) px(c, '#96592c', 70, y, 5 + (y % 2), 1);
    // 肚子
    for (let y = 0; y < 64; y += 1) { const w = 13 + Math.round(Math.sin(y * 0.9) * 1.2 + r()); px(c, '#e8cfa6', 24 - w - 1, y, w * 2 + 2, 1); px(c, CREAM, 24 - w + 1, y, w * 2 - 2, 1); }
    // 白斑點：兩邊各三排
    for (let row = 0; row < 3; row += 1) for (let k = 0; k < 9; k += 1) for (const s of [-1, 1]) {
      const x = 72 + s * (7 + row * 6) + Math.round(r() * 1.4 - 0.7);
      const y = 14 + k * 4.6 + (row % 2) * 2.3 + r();
      px(c, '#fff4de', x, y, 2, 2);
    }
    // 屁股：白的，外面一圈深色
    px(c, '#7d4a26', 40, 55, 56, 1);
    px(c, '#fffaf0', 0, 56, 96, 8);
  }, 417));
  t.colorSpace = SRGBColorSpace;
  t.magFilter = NearestFilter;
  return t;
};

const HIP = 0.52;
const NECK = { y: 0.77, z: 0.29, len: 0.36 };
function parts() {
  // 身體：球的兩極轉到前後，貼圖才會順著身體
  const body = new SphereGeometry(1, 30, 22).rotateX(Math.PI / 2);
  const bp = body.getAttribute('position');
  for (let i = 0; i < bp.count; i += 1) {
    const [x, y, z] = [bp.getX(i), bp.getY(i), bp.getZ(i)];
    const waist = 1 - 0.1 * Math.exp(-(((z + 0.1) / 0.35) ** 2)) * (y < 0 ? 1.4 : 0.4);
    bp.setXYZ(i, x * 0.24 * waist, 0.71 + y * 0.25 * waist + (z > 0 ? 0.035 * z : 0.02 * -z), z * 0.47);
  }
  body.computeVertexNormals();
  tint(body, '#ffffff');
  const neck = join([
    tint(new CylinderGeometry(0.1, 0.165, NECK.len + 0.12, 14).translate(0, NECK.len / 2, 0), (_x, _y, z) => (z > 0.055 ? CREAM : COAT)),
  ]);
  const eye = (s: number) => [ball(0.03, 0.04, 0.026, s * 0.132, 0.035, 0.085, DARK, 10), ball(0.011, 0.012, 0.01, s * 0.147, 0.053, 0.104, '#ffffff', 6), ball(0.036, 0.018, 0.02, s * 0.118, 0.092, 0.092, '#e2b27c', 8), ball(0.026, 0.017, 0.02, s * 0.1, -0.045, 0.125, '#eaa07c', 8)];
  const head = join([
    ball(0.158, 0.152, 0.17, 0, 0.02, 0, (_x, y, z) => (y < -0.05 && z > -0.05 ? CREAM : COAT), 22),
    ball(0.088, 0.075, 0.115, 0, -0.045, 0.15, (_x, y) => (y < -0.04 ? '#fff6e4' : '#d9a56c'), 16),
    ball(0.036, 0.026, 0.024, 0, -0.012, 0.253, DARK, 10),
    ...eye(1), ...eye(-1),
  ]);
  // 耳朵：從根部往上長的葉子形，裡面粉粉的
  const ear = join([ball(0.05, 0.115, 0.02, 0, 0.1, 0, COAT, 12), ball(0.032, 0.085, 0.014, 0, 0.1, 0.012, '#f3cdb0', 10)]);
  const horn = (s: number) => {
    const c = (_x: number, y: number) => (y > 0.3 ? '#efe0c2' : '#a98a62');
    return [
      stick(0.022, 0.017, 0.2, s * 0.06, 0.14, -0.02, -0.25, -s * 0.42, c, 7), stick(0.017, 0.012, 0.2, s * 0.138, 0.31, -0.067, -0.18, -s * 0.05, c, 7),
      stick(0.013, 0.006, 0.13, s * 0.085, 0.2, -0.03, 0.75, -s * 0.2, c, 6), stick(0.013, 0.005, 0.13, s * 0.14, 0.35, -0.07, 0.55, -s * 0.55, c, 6), stick(0.012, 0.004, 0.12, s * 0.147, 0.5, -0.1, -0.5, s * 0.2, c, 6),
    ];
  };
  const antlers = join([...horn(1), ...horn(-1)]);
  const leg = join([
    tint(new CylinderGeometry(0.068, 0.04, HIP - 0.06, 10).translate(0, -(HIP - 0.06) / 2, 0), (_x, y) => (y < -0.3 ? '#d2a271' : COAT)),
    tint(new CylinderGeometry(0.043, 0.05, 0.07, 10).translate(0, -HIP + 0.035, 0), DARK),
    ball(0.075, 0.13, 0.1, 0, 0.03, 0, COAT, 12),
  ]);
  const tail = join([ball(0.045, 0.1, 0.035, 0, -0.08, -0.012, '#fffaf0', 10), ball(0.03, 0.075, 0.03, 0, -0.06, -0.03, '#8a5430', 8)]);
  return { body, neck, head, ear, antlers, leg, tail };
}

type Mode = 'graze' | 'look' | 'walk' | 'bow' | 'aside' | 'back';
interface State {
  spec: DeerSpec;
  x: number; z: number; y: number; ry: number;
  mode: Mode;
  since: number;
  until: number;
  to: { x: number; z: number } | null;
  greet: number;
  gait: number;
  speed: number;
  neck: number;
  head: number;
  turn: number;
  seed: number;
  block: { x: number; z: number; r: number };
}
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const LEGS: [number, number, number][] = [[-0.108, 0.25, 0], [0.108, 0.25, Math.PI], [-0.108, -0.27, Math.PI], [0.108, -0.27, 0]];

export function makeHerd(kit: Kit, specs: readonly DeerSpec[], o: HerdOptions): Herd {
  const { scene, keep, solid } = kit;
  const n = specs.length;
  const rand = seeded(1717);
  const g = parts();
  // 貼到鏡頭前面的慢慢淡掉，不會整個畫面都是鹿
  const near = (sh: { vertexShader: string; fragmentShader: string }) => {
    // 用整個零件的遠近算，一隻鹿才會一起淡掉、不會只剩腳
    sh.vertexShader = `varying float vNear;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vNear = -(modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).z;');
    sh.fragmentShader = `varying float vNear;\n${sh.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      { float dn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy / 2.0), vec2(0.06711056, 0.00583715)))); if (dn > smoothstep(0.5, 1.2, vNear)) discard; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.1;');
  };
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  const coat = keep(new MeshLambertMaterial({ vertexColors: true, map: keep(coatTexture()) }));
  for (const m of [plain, coat]) {
    m.onBeforeCompile = near;
    m.customProgramCacheKey = () => 'deer';
  }
  const tone = new Color();
  const inst = (geo: BufferGeometry, m: MeshLambertMaterial, each = 1) => {
    const mesh = new InstancedMesh(keep(geo), m, n * each);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    for (let i = 0; i < n * each; i += 1) mesh.setColorAt(i, tone.set(specs[Math.floor(i / each)]!.tone ?? '#ffffff'));
    scene.add(mesh);
    keep(mesh);
    return mesh;
  };
  const mesh = { body: inst(g.body, coat), neck: inst(g.neck, plain), head: inst(g.head, plain), ear: inst(g.ear, plain, 2), antlers: inst(g.antlers, plain), leg: inst(g.leg, plain, 4), tail: inst(g.tail, plain) };
  // 腳下柔柔的影子
  const blob = new CanvasTexture(paint(32, 32, (c) => {
    const img = c.createImageData(32, 32);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const d = Math.hypot(x - 15.5, y - 15.5) / 16; img.data[(y * 32 + x) * 4 + 3] = Math.round(255 * Math.max(0, 1 - d) ** 1.3); }
    c.putImageData(img, 0, 0);
  }, 1));
  const shade = new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new MeshBasicMaterial({ map: keep(blob), color: '#000000', transparent: true, opacity: 0.6, depthWrite: false })), n);
  shade.frustumCulled = false;
  scene.add(shade);
  keep(shade);

  // 一副骨架，每隻鹿輪流擺姿勢、抄下位置
  const root = new Object3D();
  const node = (parent: Object3D, x = 0, y = 0, z = 0) => { const a = new Object3D(); a.position.set(x, y, z); parent.add(a); return a; };
  const trunk = node(root);
  const neck = node(trunk, 0, NECK.y, NECK.z);
  const tube = node(neck);
  const head = node(neck, 0, NECK.len + 0.07, 0.02);
  const ears = [-1, 1].map((s) => node(head, s * 0.125, 0.1, -0.045));
  const tail = node(trunk, 0, 0.84, -0.44);
  const legs = LEGS.map(([x, z]) => node(root, x, HIP, z));

  const flat = new Object3D();
  const herd: State[] = specs.map((spec, i) => {
    const block = { x: spec.x, z: spec.z, r: 0.62 * (spec.size ?? 1) };
    solid.push(block);
    return { spec, x: spec.x, z: spec.z, y: o.ground(spec.x, spec.z), ry: spec.ry ?? rand() * 6, mode: 'look' as Mode, since: 0, until: rand() * 5, to: null, greet: 0, gait: 0, speed: 0, neck: 0.5, head: 0, turn: 0, seed: i * 2.37 + rand() * 3, block };
  });
  const apart = (d: State, x: number, z: number, r: number) => herd.every((e) => e === d || Math.hypot(e.x - x, e.z - z) > r);
  // 散步的下一個點：路上都沒有東西擋才去
  function wander(d: State): { x: number; z: number } | null {
    for (let k = 0; k < 8; k += 1) {
      const a = rand() * Math.PI * 2;
      const q = { x: d.spec.x + Math.cos(a) * d.spec.roam * Math.sqrt(rand()), z: d.spec.z + Math.sin(a) * d.spec.roam * Math.sqrt(rand()) };
      const len = Math.hypot(q.x - d.x, q.z - d.z);
      if (len < 0.8) continue;
      let ok = true;
      for (let u = 0.3; u <= len + 0.4 && ok; u += 0.3) {
        const [x, z] = [d.x + ((q.x - d.x) / len) * u, d.z + ((q.z - d.z) / len) * u];
        ok = !o.blocked(x, z) && apart(d, x, z, 1.25);
      }
      if (ok) return q;
    }
    return null;
  }
  function set(d: State, mode: Mode, t: number, secs: number): void { d.mode = mode; d.since = t; d.until = t + secs; }

  function think(d: State, t: number, dt: number, me: { x: number; z: number }): void {
    const { spec } = d;
    const gap = Math.hypot(me.x - d.x, me.z - d.z);
    const toMe = Math.atan2(me.x - d.x, me.z - d.z);
    let face: number | null = null;
    let want = 0;
    if (spec.aside) {
      const home = Math.hypot(me.x - spec.x, me.z - spec.z);
      const out = Math.hypot(d.x - spec.x, d.z - spec.z);
      if (home < 8.6 && d.mode !== 'aside' && out < 0.6) set(d, 'aside', t, 1e9);
      else if (d.mode === 'aside' && home > 13) set(d, 'back', t, 1e9);
      else if (d.mode === 'back' && home < 8) set(d, 'aside', t, 1e9);
      else if (home < 15 && d.mode !== 'aside' && d.mode !== 'back' && d.mode !== 'bow' && t > d.greet) { set(d, 'bow', t, 2.8); d.greet = t + 5.5; }
      const goal = d.mode === 'aside' ? spec.aside : spec;
      const left = Math.hypot(goal.x - d.x, goal.z - d.z);
      if (d.mode === 'aside' || d.mode === 'back') {
        if (left > 0.12) { want = 1.05; face = Math.atan2(goal.x - d.x, goal.z - d.z); } else if (d.mode === 'back') set(d, 'look', t, 4);
        else { face = toMe; if (gap < 4.5 && t > d.greet) d.greet = t + 6.5; }
      } else face = home < 26 ? toMe : (spec.ry ?? 0);
    } else if (d.mode === 'walk' && d.to) {
      const left = Math.hypot(d.to.x - d.x, d.to.z - d.z);
      const ahead = Math.abs(norm(toMe - d.ry)) < 1.2;
      if (left < 0.15 || t > d.until || !apart(d, d.x + Math.sin(d.ry) * 0.6, d.z + Math.cos(d.ry) * 0.6, 0.95)) set(d, 'look', t, 1.5 + rand() * 2);
      else if (gap < 1.7 && ahead) set(d, 'look', t, 2);
      else { face = Math.atan2(d.to.x - d.x, d.to.z - d.z); want = 0.55; }
    } else if (t > d.until) {
      const next = rand();
      if (!spec.lie && spec.roam > 0 && next < 0.4) { d.to = wander(d); if (d.to) set(d, 'walk', t, 9); else set(d, 'graze', t, 4 + rand() * 5); } else if (next < 0.78 && !spec.lie) set(d, 'graze', t, 4 + rand() * 6);
      else set(d, 'look', t, 2.5 + rand() * 3);
    }
    // 人走近：轉過去、鞠躬兩下
    if (!spec.aside && gap < 3.6) {
      if (d.mode !== 'bow' && t > d.greet) { set(d, 'bow', t, 2.8); d.greet = t + 7 + rand() * 4; }
      if ((d.mode === 'bow' || d.mode === 'look') && !spec.lie) face = toMe;
    }
    if (d.mode === 'bow' && t > d.until) set(d, 'look', t, 2.5);

    const diff = face === null ? 0 : norm(face - d.ry);
    const rate = Math.max(-1.9, Math.min(1.9, diff * 3.2));
    // 腳站著轉身：差一點點就不轉，頭轉過去就好
    const stepTurn = want > 0 || Math.abs(diff) > 0.5 || (d.mode === 'bow' && Math.abs(diff) > 0.12);
    if (stepTurn) d.ry += rate * dt;
    d.turn += ((stepTurn ? Math.max(-0.5, Math.min(0.5, diff * 0.4)) : Math.max(-0.9, Math.min(0.9, diff))) - d.turn) * (1 - Math.exp(-dt * 4));
    const go = want * Math.max(0, Math.cos(diff)) ** 3;
    d.speed += (go - d.speed) * (1 - Math.exp(-dt * 6));
    d.x += Math.sin(d.ry) * d.speed * dt;
    d.z += Math.cos(d.ry) * d.speed * dt;
    d.gait += (d.speed * 6.4 + (stepTurn ? Math.abs(rate) * 1.6 : 0)) * dt;
    d.y += (o.ground(d.x, d.z) - d.y) * (dt ? 1 - Math.exp(-dt * 10) : 1);
    d.block.x = d.x;
    d.block.z = d.z;
  }

  function pose(d: State, i: number, t: number, dt: number): void {
    const { spec, seed } = d;
    const k = spec.size ?? 1;
    // 脖子往前倒多少、頭跟水平差多少
    let nk = 0.52;
    let hd = 0.02;
    const e = t - d.since;
    if (d.mode === 'graze') {
      // 吃一會兒、偶爾抬一點點起來嚼
      nk = 2.32 + Math.sin(t * 0.7 + seed) * 0.05;
      hd = 1.12 + Math.sin(t * 5 + seed) * 0.045;
    } else if (d.mode === 'walk' || d.mode === 'back') nk = 0.7 + Math.sin(d.gait) * 0.05;
    else if (d.mode === 'look') hd = Math.sin(t * 0.5 + seed) * 0.08;
    const nodding = d.mode === 'bow' ? e : d.mode === 'aside' && d.greet - t > 3.7 && d.speed < 0.1 ? 6.5 - (d.greet - t) : -1;
    if (nodding > 0.25 && nodding < 2.8) {
      // 鞠躬：很快低下去、停一下、再抬起來，兩次
      const u = ((nodding - 0.25) % 1.27) / 1.27;
      const dip = u < 0.3 ? Math.sin((u / 0.3) * Math.PI * 0.5) : u < 0.5 ? 1 : Math.cos(((u - 0.5) / 0.5) * Math.PI * 0.5);
      nk = 0.5 + dip * 1.0;
      hd = dip * 0.85;
    }
    const ease = 1 - Math.exp(-dt * (nodding > 0 ? 14 : 3.2));
    d.neck += (nk - d.neck) * ease;
    d.head += (hd - d.head) * ease;

    const low = spec.lie ? 0.37 : 0;
    root.position.set(d.x, d.y + 0.02, d.z);
    root.rotation.y = d.ry;
    root.scale.setScalar(k);
    const down = Math.max(0, d.neck - 1.4);
    trunk.position.y = -low + Math.abs(Math.sin(d.gait)) * 0.022 * Math.min(1, d.speed * 2) + Math.sin(t * 1.6 + seed) * 0.004;
    trunk.rotation.set(down * 0.16, 0, Math.sin(d.gait) * 0.025 * Math.min(1, d.speed * 2));
    neck.rotation.set(d.neck, 0, 0);
    // 低頭吃草：脖子伸長一點才搆得到草
    const long = 1 + down * 0.42;
    tube.scale.y = long;
    head.position.y = (NECK.len + 0.07) * long;
    neck.rotation.y = d.turn * 0.45;
    // 頭的角度：先扣掉脖子的，轉頭慢慢看左右
    const idle = d.mode === 'look' ? Math.sin(t * 0.37 + seed * 3) * 0.45 * (1 - Math.min(1, Math.abs(d.turn) * 2)) : 0;
    head.rotation.set(d.head - d.neck, 0, 0);
    head.rotateOnAxis(UP, d.turn * 0.6 + idle);
    // 小鹿的頭大一點
    head.scale.setScalar(k < 0.8 ? 1.3 : 1.13);
    ears.forEach((a, j) => {
      const s = j ? 1 : -1;
      const flick = Math.max(0, Math.sin(t * (0.9 + j * 0.23) + seed * 5 + j) - 0.93) * 14 * Math.sin(t * 26);
      a.rotation.set(-0.3 + flick * 0.35, s * 0.45, -s * (1.16 + (d.mode === 'graze' ? 0.25 : 0) + flick * 0.3));
    });
    const wag = Math.max(0, Math.sin(t * 0.8 + seed * 2) - 0.55) * 2.2;
    tail.rotation.set(-0.35 - wag * 0.35, 0, Math.sin(t * 17) * 0.35 * wag);
    legs.forEach((a, j) => {
      const [x, z, ph] = LEGS[j]!;
      const swing = Math.sin(d.gait + ph) * Math.min(1, d.speed * 1.9 + 0.12 * Math.min(1, Math.abs(d.turn))) * 0.42;
      if (spec.lie) {
        // 腳收在肚子下面
        a.position.set(x * 1.5, HIP - low - 0.06, z * 0.9);
        a.rotation.set(z > 0 ? -1.5 : 1.5, 0, 0);
        a.scale.set(1, 0.62, 1);
      } else {
        a.position.set(x, HIP, z);
        a.rotation.set(swing - (z > 0 ? down * 0.12 : 0), 0, 0);
        a.scale.set(1, 1, 1);
      }
    });
    root.updateMatrixWorld(true);
    mesh.body.setMatrixAt(i, trunk.matrixWorld);
    mesh.neck.setMatrixAt(i, tube.matrixWorld);
    mesh.head.setMatrixAt(i, head.matrixWorld);
    mesh.antlers.setMatrixAt(i, spec.stag ? head.matrixWorld : ZERO.matrix);
    mesh.tail.setMatrixAt(i, tail.matrixWorld);
    ears.forEach((a, j) => mesh.ear.setMatrixAt(i * 2 + j, a.matrixWorld));
    legs.forEach((a, j) => mesh.leg.setMatrixAt(i * 4 + j, a.matrixWorld));
    flat.position.set(d.x, d.y + 0.03, d.z);
    flat.rotation.y = d.ry;
    flat.scale.set(0.8 * k, 1, 1.45 * k);
    flat.updateMatrix();
    shade.setMatrixAt(i, flat.matrix);
  }

  let last = -1;
  return {
    update(t, me) {
      const dt = last < 0 ? 0 : Math.min(0.05, Math.max(0, t - last));
      if (last < 0) herd.forEach((d) => { d.until += t; });
      last = t;
      herd.forEach((d, i) => { think(d, t, dt, me); pose(d, i, t, dt); });
      for (const m of [...Object.values(mesh), shade]) m.instanceMatrix.needsUpdate = true;
    },
  };
}
const ZERO = new Object3D();
ZERO.scale.setScalar(0);
ZERO.updateMatrix();
const UP = new Vector3(0, 1, 0);
