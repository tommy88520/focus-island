// 平溪 · 十分老街的美術：平溪的山（山坡上的鐵皮屋）、十分車站（小站房、月台、站名牌）、北邊一排店面（鐵皮雨遮、招牌、
// 店裡一疊疊的天燈、烤雞翅、烤香腸，雨遮下掛著彩色天燈）、穿過老街的單線鐵軌（平溪線的小火車每 90 秒開過、停十分車站）、
// 南邊一排店的鐵皮屋頂和天燈架、礦車、河邊石階、基隆河（水會流）、靜安吊橋（門型橋塔、吊索）、十分瀑布（寬寬的簾幕、水花、
// 水氣、白天的彩虹）、觀瀑台、花生捲冰淇淋攤車；天燈從老街慢慢往上飄（晚上會亮）。最後組成 CityScene 用的 SHIFEN。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { DECK_BENCH, ICECREAM_CART, NORTH_SHOPS, PLATFORM_BENCH, SF, SHIFEN_SEATS, SHIFEN_SHOPS, STREET_BENCH_N, STREET_BENCH_S, type ShifenShopKind } from './shifen';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, text, glow, cached, blit, drawBench, drawFoodCart, drawLamp } from './cityArt';
import { drawLantern } from './kyotoArt';
import { starTrain } from './artKit';
import { eventNow } from 'src/pages/index/eventClock';
import { blueLantern, starTrainCall } from 'src/pages/index/secrets';

const RAIL_A = SF.rail.y0 * T + 9;
const RAIL_B = SF.rail.y1 * T - 9;
const WATER = '#4f9a92';
const WATER_DARK = '#3d827c';

// ── 地面（畫一次）──
function slabs(c: CanvasRenderingContext2D, r: Rect, base: string, joint: string, rand: () => number, size = 12): void {
  px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += size * 0.75, row += 1) {
    px(c, joint, r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
    for (let x = r.x0 * T + (row % 2) * (size / 2); x < r.x1 * T; x += size) {
      px(c, joint, Math.round(x), Math.round(y), 1, Math.round(size * 0.75));
      if (rand() < 0.25) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)', Math.round(x) + 1, Math.round(y) + 1, size - 1, Math.round(size * 0.75) - 1);
    }
  }
}

function waterRect(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  const g = c.createLinearGradient(0, y0 * T, 0, y1 * T);
  g.addColorStop(0, WATER);
  g.addColorStop(1, WATER_DARK);
  c.fillStyle = g;
  c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
  const n = Math.floor((x1 - x0) * (y1 - y0) * 1.2);
  for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,60,60,0.15)', Math.floor(x0 * T + rand() * (x1 - x0) * T), Math.floor(y0 * T + rand() * (y1 - y0) * T), 4 + Math.floor(rand() * 6), 1);
}

// 河邊的石頭（圓圓的灰石）
function rock(c: CanvasRenderingContext2D, x: number, y: number, r: number, rand: () => number): void {
  c.fillStyle = rand() < 0.5 ? '#8f8a80' : '#a29c90';
  c.beginPath();
  c.ellipse(x, y, r * 1.3, r, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.22)';
  c.beginPath();
  c.ellipse(x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.35, 0, 0, Math.PI * 2);
  c.fill();
}

