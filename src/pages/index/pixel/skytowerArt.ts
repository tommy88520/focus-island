// 祕境 · 雲頂試煉塔的美術：夕陽到星空的天空（太陽、月亮、遠方浮在雲上的山頭、高空的薄雲）、塔兩側的雲海（會飄的雲）；
// 頂樓雲海露台（女兒牆和角樓、風旗、登頂碑和地上的羅盤鑲嵌、望遠鏡、迎風的松、石燈籠、看雲海的長椅）；
// 塔壁（石磚、拱窗、垂幕）；下沉式擂台（一圈圈階梯觀眾席、四角的火盆和光柱、擂台上比劃的兩個小人、銅鑼、木人樁、對戰表）；
// 一樓報名大廳（大理石地板、紅地毯、通往樓上的大拱門、樓層告示板、報名櫃台和排隊的挑戰者、三個小吃攤、候場長椅）；
// 塔西側的玻璃登塔電梯（電梯廂沿著塔身上下跑）。最後組成 CityScene 用的 SKYTOWER。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import {
  ARENA_CY,
  ARENA_RX,
  GOLEM,
  ROOF_BENCHES,
  ROOF_BENCH_Y,
  SKYTOWER_SEATS,
  SKYTOWER_SHOPS,
  ST,
} from './skytower';
import { px, seeded, disc } from './pixelUtil';
import { MAZE_EXIT, MAZE_START, drawTrialSeat, golemLights, golemProps, golemSolid, mazeBlocked, mazeLights, mazeProps, paintGolemFloor, paintMazeFloor, trialInfos } from './skytowerTrials';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit } from './cityArt';
import { getAvatarFrame, lookColors } from './pixelArt';
import type { AvatarColors } from './pixelArt';

const W = ST.W * T;
const H = ST.baseH * T;
const TX0 = ST.tower.x0 * T;
const TX1 = ST.tower.x1 * T;
const HZ = ST.horizon * T;

// ── 色盤：暖灰的石頭＋金色點綴、深紅的布、靛藍 ──
const STONE = { hi: '#f3ead9', light: '#e4d8c4', base: '#cdbfa8', mid: '#b4a48c', dark: '#8e7f6d', deep: '#665a4f', mortar: '#a6967f' };
const GOLD = { hi: '#fbe6a4', base: '#dcb158', dark: '#a2772d' };
const RED = { hi: '#cc5a5e', base: '#a3343b', dark: '#73232d' };
const INDIGO = { hi: '#6b70b2', base: '#40447f', dark: '#2a2c58' };
const TEAL = { hi: '#6cc2b6', base: '#2f8a83', dark: '#1f5f5c' };
const WOOD = { hi: '#c8925e', base: '#9a6a42', dark: '#6b472c', deep: '#4a3020' };
const BRONZE = { hi: '#efcd85', base: '#b88d46', dark: '#7c5b2b' };

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  c.fill();
}

// 一朵積雲：底下一層陰影、上面幾團雲身、左上受光；tone 0 = 被夕陽照到的暖色、1 = 中間、2 = 遠處偏冷
const CLOUD_TONES: [string, string, string][] = [
  ['#dcb0c4', '#f8dfdc', '#fff5ec'],
  ['#c4afd5', '#ead4e3', '#fbeff3'],
  ['#a99acb', '#cbbde0', '#e7ddf0'],
];
function puff(c: CanvasRenderingContext2D, x: number, y: number, r: number, tone: number, alpha = 1): void {
  const [shade, body, hi] = CLOUD_TONES[tone] ?? CLOUD_TONES[0]!;
  c.globalAlpha = alpha;
  ell(c, x, y + r * 0.28, r * 1.55, r * 0.5, shade);
  ell(c, x - r * 0.6, y + r * 0.02, r * 0.72, r * 0.5, body);
  ell(c, x + r * 0.55, y + r * 0.06, r * 0.8, r * 0.48, body);
  ell(c, x - r * 0.05, y - r * 0.2, r * 0.85, r * 0.6, body);
  ell(c, x - r * 0.3, y - r * 0.45, r * 0.5, r * 0.28, hi);
  c.globalAlpha = 1;
}

// 一塊塊錯開的石板（每塊上緣亮一條、右邊和下緣是縫）
function slabs(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sw: number, sh: number, tones: string[], hi: string, grout: string, rand: () => number): void {
  for (let y = y0, row = 0; y < y1; y += sh, row += 1) {
    const off = (row % 2) * Math.floor(sw / 2);
    for (let x = x0 - off; x < x1; x += sw) {
      const sx = Math.max(x0, x);
      const ex = Math.min(x1, x + sw);
      const ey = Math.min(y1, y + sh);
      if (ex - sx < 1 || ey - y < 1) continue;
      px(c, tones[Math.floor(rand() * tones.length)] ?? tones[0] ?? '#ccc', sx, y, ex - sx, ey - y);
      px(c, hi, sx, y, ex - sx, 1);
      px(c, grout, sx, ey - 1, ex - sx, 1);
      px(c, grout, ex - 1, y, 1, ey - y);
      // 偶爾一道細細的裂紋
      if (rand() < 0.06 && ex - sx > 8) {
        const cx = sx + 3 + Math.floor(rand() * (ex - sx - 6));
        px(c, grout, cx, y + 2, 1, 2);
        px(c, grout, cx + 1, y + 4, 1, 2);
      }
    }
  }
}

// 塔壁的石磚（一層 6px，錯縫）
function masonry(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, STONE.mortar, x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; y += 6, row += 1) {
    let x = x0 - (row % 2) * 9;
    while (x < x1) {
      const w = 14 + Math.floor(rand() * 3) * 4;
      const sx = Math.max(x0, x);
      const ex = Math.min(x1, x + w - 1);
      const h = Math.min(5, y1 - y);
      if (ex > sx && h > 0) {
        const t = rand();
        px(c, t < 0.2 ? '#c2b39b' : t < 0.4 ? '#bbab92' : t < 0.55 ? '#cbbda6' : '#c6b8a0', sx, y, ex - sx, h);
        px(c, 'rgba(255,248,232,0.4)', sx, y, ex - sx, 1);
      }
      x += w;
    }
  }
  // 上亮下暗（越靠地面越暗）
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(255,236,210,0.08)');
  g.addColorStop(1, 'rgba(60,35,50,0.3)');
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
}

// 塔壁上緣的簷口（亮面、金線、齒飾、下面的影子）
function cornice(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  px(c, STONE.hi, x0, y, x1 - x0, 1);
  px(c, STONE.light, x0, y + 1, x1 - x0, 3);
  px(c, GOLD.base, x0, y + 4, x1 - x0, 1);
  px(c, STONE.base, x0, y + 5, x1 - x0, 3);
  for (let x = x0 + 1; x < x1 - 2; x += 5) px(c, STONE.dark, x + 3, y + 5, 2, 3);
  px(c, 'rgba(50,30,40,0.35)', x0, y + 8, x1 - x0, 2);
  px(c, 'rgba(50,30,40,0.15)', x0, y + 10, x1 - x0, 2);
}

// 拱窗：x 中間、y 窗頂（px）；lit 是晚上亮燈
function archWindow(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lit: boolean): void {
  const x0 = Math.round(x - w / 2);
  const r = w / 2;
  if (!lit) {
    c.fillStyle = STONE.light;
    c.beginPath();
    c.arc(x, y + r + 1, r + 2, Math.PI, 0);
    c.fill();
    px(c, STONE.light, x0 - 2, y + r + 1, w + 4, h - r + 1);
    px(c, GOLD.base, Math.round(x) - 1, y - 2, 2, 2);
  }
  c.fillStyle = lit ? '#ffd88c' : '#3a3150';
  c.beginPath();
  c.arc(x, y + r + 1, r, Math.PI, 0);
  c.lineTo(x0 + w, y + h);
  c.lineTo(x0, y + h);
  c.closePath();
  c.fill();
  if (lit) {
    px(c, '#fff1c4', x0 + 1, y + r, 2, h - r - 1);
  } else {
    px(c, 'rgba(255,190,170,0.35)', x0 + 1, y + r, 1, h - r - 2);
    px(c, 'rgba(255,190,170,0.2)', x0 + 2, y + r + 2, 1, 3);
  }
  px(c, lit ? '#b98a3e' : '#5d4f70', Math.round(x), y + 2, 1, h - 2);
  px(c, lit ? '#b98a3e' : '#5d4f70', x0, Math.round(y + r + (h - r) / 2), w, 1);
  if (!lit) {
    px(c, STONE.hi, x0 - 3, y + h, w + 6, 2);
    px(c, STONE.dark, x0 - 3, y + h + 2, w + 6, 1);
  }
}

// 地上的八角星（羅盤、獎章用）：上半亮、下半暗，看起來有刻面
function facetStar(c: CanvasRenderingContext2D, x: number, y: number, rLong: number, rShort: number, inner: number, sy: number): void {
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? rLong : rShort;
    const tip = { x: x + Math.cos(a) * rad, y: y + Math.sin(a) * rad * sy };
    const l = { x: x + Math.cos(a - Math.PI / 8) * inner, y: y + Math.sin(a - Math.PI / 8) * inner * sy };
    const rr = { x: x + Math.cos(a + Math.PI / 8) * inner, y: y + Math.sin(a + Math.PI / 8) * inner * sy };
    c.fillStyle = GOLD.hi;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(l.x, l.y);
    c.lineTo(tip.x, tip.y);
    c.closePath();
    c.fill();
    c.fillStyle = GOLD.dark;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tip.x, tip.y);
    c.lineTo(rr.x, rr.y);
    c.closePath();
    c.fill();
  }
}

// ═══════════════ 地面（畫一次） ═══════════════
export function paintSkytowerGround(c: CanvasRenderingContext2D, floor?: string): void {
  if (floor === 'golem') return paintGolemFloor(c);
  if (floor === 'maze') return paintMazeFloor(c);
  const rand = seeded(8371);
  // 天空：上面深靛 → 紫 → 玫瑰 → 橘 → 地平線的金
  const sky = c.createLinearGradient(0, 0, 0, HZ + 30);
  sky.addColorStop(0, '#2c2b66');
  sky.addColorStop(0.3, '#59408d');
  sky.addColorStop(0.56, '#ad5d8d');
  sky.addColorStop(0.8, '#ec8c64');
  sky.addColorStop(1, '#ffcf8c');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, HZ + 30);
  // 高空被夕陽照成粉紅的薄雲
  for (const [x, y, w] of [[70, 20, 110], [300, 13, 150], [520, 30, 120], [720, 17, 140], [850, 42, 80], [160, 46, 90]] as const) {
    ell(c, x, y, w / 2, 2.2, 'rgba(255,186,200,0.22)');
    ell(c, x + w * 0.12, y + 3, w * 0.34, 1.6, 'rgba(255,214,200,0.2)');
  }
  // 塔兩側往下看的雲海：靠夕陽那邊暖、越往南越冷
  const sea = c.createLinearGradient(0, HZ, 0, H);
  sea.addColorStop(0, '#f6cfc8');
  sea.addColorStop(0.35, '#e6c6dc');
  sea.addColorStop(0.7, '#cbbde2');
  sea.addColorStop(1, '#b0a6d6');
  c.fillStyle = sea;
  c.fillRect(0, HZ, W, H - HZ);
  for (let y = HZ + 8, row = 0; y < H + 12; y += 15, row += 1) {
    const k = (y - HZ) / (H - HZ);
    const tone = k < 0.3 ? 0 : k < 0.68 ? 1 : 2;
    for (let x = -10 + (row % 2) * 16; x < W + 20; x += 24 + Math.floor(rand() * 14)) {
      if (x > TX0 + 30 && x < TX1 - 30) continue;
      puff(c, x, y, 8 + rand() * 7, tone);
    }
  }
  // 塔投在東邊雲海上的影子
  const sh = c.createLinearGradient(TX1, 0, TX1 + 60, 0);
  sh.addColorStop(0, 'rgba(70,50,110,0.3)');
  sh.addColorStop(1, 'rgba(70,50,110,0)');
  c.fillStyle = sh;
  c.fillRect(TX1, HZ, 60, H - HZ);

  roofFloor(c, rand);
  wallBand1(c, rand);
  arenaFloor(c, rand);
  amphitheater(c);
  wallBand2(c, rand);
  lobbyFloor(c, rand);
  towerEdges(c);
}

// ── 頂樓：砂岩石板、羅盤鑲嵌、往樓梯的步道 ──
function roofFloor(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = HZ;
  const y1 = ST.roof.y1 * T;
  slabs(c, TX0, y0, TX1, y1, 24, 12, ['#ddd0b9', '#d8cab2', '#e2d6c1', '#d4c6ae'], 'rgba(255,250,238,0.55)', '#bcab92', rand);
  // 夕陽從北邊照過來：靠女兒牆那邊暖一點
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(255,180,130,0.2)');
  g.addColorStop(1, 'rgba(255,180,130,0)');
  c.fillStyle = g;
  c.fillRect(TX0, y0, TX1 - TX0, y1 - y0);
  // 女兒牆投下來的影子（垛口一格一格的）、靠兩邊的深色石板框
  px(c, 'rgba(90,60,60,0.16)', TX0, y0, TX1 - TX0, 18);
  for (let x = TX0 + 4; x < TX1 - 14; x += 14) px(c, 'rgba(90,60,60,0.1)', x + 3, y0 + 18, 8, 4);
  // 羅盤到樓梯的步道：淺色長石板＋金邊
  const cp = ST.compass;
  const sx0 = ST.stairs1.x0 * T + 6;
  const sx1 = ST.stairs1.x1 * T - 6;
  const py0 = Math.round((cp.y + cp.r * 0.56) * T);
  for (let y = py0; y < y1; y += 8) {
    px(c, '#ebe2cf', sx0, y, sx1 - sx0, 7);
    px(c, 'rgba(255,255,255,0.5)', sx0, y, sx1 - sx0, 1);
    px(c, '#c8b89e', sx0, y + 7, sx1 - sx0, 1);
  }
  px(c, GOLD.base, sx0 - 1, py0, 1, y1 - py0);
  px(c, GOLD.base, sx1, py0, 1, y1 - py0);
  // 羅盤鑲嵌：深石外圈、金環、靛藍石環（刻度）、淺色內圈、八角星
  const cx = cp.x * T;
  const cy = cp.y * T;
  const r = cp.r * T;
  const sy = 0.56;
  ell(c, cx, cy + 2, r + 4, r * sy + 3, 'rgba(90,65,50,0.2)');
  ell(c, cx, cy, r + 2, r * sy + 1.5, STONE.deep);
  ell(c, cx, cy, r, r * sy, GOLD.base);
  ell(c, cx, cy - 0.5, r - 1, r * sy - 1, GOLD.hi);
  ell(c, cx, cy, r - 2, r * sy - 1.2, INDIGO.dark);
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const rr = r - 4.5;
    px(c, i % 3 === 0 ? GOLD.hi : 'rgba(220,190,120,0.7)', Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * sy), i % 3 === 0 ? 2 : 1, 1);
  }
  ell(c, cx, cy, r - 8, r * sy - 4.5, '#efe6d3');
  ell(c, cx, cy, r - 9, r * sy - 5.2, '#e6dbc6');
  facetStar(c, cx, cy, r - 3, r - 13, 5, sy);
  disc(c, GOLD.dark, cx, cy, 3);
  disc(c, GOLD.hi, cx - 0.5, cy - 0.5, 2);
}

// ── 頂樓和擂台之間的塔壁：石磚、拱窗、中間往下的樓梯 ──
const WIN1 = [10.7, 13.8, 16.9, 20, 23.1, 32.9, 36, 39.1, 42.2, 45.3];
const WIN1_Y = 12;
function wallBand1(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = Math.round(ST.wall1.y0 * T);
  const y1 = Math.round(ST.wall1.y1 * T);
  masonry(c, TX0 - 4, y0, TX1 + 4, y1, rand);
  cornice(c, TX0 - 6, TX1 + 6, y0);
  for (const x of WIN1) archWindow(c, x * T, y0 + WIN1_Y, 7, 13, false);
  // 牆腳
  px(c, STONE.mid, TX0 - 4, y1 - 4, TX1 - TX0 + 8, 1);
  px(c, STONE.dark, TX0 - 4, y1 - 3, TX1 - TX0 + 8, 3);
  stairs(c, ST.stairs1.x0 * T, ST.stairs1.x1 * T, y0 - 2, y1 + 3);
}

// 往南下去的石階：一階一階的踏面（亮）＋立面（暗），兩邊是矮牆
function stairs(c: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number): void {
  const a = Math.round(x0);
  const b = Math.round(x1);
  for (let y = y0, k = 0; y < y1; y += 4, k += 1) {
    px(c, k % 2 ? '#e7dcc8' : '#e2d6c0', a, y, b - a, 3);
    px(c, 'rgba(255,255,255,0.4)', a, y, b - a, 1);
    px(c, '#a7967e', a, y + 3, b - a, 1);
  }
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(255,220,180,0.1)');
  g.addColorStop(1, 'rgba(70,45,50,0.22)');
  c.fillStyle = g;
  c.fillRect(a, y0, b - a, y1 - y0);
  // 兩邊的矮牆（左亮右暗）
  px(c, STONE.light, a - 5, y0 - 2, 5, y1 - y0 + 2);
  px(c, STONE.hi, a - 5, y0 - 2, 1, y1 - y0 + 2);
  px(c, STONE.dark, a - 1, y0, 1, y1 - y0);
  px(c, STONE.base, b, y0 - 2, 5, y1 - y0 + 2);
  px(c, STONE.mid, b + 4, y0 - 2, 1, y1 - y0 + 2);
  px(c, 'rgba(60,35,45,0.25)', b - 2, y0, 2, y1 - y0);
}

