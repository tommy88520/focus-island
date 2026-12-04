// 金門・莒光樓與模範街的美術：北邊天上的對岸天際線剪影（只畫剪影）、東邊的太武山；海面上下錨的小漁船（晚上點漁火）；
// 沙灘上一排排生鏽的軌條砦、碉堡、面海的風獅爺；東北角的尚義機場（跑道邊燈、停機坪的高翼螺旋槳客機、塔台、紅瓦航廈，偶爾有飛機起飛往西飛走）；
// 沿海公路（機車、公車）；莒光樓（白色基座＋三層紅柱黃瓦，前面莒光湖的倒影）；模範街一整排紅磚雙層拱廊街屋（騎樓下的店、紅燈籠）；
// 燕尾脊紅瓦的閩南古厝（出磚入石的牆、門聯）、屋脊上的喜鵲和戴勝、得月樓、村口的風獅爺；高粱田、吃草的黃牛、木麻黃。
// 最後組成 CityScene 用的 KINMEN。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { BEACH_BENCH, KINMEN_SEATS, KINMEN_SHOPS, KM, LAKE_BENCHES, LAKE_BENCH_Y, SHOP_UNITS, STREET_TABLES, STREET_TABLE_Y, YARD_BENCH, unitX0 } from './kinmen';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, brickPath, drawParkedScooter, SCOOTER_COLORS } from './cityArt';
import { drawLantern } from './kyotoArt';

const BRICK = '#b5523a';
const BRICK_DARK = '#94402c';
const GRANITE = '#d8d3c6';
const GRANITE_DARK = '#b9b3a4';
const ROOF_RED = '#b8442e';
const ROOF_DARK = '#8a3020';
const GOLD_TILE = '#e9a23b';
const GOLD_DARK = '#b8721c';
const PILLAR = '#b8322a';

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
// 花崗石塊（一塊塊的條石）
function granite(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number): void {
  px(c, GRANITE, x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += 5, row += 1) {
    px(c, GRANITE_DARK, x0, y + 4, w, 1);
    for (let x = x0 + (row % 2) * 7; x < x0 + w; x += 14) px(c, GRANITE_DARK, x, y, 1, 4);
  }
}

// ── 中式屋頂（正面看）：下緣兩端翹起，x0、x1 是屋簷寬，inset 是屋脊比屋簷縮進去多少 ──
function hipRoof(c: CanvasRenderingContext2D, x0: number, x1: number, yTop: number, yBot: number, col: string, dark: string, inset: number, flare = 6): void {
  c.save();
  c.beginPath();
  c.moveTo(x0 - 4, yBot - flare);
  c.quadraticCurveTo(x0 + 4, yBot, x0 + 14, yBot);
  c.lineTo(x1 - 14, yBot);
  c.quadraticCurveTo(x1 - 4, yBot, x1 + 4, yBot - flare);
  c.lineTo(x1 - inset, yTop);
  c.lineTo(x0 + inset, yTop);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.clip();
  // 一壟壟的筒瓦
  for (let x = x0 - 4; x < x1 + 4; x += 3) px(c, dark, Math.round(x), yTop, 1, yBot - yTop);
  px(c, 'rgba(255,255,255,0.2)', x0 - 4, yTop + 1, x1 - x0 + 8, 1);
  // 屋簷口（瓦當）
  px(c, dark, x0 - 4, yBot - 2, x1 - x0 + 8, 2);
  c.restore();
  // 兩端翹起的角
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(x0 - 5, yBot - flare - 2);
  c.lineTo(x0 + 2, yBot - 1);
  c.lineTo(x0 - 2, yBot - flare + 1);
  c.fill();
  c.beginPath();
  c.moveTo(x1 + 5, yBot - flare - 2);
  c.lineTo(x1 - 2, yBot - 1);
  c.lineTo(x1 + 2, yBot - flare + 1);
  c.fill();
}

// 斗拱：屋簷下一排青綠、藍色的彩繪
function brackets(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  px(c, '#2a3a4a', x0, y, x1 - x0, 4);
  for (let x = x0 + 1, k = 0; x < x1 - 2; x += 4, k += 1) px(c, k % 2 ? '#2f8a7a' : '#3a5fa8', x, y + 1, 3, 2);
}

// ── 地面（畫一次）──
export function paintKinmenGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1953);
  const W = KM.W * T;
  const hz = KM.horizon * T;
  // 天空
  const sky = c.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#7fb6e2');
  sky.addColorStop(1, '#e6eff0');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, hz);
  for (const [x, y, w] of [[60, 10, 46], [250, 18, 60], [470, 8, 40], [700, 14, 52]] as const) {
    px(c, 'rgba(255,255,255,0.75)', x, y, w, 4);
    px(c, 'rgba(255,255,255,0.55)', x + 8, y - 3, w - 18, 3);
  }
  // 對岸遠遠的山（很淡）
  c.fillStyle = '#b9c8d0';
  c.beginPath();
  c.moveTo(0, hz);
  for (let x = 0; x <= 36 * T; x += 8) c.lineTo(x, hz - 16 - Math.sin(x * 0.012) * 6 - Math.sin(x * 0.041) * 3);
  c.lineTo(36 * T, hz);
  c.fill();
  // 對岸的天際線剪影（只畫剪影，霧霧的灰藍）
  const sx1 = 33 * T;
  for (let x = 4; x < sx1; ) {
    const w = 6 + Math.floor(rand() * 10);
    const tall = rand() < 0.18;
    const h = tall ? 20 + Math.floor(rand() * 14) : 5 + Math.floor(rand() * 12);
    px(c, tall ? '#93a3b3' : '#a5b3c0', x, hz - h, w, h);
    if (tall && rand() < 0.5) px(c, '#93a3b3', x + Math.floor(w / 2) - 1, hz - h - 4, 2, 4);
    x += w + (rand() < 0.3 ? 4 + Math.floor(rand() * 10) : 0);
  }
  px(c, '#a9b6c2', 0, hz - 3, sx1, 3);
  // 太武山（東邊，花崗岩的山頭，灰綠色）
  c.fillStyle = '#8f9f86';
  c.beginPath();
  c.moveTo(29 * T, hz);
  for (let x = 29 * T; x <= W; x += 6) {
    const k = (x - 29 * T) / (W - 29 * T);
    const peak = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 40 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.13) * 1.5;
    c.lineTo(x, hz - 6 - peak * (k < 0.8 ? 1 : 1 - (k - 0.8) * 2));
  }
  c.lineTo(W, hz);
  c.fill();
  for (let i = 0; i < 50; i += 1) {
    const x = 33 * T + rand() * 20 * T;
    px(c, rand() < 0.5 ? '#b3b8aa' : '#a3ab98', Math.round(x), Math.round(hz - 8 - rand() * 28), 4 + Math.floor(rand() * 5), 2);
  }
  for (let i = 0; i < 60; i += 1) blob(c, 30 * T + rand() * 28 * T, hz - 3 - rand() * 10, 2 + rand() * 2, rand() < 0.5 ? '#77906a' : '#6a8460');

  // 海：遠的淡、近的深一點，閃閃的反光
  const sh = KM.shore * T;
  const landEdge = (y: number) => (34.2 + ((y - hz) / (sh - hz)) * 2.2) * T;
  const sea = c.createLinearGradient(0, hz, 0, sh);
  sea.addColorStop(0, '#8fb9c8');
  sea.addColorStop(1, '#4f93ab');
  c.fillStyle = sea;
  c.fillRect(0, hz, 37 * T, sh - hz);
  for (let i = 0; i < 220; i += 1) {
    const y = hz + 2 + rand() * (sh - hz - 4);
    px(c, `rgba(255,255,255,${0.25 + rand() * 0.3})`, Math.floor(rand() * 36 * T), Math.floor(y), 3 + Math.floor(rand() * 5), 1);
  }

  // 東北角：機場的陸地（乾乾的草地）、靠海一排礁石
  c.fillStyle = '#9fb06e';
  c.beginPath();
  c.moveTo(landEdge(hz), hz);
  c.lineTo(W, hz);
  c.lineTo(W, KM.promenade.y0 * T);
  c.lineTo(KM.landX * T - 6, KM.promenade.y0 * T);
  for (let y = sh; y >= hz; y -= 4) c.lineTo(landEdge(y) + Math.sin(y * 0.3) * 2, y);
  c.fill();
  for (let i = 0; i < 400; i += 1) px(c, rand() < 0.5 ? '#8fa262' : '#b0bf7e', Math.floor(36 * T + rand() * 22 * T), Math.floor(hz + rand() * 8 * T), 2, 1);
  for (let y = hz; y < KM.beachEnd * T; y += 5) blob(c, landEdge(Math.min(y, sh)) + 2 + rand() * 3, y, 2 + rand() * 2, rand() < 0.5 ? '#8a8578' : '#a39e90');
  // 跑道：灰色柏油、白色中線、兩端的白色斑馬（跑道頭）
  const rw = KM.runway;
  const rx0 = 37.2 * T;
  px(c, '#5c5f66', rx0, rw.y0 * T, W - rx0, (rw.y1 - rw.y0) * T);
  for (let i = 0; i < 300; i += 1) px(c, rand() < 0.5 ? '#54575e' : '#666970', Math.floor(rx0 + rand() * (W - rx0)), Math.floor(rw.y0 * T + rand() * (rw.y1 - rw.y0) * T), 2, 1);
  px(c, '#e8e8e8', rx0, rw.y0 * T + 1, W - rx0, 1);
  px(c, '#e8e8e8', rx0, rw.y1 * T - 2, W - rx0, 1);
  for (let x = rx0 + 16; x < W - 6; x += 18) px(c, '#f2f2f2', x, Math.round(((rw.y0 + rw.y1) / 2) * T), 9, 1);
  for (let k = 0; k < 5; k += 1) px(c, '#f2f2f2', rx0 + 3, rw.y0 * T + 3 + k * 4, 9, 2);
  // 滑行道、停機坪（水泥）
  const ap = KM.apron;
  px(c, '#6a6d74', 41.6 * T, rw.y1 * T, 1.4 * T, (ap.y0 - rw.y1) * T);
  px(c, '#e8c33a', 42.3 * T, rw.y1 * T, 1, (ap.y0 - rw.y1) * T);
  px(c, '#c6c4bc', 37.4 * T, ap.y0 * T, W - 37.4 * T, (ap.y1 - ap.y0) * T);
  for (let x = 37.4 * T; x < W; x += 24) px(c, '#b6b4ac', x, ap.y0 * T, 1, (ap.y1 - ap.y0) * T);
  for (let y = ap.y0 * T + 16; y < ap.y1 * T; y += 16) px(c, '#b6b4ac', 37.4 * T, y, W - 37.4 * T, 1);
  px(c, '#e8c33a', 38 * T, 9.5 * T, 9 * T, 1);
  px(c, '#e8c33a', 42.3 * T, ap.y0 * T, 1, 3.1 * T);
  // 航廈前的人行道
  px(c, '#d8d2c2', KM.landX * T - 6, ap.y1 * T, W - KM.landX * T + 6, (KM.promenade.y0 - ap.y1) * T);

  // 沙灘：濕濕的沙、乾的沙
  const bx1 = KM.landX * T;
  px(c, '#e2cf9e', 0, sh, bx1, (KM.beachEnd - KM.shore) * T);
  px(c, '#c9b585', 0, sh, bx1, 12);
  for (let i = 0; i < 700; i += 1) px(c, rand() < 0.5 ? '#d6c290' : '#ecdcae', Math.floor(rand() * bx1), Math.floor(sh + rand() * (KM.beachEnd - KM.shore) * T), 1, 1);
  for (let i = 0; i < 26; i += 1) px(c, '#f4efe2', Math.floor(rand() * bx1), Math.floor(sh + 16 + rand() * 30), 2, 1);

  // 濱海步道（花崗石板）＋靠沙灘那邊的矮牆
  const pr = KM.promenade;
  px(c, '#cfcabc', 0, pr.y0 * T, W, (pr.y1 - pr.y0) * T);
  for (let x = 0; x < W; x += 16) px(c, '#bab4a6', x, pr.y0 * T, 1, (pr.y1 - pr.y0) * T);
  px(c, '#bab4a6', 0, pr.y0 * T + 8, W, 1);
  px(c, '#a39d8f', 0, pr.y0 * T, bx1, 2);

  // 沿海公路
  const rd = KM.road;
  px(c, '#4f525a', 0, rd.y0 * T, W, (rd.y1 - rd.y0) * T);
  for (let i = 0; i < 900; i += 1) px(c, rand() < 0.5 ? '#474a52' : '#585b63', Math.floor(rand() * W), Math.floor(rd.y0 * T + rand() * (rd.y1 - rd.y0) * T), 2, 1);
  px(c, '#e8e8e8', 0, rd.y0 * T + 1, W, 1);
  px(c, '#e8e8e8', 0, rd.y1 * T - 2, W, 1);
  for (let x = 0; x < W; x += 24) px(c, '#e8c33a', x, Math.round(((rd.y0 + rd.y1) / 2) * T), 12, 1);
  for (const zx of [22.2, 49.6]) for (let x = zx * T; x < (zx + 1.8) * T; x += 6) px(c, '#eeeeee', Math.round(x), rd.y0 * T + 3, 3, (rd.y1 - rd.y0) * T - 6);
  brickPath(c, { x0: 0, y0: KM.walk.y0, x1: KM.W, y1: KM.walk.y1 });
  px(c, '#a39d8f', 0, KM.walk.y0 * T, W, 2);

  // 莒光樓一帶：草地、湖邊的花崗石步道
  const grass = (x0: number, y0: number, x1: number, y1: number) => {
    px(c, '#86a95a', x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    const n = Math.floor((x1 - x0) * (y1 - y0) * 5);
    for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? '#789c4e' : '#96b868', Math.floor(x0 * T + rand() * (x1 - x0) * T), Math.floor(y0 * T + rand() * (y1 - y0) * T), 2, 1);
  };
  grass(0, KM.walk.y1, 22.4, KM.lane.y0);
  const slab = (x0: number, y0: number, x1: number, y1: number, base = '#d4cfc2', line = '#bdb7a8') => {
    px(c, base, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    for (let y = y0 * T, row = 0; y < y1 * T; y += 8, row += 1) {
      px(c, line, x0 * T, Math.round(y), (x1 - x0) * T, 1);
      for (let x = x0 * T + (row % 2) * 8; x < x1 * T; x += 16) px(c, line, Math.round(x), Math.round(y), 1, 8);
    }
  };
  // 樓前的平台、湖邊一圈步道、通往公路的路
  slab(3.4, KM.tower.line - 0.4, 19.6, KM.lake.y0);
  slab(1.2, KM.lake.y0 - 0.4, 2.4, KM.lake.y1);
  slab(20.6, KM.lake.y0 - 0.4, 22.4, KM.lake.y1);
  slab(1.2, KM.lake.y1, 22.4, 28.9);
  slab(10.3, KM.walk.y1, 12.7, KM.tower.line - 0.4);
  // 莒光湖：深綠的水、花崗石的湖岸
  const lk = KM.lake;
  px(c, '#a39d8f', lk.x0 * T - 3, lk.y0 * T - 3, (lk.x1 - lk.x0) * T + 6, (lk.y1 - lk.y0) * T + 6);
  const water = c.createLinearGradient(0, lk.y0 * T, 0, lk.y1 * T);
  water.addColorStop(0, '#4a8a8a');
  water.addColorStop(1, '#3a7480');
  c.fillStyle = water;
  c.fillRect(lk.x0 * T, lk.y0 * T, (lk.x1 - lk.x0) * T, (lk.y1 - lk.y0) * T);
  px(c, '#2f5f66', lk.x0 * T, lk.y0 * T, (lk.x1 - lk.x0) * T, 2);
  // 湖邊的睡蓮
  for (const [x, y] of [[3.4, 25.6], [4.4, 25.9], [19.2, 25.5], [18.4, 25.9], [3.2, 22.6]] as const) {
    blob(c, x * T, y * T, 4, '#4f8a3c');
    px(c, '#f2a6c0', x * T - 1, y * T - 2, 2, 2);
  }

  // 模範街：花崗石條鋪的街、東邊的小廣場
  const st = KM.street;
  slab(22.4, KM.walk.y1, st.x0, st.y1, '#cdc7b8', '#b6b0a0');
  slab(st.x0, st.line, st.x1, st.y1, '#d6d0c0', '#bfb9a8');
  px(c, '#b3ac9b', st.x0 * T, st.line * T, (st.x1 - st.x0) * T, 3);
  slab(st.x1, KM.walk.y1, KM.W, KM.lane.y0, '#cdc7b8', '#b6b0a0');
  grass(st.x0, st.y1, st.x1, KM.lane.y0);
  slab(st.x0, st.y1, 25.2, KM.lane.y0, '#cdc7b8', '#b6b0a0');
  // 東西向的小巷
  slab(0, KM.lane.y0, KM.W, KM.lane.y1, '#d8d0bc', '#c2b9a2');

  // 閩南聚落：古厝後面的泥土地、前面的紅磚埕
  const vl = KM.village.line;
  px(c, '#c9b48c', 0, KM.lane.y1 * T, 31 * T, (KM.woods - KM.lane.y1) * T);
  for (let i = 0; i < 500; i += 1) px(c, rand() < 0.5 ? '#bba57c' : '#d4c09a', Math.floor(rand() * 31 * T), Math.floor(KM.lane.y1 * T + rand() * (KM.woods - KM.lane.y1) * T), 2, 1);
  const yd = KM.yard;
  px(c, '#b8604a', yd.x0 * T, vl * T, (yd.x1 - yd.x0) * T, (yd.y1 - yd.y0) * T);
  for (let y = vl * T; y < yd.y1 * T; y += 8) px(c, '#9a4a38', yd.x0 * T, Math.round(y), (yd.x1 - yd.x0) * T, 1);
  for (let y = vl * T, row = 0; y < yd.y1 * T; y += 8, row += 1) for (let x = yd.x0 * T + (row % 2) * 4; x < yd.x1 * T; x += 8) px(c, '#9a4a38', Math.round(x), Math.round(y), 1, 8);
  px(c, GRANITE_DARK, yd.x0 * T, yd.y1 * T, (yd.x1 - yd.x0) * T, 3);
  // 村口往田那邊的土路
  px(c, '#d8c8a2', 26 * T, KM.lane.y1 * T, 6 * T, (KM.woods - KM.lane.y1) * T);

  // 高粱田、牛吃草的草地
  const f = KM.field;
  grass(31, KM.lane.y1, KM.W, KM.woods);
  px(c, '#a07a52', f.x0 * T, f.y0 * T, (f.x1 - f.x0) * T, (f.y1 - f.y0) * T);
  for (let y = f.y0 * T + 4; y < f.y1 * T; y += 8) px(c, '#8a6644', f.x0 * T, y, (f.x1 - f.x0) * T, 2);
  grass(f.x0, f.y0, KM.pasture.x1, f.y1);

  // 最南邊的木麻黃林
  px(c, '#4a6a48', 0, KM.woods * T, W, (KM.H - KM.woods) * T);
  for (let i = 0; i < 360; i += 1) blob(c, rand() * W, KM.woods * T + 4 + rand() * 2.6 * T, 3 + rand() * 5, ['#3f5f40', '#557552', '#4a6a48'][Math.floor(rand() * 3)] ?? '#4a6a48');
}

