// 立體實景共用的雲：雲海（cloudSea）、日出和星空的天空（dawnSky）、日出光暈（sunGlow）、林間的霧（mistBanks）、斜斜的光束（lightShafts）。
// 都是自己算光的 shader：顏色用 set() 換日夜，不受場景的燈和霧影響。
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, NormalBlending, PlaneGeometry,
  RepeatWrapping, ShaderMaterial, SphereGeometry, Vector3, type PerspectiveCamera, type Texture,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { paint } from './textures';

const col = () => ({ value: new Color() });
const num = (value: number) => ({ value });

// ── 天空和雲海共用的顏色 ──
export interface AirColors {
  top: string; mid: string;
  // 地平線：朝太陽那邊、背對太陽那邊
  hor: string; away: string;
  // 太陽（月亮）附近的光、天上的雲絲、圓盤（可以大於 1）
  glow: string; streak: string; disk: readonly [number, number, number];
  // 圓盤半徑（弧度）、在哪個方向
  size: number; at: readonly [number, number, number];
  // 雲海：照到光、陰影、團跟團之間的縫、朝太陽的邊緣
  lit: string; shade: string; deep: string; rim: string;
  stars: number;
}
export function airUniforms(kit: Kit) {
  return {
    uTime: kit.time, aTop: col(), aMid: col(), aHor: col(), aAway: col(), aGlow: col(), aStreak: col(), aDisk: { value: new Vector3() }, aSun: { value: new Vector3(0, 0, -1) }, aSize: num(0.03), aStars: num(0),
    cLit: col(), cShade: col(), cDeep: col(), cRim: col(),
    // 站在霧裡：整片天空慢慢變成霧的顏色（0～1）
    aMist: num(0), aMistColor: col(),
    // 銀河那一圈的軸（銀河在跟它垂直的地方）
    aMilky: { value: new Vector3(0.33, 1.05, -0.32) },
  };
}
export type Air = ReturnType<typeof airUniforms>;
export function setAir(u: Air, c: AirColors): void {
  u.aTop.value.set(c.top); u.aMid.value.set(c.mid); u.aHor.value.set(c.hor); u.aAway.value.set(c.away); u.aGlow.value.set(c.glow); u.aStreak.value.set(c.streak);
  u.aDisk.value.set(...c.disk);
  u.aSun.value.set(...c.at).normalize();
  u.aSize.value = c.size;
  u.aStars.value = c.stars;
  u.cLit.value.set(c.lit); u.cShade.value.set(c.shade); u.cDeep.value.set(c.deep); u.cRim.value.set(c.rim);
}

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .5 + vn(p * 2.03 + 7.) * .27 + vn(p * 4.1 + 3.) * .15 + vn(p * 8.3) * .08; }`;
const AIR = `uniform vec3 aHor, aAway, aSun;
float towardSun(vec3 d){ return dot(normalize(d.xz + 1e-5), normalize(aSun.xz)) * .5 + .5; }
vec3 horizonAt(vec3 d){ return mix(aAway, aHor, smoothstep(.3, 1., towardSun(d))); }`;

// ── 天空：漸層、朝太陽的雲絲、圓盤和一圈圈的光、星星和銀河 ──
export function dawnSky(kit: Kit, air: Air): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, transparent: true, fog: false, uniforms: air,
    // 永遠畫在最遠的地方
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `${AIR}${NOISE}
      uniform vec3 aTop, aMid, aGlow, aStreak, aDisk, aMistColor, cShade, aMilky; uniform float aSize, aStars, aMist, uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float az = atan(d.x, -d.z), y = max(d.y, 0.);
        // 雲絲一格一格的（像素風）
        vec2 cell = floor(vec2(az, y) * 240.) / 240.;
        float g = clamp(dot(d, aSun), -1., 1.);
        float ang = acos(g);
        float to = towardSun(d);
        vec3 c = mix(horizonAt(d), aMid, smoothstep(.0, .2, y));
        c = mix(c, aTop, smoothstep(.1, .55, y));
        // 離圓盤越近越亮
        c += aGlow * (exp(-ang * 3.2) * .2 + exp(-ang * 9.) * .42 + exp(-max(0., ang - aSize) * 34.) * .7);
        // 長長的雲絲：底下被太陽照亮
        float n = fbm(vec2(cell.x * 2.2 + uTime * .004, cell.y * 21. + cell.x * 1.4));
        float n2 = fbm(vec2(cell.x * 5. - uTime * .006 + 9., cell.y * 46.));
        // 正南方角度從 π 跳到 -π：東南那一段慢慢換成接得上的，才沒有接縫
        float turn = smoothstep(2.2, 3.1, az);
        if (turn > 0.) {
          float cx = floor((az - 6.283185) * 240.) / 240.;
          n = mix(n, fbm(vec2(cx * 2.2 + uTime * .004, cell.y * 21. + cx * 1.4)), turn);
          n2 = mix(n2, fbm(vec2(cx * 5. - uTime * .006 + 9., cell.y * 46.)), turn);
        }
        float m = smoothstep(.5, .78, n * .7 + n2 * .35) * smoothstep(.05, .13, y) * (1. - smoothstep(.42, .7, y));
        c = mix(c, aStreak * (.62 + .8 * pow(to, 5.)), m * mix(.75, .22, step(.01, aStars)));
        // 銀河：斜斜的一條，裡面星星特別密，中間有暗的塵埃帶
        if (aStars > .01) {
          vec3 pole = normalize(aMilky);
          float b = dot(d, pole);
          vec3 e1 = normalize(cross(pole, vec3(0., 1., 0.)));
          float along = atan(dot(d, cross(pole, e1)), dot(d, e1));
          vec2 q = floor(vec2(along, b) * 210.) / 210.;
          float cloud = fbm(vec2(q.x * 6., q.y * 11.) + 4.);
          float band = exp(-pow(b / (.09 + .08 * cloud), 2.));
          float lane = smoothstep(.36, .62, fbm(vec2(q.x * 9., q.y * 22.) + 11.)) * exp(-pow((b + .012) / .06, 2.));
          float milky = band * (.42 + .62 * smoothstep(.25, .8, cloud)) * (1. - .72 * lane);
          float rise = smoothstep(.0, .12, d.y);
          // 銀河裡細細的星塵
          float dust = step(.86, h21(floor(vec2(along, b) * 420.))) * band;
          c += aStars * rise * (milky * mix(vec3(.12, .17, .38), vec3(.36, .3, .4), smoothstep(.3, .9, milky)) + dust * (1. - .6 * lane) * vec3(.2, .23, .34));
          vec2 sc = vec2(az * max(.25, cos(asin(clamp(d.y, -1., 1.)))), d.y) * 235.;
          vec2 id = floor(sc);
          float k = h21(id);
          float many = .9905 - .02 * band;
          float tw = .65 + .35 * sin(uTime * (1. + 2. * h21(id + 3.)) + k * 900.);
          c += aStars * step(many, k) * smoothstep(.0, .1, d.y) * tw * (.22 + 2.1 * pow(h21(id + 7.), 5.)) * mix(vec3(.75, .86, 1.2), vec3(1.2, 1., .8), h21(id + 1.));
        }
        // 圓盤
        float disk = 1. - smoothstep(aSize * .94, aSize, ang);
        if (aStars > .01) disk *= .86 + .14 * step(.5, vn(d.xy * 90. + 5.));
        c = mix(c, aDisk, disk);
        // 地平線下面：雲縫裡看到的是雲的影子，不是亮亮的天空
        c = mix(c, mix(cShade, horizonAt(d), .35), 1. - smoothstep(-.07, -.02, d.y));
        c = mix(c, aMistColor, aMist);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const dome = new Mesh(kit.keep(new SphereGeometry(60, 40, 24)), mat);
  dome.renderOrder = -9;
  dome.frustumCulled = false;
  dome.onBeforeRender = (_r, _s, camera) => { dome.position.copy((camera as PerspectiveCamera).position); dome.updateMatrixWorld(); dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld); };
  kit.scene.add(dome);
  return dome;
}

