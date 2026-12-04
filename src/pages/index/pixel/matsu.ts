// 馬祖・南竿（獨立地圖，從台北搭台鐵到基隆、再轉船過來）：站在海上往北看南竿。
// 由北往南：
// - 北邊遠景：西邊山頂上的媽祖巨神像（白色花崗岩、面海，腳下是船形的觀景平台、媽祖宗教文化園區），東邊山坡上白底紅字的「枕戈待旦」。
// - 山腳一排：西邊是馬港天后宮（閩東的白色封火山牆、紅瓦燕尾脊），中間是北海坑道（花崗岩崖壁上的大拱口，裡面是海水道，水從橋下流進海裡），
//   東邊是斜坡上的閩東石頭屋聚落：上排兩層的民宿（前面的露台擺了咖啡桌），下排是賣魚麵、芙蓉酥的小店。
// - 山腳下東西向的石板路（過坑道水道的地方是一座小橋）；坑道口有賣繼光餅的攤車、軍人銅像。
// - 海邊：天后宮前面的海堤長椅、福澳港旅客服務中心（車站：搭船回基隆轉台鐵）、東邊一座碉堡；
//   海上是福澳港的碼頭（一條堤道接到長長的碼頭），台馬輪那樣的客輪定時進港、靠岸、掉頭出港。晚上沿岸的浪花有藍眼淚。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { MATSU_ITEMS as I } from './cityItems';

export const MZ = {
  W: 58,
  H: 42,
  // 山腳（這條線以北都是山）
  hillFoot: 11,
  // 媽祖巨神像（腳底中間、站的平台高度）
  statue: { x: 13.9, line: 11 },
  // 枕戈待旦的白牆（中間、地面線）
  slogan: { x: 48.6, line: 8.4 },
  // 馬港天后宮（地面線）
  temple: { x0: 1.4, x1: 13.4, line: 17.6 },
  // 北海坑道：崖壁、大拱口、流出來的水道
  cliff: { x0: 15, x1: 28, line: 17.6 },
  arch: { x0: 18.2, x1: 23.2, top: 12.6 },
  channel: { x0: 18.8, x1: 22.6 },
  // 石頭屋聚落：上排（民宿）地面線、露台南緣；下排（小店）地面線
  village: { x0: 30.4, x1: 57.6 },
  upperLine: 13.4,
  terraceY1: 15.05,
  lowerLine: 17.6,
  // 山腳下的石板路
  path: { y0: 17.6, y1: 21.2 },
  // 海岸線（以南是海）
  shore: 28,
  // 福澳港旅客服務中心（地面線）
  terminal: { x0: 33, x1: 44.4, line: 25.4 },
  // 碼頭：從岸邊伸出去的堤道、長碼頭
  stem: { x0: 27.6, x1: 30.2 },
  quay: { x0: 27.6, x1: 56.8, y0: 36.4, y1: 38.2 },
  // 客輪靠岸時的船頭（西端）位置、吃水線、舷梯
  ship: { x0: 31, water: 35.9 },
  gangwayX: 44.2,
} as const;

// 上排的房子（從西邊數）：1、3 是民宿（前面露台有桌子）
export const UPPER_HOUSES = [
  { x0: 30.6, x1: 34.4 },
  { x0: 34.6, x1: 39.2 },
  { x0: 39.4, x1: 42.6 },
  { x0: 42.8, x1: 47.4 },
  { x0: 47.6, x1: 52.2 },
  { x0: 52.4, x1: 57.4 },
];
// 下排的小店：1 是魚麵店、3 是芙蓉酥餅舖
export const LOWER_HOUSES = [
  { x0: 30.6, x1: 34.6 },
  { x0: 34.8, x1: 39.6 },
  { x0: 39.8, x1: 43.6 },
  { x0: 43.8, x1: 48.6 },
  { x0: 48.8, x1: 52.8 },
  { x0: 53, x1: 57.4 },
];
export const SHOP_HOUSES = { noodle: 1, pastry: 3 } as const;
const midX = (h: { x0: number; x1: number } | undefined): number => (h ? (h.x0 + h.x1) / 2 : 0);

