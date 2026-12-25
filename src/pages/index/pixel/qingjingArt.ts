// 清境農場的美術：遠景（合歡山的稜線、冬天山頂的雪、山谷的雲海、晚上滿天星星和銀河）、草原北緣的木柵欄、
// 青青草原（起伏的草坡、小花、步道）、綿羊秀（圍欄、剪羊毛舞台、羊舍、看台、時刻牌；牧羊犬趕羊 → 剪羊毛 → 放羊，照真實時間每 3 分鐘一場）、
// 平常在草原上吃草、偶爾跳一下的綿羊（白毛黑臉黑腳）、高空觀景步道（木棧道、凸出去的觀景台、崖壁上的鋼架、谷底的樹和雲）、
// 馬場（橢圓跑道、跨欄、繞圈的騎士、馬廄）、台 14 甲線（客運進站停靠）、遊客中心、牧場鮮乳霜淇淋站、滇緬小館（火把）、
// 歐風城堡民宿（尖塔、木構、彩色屋頂）和咖啡茶屋的露台。最後組成 CityScene 用的 QINGJING。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CAFE_XS, CAFE_Y, DECK_SEATS, DECK_SEAT_Y, QINGJING_SEATS, QINGJING_SHOPS, QJ, RIDGE_BENCH, hillShade, inGorge, inRanch } from './qingjing';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit } from './cityArt';
import { drawMaple } from './kyotoArt';

const W = QJ.W * T;
const H = QJ.H * T;
const A = QJ.arena;
const ST = QJ.stage;
const RA = QJ.ranch;

// 晚上：在最先畫的天空裡記下來（羊的位置要用，props 的 y 是先算的）
let NIGHT = false;
// 真實時間（秒）：綿羊秀照真實時間排，每個人看到的同一場
function nowS(): number {
  return Date.now() / 1000;
}
function taiwanHour(): number {
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', hour12: false, timeZone: 'Asia/Taipei' }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12) % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h + m / 60;
}
function hash(a: number, b: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ── 地面（畫一次）──
// 合歡山的稜線（px）：幾座山峰疊起來，再加一點鋸齒
function farRidgeBig(x: number): number {
  const bump = (cx: number, h: number, w: number) => h * Math.exp(-(((x - cx * T) / (w * T)) ** 2));
  return 84 - bump(5, 26, 4) - bump(14, 46, 4.6) - bump(21, 30, 3.4) - bump(30, 60, 5.4) - bump(37, 36, 3.2) - bump(44, 52, 4.4) - bump(52, 30, 4) - Math.sin(x * 0.031 + 1) * 3;
}
function farRidge(x: number): number {
  return farRidgeBig(x) - Math.abs(Math.sin(x * 0.09)) * 3;
}
function midRidge(x: number): number {
  return 5.0 * T - 10 - Math.sin(x * 0.012 + 2) * 9 - Math.abs(Math.sin(x * 0.027 + 0.4)) * 10;
}
function paintSky(c: CanvasRenderingContext2D, rand: () => number): void {
  const base = QJ.mountainBase * T;
  const sky = c.createLinearGradient(0, 0, 0, base);
  sky.addColorStop(0, '#5f9fd8');
  sky.addColorStop(1, '#cfe6f4');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, QJ.ridge * T);
  // 遠山（合歡山群峰）：藍灰色，右邊的山坡暗一點
  for (let x = 0; x < W; x += 1) {
    const top = farRidge(x);
    const shade = farRidgeBig(x + 8) > farRidgeBig(x - 8);
    px(c, shade ? '#7486a8' : '#8798ba', x, Math.round(top), 2, Math.round(base - top) + 1);
  }
  // 山頂的碎石（灰白）＋冬天（11～3 月）的雪
  const month = new Date().getMonth() + 1;
  const snowy = month >= 11 || month <= 3;
  for (let x = 0; x < W; x += 1) {
    const top = farRidge(x);
    const high = 50 - top;
    if (high <= 0) continue;
    const depth = Math.round(high * (snowy ? 0.5 : 0.28) + Math.sin(x * 0.13) * 2 + Math.sin(x * 0.041) * 2);
    if (depth <= 0) continue;
    const shade = farRidgeBig(x + 8) > farRidgeBig(x - 8);
    const col = snowy ? (shade ? '#d6deea' : '#f4f7fb') : shade ? '#99a3b8' : '#b2bbcc';
    px(c, col, x, Math.round(top), 2, depth);
  }
  // 近一點的山（箭竹草原，黃綠色）
  for (let x = 0; x < W; x += 1) {
    const top = midRidge(x);
    px(c, midRidge(x + 10) > midRidge(x - 10) ? '#7c9c7c' : '#88a886', x, Math.round(top), 2, Math.round(base - top) + 2);
  }
  // 山谷（深綠的森林，越遠越淡）
  const valley = c.createLinearGradient(0, base, 0, QJ.ridge * T);
  valley.addColorStop(0, '#7f9f8c');
  valley.addColorStop(1, '#4e7a5a');
  c.fillStyle = valley;
  c.fillRect(0, base, W, QJ.ridge * T - base);
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * W;
    const y = base + 4 + rand() * (QJ.ridge * T - base - 6);
    c.fillStyle = rand() < 0.5 ? 'rgba(40,80,50,0.5)' : 'rgba(90,130,95,0.5)';
    c.beginPath();
    c.ellipse(x, y, 3 + rand() * 3, 2 + rand() * 1.5, 0, 0, Math.PI * 2);
    c.fill();
  }
}

function meadowColor(x: number, y: number, rand: () => number): string {
  const v = hillShade(x / T, y / T) + (rand() - 0.5) * 0.5;
  if (v < -0.6) return '#5e9644';
  if (v < -0.15) return '#68a44c';
  if (v < 0.3) return '#73b054';
  if (v < 0.7) return '#7fbb5c';
  return '#8cc666';
}
function grassTufts(c: CanvasRenderingContext2D, r: Rect, n: number, rand: () => number, flowers = true): void {
  for (let i = 0; i < n; i += 1) {
    const x = Math.floor((r.x0 + rand() * (r.x1 - r.x0)) * T);
    const y = Math.floor((r.y0 + rand() * (r.y1 - r.y0)) * T);
    const k = rand();
    if (k < 0.55) {
      px(c, '#4f8a3a', x, y, 1, 2);
      px(c, '#4f8a3a', x + 2, y - 1, 1, 3);
    } else if (k < 0.85 || !flowers) px(c, '#a2d07a', x, y, 2, 1);
    else px(c, ['#f6e27a', '#ffffff', '#f2a0b8', '#c8a0f0'][Math.floor(rand() * 4)] ?? '#ffffff', x, y, 1, 1);
  }
}

// 步道：一條土路（沿著折線一點點蓋上去），兩邊深一點
function trail(c: CanvasRenderingContext2D, pts: [number, number][], w: number, rand: () => number): void {
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      if (!a || !b) continue;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s <= len; s += 0.08) {
        const k = s / len;
        const x = lerp(a[0], b[0], k) * T;
        const y = lerp(a[1], b[1], k) * T;
        c.fillStyle = pass === 0 ? '#a89470' : '#ccb98e';
        c.beginPath();
        c.ellipse(x, y, (w / 2) * T + (pass === 0 ? 1.5 : 0), (w / 2) * T * 0.7 + (pass === 0 ? 1 : 0), 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < len; s += 0.5) {
      const k = s / len;
      px(c, rand() < 0.5 ? '#b8a47c' : '#ddcca2', Math.round(lerp(a[0], b[0], k) * T + (rand() - 0.5) * w * 10), Math.round(lerp(a[1], b[1], k) * T + (rand() - 0.5) * 4), 2, 1);
    }
  }
}
// 觀山步道：從草原北緣的長椅往南下到草原；從高空步道往西南穿過草原到綿羊秀
const TRAIL_RIDGE: [number, number][] = [[6, 9.9], [7.2, 12.4], [8.6, 15.2], [10.4, 17], [14.4, 17.4], [18, 17.6]];
const TRAIL_SKY: [number, number][] = [[38.6, 10.7], [34.4, 11.8], [30.4, 14], [26, 15.6], [21.6, 16.6], [18, 17.6]];
const TRAIL_DOWN: [number, number][] = [[14.4, 17.4], [13.6, 25.4], [14, 28.4], [14.4, 30.2]];
const TRAIL_RANCH: [number, number][] = [[31.6, 26.6], [35.4, 27.4], [38.6, 28.4], [44, 28.6], [50.6, 28.2], [53.8, 25.4], [54, 23.2]];

function paintMeadow(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = QJ.ridge * T;
  const y1 = QJ.road.y0 * T;
  for (let y = y0; y < y1; y += 4) for (let x = 0; x < W; x += 4) px(c, meadowColor(x, y, rand), x, y, 5, 5);
  // 山坡的稜線（亮一點的弧線，看得出一個個小丘）
  for (let i = 0; i < 9; i += 1) {
    const cx = (3 + i * 6.3 + rand() * 2) * T;
    const cy = (12 + rand() * 15) * T;
    c.strokeStyle = 'rgba(170, 215, 120, 0.45)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, cy, (3 + rand() * 3) * T, (1.2 + rand()) * T, 0, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
  }
  grassTufts(c, { x0: 0, y0: QJ.ridge, x1: QJ.W, y1: QJ.road.y0 }, 1500, rand);
  // 草原北緣：深一點的草邊
  for (let x = 0; x < W; x += 2) px(c, '#4f8a3a', x, y0, 2, 2 + Math.round(hash(x, 1) * 2));
}

// 高空觀景步道（木棧道）＋崖壁＋谷底
function paintGorge(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = QJ.gorge;
  // 先把整個山谷範圍塗成谷底的森林，再畫崖壁
  for (let y = g.y0 * T; y < g.y1 * T; y += 2) {
    for (let x = g.x0 * T; x < W; x += 2) {
      if (!inGorge(x / T, y / T)) continue;
      const k = (y / T - g.y0) / (g.y1 - g.y0);
      px(c, k < 0.45 ? "#2f4f3a" : "#365c40", x, y, 3, 3);
    }
  }
  // 谷底的樹頂（一團團深淺綠）
  for (let i = 0; i < 120; i += 1) {
    const x = g.x0 + 1 + rand() * (g.x1 - g.x0 - 1);
    const y = g.face + 0.4 + rand() * (g.y1 - g.face - 0.8);
    if (!inGorge(x, y)) continue;
    c.fillStyle = ['#3f6e48', '#4b7e52', '#2f5a3a', '#5a8a58'][i % 4] ?? '#3f6e48';
    c.beginPath();
    c.arc(x * T, y * T, 3 + rand() * 4, 0, Math.PI * 2);
    c.fill();
  }
  // 崖壁（灰褐色的岩層），從步道南緣往下到 face
  for (let x = g.x0 * T; x < W; x += 1) {
    const xt = x / T;
    const inDeck = xt > QJ.deck.x0 && xt < QJ.deck.x1;
    const top = (inDeck ? QJ.deck.y1 : g.y0) * T;
    const bottom = g.face * T + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.037) * 4;
    for (let y = top; y < bottom; y += 1) {
      if (!inGorge(xt, y / T + 0.01) && xt < g.x0 + 3) continue;
      const band = Math.floor((y - top) / 5 + Math.sin(x * 0.05) * 1.5) % 3;
      px(c, band === 0 ? '#8a7f70' : band === 1 ? '#7a6f62' : '#958a7a', x, y, 1, 1);
    }
    if (hash(x, 11) < 0.08) px(c, '#5a8a4a', x, Math.round(top + 6 + hash(x, 12) * 14), 2, 2);
  }
  // 南邊的崖緣（草地的邊）
  for (let x = g.x0 * T; x < W; x += 2) {
    const xt = x / T;
    let edge = g.y1 * T;
    while (edge > g.y0 * T && inGorge(xt, (edge - 1) / T)) edge -= 1;
    if (xt < g.x0 + 2.2) continue;
    px(c, '#4f8a3a', x, g.y1 * T - 2, 2, 3);
    px(c, '#7a6f62', x, g.y1 * T - 4, 2, 2);
  }
  // 木棧道的鋼架：從步道下緣斜斜地撐到崖壁上
  const sw = QJ.skywalk;
  for (let x = sw.x0 + 0.6; x < sw.x1; x += 1.4) {
    const inDeck = x > QJ.deck.x0 && x < QJ.deck.x1;
    const top = (inDeck ? QJ.deck.y1 : sw.y1) * T;
    c.strokeStyle = '#3a3d45';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x * T, top);
    c.lineTo(x * T - 6, top + 18);
    c.moveTo(x * T, top);
    c.lineTo(x * T, top + 22);
    c.stroke();
  }
  // 木棧道（木板）＋觀景台
  const plank = (x0: number, y0: number, x1: number, y1: number) => {
    px(c, '#9a6a3e', x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    for (let x = x0 * T; x < x1 * T; x += 5) px(c, '#7e5430', Math.round(x), y0 * T, 1, (y1 - y0) * T);
    for (let i = 0; i < (x1 - x0) * 6; i += 1) px(c, '#b07c4a', Math.round((x0 + rand() * (x1 - x0)) * T), Math.round((y0 + rand() * (y1 - y0)) * T), 2, 1);
  };
  plank(sw.x0, sw.y0, sw.x1, sw.y1);
  plank(QJ.deck.x0, sw.y1 - 0.1, QJ.deck.x1, QJ.deck.y1);
  // 步道前緣的橫樑（厚度）
  px(c, '#5a3a22', sw.x0 * T, sw.y1 * T, (QJ.deck.x0 - sw.x0) * T, 3);
  px(c, '#5a3a22', QJ.deck.x1 * T, sw.y1 * T, (sw.x1 - QJ.deck.x1) * T, 3);
  px(c, '#5a3a22', QJ.deck.x0 * T, QJ.deck.y1 * T, (QJ.deck.x1 - QJ.deck.x0) * T, 3);
  // 北邊的木欄杆（矮，貼著草地）
  for (let x = sw.x0 * T; x < W; x += 12) px(c, '#6a4428', x, sw.y0 * T - 6, 2, 7);
  px(c, '#8a5a32', sw.x0 * T, sw.y0 * T - 6, W - sw.x0 * T, 2);
}