// ── 雲的起伏圖：一顆顆大小不同的圓頂疊起來（像花椰菜）。R 高度，G、B 斜率 ──
const SLOPE = 44;
function puffMap(): DataTexture {
  const N = 256;
  const h = new Float32Array(N * N);
  const r = seeded(2216);
  for (const [cells, amp] of [[6, 0.68], [13, 0.24], [29, 0.08]] as const) {
    const dots = Array.from({ length: cells * cells }, () => ({ x: r(), y: r(), a: 0.45 + r() * 0.55, w: 0.72 + r() * 0.5 }));
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
      const [u, v] = [(i / N) * cells, (j / N) * cells];
      const [cu, cv] = [Math.floor(u), Math.floor(v)];
      let best = 0;
      for (let dv = -1; dv <= 1; dv += 1) for (let du = -1; du <= 1; du += 1) {
        const p = dots[((cv + dv + cells) % cells) * cells + ((cu + du + cells) % cells)]!;
        const d2 = ((cu + du + p.x - u) ** 2 + (cv + dv + p.y - v) ** 2) / (p.w * p.w);
        if (d2 < 1) best = Math.max(best, p.a * (1 - d2) ** 0.62);
      }
      h[j * N + i]! += best * amp;
    }
  }
  const data = new Uint8Array(N * N * 4);
  const at = (i: number, j: number) => h[((j + N) % N) * N + ((i + N) % N)]!;
  const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v * 255)));
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const dx = ((at(i + 1, j) - at(i - 1, j)) * N) / 2;
    const dy = ((at(i, j + 1) - at(i, j - 1)) * N) / 2;
    data.set([byte(at(i, j)), byte(0.5 + dx / SLOPE), byte(0.5 + dy / SLOPE), 255], (j * N + i) * 4);
  }
  const t = new DataTexture(data, N, N);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export interface CloudSeaOptions {
  // 看的人在哪（格子靠近這裡比較密）、雲海平均的高度
  x: number; z: number; y: number;
  // 朝哪邊鋪（跟鏡頭一樣：0 是 -z、往右是正）、左右各多開（弧度）、多遠
  yaw: number; spread: number; reach: number;
  // 一團雲多大、起伏多高（公尺）、流動多快（公尺／秒）
  puff?: number; lift?: number; speed?: number;
  // 陸地的高度：雲碰到山坡的地方慢慢變薄
  land?: (x: number, z: number) => number;
}
// 一整片雲海：扇形的格子從遠畫到近、半透明疊起來，雲團的邊緣是柔的
export function cloudSea(kit: Kit, air: Air, o: CloudSeaOptions) {
  const { puff = 24, lift = 8, speed = 0.8 } = o;
  const [R, A] = kit.mobile ? [92, 150] : [128, 220];
  const pos: number[] = [];
  const land: number[] = [];
  const idx: number[] = [];
  const r0 = 5;
  for (let j = 0; j <= R; j += 1) {
    // 從最遠的一圈開始：後面的先畫
    const d = r0 * (o.reach / r0) ** (1 - j / R);
    for (let i = 0; i <= A; i += 1) {
      const a = o.yaw - o.spread + (2 * o.spread * i) / A;
      const [x, z] = [o.x + Math.sin(a) * d, o.z - Math.cos(a) * d];
      pos.push(x, o.y, z);
      land.push(o.land ? Math.max(-60, o.land(x, z) - o.y) : -60);
      if (i < A && j < R) { const q = j * (A + 1) + i; idx.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
    }
  }
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aLand', new Float32BufferAttribute(land, 1));
  g.setIndex(idx);
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide,
    uniforms: { ...air, uMap: { value: kit.keep(puffMap()) }, uLift: num(lift), uTile: num(puff * 6), uSpeed: num(speed), uReach: num(o.reach), uShow: num(1) },
    vertexShader: `attribute float aLand; uniform sampler2D uMap; uniform float uTime, uLift, uTile, uSpeed; varying vec3 vW; varying float vH, vOver;
      void main(){
        vec2 p = position.xz; float t = uTime * uSpeed;
        float h1 = texture2D(uMap, (p + vec2(t, t * .35)) / uTile).r;
        float h2 = texture2D(uMap, (p.yx + vec2(-t * .45, t * .7)) / (uTile * 3.1) + .37).r;
        float h3 = texture2D(uMap, (p + vec2(t * 1.5, -t * .3)) / (uTile * .31) + .11).r;
        vH = h1 * .5 + h2 * .5;
        float y = uLift * (h1 * .62 + h2 * .95 + h3 * .12 - .72);
        vOver = y - aLand;
        vec4 w = modelMatrix * vec4(position + vec3(0., y, 0.), 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${AIR}
      uniform sampler2D uMap; uniform float uTime, uLift, uTile, uSpeed, uReach, uShow; uniform vec3 cLit, cShade, cDeep, cRim; varying vec3 vW; varying float vH, vOver;
      vec2 slope(vec2 uv){ return (texture2D(uMap, uv).gb - .5) * ${SLOPE.toFixed(1)}; }
      void main(){
        vec2 p = vW.xz; float t = uTime * uSpeed;
        vec3 v = cameraPosition - vW; float d = length(v); v /= d;
        // 三層起伏的斜率加起來就是法線
        vec2 g = slope((p + vec2(t, t * .35)) / uTile) * .62 / uTile;
        g += slope((p.yx + vec2(-t * .45, t * .7)) / (uTile * 3.1) + .37).yx * .95 / (uTile * 3.1);
        vec2 fuv = (p + vec2(t * 1.5, -t * .3)) / (uTile * .31) + .11;
        float fine = 1. - smoothstep(60., 260., d);
        g += slope(fuv) * .09 / (uTile * .31) * fine;
        vec2 fuv2 = (p + vec2(t * 2.1, t * .4)) / (uTile * .11);
        g += slope(fuv2) * .012 / (uTile * .11) * (1. - smoothstep(20., 90., d));
        vec3 n = normalize(vec3(-g.x * uLift, 1., -g.y * uLift));
        float to = towardSun(-v);
        // 光穿過雲：背面也不會全黑
        float lit = smoothstep(-.12, .82, dot(n, normalize(aSun + vec3(0., .24, 0.))));
        float high = smoothstep(.22, .72, vH + (texture2D(uMap, fuv).r - .4) * .16 * fine);
        vec3 c = mix(cShade, cLit, lit * (.2 + .8 * high));
        c = mix(cDeep, c, .12 + .88 * high);
        // 朝太陽的方向：雲頂的邊鑲一圈金光，往太陽拉出一條亮的
        float edge = pow(1. - clamp(dot(n, v), 0., 1.), 2.);
        c += cRim * (edge * high * (.1 + .9 * pow(to, 5.)) * .55 + pow(to, 26.) * lit * .34);
        vec3 hor = horizonAt(-v);
        c = mix(c, hor, 1. - exp(-pow(d / (uReach * .66), 2.)));
        // 輪廓的地方淡掉：一團一團才是軟的
        float a = mix(smoothstep(.0, .06 + .42 * v.y, dot(n, v)), 1., smoothstep(60., 190., d));
        a *= smoothstep(-.4, 4.2, vOver) * smoothstep(6., 16., d) * (1. - smoothstep(uReach * .86, uReach, d));
        gl_FragColor = vec4(c, a * uShow);
      }`,
  }));
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -7;
  mesh.matrixAutoUpdate = false;
  kit.scene.add(mesh);
  return { mesh, show: (k: number) => { mat.uniforms.uShow!.value = k; mesh.visible = k > 0.01; } };
}

