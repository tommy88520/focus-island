// 浮雲群島的路線：主島（雲朵長椅、小吃攤、廣場、熱氣球站）→ 會晃的吊橋 → 樹屋島 → 發光的石板步道 → 瞭望島北緣。往前走是 -z。
// 花園島在右邊，走不過去，但一路上都看得到。
import { makePath, noise, smooth, type Near } from '../path';

// 一座浮島：頂面是有一點起伏的橢圓（中心 x、z，半徑 rx、rz，高度 y），底下垂著 depth 公尺的土石
export interface Isle { x: number; z: number; rx: number; rz: number; y: number; depth: number; seed: number }
export const MAIN: Isle = { x: 0, z: 0, rx: 15.5, rz: 14, y: 0, depth: 11.5, seed: 5 };
export const TREE: Isle = { x: -28, z: -34, rx: 11.5, rz: 11, y: 1.6, depth: 10, seed: 7 };
export const LOOK: Isle = { x: -6, z: -66, rx: 12.5, rz: 10.5, y: 6, depth: 13, seed: 3 };
export const GARDEN: Isle = { x: 12, z: -45, rx: 9.5, rz: 8, y: 0.6, depth: 9, seed: 11 };
export const ISLES = [MAIN, TREE, LOOK, GARDEN] as const;
// 雲海平均的高度
export const CLOUD_Y = -15;

// 邊緣的起伏（跟 2D 同一個算法）
export const edge = (a: number, seed: number) => 1 + 0.045 * Math.sin(3 * a + seed) + 0.03 * Math.sin(5 * a + seed * 1.7) + 0.014 * Math.sin(9 * a + seed * 0.3);
// 離島中心多遠：0 是中心、1 是邊緣
export function rimOf(i: Isle, x: number, z: number): number {
  const [u, v] = [(x - i.x) / i.rx, (z - i.z) / i.rz];
  return Math.hypot(u, v) / edge(Math.atan2(v, u), i.seed);
}
// 角度 a 上、離中心 k（1 是邊緣）的那一點
export function rimAt(i: Isle, a: number, k = 1): { x: number; z: number } {
  const e = edge(a, i.seed) * k;
  return { x: i.x + Math.cos(a) * i.rx * e, z: i.z + Math.sin(a) * i.rz * e };
}

// ── 路 ──
const A = { x: -8.6, z: -10.3 };
const B = { x: -21.6, z: -26.1 };
const C = { x: -20.6, z: -40.6 };
const D = { x: -11.4, z: -58.6 };
const mix = (k: number): [number, number] => [A.x + (B.x - A.x) * k, A.z + (B.z - A.z) * k];
export const BRIDGE = { a: A, b: B, from: 0, to: 0, sag: 0.95, len: Math.hypot(B.x - A.x, B.z - A.z) };
export const STONES = { from: 0, to: 0, n: 12 };
const profile: [number, number][] = [[0, 0]];
export const PATH = makePath({
  points: [
    [1, 12.6], [1.2, 8], [1.6, 3], [1.3, -2], [-0.8, -5.7], [-4.4, -8], [A.x, A.z], mix(0.33), mix(0.67), [B.x, B.z],
    [-23.3, -29.4], [-23.6, -33.6], [-22.6, -37.4], [C.x, C.z], [-17.4, -48.6], [D.x, D.z], [-9.2, -62], [-6.9, -66], [-6, -70], [-6, -73.2],
  ],
  profile,
  halfWidth: (s) => {
    const main = 2.7 + 1.9 * smooth(3.5, 7, s);
    const tree = 1.45 + 1.6 * smooth(BRIDGE.to + 0.5, BRIDGE.to + 3.5, s) * (1 - smooth(STONES.from - 3.5, STONES.from - 0.4, s));
    const look = 1.45 + 2.9 * smooth(STONES.to + 0.4, STONES.to + 5, s);
    if (s < BRIDGE.from) return main + (1.45 - main) * smooth(BRIDGE.from - 6, BRIDGE.from - 0.5, s);
    if (s < BRIDGE.to) return 1.45;
    return s < STONES.to ? tree : look;
  },
  // 鏡頭用的「地面」：到了島外面也跟路一樣高，鏡頭才不會掉到腳底下（畫出來的島另外算）
  slope: ({ base }) => base,
});
{
  const at = (p: { x: number; z: number }) => PATH.nearest(p.x, p.z).s;
  BRIDGE.from = at(A);
  BRIDGE.to = at(B);
  STONES.from = at(C);
  STONES.to = at(D);
  profile.push([BRIDGE.from, 0]);
  for (let k = 1; k < 12; k += 1) { const u = k / 12; profile.push([BRIDGE.from + (BRIDGE.to - BRIDGE.from) * u, TREE.y * u - BRIDGE.sag * 4 * u * (1 - u)]); }
  profile.push([BRIDGE.to, TREE.y], [STONES.from, TREE.y], [STONES.to, LOOK.y], [400, LOOK.y]);
}
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const onBridge = (s: number) => s > BRIDGE.from && s < BRIDGE.to;
export const onStones = (s: number) => s > STONES.from && s < STONES.to;

