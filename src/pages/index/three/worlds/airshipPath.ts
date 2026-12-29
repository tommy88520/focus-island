// 蒸汽飛空港的路線：候船大廳（玻璃拱頂）→ 港口廣場（鍋爐、齒輪咖啡館、羅盤、登船口）→ 舷梯 → 晨星號的甲板，盡頭是船頭的舵輪。往前走是 -z，上了甲板往左轉（-x）。
import { makePath, smooth } from '../path';

// 候船大廳：半寬、牆多高（拱頂從這裡開始，半徑就是半寬）、後牆和正面的 z、一格多深
export const HALL = { half: 8, wall: 4.2, z0: 8.6, z1: -22, bays: 10 } as const;
// 鐘塔：塔身中心、半寬；一樓咖啡館的範圍（正面朝 +x 整片打開）、屋簷
export const TOWER = { x: -12.4, z: -37, half: 3.6, top: 20.4, clock: 15.7 } as const;
export const CAFE = { x0: -16.4, x1: -8, z0: -30.8, z1: -43.2, h: 4.5 } as const;
export const BOILER = { x: -10.2, z: -26.2 } as const;
export const MAST = { x: -26, z: -61 } as const;
// 平台（往下看是鐵架）：[x0, x1, z 靠近起點那邊, z 遠的那邊]
export const SLABS = [[-11.5, 11.5, 12, -24], [-22, 9, -24, -61], [9, 16.5, -47.3, -61], [-30, -22, -52, -65.5]] as const;
// 大飛空艇：甲板高度、中線、船尾到船頭、半寬；氣囊的中心、半長、半徑
export const SHIP = { y: 2.8, z: -72.5, x0: 21.5, x1: -20.5, half: 3.75, bag: { x: 1, y: 19.4, len: 24.5, r: 6.8 } } as const;
export const GANG = { x: 11.5, z0: -60, z1: -69, half: 1.55, s0: 0, s1: 0 };
export const CABIN = { x0: 16.4, x1: 20.4 } as const;
export const HELM = { x: -17.4 } as const;
// 接駁小艇停的地方（船身中間、甲板跟平台一樣高）、上船的地方
export const DOCK = { x: 11.1, z: -43.2, gate: { x: 6.7, z: -43.2 } } as const;
export const CLOUD_Y = -17.5;

const profile: [number, number][] = [[0, 0]];
export const PATH = makePath({
  points: [
    [0, 0], [0, -6], [0, -12], [0, -18], [0, -22.5], [-1.7, -28], [-3.8, -33], [-3.9, -38.2], [-1, -43], [3.4, -47.2], [7.4, -51.6], [10.6, -56],
    [GANG.x, GANG.z0], [GANG.x, -64.5], [GANG.x, GANG.z1], [10.9, -71.2], [8.8, SHIP.z], [4, SHIP.z], [-2, SHIP.z], [-8, SHIP.z], [-13, SHIP.z], [-17, SHIP.z],
  ],
  profile,
  halfWidth: (s) => {
    const land = 4 + 0.15 * smooth(20, 26, s);
    if (s < GANG.s0) return land + (1.62 - land) * smooth(GANG.s0 - 9, GANG.s0 - 0.6, s);
    if (s < GANG.s1) return 1.62;
    return 1.62 + 0.95 * smooth(GANG.s1 + 0.3, GANG.s1 + 4.5, s);
  },
  // 鏡頭用的「地面」：到平台外面也跟路一樣高（畫出來的平台另外算）
  slope: ({ base }) => base,
});
GANG.s0 = PATH.nearest(GANG.x, GANG.z0).s;
GANG.s1 = PATH.nearest(GANG.x, GANG.z1).s;
profile.push([GANG.s0, 0], [GANG.s1, SHIP.y], [400, SHIP.y]);
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 晨星號輕輕上下飄：船（shader）和站在上面的人用同一個數字；舷梯靠平台那頭不動、靠船那頭跟著動
export const bob = { value: 0 };
export const bobAt = (t: number) => Math.sin(t * 0.7) * 0.032 + Math.sin(t * 1.13 + 1) * 0.013;
export const BOB = `transformed.y += uBob * clamp((${GANG.z0.toFixed(2)} - position.z) / ${(GANG.z0 - GANG.z1).toFixed(2)}, 0., 1.);`;
export function stepY(s: number): number {
  const k = Math.min(1, Math.max(0, (s - GANG.s0) / (GANG.s1 - GANG.s0)));
  return (SHIP.y + bob.value) * k + 0.03;
}
// 甲板的半寬（x 是船身的位置）：船頭收尖、船尾稍微收一點
export function beamAt(x: number): number {
  const bow = Math.min(1, Math.max(0, (-8 - x) / (-8 - SHIP.x1)));
  const aft = Math.min(1, Math.max(0, (x - 15) / (SHIP.x0 - 15)));
  return SHIP.half * Math.max(0.02, 1 - bow ** 2.3) ** 0.8 * (1 - 0.2 * aft * aft);
}
