// 小琉球的美術：遠景（天空、台灣海峽對岸的大武山、長滿樹的珊瑚礁台地）、台地上的碧雲寺（燕尾脊、紅柱、燈籠）、
// 環島公路北邊的店（麻花捲老店、潛水店、民宿、伴手禮、海產、機車出租）、白沙觀光港（牌樓、渡輪站、交通船、郵輪碼頭）、
// 港邊海裡的花瓶岩、烏鬼洞的珊瑚礁岩、黑輪攤和椰子攤、中澳沙灘（木平台、遮陽傘躺椅、浮潛用具出租）、
// 清澈的淺水礁岩區（看得到珊瑚、礁石、熱帶魚，幾隻綠蠵龜慢慢游）、海邊咖啡店、美人洞的珊瑚礁崖和木棧道、潮間帶礁岩；
// 外海有半潛艇、開往東港的交通船，晚上有漁火。最後組成 CityScene 用的 XIAOLIUQIU。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CAFE_TABLES, CAFE_TABLE_Y, CARTS, LOUNGER_Y, LQ, NORTH_SHOPS, UMBRELLAS, WALK_BENCHES, WALK_BENCH_Y, XIAOLIUQIU_SEATS, XIAOLIUQIU_SHOPS, inReef, reefDepth } from './xiaoliuqiu';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { drawRoadVehicle } from './miaokouArt';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, road, tiles, zebra, drawBench, drawFoodCart, drawPalm, drawLamp, drawArch, drawParkedScooter, drawStringLights, SCOOTER_COLORS } from './cityArt';

const W = LQ.W * T;
const H = LQ.H * T;
// 珊瑚礁岩（咾咕石）的顏色：灰褐、亮面、凹洞、長在上面的草
const ROCK = '#a99c86';
const ROCK_LIGHT = '#c8bca4';
const ROCK_DARK = '#7a6e5c';
const ROCK_HOLE = '#5a5044';
const GREEN = '#4f8a3c';

// 水是哪一種：港內、淺水礁岩（可以浮潛）、外海（深）
function isWater(x: number, y: number): boolean {
  if (x < LQ.quay.x1) return y > LQ.quay.y1;
  if (x < LQ.boardwalk.x0 - 0.4) return y > LQ.shore;
  return y > LQ.rockShelfY1;
}

// ── 珊瑚礁岩的質感：一塊不規則的岩，表面一個個小凹洞（咾咕石）、頂上長草 ──
function pitted(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, rand: () => number, density = 0.012): void {
  const n = Math.floor(w * h * density);
  for (let i = 0; i < n; i += 1) {
    const x = Math.floor(x0 + rand() * w);
    const y = Math.floor(y0 + rand() * h);
    px(c, ROCK_HOLE, x, y, 2, 1);
    px(c, ROCK_LIGHT, x, y - 1, 2, 1);
  }
}
function rockBlob(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, rand: () => number): void {
  c.fillStyle = ROCK_DARK;
  c.beginPath();
  for (let k = 0; k <= 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const rr = 0.8 + rand() * 0.3;
    c.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr + 2);
  }
  c.fill();
  c.fillStyle = ROCK;
  c.beginPath();
  for (let k = 0; k <= 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const rr = 0.75 + rand() * 0.25;
    c.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr);
  }
  c.fill();
  px(c, ROCK_LIGHT, Math.round(cx - rx * 0.4), Math.round(cy - ry * 0.5), Math.round(rx * 0.6), 2);
  pitted(c, cx - rx * 0.7, cy - ry * 0.6, rx * 1.4, ry * 1.2, rand, 0.03);
}

