// 馬祖・南竿的美術：北邊的山（山頂的媽祖巨神像和船形觀景平台、東邊山坡的「枕戈待旦」白牆）；
// 山腳的馬港天后宮（白色封火山牆＋紅瓦燕尾脊）、北海坑道（花崗岩崖壁、大拱口裡的海水道、划進划出的獨木舟、晚上的燈）；
// 斜坡上層層排的閩東石頭屋（亂石砌的花崗岩牆、紅瓦、屋頂壓石頭）；石板路、過水道的小橋、繼光餅攤車、軍人銅像；
// 海邊的海堤、碉堡、福澳港旅客服務中心；海上的碼頭和定時進出港的客輪、漁船；晚上沿岸浪花的藍眼淚。
// 最後組成 CityScene 用的 MATSU。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CART, LOWER_HOUSES, MATSU_SEATS, MATSU_SHOPS, MZ, NOODLE_TABLE, QUAY_BENCH, SEAWALL_BENCHES, SEAWALL_Y, SHOP_HOUSES, TERRACE_SEAT_Y, TERRACE_TABLES, UPPER_HOUSES } from './matsu';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, drawBench, drawFoodCart } from './cityArt';
import { drawLantern } from './kyotoArt';

const W = MZ.W * T;
const SHORE = MZ.shore * T;
const ROOF_RED = '#b4482e';
const ROOF_DARK = '#86321f';
const STATUE = '#eeebe3';
const STATUE_SHADE = '#cfc9bc';
const STATUE_DEEP = '#b3ac9d';

function blob(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

// 亂石砌的花崗岩牆：大小不一的石塊、深色的灰縫（閩東石頭屋的牆）
function rubbleWall(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number): void {
  const rand = seeded(seed);
  const tones = ['#b8ae9c', '#a99f8c', '#c4bba9', '#b3a78f', '#c9b98f', '#9d9483'];
  px(c, '#6f685c', x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; row += 1) {
    const rh = 4 + Math.floor(rand() * 3);
    let x = x0 - (row % 2) * 3;
    while (x < x0 + w) {
      const bw = 5 + Math.floor(rand() * 7);
      const sx = Math.max(x0, x);
      const ex = Math.min(x0 + w, x + bw - 1);
      const ey = Math.min(y0 + h, y + rh - 1);
      if (ex > sx && ey > y) {
        px(c, tones[Math.floor(rand() * tones.length)] ?? '#b8ae9c', sx, y, ex - sx, ey - y);
        px(c, 'rgba(255,255,255,0.18)', sx, y, ex - sx, 1);
      }
      x += bw;
    }
    y += rh;
  }
}

// 整齊的花崗岩條石（崖壁、基座、海堤用）
function ashlar(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, base = '#bdb6a8', line = '#9a9385'): void {
  px(c, base, x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += 5, row += 1) {
    px(c, line, x0, y + 4, w, 1);
    for (let x = x0 + (row % 2) * 6; x < x0 + w; x += 12) px(c, line, x, y, 1, 4);
  }
}

// ── 地面（畫一次）──
export function paintMatsuGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1971);
  // 天空
  const sky = c.createLinearGradient(0, 0, 0, 9 * T);
  sky.addColorStop(0, '#78b2e0');
  sky.addColorStop(1, '#e2eef2');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 11 * T);
  for (const [x, y, w] of [[40, 14, 50], [300, 8, 44], [560, 20, 60], [780, 10, 46]] as const) {
    px(c, 'rgba(255,255,255,0.8)', x, y, w, 4);
    px(c, 'rgba(255,255,255,0.55)', x + 8, y - 3, w - 18, 3);
  }
  // 遠遠的北竿（淡淡的島影，在兩座山中間的鞍部後面）
  c.fillStyle = '#a9bccb';
  c.beginPath();
  c.moveTo(20 * T, 7 * T);
  for (let x = 20 * T; x <= 44 * T; x += 6) c.lineTo(x, 6.2 * T - Math.sin(((x - 20 * T) / (24 * T)) * Math.PI) * 26 - Math.sin(x * 0.07) * 2);
  c.lineTo(44 * T, 7 * T);
  c.fill();
  px(c, '#9fc0d0', 18 * T, 6.6 * T, 28 * T, 0.8 * T);

  // 山：西邊高（媽祖巨神像站在上面）、中間鞍部低、東邊一座（枕戈待旦）
  const ridge = (x: number): number => {
    const west = 4.4 * T + Math.pow((x - 12.6 * T) / (17 * T), 2) * 6 * T;
    const east = 4.2 * T + Math.pow((x - 48.6 * T) / (14 * T), 2) * 5 * T;
    return Math.min(west, east, 8.6 * T) + Math.sin(x * 0.06) * 2 + Math.sin(x * 0.17) * 1;
  };
  c.fillStyle = '#6f9a58';
  c.beginPath();
  c.moveTo(0, 12 * T);
  for (let x = 0; x <= W; x += 4) c.lineTo(x, ridge(x));
  c.lineTo(W, 12 * T);
  c.fill();
  // 山上的灌木、裸露的花崗岩
  for (let i = 0; i < 520; i += 1) {
    const x = rand() * W;
    const top = ridge(x);
    const y = top + 4 + rand() * (11 * T - top);
    blob(c, x, y, 2 + rand() * 3, ['#5f8a4a', '#7aa863', '#557f44', '#86b06c'][Math.floor(rand() * 4)] ?? '#5f8a4a');
  }
  for (let i = 0; i < 26; i += 1) {
    const x = rand() * W;
    const y = ridge(x) + 10 + rand() * (10.5 * T - ridge(x) - 14);
    const w = 6 + Math.floor(rand() * 10);
    px(c, '#b9b3a6', Math.round(x), Math.round(y), w, 4);
    px(c, '#d6d1c6', Math.round(x), Math.round(y), w, 1);
    px(c, '#8f897d', Math.round(x), Math.round(y) + 4, w, 1);
  }
  // 山腳以南：陸地底色
  px(c, '#8fae6a', 0, MZ.hillFoot * T, W, SHORE - MZ.hillFoot * T);
  const slab = (x0: number, y0: number, x1: number, y1: number, base = '#d2ccbd', line = '#bab3a3') => {
    px(c, base, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    for (let y = y0 * T, row = 0; y < y1 * T; y += 8, row += 1) {
      px(c, line, x0 * T, Math.round(y), (x1 - x0) * T, 1);
      for (let x = x0 * T + (row % 2) * 8; x < x1 * T; x += 16) px(c, line, Math.round(x), Math.round(y), 1, 8);
    }
  };
  const grass = (x0: number, y0: number, x1: number, y1: number) => {
    px(c, '#8fae6a', x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    const n = Math.floor((x1 - x0) * (y1 - y0) * 5);
    for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? '#7f9e5c' : '#a2bf7c', Math.floor(x0 * T + rand() * (x1 - x0) * T), Math.floor(y0 * T + rand() * (y1 - y0) * T), 2, 1);
  };
  grass(0, MZ.hillFoot, MZ.W, MZ.shore);
  // 天后宮前的廟埕（花崗石板）
  slab(0, MZ.temple.line - 0.6, MZ.channel.x0, MZ.shore - 0.6, '#d8d2c4', '#c0b9aa');
  // 聚落的露台、往上爬的石階
  slab(MZ.village.x0 - 0.2, MZ.upperLine - 0.4, MZ.village.x1, MZ.terraceY1 + 0.4, '#cfc6b2', '#b5ac98');
  slab(28, MZ.hillFoot, MZ.village.x0, MZ.path.y0, '#c9c2b2', '#a9a294');
  for (let y = MZ.hillFoot * T + 6; y < MZ.path.y0 * T; y += 6) px(c, '#a39c8e', 28 * T, y, (MZ.village.x0 - 28) * T, 1);
  // 山腳下的石板路
  slab(0, MZ.path.y0, MZ.W, MZ.path.y1, '#cdc6b6', '#b3ac9c');
  px(c, '#a8a191', 0, MZ.path.y1 * T - 2, W, 2);
  // 坑道口前的廣場、旅客中心前的水泥地
  slab(MZ.channel.x1, MZ.path.y1, 33, MZ.shore - 0.6, '#d0cabb', '#b8b1a2');
  px(c, '#cfcfca', 33 * T, MZ.path.y1 * T, (45 - 33) * T, (MZ.shore - MZ.path.y1) * T);
  for (let x = 33 * T; x < 45 * T; x += 24) px(c, '#bebeb8', x, MZ.path.y1 * T, 1, (MZ.shore - MZ.path.y1) * T);
  for (let y = MZ.path.y1 * T + 16; y < SHORE; y += 16) px(c, '#bebeb8', 33 * T, Math.round(y), 12 * T, 1);
  // 東邊：碉堡那一帶的草坡、礁石
  for (let i = 0; i < 40; i += 1) blob(c, 45.5 * T + rand() * 12 * T, 22 * T + rand() * 5 * T, 2 + rand() * 3, rand() < 0.5 ? '#a49d8e' : '#8f897c');

  // 海：近岸淺綠、往南變深藍
  const sea = c.createLinearGradient(0, SHORE, 0, MZ.H * T);
  sea.addColorStop(0, '#4f9cad');
  sea.addColorStop(1, '#245f86');
  c.fillStyle = sea;
  c.fillRect(0, SHORE, W, MZ.H * T - SHORE);
  for (let i = 0; i < 260; i += 1) px(c, `rgba(255,255,255,${0.12 + rand() * 0.2})`, Math.floor(rand() * W), Math.floor(SHORE + 6 + rand() * (MZ.H * T - SHORE - 6)), 3 + Math.floor(rand() * 5), 1);
  // 海堤（花崗岩條石）＋岸邊的消波礁石
  ashlar(c, 0, SHORE - 0.6 * T, W, 0.6 * T + 3, '#bfb8a9', '#a19a8b');
  px(c, '#e2ddd2', 0, SHORE - 0.6 * T, W, 1);
  for (let x = 2; x < W; x += 7 + rand() * 6) blob(c, x, SHORE + 4 + rand() * 3, 3 + rand() * 2, rand() < 0.5 ? '#7f7a70' : '#8f8a7e');
  // 坑道流出來的水道（花崗岩的兩岸）
  const ch = MZ.channel;
  const water = c.createLinearGradient(0, MZ.path.y0 * T, 0, SHORE);
  water.addColorStop(0, '#2f6a78');
  water.addColorStop(1, '#4a96a8');
  c.fillStyle = water;
  c.fillRect(ch.x0 * T, MZ.path.y0 * T, (ch.x1 - ch.x0) * T, SHORE - MZ.path.y0 * T + 8);
  px(c, '#9a9385', ch.x0 * T - 3, MZ.path.y0 * T, 3, SHORE - MZ.path.y0 * T);
  px(c, '#9a9385', ch.x1 * T, MZ.path.y0 * T, 3, SHORE - MZ.path.y0 * T);
  // 碼頭：堤道、長碼頭（水泥、黃色的邊線）
  const q = MZ.quay;
  const st = MZ.stem;
  px(c, 'rgba(10,30,50,0.35)', st.x0 * T + 3, SHORE, (st.x1 - st.x0) * T, (q.y1 - MZ.shore) * T + 4);
  px(c, 'rgba(10,30,50,0.35)', q.x0 * T + 3, q.y0 * T + 4, (q.x1 - q.x0) * T, (q.y1 - q.y0) * T);
  px(c, '#c9c7c0', st.x0 * T, SHORE - 2, (st.x1 - st.x0) * T, (q.y0 - MZ.shore) * T + 2);
  px(c, '#c9c7c0', q.x0 * T, q.y0 * T, (q.x1 - q.x0) * T, (q.y1 - q.y0) * T);
  for (let y = SHORE + 14; y < q.y0 * T; y += 16) px(c, '#b5b3ac', st.x0 * T, y, (st.x1 - st.x0) * T, 1);
  for (let x = q.x0 * T + 16; x < q.x1 * T; x += 24) px(c, '#b5b3ac', x, q.y0 * T, 1, (q.y1 - q.y0) * T);
  px(c, '#e8c33a', q.x0 * T, q.y0 * T + 1, (q.x1 - q.x0) * T, 1);
  px(c, '#e8c33a', st.x1 * T - 2, SHORE, 1, (q.y0 - MZ.shore) * T);
  px(c, '#8a8880', q.x0 * T, q.y1 * T - 3, (q.x1 - q.x0) * T, 3);
  px(c, '#8a8880', st.x0 * T, SHORE, 2, (q.y0 - MZ.shore) * T);
  // 碼頭邊掛的黑色輪胎
  for (let x = q.x0 * T + 10; x < q.x1 * T; x += 34) {
    px(c, '#26282c', x, q.y1 * T - 2, 6, 5);
    px(c, '#3e4046', x + 1, q.y1 * T - 1, 4, 1);
  }
}

