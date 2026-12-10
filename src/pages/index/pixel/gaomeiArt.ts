// 高美濕地的美術（地面、風車、潮水、燈塔、攤販、座位）。座標換算：格 × T = px。
import type { CityDef, CityProp, DrawCtx } from './city';
import { GAOMEI_SEATS, GAOMEI_SHOPS, GM, STALLS, TABLE_SEAT_X, TABLE_SEAT_Y } from './gaomei';
import { px, seeded } from './pixelUtil';
import { T, glow, drawBench, drawFoodCart, drawLamp, drawMarketTable, drawStool } from './cityArt';

const W = GM.W * T;
const H = GM.H * T;
const MUD = '#8a7a62';
const MUD_DARK = '#74664f';
const SEA = '#6fa6c0';
const PLANK = '#b98a56';
const PLANK_JOINT = '#94683a';
const DIKE = '#c9c4b8';
const r = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 });

// 潮水：0 = 退潮（泥灘全露）、1 = 漲潮（水淹到木棧道邊）。用時間模擬，大約 6 分鐘一個循環
function tide(seconds: number): number {
  return (Math.sin((seconds / 360) * Math.PI * 2) + 1) / 2;
}

// 雲林莞草叢、水窪（固定位置）
const GRASS: [number, number][] = (() => {
  const rand = seeded(7101);
  const out: [number, number][] = [];
  for (let k = 0; k < 70; k++) {
    const x = 1 + rand() * 35;
    const y = 8 + rand() * 31;
    if (y > GM.walk.y0 - 1 && y < GM.walk.y1 + 0.6) continue;
    out.push([x, y]);
  }
  return out;
})();
const POOLS: [number, number, number][] = (() => {
  const rand = seeded(7102);
  const out: [number, number, number][] = [];
  for (let k = 0; k < 18; k++) out.push([2 + rand() * 33, 8 + rand() * 30, 1 + rand() * 2.4]);
  return out;
})();

export function paintGaomeiGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(7100);
  // 天空＋遠方的海
  const sky = c.createLinearGradient(0, 0, 0, GM.horizon * T);
  sky.addColorStop(0, '#9fd0ec');
  sky.addColorStop(1, '#f5d9a8');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, GM.horizon * T - 10);
  px(c, SEA, 0, GM.horizon * T - 10, W, 10);
  // 泥灘
  px(c, MUD, 0, GM.horizon * T, GM.flat.x1 * T, H - GM.horizon * T);
  for (let k = 0; k < 900; k++) px(c, rand() < 0.5 ? MUD_DARK : '#9a8a70', Math.floor(rand() * GM.flat.x1 * T), Math.floor(GM.horizon * T + rand() * (H - GM.horizon * T)), 2, 1);
  // 水窪（倒映天空）
  for (const [x, y, w] of POOLS) {
    px(c, '#a9cfe0', Math.round(x * T), Math.round(y * T), Math.round(w * T), 5);
    px(c, '#d8ecf4', Math.round(x * T) + 4, Math.round(y * T) + 1, Math.round(w * T * 0.4), 1);
  }
  // 雲林莞草
  for (const [x, y] of GRASS) {
    const gx = Math.round(x * T);
    const gy = Math.round(y * T);
    for (let b = 0; b < 6; b++) px(c, b % 2 ? '#5f8a3a' : '#7aa64a', gx + b * 2, gy - 4 - (b % 3) * 2, 1, 6 + (b % 3) * 2);
  }
  // 木棧道
  const w = GM.walk;
  px(c, PLANK, w.x0 * T, w.y0 * T, (w.x1 - w.x0) * T, (w.y1 - w.y0) * T);
  for (let x = w.x0 * T; x < w.x1 * T; x += 6) px(c, PLANK_JOINT, x, w.y0 * T, 1, (w.y1 - w.y0) * T);
  px(c, '#6b4a26', w.x0 * T, w.y1 * T, (w.x1 - w.x0) * T, 3);
  // 海堤
  px(c, DIKE, GM.dike.x0 * T, GM.horizon * T, (GM.dike.x1 - GM.dike.x0) * T, H - GM.horizon * T);
  px(c, '#a9a397', GM.dike.x0 * T, GM.horizon * T, 3, H - GM.horizon * T);
  // 東邊：草地＋入口廣場
  px(c, '#9cc070', GM.dike.x1 * T, GM.horizon * T, W - GM.dike.x1 * T, H - GM.horizon * T);
  for (let k = 0; k < 300; k++) px(c, '#86ab5c', GM.dike.x1 * T + Math.floor(rand() * (W - GM.dike.x1 * T)), Math.floor(GM.horizon * T + rand() * (H - GM.horizon * T)), 1, 2);
  px(c, '#d8cfbd', GM.dike.x1 * T, 22 * T, W - GM.dike.x1 * T, 18 * T);
  for (let y = 22 * T; y < H; y += 8) px(c, '#c8bea9', GM.dike.x1 * T, y, W - GM.dike.x1 * T, 1);
}