// ── 莒光樓：白色的現代基座（欄杆、正面的台階）＋三層仿古樓閣（紅柱、黃瓦、彩繪斗拱、二樓的匾）──
const TOWER_W = 168;
const TOWER_H = 112;
function towerSprite(): HTMLCanvasElement {
  return cached('km-tower', TOWER_W, TOWER_H, (c) => {
    const w = TOWER_W;
    const h = TOWER_H;
    const cx = w / 2;
    // 基座（洗石子的白牆）＋正面的台階
    const baseTop = h - 20;
    px(c, '#e6e0d2', 8, baseTop, w - 16, 20);
    px(c, '#f4f0e6', 8, baseTop, w - 16, 2);
    for (let x = 14; x < w - 14; x += 14) px(c, '#d2cbbb', x, baseTop + 4, 8, 10);
    px(c, '#c8c1b0', 8, h - 3, w - 16, 3);
    for (let k = 0; k < 6; k += 1) {
      px(c, k % 2 ? '#dcd6c8' : '#cfc8b8', cx - 16 - k, baseTop + 2 + k * 3, 32 + k * 2, 3);
    }
    // 基座頂的白欄杆
    const rail = (x0: number, x1: number, y: number) => {
      px(c, '#f2eee4', x0, y, x1 - x0, 2);
      px(c, '#f2eee4', x0, y + 6, x1 - x0, 1);
      for (let x = x0; x <= x1 - 2; x += 5) px(c, '#e2dccc', x, y + 2, 2, 4);
    };
    // 一樓
    const f1b = baseTop;
    const f1t = f1b - 22;
    px(c, '#efe4cc', 28, f1t, w - 56, 22);
    for (let x = 30; x < w - 32; x += 12) {
      px(c, PILLAR, x, f1t, 3, 22);
      px(c, '#d04a3a', x, f1t, 1, 22);
    }
    // 一樓的格子門窗
    for (let x = 34; x < w - 34; x += 12) {
      px(c, '#9a2a22', x, f1t + 6, 7, 14);
      for (let k = 1; k < 7; k += 2) px(c, '#e0b070', x + k, f1t + 7, 1, 12);
      px(c, '#e0b070', x, f1t + 12, 7, 1);
    }
    px(c, '#2e2018', cx - 6, f1t + 6, 12, 16);
    px(c, '#9a2a22', cx - 5, f1t + 7, 10, 15);
    rail(10, w - 10, baseTop - 7);
    brackets(c, 28, w - 28, f1t - 2);
    hipRoof(c, 12, w - 12, f1t - 12, f1t + 1, GOLD_TILE, GOLD_DARK, 16);
    // 二樓（前面一道白欄杆的陽台，中間掛匾）
    const f2b = f1t - 9;
    const f2t = f2b - 18;
    px(c, '#efe4cc', 42, f2t, w - 84, 18);
    for (let x = 44; x < w - 44; x += 10) px(c, PILLAR, x, f2t, 3, 18);
    for (let x = 48; x < w - 48; x += 10) {
      px(c, '#9a2a22', x, f2t + 4, 5, 9);
      px(c, '#e0b070', x + 2, f2t + 5, 1, 7);
    }
    px(c, '#1f2a5a', cx - 17, f2t + 2, 34, 10);
    px(c, '#e8c060', cx - 17, f2t + 2, 34, 1);
    px(c, '#e8c060', cx - 17, f2t + 11, 34, 1);
    text(c, '莒光樓', cx, f2t + 7.2, '#f2d27a', `900 7px ${SERIF_TC}`);
    rail(36, w - 36, f2b - 6);
    brackets(c, 42, w - 42, f2t - 2);
    hipRoof(c, 28, w - 28, f2t - 10, f2t + 1, GOLD_TILE, GOLD_DARK, 14);
    // 三樓
    const f3b = f2t - 8;
    const f3t = f3b - 13;
    px(c, '#efe4cc', 56, f3t, w - 112, 13);
    for (let x = 58; x < w - 58; x += 10) px(c, PILLAR, x, f3t, 3, 13);
    for (let x = 62; x < w - 62; x += 10) px(c, '#9a2a22', x, f3t + 3, 5, 8);
    brackets(c, 56, w - 56, f3t - 2);
    // 頂層的歇山頂：屋脊兩端翹起、中間一顆寶珠
    hipRoof(c, 42, w - 42, f3t - 14, f3t + 1, GOLD_TILE, GOLD_DARK, 18, 7);
    const ry = f3t - 15;
    px(c, GOLD_DARK, 58, ry, w - 116, 3);
    c.fillStyle = GOLD_DARK;
    for (const s of [-1, 1]) {
      const ex = s < 0 ? 58 : w - 58;
      c.beginPath();
      c.moveTo(ex, ry + 3);
      c.quadraticCurveTo(ex + s * 4, ry + 1, ex + s * 6, ry - 5);
      c.lineTo(ex + s * 3, ry - 1);
      c.lineTo(ex - s * 2, ry);
      c.fill();
    }
    px(c, '#d84a2a', cx - 2, ry - 4, 4, 4);
    px(c, '#f2c94a', cx - 1, ry - 6, 2, 2);
  });
}
function drawTower(c: CanvasRenderingContext2D): void {
  blit(c, towerSprite(), KM.tower.x * T - TOWER_W / 2, KM.tower.line * T);
}
// 湖面上的倒影（上下顛倒、淡淡的、水波一條條晃）
function drawReflection(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const lk = KM.lake;
  const s = towerSprite();
  const axis = lk.y0 * T - 2;
  c.save();
  c.beginPath();
  c.rect(lk.x0 * T, lk.y0 * T, (lk.x1 - lk.x0) * T, (lk.y1 - lk.y0) * T);
  c.clip();
  c.globalAlpha = d.night ? 0.55 : 0.32;
  c.translate(0, axis * 2);
  c.scale(1, -1);
  c.drawImage(s, Math.round(KM.tower.x * T - TOWER_W / 2), Math.round(axis - TOWER_H + 6), TOWER_W, TOWER_H);
  c.restore();
  c.save();
  for (let k = 0; k < 14; k += 1) {
    const y = lk.y0 * T + 4 + ((k * 23) % ((lk.y1 - lk.y0) * T - 6));
    const x = lk.x0 * T + ((k * 71 + d.seconds * (5 + (k % 3) * 2)) % ((lk.x1 - lk.x0) * T - 14));
    px(c, `rgba(220,240,240,${0.25 + 0.2 * Math.sin(d.seconds * 1.5 + k)})`, Math.round(x), Math.round(y), 8 + (k % 3) * 3, 1);
  }
  c.restore();
}

