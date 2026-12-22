// 祕境 · 浮雲群島（隱藏地圖）：一整片雲海上漂著幾座大小不一的浮島，島上住著種花、養蜂、放羊的人，
// 熱氣球郵差每天在島和島之間送信。島和島之間用吊橋和會發光的石板步道連起來，底下是走不到的雲海。
// 北邊最高的是瞭望島（石造瞭望塔、小風車、看遠方的長椅）；西邊是樹屋島（大樹、樹上的小屋、樹蔭下的木平台）；
// 東邊是花園島（風鈴架、小池塘流出去的瀑布、羊、兔子、蜂窩）；中間偏南最大的是主島（熱氣球站、三個小吃攤、雲朵長椅）。
// 另外幾座小小的裝飾島會在雲上慢慢浮沉。全部是原創的虛構地方。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { CLOUDISLES_ITEMS as I } from './cityItems';

// 一座浮島：頂面是有一點起伏的橢圓（cx, cy, rx, ry），底下垂著 depth 格深的土石；seed 決定邊緣的起伏
export interface Isle {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  depth: number;
  seed: number;
}

export const CI = {
  W: 56,
  H: 44,
  // 天空和雲海的交界（地平線）
  horizon: 7.2,
  // 四座走得到的島
  isles: {
    look: { cx: 28, cy: 11.4, rx: 9.6, ry: 3.3, depth: 4.4, seed: 3 },
    tree: { cx: 10, cy: 22.2, rx: 8.2, ry: 4.2, depth: 3.7, seed: 7 },
    garden: { cx: 46, cy: 21.4, rx: 7.2, ry: 3.6, depth: 3.1, seed: 11 },
    main: { cx: 28.5, cy: 34.2, rx: 13.6, ry: 5.2, depth: 3.9, seed: 5 },
  } satisfies Record<string, Isle>,
  // 吊橋（南北向）：x 中線、寬、兩端
  bridges: [
    { x: 17.3, y0: 23.3, y1: 32.0 },
    { x: 40.6, y0: 23.2, y1: 32.4 },
  ],
  bridgeHalf: 0.62,
  // 發光的石板步道（斜的，從瞭望島兩邊下來）
  stones: [
    { x0: 19.4, y0: 12.3, x1: 13.4, y1: 19.2, n: 9 },
    { x0: 36.6, y0: 12.3, x1: 43.4, y1: 18.8, n: 9 },
  ],
  // 熱氣球碼頭（主島東邊伸出去的木棧道）和停著的熱氣球（吊籃底的位置）
  dock: { x0: 41.4, x1: 45.2, y0: 33.5, y1: 35.2 },
  balloon: { x: 48.6, y: 36.5 },
  // 熱氣球站的售票亭（兼郵務）
  booth: { x: 37.9, y: 32.1 },
  // 三個小吃攤：地面線、中心
  stallLine: 31.5,
  stalls: { candy: 22.8, fizz: 28.2, bun: 33.4 },
  // 樹屋島的大樹（樹幹底部）、木平台
  trunk: { x: 9.6, y: 21.0 },
  deck: { x0: 5.4, x1: 14.2, y0: 22.4, y1: 25.0 },
  // 瞭望島的石塔、風車、望遠鏡（底部）
  tower: { x: 21.7, y: 11.3 },
  mill: { x: 34.9, y: 11.2 },
  scope: { x: 28.2, y: 9.45 },
  // 花園島：風鈴架（兩根柱子中間）、池塘、瀑布流下去的 x、蜂窩
  chimes: { x: 42.7, y: 20.5 },
  pond: { x: 49.6, y: 21.0, rx: 1.35, ry: 0.65 },
  fall: { x: 48.7 },
  hives: [
    [51.7, 20.6],
    [52.1, 22.0],
  ] as [number, number][],
} as const;

// 島邊緣的起伏（角度 a 上，半徑多乘多少）
export function isleNoise(a: number, seed: number): number {
  return 0.045 * Math.sin(3 * a + seed) + 0.03 * Math.sin(5 * a + seed * 1.7) + 0.014 * Math.sin(9 * a + seed * 0.3);
}

// 站在島上（mx、my 是離邊緣留多少格）
export function onIsle(i: Isle, x: number, y: number, mx = 0.6, my = 0.42): boolean {
  if (Math.abs(x - i.cx) > i.rx - mx) return false;
  const e = isleEdges(i, x);
  return e !== null && y > e.n + my && y < e.s - my;
}