// 綿羊秀的圍欄地面（木屑＋泥土）、馬場的跑道
function paintArenaRanch(c: CanvasRenderingContext2D, rand: () => number): void {
  px(c, '#cdb68a', A.x0 * T, A.y0 * T, (A.x1 - A.x0) * T, (A.y1 - A.y0) * T);
  for (let i = 0; i < 600; i += 1) px(c, rand() < 0.5 ? '#b8a072' : '#e0cca0', Math.floor((A.x0 + rand() * (A.x1 - A.x0)) * T), Math.floor((A.y0 + rand() * (A.y1 - A.y0)) * T), 2, 1);
  // 圍欄裡的一點草皮
  for (let i = 0; i < 40; i += 1) px(c, '#8ab45e', Math.floor((A.x0 + 0.4 + rand() * (A.x1 - A.x0 - 0.8)) * T), Math.floor((A.y0 + 2 + rand() * (A.y1 - A.y0 - 2.4)) * T), 3, 1);
  // 看台前的走道、看台底下的碎石
  px(c, '#cfc2a0', (A.x0 - 0.6) * T, (A.y1 + 0.2) * T, (A.x1 - A.x0 + 1.2) * T, 2.6 * T);
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#bdb090' : '#e2d6b6', Math.floor((A.x0 - 0.6 + rand() * (A.x1 - A.x0 + 1.2)) * T), Math.floor((A.y1 + 0.2 + rand() * 2.6) * T), 2, 1);
  // 馬場：外圈土跑道、裡面草地
  c.fillStyle = '#c4a576';
  c.beginPath();
  c.ellipse(RA.cx * T, RA.cy * T, RA.rx * T, RA.ry * T, 0, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 300; i += 1) {
    const a = rand() * Math.PI * 2;
    const rr = 0.8 + rand() * 0.2;
    px(c, rand() < 0.5 ? '#ad8f62' : '#d8bc8c', Math.round((RA.cx + Math.cos(a) * RA.rx * rr) * T), Math.round((RA.cy + Math.sin(a) * RA.ry * rr) * T), 2, 1);
  }
  c.fillStyle = '#78b458';
  c.beginPath();
  c.ellipse(RA.cx * T, RA.cy * T, (RA.rx - 1.7) * T, (RA.ry - 1.6) * T, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#f2f2ea';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(RA.cx * T, RA.cy * T, (RA.rx - 1.7) * T, (RA.ry - 1.6) * T, 0, 0, Math.PI * 2);
  c.stroke();
  grassTufts(c, { x0: RA.cx - 3, y0: RA.cy - 1.8, x1: RA.cx + 3, y1: RA.cy + 1.8 }, 40, rand, false);
}

// 台 14 甲線、人行道、公車灣、路南邊的地面（廣場石板、露台木板、城堡花園）
function paintSouth(c: CanvasRenderingContext2D, rand: () => number): void {
  const rd = QJ.road;
  px(c, '#4a4d55', 0, rd.y0 * T, W, (rd.y1 - rd.y0) * T);
  for (let i = 0; i < 1200; i += 1) px(c, rand() < 0.5 ? '#42454c' : '#555862', Math.floor(rand() * W), Math.floor(rd.y0 * T + rand() * (rd.y1 - rd.y0) * T), 2, 1);
  const midY = ((rd.y0 + rd.y1) / 2) * T;
  px(c, '#f6c945', 0, midY - 2, W, 1);
  px(c, '#f6c945', 0, midY + 1, W, 1);
  px(c, '#f2f2f2', 0, rd.y0 * T + 2, W, 1);
  px(c, '#f2f2f2', 0, rd.y1 * T - 3, W, 1);
  text(c, '慢', 20 * T, midY + 9, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  text(c, '慢', 44 * T, midY - 9, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  // 路北邊的草地路肩＋白色護欄
  px(c, '#6a9a4a', 0, (rd.y0 - 0.4) * T, W, 0.4 * T);
  // 人行道（灰色地磚）
  const sy0 = rd.y1 * T;
  const sy1 = QJ.walkY1 * T;
  px(c, '#cfcabe', 0, sy0, W, sy1 - sy0);
  for (let x = 0; x < W; x += 12) px(c, '#bab4a6', x, sy0, 1, sy1 - sy0);
  px(c, '#9a958a', 0, sy0, W, 2);
  // 公車灣（黃色標線＋「公車」字）
  const bs = QJ.busStop;
  px(c, '#4a4d55', (bs.x - 3.2) * T, sy0, 6.4 * T, sy1 - sy0);
  for (let x = (bs.x - 3.2) * T; x < (bs.x + 3.2) * T; x += 10) px(c, '#f6c945', Math.round(x), sy1 - 3, 6, 2);
  // 路南邊：草地底
  const gy0 = sy1;
  for (let y = gy0; y < H; y += 4) for (let x = 0; x < W; x += 4) px(c, meadowColor(x, y + 200, rand), x, y, 5, 5);
  grassTufts(c, { x0: 0, y0: QJ.walkY1, x1: QJ.W, y1: QJ.H }, 500, rand);
  // 遊客中心前的石板廣場（一路鋪到霜淇淋站）
  const cen = QJ.center;
  const stone = (r: Rect, base: string, line: string, size: number) => {
    px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
    for (let y = r.y0 * T, row = 0; y < r.y1 * T; y += size, row += 1) {
      px(c, line, r.x0 * T, Math.round(y), (r.x1 - r.x0) * T, 1);
      for (let x = r.x0 * T + (row % 2) * (size / 2); x < r.x1 * T; x += size) px(c, line, Math.round(x), Math.round(y), 1, size);
    }
  };
  stone({ x0: 0, y0: QJ.walkY1, x1: QJ.kiosk.x1 + 0.8, y1: cen.line + 3.4 }, '#d4ccb8', '#bcb39c', 12);
  stone({ x0: QJ.yunnan.x0 - 0.4, y0: QJ.walkY1, x1: QJ.yunnan.x1 + 0.4, y1: QJ.yunnan.line + 2.6 }, '#c9b9a0', '#ad9c82', 10);
  // 小路：人行道往南接到各家店門口
  stone({ x0: QJ.kiosk.x1 + 0.8, y0: QJ.walkY1, x1: QJ.yunnan.x0 - 0.4, y1: QJ.walkY1 + 0.8 }, '#d4ccb8', '#bcb39c', 12);
  // 茶屋露台（木板）
  const cf = QJ.cafe;
  px(c, '#a87848', (cf.x0 - 0.2) * T, (cf.line - 0.2) * T, (cf.x1 - cf.x0 + 0.4) * T, 3.6 * T);
  for (let y = (cf.line - 0.2) * T; y < (cf.line + 3.4) * T; y += 4) px(c, '#8e6238', (cf.x0 - 0.2) * T, Math.round(y), (cf.x1 - cf.x0 + 0.4) * T, 1);
  for (let i = 0; i < 80; i += 1) px(c, '#c09060', Math.floor((cf.x0 + rand() * (cf.x1 - cf.x0)) * T), Math.floor((cf.line + rand() * 3.2) * T), 3, 1);
  px(c, '#6a4428', (cf.x0 - 0.2) * T, (cf.line + 3.4) * T, (cf.x1 - cf.x0 + 0.4) * T, 2);
  // 城堡花園：中間一條石板路通到大門，兩邊一畦畦的薰衣草、鬱金香
  const cs = QJ.castle;
  const cmid = (cs.x0 + cs.x1) / 2;
  stone({ x0: cmid - 1, y0: QJ.walkY1, x1: cmid + 1, y1: QJ.H }, '#ddd2bc', '#c4b89e', 8);
  stone({ x0: cf.x1 + 0.2, y0: cs.line, x1: cs.x1, y1: cs.line + 1 }, '#ddd2bc', '#c4b89e', 8);
  const bed = (x0: number, x1: number, y0: number, col: string, dark: string) => {
    px(c, '#6a4a2e', x0 * T, y0 * T, (x1 - x0) * T, 0.9 * T);
    for (let x = x0 * T + 2; x < x1 * T - 2; x += 3) {
      px(c, '#3f7a3a', x, y0 * T + 4, 2, 9);
      px(c, (x / 3) % 2 ? col : dark, x, y0 * T + 2, 2, 4);
    }
  };
  for (const [x0, x1] of [[cs.x0 + 0.4, cmid - 1.6], [cmid + 1.6, cs.x1 - 0.4]] as const) {
    bed(x0, x1, cs.line + 1.6, '#a98ad8', '#8a68c0');
    bed(x0, x1, cs.line + 2.9, '#f06a7a', '#f6d24a');
    bed(x0, x1, cs.line + 4.2, '#a98ad8', '#8a68c0');
  }
  // 南邊的木柵欄
  for (let x = 0; x < W; x += 10) px(c, '#8a5a32', x, H - 10, 2, 8);
  px(c, '#a8703f', 0, H - 9, W, 2);
  px(c, '#a8703f', 0, H - 5, W, 2);
}

// 草原北緣的木柵欄（貼著山谷）
function paintRidgeFence(c: CanvasRenderingContext2D): void {
  const y = QJ.ridge * T;
  for (let x = 2; x < QJ.skywalk.x0 * T; x += 14) {
    px(c, 'rgba(0,0,0,0.2)', x - 1, y + 1, 4, 2);
    px(c, '#6a4428', x, y - 10, 3, 11);
    px(c, '#8a5a32', x, y - 10, 1, 11);
  }
  px(c, '#8a5a32', 0, y - 8, QJ.skywalk.x0 * T, 2);
  px(c, '#a8703f', 0, y - 8, QJ.skywalk.x0 * T, 1);
  px(c, '#8a5a32', 0, y - 4, QJ.skywalk.x0 * T, 2);
  // 東邊觀山牧區上面也有柵欄
  for (let x = QJ.skywalk.x0 * T; x < W; x += 14) px(c, '#6a4428', x, y - 10, 3, 11);
  px(c, '#8a5a32', QJ.skywalk.x0 * T, y - 8, W - QJ.skywalk.x0 * T, 2);
  px(c, '#8a5a32', QJ.skywalk.x0 * T, y - 4, W - QJ.skywalk.x0 * T, 2);
}

export function paintQingjingGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1961);
  paintSky(c, rand);
  paintMeadow(c, rand);
  trail(c, TRAIL_RIDGE, 1.1, rand);
  trail(c, TRAIL_SKY, 1.1, rand);
  trail(c, TRAIL_DOWN, 1.1, rand);
  trail(c, TRAIL_RANCH, 1.1, rand);
  paintGorge(c, rand);
  paintArenaRanch(c, rand);
  paintSouth(c, rand);
  paintRidgeFence(c);
  // 看山長椅腳下的石板
  px(c, '#c9c2b0', Math.round((RIDGE_BENCH.x - 1.6) * T), Math.round((RIDGE_BENCH.y - 0.5) * T), Math.round(3.2 * T), Math.round(0.9 * T));
}

// ── 天空：雲、星空與銀河、山谷的雲海（早上濃一點，用時間算）──
function drawSky(c: CanvasRenderingContext2D, d: DrawCtx): void {
  NIGHT = d.night;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, QJ.ridge * T);
  c.clip();
  if (d.night) {
    // 山上很暗：深藍的夜空（蓋在白天的天空上）、滿滿的星星、淡淡的銀河
    c.fillStyle = 'rgba(8, 14, 40, 0.75)';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(W, 0);
    for (let x = W; x >= 0; x -= 4) c.lineTo(x, farRidge(x));
    c.closePath();
    c.fill();
    c.save();
    c.translate(W * 0.5, 30);
    c.rotate(-0.35);
    const mw = c.createLinearGradient(0, -14, 0, 14);
    mw.addColorStop(0, 'rgba(200,210,255,0)');
    mw.addColorStop(0.5, 'rgba(210,220,255,0.22)');
    mw.addColorStop(1, 'rgba(200,210,255,0)');
    c.fillStyle = mw;
    c.fillRect(-W * 0.7, -14, W * 1.4, 28);
    c.restore();
    for (let i = 0; i < 170; i += 1) {
      const x = (i * 197.3) % W;
      const y = (i * 53.7) % 74;
      if (y > farRidge(x) - 2) continue;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(d.seconds * (0.5 + (i % 5) * 0.2) + i * 1.7));
      const big = i % 13 === 0;
      px(c, `rgba(255,255,240,${tw})`, Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
    }
    // 偶爾一顆流星
    const m = d.seconds % 23;
    if (m < 0.8) {
      const sx = ((Math.floor(d.seconds / 23) * 137) % (W - 200)) + 120;
      const k = m / 0.8;
      c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(sx - k * 60, 8 + k * 24);
      c.lineTo(sx - k * 60 + 18, 8 + k * 24 - 7);
      c.stroke();
    }
  } else {
    // 白天的雲（慢慢飄）
    for (let i = 0; i < 7; i += 1) {
      const x = ((i * 157 + d.seconds * (2 + (i % 3))) % (W + 120)) - 60;
      const y = 8 + ((i * 23) % 26);
      for (const [dx, dy, k] of [[0, 0, 1], [-12, 3, 0.7], [12, 2, 0.75], [-4, -4, 0.6]] as const) {
        c.fillStyle = 'rgba(255,255,255,0.8)';
        c.beginPath();
        c.ellipse(x + dx, y + dy, 16 * k, 5 * k + 1, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  // 山谷的雲海：早上（5～10 點）最濃，下午淡淡一層
  const h = taiwanHour();
  const thick = h >= 5 && h < 10 ? 1 : h >= 15 && h < 18 ? 0.75 : 0.5;
  for (let i = 0; i < 26; i += 1) {
    const x = ((i * 113 + d.seconds * (1.5 + (i % 3) * 0.8)) % (W + 140)) - 70;
    const y = QJ.mountainBase * T + 4 + ((i * 29) % 24);
    const w = 22 + ((i * 17) % 22);
    const a = (0.32 + ((i * 7) % 4) / 18) * thick * (d.night ? 0.45 : 1);
    for (const [dx, dy, k] of [[0, 0, 1], [-w * 0.6, 3, 0.7], [w * 0.6, 2, 0.75], [-w * 0.2, -4, 0.6], [w * 0.3, -3, 0.55]] as const) {
      c.fillStyle = `rgba(255,255,255,${a})`;
      c.beginPath();
      c.ellipse(x + dx, y + dy, w * k, 6 * k + 2, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}
// 谷底的雲（從崖壁下飄過）
function drawGorgeMist(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const g = QJ.gorge;
  c.save();
  c.beginPath();
  c.rect(g.x0 * T + 40, g.face * T - 4, W - g.x0 * T - 40, (g.y1 - g.face) * T + 2);
  c.clip();
  for (let i = 0; i < 9; i += 1) {
    const span = (g.x1 - g.x0) * T + 120;
    const x = g.x0 * T + (((i * 97 + d.seconds * (2 + (i % 3))) % span) - 60);
    const y = (g.face + 0.6 + ((i * 0.53) % 2.2)) * T;
    c.fillStyle = `rgba(255,255,255,${d.night ? 0.18 : 0.42})`;
    for (const [dx, k] of [[0, 1], [-14, 0.7], [14, 0.75]] as const) {
      c.beginPath();
      c.ellipse(x + dx, y, 20 * k, 6 * k, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

// ── 綿羊：白毛蓬蓬、黑臉黑腳（x、by 是 px，by 是腳底）──
interface SheepLook {
  wool: number;
  graze: boolean;
  hop: number;
  step: number;
  sleep: boolean;
  scale: number;
}
function drawSheep(c: CanvasRenderingContext2D, x: number, by: number, dir: number, o: SheepLook): void {
  const cx = Math.round(x);
  c.save();
  c.translate(cx, Math.round(by));
  if (o.scale !== 1) c.scale(o.scale, o.scale);
  if (dir < 0) c.scale(-1, 1);
  // 影子
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 0, 8, 2, 0, 0, Math.PI * 2);
  c.fill();
  const lift = -Math.round(o.hop);
  if (o.sleep) {
    // 趴著睡：毛團貼地、頭縮在身體前面、閉眼
    puff(c, 0, -5, 8, 4.4, 1);
    c.fillStyle = '#26222a';
    c.beginPath();
    c.ellipse(7, -3, 3, 2.6, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#26222a', 3, -5, 2, 1);
    px(c, '#8a8090', 7, -3, 2, 1);
    c.restore();
    return;
  }
  // 腳（黑）：走路時前後交錯
  const legs: [number, number][] = [[-5, 0], [-3, 1], [3, 0], [5, 1]];
  for (const [lx, alt] of legs) {
    const up = o.step === alt ? 1 : 0;
    px(c, '#1f1c22', lx, -5 + lift - up, 2, 5 - (o.hop > 0.5 ? 2 : 0));
  }
  const bodyY = -9 + lift;
  if (o.wool > 0.12) {
    puff(c, 0, bodyY, 5.5 + o.wool * 2.6, 3.6 + o.wool * 1.8, o.wool);
  } else {
    // 剪完毛：瘦瘦的、奶油粉色的身體
    c.fillStyle = '#efdcc8';
    c.beginPath();
    c.ellipse(0, bodyY + 1, 5.6, 3.2, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#d9c2ac', -5, bodyY + 3, 10, 1);
    px(c, '#ffffff', -3, bodyY - 1, 3, 1);
  }
  // 尾巴
  c.fillStyle = o.wool > 0.12 ? '#f2efe6' : '#efdcc8';
  c.beginPath();
  c.arc(-7 - o.wool * 1.6, bodyY - 1, 1.8, 0, Math.PI * 2);
  c.fill();
  // 頭（黑臉）、耳朵往兩邊、白眼睛、頭頂一撮毛
  const hx = 6 + o.wool * 1.8;
  const hy = o.graze ? bodyY + 6 : bodyY - 3;
  c.fillStyle = '#26222a';
  c.beginPath();
  c.ellipse(hx + 1.5, hy + 1, 3.2, 3.8, o.graze ? 0.6 : 0.3, 0, Math.PI * 2);
  c.fill();
  // 耳朵（往兩邊伸出去）
  px(c, '#26222a', hx - 3, hy - 1, 3, 2);
  px(c, '#3a3440', hx + 3, hy - 2, 3, 2);
  // 眼睛（白點）、鼻子
  px(c, '#ffffff', hx + 2, hy, 1, 1);
  px(c, '#5a5060', hx + 3, hy + 3, 2, 1);
  if (o.wool > 0.3) {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(hx - 0.5, hy - 2.6, 1.8, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
// 一團羊毛：一圈小圓疊成蓬蓬的毛邊，下緣灰一點、上緣亮一點
function puff(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, wool: number): void {
  const n = 10;
  const r = 1.8 + wool * 1.3;
  c.fillStyle = '#d8d4c8';
  for (let k = 0; k < n; k += 1) {
    const a = (k / n) * Math.PI * 2;
    if (Math.sin(a) < 0) continue;
    c.beginPath();
    c.arc(x + Math.cos(a) * rx, y + Math.sin(a) * ry + 0.8, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#f6f4ee';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  for (let k = 0; k < n; k += 1) {
    const a = (k / n) * Math.PI * 2;
    c.fillStyle = Math.sin(a) > 0.3 ? '#e4e0d6' : '#f8f6f0';
    c.beginPath();
    c.arc(x + Math.cos(a) * rx, y + Math.sin(a) * ry, r, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.ellipse(x - rx * 0.25, y - ry * 0.4, rx * 0.45, ry * 0.3, 0, 0, Math.PI * 2);
  c.fill();
}

// ── 牧羊犬（邊境牧羊犬：黑背、白胸白頸、白尾巴尖）──
function drawDog(c: CanvasRenderingContext2D, x: number, by: number, dir: number, pose: 'run' | 'sit' | 'lie' | 'sleep', seconds: number): void {
  c.save();
  c.translate(Math.round(x), Math.round(by));
  if (dir < 0) c.scale(-1, 1);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 0, 7, 1.6, 0, 0, Math.PI * 2);
  c.fill();
  const K = '#1e1c22';
  const Wt = '#f4f2ea';
  if (pose === 'run') {
    const f = Math.floor(seconds * 10) % 2;
    // 腿：跑步時前後張開
    px(c, K, -5 + (f ? -1 : 1), -4, 2, 4);
    px(c, Wt, 3 + (f ? 1 : -1), -4, 2, 4);
    px(c, K, -3 + (f ? 1 : -1), -4, 2, 3);
    px(c, Wt, 5 + (f ? -1 : 1), -4, 2, 3);
    px(c, K, -6, -8, 12, 4);
    px(c, Wt, 2, -6, 5, 2);
    px(c, K, -9, -9, 4, 2);
    px(c, Wt, -11, -10, 2, 2);
    // 頭
    px(c, K, 5, -12, 5, 5);
    px(c, Wt, 8, -12, 1, 4);
    px(c, Wt, 9, -9, 3, 2);
    px(c, K, 5, -13, 2, 2);
    px(c, '#ffffff', 8, -11, 1, 1);
    px(c, Wt, 5, -8, 3, 2);
    px(c, '#f06a7a', 10, -8, 1, 2);
  } else if (pose === 'sit') {
    px(c, K, -4, -6, 6, 6);
    px(c, Wt, 1, -9, 4, 9);
    px(c, Wt, 2, -2, 3, 2);
    px(c, K, -6, -2, 3, 2);
    px(c, Wt, -7, -2, 1, 1);
    px(c, K, 1, -15, 6, 6);
    px(c, Wt, 4, -15, 1, 5);
    px(c, Wt, 5, -11, 3, 2);
    px(c, K, 1, -16, 2, 2);
    px(c, K, 5, -16, 2, 2);
    px(c, '#ffffff', 5, -13, 1, 1);
  } else {
    // 趴著（sleep 閉眼）
    px(c, K, -6, -4, 11, 4);
    px(c, Wt, 1, -3, 4, 3);
    px(c, K, -9, -2, 4, 2);
    px(c, Wt, -10, -2, 1, 1);
    px(c, K, 4, -8, 5, 5);
    px(c, Wt, 6, -8, 1, 4);
    px(c, Wt, 7, -5, 3, 2);
    px(c, K, 4, -9, 2, 2);
    px(c, pose === 'sleep' ? '#555060' : '#ffffff', 7, -7, 1, 1);
  }
  c.restore();
}

// ── 綿羊秀：照真實時間，每 180 秒一場（每逢 0、3、6…分開始）──
const CYCLE = 180;
const P = {
  gather0: 2,
  gather1: 10,
  drive0: 12,
  drive1: 24,
  enter1: 36,
  shear0: 45,
  cut0: 48,
  cut1: 100,
  bow1: 106,
  back1: 110,
  release0: 112,
  release1: 134,
} as const;
interface SheepDef {
  home: [number, number];
  pen: [number, number];
}
// 秀裡的 10 隻羊：平常在北邊草坡上吃草（home），進圍欄後站的位置（pen）
const SHOW_SHEEP: SheepDef[] = [
  { home: [13.6, 11.2], pen: [16.6, 21] },
  { home: [17, 12.6], pen: [18.4, 22.6] },
  { home: [20.4, 10.8], pen: [16.6, 24.2] },
  { home: [23.8, 13.2], pen: [20, 24.4] },
  { home: [27.2, 11.4], pen: [20.6, 21.4] },
  { home: [30.4, 13.4], pen: [21.8, 23.2] },
  { home: [33.2, 11], pen: [23.4, 24.4] },
  { home: [15.4, 14.6], pen: [25.4, 23.2] },
  { home: [25.8, 15.2], pen: [27.2, 24.3] },
  { home: [31.4, 15.6], pen: [29.4, 22.6] },
];
// 不參加表演、一直在草原上的羊（有兩隻小羊）；晚上睡在羊舍前面
const EXTRA_SHEEP: { home: [number, number]; bed: [number, number]; scale: number }[] = [
  { home: [3, 12.2], bed: [9.2, 23.6], scale: 1 },
  { home: [5, 15], bed: [10.6, 24.4], scale: 1 },
  { home: [2.8, 19.4], bed: [12, 23.5], scale: 1 },
  { home: [4.8, 25.6], bed: [8.6, 24.8], scale: 0.7 },
  { home: [3.4, 27.4], bed: [11.4, 25.1], scale: 0.7 },
  { home: [42, 8.8], bed: [40.6, 8.8], scale: 1 },
  { home: [52.4, 8.9], bed: [53.4, 8.9], scale: 0.7 },
  { home: [35.4, 23.4], bed: [13, 25.3], scale: 1 },
];
const C0: [number, number] = [22.6, 12.6];
const G1: [number, number] = [17.7, 16.4];
const GATE: [number, number] = [17.7, 19];
const STAGE_SPOT: [number, number] = [25.9, 20.5];
const STAGE_LIFT = 8;
// 羊群隊形：照黃金角排成一團
const OFFSETS: [number, number][] = SHOW_SHEEP.map((_, i) => {
  const a = i * 2.4;
  const r = 0.82 * Math.sqrt(i + 0.6);
  return [Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.72];
});

interface SheepPose {
  x: number;
  y: number;
  dir: number;
  graze: boolean;
  hop: number;
  walking: boolean;
  wool: number;
  sleep: boolean;
  onStage: boolean;
}
// 平常吃草：走一小段、停下來低頭吃草，偶爾原地跳一下
function grazePose(home: [number, number], i: number, t: number): SheepPose {
  const u = (t + i * 3.7) / 9;
  const seg = Math.floor(u);
  const f = u - seg;
  const pt = (s: number): [number, number] => [home[0] + (hash(s, i) - 0.5) * 2.4, home[1] + (hash(s, i + 50) - 0.5) * 0.9];
  const a = pt(seg - 1);
  const b = pt(seg);
  const dir = b[0] >= a[0] ? 1 : -1;
  if (f < 0.3) {
    const k = ease(f / 0.3);
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), dir, graze: false, hop: 0, walking: true, wool: 1, sleep: false, onStage: false };
  }
  const hop = hash(seg, i + 99) < 0.22 && f < 0.42 ? Math.sin(((f - 0.3) / 0.12) * Math.PI) * 5 : 0;
  return { x: b[0], y: b[1], dir, graze: f > 0.44 && f < 0.93, hop, walking: false, wool: 1, sleep: false, onStage: false };
}
function walkTo(from: [number, number], to: [number, number], k: number): SheepPose {
  const kk = clamp01(k);
  return { x: lerp(from[0], to[0], kk), y: lerp(from[1], to[1], kk), dir: to[0] >= from[0] ? 1 : -1, graze: false, hop: 0, walking: kk > 0 && kk < 1, wool: 1, sleep: false, onStage: false };
}
// 沿著幾個點走（照距離分配進度）
function walkPath(pts: [number, number][], k: number): SheepPose {
  const kk = clamp01(k);
  const lens = pts.slice(1).map((b, j) => {
    const a = pts[j] ?? b;
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  });
  const total = lens.reduce((s, v) => s + v, 0) || 1;
  let d = kk * total;
  for (let j = 0; j < lens.length; j += 1) {
    const len = lens[j] ?? 0;
    const a = pts[j];
    const b = pts[j + 1];
    if (!a || !b) break;
    if (d <= len || j === lens.length - 1) {
      const pose = walkTo(a, b, len ? d / len : 1);
      return { ...pose, walking: kk > 0 && kk < 1 };
    }
    d -= len;
  }
  const last = pts[pts.length - 1] ?? [0, 0];
  return walkTo(last, last, 1);
}
// 圍欄東邊的羊：先往南繞過舞台再過去
const PEN_MID: [number, number] = [19.6, 22.9];
function penRoute(pen: [number, number]): [number, number][] {
  return pen[0] > 21 ? [GATE, PEN_MID, pen] : [GATE, pen];
}
function showTime(abs: number): { t: number; cycle: number } {
  return { t: ((abs % CYCLE) + CYCLE) % CYCLE, cycle: Math.floor(abs / CYCLE) };
}
function penPose(def: SheepDef, i: number, t: number): SheepPose {
  const wob = Math.sin(t * 0.35 + i * 1.3);
  return { x: def.pen[0] + wob * 0.3, y: def.pen[1], dir: Math.cos(t * 0.35 + i * 1.3) >= 0 ? 1 : -1, graze: Math.sin(t * 0.21 + i) > 0.1, hop: 0, walking: false, wool: 1, sleep: false, onStage: false };
}
function showSheepPose(i: number, abs: number): SheepPose {
  const def = SHOW_SHEEP[i] ?? { home: [20, 12] as [number, number], pen: [20, 22] as [number, number] };
  if (NIGHT) return { x: def.pen[0], y: def.pen[1], dir: i % 2 ? 1 : -1, graze: false, hop: 0, walking: false, wool: 1, sleep: true, onStage: false };
  const { t, cycle } = showTime(abs);
  const off = OFFSETS[i] ?? [0, 0];
  const star = cycle % SHOW_SHEEP.length === i;
  const t0 = abs - t;
  const graze = () => grazePose(def.home, i, abs);
  if (t < P.gather0) return graze();
  if (t < P.gather1) {
    // 牧羊犬跑到後面，羊抬頭、往中間聚攏
    const g = grazePose(def.home, i, abs);
    const k = ease(clamp01((t - P.gather0) / (P.gather1 - P.gather0 - 1 - (i % 3) * 0.6)));
    const to: [number, number] = [C0[0] + off[0] * 1.1, C0[1] + off[1] * 1.1];
    return { ...walkTo([g.x, g.y], to, k), walking: k > 0 && k < 1 };
  }
  if (t < P.drive1) {
    // 被趕著往圍欄門口走：羊群散開又聚攏、左右晃
    const k = ease(clamp01((t - P.drive0) / (P.drive1 - P.drive0)));
    const spread = t < P.drive0 ? 1.1 : 1.1 + 0.32 * Math.sin(((t - P.drive0) / (P.drive1 - P.drive0)) * Math.PI * 3);
    const sway = t < P.drive0 ? 0 : Math.sin((t - P.drive0) * 0.9) * 0.35 * Math.sin(((t - P.drive0) / (P.drive1 - P.drive0)) * Math.PI);
    const cx = lerp(C0[0], G1[0], k) + sway;
    const cy = lerp(C0[1], G1[1], k);
    return { x: cx + off[0] * spread, y: cy + off[1] * spread, dir: -1, graze: false, hop: 0, walking: t >= P.drive0, wool: 1, sleep: false, onStage: false };
  }
  const start: [number, number] = [G1[0] + off[0] * 1.1, G1[1] + off[1] * 1.1];
  if (t < P.enter1) {
    // 一隻隻擠進門，再散到自己的位置
    const order = (i * 7) % SHOW_SHEEP.length;
    const p = clamp01((t - P.drive1 - order * 0.9) / 3.2);
    return walkPath([start, ...penRoute(def.pen)], p);
  }
  if (star && t >= P.shear0 && t < P.back1) {
    if (t < P.cut0) return walkTo(def.pen, STAGE_SPOT, (t - P.shear0) / (P.cut0 - P.shear0));
    if (t < P.back1 - 4) {
      const wool = 1 - clamp01((t - P.cut0) / (P.cut1 - P.cut0));
      // 剪完：開心地跳兩下
      const hop = t >= P.cut1 + 1 && t < P.bow1 ? Math.abs(Math.sin((t - P.cut1 - 1) * Math.PI * 0.8)) * 7 : 0;
      return { x: STAGE_SPOT[0], y: STAGE_SPOT[1], dir: -1, graze: false, hop, walking: false, wool, sleep: false, onStage: true };
    }
    return { ...walkTo(STAGE_SPOT, def.pen, (t - (P.back1 - 4)) / 4), wool: 0 };
  }
  const wool = star && t >= P.back1 ? 0 : 1;
  if (t < P.release0) return { ...penPose(def, i, t), wool };
  if (t < P.release1) {
    // 放羊：開門、一隻隻走回草坡（終點剛好接上之後吃草的位置）
    const end = grazePose(def.home, i, t0 + P.release1);
    const p = clamp01((t - P.release0 - ((i * 3) % SHOW_SHEEP.length) * 1.1) / 9);
    const pen = penPose(def, i, P.release0);
    const pose = walkPath([[pen.x, pen.y], ...penRoute(def.pen).slice(0, -1).reverse(), [end.x, end.y]], p);
    return { ...pose, wool };
  }
  return { ...graze(), wool };
}
function extraSheepPose(i: number, abs: number): SheepPose {
  const e = EXTRA_SHEEP[i];
  if (!e) return grazePose([4, 20], i, abs);
  if (NIGHT) return { x: e.bed[0], y: e.bed[1], dir: i % 2 ? 1 : -1, graze: false, hop: 0, walking: false, wool: 1, sleep: true, onStage: false };
  return grazePose(e.home, i + 20, abs);
}
function drawSheepPose(c: CanvasRenderingContext2D, p: SheepPose, scale: number, seconds: number, i: number): void {
  const step = p.walking ? Math.floor(seconds * 7 + i) % 2 : -1;
  drawSheep(c, p.x * T, p.y * T - (p.onStage ? STAGE_LIFT : 0), p.dir, { wool: p.wool, graze: p.graze, hop: p.hop, step, sleep: p.sleep, scale });
  if (p.sleep) {
    // 睡覺的 z
    const k = (seconds * 0.5 + i * 0.37) % 1;
    text(c, 'z', p.x * T + 6 + k * 4, p.y * T - 10 - k * 8, `rgba(255,255,255,${0.9 * (1 - k)})`, `700 ${5 + Math.round(k * 2)}px ${FONT_TC}`);
  }
}

// 狗的位置：白天跟著秀跑，晚上睡在羊舍門口
const DOG_SIT: [number, number] = [20.4, 17.7];
const DOG_ASIDE: [number, number] = [21.6, 17.1];
function flockCenter(t: number): [number, number] {
  if (t < P.drive0) return C0;
  const k = ease(clamp01((t - P.drive0) / (P.drive1 - P.drive0)));
  return [lerp(C0[0], G1[0], k), lerp(C0[1], G1[1], k)];
}
function dogPose(abs: number): { x: number; y: number; dir: number; pose: 'run' | 'sit' | 'lie' | 'sleep' } {
  if (NIGHT) return { x: 11.2, y: 22.9, dir: 1, pose: 'sleep' };
  const { t } = showTime(abs);
  const seg = (a: [number, number], b: [number, number], k: number) => {
    const kk = ease(clamp01(k));
    return { x: lerp(a[0], b[0], kk), y: lerp(a[1], b[1], kk), dir: b[0] >= a[0] ? 1 : -1, pose: 'run' as const };
  };
  if (t < P.gather0) return { x: DOG_SIT[0], y: DOG_SIT[1], dir: 1, pose: 'sit' };
  const behind: [number, number] = [C0[0], C0[1] - 2.6];
  if (t < P.gather0 + 3) return seg(DOG_SIT, [27.6, 13.6], (t - P.gather0) / 3);
  if (t < P.gather0 + 6) return seg([27.6, 13.6], behind, (t - P.gather0 - 3) / 3);
  if (t < P.drive1 + 8) {
    // 在羊群後面左右來回跑（越接近門口越收）
    const amp = Math.min(1, (t - P.gather0 - 6) / 2) * (t > P.drive1 ? Math.max(0, 1 - (t - P.drive1) / 8) : 1);
    const [cx, cy] = t > P.drive1 ? G1 : flockCenter(t);
    const w = t - P.gather0 - 6;
    const dx = Math.sin(w * 1.7) * 2.4 * amp;
    return { x: cx + dx, y: cy - 2.6 - Math.cos(w * 1.7) * 0.4 * amp, dir: Math.cos(w * 1.7) >= 0 ? 1 : -1, pose: amp > 0.05 ? 'run' : 'sit' };
  }
  const back: [number, number] = [G1[0], G1[1] - 2.6];
  if (t < P.drive1 + 12) return seg(back, DOG_SIT, (t - P.drive1 - 8) / 4);
  if (t < P.release0) return { x: DOG_SIT[0], y: DOG_SIT[1], dir: -1, pose: 'sit' };
  if (t < P.release0 + 1.2) return seg(DOG_SIT, DOG_ASIDE, (t - P.release0) / 1.2);
  if (t < P.release1) return { x: DOG_ASIDE[0], y: DOG_ASIDE[1], dir: -1, pose: 'sit' };
  if (t < P.release1 + 1.2) return seg(DOG_ASIDE, DOG_SIT, (t - P.release1) / 1.2);
  return { x: DOG_SIT[0], y: DOG_SIT[1], dir: -1, pose: 'lie' };
}

// 舞台上：剪毛師、一塊塊掉下來的羊毛、旁邊越堆越高的羊毛
const SHEARER = lookColors(1, 2);
const HOST = lookColors(3, 6, { body: 1 });
function drawStageActors(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const lift = STAGE_LIFT;
  // 主持人（站在舞台西邊，拿麥克風）
  const hx = Math.round((ST.x0 + 0.75) * T);
  const hy = Math.round((ST.y0 + 1.1) * T) - lift;
  if (!d.night) {
    const host = getAvatarFrame(HOST, 'down', 'idle');
    c.drawImage(host, hx - Math.round(host.width / 2), hy + 5 - host.height);
    px(c, '#2a2d33', hx + 4, hy - 12, 1, 4);
    px(c, '#15171f', hx + 3, hy - 14, 3, 2);
  }
  if (d.night) return;
  const { t } = showTime(nowS());
  // 羊毛堆：剪下來的一塊塊堆在舞台東邊
  const pileX = (STAGE_SPOT[0] + 2.2) * T;
  const pileY = STAGE_SPOT[1] * T - lift + 1;
  const pieces = 13;
  const cutK = clamp01((t - P.cut0) / (P.cut1 - P.cut0));
  const fallen = t < P.cut0 || t >= P.release0 ? 0 : Math.floor(cutK * pieces + 0.0001);
  // 收進麻布袋（謝幕後）
  const bagK = clamp01((t - P.bow1) / (P.release0 - P.bow1));
  const pileN = t >= P.bow1 ? fallen * (1 - bagK) : fallen;
  if (pileN > 0.2) {
    const r = 2 + Math.sqrt(pileN) * 2.2;
    puff(c, pileX, pileY - r * 0.55, r, r * 0.55, 0.8);
  }
  if (t >= P.bow1 && t < P.release0 + 30) {
    // 麻布袋
    const s = 3 + bagK * 4;
    px(c, '#c8a46a', Math.round(pileX + 10 - s), Math.round(pileY - s * 2), Math.round(s * 2), Math.round(s * 2));
    px(c, '#a88448', Math.round(pileX + 10 - s), Math.round(pileY - s * 2), Math.round(s * 2), 1);
  }
  // 正在掉下來的那一塊
  if (t >= P.cut0 && t < P.cut1) {
    const per = (P.cut1 - P.cut0) / pieces;
    const k = ((t - P.cut0) % per) / per;
    if (k < 0.25) {
      const f = k / 0.25;
      const sx = STAGE_SPOT[0] * T + Math.sin(Math.floor((t - P.cut0) / per) * 2.1) * 4;
      const sy = STAGE_SPOT[1] * T - lift - 10;
      puff(c, lerp(sx, pileX - 2, f), lerp(sy, pileY - 3, f * f), 2.4, 1.8, 0.4);
    }
  }
  // 剪毛師：站在羊後面，剪刀跟著剪
  const sx = Math.round((STAGE_SPOT[0] + 1.15) * T);
  const sy = Math.round((STAGE_SPOT[1] - 0.15) * T) - lift;
  const shearer = getAvatarFrame(SHEARER, t >= P.cut0 && t < P.cut1 ? 'left' : 'down', 'idle');
  c.drawImage(shearer, sx - Math.round(shearer.width / 2), sy + 5 - shearer.height);
  if (t >= P.cut0 && t < P.cut1) {
    const k = Math.sin(t * 2.2);
    px(c, '#9aa3b2', Math.round(sx - 15 + k * 4), sy - 9 + Math.round(Math.cos(t * 3) * 2), 4, 2);
    px(c, '#3a3d45', Math.round(sx - 11 + k * 4), sy - 9 + Math.round(Math.cos(t * 3) * 2), 4, 2);
  }
}

// 「咩～」：每隔幾秒有一隻羊叫一聲
function drawBaa(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (d.night) return;
  const abs = nowS();
  const slot = Math.floor(abs / 6);
  const k = (abs / 6) % 1;
  if (k > 0.45) return;
  const i = Math.floor(hash(slot, 5) * (SHOW_SHEEP.length + EXTRA_SHEEP.length));
  const p = i < SHOW_SHEEP.length ? showSheepPose(i, abs) : extraSheepPose(i - SHOW_SHEEP.length, abs);
  const x = p.x * T + 2;
  const y = p.y * T - (p.onStage ? STAGE_LIFT : 0) - 22 - k * 8;
  const a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.35;
  c.globalAlpha = Math.max(0, a);
  px(c, '#ffffff', Math.round(x - 10), Math.round(y - 5), 20, 10);
  px(c, '#ffffff', Math.round(x - 2), Math.round(y + 5), 3, 2);
  text(c, '咩～', x, y, '#3a3440', `800 7px ${FONT_TC}`);
  c.globalAlpha = 1;
}

// ── 圍欄（木頭柵欄）、舞台、看台、時刻牌、羊舍 ──
function fenceRun(c: CanvasRenderingContext2D, x0: number, x1: number, by: number): void {
  for (let x = x0; x <= x1 + 0.01; x += 12) {
    px(c, 'rgba(0,0,0,0.2)', Math.round(x) - 1, by, 4, 2);
    px(c, '#6a4428', Math.round(x), by - 13, 3, 13);
    px(c, '#8a5a32', Math.round(x), by - 13, 1, 13);
  }
  px(c, '#9a6a3e', x0, by - 11, x1 - x0 + 3, 2);
  px(c, '#b5804a', x0, by - 11, x1 - x0 + 3, 1);
  px(c, '#9a6a3e', x0, by - 6, x1 - x0 + 3, 2);
}
function sideFence(c: CanvasRenderingContext2D, x: number, y0: number, y1: number): void {
  for (let y = y0; y <= y1 + 0.01; y += 10) {
    px(c, '#6a4428', x, Math.round(y) - 13, 3, 13);
    px(c, '#8a5a32', x, Math.round(y) - 13, 1, 13);
  }
  px(c, '#9a6a3e', x + 1, y0 - 11, 1, y1 - y0);
  px(c, '#9a6a3e', x + 1, y0 - 6, 1, y1 - y0);
}
function gateOpen(): boolean {
  if (NIGHT) return false;
  const { t } = showTime(nowS());
  return (t > P.drive1 - 3 && t < P.enter1 + 1) || (t > P.release0 - 1 && t < P.release1 + 1);
}
function drawArenaNorth(c: CanvasRenderingContext2D): void {
  const by = A.y0 * T;
  fenceRun(c, A.x0 * T, A.gate0 * T, by);
  fenceRun(c, A.gate1 * T, A.x1 * T, by);
  sideFence(c, A.x0 * T, by, A.y1 * T);
  sideFence(c, A.x1 * T - 3, by, A.y1 * T);
  // 門：開的時候往外轉開
  const gx = A.gate0 * T + 3;
  const gw = (A.gate1 - A.gate0) * T - 3;
  if (gateOpen()) {
    px(c, '#9a6a3e', gx, by - 24, 2, 20);
    for (const y of [-22, -17, -12]) px(c, '#b5804a', gx - 3, by + y, 3, 2);
  } else {
    for (const y of [-11, -6]) px(c, '#b5804a', gx, by + y, gw, 2);
    c.strokeStyle = '#9a6a3e';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(gx, by - 4);
    c.lineTo(gx + gw, by - 12);
    c.stroke();
  }
}
function drawArenaSouth(c: CanvasRenderingContext2D): void {
  fenceRun(c, A.x0 * T, A.x1 * T - 3, A.y1 * T);
}
function stageSprite(): HTMLCanvasElement {
  const w = Math.round((ST.x1 - ST.x0) * T);
  const deep = Math.round((ST.y1 - ST.y0) * T);
  const h = deep + 40;
  return cached('qj-stage', w, h, (c) => {
    const top = 40 - STAGE_LIFT;
    // 背板：木框＋綠色的布幕＋招牌
    px(c, '#6a4428', 2, 4, 3, top + 4);
    px(c, '#6a4428', w - 5, 4, 3, top + 4);
    px(c, '#2f7a4a', 5, 10, w - 10, top - 6);
    for (let x = 7; x < w - 7; x += 6) px(c, '#3a8a56', x, 10, 2, top - 6);
    px(c, '#f4ecd8', 6, 2, w - 12, 12);
    px(c, '#c0453a', 6, 2, w - 12, 1);
    px(c, '#c0453a', 6, 13, w - 12, 1);
    text(c, '剪羊毛秀', w / 2 - 14, 8, '#7a3a20', `900 7px ${FONT_TC}`);
    text(c, 'SHEARING', w / 2 + 20, 8.5, '#7a3a20', `800 5px ${FONT_TC}`);
    // 小羊的圖案
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(w / 2 + 2, 24, 7, 4, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#26222a', w / 2 + 8, 22, 3, 4);
    // 台面（木板）＋前面的厚度
    px(c, '#b5804a', 0, top, w, deep);
    for (let y = top; y < top + deep; y += 4) px(c, '#9a6a3e', 0, y, w, 1);
    px(c, '#c9945a', 0, top, w, 1);
    px(c, '#7a5230', 0, top + deep, w, STAGE_LIFT);
    for (let x = 4; x < w; x += 10) px(c, '#5a3a22', x, top + deep, 1, STAGE_LIFT);
    px(c, 'rgba(0,0,0,0.25)', 0, h - 1, w, 1);
  });
}
// 看台的長板凳（面向圍欄、背對畫面）
function drawBleacher(c: CanvasRenderingContext2D, x: number, y: number): void {
  const x0 = Math.round((x - 1.1) * T);
  const w = Math.round(2.2 * T) + 1;
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', x0, by + 1, w, 3);
  px(c, '#9a6a3e', x0, by - 5, w, 4);
  px(c, '#b5804a', x0, by - 5, w, 1);
  px(c, '#5a3a22', x0 + 3, by - 1, 2, 3);
  px(c, '#5a3a22', x0 + w - 5, by - 1, 2, 3);
}
function drawBleacherBack(c: CanvasRenderingContext2D, x: number, y: number): void {
  const x0 = Math.round((x - 1.1) * T);
  const w = Math.round(2.2 * T) + 1;
  const by = Math.round(y * T);
  px(c, '#8a5a32', x0, by - 4, w, 3);
  px(c, '#a8703f', x0, by - 4, w, 1);
  px(c, '#5a3a22', x0 + 4, by - 1, 2, 4);
  px(c, '#5a3a22', x0 + w - 6, by - 1, 2, 4);
}
// 時刻牌：寫著每 3 分鐘一場，下面一行是現在的狀態（倒數）
const SIGN = { x: 15.4, y: 27.6 };
function showStatus(): { zh: string; en: string; color: string } {
  if (NIGHT) return { zh: '今日表演結束', en: 'SEE YOU TOMORROW', color: '#c8d0e0' };
  const { t } = showTime(nowS());
  if (t < P.enter1) return { zh: '牧羊犬趕羊中', en: 'HERDING', color: '#ffd23f' };
  if (t < P.cut0) return { zh: '準備剪羊毛', en: 'GET READY', color: '#ffd23f' };
  if (t < P.cut1) return { zh: '剪羊毛中', en: 'SHEARING NOW', color: '#ffd23f' };
  if (t < P.release1) return { zh: '謝幕・放羊', en: 'BACK TO PASTURE', color: '#9ae66a' };
  const left = Math.ceil(CYCLE - t);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  return { zh: `下一場 ${mm}:${ss}`, en: `NEXT SHOW ${mm}:${ss}`, color: '#ffffff' };
}
function drawShowSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(SIGN.x * T);
  const by = Math.round(SIGN.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 18, by, 36, 3);
  px(c, '#5a3a22', cx - 14, by - 14, 3, 14);
  px(c, '#5a3a22', cx + 11, by - 14, 3, 14);
  px(c, '#7a5230', cx - 19, by - 44, 38, 32);
  px(c, '#f4ecd8', cx - 17, by - 42, 34, 15);
  text(c, '綿羊秀', cx, by - 38, '#2f5a3a', `900 7px ${FONT_TC}`);
  text(c, '每 3 分鐘一場', cx, by - 31, '#7a3a20', `800 5px ${FONT_TC}`);
  const s = showStatus();
  px(c, '#1e2a22', cx - 17, by - 26, 34, 12);
  text(c, s.zh, cx, by - 22.5, s.color, `800 5px ${FONT_TC}`, 'center', 32);
  text(c, s.en, cx, by - 17, s.color, `700 3.5px ${FONT_TC}`, 'center', 32);
}
// 羊舍：紅色的穀倉（斜折的屋頂、白邊、X 形的門、閣樓的乾草）
function barnSprite(): HTMLCanvasElement {
  const b = QJ.barn;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = 70;
  return cached('qj-barn', w, h, (c) => {
    const cx = w / 2;
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    // 牆
    px(c, '#b8443a', 4, 30, w - 8, h - 32);
    for (let x = 6; x < w - 4; x += 5) px(c, '#a23a32', x, 30, 1, h - 32);
    // 斜折的屋頂（gambrel）
    c.fillStyle = '#5a3a32';
    c.beginPath();
    c.moveTo(0, 32);
    c.lineTo(10, 14);
    c.lineTo(cx, 4);
    c.lineTo(w - 10, 14);
    c.lineTo(w, 32);
    c.closePath();
    c.fill();
    c.fillStyle = '#c0504a';
    c.beginPath();
    c.moveTo(6, 32);
    c.lineTo(14, 16);
    c.lineTo(cx, 8);
    c.lineTo(w - 14, 16);
    c.lineTo(w - 6, 32);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f4f2ea';
    c.lineWidth = 2;
    c.stroke();
    // 閣樓的窗（乾草）
    px(c, '#f4f2ea', cx - 8, 16, 16, 12);
    px(c, '#3a2a22', cx - 6, 18, 12, 10);
    px(c, '#e8c86a', cx - 6, 23, 12, 5);
    px(c, '#d4b050', cx - 4, 21, 3, 2);
    // 大門：白框、X 形
    const dw = 26;
    const dy = 40;
    px(c, '#f4f2ea', cx - dw / 2 - 2, dy - 2, dw + 4, h - dy);
    px(c, '#8a2e28', cx - dw / 2, dy, dw, h - dy - 2);
    c.strokeStyle = '#f4f2ea';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx - dw / 2, dy);
    c.lineTo(cx, h - 2);
    c.moveTo(cx, dy);
    c.lineTo(cx - dw / 2, h - 2);
    c.moveTo(cx, dy);
    c.lineTo(cx + dw / 2, h - 2);
    c.moveTo(cx + dw / 2, dy);
    c.lineTo(cx, h - 2);
    c.stroke();
    px(c, '#f4f2ea', cx - 1, dy, 2, h - dy - 2);
    // 牌子
    px(c, '#f4ecd8', 6, 34, 16, 9);
    text(c, '羊舍', 14, 38.5, '#7a3a20', `900 5px ${FONT_TC}`);
  });
}
// 乾草捆
function drawHay(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by, 18, 2);
  px(c, '#d9b85a', cx - 8, by - 9, 16, 9);
  px(c, '#e8cc72', cx - 8, by - 9, 16, 2);
  px(c, '#b8963e', cx - 8, by - 1, 16, 1);
  px(c, '#a07a32', cx - 4, by - 9, 1, 9);
  px(c, '#a07a32', cx + 3, by - 9, 1, 9);
  for (let k = 0; k < 5; k += 1) px(c, '#f2dc8a', cx - 7 + k * 3, by - 6 + (k % 2) * 2, 2, 1);
}

// ── 高空步道南邊的欄杆（擋在走在步道上的人前面）、步道的牌子、看山長椅 ──
function railing(c: CanvasRenderingContext2D, x0: number, x1: number, by: number): void {
  for (let x = x0; x <= x1; x += 10) {
    px(c, '#3a3d45', Math.round(x), by - 11, 2, 11);
  }
  px(c, '#8a5a32', x0, by - 12, x1 - x0, 3);
  px(c, '#a8703f', x0, by - 12, x1 - x0, 1);
  px(c, '#5a5d66', x0, by - 6, x1 - x0, 1);
}
function drawSkywalkRail(c: CanvasRenderingContext2D, part: 'w' | 'e' | 'deck'): void {
  const sw = QJ.skywalk;
  const dk = QJ.deck;
  if (part === 'w') railing(c, sw.x0 * T, dk.x0 * T, sw.y1 * T);
  else if (part === 'e') railing(c, dk.x1 * T, sw.x1 * T, sw.y1 * T);
  else {
    railing(c, dk.x0 * T, dk.x1 * T, dk.y1 * T);
    for (const x of [dk.x0, dk.x1]) {
      px(c, '#3a3d45', Math.round(x * T) - 1, sw.y1 * T - 11, 2, (dk.y1 - sw.y1) * T + 11);
      px(c, '#8a5a32', Math.round(x * T) - 1, sw.y1 * T - 12, 2, (dk.y1 - sw.y1) * T);
    }
  }
}
function drawSkywalkSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round((QJ.skywalk.x0 + 1.4) * T);
  const by = Math.round((QJ.skywalk.y0 - 0.05) * T);
  px(c, '#5a3a22', cx - 1, by - 14, 2, 14);
  px(c, '#2f5a3a', cx - 18, by - 26, 36, 13);
  px(c, '#f4ecd8', cx - 17, by - 25, 34, 1);
  text(c, '高空觀景步道', cx, by - 21.5, '#f4ecd8', `800 5px ${FONT_TC}`);
  text(c, 'SKYWALK', cx, by - 16.5, '#cfe8c0', `700 4px ${FONT_TC}`);
}
// 看山的原木長椅（沒有椅背，背對畫面坐）
function drawLogBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round(1.4 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#8a5a32', cx - half, by - 5, half * 2, 5);
  px(c, '#a8703f', cx - half, by - 5, half * 2, 1);
  for (let x2 = cx - half + 4; x2 < cx + half; x2 += 9) px(c, '#6a4428', x2, by - 4, 1, 3);
  c.fillStyle = '#c9945a';
  c.beginPath();
  c.ellipse(cx - half, by - 2.5, 1.5, 2.5, 0, 0, Math.PI * 2);
  c.ellipse(cx + half, by - 2.5, 1.5, 2.5, 0, 0, Math.PI * 2);
  c.fill();
  px(c, '#5a3a22', cx - half + 3, by, 3, 2);
  px(c, '#5a3a22', cx + half - 6, by, 3, 2);
}
// 有椅背的木長椅（面向畫面坐）
function drawWoodBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = 9;
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 2);
  px(c, '#8a5a32', cx - half, by - 14, half * 2, 3);
  px(c, '#8a5a32', cx - half, by - 10, half * 2, 2);
  px(c, '#a8703f', cx - half, by - 14, half * 2, 1);
  px(c, '#9a6a3e', cx - half, by - 4, half * 2, 4);
  px(c, '#b5804a', cx - half, by - 4, half * 2, 1);
  px(c, '#6a4428', cx - half + 1, by - 14, 2, 10);
  px(c, '#6a4428', cx + half - 3, by - 14, 2, 10);
  px(c, '#3a3d45', cx - half + 1, by, 2, 2);
  px(c, '#3a3d45', cx + half - 3, by, 2, 2);
}

// ── 馬場：圍欄（後半圈、前半圈）、跨欄、繞圈的騎士、吃草的小馬、馬廄 ──
function ranchFence(c: CanvasRenderingContext2D, back: boolean): void {
  const n = 40;
  for (let k = 0; k <= n; k += 1) {
    const a = back ? Math.PI + (k / n) * Math.PI : (k / n) * Math.PI;
    const x = RA.cx * T + Math.cos(a) * RA.rx * T;
    const y = RA.cy * T + Math.sin(a) * RA.ry * T;
    if (k % 2 === 0) {
      px(c, '#e8e6dc', Math.round(x) - 1, Math.round(y) - 11, 2, 11);
    }
  }
  c.strokeStyle = '#f4f2ea';
  c.lineWidth = 1.5;
  for (const dy of [-10, -5]) {
    c.beginPath();
    c.ellipse(RA.cx * T, RA.cy * T + dy, RA.rx * T, RA.ry * T, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI);
    c.stroke();
  }
}
const HURDLE_A = Math.PI / 2;
const TRACK_RX = RA.rx - 0.85;
const TRACK_RY = RA.ry - 0.8;
function drawHurdle(c: CanvasRenderingContext2D): void {
  const cx = Math.round(RA.cx * T);
  const by = Math.round((RA.cy + TRACK_RY + 0.25) * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by, 18, 2);
  px(c, '#f4f2ea', cx - 9, by - 12, 2, 12);
  px(c, '#f4f2ea', cx + 7, by - 12, 2, 12);
  for (let x = cx - 7; x < cx + 7; x += 4) px(c, (x / 4) % 2 ? '#c0453a' : '#f4f2ea', x, by - 8, 4, 2);
  for (let x = cx - 7; x < cx + 7; x += 4) px(c, (x / 4) % 2 ? '#f4f2ea' : '#c0453a', x, by - 4, 4, 2);
}
function horseAngle(abs: number): number {
  return abs * 0.2;
}
function horsePos(abs: number): { x: number; y: number; dir: number; jump: number } {
  const a = horseAngle(abs);
  const x = RA.cx + Math.cos(a) * TRACK_RX;
  const y = RA.cy + Math.sin(a) * TRACK_RY;
  const dir = -Math.sin(a) >= 0 ? 1 : -1;
  // 經過跨欄（最南邊）的時候跳起來
  const da = Math.atan2(Math.sin(a - HURDLE_A), Math.cos(a - HURDLE_A));
  const jump = Math.abs(da) < 0.35 ? Math.cos((da / 0.35) * (Math.PI / 2)) * 9 : 0;
  return { x, y, dir, jump };
}
function drawHorse(c: CanvasRenderingContext2D, x: number, by: number, dir: number, o: { body: string; mane: string; rider: boolean; graze: boolean; jump: number; seconds: number }): void {
  c.save();
  c.translate(Math.round(x), Math.round(by));
  if (dir < 0) c.scale(-1, 1);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 0, 11, 2, 0, 0, Math.PI * 2);
  c.fill();
  const lift = -Math.round(o.jump);
  const f = o.graze ? 0 : Math.floor(o.seconds * 8) % 2;
  // 腿
  for (const [lx, alt] of [[-8, 0], [-5, 1], [5, 0], [8, 1]] as const) {
    const up = !o.graze && alt === f ? 2 : 0;
    const tuck = o.jump > 2 ? 4 : 0;
    px(c, o.body, lx, -10 + lift, 2, 10 - up - tuck);
    px(c, '#2a1e18', lx, -1 + lift - up - tuck, 2, 1);
  }
  // 身體
  c.fillStyle = o.body;
  c.beginPath();
  c.ellipse(0, -13 + lift, 10, 5, 0, 0, Math.PI * 2);
  c.fill();
  px(c, 'rgba(255,255,255,0.18)', -6, -17 + lift, 10, 1);
  // 尾巴
  px(c, o.mane, -12, -15 + lift, 3, 9);
  // 脖子＋頭
  if (o.graze) {
    px(c, o.body, 7, -14 + lift, 4, 8);
    px(c, o.body, 9, -7 + lift, 5, 6);
    px(c, o.mane, 7, -15 + lift, 2, 6);
  } else {
    c.fillStyle = o.body;
    c.beginPath();
    c.moveTo(6, -16 + lift);
    c.lineTo(11, -25 + lift);
    c.lineTo(14, -23 + lift);
    c.lineTo(10, -12 + lift);
    c.closePath();
    c.fill();
    px(c, o.body, 11, -26 + lift, 7, 4);
    px(c, '#2a1e18', 17, -24 + lift, 1, 1);
    px(c, o.mane, 9, -26 + lift, 3, 9);
    px(c, o.body, 11, -28 + lift, 2, 2);
    px(c, '#ffffff', 15, -25 + lift, 1, 1);
  }
  if (o.rider) {
    // 騎士：黑頭盔、紅外套、白褲、黑靴
    px(c, '#f4f2ea', -2, -20 + lift, 4, 4);
    px(c, '#15171f', 0, -17 + lift, 2, 5);
    px(c, '#c0392b', -3, -27 + lift, 6, 8);
    px(c, '#f6d1b0', -1, -32 + lift, 4, 5);
    px(c, '#15171f', -2, -34 + lift, 6, 3);
    px(c, '#15171f', 3, -33 + lift, 2, 1);
    px(c, '#c0392b', 2, -25 + lift, 5, 2);
  }
  // 馬鞍
  if (o.rider) px(c, '#5a3a22', -4, -18 + lift, 8, 2);
  c.restore();
}
function stableSprite(): HTMLCanvasElement {
  const s = QJ.stable;
  const w = Math.round((s.x1 - s.x0) * T);
  const h = 54;
  return cached('qj-stable', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    px(c, '#8a5a32', 2, 18, w - 4, h - 20);
    for (let x = 4; x < w - 2; x += 4) px(c, '#7a4e2a', x, 18, 1, h - 20);
    c.fillStyle = '#4a5a3a';
    c.beginPath();
    c.moveTo(-2, 20);
    c.lineTo(w / 2, 2);
    c.lineTo(w + 2, 20);
    c.closePath();
    c.fill();
    px(c, '#3a4a2e', -2, 19, w + 4, 2);
    // 兩個半門，上半開著，馬探出頭
    for (const x0 of [6, w - 24]) {
      px(c, '#3a2a1e', x0, 26, 18, 12);
      px(c, '#a8703f', x0, 38, 18, h - 40);
      px(c, '#f4f2ea', x0, 38, 18, 1);
      c.strokeStyle = '#f4f2ea';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x0, 38);
      c.lineTo(x0 + 18, h - 2);
      c.stroke();
    }
    px(c, '#6a4428', 12, 28, 6, 10);
    px(c, '#6a4428', 14, 25, 6, 5);
    px(c, '#2a1e18', 12, 27, 2, 8);
    px(c, '#f4f2ea', 17, 30, 2, 4);
    px(c, '#e8e0d0', w - 18, 28, 6, 10);
    px(c, '#e8e0d0', w - 16, 25, 6, 5);
    px(c, '#9a8a7a', w - 18, 27, 2, 8);
    px(c, '#f4ecd8', w / 2 - 12, 8, 24, 8);
    text(c, '馬場', w / 2, 12, '#5a3a22', `900 5px ${FONT_TC}`);
  });
}

// ── 路南邊的建築 ──
// 遊客中心：木頭外牆、石頭底座、綠色大屋頂、玻璃大門
function centerSprite(night: boolean): HTMLCanvasElement {
  const b = QJ.center;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = 70;
  return cached(`qj-center-${night ? 'n' : 'd'}`, w, h, (c) => {
    const win = night ? '#ffe2a0' : '#9ec4d8';
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    // 牆（木板）＋石頭底座
    px(c, '#c89a64', 6, 24, w - 12, h - 26);
    for (let y = 26; y < h - 12; y += 4) px(c, '#b5874f', 6, y, w - 12, 1);
    px(c, '#9a948a', 6, h - 12, w - 12, 10);
    for (let x = 8; x < w - 8; x += 9) px(c, '#86807a', x, h - 12, 1, 10);
    px(c, '#86807a', 6, h - 7, w - 12, 1);
    // 大屋頂（綠，兩層）
    c.fillStyle = '#3f6e4a';
    c.beginPath();
    c.moveTo(0, 26);
    c.lineTo(22, 6);
    c.lineTo(w - 22, 6);
    c.lineTo(w, 26);
    c.closePath();
    c.fill();
    for (let y = 9; y < 26; y += 3) px(c, '#4a7e56', Math.round(22 - (y - 6) * 1.1), y, Math.round(w - 44 + (y - 6) * 2.2), 1);
    px(c, '#2f5a3a', 0, 25, w, 2);
    // 屋頂上的山牆
    c.fillStyle = '#c89a64';
    c.beginPath();
    c.moveTo(w / 2 - 22, 12);
    c.lineTo(w / 2, 0);
    c.lineTo(w / 2 + 22, 12);
    c.closePath();
    c.fill();
    px(c, '#3f6e4a', w / 2 - 24, 11, 48, 2);
    // 招牌
    px(c, '#f4ecd8', w / 2 - 44, 27, 88, 11);
    px(c, '#3f6e4a', w / 2 - 44, 27, 88, 1);
    text(c, '清境農場 遊客中心', w / 2, 31, '#2f5a3a', `900 6px ${FONT_TC}`);
    text(c, 'CINGJING FARM VISITOR CENTER', w / 2, 36, '#5a6a5a', `700 3.5px ${FONT_TC}`);
    // 玻璃大門
    px(c, '#5a3a22', w / 2 - 15, h - 30, 30, 28);
    px(c, win, w / 2 - 13, h - 28, 12, 26);
    px(c, win, w / 2 + 1, h - 28, 12, 26);
    if (!night) px(c, 'rgba(255,255,255,0.5)', w / 2 - 11, h - 26, 3, 10);
    // 窗戶
    for (const x of [14, 34, w - 54, w - 34]) {
      px(c, '#5a3a22', x - 1, 41, 20, 15);
      px(c, win, x, 42, 18, 13);
      px(c, '#5a3a22', x + 8, 42, 1, 13);
      if (!night) px(c, 'rgba(255,255,255,0.5)', x + 1, 43, 3, 4);
    }
  });
}
// 公車站牌（客運站）
function drawBusSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round((QJ.busStop.x - 1.7) * T);
  const by = Math.round((QJ.walkY1 - 0.05) * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#5a5d66', cx, by - 30, 2, 30);
  px(c, '#2f7a4a', cx - 10, by - 42, 22, 13);
  px(c, d.night ? '#fff6c8' : '#f4f2ea', cx - 9, by - 41, 20, 5);
  text(c, '清境農場', cx + 1, by - 38.5, '#2f5a3a', `900 4px ${FONT_TC}`);
  // 小巴士的圖
  px(c, '#f4f2ea', cx - 6, by - 34, 14, 4);
  px(c, '#2f7a4a', cx - 4, by - 33, 2, 2);
  px(c, '#2f7a4a', cx, by - 33, 2, 2);
  px(c, '#2f7a4a', cx + 4, by - 33, 2, 2);
}
// 客運：從東邊開進來、停在公車灣、再往西開走（往台中）
const BUS_CYCLE = 75;
const BUS_LANE = 31.85;
function busState(seconds: number): { x: number; y: number } | null {
  const t = seconds % BUS_CYCLE;
  const stopX = QJ.busStop.x + 0.2;
  const start = QJ.W + 4;
  const bayY = QJ.walkY1 - 0.15;
  if (t < 12) {
    const k = t / 12;
    const kk = 1 - (1 - k) * (1 - k);
    return { x: start - (start - stopX) * kk, y: lerp(BUS_LANE + 0.45, bayY, clamp01((k - 0.65) / 0.35)) };
  }
  if (t < 26) return { x: stopX, y: bayY };
  if (t < 38) {
    const k = (t - 26) / 12;
    return { x: stopX - (stopX + 6) * k * k, y: lerp(bayY, BUS_LANE + 0.45, clamp01(k / 0.3)) };
  }
  return null;
}
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = busState(d.seconds);
  if (!s) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const len = 74;
  const x0 = Math.round(s.x * T - 6);
  const by = Math.round(s.y * T);
  px(c, 'rgba(0,0,0,0.25)', x0, by - 1, len, 3);
  // 車身（白底綠條），面向西（車頭在左）
  px(c, '#f4f6f4', x0, by - 24, len, 20);
  px(c, '#2f8a56', x0, by - 10, len, 4);
  px(c, '#a8d84a', x0, by - 6, len, 2);
  px(c, '#e8ece8', x0 + 2, by - 26, len - 4, 2);
  for (let x = x0 + 12; x < x0 + len - 4; x += 10) px(c, d.night ? '#ffe9a8' : '#3a5068', x, by - 21, 8, 8);
  px(c, d.night ? '#ffe9a8' : '#4a6a88', x0 + 1, by - 22, 9, 10);
  px(c, '#15171f', x0 + 8, by - 4, 9, 5);
  px(c, '#15171f', x0 + len - 18, by - 4, 9, 5);
  px(c, '#2a2d33', x0 + 3, by - 18, 6, 4);
  text(c, '台中', x0 + 6, by - 16, '#ffd23f', `800 3.5px ${FONT_TC}`);
  if (d.night) glow(c, x0 - 2, by - 8, 18, '255, 245, 200', 0.5);
  c.restore();
}
// 牧場鮮乳霜淇淋站：白底黑斑（乳牛花紋）、紅屋頂、屋頂上一支大霜淇淋
function kioskSprite(night: boolean): HTMLCanvasElement {
  const b = QJ.kiosk;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = 78;
  return cached(`qj-kiosk-${night ? 'n' : 'd'}`, w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    px(c, '#f6f4ee', 6, 40, w - 12, h - 42);
    for (const [x, y, rx, ry] of [[14, 56, 6, 4], [w - 18, 48, 5, 3], [w - 26, 66, 7, 4], [20, 70, 4, 2]] as const) {
      c.fillStyle = '#26222a';
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      c.fill();
    }
    // 紅屋頂（條紋）
    for (let x = 2; x < w - 2; x += 8) px(c, (x / 8) % 2 ? '#f4f2ea' : '#c0453a', x, 34, 8, 8);
    px(c, '#9a3a30', 2, 41, w - 4, 2);
    // 大霜淇淋（甜筒＋三圈奶油）
    const cx = w / 2;
    c.fillStyle = '#d9a25a';
    c.beginPath();
    c.moveTo(cx - 7, 22);
    c.lineTo(cx + 7, 22);
    c.lineTo(cx, 36);
    c.closePath();
    c.fill();
    px(c, '#b8843e', cx - 4, 25, 8, 1);
    px(c, '#b8843e', cx - 2, 29, 4, 1);
    for (const [y, rx] of [[19, 9], [13, 7], [8, 5]] as const) {
      c.fillStyle = '#fbf6e8';
      c.beginPath();
      c.ellipse(cx, y, rx, 4, 0, 0, Math.PI * 2);
      c.fill();
      px(c, '#e8e0c8', cx - rx + 2, y + 2, rx * 2 - 4, 1);
    }
    c.fillStyle = '#fbf6e8';
    c.beginPath();
    c.moveTo(cx - 2, 5);
    c.quadraticCurveTo(cx, -1, cx + 3, 2);
    c.lineTo(cx + 2, 6);
    c.closePath();
    c.fill();
    // 招牌、櫃台窗口
    px(c, '#2f7a4a', 8, 44, w - 16, 10);
    text(c, '牧場鮮乳', w / 2, 49, '#f4f2ea', `900 6px ${FONT_TC}`);
    px(c, '#5a3a22', 12, 57, w - 24, 14);
    px(c, night ? '#ffe2a0' : '#f6e8c8', 13, 58, w - 26, 12);
    // 窗口裡的牛奶瓶
    for (let x = 16; x < w - 18; x += 7) {
      px(c, '#f4f6f8', x, 63, 4, 6);
      px(c, '#3a8ad8', x, 63, 4, 1);
    }
    px(c, '#c9ccd6', 10, 70, w - 20, 3);
  });
}
// 滇緬小館：深色木屋、高高翹起的屋簷（擺夷風）、紅底金字招牌、孔雀圖、彩色織布
function yunnanSprite(night: boolean): HTMLCanvasElement {
  const b = QJ.yunnan;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = 80;
  return cached(`qj-yunnan-${night ? 'n' : 'd'}`, w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    // 牆
    px(c, '#7a4e2e', 6, 34, w - 12, h - 36);
    for (let x = 8; x < w - 6; x += 6) px(c, '#6a4226', x, 34, 1, h - 36);
    // 屋頂：兩層、尖尖的、屋簷兩端往上翹，屋脊上金色的尖頂裝飾
    const roof = (y0: number, y1: number, inset: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(inset - 6, y1 - 4);
      c.lineTo(inset, y1);
      c.lineTo(w - inset, y1);
      c.lineTo(w - inset + 6, y1 - 4);
      c.lineTo(w - inset - 16, y0);
      c.lineTo(inset + 16, y0);
      c.closePath();
      c.fill();
      for (let y = y0 + 3; y < y1; y += 3) px(c, 'rgba(0,0,0,0.12)', inset + 4, y, w - inset * 2 - 8, 1);
    };
    roof(20, 36, 4, '#4a2e22');
    roof(6, 22, 26, '#5a3828');
    px(c, '#d9a83a', 4, 34, w - 8, 2);
    px(c, '#d9a83a', 26, 20, w - 52, 2);
    for (const x of [w / 2, 42, w - 42]) {
      px(c, '#e8c04a', x - 1, 0, 2, 7);
      px(c, '#e8c04a', x - 3, 3, 6, 2);
    }
    // 招牌
    px(c, '#b82a24', w / 2 - 34, 38, 68, 13);
    px(c, '#e8c04a', w / 2 - 34, 38, 68, 1);
    px(c, '#e8c04a', w / 2 - 34, 50, 68, 1);
    text(c, '滇緬小館', w / 2, 44.5, '#f6d860', `900 8px ${SERIF_TC}`);
    // 孔雀畫（擺夷的吉祥鳥）
    c.fillStyle = '#2a8a8a';
    c.beginPath();
    c.ellipse(16, 46, 7, 9, 0, 0, Math.PI * 2);
    c.fill();
    for (let k = 0; k < 5; k += 1) px(c, '#e8c04a', 11 + k * 2.4, 40 + (k % 2) * 3, 1, 1);
    px(c, '#1f5f9a', 15, 44, 3, 8);
    px(c, '#1f5f9a', 16, 41, 2, 3);
    // 菜單小字
    px(c, '#f4ecd8', w - 26, 40, 18, 22);
    for (const [k, s] of ['米干', '大薄片', '破酥包', '椒麻雞'].entries()) text(c, s, w - 17, 43.5 + k * 5, '#7a3a20', `800 3.5px ${FONT_TC}`);
    // 窗口＋櫃台
    px(c, '#3a2418', w / 2 - 22, 54, 44, 18);
    px(c, night ? '#ffd88a' : '#e8c890', w / 2 - 20, 56, 40, 14);
    px(c, '#c0392b', w / 2 - 12, 62, 10, 4);
    px(c, '#f4f2ea', w / 2 + 2, 62, 10, 4);
    px(c, '#9a6a3e', w / 2 - 24, 70, 48, 4);
    // 彩色織布條（掛在屋簷下）
    for (let x = 8; x < w - 8; x += 4) px(c, ['#c0392b', '#e8c04a', '#2a8a8a', '#7a3aa8'][(x / 4) % 4] ?? '#c0392b', x, 36, 4, 2);
  });
}
// 火把（火把節）：竹竿頂上的火會跳；晚上很亮
function drawTorch(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#8a6a32', cx - 1, by - 26, 3, 26);
  for (let k = 0; k < 4; k += 1) px(c, '#6a4a22', cx - 1, by - 24 + k * 6, 3, 1);
  px(c, '#5a3a22', cx - 3, by - 30, 7, 5);
  const f = d.seconds * 9;
  const flick = Math.sin(f) * 1.2 + Math.sin(f * 1.7) * 0.8;
  c.fillStyle = '#ff7a2a';
  c.beginPath();
  c.moveTo(cx - 4, by - 30);
  c.quadraticCurveTo(cx - 3 + flick, by - 40, cx + 1 + flick, by - 44);
  c.quadraticCurveTo(cx + 4, by - 38, cx + 5, by - 30);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.ellipse(cx + 0.5 + flick * 0.5, by - 34, 2, 4, 0, 0, Math.PI * 2);
  c.fill();
  if (d.night) glow(c, cx, by - 36, 22, '255, 170, 80', 0.6);
}
// 茶屋（城堡民宿的咖啡茶屋）：木構小木屋、尖屋頂、花台、煙囪
function cafeSprite(night: boolean): HTMLCanvasElement {
  const b = QJ.cafe;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = 84;
  return cached(`qj-cafe-${night ? 'n' : 'd'}`, w, h, (c) => {
    const win = night ? '#ffd88a' : '#a8c8dc';
    px(c, 'rgba(0,0,0,0.2)', 0, h - 2, w, 2);
    // 牆（奶油色）＋木構（深褐的樑）
    px(c, '#f4e8cc', 6, 32, w - 12, h - 34);
    for (const x of [6, 30, w / 2 - 1, w - 32, w - 8]) px(c, '#6a4428', x, 32, 3, h - 34);
    px(c, '#6a4428', 6, 52, w - 12, 3);
    for (const [x0, x1] of [[9, 30], [w - 29, w - 8]] as const) {
      c.strokeStyle = '#6a4428';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x0, 35);
      c.lineTo(x1, 52);
      c.moveTo(x1, 35);
      c.lineTo(x0, 52);
      c.stroke();
    }
    // 尖屋頂（深咖啡的木瓦）
    c.fillStyle = '#5a3426';
    c.beginPath();
    c.moveTo(-2, 36);
    c.lineTo(w / 2, 0);
    c.lineTo(w + 2, 36);
    c.closePath();
    c.fill();
    for (let y = 6; y < 36; y += 4) {
      const half = (y / 36) * (w / 2 + 2);
      for (let x = w / 2 - half; x < w / 2 + half; x += 6) px(c, '#6e4232', Math.round(x + ((y / 4) % 2) * 3), y, 4, 2);
    }
    // 山牆的小窗＋招牌
    px(c, '#6a4428', w / 2 - 7, 14, 14, 12);
    px(c, win, w / 2 - 6, 15, 12, 10);
    px(c, '#6a4428', w / 2, 15, 1, 10);
    // 煙囪
    px(c, '#9a5a42', w - 30, 4, 8, 16);
    px(c, '#7a4432', w - 31, 3, 10, 2);
    px(c, '#2f5a3a', w / 2 - 30, 36, 60, 11);
    text(c, '雲上茶屋', w / 2, 41.5, '#f4ecd8', `900 6px ${FONT_TC}`);
    // 大窗、門
    px(c, '#5a3a22', 12, 58, 26, 16);
    px(c, win, 13, 59, 24, 14);
    px(c, '#5a3a22', 24, 59, 1, 14);
    px(c, '#5a3a22', w / 2 + 6, 56, 18, h - 58);
    px(c, night ? '#ffd88a' : '#8a5a32', w / 2 + 8, 58, 14, h - 60);
    px(c, '#e8c04a', w / 2 + 19, 70, 2, 2);
    // 花台
    for (const x of [11]) {
      px(c, '#8a5a32', x, 74, 28, 3);
      for (let k = 0; k < 7; k += 1) px(c, k % 2 ? '#f06a7a' : '#ffffff', x + 2 + k * 4, 72, 3, 2);
    }
    // 掛著的木牌（茶）
    px(c, '#e8d8b0', w - 22, 58, 10, 12);
    text(c, '茶', w - 17, 64, '#2f5a3a', `900 6px ${FONT_TC}`);
  });
}
function drawChimneySmoke(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = QJ.cafe.x0 * T + (QJ.cafe.x1 - QJ.cafe.x0) * T - 26;
  const y = QJ.cafe.line * T - 84 + 2;
  for (let k = 0; k < 4; k += 1) {
    const t = (d.seconds * 0.35 + k / 4) % 1;
    c.fillStyle = `rgba(240,240,240,${0.55 * (1 - t)})`;
    c.beginPath();
    c.arc(x + Math.sin(d.seconds + k) * 2 + t * 6, y - t * 22, 2 + t * 4, 0, Math.PI * 2);
    c.fill();
  }
}
// 歐風城堡民宿：兩座圓塔（紅、藍綠尖頂）、藍灰石板瓦的主屋頂、木構的二樓、拱窗、拱門、陽台的花
const CASTLE_H = 118;
function castleSprite(night: boolean): HTMLCanvasElement {
  const b = QJ.castle;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = CASTLE_H;
  return cached(`qj-castle-${night ? 'n' : 'd'}`, w, h, (c) => {
    const win = night ? '#ffd88a' : '#7fa8c8';
    const arch = (x: number, y: number, ww: number, hh: number) => {
      px(c, '#e8dcc0', x - 1, y - 1, ww + 2, hh + 1);
      c.fillStyle = win;
      c.beginPath();
      c.moveTo(x, y + hh);
      c.lineTo(x, y + ww / 2);
      c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0);
      c.lineTo(x + ww, y + hh);
      c.closePath();
      c.fill();
      px(c, 'rgba(60,40,30,0.6)', x + Math.floor(ww / 2), y + 2, 1, hh - 2);
      if (!night) px(c, 'rgba(255,255,255,0.55)', x + 1, y + ww / 2, 1, 3);
    };
    const flowers = (x: number, y: number, ww: number) => {
      px(c, '#7a4e2e', x, y, ww, 3);
      for (let k = 1; k < ww - 1; k += 2) px(c, k % 4 === 1 ? '#f06a7a' : '#f6d24a', x + k, y - 2, 2, 2);
    };
    px(c, 'rgba(0,0,0,0.22)', 0, h - 2, w, 2);
    const T0 = 40;
    const TW = 40;
    const mx0 = 36;
    const mx1 = w - 36;
    // 主屋：石頭底層＋奶油色灰泥＋二樓木構
    px(c, '#f2e6cc', mx0, 46, mx1 - mx0, h - 48);
    px(c, '#b0a28a', mx0, h - 20, mx1 - mx0, 18);
    for (let y = h - 20; y < h - 2; y += 5) for (let x = mx0 + ((y / 5) % 2) * 5; x < mx1; x += 10) px(c, '#9a8c74', x, y, 1, 5);
    for (let y = h - 20; y < h - 2; y += 5) px(c, '#9a8c74', mx0, y, mx1 - mx0, 1);
    px(c, '#6a4428', mx0, 48, mx1 - mx0, 2);
    px(c, '#6a4428', mx0, 72, mx1 - mx0, 3);
    for (let x = mx0; x < mx1; x += 16) {
      px(c, '#6a4428', x, 48, 2, 26);
      c.strokeStyle = '#6a4428';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x + 2, 72);
      c.lineTo(x + 8, 50);
      c.lineTo(x + 14, 72);
      c.stroke();
    }
    // 主屋頂（藍灰石板瓦）＋兩個老虎窗
    c.fillStyle = '#4a5878';
    c.beginPath();
    c.moveTo(mx0 - 6, 50);
    c.lineTo(mx0 + 24, 16);
    c.lineTo(mx1 - 24, 16);
    c.lineTo(mx1 + 6, 50);
    c.closePath();
    c.fill();
    for (let y = 19; y < 50; y += 3) {
      const k = (y - 16) / 34;
      const xa = mx0 + 24 - k * 30;
      const xb = mx1 - 24 + k * 30;
      for (let x = xa; x < xb; x += 5) px(c, '#56668a', Math.round(x + ((y / 3) % 2) * 2), y, 3, 1);
    }
    px(c, '#3a4660', mx0 + 24, 15, mx1 - mx0 - 48, 2);
    for (const dx of [mx0 + 40, mx1 - 54]) {
      c.fillStyle = '#f2e6cc';
      c.beginPath();
      c.moveTo(dx, 46);
      c.lineTo(dx, 32);
      c.lineTo(dx + 7, 24);
      c.lineTo(dx + 14, 32);
      c.lineTo(dx + 14, 46);
      c.closePath();
      c.fill();
      c.strokeStyle = '#4a5878';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(dx - 2, 33);
      c.lineTo(dx + 7, 23);
      c.lineTo(dx + 16, 33);
      c.stroke();
      arch(dx + 3, 32, 8, 12);
    }
    // 中間的鐘樓山牆＋小尖塔
    const cx = w / 2;
    c.fillStyle = '#f2e6cc';
    c.beginPath();
    c.moveTo(cx - 18, 50);
    c.lineTo(cx - 18, 24);
    c.lineTo(cx, 6);
    c.lineTo(cx + 18, 24);
    c.lineTo(cx + 18, 50);
    c.closePath();
    c.fill();
    c.strokeStyle = '#6a4428';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx - 20, 25);
    c.lineTo(cx, 5);
    c.lineTo(cx + 20, 25);
    c.stroke();
    // 時鐘
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(cx, 24, 6, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#3a3440';
    c.lineWidth = 1;
    c.stroke();
    px(c, '#3a3440', cx, 19, 1, 5);
    px(c, '#3a3440', cx, 24, 4, 1);
    // 招牌
    px(c, '#2f4a6a', cx - 30, 34, 60, 11);
    px(c, '#e8c04a', cx - 30, 34, 60, 1);
    text(c, '霧之丘城堡', cx, 39.5, '#f6e6a8', `900 6px ${SERIF_TC}`);
    // 二樓的拱窗＋花台、一樓的窗
    for (let x = mx0 + 8; x < mx1 - 8; x += 22) {
      if (Math.abs(x + 5 - cx) < 22) continue;
      arch(x, 54, 10, 14);
      flowers(x - 2, 69, 14);
      arch(x, 80, 10, 14);
    }
    // 拱門（大門）＋門燈
    px(c, '#e8dcc0', cx - 14, h - 40, 28, 38);
    c.fillStyle = '#7a4a2a';
    c.beginPath();
    c.moveTo(cx - 11, h - 2);
    c.lineTo(cx - 11, h - 26);
    c.arc(cx, h - 26, 11, Math.PI, 0);
    c.lineTo(cx + 11, h - 2);
    c.closePath();
    c.fill();
    px(c, '#5a3420', cx, h - 36, 1, 34);
    px(c, '#e8c04a', cx - 4, h - 18, 2, 2);
    px(c, '#e8c04a', cx + 3, h - 18, 2, 2);
    for (const lx of [cx - 18, cx + 16]) {
      px(c, '#2a2d33', lx, h - 32, 3, 6);
      px(c, night ? '#fff2b0' : '#e8dca0', lx, h - 31, 3, 4);
    }
    // 中間的陽台
    px(c, '#e8dcc0', cx - 18, 70, 36, 3);
    for (let x = cx - 17; x < cx + 17; x += 3) px(c, '#e8dcc0', x, 63, 1, 7);
    px(c, '#e8dcc0', cx - 18, 62, 36, 2);
    arch(cx - 6, 52, 12, 18);
    flowers(cx - 18, 72, 36);
    // 兩座圓塔
    const tower = (x0: number, spire: string, spireLight: string, flag: string) => {
      const tcx = x0 + TW / 2;
      px(c, '#f6ecd6', x0, T0, TW, h - T0 - 2);
      px(c, '#ded2b8', x0 + TW - 8, T0, 8, h - T0 - 2);
      px(c, '#fffaf0', x0 + 3, T0, 3, h - T0 - 2);
      px(c, '#b0a28a', x0, h - 20, TW, 18);
      for (let y = h - 20; y < h - 2; y += 5) px(c, '#9a8c74', x0, y, TW, 1);
      // 塔頂的雉堞
      px(c, '#e8dcc0', x0 - 3, T0 - 2, TW + 6, 6);
      for (let x = x0 - 3; x < x0 + TW + 3; x += 6) px(c, '#e8dcc0', x, T0 - 6, 4, 4);
      // 尖頂（圓錐）＋鱗片瓦
      c.fillStyle = spire;
      c.beginPath();
      c.moveTo(x0 - 4, T0 - 4);
      c.lineTo(tcx, 2);
      c.lineTo(x0 + TW + 4, T0 - 4);
      c.closePath();
      c.fill();
      c.fillStyle = spireLight;
      c.beginPath();
      c.moveTo(x0 + 4, T0 - 6);
      c.lineTo(tcx, 6);
      c.lineTo(tcx - 2, T0 - 6);
      c.closePath();
      c.fill();
      for (let y = 10; y < T0 - 6; y += 4) {
        const half = ((y - 2) / (T0 - 6)) * (TW / 2 + 4);
        for (let x = tcx - half + 2; x < tcx + half - 2; x += 5) px(c, 'rgba(0,0,0,0.15)', Math.round(x + ((y / 4) % 2) * 2), y, 3, 1);
      }
      // 旗子
      px(c, '#3a3440', tcx, 0, 1, 4);
      px(c, flag, tcx + 1, 0, 6, 3);
      // 塔上的窗（窄長的拱窗）
      arch(tcx - 4, 50, 8, 14);
      arch(tcx - 4, 76, 8, 14);
      px(c, '#7a4e2e', tcx - 7, 91, 14, 2);
      // 爬藤
      for (let k = 0; k < 14; k += 1) px(c, k % 3 ? '#4f8a3c' : '#6aa84e', x0 + 1 + ((k * 7) % 10), h - 36 + ((k * 5) % 16), 3, 2);
    };
    tower(0, '#c0453a', '#d8645a', '#f6d24a');
    tower(w - TW, '#2f7d86', '#4a9aa2', '#f06a7a');
  });
}
// 歐風路燈（黑色的燈籠形）
function drawEuroLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by, 7, 2);
  px(c, '#2a2d33', cx - 2, by - 3, 5, 3);
  px(c, '#2a2d33', cx, by - 26, 2, 24);
  px(c, '#2a2d33', cx - 3, by - 34, 8, 2);
  px(c, night ? '#ffe9a0' : '#e8e4d0', cx - 2, by - 32, 6, 6);
  px(c, '#2a2d33', cx - 3, by - 26, 8, 1);
  px(c, '#2a2d33', cx - 1, by - 37, 4, 3);
  if (night) glow(c, cx + 1, by - 29, 14, '255, 230, 160', 0.55);
}
// 山上的針葉樹（台灣二葉松／杉，尖尖的深綠）
function drawPine(c: CanvasRenderingContext2D, x: number, y: number, h = 40): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by - 1, 18, 3);
  px(c, '#4a2e1c', cx - 1, by - 7, 3, 7);
  const layers = 4;
  for (let k = 0; k < layers; k += 1) {
    const yb = by - 5 - (k * (h - 8)) / layers;
    const half = 10 - k * 2;
    c.fillStyle = k % 2 ? '#2f6446' : '#24503a';
    c.beginPath();
    c.moveTo(cx - half, yb);
    c.lineTo(cx + 0.5, yb - (h - 8) / layers - 6);
    c.lineTo(cx + half + 1, yb);
    c.closePath();
    c.fill();
    px(c, '#3f7a54', cx - half + 3, Math.round(yb - 2), 3, 1);
  }
}

