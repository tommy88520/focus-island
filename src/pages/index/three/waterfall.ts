// 立體實景共用的瀑布和流水：簾幕（waterfall：一格一格往下加速的水、岩壁露出來的縫、水花、水氣、彩虹、晚上的燈）和
// 會流的水面（flowWater：照每個點的流向流，瀑布腳下有白沫和一圈圈的波、水面倒映瀑布）。瀑布正面朝 +z。
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, FogExp2, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, ShaderMaterial, Vector4, type Scene } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import type { Geo } from './geo';
import { noise, smooth } from './path';
import { pick } from './textures';

type V3 = [number, number, number];
export interface FallsShape {
  // 簾幕中間的位置、水潭的高度、頂上的高度、半寬
  x: number; z: number; bottom: number; top: number; half: number;
}
export interface FallsOptions extends FallsShape {
  // 水往外衝多遠
  out?: number;
  // 白天的彩虹：圓心離瀑布中間多遠（右邊是正的）、往前幾公尺、半徑
  rainbow?: { dx: number; forward: number; r: number } | null;
}
// 岩唇的前後、水面的高低：簾幕和岩壁用同一個，才會貼在一起
export const lipAt = (u: number) => noise(u * 0.23, 2) * 1.1 + noise(u * 0.7, 8) * 0.4;
const ledge = (u: number, k: number) => 0.55 * smooth(0.28, 0.33, k + noise(u * 0.3, 11) * 0.06) + 0.7 * smooth(0.6, 0.65, k + noise(u * 0.27, 21) * 0.07);

// 每一格的顏色都跟著霧淡掉
const FOG = 'uniform vec3 uFog; uniform float uFogD; vec3 hazy(vec3 c, float d, float k){ return mix(c, uFog, (1. - exp(-pow(uFogD * d, 2.))) * k); }';
const HASH = `float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`;
const fogOf = () => ({ uFog: { value: new Color() }, uFogD: { value: 0 } });
const syncFog = (u: ReturnType<typeof fogOf>, scene: Scene) => { if (scene.fog instanceof FogExp2) { u.uFog.value.copy(scene.fog.color); u.uFogD.value = scene.fog.density; } };

export interface Falls { setNight: (night: boolean) => void; update: () => void }

