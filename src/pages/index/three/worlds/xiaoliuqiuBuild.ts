// 小琉球自己的東西：會透光的海（水面上下都能看、穿過去不破圖）、水裡的霧和光紋、綠蠵龜、珊瑚礁的魚、花瓶岩、珊瑚礁崖、椰子樹、沙灘和棧道的東西。
// 水面在 y = 0。每種材質都算「視線有多長一段在水裡」，所以鏡頭在水上、水裡用同一套，穿過水面的時候顏色是連續的。
import {
  AdditiveBlending, BackSide, BufferGeometry, CapsuleGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial,
  PlaneGeometry, Points, ShaderMaterial, SphereGeometry, Vector3, Vector4, type Material, type Object3D, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb } from '../build';
import type { Kit } from '../engine';
import type { Geo } from '../geo';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import { Soft, type Swim } from './aquariumBuild';
import { CLIFF, VASE, cliffIn, groundY, inland } from './xiaoliuqiuPath';

export type V3 = [number, number, number];
type Rand = () => number;

// ═══ 顏色：白天的沙灘、黃昏的棧道、晚上，各一組；水裡也是 ═══
export interface Palette {
  // 天空：頂、中間、太陽那邊的地平線、另一邊的地平線、太陽旁邊的光、雲亮面、雲暗面
  top: string; mid: string; hor: string; away: string; glow: string; cloud: string; shade: string;
  // 水面：淺的地方、深的地方、反光、浪花
  body: string; blue: string; glint: string; foam: string;
  // 水裡：往下看、平平看、往上看、光紋、深處東西的顏色
  deep: string; flat: string; bright: string; caus: string; tint: string;
  // 太陽（光、畫面上的位置）、環境光、空氣
  sun: string; sunI: number; sky: string; ground: string; hemi: number; fog: string; fogD: number;
  disk: [number, number, number]; diskSize: number; at: V3; clouds: number;
}
const u = <T>(value: T) => ({ value });
export function makeSea(time: { value: number }) {
  return {
    uTime: time,
    sTop: u(new Color()), sMid: u(new Color()), sHor: u(new Color()), sAway: u(new Color()), sGlow: u(new Color()), sCloud: u(new Color()), sShade: u(new Color()), sDisk: u(new Color()), sAt: u(new Vector3()), sSize: u(0.999), sNight: u(0), sPuff: u(1),
    uBody: u(new Color()), uBlue: u(new Color()), uGlint: u(new Color()), uFoam: u(new Color()),
    uDeep: u(new Color()), uFlat: u(new Color()), uBright: u(new Color()), uCausC: u(new Color()), uTint: u(new Color()),
    uAir: u(new Color()), uAirD: u(0.002), uMurk: u(0.05), uIn: u(0), uLift: u(0), uVase: u(new Vector3(VASE.x, VASE.z, 2.1)), uBoat: u(new Vector4(0, 999, 0, 1)), uGo: u(0),
  };
}
export type Sea = ReturnType<typeof makeSea>;
const [ca, cb] = [new Color(), new Color()];
const mixC = (to: Color, a: string, b: string, k: number) => to.copy(ca.set(a)).lerp(cb.set(b), k);
const [va, vb] = [new Vector3(), new Vector3()];
// 兩組顏色之間（k 0～1）
export function setSea(s: Sea, a: Palette, b: Palette, k: number, night: boolean): void {
  mixC(s.sTop.value, a.top, b.top, k); mixC(s.sMid.value, a.mid, b.mid, k); mixC(s.sHor.value, a.hor, b.hor, k); mixC(s.sAway.value, a.away, b.away, k); mixC(s.sGlow.value, a.glow, b.glow, k);
  mixC(s.sCloud.value, a.cloud, b.cloud, k); mixC(s.sShade.value, a.shade, b.shade, k);
  mixC(s.uBody.value, a.body, b.body, k); mixC(s.uBlue.value, a.blue, b.blue, k); mixC(s.uGlint.value, a.glint, b.glint, k); mixC(s.uFoam.value, a.foam, b.foam, k);
  mixC(s.uDeep.value, a.deep, b.deep, k); mixC(s.uFlat.value, a.flat, b.flat, k); mixC(s.uBright.value, a.bright, b.bright, k); mixC(s.uCausC.value, a.caus, b.caus, k); mixC(s.uTint.value, a.tint, b.tint, k);
  mixC(s.uAir.value, a.fog, b.fog, k);
  s.uAirD.value = a.fogD + (b.fogD - a.fogD) * k;
  s.sDisk.value.setRGB(...a.disk).lerp(cb.setRGB(...b.disk), k);
  s.sAt.value.copy(va.set(...a.at).normalize()).lerp(vb.set(...b.at).normalize(), k).normalize();
  s.sSize.value = a.diskSize + (b.diskSize - a.diskSize) * k;
  s.sPuff.value = a.clouds + (b.clouds - a.clouds) * k;
  s.sNight.value = night ? 1 : 0;
}

const LIB = `uniform float uTime, uMurk, uIn, uLift, uAirD; uniform vec3 uBody, uBlue, uGlint, uFoam, uDeep, uFlat, uBright, uCausC, uTint, uAir, uVase; uniform vec4 uBoat; uniform float uGo;
uniform vec3 sTop, sMid, sHor, sAway, sGlow, sCloud, sShade, sDisk, sAt; uniform float sSize, sNight, sPuff;
float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
// 水裡往某個方向看到底的顏色：下面深、上面亮，太陽那邊再亮一點
vec3 waterCol(vec3 d){
  vec3 c = mix(uDeep, uFlat, smoothstep(-.75, .02, d.y));
  c = mix(c, uBright, smoothstep(.0, .75, d.y) * .8);
  return c + uBright * pow(max(0., dot(d, sAt)), 5.) * .22;
}
// 水面折射下來的光紋：一格一格的
float caus(vec2 w){
  vec2 q = floor(w * 18.) / 18.;
  vec2 p = mod(q * 1.55, 6.28318) - 250.; vec2 i = p; float c = 1.; float tt = uTime * .55 + 20.;
  for (int n = 0; n < 4; n++) {
    float t = tt * (1. - 3.5 / float(n + 1));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005)));
  }
  return pow(abs(1.17 - pow(c / 4., 1.4)), 7.);
}
// 岸邊的水一漲一退
float swash(vec2 p, float dep){ return (sin(uTime * .8 + p.x * .17 + p.y * .1) * .6 + sin(uTime * .53 - p.x * .08 + 1.) * .4) * .1 * exp(-max(dep, 0.) * .45); }
// 小船旁邊的水花：船身一圈、後面拉開的兩道
float wake(vec2 p){ vec2 b = p - uBoat.xy; float al = dot(b, uBoat.zw), sd = abs(b.x * uBoat.w - b.y * uBoat.z);
  float hull = smoothstep(.32, 0., abs(length(vec2(sd / 1.12, al / 3.)) - 1.) * 1.4) * (.35 + uGo * .4);
  float back = max(0., -al - 1.6); float v = smoothstep(.34 + back * .05, 0., abs(sd - .75 - back * .2)) * step(.01, back) * exp(-back * .15) * uGo;
  return max(hull, max(v, smoothstep(.8, .1, sd) * step(.01, back) * exp(-back * .22) * uGo * .55)); }
vec3 bodyAt(float dep){ return mix(uBody, uBlue, smoothstep(1.6, 7.5, dep)); }
// 視線有一段在水裡、一段在空氣裡：分開算
vec3 haze(vec3 c, vec3 w){
  vec3 ray = w - cameraPosition; float dist = length(ray); vec3 d = ray / dist; float yc = cameraPosition.y, yf = w.y;
  float part = yc < 0. ? (yf < 0. ? 1. : yc / (yc - yf)) : (yf < 0. ? yf / (yf - yc) : 0.);
  float L = dist * part, A = dist - L;
  c *= mix(vec3(1.), uTint, 1. - exp(min(yf, 0.) * .3));
  vec3 far = yc < 0. ? waterCol(d) : bodyAt(-yf);
  c = mix(far, c, exp(-L * (yc < 0. ? uMurk : .13)));
  return yc < 0. ? c : mix(uAir, c, exp(-A * A * uAirD * uAirD));
}
vec3 skyAt(vec3 d, float detail){
  float az = atan(d.x, -d.z), y = max(d.y, 0.);
  float g = max(0., dot(d, sAt));
  float toward = dot(normalize(d.xz + 1e-5), normalize(sAt.xz)) * .5 + .5;
  vec3 c = mix(mix(sAway, sHor, smoothstep(.3, 1., toward)), sMid, smoothstep(0., .22, y));
  c = mix(c, sTop, smoothstep(.12, .75, y));
  c += sGlow * (pow(g, 7.) * .16 + pow(g, 48.) * .3 + pow(g, 420.) * .6);
  if (detail > .5) {
    // 星星、銀河
    vec2 sc = floor(vec2(az, y) * 135.);
    float band = exp(-pow((y - .42 - az * .22) * 5., 2.));
    c += sNight * (step(.9962 - band * .006, h21(sc)) * vec3(.85, .92, 1.1) * (.65 + .35 * sin(uTime * 2. + sc.x)) + band * vn(vec2(az * 9., y * 16.)) * vec3(.1, .12, .24)) * smoothstep(.03, .3, y);
    c = mix(c, sDisk, smoothstep(sSize - .00014, sSize, g));
    // 一朵一朵的積雲：底平平的、上面圓圓的，太陽那邊比較亮
    vec2 q = floor(vec2(az, y) * 210.) / 210.;
    float drift = uTime * .0035;
    float amt = 0., lit = 0.;
    for (int k = 0; k < 2; k++) {
      float f = float(k);
      float base = .055 + f * .17;
      vec2 p = vec2(q.x * (5.2 - f * 1.6) + drift * (1. + f) + f * 7.3, (q.y - base) * (13. - f * 4.));
      float n = vn(p) * .55 + vn(p * 2.3 + 4.) * .28 + vn(p * 5.1) * .17;
      float where = smoothstep(.42, .72, vn(vec2(p.x * .42 + 3., f * 9.)));
      float a = smoothstep(.0, .012, n * where * 1.25 - .34 - max(0., p.y) * .32) * smoothstep(-.02, .02, q.y - base + n * .02);
      float up = vn(p + vec2(.12, .34)) * .6 + clamp(p.y * .9, 0., 1.) * .7;
      lit = mix(lit, up, a); amt = max(amt, a);
    }
    vec3 puff = mix(sShade, sCloud, smoothstep(.25, .85, lit)) + sGlow * pow(g, 6.) * .2;
    c = mix(c, puff, amt * sPuff);
  }
  return c;
}`;

