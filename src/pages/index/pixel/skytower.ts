// 祕境 · 雲頂試煉塔（隱藏地圖）：一座插進雲海裡的巨大石塔，修行者從一樓報名，一層一層往上挑戰，越專注爬得越高。
// 塔有五層（CityDef.floors）：同一個座標系裡由上到下是 5F、4F、1F（y 0–44），再來是 2F 石像殿（47–69）、3F 迷宮（73–98），
// 畫面只看得到自己在的那層，搭電梯換層；關卡規則在 tower.ts、2F 和 3F 的美術在 skytowerTrials.ts。
// 北邊是頂樓的雲海露台（夕陽、遠方浮在雲上的山頭、風旗、看雲海的長椅）；
// 中間是下沉式的圓形擂台（一圈圈階梯觀眾席、四角的火盆、擂台上兩個小人在比劃）；
// 南邊是一樓報名大廳（通往樓上的大拱門、樓層告示板、報名櫃台和排隊的挑戰者、三個小吃攤、候場長椅）。
// 塔的西側掛著一座玻璃登塔電梯，電梯廂沿著塔身上下跑（車站就是一樓的電梯口）。全部是原創的虛構地方。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { SKYTOWER_ITEMS as I } from './cityItems';

export const ST = {
  W: 56,
  H: 99,
  // 原本三層的南邊（天空、雲海畫到這裡）
  baseH: 44,
  // 塔身（東西兩邊再出去是雲海）
  tower: { x0: 8, x1: 48 },
  // 天空到頂樓露台的交界（露台北緣的女兒牆）
  horizon: 8.6,
  // 三層樓（北 → 南）＋兩層之間看得到的塔壁
  roof: { y0: 8.6, y1: 15.2 },
  wall1: { y0: 15.2, y1: 17.6 },
  arena: { y0: 17.6, y1: 30.2 },
  wall2: { y0: 30.2, y1: 33.4 },
  lobby: { y0: 33.4, y1: 43.3 },
  // 頂樓 → 擂台的樓梯、擂台 → 大廳的大拱門（x 範圍）
  stairs1: { x0: 26.4, x1: 29.6 },
  arch: { x0: 25.6, x1: 30.4 },
  // 下沉式擂台：cy 是坑底的中心；觀眾席一圈圈往下（每階 drop px），最外圈 rx0 格、每圈縮 rstep 格，ry = rx × ratio
  ring: { cx: 28, cy: 24.8, tiers: 4, drop: 6, rx0: 12, rstep: 1.2, ratio: 0.44, topRx: 4.6, topRy: 2.0, height: 10 },
  // 頂樓：中間的登頂羅盤（地上的鑲嵌圓）、望遠鏡
  compass: { x: 28, y: 13.0, r: 2.0 },
  scope: { x: 28, y: 10.6 },
  // 西側的玻璃電梯：井道 x 範圍、最上面（機房頂）、最下面；電梯廂停的三層（廂底的 y）
  shaft: { x0: 4.3, x1: 7.7, top: 5.2, base: 40.6 },
  stops: { roof: 12.6, arena: 26.4, lobby: 40.1 },
  // 報名櫃台（地面線、左右）、排隊的走道
  counter: { x0: 39.4, x1: 46.6, line: 36.4 },
  queue: { x0: 40.9, x1: 44.1, y0: 36.4, y1: 40.9 },
  // 樓層告示板（掛在大廳北牆上）
  board: { x0: 32.2, x1: 38.4 },
  // 三個小吃攤：地面線、中心
  stallLine: 41.7,
  stalls: { bento: 15.2, onigiri: 21.2, soda: 35.0 },
} as const;

export const ARENA_RX = (k: number): number => ST.ring.rx0 - k * ST.ring.rstep;
// 第 k 層（0 = 最上面那層，跟擂台地板同高）的中心 y（px）
export const ARENA_CY = (k: number): number => ST.ring.cy * 16 - (ST.ring.tiers - k) * ST.ring.drop;

