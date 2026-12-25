// 太魯閣自己的造型：兩邊的大理石岩壁（隧道口、燕子洞、長春祠的岩棚）、藍綠色的立霧溪、白色大石頭、長春瀑布、長春祠、紅色鋼橋、燕子口的矮護欄、觀景台、燕子。
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Matrix4, Vector3, type Material, type MeshLambertMaterial, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, tuft, type Plants } from '../build';
import type { Kit } from '../engine';
import { Geo } from '../geo';
import { boreEdge, inBore, type Bore, type Rock, type RockLight, type Sheet } from '../marble';
import { noise, smooth } from '../path';
import { cutout, paint, pick, tile } from '../textures';
import {
  BACK_BORE, BACK_U, BORE, DECK_HALF, DECK_U, LEDGE_W, LENGTH, SHRINE, SPUR_IN, SPUR_OUT, S_BACK, S_DECK, S_IN, S_OUT, TOP_Y, VIEW_U, WATER_Y, cover, farWall, frameAt, gorge, headingAt, heightAt, innerAt, nearWall, nearest, nose, toWorld, type Wall,
} from './tarokoPath';

type V3 = [number, number, number];

export const RED = '#c23a2c';
const STONE = '#dedad0';
const WOOD = '#a9774c';
const POST = '#6a4830';