function treeBlob(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

export function paintShifenGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1921);
  const W = SF.W * T;
  const nl = SF.northLine * T;
  // 天空
  const sky = c.createLinearGradient(0, 0, 0, 4 * T);
  sky.addColorStop(0, '#8cc2e6');
  sky.addColorStop(1, '#e0f0f4');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, nl);
  // 平溪的山：遠的藍綠、近的深綠，山上一團團的樹
  const ridge = (base: number, amp: number, color: string, seed: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, nl);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x * 0.009 + seed) * Math.cos(x * 0.023 + seed * 1.7)) - Math.abs(Math.sin(x * 0.04 + seed)) * amp * 0.2);
    c.lineTo(W, nl);
    c.closePath();
    c.fill();
  };
  ridge(2.8 * T, 22, '#a3bfc6', 0.6);
  // 山谷裡的薄霧
  for (let i = 0; i < 40; i += 1) {
    c.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.3})`;
    c.beginPath();
    c.ellipse(rand() * W, 2.6 * T + rand() * 12, 18 + rand() * 26, 3 + rand() * 2, 0, 0, Math.PI * 2);
    c.fill();
  }
  ridge(4.2 * T, 30, '#6f9c76', 2.2);
  for (let i = 0; i < 90; i += 1) treeBlob(c, rand() * W, 3.6 * T + rand() * 2 * T, 3 + rand() * 4, rand() < 0.5 ? '#628f6a' : '#7aa880');
  ridge(5.8 * T, 26, '#4c7f52', 5.3);
  px(c, '#467a4c', 0, 6.4 * T, W, nl - 6.4 * T);
  for (let i = 0; i < 260; i += 1) treeBlob(c, rand() * W, 5.4 * T + rand() * (nl - 5.4 * T), 4 + rand() * 6, ['#3d7044', '#4f8a52', '#5a9a5a', '#34643c'][Math.floor(rand() * 4)] ?? '#3d7044');
  // 山坡上的鐵皮屋（白牆、紅藍鐵皮屋頂）
  for (const [hx, hy] of [[3, 5.6], [10.5, 6.2], [17, 5.2], [24, 6.4], [31.5, 5.4], [38, 6.1], [45.5, 5.5], [52, 6.3]] as const) {
    const x = hx * T;
    const y = hy * T;
    px(c, '#ece6d8', x, y, 18, 10);
    px(c, 'rgba(0,0,0,0.12)', x, y + 8, 18, 2);
    px(c, ['#b5553f', '#4f7fa8', '#8a8f96'][Math.floor(rand() * 3)] ?? '#8a8f96', x - 2, y - 4, 22, 5);
    px(c, '#5a6a7a', x + 4, y + 3, 4, 3);
    px(c, '#5a6a7a', x + 11, y + 3, 4, 3);
  }

  // 月台（車站前）：水泥地磚、白線、黃色的警戒線
  slabs(c, { x0: SF.platform.x0, y0: SF.northLine, x1: SF.platform.x1, y1: SF.rail.y0 }, '#cbc5b7', '#b6af9f', rand, 10);
  px(c, '#e8e2d2', SF.platform.x0 * T, SF.rail.y0 * T - 3, SF.platform.x1 * T, 3);
  px(c, '#f2c53a', SF.platform.x0 * T, SF.rail.y0 * T - 8, SF.platform.x1 * T, 3);
  for (let x = SF.platform.x0 * T; x < SF.platform.x1 * T; x += 4) px(c, '#d8a820', x, SF.rail.y0 * T - 8, 1, 3);
  // 老街北邊的步道（舊水泥地）
  slabs(c, { x0: SF.platform.x1, y0: SF.northLine, x1: SF.W, y1: SF.rail.y0 }, '#c2b8a4', '#ada28c', rand, 14);
  for (let i = 0; i < 120; i += 1) px(c, 'rgba(70,55,40,0.12)', Math.floor(SF.platform.x1 * T + rand() * (W - SF.platform.x1 * T)), Math.floor(nl + rand() * (SF.rail.y0 * T - nl)), 3, 2);
  // 鐵軌：碎石道床、枕木、兩條鐵軌（單線，老街的人就走在鐵軌上）
  const ry0 = SF.rail.y0 * T;
  const ry1 = SF.rail.y1 * T;
  px(c, '#8f877b', 0, ry0, W, ry1 - ry0);
  for (let i = 0; i < 900; i += 1) px(c, rand() < 0.5 ? '#7d766b' : '#a29a8c', Math.floor(rand() * W), Math.floor(ry0 + rand() * (ry1 - ry0)), 2, 1);
  px(c, 'rgba(0,0,0,0.18)', 0, ry0, W, 2);
  for (let x = 2; x < W; x += 7) {
    px(c, '#5e4630', x, ry0 + 5, 4, ry1 - ry0 - 9);
    px(c, '#77593d', x, ry0 + 5, 1, ry1 - ry0 - 9);
  }
  for (const y of [RAIL_A, RAIL_B]) {
    px(c, '#d2d6dc', 0, y, W, 1);
    px(c, '#6a6e76', 0, y + 1, W, 2);
  }
  px(c, 'rgba(0,0,0,0.12)', 0, ry1 - 2, W, 2);
  // 南邊：步道、西南角的小廣場、南邊一排店的地面（被屋頂蓋住）、河邊的步道
  slabs(c, { x0: SF.southRow.x0, y0: SF.rail.y1, x1: SF.W, y1: SF.southWalkY1 + 0.2 }, '#c2b8a4', '#ada28c', rand, 14);
  slabs(c, { x0: SF.plaza.x0, y0: SF.rail.y1, x1: SF.plaza.x1, y1: SF.river.y0 }, '#c9bea8', '#b2a68e', rand, 12);
  // 廣場西邊的草地
  px(c, '#6d9a52', 0, 16.6 * T, 2.6 * T, 4.2 * T);
  for (let i = 0; i < 60; i += 1) px(c, rand() < 0.5 ? '#5f8c48' : '#82ae62', Math.floor(rand() * 2.6 * T), Math.floor(16.6 * T + rand() * 4.2 * T), 2, 2);
  px(c, '#6b6258', SF.southRow.x0 * T, (SF.southWalkY1 + 0.2) * T, (SF.W - SF.southRow.x0) * T, (SF.southLine - SF.southWalkY1 - 0.2) * T);
  slabs(c, { x0: SF.alley.x0, y0: SF.southWalkY1, x1: SF.alley.x1, y1: SF.southLine }, '#bdb3a0', '#a89d88', rand, 10);
  slabs(c, { x0: SF.plaza.x1, y0: SF.southLine, x1: SF.W, y1: SF.river.y0 }, '#bfb5a2', '#aa9f8a', rand, 14);
  // 礦車的短鐵軌
  px(c, '#5e4630', 6.4 * T, 18.5 * T - 2, 4.6 * T, 3);
  for (let x = 6.4 * T; x < 11 * T; x += 6) px(c, '#5e4630', x, 18.5 * T - 6, 3, 10);
  px(c, '#a0a6ae', 6.4 * T, 18.5 * T - 5, 4.6 * T, 1);
  px(c, '#a0a6ae', 6.4 * T, 18.5 * T + 2, 4.6 * T, 1);

  // 基隆河：由西往東流，東邊一路寬到十分瀑布的瀑布頂
  waterRect(c, 0, SF.river.y0, SF.W, SF.river.y1, rand);
  waterRect(c, SF.falls.x0, SF.river.y1, SF.W, SF.falls.crest, rand);
  // 北岸的石砌河堤
  px(c, '#8a8478', 0, SF.river.y0 * T - 3, W, 4);
  for (let x = 0; x < W; x += 9) px(c, '#6f6a60', x, SF.river.y0 * T - 3, 1, 4);
  // 河邊的石階：一階一階往下到水邊（踏面淺、踢面深、一塊塊石頭），兩邊有石砌的擋牆
  const st = SF.steps;
  for (let y = st.y0 * T, k = 0; y < st.y1 * T + 8; y += 8, k += 1) {
    const sx0 = st.x0 * T + 6;
    const sw = (st.x1 - st.x0) * T - 12;
    const under = y >= st.y1 * T;
    px(c, under ? '#8fb0a6' : '#d2cab8', sx0, y, sw, 5);
    px(c, under ? 'rgba(255,255,255,0.25)' : '#e4ddcc', sx0, y, sw, 1);
    px(c, under ? '#5f8a80' : '#8a8273', sx0, y + 5, sw, 3);
    for (let x = sx0 + 6 + (k % 2) * 7; x < sx0 + sw; x += 15) px(c, under ? 'rgba(40,70,70,0.3)' : '#aaa290', x, y, 1, 5);
  }
  for (const x of [st.x0 * T, st.x1 * T - 6]) {
    px(c, '#9a9282', x, st.y0 * T - 4, 6, (st.y1 - st.y0) * T + 10);
    px(c, '#b8b0a0', x, st.y0 * T - 4, 6, 2);
    for (let y = st.y0 * T; y < st.y1 * T + 6; y += 6) px(c, '#7a7264', x, y, 6, 1);
  }
  for (let x = st.x0 * T + 8; x < st.x1 * T - 8; x += 9) px(c, 'rgba(255,255,255,0.45)', x, st.y1 * T + 15, 5, 1);
  // 河裡的大石頭（基隆河上游有很多壺穴、圓石）
  for (const [rx, ry, rr] of [[1.4, 26.8, 6], [20.6, 23.4, 5], [24.2, 27.2, 7], [9, 27.1, 5], [33.4, 23.6, 4], [46, 23.3, 5], [18, 27.3, 4], [27.4, 23.2, 4]] as const) rock(c, rx * T, ry * T, rr, rand);
  // 南岸：森林地面
  px(c, '#5e8c4a', 0, SF.river.y1 * T, SF.falls.x0 * T, (SF.H - SF.river.y1) * T);
  for (let i = 0; i < 700; i += 1) px(c, ['#527e40', '#6d9a55', '#4a7238', '#7aa862'][Math.floor(rand() * 4)] ?? '#527e40', Math.floor(rand() * SF.falls.x0 * T), Math.floor(SF.river.y1 * T + rand() * (SF.H - SF.river.y1) * T), 2, 2);
  for (let x = 0; x < SF.falls.x0 * T; x += 10) rock(c, x + rand() * 6, SF.river.y1 * T + 1, 3 + rand() * 2, rand);
  // 瀑布頂西邊的岩岸
  for (let y = SF.river.y1 * T; y < SF.falls.poolY1 * T; y += 7) rock(c, SF.falls.x0 * T - 2 + rand() * 4, y + 3, 4 + rand() * 2, rand);

  // 十分瀑布：兩邊的岩壁（傾斜的岩層）、中間的水簾底色
  const f = SF.falls;
  px(c, '#7d7466', f.x0 * T - 6, f.crest * T, (SF.W - f.x0) * T + 6, (f.poolY0 - f.crest) * T);
  c.save();
  c.beginPath();
  c.rect(f.x0 * T - 6, f.crest * T, (SF.W - f.x0) * T + 6, (f.poolY0 - f.crest) * T);
  c.clip();
  for (let k = -40; k < 80; k += 1) {
    c.strokeStyle = k % 2 ? 'rgba(60,52,44,0.35)' : 'rgba(170,160,140,0.25)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(f.x0 * T + k * 9, f.crest * T);
    c.lineTo(f.x0 * T + k * 9 + 30, f.poolY0 * T);
    c.stroke();
  }
  c.restore();
  const cg = c.createLinearGradient(0, f.crest * T, 0, f.poolY0 * T);
  cg.addColorStop(0, '#cfe8ea');
  cg.addColorStop(1, '#eef8f8');
  c.fillStyle = cg;
  c.fillRect(f.curtainX0 * T, f.crest * T, (f.curtainX1 - f.curtainX0) * T, (f.poolY0 - f.crest) * T);
  for (let x = f.curtainX0 * T; x < f.curtainX1 * T; x += 2) px(c, rand() < 0.5 ? 'rgba(120,180,190,0.35)' : 'rgba(255,255,255,0.5)', x, f.crest * T, 1, (f.poolY0 - f.crest) * T);
  // 水簾邊緣不整齊：兩側有細細的小水流
  for (const x of [f.x0 + 0.8, f.x0 + 1.6, f.curtainX1 + 0.6, f.curtainX1 + 1.5]) px(c, 'rgba(230,245,245,0.8)', x * T, f.crest * T + 6, 3, (f.poolY0 - f.crest) * T - 6);
  // 瀑布頂的岩唇
  px(c, '#6a6256', f.x0 * T, f.crest * T - 2, (SF.W - f.x0) * T, 3);
  // 水潭
  const pg = c.createLinearGradient(0, f.poolY0 * T, 0, f.poolY1 * T);
  pg.addColorStop(0, '#9fd2cc');
  pg.addColorStop(0.35, '#5aa59c');
  pg.addColorStop(1, '#3f8a82');
  c.fillStyle = pg;
  c.fillRect((f.x0 - 0.4) * T, f.poolY0 * T, (SF.W - f.x0 + 0.4) * T, (f.poolY1 - f.poolY0) * T);
  for (let y = f.poolY0 * T + 2; y < f.poolY1 * T; y += 6) rock(c, (f.x0 - 0.4) * T + rand() * 3, y, 4 + rand() * 2, rand);
  for (const [rx, ry, rr] of [[31, 36.4, 6], [54.6, 36.2, 7], [36, 38.6, 4], [50, 38.8, 5]] as const) rock(c, rx * T, ry * T, rr, rand);

  // 過橋往南的石板步道、瀑布公園入口的小廣場
  slabs(c, { x0: SF.path.x0, y0: SF.river.y1, x1: SF.path.x1, y1: SF.park.y0 }, '#b9ae98', '#a09480', rand, 10);
  slabs(c, { x0: 9.6, y0: SF.park.y0, x1: SF.falls.x0, y1: SF.park.y1 }, '#c8bda6', '#b1a58e', rand, 12);
  // 觀瀑台：木棧板
  const dy0 = f.poolY1 * T;
  px(c, '#a6784a', (f.x0 - 0.6) * T, dy0, (SF.W - f.x0 + 0.6) * T, (SF.H - f.poolY1) * T);
  for (let y = dy0; y < SF.H * T; y += 5) px(c, '#8a6038', (f.x0 - 0.6) * T, y + 4, (SF.W - f.x0 + 0.6) * T, 1);
  for (let y = dy0, row = 0; y < SF.H * T; y += 5, row += 1) for (let x = (f.x0 - 0.6) * T + (row % 3) * 13; x < W; x += 40) px(c, '#8a6038', x, y, 1, 4);
  px(c, 'rgba(0,0,0,0.2)', (f.x0 - 0.6) * T, dy0, (SF.W - f.x0 + 0.6) * T, 2);

  // 靜安吊橋的橋面（木板），水面上的影子
  const b = SF.bridge;
  px(c, 'rgba(10,40,40,0.35)', b.x0 * T + 5, SF.river.y0 * T, (b.x1 - b.x0) * T, (SF.river.y1 - SF.river.y0) * T);
  px(c, '#8a6a46', b.x0 * T, (b.y0 + 0.4) * T, (b.x1 - b.x0) * T, (b.y1 - b.y0 - 0.6) * T);
  for (let y = (b.y0 + 0.4) * T; y < (b.y1 - 0.2) * T; y += 4) px(c, '#6e5234', b.x0 * T, y, (b.x1 - b.x0) * T, 1);
  px(c, '#c9c2b2', b.x0 * T, (b.y0 + 0.4) * T, 2, (b.y1 - b.y0 - 0.6) * T);
  px(c, '#c9c2b2', b.x1 * T - 2, (b.y0 + 0.4) * T, 2, (b.y1 - b.y0 - 0.6) * T);
}

// ── 會動的：天燈、火車的燈要在晚上加亮（每一幀先清掉，再由火車、天燈放進來）──
const lights: CityDef['lights'] = [];
let staticLights = 0;
function resetDynamicLights(): void {
  lights.length = staticLights;
}

// ── 天燈：上寬下窄的紙燈，左右兩面不同顏色（四色天燈），下面一圈鐵絲和火 ──
const LANTERN_PAIRS: [string, string][] = [
  ['#e8402e', '#f6c945'],
  ['#f6c945', '#ff8fb8'],
  ['#e8402e', '#e8402e'],
  ['#4f8fe0', '#f6c945'],
  ['#ff8fb8', '#e8402e'],
  ['#f6c945', '#f6c945'],
  ['#9a6ad6', '#4f8fe0'],
  ['#f08a2a', '#e8402e'],
];
function skyLantern(c: CanvasRenderingContext2D, x: number, y: number, s: number, cols: [string, string], night: boolean, alpha = 1, words = true): void {
  const h = 18 * s;
  const wt = 14 * s;
  const wb = 10 * s;
  const top = y - h;
  c.save();
  c.globalAlpha = alpha;
  const half = (side: -1 | 1, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (side * wb) / 2, y);
    c.lineTo(x + (side * wt) / 2, top + 4 * s);
    c.quadraticCurveTo(x + (side * wt) / 2, top, x, top);
    c.closePath();
    c.fill();
  };
  half(-1, cols[0]);
  half(1, cols[1]);
  // 右半邊暗一點（立體感）、左邊亮邊
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + wb / 2, y);
  c.lineTo(x + wt / 2, top + 4 * s);
  c.quadraticCurveTo(x + wt / 2, top, x, top);
  c.closePath();
  c.fill();
  if (night) {
    // 晚上：裡面的火把整個紙燈照亮
    c.fillStyle = 'rgba(255,190,80,0.55)';
    c.beginPath();
    c.moveTo(x - wb / 2, y);
    c.lineTo(x + wb / 2, y);
    c.lineTo(x + wt / 2, top + 4 * s);
    c.quadraticCurveTo(x, top - 1, x - wt / 2, top + 4 * s);
    c.closePath();
    c.fill();
  }
  px(c, 'rgba(0,0,0,0.25)', Math.round(x), Math.round(top + 1), 1, Math.max(1, Math.round(h - 1)));
  // 寫在上面的願望（毛筆字）
  if (words && s > 0.55) {
    for (let k = 0; k < 3; k += 1) {
      px(c, 'rgba(30,20,20,0.7)', Math.round(x - wt * 0.32), Math.round(top + (5 + k * 4) * s), Math.max(1, Math.round(3 * s)), 1);
      px(c, 'rgba(30,20,20,0.7)', Math.round(x + wt * 0.12), Math.round(top + (6 + k * 4) * s), Math.max(1, Math.round(3 * s)), 1);
    }
  }
  // 下緣的鐵絲圈、火
  px(c, '#3a2a20', Math.round(x - wb / 2), Math.round(y - 1), Math.max(2, Math.round(wb)), 1);
  px(c, night ? '#fff2a0' : '#ff9a2a', Math.round(x - 1), Math.round(y - 3 * s), 2, Math.max(1, Math.round(2 * s)));
  c.restore();
}

// 放天燈的人：鐵軌南邊三組，兩個人一組雙手把天燈舉過頭（捧 HOLD 秒），放手那一刻天燈開始往上飄
const LAUNCH_SPOTS = [
  { x: 23.4, period: 13, off: 0 },
  { x: 36.2, period: 14, off: 4.7 },
  { x: 49.6, period: 15, off: 9.1 },
];
const HOLDER_Y = 16;
const HOLD = 5;
const LANTERN_LIFE = 38;
const HELD_S = 1.2;
const HAND_Y = HOLDER_Y * T - 18;
function launchPhase(j: number, seconds: number): { n: number; t: number } {
  const sp = LAUNCH_SPOTS[j] ?? LAUNCH_SPOTS[0];
  if (!sp) return { n: 0, t: 0 };
  const s = seconds + sp.off + 1000;
  const n = Math.floor(s / sp.period);
  return { n, t: s - n * sp.period };
}
function lanternLook(j: number, n: number): { cols: [string, string]; drift: number } {
  const rand = seeded(n * 131 + j * 17 + 7);
  rand();
  const drift = (rand() - 0.45) * 90;
  return { cols: LANTERN_PAIRS[Math.floor(rand() * LANTERN_PAIRS.length)] ?? ['#e8402e', '#f6c945'], drift };
}

// 兩個人（面向畫面）；捧著的時候雙手舉高
function drawHolders(c: CanvasRenderingContext2D, j: number, d: DrawCtx): void {
  const sp = LAUNCH_SPOTS[j];
  if (!sp) return;
  const { t } = launchPhase(j, d.seconds);
  const holding = t < HOLD;
  const cx = Math.round(sp.x * T);
  const by = Math.round(HOLDER_Y * T);
  for (const side of [-1, 1] as const) {
    const seed = j * 7 + (side > 0 ? 3 : 0);
    const look = lookColors(seed % 5, (seed + 2) % 6, { body: seed % 2 });
    const frame = getAvatarFrame(look, 'down', 'idle');
    const x = cx + side * 9;
    px(c, 'rgba(0,0,0,0.25)', x - 5, by + 3, 10, 2);
    c.drawImage(frame, Math.round(x - frame.width / 2), by + 5 - frame.height);
    if (holding) {
      // 兩隻手往上伸到天燈下緣（內側的手直直往上，外側的手斜斜伸過去）
      const shoulder = by + 5 - frame.height + 13;
      c.strokeStyle = '#f2c9a0';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx + side * 5, shoulder);
      c.lineTo(cx + side * 5, HAND_Y + 1);
      c.moveTo(x + side * 5, shoulder);
      c.lineTo(cx + side * 7, HAND_Y - 1);
      c.stroke();
      px(c, look.shirt, cx + side * 5 - 1, shoulder - 1, 2, 3);
      px(c, look.shirt, x + side * 5 - 1, shoulder - 1, 2, 3);
    }
  }
}

function drawSkyLanterns(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, SF.W * T, SF.H * T);
  c.clip();
  LAUNCH_SPOTS.forEach((sp, j) => {
    const { n, t } = launchPhase(j, d.seconds);
    const x0 = sp.x * T;
    const draw = (x: number, y: number, s: number, cols: [string, string], alpha: number) => {
      if (d.night) glow(c, x, y - 9 * s, 26 * s + 6, '255, 170, 70', 0.4 * alpha);
      skyLantern(c, x, y, s, cols, d.night, alpha);
      if (d.night) lights.push({ x, y: y - 9 * s, r: 30 * s + 8, color: `rgba(255, 160, 60, ${(0.75 * alpha).toFixed(2)})` });
    };
    // 還捧在手上（點火、等熱氣把燈撐起來）
    if (t < HOLD) draw(x0, HAND_Y - Math.sin(t * 2.2) * 0.8, HELD_S, lanternLook(j, n).cols, 1);
    // 已經放手的（這一輪和前幾輪的）
    for (let k = 0; k * sp.period < LANTERN_LIFE + sp.period; k += 1) {
      const age = t - HOLD + k * sp.period;
      if (age < 0 || age > LANTERN_LIFE) continue;
      const look = lanternLook(j, n - k);
      const a = age / LANTERN_LIFE;
      const y = HAND_Y - (a * a * 0.55 + a * 0.45) * (HAND_Y + 3 * T);
      const x = x0 + Math.sin(age * 0.3 + j) * 8 * Math.min(1, age / 4) + look.drift * a;
      draw(x, y, HELD_S - 0.85 * a, look.cols, a > 0.8 ? (1 - a) / 0.2 : 1);
    }
  });
  c.restore();
}

// 偶爾飄過鐵軌上方的藍色天燈（星空鐵道的入口），和它叫下來的星空列車
function drawBlueLantern(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const lamp = blueLantern(eventNow());
  if (lamp) {
    const x = lamp.x * T;
    const y = lamp.y * T;
    glow(c, x, y - 11, 46, '120, 190, 255', 0.55 * lamp.a);
    // 灑在鐵軌上的一小片光：站在這裡等
    glow(c, x, 14.7 * T, 26, '150, 205, 255', 0.4 * lamp.a);
    skyLantern(c, x, y, 1.25, ['#4f9cf0', '#7cc4ff'], false, lamp.a, false);
    for (let k = 0; k < 6; k += 1) {
      const t = (d.seconds * 0.35 + k / 6) % 1;
      px(c, `rgba(220, 240, 255, ${(lamp.a * (1 - t)).toFixed(2)})`, x + 4 + t * 30, y - 8 + Math.sin(k * 2.1 + t * 4) * 6, 2, 2);
    }
    lights.push({ x, y: y - 11, r: 58, color: `rgba(120, 190, 255, ${(0.85 * lamp.a).toFixed(2)})` }, { x, y: 14.7 * T, r: 30, color: `rgba(150, 205, 255, ${(0.5 * lamp.a).toFixed(2)})` });
  }
  const call = starTrainCall();
  if (!call) return;
  // 從右上的天空滑下來，最後貼著鐵軌停在人的旁邊
  const e = 1 - Math.pow(1 - call.k, 2.2);
  const x = call.x * T + 26 + (1 - e) * 430;
  const y = SF.rail.y1 * T - 6 - (1 - e) * (1 - e) * 250;
  starTrain(c, x, y, 1.15, -(1 - e) * 0.5, d.seconds);
  for (const [dx, r2] of [[0, 60], [80, 70], [150, 70]] as const) lights.push({ x: x + dx, y: y - 18 - dx * (1 - e) * 0.5, r: r2, color: 'rgba(255, 226, 160, 0.6)' });
}

// ── 十分車站：小小的站房（米白牆、灰瓦斜屋頂、綠框窗、門口的站名） ──
function stationSprite(): HTMLCanvasElement {
  const w = Math.round((SF.station.x1 - SF.station.x0) * T);
  const h = 68;
  return cached('sf-station', w, h, (c) => {
    const wallTop = 30;
    px(c, '#efe7d2', 4, wallTop, w - 8, h - wallTop);
    px(c, '#9a948a', 4, h - 6, w - 8, 6);
    px(c, 'rgba(0,0,0,0.12)', 4, wallTop, w - 8, 3);
    // 屋頂：灰瓦，四坡
    c.fillStyle = '#5a6270';
    c.beginPath();
    c.moveTo(0, wallTop + 2);
    c.lineTo(16, 8);
    c.lineTo(w - 16, 8);
    c.lineTo(w, wallTop + 2);
    c.closePath();
    c.fill();
    for (let y = 10; y < wallTop; y += 3) px(c, '#4a5260', 2 + (wallTop - y) * 0.6, y, w - 4 - (wallTop - y) * 1.2, 1);
    px(c, '#3a404c', 0, wallTop, w, 3);
    px(c, '#7a8290', 16, 7, w - 32, 2);
    // 窗、門
    for (const x of [10, w - 30]) {
      px(c, '#3d6b4f', x - 1, 40, 22, 16);
      px(c, '#9fc7c9', x + 1, 42, 8, 12);
      px(c, '#9fc7c9', x + 11, 42, 8, 12);
      px(c, 'rgba(255,255,255,0.5)', x + 2, 43, 2, 4);
    }
    const cx = w / 2;
    px(c, '#3d6b4f', cx - 12, 40, 24, h - 46);
    px(c, '#b8dce0', cx - 10, 42, 9, h - 48);
    px(c, '#b8dce0', cx + 1, 42, 9, h - 48);
    // 站名（白底藍字）
    px(c, '#f8f6f0', cx - 26, 31, 52, 9);
    px(c, '#2a4a8a', cx - 26, 31, 52, 1);
    text(c, '十分車站', cx, 35.5, '#1f3a7a', `900 7px ${FONT_TC}`);
  });
}

// 月台上的站名牌：白底「十分」、拼音，下面一條往兩邊的站名（西邊平溪、東邊大華）
function drawStationBoard(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 20, by - 1, 40, 2);
  px(c, '#3d424c', cx - 16, by - 14, 2, 14);
  px(c, '#3d424c', cx + 14, by - 14, 2, 14);
  px(c, '#2a2e36', cx - 23, by - 37, 46, 24);
  px(c, '#fbfaf6', cx - 22, by - 36, 44, 22);
  text(c, '十分', cx, by - 29, '#15171f', `900 10px ${FONT_TC}`);
  text(c, 'Shifen', cx, by - 21.5, '#3a3d45', `700 5px ${FONT_TC}`);
  px(c, '#1f5fa8', cx - 22, by - 18, 44, 4);
  text(c, '◂平溪', cx - 12, by - 16, '#ffffff', `700 4px ${FONT_TC}`);
  text(c, '大華▸', cx + 12, by - 16, '#ffffff', `700 4px ${FONT_TC}`);
}

// ── 北邊的店面：兩三層的水泥老屋、鐵窗、二樓的招牌、鐵皮雨遮，一樓是店 ──
const SHOP_STYLE: Record<ShifenShopKind, { wall: string; awning: string; signBg: string; signFg: string }> = {
  lantern: { wall: '#e9dfc9', awning: '#c8102e', signBg: '#c8102e', signFg: '#ffe08a' },
  wing: { wall: '#efe3c2', awning: '#e8a020', signBg: '#f6c945', signFg: '#b0201a' },
  sausage: { wall: '#d9d6cc', awning: '#2a7a46', signBg: '#fbfaf6', signFg: '#c8102e' },
  souvenir: { wall: '#e6d2b8', awning: '#1f5fa8', signBg: '#1f3a5a', signFg: '#ffffff' },
  lantern2: { wall: '#efe6d6', awning: '#d97a1a', signBg: '#d8382a', signFg: '#ffffff' },
  tea: { wall: '#d8dfd6', awning: '#6a4a2a', signBg: '#4a3020', signFg: '#f4e2b8' },
};
const FLOOR_H = 17;
const GROUND_H = 28;
function shopHeight(floors: number): number {
  return 6 + floors * FLOOR_H + GROUND_H;
}
function shopSprite(i: number): HTMLCanvasElement {
  const s = NORTH_SHOPS[i] ?? NORTH_SHOPS[0];
  if (!s) throw new Error('no shop');
  const st = SHOP_STYLE[s.kind];
  const w = Math.round((s.x1 - s.x0) * T);
  const h = shopHeight(s.floors);
  return cached(`sf-shop-${i}`, w, h, (c) => {
    const rand = seeded(500 + i * 37);
    px(c, st.wall, 1, 4, w - 2, h - 4);
    // 女兒牆、雨水的髒痕
    px(c, 'rgba(0,0,0,0.15)', 1, 4, w - 2, 2);
    px(c, 'rgba(255,255,255,0.3)', 1, 2, w - 2, 2);
    for (let k = 0; k < 5; k += 1) px(c, 'rgba(60,50,40,0.08)', Math.floor(4 + rand() * (w - 10)), 6, 2 + Math.floor(rand() * 3), Math.floor(10 + rand() * 30));
    px(c, 'rgba(0,0,0,0.25)', 0, 0, 1, h);
    px(c, 'rgba(0,0,0,0.25)', w - 1, 0, 1, h);
    const upperBottom = h - GROUND_H;
    // 樓上的窗：鋁窗＋鐵窗花，有的掛衣服、擺盆栽、冷氣
    for (let f = 0; f < s.floors; f += 1) {
      const fy = 8 + f * FLOOR_H;
      if (f === s.floors - 1) break;
      for (let cx = 6; cx + 14 <= w - 4; cx += 19) {
        px(c, '#8d939c', cx - 1, fy, 16, 11);
        px(c, rand() < 0.5 ? '#86aab8' : '#a7c3cc', cx, fy + 1, 14, 9);
        px(c, 'rgba(255,255,255,0.4)', cx + 1, fy + 2, 3, 2);
        for (let k = 2; k < 14; k += 3) px(c, 'rgba(40,40,45,0.6)', cx + k, fy + 1, 1, 9);
        px(c, 'rgba(40,40,45,0.6)', cx, fy + 5, 14, 1);
        if (rand() < 0.35) px(c, '#e8e8ea', cx + 2, fy + 11, 9, 4);
        else if (rand() < 0.5) {
          px(c, '#8a5a32', cx + 1, fy + 10, 12, 2);
          px(c, '#4f8a3c', cx + 2, fy + 7, 4, 3);
          px(c, '#e8402e', cx + 8, fy + 8, 3, 2);
        }
      }
    }
    // 招牌（最下面一層樓的位置，橫的大招牌）
    const sy = upperBottom - FLOOR_H + 2;
    px(c, st.signBg, 3, sy, w - 6, 13);
    px(c, 'rgba(0,0,0,0.25)', 3, sy + 12, w - 6, 1);
    px(c, 'rgba(255,255,255,0.3)', 3, sy, w - 6, 1);
    text(c, s.sign, w / 2, sy + 6.5, st.signFg, `900 ${s.sign.length > 3 ? 8 : 9}px ${FONT_TC}`, 'center', w - 12);
    // 鐵皮雨遮（波浪板）
    px(c, st.awning, 0, upperBottom - 2, w, 7);
    for (let x = 0; x < w; x += 3) px(c, 'rgba(255,255,255,0.25)', x, upperBottom - 2, 1, 7);
    px(c, 'rgba(0,0,0,0.3)', 0, upperBottom + 5, w, 1);
    // 一樓的店：裡面暗暗的、貨架
    const gy = upperBottom + 6;
    px(c, '#3a2e26', 2, gy, w - 4, GROUND_H - 6);
    px(c, '#f2e2b8', 4, gy + 1, w - 8, 2);
    if (s.kind === 'lantern' || s.kind === 'lantern2') {
      // 一疊疊摺好的天燈、毛筆和墨汁的桌子
      for (let x = 5; x < w - 8; x += 8) {
        for (let y = gy + 4; y < gy + 15; y += 4) px(c, ['#e8402e', '#f6c945', '#ff8fb8', '#4f8fe0', '#f08a2a'][Math.floor(rand() * 5)] ?? '#e8402e', x, y, 6, 3);
      }
      px(c, '#8a5a32', 4, h - 9, w - 8, 3);
      px(c, '#fbfaf6', 8, h - 11, 12, 2);
      px(c, '#15171f', 22, h - 12, 3, 3);
      px(c, '#fbfaf6', w - 22, h - 11, 12, 2);
    } else if (s.kind === 'wing') {
      // 烤台上一排金黃的雞翅包飯
      px(c, '#9aa3b2', 4, h - 12, w - 8, 4);
      px(c, '#d6dae2', 4, h - 12, w - 8, 1);
      px(c, '#c9ccd6', 4, h - 8, w - 8, 8);
      for (let x = 8; x < w - 12; x += 9) {
        px(c, '#c87a2a', x, h - 16, 7, 4);
        px(c, '#e8a84a', x + 1, h - 16, 4, 1);
      }
      for (let x = 8; x < w - 8; x += 10) px(c, '#ffe9b0', x, gy + 6, 6, 6);
    } else if (s.kind === 'sausage') {
      // 炭火烤台上的香腸
      px(c, '#2a2a2e', 4, h - 12, w - 8, 4);
      for (let x = 6; x < w - 8; x += 4) px(c, rand() < 0.5 ? '#e8602a' : '#ff9a3a', x, h - 9, 2, 1);
      px(c, '#9aa3b2', 4, h - 8, w - 8, 8);
      for (let x = 8; x < w - 12; x += 6) px(c, '#9a2a24', x, h - 16, 3, 5);
      for (let x = 8; x < w - 8; x += 10) px(c, '#ffe9b0', x, gy + 6, 6, 6);
    } else if (s.kind === 'souvenir') {
      for (let x = 5; x < w - 8; x += 7) for (let y = gy + 4; y < h - 6; y += 6) px(c, ['#e8b830', '#c8102e', '#2a7a46', '#f4efe2', '#8a3aa8'][Math.floor(rand() * 5)] ?? '#e8b830', x, y, 5, 4);
    } else {
      // 茶館：木櫃台、茶杯
      px(c, '#6a4a2a', 4, h - 12, w - 8, 12);
      px(c, '#8a6a42', 4, h - 12, w - 8, 2);
      for (let x = 10; x < w - 10; x += 12) px(c, '#f4efe2', x, h - 15, 4, 3);
      for (let x = 6; x < w - 8; x += 9) px(c, '#c9a86a', x, gy + 5, 6, 7);
    }
    // 兩邊的柱子
    px(c, st.wall, 0, gy, 3, GROUND_H - 6);
    px(c, st.wall, w - 3, gy, 3, GROUND_H - 6);
  });
}

// 雨遮下掛的燈：天燈店掛一排彩色天燈，其他店掛兩顆紅燈籠
function drawShop(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const s = NORTH_SHOPS[i];
  if (!s) return;
  const by = SF.northLine * T;
  blit(c, shopSprite(i), s.x0 * T, by);
  px(c, 'rgba(0,0,0,0.15)', s.x0 * T, by, (s.x1 - s.x0) * T, 2);
  const ay = by - GROUND_H + 5;
  if (s.kind === 'lantern' || s.kind === 'lantern2') {
    const n = Math.floor((s.x1 - s.x0) * 1.1);
    for (let k = 0; k < n; k += 1) {
      const x = s.x0 * T + 8 + (k * ((s.x1 - s.x0) * T - 16)) / Math.max(1, n - 1);
      const sway = Math.sin(d.seconds * 1.2 + k + i) * 0.8;
      px(c, '#2a1a14', Math.round(x), ay, 1, 3);
      skyLantern(c, x + sway, ay + 15, 0.62, LANTERN_PAIRS[(k + i) % LANTERN_PAIRS.length] ?? ['#e8402e', '#f6c945'], d.night, 1, false);
    }
  } else {
    drawLantern(c, s.x0 * T + 7, ay + 2, '#d8382a', d.night);
    drawLantern(c, s.x1 * T - 7, ay + 2, '#d8382a', d.night);
  }
}

// ── 南邊一排店（店面朝河）：從老街這邊看到的是鐵皮屋頂，前面朝河那面有窗、雨遮、店 ──
const SOUTH_HOUSES: { x0: number; x1: number; roof: string; wall: string; awning: string; sign: string; front: string }[] = [
  { x0: 17, x1: 23.4, roof: '#8a8f96', wall: '#e8dcc4', awning: '#c8102e', sign: '天燈', front: '許願天燈' },
  { x0: 23.4, x1: 29, roof: '#7a5a48', wall: '#d9e0d6', awning: '#2a7a46', sign: '冰品', front: '冰淇淋' },
  { x0: 29, x1: SF.alley.x0, roof: '#5f7f8f', wall: '#f0d8c0', awning: '#d97a1a', sign: '民宿', front: '老街民宿' },
  { x0: SF.alley.x1, x1: 43, roof: '#9a6a4a', wall: '#e6e2d6', awning: '#1f5fa8', sign: '天燈', front: '天燈彩繪' },
  { x0: 43, x1: 49.6, roof: '#8a8f96', wall: '#efe3c2', awning: '#8a3aa8', sign: '小吃', front: '古早味' },
  { x0: 49.6, x1: 56, roof: '#6a7a6a', wall: '#e2d6c0', awning: '#c8102e', sign: '咖啡', front: '咖啡館' },
];
// 南邊的店：最上面是朝老街的招牌和雨遮（雨遮下掛小天燈、燈籠），中間是屋頂，下面是朝河的店面
const SOUTH_H = 57;
const SOUTH_AWNING = 15;
function southSprite(i: number): HTMLCanvasElement {
  const s = SOUTH_HOUSES[i] ?? SOUTH_HOUSES[0];
  if (!s) throw new Error('no house');
  const w = Math.round((s.x1 - s.x0) * T);
  return cached(`sf-south-${i}`, w, SOUTH_H, (c) => {
    const rand = seeded(900 + i * 53);
    const roofY = SOUTH_AWNING;
    const wallY = 25;
    // 屋頂（鐵皮波浪板，往南斜下去）
    px(c, s.roof, 0, roofY, w, wallY - roofY);
    for (let x = 1; x < w; x += 3) px(c, 'rgba(255,255,255,0.18)', x, roofY, 1, wallY - roofY);
    for (let k = 0; k < 3; k += 1) px(c, 'rgba(120,60,30,0.18)', Math.floor(rand() * (w - 12)), roofY + 2 + Math.floor(rand() * 4), 10, 3);
    px(c, 'rgba(0,0,0,0.35)', 0, wallY - 1, w, 2);
    // 朝老街的招牌（立在雨遮上）、鐵皮雨遮
    px(c, '#3a2e26', 4, 0, w - 8, 10);
    px(c, s.awning, 5, 1, w - 10, 8);
    px(c, 'rgba(255,255,255,0.3)', 5, 1, w - 10, 1);
    text(c, s.front, w / 2, 5.2, '#fff6d8', `900 7px ${FONT_TC}`, 'center', w - 16);
    px(c, '#e8e2d2', 0, 9, w, 6);
    for (let x = 0; x < w; x += 6) px(c, s.awning, x, 9, 3, 6);
    px(c, 'rgba(0,0,0,0.3)', 0, 14, w, 1);
    // 朝河的那面
    const fy = wallY;
    px(c, s.wall, 1, fy, w - 2, SOUTH_H - fy);
    for (let cx = 5; cx + 12 <= w - 4; cx += 16) {
      px(c, '#8d939c', cx - 1, fy + 3, 13, 9);
      px(c, '#9fc0c8', cx, fy + 4, 11, 7);
      for (let k = 2; k < 11; k += 3) px(c, 'rgba(40,40,45,0.55)', cx + k, fy + 4, 1, 7);
    }
    px(c, s.awning, 0, fy + 13, w, 5);
    for (let x = 0; x < w; x += 3) px(c, 'rgba(255,255,255,0.22)', x, fy + 13, 1, 5);
    px(c, '#3a2e26', 3, fy + 18, w - 6, SOUTH_H - fy - 18);
    px(c, '#fbfaf6', w / 2 - 10, fy + 19, 20, 6);
    text(c, s.sign, w / 2, fy + 22, s.awning, `900 5px ${FONT_TC}`);
    for (let x = 5; x < w - 6; x += 7) px(c, ['#e8402e', '#f6c945', '#ff8fb8', '#4f8fe0', '#c9a86a'][Math.floor(rand() * 5)] ?? '#e8402e', x, fy + 26, 5, 4);
    px(c, 'rgba(0,0,0,0.25)', 0, fy, 1, SOUTH_H - fy);
  });
}
// 雨遮下掛的小天燈和紅燈籠（輪流）
function drawSouthHouse(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const h = SOUTH_HOUSES[i];
  if (!h) return;
  const top = SF.southLine * T - SOUTH_H;
  blit(c, southSprite(i), h.x0 * T, SF.southLine * T);
  const y = top + SOUTH_AWNING;
  for (let x = h.x0 * T + 8, k = 0; x < h.x1 * T - 5; x += 14, k += 1) {
    px(c, '#2a1a14', Math.round(x), y, 1, 2);
    if (k % 2 === 0) drawLantern(c, Math.round(x), y + 3, '#d8382a', d.night);
    else skyLantern(c, x + Math.sin(d.seconds * 1.1 + k + i) * 0.6, y + 11, 0.45, LANTERN_PAIRS[(k + i * 3) % LANTERN_PAIRS.length] ?? ['#e8402e', '#f6c945'], d.night, 1, false);
  }
}

// 南邊步道上的天燈架（一格格擺著還沒放的天燈）
function drawLanternRack(c: CanvasRenderingContext2D, x: number, d: DrawCtx, seed: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(RACK_Y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 14, by - 1, 28, 2);
  px(c, '#6a4a2a', cx - 14, by - 22, 2, 22);
  px(c, '#6a4a2a', cx + 12, by - 22, 2, 22);
  px(c, '#6a4a2a', cx - 14, by - 12, 28, 2);
  px(c, '#6a4a2a', cx - 14, by - 23, 28, 2);
  for (let k = 0; k < 3; k += 1) {
    skyLantern(c, cx - 8 + k * 8, by - 13, 0.42, LANTERN_PAIRS[(seed + k) % LANTERN_PAIRS.length] ?? ['#e8402e', '#f6c945'], d.night, 1, false);
    skyLantern(c, cx - 8 + k * 8, by - 2, 0.42, LANTERN_PAIRS[(seed + k + 3) % LANTERN_PAIRS.length] ?? ['#e8402e', '#f6c945'], d.night, 1, false);
  }
}

// ── 平溪線的小火車：三節柴油客車（白色車身、藍色腰帶、橘色細線），每 90 秒來一班，停十分車站 ──
const TRAIN_CYCLE = 90;
const CAR_W = 3.4;
const TRAIN_LEN = CAR_W * 3 + 0.3;
const STOP_LEFT = 0.8;
// 回傳整列車的西端（格）；不在地圖上就 null。偶數班往西開（穿過老街進站），奇數班往東開（出站穿過老街）
function trainLeft(seconds: number): { left: number; dir: 1 | -1 } | null {
  const n = Math.floor(seconds / TRAIN_CYCLE);
  const t = seconds - n * TRAIN_CYCLE;
  if (n % 2 === 0) {
    if (t < 26) {
      const k = t / 26;
      return { left: STOP_LEFT + (SF.W + 0.5 - STOP_LEFT) * (1 - k) * (1 - k), dir: -1 };
    }
    if (t < 40) return { left: STOP_LEFT, dir: -1 };
    if (t < 47) {
      const k = (t - 40) / 7;
      return { left: STOP_LEFT - (STOP_LEFT + TRAIN_LEN + 0.5) * k * k, dir: -1 };
    }
    return null;
  }
  if (t < 8) {
    const k = t / 8;
    return { left: STOP_LEFT - (TRAIN_LEN + 0.5 + STOP_LEFT) * (1 - k) * (1 - k), dir: 1 };
  }
  if (t < 22) return { left: STOP_LEFT, dir: 1 };
  if (t < 50) {
    const k = (t - 22) / 28;
    return { left: STOP_LEFT + (SF.W + 0.5 - STOP_LEFT) * k * k, dir: 1 };
  }
  return null;
}

let trainAlpha = 1;
function drawTrain(c: CanvasRenderingContext2D, d: DrawCtx): void {
  // 星空列車來的時候，平溪線的火車淡出讓路
  trainAlpha = Math.max(0, Math.min(1, trainAlpha + (starTrainCall() ? -0.03 : 0.03)));
  const p = trainLeft(d.seconds);
  if (!p || trainAlpha === 0) return;
  c.save();
  c.globalAlpha = trainAlpha;
  c.beginPath();
  c.rect(0, 0, SF.W * T, SF.H * T);
  c.clip();
  const by = Math.round(RAIL_B + 4);
  const cw = Math.round(CAR_W * T);
  const x0 = Math.round(p.left * T);
  for (let k = 0; k < 3; k += 1) {
    const cx = x0 + k * (cw + 2);
    const front = (p.dir === 1 && k === 2) || (p.dir === -1 && k === 0);
    const back = (p.dir === 1 && k === 0) || (p.dir === -1 && k === 2);
    px(c, 'rgba(0,0,0,0.25)', cx, by, cw, 3);
    // 台車（轉向架）、車輪
    for (const bx of [cx + 6, cx + cw - 18]) {
      px(c, '#2b2d33', bx, by - 5, 12, 4);
      px(c, '#15171f', bx + 1, by - 2, 4, 3);
      px(c, '#15171f', bx + 7, by - 2, 4, 3);
    }
    // 車身
    px(c, '#f4f2ea', cx, by - 27, cw, 22);
    px(c, '#c9ccd2', cx + 2, by - 30, cw - 4, 3);
    px(c, '#9aa0a8', cx + 10, by - 32, 12, 2);
    px(c, '#9aa0a8', cx + cw - 22, by - 32, 12, 2);
    px(c, '#1f5fa8', cx, by - 12, cw, 4);
    px(c, '#f08a2a', cx, by - 8, cw, 1);
    px(c, '#d6d6d0', cx, by - 7, cw, 2);
    // 窗、門
    for (let wx = cx + 8; wx + 6 <= cx + cw - 8; wx += 8) {
      px(c, d.night ? '#ffe9a8' : '#3a4656', wx, by - 23, 6, 7);
      if (!d.night) px(c, 'rgba(255,255,255,0.35)', wx, by - 23, 2, 2);
    }
    for (const dx of [cx + 2, cx + cw - 7]) {
      px(c, '#c9ccd2', dx, by - 25, 5, 17);
      px(c, d.night ? '#ffe9a8' : '#4a5666', dx + 1, by - 23, 3, 6);
    }
    // 車頭：大片的擋風玻璃、頭燈
    for (const [is, ex, sign] of [[front, p.dir === 1 ? cx + cw - 4 : cx, p.dir], [back, p.dir === 1 ? cx : cx + cw - 4, -p.dir]] as const) {
      if (!is) continue;
      px(c, '#2a3440', ex, by - 25, 4, 9);
      px(c, '#1f5fa8', ex, by - 12, 4, 4);
      const lx = sign === 1 ? ex + 2 : ex;
      const lit = is && ex === (p.dir === 1 ? cx + cw - 4 : cx);
      px(c, lit ? (d.night ? '#fffbe0' : '#fff1b0') : '#c83a2a', lx, by - 10, 2, 2);
      if (lit && d.night) {
        glow(c, lx + sign * 8, by - 9, 22, '255, 245, 200', 0.5);
        lights.push({ x: lx + sign * 10, y: by - 9, r: 40, color: 'rgba(255, 245, 200, 0.45)' });
      }
    }
    if (k < 2) px(c, '#3a3d45', cx + cw, by - 20, 2, 12);
    if (d.night) lights.push({ x: cx + cw / 2, y: by - 19, r: 30, color: 'rgba(255, 225, 160, 0.35)' });
  }
  c.restore();
}

// ── 礦車（台車）：十分以前是煤礦小鎮，平溪線就是運煤蓋的 ──
function drawCoalCart(c: CanvasRenderingContext2D): void {
  const cx = Math.round(8.7 * T);
  const by = Math.round(18.5 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 15, by, 30, 3);
  for (const wx of [cx - 11, cx + 6]) {
    px(c, '#2b2d33', wx, by - 5, 6, 6);
    px(c, '#6a6e76', wx + 2, by - 3, 2, 2);
  }
  c.fillStyle = '#4a4f58';
  c.beginPath();
  c.moveTo(cx - 15, by - 20);
  c.lineTo(cx + 15, by - 20);
  c.lineTo(cx + 12, by - 4);
  c.lineTo(cx - 12, by - 4);
  c.closePath();
  c.fill();
  px(c, '#6a707a', cx - 15, by - 20, 30, 2);
  for (const rx of [cx - 9, cx, cx + 9]) px(c, '#3a3e46', rx, by - 18, 1, 13);
  // 煤
  c.fillStyle = '#1c1c20';
  c.beginPath();
  c.ellipse(cx, by - 20, 13, 5, 0, Math.PI, 0);
  c.fill();
  for (let k = 0; k < 8; k += 1) px(c, '#3a3a42', cx - 10 + k * 3, by - 22 - (k % 3), 2, 1);
  // 小牌子
  px(c, '#6a4a2a', cx + 17, by - 14, 2, 14);
  px(c, '#f4e8cc', cx + 13, by - 22, 14, 9);
  text(c, '礦車', cx + 20, by - 17.5, '#4a3020', `900 5px ${FONT_TC}`);
}

// ── 河水流動：主流往東，瀑布頂那段往南流向瀑布 ──
function drawRiverFlow(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const W = SF.W * T;
  for (let i = 0; i < 46; i += 1) {
    const y = SF.river.y0 * T + 6 + ((i * 37) % 71) / 71 * ((SF.river.y1 - SF.river.y0) * T - 10);
    const x = ((i * 131 + d.seconds * (14 + (i % 4) * 4)) % (W + 30)) - 15;
    px(c, `rgba(225,245,240,${0.28 + 0.2 * Math.sin(d.seconds * 1.3 + i)})`, Math.round(x), Math.round(y), 6 + (i % 3) * 3, 1);
  }
  const f = SF.falls;
  const h = (f.crest - SF.river.y1 + 1.2) * T;
  for (let i = 0; i < 30; i += 1) {
    const x = (f.x0 + 0.6) * T + (((i * 53) % 97) / 97) * (SF.W - f.x0 - 0.8) * T;
    const y = (SF.river.y1 - 1.2) * T + ((i * 29 + d.seconds * (16 + (i % 3) * 6)) % h);
    px(c, `rgba(225,245,240,${0.35 * (y / (f.crest * T))})`, Math.round(x), Math.round(y), 1, 5);
  }
}

// ── 靜安吊橋：南北兩端的門型橋塔（白色水泥、紅字的橋名）、吊索、吊桿 ──
const TOWER_H = 40;
function drawBridgeTower(c: CanvasRenderingContext2D, y: number, d: DrawCtx): void {
  const b = SF.bridge;
  const by = Math.round(y * T);
  const x0 = Math.round(b.x0 * T) - 5;
  const x1 = Math.round(b.x1 * T) + 1;
  for (const x of [x0, x1]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, by - 1, 7, 3);
    px(c, '#e4e0d6', x, by - TOWER_H, 5, TOWER_H);
    px(c, '#b8b2a4', x + 4, by - TOWER_H, 1, TOWER_H);
    px(c, '#c8102e', x - 1, by - TOWER_H - 3, 7, 4);
  }
  px(c, '#e4e0d6', x0, by - TOWER_H + 2, x1 - x0 + 5, 9);
  px(c, '#b8b2a4', x0, by - TOWER_H + 10, x1 - x0 + 5, 1);
  text(c, '靜安吊橋', (x0 + x1 + 5) / 2, by - TOWER_H + 6.5, '#c8102e', `900 6px ${FONT_TC}`);
  if (d.night) {
    px(c, '#fff1a8', x0 + 1, by - TOWER_H - 6, 3, 2);
    px(c, '#fff1a8', x1 + 1, by - TOWER_H - 6, 3, 2);
  }
}
function drawBridgeCables(c: CanvasRenderingContext2D): void {
  const b = SF.bridge;
  const yN = b.y0 * T;
  const yS = b.y1 * T;
  const topN = yN - TOWER_H + 1;
  const topS = yS - TOWER_H + 1;
  const midGround = (yN + yS) / 2;
  const mid = midGround - 7;
  const cy = 2 * mid - 0.5 * (topN + topS);
  for (const x of [Math.round(b.x0 * T) - 3, Math.round(b.x1 * T) + 3]) {
    // 吊桿：從主索垂直往下到橋面邊
    for (let k = 1; k < 16; k += 1) {
      const t = k / 16;
      const cyT = (1 - t) * (1 - t) * topN + 2 * (1 - t) * t * cy + t * t * topS;
      const gy = yN + (yS - yN) * t;
      px(c, 'rgba(60,64,72,0.7)', x, Math.round(cyT), 1, Math.max(1, Math.round(gy - cyT)));
    }
    c.strokeStyle = '#3a3e46';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, topN);
    c.quadraticCurveTo(x, cy, x, topS);
    c.stroke();
    // 扶手的網
    c.strokeStyle = 'rgba(80,84,92,0.8)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, yN - 7);
    c.lineTo(x, yS - 7);
    c.stroke();
  }
}

// ── 十分瀑布：水簾往下流、瀑布頂白白的水唇、底下的水花和水氣、白天的彩虹 ──
function drawFalls(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = SF.falls;
  const top = f.crest * T;
  const bot = f.poolY0 * T;
  const hh = bot - top;
  for (let x = f.curtainX0 * T; x < f.curtainX1 * T; x += 3) {
    const ph = ((x * 7919) % 97) / 97;
    for (let j = 0; j < 3; j += 1) {
      const y = top + ((d.seconds * (60 + ph * 40) + j * (hh / 3) + ph * hh) % hh);
      px(c, `rgba(255,255,255,${0.55 + 0.3 * ph})`, Math.round(x), Math.round(y), 2, 6 + Math.round(ph * 6));
      px(c, 'rgba(110,170,180,0.35)', Math.round(x) + 1, Math.round(y) - 4, 1, 3);
    }
  }
  // 瀑布頂：水翻過岩唇
  for (let x = f.curtainX0 * T - 4; x < f.curtainX1 * T + 4; x += 4) {
    const wob = Math.sin(x * 0.2 + d.seconds * 3) * 1.2;
    px(c, 'rgba(255,255,255,0.9)', Math.round(x), Math.round(top - 2 + wob), 4, 3);
    px(c, 'rgba(200,235,235,0.7)', Math.round(x), Math.round(top - 5 + wob), 4, 2);
  }
  // 底下的水花
  for (let k = 0; k < 40; k += 1) {
    const x = f.curtainX0 * T + ((k * 61) % 100) / 100 * (f.curtainX1 - f.curtainX0) * T;
    const t = (d.seconds * 0.9 + k * 0.37) % 1;
    const r = 3 + t * 6;
    c.fillStyle = `rgba(255,255,255,${0.75 * (1 - t)})`;
    c.beginPath();
    c.ellipse(x, bot + 2 - t * 6, r, r * 0.6, 0, 0, Math.PI * 2);
    c.fill();
  }
  px(c, 'rgba(255,255,255,0.85)', f.curtainX0 * T - 2, bot - 1, (f.curtainX1 - f.curtainX0) * T + 4, 4);
  // 水潭的波紋（往觀瀑台這邊推）
  for (let k = 0; k < 26; k += 1) {
    const t = (d.seconds * 0.12 + k / 26) % 1;
    const y = bot + 8 + t * ((f.poolY1 - f.poolY0) * T - 12);
    const x = (f.x0 + 0.4) * T + ((k * 83) % 100) / 100 * (SF.W - f.x0 - 1) * T;
    px(c, `rgba(235,250,248,${0.5 * (1 - t)})`, Math.round(x), Math.round(y), 8 + (k % 3) * 4, 1);
  }
}
function drawMist(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = SF.falls;
  const bot = f.poolY0 * T;
  // 水氣：一團團白霧慢慢往上飄
  for (let k = 0; k < 12; k += 1) {
    const t = (d.seconds * 0.07 + k / 12) % 1;
    const x = f.curtainX0 * T + ((k * 47) % 100) / 100 * (f.curtainX1 - f.curtainX0) * T + Math.sin(d.seconds * 0.4 + k) * 10;
    const y = bot + 10 - t * 50;
    c.fillStyle = `rgba(255,255,255,${0.22 * Math.sin(t * Math.PI)})`;
    c.beginPath();
    c.ellipse(x, y, 26 + t * 20, 10 + t * 6, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 白天的彩虹（水氣裡）
  if (!d.night) {
    const cx = 46 * T;
    const cy = 39 * T;
    const cols = ['255,80,80', '255,170,60', '255,235,90', '110,210,110', '90,160,255', '160,110,230'];
    const a = 0.16 + 0.06 * Math.sin(d.seconds * 0.3);
    cols.forEach((col, k) => {
      c.strokeStyle = `rgba(${col},${a})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, 78 - k * 2, Math.PI * 1.12, Math.PI * 1.6);
      c.stroke();
    });
  }
}

