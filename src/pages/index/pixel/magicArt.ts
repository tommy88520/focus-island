// 魔法世界 · 浮空書院的美術：黃昏到星空的天空（大月亮、極光、流星、遠方的小浮空島和瀑布）、雲海、島的懸崖；
// 大書塔（外牆一層層書架、玫瑰窗、星盤、尖頂、塔頂會轉的水晶，書在塔邊繞著飛）、閱覽長桌（蠟燭、攤開的書）、
// 星光大樹（發光的葉子、螢火）、水晶占卜亭、星象儀（行星繞著轉）和星座地磚、三家店、傳送陣（地上會轉的魔法陣）、
// 星空露台、吊橋和雲海小島、浮在空中的燈籠。最後組成 CityScene 用的 MAGIC。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { ISLET_BENCH, MAGIC_SEATS, MAGIC_SHOPS, MG, MOON_BENCHES, MOON_BENCH_Y, READ_TABLES, READ_TABLE_Y, TREE_BENCH } from './magic';
import { px, seeded, disc } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit } from './cityArt';
import { getAvatarFrame } from './pixelArt';

const W = MG.W * T;
const H = MG.H * T;
const BOOKS = ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#f2b134', '#2f8f83', '#d9776a', '#5a6fa8', '#e8e0d0', '#b5651d'];
const pick = <V>(a: readonly V[], i: number, fallback: V): V => a[((i % a.length) + a.length) % a.length] ?? fallback;

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

// 石板路：一塊塊錯開的淺紫灰石板
function stonePath(c: CanvasRenderingContext2D, r: Rect, rand: () => number): void {
  const x0 = r.x0 * T;
  const y0 = r.y0 * T;
  const x1 = r.x1 * T;
  const y1 = r.y1 * T;
  px(c, '#b6a8c8', x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; y += 8, row += 1) {
    let x = x0 - (row % 2) * 6;
    while (x < x1) {
      const w = 10 + Math.floor(rand() * 8);
      const sx = Math.max(x0, x);
      const ex = Math.min(x1, x + w - 1);
      const h = Math.min(7, y1 - y - 1);
      if (ex > sx && h > 0) {
        const tone = rand();
        px(c, tone < 0.15 ? '#cdc1dc' : tone < 0.3 ? '#e4dbec' : '#d9cfe4', sx, y, ex - sx, h);
        px(c, 'rgba(255,255,255,0.35)', sx, y, ex - sx, 1);
        if (rand() < 0.08) px(c, '#8fb89a', sx + 1, y + h - 2, 3, 1);
      }
      x += w;
    }
  }
}

// 一顆小水晶（地上長出來的）：x、by 是底部中間（px）
function crystal(c: CanvasRenderingContext2D, x: number, by: number, h: number, w: number, col: string, hi: string, lean = 0): void {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x - w / 2, by);
  c.lineTo(x - w / 2 + lean, by - h + w / 2);
  c.lineTo(x + lean, by - h);
  c.lineTo(x + w / 2 + lean, by - h + w / 2);
  c.lineTo(x + w / 2, by);
  c.closePath();
  c.fill();
  c.fillStyle = hi;
  c.beginPath();
  c.moveTo(x - w / 2 + 1, by);
  c.lineTo(x - w / 2 + 1 + lean, by - h + w / 2);
  c.lineTo(x + lean, by - h + 1);
  c.lineTo(x + lean * 0.5, by);
  c.closePath();
  c.fill();
}

// ── 地面（畫一次）──
export function paintMagicGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(2718);
  const rimN = MG.rimN * T;
  // 天空：上面深藍紫 → 紫 → 粉 → 地平線的桃色（這裡永遠是魔法時刻）
  const sky = c.createLinearGradient(0, 0, 0, rimN);
  sky.addColorStop(0, '#1d1850');
  sky.addColorStop(0.3, '#3f2f7c');
  sky.addColorStop(0.58, '#874e9c');
  sky.addColorStop(0.8, '#d688a4');
  sky.addColorStop(1, '#f4c0a2');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, rimN);
  // 星星（越上面越多）
  for (let i = 0; i < 170; i += 1) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(Math.pow(rand(), 1.7) * 6.6 * T);
    const a = 0.3 + rand() * 0.6;
    px(c, `rgba(255,250,235,${a.toFixed(2)})`, x, y, 1, 1);
    if (rand() < 0.1) {
      px(c, `rgba(255,250,235,${(a * 0.5).toFixed(2)})`, x - 1, y, 3, 1);
      px(c, `rgba(255,250,235,${(a * 0.5).toFixed(2)})`, x, y - 1, 1, 3);
    }
  }
  // 大月亮：光暈、月面、坑
  const mx = 47 * T;
  const my = 3.6 * T;
  glow(c, mx, my, 86, '255, 236, 214', 0.28);
  glow(c, mx, my, 44, '255, 244, 226', 0.35);
  disc(c, '#fff4dc', mx, my, 26);
  disc(c, '#f3e3c4', mx + 5, my + 4, 22);
  disc(c, '#fff4dc', mx - 2, my - 2, 20);
  for (const [dx, dy, r] of [[-9, -7, 5], [7, 5, 6], [-5, 11, 3], [11, -10, 3], [-14, 6, 2], [2, -15, 2]] as const) {
    disc(c, '#ecd9b6', mx + dx, my + dy, r);
    px(c, '#fff8e8', mx + dx - r + 1, my + dy - r + 1, Math.max(1, r - 1), 1);
  }
  // 地平線上的雲（夕陽照到的那一面是桃粉色）
  for (let pass = 0; pass < 2; pass += 1) {
    for (let x = -20; x < W + 20; x += 12 + Math.floor(rand() * 10)) {
      const r = 10 + rand() * 14;
      const y = rimN - 14 - rand() * 12 + pass * 10;
      ell(c, x, y + 3, r, r * 0.6, pass ? '#d7a6c4' : '#e9b7bf');
      ell(c, x, y, r, r * 0.6, pass ? '#f2c6cf' : '#f8d9c8');
      ell(c, x - r * 0.3, y - r * 0.25, r * 0.5, r * 0.3, pass ? '#ffe2e4' : '#fff0dc');
    }
  }
  // 雲海（島的四周和底下）
  const sea = c.createLinearGradient(0, rimN, 0, H);
  sea.addColorStop(0, '#eac2d2');
  sea.addColorStop(0.45, '#cfb0dc');
  sea.addColorStop(1, '#9d8ed2');
  c.fillStyle = sea;
  c.fillRect(0, rimN, W, H - rimN);
  for (let y = rimN + 6, row = 0; y < H + 10; y += 13, row += 1) {
    const k = (y - rimN) / (H - rimN);
    const body = k < 0.4 ? '#f3d4e2' : k < 0.75 ? '#dcc2ea' : '#bfb0e4';
    const shade = k < 0.4 ? '#d6aecb' : k < 0.75 ? '#bba2d8' : '#a294d4';
    for (let x = -10 + (row % 2) * 14; x < W + 20; x += 20 + Math.floor(rand() * 14)) {
      const r = 9 + rand() * 9;
      ell(c, x, y + 3, r, r * 0.55, shade);
      ell(c, x, y, r, r * 0.55, body);
      ell(c, x - r * 0.3, y - r * 0.22, r * 0.45, r * 0.25, 'rgba(255,248,252,0.8)');
    }
  }

  // ── 浮空島本體 ──
  const ix0 = MG.rimW * T;
  const ix1 = MG.rimE * T;
  const iy1 = MG.rimS * T;
  // 南邊的懸崖（中間最深，兩邊變淺）
  cliff(c, ix0, ix1, iy1, 48, 91, rand);
  // 島面：草地
  const top = () => {
    c.beginPath();
    c.roundRect(ix0, rimN, ix1 - ix0, iy1 - rimN, 22);
  };
  top();
  c.fillStyle = '#5c9a7e';
  c.fill();
  c.save();
  top();
  c.clip();
  for (let i = 0; i < 1500; i += 1) {
    const x = ix0 + rand() * (ix1 - ix0);
    const y = rimN + rand() * (iy1 - rimN);
    px(c, rand() < 0.5 ? '#6cad8c' : '#4e8a6e', Math.floor(x), Math.floor(y), 2, 1);
    if (rand() < 0.25) px(c, '#7cbe9a', Math.floor(x), Math.floor(y) - 1, 1, 1);
  }
  for (let i = 0; i < 160; i += 1) {
    const x = Math.floor(ix0 + rand() * (ix1 - ix0));
    const y = Math.floor(rimN + 4 + rand() * (iy1 - rimN - 8));
    const col = pick(['#f7a8c8', '#a8d8f7', '#f7e08a', '#fdf6ff', '#c9a8f7'], Math.floor(rand() * 5), '#fff');
    px(c, '#3f7a5e', x, y + 1, 1, 2);
    px(c, col, x - 1, y, 3, 1);
    px(c, col, x, y - 1, 1, 3);
  }
  c.restore();
  // 島的邊：深色的土邊＋亮一點的草緣，邊上長出一撮撮草
  top();
  c.strokeStyle = '#3a6656';
  c.lineWidth = 3;
  c.stroke();
  c.beginPath();
  c.roundRect(ix0 + 3, rimN + 3, ix1 - ix0 - 6, iy1 - rimN - 6, 19);
  c.strokeStyle = 'rgba(140,210,170,0.45)';
  c.lineWidth = 1;
  c.stroke();
  for (let x = ix0 + 20; x < ix1 - 20; x += 5 + Math.floor(rand() * 4)) {
    px(c, '#5c9a7e', x, iy1 - 1, 2, 3);
    px(c, '#3a6656', x, iy1 + 2, 2, 1);
    px(c, '#5c9a7e', x + 1, rimN - 2, 2, 3);
  }
  for (let y = rimN + 20; y < iy1 - 20; y += 5 + Math.floor(rand() * 4)) {
    px(c, '#5c9a7e', ix0 - 2, y, 3, 2);
    px(c, '#5c9a7e', ix1 - 1, y, 3, 2);
  }

  // ── 路、廣場 ──
  const tw = MG.tower;
  stonePath(c, { x0: MG.court.x0, y0: MG.court.y0, x1: MG.court.x1, y1: MG.court.y1 }, rand);
  px(c, '#d9b65a', MG.court.x0 * T + 5, MG.court.y0 * T + 4, (MG.court.x1 - MG.court.x0) * T - 10, 1);
  px(c, '#d9b65a', MG.court.x0 * T + 5, MG.court.y0 * T + 4, 1, (MG.court.y1 - MG.court.y0) * T - 4);
  px(c, '#d9b65a', MG.court.x1 * T - 6, MG.court.y0 * T + 4, 1, (MG.court.y1 - MG.court.y0) * T - 4);
  stonePath(c, { x0: MG.rimW + 0.7, y0: MG.prom.y0, x1: MG.rimE - 0.7, y1: MG.prom.y1 }, rand);
  stonePath(c, { x0: MG.market.x0, y0: MG.market.y0, x1: MG.market.x1, y1: MG.market.y1 }, rand);
  stonePath(c, { x0: 26.4, y0: MG.prom.y1, x1: 29.6, y1: MG.rimS - 0.2 }, rand);
  stonePath(c, { x0: 24, y0: 34.4, x1: 32, y1: MG.rimS - 0.2 }, rand);
  stonePath(c, { x0: 7, y0: MG.prom.y1, x1: 10, y1: 30.6 }, rand);
  stonePath(c, { x0: 45.2, y0: 13.8, x1: 47.8, y1: 19.6 }, rand);
  stonePath(c, { x0: 41.5, y0: 32.4, x1: 51, y1: 35.4 }, rand);
  starPond(c);
  // 塔門前的星形鑲嵌
  star(c, tw.x * T, 21 * T, 11, 4.5, '#d9b65a', 0);
  disc(c, '#f3e3a8', tw.x * T, 21 * T, 2);
  // 通往大樹的踏腳石
  for (const [x, y] of [[12.4, 24.3], [12.1, 23.2], [12.4, 22.1], [12.0, 21.0], [11.7, 19.9], [10.9, 19.3]] as const) {
    ell(c, x * T, y * T, 6, 3.5, '#a99bbd');
    ell(c, x * T, y * T - 1, 6, 3, '#d9cfe4');
  }
  // 大樹下長青苔的石圈
  c.strokeStyle = '#8fae94';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(MG.tree.x * T, MG.tree.line * T, 36, 14, 0, 0, Math.PI * 2);
  c.stroke();
  // 傳送陣的石台（發光的陣在 props 裡畫）
  const pcx = MG.portal.x * T;
  const pcy = MG.portal.y * T;
  ell(c, pcx, pcy + 3, 42, 24, '#6e6490');
  ell(c, pcx, pcy, 42, 24, '#9d92bc');
  ell(c, pcx, pcy, 37, 21, '#7d72a2');
  for (let k = 0; k < 16; k += 1) {
    const a = (k / 16) * Math.PI * 2;
    px(c, '#b7acd2', Math.round(pcx + Math.cos(a) * 40), Math.round(pcy + Math.sin(a) * 22.5), 2, 1);
  }
  // 星空露台：木地板
  const dk = MG.deck;
  px(c, '#7a5238', dk.x0 * T, dk.y0 * T, (dk.x1 - dk.x0) * T, (dk.y1 - dk.y0) * T + 2);
  for (let y = dk.y0 * T, row = 0; y < dk.y1 * T; y += 5, row += 1) {
    px(c, row % 2 ? '#a3714c' : '#9a6a46', dk.x0 * T, y, (dk.x1 - dk.x0) * T, 4);
    for (let x = dk.x0 * T + ((row * 23) % 40); x < dk.x1 * T; x += 40) px(c, '#6e4a32', x, y, 1, 4);
  }
  px(c, '#5e3e2a', dk.x0 * T, dk.y1 * T, (dk.x1 - dk.x0) * T, 2);
  // 星象儀廣場：星座地磚
  constellationPlaza(c);
  // 南邊的觀景台（中間路的盡頭）：半圓的石台
  // 吊橋
  bridge(c);
  // 雲海小島
  const il = MG.islet;
  cliff(c, il.x0 * T, il.x1 * T, il.y1 * T, 30, 17, rand);
  c.beginPath();
  c.roundRect(il.x0 * T, il.y0 * T, (il.x1 - il.x0) * T, (il.y1 - il.y0) * T, 16);
  c.fillStyle = '#5c9a7e';
  c.fill();
  c.strokeStyle = '#3a6656';
  c.lineWidth = 3;
  c.stroke();
  for (let i = 0; i < 160; i += 1) px(c, rand() < 0.5 ? '#6cad8c' : '#4e8a6e', Math.floor(il.x0 * T + 4 + rand() * ((il.x1 - il.x0) * T - 8)), Math.floor(il.y0 * T + 3 + rand() * ((il.y1 - il.y0) * T - 6)), 2, 1);
  stonePath(c, { x0: MG.bridge.x0 + 0.2, y0: il.y0, x1: MG.bridge.x1 - 0.2, y1: 40.2 }, rand);
  stonePath(c, { x0: 45.8, y0: 40.2, x1: 51.2, y1: 41.8 }, rand);
}