// ── 地面（畫一次）──
function paintSky(c: CanvasRenderingContext2D, rand: () => number): void {
  const hz = LQ.horizon * T;
  const sky = c.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#58b0ea');
  sky.addColorStop(1, '#cdeefa');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, hz);
  for (let i = 0; i < 9; i += 1) {
    c.fillStyle = `rgba(255,255,255,${0.65 + rand() * 0.3})`;
    c.beginPath();
    c.ellipse(rand() * W, 0.5 * T + rand() * 1.6 * T, 16 + rand() * 20, 4 + rand() * 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 對岸的大武山（藍灰色的山稜，最高的那座尖尖的）
  c.fillStyle = '#8fa8bc';
  c.beginPath();
  c.moveTo(0, hz);
  for (let x = 0; x <= W; x += 6) {
    const peak = Math.max(0, 1 - Math.abs(x - 40 * T) / (14 * T));
    c.lineTo(x, hz - 6 - peak * 22 - Math.sin(x * 0.03) * 3 - Math.sin(x * 0.011 + 1) * 4);
  }
  c.lineTo(W, hz);
  c.fill();
  c.fillStyle = '#a6bccc';
  c.beginPath();
  c.moveTo(0, hz);
  for (let x = 0; x <= W; x += 6) c.lineTo(x, hz - 3 - Math.sin(x * 0.05 + 2) * 2 - Math.max(0, 1 - Math.abs(x - 12 * T) / (8 * T)) * 8);
  c.lineTo(W, hz);
  c.fill();
  // 台灣海峽（一條藍色的海）
  const sea = c.createLinearGradient(0, hz, 0, hz + 1.6 * T);
  sea.addColorStop(0, '#5aa6d0');
  sea.addColorStop(1, '#2f86bc');
  c.fillStyle = sea;
  c.fillRect(0, hz, W, 1.6 * T);
  for (let i = 0; i < 40; i += 1) px(c, 'rgba(255,255,255,0.4)', Math.floor(rand() * W), Math.floor(hz + 2 + rand() * 1.4 * T), 4 + Math.floor(rand() * 5), 1);
}

// 珊瑚礁台地：深淺綠的樹林，中間幾塊露出來的咾咕石、遠遠的幾戶人家
function paintPlateau(c: CanvasRenderingContext2D, rand: () => number): void {
  const top = (LQ.horizon + 0.9) * T;
  const bottom = LQ.shopLine * T;
  c.fillStyle = '#3f7a3c';
  c.beginPath();
  c.moveTo(0, bottom);
  for (let x = 0; x <= W; x += 8) c.lineTo(x, top + 6 - Math.sin(x * 0.012 + 0.5) * 6 - Math.sin(x * 0.037) * 3);
  c.lineTo(W, bottom);
  c.fill();
  for (let i = 0; i < 160; i += 1) {
    c.fillStyle = ['#2f6a34', '#3d7a3c', '#4c8a46', '#5a9a52'][i % 4] ?? '#4c8a46';
    c.beginPath();
    c.arc(rand() * W, top + 8 + rand() * (bottom - top - 12), 5 + rand() * 7, 0, Math.PI * 2);
    c.fill();
  }
  // 露出來的咾咕石
  for (const [x, y] of [[4, 6.6], [17, 7.4], [44, 6.8], [52, 8.2], [9.5, 8.6]] as const) rockBlob(c, x * T, y * T, 10 + rand() * 6, 5 + rand() * 2, rand);
  // 遠遠的人家（白牆、紅瓦／平頂）
  for (const [x, y] of [[7, 6], [12.4, 5.6], [38, 5.8], [47.6, 5.4], [50.6, 6.2]] as const) {
    const xx = Math.round(x * T);
    const yy = Math.round(y * T);
    px(c, '#f2efe6', xx, yy, 12, 8);
    px(c, rand() < 0.5 ? '#b8553a' : '#d6d2c8', xx - 1, yy - 2, 14, 3);
    px(c, '#5a7a8a', xx + 3, yy + 3, 3, 3);
    px(c, '#5a7a8a', xx + 8, yy + 3, 2, 3);
  }
}

// 水：外海（深藍）→ 港內（藍綠）→ 淺水礁岩區（清澈的湖水綠，看得到沙底）
function paintWater(c: CanvasRenderingContext2D, rand: () => number): void {
  const deep = c.createLinearGradient(0, LQ.quay.y1 * T, 0, H);
  deep.addColorStop(0, '#2b8fbc');
  deep.addColorStop(0.5, '#1f72a8');
  deep.addColorStop(1, '#15558c');
  c.fillStyle = deep;
  c.fillRect(0, LQ.quay.y1 * T, W, H - LQ.quay.y1 * T);
  // 港內：比較綠一點、平靜
  const harbor = c.createLinearGradient(0, LQ.quay.y1 * T, 0, (LQ.quay.y1 + 6) * T);
  harbor.addColorStop(0, 'rgba(60, 170, 175, 0.45)');
  harbor.addColorStop(1, 'rgba(60, 170, 175, 0)');
  c.fillStyle = harbor;
  c.fillRect(0, LQ.quay.y1 * T, (LQ.quay.x1 + 1) * T, 6 * T);
  // 淺水礁岩區的形狀（上緣是沙灘的浪線、下緣是礁岩邊）
  const reefPath = (pad: number) => {
    c.beginPath();
    const a = LQ.reef.x0 - pad;
    const b = LQ.reef.x1 + pad;
    c.moveTo(a * T, LQ.shore * T);
    for (let x = a; x <= b; x += 0.25) c.lineTo(x * T, reefDepth(x, pad) * T);
    c.lineTo(b * T, LQ.shore * T);
    c.closePath();
  };
  c.fillStyle = 'rgba(70, 190, 200, 0.55)';
  reefPath(1.1);
  c.fill();
  const shallow = c.createLinearGradient(0, LQ.shore * T, 0, LQ.reef.y1 * T);
  shallow.addColorStop(0, '#9be8dc');
  shallow.addColorStop(0.35, '#6fd8d4');
  shallow.addColorStop(1, '#3fbcc8');
  c.fillStyle = shallow;
  reefPath(0);
  c.fill();
  c.save();
  reefPath(0);
  c.clip();
  // 水底的沙（淺色斑）、海草（海龜吃的藻類）
  for (let i = 0; i < 26; i += 1) {
    c.fillStyle = 'rgba(250, 240, 200, 0.35)';
    c.beginPath();
    c.ellipse((LQ.reef.x0 + rand() * (LQ.reef.x1 - LQ.reef.x0)) * T, (LQ.shore + 0.8 + rand() * 7) * T, 10 + rand() * 16, 4 + rand() * 4, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 70; i += 1) {
    const x = Math.floor((LQ.reef.x0 + rand() * (LQ.reef.x1 - LQ.reef.x0)) * T);
    const y = Math.floor((LQ.shore + 1.2 + rand() * 7) * T);
    const col = rand() < 0.5 ? 'rgba(60, 140, 80, 0.55)' : 'rgba(110, 160, 60, 0.5)';
    for (let k = 0; k < 3; k += 1) px(c, col, x + k * 2, y - (k % 2) * 2, 1, 4 + (k % 2) * 2);
  }
  // 礁石（深色的珊瑚礁塊）
  for (let i = 0; i < 18; i += 1) {
    const x = (LQ.reef.x0 + 0.8 + rand() * (LQ.reef.x1 - LQ.reef.x0 - 1.6)) * T;
    const y = (LQ.shore + 1.6 + rand() * 6.4) * T;
    const rx = 6 + rand() * 10;
    c.fillStyle = 'rgba(70, 100, 100, 0.55)';
    c.beginPath();
    c.ellipse(x, y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(120, 150, 140, 0.55)';
    c.beginPath();
    c.ellipse(x - 1, y - 1.5, rx * 0.7, rx * 0.3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 珊瑚：鹿角珊瑚（分岔）、腦紋珊瑚（圓）、桌形珊瑚、海葵
  const CORAL = ['#f08a9a', '#f6a85a', '#c88ad8', '#f6d65a', '#ff7a6a', '#7ad8a8'];
  for (let i = 0; i < 46; i += 1) {
    const x = Math.round((LQ.reef.x0 + 0.6 + rand() * (LQ.reef.x1 - LQ.reef.x0 - 1.2)) * T);
    const y = Math.round((LQ.shore + 1.3 + rand() * 6.8) * T);
    const col = CORAL[Math.floor(rand() * CORAL.length)] ?? '#f08a9a';
    const kind = Math.floor(rand() * 4);
    c.globalAlpha = 0.85;
    if (kind === 0) {
      // 鹿角珊瑚
      for (const [dx, h] of [[-4, 6], [-1, 9], [2, 7], [5, 5]] as const) {
        px(c, col, x + dx, y - h, 2, h);
        px(c, col, x + dx - 1, y - h, 1, 2);
        px(c, 'rgba(255,255,255,0.35)', x + dx, y - h, 1, 1);
      }
    } else if (kind === 1) {
      // 腦紋珊瑚
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y - 3, 6, 4, 0, 0, Math.PI * 2);
      c.fill();
      px(c, 'rgba(0,0,0,0.18)', x - 4, y - 4, 8, 1);
      px(c, 'rgba(0,0,0,0.18)', x - 3, y - 2, 6, 1);
      px(c, 'rgba(255,255,255,0.3)', x - 3, y - 6, 4, 1);
    } else if (kind === 2) {
      // 桌形珊瑚
      px(c, col, x - 7, y - 6, 14, 3);
      px(c, 'rgba(255,255,255,0.3)', x - 7, y - 6, 14, 1);
      px(c, col, x - 1, y - 3, 2, 3);
    } else {
      // 海葵（裡面躲著小丑魚）
      for (let k = -3; k <= 3; k += 1) px(c, col, x + k * 1.5, y - 5 + Math.abs(k), 1, 5 - Math.abs(k) + 1);
      px(c, '#ff8a2a', x - 1, y - 4, 3, 2);
      px(c, '#ffffff', x, y - 4, 1, 2);
    }
    c.globalAlpha = 1;
  }
  // 海膽、海星
  for (let i = 0; i < 10; i += 1) {
    const x = Math.round((LQ.reef.x0 + 1 + rand() * (LQ.reef.x1 - LQ.reef.x0 - 2)) * T);
    const y = Math.round((LQ.shore + 2 + rand() * 6) * T);
    if (i % 2) {
      px(c, '#2a2238', x - 1, y - 1, 3, 3);
      px(c, '#2a2238', x - 3, y, 7, 1);
      px(c, '#2a2238', x, y - 3, 1, 7);
    } else {
      px(c, '#ff6a3a', x - 3, y, 7, 1);
      px(c, '#ff6a3a', x, y - 3, 1, 6);
      px(c, '#ff6a3a', x - 2, y + 2, 1, 1);
      px(c, '#ff6a3a', x + 2, y + 2, 1, 1);
    }
  }
  // 水面的光紋（固定的一層，會動的另外畫）
  for (let i = 0; i < 60; i += 1) {
    const x = Math.floor((LQ.reef.x0 + rand() * (LQ.reef.x1 - LQ.reef.x0)) * T);
    const y = Math.floor((LQ.shore + 0.6 + rand() * 7.5) * T);
    px(c, 'rgba(255,255,255,0.18)', x, y, 5 + Math.floor(rand() * 6), 1);
  }
  c.restore();
  // 外海的波紋
  for (let i = 0; i < 160; i += 1) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(LQ.quay.y1 * T + 6 + rand() * (H - LQ.quay.y1 * T - 6));
    if (inReef(x / T, y / T)) continue;
    px(c, 'rgba(255,255,255,0.18)', x, y, 4 + Math.floor(rand() * 6), 1);
  }
}

export function paintXiaoliuqiuGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(6211);
  // 先整片鋪成沙地／草地，再往上畫
  px(c, '#d8c9a2', 0, 0, W, H);
  paintWater(c, rand);
  paintSky(c, rand);
  paintPlateau(c, rand);
  // 北邊人行道、環島公路、南邊人行道
  tiles(c, { x0: 0, y0: LQ.shopLine, x1: LQ.W, y1: LQ.road.y0 }, '#d8d0c0', '#c8bfae', 8);
  road(c, { x0: 0, y0: LQ.road.y0, x1: LQ.W, y1: LQ.road.y1 }, rand);
  const mid = ((LQ.road.y0 + LQ.road.y1) / 2) * T;
  for (let x = 0; x < W; x += 20) px(c, '#f6c945', x, mid - 1, 12, 2);
  px(c, '#f2f2f2', 0, LQ.road.y0 * T + 2, W, 1);
  px(c, '#f2f2f2', 0, LQ.road.y1 * T - 3, W, 1);
  zebra(c, 8.4, LQ.road.y0 + 0.1, 11.4, LQ.road.y1 - 0.1, false);
  zebra(c, 26.6, LQ.road.y0 + 0.1, 29.4, LQ.road.y1 - 0.1, false);
  zebra(c, 41.4, LQ.road.y0 + 0.1, 44.4, LQ.road.y1 - 0.1, false);
  // 路面上的「慢」字（機車很多）
  text(c, '慢', 18 * T, mid + 8, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  text(c, '慢', 48 * T, mid - 8, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  tiles(c, { x0: 0, y0: LQ.road.y1, x1: LQ.W, y1: LQ.walkY1 }, '#d8d0c0', '#c8bfae', 8);
  // 往港口的廣場（紅磚）
  const p = LQ.plaza;
  px(c, '#c46a4a', p.x0 * T, LQ.walkY1 * T, (p.x1 - p.x0) * T, (LQ.quay.y0 - LQ.walkY1) * T);
  for (let y = LQ.walkY1 * T, row = 0; y < LQ.quay.y0 * T; y += 5, row += 1) {
    px(c, '#a85840', p.x0 * T, Math.round(y) + 4, (p.x1 - p.x0) * T, 1);
    for (let x = p.x0 * T + (row % 2) * 5; x < p.x1 * T; x += 10) px(c, '#a85840', Math.round(x), Math.round(y), 1, 5);
  }
  // 機車停車格（白線）
  for (let x = 1; x < 9; x += 1) px(c, '#f2f2f2', x * T, 19.6 * T, 1, 1.3 * T);
  px(c, '#f2f2f2', 1 * T, 20.9 * T, 8 * T, 1);
  // 公路南邊、沙灘北邊：沙地夾草
  const g0 = LQ.walkY1 * T;
  const g1 = LQ.sand.y0 * T;
  px(c, '#cdbf94', p.x1 * T, g0, W - p.x1 * T, g1 - g0 + 8);
  for (let i = 0; i < 260; i += 1) {
    const x = p.x1 * T + rand() * (W - p.x1 * T);
    const y = g0 + rand() * (g1 - g0);
    px(c, rand() < 0.6 ? '#7aa858' : '#e2d4aa', Math.floor(x), Math.floor(y), 2, rand() < 0.6 ? 2 : 1);
  }
  // 碼頭（水泥岸）：黃色的邊線、輪胎防撞
  const q = LQ.quay;
  px(c, '#b8b4aa', q.x0 * T, q.y0 * T, (q.x1 - q.x0) * T, (q.y1 - q.y0) * T);
  for (let y = q.y0 * T; y < q.y1 * T; y += 16) px(c, '#a8a49a', q.x0 * T, y, (q.x1 - q.x0) * T, 1);
  for (let x = q.x0 * T; x < q.x1 * T; x += 24) px(c, '#a8a49a', x, q.y0 * T, 1, (q.y1 - q.y0) * T);
  for (let i = 0; i < 120; i += 1) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.12)', Math.floor(rand() * q.x1 * T), Math.floor(q.y0 * T + rand() * (q.y1 - q.y0) * T), 2, 1);
  px(c, '#f6c945', q.x0 * T, q.y1 * T - 4, (q.x1 - q.x0) * T, 2);
  px(c, '#8a867c', q.x0 * T, q.y1 * T, (q.x1 - q.x0) * T, 3);
  px(c, '#8a867c', q.x1 * T - 3, q.y0 * T, 3, (q.y1 - q.y0) * T + 3);
  for (let x = q.x0 * T + 14; x < q.x1 * T - 8; x += 22) {
    px(c, '#2a2a2e', x, q.y1 * T + 1, 7, 5);
    px(c, '#4a4a50', x + 2, q.y1 * T + 2, 3, 2);
  }
  // 沙灘（越靠海越濕、顏色越深）
  const s = LQ.sand;
  const sand = c.createLinearGradient(0, s.y0 * T, 0, LQ.shore * T);
  sand.addColorStop(0, '#f6e8bc');
  sand.addColorStop(0.75, '#efdaa4');
  sand.addColorStop(1, '#cdb47e');
  c.fillStyle = sand;
  c.fillRect(s.x0 * T, s.y0 * T, (s.x1 - s.x0) * T, (LQ.shore - s.y0) * T + 2);
  for (let i = 0; i < 420; i += 1) px(c, rand() < 0.5 ? '#e2cc94' : '#fff6d8', Math.floor(s.x0 * T + rand() * (s.x1 - s.x0) * T), Math.floor(s.y0 * T + rand() * (LQ.shore - s.y0) * T), 1, 1);
  // 貝殼、碎珊瑚
  for (let i = 0; i < 18; i += 1) px(c, ['#ffffff', '#f4b8c8', '#f6d88a'][i % 3] ?? '#ffffff', Math.floor(s.x0 * T + rand() * (s.x1 - s.x0) * T), Math.floor((s.y0 + 1 + rand() * 7) * T), 2, 2);
  // 沙灘上的木平台
  const d = LQ.deck;
  px(c, '#7a4e2c', d.x0 * T, d.y0 * T, (d.x1 - d.x0) * T, (d.y1 - d.y0) * T + 3);
  for (let y = d.y0 * T; y < d.y1 * T; y += 5) px(c, (y / 5) % 2 ? '#b07a48' : '#a26e3e', d.x0 * T, y, (d.x1 - d.x0) * T, 4);
  for (let x = d.x0 * T; x < d.x1 * T; x += 32) px(c, 'rgba(0,0,0,0.2)', x, d.y0 * T, 1, (d.y1 - d.y0) * T);
  // 咖啡店的木平台（戶外座）
  const cf = LQ.cafe;
  px(c, '#7a4e2c', cf.x0 * T, cf.line * T, (cf.x1 - cf.x0) * T, (22.6 - cf.line) * T + 3);
  for (let y = cf.line * T; y < 22.6 * T; y += 5) px(c, (y / 5) % 2 ? '#b8865a' : '#a87a4c', cf.x0 * T, y, (cf.x1 - cf.x0) * T, 4);
  // 東邊：珊瑚礁岩（沙灘接過去的一片咾咕石）、木棧道、潮間帶的潮池
  const bx = LQ.boardwalk.x0;
  c.fillStyle = ROCK;
  c.beginPath();
  c.moveTo((bx - 1.2) * T, LQ.walkY1 * T);
  c.lineTo(W, LQ.walkY1 * T);
  c.lineTo(W, LQ.rockShelfY1 * T + 6);
  for (let x = LQ.W; x >= bx - 0.6; x -= 0.5) c.lineTo(x * T, (LQ.rockShelfY1 + Math.sin(x * 1.7) * 0.25) * T + 4);
  c.lineTo((bx - 1.6) * T, (LQ.shore + 0.6) * T);
  c.lineTo((bx - 0.8) * T, 24 * T);
  c.closePath();
  c.fill();
  pitted(c, (bx - 1) * T, LQ.walkY1 * T, W - (bx - 1) * T, (LQ.rockShelfY1 - LQ.walkY1) * T, rand, 0.02);
  for (let i = 0; i < 40; i += 1) {
    c.fillStyle = 'rgba(122,110,92,0.6)';
    c.beginPath();
    c.ellipse((bx + rand() * (LQ.W - bx)) * T, (LQ.walkY1 + rand() * (LQ.rockShelfY1 - LQ.walkY1)) * T, 6 + rand() * 8, 3 + rand() * 2, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 潮池（亮藍的小水窪，裡面有海星、小魚）
  for (const [x, y, rx] of [[44.6, 30.4, 12], [48.4, 30.9, 9], [51.6, 30.2, 14], [54.4, 30.8, 8], [46.6, 31.3, 7]] as const) {
    c.fillStyle = '#4ab4c4';
    c.beginPath();
    c.ellipse(x * T, y * T, rx, rx * 0.45, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#8ad8dc';
    c.beginPath();
    c.ellipse(x * T - 2, y * T - 1, rx * 0.6, rx * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#ff6a3a', Math.round(x * T + rx * 0.3), Math.round(y * T), 3, 1);
    px(c, '#ff6a3a', Math.round(x * T + rx * 0.3) + 1, Math.round(y * T) - 1, 1, 3);
  }
  // 木棧道
  const bw = LQ.boardwalk;
  px(c, '#6a4428', bx * T, bw.y0 * T, W - bx * T, (bw.y1 - bw.y0) * T + 3);
  for (let x = bx * T; x < W; x += 5) px(c, (x / 5) % 2 ? '#a8703f' : '#9a6436', x, bw.y0 * T, 4, (bw.y1 - bw.y0) * T);
  px(c, 'rgba(0,0,0,0.25)', bx * T, bw.y1 * T, W - bx * T, 2);
  for (let x = bx * T + 6; x < W; x += 28) px(c, '#4a2e18', x, bw.y1 * T + 2, 3, 6);
}

// ── 碧雲寺：台地上的廟（石階、紅柱、門神、燕尾脊、剪黏的龍、紅燈籠）──
const TEMPLE_W = Math.round((LQ.temple.x1 - LQ.temple.x0) * T);
const TEMPLE_H = 104;
function roofTier(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // 橘紅色的琉璃瓦屋頂，兩端燕尾往上翹
  c.fillStyle = '#d0542a';
  c.beginPath();
  c.moveTo(x - 6, y + h);
  c.lineTo(x + 4, y + 3);
  c.lineTo(x + w - 4, y + 3);
  c.lineTo(x + w + 6, y + h);
  c.closePath();
  c.fill();
  for (let k = x; k < x + w; k += 3) px(c, 'rgba(0,0,0,0.12)', Math.round(k), y + 4, 1, h - 4);
  px(c, '#2a8a6a', x - 6, y + h - 2, w + 12, 2);
  // 屋脊＋燕尾
  px(c, '#f2c84a', x + 2, y, w - 4, 4);
  px(c, '#2a6ab0', x + 2, y + 1, w - 4, 1);
  c.fillStyle = '#f2c84a';
  for (const [sx, dir] of [[x + 2, -1], [x + w - 2, 1]] as const) {
    c.beginPath();
    c.moveTo(sx, y + 4);
    c.quadraticCurveTo(sx + dir * 6, y + 2, sx + dir * 10, y - 8);
    c.lineTo(sx + dir * 7, y - 7);
    c.quadraticCurveTo(sx + dir * 4, y, sx - dir * 2, y);
    c.closePath();
    c.fill();
  }
}
function templeSprite(): HTMLCanvasElement {
  return cached('lq-temple', TEMPLE_W + 24, TEMPLE_H, (c) => {
    const ox = 12;
    const w = TEMPLE_W;
    const base = TEMPLE_H;
    // 石砌的台基、前面的石階
    px(c, '#b8b0a2', ox, base - 12, w, 12);
    px(c, '#d0c8ba', ox, base - 12, w, 2);
    for (let x = ox; x < ox + w; x += 10) px(c, '#9a9284', x, base - 10, 1, 10);
    const cx = ox + w / 2;
    for (let k = 0; k < 4; k += 1) px(c, k % 2 ? '#c8c0b2' : '#ddd5c7', cx - 22, base - 12 + k * 3, 44, 3);
    // 兩邊的護龍（較矮）
    for (const sx of [ox + 2, ox + w - 52]) {
      px(c, '#f0e4cc', sx, base - 40, 50, 28);
      px(c, '#b8342a', sx + 4, base - 34, 3, 22);
      px(c, '#b8342a', sx + 43, base - 34, 3, 22);
      px(c, '#5a3a2a', sx + 14, base - 32, 22, 20);
      for (let k = sx + 16; k < sx + 34; k += 4) px(c, '#8a5a3a', k, base - 30, 2, 16);
      roofTier(c, sx, base - 52, 50, 12);
    }
    // 正殿：紅柱、三開間、木門上的門神（簡化成彩色的人形）
    const hx = cx - 46;
    px(c, '#f4e8d0', hx, base - 58, 92, 46);
    px(c, '#3a2a22', hx + 6, base - 50, 80, 38);
    for (const x of [hx + 4, hx + 30, hx + 58, hx + 84]) {
      px(c, '#c0302a', x, base - 56, 5, 44);
      px(c, 'rgba(255,255,255,0.25)', x, base - 56, 1, 44);
    }
    // 中門＋兩扇門神
    px(c, '#a8281e', hx + 34, base - 46, 24, 34);
    px(c, '#e8b84a', hx + 45, base - 46, 2, 34);
    for (const dx of [36, 48]) {
      px(c, '#2a5a9a', hx + dx + 2, base - 40, 6, 12);
      px(c, '#e8c8a0', hx + dx + 3, base - 44, 4, 4);
      px(c, '#1a1a1a', hx + dx + 3, base - 45, 4, 1);
      px(c, '#e8b84a', hx + dx + 1, base - 30, 8, 2);
    }
    // 兩邊的龍柱窗
    for (const dx of [10, 62]) {
      px(c, '#6a4a32', hx + dx, base - 44, 18, 18);
      for (let k = 2; k < 18; k += 4) px(c, '#a8805a', hx + dx + k, base - 42, 2, 14);
    }
    // 正殿的匾額
    px(c, '#1a1a22', cx - 18, base - 64, 36, 10);
    px(c, '#e8b84a', cx - 18, base - 64, 36, 1);
    text(c, '碧雲寺', cx, base - 59, '#f2c84a', `900 7px ${SERIF_TC}`);
    // 兩層屋頂（上層較窄），屋脊中間的寶塔、兩條剪黏的龍
    roofTier(c, hx - 4, base - 78, 100, 16);
    roofTier(c, hx + 14, base - 94, 64, 14);
    px(c, '#f2c84a', cx - 3, base - 104, 6, 10);
    px(c, '#d0542a', cx - 1, base - 103, 2, 4);
    for (const dir of [-1, 1]) {
      c.strokeStyle = '#2aa87a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx + dir * 6, base - 96);
      c.quadraticCurveTo(cx + dir * 16, base - 102, cx + dir * 26, base - 96);
      c.stroke();
      px(c, '#f2c84a', cx + dir * 26 - 2, base - 99, 4, 3);
      c.strokeStyle = '#2aa87a';
      c.beginPath();
      c.moveTo(cx + dir * 10, base - 80);
      c.quadraticCurveTo(cx + dir * 24, base - 86, cx + dir * 40, base - 80);
      c.stroke();
    }
  });
}
// 廟前的紅燈籠（晚上會亮）
const TEMPLE_LANTERNS: [number, number][] = [-40, -20, 20, 40].map((dx): [number, number] => [((LQ.temple.x0 + LQ.temple.x1) / 2) * T + dx, LQ.shopLine * T - 62]);
function drawTemple(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, templeSprite(), LQ.temple.x0 * T - 12, LQ.shopLine * T);
  for (const [x, y] of TEMPLE_LANTERNS) {
    const sway = Math.round(Math.sin(d.seconds * 1.3 + x) * 0.6);
    px(c, '#2a1a14', x, y - 4, 1, 4);
    px(c, d.night ? '#ff5a3a' : '#d8342a', x - 3 + sway, y, 7, 8);
    px(c, '#f2c84a', x - 3 + sway, y, 7, 1);
    px(c, '#f2c84a', x - 3 + sway, y + 7, 7, 1);
    if (d.night) glow(c, x + sway, y + 4, 12, '255, 120, 70', 0.55);
  }
}
// 廟前的香爐
function drawCenser(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(((LQ.temple.x0 + LQ.temple.x1) / 2) * T);
  const by = Math.round((LQ.shopLine + 0.6) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 8, by - 1, 16, 3);
  px(c, '#6a5a3a', cx - 6, by - 4, 12, 4);
  px(c, '#8a7448', cx - 7, by - 12, 14, 8);
  px(c, '#a88e58', cx - 7, by - 12, 14, 1);
  px(c, '#6a5a3a', cx - 9, by - 14, 18, 2);
  for (let k = 0; k < 3; k += 1) {
    const t = (d.seconds * 0.4 + k / 3) % 1;
    px(c, `rgba(230,230,230,${0.5 * (1 - t)})`, Math.round(cx - 2 + Math.sin(d.seconds + k * 2) * 3), Math.round(by - 16 - t * 18), 3, 2);
  }
}

// ── 公路北邊的店 ──
function northShopSprite(i: number): HTMLCanvasElement {
  const s = NORTH_SHOPS[i];
  const w = Math.round(((s?.x1 ?? 1) - (s?.x0 ?? 0)) * T);
  const h = 64;
  return cached(`lq-shop-${i}`, w, h, (c) => {
    if (!s) return;
    const rand = seeded(400 + i * 17);
    // 平頂的透天厝：牆、頂樓的水塔、二樓的窗和招牌
    px(c, s.wall, 0, 10, w, h - 10);
    px(c, 'rgba(0,0,0,0.12)', 0, 10, w, 2);
    px(c, '#c9c4b8', 0, 8, w, 3);
    px(c, '#4a7ab8', w - 16, 0, 10, 8);
    px(c, '#6a9ad0', w - 16, 0, 10, 2);
    px(c, '#8a8a90', w - 15, 8, 1, 2);
    px(c, '#8a8a90', w - 8, 8, 1, 2);
    for (let cx = 5; cx + 12 <= w - 4; cx += 16) {
      px(c, '#5a5046', cx - 1, 15, 13, 11);
      px(c, rand() < 0.5 ? '#a8d4dc' : '#c9dbe6', cx, 16, 11, 9);
      px(c, 'rgba(255,255,255,0.5)', cx + 1, 17, 3, 2);
      px(c, 'rgba(40,40,45,0.4)', cx + 5, 16, 1, 9);
    }
    // 招牌（白底彩字，掛在一樓上面）
    const col = { mahua: '#b8342a', dive: '#1f6ab0', inn: '#2a7a46', gift: '#c2581a', seafood: '#1f7a8a', rental: '#7a3aa8' }[s.kind];
    px(c, '#ffffff', 3, 29, w - 6, 11);
    px(c, col, 3, 29, w - 6, 2);
    px(c, col, 3, 38, w - 6, 2);
    text(c, s.sign, w / 2, 34.5, col, `900 ${s.sign.length > 3 ? 7 : 8}px ${FONT_TC}`, 'center', w - 10);
    // 一樓的店面（騎樓暗暗的，裡面亮著）
    const gy = 41;
    px(c, '#3a302a', 0, gy, w, h - gy);
    px(c, '#f4e6c4', 4, gy + 4, w - 8, h - gy - 6);
    px(c, s.wall, 0, gy, 3, h - gy);
    px(c, s.wall, w - 3, gy, 3, h - gy);
    px(c, 'rgba(0,0,0,0.3)', 0, gy, w, 2);
    // 每種店門口的東西
    if (s.kind === 'mahua') {
      // 一籃籃的麻花捲、油鍋
      for (let x = 7; x < w - 12; x += 14) {
        px(c, '#a8783a', x, gy + 14, 12, 7);
        for (let k = 0; k < 4; k += 1) px(c, k % 2 ? '#c88a3a' : '#e0a850', x + 1 + k * 3, gy + 11, 2, 4);
      }
      px(c, '#6a6e78', w - 18, gy + 12, 12, 9);
      px(c, '#c8a050', w - 17, gy + 12, 10, 2);
    } else if (s.kind === 'dive') {
      // 掛著的防寒衣、氣瓶
      for (let x = 8; x < w - 8; x += 9) {
        px(c, x % 2 ? '#1a1a22' : '#2a4a8a', x, gy + 5, 6, 13);
        px(c, '#f6c945', x + 1, gy + 6, 4, 1);
      }
      for (let x = 10; x < w - 10; x += 12) px(c, '#e8e8ea', x, gy + 16, 5, 7);
    } else if (s.kind === 'inn') {
      // 民宿：白色的門、盆栽、藍色的窗框
      px(c, '#ffffff', w / 2 - 7, gy + 4, 14, 19);
      px(c, '#4a8ab8', w / 2 - 7, gy + 4, 14, 2);
      for (const x of [6, w - 12]) {
        px(c, '#a8583a', x, gy + 16, 6, 6);
        px(c, GREEN, x - 1, gy + 11, 8, 6);
      }
    } else if (s.kind === 'gift') {
      for (let x = 6; x < w - 6; x += 10) {
        px(c, ['#f6c945', '#e86a5a', '#5ab8d8'][Math.floor(x / 10) % 3] ?? '#f6c945', x, gy + 12, 8, 6);
        px(c, '#ffffff', x + 2, gy + 14, 4, 1);
      }
    } else if (s.kind === 'seafood') {
      // 魚缸
      px(c, '#5ab8c8', 6, gy + 8, w - 12, 12);
      px(c, 'rgba(255,255,255,0.4)', 6, gy + 8, w - 12, 1);
      for (let x = 10; x < w - 10; x += 9) px(c, ['#e86a3a', '#f6c945', '#8a6aa8'][Math.floor(x / 9) % 3] ?? '#e86a3a', x, gy + 12 + (x % 3), 4, 2);
    } else {
      // 機車出租：價目板
      px(c, '#15171f', w / 2 - 14, gy + 4, 28, 12);
      text(c, '環島 一日', w / 2, gy + 10, '#f6c945', `900 5px ${FONT_TC}`);
    }
  });
}

// 機車出租店門口、廣場停車格的一排機車
const RENTAL_SCOOTERS: [number, number][] = [48.8, 49.9, 51, 52.1, 53.2, 54.3].map((x): [number, number] => [x, LQ.shopLine + 0.75]);
const PLAZA_SCOOTERS: [number, number][] = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5].map((x): [number, number] => [x, 20.7]);

// ── 白沙觀光港：渡輪站、交通船、郵輪碼頭 ──
function terminalSprite(): HTMLCanvasElement {
  const w = Math.round((LQ.terminal.x1 - LQ.terminal.x0) * T);
  return cached('lq-terminal', w, 54, (c) => {
    px(c, '#f4f6f8', 0, 12, w, 42);
    px(c, '#1f5fa8', 0, 8, w, 6);
    px(c, '#3f86d0', 0, 8, w, 1);
    // 屋頂的波浪造型
    c.fillStyle = '#2a7ac8';
    c.beginPath();
    c.moveTo(-2, 9);
    for (let x = 0; x <= w + 2; x += 2) c.lineTo(x, 4 - Math.sin((x / w) * Math.PI * 2) * 3);
    c.lineTo(w + 2, 9);
    c.closePath();
    c.fill();
    px(c, '#ffffff', 6, 16, w - 12, 11);
    px(c, '#1f5fa8', 6, 16, w - 12, 1);
    text(c, '白沙觀光港 渡輪站', w / 2, 21.5, '#1f3a60', `900 7px ${FONT_TC}`, 'center', w - 16);
    // 售票窗口、時刻表、自動門
    for (let x = 6; x < w / 2 - 10; x += 14) {
      px(c, '#3a5a7a', x, 31, 11, 9);
      px(c, '#a8d4ec', x + 1, 32, 9, 5);
    }
    px(c, '#15171f', w / 2 + 14, 30, 30, 14);
    text(c, '往東港', w / 2 + 29, 34, '#f6c945', `900 5px ${FONT_TC}`);
    for (let k = 0; k < 2; k += 1) px(c, '#7ae08a', w / 2 + 17, 38 + k * 3, 24, 1);
    px(c, '#6a8aa8', w / 2 - 8, 32, 18, 22);
    px(c, '#c9e4f4', w / 2 - 7, 33, 7, 21);
    px(c, '#c9e4f4', w / 2 + 1, 33, 8, 21);
    px(c, 'rgba(0,0,0,0.15)', 0, 52, w, 2);
  });
}

function drawFerry(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = LQ.ferry;
  const x0 = Math.round(f.x0 * T);
  const w = Math.round((f.x1 - f.x0) * T);
  const by = Math.round(f.water * T + Math.sin(d.seconds * 0.8) * 1);
  px(c, 'rgba(0,40,60,0.35)', x0 + 2, by, w, 4);
  // 船身（船頭尖尖的朝東）
  c.fillStyle = '#f4f6f8';
  c.beginPath();
  c.moveTo(x0, by - 14);
  c.lineTo(x0 + w - 12, by - 14);
  c.lineTo(x0 + w, by - 10);
  c.lineTo(x0 + w - 8, by);
  c.lineTo(x0 + 4, by);
  c.closePath();
  c.fill();
  px(c, '#1f5fa8', x0 + 2, by - 6, w - 12, 3);
  px(c, '#e23a2a', x0 + 4, by - 3, w - 16, 2);
  text(c, '琉球 ↔ 東港', x0 + w / 2 - 8, by - 10, '#1f3a60', `900 5px ${FONT_TC}`);
  // 船艙：一排窗戶、駕駛台、雷達桿
  px(c, '#e8ecf0', x0 + 8, by - 30, w - 34, 16);
  px(c, '#c9d2dc', x0 + 8, by - 30, w - 34, 2);
  for (let x = x0 + 12; x < x0 + w - 30; x += 8) px(c, d.night ? '#ffe9a8' : '#2f4a6a', x, by - 26, 6, 5);
  px(c, '#f4f6f8', x0 + w - 40, by - 40, 18, 10);
  px(c, d.night ? '#ffe9a8' : '#2f4a6a', x0 + w - 37, by - 37, 12, 4);
  px(c, '#3a3d45', x0 + w - 32, by - 50, 2, 10);
  px(c, '#3a3d45', x0 + w - 37, by - 48, 12, 1);
  // 船尾的浪花、救生圈
  px(c, '#ff5a3a', x0 + 14, by - 22, 4, 4);
  px(c, '#ffffff', x0 + 15, by - 21, 2, 2);
  px(c, `rgba(255,255,255,${0.5 + 0.2 * Math.sin(d.seconds * 2)})`, x0 - 4, by - 2, 8, 2);
}

// 碼頭邊的繫船柱、郵輪碼頭的牌子
const BOLLARDS = [3, 7, 11.6, 13.4, 17.2];
function drawBollard(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round((LQ.quay.y1 - 0.15) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by, 7, 2);
  px(c, '#2a2a30', cx - 2, by - 6, 5, 6);
  px(c, '#2a2a30', cx - 3, by - 7, 7, 2);
  px(c, '#4a4a52', cx - 1, by - 6, 1, 5);
}
const PIER = { x: 15.2, y: LQ.quay.y1 - 0.75 };
function drawPierSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round((PIER.x + 1.6) * T);
  const by = Math.round((LQ.quay.y1 - 1.6) * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#5a5d66', cx, by - 22, 2, 22);
  px(c, '#1f5fa8', cx - 14, by - 32, 30, 11);
  px(c, '#ffffff', cx - 13, by - 31, 28, 1);
  text(c, '郵輪碼頭', cx + 1, by - 26, '#ffffff', `900 6px ${FONT_TC}`);
  if (d.night) glow(c, cx + 1, by - 26, 18, '200, 230, 255', 0.4);
}

// 碼頭邊的路燈
const QUAY_LAMPS: [number, number][] = [[0.9, 26.4], [10.4, 26.4], [12.6, 23.4]];

// ── 花瓶岩：上寬下窄的珊瑚礁岩，脖子被浪蝕得細細的，頂上長滿綠色植物 ──
function vaseSprite(): HTMLCanvasElement {
  return cached('lq-vase', 64, 76, (c) => {
    const cx = 32;
    const base = 70;
    const rand = seeded(77);
    // 岩身：底下細、往上鼓起來
    c.fillStyle = ROCK_DARK;
    c.beginPath();
    c.moveTo(cx - 7, base);
    c.quadraticCurveTo(cx - 9, base - 18, cx - 20, base - 34);
    c.quadraticCurveTo(cx - 26, base - 48, cx - 20, base - 56);
    c.lineTo(cx + 22, base - 56);
    c.quadraticCurveTo(cx + 27, base - 46, cx + 19, base - 32);
    c.quadraticCurveTo(cx + 9, base - 18, cx + 8, base);
    c.closePath();
    c.fill();
    const body = new Path2D();
    body.moveTo(cx - 5, base);
    body.quadraticCurveTo(cx - 7, base - 18, cx - 17, base - 34);
    body.quadraticCurveTo(cx - 22, base - 48, cx - 16, base - 55);
    body.lineTo(cx + 12, base - 55);
    body.quadraticCurveTo(cx + 16, base - 44, cx + 10, base - 32);
    body.quadraticCurveTo(cx + 3, base - 18, cx + 3, base);
    body.closePath();
    c.fillStyle = ROCK;
    c.fill(body);
    c.save();
    c.clip(body);
    // 一層層的珊瑚礁紋路、亮面、小凹洞
    for (let y = base - 52; y < base; y += 6) px(c, 'rgba(90,80,68,0.35)', cx - 24, y, 48, 1);
    px(c, ROCK_LIGHT, cx - 16, base - 52, 7, 18);
    px(c, ROCK_LIGHT, cx - 9, base - 32, 4, 12);
    pitted(c, cx - 20, base - 54, 40, 50, rand, 0.03);
    c.restore();
    // 浪蝕的凹痕（脖子那一圈深色）
    px(c, ROCK_HOLE, cx - 7, base - 14, 15, 2);
    px(c, ROCK_HOLE, cx - 9, base - 22, 18, 1);
    // 頂上的植物（一叢叢的綠）
    for (const [dx, dy, r, col] of [[-16, -58, 8, '#2f6a34'], [16, -58, 8, '#2f6a34'], [-6, -62, 10, '#3d7a3c'], [8, -63, 9, '#3d7a3c'], [0, -58, 9, '#4c8a46'], [-12, -55, 6, '#5a9a52'], [13, -55, 6, '#5a9a52']] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(cx + dx, base + dy, r, 0, Math.PI * 2);
      c.fill();
    }
    px(c, '#7ab86a', cx - 6, base - 70, 5, 2);
    px(c, '#7ab86a', cx + 6, base - 68, 4, 2);
  });
}
function drawVaseRock(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(LQ.vase.x * T);
  const by = Math.round(LQ.vase.y * T);
  // 倒影、根部的浪花
  px(c, 'rgba(20,60,90,0.3)', cx - 12, by + 1, 24, 6);
  blit(c, vaseSprite(), cx - 32, by + 6);
  const push = Math.sin(d.seconds * 1.2) * 2;
  c.strokeStyle = 'rgba(255,255,255,0.8)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(cx, by + 1, 12 + push, 3, 0, 0, Math.PI * 2);
  c.stroke();
  px(c, 'rgba(255,255,255,0.5)', cx - 16 - Math.round(push), by + 3, 4, 1);
  px(c, 'rgba(255,255,255,0.5)', cx + 13 + Math.round(push), by + 2, 4, 1);
}

// ── 烏鬼洞：一大塊珊瑚礁岩，下面有黑黑的洞口、往下的石階、木牌 ──
function caveSprite(): HTMLCanvasElement {
  const w = Math.round((LQ.cave.x1 - LQ.cave.x0) * T);
  const h = Math.round((LQ.cave.line - LQ.walkY1 + 0.6) * T);
  return cached('lq-cave', w, h, (c) => {
    const rand = seeded(91);
    c.fillStyle = ROCK_DARK;
    c.beginPath();
    c.moveTo(0, h);
    c.lineTo(2, 22);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, 12 + Math.sin(x * 0.2) * 5 + rand() * 4);
    c.lineTo(w - 2, 24);
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = ROCK;
    c.beginPath();
    c.moveTo(3, h - 4);
    for (let x = 3; x <= w - 3; x += 6) c.lineTo(x, 16 + Math.sin(x * 0.2) * 5 + rand() * 4);
    c.lineTo(w - 3, h - 4);
    c.closePath();
    c.fill();
    pitted(c, 4, 18, w - 8, h - 22, rand, 0.04);
    // 頂上的樹（林投、榕樹）
    for (let i = 0; i < 9; i += 1) {
      c.fillStyle = ['#2f6a34', '#3d7a3c', '#4c8a46'][i % 3] ?? '#3d7a3c';
      c.beginPath();
      c.arc(6 + rand() * (w - 12), 8 + rand() * 10, 6 + rand() * 5, 0, Math.PI * 2);
      c.fill();
    }
    // 垂下來的榕樹氣根
    for (let x = 10; x < w - 10; x += 7) px(c, '#6a5a3a', x, 18, 1, 8 + Math.floor(rand() * 10));
    // 洞口（往下的石階走進黑暗）
    const cx = w / 2 + 4;
    c.fillStyle = '#16120e';
    c.beginPath();
    c.moveTo(cx - 16, h - 4);
    c.quadraticCurveTo(cx - 16, h - 34, cx, h - 36);
    c.quadraticCurveTo(cx + 16, h - 34, cx + 16, h - 4);
    c.closePath();
    c.fill();
    for (let k = 0; k < 4; k += 1) px(c, `rgba(150,140,120,${0.55 - k * 0.12})`, cx - 12 + k * 2, h - 6 - k * 4, 24 - k * 4, 2);
    px(c, ROCK_LIGHT, cx - 18, h - 36, 4, 30);
    // 木牌
    px(c, '#5a361e', 6, h - 18, 2, 14);
    px(c, '#8a5a32', 2, h - 28, 22, 11);
    px(c, '#a8703f', 2, h - 28, 22, 1);
    text(c, '烏鬼洞', 13, h - 22.5, '#fff4d8', `900 6px ${SERIF_TC}`);
  });
}

// ── 美人洞的珊瑚礁崖：隆起的咾咕石台地，南面是崖壁和洞口，頂上長滿林投與榕樹 ──
function cliffSprite(): HTMLCanvasElement {
  const w = Math.round((LQ.W - LQ.cliff.x0) * T);
  const h = Math.round((LQ.cliff.line - LQ.walkY1 + 0.8) * T);
  return cached('lq-cliff', w, h, (c) => {
    const rand = seeded(133);
    // 台地頂（綠）
    c.fillStyle = '#3d7a3c';
    c.beginPath();
    c.moveTo(0, h * 0.55);
    c.lineTo(4, 10);
    for (let x = 4; x <= w; x += 8) c.lineTo(x, 6 + Math.sin(x * 0.1) * 4);
    c.lineTo(w, h * 0.55);
    c.closePath();
    c.fill();
    for (let i = 0; i < 26; i += 1) {
      c.fillStyle = ['#2f6a34', '#3d7a3c', '#4c8a46', '#5a9a52'][i % 4] ?? '#3d7a3c';
      c.beginPath();
      c.arc(8 + rand() * (w - 12), 12 + rand() * (h * 0.4), 6 + rand() * 7, 0, Math.PI * 2);
      c.fill();
    }
    // 崖壁（灰褐，一層層、凹凹凸凸）
    const top = Math.round(h * 0.48);
    c.fillStyle = ROCK_DARK;
    c.beginPath();
    c.moveTo(0, h);
    c.lineTo(2, top + 6);
    for (let x = 0; x <= w; x += 5) c.lineTo(x, top + Math.sin(x * 0.15) * 4 + rand() * 3);
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = ROCK;
    c.beginPath();
    c.moveTo(4, h - 3);
    for (let x = 4; x <= w; x += 5) c.lineTo(x, top + 5 + Math.sin(x * 0.15) * 4 + rand() * 3);
    c.lineTo(w, h - 3);
    c.closePath();
    c.fill();
    for (let y = top + 14; y < h - 6; y += 9) px(c, 'rgba(90,80,68,0.4)', 4, y, w - 4, 1);
    pitted(c, 4, top + 6, w - 4, h - top - 10, rand, 0.035);
    // 垂下來的植物
    for (let x = 6; x < w; x += 9) px(c, '#4c8a46', x, top + 2, 2, 5 + Math.floor(rand() * 8));
    // 美人洞（兩個洞口：大的一個、旁邊小的一個）
    const cx = Math.round(w * 0.42);
    c.fillStyle = '#18140f';
    c.beginPath();
    c.moveTo(cx - 18, h - 4);
    c.quadraticCurveTo(cx - 20, h - 40, cx - 2, h - 44);
    c.quadraticCurveTo(cx + 16, h - 40, cx + 18, h - 4);
    c.closePath();
    c.fill();
    px(c, ROCK_LIGHT, cx - 20, h - 40, 3, 34);
    c.fillStyle = '#18140f';
    c.beginPath();
    c.ellipse(cx + 44, h - 18, 9, 11, 0, 0, Math.PI * 2);
    c.fill();
    // 洞口前的木牌
    px(c, '#5a361e', cx + 22, h - 14, 2, 12);
    px(c, '#8a5a32', cx + 16, h - 26, 26, 12);
    px(c, '#a8703f', cx + 16, h - 26, 26, 1);
    text(c, '美人洞', cx + 29, h - 20, '#fff4d8', `900 7px ${SERIF_TC}`);
  });
}

// ── 海邊咖啡店：白牆藍窗的木頭小屋、衝浪板、招牌 ──
function cafeSprite(): HTMLCanvasElement {
  const w = Math.round((LQ.cafe.x1 - LQ.cafe.x0) * T);
  return cached('lq-cafe', w, 54, (c) => {
    // 斜屋頂（藍色鐵皮）
    c.fillStyle = '#2a7ab8';
    c.beginPath();
    c.moveTo(-2, 18);
    c.lineTo(10, 2);
    c.lineTo(w - 10, 2);
    c.lineTo(w + 2, 18);
    c.closePath();
    c.fill();
    for (let x = 4; x < w; x += 4) px(c, 'rgba(255,255,255,0.15)', x, 4, 1, 13);
    px(c, '#1f5a8a', -2, 17, w + 4, 2);
    px(c, '#f6f2ea', 2, 19, w - 4, 35);
    for (let y = 22; y < 54; y += 4) px(c, 'rgba(0,0,0,0.05)', 2, y, w - 4, 1);
    // 招牌
    px(c, '#8a5a32', w / 2 - 30, 21, 60, 10);
    px(c, '#a8703f', w / 2 - 30, 21, 60, 1);
    text(c, '海邊咖啡 SEASIDE', w / 2, 26, '#fff4d8', `900 6px ${FONT_TC}`, 'center', 56);
    // 藍窗、門
    for (const x of [8, 30, w - 46, w - 24]) {
      px(c, '#2a6ab0', x - 2, 34, 18, 13);
      px(c, '#b8e0f0', x, 35, 14, 11);
      px(c, 'rgba(255,255,255,0.5)', x + 1, 36, 4, 2);
      px(c, '#2a6ab0', x + 6, 35, 1, 11);
    }
    px(c, '#6a4428', w / 2 - 8, 33, 16, 21);
    px(c, '#f4c66a', w / 2 - 6, 35, 12, 8);
    // 靠在牆邊的衝浪板、盆栽
    for (const [x, col] of [[w - 6, '#ff7a3a'], [w - 11, '#4ae8ff']] as const) {
      px(c, col, x, 26, 4, 27);
      px(c, 'rgba(255,255,255,0.5)', x + 1, 28, 1, 22);
    }
    px(c, '#a8583a', 3, 47, 7, 7);
    px(c, GREEN, 2, 41, 9, 7);
  });
}
function drawCafeTable(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 16, by + 1, 32, 3);
  px(c, '#f4f1e8', cx - 16, by - 9, 32, 5);
  px(c, '#ffffff', cx - 16, by - 9, 32, 1);
  px(c, '#8a8a90', cx - 1, by - 4, 2, 5);
  px(c, '#8a8a90', cx - 6, by, 12, 1);
  // 兩杯飲料（一杯咖啡、一杯椰子）
  px(c, '#6a3a1a', cx - 10, by - 13, 5, 4);
  px(c, '#ffffff', cx - 10, by - 13, 5, 1);
  px(c, '#6aa84a', cx + 5, by - 14, 6, 5);
  px(c, '#ff5a8a', cx + 8, by - 18, 1, 5);
}
// 咖啡店戶外座上的大陽傘（畫在人的上面）
function drawCafeParasol(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(CAFE_TABLE_Y * T);
  px(c, '#e8e2d4', cx, by - 36, 2, 26);
  const top = by - 42;
  c.fillStyle = '#f4f1e8';
  c.beginPath();
  c.moveTo(cx + 1, top - 6);
  c.lineTo(cx - 24, top + 6);
  c.lineTo(cx + 26, top + 6);
  c.closePath();
  c.fill();
  for (let k = 0; k < 5; k += 2) {
    c.fillStyle = '#2a8a9a';
    c.beginPath();
    c.moveTo(cx + 1, top - 6);
    c.lineTo(cx - 24 + k * 10, top + 6);
    c.lineTo(cx - 14 + k * 10, top + 6);
    c.closePath();
    c.fill();
  }
  px(c, '#2a8a9a', cx - 24, top + 6, 50, 2);
}
function drawCafeChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#2a8a9a', cx - 5, by - 12, 10, 2);
  px(c, '#2a8a9a', cx - 5, by - 12, 1, 9);
  px(c, '#2a8a9a', cx + 4, by - 12, 1, 9);
  px(c, '#3aa8b8', cx - 5, by - 4, 10, 3);
  px(c, '#1f6a78', cx - 4, by - 1, 1, 3);
  px(c, '#1f6a78', cx + 3, by - 1, 1, 3);
}

// ── 中澳沙灘：遮陽傘（畫在人的上面）、躺椅（座位家具）、浮潛用具出租的小攤 ──
function drawUmbrella(c: CanvasRenderingContext2D, x: number, color: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(LOUNGER_Y * T);
  px(c, '#e8e2d4', cx, by - 36, 2, 30);
  const top = by - 40;
  for (let k = 0; k < 8; k += 1) {
    c.fillStyle = k % 2 ? color : '#ffffff';
    c.beginPath();
    c.moveTo(cx + 1, top - 6);
    c.lineTo(cx + 1 - 26 + k * 6.5, top + 6);
    c.lineTo(cx + 1 - 26 + (k + 1) * 6.5, top + 6);
    c.closePath();
    c.fill();
  }
  px(c, '#e8e2d4', cx - 1, top - 8, 4, 3);
}
function drawLounger(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.15)', cx - 7, by + 1, 14, 3);
  px(c, '#8a5a32', cx - 7, by - 4, 14, 8);
  for (let k = 0; k < 8; k += 2) px(c, '#b07a48', cx - 7, by - 4 + k, 14, 1);
  px(c, '#f4f1e8', cx - 6, by - 11, 12, 7);
  px(c, '#3aa8b8', cx - 6, by - 8, 12, 2);
  px(c, '#6a4428', cx - 6, by + 4, 2, 2);
  px(c, '#6a4428', cx + 4, by + 4, 2, 2);
}

const RENTAL = { x: LQ.rental.x, y: LQ.rental.line };
function drawRentalStall(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(RENTAL.x * T);
  const by = Math.round(RENTAL.y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 32, by, 64, 3);
  // 浮潛教練（站在攤子前面，戴帽子）
  const coach = getAvatarFrame(lookColors(2, 1, { body: 0 }), 'down', 'idle');
  c.drawImage(coach, cx - 24 - coach.width / 2, by + 6 - coach.height);
  px(c, '#f6c945', cx - 28, by + 6 - coach.height - 1, 9, 2);
  // 木頭小攤：柱子、茅草屋頂
  px(c, '#6a4428', cx - 20, by - 30, 3, 30);
  px(c, '#6a4428', cx + 18, by - 30, 3, 30);
  c.fillStyle = '#c8a058';
  c.beginPath();
  c.moveTo(cx - 26, by - 26);
  c.lineTo(cx - 14, by - 40);
  c.lineTo(cx + 15, by - 40);
  c.lineTo(cx + 27, by - 26);
  c.closePath();
  c.fill();
  for (let x = cx - 24; x < cx + 26; x += 3) px(c, '#a8803a', x, by - 28, 1, 3);
  // 招牌
  px(c, '#ffffff', cx - 18, by - 36, 36, 9);
  px(c, '#1f6ab0', cx - 18, by - 36, 36, 1);
  text(c, '浮潛 出租', cx, by - 31.5, '#1f6ab0', `900 6px ${FONT_TC}`);
  // 檯子、上面的蛙鏡和呼吸管
  px(c, '#8a5a32', cx - 17, by - 12, 34, 4);
  px(c, '#a8703f', cx - 17, by - 12, 34, 1);
  px(c, '#6a4428', cx - 17, by - 8, 34, 8);
  for (let k = 0; k < 4; k += 1) {
    px(c, '#15171f', cx - 14 + k * 8, by - 15, 6, 3);
    px(c, '#7dd3fc', cx - 13 + k * 8, by - 14, 4, 1);
    px(c, ['#f97316', '#fde047', '#22c55e', '#ec4899'][k] ?? '#f97316', cx - 9 + k * 8, by - 19, 1, 6);
  }
  // 掛著的救生衣、救生圈
  for (let k = 0; k < 3; k += 1) {
    px(c, '#ff7a1a', cx - 15 + k * 7, by - 25, 5, 8);
    px(c, '#ffd23f', cx - 14 + k * 7, by - 23, 3, 1);
  }
  for (const dx of [8, 14]) {
    c.strokeStyle = '#e23a2a';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx + dx, by - 21, 3.5, 0, Math.PI * 2);
    c.stroke();
    px(c, '#ffffff', cx + dx - 1, by - 25, 2, 2);
    px(c, '#ffffff', cx + dx - 1, by - 19, 2, 2);
  }
  // 旁邊插在沙裡的蛙鞋（一雙雙）
  for (let k = 0; k < 3; k += 1) {
    const col = ['#fde047', '#3b82f6', '#ec4899'][k] ?? '#fde047';
    px(c, col, cx + 22 + k * 4, by - 12, 3, 12);
    px(c, 'rgba(0,0,0,0.2)', cx + 22 + k * 4, by - 4, 3, 1);
  }
  if (d.night) glow(c, cx, by - 30, 26, '255, 220, 160', 0.35);
}
// 浪邊的告示牌：看海龜要保持距離
function drawTurtleSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(20.6 * T);
  const by = Math.round((LQ.shore - 0.6) * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#6a4428', cx, by - 18, 2, 18);
  px(c, '#f6f2ea', cx - 15, by - 30, 32, 14);
  px(c, '#2a9a5a', cx - 15, by - 30, 32, 2);
  text(c, '🐢 保持 3m', cx + 1, by - 24, '#1f5a3a', `900 5px ${FONT_TC}`);
  text(c, '勿摸勿追', cx + 1, by - 19, '#b8342a', `900 5px ${FONT_TC}`);
}
// 浮潛區的浮球線（標出範圍）
function drawBuoys(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let x = LQ.reef.x0 + 1.4; x < LQ.reef.x1 - 1; x += 1.6) {
    const y = reefDepth(x) + 0.1;
    const bob = Math.sin(d.seconds * 1.6 + x) * 1;
    px(c, 'rgba(255,255,255,0.7)', Math.round(x * T) - 3, Math.round(y * T + 3), 7, 1);
    px(c, Math.round(x * 10) % 2 ? '#ff7a1a' : '#fde047', Math.round(x * T) - 2, Math.round(y * T - 1 + bob), 5, 4);
  }
}

