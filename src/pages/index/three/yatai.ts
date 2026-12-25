// 立體實景共用的屋台：木造攤車、斜屋頂、屋頂上的招牌、暖簾、兩角的紅燈籠、塑膠布簾、吧檯、鍋子、長板凳，裡面站一個老闆。
// 用法：const row = yatais(kit, [{ x, y, z, ry, noren: 'らあめん', norenColor: '#f4efe2', sign: '豚骨', food: 'ramen' }], { mirror })；
// ry 是客人那面朝哪（0 朝 +z）；客人坐在 row.seat(第幾座, -1 左邊／1 右邊)；update 裡叫 row.update(t, me, camera)，日夜叫 row.setNight(v)。
// 尺寸（公尺）：棚子寬 3.7、深 2.5、前簷高 2.35，長板凳在攤子前面 0.85。
import { Color, DoubleSide, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Vector3, type PerspectiveCamera } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from './build';
import type { Kit } from './engine';
import { Geo } from './geo';
import { makePerson } from './people';
import { steam, type SteamSpot } from './snow';
import { cutout, paint, pick, woodTexture } from './textures';

export type YataiFood = 'ramen' | 'onigiri' | 'nabe' | 'yakitori' | 'oden';
export interface YataiDef {
  x: number; y: number; z: number; ry: number;
  // 暖簾上的字、底色；屋頂招牌和燈籠上的字
  noren: string;
  norenColor: string;
  sign: string;
  food: YataiFood;
  // 燈籠的顏色（預設紅的）、屋頂的顏色
  lantern?: string;
  roof?: string;
  // 老闆的髮型、衣服、配件（lookColors）
  keeper?: readonly [hair: number, shirt: number, body: number, acc: number];
}
export interface YataiOptions {
  // 每一塊放進場景的網格都會經過這裡（要倒映在水裡的叫 mirrored）
  mirror?: (m: Mesh) => void;
  // 蒸氣最遠畫到幾公尺
  steamNear?: number;
}
type V3 = [number, number, number];
const UV1: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const YATAI = { half: 1.85, front: 0.5, back: -2, bench: 0.85, seat: 0.48, counter: 0.88 } as const;
const WOOD = { hi: '#c99a62', base: '#a8743f', dark: '#7a5638', deep: '#4a3222' };
const STEEL = { hi: '#e8ebf0', base: '#c2c8d2', dark: '#8d95a2' };
const CREAM = '#f7f0e0';
const FONT = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif TC", "Songti TC", serif';
// 字的貼圖：一座一列。暖簾 0–256、招牌 256–420、燈籠的字 424–472
const [AW, ROW] = [480, 72];

function atlas(defs: readonly YataiDef[]) {
  return cutout(paint(AW, ROW * defs.length, (c, r) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    defs.forEach((d, i) => {
      const y = i * ROW;
      const light = new Color(d.norenColor).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55;
      // 暖簾：布的直紋、上下的邊
      px(c, d.norenColor, 0, y, 256, ROW);
      for (let k = 0; k < 90; k += 1) px(c, light ? 'rgba(120,96,60,0.10)' : 'rgba(255,255,255,0.08)', Math.floor(r() * 256), y, 1, ROW);
      px(c, light ? '#c8372a' : 'rgba(255,255,255,0.75)', 0, y + ROW - 7, 256, 3);
      c.fillStyle = light ? '#1d1714' : '#ffffff';
      const chars = [...d.noren];
      const gap = Math.min(64, 244 / chars.length);
      c.font = `900 ${Math.min(50, Math.round(gap * 0.95))}px ${FONT}`;
      chars.forEach((ch, k) => c.fillText(ch, 128 + (k - (chars.length - 1) / 2) * gap, y + 33));
      // 招牌
      px(c, '#2a1e18', 256, y, 164, ROW);
      px(c, '#fbf5e4', 260, y + 4, 156, ROW - 8);
      c.fillStyle = '#1d1512';
      const s = [...d.sign];
      const g = Math.min(58, 148 / s.length);
      c.font = `900 ${Math.round(Math.min(52, g * 0.95))}px ${FONT}`;
      s.forEach((ch, k) => c.fillText(ch, 338 + (k - (s.length - 1) / 2) * g, y + ROW / 2 + 2));
      // 燈籠的字（直的，去背）
      const lh = Math.min(30, 68 / s.length);
      c.font = `900 ${Math.round(lh * 0.95)}px ${FONT}`;
      c.fillStyle = '#231512';
      s.forEach((ch, k) => c.fillText(ch, 448, y + ROW / 2 + (k - (s.length - 1) / 2) * lh));
    });
  }, 19));
}

