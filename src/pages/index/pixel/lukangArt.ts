// 鹿港的美術：遠景（一片紅瓦屋頂、遠遠的燕尾脊）、鹿港龍山寺（古樸的木色山門、門裡的八卦藻井戲台）、
// 鹿港天后宮（後殿屋脊、三川殿的燕尾脊與剪黏雙龍搶珠、龍柱、門神、黑底金字匾額、一排紅燈籠、天公爐冒煙、石獅）、
// 桂花巷藝術村的日式宿舍（黑瓦、雨淋板、桂花樹）、中山路（機車）、古厝茶坊（正身、護龍、天井、八仙桌）、
// 埔頭街的閩南紅磚街屋（木門板、春聯、門神、手工藝：錫器、燈籠、扇子、木雕、線香）、摸乳巷（一格寬的縫）、
// 九曲巷（彎彎曲曲的紅磚牆、意樓、楊桃樹）、半邊井、瑤林街、鹿港客運站與客運。
// 最後組成 CityScene 用的 LUKANG。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import {
  ALLEY_PATH,
  ALLEY_WALLS,
  CART,
  LK,
  LUKANG_SEATS,
  LUKANG_SHOPS,
  NORTH_SHOPS,
  PASSAGE,
  SOUTH_SHOPS,
  STONE_TABLES,
  STONE_TABLE_Y,
  STREET_BENCHES,
  STREET_BENCH_Y,
  TEA_TABLES,
  TEA_TABLE_Y,
  YARD,
  type LukangShopKind,
} from './lukang';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, road, drawFoodCart, drawParkedScooter, drawStreetTree, SCOOTER_COLORS } from './cityArt';
import { tiledRoof } from './kyotoArt';
import { drawStoneLion } from './miaokouArt';

const BRICK = '#b4533b';
const BRICK_DARK = '#8f3e2c';
const BRICK_LIGHT = '#c9694e';
const MORTAR = '#d7b39a';
const TILE = '#b5472f';
const TILE_DARK = '#86321f';
const WOOD_DARK = '#46281a';
const GRANITE = '#bdb7ab';
const GOLD = '#e2b84a';
const LIT = '#f6cf7a';

// ── 地面用的小工具 ──
function slabs(c: CanvasRenderingContext2D, r: Rect, base: string, joint: string, rand: () => number, size = 14): void {
  px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += size * 0.75, row += 1) {
    px(c, joint, r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
    let x = r.x0 * T + (row % 2) * (size / 2);
    while (x < r.x1 * T) {
      px(c, joint, Math.round(x), Math.round(y), 1, Math.round(size * 0.75));
      x += size * (0.8 + rand() * 0.6);
    }
  }
  const n = Math.floor((r.x1 - r.x0) * (r.y1 - r.y0) * 1.2);
  for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)', Math.floor(r.x0 * T + rand() * (r.x1 - r.x0) * T), Math.floor(r.y0 * T + rand() * (r.y1 - r.y0) * T), 2, 1);
}

// 紅磚地（一塊塊錯開的長磚，鹿港老街的路面）
function bricks(c: CanvasRenderingContext2D, r: Rect, rand: () => number, base = '#b85a42'): void {
  const x0 = r.x0 * T;
  const y0 = r.y0 * T;
  const w = (r.x1 - r.x0) * T;
  const h = (r.y1 - r.y0) * T;
  px(c, base, x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += 5, row += 1) {
    px(c, '#9a4634', x0, Math.round(y) + 4, w, 1);
    for (let x = x0 + (row % 2) * 6; x < x0 + w; x += 12) {
      px(c, '#9a4634', Math.round(x), Math.round(y), 1, 4);
      const k = rand();
      if (k < 0.18) px(c, '#c66a50', Math.round(x) + 1, Math.round(y), 11, 4);
      else if (k < 0.3) px(c, '#a64e39', Math.round(x) + 1, Math.round(y), 11, 4);
    }
  }
  for (let i = 0; i < (w * h) / 90; i += 1) px(c, 'rgba(255,240,220,0.12)', Math.floor(x0 + rand() * w), Math.floor(y0 + rand() * h), 2, 1);
}

// 尺磚（天井、廟埕旁的方形紅磚）
function squareTiles(c: CanvasRenderingContext2D, r: Rect, rand: () => number): void {
  px(c, '#c0644a', r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T; y < r.y1 * T; y += 8) {
    for (let x = r.x0 * T; x < r.x1 * T; x += 8) {
      const k = rand();
      px(c, k < 0.3 ? '#b55a41' : k < 0.5 ? '#ca6e53' : '#c0644a', Math.round(x) + 1, Math.round(y) + 1, 7, 7);
    }
    px(c, '#a24c37', r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
  }
  for (let x = r.x0 * T; x < r.x1 * T; x += 8) px(c, '#a24c37', Math.round(x), r.y0 * T, 1, (r.y1 - r.y0) * T);
}

// 從上面看的紅瓦屋頂：一條條筒瓦（直的），屋脊（橫的）
function roofTop(c: CanvasRenderingContext2D, r: Rect, rand: () => number, ridgeEvery = 3.2): void {
  const x0 = Math.round(r.x0 * T);
  const y0 = Math.round(r.y0 * T);
  const w = Math.round((r.x1 - r.x0) * T);
  const h = Math.round((r.y1 - r.y0) * T);
  px(c, TILE, x0, y0, w, h);
  for (let x = x0; x < x0 + w; x += 3) px(c, (x / 3) % 2 ? '#a3402a' : '#c25236', x, y0, 1, h);
  for (let y = y0; y < y0 + h; y += 4) px(c, 'rgba(0,0,0,0.08)', x0, y, w, 1);
  // 屋脊（每隔一段一條，北邊坡亮、南邊坡暗）
  for (let y = y0 + Math.round(ridgeEvery * T * 0.5); y < y0 + h - 4; y += Math.round(ridgeEvery * T)) {
    px(c, 'rgba(255,220,190,0.12)', x0, y - 10, w, 10);
    px(c, 'rgba(0,0,0,0.12)', x0, y + 3, w, 10);
    px(c, '#e9dccb', x0, y, w, 2);
    px(c, '#7a2e1e', x0, y + 2, w, 1);
  }
  // 屋頂的接縫（一戶一戶）
  for (let x = x0 + 40 + Math.floor(rand() * 30); x < x0 + w - 8; x += 60 + Math.floor(rand() * 40)) {
    px(c, '#c86a4e', x, y0, 1, h);
    px(c, 'rgba(0,0,0,0.12)', x + 1, y0, 1, h);
  }
}

export function paintLukangGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1784);
  const W = LK.W * T;
  // 天空（往下偏暖）
  const sky = c.createLinearGradient(0, 0, 0, LK.horizon * T);
  sky.addColorStop(0, '#87bfe6');
  sky.addColorStop(1, '#eee6d4');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, LK.horizon * T);
  for (const [x, y, w] of [[70, 12, 56], [260, 22, 76], [470, 10, 48], [640, 20, 66], [820, 14, 52]] as const) {
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(x, y, w / 2, 5, 0, 0, Math.PI * 2);
    c.ellipse(x + w * 0.2, y - 4, w / 4, 5, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 遠方一片紅瓦屋頂（老鎮的天際線）＋幾座廟的燕尾脊
  const baseY = LK.horizon * T + 6;
  for (let x = -10; x < W; x += 16 + Math.floor(rand() * 14)) {
    const w = 22 + Math.floor(rand() * 16);
    const top = baseY - 12 - Math.floor(rand() * 10);
    px(c, ['#d8cbb4', '#e4d8c2', '#cdbfa6'][Math.floor(rand() * 3)] ?? '#d8cbb4', x + 2, top + 6, w - 4, baseY - top);
    c.fillStyle = rand() < 0.75 ? '#a8462f' : '#5a5650';
    c.beginPath();
    c.moveTo(x - 2, top + 8);
    c.lineTo(x + 4, top);
    c.lineTo(x + w - 4, top);
    c.lineTo(x + w + 2, top + 8);
    c.fill();
    if (rand() < 0.35) px(c, '#3e4a56', x + 6, top + 10, 3, 3);
  }
  for (const sx of [120, 520, 760]) {
    c.strokeStyle = '#8a3a26';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(sx - 24, baseY - 22);
    c.quadraticCurveTo(sx - 18, baseY - 14, sx - 10, baseY - 16);
    c.lineTo(sx + 10, baseY - 16);
    c.quadraticCurveTo(sx + 18, baseY - 14, sx + 24, baseY - 22);
    c.stroke();
    c.fillStyle = '#a8462f';
    c.beginPath();
    c.moveTo(sx - 26, baseY - 4);
    c.lineTo(sx - 12, baseY - 15);
    c.lineTo(sx + 12, baseY - 15);
    c.lineTo(sx + 26, baseY - 4);
    c.fill();
  }
  // 北邊建築後面：近一點的一片屋頂，再來是灰色的石板後院
  roofTop(c, { x0: 0, y0: LK.horizon + 0.4, x1: LK.W, y1: 8 }, rand, 2.2);
  slabs(c, { x0: 0, y0: 8, x1: LK.W, y1: LK.temple.line }, '#aaa395', '#958e80', rand, 14);
  px(c, 'rgba(0,0,0,0.15)', 0, 8 * T, W, 3);
  px(c, 'rgba(0,0,0,0.12)', 0, (LK.horizon + 0.4) * T, W, 4);
  // 廟埕：大塊花崗石板；龍山寺前是尺磚；宿舍前是碎石路
  slabs(c, { x0: 0, y0: LK.longshan.line, x1: LK.W, y1: LK.plazaY1 }, '#c9c2b2', '#b2ab9b', rand, 18);
  squareTiles(c, { x0: 0.6, y0: LK.longshan.line + 0.2, x1: 15.8, y1: 18.6 }, rand);
  px(c, '#9a948a', 0.6 * T, 18.6 * T, 15.2 * T, 2);
  // 天后宮正前方：石板鋪成的中軸（香客走的路）
  px(c, '#d6cfbf', 26.4 * T, LK.temple.line * T, 3.2 * T, (LK.plazaY1 - LK.temple.line) * T);
  for (let y = LK.temple.line * T; y < LK.plazaY1 * T; y += 12) px(c, '#bdb6a6', 26.4 * T, y, 3.2 * T, 1);
  // 宿舍前的碎石、草
  px(c, '#c4bba4', LK.dorm.x0 * T, LK.dorm.line * T, (LK.dorm.x1 - LK.dorm.x0) * T, 5 * T);
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#ada48c' : '#d6cdb6', Math.floor(LK.dorm.x0 * T + rand() * (LK.dorm.x1 - LK.dorm.x0) * T), Math.floor(LK.dorm.line * T + rand() * 5 * T), 2, 2);
  px(c, '#6f9a52', LK.dorm.x0 * T, (LK.dorm.line + 0.1) * T, (LK.dorm.x1 - LK.dorm.x0) * T, 6);
  for (let x = LK.dorm.x0 * T; x < LK.dorm.x1 * T; x += 3) px(c, '#5a8a44', x, (LK.dorm.line + 0.1) * T + (x % 2), 1, 4);
  // 中山路：人行道、柏油、中線
  const sw = (y: number) => {
    px(c, '#b8b2a6', 0, y * T, W, 0.6 * T);
    for (let x = 0; x < W; x += 10) px(c, '#a39d91', x, y * T, 1, 0.6 * T);
    px(c, '#8d877b', 0, y * T, W, 1);
  };
  sw(LK.plazaY1);
  road(c, { x0: 0, y0: LK.road.y0, x1: LK.W, y1: LK.road.y1 }, rand);
  px(c, '#6f727a', 0, LK.road.y0 * T, W, 2);
  for (let x = 0; x < W; x += 26) px(c, '#e8c84a', x, Math.round(((LK.road.y0 + LK.road.y1) / 2) * T), 14, 1);
  px(c, '#ece8de', 0, LK.road.y0 * T + 3, W, 1);
  px(c, '#ece8de', 0, LK.road.y1 * T - 4, W, 1);
  sw(LK.road.y1);
  // 天后宮前的斑馬線（廟埕走到老街）
  for (let x = 26.6 * T; x < 29.4 * T; x += 6) px(c, '#eeeae0', Math.round(x), LK.road.y0 * T + 6, 4, (LK.road.y1 - LK.road.y0) * T - 12);
  // 中山路南邊的街區：預設是一片從上面看的紅瓦屋頂
  roofTop(c, { x0: 0, y0: LK.blockY0, x1: LK.W, y1: LK.streetY0 }, rand);
  // 古厝茶坊：天井（尺磚）、兩邊護龍的屋頂
  const tea = LK.tea;
  squareTiles(c, { x0: tea.x0 + tea.wing, y0: tea.hallLine, x1: tea.x1 - tea.wing, y1: LK.streetY0 }, rand);
  // 天井中間的石板走道、角落的盆栽影子
  px(c, '#cfc6b4', (tea.gate0 + 0.1) * T, tea.hallLine * T, (tea.gate1 - tea.gate0 - 0.2) * T, (LK.streetY0 - tea.hallLine) * T);
  for (let y = tea.hallLine * T; y < LK.streetY0 * T; y += 10) px(c, '#b6ad9b', (tea.gate0 + 0.1) * T, y, (tea.gate1 - tea.gate0 - 0.2) * T, 1);
  // 護龍的內側牆影
  px(c, 'rgba(0,0,0,0.22)', (tea.x0 + tea.wing) * T, tea.hallLine * T, 4, (LK.streetY0 - tea.hallLine) * T);
  px(c, 'rgba(0,0,0,0.1)', (tea.x1 - tea.wing) * T - 3, tea.hallLine * T, 3, (LK.streetY0 - tea.hallLine) * T);
  px(c, 'rgba(0,0,0,0.18)', (tea.x0 + tea.wing) * T, tea.hallLine * T, (tea.x1 - tea.x0 - tea.wing * 2) * T, 4);
  // 摸乳巷：一條很窄的縫，兩邊高牆的影子
  const mx0 = LK.moru.x0 * T;
  const mw = (LK.moru.x1 - LK.moru.x0) * T;
  px(c, '#4a3a32', mx0, LK.blockY0 * T, mw, (LK.streetY0 - LK.blockY0) * T);
  px(c, '#8a7a6a', mx0 + 3, LK.blockY0 * T, mw - 6, (LK.streetY0 - LK.blockY0) * T);
  for (let y = LK.blockY0 * T; y < LK.streetY0 * T; y += 5) px(c, '#6e6054', mx0 + 3, y, mw - 6, 1);
  px(c, 'rgba(0,0,0,0.35)', mx0 + 3, LK.blockY0 * T, 2, (LK.streetY0 - LK.blockY0) * T);
  // 九曲巷：彎彎的紅磚巷子（牆另外畫），楊桃樹的院子
  for (const p of ALLEY_PATH) slabs(c, { x0: p.x0, y0: Math.max(p.y0, LK.blockY0), x1: p.x1, y1: Math.min(p.y1, LK.streetY0) }, '#b9b0a0', '#9e9584', rand, 10);
  // 巷子裡的影子（牆擋住光）
  for (const p of ALLEY_PATH) px(c, 'rgba(40,20,10,0.18)', p.x0 * T, Math.max(p.y0, LK.blockY0) * T, 3, (Math.min(p.y1, LK.streetY0) - Math.max(p.y0, LK.blockY0)) * T);
  px(c, '#7a6a4a', YARD.x0 * T, YARD.y0 * T, (YARD.x1 - YARD.x0) * T, (YARD.y1 - YARD.y0) * T);
  for (let i = 0; i < 50; i += 1) px(c, rand() < 0.5 ? '#6a5a3e' : '#8a7a58', Math.floor(YARD.x0 * T + rand() * (YARD.x1 - YARD.x0) * T), Math.floor(YARD.y0 * T + rand() * (YARD.y1 - YARD.y0) * T), 2, 2);
  // 埔頭街：紅磚老街，兩邊的排水溝
  bricks(c, { x0: 0, y0: LK.streetY0, x1: LK.W, y1: LK.streetY1 }, rand);
  px(c, '#6e6a62', 0, LK.streetY0 * T + 1, W, 2);
  px(c, '#6e6a62', 0, LK.streetY1 * T - 3, W, 2);
  px(c, 'rgba(0,0,0,0.18)', 0, LK.streetY0 * T + 3, W, 8);
  // 南邊：手工藝店的後面（屋頂）、穿堂、車站前的小廣場
  roofTop(c, { x0: 0, y0: LK.streetY1, x1: LK.southX1, y1: LK.southLine }, rand, 4);
  bricks(c, { x0: PASSAGE.x0, y0: LK.streetY1, x1: PASSAGE.x1, y1: LK.southLine }, rand, '#b05840');
  slabs(c, { x0: LK.southX1, y0: LK.streetY1, x1: LK.W, y1: LK.roadS }, '#c6bfae', '#afa898', rand, 16);
  // 瑤林街
  bricks(c, { x0: 0, y0: LK.southLine, x1: LK.southX1, y1: LK.roadS }, rand, '#b65a43');
  px(c, '#8d877b', 0, LK.roadS * T - 3, W, 3);
  // 最南邊的馬路
  road(c, { x0: 0, y0: LK.roadS, x1: LK.W, y1: LK.H }, rand);
  px(c, '#ece8de', 0, LK.roadS * T + 3, W, 1);
  for (let x = 0; x < W; x += 24) px(c, '#e8c84a', x, Math.round(((LK.roadS + LK.H) / 2) * T), 12, 1);
  // 客運停車格
  px(c, '#e8c84a', (LK.stationX - 2.2) * T, LK.roadS * T + 5, 8 * T, 1);
  text(c, '客運', (LK.stationX + 2) * T, LK.roadS * T + 12, 'rgba(232,200,74,0.9)', `900 7px ${FONT_TC}`);
}

// ── 紅燈籠：x、y 是吊點（世界 px）──
function drawRedLantern(c: CanvasRenderingContext2D, x: number, y: number, night: boolean, big = false): void {
  const rw = big ? 5 : 4;
  const rh = big ? 6 : 5;
  px(c, '#2a1a14', x, y - 3, 1, 3);
  c.fillStyle = night ? '#ff6a3a' : '#d42a1e';
  c.beginPath();
  c.ellipse(x + 0.5, y + rh, rw, rh, 0, 0, Math.PI * 2);
  c.fill();
  if (night) {
    c.fillStyle = '#ffc070';
    c.beginPath();
    c.ellipse(x + 0.5, y + rh, rw - 2, rh - 2, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    px(c, 'rgba(255,255,255,0.3)', x - rw + 2, y + 2, 1, rh * 2 - 4);
    px(c, 'rgba(0,0,0,0.18)', x - rw + 1, y + rh, rw * 2, 1);
  }
  px(c, '#2a1a14', x - rw + 2, y, rw * 2 - 3, 1);
  px(c, '#2a1a14', x - rw + 2, y + rh * 2 - 1, rw * 2 - 3, 1);
  px(c, '#e8b830', x, y + rh * 2, 1, 3);
}
// 所有燈籠的位置（晚上的光暈用同一份）
const LANTERNS: [number, number][] = [];
const lanternsAt = (pts: [number, number][]): [number, number][] => {
  const out = pts.map(([x, y]): [number, number] => [Math.round(x), Math.round(y)]);
  LANTERNS.push(...out);
  return out;
};

// 燕尾脊：從 (x0,y) 往外翹到 (tipX, tipY)，尾巴開叉
function swallowTail(c: CanvasRenderingContext2D, x0: number, y: number, tipX: number, tipY: number, color: string, width = 3): void {
  const dir = tipX < x0 ? -1 : 1;
  const ctrlX = tipX + (x0 - tipX) * 0.12;
  c.lineCap = 'round';
  // 下面一條深色的影子，脊才有厚度
  c.strokeStyle = 'rgba(70,30,15,0.55)';
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x0, y + 1.5);
  c.quadraticCurveTo(ctrlX, y + 2.5, tipX, tipY + 1.5);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x0, y);
  c.quadraticCurveTo(ctrlX, y + 1, tipX, tipY);
  c.stroke();
  // 開叉的尾巴（像燕子的尾巴）
  c.lineWidth = Math.max(1, width - 1);
  c.beginPath();
  c.moveTo(tipX, tipY);
  c.lineTo(tipX + dir * 2, tipY - 4);
  c.moveTo(tipX, tipY);
  c.lineTo(tipX + dir * 5, tipY - 2);
  c.stroke();
  c.lineCap = 'butt';
}

