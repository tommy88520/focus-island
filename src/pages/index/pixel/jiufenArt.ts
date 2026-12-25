// 九份的美術：遠景（深澳灣、東北角的海、基隆嶼和燈塔、基隆山，晚上海上有漁火）、觀景台的石欄杆和石椅、
// 豎崎路的石階（一階一階的陰影、平台、一串串紅燈籠）、兩棟三層樓的木造茶樓（雲海茶樓、山城茶館：木陽台、格子窗、紅燈籠）、
// 礦工時代的石頭老屋（黑色油毛氈屋頂）、基山街的店面（芋圓、草仔粿、魚丸、茶行…有遮雨棚）、昇平戲院、汽車路上的公車站和公車。
// 最後組成 CityScene 用的 JIUFEN。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { DECK_BENCHES, DECK_BENCH_Y, JF, JIUFEN_SEATS, JIUFEN_SHOPS, PLATFORM_BENCHES, PLATFORM_BENCH_Y, STREET_SHOPS, TEA_TABLES, TEA_TABLE_Y, type JiufenShopKind } from './jiufen';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, cached, blit, road, drawBench, drawStoneBench } from './cityArt';
import { tiledRoof } from './kyotoArt';

const ROOF = '#34343a';
const ROOF_DARK = '#1f1f24';
const WOOD = '#6b3f26';
const WOOD_DARK = '#4a2a18';
const RAIL = '#8a2f1e';
const LIT = '#f4c66a';

// ── 地面（畫一次）──
function slabs(c: CanvasRenderingContext2D, r: Rect, base: string, joint: string, rand: () => number, size = 12): void {
  px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += size * 0.75, row += 1) {
    px(c, joint, r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
    let x = r.x0 * T + (row % 2) * (size / 2);
    while (x < r.x1 * T) {
      px(c, joint, Math.round(x), Math.round(y), 1, Math.round(size * 0.75));
      x += size * (0.7 + rand() * 0.7);
    }
  }
  const n = Math.floor((r.x1 - r.x0) * (r.y1 - r.y0) * 1.5);
  for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)', Math.floor(r.x0 * T + rand() * (r.x1 - r.x0) * T), Math.floor(r.y0 * T + rand() * (r.y1 - r.y0) * T), 2, 1);
}

// 石階：一階 7px，踏面淺、踢面深，兩邊是石頭的邊條；平台是平的大石板
function paintStairs(c: CanvasRenderingContext2D, y0: number, y1: number, rand: () => number): void {
  const x0 = JF.stairs.x0 * T;
  const w = (JF.stairs.x1 - JF.stairs.x0) * T;
  for (let y = y0 * T, k = 0; y < y1 * T; y += 7, k += 1) {
    const yy = Math.round(y);
    const onLanding = JF.landings.some((l) => y >= l * T && y < (l + 1.4) * T);
    if (onLanding) {
      px(c, '#b9b1a1', x0, yy, w, 7);
      continue;
    }
    // 越往南（越往上）稍微亮一點，看起來有高低
    const lift = Math.min(1, (y - y0 * T) / ((y1 - y0) * T));
    const top = lift < 0.5 ? '#b3ab9b' : '#bab2a3';
    px(c, top, x0, yy, w, 5);
    px(c, '#cfc8b9', x0, yy, w, 1);
    px(c, '#857e71', x0, yy + 5, w, 2);
    // 石塊的縫、磨亮的中間、青苔
    for (let x = x0 + ((k * 7) % 13); x < x0 + w; x += 14 + Math.floor(rand() * 8)) px(c, '#9d9586', x, yy + 1, 1, 4);
    px(c, 'rgba(255,255,255,0.08)', x0 + w / 2 - 14, yy + 1, 28, 3);
    if (rand() < 0.5) px(c, '#7f9a5a', x0 + (rand() < 0.5 ? 2 : w - 5), yy + 4, 3, 1);
  }
  // 平台：大石板
  for (const l of JF.landings) if (l >= y0 && l < y1) slabs(c, { x0: JF.stairs.x0, y0: l, x1: JF.stairs.x1, y1: l + 1.4 }, '#b9b1a1', '#a29a8a', rand, 14);
  // 兩邊的石頭邊條（扶牆）
  for (const x of [x0, x0 + w - 5]) {
    px(c, '#7a7468', x, y0 * T, 5, (y1 - y0) * T);
    for (let y = y0 * T; y < y1 * T; y += 7) px(c, '#625d53', x, Math.round(y) + 5, 5, 2);
    px(c, '#958e80', x + 1, y0 * T, 1, (y1 - y0) * T);
  }
}

