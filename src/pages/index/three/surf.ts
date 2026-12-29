// 立體實景共用的浪：一波一波推向岸邊的海（ocean）、打上礁岩噴起來的水花（spray）、沖上岩石再沿著裂縫退回去的白沫（WASH，加在地面的材質裡）。
// 三個都用同一個 wave()：浪頭什麼時候到岸邊大家都一樣，水花才會剛好在浪打到的時候噴。全部在顯示卡上算，沒有每一幀的迴圈。
import {
  BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Mesh, NearestFilter, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3, Vector4, type Texture,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';

// 一波浪多久（秒）、兩波離多遠（公尺）
const PERIOD = 6.4;
const LENGTH = 9.5;
const f = (n: number) => n.toFixed(3);

// wave：p 在哪、d 離岸多遠 → x 第幾波、y 這一波過了多久（0 是浪頭，接近 1 是下一波的前緣）。force：那一波在這裡有多大（0～1）
export const SURF = `
float sHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sHash(i), sHash(i + vec2(1., 0.)), f.x), mix(sHash(i + vec2(0., 1.)), sHash(i + vec2(1., 1.)), f.x), f.y); }
vec2 wave(vec2 p, float d){ float c = uTime / ${f(PERIOD)} + d / ${f(LENGTH)} + sNoise(p * .045 + 40.) * 1.7; return vec2(floor(c), fract(c)); }
float force(vec2 p, float n){ return .22 + .78 * smoothstep(.3, .74, sNoise(p * .06 + vec2(mod(n, 61.) * 7.3 + 90., mod(n, 37.) * 3.1 + 50.))); }
`;
// 地面用的：a 是離海多遠（陸地是正的）、crack 是不是在裂縫裡 → x 濕的程度、y 白沫多少（0～1，拿去跟白沫的圖比）
export const WASH = `
vec2 wash(vec2 p, float a, float crack){
  vec2 w = wave(p, 0.);
  float k = force(p, w.x);
  float reach = k * 4.4 * smoothstep(0., .09, w.y) * (1. - smoothstep(.12, .8, w.y));
  float front = reach - a;
  float foam = smoothstep(0., .1, front) * mix(.95, .42 * (1. - w.y), smoothstep(.1, .9, front));
  // 水退掉之後，裂縫裡的白沫最慢走
  foam = max(foam, crack * k * smoothstep(4.2, 2.6, a) * smoothstep(.06, .14, w.y) * (1. - smoothstep(.35, .95, w.y)) * .85);
  return vec2(max(smoothstep(4.6, 2.2, a), smoothstep(0., .3, front)), foam);
}
`;

// 白沫的花紋：一圈一圈連起來的網子，亮度排過名次（門檻切在哪裡，就剛好有多少面積是白的）
export function laceTexture(): Texture {
  const N = 128;
  const C = 9;
  const r = seeded(608);
  const dots = Array.from({ length: C * C }, () => [r(), r()] as const);
  const v = new Float32Array(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    // 先扭一下，才不會太整齊
    const u = (i / N) * C + Math.sin((j / N) * Math.PI * 4) * 0.32;
    const w = (j / N) * C + Math.sin((i / N) * Math.PI * 6) * 0.26;
    let [a, b] = [9, 9];
    for (let dj = -1; dj <= 1; dj += 1) for (let di = -1; di <= 1; di += 1) {
      const [ci, cj] = [Math.floor(u) + di, Math.floor(w) + dj];
      const [dx, dy] = dots[((cj + C) % C) * C + ((ci + C) % C)]!;
      const d = Math.hypot(ci + dx - u, cj + dy - w);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    v[j * N + i] = a - b + r() * 0.1;
  }
  const order = Array.from(v.keys()).sort((p, q) => v[p]! - v[q]!);
  const data = new Uint8Array(N * N * 4);
  order.forEach((p, k) => { const c = Math.floor((k / (N * N)) * 255); data.set([c, c, c, 255], p * 4); });
  const t = new DataTexture(data, N, N);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = NearestFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const col = () => ({ value: new Color() });
export interface SurfColors {
  // 深水、岸邊的淺水、浪頭透光的顏色
  deep: string; shallow: string; crest: string;
  foam: string; foamShade: string;
  // 海面反射的天空：朝太陽的地平線、背對太陽的、頭頂
  hor: string; away: string; up: string;
  glint: readonly [number, number, number]; road: number;
  sun: readonly [number, number, number];
}
export interface OceanOptions {
  // 有起伏的那一塊 [x0, x1, z0, z1]（z0 是靠鏡頭那頭）、格子多大、海平面
  box: readonly [number, number, number, number]; step: number; y: number;
  // 離岸多遠（海是正的）
  shore: (x: number, z: number) => number;
  lace: Texture;
  reach?: number;
}
// ── 海：岸邊的浪頭會捲起來、變白；遠的是起伏的大海，朝太陽那邊一條閃閃的光 ──
export function ocean(kit: Kit, o: OceanOptions) {
  const { keep, scene, time } = kit;
  const u = {
    uTime: time, uLace: { value: o.lace }, uDeep: col(), uShallow: col(), uCrest: col(), uFoam: col(), uFoamShade: col(), uHor: col(), uAway: col(), uUp: col(), uGlint: { value: new Vector3() }, uRoad: { value: 1 }, uSun: { value: new Vector3(0, 0, -1) },
    // 燈塔的光掃過海面：xz 燈在哪、z 朝哪邊（弧度）、w 多亮
    uBeam: { value: new Vector4(0, 0, 0, 0) }, uBeamColor: col(),
  };
  const mat = keep(new ShaderMaterial({
    fog: false, uniforms: u,
    vertexShader: `uniform float uTime; attribute float aShore; attribute float aEdge; varying vec3 vW; varying float vD, vH; varying vec2 vG;
      ${SURF}
      float lift(vec2 p, float d){
        vec2 w = wave(p, d);
        float surf = pow(max(0., 1. - w.y / .8), 1.7) * force(p, w.x) + smoothstep(.8, 1., w.y) * force(p, w.x + 1.);
        float near = smoothstep(30., 9., d) * smoothstep(-2.5, 3., d);
        float swell = .2 * sin(dot(p, vec2(.23, .15)) + uTime * .95) + .14 * sin(dot(p, vec2(-.13, .36)) + uTime * 1.25) + .09 * sin(dot(p, vec2(.55, -.24)) - uTime * 1.7);
        return (surf * near * 1.15 + swell * (1. - .55 * near)) * aEdge;
      }
      void main(){
        vec2 p = position.xz; float h = lift(p, aShore);
        vG = vec2(lift(p + vec2(.7, 0.), aShore) - h, lift(p + vec2(0., .7), aShore) - h) / .7;
        vH = h; vD = aShore;
        vec4 w = modelMatrix * vec4(position + vec3(0., h, 0.), 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uRoad; uniform sampler2D uLace; uniform vec3 uDeep, uShallow, uCrest, uFoam, uFoamShade, uHor, uAway, uUp, uGlint, uSun, uBeamColor; uniform vec4 uBeam; varying vec3 vW; varying float vD, vH; varying vec2 vG;
      ${SURF}
      float toward(vec2 d){ return dot(normalize(d + 1e-5), normalize(uSun.xz)) * .5 + .5; }
      vec3 skyAt(vec3 d){ return mix(mix(uAway, uHor, smoothstep(.45, 1., toward(d.xz))), uUp, smoothstep(.02, .55, d.y)); }
      void main(){
        vec3 v = vW - cameraPosition; float dist = length(v); vec3 dir = v / dist;
        // 波紋一格一格的，遠的格子大一點才不會閃
        float lod = exp2(max(0., floor(log2(dist / 11.))));
        vec2 cs = vec2(.17) * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        // 白沫的格子細一點，遠遠看才不會變成一塊一塊的方塊
        vec2 fs = vec2(.09) * exp2(max(0., floor(log2(dist / 26.))));
        vec2 fp = (floor(vW.xz / fs) + .5) * fs;
        float gust = .4 + .6 * smoothstep(.25, .8, sNoise(p * .05 + uTime * .06));
        vec2 n = vec2(sin(p.x * 1.4 + p.y * .9 + uTime * 1.5) + .7 * sin(p.x * 3.3 - p.y * 2.1 - uTime * 2.3), sin(p.y * 1.7 - uTime * 1.3 + p.x * .6) + .7 * sin(p.y * 3.9 + p.x * 1.9 + uTime * 2.6)) * gust;
        vec3 N = normalize(vec3(-vG.x - n.x * .085, 1., -vG.y - n.y * .085));
        vec3 r = reflect(dir, N); r.y = abs(r.y);
        float to = toward(dir.xz);
        float fres = .05 + .7 * pow(1. - clamp(dot(-dir, N), 0., 1.), 3.4);
        vec3 body = mix(uShallow, uDeep, smoothstep(.5, 15., vD + sNoise(p * .16) * 5.));
        body *= .88 + .24 * step(.55, sHash(p + floor(uTime * .6)));
        // 浪頭很薄：太陽從後面透過來
        body = mix(body, uCrest, clamp(smoothstep(.22, 1.15, vH) * (.3 + .7 * to), 0., 1.) * .85);
        vec3 c = mix(body, skyAt(r), fres);
        // 太陽（月亮）的一條光
        float line = max(0., dot(normalize(v.xz), normalize(uSun.xz)));
        float road = pow(line, 46.) * .5 + pow(line, 420.) * 1.1;
        float tw = sHash(p * 1.7 + floor(uTime * 2.6) * 3.1);
        c += uGlint * uRoad * road * step(.74 - road * .32, tw) * (.55 + .45 * smoothstep(-.3, .3, n.y));
        c += uGlint * .3 * pow(line, 7.) * step(.982, tw);
        // 白沫：浪頭前面整片白、後面拖著網子一樣的花紋，貼著岩石的地方一直都有
        vec2 w = wave(p, vD);
        float zone = smoothstep(14., 6.5, vD);
        float back = force(p, w.x);
        float amt = zone * max(back * .78 * (1. - smoothstep(0., .66, w.y)), force(p, w.x + 1.) * smoothstep(.87, .97, w.y));
        amt = max(amt, zone * back * smoothstep(.09, .0, w.y));
        amt = max(amt, smoothstep(3.4, .1, vD) * (.34 + .42 * back * (1. - w.y)));
        amt = max(amt, .42 * smoothstep(.7, .9, sNoise(p * vec2(.12, .19) + vec2(uTime * .13, 0.))) * smoothstep(.05, .5, vH + .2) * smoothstep(12., 20., vD) * (1. - smoothstep(60., 190., dist)));
        float lace = texture2D(uLace, fp * .115 + vec2(sin(uTime * .21), uTime * .02) * .06).r;
        float foam = step(1. - amt * .97, lace);
        c = mix(c, mix(uFoamShade, uFoam, clamp(.35 + .5 * amt + .5 * to + vH * .3, 0., 1.)), foam * .94);
        // 燈塔的光
        vec2 fromL = vW.xz - uBeam.xy; float bl = length(fromL);
        float ba = dot(fromL / max(bl, .01), vec2(sin(uBeam.z), -cos(uBeam.z)));
        c += uBeamColor * uBeam.w * smoothstep(.988, .9995, ba) * smoothstep(9., 30., bl) * exp(-bl * .006) * (.4 + .6 * step(.4, tw) + foam);
        // 遠到海平線就融進天空
        c = mix(c, mix(uAway, uHor, smoothstep(.45, 1., to)), (1. - exp(-pow(dist / 520., 2.2))) * .82);
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const [X0, X1, Z0, Z1] = o.box;
  const [nx, nz] = [Math.round((X1 - X0) / o.step), Math.round((Z0 - Z1) / o.step)];
  const [pos, shore, edge, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    pos.push(x, 0, z);
    shore.push(o.shore(x, z));
    // 靠近這一塊的邊慢慢變平，跟外面的大海才接得起來
    const k = Math.min(1, Math.min(x - X0, X1 - x, Z0 - z, z - Z1) / 12);
    edge.push(k * k * (3 - 2 * k));
  }
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const a = j * (nx + 1) + i;
    // 陸地底下的不畫
    if (Math.max(shore[a]!, shore[a + 1]!, shore[a + nx + 1]!, shore[a + nx + 2]!) < -5) continue;
    idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aShore', new Float32BufferAttribute(shore, 1));
  g.setAttribute('aEdge', new Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  const near = new Mesh(g, mat);
  // 外面的大海：四塊平的
  const F = o.reach ?? 1100;
  const meshes = [near, ...([[-F, F, Z1, -F], [-F, X0, Z0, Z1], [X1, F, Z0, Z1], [-F, F, F, Z0]] as const).map(([a, b, c, d]) => {
    const q = keep(new PlaneGeometry(b - a, c - d).rotateX(-Math.PI / 2).translate((a + b) / 2, 0, (c + d) / 2));
    q.setAttribute('aShore', new Float32BufferAttribute([60, 60, 60, 60], 1));
    q.setAttribute('aEdge', new Float32BufferAttribute([0, 0, 0, 0], 1));
    return new Mesh(q, mat);
  })];
  for (const m of meshes) { m.position.y = o.y; m.frustumCulled = false; scene.add(m); }
  return {
    uniforms: u,
    set(c: SurfColors) {
      u.uDeep.value.set(c.deep); u.uShallow.value.set(c.shallow); u.uCrest.value.set(c.crest); u.uFoam.value.set(c.foam); u.uFoamShade.value.set(c.foamShade);
      u.uHor.value.set(c.hor); u.uAway.value.set(c.away); u.uUp.value.set(c.up);
      u.uGlint.value.set(...c.glint);
      u.uRoad.value = c.road;
      u.uSun.value.set(...c.sun).normalize();
    },
  };
}

// ── 水花 ──
export interface Splash {
  x: number; y: number; z: number;
  // 離岸多遠（跟 ocean 的 shore 同一個，浪到的時間才對）、朝海的方向、多高（1 大約 3 公尺）
  d: number; nx: number; nz: number; power: number;
}
// 浪打到的那一下，一把水珠往上噴、散開、掉回海裡，再加幾團白白的水霧
export function spray(kit: Kit, spots: readonly Splash[], each = 60) {
  const { keep, scene, time, mobile } = kit;
  const n = mobile ? Math.round(each * 0.45) : each;
  const u = { uTime: time, uLit: col(), uShade: col() };
  const mat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: u,
    // 每一顆的資料放在矩陣裡：[位置, 離岸多遠][朝海的方向, 多高, 是不是水霧][三個亂數]
    vertexShader: `uniform float uTime; varying vec2 vP; varying float vA, vK, vS;
      ${SURF}
      void main(){
        vec3 at = instanceMatrix[0].xyz; vec2 sea = instanceMatrix[1].xy; vec3 r = instanceMatrix[2].xyz;
        float mist = instanceMatrix[1].w;
        vec2 w = wave(at.xz, instanceMatrix[0].w);
        float k = smoothstep(.42, .95, force(at.xz, w.x)) * instanceMatrix[1].z;
        float t = w.y * ${f(PERIOD)} - r.z * .28;
        // 中間的噴得最高，兩邊低，像一把扇子
        float off = r.y * 2. - 1.;
        float up = (4.4 + 5.6 * r.x) * (1. - .45 * off * off) * sqrt(max(k, 0.)) * mix(1., .72, mist);
        float g = mix(8.5, 4.2, mist);
        vec2 side = vec2(-sea.y, sea.x);
        vec3 q = at;
        q.xz += side * off * (.7 + 1.9 * t) + sea * (.2 - (r.z - .35) * 2.2 * t);
        q.y += up * t - .5 * g * t * t;
        float on = step(0., t) * step(.04, k) * step(at.y - .7, q.y) * step(t, 2.8);
        float size = mix(.035 + .075 * r.z * r.z, (.3 + .4 * r.z) * (.6 + .9 * t), mist);
        vP = uv * 2. - 1.; vK = mist; vS = r.x;
        vA = on * mix(1., .8 * (1. - smoothstep(.5, 1.7, t)), mist);
        vec4 c = viewMatrix * vec4(q, 1.); c.xy += position.xy * 2. * size * on;
        gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform vec3 uLit, uShade; varying vec2 vP; varying float vA, vK, vS;
      void main(){
        // 水霧也是一格一格的，邊邊碎碎的，不是一顆圓球
        vec2 q = mix(vP, (floor(vP * 14.) + .5) / 14., vK);
        float rag = fract(sin(dot(floor(vP * 14.) + floor(vS * 40.), vec2(12.9898, 78.233))) * 43758.5);
        float a = vA * mix(1., (1. - smoothstep(.35, 1., length(q) + rag * .3)) * (.6 + .4 * rag), vK);
        if (a < .02) discard;
        gl_FragColor = vec4(mix(uShade, uLit, .6 + .4 * q.y), a); }`,
  }));
  const mesh = keep(new InstancedMesh(keep(new PlaneGeometry(1, 1)), mat, spots.length * n));
  const r = seeded(911);
  const a = mesh.instanceMatrix.array;
  spots.forEach((s, i) => {
    for (let k = 0; k < n; k += 1) a.set([s.x, s.y, s.z, s.d, s.nx, s.nz, s.power, k % 3 === 0 ? 1 : 0, r(), r(), r(), 0, 0, 0, 0, 1], (i * n + k) * 16);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  return { set(lit: string, shade: string) { u.uLit.value.set(lit); u.uShade.value.set(shade); } };
}
