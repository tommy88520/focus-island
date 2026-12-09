// 三峽 · 祖師廟與老街的美術：北邊遠景是鳶山（山頂凸出來的鳶山岩）和丘陵；
// 西邊由南往北流的三峽溪（會流、河邊有白鷺鷥走來走去、偶爾飛一圈），紅色的長福橋跨過溪（橋下三個拱、橋中間一座綠瓦涼亭）；
// 清水祖師廟（三川殿五開間、一層層翹起來的燕尾脊、青斗石的龍柱和花鳥柱、銅雕的牆堵、「長福巖」匾、屋簷下的燈籠），
// 廟埕上有天公爐（香煙一直飄）、金爐、燈籠柱、石椅、李梅樹的解說牌；廟東邊是藍染工坊（竹竿上的藍染布隨風飄、染缸、工作桌）；
// 廟埕往南是三峽老街：紅磚巴洛克立面（山牆、店號、拱窗），一樓是拱廊（亭仔腳），拱廊下掛紅燈籠、擺長凳；
// 老街前面是紅磚街道和老街燈，再往南是小廣場（大榕樹）、客運站（每隔一陣子一台客運進站）和馬路。最後組成 CityScene 用的 SANXIA。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { ARCADE_DEPTH, ARCADE_SEAT_X, ARCADE_SEAT_Y, DYE_SEAT_X, DYE_SEAT_Y, PLAZA_SEAT_X, PLAZA_SEAT_Y, RIVER_SEAT_X, RIVER_SEAT_Y, ROW_SHOPS, SANXIA_SEATS, SANXIA_SHOPS, SX } from './sanxia';
import type { SanxiaShopKind } from './sanxia';
import { layerSize, px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit } from './cityArt';

const W = SX.W * T;
const H = SX.H * T;
const RIVER = '#5fa7a0';
const RIVER_DEEP = '#3f8586';
const RIVER_SHALLOW = '#86bfb2';
const PAVE = '#cfc7b7';
const PAVE_JOINT = '#b8af9d';
const GRANITE = '#bdb7ab';
const GRANITE_DARK = '#9c968a';
const QINGDOU = '#6c7a76';
const QINGDOU_LIGHT = '#93a29d';
const QINGDOU_DARK = '#4c5855';
const BRONZE = '#8a5f2a';
const BRONZE_LIGHT = '#d2a050';
const BRONZE_DARK = '#5a3a18';
const GOLD = '#e2b84a';
const TILE = '#b9532f';
const TILE_DARK = '#86321f';
const BRICK = '#b0513a';
const BRICK_DARK = '#8a3a28';
const BRICK_LIGHT = '#c86a50';
const STUCCO = '#eadfca';
const STUCCO_SHADE = '#c9bba2';
const RED = '#c8352a';
const RED_DARK = '#8e2219';
const INDIGO = '#22427e';
const INDIGO_DARK = '#152c58';
const INDIGO_LIGHT = '#4a6fae';

// ── 小工具 ──
function blob(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function slabs(c: CanvasRenderingContext2D, r: Rect, base: string, joint: string, rand: () => number, size = 12): void {
  px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += size * 0.75, row += 1) {
    px(c, joint, r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
    for (let x = r.x0 * T + (row % 2) * (size / 2); x < r.x1 * T; x += size) {
      const hh = Math.min(Math.round(size * 0.75), Math.round(r.y1 * T - y));
      const ww = Math.min(size - 1, Math.round(r.x1 * T - x) - 1);
      px(c, joint, Math.round(x), Math.round(y), 1, hh);
      if (rand() < 0.25 && ww > 0) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.08)', Math.round(x) + 1, Math.round(y) + 1, ww, hh - 1);
    }
  }
}

// 老街的紅磚路面（磚比 cityArt 的大一點、顏色暗一點，中間一條灰色的石板）
function streetBricks(c: CanvasRenderingContext2D, r: Rect, rand: () => number): void {
  px(c, '#a85a44', r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += 5, row += 1) {
    px(c, '#8c4634', r.x0 * T, Math.round(y) + 4, (r.x1 - r.x0) * T, 1);
    for (let x = r.x0 * T + (row % 2) * 5; x < r.x1 * T; x += 10) {
      px(c, '#8c4634', Math.round(x), Math.round(y), 1, 4);
      if (rand() < 0.3) px(c, rand() < 0.5 ? '#b8664e' : '#9a4e3a', Math.round(x) + 1, Math.round(y), 9, 4);
    }
  }
}

function grass(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, '#76a456', x0, y0, x1 - x0, y1 - y0);
  const n = Math.floor(((x1 - x0) * (y1 - y0)) / 30);
  for (let i = 0; i < n; i += 1) px(c, ['#6a984c', '#82b062', '#5e8c44', '#8dba6a'][Math.floor(rand() * 4)] ?? '#6a984c', Math.floor(x0 + rand() * (x1 - x0)), Math.floor(y0 + rand() * (y1 - y0)), 2, 2);
}

function asphalt(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, '#565a61', x0, y0, x1 - x0, y1 - y0);
  const dots = Math.floor(((x1 - x0) * (y1 - y0)) / 60);
  for (let i = 0; i < dots; i += 1) px(c, rand() < 0.5 ? '#4c5057' : '#62666e', Math.floor(x0 + rand() * (x1 - x0)), Math.floor(y0 + rand() * (y1 - y0)), 2, 1);
}

// ── 地面（畫一次）──
function hillPath(c: CanvasRenderingContext2D, x0: number, x1: number, base: number, f: (x: number) => number): void {
  c.beginPath();
  c.moveTo(x0, base);
  for (let x = x0; x <= x1; x += 4) c.lineTo(x, f(x));
  c.lineTo(x1, base);
  c.closePath();
}
const farRidge = (x: number) => 2.9 * T - 18 * (0.55 + 0.45 * Math.sin(x * 0.012 + 0.7) * Math.cos(x * 0.027 + 1.3)) - Math.abs(Math.sin(x * 0.045)) * 5;
// 鳶山：西北邊一座圓圓的山，山頂凸出一塊像老鷹頭的岩石
const YUAN_X = 9.5 * T;
const yuanshan = (x: number) => {
  const d = (x - YUAN_X) / (11 * T);
  return 4.9 * T - Math.max(0, 1 - d * d) * 3.4 * T - Math.sin(x * 0.09) * 1.5;
};
const nearHill = (x: number) => 5.6 * T - 10 * (0.6 + 0.4 * Math.sin(x * 0.019 + 2.2)) - Math.abs(Math.sin(x * 0.06 + 1)) * 4;

function paintSky(c: CanvasRenderingContext2D, rand: () => number): void {
  // 跟地圖外面的天空同一條漸層（接得起來）
  const sky = c.createLinearGradient(0, -26 * T, 0, 6 * T);
  sky.addColorStop(0, '#6aaee0');
  sky.addColorStop(1, '#dceff6');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 7.4 * T);
  // 雲
  for (const [cx, cy, s] of [[24, 0.9, 1.1], [44, 0.6, 0.9], [52, 1.6, 0.7]] as const) {
    for (let k = 0; k < 5; k += 1) blob(c, cx * T + (k - 2) * 9 * s, cy * T + Math.abs(k - 2) * 2, 10 * s, 5 * s, 'rgba(255,255,255,0.85)');
  }
  // 遠山（淡藍）
  c.fillStyle = '#aebfcc';
  hillPath(c, 0, W, 7 * T, farRidge);
  c.fill();
  // 鳶山（深綠，一團團樹）
  c.fillStyle = '#4f7a4a';
  hillPath(c, 0, 22 * T, 7 * T, yuanshan);
  c.fill();
  for (let i = 0; i < 140; i += 1) {
    const x = rand() * 21 * T;
    const top = yuanshan(x);
    const y = top + 3 + rand() * (6.4 * T - top);
    blob(c, x, y, 3 + rand() * 4, 2 + rand() * 2, ['#3f6a3c', '#5a8a50', '#46733f', '#679a5a'][Math.floor(rand() * 4)] ?? '#3f6a3c');
  }
  // 鳶山岩：山頂的大岩石（往西凸出來，像老鷹的頭和嘴）
  const rx = YUAN_X - 6;
  const ry = yuanshan(YUAN_X) + 4;
  c.fillStyle = '#9a958a';
  c.beginPath();
  c.moveTo(rx - 4, ry + 6);
  c.lineTo(rx - 6, ry - 6);
  c.lineTo(rx - 2, ry - 13);
  c.lineTo(rx + 8, ry - 15);
  c.lineTo(rx + 13, ry - 9);
  c.lineTo(rx + 14, ry + 6);
  c.closePath();
  c.fill();
  c.fillStyle = '#7d786e';
  c.beginPath();
  c.moveTo(rx - 6, ry - 6);
  c.lineTo(rx - 15, ry - 4);
  c.lineTo(rx - 9, ry - 1);
  c.lineTo(rx - 4, ry + 1);
  c.closePath();
  c.fill();
  px(c, '#c4bfb2', rx - 1, ry - 12, 9, 2);
  px(c, '#2a2a28', rx + 1, ry - 9, 2, 2);
  // 山頂的小涼亭
  px(c, '#c8352a', rx + 22, ry - 8, 1, 6);
  px(c, '#c8352a', rx + 30, ry - 8, 1, 6);
  px(c, '#3f7a5a', rx + 20, ry - 11, 13, 3);
  // 近的丘陵（從鳶山後面一路往東）
  c.fillStyle = '#5f8d52';
  hillPath(c, 18 * T, W, 7.4 * T, nearHill);
  c.fill();
  for (let i = 0; i < 200; i += 1) {
    const x = 18 * T + rand() * (W - 18 * T);
    const top = nearHill(x);
    blob(c, x, top + 2 + rand() * (6.6 * T - top), 3 + rand() * 4, 2 + rand() * 2, ['#4c7a44', '#6a9a5a', '#55864a'][Math.floor(rand() * 3)] ?? '#4c7a44');
  }
  // 山腳的一排遠處房子（東邊）
  for (let x = 41 * T; x < W; x += 10 + Math.floor(rand() * 8)) {
    const h = 6 + Math.floor(rand() * 6);
    px(c, rand() < 0.5 ? '#d9d2c4' : '#c9c1b2', x, 6.4 * T - h, 9, h);
    px(c, '#9a5040', x - 1, 6.4 * T - h - 2, 11, 2);
  }
}

function paintRiver(c: CanvasRenderingContext2D, rand: () => number): void {
  const r = SX.river;
  const x0 = r.x0 * T;
  const x1 = r.x1 * T;
  const y0 = r.top * T;
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, RIVER_SHALLOW);
  g.addColorStop(0.25, RIVER);
  g.addColorStop(0.6, RIVER_DEEP);
  g.addColorStop(0.9, RIVER);
  g.addColorStop(1, '#73b2a8');
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, H - y0);
  for (let i = 0; i < 380; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,70,70,0.14)', Math.floor(x0 + rand() * (x1 - x0)), Math.floor(y0 + rand() * (H - y0)), 1, 3 + Math.floor(rand() * 6));
  // 西岸的淺灘：卵石（白鷺鷥站的地方）
  for (let i = 0; i < 260; i += 1) {
    const y = y0 + rand() * (H - y0);
    const x = x0 + Math.pow(rand(), 2) * 30;
    blob(c, x, y, 1.5 + rand() * 2, 1 + rand(), ['#c9c3b4', '#a9a394', '#d8d2c4', '#8f8a7e'][Math.floor(rand() * 4)] ?? '#c9c3b4');
  }
  // 溪裡的大石頭
  for (const [x, y, rr] of [[6.2, 8.4, 5], [9.8, 12.6, 4], [7.4, 27.6, 4], [9.6, 35.2, 6], [6, 40.6, 4], [8.6, 16.8, 3]] as const) {
    blob(c, x * T + 1, y * T + 2, rr * 1.3, rr * 0.6, 'rgba(0,0,0,0.18)');
    blob(c, x * T, y * T, rr * 1.3, rr * 0.8, '#9e998d');
    blob(c, x * T - 1, y * T - 1, rr * 0.9, rr * 0.45, '#c2bdb1');
  }
  // 西岸邊的草叢、東岸的石砌護岸
  for (let y = y0; y < H; y += 3) {
    if (rand() < 0.6) blob(c, x0 + 1 + rand() * 3, y, 2 + rand() * 2, 2, rand() < 0.5 ? '#5f8f50' : '#4f7f42');
  }
  px(c, '#8f8a7e', x1 - 3, y0, 3, H - y0);
  for (let y = y0; y < H; y += 6) px(c, '#76716a', x1 - 3, y, 3, 1);
  px(c, 'rgba(0,0,0,0.2)', x1 - 6, y0, 3, H - y0);
}

function paintWestBank(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = SX.hillLine * T - 8;
  grass(c, 0, y0, SX.river.x0 * T, H, rand);
  // 河濱步道（壓實的碎石路，邊上一條磚邊）
  const p = SX.westPath;
  px(c, '#cdbf9e', p.x0 * T, y0, (p.x1 - p.x0) * T, H - y0);
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#b9aa8a' : '#ddd0b4', Math.floor(p.x0 * T + rand() * (p.x1 - p.x0) * T), Math.floor(y0 + rand() * (H - y0)), 2, 1);
  px(c, '#a8907a', p.x0 * T - 1, y0, 1, H - y0);
  px(c, '#a8907a', p.x1 * T, y0, 1, H - y0);
  // 長福橋的西頭：一條小路往西接出去
  px(c, '#cdbf9e', 0, SX.bridge.y0 * T, p.x0 * T, (SX.bridge.y1 - SX.bridge.y0) * T);
}

function paintEastGround(c: CanvasRenderingContext2D, rand: () => number): void {
  const pr = SX.promenade;
  const hl = SX.hillLine;
  // 河岸步道（從北到南）
  slabs(c, { x0: pr.x0, y0: hl - 0.5, x1: pr.x1, y1: SX.H }, PAVE, PAVE_JOINT, rand, 12);
  // 廟後面、廟的西北角
  slabs(c, { x0: pr.x1, y0: hl - 0.5, x1: SX.temple.x1, y1: SX.temple.line }, GRANITE, GRANITE_DARK, rand, 14);
  // 廟東邊的花園
  grass(c, SX.temple.x1 * T, (hl - 0.5) * T, SX.dye.x0 * T, SX.dye.line * T, rand);
  grass(c, SX.dye.x0 * T, (hl - 0.5) * T, W, SX.dye.line * T, rand);
  // 廟埕（大塊花崗石，正中間一條往大門的石板路）
  const pl = SX.plaza;
  slabs(c, { x0: pl.x0, y0: pl.y0, x1: SX.W, y1: pl.y1 + 0.4 }, GRANITE, GRANITE_DARK, rand, 16);
  slabs(c, { x0: SX.temple.x1, y0: SX.dye.line, x1: SX.dye.x0 - 1.4, y1: pl.y0 }, GRANITE, GRANITE_DARK, rand, 16);
  const dx = SX.temple.door;
  px(c, '#d2ccc0', (dx - 1.6) * T, pl.y0 * T, 3.2 * T, (pl.y1 - pl.y0) * T);
  for (let y = pl.y0 * T; y < pl.y1 * T; y += 10) px(c, '#b0aa9e', (dx - 1.6) * T, y, 3.2 * T, 1);
  px(c, '#a8a296', (dx - 1.6) * T, pl.y0 * T, 1, (pl.y1 - pl.y0) * T);
  px(c, '#a8a296', (dx + 1.6) * T - 1, pl.y0 * T, 1, (pl.y1 - pl.y0) * T);
  // 廟前的台基陰影
  px(c, 'rgba(0,0,0,0.15)', SX.temple.x0 * T, pl.y0 * T, (SX.temple.x1 - SX.temple.x0) * T, 4);
  // 藍染工坊的院子（紅色的尺磚）
  const dy = SX.dye;
  const yx0 = dy.x0 - 1.4;
  px(c, '#b8664e', yx0 * T, dy.line * T, W - yx0 * T, (dy.yardY1 - dy.line) * T);
  for (let y = dy.line * T; y < dy.yardY1 * T; y += 8) px(c, '#9a4e3a', yx0 * T, y, W - yx0 * T, 1);
  for (let y = dy.line * T, row = 0; y < dy.yardY1 * T; y += 8, row += 1) for (let x = yx0 * T + (row % 2) * 4; x < W; x += 8) px(c, '#9a4e3a', x, y, 1, Math.min(8, dy.yardY1 * T - y));
  for (let i = 0; i < 80; i += 1) px(c, 'rgba(40,60,120,0.18)', Math.floor(yx0 * T + rand() * (W - yx0 * T)), Math.floor(dy.line * T + 20 + rand() * 50), 3, 2);
  // 院子跟廟埕之間的一排矮花台（中間留路）
  // 老街：拱廊的地板（花磚）、紅磚街道
  const st = SX.street;
  const ay = (st.line - ARCADE_DEPTH) * T;
  px(c, '#d8c8a8', st.rowX0 * T, ay, (st.rowX1 - st.rowX0) * T, ARCADE_DEPTH * T);
  for (let x = st.rowX0 * T; x < st.rowX1 * T; x += 8) for (let y = ay; y < st.line * T; y += 8) px(c, (x / 8 + y / 8) % 2 ? '#c9b490' : '#e2d4b6', x + 1, Math.round(y) + 1, 6, 6);
  streetBricks(c, { x0: pr.x1, y0: st.line, x1: SX.W, y1: st.y1 }, rand);
  // 老街東西兩頭往廟埕的路
  slabs(c, { x0: pr.x1, y0: SX.plaza.y1, x1: st.rowX0, y1: st.line }, PAVE, PAVE_JOINT, rand, 12);
  slabs(c, { x0: st.rowX1, y0: SX.plaza.y1, x1: SX.W, y1: st.line }, PAVE, PAVE_JOINT, rand, 12);
  // 小廣場、人行道、馬路
  const sq = SX.square;
  slabs(c, { x0: pr.x1, y0: sq.y0, x1: SX.W, y1: sq.y1 }, '#cdc6b6', '#b5ad9b', rand, 14);
  px(c, '#e2ddd2', pr.x1 * T, sq.y0 * T, W - pr.x1 * T, 2);
  const sw = SX.sidewalk;
  slabs(c, { x0: pr.x1, y0: sw.y0, x1: SX.W, y1: sw.y1 }, '#bdb6a8', '#a59e90', rand, 8);
  const rd = SX.road;
  asphalt(c, pr.x1 * T, rd.y0 * T, W, rd.y1 * T, rand);
  px(c, '#e2ddd2', pr.x1 * T, rd.y0 * T - 2, W - pr.x1 * T, 2);
  px(c, '#e2ddd2', pr.x1 * T, rd.y1 * T, W - pr.x1 * T, 2);
  const mid = ((rd.y0 + rd.y1) / 2) * T;
  px(c, '#e0b432', pr.x1 * T, mid - 1, W - pr.x1 * T, 1);
  px(c, '#e0b432', pr.x1 * T, mid + 1, W - pr.x1 * T, 1);
  // 公車停靠區（黃色的框、「公車」字）
  const bx = SX.busStop.x;
  for (let x = (bx - 3.4) * T; x < (bx + 3.4) * T; x += 8) px(c, '#e0b432', x, rd.y0 * T + 2, 4, 1);
  px(c, '#e0b432', (bx - 3.4) * T, rd.y0 * T + 2, 1, mid - rd.y0 * T - 4);
  px(c, '#e0b432', (bx + 3.4) * T, rd.y0 * T + 2, 1, mid - rd.y0 * T - 4);
  text(c, '公 車', bx * T, rd.y0 * T + 14, 'rgba(240,200,60,0.85)', `900 9px ${FONT_TC}`);
  slabs(c, { x0: pr.x1, y0: rd.y1, x1: SX.W, y1: SX.H }, '#bdb6a8', '#a59e90', rand, 8);
  // 馬路一路往西：水泥橋跨過三峽溪、穿過西岸的河濱步道
  asphalt(c, 0, rd.y0 * T, pr.x1 * T, rd.y1 * T, rand);
  px(c, '#e0b432', 0, mid - 1, pr.x1 * T, 1);
  px(c, '#e0b432', 0, mid + 1, pr.x1 * T, 1);
  const rv0 = SX.river.x0 * T;
  const rv1 = SX.river.x1 * T;
  // 橋的護欄（水泥）、南邊橋面板的側面、水面上的影子
  px(c, '#d6d1c4', rv0 - 6, rd.y0 * T - 3, rv1 - rv0 + 12, 3);
  px(c, '#a8a296', rv0 - 6, rd.y0 * T - 1, rv1 - rv0 + 12, 1);
  px(c, '#d6d1c4', rv0 - 6, rd.y1 * T, rv1 - rv0 + 12, 3);
  px(c, '#9e998d', rv0, rd.y1 * T + 3, rv1 - rv0, 5);
  px(c, 'rgba(10,40,45,0.35)', rv0, rd.y1 * T + 8, rv1 - rv0, 6);
  // 斑馬線（河濱步道、河岸步道過馬路）
  for (const [a, b] of [[SX.westPath.x0, SX.westPath.x1], [pr.x0, pr.x1]] as const) {
    for (let x = a * T + 2; x < b * T - 3; x += 7) px(c, 'rgba(240,240,240,0.85)', x, rd.y0 * T + 3, 4, (rd.y1 - rd.y0) * T - 6);
  }
  // 東岸護岸上的石欄杆（俯看：一條石條、一根根柱頭；長福橋那段斷開）
  const rx = SX.river.x1 * T;
  for (let y = (hl - 0.4) * T; y < H; y += 2) {
    if (y > SX.bridge.y0 * T - 2 && y < SX.bridge.y1 * T + 2) continue;
    if (y > SX.road.y0 * T - 2 && y < SX.road.y1 * T + 2) continue;
    px(c, '#ddd6c8', rx, y, 3, 2);
  }
  for (let y = (hl - 0.4) * T; y < H; y += 14) {
    if (y > SX.bridge.y0 * T - 6 && y < SX.bridge.y1 * T + 4) continue;
    if (y > SX.road.y0 * T - 6 && y < SX.road.y1 * T + 4) continue;
    px(c, '#bfb8aa', rx - 1, y, 5, 5);
    px(c, '#eee8dc', rx - 1, y, 5, 1);
  }
}