// 一片斜的瓦屋頂（正面看）：梯形＋一條條筒瓦，前緣一排瓦當
function roofFace(c: CanvasRenderingContext2D, x0: number, x1: number, top: number, bottom: number, inset: number, color: string, dark: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x0, bottom);
  c.lineTo(x0 + inset, top);
  c.lineTo(x1 - inset, top);
  c.lineTo(x1, bottom);
  c.closePath();
  c.fill();
  for (let x = x0 + 2; x < x1 - 1; x += 3) {
    const k = (bottom - top) / Math.max(1, inset);
    const yTop = x < x0 + inset ? bottom - (x - x0) * k : x > x1 - inset ? bottom - (x1 - x) * k : top;
    px(c, dark, x, Math.round(yTop) + 1, 1, Math.max(0, Math.round(bottom - yTop) - 1));
  }
  px(c, 'rgba(255,230,200,0.18)', x0 + inset, top, x1 - x0 - inset * 2, 2);
  px(c, dark, x0, bottom - 2, x1 - x0, 2);
  for (let x = x0 + 2; x < x1 - 2; x += 4) px(c, '#e6d2a8', x, bottom - 1, 2, 2);
}

// 彩繪的樑（藍綠底、金色花紋）
function paintedBeam(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  px(c, '#1f4f6a', x, y, w, h);
  px(c, GOLD, x, y, w, 1);
  px(c, GOLD, x, y + h - 1, w, 1);
  for (let k = x + 4; k < x + w - 6; k += 14) {
    px(c, '#2f8a6a', k, y + 2, 8, h - 4);
    px(c, '#e86a4a', k + 3, y + 3, 2, h - 6);
    px(c, GOLD, k + 10, y + Math.floor(h / 2) - 1, 2, 2);
  }
}

// 門神（簡化：盔甲、臉、旗）——x、y 是門板左上，w、h 是門板大小
function doorGod(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, flip: boolean, armor: string): void {
  px(c, '#2b2018', x, y, w, h);
  px(c, '#6a2a1a', x + 1, y + 1, w - 2, h - 2);
  const cx = x + Math.round(w / 2);
  // 背後的旗
  px(c, '#f2c14e', cx + (flip ? -w / 2 + 2 : w / 2 - 4), y + 3, 2, h * 0.5);
  // 頭盔、臉（紅臉／白臉）、鬍子
  px(c, '#2a2a3a', cx - 3, y + 3, 6, 3);
  px(c, GOLD, cx - 1, y + 2, 2, 1);
  px(c, flip ? '#e8c8a0' : '#d24a3a', cx - 2, y + 6, 4, 4);
  px(c, '#1a1a1a', cx - 2, y + 9, 4, 2);
  // 盔甲（身體）＋腰帶
  px(c, armor, cx - 4, y + 11, 8, h - 17);
  px(c, GOLD, cx - 4, y + 15, 8, 1);
  px(c, '#e25a4a', cx - 3, y + 17, 6, 2);
  px(c, GOLD, cx - 4, y + h - 9, 8, 1);
  // 腳
  px(c, '#2a2a3a', cx - 4, y + h - 6, 3, 4);
  px(c, '#2a2a3a', cx + 1, y + h - 6, 3, 4);
  // 武器
  px(c, '#c9ccd6', flip ? cx - 6 : cx + 5, y + 5, 1, h - 10);
}

