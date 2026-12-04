// 蘭嶼（獨立地圖，從台北搭台鐵到台東、再從富岡漁港搭船過來）：站在海上往北看蘭嶼的西南岸。
// 由北往南：
// - 北邊遠景：青綠的山（紅頭山一帶），西邊山頭上白色的蘭嶼燈塔（晚上光束會轉）。
// - 山腳下東西向的環島公路（機車騎過去、路邊有放養的山羊）。
// - 公路南邊：西邊是開元港的候船室（車站：搭船回台東轉台鐵），中間是傳統地下屋的部落
//   （半埋在地下的主屋、石頭堆的牆、高腳的工作房、看海的涼台、曬飛魚的架子），東邊是烤飛魚店、芋頭店和民宿。
// - 再往南是沙灘：停著幾艘拼板舟（只看不碰）、賣椰子水的攤車；東邊是礁岩海岸和看海的長椅。
// - 海上：開元港的碼頭（一條堤道接到長長的碼頭），從台東來的客輪定時進港、靠岸、掉頭出港；
//   海面偶爾有飛魚跳出水面，海上有奇形怪狀的礁岩；晚上海上有點著火把招飛魚的船。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { LANYU_ITEMS as I } from './cityItems';

export const LY = {
  W: 58,
  H: 44,
  // 山腳（這條線以北都是山）
  hillFoot: 10,
  // 蘭嶼燈塔（塔底中間、地面線）
  lighthouse: { x: 9.4, line: 7.4 },
  // 環島公路
  road: { y0: 10, y1: 11.8 },
  // 開元港候船室（地面線）
  terminal: { x0: 1.6, x1: 11.2, line: 16 },
  // 部落（地下屋那一帶）
  village: { x0: 14.2, x1: 36.2 },
  // 地下屋的坑：北緣、南緣
  pitY0: 12.4,
  pitY1: 15.6,
  // 東邊店家、民宿的地面線
  shopLine: 15.6,
  // 沙灘北緣（以北是草地、部落）、海岸線（以南是海）
  sandY: 20.8,
  shore: 27.4,
  // 碼頭：從岸邊伸出去的堤道、長碼頭
  stem: { x0: 8.8, x1: 11.2 },
  quay: { x0: 1, x1: 27, y0: 36.4, y1: 38 },
  // 客輪靠岸時的船頭（西端）位置、吃水線、舷梯
  ship: { x0: 12.4, water: 35.9 },
  gangwayX: 19,
} as const;

// 三個地下屋的坑（從西邊數）、坑中間的高腳工作房
export const PITS = [
  { x0: 14.8, x1: 19.6 },
  { x0: 23.4, x1: 28.2 },
  { x0: 31, x1: 35.6 },
];
export const WORKSHOP = { x0: 20.3, x1: 22.9, line: 15.4 };
// 兩座涼台（中間 x、坐的高度）
export const PLATFORMS = [17.2, 25.8];
export const PLATFORM_SEAT_Y = 18.2;
// 曬飛魚的架子（左右兩端、地面線）
export const RACKS = [
  { x0: 30.8, x1: 35.4, y: 18.6 },
  { x0: 20, x1: 23, y: 19.6 },
];
// 東邊的店（從西邊數）：烤飛魚店、民宿、芋頭店（名牌才拉得開）
export const FISH_SHOP = { x0: 37.2, x1: 42.4 };
export const MINSU = { x0: 42.8, x1: 52.8 };
export const TARO_SHOP = { x0: 53.2, x1: 57.6 };
// 店門口的木桌（桌子前緣）：坐的人在桌子北邊、面向畫面
export const FISH_TABLE = { x: 39.8, y: 18.7 };
export const MINSU_TABLE = { x: 51.8, y: 18.7 };
export const TABLE_SEAT_DY = 0.75;
// 礁岩海岸的長椅（中間 x、y）
export const REEF_BENCHES = [46.6, 53.4];
export const REEF_BENCH_Y = 25.4;
// 沙灘上的拼板舟（中間 x、地面線、船頭朝哪邊）
export const CANOES: { x: number; y: number; dir: 1 | -1; big: boolean }[] = [
  { x: 17.4, y: 23.9, dir: 1, big: false },
  { x: 24.2, y: 25.3, dir: -1, big: true },
  { x: 31, y: 23.7, dir: 1, big: false },
  { x: 37.2, y: 25.4, dir: -1, big: false },
];
// 椰子水攤車（檯面前緣中間；在沙灘和礁岩海岸步道的交界）
export const CART = { x: 43.2, y: 22.4 };

const pair = (x: number, y: number): CitySeat[] => [
  { x: x - 0.6, y, facing: 'down' },
  { x: x + 0.6, y, facing: 'down' },
];

// 座位（12 個，順序 = 座位編號 741–752，不要調換）：
// 部落的兩座涼台（坐在高腳的木台上看海，各 2 位）、礁岩海岸的兩張長椅（各 2 位）、
// 烤飛魚店門口的木桌（2 位）、民宿前的木桌（2 位）；全部面向畫面（南邊的海）
export const LANYU_SEATS: CitySeat[] = [
  ...PLATFORMS.flatMap((x) => pair(x, PLATFORM_SEAT_Y)),
  ...REEF_BENCHES.flatMap((x) => pair(x, REEF_BENCH_Y)),
  ...pair(FISH_TABLE.x, FISH_TABLE.y - TABLE_SEAT_DY),
  ...pair(MINSU_TABLE.x, MINSU_TABLE.y - TABLE_SEAT_DY),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const front = (h: { x0: number; x1: number }): Rect => at(h.x0 + 0.4, LY.shopLine, h.x1 - 0.4, LY.shopLine + 0.9);

export const LANYU_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '烤飛魚', 'en-US': 'Grilled Flying Fish' },
    call: { 'zh-TW': '曬過的飛魚放在炭火上烤，鹹香！', 'en-US': 'Sun-dried flying fish over charcoal — salty and smoky!' },
    items: [I.grilledFlyingFish],
    at: front(FISH_SHOP),
    label: { x: (FISH_SHOP.x0 + FISH_SHOP.x1) / 2, y: LY.shopLine - 2 },
  },
  {
    name: { 'zh-TW': '芋頭小舖', 'en-US': 'Taro Corner' },
    call: { 'zh-TW': '水芋田種的芋頭，蒸得鬆鬆軟軟！', 'en-US': 'Taro from the island’s wet fields, steamed soft and fluffy!' },
    items: [I.lanyuTaro],
    at: front(TARO_SHOP),
    label: { x: 53.4, y: LY.shopLine - 2 },
  },
  {
    name: { 'zh-TW': '椰子水攤', 'en-US': 'Coconut Stand' },
    call: { 'zh-TW': '現剖的椰子，插根吸管就能喝！', 'en-US': 'Freshly cracked coconuts — just add a straw!' },
    items: [I.coconutWater],
    at: at(CART.x - 1.3, CART.y, CART.x + 1.3, CART.y + 1),
    // 名牌放在攤車前面（上面是木桌的名牌，縮小看會疊在一起）
    label: { x: CART.x, y: CART.y + 2 },
  },
];