// ── 擂台層：大石板地、下沉式擂台 ──
function arenaFloor(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = Math.round(ST.wall1.y1 * T);
  const y1 = Math.round(ST.wall2.y0 * T);
  slabs(c, TX0, y0, TX1, y1, 32, 16, ['#c9b99f', '#c4b499', '#cebfa6', '#c0af94'], 'rgba(255,248,232,0.4)', '#a8977d', rand);
  px(c, 'rgba(50,30,40,0.28)', TX0, y0, TX1 - TX0, 3);
  px(c, 'rgba(50,30,40,0.13)', TX0, y0 + 3, TX1 - TX0, 3);
  // 從觀眾席南邊的走道到大拱門的紅地毯
  const cy0 = Math.round(ARENA_CY(0) + ARENA_RX(0) * ST.ring.ratio * T + 4);
  carpet(c, 26.8 * T, 29.2 * T, cy0, y1 + 2);
}

function carpet(c: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number): void {
  const a = Math.round(x0);
  const b = Math.round(x1);
  px(c, RED.dark, a, y0, b - a, y1 - y0);
  px(c, RED.base, a + 1, y0, b - a - 2, y1 - y0);
  px(c, GOLD.base, a + 3, y0, 1, y1 - y0);
  px(c, GOLD.base, b - 4, y0, 1, y1 - y0);
  px(c, 'rgba(255,255,255,0.12)', a + 5, y0, 3, y1 - y0);
  const mid = Math.round((a + b) / 2);
  for (let y = y0 + 8; y < y1 - 4; y += 18) {
    px(c, GOLD.base, mid - 1, y - 2, 2, 1);
    px(c, GOLD.base, mid - 2, y - 1, 4, 2);
    px(c, GOLD.base, mid - 1, y + 1, 2, 1);
  }
}

// 下沉式觀眾席：從最深的坑底往外一圈圈畫；每一圈 = 外面一層座位的面（亮）＋往下一層的立面（北半邊看得到）
const TIER_TOPS = ['#dccdb2', '#d4c4a8', '#dccdb2', '#d4c4a8'];
const RISER = '#8f7d66';
const PIT_FLOOR = '#d9c6a0';
const CUSHIONS = ['#8f3940', '#9b4046', '#86343b'];
function amphitheater(c: CanvasRenderingContext2D): void {
  const R = ST.ring;
  const cx = R.cx * T;
  const rx = (k: number) => ARENA_RX(k) * T;
  const ry = (k: number) => ARENA_RX(k) * R.ratio * T;
  const cy = (k: number) => ARENA_CY(k);
  // 走道：北（接樓梯）、南（接拱門）、東西兩邊斜的
  const AISLES = [-Math.PI / 2, -Math.PI * 0.84, -Math.PI * 0.16, Math.PI / 2, Math.PI * 0.82, Math.PI * 0.18];
  const nearAisle = (a: number, w: number) => AISLES.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < w);
  const clipOutside = (x: number, y: number, ex: number, ey: number) => {
    c.beginPath();
    c.rect(0, 0, W, H);
    c.ellipse(x, y, ex, ey, 0, 0, Math.PI * 2);
    c.clip('evenodd');
  };
  // 外圈：影子、石頭圍邊、金線
  ell(c, cx, cy(0) + 4, rx(0) + 9, ry(0) + 7, 'rgba(70,45,40,0.16)');
  ell(c, cx, cy(0), rx(0) + 7, ry(0) + 5, STONE.dark);
  ell(c, cx, cy(0) - 1, rx(0) + 7, ry(0) + 4.5, '#e8dcc8');
  c.strokeStyle = GOLD.base;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, cy(0) - 1, rx(0) + 3.5, ry(0) + 2.2, 0, 0, Math.PI * 2);
  c.stroke();
  // 坑底：壓實的沙土，有耙過的同心紋
  ell(c, cx, cy(R.tiers), rx(R.tiers), ry(R.tiers), PIT_FLOOR);
  c.strokeStyle = 'rgba(170,140,100,0.35)';
  for (let k = 1; k <= 3; k += 1) {
    c.beginPath();
    c.ellipse(cx, cy(R.tiers), rx(R.tiers) - k * 7, ry(R.tiers) - k * 3.1, 0, 0, Math.PI * 2);
    c.stroke();
  }
  for (let k = R.tiers - 1; k >= 0; k -= 1) {
    const rimY = cy(k);
    const floorY = cy(k + 1);
    // 這一層座位的面（開口外面）
    c.save();
    clipOutside(cx, rimY, rx(k + 1), ry(k + 1));
    ell(c, cx, rimY, rx(k), ry(k), TIER_TOPS[k] ?? '#dccdb2');
    // 座位前緣的亮線（外圈那條是上一層立面的頂）
    const perim = 2 * Math.PI * Math.sqrt((rx(k) ** 2 + ry(k) ** 2) / 2);
    const n = Math.round(perim / 15);
    c.strokeStyle = 'rgba(125,102,80,0.45)';
    c.lineWidth = 1;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      if (nearAisle(a, 0.1)) continue;
      c.beginPath();
      c.moveTo(Math.round(cx + Math.cos(a) * rx(k)) + 0.5, rimY + Math.sin(a) * ry(k));
      c.lineTo(Math.round(cx + Math.cos(a) * rx(k + 1)) + 0.5, rimY + Math.sin(a) * ry(k + 1));
      c.stroke();
      // 每格一個紅色坐墊
      const m = a + Math.PI / n;
      if (nearAisle(m, 0.12)) continue;
      const mr = (rx(k) + rx(k + 1)) / 2;
      const mry = (ry(k) + ry(k + 1)) / 2;
      const sx = Math.round(cx + Math.cos(m) * mr);
      const sy = Math.round(rimY + Math.sin(m) * mry);
      px(c, CUSHIONS[(i + k) % CUSHIONS.length] ?? RED.base, sx - 3, sy - 1, 7, 3);
      px(c, 'rgba(255,200,190,0.35)', sx - 3, sy - 1, 7, 1);
    }
    // 走道：淺色的階梯石
    for (const b of AISLES) {
      const d = 0.1;
      c.fillStyle = 'rgba(255,246,228,0.5)';
      c.beginPath();
      for (let t = -d; t <= d + 0.001; t += d / 4) c.lineTo(cx + Math.cos(b + t) * rx(k), rimY + Math.sin(b + t) * ry(k));
      for (let t = d; t >= -d - 0.001; t -= d / 4) c.lineTo(cx + Math.cos(b + t) * rx(k + 1), rimY + Math.sin(b + t) * ry(k + 1));
      c.closePath();
      c.fill();
    }
    c.restore();
    // 往下一層的立面（只在開口裡、下一層地板外面：北半邊的一條月牙）
    c.save();
    clipOutside(cx, floorY, rx(k + 1), ry(k + 1));
    ell(c, cx, rimY, rx(k + 1), ry(k + 1), RISER);
    for (let i = 0; i < 40; i += 1) {
      const a = Math.PI + (i / 40) * Math.PI;
      const x = Math.round(cx + Math.cos(a) * rx(k + 1));
      const top = rimY + Math.sin(a) * ry(k + 1);
      px(c, nearAisle(a, 0.1) ? 'rgba(255,240,215,0.35)' : 'rgba(80,62,48,0.35)', x, Math.round(top), 1, R.drop + 1);
    }
    c.restore();
    // 立面頂的亮邊
    c.strokeStyle = 'rgba(255,250,236,0.85)';
    c.beginPath();
    c.ellipse(cx, rimY, rx(k + 1), ry(k + 1), 0, Math.PI * 1.04, Math.PI * 1.96);
    c.stroke();
    // 立面底下（下一層座位最裡面）一條淡淡的陰影
    c.save();
    c.beginPath();
    c.ellipse(cx, floorY, rx(k + 1), ry(k + 1), 0, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = 'rgba(70,48,38,0.28)';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(cx, floorY, rx(k + 1), ry(k + 1), 0, Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();
    c.lineWidth = 1;
    c.restore();
  }
}

// ── 擂台和大廳之間的塔壁：大拱門（裡面往上的樓梯）、拱窗、樓層告示板、報名處的匾和格子櫃 ──
const WIN2 = [11.2, 15.6, 20, 23.5];
const WIN2_Y = 14;
const FLOORS: [string, string, string][] = [
  ['5F', '雲海之巔', 'roof'],
  ['4F', '天穹擂台', 'arena'],
  ['3F', '迷霧迴廊', ''],
  ['2F', '石像試煉', ''],
  ['1F', '報名大廳', 'lobby'],
];
// 告示板的範圍和每一格（兩欄、三列）的位置（px）
const BOARD = { x0: Math.round(ST.board.x0 * T), x1: Math.round(ST.board.x1 * T), y0: Math.round(ST.wall2.y0 * T) + 10, y1: Math.round(ST.wall2.y1 * T) - 5 };
function boardCell(i: number): { x: number; y: number } {
  const col = Math.floor(i / 3);
  const row = i % 3;
  const colW = (BOARD.x1 - BOARD.x0 - 6) / 2;
  return { x: BOARD.x0 + 3 + col * colW, y: BOARD.y0 + 14 + row * 6.6 };
}
function wallBand2(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = Math.round(ST.wall2.y0 * T);
  const y1 = Math.round(ST.wall2.y1 * T);
  masonry(c, TX0 - 4, y0, TX1 + 4, y1, rand);
  cornice(c, TX0 - 6, TX1 + 6, y0);
  // 壁柱
  for (const x of [9.3, 13.4, 17.8, 22.2, 31.6, 38.9, 46.9]) {
    const a = Math.round(x * T) - 3;
    px(c, STONE.light, a, y0 + 10, 7, y1 - y0 - 10);
    px(c, STONE.hi, a, y0 + 10, 1, y1 - y0 - 10);
    px(c, STONE.mid, a + 6, y0 + 10, 1, y1 - y0 - 10);
    px(c, GOLD.base, a - 1, y0 + 10, 9, 1);
    px(c, STONE.base, a - 1, y1 - 6, 9, 6);
  }
  for (const x of WIN2) archWindow(c, x * T, y0 + WIN2_Y, 9, 20, false);
  // 牆腳
  px(c, STONE.mid, TX0 - 4, y1 - 5, TX1 - TX0 + 8, 1);
  px(c, STONE.dark, TX0 - 4, y1 - 4, TX1 - TX0 + 8, 4);
  // 大拱門的門洞：裡面往上的樓梯、盡頭透出擂台的光
  const ax0 = Math.round(ST.arch.x0 * T) + 9;
  const ax1 = Math.round(ST.arch.x1 * T) - 9;
  const acx = (ax0 + ax1) / 2;
  const spring = y1 - 26;
  const archPath = () => {
    c.beginPath();
    c.moveTo(ax0, y1);
    c.lineTo(ax0, spring);
    c.ellipse(acx, spring, (ax1 - ax0) / 2, 18, 0, Math.PI, 0);
    c.lineTo(ax1, y1);
    c.closePath();
  };
  c.save();
  archPath();
  c.clip();
  px(c, '#3a2c34', ax0, y0, ax1 - ax0, y1 - y0);
  for (let y = y1 - 4, k = 0; y > y0; y -= 4, k += 1) {
    const f = Math.max(0, 1 - k / 12);
    px(c, `rgba(226,210,184,${(0.25 + 0.6 * f).toFixed(2)})`, ax0, y, ax1 - ax0, 3);
    px(c, `rgba(40,25,30,${(0.4 + 0.3 * (1 - f)).toFixed(2)})`, ax0, y + 3, ax1 - ax0, 1);
  }
  carpet(c, 26.8 * T, 29.2 * T, y0, y1);
  const lg = c.createLinearGradient(0, y0, 0, y1);
  lg.addColorStop(0, 'rgba(255,214,150,0.55)');
  lg.addColorStop(0.45, 'rgba(255,214,150,0.08)');
  lg.addColorStop(1, 'rgba(30,15,25,0.25)');
  c.fillStyle = lg;
  c.fillRect(ax0, y0, ax1 - ax0, y1 - y0);
  px(c, 'rgba(30,15,25,0.45)', ax0, y0, 4, y1 - y0);
  px(c, 'rgba(30,15,25,0.3)', ax1 - 3, y0, 3, y1 - y0);
  c.restore();
  // 樓層告示板：深木框、深色板面、紅色標題、兩欄金字
  const { x0: bx0, x1: bx1, y0: by0, y1: by1 } = BOARD;
  px(c, 'rgba(40,25,30,0.3)', bx0 + 2, by0 + 2, bx1 - bx0, by1 - by0);
  px(c, WOOD.deep, bx0, by0, bx1 - bx0, by1 - by0);
  px(c, WOOD.base, bx0 + 1, by0 + 1, bx1 - bx0 - 2, 1);
  px(c, '#25243f', bx0 + 3, by0 + 3, bx1 - bx0 - 6, by1 - by0 - 6);
  px(c, RED.base, bx0 + 3, by0 + 3, bx1 - bx0 - 6, 7);
  px(c, GOLD.base, bx0 + 3, by0 + 10, bx1 - bx0 - 6, 1);
  text(c, '樓 層 告 示', (bx0 + bx1) / 2, by0 + 6.8, GOLD.hi, `900 5px ${SERIF_TC}`);
  px(c, 'rgba(220,180,100,0.3)', Math.round((bx0 + bx1) / 2), by0 + 12, 1, by1 - by0 - 15);
  FLOORS.forEach(([fl, name], i) => {
    const p = boardCell(i);
    text(c, fl, p.x + 6, p.y, GOLD.base, `800 4.5px ${FONT_TC}`, 'left');
    text(c, name, p.x + 46, p.y, '#efe6d3', `700 4.5px ${FONT_TC}`, 'right');
  });
  px(c, GOLD.base, bx0 - 1, by0 - 1, bx1 - bx0 + 2, 1);
  // 報名處：匾額＋後面的格子櫃（一卷卷報名書）
  const sx0 = Math.round(ST.counter.x0 * T) + 6;
  const sx1 = Math.round(ST.counter.x1 * T) - 6;
  px(c, 'rgba(40,25,30,0.3)', sx0 + 2, y0 + 13, sx1 - sx0, 13);
  px(c, RED.dark, sx0, y0 + 11, sx1 - sx0, 13);
  px(c, RED.base, sx0 + 1, y0 + 12, sx1 - sx0 - 2, 11);
  px(c, GOLD.base, sx0 + 2, y0 + 13, sx1 - sx0 - 4, 1);
  px(c, GOLD.base, sx0 + 2, y0 + 21, sx1 - sx0 - 4, 1);
  text(c, '挑戰者報名處', (sx0 + sx1) / 2, y0 + 17.5, GOLD.hi, `900 7px ${SERIF_TC}`);
  const shY = y0 + 27;
  px(c, WOOD.dark, sx0 + 4, shY, sx1 - sx0 - 8, y1 - shY);
  for (let y = shY + 2, row = 0; y < y1 - 3; y += 7, row += 1) {
    for (let x = sx0 + 6, col = 0; x < sx1 - 10; x += 9, col += 1) {
      px(c, '#3a2618', x, y, 8, 6);
      if ((row * 5 + col * 3) % 4 !== 0) {
        px(c, '#efe4cc', x + 1, y + 2, 6, 3);
        px(c, '#d4c4a4', x + 1, y + 4, 6, 1);
        px(c, (row + col) % 3 === 0 ? RED.base : GOLD.base, x + 3, y + 2, 1, 3);
      }
    }
  }
}

// ── 一樓大廳：大理石棋盤地、紅地毯 ──
function lobbyFloor(c: CanvasRenderingContext2D, rand: () => number): void {
  const y0 = Math.round(ST.wall2.y1 * T);
  const y1 = Math.round(ST.lobby.y1 * T);
  for (let y = y0, row = 0; y < y1; y += 16, row += 1) {
    for (let x = TX0, col = 0; x < TX1; x += 16, col += 1) {
      const h = Math.min(16, y1 - y);
      const light = (row + col) % 2 === 0;
      px(c, light ? (rand() < 0.5 ? '#ede4d2' : '#e9dfcb') : rand() < 0.5 ? '#cdb898' : '#c9b393', x, y, 16, h);
      px(c, 'rgba(255,255,255,0.4)', x, y, 16, 1);
      px(c, 'rgba(120,96,70,0.28)', x + 15, y, 1, h);
      px(c, 'rgba(120,96,70,0.28)', x, y + h - 1, 16, 1);
      if (light && rand() < 0.35) {
        const vx = x + 2 + Math.floor(rand() * 8);
        const vy = y + 3 + Math.floor(rand() * 6);
        for (let k = 0; k < 5; k += 1) px(c, 'rgba(170,150,125,0.3)', vx + k, vy + Math.round(k * 0.6), 1, 1);
      }
    }
  }
  // 邊上一圈深色大理石
  px(c, '#7d6754', TX0, y0, 8, y1 - y0);
  px(c, '#7d6754', TX1 - 8, y0, 8, y1 - y0);
  px(c, GOLD.base, TX0 + 8, y0, 1, y1 - y0);
  px(c, GOLD.base, TX1 - 9, y0, 1, y1 - y0);
  // 北牆的影子、從拱門透出來的光
  px(c, 'rgba(50,30,40,0.3)', TX0, y0, TX1 - TX0, 3);
  px(c, 'rgba(50,30,40,0.14)', TX0, y0 + 3, TX1 - TX0, 4);
  glow(c, ST.ring.cx * T, y0 + 6, 70, '255, 225, 170', 0.22);
  carpet(c, 26.8 * T, 29.2 * T, y0, y1);
}