export function waterfall(kit: Kit, o: FallsOptions): Falls {
  const { scene, keep, time, mobile } = kit;
  const H = o.top - o.bottom;
  const fog = fogOf();
  const light = { uTime: time, uLit: { value: new Color() }, uDeep: { value: new Color() }, uUp: { value: new Color() }, uSide: { value: new Color() }, uNight: { value: 0 }, ...fog };

  // ── 簾幕：上面幾排是翻過岩唇的水，底下越掉越往外 ──
  const sheet = (forward: number, spread: number) => {
    const NX = mobile ? 64 : 110;
    const NY = 26;
    const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
    for (let j = 0; j <= NY; j += 1) for (let i = 0; i <= NX; i += 1) {
      const u = -o.half * spread + (2 * o.half * spread * i) / NX;
      const lip = lipAt(u);
      if (j < 4) {
        // 上游流過來的那一小段
        const back = (4 - j) * 1.1;
        pos.push(o.x + u, o.top + 0.03 * (4 - j), o.z + lip + forward - back);
        uv.push(u, -back * 0.05);
      } else {
        const k = (j - 4) / (NY - 4);
        pos.push(o.x + u, o.top - H * k ** 1.25 - 0.02, o.z + lip + forward + (o.out ?? 1.5) * Math.sqrt(k) * 0.7 + ledge(u, k ** 1.25));
        uv.push(u, k ** 1.25);
      }
      if (i < NX && j < NY) { const a = j * (NX + 1) + i; idx.push(a, a + NX + 1, a + NX + 2, a, a + NX + 2, a + 1); }
    }
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  const curtain = (front: boolean) => keep(new ShaderMaterial({
    side: DoubleSide, uniforms: light,
    vertexShader: 'varying vec2 vU; varying float vZ; void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uTime, uNight; uniform vec3 uLit, uDeep, uUp, uSide; varying vec2 vU; varying float vZ; ${FOG} ${HASH}
      void main(){
        // 一條一條的水：離岩唇掉了多久就是什麼樣子，所以越下面拉得越長
        float col = floor(vU.x * ${front ? '4.5' : '6.'});
        float h = h21(vec2(col, ${front ? '3.' : '7.'}));
        float fall = sqrt(max(vU.y, 0.) * ${(H / 4.9).toFixed(3)});
        float p = (uTime - fall) * (2.6 + h * .9) + h * 37.;
        float s = h21(vec2(col, floor(p * 2.)));
        float s2 = h21(vec2(floor(vU.x * 1.7) + 91., floor(p * .9 + h)));
        // 哪裡水多、哪裡薄：露出後面的岩壁
        float edge = 1. - abs(vU.x) / ${o.half.toFixed(2)};
        float body = vn(vec2(vU.x * .42, 3.)) * .62 + vn(vec2(vU.x * 1.35, 9. + floor(uTime * .7) * .02)) * .38;
        float thick = smoothstep(0., .07, edge) * smoothstep(${front ? '.42, .72' : '.16, .4'}, body + .1 * (1. - vU.y));
        float a = thick * ${front ? '.62' : '1.25'} + (s - .5) * ${front ? '.9' : '.55'} - .12 * smoothstep(0., .5, vU.y);
        if (vU.y > .004 && a < ${front ? '.5' : '.34'}) discard;
        // 撞到岩層的地方濺白、頂上透著水色
        float hit = smoothstep(.05, 0., abs(vU.y - .34 + (vn(vec2(vU.x * .3, 11.)) - .5) * .12)) + smoothstep(.05, 0., abs(vU.y - .66 + (vn(vec2(vU.x * .27, 21.)) - .5) * .14));
        float white = .3 + .42 * s + .2 * s2 + .3 * hit * s2 + .3 * smoothstep(.72, 1., vU.y) - .42 * smoothstep(.09, 0., vU.y) ${front ? '+ .16' : ''};
        vec3 c = mix(uDeep, uLit, clamp(white, 0., 1.));
        // 晚上的燈：從水潭兩邊往上打
        float up = exp(-vU.y * -1.) * .37;
        c += (uUp * (.35 + .65 * smoothstep(-.2, .9, vU.y)) + uSide * exp(-pow((abs(vU.x) - ${(o.half * 0.62).toFixed(2)}) / 4.5, 2.)) * up) * (.35 + white) * uNight;
        gl_FragColor = vec4(hazy(c, vZ, .8), 1.);
      }`,
  }));
  scene.add(new Mesh(sheet(0, 1), curtain(false)), new Mesh(sheet(0.45, 0.97), curtain(true)));

  // ── 水花和水氣：一團一團從底下冒出來，全部在 GPU 上動 ──
  const r = seeded(4020);
  const SPLASH = mobile ? 44 : 84;
  const MIST = mobile ? 7 : 13;
  const puff = keep(new InstancedBufferGeometry());
  puff.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  puff.setIndex([0, 1, 2, 0, 2, 3]);
  const [at, how]: [number[], number[]] = [[], []];
  for (let i = 0; i < SPLASH + MIST; i += 1) {
    const big = i >= SPLASH;
    const u = ((((i * 0.618) % 1) + r() * 0.03) * 2 - 1) * o.half * 0.95;
    at.push(o.x + u, o.bottom + (big ? 1.2 + r() * 2 : 0.1), o.z + lipAt(u) + (o.out ?? 1.5) + (big ? 2.4 + r() * 3 : 0.9 + r() * 1.5), r());
    // 大小、往上多高、多快、多濃
    if (big) how.push(3.6 + r() * 2.8, 3 + r() * 4, 0.05 + r() * 0.03, 0.17);
    else how.push(0.7 + r() * 0.9, 1 + r() * 1.7, 0.42 + r() * 0.32, 0.72);
  }
  puff.setAttribute('aAt', new InstancedBufferAttribute(new Float32Array(at), 4));
  puff.setAttribute('aHow', new InstancedBufferAttribute(new Float32Array(how), 4));
  puff.instanceCount = SPLASH + MIST;
  const spray = new Mesh(puff, keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: NormalBlending, uniforms: light,
    vertexShader: `attribute vec4 aAt, aHow; uniform float uTime; varying vec2 vP; varying float vA, vS, vZ, vH;
      void main(){
        float k = fract(aAt.w + uTime * aHow.z);
        float s = aHow.x * (.45 + .75 * k);
        vec3 q = aAt.xyz + vec3(sin(aAt.w * 90. + uTime * .3) * aHow.x * .25, aHow.y * k * (1.6 - .6 * k), k * aHow.x * .5);
        vec4 v = viewMatrix * vec4(q, 1.); v.xy += position.xy * s * vec2(1.15, .85);
        vP = position.xy; vS = aAt.w; vA = aHow.w * sin(3.1416 * min(1., k * 1.15 + .02)); vZ = -v.z; vH = aHow.x;
        vA *= smoothstep(2., 7., vZ);
        gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uNight; uniform vec3 uLit, uUp; varying vec2 vP; varying float vA, vS, vZ, vH; ${FOG} ${HASH}
      void main(){
        vec2 c = floor(vP * vH * 5.) / (vH * 5.);
        float n = vn(c * 2.4 + vS * 41.) * .6 + vn(c * 5. + vS * 17.) * .4;
        float a = (1. - smoothstep(.3, 1., length(vP) + (n - .5) * .75)) * vA;
        if (a < .012) discard;
        gl_FragColor = vec4(hazy(uLit * (.93 + .12 * n) + uUp * uNight * .8, vZ, .7), a); }`,
  })));
  spray.frustumCulled = false;
  spray.renderOrder = 3;
  scene.add(spray);

  // ── 彩虹 ──
  let bow: Mesh | null = null;
  if (o.rainbow !== null) {
    const { dx, forward, r: R } = o.rainbow ?? { dx: o.half * 0.35, forward: 7, r: H * 0.95 };
    const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
    const N = 40;
    for (let i = 0; i <= N; i += 1) for (const k of [0, 1]) {
      const a = (i / N) * Math.PI * 0.94 + 0.03 * Math.PI;
      const q = R + (k - 0.5) * R * 0.16;
      pos.push(o.x + dx + Math.cos(a) * q, o.bottom - 0.5 + Math.sin(a) * q, o.z + forward);
      uv.push(i / N, k);
      if (i < N && k) { const b = i * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    }
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    bow = new Mesh(g, keep(new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: light,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vU;
        void main(){
          // 跟 2D 一樣六個顏色，邊緣暈開
          float b = vU.y * 6.; float i = floor(b), f = smoothstep(.2, .8, fract(b));
          vec3 cs[7]; cs[0] = vec3(.62, .4, 1.); cs[1] = vec3(.32, .6, 1.); cs[2] = vec3(.36, .92, .45); cs[3] = vec3(1., .95, .36); cs[4] = vec3(1., .62, .2); cs[5] = vec3(1., .3, .28); cs[6] = cs[5];
          vec3 c = i < 1. ? mix(cs[0], cs[1], f) : i < 2. ? mix(cs[1], cs[2], f) : i < 3. ? mix(cs[2], cs[3], f) : i < 4. ? mix(cs[3], cs[4], f) : i < 5. ? mix(cs[4], cs[5], f) : cs[5];
          float a = smoothstep(0., .2, vU.y) * smoothstep(1., .8, vU.y) * smoothstep(0., .16, vU.x) * smoothstep(1., .75, vU.x);
          gl_FragColor = vec4(c * 1.15, a * (.4 + .07 * sin(uTime * .4))); }`,
    })));
    bow.renderOrder = 4;
    scene.add(bow);
  }
  return {
    setNight(v) {
      light.uLit.value.set(v ? '#5f7fb4' : '#f6fbfb').multiplyScalar(v ? 0.62 : 1.02);
      light.uDeep.value.set(v ? '#122a52' : '#7fb6bc');
      light.uUp.value.set('#6fd0dc').multiplyScalar(0.62);
      light.uSide.value.set('#ffb469').multiplyScalar(1.25);
      light.uNight.value = v ? 1 : 0;
      if (bow) bow.visible = !v;
    },
    update() { syncFog(fog, scene); },
  };
}

