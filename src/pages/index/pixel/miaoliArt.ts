// 苗栗三義・舊山線的美術：北邊關刀山一帶的山稜、相思樹林；舊山線鐵道（東邊的隧道口、鐵道自行車來回騎）；
// 勝興車站（日式木造站房、屋簷的虎牙板、月台的站名牌、「海拔最高點」石碑）；西邊山谷上的鐵橋和前面龍騰斷橋的紅磚橋墩、觀景台；
// 勝興老街（擂茶店裡的擂缽和擂棍、藍染布簾、粄條店、客家花布的麻糬攤、木雕店）；南邊山坡的油桐樹（台灣時間 4–5 月開白花、落一地）。
// 最後組成 CityScene 用的 MIAOLI。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { DECK_BENCH, MIAOLI_SEATS, MIAOLI_SHOPS, ML, PLATFORM_BENCHES, PLATFORM_BENCH_Y, TEA_TABLES, TEA_TABLE_Y, TUNG_BENCH } from './miaoli';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, drawBench } from './cityArt';
import { drawLantern, tiledRoof } from './kyotoArt';

// ── 季節：油桐花（台灣時間 4、5 月開花）──
let monthAt = -Infinity;
let monthVal = 1;
function taipeiMonth(): number {
  const now = Date.now();
  if (now - monthAt > 60000) {
    monthAt = now;
    monthVal = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Taipei' }).format(new Date(now)));
  }
  return monthVal;
}
export function tungBloom(): boolean {
  const m = taipeiMonth();
  return m === 4 || m === 5;
}

const BRICK = '#b0533c';
const BRICK_DARK = '#8f3f2d';
const WOOD = '#7a5a3e';
const WOOD_DARK = '#5a4030';
const INDIGO = '#26386a';

// 樹冠：一團一團的圓
function blob(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

// 紅磚牆的磚縫
function bricks(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, base = BRICK, joint = BRICK_DARK): void {
  px(c, base, x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += 3, row += 1) {
    px(c, joint, x0, y + 2, w, 1);
    for (let x = x0 + (row % 2) * 3; x < x0 + w; x += 6) px(c, joint, x, y, 1, 2);
  }
}

// ── 地面（畫一次）──
export function paintMiaoliGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1935);
  const W = ML.W * T;
  const sky = c.createLinearGradient(0, 0, 0, 5 * T);
  sky.addColorStop(0, '#86bfe6');
  sky.addColorStop(1, '#e4f0f2');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 6 * T);
  // 遠山（關刀山一帶的山稜，霧霧的藍綠色）：西邊一座比較高的山頭
  c.fillStyle = '#93abb0';
  c.beginPath();
  c.moveTo(0, 6 * T);
  for (let x = 0; x <= W; x += 8) {
    const peak = Math.max(0, 1 - Math.abs(x - W * 0.3) / (W * 0.22)) * 22;
    c.lineTo(x, 3 * T - peak + Math.sin(x * 0.011) * 8 + Math.sin(x * 0.037) * 3);
  }
  c.lineTo(W, 6 * T);
  c.fill();
  // 近一點的山稜
  c.fillStyle = '#6a9060';
  c.beginPath();
  c.moveTo(0, 8 * T);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, 4.3 * T + Math.sin(x * 0.009 + 1.3) * 10 + Math.sin(x * 0.031) * 4);
  c.lineTo(W, 8 * T);
  c.fill();
  // 相思樹林（橄欖綠、細細的葉子）
  px(c, '#55733c', 0, 6.4 * T, W, (ML.forest - 6.4) * T + 6);
  for (let i = 0; i < 420; i += 1) {
    const x = rand() * W;
    const y = 5.2 * T + rand() * (ML.forest - 5) * T;
    blob(c, x, y, 3 + rand() * 5, ['#4d6b34', '#5e7d40', '#6b8a46', '#46622f'][Math.floor(rand() * 4)] ?? '#4d6b34');
  }
  for (let i = 0; i < 160; i += 1) px(c, 'rgba(200,220,150,0.35)', Math.floor(rand() * W), Math.floor(5.4 * T + rand() * (ML.forest - 5.4) * T), 2, 1);

  // 西邊的山谷（魚藤坪溪）：北坡的樹、谷底的溪、南邊的崖邊
  const vx1 = 22.4 * T;
  const v = ML.valley;
  px(c, '#3f6232', 0, ML.forest * T, vx1, (v.y1 - ML.forest) * T);
  for (let i = 0; i < 360; i += 1) {
    const y = ML.forest * T + rand() * 9.5 * T;
    const x = rand() * vx1;
    const dark = (y - ML.forest * T) / (9.5 * T);
    blob(c, x, y, 3 + rand() * 4, dark > 0.6 ? (rand() < 0.5 ? '#355428' : '#3a5c2c') : rand() < 0.5 ? '#4a6e38' : '#55783f');
  }
  // 谷底
  px(c, '#5a6a42', 0, 19.6 * T, vx1, (v.y1 - 19.6) * T);
  for (let i = 0; i < 120; i += 1) px(c, rand() < 0.5 ? '#6a7a4e' : '#4e5e3a', Math.floor(rand() * vx1), Math.floor(19.6 * T + rand() * 4 * T), 3, 2);
  // 北坡跟谷底的交界：草叢、灌木（不要一條直線）
  for (let i = 0; i < 90; i += 1) blob(c, rand() * vx1, 19.4 * T + rand() * 10, 3 + rand() * 4, rand() < 0.5 ? '#3a5c2c' : '#4e6a3a');
  // 溪水（從東邊的山坡流下來，往西流）
  for (let x = 0; x < vx1; x += 2) {
    const cy = 21.6 * T + Math.sin(x * 0.02) * 8 + Math.sin(x * 0.051) * 3;
    px(c, '#5d8fa0', x, Math.round(cy - 5), 2, 10);
    px(c, '#82b6c4', x, Math.round(cy - 2), 2, 3);
  }
  for (let i = 0; i < 40; i += 1) {
    const x = Math.floor(rand() * vx1);
    const cy = 21.6 * T + Math.sin(x * 0.02) * 8 + Math.sin(x * 0.051) * 3;
    px(c, '#9a958a', x, Math.round(cy - 7 + rand() * 14), 4, 3);
  }
  // 南邊的崖邊（觀景台下面）
  px(c, '#7a6448', 0, (v.y1 - 0.8) * T, vx1, 0.8 * T);
  for (let x = 0; x < vx1; x += 5) px(c, '#665238', x, (v.y1 - 0.8) * T + (x % 3), 3, 6);
  // 東邊往月台爬上去的坡
  const slope = c.createLinearGradient(19 * T, 0, vx1, 0);
  slope.addColorStop(0, 'rgba(90,120,70,0)');
  slope.addColorStop(1, 'rgba(110,140,80,0.9)');
  c.fillStyle = slope;
  c.fillRect(19 * T, ML.forest * T, vx1 - 19 * T, (v.y1 - ML.forest) * T);

  // 月台、老街跟山谷之間的石砌擋土牆
  const stoneWall = (x: number, y0: number, y1: number) => {
    px(c, '#8f8676', x - 6, y0 * T, 6, (y1 - y0) * T);
    px(c, '#a69c8a', x - 2, y0 * T, 2, (y1 - y0) * T);
    for (let y = y0 * T; y < y1 * T; y += 5) px(c, '#766e60', x - 6, Math.round(y), 4, 1);
  };
  stoneWall(vx1, ML.rail.y1, ML.street.y0);
  stoneWall(21.6 * T, ML.street.y0, v.y1);
  px(c, '#8f8676', 21.6 * T - 6, ML.street.y0 * T - 2, vx1 - 21.6 * T + 6, 3);
  // 鐵道（山谷上那段是鐵橋，另外畫）：碎石、枕木、兩條鐵軌
  const rx0 = vx1;
  px(c, '#8a8378', rx0, ML.rail.y0 * T, W - rx0, (ML.rail.y1 - ML.rail.y0) * T);
  for (let i = 0; i < 500; i += 1) px(c, rand() < 0.5 ? '#77706a' : '#9c958a', Math.floor(rx0 + rand() * (W - rx0)), Math.floor(ML.rail.y0 * T + rand() * (ML.rail.y1 - ML.rail.y0) * T), 2, 1);
  for (let x = rx0; x < W; x += 7) px(c, '#5a4636', x, Math.round(ML.rail.y0 * T + 3), 4, Math.round((ML.rail.y1 - ML.rail.y0) * T - 6));
  for (const ry of [ML.rail.mid - 0.38, ML.rail.mid + 0.38]) {
    px(c, '#6a6f78', rx0, Math.round(ry * T) - 1, W - rx0, 3);
    px(c, '#c9ced6', rx0, Math.round(ry * T) - 1, W - rx0, 1);
  }

  // 月台：灰色水泥、靠鐵道那邊的白邊和黃線
  const p = ML.platform;
  px(c, '#c8c0b0', p.x0 * T, p.y0 * T, (p.x1 - p.x0) * T, (p.y1 - p.y0) * T);
  for (let x = p.x0 * T; x < p.x1 * T; x += 16) px(c, '#b8b0a0', x, p.y0 * T, 1, (p.y1 - p.y0) * T);
  for (let y = p.y0 * T + 12; y < p.y1 * T; y += 12) px(c, '#b8b0a0', p.x0 * T, y, (p.x1 - p.x0) * T, 1);
  px(c, '#e8e2d2', p.x0 * T, p.y0 * T, (p.x1 - p.x0) * T, 3);
  px(c, '#e8c33a', p.x0 * T, p.y0 * T + 6, (p.x1 - p.x0) * T, 1);
  px(c, '#8f8778', p.x0 * T, p.y0 * T + 3, (p.x1 - p.x0) * T, 1);
  // 月台跟老街之間：店屋後面的泥土地
  px(c, '#b5a684', 22.4 * T, p.y1 * T, (ML.house.x1 - 22.4) * T, (ML.shopLine - p.y1) * T);
  for (let i = 0; i < 120; i += 1) px(c, rand() < 0.5 ? '#a89876' : '#c2b48f', Math.floor(22.4 * T + rand() * 33 * T), Math.floor(p.y1 * T + rand() * 4 * T), 2, 1);
  px(c, '#a89876', 22.4 * T, p.y1 * T, (p.x1 - 22.4) * T, 1);
  px(c, '#b5a684', 22.4 * T, p.y0 * T, (p.x0 - 22.4) * T, (p.y1 - p.y0) * T);

  // 東邊的山（隧道穿過去）
  c.fillStyle = '#4f7438';
  c.beginPath();
  c.moveTo(p.x1 * T, ML.shopLine * T);
  c.lineTo(p.x1 * T, 9 * T);
  c.quadraticCurveTo(53.5 * T, 5.2 * T, W, 5.6 * T);
  c.lineTo(W, ML.shopLine * T);
  c.fill();
  for (let i = 0; i < 70; i += 1) blob(c, p.x1 * T + 6 + rand() * (W - p.x1 * T), 6.5 * T + rand() * 12.5 * T, 3 + rand() * 4, rand() < 0.5 ? '#46682f' : '#5a8040');

  // 勝興老街：石板路、店前的紅磚水溝邊
  const s = ML.street;
  px(c, '#cfc6b2', 21.6 * T, s.y0 * T, W - 21.6 * T, (s.y1 - s.y0) * T);
  for (let y = s.y0 * T, row = 0; y < s.y1 * T; y += 10, row += 1) {
    px(c, '#bab09a', 21.6 * T, y, W - 21.6 * T, 1);
    for (let x = 21.6 * T + (row % 2) * 9; x < W; x += 18) px(c, '#bab09a', Math.round(x), y, 1, 10);
  }
  for (let i = 0; i < 60; i += 1) px(c, 'rgba(120,110,90,0.25)', Math.floor(21.6 * T + rand() * (W - 21.6 * T)), Math.floor(s.y0 * T + rand() * (s.y1 - s.y0) * T), 3, 2);
  bricks(c, Math.round(21.6 * T), s.y0 * T, Math.round(W - 21.6 * T), 4);

  // 南邊的山坡：草地
  px(c, '#7aa458', 0, ML.slope * T, W, (ML.H - ML.slope) * T);
  for (let i = 0; i < 1300; i += 1) px(c, rand() < 0.5 ? '#6c9a4c' : '#8ab466', Math.floor(rand() * W), Math.floor(ML.slope * T + rand() * (ML.H - ML.slope) * T), 2, 1);
  for (let i = 0; i < 60; i += 1) px(c, ['#f4e27a', '#ffffff', '#e8a0c0'][i % 3] ?? '#fff', Math.floor(rand() * W), Math.floor((ML.slope + 1) * T + rand() * 12 * T), 1, 1);
  // 老街南邊的石頭路緣、草叢
  px(c, '#a69c8a', 21.6 * T, s.y1 * T, W - 21.6 * T, 3);
  px(c, '#8f8676', 21.6 * T, s.y1 * T + 3, W - 21.6 * T, 1);
  for (let x = 21.6 * T; x < W; x += 7) blob(c, x + rand() * 4, s.y1 * T + 6 + rand() * 3, 2 + rand() * 2, rand() < 0.5 ? '#5f8f44' : '#6c9a4c');
  // 碎石小路：老街 → 山坡 → 西邊觀景台／東邊油桐樹下
  const path = (pts: [number, number][]) => {
    for (const [w, col] of [[22, '#b49c78'], [18, '#cdb68e']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      pts.forEach(([x, y], k) => (k === 0 ? c.moveTo(x * T, y * T) : c.lineTo(x * T, y * T)));
      c.stroke();
    }
  };
  path([[32.4, 24.2], [32.6, 28.6], [27, 28.2], [21, 26.4], [19.6, 26]]);
  path([[32.6, 28.6], [36.4, 32.3], [44, 32.6], [50, 34.2], [55.8, 34.4]]);
  for (let i = 0; i < 90; i += 1) px(c, 'rgba(140,120,90,0.4)', Math.floor(20 * T + rand() * 36 * T), Math.floor(25 * T + rand() * 10 * T), 2, 1);
  // 觀景台：木頭地板
  const dk = ML.deck;
  px(c, '#6a4a2e', dk.x0 * T - 2, dk.y0 * T, (dk.x1 - dk.x0) * T + 4, (dk.y1 - dk.y0) * T + 2);
  px(c, '#9a6a40', dk.x0 * T, dk.y0 * T, (dk.x1 - dk.x0) * T, (dk.y1 - dk.y0) * T);
  for (let y = dk.y0 * T; y < dk.y1 * T; y += 5) px(c, '#84582f', dk.x0 * T, Math.round(y) + 4, (dk.x1 - dk.x0) * T, 1);
  for (let y = dk.y0 * T, row = 0; y < dk.y1 * T; y += 5, row += 1) for (let x = dk.x0 * T + (row % 3) * 13; x < dk.x1 * T; x += 40) px(c, '#84582f', Math.round(x), Math.round(y), 1, 4);
  // 最南邊的樹林
  for (let i = 0; i < 260; i += 1) blob(c, rand() * W, 35.8 * T + rand() * 2.4 * T, 4 + rand() * 6, ['#3f6a34', '#4d7a3c', '#5a8a46'][Math.floor(rand() * 3)] ?? '#4d7a3c');
  // 開花季：草地上散落的油桐花
  if (tungBloom()) {
    for (let i = 0; i < 260; i += 1) {
      const x = Math.floor(rand() * W);
      const y = Math.floor((ML.slope + 0.4) * T + rand() * 11 * T);
      px(c, '#fbfaf2', x, y, 2, 2);
      if (i % 3 === 0) px(c, '#e8a090', x, y, 1, 1);
    }
  }
}

