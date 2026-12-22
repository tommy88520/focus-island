// 基隆港的美術：
// - 遠景：天空、海平線上的基隆嶼（有小燈塔）、出海口偶爾經過的貨櫃輪；西邊虎仔山的「KEELUNG」白色大字（晚上換顏色、倒映在港裡）、
//   山坡上一層層的房子（屋頂有水塔）、山腳的貨櫃起重機；東邊中正公園的山和白色觀音大佛（兩旁金獅）。
// - 內港：水面的光、遊港船、拖船、引水船，白天老鷹在港口上空盤旋；東岸碼頭停著大郵輪（舷梯、纜繩、繫船柱）。
// - 港邊：木棧道和欄杆、海洋廣場的木頭階梯、陽明海洋文化藝術館（1915 年的洋樓）和咖啡座、東岸旅客中心、半山腰的主普壇、
//   基隆塔（橋式起重機造型的塔＋天空步道連到主普壇）。
// - 忠一路以南：台鐵基隆車站（白色波浪屋頂）、小吃攤、咖啡亭、騎樓老街屋。最後組成 CityScene 用的 KEELUNGPORT。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CAFE_Y, CARTS, KEELUNGPORT_SEATS, KEELUNGPORT_SHOPS, KP, SHIP_BENCH, WEST_BENCH, slopeEdge } from './keelungport';
import { px, seeded } from './pixelUtil';
import { eventNow } from 'src/pages/index/eventClock';
import { namelessBoat } from 'src/pages/index/secrets';
import { T, FONT_TC, SERIF_TC, text, cached, blit, road, tiles, zebra, drawFoodCart, drawLamp, drawStreetTree, townhouseSprite } from './cityArt';

const W = KP.W * T;
const H = KP.H * T;
const HILL = '#4c8648';
const HILL_DARK = '#3b7040';
const HILL_LIGHT = '#65a05a';
const CONCRETE = '#c4c1b8';
const WOOD = '#a8784a';
const WOOD_LIGHT = '#bf8d58';
const WOOD_DARK = '#8a5f38';

// 西邊虎仔山、東邊中正公園的稜線（y，格）：往港口出海口降到山腳
function westTop(x: number): number {
  const k = Math.min(1, Math.max(0, x / KP.westHill.x1));
  return 0.5 + Math.pow(k, 2.2) * (KP.hillFoot - 0.5) + Math.sin(x * 0.9) * 0.18 * (1 - k);
}
function eastTop(x: number): number {
  const k = Math.min(1, Math.max(0, (KP.W - x) / (KP.W - KP.eastHill.x0)));
  return 0.6 + Math.pow(k, 1.8) * (KP.hillFoot - 0.6) + Math.sin(x * 1.1) * 0.15 * (1 - k);
}

// ── 地面（畫一次）──
function cloud(c: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  const cx = x * T;
  const cy = y * T;
  c.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [dx, dy, r] of [[0, 0, 0.32], [0.22, -0.12, 0.26], [-0.22, 0.02, 0.24], [0.4, 0.04, 0.2], [-0.4, 0.06, 0.18]] as const) {
    c.beginPath();
    c.ellipse(cx + dx * w * T, cy + dy * T * 2, r * w * T, r * T * 2.2, 0, 0, Math.PI * 2);
    c.fill();
  }
}

function paintSkyAndSea(c: CanvasRenderingContext2D, rand: () => number): void {
  const sky = c.createLinearGradient(0, 0, 0, KP.horizon * T);
  sky.addColorStop(0, '#8db7d6');
  sky.addColorStop(1, '#dce9ef');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, KP.horizon * T);
  cloud(c, 25, 0.7, 5);
  cloud(c, 33, 1.5, 3.2);
  cloud(c, 9, 0.5, 4);
  const sea = c.createLinearGradient(0, KP.horizon * T, 0, KP.quay * T);
  sea.addColorStop(0, '#7fadc4');
  sea.addColorStop(0.22, '#4a86a2');
  sea.addColorStop(1, '#2a6480');
  c.fillStyle = sea;
  c.fillRect(0, KP.horizon * T, W, (KP.quay - KP.horizon) * T);
  px(c, 'rgba(255,255,255,0.45)', 0, KP.horizon * T, W, 1);
  // 水面的細紋（越近越長）
  for (let i = 0; i < 900; i += 1) {
    const y = KP.horizon * T + 2 + rand() * (KP.quay - KP.horizon) * T;
    const k = (y - KP.horizon * T) / ((KP.quay - KP.horizon) * T);
    px(c, rand() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(10,40,60,0.16)', Math.floor(rand() * W), Math.floor(y), Math.round(2 + k * 7), 1);
  }
  // 碼頭邊水比較暗（岸的影子）
  const sh = c.createLinearGradient(0, (KP.quay - 0.8) * T, 0, KP.quay * T);
  sh.addColorStop(0, 'rgba(10,30,45,0)');
  sh.addColorStop(1, 'rgba(10,30,45,0.35)');
  c.fillStyle = sh;
  c.fillRect(0, (KP.quay - 0.8) * T, W, 0.8 * T);
  // 海平線上的基隆嶼（尖尖的小島＋山頂白色小燈塔）
  const ix = 28.8 * T;
  const iy = KP.horizon * T + 1;
  c.fillStyle = '#5f7f70';
  c.beginPath();
  c.moveTo(ix - 30, iy);
  c.quadraticCurveTo(ix - 12, iy - 4, ix - 4, iy - 13);
  c.quadraticCurveTo(ix + 2, iy - 15, ix + 6, iy - 10);
  c.quadraticCurveTo(ix + 16, iy - 3, ix + 30, iy);
  c.closePath();
  c.fill();
  px(c, '#7a9a88', ix - 6, iy - 12, 6, 2);
  px(c, '#f4f4f0', ix - 1, iy - 18, 2, 5);
  px(c, '#c84a3a', ix - 1, iy - 19, 2, 1);
  px(c, 'rgba(255,255,255,0.35)', ix - 28, iy, 56, 1);
}

function paintHills(c: CanvasRenderingContext2D, rand: () => number): void {
  const foot = KP.hillFoot * T;
  // 西邊虎仔山（整塊多邊形，避免一欄一欄填色的接縫）
  c.fillStyle = HILL;
  c.beginPath();
  c.moveTo(0, foot);
  for (let x = 0; x <= KP.westHill.x1 * T; x += 2) c.lineTo(x, westTop(x / T) * T);
  c.lineTo(KP.westHill.x1 * T, foot);
  c.closePath();
  c.fill();
  // 東邊中正公園的山：遠景一塊，再沿著地圖東邊一路往南到忠一路
  c.beginPath();
  c.moveTo(KP.eastHill.x0 * T, foot);
  for (let x = KP.eastHill.x0 * T; x <= W; x += 2) c.lineTo(x, eastTop(x / T) * T);
  c.lineTo(W, KP.slopeY1 * T);
  for (let y = KP.slopeY1 * T; y >= foot; y -= 2) c.lineTo(slopeEdge(y / T) * T, y);
  c.closePath();
  c.fill();
  // 稜線亮一點
  c.strokeStyle = HILL_LIGHT;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x <= KP.westHill.x1 * T; x += 2) c.lineTo(x, westTop(x / T) * T + 0.5);
  c.stroke();
  c.beginPath();
  for (let x = KP.eastHill.x0 * T; x <= W; x += 2) c.lineTo(x, eastTop(x / T) * T + 0.5);
  c.stroke();
  // 樹叢的顆粒
  const inHill = (x: number, y: number) => (x < KP.westHill.x1 && y > westTop(x) + 0.1 && y < KP.hillFoot) || (x > KP.eastHill.x0 && y > eastTop(x) + 0.1 && y < KP.hillFoot) || (y >= KP.hillFoot && y < KP.slopeY1 - 0.5 && x > slopeEdge(y) + 0.1);
  for (let i = 0; i < 2600; i += 1) {
    const x = rand() * KP.W;
    const y = rand() * KP.slopeY1;
    if (!inHill(x, y)) continue;
    const r = rand();
    c.fillStyle = r < 0.4 ? HILL_DARK : r < 0.75 ? '#578f4e' : HILL_LIGHT;
    c.beginPath();
    c.arc(x * T, y * T, 1.5 + rand() * 2, 0, Math.PI * 2);
    c.fill();
  }
  // 山腳碰到水的地方：一條石砌的護岸
  for (let x = 0; x < KP.westHill.x1 * T; x += 1) px(c, '#8f8b80', x, foot - 2, 1, 2);
  for (let x = KP.eastHill.x0 * T; x < slopeEdge(KP.hillFoot) * T; x += 1) px(c, '#8f8b80', x, foot - 2, 1, 2);
  for (let y = foot; y < KP.slopeY1 * T; y += 1) {
    const x0 = Math.round(slopeEdge(y / T) * T);
    px(c, y < KP.quay * T ? '#8f8b80' : '#9d998e', x0 - 2, y, 3, 1);
  }
  // 山坡最下面的擋土牆（接人行道）
  const wy = Math.round((KP.slopeY1 - 0.55) * T);
  const wx = Math.round(slopeEdge(KP.slopeY1 - 0.5) * T) - 2;
  px(c, '#9d998e', wx, wy, W - wx, Math.round(0.55 * T));
  for (let x = wx; x < W; x += 10) px(c, '#8a867b', x, wy, 1, Math.round(0.55 * T));
  px(c, '#b5b1a6', wx, wy, W - wx, 1);
  // 上主普壇的石階步道（之字形）
  c.strokeStyle = '#b8b2a4';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(51.2 * T, (KP.slopeY1 - 0.6) * T);
  c.lineTo(54.6 * T, 25 * T);
  c.lineTo(52 * T, 24.1 * T);
  c.stroke();
  c.strokeStyle = '#9a9486';
  c.lineWidth = 1;
  for (let k = 0; k < 16; k += 1) {
    const t = k / 16;
    const x = 51.2 + (54.6 - 51.2) * t;
    const y = KP.slopeY1 - 0.6 + (25 - (KP.slopeY1 - 0.6)) * t;
    px(c, '#9a9486', Math.round(x * T) - 2, Math.round(y * T), 4, 1);
  }
}

// 西岸山腳的貨櫃堆
function paintContainers(c: CanvasRenderingContext2D, rand: () => number): void {
  const cols = ['#c0392b', '#1f5fa8', '#2a7a46', '#d97a1a', '#8a3aa8', '#e8c33a', '#5a6a7a'];
  const by = KP.hillFoot * T - 2;
  for (let x = 14.2 * T; x < 20.6 * T; x += 9) {
    const stack = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < stack; k += 1) {
      const col = cols[Math.floor(rand() * cols.length)] ?? '#c0392b';
      px(c, col, Math.round(x), by - (k + 1) * 4, 8, 4);
      px(c, 'rgba(0,0,0,0.2)', Math.round(x), by - (k + 1) * 4 + 3, 8, 1);
    }
  }
}