// ═══ 泡在水裡、也可能露出水面的東西：光紋、水色、變形 ═══
interface WetOpts { key: string; caus?: number; grain?: boolean; sand?: boolean; head?: string; body?: string; glow?: number; uniforms?: Record<string, { value: unknown }> }
export function wet<M extends Material>(m: M, sea: Sea, o: WetOpts): M {
  const prev = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, sea, o.uniforms);
    sh.vertexShader = `varying vec3 vLq;\nuniform float uTime;\n${o.head ?? ''}\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 lqW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lqW = instanceMatrix * lqW;
      #endif
      vLq = (modelMatrix * lqW).xyz;`);
    if (o.body) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `vec3 aqP = position; vec3 aqN = normal;\n${o.body}\nvec3 objectNormal = aqN;`).replace('#include <begin_vertex>', 'vec3 transformed = aqP;');
    let light = '';
    if (o.grain) light += 'outgoingLight *= 0.84 + 0.3 * h21(floor(vLq.xz * 13.0) + floor(vLq.y * 13.0) * 7.3);\n';
    if (o.sand) light += `{ float lqWet = smoothstep(.22, .05, vLq.y - swash(vLq.xz, -vLq.y) + (h21(floor(vLq.xz * 9.0)) - .5) * .05) * step(-.5, vLq.y);
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(.66, .64, .62) + uAir * .05, lqWet); }\n`;
    light += `outgoingLight += diffuseColor.rgb * uLift * ${(o.glow ?? 1).toFixed(2)} * smoothstep(.2, -1.2, vLq.y);\n`;
    if (o.caus) light += `if (vLq.y < .02) { float lqUp = inverseTransformDirection(normal, viewMatrix).y;
      outgoingLight += (diffuseColor.rgb * .8 + .2) * uCausC * caus(vLq.xz + vLq.y * vec2(.6, .45)) * ${o.caus.toFixed(2)} * smoothstep(-.3, .7, lqUp) * smoothstep(0., -.5, vLq.y); }\n`;
    sh.fragmentShader = `varying vec3 vLq;\n${LIB}\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `${light}\n#include <opaque_fragment>`).replace('#include <fog_fragment>', 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vLq);');
  };
  m.customProgramCacheKey = () => `lq-${o.key}`;
  return m;
}
export const plain = (kit: Kit) => kit.keep(new MeshLambertMaterial({ vertexColors: true }));

// ═══ 水面：上面看是透明的淺水、反光、浪花；從水裡往上看是亮亮晃動的一片 ═══
// near：跟地形同一組格子（aDepth 是那裡多深）；外面一圈大的到海平線
export function surface(kit: Kit, sea: Sea, near: BufferGeometry): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, fog: false, uniforms: { ...sea },
    vertexShader: `attribute float aDepth; uniform float uTime; varying vec3 vW; varying float vDep;
      float swash(vec2 p, float dep){ return (sin(uTime * .8 + p.x * .17 + p.y * .1) * .6 + sin(uTime * .53 - p.x * .08 + 1.) * .4) * .1 * exp(-max(dep, 0.) * .45); }
      void main(){ vec3 p = position; p.y += swash(p.xz, aDepth); vDep = aDepth + p.y; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${LIB} varying vec3 vW; varying float vDep;
      vec2 ripple(vec2 p, float t){ return vec2(cos(p.x * 1.7 + p.y * .6 + t * 1.3) + .7 * cos(p.x * 3.1 - p.y * 1.9 - t * 1.9) + .5 * cos(p.x * .5 + t * .7), cos(p.y * 1.9 - p.x * .5 + t * 1.1) + .7 * cos(p.y * 3.7 + p.x * 1.3 + t * 2.1) + .5 * cos(p.y * .45 - t * .6)); }
      void main(){
        vec3 v = vW - cameraPosition; float dist = length(v); v /= dist;
        if (cameraPosition.y < 0.) {
          // 從水裡往上看：正上方透得出天空，其他地方反射水的顏色，光紋一直晃
          vec2 q = floor(vW.xz * 7.) / 7.;
          vec2 n = ripple(q * .8, uTime) * .085;
          float win = smoothstep(.42, .86, v.y + dot(n, v.xz) * 2.2);
          float k = caus(vW.xz * .42 + n * .6) + caus(vW.zx * .19 + 3.) * .8;
          vec3 c = mix(waterCol(vec3(v.x, .35 + v.y * .3, v.z)), uBright * 1.12, win * .75) + uCausC * k * (.28 + .3 * win);
          c += uBright * .28 * smoothstep(.55, 1.5, n.x * 9. + n.y * 7.);
          c += uBright * wake(q) * .5;
          gl_FragColor = vec4(mix(waterCol(v), c, exp(-dist * uMurk * .85)), 1.);
          return;
        }
        if (vDep < 0.) discard;
        // 遠的格子大一點，才不會閃
        float lod = exp2(max(0., floor(log2(dist / 11.))));
        vec2 cs = vec2(.3, .16) * lod;
        vec2 p = (floor(vW.xz / cs) + .5) * cs;
        vec2 n2 = ripple(p * .9, uTime) * .035 + ripple(p * .21 + 5., uTime * .6) * .03 + (vec2(h21(p), h21(p + 7.)) - .5) * .05;
        vec3 n = normalize(vec3(n2.x, 1., n2.y));
        float f = .02 + .98 * pow(1. - max(0., dot(-v, n)), 4.5);
        vec3 r = reflect(v, n); r.y = abs(r.y) + .02;
        vec3 body = bodyAt(vDep) * (.94 + .1 * (n2.x + n2.y) * 9.);
        float a = mix(.07, 1., smoothstep(5., 11., vDep));
        a = max(a, smoothstep(70., 150., dist));
        vec3 c = mix(body, skyAt(normalize(r), 0.), min(1., f * .85) / max(.001, max(a, f * .85)));
        a = max(a, f * .85);
        // 太陽、月亮的反光
        float g = max(0., dot(normalize(r), sAt));
        float spark = (pow(g, 260.) * 1.6 + pow(g, 40.) * .22) * step(.35, h21(p * 1.7 + floor(uTime * 3.)));
        c += uGlint * spark; a = min(1., a + spark);
        // 淺的地方看得到水面自己的光紋
        float net = smoothstep(.9, 1.7, ripple(p * 1.3, uTime * 1.2).x + ripple(p.yx * 1.1, uTime).y * .6) * (1. - smoothstep(14., 40., dist));
        c = mix(c, uFoam, net * .25); a = min(1., a + net * .1);
        // 浪花：岸邊一圈、一道一道往岸上推、花瓶岩腳下
        vec2 fp = floor(vW.xz * 7.) / 7.;
        float nz = vn(fp * 1.6 + uTime * .15) * .65 + h21(fp) * .35;
        float foam = smoothstep(.13, .015, vDep) * step(.3, nz);
        for (int k = 0; k < 3; k++) {
          float ph = fract(uTime * .085 + float(k) / 3. + vn(vec2(vW.x * .06, vW.z * .06)) * .5);
          float at = mix(1.35, .03, pow(ph, .8));
          float w = .05 + .1 * at;
          float line = smoothstep(w, 0., abs(vDep - at)) + smoothstep(w * 4., 0., vDep - at) * step(at, vDep) * .35;
          foam = max(foam, line * sin(ph * 3.1416) * smoothstep(.2, .6, nz) * 1.1);
        }
        float ring = length(vW.xz - uVase.xy) - uVase.z - sin(uTime * 1.2) * .12;
        foam = max(foam, smoothstep(.75, .1, ring) * step(.42, nz + (1. - smoothstep(.0, .35, ring)) * .3));
        foam = max(foam, wake(fp) * step(.36, nz) * 1.1);
        // 貼著鏡頭的浪花淡掉，不然下水那一刻會看到一大片方塊
        foam = clamp(foam, 0., 1.) * smoothstep(.7, 2.4, dist);
        c = mix(c, uFoam, foam); a = max(a, foam * .92);
        c = mix(uAir, c, exp(-dist * dist * uAirD * uAirD * 1.4));
        gl_FragColor = vec4(c, a);
      }`,
  }));
  const mesh = kit.add(near, mat, false, false);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
}
// 天空和水的盡頭：同一個大球，看鏡頭在水上還是水裡
export function dome(kit: Kit, sea: Sea): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms: { ...sea },
    // 永遠畫在最遠的地方
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `${LIB} varying vec3 vDir; void main(){ vec3 d = normalize(vDir);
      if (cameraPosition.y >= 0.) { gl_FragColor = vec4(skyAt(d, 1.), 1.); return; }
      float a = floor(atan(d.x, -d.z) * 46.) / 46. + d.y * .3;
      float ray = pow(max(0., sin(a * 9. + sin(uTime * .13) * 1.4) * .5 + sin(a * 23. - uTime * .17) * .3 + sin(a * 47. + uTime * .1) * .2), 2.);
      gl_FragColor = vec4(waterCol(d) + uBright * ray * .16 * smoothstep(-.25, .4, d.y), 1.); }`,
  }));
  const m = new Mesh(kit.keep(new SphereGeometry(60, 32, 20)), mat);
  // 蓋過引擎自己的天空，其他東西都在它前面
  m.renderOrder = 0.5;
  m.frustumCulled = false;
  kit.scene.add(m);
  return m;
}
// 鏡頭穿過水面：水線一條亮邊、剛下水的一陣氣泡
export function lens(kit: Kit, sea: Sea) {
  const uni = { ...sea, uCam: u(new Vector3()), uTan: u(0.4), uAsp: u(1), uSplash: u(0) };
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // uCam：鏡頭高度、往上的 y、往前的 y
    fragmentShader: `${LIB} uniform vec3 uCam; uniform float uTan, uAsp, uSplash; varying vec2 vP; void main(){
      float y = uCam.x + (uCam.z + uCam.y * vP.y * uTan) * .16 + sin(vP.x * 5. + uTime * 4.) * .006;
      float line = smoothstep(.014, 0., abs(y)); vec3 c = mix(uFlat, uBright, .5); float a = smoothstep(.004, -.004, y) * .22 * smoothstep(-.2, -.02, uCam.x);
      a = max(a, line * .8); c = mix(c, uFoam, line);
      if (uSplash > .01) for (int k = 0; k < 3; k++) {
        float sz = 5. + float(k) * 5.; vec2 q = vec2(vP.x * uAsp, vP.y - uTime * (1.1 + float(k) * .5)) * sz; vec2 id = floor(q); vec2 o = vec2(h21(id), h21(id + 3.)) * .5 + .25; float s = .12 + h21(id + 9.) * .22;
        float d = length(fract(q) - o); float b = step(h21(id + 5.), uSplash * .5) * (smoothstep(s, s * .8, d) * .22 + smoothstep(s * .35, 0., abs(d - s * .85)) * .6);
        a = max(a, b * min(1., uSplash * 1.6)); c = mix(c, uFoam, b);
      }
      gl_FragColor = vec4(c, a); }`,
  }));
  const m = new Mesh(kit.keep(new PlaneGeometry(2, 2)), mat);
  m.renderOrder = 60;
  m.frustumCulled = false;
  kit.scene.add(m);
  return { mesh: m, uni };
}