// ── 鹿港天后宮 ──
const TEMPLE_H = 158;
function templeSprite(): HTMLCanvasElement {
  const t = LK.temple;
  const w = Math.round((t.x1 - t.x0) * T);
  const h = TEMPLE_H;
  return cached('lk-temple', w, h, (c) => {
    const cx = w / 2;
    const ORANGE = '#c4562c';
    const ORANGE_DARK = '#93391b';
    // 後殿（正殿）的屋頂：從三川殿後面露出來，燕尾脊比較寬
    roofFace(c, 34, w - 34, 30, 64, 26, '#b24d2a', '#8a3519');
    px(c, '#d8c8a8', 64, 26, w - 128, 4);
    px(c, '#3a7a5a', 64, 28, w - 128, 1);
    swallowTail(c, 64, 27, 48, 16, '#d8c8a8', 3);
    swallowTail(c, w - 64, 27, w - 48, 16, '#d8c8a8', 3);
    for (let k = 0; k < 9; k += 1) px(c, ['#2bb673', '#3a7be0', '#f2c14e'][k % 3] ?? '#2bb673', 76 + k * ((w - 152) / 8), 23 - (k % 2), 3, 3);
    // 龍虎邊（兩側比較低的屋頂）
    roofFace(c, 10, 120, 66, 90, 16, ORANGE, ORANGE_DARK);
    roofFace(c, w - 120, w - 10, 66, 90, 16, ORANGE, ORANGE_DARK);
    for (const [a, b, dir] of [[26, 112, -1], [w - 112, w - 26, 1]] as const) {
      px(c, '#e2d4b4', a, 62, b - a, 4);
      for (let k = a + 6; k < b - 4; k += 9) px(c, ['#2bb673', '#f2c14e', '#e8503a', '#3a7be0'][Math.floor(k / 9) % 4] ?? '#2bb673', k, 60, 3, 2);
      if (dir < 0) swallowTail(c, a + 2, 63, a - 10, 52, '#e2d4b4', 3);
      else swallowTail(c, b - 2, 63, b + 10, 52, '#e2d4b4', 3);
    }
    // 三川殿中港間的屋頂（最高）
    roofFace(c, 84, w - 84, 52, 96, 22, ORANGE, ORANGE_DARK);
    // 脊堵：彩色剪黏的花草
    px(c, '#e8dcc0', 104, 44, w - 208, 8);
    px(c, '#3a7a5a', 104, 51, w - 208, 1);
    for (let k = 108; k < w - 108; k += 6) {
      px(c, ['#e8503a', '#2bb673', '#f2c14e', '#3a7be0', '#ff8ad0'][Math.floor(k / 6) % 5] ?? '#e8503a', k, 46, 3, 3);
      px(c, '#2f8a5a', k + 2, 49, 2, 1);
    }
    // 正脊＋大燕尾
    px(c, '#efe4cc', 102, 40, w - 204, 4);
    swallowTail(c, 104, 41, 86, 24, '#efe4cc', 4);
    swallowTail(c, w - 104, 41, w - 86, 24, '#efe4cc', 4);
    // 剪黏：雙龍搶珠（兩條龍往中間的火珠／寶塔）
    for (const dir of [-1, 1]) {
      for (let k = 0; k < 14; k += 1) {
        const x = cx + dir * (12 + k * 3);
        const y = 34 - Math.round(Math.sin(k * 0.75) * 3);
        px(c, k % 2 ? '#2bb673' : '#3fd08a', x, y, 3, 3);
        if (k % 3 === 0) px(c, '#f2c14e', x, y - 2, 2, 2);
        if (k % 4 === 1) px(c, '#3a7be0', x + 1, y + 3, 2, 1);
      }
      // 龍頭、龍鬚
      px(c, '#2bb673', cx + dir * 10 - 2, 30, 5, 5);
      px(c, '#f2c14e', cx + dir * 9 - 1, 29, 2, 2);
      px(c, '#e8503a', cx + dir * 8, 33, 2, 1);
    }
    // 中間的寶塔＋火珠
    px(c, '#f2c14e', cx - 3, 26, 6, 14);
    px(c, '#e8503a', cx - 4, 30, 8, 2);
    px(c, '#3a7be0', cx - 4, 35, 8, 2);
    c.fillStyle = '#ff5a3a';
    c.beginPath();
    c.arc(cx, 22, 4, 0, Math.PI * 2);
    c.fill();
    px(c, '#ffd23f', cx - 1, 20, 2, 2);
    // 垂脊上的小人物（剪黏）
    for (const x of [92, w - 96]) {
      px(c, '#f2c14e', x, 70, 4, 6);
      px(c, '#e8503a', x, 76, 4, 4);
      px(c, '#3a7be0', x + 1, 66, 2, 4);
    }
    // ── 立面 ──
    const top = 96;
    const base = h - 10;
    // 屋簷下的彩繪樑
    paintedBeam(c, 104, top, w - 208, 9);
    paintedBeam(c, 22, 90, 98, 7);
    paintedBeam(c, w - 120, 90, 98, 7);
    // 龍虎門（兩側）：上面木牆＋圓窗，下面花崗石裙堵
    for (const [x0, x1] of [[24, 112], [w - 112, w - 24]] as const) {
      px(c, '#7a2a1e', x0, 97, x1 - x0, base - 97);
      px(c, '#8f3a28', x0, 97, x1 - x0, 2);
      // 花崗石裙堵（刻線）
      px(c, GRANITE, x0, base - 20, x1 - x0, 20);
      px(c, '#d4cfc4', x0, base - 20, x1 - x0, 1);
      for (let k = x0 + 4; k < x1 - 4; k += 14) {
        px(c, '#a49d90', k, base - 16, 10, 1);
        px(c, '#a49d90', k, base - 6, 10, 1);
        px(c, '#a49d90', k, base - 16, 1, 10);
        px(c, '#a49d90', k + 10, base - 16, 1, 11);
      }
      // 門（畫門神）
      const dx = Math.round((x0 + x1) / 2 - 14);
      px(c, '#3a1a10', dx - 2, base - 38, 32, 38);
      doorGod(c, dx, base - 36, 14, 36, false, '#2f5fa8');
      doorGod(c, dx + 14, base - 36, 14, 36, true, '#2a7a46');
      // 門楣
      px(c, '#15100c', dx - 2, base - 45, 32, 7);
      px(c, GOLD, dx - 2, base - 45, 32, 1);
      // 外側的圓窗（石雕竹節窗）
      const wx = x0 < cx ? x0 + 12 : x1 - 12;
      c.fillStyle = '#9a948a';
      c.beginPath();
      c.arc(wx, base - 34, 8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#2a1a14';
      c.beginPath();
      c.arc(wx, base - 34, 6, 0, Math.PI * 2);
      c.fill();
      for (let k = -5; k <= 5; k += 2) px(c, '#b8b2a6', wx + k, base - 39, 1, 10);
    }
    // 中港間：退進去的步口、兩根龍柱、大門、匾額
    px(c, '#5a1e14', 112, 104, w - 224, base - 104);
    px(c, 'rgba(0,0,0,0.25)', 112, 104, w - 224, 6);
    // 大門：兩扇門神
    const dw = 44;
    const dh = 42;
    const dx = Math.round(cx - dw / 2);
    px(c, '#2a120a', dx - 3, base - dh - 2, dw + 6, dh + 2);
    doorGod(c, dx, base - dh, dw / 2, dh, false, '#2f5fa8');
    doorGod(c, dx + dw / 2, base - dh, dw / 2, dh, true, '#b8261c');
    // 門兩邊的石雕牆堵（左龍右虎，簡化成浮雕的圓）
    for (const x of [dx - 14, dx + dw + 4]) {
      px(c, GRANITE, x, base - 40, 10, 40);
      px(c, '#a49d90', x + 2, base - 38, 6, 1);
      c.strokeStyle = '#8f897c';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x + 5, base - 26, 3, 0, Math.PI * 2);
      c.stroke();
      px(c, '#8f897c', x + 2, base - 12, 6, 1);
    }
    // 匾額：黑底金字「天后宮」
    px(c, '#15100c', cx - 30, 92, 60, 16);
    px(c, GOLD, cx - 30, 92, 60, 1);
    px(c, GOLD, cx - 30, 107, 60, 1);
    px(c, GOLD, cx - 30, 92, 1, 16);
    px(c, GOLD, cx + 29, 92, 1, 16);
    text(c, '天 后 宮', cx, 100, '#f2d27a', `900 10px ${SERIF_TC}`);
    // 龍柱（青斗石，龍盤著往上）
    for (const x of [116, w - 126]) {
      px(c, 'rgba(0,0,0,0.25)', x + 2, top + 9, 10, base - top - 9);
      px(c, '#7f8a86', x, top + 9, 10, base - top - 9);
      px(c, '#9aa6a2', x, top + 9, 2, base - top - 9);
      for (let y = top + 12; y < base - 6; y += 6) {
        px(c, '#5a6662', x + ((y / 6) % 2 ? 1 : 5), y, 5, 3);
        px(c, '#b9c4c0', x + ((y / 6) % 2 ? 2 : 6), y, 2, 1);
      }
      // 龍頭在上面
      px(c, '#5a6662', x - 2, top + 12, 6, 5);
      px(c, GOLD, x - 1, top + 13, 1, 1);
      // 柱珠、柱頭
      px(c, GRANITE, x - 2, base - 6, 14, 6);
      px(c, GOLD, x - 1, top + 9, 12, 2);
    }
    // 中港間兩邊的對聯（紅底金字的柱聯，用色塊表示）
    for (const x of [130, w - 136]) {
      px(c, '#b8261c', x, top + 14, 6, 34);
      for (let k = 0; k < 5; k += 1) px(c, GOLD, x + 2, top + 17 + k * 6, 2, 3);
    }
    // 台基＋三級台階
    px(c, '#a39d90', 0, base, w, 10);
    px(c, '#cfc9bc', 0, base, w, 1);
    for (let s = 0; s < 3; s += 1) px(c, s % 2 ? '#b8b2a6' : '#d0cabd', cx - 40 + s * 4, base + 1 + s * 3, 80 - s * 8, 3);
    // 屋簷下的陰影
    px(c, 'rgba(0,0,0,0.22)', 22, 97, w - 44, 3);
  });
}
// 天后宮屋簷下的燈籠（世界 px）
const TEMPLE_TOP = LK.temple.line * T - TEMPLE_H;
const TEMPLE_X0 = LK.temple.x0 * T;
const TEMPLE_W = (LK.temple.x1 - LK.temple.x0) * T;
const TEMPLE_LANTERNS = lanternsAt([
  // 中港間：匾額兩邊各一顆；龍虎門：門的兩邊
  [TEMPLE_X0 + 112, TEMPLE_TOP + 106],
  [TEMPLE_X0 + TEMPLE_W - 112, TEMPLE_TOP + 106],
  ...[34, 100, TEMPLE_W - 100, TEMPLE_W - 34].map((x): [number, number] => [TEMPLE_X0 + x, TEMPLE_TOP + 98]),
]);
// 大門前一對大宮燈
const PALACE_LANTERNS: [number, number][] = [
  [TEMPLE_X0 + TEMPLE_W / 2 - 34, TEMPLE_TOP + 110],
  [TEMPLE_X0 + TEMPLE_W / 2 + 34, TEMPLE_TOP + 110],
];
function drawPalaceLantern(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  px(c, '#2a1a14', x, y - 4, 1, 4);
  px(c, GOLD, x - 4, y, 9, 2);
  c.fillStyle = night ? '#ff7a40' : '#d42a1e';
  c.beginPath();
  c.ellipse(x + 0.5, y + 10, 8, 9, 0, 0, Math.PI * 2);
  c.fill();
  if (night) {
    c.fillStyle = '#ffd08a';
    c.beginPath();
    c.ellipse(x + 0.5, y + 10, 5, 6, 0, 0, Math.PI * 2);
    c.fill();
  }
  px(c, GOLD, x - 4, y + 18, 9, 2);
  // 燈籠上的字（媽祖）
  text(c, '媽', x + 0.5, y + 7.5, night ? '#7a1a0a' : '#f6d27a', `900 5px ${SERIF_TC}`);
  text(c, '祖', x + 0.5, y + 13, night ? '#7a1a0a' : '#f6d27a', `900 5px ${SERIF_TC}`);
  px(c, '#e8b830', x - 2, y + 20, 1, 4);
  px(c, '#e8b830', x + 3, y + 20, 1, 4);
}
function drawTemple(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, templeSprite(), TEMPLE_X0, LK.temple.line * T);
  TEMPLE_LANTERNS.forEach(([x, y], i) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.3 + i) * 0.6), d.night, i < 2));
  for (const [x, y] of PALACE_LANTERNS) drawPalaceLantern(c, x, y, d.night);
  // 火珠會亮
  glow(c, TEMPLE_X0 + TEMPLE_W / 2, TEMPLE_TOP + 22, 10, '255, 120, 60', 0.35 + Math.sin(d.seconds * 2) * 0.1);
  // 廟裡的香煙從門裡飄出來
  for (let k = 0; k < 4; k += 1) {
    const t = (d.seconds * 0.25 + k / 4) % 1;
    px(c, `rgba(230,225,230,${0.3 * (1 - t)})`, Math.round(TEMPLE_X0 + TEMPLE_W / 2 - 6 + k * 4 + Math.sin(d.seconds + k) * 3), Math.round(LK.temple.line * T - 50 - t * 26), 3, 2);
  }
  if (d.night) glow(c, TEMPLE_X0 + TEMPLE_W / 2, LK.temple.line * T - 30, 70, '255, 170, 90', 0.18);
}

// 天公爐：大銅爐、三支腳、上面插滿香，一直冒煙
const BURNER = { x: 28, y: 17.6 };
function drawBurner(c: CanvasRenderingContext2D, seconds: number): void {
  const x = Math.round(BURNER.x * T);
  const y = Math.round(BURNER.y * T);
  px(c, 'rgba(0,0,0,0.3)', x - 13, y + 1, 27, 3);
  // 石座
  px(c, '#9a948a', x - 12, y - 6, 24, 7);
  px(c, '#b8b2a6', x - 12, y - 6, 24, 1);
  // 三腳銅爐
  px(c, '#5a3a1a', x - 9, y - 10, 3, 5);
  px(c, '#5a3a1a', x + 7, y - 10, 3, 5);
  px(c, '#8a6a3a', x - 12, y - 22, 25, 13);
  px(c, '#c9a24a', x - 12, y - 22, 25, 2);
  px(c, '#6a4a22', x - 12, y - 12, 25, 1);
  // 爐耳、龍紋
  px(c, '#8a6a3a', x - 15, y - 22, 3, 6);
  px(c, '#8a6a3a', x + 13, y - 22, 3, 6);
  px(c, '#c9a24a', x - 4, y - 18, 9, 3);
  // 爐口、香
  px(c, '#4a2a12', x - 10, y - 24, 21, 2);
  for (let k = 0; k < 8; k += 1) {
    px(c, '#c9a24a', x - 8 + k * 2, y - 30 + (k % 2), 1, 6);
    px(c, Math.sin(seconds * 5 + k) > 0 ? '#ff5a3a' : '#ff8a5a', x - 8 + k * 2, y - 31 + (k % 2), 1, 1);
  }
  for (let k = 0; k < 8; k += 1) {
    const t = (seconds * 0.3 + k / 8) % 1;
    px(c, `rgba(225,222,228,${0.5 * (1 - t)})`, Math.round(x - 3 + Math.sin(seconds * 1.4 + k * 2) * (2 + t * 8)), Math.round(y - 32 - t * 40), 3 + Math.round(t * 4), 2);
  }
  glow(c, x, y - 28, 12, '255, 150, 80', 0.3);
}

// 金爐（燒金紙）
const FURNACE = { x: 20.4, y: 15.2 };
function drawFurnace(c: CanvasRenderingContext2D, seconds: number): void {
  const cx = Math.round(FURNACE.x * T);
  const by = Math.round(FURNACE.y * T);
  px(c, 'rgba(0,0,0,0.3)', cx - 10, by - 1, 21, 3);
  px(c, BRICK_DARK, cx - 9, by - 26, 18, 26);
  px(c, BRICK, cx - 9, by - 26, 18, 2);
  for (let k = by - 22; k < by; k += 5) px(c, '#7a2018', cx - 9, k, 18, 1);
  px(c, '#c0522a', cx - 11, by - 32, 22, 6);
  px(c, '#e8d5a8', cx - 11, by - 32, 22, 1);
  px(c, '#c0522a', cx - 3, by - 38, 6, 6);
  const flicker = 0.6 + Math.sin(seconds * 9) * 0.2 + Math.sin(seconds * 13) * 0.1;
  px(c, '#2a0e08', cx - 5, by - 16, 10, 9);
  px(c, `rgba(255, ${140 + Math.round(flicker * 60)}, 40, 1)`, cx - 4, by - 13, 8, 5);
  px(c, '#ffe9a8', cx - 2, by - 12, 3, 2);
  glow(c, cx, by - 12, 14, '255, 150, 60', 0.35 * flicker);
  for (let k = 0; k < 3; k += 1) {
    const t = (seconds * 0.5 + k / 3) % 1;
    px(c, `rgba(120,120,130,${0.4 * (1 - t)})`, Math.round(cx - 1 + Math.sin(seconds + k) * 3), Math.round(by - 40 - t * 18), 3, 2);
  }
}

// 廟埕的燈籠柱
const PLAZA_POSTS: [number, number][] = [
  [23.6, 18.4],
  [32.4, 18.4],
];
const POST_LANTERNS = lanternsAt(PLAZA_POSTS.map(([x, y]): [number, number] => [x * T, y * T - 34]));
function drawPost(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [x, y] = PLAZA_POSTS[k] ?? [0, 0];
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 4, by - 1, 9, 2);
  px(c, '#9a948a', cx - 3, by - 6, 7, 6);
  px(c, '#7a2a1e', cx - 1, by - 36, 3, 30);
  px(c, GOLD, cx - 5, by - 38, 11, 2);
  const [lx, ly] = POST_LANTERNS[k] ?? [cx, by - 34];
  drawRedLantern(c, lx, ly + Math.round(Math.sin(d.seconds * 1.2 + k) * 0.6), d.night, true);
}

// ── 鹿港龍山寺：古樸的木色、灰黑瓦、低調的燕尾；山門中間開著，看得到戲台上的八卦藻井 ──
const LONGSHAN_H = 120;
function longshanSprite(): HTMLCanvasElement {
  const L = LK.longshan;
  const w = Math.round((L.x1 - L.x0) * T);
  const h = LONGSHAN_H;
  return cached('lk-longshan', w, h, (c) => {
    const cx = w / 2;
    const ROOFC = '#6a5a52';
    const ROOFD = '#4a3e38';
    // 後面正殿的屋頂（遠一點、顏色淡）
    roofFace(c, 20, w - 20, 22, 52, 22, '#7a6a60', '#5a4c44');
    px(c, '#b8aa98', 44, 18, w - 88, 4);
    swallowTail(c, 44, 19, 30, 8, '#b8aa98', 3);
    swallowTail(c, w - 44, 19, w - 30, 8, '#b8aa98', 3);
    // 山門兩側（低）
    roofFace(c, 4, 84, 56, 76, 12, ROOFC, ROOFD);
    roofFace(c, w - 84, w - 4, 56, 76, 12, ROOFC, ROOFD);
    px(c, '#a89a88', 14, 53, 62, 3);
    px(c, '#a89a88', w - 76, 53, 62, 3);
    swallowTail(c, 16, 54, 4, 42, '#a89a88', 2);
    swallowTail(c, w - 16, 54, w - 4, 42, '#a89a88', 2);
    // 中間（五門殿）屋頂最高
    roofFace(c, 66, w - 66, 40, 80, 18, ROOFC, ROOFD);
    px(c, '#b8aa98', 82, 34, w - 164, 5);
    px(c, '#8a7a6a', 82, 38, w - 164, 1);
    swallowTail(c, 84, 35, 68, 20, '#b8aa98', 3);
    swallowTail(c, w - 84, 35, w - 68, 20, '#b8aa98', 3);
    // 脊上只有一顆素色的寶珠（古樸）
    c.fillStyle = '#c8b898';
    c.beginPath();
    c.arc(cx, 30, 4, 0, Math.PI * 2);
    c.fill();
    // ── 立面：木色的牆、紅磚、花崗石台基 ──
    const base = h - 8;
    // 兩側：紅磚牆＋木格窗
    for (const [x0, x1] of [[8, 80], [w - 80, w - 8]] as const) {
      px(c, '#9a5a42', x0, 76, x1 - x0, base - 76);
      for (let y = 78; y < base; y += 4) {
        px(c, '#86493a', x0, y + 3, x1 - x0, 1);
        for (let x = x0 + ((y / 4) % 2) * 5; x < x1; x += 10) px(c, '#86493a', x, y, 1, 3);
      }
      // 木格窗
      const wx = Math.round((x0 + x1) / 2 - 12);
      px(c, '#3a2a1e', wx - 2, 84, 28, 22);
      px(c, '#8a6a48', wx, 86, 24, 18);
      for (let k = wx + 2; k < wx + 24; k += 4) px(c, '#5a4030', k, 86, 1, 18);
      px(c, '#5a4030', wx, 94, 24, 1);
      // 石裙堵
      px(c, '#a8a296', x0, base - 12, x1 - x0, 12);
      px(c, '#c4beb2', x0, base - 12, x1 - x0, 1);
    }
    // 中間：原木色的大木結構（不上彩），中門大開
    px(c, '#7a5a3e', 80, 80, w - 160, base - 80);
    px(c, '#8f6c4a', 80, 80, w - 160, 2);
    // 木柱
    for (const x of [80, 96, w - 102, w - 86]) {
      px(c, '#5a3e2a', x, 80, 6, base - 80);
      px(c, '#7a5a3e', x, 80, 1, base - 80);
      px(c, '#a8a296', x - 1, base - 4, 8, 4);
    }
    // 中門裡面：戲台（暗暗的），頂上是八卦藻井（一圈圈往中間收的八角形）
    const ox = 104;
    const ow = w - 208;
    const oy = 84;
    px(c, '#2a1c14', ox, oy, ow, base - oy);
    const zx = cx;
    const zy = oy + 20;
    const ring = (r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const x = zx + Math.cos(a) * r;
        const y = zy + Math.sin(a) * r * 0.62;
        if (k === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
    };
    ring(17, '#8a5a2a');
    ring(14, '#c9962a');
    ring(11, '#7a2a1a');
    ring(8, '#e0b040');
    ring(5, '#2a5a4a');
    ring(2.5, GOLD);
    // 藻井的斗拱一條條往中心旋
    c.strokeStyle = 'rgba(60,30,10,0.6)';
    c.lineWidth = 1;
    for (let k = 0; k < 16; k += 1) {
      const a = (k / 16) * Math.PI * 2;
      c.beginPath();
      c.moveTo(zx + Math.cos(a) * 4, zy + Math.sin(a) * 2.5);
      c.lineTo(zx + Math.cos(a + 0.5) * 16, zy + Math.sin(a + 0.5) * 10);
      c.stroke();
    }
    // 戲台：木台、紅色的布幕
    px(c, '#6a4a30', ox, base - 16, ow, 4);
    px(c, '#8a6a48', ox, base - 16, ow, 1);
    px(c, '#9a2a1e', ox + 2, oy + 34, 6, base - oy - 50);
    px(c, '#9a2a1e', ox + ow - 8, oy + 34, 6, base - oy - 50);
    px(c, '#3a2a1e', ox, base - 12, ow, 12);
    for (let k = ox + 4; k < ox + ow; k += 8) px(c, '#4a3828', k, base - 11, 1, 11);
    // 匾額：「龍山寺」（木色底、黑字，很古樸）
    px(c, '#3a2a1e', cx - 26, 70, 52, 13);
    px(c, '#c8a878', cx - 25, 71, 50, 11);
    text(c, '龍 山 寺', cx, 76.5, '#2a1a10', `900 9px ${SERIF_TC}`);
    // 台基
    px(c, '#9a948a', 0, base, w, 8);
    px(c, '#b8b2a6', 0, base, w, 1);
    for (let s = 0; s < 2; s += 1) px(c, '#b0aa9e', cx - 30 + s * 4, base + 2 + s * 3, 60 - s * 8, 2);
    px(c, 'rgba(0,0,0,0.2)', 8, 77, w - 16, 3);
  });
}
const LONGSHAN_LANTERNS = lanternsAt([
  [LK.longshan.x0 * T + 92, LK.longshan.line * T - LONGSHAN_H + 82],
  [LK.longshan.x1 * T - 92, LK.longshan.line * T - LONGSHAN_H + 82],
]);
function drawLongshan(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, longshanSprite(), LK.longshan.x0 * T, LK.longshan.line * T);
  LONGSHAN_LANTERNS.forEach(([x, y], i) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.1 + i) * 0.6), d.night, true));
}