// 觀瀑台前的木欄杆
function drawDeckRail(c: CanvasRenderingContext2D): void {
  const f = SF.falls;
  const by = Math.round((f.poolY1 + 0.05) * T);
  const x0 = Math.round((f.x0 - 0.6) * T);
  const x1 = SF.W * T;
  for (let x = x0; x < x1; x += 14) {
    px(c, '#5a3e24', x, by - 12, 3, 12);
    px(c, '#7a5634', x, by - 12, 1, 12);
  }
  px(c, '#6a4a2a', x0, by - 12, x1 - x0, 2);
  px(c, '#8a6a42', x0, by - 12, x1 - x0, 1);
  px(c, '#6a4a2a', x0, by - 6, x1 - x0, 2);
}

// 觀瀑台上的花盆、解說牌
function drawPlanter(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by - 1, 20, 3);
  px(c, '#7a5634', cx - 9, by - 8, 18, 8);
  px(c, '#8a6a42', cx - 9, by - 8, 18, 1);
  for (const [dx, dy, col] of [[-6, -11, '#3d7a42'], [0, -13, '#4c8a4a'], [6, -11, '#3d7a42'], [-3, -14, '#ff8fb8'], [4, -15, '#f6c945'], [-7, -12, '#e8402e']] as const) {
    treeBlob(c, cx + dx, by + dy, 3, col);
  }
}
function drawDeckBoard(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 14, by - 1, 28, 2);
  px(c, '#4a4f58', cx - 10, by - 12, 2, 12);
  px(c, '#4a4f58', cx + 8, by - 12, 2, 12);
  px(c, '#2f5a3e', cx - 15, by - 28, 30, 17);
  px(c, '#f4efe2', cx - 13, by - 26, 26, 13);
  // 小小的瀑布示意圖
  px(c, '#8fc7d0', cx - 11, by - 24, 10, 8);
  for (let k = 0; k < 4; k += 1) px(c, '#ffffff', cx - 10 + k * 2, by - 24, 1, 8);
  for (let k = 0; k < 4; k += 1) px(c, '#6a6e76', cx + 1, by - 24 + k * 3, 10, 1);
}