// ── 座位 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = QINGJING_SEATS[i];
  if (!s) return;
  if (i < 5) drawBleacher(c, s.x, s.y + 0.05);
  else if (i === 5) drawLogBench(c, RIDGE_BENCH.x, RIDGE_BENCH.y + 0.1);
  else if (i === 6) return;
  else if (i < 9) drawWoodBench(c, s.x, s.y + 0.1);
  else {
    // 茶屋露台：木椅（椅背在人後面）＋陽傘
    const cx = Math.round(s.x * T);
    const by = Math.round(s.y * T);
    px(c, '#6a4428', cx - 1, by - 40, 2, 34);
    c.fillStyle = ['#c0453a', '#2f7a4a', '#2f4a6a'][i - 9] ?? '#c0453a';
    c.beginPath();
    c.moveTo(cx - 17, by - 34);
    c.lineTo(cx, by - 44);
    c.lineTo(cx + 17, by - 34);
    c.closePath();
    c.fill();
    for (let x = cx - 16; x < cx + 16; x += 6) px(c, '#f4f2ea', x, by - 34, 3, 2);
    px(c, '#8a5a32', cx - 6, by - 14, 12, 11);
    px(c, '#a8703f', cx - 6, by - 14, 12, 1);
    px(c, '#6a4428', cx - 6, by - 4, 2, 4);
    px(c, '#6a4428', cx + 4, by - 4, 2, 4);
  }
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const s = QINGJING_SEATS[i];
  if (!s) return;
  if (i < 5) drawBleacherBack(c, s.x, s.y + 0.32);
  else if (i >= 9) {
    // 小圓桌＋一壺茶
    const cx = Math.round(s.x * T);
    const by = Math.round((s.y + 0.4) * T);
    px(c, 'rgba(0,0,0,0.2)', cx - 9, by + 1, 18, 2);
    c.fillStyle = '#f4f0e6';
    c.beginPath();
    c.ellipse(cx, by - 8, 9, 3, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#d8d0c0', cx - 9, by - 8, 18, 2);
    px(c, '#3a3d45', cx - 1, by - 6, 2, 6);
    px(c, '#3a3d45', cx - 4, by, 8, 1);
    px(c, '#7a4e2e', cx - 5, by - 13, 5, 4);
    px(c, '#7a4e2e', cx, by - 12, 2, 1);
    px(c, '#f4f2ea', cx + 3, by - 11, 3, 2);
    if (d.night) glow(c, cx, by - 10, 10, '255, 220, 150', 0.4);
  }
}