// 島的頂面：路和廣場是平的，旁邊有一點起伏，邊緣往下彎
export function topAt(i: Isle, x: number, z: number, near?: Near): number {
  const n = near ?? nearest(x, z);
  const u = rimOf(i, x, z);
  // 花園島的池塘那一塊也是平的
  const wild = smooth(0, 2.4, n.dist - halfWidth(n.s)) * (i === GARDEN ? smooth(2, 3.8, Math.hypot(x - 9.4, (z + 42.6) * 1.3)) : 1);
  const bump = noise(x * 0.17 + i.seed, z * 0.17) * 0.42 + noise(x * 0.5, z * 0.5 + i.seed) * 0.12;
  // 橋頭、石板步道上去的地方不往下彎
  const open = smooth(1.3, 2.9, n.dist);
  return i.y + (bump + 0.12) * wild * (1 - smooth(0.8, 0.98, u)) - 0.6 * smooth(0.84, 1, u) ** 2 * open;
}

// ── 吊橋輕輕晃：畫面（shader）和走在上面的人用同一個算法 ──
export const swing = { t: 0, k: 0.04 };
const bounce = (u: number, t: number, k: number) => Math.sin(Math.PI * u) * k * (Math.sin(t * 1.9 + u * 5) + 0.55 * Math.sin(t * 3.1 - u * 9));
// GLSL：bu 是橋上 0～1 的位置
export const SWAY = `float bs = sin(3.14159 * bu); transformed.y += bs * uK * (sin(uTime * 1.9 + bu * 5.) + .55 * sin(uTime * 3.1 - bu * 9.));
  float side = bs * uK * .8 * sin(uTime * 1.2 + bu * 2.);`;
export const deckAt = (u: number) => TREE.y * u - BRIDGE.sag * 4 * u * (1 - u);

// ── 發光的石板：一塊塊浮著，自己慢慢上下飄，踩上去會沉一點 ──
export const pitch = () => (STONES.to - STONES.from) / STONES.n;
export const press = Array.from({ length: STONES.n }, () => 0);
export const stoneBase = (k: number) => TREE.y + ((LOOK.y - TREE.y) * (k + 0.7)) / (STONES.n + 0.4);
export const stoneY = (k: number, t: number) => stoneBase(k) + Math.sin(t * 0.8 + k * 1.3) * 0.045 - (press[k] ?? 0) * 0.09;
export const stoneAtS = (s: number) => Math.min(STONES.n - 1, Math.max(0, Math.floor((s - STONES.from) / pitch())));
export function stepY(s: number): number {
  if (onBridge(s)) { const u = (s - BRIDGE.from) / (BRIDGE.to - BRIDGE.from); return deckAt(u) + 0.02 + bounce(u, swing.t, swing.k); }
  if (onStones(s)) return stoneY(stoneAtS(s), swing.t) + 0.02;
  return heightAt(s) + 0.02;
}