// ═══ 從水面打下來的光束 ═══
export function beams(kit: Kit, sea: Sea, list: { p: V3; w: number; h: number }[]) {
  const [pos, uv, wh, ph]: [number[], number[], number[], number[]] = [[], [], [], []];
  const idx: number[] = [];
  list.forEach((b, i) => {
    for (const [a, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { pos.push(...b.p); uv.push(a, v); wh.push(b.w, b.h); ph.push(i * 1.7); }
    const k = i * 4;
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('aWH', new Float32BufferAttribute(wh, 2));
  g.setAttribute('aP', new Float32BufferAttribute(ph, 1));
  g.setIndex(idx);
  const uK = u(0.3);
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { ...sea, uK },
    vertexShader: `attribute vec2 aWH; attribute float aP; varying vec2 vUv; varying float vP; varying float vNear; varying float vFar;
      void main(){ vUv = uv; vP = aP; vec3 d = cameraPosition - position; vec3 rt = normalize(vec3(d.z, 0.0, -d.x)); float l = length(d.xz); vNear = smoothstep(2.0, 6.5, l); vFar = l;
      vec3 p = position + rt * (uv.x - 0.5) * aWH.x * (1.7 - uv.y * 0.7) + vec3(0.34, 1.0, 0.16) * (uv.y - 1.0) * aWH.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vP; varying float vNear; varying float vFar; uniform float uK; ${LIB}
      void main(){ if (cameraPosition.y > 0.) discard; float x = floor(vUv.x * 26.0) / 26.0 + 0.02; float s = pow(max(0.0, sin(x * 3.1416)), 2.0) * (0.6 + 0.4 * sin(x * 17.0 + uTime * 0.35 + vP));
      float a = s * smoothstep(0.0, 0.8, vUv.y) * (0.55 + 0.45 * sin(uTime * 0.4 + vP)) * vNear * uK * exp(-vFar * uMurk * .5); gl_FragColor = vec4(uCausC * a, 1.0); }`,
  }));
  const mesh = kit.add(g, m, false, false);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { uK };
}

// ═══ 水裡的小點：一直跟在鏡頭旁邊的浮游生物（晚上一閃一閃發藍光）、一柱一柱的氣泡 ═══
export function motes(kit: Kit, sea: Sea, n: number, columns: V3[]) {
  const r = seeded(515);
  const [pos, kind]: [number[], number[]] = [[], []];
  for (let i = 0; i < n; i += 1) { pos.push(r() * 20, r() * 5.6, r() * 20); kind.push(r(), 0); }
  for (const c of columns) for (let i = 0; i < 16; i += 1) { pos.push(c[0] + (r() - 0.5) * 0.35, c[1], c[2] + (r() - 0.5) * 0.35); kind.push(r(), 1); }
  const g = kit.keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aK', new Float32BufferAttribute(kind, 2));
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...sea },
    vertexShader: `attribute vec2 aK; varying vec2 vK; varying float vD; varying float vA; uniform float uTime, sNight;
      void main(){ vK = aK; vec3 p = position;
        if (aK.y < .5) { p.x += sin(uTime * .22 + aK.x * 40.) * .5; p.z += cos(uTime * .19 + aK.x * 60.) * .5; p.y += sin(uTime * .3 + aK.x * 30.) * .2;
          p.xz = cameraPosition.xz + mod(p.xz - cameraPosition.xz, 20.) - 10.; p.y = -.2 - p.y; vA = mix(.3, pow(max(0., sin(uTime * (.8 + aK.x) + aK.x * 90.)), 3.) * 1.6, sNight); }
        else { float k = fract(aK.x * 7. + uTime * .16); float top = -p.y; p.y += k * top; p.x += sin(k * 22. + aK.x * 9.) * .1; p.z += cos(k * 17. + aK.x * 5.) * .1; vA = 1.; }
        vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv;
        float s = aK.y < .5 ? mix(9., 22., sNight) * (.6 + aK.x) : 34. * (.6 + aK.x * .8); gl_PointSize = clamp(s / max(vD, .1), 1.5, 22.) * step(1.4, vD) * step(cameraPosition.y, 0.); }`,
    fragmentShader: `varying vec2 vK; varying float vD; varying float vA; ${LIB}
      void main(){ vec2 q = floor(gl_PointCoord * 8.0) / 8.0 + .0625 - .5; float d = length(q); if (d > .5) discard; vec3 c;
        if (vK.y < .5) c = mix(uBright * .5, vec3(.12, .75, 1.5), sNight) * (1. - d * 1.2) * vA;
        else c = (uBright * .6 + uCausC * .3) * (smoothstep(.22, .46, d) * .6 + step(length(q - vec2(-.16, -.16)), .12));
        gl_FragColor = vec4(c * exp(-vD * uMurk * 1.4), 1.); }`,
  }));
  const p = new Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 3;
  kit.scene.add(p);
}
// 人身邊的氣泡和藍光：一顆一顆丟出去，自己往上浮、慢慢暗掉
export function trail(kit: Kit, sea: Sea, n: number) {
  const g = kit.keep(new BufferGeometry());
  const at = new Float32BufferAttribute(new Float32Array(n * 3).fill(-99), 3).setUsage(DynamicDrawUsage);
  // 什麼時候丟的、種類（0 氣泡、1 藍光）、大小
  const info = new Float32BufferAttribute(new Float32Array(n * 3).fill(-99), 3).setUsage(DynamicDrawUsage);
  g.setAttribute('position', at);
  g.setAttribute('aB', info);
  const m = kit.keep(new ShaderMaterial({
    fog: false, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { ...sea },
    vertexShader: `attribute vec3 aB; varying float vK; varying float vLife; varying float vD; uniform float uTime;
      void main(){ float age = uTime - aB.x; vK = aB.y; vec3 p = position; float life = mix(3.4, 2.6, vK); vLife = clamp(1. - age / life, 0., 1.);
        p.y += mix(age * (.75 + aB.z * 6.), sin(age * 1.3 + position.x * 9.) * .06, vK); p.x += sin(age * 5. + position.z * 9.) * .05 * (1. - vK); p.z += vK * cos(age * 1.1 + position.x * 7.) * .07;
        vec4 mv = viewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aB.z * 760. / max(vD, .1), 1., 30.) * step(.9, vD) * step(.001, vLife) * step(p.y, -.03) * step(cameraPosition.y, .2); }`,
    fragmentShader: `varying float vK; varying float vLife; varying float vD; ${LIB}
      void main(){ vec2 q = floor(gl_PointCoord * 8.) / 8. + .0625 - .5; float d = length(q); if (d > .5) discard;
        vec3 c = mix((uBright * .7 + uCausC * .35) * (smoothstep(.2, .46, d) * .7 + step(length(q - vec2(-.16, -.16)), .12)), vec3(.1, .8, 1.7) * pow(1. - d * 1.9, 1.5) * vLife * vLife * 1.5, vK);
        gl_FragColor = vec4(max(c, 0.) * exp(-vD * uMurk), 1.); }`,
  }));
  const p = new Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 4;
  kit.scene.add(p);
  let next = 0;
  return (x: number, y: number, z: number, t: number, kind: 0 | 1, size: number) => {
    at.setXYZ(next, x, y, z);
    info.setXYZ(next, t, kind, size);
    at.needsUpdate = true;
    info.needsUpdate = true;
    next = (next + 1) % n;
  };
}