// 座位（12 個，順序 = 座位編號 837–848，不要調換）：
// 頂樓兩張看雲海的長椅（背對畫面，各 2 位）、擂台北邊觀眾席第二排（4 位）、2F 石像前的石墩（4 個；要跟 tower.ts 的 TOWER_GOLEM_SEAT 對好）
export const ROOF_BENCHES = [18, 38];
export const ROOF_BENCH_Y = 11.5;
export const STAND_TIER = 1;
export const STAND_DX = [-3.9, -2.7, 2.7, 3.9];
// 2F 石像殿：房間、地板的上下緣、石像（過關後退到 aside）、符文環、電梯
export const GOLEM = {
  room: { x0: 8, y0: 47, x1: 48, y1: 69 },
  floorY: 52.6,
  southY: 68.4,
  golem: { x: 28, y: 57.2, aside: 35.2, asideY: 55.9 },
  gate: { x: 28, y: 53.6 },
  circle: { x: 28, y: 62.6, rx: 6.4, ry: 3.2 },
  lift: { x: 12.2, y: 53.4 },
} as const;
export const TRIAL_SEATS: [number, number][] = [
  [25.0, 62.4],
  [27.0, 63.6],
  [29.0, 63.6],
  [31.0, 62.4],
];

// 觀眾席某一排在 dx（格）那裡的座位 y（格）：排中間那條線、再往前一點
export function standSeatY(dx: number, tier: number = STAND_TIER): number {
  const rx = ARENA_RX(tier) - ST.ring.rstep / 2;
  const ry = rx * ST.ring.ratio;
  const u = Math.min(1, Math.abs(dx) / rx);
  return (ARENA_CY(tier) - ry * 16 * Math.sqrt(1 - u * u) + 3) / 16;
}

const pair = (xs: number[], y: number, facing: CitySeat['facing']): CitySeat[] =>
  xs.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y, facing },
    { x: x + 0.6, y, facing },
  ]);

export const SKYTOWER_SEATS: CitySeat[] = [
  ...pair(ROOF_BENCHES, ROOF_BENCH_Y, 'up'),
  ...STAND_DX.map((dx): CitySeat => ({ x: ST.ring.cx + dx, y: Math.round(standSeatY(dx) * 100) / 100, facing: 'down' })),
  ...TRIAL_SEATS.map(([x, y]): CitySeat => ({ x, y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const stallAt = (x: number): Rect => at(x - 1.5, ST.stallLine, x + 1.5, ST.stallLine + 1.2);

export const SKYTOWER_SHOPS: CityShop[] = [
  {
    name: { 'zh-TW': '冠軍便當', 'en-US': 'Champion Bento' },
    call: { 'zh-TW': '打贏要吃、打輸更要吃！冠軍便當熱騰騰～', 'en-US': 'Eat when you win, eat more when you lose! Champion bento, piping hot~' },
    items: [I.championBento],
    at: stallAt(ST.stalls.bento),
    label: { x: ST.stalls.bento, y: ST.stallLine - 3.4 },
  },
  {
    name: { 'zh-TW': '登塔飯糰', 'en-US': 'Climber’s Rice Balls' },
    call: { 'zh-TW': '能量飯糰一顆，多爬三層樓！', 'en-US': 'One power rice ball — three more floors in your legs!' },
    items: [I.energyOnigiri],
    at: stallAt(ST.stalls.onigiri),
    label: { x: ST.stalls.onigiri, y: ST.stallLine - 3.4 },
  },
  {
    name: { 'zh-TW': '雲頂汽水站', 'en-US': 'Cloudtop Soda Stand' },
    call: { 'zh-TW': '用頂樓的雲做的汽水，一口氣泡衝上雲霄！', 'en-US': 'Soda made from rooftop clouds — one fizzy sip and you’re sky-high!' },
    items: [I.cloudSoda],
    at: stallAt(ST.stalls.soda),
    label: { x: ST.stalls.soda, y: ST.stallLine - 3.4 },
  },
];