// ── 鐵橋（1938 年新建的那座，畫在斷橋後面）：混凝土橋墩、鋼板梁、中間一段桁架 ──
function drawSteelBridge(c: CanvasRenderingContext2D): void {
  const x1 = 22.4 * T;
  const top = Math.round((ML.rail.y0 + 0.1) * T);
  // 橋墩
  for (const x of [4.6, 10.6, 16.6]) {
    const cx = Math.round(x * T);
    const base = 19.8 * T;
    c.fillStyle = '#9a968c';
    c.beginPath();
    c.moveTo(cx - 5, top + 12);
    c.lineTo(cx + 5, top + 12);
    c.lineTo(cx + 8, base);
    c.lineTo(cx - 8, base);
    c.fill();
    px(c, 'rgba(255,255,255,0.18)', cx - 5, top + 12, 2, base - top - 12);
    px(c, 'rgba(0,0,0,0.18)', cx + 3, top + 12, 3, base - top - 12);
  }
  // 鋼板梁
  px(c, '#3e4a46', 0, top + 4, x1, 9);
  px(c, '#56645e', 0, top + 4, x1, 2);
  for (let x = 4; x < x1; x += 12) px(c, '#334039', x, top + 6, 1, 7);
  // 中間一段桁架（三角形的鋼構）
  const tx0 = 6.2 * T;
  const tx1 = 15 * T;
  c.strokeStyle = '#4a5852';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(tx0, top + 4);
  c.lineTo(tx0 + 10, top - 16);
  c.lineTo(tx1 - 10, top - 16);
  c.lineTo(tx1, top + 4);
  for (let x = tx0 + 10, k = 0; x < tx1 - 10; x += 14, k += 1) {
    c.moveTo(x, top - 16);
    c.lineTo(x + 7, top + 4);
    c.lineTo(Math.min(x + 14, tx1 - 10), top - 16);
  }
  c.stroke();
  // 橋面：枕木、鐵軌
  px(c, '#6a5a4a', 0, top, x1, 4);
  for (let x = 0; x < x1; x += 7) px(c, '#4a3a2c', x, top - 1, 4, 5);
  for (const ry of [ML.rail.mid - 0.38, ML.rail.mid + 0.38]) {
    px(c, '#6a6f78', 0, Math.round(ry * T) - 1, x1, 3);
    px(c, '#c9ced6', 0, Math.round(ry * T) - 1, x1, 1);
  }
}