// 懸崖：岩層、嵌在裡面的水晶、垂下來的根；x0、x1、top 是 px，depth 是最深的地方
function cliff(c: CanvasRenderingContext2D, x0: number, x1: number, top: number, depth: number, seed: number, rand: () => number): void {
  const bottom = (x: number) => {
    const u = (x - x0) / (x1 - x0);
    return top + depth * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.55) + Math.sin(x * 0.23 + seed) * 3 + Math.sin(x * 0.071 + seed) * 5 * Math.sin(Math.PI * u);
  };
  const path = () => {
    c.beginPath();
    c.moveTo(x0 + 6, top - 8);
    for (let x = x0 + 6; x <= x1 - 6; x += 3) c.lineTo(x, Math.max(top - 2, bottom(x)));
    c.lineTo(x1 - 6, top - 8);
    c.closePath();
  };
  // 往下延伸的尖尖（像倒過來的山）
  for (let k = 0; k < 5; k += 1) {
    const sx = x0 + (x1 - x0) * (0.18 + k * 0.16 + Math.sin(seed + k) * 0.03);
    const sy = bottom(sx);
    c.fillStyle = '#3a2f5c';
    c.beginPath();
    c.moveTo(sx - 9, sy - 3);
    c.lineTo(sx + 1, sy + 10 + (k % 2) * 8);
    c.lineTo(sx + 9, sy - 3);
    c.fill();
  }
  path();
  const g = c.createLinearGradient(0, top, 0, top + depth);
  g.addColorStop(0, '#7d6a9e');
  g.addColorStop(0.5, '#5a4a80');
  g.addColorStop(1, '#3a2f5c');
  c.fillStyle = g;
  c.fill();
  c.save();
  path();
  c.clip();
  // 岩層
  for (let y = top + 4; y < top + depth + 10; y += 6) {
    c.strokeStyle = 'rgba(40,30,70,0.35)';
    c.lineWidth = 1;
    c.beginPath();
    for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + Math.sin(x * 0.05 + y) * 2);
    c.stroke();
  }
  for (let i = 0; i < (x1 - x0) / 9; i += 1) px(c, rand() < 0.5 ? 'rgba(160,140,200,0.35)' : 'rgba(30,20,60,0.3)', Math.floor(x0 + rand() * (x1 - x0)), Math.floor(top + rand() * depth), 3 + Math.floor(rand() * 4), 1);
  // 水晶
  for (let i = 0; i < (x1 - x0) / 60; i += 1) {
    const x = x0 + 20 + rand() * (x1 - x0 - 40);
    const by = top + 10 + rand() * Math.max(4, bottom(x) - top - 16);
    const pinkish = rand() < 0.4;
    crystal(c, x, by, 7 + rand() * 5, 4, pinkish ? '#f39ad0' : '#7fe0f0', pinkish ? '#ffd6ef' : '#d8fbff', rand() * 2 - 1);
    crystal(c, x + 4, by + 1, 5, 3, pinkish ? '#d77ab8' : '#5cc4dc', pinkish ? '#ffc0e6' : '#b8f3ff', 1);
  }
  c.restore();
  // 垂下來的根和藤
  for (let x = x0 + 16; x < x1 - 16; x += 9 + Math.floor(rand() * 14)) {
    const len = 5 + Math.floor(rand() * 14);
    for (let k = 0; k < len; k += 1) px(c, k < 3 ? '#3f6e52' : '#5a7a4a', Math.round(x + Math.sin(k * 0.6 + x) * 1.2), top + k, 1, 1);
    if (rand() < 0.4) px(c, '#9fe8c0', Math.round(x), top + len, 2, 2);
  }
}

// 八角星（鑲嵌、星象儀、魔法陣共用）
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, inner: number, color: string, rot: number, points = 8): void {
  c.fillStyle = color;
  c.beginPath();
  for (let k = 0; k < points * 2; k += 1) {
    const a = rot + (k / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = k % 2 === 0 ? r : inner;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
}

// 星座地磚：深藍色的圓、黃銅的外框、一圈記號、金色的星星和星座連線
function constellationPlaza(c: CanvasRenderingContext2D): void {
  const o = MG.orrery;
  const cx = o.x * T;
  const cy = o.cy * T;
  const rx = o.r * T;
  const ry = o.r * T * 0.78;
  ell(c, cx, cy + 2, rx + 3, ry + 3, '#8c7040');
  ell(c, cx, cy, rx + 3, ry + 3, '#d9b65a');
  const g = c.createRadialGradient(cx, cy, 4, cx, cy, rx);
  g.addColorStop(0, '#34407a');
  g.addColorStop(1, '#1c2350');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(217,182,90,0.7)';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, cy, rx - 10, ry - 8, 0, 0, Math.PI * 2);
  c.stroke();
  // 一圈記號（自己編的符號）
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * (rx - 5));
    const y = Math.round(cy + Math.sin(a) * (ry - 4));
    const col = '#e8c870';
    if (k % 3 === 0) disc(c, col, x, y, 1);
    else if (k % 3 === 1) {
      px(c, col, x - 1, y, 3, 1);
      px(c, col, x, y - 1, 1, 3);
    } else {
      px(c, col, x - 1, y - 1, 1, 1);
      px(c, col, x + 1, y - 1, 1, 1);
      px(c, col, x, y, 1, 1);
    }
  }
  // 星座：幾組金色的點連起來
  const groups: [number, number][][] = [
    [[-40, -22], [-30, -28], [-20, -24], [-14, -14], [-24, -8]],
    [[18, -30], [30, -24], [40, -26], [46, -16]],
    [[-46, 6], [-36, 14], [-26, 10], [-22, 22]],
    [[22, 16], [32, 8], [42, 14], [36, 24], [24, 26]],
  ];
  c.strokeStyle = 'rgba(232,200,112,0.55)';
  for (const grp of groups) {
    c.beginPath();
    grp.forEach(([dx, dy], k) => (k ? c.lineTo(cx + dx, cy + dy * 0.9) : c.moveTo(cx + dx, cy + dy * 0.9)));
    c.stroke();
    for (const [dx, dy] of grp) {
      px(c, '#fff2b8', Math.round(cx + dx), Math.round(cy + dy * 0.9), 1, 1);
      px(c, 'rgba(255,242,184,0.5)', Math.round(cx + dx) - 1, Math.round(cy + dy * 0.9), 3, 1);
      px(c, 'rgba(255,242,184,0.5)', Math.round(cx + dx), Math.round(cy + dy * 0.9) - 1, 1, 3);
    }
  }
  const rand = seeded(31);
  for (let i = 0; i < 40; i += 1) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * (rx - 14);
    px(c, 'rgba(255,255,255,0.55)', Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.78), 1, 1);
  }
  // 中間的羅盤星（星象儀立在上面）
  star(c, cx, o.line * T - 2, 14, 4, 'rgba(232,200,112,0.85)', 0, 4);
}

// 吊橋：木板＋兩邊的繩子和柱子
function bridge(c: CanvasRenderingContext2D): void {
  const x0 = MG.bridge.x0 * T;
  const x1 = MG.bridge.x1 * T;
  const y0 = MG.rimS * T - 4;
  const y1 = MG.islet.y0 * T + 4;
  px(c, 'rgba(60,40,90,0.35)', x0 + 2, y0 + 4, x1 - x0, y1 - y0);
  for (let y = y0; y < y1; y += 4) {
    px(c, (y / 4) % 2 ? '#9a6a44' : '#8a5c3a', x0 + 3, y, x1 - x0 - 6, 3);
    px(c, '#b5845a', x0 + 3, y, x1 - x0 - 6, 1);
  }
  for (const x of [x0 + 1, x1 - 3]) {
    px(c, '#d8c49a', x, y0, 2, y1 - y0);
    px(c, '#5a3a26', x - 1, y0 - 6, 4, 8);
    px(c, '#5a3a26', x - 1, y1 - 4, 4, 8);
    px(c, '#e8c25a', x - 1, y0 - 7, 4, 2);
    px(c, '#e8c25a', x - 1, y1 - 5, 4, 2);
  }
}