// ── 塔的東西兩邊：頂樓是女兒牆（看得到牆頂和垛口），下面兩層是欄杆；西邊每層有通往電梯的門口 ──
function towerEdges(c: CanvasRenderingContext2D): void {
  const doors = [ST.stops.roof, ST.stops.arena, ST.stops.lobby];
  const isDoor = (y: number) => doors.some((s) => y > (s - 1.9) * T && y < (s + 0.05) * T);
  const strip = (x: number, y0: number, y1: number, west: boolean, roof: boolean) => {
    for (let y = y0; y < y1; y += 2) {
      if (west && isDoor(y)) continue;
      px(c, roof ? STONE.light : STONE.base, x, y, 8, 2);
    }
    px(c, west ? 'rgba(60,35,45,0.35)' : STONE.hi, west ? x + 8 : x - 1, y0, 1, y1 - y0);
    px(c, 'rgba(60,35,45,0.3)', west ? x - 1 : x + 8, y0, 1, y1 - y0);
    for (let y = y0 + 2; y < y1 - 6; y += roof ? 14 : 22) {
      if (west && (isDoor(y) || isDoor(y + 8))) continue;
      px(c, roof ? STONE.hi : STONE.light, x, y, 8, roof ? 7 : 6);
      px(c, roof ? STONE.mid : STONE.dark, x, y + (roof ? 7 : 6), 8, 2);
      if (!roof) disc(c, GOLD.base, x + 4, y + 3, 1.5);
    }
  };
  const floors: [number, number, boolean][] = [
    [HZ, Math.round(ST.roof.y1 * T), true],
    [Math.round(ST.wall1.y1 * T), Math.round(ST.wall2.y0 * T), false],
    [Math.round(ST.wall2.y1 * T), Math.round(ST.lobby.y1 * T), false],
  ];
  for (const [a, b, roof] of floors) {
    strip(TX0, a, b, true, roof);
    strip(TX1 - 8, a, b, false, roof);
  }
  // 電梯門口：銅的門檻橫過去接到井道
  for (const s of doors) {
    const y = Math.round(s * T);
    px(c, 'rgba(40,25,30,0.3)', 123, y - 28, 16, 30);
    px(c, BRONZE.dark, 123, y - 26, 16, 26);
    for (let k = y - 24; k < y; k += 4) px(c, BRONZE.base, 123, k, 16, 3);
    px(c, BRONZE.hi, 123, y - 26, 16, 1);
  }
  // 一樓南緣的簷口（再往下就是雲）
  const ly = Math.round(ST.lobby.y1 * T);
  px(c, STONE.base, TX0 - 2, ly, TX1 - TX0 + 4, H - ly);
  px(c, STONE.hi, TX0 - 2, ly, TX1 - TX0 + 4, 1);
  px(c, GOLD.base, TX0 - 2, ly + 4, TX1 - TX0 + 4, 1);
  px(c, STONE.dark, TX0 - 2, ly + 6, TX1 - TX0 + 4, H - ly - 6);
  // 南邊入口往下的台階
  stairs(c, 26.4 * T, 29.6 * T, ly - 1, H);
}

// ═══════════════ 天空（會動的） ═══════════════
const SUN = { x: 13.5 * T, y: HZ - 18 };
const MOON = { x: 44.5 * T, y: 2.3 * T };
function drawSky(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, HZ + 12);
  c.clip();
  if (d.night) {
    const g = c.createLinearGradient(0, 0, 0, HZ + 12);
    g.addColorStop(0, 'rgba(8,10,40,0.8)');
    g.addColorStop(0.7, 'rgba(22,18,62,0.5)');
    g.addColorStop(1, 'rgba(40,30,80,0.15)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, HZ + 12);
    const rand = seeded(77);
    for (let i = 0; i < 140; i += 1) {
      const x = Math.floor(rand() * W);
      const y = Math.floor(Math.pow(rand(), 1.5) * (HZ - 20));
      const tw = 0.55 + 0.45 * Math.sin(s * (0.8 + rand() * 2) + i);
      const big = rand() < 0.12;
      px(c, `rgba(255,250,236,${(0.5 + 0.5 * tw).toFixed(2)})`, x, y, 1, 1);
      if (big && tw > 0.5) {
        px(c, `rgba(255,250,236,${(0.45 * tw).toFixed(2)})`, x - 1, y, 3, 1);
        px(c, `rgba(255,250,236,${(0.45 * tw).toFixed(2)})`, x, y - 1, 1, 3);
      }
    }
    // 彎月
    glow(c, MOON.x, MOON.y, 40, '255, 240, 210', 0.3);
    disc(c, '#fff4d8', MOON.x, MOON.y, 10);
    disc(c, '#14163e', MOON.x + 5, MOON.y - 3, 9);
  } else {
    // 夕陽：大光暈、日面、貼著雲的一道橫光
    glow(c, SUN.x, SUN.y, 120, '255, 196, 140', 0.35);
    glow(c, SUN.x, SUN.y, 46, '255, 232, 180', 0.55);
    disc(c, '#ffe9b0', SUN.x, SUN.y, 15);
    disc(c, '#fff6d8', SUN.x - 1, SUN.y - 1, 12);
    ell(c, SUN.x, SUN.y + 9, 150, 2, 'rgba(255,232,190,0.35)');
  }
  // 高空慢慢飄的長條雲
  for (let k = 0; k < 4; k += 1) {
    const span = W + 260;
    const x = ((k * 263 + s * (3 + k * 0.8)) % span) - 130;
    const y = (1.3 + k * 1.15) * T;
    const a = d.night ? 0.12 : 0.3;
    ell(c, x, y, 60 + k * 8, 2.5, `rgba(255,214,220,${a})`);
    ell(c, x + 18, y - 2, 30, 1.8, `rgba(255,236,230,${a})`);
  }
  c.restore();
}

// 地平線：遠方浮在雲上的山頭（向陽那邊有一道橘色的邊光，最高那座上面還有一座小小的塔）＋一整排雲
const PEAKS: [number, number, number, number][] = [
  [4, 30, 80, 3],
  [17, 20, 70, 5],
  [27.5, 14, 46, 13],
  [36.5, 44, 74, 7],
  [47, 28, 84, 11],
  [54.5, 18, 50, 2],
];
const HZ_H = 74;
function horizonSprite(): HTMLCanvasElement {
  return cached('st-horizon', W, HZ_H, (c) => {
    const rand = seeded(5150);
    const base = HZ_H - 16;
    for (const [xt, h, w, seed] of PEAKS) {
      const r = seeded(seed);
      const cx = xt * T;
      const top = base - h;
      // 稜線：左坡、右坡各幾個折點
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      for (let i = 1; i < 5; i += 1) {
        const u = i / 5;
        left.push([cx - (w / 2) * u + (r() - 0.5) * 4, top + h * Math.pow(u, 1.2) + (r() - 0.5) * 4]);
        right.push([cx + (w / 2) * u + (r() - 0.5) * 4, top + h * Math.pow(u, 1.1) + (r() - 0.5) * 4]);
      }
      c.fillStyle = '#8a76ae';
      c.beginPath();
      c.moveTo(cx - w / 2, base + 6);
      for (let i = left.length - 1; i >= 0; i -= 1) c.lineTo(left[i]![0], left[i]![1]);
      c.lineTo(cx, top);
      for (const p of right) c.lineTo(p[0], p[1]);
      c.lineTo(cx + w / 2, base + 6);
      c.closePath();
      c.fill();
      // 背光那面（右邊）暗一點
      c.fillStyle = '#6c5b95';
      c.beginPath();
      c.moveTo(cx, top);
      for (const p of right) c.lineTo(p[0], p[1]);
      c.lineTo(cx + w / 2, base + 6);
      c.lineTo(cx + w * 0.08, base + 6);
      c.closePath();
      c.fill();
      // 山頂的雪、向陽的邊光
      c.fillStyle = '#e8d8ee';
      c.beginPath();
      c.moveTo(cx, top);
      c.lineTo(left[0]![0], left[0]![1]);
      c.lineTo(cx + 1, top + h * 0.22);
      c.lineTo(right[0]![0], right[0]![1]);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(255,190,140,0.85)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(cx, top);
      for (const p of left) c.lineTo(p[0], p[1]);
      c.stroke();
      if (seed === 7) {
        // 遠方另一座試煉塔
        px(c, '#5a4a86', cx - 2, top - 15, 4, 15);
        px(c, '#5a4a86', cx - 3, top - 6, 6, 6);
        px(c, '#5a4a86', cx - 1, top - 19, 2, 4);
        px(c, '#ffd58a', cx - 1, top - 11, 1, 1);
        px(c, '#ffd58a', cx, top - 20, 1, 1);
      }
    }
    // 雲海的上緣：一排被夕陽照亮的雲（中間靠太陽那段最亮）
    for (let pass = 0; pass < 3; pass += 1) {
      for (let x = -16 + pass * 9; x < W + 20; x += 16 + Math.floor(rand() * 12)) {
        const r = 7 + rand() * 9 - pass;
        const y = base - 4 + pass * 7 + rand() * 4;
        puff(c, x, y, r, pass === 0 ? 0 : pass === 1 ? 0 : 1);
      }
    }
    const sunX = SUN.x;
    const g = c.createRadialGradient(sunX, base, 0, sunX, base, 220);
    g.addColorStop(0, 'rgba(255,200,130,0.4)');
    g.addColorStop(1, 'rgba(255,200,130,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, HZ_H);
  });
}

// 塔兩側飄的雲：back 在電梯後面、front 在最前面（都只畫在塔外面）
const SIDE_CLOUDS: { y: number; r: number; v: number; ph: number; east: boolean; front: boolean }[] = [
  { y: 10.5, r: 14, v: 3.2, ph: 0, east: false, front: false },
  { y: 19.5, r: 17, v: 2.4, ph: 70, east: false, front: true },
  { y: 30.5, r: 15, v: 2.9, ph: 30, east: false, front: false },
  { y: 37.5, r: 13, v: 3.6, ph: 120, east: false, front: true },
  { y: 13.5, r: 16, v: 2.7, ph: 40, east: true, front: true },
  { y: 23.5, r: 13, v: 3.3, ph: 10, east: true, front: false },
  { y: 33, r: 18, v: 2.2, ph: 90, east: true, front: true },
  { y: 41.5, r: 14, v: 3, ph: 60, east: true, front: false },
];
function drawSideClouds(c: CanvasRenderingContext2D, d: DrawCtx, front: boolean): void {
  c.save();
  c.beginPath();
  c.rect(0, HZ + 8, TX0 - 2, H);
  c.rect(TX1 + 2, HZ + 8, W - TX1, H);
  c.clip();
  for (const k of SIDE_CLOUDS) {
    if (k.front !== front) continue;
    const span = (TX0 + 4 * k.r) | 0;
    const t = (d.seconds * k.v + k.ph) % span;
    const x = (k.east ? TX1 : 0) - 2 * k.r + t;
    const y = k.y * T + Math.sin(d.seconds * 0.3 + k.ph) * 2;
    const tone = k.y < 16 ? 0 : k.y < 30 ? 1 : 2;
    puff(c, x, y, k.r, tone, front ? 0.92 : 1);
  }
  c.restore();
}

// 一小群鳥從雲海上飛過（白天是剪影，晚上不飛）
function drawBirds(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (d.night) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const span = W + 200;
  const x0 = ((d.seconds * 14) % span) - 100;
  const y0 = 3.2 * T + Math.sin(d.seconds * 0.2) * 6;
  const flock: [number, number][] = [
    [0, 0],
    [-10, 5],
    [-19, 9],
    [-9, -4],
    [-17, -7],
  ];
  flock.forEach(([dx, dy], i) => {
    const x = Math.round(x0 + dx);
    const y = Math.round(y0 + dy);
    const up = Math.sin(d.seconds * 9 + i * 1.3) > 0;
    px(c, 'rgba(70,45,80,0.75)', x, y, 1, 1);
    px(c, 'rgba(70,45,80,0.75)', x - 2, y + (up ? -1 : 1), 2, 1);
    px(c, 'rgba(70,45,80,0.75)', x + 1, y + (up ? -1 : 1), 2, 1);
  });
  c.restore();
}

// 大廳北牆壁柱上的銅壁燈（火會跳）
const SCONCES = [13.4, 17.8, 22.2, 31.6];
function drawSconce(c: CanvasRenderingContext2D, x: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const y = Math.round(ST.wall2.y0 * T) + 22;
  px(c, BRONZE.dark, cx - 1, y, 3, 6);
  px(c, BRONZE.base, cx - 3, y - 2, 7, 3);
  px(c, BRONZE.hi, cx - 3, y - 2, 7, 1);
  const f = Math.sin(d.seconds * 8 + k * 2);
  flame(c, cx + 0.5, y - 2, 4, 6 + f, f * 0.6, '#f2742f');
  flame(c, cx + 0.5, y - 2, 2, 3.5 + f * 0.5, 0, '#fff1b0');
}

// ═══════════════ 頂樓 ═══════════════
// 北緣的女兒牆（垛口）＋兩角的角樓
function drawParapet(c: CanvasRenderingContext2D): void {
  const by = Math.round((ST.horizon + 1) * T);
  const x0 = TX0 - 4;
  const x1 = TX1 + 4;
  px(c, 'rgba(60,35,45,0.25)', x0, by, x1 - x0, 3);
  px(c, STONE.base, x0, by - 11, x1 - x0, 11);
  for (let y = by - 10, row = 0; y < by; y += 5, row += 1) {
    px(c, STONE.mid, x0, y + 4, x1 - x0, 1);
    for (let x = x0 + (row % 2) * 7; x < x1; x += 14) px(c, STONE.mid, x, y, 1, 4);
  }
  px(c, STONE.dark, x0, by - 2, x1 - x0, 2);
  px(c, GOLD.base, x0, by - 8, x1 - x0, 1);
  px(c, STONE.light, x0, by - 13, x1 - x0, 2);
  px(c, STONE.hi, x0, by - 13, x1 - x0, 1);
  for (let x = x0 + 8; x < x1 - 14; x += 14) {
    px(c, STONE.light, x, by - 19, 8, 6);
    px(c, STONE.hi, x, by - 19, 8, 1);
    px(c, STONE.mid, x + 7, by - 18, 1, 5);
  }
  for (const tx of [TX0 - 8, TX1 - 12]) turret(c, tx, by + 2);
}
function turret(c: CanvasRenderingContext2D, x: number, by: number): void {
  const w = 20;
  px(c, 'rgba(60,35,45,0.3)', x, by, w + 2, 3);
  px(c, STONE.base, x, by - 30, w, 30);
  px(c, STONE.light, x, by - 30, 3, 30);
  px(c, STONE.mid, x + w - 4, by - 30, 4, 30);
  for (let y = by - 26; y < by; y += 6) px(c, 'rgba(120,100,80,0.5)', x, y, w, 1);
  px(c, '#3a3150', x + 8, by - 22, 4, 8);
  px(c, STONE.hi, x - 2, by - 33, w + 4, 3);
  px(c, GOLD.base, x - 2, by - 30, w + 4, 1);
  // 尖頂（靛藍瓦、金頂）
  c.fillStyle = INDIGO.base;
  c.beginPath();
  c.moveTo(x - 3, by - 33);
  c.lineTo(x + w / 2, by - 52);
  c.lineTo(x + w + 3, by - 33);
  c.closePath();
  c.fill();
  c.fillStyle = INDIGO.dark;
  c.beginPath();
  c.moveTo(x + w / 2, by - 52);
  c.lineTo(x + w + 3, by - 33);
  c.lineTo(x + w / 2 + 2, by - 33);
  c.closePath();
  c.fill();
  px(c, INDIGO.hi, x + 1, by - 35, 4, 1);
  px(c, GOLD.base, x + w / 2 - 1, by - 56, 2, 5);
  disc(c, GOLD.hi, x + w / 2, by - 57, 1.5);
}

// 風旗：細長的三角旗往東飄（會揚）
const FLAGS: [number, number][] = [
  [10.6, 10.5],
  [24.4, 10.4],
  [31.6, 10.4],
  [45.4, 10.5],
];
function drawFlag(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const pole = 62;
  px(c, 'rgba(60,35,45,0.25)', cx - 3, by, 8, 2);
  px(c, STONE.mid, cx - 3, by - 5, 8, 5);
  px(c, STONE.light, cx - 3, by - 5, 8, 1);
  px(c, '#4a3a30', cx, by - pole, 2, pole - 5);
  px(c, '#7a6450', cx, by - pole, 1, pole - 5);
  disc(c, GOLD.hi, cx + 1, by - pole - 2, 2);
  const L = 34;
  const main = k % 2 === 0 ? RED : INDIGO;
  for (let i = 0; i < L; i += 1) {
    const u = i / L;
    const ph = d.seconds * 4.2 - i * 0.24 + k * 1.3;
    const yoff = Math.sin(ph) * 3.2 * u;
    const h = Math.max(1, Math.round(13 * (1 - u * 0.88)));
    const top = Math.round(by - pole + 1 + yoff + u * 3);
    const lit = Math.cos(ph) > 0.3;
    const dark = Math.cos(ph) < -0.5;
    px(c, lit ? main.hi : dark ? main.dark : main.base, cx + 2 + i, top, 1, h);
    if (h > 4) px(c, GOLD.base, cx + 2 + i, top + Math.round(h * 0.6), 1, 1);
  }
}

// 登頂碑：細高的石碑（上面金色尖頂、刻著「登頂」）
function drawStele(c: CanvasRenderingContext2D): void {
  const cx = Math.round(ST.compass.x * T);
  const by = Math.round(ST.compass.y * T + 2);
  ell(c, cx + 3, by, 10, 3, 'rgba(60,35,45,0.28)');
  px(c, STONE.mid, cx - 8, by - 5, 16, 5);
  px(c, STONE.light, cx - 8, by - 5, 16, 1);
  px(c, STONE.dark, cx + 5, by - 4, 3, 4);
  c.fillStyle = STONE.light;
  c.beginPath();
  c.moveTo(cx - 5, by - 5);
  c.lineTo(cx - 3.5, by - 38);
  c.lineTo(cx + 3.5, by - 38);
  c.lineTo(cx + 5, by - 5);
  c.closePath();
  c.fill();
  c.fillStyle = STONE.mid;
  c.beginPath();
  c.moveTo(cx + 1, by - 5);
  c.lineTo(cx + 1, by - 38);
  c.lineTo(cx + 3.5, by - 38);
  c.lineTo(cx + 5, by - 5);
  c.closePath();
  c.fill();
  px(c, STONE.hi, cx - 4, by - 37, 1, 31);
  c.fillStyle = GOLD.base;
  c.beginPath();
  c.moveTo(cx - 4, by - 38);
  c.lineTo(cx, by - 46);
  c.lineTo(cx + 4, by - 38);
  c.closePath();
  c.fill();
  c.fillStyle = GOLD.hi;
  c.beginPath();
  c.moveTo(cx - 4, by - 38);
  c.lineTo(cx, by - 46);
  c.lineTo(cx, by - 38);
  c.closePath();
  c.fill();
  text(c, '登', cx - 0.5, by - 29, GOLD.dark, `900 6px ${SERIF_TC}`);
  text(c, '頂', cx - 0.5, by - 21, GOLD.dark, `900 6px ${SERIF_TC}`);
}

// 望遠鏡（投幣式，對著雲海）
function drawScope(c: CanvasRenderingContext2D): void {
  const cx = Math.round(ST.scope.x * T);
  const by = Math.round(ST.scope.y * T);
  ell(c, cx, by, 6, 2, 'rgba(60,35,45,0.28)');
  px(c, BRONZE.dark, cx - 4, by - 2, 8, 2);
  px(c, BRONZE.dark, cx - 1, by - 15, 3, 13);
  px(c, BRONZE.hi, cx - 1, by - 15, 1, 13);
  px(c, BRONZE.base, cx - 6, by - 22, 12, 7);
  px(c, BRONZE.hi, cx - 6, by - 22, 12, 1);
  px(c, BRONZE.dark, cx - 6, by - 16, 12, 1);
  px(c, '#2b2335', cx - 5, by - 21, 4, 4);
  px(c, '#2b2335', cx + 1, by - 21, 4, 4);
  px(c, 'rgba(255,220,180,0.6)', cx - 4, by - 20, 1, 1);
  px(c, 'rgba(255,220,180,0.6)', cx + 2, by - 20, 1, 1);
}

// 石盆裡被風吹彎的松
const PINES: [number, number, number][] = [
  [12.6, 13.9, 1],
  [43.4, 13.9, -1],
  [10.2, 10.9, -1],
  [45.8, 10.9, 1],
];
function drawPine(c: CanvasRenderingContext2D, x: number, y: number, flip: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const sway = Math.sin(d.seconds * 0.9 + x) * 0.8;
  ell(c, cx + 3, by, 16, 3.5, 'rgba(60,35,45,0.25)');
  // 石盆
  px(c, STONE.mid, cx - 13, by - 10, 26, 10);
  px(c, STONE.light, cx - 13, by - 10, 26, 2);
  px(c, STONE.dark, cx + 9, by - 8, 4, 8);
  px(c, GOLD.base, cx - 13, by - 6, 26, 1);
  px(c, '#5a4030', cx - 11, by - 10, 22, 1);
  // 樹幹（往一邊彎）
  c.strokeStyle = '#5c3f2a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx, by - 10);
  c.quadraticCurveTo(cx - 6 * flip, by - 22, cx + 4 * flip + sway, by - 30);
  c.stroke();
  c.strokeStyle = '#7a5638';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx - 1, by - 11);
  c.quadraticCurveTo(cx - 7 * flip, by - 22, cx + 3 * flip + sway, by - 30);
  c.stroke();
  // 一片片的松葉（深、中、亮三層）
  const pads: [number, number, number][] = [
    [-8, -22, 9],
    [6, -30, 11],
    [14, -24, 8],
    [-2, -36, 8],
  ];
  for (const [dx, dy, r] of pads) {
    const px0 = cx + dx * flip + sway;
    ell(c, px0, by + dy + 2, r, r * 0.42, '#2f553c');
    ell(c, px0, by + dy, r, r * 0.4, '#466f4a');
    ell(c, px0 - 2 * flip, by + dy - 1.5, r * 0.65, r * 0.22, '#6f9a5e');
  }
}