// 長福橋（地面這層）：橋面、南側立面的三個拱、水裡的倒影；欄杆、涼亭是 props
function paintBridge(c: CanvasRenderingContext2D, rand: () => number): void {
  const b = SX.bridge;
  const x0 = b.x0 * T;
  const x1 = b.x1 * T;
  const y0 = b.y0 * T;
  const y1 = b.y1 * T;
  const water = 23 * T;
  // 北邊水面上的橋影
  px(c, 'rgba(10,40,45,0.25)', SX.river.x0 * T, y0 - 3, (SX.river.x1 - SX.river.x0) * T, 3);
  // 橋面：淺色石板、中間一條紅磚
  slabs(c, { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }, '#d9cfc0', '#bfb4a2', rand, 10);
  px(c, '#b8664e', x0, (y0 + y1) / 2 - 3, x1 - x0, 6);
  for (let x = x0; x < x1; x += 6) px(c, '#9a4e3a', x, (y0 + y1) / 2 - 3, 1, 6);
  // 南側立面：橋面板的紅邊、拱、橋墩
  px(c, RED, x0, y1, x1 - x0, 5);
  px(c, '#f0e6d2', x0, y1, x1 - x0, 1);
  px(c, RED_DARK, x0, y1 + 4, x1 - x0, 1);
  const rx0 = SX.river.x0 * T;
  const rx1 = SX.river.x1 * T;
  const arches = 3;
  const span = (rx1 - rx0) / arches;
  c.fillStyle = RED;
  c.fillRect(rx0 - 4, y1 + 5, rx1 - rx0 + 8, water - y1 - 5);
  for (let k = 0; k < arches; k += 1) {
    const ax0 = rx0 + k * span + 3;
    const ax1 = rx0 + (k + 1) * span - 3;
    const cx = (ax0 + ax1) / 2;
    // 拱洞：看得到橋下暗暗的水
    const g = c.createLinearGradient(0, y1 + 8, 0, water);
    g.addColorStop(0, '#173a3c');
    g.addColorStop(1, '#2f6a68');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ax0, water);
    c.lineTo(ax0, water - 6);
    c.ellipse(cx, water - 6, (ax1 - ax0) / 2, water - 6 - (y1 + 11), 0, Math.PI, 0);
    c.lineTo(ax1, water);
    c.closePath();
    c.fill();
    // 拱圈（白邊）
    c.strokeStyle = '#f0e6d2';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cx, water - 6, (ax1 - ax0) / 2 + 1, water - 6 - (y1 + 10), 0, Math.PI, 0);
    c.stroke();
    // 拱頂的小石
    px(c, '#f0e6d2', Math.round(cx) - 2, y1 + 7, 4, 4);
  }
  // 橋墩（灰色石頭，泡在水裡）
  for (let k = 0; k <= arches; k += 1) {
    const x = Math.round(rx0 + k * span);
    px(c, '#9e998d', x - 4, water - 8, 8, 9);
    px(c, '#c2bdb1', x - 4, water - 8, 8, 1);
    px(c, 'rgba(255,255,255,0.5)', x - 6, water + 1, 12, 1);
  }
  // 水裡的倒影（紅色、淡淡的、往下壓扁）
  c.save();
  c.globalAlpha = 0.22;
  for (let y = 0; y < 22; y += 2) px(c, RED, rx0, water + 2 + y, rx1 - rx0, 1);
  c.restore();
  // 兩岸的橋頭（石砌）
  px(c, '#a8a296', x0, y1 + 5, rx0 - x0 - 4, 10);
  px(c, '#a8a296', rx1 + 4, y1 + 5, x1 - rx1 - 4, 10);
  for (let x = x0; x < rx0 - 4; x += 6) px(c, '#8f897c', x, y1 + 9, 1, 6);
  for (let x = rx1 + 4; x < x1; x += 6) px(c, '#8f897c', x, y1 + 9, 1, 6);
}

export function paintSanxiaGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1769);
  paintSky(c, rand);
  paintWestBank(c, rand);
  paintRiver(c, rand);
  paintEastGround(c, rand);
  paintBridge(c, rand);
  // 山腳的樹林線（溪從這裡流出地圖、流進樹林）
  for (let x = 0; x < W; x += 3) {
    const y = SX.hillLine * T - 12 + Math.sin(x * 0.2) * 2;
    blob(c, x + rand() * 3, y + rand() * 3, 4 + rand() * 4, 3 + rand() * 2, ['#3f6e3e', '#557f48', '#4a7642'][Math.floor(rand() * 3)] ?? '#3f6e3e');
  }
  px(c, 'rgba(0,0,0,0.12)', 0, SX.hillLine * T - 6, W, 3);
}

// ── 會動的燈（客運）每一幀先清掉 ──
const lights: CityDef['lights'] = [];
let staticLights = 0;

// ── 地圖外面接著畫（不然會露出底色）：左右兩邊把天空、山、河濱、廟埕、老街、馬路接著延伸出去，下面是溪、人行道和一排街屋的屋頂 ──
const OUT_M = 26 * T;
function drawOutside(c: CanvasRenderingContext2D, d: DrawCtx): void {
  lights.length = staticLights;
  const rand = seeded(1947);
  const far = 3000;
  const M = OUT_M;
  const hl = SX.hillLine * T;
  // 天空
  const sky = c.createLinearGradient(0, -M, 0, 6 * T);
  sky.addColorStop(0, '#6aaee0');
  sky.addColorStop(1, '#dceff6');
  c.fillStyle = sky;
  c.fillRect(-far, -far, W + far * 2, far);
  c.fillRect(-far, 0, far, hl);
  c.fillRect(W, 0, far, hl);
  // 兩邊的山
  c.fillStyle = '#aebfcc';
  hillPath(c, -M, 0, hl, farRidge);
  c.fill();
  hillPath(c, W, W + M, hl, farRidge);
  c.fill();
  c.fillStyle = '#4f7a4a';
  hillPath(c, -M, 0, hl, (x) => 4.05 * T - 10 * (0.5 + 0.5 * Math.sin(x * 0.02)) + Math.min(0, x) * 0.02);
  c.fill();
  c.fillStyle = '#5f8d52';
  hillPath(c, W, W + M, hl, nearHill);
  c.fill();
  for (let x = -M; x < W + M; x += 3) {
    if (x >= 0 && x < W) continue;
    blob(c, x, hl - 10 + rand() * 3, 4 + rand() * 4, 3 + rand() * 2, ['#3f6e3e', '#557f48', '#4a7642'][Math.floor(rand() * 3)] ?? '#3f6e3e');
  }
  // ── 西邊：河濱的草地、步道、竹林、遠一點的街屋屋頂 ──
  grass(c, -M, hl - 4, 0, H + M, rand);
  px(c, '#cdbf9e', -M, SX.bridge.y0 * T, M, (SX.bridge.y1 - SX.bridge.y0) * T);
  px(c, '#565a61', -M, SX.road.y0 * T, M, (SX.road.y1 - SX.road.y0) * T);
  px(c, '#e0b432', -M, ((SX.road.y0 + SX.road.y1) / 2) * T - 1, M, 1);
  px(c, '#e0b432', -M, ((SX.road.y0 + SX.road.y1) / 2) * T + 1, M, 1);
  for (let k = 0; k < 7; k += 1) drawBamboo(c, (-M + 20 + rand() * (M - 30)) / T, 9 + k * 4.2 + rand() * 1.2, d, k);
  for (let k = 0; k < 8; k += 1) drawTree(c, (-M + 10 + rand() * (M - 20)) / T, 10 + rand() * 32, k);
  // ── 東邊：花園、廟埕、老街的街屋、街道、廣場、馬路 ──
  grass(c, W, hl - 4, W + M, SX.dye.yardY1 * T, rand);
  c.fillStyle = GRANITE;
  c.fillRect(W, SX.dye.yardY1 * T, M, (SX.plaza.y1 + 0.4 - SX.dye.yardY1) * T);
  c.fillStyle = GRANITE_DARK;
  for (let y = SX.dye.yardY1 * T; y < (SX.plaza.y1 + 0.4) * T; y += 12) c.fillRect(W, y, M, 1);
  for (let k = 0; k < 6; k += 1) drawTree(c, (W + 20 + k * 60 + rand() * 20) / T, 9.6 + rand() * 1.2, k + 2);
  c.fillStyle = PAVE;
  c.fillRect(W, (SX.plaza.y1 + 0.4) * T, M, (SX.street.line - SX.plaza.y1 - 0.4) * T);
  c.fillStyle = '#a85a44';
  c.fillRect(W, SX.street.line * T, M, (SX.street.y1 - SX.street.line) * T);
  c.fillStyle = '#8c4634';
  for (let y = SX.street.line * T; y < SX.street.y1 * T; y += 5) c.fillRect(W, y + 4, M, 1);
  c.fillStyle = '#cdc6b6';
  c.fillRect(W, SX.square.y0 * T, M, (SX.sidewalk.y1 - SX.square.y0) * T);
  c.fillStyle = '#565a61';
  c.fillRect(W, SX.road.y0 * T, M, (SX.road.y1 - SX.road.y0) * T);
  c.fillStyle = '#e0b432';
  c.fillRect(W, ((SX.road.y0 + SX.road.y1) / 2) * T - 1, M, 1);
  c.fillRect(W, ((SX.road.y0 + SX.road.y1) / 2) * T + 1, M, 1);
  c.fillStyle = '#bdb6a8';
  c.fillRect(W, SX.road.y1 * T, M, H + M - SX.road.y1 * T);
  // 東邊再一排老街街屋（跟地圖裡同一種立面）
  OUTSIDE_EAST.forEach((s) => drawShopMain(c, s, d));
  OUTSIDE_EAST.forEach((s) => drawShopColumns(c, s));
  // ── 南邊：溪接著往南、西岸草地、人行道、一排街屋的屋頂 ──
  const rx0 = SX.river.x0 * T;
  const rx1 = SX.river.x1 * T;
  const g = c.createLinearGradient(rx0, 0, rx1, 0);
  g.addColorStop(0, RIVER_SHALLOW);
  g.addColorStop(0.25, RIVER);
  g.addColorStop(0.6, RIVER_DEEP);
  g.addColorStop(0.9, RIVER);
  g.addColorStop(1, '#73b2a8');
  c.fillStyle = g;
  c.fillRect(rx0, H, rx1 - rx0, M);
  grass(c, 0, H, rx0, H + M, rand);
  c.fillStyle = PAVE;
  c.fillRect(rx1, H, SX.promenade.x1 * T - rx1, M);
  c.fillStyle = '#bdb6a8';
  c.fillRect(SX.promenade.x1 * T, H, W - SX.promenade.x1 * T, 2 * T);
  // 一排街屋的屋頂（紅瓦、女兒牆）
  for (let x = SX.promenade.x1 * T + 4, k = 0; x < W + M; k += 1) {
    const w = 60 + Math.floor(rand() * 40);
    const top = H + 2 * T;
    px(c, k % 2 ? '#a85a44' : '#9a4e3a', x, top, w - 2, M);
    for (let y = top + 4; y < top + M; y += 5) px(c, 'rgba(0,0,0,0.12)', x, y, w - 2, 1);
    px(c, STUCCO_SHADE, x, top, w - 2, 4);
    px(c, 'rgba(0,0,0,0.2)', x + w - 4, top, 2, M);
    // 頂樓的水塔、盆栽
    if (rand() < 0.6) {
      px(c, '#c9ccd6', x + 10 + Math.floor(rand() * (w - 30)), top + 14, 10, 8);
    }
    x += w;
  }
  for (let k = 0; k < 4; k += 1) drawTree(c, (4 + rand() * 50) / T, SX.H + 2 + k * 3.4, k);
  // 再外面：慢慢收進深色
  const edge = (x0: number, y0: number, x1: number, y1: number, horizontal: boolean, toLow: boolean) => {
    const gg = horizontal ? c.createLinearGradient(toLow ? x0 : x1, 0, toLow ? x1 : x0, 0) : c.createLinearGradient(0, y0, 0, y1);
    gg.addColorStop(0, 'rgba(47,60,52,0)');
    gg.addColorStop(1, 'rgba(47,60,52,1)');
    c.fillStyle = gg;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  };
  edge(-M, hl, -M + 6 * T, H + M, true, false);
  edge(W + M - 6 * T, hl, W + M, H + M, true, true);
  edge(-M, H + M - 6 * T, W + M, H + M, false, true);
  c.fillStyle = '#2f3c34';
  c.fillRect(-far, H + M, W + far * 2, far);
  c.fillRect(-far, hl, far - M, H + M - hl);
  c.fillRect(W + M, hl, far - M, H + M - hl);
  if (d.night) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#5f6a9c';
    c.beginPath();
    c.rect(-far, -far, W + far * 2, H + far * 2);
    c.rect(0, 0, W, H);
    c.fill('evenodd');
    c.restore();
    // 外面街屋的燈籠
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const s of OUTSIDE_EAST) for (const [lx, ly] of shopLanternPts(s)) glow(c, lx, ly + 6, 26, '255, 170, 90', 0.45);
    c.restore();
  }
}

// 溪在流（往北流：水面一條條亮線往上跑）；橋墩、石頭旁有白色水花
function drawWater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  const x0 = SX.river.x0 * T;
  const x1 = SX.river.x1 * T;
  const y0 = SX.river.top * T + 10;
  const span = H - y0;
  for (let i = 0; i < 60; i += 1) {
    const x = x0 + 6 + (((i * 37) % 97) / 97) * (x1 - x0 - 12);
    const y = y0 + ((((i * 131 - s * (10 + (i % 5) * 3)) % span) + span) % span);
    if (y > SX.bridge.y0 * T - 4 && y < 23.4 * T) continue;
    if (y > SX.road.y0 * T - 8 && y < SX.road.y1 * T + 8) continue;
    px(c, `rgba(240,255,252,${0.22 + 0.18 * Math.sin(s * 1.6 + i)})`, Math.round(x), Math.round(y), 1, 4 + (i % 4) * 2);
  }
  for (const [x, y] of [[6.2, 8.4], [9.8, 12.6], [7.4, 27.6], [9.6, 35.2], [6, 40.6]] as const) {
    for (let k = 0; k < 3; k += 1) {
      const t = (s * 0.8 + k / 3) % 1;
      px(c, `rgba(255,255,255,${0.55 * (1 - t)})`, Math.round(x * T - 4 + k * 3), Math.round(y * T - 6 - t * 8), 2, 1);
    }
  }
  const rx0 = SX.river.x0 * T;
  const span3 = (x1 - rx0) / 3;
  for (let k = 1; k < 3; k += 1) {
    const x = rx0 + k * span3;
    const t = (s * 0.7 + k * 0.3) % 1;
    px(c, `rgba(255,255,255,${0.5 * (1 - t)})`, Math.round(x - 6 - t * 3), 23 * T + 2, Math.round(12 + t * 6), 1);
  }
}

// ── 屋頂共用：一片斜的瓦屋頂（正面看）、燕尾脊 ──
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

