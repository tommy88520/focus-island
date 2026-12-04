// 金門・莒光樓與模範街（獨立地圖，從台北搭國內線飛機過去）：北邊遠遠的是對岸廈門的天際線剪影，東邊是太武山；
// 海面下來是插滿軌條砦的沙灘（一座碉堡、一尊面海的風獅爺），東北角是尚義機場（跑道、停機坪的螺旋槳客機、小航廈）。
// 沿海公路往南：西邊是莒光樓和前面的莒光湖，東邊是模範街一排紅磚拱廊街屋（廣東粥、貢糖、石蚵麵線）。
// 再往南是燕尾脊紅瓦的閩南古厝、得月樓、村口的風獅爺，東南邊是高粱田和吃草的黃牛，最南邊一排木麻黃。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { KINMEN_ITEMS as I } from './cityItems';

export const KM = {
  W: 58,
  H: 44,
  // 天空和海的交界（對岸的天際線站在這條線上）
  horizon: 3.4,
  // 海浪打上沙灘的線、沙灘、沙灘南緣（濱海步道）
  shore: 8.2,
  stakes: 9.9,
  beachEnd: 11.4,
  // 東北角的機場（這條線以東是陸地）
  landX: 36.4,
  runway: { y0: 4.3, y1: 5.7 },
  apron: { y0: 6.4, y1: 10 },
  terminal: { x0: 44, x1: 56.4, line: 11.4 },
  promenade: { y0: 11.4, y1: 12.4 },
  // 沿海公路、人行道
  road: { y0: 12.4, y1: 14.4 },
  walk: { y0: 14.4, y1: 15.2 },
  // 莒光樓（地面線）和前面的莒光湖
  tower: { x: 11.5, line: 21 },
  lake: { x0: 2.4, x1: 20.6, y0: 22, y1: 26.4 },
  // 模範街：街屋的地面線、街道
  street: { x0: 23.8, x1: 49.4, line: 21, y1: 27.4 },
  unit: 3.2,
  // 東西向的小巷
  lane: { y0: 29.2, y1: 30.8 },
  // 閩南聚落：古厝的地面線、前面的埕
  village: { line: 35.4 },
  yard: { x0: 0.6, x1: 26, y0: 35.4, y1: 39.6 },
  houses: [
    { x0: 1, x1: 7.6 },
    { x0: 8, x1: 15.2 },
    { x0: 15.6, x1: 20.4 },
  ],
  deyue: { x0: 21, x1: 25.4 },
  // 高粱田（西邊一小塊是牛吃草的地）
  field: { x0: 32, x1: 57, y0: 32.6, y1: 40.4 },
  pasture: { x0: 32, x1: 40 },
  // 最南邊的木麻黃林
  woods: 41.2,
} as const;

// 模範街的街屋：第幾間是哪家店（從西邊數，0 起算）
export const SHOP_UNITS = { porridge: 1, candy: 4, misua: 6 } as const;
export const unitX0 = (k: number): number => KM.street.x0 + k * KM.unit;

// 座位（12 個，順序 = 座位編號 717–728，不要調換）：
// 莒光湖畔兩張花崗石長椅（背對畫面隔著湖看莒光樓，各 2 位）、模範街廣東粥和石蚵麵線店前兩張矮桌（北邊一位面向畫面、南邊一位背對畫面）、
// 古厝埕前一張長板凳（面向畫面，2 位）、海邊一張長椅（背對畫面看軌條砦和對岸，2 位）
export const LAKE_BENCHES = [7.4, 15.6];
export const LAKE_BENCH_Y = 27.6;
export const STREET_TABLES = [unitX0(SHOP_UNITS.porridge) + KM.unit / 2, unitX0(SHOP_UNITS.misua) + KM.unit / 2];
export const STREET_TABLE_Y = 24.1;
export const YARD_BENCH = { x: 11.6, y: 37.7 };
export const BEACH_BENCH = { x: 18, y: 10.9 };

const pair = (x: number, y: number, facing: CitySeat['facing']): CitySeat[] => [
  { x: x - 0.6, y, facing },
  { x: x + 0.6, y, facing },
];
// 矮桌：北邊坐一個面向畫面、南邊坐一個背對畫面（隔著桌子面對面）
const across = (x: number, y: number): CitySeat[] => [
  { x, y: y - 0.8, facing: 'down' },
  { x, y: y + 0.8, facing: 'up' },
];

export const KINMEN_SEATS: CitySeat[] = [
  ...LAKE_BENCHES.flatMap((x) => pair(x, LAKE_BENCH_Y, 'up')),
  ...STREET_TABLES.flatMap((x) => across(x, STREET_TABLE_Y)),
  ...pair(YARD_BENCH.x, YARD_BENCH.y, 'down'),
  ...pair(BEACH_BENCH.x, BEACH_BENCH.y, 'up'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const shopAt = (k: number): Rect => at(unitX0(k) + 0.3, KM.street.line, unitX0(k) + KM.unit - 0.3, KM.street.line + 0.9);
const shopLabel = (k: number) => ({ x: unitX0(k) + KM.unit / 2, y: KM.street.line - 2.2 });

export const KINMEN_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '廣東粥', 'en-US': 'Cantonese Congee' },
    call: { 'zh-TW': '米熬到化掉、加魚丸肉丸豬肝和蛋，配一根油條！', 'en-US': 'Rice simmered till it melts, with fish balls, pork, liver and egg — dunk a youtiao!' },
    items: [I.kinmenPorridge],
    at: shopAt(SHOP_UNITS.porridge),
    label: shopLabel(SHOP_UNITS.porridge),
  },
  {
    name: { 'zh-TW': '貢糖', 'en-US': 'Gong Candy' },
    call: { 'zh-TW': '花生和麥芽糖捶打出來的貢糖，酥酥的，試吃一塊！', 'en-US': 'Peanuts and malt sugar pounded into flaky gong candy — try a piece!' },
    items: [I.gongCandy],
    at: shopAt(SHOP_UNITS.candy),
    label: shopLabel(SHOP_UNITS.candy),
  },
  {
    name: { 'zh-TW': '石蚵麵線', 'en-US': 'Oyster Misua' },
    call: { 'zh-TW': '手工麵線煮到糊、加金門的小石蚵！', 'en-US': 'Handmade vermicelli cooked silky, topped with tiny Kinmen rock oysters!' },
    items: [I.oysterMisua],
    at: shopAt(SHOP_UNITS.misua),
    label: shopLabel(SHOP_UNITS.misua),
  },
];