// 長椅兩邊的石頭花台（粉、白、金色的小花）
const PLANTERS: [number, number][] = ROOF_BENCHES.flatMap((x): [number, number][] => [
  [x - 2.25, ROOF_BENCH_Y - 0.1],
  [x + 2.25, ROOF_BENCH_Y - 0.1],
]);
function drawPlanter(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(60,35,45,0.25)', cx - 8, by, 18, 2);
  px(c, STONE.mid, cx - 9, by - 8, 18, 8);
  px(c, STONE.light, cx - 9, by - 8, 18, 2);
  px(c, STONE.dark, cx + 6, by - 6, 3, 6);
  px(c, GOLD.base, cx - 9, by - 4, 18, 1);
  const r = seeded(31 + k);
  for (let i = 0; i < 9; i += 1) disc(c, i % 2 ? '#3f6a48' : '#58845a', cx - 6 + r() * 12, by - 9 - r() * 4, 2.6);
  const cols = ['#f4a6be', '#fff4f0', '#f6d77a', '#e889a8'];
  for (let i = 0; i < 8; i += 1) {
    const fx = Math.round(cx - 7 + r() * 14);
    const fy = Math.round(by - 10 - r() * 5);
    px(c, cols[(i + k) % cols.length] ?? '#fff', fx, fy, 2, 2);
    px(c, 'rgba(255,255,255,0.7)', fx, fy, 1, 1);
  }
}

// 樓梯口的石燈籠
const ROOF_LANTERNS: [number, number][] = [
  [25.3, 14.7],
  [30.7, 14.7],
  [14.6, 11.2],
  [41.4, 11.2],
];
function drawStoneLantern(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by, 7, 2.5, 'rgba(60,35,45,0.28)');
  px(c, STONE.mid, cx - 5, by - 4, 10, 4);
  px(c, STONE.light, cx - 5, by - 4, 10, 1);
  px(c, STONE.base, cx - 2, by - 14, 4, 10);
  px(c, STONE.dark, cx + 1, by - 14, 1, 10);
  px(c, STONE.light, cx - 5, by - 16, 10, 2);
  px(c, STONE.base, cx - 4, by - 24, 8, 8);
  px(c, d.night ? '#ffd27a' : '#f0c27a', cx - 2, by - 22, 4, 4);
  px(c, STONE.dark, cx + 3, by - 24, 1, 8);
  c.fillStyle = STONE.light;
  c.beginPath();
  c.moveTo(cx - 8, by - 24);
  c.lineTo(cx, by - 30);
  c.lineTo(cx + 8, by - 24);
  c.closePath();
  c.fill();
  px(c, STONE.mid, cx - 8, by - 25, 16, 1);
  disc(c, STONE.light, cx, by - 31, 1.5);
}

// 塔壁上掛的紅色垂幕（金邊、雲與塔的紋章），下襬隨風擺
const BANNERS1: number[] = [24.7, 31.3];
function drawBanner(c: CanvasRenderingContext2D, x: number, top: number, len: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const w = 12;
  const sway = Math.sin(d.seconds * 1.3 + k) * 1.2;
  px(c, BRONZE.dark, cx - w / 2 - 2, top, w + 4, 2);
  disc(c, GOLD.hi, cx - w / 2 - 2, top + 1, 1.5);
  disc(c, GOLD.hi, cx + w / 2 + 2, top + 1, 1.5);
  for (let i = 0; i < len; i += 1) {
    const off = Math.round(sway * (i / len) ** 2);
    px(c, RED.base, cx - w / 2 + off, top + 2 + i, w, 1);
    px(c, RED.hi, cx - w / 2 + off, top + 2 + i, 1, 1);
    px(c, RED.dark, cx + w / 2 - 1 + off, top + 2 + i, 1, 1);
    px(c, GOLD.base, cx - w / 2 + 2 + off, top + 2 + i, 1, 1);
    px(c, GOLD.base, cx + w / 2 - 3 + off, top + 2 + i, 1, 1);
  }
  // 燕尾
  const off = Math.round(sway);
  const yb = top + 2 + len;
  for (let i = 0; i < 4; i += 1) {
    px(c, RED.base, cx - w / 2 + off, yb + i, w / 2 - i, 1);
    px(c, RED.base, cx + i + off, yb + i, w / 2 - i, 1);
  }
  // 紋章：雲上的一座塔
  const my = top + Math.round(len * 0.42);
  const ox = cx + Math.round(sway * 0.2);
  px(c, GOLD.hi, ox - 1, my - 6, 2, 8);
  px(c, GOLD.hi, ox - 2, my - 2, 4, 4);
  px(c, GOLD.base, ox - 4, my + 2, 8, 2);
  px(c, GOLD.base, ox - 3, my + 1, 2, 1);
  px(c, GOLD.base, ox + 1, my + 1, 3, 1);
}