// ── 龍騰斷橋：紅磚橋墩（花崗石的腰帶和帽），北端還留著一段完整的拱，其他只剩斷掉的拱腳 ──
const PIER_TOPS = [13.4, 13.4, 13.9, 16.4, 14.2];
function pierSprite(i: number): HTMLCanvasElement {
  const base = ML.pierBase;
  const topY = PIER_TOPS[i] ?? 14;
  const h = Math.round((base - topY) * T) + 8;
  const w = 44;
  return cached(`ml-pier-${i}`, w, h, (c) => {
    const cx = w / 2;
    const rand = seeded(40 + i);
    // 往上收窄的磚柱
    for (let y = 8; y < h; y += 1) {
      const t = (y - 8) / (h - 8);
      const half = Math.round(9 + t * 4);
      px(c, BRICK, cx - half, y, half * 2, 1);
      if ((y - 8) % 3 === 2) px(c, BRICK_DARK, cx - half, y, half * 2, 1);
      else for (let x = cx - half + ((Math.floor(y / 3) % 2) * 3); x < cx + half; x += 6) px(c, BRICK_DARK, x, y, 1, 1);
      px(c, 'rgba(255,220,200,0.14)', cx - half, y, 2, 1);
      px(c, 'rgba(0,0,0,0.18)', cx + half - 3, y, 3, 1);
    }
    // 中間凹進去的一條（立面的縱線）
    px(c, 'rgba(0,0,0,0.12)', cx - 2, 14, 4, h - 26);
    // 花崗石：底座、腰帶
    px(c, '#b8b2a4', cx - 15, h - 8, 30, 8);
    px(c, '#d4cec0', cx - 15, h - 8, 30, 1);
    const band = Math.round(h * 0.45);
    px(c, '#c8c2b4', cx - 12, band, 24, 3);
    if (i === 3) {
      // 921 地震震落上半部：參差的斷口
      for (let x = cx - 9; x < cx + 9; x += 3) {
        const d = 2 + Math.floor(rand() * 6);
        c.clearRect(x, 8, 3, d);
        px(c, BRICK_DARK, x, 8 + d, 3, 1);
      }
      return;
    }
    // 頂上的石帽、兩邊斷掉的拱腳
    px(c, '#c8c2b4', cx - 11, 8, 22, 3);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 8; k += 1) {
        const x = side < 0 ? cx - 11 - k - 1 : cx + 11 + k;
        const drop = Math.round((k * k) / 6);
        px(c, BRICK, x, 11 + drop, 1, 5);
        px(c, BRICK_DARK, x, 15 + drop, 1, 1);
      }
    }
  });
}
// 北端（西邊）還在的一段拱：兩座橋墩之間的半圓磚拱，上面一道矮牆
function drawIntactArch(c: CanvasRenderingContext2D): void {
  const [a = 2.6, b = 6.6] = ML.piers;
  const top = Math.round((PIER_TOPS[0] ?? 13.4) * T) + 8;
  const x0 = Math.round(a * T) + 10;
  const x1 = Math.round(b * T) - 10;
  const r = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  px(c, BRICK, x0 - 2, top - 2, x1 - x0 + 4, 6);
  c.strokeStyle = BRICK;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(cx, top + r * 0.85, r, Math.PI * 1.02, Math.PI * 1.98);
  c.stroke();
  c.strokeStyle = BRICK_DARK;
  c.lineWidth = 1;
  for (let k = 0; k <= 12; k += 1) {
    const ang = Math.PI * (1.04 + (k / 12) * 0.92);
    c.beginPath();
    c.moveTo(cx + Math.cos(ang) * (r - 2), top + r * 0.85 + Math.sin(ang) * (r - 2));
    c.lineTo(cx + Math.cos(ang) * (r + 2), top + r * 0.85 + Math.sin(ang) * (r + 2));
    c.stroke();
  }
  px(c, BRICK, x0 - 2, top - 2, 4, r);
  px(c, BRICK, x1 - 2, top - 2, 4, r);
  px(c, '#c8c2b4', x0 - 4, top - 4, x1 - x0 + 8, 2);
  // 西端的橋台（貼著山壁的磚牆）
  px(c, BRICK, 0, top - 2, Math.round(a * T) - 8, 34);
  bricks(c, 0, top - 2, Math.round(a * T) - 8, 34);
  px(c, '#c8c2b4', 0, top - 4, Math.round(a * T) - 8, 2);
}
function drawPiers(c: CanvasRenderingContext2D): void {
  ML.piers.forEach((x, i) => {
    px(c, 'rgba(0,0,0,0.25)', Math.round(x * T) - 17, Math.round(ML.pierBase * T) - 2, 34, 4);
    blit(c, pierSprite(i), x * T - 22, ML.pierBase * T);
  });
  drawIntactArch(c);
}

// ── 觀景台的欄杆、木牌 ──
function drawDeckRail(c: CanvasRenderingContext2D): void {
  const y = Math.round(ML.deck.y0 * T) + 2;
  const x0 = Math.round(ML.deck.x0 * T);
  const x1 = Math.round(ML.deck.x1 * T);
  for (let x = x0; x <= x1; x += 12) {
    px(c, '#5a3e26', x, y - 12, 3, 13);
    px(c, '#7a5634', x, y - 12, 1, 13);
  }
  px(c, '#7a5634', x0, y - 12, x1 - x0 + 3, 2);
  px(c, '#9a6e44', x0, y - 12, x1 - x0 + 3, 1);
  px(c, '#6a4a2e', x0, y - 6, x1 - x0 + 3, 2);
}
function drawDeckSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(19.2 * T);
  const by = Math.round(26.9 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 2);
  px(c, '#5a3e26', cx - 7, by - 22, 2, 22);
  px(c, '#5a3e26', cx + 5, by - 22, 2, 22);
  px(c, '#8a5a32', cx - 13, by - 30, 26, 13);
  px(c, '#f0e2c0', cx - 12, by - 29, 24, 11);
  text(c, '龍騰斷橋', cx, by - 25.5, '#5a2a16', `900 5px ${SERIF_TC}`);
  text(c, 'Longteng Bridge', cx, by - 20.5, '#7a4a2a', `700 3px ${FONT_TC}`);
}

// ── 勝興車站：深色木板牆、黑瓦屋頂、正面的山牆和屋簷的虎牙板 ──
function stationSprite(): HTMLCanvasElement {
  const w = Math.round((ML.station.x1 - ML.station.x0) * T);
  const h = 86;
  return cached('ml-station', w, h, (c) => {
    const cx = w / 2;
    // 石頭基座
    px(c, '#9a948a', 2, h - 5, w - 4, 5);
    px(c, '#b8b2a6', 2, h - 5, w - 4, 1);
    // 木板牆
    px(c, '#6e5640', 8, 42, w - 16, h - 47);
    for (let y = 44; y < h - 5; y += 3) px(c, '#5c4634', 8, y, w - 16, 1);
    for (let x = 8; x < w - 8; x += 34) px(c, '#4a382a', x, 42, 3, h - 47);
    px(c, '#4a382a', w - 11, 42, 3, h - 47);
    // 窗：白框、上下推的格子窗
    for (const x of [16, 46, w - 60, w - 30]) {
      px(c, '#efe8d6', x - 1, 50, 16, 20);
      px(c, '#566a7a', x + 1, 52, 12, 16);
      px(c, '#efe8d6', x + 1, 59, 12, 1);
      px(c, '#efe8d6', x + 7, 52, 1, 16);
      px(c, 'rgba(255,255,255,0.35)', x + 2, 53, 3, 2);
    }
    // 入口
    px(c, '#efe8d6', cx - 18, 52, 36, h - 57);
    px(c, '#2e221a', cx - 16, 54, 32, h - 59);
    for (let x = cx - 16; x < cx + 16; x += 8) px(c, '#6e5640', x, 54, 1, h - 59);
    px(c, 'rgba(255,230,170,0.25)', cx - 14, 56, 28, 6);
    // 黑瓦屋頂（寄棟：上窄下寬）
    c.fillStyle = '#3e4148';
    c.beginPath();
    c.moveTo(0, 44);
    c.lineTo(30, 18);
    c.lineTo(w - 30, 18);
    c.lineTo(w, 44);
    c.fill();
    for (let y = 22; y < 44; y += 4) px(c, 'rgba(255,255,255,0.08)', 30 - (y - 18) * 1.15, y, w - 60 + (y - 18) * 2.3, 1);
    px(c, '#2a2c32', 22, 17, w - 44, 3);
    // 屋簷的虎牙板（一排尖尖的木板）
    px(c, '#d8cbaa', 0, 43, w, 2);
    for (let x = 0; x < w; x += 5) {
      c.fillStyle = '#d8cbaa';
      c.beginPath();
      c.moveTo(x, 45);
      c.lineTo(x + 5, 45);
      c.lineTo(x + 2.5, 49);
      c.fill();
    }
    // 正面突出來的山牆（入口上方）
    c.fillStyle = '#3e4148';
    c.beginPath();
    c.moveTo(cx - 38, 46);
    c.lineTo(cx, 6);
    c.lineTo(cx + 38, 46);
    c.fill();
    c.fillStyle = '#8a6a4a';
    c.beginPath();
    c.moveTo(cx - 28, 42);
    c.lineTo(cx, 14);
    c.lineTo(cx + 28, 42);
    c.fill();
    for (let x = cx - 26; x < cx + 26; x += 4) px(c, 'rgba(0,0,0,0.15)', x, 18 + Math.abs(x - cx), 1, 26 - Math.abs(x - cx));
    // 山牆的虎牙板
    for (let k = 0; k < 9; k += 1) {
      for (const side of [-1, 1]) {
        const x = cx + side * (4 + k * 4);
        const y = 10 + k * 4;
        c.fillStyle = '#d8cbaa';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + side * 4, y + 4);
        c.lineTo(x + side * 1, y + 7);
        c.fill();
      }
    }
    px(c, '#2a2c32', cx - 1, 2, 2, 6);
    // 站名的木牌
    px(c, '#3a2a1e', cx - 20, 28, 40, 12);
    px(c, '#f4efe2', cx - 19, 29, 38, 10);
    text(c, '勝興車站', cx, 34.5, '#1a1410', `900 7px ${SERIF_TC}`);
  });
}