// 沒有椅背的木長椅（面向鐵軌／瀑布、背對畫面坐的）
function drawPlankBench(c: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#8a5a32', cx - half, by - 5, half * 2, 5);
  px(c, '#b5804a', cx - half, by - 5, half * 2, 2);
  for (let k = cx - half + 8; k < cx + half - 4; k += 10) px(c, '#7a4a28', k, by - 5, 1, 5);
  px(c, '#4a3020', cx - half + 2, by, 3, 2);
  px(c, '#4a3020', cx + half - 5, by, 3, 2);
}

// 瀑布公園的木牌
function drawFallsSign(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 16, by - 1, 32, 2);
  px(c, '#5a3e24', cx - 12, by - 20, 3, 20);
  px(c, '#5a3e24', cx + 10, by - 20, 3, 20);
  px(c, '#8a6038', cx - 17, by - 30, 35, 13);
  px(c, '#a6784a', cx - 17, by - 30, 35, 1);
  text(c, '十分瀑布', cx + 1, by - 23.5, '#fbf3da', `900 7px ${FONT_TC}`);
}

// 森林的樹（闊葉樹，一團團）
function drawForestTree(c: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const big = seed % 3 === 0 ? 1.25 : 1;
  px(c, 'rgba(0,0,0,0.22)', cx - 11, by - 1, 22, 3);
  px(c, '#5c3d22', cx - 2, by - 16, 4, 16);
  const blobs: [number, number, number, string][] = [
    [-8, -22, 9, '#2f6a3a'],
    [8, -23, 9, '#2f6a3a'],
    [0, -31, 11, '#3d7a42'],
    [-4, -22, 8, '#4c8a4a'],
    [5, -28, 7, '#5a9a52'],
  ];
  for (const [dx, dy, r, col] of blobs) treeBlob(c, cx + dx * big, by + dy * big, r * big, col);
  px(c, '#7ab86a', cx - 4, by - Math.round(36 * big), 3, 2);
  px(c, '#7ab86a', cx + 5, by - Math.round(30 * big), 2, 2);
}

