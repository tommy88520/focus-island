// 太魯閣 · 峽谷的美術：北邊一整面灰白的大理石岩壁（褶皺的岩紋、裂縫、岩縫裡的小樹、崖頂的森林、遠方的山），
// 從西到東：錐麓斷崖（垂直的絕壁，半腰一條細細的古道）、中橫公路的隧道口和紅色鋼橋、燕子口（岩壁上一個個壺穴、燕子飛進飛出）、
// 長春祠（蓋在岩壁半腰的祠，旁邊的瀑布一路流進立霧溪）；岩壁下藍綠色的立霧溪（會流）、溪上的長春祠觀景台、南岸步道（石欄杆、
// 燕子口的石椅、安全帽箱、解說牌）、中橫公路（每隔一陣子一台遊覽車開過來、轉上鋼橋、開進隧道；也有小客車從隧道開出來）；
// 公路南邊往下是砂卡礑步道（貼著岩壁的步道、清澈的藍綠色溪水、大理石大石頭、對岸的森林）；東邊是太魯閣遊客中心、涼亭、
// 小吃攤（小米麻糬、竹筒飯、馬告香腸）、太魯閣牌樓、客運站、太魯閣族的織布展示。最後組成 CityScene 用的 TAROKO。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { DECK_SEAT_X, DECK_SEAT_Y, PAVILION_SEAT_Y, ROCK_SEATS, STALLS, SWALLOW_SEAT_X, SWALLOW_SEAT_Y, TAROKO_SEATS, TAROKO_SHOPS, TK } from './taroko';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, text, glow, cached, blit, drawBench, drawFoodCart, drawLamp, zebra } from './cityArt';

const W = TK.W * T;
const H = TK.H * T;
const RIVER = '#6cb8b2';
const RIVER_DEEP = '#3f8e94';
const STREAM = '#43c4c0';
const STREAM_DEEP = '#2296a6';
const PAVE = '#cfc8b8';
const PAVE_JOINT = '#b9b1a0';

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
      px(c, joint, Math.round(x), Math.round(y), 1, Math.round(size * 0.75));
      if (rand() < 0.25) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.08)', Math.round(x) + 1, Math.round(y) + 1, size - 1, Math.round(size * 0.75) - 1);
    }
  }
}

function asphalt(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, '#565a61', x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
  const dots = Math.floor((x1 - x0) * (y1 - y0) * 4);
  for (let i = 0; i < dots; i += 1) px(c, rand() < 0.5 ? '#4c5057' : '#62666e', Math.floor(x0 * T + rand() * (x1 - x0) * T), Math.floor(y0 * T + rand() * (y1 - y0) * T), 2, 1);
}

// 白色大理石的大石頭（有一條條褶皺的岩紋）
function marbleRock(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rand: () => number, wet = false): void {
  blob(c, x + 1, y + ry * 0.5, rx, ry * 0.55, 'rgba(0,0,0,0.18)');
  blob(c, x, y, rx, ry, wet ? '#c9cdcc' : '#dcd9d1');
  blob(c, x - rx * 0.15, y - ry * 0.3, rx * 0.75, ry * 0.55, wet ? '#e2e6e4' : '#f0ede6');
  c.save();
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = 'rgba(110,108,104,0.45)';
  c.lineWidth = 1;
  const ph = rand() * 6;
  for (let k = -2; k <= 2; k += 1) {
    c.beginPath();
    for (let xx = -rx; xx <= rx; xx += 2) c.lineTo(x + xx, y + k * ry * 0.4 + Math.sin(xx * 0.25 + ph) * ry * 0.18);
    c.stroke();
  }
  c.restore();
  px(c, 'rgba(0,0,0,0.15)', Math.round(x - rx * 0.8), Math.round(y + ry * 0.7), Math.round(rx * 1.6), 1);
}

// ── 岩壁的頂（格）：錐麓斷崖最高，往東慢慢變低、變成長滿樹的山 ──
const SKY_KP: [number, number][] = [
  [0, 0.4],
  [4, 0.2],
  [8.6, 0.6],
  [10.6, 1.9],
  [15, 1.5],
  [21, 2.1],
  [26.4, 1.7],
  [30, 2.6],
  [36, 2.3],
  [40, 3.4],
  [45, 4.6],
  [50, 4.1],
  [56, 4.9],
];
function cliffTop(x: number): number {
  let k = 0;
  while (k < SKY_KP.length - 2 && (SKY_KP[k + 1]?.[0] ?? 0) < x) k += 1;
  const a = SKY_KP[k] ?? [0, 0];
  const b = SKY_KP[k + 1] ?? a;
  const t = Math.min(1, Math.max(0, (x - a[0]) / Math.max(0.01, b[0] - a[0])));
  const s = t * t * (3 - 2 * t);
  return Math.max(0.05, a[1] + (b[1] - a[1]) * s + 0.22 * Math.sin(x * 1.3) + 0.14 * Math.sin(x * 3.1 + 1));
}

// ── 地面（畫一次）──
function paintSky(c: CanvasRenderingContext2D, rand: () => number): void {
  const sky = c.createLinearGradient(0, 0, 0, 5 * T);
  sky.addColorStop(0, '#86bfe6');
  sky.addColorStop(1, '#d9eef6');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, 6 * T);
  // 遠方的中央山脈（淡藍）、近一點的山（藍綠），只露在東邊比較低的地方
  const ridge = (base: number, amp: number, col: string, seed: number) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 6 * T);
    for (let x = 0; x <= W; x += 6) c.lineTo(x, base - amp * (0.55 + 0.45 * Math.sin(x * 0.011 + seed) * Math.cos(x * 0.029 + seed * 2)) - Math.abs(Math.sin(x * 0.05 + seed)) * amp * 0.25);
    c.lineTo(W, 6 * T);
    c.closePath();
    c.fill();
  };
  ridge(2.6 * T, 26, '#aebfcc', 0.4);
  for (let i = 0; i < 26; i += 1) blob(c, 30 * T + rand() * 26 * T, 2.6 * T + rand() * 8, 14 + rand() * 20, 2 + rand() * 2, 'rgba(255,255,255,0.45)');
  ridge(3.8 * T, 28, '#7f9d93', 2.1);
  // 雲
  for (const [cx, cy, s] of [[19, 0.7, 1], [44, 1.1, 1.3], [52, 0.5, 0.8]] as const) {
    for (let k = 0; k < 5; k += 1) blob(c, cx * T + (k - 2) * 9 * s, cy * T + Math.abs(k - 2) * 2, 10 * s, 5 * s, 'rgba(255,255,255,0.85)');
  }
}

function cliffPath(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.moveTo(0, TK.river.y0 * T);
  for (let x = 0; x <= W; x += 4) c.lineTo(x, cliffTop(x / T) * T);
  c.lineTo(W, TK.river.y0 * T);
  c.closePath();
}