// ── 媽祖巨神像：白色花崗岩、戴冕旒、雙手捧如意，站在蓮花基座上；腳下船形的觀景平台 ──
const STATUE_W = 92;
const STATUE_H = 168;
function statueSprite(): HTMLCanvasElement {
  return cached('mz-statue', STATUE_W, STATUE_H, (c) => {
    const w = STATUE_W;
    const h = STATUE_H;
    const cx = w / 2;
    // 船形觀景平台（船頭朝左下）：白欄杆
    const py = h - 12;
    c.fillStyle = '#d9d4c8';
    c.beginPath();
    c.moveTo(2, py - 2);
    c.lineTo(w - 10, py - 4);
    c.lineTo(w - 4, py + 4);
    c.lineTo(14, py + 10);
    c.closePath();
    c.fill();
    px(c, '#b8b1a2', 12, py + 8, w - 20, 3);
    px(c, '#f4f1ea', 4, py - 4, w - 14, 1);
    for (let x = 6; x < w - 12; x += 5) px(c, '#e8e4da', x, py - 8, 1, 4);
    px(c, '#f4f1ea', 4, py - 8, w - 14, 1);
    // 基座：八角形的台座＋蓮花
    const by = py - 6;
    px(c, '#c9c3b6', cx - 18, by - 10, 36, 10);
    px(c, '#ddd8cc', cx - 18, by - 10, 36, 2);
    for (let x = cx - 16; x < cx + 16; x += 6) px(c, '#b8b1a3', x, by - 7, 4, 5);
    // 蓮花瓣
    for (let k = -3; k <= 3; k += 1) {
      const lx = cx + k * 5;
      c.fillStyle = k % 2 ? '#e3ded2' : '#d6d0c3';
      c.beginPath();
      c.moveTo(lx - 4, by - 10);
      c.quadraticCurveTo(lx, by - 18, lx + 4, by - 10);
      c.fill();
    }
    // 袍子：下襬寬、往上收（先描一圈深色的邊，從山上分得出輪廓）
    const foot = by - 14;
    const waist = foot - 56;
    const shoulder = waist - 34;
    const OUTLINE = '#968f80';
    const robe = () => {
      c.beginPath();
      c.moveTo(cx - 22, foot);
      c.quadraticCurveTo(cx - 19, waist + 12, cx - 15, waist);
      c.lineTo(cx - 17, shoulder + 9);
      c.quadraticCurveTo(cx - 16, shoulder, cx - 7, shoulder - 2);
      c.lineTo(cx + 7, shoulder - 2);
      c.quadraticCurveTo(cx + 16, shoulder, cx + 17, shoulder + 9);
      c.lineTo(cx + 15, waist);
      c.quadraticCurveTo(cx + 19, waist + 12, cx + 22, foot);
      c.closePath();
    };
    c.lineWidth = 2;
    c.strokeStyle = OUTLINE;
    robe();
    c.stroke();
    c.fillStyle = STATUE;
    c.fill();
    // 右半邊的陰影（光從左上來）
    c.save();
    robe();
    c.clip();
    px(c, STATUE_SHADE, cx + 6, shoulder - 4, 20, foot - shoulder + 6);
    // 前面垂下的蔽膝（中間一片、有邊框）
    px(c, '#e4e0d5', cx - 6, waist + 2, 12, foot - waist - 3);
    px(c, STATUE_DEEP, cx - 6, waist + 2, 1, foot - waist - 3);
    px(c, STATUE_DEEP, cx + 5, waist + 2, 1, foot - waist - 3);
    for (let y = waist + 10; y < foot - 4; y += 10) px(c, STATUE_SHADE, cx - 4, y, 8, 1);
    c.restore();
    // 衣褶、下襬的波浪
    for (const dx of [-15, -10, 10, 15]) {
      c.strokeStyle = dx > 0 ? STATUE_DEEP : STATUE_SHADE;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(cx + dx * 0.75, waist + 6);
      c.quadraticCurveTo(cx + dx * 0.95, waist + 30, cx + dx * 1.3, foot - 1);
      c.stroke();
    }
    for (let x = cx - 21; x < cx + 21; x += 5) px(c, STATUE_DEEP, x, foot - 2 + ((x / 5) % 2), 4, 1);
    // 兩隻手臂：從肩膀垂到手肘再往胸前收，袖口很寬、一路垂到大腿
    for (const s of [-1, 1]) {
      const light = s < 0;
      const sleeve = () => {
        c.beginPath();
        c.moveTo(cx + s * 15, shoulder + 3);
        c.quadraticCurveTo(cx + s * 26, waist - 10, cx + s * 25, waist + 26);
        c.quadraticCurveTo(cx + s * 19, waist + 32, cx + s * 11, waist + 24);
        c.quadraticCurveTo(cx + s * 8, waist + 6, cx + s * 3, shoulder + 30);
        c.lineTo(cx + s * 9, shoulder + 20);
        c.closePath();
      };
      c.lineWidth = 2;
      c.strokeStyle = OUTLINE;
      sleeve();
      c.stroke();
      c.fillStyle = light ? '#f6f3ec' : '#d6d0c3';
      c.fill();
      // 袖子上的皺褶、袖口
      c.lineWidth = 1;
      c.strokeStyle = light ? STATUE_SHADE : STATUE_DEEP;
      c.beginPath();
      c.moveTo(cx + s * 18, waist - 6);
      c.quadraticCurveTo(cx + s * 20, waist + 10, cx + s * 18, waist + 26);
      c.stroke();
      c.beginPath();
      c.moveTo(cx + s * 24, waist + 24);
      c.quadraticCurveTo(cx + s * 18, waist + 29, cx + s * 12, waist + 22);
      c.stroke();
    }
    // 交領（V 字的衣領）、腰帶
    c.strokeStyle = STATUE_DEEP;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - 6, shoulder - 1);
    c.lineTo(cx + 2, shoulder + 14);
    c.moveTo(cx + 6, shoulder - 1);
    c.lineTo(cx - 1, shoulder + 11);
    c.stroke();
    px(c, '#e0dbcf', cx - 9, waist - 3, 18, 4);
    px(c, OUTLINE, cx - 9, waist + 1, 18, 1);
    // 雙手捧著如意：斜斜地靠在胸前，頂端是雲朵形的如意頭（在左肩前）
    c.lineWidth = 3;
    c.strokeStyle = OUTLINE;
    c.beginPath();
    c.moveTo(cx + 7, shoulder + 33);
    c.lineTo(cx - 7, shoulder + 9);
    c.stroke();
    c.lineWidth = 1.6;
    c.strokeStyle = '#faf8f2';
    c.beginPath();
    c.moveTo(cx + 7, shoulder + 33);
    c.lineTo(cx - 7, shoulder + 9);
    c.stroke();
    for (const [dx, dy, rr] of [[-9, 7, 3.6], [-5, 5, 3.2], [-10, 11, 2.8]] as const) blob(c, cx + dx, shoulder + dy, rr + 1, OUTLINE);
    for (const [dx, dy, rr] of [[-9, 7, 3.6], [-5, 5, 3.2], [-10, 11, 2.8]] as const) blob(c, cx + dx, shoulder + dy, rr, '#faf8f2');
    blob(c, cx - 8, shoulder + 8, 1.2, STATUE_SHADE);
    // 手（兩手交疊在胸前握著）
    blob(c, cx + 2, shoulder + 26, 4, OUTLINE);
    blob(c, cx + 2, shoulder + 26, 3.2, '#f3f0e9');
    px(c, STATUE_SHADE, cx + 1, shoulder + 25, 4, 1);
    // 頭：臉、兩邊垂下的頭髮、冕旒（平平的冠板＋前後垂下的珠串）
    const neck = shoulder - 2;
    px(c, '#e6e2d8', cx - 3, neck - 3, 6, 4);
    const fy = neck - 15;
    blob(c, cx, fy + 7, 8, OUTLINE);
    c.fillStyle = '#f5f2eb';
    c.beginPath();
    c.ellipse(cx, fy + 7, 6.8, 8, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#e2ddd2', cx + 3, fy + 2, 3, 11);
    // 眉、垂下的眼睛、鼻、嘴（石雕，用深一點的灰）
    px(c, '#a39c8d', cx - 4, fy + 4, 3, 1);
    px(c, '#a39c8d', cx + 1, fy + 4, 3, 1);
    px(c, '#8a8374', cx - 4, fy + 6, 3, 1);
    px(c, '#8a8374', cx + 1, fy + 6, 3, 1);
    px(c, '#c9c2b4', cx, fy + 7, 1, 3);
    px(c, '#b0a597', cx - 1, fy + 11, 3, 1);
    // 頭髮兩側（垂到肩上）
    px(c, '#d0c9bb', cx - 8, fy + 1, 2, 14);
    px(c, '#bdb6a7', cx + 6, fy + 1, 2, 14);
    // 冠
    px(c, '#ebe7de', cx - 7, fy - 5, 14, 6);
    px(c, STATUE_SHADE, cx + 3, fy - 5, 4, 6);
    px(c, OUTLINE, cx - 7, fy, 14, 1);
    px(c, '#ddd7ca', cx - 3, fy - 9, 6, 4);
    // 冕旒的冠板＋珠串
    px(c, OUTLINE, cx - 14, fy - 12, 28, 5);
    px(c, '#f2efe8', cx - 13, fy - 11, 26, 3);
    for (let x = cx - 12; x <= cx + 12; x += 3) {
      if (Math.abs(x - cx) < 5) continue;
      for (let y = fy - 7; y < fy + (Math.abs(x - cx) > 9 ? 4 : 1); y += 2) px(c, '#b8b1a2', x, y, 1, 1);
    }
    // 一層層的石塊接縫（365 塊石頭疊成的）
    c.save();
    c.globalAlpha = 0.25;
    for (let y = foot - 6; y > shoulder; y -= 8) px(c, STATUE_DEEP, cx - 20, y, 40, 1);
    c.restore();
  });
}
function drawStatue(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = MZ.statue.x * T - STATUE_W / 2;
  const by = MZ.statue.line * T;
  // 晚上從下往上打的燈
  if (d.night) glow(c, MZ.statue.x * T, by - 60, 70, '255, 240, 210', 0.35);
  blit(c, statueSprite(), x, by);
}

// ── 枕戈待旦：山坡上一道白牆，紅色的大字 ──
function drawSlogan(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(MZ.slogan.x * T);
  const by = Math.round(MZ.slogan.line * T);
  const w = 112;
  const h = 34;
  px(c, 'rgba(0,0,0,0.25)', cx - w / 2 + 3, by - 2, w, 4);
  // 牆後面撐著的水泥框
  px(c, '#9a968c', cx - w / 2 - 2, by - h - 2, w + 4, h + 2);
  px(c, d.night ? '#f4f0e0' : '#f6f4ee', cx - w / 2, by - h, w, h - 2);
  px(c, '#ffffff', cx - w / 2, by - h, w, 1);
  px(c, '#d8d4ca', cx - w / 2, by - 4, w, 2);
  const words = ['枕', '戈', '待', '旦'];
  words.forEach((s, k) => text(c, s, cx - 42 + k * 28, by - h / 2 - 1, '#c8281e', `900 22px ${SERIF_TC}`));
}