// ── 組成 CityScene 用的資料 ──
const SIDEWALK_LAMPS: [number, number][] = [[1.4, 33.15], [12.6, 33.15], [20.6, 33.15], [32.2, 33.15], [44.6, 33.15], [54.8, 33.15]];
const GARDEN_LAMPS: [number, number][] = [[46.9, 40], [49.6, 40], [40.6, 41.6]];
const PINES: [number, number, number][] = [[0.8, 10.6, 44], [1.8, 13.4, 38], [0.6, 22, 46], [1.4, 29.2, 36], [36.6, 17.8, 40], [37.4, 21.6, 44], [55.2, 27.6, 42], [38.6, 26.6, 34], [32.4, 9.6, 36]];
const MAPLES: [number, number][] = [[12.6, 41.4], [20.4, 42.6], [31.8, 42.2], [2.2, 42.6]];
const HAYS: [number, number][] = [[14.2, 21.4], [14.4, 23], [7.4, 21.8]];
const TORCHES: [number, number][] = [[QJ.yunnan.x0 + 0.2, QJ.yunnan.line + 0.9], [QJ.yunnan.x1 - 0.2, QJ.yunnan.line + 0.9]];

const sheepProps: CityProp[] = [
  ...SHOW_SHEEP.map(
    (_, i): CityProp => ({
      get y() {
        return showSheepPose(i, nowS()).y;
      },
      draw: (c, d) => drawSheepPose(c, showSheepPose(i, nowS()), 1, d.seconds, i),
    }),
  ),
  ...EXTRA_SHEEP.map(
    (e, i): CityProp => ({
      get y() {
        return extraSheepPose(i, nowS()).y;
      },
      draw: (c, d) => drawSheepPose(c, extraSheepPose(i, nowS()), e.scale, d.seconds, i + 20),
    }),
  ),
  {
    get y() {
      return dogPose(nowS()).y;
    },
    draw: (c, d) => {
      const p = dogPose(nowS());
      drawDog(c, p.x * T, p.y * T, p.dir, p.pose, d.seconds);
    },
  },
];