// ── 桂花巷藝術村：日治時期的日式宿舍（黑瓦、雨淋板、玄關）──
const DORM_H = 78;
function dormSprite(): HTMLCanvasElement {
  const D = LK.dorm;
  const w = Math.round((D.x1 - D.x0) * T);
  const h = DORM_H;
  return cached('lk-dorm', w, h, (c) => {
    // 兩棟宿舍＋中間的玄關
    for (const [x0, x1] of [[6, 112], [130, w - 6]] as const) {
      const bw = x1 - x0;
      // 黑瓦屋頂（寄棟）
      tiledRoof(c, x0, 8, bw, 24, '#3a3e46', 6);
      for (let y = 12; y < 30; y += 4) px(c, 'rgba(255,255,255,0.06)', x0 + 6, y, bw - 12, 1);
      // 雨淋板的木牆
      px(c, '#6a5038', x0, 32, bw, h - 40);
      for (let y = 34; y < h - 8; y += 4) {
        px(c, '#5a4230', x0, y + 3, bw, 1);
        px(c, '#7a5e44', x0, y, bw, 1);
      }
      // 白框的拉窗
      for (let x = x0 + 8; x < x1 - 20; x += 26) {
        px(c, '#efe8d8', x - 1, 38, 20, 20);
        px(c, '#9fc0cc', x + 1, 40, 7, 16);
        px(c, '#9fc0cc', x + 10, 40, 7, 16);
        px(c, '#efe8d8', x, 47, 18, 1);
      }
      // 地基（水泥）＋通風口
      px(c, '#9a968c', x0, h - 8, bw, 8);
      for (let x = x0 + 10; x < x1 - 6; x += 30) px(c, '#4a4a48', x, h - 6, 6, 3);
    }
    // 玄關（小山牆）
    px(c, '#5a4230', 112, 36, 18, h - 44);
    px(c, '#efe8d8', 115, 42, 12, h - 50);
    px(c, '#9fc0cc', 116, 44, 4, h - 54);
    px(c, '#9fc0cc', 122, 44, 4, h - 54);
    c.fillStyle = '#3a3e46';
    c.beginPath();
    c.moveTo(106, 38);
    c.lineTo(121, 24);
    c.lineTo(136, 38);
    c.fill();
    px(c, '#26282e', 106, 37, 30, 2);
    px(c, '#9a968c', 108, h - 8, 26, 8);
  });
}
// 桂花樹：圓圓的深綠樹冠，上面一點一點的小黃花
function drawOsmanthus(c: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 12, by - 1, 24, 3);
  px(c, '#5c4632', cx - 2, by - 18, 4, 18);
  const sway = Math.round(Math.sin(seconds * 0.7 + x) * 1);
  for (const [dx, dy, r, col] of [[-8, -24, 9, '#2f5a32'], [8, -24, 9, '#2f5a32'], [0, -31, 10, '#3a6a3a'], [0, -22, 8, '#447a42']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx + dx + sway, by + dy, r, 0, Math.PI * 2);
    c.fill();
  }
  const rand = seeded(Math.round(x * 10));
  for (let k = 0; k < 18; k += 1) px(c, k % 3 ? '#f2c14e' : '#ffe08a', Math.round(cx - 14 + rand() * 28 + sway), Math.round(by - 38 + rand() * 22), 1, 1);
}

// 老榕樹（廟埕旁）
function drawBanyan(c: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 24, by - 2, 48, 6);
  // 樹下一圈石頭圍起來
  px(c, '#9a948a', cx - 12, by - 5, 24, 5);
  px(c, '#b8b2a6', cx - 12, by - 5, 24, 1);
  px(c, '#5c4632', cx - 5, by - 32, 10, 28);
  for (const dx of [-9, -6, 6, 9, 12]) px(c, '#6e5838', cx + dx, by - 30, 1, 24);
  const sway = Math.round(Math.sin(seconds * 0.6) * 1);
  for (const [dx, dy, r, col] of [[-18, -40, 15, '#335f33'], [18, -40, 15, '#335f33'], [0, -52, 18, '#3e7040'], [-8, -36, 12, '#4a8248'], [10, -36, 12, '#4a8248'], [0, -44, 10, '#548a4c']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx + dx + sway, by + dy, r, 0, Math.PI * 2);
    c.fill();
  }
  px(c, '#7ab86a', cx - 5 + sway, by - 66, 5, 2);
  // 氣根
  for (const dx of [-20, -14, 15, 21]) px(c, 'rgba(90,70,45,0.7)', cx + dx + sway, by - 34, 1, 14);
}
const BANYAN = { x: 3.4, y: 17.2 };

// 石桌、石凳
function drawStoneTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by + 1, 18, 3);
  px(c, '#8f897e', cx - 3, by - 5, 6, 7);
  c.fillStyle = '#b3ada0';
  c.beginPath();
  c.ellipse(cx, by - 7, 10, 4.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#cbc5b8';
  c.beginPath();
  c.ellipse(cx, by - 8, 9, 3.5, 0, 0, Math.PI * 2);
  c.fill();
  // 象棋盤（廟口阿伯在下棋的那種）
  px(c, '#8a6a3a', cx - 5, by - 9, 10, 3);
  px(c, '#c62828', cx - 3, by - 9, 1, 1);
  px(c, '#1a1a1a', cx + 2, by - 8, 1, 1);
}
function drawStoneStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#9a948a', cx - 4, by - 4, 8, 6);
  px(c, '#bdb7ab', cx - 4, by - 4, 8, 2);
}

// ── 古厝茶坊：正身（正廳）、門口的矮牆和門樓 ──
const HALL_H = 50;
function hallSprite(): HTMLCanvasElement {
  const tea = LK.tea;
  const w = Math.round((tea.x1 - tea.x0 - tea.wing * 2) * T);
  const h = HALL_H;
  return cached('lk-hall', w, h, (c) => {
    const cx = w / 2;
    // 屋頂：紅瓦、中間微微翹起的燕尾
    roofFace(c, -4, w + 4, 8, 22, 10, TILE, TILE_DARK);
    px(c, '#e2d4b4', 16, 5, w - 32, 3);
    swallowTail(c, 18, 6, 10, 1, '#e2d4b4', 2);
    swallowTail(c, w - 18, 6, w - 10, 1, '#e2d4b4', 2);
    // 紅磚牆
    px(c, BRICK, 0, 22, w, h - 26);
    for (let y = 24; y < h - 4; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = (y / 4) % 2 ? 0 : 5; x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    // 中間的廳門（木門板開著，裡面神明桌）
    px(c, WOOD_DARK, cx - 18, 24, 36, h - 28);
    px(c, '#f0c878', cx - 15, 28, 30, h - 34);
    px(c, '#7a3a1a', cx - 10, h - 16, 20, 6);
    px(c, '#c62828', cx - 2, h - 22, 4, 6);
    px(c, GOLD, cx - 1, h - 24, 2, 2);
    // 兩邊的木格窗
    for (const x of [cx - 52, cx + 30]) {
      px(c, WOOD_DARK, x - 1, 28, 24, 14);
      px(c, LIT, x, 29, 22, 12);
      for (let k = x + 3; k < x + 22; k += 4) px(c, 'rgba(70,40,20,0.8)', k, 29, 1, 12);
      px(c, 'rgba(70,40,20,0.8)', x, 35, 22, 1);
    }
    // 匾額「古厝茶坊」
    px(c, '#15100c', cx - 22, 22, 44, 8);
    text(c, '古厝茶坊', cx, 26, '#f2d27a', `900 6px ${SERIF_TC}`);
    // 春聯
    px(c, '#c62828', cx - 24, 30, 4, 14);
    px(c, '#c62828', cx + 20, 30, 4, 14);
    // 台階
    px(c, '#a8a296', 0, h - 4, w, 4);
    px(c, '#c4beb2', cx - 20, h - 4, 40, 1);
  });
}
// 護龍的內牆（天井兩側看得到的一面）
function drawWings(c: CanvasRenderingContext2D): void {
  const tea = LK.tea;
  for (const x of [tea.x0 + tea.wing, tea.x1 - tea.wing]) {
    const wx = Math.round(x * T);
    const left = x < 8;
    // 屋簷邊（筒瓦的前緣）
    px(c, '#7a2e1e', left ? wx - 3 : wx, tea.hallLine * T, 3, (LK.streetY0 - tea.hallLine) * T);
    for (let y = tea.hallLine * T; y < LK.streetY0 * T; y += 4) px(c, '#e6d2a8', left ? wx - 2 : wx + 1, y, 1, 2);
  }
}
// 天井前的矮牆＋門樓（埔頭街這一側）
function drawTeaFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const tea = LK.tea;
  const y = Math.round(LK.streetY0 * T);
  const wallH = 16;
  for (const [a, b] of [[tea.x0, tea.gate0], [tea.gate1, tea.x1]] as const) {
    const x0 = Math.round(a * T);
    const x1 = Math.round(b * T);
    px(c, 'rgba(0,0,0,0.2)', x0, y, x1 - x0, 3);
    px(c, BRICK, x0, y - wallH, x1 - x0, wallH);
    for (let yy = y - wallH + 2; yy < y; yy += 4) {
      px(c, BRICK_DARK, x0, yy + 3, x1 - x0, 1);
      for (let x = x0 + ((yy / 4) % 2) * 5; x < x1; x += 10) px(c, BRICK_DARK, x, yy, 1, 3);
    }
    // 牆頂的瓦、鏤空的花磚窗
    px(c, TILE_DARK, x0 - 1, y - wallH - 3, x1 - x0 + 2, 4);
    px(c, '#e6d2a8', x0 - 1, y - wallH - 3, x1 - x0 + 2, 1);
    for (let x = x0 + 14; x < x1 - 18; x += 34) {
      px(c, '#2f6a5a', x, y - wallH + 4, 12, 7);
      for (let k = 0; k < 3; k += 1) px(c, '#9ad0b8', x + 1 + k * 4, y - wallH + 5, 2, 2);
    }
  }
  // 門樓：兩根磚柱、小屋頂、匾
  const g0 = Math.round(tea.gate0 * T);
  const g1 = Math.round(tea.gate1 * T);
  for (const x of [g0 - 3, g1 - 1]) px(c, BRICK_DARK, x, y - 26, 4, 26);
  roofFace(c, g0 - 8, g1 + 8, y - 34, y - 26, 5, TILE, TILE_DARK);
  px(c, '#e2d4b4', g0 - 2, y - 36, g1 - g0 + 4, 2);
  swallowTail(c, g0 - 2, y - 35, g0 - 7, y - 40, '#e2d4b4', 2);
  swallowTail(c, g1 + 2, y - 35, g1 + 7, y - 40, '#e2d4b4', 2);
  TEA_GATE_LANTERNS.forEach(([lx, ly]) => drawRedLantern(c, lx, ly, d.night));
}
const TEA_GATE_LANTERNS = lanternsAt([
  [LK.tea.gate0 * T + 1, LK.streetY0 * T - 25],
  [LK.tea.gate1 * T - 2, LK.streetY0 * T - 25],
]);

// 八仙桌（方桌）＋茶具；長凳在 drawSeat 畫
function drawTeaTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 11, by + 1, 22, 3);
  px(c, '#4a2a18', cx - 10, by - 4, 3, 5);
  px(c, '#4a2a18', cx + 7, by - 4, 3, 5);
  px(c, '#6a3a1e', cx - 11, by - 12, 22, 8);
  px(c, '#8a5030', cx - 11, by - 12, 22, 2);
  px(c, '#4a2a18', cx - 11, by - 5, 22, 1);
  // 茶盤、紫砂壺、兩個小杯
  px(c, '#3a2a1a', cx - 6, by - 13, 12, 2);
  px(c, '#7a3a2a', cx - 2, by - 17, 6, 4);
  px(c, '#7a3a2a', cx + 4, by - 16, 2, 1);
  px(c, '#5a2a1a', cx, by - 18, 2, 1);
  px(c, '#f4efe2', cx - 6, by - 15, 2, 2);
  px(c, '#f4efe2', cx + 5, by - 15, 2, 2);
}
function drawBenchSide(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 4, by + 1, 8, 2);
  px(c, '#7a4a2a', cx - 4, by - 4, 8, 3);
  px(c, '#9a6a3e', cx - 4, by - 4, 8, 1);
  px(c, '#4a2a18', cx - 3, by - 1, 1, 3);
  px(c, '#4a2a18', cx + 2, by - 1, 1, 3);
}