// ── 淺水區：綠蠵龜（慢慢游）、熱帶魚群、水面的波光 ──
// 海龜的路線：中心＋兩個方向的擺幅，用時間算（每個人看到一樣）
const TURTLES = [
  { cx: 25.5, cy: 34, ax: 4.2, ay: 2.2, w: 0.05, p: 0, s: 1 },
  { cx: 32.5, cy: 35.4, ax: 5.2, ay: 1.6, w: 0.04, p: 2.1, s: 1.15 },
  { cx: 37, cy: 33, ax: 2.6, ay: 1.8, w: 0.065, p: 4.2, s: 0.9 },
  { cx: 29, cy: 32.4, ax: 6, ay: 1.2, w: 0.035, p: 1.2, s: 0.8 },
];
function turtlePos(t: (typeof TURTLES)[number], seconds: number): { x: number; y: number; a: number } {
  const k = seconds * t.w + t.p;
  const x = t.cx + Math.sin(k) * t.ax;
  const y = t.cy + Math.sin(k * 2 + t.p) * t.ay;
  const dx = Math.cos(k) * t.ax;
  const dy = Math.cos(k * 2 + t.p) * t.ay * 2;
  return { x, y, a: Math.atan2(dy, dx) };
}
function drawTurtle(c: CanvasRenderingContext2D, x: number, y: number, a: number, seconds: number, s: number): void {
  const paddle = Math.sin(seconds * 2.2 + x) * 0.5;
  // 水底的影子
  c.fillStyle = 'rgba(20,70,80,0.25)';
  c.beginPath();
  c.ellipse(x * T + 3, y * T + 4, 9 * s, 6 * s, a, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(x * T, y * T);
  c.rotate(a);
  c.scale(s, s);
  // 四片鰭（前鰭大、會划）
  c.fillStyle = '#5a7a4a';
  for (const side of [-1, 1]) {
    c.save();
    c.translate(3, side * 4);
    c.rotate(side * (0.9 + paddle));
    c.fillRect(0, -1.5, 8, 3);
    c.restore();
    c.save();
    c.translate(-5, side * 3.5);
    c.rotate(side * (2.3 - paddle * 0.5));
    c.fillRect(0, -1, 4, 2);
    c.restore();
  }
  // 頭
  c.fillStyle = '#6a8a54';
  c.fillRect(7, -2, 4, 4);
  c.fillStyle = '#1a1a1a';
  c.fillRect(9, -2, 1, 1);
  c.fillRect(9, 1, 1, 1);
  // 殼（橄欖褐色，一片片的盾板）
  c.fillStyle = '#6a5a32';
  c.beginPath();
  c.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#8a7444';
  c.beginPath();
  c.ellipse(0, 0, 6.5, 4.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5a4a28';
  c.fillRect(-5, -0.5, 10, 1);
  c.fillRect(-2, -4, 1, 8);
  c.fillRect(2, -4, 1, 8);
  c.fillStyle = 'rgba(255,255,230,0.35)';
  c.fillRect(-4, -3, 3, 1);
  c.restore();
}
const FISH_SCHOOLS = [
  { cx: 23, cy: 32.4, r: 1.6, w: 0.5, col: '#fde047', n: 6 },
  { cx: 34.5, cy: 36.4, r: 2, w: -0.4, col: '#38bdf8', n: 7 },
  { cx: 39, cy: 35, r: 1.2, w: 0.7, col: '#fb923c', n: 4 },
  { cx: 28, cy: 37, r: 1.4, w: -0.6, col: '#f0f0f0', n: 5 },
];
function drawUnderwater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  // 只畫在淺水區裡面
  c.beginPath();
  c.moveTo(LQ.reef.x0 * T, LQ.shore * T);
  for (let x = LQ.reef.x0; x <= LQ.reef.x1; x += 0.5) c.lineTo(x * T, reefDepth(x, 0.2) * T);
  c.lineTo(LQ.reef.x1 * T, LQ.shore * T);
  c.closePath();
  c.clip();
  for (const f of FISH_SCHOOLS) {
    for (let k = 0; k < f.n; k += 1) {
      const a = d.seconds * f.w + (k / f.n) * 1.2;
      const x = f.cx + Math.cos(a) * f.r + Math.sin(k * 2.3) * 0.3;
      const y = f.cy + Math.sin(a) * f.r * 0.5 + Math.cos(k * 1.7) * 0.25;
      if (!inReef(x, y)) continue;
      const dir = (f.w > 0 ? -Math.sin(a) : Math.sin(a)) >= 0 ? 1 : -1;
      const fx = Math.round(x * T);
      const fy = Math.round(y * T);
      px(c, f.col, fx - 2, fy, 4, 2);
      px(c, f.col, fx - 2 - dir * 2, fy - 1 + (dir > 0 ? 0 : 0), 1, 4);
      px(c, '#1a1a1a', fx + dir, fy, 1, 1);
      if (f.col === '#fde047') px(c, '#1a1a1a', fx - 1, fy, 1, 2);
    }
  }
  for (const t of TURTLES) {
    const p = turtlePos(t, d.seconds);
    drawTurtle(c, p.x, p.y, p.a, d.seconds, t.s * 1.3);
  }
  c.restore();
}
// 水面：會動的波光、沙灘的浪線、礁岩邊緣的白浪
function drawSurface(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let i = 0; i < 46; i += 1) {
    const x = LQ.reef.x0 + (((i * 2.37 + d.seconds * (0.15 + (i % 3) * 0.05)) % (LQ.reef.x1 - LQ.reef.x0)));
    const y = LQ.shore + 0.5 + ((i * 0.61) % 7.6);
    if (!inReef(x, y)) continue;
    const a = 0.25 + 0.3 * Math.sin(d.seconds * 2 + i);
    if (a > 0.05) px(c, `rgba(255,255,255,${a})`, Math.round(x * T), Math.round(y * T), 4 + (i % 3) * 2, 1);
  }
  // 沙灘的浪（一條會前後推的白線）
  const push = Math.sin(d.seconds * 0.9) * 3;
  for (let x = LQ.sand.x0 * T; x < (LQ.boardwalk.x0 - 0.6) * T; x += 6) {
    const yy = LQ.shore * T + push + Math.sin(x * 0.05 + d.seconds) * 1.5;
    px(c, 'rgba(255,255,255,0.85)', Math.round(x), Math.round(yy), 6, 2);
    px(c, 'rgba(255,255,255,0.35)', Math.round(x), Math.round(yy - 3), 6, 1);
  }
  // 礁岩邊緣（淺水接外海）的白浪
  for (let x = LQ.reef.x0; x < LQ.reef.x1; x += 0.4) {
    const y = reefDepth(x) + 0.5 + Math.sin(d.seconds * 1.1 + x * 0.8) * 0.12;
    const a = 0.35 + 0.3 * Math.sin(d.seconds * 1.5 + x * 2);
    px(c, `rgba(255,255,255,${a})`, Math.round(x * T), Math.round(y * T), 5, 1);
  }
  // 礁岩、碼頭邊拍上來的浪
  for (let x = LQ.boardwalk.x0 - 0.4; x < LQ.W; x += 0.5) {
    const y = LQ.rockShelfY1 + Math.sin(x * 1.7) * 0.25 + 0.4 + Math.sin(d.seconds * 1.3 + x) * 0.1;
    px(c, `rgba(255,255,255,${0.5 + 0.3 * Math.sin(d.seconds * 2 + x)})`, Math.round(x * T), Math.round(y * T), 6, 1);
  }
}