function paintCliff(c: CanvasRenderingContext2D, rand: () => number): void {
  const ry = TK.river.y0 * T;
  c.save();
  cliffPath(c);
  c.clip();
  const g = c.createLinearGradient(0, 0, 0, ry);
  g.addColorStop(0, '#ecebe5');
  g.addColorStop(0.55, '#d3d0c7');
  g.addColorStop(1, '#a9a69c');
  c.fillStyle = g;
  c.fillRect(0, 0, W, ry);
  // 東邊比較低的山：岩壁慢慢被森林蓋住
  const eg = c.createLinearGradient(38 * T, 0, 48 * T, 0);
  eg.addColorStop(0, 'rgba(70,110,70,0)');
  eg.addColorStop(1, 'rgba(70,110,70,0.75)');
  c.fillStyle = eg;
  c.fillRect(38 * T, 0, W - 38 * T, ry);
  // 一條條直的凹凸（立體感）
  for (let i = 0; i < 170; i += 1) {
    const x = rand() * W;
    const w = 4 + rand() * 20;
    const top = cliffTop(x / T) * T;
    c.fillStyle = rand() < 0.55 ? `rgba(70,70,80,${0.05 + rand() * 0.09})` : `rgba(255,255,255,${0.06 + rand() * 0.1})`;
    c.fillRect(Math.round(x), Math.round(top + rand() * 20), Math.round(w), Math.round(ry - top));
  }
  // 錐麓斷崖：更陡、更深的直條
  for (let x = 0; x < 10 * T; x += 3 + Math.floor(rand() * 5)) px(c, rand() < 0.5 ? 'rgba(60,60,66,0.14)' : 'rgba(255,255,255,0.12)', x, cliffTop(x / T) * T, 1 + Math.floor(rand() * 2), ry);
  // 大理石褶皺的岩紋（一條條彎彎曲曲、斜斜的白線和灰線）
  for (let k = 0; k < 95; k += 1) {
    const x0 = rand() * W - 40;
    const len = 60 + rand() * 260;
    const y0 = 2 * T + rand() * (ry - 2 * T);
    const amp = 3 + rand() * 11;
    const fr = 0.012 + rand() * 0.035;
    const ph = rand() * 6;
    const slope = (rand() - 0.5) * 0.35;
    const r = rand();
    c.strokeStyle = r < 0.4 ? 'rgba(98,95,90,0.32)' : r < 0.8 ? 'rgba(252,250,245,0.6)' : 'rgba(150,140,120,0.3)';
    c.lineWidth = rand() < 0.3 ? 2 : 1;
    c.beginPath();
    for (let x = 0; x <= len; x += 3) c.lineTo(x0 + x, y0 + Math.sin(x * fr + ph) * amp + x * slope);
    c.stroke();
  }
  // 裂縫
  c.strokeStyle = 'rgba(64,62,60,0.5)';
  c.lineWidth = 1;
  for (let k = 0; k < 80; k += 1) {
    let x = rand() * W;
    let y = cliffTop(x / T) * T + rand() * (ry - cliffTop(x / T) * T);
    c.beginPath();
    c.moveTo(x, y);
    const n = 4 + Math.floor(rand() * 8);
    for (let s = 0; s < n; s += 1) {
      x += (rand() - 0.5) * 6;
      y += 4 + rand() * 6;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  // 岩棚（一條短短的陰影，上面亮一點）
  for (let k = 0; k < 70; k += 1) {
    const x = Math.round(rand() * W);
    const y = Math.round(cliffTop(x / T) * T + 10 + rand() * (ry - cliffTop(x / T) * T - 14));
    const w = 6 + Math.floor(rand() * 22);
    px(c, 'rgba(255,255,255,0.4)', x, y - 1, w, 1);
    px(c, 'rgba(50,48,46,0.35)', x + 1, y, w, 2);
  }
  // 岩縫裡長出來的小樹、草
  for (let k = 0; k < 230; k += 1) {
    const x = rand() * W;
    const top = cliffTop(x / T) * T;
    const depth = Math.pow(rand(), 2.2) * (ry - top);
    const y = top + depth;
    const sz = 2 + rand() * (depth < 30 ? 5 : 3);
    const col = ['#4d7a45', '#5f8f50', '#3f6a3c', '#76a35e'][Math.floor(rand() * 4)] ?? '#4d7a45';
    blob(c, x, y, sz, sz * 0.8, col);
    if (rand() < 0.4) blob(c, x + sz * 0.8, y + 1, sz * 0.7, sz * 0.6, '#3a6236');
  }
  // 溪邊的岩壁底：濕濕的深色
  const wg = c.createLinearGradient(0, ry - 16, 0, ry);
  wg.addColorStop(0, 'rgba(40,60,62,0)');
  wg.addColorStop(1, 'rgba(40,60,62,0.4)');
  c.fillStyle = wg;
  c.fillRect(0, ry - 16, W, 16);
  c.restore();

  // 崖頂的森林（一團團的樹、幾棵台灣二葉松）
  for (let x = 0; x < W; x += 3) {
    const top = cliffTop(x / T) * T;
    if (rand() < 0.75) blob(c, x + rand() * 3, top + 1 + rand() * 3, 3 + rand() * 4, 2.5 + rand() * 2.5, rand() < 0.5 ? '#3f6e3e' : '#557f48');
  }
  for (let k = 0; k < 18; k += 1) {
    const x = rand() * W;
    pine(c, x, cliffTop(x / T) * T + 3, 10 + rand() * 8);
  }
}

// 台灣二葉松（崖頂、崖邊）：歪歪的樹幹、一層層扁扁的針葉
function pine(c: CanvasRenderingContext2D, x: number, by: number, h: number): void {
  px(c, '#5a3e26', Math.round(x), Math.round(by - h * 0.7), 2, Math.round(h * 0.7));
  for (let k = 0; k < 3; k += 1) {
    const y = by - h * (0.45 + k * 0.22);
    const w = h * (0.55 - k * 0.12);
    blob(c, x + 1 + (k % 2 ? 2 : -2), y, w, 2.4, k % 2 ? '#2f5a36' : '#3c6b40');
  }
}

// 錐麓古道：斷崖半腰一條細細的步道（上面的岩壁凸出來，影子很深），兩個健行的人
function paintZhuiluTrail(c: CanvasRenderingContext2D): void {
  const yAt = (x: number) => (4.3 + x * 0.06 + Math.sin(x * 0.9) * 0.12) * T;
  for (let x = 4; x < 9.8 * T; x += 2) {
    const y = Math.round(yAt(x / T));
    px(c, 'rgba(40,40,44,0.6)', x, y - 3, 2, 3);
    px(c, '#e8e2d4', x, y, 2, 2);
    px(c, 'rgba(0,0,0,0.25)', x, y + 2, 2, 1);
    if (x % 8 === 0) px(c, '#6a5a48', x, y - 2, 1, 2);
  }
  for (const hx of [3.6, 4.3]) {
    const x = Math.round(hx * T);
    const y = Math.round(yAt(hx));
    px(c, hx < 4 ? '#e25a4a' : '#3b82f6', x, y - 4, 2, 3);
    px(c, '#f2c9a0', x, y - 5, 2, 1);
  }
}

// 燕子口：岩壁上的壺穴（河水帶著石頭打轉磨出來的洞，地殼抬升後掛在岩壁上）
const HOLES: [number, number, number][] = (() => {
  const rand = seeded(4040);
  const out: [number, number, number][] = [];
  for (let k = 0; k < 30; k += 1) out.push([TK.yanzikou.x0 + 0.6 + rand() * (TK.yanzikou.x1 - TK.yanzikou.x0 - 1.2), 4.6 + rand() * 7.2, 2 + rand() * 5]);
  return out;
})();
function paintHoles(c: CanvasRenderingContext2D): void {
  for (const [hx, hy, r] of HOLES) {
    const x = hx * T;
    const y = hy * T;
    px(c, 'rgba(70,70,70,0.14)', Math.round(x - r * 0.4), Math.round(y + r * 0.6), Math.round(r * 0.8), Math.round(r * 3));
    blob(c, x, y + 1, r * 1.15, r * 0.95, 'rgba(255,255,255,0.55)');
    const g = c.createRadialGradient(x, y + r * 0.2, 0, x, y, r);
    g.addColorStop(0, '#141414');
    g.addColorStop(0.7, '#36332e');
    g.addColorStop(1, '#5e5950');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.82, 0, 0, Math.PI * 2);
    c.fill();
    px(c, 'rgba(40,38,34,0.5)', Math.round(x - r), Math.round(y - r * 0.85), Math.round(r * 2), 1);
  }
}

// 中橫公路的隧道口（岩壁上一個圓拱的洞，水泥洞門，裡面暗暗的、一排橘色的燈）
const PORTAL_BOTTOM = TK.river.y0 * T;
const PORTAL_TOP = PORTAL_BOTTOM - TK.portal.h * T;
const PORTAL_X0 = (TK.portal.x - TK.portal.w / 2) * T;
const PORTAL_X1 = (TK.portal.x + TK.portal.w / 2) * T;
function portalPath(c: CanvasRenderingContext2D, grow: number): void {
  const r = (PORTAL_X1 - PORTAL_X0) / 2 + grow;
  const cx = (PORTAL_X0 + PORTAL_X1) / 2;
  c.beginPath();
  c.moveTo(cx - r, PORTAL_BOTTOM);
  c.lineTo(cx - r, PORTAL_TOP + r - grow);
  c.arc(cx, PORTAL_TOP + r - grow, r, Math.PI, 0);
  c.lineTo(cx + r, PORTAL_BOTTOM);
  c.closePath();
}
function paintPortal(c: CanvasRenderingContext2D): void {
  const cx = (PORTAL_X0 + PORTAL_X1) / 2;
  // 洞門：一塊方方的水泥牆
  px(c, '#a8a398', PORTAL_X0 - 10, PORTAL_TOP - 10, PORTAL_X1 - PORTAL_X0 + 20, PORTAL_BOTTOM - PORTAL_TOP + 10);
  px(c, '#c4bfb4', PORTAL_X0 - 10, PORTAL_TOP - 10, PORTAL_X1 - PORTAL_X0 + 20, 3);
  for (let y = PORTAL_TOP - 4; y < PORTAL_BOTTOM; y += 6) px(c, 'rgba(0,0,0,0.08)', PORTAL_X0 - 10, y, PORTAL_X1 - PORTAL_X0 + 20, 1);
  c.fillStyle = '#d8d3c8';
  portalPath(c, 3);
  c.fill();
  const g = c.createLinearGradient(0, PORTAL_TOP, 0, PORTAL_BOTTOM);
  g.addColorStop(0, '#08090b');
  g.addColorStop(1, '#25272b');
  c.fillStyle = g;
  portalPath(c, 0);
  c.fill();
  // 裡面的路面、中線
  c.fillStyle = '#34373c';
  c.beginPath();
  c.moveTo(PORTAL_X0 + 2, PORTAL_BOTTOM);
  c.lineTo(cx - 5, PORTAL_BOTTOM - 14);
  c.lineTo(cx + 5, PORTAL_BOTTOM - 14);
  c.lineTo(PORTAL_X1 - 2, PORTAL_BOTTOM);
  c.closePath();
  c.fill();
  px(c, '#c9a63a', cx, PORTAL_BOTTOM - 12, 1, 12);
  // 隧道的燈（白天也亮著）
  for (let k = 0; k < 4; k += 1) {
    const t = k / 4;
    px(c, '#f0a848', Math.round(cx - 12 + t * 8), Math.round(PORTAL_TOP + 12 + t * 6), 2, 1);
    px(c, '#f0a848', Math.round(cx + 11 - t * 8), Math.round(PORTAL_TOP + 12 + t * 6), 2, 1);
  }
  // 洞門上的小牌子
  px(c, '#2f5a46', cx - 9, PORTAL_TOP - 8, 18, 6);
  px(c, '#f4efe2', cx - 7, PORTAL_TOP - 6, 14, 1);
  px(c, '#f4efe2', cx - 5, PORTAL_TOP - 4, 10, 1);
}

function paintRiver(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = TK.river.y0 * T;
  const y1 = TK.river.y1 * T;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, RIVER_DEEP);
  g.addColorStop(0.5, RIVER);
  g.addColorStop(1, '#7cc4bc');
  c.fillStyle = g;
  c.fillRect(0, y0, W, y1 - y0);
  for (let i = 0; i < 420; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(20,70,70,0.14)', Math.floor(rand() * W), Math.floor(y0 + rand() * (y1 - y0)), 3 + Math.floor(rand() * 7), 1);
  // 岩壁的倒影
  px(c, 'rgba(230,230,225,0.12)', 0, y0, W, 6);
  // 溪裡的白色大理石
  for (const [x, y, r] of [[2, 14.2, 6], [7.4, 13.4, 5], [16, 15, 4], [23.6, 13.5, 6], [26.4, 14.8, 4], [38, 13.3, 5], [41.6, 14.9, 7], [47, 13.6, 4], [51.4, 14.6, 6], [55, 13.4, 4]] as const) marbleRock(c, x * T, y * T, r * 1.3, r * 0.8, rand, true);
}

function paintWalk(c: CanvasRenderingContext2D, rand: () => number): void {
  slabs(c, { x0: 0, y0: TK.walk.y0, x1: TK.W, y1: TK.walk.y1 }, PAVE, PAVE_JOINT, rand, 14);
  // 錐麓斷崖的觀景點：路的西邊盡頭也是步道
  slabs(c, { x0: 0, y0: TK.road.y0, x1: TK.bridge.x0, y1: TK.road.y1 }, PAVE, PAVE_JOINT, rand, 14);
  // 步道和公路之間的路緣石
  px(c, '#e8e4da', TK.bridge.x0 * T, TK.road.y0 * T - 2, W - TK.bridge.x0 * T, 2);
  px(c, '#e8e4da', TK.bridge.x0 * T - 2, TK.road.y0 * T, 2, (TK.road.y1 - TK.road.y0) * T);
  // 落葉、青苔
  for (let i = 0; i < 160; i += 1) px(c, rand() < 0.5 ? 'rgba(90,120,60,0.22)' : 'rgba(150,110,60,0.2)', Math.floor(rand() * W), Math.floor(TK.walk.y0 * T + rand() * (TK.walk.y1 - TK.walk.y0) * T), 2, 1);
}

function paintRoad(c: CanvasRenderingContext2D, rand: () => number): void {
  const b = TK.bridge;
  asphalt(c, b.x0, TK.road.y0, TK.W, TK.road.y1, rand);
  // 轉北上鋼橋（穿過步道、跨過立霧溪）到隧道口
  asphalt(c, b.x0, TK.river.y0, b.x1, TK.road.y0, rand);
  // 從南邊進來的路（牌樓那條）
  asphalt(c, TK.entry.x0, TK.road.y1, TK.entry.x1, TK.H, rand);
  // 雙黃線、白邊線
  const mid = ((TK.road.y0 + TK.road.y1) / 2) * T;
  px(c, '#e0b432', b.x1 * T, mid - 2, W - b.x1 * T, 1);
  px(c, '#e0b432', b.x1 * T, mid + 1, W - b.x1 * T, 1);
  px(c, 'rgba(240,240,240,0.8)', b.x1 * T, TK.road.y0 * T + 2, W - b.x1 * T, 1);
  px(c, 'rgba(240,240,240,0.8)', b.x0 * T, TK.road.y1 * T - 3, TK.entry.x0 * T - b.x0 * T, 1);
  px(c, 'rgba(240,240,240,0.8)', TK.entry.x1 * T, TK.road.y1 * T - 3, W - TK.entry.x1 * T, 1);
  const bx = ((b.x0 + b.x1) / 2) * T;
  px(c, '#e0b432', bx - 2, TK.river.y0 * T + 2, 1, TK.walk.y0 * T - TK.river.y0 * T - 2);
  px(c, '#e0b432', bx + 1, TK.river.y0 * T + 2, 1, TK.walk.y0 * T - TK.river.y0 * T - 2);
  const ex = ((TK.entry.x0 + TK.entry.x1) / 2) * T;
  px(c, '#e0b432', ex - 2, TK.road.y1 * T, 1, H - TK.road.y1 * T);
  px(c, '#e0b432', ex + 1, TK.road.y1 * T, 1, H - TK.road.y1 * T);
  // 步道過馬路的斑馬線（鋼橋口、牌樓南邊往客運站）
  zebra(c, b.x0 + 0.1, TK.walk.y0 + 0.3, b.x1 - 0.1, TK.walk.y1 - 0.3, false);
  zebra(c, TK.entry.x0 + 0.1, 41.3, TK.entry.x1 - 0.1, 42.9, false);
  zebra(c, TK.entry.x0 + 0.1, TK.road.y1 + 0.3, TK.entry.x1 - 0.1, TK.road.y1 + 1.5, false);
  // 鋼橋在水面上的影子
  px(c, 'rgba(10,40,45,0.3)', b.x1 * T, TK.river.y0 * T, 6, (TK.river.y1 - TK.river.y0) * T);
}

// 公路南邊往下的岩壁（砂卡礑溪谷），步道貼著岩壁底，上面的岩石凸出來
function paintWallAndTrail(c: CanvasRenderingContext2D, rand: () => number): void {
  const w = TK.wall;
  const x1 = TK.cleft.x0 * T;
  const g = c.createLinearGradient(0, w.y0 * T, 0, w.y1 * T);
  g.addColorStop(0, '#c3c0b6');
  g.addColorStop(1, '#8d8a80');
  c.fillStyle = g;
  c.fillRect(0, w.y0 * T, x1, (w.y1 - w.y0) * T);
  for (let k = 0; k < 40; k += 1) {
    const y0 = w.y0 * T + rand() * (w.y1 - w.y0) * T;
    const ph = rand() * 6;
    c.strokeStyle = rand() < 0.5 ? 'rgba(250,248,242,0.5)' : 'rgba(90,88,84,0.35)';
    c.lineWidth = 1;
    c.beginPath();
    const xs = rand() * x1;
    for (let x = 0; x < 50 + rand() * 120; x += 3) c.lineTo(xs + x, y0 + Math.sin(x * 0.04 + ph) * 5);
    c.stroke();
  }
  // 垂下來的蕨類、藤蔓
  // 公路邊垂下來的藤蔓
  for (let x = 2; x < x1; x += 3 + Math.floor(rand() * 5)) {
    if (x > TK.stairs.x0 * T - 4 && x < TK.stairs.x1 * T + 4) continue;
    const len = 4 + Math.floor(Math.pow(rand(), 2) * 34);
    for (let y = 0; y < len; y += 2) px(c, y % 4 ? '#4f7f42' : '#6a9a52', x + Math.round(Math.sin(y * 0.3 + x) * 1), w.y0 * T + 3 + y, 2, 2);
  }
  // 岩縫裡的蕨類（一叢叢）
  for (let k = 0; k < 70; k += 1) {
    const x = rand() * x1;
    if (x > TK.stairs.x0 * T - 6 && x < TK.stairs.x1 * T + 6) continue;
    const y = w.y0 * T + 8 + rand() * ((w.y1 - w.y0) * T - 16);
    const dark = ['#3f6a3c', '#355f34'][Math.floor(rand() * 2)] ?? '#3f6a3c';
    blob(c, x, y + 1, 4, 2, 'rgba(40,40,40,0.25)');
    blob(c, x - 2, y - 1, 2.5, 2, dark);
    blob(c, x + 2, y - 1, 2.5, 2, dark);
    blob(c, x, y - 2.5, 2.5, 2, '#5f8f50');
    px(c, '#8ab868', Math.round(x - 1), Math.round(y - 4), 2, 1);
  }
  // 凸出來的岩石的影子（步道在岩壁底下挖進去）
  px(c, 'rgba(30,30,32,0.45)', 0, w.y1 * T - 4, x1, 4);
  // 砂卡礑步道（壓實的土石路，靠岩壁那邊有影子）
  const tr = TK.trail;
  px(c, '#cbbd9f', 0, tr.y0 * T, x1, (tr.y1 - tr.y0) * T);
  for (let i = 0; i < 400; i += 1) px(c, rand() < 0.5 ? '#b9aa8a' : '#ddd0b4', Math.floor(rand() * x1), Math.floor(tr.y0 * T + rand() * (tr.y1 - tr.y0) * T), 2, 1);
  const sg = c.createLinearGradient(0, tr.y0 * T, 0, tr.y0 * T + 12);
  sg.addColorStop(0, 'rgba(40,40,40,0.35)');
  sg.addColorStop(1, 'rgba(40,40,40,0)');
  c.fillStyle = sg;
  c.fillRect(0, tr.y0 * T, x1, 12);
  // 從公路下來的階梯（水泥階梯、兩邊扶手）
  const st = TK.stairs;
  for (let y = w.y0 * T, k = 0; y < w.y1 * T; y += 5, k += 1) {
    px(c, '#d6d1c4', st.x0 * T, y, (st.x1 - st.x0) * T, 3);
    px(c, '#9e998d', st.x0 * T, y + 3, (st.x1 - st.x0) * T, 2);
  }
  px(c, '#7a766c', st.x0 * T - 2, w.y0 * T, 2, (w.y1 - w.y0) * T);
  px(c, '#7a766c', st.x1 * T, w.y0 * T, 2, (w.y1 - w.y0) * T);
}

function paintStream(c: CanvasRenderingContext2D, rand: () => number): void {
  const s = TK.stream;
  const cl = TK.cleft;
  // 溪水：越深越藍
  const g = c.createLinearGradient(0, s.y0 * T, 0, s.y1 * T);
  g.addColorStop(0, '#6fd4cc');
  g.addColorStop(0.35, STREAM);
  g.addColorStop(1, STREAM_DEEP);
  c.fillStyle = g;
  c.fillRect(0, s.y0 * T, cl.x1 * T, (s.y1 - s.y0) * T);
  // 溪轉北，從岩壁裂開的窄峽谷流過公路橋下、步道橋下，流進立霧溪
  const cg = c.createLinearGradient(cl.x0 * T, 0, cl.x1 * T, 0);
  cg.addColorStop(0, '#1f7f8c');
  cg.addColorStop(0.5, STREAM);
  cg.addColorStop(1, '#1f7f8c');
  c.fillStyle = cg;
  c.fillRect(cl.x0 * T, TK.wall.y0 * T, (cl.x1 - cl.x0) * T, (s.y0 - TK.wall.y0) * T);
  // 窄峽谷兩邊的岩壁
  px(c, '#8d8a80', cl.x0 * T - 3, TK.wall.y0 * T, 4, (s.y0 - TK.wall.y0) * T);
  px(c, '#a5a196', cl.x1 * T - 1, TK.wall.y0 * T, 4, (s.y1 - TK.wall.y0) * T + 6);
  // 公路橋下的影子
  px(c, 'rgba(0,0,0,0.35)', cl.x0 * T, TK.wall.y0 * T, (cl.x1 - cl.x0) * T, 10);
  // 清澈的溪底：看得到底下的石頭
  for (let i = 0; i < 140; i += 1) {
    const x = rand() * cl.x0 * T;
    const y = s.y0 * T + 6 + rand() * ((s.y1 - s.y0) * T - 8);
    blob(c, x, y, 2 + rand() * 4, 1 + rand() * 2, rand() < 0.5 ? 'rgba(220,240,235,0.25)' : 'rgba(20,90,100,0.25)');
  }
  // 溪裡的大理石（有的在溪中間、有的靠岸）
  for (const [x, y, r] of [[3, 30.6, 7], [6.4, 31.8, 5], [11.4, 31, 8], [16.2, 30.2, 5], [21, 31.4, 7], [24.8, 29.6, 5], [25.8, 31.8, 6], [28.4, 24.6, 4], [28.6, 30.4, 5]] as const) marbleRock(c, x * T, y * T, r * 1.3, r * 0.85, rand, true);
  // 對岸（南岸）：一排大石頭，再往南是森林
  const by = s.y1 * T;
  px(c, '#5a7a4a', 0, by, cl.x1 * T + 6, H - by);
  for (let i = 0; i < 900; i += 1) px(c, ['#4a6c3e', '#62874f', '#3f5f36', '#6f965a'][Math.floor(rand() * 4)] ?? '#4a6c3e', Math.floor(rand() * (cl.x1 * T + 6)), Math.floor(by + rand() * (H - by)), 2, 2);
  for (let x = 4; x < cl.x1 * T; x += 13 + rand() * 10) marbleRock(c, x, by + 4 + rand() * 6, 9 + rand() * 7, 5 + rand() * 3, rand);
  // 岸邊的白色浪花線
  for (let x = 0; x < cl.x1 * T; x += 5) px(c, 'rgba(255,255,255,0.4)', x, by - 2 + Math.round(Math.sin(x * 0.2) * 1), 4, 1);
}

function paintEast(c: CanvasRenderingContext2D, rand: () => number): void {
  const x0 = TK.east.x0;
  // 草地
  px(c, '#76a456', x0 * T, TK.road.y1 * T, W - x0 * T, H - TK.road.y1 * T);
  for (let i = 0; i < 1100; i += 1) px(c, ['#6a984c', '#82b062', '#5e8c44', '#8dba6a'][Math.floor(rand() * 4)] ?? '#6a984c', Math.floor(x0 * T + rand() * (W - x0 * T)), Math.floor(TK.road.y1 * T + rand() * (H - TK.road.y1 * T)), 2, 2);
  // 遊客中心前的人行道、廣場（淺色花崗岩）、往涼亭的小路
  slabs(c, { x0, y0: TK.road.y1, x1: TK.entry.x0, y1: 22.6 }, PAVE, PAVE_JOINT, rand, 12);
  slabs(c, { x0: TK.entry.x1, y0: TK.road.y1, x1: TK.W, y1: 22.6 }, PAVE, PAVE_JOINT, rand, 12);
  slabs(c, { x0, y0: TK.visitor.line, x1: TK.entry.x0, y1: 29 }, '#ddd6c6', '#c8c0ae', rand, 12);
  slabs(c, { x0: 35, y0: 29, x1: 40.2, y1: 33.6 }, '#ddd6c6', '#c8c0ae', rand, 12);
  slabs(c, { x0, y0: 33.6, x1: TK.entry.x0, y1: TK.H }, '#ddd6c6', '#c8c0ae', rand, 12);
  slabs(c, { x0: 44.4, y0: 22.6, x1: TK.entry.x0, y1: 33.6 }, '#ddd6c6', '#c8c0ae', rand, 12);
  // 客運站那邊的人行道
  slabs(c, { x0: TK.entry.x1, y0: 37.4, x1: TK.W, y1: TK.H }, PAVE, PAVE_JOINT, rand, 12);
  slabs(c, { x0: TK.entry.x1, y0: 22.6, x1: TK.entry.x1 + 1.2, y1: 37.4 }, PAVE, PAVE_JOINT, rand, 12);
  // 花圃
  for (const [fx, fy, fw, fh] of [[30.4, 29.6, 3.8, 3.4], [41, 29.6, 3, 3.4]] as const) {
    px(c, '#8a6a46', fx * T, fy * T, fw * T, fh * T);
    px(c, '#6a9a4a', fx * T + 2, fy * T + 2, fw * T - 4, fh * T - 4);
    for (let i = 0; i < 40; i += 1) px(c, ['#f2c94c', '#e8605a', '#f4f1e8', '#c890e0'][Math.floor(rand() * 4)] ?? '#f2c94c', Math.floor(fx * T + 3 + rand() * (fw * T - 6)), Math.floor(fy * T + 3 + rand() * (fh * T - 6)), 2, 2);
  }
}

export function paintTarokoGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1960);
  paintSky(c, rand);
  paintCliff(c, rand);
  paintZhuiluTrail(c);
  paintHoles(c);
  paintPortal(c);
  paintRiver(c, rand);
  paintWalk(c, rand);
  paintEast(c, rand);
  paintRoad(c, rand);
  paintWallAndTrail(c, rand);
  paintStream(c, rand);
  // 長春祠觀景台：木棧板伸到溪上
  const dk = TK.deck;
  px(c, 'rgba(10,40,45,0.3)', dk.x0 * T + 3, dk.y0 * T + 4, (dk.x1 - dk.x0) * T, (TK.river.y1 - dk.y0) * T);
  px(c, '#a6784a', dk.x0 * T, dk.y0 * T, (dk.x1 - dk.x0) * T, (TK.river.y1 - dk.y0) * T);
  for (let y = dk.y0 * T; y < TK.river.y1 * T; y += 4) px(c, '#8a6038', dk.x0 * T, y + 3, (dk.x1 - dk.x0) * T, 1);
  for (let x = dk.x0 * T + 12; x < dk.x1 * T; x += 24) px(c, '#8a6038', x, dk.y0 * T, 1, (TK.river.y1 - dk.y0) * T);
  // 步道過砂卡礑溪的小橋（橋面跟步道一樣，兩邊矮牆）
  px(c, '#b5ae9e', TK.cleft.x0 * T, TK.walk.y1 * T - 2, (TK.cleft.x1 - TK.cleft.x0) * T, 2);
}