// ── 閩南式紅磚街屋：屋簷紅瓦、二樓紅磚＋木窗、一樓披簷（亭仔腳）、木門板、春聯 ──
interface Shophouse {
  x0: number;
  x1: number;
  kind: LukangShopKind;
  sign: string;
}
const SHOP_H = 72;
function shophouseSprite(s: Shophouse, key: string, seed: number): HTMLCanvasElement {
  const w = Math.round((s.x1 - s.x0) * T);
  const h = SHOP_H;
  return cached(key, w, h, (c) => {
    const rand = seeded(seed);
    const twoStorey = s.kind !== 'home' || seed % 2 === 0;
    const wallTop = twoStorey ? 10 : 26;
    // 主屋頂（紅瓦前緣）＋兩端翹起的山牆
    roofFace(c, -2, w + 2, wallTop - 10, wallTop, 6, TILE, TILE_DARK);
    px(c, '#e2d4b4', 4, wallTop - 12, w - 8, 2);
    // 二樓紅磚＋木窗
    px(c, BRICK, 0, wallTop, w, 38 - wallTop);
    for (let y = wallTop + 1; y < 38; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = (y % 8 < 4 ? 0 : 5); x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    if (twoStorey) {
      const n = w > 96 ? 2 : 1;
      for (let k = 0; k < n; k += 1) {
        const wx = Math.round(n === 1 ? w / 2 - 9 : w * (0.3 + k * 0.4) - 9);
        px(c, WOOD_DARK, wx - 1, 15, 20, 15);
        px(c, rand() < 0.5 ? '#3f6a5a' : '#6a3a22', wx, 16, 18, 13);
        for (let x = wx + 2; x < wx + 18; x += 3) px(c, 'rgba(255,230,190,0.35)', x, 17, 1, 11);
        px(c, BRICK_LIGHT, wx - 2, 30, 22, 2);
      }
    }
    // 一樓的披簷（亭仔腳的屋頂）
    roofFace(c, -2, w + 2, 36, 44, 0, '#c0533a', TILE_DARK);
    // 一樓：兩邊磚柱，中間木門板
    px(c, WOOD_DARK, 0, 44, w, h - 44);
    px(c, BRICK, 0, 44, 6, h - 44);
    px(c, BRICK, w - 6, 44, 6, h - 44);
    px(c, BRICK_LIGHT, 0, 44, 1, h - 44);
    px(c, BRICK_LIGHT, w - 6, 44, 1, h - 44);
    const open = s.kind !== 'home';
    if (open) {
      // 店裡（亮著燈）
      px(c, '#f0cf8a', 8, 47, w - 16, h - 52);
      px(c, 'rgba(120,70,30,0.25)', 8, 47, w - 16, 3);
      // 卸下來靠在旁邊的門板
      for (let x = 7; x < 15; x += 3) px(c, x % 2 ? '#7a4a2a' : '#6a3e22', x, 48, 3, h - 52);
      for (let x = w - 15; x < w - 7; x += 3) px(c, x % 2 ? '#7a4a2a' : '#6a3e22', x, 48, 3, h - 52);
      goods(c, s.kind, w, h);
    } else {
      // 關著的木門板＋門神
      for (let x = 6; x < w - 6; x += 5) {
        px(c, x % 2 ? '#7a4a2a' : '#6e4024', x, 46, 5, h - 48);
        px(c, '#4a2a18', x, 46, 1, h - 48);
      }
      const dx = Math.round(w / 2 - 14);
      doorGod(c, dx, 48, 14, h - 52, false, '#2f5fa8');
      doorGod(c, dx + 14, 48, 14, h - 52, true, '#2a7a46');
    }
    // 春聯（門兩邊）＋橫批
    px(c, '#c62828', 7, 48, 3, 18);
    px(c, '#c62828', w - 10, 48, 3, 18);
    for (let k = 0; k < 4; k += 1) {
      px(c, '#1a1a1a', 8, 50 + k * 4, 1, 2);
      px(c, '#1a1a1a', w - 9, 50 + k * 4, 1, 2);
    }
    // 招牌：黑底金字的木匾（掛在披簷上）
    if (s.sign) {
      const sw = Math.max(30, s.sign.length * 10 + 8);
      px(c, '#15100c', w / 2 - sw / 2, 30, sw, 11);
      px(c, GOLD, w / 2 - sw / 2, 30, sw, 1);
      px(c, GOLD, w / 2 - sw / 2, 40, sw, 1);
      text(c, s.sign, w / 2, 35.5, '#f2d27a', `900 8px ${SERIF_TC}`, 'center', sw - 4);
    } else {
      px(c, '#c62828', w / 2 - 12, 38, 24, 5);
      text(c, '福', w / 2, 40.5, '#1a1a1a', `900 5px ${SERIF_TC}`);
    }
    // 門檻（花崗石）
    px(c, GRANITE, 0, h - 3, w, 3);
  });
}
// 店裡、檯面上的東西（各店不一樣）；h 是 sprite 高
function goods(c: CanvasRenderingContext2D, kind: LukangShopKind, w: number, h: number): void {
  const cx = Math.round(w / 2);
  const top = h - 12;
  // 木檯面
  px(c, '#7a5232', 16, top, w - 32, 9);
  px(c, '#9a7048', 16, top, w - 32, 2);
  if (kind === 'tin') {
    // 錫器：錫壺、錫杯、錫燭台（銀灰色亮亮的）
    for (let k = 0; k < 5; k += 1) {
      const x = cx - 22 + k * 10;
      px(c, '#9aa0aa', x, top - 7, 6, 7);
      px(c, '#d6dae2', x + 1, top - 7, 1, 7);
      px(c, '#9aa0aa', x + 1, top - 9, 4, 2);
    }
    for (let k = 0; k < 4; k += 1) px(c, '#b8bec8', 18 + k * ((w - 40) / 3), 51, 5, 8);
  } else if (kind === 'cake') {
    // 糕餅：木頭糕仔印、一盤盤白色的鳳眼糕、紅色的禮盒
    for (let k = 0; k < 4; k += 1) {
      px(c, '#e8e2d0', cx - 22 + k * 11, top - 3, 9, 3);
      for (let j = 0; j < 3; j += 1) px(c, '#fbf6ea', cx - 21 + k * 11 + j * 3, top - 5, 2, 2);
    }
    px(c, '#c62828', 18, 52, 10, 8);
    px(c, GOLD, 18, 55, 10, 1);
    px(c, '#8a5a32', w - 30, 50, 12, 10);
    for (let k = 0; k < 3; k += 1) px(c, '#5a3a1e', w - 28 + k * 4, 52, 2, 6);
  } else if (kind === 'noodle') {
    // 麵線糊：大鍋（冒煙）、一疊碗
    px(c, '#b8bcc4', cx - 20, top - 10, 18, 10);
    px(c, '#dfe2e6', cx - 20, top - 10, 18, 1);
    px(c, '#c9a070', cx - 18, top - 9, 14, 2);
    for (let k = 0; k < 4; k += 1) px(c, '#f4f4f0', cx + 4, top - 3 - k * 2, 10, 2);
    px(c, '#2a5a8a', cx + 4, top - 4, 10, 1);
  } else if (kind === 'lantern') {
    // 燈籠：店裡掛滿彩繪的燈籠
    const cols = ['#d42a1e', '#f2c14e', '#e8e2d0', '#d42a1e', '#2a7a6a'];
    for (let k = 0; k < 6; k += 1) {
      const x = 20 + k * ((w - 40) / 5);
      px(c, '#2a1a14', Math.round(x) + 2, 47, 1, 3);
      c.fillStyle = cols[k % cols.length] ?? '#d42a1e';
      c.beginPath();
      c.ellipse(x + 2.5, 55 + (k % 2) * 2, 4, 5, 0, 0, Math.PI * 2);
      c.fill();
      px(c, '#1a1a1a', Math.round(x) + 1, 54 + (k % 2) * 2, 3, 1);
    }
  } else if (kind === 'fan') {
    // 扇莊：牆上一把把打開的扇子（半圓）
    const cols = ['#f2e6c8', '#c62828', '#2f5fa8', '#e8b84a'];
    for (let k = 0; k < 4; k += 1) {
      const x = 22 + k * ((w - 44) / 3);
      c.fillStyle = cols[k % cols.length] ?? '#f2e6c8';
      c.beginPath();
      c.arc(x, 60, 7, Math.PI, 0);
      c.fill();
      px(c, '#6a4a2a', Math.round(x), 54, 1, 6);
    }
  } else if (kind === 'carving') {
    // 木雕：小神像、木雕的獅子
    for (let k = 0; k < 4; k += 1) {
      const x = cx - 20 + k * 12;
      px(c, '#8a5a32', x, top - 10, 7, 10);
      px(c, '#b07a48', x + 1, top - 13, 5, 4);
      px(c, '#5a3a1e', x + 2, top - 6, 3, 1);
    }
    px(c, '#6a4a2a', 18, 50, 12, 9);
  } else if (kind === 'oyster') {
    // 蚵仔煎：大鐵板、一份份煎好的（橘紅醬汁）
    px(c, '#3a3a40', cx - 22, top - 3, 30, 3);
    for (let k = 0; k < 3; k += 1) {
      px(c, '#e8d6a8', cx - 20 + k * 10, top - 5, 8, 2);
      px(c, '#e05a3a', cx - 18 + k * 10, top - 6, 4, 1);
    }
    px(c, '#9aa0aa', cx + 12, top - 8, 8, 8);
    for (let k = 0; k < 5; k += 1) px(c, '#d8d0c0', cx + 13 + (k % 3) * 2, top - 7 + Math.floor(k / 3) * 3, 2, 2);
  } else if (kind === 'incense') {
    // 香舖：一束束紅色線香、塔香
    for (let k = 0; k < 6; k += 1) {
      const x = cx - 24 + k * 9;
      px(c, '#c62828', x, top - 12, 5, 12);
      px(c, '#e8b84a', x, top - 8, 5, 1);
    }
    for (let k = 0; k < 3; k += 1) px(c, '#8a5a32', 20 + k * 8, 50, 5, 5);
  }
}
const NORTH_SPRITES = NORTH_SHOPS.map((s, i) => ({ s, key: `lk-north-${i}`, seed: 410 + i * 7 }));
const SOUTH_SPRITES = SOUTH_SHOPS.map((s, i) => ({ s, key: `lk-south-${i}`, seed: 520 + i * 7 }));
// 街屋屋簷下的紅燈籠
const NORTH_LANTERNS = NORTH_SHOPS.map((s) => lanternsAt([[s.x0 * T + 10, LK.streetY0 * T - SHOP_H + 44], [s.x1 * T - 11, LK.streetY0 * T - SHOP_H + 44]]));
const SOUTH_LANTERNS = SOUTH_SHOPS.map((s) => lanternsAt([[s.x0 * T + 10, LK.southLine * T - SHOP_H + 44], [s.x1 * T - 11, LK.southLine * T - SHOP_H + 44]]));
function drawShophouse(c: CanvasRenderingContext2D, sp: { s: Shophouse; key: string; seed: number }, line: number, lanterns: [number, number][] | undefined, d: DrawCtx): void {
  blit(c, shophouseSprite(sp.s, sp.key, sp.seed), sp.s.x0 * T, line * T);
  px(c, 'rgba(0,0,0,0.18)', sp.s.x0 * T, line * T, (sp.s.x1 - sp.s.x0) * T, 2);
  lanterns?.forEach(([x, y], k) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.2 + k + x) * 0.6), d.night));
  // 熱的東西冒煙（麵線糊、蚵仔煎）
  if (sp.s.kind === 'noodle' || sp.s.kind === 'oyster') {
    const cx = ((sp.s.x0 + sp.s.x1) / 2) * T + (sp.s.kind === 'noodle' ? -11 : -8);
    for (let k = 0; k < 3; k += 1) {
      const t = (d.seconds * 0.5 + k / 3) % 1;
      px(c, `rgba(255,255,255,${0.5 * (1 - t)})`, Math.round(cx + Math.sin(d.seconds * 2 + k) * 2 + k * 3), Math.round(line * T - 26 - t * 12), 3, 2);
    }
  }
}

// ── 摸乳巷的木牌（掛在錫藝店的牆角、也立在中山路那頭）──
function drawMoruSigns(c: CanvasRenderingContext2D): void {
  // 埔頭街那頭：直的木牌
  const x = Math.round(LK.moru.x0 * T - 9);
  const y = Math.round(LK.streetY0 * T - 40);
  px(c, '#2a1a10', x - 1, y - 1, 10, 34);
  px(c, '#c8a070', x, y, 8, 32);
  ['摸', '乳', '巷'].forEach((ch, k) => text(c, ch, x + 4, y + 6 + k * 10, '#2a1a10', `900 8px ${SERIF_TC}`));
}
function drawMoruNorthSign(c: CanvasRenderingContext2D): void {
  // 中山路那頭：路邊的小石碑
  const cx = Math.round((LK.moru.x0 - 0.7) * T);
  const by = Math.round((LK.blockY0 + 0.1) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by - 1, 10, 2);
  px(c, '#8f897e', cx - 4, by - 18, 8, 18);
  px(c, '#aaa498', cx - 4, by - 18, 8, 1);
  text(c, '摸', cx, by - 13, '#3a2a1a', `900 6px ${SERIF_TC}`);
  text(c, '乳', cx, by - 7, '#3a2a1a', `900 6px ${SERIF_TC}`);
}