export function paintJiufenGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1893);
  const W = JF.W * T;
  // 天空
  const sky = c.createLinearGradient(0, 0, 0, JF.horizon * T);
  sky.addColorStop(0, '#86bfe6');
  sky.addColorStop(1, '#e4f1f8');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, JF.horizon * T);
  // 遠方的雲
  for (const [x, y, w] of [[60, 18, 50], [230, 30, 70], [420, 14, 44], [560, 36, 60]] as const) {
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    c.ellipse(x, y, w / 2, 5, 0, 0, Math.PI * 2);
    c.ellipse(x + w * 0.2, y - 4, w / 4, 5, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 海（東北角的海、深澳灣）
  const sea = c.createLinearGradient(0, JF.horizon * T, 0, JF.rail * T);
  sea.addColorStop(0, '#5a9cc4');
  sea.addColorStop(1, '#2f6f99');
  c.fillStyle = sea;
  c.fillRect(0, JF.horizon * T, W, (JF.rail - JF.horizon) * T);
  px(c, 'rgba(255,255,255,0.5)', 0, JF.horizon * T, W, 1);
  for (let i = 0; i < 70; i += 1) px(c, 'rgba(255,255,255,0.22)', Math.floor(rand() * W), Math.floor(JF.horizon * T + 3 + rand() * (JF.rail - JF.horizon - 1.5) * T), 4 + Math.floor(rand() * 8), 1);
  // 西邊：深澳的岬角（綠色的山、山腳的小漁港）
  c.fillStyle = '#4f7a4a';
  c.beginPath();
  c.moveTo(0, 3.9 * T);
  c.quadraticCurveTo(3 * T, 3.6 * T, 6 * T, 5.4 * T);
  c.quadraticCurveTo(8 * T, 6.4 * T, 9.5 * T, 7.4 * T);
  c.lineTo(9.5 * T, JF.rail * T);
  c.lineTo(0, JF.rail * T);
  c.fill();
  c.fillStyle = '#5f8a54';
  c.beginPath();
  c.moveTo(0, 4.6 * T);
  c.quadraticCurveTo(2.5 * T, 4.5 * T, 4.5 * T, 5.6 * T);
  c.lineTo(4.5 * T, JF.rail * T);
  c.lineTo(0, JF.rail * T);
  c.fill();
  for (let i = 0; i < 9; i += 1) {
    const hx = 10 + i * 12 + Math.floor(rand() * 4);
    const hy = 6.8 * T + (i % 3) * 5;
    px(c, ['#e8e2d4', '#d6dde6', '#f0dccb'][i % 3] ?? '#e8e2d4', hx, hy, 8, 6);
    px(c, ['#8a3a2a', '#3a3d45', '#4a6a8a'][i % 3] ?? '#3a3d45', hx - 1, hy - 2, 10, 2);
  }
  // 浪打在岬角上
  for (let y = 5.6 * T; y < 7.6 * T; y += 4) px(c, 'rgba(255,255,255,0.55)', Math.round(6 * T + (y - 5.6 * T) * 1.1), Math.round(y), 3, 1);
  // 基隆嶼：海上一座圓錐形的小火山島、頂上白色燈塔
  const ix = 15.5 * T;
  const iy = 5.6 * T;
  c.fillStyle = '#4b6a48';
  c.beginPath();
  c.moveTo(ix - 52, iy);
  c.quadraticCurveTo(ix - 30, iy - 4, ix - 12, iy - 18);
  c.quadraticCurveTo(ix - 2, iy - 24, ix + 8, iy - 20);
  c.quadraticCurveTo(ix + 30, iy - 8, ix + 56, iy);
  c.fill();
  c.fillStyle = '#5c7d55';
  c.beginPath();
  c.moveTo(ix - 30, iy);
  c.quadraticCurveTo(ix - 10, iy - 16, ix + 4, iy - 18);
  c.quadraticCurveTo(ix + 14, iy - 6, ix + 20, iy);
  c.fill();
  px(c, '#8a8070', ix - 50, iy - 1, 104, 2);
  px(c, 'rgba(255,255,255,0.55)', ix - 54, iy + 1, 110, 1);
  px(c, '#f4f4f0', ix - 1, iy - 27, 3, 6);
  px(c, '#c8382a', ix - 1, iy - 28, 3, 1);
  // 東邊：基隆山（雞籠山）——海邊拔起的一座大山，側面像躺著的人，所以也叫「大肚美人山」
  c.fillStyle = '#4e7444';
  c.beginPath();
  c.moveTo(33 * T, JF.rail * T);
  c.quadraticCurveTo(36 * T, 7.4 * T, 38.5 * T, 5.2 * T);
  c.quadraticCurveTo(41 * T, 2.6 * T, 43.5 * T, 1.3 * T);
  c.quadraticCurveTo(45 * T, 0.6 * T, 46.5 * T, 1.1 * T);
  c.quadraticCurveTo(48 * T, 1.8 * T, 49 * T, 2.8 * T);
  c.quadraticCurveTo(50.5 * T, 2.4 * T, 52 * T, 3.4 * T);
  c.quadraticCurveTo(54 * T, 4.4 * T, W, 4.8 * T);
  c.lineTo(W, JF.rail * T);
  c.fill();
  // 山上的草坡、岩脊、步道
  for (let i = 0; i < 140; i += 1) {
    const x = 36 * T + rand() * 20 * T;
    const y = 2 * T + rand() * 7.5 * T;
    const edge = x < 43.5 * T ? 1.3 * T + (43.5 * T - x) * 0.55 : 1.2 * T + (x - 46 * T) * 0.3;
    if (y < edge + 4) continue;
    px(c, rand() < 0.5 ? '#5f8650' : '#a6a26a', Math.floor(x), Math.floor(y), 3 + Math.floor(rand() * 3), 2);
  }
  c.strokeStyle = 'rgba(70,60,45,0.5)';
  c.lineWidth = 1;
  for (const [ax, ay, bx, by] of [[44.5, 1.5, 41, 6], [46, 1.4, 49, 6.5], [43, 2.5, 38, 8.5]] as const) {
    c.beginPath();
    c.moveTo(ax * T, ay * T);
    c.quadraticCurveTo(((ax + bx) / 2 + 0.6) * T, ((ay + by) / 2) * T, bx * T, by * T);
    c.stroke();
  }
  c.strokeStyle = 'rgba(240,230,200,0.6)';
  c.beginPath();
  c.moveTo(39 * T, 8.6 * T);
  for (let k = 0; k < 6; k += 1) c.lineTo((39.6 + k * 0.8 + (k % 2) * 0.7) * T, (8 - k * 1.1) * T);
  c.stroke();
  // 觀景台下面的山坡：一層層九份的屋頂（看下去）
  const roofs = ['#3a3a40', '#2f3036', '#5a4a3a', '#8a3a2a', '#4a4f58'];
  for (let x = -6; x < W; x += 14 + Math.floor(rand() * 8)) {
    const y = 8.2 * T + rand() * 10;
    const w = 14 + Math.floor(rand() * 10);
    px(c, ['#cfc6b4', '#bdb5a6', '#d8cfbd'][Math.floor(rand() * 3)] ?? '#cfc6b4', x, y + 4, w, 10);
    px(c, roofs[Math.floor(rand() * roofs.length)] ?? '#3a3a40', x - 1, y, w + 2, 5);
    px(c, '#3a4a5a', x + 3, y + 7, 3, 3);
  }
  c.fillStyle = '#5a7a4a';
  for (let i = 0; i < 18; i += 1) {
    c.beginPath();
    c.arc(rand() * W, 9.3 * T + rand() * 6, 4 + rand() * 4, 0, Math.PI * 2);
    c.fill();
  }

  // 觀景台：大塊的花崗石板
  slabs(c, { x0: 0, y0: JF.rail, x1: JF.W, y1: JF.deckY1 }, '#c4bcab', '#ada594', rand, 16);
  // 西邊：礦工老屋前的小院子、雲海茶樓的木露台、露台下面的石巷
  slabs(c, { x0: 0, y0: JF.deckY1, x1: JF.stairs.x0, y1: JF.streetY0 }, '#a69e8f', '#90897b', rand, 12);
  // 露台：木板（比石巷高一階，南邊有一道擋土的石牆）
  const tr = JF.teahouse;
  px(c, '#9a6a42', tr.x0 * T, tr.line * T, (tr.x1 - tr.x0) * T, (JF.terraceY1 - tr.line) * T);
  for (let y = tr.line * T; y < JF.terraceY1 * T; y += 5) px(c, '#83582f', tr.x0 * T, Math.round(y), (tr.x1 - tr.x0) * T, 1);
  for (let y = tr.line * T, k = 0; y < JF.terraceY1 * T; y += 5, k += 1) for (let x = tr.x0 * T + (k % 3) * 11; x < tr.x1 * T; x += 34) px(c, '#83582f', Math.round(x), Math.round(y), 1, 5);
  px(c, '#6f6a5e', tr.x0 * T, JF.terraceY1 * T, (tr.x1 - tr.x0) * T, 4);
  for (let x = tr.x0 * T; x < tr.x1 * T; x += 9) px(c, '#5a554b', Math.round(x), JF.terraceY1 * T, 1, 4);
  px(c, 'rgba(0,0,0,0.18)', tr.x0 * T, JF.terraceY1 * T + 4, (tr.x1 - tr.x0) * T, 3);
  // 東邊：石階旁的小平台（比石巷高一點，石板比較大）
  slabs(c, { x0: JF.stairs.x1, y0: JF.deckY1, x1: JF.W, y1: JF.streetY0 }, '#aea695', '#978f80', rand, 14);
  px(c, '#6f6a5e', JF.stairs.x1 * T, 26.4 * T, (JF.W - JF.stairs.x1) * T, 3);
  px(c, 'rgba(0,0,0,0.15)', JF.stairs.x1 * T, 26.4 * T + 3, (JF.W - JF.stairs.x1) * T, 2);
  // 豎崎路的石階
  paintStairs(c, JF.deckY1, JF.streetY0, rand);
  // 基山街：窄窄的、濕濕的石板路，北邊店家的遮雨棚影子
  slabs(c, { x0: 0, y0: JF.streetY0, x1: JF.W, y1: JF.streetY1 }, '#8e897f', '#77726a', rand, 10);
  px(c, 'rgba(0,0,0,0.22)', 0, JF.streetY0 * T, W, 12);
  px(c, 'rgba(0,0,0,0.12)', 0, JF.streetY1 * T - 8, W, 8);
  for (let i = 0; i < 40; i += 1) px(c, 'rgba(200,215,230,0.18)', Math.floor(rand() * W), Math.floor((JF.streetY0 + 1 + rand() * 2.6) * T), 6 + Math.floor(rand() * 10), 1);
  // 豎崎路接著往南（過了基山街到輕便路）
  paintStairs(c, JF.streetY1, JF.southLine, rand);
  // 輕便路：以前運礦的輕便車道，現在是石板步道
  slabs(c, { x0: 0, y0: JF.southLine, x1: JF.W, y1: JF.roadY0 }, '#b2aa9b', '#9c9485', rand, 14);
  px(c, '#8a8478', 0, JF.roadY0 * T - 3, W, 3);
  // 汽車路
  road(c, { x0: 0, y0: JF.roadY0, x1: JF.W, y1: JF.H }, rand);
  px(c, '#e8e2c8', 0, JF.roadY0 * T + 2, W, 1);
  for (let x = 0; x < W; x += 24) px(c, '#e8c84a', x, Math.round(((JF.roadY0 + JF.H) / 2) * T), 12, 1);
  // 公車站的黃線格
  px(c, '#e8c84a', 46 * T, JF.roadY0 * T + 4, 8 * T, 1);
  text(c, '公車', 50 * T, JF.roadY0 * T + 11, 'rgba(232,200,74,0.9)', `900 7px ${FONT_TC}`);
}

// ── 遠景會動的：海上的浪光、漁船（晚上是漁火）──
const FISHING_BOATS: [number, number][] = [[4, 4.4], [9, 4.2], [22, 4.6], [27, 5.8], [31, 4.3], [24, 7.6], [12, 8.3], [19, 6.9], [29.5, 8.6], [6, 8.8]];
function drawSea(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let i = 0; i < 26; i += 1) {
    const y = JF.horizon * T + 6 + ((i * 37) % 89) * 0.95;
    if (y > JF.rail * T - 22) continue;
    const x = ((i * 131 + d.seconds * (3 + (i % 3))) % (34 * T)) - 4;
    if (x > 32 * T) continue;
    px(c, `rgba(240,250,255,${0.22 + 0.18 * Math.sin(d.seconds * 1.3 + i)})`, Math.round(x), Math.round(y), 5 + (i % 3) * 2, 1);
  }
  FISHING_BOATS.forEach(([x, y], i) => {
    const bx = Math.round(x * T + Math.sin(d.seconds * 0.2 + i) * 4);
    const by = Math.round(y * T + Math.sin(d.seconds * 0.9 + i * 1.7) * 0.6);
    if (d.night) {
      const on = 0.65 + 0.35 * Math.sin(d.seconds * 2.3 + i * 2.1);
      px(c, `rgba(255,250,215,${on})`, bx - 2, by - 3, 5, 2);
      px(c, 'rgba(255,240,180,0.4)', bx - 1, by - 1, 3, 4);
      px(c, 'rgba(255,240,180,0.25)', bx, by + 3, 1, 3);
    } else {
      px(c, '#f2f2ee', bx - 4, by - 1, 9, 2);
      px(c, '#2a5a8a', bx - 4, by + 1, 9, 1);
      px(c, '#f2f2ee', bx - 1, by - 4, 3, 3);
    }
  });
  // 晚上的燈塔：一閃一閃
  if (d.night && Math.sin(d.seconds * 1.6) > 0.2) px(c, '#fffbe0', 15.5 * T - 1, 5.6 * T - 27, 3, 3);
}