// 燕尾脊：從 (x0,y) 往外翹到 (tipX, tipY)，尾巴開叉（祖師廟的燕尾翹得特別高、特別尖）
function swallowTail(c: CanvasRenderingContext2D, x0: number, y: number, tipX: number, tipY: number, color: string, width = 3): void {
  const dir = tipX < x0 ? -1 : 1;
  const ctrlX = tipX + (x0 - tipX) * 0.1;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(40,30,25,0.55)';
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
  c.lineWidth = Math.max(1, width - 1);
  c.beginPath();
  c.moveTo(tipX, tipY);
  c.lineTo(tipX + dir * 2, tipY - 6);
  c.moveTo(tipX, tipY);
  c.lineTo(tipX + dir * 6, tipY - 3);
  c.stroke();
  c.lineCap = 'butt';
}

// 一條屋脊（灰色的脊身、白邊、上面一點點彩色的剪黏）＋兩端的燕尾
function ridge(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, rise: number, out: number, width: number, seed: number): void {
  px(c, '#6a6560', x0, y, x1 - x0, width + 1);
  px(c, '#d8d0c0', x0, y, x1 - x0, 1);
  for (let x = x0 + 4, k = seed; x < x1 - 4; x += 7, k += 1) px(c, ['#2bb673', '#f2c14e', '#e8503a', '#3a7be0'][k % 4] ?? '#2bb673', x, y + 2, 3, Math.max(1, width - 2));
  swallowTail(c, x0 + 1, y + 1, x0 - out, y - rise, '#6a6560', width);
  swallowTail(c, x1 - 1, y + 1, x1 + out, y - rise, '#6a6560', width);
  px(c, '#d8d0c0', x0 - 2, y - 1, 3, 1);
  px(c, '#d8d0c0', x1 - 1, y - 1, 3, 1);
}

// 門神（簡化）——x、y 是門板左上，w、h 是門板大小
function doorGod(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, flip: boolean, armor: string): void {
  px(c, '#2b2018', x, y, w, h);
  px(c, '#6a2a1a', x + 1, y + 1, w - 2, h - 2);
  const cx = x + Math.round(w / 2);
  px(c, '#f2c14e', cx + (flip ? -w / 2 + 2 : w / 2 - 4), y + 3, 2, h * 0.5);
  px(c, '#2a2a3a', cx - 3, y + 3, 6, 3);
  px(c, GOLD, cx - 1, y + 2, 2, 1);
  px(c, flip ? '#e8c8a0' : '#d24a3a', cx - 2, y + 6, 4, 4);
  px(c, '#1a1a1a', cx - 2, y + 9, 4, 2);
  px(c, armor, cx - 4, y + 11, 8, h - 17);
  px(c, GOLD, cx - 4, y + 15, 8, 1);
  px(c, '#e25a4a', cx - 3, y + 17, 6, 2);
  px(c, GOLD, cx - 4, y + h - 9, 8, 1);
  px(c, '#2a2a3a', cx - 4, y + h - 6, 3, 4);
  px(c, '#2a2a3a', cx + 1, y + h - 6, 3, 4);
  px(c, '#c9ccd6', flip ? cx - 6 : cx + 5, y + 5, 1, h - 10);
}

// 青斗石的龍柱：一條龍盤著柱子往上（前半圈亮、後半圈被柱子擋住），上面有龍頭、雲
function dragonColumn(c: CanvasRenderingContext2D, x: number, top: number, bottom: number, w: number, flip: boolean): void {
  px(c, 'rgba(0,0,0,0.25)', x + 2, top, w, bottom - top);
  px(c, QINGDOU, x, top, w, bottom - top);
  px(c, QINGDOU_LIGHT, x, top, 2, bottom - top);
  px(c, QINGDOU_DARK, x + w - 2, top, 2, bottom - top);
  // 雲紋（小小的凸點）
  for (let y = top + 4; y < bottom - 8; y += 5) px(c, QINGDOU_DARK, x + ((y * 7) % (w - 2)) + 1, y, 2, 1);
  // 盤龍：沿著柱子轉圈往上
  const turns = (bottom - top) / 22;
  for (let y = bottom - 10; y > top + 10; y -= 1) {
    const ph = ((bottom - y) / (bottom - top)) * turns * Math.PI * 2 * (flip ? -1 : 1);
    const front = Math.cos(ph) > 0;
    const dx = Math.sin(ph) * (w / 2 - 1);
    const bx = Math.round(x + w / 2 + dx - 2);
    px(c, front ? '#b5c2bd' : 'rgba(40,50,48,0.5)', bx, y, 4, 1);
    if (front && y % 4 === 0) px(c, '#e8efe9', bx + 1, y, 1, 1);
    if (front && y % 9 === 0) px(c, QINGDOU_DARK, bx + (flip ? -1 : 4), y, 2, 1);
  }
  // 龍頭（從柱子上面探出來）、龍鬚、龍珠
  const hx = flip ? x - 3 : x + w - 3;
  px(c, '#b5c2bd', hx, top + 6, 6, 5);
  px(c, '#e8efe9', hx + 1, top + 6, 3, 1);
  px(c, '#1f2624', hx + (flip ? 1 : 3), top + 7, 1, 1);
  px(c, '#e8efe9', hx + (flip ? -2 : 5), top + 10, 3, 1);
  // 柱珠（石座）、柱頭
  px(c, GRANITE, x - 2, bottom - 7, w + 4, 7);
  px(c, '#d4cfc4', x - 2, bottom - 7, w + 4, 1);
  px(c, GRANITE_DARK, x - 1, bottom - 4, w + 2, 1);
  px(c, GRANITE, x - 1, top - 3, w + 2, 3);
}

// 花鳥柱：方形石柱，刻著一格格的花草、鳥、人物（細細的浮雕）
function flowerColumn(c: CanvasRenderingContext2D, x: number, top: number, bottom: number, w: number, seed: number): void {
  px(c, 'rgba(0,0,0,0.25)', x + 2, top, w, bottom - top);
  px(c, '#8c9692', x, top, w, bottom - top);
  px(c, '#aab4b0', x, top, 1, bottom - top);
  px(c, QINGDOU_DARK, x + w - 1, top, 1, bottom - top);
  const rand = seeded(seed);
  for (let y = top + 3; y < bottom - 10; y += 9) {
    px(c, QINGDOU_DARK, x + 1, y, w - 2, 1);
    for (let k = 0; k < 4; k += 1) px(c, rand() < 0.5 ? '#c6d0cb' : '#5e6b67', x + 1 + Math.floor(rand() * (w - 3)), y + 2 + Math.floor(rand() * 5), 2, 1);
  }
  px(c, GRANITE, x - 2, bottom - 7, w + 4, 7);
  px(c, '#d4cfc4', x - 2, bottom - 7, w + 4, 1);
  px(c, GRANITE, x - 1, top - 3, w + 2, 3);
}

// 銅雕的牆堵：古銅色的板子，上面一個個凸起來的人物、花鳥（亮的地方是磨亮的銅）
function bronzePanel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number): void {
  px(c, BRONZE_DARK, x - 1, y - 1, w + 2, h + 2);
  px(c, BRONZE, x, y, w, h);
  px(c, 'rgba(255,220,150,0.25)', x, y, w, 1);
  const rand = seeded(seed);
  // 一個個人物（頭＋身體）、樹、雲
  for (let k = 0; k < Math.floor(w / 6); k += 1) {
    const fx = x + 2 + k * 6 + Math.floor(rand() * 2);
    const fy = y + 3 + Math.floor(rand() * Math.max(1, h - 12));
    px(c, BRONZE_LIGHT, fx, fy, 2, 2);
    px(c, '#b07a38', fx - 1, fy + 2, 4, 4);
    px(c, BRONZE_DARK, fx - 1, fy + 6, 4, 1);
  }
  for (let k = 0; k < Math.floor((w * h) / 30); k += 1) px(c, rand() < 0.5 ? '#a8763a' : '#6e4a20', x + 1 + Math.floor(rand() * (w - 2)), y + 1 + Math.floor(rand() * (h - 2)), 1, 1);
}

// 石雕的牆堵（青斗石的浮雕：圓框裡的花鳥）
function stonePanel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number): void {
  px(c, QINGDOU_DARK, x - 1, y - 1, w + 2, h + 2);
  px(c, '#7c8985', x, y, w, h);
  const rand = seeded(seed);
  c.strokeStyle = '#b5c2bd';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(x + w / 2, y + h / 2, w / 2 - 3, h / 2 - 3, 0, 0, Math.PI * 2);
  c.stroke();
  for (let k = 0; k < Math.floor((w * h) / 18); k += 1) px(c, rand() < 0.5 ? '#a9b6b1' : '#56635f', x + 3 + Math.floor(rand() * (w - 6)), y + 3 + Math.floor(rand() * (h - 6)), 1 + Math.floor(rand() * 2), 1);
}

// ── 清水祖師廟（三川殿五開間：中港間最高、兩邊小港間、最外面龍虎門；後面露出正殿的屋頂）──
const TEMPLE_W = (SX.temple.x1 - SX.temple.x0) * T;
const TEMPLE_H = 178;
function templeSprite(): HTMLCanvasElement {
  const w = TEMPLE_W;
  const h = TEMPLE_H;
  return cached('sx-temple', w, h, (c) => {
    const cx = w / 2;
    // 後面正殿的屋頂（重簷：上下兩層，都有燕尾）
    roofFace(c, 40, w - 40, 30, 58, 22, '#a84a2a', TILE_DARK);
    ridge(c, 70, w - 70, 24, 16, 18, 4, 1);
    roofFace(c, 20, w - 20, 54, 80, 16, '#ad4e2c', TILE_DARK);
    ridge(c, 40, 120, 50, 10, 12, 3, 2);
    ridge(c, w - 120, w - 40, 50, 10, 12, 3, 3);
    // 正殿屋脊上的寶塔、雙龍
    px(c, GOLD, cx - 3, 8, 6, 16);
    px(c, '#e8503a', cx - 4, 13, 8, 2);
    px(c, '#3a7be0', cx - 4, 18, 8, 2);
    blob(c, cx, 5, 4, 4, '#ff6a3a');
    px(c, '#ffd23f', cx - 1, 3, 2, 2);
    for (const dir of [-1, 1]) {
      for (let k = 0; k < 12; k += 1) {
        const x = cx + dir * (10 + k * 3);
        const y = 19 - Math.round(Math.sin(k * 0.8) * 3);
        px(c, k % 2 ? '#c9a24a' : '#e2c06a', x, y, 3, 3);
      }
      px(c, '#e2c06a', cx + dir * 8 - 2, 15, 5, 4);
    }
    // 龍虎門（最外面兩間，最低）
    roofFace(c, 0, 80, 84, 108, 14, TILE, TILE_DARK);
    roofFace(c, w - 80, w, 84, 108, 14, TILE, TILE_DARK);
    ridge(c, 16, 70, 78, 12, 12, 3, 4);
    ridge(c, w - 70, w - 16, 78, 12, 12, 3, 5);
    // 小港間（中間一層）
    roofFace(c, 62, 136, 70, 104, 16, TILE, TILE_DARK);
    roofFace(c, w - 136, w - 62, 70, 104, 16, TILE, TILE_DARK);
    ridge(c, 80, 128, 64, 14, 12, 3, 6);
    ridge(c, w - 128, w - 80, 64, 14, 12, 3, 7);
    // 中港間（最高，上下兩層屋簷）
    roofFace(c, 120, w - 120, 50, 84, 20, '#c0582f', TILE_DARK);
    roofFace(c, 110, w - 110, 84, 104, 10, TILE, TILE_DARK);
    // 兩層屋簷之間：彩繪的木構、斗栱
    px(c, '#3a2418', 126, 84, w - 252, 6);
    for (let x = 128; x < w - 128; x += 8) {
      px(c, GOLD, x, 85, 4, 2);
      px(c, '#2f6a5a', x + 1, 87, 2, 2);
    }
    ridge(c, 138, w - 138, 42, 20, 16, 4, 8);
    // 中港間的脊上：雙龍護寶塔
    px(c, GOLD, cx - 2, 26, 5, 16);
    px(c, '#e8503a', cx - 3, 31, 7, 2);
    blob(c, cx + 0.5, 23, 3.5, 3.5, '#ff6a3a');
    for (const dir of [-1, 1]) {
      for (let k = 0; k < 10; k += 1) {
        const x = cx + dir * (8 + k * 3);
        const y = 37 - Math.round(Math.sin(k * 0.9) * 3);
        px(c, k % 2 ? '#2bb673' : '#3fd08a', x, y, 3, 3);
        if (k % 3 === 0) px(c, '#f2c14e', x, y - 2, 2, 2);
      }
      px(c, '#2bb673', cx + dir * 7 - 2, 33, 5, 4);
      px(c, '#f2c14e', cx + dir * 7 - 1, 32, 2, 1);
    }
    // 垂脊尾巴上的小獅子／人物（剪黏）
    for (const x of [124, w - 128, 66, w - 70]) {
      px(c, '#f2c14e', x, x < cx ? 68 : 68, 4, 5);
      px(c, '#e8503a', x, 73, 4, 3);
    }

    // ── 立面 ──
    const top = 104;
    const base = h - 10;
    // 屋簷下的木構（深色木頭、金色的雕花）
    px(c, '#3a2418', 6, top, w - 12, 8);
    px(c, GOLD, 6, top, w - 12, 1);
    for (let x = 10; x < w - 10; x += 10) {
      px(c, '#b8862a', x, top + 2, 6, 4);
      px(c, '#e8c060', x + 1, top + 3, 2, 1);
    }
    // 牆（後面那層）：龍虎門、小港間是石牆
    px(c, '#7a8682', 4, top + 8, w - 8, base - top - 8);
    // 龍虎門：中間一扇門＋石雕的圓窗、下面裙堵
    for (const [x0, x1] of [[6, 70], [w - 70, w - 6]] as const) {
      const mx = Math.round((x0 + x1) / 2);
      px(c, '#2a1a12', mx - 13, base - 36, 26, 36);
      doorGod(c, mx - 12, base - 35, 12, 35, false, '#2f5fa8');
      doorGod(c, mx, base - 35, 12, 35, true, '#2a7a46');
      px(c, '#15100c', mx - 14, base - 44, 28, 7);
      px(c, GOLD, mx - 14, base - 44, 28, 1);
      stonePanel(c, x0 + 3, top + 12, mx - 16 - x0 - 3, 22, 31 + x0);
      stonePanel(c, mx + 16, top + 12, x1 - mx - 19, 22, 37 + x0);
    }
    // 小港間：銅雕的大牆堵、中間一扇門
    for (const [x0, x1] of [[74, 132], [w - 132, w - 74]] as const) {
      const mx = Math.round((x0 + x1) / 2);
      bronzePanel(c, x0 + 3, top + 11, x1 - x0 - 6, 18, 50 + x0);
      px(c, '#2a1a12', mx - 14, base - 38, 28, 38);
      // 銅門（古銅色、一顆顆門釘）
      px(c, BRONZE, mx - 13, base - 37, 13, 37);
      px(c, '#9a6a30', mx, base - 37, 13, 37);
      for (let y = base - 34; y < base - 3; y += 5) for (let x = mx - 11; x < mx + 12; x += 5) px(c, BRONZE_LIGHT, x, y, 2, 2);
      px(c, BRONZE_DARK, mx, base - 37, 1, 37);
      bronzePanel(c, x0 + 3, base - 28, mx - 16 - x0 - 3, 26, 60 + x0);
      bronzePanel(c, mx + 16, base - 28, x1 - mx - 19, 26, 70 + x0);
    }
    // 中港間：退進去的步口、大門（門神）、兩邊石雕牆堵
    px(c, '#4a2a1e', 136, top + 8, w - 272, base - top - 8);
    px(c, 'rgba(0,0,0,0.3)', 136, top + 8, w - 272, 5);
    const dw = 48;
    const dh = 46;
    const dx = Math.round(cx - dw / 2);
    px(c, '#2a120a', dx - 3, base - dh - 2, dw + 6, dh + 2);
    doorGod(c, dx, base - dh, dw / 2, dh, false, '#2f5fa8');
    doorGod(c, dx + dw / 2, base - dh, dw / 2, dh, true, '#b8261c');
    for (const x of [dx - 22, dx + dw + 6]) {
      stonePanel(c, x, base - 46, 16, 22, 90 + x);
      bronzePanel(c, x, base - 20, 16, 14, 95 + x);
    }
    // 匾額：黑底金字「長福巖」
    px(c, '#15100c', cx - 32, top + 11, 64, 16);
    px(c, GOLD, cx - 32, top + 11, 64, 1);
    px(c, GOLD, cx - 32, top + 26, 64, 1);
    px(c, GOLD, cx - 32, top + 11, 1, 16);
    px(c, GOLD, cx + 31, top + 11, 1, 16);
    text(c, '長 福 巖', cx, top + 19.5, '#f2d27a', `900 10px ${SERIF_TC}`);
    // 前面一整排石柱：中間兩根大龍柱、其他是小龍柱和花鳥柱
    const colTop = top + 8;
    const cols: [number, 'dragon' | 'flower', number][] = [
      [6, 'flower', 8],
      [66, 'dragon', 9],
      [124, 'flower', 8],
      [144, 'dragon', 12],
      [w - 156, 'dragon', 12],
      [w - 132, 'flower', 8],
      [w - 75, 'dragon', 9],
      [w - 14, 'flower', 8],
    ];
    cols.forEach(([x, kind, cw], k) => {
      if (kind === 'dragon') dragonColumn(c, x, colTop, base, cw, x > cx);
      else flowerColumn(c, x, colTop, base, cw, 200 + k);
    });
    // 中港間柱子上的對聯（紅底金字，用色塊表示）
    for (const x of [158, w - 164]) {
      px(c, '#b8261c', x, colTop + 24, 6, 30);
      for (let k = 0; k < 5; k += 1) px(c, GOLD, x + 2, colTop + 27 + k * 6, 2, 3);
    }
    // 台基＋台階（三個門前面各一段）
    px(c, '#a39d90', 0, base, w, 10);
    px(c, '#cfc9bc', 0, base, w, 1);
    for (const [sx, sw] of [[cx - 34, 68], [103 - 22, 44], [w - 103 - 22, 44]] as const) {
      for (let s = 0; s < 3; s += 1) px(c, s % 2 ? '#b8b2a6' : '#d0cabd', sx + s * 3, base + 1 + s * 3, sw - s * 6, 3);
    }
    // 屋簷下的陰影
    px(c, 'rgba(0,0,0,0.22)', 4, top + 8, w - 8, 3);
    // 大門前一對石獅（左公右母）
    for (const [x, flip] of [[cx - 44, false], [cx + 36, true]] as const) {
      px(c, GRANITE_DARK, x - 1, base - 4, 10, 4);
      px(c, '#9a958a', x, base - 15, 8, 11);
      px(c, '#c2bdb1', x + (flip ? 3 : 0), base - 19, 5, 6);
      px(c, '#6a665e', x + (flip ? 3 : 1), base - 18, 1, 1);
      px(c, '#c2bdb1', x + (flip ? 0 : 5), base - 8, 3, 3);
    }
  });
}
const TEMPLE_X0 = SX.temple.x0 * T;
const TEMPLE_TOP = SX.temple.line * T - TEMPLE_H;
// 屋簷下的燈籠（世界 px）：中港間兩顆大的、其他屋簷各一顆
const TEMPLE_LANTERNS: [number, number, boolean][] = [
  [TEMPLE_X0 + TEMPLE_W / 2 - 40, TEMPLE_TOP + 114, true],
  [TEMPLE_X0 + TEMPLE_W / 2 + 40, TEMPLE_TOP + 114, true],
  [TEMPLE_X0 + 103, TEMPLE_TOP + 112, false],
  [TEMPLE_X0 + TEMPLE_W - 103, TEMPLE_TOP + 112, false],
  [TEMPLE_X0 + 38, TEMPLE_TOP + 112, false],
  [TEMPLE_X0 + TEMPLE_W - 38, TEMPLE_TOP + 112, false],
];
function drawRedLantern(c: CanvasRenderingContext2D, x: number, y: number, night: boolean, big = false, word?: string): void {
  const rw = big ? 6 : 4;
  const rh = big ? 7 : 5;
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
  }
  px(c, '#2a1a14', x - rw + 2, y, rw * 2 - 3, 1);
  px(c, '#2a1a14', x - rw + 2, y + rh * 2 - 1, rw * 2 - 3, 1);
  px(c, '#e8b830', x, y + rh * 2, 1, 3);
  if (word) text(c, word, x + 0.5, y + rh, night ? '#7a1a0a' : '#f6d27a', `900 6px ${SERIF_TC}`);
}
function drawTemple(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, templeSprite(), TEMPLE_X0, SX.temple.line * T);
  TEMPLE_LANTERNS.forEach(([x, y, big], i) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.3 + i) * 0.6), d.night, big, big ? '祖' : undefined));
  // 正殿脊上的火珠會亮
  glow(c, TEMPLE_X0 + TEMPLE_W / 2, TEMPLE_TOP + 5, 9, '255, 120, 60', 0.35 + Math.sin(d.seconds * 2) * 0.1);
  // 廟裡的香煙從大門飄出來
  for (let k = 0; k < 4; k += 1) {
    const t = (d.seconds * 0.25 + k / 4) % 1;
    px(c, `rgba(230,225,230,${0.3 * (1 - t)})`, Math.round(TEMPLE_X0 + TEMPLE_W / 2 - 6 + k * 4 + Math.sin(d.seconds + k) * 3), Math.round(SX.temple.line * T - 56 - t * 24), 3, 2);
  }
  if (d.night) glow(c, TEMPLE_X0 + TEMPLE_W / 2, SX.temple.line * T - 34, 70, '255, 170, 90', 0.2);
}

