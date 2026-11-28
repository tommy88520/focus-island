// 綠島（台灣，獨立地圖；台鐵到台東、富岡漁港搭船過來）：白色恐怖時期關押政治犯的島，現在是國家人權博物館的綠島白色恐怖紀念園區。
// 北邊遠景是太平洋（西邊遠遠看得到台灣的海岸山脈），北岸的草地岬角上是白色的綠島燈塔，中間一片草地有梅花鹿；
// 環島公路北邊東半是綠洲山莊（舊國防部綠島感訓監獄）的高牆和大門。
// 公路南邊：西邊是南寮漁港（渡輪站、交通船、郵輪碼頭、海草冰店、飛魚卵香腸攤），中間是新生訓導處舊址（咾咕石砌的高牆、鐵絲網、
// 崗哨瞭望塔、營舍、標語牆；其中一間營舍剖開來看得到裡面的木桌），東邊是人權紀念碑（往海邊走下去的刻名牆）；
// 南岸是柴口的淺水珊瑚礁（可以下水浮潛）、東南的礁岩上是朝日溫泉（圓形的海邊溫泉池、煮溫泉蛋的小攤）、將軍岩，外海是哈巴狗岩和睡美人岩。
// 座標單位是格（1 格 = 16px），y 往下。
import type { CitySeat, CityShop, Rect } from './city';
import type { ShopItem } from './pixelWorld';
import { GREENISLAND_ITEMS as I, KENTING_ITEMS } from './cityItems';

export const GI = {
  W: 56,
  H: 44,
  // 遠景：天空、太平洋的海平線；北岸（再往北是海）
  horizon: 3,
  northShore: 5.4,
  // 環島公路（北邊一條草地路肩、南邊人行道）
  verge: 10.8,
  road: { y0: 11.6, y1: 13.6 },
  walkY1: 14.4,
  // 北岸：燈塔岬角、梅花鹿草地、綠洲山莊（前牆的地面線）
  cape: { x0: 0, x1: 15 },
  lighthouse: { x: 7.2, y: 8 },
  keeper: { x0: 10.2, x1: 13.8, line: 7.6 },
  meadow: { x0: 15, x1: 30.6 },
  oasis: { x0: 31, x1: 56, line: 10.8 },
  // 南寮漁港：水泥碼頭、海草冰店、香腸攤、渡輪站、交通船、郵輪
  harbor: { x0: 0, x1: 17.2, y1: 27.6 },
  iceShop: { x0: 9.4, x1: 16.6, line: 18.6 },
  cartX: 4,
  cartY: 17.6,
  terminal: { x0: 0.6, x1: 8.6, line: 22.8 },
  ferry: { x0: 0.6, x1: 8.8, water: 30 },
  cruise: { x0: 9.4, x1: 17.6, water: 31.3 },
  // 新生訓導處舊址：外牆範圍、北邊的大門
  camp: { x0: 18.2, x1: 40.4, y0: 15.2, y1: 27.8, gate0: 26.8, gate1: 30.2 },
  barracks: { x0: 20.4, x1: 27.2, line: 21 },
  // 剖開來的營舍（看得到裡面的木桌）：後牆的地面線、地板的南緣
  room: { x0: 30.6, x1: 39.6, wallY: 18, y1: 22.6 },
  slogan: { x0: 20.4, x1: 27.4, line: 25.6 },
  // 人權紀念碑：草坡、往南走下去的刻名牆
  memorial: { x0: 42.4, x1: 54.8, y0: 15.4, y1: 24.2, walk0: 47.2, walk1: 50.4 },
  // 南岸：沙灘的浪線、東南邊礁岩平台
  shore: 30.4,
  rockX0: 35.6,
  // 柴口的淺水珊瑚礁（可以浮潛）
  reef: { x0: 21.6, x1: 34.4, y0: 30.4, y1: 36 },
  // 朝日溫泉：主池（橢圓）＋兩個小池、煮蛋的小攤
  spring: { x: 45.4, y: 33.6, rx: 3, ry: 1.45 },
  pools: [
    { x: 51.4, y: 34.8, rx: 1.7, ry: 0.85 },
    { x: 40.4, y: 34.9, rx: 1.5, ry: 0.75 },
  ],
  eggX: 37.6,
  eggY: 30,
  general: { x: 54, y: 29.4 },
} as const;

type Text2 = { 'zh-TW': string; 'en-US': string };