// ── 外海：半潛艇（黃色，來回）、開往東港的交通船、漁船（晚上的漁火） ──
const FISHING_BOATS: [number, number][] = [[6, 41.4], [24, 42.6], [45, 41], [52, 43], [36, 43.2]];
function drawOffshore(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  // 半潛艇：從東邊開到西邊再開回來
  const t = (d.seconds * 0.012) % 2;
  const k = t < 1 ? t : 2 - t;
  const dir = t < 1 ? -1 : 1;
  const sx = Math.round((50 - k * 30) * T);
  const sy = Math.round(39.8 * T + Math.sin(d.seconds) * 1.5);
  px(c, 'rgba(255,255,255,0.5)', sx - dir * 26, sy + 1, 12, 1);
  px(c, '#f6c945', sx - 20, sy - 7, 40, 7);
  px(c, '#e8a82a', sx - 20, sy - 1, 40, 1);
  px(c, '#ffffff', sx - 12, sy - 14, 24, 7);
  for (let x = sx - 10; x < sx + 10; x += 5) px(c, '#3a5a7a', x, sy - 12, 3, 3);
  px(c, '#1f5fa8', sx - 20, sy - 4, 40, 1);
  // 交通船：往東開出去（去東港）
  const fx = Math.round((((d.seconds * 0.05) % 1) * (LQ.W + 16) - 8) * T);
  const fy = Math.round(42.4 * T + Math.sin(d.seconds * 0.9) * 1);
  px(c, 'rgba(255,255,255,0.6)', fx - 34, fy + 1, 16, 2);
  c.fillStyle = '#f4f6f8';
  c.beginPath();
  c.moveTo(fx - 22, fy - 8);
  c.lineTo(fx + 16, fy - 8);
  c.lineTo(fx + 24, fy - 5);
  c.lineTo(fx + 18, fy);
  c.lineTo(fx - 20, fy);
  c.closePath();
  c.fill();
  px(c, '#1f5fa8', fx - 20, fy - 3, 38, 2);
  px(c, '#e8ecf0', fx - 14, fy - 15, 24, 7);
  for (let x = fx - 12; x < fx + 8; x += 5) px(c, d.night ? '#ffe9a8' : '#2f4a6a', x, fy - 13, 3, 3);
  // 漁船（晚上點亮集魚燈）
  for (const [bx, by] of FISHING_BOATS) {
    const x = Math.round(bx * T);
    const y = Math.round(by * T + Math.sin(d.seconds * 0.9 + bx) * 1.5);
    px(c, '#f2f2f2', x - 9, y - 4, 18, 4);
    px(c, '#2a7aa8', x - 9, y - 1, 18, 1);
    px(c, '#3a3d45', x - 2, y - 9, 6, 5);
    px(c, '#3a3d45', x + 6, y - 14, 1, 10);
    if (d.night) {
      px(c, '#fff8d8', x + 4, y - 14, 5, 2);
      glow(c, x + 6, y - 12, 12, '255, 250, 210', 0.6);
    }
  }
  c.restore();
}

