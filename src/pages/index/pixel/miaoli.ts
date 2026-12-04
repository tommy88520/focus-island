// 苗栗三義・舊山線（獨立地圖，從台北車站搭台鐵過去）：北邊遠遠的是關刀山一帶的山稜和相思樹林；
// 舊山線鐵道從東到西穿過地圖：東邊鑽出隧道，經過勝興車站（日式木造站房、月台、「海拔最高點」石碑），往西過鐵橋跨過山谷；
// 鐵橋前面的谷裡是龍騰斷橋的紅磚橋墩，南邊有觀景台。車站南邊是勝興老街（擂茶店、粄條店、麻糬攤、木雕店），
// 再往南是種滿油桐樹的山坡（4–5 月開白花）。軌道上有鐵道自行車來回慢慢騎。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { MIAOLI_ITEMS as I } from './cityItems';

export const ML = {
  W: 56,
  H: 38,
  // 北邊的山、相思樹林（走不進去）
  forest: 10.4,
  // 舊山線鐵道（軌道中線）；東邊的隧道口
  rail: { y0: 10.7, y1: 12.1, mid: 11.4 },
  tunnel: { x: 52.6 },
  // 勝興車站：站房在鐵道北邊，月台在南邊
  station: { x0: 34, x1: 47, line: 10.6 },
  platform: { x0: 22.6, x1: 52, y0: 12.1, y1: 15.4 },
  signBoard: { x: 37.4, y: 13.4 },
  monument: { x: 49.4, y: 13.6 },
  // 西邊的山谷（魚藤坪溪）：上面是鐵橋，前面是龍騰斷橋的橋墩；谷的南緣是觀景台
  valley: { x0: 0, x1: 21.6, y0: 12.1, y1: 24.4 },
  piers: [2.6, 6.6, 10.6, 14.6, 18.6],
  pierBase: 22.6,
  deck: { x0: 2, x1: 20.4, y0: 24.4, y1: 27.6 },
  // 勝興老街：店屋的地面線、街道
  shopLine: 19.4,
  street: { y0: 19.4, y1: 24.4 },
  teaShop: { x0: 23.4, x1: 31.6 },
  banTiao: { x0: 33.2, x1: 39.2 },
  mochi: { x0: 40.6, x1: 45 },
  carving: { x0: 45.6, x1: 51 },
  house: { x0: 51.4, x1: 55.8 },
  // 南邊的油桐花山坡
  slope: 24.4,
} as const;

// 座位（12 個，順序 = 座位編號 705–716，不要調換）：
// 月台兩張長椅（背對畫面看鐵道和站房，各 2 位）、擂茶店前兩張木桌（左右對坐，各 2 位）、
// 斷橋觀景台一張長椅（背對畫面看斷橋，2 位）、油桐樹下一張長椅（面向畫面，2 位）
export const PLATFORM_BENCHES = [27.4, 33.2];
export const PLATFORM_BENCH_Y = 14.2;
export const TEA_TABLES = [25.6, 29.6];
export const TEA_TABLE_Y = 21.7;
export const DECK_BENCH = { x: 11, y: 25.6 };
export const TUNG_BENCH = { x: 40.4, y: 31.2 };

const pair = (x: number, y: number, facing: CitySeat['facing']): CitySeat[] => [
  { x: x - 0.6, y, facing },
  { x: x + 0.6, y, facing },
];
// 木桌兩邊各坐一個人，面對面
const sides = (x: number, y: number): CitySeat[] => [
  { x: x - 1.05, y, facing: 'right' },
  { x: x + 1.05, y, facing: 'left' },
];

export const MIAOLI_SEATS: CitySeat[] = [
  ...PLATFORM_BENCHES.flatMap((x) => pair(x, PLATFORM_BENCH_Y, 'up')),
  ...TEA_TABLES.flatMap((x) => sides(x, TEA_TABLE_Y)),
  ...pair(DECK_BENCH.x, DECK_BENCH.y, 'up'),
  ...pair(TUNG_BENCH.x, TUNG_BENCH.y, 'down'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const mid = (r: { x0: number; x1: number }) => (r.x0 + r.x1) / 2;

export const MIAOLI_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '客家擂茶', 'en-US': 'Hakka Pounded Tea' },
    call: { 'zh-TW': '自己拿擂棍磨芝麻、花生和茶葉，沖成一碗擂茶！', 'en-US': 'Grind sesame, peanuts and tea leaves with the pestle, then pour — your own bowl of lei cha!' },
    items: [I.leiCha],
    at: at(ML.teaShop.x0 + 0.4, ML.shopLine, ML.teaShop.x1 - 0.4, ML.shopLine + 0.9),
    label: { x: mid(ML.teaShop), y: ML.shopLine - 2.75 },
  },
  {
    name: { 'zh-TW': '客家粄條', 'en-US': 'Hakka Ban Tiao' },
    call: { 'zh-TW': '粄條加油蔥、韭菜，湯頭清甜！', 'en-US': 'Flat rice noodles with fried shallots and chives — light, sweet broth!' },
    items: [I.hakkaBanTiao],
    at: at(ML.banTiao.x0 + 0.3, ML.shopLine, ML.banTiao.x1 - 0.3, ML.shopLine + 0.9),
    label: { x: mid(ML.banTiao), y: ML.shopLine - 2.75 },
  },
  {
    name: { 'zh-TW': '客家麻糬', 'en-US': 'Hakka Mochi' },
    call: { 'zh-TW': '現搗麻糬沾花生糖粉！', 'en-US': 'Fresh-pounded mochi rolled in peanut sugar!' },
    items: [I.hakkaMochi],
    at: at(ML.mochi.x0 + 0.2, ML.shopLine, ML.mochi.x1 - 0.2, ML.shopLine + 0.9),
    label: { x: mid(ML.mochi), y: ML.shopLine - 2.75 },
  },
];