// ── 會動的：車燈要在晚上加亮（每一幀先清掉，再由車放進來）──
const lights: CityDef['lights'] = [];
let staticLights = 0;

// 地圖外面接著畫（不然會露出底色）：左右兩邊把岩壁、立霧溪、步道、公路、砂卡礑溪谷／草地接著延伸出去，
// 上面是天空，下面是森林和廣場；圖案用固定的種子算（每一幀一樣），晚上自己乘上跟地圖一樣的夜色
const OUT_M = 26 * T;
function outsideCliff(c: CanvasRenderingContext2D, x0: number, x1: number, top: number, rand: () => number, green: boolean): void {
  const ry = TK.river.y0 * T;
  const g = c.createLinearGradient(0, top, 0, ry);
  g.addColorStop(0, '#ecebe5');
  g.addColorStop(0.55, '#d3d0c7');
  g.addColorStop(1, '#a9a69c');
  c.fillStyle = g;
  c.fillRect(x0, top, x1 - x0, ry - top);
  if (green) {
    c.fillStyle = 'rgba(70,110,70,0.75)';
    c.fillRect(x0, top, x1 - x0, ry - top);
  }
  const w = x1 - x0;
  for (let i = 0; i < 70; i += 1) {
    const x = x0 + rand() * w;
    c.fillStyle = rand() < 0.55 ? 'rgba(70,70,80,0.1)' : 'rgba(255,255,255,0.12)';
    c.fillRect(Math.round(x), Math.round(top + rand() * 20), Math.round(4 + rand() * 18), Math.round(ry - top));
  }
  c.lineWidth = 1;
  for (let k = 0; k < 40; k += 1) {
    const sx = x0 + rand() * w - 30;
    const y0 = top + 20 + rand() * (ry - top - 20);
    const ph = rand() * 6;
    c.strokeStyle = rand() < 0.5 ? 'rgba(98,95,90,0.3)' : 'rgba(252,250,245,0.55)';
    c.beginPath();
    for (let x = 0; x < 60 + rand() * 160; x += 3) c.lineTo(sx + x, y0 + Math.sin(x * 0.03 + ph) * 7 + x * 0.1);
    c.stroke();
  }
  for (let k = 0; k < 90; k += 1) {
    const x = x0 + rand() * w;
    const y = top + Math.pow(rand(), 2) * (ry - top);
    const sz = 2 + rand() * 4;
    blob(c, x, y, sz, sz * 0.8, ['#4d7a45', '#5f8f50', '#3f6a3c', '#76a35e'][Math.floor(rand() * 4)] ?? '#4d7a45');
  }
  // 崖頂一排樹
  for (let x = x0; x < x1; x += 3) blob(c, x + rand() * 3, top + 2 + rand() * 3, 3 + rand() * 4, 3 + rand() * 2, rand() < 0.5 ? '#3f6e3e' : '#557f48');
  const wg = c.createLinearGradient(0, ry - 16, 0, ry);
  wg.addColorStop(0, 'rgba(40,60,62,0)');
  wg.addColorStop(1, 'rgba(40,60,62,0.4)');
  c.fillStyle = wg;
  c.fillRect(x0, ry - 16, w, 16);
}
function outsideRiverWalk(c: CanvasRenderingContext2D, x0: number, x1: number, rand: () => number, road: boolean): void {
  const w = x1 - x0;
  const y0 = TK.river.y0 * T;
  const y1 = TK.river.y1 * T;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, RIVER_DEEP);
  g.addColorStop(0.5, RIVER);
  g.addColorStop(1, '#7cc4bc');
  c.fillStyle = g;
  c.fillRect(x0, y0, w, y1 - y0);
  for (let i = 0; i < 80; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(20,70,70,0.14)', Math.floor(x0 + rand() * w), Math.floor(y0 + rand() * (y1 - y0)), 3 + Math.floor(rand() * 7), 1);
  for (let i = 0; i < 3; i += 1) marbleRock(c, x0 + rand() * w, y0 + 10 + rand() * 26, 5 + rand() * 4, 3 + rand() * 2, rand, true);
  // 步道（石板、欄杆）
  const wy0 = TK.walk.y0 * T;
  const wy1 = (road ? TK.road.y0 : TK.road.y1) * T;
  c.fillStyle = PAVE;
  c.fillRect(x0, wy0, w, wy1 - wy0);
  c.fillStyle = PAVE_JOINT;
  for (let y = wy0; y < wy1; y += 10) c.fillRect(x0, y, w, 1);
  for (let y = wy0, row = 0; y < wy1; y += 10, row += 1) for (let x = x0 + (row % 2) * 7; x < x1; x += 14) c.fillRect(x, y, 1, 10);
  px(c, '#ece8de', x0, wy0 - 7, w, 3);
  for (let x = Math.ceil(x0 / 12) * 12; x < x1; x += 12) px(c, '#d8d3c8', x, wy0 - 6, 3, 9);
  if (road) {
    const ry0 = TK.road.y0 * T;
    const ry1 = TK.road.y1 * T;
    px(c, '#565a61', x0, ry0, w, ry1 - ry0);
    for (let i = 0; i < 120; i += 1) px(c, rand() < 0.5 ? '#4c5057' : '#62666e', Math.floor(x0 + rand() * w), Math.floor(ry0 + rand() * (ry1 - ry0)), 2, 1);
    const mid = (ry0 + ry1) / 2;
    px(c, '#e0b432', x0, mid - 2, w, 1);
    px(c, '#e0b432', x0, mid + 1, w, 1);
    px(c, 'rgba(240,240,240,0.8)', x0, ry0 + 2, w, 1);
    px(c, 'rgba(240,240,240,0.8)', x0, ry1 - 3, w, 1);
    px(c, '#e8e4da', x0, ry0 - 2, w, 2);
  }
}
function outsideForest(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, '#4f7a42', x0, y0, x1 - x0, y1 - y0);
  const n = Math.floor(((x1 - x0) * (y1 - y0)) / 160);
  for (let i = 0; i < n; i += 1) px(c, ['#4a6c3e', '#62874f', '#3f5f36', '#6f965a'][Math.floor(rand() * 4)] ?? '#4a6c3e', Math.floor(x0 + rand() * (x1 - x0)), Math.floor(y0 + rand() * (y1 - y0)), 2, 2);
  // 樹冠（從上往下畫，下面的蓋住上面的）
  for (let y = y0 + 10; y < y1 + 20; y += 18) {
    for (let x = x0 + rand() * 20; x < x1; x += 30 + rand() * 14) drawTree(c, (x + rand() * 8) / T, y / T, Math.floor(rand() * 9));
  }
}
function drawOutside(c: CanvasRenderingContext2D, d: DrawCtx): void {
  lights.length = staticLights;
  const rand = seeded(8086);
  const far = 3000;
  const M = OUT_M;
  const ry = TK.river.y0 * T;
  // 天空（整個上面）
  const sky = c.createLinearGradient(0, -M, 0, 5 * T);
  sky.addColorStop(0, '#5fa6dc');
  sky.addColorStop(1, '#d9eef6');
  c.fillStyle = sky;
  c.fillRect(-far, -far, W + far * 2, far);
  c.fillRect(W, 0, far, 6 * T);
  // 遠山（東邊外面看得到）
  c.fillStyle = '#7f9d93';
  c.beginPath();
  c.moveTo(W, 6 * T);
  for (let x = W; x <= W + M; x += 6) c.lineTo(x, 3.6 * T - 20 * (0.5 + 0.5 * Math.sin(x * 0.012) * Math.cos(x * 0.031)));
  c.lineTo(W + M, 6 * T);
  c.closePath();
  c.fill();
  // 左：錐麓斷崖接著往西（很高，蓋過畫面上緣）；右：比較低、長滿樹的山
  outsideCliff(c, -M, 0, 0, rand, false);
  outsideCliff(c, W, W + M, 4.6 * T, rand, true);
  outsideRiverWalk(c, -M, 0, rand, false);
  outsideRiverWalk(c, W, W + M, rand, true);
  // 左：公路南邊的岩壁、砂卡礑步道、溪、對岸森林
  const wy0 = TK.wall.y0 * T;
  const wg = c.createLinearGradient(0, wy0, 0, TK.wall.y1 * T);
  wg.addColorStop(0, '#c3c0b6');
  wg.addColorStop(1, '#8d8a80');
  c.fillStyle = wg;
  c.fillRect(-M, wy0, M, (TK.wall.y1 - TK.wall.y0) * T);
  for (let x = -M; x < 0; x += 4 + Math.floor(rand() * 4)) {
    const len = 4 + Math.floor(Math.pow(rand(), 2) * 30);
    for (let y = 0; y < len; y += 2) px(c, y % 4 ? '#4f7f42' : '#6a9a52', x, wy0 + 3 + y, 2, 2);
  }
  px(c, 'rgba(30,30,32,0.45)', -M, TK.wall.y1 * T - 4, M, 4);
  px(c, '#cbbd9f', -M, TK.trail.y0 * T, M, (TK.trail.y1 - TK.trail.y0) * T);
  for (let i = 0; i < 120; i += 1) px(c, rand() < 0.5 ? '#b9aa8a' : '#ddd0b4', Math.floor(-M + rand() * M), Math.floor(TK.trail.y0 * T + rand() * (TK.trail.y1 - TK.trail.y0) * T), 2, 1);
  const sg = c.createLinearGradient(0, TK.stream.y0 * T, 0, TK.stream.y1 * T);
  sg.addColorStop(0, '#6fd4cc');
  sg.addColorStop(0.35, STREAM);
  sg.addColorStop(1, STREAM_DEEP);
  c.fillStyle = sg;
  c.fillRect(-M, TK.stream.y0 * T, M, (TK.stream.y1 - TK.stream.y0) * T);
  for (let i = 0; i < 4; i += 1) marbleRock(c, -M + rand() * M, (TK.stream.y0 + 1.2 + rand() * 2.8) * T, 8 + rand() * 6, 5 + rand() * 2, rand, true);
  for (let x = -M + 4; x < 0; x += 14 + rand() * 8) marbleRock(c, x, TK.stream.y1 * T + 5, 9 + rand() * 5, 5 + rand() * 2, rand);
  outsideForest(c, -M, TK.stream.y1 * T + 10, 0, H + M, rand);
  // 右：遊客中心那邊的草地、人行道、樹
  px(c, '#76a456', W, TK.road.y1 * T, M, H + M - TK.road.y1 * T);
  for (let i = 0; i < 500; i += 1) px(c, ['#6a984c', '#82b062', '#5e8c44', '#8dba6a'][Math.floor(rand() * 4)] ?? '#6a984c', Math.floor(W + rand() * M), Math.floor(TK.road.y1 * T + rand() * (H + M - TK.road.y1 * T)), 2, 2);
  px(c, PAVE, W, TK.road.y1 * T, M, (22.6 - TK.road.y1) * T);
  px(c, PAVE, W, 37.4 * T, 3 * T, H + M - 37.4 * T);
  for (let k = 0; k < 14; k += 1) drawTree(c, (W + 3.5 * T + rand() * (M - 4 * T)) / T, 24 + rand() * 30, k);
  // 下：森林（西）、廣場、進來的路、人行道（東）
  outsideForest(c, 0, H, TK.east.x0 * T, H + M, rand);
  px(c, '#ddd6c6', TK.east.x0 * T, H, (TK.entry.x0 - TK.east.x0) * T, M);
  for (let y = H; y < H + M; y += 9) px(c, '#c8c0ae', TK.east.x0 * T, y, (TK.entry.x0 - TK.east.x0) * T, 1);
  px(c, '#565a61', TK.entry.x0 * T, H, (TK.entry.x1 - TK.entry.x0) * T, M);
  const ex = ((TK.entry.x0 + TK.entry.x1) / 2) * T;
  px(c, '#e0b432', ex - 2, H, 1, M);
  px(c, '#e0b432', ex + 1, H, 1, M);
  px(c, PAVE, TK.entry.x1 * T, H, W - TK.entry.x1 * T, M);
  for (let y = H; y < H + M; y += 9) px(c, PAVE_JOINT, TK.entry.x1 * T, y, W - TK.entry.x1 * T, 1);
  // 再外面：慢慢收進深色的森林／天空
  const edge = (x0: number, y0: number, x1: number, y1: number, horizontal: boolean, toLow: boolean) => {
    const gg = horizontal ? c.createLinearGradient(toLow ? x0 : x1, 0, toLow ? x1 : x0, 0) : c.createLinearGradient(0, y0, 0, y1);
    gg.addColorStop(0, 'rgba(47,74,50,0)');
    gg.addColorStop(1, 'rgba(47,74,50,1)');
    c.fillStyle = gg;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  };
  edge(-M, ry, -M + 6 * T, H + M, true, false);
  edge(W + M - 6 * T, ry, W + M, H + M, true, true);
  edge(-M, H + M - 6 * T, W + M, H + M, false, true);
  c.fillStyle = '#2f4a32';
  c.fillRect(-far, H + M, W + far * 2, far);
  c.fillRect(-far, ry, far - M, H + M - ry);
  c.fillRect(W + M, ry, far - M, H + M - ry);
  c.fillStyle = '#c9c6bc';
  c.fillRect(-far, -M, far - M, ry + M);
  c.fillStyle = 'rgba(70,110,70,1)';
  c.fillRect(W + M, 4.6 * T, far - M, ry - 4.6 * T);
  // 晚上：地圖外面也調暗（地圖裡面 CityScene 會自己調）
  if (d.night) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#5f6a9c';
    c.beginPath();
    c.rect(-far, -far, W + far * 2, H + far * 2);
    c.rect(0, 0, W, H);
    c.fill('evenodd');
    c.restore();
  }
}

