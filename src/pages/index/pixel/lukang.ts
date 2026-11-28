// 鹿港（台灣，獨立地圖；高鐵到彰化／台中再轉客運）：清代「一府二鹿三艋舺」的老港市。
// 北邊遠景是一片紅瓦屋頂；北邊一排是三座大建築：西邊鹿港龍山寺（古樸的木色、山門裡看得到八卦藻井）、中間鹿港天后宮
// （三川殿燕尾脊、剪黏、龍柱、紅燈籠，前面是廟埕和天公爐；在這裡抽籤）、東邊桂花巷藝術村的日式宿舍。
// 廟埕西邊的老榕樹下有兩張石桌；廟埕南邊是中山路（機車多）。
// 中山路南邊一個街區：西邊是老宅「古厝茶坊」的天井（兩張八仙桌喝茶）、中間是紅磚街屋（中間夾著只容一人的摸乳巷）、
// 東邊是彎彎曲曲的九曲巷（意樓、楊桃樹），巷口的牆上是半邊井。
// 再往南是埔頭街（紅磚老街，亭仔腳有長板凳），南邊一排手工藝老店面向瑤林街，最南邊馬路上是鹿港客運站。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { LUKANG_ITEMS as I } from './cityItems';

type Text2 = { 'zh-TW': string; 'en-US': string };

export const LK = {
  W: 56,
  H: 45,
  // 遠景（天空＋遠方的紅瓦屋頂）
  horizon: 3.4,
  // 北邊一排：三座建築的地面線
  longshan: { x0: 1, x1: 15.6, line: 12.4 },
  temple: { x0: 18, x1: 38, line: 13 },
  dorm: { x0: 40.4, x1: 55.6, line: 12 },
  // 廟埕（花崗石板）
  plazaY1: 19,
  // 中山路：北邊人行道、車道、南邊人行道
  road: { y0: 19.6, y1: 22 },
  blockY0: 22.6,
  // 古厝茶坊：正身（正廳）的地面線、兩邊護龍、前面的矮牆和門
  tea: { x0: 0.5, x1: 16, hallLine: 25.6, wing: 1.9, gate0: 7.4, gate1: 9.2 },
  // 摸乳巷（一格寬的縫）
  moru: { x0: 22, x1: 23 },
  // 九曲巷那一塊
  alley: { x0: 39.6, x1: 56 },
  yilou: { x0: 42, x1: 47.6, line: 25.8 },
  starfruit: { x: 49.9, y: 26.4 },
  well: { x: 44.5 },
  // 埔頭街（紅磚老街）
  streetY0: 30.5,
  streetY1: 34.5,
  // 南邊一排（面向瑤林街）、瑤林街、馬路
  southLine: 39,
  southX1: 41,
  roadS: 41.8,
  stationX: 48.6,
} as const;

// 九曲巷可以走的路（其他都是牆、屋頂）：從埔頭街進去，彎來彎去走到中山路
export const ALLEY_PATH: Rect[] = [
  { x0: 40.4, y0: 25.8, x1: 41.6, y1: 30.6 },
  { x0: 40.4, y0: 25.8, x1: 48.6, y1: 27 },
  { x0: 47.4, y0: 26.9, x1: 48.6, y1: 29.2 },
  { x0: 47.4, y0: 28, x1: 52.4, y1: 29.2 },
  { x0: 51.2, y0: 24, x1: 52.4, y1: 29.2 },
  { x0: 51.2, y0: 24, x1: 54.8, y1: 25.2 },
  { x0: 53.6, y0: 22.5, x1: 54.8, y1: 25.2 },
];
// 九曲巷的牆／屋頂（畫的時候用）；deep 的是屋頂（從上面看紅瓦），其他是磚牆的牆頂
export const ALLEY_WALLS: (Rect & { roof?: boolean })[] = [
  { x0: 39.6, y0: 22.6, x1: 40.4, y1: 30.5 },
  { x0: 40.4, y0: 22.6, x1: 42, y1: 25.8, roof: true },
  { x0: 47.6, y0: 22.6, x1: 53.6, y1: 24 },
  { x0: 47.6, y0: 24, x1: 48.6, y1: 25.8 },
  { x0: 41.6, y0: 27, x1: 47.4, y1: 30.5, roof: true },
  { x0: 47.4, y0: 29.2, x1: 56, y1: 30.5 },
  { x0: 52.4, y0: 25.2, x1: 56, y1: 29.2, roof: true },
  { x0: 54.8, y0: 22.6, x1: 56, y1: 25.2 },
];
// 楊桃樹的院子（四周矮牆，裡面是泥土）
export const YARD: Rect = { x0: 48.6, y0: 24, x1: 51.2, y1: 28 };

export type LukangShopKind = 'tin' | 'cake' | 'noodle' | 'lantern' | 'fan' | 'carving' | 'oyster' | 'incense' | 'home';
interface StreetShop {
  x0: number;
  x1: number;
  kind: LukangShopKind;
  sign: string;
  shop?: { name: Text2; call: Text2; items: ShopItem[] };
}
const oyster: ShopItem = { id: 'oyster', emoji: '🍳', price: 60, name: { 'zh-TW': '蚵仔煎', 'en-US': 'Oyster omelette' } };