// ═══ 魚、海鷗：一隻一隻繞著橢圓，位置和方向都在 shader 裡算 ═══
const WAVE = {
  fish: 'aqP.x += sin(uTime * 8.0 + position.z * 6.0 + aS.z) * 0.07 * smoothstep(0.35, -0.5, position.z);',
  ray: 'aqP.y += sin(uTime * 1.7 + aS.z - abs(position.x) * 3.2) * position.x * position.x * 0.8;',
  gull: 'float gw = sin(uTime * 4.6 + aS.z) * (0.4 + 0.6 * step(0.0, sin(uTime * 0.6 + aS.z * 3.0))); aqP.y += abs(position.x) * (0.22 + gw * 0.55) - position.x * position.x * gw * 0.35;',
} as const;
export function swimmers(kit: Kit, sea: Sea, g: BufferGeometry, wave: keyof typeof WAVE, list: Swim[]): Mesh {
  const ig = new InstancedBufferGeometry();
  for (const n of ['position', 'normal', 'color'] as const) ig.setAttribute(n, g.getAttribute(n));
  ig.setIndex(g.getIndex());
  ig.instanceCount = list.length;
  ig.setAttribute('aE', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.x, s.y, s.z, s.rot])), 4));
  ig.setAttribute('aR', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.a, s.b, s.phase, s.speed])), 4));
  ig.setAttribute('aS', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.size, s.bob, s.seed])), 3));
  const base = plain(kit);
  if (wave === 'gull') base.side = DoubleSide;
  const mesh = kit.add(ig, wet(base, sea, {
    key: `swim-${wave}`, ...(wave === 'gull' ? {} : { caus: 0.45 }),
    head: 'attribute vec4 aE; attribute vec4 aR; attribute vec3 aS;',
    body: `${WAVE[wave]}
      float th = aR.z + aR.w * uTime; vec2 lp = vec2(aR.x * cos(th), aR.y * sin(th)); vec2 ld = normalize(vec2(-aR.x * sin(th), aR.y * cos(th))) * sign(aR.w);
      float cr = cos(aE.w), sr = sin(aE.w); mat2 rm = mat2(cr, sr, -sr, cr); lp = rm * lp; ld = rm * ld;
      vec3 T = normalize(vec3(ld.x, cos(uTime * 0.5 + aS.z) * aS.y * 0.35, ld.y)); vec3 R = normalize(vec3(T.z, 0.0, -T.x)); vec3 U = cross(T, R);
      aqP *= aS.x; aqP = aE.xyz + vec3(lp.x, sin(uTime * 0.5 + aS.z) * aS.y, lp.y) + R * aqP.x + U * aqP.y + T * aqP.z;
      aqN = R * aqN.x + U * aqN.y + T * aqN.z;`,
  }), false, false);
  mesh.frustumCulled = false;
  mesh.userData.moves = true;
  return mesh;
}
// 台灣珊瑚礁常見的魚（頭朝 +z，長度約 1）
type Rings = [number, number, number, number][];
const RINGS: Rings = [[-0.42, 0.012, 0.035, 0], [-0.36, 0.022, 0.05, 0], [-0.3, 0.035, 0.07, 0], [-0.19, 0.055, 0.11, 0], [-0.08, 0.075, 0.145, 0], [0.04, 0.084, 0.16, 0], [0.16, 0.09, 0.165, 0], [0.25, 0.082, 0.148, 0], [0.34, 0.07, 0.12, -0.005], [0.41, 0.048, 0.082, -0.008], [0.46, 0.03, 0.05, -0.01], [0.48, 0.004, 0.006, -0.01]];
export type FishKind = 'sergeant' | 'chromis' | 'anthias' | 'parrot' | 'idol';
interface FishLook { w: number; h: number; tail: string; fin: string; fork: number; c: (up: number, z: number) => string }
export function fish(kind: FishKind): BufferGeometry {
  const g = new Soft();
  const looks: Record<FishKind, FishLook> = {
    // 條紋豆娘魚：背上黃黃的、五條黑直紋
    sergeant: { w: 1.05, h: 1.75, tail: '#dfe9ee', fin: '#cfdde4', fork: 0.17, c: (up, z) => ([0.3, 0.17, 0.04, -0.09, -0.24].some((b) => Math.abs(z - b) < 0.032) ? '#1f2a3a' : up > 0.62 ? '#ffe04a' : '#eef6f8') },
    // 藍綠光鰓魚
    chromis: { w: 1, h: 1.25, tail: '#8ff0e4', fin: '#6fe4dc', fork: 0.19, c: (up) => (up > 0.6 ? '#4fcfe0' : up > 0.35 ? '#86f0e0' : '#d8fff4') },
    // 花鱸：橘紅色、肚子粉粉的
    anthias: { w: 1, h: 1.2, tail: '#ff9ac0', fin: '#ff8a5a', fork: 0.2, c: (up) => (up > 0.55 ? '#ff8a3c' : '#ff7fa4') },
    // 鸚哥魚：藍綠色、粉紅色的邊
    parrot: { w: 1.35, h: 1.3, tail: '#ff8fb0', fin: '#ff9ab8', fork: 0.12, c: (up, z) => (z > 0.42 ? '#ffb0a0' : z > 0.28 && up < 0.6 && up > 0.4 ? '#ff8fb0' : up > 0.7 ? '#1f9fb4' : Math.sin(z * 40) * Math.sin(up * 22) > 0.35 ? '#5fe0cc' : '#2fbfc0') },
    // 角蝶魚：黑、白、黃，背鰭拖一條長長的白絲
    idol: { w: 0.85, h: 2.3, tail: '#1d2230', fin: '#fff6d8', fork: 0.12, c: (_up, z) => ((z < 0.32 && z > 0.16) || (z < -0.12 && z > -0.3) ? '#1d2230' : z < -0.02 || z > 0.42 ? '#ffd83a' : '#fffbe8') },
  };
  const look = looks[kind];
  // 一大群的小魚做簡單一點
  const small = kind === 'chromis' || kind === 'anthias';
  g.loft(RINGS.filter((_, i) => !small || i % 2 === 0 || i === RINGS.length - 1).map(([z, a, b, y]) => [z, a * look.w, b * look.h, y]), small ? 6 : 10, look.c);
  const H = 0.15 * look.h;
  for (const s of [1, -1]) g.fin([0, 0.03, -0.36], [0, -0.03, -0.36], [0, s * look.fork, -0.6], 0.01, look.tail);
  g.fin([0, H * 0.8, 0.2], [0, H * 0.55, -0.24], kind === 'idol' ? [0, H * 2.6, -0.62] : [0, H * 1.5, -0.18], 0.012, look.fin);
  if (small) { for (const s of [-1, 1]) g.ball(s * 0.06, 0.03, 0.34, 0.02, 0.035, 0.035, '#141a2c', 4); return g.build(); }
  g.fin([0, -H * 0.8, 0.05], [0, -H * 0.5, -0.24], [0, -H * 1.4, -0.18], 0.012, look.fin);
  for (const s of [-1, 1]) g.fin([s * 0.07 * look.w, -0.03, 0.18], [s * 0.07 * look.w, -0.06, 0.06], [s * 0.2 * look.w, -0.09, 0], 0.008, look.fin);
  g.eyes(0.052 * look.w, 0.03, 0.35, kind === 'parrot' ? 0.03 : 0.036);
  return g.build();
}
export function gull(): BufferGeometry {
  const g = new Soft();
  g.loft([[-0.42, 0.01, 0.012, 0.02], [-0.2, 0.06, 0.05, 0.01], [0.05, 0.085, 0.08, 0], [0.24, 0.06, 0.06, 0.02], [0.36, 0.05, 0.05, 0.04], [0.42, 0.02, 0.02, 0.035]], 8, () => '#fbfdff');
  g.loft([[0.41, 0.018, 0.018, 0.035], [0.52, 0.004, 0.006, 0.02]], 6, () => '#ffb02e');
  g.fin([0.05, 0.01, -0.36], [-0.05, 0.01, -0.36], [0, 0.01, -0.58], 0.008, '#ffffff');
  for (const s of [-1, 1]) {
    // 翅膀分三段：裡面白、外面灰、尖端黑
    const seg = (x0: number, x1: number, z0: number, z1: number, w0: number, w1: number, c: string) => g.mesh([
      { p: [s * x0, 0.03, z0 + w0], n: [0, 1, 0], c }, { p: [s * x1, 0.03, z1 + w1], n: [0, 1, 0], c }, { p: [s * x1, 0.03, z1 - w1], n: [0, 1, 0], c }, { p: [s * x0, 0.03, z0 - w0], n: [0, 1, 0], c },
    ], [0, 1, 2, 0, 2, 3]);
    seg(0.04, 0.4, 0.06, 0.13, 0.13, 0.11, '#eef4f8');
    seg(0.4, 0.78, 0.13, 0.02, 0.11, 0.07, '#c4d0da');
    seg(0.78, 1, 0.02, -0.1, 0.07, 0.015, '#3a4048');
  }
  return g.build();
}