// ── 觀景台的石欄杆（面海）──
function drawRail(c: CanvasRenderingContext2D): void {
  const y = Math.round(JF.rail * T);
  px(c, 'rgba(0,0,0,0.18)', 0, y + 2, JF.W * T, 3);
  px(c, '#9d9584', 0, y - 10, JF.W * T, 3);
  px(c, '#c9c1b0', 0, y - 10, JF.W * T, 1);
  px(c, '#9d9584', 0, y - 1, JF.W * T, 3);
  for (let x = 2; x < JF.W * T; x += 8) px(c, x % 48 === 2 ? '#8d8574' : '#b0a898', x, y - 8, x % 48 === 2 ? 5 : 3, 8);
}

// 豎崎路頂端的木牌（掛在石階上方）
function drawStairSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = JF.stairs.x0 * T;
  const x1 = JF.stairs.x1 * T;
  const by = Math.round(13.2 * T);
  for (const x of [x0 + 1, x1 - 4]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, by - 1, 5, 2);
    px(c, '#4a2a18', x, by - 40, 3, 40);
  }
  px(c, '#4a2a18', x0 - 3, by - 42, x1 - x0 + 6, 3);
  const cx = (x0 + x1) / 2;
  px(c, '#2a1a14', cx - 22, by - 38, 44, 13);
  px(c, '#c9a24a', cx - 22, by - 38, 44, 1);
  px(c, '#c9a24a', cx - 22, by - 26, 44, 1);
  text(c, '豎崎路', cx, by - 31.5, d.night ? '#ffe08a' : '#f2d27a', `900 9px ${SERIF_TC}`);
  drawRedLantern(c, x0 + 6, by - 38, d.night, true);
  drawRedLantern(c, x1 - 7, by - 38, d.night, true);
}

// ── 紅燈籠（九份的招牌畫面）：x、y 是吊點（世界 px）──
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
const lanternsAt = (x0: number, x1: number, y: number, step: number) => {
  const out: [number, number][] = [];
  for (let x = x0; x <= x1; x += step) out.push([Math.round(x), Math.round(y)]);
  LANTERNS.push(...out);
  return out;
};

// ── 三層樓的木造茶樓：一層層翹起的黑瓦、木陽台、亮著的格子窗、直的招牌 ──
interface TeahouseStyle {
  key: string;
  x0: number;
  x1: number;
  line: number;
  h: number;
  name: string;
  vertical: string;
  wood: string;
  sign: string;
}
const TEAHOUSE: TeahouseStyle = { key: 'jf-teahouse', x0: JF.teahouse.x0, x1: JF.teahouse.x1, line: JF.teahouse.line, h: 136, name: '雲海茶樓', vertical: '海景茶座', wood: WOOD, sign: '#1f1a16' };
const TEAHOUSE2: TeahouseStyle = { key: 'jf-teahouse2', x0: JF.teahouse2.x0, x1: JF.teahouse2.x1, line: JF.teahouse2.line, h: 128, name: '山城茶館', vertical: '烏龍 · 芋圓', wood: '#5e4630', sign: '#2a3a2a' };

function latticeWindow(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  px(c, WOOD_DARK, x - 1, y - 1, w + 2, h + 2);
  px(c, LIT, x, y, w, h);
  px(c, 'rgba(255,240,200,0.5)', x, y, w, 2);
  for (let k = x + 3; k < x + w; k += 4) px(c, 'rgba(90,50,25,0.75)', k, y, 1, h);
  for (let k = y + 3; k < y + h; k += 4) px(c, 'rgba(90,50,25,0.75)', x, k, w, 1);
}
function balcony(c: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  px(c, 'rgba(0,0,0,0.25)', x, y + 7, w, 2);
  px(c, RAIL, x, y, w, 2);
  px(c, RAIL, x, y + 6, w, 2);
  for (let k = x + 1; k < x + w; k += 4) px(c, '#a8452c', k, y + 2, 2, 4);
  px(c, 'rgba(255,255,255,0.2)', x, y, w, 1);
}

// 樓層的高度：屋頂 14px、地基 6px，中間三層平分
function floors(h: number): { f3: number; e2: number; e1: number } {
  const fh = Math.floor((h - 20) / 3);
  return { f3: 14, e2: 14 + fh, e1: 14 + fh * 2 };
}
function teahouseSprite(s: TeahouseStyle): HTMLCanvasElement {
  const w = Math.round((s.x1 - s.x0) * T);
  const h = s.h;
  return cached(s.key, w, h, (c) => {
    const { f3, e2, e1 } = floors(h);
    // 石頭的地基
    px(c, '#8a8476', 0, h - 6, w, 6);
    for (let x = 0; x < w; x += 9) px(c, '#6f6a5e', x, h - 6, 1, 6);
    px(c, '#a39c8c', 0, h - 6, w, 1);
    // 三樓（往後縮一點）：一整排格子窗、木陽台
    px(c, s.wood, 12, f3, w - 24, e2 - f3);
    for (let y = f3 + 2; y < e2; y += 3) px(c, 'rgba(0,0,0,0.1)', 12, y, w - 24, 1);
    for (let x = 34; x < w - 30; x += 22) latticeWindow(c, x, f3 + 7, 15, e2 - f3 - 22);
    balcony(c, 14, e2 - 12, w - 28);
    // 二樓：比較寬，窗戶大
    px(c, s.wood, 4, e2 + 6, w - 8, e1 - e2 - 6);
    for (let y = e2 + 8; y < e1; y += 3) px(c, 'rgba(0,0,0,0.1)', 4, y, w - 8, 1);
    for (let x = 32; x < w - 14; x += 20) latticeWindow(c, x, e2 + 12, 15, e1 - e2 - 26);
    balcony(c, 6, e1 - 12, w - 12);
    // 一樓：柱子、亮著燈的店裡、橫的招牌
    px(c, WOOD_DARK, 0, e1 + 6, w, h - 12 - e1);
    px(c, '#f2c879', 6, e1 + 18, w - 12, h - 6 - e1 - 20);
    for (let x = 12; x < w - 12; x += 16) {
      // 店裡的茶桌、茶壺
      px(c, '#7a4a2a', x, h - 15, 10, 3);
      px(c, '#3a5a4a', x + 3, h - 18, 4, 3);
      px(c, 'rgba(90,50,25,0.35)', x - 2, e1 + 18, 1, h - e1 - 24);
    }
    for (let x = 0; x < w; x += Math.floor(w / 6)) px(c, s.wood, x, e1 + 6, 4, h - 12 - e1);
    px(c, s.wood, w - 4, e1 + 6, 4, h - 12 - e1);
    px(c, s.sign, w / 2 - 36, e1 + 7, 72, 11);
    px(c, '#c9a24a', w / 2 - 36, e1 + 7, 72, 1);
    px(c, '#c9a24a', w / 2 - 36, e1 + 17, 72, 1);
    text(c, s.name, w / 2, e1 + 12.5, '#f2d27a', `900 8px ${SERIF_TC}`);
    // 一層層翹起的黑瓦（下面的蓋住上面的牆腳）
    tiledRoof(c, 10, 1, w - 20, 13, ROOF, 8);
    tiledRoof(c, 2, e2 - 3, w - 4, 10, ROOF, 7);
    tiledRoof(c, -2, e1 - 3, w + 4, 10, ROOF, 6);
    px(c, ROOF_DARK, w / 2 - 34, 0, 68, 2);
    px(c, ROOF_DARK, w / 2 - 36, 0, 3, 4);
    px(c, ROOF_DARK, w / 2 + 33, 0, 3, 4);
    // 直的招牌（掛在左邊，跨二、三樓）
    const vy = f3 + 4;
    const vh = e1 - 14 - vy;
    px(c, '#b8261c', 16, vy, 12, vh);
    px(c, '#e8b830', 16, vy, 12, 1);
    px(c, '#e8b830', 16, vy + vh - 1, 12, 1);
    const chars = [...s.vertical.replace(/ · /g, '')];
    chars.forEach((ch, k) => text(c, ch, 22, vy + 8 + k * ((vh - 12) / Math.max(1, chars.length - 1)), '#fbe7a1', `900 9px ${SERIF_TC}`));
  });
}
function teahouseLanterns(s: TeahouseStyle): [number, number][] {
  const x0 = s.x0 * T;
  const w = (s.x1 - s.x0) * T;
  const top = s.line * T - s.h;
  const { e2, e1 } = floors(s.h);
  // 三層屋簷下各一排（間隔大一點，才不會擠成一團）
  return [...lanternsAt(x0 + 40, x0 + w - 24, top + 14, 30), ...lanternsAt(x0 + 36, x0 + w - 12, top + e2 + 6, 26), ...lanternsAt(x0 + 10, x0 + w / 2 - 44, top + e1 + 6, 24), ...lanternsAt(x0 + w / 2 + 44, x0 + w - 6, top + e1 + 6, 24)];
}
const TEA_LANTERNS = teahouseLanterns(TEAHOUSE);
const TEA2_LANTERNS = teahouseLanterns(TEAHOUSE2);
function drawTeahouse(c: CanvasRenderingContext2D, s: TeahouseStyle, lanterns: [number, number][], d: DrawCtx): void {
  blit(c, teahouseSprite(s), s.x0 * T, s.line * T);
  px(c, 'rgba(0,0,0,0.18)', s.x0 * T, s.line * T, (s.x1 - s.x0) * T, 2);
  lanterns.forEach(([x, y], i) => drawRedLantern(c, x, y + Math.round(Math.sin(d.seconds * 1.2 + i) * 0.6), d.night, i % 3 === 1));
}