// 溪水在流：立霧溪往東、砂卡礑溪往東再轉北，水面一條條亮線往下游跑；石頭旁邊有白色的水花
function drawWater(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  const ry0 = TK.river.y0 * T;
  const ry1 = TK.river.y1 * T;
  for (let i = 0; i < 70; i += 1) {
    const y = ry0 + 3 + (((i * 37) % 97) / 97) * (ry1 - ry0 - 6);
    const x = (((i * 131 + s * (16 + (i % 5) * 4)) % (W + 30)) + W + 30) % (W + 30) - 15;
    px(c, `rgba(240,255,252,${0.25 + 0.2 * Math.sin(s * 1.6 + i)})`, Math.round(x), Math.round(y), 5 + (i % 4) * 3, 1);
  }
  const st = TK.stream;
  const sx1 = TK.cleft.x1 * T;
  for (let i = 0; i < 45; i += 1) {
    const y = st.y0 * T + 3 + (((i * 53) % 89) / 89) * ((st.y1 - st.y0) * T - 6);
    const x = (((i * 97 + s * (11 + (i % 4) * 3)) % (sx1 + 20)) + sx1 + 20) % (sx1 + 20) - 10;
    if (x > sx1 - 4) continue;
    px(c, `rgba(240,255,252,${0.3 + 0.2 * Math.sin(s * 1.3 + i)})`, Math.round(x), Math.round(y), 4 + (i % 3) * 3, 1);
  }
  const cy0 = TK.wall.y0 * T + 10;
  const cy1 = st.y1 * T;
  for (let i = 0; i < 12; i += 1) {
    const x = TK.cleft.x0 * T + 4 + ((i * 7) % 26);
    const y = cy1 - (((i * 41 + s * 18) % (cy1 - cy0)) + (cy1 - cy0)) % (cy1 - cy0);
    px(c, 'rgba(240,255,252,0.45)', Math.round(x), Math.round(y), 1, 4);
  }
  // 匯流的地方、溪裡石頭旁的白水花
  for (const [x, y] of [[28.5, 15.4], [7.4, 13.9], [23.6, 14], [41.6, 15.5], [11.4, 31.7], [21, 32], [3, 31.2]] as const) {
    for (let k = 0; k < 4; k += 1) {
      const t = (s * 0.9 + k / 4) % 1;
      px(c, `rgba(255,255,255,${0.6 * (1 - t)})`, Math.round(x * T + 6 + t * 10 + k), Math.round(y * T + (k % 2) * 2 - 1), 3, 1);
    }
  }
}

// ── 長春祠：蓋在岩壁半腰的祠（紅柱、白牆、綠瓦、翹起來的屋簷），旁邊的瀑布一路流進立霧溪 ──
function shrineSprite(night: boolean): HTMLCanvasElement {
  const w = 104;
  const h = 76;
  return cached(`tk-shrine-${night ? 1 : 0}`, w, h, (c) => {
    const cx = w / 2;
    // 岩棚（石砌的平台）
    px(c, '#9e998e', 6, h - 12, w - 12, 12);
    px(c, '#bdb8ad', 6, h - 12, w - 12, 2);
    for (let x = 10; x < w - 8; x += 9) px(c, 'rgba(0,0,0,0.15)', x, h - 10, 1, 10);
    px(c, 'rgba(0,0,0,0.15)', 6, h - 6, w - 12, 1);
    // 石欄杆
    for (let x = 10; x < w - 8; x += 6) px(c, '#e8e4da', x, h - 18, 2, 6);
    px(c, '#f2efe8', 8, h - 19, w - 16, 2);
    // 祠：白牆、紅柱、木門
    const by = h - 18;
    px(c, '#f0e8d6', cx - 30, by - 22, 60, 22);
    px(c, 'rgba(0,0,0,0.1)', cx - 30, by - 4, 60, 4);
    for (const x of [cx - 30, cx - 18, cx + 15, cx + 27]) {
      px(c, '#b8322a', x, by - 24, 3, 24);
      px(c, '#d65a48', x, by - 24, 1, 24);
    }
    px(c, night ? '#ffd890' : '#6a3a22', cx - 12, by - 18, 24, 18);
    for (let x = cx - 12; x < cx + 12; x += 6) px(c, night ? '#e0a050' : '#4e2a18', x, by - 18, 1, 18);
    px(c, night ? '#ffe9b0' : '#8aa6b0', cx - 26, by - 16, 7, 8);
    px(c, night ? '#ffe9b0' : '#8aa6b0', cx + 19, by - 16, 7, 8);
    // 匾
    px(c, '#2a2a2a', cx - 9, by - 23, 18, 5);
    text(c, '長春祠', cx, by - 20.5, '#f2c94c', `900 4px ${FONT_TC}`);
    // 屋簷下的紅色樑
    px(c, '#9a2a22', cx - 34, by - 27, 68, 3);
    // 屋頂：綠色琉璃瓦，兩端翹起來
    c.fillStyle = '#3f7a5e';
    c.beginPath();
    c.moveTo(cx - 44, by - 26);
    c.quadraticCurveTo(cx - 36, by - 28, cx - 30, by - 42);
    c.lineTo(cx + 30, by - 42);
    c.quadraticCurveTo(cx + 36, by - 28, cx + 44, by - 26);
    c.lineTo(cx + 40, by - 24);
    c.lineTo(cx - 40, by - 24);
    c.closePath();
    c.fill();
    for (let x = cx - 32; x < cx + 32; x += 3) px(c, 'rgba(0,0,0,0.15)', x, by - 40, 1, 14);
    px(c, '#5fa07e', cx - 30, by - 42, 60, 2);
    px(c, '#2e5c46', cx - 42, by - 26, 84, 2);
    // 屋脊：上面一小層、兩端的翹角
    px(c, '#3f7a5e', cx - 20, by - 48, 40, 6);
    px(c, '#2e5c46', cx - 22, by - 49, 44, 2);
    px(c, '#d8a030', cx - 2, by - 54, 4, 5);
    for (const sgn of [-1, 1]) {
      c.strokeStyle = '#2e5c46';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx + sgn * 22, by - 48);
      c.quadraticCurveTo(cx + sgn * 26, by - 50, cx + sgn * 28, by - 55);
      c.stroke();
      c.beginPath();
      c.moveTo(cx + sgn * 40, by - 25);
      c.quadraticCurveTo(cx + sgn * 45, by - 27, cx + sgn * 47, by - 32);
      c.stroke();
    }
  });
}
function drawShrine(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = shrineSprite(d.night);
  blit(c, s, TK.shrine.x * T - 52, TK.shrine.y * T);
  // 從左邊岩壁的小隧道走過來的步道
  const y = Math.round(TK.shrine.y * T - 12);
  px(c, '#bdb8ad', Math.round(27.6 * T), y, Math.round((TK.shrine.x - 27.6) * T - 46), 4);
  px(c, 'rgba(0,0,0,0.25)', Math.round(27.6 * T), y + 4, Math.round((TK.shrine.x - 27.6) * T - 46), 2);
  c.fillStyle = '#1a1a1a';
  c.beginPath();
  c.ellipse(27.4 * T, y - 3, 5, 7, 0, Math.PI, 0);
  c.lineTo(27.4 * T + 5, y + 4);
  c.lineTo(27.4 * T - 5, y + 4);
  c.fill();
}