// ── 岩壁：一層一層往外凸的岩層（跟水流的方向相反、往裡面斜），寬到兩邊的山裡 ──
export function fallsRock(g: Geo, o: FallsShape, wide: number, r: () => number, tones: readonly string[] = ['#8b8172', '#7a7164', '#968c7b', '#6c645a']): void {
  const NX = Math.round(wide * 1.5);
  const LAYERS = 11;
  const H = o.top - o.bottom + 1.5;
  const push = Array.from({ length: LAYERS }, () => r());
  const at = (i: number, j: number): V3 => {
    const u = -wide + (2 * wide * i) / NX;
    const k = j / (LAYERS * 2);
    const layer = Math.floor(j / 2);
    // 每一層上緣縮進去、下緣凸出來
    const step = ((j % 2 ? 0.15 : 0.62) + push[Math.min(LAYERS - 1, layer)]! * 0.35) * (0.7 + 0.6 * noise(u * 0.4, layer * 3.1));
    const side = Math.max(0, Math.abs(u) - o.half) * 0.42;
    return [o.x + u, o.top - 0.12 - H * k + (Math.abs(u) > o.half - 0.4 ? smooth(o.half - 0.4, o.half + 2.5, Math.abs(u)) * 1.7 * (1 - k) : 0), o.z + lipAt(u) - 0.75 + step + side + ledge(u, k) * 0.85 + noise(u * 1.3, layer * 1.7) * 0.22];
  };
  for (let j = 0; j < LAYERS * 2; j += 1) for (let i = 0; i < NX; i += 1) {
    const s = (i * 2 * wide) / NX / 3;
    const dark = j % 2 ? 0.62 : 0.94;
    g.quad([at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], [[s, -j * 0.22 - 0.22], [s + 0.44, -j * 0.22 - 0.22], [s + 0.44, -j * 0.22], [s, -j * 0.22]], [pick(tones, r())], [dark * 0.86, dark * 0.86, dark, dark], undefined, true);
  }
  // 岩唇上面一條，接到河床
  for (let i = 0; i < NX; i += 1) {
    const [a, b] = [at(i, 0), at(i + 1, 0)];
    g.quad([a, b, [b[0], b[1] + 0.02, o.z - 3], [a[0], a[1] + 0.02, o.z - 3]], [[0, 0], [0.4, 0], [0.4, 1], [0, 1]], [pick(tones, r())], [0.8], [0, 1, 0], true);
  }
}