const props: CityProp[] = [
  { y: 0, draw: (c, d) => drawSky(c, d) },
  { y: QJ.gorge.face, draw: (c, d) => drawGorgeMist(c, d) },
  // 高空觀景步道
  { y: QJ.skywalk.y0 - 0.05, draw: (c) => drawSkywalkSign(c) },
  { y: QJ.skywalk.y1, draw: (c) => drawSkywalkRail(c, 'w') },
  { y: QJ.skywalk.y1, draw: (c) => drawSkywalkRail(c, 'e') },
  { y: QJ.deck.y1, draw: (c) => drawSkywalkRail(c, 'deck') },
  // 綿羊秀
  { y: A.y0, draw: (c) => drawArenaNorth(c) },
  { y: ST.y0, draw: (c) => blit(c, stageSprite(), ST.x0 * T, ST.y1 * T) },
  { y: STAGE_SPOT[1] - 0.15, draw: (c, d) => drawStageActors(c, d) },
  { y: A.y1, draw: (c) => drawArenaSouth(c) },
  { y: SIGN.y, draw: (c) => drawShowSign(c) },
  { y: QJ.barn.line, draw: (c) => blit(c, barnSprite(), QJ.barn.x0 * T, QJ.barn.line * T) },
  ...HAYS.map(([x, y]): CityProp => ({ y, draw: (c) => drawHay(c, x, y) })),
  ...sheepProps,
  { y: 99, draw: (c, d) => drawBaa(c, d) },
  // 馬場
  { y: RA.cy - RA.ry, draw: (c) => ranchFence(c, true) },
  { y: RA.cy + RA.ry, draw: (c) => ranchFence(c, false) },
  { y: RA.cy + TRACK_RY + 0.25, draw: (c) => drawHurdle(c) },
  {
    get y() {
      return NIGHT ? 0 : horsePos(nowS()).y;
    },
    draw: (c, d) => {
      if (d.night) return;
      const p = horsePos(nowS());
      drawHorse(c, p.x * T, p.y * T, p.dir, { body: '#8a5232', mane: '#2a1e18', rider: true, graze: false, jump: p.jump, seconds: d.seconds });
    },
  },
  {
    y: RA.cy - 0.2,
    draw: (c, d) => {
      if (!d.night) drawHorse(c, (RA.cx - 1.2) * T, (RA.cy - 0.2) * T, 1, { body: '#e8e0d0', mane: '#b8aa98', rider: false, graze: true, jump: 0, seconds: d.seconds });
    },
  },
  { y: QJ.stable.line, draw: (c) => blit(c, stableSprite(), QJ.stable.x0 * T, QJ.stable.line * T) },
  // 路、客運
  { y: QJ.walkY1 - 0.15, draw: (c, d) => drawBus(c, d) },
  { y: QJ.walkY1, draw: (c, d) => drawBusSign(c, d) },
  // 路南邊的建築
  { y: QJ.center.line, draw: (c, d) => blit(c, centerSprite(d.night), QJ.center.x0 * T, QJ.center.line * T) },
  { y: QJ.kiosk.line, draw: (c, d) => blit(c, kioskSprite(d.night), QJ.kiosk.x0 * T, QJ.kiosk.line * T) },
  { y: QJ.yunnan.line, draw: (c, d) => blit(c, yunnanSprite(d.night), QJ.yunnan.x0 * T, QJ.yunnan.line * T) },
  ...TORCHES.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawTorch(c, x, y, d) })),
  { y: QJ.cafe.line, draw: (c, d) => blit(c, cafeSprite(d.night), QJ.cafe.x0 * T, QJ.cafe.line * T) },
  { y: QJ.cafe.line + 0.01, draw: (c, d) => drawChimneySmoke(c, d) },
  { y: QJ.castle.line, draw: (c, d) => blit(c, castleSprite(d.night), QJ.castle.x0 * T, QJ.castle.line * T) },
  ...PINES.map(([x, y, h]): CityProp => ({ y, draw: (c) => drawPine(c, x, y, h) })),
  ...MAPLES.map(([x, y]): CityProp => ({ y, draw: (c) => drawMaple(c, x, y) })),
  ...SIDEWALK_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawEuroLamp(c, x, y, d.night) })),
  ...GARDEN_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawEuroLamp(c, x, y, d.night) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 北邊的山谷、步道南邊的山谷、馬場的圍欄裡都不能走
