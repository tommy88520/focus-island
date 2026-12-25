// 星空鐵道：花園裡的小路（水池、許願樹、站房）→ 上月台 → 沿著火車走（三個小攤子）→ 從前面的露臺走進看星星的車廂 → 穿過整節車廂 → 東邊的觀星台露臺。
// 整座島漂在星星上面；月台北邊就是鐵軌，再過去什麼都沒有，只有銀河。x 往東、z 往南。
import { makePath, noise, smooth } from '../path';

// 花園的地、月台的面（車廂的地板也在這個高度）
export const GROUND = -0.75;
// 月台：西東南北的邊
export const PLAT = { x0: -27, x1: 37, z0: -1.3, z1: 3.6 };
// 鐵軌的中線
export const RAIL_Z = -3.4;
export const RAIL_Y = -1.05;
// 看星星的車廂：外面的露臺（porch）、裡面、走道和窗邊
export const CAR = { x0: 5.2, in0: 7.8, in1: 24.2, x1: 26.8, z0: -5.3, z1: -1.5, aisle: -2.75, top: 3.05 };
export const LOCO = { front: -6.4, back: 4.4 };
export const CAR2 = { x0: 27.6, x1: 37.6 };
// 觀星台的木露臺、圓頂
// （跟月台接起來的一小塊是 x 33～37、z 3.6～7.6）
export const TERRACE = { x0: 37, x1: 47.6, z0: 0.6, z1: 11 };
export const DOME = { x: 30.4, z: 12.4, r: 4.5 };
export const HOUSE = { x: -34, z: 5.2, w: 9.2, d: 5 };
export const POND = { x: -24.2, z: 18, rx: 5, rz: 3.5 };

// 島的外圍：北邊是直的，越往南越往內縮，東南角斜斜的
export const NORTH = -1.3;
export const SOUTH = 30;
export function shore(z: number): [number, number] {
  const k = Math.min(1, Math.max(0, (z - NORTH) / (SOUTH - NORTH)));
  const wob = (Math.sin(z * 0.9) * 0.5 + Math.sin(z * 2.3) * 0.2) * smooth(0, 0.2, k);
  return [-47 + 8 * k ** 4 + wob, 44 - 40 * k ** 2.1 + wob * 1.3];
}
export function inland(x: number, z: number): boolean {
  if (z < NORTH || z > SOUTH) return false;
  const [a, b] = shore(z);
  return x > a && x < b;
}
const onDeck = (x: number, z: number) => (x > PLAT.x0 && x < PLAT.x1 && z > PLAT.z0 && z < PLAT.z1) || (x > TERRACE.x0 && x < TERRACE.x1 && z > TERRACE.z0 && z < TERRACE.z1) || (x > 33 && x <= TERRACE.x0 && z >= PLAT.z1 && z < 7.6);

// 上月台的樓梯在 s 哪裡：六階，一階 TREAD 公尺
export const TREAD = 0.42;
export const STAIRS = { from: 24.36, to: 26.46 };
export const RISE = -GROUND / 6;
export const stepY = (s: number): number => (s < STAIRS.from ? GROUND : s >= STAIRS.to ? 0 : GROUND + RISE * (Math.floor((s - STAIRS.from) / TREAD) + 1)) + 0.02;
export const PATH = makePath({
  points: [
    [-39, 24], [-35.6, 19.6], [-31.6, 14.6], [-27.6, 9.8], [-24.4, 6], [-21.6, 3], [-18, 1.3], [-13.5, 0.9], [-9, 0.9], [-4.5, 0.9], [0, 0.9], [2.6, 0.75], [4.4, 0.1], [5.9, -1.3], [7.4, -2.4], [9.2, CAR.aisle],
    [12, CAR.aisle], [16, CAR.aisle], [20, CAR.aisle], [22.8, CAR.aisle], [24.6, -2.4], [26.1, -1.3], [27.6, 0.1], [29.4, 0.8], [32.4, 1.7], [35.6, 3.6], [38.6, 5.2], [42, 5.8], [45.6, 5.8],
  ],
  profile: [[-20, GROUND + 0.1], [STAIRS.from, GROUND + 0.1], [STAIRS.to, 0], [200, 0]],
  halfWidth: (s) => 2.3 - 1.35 * smooth(49.4, 53.6, s) * (1 - smooth(76, 80, s)) + 0.5 * smooth(84, 88, s),
  slope: ({ x, z, base }) => {
    if (onDeck(x, z)) return -0.1;
    if (z < NORTH) return -0.1 - 26 * smooth(-10, -30, z) - 24 * smooth(40, 60, Math.abs(x));
    const [a, b] = shore(z);
    // 離島的邊緣多遠（負的在外面）
    const e = Math.min(x - a, b - x, SOUTH - z);
    const land = GROUND + noise(x * 0.13, z * 0.13) * 0.16 * smooth(0, 4, e);
    return Math.max(base > -0.3 && z < PLAT.z1 + 0.4 ? -0.1 : -99, land - 9 * smooth(-1, -14, e));
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
