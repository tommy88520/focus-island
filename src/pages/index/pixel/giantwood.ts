// 祕境 · 巨木之森（隱藏地圖）：一棵大到看不到頂的巨木，村子就蓋在它的樹根和樹枝上。
// - 樓上（樹枝）：樹幹前面的環形棧道，左右各一段藤蔓吊橋，通到西樹屋（小桌）和東樹屋（看風景的長椅）；兩道木樓梯貼著樹幹下到地面。
// - 樹幹裡：挖空的樹洞圖書室，走進去可以坐。
// - 地面：西邊樹根隧道裡的鼴鼠列車（車站）、三家大蘑菇攤子、樹根前的苔蘚長椅；東邊小溪、藤蔓橋、年輪台和蘑菇圈。
// 全部是原創的虛構地方。座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { GIANTWOOD_ITEMS as I } from './cityItems';

export const GW = {
  W: 56,
  H: 44,
  // 巨木：中線、上半段的半寬、樹根開始張開的 y、樹腳
  trunk: { x: 28, half: 9, flare: 17, foot: 26 },
  // 樹枝上的棧道（站得到的 y 範圍）、左右樹屋平台、中間環形棧道、吊橋
  deck: { y0: 12, y1: 14.2 },
  west: { x0: 1.6, x1: 13.4 },
  east: { x0: 42.6, x1: 54.4 },
  ring: { x0: 18, x1: 38 },
  houseLine: 12.2,
  houses: [4.9, 51.1],
  // 貼著樹幹的兩道樓梯（中線 x）
  stairs: [20.9, 35.1],
  // 樹洞圖書室：洞口的範圍（拱頂 y0、地板 y1）、裡面地板的北緣
  hollow: { x0: 23.4, x1: 32.6, y0: 15.6, floor: 21.6, y1: 26.2 },
  // 地面（林間空地）的北緣、南緣
  ground: 26.2,
  south: 41.4,
  // 三家蘑菇攤（地面線、中心）
  stallLine: 32,
  stalls: { cookie: 12.6, tea: 18.6, soup: 37.6 },
  // 樹根隧道（車站）
  tunnel: { x: 5, line: 30.6 },
  // 東邊的溪（中線大約 x）、藤蔓橋
  bridge: { y0: 33.2, y1: 34.9 },
  // 年輪台、蘑菇圈
  rings: { x: 50.4, y: 31.2 },
  fairy: { x: 50.4, y: 37.4 },
} as const;

// 溪的中線：彎彎的往南流；半寬 1.5 格
export const STREAM_HALF = 1.5;
export function streamX(y: number): number {
  return 43.4 + Math.sin(y * 0.42) * 0.9;
}
// 爬在地上的大樹根（起點、終點、起點的粗細）
export const ROOTS: { x0: number; y0: number; x1: number; y1: number; r: number }[] = [
  { x0: 17, y0: 24.6, x1: 8.6, y1: 28.6, r: 1.5 },
  { x0: 18.4, y0: 25.4, x1: 14.6, y1: 29.4, r: 1.1 },
  { x0: 39, y0: 24.6, x1: 41, y1: 28.2, r: 1.3 },
  { x0: 37.4, y0: 25.4, x1: 38, y1: 29.2, r: 0.9 },
];

// 座位（12 個，順序 = 座位編號 873–884，不要調換）：
// 樹根前兩張苔蘚長椅（各 2 位）、西樹屋的小桌（2 位，面對面）、東樹屋的長椅（2 位）、樹洞圖書室兩桌（各 2 位，面對面）
export const MOSS_BENCHES = [22.6, 33.4];
export const MOSS_Y = 36.2;
export const HUT_TABLE = { x: 10.4, y: 13.1 };
export const HUT_BENCH = { x: 45.6, y: 13 };
export const LIBRARY_TABLES = [25.8, 30.2];
export const LIBRARY_Y = 24.3;

