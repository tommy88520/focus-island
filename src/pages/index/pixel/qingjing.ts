// 清境農場（台灣南投仁愛鄉，獨立地圖；高鐵到台中、轉客運上山）：海拔一千七百多公尺的高山農場。
// 北邊遠景是合歡山的稜線（冬天山頂有點白）、山谷裡的雲海；草原北緣是觀山牧區的木柵欄和看山的長椅。
// 西邊、中間是青青草原：起伏的綠草坡上有綿羊在吃草，中間是綿羊秀的圍欄（舞台、羊舍、看台），每 3 分鐘一場：
// 牧羊犬把羊從草坡上趕進圍欄 → 舞台上剪羊毛 → 謝幕、放羊回草原。
// 東北邊是高空觀景步道（木棧道沿著山谷邊、中間凸出一個觀景台），步道南邊是深深的山谷；山谷南邊是馬場（橢圓的跑道、馬廄）。
// 中間偏南一條台 14 甲線（山路），路南邊：遊客中心（客運站）、牧場鮮乳霜淇淋站、滇緬小館（火把）、歐風城堡民宿和它的咖啡茶屋（露天座位）。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { ALISHAN_ITEMS, QINGJING_ITEMS as I, SAPPORO_ITEMS } from './cityItems';

export const QJ = {
  W: 56,
  H: 44,
  // 遠景：天空、合歡山、山谷的雲海；草原北緣（再往北是山谷，不能走）
  mountainBase: 5.6,
  ridge: 7.9,
  // 高空觀景步道：沿著山谷北邊的木棧道，中間凸出一個觀景台
  skywalk: { x0: 38.4, x1: 56, y0: 10, y1: 11.3 },
  deck: { x0: 45.2, x1: 49.8, y1: 12.5 },
  // 步道南邊的山谷（崖壁＋谷底的樹和雲）
  gorge: { x0: 38.4, x1: 56, y0: 11.3, face: 13.4, y1: 16.4 },
  // 綿羊秀的圍欄（北邊有一道門）、剪羊毛的舞台
  arena: { x0: 15, x1: 31, y0: 18.4, y1: 25.4, gate0: 16.4, gate1: 19 },
  stage: { x0: 23.4, x1: 28.8, y0: 19.1, y1: 21.2 },
  // 羊舍
  barn: { x0: 8, x1: 13.6, line: 22.4 },
  // 馬場（橢圓跑道）、馬廄
  ranch: { cx: 45.6, cy: 22.8, rx: 6, ry: 4.4 },
  stable: { x0: 52.2, x1: 55.8, line: 22.2 },
  // 台 14 甲線（北邊草地路肩、南邊人行道、公車灣）
  road: { y0: 30.2, y1: 32.4 },
  walkY1: 33.2,
  // 路南邊的建築（line 是地面線）
  center: { x0: 0.8, x1: 11.4, line: 37.4 },
  kiosk: { x0: 13.4, x1: 19.4, line: 37.2 },
  yunnan: { x0: 21.2, x1: 31.2, line: 37.4 },
  cafe: { x0: 33, x1: 40, line: 37.2 },
  castle: { x0: 41, x1: 55.6, line: 38.6 },
  // 公車灣（客運停在這裡）
  busStop: { x: 6.6, y: 33.1 },
} as const;

type Text2 = { 'zh-TW': string; 'en-US': string };

// 店：牧場鮮乳霜淇淋站、滇緬小館、城堡民宿的咖啡茶屋（高山茶）
export const SHOP_DEFS: { key: 'milk' | 'yunnan' | 'tea'; name: Text2; call: Text2; items: ShopItem[] }[] = [
  {
    key: 'milk',
    name: { 'zh-TW': '牧場鮮乳霜淇淋', 'en-US': 'Farm Milk & Soft Serve' },
    call: { 'zh-TW': '高山牧場的鮮乳霜淇淋，濃濃奶香！再來一瓶清境鮮乳？', 'en-US': 'Rich milk soft serve from the mountain farm — and a bottle of fresh milk?' },
    items: [SAPPORO_ITEMS.milkSoftServe, I.qingjingMilk],
  },
  {
    key: 'yunnan',
    name: { 'zh-TW': '滇緬小館', 'en-US': 'Yunnan-Burmese Kitchen' },
    call: { 'zh-TW': '米干一碗！湯頭清甜，加點酸菜、辣椒更對味～', 'en-US': 'A bowl of migan! Light, sweet broth — add pickled greens and chili.' },
    items: [I.migan],
  },
  {
    key: 'tea',
    name: { 'zh-TW': '雲上茶屋', 'en-US': 'Cloud Teahouse' },
    call: { 'zh-TW': '泡一壺高山茶，坐在露台看雲海吧！', 'en-US': 'Brew a pot of high-mountain tea and watch the sea of clouds from the terrace!' },
    items: [ALISHAN_ITEMS.alishanTea],
  },
];

