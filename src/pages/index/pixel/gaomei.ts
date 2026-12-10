// 高美濕地（台灣，獨立地圖；台鐵到清水站再轉客運）：大甲溪出海口南邊的潮間帶濕地，看夕陽的地方。
// 西邊是泥灘和潮間帶（潮溝、水窪映著天空、一叢叢雲林莞草、招潮蟹、白鷺鷥），木棧道從海堤往西伸進濕地，盡頭是看夕陽的平台；
// 北邊遠方的海岸線上一整排風力發電機；東邊是海堤（堤腳堆著消波塊）、紅白條紋的高美燈塔、遊客服務站、
// 入口的攤販區和桌椅、停車場、客運站。潮水漲退是用時間模擬的（不是真的潮汐表）。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { GAOMEI_ITEMS as I } from './cityItems';

export const GM = {
  W: 56,
  H: 40,
  // 地平線（北邊遠方的海、對岸和風車；這條線以北走不到）
  horizon: 6,
  // 泥灘（西邊到海堤腳）；堤腳的消波塊
  flat: { x0: 0, x1: 38 },
  tetra: { x0: 36.2, x1: 38 },
  // 海堤（南北向，堤頂是步道）
  dike: { x0: 38, x1: 41.4 },
  // 木棧道（從海堤往西伸進潮間帶），盡頭是看夕陽的平台
  walk: { x0: 12, x1: 38, y0: 17, y1: 19.6 },
  deck: { x0: 4.6, x1: 12, y0: 15, y1: 21.6 },
  // 東邊
  lighthouse: { x: 47.5, line: 13 },
  hut: { x0: 50.6, x1: 55.6, line: 11.2 },
  sign: { x: 43.6, line: 21.8 },
  stallY: 25.6,
  parking: { x0: 42.2, x1: 49.2, y0: 32.2, y1: 37.4 },
  road: { y0: 37.6, y1: 40, exitX0: 43.4, exitX1: 45.8 },
  busStop: { x: 52.8, line: 35.8 },
} as const;

// 座位（12 個，順序 = 座位編號 825–836，不要調換）：
// 木棧道盡頭平台的長椅 4（面西看夕陽）、海堤上的長椅 3（面西看濕地）、燈塔旁的長椅 2（面南）、攤販區的桌椅 3（面北對著桌子）
export const DECK_SEATS: { x: number; y: number }[] = [
  { x: 7.4, y: 16.8 },
  { x: 7.4, y: 20.5 },
  { x: 10.2, y: 16.8 },
  { x: 10.2, y: 20.5 },
];
export const DIKE_SEAT_X = 39.1;
export const DIKE_SEAT_Y = [9.6, 13.4, 28.4];
export const LH_SEATS: { x: number; y: number }[] = [
  { x: 45.2, y: 16.2 },
  { x: 49.8, y: 16.2 },
];
export const TABLE_SEAT_X = [44.6, 48.2, 51.8];
export const TABLE_SEAT_Y = 30;

export const GAOMEI_SEATS: CitySeat[] = [
  ...DECK_SEATS.map((s): CitySeat => ({ x: s.x, y: s.y, facing: 'left' })),
  ...DIKE_SEAT_Y.map((y): CitySeat => ({ x: DIKE_SEAT_X, y, facing: 'left' })),
  ...LH_SEATS.map((s): CitySeat => ({ x: s.x, y: s.y, facing: 'down' })),
  ...TABLE_SEAT_X.map((x): CitySeat => ({ x, y: TABLE_SEAT_Y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 攤販區的兩台攤車（檯面前緣中間，格）
export const STALLS: { x: number; kind: 'rice' | 'taro' }[] = [
  { x: 46.6, kind: 'rice' },
  { x: 51.6, kind: 'taro' },
];

export const GAOMEI_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '清水筒仔米糕', 'en-US': 'Qingshui Tube Rice Cake' },
    call: { 'zh-TW': '筒仔米糕現蒸的，淋上醬汁、撒點魚鬆！', 'en-US': 'Freshly steamed tube rice cake — with sauce and fish floss on top!' },
    items: [I.tubeRiceCake],
    at: at(45.3, GM.stallY, 47.9, GM.stallY + 1.2),
    label: { x: 46.6, y: GM.stallY - 2.7 },
  },
  {
    name: { 'zh-TW': '大甲芋頭酥', 'en-US': 'Dajia Taro Pastry' },
    call: { 'zh-TW': '一層一層的酥皮包著芋頭餡，看夕陽配剛好！', 'en-US': 'Flaky layers around sweet taro paste — perfect with the sunset!' },
    items: [I.taroPastry],
    at: at(50.3, GM.stallY, 52.9, GM.stallY + 1.2),
    label: { x: 51.6, y: GM.stallY - 2.7 },
  },
];