// 看雲海的長椅（人背對畫面坐，椅背畫在人前面）
function roofBenchSeat(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(ROOF_BENCH_Y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(60,35,45,0.28)', cx - half - 1, by - 1, half * 2 + 4, 3);
  px(c, '#2e2a36', cx - half + 2, by - 4, 2, 4);
  px(c, '#2e2a36', cx + half - 4, by - 4, 2, 4);
  px(c, WOOD.base, cx - half, by - 7, half * 2, 4);
  px(c, WOOD.hi, cx - half, by - 7, half * 2, 1);
  px(c, WOOD.dark, cx - half, by - 4, half * 2, 1);
}
function roofBenchBack(c: CanvasRenderingContext2D, i: number): void {
  const bx = ROOF_BENCHES[Math.floor(i / 2)] ?? 18;
  const cx = Math.round(bx * T);
  const by = Math.round(ROOF_BENCH_Y * T);
  const half = Math.round(1.35 * T);
  // 一張椅子兩個人，各畫自己那一半的椅背
  const left = i % 2 === 0 ? cx - half : cx;
  const w = half;
  for (let x = left + 2; x < left + w - 1; x += 4) px(c, '#2e2a36', x, by - 8, 1, 5);
  px(c, WOOD.base, left, by - 11, w, 3);
  px(c, WOOD.hi, left, by - 11, w, 1);
  px(c, WOOD.base, left, by - 4, w, 2);
  px(c, WOOD.hi, left, by - 4, w, 1);
  const post = i % 2 === 0 ? cx - half : cx + half - 3;
  px(c, '#2e2a36', post, by - 13, 3, 13);
  disc(c, GOLD.hi, post + 1.5, by - 14, 1.5);
}

// ═══════════════ 擂台 ═══════════════
const RING = ST.ring;
const RING_TOP_Y = RING.cy * T - RING.height;
const RING_SW = Math.round(RING.topRx * T * 2 + 8);
const RING_SH = Math.round(RING.topRy * T * 2 + RING.height + 10);
function ringSprite(): HTMLCanvasElement {
  return cached('st-ring', RING_SW, RING_SH, (c) => {
    const cx = RING_SW / 2;
    const rx = RING.topRx * T;
    const ry = RING.topRy * T;
    const top = 4 + ry;
    const bot = top + RING.height;
    // 側面：一塊塊石頭、上面一條金線、下面暗
    ell(c, cx, bot + 2, rx + 3, ry + 2, 'rgba(70,40,40,0.3)');
    c.fillStyle = '#a3917a';
    c.fillRect(cx - rx, top, rx * 2, bot - top);
    ell(c, cx, bot, rx, ry, '#a3917a');
    for (let i = 0; i <= 28; i += 1) {
      const a = (i / 28) * Math.PI;
      const x = Math.round(cx + Math.cos(a) * rx);
      px(c, 'rgba(70,52,40,0.4)', x, Math.round(top + Math.sin(a) * ry), 1, RING.height);
    }
    const shade = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
    shade.addColorStop(0, 'rgba(255,240,220,0.18)');
    shade.addColorStop(0.5, 'rgba(255,240,220,0)');
    shade.addColorStop(1, 'rgba(50,25,35,0.35)');
    c.fillStyle = shade;
    c.fillRect(cx - rx, top, rx * 2, bot - top + ry + 1);
    c.strokeStyle = GOLD.base;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(cx, top + 3, rx, ry, 0, 0, Math.PI);
    c.stroke();
    c.strokeStyle = 'rgba(50,30,30,0.45)';
    c.beginPath();
    c.ellipse(cx, bot - 1, rx, ry, 0, 0.05, Math.PI - 0.05);
    c.stroke();
    // 檯面：淺色石面（左上亮）、金環、深紅環、中間的紋章
    ell(c, cx, top, rx, ry, '#ece2cf');
    const g = c.createRadialGradient(cx - rx * 0.4, top - ry * 0.5, 2, cx, top, rx);
    g.addColorStop(0, 'rgba(255,252,240,0.55)');
    g.addColorStop(1, 'rgba(255,252,240,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(cx, top, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = STONE.mid;
    c.beginPath();
    c.ellipse(cx, top, rx - 0.5, ry - 0.5, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = GOLD.base;
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cx, top, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(163,52,59,0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, top, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1;
    // 兩邊的開始線
    px(c, 'rgba(163,52,59,0.6)', Math.round(cx - rx * 0.38), Math.round(top - 3), 1, 6);
    px(c, 'rgba(163,52,59,0.6)', Math.round(cx + rx * 0.38), Math.round(top - 3), 1, 6);
    facetStar(c, cx, top, 8, 4.5, 2, 0.5);
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.beginPath();
    c.ellipse(cx, top, rx - 1, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.6);
    c.stroke();
  });
}

// 擂台上的光效：一圈會呼吸的金光，打中的時候往外擴一圈
function fightPhase(s: number): { p: number; hit: number } {
  const p = (s % 3.6) / 3.6;
  const hit = p >= 0.36 && p < 0.44 ? (p - 0.36) / 0.08 : p >= 0.76 && p < 0.84 ? (p - 0.76) / 0.08 : -1;
  return { p, hit };
}
function drawRing(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = RING.cx * T;
  blit(c, ringSprite(), cx - RING_SW / 2, RING_TOP_Y - RING.topRy * T - 4 + RING_SH);
  const pulse = 0.5 + 0.5 * Math.sin(d.seconds * 2);
  c.strokeStyle = `rgba(255,220,130,${(0.25 + 0.35 * pulse).toFixed(2)})`;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, RING_TOP_Y, RING.topRx * T * 0.72, RING.topRy * T * 0.72, 0, 0, Math.PI * 2);
  c.stroke();
  const { hit } = fightPhase(d.seconds);
  if (hit >= 0) {
    c.strokeStyle = `rgba(255,240,190,${(0.8 * (1 - hit)).toFixed(2)})`;
    c.beginPath();
    c.ellipse(cx, RING_TOP_Y, 8 + hit * RING.topRx * T * 0.7, 3 + hit * RING.topRy * T * 0.7, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

// 擂台上比劃的兩個小人（白衣、紅衣）：用時間算的套路，打中的時候冒一顆金色的光
const FIGHTER_A: AvatarColors = { hair: '#2a2230', hairLight: '#4a3c52', shirt: '#f2ede2', shirtShade: '#cdc4b2' };
const FIGHTER_B: AvatarColors = { hair: '#e8d6a8', hairLight: '#fff1c8', shirt: '#b8403b', shirtShade: '#88302b' };
function drawFighters(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  const cx = RING.cx * T;
  const feet = RING_TOP_Y + 2;
  const { p, hit } = fightPhase(s);
  const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  let ax = -22;
  let bx = 22;
  let ay = 0;
  let by = 0;
  let moveA = false;
  let moveB = false;
  if (p < 0.22) {
    ay = -Math.abs(Math.sin(p * 40)) * 1.5;
    by = -Math.abs(Math.sin(p * 40 + 1)) * 1.5;
  } else if (p < 0.36) {
    ax = -22 + 15 * ease((p - 0.22) / 0.14);
    moveA = true;
  } else if (p < 0.46) {
    ax = -7;
    bx = 22 + 5 * Math.sin(((p - 0.36) / 0.1) * Math.PI);
  } else if (p < 0.6) {
    ax = -7 - 15 * ease((p - 0.46) / 0.14);
    moveA = true;
  } else if (p < 0.68) {
    ay = -Math.abs(Math.sin(p * 40)) * 1.5;
  } else if (p < 0.88) {
    const u = (p - 0.68) / 0.2;
    bx = 22 - 14 * Math.sin(u * Math.PI);
    by = -Math.sin(u * Math.PI) * 11;
    ax = -22 - (u > 0.4 && u < 0.8 ? 3 * Math.sin(((u - 0.4) / 0.4) * Math.PI) : 0);
    moveB = true;
  } else {
    by = -Math.abs(Math.sin(p * 40)) * 1.5;
  }
  const frame = (moving: boolean, ph: number) => (moving ? (Math.floor(s / 0.12 + ph) % 2 === 0 ? 'walkA' : 'walkB') : 'idle');
  ell(c, cx + ax, feet + 1, 6, 1.8, 'rgba(70,35,35,0.3)');
  ell(c, cx + bx, feet + 1, 6 - Math.abs(by) * 0.2, 1.8, 'rgba(70,35,35,0.3)');
  c.drawImage(getAvatarFrame(FIGHTER_A, 'right', frame(moveA, 0)), Math.round(cx + ax - 8), Math.round(feet - 20 + ay));
  c.drawImage(getAvatarFrame(FIGHTER_B, 'left', frame(moveB, 1)), Math.round(cx + bx - 8), Math.round(feet - 20 + by));
  if (hit >= 0) {
    const hx = Math.round(cx + (ax + bx) / 2);
    const hy = Math.round(feet - 12 + (by < -2 ? by * 0.5 : 0));
    const a = 1 - hit;
    const r = 3 + hit * 7;
    for (let i = 0; i < 8; i += 1) {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const len = i % 2 ? r * 0.6 : r;
      c.strokeStyle = `rgba(255,${i % 2 ? 210 : 245},${i % 2 ? 120 : 200},${a.toFixed(2)})`;
      c.beginPath();
      c.moveTo(hx + Math.cos(ang) * 2, hy + Math.sin(ang) * 2);
      c.lineTo(hx + Math.cos(ang) * len, hy + Math.sin(ang) * len);
      c.stroke();
    }
    disc(c, `rgba(255,255,240,${a.toFixed(2)})`, hx, hy, 2);
  }
}

// 擂台四角的火盆（銅碗、石座、會跳的火、往上的光柱、飛起來的火星）
const BRAZIERS: [number, number][] = [
  [RING.cx - 5.3, RING.cy - 1.7],
  [RING.cx + 5.3, RING.cy - 1.7],
  [RING.cx - 5.3, RING.cy + 1.75],
  [RING.cx + 5.3, RING.cy + 1.75],
];
function flame(c: CanvasRenderingContext2D, x: number, base: number, w: number, h: number, sway: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x - w / 2, base);
  c.quadraticCurveTo(x - w / 2, base - h * 0.55, x + sway, base - h);
  c.quadraticCurveTo(x + w / 2, base - h * 0.55, x + w / 2, base);
  c.closePath();
  c.fill();
}
function drawBrazier(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const s = d.seconds;
  // 光柱
  const pulse = 0.5 + 0.5 * Math.sin(s * 1.7 + k * 1.4);
  const bg = c.createLinearGradient(0, by - 24, 0, by - 120);
  bg.addColorStop(0, `rgba(255,200,120,${(0.22 + 0.14 * pulse).toFixed(2)})`);
  bg.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = bg;
  c.fillRect(cx - 5, by - 120, 10, 96);
  c.fillRect(cx - 2, by - 120, 4, 96);
  ell(c, cx + 2, by, 9, 3, 'rgba(60,30,30,0.32)');
  // 石座
  px(c, STONE.mid, cx - 6, by - 8, 12, 8);
  px(c, STONE.light, cx - 6, by - 8, 12, 2);
  px(c, STONE.dark, cx + 3, by - 6, 3, 6);
  px(c, GOLD.base, cx - 6, by - 4, 12, 1);
  // 銅柱、銅碗
  px(c, BRONZE.dark, cx - 2, by - 17, 4, 9);
  px(c, BRONZE.hi, cx - 2, by - 17, 1, 9);
  c.fillStyle = BRONZE.base;
  c.beginPath();
  c.moveTo(cx - 9, by - 23);
  c.quadraticCurveTo(cx - 8, by - 16, cx, by - 16);
  c.quadraticCurveTo(cx + 8, by - 16, cx + 9, by - 23);
  c.closePath();
  c.fill();
  px(c, BRONZE.hi, cx - 7, by - 21, 3, 2);
  px(c, BRONZE.dark, cx + 4, by - 21, 4, 3);
  ell(c, cx, by - 23, 9, 2.2, BRONZE.hi);
  ell(c, cx, by - 23, 7.5, 1.5, '#4a2a1a');
  // 火（三層，跟著時間跳）
  const f = s * 7 + k * 2.1;
  const h = 15 + Math.sin(f) * 3 + Math.sin(f * 1.7) * 2;
  flame(c, cx - 3, by - 23, 7, h * 0.7, Math.sin(f * 1.3) * 2, '#e2542c');
  flame(c, cx + 3, by - 23, 7, h * 0.75, Math.sin(f * 1.1 + 1) * 2, '#e2542c');
  flame(c, cx, by - 23, 12, h, Math.sin(f * 0.9) * 2.5, '#f2742f');
  flame(c, cx, by - 23, 8, h * 0.72, Math.sin(f * 1.2) * 2, '#ffad3a');
  flame(c, cx, by - 23, 4, h * 0.42, Math.sin(f * 1.5) * 1, '#fff1b0');
  for (let j = 0; j < 4; j += 1) {
    const t = (s * 0.7 + j / 4 + k * 0.13) % 1;
    const ex = cx + Math.sin(t * 9 + j * 2 + k) * 4;
    px(c, `rgba(255,${200 - Math.round(t * 80)},90,${(1 - t).toFixed(2)})`, Math.round(ex), Math.round(by - 30 - t * 34), 1, 1);
  }
}

// 西邊：銅鑼（每隔一陣子被敲一下，鑼面會亮、往外一圈圈的波）
const GONG = { x: 11.8, y: 21.6 };
function drawGong(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(GONG.x * T);
  const by = Math.round(GONG.y * T);
  const t = d.seconds % 12;
  const shake = t < 1.2 ? Math.sin(t * 40) * (1.2 - t) * 1.2 : 0;
  ell(c, cx + 3, by, 24, 4, 'rgba(60,35,45,0.28)');
  for (const x of [cx - 20, cx + 16]) {
    px(c, STONE.mid, x - 2, by - 4, 8, 4);
    px(c, STONE.light, x - 2, by - 4, 8, 1);
    px(c, RED.base, x, by - 44, 4, 40);
    px(c, RED.hi, x, by - 44, 1, 40);
    px(c, RED.dark, x + 3, by - 44, 1, 40);
  }
  // 橫樑（兩端翹起）
  px(c, RED.dark, cx - 24, by - 48, 48, 5);
  px(c, RED.base, cx - 24, by - 48, 48, 2);
  px(c, GOLD.base, cx - 24, by - 44, 48, 1);
  px(c, RED.dark, cx - 27, by - 51, 4, 4);
  px(c, RED.dark, cx + 23, by - 51, 4, 4);
  disc(c, GOLD.hi, cx - 25, by - 52, 1.5);
  disc(c, GOLD.hi, cx + 25, by - 52, 1.5);
  // 繩子、鑼
  const gx = cx + Math.round(shake);
  const gy = by - 25;
  px(c, '#d8c8a0', cx - 6, by - 43, 1, 8);
  px(c, '#d8c8a0', cx + 5, by - 43, 1, 8);
  disc(c, BRONZE.dark, gx, gy, 13);
  disc(c, BRONZE.base, gx, gy, 12);
  c.strokeStyle = BRONZE.dark;
  c.beginPath();
  c.arc(gx, gy, 8.5, 0, Math.PI * 2);
  c.stroke();
  disc(c, '#c99c52', gx - 1, gy - 1, 7);
  disc(c, BRONZE.hi, gx, gy, 3.5);
  disc(c, '#fff0c0', gx - 1, gy - 1, 1.5);
  c.strokeStyle = 'rgba(255,240,200,0.6)';
  c.beginPath();
  c.arc(gx, gy, 11, Math.PI * 1.1, Math.PI * 1.5);
  c.stroke();
  if (t < 1.6) {
    const u = t / 1.6;
    glow(c, gx, gy, 20, '255, 220, 140', 0.4 * (1 - u));
    for (let j = 0; j < 2; j += 1) {
      const rr = 14 + (u + j * 0.3) * 20;
      c.strokeStyle = `rgba(255,236,180,${(0.5 * (1 - u)).toFixed(2)})`;
      c.beginPath();
      c.arc(gx, gy, rr, -0.7, 0.7);
      c.stroke();
      c.beginPath();
      c.arc(gx, gy, rr, Math.PI - 0.7, Math.PI + 0.7);
      c.stroke();
    }
  }
  // 靠在柱子邊的鑼槌
  px(c, WOOD.base, cx + 22, by - 20, 2, 18);
  disc(c, RED.base, cx + 23, by - 21, 3);
}

// 木人樁（練習用）
const DUMMIES: [number, number][] = [
  [11.4, 28.9],
  [14.2, 28.9],
];
function drawDummy(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by, 8, 2.5, 'rgba(60,35,45,0.28)');
  px(c, STONE.mid, cx - 6, by - 4, 12, 4);
  px(c, STONE.light, cx - 6, by - 4, 12, 1);
  px(c, WOOD.dark, cx - 2, by - 30, 5, 26);
  px(c, WOOD.base, cx - 2, by - 30, 2, 26);
  px(c, '#d8b878', cx - 5, by - 26, 11, 12);
  px(c, '#ecd29a', cx - 5, by - 26, 3, 12);
  px(c, '#a8854c', cx + 4, by - 26, 2, 12);
  for (const yy of [by - 23, by - 18]) px(c, '#8a6a3a', cx - 5, yy, 11, 1);
  px(c, WOOD.dark, cx - 11, by - 24, 6, 2);
  px(c, WOOD.dark, cx + 6, by - 21, 6, 2);
  disc(c, '#d8b878', cx, by - 33, 4.5);
  px(c, '#ecd29a', cx - 3, by - 36, 2, 2);
  px(c, RED.base, cx - 4, by - 31, 9, 1);
}

// 木棍架
const RACK = { x: 13.6, y: 19.4 };
function drawRack(c: CanvasRenderingContext2D): void {
  const cx = Math.round(RACK.x * T);
  const by = Math.round(RACK.y * T);
  ell(c, cx + 2, by, 18, 3, 'rgba(60,35,45,0.25)');
  px(c, WOOD.dark, cx - 16, by - 26, 3, 26);
  px(c, WOOD.dark, cx + 13, by - 26, 3, 26);
  px(c, WOOD.base, cx - 17, by - 27, 34, 3);
  px(c, WOOD.hi, cx - 17, by - 27, 34, 1);
  px(c, WOOD.base, cx - 16, by - 8, 32, 2);
  const cols = ['#b07a46', '#8a5a34', '#c49060', '#9a6a42', '#7a4e2e'];
  cols.forEach((col, i) => {
    const x = cx - 11 + i * 5;
    px(c, col, x, by - 34 + (i % 2) * 2, 2, 30 - (i % 2) * 2);
    px(c, 'rgba(255,240,210,0.35)', x, by - 34 + (i % 2) * 2, 1, 30 - (i % 2) * 2);
    px(c, RED.base, x, by - 22, 2, 2);
  });
}

// 東邊：今日對戰表（木框、小屋頂、一排排紅白名牌、兩邊的燈籠）
const SCORE = { x: 43.6, y: 21.0 };
function scoreSprite(): HTMLCanvasElement {
  return cached('st-score', 92, 66, (c) => {
    const w = 92;
    const by = 66;
    const x0 = 6;
    const bw = 80;
    px(c, WOOD.deep, x0 + 6, by - 30, 4, 30);
    px(c, WOOD.deep, x0 + bw - 10, by - 30, 4, 30);
    px(c, WOOD.dark, x0, by - 54, bw, 32);
    px(c, WOOD.hi, x0, by - 54, bw, 1);
    px(c, '#2e3058', x0 + 3, by - 50, bw - 6, 25);
    // 小屋頂
    c.fillStyle = RED.dark;
    c.beginPath();
    c.moveTo(x0 - 5, by - 54);
    c.lineTo(x0 + 6, by - 62);
    c.lineTo(x0 + bw - 6, by - 62);
    c.lineTo(x0 + bw + 5, by - 54);
    c.closePath();
    c.fill();
    px(c, RED.base, x0 + 6, by - 62, bw - 12, 2);
    px(c, GOLD.base, x0 - 5, by - 55, bw + 10, 1);
    text(c, '今 日 對 戰', w / 2, by - 46, GOLD.hi, `900 6px ${SERIF_TC}`);
    for (let r = 0; r < 3; r += 1) {
      const yy = by - 40 + r * 6;
      px(c, RED.base, x0 + 10, yy, 22, 4);
      px(c, '#efe6d3', x0 + bw - 32, yy, 22, 4);
      for (let k = 0; k < 3; k += 1) {
        px(c, '#fbe3d0', x0 + 13 + k * 6, yy + 1, 4, 2);
        px(c, '#3a3150', x0 + bw - 29 + k * 6, yy + 1, 4, 2);
      }
      text(c, 'vs', w / 2, yy + 2, GOLD.base, `800 4px ${FONT_TC}`);
    }
  });
}
function drawScoreboard(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(SCORE.x * T);
  const by = Math.round(SCORE.y * T);
  ell(c, cx + 3, by, 30, 4, 'rgba(60,35,45,0.25)');
  blit(c, scoreSprite(), cx - 46, by);
  for (const [k, x] of [cx - 42, cx + 42].entries()) {
    const sw = Math.sin(d.seconds * 1.4 + k) * 1;
    px(c, '#3a2a20', x, by - 52, 1, 5);
    const lx = x + sw;
    ell(c, lx + 0.5, by - 42, 4, 5, RED.base);
    px(c, d.night ? '#ffd08a' : RED.hi, Math.round(lx - 2), by - 45, 2, 5);
    px(c, GOLD.base, Math.round(lx - 2), by - 47, 5, 1);
    px(c, GOLD.base, Math.round(lx - 2), by - 37, 5, 1);
  }
}

// 盆栽（靛藍釉的大陶盆、圓圓的灌木）
const POTS: [number, number][] = [
  [9.7, 18.7],
  [46.3, 18.7],
  [46.4, 29.0],
  [9.7, 23.2],
  [41.6, 28.9],
  [10.0, 34.9],
  [18.4, 35.0],
  [24.0, 34.9],
  [31.9, 34.9],
  [10.1, 42.7],
  [46.0, 42.7],
];
function drawPot(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by, 9, 2.5, 'rgba(60,35,45,0.28)');
  c.fillStyle = INDIGO.base;
  c.beginPath();
  c.moveTo(cx - 7, by - 12);
  c.quadraticCurveTo(cx - 8, by - 2, cx - 4, by);
  c.lineTo(cx + 4, by);
  c.quadraticCurveTo(cx + 8, by - 2, cx + 7, by - 12);
  c.closePath();
  c.fill();
  px(c, INDIGO.hi, cx - 6, by - 11, 2, 8);
  px(c, INDIGO.dark, cx + 3, by - 10, 3, 9);
  px(c, '#dfe2f2', cx - 5, by - 8, 10, 1);
  px(c, '#dfe2f2', cx - 2, by - 6, 1, 1);
  px(c, '#dfe2f2', cx + 2, by - 6, 1, 1);
  px(c, INDIGO.dark, cx - 8, by - 13, 16, 2);
  px(c, INDIGO.hi, cx - 8, by - 13, 16, 1);
  const tall = k % 3 === 1;
  const blobs: [number, number, number][] = tall
    ? [
        [-4, -20, 5],
        [4, -22, 5],
        [0, -28, 5.5],
        [0, -17, 6],
      ]
    : [
        [-5, -17, 5.5],
        [5, -17, 5.5],
        [0, -21, 6.5],
      ];
  for (const [dx, dy, r] of blobs) disc(c, '#2f5a3e', cx + dx, by + dy + 1.5, r);
  for (const [dx, dy, r] of blobs) disc(c, '#487a4e', cx + dx, by + dy, r - 0.5);
  for (const [dx, dy, r] of blobs) disc(c, '#6f9e5e', cx + dx - 1.5, by + dy - 1.5, r * 0.45);
}

// ═══════════════ 大廳 ═══════════════
// 大拱門的門框（石頭拱、金色拱心石）：人從底下走過去，頭會被拱擋住
function archFrameSprite(): HTMLCanvasElement {
  const w = Math.round((ST.arch.x1 - ST.arch.x0) * T) + 8;
  const h = Math.round((ST.wall2.y1 - ST.wall2.y0) * T) + 6;
  return cached('st-arch', w, h, (c) => {
    const ax0 = 4;
    const ax1 = w - 4;
    const ix0 = ax0 + 9;
    const ix1 = ax1 - 9;
    const icx = (ix0 + ix1) / 2;
    const bot = h;
    const spring = bot - 26;
    const irx = (ix1 - ix0) / 2;
    // 兩邊的柱子
    for (const [x, lit] of [
      [ax0, true],
      [ix1, false],
    ] as const) {
      px(c, STONE.light, x, spring - 2, 9, bot - spring + 2);
      px(c, lit ? STONE.hi : STONE.base, x, spring - 2, 2, bot - spring + 2);
      px(c, STONE.mid, x + 7, spring - 2, 2, bot - spring + 2);
      px(c, GOLD.base, x - 1, spring - 3, 11, 2);
      px(c, STONE.base, x - 1, bot - 6, 11, 6);
      px(c, STONE.hi, x - 1, bot - 6, 11, 1);
    }
    // 拱：一塊塊楔石
    c.fillStyle = STONE.light;
    c.beginPath();
    c.ellipse(icx, spring, irx + 9, 27, 0, Math.PI, 0);
    c.lineTo(ix1, spring);
    c.ellipse(icx, spring, irx, 18, 0, 0, Math.PI, true);
    c.closePath();
    c.fill();
    c.strokeStyle = STONE.mid;
    c.lineWidth = 1;
    for (let i = 1; i < 11; i += 1) {
      const a = Math.PI + (i / 11) * Math.PI;
      c.beginPath();
      c.moveTo(icx + Math.cos(a) * irx, spring + Math.sin(a) * 18);
      c.lineTo(icx + Math.cos(a) * (irx + 9), spring + Math.sin(a) * 27);
      c.stroke();
    }
    c.strokeStyle = STONE.hi;
    c.beginPath();
    c.ellipse(icx, spring, irx + 8.5, 26.5, 0, Math.PI * 1.02, Math.PI * 1.5);
    c.stroke();
    c.strokeStyle = 'rgba(60,35,45,0.4)';
    c.beginPath();
    c.ellipse(icx, spring, irx + 0.5, 18.5, 0, Math.PI, 0);
    c.stroke();
    // 金色拱心石（雲上的塔）
    px(c, GOLD.dark, icx - 6, spring - 28, 12, 12);
    px(c, GOLD.base, icx - 5, spring - 28, 10, 11);
    px(c, GOLD.hi, icx - 5, spring - 28, 10, 1);
    px(c, GOLD.dark, icx - 1, spring - 26, 2, 6);
    px(c, GOLD.dark, icx - 3, spring - 21, 6, 2);
  });
}
function drawArchFrame(c: CanvasRenderingContext2D): void {
  blit(c, archFrameSprite(), ST.arch.x0 * T - 4, ST.wall2.y1 * T + 0.5);
}

// 樓層告示板上的小燈：電梯廂現在在哪一層
function drawBoardLamp(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const { floor } = carState(d.seconds);
  const idx = FLOORS.findIndex((f) => f[2] === floor);
  if (idx < 0) return;
  const p = boardCell(idx);
  const x = Math.round(p.x + 2.5);
  const yy = Math.round(p.y);
  const on = 0.6 + 0.4 * Math.sin(d.seconds * 4);
  disc(c, `rgba(255,214,120,${on.toFixed(2)})`, x, yy, 1.4);
  glow(c, x, yy, 6, '255, 214, 120', 0.4 * on);
}

// 晚上塔壁的窗都亮起來
function drawLitWindows(c: CanvasRenderingContext2D, d: DrawCtx, band: 1 | 2): void {
  if (!d.night) return;
  if (band === 1) for (const x of WIN1) archWindow(c, x * T, Math.round(ST.wall1.y0 * T) + WIN1_Y, 7, 13, true);
  else for (const x of WIN2) archWindow(c, x * T, Math.round(ST.wall2.y0 * T) + WIN2_Y, 9, 20, true);
}

// 大廳西側的歷代挑戰者獎盃櫃
const TROPHY = { x: 15.6, y: 35.5 };
function drawTrophyCase(c: CanvasRenderingContext2D): void {
  const cx = Math.round(TROPHY.x * T);
  const by = Math.round(TROPHY.y * T);
  px(c, 'rgba(60,35,45,0.25)', cx - 28, by, 60, 3);
  px(c, WOOD.deep, cx - 29, by - 38, 58, 38);
  px(c, WOOD.base, cx - 29, by - 40, 58, 3);
  px(c, GOLD.base, cx - 29, by - 37, 58, 1);
  px(c, '#33283a', cx - 26, by - 34, 52, 14);
  px(c, '#33283a', cx - 26, by - 18, 52, 14);
  for (let row = 0; row < 2; row += 1) {
    for (let k = 0; k < 5; k += 1) {
      const x = cx - 21 + k * 10;
      const y = by - 21 + row * 16;
      const tone = (k + row) % 3 === 0 ? { hi: '#ffffff', base: '#c9d3e2', dark: '#8492ac' } : GOLD;
      px(c, tone.dark, x - 2, y - 1, 5, 2);
      px(c, tone.base, x, y - 4, 1, 3);
      px(c, tone.base, x - 3, y - 10, 7, 5);
      px(c, tone.base, x - 2, y - 5, 5, 1);
      px(c, tone.hi, x - 2, y - 10, 1, 4);
      px(c, tone.dark, x - 4, y - 9, 1, 3);
      px(c, tone.dark, x + 4, y - 9, 1, 3);
    }
  }
  px(c, 'rgba(255,255,255,0.14)', cx - 24, by - 34, 9, 30);
  px(c, WOOD.dark, cx - 26, by - 3, 52, 3);
}
// 擂台往頂樓的樓梯口：守門人（過關後退到旁邊行禮）
const KEEPER = lookColors(2, 1, { body: 0 });
function drawKeeper(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const done = d.passed?.includes('arena') ?? false;
  const x = Math.round((done ? 31.2 : 28) * T);
  const by = Math.round(18.1 * T);
  ell(c, x, by, 8, 2.5, 'rgba(60,35,45,0.35)');
  c.drawImage(getAvatarFrame(KEEPER, 'down', 'idle'), x - 8, by - 20 + (done ? 1 : 0));
  // 長槍
  const sx = x + (done ? 9 : 8);
  px(c, WOOD.dark, sx, by - 30, 2, 30);
  px(c, '#dfe6f0', sx - 1, by - 36, 4, 6);
  px(c, '#ffffff', sx, by - 38, 1, 6);
  px(c, RED.base, sx - 1, by - 30, 4, 3);
  if (!done) {
    // 橫在樓梯口的紅繩
    for (const px0 of [ST.stairs1.x0 * T, ST.stairs1.x1 * T - 3]) {
      px(c, BRONZE.base, px0, by - 16, 3, 16);
      px(c, BRONZE.hi, px0, by - 16, 1, 16);
      disc(c, GOLD.hi, px0 + 1.5, by - 17, 2);
    }
    c.strokeStyle = RED.base;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(ST.stairs1.x0 * T + 2, by - 13);
    c.quadraticCurveTo(28 * T, by - 4, ST.stairs1.x1 * T - 2, by - 13);
    c.stroke();
  }
}
// 大廳的大拱門：鐵柵門放下來（上樓一律搭電梯）
function drawPortcullis(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(ST.arch.x0 * T) + 10;
  const x1 = Math.round(ST.arch.x1 * T) - 10;
  const by = Math.round(ST.wall2.y1 * T);
  for (let x = x0; x <= x1; x += 6) {
    px(c, BRONZE.dark, x, by - 38, 2, 38);
    px(c, BRONZE.hi, x, by - 38, 1, 38);
  }
  for (const y of [by - 30, by - 18, by - 6]) {
    px(c, BRONZE.dark, x0, y, x1 - x0 + 2, 2);
    px(c, BRONZE.base, x0, y, x1 - x0 + 2, 1);
  }
}

// 觀眾席上的座位：金邊的紅坐墊（比一般的坐墊亮）
function drawStandSeat(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, GOLD.dark, cx - 6, by - 4, 12, 5);
  px(c, RED.base, cx - 5, by - 4, 10, 4);
  px(c, RED.hi, cx - 5, by - 4, 10, 1);
}

// 報名櫃台：大理石檯面、木頭前板、後面兩位櫃台人員、桌上的鈴、文件、印章、油燈
const CLERK: AvatarColors = { hair: '#2f2a3a', hairLight: '#4d4660', shirt: '#36427c', shirtShade: '#27305e' };
const CLERK2: AvatarColors = { hair: '#6a4030', hairLight: '#8d5a42', shirt: '#36427c', shirtShade: '#27305e', body: 1 };
function drawCounter(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(ST.counter.x0 * T);
  const x1 = Math.round(ST.counter.x1 * T);
  const by = Math.round(ST.counter.line * T);
  const w = x1 - x0;
  const s = d.seconds;
  // 人員
  const look = Math.floor(s / 3) % 3;
  c.drawImage(getAvatarFrame(CLERK, look === 1 ? 'left' : 'down', 'idle'), x0 + 30 - 8, by - 14 - 20 + 6);
  c.drawImage(getAvatarFrame(CLERK2, look === 2 ? 'right' : 'down', 'idle'), x1 - 30 - 8, by - 14 - 20 + 6);
  px(c, 'rgba(60,35,45,0.3)', x0, by, w + 3, 3);
  // 前板
  px(c, WOOD.dark, x0, by - 14, w, 14);
  for (let x = x0 + 4; x < x1 - 4; x += 23) {
    px(c, WOOD.base, x, by - 11, 19, 8);
    px(c, WOOD.hi, x, by - 11, 19, 1);
    px(c, WOOD.deep, x, by - 4, 19, 1);
  }
  px(c, GOLD.base, x0, by - 14, w, 1);
  px(c, WOOD.deep, x0, by - 2, w, 2);
  // 檯面
  px(c, '#f0e7d6', x0 - 2, by - 17, w + 4, 3);
  px(c, '#ffffff', x0 - 2, by - 17, w + 4, 1);
  px(c, 'rgba(60,35,45,0.35)', x0 - 2, by - 14, w + 4, 1);
  // 桌上的東西
  px(c, '#f7f0e0', x0 + 8, by - 20, 10, 3);
  px(c, '#e4d8bf', x0 + 9, by - 21, 10, 1);
  const bell = x0 + 50;
  ell(c, bell, by - 19, 4, 3, GOLD.base);
  px(c, GOLD.hi, bell - 2, by - 21, 2, 1);
  px(c, GOLD.dark, bell - 0.5, by - 23, 1, 2);
  if (s % 9 < 0.8) {
    const u = (s % 9) / 0.8;
    c.strokeStyle = `rgba(255,240,180,${(1 - u).toFixed(2)})`;
    c.beginPath();
    c.arc(bell, by - 21, 4 + u * 6, -2.6, -0.5);
    c.stroke();
  }
  px(c, '#efe6d3', x1 - 58, by - 20, 14, 3);
  px(c, '#d8ccb2', x1 - 51, by - 20, 1, 3);
  px(c, RED.base, x1 - 40, by - 22, 3, 5);
  px(c, WOOD.deep, x1 - 40, by - 23, 3, 1);
  // 油燈（綠色燈罩）
  px(c, BRONZE.dark, x1 - 16, by - 23, 2, 6);
  ell(c, x1 - 15, by - 25, 5, 2.5, TEAL.base);
  px(c, TEAL.hi, x1 - 19, by - 26, 3, 1);
  if (d.night) glow(c, x1 - 15, by - 22, 14, '255, 220, 150', 0.5);
}

// 排隊的挑戰者（背對畫面看著櫃台，偶爾轉頭）＋紅絨繩欄杆
const QUEUE: [number, number][] = [
  [42.5, 37.6],
  [42.6, 38.8],
  [42.4, 40.0],
];
const QUEUE_LOOKS = [lookColors(3, 2, { body: 0 }), lookColors(1, 5, { body: 1 }), lookColors(4, 0, { body: 0 })];
function drawQueuer(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const [x, y] = QUEUE[i] ?? [42.5, 38];
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const s = d.seconds;
  const ph = Math.floor(s / 2.5 + i * 1.7) % 5;
  const facing = ph === 3 ? (i % 2 ? 'left' : 'right') : 'up';
  const bob = Math.sin(s * 2 + i) > 0.92 ? -1 : 0;
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by + 3, 10, 2);
  c.drawImage(getAvatarFrame(QUEUE_LOOKS[i] ?? QUEUE_LOOKS[0]!, facing, 'idle'), cx - 8, by + 5 - 20 + bob);
}
const POSTS_Y = [36.9, 38.3, 39.7, 40.9];
function drawStanchions(c: CanvasRenderingContext2D): void {
  for (const x of [ST.queue.x0, ST.queue.x1]) {
    const cx = Math.round(x * T);
    for (let i = 0; i < POSTS_Y.length - 1; i += 1) {
      const a = Math.round((POSTS_Y[i] ?? 37) * T) - 9;
      const b = Math.round((POSTS_Y[i + 1] ?? 38) * T) - 9;
      px(c, RED.dark, cx, a, 2, b - a);
      px(c, RED.base, cx, a, 1, b - a);
    }
    for (const y of POSTS_Y) {
      const by = Math.round(y * T);
      ell(c, cx + 1, by, 3.5, 1.5, BRONZE.dark);
      px(c, BRONZE.base, cx, by - 11, 2, 11);
      px(c, BRONZE.hi, cx, by - 11, 1, 11);
      disc(c, GOLD.hi, cx + 1, by - 12, 1.6);
    }
  }
}

// 三個小吃攤：木頭攤子、條紋布棚（波浪下襬）、掛在攤前的名字布、檯面上的吃的、後面的老闆
type StallKey = keyof typeof ST.stalls;
const STALL_W = 60;
const STALL_H = 60;
const STALL_STYLE: Record<StallKey, { awn: { hi: string; base: string; dark: string }; cloth: string; name: string; keeper: AvatarColors }> = {
  bento: { awn: RED, cloth: '#f6ecd6', name: '冠軍便當', keeper: { hair: '#2f2a3a', hairLight: '#4d4660', shirt: '#f2ede2', shirtShade: '#cdc4b2' } },
  onigiri: { awn: INDIGO, cloth: '#f2efe6', name: '能量飯糰', keeper: { hair: '#5a3a2a', hairLight: '#7d5440', shirt: '#d9a440', shirtShade: '#b0812a', body: 1 } },
  soda: { awn: TEAL, cloth: '#eef7f4', name: '雲頂汽水', keeper: { hair: '#e8d6a8', hairLight: '#fff1c8', shirt: '#5a86c8', shirtShade: '#3f69a6' } },
};
function stallBack(k: StallKey): HTMLCanvasElement {
  return cached(`st-stall-b-${k}`, STALL_W, STALL_H, (c) => {
    const w = STALL_W;
    const h = STALL_H;
    px(c, WOOD.dark, 5, 16, 3, h - 16);
    px(c, WOOD.dark, w - 8, 16, 3, h - 16);
    px(c, '#5b3d28', 8, 20, w - 16, h - 36);
    for (let x = 10; x < w - 8; x += 6) px(c, '#4c3220', x, 20, 1, h - 36);
    px(c, WOOD.base, 8, 31, w - 16, 2);
    px(c, WOOD.hi, 8, 31, w - 16, 1);
    // 架上的貨
    for (let i = 0; i < 6; i += 1) {
      const x = 11 + i * 7;
      if (k === 'bento') {
        px(c, '#2a2020', x, 26, 6, 5);
        px(c, RED.base, x, 26, 6, 2);
      } else if (k === 'onigiri') {
        px(c, '#f7f4ec', x + 1, 27, 4, 4);
        px(c, '#f7f4ec', x + 2, 25, 2, 2);
        px(c, '#1e2a22', x + 1, 29, 4, 2);
      } else {
        px(c, i % 2 ? '#9fe0e6' : '#cfeff2', x + 1, 24, 3, 7);
        px(c, '#f4f4f4', x + 1, 23, 3, 1);
      }
    }
  });
}
function stallFront(k: StallKey): HTMLCanvasElement {
  return cached(`st-stall-f-${k}`, STALL_W, STALL_H, (c) => {
    const st = STALL_STYLE[k];
    const w = STALL_W;
    const h = STALL_H;
    // 檯子
    px(c, WOOD.dark, 3, h - 16, w - 6, 16);
    for (let x = 5; x < w - 5; x += 5) px(c, WOOD.base, x, h - 15, 4, 14);
    px(c, WOOD.hi, 1, h - 19, w - 2, 3);
    px(c, '#f3d9a8', 1, h - 19, w - 2, 1);
    px(c, 'rgba(40,25,20,0.4)', 3, h - 16, w - 6, 1);
    // 掛在前面的名字布
    px(c, st.cloth, w / 2 - 15, h - 15, 30, 11);
    px(c, st.awn.base, w / 2 - 15, h - 15, 30, 2);
    px(c, 'rgba(0,0,0,0.12)', w / 2 + 13, h - 13, 2, 9);
    text(c, st.name, w / 2, h - 8.5, st.awn.dark, `900 6px ${FONT_TC}`);
    // 檯面上的吃的
    if (k === 'bento') {
      for (const x of [9, 19, 39, 49]) {
        px(c, '#2a2020', x - 4, h - 23, 9, 4);
        px(c, RED.base, x - 4, h - 23, 9, 1);
        px(c, '#f6efe0', x - 3, h - 22, 3, 2);
        px(c, '#e0a040', x, h - 22, 2, 2);
        px(c, '#6fae5a', x + 2, h - 22, 2, 2);
      }
    } else if (k === 'onigiri') {
      for (const x of [9, 17, 43, 51]) {
        c.fillStyle = '#fbf8f0';
        c.beginPath();
        c.moveTo(x - 4, h - 19);
        c.lineTo(x, h - 26);
        c.lineTo(x + 4, h - 19);
        c.closePath();
        c.fill();
        px(c, '#1e2a22', x - 2, h - 22, 5, 3);
      }
    } else {
      for (const x of [9, 15, 45, 51]) {
        px(c, 'rgba(170,230,235,0.9)', x - 2, h - 28, 4, 9);
        px(c, '#ffffff', x - 2, h - 28, 1, 9);
        px(c, '#e4f4f6', x - 1, h - 30, 2, 2);
        px(c, st.awn.base, x - 2, h - 24, 4, 2);
      }
    }
    // 柱子
    px(c, WOOD.dark, 3, 14, 3, h - 30);
    px(c, WOOD.dark, w - 6, 14, 3, h - 30);
    px(c, WOOD.hi, 3, 14, 1, h - 30);
    // 布棚（條紋、梯形）＋波浪下襬
    for (let y = 4; y < 16; y += 1) {
      const inset = Math.round((16 - y) * 0.35);
      for (let x = inset; x < w - inset; x += 1) {
        const stripe = Math.floor((x - w / 2 + 100) / 6) % 2 === 0;
        c.fillStyle = stripe ? st.awn.base : '#f6efe2';
        c.fillRect(x, y, 1, 1);
      }
    }
    px(c, st.awn.hi, 4, 4, w - 8, 1);
    for (let x = 0; x < w; x += 6) {
      const stripe = Math.floor((x - w / 2 + 100) / 6) % 2 === 0;
      c.fillStyle = stripe ? st.awn.base : '#f6efe2';
      c.beginPath();
      c.arc(x + 3, 16, 3, 0, Math.PI);
      c.fill();
    }
    px(c, 'rgba(0,0,0,0.15)', 0, 16, w, 1);
    px(c, st.awn.dark, 2, 2, w - 4, 2);
    disc(c, GOLD.hi, 3, 3, 1.5);
    disc(c, GOLD.hi, w - 3, 3, 1.5);
  });
}
function drawStall(c: CanvasRenderingContext2D, k: StallKey, d: DrawCtx): void {
  const cx = Math.round(ST.stalls[k] * T);
  const by = Math.round(ST.stallLine * T);
  const x0 = cx - STALL_W / 2;
  const s = d.seconds;
  px(c, 'rgba(60,35,45,0.28)', x0 + 2, by, STALL_W - 2, 3);
  blit(c, stallBack(k), x0, by);
  c.drawImage(getAvatarFrame(STALL_STYLE[k].keeper, 'down', 'idle'), cx - 8, by - 19 - 20 + 6);
  blit(c, stallFront(k), x0, by);
  // 掛在棚邊的燈籠
  const lx = x0 + STALL_W - 9 + Math.sin(s * 1.5 + cx) * 0.8;
  px(c, '#3a2a20', Math.round(lx), by - 44, 1, 3);
  ell(c, lx + 0.5, by - 37, 3.5, 4.5, d.night ? '#ffcf7a' : '#f2e2c0');
  px(c, RED.base, Math.round(lx - 2), by - 42, 5, 1);
  px(c, RED.base, Math.round(lx - 2), by - 33, 5, 1);
  if (k === 'soda') {
    for (let j = 0; j < 6; j += 1) {
      const t = (s * 0.8 + j / 6) % 1;
      const bx = x0 + [9, 15, 45, 51][j % 4]! + Math.sin(s * 3 + j) * 0.6;
      px(c, `rgba(255,255,255,${(0.9 * (1 - t)).toFixed(2)})`, Math.round(bx - 1), Math.round(by - 21 - t * 7), 1, 1);
    }
  } else {
    for (let j = 0; j < 3; j += 1) {
      const t = (s * 0.5 + j / 3) % 1;
      px(c, `rgba(255,255,255,${(0.55 * (1 - t)).toFixed(2)})`, Math.round(cx - 12 + j * 12 + Math.sin(s * 2 + j) * 2), Math.round(by - 24 - t * 12), 3, 2);
    }
  }
}

// 站立的銅燈（南邊入口兩邊）
const LAMPS: [number, number][] = [
  [24.8, 42.7],
  [31.2, 42.7],
  [9.8, 29.0],
  [46.6, 24.4],
  [16.6, 20.4],
];
function drawLamp(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 1, by, 5, 2, 'rgba(60,35,45,0.3)');
  px(c, BRONZE.dark, cx - 3, by - 3, 7, 3);
  px(c, BRONZE.dark, cx, by - 30, 2, 27);
  px(c, BRONZE.hi, cx, by - 30, 1, 27);
  px(c, BRONZE.base, cx - 4, by - 31, 10, 2);
  px(c, d.night ? '#ffe2a0' : '#f4e6c8', cx - 3, by - 40, 8, 9);
  px(c, d.night ? '#fff3cc' : '#fffaf0', cx - 3, by - 40, 2, 9);
  px(c, BRONZE.dark, cx - 4, by - 42, 10, 2);
  px(c, BRONZE.base, cx - 2, by - 44, 6, 2);
  disc(c, GOLD.hi, cx + 1, by - 45, 1.2);
}