// ── 貼圖 ──
export const asphaltTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#8d9096', 0, 0, 64, 64);
  for (let i = 0; i < 1100; i += 1) px(c, pick(['#7d8086', '#9a9da2', '#85888e', '#a6a8ab', '#747880'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 3; i += 1) { let [x, y] = [r() * 64, r() * 64]; for (let k = 0; k < 22; k += 1) { px(c, '#666a70', Math.floor(x + 64) % 64, Math.floor(y + 64) % 64); x += r() * 2 - 0.7; y += r() * 1.6; } }
}, 41));
// 步道的大理石石板：一塊一塊錯開
export const slabTexture = (): Texture => tile(paint(128, 128, (c, r) => {
  px(c, '#9b978e', 0, 0, 128, 128);
  for (let row = 0; row < 4; row += 1) for (let k = -1; k < 3; k += 1) {
    const [x, y] = [k * 48 + (row % 2) * 24 + 1, row * 32 + 1];
    px(c, pick(['#d6d2c8', '#cbc8c0', '#dedad0', '#c6c1b6'], r()), x, y, 46, 30);
    px(c, '#ece9e0', x, y, 46, 1);
    for (let i = 0; i < 90; i += 1) px(c, pick(['#c2beb4', '#e6e3da', '#b6b2a8', '#d2cbbb'], r()), Math.max(0, x + Math.floor(r() * 44)), y + Math.floor(r() * 29), 1 + Math.floor(r() * 3), 1);
    let v = y + 4 + r() * 18;
    for (let i = 0; i < 44; i += 1) { if (x + i >= 0) px(c, 'rgba(110,112,116,0.55)', x + i, Math.floor(v), 1, 1); v += (r() - 0.45) * 1.3; }
  }
}, 43));
// 漆：鋼橋的鉚釘、掉漆
export const steelTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  px(c, '#efeae6', 0, 0, 32, 32);
  for (let i = 0; i < 70; i += 1) px(c, pick(['#e0d8d2', '#fbf8f5', '#d6cbc4'], r()), Math.floor(r() * 32), Math.floor(r() * 32), 1, 1 + Math.floor(r() * 3));
  for (let y = 4; y < 32; y += 8) for (const x of [3, 27]) { px(c, '#b9aaa2', x, y, 2, 2); px(c, '#ffffff', x, y, 1, 1); }
}, 45));
// 綠色琉璃瓦：一條條直的瓦壟
export const tileTexture = (): Texture => tile(paint(32, 32, (c, r) => {
  for (let x = 0; x < 32; x += 8) {
    px(c, '#2f6a50', x, 0, 8, 32); px(c, '#5fa882', x + 2, 0, 3, 32); px(c, '#8acba4', x + 3, 0, 1, 32); px(c, '#1f4a3a', x + 7, 0, 1, 32);
    for (let y = 0; y < 32; y += 8) { px(c, '#234f3e', x, y + (x % 16 ? 4 : 0), 8, 1); if (r() < 0.4) px(c, '#74b892', x + 2, y + 2, 3, 4); }
  }
}, 46));
// 字：長春祠的匾、步道的牌子、安全帽箱、隧道上的牌子
const SIGNS = { shrine: [0, 0, 128, 44], swallow: [0, 48, 128, 44], view: [0, 96, 128, 44], helmet: [0, 144, 128, 44], river: [0, 192, 40, 128], gorge: [44, 192, 84, 44] } as const;
export type SignName = keyof typeof SIGNS;
const [SW, SH] = [128, 320];
export const signTexture = (): Texture => cutout(paint(SW, SH, (c) => {
  const word = (t: string, x: number, y: number, size: number, color: string) => {
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${size}px "Noto Serif TC", "Songti TC", serif`; c.fillText(t, x, y);
  };
  px(c, '#c9983a', 0, 0, 128, 44); px(c, '#1c1a1c', 4, 4, 120, 36); word('長春祠', 64, 23, 32, '#f6cc58');
  for (const [y, t] of [[48, '燕子口'], [96, '長春祠']] as const) { px(c, '#4e3320', 0, y, 128, 44); px(c, '#7a5232', 3, y + 3, 122, 38); px(c, '#8e633e', 3, y + 3, 122, 3); word(t, 64, y + 24, 32, '#fbf4e2'); }
  px(c, '#f4efe2', 0, 144, 128, 44); px(c, '#2f6a5a', 3, 147, 122, 38); word('安全帽', 64, 167, 31, '#fdf8ea');
  px(c, '#e9e5da', 0, 192, 40, 128); px(c, '#cfcabd', 3, 195, 34, 122); ['立', '霧', '溪'].forEach((t, i) => word(t, 20, 218 + i * 38, 30, '#a5281e'));
  px(c, '#f4efe2', 44, 192, 84, 44); px(c, '#2f5a46', 47, 195, 78, 38); word('太魯閣', 86, 215, 24, '#fdf8ea');
}, 6));
export function sign(g: Geo, name: SignName, x: number, y: number, z: number, w: number): void {
  const [sx, sy, sw, sh] = SIGNS[name];
  const h = (w * sh) / sw;
  const [u0, u1, v0, v1] = [sx / SW, (sx + sw) / SW, 1 - (sy + sh) / SH, 1 - sy / SH];
  g.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ['#ffffff'], [1]);
}

// 晚上被燈照亮的東西（祠、橋頭）：把暖光加上去，遠遠的也看得到
export function lit<T extends MeshLambertMaterial>(m: T, glow: { value: Color }, key: string): T {
  const prev = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uLitC = glow;
    sh.fragmentShader = `uniform vec3 uLitC;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLitC;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `lit-${key}`;
  return m;
}

// ── 燈的位置：隧道頂、走廊的岩壁上、觀景台的柱子、長春祠 ──
export interface Bulb { x: number; y: number; z: number; ry: number; r: number; where: 'tunnel' | 'wall' | 'deck' | 'back' }
export const BULBS: Bulb[] = [];
{
  const add = (s: number, lat: number, y: number, r: number, where: Bulb['where']) => { const q = toWorld(s, lat); const f = frameAt(s); BULBS.push({ x: q.x, y: heightAt(s) + y, z: q.z, ry: Math.atan2(-f.tx, -f.tz), r, where }); };
  for (let k = 0; k < 4; k += 1) add(S_IN + 0.6 + ((S_OUT - S_IN - 1.4) * k) / 3, k % 2 ? 1.2 : -1.2, 3.75, 1.25, 'tunnel');
  for (let s = S_OUT + 4.5; s < S_DECK - 3; s += 7.2) add(s, -(innerAt(SPUR_OUT + ((s - S_OUT) / (S_DECK - S_OUT)) * (DECK_U - SPUR_OUT)) - 0.5), 2.95, 0.95, 'wall');
  for (const [s, l] of [[S_DECK + 3, -DECK_HALF + 0.12], [S_DECK + 3, DECK_HALF - 0.12], [LENGTH + 1.2, -DECK_HALF + 0.12], [LENGTH + 1.2, DECK_HALF - 0.12]] as const) add(s, l, 1.45, 0.8, 'deck');
  for (let k = 0; k < 2; k += 1) add(S_BACK - 1 - k * 5, k ? 1.2 : -1.2, 3.75, 1.2, 'back');
}
const shrineAt = (x: number, y: number, z: number): V3 => { const q = gorge(SHRINE.u - x, SHRINE.w + 3.2 - z); return [q.x, SHRINE.y + y, q.z]; };
const WARM = '#ffa850';
export const LIGHTS: RockLight[] = [
  ...BULBS.filter((b) => b.where !== 'tunnel').map((b): RockLight => ({ x: b.x, y: b.y, z: b.z, r: b.where === 'back' ? 9 : 7, color: WARM, k: b.where === 'back' ? 3 : 1.7 })),
  ...[S_IN - 1.6, S_OUT + 1.4].map((s): RockLight => { const q = toWorld(s, 0); return { x: q.x, y: 2.4, z: q.z, r: 8.5, color: '#ff9a3c', k: 2.1 }; }),
  ...([[-7, 2.4, 1.6], [-3, 3, 2.6], [3, 3, 2.6], [7, 2.4, 1.6], [-4.4, 6.4, 0.4], [4.4, 6.4, 0.4], [0, 9, 0.6]] as const).map((p): RockLight => { const [x, y, z] = shrineAt(p[0], p[1], p[2]); return { x, y, z, r: 9.5, color: '#ffb25e', k: 2.6 }; }),
  ...([[2, -3, 6], [4, -6, 7]] as const).map((p): RockLight => { const [x, y, z] = shrineAt(p[0], p[1], p[2]); return { x, y, z, r: 9, color: '#bfd8ff', k: 0.9 }; }),
];

// ── 燕子洞（壺穴）：順著層理一排一排的圓洞 ──
interface Hole { u: number; y: number; r: number; d: number }
export const HOLES: Hole[] = [];
const NICHES: Hole[] = [];
{
  const r = seeded(204);
  for (let row = 0; row < 7; row += 1) {
    const y0 = -3.2 + row * 2.35;
    for (let u = 35 + r() * 3; u < 60; u += 1.7 + r() * 4.2) {
      const size = 0.42 + r() ** 2 * 0.75;
      HOLES.push({ u, y: y0 + Math.sin(u * 0.21) * 0.9 + (r() - 0.5) * 0.9, r: size, d: 0.7 + size * 1.1 });
    }
  }
  for (const [u, y, s] of [[42.4, 1.9, 0.5], [44.9, 2.7, 0.36], [47.6, 1.2, 0.42], [51.4, 2.1, 0.55], [54.6, 2.9, 0.4], [55.2, 1.5, 0.5], [35.2, 1.7, 0.45], [61.7, 1.8, 0.5]] as const) NICHES.push({ u, y, r: s, d: 0.75 });
}
const holeAt = (list: readonly Hole[], u: number, y: number) => {
  let [m, d] = [0, 0];
  for (const h of list) {
    if (Math.abs(h.u - u) > 2 || Math.abs(h.y - y) > 2) continue;
    const k = 1 - smooth(0.62, 1.12, Math.hypot((u - h.u) / 1.2, y - h.y) / h.r);
    if (k > m) { m = k; d = h.d; }
  }
  return [m, d] as const;
};

// ── 岩壁 ──
const COLUMNS = (() => {
  const out: number[] = [];
  const step = (u: number) => {
    if ([BACK_U, SPUR_IN - 0.1, SPUR_OUT, SHRINE.u - SHRINE.half - 0.2, SHRINE.u + SHRINE.half + 0.2].some((v) => Math.abs(u - v) < 0.85)) return 0.11;
    if (u > -22 && u < 90) return u > 33 && u < 64 ? 0.38 : 0.5;
    return 0.6 + Math.min(1.4, Math.max(-22 - u, u - 90) * 0.04);
  };
  for (let u = -82; u < 172; u += step(u)) out.push(u);
  return out;
})();
const ROWS: ['low' | 'floor' | 'inn' | 'ceil' | 'up' | 'cap', number][] = [];
for (const [k, n] of [['low', 23], ['floor', 7], ['inn', 13], ['ceil', 7], ['up', 52], ['cap', 3]] as const) for (let i = 0; i < n; i += 1) ROWS.push([k, k === 'cap' ? (i + 1) / 3 : i / n]);

export function cliffs(rock: Rock): { near: Sheet; far: Sheet; rows: typeof ROWS } {
  const build = (side: 1 | -1, wall: (u: number) => Wall, other: (u: number) => Wall) => {
    const walls = COLUMNS.map((u) => ({ u, w: wall(u), o: other(u), h: TOP_Y * (1 + noise(u * 0.055, side * 7) * 0.09) }));
    const near = side < 0;
    return rock.sheet(COLUMNS.length - 1, ROWS.length - 1, (i, j) => {
      const { u, w: W, o, h } = walls[i]!;
      const [kind, t] = ROWS[j]!;
      const shelf = smooth(0.4, 1.8, Math.abs(W.inn - W.low));
      const roof = smooth(0.4, 1.8, Math.abs(W.inn - W.lip));
      const under = W.ceil - 1.1;
      let w = W.low;
      let y: number;
      let amp: number;
      let k: number;
      if (kind === 'low') {
        y = WATER_Y - 1.6 + (W.floor - WATER_Y + 1.6) * t;
        amp = 1 - 0.7 * shelf * smooth(-2.2, -0.3, y - W.floor);
        k = 0.62 + 0.3 * smooth(WATER_Y, W.floor, y);
      } else if (kind === 'floor') { w = W.low + (W.inn - W.low) * t; y = W.floor; amp = 1 - 0.9 * shelf; k = 0.92 - 0.26 * roof * t; }
      else if (kind === 'inn') { w = W.inn; y = W.floor + (under - W.floor) * t; amp = 1 - 0.62 * shelf; k = 0.96 - 0.3 * roof; }
      else if (kind === 'ceil') {
        const a = (t * Math.PI) / 2;
        w = W.inn + (W.lip - W.inn) * (1 - Math.cos(a)) ** 0.8;
        y = under + 1.1 * Math.sin(a);
        amp = 1 - 0.6 * Math.max(roof, shelf * 0.8);
        k = 0.96 - 0.42 * roof;
      } else {
        y = kind === 'cap' ? h : W.ceil + (h - W.ceil) * (0.34 * t + 0.66 * t * t);
        const rise = y - W.ceil;
        const bulge = (noise(u * 0.085 + side * 40, y * 0.075) * 2.7 + noise(u * 0.21, y * 0.16 + side * 9) * 1.1) * smooth(2, 12, rise);
        w = W.lip + (W.top - W.lip) * smooth(-4, 50, y) - side * bulge;
        // 兩邊不會碰在一起
        const ns = nose(u);
        const mid = (W.top + o.top) / 2 + (-3.6 - (W.top + o.top) / 2) * ns;
        if (near) w += (-5.5 - w) * ns * smooth(5, 13, y);
        w = near ? Math.min(mid - 1.7, w) : Math.max(mid + 1.7, w);
        amp = 1 - 0.55 * Math.max(roof, shelf) * (1 - smooth(0.4, 5, rise));
        k = 0.9 + 0.12 * smooth(0, 40, y);
        if (kind === 'cap') { w += side * [2.5, 9, 24][Math.round(t * 3) - 1]!; y += [1, 3, 6][Math.round(t * 3) - 1]!; amp = 0.5; }
      }
      // 對岸凸過來的鼻子：從水面上面一點開始
      if (!near && kind !== 'cap') w += (-1.7 - w) * nose(u) * smooth(-2, 5, y);
      const [m, d] = holeAt(near ? NICHES : HOLES, u, y - (near ? W.floor : 0));
      if (m > 0 && kind !== 'floor') { w += side * m * d; amp *= 1 - 0.75 * m; k *= 1 - 0.93 * Math.min(1, m * 1.25); }
      // 祠的平台下面平一點，石牆才不會被岩石吃掉
      if (!near && y > -6 && y < 2) amp *= 1 - 0.8 * smooth(SHRINE.half + 2, SHRINE.half - 1, Math.abs(u - SHRINE.u));
      const wet = 0.62 + 0.38 * smooth(WATER_Y + 0.35, WATER_Y + 1.1, y + noise(u * 0.7, 2) * 0.25);
      const teal = 1 - smooth(WATER_Y, WATER_Y + 6, y);
      const q = gorge(u, w);
      const c = k * wet * 0.98;
      return { p: [q.x, y, q.z], uv: [u + 0.8 * w, y + 0.8 * w], amp, moss: shelf > 0.5 && y < W.floor + 1.6 && y > W.floor - 0.5 ? 0.15 : 1, tint: [c * (1.02 - 0.08 * teal), c * (1.01 + 0.01 * teal), c * (0.985 + 0.02 * teal)] };
    }, {
      flip: !near,
      green: 0.95,
      // 隧道口
      skip: (x, y, z) => {
        const n = nearest(x, z);
        const b = near ? BORE : BACK_BORE;
        const room = near ? (n.s > b.from - 1 && n.s < b.to + 1) : (n.s > b.from && n.s < b.to + 2);
        return room && y > heightAt(n.s) - 0.4 && inBore(b, n.lat, y - heightAt(n.s), 0.28);
      },
    });
  };
  return { near: build(-1, nearWall, farWall), far: build(1, farWall, nearWall), rows: ROWS };
}

// 洞口的一圈：in 是水泥洞門（中橫公路）、rock 是沒修過的岩石
export function mouth(rock: Rock, b: Bore, s: number, dir: 1 | -1, o: { deep: number; wide: number; tint: readonly [number, number, number]; amp: number }): void {
  const m = 30;
  const ring = [[0.02, 0], [0.02, 1], [o.wide, 1], [o.wide, 0.35], [o.wide * 0.96, -0.2]] as const;
  // 內緣 → 正面 → 外緣
  rock.sheet(ring.length * 3 - 3, m, (i, j) => {
    const f = i / 3;
    const [a, k] = [Math.min(ring.length - 2, Math.floor(f)), f - Math.min(ring.length - 2, Math.floor(f))];
    const [p, q] = [ring[a]!, ring[a + 1]!];
    const off = p[0] + (q[0] - p[0]) * k;
    const e = boreEdge(b, j / m);
    const at = s - dir * o.deep * (p[1] + (q[1] - p[1]) * k);
    const w = toWorld(at, e.lat + e.nl * off);
    const y = heightAt(at) - 0.12 + e.y + e.ny * off;
    const shade = 0.72 + 0.28 * smooth(0, 1.6, y);
    return { p: [w.x, y, w.z], uv: [off * 1.2 + at, e.run], amp: o.amp * (i > 0 && i < 12 ? 1 : 0), tint: [o.tint[0] * shade, o.tint[1] * shade, o.tint[2] * shade] };
  }, { flip: dir > 0 });
}

// ── 溪裡的大石頭 ──
interface Stone { u: number; w: number; r: number; h: number; turn: number }
export const STONES: Stone[] = [];
{
  const r = seeded(77);
  const push = (u: number, w: number, size: number, h = 0.75) => STONES.push({ u, w, r: size, h: size * (h + r() * 0.25), turn: r() * 6 });
  // 自己挑位置的：橋下、走廊下面、祠前面的深潭
  for (const [u, w, s] of [[-7, 1.5, 1.5], [-1, -3.4, 1.2], [3, 3.2, 2], [6.5, -1.2, 1.1], [11, 2.6, 1.7], [15, -0.6, 1], [20.5, 2.8, 1.5], [26, -1.4, 1.1], [31, 2.6, 1.8], [36, -4, 1.6], [38.5, 0.4, 1.2], [42, -5.4, 1.4], [44.5, 1.6, 1.8], [48.5, -3, 1.5], [52, 0.8, 1.2], [55.5, -5, 1.7], [58, 1.4, 1.5], [61.5, -2.6, 1.3], [64, 5.4, 2.1], [67.6, 11.4, 1.7], [81.5, 12.4, 2], [84, 5.6, 1.6], [86, -3, 2.2], [90, 3, 1.8], [79, -6.6, 1.5], [71.4, 15.2, 1.3], [77.2, 15.4, 1.5], [68.4, -5, 1.4]] as const) push(u, w, s);
  for (let i = 0; i < 74; i += 1) {
    const u = -40 + r() * 170;
    if (u > 65 && u < 84) continue;
    const [a, b] = [nearWall(u).low, farWall(u).low];
    // 多半靠邊
    const k = r() < 0.72 ? (r() < 0.5 ? r() * 0.18 : 1 - r() * 0.18) : r();
    push(u, a + 0.5 + (b - a - 1) * k, 0.35 + r() ** 2 * 1.5, 0.6);
  }
}
export function stones(rock: Rock): void {
  for (const s of STONES) {
    const q = gorge(s.u, s.w);
    rock.boulder(q.x, WATER_Y - s.h * 0.18, q.z, s.r * 1.12, s.h, s.r * 0.86, s.turn, { fine: s.r > 1 ? 1.35 : 0.8, wet: WATER_Y + 0.12, tint: [1.12, 1.12, 1.1] });
  }
  // 瀑布中間那一段岩石
  for (const [du, w, y, rx, ry, rz] of [[0, 17.9, -6.6, 3.5, 2.05, 1.45], [-4.2, 18.3, -6.4, 1.8, 3.2, 1.3], [4.6, 18.2, -6.6, 1.9, 3.6, 1.4], [3.9, 15.6, -7.7, 1.2, 0.9, 1], [-3.9, 15.4, -7.7, 1, 0.7, 0.9]] as const) {
    const q = gorge(FALL_U + du, w);
    rock.boulder(q.x, y, q.z, rx, ry, rz, -(Math.PI / 2 - headingAt(SHRINE.u)), { fine: 1.6, wet: WATER_Y + 0.6, amp: 0.7 });
  }
}

// ── 溪水的面：每一點記著離石頭多近（浪花）、離岸多近（淺） ──
export function riverSurface(): BufferGeometry {
  const us: number[] = [];
  for (let u = -80; u < 172; u += u > -24 && u < 92 ? 0.5 : 1.4) us.push(u);
  const NW = 34;
  const [pos, flow, idx]: [number[], number[], number[]] = [[], [], []];
  const by = us.map((u) => STONES.filter((s) => u - s.u > -4 && u - s.u < 16));
  us.forEach((u, i) => {
    const [a, b] = [nearWall(u).low - 2.2, farWall(u).low + 2.2];
    for (let k = 0; k <= NW; k += 1) {
      const w = a + ((b - a) * k) / NW;
      const q = gorge(u, w);
      pos.push(q.x, WATER_Y + Math.sin(u * 0.9 + w) * 0.02, q.z);
      let foam = 0;
      for (const s of by[i]!) {
        const [du, dw] = [u - s.u, w - s.w];
        const d = Math.hypot(du / 1.1, dw) / s.r;
        foam = Math.max(foam, (1 - smooth(1, 1.7, d)) * 0.95);
        if (du > 0) foam = Math.max(foam, (1 - smooth(0.5, 1.15, Math.abs(dw) / s.r - du * 0.03)) * (1 - du / (s.r * 7 + 0.6)) * 0.85);
      }
      // 峽谷變窄的地方水比較急；瀑布底下一片白
      const rapid = (0.2 * smooth(-10, 6, u) * (1 - smooth(58, 68, u)) + 0.14 * smooth(84, 92, u)) * (0.6 + 0.8 * noise(u * 0.23, w * 0.4));
      const plunge = 1 - smooth(0.7, 4.6, Math.hypot((u - FALL_U) * 0.75, w - SHRINE.w + 3.6));
      const bank = 1 - smooth(1.9, 4.4, Math.min(w - a, b - w));
      flow.push(u, w, Math.max(foam, plunge) + rapid + bank * 0.12, Math.min(1, bank + rapid));
      if (i && k) { const p = i * (NW + 1) + k; idx.push(p - NW - 2, p - NW - 1, p, p - NW - 2, p, p - 1); }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setAttribute('aFlow', new Float32BufferAttribute(flow, 4));
  g.setIndex(idx);
  return g;
}
const LIB = `float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }`;
export function riverMaterial(kit: Kit, blank: Texture) {
  const f = headingAt(SHRINE.u);
  const at = gorge(SHRINE.u, SHRINE.w + 0.6);
  const u = {
    uTime: kit.time, uDeep: { value: new Color() }, uMilk: { value: new Color() }, uFoam: { value: new Color() }, uSky: { value: new Color() }, uLamp: { value: new Color() }, uLampK: { value: 0 },
    uMP: { value: new Vector3(at.x, WATER_Y, at.z) }, uMN: { value: new Vector3(Math.cos(f), 0, Math.sin(f)) }, uMA: { value: new Vector3(Math.sin(f), 0, -Math.cos(f)) },
  };
  const m = kit.lambert(blank);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute vec4 aFlow;\nvarying vec4 vFlow;\nvarying vec3 vWp;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFlow = aFlow; vWp = position;');
    sh.fragmentShader = `uniform float uTime, uLampK; uniform vec3 uDeep, uMilk, uFoam, uSky, uLamp, uMP, uMN, uMA;\nvarying vec4 vFlow;\nvarying vec3 vWp;\n${LIB}\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        vec2 rf = floor(vFlow.xy * vec2(8.0, 11.0)) / vec2(8.0, 11.0);
        float bend = sin(rf.x * 0.42 + rf.y * 0.3) * 0.5 + sin(rf.x * 0.17) * 0.8;
        float r1 = vn(vec2(rf.x * 0.42 - uTime * 0.7, rf.y * 1.15 + bend));
        float r2 = vn(vec2(rf.x * 1.05 - uTime * 2.1, rf.y * 3.2 + bend * 2.0));
        float r3 = vn(vec2(rf.x * 2.6 - uTime * 3.0, rf.y * 5.5 + bend * 3.0));
        vec3 wc = mix(uDeep, uMilk, clamp(vFlow.w * 0.6 + (r1 - 0.4) * 0.75, 0.0, 1.0));
        wc = mix(wc, uMilk * 1.12, step(0.7, r2) * 0.38);
        float fo = vFlow.z + (r2 - 0.5) * 0.62 + (r3 - 0.5) * 0.42;
        wc = mix(wc, uFoam * vec3(0.72, 0.93, 0.92), step(0.6, fo) * 0.7);
        wc = mix(wc, uFoam, step(0.8, fo));
        diffuseColor.rgb = wc;`)
      .replace('#include <opaque_fragment>', `{
          vec3 vv = normalize(vWp - cameraPosition);
          vec3 wob = vec3(r1 - 0.5, 0.0, r2 - 0.5) * 0.16;
          vec3 rr = reflect(vv, normalize(vec3(0.0, 1.0, 0.0) + wob));
          float calm = 1.0 - step(0.6, fo);
          float fres = 0.1 + 0.9 * pow(1.0 - max(0.0, -vv.y), 4.0);
          outgoingLight = mix(outgoingLight, uSky * (0.55 + 0.9 * smoothstep(0.35, 0.8, r1)), fres * 0.62 * calm);
          float dn = dot(rr, uMN); float dd = dot(uMP - vWp, uMN);
          if (dn > 0.02 && dd > 0.0) {
            vec3 hh = vWp + rr * (dd / dn); float ma = abs(dot(hh - uMP, uMA)); float hy = hh.y;
            float body = smoothstep(5.4, 4.6, ma) * smoothstep(1.6, 2.0, hy) * smoothstep(9.2, 8.6, hy);
            vec3 pc = mix(vec3(0.62, 0.2, 0.15), vec3(0.16, 0.42, 0.32), step(5.0, hy));
            outgoingLight = mix(outgoingLight, pc * uSky, body * 0.42 * calm * (1.0 - uLampK));
            float halo = exp(-pow(ma / 5.2, 2.0)) * exp(-pow((hy - 4.4) / 3.4, 2.0));
            outgoingLight += uLamp * uLampK * (halo * (0.45 + 0.9 * step(0.45, r2)) + body * 0.35) * (0.35 + 0.65 * calm);
          }
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'taroko-river';
  return { material: m, u };
}

// ── 瀑布：一條條往下掉的白色水線 ──
export const FALL_X = 3.3;
export const FALL_U = VIEW_U - FALL_X;
interface Fall { line: readonly (readonly [number, number, number])[]; u: number }
// 長春瀑布：從祠底下的拱洞出來，分兩段；旁邊兩條細細的。[離祠的平台多遠、y、半寬]
const FALLS: Fall[] = [
  { u: FALL_U, line: [[0.8, -1.1, 1.35], [-0.7, -1.2, 1.4], [-1.35, -1.7, 1.5], [-1.6, -2.7, 1.65], [-1.75, -4, 1.85], [-2.2, -4.35, 2.4], [-2.85, -4.7, 2.7], [-3.2, -5.6, 2.95], [-3.4, -6.7, 3.15], [-3.5, -7.7, 3.3]] },
  { u: FALL_U - 4.4, line: [[-0.6, -2.4, 0.3], [-1.4, -2.8, 0.35], [-1.8, -5, 0.5], [-2, -7.7, 0.7]] },
  { u: FALL_U + 4.6, line: [[-0.6, -1.9, 0.35], [-1.4, -2.3, 0.4], [-1.8, -5, 0.55], [-2, -7.7, 0.75]] },
];
export function waterfall(): BufferGeometry {
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  for (const f of FALLS) {
    const N = 10;
    let run = 0;
    const base = pos.length / 3;
    f.line.forEach(([w, y, half], i) => {
      const prev = f.line[i - 1];
      if (prev) run += Math.hypot(w - prev[0], y - prev[1]);
      for (let k = 0; k <= N; k += 1) {
        const a = (k / N) * 2 - 1;
        const q = gorge(f.u - a * half, SHRINE.w + w - (1 - a * a) * 0.35 * Math.min(1, half));
        pos.push(q.x, y, q.z);
        uv.push(a * half, run);
        if (i && k) { const p = base + i * (N + 1) + k; idx.push(p - N - 2, p - 1, p, p - N - 2, p, p - N - 1); }
      }
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function fallMaterial(kit: Kit, blank: Texture) {
  const u = { uTime: kit.time, uLift: { value: new Color() }, uShade: { value: new Color('#8fc4cc') } };
  const m = kit.lambert(blank, { side: DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `varying vec2 vF;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = uv;');
    sh.fragmentShader = `uniform float uTime; uniform vec3 uLift, uShade;\nvarying vec2 vF;\n${LIB}\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `
        float fx = floor(vF.x * 13.0); float fy = floor(vF.y * 9.0) / 9.0;
        float sp = 5.2 + h21(vec2(fx, 3.0)) * 2.4;
        float fa = vn(vec2(fx * 0.37, fy * 0.7 - uTime * sp * 0.7)); float fb = vn(vec2(fx * 1.7, fy * 1.6 - uTime * sp * 1.6));
        float th = fa * 0.62 + fb * 0.38;
        if (th < 0.2 + 0.14 * step(h21(vec2(fx, 9.0)), 0.3)) discard;
        diffuseColor.rgb = mix(uShade, vec3(0.86, 0.94, 0.95), smoothstep(0.28, 0.58, th));`)
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uLift;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'taroko-fall';
  return { material: m, u };
}

// ── 造型收集成幾塊網格 ──
export class Parts {
  steel = new Geo(1);
  stone = new Geo(0.62);
  road = new Geo(0.5);
  slab = new Geo(0.36);
  wood = new Geo(0.7);
  paint = new Geo();
  roof = new Geo(0.62);
  sign = new Geo();
  bulb = new Geo();
  // 長春祠（晚上打燈）
  hall = new Geo(0.62);
  glass = new Geo();
  all(): Geo[] { return [this.steel, this.stone, this.road, this.slab, this.wood, this.paint, this.roof, this.sign, this.bulb, this.hall, this.glass]; }
  at(x: number, y: number, z: number, ry: number): void { for (const g of this.all()) g.at(x, y, z, ry); }
  // 站到路上，+z 朝起點、+x 是路的右邊；turn 再轉（π/2＝面向右邊）
  on(s: number, lat: number, turn = 0, y?: number): void { const q = toWorld(s, lat); const f = frameAt(s); this.at(q.x, y ?? heightAt(s), q.z, Math.atan2(-f.tx, -f.tz) + turn); }
}
// 沿著路鋪一條帶子（世界座標）
function strip(g: Geo, s0: number, s1: number, l0: (s: number) => number, l1: (s: number) => number, up: number, color: string, k: number, shade: (s: number) => number = () => 1): void {
  const n = Math.ceil((s1 - s0) / 0.8);
  const m = 4;
  const p = (s: number, t: number): V3 => { const q = toWorld(s, l0(s) + (l1(s) - l0(s)) * t); return [q.x, heightAt(s) + up, q.z]; };
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    for (let j = 0; j < m; j += 1) {
      const [t0, t1] = [j / m, (j + 1) / m];
      const u = (s: number, t: number): [number, number] => [(l0(s) + (l1(s) - l0(s)) * t) * k, s * k];
      g.quad([p(a, t0), p(a, t1), p(b, t1), p(b, t0)], [u(a, t0), u(a, t1), u(b, t1), u(b, t0)], [color], [shade(a), shade(a), shade(b), shade(b)], [0, 1, 0], true);
    }
  }
}
// 兩點之間的一根桿子
function rod(g: Geo, a: V3, b: V3, t: number, color: string, h = t): void {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(dx, dy, dz);
  g.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(dx, dz), -Math.asin(dy / len));
  g.box(0, 0, 0, t, h, len, { color, along: true, ao: 0.86 });
}
const on = (s: number, lat: number, up: number): V3 => { const q = toWorld(s, lat); return [q.x, heightAt(s) + up, q.z]; };

// ── 紅色鋼橋：兩邊的桁架、橋面、底下的鋼拱 ──
const CHORD = 2.5;
const [B0, B1] = [S_BACK + 1.6, S_IN - 5.4];
export function bridge(t: Parts): void {
  const dark = '#96271e';
  strip(t.road, S_BACK - 14, S_OUT + 1.4, () => -2.32, () => 2.32, 0, '#cfccc6', 0.5, (s) => (s > BORE.from && s < BORE.to ? 0.34 + 0.5 * Math.max(Math.exp(-(s - BORE.from) * 0.5), Math.exp((s - BORE.to) * 0.5)) : s < S_BACK ? 0.4 : 1));
  for (const l of [-0.13, 0.05]) strip(t.paint, S_BACK, S_OUT, () => l, () => l + 0.08, 0.012, '#d8a93a', 1, (s) => (s > BORE.from && s < BORE.to ? 0.45 : 0.9));
  // 隧道裡路面兩邊的地
  for (const [a, b] of [[S_BACK - 13.6, S_BACK + 1], [BORE.from - 0.4, S_OUT + 1.6]] as const) strip(t.stone, a, b, () => -3.1, () => 3.1, -0.03, '#8f8a80', 0.6, (s) => 0.3 + 0.5 * (s > 0 ? Math.max(Math.exp(-(s - BORE.from) * 0.5), Math.exp((s - BORE.to) * 0.5)) : 0));
  // 橋面的厚度、底下的縱梁
  const mid = (B0 + B1) / 2;
  const L = B1 - B0;
  t.on(mid, 0);
  t.stone.box(0, -0.2, 0, 5.1, 0.34, L, { color: '#a7a49c', ao: 0.7 });
  for (const x of [-2.45, -0.8, 0.8, 2.45]) t.steel.box(x, -0.7, 0, 0.16, 0.72, L, { color: x === 2.45 || x === -2.45 ? RED : dark, along: true, ao: 0.7 });
  for (const x of [-1, 1]) {
    // 路緣石、欄杆的矮桿、上弦
    t.stone.box(x * 2.36, 0.09, 0, 0.24, 0.2, L, { color: '#ded9cd', ao: 0.8 });
    t.steel.box(x * 2.52, 0.12, 0, 0.2, 0.24, L, { color: RED, along: true });
    t.steel.box(x * 2.52, CHORD, 0, 0.18, 0.18, L - 3.6, { color: RED, along: true, top: '#dc5140' });
    for (const y of [0.62, 1.04]) t.steel.box(x * 2.42, y, 0, 0.045, 0.05, L - 0.8, { color: '#f0ebe2', along: true });
  }
  const bays = 10;
  const at = (k: number) => B0 + 1.8 + ((L - 3.6) * k) / bays;
  for (const lat of [-2.52, 2.52]) {
    for (let k = 0; k <= bays; k += 1) {
      rod(t.steel, on(at(k), lat, 0.1), on(at(k), lat, CHORD), 0.12, RED);
      if (k < bays) rod(t.steel, on(at(k), lat, k < bays / 2 ? CHORD : 0.15), on(at(k + 1), lat, k < bays / 2 ? 0.15 : CHORD), 0.075, '#d2473a');
    }
    rod(t.steel, on(B0, lat, 0.15), on(at(0), lat, CHORD), 0.2, RED);
    rod(t.steel, on(B1, lat, 0.15), on(at(bays), lat, CHORD), 0.2, RED);
  }
  // 橋下的鋼拱：從兩岸的岩壁撐起來
  const arch = (k: number) => -6.6 + 5.4 * (1 - (2 * k - 1) ** 2);
  const N = 18;
  for (const lat of [-1.9, 1.9]) for (let i = 0; i < N; i += 1) {
    const [a, b] = [B0 + (L * i) / N, B0 + (L * (i + 1)) / N];
    rod(t.steel, on(a, lat, arch(i / N)), on(b, lat, arch((i + 1) / N)), 0.3, RED, 0.5);
    if (i) rod(t.steel, on(a, lat, arch(i / N)), on(a, lat, -1), 0.13, RED);
    if (i % 2 && lat < 0) rod(t.steel, on(a, -1.9, arch(i / N)), on(a, 1.9, arch(i / N)), 0.12, dark);
  }
  // 後面那個隧道很深，看不到底
  t.on(S_BACK - 13.6, 0);
  t.paint.box(0, 2.2, 0, 7, 5.5, 0.2, { color: '#0c0a09' });
  // 橋頭的白色石柱
  for (const [s, turn] of [[B0 - 0.1, 0], [B1 + 0.1, 0]] as const) for (const lat of [-2.62, 2.62]) {
    t.on(s, lat, turn);
    t.stone.box(0, 0.75, 0, 0.5, 1.7, 0.5, { color: STONE, ao: 0.7 });
    t.stone.box(0, 1.66, 0, 0.62, 0.14, 0.62, { color: '#efece4' });
    t.stone.box(0, 1.82, 0, 0.34, 0.2, 0.34, { color: STONE });
    for (const z of [0.256, -0.256]) {
      const flip = z < 0;
      if (flip) t.on(s, lat, Math.PI);
      sign(t.sign, 'river', 0, 0.86, 0.258, 0.32);
    }
  }
}

// ── 燕子口：石板步道、矮護欄、石椅、安全帽架、牌子 ──
const parapet = (t: Parts, s0: number, s1: number, lat: (s: number) => number) => {
  const n = Math.max(1, Math.round((s1 - s0) / 1.9));
  for (let i = 0; i <= n; i += 1) {
    const s = s0 + ((s1 - s0) * i) / n;
    t.on(s, lat(s));
    t.stone.box(0, 0.36, 0, 0.24, 0.84, 0.24, { color: '#e4e0d6', ao: 0.72 });
    t.stone.box(0, 0.81, 0, 0.3, 0.07, 0.3, { color: '#f0ede5' });
    if (i === n) break;
    const e = s + (s1 - s0) / n;
    rod(t.stone, on(s, lat(s), 0.66), on(e, lat(e), 0.66), 0.17, '#e9e6dc', 0.13);
    rod(t.stone, on(s, lat(s), 0.02), on(e, lat(e), 0.02), 0.3, '#cfcbc0', 0.24);
  }
};
export const BENCH_S = (u: number) => { const q = gorge(u, LEDGE_W); return nearest(q.x, q.z).s; };
// 小米麻糬攤：岩壁往裡面挖的那一塊
export const SHOP_S = BENCH_S(36.9);
export const SWALLOW = [49.8, 53.2, 56.6].map(BENCH_S);
export const BENCH_LAT = 1.5;
export function gallery(t: Parts, solid: { x: number; z: number; r: number }[]): void {
  const roof = (s: number) => { const g = SPUR_OUT + ((s - S_OUT) / (S_DECK - S_OUT)) * (DECK_U - SPUR_OUT); return 1 - 0.24 * cover(g); };
  strip(t.slab, S_OUT + 1.2, S_DECK + 0.4, () => -2.35, () => 2.42, 0, '#e6e3da', 0.36, roof);
  strip(t.stone, S_OUT + 1.2, S_DECK + 0.4, () => -2.62, () => -2.33, 0.03, '#b9b5aa', 0.6, (s) => roof(s) * 0.9);
  // 橋頭到隧道口的那一段也有護欄
  parapet(t, S_IN - 4.6, S_IN - 2.4, () => 2.55);
  parapet(t, S_OUT + 2.1, S_DECK - 0.4, () => 2.4);
  SWALLOW.forEach((s) => {
    // 一塊方方的大理石
    t.on(s, BENCH_LAT, Math.PI / 2);
    t.slab.box(0, 0.4, 0, 1.55, 0.13, 0.5, { color: '#f0ede4', top: '#f7f4ec' });
    for (const x of [-0.52, 0.52]) t.slab.box(x, 0.17, 0, 0.26, 0.36, 0.4, { color: '#c9c6bc', ao: 0.66 });
    const q = toWorld(s, BENCH_LAT);
    solid.push({ ...q, r: 0.72 });
  });
  // 安全帽架：綠色的箱子，上面一排帽子
  {
    const s = S_OUT + 3.4;
    t.on(s, -2.15, Math.PI / 2);
    t.wood.box(0, 0.42, 0, 1.5, 0.84, 0.46, { color: '#3d7a68', ao: 0.7, top: '#58917f' });
    sign(t.sign, 'helmet', 0, 0.48, 0.236, 1.1);
    for (const x of [-0.7, 0.7]) t.wood.box(x, 1.1, -0.18, 0.07, 1.1, 0.07, { color: POST });
    t.wood.box(0, 1.34, -0.12, 1.5, 0.05, 0.3, { color: WOOD, along: true });
    const hat = (x: number, y: number, z: number, c: string) => { t.paint.cyl(x, y, z, 0.165, 0.15, 0.06, 10, c, 0.9); t.paint.cyl(x, y + 0.06, z, 0.15, 0.06, 0.085, 10, c, 1, c); t.paint.box(x, y + 0.015, z + 0.15, 0.2, 0.025, 0.1, { color: c }); };
    [-0.5, -0.1, 0.32].forEach((x, i) => hat(x, 0.845, 0.02, ['#f6c945', '#f6c945', '#f4f6f8'][i]!));
    [-0.46, -0.02, 0.44].forEach((x, i) => hat(x, 1.37, -0.1, ['#f4f6f8', '#f6c945', '#f6c945'][i]!));
    const q = toWorld(s, -2.15);
    solid.push({ ...q, r: 0.85 });
  }
  const board = (s: number, lat: number, turn: number, name: SignName) => {
    t.on(s, lat, turn);
    for (const x of [-0.5, 0.5]) t.wood.box(x, 0.66, 0, 0.09, 1.36, 0.09, { color: POST, ao: 0.7 });
    t.wood.box(0, 1.16, 0.03, 1.36, 0.52, 0.06, { color: '#6a4628' });
    sign(t.sign, name, 0, 1.16, 0.065, 1.26);
    solid.push({ ...toWorld(s, lat), r: 0.7 });
  };
  board(S_OUT + 10.4, -2.75, 0.7, 'swallow');
  board(S_DECK - 5.4, -2.2, 0.6, 'view');
}

// ── 觀景台：木棧板伸到溪上，三張沒有椅背的長椅 ──
export const DECK_BENCH = { s: LENGTH - 0.75, lats: [-2.15, 0, 2.15] };
export function deck(t: Parts): void {
  const r = seeded(31);
  const [a, b] = [S_DECK + 0.3, LENGTH + 1.35];
  const half = (s: number) => 2.45 + (DECK_HALF + 0.1 - 2.45) * smooth(S_DECK - 0.5, S_DECK + 3, s);
  const n = Math.round((b - a) / 0.27);
  for (let i = 0; i < n; i += 1) {
    const s = a + ((b - a) * (i + 0.5)) / n;
    const y = heightAt(s);
    // 轉彎的地方木板外側寬一點，不會露出縫
    const [p, q] = [a + ((b - a) * i) / n + 0.005, a + ((b - a) * (i + 1)) / n - 0.005];
    const h = half(s);
    const c = pick(['#b98a5e', '#c2946a', '#ad7f55', '#b6875f'], r());
    const v = r();
    const [A, B, C, D] = [toWorld(p, -h), toWorld(p, h), toWorld(q, h), toWorld(q, -h)];
    t.wood.quad([[A.x, y, A.z], [B.x, y, B.z], [C.x, y, C.z], [D.x, y, D.z]], [[v, 0], [v, h * 1.4], [v + 0.19, h * 1.4], [v + 0.19, 0]], [c], [0.92 + r() * 0.12], [0, 1, 0], true);
  }
  strip(t.wood, a, b, (s) => -half(s), half, -0.07, '#3a281c', 1);
  // 邊梁、底下的柱子
  const m = 12;
  for (const side of [-1, 1]) for (let i = 0; i < m; i += 1) {
    const [p, q] = [a + ((b - a) * i) / m, a + ((b - a) * (i + 1)) / m];
    rod(t.wood, on(p, side * half(p), -0.17), on(q, side * half(q), -0.17), 0.16, '#7a5436', 0.34);
  }
  rod(t.wood, on(b, -half(b), -0.17), on(b, half(b), -0.17), 0.16, '#7a5436', 0.34);
  for (const s of [LENGTH + 0.6, LENGTH - 3.6, LENGTH - 7.6]) {
    rod(t.wood, on(s, -half(s), -0.45), on(s, half(s), -0.45), 0.3, '#5f4330', 0.34);
    for (const l of [-2.7, 2.7]) {
      const q = toWorld(s, l);
      t.at(q.x, WATER_Y - 1, q.z, 0);
      t.stone.cyl(0, 0, 0, 0.42, 0.34, heightAt(s) - WATER_Y + 0.6, 9, '#c9c5ba', 0.6);
    }
  }
  // 木欄杆：左右和最前面
  const rail = (list: V3[]) => {
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i]!;
      t.wood.at(p[0], p[1], p[2], 0);
      t.wood.box(0, 0.45, 0, 0.1, 0.96, 0.1, { color: POST, ao: 0.7 });
      const q = list[i + 1];
      if (!q) continue;
      const up = (v: V3, h: number): V3 => [v[0], v[1] + h, v[2]];
      rod(t.wood, up(p, 0.92), up(q, 0.92), 0.15, WOOD, 0.055);
      for (const h of [0.22, 0.44, 0.66]) rod(t.steel, up(p, h), up(q, h), 0.022, '#8f9498', 0.022);
    }
  };
  const run = (side: number) => Array.from({ length: 9 }, (_, i) => { const s = S_DECK + 0.4 + ((b - 0.1 - S_DECK - 0.4) * i) / 8; return on(s, side * (half(s) - 0.09), 0); });
  rail(run(-1));
  rail(run(1));
  rail(Array.from({ length: 5 }, (_, i) => on(b - 0.1, (half(b) - 0.09) * (i / 2 - 1), 0)));
  for (const lat of DECK_BENCH.lats) {
    t.on(DECK_BENCH.s, lat, 0);
    for (let k = 0; k < 3; k += 1) t.wood.box(0, 0.43, -0.16 + k * 0.16, 1.6, 0.07, 0.145, { color: k % 2 ? '#b5804a' : '#c08c56', along: true });
    for (const x of [-0.6, 0.6]) { t.wood.box(x, 0.2, 0, 0.12, 0.42, 0.4, { color: POST, ao: 0.66 }); }
  }
}

// ── 燈 ──
export function bulbs(t: Parts): void {
  for (const b of BULBS) {
    t.at(b.x, b.y, b.z, b.ry);
    if (b.where === 'tunnel' || b.where === 'back') { t.stone.box(0, 0.12, 0, 0.26, 0.08, 0.62, { color: '#5c5a56' }); t.bulb.box(0, 0.04, 0, 0.18, 0.1, 0.52, { color: '#ffffff' }); } else if (b.where === 'wall') {
      t.stone.box(-0.2, 0.05, 0, 0.4, 0.07, 0.07, { color: '#4b4a48' }); t.stone.box(0, 0.17, 0, 0.24, 0.05, 0.24, { color: '#4b4a48' }); t.bulb.box(0, 0.02, 0, 0.16, 0.24, 0.16, { color: '#ffffff' });
    } else { t.wood.box(0, -0.62, 0, 0.12, 1.4, 0.12, { color: POST }); t.wood.box(0, 0.2, 0, 0.3, 0.05, 0.3, { color: POST }); t.bulb.box(0, 0.05, 0, 0.17, 0.25, 0.17, { color: '#ffffff' }); }
  }
}

// ── 長春祠：綠瓦、紅柱、白牆，站在岩棚的石頭平台上 ──
// 一片往上翹的屋頂：a、b 是屋簷的半寬和半深，ridge 是屋脊的半長
function sweepRoof(g: Geo, y0: number, a: number, b: number, h: number, ridge: number, lift: number): void {
  const [N, M] = [16, 6];
  const p = (side: 0 | 1 | 2 | 3, i: number, k: number): V3 => {
    const t = k / M;
    const x = (i / N) * 2 - 1;
    const [aw, bw] = [a + (ridge - a) * t, b * (1 - t) + 0.02];
    const y = y0 + h * (0.42 * t + 0.58 * t * t) + Math.abs(x) ** 5 * lift * (1 - t) ** 2;
    if (side === 0) return [x * aw, y, bw];
    if (side === 1) return [aw, y, -x * bw];
    if (side === 2) return [-x * aw, y, -bw];
    return [-aw, y, x * bw];
  };
  for (const side of [0, 1, 2, 3] as const) for (let k = 0; k < M; k += 1) for (let i = 0; i < N; i += 1) {
    const w = side % 2 ? b : a;
    const u = (j: number, m: number): [number, number] => [((j / N) * 2 - 1) * w * 0.9, (m / M) * h * 0.9];
    g.quad([p(side, i, k), p(side, i + 1, k), p(side, i + 1, k + 1), p(side, i, k + 1)], [u(i, k), u(i + 1, k), u(i + 1, k + 1), u(i, k + 1)], ['#ffffff'], [0.92 + 0.12 * (k / M)]);
  }
}
export function shrine(t: Parts): void {
  const q = gorge(SHRINE.u, SHRINE.w + 3.2);
  const h = headingAt(SHRINE.u);
  t.at(q.x, SHRINE.y, q.z, Math.atan2(-Math.cos(h), -Math.sin(h)));
  const { hall, roof, glass, paint: pt } = t;
  // 平台：石砌的牆，中間一個拱洞，泉水從這裡流出來
  const W = SHRINE.half - 0.3;
  hall.box(0, -0.12, 0, W * 2, 0.24, 6.9, { color: '#cbc7bc', top: '#d8d4ca' });
  const r = seeded(12);
  const face = 3.36;
  for (let row = 0; row < 6; row += 1) {
    let x = -W + 0.1;
    while (x < W - 0.2) {
      const w = Math.min(W - x, 0.6 + r() * 0.6);
      const mid = x + w / 2;
      const y = -0.42 - row * 0.4;
      // 拱洞
      const near = Math.abs(mid - FALL_X);
      if (near > 1.95 || y > -0.5 || (near > 1.4 && row === 1)) hall.box(mid, y, face - 0.35 + r() * 0.1, w - 0.03, 0.38, 0.8, { color: pick(['#b7b2a6', '#a8a498', '#c4c0b4', '#9d998e'], r()), ao: 0.85 });
      x += w;
    }
  }
  pt.box(FALL_X, -1.5, 2.3, 4.4, 2.2, 0.2, { color: '#1c2426' });
  // 石欄杆
  for (let i = 0; i <= 16; i += 1) { const x = -W + 0.15 + ((W * 2 - 0.3) * i) / 16; hall.box(x, 0.42, face - 0.12, 0.15, 0.84, 0.15, { color: '#efece2', ao: 0.8 }); hall.box(x, 0.88, face - 0.12, 0.2, 0.1, 0.2, { color: '#fbf8f0' }); }
  hall.box(0, 0.7, face - 0.12, W * 2 - 0.2, 0.11, 0.13, { color: '#f4f1e8' });
  hall.box(0, 0.32, face - 0.12, W * 2 - 0.2, 0.07, 0.08, { color: '#dcd8cd' });
  // 台基、白牆
  hall.box(0, 0.16, -0.5, 8.6, 0.34, 5.2, { color: '#d2cec3', top: '#dedacf' });
  hall.box(0, 1.85, -1, 7.2, 3.1, 3.2, { color: '#f0e8d6', ao: 0.86 });
  hall.box(0, 0.62, 0.62, 7.24, 0.6, 0.06, { color: '#b9b3a5' });
  // 紅柱、柱礎、樑
  for (const x of [-3.7, -1.55, 1.55, 3.7]) {
    pt.cyl(x, 0.33, 1.72, 0.17, 0.15, 2.95, 10, '#c4382c', 0.85);
    hall.cyl(x, 0.33, 1.72, 0.27, 0.22, 0.2, 10, '#d8d4c8', 0.8, '#d8d4c8');
    pt.box(x, 3.05, 1.72, 0.55, 0.16, 0.22, { color: '#2f7a62' });
  }
  pt.box(0, 3.26, 1.72, 8, 0.28, 0.24, { color: '#a82e24' });
  pt.box(0, 3.02, 1.7, 7.4, 0.14, 0.12, { color: '#2c6e8a' });
  for (let i = 0; i < 22; i += 1) pt.box(-3.78 + i * 0.36, 3.28, 1.85, 0.12, 0.12, 0.03, { color: i % 2 ? '#e8b84a' : '#f3ead2' });
  // 木門、窗（晚上透光）
  for (const x of [-0.72, 0.72]) { pt.box(x, 1.52, 0.63, 1.36, 2.4, 0.07, { color: '#7a3a24' }); glass.box(x, 1.75, 0.675, 1.06, 1.6, 0.02, { color: '#ffffff' }); for (let k = 0; k < 4; k += 1) pt.box(x - 0.4 + k * 0.27, 1.75, 0.69, 0.05, 1.6, 0.03, { color: '#5c2a1a' }); for (const y of [1.3, 1.75, 2.2]) pt.box(x, y, 0.69, 1.06, 0.05, 0.03, { color: '#5c2a1a' }); }
  for (const x of [-2.6, 2.6]) { pt.box(x, 1.85, 0.61, 1.3, 1.3, 0.05, { color: '#8a3022' }); glass.box(x, 1.85, 0.645, 1.08, 1.08, 0.02, { color: '#ffffff' }); for (let k = 0; k < 5; k += 1) pt.box(x - 0.44 + k * 0.22, 1.85, 0.66, 0.05, 1.08, 0.03, { color: '#5c2a1a' }); }
  sign(t.sign, 'shrine', 0, 3.3, 1.9, 1.9);
  pt.box(0, 3.3, 1.86, 2, 0.74, 0.06, { color: '#8a6420' });
  // 兩層屋頂、屋脊、翹起來的角
  sweepRoof(roof, 3.4, 5.2, 3.7, 1.5, 3, 0.75);
  hall.box(0, 4.86, -0.2, 5.2, 0.5, 0.9, { color: '#e9e0cc' });
  sweepRoof(roof, 4.95, 3.7, 1.7, 1.25, 2.1, 0.5);
  pt.box(0, 3.38, 0, 9.7, 0.1, 6.7, { color: '#7d2a20' });
  const jade = '#2c6a52';
  pt.box(0, 6.24, 0, 4.4, 0.24, 0.24, { color: jade });
  for (const s of [-1, 1]) { rod2(pt, [s * 2.1, 6.26, 0], [s * 2.75, 6.78, 0], 0.18, jade); pt.box(s * 2.75, 6.86, 0, 0.16, 0.2, 0.16, { color: '#e0a838' }); }
  pt.cyl(0, 6.34, 0, 0.18, 0.1, 0.18, 8, '#e0a838'); pt.cyl(0, 6.52, 0, 0.17, 0.02, 0.36, 8, '#f0c050');
  for (const sx of [-1, 1]) for (const [a, b, y] of [[5.2, 3.7, 4.12], [3.7, 1.7, 5.42]] as const) rod2(pt, [sx * a * 0.985, y, b * 0.985], [sx * (a + 0.3), y + 0.36, b + 0.22], 0.12, jade);
  // 往旁邊隧道的廊道：矮一點的綠瓦
  for (const x of [-5.2, -7.6]) for (const z of [1, 2.4]) pt.cyl(x, 0, z, 0.11, 0.1, 2.3, 8, '#c4382c', 0.85);
  pt.box(-6.3, 2.32, 1.7, 3.5, 0.14, 1.9, { color: '#a82e24' });
  roof.m.multiply(new Matrix4().makeTranslation(-6.3, 0, 1.7));
  sweepRoof(roof, 2.38, 2.2, 1.35, 0.75, 1.5, 0.22);
  pt.box(-6.3, 3.16, 1.7, 3.1, 0.12, 0.14, { color: jade });
}
// 在 m 的座標裡的斜桿
function rod2(g: Geo, a: V3, b: V3, w: number, color: string): void {
  const m = g.m.clone();
  const [va, vb] = [new Vector3(...a).applyMatrix4(m), new Vector3(...b).applyMatrix4(m)];
  rod(g, [va.x, va.y, va.z], [vb.x, vb.y, vb.z], w, color);
  g.m.copy(m);
}

// ── 崖上的樹、岩縫的草、從岩壁垂下來的蕨 ──
export function greenery(p: Plants, cliff: { near: Sheet; far: Sheet; rows: typeof ROWS }, mobile: boolean): void {
  const r = seeded(515);
  const up = cliff.rows.findIndex(([k]) => k === 'up');
  const cap = cliff.rows.findIndex(([k]) => k === 'cap');
  const ceil = cliff.rows.findIndex(([k]) => k === 'ceil');
  const TONES = [['#c8dcae', '#ffffff', '#dcecc0'], ['#b4cfa0', '#d2e6bc', '#f0f6d4'], ['#d8d8a0', '#eef0c8', '#ffffff']];
  for (const side of [cliff.near, cliff.far]) {
    const W = side.nu + 1;
    const at = (i: number, j: number, off = 0): V3 => { const k = (j * W + i) * 3; return [side.pos[k]! + side.nor[k]! * off, side.pos[k + 1]! + side.nor[k + 1]! * off, side.pos[k + 2]! + side.nor[k + 2]! * off]; };
    const out = (i: number, j: number): V3 => { const k = (j * W + i) * 3; return [side.nor[k]!, side.nor[k + 1]!, side.nor[k + 2]!]; };
    const col = (u0: number, u1: number) => { const [a, b] = [COLUMNS.findIndex((u) => u > u0), COLUMNS.findIndex((u) => u > u1)]; return a + Math.floor(r() * ((b < 0 ? COLUMNS.length : b) - a - 2)) + 1; };
    // 長在岩縫的小樹：先往外伸、再往上長
    const tree = (i: number, j: number, k: number) => {
      const [a, n] = [new Vector3(...at(i, j, -0.15)), new Vector3(...out(i, j))];
      const lean = 0.5 + r() * 0.5;
      const b = a.clone().addScaledVector(n, 0.7 * k * lean).add(new Vector3((r() - 0.5) * 0.4, 0.55 * k, (r() - 0.5) * 0.4));
      const c = b.clone().addScaledVector(n, 0.35 * k * lean).add(new Vector3((r() - 0.5) * 0.7 * k, 0.95 * k, (r() - 0.5) * 0.7 * k));
      limb(p.bark, a, b, 0.075 * k, 0.06 * k, '#b09a86');
      limb(p.bark, b, c, 0.06 * k, 0.03 * k, '#b09a86');
      const tones = pick(TONES, r());
      const g = r() < 0.35 ? p.cedar : p.green;
      // 扁扁的一層一層，像台灣二葉松
      blob(g, { x: c.x, y: c.y, z: c.z, rx: 0.95 * k, ry: 0.5 * k, n: 13, size: 0.85 * Math.sqrt(k), tones }, r);
      blob(g, { x: b.x + n.x * 0.5 * k, y: b.y + 0.2 * k, z: b.z + n.z * 0.5 * k, rx: 0.7 * k, ry: 0.34 * k, n: 8, size: 0.75 * Math.sqrt(k), tones }, r);
    };
    for (let i = 0; i < (mobile ? 105 : 150); i += 1) tree(col(-30, 110), up + 5 + Math.floor(r() * (cap - up - 8)), 0.8 + r() * 1.3);
    // 崖頂的森林
    for (let i = 4; i < COLUMNS.length - 4;) {
      const u0 = COLUMNS[i]!;
      const j = cap - 1 + Math.floor(r() * 3);
      const [x, y, z] = at(i, j);
      const k = 1.5 + r() * 1.4;
      const tones = pick(TONES, r());
      limb(p.bark, new Vector3(x, y - 0.6, z), new Vector3(x + r() - 0.5, y + 2 * k, z + r() - 0.5), 0.2, 0.1, '#a08a78');
      blob(p.green, { x, y: y + 2.1 * k, z, rx: 1.35 * k, ry: 1.05 * k, n: 17, size: 1.9, tones }, r);
      while (i < COLUMNS.length && COLUMNS[i]! < u0 + 1.7 + r() * 1.3) i += 1;
    }
    // 草和蕨：岩縫、平台邊、水邊上面一點
    for (let i = 0; i < 420; i += 1) {
      const [c, j] = [col(-22, 92), 8 + Math.floor(r() * (up + 16))];
      if (j > ceil - 14 && j < ceil + 1 && r() < 0.8) continue;
      const [x, y, z] = at(c, j, -0.05);
      if (y < WATER_Y + 1.4) continue;
      const q = nearest(x, z);
      if (Math.abs(q.lat) < 2.75 && Math.abs(y - heightAt(q.s)) < 1.6) continue;
      const g = r() < 0.78 ? p.fern : p.grass;
      const s = 0.35 + r() * 0.5;
      tuft(g, r, x, y - 0.06, z, s * 1.3, s * 0.8, pick(['#a9bd90', '#c4d4aa', '#93a87c'], r()), 3);
    }
    if (side === cliff.near) {
      // 走廊的岩簷垂下來的蕨
      for (let i = 0; i < 70; i += 1) {
        const c = col(SPUR_OUT + 0.6, 67);
        if (cover(COLUMNS[c]!) < 0.6) continue;
        const [x, y, z] = at(c, up + (r() < 0.6 ? 0 : 1), 0.02);
        const s = 0.5 + r() * 0.7;
        tuft(p.fern, r, x, y + 0.15, z, s, -s * 1.1, pick(['#a9bd90', '#93a87c'], r()), 2);
      }
    }
  }
}

// ── 燕子、蝴蝶 ──
export function swallow(): BufferGeometry {
  const g = new Geo();
  const [navy, belly, wing] = ['#22304e', '#efe6da', '#1a2540'];
  g.box(0, 0, 0.02, 0.085, 0.075, 0.24, { color: navy });
  g.box(0, -0.03, 0.03, 0.07, 0.03, 0.2, { color: belly });
  g.box(0, 0.012, 0.18, 0.07, 0.065, 0.1, { color: navy });
  g.box(0, -0.012, 0.2, 0.05, 0.03, 0.07, { color: '#b5482e' });
  g.box(0, 0, 0.245, 0.025, 0.02, 0.05, { color: '#15161c' });
  const up: V3 = [0, 1, 0];
  for (const s of [-1, 1]) {
    g.quad([[s * 0.03, 0.02, 0.12], [s * 0.2, 0.02, 0.1], [s * 0.2, 0.02, -0.02], [s * 0.03, 0.02, -0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [wing], [1], up);
    g.quad([[s * 0.2, 0.02, 0.1], [s * 0.46, 0.02, -0.12], [s * 0.42, 0.02, -0.14], [s * 0.2, 0.02, -0.02]], [[0, 0], [1, 0], [1, 1], [0, 1]], [wing], [0.9], up);
    g.quad([[s * 0.005, 0.01, -0.08], [s * 0.04, 0.01, -0.08], [s * 0.1, 0.01, -0.33], [s * 0.08, 0.01, -0.33]], [[0, 0], [1, 0], [1, 1], [0, 1]], [navy], [1], up);
  }
  return g.build();
}
export function butterfly(): BufferGeometry {
  const g = new Geo();
  g.box(0, 0, 0, 0.018, 0.018, 0.12, { color: '#2a2220' });
  for (const s of [-1, 1]) {
    g.quad([[s * 0.008, 0, 0.05], [s * 0.13, 0, 0.1], [s * 0.12, 0, 0], [s * 0.008, 0, -0.01]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1, 0.75, 0.9, 1], [0, 1, 0]);
    g.quad([[s * 0.008, 0, 0], [s * 0.1, 0, -0.005], [s * 0.07, 0, -0.09], [s * 0.008, 0, -0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [0.95, 0.9, 0.6, 0.95], [0, 1, 0]);
  }
  return g.build();
}
// 翅膀上下拍：離身體越遠擺越多
export function flapping<M extends Material>(m: M, time: { value: number }, rate: number, k: number): M {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float beat = sin(uTime * ${rate.toFixed(1)} + float(gl_InstanceID) * 1.7) * ${rate > 12 ? 'smoothstep(-0.5, 0.6, sin(uTime * 1.3 + float(gl_InstanceID) * 2.4))' : '1.0'};
      transformed.y += abs(position.x) * beat * ${k.toFixed(2)}; transformed.x *= 1.0 - 0.3 * abs(beat);`);
  };
  m.customProgramCacheKey = () => `flap-${rate}`;
  return m;
}