// 欄杆邊拍照的遊客：面向瀑布的把手機舉高，背對瀑布的在自拍；偶爾閃一下（拍照）
function drawPhotoTaker(c: CanvasRenderingContext2D, x: number, y: number, facing: 'up' | 'down', seed: number, d: DrawCtx): void {
  const look = lookColors((seed * 3 + 1) % 5, (seed * 2 + 3) % 6, { body: seed % 2 });
  const frame = getAvatarFrame(look, facing, 'idle');
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const top = by + 5 - frame.height;
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by + 3, 10, 2);
  c.drawImage(frame, Math.round(cx - frame.width / 2), top);
  const flash = (d.seconds * 0.4 + seed * 0.37) % 1 < 0.04;
  if (facing === 'up') {
    px(c, '#f2c9a0', cx + 4, top - 2, 2, 12);
    px(c, '#2a2e36', cx + 2, top - 7, 6, 5);
    px(c, '#8fc7d0', cx + 3, top - 6, 4, 3);
    if (flash) glow(c, cx + 5, top - 5, 10, '255, 255, 255', 0.8);
  } else {
    px(c, '#f2c9a0', cx + 6, top + 4, 2, 8);
    px(c, '#2a2e36', cx + 5, top - 1, 5, 6);
    if (flash) glow(c, cx + 7, top + 2, 10, '255, 255, 255', 0.8);
  }
}

