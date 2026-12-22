// 祕境 · 運河水都（隱藏地圖）：整座城蓋在淺淺的潟湖上，沒有馬路，出門靠船和橋。
// 由北往南：
// - 遠景：早晨的天空、潟湖、海平線上一整排圓頂和尖塔的剪影。
// - 北岸三座小島：西邊彩色石造樓和水巷咖啡座、中間鐘樓廣場（鐘樓、兩翼拱廊、貝殼噴泉）、東邊彩色石造樓和花市；
//   島和島之間是小水道（東邊那條有水門），用拱橋接起來。
// - 主運河：小船來來去去，水位會漲退；南岸停著三艘水上市場的攤船，三座橋跨過去。
// - 南岸：玻璃工坊、潮位柱、樹、造船屋；再往南的內港停著兩艘船屋（走上甲板可以坐），東邊是水上巴士碼頭（車站）。
// 全部是原創的虛構地方。座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { CANALCITY_ITEMS as I } from './cityItems';

export const CC = {
  W: 56,
  H: 44,
  // 潟湖的水平線
  horizon: 5,
  // 北岸三座島（x 範圍）、南緣（主運河北岸）
  isles: { west: { x0: 0, x1: 17.2 }, mid: { x0: 20.8, x1: 37.2 }, east: { x0: 40.8, x1: 56 } },
  bankN: 19.5,
  bankS: 26.5,
  // 南岸南緣（內港）
  quayS: 33,
  // 房子的地面線
  houseLine: 13,
  hallLine: 12.6,
  // 小水道上的拱橋（東西向，y 範圍是橋面）
  sideBridges: [
    { x0: 17.2, x1: 20.8 },
    { x0: 37.2, x1: 40.8 },
  ],
  sideBridgeY: { y0: 15.4, y1: 17.2 },
  // 跨主運河的橋（南北向）：中線、半寬；中間那座是大石橋
  bridges: [
    { x: 4.2, half: 1, grand: false },
    { x: 29, half: 1.7, grand: true },
    { x: 48.4, half: 1, grand: false },
  ],
  // 鐘樓、噴泉、水門（底部中間）
  tower: { x: 29, y: 12.6 },
  fountain: { x: 29, y: 16.3 },
  gate: { x: 39, y: 11.4 },
  // 水上市場三艘攤船（中心 x、船底）
  marketY: 26.42,
  market: { skewer: 10.4, soda: 16.2, tart: 22 },
  // 南岸的玻璃工坊、造船屋（地面線）、潮位柱
  glass: { x0: 0.5, x1: 6.7, line: 31.8 },
  yard: { x0: 49.6, x1: 55.6, line: 31.8 },
  gauge: { x: 35.3, y: 29.4 },
  // 船屋：船身 x 範圍、甲板 y 範圍、船艙 x 範圍、跳板 x
  boats: [
    { x0: 5, x1: 18, cabin: { x0: 5.8, x1: 11 }, plank: 12.6 },
    { x0: 21, x1: 34, cabin: { x0: 27.8, x1: 33 }, plank: 26.4 },
  ],
  deck: { y0: 34.5, y1: 37.3 },
  // 水上巴士碼頭（往內港伸出去的木棧台）、停著的水上巴士（吃水線）
  pier: { x0: 40, x1: 47.4, y1: 36.1 },
  bus: { x: 43.8, water: 38.9 },
  // 內港東南角的燈塔小島
  islet: { x: 52.6, y: 40.4 },
} as const;

// 座位（12 個，順序 = 座位編號 861–872，不要調換）：
// 運河邊咖啡座兩桌（各 2 位，面對面）、鐘樓廣場兩張長椅（各 2 位，面向運河）、
// 西邊船屋甲板的小桌（2 位，面對面）、東邊船屋甲板的軟墊沙發（2 位，面向內港）
export const CAFE_TABLES = [8, 13];
export const CAFE_Y = 17.7;
export const SQUARE_BENCHES = [24.4, 33.6];
export const SQUARE_Y = 18.1;
export const DECK_TABLE = { x: 15.2, y: 36.3 };
export const DECK_SOFA = { x: 23.7, y: 36.2 };

const faceToFace = (x: number, y: number): CitySeat[] => [
  { x: x - 0.85, y, facing: 'right' },
  { x: x + 0.85, y, facing: 'left' },
];
const sideBySide = (x: number, y: number): CitySeat[] => [
  { x: x - 0.6, y, facing: 'down' },
  { x: x + 0.6, y, facing: 'down' },
];