function blocked(x: number, y: number): boolean {
  if (y < QJ.ridge + 0.1) return true;
  if (inGorge(x, y)) return true;
  return inRanch(x, y, 0.25);
}
const solid: Rect[] = [
  // 綿羊秀：整個圍欄（含舞台）、時刻牌、羊舍、乾草
  r(A.x0, A.y0 - 0.4, A.x1, A.y1 + 0.05),
  r(SIGN.x - 1.2, SIGN.y - 0.35, SIGN.x + 1.2, SIGN.y),
  r(QJ.barn.x0, QJ.barn.line - 2.6, QJ.barn.x1, QJ.barn.line - 0.1),
  ...HAYS.map(([x, y]) => r(x - 0.55, y - 0.5, x + 0.55, y)),
  // 馬廄
  r(QJ.stable.x0, QJ.stable.line - 2.2, QJ.stable.x1, QJ.stable.line - 0.1),
  // 路南邊的建築
  r(QJ.center.x0 + 0.3, QJ.center.line - 3, QJ.center.x1 - 0.3, QJ.center.line - 0.1),
  r(QJ.kiosk.x0 + 0.3, QJ.kiosk.line - 2.4, QJ.kiosk.x1 - 0.3, QJ.kiosk.line - 0.1),
  r(QJ.yunnan.x0 + 0.3, QJ.yunnan.line - 2.6, QJ.yunnan.x1 - 0.3, QJ.yunnan.line - 0.1),
  r(QJ.cafe.x0 + 0.3, QJ.cafe.line - 3, QJ.cafe.x1 - 0.3, QJ.cafe.line - 0.1),
  r(QJ.castle.x0, QJ.castle.line - 3.4, QJ.castle.x1, QJ.castle.line - 0.1),
  // 城堡花園的花圃（中間石板路可以走）
  r(QJ.castle.x0 + 0.4, QJ.castle.line + 1.6, (QJ.castle.x0 + QJ.castle.x1) / 2 - 1.6, QJ.castle.line + 5.1),
  r((QJ.castle.x0 + QJ.castle.x1) / 2 + 1.6, QJ.castle.line + 1.6, QJ.castle.x1 - 0.4, QJ.castle.line + 5.1),
  // 茶屋的桌子
  ...CAFE_XS.map((x) => r(x - 0.55, CAFE_Y + 0.15, x + 0.55, CAFE_Y + 0.45)),
  ...TORCHES.map(([x, y]) => r(x - 0.2, y - 0.25, x + 0.25, y + 0.05)),
  ...PINES.map(([x, y]) => r(x - 0.3, y - 0.35, x + 0.3, y + 0.05)),
  ...MAPLES.map(([x, y]) => r(x - 0.3, y - 0.35, x + 0.3, y + 0.05)),
  ...SIDEWALK_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...GARDEN_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  // 公車站牌、南邊的柵欄
  r(QJ.busStop.x - 1.8, QJ.walkY1 - 0.3, QJ.busStop.x - 1.5, QJ.walkY1),
  r(0, QJ.H - 0.6, QJ.W, QJ.H),
];

