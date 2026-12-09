// 野柳 · 地質公園（台灣，獨立地圖；台北搭車到基隆再轉客運）：野柳岬是一條細長伸進海裡的岬角，黃褐色的砂岩海蝕平台上長滿蕈狀岩。
// 北邊是海和天；中間一條岬角從南邊的陸地往北伸進海裡：岬角尖端是長滿樹的小山（野柳燈塔、步道涼亭），往南是仙女鞋、燭台石、
// 俏皮公主、女王頭（排隊拍照的人）、豆腐岩、林添禎塑像、蕈狀岩群，岬角根部是地質公園的入口。
// 西邊是野柳漁港（堤防、港口燈塔、漁船），港邊的海鮮餐廳和鴨肉店；東邊是遊客中心和看海的步道；最南邊是馬路和客運站牌。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { YEHLIU_ITEMS as I } from './cityItems';

export const YL = {
  W: 56,
  H: 44,
  // 天空和海的交界（水平線）
  horizon: 2.4,
  // 岬角尖端
  tipY: 3.6,
  // 南邊陸地的北緣（西邊、中間）；東邊遊客中心前的海岸線
  mainY: 31.5,
  eastCoastY: 29.6,
  // 野柳漁港：港內的水、北邊的堤防（西端是港口燈塔，西邊留一個港口讓漁船進出）
  harbor: { x0: 0, x1: 15.5, y0: 25.4, y1: 31.5 },
  breakwater: { x0: 4, x1: 15.5, y0: 22.4, y1: 25.4 },
  // 港邊的店（地面線）
  shopLine: 37,
  restaurant: { x0: 1, x1: 10.4 },
  duck: { x0: 11.2, x1: 16.8 },
  // 遊客中心
  visitor: { x0: 42, x1: 55.4, line: 37.4 },
  // 地質公園入口（岬角根部）
  gate: { x0: 27.6, x1: 33.4, y: 31.2 },
  // 最南邊的馬路、客運站牌
  road: { y0: 41.4, y1: 44 },
  busStop: { x: 29.6, line: 40.6 },
  // 岬角上的地標
  queen: { x: 30.6, y: 17.6 },
  princess: { x: 25.4, y: 16.4 },
  shoe: { x: 36.4, y: 11.3 },
  candlePool: { x0: 35.4, x1: 40.6, y0: 12, y1: 15.8 },
  tofu: { x0: 21, x1: 25.4, y0: 18.6, y1: 21.8 },
  statue: { x: 40.2, y: 24.6 },
  lighthouse: { x: 35.2, y: 6.2 },
  pavilion: { x: 31.8, y: 9.6 },
  harborLight: { x: 5.2, y: 23.6 },
  // 女王頭的複製品（遊客中心前的廣場）
  replica: { x: 36.2, y: 35.4 },
} as const;

// 岬角的東西兩緣（格）：照關鍵點內插，再加一點不規則的起伏
const CAPE: [number, number, number][] = [
  [3.6, 33.5, 33.5],
  [4.6, 31.2, 36],
  [6.5, 29.4, 37.8],
  [9, 28, 38.6],
  [12, 26.4, 39.6],
  [15, 24.6, 40.2],
  [18, 22.4, 40.6],
  [21, 21, 41.2],
  [24, 19.6, 42],
  [27, 18, 43],
  [29.6, 16.5, 44.4],
  [32, 16, 45],
];
export function capeEdge(y: number): [number, number] {
  if (y < YL.tipY) return [YL.queen.x, YL.queen.x];
  let k = 0;
  while (k < CAPE.length - 2 && (CAPE[k + 1]?.[0] ?? 0) < y) k += 1;
  const a = CAPE[k] ?? [0, 0, 0];
  const b = CAPE[k + 1] ?? a;
  const t = Math.min(1, Math.max(0, (y - a[0]) / Math.max(0.01, b[0] - a[0])));
  const wig = y > 4.6 ? 1 : (y - YL.tipY) / 1;
  const xl = a[1] + (b[1] - a[1]) * t - (0.35 * Math.sin(y * 1.7) + 0.22 * Math.sin(y * 4.3 + 1)) * wig;
  const xr = a[2] + (b[2] - a[2]) * t + (0.3 * Math.sin(y * 1.9 + 2) + 0.2 * Math.sin(y * 3.7)) * wig;
  return [xl, xr];
}