// 南緣的石欄杆（中間是入口）
function drawSouthBalustrade(c: CanvasRenderingContext2D): void {
  const by = Math.round((ST.lobby.y1 + 0.15) * T);
  const seg = (a: number, b: number) => {
    px(c, 'rgba(60,35,45,0.25)', a, by, b - a, 2);
    for (let x = a + 2; x < b - 2; x += 5) {
      px(c, STONE.base, x, by - 9, 3, 8);
      px(c, STONE.hi, x, by - 9, 1, 8);
      px(c, STONE.mid, x + 1, by - 6, 2, 2);
    }
    px(c, STONE.dark, a, by - 2, b - a, 2);
    px(c, STONE.light, a, by - 13, b - a, 4);
    px(c, STONE.hi, a, by - 13, b - a, 1);
    px(c, STONE.mid, a, by - 10, b - a, 1);
    for (let x = a; x <= b - 6; x += 48) post(x);
    post(b - 6);
  };
  const post = (x: number) => {
    px(c, STONE.light, x, by - 16, 6, 16);
    px(c, STONE.hi, x, by - 16, 6, 1);
    px(c, STONE.mid, x + 5, by - 15, 1, 15);
    disc(c, GOLD.base, x + 3, by - 18, 2);
  };
  seg(TX0 - 2, Math.round(ST.stairs1.x0 * T) - 4);
  seg(Math.round(ST.stairs1.x1 * T) + 4, TX1 + 2);
}

