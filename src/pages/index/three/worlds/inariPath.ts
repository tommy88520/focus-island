// 千本鳥居的路線和地形：前面是廣場、中間是鳥居隧道、最上面是奧社的空地。往山上走是 -z。
import { makePath, noise, smooth } from '../path';

export const PATH = makePath({
  points: [
    [0, 18], [0, 11], [0, 4], [1.4, -3], [2.8, -10], [1.6, -17.5], [-2.2, -24], [-4.6, -31], [-3.8, -38], [-1, -44], [0.2, -51], [0.2, -62],
  ],
  // 平的地方和石階輪流
  profile: [
    [0, 0], [12.4, 0], [16.6, 1.3], [22, 1.5], [29, 3.7], [35, 3.95], [44, 6.7], [49, 6.95], [59, 9.7], [63, 9.9], [200, 9.9],
  ],
  // 廣場、上面的空地比較寬
  halfWidth: (s) => 1.75 + 5.2 * (1 - smooth(8, 13, s)) + 4.9 * smooth(62, 66, s),
  // 兩邊是山坡（左邊往上、右邊有高有低），奧社後面靠著山
  slope: ({ x, z, near: { s, lat, dist }, base, d, length }) => {
    const k = smooth(0, 3.5, d);
    const left = 0.3 + 0.12 * Math.sin(s * 0.09);
    const right = -0.02 + 0.2 * Math.sin(s * 0.07 + 0.6);
    let slope = lat < 0 ? left : right;
    // 頭尾：廣場外面是平的，奧社後面是山
    const f = Math.abs(lat) / Math.max(0.01, dist);
    if (s > length - 1) slope = slope * f + 0.42 * (1 - f);
    if (s < 1) slope = slope * f * 0.6;
    return base + 0.16 * smooth(0, 0.7, d) + slope * d * k + noise(x * 0.35, z * 0.35) * 0.4 * k + noise(x * 1.1 + 9, z * 1.1) * 0.12 * k;
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 隧道從哪裡開始、到哪裡結束；大鳥居、奧社在哪
export const TUNNEL = { from: 13.5, to: 62 };
export const GATE_S = 9.5;
export const SHRINE_S = LENGTH - 3.4;