// 晚上：站房和店裡的燈亮起來（窗戶、入口、店面）
function drawWindowsLit(c: CanvasRenderingContext2D, d: DrawCtx, shops: boolean): void {
  if (!d.night) return;
  if (shops) {
    drawShopsLit(c);
    return;
  }
  const sx = ML.station.x0 * T;
  const w = (ML.station.x1 - ML.station.x0) * T;
  const top = ML.station.line * T - 86;
  for (const x of [16, 46, w - 60, w - 30]) {
    px(c, 'rgba(255, 214, 140, 0.85)', sx + x + 1, top + 52, 12, 16);
    px(c, 'rgba(120, 80, 40, 0.6)', sx + x + 7, top + 52, 1, 16);
  }
  px(c, 'rgba(255, 210, 140, 0.8)', sx + w / 2 - 16, top + 54, 32, 27);
}
function drawShopsLit(c: CanvasRenderingContext2D): void {
  const shopTop = (h: number) => ML.shopLine * T - h;
  const fronts: [number, number, number, number][] = [
    [mid(ML.teaShop) - 34, shopTop(60) + 41, 68, 5],
    [ML.banTiao.x0 * T + 16, shopTop(56) + 40, (ML.banTiao.x1 - ML.banTiao.x0) * T - 32, 6],
    [ML.mochi.x0 * T + 10, shopTop(50) + 24, (ML.mochi.x1 - ML.mochi.x0) * T - 20, 8],
    [ML.carving.x0 * T + 8, shopTop(56) + 31, 22, 9],
    [ML.carving.x1 * T - 30, shopTop(56) + 31, 22, 9],
  ];
  for (const [x, y, fw, fh] of fronts) px(c, 'rgba(255, 210, 140, 0.55)', Math.round(x), Math.round(y), Math.round(fw), fh);
}
const mid = (r: { x0: number; x1: number }) => ((r.x0 + r.x1) / 2) * T;

// 月台上的站名牌（白底黑字、下面寫兩邊的站）
function drawSignBoard(c: CanvasRenderingContext2D): void {
  const cx = Math.round(ML.signBoard.x * T);
  const by = Math.round(ML.signBoard.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 22, by - 1, 44, 3);
  px(c, '#3a3d45', cx - 18, by - 24, 2, 24);
  px(c, '#3a3d45', cx + 16, by - 24, 2, 24);
  px(c, '#2a2c32', cx - 24, by - 36, 48, 22);
  px(c, '#f6f6f2', cx - 23, by - 35, 46, 20);
  text(c, '勝興', cx, by - 29, '#15171f', `900 9px ${SERIF_TC}`);
  text(c, 'Shengxing', cx, by - 22.5, '#3a3d45', `700 4px ${FONT_TC}`);
  px(c, '#1f5fa8', cx - 23, by - 19, 46, 4);
  text(c, '◀ 三義', cx - 12, by - 17, '#ffffff', `700 3px ${FONT_TC}`);
  text(c, '泰安 ▶', cx + 12, by - 17, '#ffffff', `700 3px ${FONT_TC}`);
}

// 「海拔最高點」石碑：402.326 公尺
function drawMonument(c: CanvasRenderingContext2D): void {
  const cx = Math.round(ML.monument.x * T);
  const by = Math.round(ML.monument.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 12, by - 1, 24, 3);
  px(c, '#8f8a80', cx - 12, by - 5, 24, 5);
  px(c, '#a8a296', cx - 12, by - 5, 24, 1);
  px(c, '#c9c4b8', cx - 9, by - 34, 18, 29);
  px(c, '#e0dbd0', cx - 9, by - 34, 2, 29);
  px(c, '#9a958a', cx + 7, by - 34, 2, 29);
  px(c, '#b0aa9e', cx - 10, by - 37, 20, 3);
  text(c, '縱貫線', cx, by - 30, '#3a3d45', `900 4px ${FONT_TC}`);
  text(c, '最高點', cx, by - 25, '#b02a1e', `900 5px ${FONT_TC}`);
  text(c, '海拔', cx, by - 19.5, '#3a3d45', `700 3px ${FONT_TC}`);
  text(c, '402.326M', cx, by - 15, '#b02a1e', `900 3.5px ${FONT_TC}`);
}

// 月台的木頭長椅（沒有椅背，背對畫面看鐵道）
function drawPlankBench(c: CanvasRenderingContext2D, x: number, y: number, w = 2.4): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a3e26', cx - half + 3, by - 3, 3, 4);
  px(c, '#5a3e26', cx + half - 6, by - 3, 3, 4);
  px(c, '#8a5a32', cx - half, by - 7, half * 2, 5);
  px(c, '#b07a46', cx - half, by - 7, half * 2, 1);
  px(c, '#6e4626', cx - half, by - 3, half * 2, 1);
}

// 月台的老式路燈（白色燈罩）
function drawPlatformLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#2f333b', cx, by - 30, 2, 30);
  px(c, '#2f333b', cx - 1, by - 4, 4, 4);
  px(c, '#2f333b', cx - 5, by - 31, 12, 2);
  px(c, night ? '#fff4c8' : '#eceae2', cx - 4, by - 29, 10, 5);
  if (night) glow(c, cx + 1, by - 27, 14, '255, 230, 160', 0.55);
}

// ── 隧道口（舊山線的隧道：石頭的牆、磚砌的拱圈）──
function drawTunnel(c: CanvasRenderingContext2D): void {
  const cx = Math.round((ML.tunnel.x + 1.5) * T);
  const by = Math.round(ML.rail.y1 * T);
  const half = 26;
  // 擋土牆（花崗石塊）
  px(c, '#8f8676', cx - half - 6, by - 58, half * 2 + 12, 58);
  for (let y = by - 58, row = 0; y < by; y += 7, row += 1) {
    px(c, '#766e60', cx - half - 6, y, half * 2 + 12, 1);
    for (let x = cx - half - 6 + (row % 2) * 7; x < cx + half + 6; x += 14) px(c, '#766e60', x, y, 1, 7);
  }
  px(c, '#a69c8a', cx - half - 8, by - 62, half * 2 + 16, 5);
  // 拱圈（紅磚）＋黑黑的洞
  const r = 18;
  const ay = by - 22;
  c.fillStyle = BRICK;
  c.beginPath();
  c.arc(cx - 8, ay, r + 5, Math.PI, 0);
  c.lineTo(cx - 8 + r + 5, by);
  c.lineTo(cx - 8 - r - 5, by);
  c.fill();
  c.fillStyle = '#15120f';
  c.beginPath();
  c.arc(cx - 8, ay, r, Math.PI, 0);
  c.lineTo(cx - 8 + r, by);
  c.lineTo(cx - 8 - r, by);
  c.fill();
  c.strokeStyle = BRICK_DARK;
  c.lineWidth = 1;
  for (let k = 0; k <= 10; k += 1) {
    const a = Math.PI + (k / 10) * Math.PI;
    c.beginPath();
    c.moveTo(cx - 8 + Math.cos(a) * r, ay + Math.sin(a) * r);
    c.lineTo(cx - 8 + Math.cos(a) * (r + 5), ay + Math.sin(a) * (r + 5));
    c.stroke();
  }
  // 洞裡的鐵軌
  px(c, '#4a4d55', cx - 8 - r, Math.round((ML.rail.mid - 0.38) * T) - 1, r, 2);
  px(c, '#4a4d55', cx - 8 - r, Math.round((ML.rail.mid + 0.38) * T) - 1, r, 2);
  // 牆頂的草和樹
  for (const [dx, dy, rr, col] of [[-24, -66, 8, '#46682f'], [-6, -70, 10, '#5a8040'], [14, -67, 9, '#4f7438'], [28, -62, 7, '#5a8040']] as const) blob(c, cx + dx, by + dy, rr, col);
}

// ── 鐵道自行車：三台一隊，從隧道騎出來往西過鐵橋，再騎回來（用時間算，大家看到一樣）──
const BIKE_COLORS = ['#e8402e', '#f6c945', '#2f8fd8'];
const BIKE_SHIRTS = [['#3b82f6', '#f2f2f2'], ['#e25a8a', '#2a9a6a'], ['#f6a23a', '#5a5ad6']];
function bikeConvoy(seconds: number): { x: number; dir: 1 | -1 } | null {
  const cycle = 150;
  const t = seconds % cycle;
  const east = ML.tunnel.x + 0.4;
  const west = -2.6;
  if (t < 10) return null;
  if (t < 75) return { x: east - ((t - 10) / 65) * (east - west), dir: -1 };
  if (t < 85) return null;
  if (t < 150) return { x: west + ((t - 85) / 65) * (east - west), dir: 1 };
  return null;
}
function drawRailbike(c: CanvasRenderingContext2D, x: number, dir: 1 | -1, k: number, seconds: number): void {
  const cx = Math.round(x * T);
  const by = Math.round((ML.rail.mid + 0.5) * T);
  // 車架、輪子
  px(c, 'rgba(0,0,0,0.25)', cx - 14, by, 28, 2);
  px(c, '#2a2c32', cx - 13, by - 6, 26, 3);
  for (const wx of [-10, 7]) {
    px(c, '#15171f', cx + wx, by - 4, 4, 4);
    px(c, '#9aa0a8', cx + wx + 1, by - 3, 2, 2);
  }
  // 兩個人在踩（腳一上一下）
  const shirts = BIKE_SHIRTS[k % 3] ?? ['#3b82f6', '#f2f2f2'];
  [-5, 5].forEach((dx, j) => {
    const sx = cx + dx;
    const pedal = Math.sin(seconds * 6 + j) > 0 ? 1 : 0;
    px(c, '#2a2c32', sx - 2, by - 9 + pedal, 2, 4 - pedal);
    px(c, '#2a2c32', sx + 1, by - 8 - pedal, 2, 3 + pedal);
    px(c, shirts[j] ?? '#f2f2f2', sx - 3, by - 16, 6, 7);
    px(c, '#f2c9a0', sx - 2, by - 21, 5, 5);
    px(c, j === 0 ? '#2a1e16' : '#5a3a22', sx - 2, by - 22, 5, 2);
    px(c, '#f2c9a0', sx + dir * 2, by - 14, 2, 2);
  });
  // 遮陽棚
  const col = BIKE_COLORS[k % 3] ?? '#e8402e';
  px(c, '#3a3d45', cx - 11, by - 28, 1, 22);
  px(c, '#3a3d45', cx + 10, by - 28, 1, 22);
  px(c, col, cx - 13, by - 30, 26, 4);
  px(c, 'rgba(255,255,255,0.35)', cx - 13, by - 30, 26, 1);
}
function drawRailbikes(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const lead = bikeConvoy(d.seconds);
  if (!lead) return;
  c.save();
  c.beginPath();
  c.rect(0, ML.rail.y0 * T - 40, (ML.tunnel.x + 0.4) * T, 3.5 * T);
  c.clip();
  for (let k = 0; k < 3; k += 1) drawRailbike(c, lead.x - lead.dir * k * 2.2, lead.dir, k, d.seconds + k * 0.4);
  c.restore();
}