// ── 馬港天后宮：中間紅瓦燕尾脊的正殿、兩邊白色的封火山牆（馬鞍形的牆頭）、廟前一對石獅 ──
const TEMPLE_H = 104;
function templeSprite(): HTMLCanvasElement {
  const w = Math.round((MZ.temple.x1 - MZ.temple.x0) * T);
  const h = TEMPLE_H;
  return cached('mz-temple', w, h, (c) => {
    const cx = w / 2;
    // 台基（花崗石）
    ashlar(c, 0, h - 8, w, 8, '#c9c2b2', '#a9a292');
    for (let k = 0; k < 3; k += 1) px(c, k % 2 ? '#d6d0c2' : '#c4bdae', cx - 24 - k * 3, h - 8 + k * 3, 48 + k * 6, 3);
    // 封火山牆：兩邊白牆，牆頭是起伏的馬鞍形（黑瓦壓頂）
    const wallTop = h - 76;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? 0 : w - 44;
      const x1 = x0 + 44;
      // 牆頭的線：靠正殿那邊高、中間凹下去再拱起來（馬鞍形），外端往上翹
      for (let u = 0; u < 44; u += 1) {
        const t = u / 43;
        const x = s < 0 ? x1 - 1 - u : x0 + u;
        let y = wallTop + 2 + 18 * t + 7 * Math.sin(Math.PI * 2 * t);
        if (u > 39) y -= (u - 39) * 1.6;
        const yy = Math.round(y);
        px(c, '#f2efe8', x, yy, 1, h - 8 - yy);
        px(c, '#2e2e34', x, yy - 3, 1, 4);
        px(c, '#5a5a62', x, yy - 3, 1, 1);
        px(c, '#d8d4ca', x, yy + 1, 1, 1);
      }
      // 牆上的彩繪條帶、牆腳的石條
      px(c, '#5a7fa0', x0 + 2, wallTop + 26, 40, 3);
      px(c, '#c9a24a', x0 + 2, wallTop + 29, 40, 1);
      ashlar(c, x0, h - 26, 44, 18, '#c2bba9', '#a29b8b');
      // 小圓窗
      blob(c, x0 + 22, wallTop + 44, 6, '#8a3a2a');
      blob(c, x0 + 22, wallTop + 44, 4, '#2e2420');
      for (let k = -3; k <= 3; k += 2) px(c, '#c9a24a', x0 + 22 + k, wallTop + 40, 1, 8);
    }
    // 正殿：紅牆、四根紅柱、三扇門
    const hallTop = h - 58;
    px(c, '#b8382a', 40, hallTop, w - 80, 50);
    px(c, '#9a2c20', 40, hallTop, w - 80, 2);
    for (const x of [44, 70, w - 74, w - 48]) {
      px(c, '#d0402e', x, hallTop + 4, 4, 46);
      px(c, '#e86a50', x, hallTop + 4, 1, 46);
      px(c, '#c9c2b2', x - 1, h - 12, 6, 4);
    }
    // 中門（門神）、兩邊小門
    const door = (x0: number, dw: number, dh: number) => {
      px(c, '#2a1a14', x0 - 1, h - 8 - dh - 1, dw + 2, dh + 1);
      px(c, '#9a2a1e', x0, h - 8 - dh, dw, dh);
      px(c, '#2a1a14', x0 + dw / 2, h - 8 - dh, 1, dh);
      for (let y = h - 8 - dh + 4; y < h - 10; y += 5) {
        for (let x = x0 + 2; x < x0 + dw - 1; x += 4) px(c, '#e2b14a', x, y, 1, 1);
      }
    };
    door(cx - 13, 26, 32);
    door(50, 16, 24);
    door(w - 66, 16, 24);
    // 門神（簡單的彩色人形）
    for (const dx of [-7, 6]) {
      px(c, '#e2b14a', cx + dx - 3, h - 34, 6, 4);
      px(c, '#2f6a8a', cx + dx - 3, h - 30, 6, 10);
      px(c, '#c83a2a', cx + dx - 2, h - 24, 4, 2);
    }
    // 匾：藍底金字「天后宮」
    px(c, '#1f3a6a', cx - 22, hallTop + 4, 44, 13);
    px(c, '#e8c060', cx - 22, hallTop + 4, 44, 1);
    px(c, '#e8c060', cx - 22, hallTop + 16, 44, 1);
    text(c, '天后宮', cx, hallTop + 10.5, '#f2d27a', `900 9px ${SERIF_TC}`);
    // 斗拱、屋簷
    px(c, '#2a3a4a', 40, hallTop - 4, w - 80, 4);
    for (let x = 41, k = 0; x < w - 42; x += 4, k += 1) px(c, k % 2 ? '#2f8a7a' : '#3a5fa8', x, hallTop - 3, 3, 2);
    // 紅瓦屋頂（中間高、兩端翹起的燕尾脊）
    const roofBot = hallTop - 3;
    const roofTop = roofBot - 18;
    c.fillStyle = ROOF_RED;
    c.beginPath();
    c.moveTo(34, roofBot);
    c.lineTo(w - 34, roofBot);
    c.lineTo(w - 46, roofTop);
    c.lineTo(46, roofTop);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    for (let x = 34; x < w - 34; x += 3) px(c, ROOF_DARK, x, roofTop, 1, roofBot - roofTop);
    c.restore();
    px(c, ROOF_DARK, 32, roofBot - 2, w - 64, 2);
    // 屋脊：燕尾往上翹、中間一座寶塔、兩隻青龍
    const ry = roofTop - 4;
    px(c, '#9a3a24', 46, ry, w - 92, 4);
    px(c, '#3a8a6a', 50, ry + 1, w - 100, 1);
    c.fillStyle = '#9a3a24';
    for (const s of [-1, 1]) {
      const ex = s < 0 ? 46 : w - 46;
      c.beginPath();
      c.moveTo(ex, ry + 4);
      c.quadraticCurveTo(ex + s * 8, ry + 2, ex + s * 14, ry - 10);
      c.lineTo(ex + s * 10, ry - 9);
      c.quadraticCurveTo(ex + s * 6, ry - 1, ex - s * 2, ry);
      c.fill();
      // 青龍（彎彎的綠色身子、黃色的頭）
      const dx = cx + s * 20;
      c.strokeStyle = '#2f8a5a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(dx + s * 12, ry);
      c.quadraticCurveTo(dx + s * 6, ry - 8, dx, ry - 3);
      c.stroke();
      px(c, '#e2b14a', dx - 2, ry - 6, 4, 3);
    }
    // 中間的寶塔
    px(c, '#e2b14a', cx - 3, ry - 9, 6, 9);
    px(c, '#c83a2a', cx - 2, ry - 13, 4, 4);
    px(c, '#f2d27a', cx - 1, ry - 15, 2, 2);
    // 屋簷下掛的紅燈籠
    for (const x of [58, w - 58]) {
      px(c, '#2a1a14', x, roofBot + 1, 1, 3);
      px(c, '#d8382a', x - 3, roofBot + 4, 7, 8);
      px(c, '#f2d27a', x - 3, roofBot + 4, 7, 1);
      px(c, '#f2d27a', x - 3, roofBot + 11, 7, 1);
    }
    // 石獅
    for (const x of [30, w - 36]) {
      px(c, '#9a9385', x, h - 22, 8, 14);
      px(c, '#bdb6a7', x + 1, h - 22, 6, 6);
      px(c, '#7a7468', x + 2, h - 19, 1, 1);
      px(c, '#7a7468', x + 5, h - 19, 1, 1);
      px(c, '#7a7468', x - 1, h - 10, 10, 2);
    }
  });
}
// 廟埕的天公爐（香煙裊裊）
function drawCenser(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(7.4 * T);
  const by = Math.round(20.4 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 10, by - 1, 20, 3);
  px(c, '#6a5a3a', cx - 2, by - 26, 4, 6);
  px(c, '#8a7444', cx - 8, by - 20, 16, 4);
  px(c, '#5a4a2e', cx - 10, by - 16, 20, 10);
  px(c, '#8a7444', cx - 10, by - 16, 20, 2);
  px(c, '#5a4a2e', cx - 8, by - 6, 3, 6);
  px(c, '#5a4a2e', cx + 5, by - 6, 3, 6);
  px(c, '#d8a84a', cx - 6, by - 12, 12, 2);
  for (let k = 0; k < 4; k += 1) {
    const t = (d.seconds * 0.35 + k / 4) % 1;
    px(c, `rgba(240,240,240,${0.55 * (1 - t)})`, Math.round(cx - 1 + Math.sin(d.seconds * 1.3 + k * 2) * (2 + t * 5)), Math.round(by - 28 - t * 26), 3, 3);
  }
}

// ── 北海坑道：花崗岩崖壁、大拱口（裡面是海水道，往裡面看得到「井」字的交叉口）、人走的小坑道口、刻字 ──
const CLIFF_H = Math.round((MZ.cliff.line - MZ.hillFoot + 0.6) * T);
function cliffSprite(): HTMLCanvasElement {
  const w = Math.round((MZ.cliff.x1 - MZ.cliff.x0) * T);
  const h = CLIFF_H;
  return cached('mz-cliff', w, h, (c) => {
    const rand = seeded(820);
    // 崖壁：灰色花崗岩、一條條的節理、頂上長草
    px(c, '#8f897d', 0, 8, w, h - 8);
    for (let i = 0; i < 70; i += 1) {
      const x = Math.floor(rand() * w);
      const y = 10 + Math.floor(rand() * (h - 14));
      const bw = 10 + Math.floor(rand() * 22);
      const bh = 6 + Math.floor(rand() * 10);
      px(c, rand() < 0.5 ? '#a39d90' : '#9a9387', x, y, bw, bh);
      px(c, '#b6b0a3', x, y, bw, 1);
      px(c, '#77716a', x, y + bh, bw, 1);
    }
    for (let x = 0; x < w; x += 3) blob(c, x, 8 + Math.sin(x * 0.3) * 2, 3 + rand() * 2, rand() < 0.5 ? '#5f8a4a' : '#7aa863');
    // 大拱口
    const ax0 = Math.round((MZ.arch.x0 - MZ.cliff.x0) * T);
    const ax1 = Math.round((MZ.arch.x1 - MZ.cliff.x0) * T);
    const atop = Math.round((MZ.arch.top - MZ.hillFoot + 0.6) * T);
    const aw = ax1 - ax0;
    const acx = ax0 + aw / 2;
    const archPath = () => {
      c.beginPath();
      c.moveTo(ax0, h);
      c.lineTo(ax0, atop + aw / 2);
      c.arc(acx, atop + aw / 2, aw / 2, Math.PI, 0);
      c.lineTo(ax1, h);
      c.closePath();
    };
    // 拱圈的條石邊
    c.save();
    c.lineWidth = 5;
    c.strokeStyle = '#b8b2a5';
    archPath();
    c.stroke();
    c.restore();
    archPath();
    c.fillStyle = '#1b2226';
    c.fill();
    // 往裡面縮的坑道壁（透視）、更深處的交叉口
    c.save();
    archPath();
    c.clip();
    const inset = 12;
    c.fillStyle = '#2a3236';
    c.beginPath();
    c.moveTo(ax0, h);
    c.lineTo(ax0 + inset, h - 10);
    c.lineTo(ax0 + inset, atop + aw / 2 + 6);
    c.lineTo(ax0, atop + aw / 2);
    c.fill();
    c.beginPath();
    c.moveTo(ax1, h);
    c.lineTo(ax1 - inset, h - 10);
    c.lineTo(ax1 - inset, atop + aw / 2 + 6);
    c.lineTo(ax1, atop + aw / 2);
    c.fill();
    // 鑿痕
    for (let y = atop + 10; y < h - 10; y += 4) {
      px(c, '#353e42', ax0 + 2, y, inset - 4, 1);
      px(c, '#353e42', ax1 - inset + 2, y + 2, inset - 4, 1);
    }
    // 深處橫過去的水道（井字的一橫）：左右兩邊都通出去
    px(c, '#0e1416', ax0 + inset, h - 34, aw - inset * 2, 24);
    px(c, '#222a2e', ax0 + inset + 6, h - 34, aw - inset * 2 - 12, 2);
    c.restore();
    // 人走的小坑道口（拱口東邊）＋刻字
    const dx0 = Math.round((24.8 - MZ.cliff.x0) * T);
    px(c, '#b8b2a5', dx0 - 3, h - 30, 22, 30);
    px(c, '#1b2226', dx0, h - 26, 16, 26);
    blob(c, dx0 + 8, h - 26, 8, '#1b2226');
    px(c, '#b8b2a5', dx0 - 3, h - 34, 22, 3);
    // 「北海坑道」紅字刻在崖壁上
    px(c, '#ece6d8', ax1 + 8, atop + 4, 48, 15);
    px(c, '#c9c2b2', ax1 + 8, atop + 18, 48, 1);
    text(c, '北海坑道', ax1 + 32, atop + 11.5, '#b8281e', `900 10px ${SERIF_TC}`);
  });
}
// 拱口裡的水：水面的波光、坑道裡的燈、划進划出的獨木舟（從深處的交叉口橫過去）
function drawTunnelWater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const ax0 = MZ.arch.x0 * T;
  const ax1 = MZ.arch.x1 * T;
  const aw = ax1 - ax0;
  const acx = ax0 + aw / 2;
  const atop = MZ.arch.top * T;
  const by = MZ.cliff.line * T;
  c.save();
  c.beginPath();
  c.moveTo(ax0, by);
  c.lineTo(ax0, atop + aw / 2);
  c.arc(acx, atop + aw / 2, aw / 2, Math.PI, 0);
  c.lineTo(ax1, by);
  c.closePath();
  c.clip();
  // 水面（從拱腳到深處）
  const wy = by - 22;
  const water = c.createLinearGradient(0, wy, 0, by);
  water.addColorStop(0, d.night ? '#1e4a58' : '#16323a');
  water.addColorStop(1, d.night ? '#2f6f80' : '#2a5a66');
  c.fillStyle = water;
  c.fillRect(ax0, wy, aw, by - wy);
  for (let k = 0; k < 8; k += 1) {
    const y = wy + 3 + ((k * 7) % 18);
    const x = ax0 + 6 + ((k * 23 + d.seconds * (4 + (k % 3))) % (aw - 16));
    px(c, `rgba(200,240,240,${0.2 + 0.15 * Math.sin(d.seconds * 2 + k)})`, Math.round(x), Math.round(y), 5, 1);
  }
  // 坑道壁上的燈（晚上亮、倒映在水裡）
  for (const [lx, ly] of [[ax0 + 6, atop + 34], [ax1 - 7, atop + 34], [ax0 + 16, atop + 44], [ax1 - 17, atop + 44]] as const) {
    px(c, d.night ? '#ffe9a8' : '#8a8470', lx, ly, 2, 2);
    if (d.night) {
      glow(c, lx + 1, ly + 1, 9, '255, 220, 150', 0.7);
      px(c, 'rgba(255,220,150,0.45)', lx - 1, wy + 6 + ((lx * 3) % 8), 4, 1);
    }
  }
  // 獨木舟：從深處的交叉口左邊划到右邊，一趟 26 秒
  const t = (d.seconds % 26) / 26;
  const kx = ax0 - 24 + t * (aw + 48);
  const ky = by - 24;
  px(c, '#e8742a', Math.round(kx - 9), ky, 18, 3);
  px(c, '#b8541a', Math.round(kx - 7), ky + 3, 14, 1);
  px(c, '#2f5a8a', Math.round(kx - 2), ky - 6, 4, 6);
  px(c, '#f0c8a0', Math.round(kx - 1), ky - 9, 3, 3);
  const paddle = Math.sin(d.seconds * 4) > 0 ? 1 : -1;
  px(c, '#d8c080', Math.round(kx - 6), ky - 3 + paddle, 12, 1);
  c.restore();
}
// 坑道口的軍人銅像
function drawSoldier(c: CanvasRenderingContext2D): void {
  const cx = Math.round(27.6 * T);
  const by = Math.round(18.3 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 8, by - 1, 16, 3);
  ashlar(c, cx - 7, by - 8, 14, 8, '#b8b2a5', '#9a9385');
  const bronze = '#6a5232';
  const hi = '#8a6c42';
  px(c, bronze, cx - 3, by - 30, 6, 12);
  px(c, hi, cx - 3, by - 30, 2, 12);
  px(c, bronze, cx - 3, by - 18, 2, 10);
  px(c, bronze, cx + 1, by - 18, 2, 10);
  px(c, bronze, cx - 2, by - 35, 5, 5);
  px(c, '#4a3a22', cx - 3, by - 37, 7, 3);
  // 扛著十字鎬
  px(c, bronze, cx + 3, by - 38, 1, 14);
  px(c, bronze, cx, by - 38, 8, 2);
}