// ═══ 綠蠵龜 ═══
// 貼圖：心形的殼（一片一片的盾板，每片有放射狀的花紋）、皮膚的格紋、肚子、眼睛
const ATLAS = { w: 176, h: 128, shell: [0, 0, 104, 124], skin: [112, 4, 56, 56], belly: [112, 68, 40, 40], eye: [160, 72, 6, 6], white: [160, 88, 6, 6] } as const;
const SCUTES: [number, number][] = [[0, 0.4], [0, 0.23], [0, 0.03], [0, -0.17], [0, -0.35], ...[-1, 1].flatMap((s): [number, number][] => [[s * 0.22, 0.32], [s * 0.235, 0.12], [s * 0.225, -0.09], [s * 0.17, -0.28]])];
const HALF = (z: number) => {
  const key = [[-0.52, 0.02], [-0.47, 0.11], [-0.36, 0.24], [-0.18, 0.345], [0.02, 0.395], [0.2, 0.38], [0.34, 0.31], [0.43, 0.2], [0.475, 0.1], [0.49, 0.02]] as const;
  for (let i = 1; i < key.length; i += 1) if (z <= key[i]![0]) { const [a, b] = [key[i - 1]!, key[i]!]; return a[1] + (b[1] - a[1]) * smooth(0, 1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); }
  return 0.02;
};
const turtleTexture = (): Texture => tile(paint(ATLAS.w, ATLAS.h, (c, r) => {
  const [, , w, h] = ATLAS.shell;
  for (let i = 0; i < w; i += 1) for (let j = 0; j < h; j += 1) {
    const x = ((i + 0.5) / w - 0.5) * 0.84;
    const z = 0.52 - ((j + 0.5) / h) * 1.06;
    const rim = HALF(z) - Math.abs(x);
    // 邊緣一圈緣盾
    if (rim < 0.062) {
      const a = Math.atan2(x, z);
      const k = ((a / 6.283) * 26 + 26) % 1;
      px(c, rim > 0.054 || k < 0.1 ? '#e8d7a0' : k < 0.45 ? '#8a6a34' : rim < 0.02 ? '#c9a860' : '#6f5428', i, j);
      continue;
    }
    let [f1, f2, best] = [9, 9, 0];
    SCUTES.forEach(([sx, sz], q) => { const d = Math.hypot((x - sx) * (sx ? 0.92 : 1.05), z - sz); if (d < f1) { f2 = f1; f1 = d; best = q; } else if (d < f2) f2 = d; });
    if (f2 - f1 < 0.017) { px(c, '#e6d29a', i, j); continue; }
    const [sx, sz] = SCUTES[best]!;
    const a = Math.atan2(x - sx, z - sz + 0.06);
    const ray = Math.sin(a * 11 + best * 2.1) + Math.sin(a * 23 + best) * 0.6;
    px(c, ray > 0.85 ? '#d8a848' : ray > 0.25 ? '#a87a36' : r() < 0.16 ? '#8f6a30' : f2 - f1 < 0.045 ? '#5a4420' : '#74562a', i, j);
  }
  // 皮膚：深色的鱗片、奶油色的邊
  const [sx, sy, sw, sh] = ATLAS.skin;
  px(c, '#f0e3b8', sx - 4, sy - 4, sw + 8, sh + 8);
  const seeds = Array.from({ length: 74 }, () => [r() * sw, r() * sh] as const);
  for (let i = 0; i < sw; i += 1) for (let j = 0; j < sh; j += 1) {
    let [f1, f2] = [99, 99];
    for (const [a, b] of seeds) for (const [ox, oy] of [[0, 0], [sw, 0], [-sw, 0], [0, sh], [0, -sh]] as const) { const d = Math.hypot(i - a - ox, j - b - oy); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    if (f2 - f1 > 1.15) px(c, f1 < 1.4 ? '#7d8a4c' : r() < 0.2 ? '#66753e' : '#5a6a38', sx + i, sy + j);
  }
  const [bx, by, bw, bh] = ATLAS.belly;
  px(c, '#f6ecc6', bx - 3, by - 3, bw + 6, bh + 6);
  for (let k = 0; k < bh; k += 9) px(c, '#e2d09a', bx - 3, by + k, bw + 6, 1);
  px(c, '#e2d09a', bx + bw / 2, by - 3, 1, bh + 6);
  px(c, '#10141c', ATLAS.eye[0] - 2, ATLAS.eye[1] - 2, 10, 10);
  px(c, '#ffffff', ATLAS.white[0] - 2, ATLAS.white[1] - 2, 10, 10);
}, 1907));
type Patch = 'shell' | 'skin' | 'belly' | 'eye' | 'white';
const uvIn = (p: Patch, a: number, b: number): [number, number] => { const [x, y, w, h] = ATLAS[p]; return [(x + a * w) / ATLAS.w, 1 - (y + (1 - b) * h) / ATLAS.h]; };
function turtleGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  // kind：0 身體、±1 前肢、±2 後肢
  const push = (pos: number[], uv: number[], idx: number[], kind: number, span: (x: number, y: number, z: number) => number = () => 0) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const fin: number[] = [];
    for (let i = 0; i < pos.length; i += 3) fin.push(kind, span(pos[i]!, pos[i + 1]!, pos[i + 2]!));
    g.setAttribute('aFin', new Float32BufferAttribute(fin, 2));
    parts.push(g);
  };
  // 殼的上半：中間高、往尾巴慢慢低；下半：平平的肚子
  const [NZ, NX] = [30, 22];
  for (const top of [true, false]) {
    const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
    for (let j = 0; j <= NZ; j += 1) for (let i = 0; i <= NX; i += 1) {
      const z = -0.52 + (j / NZ) * 1.01;
      const k = Math.sin(((i / NX) * 2 - 1) * Math.PI * 0.5);
      const w = HALF(z);
      const x = k * w;
      const high = 0.2 * Math.sqrt(Math.max(0, 1 - ((z - 0.02) / 0.52) ** 2)) * (1 - 0.12 * smooth(0, -0.5, z));
      const y = top ? 0.02 + high * (1 - Math.abs(k) ** 2.4) + 0.012 * Math.max(0, 1 - Math.abs(x) * 14) : 0.018 - 0.085 * Math.sqrt(Math.max(0, 1 - ((z - 0.02) / 0.52) ** 2)) * (1 - Math.abs(k) ** 3);
      pos.push(x, y, z);
      uv.push(...(top ? uvIn('shell', x / 0.84 + 0.5, (z + 0.54) / 1.06) : uvIn('belly', x / 0.84 + 0.5, (z + 0.52) / 1.02)));
      if (i < NX && j < NZ) { const a = j * (NX + 1) + i; if (top) idx.push(a, a + NX + 1, a + NX + 2, a, a + NX + 2, a + 1); else idx.push(a, a + NX + 2, a + NX + 1, a, a + 1, a + NX + 2); }
    }
    push(pos, uv, idx, 0);
  }
  const shape = (src: BufferGeometry, m: Matrix4, patch: Patch, rep = 1) => {
    src.applyMatrix4(m);
    const p = src.getAttribute('position');
    const q = src.getAttribute('uv');
    const uv: number[] = [];
    for (let i = 0; i < p.count; i += 1) uv.push(...uvIn(patch, (q.getX(i) * rep) % 1.0001, (q.getY(i) * rep) % 1.0001));
    push([...p.array], uv, [...(src.getIndex()?.array ?? [])], 0);
    src.dispose();
  };
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0) => new Matrix4().makeRotationX(rx).scale(new Vector3(sx, sy, sz)).setPosition(x, y, z);
  // 脖子、頭（嘴尖尖的）、眼睛、短尾巴
  shape(new CapsuleGeometry(0.085, 0.16, 4, 14), new Matrix4().makeRotationX(Math.PI / 2 - 0.12).setPosition(0, 0.02, 0.5), 'skin');
  shape(new SphereGeometry(1, 20, 14), at(0, 0.055, 0.67, 0.098, 0.092, 0.135), 'skin');
  shape(new SphereGeometry(1, 14, 10), at(0, 0.03, 0.765, 0.055, 0.05, 0.065, 0.3), 'belly');
  for (const s of [-1, 1]) {
    shape(new SphereGeometry(1, 12, 8), at(s * 0.082, 0.072, 0.715, 0.019, 0.026, 0.028), 'eye');
    shape(new SphereGeometry(1, 6, 5), at(s * 0.099, 0.083, 0.725, 0.006, 0.008, 0.008), 'white');
  }
  shape(new CapsuleGeometry(0.02, 0.09, 3, 8), new Matrix4().makeRotationX(Math.PI / 2 + 0.2).setPosition(0, -0.01, -0.56), 'skin');
  // 前肢：長長彎彎的，像翅膀；後肢：短短圓圓的，掌舵用
  const limbOf = (s: number, kind: number, P: [V3, V3, V3], chord: (t: number) => number, thick: number, N: number) => {
    const M = 6;
    for (const face of [1, -1]) {
      const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
      for (let i = 0; i <= N; i += 1) {
        const t = i / N;
        const q = (k: 0 | 1 | 2) => (1 - t) ** 2 * P[0][k] + 2 * t * (1 - t) * P[1][k] + t * t * P[2][k];
        const d = (k: 0 | 1 | 2) => 2 * (1 - t) * (P[1][k] - P[0][k]) + 2 * t * (P[2][k] - P[1][k]);
        const len = Math.hypot(d(0), d(2));
        // 弦的方向：跟骨架垂直，往前是前緣
        const [cx, cz] = [-d(2) / len, d(0) / len];
        for (let j = 0; j <= M; j += 1) {
          const k = j / M;
          const w = (0.5 - k) * chord(t);
          pos.push(s * (q(0) + cx * w), q(1) + face * Math.sin(Math.min(1, k * 1.5 + 0.02) * Math.PI * (k < 0.5 ? 0.62 : 0.62 + (k - 0.5) * 0.7)) * thick * (1 - t * 0.72) * (j === 0 || j === M ? 0 : 1), q(2) + cz * w);
          uv.push(...uvIn('skin', 0.05 + k * 0.42, 0.04 + t * 0.92));
          if (i < N && j < M) { const a = i * (M + 1) + j; const flip = (face > 0) === (s > 0); if (flip) idx.push(a, a + M + 1, a + M + 2, a, a + M + 2, a + 1); else idx.push(a, a + M + 2, a + M + 1, a, a + 1, a + M + 2); }
        }
      }
      push(pos, uv, idx, kind * s, (x) => Math.min(1, Math.max(0, (Math.abs(x) - P[0][0]) / (P[2][0] - P[0][0]))));
    }
  };
  for (const s of [-1, 1]) {
    limbOf(s, 1, [[0.22, -0.01, 0.31], [0.66, -0.01, 0.42], [0.98, -0.02, -0.12]], (t) => 0.2 * (1 - t ** 3) * (0.82 + 0.5 * Math.sin(t * 2.6)) + 0.03, 0.036, 14);
    limbOf(s, 2, [[0.12, -0.02, -0.38], [0.26, -0.025, -0.44], [0.36, -0.03, -0.64]], (t) => 0.13 + 0.09 * Math.sin(t * 2.7), 0.022, 7);
  }
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}
export class Turtles {
  mesh: InstancedMesh;
  private flap: InstancedBufferAttribute;
  constructor(kit: Kit, sea: Sea, n: number) {
    const g = kit.keep(turtleGeometry());
    // 划水的節奏、用力多少
    this.flap = new InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(DynamicDrawUsage);
    g.setAttribute('aFlap', this.flap);
    const m = kit.keep(new MeshLambertMaterial({ map: kit.keep(turtleTexture()), side: DoubleSide }));
    wet(m, sea, {
      key: 'turtle', caus: 0.75, glow: 0.8, head: 'attribute vec2 aFin; attribute vec2 aFlap;',
      // 前肢像翅膀：往下划的時候往後推，尖端慢半拍、扭一點
      body: `float fk = abs(aFin.x), fs = sign(aFin.x), ft = aFin.y;
        if (fk > 0.5 && fk < 1.5) {
          float ph = aFlap.x - ft * 0.95; float an = (sin(ph) * 0.62 + 0.1) * aFlap.y * (0.55 + 0.45 * ft); float sw = cos(ph) * 0.34 * aFlap.y * ft;
          vec2 rr = vec2(aqP.x * fs - 0.22, aqP.y + 0.01); float ca = cos(an), sa = sin(an);
          aqP.y += (aqP.z - 0.2) * cos(ph) * 0.32 * aFlap.y * ft;
          rr.y = aqP.y + 0.01; aqP.x = fs * (0.22 + rr.x * ca - rr.y * sa); aqP.y = -0.01 + rr.x * sa + rr.y * ca; aqP.z -= sw * (0.35 + rr.x * 0.5);
          vec2 nn = vec2(aqN.x * fs, aqN.y); aqN.x = fs * (nn.x * ca - nn.y * sa); aqN.y = nn.x * sa + nn.y * ca;
        } else if (fk > 1.5) { aqP.y += sin(aFlap.x * 0.5 + fs) * 0.07 * ft; aqP.x += fs * cos(aFlap.x * 0.5) * 0.04 * ft; }`,
    });
    this.mesh = new InstancedMesh(g, m, n);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    kit.scene.add(this.mesh);
  }
  set(i: number, o: Object3D, phase: number, power: number): void {
    o.updateMatrix();
    this.mesh.setMatrixAt(i, o.matrix);
    this.flap.setXY(i, phase, power);
  }
  done(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.flap.needsUpdate = true;
  }
}