// ── 會流的水面 ──
export interface FlowPoint { y: number; fx: number; fz: number; foam: number; deep: number }
export interface FlowWater { setNight: (night: boolean) => void; update: () => void; uniforms: { uSkyC: { value: Color }; uGlint: { value: Color } } }
// 範圍 [x0, x1, z0, z1]、格子多大、每一點的水（null＝沒有水）
export function flowWater(kit: Kit, box: readonly [number, number, number, number], step: number, at: (x: number, z: number) => FlowPoint | null, falls?: FallsShape): FlowWater {
  const { scene, keep, time } = kit;
  const [X0, X1, Z0, Z1] = box;
  const nx = Math.round((X1 - X0) / step);
  const nz = Math.round((Z1 - Z0) / step);
  const [pos, flow, idx]: [number[], number[], number[]] = [[], [], []];
  const id = new Map<number, number>();
  const vertex = (i: number, j: number): number | null => {
    const key = j * (nx + 1) + i;
    const had = id.get(key);
    if (had !== undefined) return had < 0 ? null : had;
    const [x, z] = [X0 + i * step, Z0 + j * step];
    const p = at(x, z);
    if (!p) { id.set(key, -1); return null; }
    const n = pos.length / 3;
    pos.push(x, p.y, z);
    flow.push(p.fx, p.fz, p.foam, p.deep);
    id.set(key, n);
    return n;
  };
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const [a, b, c, d] = [vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1)];
    if (a !== null && b !== null && c !== null && d !== null) idx.push(a, d, c, a, c, b);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aFlow', new Float32BufferAttribute(flow, 4));
  g.setIndex(idx);
  const fog = fogOf();
  const u = {
    uTime: time, uDeepC: { value: new Color() }, uShallow: { value: new Color() }, uFoam: { value: new Color() }, uSkyC: { value: new Color() }, uGlint: { value: new Color() }, uFallC: { value: new Color() },
    uFall: { value: new Vector4(falls?.x ?? 0, falls?.z ?? 0, falls?.half ?? 0, falls?.top ?? 0) }, ...fog,
  };
  const mesh = new Mesh(g, keep(new ShaderMaterial({
    uniforms: u,
    vertexShader: 'attribute vec4 aFlow; varying vec3 vW; varying vec4 vF; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vF = aFlow; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uDeepC, uShallow, uFoam, uSkyC, uGlint, uFallC; uniform vec4 uFall; varying vec3 vW; varying vec4 vF; ${FOG} ${HASH}
      // 沿著流向拉長的紋路
      float streak(vec2 p, vec2 dir){ vec2 q = vec2(dot(p, dir) * .55, dot(p, vec2(-dir.y, dir.x)) * 2.1); return vn(q) * .65 + vn(q * 2.3 + 7.) * .35; }
      void main(){
        vec3 v = vW - cameraPosition; float d = length(v);
        float px = max(.12, floor(d / 26.) * .12 + .12);
        vec2 cell = (floor(vW.xz / px) + .5) * px;
        float sp = length(vF.xy);
        vec2 dir = sp > .01 ? vF.xy / sp : vec2(0., 1.);
        // 兩張紋路輪流往前推，流向會轉彎也不會越拉越長
        float a = fract(uTime * .22), b = fract(uTime * .22 + .5);
        float w = abs(a - .5) * 2.;
        float n = mix(streak(cell - vF.xy * a * 4.5, dir), streak(cell - vF.xy * b * 4.5 + 31., dir), w);
        vec3 c = mix(uShallow, uDeepC, clamp(vF.w + (n - .5) * .55, 0., 1.));
        // 看得越平越像鏡子
        float fres = pow(1. - clamp(-v.y / d, 0., 1.), 3.);
        vec3 back = uSkyC;
        if (uFall.z > 0. && v.z < 0.) {
          float k = (uFall.y - vW.z) / v.z;
          float hx = vW.x + v.x * k - uFall.x + (n - .5) * 5., hy = vW.y - v.y * k;
          back = mix(back, uFallC, smoothstep(uFall.z, uFall.z * .8, abs(hx)) * step(hy, uFall.w + (n - .5) * 4.));
        }
        c = mix(c, back, clamp(fres * .8 + .06, 0., .72));
        // 波光
        c += uGlint * step(.79, n) * (.35 + .65 * h21(cell + floor(uTime * 3.)));
        // 白沫：岸邊、石頭旁邊一條一條，瀑布腳下整片翻白
        float f = vF.z;
        if (uFall.z > 0.) {
          float dz = vW.z - uFall.y;
          float in1 = smoothstep(uFall.z + 2., uFall.z - 2., abs(vW.x - uFall.x));
          f = max(f, in1 * smoothstep(8.5, 1.5, dz) * 1.05);
          float ring = sin(dz * 1.5 - uTime * 2.6 + vn(cell * .35) * 5.);
          f = max(f, in1 * smoothstep(19., 5., dz) * smoothstep(.6, 1., ring) * .72);
        }
        float foam = step(1. - f * .92, vn(cell * 1.6 - vF.xy * uTime * .9) * .55 + n * .5);
        c = mix(c, uFoam, foam * .86);
        gl_FragColor = vec4(hazy(c, d, .85), 1.);
      }`,
  })));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    uniforms: u,
    setNight(v) {
      u.uDeepC.value.set(v ? '#0b2a44' : '#1f7f7c');
      u.uShallow.value.set(v ? '#1d4c62' : '#5fb8ac');
      u.uFoam.value.set(v ? '#7fa6c4' : '#eef8f6').multiplyScalar(v ? 0.7 : 0.98);
      u.uSkyC.value.set(v ? '#2a3a6c' : '#b8dce0');
      u.uGlint.value.set(v ? '#22344c' : '#4c6a62').multiplyScalar(v ? 0.6 : 0.5);
      u.uFallC.value.set(v ? '#5ec4d4' : '#f0fafa').multiplyScalar(v ? 0.75 : 0.95);
    },
    update() { syncFog(fog, scene); },
  };
}
