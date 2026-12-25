// 野柳自己的東西：蕈狀岩（細頸、粗頸、無頸）、女王頭、燭台石、仙女鞋、豆腐岩、岩石和地面的材質、入口、涼亭、燈塔、漁港、船。
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, Vector3, type MeshLambertMaterial, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from '../build';
import type { Kit } from '../engine';
import type { Geo } from '../geo';
import { noise, smooth } from '../path';
import { SURF, WASH } from '../surf';
import { cutout, paint, pick, tile } from '../textures';

export type V3 = [number, number, number];
type C = CanvasRenderingContext2D;
const FONT = '"Noto Sans TC", "PingFang TC", sans-serif';

// 立體的平滑雜訊（-1～1）
const h3 = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 269.5 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
export function noise3(x: number, y: number, z: number): number {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [fx, fy, fz] = [s(x - ix), s(y - iy), s(z - iz)];
  const row = (j: number, k: number) => h3(ix, iy + j, iz + k) * (1 - fx) + h3(ix + 1, iy + j, iz + k) * fx;
  const face = (k: number) => row(0, k) * (1 - fy) + row(1, k) * fy;
  return (face(0) * (1 - fz) + face(1) * fz) * 2 - 1;
}
// 一串控制點中間平滑地補
function curve(keys: readonly (readonly number[])[], t: number, col: number): number {
  const n = keys.length - 1;
  const u = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(u);
  const k = u - i;
  const at = (j: number) => keys[Math.min(n, Math.max(0, j))]![col]!;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
}

