// 小琉球（台灣，獨立地圖；高鐵到左營、轉車到東港搭交通船過來）：台灣唯一的珊瑚礁島。
// 北邊遠景是台灣海峽對岸的大武山、島中間長滿樹的珊瑚礁台地，台地上是碧雲寺；台地腳下是環島公路（機車來來去去）。
// 公路北邊一排店（麻花捲老店、潛水店、民宿、伴手禮、海產、機車出租），南邊西側是往白沙觀光港的廣場和港口（渡輪站、交通船、郵輪碼頭），
// 港邊海裡立著花瓶岩；中間是烏鬼洞的珊瑚礁岩、黑輪攤和椰子攤、中澳沙灘（木平台躺椅、浮潛用具出租），沙灘外是清澈的淺水礁岩區（可以下水浮潛看海龜）；
// 東邊是海邊咖啡店的戶外座、美人洞的珊瑚礁崖和木棧道（看海的長椅）、潮間帶的礁岩。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { XIAOLIUQIU_ITEMS as I, KENTING_ITEMS } from './cityItems';

export const LQ = {
  W: 56,
  H: 44,
  // 遠景：天空、台灣海峽（對岸的大武山）的海平線
  horizon: 3.4,
  // 公路北邊一排店、碧雲寺的地面線；環島公路；南邊人行道
  shopLine: 10.4,
  road: { y0: 11.6, y1: 13.8 },
  walkY1: 15,
  temple: { x0: 21.5, x1: 34.5 },
  // 往港口的廣場（入口有白沙觀光港的牌樓）
  plaza: { x0: 0.5, x1: 12.6 },
  archY: 16.9,
  // 烏鬼洞的珊瑚礁岩
  cave: { x0: 13, x1: 19.6, line: 20.6 },
  // 白沙觀光港的碼頭（水泥岸）、渡輪站、交通船
  quay: { x0: 0, x1: 18.6, y0: 22, y1: 29.6 },
  terminal: { x0: 1, x1: 9.4, line: 25.4 },
  ferry: { x0: 1.2, x1: 11.6, water: 31.6 },
  // 花瓶岩（立在港邊的海裡）
  vase: { x: 16.6, y: 36.4 },
  // 中澳沙灘、木平台
  sand: { x0: 18.6, x1: 43, y0: 21.6 },
  shore: 30.4,
  deck: { x0: 21.6, x1: 34.4, y0: 25.2, y1: 28.4 },
  // 淺水礁岩區（可以浮潛）的範圍
  reef: { x0: 19.8, x1: 41.4, y0: 30.3, y1: 38.6 },
  // 浮潛用具出租的小攤
  rental: { x: 38.4, line: 25.8 },
  // 海邊咖啡店（戶外座在南邊的木平台上）
  cafe: { x0: 35, x1: 45, line: 18.4 },
  // 東邊：美人洞的珊瑚礁崖、木棧道、潮間帶礁岩
  cliff: { x0: 45.6, line: 24.2 },
  boardwalk: { x0: 43.4, y0: 24.8, y1: 29 },
  rockShelfY1: 31.8,
  cartY: 19.8,
} as const;

// 公路北邊的店（左到右），有 shop 的才買得到東西
type Text2 = { 'zh-TW': string; 'en-US': string };
export type LiuqiuShopKind = 'mahua' | 'dive' | 'inn' | 'gift' | 'seafood' | 'rental';
export const NORTH_SHOPS: { x0: number; x1: number; kind: LiuqiuShopKind; sign: string; wall: string; shop?: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  {
    x0: 1,
    x1: 8.4,
    kind: 'mahua',
    sign: '麻花捲',
    wall: '#f0e2c4',
    shop: {
      name: { 'zh-TW': '琉球麻花捲老店', 'en-US': 'Old Liuqiu Dough-Twist Shop' },
      call: { 'zh-TW': '剛炸好的麻花捲，原味、黑糖、海苔，酥到掉屑！', 'en-US': 'Fresh-fried dough twists — plain, brown sugar or seaweed, super crunchy!' },
      items: [I.mahuaTwist],
    },
  },
  { x0: 8.4, x1: 15, kind: 'dive', sign: '潛水', wall: '#d6eaf2' },
  { x0: 15, x1: 21.5, kind: 'inn', sign: '民宿', wall: '#f4f1e8' },
  { x0: 34.5, x1: 41, kind: 'gift', sign: '伴手禮', wall: '#f2dcc8' },
  { x0: 41, x1: 48, kind: 'seafood', sign: '海產', wall: '#e4ecd8' },
  { x0: 48, x1: 55, kind: 'rental', sign: '機車出租', wall: '#ece4d0' },
];