function paintShore(c: CanvasRenderingContext2D, rand: () => number): void {
  const q = KP.quay * T;
  // 港邊陸地（水泥）
  px(c, CONCRETE, 0, q, W, H - q);
  for (let i = 0; i < 1400; i += 1) px(c, rand() < 0.5 ? '#bab7ae' : '#cdcac2', Math.floor(rand() * W), Math.floor(q + rand() * (H - q)), 2, 1);
  // 碼頭邊緣：白色的邊、黃色的安全線
  px(c, '#e4e2da', 0, q, W, 2);
  px(c, '#7a776e', 0, q + 2, W, 1);
  // 木棧道（西半）
  const bw = KP.boardwalk;
  px(c, WOOD, 0, q + 3, bw.x1 * T, (bw.y1 - KP.quay) * T - 3);
  for (let y = q + 3; y < bw.y1 * T; y += 4) px(c, WOOD_DARK, 0, y, bw.x1 * T, 1);
  for (let y = q + 3, row = 0; y < bw.y1 * T; y += 4, row += 1) {
    for (let x = (row % 2) * 13; x < bw.x1 * T; x += 26) px(c, WOOD_DARK, x, y, 1, 4);
  }
  // 郵輪碼頭（東半）：黃色安全線、繫船柱之間的白線
  px(c, '#e8c33a', bw.x1 * T, q + 5, (slopeEdge(KP.quay) - bw.x1) * T, 2);
  // 海洋廣場的階梯：三階，越往北越低（顏色越深），每一階北邊一條落差的影子
  const st = KP.steps;
  const tiers = 3;
  for (let k = 0; k < tiers; k += 1) {
    const y0 = Math.round((st.y0 + ((st.y1 - st.y0) / tiers) * k) * T);
    const y1 = Math.round((st.y0 + ((st.y1 - st.y0) / tiers) * (k + 1)) * T);
    const base = ['#9a6c40', '#a8784a', '#b6875a'][k] ?? WOOD;
    px(c, base, st.x0 * T, y0, (st.x1 - st.x0) * T, y1 - y0);
    for (let y = y0 + 3; y < y1; y += 4) px(c, 'rgba(0,0,0,0.12)', st.x0 * T, y, (st.x1 - st.x0) * T, 1);
    px(c, 'rgba(255,240,210,0.35)', st.x0 * T, y0 + 1, (st.x1 - st.x0) * T, 1);
    px(c, 'rgba(40,20,0,0.35)', st.x0 * T, y0, (st.x1 - st.x0) * T, 1);
  }
  // 階梯兩側的石牆
  px(c, '#9d998e', st.x0 * T - 4, st.y0 * T, 4, (st.y1 - st.y0) * T);
  px(c, '#9d998e', st.x1 * T, st.y0 * T, 4, (st.y1 - st.y0) * T);
  // 廣場：淺色石板，一條條海浪紋
  tiles(c, { x0: 7.3, y0: st.y1, x1: 30, y1: KP.plazaY1 }, '#d6d0c4', '#c8c2b5', 16);
  tiles(c, { x0: 7.3, y0: bw.y1, x1: st.x0 - 0.25, y1: st.y1 }, '#d6d0c4', '#c8c2b5', 16);
  for (let x = 7.3 * T; x < 30 * T; x += 2) {
    const y = (st.y1 + 1) * T + Math.sin(x * 0.06) * 3;
    px(c, '#5a8ab0', Math.round(x), Math.round(y), 2, 2);
  }
  // 北邊的人行道、忠一路、南邊的人行道
  tiles(c, { x0: 0, y0: KP.walkN, x1: KP.W, y1: KP.road.y0 }, '#cfc8ba', '#bdb6a8', 8);
  road(c, { x0: 0, y0: KP.road.y0, x1: KP.W, y1: KP.road.y1 }, rand);
  px(c, '#e8e8e0', 0, KP.road.y0 * T + 1, W, 1);
  px(c, '#e8e8e0', 0, KP.road.y1 * T - 2, W, 1);
  const mid = ((KP.road.y0 + KP.road.y1) / 2) * T;
  px(c, '#e8c33a', 0, Math.round(mid) - 1, W, 1);
  px(c, '#e8c33a', 0, Math.round(mid) + 1, W, 1);
  zebra(c, 27.2, KP.road.y0 + 0.15, 29.6, KP.road.y1 - 0.15, true);
  tiles(c, { x0: 0, y0: KP.road.y1, x1: KP.W, y1: KP.walkS }, '#cfc8ba', '#bdb6a8', 8);
  // 南邊：車站前廣場（淺色）、小吃廣場（紅磚色地磚）
  tiles(c, { x0: 0, y0: KP.walkS, x1: 20, y1: KP.H }, '#ddd8cc', '#cfc9bb', 16);
  tiles(c, { x0: 20, y0: KP.walkS, x1: KP.W, y1: KP.H }, '#c9a48a', '#b89276', 8);
}

export function paintKeelungPortGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(681);
  paintSkyAndSea(c, rand);
  paintHills(c, rand);
  paintContainers(c, rand);
  paintShore(c, rand);
}

// ── 遠景（會畫在山上面的）──
// 「KEELUNG」大字：5×7 的點陣字，每格 4px
const GLYPHS: Record<string, string[]> = {
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
};
const SIGN_WORD = 'KEELUNG';
const CELL = 4;
const SIGN_X0 = 2.6 * T;
const SIGN_Y0 = 3.3 * T;
const LETTER_W = 5 * CELL;
const LETTER_GAP = 5;
const letterX = (i: number) => SIGN_X0 + i * (LETTER_W + LETTER_GAP);
// 晚上每個字的顏色（跟著時間慢慢換色）
const letterHue = (i: number, seconds: number) => (seconds * 18 + i * 24) % 360;
const signLights = Array.from(SIGN_WORD, (_, i) => ({ x: letterX(i) + LETTER_W / 2, y: SIGN_Y0 + 14, r: 30, color: 'rgba(255,255,255,0)' }));

function drawKeelungSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  Array.from(SIGN_WORD).forEach((ch, i) => {
    const rows = GLYPHS[ch] ?? [];
    const x0 = Math.round(letterX(i));
    const y0 = Math.round(SIGN_Y0);
    // 支架
    px(c, '#6a6e72', x0 + 4, y0 + 7 * CELL, 1, 4);
    px(c, '#6a6e72', x0 + LETTER_W - 5, y0 + 7 * CELL, 1, 4);
    const hue = letterHue(i, d.seconds);
    const fill = d.night ? `hsl(${hue}, 95%, 72%)` : '#f6f6f2';
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx += 1) {
        if (row[rx] !== '1') continue;
        px(c, 'rgba(20,40,20,0.45)', x0 + rx * CELL + 1, y0 + ry * CELL + 1, CELL, CELL);
      }
    });
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx += 1) {
        if (row[rx] !== '1') continue;
        // 多蓋 0.6px，格子之間才不會有接縫
        c.fillStyle = fill;
        c.fillRect(x0 + rx * CELL, y0 + ry * CELL, CELL + 0.6, CELL + 0.6);
      }
    });
    const l = signLights[i];
    if (l) l.color = d.night ? `hsla(${hue}, 95%, 65%, 0.55)` : 'rgba(255,255,255,0)';
  });
}

// 虎仔山坡上一層層的房子（平屋頂、頂樓水塔）
function hillHousesSprite(night: boolean): HTMLCanvasElement {
  const w = 14 * T;
  const h = 22;
  return cached(night ? 'kp-hill-n' : 'kp-hill-d', w, h, (c) => {
    const rand = seeded(97);
    const walls = ['#e8dcc4', '#d6dde6', '#f0d2c0', '#e3e0d4', '#cfd8c8', '#f2e6b8', '#d8d0e4'];
    for (const [rowBottom, x0, tall] of [[h - 9, 4, 4], [h, 0, 5]] as const) {
      for (let x = x0; x < w - 4; ) {
        const bw = 10 + Math.floor(rand() * 9);
        const bh = 7 + Math.floor(rand() * tall);
        const wall = walls[Math.floor(rand() * walls.length)] ?? '#e8dcc4';
        px(c, wall, x, rowBottom - bh, bw, bh);
        px(c, 'rgba(0,0,0,0.15)', x + bw - 2, rowBottom - bh, 2, bh);
        px(c, 'rgba(255,255,255,0.4)', x, rowBottom - bh, bw, 1);
        for (let wy = rowBottom - bh + 3; wy < rowBottom - 2; wy += 5) {
          for (let wx = x + 2; wx < x + bw - 3; wx += 4) {
            const lit = night && rand() < 0.55;
            px(c, lit ? '#ffe9a8' : '#5a6a7a', wx, wy, 2, 2);
          }
        }
        if (rand() < 0.5 && rowBottom - bh - 3 >= 0) {
          px(c, '#9aa3b2', x + 2, rowBottom - bh - 3, 4, 3);
          px(c, '#c9ced6', x + 2, rowBottom - bh - 3, 4, 1);
        }
        x += bw + 1 + Math.floor(rand() * 3);
      }
    }
  });
}

// 西岸的貨櫃起重機（遠景，紅白相間）
function drawCrane(c: CanvasRenderingContext2D, x: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(KP.hillFoot * T) - 2;
  const red = '#c8462e';
  const white = '#ece8de';
  // 兩支腳、上面的機房、往海那邊伸出去的吊臂
  for (const lx of [cx - 8, cx + 6]) {
    for (let y = by - 40; y < by; y += 4) px(c, (y / 4) % 2 === 0 ? red : white, lx, y, 2, 4);
  }
  px(c, red, cx - 9, by - 22, 18, 2);
  px(c, red, cx - 9, by - 42, 18, 3);
  px(c, '#d8d4ca', cx - 6, by - 48, 10, 6);
  px(c, '#3a4a5a', cx - 4, by - 46, 3, 2);
  // 吊臂（固定角度）＋拉索
  px(c, red, cx - 14, by - 41, 38, 2);
  c.strokeStyle = 'rgba(80,80,80,0.8)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx, by - 54);
  c.lineTo(cx + 24, by - 41);
  c.moveTo(cx, by - 54);
  c.lineTo(cx - 14, by - 41);
  c.stroke();
  px(c, red, cx - 1, by - 56, 2, 14);
  // 吊具慢慢上下
  const hook = 10 + Math.round((Math.sin(d.seconds * 0.25 + x) + 1) * 8);
  px(c, '#5a5d66', cx + 16, by - 39, 1, hook);
  px(c, '#e8c33a', cx + 13, by - 39 + hook, 7, 2);
  if (d.night) px(c, '#ff4a3a', cx - 1, by - 57, 2, 2);
}

