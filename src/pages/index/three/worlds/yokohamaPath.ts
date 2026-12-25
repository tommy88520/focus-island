// 橫濱港未來：兩棟紅磚倉庫夾著的廣場（往北走）→ 右轉沿著海邊步道（海在左邊）→ 小橋 → 摩天輪腳下。
// x 往東、z 往南（鏡頭那頭）。港未來的高樓在海的北邊，紅磚倉庫、公園、飯店在南岸。
import { makePath, smooth } from '../path';

type P2 = readonly [number, number];
// 水面平均比岸低多少
export const WATER_Y = -1.25;
// 摩天輪的中心（地面上的位置）、正面朝哪邊（往南偏東一點，正對步道的石椅）
export const WHEEL = { x: -2, z: -96, ry: 0.245 } as const;
const [ws, wc] = [Math.sin(WHEEL.ry), Math.cos(WHEEL.ry)];
// 摩天輪的座標（a 往右、b 往正面）→ 世界座標
export const atWheel = (a: number, b: number): P2 => [WHEEL.x + a * wc + b * ws, WHEEL.z - a * ws + b * wc];

// 步道的方向：從廣場的盡頭往右前方
const TURN: P2 = [0, -28.4];
const HEAD = (35 * Math.PI) / 180;
const along = (d: number, right = 0): P2 => [TURN[0] + Math.sin(HEAD) * d + Math.cos(HEAD) * right, TURN[1] - Math.cos(HEAD) * d + Math.sin(HEAD) * right];
// 步道的座標：d 是離轉角幾公尺、right 往陸地那邊
export const quay = along;
export const QUAY_HEAD = HEAD;
// 步道走到這裡（離轉角幾公尺）左轉上橋
export const CORNER = 40;
// 岸線在步道中間往海 4.2 公尺
export const EDGE = 4.2;

const profile: [number, number][] = [[0, 0], [400, 0]];
let marks = { turn: 999, bridge0: 999, bridge1: 999 };
export const PATH = makePath({
  points: [
    [0, 0], [0, -6], [0, -12], [0, -18], [0.1, -23.4], [1.5, -27.6], along(6), along(12), along(20), along(28), along(34), along(37.6, -0.3), along(39.6, -2.2),
    [21, -65.6], [18.2, -70], [15.4, -74.6], [12.6, -79.4], [10.6, -83], atWheel(8.6, 9), atWheel(4.6, 5.6), atWheel(1, 4.7), atWheel(-3.4, 4.6),
  ],
  profile,
  halfWidth: (s) => {
    const { turn, bridge0, bridge1 } = marks;
    const k = (a: number, b: number) => smooth(a, b, s);
    // 廣場 5.2 → 步道 3.1 → 橋 1.75 → 島上 2.7 → 摩天輪腳下 1.7
    return 5.2 - 2.1 * k(turn - 7, turn - 1) - 1.35 * k(bridge0 - 7, bridge0 - 2.4) + 0.95 * k(bridge1, bridge1 + 2.4) - 1 * k(bridge1 + 9, bridge1 + 13);
  },
  // 水上也當平地：鏡頭不會掉到水裡
  slope: ({ base, d }) => -0.1 + (base + 0.1) * (1 - smooth(4, 9, d)),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// ── 岸線（由西往東）：倉庫前面那段東西向，接著順著步道往東北，再往東 ──
const corner = along(-1.6, -EDGE);
const bend = along(CORNER + 5, -EDGE);
// 過了橋頭，岸邊往東：冰川丸停在這一段
export const PIER_HEAD = (78 * Math.PI) / 180;
export const pier = (d: number, out = 0): P2 => [bend[0] + Math.sin(PIER_HEAD) * d - Math.cos(PIER_HEAD) * out, bend[1] - Math.cos(PIER_HEAD) * d - Math.sin(PIER_HEAD) * out];
export const COAST: readonly P2[] = [[-190, corner[1]], [-60, corner[1]], corner, bend, pier(66), [200, pier(66)[1]]];
export function coastZ(x: number): number {
  for (let i = 1; i < COAST.length; i += 1) {
    const [a, b] = [COAST[i - 1]!, COAST[i]!];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return COAST[COAST.length - 1]![1];
}
// ── 摩天輪的島（摩天輪座標）──
export const ISLE = { a0: -27, a1: 22, b0: -11, b1: 19 } as const;

// ── 橋：從岸邊到島邊，中間拱起來 ──
{
  const first = (ok: (x: number, z: number) => boolean, from = 0) => { for (let s = from; s < LENGTH; s += 0.05) { const f = frameAt(s); if (ok(f.x, f.z)) return s; } return LENGTH; };
  const local = (x: number, z: number) => (x - WHEEL.x) * ws + (z - WHEEL.z) * wc;
  const turn = first((x) => x > 1.5);
  const bridge0 = first((x, z) => z < coastZ(x) + 0.4, turn);
  const bridge1 = first((x, z) => local(x, z) < ISLE.b1 - 0.4, bridge0);
  marks = { turn, bridge0, bridge1 };
  const list: [number, number][] = [[0, 0]];
  for (let s = bridge0; s <= bridge1; s += 0.25) list.push([s, 0.95 * Math.sin(((s - bridge0) / (bridge1 - bridge0)) * Math.PI)]);
  list.push([bridge1 + 0.1, 0], [400, 0]);
  profile.splice(0, profile.length, ...list);
}
export const MARKS = marks;