// ═══ 貼圖 ═══
const wrapPx = (c: CanvasRenderingContext2D, color: string, x: number, y: number, n: number, w = 1, h = 1) => px(c, color, ((Math.floor(x) % n) + n) % n, ((Math.floor(y) % n) + n) % n, w, h);
// 白白的珊瑚沙：碎珊瑚、貝殼、淡淡的波紋
export const coralSand = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#efe5d2', 0, 0, 128, 128);
  for (let i = 0; i < 2600; i += 1) wrapPx(c, pick(['#e6dac3', '#f7f0e2', '#ddcfb5', '#fffaf0', '#eadfcb'], r()), r() * 128, r() * 128, 128, 1 + Math.floor(r() * 2));
  for (let y = 7; y < 128; y += 16) for (let x = 0; x < 128; x += 1) if (r() < 0.8) wrapPx(c, r() < 0.5 ? '#dccfb6' : '#e2d6bf', x, y + Math.sin((x / 128) * Math.PI * 4 + y) * 3, 128, 1, 1);
  for (let i = 0; i < 46; i += 1) { const [x, y] = [r() * 126, r() * 126]; const k = pick(['#ffffff', '#f6d8cc', '#d8c4a8', '#f2c8b8'], r()); px(c, k, Math.floor(x), Math.floor(y), 2, 1); if (r() < 0.5) px(c, k, Math.floor(x) + 1, Math.floor(y) + 1, 1, 1); }
}, 811));
// 咾咕石：灰褐色、滿滿的小洞、一層一層
export const reefRock = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#e0d8c8', 0, 0, 96, 96);
  for (let i = 0; i < 1500; i += 1) wrapPx(c, pick(['#d2c9b8', '#ece6da', '#c6bcaa', '#f4efe6', '#d8d0c0'], r()), r() * 96, r() * 96, 96, 1 + Math.floor(r() * 3));
  for (let y = 9; y < 96; y += 19) for (let x = 0; x < 96; x += 1) if (r() < 0.7) wrapPx(c, '#b9ae9a', x, y + Math.sin((x / 96) * Math.PI * 4 + y) * 2.4, 96);
  for (let i = 0; i < 150; i += 1) {
    const [x, y, w, h] = [r() * 96, r() * 96, 1 + Math.floor(r() * 4), 1 + Math.floor(r() * 3)];
    for (let a = 0; a < w; a += 1) for (let b = 0; b < h; b += 1) wrapPx(c, b === 0 ? '#6e6455' : '#8d8371', x + a, y + b, 96);
    for (let a = 0; a < w; a += 1) wrapPx(c, '#fbf8f0', x + a, y + h, 96);
  }
}, 812));
// 草和馬鞍藤的地面
export const greenGround = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#7d9a52', 0, 0, 128, 128);
  for (let i = 0; i < 3000; i += 1) wrapPx(c, pick(['#6b8a46', '#8fae60', '#5c7a3c', '#a0ba6c', '#759150'], r()), r() * 128, r() * 128, 128, 1 + Math.floor(r() * 2), 1 + Math.floor(r() * 2));
  for (let i = 0; i < 40; i += 1) wrapPx(c, pick(['#d6c698', '#c8b88a'], r()), r() * 128, r() * 128, 128, 2, 1);
}, 813));
// 椰子葉：中間一條梗、兩邊一條條斜斜的小葉
export const frondTexture = (): Texture => cutout(paint(64, 32, (c, r) => {
  for (let i = 0; i < 62; i += 1) {
    const len = Math.min(15, 5 + i * 0.7, 4 + (62 - i) * 0.55);
    if (i % 3 === 2) continue;
    for (const s of [-1, 1]) for (let k = 0; k < len; k += 1) px(c, pick(['#3f7a34', '#5a9a42', '#7ab852', '#9ccc62'], r() * 0.5 + (s > 0 ? 0.1 : 0.45)), Math.min(63, Math.round(i + k * 0.55)), Math.round(15.5 + s * (0.5 + k)), 1, 1);
  }
  px(c, '#b8c46a', 0, 15, 62, 2);
}, 814));
export const signTexture = (): Texture => cutout(paint(256, 192, (c, r) => {
  const SERIF = '"Noto Serif TC", "Songti TC", serif';
  const SANS = '"PingFang TC", "Noto Sans TC", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const words = (t: string, x: number, y: number, size: number, color: string, font = SANS) => { c.font = `900 ${size}px ${font}`; c.fillStyle = color; c.fillText(t, x, y); };
  const board = (x: number, y: number, w: number, h: number, bg: string, edge: string, grain?: string) => { px(c, edge, x, y, w, h); px(c, bg, x + 2, y + 2, w - 4, h - 4); if (grain) for (let i = 0; i < h; i += 3) px(c, grain, x + 2 + Math.floor(r() * w * 0.4), y + 2 + Math.floor(r() * (h - 5)), Math.floor(w * (0.2 + r() * 0.35)), 1); };
  board(0, 0, 124, 40, '#8f5f38', '#6a4326', '#a87448');
  words('中澳沙灘', 62, 21, 25, '#fff4d8', SERIF);
  board(128, 0, 124, 40, '#ffffff', '#1f6ab0');
  words('浮潛 出租', 190, 21, 24, '#1f6ab0');
  board(0, 44, 124, 72, '#f6f2ea', '#2a9a5a');
  words('保持 3m', 80, 68, 20, '#1f5a3a');
  words('勿摸勿追', 62, 98, 22, '#b8342a');
  // 小海龜
  px(c, '#6a8a54', 36, 62, 6, 5); px(c, '#5a7a4a', 14, 56, 7, 4); px(c, '#5a7a4a', 14, 70, 7, 4); px(c, '#5a7a4a', 29, 56, 5, 4); px(c, '#5a7a4a', 29, 70, 5, 4); px(c, '#6a5a32', 16, 58, 20, 14); px(c, '#8a7444', 18, 60, 16, 10); px(c, '#5a4a28', 25, 60, 1, 10); px(c, '#5a4a28', 18, 64, 16, 1); px(c, '#1a1a1a', 40, 63, 1, 1);
  board(128, 44, 124, 44, '#8a5a32', '#5a361e', '#a8703f');
  words('美人洞', 190, 67, 29, '#fff4d8', SERIF);
  board(128, 92, 60, 26, '#2f86b8', '#1f5f8a');
  words('潛水', 158, 106, 19, '#ffffff');
  board(192, 92, 60, 26, '#f4f1e8', '#b8a888');
  words('民宿', 222, 106, 19, '#5a6a7a');
  board(0, 120, 80, 26, '#d8603a', '#a8452a');
  words('伴手禮', 40, 134, 19, '#fff4dc');
  board(84, 120, 104, 28, '#fffaf0', '#1f8aa8');
  words('玻璃底船', 136, 135, 21, '#1f7a98');
}, 9));
export const SIGN = { beach: [0, 0, 124, 40], rent: [128, 0, 124, 40], turtle: [0, 44, 124, 72], cave: [128, 44, 124, 44], dive: [128, 92, 60, 26], inn: [192, 92, 60, 26], gift: [0, 120, 80, 26], boat: [84, 120, 104, 28] } as const;
// 貼在 Geo 現在的座標上，面向 +z
export function sign(g: Geo, n: keyof typeof SIGN, x: number, y: number, z: number, w: number): void {
  const [a, b, sw, sh] = SIGN[n];
  const h = (w * sh) / sw;
  const [u0, u1, v0, v1] = [a / 256, (a + sw) / 256, 1 - (b + sh) / 192, 1 - b / 192];
  g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
}

// ═══ 地形和水面用同一組格子：近的地方 1 公尺一格，遠的 3 公尺 ═══
export function lands(): { ground: BufferGeometry; water: BufferGeometry } {
  const axis = (a: number, b: number, c: number, d: number) => { const out: number[] = []; for (let v = a; v < b; v += 3) out.push(v); for (let v = b; v < c; v += 1) out.push(v); for (let v = c; v <= d; v += 3) out.push(v); return out; };
  const xs = axis(-107, -50, 28, 88);
  const zs = axis(-128, -92, 34, 88);
  const [pos, tint, path, depth, uv]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  const [idx, wIdx]: [number[], number[]] = [[], []];
  const [X0, X1, Z0, Z1] = [xs[0]!, xs[xs.length - 1]!, zs[0]!, zs[zs.length - 1]!];
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const inl = inland(x, z);
    const c = cliffIn(x, z);
    // 圖的邊緣慢慢低下去，不會看到切開的地形
    const rim = Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
    let y = groundY(x, z, inl);
    if (inl > 0) y = y * smooth(0, 14, rim) - 1.5 * (1 - smooth(0, 8, rim)); else y -= 5 * (1 - smooth(0, 14, rim));
    pos.push(x, y, z);
    uv.push(0, 0);
    depth.push(-y);
    const sandy = c < 0.5 ? 1 - smooth(23.5, 29, inl + noise(x * 0.3, z * 0.3) * 4) : 0;
    path.push(sandy);
    // 左邊的礁岩平台是灰褐色；海底有一片片深一點的碎珊瑚
    const rocky = smooth(-14, -20, x) * smooth(-1.5, 0.8, inl) * smooth(3.2, 0.5, Math.hypot(x + 35.5, z + 56) - 2.6 > 0 ? 0 : 5);
    const patch = smooth(0.12, 0.5, noise(x * 0.19 + 9, z * 0.19)) * smooth(-9, -14, inl) * 0.42;
    const k = 0.94 + noise(x * 0.21, z * 0.21) * 0.07;
    const [a, b, d] = [k * (1 - rocky * 0.4) * (1 - patch * 0.5), k * (1 - rocky * 0.44) * (1 - patch * 0.28), k * (1 - rocky * 0.5) * (1 - patch * 0.42)];
    tint.push(a, b, d);
    if (i + 1 < xs.length && j + 1 < zs.length) { const q = j * xs.length + i; idx.push(q, q + xs.length, q + xs.length + 1, q, q + xs.length + 1, q + 1); }
  }));
  const ground = new BufferGeometry();
  ground.setAttribute('position', new Float32BufferAttribute(pos, 3));
  ground.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  ground.setAttribute('color', new Float32BufferAttribute(tint, 3));
  ground.setAttribute('aPath', new Float32BufferAttribute(path, 1));
  ground.setIndex(idx);
  ground.computeVertexNormals();
  // 水面：有水的格子，加上外面一大圈
  for (let i = 0; i < idx.length; i += 3) if (Math.max(depth[idx[i]!]!, depth[idx[i + 1]!]!, depth[idx[i + 2]!]!) > -0.35) wIdx.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
  const wPos = pos.map((v, i) => (i % 3 === 1 ? 0 : v));
  const FAR = 1400;
  const quad = (x0: number, z0: number, x1: number, z1: number) => { const b = wPos.length / 3; wPos.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x1, 0, z0); depth.push(14, 14, 14, 14); wIdx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  quad(-FAR, -FAR, FAR, Z0); quad(-FAR, Z1, FAR, FAR); quad(-FAR, Z0, X0, Z1); quad(X1, Z0, FAR, Z1);
  const water = new BufferGeometry();
  water.setAttribute('position', new Float32BufferAttribute(wPos, 3));
  water.setAttribute('aDepth', new Float32BufferAttribute(depth, 1));
  water.setIndex(wIdx);
  return { ground, water };
}

// ═══ 花瓶岩：腳細細的（被浪磨的）、往上鼓起來、頂上長滿草木；水面下是寬寬的底座 ═══
// 岩石的顏色慢慢變，不要一格一個顏色
const hex = (a: string, b: string, k: number) => `#${ca.set(a).lerp(cb.set(b), Math.min(1, Math.max(0, k))).getHexString()}`;
const stone = (a: number, b: number, dark = '#a99c83', pale = '#d3c8b2') => hex(dark, pale, 0.5 + noise(a * 0.55, b * 0.75) * 0.5 + noise(a * 1.7 + 5, b * 2.1) * 0.22);
export function vaseRock(g: Geo, green: Geo, r: Rand): void {
  const key = [[-6.4, 5.2], [-4.6, 4.1], [-2.6, 2.9], [-1, 2.15], [0.2, 1.8], [1.3, 1.85], [2.8, 2.35], [4.3, 3.2], [5.8, 4.05], [7.2, 4.65], [8.4, 4.75], [9.3, 4.4], [10, 3.5], [10.5, 1.9], [10.6, 0.01]] as const;
  const radius = (y: number) => { for (let i = 1; i < key.length; i += 1) if (y <= key[i]![0]) { const [a, b] = [key[i - 1]!, key[i]!]; return a[1] + (b[1] - a[1]) * ((y - a[0]) / (b[0] - a[0])); } return 0.01; };
  const [N, M] = [46, 48];
  const at = (i: number, k: number): V3 => {
    const y = -6.4 + (k / M) * 17;
    const a = ((i % N) / N) * Math.PI * 2;
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    // 凹凹凸凸的礁岩，一層一層；兩邊不一樣寬
    const bump = 1 + noise(sx * 1.6 + 3, y * 0.42 + sz * 1.6) * 0.17 + noise(sx * 4 + y * 0.6, sz * 4 + y * 0.5) * 0.09 + Math.sin(y * 2.6 + sx) * 0.022;
    const R = radius(y) * bump * (1 + 0.1 * Math.sin(a + 0.7) * smooth(2, 7, y));
    const top = smooth(9.4, 10.6, y) * noise(sx * 2, sz * 2) * 0.3;
    return [VASE.x + sx * R - 0.05 * Math.max(0, y), y + top, VASE.z + sz * R * 0.92];
  };
  for (let k = 0; k < M; k += 1) for (let i = 0; i < N; i += 1) {
    const y = -6.4 + ((k + 0.5) / M) * 17;
    const tone = (di: number, dk: number) => { const a = (((i + di) % N) / N) * 6.283; const yy = -6.4 + ((k + dk) / M) * 17; const wet = smooth(1.1, 0.3, yy) * smooth(-1.6, -0.2, yy); const c = yy < -0.6 ? stone(Math.sin(a) * 4, yy + Math.cos(a) * 4, '#94886f', '#b8948a') : stone(Math.sin(a) * 4, yy + Math.cos(a) * 4); return wet > 0.02 ? hex(c, '#74724f', wet * 0.8) : c; };
    // 上面鼓出來的底下比較暗
    const under = 0.8 + 0.2 * smooth(6, 8.4, y) + (y < 1 ? 0.1 : 0);
    g.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[i / 4, k / 8], [(i + 1) / 4, k / 8], [(i + 1) / 4, (k + 1) / 8], [i / 4, (k + 1) / 8]], [tone(0, 0), tone(1, 0), tone(1, 1), tone(0, 1)], [under], undefined, true);
  }
  const tones = ['#ffffff', '#e8ffd0', '#cfeab0'];
  for (let i = 0; i < 26; i += 1) { const [a, d] = [i * 2.4, Math.sqrt(i / 26) * 3.9]; const k = 1 + r() * 0.8; blob(green, { x: VASE.x - 0.5 + Math.sin(a) * d, y: 10.25 + k * 0.45 - (d / 4.6) ** 3 * 1.3, z: VASE.z + Math.cos(a) * d * 0.9, rx: k, ry: k * 0.85, n: 26, size: 0.95, tones }, r, 0.55); }
  // 邊邊垂下來的藤
  for (let i = 0; i < 18; i += 1) { const a = (i / 18) * 6.283 + r() * 0.2; for (let k = 0; k < 3; k += 1) blob(green, { x: VASE.x - 0.45 + Math.sin(a) * 4.65, y: 9 - k * 0.55 * (0.5 + r()), z: VASE.z + Math.cos(a) * 4.25, rx: 0.42, ry: 0.5, n: 7, size: 0.6, tones }, r, 0.6); }
}

