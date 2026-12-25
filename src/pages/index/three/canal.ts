// 立體實景共用的運河：早晨／夜晚的天空、會倒映整座城的水面（晚上的燈光一格一格拉長）、貼著石牆的水花、船尾的水痕、頭翹起來的小船。
// 用法：const sky = canalSky(kit); const water = canalWater(kit, sky, { edges })；要倒映的網格叫 mirrored(mesh)；
// update 裡 water.setY(水面高度)、water.boats 放船的位置，船尾就有水痕。
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, HalfFloatType, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3,
  Vector4, WebGLRenderTarget, type Object3D,
} from 'three';
import type { Kit } from './engine';
import type { Geo } from './geo';

// 倒影只拍這一層的東西
export const MIRROR = 1;
export const mirrored = <T extends Object3D>(o: T): T => { o.layers.enable(MIRROR); return o; };

// ── 天空：地平線的暖色、一條條的薄雲、太陽或月亮、星星。水面用同一個函式 ──
const SKY = `
uniform vec3 cTop, cMid, cHor, cAway, cCloud, cDisk, cHalo, uDisk; uniform float uStars, uSize, uTime;
float ch(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1., 0.)), f.x), mix(ch(i + vec2(0., 1.)), ch(i + vec2(1., 1.)), f.x), f.y); }
vec3 skyAt(vec3 d, float full){
  float y = max(d.y, 0.);
  float g = max(0., dot(d, uDisk));
  float side = dot(normalize(d.xz + 1e-5), normalize(uDisk.xz)) * .5 + .5;
  vec3 c = mix(mix(cAway, cHor, smoothstep(.1, 1., side)), cMid, smoothstep(0., .25, y));
  c = mix(c, cTop, smoothstep(.14, .75, y));
  // 薄雲：從頭頂的平面看過去，越靠近地平線越扁
  vec2 p = d.xz / (y + .16);
  float n = cn(p * vec2(.75, 2.9) + uTime * .012) * .5 + cn(p * vec2(2.1, 6.6) - uTime * .016) * .3 + cn(p * vec2(6., 15.) + 3.) * .2;
  float m = smoothstep(.5, .6, n) * .5 + smoothstep(.6, .68, n) * .5;
  c = mix(c, cCloud, m * smoothstep(.03, .12, y) * (1. - smoothstep(.45, .8, y)) * .62);
  c += cHalo * (pow(g, 6.) * .14 + pow(g, 60.) * .3 + pow(g, 600.) * .55);
  if (full > .5) {
    c = mix(c, cDisk, smoothstep(uSize - .00016, uSize, g));
    vec3 q = floor(d * 210.);
    float s = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    c += uStars * step(.9982, s) * smoothstep(.05, .3, y) * vec3(.85, .92, 1.1) * (.65 + .35 * sin(uTime * 2. + s * 9000.));
  }
  return c;
}`;
export interface CanalSkyColors { top: string; mid: string; hor: string; away: string; cloud: string; halo: string; disk: readonly [number, number, number]; at: readonly [number, number, number]; size: number }
const color = () => ({ value: new Color() });
export function canalSky(kit: Kit) {
  const u = { cTop: color(), cMid: color(), cHor: color(), cAway: color(), cCloud: color(), cDisk: color(), cHalo: color(), uDisk: { value: new Vector3(0, 1, 0) }, uStars: { value: 0 }, uSize: { value: 0.9994 }, uTime: kit.time };
  const mat = kit.keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, transparent: true, fog: false, uniforms: u,
    // 永遠跟著鏡頭、畫在最遠的地方
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `${SKY}\nvarying vec3 vDir; void main(){ gl_FragColor = vec4(skyAt(normalize(vDir), 1.), 1.); }`,
  }));
  const dome = new Mesh(kit.keep(new SphereGeometry(60, 32, 20)), mat);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  kit.scene.add(dome);
  return {
    u,
    set(c: CanalSkyColors, night: boolean) {
      u.cTop.value.set(c.top); u.cMid.value.set(c.mid); u.cHor.value.set(c.hor); u.cAway.value.set(c.away); u.cCloud.value.set(c.cloud); u.cHalo.value.set(c.halo);
      u.cDisk.value.setRGB(...c.disk);
      u.uDisk.value.set(...c.at).normalize();
      u.uSize.value = c.size;
      u.uStars.value = night ? 1 : 0;
    },
  };
}
export type CanalSky = ReturnType<typeof canalSky>;

