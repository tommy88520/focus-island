// 立體實景共用的天燈：紙糊的燈身（四面、寫毛筆字）、底下的鐵絲圈和火，晚上從裡面透出暖橘色的光。
// 三種用法：batch（一盞一盞自己放：掛著的、擺著的）、field（整片天空慢慢往上飄，只用 GPU 算）、launches（兩個人捧著點火 → 離手 → 升空）。
import { BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, FogExp2, InstancedBufferAttribute, InstancedMesh, Matrix4, Object3D, ShaderMaterial, Vector3, type Group } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from './build';
import type { Kit } from './engine';
import { smooth } from './path';
import { makePerson } from './people';
import { cutout, paint, pick } from './textures';

export const WISHES = ['平安', '專注', '金榜題名', '心想事成', '身體健康', '闔家平安', '步步高升', '幸福'] as const;
// 相鄰兩面的顏色（跟 2D 的天燈同一組）
export const LANTERN_PAIRS: readonly (readonly [string, string])[] = [
  ['#e8402e', '#f6c945'], ['#f6c945', '#ff8fb8'], ['#e8402e', '#e8402e'], ['#4f8fe0', '#f6c945'], ['#ff8fb8', '#e8402e'], ['#f6c945', '#f6c945'], ['#9a6ad6', '#4f8fe0'], ['#f08a2a', '#e8402e'],
];
// 原本大小：高 1.06 公尺、最寬 0.86；原點在底下的鐵絲圈中間
export const LANTERN_H = 1.06;

const wishTexture = () => cutout(paint(32 * WISHES.length, 96, (c) => {
  c.fillStyle = '#000000';
  c.fillRect(0, 0, c.canvas.width, 96);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  WISHES.forEach((w, i) => {
    const n = w.length;
    c.font = `900 ${n === 2 ? 31 : 24}px "BiauKai", "Kaiti TC", "DFKai-SB", "Noto Serif TC", "Songti TC", serif`;
    [...w].forEach((ch, k) => c.fillText(ch, i * 32 + 16, 48 + (k - (n - 1) / 2) * (n === 2 ? 38 : 23.5)));
  });
}, 1));