// ═══════════════ 登塔電梯 ═══════════════
// 一趟 30 秒：一樓停 6 秒 → 上擂台層停 4 秒 → 上頂樓停 5 秒 → 直接下一樓
const LIFT_CYCLE = 30;
function carState(s: number): { y: number; dir: -1 | 0 | 1; floor: 'roof' | 'arena' | 'lobby' | '' } {
  const t = s % LIFT_CYCLE;
  const { roof, arena, lobby } = ST.stops;
  const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  if (t < 6) return { y: lobby, dir: 0, floor: 'lobby' };
  if (t < 11) return { y: lobby + (arena - lobby) * ease((t - 6) / 5), dir: -1, floor: '' };
  if (t < 15) return { y: arena, dir: 0, floor: 'arena' };
  if (t < 20) return { y: arena + (roof - arena) * ease((t - 15) / 5), dir: -1, floor: '' };
  if (t < 25) return { y: roof, dir: 0, floor: 'roof' };
  return { y: roof + (lobby - roof) * ease((t - 25) / 5), dir: 1, floor: '' };
}
const SH = ST.shaft;
const SH_X = Math.round(SH.x0 * T);
const SH_W = Math.round((SH.x1 - SH.x0) * T);
const SH_TOP = Math.round(SH.top * T);
const SH_BASE = Math.round(SH.base * T);
const SH_H = SH_BASE - SH_TOP + 16;
const HOUSE_H = 34;
function shaftBack(): HTMLCanvasElement {
  return cached('st-shaft-b', SH_W, SH_H, (c) => {
    const w = SH_W;
    const body = SH_BASE - SH_TOP;
    // 機房：石頭小屋＋金色圓頂
    px(c, STONE.base, 2, 14, w - 4, HOUSE_H - 14);
    px(c, STONE.light, 2, 14, 4, HOUSE_H - 14);
    px(c, STONE.mid, w - 7, 14, 5, HOUSE_H - 14);
    px(c, '#3a3150', w / 2 - 5, 18, 10, 11);
    c.fillStyle = '#3a3150';
    c.beginPath();
    c.arc(w / 2, 18, 5, Math.PI, 0);
    c.fill();
    px(c, STONE.hi, 0, 12, w, 3);
    px(c, GOLD.base, 0, 15, w, 1);
    c.fillStyle = GOLD.base;
    c.beginPath();
    c.ellipse(w / 2, 12, w / 2 - 6, 10, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = GOLD.dark;
    c.beginPath();
    c.ellipse(w / 2, 12, w / 2 - 6, 10, 0, Math.PI * 1.5, 0);
    c.lineTo(w / 2, 12);
    c.fill();
    px(c, GOLD.hi, w / 2 - 14, 6, 4, 1);
    px(c, GOLD.dark, w / 2 - 1, 0, 2, 3);
    px(c, STONE.dark, 2, HOUSE_H - 2, w - 4, 2);
    // 井道的後玻璃、導軌、交叉撐
    px(c, 'rgba(160,190,232,0.34)', 4, HOUSE_H, w - 8, body - HOUSE_H);
    for (let x = 10; x < w - 8; x += 13) px(c, 'rgba(255,255,255,0.08)', x, HOUSE_H, 2, body - HOUSE_H);
    c.strokeStyle = 'rgba(140,100,50,0.28)';
    c.lineWidth = 1;
    for (let y = HOUSE_H; y < body - 40; y += 44) {
      c.beginPath();
      c.moveTo(4, y);
      c.lineTo(w - 4, y + 44);
      c.moveTo(w - 4, y);
      c.lineTo(4, y + 44);
      c.stroke();
    }
    for (const x of [9, w - 11]) {
      px(c, BRONZE.dark, x, HOUSE_H, 2, body - HOUSE_H);
      px(c, BRONZE.hi, x, HOUSE_H, 1, body - HOUSE_H);
    }
    // 底下的石托架（固定在塔壁上）
    px(c, STONE.base, 0, body, w, 6);
    px(c, STONE.hi, 0, body, w, 1);
    px(c, STONE.mid, 6, body + 6, w - 12, 5);
    px(c, STONE.dark, 14, body + 11, w - 28, 4);
    px(c, GOLD.base, 0, body + 3, w, 1);
  });
}
function shaftFront(): HTMLCanvasElement {
  return cached('st-shaft-f', SH_W, SH_H, (c) => {
    const w = SH_W;
    const body = SH_BASE - SH_TOP;
    px(c, BRONZE.base, 0, HOUSE_H, 4, body - HOUSE_H);
    px(c, BRONZE.hi, 0, HOUSE_H, 1, body - HOUSE_H);
    px(c, BRONZE.base, w - 4, HOUSE_H, 4, body - HOUSE_H);
    px(c, BRONZE.dark, w - 1, HOUSE_H, 1, body - HOUSE_H);
    for (let y = HOUSE_H; y < body; y += 44) {
      px(c, BRONZE.base, 0, y, w, 3);
      px(c, BRONZE.hi, 0, y, w, 1);
      px(c, BRONZE.dark, 0, y + 3, w, 1);
    }
    // 前玻璃的反光（斜斜幾條）
    for (let y = HOUSE_H + 20; y < body - 30; y += 90) {
      for (let k = 0; k < 14; k += 1) px(c, 'rgba(255,255,255,0.18)', 8 + k * 2, y + 22 - k * 2, 2, 2);
      for (let k = 0; k < 8; k += 1) px(c, 'rgba(255,255,255,0.12)', 24 + k * 2, y + 30 - k * 2, 1, 2);
    }
    // 每一層的銅地板
    for (const s of [ST.stops.roof, ST.stops.arena, ST.stops.lobby]) {
      const y = Math.round(s * T) - SH_TOP;
      px(c, BRONZE.dark, 0, y, w, 4);
      px(c, BRONZE.hi, 0, y, w, 1);
    }
    px(c, BRONZE.dark, 0, body - 3, w, 3);
  });
}
function drawElevator(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  const { y, dir } = carState(s);
  blit(c, shaftBack(), SH_X, SH_TOP + SH_H);
  // 配重（跟電梯反方向）
  const top = SH_TOP + HOUSE_H;
  const cwY = top + (SH_BASE - 20 - Math.round(y * T) + top) * 0.5;
  px(c, '#3a3030', SH_X + 5, top, 1, Math.max(0, cwY - top));
  px(c, STONE.dark, SH_X + 3, Math.round(cwY), 5, 14);
  px(c, STONE.mid, SH_X + 3, Math.round(cwY), 5, 1);
  // 電梯廂
  const cw = 32;
  const ch = 34;
  const x = SH_X + Math.round((SH_W - cw) / 2);
  const by = Math.round(y * T);
  const ty = by - ch;
  px(c, '#3a3030', x + cw / 2, top, 1, ty - top - 3);
  px(c, '#3a3030', x + cw / 2 - 5, top, 1, ty - top - 3);
  c.fillStyle = GOLD.base;
  c.beginPath();
  c.ellipse(x + cw / 2, ty, cw / 2, 5, 0, Math.PI, 0);
  c.fill();
  px(c, GOLD.hi, x + 5, ty - 3, 6, 1);
  px(c, '#efe4cf', x, ty, cw, ch);
  px(c, '#fff8ea', x, ty, 2, ch);
  px(c, STONE.mid, x + cw - 2, ty, 2, ch);
  px(c, GOLD.base, x, ty, cw, 2);
  // 大窗（裡面暖暖的燈）
  px(c, d.night ? '#ffd890' : '#5b4c66', x + 3, ty + 4, cw - 6, 18);
  if (!d.night) {
    px(c, '#ffe4b0', x + 4, ty + 5, cw - 8, 3);
    px(c, 'rgba(255,255,255,0.35)', x + 5, ty + 9, 2, 11);
  }
  px(c, GOLD.dark, x + cw / 2, ty + 4, 1, 18);
  px(c, GOLD.dark, x + 3, ty + 12, cw - 6, 1);
  px(c, WOOD.base, x, ty + 24, cw, 10);
  px(c, WOOD.hi, x, ty + 24, cw, 1);
  px(c, GOLD.base, x + 4, ty + 27, cw - 8, 4);
  px(c, WOOD.dark, x + 5, ty + 28, cw - 10, 2);
  px(c, BRONZE.dark, x + 2, by, cw - 4, 2);
  // 機房的齒輪（電梯在動的時候轉）
  const gx = SH_X + SH_W / 2;
  const gy = SH_TOP + 23;
  const rot = dir === 0 ? 0 : s * 3 * -dir;
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (i / 6) * Math.PI * 2;
    px(c, GOLD.base, Math.round(gx + Math.cos(a) * 4) - 1, Math.round(gy + Math.sin(a) * 4) - 1, 2, 2);
  }
  disc(c, GOLD.hi, gx, gy, 2);
  blit(c, shaftFront(), SH_X, SH_TOP + SH_H);
}

// 一樓電梯口的銅門框＋往東伸出來的小招牌（上面的箭頭亮在電梯要去的方向）
const GATE = { x: 8.5, y0: ST.stops.lobby - 1.9, y1: ST.stops.lobby };
function drawGate(c: CanvasRenderingContext2D): void {
  const x = Math.round(GATE.x * T);
  // 門口兩邊的銅柱（金色柱頭）
  for (const y of [Math.round(GATE.y0 * T), Math.round(GATE.y1 * T)]) {
    ell(c, x + 2, y, 4, 1.5, 'rgba(60,35,45,0.3)');
    px(c, BRONZE.base, x, y - 22, 3, 22);
    px(c, BRONZE.hi, x, y - 22, 1, 22);
    disc(c, GOLD.hi, x + 1.5, y - 23, 2);
  }
}

// ═══════════════ 座位 ═══════════════
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = SKYTOWER_SEATS[i];
  if (!s) return;
  if (i < 4) {
    if (i % 2 === 0) roofBenchSeat(c, ROOF_BENCHES[i / 2] ?? 18);
  } else if (i < 8) drawStandSeat(c, s.x, s.y);
  else drawTrialSeat(c, s.x, s.y);
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number): void {
  if (i < 4) roofBenchBack(c, i);
}