// ── 閩東石頭屋：亂石砌的花崗岩牆、紅瓦四坡頂、瓦上一顆顆壓瓦石、小窗（紅、藍窗框）──
function stoneHouseSprite(i: number, upper: boolean): HTMLCanvasElement {
  const hs = (upper ? UPPER_HOUSES : LOWER_HOUSES)[i] ?? { x0: 0, x1: 4 };
  const w = Math.round((hs.x1 - hs.x0) * T);
  const tall = upper ? (i % 2 === 1 ? 64 : 56) : 42;
  return cached(`mz-house-${upper ? 'u' : 'l'}${i}`, w, tall, (c) => {
    const rand = seeded(400 + i * 17 + (upper ? 0 : 100));
    const roofH = upper ? 16 : 14;
    const wallTop = roofH - 2;
    rubbleWall(c, 2, wallTop, w - 4, tall - wallTop, 900 + i * 31 + (upper ? 0 : 7));
    // 牆角的大條石
    for (let y = wallTop; y < tall; y += 8) {
      px(c, '#cfc6b2', 2, y, 5, 7);
      px(c, '#cfc6b2', w - 7, y + 4, 5, 7);
    }
    // 紅瓦四坡頂
    c.fillStyle = ROOF_RED;
    c.beginPath();
    c.moveTo(0, roofH);
    c.lineTo(w, roofH);
    c.lineTo(w - 10, 2);
    c.lineTo(10, 2);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    for (let x = 0; x < w; x += 3) px(c, ROOF_DARK, x, 2, 1, roofH);
    px(c, 'rgba(255,255,255,0.2)', 0, 3, w, 1);
    c.restore();
    px(c, ROOF_DARK, 0, roofH - 1, w, 2);
    px(c, '#7a2a1a', 10, 1, w - 20, 2);
    // 壓瓦石：一顆顆灰色的石頭（防東北季風把瓦掀掉）
    for (let k = 0; k < Math.floor(w / 9); k += 1) {
      const sx = 8 + Math.floor(rand() * (w - 16));
      const sy = 4 + Math.floor(rand() * (roofH - 7));
      px(c, '#8a857a', sx, sy, 4, 3);
      px(c, '#b3ada0', sx, sy, 3, 1);
    }
    // 窗：上排兩層（兩排窗）、下排一層（中間是店門）
    const frame = i % 2 ? '#3a6a9a' : '#a8382a';
    const win = (x: number, y: number) => {
      px(c, '#cfc6b2', x - 1, y - 1, 10, 11);
      px(c, frame, x, y, 8, 9);
      px(c, '#2a3440', x + 1, y + 1, 6, 7);
      px(c, frame, x + 4, y + 1, 1, 7);
      px(c, frame, x + 1, y + 4, 6, 1);
    };
    if (upper) {
      const rows = tall >= 64 ? [wallTop + 6, wallTop + 26] : [wallTop + 6, wallTop + 24];
      for (const y of rows) {
        win(10, y);
        win(w - 18, y);
      }
      // 一樓中間的木門
      px(c, '#cfc6b2', w / 2 - 6, tall - 18, 12, 18);
      px(c, '#6a4a2e', w / 2 - 5, tall - 17, 10, 17);
      px(c, '#4a3220', w / 2, tall - 17, 1, 17);
      // 門聯
      px(c, '#c83a2a', w / 2 - 9, tall - 17, 2, 12);
      px(c, '#c83a2a', w / 2 + 7, tall - 17, 2, 12);
    } else {
      // 小店：寬一點的門面、木板門打開、上面掛招牌
      const shop = i === SHOP_HOUSES.noodle || i === SHOP_HOUSES.pastry;
      px(c, '#cfc6b2', w / 2 - 13, tall - 20, 26, 20);
      px(c, shop ? '#3a2c22' : '#6a4a2e', w / 2 - 12, tall - 19, 24, 19);
      if (shop) {
        // 店裡的檯面、暖暖的燈
        px(c, '#c9a070', w / 2 - 12, tall - 8, 24, 3);
        px(c, '#f0e4c4', w / 2 - 8, tall - 11, 5, 3);
        px(c, '#e8c890', w / 2 + 3, tall - 11, 5, 3);
        const name = i === SHOP_HOUSES.noodle ? '魚麵' : '芙蓉酥';
        px(c, '#f4efe2', w / 2 - 14, wallTop + 3, 28, 9);
        px(c, i === SHOP_HOUSES.noodle ? '#1f5fa8' : '#a8382a', w / 2 - 14, wallTop + 3, 28, 1);
        text(c, name, w / 2, wallTop + 8, i === SHOP_HOUSES.noodle ? '#1f5fa8' : '#a8382a', `900 7px ${FONT_TC}`);
      } else {
        for (let x = w / 2 - 10; x < w / 2 + 12; x += 4) px(c, '#4a3220', x, tall - 19, 1, 19);
      }
      win(5, wallTop + 6);
      win(w - 13, wallTop + 6);
    }
  });
}
function drawHouses(c: CanvasRenderingContext2D, upper: boolean): void {
  const list = upper ? UPPER_HOUSES : LOWER_HOUSES;
  const line = upper ? MZ.upperLine : MZ.lowerLine;
  list.forEach((hs, i) => blit(c, stoneHouseSprite(i, upper), hs.x0 * T, line * T));
}
// 民宿露台南緣的矮石牆
function drawTerraceWall(c: CanvasRenderingContext2D): void {
  const y = Math.round(MZ.terraceY1 * T);
  const x0 = MZ.village.x0 * T;
  const x1 = MZ.village.x1 * T;
  px(c, '#9d9483', x0, y - 4, x1 - x0, 5);
  px(c, '#c4bba9', x0, y - 4, x1 - x0, 1);
  for (let x = x0 + 3; x < x1; x += 9) px(c, '#857c6c', x, y - 3, 1, 4);
}
// 民宿露台的小圓桌（兩杯咖啡）
function drawCafeTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 7, by + 1, 14, 2);
  px(c, '#4a4d55', cx - 1, by - 7, 2, 8);
  px(c, '#4a4d55', cx - 4, by, 8, 1);
  px(c, '#f2efe8', cx - 7, by - 9, 14, 3);
  px(c, '#d8d2c4', cx - 7, by - 7, 14, 1);
  px(c, '#ffffff', cx - 5, by - 12, 3, 3);
  px(c, '#6a4a2e', cx - 5, by - 12, 3, 1);
  px(c, '#ffffff', cx + 2, by - 12, 3, 3);
  px(c, '#6a4a2e', cx + 2, by - 12, 3, 1);
}
// 露台的帆布椅（坐的人畫在上面）
function drawTerraceChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#6a4a2e', cx - 5, by - 12, 1, 13);
  px(c, '#6a4a2e', cx + 4, by - 12, 1, 13);
  px(c, '#3a7aa8', cx - 5, by - 12, 10, 6);
  px(c, '#f4f1e8', cx - 5, by - 9, 10, 1);
  px(c, '#6a4a2e', cx - 5, by - 4, 10, 2);
}
// 魚麵店門口的矮桌（桌上兩碗麵）
function drawLowTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 11, by + 1, 22, 3);
  px(c, '#5a3e26', cx - 9, by - 5, 2, 6);
  px(c, '#5a3e26', cx + 7, by - 5, 2, 6);
  px(c, '#8a5a32', cx - 11, by - 8, 22, 4);
  px(c, '#b07a46', cx - 11, by - 8, 22, 1);
  for (const dx of [-6, 3]) {
    px(c, '#f4f0e6', cx + dx, by - 11, 5, 3);
    px(c, '#f0e8d0', cx + dx + 1, by - 11, 3, 1);
  }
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
  const s = MATSU_SEATS[i];
  if (!s) return;
  if (i >= 4 && i < 8) drawTerraceChair(c, s.x, s.y);
  else if (i >= 8 && i < 10) drawWoodStool(c, s.x, s.y);
}

// 過水道的小橋：石板橋面、兩邊的石欄杆
function drawBridgeRail(c: CanvasRenderingContext2D, y: number): void {
  const x0 = MZ.channel.x0 * T - 6;
  const x1 = MZ.channel.x1 * T + 6;
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', x0, by, x1 - x0, 2);
  px(c, '#bdb6a8', x0, by - 8, x1 - x0, 3);
  px(c, '#dcd6c8', x0, by - 8, x1 - x0, 1);
  for (let x = x0; x <= x1 - 3; x += 10) px(c, '#a39c8e', x, by - 6, 3, 6);
}
// 橋下（路面）的水道邊：路面蓋在水上，看得到水道進出的口
function drawBridgeDeck(c: CanvasRenderingContext2D): void {
  const x0 = MZ.channel.x0 * T - 3;
  const x1 = MZ.channel.x1 * T + 3;
  px(c, '#cdc6b6', x0, MZ.path.y0 * T, x1 - x0, (MZ.path.y1 - MZ.path.y0) * T);
  for (let x = x0; x < x1; x += 12) px(c, '#b3ac9c', x, MZ.path.y0 * T, 1, (MZ.path.y1 - MZ.path.y0) * T);
  px(c, '#8f897d', x0, MZ.path.y1 * T - 1, x1 - x0, 4);
}

// ── 福澳港旅客服務中心：白色現代建築、藍色的屋簷、大片玻璃、門口的站牌 ──
const TERMINAL_H = 64;
function terminalSprite(): HTMLCanvasElement {
  const t = MZ.terminal;
  const w = Math.round((t.x1 - t.x0) * T);
  const h = TERMINAL_H;
  return cached('mz-terminal', w, h, (c) => {
    const cx = w / 2;
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    px(c, '#f2f0ea', 0, 16, w, h - 16);
    // 斜斜的藍色屋頂（像船帆）
    c.fillStyle = '#2f6aa8';
    c.beginPath();
    c.moveTo(-2, 18);
    c.lineTo(w + 2, 18);
    c.lineTo(w - 20, 4);
    c.lineTo(cx + 10, 0);
    c.lineTo(22, 6);
    c.closePath();
    c.fill();
    px(c, '#4a8ac8', 0, 16, w, 2);
    // 大片玻璃
    px(c, '#6aa8c8', 8, 24, w - 16, 18);
    for (let x = 8; x < w - 8; x += 12) px(c, '#e8eef2', x, 24, 1, 18);
    px(c, '#e8eef2', 8, 32, w - 16, 1);
    px(c, 'rgba(255,255,255,0.35)', 10, 25, 30, 4);
    // 招牌
    px(c, '#1f3a6a', cx - 34, 44, 68, 9);
    text(c, '福澳港 旅客服務中心', cx, 48.6, '#ffffff', `900 6px ${FONT_TC}`);
    // 自動門
    px(c, '#4a6a80', cx - 9, h - 11, 18, 11);
    px(c, '#9ac8e0', cx - 8, h - 10, 7, 10);
    px(c, '#9ac8e0', cx + 1, h - 10, 7, 10);
    // 兩邊的窗
    for (const x of [8, w - 26]) {
      px(c, '#9ac8e0', x, h - 10, 18, 7);
      px(c, '#e8eef2', x + 9, h - 10, 1, 7);
    }
    // 屋頂上的旗桿、小雷達
    px(c, '#8a929c', w - 14, -0, 1, 8);
  });
}
// 門口的船班看板
function drawFerryBoard(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(42.6 * T);
  const by = Math.round(26.4 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 10, by - 1, 20, 3);
  px(c, '#3a3d45', cx - 8, by - 22, 2, 22);
  px(c, '#3a3d45', cx + 6, by - 22, 2, 22);
  px(c, '#15171f', cx - 11, by - 30, 22, 14);
  const blink = Math.floor(d.seconds * 2) % 2 === 0;
  text(c, '基隆', cx - 5, by - 26, '#ffd23f', `900 4px ${FONT_TC}`);
  text(c, blink ? '登船' : '準點', cx + 5, by - 26, '#7aee6a', `900 4px ${FONT_TC}`);
  text(c, '東引', cx - 5, by - 20, '#ffd23f', `900 4px ${FONT_TC}`);
  text(c, '準點', cx + 5, by - 20, '#7aee6a', `900 4px ${FONT_TC}`);
}

// 廟埕的花崗岩花台（種了紅色的花）
const PLANTERS: [number, number][] = [[2.6, 23.2], [12.4, 23.2]];
function drawPlanter(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 13, by - 1, 26, 3);
  ashlar(c, cx - 12, by - 9, 24, 9, '#bfb8a9', '#a19a8b');
  for (let k = 0; k < 9; k += 1) {
    const fx = cx - 10 + k * 2.5;
    blob(c, fx, by - 11 - (k % 2) * 2, 3, k % 3 ? '#4f8a3c' : '#5f9a48');
  }
  for (const dx of [-8, -3, 2, 7]) px(c, dx % 2 ? '#e8463a' : '#f2c94a', cx + dx, by - 14 + (dx % 3), 2, 2);
}
// 曬漁網的架子（橘色的浮球）
function drawNetRack(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 16, by - 1, 32, 3);
  px(c, '#6a4a2e', cx - 15, by - 22, 2, 22);
  px(c, '#6a4a2e', cx + 13, by - 22, 2, 22);
  px(c, '#6a4a2e', cx - 16, by - 23, 32, 2);
  c.strokeStyle = 'rgba(70,110,90,0.8)';
  c.lineWidth = 1;
  for (let k = 0; k < 7; k += 1) {
    c.beginPath();
    c.moveTo(cx - 13 + k * 4.3, by - 21);
    c.quadraticCurveTo(cx - 12 + k * 4.3, by - 10, cx - 13 + k * 4.3 + 1, by - 3);
    c.stroke();
  }
  for (let y2 = by - 18; y2 < by - 3; y2 += 4) px(c, 'rgba(70,110,90,0.6)', cx - 13, y2, 26, 1);
  for (const dx of [-11, -4, 4, 10]) blob(c, cx + dx, by - 20, 2, '#f08a2a');
}