// ── 貼圖 ──
// 岩石：紅色那層是砂岩的顆粒和一層層的紋，綠色那層是蜂窩一樣的坑洞（用三個方向貼上去，不用攤平）
export function rockTexture(): Texture {
  const N = 256;
  const canvas = paint(N, N, (c, r) => {
    const img = c.createImageData(N, N);
    const grain = new Float32Array(N * N).fill(0.86);
    const pits = new Float32Array(N * N).fill(1);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const band = Math.sin(((y + Math.sin((x / N) * Math.PI * 4) * 3) / N) * Math.PI * 2 * 13) * 0.035 + Math.sin(((y + Math.sin((x / N) * Math.PI * 6 + 2) * 2) / N) * Math.PI * 2 * 29) * 0.03;
      grain[y * N + x]! += band + (r() - 0.5) * 0.1;
    }
    for (let i = 0; i < 260; i += 1) { const [x, y, w] = [Math.floor(r() * N), Math.floor(r() * N), 1 + Math.floor(r() * 3)]; for (let k = 0; k < w; k += 1) grain[y * N + ((x + k) % N)] = r() < 0.7 ? 0.62 : 1; }
    // 坑洞：大小差很多、邊緣有一圈亮
    const holes: [number, number, number][] = [];
    for (let n = 0; n < 5200 && holes.length < 330; n += 1) {
      const [x, y] = [r() * N, r() * N];
      const R = 2.6 + 9.5 * r() ** 2.4;
      if (holes.every(([a, b, q]) => { const dx = Math.abs(a - x); const dy = Math.abs(b - y); return Math.hypot(Math.min(dx, N - dx), Math.min(dy, N - dy)) > (q + R) * 0.94; })) holes.push([x, y, R]);
    }
    for (const [x, y, R] of holes) {
      const flat = 0.72 + r() * 0.28;
      const p = r() * 6;
      for (let j = -Math.ceil(R) - 2; j <= R + 2; j += 1) for (let i = -Math.ceil(R) - 2; i <= R + 2; i += 1) {
        const d = Math.hypot(i, j / flat) / (R * (1 + 0.14 * Math.sin(Math.atan2(j, i) * 3 + p)));
        const o = ((Math.floor(y + j) + N) % N) * N + ((Math.floor(x + i) + N) % N);
        // 洞裡上緣暗、下緣接到光
        if (d < 0.86) pits[o] = Math.min(pits[o]!, 0.26 + 0.24 * Math.max(0, j / R) + 0.12 * d);
        else if (d < 1.12 && pits[o]! > 0.9) pits[o] = j > 0 ? 1.18 : 1.02;
      }
    }
    for (let i = 0; i < N * N; i += 1) img.data.set([Math.min(255, grain[i]! * 255), Math.min(255, pits[i]! * 200), 0, 255], i * 4);
    c.putImageData(img, 0, 0);
  }, 1964);
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = NearestFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
// 海蝕平台：黃褐色的砂岩，風化的斑、小洞、鐵鏽色的紋
export const platformTexture = (): Texture => tile(paint(192, 192, (c, r) => {
  const N = 192;
  const dot = (col: string, x: number, y: number, w = 1, h = 1) => px(c, col, ((Math.floor(x) % N) + N) % N, ((Math.floor(y) % N) + N) % N, w, h);
  px(c, '#cfa262', 0, 0, N, N);
  for (let i = 0; i < 90; i += 1) {
    const [x, y, w] = [r() * N, r() * N, 8 + r() * 18];
    const tone = pick([['#d8ae70', '#dcb67c'], ['#c4955a', '#bb8b50'], ['#c79b66', '#d2a56a'], ['#b98a56', '#c69860']], r());
    for (let k = 0; k < 90; k += 1) dot(pick(tone, r()), x + (r() + r() - 1) * w, y + (r() + r() - 1) * w * 0.6, 2 + Math.floor(r() * 2), 1);
  }
  for (let i = 0; i < 2600; i += 1) dot(pick(['#e2bd84', '#b4854c', '#d6a868', '#a87a46', '#e8c892'], r()), r() * N, r() * N);
  // 鐵鏽色的彎彎的紋（氧化環）
  for (let k = 0; k < 7; k += 1) {
    const [x, y, R, a0] = [r() * N, r() * N, 12 + r() * 26, r() * 6];
    for (const q of [0, 3, 7]) for (let a = 0; a < 2.6; a += 0.03) if (r() < 0.75) dot(q ? '#b27a42' : '#96602f', x + Math.cos(a0 + a) * (R + q), y + Math.sin(a0 + a) * (R + q) * 0.7);
  }
  // 小坑洞
  for (let i = 0; i < 70; i += 1) { const [x, y, w] = [r() * N, r() * N, 1 + Math.floor(r() * 3)]; dot('#7c5630', x, y, w, Math.max(1, w - 1)); dot('#ecd09c', x, y + w, w, 1); }
}, 1021));
// 山坡：草地和一點泥土
export const slopeTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#6f7c3e', 0, 0, 128, 128);
  for (let i = 0; i < 2600; i += 1) px(c, pick(['#5d6c34', '#7e8c48', '#8f9a54', '#66733a', '#a39a58', '#55622f'], r()), Math.floor(r() * 128), Math.floor(r() * 128), 1, 2 + Math.floor(r() * 3));
  for (let i = 0; i < 60; i += 1) px(c, pick(['#a88654', '#96764a'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 1022));
// 海膽化石：一顆圓圓的，上面五瓣的花紋
export const fossilTexture = (): Texture => cutout(paint(24, 24, (c, r) => {
  for (let y = 0; y < 24; y += 1) for (let x = 0; x < 24; x += 1) {
    const [dx, dy] = [x - 11.5, y - 11.5];
    const d = Math.hypot(dx, dy);
    if (d > 10.6 + Math.sin(Math.atan2(dy, dx) * 5) * 0.4) continue;
    const a = Math.atan2(dy, dx) + Math.PI / 2;
    const petal = Math.abs(Math.sin(a * 2.5));
    px(c, d > 9.4 ? '#8a6238' : petal < 0.2 && d > 1.5 && d < 7.5 ? '#fff0cc' : d < 1.6 ? '#7a5632' : pick(['#e8d0a0', '#dcc08c', '#e2c896'], r()), x, y);
  }
}, 1023));
// 警戒線：紅漆，磨掉一些
export const redLineTexture = (): Texture => tile(paint(64, 8, (c, r) => {
  px(c, '#d8302a', 0, 0, 64, 8);
  for (let i = 0; i < 70; i += 1) px(c, pick(['#e8564a', '#b8241f', '#c8803e', '#e8483e'], r()), Math.floor(r() * 64), Math.floor(r() * 8), 1 + Math.floor(r() * 3), 1);
}, 1024));

// ── 牌子上的字（都跟 2D 一樣）──
export const BOARDS = ['俏皮公主', '燭台石', '豆腐岩', '仙女鞋'] as const;
export const SIGN = { gate: [0, 0, 512, 96], shop: [0, 96, 512, 64], boards: 176 } as const;
export const signTexture = (): Texture => cutout(paint(512, 256, (c) => {
  const word = (t: string, x: number, y: number, font: string, color: string) => { c.font = `${font} ${FONT}`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  px(c, '#3e4a3e', 0, 0, 512, 96);
  px(c, '#c8a46a', 0, 0, 512, 6);
  px(c, '#c8a46a', 0, 90, 512, 6);
  word('野柳地質公園', 256, 38, '900 46px', '#f4e6c0');
  word('YEHLIU GEOPARK', 256, 74, '700 19px', '#e8d6a8');
  px(c, '#c8102e', 0, 96, 512, 64);
  px(c, '#f6c945', 0, 96, 512, 4);
  px(c, '#f6c945', 0, 156, 512, 4);
  word('野柳漁港 · 活海產', 256, 129, '900 40px', '#ffe25a');
  BOARDS.forEach((w, i) => { px(c, '#2f4a3e', i * 128, 176, 128, 72); px(c, '#c8a46a', i * 128 + 4, 180, 120, 2); word(w, i * 128 + 64, 214, '900 29px', '#f4efe2'); });
}, 1));
export const signUv = ([x, y, w, h]: readonly [number, number, number, number]): [number, number][] => [[x / 512, 1 - (y + h) / 256], [(x + w) / 512, 1 - (y + h) / 256], [(x + w) / 512, 1 - y / 256], [x / 512, 1 - y / 256]];

// ── 岩石的材質 ──
export interface RockUniforms { sun: { value: Vector3 }; rim: { value: Color } }
// pit：坑洞多深（頂點自己帶）。逆光的時候朝太陽的邊緣鑲一圈光
export function rockMaterial(kit: Kit, map: Texture, u: RockUniforms, lit: MeshLambertMaterial): MeshLambertMaterial {
  return kit.thin(lit, 'yehliu-rock', (sh) => {
    sh.uniforms.uRock = { value: map };
    sh.uniforms.uSun = u.sun;
    sh.uniforms.uRim = u.rim;
    sh.vertexShader = `attribute float aPit;\nvarying float vPit;\nvarying vec3 vRk, vRn;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRk = position; vRn = normal; vPit = aPit;');
    sh.fragmentShader = `uniform sampler2D uRock;\nuniform vec3 uSun, uRim;\nvarying float vPit;\nvarying vec3 vRk, vRn;\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec3 rw = pow(abs(normalize(vRn)) + .001, vec3(6.)); rw /= rw.x + rw.y + rw.z;
        vec3 rk = vRk * .36;
        vec2 rt = texture2D(uRock, rk.zy).rg * rw.x + texture2D(uRock, rk.xz).rg * rw.y + texture2D(uRock, rk.xy).rg * rw.z;
        diffuseColor.rgb *= rt.r * 1.12 * mix(1., rt.g * 1.275, clamp(vPit, 0., 1.));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 rv = normalize(vViewPosition), rs = normalize((viewMatrix * vec4(uSun, 0.)).xyz), rn = normalize(vNormal);
          float edge = pow(1. - abs(dot(rn, rv)), 2.4) * smoothstep(-.45, .5, dot(rn, rs));
          totalEmissiveRadiance += uRim * edge * (.12 + .88 * smoothstep(-.2, .85, dot(-rv, rs))) * (.55 + .45 * rt.r); }`);
  });
}

// ── 地面的材質：砂岩平台、裂縫、小水窪、被浪打濕的邊緣和白沫；山坡是草 ──
export interface GroundUniforms { hor: { value: Color }; up: { value: Color }; foam: { value: Color }; lace: { value: Texture }; sun: { value: Vector3 } }
export function groundMaterial(kit: Kit, u: GroundUniforms): MeshLambertMaterial {
  const m = kit.lambert(platformTexture());
  const grass = kit.keep(slopeTexture());
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, { uTime: kit.time, uGrass: { value: grass }, uHor: u.hor, uUp: u.up, uFoam: u.foam, uLace: u.lace, uSun: u.sun });
    sh.vertexShader = `attribute float aSea, aGreen;\nvarying float vSea, vGreen;\nvarying vec3 vG;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSea = aSea; vGreen = aGreen; vG = position;');
    sh.fragmentShader = `uniform float uTime; uniform sampler2D uGrass, uLace; uniform vec3 uHor, uUp, uFoam, uSun; varying float vSea, vGreen; varying vec3 vG;
      ${SURF}${WASH}
      float gPool, gFoam;
      ${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec2 gp = (floor(vG.xz * 26.) + .5) / 26.;
        float dith = sHash(floor(vG.xz * 13.) + 7.);
        vec4 rockC = texture2D(map, vG.xz * .21);
        // 岩層：陡的地方看得到一條一條的
        float steep = 1. - smoothstep(.72, .96, abs(normalize(cross(dFdx(vG), dFdy(vG))).y));
        float seam = fract(vG.y * 6.3 + sNoise(gp * .5) * .9);
        rockC.rgb *= mix(1., .66 + .5 * smoothstep(.1, .5, seam), steep);
        rockC.rgb *= (.84 + .3 * sNoise(gp * .34 + 11.)) * vec3(.94, 1.02, 1.12);
        // 有的地方偏灰白、有的地方偏鐵鏽色
        rockC.rgb *= mix(vec3(1.08, .94, .8), vec3(.94, 1., 1.12), smoothstep(.3, .7, sNoise(gp * .11 + 23.)));
        // 裂縫：兩組幾乎垂直的節理，歪歪的
        vec2 cw = gp + (vec2(sNoise(gp * .7), sNoise(gp * .7 + 31.)) - .5) * .4;
        float j1 = abs(fract(dot(cw, vec2(.31, .1))) - .5), j2 = abs(fract(dot(cw, vec2(-.09, .27))) - .5);
        float has1 = step(.42, sNoise(gp * .16 + 60.)), has2 = step(.5, sNoise(gp * .16 + 80.));
        float crack = max(has1 * smoothstep(.484, .492, j1), has2 * smoothstep(.486, .493, j2)) * (1. - steep);
        rockC.rgb *= 1. - .62 * crack;
        // 靠海的地方綠綠的、比較暗
        float algae = smoothstep(4.4, 1., vSea + sNoise(gp * .8) * 2.4 - 1.);
        rockC.rgb = mix(rockC.rgb, rockC.rgb * vec3(.56, .66, .42), algae * .8);
        vec2 ws = wash(gp, vSea + (sNoise(gp * 1.3) - .5) * 1.6 - crack * .8, crack);
        rockC.rgb *= mix(1., .58, ws.x);
        gFoam = step(1. - ws.y, texture2D(uLace, gp * .21).r) * step(.02, ws.y);
        // 水窪：低低的地方一灘一灘，邊緣深一圈
        float low = sNoise(gp * .42 + 17.) * .75 + sNoise(gp * 1.5) * .25;
        float where = (1. - vGreen) * smoothstep(9.5, 5., vG.y * 6.) * (1. - steep);
        gPool = step(.735, low) * step(.5, where);
        rockC.rgb *= mix(1., .7, step(.705, low) * step(.5, where));
        vec4 grassC = texture2D(uGrass, vG.xz * .26);
        diffuseColor *= mix(rockC, grassC, step(dith * .86 + .07, vGreen));`)
      .replace('#include <opaque_fragment>', `
        { vec3 gd = normalize(vG - cameraPosition);
          vec2 rip = vec2(sin(gp.x * 9. + uTime * 1.6 + gp.y * 4.), sin(gp.y * 11. - uTime * 1.3)) * .012;
          vec3 gr = normalize(vec3(gd.x + rip.x, abs(gd.y), gd.z + rip.y));
          float to = pow(max(0., dot(normalize(gr.xz), normalize(uSun.xz))) , 6.);
          vec3 mirror = mix(uHor * (.55 + .75 * to), uUp, smoothstep(.0, .55, gr.y));
          float gf = .42 + .55 * pow(1. - abs(gd.y), 3.);
          outgoingLight = mix(outgoingLight, mix(outgoingLight * .32, mirror, gf), gPool * .92);
          outgoingLight = mix(outgoingLight, uFoam, gFoam * .92); }
        #include <opaque_fragment>`);
  };
  return m;
}

// ── 岩石的網格：一圈一圈的點，頂點共用，法線是平滑的 ──
interface Skin { p: V3; c: Color; pit: number }
const tmpC = new Color();
const tmpD = new Color();
export class Rock {
  private pos: number[] = [];
  private col: number[] = [];
  private pit: number[] = [];
  private idx: number[] = [];
  get empty(): boolean { return !this.idx.length; }
  // rows 圈、每圈 n 個點；k 由下往上，i 是從上面看逆時針
  skin(rows: number, n: number, at: (i: number, k: number) => Skin, flip = false): void {
    const base = this.pos.length / 3;
    for (let k = 0; k <= rows; k += 1) for (let i = 0; i < n; i += 1) {
      const q = at(i, k);
      this.pos.push(...q.p);
      this.col.push(q.c.r, q.c.g, q.c.b);
      this.pit.push(q.pit);
      if (k === rows) continue;
      const [a, b] = [base + k * n + i, base + k * n + ((i + 1) % n)];
      if (flip) this.idx.push(a, b + n, b, a, a + n, b + n); else this.idx.push(a, b, b + n, a, b + n, a + n);
    }
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPit', new Float32BufferAttribute(this.pit, 1));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}
const mixC = (a: string, b: string, t: number) => new Color(a).lerp(tmpD.set(b), Math.min(1, Math.max(0, t)));

// ── 蕈狀岩 ──
export type Neck = 'thin' | 'thick' | 'none';
export interface Mushroom { x: number; y: number; z: number; H: number; R: number; neck: Neck; seed: number; detail?: number; tilt?: number }
// 剖面：[半徑（頭的幾倍）, 高度（0～1）, 哪一段（0 岩座、1 脖子、2 頭的底下、3 頭）]
const SHAPES: Record<Neck, readonly (readonly [number, number, number])[]> = {
  thin: [[1.12, -0.1, 0], [0.92, 0.03, 0], [0.62, 0.12, 0], [0.4, 0.25, 0.6], [0.29, 0.38, 1], [0.27, 0.49, 1], [0.35, 0.58, 1.3], [0.68, 0.625, 2], [0.97, 0.68, 3], [1.03, 0.765, 3], [0.93, 0.87, 3], [0.64, 0.95, 3], [0.3, 0.99, 3], [0, 1, 3]],
  thick: [[1.16, -0.1, 0], [1.0, 0.03, 0], [0.8, 0.13, 0], [0.64, 0.27, 0.6], [0.56, 0.41, 1], [0.57, 0.52, 1], [0.7, 0.585, 1.5], [0.93, 0.62, 2], [1.05, 0.69, 3], [1.04, 0.78, 3], [0.9, 0.88, 3], [0.62, 0.955, 3], [0.28, 0.99, 3], [0, 1, 3]],
  none: [[1.12, -0.12, 0], [1.02, 0.04, 0], [0.93, 0.18, 0.5], [0.87, 0.33, 1], [0.86, 0.46, 1], [0.9, 0.54, 1.6], [1.0, 0.6, 2.4], [1.06, 0.68, 3], [1.02, 0.79, 3], [0.88, 0.89, 3], [0.6, 0.96, 3], [0.28, 0.99, 3], [0, 1, 3]],
};
export function mushroom(g: Rock, m: Mushroom): void {
  const r = seeded(m.seed * 77 + 5);
  const d = m.detail ?? 1;
  const [N, M] = [Math.round(30 * d), Math.round(30 * d)];
  const ph = Array.from({ length: 8 }, () => r() * Math.PI * 2);
  // 每一顆的樣子：頭有多扁、歪哪邊、脖子偏哪裡、長短軸
  const oval = 0.76 + r() * 0.24;
  const [tiltA, tilt] = [r() * 6.28, (m.tilt ?? 0.14) * (0.35 + r())];
  const [offA, off] = [r() * 6.28, m.R * (m.neck === 'thin' ? 0.26 : 0.14) * r()];
  const lump = 0.7 + r() * 0.7;
  const flat = 0.86 + r() * 0.34;
  const shape = SHAPES[m.neck];
  const light = 0.9 + r() * 0.2;
  const pale = r();
  const spin = r() * 6.28;
  g.skin(M, N, (i, k) => {
    // 頭的那一段格子密一點
    const t = (k / M) ** 0.94;
    const a = (i / N) * Math.PI * 2;
    const part = curve(shape, t, 2);
    const head = smooth(1.5, 2.6, part);
    const rad = Math.max(0, curve(shape, t, 0));
    let hy = curve(shape, t, 1);
    if (hy > 0.62) hy = 0.62 + (hy - 0.62) * flat;
    const lobes = 1 + head * lump * (0.12 * Math.sin(a * 2 + ph[0]!) + 0.085 * Math.sin(a * 3 + ph[1]!) + 0.05 * Math.sin(a * 5 + ph[2]!)) + (1 - head) * (0.08 * Math.sin(a * 2 + ph[3]! + hy * 3) + 0.05 * Math.sin(a * 4 + ph[4]!));
    let R = m.R * rad * lobes;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const nx = noise3(ca * rad * 1.6 + m.seed, hy * m.H * 1.2, sa * rad * 1.6);
    const fine = noise3((m.x + ca * R) * 3.4, hy * m.H * 3.4, (m.z + sa * R) * 3.4);
    R += m.R * (0.11 * nx + 0.045 * fine) * (0.4 + 0.6 * head) * smooth(0, 0.3, rad);
    // 脖子上一層一層的凹凸
    R += m.R * 0.03 * Math.sin(hy * m.H * 17 + nx * 2) * (1 - head) * smooth(0.05, 0.2, hy);
    const [lx, lz] = [ca * R * (1 + (1 - oval) * 0.5), sa * R * oval];
    const ox = Math.cos(offA) * off * smooth(0.1, 0.62, hy);
    const oz = Math.sin(offA) * off * smooth(0.1, 0.62, hy);
    const x = lx * Math.cos(spin) - lz * Math.sin(spin) + ox;
    const z = lx * Math.sin(spin) + lz * Math.cos(spin) + oz;
    const y = hy * m.H + head * ((x - ox) * Math.cos(tiltA) + (z - oz) * Math.sin(tiltA)) * tilt * 1.4 + m.R * 0.09 * nx * head;
    // 顏色：頂上深褐、脖子米黃、岩座跟地面一樣黃褐
    const band = 0.5 + 0.5 * Math.sin(hy * m.H * 11 + nx * 2.4 + ph[5]!);
    const neck = mixC('#f6dfb2', pale > 0.5 ? '#dcb67e' : '#e8c894', band);
    const top = mixC('#b88a5c', '#7c5a3c', smooth(0.66, 0.92, hy) + fine * 0.3);
    const c = neck.lerp(tmpC.set('#cfa970'), (1 - smooth(0.04, 0.26, hy)) * 0.8).lerp(top, head);
    const under = 1 - 0.46 * smooth(1.2, 2, part) * (1 - smooth(2.1, 2.9, part));
    c.multiplyScalar(light * under * (0.72 + 0.28 * smooth(-0.04, 0.16, hy)) * (1 + 0.09 * nx));
    return { p: [m.x + x, m.y + y, m.z + z], c, pit: head * (0.72 + 0.4 * nx) + (1 - head) * 0.1 };
  }, true);
}
// 海邊、海裡的礁石：不規則的一塊
export function boulder(g: Rock, x: number, y: number, z: number, R: number, H: number, seed: number, dark: number, n = 14, m = 9): void {
  const ry = seed * 1.7;
  g.skin(m, n, (i, k) => {
    const t = k / m;
    const a = (i / n) * Math.PI * 2;
    const rad = Math.cos(t * Math.PI * 0.5) ** 0.52 * (1 - 0.12 * t);
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const nz = noise3(ca * 1.3 + seed, t * 1.6, sa * 1.3) * 0.36 + noise3(ca * 3 + seed, t * 3.4, sa * 3 + 4) * 0.14;
    const q = R * rad * (1 + nz);
    const [lx, lz] = [ca * q * 1.3, sa * q * 0.85];
    const up = Math.round((t + nz * 0.12) * 6) / 6;
    const c = mixC('#b98c54', '#8c6238', t * 0.8 + nz).lerp(tmpC.set('#4a4632'), dark * (1 - t * 0.55));
    return { p: [x + lx * Math.cos(ry) - lz * Math.sin(ry), y + H * (t * 0.45 + up * 0.55), z + lx * Math.sin(ry) + lz * Math.cos(ry)], c, pit: 0.35 };
  }, true);
}

// ── 女王頭 ──
// 側面的輪廓（公分）：[高度, 前面（臉）, 後面（後腦、髮髻）, 左右半寬, 前面不算鼻子嘴巴的臉]。臉朝 +x
const QUEEN: readonly (readonly [number, number, number, number, number])[] = [
  [-30, 176, -170, 150, 176], [0, 150, -150, 132, 150], [22, 128, -126, 110, 128], [44, 88, -92, 80, 88], [66, 55, -60, 52, 55], [90, 35, -41, 33, 35], [116, 24, -30, 23, 24], [142, 18, -25, 18, 18], [166, 17, -24, 17, 17], [188, 20, -26, 18, 20], [206, 26, -31, 21, 26],
  [219, 37, -39, 27, 37], [227, 52, -45, 33, 48], [235, 61, -51, 37, 52], [243, 62, -57, 40, 53], [250, 57, -62, 42, 53], [257, 64, -67, 44, 53], [262, 59, -71, 45, 53], [268, 66, -75, 46, 53], [275, 61, -80, 47, 53], [281, 74, -84, 48, 53], [288, 86, -89, 48, 53], [297, 78, -95, 49, 53], [310, 66, -103, 50, 52], [322, 57, -111, 51, 51],
  [332, 54, -118, 52, 51], [343, 59, -125, 54, 54], [356, 56, -133, 56, 54], [368, 57, -141, 59, 56], [381, 52, -149, 60, 52], [396, 41, -157, 59, 41], [412, 25, -163, 56, 25], [428, 6, -166, 51, 6], [443, -16, -164, 44, -16], [456, -40, -157, 36, -40], [466, -64, -146, 27, -64], [473, -88, -130, 16, -88], [476, -108, -112, 3, -108],
];
export const QUEEN_H = 4.76;
// k 是大小；turn 是臉朝哪邊（rotation.y，0 是 +x）
export function queen(g: Rock, x: number, y: number, z: number, k: number, turn: number, detail = 1, pale = 0): void {
  const [N, M] = [Math.round(64 * detail), Math.round(150 * detail)];
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  g.skin(M, N, (i, j) => {
    const t = j / M;
    const [h, front, back, wide, face] = [0, 1, 2, 3, 4].map((c) => curve(QUEEN, t, c)) as [number, number, number, number, number];
    const a = (i / N) * Math.PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const isHead = smooth(212, 236, h);
    const crown = smooth(336, 372, h);
    const mid = (face + back) / 2;
    const half = (face - back) / 2;
    // 臉那一頭收窄一點、後面圓圓的
    const px0 = mid + half * Math.sign(ca) * Math.abs(ca) ** 0.92;
    let pz = wide * Math.sign(sa) * Math.abs(sa) ** 0.86 * (1 - 0.24 * isHead * (1 - crown) * Math.max(0, ca));
    // 鼻子、嘴唇、下巴：只有中間那一條凸出來
    const ridge = front - face;
    const slim = h > 276 && h < 326 ? 9 + (300 - Math.min(300, h)) * 0.2 : 19;
    let qx = px0 + ridge * Math.exp(-((pz / slim) ** 2)) * smooth(0, 0.35, ca);
    // 眼窩、臉頰
    const socket = Math.exp(-(((h - 331) / 9) ** 2) - ((Math.abs(pz) - 22) / 11) ** 2) * smooth(0.2, 0.6, ca);
    qx -= 9 * socket;
    qx += 4 * Math.exp(-(((h - 292) / 16) ** 2) - ((Math.abs(pz) - 28) / 12) ** 2) * smooth(0.1, 0.5, ca);
    // 風化：頭髮一條條往後梳的稜、脖子一層層
    const [wx, wy, wz] = [qx / 100, h / 100, pz / 100];
    const n1 = noise3(wx * 1.9 + 3, wy * 1.9, wz * 1.9);
    const n2 = noise3(wx * 5.4, wy * 5.4 + 9, wz * 5.4);
    const rough = 1.8 + 10 * crown + 5 * (1 - isHead) * (1 - smooth(60, 110, h));
    const out = rough * n1 + (1.2 + 6 * crown) * n2 + 3.4 * crown * Math.sin((h + qx * 0.75) * 0.16 + n1) + 1.9 * (1 - isHead) * Math.sin(h * 0.2 + n1 * 2) * smooth(60, 100, h);
    const inFace = smooth(0.35, 0.8, ca) * isHead * (1 - crown);
    const w = out * (1 - 0.78 * inFace);
    qx += ca * w;
    pz += sa * w;
    // 顏色：頭髮深褐、臉金黃、脖子米黃
    const skin = mixC('#e6c08a', '#cfa06a', 0.5 + n1 * 0.7 + n2 * 0.4);
    const hair = mixC('#9a7048', '#6a4a30', 0.4 + n2 * 0.6 + n1 * 0.4);
    const neck = mixC('#f2d8a8', '#d6b078', 0.5 + 0.5 * Math.sin(h * 0.13 + n1 * 2));
    const hairline = smooth(-6, 6, h - 340 + Math.max(0, 40 - qx) * 1.15 - 4 * n1);
    const c = neck.lerp(tmpC.set('#bd8f56'), 1 - smooth(20, 80, h)).lerp(skin, isHead).lerp(hair, isHead * hairline * 0.92);
    // 下巴底下、眼窩、嘴巴的陰影
    c.multiplyScalar((1 - 0.4 * Math.exp(-(((h - 214) / 13) ** 2))) * (1 - 0.45 * socket) * (1 - 0.32 * Math.exp(-(((h - 262) / 2.6) ** 2)) * inFace) * (1 + n2 * 0.08) * (1 + pale * 0.12));
    const [X, Z] = [(qx * k) / 100, (pz * k) / 100];
    return { p: [x + X * ct + Z * st, y + (h * k) / 100, z - X * st + Z * ct], c, pit: 0.12 + 0.88 * isHead * hairline * smooth(-0.5, 0.3, n1) + 0.3 * (1 - smooth(20, 70, h)) };
  }, true);
}

// ── 燭台石：圓錐的岩石、頂上一顆圓圓的結核，四周一圈水溝。回傳水面的高度和半徑 ──
export function candle(g: Rock, x: number, y: number, z: number, k: number, seed: number): { y: number; r: number } {
  const keys = [[2.05, -0.35, 0], [1.98, 0.02, 0], [1.8, 0.2, 0], [1.6, 0.22, 0], [1.42, 0.04, 0], [1.24, -0.12, 0], [1.06, -0.06, 0], [0.96, 0.16, 0], [0.86, 0.42, 0], [0.74, 0.66, 0], [0.56, 0.86, 0], [0.4, 0.95, 0], [0.29, 0.94, 1], [0.35, 1.02, 1], [0.39, 1.16, 1], [0.33, 1.31, 1], [0.18, 1.41, 1], [0, 1.43, 1]] as const;
  const N = 34;
  const M = 52;
  g.skin(M, N, (i, j) => {
    const t = j / M;
    const a = (i / N) * Math.PI * 2;
    const [rad, h, ball] = [Math.max(0, curve(keys, t, 0)), curve(keys, t, 1), smooth(0.2, 0.9, curve(keys, t, 2))];
    const n1 = noise3(Math.cos(a) * rad * 1.5 + seed, h * 2, Math.sin(a) * rad * 1.5);
    const R = k * rad * (1 + n1 * (0.13 - 0.08 * ball) + 0.05 * Math.sin(a * 3 + seed) * (1 - ball));
    const c = mixC('#d6a866', '#b98850', 0.5 + 0.5 * Math.sin(h * 26 + n1 * 2)).lerp(tmpC.set('#6a452a'), ball * 0.85);
    c.multiplyScalar(h < 0.1 && rad < 1.6 ? 0.66 : 1);
    return { p: [x + Math.cos(a) * R, y + h * k, z + Math.sin(a) * R], c, pit: 0.12 + ball * 0.5 };
  }, true);
  return { y: y + 0.085 * k, r: 1.52 * k };
}

// ── 仙女鞋：一隻高跟鞋。沿著鞋子的長邊一圈一圈（[沿長邊, 鞋面高, 鞋底高, 半寬]，公分）──
const SHOE: readonly (readonly [number, number, number, number])[] = [
  [-150, 150, 128, 12], [-146, 172, 104, 26], [-134, 180, 92, 36], [-112, 176, 84, 42], [-84, 160, 66, 44], [-52, 134, 42, 43], [-18, 108, 20, 43], [18, 88, 4, 46], [56, 74, -6, 50], [92, 62, -10, 50], [122, 48, -8, 42], [144, 34, 0, 28], [156, 22, 10, 10],
];
export function shoe(g: Rock, x: number, y: number, z: number, turn: number, k: number): void {
  const [N, M] = [26, 64];
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  const put = (lx: number, ly: number, lz: number, c: Color, pit: number): Skin => ({ p: [x + ((lx * ct + lz * st) * k) / 100, y + (ly * k) / 100, z + ((-lx * st + lz * ct) * k) / 100], c, pit });
  g.skin(M, N, (i, j) => {
    const t = j / M;
    const [u, top, low, w] = [0, 1, 2, 3].map((c) => curve(SHOE, t, c)) as V4;
    const a = (i / N) * Math.PI * 2;
    const [s, c0] = [Math.sin(a), Math.cos(a)];
    const pz = w * Math.sign(s) * Math.abs(s) ** 0.8;
    let py = (top + low) / 2 + ((top - low) / 2) * Math.sign(c0) * Math.abs(c0) ** 0.8;
    const n1 = noise3(u * 0.02 + 5, py * 0.02, pz * 0.02);
    // 鞋口：後半段的上面凹下去
    const mouth = Math.exp(-(((u + 86) / 42) ** 2) - (pz / 25) ** 2) * smooth(0.2, 0.7, c0);
    py -= 44 * mouth;
    const c = mixC('#cf9f60', '#a8763f', 0.5 + 0.5 * Math.sin(py * 0.12 + n1 * 3)).multiplyScalar((1 - 0.6 * mouth) * (0.7 + 0.3 * smooth(-1, 0.2, c0)));
    return put(u + n1 * 5, py + n1 * 7, pz * (1 + n1 * 0.14), c, 0.3);
  });
  // 鞋跟、底下的岩座
  const post = (keys: readonly (readonly number[])[], cx: number, m: number, n: number) => g.skin(m, n, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    const [r0, h] = [Math.max(0, curve(keys, j / m, 0)), curve(keys, j / m, 1)];
    const n1 = noise3(Math.cos(a) * r0 * 0.03 + cx, h * 0.03, Math.sin(a) * r0 * 0.03);
    return put(cx + Math.cos(a) * r0 * (1 + n1 * 0.2) * (keys.length > 4 ? 1.5 : 1), h, Math.sin(a) * r0 * (1 + n1 * 0.2), mixC('#c89a5c', '#9c6e3e', 0.5 + n1).multiplyScalar(0.92), 0.2);
  }, true);
  post([[30, -10], [19, 22], [16, 60], [24, 104]], -128, 10, 14);
  post([[128, -40], [120, -14], [104, -2], [60, 3], [0, 4]], 0, 8, 26);
}
type V4 = [number, number, number, number];

// ── 豆腐岩：被兩組裂縫切成一格一格 ──
export function tofu(g: Rock, x: number, z: number, turn: number, ground: (x: number, z: number) => number, r: () => number): void {
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  const [nx, nz, W] = [6, 5, 1.12];
  for (let a = 0; a < nx; a += 1) for (let b = 0; b < nz; b += 1) {
    if (r() < 0.06) continue;
    const [cx, cz] = [(a - (nx - 1) / 2) * W + (r() - 0.5) * 0.06, (b - (nz - 1) / 2) * W * 0.94 + (r() - 0.5) * 0.06];
    const [hw, hd] = [W * (0.4 + r() * 0.045), W * (0.37 + r() * 0.045)];
    const H = 0.34 + r() * 0.2;
    const lean = [(r() - 0.5) * 0.09, (r() - 0.5) * 0.09] as const;
    const [N, M] = [20, 7];
    const tone = 0.9 + r() * 0.2;
    const wx = x + cx * ct + cz * st;
    const wz = z - cx * st + cz * ct;
    const y0 = ground(wx, wz) - 0.12;
    const prof = [[1, 0], [1, 0.5], [0.99, 0.8], [0.94, 0.94], [0.8, 1], [0.4, 1.02], [0.12, 1.01], [0, 1]];
    g.skin(M, N, (i, j) => {
      const q = (i / N) * Math.PI * 2;
      const [ca, sa] = [Math.cos(q), Math.sin(q)];
      const [k, h] = [prof[j]![0]!, prof[j]![1]!];
      const e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.36;
      const [lx, lz] = [e(ca) * hw * k, e(sa) * hd * k];
      const n1 = noise3((wx + lx) * 2.4, h, (wz + lz) * 2.4);
      const [px0, pz] = [lx * (1 + n1 * 0.05), lz * (1 + n1 * 0.05)];
      const c = mixC('#d9ae6c', '#b8884e', 0.45 + n1 * 0.7 + (h < 0.6 ? 0.5 : 0)).multiplyScalar(tone * (0.62 + 0.38 * h));
      return { p: [wx + px0 * ct + pz * st, y0 + H * h + (h > 0.4 ? px0 * lean[0] + pz * lean[1] : 0), wz - px0 * st + pz * ct], c, pit: 0.22 };
    }, true);
  }
}

// ── 方塊的造型 ──
// 兩點之間的木條、繩子
export function bar(g: Geo, a: V3, b: V3, r: number, color: string, n = 6): void {
  const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  dir.normalize();
  g.at(a[0], a[1], a[2], Math.atan2(dir.x, dir.z), Math.acos(Math.min(1, Math.max(-1, dir.y))));
  g.cyl(0, 0, 0, r, r, len, n, color);
}
// 垂下去的繩子
export function rope(g: Geo, a: V3, b: V3, sag: number, color: string): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < 6; i += 1) bar(g, at(i / 6), at((i + 1) / 6), 0.022, color, 5);
}