// stretch：倒影上下拉多長；mirror：從上往下看的時候映出幾成；gain：燈光在水裡亮幾倍
export interface CanalColors { deep: string; shallow: string; glint: string; foam: string; stretch: number; mirror: number; gain: number }
export interface WaterOptions {
  // 石牆的水線：[x0, z0, x1, z1]，水在「從頭往尾看」的右手邊
  edges?: readonly (readonly [number, number, number, number])[];
  // 倒影的解析度（畫面的幾倍）；手機自動減半
  sharp?: number;
}
export const WAKES = 5;
// 一整片水：從水面下倒著拍一次，再照波紋一格一格地扭；越亮的燈拉得越長
export function canalWater(kit: Kit, sky: CanalSky, o: WaterOptions = {}) {
  const { keep, scene, mobile } = kit;
  const rt = keep(new WebGLRenderTarget(4, 4, { type: HalfFloatType }));
  const texM = new Matrix4();
  // 船：x、z、往哪邊開（單位向量）；快慢 0 就沒有水痕
  const boats = Array.from({ length: WAKES }, () => new Vector4(0, 0, 0, 1));
  const speeds = new Array<number>(WAKES).fill(0);
  // 晚上近處的燈在水裡拉成長長一條：[x, y, z, 亮度]、顏色
  const STREAKS = mobile ? 7 : 14;
  const streaks = Array.from({ length: STREAKS }, () => new Vector4(0, 0, 0, 0));
  const hues = Array.from({ length: STREAKS }, () => new Color());
  const mat = keep(new ShaderMaterial({
    fog: false,
    uniforms: { ...sky.u, uLamp: { value: streaks }, uHue: { value: hues }, uRef: { value: rt.texture }, uTex: { value: texM }, deep: color(), shallow: color(), glint: color(), foam: color(), uStretch: { value: 0.02 }, uMirror: { value: 0.36 }, uGain: { value: 1 }, uBoats: { value: boats }, uGo: { value: speeds } },
    vertexShader: 'uniform mat4 uTex; varying vec3 vW; varying vec4 vRef; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vRef = uTex * w; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY}
      uniform sampler2D uRef; uniform vec3 deep, shallow, glint, foam; uniform float uStretch, uMirror, uGain; uniform vec4 uBoats[${WAKES}]; uniform float uGo[${WAKES}]; uniform vec4 uLamp[${STREAKS}]; uniform vec3 uHue[${STREAKS}]; varying vec3 vW; varying vec4 vRef;
      void main(){
        vec3 v = vW - cameraPosition; float d = length(v); vec3 dir = v / d;
        // 波紋一格一格的，遠的格子大一點才不會閃
        float lod = exp2(max(0., floor(log2(d / 9.))));
        float cs = .15 * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        float gust = .45 + .55 * cn(p * .13 + uTime * .06);
        vec2 n = vec2(sin(p.x * 1.4 + p.y * .9 + uTime * 1.2) + .7 * sin(p.x * 3.3 - p.y * 2.4 - uTime * 1.8), sin(p.y * 1.9 - uTime * 1.1 + p.x * .6) + .7 * sin(p.y * 4.7 + p.x * 1.7 + uTime * 2.1)) * gust;
        // 每格自己上下晃：燈光在水裡被拉成一條
        float h = ch(p);
        float swing = abs(fract(h + uTime * (.12 + h * .14)) * 2. - 1.) * 2. - 1.;
        float near = clamp(13. / d, .16, 1.15);
        vec2 uv = vRef.xy / vRef.w + vec2(n.x * .0032, n.y * .005) * near;
        float off = swing * uStretch * near;
        vec4 a = texture2D(uRef, clamp(uv + vec2(0., off), .002, .998));
        vec4 b = texture2D(uRef, clamp(uv - vec2(0., off * 1.8), .002, .998));
        vec4 ref = mix(a, b, .4);
        ref.rgb = max(ref.rgb, max(a.rgb, b.rgb) * .72);
        // 亮的（燈、窗）在水裡更亮一點
        ref.rgb *= 1. + (uGain - 1.) * smoothstep(.5, 1.4, max(ref.r, max(ref.g, ref.b)));
        vec3 r = normalize(vec3(dir.x + n.x * .025, max(.01, -dir.y + n.y * .035), dir.z));
        vec3 mirror = ref.rgb + skyAt(r, 0.) * (1. - clamp(ref.a, 0., 1.));
        float fres = mix(uMirror, .95, pow(1. - clamp(-dir.y, 0., 1.), 2.1));
        vec3 body = mix(deep, shallow, smoothstep(.25, .85, cn(p * .22 + 7.) + n.y * .06));
        body *= .93 + .12 * step(.55, ch(p + floor(uTime * .6)));
        vec3 c = mix(body, mirror, fres);
        c += foam * .16 * step(.972, ch(p * 1.3 + floor(uTime * .9)));
        // 太陽、月亮的一條光
        float line = max(0., dot(normalize(v.xz), normalize(uDisk.xz)));
        float tw = ch(p * 1.7 + floor(uTime * 2.4));
        c += glint * (pow(line, 80.) * .5 + pow(line, 700.)) * step(.66 - pow(line, 200.) * .3, tw) * (1. - ref.a * .9);
        // 燈：左右窄、上下很長，一格一格碎開
        vec2 fwd = normalize(v.xz); float steep = -dir.y / max(.001, length(dir.xz)); float bit = ch(p * 1.9 + floor(uTime * 1.6));
        for (int i = 0; i < ${STREAKS}; i++) {
          if (uLamp[i].w <= 0.) continue;
          vec2 l = uLamp[i].xz - p; float far = max(.3, length(l));
          float side = (fwd.x * l.y - fwd.y * l.x) / far + n.x * .012;
          float up = atan(uLamp[i].y - vW.y, far) - atan(steep);
          float k = step(0., dot(fwd, l)) * exp(-side * side * 420. - up * up * 6.);
          c += uHue[i] * uLamp[i].w * k * step(bit, .12 + k * .75);
        }
        // 船尾的水痕：兩條往外張開，中間一道
        for (int i = 0; i < ${WAKES}; i++) {
          vec2 q = p - uBoats[i].xy; float back = -dot(q, uBoats[i].zw); float across = abs(dot(q, vec2(uBoats[i].w, -uBoats[i].z)));
          float on = step(-2.2, back) * smoothstep(9., 1., back) * uGo[i];
          float arm = smoothstep(.22, .04, abs(across - .42 - max(0., back) * .26));
          c = mix(c, foam, on * arm * step(.35, ch(p + floor(uTime * 3.))) * .55);
        }
        c = mix(c, skyAt(vec3(dir.x, 0., dir.z), 0.), 1. - exp(-pow(d * .0031, 2.2)));
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const plane0 = keep(new PlaneGeometry(1500, 1500));
  plane0.rotateX(-Math.PI / 2);
  const mesh = new Mesh(plane0, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  // 貼著牆的水花：一格一格，忽寬忽窄
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const [x0, z0, x1, z1] of o.edges ?? []) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const [nx, nz] = [(-(z1 - z0) / len) * 0.4, ((x1 - x0) / len) * 0.4];
    const k = pos.length / 3;
    pos.push(x0, 0, z0, x1, 0, z1, x1 + nx, 0, z1 + nz, x0 + nx, 0, z0 + nz);
    uv.push(k, 0, k + len, 0, k + len, 1, k, 1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const foamMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: 2, uniforms: { uTime: kit.time, foam: mat.uniforms.foam! },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 foam; varying vec2 vU;
      void main(){ float u = floor(vU.x * 7.) / 7.; float w = .22 + .2 * sin(u * 1.7 + uTime * 1.3) + .16 * sin(u * 4.1 - uTime * .9); if (floor(vU.y * 5.) / 5. > w) discard; gl_FragColor = vec4(foam, .5); }`,
  }));
  const strip = new BufferGeometry();
  strip.setAttribute('position', new Float32BufferAttribute(pos, 3));
  strip.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  strip.setIndex(idx);
  const lap = new Mesh(keep(strip), foamMat);
  lap.frustumCulled = false;
  scene.add(lap);

  // 倒影：跟 three 的 Reflector 一樣的算法，只拍 MIRROR 那一層
  const cam = new PerspectiveCamera();
  cam.layers.set(MIRROR);
  const [C, N, target, rot, old] = [new Vector3(), new Vector3(0, 1, 0), new Vector3(), new Matrix4(), new Color()];
  const [plane, clip, q, size] = [new Plane(), new Vector4(), new Vector4(), new Vector2()];
  let lit = false;
  mesh.onBeforeRender = (renderer, sc, camera) => {
    const main = camera as PerspectiveCamera;
    const to = renderer.getRenderTarget();
    const Y = mesh.position.y;
    if (!lit) { lit = true; sc.traverse((x) => { if ((x as { isLight?: boolean }).isLight) x.layers.enable(MIRROR); }); }
    if (to) size.set(to.width, to.height); else renderer.getDrawingBufferSize(size);
    const k = (o.sharp ?? 0.5) * (mobile ? 0.5 : 1);
    rt.setSize(Math.max(4, Math.round(size.x * k)), Math.max(4, Math.round(size.y * k)));
    C.setFromMatrixPosition(main.matrixWorld);
    rot.extractRotation(main.matrixWorld);
    cam.position.set(C.x, 2 * Y - C.y, C.z);
    target.set(0, 0, -1).applyMatrix4(rot).add(C);
    target.y = 2 * Y - target.y;
    cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N);
    cam.lookAt(target);
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(main.projectionMatrix);
    texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // 水面以下的不拍
    plane.setFromNormalAndCoplanarPoint(N, target.set(0, Y, 0)).applyMatrix4(cam.matrixWorldInverse);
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
  return {
    mat,
    boats,
    speeds,
    // 挑鏡頭前面最近的幾盞；遠的先淡掉，換燈的時候才不會跳
    glows(lamps: readonly { x: number; y: number; z: number; hue: string }[], camera: PerspectiveCamera, power: number) {
      const R = mobile ? 32 : 46;
      const [x, z, e] = [camera.position.x, camera.position.z, camera.matrixWorld.elements];
      const ahead = (l: { x: number; z: number }) => -(l.x - x) * e[8] - (l.z - z) * e[10] > -1;
      const near = power > 0 ? lamps.filter(ahead).map((l) => ({ l, d: Math.hypot(l.x - x, l.z - z) })).filter((q) => q.d < R).sort((a, b) => a.d - b.d).slice(0, STREAKS) : [];
      const last = near.length === STREAKS ? near[STREAKS - 1]!.d : R;
      streaks.forEach((q, i) => {
        const at = near[i];
        if (!at) { q.w = 0; return; }
        q.set(at.l.x, at.l.y, at.l.z, power * Math.min(1, (last - at.d) / 6));
        hues[i]!.set(at.l.hue);
      });
    },
    set(c: CanalColors) {
      for (const k of ['deep', 'shallow', 'glint', 'foam'] as const) (mat.uniforms[k]!.value as Color).set(c[k]);
      mat.uniforms.uStretch!.value = c.stretch;
      mat.uniforms.uMirror!.value = c.mirror;
      mat.uniforms.uGain!.value = c.gain;
    },
    setY(y: number) { mesh.position.y = y; lap.position.y = y + 0.012; },
  };
}

// ── 地上的光暈：燈腳下一圈暖光（引擎只點亮最近幾盞燈，遠的靠這個）。[x, y, z, 半徑, 亮度] ──
export function glowDiscs(kit: Kit, at: readonly (readonly [number, number, number, number, number])[], tint: string): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d');
  if (c) {
    const img = c.createImageData(32, 32);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) {
      const a = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5);
      img.data.set([255, 255, 255, Math.round(a * a * 255)], (y * 32 + x) * 4);
    }
    c.putImageData(img, 0, 0);
  }
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  at.forEach(([x, y, z, r, k], i) => {
    pos.push(x - r, y, z + r, x + r, y, z + r, x + r, y, z - r, x - r, y, z - r);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let j = 0; j < 4; j += 1) col.push(k, k, k);
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new Mesh(g, kit.keep(new MeshBasicMaterial({ map: kit.keep(new CanvasTexture(canvas)), color: tint, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  m.renderOrder = 1;
  kit.scene.add(m);
  return m;
}

// ── 小船：船頭朝 +z，水線在 y = 0；兩頭翹起來，船頭捲一個貝殼 ──
type V3 = [number, number, number];
export interface HullOptions { len: number; beam: number; depth: number; color: string; trim: string; floor?: string; bow?: number; stern?: number; deck?: number }
export function hull(g: Geo, o: HullOptions): void {
  const { len, beam, depth, bow = 0.62, stern = 0.34 } = o;
  const floor = o.deck ?? 0.16;
  const N = 14;
  const half = (t: number) => (beam / 2) * Math.max(0.03, 1 - Math.abs(t) ** 2.7) ** 0.72;
  const top = (t: number) => depth + (t > 0 ? t ** 3.2 * bow : (-t) ** 3.2 * stern);
  const low = (t: number) => -0.3 + Math.abs(t) ** 4 * (0.3 + depth * 0.7);
  const at = (i: number) => (i / N) * 2 - 1;
  const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [at(i), at(i + 1)];
    const [za, zb] = [(a * len) / 2, (b * len) / 2];
    for (const s of [-1, 1]) {
      const [ha, hb] = [half(a) * s, half(b) * s];
      const side = (p: V3, q: V3, r: V3, t: V3, c: string, k: number[]) => (s > 0 ? g.quad([p, q, r, t], uv, [c], k) : g.quad([q, p, t, r], uv, [c], k));
      // 外側（上半顏色亮、下半收進水裡）、內側、船緣
      side([ha, top(a) * 0.45, za], [ha * 0.66, low(a), za], [hb * 0.66, low(b), zb], [hb, top(b) * 0.45, zb], o.color, [0.72, 0.5, 0.5, 0.72]);
      side([ha, top(a), za], [ha, top(a) * 0.45, za], [hb, top(b) * 0.45, zb], [hb, top(b), zb], o.color, [1, 0.8, 0.8, 1]);
      const [ia, ib] = [ha * 0.86, hb * 0.86];
      side([ib, top(b), zb], [ib * 0.86, Math.min(floor, top(b)), zb], [ia * 0.86, Math.min(floor, top(a)), za], [ia, top(a), za], o.floor ?? '#a87a4e', [0.9, 0.6, 0.6, 0.9]);
      side([ha * 1.04, top(a) + 0.05, za], [hb * 1.04, top(b) + 0.05, zb], [ib, top(b) + 0.05, zb], [ia, top(a) + 0.05, za], o.trim, [1]);
      side([ha * 1.04, top(a) + 0.05, za], [ha * 1.04, top(a) - 0.05, za], [hb * 1.04, top(b) - 0.05, zb], [hb * 1.04, top(b) + 0.05, zb], o.trim, [0.86]);
    }
    const [fa, fb] = [half(a) * 0.76, half(b) * 0.76];
    g.quad([[-fa, floor, za], [-fb, floor, zb], [fb, floor, zb], [fa, floor, za]], [[0, 0], [0, 1], [1, 1], [1, 0]], [o.floor ?? '#a87a4e'], [i % 2 ? 0.86 : 0.94], [0, 1, 0]);
  }
  // 船頭的貝殼捲：一圈一圈往裡面收
  const [y, z] = [depth + bow, len / 2];
  for (let i = 0; i < 9; i += 1) {
    const a = -0.6 + i * 0.62;
    const r = 0.2 - i * 0.017;
    g.box(0, y + 0.12 + Math.sin(a) * r, z + 0.02 + Math.cos(a) * r - 0.06, 0.13 - i * 0.004, 0.11, 0.11, { color: o.trim });
  }
}
