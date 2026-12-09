// 平溪 · 十分老街（台灣，獨立地圖；台鐵到瑞芳轉平溪線）：平溪線的單線鐵軌直接穿過老街，兩旁的店家緊貼著鐵軌。
// 北邊遠景是平溪的山；西北角是十分車站（小站房、月台、站名牌），往東是北邊一排店面（天燈店、雞翅包飯、烤香腸，掛滿彩色天燈）。
// 中間一條鐵軌（小火車每 90 秒開過老街、停十分車站），鐵軌南邊是步道和南邊一排店的屋頂；西南角的小廣場（礦車）往下接河邊的石階。
// 基隆河由西往東流，靜安吊橋跨過河；過了橋往南是步道、花生捲冰淇淋的攤車，東南邊是十分瀑布（寬寬的簾幕、水潭、觀瀑台）。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { SHIFEN_ITEMS as I } from './cityItems';

export const SF = {
  W: 56,
  H: 44,
  // 遠山的底（北邊店面的屋頂會蓋到這裡）
  hillLine: 7.4,
  // 北邊一排：車站、店面的地面線；前面是月台／步道
  northLine: 11.6,
  station: { x0: 0.6, x1: 9.8 },
  platform: { x0: 0, x1: 13 },
  // 鐵軌（單線）：道床的上下緣
  rail: { y0: 13.6, y1: 15.6 },
  // 鐵軌南邊的步道、南邊一排店（店面朝河，從老街看到的是屋頂）
  southWalkY1: 17.4,
  southLine: 20.6,
  southRow: { x0: 17, x1: 56 },
  alley: { x0: 34.4, x1: 37 },
  // 西南角的小廣場（礦車、往河邊的石階、吊橋頭）
  plaza: { x0: 0, x1: 17 },
  // 基隆河：北岸、南岸（瀑布那邊的河一路寬到瀑布頂）
  river: { y0: 22.8, y1: 27.6 },
  // 河邊的石階（往下到水邊）
  steps: { x0: 3, x1: 12, y0: 21, y1: 22.8 },
  // 靜安吊橋（南北向，跨過基隆河）
  bridge: { x0: 13.8, x1: 15.8, y0: 21.6, y1: 28.6 },
  // 十分瀑布：瀑布頂、簾幕、水潭、觀瀑台
  falls: { x0: 29, x1: 56, crest: 30.2, curtainX0: 31.6, curtainX1: 53.4, poolY0: 35.6, poolY1: 39.4 },
  // 過橋往南的步道、瀑布公園入口的小廣場
  path: { x0: 13.6, x1: 15.8 },
  park: { y0: 38.2, y1: 42.6 },
} as const;

// 北邊一排的店面（左到右）：有 shop 的才買得到東西
type Text2 = { 'zh-TW': string; 'en-US': string };
export type ShifenShopKind = 'lantern' | 'wing' | 'sausage' | 'souvenir' | 'lantern2' | 'tea';
export const NORTH_SHOPS: { x0: number; x1: number; kind: ShifenShopKind; sign: string; floors: number; shop?: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  { x0: 13, x1: 20.4, kind: 'lantern', sign: '天燈', floors: 2 },
  {
    x0: 20.4,
    x1: 27.4,
    kind: 'wing',
    sign: '雞翅包飯',
    floors: 2,
    shop: { name: { 'zh-TW': '雞翅包飯', 'en-US': 'Stuffed Chicken Wings' }, call: { 'zh-TW': '整隻雞翅塞滿炒飯，烤得香香脆脆！', 'en-US': 'Whole wings stuffed with fried rice, grilled crispy!' }, items: [I.chickenWingRice] },
  },
  {
    x0: 27.4,
    x1: 33.6,
    kind: 'sausage',
    sign: '烤香腸',
    floors: 2,
    shop: { name: { 'zh-TW': '山豬肉香腸', 'en-US': 'Grilled Sausages' }, call: { 'zh-TW': '炭火烤香腸，配一瓣蒜頭！', 'en-US': 'Charcoal-grilled sausage — with a clove of garlic!' }, items: [I.boarSausage] },
  },
  { x0: 33.6, x1: 40.4, kind: 'souvenir', sign: '老街', floors: 3 },
  { x0: 40.4, x1: 48.6, kind: 'lantern2', sign: '放天燈', floors: 2 },
  { x0: 48.6, x1: 56, kind: 'tea', sign: '茶', floors: 2 },
];

// 座位（12 個，順序 = 座位編號 777–788，不要調換）：
// 老街鐵軌兩旁的木長椅 4（北邊店前一張面向鐵軌、南邊步道一張也面向鐵軌）、十分車站月台長椅 2、
// 靜安吊橋旁的河邊石階 3（面向基隆河）、十分瀑布觀瀑台長椅 3（面向瀑布）
export const STREET_BENCH_N = { x: 44.4, y: 12.9 };
export const STREET_BENCH_S = { x: 26, y: 16.15 };
export const PLATFORM_BENCH = { x: 10.6, y: 12.9 };
export const STEP_SEATS_Y = 22.1;
export const STEP_SEATS_X = [5.4, 7.6, 9.8];
export const DECK_BENCH = { x: 41.6, y: 40.5 };

const pair = (b: { x: number; y: number }, facing: CitySeat['facing']): CitySeat[] => [
  { x: b.x - 0.6, y: b.y, facing },
  { x: b.x + 0.6, y: b.y, facing },
];

export const SHIFEN_SEATS: CitySeat[] = [
  ...pair(STREET_BENCH_N, 'down'),
  ...pair(STREET_BENCH_S, 'up'),
  ...pair(PLATFORM_BENCH, 'down'),
  ...STEP_SEATS_X.map((x): CitySeat => ({ x, y: STEP_SEATS_Y, facing: 'down' })),
  ...[-1.2, 0, 1.2].map((dx): CitySeat => ({ x: DECK_BENCH.x + dx, y: DECK_BENCH.y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 瀑布公園入口的攤車：花生捲冰淇淋
export const ICECREAM_CART = { x: 21.4, y: 38.6 };

export const SHIFEN_SHOPS: CityShop[] = [
  ...NORTH_SHOPS.flatMap((s): CityShop[] => {
    if (!s.shop) return [];
    const cx = (s.x0 + s.x1) / 2;
    return [{ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(cx - 1.6, SF.northLine, cx + 1.6, SF.northLine + 1.2), label: { x: cx, y: SF.northLine - 3.6 } }];
  }),
  {
    name: { 'zh-TW': '花生捲冰淇淋', 'en-US': 'Peanut Ice Cream Rolls' },
    call: { 'zh-TW': '現刨花生糖、加香菜，捲起來！', 'en-US': 'Shaved peanut brittle and a sprig of cilantro — rolled up!' },
    items: [I.icecreamRoll],
    at: at(ICECREAM_CART.x - 1.3, ICECREAM_CART.y, ICECREAM_CART.x + 1.3, ICECREAM_CART.y + 1),
    label: { x: ICECREAM_CART.x, y: ICECREAM_CART.y - 2.9 },
  },
];