// ═══════════════ 組起來 ═══════════════
const props: CityProp[] = [
  { y: -3, draw: (c, d) => drawSky(c, d) },
  { y: -2.95, draw: (c, d) => drawBirds(c, d) },
  { y: -2.9, draw: (c) => blit(c, horizonSprite(), 0, HZ + 10) },
  { y: -1.5, draw: (c, d) => drawSideClouds(c, d, false) },
  { y: ST.horizon + 1, draw: (c) => drawParapet(c) },
  ...FLAGS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawFlag(c, x, y, d, k) })),
  { y: ST.scope.y, draw: (c) => drawScope(c) },
  { y: ST.compass.y + 0.12, draw: (c) => drawStele(c) },
  ...PINES.map(([x, y, f]): CityProp => ({ y, draw: (c, d) => drawPine(c, x, y, f, d) })),
  ...ROOF_LANTERNS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawStoneLantern(c, x, y, d) })),
  ...PLANTERS.map(([x, y], k): CityProp => ({ y, draw: (c) => drawPlanter(c, x, y, k) })),
  { y: ST.wall1.y1 - 0.05, draw: (c, d) => drawLitWindows(c, d, 1) },
  ...BANNERS1.map((x, k): CityProp => ({ y: ST.wall1.y1 - 0.04, draw: (c, d) => drawBanner(c, x, Math.round(ST.wall1.y0 * T) + 9, 22, d, k) })),
  { y: RING.cy + RING.topRy, draw: (c, d) => drawRing(c, d) },
  { y: RING.cy + RING.topRy + 0.01, draw: (c, d) => drawFighters(c, d) },
  ...BRAZIERS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawBrazier(c, x, y, d, k) })),
  { y: GONG.y, draw: (c, d) => drawGong(c, d) },
  ...DUMMIES.map(([x, y]): CityProp => ({ y, draw: (c) => drawDummy(c, x, y) })),
  { y: RACK.y, draw: (c) => drawRack(c) },
  { y: SCORE.y, draw: (c, d) => drawScoreboard(c, d) },
  ...POTS.map(([x, y], k): CityProp => ({ y, draw: (c) => drawPot(c, x, y, k) })),
  { y: ST.wall2.y1 - 0.05, draw: (c, d) => drawLitWindows(c, d, 2) },
  { y: ST.wall2.y1 - 0.04, draw: (c, d) => drawBoardLamp(c, d) },
  ...SCONCES.map((x, k): CityProp => ({ y: ST.wall2.y1 - 0.03, draw: (c, d) => drawSconce(c, x, d, k) })),
  { y: ST.wall2.y1, draw: (c) => drawArchFrame(c) },
  { y: ST.counter.line, draw: (c, d) => drawCounter(c, d) },
  ...QUEUE.map(([, y], i): CityProp => ({ y, draw: (c, d) => drawQueuer(c, i, d) })),
  { y: 40.95, draw: (c) => drawStanchions(c) },
  ...(Object.keys(ST.stalls) as StallKey[]).map((k): CityProp => ({ y: ST.stallLine, draw: (c, d) => drawStall(c, k, d) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d) })),
  { y: GATE.y1, draw: (c) => drawGate(c) },
  { y: SH.base, draw: (c, d) => drawElevator(c, d) },
  { y: ST.lobby.y1 + 0.15, draw: (c) => drawSouthBalustrade(c) },
  { y: ST.baseH + 1, draw: (c, d) => drawSideClouds(c, d, true) },
  { y: 18.05, draw: (c, d) => drawKeeper(c, d) },
  { y: ST.wall2.y1 - 0.01, draw: (c) => drawPortcullis(c) },
  { y: TROPHY.y, draw: (c) => drawTrophyCase(c) },
  ...golemProps,
  ...mazeProps,
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  ...ROOF_BENCHES.map((x) => r(x - 1.35, ROOF_BENCH_Y - 0.3, x + 1.35, ROOF_BENCH_Y + 0.05)),
  r(TROPHY.x - 1.9, TROPHY.y - 0.6, TROPHY.x + 1.9, TROPHY.y + 0.1),
  ...golemSolid,
  ...FLAGS.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.3, y + 0.05)),
  r(ST.scope.x - 0.35, ST.scope.y - 0.3, ST.scope.x + 0.35, ST.scope.y + 0.05),
  r(ST.compass.x - 0.5, ST.compass.y - 0.3, ST.compass.x + 0.5, ST.compass.y + 0.2),
  ...PINES.map(([x, y]) => r(x - 0.85, y - 0.6, x + 0.85, y + 0.05)),
  ...ROOF_LANTERNS.map(([x, y]) => r(x - 0.35, y - 0.25, x + 0.35, y + 0.05)),
  ...PLANTERS.map(([x, y]) => r(x - 0.6, y - 0.3, x + 0.6, y + 0.05)),
  ...BRAZIERS.map(([x, y]) => r(x - 0.4, y - 0.35, x + 0.4, y + 0.05)),
  r(GONG.x - 1.5, GONG.y - 0.35, GONG.x + 1.4, GONG.y + 0.05),
  ...DUMMIES.map(([x, y]) => r(x - 0.4, y - 0.25, x + 0.4, y + 0.05)),
  r(RACK.x - 1.1, RACK.y - 0.35, RACK.x + 1.1, RACK.y + 0.05),
  r(SCORE.x - 2.6, SCORE.y - 0.35, SCORE.x + 2.6, SCORE.y + 0.05),
  ...POTS.map(([x, y]) => r(x - 0.5, y - 0.35, x + 0.5, y + 0.05)),
  r(ST.counter.x0, ST.wall2.y1, ST.counter.x1, ST.counter.line + 0.05),
  r(ST.queue.x0 - 0.15, ST.queue.y0, ST.queue.x1 + 0.15, ST.queue.y1 + 0.05),
  ...(Object.values(ST.stalls) as number[]).map((x) => r(x - 1.8, ST.stallLine - 1.5, x + 1.8, ST.stallLine + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.3, y - 0.25, x + 0.3, y + 0.05)),
];
// 塔外是雲；兩層之間的塔壁只能走樓梯和拱門；擂台本身不能上去
const blocked = (x: number, y: number): boolean => {
  if (y > 72) return mazeBlocked(x, y);
  if (y > 45) return x < GOLEM.room.x0 + 0.7 || x > GOLEM.room.x1 - 0.7 || y < GOLEM.floorY + 0.5 || y > GOLEM.southY - 0.9;
  if (x < ST.tower.x0 + 0.6 || x > ST.tower.x1 - 0.6) return true;
  if (y < ST.horizon + 1.7 || y > ST.lobby.y1 - 0.3) return true;
  if (y > ST.wall1.y0 - 0.3 && y < ST.wall1.y1 + 0.4 && !(x > ST.stairs1.x0 + 0.3 && x < ST.stairs1.x1 - 0.3)) return true;
  if (y > ST.wall2.y0 - 0.9 && y < ST.wall2.y1 + 0.5) return true;
  const ex = (x - RING.cx) / (RING.topRx + 0.3);
  const ey = (y - RING.cy) / (RING.topRy + 0.3);
  return ex * ex + ey * ey < 1;
};

const warm = 'rgba(255, 200, 130, 0.45)';
// 晚上的星星：天空畫的星星會被夜色壓暗，挑幾顆亮的用燈光層再點一次（燈光層畫在夜色上面）
const STAR_LIGHTS: CityDef['lights'] = (() => {
  const rand = seeded(4242);
  const out: CityDef['lights'] = [];
  for (let i = 0; i < 34; i += 1) {
    const x = rand() * W;
    const y = Math.pow(rand(), 1.4) * (HZ - 24);
    if (Math.hypot(x - MOON.x, y - MOON.y) < 40) continue;
    const big = rand() < 0.25;
    out.push({ x, y, r: big ? 5 : 3, color: big ? 'rgba(255, 250, 230, 0.95)' : 'rgba(235, 240, 255, 0.8)' });
  }
  return out;
})();
const lights: CityDef['lights'] = [
  ...golemLights,
  ...mazeLights,
  ...STAR_LIGHTS,
  { x: MOON.x, y: MOON.y, r: 46, color: 'rgba(255, 240, 210, 0.3)' },
  ...BRAZIERS.map(([x, y]) => ({ x: x * T, y: y * T - 28, r: 48, color: 'rgba(255, 170, 90, 0.6)' })),
  ...BRAZIERS.map(([x, y]) => ({ x: x * T, y: y * T - 70, r: 26, color: 'rgba(255, 200, 130, 0.35)' })),
  { x: RING.cx * T, y: RING_TOP_Y, r: 80, color: 'rgba(255, 210, 140, 0.25)' },
  ...ROOF_LANTERNS.map(([x, y]) => ({ x: x * T, y: y * T - 20, r: 26, color: warm })),
  ...WIN1.map((x) => ({ x: x * T, y: ST.wall1.y0 * T + WIN1_Y + 7, r: 15, color: 'rgba(255, 210, 140, 0.5)' })),
  ...WIN2.map((x) => ({ x: x * T, y: ST.wall2.y0 * T + WIN2_Y + 11, r: 20, color: 'rgba(255, 210, 140, 0.5)' })),
  { x: RING.cx * T, y: ST.wall2.y0 * T + 26, r: 44, color: 'rgba(255, 210, 150, 0.5)' },
  { x: ((ST.board.x0 + ST.board.x1) / 2) * T, y: ST.wall2.y0 * T + 28, r: 40, color: 'rgba(255, 220, 160, 0.25)' },
  { x: ((ST.counter.x0 + ST.counter.x1) / 2) * T, y: ST.counter.line * T - 24, r: 60, color: warm },
  ...Object.values(ST.stalls).map((x) => ({ x: x * T, y: ST.stallLine * T - 26, r: 44, color: warm })),
  ...LAMPS.map(([x, y]) => ({ x: x * T + 1, y: y * T - 36, r: 44, color: 'rgba(255, 205, 140, 0.55)' })),
  ...[ST.stops.roof, ST.stops.arena, ST.stops.lobby].map((s) => ({ x: 6 * T, y: s * T - 18, r: 30, color: 'rgba(255, 220, 160, 0.45)' })),
  { x: 6 * T, y: SH.top * T + 20, r: 26, color: 'rgba(255, 220, 160, 0.4)' },
  { x: SCORE.x * T - 42, y: SCORE.y * T - 42, r: 16, color: warm },
  { x: SCORE.x * T + 42, y: SCORE.y * T - 42, r: 16, color: warm },
  { x: GONG.x * T, y: GONG.y * T - 25, r: 22, color: 'rgba(255, 210, 140, 0.25)' },
  ...SCONCES.map((x) => ({ x: x * T, y: ST.wall2.y0 * T + 18, r: 30, color: 'rgba(255, 190, 110, 0.5)' })),
];

export const SKYTOWER: CityDef = {
  id: 'skytower',
  W: ST.W,
  H: ST.H,
  title: { 'zh-TW': '祕境 · 雲頂試煉塔', 'en-US': 'Secret · The Cloudtop Trial Tower' },
  stop: { 'zh-TW': '雲頂試煉塔', 'en-US': 'Cloudtop Trial Tower' },
  emoji: '🗼',
  station: {
    x: 9.4,
    y: 39.4,
    name: { 'zh-TW': '雲頂試煉塔 · 登塔電梯口', 'en-US': 'Cloudtop Trial Tower · Tower Lift' },
    arrive: { x: 11.4, y: 39.6 },
  },
  background: '#cbbde2',
  soundscape: 'city',
  nightTint: '#6468a4',
  paintGround: paintSkytowerGround,
  props,
  solid,
  blocked,
  seats: SKYTOWER_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i) => drawSeatFront(c, i),
  shops: SKYTOWER_SHOPS,
  // 只放 5F 頂樓：3D 裡坐下會直接到 4F、5F 的座位，放在低樓層就能跳過關卡
  view3d: [
    {
      id: 'skytower',
      emoji: '🏯',
      at: { x: 32.6, y: 13.2 },
      title: { 'zh-TW': '雲頂試煉塔 · 立體實景', 'en-US': 'The Skytower in 3D' },
      text: { 'zh-TW': '穿過天穹擂台，沿著塔外的石階繞上頂樓，在雲海夕陽前坐下來專注。西邊的玻璃電梯會往下鑽進雲裡，再從雲海升上來。', 'en-US': 'Cross the domed arena, climb the stone stair around the tower, and focus on the rooftop above a sunset sea of clouds. The glass lift on the west side dives into the clouds and rises out again.' },
    },
  ],
  desk: r(39, ST.counter.line, 47, 42.9),
  gates: [
    // 頂樓的樓梯（守門人）、2F 石像本尊
    { at: r(ST.stairs1.x0 - 1, 16, ST.stairs1.x1 + 1, 18.3), until: 'arena' },
    { at: r(GOLEM.golem.x - 4, GOLEM.floorY, GOLEM.golem.x + 4, GOLEM.golem.y + 0.1), until: 'golem' },
  ],
  floors: [
    { id: 'lobby', no: 1, trial: 'card', rect: r(0, ST.wall2.y0, ST.W, ST.baseH), span: [32, 46], draws: [-10, 46], lifts: [{ x: 9.4, y: 39.4 }], arrive: { x: 11.4, y: 39.6 }, background: '#4a3f63' },
    { id: 'golem', no: 2, trial: 'golem', needs: 'card', rect: r(GOLEM.room.x0, GOLEM.room.y0, GOLEM.room.x1, GOLEM.room.y1), span: [46, 72], draws: [46, 72], lifts: [{ ...GOLEM.lift }, { ...GOLEM.gate, after: 'golem' }], arrive: { x: 12.2, y: 55.2 }, background: '#1f2830' },
    { id: 'maze', no: 3, trial: 'maze', needs: 'golem', rect: r(4, 74.5, 52, 102), span: [72, 200], draws: [72, 200], lifts: [{ ...MAZE_START }, { ...MAZE_EXIT }], arrive: { ...MAZE_START }, background: '#2c3148', fog: 4.2 },
    { id: 'arena', no: 4, trial: 'arena', needs: 'maze', rect: r(0, ST.wall1.y0, ST.W, 30.9), span: [16.4, 32], draws: [-10, 46], lifts: [{ x: 9.4, y: 26.1 }], arrive: { x: 11.4, y: 26.1 }, background: '#4a3f63' },
    { id: 'roof', no: 5, trial: 'summit', needs: 'arena', rect: r(0, 0, ST.W, ST.wall1.y1), span: [-10, 16.4], draws: [-10, 46], skip: [17.7, 40], lifts: [{ x: 9.4, y: 12.4 }], arrive: { x: 11.4, y: 12.4 }, background: '#2c2b66' },
  ],
  infos: [
    ...trialInfos,
    {
      at: r(RING.cx - RING.topRx, RING.cy - RING.topRy - 1, RING.cx + RING.topRx, RING.cy + RING.topRy),
      title: { 'zh-TW': '天穹擂台', 'en-US': 'The Sky-Vault Ring' },
      text: {
        'zh-TW': '四樓整層就是一座擂台。比的不是誰打得重，而是誰能撐得久、不分心——站上擂台的人要專注到聽不見觀眾席的聲音，四角的火盆才會為他亮起光柱。',
        'en-US': 'The whole fourth floor is one great ring. The contest isn’t who hits hardest but who stays focused longest — only when a challenger tunes out the crowd entirely do the four braziers raise their pillars of light.',
      },
    },
    {
      at: r(ST.board.x0, ST.wall2.y0 + 0.4, ST.board.x1, ST.wall2.y1 - 0.2),
      title: { 'zh-TW': '樓層告示板', 'en-US': 'The Floor Directory' },
      text: {
        'zh-TW': '一樓報名、二樓石像試煉、三樓迷霧迴廊、四樓天穹擂台、五樓雲海之巔。每過一關，電梯才會載你到下一層；過了的關不用重來。',
        'en-US': 'Registration on 1, the Trial of the Golem on 2, the Corridor of Mist on 3, the Sky-Vault Arena on 4 and the Summit of Clouds on 5. The lift only takes you to the next floor once you pass a trial — and a trial once passed stays passed.',
      },
    },
    {
      at: r(14, 1.5, 42, ST.horizon + 0.9),
      title: { 'zh-TW': '雲海露台', 'en-US': 'Cloud-Sea Terrace' },
      text: {
        'zh-TW': '塔頂的石造露台，腳下是一整片雲海，遠方幾座山頭浮在雲上，其中一座山頂也站著一座試煉塔。中間的登頂碑刻著每個爬到這裡的人；坐在長椅上看夕陽沉進雲裡，是修行者最喜歡的休息方式。',
        'en-US': 'The stone terrace at the very top, with a sea of clouds below and distant peaks floating on it — one of them crowned by another trial tower. The summit stele in the middle remembers everyone who made it up here; watching the sun sink into the clouds from these benches is every climber’s favourite way to rest.',
      },
    },
    {
      at: r(SH.x0, SH.top, SH.x1 + 0.9, SH.base),
      title: { 'zh-TW': '登塔電梯', 'en-US': 'The Tower Lift' },
      text: {
        'zh-TW': '掛在塔身西側的玻璃電梯，黃銅骨架、頂上一座小機房。站到每一層的電梯口就能選樓層，過了哪一關才開到哪一層；想回家的話，任何一層都能直接搭回台北。',
        'en-US': 'A glass lift hung on the tower’s west face, with a brass frame and a little machine house on top. Stand at the lift door on any floor to choose where to go; it only opens on floors you have earned. It will also take you straight home to Taipei from anywhere.',
      },
    },
    {
      at: r(ST.counter.x0, ST.wall2.y1 - 0.4, ST.counter.x1, ST.counter.line),
      title: { 'zh-TW': '挑戰者報名處', 'en-US': 'Challenger Registration' },
      text: {
        'zh-TW': '想登塔的人先在這裡寫下名字和今天要完成的一件事，櫃台人員會蓋上一枚雲紋印。後面格子櫃裡一卷卷的，是所有挑戰者的報名書——據說有些已經放了一百年，主人還在塔裡的某一層專心修行。',
        'en-US': 'Would-be climbers first write their name and one thing they mean to finish today; the clerk stamps it with a cloud seal. The scrolls in the pigeonholes behind are every challenger’s entry form — some, they say, have sat there a hundred years while their owners keep training on some floor above.',
      },
    },
    {
      at: r(ST.tower.x1 + 0.3, ST.horizon + 1, ST.W, ST.H),
      title: { 'zh-TW': '試煉塔的傳說', 'en-US': 'Legend of the Tower' },
      text: {
        'zh-TW': '沒有人知道這座塔有幾層。老修行者說，塔會跟著人長高：你越專注，就能看到越高的樓梯；一分心，樓梯就藏進雲裡。所以這裡沒有人比誰爬得快，只比誰能一步一步、不停地往上走。',
        'en-US': 'Nobody knows how many floors the tower has. Old climbers say it grows with you: the more focused you are, the higher the stairs you can see; lose focus and they hide in the clouds. So no one here races to the top — they only see who can keep climbing, one steady step at a time.',
      },
    },
  ],
  labels: [
    { x: 28, y: ST.horizon + 0.15, text: { 'zh-TW': '☁️ 雲海長椅', 'en-US': '☁️ Cloud-Sea Benches' }, color: '#fde68a' },
    { x: 28, y: 18.5, text: { 'zh-TW': '⚔️ 擂台觀眾席', 'en-US': '⚔️ Arena Stands' }, color: '#fca5a5' },
{ x: GOLEM.circle.x, y: 65.3, text: { 'zh-TW': '🗿 石像前的石墩', 'en-US': '🗿 Golem Seats' }, color: '#99f6e4' },
    { x: 43, y: 33.2, text: { 'zh-TW': '🎫 挑戰者報名處', 'en-US': '🎫 Registration' }, color: '#fde68a' },
  ],
  walkers: [
    { x0: 11, y0: 14.3, x1: 45, y1: 14.3, count: 2 },
    { x0: 9.6, y0: 29.4, x1: 46.4, y1: 29.4, count: 2 },
    { x0: 44.2, y0: 22.4, x1: 44.2, y1: 28.4, count: 1 },
    { x0: 10.6, y0: 42.7, x1: 45.4, y1: 42.7, count: 2 },
    { x0: 28, y0: 35.4, x1: 28, y1: 42.6, count: 1 },
    { x0: 13, y0: 67, x1: 43, y1: 67, count: 1 },
    { x0: 12, y0: 38.4, x1: 38.6, y1: 38.4, count: 2 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 一樓東邊領挑戰者證，再從西邊的電梯一層層往上闖 · 2F、4F、5F 有座位可以專注 · 一樓攤子買點心 · 電梯可以直接回台北',
    'en-US': 'WASD / arrows to move · take a challenger card on the east side of 1F, then ride the west lift floor by floor · seats to focus on 2F, 4F and 5F · snacks on 1F · the lift also goes back to Taipei',
  },
  hintTouch: {
    'zh-TW': '東邊領證 · 西邊搭電梯闖關 · 2F、4F、5F 可以坐下專注',
    'en-US': 'Card in the east · lift in the west · seats on 2F, 4F, 5F',
  },
};