// 某個 x 上，島頂面的北緣、南緣（格）
export function isleEdges(i: Isle, x: number): { n: number; s: number } | null {
  const u = (x - i.cx) / i.rx;
  if (Math.abs(u) >= 1) return null;
  const h = i.ry * Math.sqrt(1 - u * u);
  const aS = Math.atan2(Math.sqrt(1 - u * u), u);
  return { n: i.cy - h * (1 + isleNoise(-aS, i.seed)), s: i.cy + h * (1 + isleNoise(aS, i.seed)) };
}

// 點到線段的距離（格）
export function segDist(x: number, y: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t));
}

// 走得到的地方：四座島、吊橋、石板步道、碼頭
export function walkable(x: number, y: number): boolean {
  const { look, tree, garden, main } = CI.isles;
  if (onIsle(look, x, y) || onIsle(tree, x, y) || onIsle(garden, x, y) || onIsle(main, x, y)) return true;
  if (CI.bridges.some((b) => Math.abs(x - b.x) < CI.bridgeHalf - 0.2 && y > b.y0 && y < b.y1)) return true;
  if (CI.stones.some((s) => segDist(x, y, s.x0, s.y0, s.x1, s.y1) < 0.5)) return true;
  const d = CI.dock;
  return x > d.x0 - 0.5 && x < d.x1 - 0.3 && y > d.y0 + 0.25 && y < d.y1 - 0.1;
}

// 座位（12 個，順序 = 座位編號 849–860，不要調換）：
// 瞭望島北緣兩張看遠方的長椅（背對畫面，各 2 位）、樹屋平台的兩張小桌（各 2 位，面對面）、主島南緣兩張雲朵長椅（各 2 位）
export const LOOK_BENCHES = [25.7, 30.7];
export const LOOK_BENCH_Y = 9.95;
export const TREE_TABLES = [7.6, 11.9];
export const TREE_TABLE_Y = 23.75;
export const CLOUD_BENCHES = [24.3, 32.7];
export const CLOUD_BENCH_Y = 37.6;

const pair = (xs: number[], y: number, facing: CitySeat['facing']): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y, facing },
    { x: x + 0.6, y, facing },
  ]);

export const CLOUDISLES_SEATS: CitySeat[] = [
  ...pair(LOOK_BENCHES, LOOK_BENCH_Y, 'up'),
  ...TREE_TABLES.flatMap((x): CitySeat[] => [
    { x: x - 0.8, y: TREE_TABLE_Y, facing: 'right' },
    { x: x + 0.8, y: TREE_TABLE_Y, facing: 'left' },
  ]),
  ...pair(CLOUD_BENCHES, CLOUD_BENCH_Y, 'down'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const stallAt = (x: number): Rect => at(x - 1.5, CI.stallLine, x + 1.5, CI.stallLine + 1.2);

export const CLOUDISLES_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '棉花雲糖舖', 'en-US': 'Cotton Cloud Candy' },
    call: { 'zh-TW': '剛從天邊捲下來的雲，甜甜的、一口就化掉～', 'en-US': 'Spun fresh from the edge of the sky — sweet, and gone in one bite~' },
    items: [I.cloudCandy],
    at: stallAt(CI.stalls.candy),
    label: { x: CI.stalls.candy, y: CI.stallLine - 4.1 },
  },
  {
    name: { 'zh-TW': '星星汽水攤', 'en-US': 'Star Fizz Stand' },
    call: { 'zh-TW': '昨晚掉下來的小星星泡在汽水裡，喝起來會劈啪響！', 'en-US': 'Little stars that fell last night, steeped in soda — they crackle when you sip!' },
    items: [I.starFizz],
    at: stallAt(CI.stalls.fizz),
    label: { x: CI.stalls.fizz, y: CI.stallLine - 4.1 },
  },
  {
    name: { 'zh-TW': '天空蜂蜜麵包', 'en-US': 'Sky Honey Buns' },
    call: { 'zh-TW': '花園島的蜜蜂採雲上的花，蜂蜜刷在剛出爐的麵包上！', 'en-US': 'Garden Isle bees gather from flowers above the clouds — honey brushed on buns fresh from the oven!' },
    items: [I.skyHoneyBun],
    at: stallAt(CI.stalls.bun),
    label: { x: CI.stalls.bun, y: CI.stallLine - 4.1 },
  },
];