// 中正公園的白色觀音像（站在蓮花座上，前面兩隻金獅）
const STATUE = { x: 44.6, y: 5.1 };
function statueSprite(): HTMLCanvasElement {
  const w = 44;
  const h = 70;
  return cached('kp-statue', w, h, (c) => {
    const cx = w / 2;
    const by = h;
    const white = '#f4f2ec';
    const shade = '#d8d3c6';
    // 台座、蓮花座
    px(c, '#c9c3b4', cx - 14, by - 6, 28, 6);
    px(c, '#ddd8cb', cx - 14, by - 6, 28, 1);
    for (let k = -3; k <= 3; k += 1) {
      px(c, white, cx + k * 4 - 2, by - 10, 4, 4);
      px(c, '#efd6d2', cx + k * 4 - 1, by - 10, 2, 1);
    }
    // 長袍：下擺寬、往上收
    for (let y = 0; y < 40; y += 1) {
      const half = Math.round(8 - y * 0.08);
      px(c, white, cx - half, by - 11 - y, half * 2, 1);
      px(c, shade, cx + half - 3, by - 11 - y, 3, 1);
    }
    // 衣褶、袖子、手捧淨瓶
    for (const dx of [-4, 0, 4]) px(c, shade, cx + dx, by - 30, 1, 18);
    px(c, white, cx - 10, by - 40, 4, 12);
    px(c, white, cx + 6, by - 40, 4, 12);
    px(c, shade, cx + 8, by - 40, 2, 12);
    px(c, '#e6e1d4', cx - 4, by - 38, 8, 4);
    px(c, '#d8c9a0', cx - 1, by - 41, 3, 4);
    // 頭：白色頭巾、臉
    px(c, white, cx - 5, by - 57, 10, 11);
    px(c, white, cx - 3, by - 60, 6, 3);
    px(c, '#efe2cc', cx - 3, by - 54, 6, 6);
    px(c, '#b8a890', cx - 2, by - 52, 1, 1);
    px(c, '#b8a890', cx + 1, by - 52, 1, 1);
    px(c, shade, cx + 3, by - 57, 2, 11);
    // 兩旁的金獅
    for (const lx of [cx - 20, cx + 13]) {
      px(c, '#c9a040', lx, by - 7, 7, 7);
      px(c, '#e8c060', lx + 1, by - 10, 5, 4);
      px(c, '#a88030', lx, by - 1, 7, 1);
    }
  });
}

// 主普壇（半山腰）：石台、紅牆、兩層黃色琉璃瓦屋頂、匾額
function altarSprite(): HTMLCanvasElement {
  const a = KP.altar;
  const w = Math.round((a.x1 - a.x0) * T);
  const h = 60;
  return cached('kp-altar', w, h, (c) => {
    const roof = (y: number, inset: number, th: number) => {
      c.fillStyle = '#e0a030';
      c.beginPath();
      c.moveTo(inset - 6, y + th);
      c.quadraticCurveTo(inset, y + th - 2, inset + 6, y);
      c.lineTo(w - inset - 6, y);
      c.quadraticCurveTo(w - inset, y + th - 2, w - inset + 6, y + th);
      c.closePath();
      c.fill();
      px(c, '#c08020', inset - 2, y + th - 1, w - inset * 2 + 4, 1);
      for (let x = inset + 6; x < w - inset - 6; x += 3) px(c, '#c88a26', x, y + 1, 1, th - 2);
      px(c, '#b83a2a', inset + 4, y - 2, w - inset * 2 - 8, 2);
    };
    // 石台＋白欄杆
    px(c, '#b8b2a4', 2, h - 8, w - 4, 8);
    px(c, '#d4cfc2', 2, h - 8, w - 4, 1);
    for (let x = 4; x < w - 4; x += 4) px(c, '#f2f0ea', x, h - 12, 1, 4);
    px(c, '#f2f0ea', 3, h - 12, w - 6, 1);
    // 一樓：紅柱、金色門
    px(c, '#b83a2a', 10, h - 30, w - 20, 18);
    for (let x = 12; x < w - 12; x += 10) px(c, '#8a2a1e', x, h - 30, 2, 18);
    px(c, '#e8c060', w / 2 - 8, h - 26, 16, 14);
    px(c, '#c9a040', w / 2, h - 26, 1, 14);
    roof(h - 40, 6, 10);
    // 二樓
    px(c, '#b83a2a', 22, h - 50, w - 44, 10);
    px(c, '#1a1a1a', w / 2 - 12, h - 49, 24, 8);
    text(c, '主普壇', w / 2, h - 45, '#f6c945', `900 6px ${SERIF_TC}`);
    roof(h - 60, 16, 10);
    // 屋脊上的寶珠
    px(c, '#e8c060', w / 2 - 2, h - 63, 4, 3);
  });
}

// ── 內港的水面、船 ──
function drawWater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, KP.hillFoot * T, slopeEdge(10) * T - 2, (KP.quay - KP.hillFoot) * T);
  c.clip();
  // 閃閃的波光
  for (let i = 0; i < 70; i += 1) {
    const y = KP.hillFoot + 0.3 + ((i * 0.613) % (KP.quay - KP.hillFoot - 0.6));
    const x = ((i * 7.31 + d.seconds * (0.12 + (i % 4) * 0.04)) % (KP.W + 4)) - 2;
    const a = 0.18 + 0.18 * Math.sin(d.seconds * 1.6 + i * 1.7);
    if (a > 0.05) px(c, d.night ? `rgba(180,200,255,${a * 0.6})` : `rgba(255,255,255,${a})`, Math.round(x * T), Math.round(y * T), 4 + (i % 3) * 3, 1);
  }
  if (d.night) {
    // KEELUNG 字倒映在港裡（彩色、晃動）
    Array.from(SIGN_WORD).forEach((_, i) => {
      const hue = letterHue(i, d.seconds);
      const cx = letterX(i) + LETTER_W / 2;
      for (let k = 0; k < 9; k += 1) {
        const y = KP.hillFoot * T + 3 + k * 4;
        const wob = Math.sin(d.seconds * 2 + k * 1.3 + i) * 3;
        c.fillStyle = `hsla(${hue}, 95%, 70%, ${0.5 - k * 0.05})`;
        c.fillRect(Math.round(cx - 6 + wob), y, 12 - (k % 3) * 2, 2);
      }
    });
    // 對岸山上房子的燈、郵輪的燈倒影
    for (let i = 0; i < 18; i += 1) {
      const x = 0.5 + i * 1.1;
      const y = KP.hillFoot + 0.3 + (i % 3) * 0.3;
      px(c, `rgba(255,220,140,${0.25 + 0.15 * Math.sin(d.seconds * 2 + i)})`, Math.round(x * T + Math.sin(d.seconds + i) * 2), Math.round(y * T), 3, 1);
    }
  }
  c.restore();
}

// 船的小工具：側面的船身（dir 1 船頭朝東）
function hull(c: CanvasRenderingContext2D, x: number, by: number, len: number, hgt: number, dir: number, color: string, stripe?: string): void {
  c.fillStyle = color;
  c.beginPath();
  if (dir > 0) {
    c.moveTo(x - len / 2, by - hgt);
    c.lineTo(x + len / 2 + 3, by - hgt - 1);
    c.lineTo(x + len / 2 - 3, by);
    c.lineTo(x - len / 2 + 2, by);
  } else {
    c.moveTo(x + len / 2, by - hgt);
    c.lineTo(x - len / 2 - 3, by - hgt - 1);
    c.lineTo(x - len / 2 + 3, by);
    c.lineTo(x + len / 2 - 2, by);
  }
  c.closePath();
  c.fill();
  if (stripe) px(c, stripe, Math.round(x - len / 2 + 2), by - 3, Math.round(len - 4), 2);
}
function wake(c: CanvasRenderingContext2D, x: number, by: number, len: number, dir: number, seconds: number): void {
  for (let k = 0; k < 5; k += 1) {
    const tx = x - dir * (len / 2 + 4 + k * 6);
    px(c, `rgba(255,255,255,${0.5 - k * 0.09})`, Math.round(tx - 3), by - 1 + (k % 2), 6, 1);
  }
  px(c, 'rgba(255,255,255,0.6)', Math.round(x + dir * (len / 2 - 2) - 2), by - 1, 5 + Math.round(Math.sin(seconds * 6) * 1), 1);
}
// 來回開：回傳位置（0..1）和方向
function pingPong(seconds: number, period: number, phase: number): { k: number; dir: 1 | -1 } {
  const t = ((seconds / period + phase) % 1 + 1) % 1;
  return t < 0.5 ? { k: t * 2, dir: 1 } : { k: 2 - t * 2, dir: -1 };
}
const boatLights = [
  { x: 0, y: 0, r: 30, color: 'rgba(255,233,168,0.5)' },
  { x: 0, y: 0, r: 22, color: 'rgba(255,233,168,0.45)' },
  { x: 0, y: 0, r: 18, color: 'rgba(255,233,168,0.45)' },
];
function clipHarbor(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.rect(0, 0, slopeEdge(10) * T - 2, KP.quay * T);
  c.clip();
}

// 遊港船：白色雙層、藍色腰線，在港的西半邊來回
function drawTourBoat(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = pingPong(d.seconds, 150, 0.2);
  const x = (2.5 + p.k * 22) * T;
  const by = Math.round(14.6 * T + Math.sin(d.seconds * 1.2) * 0.8);
  const len = 46;
  c.save();
  clipHarbor(c);
  wake(c, x, by, len, p.dir, d.seconds);
  hull(c, x, by, len, 9, p.dir, '#f4f6f8', '#1f6fb8');
  px(c, 'rgba(0,0,0,0.2)', Math.round(x - len / 2), by, len, 2);
  // 一樓船艙、二樓露天座（欄杆、遮陽棚）
  px(c, '#e8ecf0', Math.round(x - 16), by - 17, 30, 8);
  for (let wx = x - 14; wx < x + 12; wx += 5) px(c, d.night ? '#ffe9a8' : '#3a6a9a', Math.round(wx), by - 15, 3, 3);
  px(c, '#1f6fb8', Math.round(x - 14), by - 25, 24, 2);
  px(c, '#f4f6f8', Math.round(x - 12), by - 23, 1, 6);
  px(c, '#f4f6f8', Math.round(x + 8), by - 23, 1, 6);
  px(c, '#f4f6f8', Math.round(x - 14), by - 19, 26, 1);
  // 船上的遊客
  for (const dx of [-8, -2, 4]) {
    px(c, '#3a2a20', Math.round(x + dx), by - 22, 2, 2);
    px(c, ['#e25a4a', '#3b82f6', '#f6c945'][(dx + 8) % 3] ?? '#e25a4a', Math.round(x + dx), by - 20, 2, 2);
  }
  c.restore();
  const l = boatLights[0];
  if (l) Object.assign(l, { x, y: by - 14 });
}
// 拖船：紅色船身、黑色駕駛艙，在港中間慢慢橫越
function drawTug(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const span = KP.W + 10;
  const x = (((d.seconds * 0.35) % span) - 5) * T;
  const by = Math.round(10.8 * T + Math.sin(d.seconds * 1.5 + 2) * 0.6);
  const len = 30;
  c.save();
  clipHarbor(c);
  wake(c, x, by, len, 1, d.seconds);
  hull(c, x, by, len, 8, 1, '#b8342a', '#1a1a1a');
  px(c, '#2a2a30', Math.round(x - len / 2 + 1), by - 9, len - 2, 2);
  px(c, '#f4f4f0', Math.round(x - 4), by - 17, 12, 8);
  px(c, d.night ? '#ffe9a8' : '#2a3a4a', Math.round(x - 2), by - 15, 8, 2);
  px(c, '#1a1a1a', Math.round(x - 2), by - 23, 4, 6);
  px(c, '#e8c33a', Math.round(x - 2), by - 21, 4, 1);
  c.restore();
  const l = boatLights[1];
  if (l) Object.assign(l, { x: x + 2, y: by - 14 });
}
// 引水船：小小的橘色快艇，船身寫 PILOT
function drawPilot(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const span = KP.W + 12;
  const x = (KP.W + 6 - ((d.seconds * 0.6 + 20) % span)) * T;
  const by = Math.round(8.5 * T);
  const len = 22;
  c.save();
  clipHarbor(c);
  wake(c, x, by, len, -1, d.seconds);
  hull(c, x, by, len, 6, -1, '#e8782a');
  px(c, '#1a1a1a', Math.round(x - len / 2 + 2), by - 2, len - 4, 2);
  px(c, '#f4f4f0', Math.round(x - 2), by - 11, 9, 5);
  px(c, '#2a3a4a', Math.round(x - 1), by - 10, 6, 2);
  text(c, 'PILOT', x, by - 4, '#1a1a1a', `800 3px ${FONT_TC}`);
  c.restore();
  const l = boatLights[2];
  if (l) Object.assign(l, { x, y: by - 8 });
}
// 出海口遠遠經過的貨櫃輪（只在兩座山中間看得到）
function drawFarShip(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = (16 + ((d.seconds * 0.1) % 60)) * T;
  if (x > 40 * T) return;
  const by = Math.round(4.6 * T);
  c.save();
  c.beginPath();
  c.rect(KP.westHill.x1 * T, 0, (KP.eastHill.x0 - KP.westHill.x1) * T, KP.hillFoot * T);
  c.clip();
  px(c, '#2a3a4a', Math.round(x - 26), by - 5, 52, 5);
  px(c, '#8a2a24', Math.round(x - 26), by - 1, 52, 1);
  const cols = ['#c0392b', '#1f5fa8', '#2a7a46', '#d97a1a', '#e8c33a'];
  for (let k = 0; k < 8; k += 1) px(c, cols[k % cols.length] ?? '#c0392b', Math.round(x - 20 + k * 5), by - 8 - (k % 2) * 2, 4, 3 + (k % 2) * 2);
  px(c, '#f4f4f0', Math.round(x + 18), by - 12, 6, 7);
  px(c, d.night ? '#ffe9a8' : '#2a3a4a', Math.round(x + 19), by - 11, 4, 1);
  c.restore();
}