// 天公爐：三腳銅爐（爐耳是龍、上面一個小屋頂的爐蓋），香插滿，一直冒煙
function drawBurner(c: CanvasRenderingContext2D, seconds: number): void {
  const x = Math.round(SX.burner.x * T);
  const y = Math.round(SX.burner.y * T);
  px(c, 'rgba(0,0,0,0.3)', x - 15, y + 1, 31, 3);
  // 石座
  px(c, GRANITE_DARK, x - 14, y - 7, 29, 8);
  px(c, '#c9c3b6', x - 14, y - 7, 29, 1);
  for (let k = x - 12; k < x + 14; k += 7) px(c, '#8a847a', k, y - 5, 4, 4);
  // 三隻腳、爐身
  px(c, BRONZE_DARK, x - 10, y - 12, 3, 6);
  px(c, BRONZE_DARK, x + 8, y - 12, 3, 6);
  px(c, BRONZE_DARK, x - 1, y - 11, 3, 5);
  px(c, BRONZE, x - 13, y - 26, 27, 15);
  px(c, BRONZE_LIGHT, x - 13, y - 26, 27, 2);
  px(c, BRONZE_DARK, x - 13, y - 13, 27, 2);
  // 爐身上的浮雕（一圈雲紋）、正面的「天公爐」
  for (let k = x - 11; k < x + 12; k += 4) px(c, '#b0803a', k, y - 22, 2, 1);
  px(c, '#2a1a10', x - 6, y - 20, 13, 6);
  text(c, '天公爐', x + 0.5, y - 17, GOLD, `900 4px ${SERIF_TC}`);
  // 龍形的爐耳
  for (const dir of [-1, 1]) {
    px(c, BRONZE, x + dir * 15 - 1, y - 27, 3, 9);
    px(c, BRONZE_LIGHT, x + dir * 16 - 1, y - 29, 2, 3);
  }
  // 爐口、香
  px(c, '#3a2410', x - 11, y - 28, 23, 2);
  for (let k = 0; k < 10; k += 1) {
    px(c, '#c9a24a', x - 9 + k * 2, y - 35 + (k % 2), 1, 7);
    px(c, Math.sin(seconds * 5 + k) > 0 ? '#ff5a3a' : '#ff8a5a', x - 9 + k * 2, y - 36 + (k % 2), 1, 1);
  }
  // 爐蓋：四根小柱＋小屋頂（香煙從下面飄出來）
  px(c, BRONZE_DARK, x - 11, y - 48, 2, 12);
  px(c, BRONZE_DARK, x + 10, y - 48, 2, 12);
  roofFace(c, x - 16, x + 17, y - 56, y - 47, 6, BRONZE, BRONZE_DARK);
  px(c, BRONZE_LIGHT, x - 2, y - 60, 5, 4);
  blob(c, x + 0.5, y - 61, 2, 2, BRONZE_LIGHT);
  for (let k = 0; k < 9; k += 1) {
    const t = (seconds * 0.28 + k / 9) % 1;
    const sx = Math.round(x - 3 + Math.sin(seconds * 1.4 + k * 2) * (2 + t * 10));
    const sy = Math.round(y - 38 - t * 52);
    if (sy > y - 58 && sy < y - 46 && Math.abs(sx - x) < 16) continue;
    px(c, `rgba(228,224,230,${0.5 * (1 - t)})`, sx, sy, 3 + Math.round(t * 5), 2);
  }
  glow(c, x, y - 32, 14, '255, 150, 80', 0.3);
}

// 金爐（燒金紙的紅磚小塔）
function drawFurnace(c: CanvasRenderingContext2D, seconds: number): void {
  const cx = Math.round(SX.furnace.x * T);
  const by = Math.round(SX.furnace.y * T);
  px(c, 'rgba(0,0,0,0.3)', cx - 11, by - 1, 23, 3);
  px(c, GRANITE_DARK, cx - 11, by - 5, 22, 5);
  px(c, BRICK_DARK, cx - 9, by - 30, 18, 25);
  for (let k = by - 27; k < by - 5; k += 4) px(c, '#7a2a1c', cx - 9, k, 18, 1);
  px(c, '#c0522a', cx - 12, by - 36, 24, 6);
  px(c, '#e8d5a8', cx - 12, by - 36, 24, 1);
  roofFace(c, cx - 10, cx + 10, by - 44, by - 36, 4, TILE, TILE_DARK);
  px(c, '#c0522a', cx - 2, by - 50, 4, 6);
  const flicker = 0.6 + Math.sin(seconds * 9) * 0.2 + Math.sin(seconds * 13) * 0.1;
  px(c, '#2a0e08', cx - 5, by - 20, 10, 10);
  px(c, `rgba(255, ${140 + Math.round(flicker * 60)}, 40, 1)`, cx - 4, by - 16, 8, 5);
  px(c, '#ffe9a8', cx - 2, by - 15, 3, 2);
  glow(c, cx, by - 15, 14, '255, 150, 60', 0.35 * flicker);
  for (let k = 0; k < 3; k += 1) {
    const t = (seconds * 0.5 + k / 3) % 1;
    px(c, `rgba(120,120,130,${0.4 * (1 - t)})`, Math.round(cx - 1 + Math.sin(seconds + k) * 3), Math.round(by - 52 - t * 18), 3, 2);
  }
}

// 廟埕的燈籠柱（紅柱子、上面一顆大燈籠）
const POSTS: [number, number][] = [
  [18.4, 16.9],
  [35.6, 16.9],
];
function drawPost(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [x, y] = POSTS[k] ?? [0, 0];
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 4, by - 1, 9, 2);
  px(c, GRANITE, cx - 3, by - 6, 7, 6);
  px(c, '#7a2a1e', cx - 1, by - 40, 3, 34);
  px(c, GOLD, cx - 6, by - 42, 13, 2);
  drawRedLantern(c, cx, by - 38 + Math.round(Math.sin(d.seconds * 1.2 + k) * 0.6), d.night, true, '福');
}

// 李梅樹的解說牌（木框、一張畫家的剪影、幾行字）
const BOARD = { x: 40.2, y: 21.2 };
function drawBoard(c: CanvasRenderingContext2D): void {
  const cx = Math.round(BOARD.x * T);
  const by = Math.round(BOARD.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 12, by - 1, 24, 3);
  px(c, '#5a3e26', cx - 9, by - 12, 2, 12);
  px(c, '#5a3e26', cx + 7, by - 12, 2, 12);
  px(c, '#6a4a2e', cx - 13, by - 32, 26, 21);
  px(c, '#f2ead8', cx - 11, by - 30, 22, 17);
  px(c, '#3a3a3a', cx - 9, by - 28, 7, 8);
  px(c, '#d8b890', cx - 7, by - 27, 3, 3);
  px(c, '#2a2a2a', cx - 8, by - 24, 5, 4);
  for (let k = 0; k < 4; k += 1) px(c, '#8a8478', cx - 1, by - 28 + k * 3, 9 - (k % 2) * 3, 1);
  px(c, '#8a8478', cx - 9, by - 17, 18, 1);
  px(c, '#b8261c', cx - 13, by - 34, 26, 3);
}

// ── 藍染工坊：紅磚老屋、黑瓦、門口掛藍染的門簾 ──
const DY = SX.dye;
const DYE_W = (DY.x1 - DY.x0) * T;
const DYE_H = 76;
function dyeSprite(): HTMLCanvasElement {
  const w = DYE_W;
  const h = DYE_H;
  return cached('sx-dye', w, h, (c) => {
    const rand = seeded(88);
    // 屋頂（灰黑色的瓦、紅色的屋脊、兩端小燕尾）
    roofFace(c, -2, w + 2, 10, 34, 12, '#5a5652', '#3e3b38');
    px(c, '#9a4e3a', 12, 6, w - 24, 4);
    swallowTail(c, 13, 7, 4, 1, '#9a4e3a', 3);
    swallowTail(c, w - 13, 7, w - 4, 1, '#9a4e3a', 3);
    // 紅磚牆
    px(c, BRICK, 0, 34, w, h - 34);
    for (let y = 35; y < h - 4; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = (y % 8 < 4 ? 0 : 5); x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    px(c, 'rgba(0,0,0,0.25)', 0, 34, w, 3);
    // 兩個門（掛著藍染門簾）、三個木窗
    for (const dx of [Math.round(w * 0.3), Math.round(w * 0.72)]) {
      px(c, '#2a1a12', dx - 13, 42, 26, h - 46);
      px(c, '#f0cf8a', dx - 11, 44, 22, h - 48);
      // 門簾：兩片藍布、白色的紋樣、下面開衩
      for (const side of [-1, 1]) {
        const x = side < 0 ? dx - 12 : dx;
        px(c, INDIGO, x, 43, 12, 20);
        px(c, INDIGO_DARK, x, 43, 12, 2);
        for (let k = 0; k < 3; k += 1) {
          c.strokeStyle = '#e8eef8';
          c.lineWidth = 1;
          c.beginPath();
          c.arc(x + 6, 50 + k * 4, 2 + (k % 2), 0, Math.PI * 2);
          c.stroke();
        }
      }
      px(c, '#2a2018', dx - 13, 42, 26, 2);
    }
    for (const wx of [Math.round(w * 0.1), Math.round(w * 0.51), Math.round(w * 0.9)]) {
      px(c, '#4a2a1a', wx - 9, 44, 18, 14);
      px(c, '#6a8a8a', wx - 8, 45, 16, 12);
      for (let x = wx - 7; x < wx + 8; x += 3) px(c, '#3a2418', x, 45, 1, 12);
      px(c, BRICK_LIGHT, wx - 10, 58, 20, 2);
    }
    // 招牌「藍染工坊」（木匾，掛在屋簷下）
    px(c, '#f0e8d4', w / 2 - 30, 26, 60, 12);
    px(c, INDIGO, w / 2 - 30, 26, 60, 1);
    px(c, INDIGO, w / 2 - 30, 37, 60, 1);
    text(c, '藍染工坊', w / 2, 32, INDIGO_DARK, `900 9px ${SERIF_TC}`);
    // 牆角的盆栽（大菁：做藍染的植物）
    for (const px0 of [4, w - 14]) {
      px(c, '#8a5a32', px0, h - 10, 10, 8);
      for (let k = 0; k < 6; k += 1) blob(c, px0 + 2 + rand() * 6, h - 12 - rand() * 6, 3, 2, rand() < 0.5 ? '#3f7a3c' : '#5a9a4a');
    }
    px(c, '#9a958a', 0, h - 3, w, 3);
  });
}
function drawDye(c: CanvasRenderingContext2D): void {
  blit(c, dyeSprite(), DY.x0 * T, DY.line * T);
}

// 染缸（大陶缸，裡面是深藍色的染液）
const VATS: [number, number][] = [
  [41.6, 11.7],
  [54.6, 11.7],
];
function drawVat(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 9, by - 1, 18, 3);
  c.fillStyle = '#7a5032';
  c.beginPath();
  c.moveTo(cx - 8, by - 14);
  c.quadraticCurveTo(cx - 11, by - 6, cx - 6, by);
  c.lineTo(cx + 6, by);
  c.quadraticCurveTo(cx + 11, by - 6, cx + 8, by - 14);
  c.closePath();
  c.fill();
  px(c, '#9a6a44', cx - 8, by - 15, 16, 2);
  px(c, 'rgba(255,255,255,0.15)', cx - 6, by - 12, 2, 8);
  blob(c, cx, by - 15, 7, 2, '#10204a');
  px(c, `rgba(110,140,220,${0.4 + Math.sin(d.seconds * 1.5 + x) * 0.2})`, cx - 3, by - 16, 3, 1);
}

// 曬藍染布的竹竿：兩頭交叉的竹架，竿子上掛一條條布（隨風飄：越往下擺越大）
const RACKS: [number, number][] = [
  [41.8, 47.6],
  [48.6, 54.8],
];
type ClothPattern = 'dots' | 'stripes' | 'rings' | 'grad' | 'grid' | 'wave';
const PATTERNS: ClothPattern[] = ['rings', 'stripes', 'grad', 'dots', 'grid', 'wave', 'rings', 'grad'];
const CLOTH_W = 12;
const CLOTH_H = 34;
function clothSprite(k: number): HTMLCanvasElement {
  const kind = PATTERNS[k % PATTERNS.length] ?? 'dots';
  return cached(`sx-cloth-${k}`, CLOTH_W, CLOTH_H, (c) => {
    const base = k % 3 === 0 ? INDIGO : k % 3 === 1 ? '#2c4f8e' : INDIGO_DARK;
    px(c, base, 0, 0, CLOTH_W, CLOTH_H);
    const wht = '#e8eef8';
    if (kind === 'dots') {
      for (let y = 3; y < CLOTH_H - 2; y += 5) for (let x = 2 + ((y / 5) % 2) * 2; x < CLOTH_W - 1; x += 4) px(c, wht, x, y, 2, 2);
    } else if (kind === 'stripes') {
      for (let y = 2; y < CLOTH_H; y += 6) {
        px(c, wht, 0, y, CLOTH_W, 2);
        px(c, INDIGO_LIGHT, 0, y + 2, CLOTH_W, 1);
      }
    } else if (kind === 'rings') {
      c.strokeStyle = wht;
      c.lineWidth = 1;
      for (let y = 7; y < CLOTH_H; y += 11) {
        c.beginPath();
        c.arc(CLOTH_W / 2, y, 4, 0, Math.PI * 2);
        c.stroke();
        px(c, wht, CLOTH_W / 2 - 1, y - 1, 2, 2);
      }
    } else if (kind === 'grad') {
      for (let y = 0; y < CLOTH_H; y += 1) px(c, `rgba(232,238,248,${Math.max(0, (CLOTH_H - y * 1.6) / CLOTH_H) * 0.85})`, 0, y, CLOTH_W, 1);
    } else if (kind === 'grid') {
      for (let y = 3; y < CLOTH_H; y += 6) px(c, wht, 0, y, CLOTH_W, 1);
      for (let x = 2; x < CLOTH_W; x += 5) px(c, wht, x, 0, 1, CLOTH_H);
    } else {
      c.strokeStyle = wht;
      c.lineWidth = 1;
      for (let y = 4; y < CLOTH_H; y += 7) {
        c.beginPath();
        for (let x = 0; x <= CLOTH_W; x += 1) c.lineTo(x, y + Math.sin(x * 0.8) * 1.5);
        c.stroke();
      }
    }
    // 布邊、下緣有一點毛邊
    px(c, 'rgba(0,0,0,0.2)', CLOTH_W - 1, 0, 1, CLOTH_H);
    px(c, 'rgba(255,255,255,0.15)', 0, 0, 1, CLOTH_H);
  });
}
function drawRack(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [x0t, x1t] = RACKS[k] ?? [0, 0];
  const x0 = Math.round(x0t * T);
  const x1 = Math.round(x1t * T);
  const by = Math.round(DY.rackY * T);
  const poleY = by - 44;
  // 竹架（兩頭交叉）
  for (const x of [x0, x1]) {
    px(c, 'rgba(0,0,0,0.2)', x - 6, by - 1, 12, 2);
    c.strokeStyle = '#a89048';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 5, by);
    c.lineTo(x + 3, poleY - 4);
    c.moveTo(x + 5, by);
    c.lineTo(x - 3, poleY - 4);
    c.stroke();
  }
  // 竹竿
  px(c, '#b8a058', x0 - 4, poleY - 1, x1 - x0 + 8, 3);
  px(c, '#d8c47a', x0 - 4, poleY - 1, x1 - x0 + 8, 1);
  for (let x = x0; x < x1; x += 14) px(c, '#8a7430', x, poleY - 1, 1, 3);
  // 布：一條條隨風飄（用 d.seconds：每一列往旁邊偏一點，越往下越多）
  const n = Math.floor((x1 - x0 - 6) / (CLOTH_W + 3));
  const wind = Math.sin(d.seconds * 0.45 + k) * 0.5 + 0.7;
  for (let j = 0; j < n; j += 1) {
    const ci = k * 4 + j;
    const s = clothSprite(ci);
    const size = layerSize(s);
    const sx = s.width / size.w;
    const sy = s.height / size.h;
    const cx = x0 + 5 + j * (CLOTH_W + 3);
    for (let r = 0; r < CLOTH_H; r += 2) {
      const f = r / CLOTH_H;
      const off = (Math.sin(d.seconds * 2.4 + j * 0.9 + k * 2 - r * 0.15) * 2.2 + wind * 3) * f;
      const shade = Math.sin(d.seconds * 2.4 + j * 0.9 + k * 2 - r * 0.15);
      c.drawImage(s, 0, r * sy, CLOTH_W * sx, 2 * sy, Math.round(cx + off), poleY + 1 + r, CLOTH_W, 2);
      if (shade > 0.5) px(c, 'rgba(0,0,0,0.12)', Math.round(cx + off), poleY + 1 + r, CLOTH_W, 2);
    }
  }
}

