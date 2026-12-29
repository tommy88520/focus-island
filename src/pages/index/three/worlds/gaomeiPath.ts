// 高美濕地：攤販區和燈塔（往西走）→ 石階走上海堤 → 沿著堤頂往北 → 左轉下木階 → 木棧道往西伸進濕地 → 看夕陽的平台。
// 方向：-z 是西（夕陽）、+x 是北（風車那邊的對岸）、+z 是東（攤販區、停車場）。往西走的時候引擎的補光剛好照在人的背上，正對夕陽也不會變全黑。
import { makePath, noise, smooth } from '../path';

type P2 = readonly [number, number];
// 堤頂、棧道離地多高（攤販區的地面是 0）
export const CREST = 3.2;
export const BOARD = 0.62;
// 潮水：退潮、滿潮的水面高度（棧道還高一公尺）
export const LOW = -1.05;
export const HIGH = -0.42;
// 海堤的剖面：靠陸地的草坡腳、堤頂兩邊、靠海的斜坡腳
export const DIKE = { land: 11.6, top0: 3, top1: -2.4, sea: -7.4, foot: -0.6 } as const;
export const STAIR = { x: -14, half: 2.6 } as const;
// 平台從哪裡開始、到哪裡（z）、半寬
export const DECK = { z0: -54.4, z1: -69.6, half: 4.6 } as const;

const profile: [number, number][] = [[0, 0], [400, 0]];
const marks = { stair0: 999, stair1: 999, crest: 999, steps0: 999, steps1: 999, deck: 999 };
// 對岸的岸線：越往西越靠近正前方
export const shoreX = (z: number) => 50 + Math.max(-420, Math.min(0, z)) * 0.066 + Math.sin(z * 0.05) * 1.2;

export function dikeY(z: number): number {
  if (z >= DIKE.land) return 0;
  if (z >= DIKE.top0) return (CREST * (DIKE.land - z)) / (DIKE.land - DIKE.top0);
  if (z >= DIKE.top1) return CREST;
  if (z >= DIKE.sea) return DIKE.foot + ((CREST - DIKE.foot) * (z - DIKE.sea)) / (DIKE.top1 - DIKE.sea);
  return DIKE.foot;
}