// 長春瀑布：從岩壁上的缺口流下來，一路打到立霧溪，底下水花、水氣
function drawFalls(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = Math.round(TK.falls.x * T);
  const top = Math.round(TK.falls.top * T);
  const bot = Math.round(TK.river.y0 * T + 4);
  const h = bot - top;
  // 濕濕的岩壁、缺口
  px(c, 'rgba(60,70,70,0.35)', x - 7, top - 4, 14, h + 4);
  blob(c, x, top - 2, 8, 4, '#55554f');
  c.save();
  c.beginPath();
  c.moveTo(x - 4, top);
  c.lineTo(x + 4, top);
  c.lineTo(x + 8, bot);
  c.lineTo(x - 8, bot);
  c.closePath();
  c.clip();
  px(c, '#e6f4f4', x - 8, top, 16, h);
  for (let k = 0; k < 9; k += 1) {
    const col = x - 7 + k * 2;
    const off = (d.seconds * 70 + k * 23) % 18;
    for (let y = top - 18 + off; y < bot; y += 18) px(c, k % 3 === 0 ? 'rgba(130,190,200,0.55)' : 'rgba(255,255,255,0.9)', col, Math.round(y), 1, 7);
  }
  c.restore();
  // 水花、水氣
  for (let k = 0; k < 8; k += 1) {
    const t = (d.seconds * 0.8 + k / 8) % 1;
    blob(c, x + Math.sin(k * 2.1) * 10 * t, bot - t * 8, 3 + t * 6, 2 + t * 3, `rgba(255,255,255,${0.55 * (1 - t)})`);
  }
  blob(c, x, bot + 1, 12, 3, 'rgba(255,255,255,0.7)');
}

// ── 紅色鋼橋（從公路轉北跨過立霧溪，接到隧道口）：兩邊紅色的桁架 ──
function drawBridgeSide(c: CanvasRenderingContext2D, side: 0 | 1): void {
  const b = TK.bridge;
  const x = Math.round((side ? b.x1 : b.x0) * T) - (side ? 3 : 0);
  const y0 = Math.round(TK.river.y0 * T);
  const y1 = Math.round(TK.river.y1 * T + 2);
  px(c, 'rgba(0,0,0,0.2)', x + 3, y0, 2, y1 - y0);
  px(c, '#b02a24', x, y0 - 12, 3, y1 - y0 + 12);
  px(c, '#d84a3a', x, y0 - 12, 1, y1 - y0 + 12);
  // 桁架：斜斜的格子（從側面看是一條細長的紅框）
  for (let y = y0 - 10; y < y1; y += 8) {
    px(c, '#8e221e', x, y, 3, 1);
  }
  // 橋頭的柱子
  px(c, '#e8e4da', x - 1, y1 - 2, 5, 6);
}

// ── 溪邊的石欄杆（步道北邊）：鋼橋口、觀景台、溪橋那裡斷開 ──
function drawRiverRail(c: CanvasRenderingContext2D): void {
  const y = Math.round(TK.walk.y0 * T + 3);
  const segs: [number, number][] = [
    [0, TK.bridge.x0],
    [TK.bridge.x1, TK.deck.x0],
    [TK.deck.x1, TK.W],
  ];
  for (const [a, b] of segs) {
    const x0 = Math.round(a * T);
    const x1 = Math.round(b * T);
    px(c, 'rgba(0,0,0,0.15)', x0, y + 1, x1 - x0, 2);
    for (let x = x0 + 2; x < x1 - 2; x += 12) {
      px(c, '#d8d3c8', x, y - 9, 3, 9);
      px(c, '#f2efe8', x, y - 9, 1, 9);
    }
    px(c, '#ece8de', x0, y - 10, x1 - x0, 3);
    px(c, '#b8b2a4', x0, y - 7, x1 - x0, 1);
    px(c, '#c9c4b8', x0, y - 4, x1 - x0, 1);
  }
}

// 觀景台的欄杆（北邊一排、東西兩邊）
function drawDeckRail(c: CanvasRenderingContext2D, part: 'north' | 'west' | 'east'): void {
  const dk = TK.deck;
  const y0 = Math.round(dk.y0 * T + 2);
  const y1 = Math.round(TK.river.y1 * T);
  if (part === 'north') {
    for (let x = Math.round(dk.x0 * T); x <= dk.x1 * T; x += 10) px(c, '#6a4a2e', x, y0 - 10, 2, 10);
    px(c, '#8a6440', Math.round(dk.x0 * T), y0 - 11, Math.round((dk.x1 - dk.x0) * T) + 2, 3);
    px(c, '#6a4a2e', Math.round(dk.x0 * T), y0 - 6, Math.round((dk.x1 - dk.x0) * T) + 2, 1);
    return;
  }
  const x = Math.round((part === 'west' ? dk.x0 : dk.x1) * T);
  px(c, '#8a6440', x, y0 - 11, 2, y1 - y0 + 6);
  for (let y = y0; y < y1; y += 8) px(c, '#6a4a2e', x, y - 10, 2, 10);
}

// ── 公路南邊的護欄（往下是砂卡礑溪谷）：階梯口斷開 ──
function drawGuardRail(c: CanvasRenderingContext2D): void {
  const y = Math.round(TK.road.y1 * T + 2);
  for (const [a, b] of [[0, TK.stairs.x0 - 0.1], [TK.stairs.x1 + 0.1, TK.east.x0]] as const) {
    const x0 = Math.round(a * T);
    const x1 = Math.round(b * T);
    for (let x = x0 + 3; x < x1; x += 14) px(c, '#6a6e76', x, y - 8, 2, 8);
    px(c, '#c9ccd2', x0, y - 8, x1 - x0, 3);
    px(c, '#9aa0a8', x0, y - 6, x1 - x0, 1);
  }
}

// 東邊廣場靠溪谷那一邊的欄杆（一段一段，人才排得好前後）
function drawCleftFence(c: CanvasRenderingContext2D, y: number): void {
  const x = Math.round(TK.east.x0 * T + 1);
  const by = Math.round(y * T);
  px(c, '#6a4a2e', x, by - 10, 2, 10);
  px(c, '#8a6440', x - 1, by - 10 - T, 2, T + 1);
  px(c, '#8a6440', x - 1, by - 5 - T, 2, T + 1);
}

// ── 遊覽車、小客車：遊覽車從南邊進來，過牌樓、上中橫公路往西，轉上紅色鋼橋開進隧道；小客車從隧道開出來往反方向 ──
type Pt = [number, number];
const BUS_ROUTE: Pt[] = [
  [48.6, 46.5],
  [48.6, 19.5],
  [12.8, 19.5],
  [12.8, 11],
];
const CAR_ROUTE: Pt[] = [
  [11.4, 11],
  [11.4, 20.5],
  [46.9, 20.5],
  [46.9, 46.5],
];
function routeLen(r: Pt[]): number {
  let n = 0;
  for (let k = 1; k < r.length; k += 1) n += Math.hypot((r[k]?.[0] ?? 0) - (r[k - 1]?.[0] ?? 0), (r[k]?.[1] ?? 0) - (r[k - 1]?.[1] ?? 0));
  return n;
}
function routeAt(r: Pt[], dist: number): { x: number; y: number; dx: number; dy: number } {
  let left = dist;
  for (let k = 1; k < r.length; k += 1) {
    const a = r[k - 1] ?? [0, 0];
    const b = r[k] ?? a;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= len || k === r.length - 1) {
      const t = Math.min(1, left / Math.max(0.01, len));
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
    }
    left -= len;
  }
  return { x: 0, y: 0, dx: 0, dy: 0 };
}
const BUS_CYCLE = 70;
const BUS_SPEED = 3.2;
function vehicleAt(route: Pt[], seconds: number, offset: number, speed: number): { x: number; y: number; dx: number; dy: number } | null {
  const t = (((seconds + offset) % BUS_CYCLE) + BUS_CYCLE) % BUS_CYCLE;
  const d = t * speed;
  if (d > routeLen(route)) return null;
  return routeAt(route, d);
}
function busNow(seconds: number) {
  return vehicleAt(BUS_ROUTE, seconds, 0, BUS_SPEED);
}
function carNow(seconds: number) {
  return vehicleAt(CAR_ROUTE, seconds, 31, 4.2);
}

// 進出隧道：隧道口以北（岩壁裡面）只看得到洞口裡的那一塊，而且越裡面越暗
function tunnelClip(c: CanvasRenderingContext2D): void {
  c.beginPath();
  c.rect(-200, PORTAL_BOTTOM, W + 400, H - PORTAL_BOTTOM + 200);
  portalPath(c, -1);
  c.clip();
}
function tunnelShade(c: CanvasRenderingContext2D, x0: number, w: number): void {
  const g = c.createLinearGradient(0, PORTAL_TOP, 0, PORTAL_BOTTOM);
  g.addColorStop(0, 'rgba(5,6,8,0.85)');
  g.addColorStop(1, 'rgba(5,6,8,0.35)');
  c.fillStyle = g;
  c.fillRect(x0, PORTAL_TOP, w, PORTAL_BOTTOM - PORTAL_TOP);
}

function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = busNow(d.seconds);
  if (!p) return;
  const x = Math.round(p.x * T);
  const by = Math.round(p.y * T);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  if (p.dx !== 0) {
    // 側面：白色遊覽車、藍綠色的山形彩帶
    const len = 88;
    const x0 = x - len / 2;
    px(c, 'rgba(0,0,0,0.3)', x0, by - 1, len, 4);
    px(c, '#f4f6f8', x0, by - 32, len, 28);
    px(c, '#d6dae2', x0, by - 33, len, 2);
    c.fillStyle = '#2a9a8a';
    c.beginPath();
    c.moveTo(x0, by - 8);
    for (let k = 0; k <= len; k += 11) c.lineTo(x0 + k, by - 14 - (k % 22 === 0 ? 5 : 0));
    c.lineTo(x0 + len, by - 8);
    c.closePath();
    c.fill();
    px(c, '#1f5fa8', x0, by - 8, len, 3);
    for (let k = 0; k < 8; k += 1) px(c, d.night ? '#fff0c0' : '#4a6a82', x0 + (p.dx < 0 ? 14 : 4) + k * 9, by - 28, 7, 10);
    const fx = p.dx < 0 ? x0 + 1 : x0 + len - 10;
    px(c, d.night ? '#fff0c0' : '#4a6a82', fx, by - 29, 9, 16);
    px(c, '#15171f', x0 + 12, by - 5, 11, 6);
    px(c, '#15171f', x0 + len - 23, by - 5, 11, 6);
    px(c, '#8a8e96', x0 + 15, by - 3, 4, 2);
    px(c, '#8a8e96', x0 + len - 20, by - 3, 4, 2);
    px(c, '#fff6c0', p.dx < 0 ? x0 : x0 + len - 2, by - 10, 2, 3);
    px(c, '#e23a2a', p.dx < 0 ? x0 + len - 2 : x0, by - 10, 2, 3);
    if (d.night) lights.push({ x: p.dx < 0 ? x0 - 12 : x0 + len + 12, y: by - 8, r: 36, color: 'rgba(255, 245, 200, 0.5)' });
  } else {
    // 往北開（看到車尾）／往南開：車頂往後延伸
    const w2 = 15;
    const inTunnel = by - 70 < PORTAL_BOTTOM;
    if (inTunnel) tunnelClip(c);
    const roofLen = 46;
    px(c, 'rgba(0,0,0,0.3)', x - w2, by - 1, w2 * 2, 4);
    px(c, '#e8ebef', x - w2, by - 28 - roofLen, w2 * 2, roofLen);
    px(c, '#2a9a8a', x - w2 + 3, by - 28 - roofLen + 4, 3, roofLen - 8);
    px(c, '#2a9a8a', x + w2 - 6, by - 28 - roofLen + 4, 3, roofLen - 8);
    px(c, '#c9ced6', x - 5, by - 28 - roofLen + 8, 10, 8);
    px(c, '#c9ced6', x - 5, by - 28 - roofLen + 24, 10, 6);
    px(c, '#2a3a4a', x - w2, by - 28 - roofLen + 2, 2, roofLen - 4);
    px(c, '#2a3a4a', x + w2 - 2, by - 28 - roofLen + 2, 2, roofLen - 4);
    px(c, 'rgba(0,0,0,0.12)', x - w2, by - 30, w2 * 2, 2);
    px(c, '#f4f6f8', x - w2, by - 30, w2 * 2, 28);
    px(c, '#4a6a82', x - w2 + 3, by - 27, w2 * 2 - 6, 11);
    px(c, '#1f5fa8', x - w2, by - 12, w2 * 2, 3);
    px(c, '#e23a2a', x - w2 + 1, by - 9, 4, 3);
    px(c, '#e23a2a', x + w2 - 5, by - 9, 4, 3);
    px(c, '#15171f', x - w2 + 1, by - 3, 6, 4);
    px(c, '#15171f', x + w2 - 7, by - 3, 6, 4);
    if (inTunnel) tunnelShade(c, x - w2 - 2, w2 * 2 + 4);
    if (d.night) lights.push({ x, y: by - 10, r: 22, color: 'rgba(255, 90, 80, 0.4)' });
  }
  c.restore();
}

function drawCar(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = carNow(d.seconds);
  if (!p) return;
  const x = Math.round(p.x * T);
  const by = Math.round(p.y * T);
  const body = '#d8dde4';
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  if (p.dx !== 0) {
    const len = 30;
    const x0 = x - len / 2;
    px(c, 'rgba(0,0,0,0.3)', x0, by - 1, len, 3);
    px(c, body, x0, by - 11, len, 8);
    px(c, body, x0 + 6, by - 17, len - 12, 7);
    px(c, '#4a6a82', x0 + 8, by - 16, 6, 5);
    px(c, '#4a6a82', x0 + 16, by - 16, 6, 5);
    px(c, '#15171f', x0 + 4, by - 4, 6, 4);
    px(c, '#15171f', x0 + len - 10, by - 4, 6, 4);
    px(c, '#fff6c0', p.dx > 0 ? x0 + len - 2 : x0, by - 9, 2, 2);
    if (d.night) lights.push({ x: p.dx > 0 ? x0 + len + 10 : x0 - 10, y: by - 8, r: 26, color: 'rgba(255, 245, 200, 0.5)' });
  } else {
    const w2 = 9;
    const inTunnel = by - 40 < PORTAL_BOTTOM;
    if (inTunnel) tunnelClip(c);
    px(c, 'rgba(0,0,0,0.3)', x - w2, by - 1, w2 * 2, 3);
    px(c, body, x - w2 + 1, by - 30, w2 * 2 - 2, 14);
    px(c, '#4a6a82', x - w2 + 3, by - 28, w2 * 2 - 6, 4);
    px(c, body, x - w2, by - 16, w2 * 2, 13);
    px(c, '#4a6a82', x - w2 + 2, by - 15, w2 * 2 - 4, 5);
    px(c, p.dy > 0 ? '#fff6c0' : '#e23a2a', x - w2 + 1, by - 8, 3, 2);
    px(c, p.dy > 0 ? '#fff6c0' : '#e23a2a', x + w2 - 4, by - 8, 3, 2);
    px(c, '#15171f', x - w2 + 1, by - 3, 4, 3);
    px(c, '#15171f', x + w2 - 5, by - 3, 4, 3);
    if (inTunnel) tunnelShade(c, x - w2 - 2, w2 * 2 + 4);
    if (d.night && p.dy > 0) lights.push({ x, y: by + 8, r: 26, color: 'rgba(255, 245, 200, 0.5)' });
  }
  c.restore();
}