// ── 九曲巷：紅磚牆（從上面看得到牆頂、南邊看得到一面牆），屋頂是紅瓦 ──
const WALL_FACE = 18;
function drawAlleyWall(c: CanvasRenderingContext2D, r: Rect & { roof?: boolean }, rand: () => number): void {
  const x0 = Math.round(r.x0 * T);
  const x1 = Math.round(r.x1 * T);
  const y0 = Math.round(r.y0 * T);
  const y1 = Math.round(r.y1 * T);
  const face = r.roof ? 22 : WALL_FACE;
  const topY1 = y1 - face;
  // 上面：屋頂（紅瓦）或牆頂
  if (topY1 > y0) {
    if (r.roof) {
      px(c, TILE, x0, y0, x1 - x0, topY1 - y0);
      for (let x = x0; x < x1; x += 3) px(c, (x / 3) % 2 ? '#a3402a' : '#c25236', x, y0, 1, topY1 - y0);
      const ridge = Math.round((y0 + topY1) / 2);
      px(c, 'rgba(255,220,190,0.12)', x0, y0, x1 - x0, ridge - y0);
      px(c, '#e9dccb', x0, ridge, x1 - x0, 2);
      px(c, '#7a2e1e', x0, ridge + 2, x1 - x0, 1);
      px(c, TILE_DARK, x0, topY1 - 2, x1 - x0, 2);
    } else {
      // 牆頂：灰黑色的瓦壓頂
      px(c, '#3e3a38', x0, y0, x1 - x0, topY1 - y0);
      px(c, '#5a5450', x0 + 2, y0, x1 - x0 - 4, topY1 - y0);
      for (let y = y0; y < topY1; y += 3) px(c, '#47423e', x0 + 2, y, x1 - x0 - 4, 1);
      px(c, '#8a847c', x0, y0, x1 - x0, 1);
    }
  }
  // 南邊的牆面：紅磚
  const fy = Math.max(y0, topY1);
  px(c, BRICK, x0, fy, x1 - x0, y1 - fy);
  for (let y = fy + 1; y < y1; y += 4) {
    px(c, BRICK_DARK, x0, y + 3, x1 - x0, 1);
    for (let x = x0 + (y % 8 < 4 ? 0 : 5); x < x1; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
  }
  for (let k = 0; k < (x1 - x0) / 10; k += 1) if (rand() < 0.3) px(c, BRICK_LIGHT, Math.floor(x0 + rand() * (x1 - x0 - 8)), Math.floor(fy + 2 + rand() * (y1 - fy - 4)), 8, 3);
  px(c, MORTAR, x0, fy, x1 - x0, 1);
  px(c, 'rgba(0,0,0,0.2)', x0, y1, x1 - x0, 3);
}
// 九曲巷裡的小東西：一扇扇木門、窗
function drawAlleyDetails(c: CanvasRenderingContext2D, d: DrawCtx): void {
  // 大屋頂那塊（W5）南面靠埔頭街：一扇木門
  const doorX = Math.round(42.4 * T);
  const by = Math.round(LK.streetY0 * T);
  px(c, WOOD_DARK, doorX - 1, by - 17, 14, 17);
  px(c, '#7a4a2a', doorX, by - 16, 12, 16);
  px(c, '#c62828', doorX - 4, by - 15, 3, 12);
  px(c, '#c62828', doorX + 13, by - 15, 3, 12);
  // 東邊大屋頂（W8）南面的小窗
  for (const x of [53.4, 55]) {
    const wx = Math.round(x * T);
    px(c, WOOD_DARK, wx - 1, Math.round(29.2 * T) - 15, 10, 9);
    px(c, d.night ? LIT : '#5a7a6a', wx, Math.round(29.2 * T) - 14, 8, 7);
  }
}

// 半邊井：井口一半在牆裡、一半在牆外的街上
const WELL_Y = LK.streetY0;
function drawWellBack(c: CanvasRenderingContext2D): void {
  // 牆上的拱（井的裡面那一半在屋裡）
  const cx = Math.round(LK.well.x * T);
  const by = Math.round(WELL_Y * T);
  c.fillStyle = '#2a1a14';
  c.beginPath();
  c.moveTo(cx - 11, by);
  c.lineTo(cx - 11, by - 10);
  c.arc(cx, by - 10, 11, Math.PI, 0);
  c.lineTo(cx + 11, by);
  c.fill();
  c.strokeStyle = MORTAR;
  c.lineWidth = 1;
  c.beginPath();
  c.arc(cx, by - 10, 12, Math.PI, 0);
  c.stroke();
  // 拱裡看得到屋裡那一半的井欄
  px(c, '#8f897e', cx - 9, by - 5, 18, 5);
  px(c, '#aaa498', cx - 9, by - 5, 18, 1);
  // 牌子「半邊井」
  px(c, '#15100c', cx + 14, by - 17, 9, 15);
  ['半', '井'].forEach((ch, k) => text(c, ch, cx + 18.5, by - 13 + k * 7, '#f2d27a', `900 6px ${SERIF_TC}`));
}
function drawWellFront(c: CanvasRenderingContext2D): void {
  const cx = Math.round(LK.well.x * T);
  const by = Math.round(WELL_Y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 12, by + 7, 24, 3);
  // 街上的半圈井欄（花崗石）
  c.fillStyle = '#9a948a';
  c.beginPath();
  c.ellipse(cx, by, 11, 7, 0, 0, Math.PI);
  c.fill();
  c.fillStyle = '#1e2a30';
  c.beginPath();
  c.ellipse(cx, by, 7, 4, 0, 0, Math.PI);
  c.fill();
  px(c, '#4a7a8a', cx - 4, by + 1, 6, 1);
  c.strokeStyle = '#c4beb2';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, by, 11, 7, 0, 0.1, Math.PI - 0.1);
  c.stroke();
  // 木水桶
  px(c, '#7a5232', cx + 12, by - 1, 6, 6);
  px(c, '#3a3d45', cx + 12, by + 1, 6, 1);
}

// ── 意樓：九曲巷裡的二層樓，二樓的窗看著楊桃樹 ──
const YILOU_H = 50;
function yilouSprite(): HTMLCanvasElement {
  const Y = LK.yilou;
  const w = Math.round((Y.x1 - Y.x0) * T);
  const h = YILOU_H;
  return cached('lk-yilou', w, h, (c) => {
    const cx = w / 2;
    roofFace(c, -3, w + 3, 2, 12, 8, TILE, TILE_DARK);
    px(c, '#e2d4b4', 10, 0, w - 20, 2);
    // 二樓：白灰牆＋木窗（傳說中等人的那扇窗）
    px(c, '#e8dcc4', 0, 12, w, 16);
    px(c, 'rgba(0,0,0,0.08)', 0, 12, w, 2);
    px(c, WOOD_DARK, cx - 12, 14, 24, 12);
    px(c, '#f0c878', cx - 10, 15, 20, 10);
    for (let k = cx - 8; k < cx + 10; k += 4) px(c, '#6a3a1e', k, 15, 1, 10);
    px(c, '#6a3a1e', cx - 10, 19, 20, 1);
    // 窗下的木欄杆
    px(c, '#7a2a1e', cx - 14, 26, 28, 2);
    // 一樓：紅磚、木門、匾「意樓」
    px(c, BRICK, 0, 28, w, h - 28);
    for (let y = 29; y < h; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = y % 8 < 4 ? 0 : 5; x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    px(c, WOOD_DARK, cx - 9, 34, 18, h - 34);
    px(c, '#7a4a2a', cx - 8, 35, 16, h - 35);
    px(c, '#5a3420', cx, 35, 1, h - 35);
    px(c, '#15100c', cx - 12, 29, 24, 6);
    text(c, '意 樓', cx, 32, '#f2d27a', `900 5px ${SERIF_TC}`);
    px(c, GRANITE, 0, h - 2, w, 2);
  });
}
const YILOU_LANTERN = lanternsAt([[LK.yilou.x0 * T + 14, LK.yilou.line * T - 20]]);

// 楊桃樹（意樓旁的院子裡，掛著黃綠色的楊桃）
function drawStarfruit(c: CanvasRenderingContext2D, seconds: number): void {
  const cx = Math.round(LK.starfruit.x * T);
  const by = Math.round(LK.starfruit.y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 14, by - 1, 28, 3);
  px(c, '#5c4632', cx - 2, by - 20, 4, 20);
  px(c, '#5c4632', cx - 8, by - 22, 7, 2);
  const sway = Math.round(Math.sin(seconds * 0.6 + 2) * 1);
  for (const [dx, dy, r, col] of [[-10, -28, 10, '#3e7a3c'], [10, -28, 10, '#3e7a3c'], [0, -36, 12, '#4a8a46'], [0, -26, 9, '#5a9a52']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx + dx + sway, by + dy, r, 0, Math.PI * 2);
    c.fill();
  }
  // 楊桃：小小的黃綠色星形（用十字代表）
  for (const [dx, dy] of [[-12, -24], [-4, -30], [7, -22], [12, -32], [-1, -20], [4, -38]] as const) {
    const x = cx + dx + sway;
    const y = by + dy;
    px(c, '#d8e04a', x - 1, y, 3, 1);
    px(c, '#d8e04a', x, y - 1, 1, 4);
    px(c, '#f2f06a', x, y, 1, 1);
  }
}
// 院子的矮牆（南邊）
function drawYardWall(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(YARD.x0 * T);
  const x1 = Math.round(YARD.x1 * T);
  const y = Math.round(YARD.y1 * T);
  px(c, BRICK, x0, y - 10, x1 - x0, 10);
  for (let yy = y - 9; yy < y; yy += 4) px(c, BRICK_DARK, x0, yy + 3, x1 - x0, 1);
  px(c, TILE_DARK, x0 - 1, y - 12, x1 - x0 + 2, 3);
  px(c, '#e6d2a8', x0 - 1, y - 12, x1 - x0 + 2, 1);
  // 東西兩側的矮牆頂
  px(c, BRICK_DARK, x0, Math.round(YARD.y0 * T), 3, y - Math.round(YARD.y0 * T) - 10);
  px(c, BRICK_DARK, x1 - 3, Math.round(YARD.y0 * T), 3, y - Math.round(YARD.y0 * T) - 10);
}

// 九曲巷入口的牌子（埔頭街這頭）
function drawAlleySign(c: CanvasRenderingContext2D): void {
  const x = Math.round(39.7 * T);
  const y = Math.round(LK.streetY0 * T - 30);
  px(c, '#2a1a10', x - 1, y - 1, 11, 24);
  px(c, '#c8a070', x, y, 9, 22);
  text(c, '九曲', x + 4.5, y + 6, '#2a1a10', `900 7px ${SERIF_TC}`);
  text(c, '巷', x + 4.5, y + 15, '#2a1a10', `900 7px ${SERIF_TC}`);
}

// ── 埔頭街亭仔腳的長板凳 ──
function drawPlankBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = 19;
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 2);
  px(c, '#4a2a18', cx - half + 3, by - 2, 2, 4);
  px(c, '#4a2a18', cx + half - 5, by - 2, 2, 4);
  px(c, '#4a2a18', cx - half + 3, by - 2, half * 2 - 6, 1);
  px(c, '#8a5a32', cx - half, by - 6, half * 2, 4);
  px(c, '#b07a48', cx - half, by - 6, half * 2, 1);
}

// 瑤林街和埔頭街之間的穿堂：小門樓
function drawPassageGate(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(PASSAGE.x0 * T);
  const x1 = Math.round(PASSAGE.x1 * T);
  const by = Math.round(LK.southLine * T);
  for (const x of [x0, x1 - 5]) {
    px(c, 'rgba(0,0,0,0.2)', x - 1, by, 7, 2);
    px(c, BRICK, x, by - 46, 5, 46);
    px(c, BRICK_LIGHT, x, by - 46, 1, 46);
  }
  roofFace(c, x0 - 6, x1 + 6, by - 58, by - 46, 6, TILE, TILE_DARK);
  px(c, '#e2d4b4', x0, by - 60, x1 - x0, 2);
  swallowTail(c, x0, by - 59, x0 - 8, by - 66, '#e2d4b4', 2);
  swallowTail(c, x1, by - 59, x1 + 8, by - 66, '#e2d4b4', 2);
  px(c, '#15100c', x0 + 6, by - 45, x1 - x0 - 12, 9);
  text(c, '瑤林街', (x0 + x1) / 2, by - 40.5, '#f2d27a', `900 6px ${SERIF_TC}`);
  PASSAGE_LANTERNS.forEach(([lx, ly]) => drawRedLantern(c, lx, ly, d.night));
}
const PASSAGE_LANTERNS = lanternsAt([
  [PASSAGE.x0 * T + 8, LK.southLine * T - 34],
  [PASSAGE.x1 * T - 9, LK.southLine * T - 34],
]);

// ── 車站前的小廣場：「鹿港」石碑、樹 ──
const STELE = { x: 46.6, y: 37.2 };
function drawStele(c: CanvasRenderingContext2D): void {
  const cx = Math.round(STELE.x * T);
  const by = Math.round(STELE.y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 14, by - 1, 28, 3);
  px(c, '#9a948a', cx - 13, by - 6, 26, 6);
  px(c, '#b8b2a6', cx - 13, by - 6, 26, 1);
  px(c, '#6a6660', cx - 9, by - 34, 18, 28);
  px(c, '#827d76', cx - 9, by - 34, 18, 2);
  text(c, '鹿', cx, by - 26, '#f2d27a', `900 9px ${SERIF_TC}`);
  text(c, '港', cx, by - 15, '#f2d27a', `900 9px ${SERIF_TC}`);
}
const SQUARE_TREES: [number, number][] = [
  [43, 36],
  [53.6, 36],
  [43, 40.6],
];
const SCOOTERS: [number, number, number][] = [
  [50.2, 37.2, 0],
  [51.2, 37.2, 2],
  [52.2, 37.2, 4],
];

// 客運站：候車亭、站牌
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round((LK.stationX + 1.2) * T);
  const by = Math.round((LK.roadS - 0.05) * T);
  const w = 76;
  px(c, 'rgba(0,0,0,0.2)', x0, by, w, 3);
  px(c, '#3a3d45', x0 + 2, by - 32, 2, 32);
  px(c, '#3a3d45', x0 + w - 4, by - 32, 2, 32);
  px(c, '#b8261c', x0 - 4, by - 36, w + 8, 5);
  px(c, '#e05a40', x0 - 4, by - 36, w + 8, 1);
  px(c, 'rgba(180,220,230,0.35)', x0 + 4, by - 30, w - 8, 14);
  text(c, '鹿港站', x0 + w / 2, by - 33.5, '#fbe7a1', `900 5px ${FONT_TC}`);
  px(c, '#8a5a32', x0 + 8, by - 9, w - 16, 3);
  px(c, '#3a3d45', x0 + 10, by - 6, 2, 6);
  px(c, '#3a3d45', x0 + w - 12, by - 6, 2, 6);
  // 站牌
  const sx = Math.round((LK.stationX - 0.4) * T);
  px(c, 'rgba(0,0,0,0.2)', sx - 3, by - 1, 7, 2);
  px(c, '#9aa0a8', sx, by - 32, 2, 32);
  px(c, '#f4f4f0', sx - 12, by - 44, 26, 14);
  px(c, '#b8261c', sx - 12, by - 44, 26, 4);
  text(c, '往彰化', sx + 1, by - 35, '#1f2a44', `900 5px ${FONT_TC}`);
  if (d.night) px(c, '#fff1a8', x0 + 4, by - 31, w - 8, 1);
}
// 客運：從東邊開來，在站前停一下，再往西開走
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cycle = 42;
  const t = d.seconds % cycle;
  const stopX = (LK.stationX - 2) * T;
  const startX = LK.W * T + 70;
  const endX = -90;
  let x: number;
  if (t < 9) {
    const k = t / 9;
    x = startX + (stopX - startX) * (1 - (1 - k) * (1 - k));
  } else if (t < 17) x = stopX;
  else if (t < 27) {
    const k = (t - 17) / 10;
    x = stopX + (endX - stopX) * k * k;
  } else return;
  const by = Math.round((LK.roadS + 1.4) * T);
  c.save();
  c.beginPath();
  c.rect(0, LK.roadS * T - 40, LK.W * T, (LK.H - LK.roadS) * T + 40);
  c.clip();
  const bx = Math.round(x);
  const len = 78;
  px(c, 'rgba(0,0,0,0.25)', bx - 2, by, len + 4, 3);
  px(c, '#f4f4ee', bx, by - 26, len, 24);
  px(c, '#c8382a', bx, by - 10, len, 6);
  px(c, '#e8b830', bx, by - 4, len, 2);
  for (let k = 10; k < len - 6; k += 10) px(c, d.night ? '#ffe9a8' : '#3a4a5a', bx + k, by - 22, 8, 8);
  px(c, '#3a4a5a', bx + 1, by - 22, 7, 10);
  px(c, d.night ? '#fff6c8' : '#e8e8e0', bx, by - 8, 3, 3);
  const doorOpen = t >= 9 && t < 17;
  px(c, doorOpen ? '#1f2a2a' : '#5a6a6a', bx + 12, by - 20, 7, 16);
  px(c, '#1f2a44', bx + 30, by - 27, 32, 5);
  text(c, '鹿港', bx + 46, by - 24.5, '#ffd23f', `900 4px ${FONT_TC}`);
  px(c, '#15171f', bx + 10, by - 3, 9, 4);
  px(c, '#15171f', bx + len - 18, by - 3, 9, 4);
  c.restore();
}

