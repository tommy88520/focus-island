// 基隆港（獨立地圖，從台北車站搭台鐵到基隆）：站在港口最裡面（海洋廣場）往北看整個內港。
// 由北往南：
// - 遠景：西邊虎仔山的白色「KEELUNG」大字（晚上會變色）、山腳的貨櫃起重機；中間是港口出海口、海平線上的基隆嶼；
//   東邊是中正公園的山，山上坐著白色的觀音大佛，山坡一路延伸到地圖東邊，主普壇蓋在半山腰。
// - 內港：遊港船、拖船、引水船來來去去，老鷹在港口上空盤旋；東岸碼頭停著一艘大郵輪（郵輪碼頭可以搭船去澎湖、小琉球、綠島）。
// - 港邊：西邊是看 KEELUNG 字的長椅、陽明海洋文化藝術館（1915 年的洋樓）和門口的咖啡座；中間是海洋廣場的木頭階梯（面向港口坐）；
//   東邊是東岸旅客中心和郵輪前的候船長椅。
// - 忠一路（車流）；南邊是台鐵基隆車站、港邊小吃攤和咖啡亭、基隆塔（天空步道連到主普壇）、一排騎樓老街屋。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { KEELUNG_ITEMS as I } from './cityItems';

export const KP = {
  W: 56,
  H: 40,
  // 遠景：海平線、兩邊的山腳（再往南是港裡的水）
  horizon: 2.6,
  hillFoot: 7,
  westHill: { x1: 21 },
  eastHill: { x0: 36 },
  // 東邊中正公園的山坡（x 從 eastSlope 往東都是山），一直延伸到忠一路北邊的人行道
  eastSlope: 49.4,
  slopeY1: 26.4,
  // 內港的水：從山腳到碼頭邊
  quay: 18.6,
  // 港邊：木棧道（西半）、郵輪碼頭的水泥地（東半）
  boardwalk: { x1: 26, y1: 20.2 },
  // 海洋廣場的木頭階梯（三階，往北面向港口）、階梯南邊的廣場
  steps: { x0: 11, x1: 25.6, y0: 20.2, y1: 24.4 },
  plazaY1: 26.4,
  // 陽明海洋文化藝術館（地面線）、門口的咖啡座
  museum: { x0: 0.3, x1: 7.3, line: 26.4 },
  cafe: { x: 9.2, y: 25.6 },
  // 東岸旅客中心（地面線）、停靠的郵輪（吃水線）、舷梯
  terminal: { x0: 30, x1: 44.6, line: 26.4 },
  ship: { x0: 27.2, x1: 48.8, water: 18.5 },
  gangwayX: 41.4,
  // 主普壇（半山腰，地面線）
  altar: { x0: 50.4, x1: 55.8, line: 23.8 },
  // 忠一路、兩邊的人行道
  walkN: 26.4,
  road: { y0: 27, y1: 29.4 },
  walkS: 30.2,
  // 基隆車站（地面線）、站前廣場
  station: { x0: 0.6, x1: 18.4, line: 35.6 },
  // 小吃攤、咖啡亭
  cartY: 34.2,
  kiosk: { x0: 36.2, x1: 40.4, line: 34.4 },
  // 基隆塔（塔腳中間、地面線、塔高 px）
  tower: { x: 46.7, line: 33.6, h: 163 },
  // 南邊一排騎樓老街屋（地面線）
  housesX0: 20,
  housesLine: 40,
} as const;

type Text2 = { 'zh-TW': string; 'en-US': string };

