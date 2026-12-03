// 屏東海生館（國立海洋生物博物館，屏東車城後灣；獨立地圖，高鐵到左營、轉墾丁快線客運過來）：以室內的水族館為主。
// 由北往南：
// - 北邊一排靠北牆的大水族箱：西邊是台灣水域館（一整面高高的水族箱牆，從高山溪流、河口一路到珊瑚礁和大洋），
//   東邊是世界水域館（古代沉船、白鯨、極地企鵝）。水族箱前是寬寬的參觀走道，有面向水族箱的長椅。
// - 中間是珊瑚王國館：一個大水池，中間穿過一條透明的海底隧道（東西向，人可以走），頭上和兩邊都是水，魚、魟魚、鯊魚游過去；
//   東邊是大洋池（主水族箱），前面是階梯座位（大家坐著看魚群），每 5 分鐘有一場潛水員餵食秀（照真實時間）。
//   西邊一條走廊把北邊的展館和南邊的大廳接起來。
// - 南邊是大廳（紀念品店、天花板吊著的鯨鯊模型、水母圓柱缸），南牆是正門（藍色波浪的屋簷）。
// - 館外：入口廣場（鯨魚噴水池）、海生館客運站、車城小吃攤、東南邊的龜山；再往南是濱海公路、海邊步道（看海的長椅）、後灣的海。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { AQUARIUM_ITEMS as I, KENTING_ITEMS } from './cityItems';

export const AQ = {
  W: 56,
  H: 46,
  // 北牆的水族箱（立面：從 top 到地面線 floor）
  tankTop: 0.8,
  tankFloor: 6.4,
  taiwanTank: { x0: 1, x1: 25.4 },
  wreckTank: { x0: 27.6, x1: 36 },
  belugaTank: { x0: 36.6, x1: 47 },
  penguinTank: { x0: 47.6, x1: 55.4 },
  // 企鵝區：上面是冰岩（企鵝走路），下面是水
  iceLine: 3.5,
  // 北邊展館跟珊瑚王國館之間的隔牆（有兩個開口）
  wallA: { y0: 11, y1: 11.9 },
  // 珊瑚王國館：大水池（俯視），中間一條東西向的海底隧道
  pool: { x0: 6, x1: 36, y0: 11.9, y1: 22.6 },
  tunnel: { y0: 16, y1: 18.6 },
  // 西邊走廊、東邊走道
  westHall: { x0: 0.6, x1: 6 },
  eastWalk: { x0: 36, x1: 38.2 },
  // 大洋池（主水族箱，立面）、前面的階梯
  mainTank: { x0: 38.2, x1: 55.4, y0: 11.9, y1: 17.8 },
  steps: { y0: 17.8, y1: 22.6 },
  // 珊瑚王國館跟大廳之間的隔牆
  wallB: { y0: 22.6, y1: 23.5 },
  // 大廳、南牆（正門）
  lobby: { y0: 23.5, y1: 29.6 },
  facade: { y0: 29.6, y1: 32.2 },
  door: { x0: 25.6, x1: 30.4 },
  // 紀念品店（大廳西邊）
  giftShop: { x0: 0.6, x1: 10.6, counterY: 26.4 },
  // 天花板吊著的鯨鯊模型（中心、長度）
  sharkModel: { x: 23.6, y: 25.6, len: 10 },
  // 水母圓柱缸
  jellyTanks: [43, 47, 51] as number[],
  jellyY: 27.4,
  // 館外
  plaza: { y0: 32.2, y1: 38.6 },
  fountain: { x: 28, y: 35.4, rx: 3.4, ry: 1.5 },
  hill: { x0: 47.6, y0: 32.2, y1: 38.6 },
  road: { y0: 38.8, y1: 41 },
  promenade: { y0: 41, y1: 43.2 },
  sea: 43.2,
  busStop: { x: 6.4, y: 37.2 },
  cartY: 36.4,
} as const;

type Text2 = { 'zh-TW': string; 'en-US': string };