export const CANALCITY_SEATS: CitySeat[] = [
  ...CAFE_TABLES.flatMap((x) => faceToFace(x, CAFE_Y)),
  ...SQUARE_BENCHES.flatMap((x) => sideBySide(x, SQUARE_Y)),
  ...faceToFace(DECK_TABLE.x, DECK_TABLE.y),
  ...sideBySide(DECK_SOFA.x, DECK_SOFA.y),
];

// 走得到的地方：三座島、南岸、橋、船屋甲板和跳板、碼頭；其他都是水
export function walkable(x: number, y: number): boolean {
  const { west, mid, east } = CC.isles;
  if (y > CC.houseLine + 0.1 && y < CC.bankN - 0.3) {
    if (x > west.x0 + 0.3 && x < west.x1 - 0.25) return true;
    if (x > mid.x0 + 0.25 && x < mid.x1 - 0.25) return true;
    if (x > east.x0 + 0.25 && x < east.x1 - 0.3) return true;
  }
  if (x > 0.3 && x < CC.W - 0.3 && y > CC.bankS + 0.25 && y < CC.quayS - 0.25) return true;
  if (y > CC.sideBridgeY.y0 + 0.3 && y < CC.sideBridgeY.y1 - 0.1 && CC.sideBridges.some((b) => x > b.x0 - 0.4 && x < b.x1 + 0.4)) return true;
  if (y > CC.bankN - 0.5 && y < CC.bankS + 0.5 && CC.bridges.some((b) => Math.abs(x - b.x) < b.half - 0.3)) return true;
  for (const b of CC.boats) {
    if (Math.abs(x - b.plank) < 0.45 && y > CC.quayS - 0.4 && y < CC.deck.y0 + 0.5) return true;
    if (x > b.x0 + 0.7 && x < b.x1 - 0.7 && y > CC.deck.y0 + 0.25 && y < CC.deck.y1 - 0.25) return true;
  }
  return x > CC.pier.x0 + 0.25 && x < CC.pier.x1 - 0.25 && y > CC.quayS - 0.4 && y < CC.pier.y1 - 0.2;
}

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const boatAt = (x: number): Rect => at(x - 1.7, CC.bankS + 0.1, x + 1.7, CC.bankS + 1.4);

export const CANALCITY_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '老船夫烤魚船', 'en-US': 'The Old Boatman’s Grill' },
    call: { 'zh-TW': '清早剛撈上來的，刷上海鹽和檸檬，趁熱吃！', 'en-US': 'Caught at dawn, brushed with sea salt and lemon — eat it hot!' },
    items: [I.canalSkewer],
    at: boatAt(CC.market.skewer),
    label: { x: CC.market.skewer, y: CC.marketY - 3.7 },
  },
  {
    name: { 'zh-TW': '港口蘇打船', 'en-US': 'Harbor Soda Boat' },
    call: { 'zh-TW': '藍色的是海、氣泡是浪，喝一口就到港口！', 'en-US': 'Blue for the sea, bubbles for the waves — one sip and you’re in port!' },
    items: [I.harborSoda],
    at: boatAt(CC.market.soda),
    label: { x: CC.market.soda, y: CC.marketY - 3.7 },
  },
  {
    name: { 'zh-TW': '鐘聲甜點船', 'en-US': 'The Bell Bakery Boat' },
    call: { 'zh-TW': '鐘一敲就出爐，杏仁塔還燙手喔～', 'en-US': 'Out of the oven when the bell rings — careful, the tarts are still hot~' },
    items: [I.bellTart],
    at: boatAt(CC.market.tart),
    label: { x: CC.market.tart, y: CC.marketY - 3.7 },
  },
];

// ── 潮水：8 分鐘一個漲退循環（用真的時間算，大家看到的一樣）。0 = 退潮、1 = 滿潮 ──
const TIDE_CYCLE = 480;
export function tide(ms: number): number {
  return (1 - Math.cos(((ms / 1000) % TIDE_CYCLE) / TIDE_CYCLE * Math.PI * 2)) / 2;
}
// 鐘樓：台灣時間整點敲 24 秒、每刻鐘輕輕敲 6 秒；回傳鐘擺多大（0 = 沒在敲）、是不是整點
export function chime(ms: number): { swing: number; hour: boolean } {
  const s = (ms / 1000) % 3600;
  const q = s % 900;
  const hour = s < 900;
  const len = hour ? 24 : 6;
  return { swing: q < len ? Math.min(1, (len - q) / 3) : 0, hour };
}