// ── 碉堡：迷彩水泥、黑黑的射口 ──
function drawBunker(c: CanvasRenderingContext2D): void {
  const cx = Math.round(51.6 * T);
  const by = Math.round(25.6 * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 30, by - 1, 60, 4);
  c.fillStyle = '#8a8a72';
  c.beginPath();
  c.moveTo(cx - 28, by);
  c.lineTo(cx - 24, by - 22);
  c.lineTo(cx + 24, by - 22);
  c.lineTo(cx + 28, by);
  c.closePath();
  c.fill();
  // 迷彩斑塊
  for (const [x, y, w2, h2, col] of [[-20, -18, 12, 6, '#6a6e52'], [-2, -14, 14, 7, '#5a5e44'], [10, -20, 10, 5, '#9a8a62'], [-14, -8, 10, 5, '#9a8a62'], [14, -9, 10, 6, '#6a6e52']] as const) {
    px(c, col, cx + x, by + y, w2, h2);
  }
  px(c, '#7a7a64', cx - 26, by - 24, 52, 3);
  // 射口
  px(c, '#15171f', cx - 16, by - 14, 10, 3);
  px(c, '#15171f', cx + 6, by - 14, 10, 3);
  px(c, '#2a2c32', cx - 4, by - 10, 8, 10);
  // 頂上長草
  for (let x = cx - 24; x < cx + 24; x += 4) px(c, '#6f9a58', x, by - 26 + ((x >> 2) % 2), 3, 2);
}

// ── 客輪（台馬輪那樣的白色客貨船）：藍色船身、白色上層、一排排窗、藍色的煙囪 ──
const SHIP_W = 352;
const SHIP_H = 92;
function shipSprite(night: boolean): HTMLCanvasElement {
  return cached(night ? 'mz-ship-n' : 'mz-ship-d', SHIP_W, SHIP_H, (c) => {
    const w = SHIP_W;
    const h = SHIP_H;
    const win = night ? '#ffe9a8' : '#2a4a66';
    // 船身：船頭在左（西）、尖尖往上翹
    c.fillStyle = '#1f4f8a';
    c.beginPath();
    c.moveTo(0, h - 34);
    c.lineTo(w - 6, h - 34);
    c.lineTo(w, h - 30);
    c.lineTo(w - 4, h);
    c.lineTo(22, h);
    c.closePath();
    c.fill();
    // 白色的上半船身、藍色的腰帶
    c.fillStyle = '#f6f6f2';
    c.beginPath();
    c.moveTo(0, h - 34);
    c.lineTo(w - 6, h - 34);
    c.lineTo(w - 4, h - 20);
    c.lineTo(12, h - 20);
    c.closePath();
    c.fill();
    px(c, '#2f8ad0', 10, h - 22, w - 16, 3);
    px(c, '#163a66', 22, h - 4, w - 26, 4);
    // 船身上的字（通用，不畫商標）
    text(c, 'MATSU ⇄ KEELUNG', 70, h - 13, '#ffffff', `900 7px ${FONT_TC}`, 'center');
    // 一排舷窗
    for (let x = 30; x < w - 16; x += 9) px(c, win, x, h - 29, 4, 4);
    // 上層甲板（三層，往船尾收）
    const deck = (x0: number, x1: number, y: number, hh: number) => {
      px(c, '#fbfbf8', x0, y, x1 - x0, hh);
      px(c, '#d8dbe0', x0, y + hh - 1, x1 - x0, 1);
      for (let x = x0 + 6; x < x1 - 6; x += 8) px(c, win, x, y + 3, 6, hh - 7);
      // 欄杆
      px(c, '#c9ced6', x0, y - 3, x1 - x0, 1);
      for (let x = x0; x < x1; x += 4) px(c, '#c9ced6', x, y - 3, 1, 3);
    };
    deck(40, w - 20, h - 48, 14);
    deck(56, w - 40, h - 62, 14);
    deck(70, w - 90, h - 74, 12);
    // 駕駛台（船頭那邊，斜斜的大窗）
    px(c, '#fbfbf8', 60, h - 86, 54, 12);
    px(c, '#2a3a4a', 64, h - 83, 46, 5);
    if (night) px(c, 'rgba(120,220,255,0.6)', 64, h - 83, 46, 5);
    // 煙囪：藍色、頂上黑色
    px(c, '#f6f6f2', w - 120, h - 90, 22, 16);
    px(c, '#2f6aa8', w - 120, h - 84, 22, 6);
    px(c, '#15171f', w - 120, h - 92, 22, 3);
    // 雷達桅杆
    px(c, '#9aa3b2', 88, h - 92, 2, 8);
    px(c, '#c9ced6', 82, h - 91, 14, 2);
    // 船尾的車輛甲板門
    px(c, '#163a66', w - 30, h - 34, 20, 14);
    px(c, '#2f6aa8', w - 28, h - 32, 16, 10);
    // 救生艇（橘色）
    for (const x of [140, 190, 240]) px(c, '#f08a2a', x, h - 52, 16, 4);
  });
}
// 客輪的時刻：一趟 160 秒：0–22 秒從東邊開進來（船頭朝西）、22–110 秒靠岸（舷梯放下）、
// 110–124 秒收舷梯、慢慢原地轉向（從側面看，船身先變窄再換成船頭朝東）、124–146 秒往東開出去，之後外海沒有船
const SHIP_CYCLE = 160;
interface ShipState {
  x: number;
  // 往哪邊開：-1 往西（船頭朝西）、1 往東
  dir: -1 | 1;
  // 水平的縮放：1 船頭朝西、-1 船頭朝東，中間是轉向中
  sx: number;
  docked: boolean;
  moving: boolean;
  visible: boolean;
}
function shipState(seconds: number): ShipState {
  const t = seconds % SHIP_CYCLE;
  const dock = MZ.ship.x0 * T;
  const away = W + 12;
  if (t < 22) {
    const k = t / 22;
    const e = 1 - Math.pow(1 - k, 2);
    return { x: away + (dock - away) * e, dir: -1, sx: 1, docked: false, moving: true, visible: true };
  }
  if (t < 110) return { x: dock, dir: -1, sx: 1, docked: true, moving: false, visible: true };
  if (t < 124) {
    const k = (t - 110) / 14;
    const e = (1 - Math.cos(Math.PI * k)) / 2;
    return { x: dock + e * 10, dir: 1, sx: Math.cos(Math.PI * e), docked: false, moving: false, visible: true };
  }
  if (t < 146) {
    const k = (t - 124) / 22;
    return { x: dock + 10 + (away - dock - 10) * k * k, dir: 1, sx: -1, docked: false, moving: true, visible: true };
  }
  return { x: away, dir: 1, sx: -1, docked: false, moving: false, visible: false };
}
// 客輪的窗光（跟著船走，每幀在 drawShip 裡改位置）
const SHIP_LIGHT_AT = [0.25, 0.45, 0.65, 0.85];
const SHIP_LIGHTS: { x: number; y: number; r: number; color: string }[] = SHIP_LIGHT_AT.map(() => ({ x: 0, y: MZ.ship.water * T - 50, r: 0, color: 'rgba(255, 230, 170, 0.45)' }));
function drawShip(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = shipState(d.seconds);
  const mid = s.x + SHIP_W / 2;
  SHIP_LIGHTS.forEach((l, k) => {
    l.x = mid + ((SHIP_LIGHT_AT[k] ?? 0.5) - 0.5) * SHIP_W * s.sx;
    l.r = s.visible ? 46 * Math.max(0.4, Math.abs(s.sx)) : 0;
  });
  if (!s.visible) return;
  const by = MZ.ship.water * T + Math.round(Math.sin(d.seconds * 0.5) * 0.7);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, MZ.H * T);
  c.clip();
  // 開動時船尾的白浪
  if (s.moving) {
    const tail = s.dir < 0 ? s.x + SHIP_W : s.x;
    for (let k = 0; k < 10; k += 1) {
      const wx = tail + (s.dir < 0 ? 1 : -1) * (k * 8 + ((d.seconds * 20) % 8));
      px(c, `rgba(255,255,255,${0.6 - k * 0.05})`, Math.round(wx), Math.round(by - 2 + (k % 2) * 3), 7, 2);
    }
  }
  // 轉向中：船尾、船頭推出來的一圈白浪
  if (!s.moving && !s.docked) {
    for (let k = 0; k < 8; k += 1) {
      const wx = mid + Math.cos(d.seconds * 0.8 + k) * SHIP_W * 0.45;
      px(c, 'rgba(255,255,255,0.5)', Math.round(wx), Math.round(by - 1 + (k % 3)), 6, 1);
    }
  }
  const hw = (SHIP_W / 2) * Math.abs(s.sx);
  px(c, 'rgba(10,30,45,0.35)', Math.round(mid - hw + 6), by + 1, Math.max(4, Math.round(hw * 2 - 12)), 3);
  const sprite = shipSprite(d.night);
  c.translate(Math.round(mid), 0);
  // 太窄就看起來像紙片：最窄留 0.12（船頭正對畫面的時候）
  const sx = Math.abs(s.sx) < 0.12 ? (s.sx < 0 ? -0.12 : 0.12) : s.sx;
  c.scale(sx, 1);
  blit(c, sprite, -SHIP_W / 2, by);
  c.restore();
}
// 舷梯：靠岸的時候從船身放到碼頭上
function drawGangway(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (!shipState(d.seconds).docked) return;
  const gx = Math.round(MZ.gangwayX * T);
  const top = Math.round(MZ.ship.water * T - 22);
  const bot = Math.round((MZ.quay.y0 + 0.5) * T);
  for (let y = top; y < bot; y += 1) {
    const k = (y - top) / (bot - top);
    px(c, '#8a929c', gx - 4 + Math.round(k * 8), y, 9, 1);
  }
  px(c, '#d8dde2', gx - 5, top - 4, 1, bot - top);
  px(c, '#d8dde2', gx + 12, top - 4, 1, bot - top);
}
// 繫船柱＋纜繩（靠岸時才繫上）
const BOLLARDS = [32, 37, 47.6, 52.4];
function drawBollard(c: CanvasRenderingContext2D, x: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round((MZ.quay.y0 + 0.45) * T);
  if (shipState(d.seconds).docked) {
    c.strokeStyle = '#d8c8a0';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx, by - 5);
    c.quadraticCurveTo(cx + (x < 42 ? 4 : -4), by - 6, cx + (x < 42 ? 10 : -10), MZ.ship.water * T - 18);
    c.stroke();
  }
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by, 7, 2);
  px(c, '#2a2a30', cx - 2, by - 6, 5, 6);
  px(c, '#2a2a30', cx - 3, by - 7, 7, 2);
  px(c, '#4a4a52', cx - 1, by - 6, 1, 5);
}
// 碼頭的燈柱
const QUAY_LAMPS: [number, number][] = [[34.6, 36.65], [42, 36.65], [55.6, 36.65]];
// 碼頭盡頭的紅色燈塔（小小的）
function drawQuayBeacon(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round((MZ.quay.x1 - 0.5) * T);
  const by = Math.round((MZ.quay.y1 - 0.2) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by - 1, 10, 3);
  px(c, '#d8382a', cx - 4, by - 26, 8, 26);
  px(c, '#f4f4f4', cx - 4, by - 18, 8, 4);
  px(c, '#f4f4f4', cx - 4, by - 8, 8, 4);
  px(c, '#2a2c32', cx - 5, by - 30, 10, 4);
  const on = d.night && Math.floor(d.seconds) % 3 === 0;
  px(c, on ? '#ff6a5a' : '#8a2a22', cx - 2, by - 33, 4, 3);
  if (on) glow(c, cx, by - 32, 14, '255, 90, 70', 0.8);
}

// 下錨的漁船（晚上點漁火）
const BOATS: [number, number][] = [[4.6, 32.4], [17.6, 31.2], [3.2, 40.8], [23, 39.6]];
function drawBoat(c: CanvasRenderingContext2D, x: number, y: number, k: number, d: DrawCtx): void {
  const bob = Math.round(Math.sin(d.seconds * 1.1 + k * 1.7) * 1.2);
  const cx = Math.round(x * T);
  const by = Math.round(y * T) + bob;
  px(c, 'rgba(10,30,45,0.3)', cx - 18, by + 1, 36, 2);
  c.fillStyle = k % 2 ? '#2f6aa8' : '#c8382a';
  c.beginPath();
  c.moveTo(cx - 18, by - 8);
  c.lineTo(cx + 18, by - 8);
  c.lineTo(cx + 13, by);
  c.lineTo(cx - 14, by);
  c.closePath();
  c.fill();
  px(c, '#f4f4f0', cx - 18, by - 9, 36, 2);
  px(c, '#f4f4f0', cx - 4, by - 18, 12, 9);
  px(c, '#2a3a4a', cx - 2, by - 16, 3, 3);
  px(c, '#2a3a4a', cx + 3, by - 16, 3, 3);
  px(c, '#6a5a4a', cx - 12, by - 22, 1, 13);
  px(c, d.night ? '#fff1a8' : '#d8d2b8', cx - 14, by - 22, 5, 3);
}