// 館外的攤車：車城綠豆蒜、現剖椰子（館內的紀念品店另外放）
export const CARTS: { x: number; name: string; awning: string; food: string[]; shop: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  {
    x: 38.4,
    name: '綠豆蒜',
    awning: '#2a8a5a',
    food: ['#7a9a3a', '#c8a050', '#7a9a3a'],
    shop: {
      name: { 'zh-TW': '車城綠豆蒜', 'en-US': 'Checheng Mung Bean Dessert' },
      call: { 'zh-TW': '去殼綠豆仁煮到像蒜頭一樣，淋上黑糖漿，冰的熱的都好吃！', 'en-US': 'Shelled mung beans cooked till they look like garlic cloves, in brown sugar syrup — hot or iced!' },
      items: [I.mungBeanGarlic],
    },
  },
  {
    x: 43.2,
    name: '椰子水',
    awning: '#e0802a',
    food: ['#6aa84a', '#6aa84a', '#6aa84a'],
    shop: {
      name: { 'zh-TW': '恆春半島現剖椰子', 'en-US': 'Fresh Coconut Stand' },
      call: { 'zh-TW': '冰椰子現剖插吸管，看完魚來一顆最消暑！', 'en-US': 'Iced coconuts cracked open — the best way to cool off after the aquarium!' },
      items: [KENTING_ITEMS.coconut],
    },
  },
];
export const GIFT_SHOP = {
  name: { 'zh-TW': '海生館紀念品店', 'en-US': 'Aquarium Gift Shop' },
  call: { 'zh-TW': '抱一隻鯨鯊回家吧！軟軟的，上面還有白色斑點喔～', 'en-US': 'Take a whale shark home! Soft and squishy, white spots and all.' },
  items: [I.whaleSharkPlush],
};

// 座位（12 個，順序 = 座位編號 669–680，不要調換）：
// 台灣水域館水族箱牆前的長椅（2 位，面向水族箱）、白鯨水族箱前的長椅（2 位，面向水族箱）、
// 大洋池前的階梯座位（6 位，兩排錯開，面向水族箱）、館外海邊步道看海的長椅（2 位，面向大海）
export const TAIWAN_BENCH = { x: 13.2, y: 9.4 };
export const BELUGA_BENCH = { x: 41.8, y: 9.4 };
export const STEP_ROWS: { y: number; xs: number[] }[] = [
  { y: 19.5, xs: [41.4, 46.6, 51.8] },
  { y: 21.5, xs: [44, 49.2, 54.2] },
];
export const SEA_BENCH = { x: 24, y: 42.7 };

const pairUp = (b: { x: number; y: number }, facing: CitySeat['facing']): CitySeat[] => [
  { x: b.x - 0.7, y: b.y, facing },
  { x: b.x + 0.7, y: b.y, facing },
];

export const AQUARIUM_SEATS: CitySeat[] = [
  ...pairUp(TAIWAN_BENCH, 'up'),
  ...pairUp(BELUGA_BENCH, 'up'),
  ...STEP_ROWS.flatMap((r) => r.xs.map((x): CitySeat => ({ x, y: r.y, facing: 'up' }))),
  ...pairUp(SEA_BENCH, 'down'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const giftMid = (AQ.giftShop.x0 + AQ.giftShop.x1) / 2;

export const AQUARIUM_SHOPS: CityShop[] = [
  { name: GIFT_SHOP.name, call: GIFT_SHOP.call, items: GIFT_SHOP.items, at: at(giftMid - 2.2, AQ.giftShop.counterY + 0.2, giftMid + 2.2, AQ.giftShop.counterY + 1.6), label: { x: giftMid, y: AQ.giftShop.counterY - 2.3 } },
  ...CARTS.map((s): CityShop => ({ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(s.x - 1.3, AQ.cartY, s.x + 1.3, AQ.cartY + 1), label: { x: s.x, y: AQ.cartY - 2.7 } })),
];

// 珊瑚王國館的水（隧道以外）：不能走
export function inPool(x: number, y: number): boolean {
  const p = AQ.pool;
  if (x <= p.x0 || x >= p.x1 || y <= p.y0 || y >= p.y1) return false;
  return y < AQ.tunnel.y0 + 0.15 || y > AQ.tunnel.y1 - 0.15;
}