// ── 模範街：一整排紅磚雙層拱廊街屋（騎樓的拱圈、二樓的拱窗、白色線腳、巴洛克山頭）──
const STREET_H = 88;
const UNIT_PX = KM.unit * T;
const SIGNS: Record<number, [string, string]> = {
  0: ['照相館', '#1f5fa8'],
  2: ['布莊', '#2a7a46'],
  3: ['理髮', '#1f5fa8'],
  5: ['雜貨', '#8a3aa8'],
  7: ['中藥', '#2a7a46'],
};
function streetSprite(): HTMLCanvasElement {
  const w = Math.round((KM.street.x1 - KM.street.x0) * T);
  const h = STREET_H;
  return cached('km-street', w, h, (c) => {
    const rand = seeded(1925);
    // 整排的紅磚牆
    bricks(c, 0, 20, w, h - 20);
    for (let k = 0; k < 8; k += 1) {
      const x0 = Math.round(k * UNIT_PX);
      const x1 = Math.round((k + 1) * UNIT_PX);
      const uw = x1 - x0;
      const ucx = x0 + uw / 2;
      // 山頭（女兒牆）：雙數間是巴洛克的弧形山頭＋圓徽，單數間是一排白欄杆
      if (k % 2 === 0) {
        c.fillStyle = BRICK;
        c.beginPath();
        c.moveTo(x0 + 4, 22);
        c.lineTo(x0 + 8, 12);
        c.quadraticCurveTo(ucx - 10, 12, ucx - 6, 4);
        c.lineTo(ucx + 6, 4);
        c.quadraticCurveTo(ucx + 10, 12, x1 - 8, 12);
        c.lineTo(x1 - 4, 22);
        c.fill();
        px(c, '#efe8d8', ucx - 6, 3, 12, 2);
        if (k === 0) {
          // 西端第一間的山頭寫街名
          px(c, '#efe8d8', ucx - 14, 8, 28, 11);
          px(c, '#1f4a8a', ucx - 13, 9, 26, 9);
          text(c, '模範街', ucx, 13.6, '#ffffff', `900 6px ${SERIF_TC}`);
        } else {
          blob(c, ucx, 13, 5, '#efe8d8');
          blob(c, ucx, 13, 3, k === 4 ? '#c8a040' : '#5a8a9a');
        }
        px(c, '#efe8d8', x0 + 6, 12, 4, 2);
        px(c, '#efe8d8', x1 - 10, 12, 4, 2);
      } else {
        px(c, '#efe8d8', x0 + 2, 14, uw - 4, 2);
        for (let x = x0 + 4; x < x1 - 4; x += 5) px(c, '#e2dccc', x, 16, 2, 5);
      }
      // 頂上的白色線腳、分隔的壁柱
      px(c, '#efe8d8', x0, 21, uw, 3);
      px(c, '#efe8d8', x0, 49, uw, 3);
      px(c, '#c2694e', x0, 24, 3, h - 26);
      px(c, 'rgba(255,230,210,0.25)', x0, 24, 1, h - 26);
      // 二樓：兩扇拱形窗（白框、綠色木百葉）
      for (const wx of [x0 + 9, x1 - 21]) {
        px(c, '#efe8d8', wx - 1, 29, 14, 18);
        blob(c, wx + 6, 30, 7, '#efe8d8');
        px(c, '#3f7a6a', wx + 1, 31, 10, 15);
        blob(c, wx + 6, 31, 5, '#3f7a6a');
        for (let y = 33; y < 46; y += 2) px(c, '#2f6050', wx + 1, y, 10, 1);
        px(c, '#efe8d8', wx + 6, 27, 1, 19);
      }
      // 騎樓：一個大拱圈，裡面暗暗的店面
      const ah = h - 54;
      const r = Math.floor((uw - 12) / 2);
      px(c, '#efe8d8', ucx - r - 2, 56 + r - 2, r * 2 + 4, ah - r);
      c.fillStyle = '#efe8d8';
      c.beginPath();
      c.arc(ucx, 56 + r, r + 2, Math.PI, 0);
      c.fill();
      c.fillStyle = '#3a2a22';
      c.beginPath();
      c.arc(ucx, 56 + r, r, Math.PI, 0);
      c.fill();
      px(c, '#3a2a22', ucx - r, 56 + r, r * 2, h - 56 - r - 2);
      // 拱心石
      px(c, '#efe8d8', ucx - 2, 53, 4, 4);
      // 騎樓深處的店面（暖暖的地板、牆）
      px(c, '#5a4232', ucx - r + 2, 62, r * 2 - 4, h - 66);
      px(c, '#7a5a42', ucx - r + 2, h - 8, r * 2 - 4, 6);
      const sign = SIGNS[k];
      if (sign) {
        // 一般的店：門板、木招牌
        px(c, '#6e4a2e', ucx - 8, h - 22, 16, 18);
        px(c, '#8a5a32', ucx - 7, h - 21, 6, 16);
        px(c, '#8a5a32', ucx + 1, h - 21, 6, 16);
        px(c, '#f4efe2', ucx - 11, 63, 22, 8);
        text(c, sign[0], ucx, 67.2, sign[1], `900 5px ${SERIF_TC}`, 'center', 20);
      }
      // 花崗石的柱腳
      px(c, GRANITE, x0, h - 4, 6, 4);
      px(c, GRANITE_DARK, x0, h - 4, 6, 1);
      if (rand() < 0.4) px(c, 'rgba(0,0,0,0.08)', x0 + 6, 26, uw - 8, 2);
    }
    // 最東邊的壁柱
    px(c, '#c2694e', w - 3, 24, 3, h - 26);
    px(c, GRANITE, w - 6, h - 4, 6, 4);
    // 三家小吃店的店面
    shopFront(c, SHOP_UNITS.porridge, '廣東粥', '#c62828', h);
    shopFront(c, SHOP_UNITS.candy, '貢糖', '#a8701e', h);
    shopFront(c, SHOP_UNITS.misua, '石蚵麵線', '#1f5fa8', h);
  });
}
function shopFront(c: CanvasRenderingContext2D, k: number, name: string, col: string, h: number): void {
  const x0 = Math.round(k * UNIT_PX);
  const ucx = x0 + UNIT_PX / 2;
  // 白底招牌（橫掛在拱圈裡）
  px(c, '#f6f2e6', ucx - 17, 61, 34, 9);
  px(c, col, ucx - 17, 61, 34, 1);
  px(c, col, ucx - 17, 69, 34, 1);
  text(c, name, ucx, 65.4, col, `900 ${name.length > 3 ? 6 : 7}px ${SERIF_TC}`, 'center', 32);
  // 白鐵的櫃檯
  px(c, '#9aa3b2', ucx - 17, h - 15, 34, 3);
  px(c, '#d6dae2', ucx - 17, h - 15, 34, 1);
  px(c, '#c9ccd6', ucx - 17, h - 12, 34, 9);
  if (k === SHOP_UNITS.porridge) {
    // 大鍋粥＋一籃油條
    px(c, '#5a5d66', ucx - 14, h - 19, 14, 4);
    px(c, '#f2ead8', ucx - 13, h - 19, 12, 1);
    px(c, '#c98a3c', ucx + 3, h - 17, 11, 2);
    for (let k2 = 0; k2 < 3; k2 += 1) px(c, '#e0a850', ucx + 4 + k2 * 3, h - 18, 2, 2);
  } else if (k === SHOP_UNITS.candy) {
    // 一盒盒的貢糖（紙包的花生糖）
    for (let k2 = 0; k2 < 5; k2 += 1) {
      px(c, k2 % 2 ? '#e8d4a0' : '#c62828', ucx - 15 + k2 * 6, h - 19, 5, 4);
      px(c, '#f6f2e6', ucx - 15 + k2 * 6, h - 18, 5, 1);
    }
  } else {
    // 麵線鍋＋晾著的白麵線
    px(c, '#5a5d66', ucx - 14, h - 19, 12, 4);
    px(c, '#c8a888', ucx - 13, h - 19, 10, 1);
    for (let k2 = 0; k2 < 4; k2 += 1) px(c, '#f6f4ec', ucx + 3 + k2 * 3, h - 18, 2, 3);
  }
}
// 紅燈籠掛在每兩間之間的壁柱上（不要擋到拱圈裡的招牌）
const streetLanterns = (): number[] => Array.from({ length: 7 }, (_, k) => unitX0(k + 1));
function drawStreetLanterns(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const x of streetLanterns()) drawLantern(c, Math.round(x * T) + 1, Math.round(KM.street.line * T - 35), '#d8382a', d.night);
}