// ── 燕子：深藍色的小鳥、剪刀尾，在燕子口的岩壁前面繞圈、俯衝（晚上回巢） ──
function swallow(c: CanvasRenderingContext2D, x: number, y: number, dir: number, flap: number): void {
  const xr = Math.round(x);
  const yr = Math.round(y);
  px(c, '#1f2a44', xr - 2, yr, 5, 2);
  px(c, '#e8e2d4', xr - 1, yr + 2, 3, 1);
  px(c, '#b8423a', xr + (dir > 0 ? 2 : -2), yr, 1, 1);
  // 剪刀尾
  px(c, '#1f2a44', xr - dir * 4, yr - 1, 2, 1);
  px(c, '#1f2a44', xr - dir * 4, yr + 2, 2, 1);
  if (flap > 0) {
    px(c, '#2a3858', xr - 4, yr - 2, 3, 1);
    px(c, '#2a3858', xr - 6, yr - 3, 2, 1);
    px(c, '#2a3858', xr + 2, yr - 2, 3, 1);
    px(c, '#2a3858', xr + 5, yr - 3, 2, 1);
  } else {
    px(c, '#2a3858', xr - 6, yr + 1, 4, 1);
    px(c, '#2a3858', xr + 3, yr + 1, 4, 1);
  }
}
function drawSwallows(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const flock: [number, number, number, number, number, number][] = [
    [18, 8, 3.4, 1.4, 0.9, 0],
    [21, 7, 4.2, 2.2, 0.7, 1.7],
    [24, 9.4, 2.8, 1.8, 1.1, 3.1],
    [16.4, 10.4, 2.4, 1.2, 1.3, 4.4],
    [20.4, 11.6, 5, 1.2, 0.6, 2.2],
    [25.6, 6.2, 2.2, 1.4, 1.2, 5.2],
    [19, 13.6, 6, 0.8, 0.5, 0.8],
    [33, 6, 3, 1.6, 0.8, 2.6],
    [44, 8, 4, 2, 0.6, 4],
  ];
  const n = d.night ? 2 : flock.length;
  for (let k = 0; k < n; k += 1) {
    const [cx, cy, rx, ry, w, ph] = flock[k] ?? [0, 0, 0, 0, 0, 0];
    const a = d.seconds * w + ph;
    // 繞圈之外偶爾俯衝一下（8 字形）
    const x = (cx + Math.cos(a) * rx) * T;
    const y = (cy + Math.sin(a * 2) * ry * 0.6 + Math.sin(a) * ry * 0.4) * T;
    const dir = -Math.sin(a) >= 0 ? 1 : -1;
    swallow(c, x, y, dir, Math.sin(d.seconds * 14 + ph * 5));
  }
  // 停在洞口的燕子（白天）
  if (!d.night) {
    for (const k of [2, 7, 13, 21]) {
      const h = HOLES[k];
      if (!h) continue;
      const peek = Math.floor(d.seconds * 0.5 + k) % 3 !== 0;
      if (peek) {
        px(c, '#1f2a44', Math.round(h[0] * T - 2), Math.round(h[1] * T + h[2] * 0.4), 4, 2);
        px(c, '#e8e2d4', Math.round(h[0] * T - 1), Math.round(h[1] * T + h[2] * 0.4 + 2), 2, 1);
      }
    }
  }
}

// ── 太魯閣遊客中心：低矮的建築（石板牆、大片玻璃、木頭格柵、深灰的斜屋頂、木招牌） ──
const VC = TK.visitor;
function visitorSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((VC.x1 - VC.x0) * T);
  const h = 80;
  return cached(`tk-visitor-${night ? 1 : 0}`, w, h, (c) => {
    const rand = seeded(77);
    // 屋頂：深灰的長斜屋頂，屋簷伸出來
    c.fillStyle = '#4f565e';
    c.beginPath();
    c.moveTo(0, 30);
    c.lineTo(24, 6);
    c.lineTo(w - 24, 6);
    c.lineTo(w, 30);
    c.closePath();
    c.fill();
    for (let x = 8; x < w - 8; x += 5) px(c, 'rgba(0,0,0,0.15)', x, 9, 1, 20);
    px(c, '#6a737c', 24, 6, w - 48, 2);
    px(c, '#3a4046', 0, 29, w, 3);
    // 牆：灰色石板（左右兩段）＋中間一大片玻璃
    const wy = 32;
    px(c, '#b7b1a6', 4, wy, w - 8, h - wy);
    for (let y = wy; y < h; y += 6) for (let x = 4 + ((y / 6) % 2) * 6; x < w - 4; x += 12) px(c, 'rgba(0,0,0,0.12)', x, y, 1, 6);
    for (let y = wy; y < h; y += 6) px(c, 'rgba(0,0,0,0.1)', 4, y, w - 8, 1);
    for (let x = 4; x < w - 4; x += 6) if (rand() < 0.2) px(c, 'rgba(255,255,255,0.12)', x, wy + Math.floor(rand() * 40), 6, 6);
    const gx0 = 40;
    const gx1 = w - 40;
    px(c, night ? '#ffe2a0' : '#7fa6b8', gx0, wy + 4, gx1 - gx0, h - wy - 4);
    if (!night) for (let x = gx0; x < gx1; x += 9) px(c, 'rgba(255,255,255,0.3)', x + 2, wy + 6, 2, 10);
    for (let x = gx0; x <= gx1; x += 18) px(c, '#5a4030', x, wy + 4, 2, h - wy - 4);
    px(c, '#5a4030', gx0, wy + 4, gx1 - gx0, 2);
    // 木頭格柵（遮陽）
    for (let x = gx0 + 2; x < gx1; x += 4) px(c, 'rgba(120,80,48,0.55)', x, wy + 4, 2, 10);
    // 入口
    px(c, night ? '#fff0c8' : '#3a5060', w / 2 - 12, h - 22, 24, 22);
    px(c, '#5a4030', w / 2 - 1, h - 22, 2, 22);
    // 木招牌
    px(c, '#6a4628', w / 2 - 50, 13, 100, 13);
    px(c, '#8a5e38', w / 2 - 50, 13, 100, 1);
    text(c, '太魯閣國家公園 遊客中心', w / 2, 19.5, '#f4efe2', `900 8px ${FONT_TC}`, 'center', 94);
    // 兩旁的盆栽
    for (const x of [10, 24, w - 30, w - 16]) {
      px(c, '#8a6a46', x, h - 8, 8, 8);
      blob(c, x + 4, h - 11, 6, 5, '#4f8a42');
    }
  });
}
function drawVisitor(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, visitorSprite(d.night), VC.x0 * T, VC.line * T);
}

// ── 涼亭（遊客中心前）：四根木柱、綠瓦屋頂、裡面一張長椅 ──
const PV = TK.pavilion;
function drawPavilionBack(c: CanvasRenderingContext2D): void {
  const cx = Math.round(PV.x * T);
  const y = Math.round((PAVILION_SEAT_Y - 1.1) * T);
  for (const x of [cx - 36, cx + 33]) {
    px(c, '#6a4a2e', x, y - 14, 3, 14);
    px(c, '#8a6440', x, y - 14, 1, 14);
  }
  drawBench(c, PV.x, PAVILION_SEAT_Y - 0.02, 3.4);
}
function drawPavilionFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(PV.x * T);
  const fy = Math.round(PV.line * T);
  for (const x of [cx - 38, cx + 35]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, fy - 1, 6, 3);
    px(c, '#6a4a2e', x, fy - 46, 3, 46);
    px(c, '#8a6440', x, fy - 46, 1, 46);
  }
  const ey = fy - 48;
  c.fillStyle = '#3f7a5e';
  c.beginPath();
  c.moveTo(cx - 48, ey + 2);
  c.quadraticCurveTo(cx - 38, ey - 2, cx - 26, ey - 18);
  c.lineTo(cx + 26, ey - 18);
  c.quadraticCurveTo(cx + 38, ey - 2, cx + 48, ey + 2);
  c.closePath();
  c.fill();
  for (let x = cx - 30; x < cx + 30; x += 3) px(c, 'rgba(0,0,0,0.15)', x, ey - 15, 1, 15);
  px(c, '#2e5c46', cx - 46, ey - 1, 92, 3);
  px(c, '#5fa07e', cx - 26, ey - 19, 52, 2);
  px(c, '#d8a030', cx - 2, ey - 24, 4, 6);
  px(c, '#9a2a22', cx - 40, ey + 2, 80, 2);
  if (d.night) glow(c, cx, ey + 6, 10, '255, 220, 150', 0.6);
  px(c, d.night ? '#ffe9a8' : '#d8d2b8', cx - 2, ey + 3, 4, 4);
}

// ── 小吃攤：小米麻糬、馬告香腸用攤車；竹筒飯是炭火上排一排竹筒 ──
function drawBambooStall(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const w = 44;
  const x0 = cx - w / 2;
  px(c, 'rgba(0,0,0,0.22)', x0, by, w, 3);
  const owner = getAvatarFrame(lookColors(3, 2, { body: 1 }), 'down', 'idle');
  c.drawImage(owner, Math.round(cx - owner.width / 2), by - 12 - owner.height + 6);
  // 竹子搭的棚子、茅草屋頂
  px(c, '#9a8a4a', x0 + 1, by - 36, 3, 36);
  px(c, '#9a8a4a', x0 + w - 4, by - 36, 3, 36);
  for (let k = 0; k < 36; k += 5) {
    px(c, '#7a6a34', x0 + 1, by - k, 3, 1);
    px(c, '#7a6a34', x0 + w - 4, by - k, 3, 1);
  }
  c.fillStyle = '#b89a5a';
  c.beginPath();
  c.moveTo(x0 - 5, by - 32);
  c.lineTo(cx, by - 44);
  c.lineTo(x0 + w + 5, by - 32);
  c.closePath();
  c.fill();
  for (let k = x0 - 4; k < x0 + w + 4; k += 3) px(c, 'rgba(90,70,30,0.35)', k, by - 36, 1, 4);
  // 炭火槽、竹筒（斜斜的一排）、木招牌
  px(c, '#4a4a4e', x0 + 2, by - 12, w - 4, 7);
  px(c, d.night ? '#ff8a3a' : '#d8602a', x0 + 4, by - 12, w - 8, 2);
  for (let k = 0; k < 7; k += 1) {
    const bx = x0 + 5 + k * 5;
    px(c, '#5f8f3a', bx, by - 20, 4, 9);
    px(c, '#3f6a28', bx, by - 20, 1, 9);
    px(c, '#2a2a24', bx, by - 14, 4, 2);
    px(c, '#e8dcc4', bx + 1, by - 21, 2, 1);
  }
  px(c, '#6a4628', x0 + 4, by - 6, w - 8, 6);
  text(c, '竹筒飯', cx, by - 3, '#f4efe2', `900 5px ${FONT_TC}`);
  for (let k = 0; k < 3; k += 1) {
    const t = (d.seconds * 0.5 + k / 3) % 1;
    px(c, `rgba(240,240,240,${0.45 * (1 - t)})`, Math.round(cx - 12 + k * 12 + Math.sin(d.seconds * 2 + k) * 2), Math.round(by - 24 - t * 14), 4, 3);
  }
}
function drawStall(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const s = STALLS[k];
  if (!s) return;
  if (s.kind === 'mochi') drawFoodCart(c, s.x, TK.stallY, '小米麻糬', '#c98a2a', ['#f4efe2', '#e8d27a', '#f4efe2', '#e8d27a'], d.seconds, 31);
  else if (s.kind === 'sausage') drawFoodCart(c, s.x, TK.stallY, '馬告香腸', '#b8322a', ['#9a3a2a', '#9a3a2a', '#9a3a2a', '#9a3a2a'], d.seconds, 44);
  else drawBambooStall(c, s.x, TK.stallY, d);
}

// ── 太魯閣牌樓：跨在進來的路上（紅柱、綠瓦、翹屋簷，中間一塊匾） ──
const ARCH_X0 = TK.entry.x0 - 0.8;
const ARCH_X1 = TK.entry.x1 + 0.8;
function archSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((ARCH_X1 - ARCH_X0) * T) + 16;
  const h = 96;
  return cached(`tk-arch-${night ? 1 : 0}`, w, h, (c) => {
    const l = 8;
    const r = w - 8;
    // 兩根大柱、柱礎
    for (const x of [l, r - 12]) {
      px(c, '#d6d0c4', x - 3, h - 8, 18, 8);
      px(c, '#b8322a', x, h - 66, 12, 58);
      px(c, '#d65a48', x + 1, h - 66, 2, 58);
      px(c, '#8e221e', x + 10, h - 66, 2, 58);
    }
    // 橫樑（彩繪：藍綠的花紋）、匾
    px(c, '#9a2a22', l - 4, h - 70, r - l + 8, 8);
    for (let x = l; x < r; x += 8) px(c, '#3f8a9a', x + 1, h - 68, 5, 4);
    px(c, '#9a2a22', l + 10, h - 52, r - l - 20, 5);
    px(c, '#1f2a3a', w / 2 - 24, h - 62, 48, 12);
    px(c, '#e8c86a', w / 2 - 24, h - 62, 48, 1);
    px(c, '#e8c86a', w / 2 - 24, h - 51, 48, 1);
    text(c, '東西橫貫公路', w / 2, h - 56, night ? '#ffe08a' : '#f2c94c', `900 7px ${FONT_TC}`, 'center', 44);
    // 屋頂：綠色琉璃瓦、翹起來的兩角
    const ry = h - 70;
    c.fillStyle = '#3f7a5e';
    c.beginPath();
    c.moveTo(0, ry);
    c.quadraticCurveTo(10, ry - 2, 16, ry - 14);
    c.lineTo(w - 16, ry - 14);
    c.quadraticCurveTo(w - 10, ry - 2, w, ry);
    c.lineTo(w - 6, ry + 2);
    c.lineTo(6, ry + 2);
    c.closePath();
    c.fill();
    for (let x = 14; x < w - 14; x += 3) px(c, 'rgba(0,0,0,0.15)', x, ry - 12, 1, 12);
    px(c, '#5fa07e', 16, ry - 14, w - 32, 2);
    px(c, '#2e5c46', 2, ry - 1, w - 4, 2);
    px(c, '#2e5c46', 20, ry - 19, w - 40, 5);
    for (const x of [18, w - 22]) px(c, '#d8a030', x, ry - 23, 4, 5);
  });
}
function drawArch(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, archSprite(d.night), ARCH_X0 * T - 8, TK.arch.y * T);
}

