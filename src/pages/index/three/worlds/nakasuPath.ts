// 福岡中洲屋台：中洲大樓中間的巷子 → 走到那珂川邊左轉 → 沿著五座屋台（攤子在左、河在右）→ 過橋 → 對岸的草地、柳樹、長椅。
// x 往東、z 往南。中洲在北邊（z 小於 0），河在 z 0～14，對岸在 z 14 以南。跟 2D 的方位一樣。
import { makePath, smooth } from '../path';

export const RIVER = { n: 0, s: 14, y: -1.15 } as const;
// 大樓正面的那條線、巷子的半寬、巷子北邊的盡頭
export const FACADE = -11.6;
export const ALLEY = { half: 2.15, north: -24 } as const;
// 五座屋台：中心的 x；吧檯前面那條線
export const YATAI_X = [7, 14.4, 21.8, 29.2, 36.6] as const;
export const YATAI_Z = -6.35;
export const BRIDGE = { x: 43.8, half: 2.25, z0: -0.5, z1: 14.5, rise: 1.7 } as const;
// 對岸的長椅（2D 由西到東：8、9 在西邊那張，10、11 在東邊那張）
export const BENCH_X = [22.4, 32.6] as const;
export const BENCH_Z = 16.1;
export const FAR_Z = 18.5;
export const bridgeY = (z: number) => (z > BRIDGE.z0 && z < BRIDGE.z1 ? BRIDGE.rise * Math.sin(((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0)) * Math.PI) : 0);

const profile: [number, number][] = [[0, 0], [400, 0]];
let marks = { quay: 999, bridge0: 999, bridge1: 999 };
export const PATH = makePath({
  points: [
    [0, -18.4], [0, -15], [0, -11.5], [0.15, -8.6], [1.1, -5.6], [3.2, -3.7], [6.2, -3.1], [10, -3], [16, -3], [22, -3], [28, -3], [34, -3], [38.6, -3], [41.6, -2.6], [43.3, -1.1],
    [43.8, 1.2], [43.8, 4], [43.8, 7], [43.8, 10], [43.8, 13], [43.5, 15.6], [42.1, 17.7], [39.4, 18.5], [35, FAR_Z], [30, FAR_Z], [25, FAR_Z], [20.4, FAR_Z],
  ],
  profile,
  // 巷子 1.75 → 河岸 2.3 → 橋 1.8（轉彎前就先收窄，貼著邊走才不會卡在橋頭的柱子）→ 對岸 2.3
  halfWidth: (s) => 1.75 + 0.55 * smooth(marks.quay - 1, marks.quay + 3, s) - 0.5 * smooth(marks.bridge0 - 5, marks.bridge0 - 1.6, s) + 0.5 * smooth(marks.bridge1 + 1.6, marks.bridge1 + 5, s),
  // 河上也當平地：站在河邊轉頭看攤子的時候，鏡頭不會掉到水裡；離橋遠一點才降回地面的高度
  slope: ({ base, d }) => -0.1 + (base + 0.1) * (1 - smooth(6, 11, d)),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  const list: [number, number][] = [];
  const first = (ok: (x: number, z: number) => boolean, from = 0) => { for (let s = from; s < LENGTH; s += 0.05) { const f = frameAt(s); if (ok(f.x, f.z)) return s; } return LENGTH; };
  for (let s = 0; s <= LENGTH + 0.1; s += 0.25) { const f = frameAt(s); list.push([s, f.x > 36 ? bridgeY(f.z) : 0]); }
  list.push([400, 0]);
  profile.splice(0, profile.length, ...list);
  const quay = first((_, z) => z > -9);
  const bridge0 = first((x, z) => x > 40 && z > BRIDGE.z0, quay);
  marks = { quay, bridge0, bridge1: first((_, z) => z > BRIDGE.z1, bridge0) };
}
export const MARKS = marks;