export class Parts {
  constructor(public stone: Geo, public wood: Geo, public paint: Geo, public sign: Geo, public glow: Geo, public lamp: Geo) {}
  at(x: number, y: number, z: number, ry = 0): this { for (const g of [this.stone, this.wood, this.paint, this.sign, this.glow, this.lamp]) g.at(x, y, z, ry); return this; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.paint.m); }
}
const quadZ = (g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, uv: [number, number][], color = '#ffffff') => g.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv, [color], [1]);
const quadBack = (g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, uv: [number, number][], color = '#ffffff') => g.quad([[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], uv, [color], [1]);

// 地質公園入口：兩根砂岩色的柱子，上面一塊橫匾（t 已經放到路上，+z 朝來的人）
export function gate(t: Parts, half: number, lampsAt: Lamp[]): void {
  const H = 4.5;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 10; k += 1) {
      const w = 0.78 + ((k * 7) % 3) * 0.045;
      t.stone.box(s * half, 0.22 + k * 0.45, 0, w, 0.44, w * 0.92, { color: ['#c8a066', '#b88c54', '#d4ae74', '#bd945c'][(k * 3 + (s > 0 ? 1 : 0)) % 4]!, ao: 0.92 });
    }
    t.stone.box(s * half, -0.1, 0, 1.1, 0.4, 1.05, { color: '#9a7a50' });
    // 柱子上的燈
    t.wood.box(s * half, 2.5, 0.52, 0.2, 0.36, 0.16, { color: '#3a3e46' });
    t.lamp.box(s * half, 2.5, 0.6, 0.13, 0.26, 0.06, { color: '#ffffff' });
    const v = t.world(s * half * 0.92, 2.4, 1);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 0.95 });
  }
  t.wood.box(0, H + 0.52, 0, half * 2 + 1.5, 1.16, 0.34, { color: '#4a5648' });
  t.wood.box(0, H + 1.16, 0, half * 2 + 1.9, 0.14, 0.7, { color: '#6d5236', along: true });
  quadZ(t.sign, -half - 0.55, half + 0.55, H + 0.02, H + 1.02, 0.18, signUv(SIGN.gate));
  quadBack(t.sign, -half - 0.55, half + 0.55, H + 0.02, H + 1.02, -0.18, signUv(SIGN.gate));
}
// 解說牌
export function board(t: Parts, i: number): void {
  for (const s of [-1, 1]) t.wood.box(s * 0.42, 0.45, 0, 0.07, 1.1, 0.07, { color: '#4a4f58' });
  t.wood.box(0, 1.16, 0, 1.24, 0.72, 0.07, { color: '#2a3f36' });
  const uv = signUv([i * 128, SIGN.boards, 128, 72]);
  quadZ(t.sign, -0.58, 0.58, 0.84, 1.48, 0.04, uv);
  quadBack(t.sign, -0.58, 0.58, 0.84, 1.48, -0.04, uv);
}
// 砂岩石椅：一塊方方的石頭
export function stoneSeat(t: Parts, tone: string): void {
  t.stone.box(0, 0.2, 0, 1.02, 0.5, 0.66, { color: tone, ao: 0.7 });
  t.stone.box(0, 0.455, 0, 0.94, 0.05, 0.58, { color: '#e2bf86' });
}
// 林添禎塑像：花崗岩台座上的銅像，伸手往海的方向（+x）
export function statue(t: Parts): void {
  const g = t.stone;
  g.box(0, 0.16, 0, 2.3, 0.5, 2.3, { color: '#a8a49c', ao: 0.7 });
  g.box(0, 1.06, 0, 1.44, 1.34, 1.44, { color: '#b4b0a8', ao: 0.8 });
  g.box(0, 1.76, 0, 1.58, 0.1, 1.58, { color: '#c8c4bc' });
  t.paint.box(0, 1.12, 0.735, 0.9, 0.5, 0.03, { color: '#4a3a22' });
  t.paint.box(0, 1.34, 0.745, 0.9, 0.04, 0.03, { color: '#c09a56' });
  const b = t.paint;
  const base = b.m.clone();
  const limb = (p: V3, q: V3, r0: number, r1: number, color = '#7a5a30') => {
    const [a, c] = [new Vector3(...p).applyMatrix4(base), new Vector3(...q).applyMatrix4(base)];
    const dir = c.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    b.at(a.x, a.y, a.z, Math.atan2(dir.x, dir.z), Math.acos(Math.min(1, Math.max(-1, dir.y))));
    b.cyl(0, 0, 0, r0, r1, len, 10, color, 0.9, color);
  };
  const Y = 1.8;
  limb([-0.42, Y, 0.14], [-0.2, Y + 0.5, 0.1], 0.1, 0.13);
  limb([-0.2, Y + 0.5, 0.1], [0, Y + 0.98, 0.07], 0.13, 0.17);
  limb([0.42, Y, -0.12], [0.36, Y + 0.52, -0.1], 0.1, 0.13);
  limb([0.36, Y + 0.52, -0.1], [0.04, Y + 0.98, -0.07], 0.13, 0.17);
  for (const [x, z] of [[-0.36, 0.14], [0.48, -0.12]] as const) { b.m.copy(base); b.box(x, Y + 0.05, z, 0.34, 0.12, 0.16, { color: '#5e4424' }); }
  limb([0, Y + 0.9, 0], [0.12, Y + 1.38, 0], 0.22, 0.28);
  limb([0.12, Y + 1.38, 0], [0.16, Y + 1.66, 0], 0.29, 0.12);
  limb([0.17, Y + 1.62, 0], [0.2, Y + 1.76, 0], 0.085, 0.085);
  limb([0.2, Y + 1.72, 0], [0.22, Y + 1.9, 0], 0.13, 0.17);
  limb([0.22, Y + 1.9, 0], [0.22, Y + 2.06, 0], 0.17, 0.09, '#5e4424');
  limb([0.18, Y + 1.56, -0.26], [0.6, Y + 1.72, -0.24], 0.1, 0.08);
  limb([0.6, Y + 1.72, -0.24], [1.04, Y + 1.98, -0.18], 0.08, 0.06);
  limb([1.04, Y + 1.98, -0.18], [1.18, Y + 2.05, -0.16], 0.07, 0.04);
  limb([0.1, Y + 1.56, 0.26], [-0.22, Y + 1.24, 0.34], 0.1, 0.08);
  limb([-0.22, Y + 1.24, 0.34], [-0.42, Y + 0.98, 0.3], 0.08, 0.06);
  b.m.copy(base);
}
// 岬角步道的涼亭：四根柱子、深灰瓦的四角屋頂、紅色的頂；椅子的正面朝 +z，看出去那一邊完全打開
export function pavilion(t: Parts, lampsAt: Lamp[]): void {
  const W = 2.15;
  const H = 2.75;
  t.stone.box(0, -0.28, 0, W * 2 + 1.1, 0.56, W * 2 + 1.1, { color: '#b49a72', top: '#cdb28a', ao: 0.7 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    t.stone.box(a * W, 0.12, b * W, 0.42, 0.26, 0.42, { color: '#a8a094' });
    t.wood.cyl(a * W, 0.2, b * W, 0.13, 0.12, H, 10, '#8a6440', 0.85);
    bar2(t.wood, [a * W, H - 0.35, b * W], [a * (W - 0.6), H + 0.05, b * W], 0.045, '#6a4a2e');
    bar2(t.wood, [a * W, H - 0.35, b * W], [a * W, H + 0.05, b * (W - 0.6)], 0.045, '#6a4a2e');
  }
  for (const s of [-1, 1]) {
    t.wood.box(0, H + 0.1, s * W, W * 2 + 0.7, 0.2, 0.17, { color: '#6a4a2e', along: true });
    t.wood.box(s * W, H + 0.1, 0, 0.17, 0.2, W * 2 + 0.7, { color: '#6a4a2e' });
  }
  // 屋頂：往上收、屋簷翹起來
  const ring = (k: number, y: number, up: number): V3[] => { const o: V3[] = []; for (let s = 0; s < 4; s += 1) for (let i = 0; i < 6; i += 1) { const u = (i / 6) * 2 - 1; const lift = up * Math.abs(u) ** 3; const [a, b] = [u * k, k]; const c = Math.round(Math.cos((s * Math.PI) / 2)); const d = Math.round(Math.sin((s * Math.PI) / 2)); o.push([a * c + b * d, y + lift, -a * d + b * c]); } return o; };
  const E = W + 0.95;
  const rings: [V3[], string][] = [[ring(E, H + 0.06, 0.3), '#36404a'], [ring(E, H + 0.2, 0.3), '#5b6672'], [ring(E * 0.72, H + 0.56, 0.12), '#53606c'], [ring(E * 0.42, H + 1.04, 0.03), '#4a5560'], [ring(E * 0.15, H + 1.62, 0), '#4a5560'], [ring(0.06, H + 1.8, 0), '#4a5560']];
  const loft = (g: Geo, a: V3[], b: V3[], color: string, flip = false, shade = 1) => { for (let i = 0; i < a.length; i += 1) { const j = (i + 1) % a.length; const q = [a[i]!, a[j]!, b[j]!, b[i]!] as const; const uv: [number, number][] = [[i * 0.5, 0], [i * 0.5 + 0.5, 0], [i * 0.5 + 0.5, 0.8], [i * 0.5, 0.8]]; if (flip) g.quad([q[1], q[0], q[3], q[2]], uv, [color], [shade]); else g.quad([...q], uv, [color], [shade]); } };
  for (let k = 0; k + 1 < rings.length; k += 1) loft(t.stone, rings[k]![0], rings[k + 1]![0], rings[k + 1]![1]);
  loft(t.wood, ring(E - 0.03, H + 0.05, 0.3), ring(0.3, H + 1.0, 0), '#a8794e', true, 0.8);
  // 脊
  for (let s = 0; s < 4; s += 1) { const a = Math.PI / 4 + (s * Math.PI) / 2; const at = (k: number, y: number): V3 => [Math.sin(a) * k * Math.SQRT2, y, Math.cos(a) * k * Math.SQRT2]; bar2(t.stone, at(E, H + 0.52), at(E * 0.72, H + 0.7), 0.07, '#36404a'); bar2(t.stone, at(E * 0.72, H + 0.7), at(E * 0.42, H + 1.08), 0.07, '#36404a'); bar2(t.stone, at(E * 0.42, H + 1.08), at(0.06, H + 1.82), 0.07, '#36404a'); }
  t.paint.cyl(0, H + 1.7, 0, 0.16, 0.2, 0.3, 8, '#a8382c');
  t.paint.cyl(0, H + 2, 0, 0.2, 0.02, 0.34, 8, '#a8382c');
  // 中間吊一盞小燈
  t.wood.cyl(0, H + 0.45, 0, 0.012, 0.012, 0.5, 4, '#2f333b');
  t.wood.cyl(0, H + 0.4, 0, 0.17, 0.05, 0.1, 8, '#2f333b');
  t.lamp.cyl(0, H + 0.2, 0, 0.1, 0.1, 0.2, 8, '#ffffff');
  const v = t.world(0, H - 0.5, 0.3);
  lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.2 });
}
// 在 g 現在的座標裡畫一條（畫完把座標還原）
function bar2(g: Geo, a: V3, b: V3, r: number, color: string): void {
  const m = g.m.clone();
  const [p, q] = [new Vector3(...a).applyMatrix4(m), new Vector3(...b).applyMatrix4(m)];
  bar(g, [p.x, p.y, p.z], [q.x, q.y, q.z], r, color);
  g.m.copy(m);
}
// 有椅背的長椅（涼亭裡，三個人坐；坐的人面向 +z）
export function longBench(t: Parts, w: number): void {
  for (const z of [-0.18, 0, 0.18]) t.wood.box(0, 0.43, z, w, 0.06, 0.155, { color: '#b08458', along: true });
  t.wood.box(0, 0.68, -0.32, w, 0.12, 0.05, { color: '#a87c50', along: true });
  for (const s of [-1, 0, 1]) { t.wood.box(s * (w / 2 - 0.2), 0.2, 0, 0.09, 0.42, 0.5, { color: '#5e4630' }); t.wood.box(s * (w / 2 - 0.2), 0.52, -0.36, 0.08, 0.5, 0.06, { color: '#5e4630' }); }
}
// 野柳燈塔：白色圓塔、黑色燈室。回傳燈有多高
export const TOWER = 7.7;
export function lighthouse(t: Parts): void {
  const g = t.paint;
  t.stone.cyl(0, -0.8, 0, 2.5, 2.4, 1.1, 18, '#d8d2c4', 0.8, '#e6e2d8');
  g.cyl(0, 0.3, 0, 1.5, 1.42, 0.6, 20, '#e6e2d8', 0.85, '#e6e2d8');
  g.cyl(0, 0.9, 0, 1.28, 0.92, 5.2, 24, '#f8f6f0', 0.86);
  g.cyl(0, 3.1, 0, 1.115, 1.085, 0.5, 24, '#f2f0e8');
  g.box(0, 1.55, 1.2, 0.72, 1.4, 0.2, { color: '#6a6e76' });
  g.box(0, 2.3, 1.18, 0.9, 0.12, 0.3, { color: '#4a4f58' });
  for (const [y, z] of [[3.4, 1.06], [4.9, 0.97]] as const) { g.box(0, y, z, 0.42, 0.62, 0.12, { color: '#dcd8cc' }); t.glow.box(0, y, z + 0.05, 0.28, 0.48, 0.06, { color: '#ffffff' }); }
  g.cyl(0, 6.1, 0, 0.98, 1.4, 0.24, 20, '#3a3e46', 0.8);
  g.cyl(0, 6.34, 0, 1.42, 1.42, 0.12, 20, '#2f333b', 1, '#4a4f58');
  for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; g.box(Math.sin(a) * 1.34, 6.82, Math.cos(a) * 1.34, 0.045, 0.76, 0.045, { color: '#2f333b' }); }
  for (const y of [6.86, 7.18]) for (let i = 0; i < 14; i += 1) { const [a, b] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2]; bar2(g, [Math.sin(a) * 1.34, y, Math.cos(a) * 1.34], [Math.sin(b) * 1.34, y, Math.cos(b) * 1.34], 0.025, '#2f333b'); }
  t.lamp.cyl(0, 6.6, 0, 0.42, 0.42, 1.5, 12, '#ffffff');
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; g.box(Math.sin(a) * 0.76, 7.3, Math.cos(a) * 0.76, 0.07, 1.75, 0.07, { color: '#2f333b' }); }
  g.cyl(0, 8.1, 0, 0.96, 0.98, 0.14, 16, '#2f333b', 0.8);
  g.cyl(0, 8.24, 0, 0.98, 0.1, 0.85, 16, '#3a3e46');
  g.cyl(0, 9.05, 0, 0.13, 0.13, 0.2, 8, '#3a3e46');
  g.cyl(0, 9.2, 0, 0.025, 0.015, 1.1, 5, '#3a3e46');
}
// 漁船（船頭朝 +x）。lamps：晚上舷邊一整排集魚燈
export function boat(g: Geo, lamp: Geo, stripe: string, lamps = true): void {
  const st = [-1, -0.75, -0.2, 0.35, 0.75, 1];
  const wd = [0.74, 0.92, 1, 0.94, 0.6, 0.05];
  const [L, B] = [8.4, 2.5];
  const row = (y: (u: number) => number, k: number) => st.map((u, i): V3[] => { const w = (B / 2) * wd[i]! * k; const x = (u * L) / 2 - (u > 0.5 ? (u - 0.5) * L * 0.12 * (1 - k) * 4 : 0); return [[x, y(u), -w], [x, y(u), w]]; });
  const deck = (u: number) => 1.02 + (u > 0 ? u * u * 0.8 : 0);
  const [top, mid, low] = [row(deck, 1), row((u) => deck(u) - 0.36, 0.95), row(() => -0.3, 0.62)];
  const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i + 1 < st.length; i += 1) {
    const q = (a: V3[][], b: V3[][], c: string) => {
      g.quad([b[i]![1]!, b[i + 1]![1]!, a[i + 1]![1]!, a[i]![1]!], uv, [c], [1]);
      g.quad([b[i + 1]![0]!, b[i]![0]!, a[i]![0]!, a[i + 1]![0]!], uv, [c], [1]);
    };
    q(top, mid, '#f4f1e8');
    q(mid, low, stripe);
    g.quad([top[i]![1]!, top[i + 1]![1]!, top[i + 1]![0]!, top[i]![0]!], uv, ['#a88a62'], [1]);
  }
  g.quad([low[0]![0]!, low[0]![1]!, top[0]![1]!, top[0]![0]!], uv, ['#e8e4da'], [1]);
  g.box(-1.2, 1.85, 0, 2.3, 1.7, 1.6, { color: '#f6f3ec' });
  g.box(-1.2, 2.78, 0, 2.7, 0.14, 1.95, { color: stripe });
  g.box(-0.02, 2.12, 0, 0.06, 0.62, 1.3, { color: '#3f5a6a' });
  for (const s of [-1, 1]) g.box(-1.2, 2.12, s * 0.81, 1.5, 0.55, 0.04, { color: '#3f5a6a' });
  g.cyl(1.4, 1, 0, 0.07, 0.05, 3.7, 6, '#8a8a86');
  g.cyl(-2.6, 1, 0, 0.06, 0.05, 2.8, 6, '#8a8a86');
  if (!lamps) return;
  for (const s of [-1, 1]) { g.box(0.2, 3.25, s * 0.92, 5.4, 0.05, 0.05, { color: '#6a6e76' }); for (let i = 0; i < 7; i += 1) lamp.box(-2.2 + i * 0.8, 3.08, s * 0.92, 0.2, 0.28, 0.2, { color: '#ffffff' }); }
}
// 港邊、山腳的房子：正面朝 +z
export function house(t: Parts, w: number, d: number, floors: number, wall: string, roof: string, r: () => number, sign = false): void {
  const H = floors * 2.9 + 0.3;
  t.stone.box(0, H / 2, 0, w, H, d, { color: wall, ao: 0.8, top: '#8e8a84' });
  t.paint.box(0, H + 0.2, 0, w + 0.3, 0.42, d + 0.3, { color: roof });
  for (let f = 0; f < floors; f += 1) {
    const n = Math.max(2, Math.round(w / 2));
    for (let i = 0; i < n; i += 1) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      const lit = r() < 0.7;
      const [ww, hh] = f ? [w / n - 0.75, 1.25] : [w / n - 0.35, 2.1];
      t.paint.box(x, f * 2.9 + (f ? 1.7 : 1.15), d / 2 + 0.02, ww + 0.16, hh + 0.16, 0.08, { color: '#5a4636' });
      (lit ? t.glow : t.paint).box(x, f * 2.9 + (f ? 1.7 : 1.15), d / 2 + 0.05, ww, hh, 0.06, { color: lit ? '#ffffff' : '#46586a' });
    }
  }
  t.paint.box(0, 2.62, d / 2 + 0.7, w, 0.1, 1.5, { color: pick(['#1f6fb8', '#2f8f6a', '#c8603a'], r()) });
  if (!sign) return;
  for (const s of [-1, 1]) t.paint.box(s * w * 0.3, H + 0.8, d / 2 - 0.5, 0.12, 1, 0.12, { color: '#4a4f58' });
  t.paint.box(0, H + 1.9, d / 2 - 0.5, w * 0.92, 1.4, 0.2, { color: '#8c1020' });
  quadZ(t.sign, -w * 0.45, w * 0.45, H + 1.24, H + 2.56, d / 2 - 0.38, signUv(SIGN.shop));
}
// 遊客中心：低矮的建築，一層層的屋頂像砂岩的岩層，大片玻璃（正面朝 +z）
export function visitorCentre(t: Parts): void {
  t.stone.box(0, 1.6, 0, 15, 3.4, 7, { color: '#cdb288', ao: 0.8 });
  for (let i = 0; i < 7; i += 1) for (const s of [-1, 1]) { t.paint.box(-6.3 + i * 2.1, 1.55, s * 3.52, 1.95, 2.6, 0.08, { color: '#4a4f58' }); t.glow.box(-6.3 + i * 2.1, 1.55, s * 3.56, 1.75, 2.4, 0.06, { color: '#ffffff' }); }
  for (const [y, w, d, h, c] of [[3.5, 17, 9, 0.4, '#b88c54'], [3.9, 16, 8.2, 0.42, '#d0a86c'], [4.32, 13.4, 7, 0.4, '#a87e4a'], [4.72, 11, 5.6, 0.44, '#c89e62'], [5.16, 7.6, 4, 0.36, '#b48a54']] as const) t.stone.box(0.3 * (y - 3.5), y, 0, w, h, d, { color: c, ao: 0.7 });
}
// 紅色的港口燈塔（堤防盡頭）
export function harborLight(t: Parts): void {
  const g = t.paint;
  t.stone.cyl(0, -0.4, 0, 1.5, 1.4, 0.8, 12, '#b8b2a6', 0.8, '#c8c2b6');
  g.cyl(0, 0.4, 0, 0.82, 0.6, 4.2, 14, '#d8342a', 0.9);
  g.cyl(0, 2.1, 0, 0.735, 0.69, 0.7, 14, '#f4f0e8');
  g.cyl(0, 4.6, 0, 0.95, 0.95, 0.14, 14, '#8c1c16', 0.9, '#c8c2b6');
  t.lamp.cyl(0, 4.8, 0, 0.32, 0.32, 0.7, 8, '#ffffff');
  g.cyl(0, 5.5, 0, 0.6, 0.06, 0.55, 12, '#8c1c16');
}
// 消波塊
export function tetrapod(g: Geo, x: number, y: number, z: number, r: () => number): void {
  const spin = new Vector3(r() * 6, r() * 6, r() * 6);
  for (const [a, b] of [[0, 0], [1.91, 0], [1.91, 2.09], [1.91, 4.19]] as const) { g.at(x, y, z, spin.x + b, a + spin.y * 0.3); g.cyl(0, 0, 0, 0.42, 0.28, 1.15, 7, pick(['#8f8b82', '#a19c92', '#7f7b72'], r()), 0.75, '#a8a398'); }
}