// ── 海景：近岸的消波塊、碼頭南邊的防波堤、海上的一座小礁島、海鳥 ──
// 消波塊（四腳的水泥塊，從斜上看）
function drawTetrapod(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x);
  const by = Math.round(y);
  const body = k % 3 === 0 ? '#a9a8a2' : k % 3 === 1 ? '#bdbcb5' : '#9a9993';
  px(c, 'rgba(10,30,45,0.3)', cx - 6, by, 13, 2);
  // 胖胖的水泥塊：中間一團、往左右下方伸出兩隻短腳、往前一隻、往上一隻短短的
  px(c, body, cx - 4, by - 7, 9, 6);
  px(c, body, cx - 7, by - 4, 4, 4);
  px(c, body, cx + 4, by - 4, 4, 4);
  px(c, body, cx - 2, by - 2, 5, 3);
  px(c, body, cx - 2, by - 10, 5, 4);
  px(c, 'rgba(255,255,255,0.35)', cx - 2, by - 10, 4, 1);
  px(c, 'rgba(255,255,255,0.25)', cx - 4, by - 7, 3, 1);
  px(c, 'rgba(0,0,0,0.2)', cx + 2, by - 6, 3, 4);
  px(c, 'rgba(0,0,0,0.2)', cx + 4, by - 1, 4, 1);
}
const TETRA_ROWS: { x0: number; x1: number; y: number }[] = [
  { x0: 0.4, x1: 3.2, y: 28.75 },
  { x0: 12.4, x1: 17.6, y: 28.75 },
  { x0: 45.4, x1: 57.6, y: 28.75 },
];
function drawTetraRow(c: CanvasRenderingContext2D, row: { x0: number; x1: number; y: number }): void {
  let k = 0;
  for (let x = row.x0 * T + 4; x < row.x1 * T - 4; x += 9, k += 1) drawTetrapod(c, x, row.y * T + (k % 2) * 3 - 2, k);
}
// 防波堤：碼頭南邊一道長長的水泥堤，靠外海那側堆滿消波塊，西端一座綠色的燈桿
const BREAKWATER = { x0: 33.6, x1: MZ.W, y0: 40.3, y1: 41.1 };
function drawBreakwater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const b = BREAKWATER;
  const x0 = b.x0 * T;
  const x1 = b.x1 * T;
  px(c, 'rgba(10,30,45,0.35)', x0 + 2, b.y1 * T, x1 - x0, 4);
  px(c, '#b8b7b0', x0, b.y0 * T, x1 - x0, (b.y1 - b.y0) * T);
  px(c, '#d6d5ce', x0, b.y0 * T, x1 - x0, 2);
  for (let x = x0 + 12; x < x1; x += 20) px(c, '#a2a19a', x, b.y0 * T, 1, (b.y1 - b.y0) * T);
  // 打在堤上的白浪
  for (let x = x0; x < x1; x += 7) {
    const yy = b.y0 * T - 2 + Math.sin(x * 0.09 + d.seconds * 1.3) * 1.2;
    px(c, 'rgba(255,255,255,0.6)', Math.round(x), Math.round(yy), 5, 1);
  }
  // 外海那側的消波塊
  let k = 0;
  for (let x = x0 + 4; x < x1 - 2; x += 8, k += 1) drawTetrapod(c, x, b.y1 * T + 6 + (k % 2) * 3, k);
  // 堤頭的綠色燈桿（晚上一閃一閃）
  const cx = Math.round(x0 + 6);
  const by = Math.round(b.y1 * T - 2);
  px(c, '#2f8a4a', cx - 3, by - 24, 6, 24);
  px(c, '#f4f4f4', cx - 3, by - 16, 6, 3);
  px(c, '#2a2c32', cx - 4, by - 27, 8, 3);
  const on = d.night && Math.floor(d.seconds + 1) % 3 === 0;
  px(c, on ? '#7aff9a' : '#2a6a3a', cx - 2, by - 30, 4, 3);
  if (on) glow(c, cx, by - 29, 12, '120, 255, 160', 0.8);
}
// 海上的小礁島：花崗岩的大石頭、石縫裡的草，上面站著幾隻海鳥（沒有特定是哪一座）
const ISLET = { x: 11.8, y: 36.6 };
function drawIslet(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(ISLET.x * T);
  const by = Math.round(ISLET.y * T);
  // 水面的影子、一圈白浪
  c.fillStyle = 'rgba(10,30,45,0.3)';
  c.beginPath();
  c.ellipse(cx, by, 50, 8, 0, 0, Math.PI * 2);
  c.fill();
  for (let k = 0; k < 18; k += 1) {
    const ang = (k / 18) * Math.PI * 2 + d.seconds * 0.15;
    const r = 1 + Math.sin(d.seconds * 1.2 + k) * 0.06;
    px(c, 'rgba(255,255,255,0.6)', Math.round(cx + Math.cos(ang) * 48 * r), Math.round(by + Math.sin(ang) * 7 * r), 4, 1);
  }
  // 一顆顆疊起來的花崗岩
  const rocks: [number, number, number, number, string][] = [
    [-44, -10, 22, 11, '#8f897d'],
    [-28, -24, 26, 25, '#a39d90'],
    [-6, -34, 30, 35, '#b3ad9f'],
    [18, -20, 24, 21, '#9a9387'],
    [34, -9, 14, 10, '#8a8478'],
  ];
  for (const [x, y, w2, h2, col] of rocks) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(cx + x, by);
    c.quadraticCurveTo(cx + x + 2, by + y, cx + x + w2 / 2, by + y);
    c.quadraticCurveTo(cx + x + w2 - 2, by + y, cx + x + w2, by);
    c.closePath();
    c.fill();
    px(c, 'rgba(255,255,255,0.25)', cx + x + Math.round(w2 * 0.3), by + y + 1, Math.round(w2 * 0.35), 1);
    px(c, 'rgba(0,0,0,0.15)', cx + x + Math.round(w2 * 0.6), by + y + 4, 2, h2 - 5);
  }
  // 石縫裡的草、鳥糞的白點
  for (const [x, y] of [[-20, -20], [-14, -22], [2, -30], [8, -31], [24, -17]] as const) {
    blob(c, cx + x, by + y, 2.5, '#6f9a58');
  }
  for (const [x, y] of [[-2, -26], [12, -24], [-24, -14], [28, -12]] as const) px(c, '#f2f0ea', cx + x, by + y, 2, 1);
  // 站在石頭上的海鳥（偶爾轉頭）
  for (const [x, y, k] of [[-2, -34, 0], [10, -33, 1], [26, -20, 2]] as const) {
    const look = Math.floor(d.seconds * 0.5 + k * 1.3) % 2 ? 1 : -1;
    px(c, '#f6f6f2', cx + x - 2, by + y - 5, 5, 4);
    px(c, '#8a929c', cx + x - 2, by + y - 4, 3, 2);
    px(c, '#f6f6f2', cx + x + look, by + y - 7, 2, 2);
    px(c, '#f2b030', cx + x + look * 2 + (look > 0 ? 1 : -1), by + y - 6, 1, 1);
    px(c, '#e8a030', cx + x, by + y - 1, 1, 1);
  }
}
// 飛過海面的海鳥（繞著大圈慢慢飛，翅膀上下拍）
function drawGulls(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const gulls: [number, number, number, number, number][] = [
    [10, 33, 7, 2.2, 0],
    [16, 35, 5, 1.6, 2.1],
    [26, 40.2, 6, 1.2, 4],
  ];
  for (const [ox, oy, rx, ry, ph] of gulls) {
    const t = d.seconds * 0.22 + ph;
    const x = Math.round((ox + Math.cos(t) * rx) * T);
    const y = Math.round((oy + Math.sin(t) * ry) * T - 26);
    const up = Math.sin(d.seconds * 6 + ph * 3) > 0;
    px(c, 'rgba(10,30,45,0.18)', x - 3, y + 30, 6, 1);
    c.strokeStyle = '#f6f6f2';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 6, y + (up ? -3 : 1));
    c.quadraticCurveTo(x - 3, y - (up ? 3 : 0), x, y);
    c.quadraticCurveTo(x + 3, y - (up ? 3 : 0), x + 6, y + (up ? -3 : 1));
    c.stroke();
    px(c, '#8a929c', x - 1, y, 2, 1);
  }
}

// ── 海浪、藍眼淚 ──
// 海面的波光（避開碼頭）、岸邊一推一推的白浪
const inQuay = (x: number, y: number): boolean => {
  const q = MZ.quay;
  const st = MZ.stem;
  return (x > q.x0 * T - 2 && x < q.x1 * T + 2 && y > q.y0 * T - 2 && y < q.y1 * T + 4) || (x > st.x0 * T - 2 && x < st.x1 * T + 2 && y < q.y0 * T);
};
function drawSea(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  for (let i = 0; i < 70; i += 1) {
    const y = SHORE + 10 + (((i * 37) % 97) / 97) * (MZ.H * T - SHORE - 12);
    const x = ((i * 131 + s * (5 + (i % 4) * 2)) % (W + 20)) - 10;
    if (inQuay(x, y) || inQuay(x + 8, y)) continue;
    px(c, `rgba(235,250,255,${0.25 + 0.2 * Math.sin(s * 1.4 + i)})`, Math.round(x), Math.round(y), 5 + (i % 3) * 3, 1);
  }
  // 岸邊的白浪：沿著海堤前後推
  for (let x = 0; x < W; x += 6) {
    if (inQuay(x + 3, SHORE + 4)) continue;
    if (x + 6 > MZ.channel.x0 * T && x < MZ.channel.x1 * T) continue;
    const push = Math.sin(s * 0.9 + x * 0.004) * 2.5;
    const yy = SHORE + 7 + push + Math.sin(x * 0.05 + s) * 1.2;
    px(c, 'rgba(255,255,255,0.8)', x, Math.round(yy), 6, 2);
    px(c, 'rgba(255,255,255,0.3)', x, Math.round(yy + 3), 6, 1);
  }
  // 碼頭邊打上來的浪
  const q = MZ.quay;
  for (let x = q.x0 * T; x < q.x1 * T; x += 6) {
    const yy = q.y1 * T + 4 + Math.sin(x * 0.07 + s * 1.2) * 1.2;
    px(c, 'rgba(255,255,255,0.55)', Math.round(x), Math.round(yy), 5, 1);
  }
}

// 藍眼淚：浪花線上一顆一顆的小藍光點在閃，亮的那一段像一波一波沿著海岸跑過去（只在晚上）
interface TearPoint {
  x: number;
  y: number;
  ph: number;
  // 跟著岸邊的白浪前後推（海岸線上的點）
  foam: boolean;
}
const TEARS: TearPoint[] = [];
{
  const rand = seeded(2024);
  // 沿著海岸的浪花線
  for (let x = 2; x < W - 2; x += 2 + rand() * 3) {
    if (x > MZ.channel.x0 * T - 2 && x < MZ.channel.x1 * T + 2) continue;
    if (x > MZ.stem.x0 * T - 4 && x < MZ.stem.x1 * T + 4) continue;
    TEARS.push({ x, y: rand() * 3 - 1, ph: rand() * 6.28, foam: true });
    // 浪退下去的地方，零星幾點
    if (rand() < 0.25) TEARS.push({ x: x + rand() * 4, y: SHORE + 13 + rand() * 12, ph: rand() * 6.28, foam: false });
  }
  // 礁島一圈、防波堤靠港內那邊
  for (let k = 0; k < 26; k += 1) {
    const ang = (k / 26) * Math.PI * 2;
    TEARS.push({ x: 11.8 * T + Math.cos(ang) * (46 + rand() * 6), y: 36.6 * T + Math.sin(ang) * (6 + rand() * 2), ph: rand() * 6.28, foam: false });
  }
  for (let x = 33.6 * T; x < W; x += 5 + rand() * 5) TEARS.push({ x, y: 40.3 * T - 3 - rand() * 3, ph: rand() * 6.28, foam: false });
  // 碼頭邊、堤道兩側
  for (let x = MZ.quay.x0 * T; x < MZ.quay.x1 * T; x += 4 + rand() * 4) TEARS.push({ x, y: MZ.quay.y1 * T + 4 + rand() * 3, ph: rand() * 6.28, foam: false });
  for (let y = SHORE + 8; y < MZ.quay.y0 * T; y += 4 + rand() * 4) {
    TEARS.push({ x: MZ.stem.x0 * T - 3 - rand() * 3, y, ph: rand() * 6.28, foam: false });
    TEARS.push({ x: MZ.stem.x1 * T + 3 + rand() * 3, y, ph: rand() * 6.28, foam: false });
  }
}
// 岸邊白浪那條線（跟 drawSea 一樣的算法）
const foamY = (x: number, s: number): number => SHORE + 7 + Math.sin(s * 0.9 + x * 0.004) * 2.5 + Math.sin(x * 0.05 + s) * 1.2;
const tearY = (p: TearPoint, s: number): number => (p.foam ? foamY(p.x, s) + p.y : p.y);
// 亮度（0–1）：一段一段的浪沿著岸邊跑，每一點自己再一閃一閃
function tearWave(x: number, s: number, ph: number): number {
  const wave = Math.max(0, Math.sin(x * 0.012 - s * 0.9));
  const twinkle = Math.max(0, Math.sin(s * 4.2 + ph * 3));
  return (0.3 + 0.7 * Math.pow(wave, 3)) * (0.25 + 0.75 * twinkle);
}
function drawBlueTears(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (!d.night) return;
  const s = d.seconds;
  for (const p of TEARS) {
    const a = tearWave(p.x, s, p.ph);
    if (a < 0.06) continue;
    const y = Math.round(tearY(p, s));
    px(c, `rgba(190,250,255,${Math.min(1, a + 0.1)})`, Math.round(p.x), y, a > 0.35 ? 2 : 1, a > 0.6 ? 2 : 1);
    px(c, `rgba(60,190,255,${a * 0.35})`, Math.round(p.x) - 1, y + 1, 3, 1);
  }
  // 客輪開動時船尾翻起來的藍光
  const sh = shipState(s);
  if (sh.visible && !sh.docked && sh.x < W) {
    const tail = sh.dir < 0 ? sh.x + SHIP_W : sh.x;
    for (let k = 0; k < 14; k += 1) {
      const wx = tail + (sh.dir < 0 ? 1 : -1) * (k * 7);
      if (wx < 0 || wx > W - 3) continue;
      px(c, `rgba(160,240,255,${0.7 - k * 0.045})`, Math.round(wx), Math.round(MZ.ship.water * T + ((k * 5) % 7) - 3), 1, 1);
    }
  }
  // 更新光點的光暈（lights 在地圖調暗之後疊上去，小小的才像一顆顆光點）
  for (const l of TEAR_LIGHTS) {
    const p = TEARS[l.k];
    if (!p) continue;
    const a = tearWave(p.x, s, p.ph);
    l.y = tearY(p, s);
    l.color = `rgba(80, 210, 255, ${(l.soft ? a * 0.2 : Math.min(0.85, a * 0.95)).toFixed(3)})`;
  }
}
// 藍眼淚的光暈：每一點一顆很小的亮點、少數幾點很淡的柔光（每幀在 drawBlueTears 裡改亮度、跟著浪走）
const TEAR_LIGHTS: { x: number; y: number; r: number; color: string; k: number; soft: boolean }[] = TEARS.flatMap((p, k) => {
  const out: { x: number; y: number; r: number; color: string; k: number; soft: boolean }[] = [];
  if (k % 2 === 0) out.push({ x: p.x + 0.5, y: p.y, r: 5, color: 'rgba(0,0,0,0)', k, soft: false });
  if (k % 5 === 0) out.push({ x: p.x, y: p.y, r: 9, color: 'rgba(0,0,0,0)', k, soft: true });
  return out;
});