// ── 礦工時代的石頭老屋：粗石牆、黑色油毛氈屋頂（九份的老房子屋頂塗柏油防雨）──
function stoneHouseSprite(key: string, w: number, h: number, seed: number, sign?: string): HTMLCanvasElement {
  return cached(key, w, h, (c) => {
    const rand = seeded(seed);
    const roofH = 18;
    // 石牆
    px(c, '#9a9282', 0, roofH, w, h - roofH);
    for (let y = roofH; y < h; y += 6) {
      for (let x = (y / 6) % 2 ? 0 : -6; x < w; x += 10 + Math.floor(rand() * 5)) {
        px(c, rand() < 0.5 ? '#8a8272' : '#aaa292', Math.max(0, x + 1), y + 1, 8, 4);
      }
    }
    // 窗、門
    for (let x = 12; x < w - 24; x += 34) {
      px(c, WOOD_DARK, x - 1, roofH + 8, 16, 14);
      px(c, LIT, x + 1, roofH + 10, 12, 10);
      px(c, WOOD_DARK, x + 6, roofH + 10, 1, 10);
    }
    px(c, WOOD_DARK, w - 22, h - 26, 14, 26);
    px(c, '#6a4a30', w - 20, h - 24, 10, 24);
    if (sign) {
      px(c, '#f4efe2', w - 34, h - 36, 34, 9);
      text(c, sign, w - 17, h - 31.5, '#3a2a1a', `900 6px ${FONT_TC}`);
    }
    // 黑色油毛氈屋頂（一條條柏油的線）
    c.fillStyle = '#26262b';
    c.beginPath();
    c.moveTo(-2, roofH + 2);
    c.lineTo(8, 0);
    c.lineTo(w - 8, 0);
    c.lineTo(w + 2, roofH + 2);
    c.fill();
    for (let x = 10; x < w - 8; x += 7) px(c, '#3a3a40', x, 1, 1, roofH);
    for (let y = 4; y < roofH; y += 5) px(c, '#18181c', 2, y, w - 4, 1);
    px(c, '#4a4a52', 8, 0, w - 16, 1);
    px(c, 'rgba(0,0,0,0.3)', 0, roofH + 2, w, 2);
  });
}

// ── 基山街的店面：二樓是石牆／木板，一樓開著的店、檯面上的東西，前面一片遮雨棚 ──
function shopfrontSprite(s: (typeof STREET_SHOPS)[number], i: number): HTMLCanvasElement {
  const w = Math.round((s.x1 - s.x0) * T);
  const h = 72;
  return cached(`jf-shop-${i}`, w, h, (c) => {
    const rand = seeded(311 + i * 17);
    const wall = ['#b9ad96', '#a89a84', '#c4b8a2', '#9e968a'][i % 4] ?? '#b9ad96';
    // 屋頂（油毛氈或黑瓦）
    if (i % 2 === 0) tiledRoof(c, 2, 0, w - 4, 10, ROOF, 2);
    else {
      px(c, '#26262b', 0, 2, w, 9);
      for (let x = 4; x < w; x += 7) px(c, '#3a3a40', x, 2, 1, 9);
    }
    // 二樓
    px(c, wall, 0, 10, w, 30);
    for (let y = 12; y < 40; y += 5) px(c, 'rgba(0,0,0,0.06)', 0, y, w, 1);
    for (let x = 8; x < w - 14; x += 24) {
      px(c, WOOD_DARK, x - 1, 15, 14, 14);
      px(c, rand() < 0.6 ? LIT : '#9fc7c9', x, 16, 12, 12);
      px(c, WOOD_DARK, x + 6, 16, 1, 12);
      px(c, WOOD_DARK, x, 22, 12, 1);
    }
    // 招牌（直的木牌＋橫的布條）
    px(c, '#f4ead0', w / 2 - 22, 30, 44, 11);
    px(c, '#b8261c', w / 2 - 22, 30, 44, 1);
    text(c, s.sign, w / 2, 35.5, '#b8261c', `900 8px ${SERIF_TC}`);
    // 一樓：暗暗的店裡、亮燈
    px(c, '#3a2a20', 0, 42, w, 30);
    px(c, '#f2d08a', 4, 46, w - 8, 14);
    for (let x = 6; x < w - 6; x += 9) px(c, ['#c98a3c', '#7a9a5a', '#b04a3a', '#e8d6a8'][Math.floor(rand() * 4)] ?? '#c98a3c', x, 49, 6, 4);
    px(c, wall, 0, 42, 3, 30);
    px(c, wall, w - 3, 42, 3, 30);
    // 檯面＋東西
    px(c, '#7a5a3a', 2, h - 12, w - 4, 12);
    px(c, '#9a7a52', 2, h - 12, w - 4, 2);
    goods(c, s.kind, w, h - 12);
    // 遮雨棚（從二樓伸出來的浪板，前緣一條深色）
    px(c, '#c8cfc4', -2, 40, w + 4, 6);
    for (let x = 0; x < w; x += 4) px(c, '#aab3a6', x, 40, 1, 6);
    px(c, '#6a7068', -2, 45, w + 4, 1);
  });
}
// 檯面上的東西（各店不一樣）：y 是檯面上緣
function goods(c: CanvasRenderingContext2D, kind: JiufenShopKind, w: number, y: number): void {
  const cx = Math.round(w / 2);
  if (kind === 'taro') {
    // 一盆盆芋圓（紫、黃、橘）＋碗
    for (const [dx, col] of [[-24, '#9a6ab8'], [-12, '#f0c860'], [0, '#e8904a'], [12, '#c9b8e0']] as const) {
      px(c, '#e8e8ea', cx + dx - 5, y - 4, 10, 4);
      for (let k = 0; k < 4; k += 1) px(c, col, cx + dx - 4 + k * 2, y - 6 + (k % 2), 2, 2);
    }
    px(c, '#f4f4f0', cx + 20, y - 5, 8, 5);
  } else if (kind === 'caozai') {
    // 蒸籠＋一顆顆綠色的草仔粿
    px(c, '#c9a46a', cx - 26, y - 8, 20, 8);
    px(c, '#a8844a', cx - 26, y - 8, 20, 1);
    for (let k = 0; k < 6; k += 1) px(c, '#4f7a3a', cx - 2 + (k % 3) * 7, y - 4 - Math.floor(k / 3) * 3, 6, 3);
    px(c, '#e8e8e0', cx - 24, y - 12, 3, 3);
  } else if (kind === 'fishball') {
    // 大湯鍋（冒煙）＋白色的魚丸
    px(c, '#b8bcc4', cx - 22, y - 9, 18, 9);
    px(c, '#dfe2e6', cx - 22, y - 9, 18, 1);
    for (let k = 0; k < 5; k += 1) px(c, '#f6f2e4', cx + 2 + k * 4, y - 3, 3, 3);
    px(c, '#f4f4f0', cx + 2, y - 7, 18, 3);
  } else if (kind === 'tea') {
    // 茶葉罐、茶壺
    for (let k = 0; k < 5; k += 1) px(c, ['#2a5a3a', '#8a3a2a', '#c9a24a'][k % 3] ?? '#2a5a3a', cx - 22 + k * 9, y - 9, 6, 9);
  } else if (kind === 'candy') {
    // 古早味糖果罐
    for (let k = 0; k < 6; k += 1) {
      px(c, 'rgba(220,235,240,0.85)', cx - 24 + k * 8, y - 8, 6, 8);
      px(c, ['#e8402e', '#f6c945', '#7aee6a', '#ff6ad5'][k % 4] ?? '#e8402e', cx - 23 + k * 8, y - 5, 4, 4);
    }
  } else {
    // 伴手禮：陶杯、小燈籠、明信片
    for (let k = 0; k < 4; k += 1) px(c, ['#c8775a', '#3a5a7a', '#e8dcc4', '#8a6a4a'][k] ?? '#c8775a', cx - 22 + k * 10, y - 6, 7, 6);
    drawRedLantern(c, cx + 20, y - 14, false);
  }
}
const SHOP_LANTERNS = STREET_SHOPS.map((s) => lanternsAt(s.x0 * T + 12, s.x1 * T - 10, JF.streetY0 * T - 72 + 46, (s.x1 - s.x0) * T - 22));
function drawShopfront(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const s = STREET_SHOPS[i];
  if (!s) return;
  blit(c, shopfrontSprite(s, i), s.x0 * T, JF.streetY0 * T);
  SHOP_LANTERNS[i]?.forEach(([x, y], k) => drawRedLantern(c, x, y, d.night, k % 2 === 0));
  // 熱的東西冒煙（芋圓、草仔粿、魚丸）
  if (s.kind === 'taro' || s.kind === 'caozai' || s.kind === 'fishball') {
    const cx = ((s.x0 + s.x1) / 2) * T + (s.kind === 'fishball' ? -13 : s.kind === 'caozai' ? -16 : 0);
    for (let k = 0; k < 3; k += 1) {
      const t = (d.seconds * 0.5 + k / 3) % 1;
      px(c, `rgba(255,255,255,${0.5 * (1 - t)})`, Math.round(cx + Math.sin(d.seconds * 2 + k) * 2 + k * 3), Math.round(JF.streetY0 * T - 22 - t * 12), 3, 2);
    }
  }
}