// 座位（12 個，順序 = 座位編號 657–668，不要調換）：
// 綿羊秀看台（5 位，背對畫面看圍欄裡的表演）、草原北緣看合歡山的長椅（2 位）、高空步道觀景台的長椅（2 位，面向山谷）、
// 茶屋露台的桌子（3 位，面向畫面）
export const BLEACHER_XS = [18.4, 20.6, 22.8, 25, 27.2];
export const BLEACHER_Y = 27;
export const RIDGE_BENCH = { x: 6, y: 9.3 };
export const DECK_SEATS = [46.6, 48.4];
export const DECK_SEAT_Y = 11.2;
export const CAFE_XS = [34.4, 36.5, 38.6];
export const CAFE_Y = 39.9;

export const QINGJING_SEATS: CitySeat[] = [
  ...BLEACHER_XS.map((x): CitySeat => ({ x, y: BLEACHER_Y, facing: 'up' })),
  { x: RIDGE_BENCH.x - 0.6, y: RIDGE_BENCH.y, facing: 'up' },
  { x: RIDGE_BENCH.x + 0.6, y: RIDGE_BENCH.y, facing: 'up' },
  ...DECK_SEATS.map((x): CitySeat => ({ x, y: DECK_SEAT_Y, facing: 'down' })),
  ...CAFE_XS.map((x): CitySeat => ({ x, y: CAFE_Y, facing: 'down' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const mid = (a: { x0: number; x1: number }) => (a.x0 + a.x1) / 2;
// 每間店站進去的範圍、名牌位置（跟 SHOP_DEFS 同順序）
const SHOP_SPOTS: { at: Rect; label: { x: number; y: number } }[] = [
  { at: at(mid(QJ.kiosk) - 1.5, QJ.kiosk.line, mid(QJ.kiosk) + 1.5, QJ.kiosk.line + 1.2), label: { x: mid(QJ.kiosk), y: QJ.kiosk.line - 4.3 } },
  { at: at(mid(QJ.yunnan) - 1.6, QJ.yunnan.line, mid(QJ.yunnan) + 1.6, QJ.yunnan.line + 1.2), label: { x: mid(QJ.yunnan), y: QJ.yunnan.line - 4.6 } },
  { at: at(mid(QJ.cafe) - 1.4, QJ.cafe.line, mid(QJ.cafe) + 1.4, QJ.cafe.line + 1.1), label: { x: mid(QJ.cafe), y: QJ.cafe.line - 4.8 } },
];

export const QINGJING_SHOPS: CityShop[] = SHOP_DEFS.flatMap((s, i): CityShop[] => {
  const spot = SHOP_SPOTS[i];
  return spot ? [{ name: s.name, call: s.call, items: s.items, at: spot.at, label: spot.label }] : [];
});

// 山谷西端是圓的：在 gorge 範圍裡、而且不在觀景台上
export function inGorge(x: number, y: number): boolean {
  const g = QJ.gorge;
  if (x < g.x0 || y < g.y0 || y > g.y1) return false;
  if (x > QJ.deck.x0 && x < QJ.deck.x1 && y < QJ.deck.y1) return false;
  // 西端：半個橢圓收起來
  const cy = (g.y0 + g.y1) / 2;
  const ry = (g.y1 - g.y0) / 2;
  if (x < g.x0 + ry * 0.9) {
    const k = (x - g.x0) / (ry * 0.9);
    return Math.abs(y - cy) < ry * Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)));
  }
  return true;
}

// 馬場的橢圓（圍欄裡不能走）
export function inRanch(x: number, y: number, pad = 0): boolean {
  const r = QJ.ranch;
  return ((x - r.cx) / (r.rx + pad)) ** 2 + ((y - r.cy) / (r.ry + pad)) ** 2 < 1;
}

// 草原起伏的明暗（看起來像一個個小山坡）：回傳 -1..1
export function hillShade(x: number, y: number): number {
  return Math.sin(x * 0.22 + y * 0.08) * 0.55 + Math.sin(x * 0.07 - y * 0.31 + 1.3) * 0.45;
}