// ═══ 珊瑚礁崖：沿著崖腳一整片，下面被浪掏空、上面往外鼓、長滿藤；美人洞是凹進去的洞 ═══
export interface Cave { x: number; z: number; w: number; h: number; deep: number }
export function cliffs(g: Geo, green: Geo, caves: readonly Cave[], r: Rand): void {
  const STEP = 0.62;
  const list: { x: number; z: number; H: number; nx: number; nz: number; u: number }[] = [];
  let run = 0;
  for (let i = 0; i + 1 < CLIFF.length; i += 1) {
    const [a, b] = [CLIFF[i]!, CLIFF[i + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / (Math.abs(a[0]) > 60 || a[1] > 45 ? 2.4 : STEP)));
    for (let k = 0; k < n; k += 1) { const t = k / n; list.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, H: a[2] + (b[2] - a[2]) * t, nx: 0, nz: 0, u: run + len * t }); }
    run += len;
  }
  // 往內陸的方向：前後平均，轉角才會順
  list.forEach((p, i) => { const [a, b] = [list[Math.max(0, i - 4)]!, list[Math.min(list.length - 1, i + 4)]!]; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.nx = (b.z - a.z) / l; p.nz = -(b.x - a.x) / l; });
  const [ROWS, BACK] = [26, 6];
  const dark = (p: (typeof list)[number], y: number) => caves.reduce((m, c) => { const d = Math.hypot(p.x - c.x, p.z - c.z); const e = (d / c.w) ** 2 + (Math.max(0, y - 0.4) / c.h) ** 2; return Math.max(m, d < c.w * 1.4 ? smooth(1.12, 0.62, e) * (c.deep / 4) : 0); }, 0);
  const at = (i: number, k: number): V3 => {
    const p = list[i]!;
    const H = p.H * (1 + noise(p.u * 0.13, 4) * 0.12);
    if (k <= ROWS) {
      const v = k / ROWS;
      const y = v * H;
      let inn = 0.55 * smooth(0.2, 0.03, v) - 0.55 * smooth(0.35, 0.78, v) + 1.5 * smooth(0.84, 1, v) ** 2 + noise(p.u * 0.24, y * 0.3) * 0.85 + noise(p.u * 0.85, y * 0.9) * 0.36;
      inn *= Math.min(1, H / 5);
      inn += dark(p, y) * 4;
      return [p.x + p.nx * inn, y - (k ? 0 : 0.9), p.z + p.nz * inn];
    }
    const q = (k - ROWS) / BACK;
    const inn = 1.5 + q * 11;
    const [x, z] = [p.x + p.nx * inn, p.z + p.nz * inn];
    // 最裡面接到地形上
    return [x, Math.max(H + noise(x * 0.4, z * 0.4) * 0.5 + q * 0.6, q > 0.95 ? groundY(x, z) + 0.05 : -99), z];
  };
  for (let i = 0; i + 1 < list.length; i += 1) for (let k = 0; k < ROWS + BACK; k += 1) {
    const p = list[i]!;
    const v = k / ROWS;
    const y = v * p.H;
    const hole = k < ROWS ? dark(p, y) : 0;
    const top = k >= ROWS - 1;
    const strata = Math.sin(y * 2.1 + noise(p.u * 0.2, 1) * 2) > 0.72 ? 0.88 : 1;
    const grass = pick(['#7fa056', '#88a75c', '#789a50'], r());
    const tone = (di: number, dk: number) => { const yy = y + (dk * p.H) / ROWS; const c = stone(p.u + di * 0.62, yy); return top ? grass : hex(hex(c, '#8c8168', smooth(1.1, 0.4, yy) * 0.8), '#93a06c', smooth(0.25, 0.6, noise(p.u * 0.5 + di * 0.31, yy * 0.4 + 7)) * smooth(0.35, 0.8, v) * 0.6); };
    g.quad([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], [[p.u * 0.36, y * 0.36], [(p.u + 0.6) * 0.36, y * 0.36], [(p.u + 0.6) * 0.36, (y + p.H / ROWS) * 0.36], [p.u * 0.36, (y + p.H / ROWS) * 0.36]], [tone(0, 0), tone(1, 0), tone(1, 1), tone(0, 1)], [strata * (1 - Math.min(0.86, hole * 0.95))], undefined, true);
  }
  // 崖頂的樹叢、垂下來的藤
  const tones = ['#ffffff', '#e4f6cc', '#cde6ac', '#f4ffdc'];
  list.forEach((p, i) => {
    if (i % 2 || p.x > 34) return;
    const H = p.H * (1 + noise(p.u * 0.13, 4) * 0.12);
    const k = 0.75 + r() * 0.8;
    const inn = 1.2 + r() * 1.6;
    blob(green, { x: p.x + p.nx * inn, y: H + k * 0.35, z: p.z + p.nz * inn, rx: k, ry: k * 0.8, n: 12, size: k * 0.95, tones }, r, 0.55);
    if (i % 4 === 0 && p.H > 5) { const drop = 0.8 + r() * 2.6; for (let y = 0; y < drop; y += 0.5) blob(green, { x: p.x - p.nx * 0.35, y: H * 0.93 - y, z: p.z - p.nz * 0.35, rx: 0.36, ry: 0.42, n: 5, size: 0.55, tones }, r, 0.5); }
  });
}
// 崖上、沙灘後面的樹叢
export function thicket(green: Geo, r: Rand): void {
  const tones = ['#ffffff', '#e4f6cc', '#cde6ac', '#f4ffdc'];
  for (let n = 0; n < 1500; n += 1) {
    const [x, z] = [-92 + r() * 150, 78 - r() * 190];
    const c = cliffIn(x, z);
    if (c < 3.4 || c > 34 || inland(x, z) < 5 || r() > 1.25 - c * 0.03) continue;
    // 店那一排前後空出來
    if (z > 30 && z < 50 && x > -8 && x < 24 && c < 15) continue;
    const k = 1 + r() * 1.2;
    blob(green, { x, y: groundY(x, z) + (c < 12.5 ? CLIFF.reduce<[number, number]>((b, q) => { const d = Math.hypot(q[0] - x, q[1] - z); return d < b[0] ? [d, q[2]] : b; }, [99, 0])[1] * (1 - smooth(9, 13, c)) : 0) + k * 0.5, z, rx: k, ry: k * 0.8, n: 13, size: k * 1.05, tones }, r, 0.55);
  }
}
// 椰子樹：彎彎的樹幹、一圈垂下來的葉子、椰子
export function palm(bark: Geo, frond: Geo, nuts: Soft, x: number, z: number, H: number, lean: number, dir: number, r: Rand): void {
  const y0 = groundY(x, z) - 0.3;
  const p = (t: number) => new Vector3(x + Math.sin(dir) * lean * t * t, y0 + H * t, z - Math.cos(dir) * lean * t * t);
  const N = 9;
  for (let i = 0; i < N; i += 1) limb(bark, p(i / N), p((i + 1.06) / N), 0.2 - 0.09 * (i / N) + (i ? 0 : 0.07), 0.185 - 0.09 * (i / N), i % 2 ? '#c9b79c' : '#b8a589');
  const top = p(1);
  for (let k = 0; k < 6; k += 1) { const a = k * 1.05; nuts.ball(top.x + Math.sin(a) * 0.24, top.y - 0.16, top.z + Math.cos(a) * 0.24, 0.13, 0.15, 0.13, k % 2 ? '#8aa84a' : '#a8903f', 8); }
  const F = 15;
  for (let i = 0; i < F; i += 1) {
    const a = (i / F) * Math.PI * 2 + r() * 0.25;
    const up = i % 3 === 0 ? 0.9 : i % 3 === 1 ? 0.45 : 0.05;
    const L = 2.5 + r() * 0.7;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const S = 5;
    let q = top.clone();
    let tilt = up;
    for (let k = 0; k < S; k += 1) {
      const n = q.clone().add(new Vector3(dx * Math.cos(tilt), Math.sin(tilt), dz * Math.cos(tilt)).multiplyScalar(L / S));
      // 兩邊往下折一點，看起來才有厚度
      for (const s of [-1, 1]) {
        const [w0, w1] = [0.62, 0.62];
        const [sx, sz] = [dz * s, -dx * s];
        const c = pick(['#ffffff', '#f2ffd8', '#e2f4c4'], r());
        g4(frond, [q.x, q.y, q.z], [n.x, n.y, n.z], [n.x + sx * w1, n.y - 0.26, n.z + sz * w1], [q.x + sx * w0, q.y - 0.26, q.z + sz * w0], [[k / S, 0.5], [(k + 1) / S, 0.5], [(k + 1) / S, s > 0 ? 1 : 0], [k / S, s > 0 ? 1 : 0]], c, i % 3 === 2 ? 0.8 : 1);
      }
      q = n;
      tilt -= 0.36;
    }
  }
}
const g4 = (g: Geo, a: V3, b: V3, c: V3, d: V3, uv: [number, number][], color: string, shade: number) => g.quad([a, b, c, d], uv, [color], [shade], [0, 1, 0], true);