// ── 一片片永遠朝著鏡頭的軟東西（霧、飄著的雲、光束），一次畫完 ──
export interface Bank { x: number; y: number; z: number; w: number; h: number; p: number; k?: number }
function sprites(list: readonly Bank[]): BufferGeometry {
  const g = new BufferGeometry();
  const [at, size, corner, idx]: number[][] = [[], [], [], []];
  list.forEach((b, i) => {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { at!.push(b.x, b.y, b.z); size!.push(b.w, b.h, b.p, b.k ?? 1); corner!.push(u, v); }
    idx!.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  g.setAttribute('position', new Float32BufferAttribute(at!, 3));
  g.setAttribute('aSize', new Float32BufferAttribute(size!, 4));
  g.setAttribute('uv', new Float32BufferAttribute(corner!, 2));
  g.setIndex(idx!);
  return g;
}
// 一朵雲的樣子：下面平、上面一團團（alpha 是厚度、紅色是亮度）
function wispTexture(): Texture {
  const t = new CanvasTexture(paint(128, 64, (c, r) => {
    const img = c.createImageData(128, 64);
    const dots = Array.from({ length: 34 }, () => { const x = 16 + r() * 96; const top = 1 - ((x - 64) / 56) ** 2; return { x, y: 44 - r() * 26 * top, r: 5 + r() * 12 * (0.5 + 0.5 * top) }; });
    for (let y = 0; y < 64; y += 1) for (let x = 0; x < 128; x += 1) {
      let a = 0;
      let lit = 0;
      for (const d of dots) { const q = 1 - ((x - d.x) ** 2 + (y - d.y) ** 2) / (d.r * d.r); if (q > 0) { a += q * 0.55; lit = Math.max(lit, q * 0.5 + ((d.y - y) / d.r) * 0.5); } }
      const edge = Math.min(1, x / 12, (127 - x) / 12, y / 6, (63 - y) / 12);
      const v = Math.round(255 * Math.min(1, Math.max(0.25, 0.45 + lit)));
      img.data.set([v, v, v, Math.round(255 * Math.min(1, a) * edge)], (y * 128 + x) * 4);
    }
    c.putImageData(img, 0, 0);
  }, 77));
  t.magFilter = LinearFilter;
  return t;
}
// 霧、飄過的雲。near：離鏡頭幾公尺以內淡掉；drift：飄多遠（公尺）
export function mistBanks(kit: Kit, list: readonly Bank[], o: { near?: number; drift?: number; order?: number } = {}) {
  const near = o.near ?? 9;
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: NormalBlending, side: DoubleSide,
    uniforms: { uTime: kit.time, uMap: { value: kit.keep(wispTexture()) }, uColor: col(), uDark: col(), uOpacity: num(0.3), uNear: num(near), uDrift: num(o.drift ?? 2.4) },
    vertexShader: `attribute vec4 aSize; uniform float uTime, uDrift; varying vec2 vUv; varying float vD, vK;
      void main(){
        vec3 c = position + vec3(sin(uTime * .06 + aSize.z), sin(uTime * .11 + aSize.z * 2.) * .12, cos(uTime * .05 + aSize.z * 1.7)) * uDrift;
        vec3 to = cameraPosition - c; vD = length(to); vK = aSize.w * (.75 + .25 * sin(uTime * .17 + aSize.z * 3.));
        vec3 right = normalize(vec3(to.z, 0., -to.x));
        vUv = vec2(step(.5, fract(aSize.z * 7.3)) > .5 ? 1. - uv.x : uv.x, uv.y);
        vec3 w = c + right * (uv.x - .5) * aSize.x + vec3(0., (uv.y - .5) * aSize.y, 0.);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uColor, uDark; uniform float uOpacity, uNear; varying vec2 vUv; varying float vD, vK;
      void main(){ vec4 t = texture2D(uMap, vUv); float a = t.a * uOpacity * vK * smoothstep(uNear * .45, uNear * 1.6, vD); if (a < .004) discard; gl_FragColor = vec4(mix(uDark, uColor, t.r), a); }`,
  }));
  const mesh = new Mesh(kit.keep(sprites(list)), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = o.order ?? 0;
  kit.scene.add(mesh);
  return { mesh, set(color: string | Color, dark: string | Color, opacity: number) { (mat.uniforms.uColor!.value as Color).set(color); (mat.uniforms.uDark!.value as Color).set(dark); mat.uniforms.uOpacity!.value = opacity; mesh.visible = opacity > 0.004; } };
}