// ── 客運站：站牌＋有屋頂的候車亭 ──
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(TK.busStop.x * T);
  const by = Math.round(TK.busStop.line * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 30, by - 1, 52, 3);
  // 候車亭
  px(c, '#5a6068', cx - 28, by - 30, 2, 30);
  px(c, '#5a6068', cx + 4, by - 30, 2, 30);
  px(c, 'rgba(180,210,230,0.45)', cx - 26, by - 26, 30, 18);
  px(c, '#2f6a5a', cx - 31, by - 33, 40, 4);
  px(c, '#4a8a74', cx - 31, by - 33, 40, 1);
  px(c, '#8a6a46', cx - 24, by - 8, 26, 3);
  // 站牌
  px(c, '#3d424c', cx + 14, by - 40, 2, 40);
  px(c, '#1f5fa8', cx + 8, by - 44, 14, 14);
  px(c, '#f4f6f8', cx + 9, by - 43, 12, 12);
  text(c, '客運', cx + 15, by - 40, '#1f5fa8', `900 5px ${FONT_TC}`);
  text(c, '太魯閣', cx + 15, by - 34, '#2a2e36', `900 3.6px ${FONT_TC}`);
  if (d.night) glow(c, cx - 12, by - 24, 16, '230, 240, 255', 0.4);
}

// ── 太魯閣族的織布展示：木架上掛一塊紅底、菱形花紋的織布，旁邊一塊說明牌 ──
const WV = TK.weave;
function weaveSprite(): HTMLCanvasElement {
  const w = Math.round((WV.x1 - WV.x0) * T);
  const h = 60;
  return cached('tk-weave', w, h, (c) => {
    px(c, '#6a4628', 4, 6, 3, h - 6);
    px(c, '#6a4628', w - 7, 6, 3, h - 6);
    px(c, '#8a5e38', 0, 4, w, 4);
    // 織布：紅底、白黑黃的菱形紋（祖靈之眼）
    const x0 = 10;
    const x1 = w - 10;
    const y0 = 10;
    const y1 = h - 12;
    px(c, '#b8322a', x0, y0, x1 - x0, y1 - y0);
    for (let y = y0 + 2; y < y1; y += 4) px(c, 'rgba(0,0,0,0.12)', x0, y, x1 - x0, 1);
    for (const by of [y0 + 3, y1 - 5]) for (let x = x0; x < x1; x += 4) px(c, (x / 4) % 2 ? '#f2c94c' : '#1f1f24', x, by, 2, 2);
    const my = (y0 + y1) / 2;
    for (let k = 0, x = x0 + 9; x < x1 - 4; x += 15, k += 1) {
      const dm = (rr: number, col: string) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x, my - rr);
        c.lineTo(x + rr, my);
        c.lineTo(x, my + rr);
        c.lineTo(x - rr, my);
        c.closePath();
        c.fill();
      };
      dm(8, '#f4efe2');
      dm(6, '#1f1f24');
      dm(4, k % 2 ? '#f2c94c' : '#f4efe2');
      dm(2, '#b8322a');
    }
    // 下面的流蘇
    for (let x = x0; x < x1; x += 3) px(c, '#b8322a', x, y1, 1, 4);
    // 說明牌
    px(c, '#2f4a3e', w / 2 - 22, h - 7, 44, 7);
    text(c, '太魯閣族的織布', w / 2, h - 3.5, '#f4efe2', `900 5px ${FONT_TC}`);
  });
}
function drawWeave(c: CanvasRenderingContext2D): void {
  blit(c, weaveSprite(), WV.x0 * T, WV.line * T);
}

// ── 小東西：解說牌、安全帽箱、樹 ──
function drawBoard(c: CanvasRenderingContext2D, x: number, y: number, word: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by - 1, 20, 2);
  px(c, '#5a3e26', cx - 8, by - 12, 2, 12);
  px(c, '#5a3e26', cx + 6, by - 12, 2, 12);
  px(c, '#6a4628', cx - 12, by - 22, 24, 11);
  px(c, '#8a5e38', cx - 12, by - 22, 24, 1);
  text(c, word, cx, by - 16.5, '#f4efe2', `900 5px ${FONT_TC}`, 'center', 22);
}
// 燕子口要戴安全帽（防落石）：步道口有借安全帽的箱子
function drawHelmetBox(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by, 20, 3);
  px(c, '#2f6a5a', cx - 10, by - 12, 20, 12);
  px(c, '#4a8a74', cx - 10, by - 12, 20, 1);
  px(c, '#f4efe2', cx - 8, by - 9, 16, 5);
  text(c, '安全帽', cx, by - 6.5, '#2f6a5a', `900 4px ${FONT_TC}`);
  for (const [dx, col] of [[-6, '#f6c945'], [0, '#f6c945'], [6, '#f4f6f8']] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx + dx, by - 12, 3, Math.PI, 0);
    c.fill();
  }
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
function drawBamboo(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 3);
  const sway = Math.sin(d.seconds * 0.9 + x) * 1.5;
  for (const [dx, h] of [[-5, 34], [-1, 40], [3, 36], [6, 30]] as const) {
    c.strokeStyle = '#6a9a3a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx + dx, by);
    c.quadraticCurveTo(cx + dx, by - h / 2, cx + dx + sway * (h / 30), by - h);
    c.stroke();
    for (let k = 8; k < h; k += 8) px(c, '#4a7a2a', cx + dx - 1, by - k, 3, 1);
    blob(c, cx + dx + sway * (h / 30), by - h, 5, 2.5, '#7ab04a');
  }
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = TAROKO_SEATS[i];
  if (!s) return;
  const cx = Math.round(s.x * T);
  const by = Math.round(s.y * T);
  if (i < 3) return;
  if (i < 6) {
    // 觀景台上沒有椅背的木長椅（背對畫面看長春祠）
    px(c, 'rgba(0,0,0,0.2)', cx - 11, by + 1, 22, 3);
    px(c, '#7a4e2a', cx - 11, by - 5, 22, 5);
    px(c, '#b5804a', cx - 11, by - 5, 22, 2);
    px(c, '#4a3020', cx - 9, by, 3, 2);
    px(c, '#4a3020', cx + 6, by, 3, 2);
    return;
  }
  if (i < 9) {
    // 溪畔的大理石大石頭（一半泡在溪裡，旁邊有水花）
    const rand = seeded(500 + i);
    blob(c, cx, by + 4, 22, 6, 'rgba(255,255,255,0.35)');
    marbleRock(c, cx, by - 1, 19, 9, rand);
    px(c, 'rgba(255,255,255,0.6)', cx - 11, by - 8, 22, 1);
    return;
  }
  // 燕子口步道邊的石椅（一塊方方的大理石）
  px(c, 'rgba(0,0,0,0.22)', cx - 9, by, 18, 3);
  px(c, '#c9c6bd', cx - 8, by - 7, 16, 8);
  px(c, '#e8e6df', cx - 8, by - 7, 16, 2);
  px(c, 'rgba(110,108,104,0.45)', cx - 8, by - 3, 9, 1);
  px(c, 'rgba(110,108,104,0.45)', cx, by - 2, 8, 1);
}

// ── 組成 CityScene 用的資料 ──
// 砂卡礑溪對岸的森林：一排排錯開的樹（越往南越密）
const SOUTH_TREES: [number, number][] = (() => {
  const rand = seeded(2024);
  const out: [number, number][] = [];
  for (let row = 0, y = 35.4; y < 44.6; row += 1, y += 1.6) {
    for (let x = 1 + (row % 2) * 1.6; x < 29; x += 3 + rand() * 0.8) out.push([x + rand() * 0.6, y + rand() * 0.4]);
  }
  return out;
})();
const BAMBOO: [number, number][] = [[29.4, 37.2], [6, 33.9], [19.4, 34]];
const EAST_TREES: [number, number][] = [[31, 22.4], [44.6, 32.6], [30.8, 33.8], [54.6, 36.2], [50.6, 35.6], [55, 21.6], [44.8, 22.6]];
const LAMPS: [number, number][] = [[3.4, 18.6], [15.6, 18.6], [27.2, 18.6], [39, 18.6], [51, 18.6], [35.7, 36.8], [40.3, 36.8], [50.2, 41], [45.2, 23]];
const BOARDS: [number, number, string][] = [[6, 16.5, '錐麓斷崖'], [25.4, 16.5, '燕子口'], [28.6, 16.5, '長春祠'], [22.2, 26.3, '砂卡礑步道']];
const HELMET = { x: 15.3, y: 16.4 };
const CLEFT_FENCE = Array.from({ length: 12 }, (_, k) => TK.road.y1 + 1 + k);

const props: CityProp[] = [
  { y: -200, draw: (c, d) => drawOutside(c, d) },
  { y: -100, draw: (c, d) => drawWater(c, d) },
  { y: -90, draw: (c, d) => drawFalls(c, d) },
  { y: TK.shrine.y, draw: (c, d) => drawShrine(c, d) },
  { y: TK.deck.y0 + 0.15, draw: (c) => drawDeckRail(c, 'north') },
  { y: TK.river.y1, draw: (c) => drawDeckRail(c, 'west') },
  { y: TK.river.y1, draw: (c) => drawDeckRail(c, 'east') },
  { y: TK.river.y1 - 0.05, draw: (c) => drawBridgeSide(c, 0) },
  { y: TK.river.y1 - 0.05, draw: (c) => drawBridgeSide(c, 1) },
  { y: TK.walk.y0 + 0.2, draw: (c) => drawRiverRail(c) },
  { y: HELMET.y, draw: (c) => drawHelmetBox(c, HELMET.x, HELMET.y) },
  ...BOARDS.map(([x, y, w]): CityProp => ({ y, draw: (c) => drawBoard(c, x, y, w) })),
  { y: TK.road.y1 + 0.15, draw: (c) => drawGuardRail(c) },
  ...CLEFT_FENCE.map((y): CityProp => ({ y, draw: (c) => drawCleftFence(c, y) })),
  { y: 19.5, sortY: (d) => busNow(d.seconds)?.y ?? 19.5, draw: (c, d) => drawBus(c, d) },
  { y: 20.5, sortY: (d) => carNow(d.seconds)?.y ?? 20.5, draw: (c, d) => drawCar(c, d) },
  { y: VC.line, draw: (c, d) => drawVisitor(c, d) },
  { y: PAVILION_SEAT_Y - 0.6, draw: (c) => drawPavilionBack(c) },
  { y: PV.line, draw: (c, d) => drawPavilionFront(c, d) },
  ...STALLS.map((_, k): CityProp => ({ y: TK.stallY, draw: (c, d) => drawStall(c, k, d) })),
  { y: TK.arch.y, draw: (c, d) => drawArch(c, d) },
  { y: TK.busStop.line, draw: (c, d) => drawBusStop(c, d) },
  { y: WV.line, draw: (c) => drawWeave(c) },
  ...SOUTH_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawTree(c, x, y, i) })),
  ...EAST_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawTree(c, x, y, i + 3) })),
  ...BAMBOO.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawBamboo(c, x, y, d) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  { y: 999, draw: (c, d) => drawSwallows(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 岩壁、立霧溪（鋼橋、觀景台可以走）、公路南邊的岩壁（階梯可以下去）、砂卡礑溪和對岸不能走
function blocked(x: number, y: number): boolean {
  if (y < TK.walk.y0 + 0.3) {
    const b = TK.bridge;
    if (x > b.x0 + 0.35 && x < b.x1 - 0.35 && y > TK.river.y0 + 0.3) return false;
    const dk = TK.deck;
    if (x > dk.x0 + 0.25 && x < dk.x1 - 0.25 && y > dk.y0 + 0.45) return false;
    return true;
  }
  if (x < TK.east.x0 + 0.3) {
    if (y > TK.road.y1 - 0.15 && y < TK.wall.y1 + 0.3) return !(x > TK.stairs.x0 + 0.15 && x < TK.stairs.x1 - 0.15 && x < TK.cleft.x0);
    if (x > TK.cleft.x0 - 0.3 && y > TK.road.y1 - 0.15) return true;
    if (y > TK.trail.y1 + 0.1) return true;
  }
  return false;
}
const solid: Rect[] = [
  // 遊客中心、涼亭的柱子、小吃攤、牌樓的柱子、候車亭、織布架
  r(VC.x0 + 0.2, VC.line - 3.4, VC.x1 - 0.2, VC.line - 0.1),
  r(PV.x - 2.45, PV.line - 0.35, PV.x - 2.1, PV.line + 0.05),
  r(PV.x + 2.15, PV.line - 0.35, PV.x + 2.45, PV.line + 0.05),
  r(PV.x - 2.2, PAVILION_SEAT_Y - 0.75, PV.x + 2.2, PAVILION_SEAT_Y - 0.45),
  ...STALLS.map((s) => r(s.x - 1.35, TK.stallY - 0.8, s.x + 1.35, TK.stallY - 0.05)),
  r(ARCH_X0 - 0.2, TK.arch.y - 0.4, ARCH_X0 + 0.65, TK.arch.y + 0.05),
  r(ARCH_X1 - 0.65, TK.arch.y - 0.4, ARCH_X1 + 0.2, TK.arch.y + 0.05),
  r(TK.busStop.x - 1.9, TK.busStop.line - 0.6, TK.busStop.x + 1.1, TK.busStop.line - 0.05),
  r(WV.x0 + 0.1, WV.line - 0.4, WV.x1 - 0.1, WV.line + 0.05),
  // 步道上的安全帽箱、解說牌
  r(HELMET.x - 0.65, HELMET.y - 0.5, HELMET.x + 0.65, HELMET.y + 0.1),
  ...BOARDS.map(([x, y]) => r(x - 0.7, y - 0.25, x + 0.7, y + 0.05)),
  // 東邊廣場的花圃
  r(30.4, 29.6, 34.2, 33),
  r(41, 29.6, 44, 33),
  ...EAST_TREES.map(([x, y]) => r(x - 0.3, y - 0.3, x + 0.3, y + 0.1)),
  ...LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

lights.push(
  ...LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 40 })),
  ...[0.25, 0.5, 0.75].map((k) => ({ x: (VC.x0 + (VC.x1 - VC.x0) * k) * T, y: VC.line * T - 22, r: 64, color: 'rgba(255, 225, 160, 0.5)' })),
  { x: TK.shrine.x * T, y: TK.shrine.y * T - 30, r: 60, color: 'rgba(255, 200, 120, 0.55)' },
  { x: TK.falls.x * T, y: TK.river.y0 * T - 40, r: 50, color: 'rgba(190, 230, 255, 0.25)' },
  { x: TK.portal.x * T, y: PORTAL_BOTTOM - 16, r: 34, color: 'rgba(255, 170, 80, 0.55)' },
  { x: PV.x * T, y: PV.line * T - 44, r: 40, color: 'rgba(255, 220, 150, 0.5)' },
  ...STALLS.map((s) => ({ x: s.x * T, y: TK.stallY * T - 16, r: 44, color: 'rgba(255, 200, 120, 0.55)' })),
  { x: ((ARCH_X0 + ARCH_X1) / 2) * T, y: TK.arch.y * T - 56, r: 56, color: 'rgba(255, 220, 150, 0.45)' },
  { x: TK.busStop.x * T - 8, y: TK.busStop.line * T - 26, r: 40, color: 'rgba(230, 240, 255, 0.55)' },
  { x: ((WV.x0 + WV.x1) / 2) * T, y: WV.line * T - 30, r: 40, color: 'rgba(255, 210, 150, 0.4)' },
  ...DECK_SEAT_X.map((x) => ({ x: x * T, y: DECK_SEAT_Y * T - 18, r: 26, color: 'rgba(255, 220, 160, 0.35)' })),
  ...SWALLOW_SEAT_X.map((x) => ({ x: x * T, y: SWALLOW_SEAT_Y * T - 10, r: 22, color: 'rgba(255, 220, 160, 0.3)' })),
  ...ROCK_SEATS.map((s) => ({ x: s.x * T, y: s.y * T - 10, r: 26, color: 'rgba(200, 240, 255, 0.3)' })),
);
staticLights = lights.length;

