// 廣島・宮島：御笠濱步道（對著海上大鳥居走）→ 嚴島神社的朱紅迴廊（蓋在海上，轉兩個彎）→ 平舞台、火燒前，盡頭正對大鳥居。
// 海在 -z，山在 +z。神社下面是海：給鏡頭用的地面（groundAt）在海上停在水面附近，真的海底是 bedAt。
import { makePath, noise, smooth, type Path } from '../path';

type P2 = readonly [number, number];
// 迴廊：東邊岸上 → 神社正面（z = -7 那一排）→ 對稱的西迴廊。走的路到正面中間就轉向海
const EAST: P2[] = [[27, 2], [20, 2], [15.5, 0.6], [13.4, -3], [10.4, -6.2], [5.5, -7]];
const flat = () => 0;
export const CORRIDOR: Path = makePath({ points: [...EAST, [0, -7], ...EAST.map(([x, z]): P2 => [-x, z]).reverse()], profile: [[0, 0]], halfWidth: () => 1.95, slope: flat });

export const TORII = { x: 0, z: -55 };
export const FLOOR = 0.45;
// 走到哪一段（公尺）：迴廊入口、迴廊走完（平舞台開始）、火燒前
let gate = 28;
let stage = 55;
let tip = 66;
let end = Infinity;
export const PATH = makePath({
  points: [[49, 17], [44.4, 10.2], [39.6, 5.8], [33.6, 3], ...EAST, [2.9, -7.1], [0.8, -7.9], [0, -9.9], [0, -14], [0, -19], [0, -25.4]],
  profile: [[0, 0], [27.4, 0], [29, FLOOR], [300, FLOOR]],
  halfWidth: (s) => 3.2 - 1.55 * smooth(gate - 2.5, gate, s) + 2.75 * smooth(stage, stage + 1.6, s) - 2.85 * smooth(tip - 0.4, tip + 0.3, s) - 1.5 * smooth(end + 0.4, end + 1, s),
  slope: ({ x, z }) => { const i = inland(x, z); return i > 0 ? landAt(x, z, i) : Math.max(bedAt(x, z), -0.35); },
});
end = PATH.LENGTH;
gate = PATH.nearest(27, 2).s;
stage = PATH.nearest(0, -11.2).s;
tip = PATH.nearest(0, -19.4).s;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const S = { gate, stage, tip };

// ── 海岸線：步道的海邊 → 神社後面的小海灣 → 西邊的岬角 ──
export const EDGE = 3.25;
const coast: P2[] = [];
for (let s = -70; s < gate - 0.4; s += 0.8) { const q = toWorld(s, EDGE); coast.push([q.x, q.z]); }
export const PROMENADE = coast.length;
for (let z = 0; z < 12; z += 1) coast.push([27.2 - z * 0.12, z - 0.2]);
for (let x = 25.6; x > -31; x -= 1) coast.push([x, 13 + Math.sin(x * 0.4) * 0.35]);
for (let z = 12; z > -2; z -= 1) coast.push([-31.5 - (12 - z) * 0.1, z]);
for (let k = 0; k < 60; k += 1) coast.push([-33 - k * 0.9, -2.5 - k * 0.42 - Math.sin(k * 0.3) * 1.2]);
export const COAST: readonly P2[] = coast;
// 離海岸多遠：陸地是正的、海是負的
export function inland(x: number, z: number): number {
  let bd = Infinity;
  let sign = 1;
  let sure = 0;
  for (let i = 0; i + 1 < coast.length; i += 1) {
    const [ax, az] = coast[i]!;
    const [bx, bz] = coast[i + 1]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2;
    // 最近的是轉角的時候，看離哪一段的延長線比較遠，才分得出裡外
    const off = (dx * (z - az) - dz * (x - ax)) / Math.hypot(dx, dz);
    if (d < bd - 1e-6 || (d < bd + 1e-6 && Math.abs(off) > sure)) { bd = Math.min(d, bd); sure = Math.abs(off); sign = off < 0 ? 1 : -1; }
  }
  return Math.sqrt(bd) * sign;
}

// 五重塔的小岬角：隔著海灣，步道和平舞台都看得到
export const PAGODA = { x: -70, z: -30, y: 8.6 };
export function landAt(x: number, z: number, i = inland(x, z)): number {
  const t = Math.max(0, i - (x > 27 ? 11 : 3.5));
  const k = smooth(0, 7, t);
  const hill = Math.min(46, k * t * (0.3 + 0.18 * smooth(10, 60, i))) + k * (noise(x * 0.12, z * 0.12) * 2.2 + noise(x * 0.4, z * 0.4) * 0.5);
  return -0.06 + hill;
}
// 海底：岸邊淺，往大鳥居慢慢變深，過了大鳥居才是深水。小小的凹凸在退潮時變成水窪
export function bedAt(x: number, z: number): number {
  const out = Math.max(0, -inland(x, z));
  const wave = noise(x * 0.16, z * 0.2) * 0.2 + noise(x * 0.43 + 5, z * 0.5) * 0.11;
  const deep = smooth(-70, -92, z) + smooth(48, 90, Math.abs(x - 4)) * smooth(2, 30, out);
  return -1.5 - 1.2 * smooth(0, 26, out) + wave - 6 * Math.min(1, deep);
}

// ── 潮位：跟 2D 地圖同一個 tideLevel；退多少照 hiroshimaArt 的 exposure（0.6 以下開始露出沙灘，0.12 退到底）──
export const HIGH = -0.7;
export const MID = -1.25;
export const LOW = -2.78;
export const waterAt = (level: number) => (level > 0.6 ? MID + ((HIGH - MID) * (level - 0.6)) / 0.4 : MID + (LOW - MID) * Math.min(1, (0.6 - level) / 0.48));