// ── 長福橋：北邊的欄杆（人走在前面）、南邊的欄杆和涼亭（人走在後面） ──
const BR = SX.bridge;
const PAV_X0 = (BR.pavilionX - 2.1) * T;
const PAV_X1 = (BR.pavilionX + 2.1) * T;
function bridgeRail(c: CanvasRenderingContext2D, y: number): void {
  const x0 = BR.x0 * T;
  const x1 = BR.x1 * T;
  const by = Math.round(y * T);
  px(c, RED_DARK, x0, by - 2, x1 - x0, 2);
  for (let x = x0; x <= x1 - 3; x += 9) {
    px(c, RED, x, by - 12, 3, 12);
    px(c, '#e86a5a', x, by - 12, 1, 12);
    px(c, GOLD, x, by - 14, 3, 2);
  }
  px(c, RED, x0, by - 11, x1 - x0, 2);
  px(c, '#e86a5a', x0, by - 11, x1 - x0, 1);
  px(c, RED, x0, by - 6, x1 - x0, 1);
}
function drawBridgeNorth(c: CanvasRenderingContext2D): void {
  bridgeRail(c, BR.y0 + 0.1);
  // 涼亭後面的兩根柱子
  const by = Math.round((BR.y0 + 0.1) * T);
  for (const x of [PAV_X0 + 2, PAV_X1 - 6]) {
    px(c, RED, x, by - 48, 4, 48);
    px(c, '#e86a5a', x, by - 48, 1, 48);
  }
}
function drawBridgeSouth(c: CanvasRenderingContext2D, d: DrawCtx): void {
  bridgeRail(c, BR.y1 + 0.05);
  const by = Math.round((BR.y1 + 0.05) * T);
  // 涼亭前面兩根柱子＋屋頂（綠色琉璃瓦、翹起來的屋角）
  for (const x of [PAV_X0 + 2, PAV_X1 - 6]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, by, 6, 2);
    px(c, GRANITE, x - 1, by - 4, 6, 4);
    px(c, RED, x, by - 52, 4, 48);
    px(c, '#e86a5a', x, by - 52, 1, 48);
  }
  const roofBottom = by - 50;
  // 屋簷下的楣子（雕花木格）
  px(c, RED_DARK, PAV_X0, roofBottom - 2, PAV_X1 - PAV_X0, 5);
  for (let x = PAV_X0 + 3; x < PAV_X1 - 3; x += 5) px(c, GOLD, x, roofBottom - 1, 2, 2);
  roofFace(c, PAV_X0 - 10, PAV_X1 + 10, roofBottom - 20, roofBottom - 2, 12, '#3f7a5a', '#2a5a40');
  px(c, '#2a5a40', PAV_X0 - 10, roofBottom - 4, PAV_X1 - PAV_X0 + 20, 2);
  // 翹起來的屋角
  for (const [x, dir] of [[PAV_X0 - 10, -1], [PAV_X1 + 10, 1]] as const) {
    c.strokeStyle = '#3f7a5a';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - dir * 4, roofBottom - 3);
    c.quadraticCurveTo(x + dir * 2, roofBottom - 3, x + dir * 4, roofBottom - 10);
    c.stroke();
    c.lineCap = 'butt';
  }
  // 屋脊＋中間的寶頂
  px(c, GOLD, PAV_X0 + 4, roofBottom - 22, PAV_X1 - PAV_X0 - 8, 3);
  swallowTail(c, PAV_X0 + 5, roofBottom - 21, PAV_X0 - 2, roofBottom - 28, GOLD, 2);
  swallowTail(c, PAV_X1 - 5, roofBottom - 21, PAV_X1 + 2, roofBottom - 28, GOLD, 2);
  const mx = (PAV_X0 + PAV_X1) / 2;
  blob(c, mx, roofBottom - 26, 3, 4, GOLD);
  // 匾「長福橋」
  px(c, '#15100c', mx - 15, roofBottom - 1, 30, 8);
  text(c, '長福橋', mx, roofBottom + 3, '#f2d27a', `900 6px ${SERIF_TC}`);
  // 涼亭下掛的燈籠
  for (const x of [PAV_X0 + 12, PAV_X1 - 12]) drawRedLantern(c, Math.round(x), roofBottom + 4 + Math.round(Math.sin(d.seconds * 1.4 + x) * 0.6), d.night);
}
// 橋頭的燈柱（石柱、上面一盞宮燈）
const BRIDGE_LAMPS: [number, number][] = [
  [BR.x0 + 0.35, BR.y1 + 0.1],
  [BR.x1 - 0.35, BR.y1 + 0.1],
];
function drawBridgeLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 4, by, 9, 2);
  px(c, GRANITE, cx - 3, by - 22, 7, 22);
  px(c, '#d8d2c6', cx - 3, by - 22, 1, 22);
  px(c, GRANITE_DARK, cx - 4, by - 24, 9, 2);
  px(c, '#2a2420', cx - 3, by - 33, 7, 9);
  px(c, night ? '#fff1b0' : '#e8e2c8', cx - 2, by - 32, 5, 7);
  roofFace(c, cx - 5, cx + 6, by - 37, by - 32, 3, '#2a2420', '#151210');
}

// ── 老街的街屋（紅磚巴洛克立面）──
// 立面：山牆（中間一塊弧形的山頭、店號、兩邊欄杆、柱頭的圓球）→ 二樓紅磚、拱窗 → 一樓拱廊（亭仔腳），拱廊裡是店面
const SHOP_H = 96;
const ARC_TOP = 50;
const ARC_SPRING = 62;
const COL_W = 6;
type RowShop = (typeof ROW_SHOPS)[number] | { x0: number; x1: number; kind: SanxiaShopKind; sign: string; plaque: string; bays: number };
function bayEdges(s: RowShop): { l: number; r: number; cx: number }[] {
  const w = (s.x1 - s.x0) * T;
  const bw = w / s.bays;
  return Array.from({ length: s.bays }, (_, k) => {
    const l = k * bw + (k === 0 ? COL_W : COL_W / 2);
    const r = (k + 1) * bw - (k === s.bays - 1 ? COL_W : COL_W / 2);
    return { l, r, cx: (k + 0.5) * bw };
  });
}
function columnXs(s: RowShop): number[] {
  const w = (s.x1 - s.x0) * T;
  const bw = w / s.bays;
  return Array.from({ length: s.bays + 1 }, (_, k) => (k === 0 ? 0 : k === s.bays ? w - COL_W : k * bw - COL_W / 2));
}
function shopSprite(s: RowShop, key: string, seed: number): HTMLCanvasElement {
  const w = Math.round((s.x1 - s.x0) * T);
  const h = SHOP_H;
  return cached(key, w, h, (c) => {
    const rand = seeded(seed);
    const grey = seed % 3 === 1;
    const orn = grey ? '#d8d2c6' : STUCCO;
    const ornShade = grey ? '#aaa498' : STUCCO_SHADE;
    const cx = w / 2;
    const backY = h - Math.round(ARCADE_DEPTH * T);
    // ── 一樓拱廊裡面（先畫，等一下拱的那面牆蓋上去）──
    px(c, '#4a3328', 0, ARC_TOP, w, h - ARC_TOP);
    // 後牆（店面）＋天花板的陰影
    px(c, '#e6d6b8', 0, ARC_SPRING - 6, w, backY - ARC_SPRING + 6);
    px(c, '#5a3e2e', 0, ARC_TOP, w, ARC_SPRING - ARC_TOP - 4);
    const sg = c.createLinearGradient(0, ARC_SPRING - 6, 0, ARC_SPRING + 6);
    sg.addColorStop(0, 'rgba(40,24,16,0.65)');
    sg.addColorStop(1, 'rgba(40,24,16,0)');
    c.fillStyle = sg;
    c.fillRect(0, ARC_SPRING - 6, w, 12);
    goods(c, s, w, backY, rand);
    // 拱廊地板（花磚）
    for (let x = 0; x < w; x += 6) for (let y = backY; y < h; y += 6) px(c, (x / 6 + (y - backY) / 6) % 2 ? '#c9b490' : '#e2d4b6', x, y, 6, 6);
    px(c, 'rgba(0,0,0,0.2)', 0, backY, w, 2);
    // ── 拱的那面牆（紅磚，挖出一個個拱）──
    c.save();
    c.beginPath();
    c.rect(0, ARC_TOP, w, h - ARC_TOP);
    for (const b of bayEdges(s)) {
      const mid = (b.l + b.r) / 2;
      c.moveTo(b.l, h);
      c.lineTo(b.l, ARC_SPRING);
      c.ellipse(mid, ARC_SPRING, (b.r - b.l) / 2, ARC_SPRING - ARC_TOP - 3, 0, Math.PI, 0);
      c.lineTo(b.r, h);
      c.closePath();
    }
    c.clip('evenodd');
    px(c, BRICK, 0, ARC_TOP, w, h - ARC_TOP);
    for (let y = ARC_TOP + 1; y < h; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = y % 8 < 4 ? 0 : 5; x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    c.restore();
    // 拱圈（淺色的磚＋拱心石）
    for (const b of bayEdges(s)) {
      const mid = (b.l + b.r) / 2;
      c.strokeStyle = orn;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(mid, ARC_SPRING, (b.r - b.l) / 2 + 1, ARC_SPRING - ARC_TOP - 2, 0, Math.PI, 0);
      c.stroke();
      px(c, orn, Math.round(mid) - 2, ARC_TOP, 5, 4);
      px(c, ornShade, Math.round(mid) - 2, ARC_TOP + 3, 5, 1);
    }
    // ── 二樓：紅磚牆、壁柱、拱窗 ──
    px(c, BRICK, 0, 22, w, ARC_TOP - 22);
    for (let y = 23; y < ARC_TOP; y += 4) {
      px(c, BRICK_DARK, 0, y + 3, w, 1);
      for (let x = y % 8 < 4 ? 0 : 5; x < w; x += 10) px(c, BRICK_DARK, x, y, 1, 3);
    }
    for (const x of columnXs(s)) {
      px(c, BRICK_LIGHT, Math.round(x), 22, COL_W, ARC_TOP - 22);
      px(c, orn, Math.round(x) - 1, 24, COL_W + 2, 2);
      px(c, BRICK_DARK, Math.round(x) + COL_W - 1, 22, 1, ARC_TOP - 22);
    }
    const shutter = ['#3f6a5a', '#2f5a7a', '#6a3a22'][seed % 3] ?? '#3f6a5a';
    for (const b of bayEdges(s)) {
      const wx = Math.round(b.cx - 6);
      px(c, orn, wx - 2, 27, 16, 19);
      c.fillStyle = orn;
      c.beginPath();
      c.ellipse(wx + 6, 29, 8, 5, 0, Math.PI, 0);
      c.fill();
      px(c, '#2a2a30', wx, 29, 12, 15);
      c.fillStyle = '#2a2a30';
      c.beginPath();
      c.ellipse(wx + 6, 29, 6, 4, 0, Math.PI, 0);
      c.fill();
      // 打開的木百葉窗＋玻璃
      px(c, '#9fc0c4', wx + 2, 30, 8, 13);
      px(c, 'rgba(255,255,255,0.45)', wx + 3, 31, 2, 3);
      px(c, shutter, wx - 1, 30, 3, 14);
      px(c, shutter, wx + 10, 30, 3, 14);
      for (let y = 31; y < 44; y += 2) {
        px(c, 'rgba(0,0,0,0.25)', wx - 1, y, 3, 1);
        px(c, 'rgba(0,0,0,0.25)', wx + 10, y, 3, 1);
      }
      // 窗台、窗楣的小花
      px(c, orn, wx - 3, 45, 18, 2);
      px(c, ornShade, wx - 3, 47, 18, 1);
      if (rand() < 0.5) {
        px(c, '#7a5032', wx + 1, 42, 10, 3);
        for (let k = 0; k < 4; k += 1) px(c, ['#e8503a', '#f2c14e', '#ff8ad0'][k % 3] ?? '#e8503a', wx + 2 + k * 2, 40, 2, 2);
      }
    }
    // 一二樓之間的腰線
    px(c, orn, 0, ARC_TOP - 3, w, 3);
    px(c, ornShade, 0, ARC_TOP, w, 1);
    // ── 山牆（女兒牆）──
    px(c, orn, 0, 18, w, 5);
    px(c, ornShade, 0, 22, w, 1);
    // 兩邊的欄杆（一個個寶瓶）
    px(c, orn, 0, 9, w, 2);
    for (let x = 6; x < w - 6; x += 5) {
      px(c, orn, x, 11, 3, 7);
      px(c, ornShade, x + 2, 11, 1, 7);
    }
    // 柱頭（兩端＋每根壁柱上）＋圓球
    for (const x of columnXs(s)) {
      const xx = Math.round(x);
      px(c, orn, xx - 1, 5, COL_W + 2, 14);
      px(c, ornShade, xx + COL_W, 5, 1, 14);
      blob(c, xx + COL_W / 2, 3, 3, 3, orn);
      px(c, 'rgba(0,0,0,0.15)', xx, 10, COL_W, 1);
    }
    // 中間的山頭：弧形，裡面是店號（凸起來的字）、兩邊捲草
    const pw = Math.min(w - 26, 64);
    c.fillStyle = orn;
    c.beginPath();
    c.moveTo(cx - pw / 2, 20);
    c.lineTo(cx - pw / 2, 9);
    c.quadraticCurveTo(cx - pw / 4, 8, cx - pw / 6, 2);
    c.quadraticCurveTo(cx, -5, cx + pw / 6, 2);
    c.quadraticCurveTo(cx + pw / 4, 8, cx + pw / 2, 9);
    c.lineTo(cx + pw / 2, 20);
    c.closePath();
    c.fill();
    c.strokeStyle = ornShade;
    c.lineWidth = 1;
    c.stroke();
    const plaqueW = Math.min(pw - 12, s.plaque.length * 11 + 8);
    px(c, grey ? '#b8b2a6' : '#d8c8a8', cx - plaqueW / 2, 7, plaqueW, 11);
    px(c, ornShade, cx - plaqueW / 2, 17, plaqueW, 1);
    text(c, s.plaque, cx, 12.5, grey ? '#5a4a3a' : BRICK_DARK, `900 9px ${SERIF_TC}`, 'center', plaqueW - 2);
    for (const dir of [-1, 1]) {
      c.strokeStyle = ornShade;
      c.beginPath();
      c.arc(cx + dir * (plaqueW / 2 + 4), 13, 3, 0, Math.PI * 2);
      c.stroke();
    }
    blob(c, cx, 0.5, 2.5, 2.5, ornShade);
    // 二樓上的招牌（店名，木匾、白底或黑底）
    const sw = Math.min(w - 16, s.sign.length * 10 + 10);
    const dark = s.kind === 'tea' || s.kind === 'rest';
    px(c, dark ? '#15100c' : '#f6efe0', cx - sw / 2, ARC_TOP - 5, sw, 11);
    px(c, dark ? GOLD : s.kind === 'indigo' ? INDIGO : '#c62828', cx - sw / 2, ARC_TOP - 5, sw, 1);
    px(c, dark ? GOLD : s.kind === 'indigo' ? INDIGO : '#c62828', cx - sw / 2, ARC_TOP + 5, sw, 1);
    text(c, s.sign, cx, ARC_TOP + 0.5, dark ? '#f2d27a' : s.kind === 'indigo' ? INDIGO_DARK : '#b81c1c', `900 8px ${FONT_TC}`, 'center', sw - 4);
  });
}
// 店裡的東西（在拱廊後牆上看得到）
function goods(c: CanvasRenderingContext2D, s: RowShop, w: number, backY: number, rand: () => number): void {
  const kind = s.kind;
  const bays = bayEdges(s);
  // 每個拱後面：一個開著的店門（亮著燈）或木門
  for (const b of bays) {
    const dx = Math.round(b.cx - 9);
    if (kind === 'rest') {
      // 老木門＋門上的對聯
      px(c, '#5a3420', dx - 1, ARC_SPRING - 2, 20, backY - ARC_SPRING + 2);
      for (let x = dx; x < dx + 18; x += 4) px(c, x % 8 ? '#7a4a2a' : '#6e4024', x, ARC_SPRING, 4, backY - ARC_SPRING);
      px(c, '#c62828', dx - 4, ARC_SPRING + 1, 2, 14);
      px(c, '#c62828', dx + 20, ARC_SPRING + 1, 2, 14);
      continue;
    }
    px(c, '#3a2418', dx - 1, ARC_SPRING - 2, 20, backY - ARC_SPRING + 2);
    px(c, '#f6dca2', dx, ARC_SPRING - 1, 18, backY - ARC_SPRING + 1);
    px(c, 'rgba(120,70,30,0.2)', dx, ARC_SPRING - 1, 18, 2);
  }
  const top = backY - 6;
  if (kind === 'croissant') {
    // 玻璃櫃裡一個個金黃色的牛角麵包、後面的烤箱
    for (const b of bays) {
      const x0 = Math.round(b.cx - 11);
      px(c, '#7a5232', x0, top, 22, 6);
      px(c, 'rgba(200,230,240,0.55)', x0, top - 7, 22, 7);
      for (let k = 0; k < 4; k += 1) {
        c.fillStyle = k % 2 ? '#d8932e' : '#e8a83e';
        c.beginPath();
        c.ellipse(x0 + 4 + k * 5, top - 2, 3, 2, 0.3, Math.PI * 0.9, Math.PI * 2.1);
        c.fill();
        px(c, '#a8641a', x0 + 3 + k * 5, top - 3, 1, 1);
      }
      px(c, '#8a8f98', Math.round(b.cx - 6), ARC_SPRING + 1, 12, 7);
      px(c, '#ff9a3a', Math.round(b.cx - 4), ARC_SPRING + 3, 8, 3);
    }
  } else if (kind === 'indigo') {
    // 掛著一條條藍染的圍巾、手帕
    for (const b of bays) {
      for (let k = 0; k < 4; k += 1) {
        const x = Math.round(b.cx - 8 + k * 4);
        px(c, k % 2 ? INDIGO : '#2c4f8e', x, ARC_SPRING, 3, 14 + (k % 2) * 3);
        px(c, '#e8eef8', x + 1, ARC_SPRING + 4 + k, 1, 2);
      }
      px(c, '#7a5232', Math.round(b.cx - 10), top, 20, 6);
      for (let k = 0; k < 3; k += 1) px(c, k % 2 ? INDIGO_LIGHT : INDIGO, Math.round(b.cx - 8 + k * 6), top - 3, 5, 3);
    }
  } else if (kind === 'tea') {
    // 一罐罐茶葉（綠罐、紅罐）、大茶甕、試喝的茶盤
    for (const b of bays) {
      for (let r = 0; r < 2; r += 1) {
        px(c, '#6a4a2e', Math.round(b.cx - 9), ARC_SPRING + 4 + r * 7, 18, 1);
        for (let k = 0; k < 4; k += 1) px(c, (k + r) % 2 ? '#3f7a3c' : '#b8261c', Math.round(b.cx - 8 + k * 4), ARC_SPRING - 1 + r * 7, 3, 5);
      }
      px(c, '#7a5232', Math.round(b.cx - 11), top, 22, 6);
      px(c, '#c9b48a', Math.round(b.cx - 8), top - 2, 10, 2);
      for (let k = 0; k < 3; k += 1) px(c, '#f4f1e8', Math.round(b.cx - 7 + k * 3), top - 4, 2, 2);
      blob(c, b.cx + 7, top - 3, 3, 3, '#6a5a4a');
    }
  } else if (kind === 'douhua') {
    // 大木桶、一疊碗、價目表
    for (const b of bays) {
      px(c, '#7a5232', Math.round(b.cx - 11), top, 22, 6);
      px(c, '#a87a48', Math.round(b.cx - 9), top - 8, 9, 8);
      px(c, '#6a4a2a', Math.round(b.cx - 9), top - 5, 9, 1);
      px(c, '#f6f1e2', Math.round(b.cx - 8), top - 9, 7, 2);
      for (let k = 0; k < 3; k += 1) px(c, '#f4f4f0', Math.round(b.cx + 2), top - 2 - k * 2, 8, 2);
      px(c, '#f6efe0', Math.round(b.cx - 6), ARC_SPRING + 1, 12, 9);
      for (let k = 0; k < 3; k += 1) px(c, '#8a2a1a', Math.round(b.cx - 4), ARC_SPRING + 3 + k * 2, 8, 1);
    }
  } else if (kind === 'toys') {
    // 古早味童玩：陀螺、風車、彈珠、竹蜻蜓
    for (const b of bays) {
      px(c, '#7a5232', Math.round(b.cx - 11), top, 22, 6);
      for (let k = 0; k < 4; k += 1) {
        const x = Math.round(b.cx - 8 + k * 5);
        px(c, ['#e8503a', '#f2c14e', '#3a7be0', '#2bb673'][Math.floor(rand() * 4)] ?? '#e8503a', x, top - 4, 4, 4);
        px(c, '#5a3a1e', x + 1, top - 1, 2, 1);
      }
      for (let k = 0; k < 3; k += 1) {
        const x = Math.round(b.cx - 6 + k * 6);
        px(c, '#8a6a42', x, ARC_SPRING + 2, 1, 8);
        px(c, ['#ff8ad0', '#5ad6ff', '#ffd23f'][k] ?? '#ff8ad0', x - 2, ARC_SPRING, 5, 3);
      }
    }
  } else {
    // 休息的拱廊：牆上掛一張老照片
    px(c, '#5a3e26', Math.round(w / 2 - 7), ARC_SPRING + 1, 14, 10);
    px(c, '#d8cbb0', Math.round(w / 2 - 6), ARC_SPRING + 2, 12, 8);
    px(c, '#8a7a60', Math.round(w / 2 - 4), ARC_SPRING + 4, 8, 4);
  }
}
const SHOP_SPRITES = ROW_SHOPS.map((s, i) => ({ s, key: `sx-shop-${i}`, seed: 300 + i * 7 }));
// 地圖東邊外面再接一排（同一種立面）
const OUTSIDE_EAST: RowShop[] = [
  { x0: SX.W, x1: SX.W + 6, kind: 'indigo', sign: '布莊', plaque: '源昌', bays: 3 },
  { x0: SX.W + 6, x1: SX.W + 11.4, kind: 'tea', sign: '茶', plaque: '金泰', bays: 2 },
  { x0: SX.W + 11.4, x1: SX.W + 17.4, kind: 'toys', sign: '糕餅', plaque: '振發', bays: 3 },
  { x0: SX.W + 17.4, x1: SX.W + 23, kind: 'douhua', sign: '冰', plaque: '長美', bays: 2 },
];
const OUTSIDE_SPRITES = new Map(OUTSIDE_EAST.map((s, i) => [s, { key: `sx-out-${i}`, seed: 400 + i * 7 }]));
function shopLanternPts(s: RowShop): [number, number][] {
  return bayEdges(s).map((b) => [Math.round(s.x0 * T + b.cx), SX.street.line * T - SHOP_H + ARC_SPRING - 6]);
}
function drawShopMain(c: CanvasRenderingContext2D, s: RowShop, d: DrawCtx): void {
  const idx = ROW_SHOPS.indexOf(s as (typeof ROW_SHOPS)[number]);
  const sp = idx >= 0 ? SHOP_SPRITES[idx] : undefined;
  const meta = sp ?? OUTSIDE_SPRITES.get(s);
  if (!meta) return;
  blit(c, shopSprite(s, meta.key, meta.seed), s.x0 * T, SX.street.line * T);
  shopLanternPts(s).forEach(([x, y], k) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.2 + k + x) * 0.6), d.night));
  // 金牛角烤箱、豆花冒煙
  if (s.kind === 'croissant' || s.kind === 'douhua') {
    const cx = ((s.x0 + s.x1) / 2) * T;
    for (let k = 0; k < 3; k += 1) {
      const t = (d.seconds * 0.5 + k / 3) % 1;
      px(c, `rgba(255,255,255,${0.45 * (1 - t)})`, Math.round(cx - 6 + Math.sin(d.seconds * 2 + k) * 2 + k * 4), Math.round(SX.street.line * T - 30 - t * 10), 3, 2);
    }
  }
}
// 拱廊前面的磚柱（人走在拱廊裡會被柱子擋住一點）
function drawShopColumns(c: CanvasRenderingContext2D, s: RowShop): void {
  const by = Math.round(SX.street.line * T);
  for (const x of columnXs(s)) {
    const xx = Math.round(s.x0 * T + x);
    px(c, BRICK, xx, by - (SHOP_H - ARC_SPRING), COL_W, SHOP_H - ARC_SPRING);
    for (let y = by - (SHOP_H - ARC_SPRING) + 2; y < by; y += 4) px(c, BRICK_DARK, xx, y, COL_W, 1);
    px(c, BRICK_LIGHT, xx, by - (SHOP_H - ARC_SPRING), 1, SHOP_H - ARC_SPRING);
    px(c, 'rgba(0,0,0,0.2)', xx + COL_W - 1, by - (SHOP_H - ARC_SPRING), 1, SHOP_H - ARC_SPRING);
    // 柱頭（淺色）、柱腳（石）
    px(c, STUCCO, xx - 1, by - (SHOP_H - ARC_SPRING) - 1, COL_W + 2, 3);
    px(c, GRANITE, xx - 1, by - 5, COL_W + 2, 5);
    px(c, '#d4cfc4', xx - 1, by - 5, COL_W + 2, 1);
  }
  px(c, 'rgba(0,0,0,0.12)', s.x0 * T, by, (s.x1 - s.x0) * T, 2);
}