// 石階正對著西邊一路走到堤頂才轉彎：濕地、夕陽、風車在正前方一次打開
export const PATH = makePath({
  points: [
    [-14, 33.5], [-14, 28], [-14, 22], [-14, 16], [-14, 10], [-14, 6], [-14, 3], [-14, 1.5], [-13.8, 0.7], [-13, 0.3], [-11, 0.3], [-8.4, 0.3], [-5.5, 0.3], [-2.7, 0.3], [-0.79, -0.49], [0, -2.4],
    [0.05, -6], [0.3, -11], [1.2, -18], [2.6, -25], [3.2, -31.5], [2.7, -38], [1.3, -44.5], [0.2, -50], [-0.3, -55], [-0.4, -60], [-0.4, -68],
  ],
  profile,
  halfWidth: (s) => {
    const k = (a: number, b: number) => smooth(a, b, s);
    // 廣場 3.7 → 石階、堤頂 2.4 → 棧道 1.7 → 平台 4.2
    return 3.7 - 1.3 * k(marks.stair0 - 4, marks.stair0 - 0.5) - 0.7 * k(marks.steps0 - 0.6, marks.steps0 + 0.8) + 2.5 * k(marks.deck, marks.deck + 0.9);
  },
  slope: ({ z, near, base, d }) => {
    if (z > DIKE.top1) return dikeY(z) - 0.1;
    // 棧道兩邊：鏡頭當作平地，不會一離開棧道就掉到水面上
    const flat = base + (-0.7 - base) * smooth(6, 12, d);
    return near.s < marks.steps0 ? dikeY(z) - 0.1 : Math.max(dikeY(z) - 0.1, flat);
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  const first = (ok: (x: number, z: number) => boolean) => { for (let s = 0; s < LENGTH; s += 0.05) { const f = frameAt(s); if (ok(f.x, f.z)) return s; } return LENGTH; };
  marks.stair0 = first((_, z) => z <= DIKE.land);
  marks.stair1 = first((_, z) => z <= DIKE.top0);
  marks.crest = first((x, z) => z < 1 && x > -11.4);
  marks.steps0 = first((_, z) => z <= DIKE.top1 - 0.3);
  marks.steps1 = first((_, z) => z <= -10.4);
  marks.deck = first((_, z) => z <= DECK.z0);
  profile.splice(0, profile.length, [0, 0], [marks.stair0, 0], [marks.stair1, CREST], [marks.steps0, CREST], [marks.steps1, BOARD], [400, BOARD]);
}
export const MARKS = marks;
// 引擎擺鏡頭用的地面：上石階的時候墊高，走到堤頂鏡頭剛好越過矮牆，濕地一次打開
export const VIEW: typeof PATH = { ...PATH, groundAt: (x, z) => groundAt(x, z) + Math.max(0, 3.6 - Math.max(0, dikeY(z))) * smooth(15, 9.6, z) * smooth(3, 4.5, z) * smooth(5.4, 3.6, Math.abs(x - STAIR.x)) };
// 引擎走路的高度（一階 0.42 公尺，跟 engine 的 STEP 一樣）
export const STEP = 0.42;
export const stepY = (s: number) => heightAt(Math.floor(s / STEP) * STEP + STEP / 2) + 0.02;
export const margin = (s: number): number => {
  const k = (a: number, b: number) => smooth(a, b, s);
  const front = LENGTH - 3.4;
  // 堤頂離長椅遠一點；平台上走中間的走道，最前面的欄杆邊才整排打開
  return 0.85 + 0.3 * k(marks.stair1 - 2.4, marks.stair1 - 0.4) - 0.7 * k(marks.steps0 - 0.6, marks.steps0 + 0.8) + 2.2 * k(marks.deck, marks.deck + 0.9) - 1.5 * k(front, front + 1.2);
};

// ── 泥灘的高度：堤腳高、越往西越低；彎彎的潮溝和水窪永遠有水 ──
const CREEKS: readonly (readonly [x: number, w: number, phase: number])[] = [[7.6, 1.9, 0.6], [-6.4, 2.1, 2.4], [-24, 2.6, 4.1], [25, 2.4, 1.2], [-47, 3, 5.2], [-78, 3.4, 0.2]];
const creekX = (i: number, z: number) => { const [x, , p] = CREEKS[i]!; return x + Math.sin(z * 0.075 + p) * 2.6 + Math.sin(z * 0.19 + p * 2) * 0.9; };
export function mudAt(x: number, z: number): number {
  const out = Math.max(0, DIKE.sea - z);
  let y = -0.3 - out * 0.0112 + noise(x * 0.07 + 3, z * 0.09) * 0.17 + noise(x * 0.23, z * 0.31 + 9) * 0.06;
  const open = smooth(3, 16, out);
  if (open > 0) {
    let dig = 0;
    for (let i = 0; i < CREEKS.length; i += 1) {
      const w = CREEKS[i]![1] * (0.7 + out * 0.012);
      dig = Math.max(dig, Math.exp(-(((x - creekX(i, z)) / w) ** 2)));
    }
    dig = Math.max(dig * 0.95, smooth(0.08, 0.36, noise(x * 0.1 + 20, z * 0.15 + 7)));
    y -= dig * 0.62 * open;
  }
  // 最西邊、最南邊整片沉到水裡：看不到地形的邊
  return y - smooth(72, 112, out) * 0.7 - smooth(-190, -240, x) * 1.2;
}
export const pt = (s: number, lat: number): P2 => { const q = toWorld(s, lat); return [q.x, q.z]; };
