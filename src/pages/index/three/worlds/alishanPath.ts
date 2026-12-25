// 阿里山的路線：森林鐵路的木造月台 → 沿著鐵軌走進森林 → 木棧道在巨木之間繞上去 → 神木 → 往左走出森林到觀日台。往山裡走是 -z，觀日台朝 -x（日出的方向）。
import { makePath, noise, smooth } from '../path';
import { makeLine } from '../rail';

// 月台到哪裡、森林步道從哪裡開始、神木前的平台、走出森林、觀日台
export const DECK_END = 26.4;
export const WOODS = { from: 41, to: 91 };
export const PLAZA = { from: 73.5, to: 81.5 };
export const VIEW_S = 97;

// 鐵軌：從起點後面 → 月台旁邊 → 進森林往右彎走
export const TRACK_X = 3.65;
export const TRACK = makeLine([
  [TRACK_X, -0.62, 62], [TRACK_X, -0.62, 40], [TRACK_X, -0.62, 18], [TRACK_X, -0.62, 0], [TRACK_X, -0.62, -14], [4.5, -0.55, -23], [8, -0.4, -32], [15, -0.2, -40], [25, 0.1, -46], [38, 0.4, -50], [54, 0.8, -53], [82, 1.4, -55],
]);
// 懸崖：x 比它小就往下掉進雲海
export const rim = (z: number) => -35.4 + noise(z * 0.11, 3) * 2.6 * smooth(6, 12, Math.abs(z + 57)) + 0.05 * Math.max(0, Math.abs(z + 57) - 10);

let end = Infinity;
export const PATH = makePath({
  points: [
    [0, 20], [0, 11], [0, 2], [0, -7], [-0.2, -14], [-1.6, -21], [-4.6, -27.4], [-5.6, -34], [-2.8, -40.4], [-1.6, -46.6], [-3.4, -52.6], [-8.6, -56.4], [-15.4, -57], [-22, -57], [-29, -57], [-36.4, -57],
  ],
  profile: [[0, 0], [DECK_END, 0], [29, -0.5], [41, -0.45], [50, 0.8], [56, 1.05], [68, 3.3], [73.5, 3.6], [82, 3.6], [91, 4.6], [200, 4.6]],
  halfWidth: (s) => 2.6 - 0.9 * smooth(DECK_END - 0.4, 29, s) - 0.2 * smooth(38, 42, s) + 1.9 * smooth(PLAZA.from - 2, PLAZA.from, s) - 1.8 * smooth(PLAZA.to, PLAZA.to + 2.4, s) + 2.8 * smooth(VIEW_S - 2.4, VIEW_S, s) - 4.4 * smooth(end + 0.3, end + 0.9, s),
  slope: ({ x, z, near: { s, lat }, base, d }) => {
    const deck = 1 - smooth(25.6, 28.6, s);
    const walk = smooth(38, 43, s);
    const k = smooth(0, 3.5, d);
    // 月台下面、棧道兩邊都比走的地方低一點
    let y = base - 0.52 * deck * smooth(0, 0.25, d) - 0.34 * walk * smooth(0, 0.5, d);
    // 右邊過了鐵軌是上坡，左邊慢慢起伏
    const right = lat > 0 ? 1 : 0;
    const away = Math.max(0, d - (right ? 4.6 : 7));
    y += right ? Math.min(17, away * (0.34 - 0.2 * walk)) : Math.min(5, away * 0.07);
    y += (noise(x * 0.17 + 3, z * 0.17) * 0.75 + noise(x * 0.5 + 9, z * 0.5) * 0.24) * k * (1 - 0.85 * deck * (1 - smooth(8, 14, d)));
    // 鐵軌那一條是平的，兩邊慢慢高起來（搭車才不會像走在溝裡）
    const q = TRACK.nearest(x, z);
    if (x > 4) y = Math.min(y, TRACK.at(q.d).y + 0.5 + Math.max(0, q.dist - 2.2) * (0.34 - 0.16 * smooth(8, 24, x)) + noise(x * 0.3, z * 0.3 + 5) * 0.35);
    const flat = 1 - smooth(1.7, 5, q.dist);
    if (flat > 0) y += (TRACK.at(q.d).y - 0.14 - y) * flat;
    // 西邊是懸崖
    const out = rim(z) - x;
    if (out > 0) y -= out * 1.25 * smooth(0, 3, out);
    return Math.max(-34, y);
  },
});
end = PATH.LENGTH;
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 森林有多深（0 是月台、觀日台，1 是霧裡）、走出去多少
export const deepAt = (s: number) => smooth(26, 42, s) * (1 - smooth(86, 96, s));
export const openAt = (s: number) => smooth(85, 96, s);
// 月台、棧道走在木板上；鐵軌旁那一段走在土路上
export const stepY = (s: number) => heightAt(s) + 0.02 - 0.09 * smooth(27.6, 29, s) * (1 - smooth(40.4, 41.4, s));