// 「十分瀑布」石碑：一塊大石頭刻紅字
function drawFallsStone(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 20, by - 2, 40, 4);
  c.fillStyle = '#8a857a';
  c.beginPath();
  c.moveTo(cx - 19, by);
  c.lineTo(cx - 21, by - 14);
  c.quadraticCurveTo(cx - 16, by - 30, cx - 2, by - 31);
  c.quadraticCurveTo(cx + 16, by - 30, cx + 20, by - 16);
  c.lineTo(cx + 18, by);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath();
  c.ellipse(cx - 8, by - 24, 9, 4, -0.3, 0, Math.PI * 2);
  c.fill();
  px(c, 'rgba(0,0,0,0.18)', cx + 10, by - 18, 8, 16);
  text(c, '十分', cx, by - 20, d.night ? '#ff6a5a' : '#c8102e', `900 8px ${FONT_TC}`);
  text(c, '瀑布', cx, by - 10, d.night ? '#ff6a5a' : '#c8102e', `900 8px ${FONT_TC}`);
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = SHIFEN_SEATS[i];
  if (!s) return;
  // 河邊石階上的座位：一塊鋪了坐墊的石板
  if (i >= 6 && i < 9) {
    const cx = Math.round(s.x * T);
    const by = Math.round(s.y * T);
    // 竹蓆坐墊
    px(c, 'rgba(0,0,0,0.15)', cx - 6, by - 2, 13, 3);
    px(c, '#c9a86a', cx - 6, by - 4, 12, 4);
    for (let k = cx - 5; k < cx + 6; k += 2) px(c, '#a8884a', k, by - 4, 1, 4);
  }
}

