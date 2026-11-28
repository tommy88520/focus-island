// 九份（台灣，獨立地圖；台鐵到瑞芳再轉公車上山）：依山面海的山城。
// 北邊遠景是深澳灣、東北角的海和海上的基隆嶼，東邊是基隆山（雞籠山）；前面是看海的觀景台（長椅）。
// 中間是豎崎路的石階：兩旁三層樓的木造茶樓（雲海茶樓、山城茶館）、一串串紅燈籠，茶樓前的露台有茶桌，石階東邊的小平台有長椅。
// 再往南是基山街（窄窄的老街，店家賣芋圓、草仔粿、魚丸湯），過了老街是昇平戲院和輕便路，最南邊汽車路上是九份老街公車站。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { JIUFEN_ITEMS as I } from './cityItems';

export const JF = {
  W: 56,
  H: 44,
  // 遠景：天空到海平線、海到觀景台的欄杆
  horizon: 3.6,
  rail: 9.8,
  deckY1: 12.4,
  // 豎崎路的石階（中間一條，往南接基山街、再接輕便路）；平台（landing）是平的
  stairs: { x0: 25, x1: 31 },
  landings: [16.2, 24.6],
  // 西邊：雲海茶樓（露台有茶桌）、旁邊的礦工老屋
  teahouse: { x0: 11, x1: 24.6, line: 21 },
  minerHouse: { x0: 1, x1: 11, line: 17.6 },
  terraceY1: 24.3,
  // 東邊：山城茶館、石頭老屋、石階旁的小平台
  teahouse2: { x0: 31.4, x1: 45, line: 20.5 },
  stoneHouse: { x0: 45.6, x1: 55, line: 16.4 },
  // 基山街：北邊一排店面的地面線、街的南緣
  streetY0: 30.5,
  streetY1: 34.5,
  // 南邊一排（昇平戲院、老屋），面向輕便路
  southLine: 39.5,
  theater: { x0: 5, x1: 20 },
  // 汽車路（公車開過）
  roadY0: 41.6,
  busStop: { x0: 43.5, x1: 48.5 },
} as const;

// 基山街北邊的店面（左到右）：芋圓、草仔粿、伴手禮、魚丸、茶行、古早味（有 shop 的才買得到東西）
type Text2 = { 'zh-TW': string; 'en-US': string };
export type JiufenShopKind = 'taro' | 'caozai' | 'souvenir' | 'fishball' | 'tea' | 'candy';
const taroBall: ShopItem = { id: 'taroBall', emoji: '🍡', price: 45, name: { 'zh-TW': '九份芋圓（冰／熱）', 'en-US': 'Jiufen taro balls (iced / hot)' } };
const fishBallSoup: ShopItem = { id: 'fishBallSoup', emoji: '🍲', price: 40, name: { 'zh-TW': '魚丸湯', 'en-US': 'Fish ball soup' } };

export const STREET_SHOPS: { x0: number; x1: number; kind: JiufenShopKind; sign: string; shop?: { name: Text2; call: Text2; items: ShopItem[] } }[] = [
  { x0: 1, x1: 8.6, kind: 'taro', sign: '芋圓', shop: { name: { 'zh-TW': '阿婆芋圓', 'en-US': 'Grandma’s Taro Balls' }, call: { 'zh-TW': 'Q 彈的芋圓、地瓜圓，冰的熱的都有喔！', 'en-US': 'Chewy taro and sweet-potato balls — iced or hot!' }, items: [taroBall] } },
  { x0: 8.6, x1: 16.6, kind: 'caozai', sign: '草仔粿', shop: { name: { 'zh-TW': '草仔粿', 'en-US': 'Mugwort Cakes' }, call: { 'zh-TW': '剛蒸好的草仔粿，菜脯米的、紅豆的！', 'en-US': 'Fresh steamed mugwort cakes — radish or red bean!' }, items: [I.caozaiguo] } },
  { x0: 16.6, x1: 24.6, kind: 'souvenir', sign: '伴手禮' },
  { x0: 31.4, x1: 39.2, kind: 'fishball', sign: '魚丸', shop: { name: { 'zh-TW': '魚丸伯', 'en-US': 'Fish Ball Uncle' }, call: { 'zh-TW': '手打魚丸湯，加點芹菜！', 'en-US': 'Hand-made fish ball soup, with a pinch of celery!' }, items: [fishBallSoup] } },
  { x0: 39.2, x1: 47.2, kind: 'tea', sign: '茶行' },
  { x0: 47.2, x1: 55, kind: 'candy', sign: '古早味' },
];

// 座位（12 個，順序 = 座位編號 609–620，不要調換）：
// 觀景台兩張石椅（面向海，各 2 位）、雲海茶樓露台兩張茶桌（各 2 位）、石階東邊小平台兩張長椅（各 2 位）
export const DECK_BENCHES = [5.6, 50.4];
export const DECK_BENCH_Y = 11.3;
export const TEA_TABLES = [15.4, 21];
export const TEA_TABLE_Y = 23.4;
export const PLATFORM_BENCHES = [37, 43.4];
export const PLATFORM_BENCH_Y = 24.7;

const pair = (xs: number[], y: number, facing: CitySeat['facing']): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y, facing },
    { x: x + 0.6, y, facing },
  ]);

export const JIUFEN_SEATS: CitySeat[] = [...pair(DECK_BENCHES, DECK_BENCH_Y, 'up'), ...pair(TEA_TABLES, TEA_TABLE_Y - 0.7, 'down'), ...pair(PLATFORM_BENCHES, PLATFORM_BENCH_Y, 'down')];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 茶樓的櫃台（雲海茶樓門口）：買烏龍茶
const TEA_COUNTER = { x: 13, y: JF.teahouse.line };

export const JIUFEN_SHOPS: CityShop[] = [
  ...STREET_SHOPS.flatMap((s): CityShop[] => {
    if (!s.shop) return [];
    const cx = (s.x0 + s.x1) / 2;
    return [{ name: s.shop.name, call: s.shop.call, items: s.shop.items, at: at(cx - 1.6, JF.streetY0, cx + 1.6, JF.streetY0 + 1.2), label: { x: cx, y: JF.streetY0 - 4.6 } }];
  }),
  {
    name: { 'zh-TW': '雲海茶樓（露台茶席）', 'en-US': 'Sea of Clouds Teahouse' },
    call: { 'zh-TW': '來壺高山烏龍，配著海景慢慢喝～', 'en-US': 'A pot of high-mountain oolong with a sea view~' },
    items: [I.teahouseOolong],
    at: at(TEA_COUNTER.x - 1.4, TEA_COUNTER.y, TEA_COUNTER.x + 1.4, TEA_COUNTER.y + 1),
    label: { x: TEA_COUNTER.x, y: TEA_COUNTER.y - 1.4 },
  },
];