// ── 尚義機場 ──
// 航廈：米白色的牆、中間一大片玻璃、紅瓦的閩南式屋頂（屋脊兩端燕尾翹起）、正面的站名
function terminalSprite(): HTMLCanvasElement {
  const t = KM.terminal;
  const w = Math.round((t.x1 - t.x0) * T);
  const h = 62;
  return cached('km-terminal', w, h, (c) => {
    const cx = w / 2;
    px(c, '#ece6da', 6, 24, w - 12, h - 26);
    px(c, '#d8d2c4', 6, h - 4, w - 12, 4);
    // 中間的玻璃帷幕、入口的自動門
    px(c, '#6f9fb8', cx - 54, 32, 108, h - 36);
    for (let x = cx - 54; x <= cx + 54; x += 12) px(c, '#e8e4dc', x, 32, 1, h - 36);
    px(c, '#e8e4dc', cx - 54, 44, 108, 1);
    px(c, 'rgba(255,255,255,0.35)', cx - 50, 34, 30, 2);
    px(c, '#3a4a58', cx - 12, h - 20, 24, 16);
    px(c, '#9ac0d4', cx - 11, h - 19, 10, 15);
    px(c, '#9ac0d4', cx + 1, h - 19, 10, 15);
    // 兩翼的窗
    for (const x of [12, 30, w - 42, w - 24]) {
      px(c, '#6f9fb8', x, 36, 12, 14);
      px(c, '#e8e4dc', x + 6, 36, 1, 14);
    }
    // 屋頂
    c.fillStyle = ROOF_RED;
    c.beginPath();
    c.moveTo(0, 27);
    c.lineTo(20, 10);
    c.lineTo(w - 20, 10);
    c.lineTo(w, 27);
    c.fill();
    for (let x = 4; x < w - 4; x += 3) px(c, 'rgba(0,0,0,0.12)', x, 12, 1, 14);
    px(c, ROOF_DARK, 0, 25, w, 3);
    // 屋脊＋燕尾
    px(c, ROOF_DARK, 18, 8, w - 36, 3);
    for (const s of [-1, 1]) {
      const ex = s < 0 ? 18 : w - 18;
      c.fillStyle = ROOF_DARK;
      c.beginPath();
      c.moveTo(ex, 11);
      c.quadraticCurveTo(ex + s * 6, 9, ex + s * 9, 1);
      c.lineTo(ex + s * 6, 6);
      c.lineTo(ex + s * 7, 0);
      c.lineTo(ex + s * 3, 7);
      c.lineTo(ex - s * 2, 8);
      c.fill();
    }
    // 站名
    px(c, '#f6f2e8', cx - 46, 14, 92, 15);
    text(c, '金門尚義機場', cx, 19.5, '#8a2a1e', `900 8px ${SERIF_TC}`);
    text(c, 'KINMEN SHANGYI AIRPORT', cx, 26, '#3a3d45', `700 4px ${FONT_TC}`);
  });
}
// 塔台
function drawControlTower(c: CanvasRenderingContext2D, night: boolean): void {
  const cx = Math.round(57.2 * T);
  const by = Math.round(KM.terminal.line * T - 2);
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 3);
  px(c, '#e6e2d8', cx - 5, by - 52, 10, 52);
  px(c, '#cfcabe', cx + 3, by - 52, 2, 52);
  for (let y = by - 46; y < by - 4; y += 10) px(c, '#6f9fb8', cx - 2, y, 4, 4);
  px(c, '#d8d4ca', cx - 10, by - 56, 20, 4);
  px(c, night ? '#bfe8d0' : '#4a8a8a', cx - 9, by - 64, 18, 8);
  for (let x = cx - 9; x < cx + 9; x += 4) px(c, '#2a3a3a', x, by - 64, 1, 8);
  px(c, '#3a3d45', cx - 10, by - 66, 20, 2);
  px(c, '#3a3d45', cx, by - 72, 1, 6);
  px(c, night ? '#ff4a3a' : '#c82a2a', cx - 1, by - 73, 3, 2);
}
// 停機坪上的高翼螺旋槳客機（側面、機頭朝西；白色機身、一條青色的線，不畫航空公司的標誌）
const PLANE_W = 120;
const PLANE_H = 42;
function planeSprite(): HTMLCanvasElement {
  return cached('km-plane', PLANE_W, PLANE_H, (c) => {
    const y0 = 20;
    // 機身
    c.fillStyle = '#f4f4f2';
    c.beginPath();
    c.moveTo(14, y0 + 12);
    c.quadraticCurveTo(2, y0 + 11, 4, y0 + 6);
    c.quadraticCurveTo(8, y0, 20, y0);
    c.lineTo(96, y0);
    c.lineTo(116, y0 + 2);
    c.lineTo(116, y0 + 5);
    c.lineTo(96, y0 + 13);
    c.lineTo(14, y0 + 13);
    c.fill();
    px(c, '#d6d8dc', 10, y0 + 11, 88, 2);
    px(c, '#2a9a9a', 8, y0 + 8, 92, 2);
    // 窗、駕駛艙
    for (let x = 26; x < 92; x += 5) px(c, '#3a4a5a', x, y0 + 4, 2, 2);
    px(c, '#2a3440', 7, y0 + 2, 7, 3);
    px(c, '#c8ccd2', 30, y0 + 3, 4, 7);
    // T 字尾翼
    c.fillStyle = '#f4f4f2';
    c.beginPath();
    c.moveTo(96, y0);
    c.lineTo(106, y0 - 18);
    c.lineTo(114, y0 - 18);
    c.lineTo(116, y0 + 2);
    c.fill();
    px(c, '#2a9a9a', 106, y0 - 14, 9, 3);
    px(c, '#e2e4e8', 100, y0 - 20, 20, 3);
    // 高單翼（從機身頂伸出去，側面只看到一條）＋發動機、螺旋槳
    px(c, '#e2e4e8', 40, y0 - 3, 34, 4);
    px(c, '#b8bcc2', 40, y0, 34, 1);
    px(c, '#e8eaee', 42, y0 + 1, 18, 6);
    px(c, '#9aa0a8', 42, y0 + 6, 18, 1);
    px(c, '#3a3d45', 40, y0 + 2, 3, 3);
    for (const [dx, dy] of [[0, -10], [0, 8], [-1, -3]] as const) px(c, '#2a2c32', 40 + dx, y0 + 3 + Math.min(dy, 0), 1, Math.abs(dy));
    // 起落架
    px(c, '#3a3d45', 14, y0 + 13, 2, 4);
    px(c, '#15171f', 13, y0 + 16, 4, 4);
    px(c, '#c8ccd2', 54, y0 + 11, 14, 4);
    px(c, '#15171f', 56, y0 + 15, 5, 5);
    px(c, '#15171f', 62, y0 + 15, 5, 5);
  });
}
function drawParkedPlane(c: CanvasRenderingContext2D): void {
  const x = 36.9 * T;
  const by = 9.7 * T;
  px(c, 'rgba(0,0,0,0.18)', x + 8, by - 2, PLANE_W - 14, 4);
  blit(c, planeSprite(), x, by);
  // 登機梯
  const sx = x + 98;
  for (let k = 0; k < 5; k += 1) px(c, '#9aa0a8', sx - k * 2, by - 18 + k * 3, 6, 1);
  px(c, '#6a7080', sx + 4, by - 20, 1, 18);
  // 機頭旁的輪擋、地勤車
  px(c, '#e8c33a', x + 12, by - 1, 4, 2);
  px(c, '#f2f2f2', x - 6, by - 10, 14, 7);
  px(c, '#e8a020', x - 6, by - 10, 14, 2);
  px(c, '#15171f', x - 4, by - 3, 3, 3);
  px(c, '#15171f', x + 4, by - 3, 3, 3);
}
// 偶爾有一架從跑道東邊滑行、加速，往西拉起來飛過海面（用時間算）
function drawDepartingPlane(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cycle = 210;
  const t = d.seconds % cycle;
  if (t > 40) return;
  const roll = Math.min(t, 18);
  const x = 59 - (roll * roll) / 18 - Math.max(0, t - 18) * 2.4;
  const lift = t > 18 ? (t - 18) * 0.42 : 0;
  const cx = x * T;
  const by = (KM.runway.y0 + 1.05 - lift) * T;
  c.save();
  c.beginPath();
  c.rect(0, 0, KM.W * T, KM.shore * T);
  c.clip();
  if (lift > 0) px(c, 'rgba(0,0,0,0.15)', Math.round(cx + lift * 6), Math.round((KM.runway.y0 + 1.1) * T + lift * 4), 30, 2);
  c.translate(Math.round(cx), Math.round(by));
  c.scale(0.5, 0.5);
  c.rotate(lift > 0 ? 0.08 : 0);
  c.drawImage(planeSprite(), 0, -PLANE_H, PLANE_W, PLANE_H);
  // 轉動的螺旋槳
  px(c, `rgba(60,60,70,${0.4 + 0.3 * Math.sin(d.seconds * 40)})`, 38, -PLANE_H + 10, 2, 22);
  c.restore();
  if (d.night) glow(c, cx + 2, by - 10, 8, '255, 80, 80', 0.6);
}
// 機場的圍籬
function drawAirportFence(c: CanvasRenderingContext2D): void {
  const y = Math.round((KM.apron.y1 + 0.15) * T);
  const x0 = Math.round(KM.landX * T);
  const x1 = Math.round(KM.terminal.x0 * T);
  for (let x = x0; x <= x1; x += 8) px(c, '#6a6f78', x, y - 10, 1, 10);
  px(c, '#8a9098', x0, y - 10, x1 - x0, 1);
  for (let x = x0; x < x1; x += 2) px(c, 'rgba(120,126,136,0.5)', x, y - 9 + (x % 4 === 0 ? 0 : 1), 1, 8);
}
// 跑道邊燈
const RUNWAY_LIGHTS: [number, number][] = [];
for (let x = 37.8; x < KM.W; x += 2.2) {
  RUNWAY_LIGHTS.push([x, KM.runway.y0 - 0.05]);
  RUNWAY_LIGHTS.push([x, KM.runway.y1 + 0.05]);
}
function drawRunwayLights(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const [x, y] of RUNWAY_LIGHTS) {
    px(c, d.night ? '#fff2b0' : '#d8d2b0', Math.round(x * T), Math.round(y * T) - 1, 2, 2);
    if (d.night) glow(c, x * T + 1, y * T, 5, '255, 230, 150', 0.7);
  }
  // 跑道頭的閃光燈（一閃一閃往跑道跑）
  if (d.night) {
    const k = Math.floor(d.seconds * 6) % 5;
    glow(c, (KM.W - 0.4) * T, (KM.runway.y0 + 0.3 + k * 0.25) * T, 7, '255, 255, 255', 0.9);
  }
}

// ── 海：下錨的小漁船（晚上點漁火）──
const BOATS: [number, number][] = [[5.4, 5.4], [15.6, 6.8], [26.4, 4.8]];
function drawBoat(c: CanvasRenderingContext2D, x: number, y: number, k: number, d: DrawCtx): void {
  const bob = Math.round(Math.sin(d.seconds * 1.2 + k * 2) * 1);
  const cx = Math.round(x * T);
  const by = Math.round(y * T) + bob;
  px(c, 'rgba(30,60,80,0.3)', cx - 13, by + 1, 26, 2);
  c.fillStyle = k % 2 ? '#2a6aa8' : '#c8402e';
  c.beginPath();
  c.moveTo(cx - 14, by - 6);
  c.lineTo(cx + 14, by - 7);
  c.lineTo(cx + 10, by);
  c.lineTo(cx - 11, by);
  c.fill();
  px(c, '#f4f0e6', cx - 14, by - 7, 28, 2);
  px(c, '#e8e2d2', cx - 2, by - 14, 10, 7);
  px(c, '#3a4a5a', cx, by - 12, 3, 3);
  px(c, '#3a3d45', cx - 7, by - 22, 1, 15);
  px(c, d.night ? '#fff6c8' : '#e8e2c8', cx - 9, by - 22, 5, 3);
  if (d.night) glow(c, cx - 7, by - 20, 12, '255, 240, 180', 0.8);
}

// 浪打上沙灘：白色的浪花一條會前後推（用時間算）
function drawShoreFoam(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const y0 = KM.shore * T;
  const push = Math.sin(d.seconds * 0.9) * 3;
  for (let x = 0; x < 35.4 * T; x += 6) {
    const yy = y0 - 2 + push + Math.sin(x * 0.05 + d.seconds) * 1.5;
    px(c, 'rgba(255,255,255,0.85)', Math.round(x), Math.round(yy), 6, 2);
    px(c, 'rgba(255,255,255,0.35)', Math.round(x), Math.round(yy - 3), 6, 1);
  }
}

// 田邊的木頭矮籬笆
function drawFieldFence(c: CanvasRenderingContext2D, y: number): void {
  const by = Math.round(y * T);
  const x0 = Math.round(KM.field.x0 * T);
  const x1 = Math.round(KM.field.x1 * T);
  for (let x = x0; x <= x1; x += 12) {
    px(c, '#6a4a2e', x, by - 9, 2, 9);
    px(c, '#8a6a44', x, by - 9, 1, 9);
  }
  px(c, '#8a6a44', x0, by - 7, x1 - x0 + 2, 1);
  px(c, '#8a6a44', x0, by - 3, x1 - x0 + 2, 1);
}
function drawFieldSides(c: CanvasRenderingContext2D): void {
  for (const xt of [KM.field.x0, KM.field.x1]) {
    const x = Math.round(xt * T);
    for (let y = KM.field.y0 * T; y <= KM.field.y1 * T; y += 10) px(c, '#6a4a2e', x, Math.round(y) - 8, 2, 8);
    px(c, '#8a6a44', x, KM.field.y0 * T - 7, 2, (KM.field.y1 - KM.field.y0) * T);
  }
}