// 燈身：下面窄、上面鼓、頂端收起來；aPart：0 紙、1 鐵絲、2 火
function lanternGeometry(per: number, rings: number, detail: boolean): BufferGeometry {
  const [pos, nor, face, part, idx]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const width = (v: number) => (v < 0.72 ? 0.29 + 0.14 * Math.sin((v / 0.72) * Math.PI * 0.5) : 0.43 * Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.28) ** 2.3)));
  // 一面從 -45 度到 45 度，四個面各自有自己的頂點（顏色才分得開）
  const at = (p: number, i: number, k: number) => {
    const v = k / rings;
    const w = width(v);
    const a = (p + i / per - 0.5) * (Math.PI / 2);
    const e = 5 - 2.6 * v;
    const q = w / (Math.abs(Math.sin(a)) ** e + Math.abs(Math.cos(a)) ** e) ** (1 / e);
    return new Vector3(Math.sin(a) * q, v * LANTERN_H, Math.cos(a) * q);
  };
  for (let p = 0; p < 4; p += 1) {
    const base = pos.length / 3;
    for (let k = 0; k <= rings; k += 1) for (let i = 0; i <= per; i += 1) {
      const q = at(p, i, k);
      pos.push(q.x, q.y, q.z);
      const up = (width(Math.max(0, (k - 0.5) / rings)) - width(Math.min(1, (k + 0.5) / rings))) * rings;
      const m = new Vector3(q.x, 0, q.z).normalize().setY(k === rings ? 9 : up).normalize();
      nor.push(m.x, m.y, m.z);
      face.push(i / per, k / rings, p);
      part.push(0);
    }
    for (let k = 0; k < rings; k += 1) for (let i = 0; i < per; i += 1) { const a = base + k * (per + 1) + i; idx.push(a, a + 1, a + per + 2, a, a + per + 2, a + per + 1); }
  }
  const quad = (list: [number, number, number][], kind: number) => {
    const base = pos.length / 3;
    for (const v of list) { pos.push(...v); nor.push(0, 1, 0); part.push(kind); }
    face.push(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  if (detail) {
    const w = 0.29;
    for (const s of [-1, 1]) {
      quad([[-w, 0.012, s * w], [w, 0.012, s * w], [w, -0.018, s * w], [-w, -0.018, s * w]], 1);
      quad([[s * w, 0.012, -w], [s * w, 0.012, w], [s * w, -0.018, w], [s * w, -0.018, -w]], 1);
    }
    quad([[-w, 0, -0.008], [w, 0, -0.008], [w, 0, 0.008], [-w, 0, 0.008]], 1);
    quad([[-0.008, 0, -w], [0.008, 0, -w], [0.008, 0, w], [-0.008, 0, w]], 1);
    for (const [a, b] of [[0.085, 0], [0, 0.085], [0.06, 0.06]] as const) quad([[-a, 0, -b], [a, 0, b], [a, 0.27, b], [-a, 0.27, -b]], 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('aFace', new Float32BufferAttribute(face, 3));
  g.setAttribute('aPart', new Float32BufferAttribute(part, 1));
  g.setIndex(idx);
  return g;
}

const FRAG = `
  uniform sampler2D uWish; uniform vec3 uDay, uSky, uSun, uFog, uGlow; uniform float uFogD, uTime, uShine;
  varying vec3 vN, vFace, vA, vB; varying vec4 vLook; varying float vPart, vZ, vFade;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    if (vFade < .02) discard;
    float lit = vLook.y;
    float flick = .93 + .07 * sin(uTime * 9. + vLook.z * 40.) * sin(uTime * 5.3 + vLook.z * 17.);
    vec3 c;
    if (vPart > 1.5) {
      // 火：下面黃白、上面橘紅，尖尖的
      float x = abs(vFace.x - .5) * 2.;
      float top = .72 + .28 * sin(uTime * 11. + vLook.z * 30.);
      if (lit < .04 || x > (1. - vFace.y / top) * .95) discard;
      c = mix(vec3(3.4, 2.5, 1.1), vec3(2.6, .9, .2), vFace.y / top) * lit;
    } else if (vPart > .5) c = vec3(.17, .12, .09) * (uDay + uSky) + vec3(.5, .22, .06) * lit;
    else {
      vec3 paper = mix(vA, vB, step(.5, mod(vFace.z, 2.)));
      // 紙的纖維、面跟面之間黏起來的邊、一折一折的痕跡
      float near = 1. - smoothstep(9., 22., vZ);
      paper *= 1. + (h21(floor(vec2(vFace.x * 26., vFace.y * 38.) + vFace.z * 31.)) - .5) * .13 * near;
      float seam = min(vFace.x, 1. - vFace.x);
      paper *= 1. - .22 * (1. - smoothstep(.015, .05, seam)) * near;
      paper *= 1. - .1 * near * step(.94, fract(vFace.y * 5. + .5));
      // 毛筆字：前後寫願望，左右寫另一句
      float word = mod(vLook.x + step(.5, mod(vFace.z, 2.)) * 3., ${WISHES.length.toFixed(1)});
      vec2 q = vec2((vFace.x - .5) / .5 + .5, (vFace.y - .13) / .66);
      if (gl_FrontFacing && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) paper = mix(paper, vec3(.055, .03, .03), .92 * step(.5, texture2D(uWish, vec2((word + q.x) / ${WISHES.length.toFixed(1)}, q.y)).r));
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
      float sun = max(0., dot(n, uSun));
      vec3 day = uSky * (.7 + .3 * n.y) + uDay * (sun + .3 * max(0., dot(-n, uSun)));
      // 裡面的火：靠近底下最亮，紙像燈罩一樣整個透出來
      float g = (.52 + 1.25 * exp(-vFace.y * 2.6) + .3 * exp(-abs(vFace.x - .5) * 5.) * (1. - vFace.y)) * lit * flick;
      if (!gl_FrontFacing) g *= 1.25;
      // 晚上透出來的光偏暖橘，顏色還看得出來
      vec3 warm = mix(paper, vec3(1., .46, .13) * (.35 + .75 * dot(paper, vec3(.34))), .4 * step(1.2, uShine));
      c = paper * day + (warm * uGlow * .86 + paper.r * vec3(.3, .1, .015)) * g * uShine;
    }
    float fog = 1. - exp(-pow(uFogD * vZ, 2.));
    c = mix(c, uFog, fog * (1. - .72 * lit * step(1.2, uShine)));
    gl_FragColor = vec4(c, 1.);
  }`;
const VARY = 'varying vec3 vN, vFace, vA, vB; varying vec4 vLook; varying float vPart, vZ, vFade;';

export interface LanternBatch {
  mesh: InstancedMesh;
  // 第 i 盞：位置、哪一對顏色、哪個願望、亮度（0～1）；swing＝掛著會晃多少（公尺）
  put: (i: number, m: Matrix4, o?: { pair?: number; word?: number; lit?: number; swing?: number }) => void;
  light: (i: number, lit: number) => void;
  // 會動的：改完矩陣之後叫一次
  flush: () => void;
}
export interface FieldOptions {
  count: number;
  // 從哪一帶飄起來：中心、最近和最遠幾公尺、從多高飄到多高
  center: readonly [number, number];
  near: number; reach: number;
  low: number; high: number;
  // 風往哪邊（公尺／秒）
  wind?: readonly [number, number];
  scale?: number;
  // 白天剩多少（0～1）
  day?: number;
}
export interface Lanterns {
  batch: (count: number, detail?: boolean) => LanternBatch;
  field: (o: FieldOptions) => void;
  launches: (spots: readonly LaunchSpot[]) => Launches;
  setNight: (night: boolean) => void;
  // 每一幀叫一次
  update: (t: number) => void;
}
export interface LaunchSpot {
  // 放燈的地方（腳踩的高度）、兩個人站的方向（rotation.y）、多久放一盞、從第幾秒開始
  x: number; y: number; z: number; ry: number; period: number; off: number;
  // 讓路的時候兩個人各往旁邊退幾公尺（沿著 ry 的左右）
  aside?: number;
}
export interface Launches {
  // away：0 照常放燈，1 退到旁邊（火車要來）
  update: (t: number, away: number, camera: { x: number; y: number; z: number }) => void;
}

export function lanterns(kit: Kit, sun: readonly [number, number, number]): Lanterns {
  const { scene, keep } = kit;
  const wish = keep(wishTexture());
  const u = {
    uWish: { value: wish }, uDay: { value: new Color() }, uSky: { value: new Color() }, uSun: { value: new Vector3(...sun).normalize() }, uFog: { value: new Color() }, uGlow: { value: new Color() },
    uFogD: { value: 0 }, uTime: { value: 0 }, uShine: { value: 1 }, uMany: { value: 1 },
  };
  const placed = keep(new ShaderMaterial({
    side: DoubleSide, uniforms: u,
    vertexShader: `attribute vec3 aFace, aA, aB; attribute float aPart; attribute vec4 aLook; uniform float uTime; ${VARY}
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
        // 掛著的：從上面那條線晃
        float sway = aLook.w * (1. - position.y / ${LANTERN_H.toFixed(2)});
        w.x += sin(uTime * 1.25 + aLook.z * 20.) * sway; w.z += cos(uTime * 1.05 + aLook.z * 31.) * sway * .7;
        vN = normalize(mat3(instanceMatrix) * normal); vFace = aFace; vA = aA; vB = aB; vLook = aLook; vPart = aPart; vFade = 1.;
        vec4 v = viewMatrix * w; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: FRAG,
  }));
  const look = (count: number) => ({ a: new Float32Array(count * 3), b: new Float32Array(count * 3), l: new Float32Array(count * 4) });
  const dress = (g: BufferGeometry, k: ReturnType<typeof look>, live = false) => {
    const l = new InstancedBufferAttribute(k.l, 4);
    if (live) l.setUsage(DynamicDrawUsage);
    g.setAttribute('aA', new InstancedBufferAttribute(k.a, 3));
    g.setAttribute('aB', new InstancedBufferAttribute(k.b, 3));
    g.setAttribute('aLook', l);
    return l;
  };
  const tone = new Color();
  const colors = (k: ReturnType<typeof look>, i: number, pair: readonly [string, string]) => { tone.set(pair[0]).toArray(k.a, i * 3); tone.set(pair[1]).toArray(k.b, i * 3); };
  const r = seeded(715);

  const batch: Lanterns['batch'] = (count, detail = true) => {
    const g = keep(detail ? lanternGeometry(4, 7, true) : lanternGeometry(2, 5, false));
    const k = look(count);
    const l = dress(g, k, true);
    const mesh = new InstancedMesh(g, placed, count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    keep(mesh);
    for (let i = 0; i < count; i += 1) { mesh.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0)); k.l[i * 4 + 2] = r(); }
    return {
      mesh,
      put(i, m, o) {
        mesh.setMatrixAt(i, m);
        if (!o) return;
        colors(k, i, LANTERN_PAIRS[(o.pair ?? i) % LANTERN_PAIRS.length]!);
        k.l[i * 4] = o.word ?? i % WISHES.length;
        k.l[i * 4 + 1] = o.lit ?? 1;
        k.l[i * 4 + 3] = o.swing ?? 0;
        l.needsUpdate = true;
        g.getAttribute('aA').needsUpdate = true;
        g.getAttribute('aB').needsUpdate = true;
      },
      light(i, lit) { k.l[i * 4 + 1] = lit; l.needsUpdate = true; },
      flush() { mesh.instanceMatrix.needsUpdate = true; },
    };
  };

  const field: Lanterns['field'] = (o) => {
    const g = keep(lanternGeometry(2, 5, false));
    const k = look(o.count);
    const start = new Float32Array(o.count * 4);
    const move = new Float32Array(o.count * 3);
    for (let i = 0; i < o.count; i += 1) {
      // 近的少、遠的多，看起來一直延伸到天邊
      const d = o.near + (o.reach - o.near) * Math.sqrt((i + r()) / o.count);
      const a = i * 2.39996 + r() * 0.7;
      start.set([o.center[0] + Math.sin(a) * d, r(), o.center[1] + Math.cos(a) * d, r()], i * 4);
      move.set([0.42 + r() * 0.4, r() * 6.28, r()], i * 3);
      // 天上的多半是紅、橘、黃，透出來都是暖的
      colors(k, i, r() < 0.62 ? pick([['#f08a2a', '#e8602e'], ['#f6b045', '#f08a2a'], ['#e8502e', '#f6b945']] as const, r()) : pick(LANTERN_PAIRS, r()));
      k.l.set([Math.floor(r() * WISHES.length), 0.8 + r() * 0.35, r(), 0], i * 4);
    }
    dress(g, k);
    g.setAttribute('aStart', new InstancedBufferAttribute(start, 4));
    g.setAttribute('aMove', new InstancedBufferAttribute(move, 3));
    const day = o.day ?? 0.07;
    const m = keep(new ShaderMaterial({
      side: DoubleSide,
      uniforms: { ...u, uLow: { value: o.low }, uHigh: { value: o.high }, uWind: { value: new Vector3(o.wind?.[0] ?? 0.12, o.wind?.[1] ?? -0.06, o.scale ?? 1.1) }, uFew: { value: day } },
      vertexShader: `attribute vec3 aFace, aA, aB, aMove; attribute float aPart; attribute vec4 aLook, aStart; uniform float uTime, uLow, uHigh, uMany, uFew; uniform vec3 uWind; ${VARY}
        void main(){
          float span = (uHigh - uLow) / aMove.x;
          float k = fract(aStart.y + uTime / span);
          // 剛升起來慢慢變大，快到頂的時候越來越暗
          float s = uWind.z * smoothstep(0., .07, k) * step(aStart.w, mix(uFew, 1., uMany));
          float a = aMove.y + uTime * .11 * (aMove.z - .5);
          float tip = .07 * sin(uTime * .8 + aMove.y * 3.);
          vec3 p = position * s;
          p = vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a));
          p.x += p.y * tip;
          vec3 q = vec3(aStart.x, uLow + (uHigh - uLow) * k, aStart.z) + vec3(uWind.x, 0., uWind.y) * k * span;
          q.x += sin(uTime * .23 + aMove.y) * 1.3; q.z += cos(uTime * .19 + aMove.y * 1.7) * 1.3;
          vN = vec3(normal.x * cos(a) + normal.z * sin(a), normal.y, normal.z * cos(a) - normal.x * sin(a));
          vFace = aFace; vA = aA; vB = aB; vPart = aPart; vLook = vec4(aLook.x, aLook.y * (1. - .75 * smoothstep(.72, 1., k)), aLook.z, 0.);
          vFade = 1. - step(.995, k);
          vec4 v = viewMatrix * vec4(p + q, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
      fragmentShader: FRAG,
    }));
    const mesh = new InstancedMesh(g, m, o.count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    keep(mesh);
  };

  // ── 兩個人捧著一盞：點火 → 紙慢慢鼓起來、亮起來 → 放手 → 越飄越高 ──
  const HOLD = 6.5;
  const LIFE = 52;
  const launches: Lanterns['launches'] = (spots) => {
    const FLY = 4;
    const b = batch(spots.length * FLY);
    b.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const nr = seeded(63);
    const pads = spots.map((sp, j) => {
      const folks = ([-1, 1] as const).map((side, i) => {
        const seed = j * 7 + i * 3;
        const person = makePerson(lookColors(seed % 5, (seed + 2) % 6, { body: (j + i) % 2 ? 1 : 0, acc: [0, 4, 3, 0, 2, 1][(j * 2 + i) % 6]! }), 5 + seed);
        scene.add(person.group);
        keep(person);
        // 手臂：肩膀高度的那兩組，捧燈的時候往上舉
        const arms = (person.group.children[0]!.children as Group[]).filter((c) => c.type === 'Group' && Math.abs(c.position.y - 0.7) < 0.01);
        return { side, person, arms, raise: 0 };
      });
      const lamp: Lamp = { x: sp.x, y: sp.y + 1.6, z: sp.z, r: 0 };
      kit.lampsAt.push(lamp);
      return { sp, folks, lamp, clock: -sp.off, slot: 0, was: 0, flying: Array.from({ length: FLY }, () => ({ age: -1, sway: nr() * 9, dx: 0, dz: 0, turn: nr() * 6 })), dressed: -1 };
    });
    const o = new Object3D();
    let last = 0;
    const dress1 = (j: number, p: (typeof pads)[number]) => { const i = j * FLY + p.slot; o.scale.setScalar(0); o.updateMatrix(); b.put(i, o.matrix, { pair: Math.floor(nr() * LANTERN_PAIRS.length), word: Math.floor(nr() * WISHES.length), lit: 0 }); };
    return {
      update(t, away, camera) {
        const dt = last ? Math.min(0.1, Math.max(0, t - last)) : 0;
        last = t;
        pads.forEach((p, j) => {
          const { sp } = p;
          const [cx, cz] = [Math.cos(sp.ry), -Math.sin(sp.ry)];
          if (p.dressed !== p.slot) { dress1(j, p); p.dressed = p.slot; }
          // 火車要來了：已經點著的馬上放手，還沒點的先收起來
          const held = p.clock >= 0 && p.clock < HOLD;
          if (away > 0.05) { if (held && p.clock > 2.4) p.clock = HOLD; else if (p.clock < HOLD) p.clock = Math.min(p.clock, -1.5); }
          const before = p.clock;
          if (away < 0.05 || p.clock >= HOLD) p.clock += dt;
          if (before < HOLD && p.clock >= HOLD) {
            const f = p.flying[p.slot]!;
            Object.assign(f, { age: 0, dx: (nr() - 0.4) * 7, dz: (nr() - 0.6) * 8 });
            p.slot = (p.slot + 1) % FLY;
            p.flying[p.slot]!.age = -1;
          }
          if (p.clock > sp.period) p.clock = away > 0.05 ? -1.5 : 0;
          const lit = p.clock < 0 || p.clock >= HOLD ? 0 : smooth(0.8, 5, p.clock);
          // 捧著的
          let glow = 0;
          p.flying.forEach((f, i) => {
            const id = j * FLY + i;
            if (i === p.slot) {
              const up = p.clock < 0 || p.clock >= HOLD ? 0 : smooth(0, 1.1, p.clock);
              const puff = 0.72 + 0.28 * lit;
              o.position.set(sp.x, sp.y + 0.55 + 0.42 * up + Math.sin(t * 2.2) * 0.012 * lit, sp.z);
              o.rotation.set(0, sp.ry, Math.sin(t * 1.4 + j) * 0.02);
              o.scale.set(puff * up, (0.62 + 0.38 * lit) * up, puff * up);
              b.light(id, lit * 1.15);
              if (lit > glow) { glow = lit; Object.assign(p.lamp, { x: sp.x, y: sp.y + 1.35, z: sp.z }); }
            } else if (f.age >= 0) {
              f.age += dt;
              const a = f.age;
              const k = Math.min(1, a / LIFE);
              const h = 0.97 + 0.42 * a * smooth(0, 2.2, a) + 0.011 * a * a;
              const w = smooth(4, 16, a);
              o.position.set(sp.x + f.dx * w * (1 + k * 2) + Math.sin(a * 0.42 + f.sway) * 0.5 * w, sp.y + h, sp.z + f.dz * w * (1 + k * 2) + Math.cos(a * 0.35 + f.sway) * 0.5 * w);
              o.rotation.set(Math.sin(a * 0.9 + f.sway) * 0.05, sp.ry + a * 0.05, Math.cos(a * 0.8 + f.sway) * 0.05);
              o.scale.setScalar(a > LIFE ? 0 : 1 - 0.25 * k);
              b.light(id, 1.15 * (1 - smooth(0.8, 1, k)));
              if (a < 7 && 1 - a / 7 > glow) { glow = 1 - a / 7; Object.assign(p.lamp, { x: o.position.x, y: o.position.y + 0.35, z: o.position.z }); }
              // 貼到鏡頭前面的先不畫
              if (Math.hypot(o.position.x - camera.x, o.position.y + 0.5 - camera.y, o.position.z - camera.z) < 1.5) o.scale.setScalar(0);
            } else o.scale.setScalar(0);
            o.updateMatrix();
            b.put(id, o.matrix);
          });
          p.lamp.r = glow * 1.7;
          for (const q of p.folks) {
            const want = p.clock >= 0 && p.clock < HOLD && away < 0.05 ? 1 : 0;
            q.raise += (want - q.raise) * (1 - Math.exp(-dt * (p.clock >= HOLD ? 3 : 7)));
            const d = 0.6 + ((sp.aside ?? 2.3) - 0.6) * smooth(0, 1, away);
            const moving = away > 0.02 && away < 0.98;
            const [x, z] = [sp.x + cx * q.side * d, sp.z + cz * q.side * d];
            // 面對面捧燈；放手以後抬頭看，讓路的時候往外走
            const inward = Math.atan2(-cx * q.side, cz * q.side);
            q.person.update(x, sp.y, z, moving && away > p.was ? inward + Math.PI : inward, moving, t, t, dt);
            for (const g of q.arms) g.rotation.x += (-2.15 - g.rotation.x) * q.raise;
            const gap = Math.hypot(x - camera.x, z - camera.z);
            q.person.setOpacity(Math.min(1, Math.max(0, (gap - 0.7) / 1.1)));
          }
          p.was = away;
        });
        b.flush();
      },
    };
  };

  return {
    batch, field, launches,
    setNight(v) {
      u.uDay.value.set(v ? '#3c4a86' : '#fff0d6').multiplyScalar(v ? 0.25 : 0.62);
      u.uSky.value.set(v ? '#38427a' : '#dfeaf6').multiplyScalar(v ? 0.3 : 0.52);
      if (v) u.uGlow.value.setRGB(2.5, 1.42, 0.66); else u.uGlow.value.setRGB(0.5, 0.36, 0.2);
      u.uShine.value = v ? 1.25 : 0.55;
      u.uMany.value = v ? 1 : 0;
    },
    update(t) {
      u.uTime.value = t;
      if (scene.fog instanceof FogExp2) { u.uFog.value.copy(scene.fog.color); u.uFogD.value = scene.fog.density; }
    },
  };
}