// ── 昇平戲院：白色的洋式立面、中間階梯狀的山牆、紅字招牌、兩邊貼著老電影海報 ──
function theaterSprite(): HTMLCanvasElement {
  const w = Math.round((JF.theater.x1 - JF.theater.x0) * T);
  const h = 88;
  return cached('jf-theater', w, h, (c) => {
    const cx = w / 2;
    // 後面的屋頂（油毛氈）
    px(c, '#26262b', 4, 2, w - 8, 14);
    for (let x = 8; x < w - 4; x += 7) px(c, '#3a3a40', x, 2, 1, 14);
    // 立面
    px(c, '#e6dfcc', 0, 14, w, h - 20);
    px(c, '#f4efe0', 0, 14, w, 2);
    // 階梯狀的山牆
    for (const [hw, y] of [[56, 6], [40, 0]] as const) {
      px(c, '#e6dfcc', cx - hw, y, hw * 2, 16);
      px(c, '#f4efe0', cx - hw, y, hw * 2, 2);
    }
    // 半圓的徽（昇平的「昇」）
    c.fillStyle = '#c8382a';
    c.beginPath();
    c.arc(cx, 12, 7, Math.PI, 0);
    c.fill();
    text(c, '昇', cx, 9, '#fbe7a1', `900 6px ${SERIF_TC}`);
    // 壁柱
    for (const x of [4, 50, w - 56, w - 10]) {
      px(c, '#d4ccb6', x, 16, 6, h - 22);
      px(c, '#f4efe0', x, 16, 1, h - 22);
    }
    // 招牌：昇平戲院
    px(c, '#f8f4ea', cx - 52, 20, 104, 16);
    px(c, '#8a2a1e', cx - 52, 20, 104, 1);
    px(c, '#8a2a1e', cx - 52, 35, 104, 1);
    text(c, '昇 平 戲 院', cx, 28, '#b8261c', `900 11px ${SERIF_TC}`);
    // 二樓的拱窗
    for (const x of [cx - 34, cx - 6, cx + 22]) {
      px(c, '#5a4a3a', x - 1, 40, 14, 16);
      px(c, '#9fb8c4', x, 42, 12, 14);
      c.fillStyle = '#5a4a3a';
      c.beginPath();
      c.arc(x + 6, 42, 7, Math.PI, 0);
      c.fill();
      c.fillStyle = '#9fb8c4';
      c.beginPath();
      c.arc(x + 6, 42, 5, Math.PI, 0);
      c.fill();
      px(c, '#5a4a3a', x + 6, 38, 1, 18);
    }
    px(c, '#cfc6ae', 0, 58, w, 3);
    // 一樓：中間的木門、兩邊的海報框、售票口
    px(c, '#4a2e1a', cx - 20, h - 26, 40, 20);
    px(c, '#6a4228', cx - 18, h - 24, 17, 18);
    px(c, '#6a4228', cx + 1, h - 24, 17, 18);
    px(c, '#c9a24a', cx - 3, h - 16, 2, 3);
    px(c, '#c9a24a', cx + 1, h - 16, 2, 3);
    const posters: [string, string][] = [['#e8b84a', '#3a5a8a'], ['#c8382a', '#f4e8c0'], ['#2a6a5a', '#e8c86a'], ['#8a3aa8', '#f0d2c0']];
    [12, 30, w - 46, w - 28].forEach((x, k) => {
      const [a, b] = posters[k] ?? ['#e8b84a', '#3a5a8a'];
      px(c, '#3a2a1a', x - 1, h - 27, 16, 21);
      px(c, a, x, h - 26, 14, 19);
      px(c, b, x + 3, h - 22, 8, 8);
      px(c, b, x + 2, h - 11, 10, 2);
    });
    // 售票口
    px(c, '#3a2a1a', 54, h - 22, 20, 14);
    px(c, '#f2d08a', 56, h - 20, 16, 7);
    text(c, '售票', 64, h - 10, '#3a2a1a', `900 5px ${FONT_TC}`);
    // 台階
    px(c, '#a8a090', 0, h - 6, w, 6);
    px(c, '#c4bcab', 0, h - 6, w, 1);
    px(c, '#c4bcab', cx - 26, h - 3, 52, 1);
  });
}
function drawTheater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, theaterSprite(), JF.theater.x0 * T, JF.southLine * T);
  const cx = ((JF.theater.x0 + JF.theater.x1) / 2) * T;
  drawRedLantern(c, cx - 28, JF.southLine * T - 30, d.night, true);
  drawRedLantern(c, cx + 28, JF.southLine * T - 30, d.night, true);
}

// 南邊一排老屋（面向輕便路）
const SOUTH_HOUSES: { x0: number; x1: number; h: number; seed: number; sign?: string }[] = [
  { x0: 0, x1: 5, h: 74, seed: 51 },
  { x0: 20, x1: 25, h: 80, seed: 52, sign: '陶藝' },
  { x0: 31, x1: 38.5, h: 78, seed: 53, sign: '礦工食堂' },
  { x0: 38.5, x1: 46, h: 84, seed: 54, sign: '民宿' },
  { x0: 46, x1: 56, h: 76, seed: 55, sign: '木屐' },
];

