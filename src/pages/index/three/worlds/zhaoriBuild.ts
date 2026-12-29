// 綠島朝日溫泉自己東西的畫法：礁岩和草坡的地面、溫泉水、池緣的石頭、奇岩（將軍岩、哈巴狗岩、睡美人岩、樓門岩）、機車、燈塔、公路、林投、流星。
import type { BufferGeometry} from 'three';
import { AdditiveBlending, CircleGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type MeshLambertMaterial, type Texture, type WebGLProgramParametersWithUniforms } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from '../build';
import type { Air } from '../clouds';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { SURF, WASH } from '../surf';
import { cutout, paint, pick, tile } from '../textures';
import type { Parts} from './yehliuBuild';
import { Rock, bar, noise3, type GroundUniforms, type V3 } from './yehliuBuild';
import { ROAD_LEN, roadAt, type Pool } from './zhaoriPath';

type Rand = () => number;
// 在現在的座標裡（g.at 之後）畫一根棍子，畫完座標不變
function lbar(g: Geo, a: V3, b: V3, radius: number, color: string): void {
  const m = g.m.clone();
  const [p, q] = [new Vector3(...a).applyMatrix4(m), new Vector3(...b).applyMatrix4(m)];
  bar(g, [p.x, p.y, p.z], [q.x, q.y, q.z], radius, color);
  g.m.copy(m);
}
const FONT = '"Noto Sans TC", "PingFang TC", sans-serif';
const SERIF = '"Noto Serif TC", "Songti TC", serif';

// ── 貼圖 ──
// 珊瑚礁岩：灰黑色、坑坑疤疤，邊緣有一點亮
export const reefTexture = (): Texture => tile(paint(192, 192, (c, r) => {
  const N = 192;
  const dot = (col: string, x: number, y: number, w = 1, h = 1) => px(c, col, ((Math.floor(x) % N) + N) % N, ((Math.floor(y) % N) + N) % N, w, h);
  px(c, '#8d857a', 0, 0, N, N);
  for (let i = 0; i < 110; i += 1) {
    const [x, y, w] = [r() * N, r() * N, 7 + r() * 15];
    const tone = pick([['#9c9488', '#a39b8e'], ['#7f776d', '#857d72'], ['#968b7c', '#8a8072'], ['#77716a', '#7c756c']], r());
    for (let k = 0; k < 80; k += 1) dot(pick(tone, r()), x + (r() + r() - 1) * w, y + (r() + r() - 1) * w * 0.8, 2, 1 + Math.floor(r() * 2));
  }
  for (let i = 0; i < 2300; i += 1) dot(pick(['#aba293', '#6f6860', '#9d9384', '#645e58', '#b6ad9c'], r()), r() * N, r() * N);
  // 坑洞：上緣暗、下緣亮
  for (let i = 0; i < 240; i += 1) {
    const [x, y, w, h] = [r() * N, r() * N, 2 + Math.floor(r() * 4), 1 + Math.floor(r() * 3)];
    for (let j = 0; j < h; j += 1) for (let k = 0; k < w; k += 1) dot(j ? '#504a46' : '#433e3b', x + k, y + j);
    for (let k = 0; k < w; k += 1) dot('#bdb4a3', x + k, y + h);
  }
}, 7001));
// 山坡、草原：很綠的短草，零星的小花
export const meadowTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#5f9440', 0, 0, 128, 128);
  for (let i = 0; i < 3000; i += 1) px(c, pick(['#4f8236', '#6da349', '#7fb356', '#578c3b', '#93c062', '#48772f'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 2 + Math.floor(r() * 3));
  for (let i = 0; i < 26; i += 1) { const [x, y] = [Math.floor(r() * 126), Math.floor(r() * 126)]; px(c, pick(['#fff6d8', '#ffe06a', '#f4c8e0'], r()), x, y, 1, 1); }
}, 7002));
// 公路：柏油、白邊線、中間黃虛線（橫的是寬、直的是 6 公尺）
export const roadTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#6a6c74', 0, 0, 64, 64);
  for (let i = 0; i < 1500; i += 1) px(c, pick(['#5f6169', '#757780', '#666870', '#7d7f88', '#595b63'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1, 1);
  px(c, '#eceadf', 3, 0, 2, 64);
  px(c, '#eceadf', 59, 0, 2, 64);
  px(c, '#f2c03c', 31, 0, 2, 34);
  for (let i = 0; i < 60; i += 1) px(c, '#6a6c74', pick([3, 4, 59, 60, 31, 32], r()), Math.floor(r() * 64), 1, 1);
}, 7003));
// 林投：長長的葉子，邊緣鋸齒
export const bladeTexture = (): Texture => cutout(paint(12, 48, (c, r) => {
  for (let y = 0; y < 48; y += 1) {
    const w = Math.max(1, Math.round(5 * Math.min(1, (y + 2) / 16)));
    px(c, '#3d6b38', 6 - w, y, w, 1);
    px(c, '#5c9148', 6, y, w, 1);
    if (y % 3 === 0 && w > 2) px(c, '#7fae5c', 6 - w, y, 1, 1);
    if (r() < 0.6) px(c, '#86b562', 6, y, 1, 1);
  }
}, 7004));
// ── 牌子 ──
const SIGN_W = 512;
const SIGN_H = 384;
export const SIGN = {
  gate: [0, 0, 512, 104], island: [0, 104, 256, 128], down: [256, 104, 256, 64], sunrise: [256, 168, 256, 64], light: [0, 232, 256, 56], egg: [256, 232, 256, 56],
  warm: [0, 288, 96, 48], mild: [96, 288, 96, 48], hot: [192, 288, 96, 48], arch: [288, 288, 224, 48], limit: [0, 336, 48, 48], deer: [48, 336, 48, 48], rock: [96, 336, 256, 48],
} as const;
export const signTexture = (): Texture => cutout(paint(SIGN_W, SIGN_H, (c, r) => {
  const word = (t: string, x: number, y: number, font: string, color: string) => { c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const board = ([x, y, w, h]: readonly [number, number, number, number], bg: string, edge: string) => { px(c, edge, x, y, w, h); px(c, bg, x + 4, y + 4, w - 8, h - 8); for (let i = 0; i < w * 0.7; i += 1) px(c, 'rgba(40,20,10,0.14)', x + 4 + Math.floor(r() * (w - 30)), y + 4 + Math.floor(r() * (h - 8)), 10 + Math.floor(r() * 16), 1); };
  board(SIGN.gate, '#7a4a2a', '#4a2c1a');
  word('朝日溫泉', 256, 46, `900 58px ${SERIF}`, '#fff1cc');
  word('ZHAORI  HOT  SPRING', 256, 86, `700 17px ${FONT}`, '#f0d49a');
  // 小島的地圖
  px(c, '#2a6f8f', 0, 104, 256, 128);
  px(c, '#3f93ad', 4, 108, 248, 120);
  for (let i = 0; i < 90; i += 1) px(c, '#7cc4d2', 6 + Math.floor(r() * 236), 110 + Math.floor(r() * 114), 5, 1);
  c.fillStyle = '#f0dfae'; c.beginPath(); c.ellipse(186, 170, 45, 42, 0.3, 0, 7); c.fill();
  c.fillStyle = '#6da64c'; c.beginPath(); c.ellipse(186, 170, 40, 37, 0.3, 0, 7); c.fill();
  c.strokeStyle = '#fff4d0'; c.lineWidth = 2; c.beginPath(); c.ellipse(186, 170, 31, 28, 0.3, 0, 7); c.stroke();
  c.fillStyle = '#3f7a38'; c.beginPath(); c.moveTo(166, 180); c.lineTo(184, 150); c.lineTo(204, 180); c.fill();
  px(c, '#e8442f', 213, 192, 7, 7);
  word('綠島', 74, 158, `900 46px ${FONT}`, '#ffffff');
  word('GREEN ISLAND', 74, 196, `800 15px ${FONT}`, '#e4f6f4');
  board(SIGN.down, '#8a5a34', '#5a3820');
  word('↓ 溫泉・日出平台', 384, 137, `900 27px ${FONT}`, '#fff1cc');
  board(SIGN.sunrise, '#8a5a34', '#5a3820');
  word('日出平台 SUNRISE', 384, 201, `900 24px ${FONT}`, '#fff1cc');
  board(SIGN.light, '#f4f0e4', '#2f5f8f');
  word('綠島燈塔 →', 128, 261, `900 28px ${FONT}`, '#2f5f8f');
  board(SIGN.egg, '#f4e6c4', '#8a3a1a');
  word('煮蛋區・小心燙', 384, 261, `900 28px ${FONT}`, '#8a3a1a');
  for (const [k, t, col] of [['warm', '溫', '#e8923a'], ['mild', '微溫', '#3f9aa8'], ['hot', '熱', '#d0402c']] as const) { board(SIGN[k], '#fff4dc', col); word(t, SIGN[k][0] + 48, 313, `900 28px ${FONT}`, col); }
  board(SIGN.arch, '#8a5a34', '#5a3820');
  word('樓門岩', 400, 313, `900 28px ${FONT}`, '#fff1cc');
  // 速限 40、小心梅花鹿
  c.fillStyle = '#d8281e'; c.beginPath(); c.arc(24, 360, 23, 0, 7); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(24, 360, 17, 0, 7); c.fill();
  word('40', 24, 361, `900 22px ${FONT}`, '#20242c');
  c.fillStyle = '#d8281e'; c.beginPath(); c.moveTo(72, 337); c.lineTo(95, 381); c.lineTo(49, 381); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(72, 345); c.lineTo(88, 377); c.lineTo(56, 377); c.fill();
  px(c, '#20242c', 66, 364, 11, 5); px(c, '#20242c', 66, 368, 2, 7); px(c, '#20242c', 75, 368, 2, 7); px(c, '#20242c', 75, 357, 3, 8); px(c, '#20242c', 76, 355, 5, 4); px(c, '#20242c', 77, 351, 1, 4); px(c, '#20242c', 80, 351, 1, 4);
  board(SIGN.rock, '#5a5a5e', '#36363a');
  word('哈巴狗岩・睡美人岩', 224, 361, `900 23px ${FONT}`, '#f4f0e4');
}, 1));
export const signUv = ([x, y, w, h]: readonly [number, number, number, number]): [number, number][] => [[x / SIGN_W, 1 - (y + h) / SIGN_H], [(x + w) / SIGN_W, 1 - (y + h) / SIGN_H], [(x + w) / SIGN_W, 1 - y / SIGN_H], [x / SIGN_W, 1 - y / SIGN_H]];
// 牌面朝 +z；both 兩面都有字
export function panel(t: Parts, key: keyof typeof SIGN, x: number, y: number, z: number, w: number, both = false): void {
  const at = SIGN[key];
  const h = (w * at[3]) / at[2];
  // 牌子的背面（圓的、三角形的路標另外畫）
  if (key !== 'limit' && key !== 'deer') t.wood.box(x, y, z - 0.025, w, h, 0.04, { color: '#7a5434', along: true });
  t.sign.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], signUv(at), ['#ffffff'], [1]);
  if (both) t.sign.quad([[x + w / 2, y - h / 2, z - 0.09], [x - w / 2, y - h / 2, z - 0.09], [x - w / 2, y + h / 2, z - 0.09], [x + w / 2, y + h / 2, z - 0.09]], signUv(at), ['#ffffff'], [1]);
}