// 店：三台小吃攤（小卷米粉、鹹湯圓、碳烤小卷）＋港邊的咖啡亭
export const CARTS: { x: number; name: string; awning: string; food: string[]; shop: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  {
    x: 23.6,
    name: '小卷米粉',
    awning: '#1f6fb8',
    food: ['#f2e6c8', '#e8a070', '#f2e6c8'],
    shop: {
      name: { 'zh-TW': '港邊小卷米粉', 'en-US': 'Harbor Squid Vermicelli' },
      call: { 'zh-TW': '新鮮小卷配細米粉，湯頭清甜，撒一把芹菜珠！', 'en-US': 'Fresh baby squid in thin rice noodles — sweet, clear broth with chopped celery!' },
      items: [I.squidVermicelli],
    },
  },
  {
    x: 28.2,
    name: '鹹湯圓',
    awning: '#c0392b',
    food: ['#f4f1e8', '#7a9a3a', '#f4f1e8'],
    shop: {
      name: { 'zh-TW': '鹹湯圓老攤', 'en-US': 'Savory Tangyuan Stall' },
      call: { 'zh-TW': '包肉的鹹湯圓，加茼蒿、油蔥，下雨天來一碗最暖！', 'en-US': 'Meat-filled tangyuan with crown daisy and fried shallots — perfect on a rainy Keelung day!' },
      items: [I.saltyTangyuan],
    },
  },
  {
    x: 32.8,
    name: '碳烤小卷',
    awning: '#d97a1a',
    food: ['#e8c8a0', '#b8442a', '#e8c8a0'],
    shop: {
      name: { 'zh-TW': '碳烤小卷', 'en-US': 'Charcoal-Grilled Squid' },
      call: { 'zh-TW': '整隻小卷刷醬烤得香香的，邊走邊吃看郵輪！', 'en-US': 'Whole baby squid brushed with sauce and grilled — snack while you watch the cruise ship!' },
      items: [I.grilledSquid],
    },
  },
];
export const KIOSK = {
  name: { 'zh-TW': '港邊咖啡亭', 'en-US': 'Harbor Coffee Kiosk' },
  call: { 'zh-TW': '雨港天氣多變，來杯冰咖啡或紅茶，帶去海洋廣場看船！', 'en-US': 'The Rain Port’s weather changes fast — grab an iced coffee or black tea and watch the ships!' },
  items: [I.icedCoffee, I.blackTea],
};

// 座位（12 個，順序 = 座位編號 681–692，不要調換）：
// 海洋廣場木頭階梯（6 位，兩排錯開，面向港口）、陽明館門口咖啡座（2 位，面向畫面）、
// 郵輪前的候船長椅（2 位，面向郵輪）、西邊港邊長椅（2 位，面向對岸虎仔山的 KEELUNG 字）
export const STEP_ROWS: { y: number; xs: number[] }[] = [
  { y: 21.9, xs: [13.4, 17.8, 22.2] },
  { y: 23.6, xs: [15.6, 20, 24.2] },
];
export const CAFE_SEATS = [8.5, 9.9];
export const CAFE_Y = 25.3;
export const SHIP_BENCH = { x: 36.6, y: 21.5 };
export const WEST_BENCH = { x: 3.2, y: 20 };

const pairUp = (b: { x: number; y: number }): CitySeat[] => [
  { x: b.x - 0.6, y: b.y, facing: 'up' },
  { x: b.x + 0.6, y: b.y, facing: 'up' },
];

export const KEELUNGPORT_SEATS: CitySeat[] = [
  ...STEP_ROWS.flatMap((r) => r.xs.map((x): CitySeat => ({ x, y: r.y, facing: 'up' }))),
  ...CAFE_SEATS.map((x): CitySeat => ({ x, y: CAFE_Y, facing: 'down' })),
  ...pairUp(SHIP_BENCH),
  ...pairUp(WEST_BENCH),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const kioskMid = (KP.kiosk.x0 + KP.kiosk.x1) / 2;

export const KEELUNGPORT_SHOPS: CityShop[] = [
  ...CARTS.map((s): CityShop => ({ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(s.x - 1.3, KP.cartY, s.x + 1.3, KP.cartY + 1), label: { x: s.x, y: KP.cartY - 2.8 } })),
  { name: KIOSK.name, call: KIOSK.call, items: KIOSK.items, at: at(kioskMid - 1.6, KP.kiosk.line, kioskMid + 1.6, KP.kiosk.line + 1.1), label: { x: kioskMid, y: KP.kiosk.line - 3.6 } },
];

// 東邊中正公園的山坡西緣（往東都是山）：上面陡一點、靠近人行道緩一點
export function slopeEdge(y: number): number {
  return KP.eastSlope + Math.sin(y * 0.8) * 0.25 + Math.max(0, (y - 20) * 0.08);
}