// 晚上攤子裡的暖光：自己亮一點（引擎只點亮最近幾盞燈，遠的攤子靠這個）
function lit(m: MeshLambertMaterial, warm: { value: Color }): MeshLambertMaterial {
  const was = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was(sh, r);
    sh.uniforms.uWarm = warm;
    sh.fragmentShader = `uniform vec3 uWarm;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uWarm;');
  };
  m.customProgramCacheKey = () => `${key}-yatai`;
  return m;
}

// 一圈一圈的紅燈籠：竹骨一節一節，上下黑蓋、金穗。底在 y
export function paperLantern(glow: Geo, trim: Geo, x: number, y: number, z: number, r: number, h: number, color: string): void {
  const N = 8;
  const R = (k: number) => r * (0.62 + 0.38 * Math.sin((k / N) * Math.PI) ** 0.6);
  for (let k = 0; k < N; k += 1) glow.cyl(x, y + (k / N) * h, z, R(k), R(k + 1), h / N, 12, color, k % 2 ? 0.8 : 1);
  for (const [yy, hh] of [[y - 0.03, 0.04], [y + h - 0.01, 0.045]] as const) trim.cyl(x, yy, z, r * 0.6, r * 0.6, hh, 10, '#231a18', 1, '#231a18');
  trim.cyl(x, y - 0.14, z, 0.012, 0.016, 0.12, 5, '#d9a63c');
}

export function yatais(kit: Kit, defs: readonly YataiDef[], o: YataiOptions = {}) {
  const { add, keep, building, lambert, scene, solid, mobile } = kit;
  const r = seeded(5207);
  // outer 外面、inner 攤子裡面（晚上比較亮）、wood 木頭、glow 自己發光的
  const wood = new Geo(1.2);
  const woodIn = new Geo(1.2);
  const tint = new Geo();
  const inner = new Geo();
  const glow = new Geo();
  const sign = new Geo();
  const noren = new Geo();
  const plastic = new Geo();
  const all = [wood, woodIn, tint, inner, glow, sign, noren, plastic];
  const sway: number[] = [];
  const spots: SteamSpot[] = [];
  const lamps: Lamp[] = [];
  const keepers: { person: ReturnType<typeof makePerson>; at: Vector3; heading: number }[] = [];
  const rows = defs.length;
  const V = (n: number, py: number) => 1 - (n * ROW + py) / (rows * ROW);

  defs.forEach((d, n) => {
    const base = new Matrix4().makeRotationY(d.ry).setPosition(d.x, d.y, d.z);
    const put = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
      const m = new Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(base);
      if (rx) m.multiply(new Matrix4().makeRotationX(rx));
      if (rz) m.multiply(new Matrix4().makeRotationZ(rz));
      for (const g of all) g.m.copy(m);
    };
    const world = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(base);
    put();
    // ── 攤車：吧檯（前面、兩邊）、前板的木條、檯面 ──
    wood.box(0, 0.48, -0.02, 3.5, 0.74, 0.08, { color: WOOD.base, ao: 0.62 });
    for (let i = 0; i <= 10; i += 1) wood.box(-1.72 + i * 0.344, 0.48, 0.03, 0.05, 0.72, 0.04, { color: i % 5 ? WOOD.dark : WOOD.deep, ao: 0.7 });
    wood.box(0, 0.14, 0.02, 3.6, 0.1, 0.1, { color: WOOD.deep });
    wood.box(0, YATAI.counter - 0.03, 0.02, 3.66, 0.07, 0.62, { color: WOOD.hi, top: '#e0b47c', along: true });
    wood.box(0, YATAI.counter - 0.08, 0.31, 3.62, 0.05, 0.04, { color: WOOD.dark, along: true });
    for (const s of [-1, 1]) {
      wood.box(s * 1.72, 0.48, -0.86, 0.08, 0.74, 1.62, { color: WOOD.base, ao: 0.62 });
      woodIn.box(s * 1.6, YATAI.counter - 0.03, -0.95, 0.36, 0.06, 1.34, { color: WOOD.hi, top: '#d8aa70' });
    }
    // 裡面的工作檯、後面的矮牆、架子
    inner.box(0, 0.66, -0.5, 3.3, 0.04, 0.42, { color: STEEL.base, top: STEEL.hi });
    woodIn.box(0, 0.06, -1.1, 3.4, 0.1, 1.9, { color: '#6d5038' });
    woodIn.box(0, 0.58, -1.94, 3.6, 1.0, 0.06, { color: WOOD.dark, ao: 0.7 });
    for (let i = 0; i < 8; i += 1) woodIn.box(-1.6 + i * 0.457, 0.58, -1.9, 0.03, 0.98, 0.03, { color: WOOD.deep });
    woodIn.box(0, 1.09, -1.84, 3.6, 0.05, 0.3, { color: WOOD.base, top: WOOD.hi });
    woodIn.box(0, 1.62, -1.88, 3.6, 0.04, 0.22, { color: WOOD.base, top: WOOD.hi });
    // 四根柱子、橫樑
    for (const s of [-1, 1]) {
      wood.box(s * 1.78, 1.2, 0.3, 0.09, 2.3, 0.09, { color: WOOD.deep });
      wood.box(s * 1.78, 1.12, -1.92, 0.09, 2.2, 0.09, { color: WOOD.deep });
      woodIn.box(s * 1.78, 2.14, -0.8, 0.07, 0.09, 2.3, { color: WOOD.dark });
    }
    wood.box(0, 2.24, 0.3, 3.7, 0.12, 0.08, { color: WOOD.dark, along: true });
    woodIn.box(0, 2.06, -1.92, 3.6, 0.1, 0.07, { color: WOOD.dark, along: true });
    // ── 屋頂：往後斜的木板，一條一條壓著，前緣一塊橫板 ──
    const roof = d.roof ?? '#7a5638';
    const [y0, y1, z0, z1] = [2.36, 2.2, 0.52, -2.22];
    const W = 2.02;
    wood.quad([[-W, y0 + 0.07, z0], [W, y0 + 0.07, z0], [W, y1 + 0.07, z1], [-W, y1 + 0.07, z1]], [[0, 0], [0, 4.8], [3.2, 4.8], [3.2, 0]], [roof], [1]);
    woodIn.quad([[-W, y1, z1], [W, y1, z1], [W, y0, z0], [-W, y0, z0]], [[0, 0], [0, 4.8], [3.2, 4.8], [3.2, 0]], ['#94683f'], [0.8]);
    for (let i = 0; i <= 8; i += 1) { const x = -W + 0.04 + i * ((W * 2 - 0.08) / 8); wood.quad([[x - 0.04, y0 + 0.12, z0], [x + 0.04, y0 + 0.12, z0], [x + 0.04, y1 + 0.12, z1], [x - 0.04, y1 + 0.12, z1]], UV1, [WOOD.deep], [1.15]); for (const s of [-1, 1]) wood.quad(s < 0 ? [[x - 0.04, y0 + 0.06, z0], [x - 0.04, y0 + 0.12, z0], [x - 0.04, y1 + 0.12, z1], [x - 0.04, y1 + 0.06, z1]] : [[x + 0.04, y0 + 0.12, z0], [x + 0.04, y0 + 0.06, z0], [x + 0.04, y1 + 0.06, z1], [x + 0.04, y1 + 0.12, z1]], UV1, [WOOD.deep], [0.8]); }
    wood.box(0, 2.39, 0.53, 4.1, 0.15, 0.05, { color: WOOD.deep, along: true });
    wood.box(0, 2.22, -2.23, 4.1, 0.13, 0.05, { color: WOOD.deep, along: true });
    for (const s of [-1, 1]) wood.quad(s < 0 ? [[-W, y1 - 0.02, z1], [-W, y0 - 0.02, z0], [-W, y0 + 0.12, z0], [-W, y1 + 0.12, z1]] : [[W, y0 - 0.02, z0], [W, y1 - 0.02, z1], [W, y1 + 0.12, z1], [W, y0 + 0.12, z0]], UV1, [WOOD.deep], [0.9]);
    // 屋頂上的招牌：木框裡面點燈
    const sw = 0.56 + [...d.sign].length * 0.32;
    wood.box(0, 2.74, 0.4, sw + 0.1, 0.52, 0.14, { color: WOOD.deep });
    for (const s of [-1, 1]) wood.box(s * sw * 0.36, 2.44, 0.4, 0.06, 0.12, 0.06, { color: WOOD.deep });
    for (const s of [1, -1]) sign.quad([[-s * sw / 2, 2.52, 0.4 + s * 0.075], [s * sw / 2, 2.52, 0.4 + s * 0.075], [s * sw / 2, 2.96, 0.4 + s * 0.075], [-s * sw / 2, 2.96, 0.4 + s * 0.075]], [[256 / AW, V(n, ROW)], [420 / AW, V(n, ROW)], [420 / AW, V(n, 0)], [256 / AW, V(n, 0)]], ['#ffffff'], [1]);
    // ── 暖簾：四片，下面會飄；掛在橫桿上 ──
    wood.box(0, 2.13, 0.36, 3.3, 0.035, 0.035, { color: '#d8b070', along: true });
    const [PW, top, low, C] = [0.76, 2.13, 1.71, 4];
    for (let k = 0; k < 4; k += 1) {
      const x0 = -1.575 + k * 0.797;
      for (let a = 0; a < C; a += 1) for (let b = 0; b < 3; b += 1) {
        const X = (u: number) => x0 + (u / C) * PW;
        const Y = (v: number) => low + (v / 3) * (top - low);
        const U = (u: number) => ((k + u / C) * 64) / AW;
        const T = (v: number) => V(n, ROW - (v / 3) * ROW);
        noren.quad([[X(a), Y(b), 0.37], [X(a + 1), Y(b), 0.37], [X(a + 1), Y(b + 1), 0.37], [X(a), Y(b + 1), 0.37]], [[U(a), T(b)], [U(a + 1), T(b)], [U(a + 1), T(b + 1)], [U(a), T(b + 1)]], ['#ffffff'], [a % 2 ? 0.94 : 1, a % 2 ? 1 : 0.94, a % 2 ? 1 : 0.94, a % 2 ? 0.94 : 1]);
        sway.push(1 - b / 3, 1 - b / 3, 1 - (b + 1) / 3, 1 - (b + 1) / 3);
      }
    }
    // 捲起來的塑膠布、兩邊的塑膠布簾
    tint.box(0, 2.21, 0.44, 3.6, 0.09, 0.09, { color: '#dfe6ec', top: '#ffffff' });
    for (const x of [-1.2, 0, 1.2]) tint.box(x, 2.21, 0.44, 0.05, 0.11, 0.11, { color: '#8a5a32' });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) {
      const [za, zb] = [0.28 - i * 0.36, 0.28 - (i + 1) * 0.36];
      const [xa, xb] = [s * (1.84 + (i % 2) * 0.05), s * (1.84 + ((i + 1) % 2) * 0.05)];
      plastic.quad([[xa, 0.92, za], [xb, 0.92, zb], [xb, 2.14, zb], [xa, 2.14, za]], UV1, ['#eaf2f8'], [i % 2 ? 0.86 : 1.05]);
    }
    // ── 燈籠兩盞、裡面的裸燈泡三顆 ──
    for (const s of [-1, 1]) {
      const x = s * 1.8;
      paperLantern(glow, tint, x, 1.52, 0.56, 0.19, 0.5, d.lantern ?? '#e8341e');
      tint.box(x, 2.16, 0.56, 0.015, 0.28, 0.015, { color: '#2a211d' });
      sign.quad([[x - 0.12, 1.56, 0.755], [x + 0.12, 1.56, 0.755], [x + 0.12, 1.98, 0.755], [x - 0.12, 1.98, 0.755]], [[427 / AW, V(n, ROW - 2)], [469 / AW, V(n, ROW - 2)], [469 / AW, V(n, 2)], [427 / AW, V(n, 2)]], ['#ffffff'], [1]);
    }
    for (const x of [-1.05, 0, 1.05]) {
      inner.box(x, 2.02, -0.6, 0.012, 0.28, 0.012, { color: '#231a18' });
      inner.cyl(x, 1.86, -0.6, 0.03, 0.035, 0.05, 8, '#2a2a30');
      glow.cyl(x, 1.76, -0.6, 0.03, 0.062, 0.06, 8, '#ffe0a0', 1);
      glow.cyl(x, 1.82, -0.6, 0.062, 0.03, 0.05, 8, '#ffe0a0', 1);
    }
    // ── 架子：一排酒瓶、碗、盤子；上層掛著菜單紙條 ──
    const BOTTLE = ['#2f6f45', '#8a5a2a', '#e9e2d2', '#46679a', '#b23a2e', '#3a5a3a'];
    for (let i = 0; i < 15; i += 1) {
      const x = -1.62 + i * 0.232 + (r() - 0.5) * 0.03;
      const color = pick(BOTTLE, r());
      const h = 0.2 + r() * 0.09;
      inner.cyl(x, 1.115, -1.84, 0.052, 0.052, h, 8, color, 0.85);
      inner.cyl(x, 1.115 + h, -1.84, 0.052, 0.02, 0.05, 8, color);
      inner.cyl(x, 1.165 + h, -1.84, 0.02, 0.02, 0.07, 6, color, 1, '#e8d28a');
      inner.box(x, 1.115 + h * 0.5, -1.787, 0.062, h * 0.42, 0.012, { color: pick([CREAM, '#f2d27a', '#ffffff'], r()) });
    }
    for (let i = 0; i < 7; i += 1) {
      const x = -1.45 + i * 0.48;
      if (i % 3 === 2) { for (let k = 0; k < 4; k += 1) inner.cyl(x, 1.645 + k * 0.03, -1.88, 0.09, 0.1, 0.018, 10, k % 2 ? '#dfe6ec' : '#ffffff', 0.9, '#ffffff'); }
      else for (let k = 0; k < 3; k += 1) inner.cyl(x, 1.645 + k * 0.055, -1.88, 0.05, 0.095, 0.06, 10, k % 2 ? '#c8372a' : CREAM, 0.86, '#f4e8d0');
    }
    for (let i = 0; i < 9; i += 1) {
      const x = -1.5 + i * 0.375;
      inner.box(x, 1.47, -1.78, 0.13, 0.26, 0.01, { color: i % 4 === 2 ? '#f6d06a' : CREAM });
      for (let k = 0; k < 4; k += 1) inner.box(x + (k % 2 ? 0.006 : -0.006), 1.55 - k * 0.05, -1.772, 0.055, 0.026, 0.006, { color: k ? '#3a2a24' : '#c8372a' });
    }
    // ── 吧檯上：每個位子一碗、一雙筷子、一個杯子；中間筷子筒、醬油 ──
    const top0 = YATAI.counter + 0.005;
    const bowl = (x: number, z: number, R: number, color: string, soup: string, ring = '#c8372a') => {
      inner.cyl(x, top0, z, R * 0.5, R * 0.55, 0.02, 12, color);
      inner.cyl(x, top0 + 0.02, z, R * 0.55, R, 0.075, 14, color, 0.85);
      inner.cyl(x, top0 + 0.072, z, R * 0.94, R * 1.01, 0.026, 14, ring);
      inner.cyl(x, top0 + 0.082, z, R * 0.9, R * 0.9, 0.006, 14, soup, 1, soup);
    };
    for (const x of [-0.6, 0.6]) {
      inner.cyl(x + 0.27, top0, 0.12, 0.036, 0.045, 0.11, 10, '#a9d3e6', 1, '#d8eef6');
      for (const k of [0, 1]) inner.box(x - 0.24 + k * 0.022, top0 + 0.012, 0.16, 0.012, 0.012, 0.24, { color: '#d8b070' });
      if (d.food === 'ramen') {
        bowl(x, 0.12, 0.135, '#f8f4ea', '#f2dfb4');
        for (let k = 0; k < 5; k += 1) inner.box(x - 0.05 + k * 0.024, top0 + 0.094, 0.13, 0.012, 0.012, 0.14, { color: '#ffeeb8' });
        inner.cyl(x + 0.045, top0 + 0.09, 0.07, 0.045, 0.045, 0.014, 9, '#c88a68', 1, '#e4ac88');
        inner.box(x - 0.06, top0 + 0.1, 0.06, 0.05, 0.012, 0.045, { color: '#6fae4a' });
        inner.box(x + 0.01, top0 + 0.1, 0.04, 0.03, 0.02, 0.03, { color: '#e0453a' });
        inner.box(x + 0.09, top0 + 0.12, 0.05, 0.012, 0.08, 0.07, { color: '#24332a' });
      } else if (d.food === 'onigiri') {
        inner.cyl(x, top0, 0.12, 0.13, 0.15, 0.018, 12, '#4c6a8a', 1, '#5f82a6');
        for (const k of [-1, 1]) rice(inner, x + k * 0.062, top0 + 0.018, 0.12, 0.1);
      } else if (d.food === 'nabe') bowl(x, 0.12, 0.1, '#3a2c28', '#d9b878', '#5a4238');
      else {
        inner.box(x, top0 + 0.01, 0.12, 0.3, 0.018, 0.15, { color: '#4c6a8a', top: '#6d8fb2' });
        for (let k = 0; k < 3; k += 1) skewer(inner, x - 0.02, top0 + 0.035, 0.075 + k * 0.045, Math.PI / 2);
      }
    }
    inner.cyl(0, top0, 0.02, 0.045, 0.05, 0.13, 10, '#c8372a', 1, '#5a1a14');
    for (let k = 0; k < 6; k += 1) inner.box(Math.cos(k * 1.9) * 0.02, top0 + 0.17, 0.02 + Math.sin(k * 1.9) * 0.02, 0.01, 0.14, 0.01, { color: '#e0bc84' });
    inner.cyl(-0.12, top0, 0.0, 0.03, 0.036, 0.09, 8, '#3a2018', 1, '#c8372a');
    inner.cyl(0.13, top0, 0.02, 0.032, 0.032, 0.07, 8, '#f4e8d0', 1, '#d86a3a');
    inner.box(1.32, top0 + 0.05, 0.08, 0.2, 0.09, 0.13, { color: '#eef2f6', top: '#ffffff' });
    // ── 煮的東西（左右兩邊，中間留給老闆）──
    const work = 0.685;
    const pot = (x: number, z: number, R: number, h: number, soup: string) => {
      inner.cyl(x, work, z, R, R, h, 16, STEEL.base, 0.8);
      inner.cyl(x, work + h, z, R * 1.05, R * 1.05, 0.03, 16, STEEL.hi);
      inner.cyl(x, work + h + 0.005, z, R * 0.94, R * 0.94, 0.012, 16, soup, 1, soup);
      for (const s of [-1, 1]) inner.box(x + s * R * 1.08, work + h * 0.75, z, 0.05, 0.03, 0.1, { color: STEEL.dark });
    };
    const puff = (x: number, y: number, z: number, size: number, rise: number) => { const q = world(x, y, z); spots.push({ x: q.x, y: q.y, z: q.z, size, rise, spread: 0.12 }); };
    if (d.food === 'ramen') {
      pot(-1.2, -0.52, 0.27, 0.48, '#f0dcae');
      pot(1.2, -0.52, 0.23, 0.36, '#e8e4d8');
      for (const [x, z] of [[1.12, -0.46], [1.28, -0.58]] as const) { inner.cyl(x, work + 0.28, z, 0.06, 0.075, 0.12, 9, '#b8bec8'); inner.box(x, work + 0.5, z + 0.1, 0.02, 0.02, 0.26, { color: WOOD.dark }); }
      inner.box(-1.12, work + 0.62, -0.44, 0.025, 0.42, 0.025, { color: STEEL.dark });
      puff(-1.2, 1.25, -0.5, 0.62, 1.15);
      puff(1.2, 1.12, -0.5, 0.5, 1);
    } else if (d.food === 'onigiri') {
      // 木箱裡的明太子、一盤盤飯糰、大飯鍋
      for (const x of [-1.1, -0.62]) { woodIn.box(x, top0 + 0.035, -0.06, 0.42, 0.07, 0.24, { color: WOOD.hi, top: '#7a4a30' }); for (let k = 0; k < 6; k += 1) { inner.cyl(x - 0.15 + k * 0.06, top0 + 0.055, -0.06, 0.026, 0.026, 0.03, 7, '#e2523c', 1, '#f0705a'); inner.box(x - 0.15 + k * 0.06, top0 + 0.08, -0.06, 0.042, 0.03, 0.17, { color: k % 2 ? '#e8604a' : '#d8452f', top: '#f28a74' }); } }
      woodIn.box(0.98, top0 + 0.02, -0.06, 0.86, 0.035, 0.26, { color: WOOD.hi });
      for (let k = 0; k < 8; k += 1) rice(inner, 0.63 + (k % 4) * 0.2 + (k > 3 ? 0.06 : 0), top0 + 0.037, k > 3 ? -0.13 : 0.0, 0.13);
      inner.cyl(1.2, work, -0.55, 0.25, 0.27, 0.32, 14, '#3a3d45', 0.8);
      inner.cyl(1.2, work + 0.32, -0.55, 0.25, 0.25, 0.012, 14, '#ffffff', 1, '#ffffff');
      puff(1.2, 1.05, -0.52, 0.55, 1.1);
    } else if (d.food === 'nabe') {
      for (const x of [-1.15, 1.15]) {
        inner.box(x, top0 + 0.04, -0.1, 0.4, 0.08, 0.32, { color: '#3a3d45', top: '#565b66' });
        glow.cyl(x, top0 + 0.075, -0.1, 0.1, 0.1, 0.02, 10, '#5aa8ff');
        inner.cyl(x, top0 + 0.1, -0.1, 0.17, 0.23, 0.1, 16, '#c9a24a', 0.85);
        inner.cyl(x, top0 + 0.19, -0.1, 0.24, 0.24, 0.016, 16, '#e0be6a', 1, '#d9b878');
        for (let k = 0; k < 14; k += 1) { const a = k * 2.4; const q = Math.sqrt(k / 14) * 0.18; inner.box(x + Math.cos(a) * q, top0 + 0.215, -0.1 + Math.sin(a) * q, 0.07, 0.03, 0.05, { color: ['#5aa04a', '#f4e8c8', '#7cc05a', '#e8d2b0', '#c8372a'][k % 5]! }); }
        puff(x, 1.2, -0.08, 0.58, 1.1);
      }
    } else if (d.food === 'yakitori') {
      // 長長的炭火爐，一排串燒
      inner.box(0, top0 + 0.07, -0.13, 2.7, 0.14, 0.24, { color: '#33363e', top: '#23252b' });
      for (let k = 0; k < 34; k += 1) glow.box(-1.27 + k * 0.077, top0 + 0.143, -0.13 + ((k * 7) % 5 - 2) * 0.03, 0.06, 0.012, 0.05, { color: pick(['#ff6a2a', '#d83a1a', '#ff9a3a', '#8a2a1a'], r()) });
      for (let k = 0; k < 19; k += 1) if (k % 7 !== 6) skewer(inner, -1.2 + k * 0.133, top0 + 0.185, -0.1, 0);
      pot(-1.3, -0.6, 0.15, 0.2, '#5a2e1a');
      for (const x of [-0.8, 0.1, 0.9]) puff(x, 1.18, -0.12, 0.5, 1.05);
    } else {
      // 關東煮：一格一格的方鍋
      inner.box(0, top0 + 0.09, -0.12, 2.9, 0.18, 0.34, { color: STEEL.base, top: STEEL.dark });
      for (let k = 0; k < 6; k += 1) {
        const x = -1.2 + k * 0.48;
        inner.box(x, top0 + 0.185, -0.12, 0.42, 0.008, 0.28, { color: '#c08a4c' });
        for (let j = 0; j < 6; j += 1) {
          const [px0, pz] = [x - 0.14 + (j % 3) * 0.14, -0.18 + Math.floor(j / 3) * 0.13];
          if (k % 3 === 0) inner.cyl(px0, top0 + 0.18, pz, 0.052, 0.052, 0.05, 9, '#f6eed8', 1, '#ffffff');
          else if (k % 3 === 1) inner.box(px0, top0 + 0.21, pz, 0.1, 0.045, 0.08, { color: '#c8894e', top: '#dca468' });
          else inner.cyl(px0, top0 + 0.18, pz, 0.045, 0.03, 0.065, 8, j % 2 ? '#f8f2e4' : '#a85a3a', 1, j % 2 ? '#ffffff' : '#c06a48');
        }
      }
      for (const x of [-0.9, 0.1, 1]) puff(x, 1.15, -0.1, 0.58, 1.1);
    }
    // 屋頂後面的排煙管：熱氣飄到霓虹前面
    tint.cyl(1.35, 2.1, -1.5, 0.09, 0.09, 0.72, 9, '#8d95a2', 0.8);
    tint.cyl(1.35, 2.88, -1.5, 0.16, 0.03, 0.1, 9, '#6a717d');
    puff(1.35, 2.86, -1.5, 0.95, 2.4);
    // 客人面前那一碗的熱氣
    if (d.food !== 'onigiri') for (const x of [-0.6, 0.6]) puff(x, 1, 0.16, 0.24, 0.62);
    // ── 輪子、把手、後面的瓦斯桶和塑膠箱 ──
    for (const s of [-1, 1]) {
      put(s * 1.86, 0.27, -0.75, 0, 0, Math.PI / 2);
      tint.cyl(0, -0.04, 0, 0.27, 0.27, 0.08, 16, '#3a2a1e', 1, '#7a5638');
      tint.cyl(0, -0.055, 0, 0.07, 0.07, 0.11, 8, '#c99a62', 1, '#d9b070');
    }
    put();
    for (const x of [-0.7, 0.7]) wood.box(x, 0.62, -2.2, 0.06, 0.06, 0.5, { color: WOOD.dark });
    tint.cyl(-1.35, 0.02, -2.25, 0.15, 0.15, 0.52, 12, '#9aa6b4', 0.8);
    tint.cyl(-1.35, 0.54, -2.25, 0.15, 0.06, 0.08, 12, '#b6c0cc', 1, '#5a626e');
    for (const [y, c] of [[0.15, '#d8a53a'], [0.42, '#c8482f']] as const) { tint.box(1.15, y, -2.28, 0.5, 0.25, 0.36, { color: c, ao: 0.8 }); for (const x of [1, 1.15, 1.3]) tint.box(x, y, -2.465, 0.08, 0.13, 0.01, { color: '#4a2a1e' }); }
    // ── 長板凳 ──
    wood.box(0, YATAI.seat - 0.03, YATAI.bench, 2.5, 0.06, 0.34, { color: WOOD.base, top: '#c89458', along: true });
    for (const x of [-1.02, 1.02]) { for (const z of [-0.11, 0.11]) wood.box(x, 0.22, YATAI.bench + z, 0.07, 0.44, 0.06, { color: WOOD.dark, ao: 0.7 }); wood.box(x, 0.2, YATAI.bench, 0.05, 0.05, 0.22, { color: WOOD.deep }); }
    wood.box(0, 0.36, YATAI.bench, 2.1, 0.05, 0.05, { color: WOOD.deep, along: true });

    // ── 老闆：頭上綁白毛巾 ──
    const [hair, shirt, body, acc] = d.keeper ?? [(n * 3) % 5, 2 + (n % 4), n % 2, 0];
    const person = makePerson(lookColors(hair, shirt, { body, acc }), 61 + n * 3.3);
    keep(person);
    const band = new Geo();
    for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2; band.at(Math.sin(a) * 0.29, 1.13, Math.cos(a) * 0.278, a); band.box(0, 0, 0, 0.125, 0.062, 0.02, { color: i % 4 === 3 ? '#dfe8f2' : '#ffffff' }); }
    band.at(0.1, 1.14, -0.32, 0.4); band.box(0, 0, 0, 0.12, 0.06, 0.05, { color: '#ffffff' });
    band.at(-0.02, 1.1, -0.33, -0.3); band.box(0, 0, 0, 0.05, 0.12, 0.04, { color: '#eef2f8' });
    // 圍裙
    band.at(0, 0.5, 0.148, 0); band.box(0, 0, 0, 0.22, 0.24, 0.012, { color: '#2f3f5e' });
    const cloth = new Mesh(keep(band.build()), keep(new MeshLambertMaterial({ vertexColors: true, emissive: '#5a5046', emissiveIntensity: 0.35 })));
    person.group.add(cloth);
    scene.add(person.group);
    keepers.push({ person, at: world(0, 0.12, -1), heading: Math.PI - d.ry });

    const g = world(0, 1.72, -0.15);
    lamps.push({ x: g.x, y: g.y, z: g.z, r: 0.85 });
    for (const x of [-1.25, -0.42, 0.42, 1.25]) { const q = world(x, 0, -0.35); solid.push({ x: q.x, z: q.z, r: 0.78 }); }
    for (const x of [-0.95, -0.32, 0.32, 0.95]) { const q = world(x, 0, YATAI.bench); solid.push({ x: q.x, z: q.z, r: 0.42 }); }
  });

  // ═══ 材質 ═══
  const warm = { value: new Color(0, 0, 0) };
  const dim = { value: new Color(0, 0, 0) };
  const map = keep(atlas(defs));
  const glowMat = keep(new MeshBasicMaterial({ vertexColors: true }));
  const signMat = keep(new MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.5 }));
  const norenMat = lambert(map, { side: DoubleSide, emissive: new Color('#ffffff'), emissiveMap: map });
  norenMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `attribute float aSway;\nuniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float q = position.x + position.z;
      transformed += normal * (sin(uTime * 1.5 + q * 1.1) * .07 + sin(uTime * 2.7 + q * 5.) * .025) * aSway;`);
  };
  norenMat.customProgramCacheKey = () => 'yatai-noren';
  const plasticMat = keep(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide }));
  const mesh = (g: Geo, m: Parameters<typeof add>[1], cast = true, receive = true) => { const x = add(g.build(), m, cast, receive); o.mirror?.(x); return x; };
  mesh(wood, lit(building(woodTexture()), dim));
  mesh(woodIn, lit(building(woodTexture()), warm));
  mesh(tint, lit(building(null), dim));
  mesh(inner, lit(building(null), warm), false);
  mesh(glow, glowMat, false, false);
  mesh(sign, signMat, false, false);
  const ng = noren.build();
  ng.setAttribute('aSway', new Float32BufferAttribute(sway, 1));
  const nm = add(ng, norenMat, false);
  nm.userData.ghost = true;
  o.mirror?.(nm);
  add(plastic.build(), plasticMat, false, false).userData.ghost = true;
  const mist = steam(kit, spots, mobile ? 4 : 8, o.steamNear ?? 26);
  mist.material.opacity = 0.34;

  let last = 0;
  return {
    lamps,
    // 坐在第幾座、左邊（-1）或右邊（1）的客人：位置、臉的方向
    seat(i: number, side: -1 | 1) {
      const d = defs[i]!;
      const [s, c] = [Math.sin(d.ry), Math.cos(d.ry)];
      const [x, z] = [side * 0.6, YATAI.bench - 0.03];
      return { x: d.x + x * c + z * s, y: d.y + YATAI.seat, z: d.z - x * s + z * c, face: d.ry + Math.PI };
    },
    // 站在攤子前面買東西的地方
    front(i: number, out = 1.4) { const d = defs[i]!; return { x: d.x + Math.sin(d.ry) * out, z: d.z + Math.cos(d.ry) * out }; },
    setNight(v: boolean) {
      warm.value.set(v ? '#ff9e52' : '#ffd9a8').multiplyScalar(v ? 0.52 : 0.16);
      dim.value.set(v ? '#ff9248' : '#000000').multiplyScalar(v ? 0.15 : 0);
      if (v) glowMat.color.setRGB(1.55, 1.4, 1.25); else glowMat.color.set('#f4ece4');
      if (v) signMat.color.setRGB(1.05, 0.88, 0.66); else signMat.color.set('#f2ece0');
      norenMat.emissive.set(v ? '#ffc890' : '#ffffff');
      norenMat.emissiveIntensity = v ? 0.72 : 0.08;
      plasticMat.opacity = v ? 0.13 : 0.2;
      mist.material.color.set(v ? '#ffd9b4' : '#ffffff');
      mist.material.opacity = v ? 0.56 : 0.6;
    },
    update(t: number, me: { x: number; z: number }, camera: PerspectiveCamera) {
      const dt = last ? Math.min(0.05, t - last) : 0;
      last = t;
      keepers.forEach((k, i) => {
        // 老闆在鍋子之間左右慢慢移動
        const x = Math.sin(t * 0.32 + i * 1.7) * 0.16;
        const d = defs[i]!;
        k.person.update(k.at.x + x * Math.cos(d.ry), k.at.y, k.at.z - x * Math.sin(d.ry), k.heading, false, 0, t, dt);
      });
      mist.update(t, me, camera);
    },
  };
}

// 飯糰：三角形，下面包海苔，上面一點紅的
function rice(g: Geo, x: number, y: number, z: number, s: number): void {
  const [h, d] = [s * 0.92, s * 0.42];
  const tri: V3[] = [[x - s / 2, y, z], [x + s / 2, y, z], [x, y + h, z]];
  const at = (p: V3, dz: number): V3 => [p[0], p[1], p[2] + dz];
  const [a, b, c] = [tri[0]!, tri[1]!, tri[2]!];
  g.quad([at(a, d / 2), at(b, d / 2), at(c, d / 2), at(c, d / 2)], UV1, ['#fffdf6'], [1]);
  g.quad([at(b, -d / 2), at(a, -d / 2), at(c, -d / 2), at(c, -d / 2)], UV1, ['#fffdf6'], [0.9]);
  g.quad([at(b, d / 2), at(b, -d / 2), at(c, -d / 2), at(c, d / 2)], UV1, ['#fffdf6'], [0.96]);
  g.quad([at(a, -d / 2), at(a, d / 2), at(c, d / 2), at(c, -d / 2)], UV1, ['#fffdf6'], [0.92]);
  g.box(x, y + h * 0.16, z, s * 0.5, h * 0.32, d * 1.08, { color: '#22302a' });
  g.box(x, y + h * 0.8, z, s * 0.2, h * 0.16, d * 1.06, { color: '#e8584a' });
}
// 串燒：竹籤、三塊肉。turn 0 是籤子往客人那邊伸
function skewer(g: Geo, x: number, y: number, z: number, turn: number): void {
  const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
  g.box(x + dx * 0.05, y, z + dz * 0.05, turn ? 0.27 : 0.01, 0.01, turn ? 0.01 : 0.27, { color: '#e0bc84' });
  for (let k = 0; k < 3; k += 1) g.box(x + dx * (k * 0.055 - 0.07), y, z + dz * (k * 0.055 - 0.07), 0.046, 0.04, 0.046, { color: k === 1 ? '#7fae4a' : '#a0562e', top: k === 1 ? '#9cc860' : '#c87a44' });
}
