// 魔法世界 · 浮空書院（隱藏地圖：在 F1 月台推畫著彎月的磁磚牆進來）：雲海上的一座浮空島，主角是書院的大書塔。
// 北邊是黃昏到星空的天空（大月亮、極光、遠方的小浮空島和瀑布），島的北緣東邊是看月亮的星空露台；
// 中間是大書塔（外牆一層層書架、塔頂會轉的星星，書在塔邊飛），塔前是閱覽長桌；西邊是星光大樹和水晶占卜亭，
// 東邊是星象儀廣場（星座地磚）；南邊是三家店（星光可可屋、月亮餅乾烤爐、冒泡魔藥鋪），西南角是回台北的傳送陣；
// 南緣過一座小吊橋是雲海小島。全部是原創的虛構地方。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { MAGIC_ITEMS as I } from './cityItems';

export const MG = {
  W: 56,
  H: 44,
  // 島的北緣（再往北是天空和雲）、南緣（下面是懸崖和雲海）、東西兩邊
  rimN: 10.4,
  rimS: 36.8,
  rimW: 2.3,
  rimE: 53.7,
  // 能走的範圍（離邊緣留一點）
  walk: { x0: 2.9, x1: 53.1, y0: 11.3, y1: 36.0 },
  // 大書塔：地面線、中心、底座寬
  tower: { x: 28, line: 18.2, x0: 22, x1: 34 },
  // 塔前的廣場、東西向的大步道、南邊的商店街
  court: { x0: 19.5, x1: 36.5, y0: 17.8, y1: 25 },
  prom: { y0: 25, y1: 28.2 },
  market: { x0: 13.5, x1: 43, y0: 30.2, y1: 32.6 },
  // 星光大樹、星空池、大書堆、水晶占卜亭（東南角）、傳送陣
  tree: { x: 8, line: 16.8 },
  pond: { x: 7.4, y: 22.2, rx: 3.4, ry: 1.6 },
  bookStack: { x: 16.6, line: 16.8 },
  tent: { x: 47.5, line: 33.6 },
  portal: { x: 8.5, y: 32.4 },
  // 星象儀廣場（星座地磚的圓）
  orrery: { x: 46.5, line: 23.4, cy: 22.6, r: 4.6 },
  // 星空露台（東北角的木平台）
  deck: { x0: 39.5, x1: 53.4, y0: 10.6, y1: 14 },
  // 三家店：地面線、中心
  shopLine: 30.2,
  shops: { cocoa: 18.5, cookie: 27.5, potion: 36.5 },
  // 吊橋、雲海小島
  bridge: { x0: 46.4, x1: 48.6 },
  islet: { x0: 43.6, x1: 53.4, y0: 39.2, y1: 42.3 },
} as const;

// 座位（12 個，順序 = 座位編號 753–764，不要調換）：
// 書塔閱覽區兩張長桌（各 2 位）、星空露台兩張長椅（背對畫面看月亮，各 2 位）、星光大樹下的石椅（2 位）、雲海小島的長椅（2 位）
export const READ_TABLES = [23.2, 32.8];
export const READ_TABLE_Y = 22.6;
export const MOON_BENCHES = [43, 49.6];
export const MOON_BENCH_Y = 12.2;
export const TREE_BENCH = { x: 8, y: 18.7 };
export const ISLET_BENCH = { x: 48.5, y: 41.3 };

const pair = (xs: number[], y: number, facing: CitySeat['facing']): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y, facing },
    { x: x + 0.6, y, facing },
  ]);

export const MAGIC_SEATS: CitySeat[] = [
  ...pair(READ_TABLES, READ_TABLE_Y - 0.7, 'down'),
  ...pair(MOON_BENCHES, MOON_BENCH_Y, 'up'),
  ...pair([TREE_BENCH.x], TREE_BENCH.y, 'down'),
  ...pair([ISLET_BENCH.x], ISLET_BENCH.y, 'down'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const shopAt = (x: number): Rect => at(x - 1.6, MG.shopLine, x + 1.6, MG.shopLine + 1.3);

export const MAGIC_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '星光可可屋', 'en-US': 'Starlight Cocoa House' },
    call: { 'zh-TW': '加一匙星星糖，喝了會暖到心裡喔！', 'en-US': 'A spoonful of star sugar — warms you right to the heart!' },
    items: [I.starCocoa],
    at: shopAt(MG.shops.cocoa),
    label: { x: MG.shops.cocoa, y: MG.shopLine - 5.1 },
  },
  {
    name: { 'zh-TW': '月亮餅乾烤爐', 'en-US': 'Moon Cookie Oven' },
    call: { 'zh-TW': '剛出爐的彎月餅乾，滿月那天會變圓喔！', 'en-US': 'Crescent cookies fresh from the oven — round ones on full-moon nights!' },
    items: [I.moonCookie],
    at: shopAt(MG.shops.cookie),
    label: { x: MG.shops.cookie, y: MG.shopLine - 4.6 },
  },
  {
    name: { 'zh-TW': '冒泡魔藥鋪', 'en-US': 'Bubbling Potion Shop' },
    call: { 'zh-TW': '專注專用氣泡魔藥茶，咕嘟咕嘟，一口提神！', 'en-US': 'Fizzy potion tea for focus — blub blub, one sip and you’re awake!' },
    items: [I.potionTea],
    at: shopAt(MG.shops.potion),
    label: { x: MG.shops.potion, y: MG.shopLine - 5.1 },
  },
];