// ── 環島公路上的機車（島上大家都騎機車環島；CityScene 的車流多是汽車，機車自己畫）──
const RIDE_COLORS = ['#e25a4a', '#f2f2f2', '#3b82f6', '#f6c945', '#8bd3c7', '#ec4899', '#22c55e', '#15171f'];
const RIDERS = Array.from({ length: 9 }, (_, i): { y: number; dir: 1 | -1; speed: number; phase: number; color: string; rider: string } => ({
  y: i % 2 ? 13.25 : 12.35,
  dir: i % 2 ? -1 : 1,
  speed: 2.6 + ((i * 37) % 10) * 0.18,
  phase: (i * 0.29) % 1,
  color: RIDE_COLORS[i % RIDE_COLORS.length] ?? '#e25a4a',
  rider: RIDE_COLORS[(i * 3 + 1) % RIDE_COLORS.length] ?? '#3b82f6',
}));
function drawRiders(c: CanvasRenderingContext2D, d: DrawCtx, lane: number): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  for (const r of RIDERS) {
    if (r.y !== lane) continue;
    const span = LQ.W + 6;
    const k = ((d.seconds * r.speed) / span + r.phase) % 1;
    const x = r.dir > 0 ? -3 + k * span : LQ.W + 3 - k * span;
    drawRoadVehicle(c, 'scooter', x, r.y, r.dir, r.color, r.rider);
    if (d.night) glow(c, x * T + r.dir * 8, r.y * T - 6, 10, '255, 245, 200', 0.6);
  }
  c.restore();
}