// ── 地面：礁岩（裂縫、潮池、被浪打濕、白沫），草坡，陡的地方露出岩壁 ──
export function reefGround(kit: Kit, u: GroundUniforms): MeshLambertMaterial {
  const m = kit.lambert(reefTexture());
  const grass = kit.keep(meadowTexture());
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, { uTime: kit.time, uGrass: { value: grass }, uHor: u.hor, uUp: u.up, uFoam: u.foam, uLace: u.lace, uSun: u.sun });
    sh.vertexShader = `attribute float aSea, aGreen, aSand;\nvarying float vSea, vGreen, vSand;\nvarying vec3 vG;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSea = aSea; vGreen = aGreen; vSand = aSand; vG = position;');
    sh.fragmentShader = `uniform float uTime; uniform sampler2D uGrass, uLace; uniform vec3 uHor, uUp, uFoam, uSun; varying float vSea, vGreen, vSand; varying vec3 vG;
      ${SURF}${WASH}
      float gPool, gFoam;
      ${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec2 gp = (floor(vG.xz * 26.) + .5) / 26.;
        vec3 gn = normalize(cross(dFdx(vG), dFdy(vG)));
        float steep = 1. - smoothstep(.62, .92, abs(gn.y));
        // 陡的崖壁：貼圖、混草的點都改成從側面貼，才不會被拉長
        vec2 sideUv = abs(gn.x) > abs(gn.z) ? vG.zy : vG.xy;
        float dith = sHash(floor(mix(vG.xz, sideUv, step(.5, steep)) * 13.) + 7.);
        vec4 rockC = mix(texture2D(map, vG.xz * .2), texture2D(map, sideUv * .24), step(.5, steep));
        // 岩層：厚薄不一，有的地方斷掉
        float lay = vG.y * .85 + sNoise(gp * .16) * 2.2 + sNoise(sideUv * .7) * .5;
        float seam = smoothstep(.0, .16, fract(lay)) * (.8 + .2 * step(.5, sHash(vec2(floor(lay), 3.))));
        float broken = smoothstep(.35, .6, sNoise(sideUv * .55 + 30.));
        rockC.rgb *= mix(vec3(1.), mix(vec3(.58, .53, .52), vec3(1.12, 1.03, .93), mix(1., seam, broken)) * (.8 + .42 * sNoise(sideUv * 1.1 + 9.)), steep);
        rockC.rgb *= .8 + .36 * sNoise(gp * .3 + 11.);
        rockC.rgb *= mix(vec3(1.06, .97, .88), vec3(.92, .98, 1.08), smoothstep(.3, .7, sNoise(gp * .13 + 23.)));
        // 裂縫：像蜘蛛網一樣歪歪的
        vec2 cw = gp + (vec2(sNoise(gp * .8), sNoise(gp * .8 + 31.)) - .5) * 1.5;
        float j1 = abs(fract(dot(cw, vec2(.29, .12))) - .5), j2 = abs(fract(dot(cw, vec2(-.13, .25))) - .5);
        float crack = max(smoothstep(.476, .488, j1), smoothstep(.478, .49, j2)) * (1. - steep) * (1. - vSand);
        rockC.rgb *= 1. - .6 * crack;
        // 靠海的石頭上一層綠綠的海藻
        float algae = smoothstep(6.2, 1., vSea + sNoise(gp * .8) * 3. - 1.4);
        rockC.rgb = mix(rockC.rgb, rockC.rgb * vec3(.72, .98, .5), algae * .85);
        vec3 sandC = vec3(.93, .86, .7) * (.9 + .16 * sHash(gp * 3.)) * (.94 + .1 * sNoise(gp * 1.2));
        rockC.rgb = mix(rockC.rgb, sandC, step(dith * .86 + .07, vSand));
        vec2 ws = wash(gp, vSea + (sNoise(gp * 1.3) - .5) * 1.6 - crack * .8, crack);
        rockC.rgb *= mix(1., .62, ws.x);
        gFoam = step(1. - ws.y, texture2D(uLace, gp * .21).r) * step(.02, ws.y);
        // 潮池：低低的地方一灘一灘，青藍色的水
        float low = sNoise(gp * .36 + 17.) * .72 + sNoise(gp * 1.3) * .28;
        float where = (1. - vGreen) * (1. - vSand) * smoothstep(2.4, 1.9, vG.y) * step(.5, vG.y) * (1. - steep);
        gPool = step(.7, low) * step(.5, where);
        rockC.rgb *= mix(1., .7, step(.665, low) * step(.5, where));
        vec4 grassC = texture2D(uGrass, vG.xz * .23);
        grassC.rgb *= .84 + .34 * sNoise(gp * .12 + 5.);
        grassC.rgb = mix(grassC.rgb, grassC.rgb * vec3(1.2, 1.06, .66), smoothstep(.52, .8, sNoise(gp * .07 + 40.)) * .7);
        diffuseColor *= mix(rockC, grassC, step(dith * .86 + .07, vGreen * (1. - smoothstep(.3, .7, steep))));`)
      .replace('#include <opaque_fragment>', `
        { vec3 gd = normalize(vG - cameraPosition);
          vec2 rip = vec2(sin(gp.x * 9. + uTime * 1.6 + gp.y * 4.), sin(gp.y * 11. - uTime * 1.3)) * .012;
          vec3 gr = normalize(vec3(gd.x + rip.x, abs(gd.y), gd.z + rip.y));
          float to = pow(max(0., dot(normalize(gr.xz), normalize(uSun.xz))) , 6.);
          vec3 mirror = mix(uHor * (.55 + .75 * to), uUp, smoothstep(.0, .55, gr.y));
          float gf = .3 + .6 * pow(1. - abs(gd.y), 3.);
          outgoingLight = mix(outgoingLight, mix(outgoingLight * vec3(.42, .72, .74), mirror, gf), gPool * .92);
          outgoingLight = mix(outgoingLight, uFoam, gFoam * .92); }
        #include <opaque_fragment>`);
  };
  return m;
}