// ── 組成 CityScene 用的資料 ──
const TREES: [number, number][] = [
  [1.6, 29.6], [4.6, 30.8], [7.8, 29.6], [11, 30.8], [2.8, 33.8], [6.2, 34.4], [9.8, 33.6], [12.2, 36.6], [3.4, 37.6], [7.6, 38.2],
  [17.8, 30.4], [21, 29.6], [24.4, 30.6], [27.4, 29.8], [18.6, 33.8], [22.4, 33.2], [26, 34.6], [17.6, 37], [25.8, 37.6], [1.8, 41.4], [5.4, 43.4], [8.2, 41.6],
  [1.4, 20.6],
];
const LAMPS: [number, number][] = [[12.4, 13.4], [30.6, 13.4], [48.6, 13.4], [21, 16.95], [39.6, 16.95], [52.8, 16.95], [16.8, 21.6], [12.4, 21.6], [28, 38.4], [33.4, 43.6], [46.8, 43.6]];
const RACKS: [number, number][] = [[19.6, 1], [31.4, 4], [45.6, 2]];
const RACK_Y = 16.9;
// 觀瀑台：花盆、裝飾用的長椅（不是座位）、欄杆邊拍照的遊客
const PLANTERS: [number, number][] = [[29.8, 43.6], [35.2, 40.5], [47.4, 40.5], [55.2, 40.7]];
const DECO_BENCH = { x: 52.4, y: 41.6 };
const PHOTO_TAKERS: { x: number; y: number; facing: 'up' | 'down' }[] = [
  { x: 31.8, y: 39.95, facing: 'up' },
  { x: 37.6, y: 39.95, facing: 'up' },
  { x: 38.6, y: 39.95, facing: 'down' },
  { x: 49.8, y: 39.95, facing: 'up' },
];

const props: CityProp[] = [
  { y: -100, draw: () => resetDynamicLights() },
  { y: SF.northLine, draw: (c) => blit(c, stationSprite(), SF.station.x0 * T, SF.northLine * T) },
  { y: 13.3, draw: (c) => drawStationBoard(c, 2.6, 13.3) },
  ...NORTH_SHOPS.map((_, i): CityProp => ({ y: SF.northLine, draw: (c, d) => drawShop(c, i, d) })),
  { y: STREET_BENCH_N.y - 0.01, draw: (c) => drawBench(c, STREET_BENCH_N.x, STREET_BENCH_N.y, 2.6) },
  { y: PLATFORM_BENCH.y - 0.01, draw: (c) => drawBench(c, PLATFORM_BENCH.x, PLATFORM_BENCH.y, 2.6) },
  { y: SF.rail.y1, draw: (c, d) => drawTrain(c, d) },
  { y: STREET_BENCH_S.y - 0.01, draw: (c) => drawPlankBench(c, STREET_BENCH_S.x, STREET_BENCH_S.y, 2.6) },
  ...RACKS.map(([x, seed]): CityProp => ({ y: RACK_Y, draw: (c, d) => drawLanternRack(c, x, d, seed) })),
  ...SOUTH_HOUSES.map((_, i): CityProp => ({ y: SF.southLine, draw: (c, d) => drawSouthHouse(c, i, d) })),
  ...LAUNCH_SPOTS.map((_, j): CityProp => ({ y: HOLDER_Y, draw: (c, d) => drawHolders(c, j, d) })),
  { y: 18.5, draw: (c) => drawCoalCart(c) },
  { y: 21, draw: (c, d) => drawRiverFlow(c, d) },
  { y: SF.bridge.y0 - 0.05, draw: (c) => drawBridgeCables(c) },
  { y: SF.bridge.y0, draw: (c, d) => drawBridgeTower(c, SF.bridge.y0, d) },
  { y: SF.bridge.y1, draw: (c, d) => drawBridgeTower(c, SF.bridge.y1, d) },
  { y: SF.falls.poolY0, draw: (c, d) => drawFalls(c, d) },
  { y: SF.falls.poolY1 - 0.02, draw: (c, d) => drawMist(c, d) },
  { y: SF.falls.poolY1 + 0.05, draw: (c) => drawDeckRail(c) },
  ...PLANTERS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPlanter(c, x, y) })),
  { y: 43.6, draw: (c) => drawDeckBoard(c, 50.6, 43.6) },
  { y: 43.6, draw: (c, d) => drawFallsStone(c, 54, 43.6, d) },
  { y: DECO_BENCH.y - 0.01, draw: (c) => drawPlankBench(c, DECO_BENCH.x, DECO_BENCH.y, 2.6) },
  ...PHOTO_TAKERS.map((p, i): CityProp => ({ y: p.y, draw: (c, d) => drawPhotoTaker(c, p.x, p.y, p.facing, i, d) })),
  { y: DECK_BENCH.y - 0.01, draw: (c) => drawPlankBench(c, DECK_BENCH.x, DECK_BENCH.y, 3.8) },
  { y: ICECREAM_CART.y, draw: (c, d) => drawFoodCart(c, ICECREAM_CART.x, ICECREAM_CART.y, '花生捲', '#e8a020', ['#f4efe2', '#c9a86a', '#7ab86a'], d.seconds, 23) },
  { y: 38.3, draw: (c) => drawFallsSign(c, 25.4, 38.3) },
  ...TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawForestTree(c, x, y, i) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  { y: 999, draw: (c, d) => drawSkyLanterns(c, d) },
  { y: 999.5, draw: drawBlueLantern },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 河、瀑布、水潭不能走（靜安吊橋可以過河）
function blocked(x: number, y: number): boolean {
  const f = SF.falls;
  if (y > SF.river.y0 - 0.05 && y < SF.river.y1 + 0.15) return !(x > SF.bridge.x0 + 0.25 && x < SF.bridge.x1 - 0.25);
  if (x > f.x0 - 0.6 && y >= SF.river.y1 && y < f.poolY1 + 0.25) return true;
  return false;
}
const solid: Rect[] = [
  r(0, 0, SF.W, SF.northLine - 0.25),
  r(2.6 - 1.1, 12.9, 2.6 + 1.1, 13.35),
  r(STREET_BENCH_N.x - 1.3, STREET_BENCH_N.y - 0.75, STREET_BENCH_N.x + 1.3, STREET_BENCH_N.y - 0.45),
  r(PLATFORM_BENCH.x - 1.3, PLATFORM_BENCH.y - 0.75, PLATFORM_BENCH.x + 1.3, PLATFORM_BENCH.y - 0.45),
  r(STREET_BENCH_S.x - 1.3, STREET_BENCH_S.y - 0.35, STREET_BENCH_S.x + 1.3, STREET_BENCH_S.y - 0.1),
  r(DECK_BENCH.x - 1.9, DECK_BENCH.y - 0.35, DECK_BENCH.x + 1.9, DECK_BENCH.y - 0.1),
  r(SF.southRow.x0, 17.1, SF.alley.x0, SF.southLine - 0.1),
  r(SF.alley.x1, 17.1, SF.W, SF.southLine - 0.1),
  ...LAUNCH_SPOTS.map((sp) => r(sp.x - 0.9, HOLDER_Y - 0.3, sp.x + 0.9, HOLDER_Y + 0.05)),
  ...RACKS.map(([x]) => r(x - 0.9, RACK_Y - 0.25, x + 0.9, RACK_Y + 0.05)),
  r(6.6, 18, 11, 18.6),
  r(ICECREAM_CART.x - 1.25, ICECREAM_CART.y - 0.8, ICECREAM_CART.x + 1.25, ICECREAM_CART.y - 0.05),
  r(SF.bridge.x0 - 0.4, SF.bridge.y0 - 0.25, SF.bridge.x0, SF.bridge.y0 + 0.05),
  r(SF.bridge.x1, SF.bridge.y0 - 0.25, SF.bridge.x1 + 0.4, SF.bridge.y0 + 0.05),
  r(SF.bridge.x0 - 0.4, SF.bridge.y1 - 0.25, SF.bridge.x0, SF.bridge.y1 + 0.05),
  r(SF.bridge.x1, SF.bridge.y1 - 0.25, SF.bridge.x1 + 0.4, SF.bridge.y1 + 0.05),
  r(24.4, 38, 26.4, 38.35),
  ...PLANTERS.map(([x, y]) => r(x - 0.55, y - 0.4, x + 0.55, y)),
  r(49.6, 43.2, 51.6, 43.6),
  r(52.8, 43.1, 55.2, 43.6),
  r(DECO_BENCH.x - 1.3, DECO_BENCH.y - 0.35, DECO_BENCH.x + 1.3, DECO_BENCH.y - 0.1),
  ...PHOTO_TAKERS.map((p) => r(p.x - 0.3, p.y - 0.3, p.x + 0.3, p.y + 0.05)),
  ...TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

lights.push(
  ...LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 36 })),
  ...NORTH_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: SF.northLine * T - 14, r: 52, color: 'rgba(255, 190, 110, 0.5)' })),
  ...NORTH_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: SF.northLine * T - GROUND_H + 18, r: 30, color: 'rgba(255, 170, 100, 0.45)' })),
  ...SOUTH_HOUSES.map((h) => ({ x: ((h.x0 + h.x1) / 2) * T, y: SF.southLine * T - 8, r: 34, color: 'rgba(255, 200, 130, 0.45)' })),
  // 南邊店朝老街的招牌（晚上亮）
  ...SOUTH_HOUSES.map((h) => ({ x: ((h.x0 + h.x1) / 2) * T, y: SF.southLine * T - SOUTH_H + 5, r: 34, color: 'rgba(255, 225, 160, 0.6)' })),
  ...SOUTH_HOUSES.map((h) => ({ x: ((h.x0 + h.x1) / 2) * T, y: SF.southLine * T - SOUTH_H + 20, r: 40, color: 'rgba(255, 170, 90, 0.4)' })),
  ...RACKS.map(([x]) => ({ x: x * T, y: RACK_Y * T - 10, r: 26, color: 'rgba(255, 180, 110, 0.45)' })),
  { x: ((SF.station.x0 + SF.station.x1) / 2) * T, y: SF.northLine * T - 20, r: 80, color: 'rgba(230, 240, 255, 0.45)' },
  { x: 2.6 * T, y: 13.3 * T - 26, r: 30, color: 'rgba(240, 245, 255, 0.5)' },
  { x: ((SF.bridge.x0 + SF.bridge.x1) / 2) * T, y: SF.bridge.y0 * T - 42, r: 40, color: 'rgba(255, 230, 160, 0.4)' },
  { x: ((SF.bridge.x0 + SF.bridge.x1) / 2) * T, y: SF.bridge.y1 * T - 42, r: 40, color: 'rgba(255, 230, 160, 0.4)' },
  { x: ICECREAM_CART.x * T, y: ICECREAM_CART.y * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.5)' },
  { x: 42.5 * T, y: 34 * T, r: 120, color: 'rgba(170, 220, 255, 0.3)' },
);
staticLights = lights.length;

