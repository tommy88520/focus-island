// 高美濕地（台灣，獨立地圖；台鐵到清水站再轉客運）：大甲溪出海口南邊的潮間帶濕地。
// 西邊是泥灘和潮間帶（水窪會倒映天空），木棧道從海堤往西伸進濕地；北邊遠方的海岸線上一整排風力發電機；
// 東邊是海堤、紅白條紋的高美燈塔、入口的攤販區和客運站。潮水漲退是用時間模擬的，不是真的潮汐表。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { GAOMEI_ITEMS as I } from './cityItems';

export const GM = {
  W: 56,
  H: 40,
  // 遠方的海和天空（風車在這條線上）
  horizon: 6,
  // 濕地（泥灘）的範圍：西邊到海堤
  flat: { x0: 0, x1: 38, y0: 6, y1: 40 },
  // 木棧道（從海堤往西伸進潮間帶）
  walk: { x0: 10, x1: 38, y0: 17, y1: 19.6 },
  // 海堤（南北向，堤頂可以走）
  dike: { x0: 38, x1: 41 },
  lighthouse: { x: 47, line: 12 },
  stallY: 25,
  station: { x: 52, line: 34 },
} as const;

// 座位（12 個，順序 = 座位編號 825–836，不要調換）：
// 木棧道長椅 4（面西看夕陽）、海堤 3（面西）、燈塔旁 2（面南）、攤販區桌椅 3（面北）
export const WALK_SEAT_X = [14, 19, 24, 29];
export const WALK_SEAT_Y = 19;
export const DIKE_SEAT_Y = [9, 12, 26];
export const DIKE_SEAT_X = 39.2;
export const LH_SEATS = [
  { x: 44.6, y: 14.4 },
  { x: 49.4, y: 14.4 },
];
export const TABLE_SEAT_X = [44.5, 48, 51.5];
export const TABLE_SEAT_Y = 30.2;

export const GAOMEI_SEATS: CitySeat[] = [
  ...WALK_SEAT_X.map((x): CitySeat => ({ x, y: WALK_SEAT_Y, facing: 'left' })),
  ...DIKE_SEAT_Y.map((y): CitySeat => ({ x: DIKE_SEAT_X, y, facing: 'left' })),
  ...LH_SEATS.map((s): CitySeat => ({ x: s.x, y: s.y, facing: 'down' })),
  ...TABLE_SEAT_X.map((x): CitySeat => ({ x, y: TABLE_SEAT_Y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const STALLS: { x: number }[] = [{ x: 45.5 }, { x: 50.5 }];

export const GAOMEI_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '清水筒仔米糕', 'en-US': 'Qingshui Tube Rice Cake' },
    call: { 'zh-TW': '筒仔米糕，淋上醬汁配魚鬆！', 'en-US': 'Tube rice cake with sauce and fish floss!' },
    items: [I.tubeRiceCake],
    at: at(44.2, GM.stallY, 46.8, GM.stallY + 1.2),
    label: { x: 45.5, y: GM.stallY - 3.1 },
  },
  {
    name: { 'zh-TW': '大甲芋頭酥', 'en-US': 'Dajia Taro Pastry' },
    call: { 'zh-TW': '一層一層的酥皮，包著芋頭餡！', 'en-US': 'Flaky layers wrapped around taro paste!' },
    items: [I.taroPastry],
    at: at(49.2, GM.stallY, 51.8, GM.stallY + 1.2),
    label: { x: 50.5, y: GM.stallY - 3.1 },
  },
];