// ── 勝興老街的店屋 ──
// 擂茶店：紅磚牆、黑瓦、木格窗、門口掛藍染布簾，店裡的檯子上擺擂缽和擂棍
function teaShopSprite(): HTMLCanvasElement {
  const w = Math.round((ML.teaShop.x1 - ML.teaShop.x0) * T);
  const h = 60;
  return cached('ml-teashop', w, h, (c) => {
    const cx = w / 2;
    bricks(c, 4, 16, w - 8, h - 16);
    px(c, '#9a948a', 2, h - 3, w - 4, 3);
    // 木牌匾
    px(c, '#3a2a1e', cx - 26, 19, 52, 10);
    px(c, '#5a3e26', cx - 25, 20, 50, 8);
    text(c, '客家擂茶', cx, 24.5, '#f2d27a', `900 7px ${SERIF_TC}`);
    // 打開的店面：裡面的木架、罐子
    const ox0 = cx - 34;
    const ow = 68;
    px(c, '#3a2a1e', ox0 - 2, 30, ow + 4, h - 33);
    px(c, '#e6d0a4', ox0, 32, ow, h - 35);
    px(c, '#8a5a32', ox0 + 2, 38, ow - 4, 2);
    for (let x = ox0 + 4; x < ox0 + ow - 6; x += 8) px(c, ['#c98a3c', '#6a8a5a', '#d8c8a0', '#8a4a2a'][(x / 8) % 4 | 0] ?? '#c98a3c', x, 34, 5, 4);
    // 檯子上的擂缽（陶缽、裡面有溝紋）和擂棍、茶碗
    px(c, '#8a5a32', ox0 + 2, h - 14, ow - 4, 11);
    px(c, '#a8703f', ox0 + 2, h - 14, ow - 4, 2);
    const bx = ox0 + 18;
    const byy = h - 17;
    c.fillStyle = '#7a3e22';
    c.beginPath();
    c.ellipse(bx, byy + 1, 11, 5, 0, 0, Math.PI);
    c.fill();
    px(c, '#7a3e22', bx - 11, byy - 2, 22, 4);
    c.fillStyle = '#4a2414';
    c.beginPath();
    c.ellipse(bx, byy - 2, 10, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#9ab87a';
    c.beginPath();
    c.ellipse(bx, byy - 1.6, 7, 1.6, 0, 0, Math.PI * 2);
    c.fill();
    for (let k = -8; k <= 8; k += 3) px(c, 'rgba(255,220,180,0.35)', bx + k, byy, 1, 3);
    // 擂棍：一根斜斜的木棍插在缽裡
    c.strokeStyle = '#c9a070';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(bx + 1, byy - 2);
    c.lineTo(bx + 9, byy - 22);
    c.stroke();
    px(c, '#e0c090', bx + 8, byy - 23, 2, 2);
    for (const k of [0, 1, 2]) {
      px(c, '#f4efe2', ox0 + 40 + k * 8, h - 18, 5, 4);
      px(c, '#8ab06a', ox0 + 41 + k * 8, h - 18, 3, 1);
    }
    // 藍染布簾（四片，白色的花紋）
    for (let k = 0; k < 4; k += 1) {
      const x = ox0 + 1 + k * 17;
      px(c, INDIGO, x, 30, 15, 11);
      px(c, '#1c2a52', x + 14, 30, 1, 11);
      px(c, 'rgba(255,255,255,0.75)', x + 3, 34, 2, 2);
      px(c, 'rgba(255,255,255,0.75)', x + 10, 34, 2, 2);
      px(c, 'rgba(255,255,255,0.75)', x + 6, 37, 3, 2);
    }
    px(c, '#2a1e16', ox0 - 2, 29, ow + 4, 2);
    // 兩邊的木格窗
    for (const x of [8, w - 22]) {
      px(c, '#4a3020', x - 1, 32, 16, 18);
      px(c, '#d9c49a', x + 1, 34, 12, 14);
      for (let k = 1; k < 12; k += 3) px(c, '#5a3e26', x + 1 + k, 34, 1, 14);
      for (let k = 3; k < 14; k += 4) px(c, '#5a3e26', x + 1, 34 + k, 12, 1);
    }
    // 黑瓦屋頂
    tiledRoof(c, 2, 2, w - 4, 15, '#45484f');
  });
}

// 粄條店：木板店面、紅磚柱、藍布簾、窗裡冒煙的湯鍋
function banTiaoSprite(): HTMLCanvasElement {
  const w = Math.round((ML.banTiao.x1 - ML.banTiao.x0) * T);
  const h = 56;
  return cached('ml-bantiao', w, h, (c) => {
    const cx = w / 2;
    px(c, WOOD, 4, 16, w - 8, h - 16);
    for (let x = 4; x < w - 4; x += 4) px(c, WOOD_DARK, x, 16, 1, h - 16);
    bricks(c, 4, 16, 8, h - 16);
    bricks(c, w - 12, 16, 8, h - 16);
    px(c, '#9a948a', 2, h - 3, w - 4, 3);
    // 招牌
    px(c, '#f4efe2', cx - 22, 19, 44, 9);
    px(c, '#c62828', cx - 22, 19, 44, 1);
    text(c, '粄條・米食', cx, 23.5, '#a8201e', `900 6px ${SERIF_TC}`);
    // 店面：灶台、大湯鍋、一疊白白的粄條
    px(c, '#2e221a', 14, 30, w - 28, h - 33);
    px(c, '#e8d6b0', 16, 32, w - 32, h - 37);
    px(c, '#b8b2a6', 18, h - 15, w - 36, 12);
    px(c, '#d4cec0', 18, h - 15, w - 36, 1);
    px(c, '#5a5d66', 22, h - 22, 18, 7);
    px(c, '#7a7d86', 22, h - 22, 18, 1);
    for (let k = 0; k < 4; k += 1) px(c, '#f6f2e6', 48 + (k % 2) * 3, h - 18 - k * 2, 14, 2);
    px(c, '#e0c860', 66, h - 19, 6, 3);
    // 藍布簾
    for (let k = 0; k < 3; k += 1) {
      const x = 16 + k * Math.floor((w - 32) / 3);
      px(c, INDIGO, x, 30, Math.floor((w - 32) / 3) - 1, 10);
    }
    text(c, '手工', cx, 35, '#f4efe2', `900 6px ${SERIF_TC}`);
    tiledRoof(c, 2, 3, w - 4, 13, '#4a4d55');
  });
}

// 麻糬攤：紅磚小屋＋客家花布的遮雨棚
function mochiSprite(): HTMLCanvasElement {
  const w = Math.round((ML.mochi.x1 - ML.mochi.x0) * T);
  const h = 50;
  return cached('ml-mochi', w, h, (c) => {
    const cx = w / 2;
    bricks(c, 4, 8, w - 8, h - 8);
    tiledRoof(c, 2, 0, w - 4, 10, '#4a4d55');
    px(c, '#9a948a', 2, h - 3, w - 4, 3);
    px(c, '#2e221a', 8, 22, w - 16, h - 25);
    px(c, '#ead8b4', 10, 24, w - 20, h - 29);
    // 攤子的檯面：白白的麻糬、花生粉
    px(c, '#8a5a32', 6, h - 14, w - 12, 11);
    px(c, '#a8703f', 6, h - 14, w - 12, 2);
    for (let k = 0; k < 6; k += 1) {
      px(c, '#fbfaf4', 12 + k * 6, h - 18, 5, 4);
      px(c, 'rgba(0,0,0,0.12)', 12 + k * 6, h - 15, 5, 1);
    }
    px(c, '#d8b070', w - 22, h - 17, 12, 3);
    // 客家花布的棚子（紅底、粉紅的牡丹、綠葉）
    const ay = 14;
    px(c, '#c8283a', 0, ay, w, 10);
    for (let k = 0; k < w; k += 9) {
      const fx = k + 4;
      const fy = ay + 3 + ((k / 9) % 2) * 3;
      px(c, '#2a8a4a', fx - 3, fy + 1, 2, 2);
      px(c, '#2a8a4a', fx + 2, fy + 1, 2, 2);
      px(c, '#f48ab0', fx - 1, fy - 1, 3, 3);
      px(c, '#ffffff', fx, fy, 1, 1);
    }
    for (let x = 0; x < w; x += 6) {
      c.fillStyle = '#a81e2e';
      c.beginPath();
      c.moveTo(x, ay + 10);
      c.lineTo(x + 6, ay + 10);
      c.lineTo(x + 3, ay + 13);
      c.fill();
    }
    text(c, '麻糬', cx, 4.5, '#f4efe2', `900 5px ${SERIF_TC}`);
  });
}

// 木雕店：木板店面、櫥窗裡的木雕
function carvingSprite(): HTMLCanvasElement {
  const w = Math.round((ML.carving.x1 - ML.carving.x0) * T);
  const h = 56;
  return cached('ml-carving', w, h, (c) => {
    const cx = w / 2;
    px(c, '#8a6a48', 4, 14, w - 8, h - 14);
    for (let y = 16; y < h; y += 4) px(c, '#755a3c', 4, y, w - 8, 1);
    px(c, '#9a948a', 2, h - 3, w - 4, 3);
    px(c, '#3a2a1e', cx - 16, 18, 32, 9);
    text(c, '木雕', cx, 22.5, '#f2d27a', `900 6px ${SERIF_TC}`);
    // 兩邊的櫥窗：架上的小木雕
    for (const x0 of [8, w - 30]) {
      px(c, '#4a3020', x0 - 1, 30, 24, 20);
      px(c, '#e8dcc0', x0, 31, 22, 18);
      px(c, '#8a5a32', x0, 40, 22, 1);
      for (let k = 0; k < 3; k += 1) {
        px(c, '#9a6a3a', x0 + 3 + k * 7, 34, 4, 6);
        px(c, '#b8844a', x0 + 3 + k * 7, 34, 2, 2);
        px(c, '#7a4a22', x0 + 2 + k * 7, 43, 5, 6);
      }
    }
    px(c, '#2e221a', cx - 8, 30, 16, h - 33);
    px(c, '#5a3e26', cx - 7, 31, 1, h - 35);
    tiledRoof(c, 2, 2, w - 4, 13, '#4a4d55');
  });
}

// 老屋：紅磚、黑瓦、木門、門口的盆栽
function houseSprite(): HTMLCanvasElement {
  const w = Math.round((ML.house.x1 - ML.house.x0) * T);
  const h = 52;
  return cached('ml-house', w, h, (c) => {
    const cx = w / 2;
    bricks(c, 4, 14, w - 8, h - 14);
    px(c, '#9a948a', 2, h - 3, w - 4, 3);
    px(c, '#4a3020', cx - 9, 26, 18, h - 29);
    px(c, '#6e4a2e', cx - 8, 27, 7, h - 31);
    px(c, '#6e4a2e', cx + 1, 27, 7, h - 31);
    px(c, '#c62828', cx - 10, 22, 20, 3);
    for (const x of [8, w - 20]) {
      px(c, '#4a3020', x - 1, 26, 14, 12);
      px(c, '#9fc7c9', x, 27, 12, 10);
      for (let k = 2; k < 12; k += 3) px(c, '#4a3020', x + k, 27, 1, 10);
    }
    for (const x of [6, w - 14]) {
      px(c, '#9a5a3a', x, h - 9, 8, 6);
      blob(c, x + 4, h - 11, 5, '#4f8a3c');
    }
    tiledRoof(c, 2, 2, w - 4, 13, '#45484f');
  });
}

// 木雕店門口的兩尊木雕（裝飾，不賣）：貓頭鷹、戴斗笠的老農
function drawOwlCarving(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 7, by - 1, 14, 3);
  px(c, '#6a4424', cx - 7, by - 4, 14, 4);
  c.fillStyle = '#a8703f';
  c.beginPath();
  c.ellipse(cx, by - 13, 6, 9, 0, 0, Math.PI * 2);
  c.fill();
  px(c, '#a8703f', cx - 6, by - 24, 3, 4);
  px(c, '#a8703f', cx + 3, by - 24, 3, 4);
  px(c, '#e0b880', cx - 4, by - 19, 3, 3);
  px(c, '#e0b880', cx + 1, by - 19, 3, 3);
  px(c, '#2a1a10', cx - 3, by - 18, 1, 1);
  px(c, '#2a1a10', cx + 2, by - 18, 1, 1);
  px(c, '#6a4424', cx - 1, by - 16, 2, 2);
  for (let k = 0; k < 4; k += 1) px(c, '#8a5a32', cx - 3 + k * 2, by - 12 + (k % 2) * 2, 1, 3);
}
function drawFarmerCarving(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 7, by - 1, 14, 3);
  px(c, '#6a4424', cx - 6, by - 4, 12, 4);
  px(c, '#9a6a3a', cx - 4, by - 18, 8, 14);
  px(c, '#b8844a', cx - 4, by - 18, 2, 14);
  px(c, '#8a5a32', cx - 2, by - 22, 5, 5);
  c.fillStyle = '#c9a070';
  c.beginPath();
  c.moveTo(cx - 8, by - 21);
  c.lineTo(cx, by - 28);
  c.lineTo(cx + 8, by - 21);
  c.fill();
  px(c, '#7a4a22', cx + 4, by - 26, 1, 22);
}