const stationX = (SF.station.x0 + SF.station.x1) / 2;

export const SHIFEN: CityDef = {
  id: 'shifen',
  line: 'tra',
  W: SF.W,
  H: SF.H,
  title: { 'zh-TW': '平溪 · 十分老街', 'en-US': 'Pingxi · Shifen Old Street' },
  stop: { 'zh-TW': '十分（瑞芳轉平溪線）', 'en-US': 'Shifen (Pingxi Line via Ruifang)' },
  emoji: '🪔',
  station: {
    x: stationX,
    y: SF.northLine + 0.7,
    name: { 'zh-TW': '十分車站', 'en-US': 'Shifen Station' },
    arrive: { x: stationX + 2, y: SF.northLine + 1.4 },
  },
  background: '#c2b8a4',
  soundscape: 'market',
  paintGround: paintShifenGround,
  props,
  solid,
  blocked,
  secret: { at: r(13, SF.rail.y0 - 0.1, 55, SF.rail.y1 + 0.1), push: 'up', to: 'startrain', lantern: true },
  seats: SHIFEN_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: SHIFEN_SHOPS,
  view3d: [
    {
      id: 'shifen',
      emoji: '🏮',
      at: { x: 15.4, y: 17 },
      title: { 'zh-TW': '十分老街與瀑布 · 立體實景', 'en-US': 'Shifen Old Street & Waterfall in 3D' },
      text: { 'zh-TW': '沿著鐵軌走過掛滿天燈的老街，搭一段平溪線小火車，過靜安吊橋，到觀瀑台坐下來看十分瀑布。', 'en-US': 'Walk the tracks through a street full of sky lanterns, ride the little Pingxi Line train, cross the Jing’an suspension bridge, and sit down to focus in front of Shifen Waterfall.' },
    },
  ],
  infos: [
    {
      at: r(13, SF.rail.y0, SF.W, SF.rail.y1),
      title: { 'zh-TW': '平溪線', 'en-US': 'Pingxi Line' },
      text: {
        'zh-TW': '1921 年台陽礦業為了把平溪山裡的煤運出去蓋的鐵道，從三貂嶺到菁桐，1929 年由官方收購。煤礦收了以後成了觀光支線，老街就蓋在鐵軌兩旁，火車要來時店家和遊客才退到兩邊。實際上一小時左右才一班，這裡縮成 90 秒來一次。',
        'en-US': 'Built by the Taiyang Mining Company and opened in 1921 to haul coal out of the Pingxi hills (Sandiaoling to Jingtong); the government bought it in 1929. After the mines closed it became a scenic branch line. Shops line both sides of the track, and everyone steps aside when a train comes. Real trains run about once an hour — here one comes every 90 seconds.',
      },
    },
    {
      at: r(40.4, 7, 48.6, SF.northLine),
      title: { 'zh-TW': '放天燈', 'en-US': 'Sky Lanterns' },
      text: {
        'zh-TW': '天燈相傳是孔明燈。清代平溪山區常有盜匪，村民躲進山裡，留守的人放天燈報平安，後來變成元宵節祈福的習俗（平溪天燈節）。遊客在燈上寫願望、站在鐵軌上放；常見說法是紅色保平安健康、黃色招財、粉紅色求人緣幸福、藍色求事業，各店說法不太一樣。',
        'en-US': 'Sky lanterns are said to descend from “Kongming lanterns”. In the Qing era, villagers fleeing bandits hid in the hills, and those who stayed released lanterns to signal it was safe — today it’s a Lantern Festival custom. Visitors write wishes and launch them from the tracks; a common version says red is for health, yellow for wealth, pink for love and luck, blue for career (shops differ).',
      },
    },
    {
      at: r(SF.station.x0, 7, SF.station.x1, SF.northLine),
      title: { 'zh-TW': '十分車站', 'en-US': 'Shifen Station' },
      text: {
        'zh-TW': '平溪線上最大的車站，有兩股軌道讓上下行的火車在這裡交會（地圖簡化成一條）。從台北搭台鐵到瑞芳轉平溪線，或從八堵、瑞芳直接坐平溪線的車到這裡。',
        'en-US': 'The biggest station on the Pingxi Line, with a passing loop where trains in both directions meet (simplified to one track here). Take TRA to Ruifang and change to the Pingxi Line.',
      },
    },
    {
      at: r(13, 7, 40.4, SF.northLine),
      title: { 'zh-TW': '十分老街', 'en-US': 'Shifen Old Street' },
      text: {
        'zh-TW': '十分以前叫「十分寮」，日治時代因為煤礦熱鬧起來，礦工和家人沿著鐵道蓋房子開店。現在店家賣天燈、雞翅包飯、烤香腸、花生捲冰淇淋，是台灣少數火車直接從街上開過的老街。',
        'en-US': 'Once called “Shifenliao”, the village boomed with coal mining in the Japanese era, and miners’ families built homes and shops along the railway. Today it sells sky lanterns, stuffed chicken wings, sausages and peanut ice-cream rolls — one of the few streets in Taiwan where the train runs right down the middle.',
      },
    },
    {
      at: r(SF.bridge.x0 - 0.6, SF.bridge.y0 - 2.4, SF.bridge.x1 + 0.6, SF.bridge.y1),
      title: { 'zh-TW': '靜安吊橋', 'en-US': 'Jing’an Suspension Bridge' },
      text: {
        'zh-TW': '十分車站旁跨過基隆河的吊橋，1947 年蓋的，以前是運煤的台車和居民過河用，現在只能走人，走起來會晃。從橋上可以看到河谷和老街。',
        'en-US': 'The suspension bridge over the Keelung River next to Shifen Station, built in 1947 for coal carts and villagers to cross. Now pedestrian-only — and it sways a little as you walk.',
      },
    },
    {
      at: r(SF.falls.curtainX0, SF.falls.crest - 2, SF.falls.curtainX1, SF.falls.poolY0),
      title: { 'zh-TW': '十分瀑布', 'en-US': 'Shifen Waterfall' },
      text: {
        'zh-TW': '基隆河上的簾幕式瀑布，高約 20 公尺、寬約 40 公尺，是台灣最寬的簾幕式瀑布之一，有「台灣尼加拉瀑布」之稱。岩層傾斜的方向跟水流相反，晴天常在水氣裡看到彩虹。實際上從老街走過去要 20～30 分鐘，地圖把它拉近了；瀑布公園晚上不開放。',
        'en-US': 'A curtain waterfall on the Keelung River, about 20 m high and 40 m wide — one of Taiwan’s widest, nicknamed “Taiwan’s Niagara”. The rock layers tilt against the flow, and rainbows often appear in the spray on sunny days. In reality it’s a 20–30 minute walk from the old street (moved closer here), and the park is closed at night.',
      },
    },
    {
      at: r(6.4, 16.6, 11, 18.6),
      title: { 'zh-TW': '礦車與煤礦', 'en-US': 'Coal Carts' },
      text: {
        'zh-TW': '平溪一帶曾是台灣重要的產煤區，礦工用這種小台車把煤從坑道推出來，再裝上平溪線的火車。最後的礦坑在 1990 年代收掉，附近還有台灣煤礦博物館可以參觀。',
        'en-US': 'Pingxi was once one of Taiwan’s key coal fields: miners pushed little carts like this out of the tunnels and loaded the coal onto Pingxi Line trains. The last mines closed in the 1990s; a coal mine museum nearby tells the story.',
      },
    },
  ],
  labels: [
    { x: 26, y: 19, text: { 'zh-TW': '🛤️ 老街鐵道旁長椅', 'en-US': '🛤️ Trackside benches' }, color: '#fde68a' },
    { x: 7.6, y: 24.2, text: { 'zh-TW': '🌉 河邊石階（靜安吊橋旁）', 'en-US': '🌉 River steps by the bridge' }, color: '#bae6fd' },
    { x: DECK_BENCH.x, y: 42.8, text: { 'zh-TW': '💦 十分瀑布觀瀑台', 'en-US': '💦 Waterfall viewing deck' }, color: '#bae6fd' },
    { x: PLATFORM_BENCH.x, y: 14.1, text: { 'zh-TW': '🚉 月台長椅', 'en-US': '🚉 Platform bench' }, color: '#fde68a' },
  ],
  walkers: [
    { x0: 13.5, y0: 13.3, x1: 55, y1: 13.3, count: 3 },
    { x0: 17.5, y0: 16.7, x1: 55, y1: 16.7, count: 2 },
    { x0: 17.5, y0: 21.8, x1: 55, y1: 21.8, count: 2 },
    { x0: 14.8, y0: 21, x1: 14.8, y1: 37.6, count: 2 },
    { x0: 11, y0: 42.3, x1: 48.4, y1: 42.3, count: 3 },
  ],
  traffic: [],
  xmasTree: { x: 11.4, y: 42.4 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點鐵道旁、月台的長椅、河邊石階或觀瀑台坐下專注 · 走到店前買雞翅包飯、烤香腸、花生捲冰淇淋 · 點地標看介紹 · 十分車站搭平溪線回瑞芳',
    'en-US': 'WASD / arrows to move · click a trackside or platform bench, the river steps or the waterfall deck to focus · walk up to the shops for stuffed chicken wings, sausages and peanut ice-cream rolls · click landmarks for info · Shifen Station to ride back',
  },
  hintTouch: {
    'zh-TW': '點長椅、石階或觀瀑台坐下專注 · 走到店前買東西 · 點地標看介紹 · 十分車站',
    'en-US': 'Tap a bench, the steps or the deck to focus · visit the shops · tap landmarks · Shifen Station',
  },
};