const lights: CityDef['lights'] = [
  { x: 42 * T, y: 21 * T, r: 60 },
  { x: 54 * T, y: 21 * T, r: 60 },
  { x: 42 * T, y: 33 * T, r: 60 },
  { x: GM.lighthouse.x * T, y: (GM.lighthouse.line - 5.6) * T, r: 90, color: '255,240,190' },
];

// 地圖外面：西、北是海，東、南是田
function drawOutside(c: CanvasRenderingContext2D): void {
  const M = 26 * T;
  px(c, SEA, -M, -M, M, H + 2 * M);
  px(c, '#9fd0ec', 0, -M, W + M, M);
  px(c, '#9cc070', W, 0, M, H + M);
  px(c, MUD, 0, H, W, M);
}

// 遠方一整排風力發電機（葉片會轉）
const TURBINES = [3, 9, 15, 21, 27, 33, 39, 45, 51];
function drawTurbines(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const base = GM.horizon * T - 8;
  for (let k = 0; k < TURBINES.length; k++) {
    const x = (TURBINES[k] ?? 0) * T;
    const hub = base - 54;
    px(c, '#eef2f4', x - 1, hub, 3, base - hub);
    const a0 = d.seconds * 2.2 + k * 0.7;
    c.strokeStyle = '#f7f9fa';
    c.lineWidth = 2;
    c.beginPath();
    for (let b = 0; b < 3; b++) {
      const a = a0 + (b * Math.PI * 2) / 3;
      c.moveTo(x + 0.5, hub);
      c.lineTo(x + 0.5 + Math.cos(a) * 18, hub + Math.sin(a) * 18);
    }
    c.stroke();
    px(c, '#c9d1d6', x - 1, hub - 1, 4, 3);
    if (d.night) px(c, '#ff4a3a', x, hub - 3, 2, 2);
  }
}

// 潮水：漲潮時水從西邊漫進泥灘
function drawTide(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const t = tide(d.seconds);
  const edge = (4 + t * 26) * T;
  c.globalAlpha = 0.72;
  px(c, SEA, 0, GM.horizon * T, Math.round(edge), H - GM.horizon * T);
  c.globalAlpha = 1;
  for (let y = GM.horizon * T + 6; y < H; y += 14) {
    const wob = Math.sin(d.seconds * 1.5 + y * 0.1) * 4;
    px(c, '#d6ecf4', Math.round(edge + wob) - 6, y, 6, 1);
  }
  // 木棧道蓋在水上
  const w = GM.walk;
  if (edge > w.x0 * T) {
    px(c, PLANK, w.x0 * T, w.y0 * T, Math.min(edge, w.x1 * T) - w.x0 * T, (w.y1 - w.y0) * T);
    for (let x = w.x0 * T; x < Math.min(edge, w.x1 * T); x += 6) px(c, PLANK_JOINT, x, w.y0 * T, 1, (w.y1 - w.y0) * T);
    px(c, '#6b4a26', w.x0 * T, w.y1 * T, Math.min(edge, w.x1 * T) - w.x0 * T, 3);
  }
}