// 星空池：映著星星和月亮的小池子（石邊、睡蓮）；漣漪和發光的花在 props 裡畫
function pondPath(c: CanvasRenderingContext2D, grow = 0): void {
  const p = MG.pond;
  c.beginPath();
  c.ellipse(p.x * T, p.y * T, p.rx * T + grow, p.ry * T + grow, 0, 0, Math.PI * 2);
}
function starPond(c: CanvasRenderingContext2D): void {
  const p = MG.pond;
  const rand = seeded(404);
  pondPath(c, 4);
  c.fillStyle = '#a99bbd';
  c.fill();
  pondPath(c, 2);
  c.fillStyle = '#d9cfe4';
  c.fill();
  pondPath(c);
  const g = c.createLinearGradient(0, (p.y - p.ry) * T, 0, (p.y + p.ry) * T);
  g.addColorStop(0, '#1c2350');
  g.addColorStop(1, '#3a3c86');
  c.fillStyle = g;
  c.fill();
  c.save();
  pondPath(c);
  c.clip();
  for (let i = 0; i < 40; i += 1) px(c, 'rgba(255,250,230,0.7)', Math.floor((p.x - p.rx) * T + rand() * p.rx * 2 * T), Math.floor((p.y - p.ry) * T + rand() * p.ry * 2 * T), 1, 1);
  // 倒映的月亮（被水面拉成一條條）
  const mx = Math.round((p.x + 1.3) * T);
  const my = Math.round((p.y - 0.5) * T);
  for (const [dy, w] of [[0, 8], [2, 10], [4, 7], [6, 4]] as const) px(c, 'rgba(255,240,200,0.6)', mx - w / 2, my + dy, w, 1);
  c.restore();
  // 睡蓮葉
  for (const [dx, dy] of [[-2.2, 0.4], [-1.4, -0.7], [0.6, 0.8], [2.4, 0.3]] as const) {
    ell(c, (p.x + dx) * T, (p.y + dy) * T, 5, 2.5, '#3f8a6a');
    px(c, '#1c2350', Math.round((p.x + dx) * T), Math.round((p.y + dy) * T) - 2, 1, 2);
  }
}
function drawPondLife(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = MG.pond;
  c.save();
  pondPath(c);
  c.clip();
  for (let k = 0; k < 3; k += 1) {
    const t = (d.seconds * 0.3 + k / 3) % 1;
    c.strokeStyle = `rgba(200,220,255,${(0.5 * (1 - t)).toFixed(2)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse((p.x - 0.8 + k * 1.1) * T, (p.y + 0.1 * k) * T, 3 + t * 14, 1 + t * 5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  // 睡蓮的花會發光
  for (const [dx, dy, k] of [[-2.2, 0.4, 0], [-1.4, -0.7, 1], [2.4, 0.3, 2]] as const) {
    const tw = 0.6 + 0.4 * Math.sin(d.seconds * 1.5 + k * 2);
    const x = Math.round((p.x + dx) * T);
    const y = Math.round((p.y + dy) * T) - 2;
    px(c, k === 1 ? '#ffd6f2' : '#f7a8d8', x - 2, y, 4, 2);
    px(c, `rgba(255,240,250,${tw.toFixed(2)})`, x - 1, y - 1, 2, 2);
    if (d.night) glow(c, x, y, 8, '255, 200, 240', 0.4 * tw);
  }
}

// 大書堆：三本巨大的書疊在一起，最上面一本攤開、夾著絲帶書籤
function drawBookStack(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(MG.bookStack.x * T);
  const by = Math.round(MG.bookStack.line * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 28, by - 1, 56, 3);
  const book = (x0: number, y: number, w: number, h: number, cover: string, dark: string) => {
    px(c, dark, x0, y, w, h);
    px(c, cover, x0, y, w, h - 2);
    px(c, '#f6efdc', x0 + w - 6, y + 2, 5, h - 5);
    for (let yy = y + 3; yy < y + h - 3; yy += 2) px(c, '#ddd2b8', x0 + w - 6, yy, 5, 1);
    px(c, '#e8c25a', x0 + 4, y + 2, 2, h - 4);
    px(c, '#e8c25a', x0 + 10, y + 2, 2, h - 4);
    px(c, 'rgba(255,255,255,0.25)', x0, y, w, 1);
  };
  book(cx - 27, by - 13, 54, 13, '#8064a2', '#5e4a7e');
  book(cx - 22, by - 24, 46, 11, '#2f8f83', '#226a62');
  book(cx - 25, by - 34, 42, 10, '#c0504d', '#963a38');
  // 攤開的一本（書頁會被風翻動）
  const ox = cx - 4;
  const oy = by - 36;
  px(c, '#5a3a7a', ox - 13, oy - 2, 26, 3);
  px(c, '#fbf6e8', ox - 12, oy - 5, 11, 4);
  px(c, '#f0e8d4', ox + 1, oy - 5, 11, 4);
  const flip = (d.seconds * 0.5) % 1;
  if (flip < 0.3) {
    const k = flip / 0.3;
    const w = Math.round(Math.cos(k * Math.PI) * 10);
    px(c, '#fffaf0', w >= 0 ? ox + 1 : ox + w, oy - 6 - Math.round(Math.sin(k * Math.PI) * 4), Math.abs(w) + 1, 3);
  }
  px(c, '#d8382a', ox + 6, oy - 2, 2, 8);
}

// ── 天空：極光、會眨眼的星星、流星、遠方的浮空島 ──
function drawSky(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  // 極光：一條條直的光帶，跟著時間慢慢飄
  for (let x = 0; x < 36 * T; x += 3) {
    const base = 1.2 * T + Math.sin(x * 0.018 + s * 0.25) * 10 + Math.sin(x * 0.006 - s * 0.1) * 8;
    const len = 26 + Math.sin(x * 0.03 + s * 0.4) * 10;
    const fade = Math.min(1, x / 60, (36 * T - x) / 80);
    const a = (0.16 + 0.08 * Math.sin(x * 0.05 + s * 0.6)) * fade;
    const hue = Math.sin(x * 0.004 + s * 0.05) > 0.2 ? '150,255,210' : '190,170,255';
    px(c, `rgba(${hue},${(a * 0.5).toFixed(3)})`, x, Math.round(base), 3, Math.round(len * 0.4));
    px(c, `rgba(${hue},${a.toFixed(3)})`, x, Math.round(base + len * 0.4), 3, Math.round(len * 0.4));
    px(c, `rgba(${hue},${(a * 0.4).toFixed(3)})`, x, Math.round(base + len * 0.8), 3, Math.round(len * 0.3));
  }
  // 會眨眼的大星星
  const rand = seeded(99);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(Math.pow(rand(), 1.4) * 6 * T);
    const tw = 0.5 + 0.5 * Math.sin(s * (1 + rand() * 2) + i * 1.7);
    if (Math.hypot(x - 47 * T, y - 3.6 * T) < 34) continue;
    px(c, `rgba(255,252,230,${(0.35 + 0.6 * tw).toFixed(2)})`, x, y, 1, 1);
    if (tw > 0.6) {
      px(c, `rgba(255,252,230,${(0.4 * tw).toFixed(2)})`, x - 2, y, 5, 1);
      px(c, `rgba(255,252,230,${(0.4 * tw).toFixed(2)})`, x, y - 2, 1, 5);
    }
  }
  // 流星：每 11 秒一顆
  const cyc = s % 11;
  if (cyc < 1.1) {
    const k = Math.floor(s / 11);
    const sx = (6 + ((k * 13) % 30)) * T;
    const sy = (0.6 + (k % 3) * 0.7) * T;
    const p = cyc / 1.1;
    const hx = sx + p * 140;
    const hy = sy + p * 50;
    for (let j = 0; j < 14; j += 1) px(c, `rgba(255,250,220,${((1 - j / 14) * (1 - p) * 0.9).toFixed(2)})`, Math.round(hx - j * 2.8), Math.round(hy - j * 1), 2, 1);
    px(c, '#ffffff', Math.round(hx), Math.round(hy) - 1, 2, 2);
  }
}

// 遠方的小浮空島（會慢慢上下飄，邊上有瀑布流進雲裡）
const FAR_ISLES: { x: number; y: number; w: number; seed: number; fall: number; deco: 'house' | 'tree' | 'arch' }[] = [
  { x: 7, y: 6.0, w: 64, seed: 3, fall: -14, deco: 'house' },
  { x: 17.5, y: 7.6, w: 34, seed: 5, fall: 6, deco: 'tree' },
  { x: 39, y: 6.4, w: 50, seed: 7, fall: 12, deco: 'arch' },
  { x: 53.2, y: 8.0, w: 30, seed: 11, fall: -4, deco: 'tree' },
];
function farIsleSprite(i: number): HTMLCanvasElement {
  const f = FAR_ISLES[i] ?? FAR_ISLES[0]!;
  const w = f.w + 8;
  const h = Math.round(f.w * 0.9) + 26;
  return cached(`mg-isle-${i}`, w, h, (c) => {
    const rand = seeded(f.seed);
    const cx = w / 2;
    const topY = 26;
    // 底下倒過來的岩石
    c.fillStyle = '#6a5a8e';
    c.beginPath();
    c.moveTo(4, topY);
    for (let x = 4; x <= w - 4; x += 3) {
      const u = (x - 4) / (w - 8);
      c.lineTo(x, topY + Math.pow(Math.sin(Math.PI * u), 1.4) * f.w * 0.75 * (0.85 + rand() * 0.15));
    }
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(40,30,70,0.35)';
    c.beginPath();
    c.moveTo(cx, topY);
    for (let x = cx; x <= w - 4; x += 3) {
      const u = (x - 4) / (w - 8);
      c.lineTo(x, topY + Math.pow(Math.sin(Math.PI * u), 1.4) * f.w * 0.75 * 0.85);
    }
    c.lineTo(w - 4, topY);
    c.closePath();
    c.fill();
    for (let k = 0; k < 3; k += 1) crystal(c, 10 + rand() * (w - 20), topY + 8 + rand() * f.w * 0.3, 5, 3, '#7fe0f0', '#d8fbff');
    // 草頂
    ell(c, cx, topY, w / 2 - 3, 6, '#4f8a6e');
    ell(c, cx, topY - 1, w / 2 - 4, 5, '#6cad8c');
    // 上面的小東西
    if (f.deco === 'house') {
      px(c, '#efe2d0', cx - 9, topY - 16, 14, 13);
      c.fillStyle = '#4c4490';
      c.beginPath();
      c.moveTo(cx - 11, topY - 15);
      c.lineTo(cx - 2, topY - 25);
      c.lineTo(cx + 7, topY - 15);
      c.fill();
      px(c, '#ffd48a', cx - 5, topY - 12, 3, 4);
      px(c, '#3f7a5e', cx + 8, topY - 12, 8, 9);
      px(c, '#5c3d22', cx + 11, topY - 4, 2, 3);
    } else if (f.deco === 'tree') {
      px(c, '#5c3d22', cx - 1, topY - 10, 2, 8);
      ell(c, cx, topY - 13, 7, 6, '#3f8a86');
      ell(c, cx - 2, topY - 15, 4, 3, '#5fb0a0');
    } else {
      // 古老的石拱門（裡面有一點光）
      px(c, '#d9cfe4', cx - 10, topY - 18, 4, 16);
      px(c, '#d9cfe4', cx + 6, topY - 18, 4, 16);
      c.strokeStyle = '#d9cfe4';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, topY - 18, 8, Math.PI, 0);
      c.stroke();
      px(c, 'rgba(170,230,255,0.5)', cx - 6, topY - 18, 12, 16);
    }
  });
}
function drawFarIsles(c: CanvasRenderingContext2D, d: DrawCtx): void {
  FAR_ISLES.forEach((f, i) => {
    const bob = Math.sin(d.seconds * 0.4 + i * 1.9) * 2;
    const sp = farIsleSprite(i);
    const left = f.x * T - (f.w + 8) / 2;
    const top = f.y * T + bob - 26;
    blit(c, sp, left, top + Math.round(f.w * 0.9) + 26);
    // 瀑布：從島邊流下去，到雲裡變成霧
    const fx = f.x * T + f.fall;
    const fy = top + 27;
    const len = MG.rimN * T - 10 - fy;
    px(c, 'rgba(200,235,255,0.55)', Math.round(fx), Math.round(fy), 3, Math.round(len));
    for (let k = 0; k < 4; k += 1) {
      const t = (d.seconds * 0.9 + k / 4) % 1;
      px(c, 'rgba(255,255,255,0.8)', Math.round(fx), Math.round(fy + t * len), 3, 3);
    }
    ell(c, fx + 1, fy + len, 6, 2.5, 'rgba(255,255,255,0.5)');
  });
}

// 地平線上慢慢飄的雲
function drawFarClouds(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let k = 0; k < 5; k += 1) {
    const span = W + 160;
    const x = ((k * 211 + d.seconds * (2 + k * 0.6)) % span) - 80;
    const y = (4.4 + (k % 3) * 1.3) * T;
    const r = 14 + (k % 2) * 6;
    ell(c, x, y, r * 1.6, r * 0.35, 'rgba(255,226,236,0.35)');
    ell(c, x + r * 0.6, y - 3, r, r * 0.3, 'rgba(255,240,240,0.3)');
  }
}

// ── 欄杆（北緣、南緣）──
function balustrade(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  const by = Math.round(y * T);
  const a = Math.round(x0 * T);
  const b = Math.round(x1 * T);
  px(c, 'rgba(40,30,70,0.25)', a, by, b - a, 2);
  for (let x = a + 2; x < b - 2; x += 5) {
    px(c, '#cfc2de', x, by - 9, 3, 8);
    px(c, '#efe8f5', x, by - 9, 1, 8);
    px(c, '#b3a4c8', x + 1, by - 6, 1, 2);
  }
  px(c, '#a596bc', a, by - 2, b - a, 2);
  px(c, '#e2d8ec', a, by - 13, b - a, 4);
  px(c, '#fbf7ff', a, by - 13, b - a, 1);
  px(c, '#a596bc', a, by - 10, b - a, 1);
  for (let x = a; x <= b - 6; x += 48) {
    px(c, '#d9cfe4', x, by - 16, 6, 16);
    px(c, '#fbf7ff', x, by - 16, 6, 1);
    px(c, '#a596bc', x + 5, by - 15, 1, 15);
    disc(c, '#e8c25a', x + 3, by - 18, 2);
  }
  px(c, '#d9cfe4', b - 6, by - 16, 6, 16);
  disc(c, '#e8c25a', b - 3, by - 18, 2);
}

// ── 大書塔 ──
const TOWER_H = 272;
function towerSprite(): HTMLCanvasElement {
  const tw = MG.tower;
  const w = (tw.x1 - tw.x0) * T;
  const h = TOWER_H;
  return cached('mg-tower', w, h, (c) => {
    const rand = seeded(4242);
    const cx = w / 2;
    // 圓柱的光影：左邊亮、右邊暗
    const cyl = (x0: number, y0: number, ww: number, hh: number) => {
      const g = c.createLinearGradient(x0, 0, x0 + ww, 0);
      g.addColorStop(0, 'rgba(255,244,230,0.28)');
      g.addColorStop(0.3, 'rgba(255,244,230,0)');
      g.addColorStop(0.7, 'rgba(40,20,80,0.06)');
      g.addColorStop(1, 'rgba(40,20,80,0.36)');
      c.fillStyle = g;
      c.fillRect(x0, y0, ww, hh);
    };
    const wall = (x0: number, y0: number, ww: number, hh: number) => {
      px(c, '#e6d9c6', x0, y0, ww, hh);
      for (let y = y0 + 5, row = 0; y < y0 + hh; y += 6, row += 1) {
        px(c, '#d4c5ae', x0, y, ww, 1);
        for (let x = x0 + (row % 2) * 7; x < x0 + ww; x += 14) px(c, '#d4c5ae', x, y - 5, 1, 5);
      }
    };
    const ledge = (x0: number, y: number, ww: number) => {
      px(c, 'rgba(40,20,80,0.25)', x0 - 3, y + 4, ww + 6, 2);
      px(c, '#bfae92', x0 - 3, y, ww + 6, 4);
      px(c, '#f5ecdd', x0 - 3, y, ww + 6, 1);
      px(c, '#d9b65a', x0 - 3, y + 3, ww + 6, 1);
    };
    const archPath = (x: number, y: number, ww: number, hh: number) => {
      c.beginPath();
      c.moveTo(x, y + hh);
      c.lineTo(x, y + ww / 2);
      c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0);
      c.lineTo(x + ww, y + hh);
      c.closePath();
    };
    // 拱形的書架窗（裡面一排排書）
    const shelfArch = (x: number, y: number, ww: number, hh: number) => {
      archPath(x - 1.5, y - 1.5, ww + 3, hh + 1.5);
      c.fillStyle = '#f6eedf';
      c.fill();
      archPath(x, y, ww, hh);
      c.fillStyle = '#3a2620';
      c.fill();
      c.save();
      archPath(x, y, ww, hh);
      c.clip();
      for (let sy = y + 2; sy < y + hh; sy += 7) {
        for (let bx = x + 1; bx < x + ww - 1; ) {
          const bw = 1 + Math.floor(rand() * 2.4);
          const bh = 3 + Math.floor(rand() * 3);
          if (rand() < 0.92) px(c, pick(BOOKS, Math.floor(rand() * BOOKS.length), '#c0504d'), bx, sy + 6 - bh, bw, bh);
          bx += bw + (rand() < 0.12 ? 1 : 0);
        }
        px(c, '#7a4e32', x, sy + 6, ww, 1);
      }
      const g = c.createLinearGradient(0, y, 0, y + hh);
      g.addColorStop(0, 'rgba(255,210,140,0.25)');
      g.addColorStop(1, 'rgba(255,210,140,0)');
      c.fillStyle = g;
      c.fillRect(x, y, ww, hh);
      c.restore();
    };
    const tier = (x0: number, x1: number, y0: number, y1: number, arches: number, aw: number) => {
      wall(x0, y0, x1 - x0, y1 - y0);
      const gap = (x1 - x0 - arches * aw) / (arches + 1);
      for (let k = 0; k < arches; k += 1) shelfArch(Math.round(x0 + gap + k * (aw + gap)), y0 + 3, aw, y1 - y0 - 5);
      cyl(x0, y0, x1 - x0, y1 - y0);
    };

    // 底座、台階
    px(c, '#a99a84', 6, h - 6, w - 12, 6);
    px(c, '#d5c8b2', 6, h - 6, w - 12, 1);
    for (let k = 0; k < 3; k += 1) {
      px(c, '#cbbda6', cx - 28 + k * 4, h - 6 - k * 0 + k * 2 - 4, 56 - k * 8, 2);
    }
    // 一樓大廳
    wall(14, 214, 164, 52);
    // 大門：木門、金釘、上面的扇形窗
    const dw = 30;
    const dTop = 222;
    archPath(cx - dw / 2 - 4, dTop - 4, dw + 8, h - 6 - dTop + 4);
    c.fillStyle = '#c9b48c';
    c.fill();
    archPath(cx - dw / 2, dTop, dw, h - 6 - dTop);
    c.fillStyle = '#5a3624';
    c.fill();
    c.save();
    archPath(cx - dw / 2, dTop, dw, h - 6 - dTop);
    c.clip();
    c.fillStyle = '#ffd48a';
    c.beginPath();
    c.arc(cx, dTop + dw / 2, dw / 2, Math.PI, 0);
    c.fill();
    c.strokeStyle = '#8a5a30';
    c.lineWidth = 1;
    for (let k = 1; k < 4; k += 1) {
      const a = Math.PI + (k / 4) * Math.PI;
      c.beginPath();
      c.moveTo(cx, dTop + dw / 2);
      c.lineTo(cx + Math.cos(a) * dw, dTop + dw / 2 + Math.sin(a) * dw);
      c.stroke();
    }
    px(c, '#8a5a30', cx - dw / 2, dTop + dw / 2, dw, 2);
    for (let x = cx - dw / 2 + 3; x < cx + dw / 2; x += 5) px(c, '#4a2c1c', x, dTop + dw / 2 + 2, 1, h - 6 - dTop - dw / 2);
    px(c, '#2e1a10', cx, dTop + dw / 2 + 2, 1, h - 6 - dTop - dw / 2);
    for (let y = dTop + dw / 2 + 6; y < h - 8; y += 8) {
      px(c, '#e8c25a', cx - 10, y, 1, 1);
      px(c, '#e8c25a', cx + 10, y, 1, 1);
    }
    px(c, '#e8c25a', cx - 3, 250, 2, 3);
    px(c, '#e8c25a', cx + 2, 250, 2, 3);
    c.restore();
    // 匾額
    px(c, '#2c2350', cx - 24, 214, 48, 9);
    px(c, '#d9b65a', cx - 24, 214, 48, 1);
    px(c, '#d9b65a', cx - 24, 222, 48, 1);
    text(c, '浮 空 書 院', cx, 218.5, '#f3d98a', `900 6px ${SERIF_TC}`);
    // 一樓兩邊的長窗（亮著燈）
    for (const x of [38, 60, w - 72, w - 50]) {
      archPath(x - 1, 228, 14, 30);
      c.fillStyle = '#c9b48c';
      c.fill();
      archPath(x + 1, 230, 10, 27);
      c.fillStyle = '#ffd9a0';
      c.fill();
      px(c, '#b88a50', x + 5, 230, 1, 27);
      px(c, '#b88a50', x + 1, 242, 10, 1);
      px(c, 'rgba(255,255,255,0.5)', x + 2, 236, 2, 4);
    }
    for (const x of [30, 52, 74, w - 78, w - 56, w - 34]) px(c, '#d8c9b1', x, 216, 4, 50);
    cyl(14, 214, 164, 52);
    ledge(14, 210, 164);
    // 二到四層：書架
    tier(24, 168, 183, 210, 5, 18);
    ledge(24, 179, 144);
    // 第三層：中間是玫瑰窗
    wall(32, 152, 128, 27);
    for (const x of [40, 62, 112, 134]) shelfArch(x, 155, 16, 22);
    disc(c, '#f6eedf', cx, 165, 12);
    disc(c, '#3a2e6e', cx, 165, 10);
    const ROSE = ['#6fa8ff', '#c08aff', '#ffd36a', '#ff8ab0'];
    for (let k = 0; k < 8; k += 1) {
      c.fillStyle = pick(ROSE, k, '#6fa8ff');
      c.beginPath();
      c.moveTo(cx, 165);
      c.arc(cx, 165, 9, (k / 8) * Math.PI * 2 + 0.06, ((k + 1) / 8) * Math.PI * 2 - 0.06);
      c.closePath();
      c.fill();
    }
    disc(c, '#e8c25a', cx, 165, 3);
    disc(c, '#fff3c0', cx, 165, 1);
    cyl(32, 152, 128, 27);
    ledge(32, 148, 128);
    tier(40, 152, 125, 148, 4, 16);
    ledge(40, 121, 112);
    // 第五層：中間的星盤
    wall(48, 98, 96, 23);
    for (const x of [56, 74, 108, 126]) shelfArch(x, 101, 10, 18);
    disc(c, '#e8c25a', cx, 109, 11);
    disc(c, '#1f2752', cx, 109, 9);
    star(c, cx, 109, 8, 2.5, '#e8c25a', 0);
    for (let k = 0; k < 12; k += 1) px(c, '#fff3c0', Math.round(cx + Math.cos((k / 12) * Math.PI * 2) * 7), Math.round(109 + Math.sin((k / 12) * Math.PI * 2) * 7), 1, 1);
    disc(c, '#fff3c0', cx, 109, 1);
    cyl(48, 98, 96, 23);
    // 陽台欄杆
    px(c, '#bfae92', 44, 94, 104, 4);
    px(c, '#f5ecdd', 44, 94, 104, 1);
    for (let x = 46; x < 146; x += 4) px(c, '#d8c9b1', x, 89, 2, 5);
    px(c, '#e6d9c6', 44, 88, 104, 2);
    // 尖頂：深紫藍的魚鱗瓦、金色的稜線、小老虎窗
    const apex = 10;
    const spire = () => {
      c.beginPath();
      c.moveTo(50, 90);
      c.quadraticCurveTo(cx - 14, 46, cx, apex);
      c.quadraticCurveTo(cx + 14, 46, 142, 90);
      c.closePath();
    };
    spire();
    const sg = c.createLinearGradient(50, 0, 142, 0);
    sg.addColorStop(0, '#6a5fc0');
    sg.addColorStop(0.45, '#4c4398');
    sg.addColorStop(1, '#2a2464');
    c.fillStyle = sg;
    c.fill();
    c.save();
    spire();
    c.clip();
    for (let y = 14, row = 0; y < 90; y += 5, row += 1) {
      for (let x = 40 + (row % 2) * 3; x < 152; x += 6) {
        c.fillStyle = 'rgba(20,14,50,0.35)';
        c.beginPath();
        c.arc(x, y, 3, 0, Math.PI);
        c.fill();
      }
    }
    c.restore();
    c.strokeStyle = '#e8c25a';
    c.lineWidth = 1.5;
    for (const bx of [72, cx, 120]) {
      c.beginPath();
      c.moveTo(bx, 90);
      c.quadraticCurveTo(cx + (bx - cx) * 0.35, 46, cx, apex + 2);
      c.stroke();
    }
    // 老虎窗
    for (const x of [78, 110]) {
      px(c, '#e6d9c6', x - 4, 66, 9, 10);
      c.fillStyle = '#3a2e6e';
      c.beginPath();
      c.moveTo(x - 6, 67);
      c.lineTo(x, 59);
      c.lineTo(x + 6, 67);
      c.fill();
      px(c, '#ffd48a', x - 2, 69, 5, 6);
    }
    disc(c, '#e6d9c6', cx, 40, 5);
    disc(c, '#ffd48a', cx, 40, 3);
    px(c, '#e8c25a', 48, 88, 96, 2);
    // 頂端的金色尖針
    px(c, '#e8c25a', cx - 1, 0, 2, apex + 2);
    disc(c, '#e8c25a', cx, apex + 1, 2);
    // 兩邊的小角塔
    for (const side of [-1, 1]) {
      const tx = side < 0 ? 4 : w - 28;
      wall(tx, 140, 24, 126);
      for (const y of [176, 212, 240]) px(c, '#bfae92', tx - 1, y, 26, 3);
      for (const y of [150, 186, 220]) {
        archPath(tx + 9, y, 6, 16);
        c.fillStyle = '#ffd9a0';
        c.fill();
      }
      cyl(tx, 140, 24, 126);
      c.fillStyle = side < 0 ? '#5c52aa' : '#3a3280';
      c.beginPath();
      c.moveTo(tx - 3, 142);
      c.quadraticCurveTo(tx + 8, 126, tx + 12, 104);
      c.quadraticCurveTo(tx + 16, 126, tx + 27, 142);
      c.fill();
      px(c, '#e8c25a', tx - 3, 140, 30, 2);
      px(c, '#e8c25a', tx + 11, 98, 2, 7);
      disc(c, '#bfe8ff', tx + 12, 97, 2);
    }
  });
}

// 塔頂會轉的水晶（菱形轉著看寬窄變化）＋光芒
function drawTowerCrystal(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = MG.tower.x * T;
  const cy = MG.tower.line * T - TOWER_H - 4;
  const s = d.seconds;
  const pulse = 0.5 + 0.5 * Math.sin(s * 2);
  glow(c, cx, cy, 26 + pulse * 6, '190, 230, 255', 0.45 + pulse * 0.2);
  // 光芒（慢慢轉）
  c.save();
  c.translate(cx, cy);
  c.rotate(s * 0.5);
  for (let k = 0; k < 4; k += 1) {
    c.rotate(Math.PI / 2);
    c.fillStyle = 'rgba(230,245,255,0.55)';
    c.fillRect(-0.5, 7, 1, 8 + pulse * 4);
  }
  c.restore();
  const wv = Math.abs(Math.cos(s * 1.4)) * 6 + 1.5;
  c.fillStyle = '#9fe6ff';
  c.beginPath();
  c.moveTo(cx, cy - 9);
  c.lineTo(cx + wv, cy);
  c.lineTo(cx, cy + 7);
  c.lineTo(cx - wv, cy);
  c.closePath();
  c.fill();
  c.fillStyle = Math.cos(s * 1.4) > 0 ? '#e8fbff' : '#6cc8f0';
  c.beginPath();
  c.moveTo(cx, cy - 9);
  c.lineTo(cx - wv, cy);
  c.lineTo(cx, cy);
  c.closePath();
  c.fill();
  px(c, '#ffffff', Math.round(cx) - 1, Math.round(cy) - 3, 1, 2);
}

// 在塔邊繞圈飛的書（一本本拍著書頁）：在塔後面的先畫，前面的後畫
function bookSprite(c: CanvasRenderingContext2D, x: number, y: number, cover: string, flap: number): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  const lift = Math.round(flap * 3);
  px(c, 'rgba(30,20,60,0.25)', bx - 5, by + 6, 10, 1);
  c.fillStyle = cover;
  c.beginPath();
  c.moveTo(bx, by + 1);
  c.lineTo(bx - 7, by - 1 - lift);
  c.lineTo(bx - 7, by + 3 - lift);
  c.lineTo(bx, by + 4);
  c.lineTo(bx + 7, by + 3 - lift);
  c.lineTo(bx + 7, by - 1 - lift);
  c.closePath();
  c.fill();
  c.fillStyle = '#fbf6e8';
  c.beginPath();
  c.moveTo(bx, by);
  c.lineTo(bx - 6, by - 2 - lift);
  c.lineTo(bx - 6, by + 1 - lift);
  c.lineTo(bx, by + 3);
  c.lineTo(bx + 6, by + 1 - lift);
  c.lineTo(bx + 6, by - 2 - lift);
  c.closePath();
  c.fill();
  px(c, '#c9bfa8', bx, by, 1, 3);
  px(c, 'rgba(120,110,90,0.6)', bx - 4, by - lift, 2, 1);
  px(c, 'rgba(120,110,90,0.6)', bx + 2, by - lift, 2, 1);
}
function drawOrbitBooks(c: CanvasRenderingContext2D, d: DrawCtx, front: boolean): void {
  const cx = MG.tower.x * T;
  for (let i = 0; i < 7; i += 1) {
    const a = d.seconds * 0.32 + (i / 7) * Math.PI * 2;
    const inFront = Math.sin(a) > 0;
    if (inFront !== front) continue;
    const level = [150, 196, 120, 176, 220, 140, 205][i] ?? 160;
    const rx = 100 + (i % 3) * 8 - (level < 150 ? 22 : 0);
    const x = cx + Math.cos(a) * rx;
    const y = MG.tower.line * T - level + Math.sin(a) * 14 + Math.sin(d.seconds * 1.3 + i) * 3;
    bookSprite(c, x, y, pick(BOOKS, i * 3, '#8064a2'), Math.sin(d.seconds * 6 + i * 1.3));
    if (front) px(c, `rgba(255,240,180,${(0.4 + 0.3 * Math.sin(d.seconds * 4 + i)).toFixed(2)})`, Math.round(x - Math.cos(a + 1.6) * 10), Math.round(y + 2), 1, 1);
  }
}

// ── 書塔閱覽區：高背椅（人在椅子前面）、長桌（蠟燭、攤開的書、墨水瓶、一疊書）──
function drawReadChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 7, by + 1, 14, 2);
  px(c, '#5a3624', cx - 7, by - 20, 2, 21);
  px(c, '#5a3624', cx + 5, by - 20, 2, 21);
  px(c, '#6e4630', cx - 7, by - 21, 14, 3);
  disc(c, '#e8c25a', cx - 6, by - 22, 1);
  disc(c, '#e8c25a', cx + 6, by - 22, 1);
  px(c, '#6a4a9a', cx - 5, by - 17, 10, 10);
  px(c, '#8462b8', cx - 5, by - 17, 10, 1);
  px(c, '#6e4630', cx - 7, by - 5, 14, 3);
}
function drawReadTable(c: CanvasRenderingContext2D, x: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(READ_TABLE_Y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a3624', cx - half + 2, by - 6, 3, 7);
  px(c, '#5a3624', cx + half - 5, by - 6, 3, 7);
  px(c, '#7a4a2e', cx - half, by - 11, half * 2, 6);
  px(c, '#9a6440', cx - half, by - 11, half * 2, 1);
  px(c, '#5e3a22', cx - half, by - 6, half * 2, 2);
  // 桌巾（紫底金邊）
  px(c, '#4a3a7a', cx - 6, by - 11, 12, 8);
  px(c, '#d9b65a', cx - 6, by - 4, 12, 1);
  // 兩邊的攤開的書
  for (const s of [-1, 1]) {
    const bx = cx + s * 10;
    px(c, pick(BOOKS, k * 2 + (s > 0 ? 1 : 0), '#4f81bd'), bx - 6, by - 10, 12, 5);
    px(c, '#fbf6e8', bx - 5, by - 11, 5, 4);
    px(c, '#f0e8d4', bx, by - 11, 5, 4);
    for (let r = 0; r < 3; r += 1) {
      px(c, 'rgba(90,80,70,0.5)', bx - 4, by - 10 + r, 3, 1);
      px(c, 'rgba(90,80,70,0.5)', bx + 1, by - 10 + r, 3, 1);
    }
  }
  // 一疊書、墨水瓶和羽毛筆
  const sx = cx + (k ? -half + 3 : half - 11);
  for (let j = 0; j < 3; j += 1) px(c, pick(BOOKS, k + j * 3, '#9bbb59'), sx + (j % 2), by - 12 - j * 2, 8, 2);
  const ix = cx + (k ? half - 6 : -half + 4);
  px(c, '#1f2752', ix, by - 13, 3, 4);
  px(c, '#f4f0e6', ix + 2, by - 19, 1, 7);
  px(c, '#f4f0e6', ix + 3, by - 19, 1, 4);
  // 中間的蠟燭（燭台、火苗會晃）
  px(c, '#e8c25a', cx - 3, by - 12, 6, 1);
  px(c, '#c9a24a', cx - 1, by - 14, 2, 2);
  px(c, '#f6efe0', cx - 1, by - 21, 2, 7);
  const fl = Math.sin(d.seconds * 9 + k) > 0 ? 1 : 0;
  px(c, '#ffb347', cx - 1, by - 24 - fl, 2, 3 + fl);
  px(c, '#fff4b0', cx, by - 23, 1, 1);
  glow(c, cx, by - 22, d.night ? 18 : 10, '255, 200, 120', d.night ? 0.5 : 0.3);
}

// 塔邊在閱覽桌上方飄的書
function drawTableBooks(c: CanvasRenderingContext2D, d: DrawCtx): void {
  READ_TABLES.forEach((x, k) => {
    const s = d.seconds + k * 2.3;
    const bx = x * T + Math.sin(s * 0.7) * 10;
    const by = READ_TABLE_Y * T - 44 + Math.sin(s * 1.1) * 4;
    bookSprite(c, bx, by, pick(BOOKS, k + 5, '#8064a2'), Math.sin(s * 5));
  });
}

// ── 星光大樹：發光的葉子、垂下來的光球、樹下的石椅、螢火 ──
function treeSprite(): HTMLCanvasElement {
  return cached('mg-tree', 128, 112, (c) => {
    const rand = seeded(808);
    const cx = 64;
    const by = 112;
    // 根和樹幹（銀紫色、扭轉的）
    c.fillStyle = '#5a4466';
    c.beginPath();
    c.moveTo(cx - 20, by - 1);
    c.quadraticCurveTo(cx - 8, by - 6, cx - 7, by - 24);
    c.quadraticCurveTo(cx - 10, by - 44, cx - 4, by - 58);
    c.lineTo(cx + 6, by - 58);
    c.quadraticCurveTo(cx + 10, by - 40, cx + 7, by - 22);
    c.quadraticCurveTo(cx + 9, by - 6, cx + 22, by - 1);
    c.closePath();
    c.fill();
    c.strokeStyle = '#86709a';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx - 4, by - 4);
    c.quadraticCurveTo(cx - 5, by - 30, cx - 1, by - 56);
    c.stroke();
    c.strokeStyle = '#3e2e4a';
    c.beginPath();
    c.moveTo(cx + 4, by - 6);
    c.quadraticCurveTo(cx + 6, by - 30, cx + 3, by - 54);
    c.stroke();
    // 樹枝
    c.strokeStyle = '#5a4466';
    c.lineWidth = 3;
    for (const [dx, dy] of [[-30, -70], [28, -72], [-14, -86], [14, -88]] as const) {
      c.beginPath();
      c.moveTo(cx, by - 52);
      c.quadraticCurveTo(cx + dx * 0.3, by - 64, cx + dx, by + dy);
      c.stroke();
    }
    // 樹冠：一團團深藍綠、藍綠、亮綠
    const blobs: [number, number, number, string][] = [
      [-36, -66, 20, '#285a64'],
      [34, -66, 20, '#285a64'],
      [0, -78, 30, '#2e6a70'],
      [-22, -86, 20, '#2e6a70'],
      [22, -86, 20, '#2e6a70'],
      [-30, -72, 14, '#3f8a86'],
      [28, -74, 15, '#3f8a86'],
      [-8, -92, 16, '#3f8a86'],
      [12, -94, 13, '#4c9c92'],
      [0, -70, 18, '#3a7e7e'],
      [-16, -98, 9, '#5fb0a0'],
      [16, -100, 8, '#5fb0a0'],
      [-36, -74, 7, '#5fb0a0'],
      [38, -74, 6, '#5fb0a0'],
    ];
    for (const [dx, dy, r, col] of blobs) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(cx + dx, by + dy, r, 0, Math.PI * 2);
      c.fill();
    }
    // 亮亮的葉子、花
    for (let i = 0; i < 70; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand());
      const x = cx + Math.cos(a) * rr * 50;
      const y = by - 80 + Math.sin(a) * rr * 26;
      px(c, rand() < 0.6 ? '#9ff0e0' : '#ffd6f2', Math.round(x), Math.round(y), 2, 1);
    }
    // 垂下來的光球
    for (const [dx, len] of [[-38, 14], [-22, 22], [-6, 18], [10, 24], [26, 16], [40, 12]] as const) {
      const top = by - 70 + Math.abs(dx) * 0.2;
      px(c, 'rgba(220,240,255,0.6)', cx + dx, top, 1, len);
      disc(c, '#bff6ff', cx + dx, top + len + 2, 2);
      px(c, '#ffffff', cx + dx - 1, top + len + 1, 1, 1);
    }
  });
}
function drawTree(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = MG.tree.x * T;
  const by = MG.tree.line * T;
  ell(c, cx, by, 30, 6, 'rgba(20,40,40,0.25)');
  blit(c, treeSprite(), cx - 64, by);
  // 會亮的光點（呼吸）
  for (let i = 0; i < 12; i += 1) {
    const a = i * 2.4;
    const x = cx + Math.cos(a) * (14 + (i % 4) * 10);
    const y = by - 82 + Math.sin(a) * (8 + (i % 3) * 6);
    const tw = 0.5 + 0.5 * Math.sin(d.seconds * 1.6 + i);
    px(c, `rgba(220,255,250,${(0.3 + 0.7 * tw).toFixed(2)})`, Math.round(x), Math.round(y), 2, 2);
  }
}
// 樹邊飛的螢火
function drawFireflies(c: CanvasRenderingContext2D, d: DrawCtx, x: number, y: number, n: number, spread: number): void {
  for (let i = 0; i < n; i += 1) {
    const s = d.seconds * (0.3 + (i % 3) * 0.1) + i * 1.9;
    const fx = x * T + Math.sin(s) * spread + Math.sin(s * 2.3) * 6;
    const fy = y * T - 20 + Math.cos(s * 0.8) * spread * 0.45;
    const a = 0.4 + 0.6 * Math.max(0, Math.sin(d.seconds * 2.5 + i * 1.3));
    px(c, `rgba(230,255,160,${a.toFixed(2)})`, Math.round(fx), Math.round(fy), 1, 1);
    if (a > 0.7) px(c, `rgba(230,255,160,${((a - 0.6) * 0.8).toFixed(2)})`, Math.round(fx) - 1, Math.round(fy) - 1, 3, 3);
  }
}
// 大樹下的弧形石椅（青苔）
function drawMossBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 22, by + 1, 44, 3);
  // 兩顆石墩＋一塊長石板
  for (const sx of [cx - 18, cx + 11]) {
    px(c, '#6e6688', sx, by - 3, 7, 4);
    px(c, '#8f86a6', sx, by - 3, 7, 1);
  }
  px(c, '#9d94b6', cx - 22, by - 8, 44, 5);
  px(c, '#c6bed8', cx - 22, by - 8, 44, 1);
  px(c, '#7a7096', cx - 22, by - 4, 44, 1);
  // 長在上面的青苔、小花
  px(c, '#6fae86', cx - 21, by - 9, 7, 2);
  px(c, '#6fae86', cx + 13, by - 9, 9, 2);
  px(c, '#5c9a7e', cx - 22, by - 7, 2, 4);
  px(c, '#5c9a7e', cx + 20, by - 7, 2, 5);
  px(c, '#ffd6f2', cx - 18, by - 10, 2, 1);
  px(c, '#bff6ff', cx + 17, by - 10, 2, 1);
}

// ── 水晶占卜亭：圓帳篷（深紫星星布、金色流蘇）、裡面的占卜師、桌上的水晶球 ──
const TENT_W = 96;
const TENT_H = 78;
function tentBackSprite(): HTMLCanvasElement {
  return cached('mg-tent-back', TENT_W, TENT_H, (c) => {
    const rand = seeded(5150);
    const cx = TENT_W / 2;
    const h = TENT_H;
    // 裡面暗暗的，有小星星
    px(c, '#1e1438', 14, 30, TENT_W - 28, h - 32);
    for (let i = 0; i < 16; i += 1) px(c, 'rgba(255,240,200,0.7)', Math.floor(20 + rand() * (TENT_W - 40)), Math.floor(34 + rand() * 20), 1, 1);
    // 帳篷頂（圓錐、直條紋、星星）
    const dome = () => {
      c.beginPath();
      c.moveTo(4, 34);
      c.quadraticCurveTo(14, 16, cx, 6);
      c.quadraticCurveTo(TENT_W - 14, 16, TENT_W - 4, 34);
      c.closePath();
    };
    dome();
    c.fillStyle = '#4a2a7a';
    c.fill();
    c.save();
    dome();
    c.clip();
    for (let k = -4; k <= 4; k += 1) {
      c.fillStyle = k % 2 ? '#5e3a96' : '#4a2a7a';
      c.beginPath();
      c.moveTo(cx, 6);
      c.lineTo(cx + k * 12 - 6, 36);
      c.lineTo(cx + k * 12 + 6, 36);
      c.closePath();
      c.fill();
    }
    for (let i = 0; i < 14; i += 1) {
      const x = Math.floor(10 + rand() * (TENT_W - 20));
      const y = Math.floor(14 + rand() * 18);
      px(c, '#f3d98a', x, y, 1, 1);
      if (i % 3 === 0) {
        px(c, '#f3d98a', x - 1, y, 3, 1);
        px(c, '#f3d98a', x, y - 1, 1, 3);
      }
    }
    const g = c.createLinearGradient(0, 0, TENT_W, 0);
    g.addColorStop(0, 'rgba(255,230,255,0.15)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(20,0,40,0.3)');
    c.fillStyle = g;
    c.fillRect(0, 0, TENT_W, 36);
    c.restore();
    // 金色的花邊（一個個半圓）
    px(c, '#c9a24a', 4, 33, TENT_W - 8, 2);
    for (let x = 4; x < TENT_W - 4; x += 8) {
      c.fillStyle = '#e8c25a';
      c.beginPath();
      c.arc(x + 4, 35, 4, 0, Math.PI);
      c.fill();
      px(c, '#fff0b0', x + 4, 38, 1, 2);
    }
    // 頂上的彎月＋星
    px(c, '#e8c25a', cx - 1, 0, 2, 8);
    disc(c, '#f3d98a', cx, 1, 2);
    // 兩邊的布簾（綁起來）
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 6 : TENT_W - 30;
      c.fillStyle = '#6a2e6e';
      c.beginPath();
      if (side < 0) {
        c.moveTo(x0, 38);
        c.lineTo(x0 + 26, 38);
        c.quadraticCurveTo(x0 + 10, 52, x0 + 14, h - 1);
        c.lineTo(x0, h - 1);
      } else {
        c.moveTo(x0, 38);
        c.lineTo(x0 + 24, 38);
        c.lineTo(x0 + 24, h - 1);
        c.lineTo(x0 + 10, h - 1);
        c.quadraticCurveTo(x0 + 14, 52, x0, 38);
      }
      c.closePath();
      c.fill();
      for (let k = 0; k < 4; k += 1) px(c, '#561f5a', x0 + 3 + k * 6 + (side < 0 ? 0 : 4), 42, 1, h - 44);
      px(c, '#e8c25a', side < 0 ? x0 + 10 : x0 + 10, 54, 6, 2);
      disc(c, '#e8c25a', side < 0 ? x0 + 16 : x0 + 9, 57, 1);
    }
  });
}
function tentFrontSprite(): HTMLCanvasElement {
  return cached('mg-tent-front', TENT_W, TENT_H, (c) => {
    const cx = TENT_W / 2;
    const h = TENT_H;
    // 圓桌（深藍桌巾、金流蘇）
    ell(c, cx, h - 17, 17, 4, '#2a3a7a');
    px(c, '#2a3a7a', cx - 17, h - 17, 34, 12);
    px(c, '#3a4c94', cx - 17, h - 17, 34, 1);
    for (let x = cx - 17; x < cx + 17; x += 3) px(c, '#e8c25a', x, h - 6, 2, 3);
    star(c, cx, h - 11, 4, 1.5, '#e8c25a', 0, 4);
    // 水晶球的座
    px(c, '#c9a24a', cx - 5, h - 22, 10, 3);
    px(c, '#e8c25a', cx - 4, h - 22, 8, 1);
    // 小招牌（左前方的立牌）
    px(c, '#5a3624', 2, h - 22, 2, 22);
    px(c, '#2c2350', 0, h - 30, 18, 10);
    px(c, '#d9b65a', 0, h - 30, 18, 1);
    text(c, '占卜', 9, h - 25, '#f3d98a', `900 6px ${FONT_TC}`);
  });
}
const SEER = { hair: '#cfd4e6', hairLight: '#eef0f8', shirt: '#5a3a92', shirtShade: '#43287a' };
function drawTent(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = MG.tent.x * T - TENT_W / 2;
  const by = MG.tent.line * T;
  px(c, 'rgba(0,0,0,0.22)', x0 + 4, by - 1, TENT_W - 8, 3);
  blit(c, tentBackSprite(), x0, by);
  const seer = getAvatarFrame(SEER, 'down', 'idle');
  c.drawImage(seer, Math.round(MG.tent.x * T - seer.width / 2), Math.round(by - 26 - seer.height));
  blit(c, tentFrontSprite(), x0, by);
  // 水晶球（裡面的光在轉）
  const bx = MG.tent.x * T;
  const byy = by - 27;
  const s = d.seconds;
  glow(c, bx, byy, 16, '200, 160, 255', 0.35 + 0.15 * Math.sin(s * 2));
  disc(c, '#7a6ac8', bx, byy, 6);
  disc(c, '#a898f0', bx - 1, byy - 1, 5);
  for (let k = 0; k < 3; k += 1) {
    const a = s * 1.8 + (k / 3) * Math.PI * 2;
    px(c, k ? '#ffd6f8' : '#d8fbff', Math.round(bx + Math.cos(a) * 3), Math.round(byy + Math.sin(a) * 2), 2, 1);
  }
  px(c, '#ffffff', Math.round(bx) - 3, Math.round(byy) - 3, 2, 2);
}

// ── 星象儀：石座、黃銅柱、中間的太陽，三圈軌道上的行星在轉 ──
function drawOrrery(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = MG.orrery.x * T;
  const by = MG.orrery.line * T;
  const cy = by - 48;
  const s = d.seconds;
  px(c, 'rgba(0,0,0,0.25)', cx - 18, by - 1, 36, 3);
  // 石座（八角）、黃銅柱
  px(c, '#8f86a6', cx - 15, by - 7, 30, 7);
  px(c, '#bab2cc', cx - 15, by - 7, 30, 2);
  px(c, '#7a7096', cx - 12, by - 12, 24, 5);
  px(c, '#a89ec0', cx - 12, by - 12, 24, 1);
  px(c, '#a07a30', cx - 3, by - 34, 6, 22);
  px(c, '#e8c25a', cx - 2, by - 34, 2, 22);
  px(c, '#c9a24a', cx - 6, by - 36, 12, 3);
  // 子午環（直立的半圈）
  c.strokeStyle = '#b8903a';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, 30, Math.PI * 0.82, Math.PI * 2.18);
  c.stroke();
  const rings = [
    { r: 14, speed: 1.1, size: 2, col: '#7ad0ff' },
    { r: 22, speed: 0.7, size: 3, col: '#f08a5a' },
    { r: 31, speed: 0.42, size: 3, col: '#c8a8ff', ringed: true },
  ];
  const tilt = 0.34;
  const planet = (k: number) => {
    const rg = rings[k]!;
    const a = s * rg.speed + k * 2.1;
    return { x: cx + Math.cos(a) * rg.r, y: cy + Math.sin(a) * rg.r * tilt, back: Math.sin(a) < 0, rg };
  };
  const drawPlanet = (k: number) => {
    const p = planet(k);
    disc(c, p.rg.col, Math.round(p.x), Math.round(p.y), p.rg.size);
    px(c, 'rgba(255,255,255,0.7)', Math.round(p.x) - 1, Math.round(p.y) - p.rg.size + 1, 1, 1);
    if ('ringed' in p.rg && p.rg.ringed) px(c, '#e8d8a8', Math.round(p.x) - p.rg.size - 2, Math.round(p.y), p.rg.size * 2 + 5, 1);
  };
  // 後半圈、後面的行星
  c.strokeStyle = 'rgba(216,176,80,0.75)';
  c.lineWidth = 1;
  for (const rg of rings) {
    c.beginPath();
    c.ellipse(cx, cy, rg.r, rg.r * tilt, 0, Math.PI, Math.PI * 2);
    c.stroke();
  }
  rings.forEach((_, k) => planet(k).back && drawPlanet(k));
  // 太陽
  glow(c, cx, cy, 16 + Math.sin(s * 2) * 2, '255, 210, 120', 0.55);
  disc(c, '#f6b93a', cx, cy, 6);
  disc(c, '#ffd86a', cx - 1, cy - 1, 4);
  px(c, '#fff6c8', cx - 3, cy - 3, 2, 2);
  // 前半圈、前面的行星
  c.strokeStyle = '#d8b050';
  c.lineWidth = 1.5;
  for (const rg of rings) {
    c.beginPath();
    c.ellipse(cx, cy, rg.r, rg.r * tilt, 0, 0, Math.PI);
    c.stroke();
  }
  rings.forEach((_, k) => !planet(k).back && drawPlanet(k));
  // 支架
  px(c, '#c9a24a', cx - 1, cy + 6, 2, by - 36 - cy - 6);
}

// ── 三家店 ──
const SHOP_W = 96;
type ShopKey = 'cocoa' | 'cookie' | 'potion';
const SHOP_H: Record<ShopKey, number> = { cocoa: 88, cookie: 80, potion: 92 };
const KEEPERS: Record<ShopKey, { hair: string; hairLight: string; shirt: string; shirtShade: string }> = {
  cocoa: { hair: '#6b4636', hairLight: '#8a5a44', shirt: '#2b3a7a', shirtShade: '#1f2c60' },
  cookie: { hair: '#e8c890', hairLight: '#f6dcb0', shirt: '#f4ead8', shirtShade: '#d8ccb4' },
  potion: { hair: '#2f8f83', hairLight: '#4fb0a2', shirt: '#4a2a7a', shirtShade: '#3a1f62' },
};

// 店名牌（深紫底金字）
function nameBoard(c: CanvasRenderingContext2D, cx: number, y: number, w: number, s: string): void {
  px(c, '#5a3624', cx - w / 2 - 1, y - 1, w + 2, 11);
  px(c, '#2c2350', cx - w / 2, y, w, 9);
  px(c, '#d9b65a', cx - w / 2, y, w, 1);
  text(c, s, cx, y + 5, '#f3d98a', `900 7px ${FONT_TC}`);
}

// 星光可可屋：半木造小屋、深紫屋頂、圓頂窗、星星遮陽棚、窗台上的杯子
function cocoaBack(): HTMLCanvasElement {
  const h = SHOP_H.cocoa;
  return cached('mg-shop-cocoa-b', SHOP_W, h, (c) => {
    // 牆
    px(c, '#f1e2cf', 6, 34, SHOP_W - 12, h - 34);
    for (const x of [6, 30, 66, SHOP_W - 10]) px(c, '#6b4430', x, 34, 4, h - 34);
    px(c, '#6b4430', 6, 34, SHOP_W - 12, 3);
    px(c, '#6b4430', 6, 46, 24, 2);
    c.strokeStyle = '#6b4430';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(70, 37);
    c.lineTo(SHOP_W - 10, 47);
    c.stroke();
    // 屋頂（深紫的魚鱗瓦，屋簷往上翹）
    const roof = () => {
      c.beginPath();
      c.moveTo(0, 38);
      c.quadraticCurveTo(10, 34, 18, 18);
      c.lineTo(40, 2);
      c.lineTo(56, 2);
      c.lineTo(78, 18);
      c.quadraticCurveTo(86, 34, SHOP_W, 38);
      c.closePath();
    };
    roof();
    c.fillStyle = '#5b3a7a';
    c.fill();
    c.save();
    roof();
    c.clip();
    for (let y = 4, row = 0; y < 40; y += 5, row += 1) {
      for (let x = (row % 2) * 3; x < SHOP_W; x += 6) {
        c.fillStyle = 'rgba(30,10,50,0.35)';
        c.beginPath();
        c.arc(x, y, 3, 0, Math.PI);
        c.fill();
      }
    }
    px(c, 'rgba(255,220,255,0.15)', 0, 0, 40, 40);
    c.restore();
    // 閣樓的圓窗
    disc(c, '#f1e2cf', 48, 20, 7);
    disc(c, '#ffd48a', 48, 20, 5);
    px(c, '#8a5a30', 48, 15, 1, 11);
    px(c, '#8a5a30', 43, 20, 11, 1);
    // 煙囪
    px(c, '#8a5a6a', 70, 0, 10, 16);
    px(c, '#a87888', 70, 0, 10, 2);
    // 窗戶裡面：暖暖的燈、架子上的杯子
    px(c, '#3a2418', 12, 50, 56, 24);
    px(c, '#ffd9a0', 14, 52, 52, 22);
    for (const y of [57, 64]) {
      px(c, '#a06a42', 14, y, 52, 1);
      for (let x = 18; x < 64; x += 7) {
        px(c, pick(['#f4f0e6', '#7ad0ff', '#f39ad0', '#f6c945'], x + y, '#fff'), x, y - 4, 4, 4);
      }
    }
    // 門（右邊）
    px(c, '#5a3624', 72, 54, 16, h - 54);
    c.fillStyle = '#5a3624';
    c.beginPath();
    c.arc(80, 54, 8, Math.PI, 0);
    c.fill();
    px(c, '#ffd48a', 76, 52, 8, 3);
    px(c, '#e8c25a', 84, 70, 2, 2);
    // 牆上的花盆
    px(c, '#8a5a3a', 8, h - 8, 3, 8);
    px(c, '#5a9a60', 70, h - 12, 3, 4);
  });
}
function cocoaFront(): HTMLCanvasElement {
  const h = SHOP_H.cocoa;
  return cached('mg-shop-cocoa-f', SHOP_W, h, (c) => {
    // 遮陽棚（深藍＋金星、波浪邊）
    px(c, '#2b3a7a', 8, 42, 64, 7);
    for (let x = 8; x < 72; x += 8) {
      c.fillStyle = '#2b3a7a';
      c.beginPath();
      c.arc(x + 4, 49, 4, 0, Math.PI);
      c.fill();
      px(c, '#f3d98a', x + 4, 45, 1, 1);
    }
    px(c, '#3e50a0', 8, 42, 64, 1);
    // 吧台、杯子
    px(c, '#8a5a3a', 10, 72, 60, 5);
    px(c, '#b07a4a', 10, 72, 60, 1);
    px(c, '#6e4630', 12, 77, 56, h - 77);
    for (let x = 16; x < 64; x += 8) px(c, '#5a3624', x, 79, 6, h - 82);
    for (const x of [18, 34, 50]) {
      px(c, '#f4f0e6', x, 66, 6, 6);
      px(c, '#6a3a22', x + 1, 66, 4, 1);
      px(c, '#f4f0e6', x + 6, 67, 2, 3);
      px(c, '#ffe9a8', x + 2, 64, 2, 2);
    }
    nameBoard(c, 40, 30, 40, '星光可可');
    // 掛著的圓招牌（杯子＋星星）
    px(c, '#3a2418', SHOP_W - 8, 38, 8, 1);
    disc(c, '#2c2350', SHOP_W - 4, 46, 6);
    px(c, '#f4f0e6', SHOP_W - 7, 45, 5, 4);
    px(c, '#f3d98a', SHOP_W - 5, 42, 1, 2);
  });
}

// 月亮餅乾烤爐：圓頂磚窯（窯口是彎月形）、條紋布棚、吧台上一盤盤彎月餅乾
function cookieBack(): HTMLCanvasElement {
  const h = SHOP_H.cookie;
  return cached('mg-shop-cookie-b', SHOP_W, h, (c) => {
    // 後面的木牆
    px(c, '#7a5238', 6, 26, SHOP_W - 12, h - 26);
    for (let x = 6; x < SHOP_W - 6; x += 6) px(c, '#6a4630', x, 26, 1, h - 26);
    // 圓頂磚窯
    const ox = 30;
    const oy = h - 16;
    c.fillStyle = '#b8684a';
    c.beginPath();
    c.ellipse(ox, oy, 24, 34, 0, Math.PI, 0);
    c.fill();
    c.save();
    c.beginPath();
    c.ellipse(ox, oy, 24, 34, 0, Math.PI, 0);
    c.clip();
    for (let y = oy - 34, row = 0; y < oy; y += 5, row += 1) {
      px(c, '#9a5038', ox - 24, y, 48, 1);
      for (let x = ox - 24 + (row % 2) * 4; x < ox + 24; x += 8) px(c, '#9a5038', x, y, 1, 5);
    }
    px(c, 'rgba(255,230,210,0.2)', ox - 24, oy - 34, 14, 34);
    c.restore();
    // 彎月形的窯口（裡面的火）
    disc(c, '#3a1a10', ox, oy - 12, 10);
    disc(c, '#ff9a3c', ox, oy - 12, 8);
    disc(c, '#ffd36a', ox - 1, oy - 12, 5);
    disc(c, '#b8684a', ox + 5, oy - 14, 8);
    // 煙囪
    px(c, '#6e6688', ox - 3, oy - 50, 6, 18);
    px(c, '#8f86a6', ox - 4, oy - 52, 8, 3);
  });
}
function cookieFront(): HTMLCanvasElement {
  const h = SHOP_H.cookie;
  return cached('mg-shop-cookie-f', SHOP_W, h, (c) => {
    // 布棚（奶油色、靛藍條紋）＋柱子
    px(c, '#5a3624', 4, 22, 3, h - 22);
    px(c, '#5a3624', SHOP_W - 7, 22, 3, h - 22);
    for (let x = 0; x < SHOP_W; x += 8) {
      px(c, (x / 8) % 2 ? '#f4e6c8' : '#3a4a8a', x, 16, 8, 8);
      c.fillStyle = (x / 8) % 2 ? '#f4e6c8' : '#3a4a8a';
      c.beginPath();
      c.arc(x + 4, 24, 4, 0, Math.PI);
      c.fill();
    }
    px(c, 'rgba(0,0,0,0.15)', 0, 16, SHOP_W, 1);
    // 吧台
    px(c, '#c89060', 4, h - 24, SHOP_W - 8, 4);
    px(c, '#e0b080', 4, h - 24, SHOP_W - 8, 1);
    px(c, '#a06a42', 6, h - 20, SHOP_W - 12, 20);
    for (let x = 10; x < SHOP_W - 10; x += 14) px(c, '#8a5a3a', x, h - 17, 10, 14);
    // 一盤盤彎月餅乾
    for (const tx of [12, 40, 66]) {
      px(c, '#d9d4cc', tx, h - 26, 18, 2);
      for (let k = 0; k < 3; k += 1) {
        const x = tx + 3 + k * 5;
        disc(c, '#f0c060', x, h - 29, 2);
        disc(c, '#d9d4cc', x + 1, h - 30, 1);
      }
    }
    // 玻璃罐
    px(c, 'rgba(220,240,255,0.7)', SHOP_W - 20, h - 34, 9, 10);
    px(c, '#f0c060', SHOP_W - 19, h - 29, 7, 4);
    px(c, '#8a5a3a', SHOP_W - 21, h - 36, 11, 2);
    // 頂上的彎月招牌
    disc(c, '#f3d98a', 18, 8, 8);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    disc(c, '#000', 22, 5, 7);
    c.restore();
    px(c, '#fff0b0', 12, 6, 1, 2);
    nameBoard(c, SHOP_W / 2 + 6, 4, 42, '月亮餅乾');
  });
}

// 冒泡魔藥鋪：歪歪的尖屋頂、深藍綠木牆、一排排發光的瓶子、門口冒泡的大鍋
function potionBack(): HTMLCanvasElement {
  const h = SHOP_H.potion;
  return cached('mg-shop-potion-b', SHOP_W, h, (c) => {
    const rand = seeded(6262);
    px(c, '#3e5a66', 20, 34, SHOP_W - 24, h - 34);
    for (let x = 20; x < SHOP_W - 4; x += 5) px(c, '#344e5a', x, 34, 1, h - 34);
    // 歪掉的尖屋頂
    c.fillStyle = '#3a2f5a';
    c.beginPath();
    c.moveTo(14, 38);
    c.lineTo(46, 10);
    c.quadraticCurveTo(58, 2, 70, 0);
    c.quadraticCurveTo(64, 8, 66, 12);
    c.lineTo(SHOP_W, 38);
    c.closePath();
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(14, 38);
    c.lineTo(46, 10);
    c.quadraticCurveTo(58, 2, 70, 0);
    c.quadraticCurveTo(64, 8, 66, 12);
    c.lineTo(SHOP_W, 38);
    c.closePath();
    c.clip();
    for (let y = 14; y < 38; y += 5) px(c, '#524480', 0, y, SHOP_W, 1);
    px(c, 'rgba(255,230,255,0.12)', 0, 0, 50, 40);
    c.restore();
    px(c, '#e8c25a', 14, 37, SHOP_W - 14, 2);
    disc(c, '#9ff0a0', 70, 1, 2);
    // 架子上發光的瓶子
    px(c, '#1e2a30', 30, 48, 60, 30);
    const COLS = ['#7aff9a', '#c08aff', '#ff8ab0', '#7ad0ff', '#ffd36a'];
    for (const y of [57, 67, 77]) {
      px(c, '#6e4630', 30, y, 60, 2);
      for (let x = 33; x < 86; x += 6 + Math.floor(rand() * 2)) {
        const col = pick(COLS, Math.floor(rand() * COLS.length), '#7aff9a');
        const tall = rand() < 0.4;
        if (tall) {
          px(c, col, x, y - 7, 3, 7);
          px(c, '#e8e0d0', x + 1, y - 9, 1, 2);
        } else {
          disc(c, col, x + 1, y - 3, 2);
          px(c, '#e8e0d0', x + 1, y - 7, 1, 2);
        }
        px(c, 'rgba(255,255,255,0.6)', x, y - 5, 1, 1);
      }
    }
  });
}
function potionFront(): HTMLCanvasElement {
  const h = SHOP_H.potion;
  return cached('mg-shop-potion-f', SHOP_W, h, (c) => {
    // 吧台
    px(c, '#4a3a2a', 28, h - 16, 64, 4);
    px(c, '#6a5040', 28, h - 16, 64, 1);
    px(c, '#3a2c20', 30, h - 12, 60, 12);
    for (let x = 34; x < 88; x += 12) px(c, '#2e2218', x, h - 10, 8, 8);
    for (const [x, col] of [[38, '#7aff9a'], [62, '#ff8ab0'], [80, '#c08aff']] as const) {
      disc(c, col, x, h - 19, 3);
      px(c, '#e8e0d0', x, h - 24, 1, 2);
      px(c, 'rgba(255,255,255,0.7)', x - 1, h - 21, 1, 1);
    }
    nameBoard(c, 60, 38, 42, '冒泡魔藥');
    // 鍋：三顆石頭架著的大黑鍋
    const kx = 14;
    const ky = h - 6;
    px(c, '#6e6688', kx - 12, ky - 2, 6, 6);
    px(c, '#8f86a6', kx + 6, ky - 2, 6, 6);
    ell(c, kx, ky - 10, 13, 10, '#1f1f2a');
    ell(c, kx - 3, ky - 13, 5, 4, '#34344a');
    ell(c, kx, ky - 19, 12, 3.5, '#2a2a3a');
  });
}
function drawShop(c: CanvasRenderingContext2D, k: ShopKey, d: DrawCtx): void {
  const sx = MG.shops[k] * T;
  const x0 = sx - SHOP_W / 2;
  const by = MG.shopLine * T;
  const s = d.seconds;
  px(c, 'rgba(0,0,0,0.22)', x0 + 4, by - 1, SHOP_W - 8, 3);
  const back = k === 'cocoa' ? cocoaBack() : k === 'cookie' ? cookieBack() : potionBack();
  const front = k === 'cocoa' ? cocoaFront() : k === 'cookie' ? cookieFront() : potionFront();
  blit(c, back, x0, by);
  // 老闆（站在吧台後面）
  const keeper = getAvatarFrame(KEEPERS[k], 'down', 'idle');
  const kx = k === 'cocoa' ? x0 + 40 : k === 'cookie' ? x0 + 66 : x0 + 60;
  const ky = k === 'cocoa' ? by - SHOP_H.cocoa + 72 + 4 : k === 'cookie' ? by - 26 : by - 20;
  c.drawImage(keeper, Math.round(kx - keeper.width / 2), Math.round(ky - keeper.height + 6));
  blit(c, front, x0, by);
  if (k === 'cocoa') {
    // 煙囪冒出星星
    for (let j = 0; j < 4; j += 1) {
      const t = (s * 0.35 + j / 4) % 1;
      const x = x0 + 75 + Math.sin(t * 6 + j) * 4;
      const y = by - SHOP_H.cocoa - t * 26;
      px(c, `rgba(255,236,170,${(0.9 * (1 - t)).toFixed(2)})`, Math.round(x), Math.round(y), 1, 1);
      if (j % 2 === 0) {
        px(c, `rgba(255,236,170,${(0.6 * (1 - t)).toFixed(2)})`, Math.round(x) - 1, Math.round(y), 3, 1);
        px(c, `rgba(255,236,170,${(0.6 * (1 - t)).toFixed(2)})`, Math.round(x), Math.round(y) - 1, 1, 3);
      }
    }
    // 杯子冒的熱氣
    for (const cx of [21, 37, 53]) {
      const t = (s * 0.6 + cx * 0.07) % 1;
      px(c, `rgba(255,255,255,${(0.6 * (1 - t)).toFixed(2)})`, Math.round(x0 + cx + Math.sin(s * 2 + cx) * 1.5), Math.round(by - SHOP_H.cocoa + 62 - t * 8), 2, 2);
    }
  } else if (k === 'cookie') {
    // 窯火會閃
    const fl = 0.3 + 0.3 * Math.sin(s * 7) + 0.2 * Math.sin(s * 13);
    glow(c, x0 + 29, by - 28, 12, '255, 170, 80', fl);
    for (let j = 0; j < 3; j += 1) {
      const t = (s * 0.4 + j / 3) % 1;
      px(c, `rgba(230,230,240,${(0.5 * (1 - t)).toFixed(2)})`, Math.round(x0 + 29 + Math.sin(t * 5 + j) * 3), Math.round(by - 68 - t * 18), 3, 2);
    }
  } else {
    // 大鍋冒泡（綠色、會變紫）
    const kx2 = x0 + 14;
    const ky2 = by - 25;
    const liquid = Math.sin(s * 0.5) > 0 ? '#5fe08a' : '#a87aff';
    ell(c, kx2, ky2, 10, 2.5, liquid);
    for (let j = 0; j < 6; j += 1) {
      const t = (s * 0.7 + j / 6) % 1;
      const bx = kx2 - 7 + ((j * 5) % 14) + Math.sin(s * 3 + j) * 1;
      const byy = ky2 - t * 22;
      const r = t < 0.15 ? 1 : 2;
      c.strokeStyle = `rgba(200,255,210,${(0.85 * (1 - t)).toFixed(2)})`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(bx, byy, r, 0, Math.PI * 2);
      c.stroke();
    }
    // 鍋下的火
    const fl = Math.sin(s * 10) > 0 ? 1 : 0;
    px(c, '#ff9a3c', kx2 - 4, by - 5 - fl, 8, 3 + fl);
    px(c, '#ffd36a', kx2 - 2, by - 4, 4, 2);
    // 瓶子的光會呼吸
    glow(c, x0 + 60, by - 34, 26, '170, 255, 200', 0.12 + 0.08 * Math.sin(s * 1.5));
  }
}

// ── 傳送陣：地上的魔法陣（外圈的符文慢慢轉、裡面的六芒星反方向轉）、四根水晶石柱、往上飄的光 ──
function drawPortalCircle(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = MG.portal.x * T;
  const cy = MG.portal.y * T;
  const s = d.seconds;
  const pulse = 0.5 + 0.5 * Math.sin(s * 1.6);
  c.save();
  c.translate(cx, cy);
  c.scale(1, 0.56);
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 36);
  g.addColorStop(0, `rgba(170,240,255,${(0.45 + pulse * 0.2).toFixed(2)})`);
  g.addColorStop(1, 'rgba(170,240,255,0)');
  c.fillStyle = g;
  c.fillRect(-36, -36, 72, 72);
  c.strokeStyle = `rgba(160,235,255,${(0.75 + pulse * 0.25).toFixed(2)})`;
  c.lineWidth = 1.5;
  for (const r of [34, 29]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  // 外圈的符文（小記號）
  c.fillStyle = '#e0f8ff';
  for (let k = 0; k < 16; k += 1) {
    const a = s * 0.25 + (k / 16) * Math.PI * 2;
    const x = Math.cos(a) * 31.5;
    const y = Math.sin(a) * 31.5;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillRect(-1.5, -0.6, k % 2 ? 3 : 1.2, 1.2);
    c.fillRect(-0.5, -1.6, 1, k % 3 ? 3.2 : 1.2);
    c.restore();
  }
  // 六芒星（反方向轉）
  c.strokeStyle = `rgba(200,170,255,${(0.8 + pulse * 0.2).toFixed(2)})`;
  c.lineWidth = 1.5;
  for (let tri = 0; tri < 2; tri += 1) {
    c.beginPath();
    for (let k = 0; k <= 3; k += 1) {
      const a = -s * 0.35 + tri * Math.PI + (k / 3) * Math.PI * 2;
      const x = Math.cos(a) * 26;
      const y = Math.sin(a) * 26;
      if (k) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, 12, 0, Math.PI * 2);
  c.stroke();
  // 中間的星
  star(c, 0, 0, 7 + pulse * 2, 2.5, '#e8fbff', s * 0.5, 4);
  c.restore();
}
function drawPortalMotes(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = MG.portal.x * T;
  const cy = MG.portal.y * T;
  for (let i = 0; i < 12; i += 1) {
    const t = (d.seconds * 0.35 + i / 12) % 1;
    const a = i * 2.39;
    const x = cx + Math.cos(a) * (8 + (i % 4) * 7);
    const y = cy + Math.sin(a) * (4 + (i % 4) * 3.5) - t * 46;
    px(c, i % 3 ? `rgba(190,240,255,${(0.9 * (1 - t)).toFixed(2)})` : `rgba(220,190,255,${(0.9 * (1 - t)).toFixed(2)})`, Math.round(x), Math.round(y), 1, 2);
  }
}
const PORTAL_STONES: [number, number][] = [
  [MG.portal.x - 2.9, MG.portal.y - 1.0],
  [MG.portal.x + 2.9, MG.portal.y - 1.0],
  [MG.portal.x - 2.6, MG.portal.y + 1.3],
  [MG.portal.x + 2.6, MG.portal.y + 1.3],
];
function drawPortalStone(c: CanvasRenderingContext2D, x: number, y: number, i: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 4, by - 1, 9, 3);
  px(c, '#8f86a6', cx - 3, by - 16, 7, 16);
  px(c, '#bab2cc', cx - 3, by - 16, 2, 16);
  px(c, '#6e6688', cx + 3, by - 16, 1, 16);
  px(c, '#a89ec0', cx - 4, by - 18, 9, 3);
  px(c, d.night ? '#bff6ff' : '#8fd8ee', cx, by - 12, 1, 6);
  const bob = Math.sin(d.seconds * 1.5 + i) * 2;
  crystal(c, cx + 0.5, by - 22 + bob, 9, 5, '#9fe6ff', '#e8fbff');
}

// ── 星空露台：看月亮的長椅（人背對畫面坐，椅背畫在人前面）、平台上的燈 ──
function moonBenchSeat(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(MOON_BENCH_Y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(0,0,0,0.25)', cx - half - 1, by - 1, half * 2 + 2, 3);
  px(c, '#9a6a44', cx - half, by - 6, half * 2, 4);
  px(c, '#d8a874', cx - half, by - 6, half * 2, 1);
}
function moonBenchBack(c: CanvasRenderingContext2D, i: number): void {
  const k = Math.floor((i - 4) / 2);
  const bx = MOON_BENCHES[k] ?? 43;
  const cx = Math.round(bx * T);
  const by = Math.round(MOON_BENCH_Y * T);
  const half = Math.round(1.35 * T);
  // 一張椅子兩個人，各畫自己那一半的椅背（不然後坐的人會蓋到前一個人的椅背）
  const left = i % 2 === 0 ? cx - half : cx;
  const w = half;
  for (let x = left + 2; x < left + w - 1; x += 4) px(c, '#8a5a3a', x, by - 7, 2, 5);
  px(c, '#b07a4c', left, by - 9, w, 3);
  px(c, '#e0b07c', left, by - 9, w, 1);
  px(c, '#b07a4c', left, by - 3, w, 2);
  px(c, '#d8a874', left, by - 3, w, 1);
  const post = i % 2 === 0 ? cx - half : cx + half - 3;
  px(c, '#2e2a40', post, by - 10, 3, 11);
  disc(c, '#e8c25a', post + 1, by - 11, 1);
}
// 雲海小島的長椅（面向下，椅背在後面）
function drawIsletBench(c: CanvasRenderingContext2D): void {
  const cx = Math.round(ISLET_BENCH.x * T);
  const by = Math.round(ISLET_BENCH.y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 2);
  px(c, '#2e2a40', cx - half + 1, by - 15, 2, 16);
  px(c, '#2e2a40', cx + half - 3, by - 15, 2, 16);
  disc(c, '#e8c25a', cx - half + 2, by - 16, 1);
  disc(c, '#e8c25a', cx + half - 2, by - 16, 1);
  px(c, '#7a4e32', cx - half, by - 13, half * 2, 3);
  px(c, '#a8703f', cx - half, by - 13, half * 2, 1);
  px(c, '#7a4e32', cx - half, by - 9, half * 2, 2);
  px(c, '#8a5a3a', cx - half, by - 4, half * 2, 3);
  px(c, '#b5804a', cx - half, by - 4, half * 2, 1);
}

// 水晶路燈：鐵柱＋籠子裡一顆發光的水晶
function drawCrystalLamp(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by - 1, 7, 2);
  px(c, '#2e2a40', cx - 1, by - 26, 3, 26);
  px(c, '#4a4466', cx - 1, by - 26, 1, 26);
  px(c, '#2e2a40', cx - 3, by - 2, 7, 2);
  px(c, '#2e2a40', cx - 4, by - 28, 9, 2);
  px(c, '#2e2a40', cx - 4, by - 38, 9, 2);
  px(c, '#2e2a40', cx - 4, by - 36, 1, 8);
  px(c, '#2e2a40', cx + 4, by - 36, 1, 8);
  const lit = d.night ? 1 : 0.6 + 0.2 * Math.sin(d.seconds * 1.4 + k);
  const col = k % 2 ? '#c9b4ff' : '#9fe6ff';
  crystal(c, cx + 0.5, by - 28, 8, 5, col, '#ffffff');
  glow(c, cx, by - 32, 10, k % 2 ? '200, 180, 255' : '170, 235, 255', 0.35 * lit);
  disc(c, '#e8c25a', cx, by - 40, 1);
}

// 地上的水晶叢、發光的花叢
function drawCrystalCluster(c: CanvasRenderingContext2D, x: number, y: number, pink: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx, by, 8, 2.5, 'rgba(0,0,0,0.2)');
  const [a, b] = pink ? ['#f39ad0', '#ffd6ef'] : ['#7fe0f0', '#d8fbff'];
  const [a2, b2] = pink ? ['#d77ab8', '#ffc0e6'] : ['#5cc4dc', '#b8f3ff'];
  crystal(c, cx - 4, by, 9, 4, a2, b2, -2);
  crystal(c, cx + 4, by, 8, 4, a2, b2, 2);
  crystal(c, cx, by, 14, 5, a, b, 0);
}
function drawGlowBush(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx, by, 11, 3, 'rgba(0,0,0,0.2)');
  ell(c, cx, by - 6, 11, 7, '#2e6a60');
  ell(c, cx - 3, by - 8, 7, 5, '#3f8a7a');
  ell(c, cx + 4, by - 9, 5, 4, '#4c9c88');
  for (let j = 0; j < 5; j += 1) {
    const tw = 0.6 + 0.4 * Math.sin(d.seconds * 1.8 + j + k);
    const col = k % 2 ? `rgba(255,190,240,${tw.toFixed(2)})` : `rgba(190,240,255,${tw.toFixed(2)})`;
    px(c, col, cx - 8 + ((j * 7 + k * 3) % 16), by - 11 + ((j * 5) % 8), 2, 2);
  }
}

// 指路牌
function drawSignpost(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 4, by - 1, 9, 2);
  px(c, '#5a3624', cx - 1, by - 34, 3, 34);
  const arm = (yy: number, dir: 1 | -1, s: string) => {
    const x0 = dir > 0 ? cx + 1 : cx - 31;
    px(c, '#8a5a3a', x0, yy, 30, 8);
    px(c, '#a8703f', x0, yy, 30, 1);
    c.fillStyle = '#8a5a3a';
    c.beginPath();
    if (dir > 0) {
      c.moveTo(x0 + 30, yy);
      c.lineTo(x0 + 34, yy + 4);
      c.lineTo(x0 + 30, yy + 8);
    } else {
      c.moveTo(x0, yy);
      c.lineTo(x0 - 4, yy + 4);
      c.lineTo(x0, yy + 8);
    }
    c.fill();
    text(c, s, x0 + 15, yy + 4.5, '#fbf2dc', `900 5px ${FONT_TC}`);
  };
  arm(by - 33, -1, '傳送陣');
  arm(by - 24, 1, '星象儀');
  arm(by - 15, 1, '雲海小島');
  disc(c, '#e8c25a', cx, by - 35, 2);
}

// 浮在空中的燈籠（會上下飄）
const LANTERNS: [number, number][] = [
  [1.3, 16],
  [1.2, 29],
  [54.8, 19],
  [54.9, 33],
  [5, 38.6],
  [15, 40.4],
  [25.5, 39.2],
  [36, 41.2],
  [41.4, 38.8],
  [16, 9.2],
  [38.5, 9.6],
  [12.6, 12.2],
  [37, 13.8],
];
function drawLanterns(c: CanvasRenderingContext2D, d: DrawCtx): void {
  LANTERNS.forEach(([x, y], i) => {
    const cx = Math.round(x * T + Math.sin(d.seconds * 0.3 + i * 2) * 2);
    const cy = Math.round(y * T + Math.sin(d.seconds * 0.8 + i * 1.3) * 3);
    if (d.night) glow(c, cx, cy, 12, '255, 190, 110', 0.4);
    px(c, '#c8642a', cx - 3, cy - 5, 7, 1);
    px(c, d.night ? '#ffcf7a' : '#ffb86a', cx - 4, cy - 4, 9, 8);
    px(c, d.night ? '#ffe9b0' : '#ffd29a', cx - 2, cy - 4, 3, 8);
    px(c, '#c8642a', cx - 4, cy - 1, 9, 1);
    px(c, '#c8642a', cx - 3, cy + 4, 7, 1);
    px(c, '#ffe08a', cx - 1, cy + 5, 3, 1);
  });
}

// 南邊懸崖上流出來的瀑布（流進雲海）
const FALLS = [12.5, 38.6];
function drawFalls(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const fx of FALLS) {
    const x = Math.round(fx * T);
    const y0 = MG.rimS * T + 4;
    const len = 34;
    px(c, 'rgba(190,230,255,0.75)', x - 3, y0, 6, len);
    px(c, 'rgba(240,250,255,0.85)', x - 1, y0, 2, len);
    for (let k = 0; k < 5; k += 1) {
      const t = (d.seconds * 1.1 + k / 5) % 1;
      px(c, 'rgba(255,255,255,0.9)', x - 3 + ((k * 2) % 5), Math.round(y0 + t * len), 2, 3);
    }
    ell(c, x, y0 + len, 10, 3.5, 'rgba(255,255,255,0.65)');
    ell(c, x + Math.sin(d.seconds) * 2, y0 + len - 2, 6, 2, 'rgba(255,255,255,0.5)');
    // 從岩縫流出來的地方
    ell(c, x, y0, 5, 2, '#3a2f5c');
    px(c, 'rgba(220,245,255,0.9)', x - 3, y0, 6, 2);
  }
}

// 雲海上慢慢飄的雲（不蓋到島面、橋和小島上面）
function drawSeaClouds(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, MG.rimN * T, W, H - MG.rimN * T);
  c.roundRect(MG.rimW * T, MG.rimN * T, (MG.rimE - MG.rimW) * T, (MG.rimS - MG.rimN) * T, 22);
  c.rect(MG.bridge.x0 * T, MG.rimS * T - 4, (MG.bridge.x1 - MG.bridge.x0) * T, (MG.islet.y0 - MG.rimS) * T + 8);
  c.roundRect(MG.islet.x0 * T, MG.islet.y0 * T, (MG.islet.x1 - MG.islet.x0) * T, (MG.islet.y1 - MG.islet.y0) * T, 16);
  c.clip('evenodd');
  for (let k = 0; k < 9; k += 1) {
    const span = W + 200;
    const x = ((k * 173 + d.seconds * (3 + (k % 3) * 1.5)) % span) - 100;
    const y = k < 6 ? (38 + (k % 3) * 2) * T + (k % 2) * 6 : (14 + (k - 6) * 8) * T;
    const r = 16 + (k % 3) * 5;
    ell(c, x, y + 3, r * 1.4, r * 0.4, 'rgba(190,170,220,0.35)');
    ell(c, x, y, r * 1.4, r * 0.42, 'rgba(255,240,248,0.55)');
    ell(c, x - r * 0.4, y - r * 0.25, r * 0.7, r * 0.3, 'rgba(255,250,252,0.6)');
    ell(c, x + r * 0.5, y - r * 0.15, r * 0.5, r * 0.25, 'rgba(255,250,252,0.55)');
  }
  c.restore();
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = MAGIC_SEATS[i];
  if (!s) return;
  if (i < 4) drawReadChair(c, s.x, s.y);
  else if (i < 8) {
    if (i % 2 === 0) moonBenchSeat(c, MOON_BENCHES[(i - 4) / 2] ?? 43);
  } else if (i < 10) {
    if (i === 8) drawMossBench(c, TREE_BENCH.x, TREE_BENCH.y);
  } else if (i === 10) drawIsletBench(c);
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number): void {
  if (i >= 4 && i < 8) moonBenchBack(c, i);
}

const LAMPS: [number, number][] = [
  [3.8, 25.2],
  [16.4, 25.0],
  [39.6, 25.0],
  [52.2, 25.2],
  [20.3, 18.4],
  [35.7, 18.4],
  [13.2, 30.5],
  [41.8, 30.5],
  [25.6, 35.6],
  [30.4, 35.6],
  [44.6, 40.2],
  [40.2, 11.5],
  [52.8, 11.5],
];
const CLUSTERS: [number, number, boolean][] = [
  [3.6, 13.2, false],
  [15.2, 12.0, true],
  [19.2, 14.6, false],
  [37.4, 16.2, true],
  [51.8, 16.8, false],
  [4.0, 35.2, true],
  [21.8, 35.4, false],
  [34.6, 35.4, true],
  [52.2, 35.0, false],
  [52.4, 41.2, true],
];
const BUSHES: [number, number][] = [
  [13.2, 14.2],
  [18.0, 12.4],
  [38.4, 12.4],
  [36.2, 15.4],
  [3.6, 18.4],
  [41.2, 20.2],
  [52.0, 21.4],
  [4.2, 30.4],
  [42.8, 29.2],
  [51.8, 30.8],
  [45.2, 41.4],
  [17.0, 35.0],
  [39.0, 35.2],
];
const SIGNPOST = { x: 22.6, y: 33.8 };

const props: CityProp[] = [
  { y: -2, draw: (c, d) => drawSky(c, d) },
  { y: -1.9, draw: (c, d) => drawFarClouds(c, d) },
  { y: -1.8, draw: (c, d) => drawFarIsles(c, d) },
  { y: -1.5, draw: (c, d) => drawPortalCircle(c, d) },
  { y: MG.rimN + 0.5, draw: (c) => balustrade(c, MG.rimW + 0.9, MG.rimE - 0.9, MG.rimN + 0.5) },
  { y: MG.tower.line - 0.01, draw: (c, d) => drawOrbitBooks(c, d, false) },
  { y: MG.tower.line, draw: (c) => blit(c, towerSprite(), MG.tower.x0 * T, MG.tower.line * T) },
  { y: MG.tower.line + 0.01, draw: (c, d) => drawTowerCrystal(c, d) },
  { y: MG.tower.line + 0.02, draw: (c, d) => drawOrbitBooks(c, d, true) },
  ...READ_TABLES.map((x, k): CityProp => ({ y: READ_TABLE_Y, draw: (c, d) => drawReadTable(c, x, d, k) })),
  { y: READ_TABLE_Y + 0.01, draw: (c, d) => drawTableBooks(c, d) },
  { y: MG.tree.line, draw: (c, d) => drawTree(c, d) },
  { y: -1.4, draw: (c, d) => drawPondLife(c, d) },
  { y: MG.bookStack.line, draw: (c, d) => drawBookStack(c, d) },
  { y: MG.tree.line + 0.01, draw: (c, d) => drawFireflies(c, d, MG.tree.x, MG.tree.line - 2.5, 10, 46) },
  { y: MG.tent.line, draw: (c, d) => drawTent(c, d) },
  { y: MG.orrery.line, draw: (c, d) => drawOrrery(c, d) },
  ...(['cocoa', 'cookie', 'potion'] as const).map((k): CityProp => ({ y: MG.shopLine, draw: (c, d) => drawShop(c, k, d) })),
  { y: MG.portal.y + 0.5, draw: (c, d) => drawPortalMotes(c, d) },
  ...PORTAL_STONES.map(([x, y], i): CityProp => ({ y, draw: (c, d) => drawPortalStone(c, x, y, i, d) })),
  ...LAMPS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawCrystalLamp(c, x, y, d, k) })),
  ...CLUSTERS.map(([x, y, p]): CityProp => ({ y, draw: (c) => drawCrystalCluster(c, x, y, p) })),
  ...BUSHES.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawGlowBush(c, x, y, d, k) })),
  { y: SIGNPOST.y, draw: (c) => drawSignpost(c, SIGNPOST.x, SIGNPOST.y) },
  { y: MG.rimS - 0.2, draw: (c) => balustrade(c, MG.rimW + 0.9, MG.bridge.x0, MG.rimS - 0.2) },
  { y: MG.rimS - 0.2, draw: (c) => balustrade(c, MG.bridge.x1, MG.rimE - 0.9, MG.rimS - 0.2) },
  { y: MG.rimS + 0.1, draw: (c, d) => drawFalls(c, d) },
  { y: MG.rimS + 0.15, draw: (c, d) => drawSeaClouds(c, d) },
  { y: MG.H + 1, draw: (c, d) => drawLanterns(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const wk = MG.walk;
const solid: Rect[] = [
  // 塔後面（看不到人）和塔本身
  r(MG.tower.x0 - 0.4, MG.rimN, MG.tower.x1 + 0.4, MG.tower.line - 0.05),
  ...READ_TABLES.map((x) => r(x - 1.35, READ_TABLE_Y - 0.45, x + 1.35, READ_TABLE_Y)),
  r(MG.tree.x - 0.8, MG.tree.line - 0.6, MG.tree.x + 0.8, MG.tree.line - 0.05),
  r(TREE_BENCH.x - 1.25, TREE_BENCH.y - 0.35, TREE_BENCH.x + 1.25, TREE_BENCH.y),
  r(MG.tent.x - 2.8, MG.tent.line - 1.4, MG.tent.x + 2.8, MG.tent.line - 0.05),
  r(MG.bookStack.x - 1.7, MG.bookStack.line - 0.6, MG.bookStack.x + 1.7, MG.bookStack.line - 0.05),
  r(MG.orrery.x - 1.1, MG.orrery.line - 0.7, MG.orrery.x + 1.1, MG.orrery.line - 0.05),
  ...(['cocoa', 'cookie', 'potion'] as const).map((k) => r(MG.shops[k] - 2.8, MG.shopLine - 1.5, MG.shops[k] + 2.8, MG.shopLine - 0.05)),
  ...PORTAL_STONES.map(([x, y]) => r(x - 0.3, y - 0.35, x + 0.3, y + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.2, y - 0.25, x + 0.2, y + 0.05)),
  ...CLUSTERS.map(([x, y]) => r(x - 0.45, y - 0.3, x + 0.45, y + 0.05)),
  ...BUSHES.map(([x, y]) => r(x - 0.6, y - 0.35, x + 0.6, y + 0.05)),
  r(SIGNPOST.x - 0.2, SIGNPOST.y - 0.25, SIGNPOST.x + 0.2, SIGNPOST.y + 0.05),
  r(ISLET_BENCH.x - 1.35, ISLET_BENCH.y - 0.35, ISLET_BENCH.x + 1.35, ISLET_BENCH.y),
  ...MOON_BENCHES.map((x) => r(x - 1.35, MOON_BENCH_Y - 0.3, x + 1.35, MOON_BENCH_Y + 0.05)),
];
// 島外面是雲海：只能走在島面、吊橋、雲海小島上
const blocked = (x: number, y: number): boolean => {
  const p = MG.pond;
  if (((x - p.x) / (p.rx + 0.2)) ** 2 + ((y - p.y) / (p.ry + 0.3)) ** 2 < 1) return true;
  const onTop = x >= wk.x0 && x <= wk.x1 && y >= wk.y0 && y <= wk.y1;
  const onBridge = x >= MG.bridge.x0 + 0.3 && x <= MG.bridge.x1 - 0.3 && y >= wk.y1 - 0.2 && y <= MG.islet.y0 + 0.6;
  const onIslet = x >= MG.islet.x0 + 0.7 && x <= MG.islet.x1 - 0.7 && y >= MG.islet.y0 + 0.3 && y <= MG.islet.y1 - 0.4;
  return !(onTop || onBridge || onIslet);
};

const warm = 'rgba(255, 200, 130, 0.45)';
const lights: CityDef['lights'] = [
  { x: 47 * T, y: 3.6 * T, r: 80, color: 'rgba(255, 240, 210, 0.35)' },
  { x: MG.tower.x * T, y: MG.tower.line * T - TOWER_H - 4, r: 60, color: 'rgba(190, 230, 255, 0.6)' },
  { x: MG.tower.x * T, y: MG.tower.line * T - 24, r: 56, color: warm },
  { x: MG.tower.x * T, y: MG.tower.line * T - 75, r: 80, color: 'rgba(255, 200, 140, 0.35)' },
  { x: MG.tower.x * T, y: MG.tower.line * T - 130, r: 80, color: 'rgba(255, 200, 140, 0.35)' },
  { x: MG.tower.x * T, y: MG.tower.line * T - 175, r: 60, color: 'rgba(255, 210, 150, 0.3)' },
  { x: MG.tower.x * T, y: MG.tower.line * T - 200, r: 40, color: 'rgba(255, 220, 160, 0.3)' },
  { x: MG.tower.x0 * T + 16, y: MG.tower.line * T - 80, r: 30, color: 'rgba(255, 200, 140, 0.3)' },
  { x: MG.tower.x1 * T - 16, y: MG.tower.line * T - 80, r: 30, color: 'rgba(255, 200, 140, 0.3)' },
  { x: MG.pond.x * T, y: MG.pond.y * T, r: 50, color: 'rgba(150, 170, 255, 0.25)' },
  { x: MG.bookStack.x * T, y: MG.bookStack.line * T - 40, r: 22, color: 'rgba(255, 230, 180, 0.25)' },
  ...READ_TABLES.map((x) => ({ x: x * T, y: READ_TABLE_Y * T - 22, r: 30, color: 'rgba(255, 200, 120, 0.5)' })),
  { x: MG.tree.x * T, y: MG.tree.line * T - 70, r: 72, color: 'rgba(160, 240, 255, 0.35)' },
  { x: MG.tent.x * T, y: MG.tent.line * T - 27, r: 44, color: 'rgba(200, 160, 255, 0.55)' },
  { x: MG.portal.x * T, y: MG.portal.y * T, r: 60, color: 'rgba(150, 225, 255, 0.5)' },
  { x: MG.orrery.x * T, y: MG.orrery.line * T - 48, r: 48, color: 'rgba(255, 210, 120, 0.5)' },
  { x: MG.orrery.x * T, y: MG.orrery.cy * T, r: 76, color: 'rgba(150, 170, 255, 0.18)' },
  { x: MG.shops.cocoa * T - 8, y: MG.shopLine * T - 24, r: 52, color: warm },
  { x: MG.shops.cookie * T - 18, y: MG.shopLine * T - 28, r: 44, color: 'rgba(255, 170, 90, 0.5)' },
  { x: MG.shops.potion * T + 12, y: MG.shopLine * T - 34, r: 46, color: 'rgba(170, 255, 200, 0.35)' },
  { x: MG.shops.potion * T - 34, y: MG.shopLine * T - 26, r: 26, color: 'rgba(140, 255, 160, 0.45)' },
  ...LAMPS.map(([x, y], k) => ({ x: x * T, y: y * T - 32, r: 30, color: k % 2 ? 'rgba(200, 180, 255, 0.45)' : 'rgba(170, 235, 255, 0.45)' })),
  ...LANTERNS.map(([x, y]) => ({ x: x * T, y: y * T, r: 18, color: 'rgba(255, 190, 110, 0.45)' })),
  ...FALLS.map((x) => ({ x: x * T, y: MG.rimS * T + 20, r: 24, color: 'rgba(200, 230, 255, 0.25)' })),
];

const stationX = MG.portal.x;

export const MAGIC: CityDef = {
  id: 'magic',
  W: MG.W,
  H: MG.H,
  title: { 'zh-TW': '魔法世界 · 浮空書院', 'en-US': 'Magic World · The Floating Academy' },
  stop: { 'zh-TW': '浮空書院', 'en-US': 'Floating Academy' },
  emoji: '🔮',
  station: {
    x: stationX,
    y: MG.portal.y,
    name: { 'zh-TW': '傳送陣', 'en-US': 'Portal Circle' },
    arrive: { x: stationX + 3.9, y: MG.portal.y },
  },
  background: '#cfb0dc',
  soundscape: 'zoo',
  nightTint: '#6c69a8',
  paintGround: paintMagicGround,
  props,
  solid,
  blocked,
  seats: MAGIC_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i) => drawSeatFront(c, i),
  shops: MAGIC_SHOPS,
  view3d: [
    {
      id: 'magic',
      emoji: '📖',
      at: { x: 28, y: 19.4 },
      title: { 'zh-TW': '浮空書院 · 立體實景', 'en-US': 'The Floating Academy in 3D' },
      text: { 'zh-TW': '從傳送陣走進看不到頂的大書塔，坐在長桌前讀書，或到星空露台看月亮。', 'en-US': 'Walk from the portal into a book tower with no visible top, then read at a long table or watch the moon from the terrace.' },
    },
  ],
  fortune: {
    at: r(MG.tent.x - 1.8, MG.tent.line, MG.tent.x + 1.8, MG.tent.line + 1.3),
    label: { x: MG.tent.x, y: MG.tent.line - 5.4 },
    title: { 'zh-TW': '水晶占卜亭', 'en-US': 'Crystal Ball Booth' },
    hint: { 'zh-TW': '把手放在水晶球上，想一件今天想完成的事。', 'en-US': 'Rest your hand on the crystal ball and think of one thing you want to finish today.' },
    draw: { 'zh-TW': '看水晶球', 'en-US': 'Gaze into the ball' },
    again: { 'zh-TW': '再看一次', 'en-US': 'Ask again' },
    fortunes: [
      { rank: { 'zh-TW': '星辰大吉', 'en-US': 'Great Star Blessing' }, text: { 'zh-TW': '水晶球裡亮起一整片星空：今天翻開的每一頁，都會乖乖記進腦袋裡。', 'en-US': 'The ball fills with stars: every page you open today will stay with you.' } },
      { rank: { 'zh-TW': '極光大吉', 'en-US': 'Aurora Blessing' }, text: { 'zh-TW': '極光為你亮了！今天不管是考試還是作業，都會比想像中順利。', 'en-US': 'The aurora glows for you! Today’s exams and assignments will go smoother than you think.' } },
      { rank: { 'zh-TW': '滿月吉', 'en-US': 'Full Moon' }, text: { 'zh-TW': '月亮說：再專注一顆番茄鐘，你就會看見書塔頂端的光。', 'en-US': 'The moon says: one more pomodoro, and you’ll see the light atop the Book Tower.' } },
      { rank: { 'zh-TW': '新月吉', 'en-US': 'New Moon' }, text: { 'zh-TW': '新月是開始的魔法。那件一直拖著的事，今天先做五分鐘就好。', 'en-US': 'The new moon is a spell of beginnings — give that task you’ve been putting off just five minutes today.' } },
      { rank: { 'zh-TW': '書塔中吉', 'en-US': 'Book Tower Blessing' }, text: { 'zh-TW': '每讀完一本書，書塔就長高一層。慢慢來，塔是一層一層蓋起來的。', 'en-US': 'Every book you finish adds a floor to the tower. Take it slow — towers rise one floor at a time.' } },
      { rank: { 'zh-TW': '星象吉', 'en-US': 'Aligned Planets' }, text: { 'zh-TW': '星象儀說你的行星正在排成一直線：把桌面清乾淨，好運就會降落。', 'en-US': 'The orrery says your planets are lining up — clear your desk and good luck will land.' } },
      { rank: { 'zh-TW': '流星小吉', 'en-US': 'Shooting Star' }, text: { 'zh-TW': '分心就像流星，一下就過去了。看見它、讓它走，再回到書上。', 'en-US': 'Distractions are shooting stars: notice one, let it pass, and come back to the page.' } },
      { rank: { 'zh-TW': '晨星吉', 'en-US': 'Morning Star' }, text: { 'zh-TW': '早起的人會被星光記住。明天試試比平常早十分鐘開始。', 'en-US': 'Early risers are remembered by the morning star — try starting ten minutes earlier tomorrow.' } },
      { rank: { 'zh-TW': '雲海吉', 'en-US': 'Sea of Clouds' }, text: { 'zh-TW': '累了就去雲海邊坐坐。休息不是偷懶，是在幫魔力充電。', 'en-US': 'Tired? Sit by the sea of clouds. Resting isn’t slacking — it’s recharging your magic.' } },
      { rank: { 'zh-TW': '可可小吉', 'en-US': 'Cocoa Blessing' }, text: { 'zh-TW': '休息剛好是一杯熱可可的時間：喝完它，就開始下一段專注。', 'en-US': 'A break should last exactly one cup of cocoa — finish it, then start the next focus.' } },
      { rank: { 'zh-TW': '燈籠吉', 'en-US': 'Lantern Blessing' }, text: { 'zh-TW': '每完成一顆番茄鐘，天上就多一盞燈籠。抬頭看看，其中一盞是你的。', 'en-US': 'Every finished pomodoro lights a lantern in the sky. Look up — one of them is yours.' } },
    ],
  },
  infos: [
    { at: r(MG.tower.x0 + 1, 1, MG.tower.x1 - 1, MG.tower.line - 0.1), title: { 'zh-TW': '大書塔', 'en-US': 'The Book Tower' }, text: { 'zh-TW': '書院的心臟，外牆的書架一層一層往上疊。傳說每有一個人讀完一本書，塔就會悄悄長高一點。借走的書讀完了會自己飛回原位，所以塔邊總有幾本書在繞圈。', 'en-US': 'The heart of the academy, its walls stacked with shelf upon shelf. Legend says the tower grows a little whenever someone finishes a book. Borrowed books fly home on their own when you’re done — that’s why a few are always circling the tower.' } },
    { at: r(MG.orrery.x - 2.4, MG.orrery.line - 4.2, MG.orrery.x + 2.4, MG.orrery.line), title: { 'zh-TW': '星象儀', 'en-US': 'The Great Orrery' }, text: { 'zh-TW': '黃銅的星象儀每天午夜由月光校準一次，腳下的地磚畫著書院自己的星座。學徒們說，專心到忘了時間的時候，中間那顆太陽會亮一點。', 'en-US': 'The brass orrery is recalibrated by moonlight every midnight, standing on tiles inlaid with the academy’s own constellations. Apprentices say the little sun glows brighter when someone is so focused they forget the time.' } },
    { at: r(MG.portal.x - 2.4, MG.portal.y - 1.4, MG.portal.x + 2.4, MG.portal.y + 1.4), title: { 'zh-TW': '傳送陣', 'en-US': 'Portal Circle' }, text: { 'zh-TW': '地上慢慢轉的魔法陣，連著台北 F1 月台那面畫著彎月的磁磚牆。傳說只有專注的人才找得到它；站上去就能回家。', 'en-US': 'A slowly turning circle on the ground, linked to the moon-painted tile wall on the F1 platform in Taipei. They say only focused minds can find it — step on it to go home.' } },
    { at: r(MG.tree.x - 3, MG.rimN + 0.4, MG.tree.x + 3, MG.tree.line - 0.6), title: { 'zh-TW': '星光大樹', 'en-US': 'The Starlight Tree' }, text: { 'zh-TW': '白天把光存進葉子裡，天一暗就一片片亮起來。坐在樹下讀書的人，心會靜得像湖面一樣。', 'en-US': 'It stores light in its leaves by day and glows leaf by leaf after dark. Whoever reads beneath it finds their mind as still as a lake.' } },
    { at: r(43, 0.4, 51, 7), title: { 'zh-TW': '星空露台', 'en-US': 'Stargazing Terrace' }, text: { 'zh-TW': '書院最安靜的角落，正對著大月亮。讀累了就來這裡數星星、等流星——流星大約十幾秒就有一顆，記得許願。', 'en-US': 'The quietest corner of the academy, facing the great moon. Tired from studying? Come count stars and wait for a shooting star — one falls every dozen seconds or so. Make a wish.' } },
    { at: r(0, MG.rimS + 0.6, MG.islet.x0 - 0.5, MG.H), title: { 'zh-TW': '雲海與燈籠', 'en-US': 'The Sea of Clouds' }, text: { 'zh-TW': '書院浮在雲海上，遠方還有幾座小島，島邊的瀑布流進雲裡，沒有人知道水流到哪裡去。天上飄的燈籠，據說是大家完成的番茄鐘。', 'en-US': 'The academy floats on a sea of clouds, with smaller isles in the distance whose waterfalls pour into the mist — nobody knows where the water goes. The floating lanterns, they say, are everyone’s finished pomodoros.' } },
  ],
  labels: [
    { x: MG.tower.x, y: 19.8, text: { 'zh-TW': '📚 書塔閱覽區', 'en-US': '📚 Tower Reading Tables' }, color: '#fde68a' },
    { x: (MOON_BENCHES[0]! + MOON_BENCHES[1]!) / 2, y: MOON_BENCH_Y + 1.4, text: { 'zh-TW': '🌙 星空露台', 'en-US': '🌙 Stargazing Terrace' }, color: '#c4b5fd' },
    { x: TREE_BENCH.x, y: TREE_BENCH.y + 1.0, text: { 'zh-TW': '🌳 星光大樹', 'en-US': '🌳 Starlight Tree' }, color: '#a7f3d0' },
    { x: ISLET_BENCH.x, y: MG.islet.y1 + 0.7, text: { 'zh-TW': '☁️ 雲海小島', 'en-US': '☁️ Cloud Islet' }, color: '#bae6fd' },
  ],
  walkers: [
    { x0: 4, y0: 26.6, x1: 52, y1: 26.6, count: 4 },
    { x0: 20.5, y0: 24.3, x1: 35.5, y1: 24.3, count: 2 },
    { x0: 28, y0: 28.6, x1: 28, y1: 35.4, count: 1 },
    { x0: 14.5, y0: 32.1, x1: 40.5, y1: 32.1, count: 3 },
    { x0: 46.5, y0: 14.4, x1: 46.5, y1: 18.6, count: 1 },
    { x0: 40.5, y0: 13.4, x1: 52.5, y1: 13.4, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點書塔的長桌、星空露台、大樹下或雲海小島的椅子坐下專注 · 走到店前買星光可可、月亮餅乾、氣泡魔藥茶 · 水晶占卜亭看一則魔法預言 · 點地標聽書院的傳說 · 站上傳送陣回台北',
    'en-US': 'WASD / arrows to move · click a Book Tower table, a terrace bench, the seat under the tree or the cloud-islet bench to focus · walk up to the shops for starlight cocoa, moon cookies and fizzy potion tea · ask the crystal ball for a prophecy · click landmarks for academy legends · step on the Portal Circle to return to Taipei',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 店前買點心 · 水晶占卜 · 傳送陣回台北',
    'en-US': 'Tap a seat to focus · shops · crystal ball · Portal Circle home',
  },
};