// 港口上空盤旋的老鷹（黑鳶，白天）
const KITES: [number, number, number, number][] = [
  [14, 9, 2.6, 0],
  [30, 6.5, 3.2, 2.1],
  [21, 12, 2.2, 4.4],
];
function drawKites(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (d.night) return;
  for (const [x, y, r, ph] of KITES) {
    const a = d.seconds * 0.22 + ph;
    const kx = Math.round((x + Math.cos(a) * r) * T);
    const ky = Math.round((y + Math.sin(a) * r * 0.5) * T);
    const flap = Math.sin(d.seconds * 4 + ph) > 0.85 ? -2 : 0;
    px(c, '#3a2e26', kx - 1, ky, 3, 2);
    px(c, '#4a3a30', kx - 6, ky - 1 + flap, 5, 1);
    px(c, '#4a3a30', kx + 2, ky - 1 + flap, 5, 1);
    px(c, '#4a3a30', kx - 8, ky + flap, 2, 1);
    px(c, '#4a3a30', kx + 7, ky + flap, 2, 1);
    px(c, '#5a4636', kx, ky + 2, 1, 2);
  }
}

// ── 郵輪（停在東岸碼頭）──
const SH = KP.ship;
const SHIP_W = Math.round((SH.x1 - SH.x0) * T);
const SHIP_H = 106;
function shipSprite(night: boolean): HTMLCanvasElement {
  return cached(night ? 'kp-ship-n' : 'kp-ship-d', SHIP_W + 6, SHIP_H, (c) => {
    const w = SHIP_W;
    const by = SHIP_H;
    const win = night ? '#ffe9a8' : '#4a6a8a';
    // 船身：船頭（東邊）斜斜的、船尾方方的
    c.fillStyle = '#f6f8fa';
    c.beginPath();
    c.moveTo(2, by - 28);
    c.lineTo(w - 16, by - 28);
    c.lineTo(w + 4, by - 30);
    c.lineTo(w - 10, by);
    c.lineTo(6, by);
    c.closePath();
    c.fill();
    c.fillStyle = '#1e3050';
    c.beginPath();
    c.moveTo(5, by - 9);
    c.lineTo(w - 7, by - 9);
    c.lineTo(w - 10, by);
    c.lineTo(6, by);
    c.closePath();
    c.fill();
    px(c, '#b83a32', 6, by - 3, w - 16, 3);
    px(c, '#2a4a7a', 4, by - 13, w - 14, 2);
    // 舷窗
    for (let x = 12; x < w - 20; x += 6) px(c, night ? '#ffe9a8' : '#3a4a5a', x, by - 19, 2, 2);
    // 舷梯的門
    const gx = Math.round((KP.gangwayX - SH.x0) * T);
    px(c, '#3a4a5a', gx - 3, by - 20, 7, 9);
    px(c, night ? '#ffe9a8' : '#5a6a7a', gx - 2, by - 19, 5, 7);
    // 救生艇（橘色）
    for (let x = 30; x < w - 70; x += 22) {
      px(c, '#f08a2a', x, by - 33, 14, 5);
      px(c, '#f4b060', x + 1, by - 33, 12, 1);
      px(c, '#9aa3b2', x + 2, by - 35, 1, 2);
      px(c, '#9aa3b2', x + 11, by - 35, 1, 2);
    }
    // 一層層的客房（陽台＋窗）
    const decks = 6;
    for (let k = 0; k < decks; k += 1) {
      const y = by - 36 - k * 8;
      const x0 = 14 + k * 5;
      const x1 = w - 34 - k * 7;
      px(c, '#f2f4f6', x0, y - 8, x1 - x0, 8);
      px(c, '#d8dde2', x0, y - 1, x1 - x0, 1);
      for (let x = x0 + 2; x < x1 - 4; x += 5) {
        const lit = night && ((x * 7 + k * 13) % 11) < 8;
        px(c, night ? (lit ? win : '#3a4a5a') : '#4a6a8a', x, y - 6, 3, 4);
        px(c, '#c9d0d8', x + 3, y - 7, 1, 6);
      }
    }
    // 駕駛台（船頭那端）
    const bx = w - 72;
    px(c, '#f2f4f6', bx, by - 84, 44, 10);
    px(c, '#1e3050', bx + 2, by - 81, 40, 3);
    px(c, '#f2f4f6', bx + 40, by - 82, 10, 3);
    // 頂層甲板：泳池、水滑梯、雷達桅杆
    const top = by - 36 - decks * 8;
    px(c, '#e8ecf0', 44, top - 4, w - 120, 4);
    px(c, '#3ab0e0', 90, top - 3, 30, 2);
    px(c, '#7ad0f0', 92, top - 3, 10, 1);
    c.lineWidth = 3;
    c.strokeStyle = '#f6c945';
    c.beginPath();
    c.moveTo(52, top - 16);
    c.quadraticCurveTo(70, top - 24, 66, top - 10);
    c.quadraticCurveTo(60, top - 2, 80, top - 4);
    c.stroke();
    c.strokeStyle = '#3b82f6';
    c.beginPath();
    c.moveTo(56, top - 18);
    c.quadraticCurveTo(40, top - 10, 50, top - 4);
    c.stroke();
    px(c, '#9aa3b2', 52, top - 20, 2, 18);
    // 煙囪（船尾那端）：白色、藍頂、一條紅線
    px(c, '#f2f4f6', 120, top - 22, 22, 18);
    px(c, '#1e3050', 120, top - 24, 22, 5);
    px(c, '#c0392b', 120, top - 14, 22, 2);
    px(c, 'rgba(0,0,0,0.12)', 138, top - 22, 4, 18);
    // 雷達桅杆
    px(c, '#9aa3b2', bx + 20, by - 100, 2, 16);
    px(c, '#c9ced6', bx + 14, by - 98, 14, 2);
    // 晚上：船頭到桅杆到船尾的彩色燈串
    if (night) {
      const pts: [number, number][] = [[w + 2, by - 30], [bx + 21, by - 100], [2, by - 30]];
      const cols = ['#ff5a4a', '#ffd23f', '#5ad6ff', '#7aee6a'];
      for (let s = 0; s < 2; s += 1) {
        const [ax, ay] = pts[s] ?? [0, 0];
        const [bx2, by2] = pts[s + 1] ?? [0, 0];
        for (let k = 0; k <= 20; k += 1) {
          const t = k / 20;
          px(c, cols[k % 4] ?? '#ffd23f', Math.round(ax + (bx2 - ax) * t), Math.round(ay + (by2 - ay) * t + Math.sin(t * Math.PI) * 6), 2, 2);
        }
      }
    }
  });
}
function drawShip(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const bob = Math.round(Math.sin(d.seconds * 0.4) * 0.6);
  // 船在水裡的影子
  px(c, 'rgba(10,30,45,0.35)', SH.x0 * T + 6, SH.water * T - 1, SHIP_W - 10, 2);
  blit(c, shipSprite(d.night), SH.x0 * T, SH.water * T + bob);
}
// 舷梯：從船身的門斜斜地放到碼頭上
function drawGangway(c: CanvasRenderingContext2D): void {
  const gx = Math.round(KP.gangwayX * T);
  const top = Math.round(SH.water * T - 16);
  const bot = Math.round((KP.quay + 0.75) * T);
  for (let y = top; y < bot; y += 1) {
    const k = (y - top) / (bot - top);
    const x = gx + Math.round(k * 10);
    px(c, '#8a929c', x - 3, y, 7, 1);
  }
  c.strokeStyle = '#d8dde2';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(gx - 3, top - 6);
  c.lineTo(gx + 7, bot - 6);
  c.moveTo(gx + 4, top - 6);
  c.lineTo(gx + 14, bot - 6);
  c.stroke();
  px(c, '#5a5d66', gx + 6, bot - 1, 10, 2);
}
// 繫船柱＋纜繩
const BOLLARDS = [28.4, 31.4, 45.6, 48.2];
function drawBollard(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round((KP.quay + 0.5) * T);
  c.strokeStyle = '#d8c8a0';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx, by - 5);
  c.quadraticCurveTo(cx + (x < 38 ? 6 : -6), by - 4, cx + (x < 38 ? 14 : -14), SH.water * T - 12);
  c.stroke();
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by, 7, 2);
  px(c, '#2a2a30', cx - 2, by - 6, 5, 6);
  px(c, '#2a2a30', cx - 3, by - 7, 7, 2);
  px(c, '#4a4a52', cx - 1, by - 6, 1, 5);
}
// 木棧道的白色欄杆
function drawRailing(c: CanvasRenderingContext2D): void {
  const y = Math.round((KP.quay + 0.15) * T);
  const x1 = KP.boardwalk.x1 * T;
  // 欄杆在西邊留一個缺口（小船靠岸的地方），兩邊各一根粗柱子
  const g0 = Math.round((NAMELESS_X - 1.1) * T);
  const g1 = Math.round((NAMELESS_X + 1.1) * T);
  for (const [a, b] of [[0, g0], [g1, x1]] as const) {
    px(c, '#f2f4f6', a, y - 10, b - a, 1);
    px(c, '#d8dde2', a, y - 5, b - a, 1);
  }
  for (const x of [g0 - 2, g1]) {
    px(c, '#c9d0d6', x, y - 12, 2, 12);
    px(c, '#f6c945', x, y - 12, 2, 2);
  }
  for (let x = 2; x < x1; x += 12) if (x < g0 || x > g1) px(c, '#e8ecf0', x, y - 10, 1, 10);
}

