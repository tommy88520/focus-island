// 異世界 · 起始之村（隱藏地圖：在主地圖 101 前的馬路被卡通卡車「咻—」撞到，就轉生到這裡）：RPG 新手村。
// 北邊是藍天白雲、遠山和山上的城堡（天上有兩個月亮、城堡上浮著魔法光環，偶爾有小龍飛過）；
// 中間是冒險者公會（木造兩層樓、門口的任務板、前面的露天酒館座位），公會前是噴水池廣場；
// 西邊是風車、麥田、大樹和水井，東邊過小溪是民宅、女神像（抽技能）和營火；
// 南邊的路上是三家店（肉肉燒烤攤、史萊姆果凍屋、藥草鋪）和裝飾用的武器店，西南角是回台北的歸還之陣。全部是原創的虛構地方。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { ISEKAI_ITEMS as I } from './cityItems';

export const IK = {
  W: 56,
  H: 45,
  // 草地從這裡開始（再往北是森林邊、遠山和天空）
  horizon: 9.6,
  walkY0: 10.9,
  // 冒險者公會：地面線、中心、左右
  guild: { x: 28, line: 19, x0: 20, x1: 36 },
  // 公會前的木平台（露天酒館）
  deck: { x0: 20.4, x1: 35.6, y0: 18.6, y1: 23.2 },
  // 任務板（公會門口左邊）
  board: { x: 17.4, line: 20.8 },
  // 噴水池廣場（石板地的橢圓）、噴水池
  plaza: { x: 28, y: 27.6, rx: 9.6, ry: 4.6 },
  fountain: { x: 28, y: 27.5, rx: 2.5, ry: 1.35 },
  // 東西向的大路、南邊的商店街
  road: { y0: 26.5, y1: 28.6 },
  south: { y0: 37.7, y1: 39.7 },
  // 廣場往南到商店街的小路
  lane: { x0: 26.6, x1: 29.4 },
  // 三家店＋裝飾用的武器店（地面線、中心）
  shopLine: 37.5,
  shops: { meat: 15.2, jelly: 22.6, herb: 34.2 },
  weapon: { x: 49.6, line: 37.5 },
  // 西邊：風車、麥田、大樹、水井
  windmill: { x: 3.8, line: 16.4 },
  field: { x0: 7.4, x1: 16.6, y0: 11.4, y1: 15.8 },
  tree: { x: 8, line: 21.0 },
  well: { x: 14.2, line: 23.7 },
  // 東邊：女神像（抽技能）、營火
  goddess: { x: 48.6, line: 21.8 },
  campfire: { x: 48.6, y: 31.1 },
  // 民宅（地面線、中心、seed）
  houses: [
    { x: 47.2, line: 15.4, seed: 1 },
    { x: 52.6, line: 15.4, seed: 2 },
    { x: 3.8, line: 33.0, seed: 3 },
    { x: 9.6, line: 33.0, seed: 4 },
  ],
  // 歸還之陣（回台北的地方）、歡迎木牌
  portal: { x: 7.2, y: 41.7 },
  welcome: { x: 11.4, y: 40.9 },
} as const;

// 小溪：從北邊的森林流下來，往南流出地圖（中心線的 x；寬 ±CREEK_HALF 格）
export const CREEK_HALF = 0.9;
export const creekX = (y: number): number => 42 + 1.6 * Math.sin(y * 0.16);

// 座位（12 個，順序 = 座位編號 765–776，不要調換）：
// 公會酒館兩張木桌（各 2 位）、噴水池兩邊的長椅（各 2 位）、營火邊的木頭椅（2 位）、大樹下的長椅（2 位）
export const TAVERN_TABLES = [23.6, 32.4];
export const TAVERN_TABLE_Y = 22.3;
export const FOUNTAIN_BENCHES = [21.4, 34.6];
export const FOUNTAIN_BENCH_Y = 30.1;
export const FIRE_LOG = { x: IK.campfire.x, y: 29.7 };
export const TREE_BENCH = { x: IK.tree.x, y: 23.3 };

const pair = (xs: number[], y: number, facing: CitySeat['facing']): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y, facing },
    { x: x + 0.6, y, facing },
  ]);

export const ISEKAI_SEATS: CitySeat[] = [
  ...pair(TAVERN_TABLES, TAVERN_TABLE_Y - 0.7, 'down'),
  ...pair(FOUNTAIN_BENCHES, FOUNTAIN_BENCH_Y, 'down'),
  ...pair([FIRE_LOG.x], FIRE_LOG.y, 'down'),
  ...pair([TREE_BENCH.x], TREE_BENCH.y, 'down'),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const shopAt = (x: number): Rect => at(x - 1.6, IK.shopLine, x + 1.6, IK.shopLine + 1.3);

export const ISEKAI_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '肉肉燒烤攤', 'en-US': 'Meaty Grill Stand' },
    call: { 'zh-TW': '冒險前先吃一根帶骨大肉，HP 直接補滿！', 'en-US': 'Grab some meat on the bone before your quest — full HP guaranteed!' },
    items: [I.bigMeat],
    at: shopAt(IK.shops.meat),
    label: { x: IK.shops.meat, y: IK.shopLine - 5.5 },
  },
  {
    name: { 'zh-TW': '史萊姆果凍屋', 'en-US': 'Slime Jelly House' },
    call: { 'zh-TW': '放心，是果凍，不是真的史萊姆！Q 彈 Q 彈～', 'en-US': 'Relax, it’s jelly — not a real slime! Wobbly wobbly~' },
    items: [I.slimeJelly],
    at: shopAt(IK.shops.jelly),
    label: { x: IK.shops.jelly, y: IK.shopLine - 6.0 },
  },
  {
    name: { 'zh-TW': '藥草鋪', 'en-US': 'Herbalist' },
    call: { 'zh-TW': '回復藥草茶，讀書讀到 MP 見底就來一杯。', 'en-US': 'Healing herb tea — for when studying drains your MP to zero.' },
    items: [I.herbTea],
    at: shopAt(IK.shops.herb),
    label: { x: IK.shops.herb, y: IK.shopLine - 5.9 },
  },
];
