// 聖誕活動（每年 12 月，台灣時間）：主地圖台北車站前一棵大聖誕樹、幾張城市地圖各一棵小的；
// 活動期間專注滿 25 分鐘拿「聖誕限定章」（護照的活動分區，id = xmasYYYY）。全部用時間算，不加伺服器狀態。

import { eventNow } from '../eventClock';
import { blit, cached } from './cityArt';
import { px } from './pixelUtil';

function taiwanDate(now: Date): Date {
  return new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60_000);
}

export function isXmasSeason(now = eventNow()): boolean {
  return taiwanDate(now).getMonth() === 11;
}

// 今年的限定章 id（存進 PlayerPrefs.stamps；id 只能英數）
export function xmasEventId(now = eventNow()): string {
  return `xmas${taiwanDate(now).getFullYear()}`;
}
export const XMAS_STAMP_MIN = 25;

// 活動限定章（聖誕 xmasYYYY、農曆新年 lunarYYYY）：不算進一般章數
export function isEventStampId(id: string): boolean {
  return /^(xmas|lunar)\d{4}$/.test(id);
}

const BULBS = ['#ff5a4a', '#ffd34a', '#5ac0ff', '#8dff7a', '#ff8ad8'];

// ── 聖誕樹（2026-12 重畫）：四層杉樹，每層下緣一叢叢往下垂的枝尖、枝尖上有雪，左暗右亮；
// 每層一條往下彎的燈串（燈輪流閃）、彩球有反光、頂端五角星。樹身先畫成一張圖（cached），每幀只畫燈和星星的光。
// 設計格：1 格 = u 像素（s = 1 小樹、s = 2 大樹）；樹身高 44 格＋星星 7 格＋樹裙 5 格
const TREE_W = 56;
const TREE_H = 62;
const TREE_CX = 28;
const TREE_BASE = 60;
const TIERS = [
  { top: 6, bottom: 17, half0: 2, half1: 9 },
  { top: 13, bottom: 27, half0: 5, half1: 13 },
  { top: 22, bottom: 38, half0: 8, half1: 17 },
  { top: 32, bottom: 53, half0: 11, half1: 21 },
];
const STAR = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];

// 這一層在第 y 格的半寬（下緣是一叢叢往下垂的枝尖：越靠外越往下）
function tierHalf(t: (typeof TIERS)[number], y: number): number {
  if (y < t.top) return -1;
  const k = (y - t.top) / (t.bottom - t.top);
  if (y <= t.bottom) return t.half0 + (t.half1 - t.half0) * k;
  return -1;
}
// 下緣的枝尖：x 離中心 dx 的地方，這層最下面到哪一格
function tierLip(t: (typeof TIERS)[number], dx: number): number {
  const a = Math.abs(dx);
  const scallop = Math.abs(Math.sin((a / 3.2) * Math.PI)) * 2;
  return t.bottom + (a / t.half1) * 2.5 - scallop;
}
function treeBodyAt(dx: number, y: number): number {
  // 回傳在哪一層（後面的層先、前面的層蓋上去），沒有樹葉回 -1
  let hit = -1;
  TIERS.forEach((t, i) => {
    if (y < t.top) return;
    const half = y <= t.bottom ? tierHalf(t, y) : t.half1 + (y - t.bottom) * 0.6;
    if (Math.abs(dx) <= half + 0.5 && y <= tierLip(t, dx)) hit = i;
  });
  return hit;
}

// 金色珠串：三條斜斜繞過樹（左高右低、中間往下垂），像真的繞在樹上；燈泡隔幾顆掛一顆（設計格）
const GARLAND_ROWS: [number, number][] = [
  [10, 14],
  [22, 15],
  [35, 15],
];
const GARLANDS: [number, number][][] = GARLAND_ROWS.map(([y0, drop]) => {
  const pts: [number, number][] = [];
  for (let dx = -22; dx <= 22; dx += 1) {
    const f = (dx + 22) / 44;
    const y = y0 + f * drop + Math.sin(f * Math.PI) * 2.5;
    if (treeBodyAt(dx, Math.round(y)) >= 0 && treeBodyAt(dx - 1, Math.round(y)) >= 0 && treeBodyAt(dx + 1, Math.round(y)) >= 0) pts.push([dx, y]);
  }
  return pts;
});
const LIGHTS: [number, number][] = GARLANDS.flatMap((pts) => pts.filter(([dx, y], k) => k % 3 === 1 && treeBodyAt(Math.round(dx), Math.round(y) + 1) >= 0).map(([dx, y]): [number, number] => [dx, y + 1]));