// 公車站：綠色的候車亭、站牌
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(JF.busStop.x0 * T + 72);
  const by = Math.round((JF.roadY0 - 0.05) * T);
  const w = 72;
  px(c, 'rgba(0,0,0,0.2)', x0, by, w, 3);
  px(c, '#3a3d45', x0 + 2, by - 30, 2, 30);
  px(c, '#3a3d45', x0 + w - 4, by - 30, 2, 30);
  px(c, '#2f7a5a', x0 - 4, by - 34, w + 8, 5);
  px(c, '#4a9a78', x0 - 4, by - 34, w + 8, 1);
  px(c, 'rgba(180,220,230,0.35)', x0 + 4, by - 28, w - 8, 14);
  px(c, '#8a5a32', x0 + 8, by - 9, w - 16, 3);
  px(c, '#3a3d45', x0 + 10, by - 6, 2, 6);
  px(c, '#3a3d45', x0 + w - 12, by - 6, 2, 6);
  // 站牌（站的那一點旁邊）
  const sx = Math.round(JF.busStop.x0 * T + 30);
  px(c, 'rgba(0,0,0,0.2)', sx - 3, by - 1, 7, 2);
  px(c, '#9aa0a8', sx, by - 30, 2, 30);
  px(c, '#f4f4f0', sx - 10, by - 42, 22, 13);
  px(c, '#2f7a5a', sx - 10, by - 42, 22, 4);
  text(c, '九份老街', sx + 1, by - 34, '#1f2a44', `900 5px ${FONT_TC}`);
  if (d.night) px(c, '#fff1a8', x0 + 4, by - 29, w - 8, 1);
}

// 公車：從東邊開來，在站牌前停一下，再往西開走（每個人看到的一樣）
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cycle = 40;
  const t = d.seconds % cycle;
  const stopX = (JF.busStop.x0 + 1.5) * T;
  const startX = JF.W * T + 70;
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
  const by = Math.round((JF.roadY0 + 1.5) * T);
  c.save();
  c.beginPath();
  c.rect(0, JF.roadY0 * T - 40, JF.W * T, (JF.H - JF.roadY0) * T + 40);
  c.clip();
  const bx = Math.round(x);
  const len = 76;
  px(c, 'rgba(0,0,0,0.25)', bx - 2, by, len + 4, 3);
  px(c, '#f4f4ee', bx, by - 26, len, 24);
  px(c, '#2f8a5a', bx, by - 10, len, 6);
  px(c, '#e8b830', bx, by - 4, len, 2);
  for (let k = 10; k < len - 6; k += 10) px(c, d.night ? '#ffe9a8' : '#3a4a5a', bx + k, by - 22, 8, 8);
  px(c, '#3a4a5a', bx + 1, by - 22, 7, 10);
  px(c, d.night ? '#fff6c8' : '#e8e8e0', bx, by - 8, 3, 3);
  const doorOpen = t >= 9 && t < 17;
  px(c, doorOpen ? '#1f2a2a' : '#5a6a6a', bx + 12, by - 20, 7, 16);
  px(c, '#1f2a44', bx + 30, by - 27, 30, 5);
  text(c, '九份', bx + 45, by - 24.5, '#ffd23f', `900 4px ${FONT_TC}`);
  px(c, '#15171f', bx + 10, by - 3, 9, 4);
  px(c, '#15171f', bx + len - 18, by - 3, 9, 4);
  c.restore();
}

// ── 座位的家具 ──
function drawTeaTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 18, by + 1, 36, 3);
  px(c, '#5a361e', cx - 18, by - 9, 36, 5);
  px(c, '#7a4a2a', cx - 18, by - 9, 36, 1);
  px(c, '#4a2a18', cx - 16, by - 4, 3, 5);
  px(c, '#4a2a18', cx + 13, by - 4, 3, 5);
  // 茶盤、茶壺、兩個小茶杯
  px(c, '#3a2a1a', cx - 9, by - 11, 18, 2);
  px(c, '#7a3a2a', cx - 3, by - 16, 7, 5);
  px(c, '#7a3a2a', cx + 4, by - 15, 2, 1);
  px(c, '#5a2a1a', cx - 1, by - 17, 3, 1);
  px(c, '#f4efe2', cx - 9, by - 13, 3, 2);
  px(c, '#f4efe2', cx + 7, by - 13, 3, 2);
}
function drawWoodStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#8a5a32', cx - 5, by - 4, 10, 3);
  px(c, '#a8703f', cx - 5, by - 4, 10, 1);
  px(c, '#5a361e', cx - 4, by - 1, 2, 3);
  px(c, '#5a361e', cx + 2, by - 1, 2, 3);
}
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = JIUFEN_SEATS[i];
  if (s && i >= 4 && i < 8) drawWoodStool(c, s.x, s.y);
}

// 露台、石階邊的木欄杆
function drawTerraceRail(c: CanvasRenderingContext2D): void {
  // 露台東邊靠石階那一側（留中間的出入口）
  const x = Math.round(JF.teahouse.x1 * T - 2);
  for (const [y0, y1] of [[JF.teahouse.line, 22.1], [23.3, JF.terraceY1]] as const) {
    px(c, RAIL, x, Math.round(y0 * T) - 8, 2, Math.round((y1 - y0) * T) + 8);
  }
}

// ── 豎崎路上一串串的紅燈籠（從兩邊的茶樓拉過石階）──
const STAIR_STRINGS = [15.2, 18.4, 22.6, 27.2, 29.9, 37.6];
const STRING_LANTERNS = STAIR_STRINGS.map((y) => {
  const yy = y * T - 40;
  return lanternsAt(JF.stairs.x0 * T + 12, JF.stairs.x1 * T - 10, yy, 17).map(([x, ly]): [number, number] => [x, Math.round(ly + Math.sin(((x - JF.stairs.x0 * T) / ((JF.stairs.x1 - JF.stairs.x0) * T)) * Math.PI) * 5)]);
});
function drawStairString(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const y = (STAIR_STRINGS[k] ?? 20) * T - 40;
  const x0 = JF.stairs.x0 * T - 6;
  const x1 = JF.stairs.x1 * T + 6;
  c.strokeStyle = '#2a1a14';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x0, y - 2);
  c.quadraticCurveTo((x0 + x1) / 2, y + 10, x1, y - 2);
  c.stroke();
  STRING_LANTERNS[k]?.forEach(([x, ly], i) => drawRedLantern(c, x, ly + Math.round(Math.sin(d.seconds * 1.4 + i + k) * 0.7), d.night, true));
}

// 石階兩邊的燈籠柱（平台上）
const POSTS: [number, number][] = [[25.4, 17.6], [30.6, 17.6], [25.4, 26], [30.6, 26]];
const POST_LANTERNS = POSTS.map(([x, y]): [number, number] => lanternsAt(x * T, x * T, y * T - 28, 1)[0] ?? [0, 0]);
function drawPost(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [x, y] = POSTS[k] ?? [0, 0];
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by - 1, 7, 2);
  px(c, '#4a2a18', cx - 1, by - 28, 3, 28);
  px(c, '#4a2a18', cx - 4, by - 30, 9, 2);
  const [lx, ly] = POST_LANTERNS[k] ?? [cx, by - 28];
  drawRedLantern(c, lx, ly, d.night, true);
}

// 平台上的大榕樹、盆栽
function drawBanyan(c: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 20, by - 2, 40, 5);
  px(c, '#5c4632', cx - 4, by - 26, 8, 26);
  for (const dx of [-8, -5, 5, 8]) px(c, '#6e5838', cx + dx, by - 22, 1, 20);
  const sway = Math.round(Math.sin(seconds * 0.6) * 1);
  for (const [dx, dy, r, col] of [[-14, -34, 13, '#3a6a38'], [14, -34, 13, '#3a6a38'], [0, -44, 15, '#467a42'], [-6, -30, 10, '#548a4c'], [8, -30, 10, '#548a4c']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx + dx + sway, by + dy, r, 0, Math.PI * 2);
    c.fill();
  }
  px(c, '#7ab86a', cx - 4 + sway, by - 54, 4, 2);
}
function drawPot(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by - 1, 10, 2);
  px(c, '#a8583a', cx - 4, by - 7, 8, 7);
  c.fillStyle = '#4f8a3c';
  c.beginPath();
  c.arc(cx, by - 11, 6, 0, Math.PI * 2);
  c.fill();
  px(c, '#e8402e', cx - 2, by - 14, 2, 2);
}

const POTS: [number, number][] = [[2, 19.6], [9.8, 19.6], [24, 25.7], [31.9, 22.2], [54.2, 19.4], [46.6, 19.4], [12, 26.2]];
const BANYAN = { x: 50.4, y: 24.4 };

