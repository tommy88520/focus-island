// 京都・二年坂：坡道口 → 石板坡 → 石階 → 往右轉過彎，八坂塔就在巷子正中央 → 塔下的小空地。往上走是 -z。
import { makePath, noise, smooth } from '../path';

let end = Infinity;
export const PATH = makePath({
  points: [
    [25, 27], [21.2, 20.4], [17.3, 13.7], [12.9, 7.1], [8.2, -0.1], [4.5, -6.8], [2, -13.8], [0.5, -21], [0, -29], [0, -40], [0, -52], [0, -66],
  ],
  // 緩坡、石階（二年坂的石段）、再一段緩坡、塔下是平的
  profile: [[0, 0], [5, 0.25], [24.5, 2.1], [26, 2.18], [34.4, 5], [37, 5.12], [84, 8.3], [88, 8.4], [200, 8.4]],
  // 轉過彎以後寬一點；塔下是空地
  halfWidth: (s) => 2.2 + 0.7 * smooth(42, 51, s) + 3.3 * smooth(86, 90, s) - 6 * smooth(end + 15, end + 17, s),
  // 兩邊都是平平的町；東邊（右）遠一點是東山，西邊慢慢往下
  slope: ({ x, z, near: { lat }, base, d }) => {
    const k = smooth(3, 16, d);
    const far = Math.max(0, d - 12);
    return base - 0.25 + (lat > 0 ? 0.1 : -0.07) * far * k + noise(x * 0.18, z * 0.18) * 0.5 * k;
  },
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

export const STAIRS = { from: 26, to: 34.4 };
// 有房子的一段；甘味處前面的空地；土牆；塔
export const WALLS = { from: -9, to: 87 };
export const YARD = { from: 50, to: 62.6 };
export const GARDEN = { from: 62.9, to: 70 };
export const TOWER_S = LENGTH + 10.2;
// 房子的牆離路中間多遠
export const wallLat = (s: number) => 2.55 + 0.7 * smooth(42, 51, s);
// 石階一格一格踩，坡道是順的
export const STEP = 0.42;
export const stepY = (s: number) => (s > STAIRS.from && s < STAIRS.to ? heightAt(Math.floor(s / STEP) * STEP + STEP / 2) : heightAt(s)) + 0.02;