// 店：海草冰店（漁港邊的小店）、飛魚卵香腸攤、溫泉池邊煮蛋的小攤
export const SHOP_DEFS: { key: 'ice' | 'sausage' | 'egg'; name: Text2; call: Text2; items: ShopItem[] }[] = [
  {
    key: 'ice',
    name: { 'zh-TW': '綠島海草冰', 'en-US': 'Green Island Seaweed Ice' },
    call: { 'zh-TW': '用海菜熬的海草凍，加剉冰、黑糖、粉粿，清涼退火！', 'en-US': 'Seaweed jelly over shaved ice with brown sugar — cool and refreshing!' },
    items: [I.seaweedIce],
  },
  {
    key: 'sausage',
    name: { 'zh-TW': '飛魚卵香腸', 'en-US': 'Flying-Fish Roe Sausage' },
    call: { 'zh-TW': '香腸裡包滿飛魚卵，一咬會啵啵啵！', 'en-US': 'Sausage packed with flying-fish roe — it pops in every bite!' },
    items: [KENTING_ITEMS.flyingFishSausage],
  },
  {
    key: 'egg',
    name: { 'zh-TW': '溫泉蛋（自己煮）', 'en-US': 'Hot-Spring Eggs (cook your own)' },
    call: { 'zh-TW': '把雞蛋放進竹籃、吊進溫泉眼裡，十幾分鐘就熟了！', 'en-US': 'Hang a basket of eggs in the hot spring — ready in about fifteen minutes!' },
    items: [I.hotSpringEgg],
  },
];

// 座位（12 個，順序 = 座位編號 633–644，不要調換）：
// 新生訓導處營舍裡的四張木桌、朝日溫泉主池北邊的四張石椅（面向溫泉和大海）、燈塔草地的兩張石椅（各 2 位，背對畫面看燈塔和太平洋）
export const DESKS = [31.8, 34, 36.2, 38.4];
export const DESK_Y = 20.4;
export const SPRING_SEATS = [42.8, 44.5, 46.2, 47.9];
export const SPRING_SEAT_Y = 31.7;
export const LH_BENCHES = [3.8, 10.6];
export const LH_BENCH_Y = 10.1;

export const GREENISLAND_SEATS: CitySeat[] = [
  ...DESKS.map((x): CitySeat => ({ x, y: DESK_Y, facing: 'down' })),
  ...SPRING_SEATS.map((x): CitySeat => ({ x, y: SPRING_SEAT_Y, facing: 'down' })),
  ...LH_BENCHES.flatMap((x): CitySeat[] => [
    { x: x - 0.6, y: LH_BENCH_Y, facing: 'up' },
    { x: x + 0.6, y: LH_BENCH_Y, facing: 'up' },
  ]),
];

const at = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const iceCx = (GI.iceShop.x0 + GI.iceShop.x1) / 2;
// 每間店站進去的範圍、名牌位置（跟 SHOP_DEFS 同順序）
const SHOP_SPOTS: { at: Rect; label: { x: number; y: number } }[] = [
  { at: at(iceCx - 1.6, GI.iceShop.line, iceCx + 1.6, GI.iceShop.line + 1.2), label: { x: iceCx, y: GI.iceShop.line - 4 } },
  { at: at(GI.cartX - 1.3, GI.cartY, GI.cartX + 1.3, GI.cartY + 1), label: { x: GI.cartX, y: GI.cartY - 2.8 } },
  { at: at(GI.eggX - 1.4, GI.eggY, GI.eggX + 1.4, GI.eggY + 1), label: { x: GI.eggX, y: GI.eggY - 2.9 } },
];

export const GREENISLAND_SHOPS: CityShop[] = SHOP_DEFS.flatMap((s, i): CityShop[] => {
  const spot = SHOP_SPOTS[i];
  return spot ? [{ name: s.name, call: s.call, items: s.items, at: spot.at, label: spot.label }] : [];
});

// 柴口的淺水珊瑚礁（可以下水）：從沙灘的浪線往外一片，下緣彎彎的、兩端收回岸邊
export function reefDepth(x: number, pad = 0): number {
  const mid = (GI.reef.x0 + GI.reef.x1) / 2;
  const half = (GI.reef.x1 - GI.reef.x0) / 2 + pad;
  const k = Math.max(0, 1 - Math.pow(Math.abs(x - mid) / half, 6));
  const depth = GI.reef.y1 + pad + Math.sin(x * 0.6) * 0.4 + Math.sin(x * 1.4 + 1) * 0.2 - GI.shore;
  return GI.shore + depth * Math.sqrt(k);
}
export function inReef(x: number, y: number): boolean {
  return x > GI.reef.x0 && x < GI.reef.x1 && y > GI.reef.y0 && y < reefDepth(x);
}

// 東南邊礁岩平台的南緣（浪打上來的地方）
export function rockEdge(x: number): number {
  return 36.6 + Math.sin(x * 0.9) * 0.35 + Math.sin(x * 2.3 + 1) * 0.15;
}
// 北岸的海岸線（再往北是海）
export function northCoast(x: number): number {
  return GI.northShore + Math.sin(x * 0.7) * 0.25 + Math.sin(x * 1.9 + 2) * 0.12;
}

// 溫泉池裡（不能走）
export function inPool(x: number, y: number): boolean {
  const s = GI.spring;
  if (((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 < 1) return true;
  return GI.pools.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
}