// 擂茶店前的木桌（桌上一個擂缽、兩個茶碗）＋兩張木凳
function drawTeaTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 11, by, 22, 3);
  px(c, '#5a3e26', cx - 9, by - 7, 3, 8);
  px(c, '#5a3e26', cx + 6, by - 7, 3, 8);
  px(c, '#8a5a32', cx - 11, by - 11, 22, 5);
  px(c, '#b07a46', cx - 11, by - 11, 22, 1);
  // 擂缽和擂棍
  px(c, '#7a3e22', cx - 4, by - 15, 9, 4);
  px(c, '#9ab87a', cx - 3, by - 15, 7, 1);
  c.strokeStyle = '#c9a070';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(cx, by - 14);
  c.lineTo(cx + 5, by - 24);
  c.stroke();
  px(c, '#f4efe2', cx - 9, by - 13, 3, 2);
  px(c, '#f4efe2', cx + 7, by - 13, 3, 2);
}
function drawWoodStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#5a3e26', cx - 4, by - 2, 2, 3);
  px(c, '#5a3e26', cx + 2, by - 2, 2, 3);
  px(c, '#8a5a32', cx - 5, by - 5, 10, 3);
  px(c, '#b07a46', cx - 5, by - 5, 10, 1);
}

// ── 油桐樹：4–5 月滿樹白花、花一朵朵飄下來（落一地），其他月份只有綠葉 ──
function drawTung(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, big = false): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const s = big ? 1.35 : 1;
  const bloom = tungBloom();
  const rand = seeded(Math.round(x * 97 + y * 13));
  px(c, 'rgba(0,0,0,0.2)', cx - Math.round(13 * s), by - 1, Math.round(26 * s), 4);
  if (bloom) {
    for (let k = 0; k < 18 * s; k += 1) {
      const a = rand() * Math.PI * 2;
      const r = 4 + rand() * 16 * s;
      px(c, '#fbfaf2', Math.round(cx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r * 0.35), 2, 1);
    }
  }
  // 灰褐色的樹幹、分叉
  px(c, '#6e6052', cx - 2, by - Math.round(20 * s), 4, Math.round(20 * s));
  px(c, '#857666', cx - 2, by - Math.round(20 * s), 1, Math.round(20 * s));
  px(c, '#6e6052', cx - 7, by - Math.round(24 * s), 6, 2);
  px(c, '#6e6052', cx + 2, by - Math.round(26 * s), 6, 2);
  // 一層一層的樹冠（大大的心形葉）
  const leaves: [number, number, number, string][] = [
    [-11, -26, 9, '#3f7a36'],
    [11, -26, 9, '#3f7a36'],
    [0, -30, 11, '#4a8a3e'],
    [-6, -37, 8, '#579a48'],
    [7, -37, 8, '#579a48'],
    [0, -43, 7, '#66a854'],
  ];
  for (const [dx, dy, r, col] of leaves) blob(c, cx + dx * s, by + dy * s, r * s, bloom ? col : col);
  if (bloom) {
    // 滿樹的白花（五瓣、中間一點紅）
    for (let k = 0; k < 70 * s; k += 1) {
      const [dx = 0, dy = 0, r = 8] = leaves[Math.floor(rand() * leaves.length)] ?? [];
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r * s * 0.95;
      const fx = Math.round(cx + dx * s + Math.cos(a) * d);
      const fy = Math.round(by + dy * s + Math.sin(a) * d);
      px(c, '#fdfcf6', fx, fy, 2, 2);
      if (k % 4 === 0) px(c, '#e07a6a', fx, fy, 1, 1);
    }
    // 飄下來的花
    for (let k = 0; k < 4; k += 1) {
      const t = (seconds * 0.18 + k / 4 + x * 0.13) % 1;
      const fx = cx - 14 * s + k * 9 * s + Math.sin(seconds * 1.3 + k) * 4;
      const fy = by - 30 * s + t * 30 * s;
      px(c, `rgba(253, 252, 246, ${1 - t * 0.6})`, Math.round(fx), Math.round(fy), 2, 2);
    }
  } else {
    for (let k = 0; k < 14 * s; k += 1) px(c, 'rgba(160,210,120,0.5)', Math.round(cx - 14 * s + rand() * 28 * s), Math.round(by - 44 * s + rand() * 24 * s), 2, 1);
  }
}