const props: CityProp[] = [
  { y: 0.5, draw: (c, d) => drawSea(c, d) },
  { y: JF.rail + 0.15, draw: (c) => drawRail(c) },
  { y: 13.2, draw: (c, d) => drawStairSign(c, d) },
  ...DECK_BENCHES.map((x): CityProp => ({ y: DECK_BENCH_Y - 0.01, draw: (c) => drawStoneBench(c, x, DECK_BENCH_Y, 2.6) })),
  { y: JF.minerHouse.line, draw: (c) => blit(c, stoneHouseSprite('jf-miner', Math.round((JF.minerHouse.x1 - JF.minerHouse.x0) * T), 66, 71, '礦工屋'), JF.minerHouse.x0 * T, JF.minerHouse.line * T) },
  { y: JF.stoneHouse.line, draw: (c) => blit(c, stoneHouseSprite('jf-stone', Math.round((JF.stoneHouse.x1 - JF.stoneHouse.x0) * T), 62, 73), JF.stoneHouse.x0 * T, JF.stoneHouse.line * T) },
  { y: JF.teahouse.line, draw: (c, d) => drawTeahouse(c, TEAHOUSE, TEA_LANTERNS, d) },
  { y: JF.teahouse2.line, draw: (c, d) => drawTeahouse(c, TEAHOUSE2, TEA2_LANTERNS, d) },
  { y: JF.teahouse.line + 0.05, draw: (c) => drawTerraceRail(c) },
  ...TEA_TABLES.map((x): CityProp => ({ y: TEA_TABLE_Y, draw: (c) => drawTeaTable(c, x, TEA_TABLE_Y) })),
  ...PLATFORM_BENCHES.map((x): CityProp => ({ y: PLATFORM_BENCH_Y - 0.01, draw: (c) => drawBench(c, x, PLATFORM_BENCH_Y, 2.6) })),
  ...STAIR_STRINGS.map((y, k): CityProp => ({ y, draw: (c, d) => drawStairString(c, k, d) })),
  ...POSTS.map(([, y], k): CityProp => ({ y, draw: (c, d) => drawPost(c, k, d) })),
  { y: BANYAN.y, draw: (c, d) => drawBanyan(c, BANYAN.x, BANYAN.y, d.seconds) },
  ...POTS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPot(c, x, y) })),
  ...STREET_SHOPS.map((_, i): CityProp => ({ y: JF.streetY0, draw: (c, d) => drawShopfront(c, i, d) })),
  { y: JF.southLine, draw: (c, d) => drawTheater(c, d) },
  ...SOUTH_HOUSES.map((b): CityProp => ({ y: JF.southLine, draw: (c) => blit(c, stoneHouseSprite(`jf-south-${b.seed}`, Math.round((b.x1 - b.x0) * T), b.h, b.seed, b.sign), b.x0 * T, JF.southLine * T) })),
  { y: JF.roadY0 - 0.05, draw: (c, d) => drawBusStop(c, d) },
  { y: JF.roadY0 + 1.5, draw: (c, d) => drawBus(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 海、欄杆
  r(0, 0, JF.W, JF.rail + 0.3),
  // 西邊：礦工屋、雲海茶樓（後面不能走）
  r(0, JF.deckY1, JF.minerHouse.x1, JF.minerHouse.line),
  r(JF.minerHouse.x1, JF.deckY1, JF.teahouse.x1, JF.teahouse.line),
  // 東邊：山城茶館、石頭老屋（兩棟中間的縫也擋起來）
  r(JF.teahouse2.x0, JF.deckY1, JF.stoneHouse.x0, JF.teahouse2.line),
  r(JF.stoneHouse.x0, JF.deckY1, JF.W, JF.stoneHouse.line),
  // 露台東邊的欄杆（中間留出入口）
  r(JF.teahouse.x1 - 0.2, JF.teahouse.line, JF.teahouse.x1, 22.1),
  r(JF.teahouse.x1 - 0.2, 23.3, JF.teahouse.x1, JF.terraceY1),
  // 基山街北邊的店面
  r(0, 26.6, JF.stairs.x0, JF.streetY0),
  r(JF.stairs.x1, 26.6, JF.W, JF.streetY0),
  // 南邊一排（昇平戲院、老屋），中間留豎崎路
  r(0, JF.streetY1, JF.stairs.x0, JF.southLine),
  r(JF.stairs.x1, JF.streetY1, JF.W, JF.southLine),
  // 汽車路不能走
  r(0, JF.roadY0, JF.W, JF.H),
  r(JF.busStop.x0 + 4.4, JF.roadY0 - 0.5, JF.busStop.x0 + 9, JF.roadY0),
  ...DECK_BENCHES.map((x) => r(x - 1.3, DECK_BENCH_Y - 0.75, x + 1.3, DECK_BENCH_Y - 0.4)),
  ...TEA_TABLES.map((x) => r(x - 1.1, TEA_TABLE_Y - 0.4, x + 1.1, TEA_TABLE_Y)),
  ...PLATFORM_BENCHES.map((x) => r(x - 1.3, PLATFORM_BENCH_Y - 0.75, x + 1.3, PLATFORM_BENCH_Y - 0.45)),
  r(JF.stairs.x0, 12.9, JF.stairs.x0 + 0.3, 13.2),
  r(JF.stairs.x1 - 0.3, 12.9, JF.stairs.x1, 13.2),
  r(BANYAN.x - 0.5, BANYAN.y - 0.5, BANYAN.x + 0.5, BANYAN.y),
  ...POSTS.map(([x, y]) => r(x - 0.15, y - 0.25, x + 0.2, y)),
  ...POTS.map(([x, y]) => r(x - 0.3, y - 0.3, x + 0.3, y)),
];

const lights: CityDef['lights'] = [
  ...LANTERNS.map(([x, y]) => ({ x: x + 0.5, y: y + 5, r: 26, color: 'rgba(255, 110, 60, 0.6)' })),
  // 燈籠本身亮起來（小而亮的芯）
  ...LANTERNS.map(([x, y]) => ({ x: x + 0.5, y: y + 5, r: 6, color: 'rgba(255, 210, 140, 0.9)' })),
  ...FISHING_BOATS.map(([x, y]) => ({ x: x * T, y: y * T - 2, r: 14, color: 'rgba(255, 245, 200, 0.55)' })),
  // 茶樓、店裡的暖光
  ...[TEAHOUSE, TEAHOUSE2].flatMap((s) => [
    { x: s.x0 * T + 60, y: s.line * T - 16, r: 70, color: 'rgba(255, 190, 110, 0.45)' },
    { x: s.x1 * T - 60, y: s.line * T - 16, r: 70, color: 'rgba(255, 190, 110, 0.45)' },
    { x: ((s.x0 + s.x1) / 2) * T, y: s.line * T - s.h + 50, r: 90, color: 'rgba(255, 170, 90, 0.4)' },
  ]),
  ...STREET_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: JF.streetY0 * T - 16, r: 50, color: 'rgba(255, 190, 120, 0.45)' })),
  { x: ((JF.theater.x0 + JF.theater.x1) / 2) * T, y: JF.southLine * T - 50, r: 80, color: 'rgba(255, 220, 170, 0.3)' },
  ...SOUTH_HOUSES.map((b) => ({ x: ((b.x0 + b.x1) / 2) * T, y: JF.southLine * T - b.h + 32, r: 36, color: 'rgba(255, 200, 120, 0.35)' })),
  { x: 4 * T, y: JF.minerHouse.line * T - 36, r: 40, color: 'rgba(255, 200, 120, 0.35)' },
  { x: 50 * T, y: JF.stoneHouse.line * T - 34, r: 40, color: 'rgba(255, 200, 120, 0.35)' },
  { x: JF.busStop.x0 * T + 108, y: JF.roadY0 * T - 26, r: 40, color: 'rgba(230, 245, 255, 0.4)' },
  // 山腳深澳的漁村燈火
  { x: 3 * T, y: 7 * T, r: 30, color: 'rgba(255, 220, 150, 0.35)' },
];

const stationX = JF.busStop.x0 + 3.2;