// ── 路燈 ──
function drawRoadLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#3d424c', cx, by - 30, 2, 30);
  px(c, '#545a66', cx, by - 30, 1, 30);
  px(c, '#3d424c', cx - 3, by - 34, 8, 2);
  px(c, night ? '#fff1a8' : '#e8e4d4', cx - 2, by - 32, 6, 4);
  if (night) glow(c, cx + 1, by - 30, 12, '255, 230, 160', 0.6);
}
const ROAD_LAMPS: [number, number][] = [[1.4, 21.35], [15.4, 21.35], [24, 21.35], [33.2, 21.35], [45.2, 21.35], [56.8, 21.35], [17.6, 27.35], [31.8, 27.35]];

// 晚上：窗戶、店面、廟、坑道、旅客中心亮起來
function drawLitWindows(c: CanvasRenderingContext2D, d: DrawCtx, what: 'upper' | 'lower' | 'temple' | 'terminal'): void {
  if (!d.night) return;
  const warm = 'rgba(255, 214, 140, 0.85)';
  if (what === 'upper' || what === 'lower') {
    const list = what === 'upper' ? UPPER_HOUSES : LOWER_HOUSES;
    const line = (what === 'upper' ? MZ.upperLine : MZ.lowerLine) * T;
    list.forEach((hs, i) => {
      const x0 = hs.x0 * T;
      const w = (hs.x1 - hs.x0) * T;
      if (what === 'upper') {
        const tall = i % 2 === 1 ? 64 : 56;
        const rows = tall >= 64 ? [14 + 6, 14 + 26] : [14 + 6, 14 + 24];
        rows.forEach((ry, r) => {
          if ((i + r) % 3 === 2) return;
          px(c, warm, Math.round(x0 + 11), Math.round(line - tall + ry + 1), 6, 7);
          px(c, warm, Math.round(x0 + w - 17), Math.round(line - tall + ry + 1), 6, 7);
        });
      } else {
        const shop = i === SHOP_HOUSES.noodle || i === SHOP_HOUSES.pastry;
        if (shop) px(c, 'rgba(255, 200, 120, 0.7)', Math.round(x0 + w / 2 - 12), Math.round(line - 19), 24, 11);
        if (i % 2 === 0) px(c, warm, Math.round(x0 + 6), Math.round(line - 42 + 12 + 7), 6, 7);
      }
    });
    return;
  }
  if (what === 'temple') {
    const x0 = MZ.temple.x0 * T;
    const w = (MZ.temple.x1 - MZ.temple.x0) * T;
    px(c, 'rgba(255, 190, 110, 0.6)', Math.round(x0 + w / 2 - 13), Math.round(MZ.temple.line * T - 8 - 32), 26, 32);
    for (const x of [58, w - 58]) glow(c, x0 + x, MZ.temple.line * T - TEMPLE_H + 104 - 58 - 3 + 8, 10, '255, 120, 80', 0.9);
    return;
  }
  const t = MZ.terminal;
  px(c, 'rgba(255, 236, 190, 0.75)', Math.round(t.x0 * T + 8), Math.round(t.line * T - TERMINAL_H + 24), Math.round((t.x1 - t.x0) * T - 16), 18);
  px(c, 'rgba(255, 236, 190, 0.8)', Math.round(((t.x0 + t.x1) / 2) * T - 8), Math.round(t.line * T - 10), 16, 10);
}

// ── 擺設 ──
const props: CityProp[] = [
  { y: MZ.statue.line, draw: (c, d) => drawStatue(c, d) },
  { y: MZ.slogan.line, draw: (c, d) => drawSlogan(c, d) },
  { y: MZ.temple.line, draw: (c) => blit(c, templeSprite(), MZ.temple.x0 * T, MZ.temple.line * T) },
  { y: MZ.temple.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'temple') },
  { y: 20.4, draw: (c, d) => drawCenser(c, d) },
  { y: MZ.cliff.line, draw: (c) => blit(c, cliffSprite(), MZ.cliff.x0 * T, MZ.cliff.line * T) },
  { y: MZ.cliff.line + 0.01, draw: (c, d) => drawTunnelWater(c, d) },
  { y: MZ.path.y0 + 0.02, draw: (c) => drawBridgeDeck(c) },
  { y: MZ.path.y0 + 0.2, draw: (c) => drawBridgeRail(c, MZ.path.y0 + 0.2) },
  { y: MZ.path.y1, draw: (c) => drawBridgeRail(c, MZ.path.y1) },
  { y: 18.3, draw: (c) => drawSoldier(c) },
  { y: MZ.upperLine, draw: (c) => drawHouses(c, true) },
  { y: MZ.upperLine + 0.01, draw: (c, d) => drawLitWindows(c, d, 'upper') },
  { y: MZ.terraceY1 + 0.3, draw: (c) => drawTerraceWall(c) },
  ...TERRACE_TABLES.map((x): CityProp => ({ y: TERRACE_SEAT_Y + 0.6, draw: (c) => drawCafeTable(c, x, TERRACE_SEAT_Y + 0.6) })),
  { y: MZ.lowerLine, draw: (c) => drawHouses(c, false) },
  { y: MZ.lowerLine + 0.01, draw: (c, d) => drawLitWindows(c, d, 'lower') },
  { y: NOODLE_TABLE.y, draw: (c) => drawLowTable(c, NOODLE_TABLE.x, NOODLE_TABLE.y) },
  { y: CART.y, draw: (c, d) => drawFoodCart(c, CART.x, CART.y, '繼光餅', '#c8382a', ['#e8c890', '#d8a860', '#e8c890'], d.seconds, 3) },
  ...SEAWALL_BENCHES.map((x): CityProp => ({ y: SEAWALL_Y - 0.01, draw: (c) => drawBench(c, x, SEAWALL_Y, 2.6) })),
  { y: MZ.terminal.line, draw: (c) => blit(c, terminalSprite(), MZ.terminal.x0 * T, MZ.terminal.line * T) },
  { y: MZ.terminal.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'terminal') },
  { y: 26.4, draw: (c, d) => drawFerryBoard(c, d) },
  { y: 25.6, draw: (c) => drawBunker(c) },
  ...PLANTERS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPlanter(c, x, y) })),
  { y: 25.4, draw: (c) => drawNetRack(c, 15.9, 25.4) },
  { y: 24.4, draw: (c) => drawNetRack(c, 47.4, 24.4) },
  { y: MZ.shore, draw: (c, d) => drawSea(c, d) },
  { y: MZ.shore + 0.01, draw: (c, d) => drawBlueTears(c, d) },
  ...BOATS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawBoat(c, x, y, k, d) })),
  ...TETRA_ROWS.map((row): CityProp => ({ y: row.y, draw: (c) => drawTetraRow(c, row) })),
  { y: BREAKWATER.y1, draw: (c, d) => drawBreakwater(c, d) },
  { y: ISLET.y, draw: (c, d) => drawIslet(c, d) },
  { y: MZ.H, draw: (c, d) => drawGulls(c, d) },
  { y: MZ.ship.water, draw: (c, d) => drawShip(c, d) },
  { y: MZ.quay.y0 + 0.3, draw: (c, d) => drawGangway(c, d) },
  ...BOLLARDS.map((x): CityProp => ({ y: MZ.quay.y0 + 0.45, draw: (c, d) => drawBollard(c, x, d) })),
  { y: QUAY_BENCH.y - 0.01, draw: (c) => drawBench(c, QUAY_BENCH.x, QUAY_BENCH.y, 2.6) },
  { y: MZ.quay.y1 - 0.2, draw: (c, d) => drawQuayBeacon(c, d) },
  ...ROAD_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawRoadLamp(c, x, y, d.night) })),
  ...QUAY_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawRoadLamp(c, x, y, d.night) })),
  // 天后宮的燈籠（晚上亮）
  { y: MZ.temple.line + 0.02, draw: (c, d) => (d.night ? drawLantern(c, Math.round(7.4 * T), Math.round(MZ.temple.line * T - 64), '#d8382a', true) : undefined) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 山、天后宮、坑道崖壁、上排房子
  r(0, 0, MZ.W, MZ.hillFoot),
  r(MZ.temple.x0 - 1.4, MZ.hillFoot, MZ.cliff.x0, MZ.temple.line),
  r(MZ.cliff.x0, MZ.hillFoot, MZ.cliff.x1, MZ.cliff.line),
  r(MZ.village.x0, MZ.hillFoot, MZ.village.x1 + 1, MZ.upperLine),
  // 下排小店
  r(MZ.village.x0, MZ.terraceY1, MZ.village.x1 + 1, MZ.lowerLine),
  // 坑道流出來的水道（橋以南）
  r(MZ.channel.x0 - 0.15, MZ.path.y1, MZ.channel.x1 + 0.15, MZ.shore + 1),
  // 天公爐、軍人銅像、攤車、魚麵桌、旅客中心、船班看板、碉堡
  r(6.7, 19.9, 8.1, 20.45),
  r(27.1, 17.9, 28.1, 18.35),
  r(CART.x - 1.3, CART.y - 0.9, CART.x + 1.3, CART.y),
  r(NOODLE_TABLE.x - 0.7, NOODLE_TABLE.y - 0.4, NOODLE_TABLE.x + 0.7, NOODLE_TABLE.y + 0.1),
  r(MZ.terminal.x0, MZ.path.y1 + 0.4, MZ.terminal.x1, MZ.terminal.line),
  r(42, 26.1, 43.2, 26.45),
  r(49.8, 24.2, 53.4, 25.65),
  ...PLANTERS.map(([x, y]) => r(x - 0.75, y - 0.5, x + 0.75, y + 0.05)),
  r(14.9, 25.1, 16.9, 25.45),
  r(46.4, 24.1, 48.4, 24.45),
  // 路燈
  ...[...ROAD_LAMPS, ...QUAY_LAMPS].map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.25, y + 0.05)),
  ...BOLLARDS.map((x) => r(x - 0.25, MZ.quay.y0 + 0.1, x + 0.25, MZ.quay.y0 + 0.5)),
];
// 海：碼頭（堤道＋長碼頭）以外都不能走
const blocked = (x: number, y: number): boolean => {
  if (y < MZ.shore - 0.4) return false;
  const q = MZ.quay;
  const st = MZ.stem;
  if (x > st.x0 + 0.2 && x < st.x1 - 0.2 && y < q.y0 + 0.5) return false;
  if (x > q.x0 + 0.2 && x < q.x1 - 0.3 && y > q.y0 + 0.2 && y < q.y1 - 0.2) return false;
  return true;
};