// ── 斜斜照進來的光束：x、y、z 是照到地上的點，w 寬、h 長；dir 是往太陽的方向 ──
export function lightShafts(kit: Kit, list: readonly Bank[], dir: readonly [number, number, number]) {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { uTime: kit.time, uDir: { value: new Vector3(...dir).normalize() }, uColor: col(), uOpacity: num(0.1) },
    vertexShader: `attribute vec4 aSize; uniform float uTime; uniform vec3 uDir; varying vec2 vUv; varying float vD, vK;
      void main(){
        vec3 mid = position + uDir * aSize.y * .5; vec3 to = cameraPosition - mid;
        vec3 side = normalize(cross(uDir, to));
        vec3 w = position + side * (uv.x - .5) * aSize.x * (.8 + .5 * uv.y) + uDir * uv.y * aSize.y;
        vD = distance(cameraPosition, w); vUv = uv; vK = aSize.w * (.6 + .4 * sin(uTime * .31 + aSize.z));
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uTime; varying vec2 vUv; varying float vD, vK;
      void main(){
        float x = sin(vUv.x * 3.14159); float strand = .72 + .28 * sin(vUv.x * 19. + vK * 40.);
        float a = x * x * strand * smoothstep(0., .12, vUv.y) * (1. - smoothstep(.45, 1., vUv.y)) * vK * uOpacity * smoothstep(1.5, 6., vD) * exp(-vD * .022);
        gl_FragColor = vec4(uColor * a, 1.); }`,
  }));
  const mesh = new Mesh(kit.keep(sprites(list)), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  kit.scene.add(mesh);
  return { mesh, set(color: string, opacity: number) { (mat.uniforms.uColor!.value as Color).set(color); mat.uniforms.uOpacity!.value = opacity; mesh.visible = opacity > 0.004; } };
}