function treeSprite(u: number): HTMLCanvasElement {
  return cached(`xmas-tree-v2-${u}`, TREE_W * u, TREE_H * u, (c) => {
    const P = (col: string, x: number, y: number, w = 1, h = 1) => px(c, col, x * u, y * u, w * u, h * u);
    // 影子
    for (let x = -24; x <= 24; x += 1) {
      const h = Math.sqrt(Math.max(0, 1 - (x / 24) ** 2)) * 2.2;
      P('rgba(0,0,0,0.2)', TREE_CX + x, TREE_BASE - h, 1, h * 2);
    }
    // 樹幹、樹裙（紅底白邊）
    P('#5a3a22', TREE_CX - 2, 50, 4, 7);
    P('#7a5232', TREE_CX - 1, 50, 1, 7);
    for (let x = -11; x <= 11; x += 1) {
      const h = Math.sqrt(Math.max(0, 1 - (x / 11.5) ** 2)) * 2.4;
      P(x < -4 ? '#9e2f28' : '#c23a30', TREE_CX + x, TREE_BASE - 1 - h, 1, h + 1);
      P('#f4f1ea', TREE_CX + x, TREE_BASE - 1 - h, 1, 1);
    }
    // 樹身：一格一格上色。每層：上緣被上一層的枝尖蓋出一道影子；右邊受光、左邊背光；外緣一圈深色、右側一條亮邊
    for (let y = 4; y < 56; y += 1) {
      for (let dx = -23; dx <= 23; dx += 1) {
        const tier = treeBodyAt(dx, y);
        if (tier < 0) continue;
        const t = TIERS[tier]!;
        const halfHere = y <= t.bottom ? tierHalf(t, y) : t.half1;
        const side = dx / Math.max(1, halfHere);
        const prev = TIERS[tier - 1];
        const underPrev = prev ? y - tierLip(prev, dx) : 99;
        let col: string;
        if (underPrev < 1.2) col = '#123f25';
        else if (underPrev < 2.2) col = '#1b5632';
        else if (side < -0.45) col = '#1a5531';
        else if (side < 0.15) col = '#22673b';
        else if (side < 0.6) col = '#2b7a46';
        else col = '#368d52';
        // 一束束針葉：從中間往外下斜的淺色短線（很淡，只給一點質感）
        const strand = (Math.abs(dx) * 2 - (y - t.top) * 3 + 64) % 9;
        if (strand === 0 && underPrev >= 3.2 && Math.abs(dx) > 1) col = side > 0.1 ? '#3f9a5a' : '#21613a';
        // 下緣枝尖那兩排比較亮（枝葉往外翹、受光）
        const lip = tierLip(t, dx) - y;
        if (lip < 1.5 && underPrev >= 1.6) col = side > -0.3 ? '#3f9a5a' : '#2a7344';
        const outL = treeBodyAt(dx - 1, y) < 0;
        const outR = treeBodyAt(dx + 1, y) < 0;
        const outD = treeBodyAt(dx, y + 1) < 0;
        if (outL || outD) col = '#0c2e1b';
        else if (outR) col = '#0f3a22';
        else if (treeBodyAt(dx + 2, y) < 0 && side > 0) col = '#4fae68';
        P(col, TREE_CX + dx, y);
      }
    }
    // 枝尖上的雪：每層下緣每一叢的尖端放一小撮（不是亂撒）
    TIERS.forEach((t) => {
      for (let dx = -t.half1 + 1; dx <= t.half1 - 1; dx += 1) {
        const a = Math.abs(dx);
        const peak = Math.abs(Math.sin(((a + 1.6) / 3.2) * Math.PI)) > 0.92;
        if (!peak || a < t.half1 * 0.45 || (a + Math.round(t.top)) % 2 === 0) continue;
        const y = Math.floor(tierLip(t, dx)) - 1;
        if (treeBodyAt(dx, y) < 0) continue;
        P('#f2f8fa', TREE_CX + dx, y);
        if (dx > 0) P('#d4e4ec', TREE_CX + dx + 1, y);
      }
    });
    // 金色珠串：每層一條往下彎的
    GARLANDS.forEach((pts) => pts.forEach(([dx, y], k) => {
      if (treeBodyAt(Math.round(dx), Math.round(y)) < 0) return;
      P(k % 2 ? '#b8892a' : '#e8c45a', TREE_CX + Math.round(dx), Math.round(y));
    }));
    // 彩球（有反光、底下一點暗）
    const balls: [number, number, string, string][] = [
      [-3, 17, '#d63a3a', '#8e1f22'],
      [4, 13, '#e8b830', '#9a6e12'],
      [7, 25, '#3a7bd5', '#1f4a8a'],
      [-7, 27, '#e8b830', '#9a6e12'],
      [-1, 33, '#c45ad6', '#7a2e8a'],
      [11, 35, '#d63a3a', '#8e1f22'],
      [-12, 41, '#3a7bd5', '#1f4a8a'],
      [3, 44, '#d63a3a', '#8e1f22'],
      [14, 46, '#e8b830', '#9a6e12'],
      [-7, 48, '#c45ad6', '#7a2e8a'],
    ];
    for (const [dx, y, col, dark] of balls) {
      if (treeBodyAt(dx, y) < 0 || treeBodyAt(dx + 2, y + 2) < 0) continue;
      P('#0c2e1b', TREE_CX + dx, y + 3, 3, 1);
      P(dark, TREE_CX + dx, y, 3, 3);
      P(col, TREE_CX + dx, y, 2, 2);
      P('#fff8e8', TREE_CX + dx, y, 1, 1);
      P('#d8d0b0', TREE_CX + dx + 1, y - 1, 1, 1);
    }
    // 禮物盒（盒子有亮面、暗面，蝴蝶結）
    const gifts: [number, number, number, string, string, string][] = [
      [-24, 9, 8, '#d9483a', '#a32e26', '#ffd34a'],
      [-15, 6, 5, '#3f9b5a', '#2a6e3e', '#ff8ad8'],
      [12, 8, 7, '#3a7bd5', '#28589c', '#f4eee2'],
      [20, 6, 5, '#f2c230', '#b88e16', '#d9483a'],
    ];
    for (const [dx, w, h, box, dark, ribbon] of gifts) {
      const gx = TREE_CX + dx;
      P(box, gx, TREE_BASE - h, w, h);
      P(dark, gx, TREE_BASE - h, 1, h);
      P(dark, gx, TREE_BASE - 1, w, 1);
      P('rgba(255,255,255,0.35)', gx + 1, TREE_BASE - h, w - 2, 1);
      P(ribbon, gx + Math.floor(w / 2), TREE_BASE - h, 1, h);
      P(ribbon, gx, TREE_BASE - Math.ceil(h / 2), w, 1);
      P(ribbon, gx + Math.floor(w / 2) - 2, TREE_BASE - h - 2, 2, 2);
      P(ribbon, gx + Math.floor(w / 2) + 1, TREE_BASE - h - 2, 2, 2);
      P(dark, gx + Math.floor(w / 2), TREE_BASE - h - 1, 1, 1);
    }
    // 星星
    STAR.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx += 1) if (row[rx] === '#') P(rx < 3 || ry > 4 ? '#e8a820' : '#ffd84a', TREE_CX - 3 + rx, ry);
    });
    P('#fff6c0', TREE_CX, 2, 1, 2);
  });
}