// ── 沒有名字的小船：晚上偶爾靠在西邊欄杆的缺口（走上去就開往運河水都，條件在 secrets.ts）──
const NAMELESS_X = 8.2;
const namelessLight = { x: -99, y: -99, r: 34, color: 'rgba(255, 190, 100, 0)' };
function drawNameless(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const { k, leaving } = namelessBoat(eventNow());
  namelessLight.color = `rgba(255, 190, 100, ${(0.75 * k).toFixed(2)})`;
  if (k <= 0) {
    namelessLight.x = -99;
    return;
  }
  // 進港從東邊滑過來、開走往西邊出去，慢慢淡入淡出
  const ease = 1 - (1 - k) * (1 - k);
  const x = Math.round((NAMELESS_X + (leaving ? -5 : 6) * (1 - ease)) * T);
  const by = Math.round((KP.quay - 0.35 - (1 - ease) * 1.4) * T + Math.sin(d.seconds * 1.3) * 0.8);
  c.save();
  c.globalAlpha = Math.min(1, k * 1.6);
  px(c, 'rgba(8,28,42,0.45)', x - 24, by, 48, 2);
  // 戴斗篷的船夫（在船尾）
  px(c, '#4a5578', x - 17, by - 19, 9, 14);
  px(c, '#5f6c94', x - 17, by - 19, 2, 14);
  px(c, '#4a5578', x - 16, by - 24, 7, 6);
  px(c, '#2a2f48', x - 14, by - 22, 5, 4);
  px(c, '#ffe9a8', x - 12, by - 21, 1, 1);
  px(c, '#ffe9a8', x - 10, by - 21, 1, 1);
  px(c, '#8a6a48', x - 20, by - 27, 1, 30);
  // 船身：兩頭翹起來，船頭捲成貝殼
  c.fillStyle = '#3f7f8c';
  c.beginPath();
  c.moveTo(x - 25, by - 11);
  c.quadraticCurveTo(x - 18, by - 6, x, by - 6);
  c.quadraticCurveTo(x + 18, by - 6, x + 26, by - 16);
  c.quadraticCurveTo(x + 24, by, x + 14, by + 1);
  c.lineTo(x - 16, by + 1);
  c.quadraticCurveTo(x - 24, by, x - 25, by - 11);
  c.fill();
  c.strokeStyle = '#f0d58c';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - 25, by - 11);
  c.quadraticCurveTo(x - 18, by - 6, x, by - 6);
  c.quadraticCurveTo(x + 18, by - 6, x + 26, by - 16);
  c.stroke();
  c.fillStyle = '#f0d58c';
  c.beginPath();
  c.arc(x + 25, by - 16, 2.6, 0, Math.PI * 2);
  c.fill();
  // 船名的地方是空白的
  px(c, '#e8f0ec', x - 6, by - 4, 13, 3);
  // 船頭的燈
  px(c, '#6b5340', x + 18, by - 22, 1, 12);
  px(c, '#fff0b0', x + 16, by - 26, 5, 5);
  px(c, '#6b5340', x + 16, by - 27, 5, 1);
  c.restore();
  Object.assign(namelessLight, { x: x + 18, y: by - 23 });
}

// ── 港邊的建築 ──
// 陽明海洋文化藝術館：米色的三層洋樓、一樓拱廊、樓上長窗、屋頂女兒牆和三角山牆
function museumSprite(night: boolean): HTMLCanvasElement {
  const m = KP.museum;
  const w = Math.round((m.x1 - m.x0) * T);
  const h = 72;
  return cached(night ? 'kp-museum-n' : 'kp-museum-d', w, h, (c) => {
    const wall = '#ece2cc';
    const trim = '#f8f4ea';
    const line = '#b8a888';
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    px(c, wall, 0, 12, w, h - 12);
    // 屋頂女兒牆＋中間的三角山牆、旗桿
    px(c, trim, 0, 10, w, 3);
    for (let x = 2; x < w - 2; x += 4) px(c, line, x, 6, 2, 4);
    px(c, trim, 0, 5, w, 1);
    c.fillStyle = trim;
    c.beginPath();
    c.moveTo(w / 2 - 18, 10);
    c.lineTo(w / 2, 0);
    c.lineTo(w / 2 + 18, 10);
    c.closePath();
    c.fill();
    px(c, '#c9b48a', w / 2 - 3, 4, 6, 4);
    // 每層的腰線
    for (const y of [28, 46]) {
      px(c, trim, 0, y, w, 2);
      px(c, line, 0, y + 2, w, 1);
    }
    // 二、三樓的長窗（白框、上面有小拱）
    for (const fy of [14, 32]) {
      for (let x = 6; x < w - 8; x += 13) {
        px(c, trim, x - 1, fy, 9, 13);
        px(c, night ? '#ffe2a0' : '#5a7088', x, fy + 2, 7, 10);
        px(c, trim, x + 3, fy + 2, 1, 10);
        px(c, line, x - 1, fy, 9, 1);
      }
    }
    // 一樓：灰色石材的拱廊
    px(c, '#c8c0ae', 0, 49, w, h - 49);
    for (let x = 4; x < w - 8; x += 15) {
      px(c, '#4a4440', x, 54, 11, h - 54);
      c.fillStyle = '#4a4440';
      c.beginPath();
      c.arc(x + 5.5, 54, 5.5, Math.PI, 0);
      c.fill();
      if (night) px(c, 'rgba(255,220,150,0.5)', x + 1, 56, 9, h - 57);
    }
    for (let y = 51; y < h; y += 4) px(c, 'rgba(0,0,0,0.08)', 0, y, w, 1);
    // 門口的館名牌
    px(c, '#1e3a64', w / 2 - 26, 47, 52, 7);
    text(c, '陽明海洋文化藝術館', w / 2, 50.5, '#f6f2e6', `800 5px ${FONT_TC}`, 'center', 50);
  });
}
// 咖啡座：小圓桌＋遮陽傘
function drawCafeTable(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(KP.cafe.x * T);
  const by = Math.round((CAFE_Y + 0.35) * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by + 1, 20, 2);
  px(c, '#5a5d66', cx - 1, by - 7, 2, 7);
  px(c, '#5a5d66', cx - 4, by - 1, 8, 1);
  px(c, '#f2f0ea', cx - 10, by - 10, 20, 4);
  px(c, '#d8d4ca', cx - 10, by - 7, 20, 1);
  // 桌上的咖啡、蛋糕
  px(c, '#f4f1e8', cx - 7, by - 13, 4, 3);
  px(c, '#6a4028', cx - 6, by - 13, 2, 1);
  px(c, '#f4f1e8', cx + 3, by - 12, 5, 2);
  px(c, '#e8c070', cx + 4, by - 14, 3, 2);
  // 傘：藍白相間的傘面（中間高、兩邊垂下來）、傘緣的小波浪
  px(c, '#5a5d66', cx, by - 40, 1, 30);
  for (let k = 0; k < 8; k += 1) {
    const x0 = cx - 20 + k * 5;
    const drop = Math.round(Math.abs(k - 3.5) * 1.2);
    px(c, k % 2 === 0 ? '#1f6fb8' : '#f4f6f8', x0, by - 42 + drop, 5, 7 - Math.round(drop / 2));
    px(c, k % 2 === 0 ? '#1f6fb8' : '#f4f6f8', x0 + 1, by - 35 + drop - Math.round(drop / 2), 3, 1);
  }
  px(c, 'rgba(0,0,0,0.18)', cx - 20, by - 34, 40, 1);
  px(c, '#1f6fb8', cx - 1, by - 44, 3, 2);
  if (d.night) px(c, '#ffe9a8', cx - 1, by - 33, 2, 2);
}
// 咖啡座的椅子（鐵椅，椅背在後面）
function drawCafeChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#2f5a46', cx - 5, by - 14, 10, 2);
  px(c, '#2f5a46', cx - 5, by - 14, 1, 10);
  px(c, '#2f5a46', cx + 4, by - 14, 1, 10);
  px(c, '#3a6e56', cx - 5, by - 5, 10, 2);
  px(c, '#2f5a46', cx - 4, by - 3, 1, 4);
  px(c, '#2f5a46', cx + 3, by - 3, 1, 4);
}
// 港邊的長椅（沒有椅背，坐的人背對畫面看港口）：木板座、鐵腳
function drawPortBench(c: CanvasRenderingContext2D, x: number, y: number, w = 2.4): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a5d66', cx - half + 3, by - 2, 2, 4);
  px(c, '#5a5d66', cx + half - 5, by - 2, 2, 4);
  px(c, WOOD, cx - half, by - 6, half * 2, 5);
  px(c, WOOD_LIGHT, cx - half, by - 6, half * 2, 1);
  px(c, WOOD_DARK, cx - half, by - 3, half * 2, 1);
}

// 東岸旅客中心：白色波浪屋頂、整面玻璃、藍色招牌
function terminalSprite(night: boolean): HTMLCanvasElement {
  const t = KP.terminal;
  const w = Math.round((t.x1 - t.x0) * T);
  const h = 62;
  return cached(night ? 'kp-term-n' : 'kp-term-d', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    // 玻璃帷幕
    px(c, night ? '#e8d8a8' : '#86b8cc', 4, 18, w - 8, h - 24);
    for (let x = 4; x < w - 4; x += 12) px(c, '#e4eaee', x, 18, 1, h - 24);
    px(c, '#e4eaee', 4, 34, w - 8, 1);
    if (!night) {
      for (let k = 0; k < 6; k += 1) {
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.beginPath();
        c.moveTo(20 + k * 40, 18);
        c.lineTo(32 + k * 40, 18);
        c.lineTo(16 + k * 40, h - 6);
        c.lineTo(4 + k * 40, h - 6);
        c.closePath();
        c.fill();
      }
    } else {
      // 裡面候船的人影
      for (let x = 14; x < w - 14; x += 17) px(c, 'rgba(60,50,40,0.45)', x, h - 18, 3, 10);
    }
    // 波浪屋頂
    c.fillStyle = '#f4f6f8';
    c.beginPath();
    c.moveTo(0, 18);
    for (let x = 0; x <= w; x += 4) c.lineTo(x, 8 + Math.sin((x / w) * Math.PI * 3) * 4);
    c.lineTo(w, 18);
    c.closePath();
    c.fill();
    px(c, '#c9d0d8', 0, 17, w, 2);
    // 藍色招牌
    px(c, '#1e3a64', w / 2 - 70, 19, 140, 12);
    text(c, '基隆港 東岸旅客中心', w / 2, 23.5, '#ffffff', `900 6px ${FONT_TC}`);
    text(c, 'KEELUNG PORT · EAST PASSENGER TERMINAL', w / 2, 28.5, '#bfe0ff', `700 3px ${FONT_TC}`);
    // 入口（自動門＋雨遮）
    px(c, '#2a3a4a', w / 2 - 14, h - 20, 28, 14);
    px(c, night ? '#ffe9a8' : '#5a7a9a', w / 2 - 13, h - 19, 12, 13);
    px(c, night ? '#ffe9a8' : '#5a7a9a', w / 2 + 1, h - 19, 12, 13);
    px(c, '#f4f6f8', w / 2 - 20, h - 23, 40, 3);
    // 基座、台階
    px(c, '#a8a49a', 0, h - 6, w, 6);
    px(c, '#c4c0b6', 0, h - 6, w, 1);
    px(c, '#d4d0c6', w / 2 - 18, h - 4, 36, 4);
  });
}

