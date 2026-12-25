// 祕境 · 浮雲群島的美術：淡藍到粉紫的天空（白天的太陽和薄雲、晚上很近的星空和流星）、遠方浮在雲上的小島剪影、
// 一整片雲海（越近越大朵，底下還有慢慢流過去的薄雲）；四座走得到的浮島（草地頂面、一層層土石的側面、垂下來的根和藤蔓、
// 投在雲上的影子）、吊橋、會發光的石板步道；瞭望島（石造瞭望塔、小風車、望遠鏡、看遠方的長椅）、
// 樹屋島（大樹和樹屋、樹蔭下的木平台和小桌）、花園島（風鈴架、池塘和流進雲裡的瀑布、羊、兔子、蜂窩、花圃）、
// 主島（熱氣球站、碼頭和停著的大熱氣球、三個小吃攤、廣場、雲朵長椅）、幾座會上下浮的小島、遠方飄過的小熱氣球和鳥群。
// 最後組成 CityScene 用的 CLOUDISLES。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import type { Isle } from './cloudisles';
import {
  CI,
  CLOUDISLES_SEATS,
  CLOUDISLES_SHOPS,
  CLOUD_BENCHES,
  CLOUD_BENCH_Y,
  LOOK_BENCHES,
  LOOK_BENCH_Y,
  TREE_TABLES,
  TREE_TABLE_Y,
  isleEdges,
  walkable,
} from './cloudisles';
import { px, seeded, disc } from './pixelUtil';
import { T, FONT_TC, text, glow, cached, blit } from './cityArt';
import { getAvatarFrame } from './pixelArt';
import type { AvatarColors } from './pixelArt';

const W = CI.W * T;
const H = CI.H * T;
const HZ = CI.horizon * T;
const { look: LOOK, tree: TREE, garden: GARDEN, main: MAIN } = CI.isles;

// ── 色盤：粉彩的天空和雲、嫩綠的草、暖色的土、帶一點紫的岩石 ──
const GRASS = { hi: '#b6e48e', light: '#9ed47f', base: '#8bc76f', mid: '#78b862', dark: '#5f9f55', deep: '#4a8549' };
const WOOD = { hi: '#d8a86e', base: '#b5814f', dark: '#86593a', deep: '#5c3c28' };
const STONE = { hi: '#f6f2ea', light: '#e6dfd2', base: '#cfc5b4', mid: '#b2a796', dark: '#8a8090' };
const ROOF = { hi: '#7cc3c0', base: '#4f9a9c', dark: '#357273' };
const CORAL = { hi: '#ffc2ae', base: '#f39a84', dark: '#cf6f5d' };
const SKYB = { hi: '#c4e3f6', base: '#8cc4e6', dark: '#5f97c2' };
const HONEY = { hi: '#ffe39a', base: '#f2bf4f', dark: '#c48b2c' };
const CLOUD = { hi: '#ffffff', body: '#eef0fb', shade: '#cfd1ee', deep: '#b3b5e0' };

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  c.fill();
}

// 一朵雲：底下一層紫藍的陰影、上面幾團雲身、左上受光；tone 0 = 遠處偏粉、1 = 中間、2 = 近處偏藍
const CLOUD_TONES: [string, string, string][] = [
  ['#e0d0e8', '#f6edf5', '#fffafd'],
  ['#d6d5ef', '#f0f0fb', '#ffffff'],
  ['#cbd0ec', '#ebeffb', '#ffffff'],
];
function puff(c: CanvasRenderingContext2D, x: number, y: number, r: number, tone: number, alpha = 1): void {
  const [shade, body, hi] = CLOUD_TONES[tone] ?? CLOUD_TONES[1]!;
  c.globalAlpha = alpha;
  ell(c, x, y + r * 0.3, r * 1.55, r * 0.48, shade);
  ell(c, x - r * 0.62, y + r * 0.04, r * 0.7, r * 0.46, body);
  ell(c, x + r * 0.58, y + r * 0.08, r * 0.78, r * 0.44, body);
  ell(c, x - r * 0.05, y - r * 0.18, r * 0.85, r * 0.58, body);
  ell(c, x - r * 0.32, y - r * 0.42, r * 0.48, r * 0.26, hi);
  c.globalAlpha = 1;
}

// ═══════════════ 浮島的形狀（世界座標 px） ═══════════════
type PathSink = Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo' | 'closePath'>;
function topPath(c: CanvasRenderingContext2D, i: Isle, grow = 0): void {
  c.beginPath();
  traceTop(c, i, grow);
}
function traceTop(c: PathSink, i: Isle, grow = 0): void {
  for (let n = 0; n < 120; n += 1) {
    const a = (n / 120) * Math.PI * 2;
    const k = 1 + 0.045 * Math.sin(3 * a + i.seed) + 0.03 * Math.sin(5 * a + i.seed * 1.7) + 0.014 * Math.sin(9 * a + i.seed * 0.3);
    const x = (i.cx + (i.rx + grow) * Math.cos(a)) * T;
    const y = (i.cy + (i.ry + grow) * Math.sin(a) * k) * T;
    if (n === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}
// 某個 x（px）上頂面的南緣（px）
function southY(i: Isle, x: number): number {
  const e = isleEdges(i, Math.min(i.cx + i.rx - 0.001, Math.max(i.cx - i.rx + 0.001, x / T)));
  return (e ? e.s : i.cy) * T;
}
// 某個 x（px）上，側面土石往下垂多深（px）：中間最深，兩端收掉，再加幾根倒垂的尖石
function cliffDepth(i: Isle, x: number): number {
  const u = (x / T - (i.cx - i.rx)) / (2 * i.rx);
  if (u <= 0 || u >= 1) return 0;
  const bell = Math.sin(Math.PI * u);
  let d = i.depth * T * Math.pow(bell, 0.75) * (0.9 + 0.1 * Math.sin(x * 0.08 + i.seed)) + 2.5 * Math.sin(x * 0.37 + i.seed * 2) * bell;
  for (let k = 0; k < 4; k += 1) {
    const xs = (i.cx - i.rx * 0.55 + k * i.rx * 0.37) * T + Math.sin(i.seed + k) * 8;
    const w = 9 + (k % 2) * 6;
    d += Math.max(0, 1 - Math.abs(x - xs) / w) * (9 + ((k * 7 + i.seed) % 3) * 5) * bell;
  }
  return d;
}
function cliffPath(c: CanvasRenderingContext2D, i: Isle, frac = 1): void {
  c.beginPath();
  traceCliff(c, i, frac);
}
function traceCliff(c: PathSink, i: Isle, frac = 1): void {
  const x0 = (i.cx - i.rx) * T;
  const x1 = (i.cx + i.rx) * T;
  c.moveTo(x0, i.cy * T);
  for (let x = x0; x <= x1; x += 2) c.lineTo(x, southY(i, x) - 3);
  c.lineTo(x1, i.cy * T);
  for (let x = x1; x >= x0; x -= 2) c.lineTo(x, southY(i, x) + cliffDepth(i, x) * frac);
  c.closePath();
}

// 側面的地層（從上到下：表土、紅土、黃土、岩層，越下面越帶紫、越淡進雲裡）
const STRATA: [number, string][] = [
  [0, '#5b3c2b'],
  [5, '#7d5337'],
  [10, '#966841'],
  [17, '#ad8157'],
  [24, '#a08a7c'],
  [33, '#8d7d84'],
  [43, '#7d7189'],
  [55, '#706a92'],
  [69, '#666192'],
];
function paintCliff(c: CanvasRenderingContext2D, i: Isle, rand: () => number): void {
  const x0 = (i.cx - i.rx) * T;
  const x1 = (i.cx + i.rx) * T;
  c.save();
  cliffPath(c, i);
  c.fillStyle = '#5b3c2b';
  c.fill();
  c.clip();
  STRATA.forEach(([o, col], k) => {
    const o1 = STRATA[k + 1]?.[0] ?? 140;
    const wob = (x: number, oo: number) => southY(i, x) + oo + Math.sin(x * 0.06 + k * 1.7 + i.seed) * 1.6 + Math.sin(x * 0.17 + k) * 0.8;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x0, wob(x0, o));
    for (let x = x0; x <= x1; x += 3) c.lineTo(x, wob(x, o));
    for (let x = x1; x >= x0; x -= 3) c.lineTo(x, wob(x, o1));
    c.closePath();
    c.fill();
    // 每層上緣一道亮線
    if (k > 0) {
      c.strokeStyle = 'rgba(255,236,210,0.22)';
      c.lineWidth = 1;
      c.beginPath();
      for (let x = x0; x <= x1; x += 3) c.lineTo(x, wob(x, o) + 0.5);
      c.stroke();
    }
  });
  // 嵌在岩層裡的石頭（左上亮、右下暗）
  const nRocks = Math.round((x1 - x0) / 16);
  for (let n = 0; n < nRocks; n += 1) {
    const x = Math.round(x0 + 8 + rand() * (x1 - x0 - 16));
    const dep = cliffDepth(i, x);
    const o = 22 + rand() * Math.max(0, dep - 30);
    if (o > dep - 6) continue;
    const y = Math.round(southY(i, x) + o);
    const w = 5 + Math.floor(rand() * 7);
    const h = 3 + Math.floor(rand() * 3);
    px(c, '#6e6380', x, y + 1, w + 1, h);
    px(c, '#ac9fa9', x, y, w, h);
    px(c, '#c9bec4', x, y, w - 1, 1);
    px(c, '#c9bec4', x, y, 1, h - 1);
  }
  // 細細的裂縫
  for (let n = 0; n < (x1 - x0) / 22; n += 1) {
    const x = Math.round(x0 + 6 + rand() * (x1 - x0 - 12));
    const top = southY(i, x) + 12 + rand() * 20;
    const len = 4 + rand() * 9;
    for (let k = 0; k < len; k += 1) px(c, 'rgba(40,25,50,0.35)', x + Math.round(Math.sin(k * 0.8 + x) * 0.8), Math.round(top + k), 1, 1);
  }
  // 受光（左邊）和背光（右邊）、越往下越淡進雲裡
  const gx = c.createLinearGradient(x0, 0, x1, 0);
  gx.addColorStop(0, 'rgba(255,238,214,0.2)');
  gx.addColorStop(0.42, 'rgba(255,238,214,0)');
  gx.addColorStop(0.7, 'rgba(60,40,100,0.08)');
  gx.addColorStop(1, 'rgba(60,40,100,0.42)');
  c.fillStyle = gx;
  c.fillRect(x0, i.cy * T, x1 - x0, (i.ry + i.depth + 2) * T);
  const gy = c.createLinearGradient(0, (i.cy + i.ry * 0.6) * T, 0, (i.cy + i.ry + i.depth + 0.6) * T);
  gy.addColorStop(0, 'rgba(206,200,240,0)');
  gy.addColorStop(0.55, 'rgba(206,200,240,0.12)');
  gy.addColorStop(1, 'rgba(214,210,244,0.7)');
  c.fillStyle = gy;
  c.fillRect(x0, i.cy * T, x1 - x0, (i.ry + i.depth + 2) * T);
  // 表土下面一排白白的細根
  for (let x = x0 + 4; x < x1 - 4; x += 3 + Math.floor(rand() * 5)) {
    const len = 2 + Math.floor(rand() * 5);
    const y = Math.round(southY(i, x) + 3);
    for (let k = 0; k < len; k += 1) px(c, 'rgba(232,206,168,0.55)', x + (k > 2 ? 1 : 0), y + k, 1, 1);
  }
  c.restore();
  // 垂下來的藤蔓（綠葉、偶爾開一朵小花），可以垂出側面一點點
  for (let x = x0 + 10; x < x1 - 10; x += 6 + Math.floor(rand() * 11)) {
    const dep = cliffDepth(i, x);
    const len = Math.min(dep + 6, 5 + Math.floor(rand() * 24));
    if (dep < 8 || len < 5) continue;
    const top = Math.round(southY(i, x));
    const ph = rand() * 6;
    for (let k = 0; k < len; k += 1) {
      const xx = Math.round(x + Math.sin(k * 0.42 + ph) * 1.3);
      px(c, k < 3 ? '#4f8f4c' : '#3d7646', xx, top + k, 1, 1);
      if (k % 3 === 1) px(c, k % 6 === 1 ? '#74b960' : '#5ea455', xx + (k % 6 === 1 ? -2 : 1), top + k, 2, 1);
    }
    const tip = rand();
    if (tip < 0.22) {
      px(c, '#ffd0e0', Math.round(x) - 1, top + len, 3, 2);
      px(c, '#f59ab8', Math.round(x), top + len, 1, 1);
    } else if (tip < 0.34) {
      px(c, '#fff6d8', Math.round(x) - 1, top + len, 2, 2);
    }
  }
}

// 島頂的草地：底色、深淺的草皮、左上受光、一叢叢的草、幾簇小花、北緣亮邊、南緣垂下來的草邊
const FLOWER_COLS: [string, string][] = [
  ['#fff8ef', '#f6d36a'],
  ['#ffc6d8', '#fff1a8'],
  ['#ffe48a', '#f3a54a'],
  ['#d7c8ff', '#fff6d0'],
  ['#ffffff', '#ffb3c8'],
];
function paintTop(c: CanvasRenderingContext2D, i: Isle, rand: () => number): void {
  const cx = i.cx * T;
  const cy = i.cy * T;
  const rx = i.rx * T;
  const ry = i.ry * T;
  c.save();
  topPath(c, i);
  c.fillStyle = GRASS.base;
  c.fill();
  c.clip();
  // 深淺不一的草皮（大片、邊緣柔和）
  for (let n = 0; n < 7 + i.rx; n += 1) {
    const px0 = cx + (rand() - 0.5) * rx * 1.7;
    const py0 = cy + (rand() - 0.5) * ry * 1.6;
    const r = 14 + rand() * 26;
    const light = rand() < 0.5;
    const g = c.createRadialGradient(px0, py0, 0, px0, py0, r);
    g.addColorStop(0, light ? 'rgba(178,226,140,0.55)' : 'rgba(96,160,86,0.35)');
    g.addColorStop(1, light ? 'rgba(178,226,140,0)' : 'rgba(96,160,86,0)');
    c.fillStyle = g;
    c.fillRect(px0 - r, py0 - r, r * 2, r * 2);
  }
  // 左上受光、右下暗
  const g = c.createRadialGradient(cx - rx * 0.45, cy - ry * 0.7, 0, cx - rx * 0.45, cy - ry * 0.7, rx * 1.4);
  g.addColorStop(0, 'rgba(255,250,210,0.28)');
  g.addColorStop(0.5, 'rgba(255,250,210,0)');
  g.addColorStop(1, 'rgba(40,90,70,0.22)');
  c.fillStyle = g;
  c.fillRect(cx - rx - 4, cy - ry - 8, rx * 2 + 8, ry * 2 + 16);
  // 一叢叢的草（成群，不是滿地亂點）
  const clumps = Math.round(i.rx * i.ry * 0.9);
  for (let n = 0; n < clumps; n += 1) {
    const ccx = cx + (rand() - 0.5) * rx * 1.75;
    const ccy = cy + (rand() - 0.5) * ry * 1.6;
    const m = 3 + Math.floor(rand() * 4);
    for (let k = 0; k < m; k += 1) {
      const x = Math.round(ccx + (rand() - 0.5) * 14);
      const y = Math.round(ccy + (rand() - 0.5) * 7);
      px(c, GRASS.mid, x, y, 1, 2);
      px(c, GRASS.mid, x + 2, y, 1, 2);
      px(c, GRASS.dark, x + 1, y + 1, 1, 2);
      px(c, GRASS.hi, x + 1, y - 1, 1, 1);
    }
  }
  // 小花：一簇 4–7 朵
  const groups = Math.round(i.rx * 0.9);
  for (let n = 0; n < groups; n += 1) {
    const [pet, mid] = FLOWER_COLS[Math.floor(rand() * FLOWER_COLS.length)] ?? FLOWER_COLS[0]!;
    const gx = cx + (rand() - 0.5) * rx * 1.6;
    const gy = cy + (rand() - 0.5) * ry * 1.4;
    const m = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < m; k += 1) {
      const x = Math.round(gx + (rand() - 0.5) * 16);
      const y = Math.round(gy + (rand() - 0.5) * 8);
      px(c, GRASS.deep, x, y + 2, 1, 2);
      px(c, pet, x - 1, y, 3, 1);
      px(c, pet, x, y - 1, 1, 3);
      px(c, mid, x, y, 1, 1);
    }
  }
  c.restore();
  // 北緣（遠的那邊）一道亮邊
  c.save();
  topPath(c, i);
  c.clip();
  c.strokeStyle = 'rgba(214,244,178,0.9)';
  c.lineWidth = 2;
  c.beginPath();
  for (let n = 60; n <= 120; n += 1) {
    const a = (n / 120) * Math.PI * 2;
    const k = 1 + 0.045 * Math.sin(3 * a + i.seed) + 0.03 * Math.sin(5 * a + i.seed * 1.7) + 0.014 * Math.sin(9 * a + i.seed * 0.3);
    c.lineTo((i.cx + i.rx * Math.cos(a)) * T, (i.cy + i.ry * Math.sin(a) * k) * T);
  }
  c.stroke();
  c.restore();
  // 南緣：草皮垂過邊緣一點（深綠、一小撮一小撮）
  const x0 = Math.ceil((i.cx - i.rx) * T) + 2;
  const x1 = Math.floor((i.cx + i.rx) * T) - 2;
  for (let x = x0; x < x1; x += 2) {
    const y = Math.round(southY(i, x));
    px(c, GRASS.dark, x, y - 2, 2, 3);
    px(c, GRASS.mid, x, y - 3, 2, 1);
    if ((x * 7 + i.seed) % 6 < 2) px(c, GRASS.deep, x, y + 1, 2, 2);
    else if ((x * 3 + i.seed) % 5 === 0) px(c, GRASS.deep, x, y + 1, 1, 1);
  }
}