// ── 公路：一條帶子貼在地上 ──
export function roadRibbon(half: number, lift: (x: number, z: number, y: number) => number): BufferGeometry {
  const g = new Geo();
  const N = Math.round(ROAD_LEN / 1.1);
  // 貼圖接得起來：整圈剛好整數個
  const turns = Math.round(ROAD_LEN / 6);
  const K = 4;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [roadAt((i / N) * ROAD_LEN), roadAt(((i + 1) / N) * ROAD_LEN)];
    const [v0, v1] = [(i / N) * turns, ((i + 1) / N) * turns];
    const v = (q: typeof a, k: number): V3 => { const s = (k / K) * 2 * half - half; const [x, z] = [q.x - q.tz * s, q.z + q.tx * s]; return [x, lift(x, z, q.y), z]; };
    for (let k = 0; k < K; k += 1) g.quad([v(a, k), v(a, k + 1), v(b, k + 1), v(b, k)], [[k / K, v0], [(k + 1) / K, v0], [(k + 1) / K, v1], [k / K, v1]], ['#ffffff'], [1], [0, 1, 0], true);
  }
  return g.build();
}

// ── 石頭 ──
const tmpC = new Color();
const tmpD = new Color();
export interface Tone { low: string; mid: string; top: string }
export const REEF: Tone = { low: '#3e3a38', mid: '#6f675e', top: '#9a9082' };
export const WALL: Tone = { low: '#4a423d', mid: '#80736a', top: '#a4978a' };
export const LAVA: Tone = { low: '#4a4038', mid: '#83705c', top: '#b09a7c' };
const shadeOf = (t: Tone, k: number) => (k < 0.5 ? tmpC.set(t.low).lerp(tmpD.set(t.mid), k * 2) : tmpC.set(t.mid).lerp(tmpD.set(t.top), k * 2 - 1)).clone();
// 礁石：尖尖角角的一塊
export function crag(g: Rock, x: number, y: number, z: number, R: number, H: number, seed: number, tone: Tone = REEF, n = 13, m = 7): void {
  const ry = seed * 1.7;
  g.skin(m, n, (i, k) => {
    const t = k / m;
    const a = (i / n) * Math.PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const nz = noise3(ca * 1.5 + seed, t * 2, sa * 1.5) * 0.42 + noise3(ca * 3.4 + seed, t * 4, sa * 3.4 + 4) * 0.24;
    const q = R * Math.cos(t * Math.PI * 0.5) ** 0.62 * (1 + nz);
    const [lx, lz] = [ca * q * 1.25, sa * q * 0.85];
    return { p: [x + lx * Math.cos(ry) - lz * Math.sin(ry), y + H * (t + nz * 0.22 * t), z + lx * Math.sin(ry) + lz * Math.cos(ry)], c: shadeOf(tone, Math.min(1, Math.max(0, t * 0.8 + nz * 0.7 + 0.12))), pit: 0.75 };
  }, true);
}
// 一團：奇岩用這個一塊一塊堆
export function lump(g: Rock, x: number, y: number, z: number, rx: number, ry: number, rz: number, seed: number, tone: Tone = LAVA, rough = 1, n = 22, m = 13): void {
  g.skin(m, n, (i, k) => {
    const v = (k / m) * Math.PI;
    const a = (i / n) * Math.PI * 2;
    const [cx, cy, cz] = [Math.cos(a) * Math.sin(v), -Math.cos(v), Math.sin(a) * Math.sin(v)];
    const d = 1 + (noise3(cx * 1.6 + seed, cy * 1.6, cz * 1.6) * 0.16 + noise3(cx * 4 + seed, cy * 5, cz * 4) * 0.09) * rough;
    return { p: [x + cx * rx * d, y + cy * ry * d, z + cz * rz * d], c: shadeOf(tone, Math.min(1, Math.max(0, cy * 0.4 + 0.5 + (d - 1) * 1.6))), pit: 0.5 };
  }, true);
}
// 一長條的山脊（睡美人）：keys 是 [沿著走幾公尺, 多高, 多厚]
export function ridge(g: Rock, x: number, z: number, turn: number, keys: readonly V3[], seed: number, tone: Tone = LAVA): void {
  const rows = 64;
  const n = 16;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (u: number, col: 1 | 2) => { let i = 0; while (i < keys.length - 2 && keys[i + 1]![0] < u) i += 1; const [a, b] = [keys[i]!, keys[i + 1]!]; const k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))); return a[col] + (b[col] - a[col]) * (0.5 - 0.5 * Math.cos(k * Math.PI)); };
  const [u0, u1] = [keys[0]![0], keys[keys.length - 1]![0]];
  g.skin(rows, n, (i, k) => {
    const u = u0 + ((u1 - u0) * k) / rows;
    const a = (i / n) * Math.PI * 2;
    const [h, w] = [at(u, 1), at(u, 2)];
    const d = 1 + noise3(u * 0.35 + seed, Math.sin(a) * 1.4, Math.cos(a) * 1.4) * 0.12 + noise3(u * 0.9 + seed, Math.sin(a) * 3, Math.cos(a) * 3) * 0.06;
    const [ly, lz] = [-2 + (h + 2) * (0.5 + 0.5 * Math.sin(a) * d), Math.cos(a) * w * d];
    return { p: [x + u * c + lz * s, ly, z - u * s + lz * c], c: shadeOf(tone, Math.min(1, Math.max(0, 0.45 + 0.42 * Math.sin(a) + (d - 1) * 2))), pit: 0.5 };
  });
}
// 樓門岩：公路從石頭的拱門底下穿過去。axis 是公路的方向
export function rockGate(g: Rock, x: number, y: number, z: number, tx: number, tz: number, half: number, H: number, seed: number): void {
  const rows = 34;
  const n = 14;
  g.skin(rows, n, (i, k) => {
    const v = (k / rows) * Math.PI;
    const a = (i / n) * Math.PI * 2;
    // 沿著拱走：兩腳粗、上面細
    const [px0, py0] = [-Math.cos(v) * half, Math.sin(v) ** 0.7 * H - 1.5 * (1 - Math.sin(v))];
    const thick = 2.1 + 2.5 * (1 - Math.sin(v)) ** 1.2;
    const [ox, oy] = [-Math.cos(v), Math.sin(v)];
    const d = 1 + noise3(v * 2.2 + seed, Math.cos(a) * 1.5, Math.sin(a) * 1.5) * 0.24 + noise3(v * 6 + seed, Math.cos(a) * 3, Math.sin(a) * 3) * 0.1;
    // 往外鼓、往裡收，路才走得過去
    const out = Math.cos(a) * thick * d;
    const push = out < 0 ? out * 0.45 : out * 1.15;
    const [lx, ly, lz] = [px0 + ox * push, py0 + oy * push * 0.9, Math.sin(a) * thick * 1.25 * d];
    return { p: [x - tz * lx + tx * lz, y + ly, z + tx * lx + tz * lz], c: shadeOf(LAVA, Math.min(1, Math.max(0, 0.42 + 0.3 * oy * Math.cos(a) + (d - 1) * 1.6))), pit: 0.6 };
  }, true);
}