// ── 沙灘：軌條砦（反登陸樁）——生鏽的鐵軌一根根斜插在沙裡、尖端朝海 ──
function drawStakes(c: CanvasRenderingContext2D): void {
  const rand = seeded(1958);
  for (let row = 0; row < 3; row += 1) {
    const y = KM.shore + 0.45 + row * 0.5;
    for (let x = 0.6 + (row % 2) * 0.55; x < KM.landX - 0.6; x += 1.1) {
      if (row > 0 && x > 28.8 && x < 34.8) continue;
      const bx = Math.round(x * T + (rand() - 0.5) * 3);
      const by = Math.round(y * T + (rand() - 0.5) * 2);
      const len = 12 + Math.floor(rand() * 4);
      px(c, 'rgba(0,0,0,0.18)', bx - 1, by, 7, 2);
      px(c, '#9a958a', bx - 2, by - 1, 5, 3);
      for (let k = 0; k < len; k += 1) {
        const xx = bx - Math.round(k * 0.45);
        const yy = by - 1 - k;
        px(c, k % 5 === 2 ? '#5a2a18' : '#7a3a22', xx, yy, 2, 1);
        px(c, '#a85a34', xx, yy, 1, 1);
      }
    }
  }
}
// 海邊的碉堡（水泥、射口、頂上長草）
function drawBunker(c: CanvasRenderingContext2D): void {
  const cx = Math.round(32 * T);
  const by = Math.round(11.05 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 38, by - 1, 76, 4);
  c.fillStyle = '#9a978a';
  c.beginPath();
  c.moveTo(cx - 36, by);
  c.lineTo(cx - 32, by - 20);
  c.quadraticCurveTo(cx, by - 30, cx + 32, by - 20);
  c.lineTo(cx + 36, by);
  c.fill();
  px(c, '#b3b0a2', cx - 30, by - 21, 60, 2);
  for (let x = cx - 32; x < cx + 32; x += 9) px(c, 'rgba(0,0,0,0.08)', x, by - 18, 1, 18);
  // 斑駁的迷彩
  for (const [dx, dy, r, col] of [[-20, -10, 6, '#7a8a5a'], [8, -14, 5, '#8a7a5a'], [22, -7, 5, '#6a7a52']] as const) blob(c, cx + dx, by + dy, r, col);
  px(c, '#1a1a18', cx - 18, by - 13, 36, 4);
  px(c, '#3a3a36', cx - 18, by - 9, 36, 1);
  px(c, '#2a2a26', cx - 6, by - 8, 12, 8);
  for (const [dx, r] of [[-14, 4], [-4, 5], [8, 4], [18, 3]] as const) blob(c, cx + dx, by - 25 + Math.abs(dx) * 0.15, r, '#6a8a4a');
}

// ── 風獅爺：站著、披紅披風；kind 0 灰色花崗石、1 彩繪、2 小小的老風獅（咬著劍）──
function drawWindLion(c: CanvasRenderingContext2D, x: number, y: number, kind: 0 | 1 | 2): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const s = kind === 2 ? 0.8 : 1;
  const body = kind === 1 ? '#d8a050' : kind === 2 ? '#8a8578' : '#b8b2a4';
  const dark = kind === 1 ? '#a8702e' : kind === 2 ? '#6a6658' : '#958f80';
  const mane = kind === 1 ? '#4a7ab8' : dark;
  const S = (v: number) => Math.round(v * s);
  // 石座
  px(c, 'rgba(0,0,0,0.22)', cx - S(11), by - 1, S(22), 3);
  px(c, '#9a958a', cx - S(10), by - S(7), S(20), S(7));
  px(c, '#b8b2a6', cx - S(10), by - S(7), S(20), 1);
  if (kind === 0) {
    px(c, '#c62828', cx - 6, by - 5, 12, 3);
  }
  const fb = by - S(7);
  // 兩條後腿、身體（直立）
  px(c, body, cx - S(6), fb - S(8), S(4), S(8));
  px(c, body, cx + S(2), fb - S(8), S(4), S(8));
  px(c, dark, cx - S(7), fb - 2, S(6), 2);
  px(c, dark, cx + S(1), fb - 2, S(6), 2);
  px(c, body, cx - S(6), fb - S(22), S(12), S(15));
  px(c, dark, cx + S(4), fb - S(22), S(2), S(15));
  // 肚子上的花紋、兩隻前爪貼在胸前
  px(c, dark, cx - S(2), fb - S(14), S(4), 1);
  px(c, body, cx - S(8), fb - S(18), S(3), S(8));
  px(c, body, cx + S(5), fb - S(18), S(3), S(8));
  // 紅披風
  c.fillStyle = '#d02a22';
  c.beginPath();
  c.moveTo(cx - S(8), fb - S(22));
  c.lineTo(cx + S(8), fb - S(22));
  c.lineTo(cx + S(10), fb - S(9));
  c.lineTo(cx + S(4), fb - S(11));
  c.lineTo(cx, fb - S(8));
  c.lineTo(cx - S(4), fb - S(11));
  c.lineTo(cx - S(10), fb - S(9));
  c.fill();
  px(c, '#f2c94a', cx - S(8), fb - S(22), S(16), 1);
  // 大頭：鬃毛一圈捲、圓眼、張大的嘴
  const hy = fb - S(30);
  blob(c, cx, hy, S(9), mane);
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    blob(c, cx + Math.cos(a) * S(8), hy + Math.sin(a) * S(8), S(2.5), mane);
  }
  blob(c, cx, hy + 1, S(6.5), body);
  px(c, '#f4f0e6', cx - S(5), hy - S(3), S(4), S(3));
  px(c, '#f4f0e6', cx + S(1), hy - S(3), S(4), S(3));
  px(c, '#15171f', cx - S(3), hy - S(2), S(2), S(2));
  px(c, '#15171f', cx + S(2), hy - S(2), S(2), S(2));
  px(c, dark, cx - 1, hy, S(3), S(2));
  px(c, '#7a1e18', cx - S(4), hy + S(3), S(8), S(3));
  px(c, '#f4f0e6', cx - S(4), hy + S(3), S(8), 1);
  if (kind === 1) px(c, '#e84a3a', cx - S(2), hy + S(5), S(4), S(2));
  if (kind === 2) {
    // 嘴裡咬著一把劍
    px(c, '#c8ccd2', cx - 9, hy + 3, 18, 1);
    px(c, '#8a5a32', cx + 7, hy + 2, 3, 3);
  }
}

// ── 木麻黃（細長、一層層下垂的針狀葉，灰綠色）──
function drawCasuarina(c: CanvasRenderingContext2D, x: number, y: number, tall = 1): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const h = Math.round(44 * tall);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by - 1, 18, 3);
  px(c, '#5a4636', cx - 1, by - h + 6, 3, h - 6);
  px(c, '#6e5846', cx - 1, by - h + 6, 1, h - 6);
  const rand = seeded(Math.round(x * 31 + y * 7));
  for (let k = 0; k < 6; k += 1) {
    const yy = by - h + 4 + k * 6;
    const half = 3 + k * 1.6;
    c.fillStyle = k % 2 ? '#4f6e4c' : '#5f7e58';
    c.beginPath();
    c.moveTo(cx + 1, yy - 4);
    c.lineTo(cx + 1 + half + 2, yy + 6);
    c.lineTo(cx + 1 - half - 2, yy + 6);
    c.fill();
    for (let j = 0; j < 4; j += 1) px(c, '#3f5a3e', Math.round(cx - half + rand() * half * 2), yy + 4 + Math.floor(rand() * 3), 1, 3);
  }
  px(c, '#6a8a62', cx, by - h, 2, 4);
}

// ── 閩南古厝：燕尾脊紅瓦、出磚入石的牆（下半截花崗石、上半截紅磚）、凹壽的大門和門聯、石窗 ──
function swallowRidge(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, tail: number): void {
  // 屋脊中間微微下凹，兩端翹成分叉的燕尾
  c.strokeStyle = ROOF_DARK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x0, y);
  c.quadraticCurveTo((x0 + x1) / 2, y + 2, x1, y);
  c.stroke();
  px(c, '#e8dcc0', Math.round(x0 + 4), Math.round(y + 1), Math.round(x1 - x0 - 8), 1);
  c.fillStyle = ROOF_DARK;
  for (const s of [-1, 1]) {
    const ex = s < 0 ? x0 : x1;
    c.beginPath();
    c.moveTo(ex + s * -2, y + 2);
    c.quadraticCurveTo(ex + s * (tail * 0.6), y + 1, ex + s * tail, y - tail * 0.9);
    c.lineTo(ex + s * (tail * 0.55), y - tail * 0.25);
    c.lineTo(ex + s * (tail * 0.75), y - tail * 0.95);
    c.lineTo(ex + s * (tail * 0.3), y - 1);
    c.lineTo(ex + s * -2, y - 2);
    c.fill();
  }
}
function houseSprite(i: number): HTMLCanvasElement {
  const hs = KM.houses[i] ?? KM.houses[0];
  const w = Math.round((hs.x1 - hs.x0) * T);
  const big = i === 1;
  const h = big ? 74 : 64;
  return cached(`km-house-${i}`, w, h, (c) => {
    const cx = w / 2;
    const wallTop = big ? 36 : 30;
    // 牆：下半截花崗石、上半截紅磚（出磚入石）
    bricks(c, 3, wallTop, w - 6, h - wallTop);
    granite(c, 3, h - 16, w - 6, 16);
    // 兩邊的白色壁堵、山牆邊的花崗石柱
    px(c, GRANITE, 3, wallTop, 5, h - wallTop);
    px(c, GRANITE, w - 8, wallTop, 5, h - wallTop);
    px(c, GRANITE_DARK, 7, wallTop, 1, h - wallTop);
    px(c, GRANITE_DARK, w - 8, wallTop, 1, h - wallTop);
    // 屋簷下的彩繪水車堵（一條白底藍綠的帶子）
    px(c, '#efe8d8', 3, wallTop, w - 6, 5);
    for (let x = 8; x < w - 8; x += 8) {
      px(c, '#3a7a8a', x, wallTop + 1, 4, 3);
      px(c, '#c84a3a', x + 4, wallTop + 2, 2, 1);
    }
    // 凹壽的大門：花崗石門框、黑色門板、紅色門聯和橫批
    const dw = big ? 22 : 16;
    px(c, '#9a4a38', cx - dw / 2 - 6, wallTop + 6, dw + 12, h - wallTop - 6);
    px(c, GRANITE, cx - dw / 2 - 2, wallTop + 9, dw + 4, h - wallTop - 9);
    px(c, '#2a2220', cx - dw / 2, wallTop + 13, dw, h - wallTop - 13);
    px(c, '#4a2a22', cx - 1, wallTop + 13, 2, h - wallTop - 13);
    for (const s of [-1, 1]) {
      px(c, '#d02a22', cx + s * (dw / 2 + 4) - (s < 0 ? 3 : 0), wallTop + 14, 3, h - wallTop - 20);
      px(c, '#f2c94a', cx + s * (dw / 2 + 4) - (s < 0 ? 3 : 0) + 1, wallTop + 16, 1, 1);
      px(c, '#f2c94a', cx + s * (dw / 2 + 4) - (s < 0 ? 3 : 0) + 1, wallTop + 20, 1, 1);
    }
    px(c, '#d02a22', cx - dw / 2, wallTop + 9, dw, 3);
    px(c, '#f2d060', cx - 1, wallTop + 15, 2, 2);
    // 兩邊的石窗（直條的窗櫺）
    for (const wx of [Math.round(cx - dw / 2 - 20), Math.round(cx + dw / 2 + 8)]) {
      if (wx < 9 || wx + 12 > w - 9) continue;
      px(c, GRANITE, wx - 1, wallTop + 12, 14, 14);
      px(c, '#2a2220', wx + 1, wallTop + 14, 10, 10);
      for (let k = 2; k < 10; k += 3) px(c, GRANITE, wx + 1 + k, wallTop + 14, 1, 10);
    }
    // 紅瓦屋頂（正面的斜坡）
    const roofTop = big ? 20 : 16;
    c.fillStyle = ROOF_RED;
    c.beginPath();
    c.moveTo(0, wallTop + 2);
    c.lineTo(5, roofTop);
    c.lineTo(w - 5, roofTop);
    c.lineTo(w, wallTop + 2);
    c.fill();
    for (let x = 2; x < w - 2; x += 3) px(c, 'rgba(0,0,0,0.13)', x, roofTop + 1, 1, wallTop - roofTop);
    px(c, ROOF_DARK, 0, wallTop, w, 2);
    swallowRidge(c, 9, w - 9, roofTop - 1, big ? 18 : 14);
    // 屋脊中間的裝飾（剪黏的寶塔）
    if (big) {
      px(c, '#3a8a7a', cx - 3, roofTop - 6, 6, 4);
      px(c, '#f2c94a', cx - 1, roofTop - 9, 2, 3);
    }
  });
}
// 得月樓：四層的槍樓（灰白色、轉角的隅石、上兩層四面圓圓的槍孔、頂上的女兒牆）
const DEYUE_H = 128;
function deyueSprite(): HTMLCanvasElement {
  const w = Math.round((KM.deyue.x1 - KM.deyue.x0) * T);
  const h = DEYUE_H;
  return cached('km-deyue', w, h, (c) => {
    const cx = w / 2;
    const top = 14;
    px(c, '#ddd8cc', 6, top, w - 12, h - top);
    px(c, '#c8c2b4', w - 14, top, 8, h - top);
    // 轉角的隅石
    for (let y = top; y < h; y += 8) {
      px(c, '#efebe0', 6, y, 6, 4);
      px(c, '#b8b2a4', w - 12, y + 4, 6, 4);
    }
    // 樓層的線腳
    for (const y of [top + 28, top + 56, top + 84]) px(c, '#efebe0', 4, y, w - 8, 3);
    granite(c, 6, h - 12, w - 12, 12);
    // 一、二樓：小小的拱窗
    for (const fy of [top + 62, top + 90]) {
      for (const wx of [cx - 18, cx + 8]) {
        px(c, '#efebe0', wx - 1, fy, 12, 16);
        px(c, '#3a4a58', wx + 1, fy + 3, 8, 12);
        blob(c, wx + 5, fy + 3, 4, '#3a4a58');
      }
    }
    // 三、四樓：圓槍孔、方窗
    for (const fy of [top + 8, top + 36]) {
      px(c, '#3a4a58', cx - 5, fy + 4, 10, 12);
      px(c, '#efebe0', cx - 6, fy + 3, 12, 1);
      for (const gx of [cx - 18, cx + 15]) blob(c, gx, fy + 10, 3, '#2a2a2a');
    }
    // 頂上的女兒牆和樓名
    px(c, '#efebe0', 2, top - 4, w - 4, 6);
    for (let x = 4; x < w - 4; x += 6) px(c, '#efebe0', x, top - 10, 3, 6);
    px(c, '#efebe0', 2, top - 12, w - 4, 2);
    px(c, '#c8c2b4', cx - 14, top + 1, 28, 8);
    text(c, '得月樓', cx, top + 5.2, '#5a3a2a', `900 6px ${SERIF_TC}`);
  });
}