// 台鐵基隆車站：白色的波浪屋頂、玻璃大廳、圓時鐘
function stationSprite(night: boolean): HTMLCanvasElement {
  const s = KP.station;
  const w = Math.round((s.x1 - s.x0) * T);
  const h = 84;
  return cached(night ? 'kp-stn-n' : 'kp-stn-d', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    // 後面的量體
    px(c, '#dfe3e6', 10, 14, w - 20, h - 20);
    for (let x = 16; x < w - 16; x += 10) px(c, night ? '#ffe2a0' : '#7a96aa', x, 20, 6, 4);
    // 玻璃大廳
    px(c, night ? '#f0dca8' : '#8fbccc', 8, 36, w - 16, h - 42);
    for (let x = 8; x < w - 8; x += 14) px(c, '#e8edf0', x, 36, 1, h - 42);
    px(c, '#e8edf0', 8, 54, w - 16, 1);
    if (!night) {
      for (let k = 0; k < 7; k += 1) {
        c.fillStyle = 'rgba(255,255,255,0.2)';
        c.beginPath();
        c.moveTo(18 + k * 40, 36);
        c.lineTo(30 + k * 40, 36);
        c.lineTo(14 + k * 40, h - 6);
        c.lineTo(2 + k * 40, h - 6);
        c.closePath();
        c.fill();
      }
    }
    // 白色波浪屋頂（往前伸出來的雨遮）
    c.fillStyle = '#f6f8f8';
    c.beginPath();
    c.moveTo(0, 40);
    for (let x = 0; x <= w; x += 4) c.lineTo(x, 28 + Math.sin((x / w) * Math.PI * 2 + 0.6) * 5);
    c.lineTo(w, 40);
    c.closePath();
    c.fill();
    px(c, '#c9d0d8', 0, 39, w, 2);
    // 站名
    px(c, '#f6f8f8', w / 2 - 50, 1, 100, 21);
    px(c, '#1f5fa8', w / 2 - 50, 21, 100, 2);
    text(c, '基隆車站', w / 2, 8, '#1a2a44', `900 10px ${SERIF_TC}`);
    text(c, 'KEELUNG STATION', w / 2, 17, '#1f5fa8', `800 4px ${FONT_TC}`);
    // 圓時鐘
    px(c, '#9aa3b2', 29, 18, 2, 12);
    c.fillStyle = '#1e3a64';
    c.beginPath();
    c.arc(30, 12, 8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(30, 12, 6.5, 0, Math.PI * 2);
    c.fill();
    for (let k = 0; k < 12; k += 3) px(c, '#1a2a44', Math.round(30 + Math.cos((k / 12) * Math.PI * 2) * 5), Math.round(12 + Math.sin((k / 12) * Math.PI * 2) * 5), 1, 1);
    px(c, '#1a2a44', 30, 8, 1, 4);
    px(c, '#1a2a44', 30, 12, 3, 1);
    // 入口
    for (const ex of [w * 0.3, w * 0.5, w * 0.7]) {
      px(c, '#2a3a4a', Math.round(ex - 10), h - 22, 20, 16);
      px(c, night ? '#ffe9a8' : '#5a7a9a', Math.round(ex - 9), h - 21, 8, 15);
      px(c, night ? '#ffe9a8' : '#5a7a9a', Math.round(ex + 1), h - 21, 8, 15);
    }
    px(c, '#a8a49a', 0, h - 6, w, 6);
    px(c, '#c4c0b6', 0, h - 6, w, 1);
  });
}

// 咖啡亭：藍白條紋雨棚、菜單、上面一個咖啡杯招牌
function kioskSprite(): HTMLCanvasElement {
  const k = KP.kiosk;
  const w = Math.round((k.x1 - k.x0) * T);
  const h = 54;
  return cached('kp-kiosk', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w - 2, 2);
    // 杯子招牌
    px(c, '#f4f1e8', w / 2 - 7, 0, 12, 11);
    px(c, '#8a5a32', w / 2 - 6, 2, 10, 2);
    px(c, '#f4f1e8', w / 2 + 5, 3, 3, 5);
    px(c, '#5a5d66', w / 2 - 1, 11, 2, 5);
    // 亭子
    px(c, '#f6f4ee', 2, 22, w - 4, h - 24);
    px(c, '#1e3a64', 2, 16, w - 4, 7);
    text(c, '港邊咖啡 COFFEE', w / 2, 19.5, '#ffffff', `800 4px ${FONT_TC}`, 'center', w - 8);
    for (let x = 0; x < w; x += 6) px(c, (x / 6) % 2 === 0 ? '#1f6fb8' : '#f4f6f8', x, 23, 6, 5);
    px(c, 'rgba(0,0,0,0.15)', 0, 28, w, 1);
    // 窗口、檯面、菜單
    px(c, '#3a3d45', 8, 30, w - 16, 14);
    px(c, '#fdf6e0', 9, 31, w - 18, 12);
    px(c, '#2a2d33', 11, 32, 18, 9);
    text(c, '冰咖啡 紅茶', 20, 36.5, '#f6c945', `700 3px ${FONT_TC}`, 'center', 17);
    px(c, '#c9a070', w - 26, 37, 6, 6);
    px(c, '#ffffff', w - 18, 36, 5, 7);
    px(c, '#9aa3b2', 4, 44, w - 8, 3);
    px(c, '#d6dae2', 4, 44, w - 8, 1);
  });
}

// 基隆塔：兩支鋼構塔腳（交叉斜撐）、中間玻璃電梯、塔頂觀景台、往東的天空步道連到主普壇
const TW = KP.tower;
const TOWER_X0 = TW.x - 1.1;
const BRIDGE_END = KP.altar.x0 + 0.3;
function towerSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((BRIDGE_END - TOWER_X0) * T) + 2;
  const h = TW.h + 8;
  return cached(night ? 'kp-tower-n' : 'kp-tower-d', w, h, (c) => {
    const steel = '#4e555e';
    const steelL = '#78808a';
    const led = night ? '#7ae8ff' : steelL;
    const by = h;
    const l0 = 4;
    const l1 = 28;
    const top = by - TW.h;
    // 塔腳＋斜撐
    for (const lx of [l0, l1]) {
      px(c, steel, lx, top, 4, TW.h);
      px(c, led, lx, top, 1, TW.h);
    }
    c.strokeStyle = steel;
    c.lineWidth = 1;
    for (let y = top + 10; y < by - 6; y += 14) {
      c.beginPath();
      c.moveTo(l0 + 4, y);
      c.lineTo(l1, y + 14);
      c.moveTo(l1, y);
      c.lineTo(l0 + 4, y + 14);
      c.stroke();
      px(c, steel, l0 + 4, y, l1 - l0 - 4, 1);
    }
    // 中間的玻璃電梯井、電梯車廂（上上下下）
    px(c, night ? 'rgba(200,240,255,0.55)' : 'rgba(190,225,240,0.75)', 13, top + 6, 10, TW.h - 10);
    px(c, '#e8edf0', 13, top + 6, 1, TW.h - 10);
    px(c, '#e8edf0', 22, top + 6, 1, TW.h - 10);
    // 觀景台（塔頂）
    px(c, steel, 0, top - 8, 38, 10);
    px(c, night ? '#ffe9a8' : '#a8d0e0', 2, top - 6, 34, 5);
    for (let x = 2; x < 36; x += 6) px(c, steel, x, top - 6, 1, 5);
    px(c, led, 0, top - 8, 38, 1);
    // 天空步道：桁架＋玻璃欄杆，往東接到主普壇前
    const bx0 = 36;
    const bx1 = w - 2;
    px(c, steel, bx0, top - 2, bx1 - bx0, 3);
    px(c, steel, bx0, top + 5, bx1 - bx0, 2);
    c.beginPath();
    for (let x = bx0; x < bx1 - 6; x += 8) {
      c.moveTo(x, top + 1);
      c.lineTo(x + 4, top + 5);
      c.lineTo(x + 8, top + 1);
    }
    c.stroke();
    px(c, 'rgba(200,235,250,0.7)', bx0, top - 7, bx1 - bx0, 5);
    px(c, led, bx0, top - 7, bx1 - bx0, 1);
    // 塔下的入口、名牌
    px(c, '#2a3a4a', 8, by - 14, 20, 14);
    px(c, night ? '#ffe9a8' : '#5a7a9a', 10, by - 12, 16, 12);
    px(c, '#e8c33a', 4, by - 20, 28, 6);
    text(c, '基隆塔', 18, by - 17, '#1a1a1a', `900 4px ${FONT_TC}`);
  });
}
function drawTower(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, towerSprite(d.night), TOWER_X0 * T, TW.line * T);
  // 電梯車廂：照時間上下
  const k = (Math.sin(d.seconds * 0.35) + 1) / 2;
  const top = TW.line * T - TW.h;
  const ey = Math.round(top + 8 + k * (TW.h - 22));
  px(c, '#f4f6f8', Math.round(TOWER_X0 * T) + 14, ey, 8, 7);
  px(c, d.night ? '#ffe9a8' : '#5a7a9a', Math.round(TOWER_X0 * T) + 15, ey + 1, 6, 3);
}

// 南邊的騎樓老街屋
const HOUSE_WORDS = ['委託行', '海產', '漁具', '茶行', '鐘錶', '中藥行', '麵店', '書局', '布莊'];
const HOUSES: { x0: number; x1: number; floors: number; seed: number }[] = (() => {
  const out: { x0: number; x1: number; floors: number; seed: number }[] = [];
  const widths = [3.6, 4.2, 3.2, 3.8, 4, 3.4];
  let x = KP.housesX0;
  let i = 0;
  while (x < KP.W - 0.01) {
    let w = widths[i % widths.length] ?? 3.6;
    if (KP.W - x - w < 2) w = KP.W - x;
    out.push({ x0: x, x1: x + w, floors: 2 + (i % 2), seed: 680 + i * 7 });
    x += w;
    i += 1;
  }
  return out;
})();