// 走得到的陸地（岬角、堤防、港邊、南邊陸地、東邊步道）
export function onLand(x: number, y: number, inset = 0): boolean {
  if (x < 0 || x > YL.W || y > YL.H) return false;
  if (y >= YL.mainY + inset) return true;
  if (x >= capeEdge(YL.eastCoastY)[1] - 0.6 && y >= YL.eastCoastY + inset) return true;
  if (y < YL.tipY + inset) return false;
  const [xl, xr] = capeEdge(y);
  if (x > xr - inset) return false;
  if (y >= YL.breakwater.y0 + inset) {
    if (x < YL.breakwater.x0 + inset) return false;
    if (y <= YL.breakwater.y1 - inset) return true;
    return x >= YL.harbor.x1 + inset;
  }
  return x >= xl + inset;
}

// 座位（12 個，順序 = 座位編號 789–800，不要調換）：
// 遊客中心前看海的長椅 3、女王頭觀景區的石椅 3（排隊拍照的旁邊）、野柳漁港堤防 3、岬角步道的涼亭 3
export const SEA_BENCH_Y = 31.3;
export const SEA_BENCH_X = [46.6, 49.8, 53];
export const QUEEN_SEAT_Y = 21.8;
export const QUEEN_SEAT_X = [26.4, 27.9, 29.4];
export const DIKE_SEAT_Y = 23.5;
export const DIKE_SEAT_X = [7.6, 9.8, 12];
export const PAVILION_SEAT_Y = 9.5;
export const PAVILION_SEAT_X = [30.6, 31.8, 33];

export const YEHLIU_SEATS: CitySeat[] = [
  ...SEA_BENCH_X.map((x): CitySeat => ({ x, y: SEA_BENCH_Y, facing: 'up' })),
  ...QUEEN_SEAT_X.map((x): CitySeat => ({ x, y: QUEEN_SEAT_Y, facing: 'up' })),
  ...DIKE_SEAT_X.map((x): CitySeat => ({ x, y: DIKE_SEAT_Y, facing: 'up' })),
  ...PAVILION_SEAT_X.map((x): CitySeat => ({ x, y: PAVILION_SEAT_Y, facing: 'down' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const midX = (r: { x0: number; x1: number }) => (r.x0 + r.x1) / 2;

export const YEHLIU_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '漁港海鮮餐廳', 'en-US': 'Harbour Seafood Restaurant' },
    call: { 'zh-TW': '萬里蟹現撈現蒸，蟹膏滿滿！', 'en-US': 'Wanli crabs, fresh off the boat and steamed — full of roe!' },
    items: [I.wanliCrab],
    at: at(midX(YL.restaurant) - 1.8, YL.shopLine, midX(YL.restaurant) + 1.8, YL.shopLine + 1.2),
    label: { x: midX(YL.restaurant), y: YL.shopLine - 3 },
  },
  {
    name: { 'zh-TW': '金山鴨肉', 'en-US': 'Jinshan Duck' },
    call: { 'zh-TW': '鴨肉切盤，沾一點醬油膏！', 'en-US': 'Sliced duck with a dab of thick soy sauce!' },
    items: [I.jinshanDuck],
    at: at(midX(YL.duck) - 1.6, YL.shopLine, midX(YL.duck) + 1.6, YL.shopLine + 1.2),
    label: { x: midX(YL.duck), y: YL.shopLine - 3.9 },
  },
  {
    name: { 'zh-TW': '萬里蟹小攤', 'en-US': 'Wanli Crab Cart' },
    call: { 'zh-TW': '整隻蒸好的萬里蟹，邊走邊吃！', 'en-US': 'A whole steamed Wanli crab to go!' },
    items: [I.wanliCrab],
    at: at(22.4 - 1.3, 37.6, 22.4 + 1.3, 38.6),
    label: { x: 22.4, y: 37.6 - 2.9 },
  },
];
export const CRAB_CART = { x: 22.4, y: 37.6 };
