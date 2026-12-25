// 運河水都：水上巴士碼頭（兩艘船屋停在左邊）→ 南岸（玻璃工坊、三艘攤船）→ 大石橋跨過主運河 → 鐘樓廣場 → 小拱橋 → 水巷咖啡座。
// x 往東、z 往南（鏡頭那頭）。南岸在 z -25～-8，主運河在 -39～-25，北岸三座島在 z -39 以北。跟 2D 的方位一樣。
import { makePath, smooth } from '../path';

export const CANAL = { n: -39, s: -25, mid: -32 } as const;
// 南岸：西邊、東邊、內港那頭
export const SOUTH = { x0: -31, x1: 62, z1: -8.2 } as const;
// 北岸三座島的東西兩邊；中間隔著小水道
export const ISLES = [{ x0: -24.6, x1: -3 }, { x0: 1, x1: 23 }, { x0: 27, x1: 62 }] as const;
export const NORTH_END = -86;
// 房子的地面線
export const HOUSE_Z = -49.6;
export const BRIDGE = { x: 12, half: 2.05, z0: -23.4, z1: -41.2, rise: 2.3 } as const;
export const SIDE = { x0: -4.4, x1: 2.4, z: -44.75, half: 1.85, rise: 0.72 } as const;
export const bridgeY = (z: number) => (z < BRIDGE.z0 && z > BRIDGE.z1 ? BRIDGE.rise * Math.sin(((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0)) * Math.PI) : 0);
export const sideY = (x: number) => (x > SIDE.x0 && x < SIDE.x1 ? SIDE.rise * Math.sin(((x - SIDE.x0) / (SIDE.x1 - SIDE.x0)) * Math.PI) : 0);

const profile: [number, number][] = [[0, 0], [400, 0]];
let marks = { shore: 999, bridge0: 999, bridge1: 999, side0: 999, side1: 999 };
export const PATH = makePath({
  points: [
    [-23.4, 11], [-21.03, 4.45], [-18.66, -2.1], [-16.3, -8.6], [-14.3, -14], [-12.3, -18.6], [-9.4, -21.4], [-5, -21.95], [1, -22], [6.4, -21.9], [10.1, -22.05], [11.75, -23.6],
    [12, -26], [12, -30], [12, -34], [12, -38], [12, -40.6], [11.2, -43.3], [8.8, -44.75], [5, -44.85], [0, -44.75], [-6, -44.7], [-12, -44.7], [-18, -44.7], [-22.6, -44.7],
  ],
  profile,
  halfWidth: (s) => {
    const { shore, bridge0, bridge1, side0, side1 } = marks;
    const k = (a: number, b: number) => smooth(a, b, s);
    // 碼頭 1.95 → 南岸 2.9 → 橋 1.75 → 廣場 3.3 → 小橋 1.6 → 咖啡座 2.9
    return 1.95 + 0.95 * k(shore, shore + 3) - 1.15 * k(bridge0 - 1, bridge0 + 1.2) + 1.55 * k(bridge1 - 0.6, bridge1 + 1.6) - 1.7 * k(side0 - 1.6, side0 + 0.4) + 1.3 * k(side1 - 0.4, side1 + 1.6);
  },
  // 橋上往旁邊看的時候，鏡頭當作還在橋面的高度；水上也當平地，不會掉到水裡
  slope: ({ base, d }) => -0.1 + (base + 0.1) * (1 - smooth(6, 11, d)),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  // 路上每一點的高度：照橋的形狀
  const list: [number, number][] = [];
  const first = (ok: (x: number, z: number) => boolean, from = 0) => { for (let s = from; s < LENGTH; s += 0.05) { const f = frameAt(s); if (ok(f.x, f.z)) return s; } return LENGTH; };
  for (let s = 0; s <= LENGTH + 0.1; s += 0.25) { const f = frameAt(s); list.push([s, Math.abs(f.x - BRIDGE.x) < 1.4 ? bridgeY(f.z) : sideY(f.x) * (f.z < -40 ? 1 : 0)]); }
  list.push([400, 0]);
  profile.splice(0, profile.length, ...list);
  const shore = first((_, z) => z < SOUTH.z1);
  const bridge0 = first((_, z) => z < BRIDGE.z0 - 0.4);
  const bridge1 = first((_, z) => z < BRIDGE.z1, bridge0);
  const side0 = first((x) => x < SIDE.x1, bridge1);
  marks = { shore, bridge0, bridge1, side0, side1: first((x) => x < SIDE.x0, side0) };
}
export const MARKS = marks;
