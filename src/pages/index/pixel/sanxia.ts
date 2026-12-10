// 三峽 · 祖師廟與老街（台灣，獨立地圖；台鐵到鶯歌站再轉客運）：
// 北邊遠景是鳶山（山頂的鳶山岩）和丘陵；西邊是由南往北流的三峽溪，紅色的長福橋（中間一座涼亭）東西向跨過溪，
// 溪的西岸是河濱步道（竹林、樹），東岸是沿著溪的河岸步道（長椅面向溪）。
// 東岸北邊是清水祖師廟（三川殿面向南，前面是廟埕：天公爐、金爐、燈籠柱、廟埕的石椅），廟東邊是藍染工坊（竹竿上曬著藍染布、工作桌）。
// 廟埕往南是三峽老街（民權街）：一整排紅磚巴洛克立面的街屋，一樓是拱廊（亭仔腳），店家有金牛角、藍染布莊、茶行、豆花…；
// 老街前面是紅磚街道，再往南是小廣場、客運站和馬路。
// 實景裡長福橋在祖師廟旁邊、老街在廟的東南邊，地圖把它們擠在一起、方向簡化。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { SANXIA_ITEMS as I } from './cityItems';

export const SX = {
  W: 56,
  H: 44,
  // 北邊的山（這條線以北不能走）
  hillLine: 6.6,
  // 三峽溪（南北向）：西岸、東岸
  river: { x0: 4.6, x1: 11.4, top: 5.4 },
  // 西岸的河濱步道
  westPath: { x0: 0.8, x1: 3.6 },
  // 東岸的河岸步道（河岸長椅在這裡）
  promenade: { x0: 11.4, x1: 14.6 },
  // 長福橋：橋面（東西向）、橋墩兩端、中間的涼亭
  bridge: { x0: 3.2, x1: 12.8, y0: 19.4, y1: 21.0, pavilionX: 8 },
  // 清水祖師廟（三川殿的地面線、正中間的大門）
  temple: { x0: 16, x1: 38, line: 15.4, door: 27 },
  // 廟埕
  plaza: { x0: 14.6, y0: 15.4, y1: 24.1 },
  // 天公爐、金爐
  burner: { x: 27, y: 20.3 },
  furnace: { x: 36.2, y: 19.2 },
  // 藍染工坊（廟的東邊）、前面的院子（曬布的竹竿、工作桌）
  dye: { x0: 41, x1: 55.4, line: 10.8, yardY1: 17.4, rackY: 13.0 },
  // 老街：北邊一排街屋（立面的地面線＝拱廊前緣；拱廊後牆在 line - ARCADE_DEPTH）
  street: { line: 30.4, y1: 34.0, rowX0: 15, rowX1: 50 },
  // 老街南邊的小廣場、客運站、馬路、人行道
  square: { y0: 34.0, y1: 37.4 },
  sidewalk: { y0: 37.4, y1: 38.6 },
  road: { y0: 38.6, y1: 42.2 },
  busStop: { x: 46.8, line: 38.4 },
} as const;

// 拱廊（亭仔腳）的深度（格）：後牆到前緣
export const ARCADE_DEPTH = 1.15;

type Text2 = { 'zh-TW': string; 'en-US': string };
export type SanxiaShopKind = 'croissant' | 'indigo' | 'rest' | 'tea' | 'douhua' | 'toys';
// 老街北邊一排的街屋（左到右）：bays 是一樓拱廊有幾個拱；有 shop 的才買得到東西
export const ROW_SHOPS: { x0: number; x1: number; kind: SanxiaShopKind; sign: string; plaque: string; bays: number; shop?: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  {
    x0: 15,
    x1: 21,
    kind: 'croissant',
    sign: '金牛角',
    plaque: '金德',
    bays: 3,
    shop: { name: { 'zh-TW': '金牛角麵包', 'en-US': 'Golden Ox-Horn Bread' }, call: { 'zh-TW': '剛出爐的金牛角，外酥內軟，奶油香！', 'en-US': 'Fresh from the oven — crisp outside, soft and buttery inside!' }, items: [I.goldCroissant] },
  },
  { x0: 21, x1: 26.4, kind: 'indigo', sign: '藍染', plaque: '染坊', bays: 2 },
  { x0: 26.4, x1: 33, kind: 'rest', sign: '三角湧', plaque: '和春', bays: 3 },
  {
    x0: 33,
    x1: 38.6,
    kind: 'tea',
    sign: '茶行',
    plaque: '義興',
    bays: 2,
    shop: { name: { 'zh-TW': '碧螺春茶行', 'en-US': 'Biluochun Tea House' }, call: { 'zh-TW': '三峽碧螺春，喝起來清清甜甜！', 'en-US': 'Sanxia Biluochun — light, fresh and a little sweet!' }, items: [I.biluochunTea] },
  },
  {
    x0: 38.6,
    x1: 44,
    kind: 'douhua',
    sign: '豆花',
    plaque: '福隆',
    bays: 2,
    shop: { name: { 'zh-TW': '花生豆花', 'en-US': 'Peanut Tofu Pudding' }, call: { 'zh-TW': '豆花加花生，冰的熱的都有！', 'en-US': 'Silky tofu pudding with peanuts — hot or iced!' }, items: [I.tofuPudding] },
  },
  { x0: 44, x1: 50, kind: 'toys', sign: '童玩', plaque: '協記', bays: 3 },
];

// 座位（12 個，順序 = 座位編號 813–824，不要調換）：
// 祖師廟前廣場石椅 3（面向廟）、老街紅磚拱廊下長凳 3（面向街）、長福橋旁河岸長椅 3（面向三峽溪）、藍染工坊的工作桌 3（面向曬布的竹竿）
export const PLAZA_SEAT_Y = 23.1;
export const PLAZA_SEAT_X = [21.2, 27, 32.8];
const REST = ROW_SHOPS[2]!;
export const ARCADE_SEAT_Y = SX.street.line - 0.5;
export const ARCADE_SEAT_X = [0, 1, 2].map((k) => REST.x0 + ((REST.x1 - REST.x0) / REST.bays) * (k + 0.5));
export const RIVER_SEAT_X = 12.5;
export const RIVER_SEAT_Y = [25.4, 27.0, 28.6];
export const DYE_SEAT_Y = 16.5;
export const DYE_SEAT_X = [43.8, 47.8, 51.8];

export const SANXIA_SEATS: CitySeat[] = [
  ...PLAZA_SEAT_X.map((x): CitySeat => ({ x, y: PLAZA_SEAT_Y, facing: 'up' })),
  ...ARCADE_SEAT_X.map((x): CitySeat => ({ x, y: ARCADE_SEAT_Y, facing: 'down' })),
  ...RIVER_SEAT_Y.map((y): CitySeat => ({ x: RIVER_SEAT_X, y, facing: 'left' })),
  ...DYE_SEAT_X.map((x): CitySeat => ({ x, y: DYE_SEAT_Y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 店名牌放在騎樓前的街上（不壓到山牆的店號）；相鄰幾家高低錯開，免得互相擠
let shopIdx = 0;
export const SANXIA_SHOPS: CityShop[] = ROW_SHOPS.flatMap((s): CityShop[] => {
  if (!s.shop) return [];
  const cx = (s.x0 + s.x1) / 2;
  const dy = (shopIdx++ % 3) * 1.4;
  return [{ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(cx - 1.7, SX.street.line - ARCADE_DEPTH + 0.1, cx + 1.7, SX.street.line + 1.1), label: { x: cx, y: SX.street.line + 1.6 + dy } }];
});