export const TAROKO: CityDef = {
  id: 'taroko',
  line: 'tra',
  W: TK.W,
  H: TK.H,
  title: { 'zh-TW': '太魯閣 · 峽谷', 'en-US': 'Taroko · Gorge' },
  stop: { 'zh-TW': '太魯閣（新城站轉客運）', 'en-US': 'Taroko (bus via Xincheng)' },
  emoji: '🏞️',
  station: {
    x: TK.busStop.x,
    y: TK.busStop.line + 0.6,
    name: { 'zh-TW': '太魯閣客運站', 'en-US': 'Taroko Bus Stop' },
    arrive: { x: TK.busStop.x + 1.6, y: TK.busStop.line + 1.6 },
  },
  background: '#3f6a44',
  soundscape: 'zoo',
  paintGround: paintTarokoGround,
  props,
  solid,
  blocked,
  seats: TAROKO_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: TAROKO_SHOPS,
  view3d: [
    {
      id: 'taroko',
      emoji: '🏞️',
      at: { x: 9, y: 17.4 },
      title: { 'zh-TW': '燕子口與長春祠 · 立體實景', 'en-US': 'Taroko Gorge in 3D' },
      text: { 'zh-TW': '走過紅色鋼橋、穿過隧道，在燕子口抬頭看一線天，坐下來聽長春祠的瀑布。', 'en-US': 'Cross the red bridge, walk through the marble gorge, and sit by the waterfall at Eternal Spring Shrine.' },
    },
  ],
  infos: [
    {
      at: r(TK.shrine.x - 3.4, 4, TK.falls.x + 0.8, TK.river.y0),
      title: { 'zh-TW': '長春祠', 'en-US': 'Eternal Spring Shrine' },
      text: {
        'zh-TW': '中橫公路是在險峻的大理石峽谷裡一段一段開鑿出來的，施工期間有兩百多位工作人員因為落石、坍方等意外殉職。長春祠就是為了紀念他們而蓋，建在岩壁半腰，旁邊的泉水從岩縫流下成了長春瀑布。祠本身也曾被落石、山崩毀損，後來重建。對岸的觀景台是看祠和瀑布最好的位置。',
        'en-US': 'The Central Cross-Island Highway was blasted and chiselled section by section through the marble gorge, and more than two hundred workers lost their lives to rockfalls and collapses during construction. The Eternal Spring Shrine was built halfway up the cliff in their memory, with a spring tumbling down beside it as a waterfall. The shrine itself has been damaged by rockfalls and landslides and rebuilt. The viewing deck across the river is the best spot to see both.',
      },
    },
    {
      at: r(TK.yanzikou.x0, 3, TK.yanzikou.x1, TK.river.y0),
      title: { 'zh-TW': '燕子口', 'en-US': 'Swallow Grotto (Yanzikou)' },
      text: {
        'zh-TW': '峽谷在這裡特別窄，兩岸的大理石岩壁幾乎要碰在一起。岩壁上一個個小洞，有的是以前立霧溪帶著石頭打轉磨出來的壺穴，後來地殼抬升，洞就掛在高高的岩壁上；有的是地下水溶蝕出來的。燕子常在洞裡築巢、在峽谷裡飛來飛去，才叫燕子口。這一段常有落石，步道要戴安全帽（步道口可以借）。2024 年 4 月花蓮地震後燕子口一帶曾封閉，出發前請先查太魯閣國家公園的公告。',
        'en-US': 'The gorge is at its narrowest here — the marble walls almost touch. The little holes in the cliff are partly potholes ground out long ago by stones swirling in the Liwu River, left hanging high up as the land rose, and partly dissolved by groundwater. Swallows nest in them and dart along the gorge, hence the name. Rockfalls are common, so helmets are required (you can borrow one at the trailhead). The area was closed after the April 2024 Hualien earthquake — check Taroko National Park’s announcements before you go.',
      },
    },
    {
      at: r(0, 0.5, TK.zhuilu.x1, TK.river.y0),
      title: { 'zh-TW': '錐麓斷崖', 'en-US': 'Zhuilu Cliff' },
      text: {
        'zh-TW': '太魯閣最壯觀的大理石絕壁之一，從立霧溪一路垂直往上，高到要仰著頭才看得到頂。斷崖半腰有一條很窄的錐麓古道，原本是太魯閣族人的路，日治時代拓寬成「合歡越嶺道」的一段，現在要申請入園才能走。地圖把斷崖和燕子口、長春祠擠在一起，實際上沿著中橫公路分散在好幾公里裡。',
        'en-US': 'One of Taroko’s most dramatic marble walls, rising sheer from the Liwu River so high you have to crane your neck. Halfway up runs the narrow Zhuilu Old Trail — first a Truku path, widened in the Japanese era as part of the Hehuan Mountain road; today it needs a permit. The map squeezes the cliff, Swallow Grotto and the shrine together; in reality they are spread kilometres apart along the highway.',
      },
    },
    {
      at: r(0, TK.wall.y0, TK.cleft.x1, TK.stream.y1),
      title: { 'zh-TW': '砂卡礑步道', 'en-US': 'Shakadang Trail' },
      text: {
        'zh-TW': '從公路旁的階梯走下去，步道貼著岩壁開鑿，沿著砂卡礑溪往上游走，以前叫「神秘谷步道」。溪水清澈得看得到底，在陽光下是藍綠色；溪邊的大理石被水磨得光滑，看得到一條條彎曲的褶皺岩紋。這一帶是太魯閣族的傳統領域。2024 年 4 月花蓮地震後步道封閉、陸續修復，開放的路段以國家公園公告為準；這張地圖畫的是震前的樣子。',
        'en-US': 'Take the stairs down from the road: the trail is cut into the cliff and follows the Shakadang River upstream — it used to be called the “Mysterious Valley Trail”. The water is so clear you can see the bottom, turquoise in the sun, and the marble boulders are polished smooth, showing their folded bands. This is part of the Truku people’s traditional territory. The trail closed after the April 2024 Hualien earthquake and is being repaired in stages — check the national park’s notices for what is open. This map shows it as it was before the quake.',
      },
    },
    {
      at: r(WV.x0, WV.line - 3.6, WV.x1, WV.line),
      title: { 'zh-TW': '太魯閣族', 'en-US': 'The Truku People' },
      text: {
        'zh-TW': '太魯閣族世代住在立霧溪流域的山裡，以狩獵、山田燒墾為生，2004 年正式成為台灣第 12 個原住民族。傳統上男子要會打獵、女子要會織布，成年後才能紋面；織布上常見的菱形紋，族人說是「祖靈的眼睛」，守護著大家。來到這裡吃的小米麻糬、竹筒飯、加了山胡椒（馬告）的香腸，都是山裡的味道。',
        'en-US': 'The Truku have lived in the mountains of the Liwu River valley for generations, hunting and farming the slopes, and were officially recognised as Taiwan’s 12th indigenous people in 2004. Traditionally men proved themselves as hunters and women as weavers before receiving facial tattoos. The diamond motif common in their weaving is said to be the “eyes of the ancestors”, watching over the people. The millet mochi, bamboo-tube rice and maqaw-pepper sausage here are all flavours of the mountains.',
      },
    },
    {
      at: r(ARCH_X0, TK.arch.y - 5.6, ARCH_X1, TK.arch.y),
      title: { 'zh-TW': '太魯閣牌樓 · 中橫公路', 'en-US': 'Taroko Gate · Central Cross-Island Highway' },
      text: {
        'zh-TW': '中橫公路（東西橫貫公路）從 1956 年開工，1960 年通車，翻過中央山脈連接台灣東西部；太魯閣牌樓就是公路東邊的起點。工程大多靠人力和炸藥在大理石峭壁上開鑿，路上一個接一個的隧道、紅色鋼橋就是這樣來的。1986 年這一帶劃為太魯閣國家公園，遊客中心可以拿地圖、問步道開放的狀況。',
        'en-US': 'The Central Cross-Island Highway was begun in 1956 and opened in 1960, crossing the Central Range to link Taiwan’s east and west; the Taroko Gate marks its eastern start. Much of it was cut into marble cliffs by hand and with explosives — hence the endless tunnels and red steel bridges. The area became Taroko National Park in 1986; the visitor centre has maps and the latest trail status.',
      },
    },
    {
      at: r(36.2, 2, TK.W, TK.river.y0),
      title: { 'zh-TW': '大理石峽谷怎麼形成的', 'en-US': 'How the Marble Gorge Formed' },
      text: {
        'zh-TW': '很久很久以前，這裡是海底，珊瑚、貝殼的石灰質堆積成石灰岩；後來板塊擠壓，石灰岩被深埋、受高溫高壓變成大理石，再被抬升成高山。立霧溪一邊跟著山抬升、一邊往下切，把堅硬的大理石切出又深又窄、兩壁幾乎垂直的峽谷。灰白的岩壁上彎彎曲曲的紋路，就是大理石被擠壓過的痕跡。2024 年 4 月花蓮地震後峽谷裡很多步道封閉、陸續修復，出發前一定要查國家公園的公告；這張地圖畫的是震前的樣子。',
        'en-US': 'Long ago this was sea floor, where coral and shells built up limestone. Plate collision buried it deep, heat and pressure turned it into marble, and it was then pushed up into mountains. As the land rose, the Liwu River kept cutting down, carving the hard marble into a deep, narrow gorge with near-vertical walls; the swirling bands in the grey-white rock are the marks of that squeezing. Many trails closed after the April 2024 Hualien earthquake and are reopening in stages — always check the national park’s notices before you go. This map shows the gorge as it was before the quake.',
      },
    },
  ],
  labels: [
    { x: PV.x, y: PV.line + 1.1, text: { 'zh-TW': '🏕️ 遊客中心涼亭', 'en-US': '🏕️ Visitor centre pavilion' }, color: '#bbf7d0' },
    { x: (TK.deck.x0 + TK.deck.x1) / 2, y: 17.9, text: { 'zh-TW': '⛩️ 長春祠觀景台', 'en-US': '⛩️ Shrine viewing deck' }, color: '#fde68a' },
    { x: 13.6, y: 30.9, text: { 'zh-TW': '🪨 砂卡礑溪畔大石', 'en-US': '🪨 Shakadang riverside rocks' }, color: '#bae6fd' },
    { x: 20.2, y: 14.1, text: { 'zh-TW': '🐦 燕子口步道石椅', 'en-US': '🐦 Swallow Grotto seats' }, color: '#bae6fd' },
  ],
  walkers: [
    { x0: 1, y0: 18.2, x1: 55, y1: 18.2, count: 4 },
    { x0: 1, y0: 26.6, x1: 22.8, y1: 26.6, count: 2 },
    { x0: 30.4, y0: 34.6, x1: 45.4, y1: 34.6, count: 2 },
    { x0: 30.4, y0: 42.6, x1: 45.4, y1: 42.6, count: 2 },
    { x0: 50, y0: 23.2, x1: 50, y1: 37, count: 1 },
    { x0: 30.4, y0: 21.8, x1: 45.4, y1: 21.8, count: 1 },
  ],
  traffic: [],
  xmasTree: { x: 53, y: 34 },
  lunarSpot: { x: 31, y: 36.4, w: 6 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點遊客中心涼亭、長春祠觀景台、砂卡礑溪邊的大石或燕子口的石椅坐下專注 · 走到攤子前買小米麻糬、竹筒飯、馬告香腸 · 點地標看介紹 · 客運站搭車回新城',
    'en-US': 'WASD / arrows to move · click the pavilion, the shrine viewing deck, a Shakadang riverside rock or a Swallow Grotto seat to focus · walk up to the stalls for millet mochi, bamboo rice and maqaw sausage · click landmarks for info · the bus stop takes you back to Xincheng',
  },
  hintTouch: {
    'zh-TW': '點涼亭、觀景台、溪邊大石或石椅坐下專注 · 走到攤子前買東西 · 點地標看介紹 · 客運站',
    'en-US': 'Tap the pavilion, deck, a riverside rock or a stone seat to focus · visit the stalls · tap landmarks · bus stop',
  },
};