// ── 座位 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = KEELUNGPORT_SEATS[i];
  if (!s) return;
  if (i < 6) {
    // 階梯上的坐墊
    const cx = Math.round(s.x * T);
    const by = Math.round(s.y * T);
    px(c, '#c86a3a', cx - 6, by - 3, 12, 3);
    px(c, '#e08a5a', cx - 6, by - 3, 12, 1);
  } else if (i < 8) {
    drawCafeChair(c, s.x, s.y);
  } else if (i % 2 === 0) {
    drawPortBench(c, s.x + 0.6, s.y + 0.15);
  }
}

// ── 擺設的位置 ──
const HARBOR_LAMPS: [number, number][] = [[0.8, 20.6], [10.4, 20.6], [26.4, 20.6], [29.4, 24.6], [48.4, 22.4]];
const ROAD_LAMPS: [number, number][] = [[13.6, 26.95], [25, 26.95], [47, 26.95], [6, 30.1], [21, 30.1], [36, 30.1], [54, 30.1]];
const TREES: [number, number][] = [[19.6, 33.6], [43.2, 33.4], [52.6, 33.4], [2.6, 39.6], [16.4, 39.6]];
const SLOPE_TREES: [number, number][] = [[55.3, 26], [50.4, 20.4], [54.2, 18.8], [51.6, 15.8], [55, 12.6], [52.6, 10.4]];
const CRANES = [16.4, 19.4];

const props: CityProp[] = [
  // 遠景
  { y: 0.2, draw: (c, d) => drawFarShip(c, d) },
  { y: 5.4, draw: (c, d) => drawKeelungSign(c, d) },
  { y: STATUE.y, draw: (c) => blit(c, statueSprite(), STATUE.x * T - 22, STATUE.y * T) },
  { y: 6.95, draw: (c, d) => blit(c, hillHousesSprite(d.night), 0, KP.hillFoot * T - 1) },
  ...CRANES.map((x): CityProp => ({ y: 7, draw: (c, d) => drawCrane(c, x, d) })),
  // 內港
  { y: 7.02, draw: (c, d) => drawWater(c, d) },
  { y: 8.5, draw: (c, d) => drawPilot(c, d) },
  { y: 10.8, draw: (c, d) => drawTug(c, d) },
  { y: 14.6, draw: (c, d) => drawTourBoat(c, d) },
  { y: SH.water, draw: (c, d) => drawShip(c, d) },
  ...SLOPE_TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  { y: KP.altar.line, draw: (c) => blit(c, altarSprite(), KP.altar.x0 * T, KP.altar.line * T) },
  // 港邊
  { y: KP.quay - 0.02, draw: (c, d) => drawNameless(c, d) },
  { y: KP.quay + 0.15, draw: (c) => drawRailing(c) },
  ...BOLLARDS.map((x): CityProp => ({ y: KP.quay + 0.5, draw: (c) => drawBollard(c, x) })),
  { y: KP.quay + 0.75, draw: (c) => drawGangway(c) },
  { y: KP.museum.line, draw: (c, d) => blit(c, museumSprite(d.night), KP.museum.x0 * T, KP.museum.line * T) },
  { y: CAFE_Y + 0.35, draw: (c, d) => drawCafeTable(c, d) },
  { y: KP.terminal.line, draw: (c, d) => blit(c, terminalSprite(d.night), KP.terminal.x0 * T, KP.terminal.line * T) },
  // 忠一路以南
  { y: KP.station.line, draw: (c, d) => blit(c, stationSprite(d.night), KP.station.x0 * T, KP.station.line * T) },
  ...CARTS.map((s, i): CityProp => ({ y: KP.cartY, draw: (c, d) => drawFoodCart(c, s.x, KP.cartY, s.name, s.awning, s.food, d.seconds, 31 + i * 5) })),
  { y: KP.kiosk.line, draw: (c) => blit(c, kioskSprite(), KP.kiosk.x0 * T, KP.kiosk.line * T) },
  { y: TW.line, draw: (c, d) => drawTower(c, d) },
  ...HOUSES.map((b): CityProp => ({ y: KP.housesLine, draw: (c) => blit(c, townhouseSprite('kp', b, HOUSE_WORDS), b.x0 * T, KP.housesLine * T) })),
  ...TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  ...HARBOR_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...ROAD_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  // 老鷹在最上面
  { y: 99, draw: (c, d) => drawKites(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 港裡的水、中正公園的山坡不能走
function blocked(x: number, y: number): boolean {
  if (y < KP.quay) return true;
  return y < KP.slopeY1 && x > slopeEdge(y) - 0.1;
}
const solid: Rect[] = [
  // 陽明館、東岸旅客中心（立面後面不要走進去）
  r(KP.museum.x0, 22.2, KP.museum.x1, KP.museum.line - 0.1),
  r(KP.terminal.x0, 22.6, KP.terminal.x1, KP.terminal.line - 0.1),
  // 階梯兩側的石牆
  r(KP.steps.x0 - 0.25, KP.steps.y0, KP.steps.x0, KP.steps.y1),
  r(KP.steps.x1, KP.steps.y0, KP.steps.x1 + 0.25, KP.steps.y1),
  ...BOLLARDS.map((x) => r(x - 0.2, KP.quay + 0.1, x + 0.25, KP.quay + 0.55)),
  // 車站、攤子、咖啡亭、基隆塔、街屋
  r(KP.station.x0, 31.4, KP.station.x1, KP.station.line - 0.1),
  ...CARTS.map((s) => r(s.x - 1.25, KP.cartY - 0.8, s.x + 1.25, KP.cartY - 0.05)),
  r(KP.kiosk.x0, KP.kiosk.line - 1.2, KP.kiosk.x1, KP.kiosk.line - 0.1),
  r(TW.x - 1.05, TW.line - 0.6, TW.x + 1.15, TW.line),
  r(KP.housesX0, KP.housesLine - 3.4, KP.W, KP.housesLine),
  ...TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...HARBOR_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...ROAD_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

const lights: CityDef['lights'] = [
  ...signLights,
  ...boatLights,
  namelessLight,
  // 大佛、主普壇、山上的房子、起重機
  { x: STATUE.x * T, y: STATUE.y * T - 30, r: 40, color: 'rgba(255, 250, 235, 0.5)' },
  { x: ((KP.altar.x0 + KP.altar.x1) / 2) * T, y: KP.altar.line * T - 24, r: 52, color: 'rgba(255, 190, 110, 0.55)' },
  ...[2, 6, 10].map((x) => ({ x: x * T, y: KP.hillFoot * T - 14, r: 30, color: 'rgba(255, 220, 150, 0.35)' })),
  ...CRANES.map((x) => ({ x: x * T, y: KP.hillFoot * T - 58, r: 10, color: 'rgba(255, 80, 60, 0.6)' })),
  // 郵輪
  ...[0.15, 0.4, 0.65, 0.88].map((k) => ({ x: (SH.x0 + (SH.x1 - SH.x0) * k) * T, y: SH.water * T - 50, r: 64, color: 'rgba(255, 233, 168, 0.4)' })),
  ...[0.25, 0.6].map((k) => ({ x: (SH.x0 + (SH.x1 - SH.x0) * k) * T, y: SH.water * T + 6, r: 40, color: 'rgba(255, 220, 150, 0.3)' })),
  // 港邊的建築
  { x: ((KP.museum.x0 + KP.museum.x1) / 2) * T, y: KP.museum.line * T - 30, r: 56, color: 'rgba(255, 220, 150, 0.45)' },
  { x: KP.cafe.x * T, y: (CAFE_Y - 1.4) * T, r: 26, color: 'rgba(255, 220, 150, 0.55)' },
  ...[0.3, 0.7].map((k) => ({ x: (KP.terminal.x0 + (KP.terminal.x1 - KP.terminal.x0) * k) * T, y: KP.terminal.line * T - 26, r: 70, color: 'rgba(255, 235, 190, 0.45)' })),
  // 基隆塔的 LED、觀景台
  { x: TW.x * T, y: TW.line * T - TW.h, r: 40, color: 'rgba(120, 230, 255, 0.5)' },
  { x: (TW.x + 2.4) * T, y: TW.line * T - TW.h, r: 36, color: 'rgba(120, 230, 255, 0.4)' },
  { x: TW.x * T, y: TW.line * T - TW.h / 2, r: 30, color: 'rgba(120, 230, 255, 0.35)' },
  // 車站、攤子、咖啡亭
  ...[0.3, 0.5, 0.7].map((k) => ({ x: (KP.station.x0 + (KP.station.x1 - KP.station.x0) * k) * T, y: KP.station.line * T - 18, r: 50, color: 'rgba(255, 235, 190, 0.45)' })),
  { x: ((KP.station.x0 + KP.station.x1) / 2) * T, y: KP.station.line * T - 74, r: 46, color: 'rgba(230, 240, 255, 0.45)' },
  ...CARTS.map((s) => ({ x: s.x * T, y: KP.cartY * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.55)' })),
  { x: ((KP.kiosk.x0 + KP.kiosk.x1) / 2) * T, y: KP.kiosk.line * T - 18, r: 40, color: 'rgba(255, 225, 160, 0.5)' },
  ...HOUSES.filter((_, i) => i % 2 === 0).map((b) => ({ x: ((b.x0 + b.x1) / 2) * T, y: KP.housesLine * T - 12, r: 34, color: 'rgba(255, 210, 140, 0.4)' })),
  ...HARBOR_LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 38, color: 'rgba(255, 230, 170, 0.55)' })),
  ...ROAD_LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 34 })),
];

const stationX = 9.5;