// 埔頭街北邊的紅磚街屋（左到右；22–23 之間是摸乳巷）
export const NORTH_SHOPS: StreetShop[] = [
  { x0: 16, x1: 22, kind: 'tin', sign: '錫藝' },
  {
    x0: 23,
    x1: 28.6,
    kind: 'cake',
    sign: '糕仔舖',
    shop: { name: { 'zh-TW': '老街糕仔舖', 'en-US': 'Old Street Cake Shop' }, call: { 'zh-TW': '鳳眼糕剛壓好，入口即化喔！', 'en-US': 'Fresh phoenix-eye cakes — they melt in your mouth!' }, items: [I.phoenixEyeCake] },
  },
  {
    x0: 28.6,
    x1: 34.2,
    kind: 'noodle',
    sign: '麵線糊',
    shop: { name: { 'zh-TW': '阿嬤麵線糊', 'en-US': 'Grandma’s Vermicelli Soup' }, call: { 'zh-TW': '熱呼呼的麵線糊，加一點油蔥、胡椒！', 'en-US': 'Hot, thick vermicelli soup — with fried shallots and pepper!' }, items: [I.mianxianhu] },
  },
  { x0: 34.2, x1: 39.6, kind: 'lantern', sign: '燈籠' },
];
// 南邊一排手工藝老店（面向瑤林街）
export const SOUTH_SHOPS: StreetShop[] = [
  { x0: 0, x1: 6.8, kind: 'fan', sign: '扇莊' },
  { x0: 6.8, x1: 13.6, kind: 'carving', sign: '木雕' },
  {
    x0: 13.6,
    x1: 21.2,
    kind: 'oyster',
    sign: '蚵仔煎',
    shop: { name: { 'zh-TW': '海口蚵仔煎', 'en-US': 'Harbour Oyster Omelette' }, call: { 'zh-TW': '彰化海邊的鮮蚵，煎得香香脆脆！', 'en-US': 'Fresh oysters from the Changhua coast, fried crispy!' }, items: [oyster] },
  },
  { x0: 23.8, x1: 30.4, kind: 'incense', sign: '香舖' },
  { x0: 30.4, x1: 36, kind: 'tin', sign: '錫器' },
  { x0: 36, x1: 41, kind: 'home', sign: '' },
];
// 瑤林街和埔頭街之間的穿堂（南邊一排中間的通道）
export const PASSAGE = { x0: 21.2, x1: 23.8 };

// 座位（12 個，順序 = 座位編號 645–656，不要調換）：
// 廟埕旁老榕樹下兩張石桌（各 2 張石凳）、古厝茶坊天井兩張八仙桌（各 2 張長凳）、埔頭街亭仔腳兩張長板凳（各 2 位）
export const STONE_TABLES = [7.6, 12.4];
export const STONE_TABLE_Y = 17;
export const TEA_TABLES = [5.6, 10.8];
export const TEA_TABLE_Y = 28.3;
export const STREET_BENCHES = [19, 36.9];
export const STREET_BENCH_Y = 31.2;

const sides = (xs: number[], y: number, dx: number): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - dx, y, facing: 'right' },
    { x: x + dx, y, facing: 'left' },
  ]);

export const LUKANG_SEATS: CitySeat[] = [
  ...sides(STONE_TABLES, STONE_TABLE_Y, 0.95),
  ...sides(TEA_TABLES, TEA_TABLE_Y, 1.05),
  ...STREET_BENCHES.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y: STREET_BENCH_Y, facing: 'down' },
    { x: x + 0.6, y: STREET_BENCH_Y, facing: 'down' },
  ]),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 廟口的炸蝦猴攤車（廟埕東邊）
export const CART = { x: 35.6, y: 17.4 };

export const LUKANG_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '廟口炸蝦猴', 'en-US': 'Temple-Front Fried Mud Shrimp' },
    call: { 'zh-TW': '鹿港海邊抓的蝦猴，炸得酥酥的！', 'en-US': 'Mud shrimp from the Lukang tidal flats, fried crispy!' },
    items: [I.shrimpMonkeyCrisp],
    at: at(CART.x - 1.4, CART.y, CART.x + 1.4, CART.y + 1.2),
    label: { x: CART.x, y: CART.y - 2.9 },
  },
  ...NORTH_SHOPS.flatMap((s): CityShop[] => {
    if (!s.shop) return [];
    const cx = (s.x0 + s.x1) / 2;
    return [{ ...s.shop, at: at(cx - 1.6, LK.streetY0, cx + 1.6, LK.streetY0 + 1.2), label: { x: cx, y: LK.streetY0 - 4.9 } }];
  }),
  ...SOUTH_SHOPS.flatMap((s): CityShop[] => {
    if (!s.shop) return [];
    const cx = (s.x0 + s.x1) / 2;
    return [{ ...s.shop, at: at(cx - 1.6, LK.southLine, cx + 1.6, LK.southLine + 1.2), label: { x: cx, y: LK.southLine - 4.8 } }];
  }),
];