// ── 老街燈（黑色鑄鐵燈柱、上面一盞玻璃燈）──
function drawOldLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 4, by - 1, 9, 2);
  px(c, '#2a2a2e', cx - 3, by - 5, 7, 5);
  px(c, '#2a2a2e', cx - 1, by - 32, 3, 28);
  px(c, '#4a4a50', cx - 1, by - 32, 1, 28);
  px(c, '#2a2a2e', cx - 2, by - 20, 5, 2);
  // 燈頭：兩邊彎出去的臂、兩盞燈
  for (const dir of [-1, 1]) {
    px(c, '#2a2a2e', cx + (dir < 0 ? -7 : 2), by - 33, 6, 2);
    const lx = cx + dir * 7;
    px(c, '#2a2a2e', lx - 3, by - 41, 7, 2);
    px(c, night ? '#fff1b0' : '#e8e2c8', lx - 2, by - 39, 5, 6);
    px(c, '#2a2a2e', lx - 3, by - 33, 7, 1);
    px(c, '#2a2a2e', lx, by - 43, 1, 2);
  }
}

// ── 小廣場的大榕樹（氣根垂下來）──
const BANYAN = { x: 17.6, y: 36.6 };
function drawBanyan(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(BANYAN.x * T);
  const by = Math.round(BANYAN.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 22, by - 2, 44, 5);
  // 樹圍（石砌的花台）
  px(c, GRANITE_DARK, cx - 14, by - 5, 28, 6);
  px(c, '#c9c3b6', cx - 14, by - 5, 28, 1);
  px(c, '#5c3d22', cx - 4, by - 26, 8, 22);
  px(c, '#4a301a', cx - 8, by - 10, 4, 6);
  px(c, '#4a301a', cx + 4, by - 12, 4, 8);
  const sway = Math.sin(d.seconds * 0.6) * 1;
  for (const [dx, dy, r, col] of [[-16, -34, 13, '#2f5f38'], [16, -34, 13, '#2f5f38'], [0, -44, 15, '#3f7442'], [-9, -30, 10, '#4a8046'], [10, -32, 10, '#4a8046'], [0, -36, 9, '#5a9a52']] as const) {
    blob(c, cx + dx + sway, by + dy, r, r * 0.8, col);
  }
  for (let k = 0; k < 7; k += 1) px(c, '#6a5a3a', cx - 18 + k * 6, by - 28, 1, 10 + (k % 3) * 4);
}

function drawTree(c: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const s = 0.85 + (seed % 4) * 0.12;
  px(c, 'rgba(0,0,0,0.22)', cx - 10, by - 1, 20, 3);
  px(c, '#5c3d22', cx - 2, by - 14, 4, 14);
  const greens = seed % 3 === 0 ? ['#2f5f38', '#3f7442', '#55894c'] : seed % 3 === 1 ? ['#35663a', '#4a8046', '#62985a'] : ['#2c5a3a', '#3a6e48', '#4f865a'];
  for (const [dx, dy, r, k] of [[-7, -18, 8, 0], [7, -19, 8, 0], [0, -26, 9, 1], [-4, -18, 6, 2], [4, -23, 6, 2]] as const) {
    blob(c, cx + dx * s, by + dy * s, r * s, r * s, greens[k] ?? '#3f7442');
  }
}
function drawBamboo(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, seed = 0): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by - 1, 18, 3);
  const sway = Math.sin(d.seconds * 0.9 + x + seed) * 1.5;
  for (const [dx, h] of [[-6, 34], [-2, 42], [2, 38], [6, 30]] as const) {
    c.strokeStyle = '#6a9a3a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx + dx, by);
    c.quadraticCurveTo(cx + dx, by - h / 2, cx + dx + sway * (h / 30), by - h);
    c.stroke();
    for (let k = 8; k < h; k += 8) px(c, '#4a7a2a', cx + dx - 1, by - k, 3, 1);
    blob(c, cx + dx + sway * (h / 30), by - h, 5, 2.5, '#7ab04a');
    blob(c, cx + dx + sway * (h / 50) - 3, by - h * 0.7, 3, 1.5, '#5a9a3a');
  }
}

// ── 白鷺鷥：在溪邊淺灘慢慢走、低頭啄魚；每隔一陣子飛起來繞一圈再落回原地 ──
const EGRETS: { x: number; ya: number; yb: number; walk: number; off: number; dir: 1 | -1 }[] = [
  { x: 5.5, ya: 24.4, yb: 33.6, walk: 70, off: 0, dir: 1 },
  { x: 10.4, ya: 30.5, yb: 41.5, walk: 84, off: 17, dir: -1 },
  { x: 6.0, ya: 8.4, yb: 16.2, walk: 64, off: 33, dir: 1 },
];
const EGRET_CYCLE = 52;
const EGRET_FLY = 9;
function egretState(k: number, seconds: number): { x: number; y: number; alt: number; flying: boolean; facing: number; peck: boolean } {
  const e = EGRETS[k] ?? EGRETS[0]!;
  const t = (((seconds + e.off * 3) % EGRET_CYCLE) + EGRET_CYCLE) % EGRET_CYCLE;
  const wt = seconds + e.off;
  const u = (((wt / e.walk) % 1) + 1) % 1;
  const tri = u < 0.5 ? u * 2 : 2 - u * 2;
  const y = e.ya + (e.yb - e.ya) * tri;
  const facingWalk = u < 0.5 ? 1 : -1;
  if (t > EGRET_CYCLE - EGRET_FLY) {
    const f = (t - (EGRET_CYCLE - EGRET_FLY)) / EGRET_FLY;
    const a = f * Math.PI * 2;
    const dx = Math.sin(a) * 4.5 * e.dir;
    const dy = (1 - Math.cos(a)) * -1.6;
    const alt = Math.sin(f * Math.PI) * 2.4;
    return { x: e.x + dx, y: y + dy, alt, flying: true, facing: Math.cos(a) * e.dir >= 0 ? 1 : -1, peck: false };
  }
  return { x: e.x, y, alt: 0, flying: false, facing: facingWalk, peck: Math.sin(wt * 0.9 + k) > 0.75 };
}
function drawEgret(c: CanvasRenderingContext2D, k: number, d: DrawCtx, flyingLayer: boolean): void {
  const st = egretState(k, d.seconds);
  if (st.flying !== flyingLayer) return;
  const x = Math.round(st.x * T);
  const y = Math.round(st.y * T);
  const f = st.facing;
  if (st.flying) {
    // 影子在水面上
    blob(c, x, y + 2, 6, 1.5, 'rgba(0,0,0,0.18)');
    const by = y - Math.round(st.alt * T) - 10;
    const flap = Math.sin(d.seconds * 9 + k);
    px(c, '#f6f6f2', x - 4, by, 9, 3);
    // 翅膀（上下拍）
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(x - 2, by + 1);
    c.lineTo(x - 11, by - 5 * flap);
    c.lineTo(x - 6, by + 2);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(x + 2, by + 1);
    c.lineTo(x + 11, by - 5 * flap);
    c.lineTo(x + 6, by + 2);
    c.closePath();
    c.fill();
    // 縮著的脖子、頭、黃色的嘴、往後伸的腳
    px(c, '#f6f6f2', x + f * 5 - (f < 0 ? 2 : 0), by - 1, 3, 2);
    px(c, '#e8c43a', x + f * 8 - (f < 0 ? 2 : 0), by, 3, 1);
    px(c, '#2a2a2a', x - f * 6 - 1, by + 2, 3, 1);
    return;
  }
  // 水裡的漣漪
  const rp = (d.seconds * 0.8 + k) % 1;
  c.strokeStyle = `rgba(255,255,255,${0.45 * (1 - rp)})`;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(x, y + 1, 4 + rp * 6, 1 + rp * 1.5, 0, 0, Math.PI * 2);
  c.stroke();
  // 細長的黑腳
  px(c, '#2a2a2a', x - 1, y - 6, 1, 7);
  px(c, '#2a2a2a', x + 1, y - 6, 1, 7);
  // 身體
  blob(c, x, y - 9, 5, 3, '#f6f6f2');
  px(c, '#d8d8d0', x - f * 5 - 1, y - 8, 3, 2);
  // 脖子（S 形）＋頭＋嘴
  if (st.peck) {
    px(c, '#f6f6f2', x + f * 4, y - 9, 2, 5);
    px(c, '#f6f6f2', x + f * 5, y - 5, 3, 2);
    px(c, '#e8c43a', x + f * 7 + (f < 0 ? -1 : 1), y - 3, 2, 3);
  } else {
    px(c, '#f6f6f2', x + f * 3, y - 14, 2, 5);
    px(c, '#f6f6f2', x + f * 4, y - 17, 2, 3);
    px(c, '#f6f6f2', x + f * 4, y - 19, 3, 2);
    px(c, '#2a2a2a', x + f * 5, y - 19, 1, 1);
    px(c, '#e8c43a', x + f * 6 + (f < 0 ? -2 : 1), y - 18, 3, 1);
  }
}