// 古厝屋脊上的鳥：喜鵲（黑白長尾巴）、戴勝（橘色羽冠、黑白條紋的翅膀）；偶爾跳一下
function drawBirds(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const hop = (k: number) => (Math.floor(d.seconds * 0.7 + k * 1.7) % 6 === 0 ? 2 : 0);
  const h1 = KM.houses[1] ?? KM.houses[0];
  const roofY = KM.village.line * T - 74 + 19;
  // 喜鵲
  const mx = Math.round((h1.x0 + 1.2) * T);
  const my = roofY - hop(0);
  px(c, '#15171f', mx, my - 5, 6, 4);
  px(c, '#f4f4f4', mx + 2, my - 3, 3, 2);
  px(c, '#15171f', mx + 5, my - 7, 3, 3);
  px(c, '#15171f', mx - 6, my - 4, 7, 1);
  px(c, '#2a4a8a', mx - 6, my - 4, 3, 1);
  px(c, '#15171f', mx + 1, my - 1, 1, 2);
  // 戴勝
  const h2 = KM.houses[2] ?? KM.houses[0];
  const hx = Math.round((h2.x0 + 3.2) * T);
  const hy = KM.village.line * T - 64 + 15 - hop(3);
  px(c, '#d89a5a', hx, hy - 5, 6, 4);
  px(c, '#15171f', hx - 3, hy - 4, 4, 2);
  px(c, '#f4f4f4', hx - 2, hy - 4, 1, 2);
  px(c, '#d89a5a', hx + 4, hy - 8, 3, 3);
  px(c, '#e8a050', hx + 3, hy - 11, 4, 3);
  px(c, '#15171f', hx + 4, hy - 12, 2, 1);
  px(c, '#3a3a3a', hx + 7, hy - 7, 3, 1);
  px(c, '#3a3a3a', hx + 2, hy - 1, 1, 2);
}

// 古井（花崗石井欄）
function drawWell(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by - 1, 20, 3);
  granite(c, cx - 9, by - 10, 18, 10);
  px(c, '#2a3a40', cx - 7, by - 12, 14, 3);
  px(c, '#efebe0', cx - 9, by - 12, 18, 2);
  px(c, '#6a4a2e', cx - 8, by - 20, 1, 9);
  px(c, '#6a4a2e', cx + 7, by - 20, 1, 9);
  px(c, '#6a4a2e', cx - 8, by - 21, 16, 2);
}

// ── 高粱：一排排綠葉、頂上一穗穗紅褐色的高粱 ──
function drawSorghumRow(c: CanvasRenderingContext2D, y: number, d: DrawCtx): void {
  const by = Math.round(y * T);
  const rand = seeded(Math.round(y * 100));
  for (let x = KM.pasture.x1 + 0.3; x < KM.field.x1 - 0.2; x += 0.3 + rand() * 0.18) {
    const cx = Math.round(x * T);
    const hgt = 13 + Math.floor(rand() * 5);
    const sway = Math.round(Math.sin(d.seconds * 1.1 + x * 0.5 + y) * 1.2);
    px(c, '#4f7a34', cx, by - hgt, 1, hgt);
    px(c, rand() < 0.5 ? '#6a9a44' : '#5a8a3a', cx - 3, by - 7 - Math.floor(rand() * 3), 3, 1);
    px(c, '#6a9a44', cx + 1, by - 10 - Math.floor(rand() * 2), 3, 1);
    // 一穗高粱：紅褐色、往一邊垂
    const hx = cx + sway;
    px(c, '#8a321e', hx - 1, by - hgt - 4, 3, 5);
    px(c, '#b04a26', hx - 1, by - hgt - 4, 2, 2);
    px(c, '#8a321e', hx + 1, by - hgt - 1, 2, 2);
  }
}
// 黃牛（慢慢走、低頭吃草）
function drawCow(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const span = KM.pasture.x1 - KM.pasture.x0 - 2.4;
  const t = (d.seconds * 0.02 + k * 0.37) % 2;
  const dir = t < 1 ? 1 : -1;
  const x = KM.pasture.x0 + 1.2 + (t < 1 ? t : 2 - t) * span;
  const y = KM.field.y0 + 2 + k * 2.4;
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const graze = Math.floor(d.seconds * 0.5 + k) % 3 !== 0;
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by - 1, 20, 3);
  const leg = Math.floor(d.seconds * 3) % 2;
  for (const [lx, o] of [[-7, 0], [-4, 1], [4, 0], [7, 1]] as const) px(c, '#7a4a22', cx + lx, by - 6, 2, 6 - (leg === o ? 1 : 0));
  px(c, '#b8743a', cx - 9, by - 14, 18, 9);
  px(c, '#cf8a4a', cx - 9, by - 14, 18, 2);
  px(c, '#9a5a2a', cx - 9, by - 10, 2, 5);
  const hx = cx + dir * 10;
  const hy = by - (graze ? 8 : 15);
  px(c, '#b8743a', hx - 3, hy, 6, 6);
  px(c, '#e8c8a0', hx - 2 + dir, hy + 4, 4, 2);
  px(c, '#f4efe2', hx - 4, hy - 1, 2, 2);
  px(c, '#f4efe2', hx + 2, hy - 1, 2, 2);
  px(c, '#15171f', hx + dir * 1, hy + 1, 1, 1);
  px(c, '#7a4a22', cx - dir * 10, by - 13, 1, 7);
}

// ── 座位、桌子 ──
// 花崗石長椅（沒有椅背，背對畫面坐）
function drawGraniteBench(c: CanvasRenderingContext2D, x: number, y: number, w = 2.4): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.22)', cx - half, by + 1, half * 2, 3);
  px(c, '#a8a294', cx - half + 3, by - 3, 5, 4);
  px(c, '#a8a294', cx + half - 8, by - 3, 5, 4);
  px(c, '#cfcabd', cx - half, by - 7, half * 2, 5);
  px(c, '#e6e2d6', cx - half, by - 7, half * 2, 1);
  px(c, '#b3ad9f', cx - half, by - 3, half * 2, 1);
}
// 古厝埕前的長板凳（木頭、面向畫面坐）
function drawLongStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = 21;
  px(c, 'rgba(0,0,0,0.22)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a3e26', cx - half + 3, by - 4, 3, 5);
  px(c, '#5a3e26', cx + half - 6, by - 4, 3, 5);
  px(c, '#8a5a32', cx - half, by - 7, half * 2, 4);
  px(c, '#b07a46', cx - half, by - 7, half * 2, 1);
}
// 小吃店前的矮木桌（桌上兩碗）
function drawLowTable(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 11, by + 1, 22, 3);
  px(c, '#5a3e26', cx - 9, by - 5, 2, 6);
  px(c, '#5a3e26', cx + 7, by - 5, 2, 6);
  px(c, '#8a5a32', cx - 11, by - 8, 22, 4);
  px(c, '#b07a46', cx - 11, by - 8, 22, 1);
  for (const dx of [-6, 3]) {
    px(c, '#f4f0e6', cx + dx, by - 11, 5, 3);
    px(c, k === 0 ? '#f0e4c4' : '#c8a888', cx + dx + 1, by - 11, 3, 1);
  }
  if (k === 0) px(c, '#e0a850', cx - 1, by - 10, 2, 2);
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
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = KINMEN_SEATS[i];
  if (s && i >= 4 && i < 8) drawWoodStool(c, s.x, s.y);
}

// ── 路燈、公車、公車亭 ──
function drawRoadLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#3d424c', cx, by - 34, 2, 34);
  px(c, '#545a66', cx, by - 34, 1, 34);
  px(c, '#3d424c', cx - 8, by - 35, 10, 2);
  px(c, night ? '#fff1a8' : '#d8d2b8', cx - 9, by - 33, 6, 2);
  if (night) glow(c, cx - 6, by - 32, 12, '255, 230, 160', 0.6);
}
function drawGardenLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#2f333b', cx, by - 18, 2, 18);
  px(c, '#2f333b', cx - 3, by - 25, 8, 2);
  px(c, night ? '#fff4c8' : '#eceae2', cx - 2, by - 23, 6, 5);
  px(c, '#2f333b', cx - 3, by - 18, 8, 1);
  if (night) glow(c, cx + 1, by - 21, 12, '255, 230, 160', 0.6);
}
// 公車（米白色、綠色的腰帶），沿著公路往西開
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cycle = 80;
  const t = (d.seconds + 25) % cycle;
  const x = KM.W + 3 - (t / cycle) * (KM.W + 8);
  const cx = Math.round(x * T);
  const by = Math.round(13.95 * T);
  c.save();
  c.beginPath();
  c.rect(0, 0, KM.W * T, KM.H * T);
  c.clip();
  px(c, 'rgba(0,0,0,0.25)', cx - 24, by - 1, 50, 3);
  px(c, '#efe9d8', cx - 24, by - 24, 48, 21);
  px(c, '#3a8a5a', cx - 24, by - 10, 48, 3);
  px(c, '#d8d2c0', cx - 24, by - 25, 48, 2);
  for (let x2 = cx - 16; x2 < cx + 22; x2 += 8) px(c, d.night ? '#ffe9a8' : '#4a6a80', x2, by - 21, 6, 7);
  px(c, d.night ? '#ffe9a8' : '#3a5468', cx - 23, by - 22, 6, 9);
  px(c, '#2a2c32', cx - 22, by - 24, 6, 2);
  text(c, '公車', cx - 19, by - 23, '#ffffff', `900 3px ${FONT_TC}`);
  for (const wx of [-16, 14]) {
    px(c, '#15171f', cx + wx, by - 5, 6, 5);
    px(c, '#9aa0a8', cx + wx + 2, by - 3, 2, 2);
  }
  if (d.night) glow(c, cx - 25, by - 7, 10, '255, 240, 200', 0.6);
  c.restore();
}
function drawBusStop(c: CanvasRenderingContext2D): void {
  const cx = Math.round(54.4 * T);
  const by = Math.round(16.6 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 20, by - 1, 40, 3);
  px(c, '#3a3d45', cx - 18, by - 26, 2, 26);
  px(c, '#3a3d45', cx + 16, by - 26, 2, 26);
  px(c, 'rgba(170,210,230,0.5)', cx - 16, by - 24, 32, 18);
  px(c, '#3a8a5a', cx - 21, by - 29, 42, 4);
  px(c, '#2a6a44', cx - 21, by - 25, 42, 1);
  px(c, '#8a5a32', cx - 13, by - 9, 26, 3);
  // 站牌
  px(c, '#6a7080', cx + 22, by - 30, 2, 30);
  px(c, '#f4f4f4', cx + 18, by - 34, 10, 10);
  px(c, '#3a8a5a', cx + 18, by - 34, 10, 3);
  text(c, '站', cx + 23, by - 28, '#2a2c32', `900 5px ${FONT_TC}`);
}