// 招潮蟹：退潮時在泥灘上揮大螯
const CRABS: [number, number][] = [
  [30, 10],
  [33, 23],
  [26, 29],
  [35, 33],
  [31, 37],
  [22, 14],
];
function drawCrab(c: CanvasRenderingContext2D, d: DrawCtx, k: number): void {
  const [x, y] = CRABS[k] ?? [0, 0];
  if (x < 4 + tide(d.seconds) * 26 + 1) return;
  const cx = Math.round(x * T);
  const cy = Math.round(y * T);
  px(c, '#3a3328', cx - 3, cy - 2, 7, 3);
  px(c, '#e8e0c8', cx - 2, cy - 4, 1, 2);
  px(c, '#e8e0c8', cx + 2, cy - 4, 1, 2);
  const up = Math.sin(d.seconds * 4 + k * 1.3) > 0 ? 3 : 0;
  px(c, '#f2f0ea', cx + 4, cy - 3 - up, 3, 3);
  px(c, '#3a3328', cx - 5, cy - 2, 2, 2);
}

// 高美燈塔（紅白條紋）
function drawLighthouse(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = GM.lighthouse.x * T;
  const by = GM.lighthouse.line * T;
  const h = 84;
  for (let k = 0; k < 7; k++) px(c, k % 2 ? '#f4f1ea' : '#d23a2e', cx - 9 + Math.floor(k / 3), by - ((k + 1) * h) / 7, 18 - 2 * Math.floor(k / 3), h / 7);
  px(c, '#2f3a44', cx - 8, by - h - 12, 16, 12);
  px(c, d.night ? '#ffe9a0' : '#bcd8e8', cx - 6, by - h - 10, 12, 7);
  px(c, '#d23a2e', cx - 9, by - h - 16, 18, 4);
  px(c, '#5a4630', cx - 3, by - 14, 6, 14);
  if (d.night) glow(c, cx, by - h - 6, 40, '255,236,170', 0.5);
}

// 客運站的站牌＋候車亭
function drawBusStop(c: CanvasRenderingContext2D): void {
  const cx = GM.station.x * T;
  const by = GM.station.line * T;
  px(c, '#2f5f8a', cx - 24, by - 34, 48, 4);
  px(c, '#6b7680', cx - 22, by - 30, 2, 30);
  px(c, '#6b7680', cx + 20, by - 30, 2, 30);
  px(c, '#9a7a52', cx - 16, by - 10, 32, 3);
  px(c, '#7a8a96', cx + 28, by - 30, 2, 30);
  px(c, '#1f6fb0', cx + 22, by - 36, 14, 10);
  px(c, '#ffffff', cx + 25, by - 33, 8, 1);
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = GAOMEI_SEATS[i];
  if (!s) return;
  if (i < 7) drawBench(c, s.x, s.y + 0.4, 1.2);
  else if (i < 9) drawBench(c, s.x, s.y + 0.4, 1.4);
  else drawStool(c, s.x, s.y + 0.3, '#3b82f6');
}

const props: CityProp[] = [
  { y: -200, draw: (c) => drawOutside(c) },
  { y: -150, draw: (c, d) => drawTurbines(c, d) },
  { y: -100, draw: (c, d) => drawTide(c, d) },
  ...CRABS.map((cr, k): CityProp => ({ y: cr[1], draw: (c, d) => drawCrab(c, d, k) })),
  { y: GM.lighthouse.line, draw: (c, d) => drawLighthouse(c, d) },
  ...STALLS.map((s, k): CityProp => ({
    y: GM.stallY,
    draw: (c, d) => drawFoodCart(c, s.x, GM.stallY, k === 0 ? '筒仔米糕' : '芋頭酥', k === 0 ? '#c2410c' : '#7c3aed', k === 0 ? ['#6b4226', '#f2e3c0'] : ['#b58ad8', '#f6e7c8'], d.seconds, 30 + k),
  })),
  ...TABLE_SEAT_X.map((x): CityProp => ({ y: TABLE_SEAT_Y - 0.9, draw: (c) => drawMarketTable(c, x, TABLE_SEAT_Y - 0.9) })),
  { y: GM.station.line, draw: (c) => drawBusStop(c) },
  ...[
    [42, 21],
    [54, 21],
    [42, 33],
  ].map(([x, y]): CityProp => ({ y: y ?? 0, draw: (c, d) => drawLamp(c, x ?? 0, y ?? 0, d.night) })),
];