// ── 溫泉池 ──
const uv4: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
// 池緣：一塊一塊砌起來的石頭，裡面一圈可以坐的台階。gap 是下池子的開口（弧度）
export function poolWall(t: Parts, p: Pool, ground: number, r: Rand, gap: number): void {
  const g = t.stone;
  const n = Math.round(p.r * 7.2);
  const tones = ['#a39a8c', '#968d80', '#b0a798', '#8b8377', '#a99e8c'];
  const near = (a: number) => Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap)));
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const w = ((p.r + 0.3) * Math.PI * 2) / n;
    const open = near(a) < 0.62 / p.r;
    const top = p.y + (open ? 0.04 : 0.17 + r() * 0.07);
    const d = 0.52 + r() * 0.12;
    g.at(p.x + Math.sin(a) * (p.r + 0.28), 0, p.z + Math.cos(a) * (p.r + 0.28), a);
    g.box(0, (top + ground - 0.7) / 2 + 0.05, 0, w * 1.03, top - ground + 0.6, d, { color: pick(tones, r()), top: pick(['#c4baa8', '#b8ad9b', '#cdc3b1'], r()), ao: 0.6 });
    // 外面再堆一圈矮矮的
    if (!open && r() < 0.8) g.box((r() - 0.5) * 0.2, ground + 0.08, 0.42, w * (0.7 + r() * 0.4), 0.42 + r() * 0.2, 0.42, { color: pick(tones, r()), ao: 0.55 });
  }
  // 裡面的牆和可以坐的一圈台階
  t.at(p.x, 0, p.z);
  const m = 36;
  for (let i = 0; i < m; i += 1) {
    const [a, b] = [(i / m) * Math.PI * 2, ((i + 1) / m) * Math.PI * 2];
    const v = (q: number, rad: number, y: number): V3 => [Math.sin(q) * rad, y, Math.cos(q) * rad];
    const c = i % 3 ? '#7ea89c' : '#8cb4a6';
    g.quad([v(b, p.r + 0.04, p.y - 1.5), v(a, p.r + 0.04, p.y - 1.5), v(a, p.r + 0.04, p.y + 0.1), v(b, p.r + 0.04, p.y + 0.1)], uv4, [c], [0.6, 0.6, 1, 1]);
    g.quad([v(a, p.r - 0.75, p.y - 0.62), v(b, p.r - 0.75, p.y - 0.62), v(b, p.r + 0.05, p.y - 0.62), v(a, p.r + 0.05, p.y - 0.62)], uv4, ['#9cc4b4'], [1]);
    g.quad([v(b, p.r - 0.75, p.y - 1.4), v(a, p.r - 0.75, p.y - 1.4), v(a, p.r - 0.75, p.y - 0.62), v(b, p.r - 0.75, p.y - 0.62)], uv4, ['#6c988c'], [0.7, 0.7, 1, 1]);
  }
  // 下池子的地方：扶手
  const [sx, sz] = [Math.sin(gap), Math.cos(gap)];
  for (const s of [-1, 1]) {
    const [ox, oz] = [sz * s * 0.62, -sx * s * 0.62];
    const at = (d: number, y: number): V3 => [sx * d + ox, y, sz * d + oz];
    lbar(t.paint, at(p.r + 0.62, ground), at(p.r + 0.55, p.y + 0.86), 0.035, '#dfe6ea');
    lbar(t.paint, at(p.r + 0.55, p.y + 0.86), at(p.r - 0.5, p.y + 0.42), 0.035, '#dfe6ea');
    lbar(t.paint, at(p.r - 0.5, p.y + 0.42), at(p.r - 0.5, p.y - 0.6), 0.035, '#dfe6ea');
  }
}
export interface SpringUniforms { body: { value: Color }; edge: { value: Color }; glint: { value: Color }; lamp: { value: Color } }
// 溫泉水：乳白帶藍綠，冒泡的地方一圈圈漣漪，映著天空；晚上池壁的燈從水裡透出來
export function springWater(kit: Kit, air: Air, pools: readonly Pool[], u: SpringUniforms): Mesh[] {
  return pools.map((p, i) => {
    const mat = kit.keep(new ShaderMaterial({
      transparent: true, fog: false,
      uniforms: { uTime: kit.time, uBody: u.body, uEdge: u.edge, uGlint: u.glint, uLamp: u.lamp, uHor: air.aHor, uAway: air.aAway, uUp: air.aTop, uSun: air.aSun, uAt: { value: new Vector3(p.x, p.z, p.r) }, uSeed: { value: i * 1.7 + 0.4 } },
      vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: `uniform float uTime, uSeed; uniform vec3 uBody, uEdge, uGlint, uLamp, uHor, uAway, uUp, uSun, uAt; varying vec3 vW;
        ${SURF}
        vec2 spot(float k){ float a = k * 2.4 + uSeed; return uAt.xy + vec2(sin(a), cos(a)) * uAt.z * (.18 + .22 * fract(k * .61 + uSeed)); }
        float rings(vec2 p){ float h = 0.; for (int k = 0; k < 3; k++) { float d = distance(p, spot(float(k))); h += sin(d * 11. - uTime * (4.6 + float(k) * .5)) * exp(-d * 1.5); } return h; }
        void main(){
          vec2 p = (floor(vW.xz * 22.) + .5) / 22.;
          float rad = distance(vW.xz, uAt.xy) / uAt.z;
          vec3 v = normalize(vW - cameraPosition);
          float h = rings(p);
          vec2 g = vec2(rings(p + vec2(.06, 0.)) - h, rings(p + vec2(0., .06)) - h) * .55;
          g += .05 * vec2(sin(p.x * 5. + p.y * 3. + uTime * 1.2), sin(p.y * 6. - p.x * 2. - uTime * 1.4));
          // 乳白的礦物慢慢捲
          float milk = sNoise(p * .9 + vec2(uTime * .07, -uTime * .05) + 3. * sNoise(p * .5 + uTime * .03));
          vec3 c = mix(uBody, uEdge, smoothstep(.45, 1., rad) * .75 + milk * .34 - .1);
          c *= .95 + .1 * step(.6, sHash(floor(vW.xz * 11.) + floor(uTime * 1.4)));
          // 水裡的燈：池壁上六盞
          float lamp = 0.;
          for (int k = 0; k < 6; k++) { float a = float(k) * 1.0472 + uSeed; lamp += exp(-distance(p, uAt.xy + vec2(sin(a), cos(a)) * uAt.z * .97) * 1.5); }
          c += uLamp * (lamp * (.75 + .3 * milk) + .1);
          vec3 r = reflect(v, normalize(vec3(-g.x, 1., -g.y)));
          r.y = abs(r.y);
          float to = dot(normalize(r.xz), normalize(uSun.xz)) * .5 + .5;
          vec3 sky = mix(mix(uAway, uHor, smoothstep(.3, 1., to)), uUp, smoothstep(.02, .7, r.y));
          float fres = .05 + .46 * pow(1. - clamp(-v.y, 0., 1.), 3.);
          c = mix(c, sky, fres);
          float s = max(0., dot(r, normalize(uSun)));
          c += uGlint * (pow(s, 26.) * .3 + pow(s, 260.) * 1.4) * step(.34, sHash(p * 3.1 + floor(uTime * 3.)));
          // 冒泡
          for (int k = 0; k < 3; k++) { float d = distance(p, spot(float(k))); c = mix(c, vec3(1.) * (.55 + .5 * uUp + .4 * uHor), step(d, .46) * step(.72 + d * .5, sHash(p * 7. + floor(uTime * 6. + float(k)))) * .8); }
          // 池邊一圈細細的白
          c = mix(c, uEdge * 1.15, step(.965 + .015 * sin(uTime * 1.2 + p.x * 4.), rad) * .6);
          gl_FragColor = vec4(c, .9);
        }`,
    }));
    const m = new Mesh(kit.keep(new CircleGeometry(p.r + 0.05, 48).rotateX(-Math.PI / 2)), mat);
    m.position.set(p.x, p.y, p.z);
    m.userData.ghost = true;
    m.renderOrder = 1;
    kit.scene.add(m);
    return m;
  });
}
// 煮蛋的泉眼：石頭方池、竹竿吊著竹籃，籃子裡是雞蛋。回傳蒸氣的地方
export function eggWell(t: Parts, wells: { x: number; y: number; z: number; r: number }[], r: Rand): V3 {
  for (const [x, z, w, d] of [[0, 0.62, 1.9, 0.34], [0, -0.62, 1.9, 0.34], [0.86, 0, 0.34, 1], [-0.86, 0, 0.34, 1]] as const) for (let k = 0; k < 4; k += 1) {
    const [lx, lz] = w > d ? [x - w / 2 + ((k + 0.5) * w) / 4, z] : [x, z - d / 2 + ((k + 0.5) * d) / 4];
    t.stone.box(lx, 0.2 + r() * 0.04, lz, w > d ? w / 4 - 0.02 : w, 0.62, w > d ? d : d / 4 - 0.02, { color: pick(['#a39a8c', '#8b8377', '#b0a798'], r()), ao: 0.6 });
  }
  const c = t.world(0, 0.4, 0);
  wells.push({ x: c.x, y: c.y, z: c.z, r: 0.78 });
  for (const s of [-1, 1]) for (const k of [-1, 1]) lbar(t.wood, [s * 1.02, 0, k * 0.4], [s * 0.94, 1.5, 0], 0.035, '#c8a45c');
  lbar(t.wood, [-1.2, 1.46, 0], [1.2, 1.46, 0], 0.04, '#d8b46a');
  for (const [x, up] of [[-0.5, 0.36], [0.06, 0.62], [0.54, 0.34]] as const) {
    lbar(t.wood, [x, 1.46, 0], [x, up + 0.24, 0], 0.012, '#8a6a3a');
    t.wood.cyl(x, up, 0, 0.13, 0.19, 0.16, 10, '#c49a54', 0.8);
    for (let k = 0; k < 4; k += 1) t.paint.cyl(x + Math.sin(k * 1.57) * 0.08, up + 0.1, Math.cos(k * 1.57) * 0.08, 0.052, 0.03, 0.1, 7, k % 2 ? '#fbf1dc' : '#f0dcc0', 1, '#fff8ea');
  }
  return [c.x, c.y + 0.05, c.z];
}