// ── 客運站（候車亭、站牌）＋每隔一陣子一台客運進站、停一下、再開走 ──
const BUS = SX.busStop;
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(BUS.x * T);
  const by = Math.round(BUS.line * T);
  const x0 = cx - 30;
  const x1 = cx + 30;
  px(c, 'rgba(0,0,0,0.22)', x0, by - 1, x1 - x0, 3);
  // 後面的玻璃牆、長椅
  px(c, 'rgba(190,220,235,0.55)', x0 + 2, by - 34, x1 - x0 - 4, 22);
  px(c, '#7a8088', x0 + 2, by - 12, x1 - x0 - 4, 1);
  px(c, '#8a5a32', x0 + 8, by - 12, 36, 3);
  px(c, '#5a5d66', x0 + 10, by - 9, 2, 7);
  px(c, '#5a5d66', x0 + 40, by - 9, 2, 7);
  // 路線圖（白板）
  px(c, '#f4f1e8', x1 - 16, by - 32, 12, 16);
  for (let k = 0; k < 5; k += 1) px(c, ['#3a7be0', '#e25a4a', '#2bb673'][k % 3] ?? '#3a7be0', x1 - 14, by - 30 + k * 3, 8, 1);
  // 柱子、屋頂
  px(c, '#4a4f58', x0, by - 40, 3, 40);
  px(c, '#4a4f58', x1 - 3, by - 40, 3, 40);
  px(c, '#2f5a8a', x0 - 4, by - 44, x1 - x0 + 8, 5);
  px(c, '#5a8ac0', x0 - 4, by - 44, x1 - x0 + 8, 1);
  // 站牌：「三峽」
  px(c, '#4a4f58', x1 + 6, by - 46, 2, 46);
  px(c, '#1f5fa8', x1 + 1, by - 58, 13, 14);
  px(c, '#ffffff', x1 + 2, by - 57, 11, 1);
  text(c, '三峽', x1 + 7.5, by - 50.5, '#ffffff', `900 5px ${FONT_TC}`);
  text(c, '客運', x1 + 7.5, by - 46.5, '#cfe0f6', `700 4px ${FONT_TC}`);
  if (d.night) px(c, 'rgba(255,250,220,0.5)', x0 + 4, by - 38, x1 - x0 - 8, 2);
}
const BUS_CYCLE = 64;
const BUS_LEN = 84;
const BUS_Y = SX.road.y0 + 1.15;
function busX(seconds: number): number | null {
  const t = ((seconds % BUS_CYCLE) + BUS_CYCLE) % BUS_CYCLE;
  const stopX = BUS.x * T - BUS_LEN / 2 + 4;
  const startX = -BUS_LEN - 20;
  const endX = W + 20;
  const inT = 12;
  const wait = 14;
  const outT = 12;
  if (t < inT) {
    const f = t / inT;
    const e = 1 - (1 - f) * (1 - f);
    return startX + (stopX - startX) * e;
  }
  if (t < inT + wait) return stopX;
  if (t < inT + wait + outT) {
    const f = (t - inT - wait) / outT;
    return stopX + (endX - stopX) * f * f;
  }
  return null;
}
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const bx = busX(d.seconds);
  if (bx === null) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const x0 = Math.round(bx);
  const by = Math.round(BUS_Y * T + 9);
  px(c, 'rgba(0,0,0,0.28)', x0 + 2, by - 1, BUS_LEN, 4);
  // 車身（白底、藍綠色的條紋）
  px(c, '#f2f2ee', x0, by - 30, BUS_LEN, 26);
  px(c, '#1f8a7a', x0, by - 12, BUS_LEN, 5);
  px(c, '#2f5fa8', x0, by - 8, BUS_LEN, 3);
  px(c, '#d8d8d2', x0, by - 31, BUS_LEN, 2);
  // 車窗
  for (let x = x0 + 6; x < x0 + BUS_LEN - 14; x += 12) {
    px(c, '#2a3a4a', x, by - 26, 10, 9);
    px(c, 'rgba(255,255,255,0.3)', x + 1, by - 25, 3, 2);
  }
  // 車頭（往東）擋風玻璃、路線牌
  px(c, '#2a3a4a', x0 + BUS_LEN - 10, by - 28, 8, 14);
  px(c, '#111', x0 + BUS_LEN - 26, by - 30, 16, 4);
  text(c, '三峽', x0 + BUS_LEN - 18, by - 28, '#ffb84a', `900 4px ${FONT_TC}`);
  // 車門
  px(c, '#3a4a5a', x0 + BUS_LEN - 24, by - 22, 10, 16);
  // 輪子
  for (const wx of [x0 + 12, x0 + BUS_LEN - 18]) {
    px(c, '#15171f', wx, by - 5, 10, 6);
    px(c, '#8a8f98', wx + 3, by - 3, 4, 2);
  }
  c.restore();
  if (d.night) {
    lights.push({ x: x0 + BUS_LEN + 12, y: by - 8, r: 34, color: 'rgba(255, 245, 200, 0.5)' });
    lights.push({ x: x0 + BUS_LEN / 2, y: by - 20, r: 40, color: 'rgba(230, 240, 255, 0.35)' });
  }
}

// ── 座位 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = SANXIA_SEATS[i];
  if (!s) return;
  const cx = Math.round(s.x * T);
  const by = Math.round(s.y * T);
  if (i < 3) {
    // 廟埕的花崗石椅（背對畫面坐，面向祖師廟）：厚石板＋兩隻雕成獅腳的石墩
    px(c, 'rgba(0,0,0,0.25)', cx - 15, by + 1, 30, 4);
    px(c, '#8f897d', cx - 12, by - 3, 6, 5);
    px(c, '#8f897d', cx + 6, by - 3, 6, 5);
    px(c, '#6e695f', cx - 11, by + 1, 4, 1);
    px(c, '#6e695f', cx + 7, by + 1, 4, 1);
    px(c, '#b3ad9f', cx - 15, by - 9, 30, 7);
    px(c, '#d8d2c4', cx - 15, by - 9, 30, 2);
    px(c, '#8f897d', cx - 15, by - 3, 30, 1);
    px(c, '#a39d90', cx - 15, by - 9, 1, 7);
    px(c, '#a39d90', cx + 14, by - 9, 1, 7);
    return;
  }
  if (i < 6) {
    // 拱廊下靠著後牆的木長凳（面向老街）
    px(c, 'rgba(0,0,0,0.22)', cx - 12, by + 1, 24, 2);
    px(c, '#6a4428', cx - 12, by - 5, 24, 4);
    px(c, '#9a6a3e', cx - 12, by - 5, 24, 1);
    px(c, '#4a2e1a', cx - 10, by - 1, 2, 3);
    px(c, '#4a2e1a', cx + 8, by - 1, 2, 3);
    px(c, '#4a2e1a', cx - 10, by - 12, 2, 7);
    px(c, '#4a2e1a', cx + 8, by - 12, 2, 7);
    px(c, '#7a4e2e', cx - 12, by - 13, 24, 3);
    return;
  }
  if (i < 9) {
    // 河岸長椅（面向三峽溪，往西坐）：一張張分開的木長椅，椅背在東邊、兩頭有鐵扶手
    const top = by - 12;
    const len = 22;
    px(c, 'rgba(0,0,0,0.22)', cx - 6, top + 3, 16, len);
    // 鐵腳
    px(c, '#3a3d45', cx - 6, top + len - 2, 2, 4);
    px(c, '#3a3d45', cx + 3, top + len - 2, 2, 4);
    // 座板（一條條往南北的木條）
    px(c, '#8a5a32', cx - 7, top, 12, len);
    for (let x = cx - 7; x < cx + 5; x += 3) px(c, '#a8703f', x, top, 1, len);
    px(c, '#6a4428', cx - 7, top + len - 2, 12, 2);
    // 椅背（立在東邊，比座板高）
    px(c, '#3a3d45', cx + 6, top - 8, 2, len + 8);
    px(c, '#8a5a32', cx + 5, top - 10, 4, len + 4);
    px(c, '#b5804a', cx + 5, top - 10, 1, len + 4);
    px(c, '#6a4428', cx + 8, top - 10, 1, len + 4);
    // 扶手（兩頭）
    for (const y of [top - 1, top + len - 4]) {
      px(c, '#2a2d35', cx - 7, y, 15, 2);
      px(c, '#4a4d55', cx - 7, y, 15, 1);
    }
    return;
  }
  // 藍染工坊的工作桌（人背對畫面坐，桌子在前面）：桌上有摺好的布、染好的手帕、橡皮筋、一碗染液
  const ty = by - 12;
  px(c, 'rgba(0,0,0,0.2)', cx - 14, ty + 5, 28, 3);
  px(c, '#9a6a3e', cx - 14, ty - 10, 28, 10);
  px(c, '#b8844e', cx - 14, ty - 10, 28, 1);
  px(c, '#6a4428', cx - 14, ty, 28, 3);
  px(c, '#4a2e1a', cx - 13, ty + 3, 2, 4);
  px(c, '#4a2e1a', cx + 11, ty + 3, 2, 4);
  const k = i - 9;
  px(c, '#f2efe6', cx - 11, ty - 8, 9, 6);
  for (let j = 0; j < 3; j += 1) px(c, INDIGO, cx - 11 + j * 3, ty - 8 + ((j + k) % 2) * 2, 2, 2);
  px(c, k === 1 ? '#2c4f8e' : INDIGO, cx + 1, ty - 9, 8, 5);
  px(c, '#e8eef8', cx + 3, ty - 7, 2, 1);
  blob(c, cx + 10, ty - 4, 3, 2, '#e8e2d0');
  blob(c, cx + 10, ty - 4, 2, 1, INDIGO_DARK);
  for (let j = 0; j < 3; j += 1) px(c, ['#e8503a', '#f2c14e', '#2bb673'][j] ?? '#e8503a', cx - 1 + j * 2, ty - 2, 1, 1);
  // 小板凳
  px(c, '#6a4428', cx - 5, by - 3, 10, 3);
  px(c, '#4a2e1a', cx - 4, by, 2, 2);
  px(c, '#4a2e1a', cx + 2, by, 2, 2);
}

// 廟埕的鴿子：一小群在地上啄來啄去，偶爾跳一下（用時間算的）
const PIGEONS: [number, number][] = [
  [23.4, 18.6], [24.2, 19.2], [23.0, 19.6], [31.2, 21.4], [30.4, 21.9], [31.8, 22.2], [36.6, 23.0], [19.6, 21.2],
];
function drawPigeon(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [bx, byt] = PIGEONS[k] ?? [0, 0];
  const t = d.seconds + k * 1.7;
  const wander = Math.sin(t * 0.21 + k) * 0.5;
  const x = Math.round((bx + wander) * T);
  const by = Math.round(byt * T);
  const hop = Math.max(0, Math.sin(t * 1.3 + k * 2)) > 0.97 ? 2 : 0;
  const f = Math.cos(t * 0.21 + k) >= 0 ? 1 : -1;
  const peck = Math.sin(t * 2.6 + k) > 0.6;
  px(c, 'rgba(0,0,0,0.2)', x - 3, by, 7, 1);
  px(c, '#e8905a', x - 1, by - 1 - hop, 1, 1);
  px(c, '#e8905a', x + 1, by - 1 - hop, 1, 1);
  px(c, '#8a8e9a', x - 3, by - 5 - hop, 7, 4);
  px(c, '#6e7280', x - f * 3 - (f > 0 ? 1 : 0), by - 5 - hop, 2, 2);
  px(c, '#a8acb8', x - 2, by - 5 - hop, 4, 1);
  const hx = x + f * 3 - (f < 0 ? 1 : 0);
  const hy = peck ? by - 3 - hop : by - 7 - hop;
  px(c, '#5a7a8a', hx, hy + 1, 2, 2);
  px(c, '#6e7280', hx, hy, 2, 2);
  px(c, '#e8905a', hx + (f > 0 ? 2 : -1), hy + 1, 1, 1);
}

// 廟埕的大花盆（圓圓的陶盆、修剪過的小樹）
const POTS: [number, number][] = [[15.8, 17.2], [15.8, 23.2], [38.8, 17.2]];
function drawPot(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 9, by - 1, 18, 3);
  c.fillStyle = '#9a5a38';
  c.beginPath();
  c.moveTo(cx - 9, by - 12);
  c.lineTo(cx + 9, by - 12);
  c.lineTo(cx + 6, by);
  c.lineTo(cx - 6, by);
  c.closePath();
  c.fill();
  px(c, '#b8744a', cx - 9, by - 13, 18, 2);
  px(c, '#e8c060', cx - 6, by - 8, 12, 1);
  for (const [dx, dy, r, col] of [[0, -22, 8, '#3f7442'], [-5, -17, 5, '#4a8046'], [5, -18, 5, '#2f5f38'], [0, -27, 5, '#5a9a52']] as const) blob(c, cx + dx, by + dy, r, r * 0.8, col);
  px(c, '#5c3d22', cx - 1, by - 14, 2, 3);
}

// 老街入口的石碑（直的花崗石，刻「三峽老街」）
const STELE = { x: 52.6, y: 29.6 };
function drawStele(c: CanvasRenderingContext2D): void {
  const cx = Math.round(STELE.x * T);
  const by = Math.round(STELE.y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 9, by - 1, 18, 3);
  px(c, GRANITE_DARK, cx - 9, by - 5, 18, 5);
  px(c, '#a8a296', cx - 7, by - 44, 14, 39);
  px(c, '#c9c3b6', cx - 7, by - 44, 2, 39);
  px(c, '#8f897c', cx + 6, by - 44, 1, 39);
  px(c, '#a8a296', cx - 8, by - 46, 16, 3);
  ['三', '峽', '老', '街'].forEach((ch, k) => text(c, ch, cx, by - 38 + k * 8.5, '#7a2a1e', `900 7px ${SERIF_TC}`));
}

// ── 組成 CityScene 用的資料 ──
const STREET_LAMPS: [number, number][] = [[17.2, 34.4], [25, 34.4], [33, 34.4], [41, 34.4], [49, 34.4], [54.6, 34.4]];
const PROM_LAMPS: [number, number][] = [[14.2, 10.6], [14.2, 31.6], [14.2, 37.6], [3.8, 12.6], [3.8, 30.6]];
const BAMBOO: [number, number][] = [[0.6, 9.6], [0.8, 16.4], [0.5, 25.4], [0.8, 33.6], [0.6, 37.4]];
const WEST_TREES: [number, number][] = [[1, 13], [0.9, 29.6], [0.9, 43.9], [0.8, 23.2]];
const GARDEN_TREES: [number, number][] = [[39.4, 8.4], [39.6, 10.4], [12.9, 8.6], [54.7, 8.2], [54.6, 26.2]];
const SQUARE_TREES: [number, number][] = [[52.4, 36.8], [36.8, 36.6]];
const PLANTERS: [number, number][] = [[29.6, 36.4], [44, 36.4]];
function drawPlanter(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 13, by, 26, 3);
  px(c, BRICK, cx - 12, by - 8, 24, 8);
  px(c, BRICK_LIGHT, cx - 12, by - 8, 24, 1);
  for (let x2 = cx - 10; x2 < cx + 11; x2 += 4) blob(c, x2, by - 10, 3, 3, x2 % 8 ? '#4a8046' : '#5a9a52');
  for (let k = 0; k < 4; k += 1) px(c, ['#e8503a', '#f2c14e', '#ff8ad0', '#f4f1e8'][k] ?? '#e8503a', cx - 8 + k * 5, by - 12, 2, 2);
}

const props: CityProp[] = [
  { y: -200, draw: (c, d) => drawOutside(c, d) },
  { y: -100, draw: (c, d) => drawWater(c, d) },
  ...EGRETS.map((_, k): CityProp => ({ y: 20, sortY: (d) => egretState(k, d.seconds).y, draw: (c, d) => drawEgret(c, k, d, false) })),
  ...EGRETS.map((_, k): CityProp => ({ y: 999, draw: (c, d) => drawEgret(c, k, d, true) })),
  { y: SX.temple.line, draw: (c, d) => drawTemple(c, d) },
  { y: SX.burner.y, draw: (c, d) => drawBurner(c, d.seconds) },
  { y: SX.furnace.y, draw: (c, d) => drawFurnace(c, d.seconds) },
  ...POSTS.map(([, y], k): CityProp => ({ y, draw: (c, d) => drawPost(c, k, d) })),
  { y: BOARD.y, draw: (c) => drawBoard(c) },
  { y: DY.line, draw: (c) => drawDye(c) },
  ...VATS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawVat(c, x, y, d) })),
  ...RACKS.map((_, k): CityProp => ({ y: DY.rackY, draw: (c, d) => drawRack(c, k, d) })),
  { y: BR.y0 + 0.1, draw: (c) => drawBridgeNorth(c) },
  { y: BR.y1 + 0.05, draw: (c, d) => drawBridgeSouth(c, d) },
  ...BRIDGE_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawBridgeLamp(c, x, y, d.night) })),
  ...ROW_SHOPS.map((s): CityProp => ({ y: SX.street.line - ARCADE_DEPTH, draw: (c, d) => drawShopMain(c, s, d) })),
  ...ROW_SHOPS.map((s): CityProp => ({ y: SX.street.line + 0.05, draw: (c) => drawShopColumns(c, s) })),
  ...STREET_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawOldLamp(c, x, y, d.night) })),
  ...PROM_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawOldLamp(c, x, y, d.night) })),
  ...BAMBOO.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawBamboo(c, x, y, d, k) })),
  ...WEST_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawTree(c, x, y, i) })),
  ...GARDEN_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawTree(c, x, y, i + 4) })),
  ...SQUARE_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawTree(c, x, y, i + 1) })),
  ...PLANTERS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPlanter(c, x, y) })),
  { y: BANYAN.y, draw: (c, d) => drawBanyan(c, d) },
  ...PIGEONS.map(([, y], k): CityProp => ({ y, draw: (c, d) => drawPigeon(c, k, d) })),
  ...POTS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPot(c, x, y) })),
  { y: STELE.y, draw: (c) => drawStele(c) },
  { y: BUS.line, draw: (c, d) => drawBusStop(c, d) },
  { y: BUS_Y, draw: (c, d) => drawBus(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 北邊的山、三峽溪（長福橋可以走）、西岸竹林
function blocked(x: number, y: number): boolean {
  if (y < SX.hillLine) return true;
  if (x < SX.westPath.x0 - 0.2) return true;
  if (x > SX.westPath.x1 + 0.35 && x < SX.river.x1 + 0.3) {
    if (y > BR.y0 + 0.2 && y < BR.y1 - 0.1) return false;
    if (y > SX.road.y0 + 0.1 && y < SX.road.y1 - 0.1) return false;
    return true;
  }
  return false;
}
const solid: Rect[] = [
  // 祖師廟、廟東邊的花園＋藍染工坊
  r(SX.temple.x0 + 0.2, SX.hillLine, SX.temple.x1 - 0.2, SX.temple.line - 0.15),
  r(SX.temple.x1 - 0.2, SX.hillLine, SX.W, DY.line - 0.2),
  // 廟埕上的天公爐、金爐、燈籠柱、解說牌
  r(SX.burner.x - 0.95, SX.burner.y - 0.55, SX.burner.x + 0.95, SX.burner.y + 0.1),
  r(SX.furnace.x - 0.7, SX.furnace.y - 0.4, SX.furnace.x + 0.7, SX.furnace.y + 0.05),
  ...POSTS.map(([x, y]) => r(x - 0.25, y - 0.35, x + 0.25, y + 0.05)),
  r(BOARD.x - 0.85, BOARD.y - 0.3, BOARD.x + 0.85, BOARD.y + 0.05),
  // 藍染：染缸、竹架的腳、工作桌
  ...VATS.map(([x, y]) => r(x - 0.6, y - 0.5, x + 0.6, y + 0.05)),
  ...RACKS.flatMap(([a, b]) => [r(a - 0.4, DY.rackY - 0.3, a + 0.4, DY.rackY + 0.05), r(b - 0.4, DY.rackY - 0.3, b + 0.4, DY.rackY + 0.05)]),
  ...DYE_SEAT_X.map((x) => r(x - 0.85, DYE_SEAT_Y - 1.35, x + 0.85, DYE_SEAT_Y - 0.6)),
  // 老街的街屋（拱廊可以走進去）、拱廊前面的柱子
  r(SX.street.rowX0, SX.plaza.y1, SX.street.rowX1, SX.street.line - ARCADE_DEPTH + 0.05),
  ...ROW_SHOPS.flatMap((s) => columnXs(s).map((x) => r(s.x0 + x / T - 0.05, SX.street.line - 0.3, s.x0 + (x + COL_W) / T + 0.05, SX.street.line + 0.05))),
  // 橋頭的燈柱
  ...BRIDGE_LAMPS.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.05)),
  // 老街燈、樹、花台、榕樹、候車亭
  ...[...STREET_LAMPS, ...PROM_LAMPS].map(([x, y]) => r(x - 0.2, y - 0.3, x + 0.2, y + 0.05)),
  ...[...GARDEN_TREES, ...SQUARE_TREES, ...WEST_TREES].map(([x, y]) => r(x - 0.3, y - 0.3, x + 0.3, y + 0.1)),
  ...PLANTERS.map(([x, y]) => r(x - 0.8, y - 0.5, x + 0.8, y + 0.05)),
  r(BANYAN.x - 0.9, BANYAN.y - 0.4, BANYAN.x + 0.9, BANYAN.y + 0.05),
  ...POTS.map(([x, y]) => r(x - 0.5, y - 0.4, x + 0.5, y + 0.05)),
  r(STELE.x - 0.55, STELE.y - 0.35, STELE.x + 0.55, STELE.y + 0.05),
  r(BUS.x - 1.9, BUS.line - 0.4, BUS.x - 1.6, BUS.line + 0.05),
  r(BUS.x + 1.6, BUS.line - 0.4, BUS.x + 2.3, BUS.line + 0.05),
];