// 中山路邊的路燈
const LAMPS: [number, number][] = [
  [5, 22.5],
  [17.2, 22.5],
  [33.2, 22.5],
  [45.4, 22.5],
];
function drawStreetLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by - 1, 7, 2);
  px(c, '#3a3028', cx, by - 30, 2, 30);
  px(c, '#2a2018', cx - 4, by - 32, 10, 2);
  // 古式的燈罩
  px(c, '#2a2018', cx - 3, by - 40, 8, 1);
  px(c, night ? '#ffe6a0' : '#e8dcc0', cx - 2, by - 39, 6, 7);
  px(c, '#2a2018', cx - 3, by - 32, 8, 1);
}

// ── 座位的家具 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = LUKANG_SEATS[i];
  if (!s) return;
  if (i < 4) drawStoneStool(c, s.x, s.y);
  else if (i < 8) drawBenchSide(c, s.x, s.y);
}

const BG_TREES: [number, number][] = [
  [16.8, 11.4],
  [39.2, 10.8],
  [0.8, 9.6],
];

const props: CityProp[] = [
  ...BG_TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  { y: LK.longshan.line, draw: (c, d) => drawLongshan(c, d) },
  { y: LK.temple.line, draw: (c, d) => drawTemple(c, d) },
  { y: LK.dorm.line, draw: (c) => blit(c, dormSprite(), LK.dorm.x0 * T, LK.dorm.line * T) },
  { y: 14.6, draw: (c, d) => drawOsmanthus(c, 42.4, 14.6, d.seconds) },
  { y: 14.6, draw: (c, d) => drawOsmanthus(c, 53.8, 14.6, d.seconds) },
  { y: 15.6, draw: (c) => drawDormSign(c) },
  { y: LK.temple.line + 0.5, draw: (c) => drawStoneLion(c, 24.6, LK.temple.line + 0.5, false) },
  { y: LK.temple.line + 0.5, draw: (c) => drawStoneLion(c, 31.4, LK.temple.line + 0.5, true) },
  { y: BURNER.y, draw: (c, d) => drawBurner(c, d.seconds) },
  { y: FURNACE.y, draw: (c, d) => drawFurnace(c, d.seconds) },
  ...PLAZA_POSTS.map(([, y], k): CityProp => ({ y, draw: (c, d) => drawPost(c, k, d) })),
  { y: BANYAN.y, draw: (c, d) => drawBanyan(c, BANYAN.x, BANYAN.y, d.seconds) },
  ...STONE_TABLES.map((x): CityProp => ({ y: STONE_TABLE_Y, draw: (c) => drawStoneTable(c, x, STONE_TABLE_Y) })),
  { y: CART.y, draw: (c, d) => drawFoodCart(c, CART.x, CART.y, '炸蝦猴', '#c62828', ['#e8a04a', '#d88a3a', '#f0c070', '#e8a04a'], d.seconds, 7) },
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawStreetLamp(c, x, y, d.night) })),
  { y: LK.blockY0 + 0.1, draw: (c) => drawMoruNorthSign(c) },
  // 古厝茶坊
  { y: LK.tea.hallLine, draw: (c) => blit(c, hallSprite(), (LK.tea.x0 + LK.tea.wing) * T, LK.tea.hallLine * T) },
  { y: LK.tea.hallLine + 0.01, draw: (c) => drawWings(c) },
  ...TEA_TABLES.map((x): CityProp => ({ y: TEA_TABLE_Y, draw: (c) => drawTeaTable(c, x, TEA_TABLE_Y) })),
  { y: LK.streetY0, draw: (c, d) => drawTeaFront(c, d) },
  // 街屋
  ...NORTH_SPRITES.map((sp, i): CityProp => ({ y: LK.streetY0, draw: (c, d) => drawShophouse(c, sp, LK.streetY0, NORTH_LANTERNS[i], d) })),
  { y: LK.streetY0 + 0.02, draw: (c) => drawMoruSigns(c) },
  ...STREET_BENCHES.map((x): CityProp => ({ y: STREET_BENCH_Y - 0.01, draw: (c) => drawPlankBench(c, x, STREET_BENCH_Y) })),
  // 九曲巷
  ...ALLEY_WALLS.map((w, i): CityProp => ({ y: w.y1, draw: (c) => drawAlleyWall(c, w, seeded(900 + i)) })),
  { y: LK.streetY0 + 0.01, draw: (c, d) => drawAlleyDetails(c, d) },
  { y: LK.streetY0 + 0.015, draw: (c) => drawWellBack(c) },
  { y: LK.streetY0 + 0.6, draw: (c) => drawWellFront(c) },
  { y: LK.streetY0 + 0.03, draw: (c) => drawAlleySign(c) },
  {
    y: LK.yilou.line,
    draw: (c, d) => {
      blit(c, yilouSprite(), LK.yilou.x0 * T, LK.yilou.line * T);
      YILOU_LANTERN.forEach(([x, y]) => drawRedLantern(c, x, y, d.night, true));
    },
  },
  { y: YARD.y1, draw: (c) => drawYardWall(c) },
  { y: YARD.y1 + 0.01, draw: (c, d) => drawStarfruit(c, d.seconds) },
  // 南邊一排、穿堂
  ...SOUTH_SPRITES.map((sp, i): CityProp => ({ y: LK.southLine, draw: (c, d) => drawShophouse(c, sp, LK.southLine, SOUTH_LANTERNS[i], d) })),
  { y: LK.southLine, draw: (c, d) => drawPassageGate(c, d) },
  // 車站前
  { y: STELE.y, draw: (c) => drawStele(c) },
  ...SQUARE_TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  ...SCOOTERS.map(([x, y, k]): CityProp => ({ y, draw: (c) => drawParkedScooter(c, x, y, SCOOTER_COLORS[k] ?? '#e25a4a') })),
  { y: LK.roadS - 0.05, draw: (c, d) => drawBusStop(c, d) },
  { y: LK.roadS + 1.4, draw: (c, d) => drawBus(c, d) },
];
// 宿舍前的木牌
function drawDormSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(48 * T);
  const by = Math.round(15.6 * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 2, by - 1, 5, 2);
  px(c, '#4a3020', cx, by - 22, 2, 22);
  px(c, '#2a1a10', cx - 24, by - 32, 50, 12);
  px(c, '#d8c09a', cx - 23, by - 31, 48, 10);
  text(c, '桂花巷藝術村', cx + 1, by - 26, '#2a1a10', `900 7px ${SERIF_TC}`);
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const inside = (x: number, y: number, q: Rect) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1;

const solid: Rect[] = [
  // 北邊：天空、三座建築（後面不能走）
  r(0, 0, LK.W, LK.horizon + 1),
  r(LK.longshan.x0, LK.horizon, LK.longshan.x1, LK.longshan.line),
  r(LK.temple.x0, LK.horizon, LK.temple.x1, LK.temple.line),
  r(LK.dorm.x0, LK.horizon, LK.dorm.x1, LK.dorm.line),
  r(0, LK.horizon, LK.longshan.x0, 11),
  r(LK.longshan.x1, LK.horizon, LK.temple.x0, 11.4),
  r(LK.temple.x1, LK.horizon, LK.dorm.x0, 11.2),
  // 廟埕上的東西
  r(BURNER.x - 0.8, BURNER.y - 0.5, BURNER.x + 0.8, BURNER.y),
  r(FURNACE.x - 0.6, FURNACE.y - 0.4, FURNACE.x + 0.6, FURNACE.y),
  r(24.2, LK.temple.line, 25, LK.temple.line + 0.5),
  r(31, LK.temple.line, 31.8, LK.temple.line + 0.5),
  ...PLAZA_POSTS.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y)),
  r(BANYAN.x - 0.8, BANYAN.y - 0.45, BANYAN.x + 0.8, BANYAN.y),
  ...STONE_TABLES.map((x) => r(x - 0.5, STONE_TABLE_Y - 0.4, x + 0.5, STONE_TABLE_Y + 0.15)),
  r(CART.x - 1.25, CART.y - 0.7, CART.x + 1.25, CART.y),
  r(42, 14.1, 42.8, 14.6),
  r(53.4, 14.1, 54.2, 14.6),
  r(47.8, 15.2, 48.3, 15.6),
  // 中山路不能走（車道）
  r(0, LK.road.y0, LK.W, LK.road.y1),
  ...LAMPS.map(([x, y]) => r(x - 0.15, y - 0.25, x + 0.25, y)),
  r(LK.moru.x0 - 1, LK.blockY0, LK.moru.x0 - 0.4, LK.blockY0 + 0.15),
  // 中山路南邊的街區：茶坊正身、護龍、矮牆（門口留著）
  r(0, LK.blockY0, LK.moru.x0, LK.tea.hallLine),
  r(LK.tea.x0, LK.tea.hallLine, LK.tea.x0 + LK.tea.wing, LK.streetY0),
  r(LK.tea.x1 - LK.tea.wing, LK.tea.hallLine, LK.tea.x1, LK.streetY0),
  r(LK.tea.x0, LK.streetY0 - 0.35, LK.tea.gate0, LK.streetY0),
  r(LK.tea.gate1, LK.streetY0 - 0.35, LK.tea.x1, LK.streetY0),
  r(0, LK.blockY0, LK.tea.x0, LK.streetY0),
  ...TEA_TABLES.map((x) => r(x - 0.6, TEA_TABLE_Y - 0.45, x + 0.6, TEA_TABLE_Y + 0.15)),
  // 街屋（摸乳巷那一格留著）
  r(LK.tea.x1, LK.tea.hallLine, LK.moru.x0, LK.streetY0),
  r(LK.moru.x1, LK.blockY0, LK.alley.x0, LK.streetY0),
  // 亭仔腳的長板凳
  ...STREET_BENCHES.map((x) => r(x - 1.2, STREET_BENCH_Y - 0.5, x + 1.2, STREET_BENCH_Y - 0.25)),
  // 半邊井（街上那一半）
  r(LK.well.x - 0.75, LK.streetY0, LK.well.x + 1.2, LK.streetY0 + 0.5),
  // 南邊一排（穿堂、車站前的廣場留著）
  r(0, LK.streetY1, PASSAGE.x0, LK.southLine),
  r(PASSAGE.x1, LK.streetY1, LK.southX1, LK.southLine),
  r(PASSAGE.x0, LK.southLine - 0.3, PASSAGE.x0 + 0.35, LK.southLine),
  r(PASSAGE.x1 - 0.35, LK.southLine - 0.3, PASSAGE.x1, LK.southLine),
  // 車站前的東西
  r(STELE.x - 0.85, STELE.y - 0.4, STELE.x + 0.85, STELE.y),
  ...SQUARE_TREES.map(([x, y]) => r(x - 0.4, y - 0.3, x + 0.4, y)),
  r(49.8, 36.6, 52.6, 37.2),
  r(LK.stationX + 1.2, LK.roadS - 0.6, LK.stationX + 6, LK.roadS),
  // 最南邊的馬路
  r(0, LK.roadS, LK.W, LK.H),
];

// 九曲巷：那一塊裡面只有巷子能走
function blocked(x: number, y: number): boolean {
  if (x > LK.alley.x0 && x < LK.alley.x1 && y > LK.blockY0 && y < LK.streetY0) return !ALLEY_PATH.some((p) => inside(x, y, p));
  return false;
}

const lights: CityDef['lights'] = [
  ...LANTERNS.map(([x, y]) => ({ x: x + 0.5, y: y + 5, r: 24, color: 'rgba(255, 110, 60, 0.55)' })),
  ...LANTERNS.map(([x, y]) => ({ x: x + 0.5, y: y + 5, r: 6, color: 'rgba(255, 210, 140, 0.9)' })),
  ...PALACE_LANTERNS.map(([x, y]) => ({ x, y: y + 10, r: 34, color: 'rgba(255, 120, 60, 0.6)' })),
  // 廟：屋簷下、門口一片暖光；天公爐
  { x: TEMPLE_X0 + TEMPLE_W / 2, y: LK.temple.line * T - 30, r: 110, color: 'rgba(255, 170, 90, 0.45)' },
  { x: TEMPLE_X0 + 60, y: LK.temple.line * T - 40, r: 60, color: 'rgba(255, 170, 90, 0.35)' },
  { x: TEMPLE_X0 + TEMPLE_W - 60, y: LK.temple.line * T - 40, r: 60, color: 'rgba(255, 170, 90, 0.35)' },
  { x: BURNER.x * T, y: BURNER.y * T - 28, r: 30, color: 'rgba(255, 150, 80, 0.5)' },
  { x: FURNACE.x * T, y: FURNACE.y * T - 12, r: 26, color: 'rgba(255, 150, 60, 0.5)' },
  { x: ((LK.longshan.x0 + LK.longshan.x1) / 2) * T, y: LK.longshan.line * T - 30, r: 70, color: 'rgba(255, 190, 120, 0.35)' },
  { x: ((LK.dorm.x0 + LK.dorm.x1) / 2) * T, y: LK.dorm.line * T - 26, r: 90, color: 'rgba(255, 210, 150, 0.3)' },
  // 路燈
  ...LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 36, r: 44, color: 'rgba(255, 225, 160, 0.5)' })),
  // 茶坊、街屋、意樓的窗
  { x: ((LK.tea.x0 + LK.tea.x1) / 2) * T, y: LK.tea.hallLine * T - 18, r: 70, color: 'rgba(255, 190, 110, 0.45)' },
  ...TEA_TABLES.map((x) => ({ x: x * T, y: TEA_TABLE_Y * T - 14, r: 26, color: 'rgba(255, 200, 130, 0.35)' })),
  ...NORTH_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: LK.streetY0 * T - 16, r: 52, color: 'rgba(255, 190, 120, 0.45)' })),
  ...SOUTH_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: LK.southLine * T - 16, r: 48, color: 'rgba(255, 190, 120, 0.4)' })),
  { x: ((LK.yilou.x0 + LK.yilou.x1) / 2) * T, y: LK.yilou.line * T - 30, r: 40, color: 'rgba(255, 200, 120, 0.5)' },
  { x: CART.x * T, y: CART.y * T - 20, r: 40, color: 'rgba(255, 220, 150, 0.45)' },
  { x: (LK.stationX + 3.5) * T, y: LK.roadS * T - 28, r: 44, color: 'rgba(230, 245, 255, 0.4)' },
  { x: STELE.x * T, y: STELE.y * T - 20, r: 30, color: 'rgba(255, 220, 160, 0.3)' },
  // 遠方老鎮的燈火
  { x: 8 * T, y: 3 * T, r: 30, color: 'rgba(255, 210, 140, 0.3)' },
  { x: 46 * T, y: 3 * T, r: 30, color: 'rgba(255, 210, 140, 0.3)' },
];

const TEMPLE_DOOR_X = (LK.temple.x0 + LK.temple.x1) / 2;