// ── 機車：車頭朝 +z（跟人一樣），椅面高 SCOOT.seat ──
export const SCOOT = { seat: 0.53, z: -0.16, lamp: [0, 0.74, 0.5] as V3 };
export function scooter(color: string, dark: string): { body: BufferGeometry; light: BufferGeometry } {
  const [g, l] = [new Geo(), new Geo()];
  for (const z of [-0.46, 0.52]) { g.at(0.05, 0.17, z, 0, 0, Math.PI / 2); g.cyl(0, 0, 0, 0.17, 0.17, 0.1, 14, '#23252c', 1, '#23252c'); g.at(0.056, 0.17, z, 0, 0, Math.PI / 2); g.cyl(0, 0, 0, 0.09, 0.09, 0.112, 10, '#c4c8d0', 1, '#c4c8d0'); g.at(-0.062, 0.17, z, 0, 0, -Math.PI / 2); g.cyl(0, 0, 0, 0.09, 0.09, 0.01, 10, '#c4c8d0', 1, '#c4c8d0'); }
  // 車身後段、坐墊、置物架
  g.at(0, 0, 0, 0, 0.12); g.box(0, 0.36, -0.28, 0.3, 0.26, 0.62, { color, ao: 0.75 });
  g.at(0, 0, 0); g.box(0, 0.28, -0.1, 0.26, 0.2, 0.28, { color: dark, ao: 0.8 });
  g.box(0, 0.51, -0.27, 0.27, 0.08, 0.64, { color: '#33303a', top: '#4a4652' });
  g.box(0, 0.24, -0.5, 0.12, 0.1, 0.24, { color: '#3a3d46' });
  g.box(0.13, 0.2, -0.42, 0.07, 0.09, 0.44, { color: '#a8adb8' });
  g.box(0, 0.46, -0.64, 0.24, 0.07, 0.06, { color: '#e0382c' });
  g.box(0, 0.32, -0.66, 0.2, 0.12, 0.02, { color: '#f6f6f2' });
  // 踏板、前擋板、前土除
  g.box(0, 0.2, 0.16, 0.28, 0.05, 0.4, { color: dark, top: '#4a4d56' });
  g.at(0, 0.44, 0.38, 0, -0.28); g.box(0, 0, 0, 0.36, 0.52, 0.07, { color, ao: 0.85 }); g.box(0, 0.02, 0.045, 0.14, 0.36, 0.03, { color: '#ffffff' });
  g.at(0, 0, 0); g.box(0, 0.36, 0.53, 0.13, 0.05, 0.36, { color });
  for (const s of [-1, 1]) lbar(g, [s * 0.075, 0.17, 0.53], [s * 0.05, 0.66, 0.4], 0.018, '#b4b8c2');
  // 車頭、把手、後照鏡、大燈
  g.at(0, 0, 0); g.box(0, 0.74, 0.38, 0.24, 0.15, 0.17, { color, top: dark });
  lbar(g, [-0.27, 0.8, 0.28], [0.27, 0.8, 0.28], 0.02, '#2b2d34');
  for (const s of [-1, 1]) { lbar(g, [s * 0.16, 0.8, 0.3], [s * 0.23, 1, 0.33], 0.01, '#2b2d34'); g.box(s * 0.24, 1.03, 0.33, 0.11, 0.07, 0.025, { color: '#2b2d34' }); g.box(s * 0.24, 1.03, 0.315, 0.09, 0.05, 0.012, { color: '#bfe0f0' }); }
  l.at(0, 0, 0); l.box(0, 0.745, 0.47, 0.15, 0.09, 0.03, { color: '#ffffff' });
  lbar(g, [-0.1, 0.2, -0.05], [-0.22, 0.01, 0], 0.015, '#8a8e98');
  return { body: g.build(), light: l.build() };
}
// 安全帽：蓋在頭上（頭的中心在原點）
export function helmet(): BufferGeometry {
  const g = new Rock();
  const [a, b, c] = [new Color('#fff6e4'), new Color('#ff8a3c'), new Color('#d8d2c4')];
  g.skin(9, 24, (i, k) => {
    const t = k / 9;
    const ang = (i / 24) * Math.PI * 2;
    const front = Math.max(0, Math.sin(ang));
    // 前面高一點，臉才露出來
    const v = 0.05 - 0.2 * (1 - front) + (Math.PI / 2 - 0.05 + 0.2 * (1 - front)) * t + front * 0.22 * (1 - t);
    return { p: [Math.cos(ang) * Math.cos(v) * 0.345, Math.sin(v) * 0.335 + 0.02, Math.sin(ang) * Math.cos(v) * 0.35 - 0.012], c: k === 0 ? c : t > 0.35 && t < 0.5 ? b : a, pit: 0 };
  }, true);
  return g.build();
}