export const JIUFEN: CityDef = {
  id: 'jiufen',
  line: 'tra',
  W: JF.W,
  H: JF.H,
  title: { 'zh-TW': '九份 · 老街', 'en-US': 'Jiufen · Old Street' },
  stop: { 'zh-TW': '九份', 'en-US': 'Jiufen' },
  emoji: '🏮',
  // 農曆新年掛一串燈籠（lunar.ts）
  lunarSpot: { x: 32.5, y: 12.3, w: 8 },
  station: {
    x: stationX,
    y: JF.roadY0 - 0.9,
    name: { 'zh-TW': '九份老街站', 'en-US': 'Jiufen Old Street bus stop' },
    arrive: { x: stationX - 3, y: JF.roadY0 - 1 },
  },
  background: '#a69e8f',
  soundscape: 'market',
  paintGround: paintJiufenGround,
  props,
  solid,
  seats: JIUFEN_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: JIUFEN_SHOPS,
  view3d: [
    {
      id: 'jiufen',
      emoji: '🏮',
      at: { x: (JF.stairs.x0 + JF.stairs.x1) / 2, y: JF.streetY0 - 0.7 },
      title: { 'zh-TW': '豎崎路 · 立體實景', 'en-US': 'Shuqi Road in 3D' },
      text: { 'zh-TW': '沿著石階往上走，穿過茶樓和紅燈籠，到觀景台坐下來看海。', 'en-US': 'Climb the stone steps past teahouses and red lanterns, then sit at the lookout by the sea.' },
    },
  ],
  infos: [
    {
      at: r(JF.minerHouse.x0, JF.deckY1, JF.minerHouse.x1, JF.minerHouse.line),
      title: { 'zh-TW': '九份的由來與金礦', 'en-US': 'Jiufen’s Name & Gold Rush' },
      text: {
        'zh-TW': '傳說清朝時山上只有九戶人家，對外採買都要買「九份」，就成了地名。1890 年代修鐵路的工人在基隆河發現砂金，接著在九份山上找到金礦，日治時期大量開採，1930 年代人口擠滿山城，被叫做「小上海」。1971 年金礦停採後一度沒落。石牆、黑色油毛氈屋頂的老屋就是礦工時代留下的樣子。',
        'en-US': 'Legend says only nine families lived here in the Qing era, ordering supplies in “nine portions” (jiufen). In the 1890s railway workers found gold in the Keelung River, then a gold vein on this hill; mining boomed under Japanese rule and by the 1930s the town was dubbed “Little Shanghai”. It faded after mining ended in 1971. Stone walls and tar-paper roofs are left from the miners’ days.',
      },
    },
    {
      at: r(JF.stairs.x0, JF.deckY1, JF.stairs.x1 + 2, 15.8),
      title: { 'zh-TW': '豎崎路', 'en-US': 'Shuqi Road' },
      text: {
        'zh-TW': '九份最有名的石階路，「豎崎」在台語是很陡的意思。三百多階從山下的汽車路一路往上，跨過輕便路、基山街，兩旁擠滿茶樓，晚上紅燈籠全亮。這裡把很長的石階縮成一段，觀景台也是為了地圖放在石階頂端的（實際上整條路都看得到海）。',
        'en-US': 'Jiufen’s famous stone stairway — “shuqi” means steep in Taiwanese. Some 300-plus steps climb from the lower highway across Qingbian Road and Jishan Street, lined with teahouses whose red lanterns glow at night. The map shortens the long stairway and puts a lookout at its top (in reality the sea is visible all along it).',
      },
    },
    {
      at: r(JF.teahouse.x0, 12.5, JF.teahouse.x1, JF.teahouse.line),
      title: { 'zh-TW': '茶樓與九份的夜景', 'en-US': 'Teahouses & Jiufen at Night' },
      text: {
        'zh-TW': '九份的茶樓多是礦工時代的老木屋改建，坐在窗邊喝茶可以看到深澳灣和基隆嶼。1989 年侯孝賢的電影《悲情城市》在九份取景、拿下威尼斯影展金獅獎，讓沒落的山城重新被看見。晚上一串串紅燈籠亮起來，常被說像動畫裡的湯屋。「雲海茶樓」「山城茶館」是地圖編的店名。',
        'en-US': 'Many teahouses are converted wooden houses from the mining era, with window seats over Shen’ao Bay and Keelung Islet. Hou Hsiao-hsien’s 1989 film “A City of Sadness”, shot here, won the Golden Lion in Venice and brought the faded town back to life. At night the lantern-lit stairs are often compared to the bathhouse in an anime. The teahouse names on this map are made up.',
      },
    },
    {
      at: r(16.6, 26.6, JF.stairs.x0, JF.streetY0),
      title: { 'zh-TW': '基山街', 'en-US': 'Jishan Street' },
      text: {
        'zh-TW': '九份老街的主街，窄窄的路兩旁店家搭著遮雨棚（東北角很常下雨），白天也暗暗的，老一輩叫它「暗街仔」。芋圓、草仔粿、魚丸湯、古早味糖果、茶行一間接一間，假日擠滿遊客。',
        'en-US': 'The main old street, so narrow and covered with rain awnings (it rains a lot on the northeast coast) that locals called it the “dark street”. Taro balls, mugwort cakes, fish ball soup, old-style candy and tea shops line it, packed with visitors on weekends.',
      },
    },
    {
      at: r(JF.theater.x0, JF.streetY1, JF.theater.x1, JF.southLine),
      title: { 'zh-TW': '昇平戲院', 'en-US': 'Shengping Theater' },
      text: {
        'zh-TW': '前身是 1914 年的「昇平座」，1934 年改建後是當時北台灣最大的戲院之一，礦工下了工就來看戲、看電影。礦業沒落後在 1980 年代歇業，2011 年修復重新開放，現在可以免費進去看老電影海報和放映室。',
        'en-US': 'Founded in 1914 as the Shengping-za and rebuilt in 1934 as one of the largest theaters in northern Taiwan, where miners came for opera and films after work. It closed in the 1980s as mining faded and reopened after restoration in 2011 — free to visit, with old film posters and a projection room.',
      },
    },
    {
      at: r(11, 3.6, 21, 6.2),
      title: { 'zh-TW': '基隆嶼', 'en-US': 'Keelung Islet' },
      text: {
        'zh-TW': '基隆外海的火山島，頂上有一座白色燈塔，從九份往北看一眼就認得出來。晚上海上一點一點的亮光是漁船的集魚燈（漁火），東北角夏天捕小卷、魷魚的船最多。',
        'en-US': 'A volcanic islet off Keelung with a white lighthouse on top, easy to spot looking north from Jiufen. The lights dotting the sea at night are fishing boats’ lamps — squid boats crowd the northeast coast in summer.',
      },
    },
    {
      at: r(36, 0.5, JF.W, JF.rail),
      title: { 'zh-TW': '基隆山（雞籠山）', 'en-US': 'Keelung Mountain' },
      text: {
        'zh-TW': '九份東邊海拔 588 公尺的山，從海邊直直拔起，以前是船隻進出基隆港的航行指標。從側面看像一位躺著的孕婦，所以也叫「大肚美人山」，登山步道上去可以看到整片東北角海岸。',
        'en-US': 'The 588 m peak east of Jiufen rises straight from the sea and once guided ships into Keelung Harbour. Its profile looks like a reclining pregnant woman, hence its nickname; a trail to the top overlooks the whole northeast coast.',
      },
    },
  ],
  labels: [
    { x: 8, y: JF.rail - 0.2, text: { 'zh-TW': '🌊 觀景台（石椅坐下看海）', 'en-US': '🌊 Lookout (sit and watch the sea)' }, color: '#bae6fd' },
    { x: 40.2, y: 22.8, text: { 'zh-TW': '🏮 石階旁的小平台', 'en-US': '🏮 Stairside platform' }, color: '#fca5a5' },
  ],
  walkers: [
    { x0: 8.5, y0: 11.5, x1: 47.5, y1: 11.5, count: 3 },
    { x0: 26.2, y0: 12.8, x1: 26.2, y1: 39, count: 3 },
    { x0: 28, y0: 12.8, x1: 28, y1: 39, count: 4 },
    { x0: 29.8, y0: 12.8, x1: 29.8, y1: 39, count: 3 },
    { x0: 1, y0: 25.5, x1: 24, y1: 25.5, count: 2 },
    { x0: 32, y0: 25.8, x1: 48, y1: 25.8, count: 2 },
    { x0: 0.5, y0: 31.7, x1: 55.5, y1: 31.7, count: 6 },
    { x0: 0.5, y0: 33.3, x1: 55.5, y1: 33.3, count: 6 },
    { x0: 0.5, y0: 40.4, x1: 42, y1: 40.4, count: 3 },
  ],
  traffic: [
    { y: 42.5, dir: 1, x0: 0, x1: JF.W, count: 1 },
    { y: 43.4, dir: -1, x0: 0, x1: JF.W, count: 2 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點觀景台的石椅、茶樓露台的茶桌或石階旁的長椅坐下專注 · 走到基山街的店買芋圓、草仔粿、魚丸湯，茶樓門口喝烏龍茶 · 點地標看介紹 · 九份老街站搭車回台北或去別的城市',
    'en-US': 'WASD / arrows to move · click a lookout bench, a teahouse table or a stairside bench to focus · visit Jishan Street for taro balls, mugwort cakes and fish ball soup, and the teahouse for oolong · click landmarks for info · Jiufen Old Street bus stop to travel on',
  },
  hintTouch: {
    'zh-TW': '點石椅、茶桌或長椅坐下專注 · 走到店家買東西 · 點地標看介紹 · 九份老街站',
    'en-US': 'Tap a bench or tea table to focus · visit the shops · tap landmarks · Jiufen Old Street bus stop',
  },
};