const lights: CityDef['lights'] = [
  // 媽祖巨神像打燈
  { x: MZ.statue.x * T, y: MZ.statue.line * T - 70, r: 90, color: 'rgba(255, 244, 220, 0.5)' },
  { x: MZ.statue.x * T, y: MZ.statue.line * T - 130, r: 40, color: 'rgba(255, 244, 220, 0.45)' },
  // 枕戈待旦打燈
  { x: MZ.slogan.x * T, y: MZ.slogan.line * T - 17, r: 70, color: 'rgba(255, 240, 220, 0.5)' },
  // 天后宮：正殿、燈籠、廟埕
  { x: ((MZ.temple.x0 + MZ.temple.x1) / 2) * T, y: MZ.temple.line * T - 30, r: 90, color: 'rgba(255, 170, 100, 0.55)' },
  { x: 7.4 * T, y: 20 * T, r: 40, color: 'rgba(255, 190, 110, 0.4)' },
  // 坑道裡的燈
  { x: ((MZ.arch.x0 + MZ.arch.x1) / 2) * T, y: (MZ.cliff.line - 1.6) * T, r: 46, color: 'rgba(255, 210, 140, 0.5)' },
  { x: 25.3 * T, y: (MZ.cliff.line - 1) * T, r: 24, color: 'rgba(255, 210, 140, 0.45)' },
  // 石頭屋的窗、小店
  ...UPPER_HOUSES.map((hs) => ({ x: ((hs.x0 + hs.x1) / 2) * T, y: MZ.upperLine * T - 26, r: 36, color: 'rgba(255, 200, 130, 0.4)' })),
  ...LOWER_HOUSES.map((hs, i) => ({ x: ((hs.x0 + hs.x1) / 2) * T, y: MZ.lowerLine * T - 10, r: i === SHOP_HOUSES.noodle || i === SHOP_HOUSES.pastry ? 44 : 24, color: 'rgba(255, 200, 130, 0.5)' })),
  // 民宿露台的燈泡
  ...TERRACE_TABLES.map((x) => ({ x: x * T, y: (TERRACE_SEAT_Y - 1) * T, r: 34, color: 'rgba(255, 220, 150, 0.45)' })),
  // 攤車、旅客中心
  { x: CART.x * T, y: (CART.y - 1.5) * T, r: 40, color: 'rgba(255, 210, 140, 0.55)' },
  { x: ((MZ.terminal.x0 + MZ.terminal.x1) / 2) * T, y: MZ.terminal.line * T - 26, r: 100, color: 'rgba(255, 236, 190, 0.6)' },
  // 路燈、碼頭燈
  ...[...ROAD_LAMPS, ...QUAY_LAMPS].map(([x, y]) => ({ x: x * T + 1, y: y * T - 30, r: 44, color: 'rgba(255, 226, 160, 0.55)' })),
  // 防波堤頭的燈
  { x: 33.6 * T + 6, y: 41.1 * T - 31, r: 16, color: 'rgba(120, 255, 160, 0.35)' },
  // 漁火
  ...BOATS.map(([x, y]) => ({ x: (x - 0.75) * T, y: y * T - 20, r: 28, color: 'rgba(255, 240, 180, 0.7)' })),
  // 藍眼淚（亮度每幀變）、客輪的窗（跟著船走）
  ...TEAR_LIGHTS,
  ...SHIP_LIGHTS,
];

export const MATSU: CityDef = {
  id: 'matsu',
  line: 'tra',
  W: MZ.W,
  H: MZ.H,
  title: { 'zh-TW': '馬祖 · 南竿媽祖巨神像與藍眼淚', 'en-US': 'Matsu · Nangan Mazu Statue & Blue Tears' },
  stop: { 'zh-TW': '馬祖（基隆轉船）', 'en-US': 'Matsu (ferry via Keelung)' },
  emoji: '🌌',
  station: {
    x: 38.7,
    y: MZ.terminal.line + 0.5,
    name: { 'zh-TW': '福澳港旅客服務中心（搭船回基隆轉台鐵）', 'en-US': 'Fuao Port Terminal (ferry to Keelung, then train)' },
    arrive: { x: 38.7, y: MZ.terminal.line + 1.6 },
  },
  pier: { x: MZ.gangwayX + 0.6, y: MZ.quay.y0 + 0.8, name: { 'zh-TW': '福澳港碼頭', 'en-US': 'Fuao Harbor Pier' } },
  background: '#245f86',
  soundscape: 'beach',
  paintGround: paintMatsuGround,
  props,
  solid,
  blocked,
  seats: MATSU_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: MATSU_SHOPS,
  view3d: [
    {
      id: 'beihai',
      emoji: '🛶',
      at: { x: 25.3, y: 18.6 },
      title: { 'zh-TW': '馬祖北海坑道 · 立體實景', 'en-US': 'Beihai Tunnel in 3D' },
      text: { 'zh-TW': '走過花崗岩坑道，出來是整片海；晚上浪花會發出藍眼淚的光，坐在海堤上靜靜看。', 'en-US': 'Walk through a granite sea tunnel to the open bay, then sit on the seawall where the waves glow with blue tears at night.' },
    },
  ],
  infos: [
    {
      at: r(MZ.statue.x - 3, 0, MZ.statue.x + 3, MZ.statue.line + 0.4),
      title: { 'zh-TW': '媽祖巨神像', 'en-US': 'Giant Mazu Statue' },
      text: {
        'zh-TW': '南竿馬祖村天后宮旁的山上，2009 年 10 月落成，用 365 塊白色花崗岩疊成，本體高 28.8 公尺（據說對應當年估算的馬祖列島面積 28.8 平方公里，加上避雷針是 29.6 公尺），常被稱為世界最高的石雕媽祖像。她頭戴冕旒、手捧如意，面向大海守護漁民；腳下有船形的觀景平台，四周是媽祖宗教文化園區。',
        'en-US': 'On the hill beside the Mazu Temple in Matsu Village, Nangan, completed in October 2009 from 365 blocks of white granite. The figure itself is 28.8 m tall — said to match the islands’ then-estimated area of 28.8 km² (29.6 m with the lightning rod) — and is often called the world’s tallest stone Mazu. Crowned and holding a ruyi sceptre, she faces the sea to watch over fishermen, above a ship-shaped viewing deck in the Mazu Religious Culture Park.',
      },
    },
    {
      at: r(MZ.temple.x0, 11.5, MZ.temple.x1, MZ.temple.line),
      title: { 'zh-TW': '馬港天后宮', 'en-US': 'Magang Tianhou Temple' },
      text: {
        'zh-TW': '在南竿馬祖村、馬祖港邊，廟門面海。相傳林默娘為救父投海，遺體漂到這裡被村民埋葬，正殿裡的「媽祖靈穴」被認為就是她的墓；修廟時好幾次想動它都沒成功，所以一直保持原樣。「馬祖」這個地名一般認為來自廟所在的「馬祖澳」。白色、起伏的封火山牆是閩東建築的特色。現在的廟是 2002 年重建的。',
        'en-US': 'In Matsu Village by Matsu Harbor, its doors facing the sea. Legend says Lin Moniang drowned trying to save her father and her body washed ashore here, where villagers buried her; the “spirit tomb” in the main hall is believed to be her grave, and attempts to move it during repairs famously failed. The islands’ name is generally traced to the bay here, Matsu-ao. The white, wavy fire walls are typical of eastern Fujian (Mindong) architecture. The present temple was rebuilt in 2002.',
      },
    },
    {
      at: r(MZ.cliff.x0, MZ.hillFoot, MZ.cliff.x1, MZ.cliff.line),
      title: { 'zh-TW': '北海坑道', 'en-US': 'Beihai Tunnel' },
      text: {
        'zh-TW': '1969 年動工、1971 年完工，阿兵哥用十字鎬、圓鍬加上少量炸藥，在堅硬的花崗岩裡挖了大約 820 天。坑道呈「井」字型，水道高 18 公尺、寬 10 公尺，原本是藏小艇的地下碼頭。現在可以搭舢舨、划獨木舟在裡面繞，晚上也是看藍眼淚的地方（夜間要預約、開放時間看潮汐）。坑道其實在南竿西南的仁愛村海邊，這裡把它搬到天后宮旁邊。',
        'en-US': 'Begun in 1969 and finished in 1971, dug by soldiers through hard granite with picks, shovels and a little dynamite over about 820 days. The tunnel forms a “#” shape; its waterway is 18 m high and 10 m wide, built as a hidden dock for small boats. Today you can tour it by sampan or kayak, and at night it is a blue-tears spot (night visits by reservation, hours depend on the tide). In reality it lies on the coast of Ren’ai Village; this map moves it next to the temple.',
      },
    },
    {
      at: r(MZ.village.x0, 9.6, MZ.village.x1, MZ.lowerLine),
      title: { 'zh-TW': '閩東石頭屋', 'en-US': 'Mindong Stone Houses' },
      text: {
        'zh-TW': '馬祖的老聚落沿著山坡一層層蓋，牆是就地取材的花崗岩，大小石塊交錯砌成；窗戶開得小，屋頂是四面坡的紅瓦，瓦上一顆顆壓著石頭，免得冬天強勁的東北季風把瓦掀掉。很多老屋現在改成了民宿和小店。這裡畫的是馬祖聚落常見的樣子，不是特定哪一個村（最有名的芹壁村在北竿）。',
        'en-US': 'Matsu’s old villages climb the hillsides in terraces. Walls are built of local granite in mixed sizes, windows are small, and the red-tiled hip roofs are weighed down with stones so the fierce winter northeast monsoon cannot strip them. Many old houses are now guesthouses and small shops. This shows a typical Matsu village rather than a specific one (the most famous, Qinbi, is on Beigan).',
      },
    },
    {
      at: r(0, MZ.shore - 0.6, MZ.W, MZ.quay.y0),
      title: { 'zh-TW': '藍眼淚', 'en-US': 'Blue Tears' },
      text: {
        'zh-TW': '晚上海浪拍岸時，海面一閃一閃的藍光，是夜光藻這類會發光的浮游生物受到擾動時發出來的。一般認為每年 4 到 6 月最容易看到（閩江帶來的養分讓藻類大量增生），要挑沒有光害、風平浪靜的夜晚。這張地圖晚上的海邊就看得到。',
        'en-US': 'On some nights the breaking waves sparkle electric blue: bioluminescent plankton such as Noctiluca light up when the water is disturbed. April to June is generally the best season, when nutrients from the Min River feed a bloom; look for a dark, calm night. On this map, the shore glows after dark.',
      },
    },
    {
      at: r(MZ.terminal.x0, MZ.path.y1 + 0.4, MZ.terminal.x1, MZ.terminal.line),
      title: { 'zh-TW': '福澳港與台馬輪', 'en-US': 'Fuao Harbor & the Taiwan–Matsu Ferry' },
      text: {
        'zh-TW': '福澳港是南竿的主要港口，從基隆來的客輪（台馬輪）就停在這裡，基隆到南竿大約要 8 到 10 小時，多半是晚上出發、早上到；冬春常起大霧，飛機停飛時就靠這班船。港邊山坡上白底紅字的「枕戈待旦」，是 1958 年蔣中正視察馬祖後題的字。這裡的客輪是通用的白色客貨船。',
        'en-US': 'Fuao is Nangan’s main harbor, where the ferry from Keelung docks after about 8–10 hours, usually sailing overnight. When winter and spring fog grounds the planes, the ferry is the lifeline. The red-on-white “Zhen Ge Dai Dan” (“sleep on your spear, wait for dawn”) on the hillside was inscribed by Chiang Kai-shek after his 1958 visit. The ship here is a generic passenger ferry.',
      },
    },
    {
      at: r(MZ.slogan.x - 3.6, 5.6, MZ.slogan.x + 3.6, MZ.slogan.line + 0.4),
      title: { 'zh-TW': '枕戈待旦', 'en-US': 'Zhen Ge Dai Dan' },
      text: {
        'zh-TW': '「枕著兵器睡覺、等待天亮」，意思是時時備戰。1958 年蔣中正視察馬祖後題字，立在福澳港旁的山坡上，船一進港就看得到；現在那一帶是枕戈待旦紀念公園。馬祖在戒嚴時期是前線，島上到處是坑道、碉堡和這樣的精神標語，現在成了戰地文化景觀。',
        'en-US': '“Sleep on your spear and wait for the dawn” — stay ever ready for battle. Chiang Kai-shek inscribed it after visiting Matsu in 1958, and it stands on the hill above Fuao Harbor, the first thing ships see; the area is now the Zhen Ge Dai Dan Memorial Park. Matsu was a front line during martial law, and its tunnels, bunkers and slogans are now part of its wartime heritage.',
      },
    },
  ],
  labels: [
    { x: 7.5, y: 28.25, text: { 'zh-TW': '🌊 天后宮前海堤長椅', 'en-US': '🌊 Seawall benches' }, color: '#bae6fd' },
    { x: ((TERRACE_TABLES[0] ?? 37) + (TERRACE_TABLES[1] ?? 45)) / 2, y: 13.05, text: { 'zh-TW': '☕ 石頭屋民宿露台', 'en-US': '☕ Stone house terrace' }, color: '#fde68a' },
    { x: NOODLE_TABLE.x, y: 21.75, text: { 'zh-TW': '🍜 魚麵店門口', 'en-US': '🍜 Fish noodle table' }, color: '#bbf7d0' },
    { x: QUAY_BENCH.x, y: 38.75, text: { 'zh-TW': '🛳️ 碼頭長椅（看藍眼淚）', 'en-US': '🛳️ Pier bench (blue tears)' }, color: '#a5f3fc' },
  ],
  walkers: [
    { x0: 0.8, y0: 19.6, x1: 57.2, y1: 19.6, count: 4 },
    { x0: 31, y0: 14.6, x1: 57, y1: 14.6, count: 1 },
    { x0: 1, y0: 24.6, x1: 17.8, y1: 24.6, count: 2 },
    { x0: 23.4, y0: 26.8, x1: 48.6, y1: 26.8, count: 2 },
    { x0: 28.9, y0: 28.6, x1: 28.9, y1: 36.9, count: 1 },
    { x0: 29.4, y0: 37.1, x1: 47.4, y1: 37.1, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點天后宮前、碼頭的長椅、民宿露台或魚麵店的桌子坐下專注 · 走到攤車、店門口買繼光餅、魚麵、芙蓉酥 · 點地標看介紹 · 晚上海邊有藍眼淚 · 福澳港搭船回基隆或去其他離島',
    'en-US': 'WASD / arrows to move · click a seawall or pier bench, the terrace tables or the noodle table to focus · visit the cart and shops for jiguang bagels, fish noodles and furong pastry · click landmarks for info · blue tears glow on the shore at night · Fuao Harbor for ferries',
  },
  hintTouch: {
    'zh-TW': '點長椅或桌子坐下專注 · 走到店門口買東西 · 點地標看介紹 · 晚上看藍眼淚 · 福澳港搭船',
    'en-US': 'Tap a bench or table to focus · visit the shops · tap landmarks · blue tears at night · Fuao Harbor ferries',
  },
};