// 座位（12 個，順序 = 座位編號 729–740，不要調換）：
// 天后宮前海堤上兩張長椅（面向畫面看海，各 2 位）、石頭屋民宿露台兩張咖啡桌（面向畫面看港口，各 2 位）、
// 魚麵店門口一張矮桌（北邊一位面向畫面、南邊一位背對畫面）、碼頭上一張長椅（面向畫面，背後是靠岸的客輪）
export const SEAWALL_BENCHES = [4.6, 10.4];
export const SEAWALL_Y = 27.1;
export const TERRACE_TABLES = [midX(UPPER_HOUSES[1]), midX(UPPER_HOUSES[3])];
export const TERRACE_SEAT_Y = 14.1;
export const NOODLE_TABLE = { x: midX(LOWER_HOUSES[SHOP_HOUSES.noodle]), y: 19.6 };
export const QUAY_BENCH = { x: 49.4, y: 37.6 };

const pair = (x: number, y: number, facing: CitySeat['facing']): CitySeat[] => [
  { x: x - 0.6, y, facing },
  { x: x + 0.6, y, facing },
];

export const MATSU_SEATS: CitySeat[] = [
  ...SEAWALL_BENCHES.flatMap((x) => pair(x, SEAWALL_Y, 'down')),
  ...TERRACE_TABLES.flatMap((x) => pair(x, TERRACE_SEAT_Y, 'down')),
  { x: NOODLE_TABLE.x, y: NOODLE_TABLE.y - 0.8, facing: 'down' },
  { x: NOODLE_TABLE.x, y: NOODLE_TABLE.y + 0.8, facing: 'up' },
  ...pair(QUAY_BENCH.x, QUAY_BENCH.y, 'down'),
];

// 繼光餅攤車（檯面前緣中間）
export const CART = { x: 25.6, y: 23.4 };

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const houseShop = (k: number): Rect => {
  const h = LOWER_HOUSES[k] ?? { x0: 0, x1: 1 };
  return at(h.x0 + 0.3, MZ.lowerLine, h.x1 - 0.3, MZ.lowerLine + 0.9);
};
const houseLabel = (k: number) => ({ x: midX(LOWER_HOUSES[k]), y: MZ.lowerLine - 2.1 });

export const MATSU_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '繼光餅攤', 'en-US': 'Jiguang Bagel Cart' },
    call: { 'zh-TW': '中間有個洞的繼光餅，剖開夾蛋、夾肉，熱騰騰的！', 'en-US': 'The bagel-like bun with a hole in the middle — split and stuffed with egg or pork, hot from the oven!' },
    items: [I.jiguangBing],
    at: at(CART.x - 1.3, CART.y, CART.x + 1.3, CART.y + 1),
    label: { x: CART.x, y: CART.y - 3.1 },
  },
  {
    name: { 'zh-TW': '馬祖魚麵', 'en-US': 'Matsu Fish Noodles' },
    call: { 'zh-TW': '魚漿和麵粉揉成的魚麵，煮一碗清湯，鮮！', 'en-US': 'Noodles made from fish paste and flour, served in a clear broth — so fresh!' },
    items: [I.fishNoodle],
    at: houseShop(SHOP_HOUSES.noodle),
    label: houseLabel(SHOP_HOUSES.noodle),
  },
  {
    name: { 'zh-TW': '芙蓉酥餅舖', 'en-US': 'Furong Pastry Shop' },
    call: { 'zh-TW': '酥酥的芙蓉酥，配一杯茶剛剛好！', 'en-US': 'Flaky, crumbly furong pastry — perfect with a cup of tea!' },
    items: [I.furongPastry],
    at: houseShop(SHOP_HOUSES.pastry),
    label: houseLabel(SHOP_HOUSES.pastry),
  },
];
