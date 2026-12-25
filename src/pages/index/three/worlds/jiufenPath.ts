// 九份・豎崎路：基山街口 → 石階（中間兩個平台）→ 最上面往右轉到觀景台。往上走是 -z；東邊（+x）和起點那頭往下就是海。
import { makePath, noise, smooth } from '../path';

// 觀景台的盡頭（路的總長，下面量好填進來）：欄杆外面就沒有平地了
let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 20], [0, 12], [0.6, 4], [0.2, -5], [-1.2, -14], [-1, -23], [0.8, -31], [4, -38], [9.5, -42.5], [17, -44.5], [24, -45],
  ],
  // 石階和平台輪流
  profile: [
    [0, 0], [6, 0], [15, 3.6], [17, 3.7], [25, 6.9], [30.5, 7], [40, 11], [44.5, 11.1], [54, 15], [56, 15.1], [60, 16.5], [200, 16.5],
  ],
  // 街口、觀景台比較寬
  halfWidth: (s) => 2 + 1.6 * (1 - smooth(3, 7, s)) + 2.9 * smooth(61, 66, s) - 3.9 * smooth(end + 1, end + 1.8, s),
  // 西邊（左）往山上、東邊（右）往海邊掉下去；頭尾也往下
  slope: ({ x, z, near: { lat, dist }, base, d }) => {
    const k = smooth(0, 3, d);
    const f = Math.abs(lat) / Math.max(0.01, dist);
    const slope = (lat < 0 ? 0.5 : -0.62) * f - 1.1 * (1 - f);
    return Math.max(-34, base + slope * d * k + noise(x * 0.3, z * 0.3) * 0.5 * k + noise(x * 1.1 + 9, z * 1.1) * 0.12 * k);
  },
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 房子從哪裡到哪裡；東邊沒有房子的小平台；觀景台的長椅
export const WALLS = { from: 7, to: 55 };
export const TERRACE = { from: 25, to: 31 };
export const SEA_Y = -26;