export const LUKANG: CityDef = {
  id: 'lukang',
  line: 'hsr',
  W: LK.W,
  H: LK.H,
  title: { 'zh-TW': '鹿港 · 天后宮與老街', 'en-US': 'Lukang · Mazu Temple & Old Street' },
  stop: { 'zh-TW': '鹿港（彰化轉客運）', 'en-US': 'Lukang (bus from Changhua)' },
  emoji: '🛕',
  // 農曆新年掛一串燈籠（lunar.ts）
  lunarSpot: { x: 24, y: 34.3, w: 10 },
  station: {
    x: LK.stationX,
    y: LK.roadS - 0.8,
    name: { 'zh-TW': '鹿港站（往彰化）', 'en-US': 'Lukang bus station (to Changhua)' },
    arrive: { x: LK.stationX - 3, y: LK.roadS - 1 },
  },
  background: '#c9c2b2',
  soundscape: 'market',
  paintGround: paintLukangGround,
  props,
  solid,
  blocked,
  seats: LUKANG_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: LUKANG_SHOPS,
  fortune: {
    at: r(TEMPLE_DOOR_X - 1.8, LK.temple.line, TEMPLE_DOOR_X + 1.8, LK.temple.line + 1.5),
    label: { x: TEMPLE_DOOR_X, y: LK.temple.line + 2.1 },
    title: { 'zh-TW': '鹿港天后宮 · 求籤', 'en-US': 'Lukang Mazu Temple · Fortune' },
    hint: { 'zh-TW': '跟黑面媽祖說說想問的事，擲筊之後再抽一支籤。', 'en-US': 'Tell the Black-Faced Mazu your question, toss the moon blocks, then draw a stick.' },
    draw: { 'zh-TW': '求籤', 'en-US': 'Draw' },
    again: { 'zh-TW': '再求一支', 'en-US': 'Draw again' },
    fortunes: [
      { rank: { 'zh-TW': '上上籤', 'en-US': 'Supreme luck' }, text: { 'zh-TW': '媽祖保佑，順風入港，今天的進度一路到底！', 'en-US': 'Mazu watches over you — fair winds into port, and today’s work goes all the way!' } },
      { rank: { 'zh-TW': '大吉', 'en-US': 'Great luck' }, text: { 'zh-TW': '像九曲巷一樣，路彎彎的才擋得住風，慢慢走就會到。', 'en-US': 'Like the Nine-Turn Lane, the bends keep the wind out — keep walking and you’ll arrive.' } },
      { rank: { 'zh-TW': '中吉', 'en-US': 'Fair luck' }, text: { 'zh-TW': '半邊井的水分給別人也不會少，教別人一題，自己也更懂。', 'en-US': 'The Half-Well never ran dry for sharing — teach someone a problem and you’ll understand it better.' } },
      { rank: { 'zh-TW': '上籤', 'en-US': 'Good luck' }, text: { 'zh-TW': '摸乳巷再窄，側個身就過去了。難關也是。', 'en-US': 'Even the narrowest lane lets you through if you turn sideways. So do hard problems.' } },
      { rank: { 'zh-TW': '小吉', 'en-US': 'Small luck' }, text: { 'zh-TW': '累了吃一塊鳳眼糕，再拚一顆番茄鐘。', 'en-US': 'Tired? Have a phoenix-eye cake, then one more pomodoro.' } },
      { rank: { 'zh-TW': '吉', 'en-US': 'Luck' }, text: { 'zh-TW': '九降風再大也會停，先把今天這一頁讀完。', 'en-US': 'Even the autumn gales die down — finish today’s page first.' } },
    ],
  },
  view3d: [
    {
      id: 'jiuqu',
      emoji: '🏮',
      at: { x: 42.4, y: 32.8 },
      title: { 'zh-TW': '鹿港九曲巷 · 立體實景', 'en-US': 'Lukang’s Nine-Turn Lane in 3D' },
      text: {
        'zh-TW': '從天后宮的廟埕走進紅磚老街，過了隘門和半邊井，鑽進彎彎的九曲巷：甕牆、十宜樓的跑馬廊、意樓的圓窗和楊桃樹，最後是古厝茶坊的天井。巷子彎是為了擋九降風，走進去風就停了。廟埕邊可以坐三輪車繞老街一圈，晚上整條街的燈籠都會亮。',
        'en-US': 'From the Tianhou Temple forecourt, walk down the red-brick old street, past the gate and the Half-Well, and into the winding Nine-Turn Lane: the wine-jar wall, the covered bridge of Shiyi Hall, the round window and starfruit tree of Yi Tower, and finally a teahouse courtyard. The bends keep the autumn gales out, so the wind drops as you step in. A pedicab by the temple loops the old street, and at night every lantern is lit.',
      },
    },
  ],
  infos: [
    {
      at: r(LK.temple.x0, LK.horizon + 1, LK.temple.x1, LK.temple.line - 0.4),
      title: { 'zh-TW': '鹿港天后宮', 'en-US': 'Lukang Tianhou (Mazu) Temple' },
      text: {
        'zh-TW': '鹿港最重要的廟，1725 年（清雍正年間）遷到現址。廟裡供奉的開基媽祖，相傳是 1683 年施琅將軍從湄洲祖廟恭請來台，是台灣唯一供奉湄洲開基媽祖神像的廟；神像被幾百年的香火燻黑，所以叫「黑面媽祖」。三川殿的燕尾脊、剪黏雙龍搶珠、龍柱和木雕彩繪都是看點，現在的樣子大多是 1930 年代大修留下的。',
        'en-US': 'Lukang’s most important temple, moved to this site in 1725. Its founding Mazu statue is said to have been brought from the Meizhou ancestral temple by Admiral Shi Lang in 1683 — the only original Meizhou Mazu statue in Taiwan. Centuries of incense smoke turned its face dark, hence the “Black-Faced Mazu”. Look for the swallowtail ridges, ceramic-shard dragons chasing a pearl, stone dragon columns and painted carvings, largely from a 1930s restoration.',
      },
    },
    {
      at: r(LK.longshan.x0, LK.horizon + 1, LK.longshan.x1, LK.longshan.line - 0.4),
      title: { 'zh-TW': '鹿港龍山寺', 'en-US': 'Lukang Longshan Temple' },
      text: {
        'zh-TW': '供奉觀音的國定古蹟，1786 年（清乾隆年間）遷建到現址，格局完整、少用彩繪，被稱為「台灣的紫禁城」。最有名的是五門殿戲台上方的八卦藻井：用斗拱一層層往中間收、不用一根鐵釘。實際上龍山寺在老街南邊、離天后宮有一段路，地圖把它搬到天后宮旁邊，只畫了山門和藻井的樣子。',
        'en-US': 'A national monument dedicated to Guanyin, rebuilt on its present site in 1786. Spacious and sparingly painted, it is nicknamed “Taiwan’s Forbidden City”. Its highlight is the octagonal caisson ceiling above the stage in the Five-Door Hall, built of interlocking brackets spiralling inward without a single nail. In reality it lies south of the old streets, some way from Tianhou Temple; the map moves it next door and shows just its gate and ceiling.',
      },
    },
    {
      at: r(LK.dorm.x0, 6, LK.W, 16),
      title: { 'zh-TW': '一府二鹿三艋舺', 'en-US': '“First Tainan, Second Lukang, Third Monga”' },
      text: {
        'zh-TW': '清代台灣最熱鬧的三個港市：府城台南、鹿港、艋舺（萬華）。1784 年鹿港開放和福建泉州的蚶江對渡，成為正式口岸，郊商（八郊）雲集，米、糖往大陸、布和雜貨運進來。後來港口淤積，日治時期縱貫鐵路又沒經過鹿港，商業慢慢沒落，卻也因此留下許多老街和古廟。旁邊的日式宿舍是桂花巷藝術村，日治時期的宿舍改成藝術家工作室。',
        'en-US': 'Qing-era Taiwan’s three busiest ports: Tainan, Lukang and Monga (Wanhua). In 1784 Lukang opened official trade with Hanjiang near Quanzhou in Fujian, and merchant guilds shipped rice and sugar out and cloth and goods in. The harbour later silted up and the railway bypassed the town, so trade faded — which is why so many old streets and temples survive. The Japanese-era dorms here are now the Osmanthus Lane Artist Village.',
      },
    },
    {
      at: r(LK.alley.x0, LK.blockY0, LK.alley.x1, LK.streetY0 - 0.6),
      title: { 'zh-TW': '九曲巷與意樓', 'en-US': 'Nine-Turn Lane & Yi Lou' },
      text: {
        'zh-TW': '九曲巷（金盛巷）彎彎曲曲，是為了擋每年秋冬從海上吹來的強勁東北季風「九降風」和風沙，也能防盜。巷裡的二層樓「意樓」是老商號的宅第，相傳女主人在二樓窗邊守著丈夫種的楊桃樹，等他從大陸考試回來。地圖把巷子縮短了，只彎了幾個彎。',
        'en-US': 'Nine-Turn Lane winds back and forth to block the fierce autumn-winter northeast monsoon off the sea — the “nine-descending wind” — and its sand, and to slow down thieves. The two-storey Yi Lou inside belonged to an old merchant house; legend says the lady waited at its upstairs window by the star-fruit tree her husband planted, for him to return from the imperial exams on the mainland. The map shortens the lane to just a few turns.',
      },
    },
    {
      at: r(LK.moru.x0 - 1.2, 26, LK.moru.x1 + 0.2, LK.streetY0),
      title: { 'zh-TW': '摸乳巷', 'en-US': 'Moru Lane (the Squeeze Lane)' },
      text: {
        'zh-TW': '兩棟房子之間的小巷，最窄的地方不到 70 公分，只容一個人通過；兩個人迎面遇到就得側身擦過，所以有了這個名字。也有人叫它「君子巷」：有修養的人遇到對面有人，會先退出去讓路。這裡把它畫成一格寬的縫，真的只能一個人走。',
        'en-US': 'A gap between two houses less than 70 cm wide at its narrowest — only one person fits, and two people meeting must squeeze past each other, hence the cheeky name. It’s also called “Gentlemen’s Lane”: a courteous person backs out to let the other through. On the map it’s a one-tile slit you really can only walk single file.',
      },
    },
    {
      at: r(LK.well.x - 1.4, LK.streetY0 - 1.6, LK.well.x + 1.8, LK.streetY0 + 0.6),
      title: { 'zh-TW': '半邊井', 'en-US': 'Half-Well' },
      text: {
        'zh-TW': '在瑤林街一帶的老井，井口一半在屋子的牆裡、一半在牆外的街上。清代有錢人家鑿井時把一半留在外面，讓沒有井的鄰居也能打水，是「富人分水給窮人」的美談。地圖把它放在九曲巷口的牆邊。',
        'en-US': 'An old well near Yaolin Street, half inside a house wall and half out on the street. A wealthy Qing-era family dug it this way so neighbours without a well could draw water too — a famous tale of the rich sharing with the poor. The map places it on the wall at the mouth of Nine-Turn Lane.',
      },
    },
    {
      at: r(0, LK.streetY0 + 0.6, LK.alley.x0, LK.streetY1),
      title: { 'zh-TW': '鹿港老街（埔頭街、瑤林街）', 'en-US': 'Lukang Old Street (Putou & Yaolin St.)' },
      text: {
        'zh-TW': '鹿港的古市街，紅磚鋪的路、閩南式的紅磚街屋一間接一間，前面開店、後面住家，晚上把木門板一片片裝回去就打烊了。街上還有做錫器、燈籠、木雕、扇子、神桌的老師傅。小吃有蝦猴（海邊潮間帶的小蝦）、麵線糊、鳳眼糕和蚵仔煎。地圖上的店名都是編的。',
        'en-US': 'Lukang’s old market streets: red-brick paving and Minnan-style brick shophouses, shop in front and home behind, closed at night by slotting the wooden door planks back in. Old craftsmen still make pewter, lanterns, woodcarvings, fans and altar tables. Snacks include mud shrimp from the tidal flats, thick vermicelli soup, phoenix-eye cakes and oyster omelettes. Shop names on the map are made up.',
      },
    },
  ],
  labels: [
    { x: 10, y: 14.6, text: { 'zh-TW': '🌳 廟埕石桌（坐下專注）', 'en-US': '🌳 Temple-yard stone tables' }, color: '#bbf7d0' },
    { x: 8.3, y: 26.9, text: { 'zh-TW': '🍵 古厝茶坊（八仙桌）', 'en-US': '🍵 Old House Teahouse' }, color: '#fde68a' },
    { x: 19, y: 32.5, text: { 'zh-TW': '亭仔腳長板凳', 'en-US': 'Arcade bench' }, color: '#fecaca' },
    { x: 36.9, y: 32.5, text: { 'zh-TW': '亭仔腳長板凳', 'en-US': 'Arcade bench' }, color: '#fecaca' },
    { x: 22.5, y: 23.3, text: { 'zh-TW': '摸乳巷', 'en-US': 'Moru Lane' }, color: '#e5e7eb' },
    { x: 51.6, y: 23.2, text: { 'zh-TW': '九曲巷', 'en-US': 'Nine-Turn Lane' }, color: '#e5e7eb' },
  ],
  walkers: [
    { x0: 1, y0: 18.2, x1: 39, y1: 18.2, count: 4 },
    { x0: 28, y0: 13.8, x1: 28, y1: 18.6, count: 2 },
    { x0: 0.6, y0: 19.3, x1: 55.4, y1: 19.3, count: 3 },
    { x0: 0.6, y0: 22.3, x1: 55.4, y1: 22.3, count: 3 },
    { x0: 0.6, y0: 32.2, x1: 55.4, y1: 32.2, count: 6 },
    { x0: 0.6, y0: 33.6, x1: 55.4, y1: 33.6, count: 5 },
    { x0: 0.6, y0: 40.4, x1: 40, y1: 40.4, count: 3 },
    { x0: 22.5, y0: 35, x1: 22.5, y1: 39.6, count: 1 },
    { x0: 44, y0: 35.2, x1: 55, y1: 35.2, count: 2 },
  ],
  traffic: [
    { y: 20.5, dir: 1, x0: 0, x1: LK.W, count: 3 },
    { y: 21.5, dir: -1, x0: 0, x1: LK.W, count: 3 },
    { y: 43.9, dir: -1, x0: 0, x1: LK.W, count: 1 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點廟埕的石桌、古厝茶坊的八仙桌或老街亭仔腳的長板凳坐下專注 · 天后宮門口按 E 求籤 · 廟口買炸蝦猴，老街買麵線糊、鳳眼糕，瑤林街吃蚵仔煎 · 鑽進摸乳巷、九曲巷 · 點地標看介紹 · 鹿港站搭車回台北或去別的城市',
    'en-US': 'WASD / arrows to move · click a stone table, a teahouse table or an arcade bench to focus · press E at Tianhou Temple’s door to draw a fortune · fried mud shrimp at the temple, vermicelli soup and phoenix-eye cakes on the old street, oyster omelettes on Yaolin St. · squeeze through Moru Lane and Nine-Turn Lane · click landmarks for info · Lukang station to travel on',
  },
  hintTouch: {
    'zh-TW': '點石桌、八仙桌或長板凳坐下專注 · 天后宮門口求籤 · 走到店家買東西 · 點地標看介紹 · 鹿港站',
    'en-US': 'Tap a table or bench to focus · draw a fortune at the temple · visit the shops · tap landmarks · Lukang station',
  },
};