// 寄居蟹：螺殼、兩隻眼睛、腳和大螯（頭朝 +z，長度約 0.24）
export function hermitCrab(): BufferGeometry {
  const g = new Soft();
  const tones = ['#e8c8a0', '#c87848', '#f0dcc0', '#b8683c'];
  for (let k = 0; k < 6; k += 1) g.ball(k * 0.008, 0.075 + k * 0.012, -0.03 - k * 0.026, 0.07 - k * 0.0105, 0.068 - k * 0.01, 0.05 - k * 0.005, tones[k % 4]!, 10);
  g.ball(0, 0.04, 0.035, 0.036, 0.028, 0.045, '#e0603a', 8);
  for (const s of [-1, 1]) {
    g.tube(new Vector3(s * 0.014, 0.06, 0.07), new Vector3(s * 0.02, 0.095, 0.085), 0.006, '#e0603a', '#1a1a22', 5);
    for (let k = 0; k < 3; k += 1) { const z = 0.05 - k * 0.024; g.tube(new Vector3(s * 0.025, 0.035, z), new Vector3(s * 0.075, 0.045, z + 0.008), 0.008, '#d8502e', '#d8502e', 5); g.tube(new Vector3(s * 0.075, 0.045, z + 0.008), new Vector3(s * 0.1, 0.003, z + 0.012), 0.007, '#f08a5a', '#f08a5a', 5); }
    g.tube(new Vector3(s * 0.025, 0.035, 0.065), new Vector3(s * 0.05, 0.03, 0.105), 0.011, '#d8502e', '#d8502e', 5);
    g.ball(s * 0.05, 0.032, 0.122, 0.02 + (s > 0 ? 0.007 : 0), 0.017, 0.026, '#f0744a', 7);
  }
  return g.build();
}
// 海草床：一叢細細的帶狀葉子，尖端隨水搖
export function blades(g: Soft, x: number, y: number, z: number, h: number, tone: string, r: Rand): void {
  for (let k = 0; k < 5; k += 1) {
    const [a, b, hh] = [r() * 6.28, r() * 6.28, h * (0.6 + r() * 0.6)];
    const [px0, pz] = [x + Math.sin(a) * r() * 0.22, z + Math.cos(a) * r() * 0.22];
    const [wx, wz] = [Math.cos(b) * 0.022, Math.sin(b) * 0.022];
    for (const f of [1, -1]) {
      const verts: Parameters<Soft['mesh']>[0] = [];
      const idx: number[] = [];
      for (let i = 0; i <= 2; i += 1) for (const s of [-1, 1]) {
        const t = i / 2;
        const w = s * f * (1 - t * 0.65);
        verts.push({ p: [px0 + wx * w + Math.sin(a) * t * t * hh * 0.35, y + t * hh, pz + wz * w + Math.cos(a) * t * t * hh * 0.35], n: [0, 1, 0.2], c: t > 0.6 ? '#b4dc7c' : tone, uv: [0, t * 0.9] });
        if (i && s > 0) { const q = i * 2; idx.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); }
      }
      g.mesh(verts, idx);
    }
  }
}

// ═══ 玻璃底船：頭朝 +z，水面在 y = 0 ═══
// 船底的玻璃：底下的沙地、珊瑚、光紋跟著船往後退，幾條小魚游過去
export function pane(kit: Kit, sea: Sea): ShaderMaterial {
  return kit.keep(new ShaderMaterial({
    fog: false, uniforms: { ...sea },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${LIB} varying vec2 vP; void main(){
      vec2 p = floor(vP * 26.) / 26.; vec2 f = uBoat.zw; vec2 w = uBoat.xy + vec2(f.y * p.x + f.x * p.y, -f.x * p.x + f.y * p.y);
      vec3 c = mix(uFlat, uBright, .35 + .3 * vn(w * .9));
      float reef = vn(w * 1.5 + 7.); c = mix(c, uDeep * 1.15, smoothstep(.52, .6, reef) * .6);
      c = mix(c, vec3(.95, .5, .5) * (.35 + uBright * .6), smoothstep(.72, .76, vn(w * 2.6 + 3.)) * .5);
      c += uCausC * caus(w * .55) * .4;
      for (int k = 0; k < 4; k++) { float g = float(k); float d = fract(uTime * (.07 + g * .013) + g * .29); vec2 q = p - vec2(mix(-.6, .6, d), -1.1 + g * .82 + sin(uTime * .6 + g) * .1);
        float body = step(length(q * vec2(9., 19.)), 1.) + step(abs(q.x + .13), .035) * step(abs(q.y), .05); c = mix(c, k == 1 || k == 3 ? vec3(1., .82, .25) : vec3(.95, .98, 1.), min(1., body) * mix(.9, .45, sNight)); }
      float gl = smoothstep(.04, 0., abs(vP.x + vP.y * .35 + .25)) + smoothstep(.02, 0., abs(vP.x + vP.y * .35 + .15)); c += gl * .12;
      gl_FragColor = vec4(c, 1.); }`,
  }));
}
export const BOAT_SEAT: V3 = [-0.6, 0.62, 1.05];
export function glassBoat(paintG: Geo, wood: Geo, glass: Geo, lamps: Geo, signs: Geo): void {
  const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const ring = (y: number, w: number, l: number, up = 0): V3[] => [[0, y + up, l], [w * 0.62, y + up * 0.6, l * 0.74], [w, y + up * 0.15, l * 0.36], [w, y, -l * 0.8], [w * 0.86, y, -l * 0.97], [-w * 0.86, y, -l * 0.97], [-w, y, -l * 0.8], [-w, y + up * 0.15, l * 0.36], [-w * 0.62, y + up * 0.6, l * 0.74]];
  const out = [ring(-0.32, 0.72, 2.3), ring(0.02, 1, 2.75, 0.06), ring(0.3, 1.1, 2.95, 0.16), ring(0.62, 1.15, 3.1, 0.3), ring(0.7, 1.16, 3.14, 0.31)];
  const tones = ['#c8483a', '#ffffff', '#2f9fc0', '#ffffff'];
  const inn = [ring(0.16, 0.98, 2.7), ring(0.7, 1.06, 2.98, 0.31)];
  const N = 9;
  for (let i = 0; i < N; i += 1) {
    const j = (i + 1) % N;
    for (let k = 0; k < 4; k += 1) paintG.quad([out[k]![j]!, out[k]![i]!, out[k + 1]![i]!, out[k + 1]![j]!], uv, [tones[k]!], [k ? 1 : 0.8]);
    paintG.quad([inn[0]![i]!, inn[0]![j]!, inn[1]![j]!, inn[1]![i]!], uv, ['#e8eef0'], [0.8, 0.8, 1, 1]);
    wood.quad([out[4]![j]!, out[4]![i]!, inn[1]![i]!, inn[1]![j]!], uv, ['#b07a48'], [1], [0, 1, 0]);
    wood.quad([inn[0]![j]!, inn[0]![i]!, [0, 0.16, 0], [0, 0.16, 0]], uv, ['#c89a68'], [0.95], [0, 1, 0]);
    paintG.quad([out[0]![i]!, out[0]![j]!, [0, -0.36, 0], [0, -0.36, 0]], uv, ['#c8483a'], [0.75], [0, -1, 0]);
  }
  // 船底中間一長條玻璃，看得到底下的藍綠色
  glass.box(0, 0.175, 0.2, 0.62, 0.02, 3, { color: '#ffffff' });
  for (const s of [-1, 1]) { wood.box(s * 0.35, 0.2, 0.2, 0.08, 0.1, 3.16, { color: '#8a5a32', along: true }); wood.box(0, 0.2, 0.2 + s * 1.54, 0.78, 0.1, 0.08, { color: '#8a5a32' }); }
  for (const z of [-0.55, 0.45]) wood.box(0, 0.2, z, 0.62, 0.05, 0.04, { color: '#8a5a32' });
  // 兩邊各三張小椅子
  for (const s of [-1, 1]) for (const z of [1.05, 0, -1.05]) {
    paintG.box(s * 0.6, 0.55, z, 0.46, 0.07, 0.44, { color: '#2f9fc0', top: '#4ab8d4' });
    paintG.box(s * 0.6, 0.82, z - 0.23, 0.46, 0.42, 0.05, { color: '#2f9fc0' });
    paintG.box(s * 0.6, 0.35, z, 0.1, 0.4, 0.1, { color: '#dfe6ea' });
  }
  // 船尾：舵輪、小棚子、燈串、救生圈
  wood.box(0.55, 0.56, -1.75, 0.5, 0.8, 0.22, { color: '#a8743f', ao: 0.7 });
  for (let k = 0; k < 10; k += 1) { const a = (k / 10) * 6.283; wood.box(0.55 + Math.sin(a) * 0.17, 1.12 + Math.cos(a) * 0.17, -1.86, 0.1, 0.1, 0.04, { color: '#6f4a2c' }); }
  for (const [x, z] of [[-0.95, -1.95], [0.95, -1.95], [-0.88, -2.85], [0.88, -2.85]] as const) paintG.cyl(x, 0.6, z, 0.03, 0.03, 1.85, 6, '#f4f0e4');
  for (let k = 0; k < 8; k += 1) {
    const [a, b] = [-1.2 + k * 0.3, -0.9 + k * 0.3];
    const y = (x: number) => 2.62 - x * x * 0.13;
    const c = k % 2 ? '#ffffff' : '#ff7a4a';
    paintG.quad([[a, y(a), -1.75], [b, y(b), -1.75], [b, y(b), -3.02], [a, y(a), -3.02]], uv, [c], [1]);
    paintG.quad([[b, y(b) - 0.01, -1.75], [a, y(a) - 0.01, -1.75], [a, y(a) - 0.01, -3.02], [b, y(b) - 0.01, -3.02]], uv, [c], [0.7]);
    for (const [z, s] of [[-1.745, 1], [-3.025, -1]] as const) { const [p, q] = s > 0 ? [a, b] : [b, a]; paintG.quad([[p, y(p) - 0.15, z], [q, y(q) - 0.15, z], [q, y(q), z], [p, y(p), z]], uv, [c], [0.92]); }
  }
  for (let k = 0; k < 6; k += 1) lamps.cyl(-1 + k * 0.4, 2.26, -1.72, 0.045, 0.045, 0.09, 7, '#ffffff', 1, '#ffffff');
  for (let k = 0; k < 12; k += 1) { const a = (k / 12) * 6.283; paintG.box(1.19, 0.42 + Math.cos(a) * 0.17, -1.2 + Math.sin(a) * 0.17, 0.07, 0.1, 0.1, { color: Math.floor(k / 3) % 2 ? '#e23a2a' : '#ffffff' }); }
  // 船名：兩邊
  const m = signs.m.clone();
  for (const s of [-1, 1]) { signs.at(s * 1.175, 0.4, 0.05, (s * Math.PI) / 2); sign(signs, 'boat', 0, 0, 0, 1.35); }
  signs.m.copy(m);
  // 船頭：一盞燈、小旗子
  paintG.cyl(0, 0.95, 2.86, 0.025, 0.02, 0.9, 6, '#f4f0e4');
  lamps.box(0, 1.9, 2.86, 0.14, 0.16, 0.14, { color: '#ffffff' });
}