// ── 綠島燈塔：白色圓塔、黑色的燈室，底下一圈白牆和看守人的小屋 ──
export const TOWER = 9.7;
export function lightTower(t: Parts): void {
  const g = t.paint;
  t.stone.cyl(0, -1.2, 0, 2.7, 2.6, 1.5, 20, '#d8d2c4', 0.8, '#e6e2d8');
  g.cyl(0, 0.3, 0, 1.62, 1.5, 0.7, 22, '#ece8de', 0.85, '#ece8de');
  g.cyl(0, 1, 0, 1.36, 0.92, 7, 26, '#fbf9f4', 0.86);
  for (const y of [3.2, 5.4]) g.cyl(0, y, 0, 1.24 - (y - 3.2) * 0.063, 1.23 - (y - 3.2) * 0.063, 0.1, 26, '#dcd8ce');
  g.box(0, 1.65, 1.26, 0.74, 1.4, 0.24, { color: '#3f7a8a' });
  g.box(0, 2.42, 1.24, 0.94, 0.14, 0.34, { color: '#ece8de' });
  for (const [y, z] of [[4.1, 1.13], [6.2, 1]] as const) { g.box(0, y, z, 0.44, 0.64, 0.14, { color: '#d4d0c4' }); t.glow.box(0, y, z + 0.06, 0.28, 0.48, 0.06, { color: '#ffffff' }); }
  g.cyl(0, 7.9, 0, 0.96, 1.42, 0.3, 22, '#fbf9f4', 0.8);
  g.cyl(0, 8.2, 0, 1.46, 1.46, 0.13, 22, '#2f333b', 1, '#4a4f58');
  for (let i = 0; i < 14; i += 1) {
    const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2];
    g.box(Math.sin(a) * 1.38, 8.7, Math.cos(a) * 1.38, 0.045, 0.8, 0.045, { color: '#f0eee6' });
    for (const y of [8.72, 9.06]) lbar(g, [Math.sin(a) * 1.38, y, Math.cos(a) * 1.38], [Math.sin(b) * 1.38, y, Math.cos(b) * 1.38], 0.025, '#f0eee6');
  }
  t.lamp.cyl(0, 8.5, 0, 0.42, 0.42, 1.5, 12, '#ffffff');
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; g.box(Math.sin(a) * 0.78, 9.2, Math.cos(a) * 0.78, 0.07, 1.8, 0.07, { color: '#2f333b' }); }
  g.cyl(0, 10.05, 0, 0.98, 1, 0.14, 18, '#2f333b', 0.8);
  g.cyl(0, 10.19, 0, 1, 0.1, 0.9, 18, '#3a3e46');
  g.cyl(0, 11.05, 0, 0.13, 0.13, 0.2, 8, '#3a3e46');
  g.cyl(0, 11.2, 0, 0.025, 0.015, 1.2, 5, '#3a3e46');
}
// 看守人的小屋：平屋頂、白牆、藍窗
export function keeperHouse(t: Parts): void {
  t.stone.box(0, 1.3, 0, 5.2, 2.9, 3.4, { color: '#f4f0e6', ao: 0.8, top: '#cfc9bc' });
  t.paint.box(0, 2.86, 0, 5.6, 0.22, 3.8, { color: '#3f7a8a' });
  for (const x of [-1.6, 1.6]) { t.paint.box(x, 1.6, 1.72, 1.06, 0.96, 0.08, { color: '#3f7a8a' }); t.glow.box(x, 1.6, 1.75, 0.86, 0.76, 0.06, { color: '#ffffff' }); }
  t.paint.box(0, 1.1, 1.72, 0.86, 1.9, 0.1, { color: '#2f5f6f' });
}

