// 札幌：大通公園的雪地步道（正前方是電視塔）→ 往右轉進薄野的霓虹街 → 往左轉進拉麵橫丁的窄巷 → 盡頭的「味噌」拉麵店。往裡走是 -z。
import { makePath, noise, smooth } from '../path';

// 街從哪裡開始、巷子的入口（牌樓）；巷子筆直往 -z
export const STREET_FROM = 47;
export const ALLEY_FROM = 83;
export const ALLEY_X = 32.5;
// 店面離巷子中間多遠
export const FRONT = 2.35;

export const TOWER = { x: 0, z: -71, half: 7 };
export const FOUNTAIN = { x: 9.4, z: -1.5, r: 2.5 };
export const CART = { x: -5.6, z: 8.2 };
export const HALL = { x: -10.2, z: -12.5 };
export const OWL = { x: 6.6, z: -14.5 };
export const BENCHES = [{ x: 3.15, z: 5 }, { x: -3.15, z: -4.4 }] as const;
// 雪掃掉、踩平的地方
const CLEAR: readonly (readonly [number, number, number])[] = [
  [BENCHES[0].x, BENCHES[0].z, 1.25], [BENCHES[1].x, BENCHES[1].z, 1.25], [CART.x, CART.z, 2.1], [FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 0.5], [HALL.x, HALL.z, 3.6], [OWL.x, OWL.z, 1.5], [TOWER.x, TOWER.z, TOWER.half + 3],
];

export const PATH = makePath({
  points: [
    [0, 22], [0, 14], [0, 5], [0, -4], [0.2, -13], [2.2, -20.5], [7, -25.6], [13.5, -27.5], [20.5, -27.7], [27, -28.8], [31.2, -32.6], [32.5, -38.5], [32.5, -46], [32.5, -54], [32.5, -62], [32.5, -69],
  ],
  profile: [[0, 0], [200, 0]],
  // 公園、街上寬，巷子窄
  halfWidth: (s) => 3.1 + 0.6 * (1 - smooth(4, 9, s)) - 1.1 * smooth(ALLEY_FROM - 3.5, ALLEY_FROM, s),
  slope: ({ x, z, near: { s, lat }, base, d: away }) => {
    // 起點後面一樣是步道
    const d = s < 0 ? Math.max(0, Math.abs(lat) - 3.7) : away;
    // 街上和巷子是平的；公園的步道兩邊堆著雪，再過去是起起伏伏的雪地
    const town = Math.max(smooth(8, 12.5, x) * smooth(-6, -14, z), smooth(13, 17, x));
    let open = 1 - town;
    for (const [cx, cz, r] of CLEAR) open *= smooth(r, r + 1.1, Math.hypot(x - cx, z - cz));
    const bank = 0.46 * smooth(0, 0.7, d) * (1 - 0.5 * smooth(1, 3.2, d));
    const drift = (0.2 + noise(x * 0.17, z * 0.17) * 0.36 + noise(x * 0.5 + 9, z * 0.5) * 0.14 + noise(x * 1.3, z * 1.3 + 4) * 0.045) * smooth(0.3, 3, d);
    const lump = noise(s * 0.9, lat > 0 ? 3 : 8) * 0.14 * smooth(0, 0.7, d) * (1 - smooth(1.5, 3, d));
    return base + (bank + drift + lump) * open + (0.03 + noise(x * 0.8, z * 0.8) * 0.05) * (1 - open);
  },
});
export const { LENGTH, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 盡頭那家店的吧台在 s = LENGTH；人走到這裡為止
export const END = LENGTH - 1.55;
// 屋簷下（巷子兩邊、盡頭）：不下雪、不積雪
export const EAVE = 1.42;
export const SHELTERS = [
  { x0: ALLEY_X - 9, x1: ALLEY_X - EAVE, z0: -71, z1: -39.6, y: 2.42 },
  { x0: ALLEY_X + EAVE, x1: ALLEY_X + 9, z0: -71, z1: -39.6, y: 2.42 },
  { x0: ALLEY_X - 4, x1: ALLEY_X + 4, z0: -75, z1: -68.0, y: 2.5 },
];