const castleWin = (dx: number, dy: number) => ({ x: QJ.castle.x0 * T + dx, y: QJ.castle.line * T - CASTLE_H + dy, r: 22, color: 'rgba(255, 210, 130, 0.5)' });
const castleW = (QJ.castle.x1 - QJ.castle.x0) * T;
const lights: CityDef['lights'] = [
  ...SIDEWALK_LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 29, r: 40, color: 'rgba(255, 225, 160, 0.55)' })),
  ...GARDEN_LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 29, r: 36, color: 'rgba(255, 225, 160, 0.5)' })),
  // 城堡的窗戶、大門
  ...[[20, 56], [20, 82], [castleW - 20, 56], [castleW - 20, 82], [castleW / 2, 60], [castleW / 2 - 40, 64], [castleW / 2 + 40, 64], [castleW / 2 - 40, 88], [castleW / 2 + 40, 88]].map(([dx, dy]) => castleWin(dx ?? 0, dy ?? 0)),
  { x: QJ.castle.x0 * T + castleW / 2, y: QJ.castle.line * T - 20, r: 44, color: 'rgba(255, 210, 130, 0.55)' },
  // 茶屋、遊客中心、霜淇淋站、滇緬小館
  { x: ((QJ.cafe.x0 + QJ.cafe.x1) / 2) * T, y: QJ.cafe.line * T - 16, r: 50, color: 'rgba(255, 210, 130, 0.5)' },
  ...CAFE_XS.map((x) => ({ x: x * T, y: CAFE_Y * T - 8, r: 20, color: 'rgba(255, 215, 150, 0.45)' })),
  { x: ((QJ.center.x0 + QJ.center.x1) / 2) * T, y: QJ.center.line * T - 18, r: 64, color: 'rgba(255, 225, 170, 0.5)' },
  { x: ((QJ.kiosk.x0 + QJ.kiosk.x1) / 2) * T, y: QJ.kiosk.line * T - 14, r: 40, color: 'rgba(255, 230, 180, 0.5)' },
  { x: ((QJ.yunnan.x0 + QJ.yunnan.x1) / 2) * T, y: QJ.yunnan.line * T - 16, r: 50, color: 'rgba(255, 190, 110, 0.5)' },
  ...TORCHES.map(([x, y]) => ({ x: x * T, y: y * T - 36, r: 48, color: 'rgba(255, 160, 70, 0.6)' })),
  // 公車站牌、羊舍門口的燈、馬廄、舞台
  { x: (QJ.busStop.x - 1.7) * T, y: QJ.walkY1 * T - 38, r: 22, color: 'rgba(220, 240, 255, 0.5)' },
  { x: ((QJ.barn.x0 + QJ.barn.x1) / 2) * T, y: QJ.barn.line * T - 30, r: 36, color: 'rgba(255, 215, 140, 0.5)' },
  { x: ((QJ.stable.x0 + QJ.stable.x1) / 2) * T, y: QJ.stable.line * T - 26, r: 26, color: 'rgba(255, 215, 140, 0.45)' },
  // 高空步道的地燈（一路小小的暖光）
  ...[40, 43, 46.6, 48.4, 51.4, 54.4].map((x) => ({ x: x * T, y: QJ.skywalk.y1 * T - 4, r: 16, color: 'rgba(255, 220, 150, 0.45)' })),
];