// 雲上的影子（島和雲的距離感）
function isleShadow(c: CanvasRenderingContext2D, i: Isle, alpha = 0.3): void {
  const x = (i.cx + 0.9) * T;
  const y = (i.cy + i.ry + i.depth * 0.95 + 0.9) * T;
  const rx = i.rx * 0.86 * T;
  const ry = (1 + i.depth * 0.2) * T;
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(120,112,190,${alpha})`);
  g.addColorStop(0.7, `rgba(120,112,190,${alpha * 0.5})`);
  g.addColorStop(1, 'rgba(120,112,190,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// 島底沒入雲裡：沿著側面最底下補幾朵雲
function bottomMist(c: CanvasRenderingContext2D, i: Isle, rand: () => number): void {
  const x0 = (i.cx - i.rx) * T;
  const x1 = (i.cx + i.rx) * T;
  for (let x = x0 + 14; x < x1 - 10; x += 16 + rand() * 18) {
    const y = southY(i, x) + cliffDepth(i, x);
    if (cliffDepth(i, x) < 18) continue;
    puff(c, x, y + 2, 7 + rand() * 6, 2, 0.95);
  }
}

// ═══════════════ 地面（畫一次） ═══════════════
// 遠方地平線上的小島剪影：[x 格, 寬 px, 高 px, 上面放什麼]
const FAR_SILHOUETTES: [number, number, number, 'tree' | 'house' | 'none'][] = [
  [3.5, 34, 9, 'tree'],
  [13, 22, 6, 'none'],
  [40.5, 30, 8, 'house'],
  [46.5, 16, 5, 'none'],
  [53.5, 26, 7, 'tree'],
];
// 雲海的疏密：0 = 平順的雲谷、1 = 厚厚的雲堆（幾條方向不同的長波疊起來，看不出重複）
function cloudField(x: number, y: number): number {
  const n = 0.5 + 0.24 * Math.sin(x * 0.0093 + y * 0.021 + 1.3) + 0.2 * Math.sin(x * 0.0171 - y * 0.034 + 4.1) + 0.14 * Math.sin(x * 0.031 + y * 0.013 + 2.2) + 0.1 * Math.sin(y * 0.071 - x * 0.006);
  return Math.max(0, Math.min(1, n));
}
// 一堆雲：平平的底、幾團高低不同的雲身、受光的頂；每一堆的形狀都不一樣
function bank(c: CanvasRenderingContext2D, x: number, y: number, r: number, tone: number, rand: () => number): void {
  const [shade, body, hi] = CLOUD_TONES[tone] ?? CLOUD_TONES[1]!;
  const n = 3 + Math.floor(rand() * 3);
  const half = r * (1.1 + rand() * 0.7);
  const peak = (rand() - 0.5) * 0.9;
  const lobes = Array.from({ length: n }, (_, k) => {
    const u = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
    const lift = Math.max(0.25, 1 - Math.abs(u - peak) * 0.75);
    return { x: x + u * half * 0.8 + (rand() - 0.5) * r * 0.2, y: y - lift * r * 0.42, r: r * (0.42 + lift * 0.38) };
  });
  ell(c, x + r * 0.12, y + r * 0.3, half * 1.35, r * 0.36, shade);
  for (const l of lobes) ell(c, l.x + 1, l.y + r * 0.16, l.r * 1.06, l.r * 0.72, shade);
  ell(c, x, y + r * 0.1, half * 1.15, r * 0.28, body);
  for (const l of lobes) ell(c, l.x, l.y, l.r, l.r * 0.66, body);
  for (const l of lobes) if (l.r > r * 0.55) ell(c, l.x - l.r * 0.2, l.y - l.r * 0.3, l.r * 0.58, l.r * 0.27, hi);
}

// 天空和雲海：比地圖左右各多畫 OUT_M，地圖外圍（drawOutside）用同一份，邊界才接得起來
const OUT_M = 260;
function paintBackdrop(c: CanvasRenderingContext2D): void {
  const rand = seeded(4913);
  const X0 = -OUT_M;
  const XW = W + OUT_M * 2;
  // 天空：上面淡藍 → 中間 → 地平線的粉紫
  const sky = c.createLinearGradient(0, 0, 0, HZ + 10);
  sky.addColorStop(0, '#86bdec');
  sky.addColorStop(0.38, '#a9d0f2');
  sky.addColorStop(0.72, '#d3d3f2');
  sky.addColorStop(1, '#f2d8ea');
  c.fillStyle = sky;
  c.fillRect(X0, 0, XW, HZ + 10);
  // 高空的薄雲（淡淡的橫條）
  for (const [x, y, w] of [[-150, 34, 140], [90, 22, 130], [330, 14, 160], [560, 30, 120], [760, 18, 150], [210, 52, 90], [660, 60, 80], [1040, 40, 130]] as const) {
    ell(c, x, y, w / 2, 2.4, 'rgba(255,255,255,0.28)');
    ell(c, x + w * 0.14, y + 3, w * 0.3, 1.6, 'rgba(255,240,250,0.25)');
  }
  // 雲海：底色從地平線的粉紫到近處的淡藍
  const sea = c.createLinearGradient(0, HZ, 0, H);
  sea.addColorStop(0, '#eee1f0');
  sea.addColorStop(0.4, '#e2e2f5');
  sea.addColorStop(1, '#d8def5');
  c.fillStyle = sea;
  c.fillRect(X0, HZ, XW, H - HZ);
  // 雲谷：平順的地方鋪幾道長長的光影
  for (let n = 0; n < 170; n += 1) {
    const x = X0 + rand() * XW;
    const y = HZ + 8 + rand() * (H - HZ);
    const k = (y - HZ) / (H - HZ);
    ell(c, x, y, (28 + rand() * 60) * (0.5 + k), 1.5 + (1.5 + rand() * 4) * k, rand() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(186,184,228,0.22)');
  }
  // 雲堆：越遠越小、越扁、越偏粉；雲谷裡只剩零星幾朵小的
  for (let y = HZ + 6; y < H + 30; ) {
    const k = (y - HZ) / (H - HZ);
    const r = 5 + 15 * k;
    const tone = k < 0.22 ? 0 : k < 0.6 ? 1 : 2;
    for (let x = X0 - 20 + rand() * r * 3; x < X0 + XW + 20; x += r * (1.9 + rand() * 1.9)) {
      const f = cloudField(x, y);
      if (f < 0.42) {
        if (rand() < 0.1) bank(c, x, y, r * (0.35 + rand() * 0.3), tone, rand);
        continue;
      }
      bank(c, x, y + (rand() - 0.5) * r * 0.9, r * (0.45 + (f - 0.42) * 1.5 + rand() * 0.35), tone, rand);
    }
    y += 3 + r * 0.62;
  }
  // 地平線：遠方的小島剪影、一排被陽光照亮的雲
  for (const [xt, w, h, deco] of FAR_SILHOUETTES) {
    const cx = xt * T;
    const by = HZ - 1;
    c.fillStyle = '#b9b2d8';
    c.beginPath();
    c.ellipse(cx, by, w / 2, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(cx - w / 2, by);
    c.quadraticCurveTo(cx - w * 0.1, by + h * 1.4, cx + 2, by + h * 1.6);
    c.quadraticCurveTo(cx + w * 0.2, by + h, cx + w / 2, by);
    c.fill();
    if (deco === 'tree') {
      px(c, '#a49dc8', cx - 1, by - 7, 2, 6);
      ell(c, cx, by - 8, 4.5, 3.5, '#a49dc8');
    } else if (deco === 'house') {
      px(c, '#a49dc8', cx - 4, by - 6, 7, 5);
      c.fillStyle = '#a49dc8';
      c.beginPath();
      c.moveTo(cx - 6, by - 5);
      c.lineTo(cx - 0.5, by - 10);
      c.lineTo(cx + 5, by - 5);
      c.fill();
    }
  }
  for (let pass = 0; pass < 2; pass += 1) {
    for (let x = X0 - 10 + pass * 11; x < X0 + XW + 16; x += 14 + Math.floor(rand() * 12)) puff(c, x, HZ + 2 + pass * 5 + rand() * 3, 5 + rand() * 4, 0, 0.95);
  }
}

// 地圖外圍（螢幕比地圖寬、或站在最北邊時會露出來）：接著畫同一片天空和雲海，晚上一樣調暗。
// 最後才畫，順便蓋掉飄出地圖的雲、鳥
const NIGHT_TINT = '#7276ba';
function drawOutside(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const m = c.getTransform();
  const left = -m.e / m.a;
  const top = -m.f / m.d;
  const right = left + c.canvas.width / m.a;
  const bottom = top + c.canvas.height / m.d;
  if (left >= 0 && top >= 0 && right <= W && bottom <= H) return;
  c.save();
  c.beginPath();
  c.rect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  c.rect(0, 0, W, H);
  c.clip('evenodd');
  px(c, '#86bdec', left - 1, top - 1, right - left + 2, 1 - top);
  if (left < -OUT_M || right > W + OUT_M || bottom > H) px(c, '#d8def5', left - 1, HZ, right - left + 2, bottom - HZ + 1);
  if (left < 0) c.drawImage(cached('ci-out-w', OUT_M, H, (o) => { o.translate(OUT_M, 0); paintBackdrop(o); }), -OUT_M, 0, OUT_M, H);
  if (right > W) c.drawImage(cached('ci-out-e', OUT_M, H, (o) => { o.translate(-W, 0); paintBackdrop(o); }), W, 0, OUT_M, H);
  if (d.night) {
    // 跟 drawSky 同一段夜空漸層，再乘上夜色
    const g = c.createLinearGradient(0, 0, 0, HZ + 8);
    g.addColorStop(0, 'rgba(14,16,58,0.85)');
    g.addColorStop(0.65, 'rgba(46,36,100,0.55)');
    g.addColorStop(1, 'rgba(90,70,140,0.2)');
    c.fillStyle = g;
    c.fillRect(left - 1, top - 1, right - left + 2, HZ + 9 - top);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = NIGHT_TINT;
    c.fillRect(left - 1, top - 1, right - left + 2, bottom - top + 2);
    c.globalCompositeOperation = 'source-over';
    const rand = seeded(92);
    for (let n = 0; n < 150; n += 1) {
      const x = -OUT_M + rand() * (W + OUT_M * 2);
      const y = -40 + Math.pow(rand(), 1.2) * (HZ + 34);
      px(c, `rgba(235,236,255,${(0.35 + 0.35 * Math.sin(d.seconds * (0.7 + rand()) + n)).toFixed(2)})`, Math.floor(x), Math.floor(y), 1, 1);
    }
  } else {
    glow(c, SUN.x, SUN.y, 130, '255, 246, 214', 0.45);
  }
  c.restore();
}

export function paintCloudislesGround(c: CanvasRenderingContext2D): void {
  paintBackdrop(c);
  // 島在雲上的影子
  for (const i of [LOOK, TREE, GARDEN, MAIN]) isleShadow(c, i);
  bridgeShadows(c);
  stoneShadows(c);

  // 島：由北往南畫（南邊的島蓋住北邊的側面）
  paintIsle(c, LOOK, seeded(31));
  lookPaths(c);
  paintStones(c);
  paintIsle(c, TREE, seeded(32));
  treePaths(c);
  paintIsle(c, GARDEN, seeded(33));
  gardenGround(c);
  paintBridges(c);
  paintIsle(c, MAIN, seeded(34));
  mainGround(c);
  paintDock(c);
  // 島底的雲
  for (const i of [LOOK, TREE, GARDEN, MAIN]) bottomMist(c, i, seeded(i.seed * 13));
}

function paintIsle(c: CanvasRenderingContext2D, i: Isle, rand: () => number): void {
  paintCliff(c, i, rand);
  paintTop(c, i, rand);
}

// ── 小路：沙色的土路上鋪著一塊塊白石板 ──
function trail(c: CanvasRenderingContext2D, pts: [number, number][], w = 7): void {
  const step = (cb: (x: number, y: number, k: number) => void, gap: number) => {
    let k = 0;
    for (let n = 0; n < pts.length - 1; n += 1) {
      const [ax, ay] = pts[n]!;
      const [bx, by] = pts[n + 1]!;
      const len = Math.hypot(bx - ax, by - ay) * T;
      for (let d = 0; d < len; d += gap) {
        const u = d / len;
        cb((ax + (bx - ax) * u) * T, (ay + (by - ay) * u) * T, k);
        k += 1;
      }
    }
  };
  step((x, y) => ell(c, x, y + 1, w + 1, w * 0.55 + 1, 'rgba(110,150,80,0.35)'), 3);
  step((x, y) => ell(c, x, y, w, w * 0.55, '#e4d3a4'), 3);
  step((x, y) => ell(c, x - 1, y - 1, w - 2, w * 0.4, '#eddfb6'), 3);
  step((x, y, k) => {
    const ox = ((k * 37) % 7) - 3;
    const oy = ((k * 13) % 5) - 2;
    const sw = 4 + (k % 3);
    ell(c, x + ox, y + oy + 1, sw, 2.4, '#c9b38a');
    ell(c, x + ox, y + oy, sw, 2.2, '#f6efdf');
    px(c, '#ffffff', Math.round(x + ox - sw + 2), Math.round(y + oy - 1), 3, 1);
  }, 9);
}

function lookPaths(c: CanvasRenderingContext2D): void {
  trail(c, [
    [19.6, 12.3],
    [22, 12.5],
    [25, 11.6],
    [28.2, 11.2],
    [31.5, 11.6],
    [34, 12.4],
    [36.4, 12.3],
  ]);
  trail(c, [
    [21.7, 11.5],
    [22.3, 12.4],
  ], 5);
}
function treePaths(c: CanvasRenderingContext2D): void {
  trail(c, [
    [13.4, 19.3],
    [13.6, 20.6],
    [12.4, 21.8],
  ]);
  trail(c, [
    [14.3, 22.6],
    [16.2, 22.9],
    [17.3, 23.6],
  ]);
  trail(c, [
    [5.2, 22.4],
    [3.6, 21.6],
  ], 5);
  // 大樹的樹蔭（斑駁的光點）
  const tx = CI.trunk.x * T;
  const ty = CI.trunk.y * T + 26;
  c.save();
  c.translate(tx + 6, ty);
  c.scale(1, 0.42);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 82);
  g.addColorStop(0, 'rgba(46,96,70,0.42)');
  g.addColorStop(0.75, 'rgba(46,96,70,0.28)');
  g.addColorStop(1, 'rgba(46,96,70,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 82, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// ── 花園島：小路、花圃、池塘和流到島邊的小溪 ──
function gardenGround(c: CanvasRenderingContext2D): void {
  trail(c, [
    [43.4, 18.9],
    [42.7, 20.2],
    [41.6, 21.8],
    [40.6, 23.4],
  ]);
  trail(c, [
    [42.7, 20.4],
    [45.5, 21.4],
    [48, 21.6],
  ], 5);
  // 花圃（木框、深色的土、一排排的花）
  const bed = (x0: number, y0: number, x1: number, y1: number, cols: string[]) => {
    const X0 = Math.round(x0 * T);
    const Y0 = Math.round(y0 * T);
    const w = Math.round((x1 - x0) * T);
    const h = Math.round((y1 - y0) * T);
    px(c, 'rgba(60,90,50,0.35)', X0 + 1, Y0 + 2, w, h);
    px(c, WOOD.base, X0 - 1, Y0 - 1, w + 2, h + 2);
    px(c, WOOD.hi, X0 - 1, Y0 - 1, w + 2, 1);
    px(c, '#7a5238', X0, Y0, w, h);
    px(c, '#6a4530', X0, Y0 + h - 2, w, 2);
    let k = 0;
    for (let y = Y0 + 3; y < Y0 + h - 2; y += 5) {
      for (let x = X0 + 3 + ((y / 5) % 2) * 2; x < X0 + w - 2; x += 5) {
        const col = cols[k % cols.length] ?? '#fff';
        px(c, GRASS.dark, x, y + 1, 1, 2);
        px(c, '#4d8a4a', x - 1, y + 2, 1, 1);
        px(c, col, x - 1, y - 1, 3, 2);
        px(c, '#fff6c8', x, y - 1, 1, 1);
        k += 1;
      }
    }
  };
  bed(44.6, 18.9, 47.8, 20.0, ['#f59ab8', '#fff3f6', '#f7c873']);
  bed(43.8, 22.9, 46.6, 23.9, ['#b8a2f2', '#ffffff', '#f59ab8']);
  // 池塘
  const p = CI.pond;
  const pcx = p.x * T;
  const pcy = p.y * T;
  ell(c, pcx + 1, pcy + 2, p.rx * T + 3, p.ry * T + 3, 'rgba(60,90,50,0.3)');
  ell(c, pcx, pcy, p.rx * T + 3, p.ry * T + 3, '#d9cfb8');
  ell(c, pcx, pcy - 1, p.rx * T + 2, p.ry * T + 1.5, '#ece4d0');
  ell(c, pcx, pcy, p.rx * T, p.ry * T, '#6fb3d8');
  ell(c, pcx - 2, pcy - 2, p.rx * T - 4, p.ry * T - 3, '#8fcbe8');
  px(c, '#e8f7ff', pcx - 12, pcy - 4, 6, 1);
  px(c, '#e8f7ff', pcx + 2, pcy + 1, 4, 1);
  // 睡蓮
  for (const [dx, dy] of [[-8, 2], [9, -2]] as const) {
    ell(c, pcx + dx, pcy + dy, 3.5, 2, '#5ea455');
    px(c, '#ffd0e0', pcx + dx - 1, pcy + dy - 2, 3, 2);
  }
  // 小溪：從池塘流到南緣（瀑布的上游）
  const fx = CI.fall.x * T;
  const sy = southY(GARDEN, fx);
  c.strokeStyle = '#d9cfb8';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(pcx - 6, pcy + 6);
  c.quadraticCurveTo(fx + 8, (pcy + sy) / 2, fx, sy - 1);
  c.stroke();
  c.strokeStyle = '#78b9de';
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = 'rgba(232,247,255,0.8)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(pcx - 7, pcy + 7);
  c.quadraticCurveTo(fx + 7, (pcy + sy) / 2, fx - 1, sy - 2);
  c.stroke();
  c.lineCap = 'butt';
}

// ── 主島：往碼頭和兩座吊橋的路、中間的圓形廣場（雲紋鑲嵌） ──
const PLAZA = { x: 28.3, y: 34.6, rx: 4.6, ry: 2.3 };
function mainGround(c: CanvasRenderingContext2D): void {
  trail(c, [
    [17.3, 31.9],
    [19, 33.4],
    [23.6, 34.6],
  ]);
  trail(c, [
    [32.8, 34.6],
    [37, 34.4],
    [41.6, 34.35],
  ]);
  trail(c, [
    [40.6, 32.3],
    [39.6, 33.6],
    [38.4, 34.3],
  ]);
  trail(c, [
    [28.3, 32.2],
    [28.3, 33],
  ], 5);
  // 廣場往南分兩條小路到雲朵長椅
  for (const bx of CLOUD_BENCHES) {
    trail(c, [
      [28.3, 36.6],
      [(28.3 + bx) / 2, 37.5],
      [bx + (bx < 28 ? 1.5 : -1.5), 37.9],
    ], 5);
  }
  // 廣場：一圈圈的石板
  const cx = PLAZA.x * T;
  const cy = PLAZA.y * T;
  const rx = PLAZA.rx * T;
  const ry = PLAZA.ry * T;
  ell(c, cx + 2, cy + 3, rx + 2, ry + 2, 'rgba(70,110,70,0.35)');
  ell(c, cx, cy + 1, rx + 1, ry + 1, '#c9b89c');
  ell(c, cx, cy, rx, ry, '#efe7d8');
  for (let k = 1; k <= 3; k += 1) {
    c.strokeStyle = 'rgba(190,172,146,0.8)';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(cx, cy, rx * (k / 4) + 6, ry * (k / 4) + 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (rx * 0.25 + 6), cy + Math.sin(a) * (ry * 0.25 + 3));
    c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    c.stroke();
  }
  // 中間的雲紋鑲嵌（淡藍底、白色的捲雲、金色的小星）
  ell(c, cx, cy, 22, 11, '#9cc1e8');
  ell(c, cx, cy - 1, 20, 9.5, '#b4d2f0');
  for (const [dx, dy, r] of [[-9, 1, 6], [0, -2, 7.5], [9, 1, 6]] as const) {
    ell(c, cx + dx, cy + dy, r, r * 0.55, '#ffffff');
    ell(c, cx + dx + 1, cy + dy + 1.5, r * 0.6, r * 0.25, '#dfe9f8');
  }
  px(c, HONEY.base, cx - 1, cy - 9, 2, 3);
  px(c, HONEY.base, cx - 2, cy - 8, 4, 1);
  px(c, HONEY.hi, cx - 1, cy - 9, 1, 1);
  // 上緣的亮邊
  c.strokeStyle = 'rgba(255,255,255,0.7)';
  c.beginPath();
  c.ellipse(cx, cy, rx - 1, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  // 南緣看雲海那一帶：一條白石邊
  for (const bx of CLOUD_BENCHES) {
    const x = bx * T;
    ell(c, x, CLOUD_BENCH_Y * T + 2, 30, 7, 'rgba(70,110,70,0.25)');
    ell(c, x, CLOUD_BENCH_Y * T + 1, 28, 6, '#ebe2cf');
    ell(c, x - 2, CLOUD_BENCH_Y * T, 24, 4, '#f5efe2');
  }
}

// ── 吊橋（南北向）：木板一片片、兩邊的麻繩 ──
function bridgeShadows(c: CanvasRenderingContext2D): void {
  for (const b of CI.bridges) {
    const x0 = (b.x - CI.bridgeHalf) * T;
    const w = CI.bridgeHalf * 2 * T;
    const g = c.createLinearGradient(x0 + 10, 0, x0 + w + 16, 0);
    g.addColorStop(0, 'rgba(120,112,190,0.28)');
    g.addColorStop(1, 'rgba(120,112,190,0)');
    c.fillStyle = g;
    c.fillRect(x0 + 10, b.y0 * T + 20, w + 6, (b.y1 - b.y0) * T - 20);
  }
}
function paintBridges(c: CanvasRenderingContext2D): void {
  for (const b of CI.bridges) {
    const x0 = Math.round((b.x - CI.bridgeHalf) * T);
    const x1 = Math.round((b.x + CI.bridgeHalf) * T);
    const y0 = Math.round(b.y0 * T);
    const y1 = Math.round(b.y1 * T);
    // 底下兩條承重的繩
    px(c, '#7a5a3c', x0 + 2, y0, 1, y1 - y0);
    px(c, '#7a5a3c', x1 - 3, y0, 1, y1 - y0);
    let k = 0;
    for (let y = y0; y < y1; y += 4) {
      const tone = [WOOD.base, '#a87547', '#bd8a58'][k % 3] ?? WOOD.base;
      const inset = k % 4 === 1 ? 1 : 0;
      px(c, tone, x0 + 2 + inset, y, x1 - x0 - 4 - inset, 3);
      px(c, WOOD.hi, x0 + 2 + inset, y, x1 - x0 - 4 - inset, 1);
      px(c, WOOD.dark, x0 + 2, y + 2, x1 - x0 - 4, 1);
      k += 1;
    }
    // 兩邊的扶手繩、垂繩
    for (const x of [x0, x1 - 2]) {
      px(c, '#8a6a46', x, y0, 2, y1 - y0);
      px(c, '#ead8b0', x, y0, 1, y1 - y0);
      for (let y = y0 + 6; y < y1; y += 10) px(c, '#6e5236', x, y, 2, 2);
    }
  }
}

// ── 發光的石板步道：一塊塊浮在雲上的白石，刻著淡藍的符紋 ──
function stonePoints(): { x: number; y: number; r: number; k: number }[] {
  const out: { x: number; y: number; r: number; k: number }[] = [];
  CI.stones.forEach((s, si) => {
    for (let k = 0; k < s.n; k += 1) {
      const u = k / (s.n - 1);
      const wob = Math.sin(k * 1.7 + si) * 0.18;
      out.push({ x: s.x0 + (s.x1 - s.x0) * u + wob, y: s.y0 + (s.y1 - s.y0) * u, r: 7 + ((k + si) % 3), k: k + si * 20 });
    }
  });
  return out;
}
const STONES = stonePoints();
function stoneShadows(c: CanvasRenderingContext2D): void {
  for (const s of STONES) ell(c, s.x * T + 6, s.y * T + 12, s.r, 2.5, 'rgba(120,112,190,0.25)');
}
function paintStones(c: CanvasRenderingContext2D): void {
  for (const s of STONES) {
    const x = s.x * T;
    const y = s.y * T;
    const r = s.r;
    // 底下倒垂的小石塊
    c.fillStyle = '#8c84a8';
    c.beginPath();
    c.moveTo(x - r + 1, y + 1);
    c.lineTo(x + r - 1, y + 1);
    c.lineTo(x + 2, y + 9);
    c.lineTo(x - 1, y + 8);
    c.closePath();
    c.fill();
    c.fillStyle = '#a69ec2';
    c.beginPath();
    c.moveTo(x - r + 1, y + 1);
    c.lineTo(x - 1, y + 1);
    c.lineTo(x - 1, y + 8);
    c.closePath();
    c.fill();
    ell(c, x, y + 1, r, r * 0.52, '#bdb5d4');
    ell(c, x, y, r, r * 0.5, '#ebe6f3');
    ell(c, x - 2, y - 1, r * 0.55, r * 0.24, '#fbf9fe');
    // 符紋
    const rx = Math.round(x);
    const ry = Math.round(y);
    px(c, '#7fcfe2', rx - 2, ry, 5, 1);
    px(c, '#7fcfe2', rx, ry - 1, 1, 3);
    if (s.k % 2) px(c, '#a7e2ee', rx - 3, ry + 1, 1, 1);
  }
}

// ── 熱氣球碼頭：木棧道往東伸進雲裡，底下有支架 ──
function paintDock(c: CanvasRenderingContext2D): void {
  const d = CI.dock;
  const x0 = Math.round(d.x0 * T);
  const x1 = Math.round(d.x1 * T);
  const y0 = Math.round(d.y0 * T);
  const y1 = Math.round(d.y1 * T);
  // 雲上的影子、支架
  px(c, 'rgba(120,112,190,0.22)', x0 + 18, y1 + 6, x1 - x0 - 10, 7);
  for (const x of [x0 + 26, x1 - 8]) {
    c.strokeStyle = WOOD.dark;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y1);
    c.lineTo(x - 10, y1 + 12);
    c.stroke();
    px(c, WOOD.dark, x - 1, y1, 3, 9);
  }
  // 側面（往南看到的木板厚度）
  px(c, WOOD.dark, x0, y1, x1 - x0, 4);
  px(c, WOOD.deep, x0, y1 + 3, x1 - x0, 1);
  // 板子（南北向，一片片）
  let k = 0;
  for (let x = x0; x < x1; x += 4) {
    const tone = [WOOD.base, '#a87547', '#bd8a58'][k % 3] ?? WOOD.base;
    px(c, tone, x, y0, 3, y1 - y0);
    px(c, WOOD.hi, x, y0, 1, y1 - y0);
    px(c, WOOD.dark, x + 3, y0, 1, y1 - y0);
    px(c, WOOD.deep, x + 1, y0 + 3, 1, 1);
    px(c, WOOD.deep, x + 1, y1 - 4, 1, 1);
    k += 1;
  }
  px(c, WOOD.hi, x0, y0, x1 - x0, 1);
}

// ═══════════════ 雲海裡流動的薄雲（每幀畫：先畫在半解析度的小畫布，把島挖掉再貼上） ═══════════════
// 雲海的範圍：整張地圖扣掉島頂、島側面上半、橋、碼頭、石板。canvas 的 clip 會一層層相交，
// 所以每一組互不重疊的形狀各做一個「大方框＋挖洞」（evenodd），依序 clip 下去就等於扣掉全部
let seaClips: Path2D[] | null = null;
function seaClipPaths(): Path2D[] {
  if (seaClips) return seaClips;
  const frame = () => {
    const p = new Path2D();
    p.rect(-40, -40, W + 80, H + 80);
    return p;
  };
  const tops = frame();
  const cliffs = frame();
  for (const i of [LOOK, TREE, GARDEN, MAIN]) {
    traceTop(tops, i, 0.08);
    traceCliff(cliffs, i, 0.6);
  }
  const wood = frame();
  for (const b of CI.bridges) wood.rect((b.x - CI.bridgeHalf) * T - 1, b.y0 * T, CI.bridgeHalf * 2 * T + 2, (b.y1 - b.y0) * T);
  const d = CI.dock;
  wood.rect(d.x0 * T, d.y0 * T, (d.x1 - d.x0) * T, (d.y1 - d.y0) * T + 6);
  const stones = frame();
  for (const s of STONES) {
    stones.moveTo(s.x * T + 7.5, s.y * T + 2);
    stones.ellipse(s.x * T, s.y * T + 2, 7.5, 6.5, 0, 0, Math.PI * 2);
  }
  seaClips = [tops, cliffs, wood, stones];
  return seaClips;
}
// 一小團一小團慢慢飄的雲（越南邊越大、越快）
const WISPS: { y: number; r: number; v: number; ph: number }[] = Array.from({ length: 11 }, (_, k) => ({
  y: 9.5 + ((k * 3.13) % 33.5),
  r: 8 + ((k * 5) % 7),
  v: 2.6 + ((k * 7) % 5) * 0.7,
  ph: k * 263,
}));
function drawWisps(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  for (const p of seaClipPaths()) c.clip(p, 'evenodd');
  for (const k of WISPS) {
    const sc = 0.7 + (k.y / CI.H) * 0.7;
    const r = k.r * sc;
    const span = W + r * 8;
    const x = ((k.ph + d.seconds * k.v * sc) % span) - r * 4;
    const y = k.y * T + Math.sin(d.seconds * 0.25 + k.ph) * 2;
    const tone = k.y < 16 ? 0 : k.y < 30 ? 1 : 2;
    ell(c, x + r * 0.8, y + r * 1.4, r * 2.6, r * 0.45, 'rgba(130,122,196,0.16)');
    puff(c, x - r * 1.5, y + r * 0.25, r * 0.65, tone, 0.95);
    puff(c, x + r * 1.55, y + r * 0.2, r * 0.75, tone, 0.95);
    puff(c, x, y, r, tone, 0.97);
  }
  c.restore();
}

// ═══════════════ 天空（會動的） ═══════════════
const SUN = { x: 8.5 * T, y: 2.2 * T };
const MOON = { x: 46.5 * T, y: 2.4 * T };
// 流星：每 11 秒一顆，劃過 0.9 秒
const METEOR_CYCLE = 11;
function meteorAt(s: number): { x: number; y: number; dx: number; dy: number; t: number } | null {
  const n = Math.floor(s / METEOR_CYCLE);
  const t = (s % METEOR_CYCLE) / 0.9;
  if (t > 1) return null;
  const r = seeded(n * 31 + 7);
  r();
  const x = (0.15 + r() * 0.7) * W;
  const y = (0.5 + r() * 2) * T;
  return { x, y, dx: -1, dy: 0.45, t };
}
const METEOR_LIGHT = { x: 0, y: 0, r: 0, color: 'rgba(255, 250, 230, 0.8)' };
function drawSky(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, HZ + 8);
  c.clip();
  METEOR_LIGHT.r = 0;
  if (d.night) {
    const g = c.createLinearGradient(0, 0, 0, HZ + 8);
    g.addColorStop(0, 'rgba(14,16,58,0.85)');
    g.addColorStop(0.65, 'rgba(46,36,100,0.55)');
    g.addColorStop(1, 'rgba(90,70,140,0.2)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, HZ + 8);
    // 銀河：斜斜一條淡淡的光帶
    c.save();
    c.translate(W * 0.55, HZ * 0.45);
    c.rotate(-0.16);
    c.scale(1, 0.12);
    const mw = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.5);
    mw.addColorStop(0, 'rgba(220,200,255,0.32)');
    mw.addColorStop(1, 'rgba(220,200,255,0)');
    c.fillStyle = mw;
    c.fillRect(-W * 0.5, -W * 0.5, W, W);
    c.restore();
    // 很近的星空：很多小星星，一些大顆的十字星
    const rand = seeded(91);
    for (let i = 0; i < 220; i += 1) {
      const x = Math.floor(rand() * W);
      const y = Math.floor(Math.pow(rand(), 1.3) * (HZ - 4));
      const tw = 0.55 + 0.45 * Math.sin(s * (0.7 + rand() * 2.2) + i);
      const big = rand() < 0.1;
      const col = rand() < 0.2 ? '255,226,240' : rand() < 0.3 ? '210,230,255' : '255,250,236';
      px(c, `rgba(${col},${(0.45 + 0.55 * tw).toFixed(2)})`, x, y, 1, 1);
      if (big) {
        px(c, `rgba(${col},${(0.5 * tw).toFixed(2)})`, x - 2, y, 5, 1);
        px(c, `rgba(${col},${(0.5 * tw).toFixed(2)})`, x, y - 2, 1, 5);
        px(c, `rgba(${col},${(0.8 * tw).toFixed(2)})`, x - 1, y, 3, 1);
        px(c, `rgba(${col},${(0.8 * tw).toFixed(2)})`, x, y - 1, 1, 3);
      }
    }
    // 月亮（圓圓的、有一點坑）
    glow(c, MOON.x, MOON.y, 46, '255, 244, 220', 0.35);
    disc(c, '#fff6de', MOON.x, MOON.y, 11);
    disc(c, '#f1e6c8', MOON.x + 3, MOON.y + 2, 3);
    disc(c, '#f1e6c8', MOON.x - 4, MOON.y - 3, 2);
    disc(c, '#f1e6c8', MOON.x - 2, MOON.y + 5, 1.5);
    // 流星
    const m = meteorAt(s);
    if (m) {
      const len = 46;
      const hx = m.x + m.dx * m.t * 120;
      const hy = m.y + m.dy * m.t * 120;
      const fade = m.t < 0.15 ? m.t / 0.15 : 1 - Math.max(0, m.t - 0.6) / 0.4;
      for (let k = 0; k < len; k += 1) {
        const a = (1 - k / len) * fade;
        px(c, `rgba(255,252,236,${a.toFixed(2)})`, Math.round(hx - m.dx * k), Math.round(hy - m.dy * k), 1, 1);
      }
      px(c, `rgba(255,255,255,${fade.toFixed(2)})`, Math.round(hx) - 1, Math.round(hy), 2, 2);
      Object.assign(METEOR_LIGHT, { x: hx, y: hy, r: 16 * fade });
    }
  } else {
    // 太陽：柔柔的光暈
    glow(c, SUN.x, SUN.y, 130, '255, 246, 214', 0.45);
    glow(c, SUN.x, SUN.y, 44, '255, 252, 232', 0.7);
    disc(c, '#fffbe8', SUN.x, SUN.y, 13);
  }
  // 慢慢飄過的高空雲
  for (let k = 0; k < 5; k += 1) {
    const span = W + 280;
    const x = ((k * 241 + s * (2.5 + k * 0.7)) % span) - 140;
    const y = (1.6 + k * 1.05) * T;
    const al = d.night ? 0.1 : 0.42;
    const r = 15 + (k % 3) * 5;
    ell(c, x, y + 3, r * 1.9, r * 0.28, `rgba(214,206,240,${al})`);
    ell(c, x, y, r * 1.8, r * 0.32, `rgba(255,255,255,${al})`);
    ell(c, x - r * 0.5, y - r * 0.22, r * 0.9, r * 0.3, `rgba(255,255,255,${al})`);
    ell(c, x + r * 0.7, y - r * 0.12, r * 0.6, r * 0.22, `rgba(255,255,255,${al})`);
  }
  c.restore();
}

// 遠方飄過的小熱氣球（天空裡兩顆、雲海南邊一顆）
const FAR_BALLOONS: { y: number; v: number; ph: number; size: number; cols: [string, string] }[] = [
  { y: 3.2, v: 3.5, ph: 0, size: 5, cols: [CORAL.base, '#fff2dc'] },
  { y: 5.4, v: 2.2, ph: 420, size: 4, cols: [SKYB.base, '#fff2dc'] },
  { y: 42.4, v: 5.2, ph: 260, size: 8, cols: [HONEY.base, '#fff4e2'] },
];
function drawFarBalloons(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  FAR_BALLOONS.forEach((b, i) => {
    const span = W + 80;
    const dir = i === 1 ? -1 : 1;
    const t = (b.ph + d.seconds * b.v) % span;
    const x = Math.round(dir > 0 ? t - 40 : W + 40 - t);
    const y = Math.round(b.y * T + Math.sin(d.seconds * 0.6 + i) * 2);
    const r = b.size;
    if (b.y > 30) ell(c, x + 6, y + r * 3.4, r * 1.2, r * 0.35, 'rgba(120,112,190,0.22)');
    disc(c, b.cols[0], x, y, r);
    for (let k = -r; k <= r; k += 1) if (Math.abs(k) < r * 0.35) px(c, b.cols[1], x - Math.round(Math.sqrt(Math.max(0, r * r - k * k)) * 0.4), y + k, Math.max(1, Math.round(Math.sqrt(Math.max(0, r * r - k * k)) * 0.8)), 1);
    px(c, 'rgba(255,255,255,0.6)', x - Math.round(r * 0.5), y - Math.round(r * 0.5), Math.max(1, Math.round(r / 3)), Math.max(1, Math.round(r / 3)));
    px(c, '#7a5a3c', x - 1, y + r, 1, Math.round(r * 0.8));
    px(c, '#7a5a3c', x + 1, y + r, 1, Math.round(r * 0.8));
    px(c, WOOD.base, x - Math.round(r * 0.35), y + r + Math.round(r * 0.8), Math.max(2, Math.round(r * 0.7)), Math.max(2, Math.round(r * 0.5)));
  });
  c.restore();
}

// 晚上雲海上慢慢飄的小光點（像掉下來的星星）
function drawStarMotes(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (!d.night) return;
  const rand = seeded(303);
  for (let n = 0; n < 34; n += 1) {
    const bx = rand() * W;
    const by = HZ + 20 + rand() * (H - HZ - 30);
    const sp = 0.15 + rand() * 0.25;
    const ph = rand() * 6.28;
    const x = (bx + d.seconds * 3 * sp) % W;
    const y = by + Math.sin(d.seconds * sp + ph) * 6;
    if (walkable(x / T, y / T)) continue;
    const tw = 0.5 + 0.5 * Math.sin(d.seconds * (1 + sp * 3) + ph);
    px(c, `rgba(255,246,200,${(0.5 + 0.5 * tw).toFixed(2)})`, Math.round(x), Math.round(y), 1, 1);
    if (tw > 0.75) {
      px(c, `rgba(255,246,200,${(0.5 * tw).toFixed(2)})`, Math.round(x) - 1, Math.round(y), 3, 1);
      px(c, `rgba(255,246,200,${(0.5 * tw).toFixed(2)})`, Math.round(x), Math.round(y) - 1, 1, 3);
    }
  }
}

// 鳥群（白天從雲海上飛過）
function drawBirds(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (d.night) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const flocks = [
    { y: 4.2, v: 16, ph: 0, n: 5 },
    { y: 27.5, v: 12, ph: 500, n: 3 },
  ];
  for (const f of flocks) {
    const span = W + 240;
    const x0 = ((d.seconds * f.v + f.ph) % span) - 120;
    const y0 = f.y * T + Math.sin(d.seconds * 0.3 + f.ph) * 6;
    const pts: [number, number][] = [
      [0, 0],
      [-10, 5],
      [-19, 9],
      [-9, -5],
      [-18, -8],
    ];
    pts.slice(0, f.n).forEach(([dx, dy], i) => {
      const x = Math.round(x0 + dx);
      const y = Math.round(y0 + dy);
      const up = Math.sin(d.seconds * 8 + i * 1.3) > 0;
      const col = 'rgba(86,80,120,0.8)';
      px(c, col, x, y, 1, 1);
      px(c, col, x - 2, y + (up ? -1 : 1), 2, 1);
      px(c, col, x + 1, y + (up ? -1 : 1), 2, 1);
    });
  }
  c.restore();
}

// ═══════════════ 會上下浮的小島（裝飾，走不到） ═══════════════
type IsletDeco = 'tree' | 'cottage' | 'arch' | 'lamp' | 'rocks';
const ISLETS: { isle: Isle; deco: IsletDeco; fall?: number }[] = [
  { isle: { cx: 28.6, cy: 23.0, rx: 2.3, ry: 0.95, depth: 1.9, seed: 21 }, deco: 'arch' },
  { isle: { cx: 6.4, cy: 36.0, rx: 3.0, ry: 1.2, depth: 2.4, seed: 23 }, deco: 'cottage', fall: 7.6 },
  { isle: { cx: 50.8, cy: 41.0, rx: 1.9, ry: 0.85, depth: 1.6, seed: 25 }, deco: 'tree' },
  { isle: { cx: 6.2, cy: 10.6, rx: 2.2, ry: 0.9, depth: 1.8, seed: 27 }, deco: 'lamp' },
  { isle: { cx: 50.0, cy: 11.0, rx: 2.0, ry: 0.85, depth: 1.7, seed: 29 }, deco: 'tree', fall: 50.9 },
  { isle: { cx: 13.6, cy: 41.4, rx: 1.1, ry: 0.5, depth: 1.0, seed: 33 }, deco: 'rocks' },
];
const ISLET_UP = 44;
function isletSprite(k: number): HTMLCanvasElement {
  const it = ISLETS[k] ?? ISLETS[0]!;
  const i = it.isle;
  const w = Math.ceil(i.rx * 2 * T + 8);
  const h = Math.ceil((i.ry + i.depth + 1) * T) + ISLET_UP;
  return cached(`ci-islet-${k}`, w, h, (c) => {
    const ox = (i.cx - i.rx) * T - 4;
    const oy = (i.cy - i.ry) * T - ISLET_UP;
    c.translate(-ox, -oy);
    const rand = seeded(i.seed * 7);
    paintIsle(c, i, rand);
    const cx = Math.round(i.cx * T);
    const cy = Math.round(i.cy * T);
    if (it.deco === 'tree') {
      ell(c, cx + 3, cy + 2, 10, 3, 'rgba(46,96,70,0.35)');
      px(c, WOOD.dark, cx - 1, cy - 12, 3, 13);
      px(c, WOOD.base, cx - 1, cy - 12, 1, 13);
      ell(c, cx + 1, cy - 15, 11, 8, '#3f7f4a');
      ell(c, cx - 1, cy - 17, 10, 7, '#5ea455');
      ell(c, cx - 4, cy - 20, 6, 4, '#80c066');
      ell(c, cx + 4, cy - 14, 5, 3, '#4b8f4c');
      for (const [dx, dy] of [[-6, -15], [3, -20], [6, -13], [-2, -11]] as const) px(c, '#ffd0e0', cx + dx, cy + dy, 2, 2);
    } else if (it.deco === 'cottage') {
      // 小石屋：白牆、藍綠屋頂、圓窗、煙囪
      ell(c, cx + 4, cy + 3, 18, 4, 'rgba(46,96,70,0.3)');
      px(c, '#f4ede0', cx - 11, cy - 14, 20, 15);
      px(c, '#ffffff', cx - 11, cy - 14, 2, 15);
      px(c, '#d8cdb8', cx + 7, cy - 14, 2, 15);
      px(c, WOOD.dark, cx - 3, cy - 8, 6, 9);
      px(c, WOOD.base, cx - 2, cy - 7, 4, 8);
      disc(c, '#6a7fb0', cx + 4, cy - 9, 2);
      disc(c, '#6a7fb0', cx - 7, cy - 9, 2);
      c.fillStyle = ROOF.base;
      c.beginPath();
      c.moveTo(cx - 14, cy - 13);
      c.lineTo(cx - 1, cy - 26);
      c.lineTo(cx + 12, cy - 13);
      c.closePath();
      c.fill();
      c.fillStyle = ROOF.dark;
      c.beginPath();
      c.moveTo(cx - 1, cy - 26);
      c.lineTo(cx + 12, cy - 13);
      c.lineTo(cx + 2, cy - 13);
      c.closePath();
      c.fill();
      for (let y = cy - 22; y < cy - 13; y += 3) px(c, ROOF.hi, cx - 1 - (y - cy + 26), y, 2, 1);
      px(c, STONE.mid, cx + 5, cy - 26, 4, 8);
      px(c, STONE.light, cx + 5, cy - 26, 4, 1);
      ell(c, cx + 15, cy - 1, 4, 3, '#5ea455');
      px(c, '#ffd0e0', cx + 14, cy - 3, 2, 2);
    } else if (it.deco === 'arch') {
      // 小石拱門，中間吊一顆風鈴
      for (const dx of [-11, 8]) {
        px(c, STONE.mid, cx + dx, cy - 18, 4, 18);
        px(c, STONE.light, cx + dx, cy - 18, 2, 18);
      }
      c.strokeStyle = STONE.light;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx - 1, cy - 18, 10, Math.PI, 0);
      c.stroke();
      c.strokeStyle = STONE.hi;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(cx - 1, cy - 18, 11.5, Math.PI * 1.1, Math.PI * 1.6);
      c.stroke();
      px(c, '#7a6a5a', cx - 1, cy - 28, 1, 7);
      ell(c, cx + 9, cy + 1, 4, 2.5, '#5ea455');
      ell(c, cx - 12, cy + 1, 3.5, 2.2, '#4b8f4c');
    } else if (it.deco === 'lamp') {
      // 小燈塔：白身、藍頂、玻璃燈室
      ell(c, cx + 3, cy + 2, 9, 3, 'rgba(46,96,70,0.3)');
      px(c, '#f4ede0', cx - 4, cy - 20, 8, 21);
      px(c, '#ffffff', cx - 4, cy - 20, 2, 21);
      px(c, '#d8cdb8', cx + 2, cy - 20, 2, 21);
      px(c, CORAL.base, cx - 4, cy - 12, 8, 3);
      px(c, CORAL.base, cx - 4, cy - 4, 8, 3);
      px(c, '#3a3a58', cx - 3, cy - 27, 6, 7);
      px(c, ROOF.dark, cx - 5, cy - 21, 10, 2);
      c.fillStyle = ROOF.base;
      c.beginPath();
      c.moveTo(cx - 5, cy - 27);
      c.lineTo(cx, cy - 33);
      c.lineTo(cx + 5, cy - 27);
      c.closePath();
      c.fill();
    } else {
      ell(c, cx - 3, cy - 2, 4, 3, STONE.mid);
      ell(c, cx - 4, cy - 3, 3, 2, STONE.light);
      ell(c, cx + 4, cy - 1, 3, 2, '#5ea455');
    }
  });
}
function isletBob(k: number, s: number): number {
  return Math.round(Math.sin(s * 0.5 + k * 1.7) * 2.5);
}
function drawIslet(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const it = ISLETS[k];
  if (!it) return;
  const i = it.isle;
  const bob = isletBob(k, d.seconds);
  // 影子：島浮高一點，影子就小一點、淡一點
  const sh = 1 - bob * 0.04;
  ell(c, (i.cx + 0.6) * T, (i.cy + i.ry + i.depth + 1.1) * T, i.rx * 0.8 * T * sh, (0.45 + i.depth * 0.15) * T * sh, 'rgba(120,112,190,0.2)');
  const sp = isletSprite(k);
  const left = (i.cx - i.rx) * T - 4;
  const top = (i.cy - i.ry) * T - ISLET_UP + bob;
  blit(c, sp, left, top + Math.ceil((i.ry + i.depth + 1) * T) + ISLET_UP);
  if (it.fall !== undefined) waterfall(c, it.fall * T, southY(i, it.fall * T) + bob - 1, cliffDepth(i, it.fall * T) + 14, d, 3, k);
  if (it.deco === 'lamp' && d.night) {
    const x = Math.round(i.cx * T);
    const y = Math.round(i.cy * T) - 25 + bob;
    px(c, '#fff1b8', x - 2, y, 4, 4);
  }
  if (it.deco === 'arch') {
    const x = i.cx * T - 1 + Math.sin(d.seconds * 1.8) * 1.2;
    const y = i.cy * T - 21 + bob;
    px(c, HONEY.base, Math.round(x) - 2, Math.round(y), 4, 3);
    px(c, HONEY.hi, Math.round(x) - 2, Math.round(y), 1, 2);
    px(c, '#f4ede0', Math.round(x), Math.round(y) + 3, 1, 4);
  }
}

// 瀑布：x、上緣 y、長度（px），寬 w
function waterfall(c: CanvasRenderingContext2D, x: number, y: number, len: number, d: DrawCtx, w: number, k: number): void {
  const X = Math.round(x - w / 2);
  const Y = Math.round(y);
  const L = Math.round(len);
  const g = c.createLinearGradient(0, Y, 0, Y + L);
  g.addColorStop(0, 'rgba(160,214,244,0.95)');
  g.addColorStop(0.7, 'rgba(206,234,252,0.85)');
  g.addColorStop(1, 'rgba(240,248,255,0.2)');
  c.fillStyle = g;
  c.fillRect(X, Y, w, L);
  px(c, 'rgba(255,255,255,0.75)', X + 1, Y, 1, L - 4);
  for (let n = 0; n < 4 + Math.round(L / 12); n += 1) {
    const t = (d.seconds * (0.9 + (n % 3) * 0.15) + n / 5 + k * 0.3) % 1;
    px(c, 'rgba(255,255,255,0.9)', X + (n % w), Math.round(Y + t * (L - 3)), 1, 3);
  }
  px(c, 'rgba(230,246,255,0.95)', X - 1, Y, w + 2, 2);
  // 掉進雲裡的水霧
  const by = Y + L;
  for (let n = 0; n < 3; n += 1) {
    const p = (d.seconds * 0.6 + n / 3 + k * 0.2) % 1;
    ell(c, x + (n - 1) * 4 + Math.sin(d.seconds + n) * 1.5, by - 2 - p * 5, 3 + p * 4, 1.6 + p * 1.6, `rgba(255,255,255,${(0.85 * (1 - p)).toFixed(2)})`);
  }
  ell(c, x, by, w + 6, 3, 'rgba(255,255,255,0.75)');
}

// 花園島的瀑布：從小溪流到島邊、沿著側面掉進雲裡
function drawGardenFall(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = CI.fall.x * T;
  const y = southY(GARDEN, x) - 1;
  waterfall(c, x, y, cliffDepth(GARDEN, x) + 22, d, 5, 9);
}
// 池塘和小溪的閃光
function drawPondSparkle(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = CI.pond;
  for (let n = 0; n < 3; n += 1) {
    const t = (d.seconds * 0.7 + n / 3) % 1;
    const a = Math.sin(t * Math.PI);
    px(c, `rgba(255,255,255,${(0.9 * a).toFixed(2)})`, Math.round(p.x * T - 10 + n * 9), Math.round(p.y * T - 3 + (n % 2) * 4), 2, 1);
  }
  const fx = CI.fall.x * T;
  const sy = southY(GARDEN, fx);
  for (let n = 0; n < 3; n += 1) {
    const t = (d.seconds * 0.5 + n / 3) % 1;
    const qx = p.x * T - 6 + (fx + 8 - (p.x * T - 6)) * t * 0.9;
    const qy = p.y * T + 6 + (sy - p.y * T - 6) * t;
    px(c, 'rgba(255,255,255,0.85)', Math.round(qx), Math.round(qy), 1, 1);
  }
}

// ═══════════════ 瞭望島 ═══════════════
// 石造瞭望塔：圓柱形的石牆、一圈觀景台、藍綠尖頂、旗子；晚上塔頂的燈會亮
const TOWER_W = 52;
const TOWER_H = 122;
function towerSprite(): HTMLCanvasElement {
  return cached('ci-tower', TOWER_W, TOWER_H, (c) => {
    const w = TOWER_W;
    const h = TOWER_H;
    const cx = w / 2;
    const r = 15;
    const bodyTop = 44;
    // 地上的影子
    ell(c, cx + 4, h - 3, r + 8, 4, 'rgba(46,96,70,0.35)');
    // 塔身：一圈圈錯縫的石塊，左亮右暗（圓柱）
    const cols = ['#f1ebdf', '#e6ddcd', '#d8cdb9', '#c5b9a4', '#ab9e8a'];
    for (let y = bodyTop; y < h - 4; y += 1) {
      const row = Math.floor((y - bodyTop) / 6);
      for (let x = -r; x < r; x += 1) {
        const u = (x + 0.5) / r;
        const shade = Math.min(cols.length - 1, Math.max(0, Math.floor((u + 0.6) * 2.6)));
        const joint = (Math.floor((Math.asin(Math.max(-1, Math.min(1, u))) * 6) + row * 0.5) % 2 === 0 && Math.abs(Math.asin(Math.max(-1, Math.min(1, u))) * 6 % 1) < 0.08);
        let col = cols[shade] ?? cols[2]!;
        if ((y - bodyTop) % 6 === 5 || joint) col = '#a3967f';
        c.fillStyle = col;
        c.fillRect(cx + x, y, 1, 1);
      }
    }
    // 底部的弧形（圓柱底）
    c.fillStyle = '#9a8d78';
    c.beginPath();
    c.ellipse(cx, h - 4, r, 3, 0, 0, Math.PI);
    c.fill();
    // 門（拱形、木門）、窗
    c.fillStyle = WOOD.deep;
    c.beginPath();
    c.arc(cx - 2, h - 18, 6, Math.PI, 0);
    c.fill();
    px(c, WOOD.deep, cx - 8, h - 18, 12, 15);
    px(c, WOOD.base, cx - 7, h - 18, 10, 14);
    px(c, WOOD.dark, cx - 2, h - 18, 1, 14);
    px(c, WOOD.hi, cx - 7, h - 18, 1, 14);
    px(c, HONEY.base, cx + 1, h - 11, 1, 1);
    for (const y of [bodyTop + 14, bodyTop + 38]) {
      c.fillStyle = '#4b4f78';
      c.beginPath();
      c.arc(cx - 3, y, 3, Math.PI, 0);
      c.fill();
      px(c, '#4b4f78', cx - 6, y, 6, 6);
      px(c, '#8fb0d8', cx - 5, y, 1, 4);
      px(c, STONE.hi, cx - 7, y + 6, 8, 1);
    }
    // 長春藤從底下爬上來
    for (let k = 0; k < 26; k += 1) {
      const y = h - 6 - k;
      const x = cx - r + 2 + Math.round(Math.sin(k * 0.5) * 1.5);
      px(c, k % 3 === 0 ? '#6db35c' : '#4f8f4c', x, y, 2, 1);
      if (k % 4 === 0) px(c, '#74b960', x + 2, y, 2, 1);
    }
    for (let k = 0; k < 14; k += 1) px(c, k % 3 === 0 ? '#6db35c' : '#4f8f4c', cx + r - 4 + Math.round(Math.sin(k) * 1.2), h - 6 - k, 2, 1);
    // 觀景台：往外挑出的一圈石台＋欄杆
    const deckY = bodyTop;
    c.fillStyle = '#b8ab95';
    c.beginPath();
    c.ellipse(cx, deckY + 2, r + 6, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = STONE.light;
    c.beginPath();
    c.ellipse(cx, deckY, r + 6, 4.5, 0, 0, Math.PI * 2);
    c.fill();
    for (let x = cx - r - 5; x <= cx + r + 5; x += 3) px(c, '#7a6a5a', x, deckY - 8, 1, 7);
    px(c, WOOD.dark, cx - r - 6, deckY - 9, (r + 6) * 2, 2);
    px(c, WOOD.hi, cx - r - 6, deckY - 9, (r + 6) * 2, 1);
    // 頂上的小屋（燈室）＋尖頂
    px(c, '#e9e1d2', cx - 10, deckY - 18, 20, 18);
    px(c, '#ffffff', cx - 10, deckY - 18, 3, 18);
    px(c, '#c9bda8', cx + 7, deckY - 18, 3, 18);
    px(c, '#3e4470', cx - 6, deckY - 15, 12, 9);
    px(c, '#9cc0e6', cx - 5, deckY - 14, 3, 3);
    px(c, '#e9e1d2', cx - 1, deckY - 15, 1, 9);
    c.fillStyle = ROOF.base;
    c.beginPath();
    c.moveTo(cx - 14, deckY - 17);
    c.lineTo(cx, deckY - 40);
    c.lineTo(cx + 14, deckY - 17);
    c.closePath();
    c.fill();
    c.fillStyle = ROOF.dark;
    c.beginPath();
    c.moveTo(cx, deckY - 40);
    c.lineTo(cx + 14, deckY - 17);
    c.lineTo(cx + 3, deckY - 17);
    c.closePath();
    c.fill();
    for (let y = deckY - 34; y < deckY - 17; y += 4) {
      const half = ((y - (deckY - 40)) / 23) * 14;
      px(c, ROOF.hi, Math.round(cx - half), y, Math.round(half), 1);
    }
    px(c, ROOF.dark, cx - 15, deckY - 18, 30, 2);
    px(c, HONEY.base, cx - 1, deckY - 44, 2, 5);
    disc(c, HONEY.hi, cx, deckY - 45, 1.5);
  });
}
function drawTower(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = Math.round(CI.tower.x * T - TOWER_W / 2);
  const by = Math.round(CI.tower.y * T) + 3;
  blit(c, towerSprite(), x, by);
  // 頂上的旗子
  const fx = x + TOWER_W / 2;
  const fy = by - TOWER_H + 44 - 46;
  px(c, '#6b5a4a', fx, fy - 12, 1, 12);
  for (let k = 0; k < 9; k += 1) {
    const wave = Math.round(Math.sin(d.seconds * 4 - k * 0.7) * 1.2);
    px(c, k < 5 ? CORAL.base : CORAL.dark, fx + 1 + k, fy - 12 + wave, 1, Math.max(1, 5 - Math.floor(k / 2)));
  }
  if (d.night) {
    const lx = x + TOWER_W / 2;
    const ly = by - TOWER_H + 44 - 10;
    px(c, '#ffe7a0', lx - 6, ly - 4, 12, 9);
    px(c, '#fff6d0', lx - 5, ly - 3, 3, 3);
  }
}

// 小風車：木造的身體、紅頂，四片帆慢慢轉
function millSprite(): HTMLCanvasElement {
  return cached('ci-mill', 40, 60, (c) => {
    const cx = 20;
    const h = 60;
    ell(c, cx + 3, h - 3, 16, 4, 'rgba(46,96,70,0.35)');
    c.fillStyle = '#efe4cf';
    c.beginPath();
    c.moveTo(cx - 12, h - 3);
    c.lineTo(cx - 8, h - 40);
    c.lineTo(cx + 8, h - 40);
    c.lineTo(cx + 12, h - 3);
    c.closePath();
    c.fill();
    c.fillStyle = '#d4c6aa';
    c.beginPath();
    c.moveTo(cx + 3, h - 3);
    c.lineTo(cx + 2, h - 40);
    c.lineTo(cx + 8, h - 40);
    c.lineTo(cx + 12, h - 3);
    c.closePath();
    c.fill();
    for (let y = h - 36; y < h - 4; y += 5) px(c, 'rgba(150,130,100,0.35)', cx - 11, y, 22, 1);
    px(c, WOOD.deep, cx - 4, h - 14, 7, 11);
    px(c, WOOD.base, cx - 3, h - 13, 5, 10);
    px(c, '#4b4f78', cx - 3, h - 30, 5, 6);
    px(c, '#9cc0e6', cx - 2, h - 29, 1, 3);
    c.fillStyle = CORAL.base;
    c.beginPath();
    c.moveTo(cx - 11, h - 39);
    c.quadraticCurveTo(cx, h - 56, cx + 11, h - 39);
    c.closePath();
    c.fill();
    c.fillStyle = CORAL.dark;
    c.beginPath();
    c.moveTo(cx + 2, h - 50);
    c.quadraticCurveTo(cx + 8, h - 48, cx + 11, h - 39);
    c.lineTo(cx + 2, h - 39);
    c.closePath();
    c.fill();
    px(c, CORAL.hi, cx - 6, h - 46, 5, 1);
    px(c, CORAL.dark, cx - 12, h - 40, 24, 2);
  });
}
function drawMill(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(CI.mill.x * T);
  const by = Math.round(CI.mill.y * T) + 3;
  blit(c, millSprite(), cx - 20, by);
  // 帆：四片木框帆布
  const hx = cx;
  const hy = by - 42;
  const rot = d.seconds * 0.9;
  for (let k = 0; k < 4; k += 1) {
    const a = rot + (k * Math.PI) / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pt = (along: number, side: number): [number, number] => [hx + ca * along - sa * side, hy + sa * along + ca * side];
    c.fillStyle = k % 2 ? '#fbf6ea' : '#f3ead6';
    c.beginPath();
    const p1 = pt(5, 0);
    const p2 = pt(24, 0);
    const p3 = pt(24, 6);
    const p4 = pt(7, 5);
    c.moveTo(p1[0], p1[1]);
    c.lineTo(p2[0], p2[1]);
    c.lineTo(p3[0], p3[1]);
    c.lineTo(p4[0], p4[1]);
    c.closePath();
    c.fill();
    c.strokeStyle = WOOD.dark;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(p2[0], p2[1]);
    c.stroke();
    c.strokeStyle = 'rgba(134,89,58,0.6)';
    c.lineWidth = 0.8;
    for (const f of [11, 17]) {
      const a1 = pt(f, 0);
      const a2 = pt(f, 5.5);
      c.beginPath();
      c.moveTo(a1[0], a1[1]);
      c.lineTo(a2[0], a2[1]);
      c.stroke();
    }
  }
  disc(c, WOOD.deep, hx, hy, 2);
  px(c, HONEY.hi, hx, hy - 1, 1, 1);
}

// 望遠鏡（黃銅、三腳架，朝北）
function drawScope(c: CanvasRenderingContext2D): void {
  const x = Math.round(CI.scope.x * T);
  const by = Math.round(CI.scope.y * T);
  ell(c, x + 2, by, 7, 2, 'rgba(46,96,70,0.35)');
  px(c, WOOD.dark, x - 5, by - 9, 1, 9);
  px(c, WOOD.dark, x + 4, by - 9, 1, 9);
  px(c, WOOD.deep, x, by - 9, 1, 8);
  px(c, WOOD.base, x - 3, by - 11, 7, 2);
  px(c, '#a87d36', x - 3, by - 18, 7, 6);
  px(c, '#d9ad57', x - 2, by - 20, 5, 4);
  px(c, '#f2d58a', x - 2, by - 20, 2, 4);
  px(c, '#7c5b2b', x - 3, by - 13, 7, 1);
  px(c, '#2e2a40', x - 1, by - 21, 3, 1);
}

// 北緣的木樁圍欄（長椅後面，看出去是天空）
function drawFence(c: CanvasRenderingContext2D): void {
  const xs: number[] = [];
  for (let x = 23.4; x <= 33.2; x += 0.85) xs.push(x);
  const pts = xs.map((x) => [Math.round(x * T), Math.round(((isleEdges(LOOK, x)?.n ?? 8.4) + 0.42) * T)] as [number, number]);
  // 繩子
  c.strokeStyle = '#cdb68a';
  c.lineWidth = 1;
  for (const off of [6, 3]) {
    c.beginPath();
    pts.forEach(([x, y], k) => {
      if (k === 0) c.moveTo(x, y - off);
      else {
        const [px0, py0] = pts[k - 1]!;
        c.quadraticCurveTo((px0 + x) / 2, (py0 + y) / 2 - off + 1.5, x, y - off);
      }
    });
    c.stroke();
  }
  for (const [x, y] of pts) {
    px(c, WOOD.dark, x - 1, y - 9, 3, 10);
    px(c, WOOD.hi, x - 1, y - 9, 1, 10);
    px(c, WOOD.deep, x - 1, y - 10, 3, 1);
  }
}

// 看遠方的長椅（背對畫面）：座板畫在人後面、椅背畫在人前面
function lookBenchSeat(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(LOOK_BENCH_Y * T);
  const half = 21;
  ell(c, cx + 2, by + 1, half + 2, 3, 'rgba(46,96,70,0.35)');
  px(c, WOOD.deep, cx - half + 2, by - 4, 2, 5);
  px(c, WOOD.deep, cx + half - 4, by - 4, 2, 5);
  px(c, WOOD.base, cx - half, by - 7, half * 2, 4);
  px(c, WOOD.hi, cx - half, by - 7, half * 2, 1);
  px(c, WOOD.dark, cx - half, by - 4, half * 2, 1);
}
function lookBenchBack(c: CanvasRenderingContext2D, i: number): void {
  const bx = LOOK_BENCHES[Math.floor(i / 2)] ?? 26;
  const cx = Math.round(bx * T);
  const by = Math.round(LOOK_BENCH_Y * T);
  const half = 21;
  const left = i % 2 === 0 ? cx - half : cx;
  const w = half;
  for (let x = left + 3; x < left + w - 1; x += 5) px(c, WOOD.deep, x, by - 9, 2, 6);
  px(c, WOOD.base, left, by - 12, w, 3);
  px(c, WOOD.hi, left, by - 12, w, 1);
  px(c, WOOD.dark, left, by - 10, w, 1);
  px(c, WOOD.base, left, by - 4, w, 2);
  px(c, WOOD.hi, left, by - 4, w, 1);
  const post = i % 2 === 0 ? cx - half : cx + half - 3;
  px(c, WOOD.dark, post, by - 14, 3, 15);
  px(c, WOOD.hi, post, by - 14, 1, 15);
  // 扶手上的小雲朵雕刻
  ell(c, post + 1.5, by - 15, 3, 1.8, '#f6f2ff');
}

// ═══════════════ 樹屋島 ═══════════════
// 大樹（樹幹、根、一團團的樹冠）＋樹上的小屋和繩梯
const TREE_W = 176;
const TREE_H = 150;
const TREE_CLUMPS: [number, number, number][] = [
  [-46, -58, 26],
  [44, -60, 27],
  [-20, -82, 30],
  [22, -88, 30],
  [0, -104, 26],
  [-52, -84, 20],
  [54, -86, 21],
  [-30, -110, 18],
  [32, -112, 18],
  [0, -64, 28],
];
function treeSprite(): HTMLCanvasElement {
  return cached('ci-tree', TREE_W, TREE_H, (c) => {
    const cx = TREE_W / 2;
    const by = TREE_H - 4;
    const rand = seeded(616);
    // 根（往四邊爬）
    for (const [dx, len] of [[-1, 22], [1, 20], [-1, 12], [1, 13]] as const) {
      for (let k = 0; k < len; k += 1) {
        const x = cx + dx * (6 + k);
        const y = by - 2 + Math.round(k * 0.18);
        px(c, WOOD.dark, x, y - (len > 15 ? 2 : 1), 2, len > 15 ? 4 : 3);
        px(c, WOOD.base, x, y - (len > 15 ? 2 : 1), 2, 1);
      }
    }
    // 樹幹（往上收、兩根大枝）
    for (let y = by; y > by - 66; y -= 1) {
      const t = (by - y) / 66;
      const half = Math.round(11 - t * 4);
      px(c, '#7a5236', cx - half, y, half * 2, 1);
      px(c, '#9a6c46', cx - half, y, Math.round(half * 0.7), 1);
      px(c, '#5c3c28', cx + half - 3, y, 3, 1);
    }
    for (let y = by - 4; y > by - 60; y -= 7) px(c, 'rgba(60,35,20,0.5)', cx - 3 + ((y * 3) % 7), y, 1, 5);
    c.strokeStyle = '#7a5236';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - 4, by - 50);
    c.quadraticCurveTo(cx - 24, by - 60, cx - 44, by - 66);
    c.moveTo(cx + 4, by - 54);
    c.quadraticCurveTo(cx + 24, by - 62, cx + 44, by - 70);
    c.stroke();
    c.lineCap = 'butt';
    // 樹冠：先畫一層暗的底，再畫亮的
    const top = by;
    for (const [dx, dy, r] of TREE_CLUMPS) ell(c, cx + dx + 3, top + dy + 5, r, r * 0.82, '#2f6a3e');
    for (const [dx, dy, r] of TREE_CLUMPS) ell(c, cx + dx, top + dy, r, r * 0.8, '#4c9550');
    for (const [dx, dy, r] of TREE_CLUMPS) ell(c, cx + dx - r * 0.22, top + dy - r * 0.25, r * 0.7, r * 0.52, '#66ae5a');
    for (const [dx, dy, r] of TREE_CLUMPS) ell(c, cx + dx - r * 0.38, top + dy - r * 0.42, r * 0.36, r * 0.24, '#8ccb6c');
    // 葉子的紋理（一小撮一小撮）
    for (let n = 0; n < 150; n += 1) {
      const cl = TREE_CLUMPS[Math.floor(rand() * TREE_CLUMPS.length)] ?? TREE_CLUMPS[0]!;
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * cl[2] * 0.85;
      const x = Math.round(cx + cl[0] + Math.cos(a) * rr);
      const y = Math.round(top + cl[1] + Math.sin(a) * rr * 0.8);
      const lit = Math.sin(a) < -0.2 && Math.cos(a) < 0.3;
      px(c, lit ? '#a5da7e' : '#3d7f46', x, y, 2, 1);
      px(c, lit ? '#8ccb6c' : '#336f40', x + 1, y + 1, 1, 1);
    }
    // 樹冠裡的小花（淡粉）
    for (let n = 0; n < 14; n += 1) {
      const cl = TREE_CLUMPS[Math.floor(rand() * TREE_CLUMPS.length)] ?? TREE_CLUMPS[0]!;
      const x = Math.round(cx + cl[0] + (rand() - 0.5) * cl[2] * 1.2);
      const y = Math.round(top + cl[1] + (rand() - 0.6) * cl[2] * 0.9);
      px(c, '#ffd6e4', x, y, 2, 2);
      px(c, '#fff4f8', x, y, 1, 1);
    }
    // 樹屋：搭在兩根大枝上的木屋（木平台、木板牆、藍綠屋頂、圓窗、小門廊）
    const hx = cx + 6;
    const hy = by - 70;
    px(c, WOOD.deep, hx - 26, hy, 52, 4);
    px(c, WOOD.base, hx - 26, hy - 1, 52, 2);
    px(c, WOOD.hi, hx - 26, hy - 1, 52, 1);
    for (let x = hx - 25; x < hx + 26; x += 6) px(c, WOOD.dark, x, hy + 1, 1, 3);
    // 平台下的斜撐
    c.strokeStyle = WOOD.dark;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(hx - 20, hy + 3);
    c.lineTo(cx - 4, hy + 16);
    c.moveTo(hx + 20, hy + 3);
    c.lineTo(cx + 6, hy + 16);
    c.stroke();
    // 牆
    px(c, '#d7aa72', hx - 17, hy - 22, 30, 21);
    for (let y = hy - 22; y < hy - 1; y += 4) {
      px(c, '#c4955f', hx - 17, y + 3, 30, 1);
      px(c, '#e6bd88', hx - 17, y, 30, 1);
    }
    px(c, '#b48352', hx + 9, hy - 22, 4, 21);
    // 圓窗、門
    disc(c, WOOD.deep, hx - 8, hy - 12, 5);
    disc(c, '#4b4f78', hx - 8, hy - 12, 4);
    px(c, '#9cc0e6', hx - 10, hy - 14, 2, 2);
    px(c, WOOD.deep, hx - 8, hy - 16, 1, 8);
    px(c, WOOD.deep, hx - 12, hy - 12, 8, 1);
    px(c, WOOD.deep, hx + 2, hy - 15, 8, 14);
    px(c, '#8a5a3a', hx + 3, hy - 14, 6, 13);
    px(c, HONEY.base, hx + 7, hy - 8, 1, 1);
    // 屋頂
    c.fillStyle = ROOF.base;
    c.beginPath();
    c.moveTo(hx - 22, hy - 20);
    c.lineTo(hx - 2, hy - 38);
    c.lineTo(hx + 18, hy - 20);
    c.closePath();
    c.fill();
    c.fillStyle = ROOF.dark;
    c.beginPath();
    c.moveTo(hx - 2, hy - 38);
    c.lineTo(hx + 18, hy - 20);
    c.lineTo(hx + 2, hy - 20);
    c.closePath();
    c.fill();
    for (let y = hy - 34; y < hy - 20; y += 3) {
      const half = ((y - (hy - 38)) / 18) * 20;
      for (let x = Math.round(hx - 2 - half); x < hx - 2; x += 4) px(c, ROOF.hi, x, y, 2, 1);
    }
    px(c, ROOF.dark, hx - 23, hy - 21, 42, 2);
    // 小煙囪
    px(c, STONE.mid, hx + 8, hy - 36, 4, 9);
    px(c, STONE.light, hx + 8, hy - 36, 4, 1);
    // 門廊欄杆
    for (let x = hx - 26; x < hx - 18; x += 3) px(c, WOOD.dark, x, hy - 6, 1, 6);
    for (let x = hx + 14; x < hx + 26; x += 3) px(c, WOOD.dark, x, hy - 6, 1, 6);
    px(c, WOOD.base, hx - 26, hy - 7, 8, 1);
    px(c, WOOD.base, hx + 14, hy - 7, 12, 1);
    // 前面垂下來的幾片葉子（蓋住樹屋的下緣一點）
    for (const [dx, dy, r] of [[-30, 6, 9], [30, 4, 10], [-14, 10, 6]] as const) {
      ell(c, hx + dx, hy + dy, r, r * 0.7, '#4c9550');
      ell(c, hx + dx - 2, hy + dy - 2, r * 0.6, r * 0.4, '#66ae5a');
    }
    // 繩梯（從平台垂到地上）
    const lx = cx - 14;
    for (const x of [lx, lx + 7]) px(c, '#cdb68a', x, hy + 2, 1, by - 4 - hy);
    for (let y = hy + 6; y < by - 4; y += 5) px(c, WOOD.base, lx, y, 8, 1);
  });
}
function drawTree(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(CI.trunk.x * T);
  const by = Math.round(CI.trunk.y * T) + 4;
  blit(c, treeSprite(), cx - TREE_W / 2, by);
  // 晚上樹屋的窗亮起來
  if (d.night) {
    disc(c, '#ffd98a', cx + 6 - 8, by - 4 - 70 - 12, 4);
    px(c, '#ffd98a', cx + 6 + 3, by - 4 - 70 - 14, 6, 13);
  }
  // 掉下來的葉子
  for (let n = 0; n < 3; n += 1) {
    const t = (d.seconds * 0.12 + n / 3) % 1;
    const x = cx - 40 + n * 38 + Math.sin(d.seconds * 1.4 + n * 2) * 6;
    const y = by - 70 + t * 80;
    px(c, `rgba(130,190,90,${(1 - t).toFixed(2)})`, Math.round(x), Math.round(y), 2, 1);
  }
}

// 鞦韆（掛在大樹西邊的枝上，輕輕晃）
const SWING = { x: 4.4, y: 21.2 };
function drawSwing(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const ax = Math.round(SWING.x * T);
  const top = Math.round(CI.trunk.y * T) + 4 - 66;
  const by = Math.round(SWING.y * T);
  const sw = Math.sin(d.seconds * 1.3) * 3;
  // 支架（樹枝伸不到，自己搭一個木架）
  px(c, WOOD.dark, ax - 10, top + 30, 2, by - top - 30);
  px(c, WOOD.dark, ax + 9, top + 30, 2, by - top - 30);
  px(c, WOOD.base, ax - 12, top + 29, 25, 3);
  px(c, WOOD.hi, ax - 12, top + 29, 25, 1);
  c.strokeStyle = '#cdb68a';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(ax - 6, top + 32);
  c.lineTo(ax - 6 + sw, by - 6);
  c.moveTo(ax + 5, top + 32);
  c.lineTo(ax + 5 + sw, by - 6);
  c.stroke();
  px(c, WOOD.base, Math.round(ax - 8 + sw), by - 7, 16, 3);
  px(c, WOOD.hi, Math.round(ax - 8 + sw), by - 7, 16, 1);
  ell(c, ax + sw * 0.5, by + 1, 8, 2, 'rgba(46,96,70,0.3)');
}

// 樹屋平台：木板地、前緣看得到厚度、圓地毯、樹蔭的光斑（畫一次存起來）
const DECK_PAD = 6;
function deckSprite(): HTMLCanvasElement {
  const dk = CI.deck;
  const w = Math.round((dk.x1 - dk.x0) * T) + DECK_PAD * 2;
  const h = Math.round((dk.y1 - dk.y0) * T) + 10;
  return cached('ci-deck', w, h, (c) => {
    const x0 = DECK_PAD;
    const x1 = w - DECK_PAD;
    const y0 = 0;
    const y1 = h - 10;
    px(c, 'rgba(46,96,70,0.35)', x0 + 3, y1 + 2, x1 - x0, 5);
    let k = 0;
    for (let y = y0; y < y1; y += 4) {
      const tone = [WOOD.base, '#c08d5a', '#ab794a'][k % 3] ?? WOOD.base;
      px(c, tone, x0, y, x1 - x0, 3);
      px(c, WOOD.hi, x0, y, x1 - x0, 1);
      px(c, WOOD.dark, x0, y + 3, x1 - x0, 1);
      for (let x = x0 + ((k * 23) % 40) + 10; x < x1; x += 46) px(c, WOOD.dark, x, y, 1, 3);
      k += 1;
    }
    px(c, WOOD.dark, x0, y1, x1 - x0, 4);
    px(c, WOOD.deep, x0, y1 + 4, x1 - x0, 1);
    for (let x = x0 + 4; x < x1; x += 24) px(c, WOOD.deep, x, y1, 2, 4);
    // 兩張小桌底下的圓地毯
    for (const [tx, col, edge] of [
      [TREE_TABLES[0]!, '#e9d6b4', CORAL.base],
      [TREE_TABLES[1]!, '#dfe6f2', SKYB.base],
    ] as const) {
      const cx = (tx - dk.x0) * T + DECK_PAD;
      const cy = (TREE_TABLE_Y - dk.y0) * T - 3;
      ell(c, cx, cy, 26, 9, edge);
      ell(c, cx, cy, 24, 8, col);
      c.strokeStyle = 'rgba(0,0,0,0.08)';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(cx, cy, 17, 5.5, 0, 0, Math.PI * 2);
      c.stroke();
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) px(c, edge, Math.round(cx + Math.cos(a) * 27), Math.round(cy + Math.sin(a) * 9.5), 1, 2);
    }
    // 樹蔭：大樹的影子落在平台上，帶一點點光斑
    const tx = (CI.trunk.x - dk.x0) * T + DECK_PAD;
    c.save();
    c.translate(tx + 4, 4);
    c.scale(1, 0.4);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 80);
    g.addColorStop(0, 'rgba(40,70,60,0.34)');
    g.addColorStop(0.7, 'rgba(40,70,60,0.2)');
    g.addColorStop(1, 'rgba(40,70,60,0)');
    c.fillStyle = g;
    c.fillRect(-80, -80, 160, 160);
    c.restore();
    const rand = seeded(77);
    for (let n = 0; n < 14; n += 1) {
      const x = tx + (rand() - 0.5) * 120;
      const y = 3 + rand() * (y1 - 8);
      ell(c, x, y, 2.5 + rand() * 2, 1.2, 'rgba(255,240,190,0.28)');
    }
  });
}
function drawDeck(c: CanvasRenderingContext2D): void {
  const dk = CI.deck;
  const sp = deckSprite();
  blit(c, sp, Math.round(dk.x0 * T) - DECK_PAD, Math.round(dk.y1 * T) + 10);
}
// 平台前緣的矮欄杆（繩子、幾根木樁、兩邊的盆栽）
function drawDeckRail(c: CanvasRenderingContext2D): void {
  const dk = CI.deck;
  const x0 = Math.round(dk.x0 * T) + 1;
  const x1 = Math.round(dk.x1 * T) - 2;
  const by = Math.round(dk.y1 * T) + 1;
  c.strokeStyle = '#cdb68a';
  c.lineWidth = 1;
  c.beginPath();
  const posts: number[] = [];
  for (let x = x0; x <= x1; x += Math.round((x1 - x0) / 6)) posts.push(x);
  posts.forEach((x, k) => {
    if (k === 0) c.moveTo(x + 1, by - 7);
    else c.quadraticCurveTo((posts[k - 1]! + x) / 2, by - 4, x + 1, by - 7);
  });
  c.stroke();
  for (const x of posts) {
    px(c, WOOD.deep, x, by - 9, 3, 9);
    px(c, WOOD.base, x, by - 9, 1, 9);
  }
  for (const x of [x0 - 2, x1 - 4]) {
    px(c, '#c46f52', x - 3, by - 8, 10, 8);
    px(c, '#e08a68', x - 3, by - 8, 10, 2);
    ell(c, x + 2, by - 11, 7, 5, '#4c9550');
    ell(c, x + 1, by - 13, 4.5, 3, '#74b960');
    px(c, '#ffd0e0', x - 1, by - 14, 2, 2);
    px(c, '#fff6d8', x + 4, by - 12, 2, 2);
  }
}
// 樹蔭下的小木桌（坐的人畫在它後面，桌面會蓋住腿）
function drawTreeTable(c: CanvasRenderingContext2D, x: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(TREE_TABLE_Y * T);
  ell(c, cx + 1, by + 1, 9, 2, 'rgba(60,40,30,0.3)');
  px(c, WOOD.deep, cx - 1, by - 7, 3, 8);
  px(c, WOOD.dark, cx - 4, by, 9, 1);
  ell(c, cx, by - 9, 9, 4, WOOD.dark);
  ell(c, cx, by - 10, 9, 3.5, '#c99560');
  ell(c, cx - 2, by - 11, 5, 1.5, '#dcaa74');
  // 桌上：一杯茶（冒煙）、一本攤開的筆記本
  if (k === 0) {
    px(c, '#fbf6ea', cx - 6, by - 12, 5, 3);
    px(c, '#e0d6c4', cx - 6, by - 10, 5, 1);
    px(c, '#5a6fa8', cx - 4, by - 12, 1, 2);
    px(c, '#f2f2f6', cx + 2, by - 13, 3, 3);
    px(c, '#c9a27a', cx + 2, by - 13, 3, 1);
  } else {
    px(c, '#fbf6ea', cx - 5, by - 12, 4, 2);
    px(c, '#fbf6ea', cx - 1, by - 12, 4, 2);
    px(c, '#c9c0b0', cx - 1, by - 12, 1, 2);
    px(c, '#f2f2f6', cx + 3, by - 14, 3, 3);
    px(c, '#c9a27a', cx + 3, by - 14, 3, 1);
  }
  for (let j = 0; j < 2; j += 1) {
    const t = (d.seconds * 0.5 + j / 2 + k * 0.3) % 1;
    px(c, `rgba(255,255,255,${(0.7 * (1 - t)).toFixed(2)})`, Math.round(cx + (k ? 4 : 3) + Math.sin(d.seconds * 2 + j) * 1.2), Math.round(by - 15 - t * 8), 1, 2);
  }
}
// 平台上的小板凳（坐墊）
function drawStool(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const col = [CORAL, SKYB, HONEY, CORAL][k] ?? CORAL;
  px(c, WOOD.deep, cx - 4, by - 3, 2, 4);
  px(c, WOOD.deep, cx + 2, by - 3, 2, 4);
  px(c, WOOD.base, cx - 5, by - 5, 10, 2);
  px(c, col.base, cx - 5, by - 7, 10, 2);
  px(c, col.hi, cx - 5, by - 7, 10, 1);
}

// 平台上方的燈串（掛在大樹和兩根燈柱之間）
function drawStringLights(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const pts: [number, number][] = [
    [CI.deck.x0 * T + 2, CI.deck.y0 * T - 28],
    [CI.trunk.x * T - 8, CI.trunk.y * T - 30],
    [CI.trunk.x * T + 8, CI.trunk.y * T - 30],
    [CI.deck.x1 * T - 2, CI.deck.y0 * T - 28],
  ];
  const segs: [[number, number], [number, number]][] = [
    [pts[0]!, pts[1]!],
    [pts[2]!, pts[3]!],
  ];
  const cols = ['#ffe2a0', '#ffc6d8', '#c6e6ff', '#fff2c8'];
  segs.forEach(([a, b], si) => {
    c.strokeStyle = 'rgba(80,60,50,0.7)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 10, b[0], b[1]);
    c.stroke();
    for (let k = 1; k < 8; k += 1) {
      const t = k / 8;
      const mx = (a[0] + b[0]) / 2;
      const my = Math.max(a[1], b[1]) + 10;
      const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0];
      const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1];
      const on = d.night && Math.sin(d.seconds * 2 + k + si) > -0.6;
      px(c, on ? (cols[k % 4] ?? '#fff') : '#e8e2d6', Math.round(x) - 1, Math.round(y) + 1, 2, 3);
    }
  });
}

// ═══════════════ 花園島 ═══════════════
// 風鈴架：兩根木柱、一根橫樑，下面吊一排玻璃風鈴（跟著風擺，偶爾閃光）
function drawChimes(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(CI.chimes.x * T);
  const by = Math.round(CI.chimes.y * T);
  const x0 = cx - 14;
  const x1 = cx + 13;
  for (const x of [x0, x1]) {
    ell(c, x + 2, by + 1, 4, 1.5, 'rgba(46,96,70,0.35)');
    px(c, WOOD.dark, x, by - 36, 3, 37);
    px(c, WOOD.hi, x, by - 36, 1, 37);
  }
  px(c, WOOD.base, x0 - 4, by - 39, x1 - x0 + 11, 4);
  px(c, WOOD.hi, x0 - 4, by - 39, x1 - x0 + 11, 1);
  px(c, WOOD.dark, x0 - 4, by - 36, x1 - x0 + 11, 1);
  // 橫樑上的藤和小花
  for (let x = x0 - 2; x < x1 + 6; x += 3) px(c, (x / 3) % 2 ? '#5ea455' : '#74b960', x, by - 40 + ((x / 3) % 2), 2, 2);
  for (const x of [x0 + 3, x0 + 15, x1 - 2]) px(c, '#ffd0e0', x, by - 41, 2, 2);
  const glass = ['#bfe3f6', '#f7d0e4', '#fbeaa8', '#cfe9d8', '#d8ccf6'];
  for (let k = 0; k < 5; k += 1) {
    const ax = x0 + 5 + k * 5;
    const len = 9 + (k % 3) * 3;
    const sw = Math.sin(d.seconds * 1.6 + k * 0.9) * 1.6;
    const bx = Math.round(ax + sw);
    c.strokeStyle = 'rgba(120,100,90,0.8)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(ax + 0.5, by - 35);
    c.lineTo(bx + 0.5, by - 35 + len);
    c.stroke();
    const col = glass[k] ?? '#fff';
    px(c, col, bx - 1, by - 35 + len, 3, 6);
    px(c, '#ffffff', bx - 1, by - 35 + len, 1, 4);
    px(c, 'rgba(255,255,255,0.9)', bx - 1, by - 29 + len, 3, 1);
    // 紙條
    px(c, '#fff8ea', bx, by - 28 + len, 1, 4);
    if (Math.sin(d.seconds * 3 + k * 2.1) > 0.93) px(c, '#ffffff', bx - 2, by - 34 + len, 5, 1);
  }
}

// 蜂窩（草編的圓頂）和繞著飛的蜜蜂
function drawHive(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by + 1, 9, 2.5, 'rgba(46,96,70,0.35)');
  px(c, WOOD.dark, cx - 8, by - 3, 16, 4);
  px(c, WOOD.base, cx - 8, by - 3, 16, 1);
  for (let r = 0; r < 4; r += 1) {
    const w = 14 - r * 3;
    const y0 = by - 6 - r * 4;
    c.fillStyle = r % 2 ? '#e8c06a' : '#d8a84e';
    c.beginPath();
    c.ellipse(cx, y0, w / 2 + 0.5, 2.6, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#f6dc94', cx - Math.round(w / 2) + 1, y0 - 2, Math.max(2, Math.round(w / 3)), 1);
  }
  px(c, '#4a3020', cx - 2, by - 7, 4, 3);
  for (let j = 0; j < 3; j += 1) {
    const a = d.seconds * (2 + j * 0.4) + j * 2 + k;
    const bx = cx + Math.cos(a) * (8 + j * 2);
    const byy = by - 12 + Math.sin(a * 1.3) * 5;
    px(c, '#2e2a20', Math.round(bx), Math.round(byy), 2, 1);
    px(c, HONEY.hi, Math.round(bx), Math.round(byy) - 1, 1, 1);
  }
}

// 羊：毛茸茸的白身體、黑臉，低頭吃草，慢慢走來走去
const SHEEP: { x: number; y: number; range: number; ph: number }[] = [
  { x: 46.6, y: 22.0, range: 0.9, ph: 0 },
  { x: 50.6, y: 23.4, range: 0.6, ph: 2.1 },
];
function sheepPos(k: number, s: number): { x: number; y: number; dir: 1 | -1; graze: boolean } {
  const sh = SHEEP[k] ?? SHEEP[0]!;
  const cyc = 16;
  const t = ((s + sh.ph * 5) % cyc) / cyc;
  // 走 0.3 → 停下來吃草 0.2 → 走回去 0.3 → 吃草 0.2
  let u: number;
  let dir: 1 | -1 = 1;
  let graze = false;
  if (t < 0.3) u = t / 0.3;
  else if (t < 0.5) {
    u = 1;
    graze = true;
  } else if (t < 0.8) {
    u = 1 - (t - 0.5) / 0.3;
    dir = -1;
  } else {
    u = 0;
    graze = true;
    dir = -1;
  }
  return { x: sh.x + (u - 0.5) * sh.range * 2, y: sh.y, dir, graze };
}
function drawSheep(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const p = sheepPos(k, d.seconds);
  const x = Math.round(p.x * T);
  const by = Math.round(p.y * T);
  const f = p.dir;
  const step = p.graze ? 0 : Math.round(Math.sin(d.seconds * 8) * 1);
  ell(c, x + 1, by + 1, 8, 2, 'rgba(46,96,70,0.35)');
  // 腳
  px(c, '#3a3440', x - 5, by - 4, 2, 4 + step);
  px(c, '#3a3440', x + 3, by - 4, 2, 4 - step);
  // 毛（幾團）
  for (const [dx, dy, r] of [[-4, -8, 4], [0, -10, 4.5], [4, -8, 4], [-1, -6, 4], [3, -5, 3.5], [-5, -5, 3]] as const) ell(c, x + dx * f, by + dy, r, r * 0.85, CLOUD.shade);
  for (const [dx, dy, r] of [[-4, -9, 3.5], [0, -11, 4], [4, -9, 3.5], [-1, -7, 3.5]] as const) ell(c, x + dx * f, by + dy, r, r * 0.8, '#fbfbff');
  px(c, '#ffffff', x - 3 * f - 1, by - 13, 3, 1);
  // 頭（吃草的時候低下去）
  const hy = p.graze ? by - 5 + Math.round(Math.sin(d.seconds * 5) * 0.6) : by - 9;
  const hx = x + 8 * f;
  ell(c, hx, hy, 2.8, 3, '#3a3440');
  px(c, '#3a3440', hx - 4 * f - (f < 0 ? 1 : 0), hy - 2, 2, 1);
  px(c, '#fbfbff', hx - 1, hy - 4, 3, 2);
  px(c, '#ffffff', hx + f, hy - 1, 1, 1);
}

// 兔子：蹲著，偶爾跳一下、耳朵動
const RABBITS: [number, number, string][] = [
  [44.2, 22.5, '#fbf8f4'],
  [48.4, 19.7, '#d9b89a'],
  [12.0, 26.0, '#fbf8f4'],
];
function drawRabbit(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const [rx, ry, col] = RABBITS[k] ?? RABBITS[0]!;
  const cyc = (d.seconds + k * 2.3) % 5;
  const hop = cyc < 0.5 ? Math.sin((cyc / 0.5) * Math.PI) * 4 : 0;
  const dx = cyc < 0.5 ? (cyc / 0.5) * 3 : 3;
  const flip = Math.floor((d.seconds + k * 2.3) / 5) % 2 === 0 ? 1 : -1;
  const x = Math.round(rx * T + (flip > 0 ? dx : 3 - dx) - 1.5);
  const by = Math.round(ry * T);
  const y = by - Math.round(hop);
  ell(c, x, by + 1, 4, 1.2, 'rgba(46,96,70,0.35)');
  const shade = col === '#fbf8f4' ? '#ddd6e6' : '#b8957a';
  ell(c, x, y - 3, 4, 3, shade);
  ell(c, x - flip, y - 4, 3.5, 2.6, col);
  ell(c, x + 3 * flip, y - 6, 2.4, 2.2, col);
  const ear = Math.sin(d.seconds * 3 + k) > 0.85 ? 1 : 0;
  px(c, col, x + 2 * flip, y - 11 + ear, 1, 4 - ear);
  px(c, col, x + 4 * flip, y - 11, 1, 4);
  px(c, '#f3b8c8', x + 4 * flip, y - 10, 1, 2);
  px(c, '#3a3440', x + 4 * flip, y - 6, 1, 1);
  px(c, '#ffffff', x - 4 * flip, y - 4, 2, 2);
}

// ═══════════════ 主島 ═══════════════
// 小吃攤（布棚是雲朵的波浪邊）
type StallKey = keyof typeof CI.stalls;
const STALL_W = 60;
const STALL_H = 62;
const STALL_STYLE: Record<StallKey, { awn: { hi: string; base: string; dark: string }; name: string; keeper: AvatarColors }> = {
  candy: { awn: { hi: '#ffd2e2', base: '#f59ab8', dark: '#c4607f' }, name: '棉花雲糖', keeper: { hair: '#f2d0a8', hairLight: '#fff0d4', shirt: '#f59ab8', shirtShade: '#c4607f' } },
  fizz: { awn: SKYB, name: '星星汽水', keeper: { hair: '#3a2f48', hairLight: '#5a4c6c', shirt: '#8cc4e6', shirtShade: '#5f97c2', body: 1 } },
  bun: { awn: HONEY, name: '蜂蜜麵包', keeper: { hair: '#7a4a30', hairLight: '#9a6646', shirt: '#fff4e2', shirtShade: '#e2d2b8' } },
};
function stallBack(k: StallKey): HTMLCanvasElement {
  return cached(`ci-stall-b-${k}`, STALL_W, STALL_H, (c) => {
    const w = STALL_W;
    const h = STALL_H;
    px(c, WOOD.dark, 5, 18, 3, h - 18);
    px(c, WOOD.dark, w - 8, 18, 3, h - 18);
    px(c, '#f4ead8', 8, 22, w - 16, h - 38);
    for (let x = 10; x < w - 8; x += 6) px(c, '#e6d8c0', x, 22, 1, h - 38);
    px(c, WOOD.base, 8, 33, w - 16, 2);
    px(c, WOOD.hi, 8, 33, w - 16, 1);
    for (let i = 0; i < 6; i += 1) {
      const x = 11 + i * 7;
      if (k === 'candy') {
        ell(c, x + 2, 28, 3, 2.6, i % 2 ? '#ffd2e2' : '#e6f0ff');
        px(c, '#d9c0a0', x + 2, 30, 1, 3);
      } else if (k === 'fizz') {
        px(c, i % 2 ? '#bfe3f6' : '#d8ccf6', x + 1, 26, 3, 7);
        px(c, '#ffffff', x + 1, 25, 3, 1);
        px(c, HONEY.hi, x + 2, 28, 1, 1);
      } else {
        ell(c, x + 2, 30, 3, 2, '#e0a85a');
        px(c, '#f2c97a', x + 1, 29, 2, 1);
      }
    }
  });
}
function stallFront(k: StallKey): HTMLCanvasElement {
  return cached(`ci-stall-f-${k}`, STALL_W, STALL_H, (c) => {
    const st = STALL_STYLE[k];
    const w = STALL_W;
    const h = STALL_H;
    // 檯子：白木，前面掛名字布
    px(c, '#d8c6a8', 3, h - 16, w - 6, 16);
    for (let x = 5; x < w - 5; x += 5) px(c, '#e8dac0', x, h - 15, 4, 14);
    px(c, '#f6eee0', 1, h - 19, w - 2, 3);
    px(c, '#ffffff', 1, h - 19, w - 2, 1);
    px(c, 'rgba(60,40,30,0.3)', 3, h - 16, w - 6, 1);
    px(c, '#fffaf2', w / 2 - 16, h - 15, 32, 11);
    px(c, st.awn.base, w / 2 - 16, h - 15, 32, 2);
    px(c, 'rgba(0,0,0,0.1)', w / 2 + 14, h - 13, 2, 9);
    text(c, st.name, w / 2, h - 8.5, st.awn.dark, `900 6px ${FONT_TC}`);
    // 檯面上的吃的
    if (k === 'candy') {
      for (const x of [9, 17, 43, 51]) {
        px(c, '#d9c0a0', x, h - 25, 1, 7);
        ell(c, x + 0.5, h - 27, 4, 3.5, x % 2 ? '#ffd2e2' : '#e6f0ff');
        ell(c, x - 0.5, h - 28, 2, 1.5, '#ffffff');
      }
    } else if (k === 'fizz') {
      for (const x of [9, 15, 45, 51]) {
        px(c, 'rgba(180,220,245,0.95)', x - 2, h - 28, 4, 9);
        px(c, '#ffffff', x - 2, h - 28, 1, 9);
        px(c, HONEY.base, x - 1, h - 25, 2, 2);
        px(c, '#e8f4ff', x - 1, h - 30, 2, 2);
      }
    } else {
      for (const x of [10, 19, 41, 50]) {
        ell(c, x, h - 22, 5, 3, '#c98a45');
        ell(c, x - 1, h - 23, 3.5, 2, '#e6a95c');
        px(c, HONEY.hi, x - 2, h - 25, 3, 1);
        px(c, 'rgba(255,220,120,0.8)', x + 2, h - 21, 1, 2);
      }
    }
    // 柱子
    px(c, WOOD.dark, 3, 16, 3, h - 32);
    px(c, WOOD.dark, w - 6, 16, 3, h - 32);
    px(c, WOOD.hi, 3, 16, 1, h - 32);
    // 布棚（條紋）＋雲朵形的下襬
    for (let y = 5; y < 17; y += 1) {
      const inset = Math.round((17 - y) * 0.35);
      for (let x = inset; x < w - inset; x += 1) {
        const stripe = Math.floor((x - w / 2 + 100) / 7) % 2 === 0;
        c.fillStyle = stripe ? st.awn.base : '#fffaf2';
        c.fillRect(x, y, 1, 1);
      }
    }
    px(c, st.awn.hi, 4, 5, w - 8, 1);
    for (let x = -1; x < w; x += 8) {
      ell(c, x + 4, 17, 4.5, 3, '#ffffff');
      ell(c, x + 4, 18.5, 4, 1.5, CLOUD.shade);
    }
    for (let x = -1; x < w; x += 8) ell(c, x + 3, 16, 2.5, 1.4, '#ffffff');
    px(c, st.awn.dark, 2, 3, w - 4, 2);
    // 棚頂的招牌：雲朵牌
    ell(c, w / 2, 1.5, 12, 3, '#ffffff');
  });
}
function drawStall(c: CanvasRenderingContext2D, k: StallKey, d: DrawCtx): void {
  const cx = Math.round(CI.stalls[k] * T);
  const by = Math.round(CI.stallLine * T);
  const x0 = cx - STALL_W / 2;
  const s = d.seconds;
  px(c, 'rgba(46,96,70,0.3)', x0 + 2, by, STALL_W - 2, 3);
  blit(c, stallBack(k), x0, by);
  c.drawImage(getAvatarFrame(STALL_STYLE[k].keeper, 'down', 'idle'), cx - 8, by - 39 + 6);
  blit(c, stallFront(k), x0, by);
  // 掛在棚邊的小紙燈籠
  const lx = x0 + STALL_W - 9 + Math.sin(s * 1.5 + cx) * 0.8;
  px(c, '#6b5a4a', Math.round(lx), by - 46, 1, 3);
  ell(c, lx + 0.5, by - 39, 3.5, 4.5, d.night ? '#ffdf8f' : '#fff4dc');
  px(c, STALL_STYLE[k].awn.base, Math.round(lx - 2), by - 44, 5, 1);
  px(c, STALL_STYLE[k].awn.base, Math.round(lx - 2), by - 35, 5, 1);
  if (k === 'fizz') {
    for (let j = 0; j < 6; j += 1) {
      const t = (s * 0.8 + j / 6) % 1;
      const bx = x0 + [9, 15, 45, 51][j % 4]! + Math.sin(s * 3 + j) * 0.6;
      px(c, `rgba(255,255,255,${(0.9 * (1 - t)).toFixed(2)})`, Math.round(bx - 1), Math.round(by - 31 - t * 7), 1, 1);
    }
    // 小星星一閃一閃
    if (Math.sin(s * 4) > 0.6) px(c, '#fff2a0', x0 + 15, by - 33, 1, 1);
  } else if (k === 'candy') {
    // 做棉花糖的機器在轉
    const mx = cx;
    const my = by - 22;
    ell(c, mx, my, 7, 2.5, '#e6e2f0');
    const a = s * 6;
    ell(c, mx + Math.cos(a) * 3, my - 2, 3, 2, '#ffe0ec');
    ell(c, mx - Math.cos(a) * 3, my - 3, 2.5, 1.6, '#ffffff');
  } else {
    for (let j = 0; j < 3; j += 1) {
      const t = (s * 0.5 + j / 3) % 1;
      px(c, `rgba(255,255,255,${(0.55 * (1 - t)).toFixed(2)})`, Math.round(cx - 12 + j * 12 + Math.sin(s * 2 + j) * 2), Math.round(by - 26 - t * 12), 3, 2);
    }
  }
}

// 熱氣球站的售票亭（兼郵務）：圓頂小木屋、招牌、郵筒、一疊包裹
const BOOTH_W = 58;
const BOOTH_H = 64;
function boothSprite(): HTMLCanvasElement {
  return cached('ci-booth', BOOTH_W, BOOTH_H, (c) => {
    const w = BOOTH_W;
    const h = BOOTH_H;
    const cx = 24;
    ell(c, cx + 4, h - 2, 26, 4, 'rgba(46,96,70,0.35)');
    // 牆：淺藍木板
    px(c, '#cfe4f2', cx - 18, h - 34, 36, 32);
    for (let y = h - 34; y < h - 2; y += 4) {
      px(c, '#b6d2e8', cx - 18, y + 3, 36, 1);
      px(c, '#e2f0fa', cx - 18, y, 36, 1);
    }
    px(c, '#a6c4dc', cx + 14, h - 34, 4, 32);
    // 售票窗口（拱形、木檯）
    c.fillStyle = '#3e4470';
    c.beginPath();
    c.arc(cx - 4, h - 22, 8, Math.PI, 0);
    c.fill();
    px(c, '#3e4470', cx - 12, h - 22, 16, 8);
    px(c, '#9cc0e6', cx - 11, h - 26, 3, 6);
    px(c, WOOD.base, cx - 14, h - 14, 20, 3);
    px(c, WOOD.hi, cx - 14, h - 14, 20, 1);
    // 窗口裡的站務員
    // 圓頂
    c.fillStyle = CORAL.base;
    c.beginPath();
    c.ellipse(cx, h - 34, 22, 14, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = CORAL.dark;
    c.beginPath();
    c.ellipse(cx, h - 34, 22, 14, 0, Math.PI * 1.5, 0);
    c.lineTo(cx, h - 34);
    c.fill();
    for (let k = -2; k <= 2; k += 1) {
      c.strokeStyle = 'rgba(255,230,220,0.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(cx, h - 48);
      c.quadraticCurveTo(cx + k * 9, h - 44, cx + k * 10, h - 34);
      c.stroke();
    }
    px(c, CORAL.dark, cx - 22, h - 35, 44, 2);
    px(c, HONEY.base, cx - 1, h - 52, 2, 4);
    disc(c, HONEY.hi, cx, h - 53, 1.5);
    // 招牌（白底、字）
    px(c, WOOD.dark, cx - 15, h - 42, 30, 10);
    px(c, '#fffaf0', cx - 14, h - 41, 28, 8);
    text(c, '熱氣球站', cx, h - 37, '#c4607f', `900 6.5px ${FONT_TC}`);
    // 郵筒（右邊）
    const mx = w - 9;
    px(c, WOOD.dark, mx - 1, h - 10, 3, 9);
    px(c, SKYB.dark, mx - 5, h - 22, 11, 12);
    px(c, SKYB.base, mx - 5, h - 22, 9, 12);
    c.fillStyle = SKYB.base;
    c.beginPath();
    c.arc(mx, h - 22, 5.5, Math.PI, 0);
    c.fill();
    px(c, '#2a3048', mx - 3, h - 19, 6, 1);
    px(c, '#ffffff', mx - 3, h - 15, 6, 4);
    px(c, CORAL.base, mx - 3, h - 15, 6, 1);
    // 一疊包裹
    px(c, '#c99a64', cx + 17, h - 8, 9, 7);
    px(c, '#d9ad78', cx + 17, h - 8, 9, 1);
    px(c, '#8a5a3a', cx + 21, h - 8, 1, 7);
    px(c, '#e3c08a', cx + 18, h - 13, 7, 5);
    px(c, '#f0d4a4', cx + 18, h - 13, 7, 1);
    px(c, CORAL.base, cx + 21, h - 13, 1, 5);
  });
}
const BOOTH_KEEPER: AvatarColors = { hair: '#4a3040', hairLight: '#6a4a5c', shirt: '#4f9a9c', shirtShade: '#357273' };
function drawBooth(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x = Math.round(CI.booth.x * T) - 24;
  const by = Math.round(CI.booth.y * T) + 2;
  const fr = getAvatarFrame(BOOTH_KEEPER, 'down', 'idle');
  blit(c, boothSprite(), x, by);
  // 窗口裡的站務員（只露上半身）
  c.drawImage(fr, 0, 0, 16, 12, x + 24 - 4 - 8, by - 26, 16, 12);
  px(c, WOOD.base, x + 10, by - 14, 20, 3);
  px(c, WOOD.hi, x + 10, by - 14, 20, 1);
  if (d.night) {
    px(c, 'rgba(255,222,150,0.55)', x + 13, by - 25, 14, 10);
  }
}

// 雲朵長椅：一團團的白雲當椅背，坐墊也是雲
function cloudBench(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(CLOUD_BENCH_Y * T);
  ell(c, cx + 2, by + 2, 24, 3, 'rgba(60,80,120,0.25)');
  // 木腳
  for (const dx of [-17, 15]) {
    px(c, WOOD.deep, cx + dx, by - 3, 2, 5);
  }
  // 椅背：五團雲
  for (const [dx, dy, r] of [[-16, -14, 7], [-6, -17, 8.5], [6, -17, 8.5], [16, -14, 7]] as const) ell(c, cx + dx + 1, by + dy + 2, r, r * 0.8, CLOUD.shade);
  for (const [dx, dy, r] of [[-16, -14, 7], [-6, -17, 8.5], [6, -17, 8.5], [16, -14, 7]] as const) ell(c, cx + dx, by + dy, r, r * 0.78, CLOUD.body);
  for (const [dx, dy, r] of [[-17, -16, 3.5], [-8, -20, 4], [4, -20, 4], [14, -16, 3.5]] as const) ell(c, cx + dx, by + dy, r, r * 0.6, '#ffffff');
  // 坐墊
  ell(c, cx, by - 4, 22, 4.5, CLOUD.deep);
  ell(c, cx, by - 5, 22, 4, CLOUD.body);
  ell(c, cx - 5, by - 6.5, 14, 1.8, '#ffffff');
}

// 熱氣球：雲朵和天空色的條紋球皮、金色腰帶、藤編吊籃、郵差站在籃子裡；輕輕上下飄，繩子綁在碼頭的樁上
const ENV_W = 86;
const ENV_H = 98;
function envelopeSprite(): HTMLCanvasElement {
  return cached('ci-envelope', ENV_W, ENV_H, (c) => {
    const cx = ENV_W / 2;
    const R = 39;
    const cy = 41;
    const neck = 92;
    const hw = (y: number) => {
      if (y <= cy + 12) return Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy)));
      const top = Math.sqrt(R * R - 144);
      const u = (y - cy - 12) / (neck - cy - 12);
      return top + (8 - top) * Math.pow(u, 0.85);
    };
    const gores = ['#f39a84', '#fff4e4', '#8cc4e6', '#fff4e4'];
    for (let y = cy - R; y < neck; y += 1) {
      const half = hw(y + 0.5);
      for (let x = Math.floor(cx - half); x < Math.ceil(cx + half); x += 1) {
        const u = Math.max(-1, Math.min(1, (x + 0.5 - cx) / Math.max(1, half)));
        const g = Math.floor(((Math.asin(u) + Math.PI / 2) / Math.PI) * 8);
        let col = gores[g % 4] ?? '#fff';
        if (y >= cy + 9 && y < cy + 15) col = y === cy + 9 ? HONEY.hi : HONEY.base;
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    }
    // 腰帶上的小圓點
    for (let x = cx - 34; x <= cx + 34; x += 6) px(c, '#fff6d8', x, cy + 12, 1, 1);
    // 光影：左上亮、右邊暗
    c.save();
    c.beginPath();
    for (let y = cy - R; y < neck; y += 1) c.rect(cx - hw(y + 0.5), y, hw(y + 0.5) * 2, 1);
    c.clip();
    const g = c.createRadialGradient(cx - 14, cy - 16, 2, cx, cy + 8, R * 1.35);
    g.addColorStop(0, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(70,50,120,0.42)');
    c.fillStyle = g;
    c.fillRect(0, 0, ENV_W, ENV_H);
    c.restore();
    ell(c, cx - 16, cy - 20, 6, 3.5, 'rgba(255,255,255,0.55)');
    // 頂上的小雲朵（球頂的通風蓋）
    ell(c, cx, cy - R + 2, 7, 2.5, '#ffffff');
    // 裙邊
    px(c, CORAL.dark, cx - 8, neck - 1, 16, 4);
    px(c, CORAL.base, cx - 8, neck - 1, 16, 1);
  });
}
function basketSprite(): HTMLCanvasElement {
  return cached('ci-basket', 24, 16, (c) => {
    px(c, '#8a5a32', 1, 2, 22, 13);
    for (let y = 3; y < 15; y += 3) {
      for (let x = 1 + ((y / 3) % 2) * 2; x < 23; x += 4) px(c, '#b9844e', x, y, 3, 2);
    }
    px(c, '#6b4428', 0, 0, 24, 3);
    px(c, '#c99a64', 0, 0, 24, 1);
    px(c, '#5c3c28', 1, 14, 22, 2);
    // 掛在籃邊的沙包、郵差包
    px(c, '#d9c39a', 2, 6, 4, 5);
    px(c, '#bfa77c', 2, 10, 4, 1);
    px(c, CORAL.base, 15, 5, 6, 6);
    px(c, '#fff4e4', 16, 6, 4, 1);
  });
}
const PILOT: AvatarColors = { hair: '#6a4030', hairLight: '#8d5a42', shirt: '#5f97c2', shirtShade: '#466f96' };
function balloonBob(s: number): number {
  return Math.sin(s * 0.8) * 3 + Math.sin(s * 0.33) * 1.5;
}
function drawBalloon(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  const bob = balloonBob(s);
  const sway = Math.sin(s * 0.5) * 1.2;
  const bx = CI.balloon.x * T + sway;
  const bby = CI.balloon.y * T + bob;
  // 雲上的影子（球浮高的時候淡一點）
  ell(c, CI.balloon.x * T + 14, CI.balloon.y * T + 26, 22 - bob * 0.6, 5, 'rgba(120,112,190,0.24)');
  const basketTop = Math.round(bby - 16);
  const envBottom = basketTop - 15;
  // 吊繩
  c.strokeStyle = '#7a5a3c';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(bx - 7, envBottom + 1);
  c.lineTo(bx - 10, basketTop + 1);
  c.moveTo(bx + 7, envBottom + 1);
  c.lineTo(bx + 10, basketTop + 1);
  c.moveTo(bx - 2, envBottom + 1);
  c.lineTo(bx - 4, basketTop + 1);
  c.moveTo(bx + 2, envBottom + 1);
  c.lineTo(bx + 4, basketTop + 1);
  c.stroke();
  // 燃燒器的火（晚上看得更清楚）
  const f = Math.sin(s * 9) * 1.2;
  const fy = envBottom + 4;
  ell(c, bx, fy + 2, 2.5, 4 + f, d.night ? '#ffb347' : 'rgba(255,170,80,0.85)');
  ell(c, bx, fy + 3, 1.2, 2.2 + f * 0.5, '#fff3c0');
  px(c, '#5a5a66', Math.round(bx) - 3, fy + 6, 6, 2);
  blit(c, envelopeSprite(), Math.round(bx - ENV_W / 2), envBottom + 6);
  // 郵差（只露出上半身）
  const fr = getAvatarFrame(PILOT, 'left', 'idle');
  c.drawImage(fr, 0, 0, 16, 11, Math.round(bx) - 9, basketTop - 9, 16, 11);
  blit(c, basketSprite(), Math.round(bx) - 12, basketTop + 16);
  // 綁在碼頭樁上的繩子（鬆鬆的）
  c.strokeStyle = 'rgba(205,182,138,0.95)';
  c.beginPath();
  for (const [px0, py0] of [
    [CI.dock.x1 * T - 4, CI.dock.y0 * T + 1],
    [CI.dock.x1 * T - 4, CI.dock.y1 * T - 3],
  ] as const) {
    const ex = bx - 11;
    const ey = basketTop + 12;
    c.moveTo(px0, py0 - 6);
    c.quadraticCurveTo((px0 + ex) / 2, Math.max(py0, ey) + 6, ex, ey);
  }
  c.stroke();
}
// 碼頭盡頭的兩根繫纜樁（上面一盞燈）
function drawDockPost(c: CanvasRenderingContext2D, y: number, d: DrawCtx): void {
  const x = Math.round(CI.dock.x1 * T) - 5;
  const by = Math.round(y * T);
  px(c, WOOD.deep, x - 1, by - 12, 4, 13);
  px(c, WOOD.base, x - 1, by - 12, 2, 13);
  px(c, '#cdb68a', x - 1, by - 7, 4, 2);
  lanternHead(c, x + 1, by - 13, d, 0.7);
}

// ═══════════════ 共用：燈柱、橋頭柱、灌木 ═══════════════
// 紙燈籠（圓圓的、暖色）：x 中心、y 掛點
function lanternHead(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, scale = 1): void {
  const r = Math.round(4 * scale);
  px(c, '#5c4a3c', Math.round(x) - 1, y - 2, 3, 2);
  ell(c, x + 0.5, y + r, r + 0.5, r + 1, d.night ? '#ffd27a' : '#fff1d6');
  ell(c, x - 0.5, y + r - 1, r * 0.45, r * 0.6, d.night ? '#fff4cc' : '#ffffff');
  px(c, CORAL.dark, Math.round(x) - r + 1, y, r * 2 - 1, 1);
  px(c, CORAL.dark, Math.round(x) - r + 1, y + r * 2 + 1, r * 2 - 1, 1);
}
function drawLanternPost(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by, 5, 1.6, 'rgba(46,96,70,0.35)');
  px(c, WOOD.deep, cx - 1, by - 28, 3, 28);
  px(c, WOOD.base, cx - 1, by - 28, 1, 28);
  px(c, WOOD.dark, cx - 1, by - 30, 9, 2);
  const sw = Math.sin(d.seconds * 1.4 + k) * 0.7;
  lanternHead(c, cx + 6 + sw, by - 27, d);
}
function drawBridgePost(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, lamp: boolean, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, WOOD.deep, cx - 2, by - 14, 4, 15);
  px(c, WOOD.base, cx - 2, by - 14, 2, 15);
  px(c, '#cdb68a', cx - 2, by - 9, 4, 2);
  px(c, WOOD.dark, cx - 3, by - 15, 6, 2);
  if (lamp) lanternHead(c, cx + Math.sin(d.seconds * 1.4 + k) * 0.5, by - 14, d, 0.75);
}
function drawBush(c: CanvasRenderingContext2D, x: number, y: number, flowers: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 2, by, 10, 2.5, 'rgba(46,96,70,0.35)');
  ell(c, cx + 1, by - 5, 10, 6, '#3f7f4a');
  ell(c, cx - 1, by - 7, 9, 5.5, '#5ea455');
  ell(c, cx - 3, by - 9, 5, 3, '#80c066');
  for (const [dx, dy] of [[-6, -7], [3, -10], [6, -5], [-1, -4], [-4, -11]] as const) {
    px(c, flowers, cx + dx, cy(by, dy), 2, 2);
    px(c, '#fff6d0', cx + dx, cy(by, dy), 1, 1);
  }
}
const cy = (by: number, dy: number) => by + dy;

// 主島西邊的指路牌（往三座島的方向，木牌上畫著樹、塔、花）
const SIGNPOST = { x: 20.4, y: 35.6 };
function drawSignpost(c: CanvasRenderingContext2D): void {
  const x = Math.round(SIGNPOST.x * T);
  const by = Math.round(SIGNPOST.y * T);
  ell(c, x + 2, by, 6, 1.8, 'rgba(46,96,70,0.35)');
  px(c, WOOD.deep, x - 1, by - 30, 3, 30);
  px(c, WOOD.base, x - 1, by - 30, 1, 30);
  const board = (y: number, dir: 1 | -1, col: string, icon: (bx: number, byy: number) => void) => {
    const bx = dir > 0 ? x + 1 : x - 17;
    px(c, WOOD.dark, bx, y, 16, 7);
    px(c, col, bx + 1, y + 1, 14, 5);
    c.fillStyle = WOOD.dark;
    c.beginPath();
    const tip = dir > 0 ? bx + 16 : bx;
    c.moveTo(tip, y);
    c.lineTo(tip + dir * 4, y + 3.5);
    c.lineTo(tip, y + 7);
    c.fill();
    icon(bx + 8, y + 3);
  };
  board(by - 28, -1, '#f6efdf', (bx, byy) => {
    px(c, '#4c9550', bx - 2, byy - 1, 5, 3);
    px(c, WOOD.dark, bx, byy + 1, 1, 2);
  });
  board(by - 20, 1, '#f6efdf', (bx, byy) => {
    px(c, STONE.mid, bx - 1, byy - 1, 3, 4);
    px(c, ROOF.base, bx - 1, byy - 2, 3, 1);
  });
  board(by - 12, 1, '#f6efdf', (bx, byy) => {
    px(c, '#f59ab8', bx - 3, byy, 2, 2);
    px(c, '#f7c873', bx, byy - 1, 2, 2);
    px(c, '#b8a2f2', bx + 3, byy, 2, 2);
  });
  disc(c, HONEY.hi, x + 0.5, by - 31, 1.5);
}

// ═══════════════ 座位 ═══════════════
// 月光鈴蘭：沿著主島南緣一叢叢，白天是淡色的小花，晚上會一明一暗地發光
const BELL_COLS: [string, string, string][] = [
  ['#cfe9ff', '#8fc4f0', '150, 215, 255'],
  ['#ffd9ea', '#f0a0c4', '255, 180, 220'],
  ['#e2d8ff', '#b09ae8', '195, 175, 255'],
];
const BELLS = [17.9, 20.6, 22.2, 26.6, 28.4, 30.2, 34.6, 37.4, 39.2].map((x, k) => ({ x, y: (isleEdges(MAIN, x)?.s ?? MAIN.cy) - 0.62, k }));
function drawBells(c: CanvasRenderingContext2D, x: number, y: number, k: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const [hi, base, rgb] = BELL_COLS[k % 3] ?? BELL_COLS[0]!;
  ell(c, cx, by, 9, 2.4, 'rgba(46,96,70,0.35)');
  if (d.night) glow(c, cx, by - 7, 15, rgb, 0.4);
  for (const [dx, h, side] of [[-6, 9, -1], [-1, 13, 1], [4, 10, 1], [7, 7, 1]] as const) {
    const sway = Math.round(Math.sin(d.seconds * 1.1 + k + dx) * 0.6);
    px(c, GRASS.deep, cx + dx, by - h, 1, h);
    px(c, GRASS.dark, cx + dx - side * 2, by - 3, 2, 3);
    px(c, GRASS.deep, cx + dx, by - h, side * 3, 1);
    const fx = cx + dx + side * 3 + sway;
    px(c, hi, fx - 1, by - h + 1, 3, 2);
    px(c, base, fx - 1, by - h + 3, 3, 1);
    px(c, '#fff6c8', fx, by - h + 4, 1, 1);
  }
}

// 樹屋平台上的擺設：後排的矮書架、高盆栽、兩桌中間的地燈和一疊書
const DECK_THINGS: { x: number; y: number; w: number; draw: (c: CanvasRenderingContext2D, cx: number, by: number, d: DrawCtx) => void }[] = [
  {
    x: 6.35, y: 22.95, w: 0.75,
    draw: (c, cx, by) => {
      ell(c, cx + 2, by, 14, 2, 'rgba(60,40,30,0.3)');
      px(c, WOOD.deep, cx - 12, by - 19, 24, 19);
      px(c, '#6f4a30', cx - 11, by - 17, 22, 7);
      px(c, '#6f4a30', cx - 11, by - 8, 22, 7);
      const cols = [CORAL.base, SKYB.dark, HONEY.base, ROOF.base, '#b09ae8', '#f2ead8', CORAL.dark, SKYB.base];
      for (let row = 0; row < 2; row += 1) {
        for (let k = 0; k < 7; k += 1) {
          if ((k + row * 3) % 6 === 5) continue;
          const h = 4 + ((k * 5 + row * 2) % 3);
          px(c, cols[(k * 3 + row * 5) % 8] ?? CORAL.base, cx - 10 + k * 3, by - 10 + row * 9 - h, 2, h);
        }
      }
      px(c, WOOD.hi, cx - 13, by - 20, 26, 1);
      px(c, WOOD.base, cx - 13, by - 19, 26, 2);
      // 上面：小盆栽、一個地球儀
      px(c, '#c46f52', cx - 9, by - 24, 5, 4);
      ell(c, cx - 6.5, by - 26, 4.5, 3, '#4c9550');
      ell(c, cx - 7.5, by - 27, 2.5, 1.6, '#74b960');
      px(c, WOOD.dark, cx + 4, by - 21, 5, 1);
      px(c, WOOD.dark, cx + 6, by - 23, 1, 2);
      disc(c, SKYB.base, cx + 6, by - 26, 3);
      px(c, '#7cb96a', cx + 5, by - 28, 2, 2);
      px(c, '#7cb96a', cx + 7, by - 26, 2, 2);
    },
  },
  {
    x: 13.35, y: 22.95, w: 0.4,
    draw: (c, cx, by, d) => {
      ell(c, cx + 1, by, 8, 2, 'rgba(60,40,30,0.3)');
      px(c, '#c46f52', cx - 5, by - 9, 11, 9);
      px(c, '#e08a68', cx - 5, by - 9, 3, 9);
      px(c, '#eba283', cx - 6, by - 10, 13, 2);
      px(c, '#fff1d6', cx - 5, by - 5, 11, 1);
      const sway = Math.sin(d.seconds * 0.9) * 0.8;
      px(c, WOOD.dark, cx, by - 24, 2, 14);
      px(c, GRASS.deep, cx - 3, by - 15, 3, 1);
      px(c, GRASS.deep, cx + 2, by - 14, 3, 1);
      for (const [dx, dy, r] of [[-6, -16, 5], [6, -17, 5], [0, -22, 6], [-3, -28, 4.5], [4, -27, 4]] as const) ell(c, cx + dx + sway * (-dy / 28), by + dy, r, r * 0.75, '#3f8550');
      for (const [dx, dy, r] of [[-7, -18, 3], [5, -19, 3], [-1, -24, 3.6], [-4, -30, 2.4]] as const) ell(c, cx + dx + sway * (-dy / 28), by + dy, r, r * 0.6, '#74b960');
    },
  },
  {
    x: 9.75, y: 24.35, w: 0.55,
    draw: (c, cx, by, d) => {
      ell(c, cx, by, 12, 2.6, 'rgba(60,40,30,0.3)');
      // 一疊書
      for (const [k, col] of [CORAL.base, '#f2ead8', SKYB.dark].entries()) {
        px(c, col, cx - 10 + (k % 2), by - 3 - k * 3, 10, 3);
        px(c, 'rgba(0,0,0,0.18)', cx - 10 + (k % 2), by - 1 - k * 3, 10, 1);
      }
      // 紙燈籠地燈
      px(c, WOOD.deep, cx + 2, by - 1, 8, 1);
      px(c, d.night ? '#ffd27a' : '#fff1d6', cx + 2, by - 12, 8, 11);
      px(c, d.night ? '#fff4cc' : '#ffffff', cx + 4, by - 10, 3, 7);
      for (const x of [2, 9]) px(c, WOOD.dark, cx + x, by - 12, 1, 11);
      px(c, WOOD.dark, cx + 2, by - 7, 8, 1);
      px(c, WOOD.deep, cx + 1, by - 13, 10, 1);
    },
  },
];

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = CLOUDISLES_SEATS[i];
  if (!s) return;
  if (i < 4) {
    if (i % 2 === 0) lookBenchSeat(c, LOOK_BENCHES[i / 2] ?? 26);
  } else if (i < 8) drawStool(c, s.x, s.y, i - 4);
  else if (i % 2 === 0) cloudBench(c, CLOUD_BENCHES[(i - 8) / 2] ?? 24);
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number): void {
  if (i < 4) lookBenchBack(c, i);
}

// ═══════════════ 組起來 ═══════════════
const LANTERNS: [number, number][] = [
  [24.2, 13.4],
  [32.4, 13.4],
  [5.0, 22.1],
  [14.7, 22.1],
  [41.4, 22.7],
  [50.6, 19.5],
  [19.7, 33.0],
  [25.5, 33.2],
  [36.9, 36.6],
  [19.0, 36.4],
  [26.5, 38.1],
  [30.3, 38.1],
];
const BUSHES: [number, number, string][] = [
  [33.6, 9.6],
  [19.9, 10.9],
  [4.0, 24.2],
  [15.9, 20.6],
  [52.0, 23.6],
  [17.6, 36.0],
  [39.6, 37.0],
  [35.6, 38.3],
].map(([x, y], k): [number, number, string] => [x ?? 0, y ?? 0, ['#ffd0e0', '#fff6d8', '#d7c8ff', '#ffe48a'][k % 4] ?? '#fff']);
const BRIDGE_POSTS: [number, number, boolean][] = CI.bridges.flatMap((b): [number, number, boolean][] => [
  [b.x - CI.bridgeHalf, b.y0 + 0.45, true],
  [b.x + CI.bridgeHalf, b.y0 + 0.45, false],
  [b.x - CI.bridgeHalf, b.y1 - 0.1, false],
  [b.x + CI.bridgeHalf, b.y1 - 0.1, true],
]);

const props: CityProp[] = [
  { y: -3, draw: (c, d) => drawSky(c, d) },
  { y: -2.9, draw: (c, d) => drawFarBalloons(c, d) },
  { y: -2, draw: (c, d) => drawWisps(c, d) },
  { y: -1.9, draw: (c, d) => drawStarMotes(c, d) },
  ...ISLETS.map((_, k): CityProp => ({ y: -1.5, draw: (c, d) => drawIslet(c, k, d) })),
  { y: -1, draw: (c, d) => drawGardenFall(c, d) },
  { y: -0.9, draw: (c, d) => drawPondSparkle(c, d) },
  // 瞭望島
  { y: 8.9, draw: (c) => drawFence(c) },
  { y: CI.scope.y, draw: (c) => drawScope(c) },
  { y: CI.tower.y, draw: (c, d) => drawTower(c, d) },
  { y: CI.mill.y, draw: (c, d) => drawMill(c, d) },
  // 樹屋島
  { y: CI.deck.y0 - 0.02, draw: (c) => drawDeck(c) },
  { y: CI.deck.y1 + 0.1, draw: (c) => drawDeckRail(c) },
  { y: SWING.y, draw: (c, d) => drawSwing(c, d) },
  { y: CI.trunk.y, draw: (c, d) => drawTree(c, d) },
  { y: CI.deck.y0 - 0.01, draw: (c, d) => drawStringLights(c, d) },
  ...TREE_TABLES.map((x, k): CityProp => ({ y: TREE_TABLE_Y + 0.02, draw: (c, d) => drawTreeTable(c, x, d, k) })),
  ...DECK_THINGS.map((o): CityProp => ({ y: o.y, draw: (c, d) => o.draw(c, Math.round(o.x * T), Math.round(o.y * T), d) })),
  // 花園島
  { y: CI.chimes.y, draw: (c, d) => drawChimes(c, d) },
  ...CI.hives.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawHive(c, x, y, d, k) })),
  ...SHEEP.map((sh, k): CityProp => ({ y: sh.y, draw: (c, d) => drawSheep(c, k, d) })),
  ...RABBITS.map(([, y], k): CityProp => ({ y, draw: (c, d) => drawRabbit(c, k, d) })),
  // 主島
  ...(Object.keys(CI.stalls) as StallKey[]).map((k): CityProp => ({ y: CI.stallLine, draw: (c, d) => drawStall(c, k, d) })),
  { y: CI.booth.y, draw: (c, d) => drawBooth(c, d) },
  { y: CI.dock.y0 + 0.1, draw: (c, d) => drawDockPost(c, CI.dock.y0 + 0.1, d) },
  { y: CI.dock.y1 - 0.05, draw: (c, d) => drawDockPost(c, CI.dock.y1 - 0.05, d) },
  { y: CI.balloon.y, draw: (c, d) => drawBalloon(c, d) },
  { y: SIGNPOST.y, draw: (c) => drawSignpost(c) },
  ...BELLS.map((b): CityProp => ({ y: b.y, draw: (c, d) => drawBells(c, b.x, b.y, b.k, d) })),
  // 共用
  ...LANTERNS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawLanternPost(c, x, y, d, k) })),
  ...BRIDGE_POSTS.map(([x, y, lamp], k): CityProp => ({ y, draw: (c, d) => drawBridgePost(c, x, y, d, lamp, k) })),
  ...BUSHES.map(([x, y, f]): CityProp => ({ y, draw: (c) => drawBush(c, x, y, f) })),
  { y: CI.H + 1, draw: (c, d) => drawBirds(c, d) },
  { y: CI.H + 2, draw: (c, d) => drawOutside(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  ...LOOK_BENCHES.map((x) => r(x - 1.35, LOOK_BENCH_Y - 0.3, x + 1.35, LOOK_BENCH_Y + 0.05)),
  ...CLOUD_BENCHES.map((x) => r(x - 1.45, CLOUD_BENCH_Y - 0.4, x + 1.45, CLOUD_BENCH_Y + 0.05)),
  ...TREE_TABLES.map((x) => r(x - 0.4, TREE_TABLE_Y - 0.3, x + 0.4, TREE_TABLE_Y + 0.1)),
  r(CI.tower.x - 1.2, CI.tower.y - 0.9, CI.tower.x + 1.2, CI.tower.y + 0.15),
  r(CI.mill.x - 0.8, CI.mill.y - 0.5, CI.mill.x + 0.8, CI.mill.y + 0.15),
  r(CI.scope.x - 0.4, CI.scope.y - 0.25, CI.scope.x + 0.4, CI.scope.y + 0.05),
  r(CI.trunk.x - 0.75, CI.trunk.y - 0.6, CI.trunk.x + 0.75, CI.trunk.y + 0.2),
  r(SWING.x - 0.8, SWING.y - 0.35, SWING.x + 0.8, SWING.y + 0.1),
  ...DECK_THINGS.map((o) => r(o.x - o.w, o.y - 0.3, o.x + o.w, o.y + 0.03)),
  r(CI.deck.x0, CI.deck.y1 - 0.1, CI.deck.x1, CI.deck.y1 + 0.2),
  ...[CI.chimes.x - 0.85, CI.chimes.x + 0.85].map((x) => r(x - 0.2, CI.chimes.y - 0.25, x + 0.25, CI.chimes.y + 0.05)),
  ...CI.hives.map(([x, y]) => r(x - 0.55, y - 0.35, x + 0.55, y + 0.05)),
  r(CI.pond.x - CI.pond.rx - 0.1, CI.pond.y - CI.pond.ry - 0.1, CI.pond.x + CI.pond.rx + 0.1, CI.pond.y + CI.pond.ry + 0.1),
  ...(Object.values(CI.stalls) as number[]).map((x) => r(x - 1.8, CI.stallLine - 1.5, x + 1.8, CI.stallLine + 0.05)),
  r(SIGNPOST.x - 0.3, SIGNPOST.y - 0.25, SIGNPOST.x + 0.3, SIGNPOST.y + 0.05),
  r(CI.booth.x - 1.5, CI.booth.y - 0.8, CI.booth.x + 2.0, CI.booth.y + 0.15),
  ...LANTERNS.map(([x, y]) => r(x - 0.25, y - 0.2, x + 0.3, y + 0.05)),
  ...BUSHES.map(([x, y]) => r(x - 0.6, y - 0.35, x + 0.6, y + 0.05)),
];
// 雲海走不到：只有島、橋、石板步道、碼頭可以走
const blocked = (x: number, y: number): boolean => !walkable(x, y);

const warm = 'rgba(255, 205, 140, 0.55)';
// 晚上的星星：天空畫的星星會被夜色壓暗，挑一些亮的用燈光層再點一次
const STAR_LIGHTS: CityDef['lights'] = (() => {
  const rand = seeded(5150);
  const out: CityDef['lights'] = [];
  for (let i = 0; i < 46; i += 1) {
    const x = rand() * W;
    const y = Math.pow(rand(), 1.3) * (HZ - 10);
    if (Math.hypot(x - MOON.x, y - MOON.y) < 40) continue;
    const big = rand() < 0.3;
    out.push({ x, y, r: big ? 6 : 3, color: big ? 'rgba(255, 248, 230, 0.95)' : 'rgba(225, 235, 255, 0.8)' });
  }
  return out;
})();
const lights: CityDef['lights'] = [
  ...STAR_LIGHTS,
  METEOR_LIGHT,
  { x: MOON.x, y: MOON.y, r: 56, color: 'rgba(255, 244, 220, 0.35)' },
  ...STONES.map((s) => ({ x: s.x * T, y: s.y * T, r: 16, color: 'rgba(120, 220, 240, 0.55)' })),
  ...LANTERNS.map(([x, y]) => ({ x: x * T + 6, y: y * T - 23, r: 34, color: warm })),
  ...BRIDGE_POSTS.filter(([, , l]) => l).map(([x, y]) => ({ x: x * T, y: y * T - 10, r: 24, color: warm })),
  ...[CI.dock.y0 + 0.1, CI.dock.y1 - 0.05].map((y) => ({ x: CI.dock.x1 * T - 4, y: y * T - 10, r: 22, color: warm })),
  ...(Object.values(CI.stalls) as number[]).map((x) => ({ x: x * T, y: CI.stallLine * T - 22, r: 52, color: 'rgba(255, 210, 150, 0.6)' })),
  ...(Object.values(CI.stalls) as number[]).map((x) => ({ x: x * T + 21, y: CI.stallLine * T - 39, r: 16, color: 'rgba(255, 225, 150, 0.8)' })),
  ...BELLS.map((b) => ({ x: b.x * T, y: b.y * T - 7, r: 26, color: `rgba(${(BELL_COLS[b.k % 3] ?? BELL_COLS[0]!)[2]}, 0.42)` })),
  ...CLOUD_BENCHES.map((x) => ({ x: x * T, y: CLOUD_BENCH_Y * T - 8, r: 46, color: 'rgba(200, 210, 255, 0.22)' })),
  { x: 9.75 * T + 6, y: 24.35 * T - 6, r: 30, color: warm },
  // 月光照在雲海上
  ...([[46.5, 8.6, 60], [45.6, 11.6, 44], [47, 14.6, 34]] as const).map(([x, y, rr]) => ({ x: x * T, y: y * T, r: rr, color: 'rgba(214, 214, 255, 0.2)' })),
  { x: CI.booth.x * T - 4, y: CI.booth.y * T - 20, r: 30, color: warm },
  { x: CI.tower.x * T, y: CI.tower.y * T + 3 - TOWER_H + 34, r: 36, color: 'rgba(255, 225, 150, 0.7)' },
  { x: CI.trunk.x * T - 2, y: CI.trunk.y * T - 82, r: 26, color: 'rgba(255, 215, 140, 0.6)' },
  { x: CI.trunk.x * T, y: CI.deck.y0 * T - 20, r: 70, color: 'rgba(255, 210, 160, 0.3)' },
  { x: CI.balloon.x * T, y: CI.balloon.y * T - 34, r: 30, color: 'rgba(255, 180, 90, 0.55)' },
  { x: CI.balloon.x * T, y: CI.balloon.y * T - 60, r: 46, color: 'rgba(255, 200, 150, 0.2)' },
  { x: ISLETS[3]!.isle.cx * T, y: ISLETS[3]!.isle.cy * T - 24, r: 26, color: 'rgba(255, 235, 170, 0.6)' },
  { x: ISLETS[1]!.isle.cx * T + 4, y: ISLETS[1]!.isle.cy * T - 9, r: 14, color: 'rgba(255, 215, 140, 0.5)' },
];

export const CLOUDISLES: CityDef = {
  id: 'cloudisles',
  W: CI.W,
  H: CI.H,
  title: { 'zh-TW': '祕境 · 浮雲群島', 'en-US': 'Secret · The Floating Cloud Isles' },
  stop: { 'zh-TW': '浮雲群島', 'en-US': 'Floating Cloud Isles' },
  emoji: '☁️',
  station: {
    x: 43.6,
    y: 34.35,
    name: { 'zh-TW': '浮雲群島 · 熱氣球站', 'en-US': 'Floating Cloud Isles · Balloon Station' },
    arrive: { x: 39.8, y: 34.4 },
  },
  background: '#dcdcf2',
  soundscape: 'beach',
  nightTint: NIGHT_TINT,
  paintGround: paintCloudislesGround,
  props,
  solid,
  blocked,
  seats: CLOUDISLES_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i) => drawSeatFront(c, i),
  shops: CLOUDISLES_SHOPS,
  view3d: [
    {
      id: 'cloudisles',
      emoji: '🎈',
      at: { x: 28.3, y: 36.2 },
      title: { 'zh-TW': '浮雲群島 · 立體實景', 'en-US': 'The Floating Cloud Isles in 3D' },
      text: { 'zh-TW': '走過會晃的吊橋，踩著發光的石板到瞭望島，坐下來看一整片雲海和飄過的熱氣球。', 'en-US': 'Cross the swaying bridge, follow the glowing stones to Lookout Isle, and sit above a sea of clouds as balloons drift by.' },
    },
  ],
  infos: [
    {
      at: r(CI.dock.x0, CI.balloon.y - 6, CI.balloon.x + 2.2, CI.balloon.y),
      title: { 'zh-TW': '熱氣球站與郵差', 'en-US': 'The Balloon Station & the Sky Post' },
      text: {
        'zh-TW': '群島之間沒有船、也沒有路，大大小小的事都靠熱氣球郵差。每天清晨，郵差把信、包裹和剛烤好的麵包放進吊籃，乘著早上的上升氣流從一座島飄到下一座。想回台北的人，也可以在碼頭搭上同一顆熱氣球，郵差會順路送你一程。',
        'en-US': 'There are no boats or roads between the isles, so everything travels by balloon post. Each dawn the postal pilot loads letters, parcels and fresh bread into the basket and rides the morning updraft from one isle to the next. Anyone heading back to Taipei can board the same balloon at the dock — the pilot will drop you off on the way.',
      },
    },
    {
      at: r(CI.trunk.x - 4, CI.trunk.y - 7.5, CI.trunk.x + 4, CI.trunk.y - 0.6),
      title: { 'zh-TW': '樹屋與千年大樹', 'en-US': 'The Treehouse & the Old Tree' },
      text: {
        'zh-TW': '樹屋島上這棵大樹比群島上任何一間房子都老，根一路長穿整座島，從側面垂下去泡在雲裡喝水。樹上的小屋是島上孩子們一起搭的，底下的木平台後來變成大家讀書、寫信的地方——坐在樹蔭下，連風都會放輕腳步。',
        'en-US': 'The great tree on Treehouse Isle is older than any house in the archipelago; its roots run right through the island and dangle from the cliffs to drink from the clouds. The island children built the little house in its branches, and the deck below became everyone’s favourite place to read and write letters — under this shade, even the wind walks softly.',
      },
    },
    {
      at: r(CI.tower.x - 1.6, CI.tower.y - 7, CI.tower.x + 1.6, CI.tower.y),
      title: { 'zh-TW': '瞭望島', 'en-US': 'Lookout Isle' },
      text: {
        'zh-TW': '群島裡浮得最高的一座。石造的瞭望塔是守望人住的地方，他每天記下雲海的潮汐和風向，告訴郵差今天要從哪條氣流出發；旁邊的小風車把風的力氣存起來，晚上點亮塔頂的燈，讓夜裡的熱氣球找得到回家的方向。',
        'en-US': 'The highest-floating isle of all. The stone tower is home to the watchkeeper, who logs the cloud tides and the wind each day and tells the pilot which current to ride. The little windmill beside it stores the wind’s strength to light the beacon at night, so balloons out after dark can always find their way home.',
      },
    },
    {
      at: r(CI.chimes.x - 1.4, CI.chimes.y - 2.6, CI.pond.x + 1.6, CI.pond.y + 1.6),
      title: { 'zh-TW': '花園島', 'en-US': 'Garden Isle' },
      text: {
        'zh-TW': '養蜂人和兩隻羊住的小島。池塘的水是夜裡凝結在花瓣上的露水匯成的，滿了就順著小溪從島邊流下去，變成一道瀑布落進雲裡。風鈴架上每一支玻璃風鈴都綁著一張紙條，是路過的人寫下想完成的一件事；風吹過的時候，據說那件事就更近一點。',
        'en-US': 'Home to a beekeeper and two sheep. The pond is filled by dew that gathers on the petals overnight; when it brims, the stream carries it over the edge in a waterfall that vanishes into the clouds. Every glass chime on the frame holds a slip of paper — one thing a passer-by hopes to finish. They say each time the wind rings it, that thing comes a little closer.',
      },
    },
    {
      at: r(CI.stones[0].x1 - 0.5, CI.stones[0].y0, CI.stones[0].x0 + 0.5, CI.stones[0].y1),
      title: { 'zh-TW': '發光的石板步道', 'en-US': 'The Glowing Stepping Stones' },
      text: {
        'zh-TW': '通往瞭望島的路是一塊塊浮在空中的白石，每一塊都刻著淡藍色的風紋。白天看不太出來，天一黑，石頭會把白天曬到的光慢慢吐出來，一路亮到瞭望塔下。島上的人說：走這條路不能分心，一回頭看雲海，石頭就會悄悄飄遠一步。',
        'en-US': 'The way up to Lookout Isle is a line of white stones floating in the air, each carved with a pale-blue wind rune. By day you hardly notice; after dark the stones slowly breathe out the sunlight they soaked up, glowing all the way to the tower. Islanders say you mustn’t lose focus on this path — glance back at the cloud sea and the next stone quietly drifts one step away.',
      },
    },
    {
      at: r(0, CI.horizon - 3, 13, CI.horizon + 1.5),
      title: { 'zh-TW': '雲海與群島的傳說', 'en-US': 'Legend of the Cloud Sea' },
      text: {
        'zh-TW': '沒有人知道這些島為什麼會浮起來。老一輩說，雲海底下是很久以前的大地，有一天大家都太專心在自己喜歡的事上，整片土地就輕得飄了起來。所以在這裡，越專注的人，腳步越輕——要是哪天你覺得自己快飄起來了，那就是群島在歡迎你。',
        'en-US': 'Nobody knows why the isles float. The elders say the cloud sea covers an old land below, and one day everyone grew so absorbed in what they loved that the ground itself became light enough to rise. So here, the more focused you are, the lighter your steps — and if you ever feel you might float away, that’s the isles welcoming you.',
      },
    },
  ],
  labels: [
    { x: 28.2, y: CI.horizon + 0.2, text: { 'zh-TW': '🔭 瞭望長椅', 'en-US': '🔭 Lookout Benches' }, color: '#bae6fd' },
    { x: (TREE_TABLES[0]! + TREE_TABLES[1]!) / 2, y: CI.deck.y1 + 0.75, text: { 'zh-TW': '🌳 樹屋平台', 'en-US': '🌳 Treehouse Deck' }, color: '#bbf7d0' },
    { x: 28.5, y: CLOUD_BENCH_Y + 1.35, text: { 'zh-TW': '☁️ 雲朵長椅', 'en-US': '☁️ Cloud Benches' }, color: '#fbcfe8' },
  ],
  walkers: [
    { x0: 18.2, y0: 34.9, x1: 39.6, y1: 34.9, count: 2 },
    { x0: 28.3, y0: 32.9, x1: 28.3, y1: 36.4, count: 1 },
    { x0: 17.3, y0: 24.2, x1: 17.3, y1: 31.4, count: 1 },
    { x0: 40.6, y0: 24.0, x1: 40.6, y1: 31.8, count: 1 },
    { x0: 20.2, y0: 12.6, x1: 35.8, y1: 12.6, count: 1 },
    { x0: 19.2, y0: 12.6, x1: 13.6, y1: 18.9, count: 1 },
    { x0: 42.0, y0: 21.6, x1: 44.8, y1: 21.2, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點瞭望島的長椅、樹屋平台的小桌或主島的雲朵長椅坐下專注 · 走到攤子買棉花雲糖、星星汽水、天空蜂蜜麵包 · 點地標聽群島的故事 · 走上碼頭搭熱氣球回台北',
    'en-US': 'WASD / arrows to move · click a lookout bench, a treehouse table or a cloud bench to focus · walk up to the stalls for cotton cloud candy, star fizz and sky honey buns · click landmarks for island tales · step onto the dock to ride the balloon back to Taipei',
  },
  hintTouch: {
    'zh-TW': '點長椅或小桌坐下專注 · 攤子買點心 · 點地標看故事 · 碼頭搭熱氣球回台北',
    'en-US': 'Tap a bench or table to focus · stalls · tap landmarks · balloon dock home',
  },
};