// ── 組成 CityScene 用的資料 ──
const PALMS: [number, number][] = [[20.4, 17.6], [34.2, 17.2], [21.2, 23.6], [34.6, 24.4], [44.5, 23], [0.9, 21.4]];
const LAMPS: [number, number][] = [[6, LQ.road.y1 + 0.9], [20, LQ.road.y1 + 0.9], [36, LQ.road.y1 + 0.9], [46, LQ.road.y1 + 0.9]];
const UMBRELLA_COLORS = ['#e23a2a', '#2a8a9a'];

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = XIAOLIUQIU_SEATS[i];
  if (!s) return;
  if (i >= 4 && i < 8) drawLounger(c, s.x, s.y);
  else if (i >= 8) drawCafeChair(c, s.x, s.y);
}

const props: CityProp[] = [
  { y: LQ.shopLine, draw: (c, d) => drawTemple(c, d) },
  { y: 12.35, draw: (c, d) => drawRiders(c, d, 12.35) },
  { y: 13.25, draw: (c, d) => drawRiders(c, d, 13.25) },
  { y: LQ.shopLine + 0.6, draw: (c, d) => drawCenser(c, d) },
  ...NORTH_SHOPS.map((s, i): CityProp => ({ y: LQ.shopLine, draw: (c) => blit(c, northShopSprite(i), s.x0 * T, LQ.shopLine * T) })),
  ...RENTAL_SCOOTERS.map(([x, y], i): CityProp => ({ y, draw: (c) => drawParkedScooter(c, x, y, SCOOTER_COLORS[i % SCOOTER_COLORS.length] ?? '#f2f2f2') })),
  ...PLAZA_SCOOTERS.map(([x, y], i): CityProp => ({ y, draw: (c) => drawParkedScooter(c, x, y, SCOOTER_COLORS[(i + 2) % SCOOTER_COLORS.length] ?? '#f2f2f2') })),
  { y: LQ.archY, draw: (c, d) => drawArch(c, 2.6, 10.6, LQ.archY, '白沙觀光港', '#2a7ab8', d.night, d.seconds) },
  { y: LQ.cave.line, draw: (c) => blit(c, caveSprite(), LQ.cave.x0 * T, (LQ.cave.line + 0.6) * T) },
  ...CARTS.map((s, i): CityProp => ({ y: LQ.cartY, draw: (c, d) => drawFoodCart(c, s.x, LQ.cartY, s.name, s.awning, s.food, d.seconds + i * 0.4, 31 + i * 9) })),
  { y: LQ.cafe.line, draw: (c) => blit(c, cafeSprite(), LQ.cafe.x0 * T, LQ.cafe.line * T) },
  { y: LQ.cafe.line + 0.3, draw: (c, d) => drawStringLights(c, LQ.cafe.x0 + 0.4, LQ.cafe.x1 - 0.4, LQ.cafe.line + 0.1, d.night, 5) },
  ...CAFE_TABLES.map((x): CityProp => ({ y: CAFE_TABLE_Y, draw: (c) => drawCafeTable(c, x, CAFE_TABLE_Y) })),
  ...CAFE_TABLES.map((x): CityProp => ({ y: CAFE_TABLE_Y + 0.02, draw: (c) => drawCafeParasol(c, x) })),
  { y: LQ.cliff.line, draw: (c) => blit(c, cliffSprite(), LQ.cliff.x0 * T, (LQ.cliff.line + 0.8) * T) },
  { y: LQ.terminal.line, draw: (c) => blit(c, terminalSprite(), LQ.terminal.x0 * T, LQ.terminal.line * T) },
  ...BOLLARDS.map((x): CityProp => ({ y: LQ.quay.y1 - 0.15, draw: (c) => drawBollard(c, x) })),
  { y: LQ.quay.y1 - 1.6, draw: (c, d) => drawPierSign(c, d) },
  ...QUAY_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  { y: LQ.ferry.water, draw: (c, d) => drawFerry(c, d) },
  { y: LQ.vase.y, draw: (c, d) => drawVaseRock(c, d) },
  ...UMBRELLAS.map((x, i): CityProp => ({ y: LOUNGER_Y + 0.02, draw: (c) => drawUmbrella(c, x, UMBRELLA_COLORS[i] ?? '#e23a2a') })),
  { y: RENTAL.y, draw: (c, d) => drawRentalStall(c, d) },
  { y: LQ.shore - 0.6, draw: (c) => drawTurtleSign(c) },
  ...WALK_BENCHES.map((x): CityProp => ({ y: WALK_BENCH_Y - 0.01, draw: (c) => drawBench(c, x, WALK_BENCH_Y, 2.6) })),
  // 水底的東西畫在泳客之前、水面在之後
  { y: LQ.shore + 0.02, draw: (c, d) => drawUnderwater(c, d) },
  { y: LQ.shore + 0.04, draw: (c, d) => drawSurface(c, d) },
  { y: LQ.reef.y1 + 0.2, draw: (c, d) => drawBuoys(c, d) },
  { y: 39, draw: (c, d) => drawOffshore(c, d) },
  ...PALMS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPalm(c, x, y, d.seconds, 40) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 水裡不能走（淺水礁岩區例外，可以下去浮潛）
function blocked(x: number, y: number): boolean {
  return isWater(x, y) && !inReef(x, y);
}
const solid: Rect[] = [
  // 北邊的店、碧雲寺、台地
  r(0, 0, LQ.W, LQ.shopLine - 0.1),
  r(LQ.temple.x0 + 6, LQ.shopLine, LQ.temple.x0 + 7, LQ.shopLine + 0.6),
  ...RENTAL_SCOOTERS.map(([x, y]) => r(x - 0.3, y - 0.4, x + 0.3, y)),
  r(1, 20.2, 9, 20.8),
  r(2.6, LQ.archY - 0.3, 2.9, LQ.archY),
  r(10.3, LQ.archY - 0.3, 10.6, LQ.archY),
  // 烏鬼洞的岩、咖啡店、美人洞的崖
  r(LQ.cave.x0, LQ.walkY1 + 0.2, LQ.cave.x1, LQ.cave.line - 0.2),
  r(LQ.cafe.x0, LQ.walkY1 + 0.2, LQ.cafe.x1, LQ.cafe.line - 0.2),
  r(LQ.cliff.x0, LQ.walkY1 + 0.2, LQ.W, LQ.cliff.line - 0.2),
  ...CARTS.map((s) => r(s.x - 1.25, LQ.cartY - 0.8, s.x + 1.25, LQ.cartY - 0.05)),
  ...CAFE_TABLES.map((x) => r(x - 1.1, CAFE_TABLE_Y - 0.4, x + 1.1, CAFE_TABLE_Y)),
  // 港口：渡輪站、繫船柱、牌子
  r(LQ.terminal.x0, LQ.quay.y0 + 0.2, LQ.terminal.x1, LQ.terminal.line - 0.15),
  ...BOLLARDS.map((x) => r(x - 0.2, LQ.quay.y1 - 0.5, x + 0.25, LQ.quay.y1)),
  r(PIER.x + 1.5, LQ.quay.y1 - 1.9, PIER.x + 1.8, LQ.quay.y1 - 1.6),
  ...QUAY_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  // 沙灘：遮陽傘、浮潛小攤、長椅
  ...UMBRELLAS.map((x) => r(x - 0.1, LOUNGER_Y - 0.2, x + 0.2, LOUNGER_Y + 0.05)),
  r(RENTAL.x - 2.1, RENTAL.y - 1.1, RENTAL.x + 2.1, RENTAL.y - 0.1),
  ...WALK_BENCHES.map((x) => r(x - 1.3, WALK_BENCH_Y - 0.75, x + 1.3, WALK_BENCH_Y - 0.45)),
  ...PALMS.map(([x, y]) => r(x - 0.2, y - 0.3, x + 0.2, y + 0.1)),
  ...LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

const lights: CityDef['lights'] = [
  ...LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 34 })),
  ...QUAY_LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 40, color: 'rgba(255, 230, 170, 0.55)' })),
  ...TEMPLE_LANTERNS.map(([x, y]) => ({ x, y: y + 4, r: 22, color: 'rgba(255, 110, 60, 0.6)' })),
  { x: ((LQ.temple.x0 + LQ.temple.x1) / 2) * T, y: LQ.shopLine * T - 30, r: 70, color: 'rgba(255, 170, 90, 0.4)' },
  ...NORTH_SHOPS.map((s) => ({ x: ((s.x0 + s.x1) / 2) * T, y: LQ.shopLine * T - 12, r: 46, color: 'rgba(255, 210, 140, 0.5)' })),
  ...CARTS.map((s) => ({ x: s.x * T, y: LQ.cartY * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.55)' })),
  { x: ((LQ.cafe.x0 + LQ.cafe.x1) / 2) * T, y: LQ.cafe.line * T - 12, r: 80, color: 'rgba(255, 200, 130, 0.5)' },
  { x: ((LQ.terminal.x0 + LQ.terminal.x1) / 2) * T, y: LQ.terminal.line * T - 20, r: 60, color: 'rgba(220, 240, 255, 0.45)' },
  { x: LQ.ferry.x0 * T + 80, y: LQ.ferry.water * T - 24, r: 60, color: 'rgba(255, 233, 168, 0.4)' },
  { x: (PIER.x + 1.6) * T, y: (LQ.quay.y1 - 1.6) * T - 26, r: 26, color: 'rgba(200, 230, 255, 0.5)' },
  { x: RENTAL.x * T, y: RENTAL.y * T - 26, r: 34, color: 'rgba(255, 220, 160, 0.4)' },
  { x: 2.6 * T, y: LQ.archY * T - 46, r: 20, color: 'rgba(255, 230, 150, 0.5)' },
  { x: 10.6 * T, y: LQ.archY * T - 46, r: 20, color: 'rgba(255, 230, 150, 0.5)' },
  ...FISHING_BOATS.map(([x, y]) => ({ x: x * T + 6, y: y * T - 12, r: 26, color: 'rgba(255, 250, 210, 0.55)' })),
];

const stationX = (LQ.terminal.x0 + LQ.terminal.x1) / 2 + 0.6;

export const XIAOLIUQIU: CityDef = {
  id: 'xiaoliuqiu',
  line: 'hsr',
  W: LQ.W,
  H: LQ.H,
  title: { 'zh-TW': '小琉球 · 浮潛看海龜', 'en-US': 'Xiaoliuqiu · Snorkel with Turtles' },
  stop: { 'zh-TW': '小琉球（東港轉船）', 'en-US': 'Xiaoliuqiu (ferry via Donggang)' },
  emoji: '🐢',
  station: {
    x: stationX,
    y: LQ.terminal.line + 0.8,
    name: { 'zh-TW': '白沙觀光港（往東港）', 'en-US': 'Baisha Harbor (ferry to Donggang)' },
    arrive: { x: stationX + 2, y: LQ.terminal.line + 2 },
  },
  pier: { x: PIER.x, y: PIER.y, name: { 'zh-TW': '白沙港郵輪碼頭', 'en-US': 'Baisha Cruise Pier' } },
  background: '#1f72a8',
  soundscape: 'beach',
  paintGround: paintXiaoliuqiuGround,
  props,
  solid,
  blocked,
  swim: inReef,
  seats: XIAOLIUQIU_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: XIAOLIUQIU_SHOPS,
  view3d: [
    {
      id: 'xiaoliuqiu',
      emoji: '🐢',
      at: { x: 28, y: 23.4 },
      title: { 'zh-TW': '浮潛看海龜 · 立體實景', 'en-US': 'Snorkel with Turtles in 3D' },
      text: { 'zh-TW': '從中澳沙灘走進海裡，在珊瑚礁之間跟綠蠵龜一起游，再上美人洞棧道坐著看夕陽。', 'en-US': 'Wade in from Zhong’ao Beach, swim beside green turtles over the reef, then watch the sunset from the Beauty Cave boardwalk.' },
    },
  ],
  infos: [
    {
      at: r(LQ.ferry.x0, LQ.quay.y1 + 0.2, LQ.ferry.x1, LQ.ferry.water),
      title: { 'zh-TW': '小琉球：台灣唯一的珊瑚礁島', 'en-US': 'Xiaoliuqiu: Taiwan’s Only Coral Island' },
      text: {
        'zh-TW': '小琉球（琉球嶼）在屏東東港西南方約 14 公里的海上，面積不到 7 平方公里，整座島是隆起的珊瑚礁（咾咕石），是台灣唯一的珊瑚礁島。從東港搭交通船大約 25–30 分鐘到白沙觀光港，上岸後大家都租機車環島（一圈約 12 公里）。這張地圖把散在全島的景點集中在一起：花瓶岩真的在白沙港旁邊，但烏鬼洞、美人洞、碧雲寺、中澳沙灘其實分散在島的各處；中澳沙灘看夕陽也是真的有名。',
        'en-US': 'Xiaoliuqiu (Liuqiu Island) lies about 14 km southwest of Donggang, Pingtung. Under 7 km², it is entirely uplifted coral reef — Taiwan’s only coral island. Ferries from Donggang take 25–30 minutes to Baisha Harbor, and visitors rent scooters to circle the 12 km island. This map gathers spots that are really spread around the island: Vase Rock truly stands by Baisha Harbor, but Black Ghost Cave, Beauty Cave, Biyun Temple and Zhongao Beach (famous for sunsets) are elsewhere.',
      },
    },
    {
      at: r(LQ.vase.x - 1.6, LQ.vase.y - 4.6, LQ.vase.x + 1.6, LQ.vase.y + 0.4),
      title: { 'zh-TW': '花瓶岩', 'en-US': 'Vase Rock' },
      text: {
        'zh-TW': '小琉球的地標：一塊立在白沙港邊海裡的珊瑚礁岩，原本是岸邊的礁岩，地殼隆起後被海浪長年侵蝕，底部越磨越細、上面還寬寬的，頂上長滿植物，看起來像插著花的花瓶。退潮時可以走近一點看，附近的淺海也常有海龜出沒。',
        'en-US': 'The island’s icon: a coral rock standing in the sea beside Baisha Harbor. Once part of the shore, it was uplifted and then eroded by waves for ages, so its base is worn thin while the top stays wide and covered in plants — like a vase holding flowers. At low tide you can get closer, and turtles often swim in the shallows nearby.',
      },
    },
    {
      at: r(RENTAL.x - 2.4, RENTAL.y - 3, RENTAL.x + 2.4, RENTAL.y),
      title: { 'zh-TW': '浮潛看綠蠵龜', 'en-US': 'Snorkeling with Green Turtles' },
      text: {
        'zh-TW': '小琉球近岸常年住著上百隻綠蠵龜，牠們在淺水的礁岩區吃藻類，浮潛很容易就看得到，被叫做「海龜島」。綠蠵龜是保育類野生動物：要保持 3 公尺以上的距離，不能摸、不能追、不能餵食，也不要擋住牠浮上來換氣的路；擦防曬最好選對珊瑚友善的。走進沙灘外的淺水區就能浮潛看海龜！',
        'en-US': 'Hundreds of green sea turtles live year-round off Xiaoliuqiu, grazing on algae over the shallow reef — so easy to spot that it’s called “Turtle Island”. They are protected: keep at least 3 m away, never touch, chase or feed them, and don’t block their way up to breathe; reef-safe sunscreen helps too. Walk into the shallows off the beach to snorkel with them!',
      },
    },
    {
      at: r(LQ.boardwalk.x0, LQ.boardwalk.y1 + 0.2, LQ.W, LQ.rockShelfY1),
      title: { 'zh-TW': '潮間帶生態保育', 'en-US': 'Protecting the Intertidal Zone' },
      text: {
        'zh-TW': '小琉球的潮間帶（像杉福、漁埕尾、肚仔坪）退潮時露出一片礁岩和潮池，可以看到海參、海星、寄居蟹、陽燧足。因為遊客太多，現在採總量管制：一天限時限量，要跟著有證照的解說員、穿包鞋，只能看不能帶走任何生物。',
        'en-US': 'At low tide Xiaoliuqiu’s intertidal flats (such as Shanfu, Yuchengwei and Duzaiping) reveal reef and tide pools with sea cucumbers, starfish, hermit crabs and brittle stars. Because of crowds, visits are now capped by time slot and headcount: go with a licensed guide, wear closed shoes, look but never take anything.',
      },
    },
    {
      at: r(LQ.cave.x0, LQ.walkY1 + 0.2, LQ.cave.x1, LQ.cave.line),
      title: { 'zh-TW': '烏鬼洞', 'en-US': 'Black Ghost Cave' },
      text: {
        'zh-TW': '島西南邊一個珊瑚礁岩洞，洞裡又窄又深。傳說荷蘭時期有一群黑皮膚的「烏鬼」躲在洞裡，後來被登島的外國水手放火燻死。學者認為這個傳說可能跟 1636 年荷蘭人攻打島上原住民（拉美島事件），許多人躲進岩洞後罹難的悲劇有關。現在是有步道的景點。',
        'en-US': 'A narrow, deep coral cave in the island’s southwest. Legend says dark-skinned “black ghosts” hid here in the Dutch era until foreign sailors smoked them out with fire. Scholars think the tale may echo a real tragedy in 1636, when the Dutch attacked the island’s indigenous people and many died hiding in caves. Today a trail leads through it.',
      },
    },
    {
      at: r(LQ.cliff.x0, LQ.walkY1 + 0.2, LQ.W, LQ.cliff.line),
      title: { 'zh-TW': '美人洞與山豬溝', 'en-US': 'Beauty Cave & Wild Boar Gully' },
      text: {
        'zh-TW': '美人洞在島的西北海岸，隆起的珊瑚礁被海水侵蝕出一個個洞穴，傳說曾有一位美麗的女子漂流到這裡住在洞裡；崖上的步道可以看海和夕陽。山豬溝在島中間，是珊瑚礁裂開形成的山谷，榕樹的氣根垂滿岩壁，傳說有山豬精。兩處和烏鬼洞是同一套門票。',
        'en-US': 'Beauty Cave, on the northwest coast, is a series of sea caves carved into uplifted reef; legend says a beautiful woman was shipwrecked here and lived in the cave. The clifftop trail looks out to sea and the sunset. Wild Boar Gully, inland, is a reef fissure draped in banyan roots, said to hide a boar spirit. Both share one ticket with Black Ghost Cave.',
      },
    },
    {
      at: r(LQ.temple.x0, 4.6, LQ.temple.x1, LQ.shopLine),
      title: { 'zh-TW': '碧雲寺', 'en-US': 'Biyun Temple' },
      text: {
        'zh-TW': '小琉球島上地勢高處的廟，清朝嘉慶年間建廟，主祀觀音佛祖，相傳是漁民在海邊撿到觀音像後蓋的，是島民的信仰中心之一；廟前可以遠眺海景。燕尾脊、剪黏的龍和紅柱是台灣傳統廟宇的樣子。島上另一個有名的信仰是三隆宮，三年一次的「迎王祭」會辦燒王船。',
        'en-US': 'A hilltop temple founded in the Qing Jiaqing era, dedicated to Guanyin — legend says fishermen built it after finding a Guanyin statue on the shore. It is one of the islanders’ spiritual centers, with sea views from the forecourt; swallowtail ridges, mosaic dragons and red pillars mark traditional Taiwanese temple style. The island’s Sanlong Temple also holds the famous triennial King Boat festival.',
      },
    },
  ],
  labels: [
    { x: 30.6, y: 32.2, text: { 'zh-TW': '🐢 浮潛區（走進淺水看海龜）', 'en-US': '🐢 Snorkel zone (walk in to see turtles)' }, color: '#5eead4' },
    { x: 28, y: 24.4, text: { 'zh-TW': '🏖️ 中澳沙灘（躺椅）', 'en-US': '🏖️ Zhongao Beach loungers' }, color: '#fde68a' },
    { x: 40, y: 19.2, text: { 'zh-TW': '☕ 海邊咖啡（戶外座）', 'en-US': '☕ Seaside café terrace' }, color: '#fdba74' },
    { x: 50, y: 25.9, text: { 'zh-TW': '🪨 美人洞步道（看海長椅）', 'en-US': '🪨 Beauty Cave trail benches' }, color: '#bae6fd' },
  ],
  walkers: [
    { x0: 0.6, y0: 11, x1: 55.4, y1: 11, count: 4 },
    { x0: 0.6, y0: 14.4, x1: 55.4, y1: 14.4, count: 4 },
    { x0: 11.6, y0: 15.4, x1: 11.6, y1: 28.6, count: 2 },
    { x0: 1, y0: 28.4, x1: 17.6, y1: 28.4, count: 3 },
    { x0: 19.4, y0: 23, x1: 34.6, y1: 23, count: 2 },
    { x0: 19.6, y0: 29.6, x1: 42, y1: 29.6, count: 2 },
    { x0: 43.6, y0: 25.6, x1: 55.4, y1: 25.6, count: 2 },
    { x0: 44, y0: 29.6, x1: 55, y1: 29.6, count: 1 },
    // 浮潛的人（走在淺水區裡會畫成只露出頭的泳客）
    { x0: 21.4, y0: 33, x1: 39.4, y1: 33, count: 3 },
    { x0: 22.4, y0: 35.8, x1: 37.6, y1: 35.8, count: 2 },
    { x0: 26, y0: 31.2, x1: 26, y1: 37, count: 1 },
  ],
  traffic: [
    // 汽車少（觀光小巴、計程車），機車另外在 drawRiders 畫
    { y: 12.3, dir: 1, x0: 0, x1: LQ.W, count: 1 },
    { y: 13.2, dir: -1, x0: 0, x1: LQ.W, count: 1 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 走進沙灘外的淺水區就能浮潛看海龜 · 點美人洞步道的長椅、沙灘躺椅或咖啡店的戶外桌坐下專注 · 買麻花捲、旗魚黑輪、椰子 · 點地標看介紹 · 白沙觀光港搭船回東港，郵輪碼頭搭船去別的島',
    'en-US': 'WASD / arrows to move · walk into the shallows off the beach to snorkel with turtles · click a trail bench, beach lounger or café table to focus · grab dough twists, swordfish oden and coconuts · click landmarks for info · Baisha Harbor ferry back to Donggang, cruise pier to other islands',
  },
  hintTouch: {
    'zh-TW': '走進淺水區浮潛看海龜 · 點長椅、躺椅或咖啡桌坐下專注 · 走到攤子買東西 · 點地標看介紹 · 白沙港搭船',
    'en-US': 'Walk into the shallows to snorkel with turtles · tap a bench, lounger or café table to focus · visit the stalls · tap landmarks · Baisha Harbor ferry',
  },
};