// ── 林投：短短歪歪的樹幹、氣根、一圈長長的葉子、橘色的果實 ──
export function pandanus(bark: Geo, blade: Geo, fruit: Geo, x: number, y: number, z: number, H: number, r: Rand): void {
  const heads = 1 + Math.floor(r() * 2.4);
  for (let h = 0; h < heads; h += 1) {
    const a = r() * Math.PI * 2;
    const top: V3 = [x + Math.sin(a) * H * 0.42 * (0.4 + r()), y + H * (0.75 + r() * 0.35), z + Math.cos(a) * H * 0.42 * (0.4 + r())];
    bark.at(0, 0, 0);
    bar(bark, [x, y - 0.3, z], top, 0.085, '#a89a82');
    for (let k = 0; k < 3; k += 1) { const b = r() * 6.28; bar(bark, [x + Math.sin(b) * 0.45, y - 0.2, z + Math.cos(b) * 0.45], [x + (top[0] - x) * 0.4, y + H * 0.36, z + (top[2] - z) * 0.4], 0.03, '#94866e'); }
    const n = 17;
    for (let i = 0; i < n; i += 1) {
      const b = i * 2.4 + r() * 0.3;
      const up = 1.2 - (i / n) * 1.35;
      const L = (0.85 + r() * 0.35) * (0.8 + H * 0.12);
      const [dx, dz] = [Math.sin(b), Math.cos(b)];
      const [sx, sz] = [dz * 0.075, -dx * 0.075];
      const p1: V3 = [top[0] + dx * L * 0.55 * Math.cos(up), top[1] + Math.sin(up) * L * 0.6 + 0.05, top[2] + dz * L * 0.55 * Math.cos(up)];
      const p2: V3 = [p1[0] + dx * L * 0.55, p1[1] - L * (0.34 - up * 0.2), p1[2] + dz * L * 0.55];
      const tone = pick(['#ffffff', '#e8f6d0', '#d4e8b8', '#f4ffe0'], r());
      blade.quad([[top[0] - sx, top[1], top[2] - sz], [top[0] + sx, top[1], top[2] + sz], [p1[0] + sx, p1[1], p1[2] + sz], [p1[0] - sx, p1[1], p1[2] - sz]], [[0, 0], [1, 0], [1, 0.5], [0, 0.5]], [tone], [0.7, 0.7, 1, 1], [dx * 0.4, 0.9, dz * 0.4], true);
      blade.quad([[p1[0] - sx, p1[1], p1[2] - sz], [p1[0] + sx, p1[1], p1[2] + sz], [p2[0] + sx * 0.5, p2[1], p2[2] + sz * 0.5], [p2[0] - sx * 0.5, p2[1], p2[2] - sz * 0.5]], [[0, 0.5], [1, 0.5], [1, 1], [0, 1]], [tone], [1], [dx * 0.4, 0.9, dz * 0.4], true);
    }
    if (r() < 0.6) { fruit.at(top[0] + Math.sin(a) * 0.2, top[1] - 0.32, top[2] + Math.cos(a) * 0.2); fruit.cyl(0, 0, 0, 0.07, 0.13, 0.12, 9, '#e8842a', 0.8); fruit.cyl(0, 0.12, 0, 0.13, 0.05, 0.11, 9, '#f2a23c', 1, '#c8a04a'); }
  }
}