// 相思樹（細細的葉子、一團團的橄欖綠）
function drawAcacia(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by - 1, 20, 3);
  px(c, '#4a3a2a', cx - 1, by - 22, 3, 22);
  px(c, '#4a3a2a', cx - 6, by - 20, 6, 2);
  for (const [dx, dy, r, col] of [[-8, -24, 7, '#56703a'], [8, -26, 7, '#56703a'], [0, -32, 9, '#647f44'], [-3, -24, 6, '#6e8a4c']] as const) blob(c, cx + dx, by + dy, r, col);
  for (let k = 0; k < 10; k += 1) px(c, 'rgba(210,220,150,0.4)', cx - 12 + ((k * 7) % 24), by - 36 + ((k * 11) % 18), 2, 1);
}

// 老街的燈籠串（店前屋簷下）
const LANTERNS: number[] = [23.9, 31.1, 33.7, 38.7, 51.9, 55.3];
function drawLanterns(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const x of LANTERNS) drawLantern(c, Math.round(x * T), Math.round((ML.shopLine - 2.62) * T), '#d8382a', d.night);
}

// 老街的路燈（木頭電線桿＋燈）
function drawPoleLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#5a4636', cx, by - 34, 3, 34);
  px(c, '#6e5846', cx, by - 34, 1, 34);
  px(c, '#3a3d45', cx - 6, by - 32, 8, 2);
  px(c, night ? '#fff1a8' : '#d8d2b8', cx - 6, by - 30, 4, 2);
  if (night) glow(c, cx - 4, by - 29, 12, '255, 230, 160', 0.5);
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = MIAOLI_SEATS[i];
  if (s && i >= 4 && i < 8) drawWoodStool(c, s.x, s.y);
}

const PLATFORM_LAMPS: [number, number][] = [[24.2, 12.9], [30.3, 12.9], [40, 12.9], [45.4, 12.9], [51.2, 12.9]];
const STREET_LAMPS: [number, number][] = [[22.4, 24.1], [32.4, 24.1], [46.2, 24.1], [55.2, 24.1]];
const TUNGS: { x: number; y: number; big?: boolean }[] = [
  { x: TUNG_BENCH.x, y: 29.6, big: true },
  { x: 36.6, y: 27.4 },
  { x: 45, y: 29.4 },
  { x: 49.6, y: 26.8 },
  { x: 53.6, y: 30.6 },
  { x: 26, y: 31.6 },
  { x: 30.6, y: 34.6 },
  { x: 46.6, y: 35.2 },
  { x: 22.6, y: 34.8 },
  { x: 11.4, y: 33.6 },
  { x: 4.2, y: 30.4 },
  { x: 16, y: 31.2 },
];
const ACACIAS: [number, number][] = [[1.2, 26.4], [7.6, 34.6], [2.6, 33.4], [18.4, 34.8], [38.6, 35], [55, 35.2], [27, 35.3]];

const props: CityProp[] = [
  { y: ML.station.line, draw: (c) => blit(c, stationSprite(), ML.station.x0 * T, ML.station.line * T) },
  { y: ML.station.line + 0.01, draw: (c, d) => drawWindowsLit(c, d, false) },
  { y: ML.shopLine + 0.005, draw: (c, d) => drawWindowsLit(c, d, true) },
  { y: ML.rail.y0, draw: (c) => drawSteelBridge(c) },
  { y: ML.rail.y1 - 0.05, draw: (c, d) => drawRailbikes(c, d) },
  { y: ML.rail.y1, draw: (c) => drawTunnel(c) },
  { y: ML.pierBase, draw: (c) => drawPiers(c) },
  { y: ML.deck.y0 + 0.05, draw: (c) => drawDeckRail(c) },
  { y: 26.9, draw: (c) => drawDeckSign(c) },
  { y: ML.signBoard.y, draw: (c) => drawSignBoard(c) },
  { y: ML.monument.y, draw: (c) => drawMonument(c) },
  ...PLATFORM_BENCHES.map((x): CityProp => ({ y: PLATFORM_BENCH_Y - 0.01, draw: (c) => drawPlankBench(c, x, PLATFORM_BENCH_Y) })),
  ...PLATFORM_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPlatformLamp(c, x, y, d.night) })),
  { y: ML.shopLine, draw: (c) => blit(c, teaShopSprite(), ML.teaShop.x0 * T, ML.shopLine * T) },
  { y: ML.shopLine, draw: (c) => blit(c, banTiaoSprite(), ML.banTiao.x0 * T, ML.shopLine * T) },
  { y: ML.shopLine, draw: (c) => blit(c, mochiSprite(), ML.mochi.x0 * T, ML.shopLine * T) },
  { y: ML.shopLine, draw: (c) => blit(c, carvingSprite(), ML.carving.x0 * T, ML.shopLine * T) },
  { y: ML.shopLine, draw: (c) => blit(c, houseSprite(), ML.house.x0 * T, ML.shopLine * T) },
  { y: ML.shopLine + 0.01, draw: (c, d) => drawLanterns(c, d) },
  { y: ML.shopLine + 0.9, draw: (c) => drawOwlCarving(c, 46.3, ML.shopLine + 0.9) },
  { y: ML.shopLine + 0.9, draw: (c) => drawFarmerCarving(c, 50.3, ML.shopLine + 0.9) },
  ...TEA_TABLES.map((x): CityProp => ({ y: TEA_TABLE_Y, draw: (c) => drawTeaTable(c, x, TEA_TABLE_Y) })),
  ...STREET_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPoleLamp(c, x, y, d.night) })),
  { y: DECK_BENCH.y - 0.01, draw: (c) => drawPlankBench(c, DECK_BENCH.x, DECK_BENCH.y) },
  { y: TUNG_BENCH.y - 0.01, draw: (c) => drawBench(c, TUNG_BENCH.x, TUNG_BENCH.y, 2.4) },
  ...TUNGS.map((t): CityProp => ({ y: t.y, draw: (c, d) => drawTung(c, t.x, t.y, d.seconds, t.big) })),
  ...ACACIAS.map(([x, y]): CityProp => ({ y, draw: (c) => drawAcacia(c, x, y) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 北邊的山、鐵道（不能下去軌道）
  r(0, 0, ML.W, ML.rail.y1),
  // 山谷（斷橋）：月台以西都是谷
  r(0, ML.rail.y1, 22.4, ML.street.y0),
  r(0, ML.street.y0, 21.6, ML.deck.y0 + 0.15),
  // 東邊的山
  r(ML.platform.x1, ML.rail.y1, ML.W, ML.street.y0),
  // 店屋
  r(ML.teaShop.x0, 16.3, ML.teaShop.x1, ML.shopLine),
  r(ML.banTiao.x0, 16.3, ML.banTiao.x1, ML.shopLine),
  r(ML.mochi.x0, 16.3, ML.house.x1 + 0.4, ML.shopLine),
  // 月台的站名牌、石碑、路燈
  r(ML.signBoard.x - 1.4, ML.signBoard.y - 0.3, ML.signBoard.x + 1.4, ML.signBoard.y),
  r(ML.monument.x - 0.7, ML.monument.y - 0.4, ML.monument.x + 0.7, ML.monument.y),
  ...PLATFORM_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...STREET_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  // 木雕、擂茶桌
  r(45.8, ML.shopLine + 0.6, 46.8, ML.shopLine + 0.95),
  r(49.8, ML.shopLine + 0.6, 50.8, ML.shopLine + 0.95),
  ...TEA_TABLES.map((x) => r(x - 0.65, TEA_TABLE_Y - 0.35, x + 0.65, TEA_TABLE_Y + 0.05)),
  // 觀景台的木牌
  r(18.7, 26.6, 19.7, 26.95),
  // 樹幹
  ...TUNGS.map((t) => r(t.x - 0.25, t.y - 0.3, t.x + 0.25, t.y + 0.05)),
  ...ACACIAS.map(([x, y]) => r(x - 0.2, y - 0.3, x + 0.2, y + 0.05)),
  // 最南邊的樹林
  r(0, 35.6, ML.W, ML.H),
];

const lights: CityDef['lights'] = [
  { x: ((ML.station.x0 + ML.station.x1) / 2) * T, y: ML.station.line * T - 26, r: 130, color: 'rgba(255, 214, 150, 0.6)' },
  ...PLATFORM_LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 27, r: 44, color: 'rgba(255, 236, 180, 0.6)' })),
  ...STREET_LAMPS.map(([x, y]) => ({ x: x * T - 4, y: y * T - 28, r: 42, color: 'rgba(255, 220, 150, 0.6)' })),
  ...LANTERNS.map((x) => ({ x: x * T, y: (ML.shopLine - 2.3) * T, r: 34, color: 'rgba(255, 130, 80, 0.75)' })),
  { x: 27.5 * T, y: (ML.shopLine - 1) * T, r: 70, color: 'rgba(255, 200, 130, 0.55)' },
  { x: 36.2 * T, y: (ML.shopLine - 1) * T, r: 56, color: 'rgba(255, 200, 130, 0.5)' },
  // 斷橋的橋墩打燈（暖黃色，從下往上）
  ...ML.piers.map((x) => ({ x: x * T, y: (ML.pierBase - 3) * T, r: 56, color: 'rgba(255, 190, 130, 0.32)' })),
  { x: (ML.tunnel.x + 1.2) * T, y: (ML.rail.y1 - 2) * T, r: 26, color: 'rgba(255, 220, 160, 0.3)' },
];

const stationX = 42.6;