// ── 草：海風一直吹，整片往同一邊倒 ──
export const silverGrassTexture = (): Texture => cutout(paint(32, 48, (c: C, r) => {
  for (let i = 0; i < 26; i += 1) {
    const [x, h, lean] = [4 + r() * 24, 16 + r() * 18, (r() - 0.35) * 9];
    const color = pick(['#7c8a44', '#94a052', '#66753a', '#aaa85c', '#c0b068'], r());
    for (let k = 0; k < h; k += 1) px(c, color, Math.round(x + (lean * k * k) / (h * h)), 47 - k);
  }
  // 芒花
  for (let i = 0; i < 6; i += 1) {
    const [x, h, lean] = [7 + r() * 17, 32 + r() * 8, 2 + r() * 6];
    for (let k = 0; k < h; k += 1) px(c, '#b89c62', Math.round(x + (lean * k * k) / (h * h)), 47 - k);
    for (let k = 0; k < 13; k += 1) { const y = 47 - h + k; const w = Math.max(1, Math.round(Math.sin((k / 13) * Math.PI) * 2.6)); px(c, pick(['#f2dcc0', '#e4c8a4', '#fff0dc'], r()), Math.round(x + lean - w / 2 - k * 0.12), Math.round(y), w, 1); }
  }
}, 1031));
export function windMaterial(kit: Kit, map: Texture, sway: number): MeshLambertMaterial {
  return kit.thin(kit.lambert(map, { alphaTest: 0.5, side: DoubleSide }), `yehliu-wind-${sway}`, (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float gust = .5 + .5 * sin(uTime * .8 - position.x * .22 + position.z * .16);
        float w = (.45 + gust + .35 * sin(uTime * 5.2 + position.x * 2.3 + position.z * 1.7)) * uv.y * uv.y * ${sway.toFixed(3)};
        transformed.x += w; transformed.z += w * .5; transformed.y -= w * .3; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  });
}
export { noise };