// ── 擺設 ──
const ROAD_LAMPS: [number, number][] = [[3, 15.05], [10, 15.05], [17.4, 15.05], [26.6, 15.05], [34.6, 15.05], [42.6, 15.05], [51, 15.05], [57.2, 15.05]];
const GARDEN_LAMPS: [number, number][] = [[3.4, 27.7], [11.5, 27.7], [19.6, 27.7], [24.2, 26.6], [48.6, 26.6], [3.2, 37], [20.4, 37], [20.4, 10.95]];
const CASUARINAS: { x: number; y: number; tall?: number }[] = [
  { x: 1.4, y: 19.4, tall: 1.1 },
  { x: 21.4, y: 18.6 },
  { x: 1.8, y: 16.6, tall: 0.9 },
  { x: 33, y: 32.2, tall: 1.1 },
  { x: 38.6, y: 32.2 },
  { x: 44.6, y: 32.2, tall: 1.1 },
  { x: 50.6, y: 32.2 },
  { x: 56.4, y: 32.2, tall: 1.15 },
  { x: 56.8, y: 19.8, tall: 1.1 },
  { x: 50.6, y: 22.6 },
  { x: 57, y: 27.6 },
  { x: 29.4, y: 40.6, tall: 1.1 },
  { x: 26.4, y: 31.6, tall: 0.95 },
];
for (let x = 1; x < KM.W; x += 3.1) CASUARINAS.push({ x, y: KM.woods + 0.4 + ((Math.round(x) % 2) * 0.5), tall: 1 + (Math.round(x * 3) % 3) * 0.08 });
const SORGHUM_ROWS: number[] = [];
for (let y = KM.field.y0 + 0.9; y < KM.field.y1; y += 0.8) SORGHUM_ROWS.push(y);
const WIND_LIONS: { x: number; y: number; kind: 0 | 1 | 2 }[] = [
  { x: 28.6, y: 34.2, kind: 0 },
  { x: 54.2, y: 24.6, kind: 1 },
  { x: 25.4, y: 10.7, kind: 2 },
];

const props: CityProp[] = [
  ...BOATS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawBoat(c, x, y, k, d) })),
  { y: KM.runway.y1, draw: (c, d) => drawRunwayLights(c, d) },
  { y: KM.runway.y1 + 0.01, draw: (c, d) => drawDepartingPlane(c, d) },
  { y: 9.7, draw: (c) => drawParkedPlane(c) },
  { y: KM.shore - 0.2, draw: (c, d) => drawShoreFoam(c, d) },
  { y: KM.stakes, draw: (c) => drawStakes(c) },
  { y: KM.field.y0 + 0.05, draw: (c) => drawFieldFence(c, KM.field.y0 + 0.05) },
  { y: KM.field.y1, draw: (c) => drawFieldFence(c, KM.field.y1) },
  { y: KM.field.y1 - 0.01, draw: (c) => drawFieldSides(c) },
  { y: 11.05, draw: (c) => drawBunker(c) },
  { y: KM.apron.y1 + 0.15, draw: (c) => drawAirportFence(c) },
  { y: KM.terminal.line - 0.1, draw: (c, d) => drawControlTower(c, d.night) },
  { y: KM.terminal.line, draw: (c) => blit(c, terminalSprite(), KM.terminal.x0 * T, KM.terminal.line * T) },
  { y: KM.terminal.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'terminal') },
  { y: 13.95, draw: (c, d) => drawBus(c, d) },
  { y: KM.tower.line, draw: (c) => drawTower(c) },
  { y: KM.tower.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'tower') },
  { y: KM.lake.y0 - 0.05, draw: (c, d) => drawReflection(c, d) },
  { y: KM.street.line, draw: (c) => blit(c, streetSprite(), KM.street.x0 * T, KM.street.line * T) },
  { y: KM.street.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'street') },
  { y: KM.street.line + 0.02, draw: (c, d) => drawStreetLanterns(c, d) },
  { y: 16.6, draw: (c) => drawBusStop(c) },
  { y: 19.2, draw: (c) => drawParkedScooter(c, 51.6, 19.2, SCOOTER_COLORS[0] ?? '#e25a4a') },
  { y: 19.2, draw: (c) => drawParkedScooter(c, 52.4, 19.2, SCOOTER_COLORS[2] ?? '#3b82f6') },
  { y: 19.2, draw: (c) => drawParkedScooter(c, 53.2, 19.2, SCOOTER_COLORS[3] ?? '#15171f') },
  ...STREET_TABLES.map((x, k): CityProp => ({ y: STREET_TABLE_Y, draw: (c) => drawLowTable(c, x, STREET_TABLE_Y, k) })),
  ...LAKE_BENCHES.map((x): CityProp => ({ y: LAKE_BENCH_Y - 0.01, draw: (c) => drawGraniteBench(c, x, LAKE_BENCH_Y) })),
  { y: BEACH_BENCH.y - 0.01, draw: (c) => drawGraniteBench(c, BEACH_BENCH.x, BEACH_BENCH.y) },
  { y: YARD_BENCH.y - 0.01, draw: (c) => drawLongStool(c, YARD_BENCH.x, YARD_BENCH.y) },
  ...KM.houses.map((hs, i): CityProp => ({ y: KM.village.line, draw: (c) => blit(c, houseSprite(i), hs.x0 * T, KM.village.line * T) })),
  { y: KM.village.line, draw: (c) => blit(c, deyueSprite(), KM.deyue.x0 * T, KM.village.line * T) },
  { y: KM.village.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'village') },
  { y: KM.village.line + 0.02, draw: (c, d) => drawBirds(c, d) },
  { y: 38.6, draw: (c) => drawWell(c, 21.6, 38.6) },
  ...SORGHUM_ROWS.map((y): CityProp => ({ y, draw: (c, d) => drawSorghumRow(c, y, d) })),
  ...[0, 1, 2].map((k): CityProp => ({ y: KM.field.y0 + 2 + k * 2.4, draw: (c, d) => drawCow(c, k, d) })),
  ...WIND_LIONS.map((l): CityProp => ({ y: l.y, draw: (c) => drawWindLion(c, l.x, l.y, l.kind) })),
  ...ROAD_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawRoadLamp(c, x, y, d.night) })),
  ...GARDEN_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawGardenLamp(c, x, y, d.night) })),
  ...CASUARINAS.map((t): CityProp => ({ y: t.y, draw: (c) => drawCasuarina(c, t.x, t.y, t.tall) })),
];

// 晚上：窗戶、店面、樓閣亮起來
function drawLitWindows(c: CanvasRenderingContext2D, d: DrawCtx, what: 'terminal' | 'tower' | 'street' | 'village'): void {
  if (!d.night) return;
  const warm = 'rgba(255, 214, 140, 0.8)';
  if (what === 'terminal') {
    const t = KM.terminal;
    const w = (t.x1 - t.x0) * T;
    const top = t.line * T - 62;
    const cx = t.x0 * T + w / 2;
    px(c, 'rgba(255, 236, 190, 0.75)', cx - 54, top + 32, 108, 26);
    for (const x of [12, 30, w - 42, w - 24]) px(c, warm, t.x0 * T + x, top + 36, 12, 14);
    return;
  }
  if (what === 'tower') {
    // 莒光樓的燈：門窗亮、屋簷一圈暖黃
    const x0 = KM.tower.x * T - TOWER_W / 2;
    const top = KM.tower.line * T - TOWER_H;
    for (let x = 34; x < TOWER_W - 34; x += 12) px(c, warm, x0 + x, top + TOWER_H - 42 + 6, 7, 14);
    for (let x = 48; x < TOWER_W - 48; x += 10) px(c, warm, x0 + x, top + TOWER_H - 42 - 27 + 4, 5, 9);
    for (let x = 62; x < TOWER_W - 62; x += 10) px(c, warm, x0 + x, top + TOWER_H - 42 - 27 - 21 + 3, 5, 8);
    return;
  }
  if (what === 'street') {
    for (let k = 0; k < 8; k += 1) {
      const ucx = (unitX0(k) + KM.unit / 2) * T;
      px(c, 'rgba(255, 200, 130, 0.45)', Math.round(ucx - 18), Math.round(KM.street.line * T - 24), 36, 20);
      for (const wx of [unitX0(k) * T + 10, (unitX0(k) + KM.unit) * T - 20]) px(c, k % 3 === 1 ? 'rgba(255, 220, 160, 0.7)' : 'rgba(0,0,0,0)', Math.round(wx), Math.round(KM.street.line * T - 57), 10, 15);
    }
    return;
  }
  for (const [i, hs] of KM.houses.entries()) {
    const cx = ((hs.x0 + hs.x1) / 2) * T;
    const big = i === 1;
    const top = KM.village.line * T - (big ? 74 : 64) + (big ? 36 : 30);
    px(c, 'rgba(255, 200, 120, 0.6)', Math.round(cx - (big ? 11 : 8)), Math.round(top + 13), big ? 22 : 16, Math.round(KM.village.line * T - top - 14));
    drawLantern(c, Math.round(cx), Math.round(top + 2), '#d8382a', true);
  }
  const dx = ((KM.deyue.x0 + KM.deyue.x1) / 2) * T;
  px(c, warm, Math.round(dx - 5), Math.round(KM.village.line * T - DEYUE_H + 14 + 36 + 4), 10, 12);
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 天空、海、軌條砦那一段沙灘
  r(0, 0, KM.W, KM.shore),
  r(0, KM.shore, KM.landX, KM.stakes),
  // 機場（跑道、停機坪、航廈）
  r(KM.landX, 0, KM.W, KM.terminal.line),
  // 碉堡
  r(29.6, 9.9, 34.4, 11.1),
  // 莒光樓、莒光湖
  r(4.2, 17, 18.8, KM.tower.line),
  r(KM.lake.x0, KM.lake.y0, KM.lake.x1, KM.lake.y1),
  // 模範街的街屋
  r(KM.street.x0, 17.4, KM.street.x1, KM.street.line),
  ...STREET_TABLES.map((x) => r(x - 0.7, STREET_TABLE_Y - 0.4, x + 0.7, STREET_TABLE_Y + 0.1)),
  // 公車亭、停著的機車
  r(53.2, 16.2, 55.8, 16.65),
  r(51.2, 18.9, 53.6, 19.25),
  // 古厝、得月樓、古井
  ...KM.houses.map((hs) => r(hs.x0, 32.4, hs.x1, KM.village.line)),
  r(KM.deyue.x0, 32, KM.deyue.x1, KM.village.line),
  r(20.9, 38.2, 22.3, 38.65),
  // 高粱田
  r(KM.field.x0, KM.field.y0, KM.field.x1, KM.field.y1),
  // 最南邊的木麻黃林
  r(0, KM.woods, KM.W, KM.H),
  // 風獅爺、路燈、樹幹
  ...WIND_LIONS.map((l) => r(l.x - 0.6, l.y - 0.4, l.x + 0.6, l.y + 0.05)),
  ...ROAD_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...GARDEN_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...CASUARINAS.map((t) => r(t.x - 0.2, t.y - 0.3, t.x + 0.25, t.y + 0.05)),
];