// ── 日出光暈：蓋在山稜線前面的一圈光和放射的光芒（樹和人會擋住它）──
export function sunGlow(kit: Kit, air: Air, distance = 220, size = 230) {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    uniforms: { ...air, uK: num(1), uRays: num(1) },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE}
      uniform vec3 aGlow; uniform float uK, uRays, uTime; varying vec2 vP;
      void main(){
        float r = length(vP); float a = atan(vP.y, vP.x);
        // 兩層慢慢轉的光芒，往上的比較長
        float ray = vn(vec2(a * 5.5 + uTime * .02, 3.)) * vn(vec2(a * 12. - uTime * .03, 8.));
        float up = .55 + .45 * smoothstep(-.3, .8, vP.y);
        float halo = exp(-r * 9.) * .85 + exp(-r * 3.4) * .3;
        float k = (halo + uRays * smoothstep(.12, .6, ray) * exp(-r * 2.7) * .55 * up) * (1. - smoothstep(.7, 1., r));
        gl_FragColor = vec4(aGlow * k * uK, 1.);
      }`,
  }));
  const mesh = new Mesh(kit.keep(new PlaneGeometry(1, 1)), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.scale.setScalar(size);
  kit.scene.add(mesh);
  return {
    mesh,
    update(camera: PerspectiveCamera, k: number, rays = 1) {
      mesh.visible = k > 0.01;
      mat.uniforms.uK!.value = k;
      mat.uniforms.uRays!.value = rays;
      mesh.position.copy(camera.position).addScaledVector(air.aSun.value, distance);
      mesh.lookAt(camera.position);
    },
  };
}
