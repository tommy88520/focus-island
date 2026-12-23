// 祕境 · 星空鐵道（隱藏地圖）：漂在星空裡的一座小車站，永遠是晚上。
// - 北邊：發光的鐵軌往銀河延伸，停著一列星空列車；中間那節車廂切開看得到裡面，走進去坐在窗邊看星星。
// - 月台、小站房、三個小攤子、觀星台（圓頂和望遠鏡，露台可以坐）。
// - 南邊：映著星空的水池、發光的花田、渾天儀、許願樹、星座牌；島的邊緣下面就是星星。
// 全部是原創的虛構地方。座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { STARTRAIN_ITEMS as I } from './cityItems';

export const ST = {
  W: 56,
  H: 44,
  // 鐵軌（軌面的 y）、月台
  rail: 17,
  platform: { x0: 1.6, x1: 54.4, y0: 17.2, y1: 21 },
  // 火車：車頭、切開的車廂、關著門的車廂（回台北從這裡上車）
  loco: { x0: 12.6, x1: 21.8 },
  car: { x0: 22.6, x1: 38, roof: 7.6, wall: 9.4, floor: 13.6, y1: 17.2 },
  car2: { x0: 38.7, x1: 48.4, door: 43.5 },
  // 站房、觀星台（地面線）
  house: { x0: 3.6, x1: 14.6, line: 27 },
  dome: { x: 47.4, line: 27.2 },
  terrace: { x0: 39.4, x1: 54.2, y0: 27, y1: 31 },
  // 小攤子
  stallLine: 27,
  stalls: { candy: 19.4, milk: 27.4, donut: 35.2 },
  // 水池、島的南緣
  pond: { x: 28, y: 35.4, rx: 5, ry: 2.3 },
  south: 40.6,
} as const;

// 島的邊緣：越往南越往內縮
export function edgeInset(y: number): number {
  const k = Math.max(0, (y - 21) / (ST.south - 21));
  return 1.6 + k * k * k * 7 + Math.sin(y * 1.3) * 0.25 * k;
}

// 座位（12 個，順序 = 座位編號 897–908，不要調換）：
// 月台東西兩張長椅（各 2 位）、車廂裡兩桌（各 2 位，面對面坐在窗邊）、觀星台兩張躺椅長凳（各 2 位）
export const PLATFORM_BENCHES = [7.4, 51.2];
export const PLATFORM_Y = 19.2;
export const CAR_TABLES = [26, 34.6];
export const CAR_Y = 15.5;
export const TERRACE_BENCHES = [42.4, 51];
export const TERRACE_Y = 29;

const sideBySide = (x: number, y: number): CitySeat[] => [
  { x: x - 0.6, y, facing: 'down' },
  { x: x + 0.6, y, facing: 'down' },
];
const faceToFace = (x: number, y: number): CitySeat[] => [
  { x: x - 1.15, y, facing: 'right' },
  { x: x + 1.15, y, facing: 'left' },
];
export const STARTRAIN_SEATS: CitySeat[] = [
  ...PLATFORM_BENCHES.flatMap((x) => sideBySide(x, PLATFORM_Y)),
  ...CAR_TABLES.flatMap((x) => faceToFace(x, CAR_Y)),
  ...TERRACE_BENCHES.flatMap((x) => sideBySide(x, TERRACE_Y)),
];

// 車廂靠月台這側的開口（中間）
export const CAR_DOOR = { x0: 28.7, x1: 31.9 };
export function walkable(x: number, y: number): boolean {
  const { car, platform, pond } = ST;
  if (x > car.x0 + 0.7 && x < car.x1 - 0.7 && y > car.floor + 0.35 && y < car.y1 - 0.5) return true;
  if (x > CAR_DOOR.x0 + 0.2 && x < CAR_DOOR.x1 - 0.2 && y > car.floor + 0.35 && y < platform.y0 + 0.5) return true;
  if (y < platform.y0 + 0.25 || y > ST.south - 0.3) return false;
  const e = edgeInset(y) + 0.45;
  if (x < e || x > ST.W - e) return false;
  return ((x - pond.x) / (pond.rx + 0.5)) ** 2 + ((y - pond.y) / (pond.ry + 0.35)) ** 2 > 1;
}

const at = (x: number): Rect => ({ x0: x - 1.6, y0: ST.stallLine, x1: x + 1.6, y1: ST.stallLine + 1.3 });
export const STARTRAIN_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '流星糖罐', 'en-US': 'The Shooting-Star Jar' },
    call: { 'zh-TW': '昨晚掉下來的最甜，含著它許願比較準喔！', 'en-US': 'Last night’s fell the sweetest. Make a wish while it melts!' },
    items: [I.meteorCandy],
    at: at(ST.stalls.candy),
    label: { x: ST.stalls.candy, y: ST.stallLine - 5.1 },
  },
  {
    name: { 'zh-TW': '月光牛奶站', 'en-US': 'The Moonlight Dairy' },
    call: { 'zh-TW': '溫溫的，加了一點月光。喝完再讀一頁就好～', 'en-US': 'Warm, with a splash of moonlight. One more page after this~' },
    items: [I.moonMilk],
    at: at(ST.stalls.milk),
    label: { x: ST.stalls.milk, y: ST.stallLine - 5.1 },
  },
  {
    name: { 'zh-TW': '星環甜甜圈', 'en-US': 'Planet-Ring Donuts' },
    call: { 'zh-TW': '每一顆都有自己的環，中間的洞也是現做的！', 'en-US': 'Each one has its own ring, and the hole is made fresh too!' },
    items: [I.ringDonut],
    at: at(ST.stalls.donut),
    label: { x: ST.stalls.donut, y: ST.stallLine - 5.1 },
  },
];