const lights: CityDef['lights'] = [
  // 莒光樓打燈（從下往上的暖黃）＋湖面的倒影
  { x: KM.tower.x * T, y: KM.tower.line * T - 60, r: 110, color: 'rgba(255, 200, 120, 0.55)' },
  { x: (KM.tower.x - 4.5) * T, y: KM.tower.line * T - 20, r: 50, color: 'rgba(255, 220, 160, 0.5)' },
  { x: (KM.tower.x + 4.5) * T, y: KM.tower.line * T - 20, r: 50, color: 'rgba(255, 220, 160, 0.5)' },
  { x: KM.tower.x * T, y: 24.2 * T, r: 70, color: 'rgba(255, 190, 110, 0.35)' },
  // 模範街的紅燈籠、騎樓裡的燈
  ...streetLanterns().map((x) => ({ x: x * T, y: KM.street.line * T - 28, r: 34, color: 'rgba(255, 130, 80, 0.7)' })),
  ...streetLanterns().map((x) => ({ x: x * T, y: KM.street.line * T + 8, r: 40, color: 'rgba(255, 200, 130, 0.35)' })),
  // 路燈、園燈
  ...ROAD_LAMPS.map(([x, y]) => ({ x: x * T - 6, y: y * T - 32, r: 46, color: 'rgba(255, 226, 160, 0.55)' })),
  ...GARDEN_LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 21, r: 36, color: 'rgba(255, 230, 170, 0.55)' })),
  // 機場：航廈、塔台、跑道邊燈
  { x: ((KM.terminal.x0 + KM.terminal.x1) / 2) * T, y: KM.terminal.line * T - 20, r: 120, color: 'rgba(255, 236, 190, 0.7)' },
  { x: 57.2 * T, y: KM.terminal.line * T - 62, r: 26, color: 'rgba(190, 255, 220, 0.5)' },
  ...RUNWAY_LIGHTS.map(([x, y]) => ({ x: x * T + 1, y: y * T, r: 9, color: 'rgba(255, 230, 150, 0.7)' })),
  // 對岸天際線的燈（遠遠一點點）
  ...[2.4, 6.8, 9.6, 14.2, 17.4, 21, 24.6, 28.2, 31.4].map((x, k) => ({ x: x * T, y: KM.horizon * T - 6 - (k % 3) * 5, r: 12 + (k % 2) * 6, color: 'rgba(255, 220, 160, 0.45)' })),
  // 海上的漁火
  ...BOATS.map(([x, y]) => ({ x: (x - 0.45) * T, y: y * T - 20, r: 30, color: 'rgba(255, 240, 180, 0.7)' })),
  // 古厝門口的燈籠、得月樓的窗
  ...KM.houses.map((hs) => ({ x: ((hs.x0 + hs.x1) / 2) * T, y: KM.village.line * T - 30, r: 40, color: 'rgba(255, 150, 90, 0.6)' })),
  { x: ((KM.deyue.x0 + KM.deyue.x1) / 2) * T, y: KM.village.line * T - 70, r: 30, color: 'rgba(255, 214, 140, 0.5)' },
];

const stationX = (KM.terminal.x0 + KM.terminal.x1) / 2;
const lion = WIND_LIONS[0] ?? { x: 28.6, y: 34.2 };

export const KINMEN: CityDef = {
  id: 'kinmen',
  line: 'airport',
  W: KM.W,
  H: KM.H,
  title: { 'zh-TW': '金門 · 莒光樓與模範街', 'en-US': 'Kinmen · Juguang Tower & Model Street' },
  stop: { 'zh-TW': '金門（國內線飛機）', 'en-US': 'Kinmen (domestic flight)' },
  emoji: '🦁',
  station: {
    x: stationX,
    y: KM.promenade.y0 + 0.5,
    name: { 'zh-TW': '尚義機場', 'en-US': 'Kinmen Shangyi Airport' },
    arrive: { x: stationX + 1.6, y: KM.promenade.y0 + 0.6 },
  },
  background: '#86a95a',
  soundscape: 'beach',
  paintGround: paintKinmenGround,
  props,
  solid,
  seats: KINMEN_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: KINMEN_SHOPS,
  infos: [
    {
      at: r(4.2, 14.6, 18.8, KM.tower.line),
      title: { 'zh-TW': '莒光樓', 'en-US': 'Juguang Tower' },
      text: {
        'zh-TW': '1952 年動工、1953 年秋天落成，是當時的金門防衛司令部為紀念古寧頭戰役中犧牲的官兵而建，名字取自「毋忘在莒」。做法是把傳統的三層樓閣放在現代的鋼筋水泥基座上。1959 到 1964 年間，它的正面多次印上郵票，成了金門最有名的地標。現在樓裡是展覽空間，介紹金門的歷史和民俗。',
        'en-US': 'Begun in 1952 and finished in autumn 1953, built by the Kinmen Defense Command to honour soldiers who died in the Battle of Guningtou; the name comes from the motto “Do not forget Ju”. A traditional three-storey pavilion sits on a modern concrete base. Between 1959 and 1964 its façade appeared on several stamps, making it Kinmen’s best-known landmark. Today it houses exhibitions on the island’s history and folk life.',
      },
    },
    {
      at: r(KM.street.x0, 15.8, KM.street.x1, KM.street.line),
      title: { 'zh-TW': '模範街', 'en-US': 'Model Street' },
      text: {
        'zh-TW': '1925 年（民國 14 年）由金門的商會集資興建，一共 32 間紅磚拱廊店屋：正面是日式、帶巴洛克山頭的洋樓立面，一樓是連在一起的騎樓拱圈，後進則是閩南式建築。中西合璧又整齊，被當成「模範」，街名就這樣來的。這裡把兩邊對望的街屋畫成一排。',
        'en-US': 'Built in 1925 with funds raised by Kinmen’s chamber of commerce: 32 red-brick arcaded shophouses with Japanese-era, Baroque-gabled fronts and joined arches at street level, and Minnan-style halls behind. So neat a blend of East and West that it was held up as a “model” — hence the name. The real street has rows facing each other; this map shows one row.',
      },
    },
    {
      at: r(lion.x - 0.8, lion.y - 2.6, lion.x + 0.8, lion.y),
      title: { 'zh-TW': '風獅爺', 'en-US': 'Wind Lion Gods' },
      text: {
        'zh-TW': '金門早年森林被砍光，東北季風一吹就飛沙走石，村民在村口、海邊立起石獅子「鎮風」、辟邪，叫風獅爺。全島大約有一百多尊，大小、表情都不一樣，有站著的、咬劍的、彩繪的。信徒願望實現了，會替它披上新的紅披風答謝。地圖上有三尊：村口、模範街東邊的小廣場和海邊。',
        'en-US': 'With its forests long gone, Kinmen was battered by wind-blown sand, so villagers raised stone lions at village gates and on the shore to “hold down the wind” and ward off evil. The island has a hundred or so, each with its own size and face — standing, sword-biting or brightly painted. When a wish comes true, people thank the lion with a new red cape. This map has three: at the village gate, by Model Street and on the beach.',
      },
    },
    {
      at: r(1, 30.6, 20.4, KM.village.line),
      title: { 'zh-TW': '金門的閩南聚落', 'en-US': 'Minnan Villages of Kinmen' },
      text: {
        'zh-TW': '金門保存了很多完整的閩南傳統聚落（像水頭、珠山）。紅瓦屋頂的屋脊兩端翹起分叉，叫「燕尾脊」；牆是下半截花崗石、上半截紅磚，大門內凹，門邊貼春聯。古厝前面的紅磚地叫「埕」，曬穀、乘涼、聊天都在這裡。這裡畫的是金門閩南聚落的樣子，不是特定哪一個村。',
        'en-US': 'Kinmen keeps many intact Minnan villages, such as Shuitou and Zhushan. Red-tiled roofs end in forked, upswept “swallowtail” ridges; walls are granite below and red brick above, with recessed doorways hung with couplets. The red-brick yard in front, the “tia”, is for drying grain and chatting in the shade. This is a typical Kinmen village, not one particular place.',
      },
    },
    {
      at: r(KM.deyue.x0, 28.4, KM.deyue.x1, KM.village.line),
      title: { 'zh-TW': '得月樓', 'en-US': 'Deyue Tower' },
      text: {
        'zh-TW': '水頭聚落的槍樓，1931 年由到南洋經商致富的黃輝煌興建。當時海盜猖獗，四層樓的高塔上兩層開了圓形槍孔，用來防禦和瞭望，是當時金門最高的建築之一。旁邊就是他蓋的洋樓。這裡把它搬到古厝旁邊，實際在金城鎮西邊的水頭。',
        'en-US': 'A gun tower in Shuitou village, built in 1931 by Huang Hui-huang, who made his fortune trading in Southeast Asia. Pirates were rife, so the four-storey tower has round gun ports on its upper floors for defence and lookout; it was among the tallest buildings on Kinmen. In reality it stands in Shuitou, west of Jincheng — this map moves it next to the village houses.',
      },
    },
    {
      at: r(0, KM.horizon, 29.4, KM.stakes),
      title: { 'zh-TW': '軌條砦與對岸', 'en-US': 'Anti-Landing Spikes & the Far Shore' },
      text: {
        'zh-TW': '金門很多沙灘上都插著一排排「軌條砦」（反登陸樁）：鐵軌斜斜埋在水泥裡、尖端朝海，是戒嚴時期為了阻擋登陸艇設的，現在多半生鏽了。海的另一邊天氣好時就看得到廈門的高樓；兩岸最近的地方只隔幾公里。實際上莒光樓、模範街離海岸還有一段路，機場也在東邊的金湖鎮，這張地圖把它們壓縮在一起。',
        'en-US': 'Many Kinmen beaches still bristle with rows of anti-landing spikes: old rails set in concrete at an angle, points toward the sea, put up during the military era to stop landing craft — most are rusty now. On a clear day Xiamen’s towers are visible across the water; at the closest points the two shores are only a few kilometres apart. In reality Juguang Tower and Model Street lie some way inland and the airport is in Jinhu to the east; this map squeezes them together.',
      },
    },
    {
      at: r(37.4, KM.apron.y0, 46, KM.apron.y1),
      title: { 'zh-TW': '尚義機場', 'en-US': 'Kinmen Shangyi Airport' },
      text: {
        'zh-TW': '金門的機場在金湖鎮的尚義，是軍民合用的機場，只有一條跑道。從台灣本島飛過來大約一小時，國內線多是這種高翼的螺旋槳客機。冬春常起霧，班機停飛時機場會擠滿等候的旅客。',
        'en-US': 'Kinmen’s airport at Shangyi in Jinhu is shared by civil and military flights and has a single runway. The hop from Taiwan takes about an hour, usually on high-wing turboprops like this one. Winter and spring fog often grounds flights and fills the terminal with waiting travellers.',
      },
    },
  ],
  labels: [
    { x: KM.tower.x, y: 29.05, text: { 'zh-TW': '🏯 莒光湖畔長椅', 'en-US': '🏯 Juguang Lake benches' }, color: '#fde68a' },
    { x: (STREET_TABLES[0] ?? 28) + 6.4, y: 26.3, text: { 'zh-TW': '🥣 模範街小吃桌', 'en-US': '🥣 Model Street tables' }, color: '#bbf7d0' },
    { x: YARD_BENCH.x, y: 39.05, text: { 'zh-TW': '🏮 古厝埕前長板凳', 'en-US': '🏮 Old house yard bench' }, color: '#fecaca' },
    { x: BEACH_BENCH.x - 6, y: 10.75, text: { 'zh-TW': '🌊 海邊長椅（看對岸）', 'en-US': '🌊 Seaside bench' }, color: '#bae6fd' },
  ],
  walkers: [
    { x0: 0.6, y0: 14.85, x1: 57.4, y1: 14.85, count: 3 },
    { x0: 0.6, y0: 12.0, x1: 43.6, y1: 12.0, count: 2 },
    { x0: 23.4, y0: 26.2, x1: 49.8, y1: 26.2, count: 3 },
    { x0: 1.6, y0: 28.4, x1: 22, y1: 28.4, count: 1 },
    { x0: 0.6, y0: 30.0, x1: 57.4, y1: 30.0, count: 2 },
    { x0: 23, y0: 15.6, x1: 23, y1: 29.4, count: 1 },
    { x0: 2, y0: 39.0, x1: 30.4, y1: 39.0, count: 1 },
  ],
  traffic: [
    { y: 13.0, dir: 1, x0: 0, x1: KM.W, count: 2 },
    { y: 13.85, dir: -1, x0: 0, x1: KM.W, count: 1 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點莒光湖畔、古厝埕前、海邊的長椅或模範街的小吃桌坐下專注 · 走到店門口買廣東粥、貢糖、石蚵麵線 · 點地標看介紹 · 尚義機場搭飛機去別的城市',
    'en-US': 'WASD / arrows to move · click a lakeside, yard or seaside bench, or a Model Street table, to focus · walk up to the shops for congee, gong candy and oyster misua · click landmarks for info · Shangyi Airport to fly on',
  },
  hintTouch: {
    'zh-TW': '點長椅或小吃桌坐下專注 · 走到店門口買東西 · 點地標看介紹 · 尚義機場',
    'en-US': 'Tap a bench or table to focus · visit the shops · tap landmarks · Shangyi Airport',
  },
};