// 擋路：泥灘（木棧道以外都不能走）、燈塔
function blocked(x: number, y: number): boolean {
  if (y < GM.horizon + 0.6) return true;
  if (x < GM.dike.x0) {
    const w = GM.walk;
    return !(x >= w.x0 && y >= w.y0 && y <= w.y1);
  }
  return false;
}

export const GAOMEI: CityDef = {
  id: 'gaomei',
  line: 'tra',
  W: GM.W,
  H: GM.H,
  title: { 'zh-TW': '高美濕地', 'en-US': 'Gaomei Wetlands' },
  stop: { 'zh-TW': '高美濕地（清水站轉客運）', 'en-US': 'Gaomei Wetlands (bus via Qingshui)' },
  emoji: '🌅',
  station: {
    x: GM.station.x,
    y: GM.station.line + 0.6,
    name: { 'zh-TW': '高美濕地客運站', 'en-US': 'Gaomei Bus Stop' },
    arrive: { x: GM.station.x - 1.6, y: GM.station.line + 1.6 },
  },
  background: '#8a7a62',
  soundscape: 'beach',
  paintGround: paintGaomeiGround,
  props,
  solid: [r(GM.lighthouse.x - 0.8, GM.lighthouse.line - 1, GM.lighthouse.x + 0.8, GM.lighthouse.line)],
  blocked,
  seats: GAOMEI_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: GAOMEI_SHOPS,
  infos: [
    {
      at: r(0, GM.horizon, 10, 16),
      title: { 'zh-TW': '濕地保育', 'en-US': 'Wetland Conservation' },
      text: {
        'zh-TW': '高美濕地在大甲溪出海口南邊，是一大片泥灘和沙地混合的潮間帶，鳥類、螃蟹、貝類和濕地植物都住在這裡，已經劃為野生動物保護區。為了保護生態，遊客只能走木棧道，不能自己下到泥灘上，也不能抓螃蟹、撿貝殼。地圖上的潮水漲退是用時間模擬的，實際的潮汐請查潮汐表。',
        'en-US': 'Gaomei lies just south of the Dajia River mouth: a broad intertidal flat of mud and sand that is home to birds, crabs, shellfish and wetland plants, and it is a designated wildlife refuge. To protect it, visitors must stay on the boardwalk — no walking on the flats, catching crabs or collecting shells. The tide on this map is simulated over time; check a real tide table before you go.',
      },
    },
    {
      at: r(10, 20, 22, 30),
      title: { 'zh-TW': '雲林莞草', 'en-US': 'Bolboschoenus planiculmis' },
      text: {
        'zh-TW': '泥灘上一叢一叢綠色的草是雲林莞草，一種長在河口、潮間帶的莎草科植物。它的根和地下莖能抓住泥沙，草叢也是螃蟹、小魚躲藏和鳥類覓食的地方。高美濕地有台灣很大片的雲林莞草群落。',
        'en-US': 'The green tufts on the mud are Bolboschoenus planiculmis, a sedge that grows in estuaries and tidal flats. Its roots and rhizomes hold the sediment, and the clumps shelter crabs and small fish and feed birds. Gaomei has one of Taiwan’s largest stands of it.',
      },
    },
    {
      at: r(24, 21, 37, 38),
      title: { 'zh-TW': '招潮蟹', 'en-US': 'Fiddler Crabs' },
      text: {
        'zh-TW': '退潮時泥灘上會冒出很多小螃蟹，其中雄的招潮蟹有一隻特別大的螯，會一直上下揮動，像在招呼潮水回來，所以叫「招潮蟹」。其實揮螯是在吸引雌蟹、宣示地盤。牠們住在泥灘挖的洞裡，漲潮就躲回洞中。',
        'en-US': 'When the tide goes out, the flats fill with little crabs. Male fiddler crabs have one oversized claw that they wave up and down, as if beckoning the tide back — hence the Chinese name “tide-calling crab”. In fact they are courting females and guarding territory. They live in burrows in the mud and retreat inside when the tide comes in.',
      },
    },
    {
      at: r(0, 0, GM.W, GM.horizon),
      title: { 'zh-TW': '風力發電機', 'en-US': 'Wind Turbines' },
      text: {
        'zh-TW': '台中海邊的冬天東北季風很強，沿著海岸蓋了一整排風力發電機，把風變成電。白色的風車排成一列，傍晚襯著夕陽，是高美濕地最有名的風景之一。',
        'en-US': 'The northeast monsoon blows hard along the Taichung coast in winter, so a long row of wind turbines stands along the shore turning wind into electricity. The line of white turbines against the sunset is one of Gaomei’s best-known views.',
      },
    },
    {
      at: r(GM.lighthouse.x - 1.4, GM.lighthouse.line - 7, GM.lighthouse.x + 1.4, GM.lighthouse.line),
      title: { 'zh-TW': '高美燈塔', 'en-US': 'Gaomei Lighthouse' },
      text: {
        'zh-TW': '濕地旁紅白條紋的燈塔是高美燈塔，以前為台中港附近的船隻指引方向，後來停用，現在成了高美濕地的地標，常和夕陽、風車一起入鏡。',
        'en-US': 'The red-and-white striped tower by the wetland is the Gaomei Lighthouse. It once guided ships near Taichung Port; now retired, it is a landmark often photographed with the sunset and the turbines.',
      },
    },
  ],
  labels: [
    { x: 21.5, y: 21, text: { 'zh-TW': '🌅 木棧道長椅', 'en-US': '🌅 Boardwalk benches' }, color: '#fde68a' },
    { x: 39.5, y: 15, text: { 'zh-TW': '🧱 海堤', 'en-US': '🧱 Seawall' }, color: '#e5e7eb' },
    { x: GM.lighthouse.x, y: 16.4, text: { 'zh-TW': '🗼 高美燈塔', 'en-US': '🗼 Gaomei Lighthouse' }, color: '#fecaca' },
    { x: 48, y: 32.4, text: { 'zh-TW': '🍚 攤販區桌椅', 'en-US': '🍚 Stall tables' }, color: '#bbf7d0' },
  ],
  walkers: [
    { x0: 11, y0: 18.2, x1: 37, y1: 18.2, count: 3 },
    { x0: 39.6, y0: 8, x1: 39.6, y1: 38, count: 2 },
    { x0: 42, y0: 36.5, x1: 55, y1: 36.5, count: 2 },
    { x0: 42, y0: 22.8, x1: 55, y1: 22.8, count: 2 },
  ],
  traffic: [],
  xmasTree: { x: 53, y: 18 },
  lunarSpot: { x: 42, y: 38.6, w: 6 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點木棧道長椅、海堤、燈塔旁或攤販區桌椅坐下專注 · 走到攤子前買筒仔米糕、芋頭酥 · 點地標看介紹 · 客運站搭車回清水',
    'en-US': 'WASD / arrows to move · click a boardwalk bench, the seawall, the lighthouse seats or a stall table to focus · walk up to the stalls for tube rice cake and taro pastry · click landmarks for info · the bus stop takes you back to Qingshui',
  },
  hintTouch: {
    'zh-TW': '點長椅、海堤、燈塔旁或桌椅坐下專注 · 走到攤子前買東西 · 點地標看介紹 · 客運站',
    'en-US': 'Tap a bench, the seawall, lighthouse seats or a table to focus · visit the stalls · tap landmarks · bus stop',
  },
};

