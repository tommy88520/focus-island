// 祕境 · 蒸汽飛空港（隱藏地圖）：浮在雲海上的一座港口平台，靠蒸汽和齒輪撐在半空中。
// - 北邊一排：玻璃拱頂的候船大廳（走進去坐）、鐘塔一樓的齒輪咖啡館（走進去坐）、靠港的大飛空艇（走舷梯上甲板坐）。
// - 平台：石板廣場、中間的黃銅羅盤、三家小店；東南角是接駁小艇的登船口（車站）。
// - 平台下面是鐵架、大齒輪和雲。全部是原創的虛構地方。座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { AIRSHIP_ITEMS as I } from './cityItems';

export const SP = {
  W: 56,
  H: 44,
  // 平台：北緣、南緣、東西兩端；東南角缺一塊（bay），接駁小艇停在那裡
  quay: { x0: 1, x1: 55, y0: 24, y1: 37.4 },
  bay: { x: 47.5, y: 26.8 },
  // 候船大廳、鐘塔（室內地板 floor 到 y1）
  hall: { x0: 2, x1: 17, roof: 12.6, floor: 19, y1: 24 },
  tower: { x0: 21, x1: 33, floor: 19, y1: 24 },
  clock: { x: 27, y: 9.4 },
  // 大飛空艇：甲板、舷梯、氣囊
  deck: { x0: 36.5, x1: 54.5, y0: 17.2, y1: 20.6 },
  gang: { x0: 44.6, x1: 46.4 },
  balloon: { x: 45.5, y: 7.4, rx: 10.1, ry: 4.7 },
  cabin: { x0: 50.4, x1: 54.1, line: 18 },
  // 小店（地面線、中心）
  stallLine: 30,
  stalls: { bun: 6.6, cookie: 13.8, tea: 37.6 },
  compass: { x: 27, y: 30.4, r: 3 },
  // 接駁小艇的登船口
  ferry: { x: 51.8, line: 36, y0: 34.7, y1: 35.9 },
} as const;

// 座位（12 個，順序 = 座位編號 885–896，不要調換）：
// 候船大廳兩張長椅（各 2 位）、飛空艇甲板兩張長椅（各 2 位）、齒輪咖啡館兩桌（各 2 位，面對面）
export const HALL_BENCHES = [5.8, 13.2];
export const HALL_Y = 21.7;
export const DECK_BENCHES = [40.6, 48];
export const DECK_Y = 18.9;
export const CAFE_TABLES = [24.2, 29.8];
export const CAFE_Y = 21.9;

const sideBySide = (x: number, y: number): CitySeat[] => [
  { x: x - 0.6, y, facing: 'down' },
  { x: x + 0.6, y, facing: 'down' },
];
const faceToFace = (x: number, y: number): CitySeat[] => [
  { x: x - 0.95, y, facing: 'right' },
  { x: x + 0.95, y, facing: 'left' },
];
export const AIRSHIP_SEATS: CitySeat[] = [
  ...HALL_BENCHES.flatMap((x) => sideBySide(x, HALL_Y)),
  ...DECK_BENCHES.flatMap((x) => sideBySide(x, DECK_Y)),
  ...CAFE_TABLES.flatMap((x) => faceToFace(x, CAFE_Y)),
];

// 走得到的地方：平台、大廳和咖啡館裡面、舷梯、甲板
export function walkable(x: number, y: number): boolean {
  const { quay, bay, hall, tower, deck, gang } = SP;
  if (x > quay.x0 + 0.5 && x < quay.x1 - 0.5 && y > quay.y0 + 0.35 && y < quay.y1 - 0.4 && (x < bay.x - 0.4 || y < bay.y - 0.3)) return true;
  for (const b of [hall, tower]) if (x > b.x0 + 0.9 && x < b.x1 - 0.9 && y > b.floor + 0.3 && y < b.y1 + 0.5) return true;
  if (x > gang.x0 + 0.3 && x < gang.x1 - 0.3 && y > deck.y1 - 0.5 && y < quay.y0 + 0.5) return true;
  return x > deck.x0 + 0.4 && x < deck.x1 - 0.4 && y > deck.y0 + 0.35 && y < deck.y1 - 0.25;
}

const at = (x: number): Rect => ({ x0: x - 1.7, y0: SP.stallLine, x1: x + 1.7, y1: SP.stallLine + 1.3 });
export const AIRSHIP_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '汽笛包子鋪', 'en-US': 'The Whistling Bun' },
    call: { 'zh-TW': '汽笛一響就是出籠！小心燙，先咬一小口～', 'en-US': 'When the whistle blows, they’re done! Hot — take a small bite first~' },
    items: [I.steamBun],
    at: at(SP.stalls.bun),
    label: { x: SP.stalls.bun, y: SP.stallLine - 4.9 },
  },
  {
    name: { 'zh-TW': '齒輪餅乾坊', 'en-US': 'Cogwheel Cookies' },
    call: { 'zh-TW': '兩片卡在一起剛剛好，一片現在吃、一片留給專心完的你！', 'en-US': 'Two of them mesh perfectly: one for now, one for when you finish!' },
    items: [I.gearCookie],
    at: at(SP.stalls.cookie),
    label: { x: SP.stalls.cookie, y: SP.stallLine - 4.9 },
  },
  {
    name: { 'zh-TW': '老鍋爐茶站', 'en-US': 'Old Boiler Tea Stop' },
    call: { 'zh-TW': '這顆鍋爐退休以後改煮奶茶，一樣很有力！', 'en-US': 'This boiler retired from flying and took up milk tea. Still full of power!' },
    items: [I.boilerMilkTea],
    at: at(SP.stalls.tea),
    label: { x: SP.stalls.tea, y: SP.stallLine - 4.9 },
  },
];