// 公路南邊的攤車：旗魚黑輪、現剖椰子
export const CARTS: { x: number; name: string; awning: string; food: string[]; shop: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  {
    x: 25,
    name: '旗魚黑輪',
    awning: '#1f5fa8',
    food: ['#e8c890', '#d8b070', '#e8c890'],
    shop: { name: { 'zh-TW': '旗魚黑輪攤', 'en-US': 'Swordfish Oden Stand' }, call: { 'zh-TW': '東港旗魚做的黑輪，現炸沾甜辣醬！', 'en-US': 'Swordfish fish cakes, fried to order with sweet chili sauce!' }, items: [I.swordfishOden] },
  },
  {
    x: 30.4,
    name: '椰子水',
    awning: '#2a9a5a',
    food: ['#6aa84a', '#6aa84a', '#6aa84a'],
    shop: { name: { 'zh-TW': '現剖椰子', 'en-US': 'Fresh Coconut' }, call: { 'zh-TW': '冰椰子現剖插吸管，浮潛完來一顆！', 'en-US': 'Iced coconuts cracked open — perfect after snorkeling!' }, items: [KENTING_ITEMS.coconut] },
  },
];

// 座位（12 個，順序 = 座位編號 621–632，不要調換）：
// 美人洞木棧道兩張長椅（面向大海，各 2 位）、中澳沙灘木平台兩支遮陽傘下的躺椅（各 2 位）、海邊咖啡店戶外兩張桌子（各 2 位）
export const WALK_BENCHES = [47.2, 52.6];
export const WALK_BENCH_Y = 27.6;
export const UMBRELLAS = [25, 31];
export const LOUNGER_Y = 27.2;
export const CAFE_TABLES = [37.6, 42.4];
export const CAFE_TABLE_Y = 21.4;

const pair = (xs: number[], y: number, facing: CitySeat['facing'], gap = 0.6): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - gap, y, facing },
    { x: x + gap, y, facing },
  ]);

export const XIAOLIUQIU_SEATS: CitySeat[] = [...pair(WALK_BENCHES, WALK_BENCH_Y, 'down'), ...pair(UMBRELLAS, LOUNGER_Y, 'down', 1), ...pair(CAFE_TABLES, CAFE_TABLE_Y - 0.7, 'down')];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export const XIAOLIUQIU_SHOPS: CityShop[] = [
  ...NORTH_SHOPS.flatMap((s): CityShop[] => {
    if (!s.shop) return [];
    const cx = (s.x0 + s.x1) / 2;
    return [{ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(cx - 1.6, LQ.shopLine, cx + 1.6, LQ.shopLine + 1.2), label: { x: cx, y: LQ.shopLine - 3.6 } }];
  }),
  ...CARTS.map((s): CityShop => ({ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(s.x - 1.3, LQ.cartY, s.x + 1.3, LQ.cartY + 1), label: { x: s.x, y: LQ.cartY - 2.7 } })),
];

// 淺水礁岩區（可以下水）：從沙灘的浪線往外一片，下緣彎彎的、兩端收回岸邊（像一個淺灣）
// pad：往外多畫一圈（淺水接深水的過渡色）
export function reefDepth(x: number, pad = 0): number {
  const mid = (LQ.reef.x0 + LQ.reef.x1) / 2;
  const half = (LQ.reef.x1 - LQ.reef.x0) / 2 + pad;
  const k = Math.max(0, 1 - Math.pow(Math.abs(x - mid) / half, 6));
  const depth = LQ.reef.y1 + pad + Math.sin(x * 0.55) * 0.5 + Math.sin(x * 1.3 + 1) * 0.25 - LQ.shore;
  return LQ.shore + depth * Math.sqrt(k);
}
export function inReef(x: number, y: number): boolean {
  return x > LQ.reef.x0 && x < LQ.reef.x1 && y > LQ.reef.y0 && y < reefDepth(x);
}