// ── 桶子、毛巾、涼鞋：池邊的小東西 ──
export function bathThings(t: Parts, kind: number): void {
  if (kind === 0) { t.wood.cyl(0, 0, 0, 0.15, 0.17, 0.16, 12, '#d8ac72', 0.8); t.wood.cyl(0, 0.03, 0, 0.158, 0.166, 0.02, 12, '#8a6a3a'); t.wood.cyl(0, 0.09, 0, 0.14, 0.14, 0.02, 12, '#9ad8cc', 1, '#9ad8cc'); return; }
  if (kind === 1) { t.paint.box(0, 0.04, 0, 0.36, 0.08, 0.24, { color: '#fff6ea' }); t.paint.box(0, 0.11, 0, 0.35, 0.06, 0.23, { color: '#7cc4d2' }); t.paint.box(0, 0.16, 0, 0.34, 0.05, 0.22, { color: '#fff6ea' }); return; }
  for (const s of [-1, 1]) { t.paint.box(s * 0.09, 0.02, 0, 0.1, 0.035, 0.25, { color: kind === 2 ? '#e8584a' : '#3f7ac8' }); t.paint.box(s * 0.09, 0.05, 0.04, 0.1, 0.03, 0.04, { color: '#ffffff' }); }
}
// 長椅：木頭的，有靠背。人面向 +z
export function deckBench(t: Parts): void {
  for (const z of [-0.14, 0.02, 0.18]) t.wood.box(0, 0.43, z, 1.9, 0.06, 0.14, { color: '#b98a5a', along: true });
  for (const [y, z] of [[0.68, -0.27], [0.86, -0.31]] as const) t.wood.box(0, y, z, 1.9, 0.13, 0.05, { color: '#b98a5a', along: true });
  for (const x of [-0.8, 0.8]) { t.wood.box(x, 0.2, 0.02, 0.09, 0.42, 0.46, { color: '#7a5434', ao: 0.7 }); t.wood.box(x, 0.66, -0.27, 0.08, 0.56, 0.07, { color: '#7a5434' }); }
}
// 望遠鏡
export function scope(t: Parts): void {
  t.paint.cyl(0, 0, 0, 0.17, 0.13, 0.08, 10, '#3a4a5a', 1, '#4a5a6a');
  t.paint.cyl(0, 0.08, 0, 0.05, 0.05, 0.8, 8, '#5a6a7a');
  t.paint.box(0, 0.98, 0, 0.2, 0.2, 0.36, { color: '#2f8a94' });
  for (const s of [-1, 1]) { lbar(t.paint, [s * 0.055, 1, 0.16], [s * 0.055, 1, 0.28], 0.045, '#22303a'); lbar(t.paint, [s * 0.05, 1, -0.16], [s * 0.05, 1, -0.24], 0.03, '#22303a'); }
}
// 路燈：矮矮的木樁
export function bollard(t: Parts, x: number, y: number, z: number, lampsAt: Lamp[], r = 0.8): void {
  t.at(x, y, z);
  t.wood.box(0, 0.16, 0, 0.13, 0.86, 0.13, { color: '#7a5434', ao: 0.7 });
  t.lamp.cyl(0, 0.6, 0, 0.075, 0.075, 0.15, 8, '#ffffff');
  t.wood.box(0, 0.79, 0, 0.2, 0.07, 0.2, { color: '#5a3c24' });
  lampsAt.push({ x, y: y + 0.8, z, r });
}

// ── 流星：晚上偶爾一顆 ──
export function meteors(kit: Kit): Mesh {
  const mat = kit.keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: kit.time, uRes: { value: new Vector2(1, 1) } },
    vertexShader: `uniform float uTime; attribute float aSeed; varying vec2 vP; varying float vA;
      float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
      void main(){
        float every = 7. + aSeed * 3.4; float c = uTime / every + aSeed * .37; float n = floor(c) + aSeed * 17.; float t = fract(c) * every / 1.1;
        float yaw = -1.1 + 2.6 * h(n + 1.), el = .34 + .42 * h(n + 2.);
        vec3 a = vec3(sin(yaw) * cos(el), sin(el), -cos(yaw) * cos(el));
        vec3 side = normalize(vec3(cos(yaw), 0., sin(yaw)));
        vec3 dir = normalize(side * (h(n + 3.) < .5 ? -1. : 1.) - vec3(0., .55 + .4 * h(n + 4.), 0.));
        vec3 w = normalize(cross(dir, a));
        vec3 p = a * 400. + dir * (t * 150. + (uv.x - 1.) * 62.) + w * (uv.y - .5) * 2.6;
        vP = uv; vA = step(t, 1.) * sin(clamp(t, 0., 1.) * 3.1416);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p, 1.); }`,
    fragmentShader: 'varying vec2 vP; varying float vA; void main(){ float a = vA * pow(vP.x, 2.4) * (1. - abs(vP.y - .5) * 2.); gl_FragColor = vec4(vec3(1.3, 1.5, 1.9) * a, 1.); }',
  }));
  const g = kit.keep(new PlaneGeometry(1, 1));
  const N = 3;
  const [pos, uv, seed, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  for (let i = 0; i < N; i += 1) { for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { pos.push(x, y, 0); uv.push(x, y); seed.push(0.2 + i * 0.83); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('aSeed', new Float32BufferAttribute(seed, 1));
  g.setIndex(idx);
  const m = new Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.ghost = true;
  kit.scene.add(m);
  return m;
}