// 聖誕樹：cx 是樹幹中心、base 是地面線（像素）；s = 1 是小樹（高約 4 格）、s = 2 是大樹（高約 8 格）
// 晚上的光暈由各場景的燈光層畫（圓形漸層），這裡只畫燈泡和星星的一點光
export function drawXmasTree(c: CanvasRenderingContext2D, cx: number, base: number, s: 1 | 2, seconds: number): void {
  const u = s;
  const ox = cx - TREE_CX * u;
  const oy = base - TREE_BASE * u;
  blit(c, treeSprite(u), ox, oy + TREE_H * u);
  // 燈：沿著燈串一顆顆輪流亮，顏色慢慢換
  const tick = Math.floor(seconds * 2.5);
  LIGHTS.forEach(([dx, y], i) => {
    const on = (i + tick) % 4 !== 0;
    if (!on) return;
    const col = BULBS[(i + Math.floor(tick / 4)) % BULBS.length] ?? '#ffd34a';
    const bx = ox + Math.round(TREE_CX + dx) * u;
    const by = oy + Math.round(y) * u;
    px(c, col, bx, by, u, u * 2);
    if ((i + tick) % 4 === 1) px(c, 'rgba(255,255,255,0.8)', bx, by, u, u);
  });
  // 星星一閃一閃
  const tw = (Math.sin(seconds * 3) + 1) / 2;
  px(c, `rgba(255,246,190,${0.35 + tw * 0.5})`, ox + (TREE_CX - 4) * u, oy + 2 * u, 9 * u, u);
  px(c, `rgba(255,246,190,${0.35 + tw * 0.5})`, ox + TREE_CX * u, oy - 2 * u, u, 9 * u);
}
