// 太魯閣 · 峽谷（台灣，獨立地圖；台鐵到新城站再轉客運）：立霧溪切穿大理石山脈的峽谷。
// 北邊是一整面灰白的大理石岩壁（從西到東：錐麓斷崖、中橫公路的隧道口和紅色鋼橋、燕子口的壺穴、長春祠和旁邊的瀑布），
// 岩壁下是藍綠色的立霧溪（由西往東流），溪的南岸是步道（燕子口的石椅、長春祠對面伸到溪上的觀景台），再往南是中橫公路。
// 公路南邊：西邊往下是砂卡礑步道（貼著岩壁的步道、藍綠色的砂卡礑溪、溪畔大石），溪往東轉北，從公路橋下流進立霧溪；
// 東邊是太魯閣遊客中心、涼亭、小吃攤，從南邊進來的路上有太魯閣牌樓，路東邊是客運站和太魯閣族的織布展示。
// 地圖把這些地方擠在一起（實際上沿著中橫公路分散在十幾公里裡），畫的是 2024 年 4 月花蓮地震前的樣子。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import { TAROKO_ITEMS as I } from './cityItems';

export const TK = {
  W: 56,
  H: 44,
  // 立霧溪（岩壁底下）
  river: { y0: 12.6, y1: 15.6 },
  // 南岸步道、中橫公路
  walk: { y0: 15.6, y1: 18.8 },
  road: { y0: 18.8, y1: 21.2 },
  // 中橫公路轉北過紅色鋼橋、進隧道（隧道口在岩壁上）
  bridge: { x0: 10.6, x1: 13.6 },
  portal: { x: 12.1, w: 2.4, h: 2.2 },
  // 公路西邊盡頭：錐麓斷崖的觀景點
  zhuilu: { x0: 0, x1: 10 },
  // 燕子口（岩壁上的壺穴）、長春祠（岩壁上的祠）＋瀑布、伸到溪上的觀景台
  yanzikou: { x0: 14, x1: 27.4 },
  shrine: { x: 31.6, y: 8.8 },
  falls: { x: 35.4, top: 4.2 },
  deck: { x0: 29.6, x1: 36, y0: 13.8 },
  // 公路南邊往下的岩壁、砂卡礑步道、砂卡礑溪（往東到 cleft 轉北，從公路橋下流進立霧溪）
  wall: { y0: 21.2, y1: 25.6 },
  trail: { x0: 0, x1: 27.4, y0: 25.6, y1: 28.2 },
  stream: { x0: 0, x1: 27.4, y0: 28.2, y1: 32.6 },
  cleft: { x0: 27.4, x1: 29.6 },
  // 從公路走下砂卡礑步道的階梯
  stairs: { x0: 23.6, x1: 25.4 },
  // 東邊：遊客中心、涼亭、小吃攤、進來的路、牌樓、客運站
  east: { x0: 29.6 },
  visitor: { x0: 30.6, x1: 44.4, line: 27.6 },
  pavilion: { x: 37.6, line: 32.6 },
  stallY: 39.4,
  entry: { x0: 46, x1: 49.4 },
  arch: { y: 35.4 },
  busStop: { x: 52.6, line: 40.4 },
  weave: { x0: 50.6, x1: 55.4, line: 26.4 },
} as const;

// 座位（12 個，順序 = 座位編號 801–812，不要調換）：
// 遊客中心涼亭 3（面向南邊的廣場）、長春祠對面觀景台長椅 3（面向長春祠和瀑布）、
// 砂卡礑溪畔大石 3（坐在溪邊的大石頭上看溪水）、燕子口步道邊石椅 3（面向對岸的燕子洞）
export const PAVILION_SEAT_Y = 31.3;
export const PAVILION_SEAT_X = [36.3, 37.6, 38.9];
export const DECK_SEAT_Y = 14.9;
export const DECK_SEAT_X = [31.2, 32.8, 34.4];
export const ROCK_SEATS: { x: number; y: number }[] = [
  { x: 9.2, y: 28.75 },
  { x: 13.6, y: 28.8 },
  { x: 18, y: 28.75 },
];
export const SWALLOW_SEAT_Y = 16.6;
export const SWALLOW_SEAT_X = [17.6, 20.2, 22.8];

export const TAROKO_SEATS: CitySeat[] = [
  ...PAVILION_SEAT_X.map((x): CitySeat => ({ x, y: PAVILION_SEAT_Y, facing: 'down' })),
  ...DECK_SEAT_X.map((x): CitySeat => ({ x, y: DECK_SEAT_Y, facing: 'up' })),
  ...ROCK_SEATS.map((s): CitySeat => ({ x: s.x, y: s.y, facing: 'down' })),
  ...SWALLOW_SEAT_X.map((x): CitySeat => ({ x, y: SWALLOW_SEAT_Y, facing: 'up' })),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

// 遊客中心前的三個小吃攤（攤子前緣中間，格）
export const STALLS: { x: number; kind: 'mochi' | 'bamboo' | 'sausage' }[] = [
  { x: 33.4, kind: 'mochi' },
  { x: 38, kind: 'bamboo' },
  { x: 42.6, kind: 'sausage' },
];

const STALL_INFO: Omit<CityShop, 'at' | 'label'>[] = [
  {
    name: { 'zh-TW': '部落小米麻糬', 'en-US': 'Millet Mochi' },
    call: { 'zh-TW': '小米麻糬，軟Q有嚼勁！', 'en-US': 'Millet mochi — soft and chewy!' },
    items: [I.milletMochi],
  },
  {
    name: { 'zh-TW': '炭烤竹筒飯', 'en-US': 'Bamboo Tube Rice' },
    call: { 'zh-TW': '竹筒剛烤好，剖開來香噴噴！', 'en-US': 'Fresh off the coals — split the bamboo and dig in!' },
    items: [I.bambooRice],
  },
  {
    name: { 'zh-TW': '馬告香腸', 'en-US': 'Maqaw Sausage' },
    call: { 'zh-TW': '加了山胡椒馬告，咬下去有檸檬香！', 'en-US': 'Spiced with maqaw mountain pepper — a hint of lemon!' },
    items: [I.maqaoSausage],
  },
];

export const TAROKO_SHOPS: CityShop[] = STALLS.map((s, k): CityShop => ({
  ...(STALL_INFO[k] ?? STALL_INFO[0]!),
  at: at(s.x - 1.3, TK.stallY, s.x + 1.3, TK.stallY + 1.2),
  label: { x: s.x, y: TK.stallY - 3.1 },
}));