export const MIAOLI: CityDef = {
  id: 'miaoli',
  line: 'tra',
  W: ML.W,
  H: ML.H,
  title: { 'zh-TW': '苗栗 · 舊山線勝興車站與龍騰斷橋', 'en-US': 'Miaoli · Old Mountain Line, Shengxing Station & Longteng Bridge' },
  stop: { 'zh-TW': '苗栗（三義勝興車站）', 'en-US': 'Miaoli (Shengxing, Sanyi)' },
  emoji: '🌉',
  station: {
    x: stationX,
    y: 13.6,
    name: { 'zh-TW': '勝興車站', 'en-US': 'Shengxing Station' },
    arrive: { x: stationX + 2, y: 14.4 },
  },
  background: '#7aa458',
  soundscape: 'zoo',
  paintGround: paintMiaoliGround,
  props,
  solid,
  seats: MIAOLI_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: MIAOLI_SHOPS,
  view3d: [
    {
      id: 'miaoli',
      emoji: '🚲',
      at: { x: 39.8, y: 22 },
      title: { 'zh-TW': '苗栗舊山線與龍騰斷橋 · 立體實景', 'en-US': 'Old Mountain Line & Longteng Bridge in 3D' },
      text: { 'zh-TW': '走過勝興老街和木造站房，騎一段鐵道自行車，穿過紅磚隧道，龍騰斷橋就在眼前。坐在觀景台或油桐樹下專注，4、5 月滿山都是白色油桐花。', 'en-US': 'Stroll the old street, ride a rail bike, and step out of the red-brick tunnel to find the broken Longteng Bridge. Focus on the lookout or under the tung trees, white with blossoms in April and May.' },
    },
  ],
  infos: [
    {
      at: r(ML.station.x0, 5.4, ML.station.x1, ML.station.line),
      title: { 'zh-TW': '勝興車站', 'en-US': 'Shengxing Station' },
      text: {
        'zh-TW': '1907 年縱貫線通車時設的信號場（讓火車會車），舊名「十六份」，取自附近山頭的十六座煉樟腦的寮；戰後才改名勝興。日式木造站房、屋簷一排尖尖的「虎牙」板是它的招牌，現在是苗栗縣定古蹟。1998 年 9 月新山線通車，舊山線停駛，勝興車站也跟著停用。',
        'en-US': 'Opened in 1907 as a passing loop on the West Coast trunk line, first called “Shiliufen” after sixteen camphor-distilling huts on the nearby hills, and renamed Shengxing after the war. The Japanese-era timber station with its saw-tooth “tiger-tooth” eaves is a county heritage site. When the new mountain line opened in September 1998, the old line and this station closed.',
      },
    },
    {
      at: r(ML.monument.x - 0.8, ML.monument.y - 2.2, ML.monument.x + 0.8, ML.monument.y),
      title: { 'zh-TW': '縱貫線最高點', 'en-US': 'Highest Point of the Trunk Line' },
      text: {
        'zh-TW': '月台旁的石碑寫著海拔 402.326 公尺：勝興車站是台灣西部縱貫鐵路的最高點。蒸汽火車要爬上這段山線很吃力，所以山線上有很多隧道和彎道。',
        'en-US': 'The marker beside the platform reads 402.326 m above sea level — Shengxing is the highest point of Taiwan’s western trunk railway. Steam trains laboured up this stretch, which is why the old line is full of tunnels and curves.',
      },
    },
    {
      at: r(1, 13.6, 21.4, ML.deck.y0),
      title: { 'zh-TW': '龍騰斷橋（魚藤坪橋）', 'en-US': 'Longteng Broken Bridge (Yutengping Bridge)' },
      text: {
        'zh-TW': '原名魚藤坪橋，日治時期 1906 年動工、1907 年完工，紅磚砌的橋墩上架著鋼桁架。1935 年 4 月 21 日的新竹–台中大地震（震央在關刀山一帶）把它震斷，後來在旁邊另蓋新橋、1938 年通車；1999 年 921 地震又震落一座橋墩的上半部。實際上斷橋在勝興車站南邊幾公里外，這裡把它畫在車站旁邊。',
        'en-US': 'Originally the Yutengping Bridge, built 1906–07 under Japanese rule: steel trusses on red-brick piers. The great Hsinchu–Taichung earthquake of 21 April 1935 (epicentre near Mt. Guandao) broke it; a new bridge was built alongside and opened in 1938, and the 1999 Chi-Chi quake toppled the top of another pier. In reality the ruins lie a few kilometres south of Shengxing — this map squeezes them in next to the station.',
      },
    },
    {
      at: r(ML.tunnel.x - 0.4, 7, ML.W, ML.rail.y1),
      title: { 'zh-TW': '舊山線鐵道自行車', 'en-US': 'Old Mountain Line Rail Bikes' },
      text: {
        'zh-TW': '舊山線停駛二十年後，2019 年開始用鐵道自行車重新「騎」上軌道：從勝興車站出發，穿過一座座磚砌的隧道，騎上龍騰斷橋旁的鐵橋。地圖東邊的隧道口代表舊山線的隧道，鐵道自行車會從這裡騎出來。',
        'en-US': 'Two decades after the old line closed, rail bikes brought it back to life in 2019: start at Shengxing, pedal through the old brick-lined tunnels and out onto the bridge beside the Longteng ruins. The tunnel portal on the east side of this map stands in for those tunnels.',
      },
    },
    {
      at: r(ML.teaShop.x0, 15.8, ML.teaShop.x1, ML.shopLine),
      title: { 'zh-TW': '勝興老街・客家擂茶', 'en-US': 'Shengxing Old Street · Hakka Lei Cha' },
      text: {
        'zh-TW': '車站旁短短的老街是客家庄的小吃街。擂茶是把茶葉、芝麻、花生等放進有溝紋的陶「擂缽」，用木頭「擂棍」慢慢磨成泥，再沖熱水，配米香一起吃；很多店會讓客人自己動手擂。',
        'en-US': 'The short old street beside the station is a Hakka food street. For lei cha, tea leaves, sesame and peanuts go into a ridged clay bowl and are ground to a paste with a wooden pestle, then topped with hot water — many shops let you do the grinding yourself.',
      },
    },
    {
      at: r(TUNG_BENCH.x - 2, 26, TUNG_BENCH.x + 2, 29.6),
      title: { 'zh-TW': '油桐花（五月雪）', 'en-US': 'Tung Blossoms (“May Snow”)' },
      text: {
        'zh-TW': '油桐是日治時期為了榨桐油大量種下的樹，苗栗的山上到處都是。每年 4–5 月開白色的小花，花整朵整朵落下來鋪滿地，被叫做「五月雪」，客家庄也會辦桐花祭。這張地圖照台灣的日期：4、5 月樹上才會開花。',
        'en-US': 'Tung trees were planted widely in the Japanese era for tung oil and now cover Miaoli’s hills. In April–May their small white flowers drop whole and carpet the ground — “May snow” — and Hakka towns hold tung blossom festivals. This map follows Taiwan’s calendar: the trees bloom only in April and May.',
      },
    },
    {
      at: r(ML.carving.x0, 15.8, ML.carving.x1, ML.shopLine + 1),
      title: { 'zh-TW': '三義木雕', 'en-US': 'Sanyi Woodcarving' },
      text: {
        'zh-TW': '三義是台灣有名的木雕之鄉，水美街一整排都是木雕店，還有三義木雕博物館。這裡店門口擺兩尊木雕當裝飾（貓頭鷹和戴斗笠的老農）。',
        'en-US': 'Sanyi is Taiwan’s best-known woodcarving town, with a whole street of carving shops and a woodcarving museum. Two carvings — an owl and a farmer in a bamboo hat — stand outside this shop.',
      },
    },
  ],
  labels: [
    { x: 30.3, y: 12.75, text: { 'zh-TW': '🚉 月台長椅（看鐵道坐下專注）', 'en-US': '🚉 Platform benches (sit & focus)' }, color: '#fde68a' },
    { x: 27.6, y: 23.5, text: { 'zh-TW': '🍵 擂茶店木桌', 'en-US': '🍵 Lei cha tables' }, color: '#bbf7d0' },
    { x: 11, y: 27.3, text: { 'zh-TW': '🌉 斷橋觀景台', 'en-US': '🌉 Broken bridge lookout' }, color: '#fecaca' },
    { x: TUNG_BENCH.x, y: TUNG_BENCH.y + 1.7, text: { 'zh-TW': '🌸 油桐樹下長椅', 'en-US': '🌸 Bench under the tung tree' }, color: '#f5f5f4' },
  ],
  walkers: [
    { x0: 22.6, y0: 23.6, x1: 55.4, y1: 23.6, count: 4 },
    { x0: 23.2, y0: 15.0, x1: 50.6, y1: 15.0, count: 2 },
    { x0: 32.6, y0: 28.6, x1: 21, y1: 26.4, count: 1 },
    { x0: 36.4, y0: 32.4, x1: 50, y1: 34.2, count: 2 },
    { x0: 3, y0: 27.1, x1: 19.6, y1: 27.1, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點月台、觀景台、油桐樹下的長椅或擂茶店的木桌坐下專注 · 走到店門口買擂茶、粄條、麻糬 · 點地標看介紹 · 勝興車站搭火車去別的城市',
    'en-US': 'WASD / arrows to move · click a platform, lookout or tung-tree bench, or a lei cha table, to focus · walk up to the shops for lei cha, ban tiao and mochi · click landmarks for info · Shengxing Station to travel on',
  },
  hintTouch: {
    'zh-TW': '點長椅或木桌坐下專注 · 走到店門口買東西 · 點地標看介紹 · 勝興車站',
    'en-US': 'Tap a bench or table to focus · visit the shops · tap landmarks · Shengxing Station',
  },
};