lights.push(
  ...TEMPLE_LANTERNS.map(([x, y, big]) => ({ x, y: y + 6, r: big ? 44 : 32, color: 'rgba(255, 150, 90, 0.55)' })),
  ...POSTS.map(([x, y]) => ({ x: x * T, y: y * T - 30, r: 40, color: 'rgba(255, 150, 90, 0.55)' })),
  { x: SX.burner.x * T, y: SX.burner.y * T - 30, r: 34, color: 'rgba(255, 170, 90, 0.45)' },
  { x: SX.furnace.x * T, y: SX.furnace.y * T - 15, r: 28, color: 'rgba(255, 150, 60, 0.5)' },
  ...ROW_SHOPS.flatMap((s) => shopLanternPts(s).map(([x, y]) => ({ x, y: y + 6, r: 28, color: 'rgba(255, 160, 90, 0.5)' }))),
  ...ROW_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: (SX.street.line - 0.8) * T, r: 56, color: 'rgba(255, 215, 150, 0.4)' })),
  ...ROW_SHOPS.flatMap((s) => bayEdges(s).map((b) => ({ x: s.x0 * T + b.cx, y: SX.street.line * T - SHOP_H + 37, r: 12, color: 'rgba(255, 220, 150, 0.5)' }))),
  ...[0.12, 0.3, 0.51, 0.72, 0.9].map((k) => ({ x: DY.x0 * T + DYE_W * k, y: DY.line * T - 24, r: 18, color: 'rgba(255, 220, 150, 0.45)' })),
  { x: TEMPLE_X0 + TEMPLE_W / 2, y: SX.temple.line * T - 60, r: 90, color: 'rgba(255, 180, 110, 0.3)' },
  ...STREET_LAMPS.flatMap(([x, y]) => [-7, 7].map((dx) => ({ x: x * T + dx, y: y * T - 36, r: 34, color: 'rgba(255, 235, 170, 0.55)' }))),
  ...PROM_LAMPS.flatMap(([x, y]) => [-7, 7].map((dx) => ({ x: x * T + dx, y: y * T - 36, r: 30, color: 'rgba(255, 235, 170, 0.5)' }))),
  ...BRIDGE_LAMPS.map(([x, y]) => ({ x: x * T, y: y * T - 29, r: 30, color: 'rgba(255, 235, 170, 0.55)' })),
  { x: PAV_X0 + 12, y: (BR.y1 + 0.05) * T - 40, r: 26, color: 'rgba(255, 150, 90, 0.5)' },
  { x: PAV_X1 - 12, y: (BR.y1 + 0.05) * T - 40, r: 26, color: 'rgba(255, 150, 90, 0.5)' },
  { x: ((DY.x0 + DY.x1) / 2) * T, y: DY.line * T - 20, r: 70, color: 'rgba(255, 210, 150, 0.4)' },
  { x: BUS.x * T, y: BUS.line * T - 30, r: 44, color: 'rgba(230, 240, 255, 0.5)' },
  ...PLAZA_SEAT_X.map((x) => ({ x: x * T, y: PLAZA_SEAT_Y * T - 10, r: 22, color: 'rgba(255, 200, 140, 0.25)' })),
  ...DYE_SEAT_X.map((x) => ({ x: x * T, y: DYE_SEAT_Y * T - 24, r: 26, color: 'rgba(255, 220, 160, 0.35)' })),
  ...RIVER_SEAT_Y.map((y) => ({ x: RIVER_SEAT_X * T, y: y * T - 10, r: 22, color: 'rgba(255, 220, 160, 0.3)' })),
  ...ARCADE_SEAT_X.map((x) => ({ x: x * T, y: ARCADE_SEAT_Y * T - 12, r: 24, color: 'rgba(255, 210, 150, 0.35)' })),
);
staticLights = lights.length;

export const SANXIA: CityDef = {
  id: 'sanxia',
  line: 'tra',
  W: SX.W,
  H: SX.H,
  title: { 'zh-TW': '三峽 · 祖師廟與老街', 'en-US': 'Sanxia · Zushi Temple & Old Street' },
  stop: { 'zh-TW': '三峽（鶯歌站轉客運）', 'en-US': 'Sanxia (bus via Yingge)' },
  emoji: '🛕',
  station: {
    x: BUS.x,
    y: BUS.line - 0.4,
    name: { 'zh-TW': '三峽客運站', 'en-US': 'Sanxia Bus Stop' },
    arrive: { x: BUS.x + 3.6, y: BUS.line - 1.2 },
  },
  background: '#3a4a3c',
  soundscape: 'market',
  paintGround: paintSanxiaGround,
  props,
  solid,
  blocked,
  seats: SANXIA_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: SANXIA_SHOPS,
  fortune: {
    at: r(SX.temple.door - 1.8, SX.temple.line, SX.temple.door + 1.8, SX.temple.line + 1.5),
    label: { x: SX.temple.door, y: SX.temple.line + 0.9 },
    title: { 'zh-TW': '清水祖師廟 · 求籤', 'en-US': 'Zushi Temple · Fortune' },
    hint: { 'zh-TW': '跟清水祖師說說想問的事，擲筊之後再抽一支籤。', 'en-US': 'Tell Master Qingshui your question, toss the moon blocks, then draw a stick.' },
    draw: { 'zh-TW': '求籤', 'en-US': 'Draw' },
    again: { 'zh-TW': '再求一支', 'en-US': 'Draw again' },
    fortunes: [
      { rank: { 'zh-TW': '上上籤', 'en-US': 'Supreme luck' }, text: { 'zh-TW': '一根龍柱要雕很久很久，你今天刻下的每一筆都算數。', 'en-US': 'A single dragon column takes ages to carve — every stroke you make today counts.' } },
      { rank: { 'zh-TW': '大吉', 'en-US': 'Great luck' }, text: { 'zh-TW': '像藍染一樣，一次一次浸下去，顏色才會越來越深。', 'en-US': 'Like indigo dye — dip after dip, the colour keeps getting deeper.' } },
      { rank: { 'zh-TW': '中吉', 'en-US': 'Fair luck' }, text: { 'zh-TW': '過了長福橋就是對岸，難題也是，一步一步走過去。', 'en-US': 'Cross the bridge and you’re on the other bank. Hard problems too — one step at a time.' } },
      { rank: { 'zh-TW': '上籤', 'en-US': 'Good luck' }, text: { 'zh-TW': '白鷺鷥站在溪裡一動也不動，等到魚來才出手。專心等，機會就來了。', 'en-US': 'The egret stands perfectly still until the fish comes. Stay focused and your chance will come.' } },
      { rank: { 'zh-TW': '小吉', 'en-US': 'Small luck' }, text: { 'zh-TW': '累了吃一個金牛角、喝一杯碧螺春，再拚一顆番茄鐘。', 'en-US': 'Tired? A golden ox-horn and a cup of Biluochun, then one more pomodoro.' } },
      { rank: { 'zh-TW': '吉', 'en-US': 'Luck' }, text: { 'zh-TW': '祖師廟蓋了幾十年還在慢慢做，大事慢慢來沒關係，別停就好。', 'en-US': 'The temple has been under construction for decades. Big things can take time — just don’t stop.' } },
    ],
  },
  infos: [
    {
      at: r(SX.temple.x0, SX.temple.line - 11, SX.temple.x1, SX.temple.line - 1.6),
      title: { 'zh-TW': '三峽清水祖師廟', 'en-US': 'Sanxia Qingshui Zushi Temple' },
      text: {
        'zh-TW': '祭祀清水祖師（北宋福建安溪的高僧），清朝乾隆年間由安溪移民創建，又叫「長福巖」，是三峽的信仰中心。廟曾經幾次毀損重建，現在看到的是戰後開始的第三次重建：大量用石雕、銅雕、木雕，光是前殿就有一整排雕得非常細的龍柱和花鳥柱，屋頂一層層的燕尾脊又高又尖，被稱為「東方藝術殿堂」。重建一做就是幾十年，到現在都還在慢慢完成。地圖上的廟是簡化過的樣子。',
        'en-US': 'Dedicated to Master Qingshui, a Song-dynasty monk from Anxi in Fujian, the temple was founded by Anxi settlers in the Qianlong era of the Qing dynasty and is also called Changfu Yan. It has been damaged and rebuilt several times; what you see is the third rebuilding, begun after the war, lavished with carved stone, cast bronze and carved wood — the front hall alone has a row of intricately carved dragon and flower-and-bird columns, and the stacked swallowtail ridges sweep high and sharp. It is nicknamed the “Palace of Oriental Art”. The work has gone on for decades and is still not quite finished. The map shows a simplified version.',
      },
    },
    {
      at: r(BOARD.x - 1, BOARD.y - 2.4, BOARD.x + 1, BOARD.y),
      title: { 'zh-TW': '李梅樹與祖師廟', 'en-US': 'Li Mei-shu and the Temple' },
      text: {
        'zh-TW': '李梅樹是土生土長的三峽人，留學日本學西畫，是台灣很重要的前輩畫家，常畫三峽的風景和家鄉的人。戰後他接下祖師廟重建的工作，把畫家的眼光帶進廟宇：找來雕刻師傅和美術學校的學生一起做，石雕、銅雕、木雕都講究到極致，一直主持到他過世。三峽也有李梅樹紀念館，可以看他的畫。',
        'en-US': 'Li Mei-shu was born and raised in Sanxia, studied Western painting in Japan and became one of Taiwan’s most important painters, often painting Sanxia’s scenery and people. After the war he took charge of rebuilding the temple and brought an artist’s eye to it, working with master carvers and art students and pushing the stone, bronze and wood carving to extraordinary detail. He led the work until his death. There is also a Li Mei-shu Memorial Gallery in Sanxia showing his paintings.',
      },
    },
    {
      at: r(SX.street.rowX0 + 6, SX.street.line - 6, SX.street.rowX1, SX.street.line - ARCADE_DEPTH),
      title: { 'zh-TW': '三峽老街（民權街）', 'en-US': 'Sanxia Old Street (Minquan St.)' },
      text: {
        'zh-TW': '三峽舊名「三角湧」，因為三峽溪、橫溪和大漢溪在這裡會合。以前靠河運，樟腦、茶葉、染布都從這裡運出去，街上很熱鬧。老街兩旁是一整排紅磚街屋，一樓是拱廊（亭仔腳），可以遮雨遮太陽；屋頂上的山牆是巴洛克式的，有店號、花草的裝飾。整修以後成了觀光老街，現在賣金牛角、藍染、茶葉和古早味童玩。',
        'en-US': 'Sanxia’s old name was “Sanjiaoyong” — the place where three rivers (the Sanxia, Hengxi and Dahan) meet. River transport once carried camphor, tea and dyed cloth out from here, and the street was bustling. It is lined with red-brick shophouses whose ground floors form an arcade (tingzijiao) against sun and rain, topped with Baroque-style gables bearing shop names and floral reliefs. Restored as a tourist street, it now sells golden ox-horn bread, indigo cloth, tea and old-time toys.',
      },
    },
    {
      at: r(BR.x0, BR.y0 - 3.4, BR.x1, 23.2),
      title: { 'zh-TW': '長福橋 · 三峽溪', 'en-US': 'Changfu Bridge · Sanxia River' },
      text: {
        'zh-TW': '長福橋在祖師廟旁邊跨過三峽溪，只給行人走，站在橋上可以看到祖師廟和老街，也是拍三峽的經典角度。三峽溪的水比較淺，河邊常看到白鷺鷥站在水裡等魚。（地圖上把橋畫成紅色的拱橋、中間加了一座涼亭，跟實景不完全一樣。）',
        'en-US': 'Changfu Bridge crosses the Sanxia River right beside the temple. It is for pedestrians only, and from the deck you can see both the temple and the old street — the classic Sanxia view. The river is shallow, and egrets often stand in the water waiting for fish. (The map draws it as a red arched bridge with a pavilion in the middle, which is not exactly how it looks.)',
      },
    },
    {
      at: r(DY.x0, DY.line - 4.4, DY.x1, DY.rackY),
      title: { 'zh-TW': '三峽藍染', 'en-US': 'Sanxia Indigo Dyeing' },
      text: {
        'zh-TW': '三峽的山坡以前種很多大菁（做藍色染料的植物），溪水又乾淨，清代到日治時期染布業很興盛，「三角湧染」很有名。後來化學染料出現，染坊慢慢沒落；近幾十年地方上重新把藍染技術找回來，現在可以在工坊自己動手：用橡皮筋、夾子把布綁起來，泡進染缸、拿出來氧化，一次一次顏色越來越深，最後解開就是白色的花紋。染好的布會掛在竹竿上曬。',
        'en-US': 'Sanxia’s hillsides once grew plenty of indigo plants, and with clean river water the dyeing trade flourished from the Qing to the Japanese era — “Sanjiaoyong dye” was well known. Synthetic dyes later killed the trade, but in recent decades locals revived the craft, and today you can try it yourself at a workshop: bind the cloth with rubber bands and clips, dip it in the vat, let it oxidise, and repeat until the blue is deep. Untie it to reveal white patterns, then hang it on the bamboo poles to dry.',
      },
    },
    {
      at: r(ROW_SHOPS[0]!.x0, SX.street.line - 6, ROW_SHOPS[0]!.x1, SX.street.line - ARCADE_DEPTH),
      title: { 'zh-TW': '金牛角 · 碧螺春', 'en-US': 'Golden Ox-Horn Bread · Biluochun Tea' },
      text: {
        'zh-TW': '到三峽老街一定會看到「金牛角」：做成牛角形狀的麵包，表面烤得金黃，咬起來有嚼勁、帶奶油香，是三峽最有名的伴手禮。三峽也是台灣綠茶的產地，最有名的是碧螺春，茶葉捲曲、泡起來清爽帶一點甜，在老街的茶行可以試喝。',
        'en-US': 'You can’t miss the “golden ox-horn” on Sanxia Old Street: bread rolled into a horn shape, baked golden, chewy and buttery — the town’s most famous souvenir. Sanxia is also a green-tea area, best known for Biluochun, with curly leaves and a light, slightly sweet taste; the tea shops on the street will let you try a cup.',
      },
    },
  ],
  labels: [
    { x: SX.temple.door, y: PLAZA_SEAT_Y + 1.0, text: { 'zh-TW': '🪨 廟埕石椅', 'en-US': '🪨 Temple plaza seats' }, color: '#fde68a' },
    { x: ARCADE_SEAT_X[1] ?? 29.7, y: SX.street.line + 1.4, text: { 'zh-TW': '🧱 亭仔腳長凳', 'en-US': '🧱 Arcade benches' }, color: '#fca5a5' },
    { x: RIVER_SEAT_X + 0.6, y: RIVER_SEAT_Y[0]! - 1.6, text: { 'zh-TW': '🌊 河岸長椅', 'en-US': '🌊 Riverside bench' }, color: '#bae6fd' },
    { x: DYE_SEAT_X[1] ?? 47.8, y: DYE_SEAT_Y + 1.1, text: { 'zh-TW': '🎨 藍染工作桌', 'en-US': '🎨 Indigo dye tables' }, color: '#93c5fd' },
  ],
  walkers: [
    { x0: 15.4, y0: 32.2, x1: 55, y1: 32.2, count: 4 },
    { x0: 15.4, y0: 33.4, x1: 55, y1: 33.4, count: 2 },
    { x0: 15.4, y0: 17.6, x1: 55, y1: 17.6, count: 2 },
    { x0: 13.6, y0: 7.4, x1: 13.6, y1: 43.4, count: 2 },
    { x0: 2.6, y0: 7.4, x1: 2.6, y1: 43.4, count: 1 },
    { x0: 1.8, y0: 20.2, x1: 13.4, y1: 20.2, count: 1 },
    { x0: 20, y0: 35.6, x1: 55, y1: 35.6, count: 2 },
    { x0: 15.4, y0: 43.2, x1: 55, y1: 43.2, count: 1 },
  ],
  traffic: [{ y: SX.road.y1 - 0.9, dir: -1, x0: 0, x1: SX.W, count: 2 }],
  xmasTree: { x: 24, y: 36.8 },
  lunarSpot: { x: 31.4, y: 35.6, w: 6 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點廟埕石椅、亭仔腳長凳、河岸長椅或藍染工作桌坐下專注 · 在祖師廟大門前按 E 求籤 · 走到老街的店門口買金牛角、碧螺春、豆花 · 點地標看介紹 · 客運站搭車回鶯歌',
    'en-US': 'WASD / arrows to move · click a plaza seat, an arcade bench, the riverside bench or an indigo dye table to focus · press E at the temple door to draw a fortune · walk up to the shops for golden ox-horn bread, Biluochun tea and tofu pudding · click landmarks for info · the bus stop takes you back to Yingge',
  },
  hintTouch: {
    'zh-TW': '點石椅、長凳、河岸長椅或工作桌坐下專注 · 在廟門口求籤 · 走到店門口買東西 · 點地標看介紹 · 客運站',
    'en-US': 'Tap a seat, bench or dye table to focus · draw a fortune at the temple · visit the shops · tap landmarks · bus stop',
  },
};