const faceToFace = (x: number, y: number): CitySeat[] => [
  { x: x - 0.85, y, facing: 'right' },
  { x: x + 0.85, y, facing: 'left' },
];
const sideBySide = (x: number, y: number): CitySeat[] => [
  { x: x - 0.6, y, facing: 'down' },
  { x: x + 0.6, y, facing: 'down' },
];
export const GIANTWOOD_SEATS: CitySeat[] = [
  ...MOSS_BENCHES.flatMap((x) => sideBySide(x, MOSS_Y)),
  ...faceToFace(HUT_TABLE.x, HUT_TABLE.y),
  ...sideBySide(HUT_BENCH.x, HUT_BENCH.y),
  ...LIBRARY_TABLES.flatMap((x) => faceToFace(x, LIBRARY_Y)),
];

function segDist(x: number, y: number, s: (typeof ROOTS)[number]): { d: number; t: number } {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / (dx * dx + dy * dy)));
  return { d: Math.hypot(x - s.x0 - dx * t, y - s.y0 - dy * t), t };
}
// 走得到的地方：樹枝棧道、樓梯、樹洞、林間空地（扣掉溪和大樹根）
export function walkable(x: number, y: number): boolean {
  const { deck, west, east, ring, hollow } = GW;
  if (y > deck.y0 + 0.2 && y < deck.y1 - 0.2 && ((x > west.x0 + 0.4 && x < west.x1) || (x > ring.x0 + 0.2 && x < ring.x1 - 0.2) || (x > east.x0 && x < east.x1 - 0.4))) return true;
  if (y > 12.7 && y < 13.7 && x > west.x1 - 0.5 && x < east.x0 + 0.5) return true;
  if (y > 13.4 && y < GW.ground + 0.6 && GW.stairs.some((s) => Math.abs(x - s) < 0.65)) return true;
  if (x > hollow.x0 + 0.7 && x < hollow.x1 - 0.7 && y > hollow.floor + 0.3 && y < GW.ground + 0.6) return true;
  if (y < GW.ground + 0.2 || y > GW.south || x < 0.5 || x > GW.W - 0.5) return false;
  if (Math.abs(x - streamX(y)) < STREAM_HALF + 0.25) return y > GW.bridge.y0 + 0.3 && y < GW.bridge.y1 - 0.2;
  return !ROOTS.some((s) => {
    const { d, t } = segDist(x, y, s);
    return d < s.r * (1 - t * 0.75) + 0.15;
  });
}

const at = (x: number): Rect => ({ x0: x - 1.6, y0: GW.stallLine, x1: x + 1.6, y1: GW.stallLine + 1.3 });
export const GIANTWOOD_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '熊蜂餅乾屋', 'en-US': 'Bumblebee Bakery' },
    call: { 'zh-TW': '樹頂的野蜂蜜加今年的榛果，咬下去會咔滋一聲！', 'en-US': 'Treetop honey and this year’s hazelnuts — listen for the crunch!' },
    items: [I.honeyNutCookie],
    at: at(GW.stalls.cookie),
    label: { x: GW.stalls.cookie, y: GW.stallLine - 4.7 },
  },
  {
    name: { 'zh-TW': '莓果茶屋', 'en-US': 'Berry Tea House' },
    call: { 'zh-TW': '紅的提神、藍的安神，混在一起剛剛好專心～', 'en-US': 'Red to wake you, blue to calm you — mixed, just right for focus~' },
    items: [I.berryTea],
    at: at(GW.stalls.tea),
    label: { x: GW.stalls.tea, y: GW.stallLine - 4.7 },
  },
  {
    name: { 'zh-TW': '菇菇湯鍋', 'en-US': 'The Mushroom Pot' },
    call: { 'zh-TW': '鍋子從早上滾到現在，來一碗暖暖的濃湯！', 'en-US': 'It has been simmering since morning — come warm up with a bowl!' },
    items: [I.mushroomSoup],
    at: at(GW.stalls.soup),
    label: { x: GW.stalls.soup, y: GW.stallLine - 4.7 },
  },
];