export const KEELUNGPORT: CityDef = {
  id: 'keelungport',
  line: 'tra',
  W: KP.W,
  H: KP.H,
  title: { 'zh-TW': '基隆 · 基隆港與海洋廣場', 'en-US': 'Keelung · Harbor & Ocean Plaza' },
  stop: { 'zh-TW': '基隆港', 'en-US': 'Keelung Port' },
  emoji: '🛳️',
  station: {
    x: stationX,
    y: KP.station.line + 0.8,
    name: { 'zh-TW': '基隆車站（台鐵往台北）', 'en-US': 'Keelung Station (TRA to Taipei)' },
    arrive: { x: stationX + 3, y: KP.station.line + 1.8 },
  },
  pier: { x: KP.gangwayX + 0.4, y: KP.quay + 1.1, name: { 'zh-TW': '東岸郵輪碼頭', 'en-US': 'East Wharf Cruise Pier' } },
  background: '#2a6480',
  soundscape: 'city',
  paintGround: paintKeelungPortGround,
  props,
  solid,
  blocked,
  // 祕密出口：晚上小船靠岸時，從欄杆的缺口往船上踏 → 運河水都（條件在 secrets.ts）
  secret: { at: r(NAMELESS_X - 1.1, KP.quay, NAMELESS_X + 1.1, KP.quay + 1.1), push: 'up', to: 'canalcity' },
  seats: KEELUNGPORT_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: KEELUNGPORT_SHOPS,
  infos: [
    {
      at: r(6, 8.6, 26, 17.6),
      title: { 'zh-TW': '基隆港：雨港', 'en-US': 'Keelung Harbor: the Rain Port' },
      text: {
        'zh-TW': '基隆港是台灣北部最重要的港口，三面環山、港灣又深。清朝末年開始建設，日治時期從 1899 年起分好幾期大規模築港，成為台灣往來日本的門戶。基隆雨下得多，所以被叫做「雨港」。港口上空常有老鷹（黑鳶）盤旋，是基隆有名的風景。現在港裡有貨櫃輪、軍艦、郵輪和遊港船進進出出，坐在海洋廣場就能看大船進港。這張地圖是從港口最裡面往北看，距離有縮短。',
        'en-US': 'Keelung is the main port of northern Taiwan: a deep harbor ringed by hills on three sides. Construction began in the late Qing dynasty and was greatly expanded in phases under Japanese rule from 1899, making it Taiwan’s gateway to Japan. It rains so often here that Keelung is nicknamed the “Rain Port”, and black kites circling over the harbor are one of its famous sights. Container ships, navy vessels, cruise liners and tour boats come and go — sit at the Ocean Plaza to watch them. This map looks north from the very end of the harbor, with distances shortened.',
      },
    },
    {
      at: r(2.6, 3.4, 13.4, 5.6),
      title: { 'zh-TW': '虎仔山的 KEELUNG 地標', 'en-US': 'The KEELUNG Sign on Huzaishan' },
      text: {
        'zh-TW': '港口西邊虎仔山的半山腰上，立著一排白色的英文大字「KEELUNG」，靈感來自洛杉磯好萊塢山上的大字，2008 年前後立起來，從火車站、海洋廣場一出來就看得到。晚上字會打燈、換不同的顏色，倒映在港裡。旁邊有步道可以走上去，從大字旁邊往下看整個基隆港。',
        'en-US': 'On Huzaishan hill west of the harbor stands a row of giant white letters spelling “KEELUNG” — inspired by the Hollywood sign and put up around 2008, it greets you the moment you step out of the station or onto the Ocean Plaza. At night the letters glow in changing colors that shimmer in the harbor. A trail leads up beside them for a view over the whole port.',
      },
    },
    {
      at: r(KP.steps.x0, KP.quay + 0.1, KP.steps.x1, KP.boardwalk.y1),
      title: { 'zh-TW': '海洋廣場', 'en-US': 'Ocean Plaza' },
      text: {
        'zh-TW': '海洋廣場在基隆港的最裡面，對面就是火車站，是一片面向港口的木頭平台和階梯。大家坐在這裡吹海風、看船、等郵輪進港，假日常有市集和活動。往左看是虎仔山的 KEELUNG 大字，往右看是停在東岸的郵輪和中正公園的大佛。',
        'en-US': 'Ocean Plaza sits at the very end of Keelung Harbor, right across from the train station: a wooden deck with broad steps facing the water. People sit here in the sea breeze to watch the boats and the cruise liners come in, and weekends often bring markets and events. To the left is the KEELUNG sign on Huzaishan; to the right, the cruise ship at the East Wharf and the Guanyin statue in Zhongzheng Park.',
      },
    },
    {
      at: r(KP.terminal.x0, 22.6, KP.terminal.x1, KP.terminal.line),
      title: { 'zh-TW': '郵輪碼頭與東岸旅客中心', 'en-US': 'Cruise Pier & East Passenger Terminal' },
      text: {
        'zh-TW': '基隆港是台灣最主要的郵輪母港，東岸、西岸都有旅客中心，大郵輪就停在市中心旁邊，下船走幾分鐘就到廟口夜市。航線大多開往日本的沖繩、石垣島和九州，也有環台灣或去澎湖、金門、馬祖的航次。在這個遊戲裡，走到舷梯旁邊可以搭郵輪去澎湖、小琉球、綠島（這是遊戲的簡化：實際上小琉球要從屏東東港、綠島要從台東搭船）。',
        'en-US': 'Keelung is Taiwan’s main cruise home port, with passenger terminals on both the East and West wharves; giant liners berth right beside downtown, a few minutes’ walk from the Miaokou night market. Most cruises head to Okinawa, Ishigaki and Kyushu in Japan, with some sailing around Taiwan or to Penghu, Kinmen and Matsu. In this game, walk to the gangway to sail to Penghu, Xiaoliuqiu or Green Island (a simplification — in reality Xiaoliuqiu is reached from Donggang in Pingtung and Green Island from Taitung).',
      },
    },
    {
      at: r(KP.museum.x0, 22.2, KP.museum.x1, KP.museum.line),
      title: { 'zh-TW': '陽明海洋文化藝術館', 'en-US': 'Yang Ming Oceanic Culture & Art Museum' },
      text: {
        'zh-TW': '這棟洋樓建於 1915 年，原本是日本郵船株式會社的基隆支店，處理台灣和日本之間的船運。戰後由招商局接收，1970 年代成為陽明海運的基隆分公司，2000 年代整修成陽明海洋文化藝術館，展出船模和航海、港口的歷史，是基隆港邊少數留下來的老建築。（地圖上的外觀有簡化。）',
        'en-US': 'Built in 1915, this Western-style building was the Keelung branch of the Japanese shipping company NYK, handling sailings between Taiwan and Japan. After the war it passed to China Merchants Steam Navigation, became Yang Ming Marine Transport’s Keelung office in the 1970s, and in the 2000s was restored as the Yang Ming Oceanic Culture & Art Museum, with ship models and maritime history — one of the few old buildings left on the harbor front. (Its look is simplified on this map.)',
      },
    },
    {
      at: r(TW.x - 1.1, TW.line - TW.h / T, TW.x + 1.1, TW.line),
      title: { 'zh-TW': '基隆塔', 'en-US': 'Keelung Tower' },
      text: {
        'zh-TW': '2023 年 12 月啟用的基隆塔高約 60 公尺，造型的靈感來自港口的橋式起重機。搭電梯上去，再走約 86 公尺長的天空步道，就直接走到中正公園的主普壇，不用爬山坡，一路可以 360 度看整個基隆港。塔下還連著二戰時期挖的信二路防空洞。這是基隆「垂直城市」的新地標。',
        'en-US': 'Opened in December 2023, Keelung Tower stands about 60 m tall, its design inspired by the port’s gantry cranes. Ride the elevator up and walk the ~86 m sky walk straight to the Zhupu Altar in Zhongzheng Park — no hill climbing needed — with 360° views of the harbor. At its foot it connects to the Xin’er Road air-raid shelter dug during WWII. It is the newest landmark of Keelung’s “vertical city”.',
      },
    },
    {
      at: r(KP.altar.x0, KP.altar.line - 3.8, KP.altar.x1, KP.altar.line),
      title: { 'zh-TW': '中正公園：觀音大佛與主普壇', 'en-US': 'Zhongzheng Park: Guanyin Statue & Zhupu Altar' },
      text: {
        'zh-TW': '港口東邊的山是中正公園，山上那尊白色的觀音像高約 22.5 公尺，1969 年落成，兩旁有金獅，從港口很遠就看得到。半山腰的主普壇是「雞籠中元祭」的主場：1850 年代基隆發生漳州人和泉州人的械鬥，死傷很多，地方仕紳出面調停，約定以後每年中元節由各姓氏輪流主辦普度，用祭典代替打鬥，一直延續到今天，是國家指定的重要民俗。農曆七月放水燈的時候，整個基隆都很熱鬧。',
        'en-US': 'The hill east of the harbor is Zhongzheng Park. Its white Guanyin statue, about 22.5 m tall and completed in 1969, is flanked by golden lions and visible from all over the port. Halfway up stands the Zhupu Altar, heart of the Keelung Ghost Festival: after a deadly feud between Zhangzhou and Quanzhou settlers in the 1850s, local leaders agreed that each year the clans would take turns hosting the Ghost Month rites instead of fighting. The custom continues today as a nationally designated folk tradition, and the whole city turns out for the water-lantern release in the seventh lunar month.',
      },
    },
  ],
  labels: [
    { x: 18.8, y: KP.steps.y0 - 0.25, text: { 'zh-TW': '🪑 海洋廣場階梯（看港口發呆）', 'en-US': '🪑 Ocean Plaza steps' }, color: '#fde68a' },
    { x: KP.cafe.x, y: CAFE_Y - 3, text: { 'zh-TW': '☕ 陽明館咖啡座', 'en-US': '☕ Museum café seats' }, color: '#fdba74' },
    { x: SHIP_BENCH.x, y: SHIP_BENCH.y - 1.45, text: { 'zh-TW': '🛳️ 郵輪前的候船長椅', 'en-US': '🛳️ Bench by the cruise ship' }, color: '#bae6fd' },
    { x: WEST_BENCH.x + 1.2, y: WEST_BENCH.y - 1.45, text: { 'zh-TW': '🌉 港邊長椅（看 KEELUNG）', 'en-US': '🌉 Harbor bench (KEELUNG view)' }, color: '#a7f3d0' },
  ],
  walkers: [
    { x0: 0.6, y0: 19.5, x1: 26, y1: 19.5, count: 3 },
    { x0: 26.6, y0: 20.6, x1: 48.4, y1: 20.6, count: 2 },
    { x0: 8, y0: 25.2, x1: 29.6, y1: 25.2, count: 2 },
    { x0: 28.2, y0: 19.2, x1: 28.2, y1: 26.2, count: 1 },
    { x0: 0.5, y0: 26.7, x1: 49, y1: 26.7, count: 3 },
    { x0: 28.4, y0: 26.6, x1: 28.4, y1: 30, count: 1 },
    { x0: 0.5, y0: 29.8, x1: 55.5, y1: 29.8, count: 3 },
    { x0: 1, y0: 37.6, x1: 19.4, y1: 37.6, count: 2 },
    { x0: 20.6, y0: 35.4, x1: 55.4, y1: 35.4, count: 3 },
  ],
  traffic: [
    { y: 27.7, dir: 1, x0: 0, x1: KP.W, count: 3 },
    { y: 28.75, dir: -1, x0: 0, x1: KP.W, count: 3 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點海洋廣場的階梯、陽明館咖啡座或港邊長椅坐下專注 · 晚上看 KEELUNG 大字變色 · 買小卷米粉、鹹湯圓、碳烤小卷或咖啡 · 點地標看介紹 · 舷梯旁搭郵輪去離島，基隆車站搭台鐵回台北',
    'en-US': 'WASD / arrows to move · click the Ocean Plaza steps, the museum café or a harbor bench to focus · watch the KEELUNG sign change color at night · grab squid vermicelli, tangyuan, grilled squid or coffee · click landmarks for info · cruise to the islands at the gangway, TRA back to Taipei at Keelung Station',
  },
  hintTouch: {
    'zh-TW': '點階梯或長椅坐下專注 · 走到攤子買東西 · 點地標看介紹 · 舷梯搭郵輪、基隆車站搭台鐵',
    'en-US': 'Tap the steps or a bench to focus · visit the stalls · tap landmarks · cruise at the gangway, train at Keelung Station',
  },
};