const stationX = (QJ.center.x0 + QJ.center.x1) / 2;

export const QINGJING: CityDef = {
  id: 'qingjing',
  line: 'hsr',
  W: QJ.W,
  H: QJ.H,
  title: { 'zh-TW': '清境農場 · 青青草原綿羊秀', 'en-US': 'Cingjing Farm · Sheep Show on the Green Grassland' },
  stop: { 'zh-TW': '清境農場（台中轉客運）', 'en-US': 'Cingjing Farm (bus via Taichung)' },
  emoji: '🐑',
  station: {
    x: stationX,
    y: QJ.center.line + 0.8,
    name: { 'zh-TW': '清境農場站（往台中）', 'en-US': 'Cingjing Farm Stop (bus to Taichung)' },
    arrive: { x: stationX + 2.4, y: QJ.center.line + 2 },
  },
  background: '#2f4f3a',
  soundscape: 'zoo',
  paintGround: paintQingjingGround,
  props,
  solid,
  blocked,
  seats: QINGJING_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i, d) => drawSeatFront(c, i, d),
  shops: QINGJING_SHOPS,
  view3d: [
    {
      id: 'qingjing',
      emoji: '🐑',
      at: { x: 12, y: 28.8 },
      title: { 'zh-TW': '清境草原 · 立體實景', 'en-US': 'Qingjing Grassland in 3D' },
      text: { 'zh-TW': '走上滿是綿羊的草坡，坐在看台看牧羊犬趕羊、剪羊毛，再走到高空步道盡頭看雲海和合歡山。', 'en-US': 'Climb a hillside full of sheep, watch the sheepdog show from the bleachers, then focus at the end of the skywalk above a sea of clouds.' },
    },
  ],
  infos: [
    {
      at: r(QJ.center.x0, QJ.center.line - 4, QJ.center.x1, QJ.center.line),
      title: { 'zh-TW': '清境農場的由來', 'en-US': 'How Cingjing Farm Began' },
      text: {
        'zh-TW': '清境農場在南投縣仁愛鄉、合歡山西邊的山坡上，海拔大約 1,700～2,000 公尺。1961 年國軍退除役官兵輔導委員會在這裡開墾，原本叫「見晴農場」，用來安置從滇緬邊區撤退來台的義民（國軍游擊隊和他們的家眷）以及退伍的榮民，讓他們種果樹、高冷蔬菜、養牛羊。1967 年改名「清境農場」。現在是台灣很有名的高山度假地，從台中搭客運沿著台 14 甲線上山大約兩個多小時。這張地圖把散在農場各處的地方（青青草原、高空步道、民宿區）集中畫在一起，距離都縮短了。',
        'en-US': 'Cingjing Farm lies on the slopes west of Hehuanshan in Ren’ai Township, Nantou, at about 1,700–2,000 m. It was opened in 1961 by the Veterans Affairs Council — first named “Jianqing Farm” — to resettle Nationalist guerrilla fighters and their families evacuated from the Yunnan–Burma border, along with retired veterans, who grew fruit, highland vegetables and raised cattle and sheep. It was renamed Cingjing (“clear and peaceful”) in 1967. Today it is a famous mountain resort, a little over two hours from Taichung by bus up Highway 14A. This map squeezes places spread across the farm — the grassland, the skywalk, the B&B area — much closer together.',
      },
    },
    {
      at: r(A.x0, A.y0 - 1, A.x1, A.y1),
      title: { 'zh-TW': '青青草原與綿羊秀', 'en-US': 'Green Grassland & the Sheep Show' },
      text: {
        'zh-TW': '青青草原是清境最有名的地方：一大片起伏的草坡，綿羊在上面吃草、到處散步，遊客可以在步道上近距離看牠們。綿羊秀是這裡的招牌表演：邊境牧羊犬聽牧羊人的口哨，把草坡上的羊群繞到後面趕下來、趕進圍欄，接著剪毛師示範剪羊毛，一大片羊毛整件剪下來，剪完的羊瘦了一大圈。真實的綿羊秀一天只有幾場（照農場公告的時間），地圖上改成每 3 分鐘一場（照真實時間，每逢 0、3、6…分開始），晚上羊回羊舍睡覺就沒有表演。',
        'en-US': 'The Green Grassland is Cingjing’s most famous spot: rolling pasture where sheep graze and roam, and visitors can watch them up close from the paths. Its signature event is the sheep show — border collies, guided by the shepherd’s whistle, circle behind the flock and drive it down the slope into the pen; then a shearer demonstrates shearing, taking the fleece off in one piece and leaving a much skinnier sheep. The real show runs only a few times a day (see the farm’s schedule); on this map it runs every 3 minutes on the real clock (starting at :00, :03, :06…), and there’s no show at night while the sheep sleep.',
      },
    },
    {
      at: r(10, 1, 34, QJ.ridge + 0.6),
      title: { 'zh-TW': '合歡山', 'en-US': 'Hehuanshan' },
      text: {
        'zh-TW': '從清境往東沿台 14 甲線開上去，就是合歡山：主峰海拔 3,417 公尺，公路最高點武嶺 3,275 公尺，是台灣公路的最高點。山上是一大片箭竹草原，冬天寒流來的時候會下雪，是台灣少數看得到雪的地方。這裡光害很少，2019 年成為台灣第一座國際認證的暗空公園，晚上看得到滿天星星和銀河。草原北緣的長椅剛好面向合歡山（地圖把山畫得比實際近很多）。',
        'en-US': 'Driving east from Cingjing up Highway 14A brings you to Hehuanshan: the main peak is 3,417 m, and Wuling pass, at 3,275 m, is the highest point of Taiwan’s road network. The mountain is covered in dwarf-bamboo grassland and gets snow during winter cold snaps — one of the few places in Taiwan to see it. With very little light pollution, it became Taiwan’s first internationally certified Dark Sky Park in 2019, with the Milky Way overhead at night. The bench on the grassland’s north edge faces the mountain (drawn much closer than it really is).',
      },
    },
    {
      at: r(QJ.skywalk.x0, QJ.skywalk.y0 - 0.6, QJ.skywalk.x1, QJ.deck.y1),
      title: { 'zh-TW': '清境高空觀景步道', 'en-US': 'Cingjing Skywalk' },
      text: {
        'zh-TW': '高空觀景步道沿著台 14 甲線外側的山壁蓋，木棧道用鋼架懸在山谷邊，全長約 1.2 公里，2015 年啟用。走在上面可以看到腳下的山谷、對面的山和雲海，天氣好時遠方的合歡山、奇萊山都看得到。以前遊客只能走在車很多的公路邊，有了步道就能安全地一路散步看風景。地圖上的步道縮短了，中間凸出去的觀景台和長椅是為了好看加的。',
        'en-US': 'The skywalk is built along the cliff on the outer side of Highway 14A: a boardwalk hung on steel brackets over the valley, about 1.2 km long, opened in 2015. From it you see the valley below, the mountains across and the sea of clouds — and on clear days Hehuanshan and Qilai in the distance. Before it, visitors had to walk along the busy road; now they can stroll safely and enjoy the view. The walkway here is shortened, and the jutting lookout with benches is added for the scene.',
      },
    },
    {
      at: r(QJ.yunnan.x0, QJ.yunnan.line - 4.4, QJ.yunnan.x1, QJ.yunnan.line),
      title: { 'zh-TW': '滇緬文化與擺夷料理', 'en-US': 'Yunnan–Burmese Culture & Bai-yi Food' },
      text: {
        'zh-TW': '1949 年後，一部分國軍撤到雲南和緬甸、泰國交界的山區打游擊，1953～1954 年和 1961 年分批撤退來台，其中很多人和眷屬被安置到清境開墾，至今住在山上的博望新村、壽亭新村等地。他們帶來了雲南和擺夷（傣族）的料理：米干（米做的寬麵條，湯頭清甜）、大薄片（豬頭肉切成薄片、淋酸辣醬）、破酥包、椒麻雞，也保留了火把節（夏天點起火把祈福）等傳統。滇緬小館前的火把就是火把節的樣子。',
        'en-US': 'After 1949 some Nationalist troops retreated into the mountains where Yunnan meets Burma and Thailand and fought on as guerrillas; they were evacuated to Taiwan in 1953–54 and 1961, and many, with their families, were settled at Cingjing to farm — their villages still stand on the mountain. They brought Yunnan and Bai-yi (Dai) cooking: migan (wide rice noodles in a light, sweet broth), dabopian (thin-sliced pork head with spicy-sour sauce), flaky buns and chili-numbing chicken — and kept traditions like the Torch Festival, when torches are lit in summer for blessings. The torches outside the kitchen are in its spirit.',
      },
    },
    {
      at: r(QJ.castle.x0, QJ.castle.line - 7, QJ.castle.x1, QJ.castle.line),
      title: { 'zh-TW': '清境的歐風民宿', 'en-US': 'Cingjing’s European-Style B&Bs' },
      text: {
        'zh-TW': '1990 年代以後，清境的山坡上蓋了很多歐風民宿：城堡尖塔、木構小屋、彩色屋頂，配上高山的涼爽和霧，像走進歐洲的山城，是很多人來清境住一晚的理由。不過也有人擔心民宿蓋得太多、在陡坡上開發，會影響水土保持。地圖上的「霧之丘城堡」和「雲上茶屋」是照這種風格畫的，名字是編的。',
        'en-US': 'From the 1990s on, Cingjing’s slopes filled with European-style B&Bs — castle turrets, half-timbered chalets and colorful roofs — which, with the cool mountain air and mist, feel like a hill town in Europe and draw many visitors to stay the night. Some worry, though, that building so much on steep slopes harms soil and water conservation. “Fog Hill Castle” and “Cloud Teahouse” on this map are drawn in that style; their names are made up.',
      },
    },
    {
      at: r(RA.cx - RA.rx, RA.cy - RA.ry, RA.cx + RA.rx, RA.cy + RA.ry),
      title: { 'zh-TW': '馬場與馬術表演', 'en-US': 'Horse Ranch & Riding Show' },
      text: {
        'zh-TW': '青青草原旁有馬場，除了綿羊秀，農場也有馬術表演，騎士帶著馬繞場、跨越障礙，遊客也可以在工作人員牽著下體驗騎馬。地圖上的騎士整天在跑道上繞圈、經過南邊的跨欄就跳過去；晚上馬都回馬廄休息了。',
        'en-US': 'Next to the grassland is a horse ranch: besides the sheep show, the farm puts on riding shows where riders circle the arena and jump obstacles, and visitors can try a led pony ride. On this map a rider circles the track all day, jumping the hurdle on the south side; at night the horses rest in the stable.',
      },
    },
  ],
  labels: [
    { x: 22.8, y: 28.6, text: { 'zh-TW': '🐑 綿羊秀看台（每 3 分鐘一場）', 'en-US': '🐑 Sheep show seats (every 3 min)' }, color: '#fde68a' },
    { x: RIDGE_BENCH.x, y: RIDGE_BENCH.y + 1.6, text: { 'zh-TW': '⛰️ 看合歡山的長椅', 'en-US': '⛰️ Hehuanshan view bench' }, color: '#bae6fd' },
    { x: (DECK_SEATS[0] ?? 46.6) + 0.9, y: DECK_SEAT_Y - 1.4, text: { 'zh-TW': '🌉 高空步道觀景台', 'en-US': '🌉 Skywalk lookout' }, color: '#bbf7d0' },
    { x: CAFE_XS[1] ?? 36.5, y: CAFE_Y + 1.8, text: { 'zh-TW': '🍵 茶屋露台', 'en-US': '🍵 Teahouse terrace' }, color: '#fdba74' },
  ],
  walkers: [
    { x0: 0.6, y0: 32.85, x1: 55.4, y1: 32.85, count: 4 },
    { x0: 39, y0: 10.5, x1: 55.4, y1: 10.5, count: 2 },
    { x0: 39, y0: 8.9, x1: 55, y1: 8.9, count: 1 },
    { x0: 15.6, y0: 26, x1: 30.6, y1: 26, count: 1 },
    { x0: 13.8, y0: 18.2, x1: 13.8, y1: 29.6, count: 1 },
    { x0: 8, y0: 17.2, x1: 32, y1: 17.2, count: 2 },
    { x0: 38.6, y0: 28.6, x1: 53.6, y1: 28.6, count: 2 },
    { x0: 1, y0: 39.4, x1: 31, y1: 39.4, count: 3 },
    { x0: 48.3, y0: 33.6, x1: 48.3, y1: 43, count: 1 },
    { x0: 2, y0: 9.4, x1: 30, y1: 9.4, count: 1 },
  ],
  traffic: [
    // 台 14 甲線：山路，車少一點（機車為主，CityScene 會混一些計程車）
    { y: 30.8, dir: 1, x0: 0, x1: QJ.W, count: 2 },
    { y: 31.85, dir: -1, x0: 0, x1: QJ.W, count: 2 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點綿羊秀看台、看合歡山的長椅、高空步道觀景台或茶屋露台坐下專注 · 綿羊秀每 3 分鐘一場（牧羊犬趕羊、剪羊毛） · 買鮮乳霜淇淋、米干、高山茶 · 點地標看介紹 · 遊客中心前搭客運回台中',
    'en-US': 'WASD / arrows to move · click the sheep-show bleachers, the Hehuanshan bench, the skywalk lookout or the teahouse terrace to focus · sheep show every 3 minutes (herding & shearing) · grab milk soft serve, migan or mountain tea · click landmarks for info · bus back to Taichung at the visitor center',
  },
  hintTouch: {
    'zh-TW': '點看台、長椅、茶屋座位坐下專注 · 綿羊秀每 3 分鐘一場 · 走到店前買東西 · 點地標看介紹 · 遊客中心搭客運',
    'en-US': 'Tap a seat to focus · sheep show every 3 min · visit the shops · tap landmarks · bus at the visitor center',
  },
};
