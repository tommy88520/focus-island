// 基隆監獄（獨立地圖，從台北車站搭台鐵到基隆，再轉公車到東光路）：
// - 北邊是基隆的山（常常飄雨、起霧），山腳是監獄的高牆（上面鐵絲網、四個角有崗哨）。
// - 牆裡（看得到，玩家不能進去）：北邊兩棟舍房（仁舍、愛舍）和中間的圖書室；西邊運動場（籃球場、跑道）、第二工場（受託加工）；
//   東邊是剖開來的巧克力工場：收容人戴帽子口罩，調溫、倒模、切生巧克力、撒可可粉、裝盒，管理員站在門口。
//   （巧克力工場是遊戲畫的：真實的基隆監獄做的是受託加工；全國有名的監所巧克力是臺中女監、桃園女監。）
// - 大門外：自營商品展售中心和露天試吃座、湯圓攤、警衛亭、接見等候亭、避雨亭；東光路（車流）；對面是公車站和一排街屋。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { KEELUNG_ITEMS, KEELUNGPRISON_ITEMS as I } from './cityItems';

export const PR = {
  W: 56,
  H: 41,
  // 遠景：天空到 skyY1、山腳到 hillY1
  skyY1: 2.2,
  hillY1: 4.8,
  // 圍牆：北牆（俯視看到牆頂）、東西兩側、南牆（地面線，看得到整面牆）、牆高 px、大門
  wall: { x0: 2.4, x1: 53.6, north: 4.8, south: 25.6, thick: 0.6, h: 44 },
  gate: { x0: 25.2, x1: 30.8 },
  // 牆裡的建築（地面線）
  cellA: { x0: 4, x1: 24.4, line: 10.4 },
  cellB: { x0: 31.6, x1: 52, line: 10.4 },
  library: { x0: 25.4, x1: 30.6, line: 10.2 },
  yard: { x0: 4, x1: 17.4, y0: 11.8, y1: 22.2 },
  shop2: { x0: 18.4, x1: 26.4, line: 18.2 },
  // 巧克力工場（剖開來：牆的外框、地板範圍）
  choco: { x0: 27.6, x1: 52, y0: 11.8, y1: 22.4 },
  // 大門外
  store: { x0: 1.6, x1: 15.8, line: 29.6 },
  tableY: 32.75,
  tables: [4.4, 8.6, 12.8] as number[],
  cartX: 20.2,
  cartY: 31.6,
  booth: { x0: 31.4, x1: 33.8, line: 27.6 },
  pavilion: { x0: 36, x1: 45.6, line: 29.4 },
  rainHut: { x: 50.6, line: 31.8 },
  // 東光路、兩邊人行道
  walkN: 33.6,
  road: { y0: 34, y1: 36.4 },
  walkS: 37,
  // 公車站（候車亭地面線）、南邊街屋（地面線）
  busStop: { x0: 4.6, x1: 11.4, line: 38.8 },
  housesX0: 16,
  housesLine: 41,
} as const;


// 店：自營商品展售中心（生巧克力、蛋黃酥）、門口的湯圓攤
export const STORE = {
  name: { 'zh-TW': '自營商品展售中心', 'en-US': 'Prison-Made Goods Store' },
  call: { 'zh-TW': '收容人親手做的生巧克力，每天限量！冷藏的喔，記得快點吃～', 'en-US': 'Nama chocolate handmade by inmates — limited every day! Keep it chilled and enjoy it soon.' },
  items: [I.rawChocolate, I.yolkPastry],
};
export const CART = {
  name: { 'zh-TW': '雨港鹹湯圓', 'en-US': 'Rainy-Day Savory Tangyuan' },
  call: { 'zh-TW': '基隆又下雨了，來碗熱熱的鹹湯圓暖暖身子！', 'en-US': 'Raining in Keelung again — warm up with a hot bowl of savory tangyuan!' },
  items: [KEELUNG_ITEMS.saltyTangyuan, KEELUNG_ITEMS.blackTea],
};
export const CART_NAME = '鹹湯圓';

// 座位（12 個，順序 = 座位編號 693–704，不要調換）：
// 展售中心露天試吃座（3 張桌子各 2 位，面向畫面）、接見等候亭的長椅（2 位，面向大門）、
// 避雨亭（2 位，面向畫面）、公車站候車亭的長椅（2 位，面向畫面）
export const TABLE_SEAT_Y = 32.4;
export const PAVILION_SEAT = { x: 40.8, y: 28.7 };
export const HUT_SEAT_Y = 31.4;
export const BUS_SEAT_Y = 38.5;

export const KEELUNGPRISON_SEATS: CitySeat[] = [
  ...PR.tables.flatMap((x): CitySeat[] => [
    { x: x - 0.7, y: TABLE_SEAT_Y, facing: 'down' },
    { x: x + 0.7, y: TABLE_SEAT_Y, facing: 'down' },
  ]),
  { x: PAVILION_SEAT.x - 0.6, y: PAVILION_SEAT.y, facing: 'up' },
  { x: PAVILION_SEAT.x + 0.6, y: PAVILION_SEAT.y, facing: 'up' },
  { x: PR.rainHut.x - 0.6, y: HUT_SEAT_Y, facing: 'down' },
  { x: PR.rainHut.x + 0.6, y: HUT_SEAT_Y, facing: 'down' },
  { x: 7.4, y: BUS_SEAT_Y, facing: 'down' },
  { x: 8.6, y: BUS_SEAT_Y, facing: 'down' },
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const storeDoor = 11.6;

export const KEELUNGPRISON_SHOPS: CityShop[] = [
  { name: STORE.name, call: STORE.call, items: STORE.items, at: at(storeDoor - 1.4, PR.store.line, storeDoor + 1.4, PR.store.line + 1.1), label: { x: storeDoor, y: PR.store.line - 3.9 } },
  { name: CART.name, call: CART.call, items: CART.items, at: at(PR.cartX - 1.3, PR.cartY, PR.cartX + 1.3, PR.cartY + 1), label: { x: PR.cartX, y: PR.cartY - 2.8 } },
];
export const STORE_DOOR_X = storeDoor;

// 基隆常下雨：照真實時間，每 10 分鐘一段，大約四成的時段在下雨（每個人看到的一樣）
export function rainAmount(nowMs: number): number {
  const slot = Math.floor(nowMs / 600000);
  const wet = (k: number) => (((k * 7919) % 10) + 10) % 10 < 4;
  if (!wet(slot)) return 0;
  // 一段雨的開頭、結尾慢慢變大變小
  const t = (nowMs % 600000) / 600000;
  const ramp = (edge: boolean, k: number) => (edge ? 1 : Math.min(1, k / 0.12));
  return Math.min(ramp(wet(slot - 1), t), ramp(wet(slot + 1), 1 - t));
}
