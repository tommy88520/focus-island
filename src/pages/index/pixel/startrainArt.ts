// 祕境 · 星空鐵道的美術：銀河、星雲、帶環的行星、會連起來的星座、流星；發光的鐵軌、星空列車（車頭、切開的車廂、回台北的車廂）、
// 月台、小站房、觀星台、三個小攤子、映著月亮的水池、發光的花田、渾天儀、許願樹、星座牌、漂在星星上的島。
// 永遠是晚上：不靠日夜變色，亮的地方自己疊光。最後組成 CityScene 用的 STARTRAIN。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CAR_DOOR, CAR_TABLES, CAR_Y, PLATFORM_BENCHES, PLATFORM_Y, ST, STARTRAIN_SEATS, STARTRAIN_SHOPS, TERRACE_BENCHES, TERRACE_Y, edgeInset, walkable } from './startrain';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, text, cached } from './cityArt';
import { getAvatarFrame, lookColors } from './pixelArt';
import { beam, column, curve, ell, layer, line, poly, starTrain, STAR_TRAIN_W, steam, type Pal } from './artKit';
import { eventNow } from 'src/pages/index/eventClock';

const W = ST.W * T;
const H = ST.H * T;
type C = CanvasRenderingContext2D;

const GOLD: Pal = { hi: '#fff3c0', light: '#f4d27c', base: '#d2a04c', dark: '#91693a', deep: '#54402f' };
const NAVY: Pal = { hi: '#8fa4ec', light: '#5468bc', base: '#33448e', dark: '#222f68', deep: '#151c46' };
const WOOD: Pal = { hi: '#dcaa84', light: '#b67f66', base: '#8f5f58', dark: '#64424d', deep: '#40293f' };
const STONE: Pal = { hi: '#e2dcf8', light: '#b9b1e0', base: '#9389c4', dark: '#665d9c', deep: '#423b72' };
const CREAM: Pal = { hi: '#fffaf0', light: '#efe4e8', base: '#cfc2da', dark: '#9a8cb6', deep: '#655a8a' };
const ROSE: Pal = { hi: '#ffc4d0', light: '#e8879e', base: '#bd5a80', dark: '#83406c', deep: '#542b52' };
const LEAF: Pal = { hi: '#8fe0c4', light: '#58b0a6', base: '#3a8290', dark: '#295f78', deep: '#1c4260' };
const FLOWERS = ['#bfe4ff', '#ffd2ea', '#fff2b8', '#d4c4ff', '#b8ffe4'] as const;

// 疊光：只加亮
function shine(c: C, x: number, y: number, r: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.45, `rgba(${rgb},${a * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star4(c: C, x: number, y: number, r: number, color: string): void {
  poly(c, color, [[x, y - r], [x + r * 0.22, y - r * 0.22], [x + r, y], [x + r * 0.22, y + r * 0.22], [x, y + r], [x - r * 0.22, y + r * 0.22], [x - r, y], [x - r * 0.22, y - r * 0.22]]);
}
function star5(c: C, x: number, y: number, r: number, color: string, a = 0): void {
  poly(c, color, Array.from({ length: 10 }, (_, i): [number, number] => {
    const t = a + (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * 0.5 : r;
    return [x + Math.cos(t) * q, y + Math.sin(t) * q];
  }));
}

// ═══════════════════ 星空 ═══════════════════
const OUT_M = 280;
const RY = ST.rail * T;
// 銀河的中線：左下往右上
const galaxyY = (x: number): number => 214 - x * 0.2 + Math.sin(x * 0.006) * 24;
function paintSky(c: C): void {
  const rand = seeded(20261);
  const X0 = -OUT_M;
  const XW = W + OUT_M * 2;
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [k, col] of [[0, '#0d1240'], [0.16, '#1c2064'], [0.3, '#3a3186'], [0.42, '#6b479c'], [0.5, '#8d5aa6'], [0.6, '#54408f'], [0.78, '#272661'], [1, '#101440']] as const) g.addColorStop(k, col);
  c.fillStyle = g;
  c.fillRect(X0, 0, XW, H);
  const blob = (x: number, y: number, rx: number, ry: number, rgb: string, a: number, rot = -0.2) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(1, ry / rx);
    const b = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    b.addColorStop(0, `rgba(${rgb},${a})`);
    b.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = b;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  };
  // 星雲和銀河：一團團疊起來
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i += 1) blob(X0 + rand() * XW, rand() * H, 70 + rand() * 120, 40 + rand() * 60, ['90,80,200', '190,90,170', '60,130,190'][i % 3]!, 0.13);
  for (let i = 0; i < 80; i += 1) {
    const x = X0 + (i / 80) * XW + rand() * 14;
    blob(x, galaxyY(x) + (rand() - 0.5) * 40, 44 + rand() * 56, 18 + rand() * 24, ['170,160,255', '255,190,220', '150,210,255', '255,226,190'][Math.floor(rand() * 4)]!, 0.16);
  }
  c.globalCompositeOperation = 'source-over';
  // 銀河中間的暗帶
  for (let i = 0; i < 44; i += 1) {
    const x = X0 + (i / 44) * XW + rand() * 20;
    blob(x, galaxyY(x) + (rand() - 0.5) * 16, 26 + rand() * 34, 5 + rand() * 7, '40,24,90', 0.42);
  }
  // 星星：銀河附近特別密
  for (let i = 0; i < 3400; i += 1) {
    const x = X0 + rand() * XW;
    const near = i < 2200;
    const y = near ? galaxyY(x) + (rand() + rand() + rand() - 1.5) * 74 : rand() * H;
    if (y < 0) continue;
    const k = rand();
    c.globalAlpha = 0.35 + rand() * 0.65;
    const z = k < 0.8 ? 0.7 : k < 0.97 ? 1.2 : 1.8;
    px(c, ['#ffffff', '#cfe0ff', '#ffe9c4', '#ffd0e4'][Math.floor(rand() * 4)]!, x, y, z, z);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 46; i += 1) star4(c, X0 + rand() * XW, rand() * H, 2 + rand() * 3, 'rgba(255,250,230,0.85)');
  paintRail(c);
}
// 發光的鐵軌：中間一段平的，兩頭往天上彎
const railY = (x: number): number => {
  const l = Math.max(0, 40 - x);
  const r = Math.max(0, x - (W - 60));
  return RY + 2 - l * l * 0.0011 - r * r * 0.0016;
};
function paintRail(c: C): void {
  const pts = (dy: number): [number, number][] => Array.from({ length: 180 }, (_, i) => {
    const x = -OUT_M + (i / 179) * (W + OUT_M * 2);
    return [x, railY(x) + dy];
  });
  c.globalCompositeOperation = 'lighter';
  line(c, 'rgba(150,170,255,0.16)', 26, pts(-2));
  line(c, 'rgba(190,200,255,0.2)', 12, pts(-2));
  c.globalCompositeOperation = 'source-over';
  for (let x = -OUT_M; x < W + OUT_M; x += 11) {
    poly(c, '#6d63ae', [[x - 2, railY(x) - 7], [x + 3, railY(x) - 7], [x + 4, railY(x) + 4], [x - 3, railY(x) + 4]]);
    px(c, '#b4aaf0', x - 2, railY(x) - 7, 5, 1.2);
  }
  line(c, '#fff0b4', 1.8, pts(-5));
  line(c, '#ffe08a', 2.4, pts(1.4));
  line(c, '#fffbe6', 0.8, pts(0.8));
}

// ═══════════════════ 島 ═══════════════════
const PY0 = ST.platform.y0 * T;
const PY1 = ST.platform.y1 * T;
const SY = ST.south * T;
function islandPath(c: C, dy = 0, grow = 0): void {
  c.beginPath();
  c.moveTo(edgeInset(17) * T - grow, PY0 + dy);
  for (let y = 17.4; y <= ST.south; y += 0.4) c.lineTo(edgeInset(y) * T - grow, y * T + dy);
  // 南緣：微微往下鼓
  const a = edgeInset(ST.south) * T - grow;
  for (let i = 1; i < 30; i += 1) {
    const k = i / 30;
    c.lineTo(a + (W - a * 2) * k, SY + dy + Math.sin(k * Math.PI) * 14 + Math.sin(k * 23) * 2 + grow * 0.5);
  }
  for (let y = ST.south; y >= 17.2; y -= 0.4) c.lineTo(W - edgeInset(y) * T + grow, y * T + dy);
  c.lineTo(W - edgeInset(17) * T + grow, PY0 + dy);
  c.closePath();
}
const PATHS: { w: number; pts: [number, number][] }[] = [
  { w: 27, pts: [[4, 28.7], [16, 28.7], [28, 28.9], [39.6, 28.7]] },
  { w: 22, pts: [[23.4, 20.6], [23.4, 28.6]] },
  { w: 22, pts: [[31.3, 20.6], [31.3, 28.6]] },
  { w: 20, pts: [[16.4, 20.6], [16.6, 28.6]] },
  { w: 22, pts: [[28, 28.9], [28, 32.4]] },
  { w: 20, pts: [[21.4, 35.4], [15.4, 35.2], [11.6, 34.4]] },
  { w: 20, pts: [[34.6, 35.4], [40.6, 35], [44.6, 34.6]] },
];
function paintIsland(c: C): void {
  const rand = seeded(5150);
  // 島底的岩石：往下收成尖，嵌著水晶
  const under: [number, number, number][] = [[150, 120, 30], [230, 150, 52], [330, 170, 66], [448, 190, 74], [560, 170, 60], [660, 150, 50], [742, 110, 28]];
  for (const [x, w, l] of under) {
    poly(c, '#2b2458', [[x - w * 0.62, SY - 26], [x + w * 0.62, SY - 26], [x + w * 0.16, SY + l * 0.72], [x, SY + l], [x - w * 0.2, SY + l * 0.64]]);
    poly(c, '#4a3f86', [[x - w * 0.56, SY - 26], [x + w * 0.1, SY - 26], [x - w * 0.04, SY + l * 0.7], [x - w * 0.18, SY + l * 0.56]]);
    poly(c, '#6a5cae', [[x - w * 0.5, SY - 20], [x - w * 0.24, SY - 20], [x - w * 0.16, SY + l * 0.42]]);
  }
  for (const [x, y, z, col] of CRYSTALS) {
    poly(c, col, [[x - z * 0.4, y], [x - z * 0.5, y + z], [x, y + z * 1.9], [x + z * 0.5, y + z], [x + z * 0.4, y]]);
    poly(c, 'rgba(255,255,255,0.6)', [[x - z * 0.3, y], [x - z * 0.4, y + z], [x, y + z * 1.8], [x - z * 0.06, y]]);
  }
  // 島的側面（土）
  islandPath(c, 12, 1);
  c.fillStyle = '#372d68';
  c.fill();
  islandPath(c, 6, 1);
  c.fillStyle = '#54478e';
  c.fill();
  // 草地
  c.save();
  islandPath(c);
  c.clip();
  const g = c.createLinearGradient(0, PY1, 0, SY);
  g.addColorStop(0, '#2e5f78');
  g.addColorStop(0.5, '#35748a');
  g.addColorStop(1, '#2a5a78');
  c.fillStyle = g;
  c.fillRect(0, PY0, W, H - PY0);
  for (let i = 0; i < 230; i += 1) ell(c, rand() * W, PY1 + rand() * (SY - PY1 + 12), 10 + rand() * 26, 3 + rand() * 7, rand() < 0.5 ? 'rgba(110,200,190,0.15)' : 'rgba(20,34,86,0.2)');
  for (let i = 0; i < 5200; i += 1) {
    const k = rand();
    px(c, k < 0.4 ? 'rgba(24,52,96,0.6)' : k < 0.85 ? 'rgba(104,190,180,0.5)' : 'rgba(168,240,214,0.6)', rand() * W, PY1 + rand() * (SY - PY1 + 14), 1, 2 + rand() * 2);
  }
  // 小路：淡紫色的石片
  for (const p of PATHS) {
    c.lineCap = 'round';
    const q = p.pts.map(([x, y]) => [x * T, y * T] as [number, number]);
    line(c, 'rgba(24,34,84,0.5)', p.w + 5, q);
    line(c, '#6c62a4', p.w, q);
    c.lineCap = 'butt';
  }
  const pond = (gx: number, w: number, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(ST.pond.x * T, ST.pond.y * T, ST.pond.rx * T + gx, ST.pond.ry * T + gx * 0.8, 0, 0, Math.PI * 2);
    c.stroke();
  };
  pond(17, 25, 'rgba(24,34,84,0.5)');
  pond(17, 20, '#6c62a4');
  const onPath = (x: number, y: number): boolean => {
    const e = Math.hypot((x - ST.pond.x * T) / (ST.pond.rx * T + 17), (y - ST.pond.y * T) / (ST.pond.ry * T + 13.6));
    if (Math.abs(e - 1) < 0.1) return true;
    return PATHS.some((p) => p.pts.some((b, i) => {
      const a = p.pts[i - 1];
      if (!a) return false;
      const dx = (b[0] - a[0]) * T;
      const dy = (b[1] - a[1]) * T;
      const t = Math.max(0, Math.min(1, ((x - a[0] * T) * dx + (y - a[1] * T) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - a[0] * T - dx * t, y - a[1] * T - dy * t) < p.w / 2 - 2.6;
    }));
  };
  for (let y = PY1; y < SY; y += 6.4) for (let x = 40 + ((y / 6.4) % 2) * 5; x < W - 40; x += 11) {
    const jx = x + rand() * 3;
    const jy = y + rand() * 2;
    if (!onPath(jx, jy)) continue;
    const k = rand();
    ell(c, jx, jy + 0.8, 5, 2.7, '#4e4686');
    ell(c, jx, jy, 4.8, 2.5, k < 0.2 ? '#c2b9ea' : k < 0.7 ? '#a097d0' : '#8f86c2');
    ell(c, jx - 1, jy - 0.7, 2.8, 1, 'rgba(255,255,255,0.22)');
  }
  // 草地邊的亮邊
  islandPath(c, -1);
  c.strokeStyle = 'rgba(150,236,214,0.55)';
  c.lineWidth = 2.4;
  c.stroke();
  // 月台：月白色的石磚
  const x0 = 1.6 * T - 4;
  const pw = W - x0 * 2;
  px(c, STONE.dark, x0, PY0, pw, PY1 - PY0);
  for (let j = 0; j < 7; j += 1) for (let x = x0 - (j % 2) * 9; x < x0 + pw; x += 18) {
    const k = rand();
    px(c, k < 0.2 ? '#c9c2ec' : k < 0.75 ? '#b3abde' : '#a29ad0', x, PY0 + j * 9, 17.2, 8.2);
    px(c, 'rgba(255,255,255,0.28)', x, PY0 + j * 9, 17.2, 0.9);
  }
  beam(c, STONE, x0, PY0 - 1, pw, 6);
  // 黃色警戒線
  px(c, '#a8843e', x0, PY0 + 9, pw, 4);
  px(c, '#ffe08a', x0, PY0 + 9, pw, 2.8);
  for (let x = x0 + 4; x < x0 + pw; x += 6) px(c, '#fff8d4', x, PY0 + 10, 2, 1);
  beam(c, STONE, x0, PY1 - 5, pw, 7);
  px(c, 'rgba(14,20,60,0.35)', x0, PY1 + 2, pw, 4);
  // 觀星台的木露台
  const t = ST.terrace;
  px(c, 'rgba(14,20,60,0.4)', t.x0 * T, t.y0 * T + 4, (t.x1 - t.x0) * T, (t.y1 - t.y0) * T + 2);
  px(c, WOOD.deep, t.x0 * T, t.y0 * T, (t.x1 - t.x0) * T, (t.y1 - t.y0) * T + 2);
  for (let y = t.y0 * T; y < t.y1 * T; y += 6) for (let x = t.x0 * T - rand() * 20; x < t.x1 * T; x += 38) {
    const a = Math.max(x, t.x0 * T + 1);
    px(c, ['#a87a74', '#b4867a', '#9c706e'][Math.floor(rand() * 3)]!, a, y, Math.min(37, t.x1 * T - 1 - a), 5.2);
  }
  beam(c, WOOD, t.x0 * T - 2, t.y1 * T - 2, (t.x1 - t.x0) * T + 4, 6);
  c.restore();
  // 花田：矮矮的發光小花（光在 drawFlowerGlow 疊）
  for (const [fx, fy, n, rx, ry] of FIELDS) for (let i = 0; i < n; i += 1) {
    const a = rand() * Math.PI * 2;
    const q = Math.sqrt(rand());
    const x = fx * T + Math.cos(a) * q * rx * T;
    const y = fy * T + Math.sin(a) * q * ry * T;
    const col = FLOWERS[Math.floor(rand() * FLOWERS.length)]!;
    line(c, LEAF.light, 0.9, [[x, y], [x + 0.6, y - 5]]);
    px(c, LEAF.dark, x - 2, y - 2, 2, 1);
    const z = 1.5 + rand() * 1.1;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) ell(c, x + 0.6 + dx * z * 0.8, y - 6 + dy * z * 0.8, z * 0.72, z * 0.72, col);
    ell(c, x + 0.6, y - 6, z * 0.45, z * 0.45, '#fffbe0');
  }
}
const CRYSTALS: [number, number, number, string][] = [[206, SY + 4, 9, '#8fd8ff'], [220, SY + 2, 6, '#c0a8ff'], [402, SY + 26, 11, '#c0a8ff'], [417, SY + 24, 7, '#8fd8ff'], [520, SY + 14, 8, '#ffb8e0'], [640, SY + 8, 10, '#8fd8ff'], [655, SY + 2, 6, '#ffb8e0']];
const FIELDS: [number, number, number, number, number][] = [
  [8.6, 24, 1, 0.1, 0.1],
  [19.8, 23.6, 34, 2, 1.1],
  [27.4, 23.4, 40, 2.6, 0.9],
  [35.6, 23.6, 40, 2.6, 1.2],
  [6.4, 31.6, 50, 2.8, 1.5],
  [17.6, 32, 54, 3.2, 1.2],
  [36.8, 31.8, 44, 2, 1.2],
  [16.6, 38, 80, 4.4, 1.5],
  [28, 39.2, 40, 4, 0.8],
  [39.4, 38.2, 80, 4.6, 1.4],
  [49.6, 33.6, 34, 2, 1.1],
];
function paintStartrainGround(c: C): void {
  paintSky(c);
  paintIsland(c);
}

// ═══════════════════ 天上會動的 ═══════════════════
const TWINKLE = (() => {
  const rand = seeded(99);
  return Array.from({ length: 70 }, () => ({ x: rand() * W, y: rand() * rand() * 260, z: 1.6 + rand() * 3, p: rand() * 6, v: 0.8 + rand() * 1.6 }));
})();
// 原創的星座：一隻貓、一把茶壺、一本書、一條鯨魚（點連成線，輪流亮起來）
const SIGNS: { name: string; x: number; y: number; pts: [number, number][]; links: [number, number][] }[] = [
  { name: '貓座', x: 52, y: 42, pts: [[0, 18], [6, 0], [14, 10], [26, 10], [34, 0], [38, 18], [28, 32], [10, 32], [52, 50], [66, 34]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [6, 8], [8, 9]] },
  { name: '茶壺座', x: 236, y: 22, pts: [[0, 10], [12, 26], [16, 44], [46, 44], [52, 24], [42, 12], [22, 12], [32, 2], [66, 18], [62, 38]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [6, 7], [7, 5], [4, 8], [8, 9], [9, 3]] },
  { name: '書座', x: 454, y: 44, pts: [[0, 6], [26, 14], [54, 4], [56, 36], [27, 46], [1, 38]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 4]] },
  { name: '鯨魚座', x: 590, y: 82, pts: [[0, 20], [16, 6], [42, 4], [66, 16], [86, 10], [98, 0], [96, 20], [66, 26], [34, 34], [10, 32]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7], [7, 8], [8, 9], [9, 0]] },
];
function drawHeavens(c: C, d: DrawCtx): void {
  const s = d.seconds;
  for (const t of TWINKLE) {
    const k = 0.35 + 0.65 * Math.abs(Math.sin(s * t.v * 0.5 + t.p));
    star4(c, t.x, t.y, t.z * k, `rgba(255,252,236,${(0.4 + k * 0.6).toFixed(2)})`);
  }
  // 月亮
  const mx = 196;
  const my = 74;
  c.save();
  c.globalCompositeOperation = 'lighter';
  shine(c, mx, my, 96, '255,232,180', 0.36);
  c.restore();
  layer(c, 'st-moon', mx - 30, my - 30, 60, 60, (o) => {
    ell(o, mx, my, 24, 24, '#ffe9b0');
    ell(o, mx - 2, my - 2, 21, 21, '#fff6d8');
    o.globalCompositeOperation = 'destination-out';
    ell(o, mx + 11, my - 7, 20, 20, '#000');
    o.globalCompositeOperation = 'source-over';
    for (const [x, y, r] of [[-14, 5, 2.6], [-7, 14, 2], [-17, -5, 1.6], [2, 18, 1.4]] as const) ell(o, mx + x, my + y, r, r * 0.9, 'rgba(214,170,110,0.5)');
  });
  // 帶環的行星
  const ox = 784;
  const oy = 62;
  c.save();
  c.globalCompositeOperation = 'lighter';
  shine(c, ox, oy, 86, '255,170,190', 0.3);
  c.restore();
  layer(c, 'st-planet', ox - 66, oy - 46, 132, 92, (o) => {
    const ring = (from: number, to: number) => {
      for (const [r, w, col] of [[54, 3, '#ffe2b0'], [48.5, 5, '#f3b89a'], [43, 3, '#d98fae']] as const) {
        o.strokeStyle = col;
        o.lineWidth = w * 0.7;
        o.beginPath();
        o.ellipse(ox, oy, r, r * 0.27, -0.3, from, to);
        o.stroke();
      }
    };
    ring(Math.PI, Math.PI * 2);
    o.save();
    o.beginPath();
    o.arc(ox, oy, 30, 0, Math.PI * 2);
    o.clip();
    ell(o, ox, oy, 30, 30, '#7c4a92');
    ell(o, ox - 5, oy - 5, 29, 29, '#b8659c');
    ell(o, ox - 9, oy - 9, 25, 25, '#e88ea4');
    ell(o, ox - 12, oy - 13, 16, 14, '#ffc0b0');
    for (const [k, col] of [[-10, 'rgba(255,226,190,0.5)'], [2, 'rgba(124,60,130,0.35)'], [11, 'rgba(255,210,190,0.35)']] as const) curve(o, col, 4, ox - 34, oy + k + 9, ox, oy + k + 6, ox + 34, oy + k - 10);
    o.restore();
    ring(0, Math.PI);
  });
  // 星座：每 9 秒亮一個
  const n = Math.floor(s / 9) % SIGNS.length;
  SIGNS.forEach((g, i) => {
    const t = (s % 9) / 9;
    const a = i === n ? Math.min(1, t * 5, (1 - t) * 5) : 0;
    g.links.forEach(([p, q], k) => {
      const grow = Math.max(0, Math.min(1, t * 9 - k * 0.32));
      if (a <= 0 || grow <= 0) return;
      const A = g.pts[p]!;
      const B = g.pts[q]!;
      line(c, `rgba(190,214,255,${(0.75 * a).toFixed(2)})`, 1, [[g.x + A[0], g.y + A[1]], [g.x + A[0] + (B[0] - A[0]) * grow, g.y + A[1] + (B[1] - A[1]) * grow]]);
    });
    for (const [x, y] of g.pts) star4(c, g.x + x, g.y + y, 2.6 + a * 2, a > 0 ? '#fff4c4' : 'rgba(224,232,255,0.9)');
    if (a > 0) {
      const xs = g.pts.map((p) => p[0]);
      c.globalAlpha = a;
      text(c, g.name, g.x + (Math.min(...xs) + Math.max(...xs)) / 2, g.y + Math.max(...g.pts.map((p) => p[1])) + 11, '#ffe9b0', `800 8px ${FONT_TC}`);
      c.globalAlpha = 1;
    }
  });
  // 流星
  for (const [cy, ph, x0, y0] of [[7, 0, 640, 10], [11, 0.4, 380, 0], [17, 0.7, 880, 60]] as const) {
    const t = ((s + ph * cy) % cy) / 1.1;
    if (t > 1) continue;
    const x = x0 - t * 210;
    const y = y0 + t * 92;
    const m = c.createLinearGradient(x, y, x + 62, y - 27);
    m.addColorStop(0, `rgba(255,250,220,${(1 - t).toFixed(2)})`);
    m.addColorStop(1, 'rgba(170,200,255,0)');
    c.strokeStyle = m;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 62, y - 27);
    c.stroke();
    star4(c, x, y, 4 * (1 - t), '#ffffff');
  }
  // 遠遠飛過去的另一班車（真的時間，大家看到的一樣）
  const cycle = 75;
  const k = ((eventNow().getTime() / 1000) % cycle) / 26;
  if (k < 1) {
    const z = 0.5;
    const x = W + 60 - k * (W + 60 + STAR_TRAIN_W * z + 100);
    const y = 34 + Math.pow(k - 0.45, 2) * 190;
    starTrain(c, x, y + 20, z, Math.atan(-(k - 0.45) * 0.38), s);
  }
}

// ═══════════════════ 星空列車 ═══════════════════
const CAR = { x0: ST.car.x0 * T, x1: ST.car.x1 * T, roof: ST.car.roof * T, wall: ST.car.wall * T, floor: ST.car.floor * T, y1: ST.car.y1 * T };
const DOOR = { x0: CAR_DOOR.x0 * T, x1: CAR_DOOR.x1 * T };
function roofShape(o: C, x0: number, x1: number, y: number): void {
  const w = x1 - x0;
  const path = (g: number, dy: number, col: string) => {
    o.fillStyle = col;
    o.beginPath();
    o.moveTo(x0 - 6 - g, y + 26 + dy);
    o.quadraticCurveTo(x0 - 6 - g, y + 4 + dy, x0 + 20, y + 3 + dy);
    o.lineTo(x1 - 20, y + 3 + dy);
    o.quadraticCurveTo(x1 + 6 + g, y + 4 + dy, x1 + 6 + g, y + 26 + dy);
    o.closePath();
    o.fill();
  };
  path(0, 0, NAVY.deep);
  path(-1.6, 1.4, NAVY.dark);
  px(o, NAVY.base, x0 + 8, y + 5.4, w - 16, 7);
  px(o, NAVY.light, x0 + 14, y + 5.4, w - 28, 1.6);
  // 屋頂上的氣窗
  px(o, NAVY.deep, x0 + 26, y - 6, w - 52, 11);
  px(o, NAVY.base, x0 + 27, y - 5, w - 54, 9);
  px(o, NAVY.light, x0 + 27, y - 5, w - 54, 1.4);
  for (let x = x0 + 33; x < x1 - 36; x += 14) { px(o, GOLD.base, x, y - 2.4, 9, 5); px(o, '#ffe6a0', x + 0.8, y - 1.6, 7.4, 3.4); }
  beam(o, GOLD, x0 - 7, y + 22, w + 14, 5);
}
function wheels(o: C, xs: readonly number[], y: number, r: number): void {
  for (const x of xs) {
    ell(o, x, y - r, r, r, NAVY.deep);
    ell(o, x, y - r, r * 0.82, r * 0.82, GOLD.base);
    ell(o, x, y - r, r * 0.66, r * 0.66, NAVY.dark);
    for (let i = 0; i < 8; i += 1) line(o, GOLD.base, 1.1, [[x, y - r], [x + Math.cos((i / 8) * 6.283) * r * 0.7, y - r + Math.sin((i / 8) * 6.283) * r * 0.7]]);
    ell(o, x, y - r, r * 0.22, r * 0.22, GOLD.hi);
  }
}
function paintCar(o: C): void {
  const { x0, x1, roof, wall, floor, y1 } = CAR;
  const w = x1 - x0;
  wheels(o, [x0 + 24, x0 + 46, x1 - 46, x1 - 24], y1 + 1, 8);
  // 後牆：上半米白、下半木板
  px(o, NAVY.deep, x0 - 4, wall - 6, w + 8, y1 - wall + 2);
  px(o, '#8d6f98', x0, wall - 4, w, floor - wall + 4);
  for (let x = x0 + 3; x < x1; x += 9) px(o, 'rgba(255,220,240,0.12)', x, wall - 4, 4, floor - wall);
  px(o, WOOD.dark, x0, floor - 20, w, 20);
  for (let x = x0 + 4; x < x1 - 8; x += 17) { px(o, WOOD.base, x, floor - 17, 13.6, 14); px(o, WOOD.light, x, floor - 17, 13.6, 1.2); }
  beam(o, GOLD, x0, floor - 22, w, 3);
  // 地板：星星圖案的深藍地毯
  px(o, NAVY.dark, x0, floor, w, y1 - floor - 4);
  px(o, '#3b4896', x0 + 5, floor + 7, w - 10, y1 - floor - 18);
  for (const y of [floor + 5, y1 - 13]) px(o, GOLD.base, x0 + 4, y, w - 8, 1.4);
  for (let i = 0; i < 26; i += 1) star4(o, x0 + 14 + i * 9, floor + 15 + ((i * 13) % 26), 2.4, 'rgba(244,210,124,0.65)');
  const sh = o.createLinearGradient(0, floor, 0, floor + 12);
  sh.addColorStop(0, 'rgba(16,10,44,0.55)');
  sh.addColorStop(1, 'rgba(16,10,44,0)');
  o.fillStyle = sh;
  o.fillRect(x0, floor, w, 12);
  // 大窗：真的挖空，看得到後面會動的星星
  for (const x of WINDOWS) {
    px(o, GOLD.dark, x - 3.4, wall + 1.6, WW + 6.8, 41);
    px(o, GOLD.light, x - 2.2, wall + 2.8, WW + 4.4, 38.6);
    o.globalCompositeOperation = 'destination-out';
    px(o, '#000', x, wall + 5, WW, 34);
    o.globalCompositeOperation = 'source-over';
    px(o, 'rgba(150,180,255,0.1)', x, wall + 5, WW, 34);
    poly(o, 'rgba(255,255,255,0.12)', [[x + 4, wall + 39], [x + 20, wall + 5], [x + 27, wall + 5], [x + 11, wall + 39]]);
    // 窗簾
    for (const s of [0, 1]) {
      const cx = s ? x + WW : x;
      const k = s ? -1 : 1;
      poly(o, ROSE.dark, [[cx - k * 3, wall + 1], [cx + k * 13, wall + 1], [cx + k * 5, wall + 22], [cx + k * 7, wall + 39], [cx - k * 3, wall + 39]]);
      poly(o, ROSE.base, [[cx - k * 3, wall + 1], [cx + k * 9, wall + 1], [cx + k * 2.4, wall + 22], [cx + k * 4, wall + 38], [cx - k * 3, wall + 38]]);
      poly(o, ROSE.light, [[cx - k * 1, wall + 1], [cx + k * 2, wall + 1], [cx - k * 0.4, wall + 22]]);
      px(o, GOLD.light, cx - 3 + k * 1.6, wall + 21, 6, 2);
    }
    beam(o, GOLD, x - 5, wall - 0.6, WW + 10, 2.8);
  }
  // 兩邊的牆
  for (const x of [x0 - 5, x1 - 5]) { column(o, NAVY, x, wall - 6, 10, y1 - wall + 2); beam(o, GOLD, x - 1, floor - 6, 12, 3); }
  roofShape(o, x0, x1, roof);
  // 門口的踏板
  px(o, GOLD.deep, DOOR.x0, y1 - 5, DOOR.x1 - DOOR.x0, 9);
  for (let i = 0; i < 2; i += 1) beam(o, GOLD, DOOR.x0 + i * 2, y1 - 5 + i * 4, DOOR.x1 - DOOR.x0 - i * 4, 4);
}
const WW = 48;
const WINDOWS = [CAR.x0 + 17, CAR.x0 + 74, CAR.x0 + 124.4 + 0, CAR.x0 + 181].map((x) => Math.round(x));
// 車廂靠月台這側只留一段矮牆，人坐在裡面看得到
function drawCarFront(c: C): void {
  layer(c, 'st-carfront', CAR.x0 - 8, CAR.y1 - 18, CAR.x1 - CAR.x0 + 16, 26, (o) => {
    for (const [a, b] of [[CAR.x0 - 5, DOOR.x0], [DOOR.x1, CAR.x1 + 5]] as const) {
      px(o, NAVY.deep, a, CAR.y1 - 11, b - a, 13);
      px(o, NAVY.base, a, CAR.y1 - 10, b - a, 10);
      px(o, NAVY.light, a, CAR.y1 - 10, b - a, 1.4);
      beam(o, GOLD, a, CAR.y1 - 13, b - a, 3.4);
      px(o, GOLD.base, a, CAR.y1 - 3.4, b - a, 1.4);
      for (let x = a + 12; x < b - 6; x += 20) star4(o, x, CAR.y1 - 6, 2.6, GOLD.light);
    }
    for (const x of [DOOR.x0 - 3, DOOR.x1]) { column(o, GOLD, x, CAR.y1 - 18, 3, 20); ell(o, x + 1.5, CAR.y1 - 17, 2.4, 2.2, GOLD.hi); }
  });
}
function paintLoco(o: C): void {
  const x0 = ST.loco.x0 * T;
  const y = CAR.y1;
  // 排障器、底盤
  poly(o, GOLD.dark, [[x0 - 14, y + 1], [x0 + 8, y - 22], [x0 + 14, y + 1]]);
  for (let i = 0; i < 4; i += 1) line(o, GOLD.light, 1.4, [[x0 - 11 + i * 6, y], [x0 + 6 + i * 2, y - 20]]);
  px(o, NAVY.deep, x0 + 6, y - 22, 138, 12);
  beam(o, ROSE, x0 + 4, y - 24, 142, 4.4);
  // 鍋爐
  const by = y - 72;
  const g = o.createLinearGradient(0, by, 0, by + 50);
  for (const [k, col] of [[0, NAVY.base], [0.16, NAVY.hi], [0.3, NAVY.light], [0.55, NAVY.base], [0.8, NAVY.dark], [1, NAVY.deep]] as const) g.addColorStop(k, col);
  o.fillStyle = g;
  o.fillRect(x0 + 8, by, 92, 50);
  for (const x of [x0 + 30, x0 + 56, x0 + 82]) beam2(o, x, by, 50);
  ell(o, x0 + 8, by + 25, 8, 25.4, NAVY.deep);
  ell(o, x0 + 6.6, by + 25, 6.6, 22, NAVY.base);
  ell(o, x0 + 5.6, by + 25, 4.6, 16, GOLD.dark);
  star5(o, x0 + 5, by + 25, 8, GOLD.light);
  // 煙囪、沙包、汽笛
  poly(o, NAVY.deep, [[x0 + 16, by + 2], [x0 + 34, by + 2], [x0 + 39, by - 27], [x0 + 11, by - 27]]);
  poly(o, NAVY.light, [[x0 + 18, by + 2], [x0 + 22, by + 2], [x0 + 20, by - 26], [x0 + 14, by - 26]]);
  beam(o, GOLD, x0 + 8, by - 32, 34, 6);
  for (const [x, r] of [[x0 + 52, 10], [x0 + 76, 8]] as const) {
    ell(o, x, by, r, r * 0.9, GOLD.dark);
    ell(o, x - 1, by - 1, r * 0.86, r * 0.76, GOLD.base);
    ell(o, x - r * 0.35, by - r * 0.45, r * 0.36, r * 0.26, GOLD.hi);
  }
  // 車頭燈：一顆星
  px(o, NAVY.deep, x0 - 2, by - 12, 12, 13);
  beam(o, GOLD, x0 - 3, by - 14, 14, 3);
  ell(o, x0 - 1, by - 5, 6, 6.4, GOLD.base);
  ell(o, x0 - 2, by - 5, 4.6, 5.2, '#fff6cc');
  // 駕駛室
  const cx = x0 + 100;
  px(o, NAVY.deep, cx, by - 24, 46, 78);
  px(o, NAVY.base, cx + 1.4, by - 22, 43, 74);
  px(o, NAVY.light, cx + 1.4, by - 22, 3, 74);
  poly(o, NAVY.deep, [[cx - 6, by - 22], [cx + 4, by - 34], [cx + 44, by - 34], [cx + 53, by - 22]]);
  px(o, NAVY.light, cx + 5, by - 33, 38, 2);
  beam(o, GOLD, cx - 8, by - 24, 63, 4);
  px(o, GOLD.dark, cx + 7, by - 13, 31, 25);
  px(o, GOLD.light, cx + 8, by - 12, 29, 23);
  px(o, '#ffdf98', cx + 9.6, by - 10.4, 25.8, 20);
  px(o, '#fff2c4', cx + 9.6, by - 10.4, 25.8, 6);
  o.drawImage(getAvatarFrame(lookColors(3, 1, { body: 0 }), 'left', 'idle'), 0, 0, 16, 13, cx + 14, by - 4, 16, 13);
  px(o, GOLD.light, cx + 21.6, by - 12, 1.6, 23);
  text(o, '銀河 7 號', cx + 23, by + 25, GOLD.light, `900 8px ${FONT_TC}`, 'center', 40);
  // 輪子、連桿
  wheels(o, [x0 + 28, x0 + 47], y + 1, 9);
  wheels(o, [x0 + 78, x0 + 114], y + 1, 15);
  line(o, GOLD.dark, 4.6, [[x0 + 30, y - 9], [x0 + 114, y - 10]]);
  line(o, GOLD.light, 2.4, [[x0 + 30, y - 10], [x0 + 114, y - 11]]);
  // 車鉤
  px(o, NAVY.deep, x0 + 145, y - 16, 14, 6);
}
function beam2(o: C, x: number, y: number, h: number): void {
  px(o, GOLD.dark, x, y, 4, h);
  px(o, GOLD.base, x, y, 3, h);
  px(o, GOLD.hi, x, y + 7, 3, 7);
}
function paintCar2(o: C): void {
  const x0 = ST.car2.x0 * T;
  const x1 = ST.car2.x1 * T;
  const w = x1 - x0;
  const { roof, wall, y1 } = CAR;
  const dx = ST.car2.door * T;
  px(o, NAVY.deep, x0 - 12, y1 - 16, 14, 6);
  wheels(o, [x0 + 18, x0 + 38, x1 - 38, x1 - 18], y1 + 1, 8);
  px(o, NAVY.deep, x0 - 1, wall - 6, w + 2, y1 - wall - 2);
  px(o, NAVY.base, x0, wall - 6, w, y1 - wall - 6);
  for (let x = x0 + 8; x < x1; x += 8) px(o, 'rgba(18,24,70,0.4)', x, wall + 48, 1, y1 - wall - 60);
  beam(o, GOLD, x0, wall + 44, w, 3);
  beam(o, GOLD, x0 - 1, y1 - 12, w + 2, 4);
  for (const x of [x0 + 8, x0 + 33, x1 - 55, x1 - 30]) {
    px(o, GOLD.dark, x - 1.6, wall + 6, 25, 32);
    px(o, GOLD.light, x - 0.6, wall + 7, 23, 30);
    px(o, '#ffd98a', x + 1, wall + 8.6, 19.8, 26.8);
    px(o, '#fff0be', x + 1, wall + 8.6, 19.8, 9);
    poly(o, ROSE.base, [[x + 1, wall + 8.6], [x + 7, wall + 8.6], [x + 3, wall + 22], [x + 1, wall + 30]]);
    poly(o, ROSE.base, [[x + 20.8, wall + 8.6], [x + 14.8, wall + 8.6], [x + 18.8, wall + 22], [x + 20.8, wall + 30]]);
  }
  // 開著的門、踏板
  px(o, GOLD.dark, dx - 13, wall - 1, 26, y1 - wall - 5);
  px(o, GOLD.light, dx - 12, wall, 24, y1 - wall - 6);
  px(o, '#ffd88c', dx - 10, wall + 2, 20, y1 - wall - 9);
  px(o, '#fff2c8', dx - 10, wall + 2, 20, 30);
  px(o, '#c98f66', dx - 10, y1 - 24, 20, 17);
  for (let i = 0; i < 3; i += 1) beam(o, GOLD, dx - 12 - i, y1 - 8 + i * 4, 24 + i * 2, 4);
  // 門上的去向牌
  px(o, GOLD.deep, dx - 18, wall - 1, 36, 13);
  px(o, '#1a1f50', dx - 17, wall, 34, 11);
  text(o, '往 台北', dx, wall + 5.8, '#ffe9a8', `900 7.5px ${FONT_TC}`);
  roofShape(o, x0, x1, roof - 8);
  // 車尾的小露台
  px(o, GOLD.dark, x1 + 2, y1 - 12, 13, 4);
  for (const x of [x1 + 5, x1 + 13]) column(o, GOLD, x, y1 - 32, 2, 21);
  beam(o, GOLD, x1 + 2, y1 - 33, 14, 2.6);
  ell(o, x1 + 11, y1 - 38, 3, 4, '#ff9ab0');
}
function drawTrain(c: C, d: DrawCtx): void {
  layer(c, 'st-loco', ST.loco.x0 * T - 18, 130, 176, CAR.y1 - 124, paintLoco);
  layer(c, 'st-car', CAR.x0 - 12, CAR.roof - 10, CAR.x1 - CAR.x0 + 24, CAR.y1 - CAR.roof + 18, paintCar);
  layer(c, 'st-car2', ST.car2.x0 * T - 14, CAR.roof - 18, (ST.car2.x1 - ST.car2.x0) * T + 36, CAR.y1 - CAR.roof + 28, paintCar2);
  // 車廂的吊燈
  for (const x of CAR_LAMPS) {
    const sway = Math.sin(d.seconds * 1.2 + x) * 0.8;
    line(c, GOLD.dark, 1, [[x, CAR.wall - 2], [x + sway, CAR.wall + 7]]);
    poly(c, GOLD.base, [[x + sway - 5, CAR.wall + 11], [x + sway + 5, CAR.wall + 11], [x + sway + 2, CAR.wall + 6], [x + sway - 2, CAR.wall + 6]]);
    ell(c, x + sway, CAR.wall + 12, 2.6, 2.2, '#fff4c8');
  }
  // 星塵做的蒸汽
  const sx = ST.loco.x0 * T + 25;
  const sy = CAR.y1 - 106;
  steam(c, sx, sy, d.seconds, 0, 1.7, 0.42, 16);
  for (let i = 0; i < 14; i += 1) {
    const t = (d.seconds * 0.16 + i / 14) % 1;
    star4(c, sx + Math.sin(i * 2.2 + d.seconds * 0.4) * (4 + t * 14) + t * 30, sy - t * 66, (1 - t) * 3.6, `rgba(255,240,180,${(1 - t).toFixed(2)})`);
  }
}
const CAR_LAMPS = [CAR.x0 + 69.6, CAR.x0 + 123, CAR.x0 + 176.6];

// ═══════════════════ 房子 ═══════════════════
function sign(o: C, s: string, x: number, y: number, w: number): void {
  px(o, GOLD.deep, x - w / 2 - 2, y - 8, w + 4, 16);
  beam(o, GOLD, x - w / 2 - 1, y - 7, w + 2, 14);
  px(o, '#1a1f50', x - w / 2 + 1.4, y - 4.8, w - 2.8, 9.8);
  text(o, s, x, y + 0.6, '#ffeeb4', `900 8px ${FONT_TC}`, 'center', w - 8);
}
function warmWindow(o: C, x: number, y: number, w: number, h: number): void {
  px(o, WOOD.deep, x - 2, y - 2, w + 4, h + 4);
  px(o, CREAM.hi, x - 1, y - 1, w + 2, h + 2);
  px(o, '#ffcf80', x, y, w, h);
  px(o, '#ffeeb8', x, y, w, h * 0.4);
  px(o, CREAM.base, x + w / 2 - 0.7, y, 1.4, h);
  px(o, CREAM.base, x, y + h * 0.45, w, 1.2);
}
const HX0 = ST.house.x0 * T;
const HX1 = ST.house.x1 * T;
const HY = ST.house.line * T;
const HC = (HX0 + HX1) / 2;
function paintHouse(o: C): void {
  const w = HX1 - HX0;
  ell(o, HC, HY + 1, w / 2 + 8, 5, 'rgba(12,16,54,0.45)');
  // 牆：米白木板
  px(o, CREAM.dark, HX0 + 4, HY - 46, w - 8, 46);
  for (let y = HY - 46; y < HY - 9; y += 6) { px(o, CREAM.base, HX0 + 4, y, w - 8, 5.2); px(o, CREAM.light, HX0 + 4, y, w - 8, 1); }
  px(o, STONE.deep, HX0 + 2, HY - 10, w - 4, 10);
  for (let x = HX0 + 3; x < HX1 - 6; x += 13) { px(o, STONE.base, x, HY - 9, 12, 7.6); px(o, STONE.light, x, HY - 9, 12, 1.2); }
  for (const x of [HX0 + 3, HX1 - 9, HC - 21, HC + 16]) { px(o, WOOD.dark, x, HY - 46, 5, 46); px(o, WOOD.light, x, HY - 46, 1.6, 46); }
  // 門、窗
  px(o, WOOD.deep, HC - 14, HY - 36, 28, 36);
  px(o, NAVY.base, HC - 12.6, HY - 34.6, 12, 34);
  px(o, NAVY.base, HC + 0.6, HY - 34.6, 12, 34);
  for (const dx of [-10.4, 2.8]) { px(o, '#ffcf80', HC + dx, HY - 31, 7.6, 14); px(o, '#ffeeb8', HC + dx, HY - 31, 7.6, 5); }
  for (const dx of [-2.8, 1.4]) px(o, GOLD.hi, HC + dx, HY - 14, 1.4, 3);
  for (const x of [HX0 + 14, HX0 + 38, HX1 - 58, HX1 - 34]) warmWindow(o, x, HY - 35, 18, 18);
  // 窗台花箱
  for (const x of [HX0 + 12, HX0 + 36, HX1 - 60, HX1 - 36]) {
    px(o, WOOD.base, x, HY - 14, 22, 4);
    for (let i = 0; i < 6; i += 1) ell(o, x + 2.6 + i * 3.4, HY - 15.4 - (i % 2), 2, 1.8, FLOWERS[i % 5]!);
  }
  // 屋頂：深藍瓦片，灑了一層星塵
  const ey = HY - 44;
  const ry = HY - 86;
  poly(o, NAVY.deep, [[HX0 - 11, ey + 3], [HX0 + 24, ry], [HX1 - 24, ry], [HX1 + 11, ey + 3]]);
  const rand = seeded(12);
  for (let j = 0; j < 7; j += 1) {
    const k = j / 7;
    const y = ry + 1 + j * 6;
    const a = HX0 + 24 - k * 34;
    const b = HX1 - 24 + k * 34;
    for (let x = a + (j % 2) * 5; x < b - 4; x += 10) { px(o, rand() < 0.5 ? NAVY.base : '#3c4f9e', x, y, 9, 5.4); px(o, NAVY.light, x, y, 9, 1); }
  }
  for (let i = 0; i < 26; i += 1) star4(o, HX0 + 10 + rand() * (w - 20), ry + 6 + rand() * 32, 1 + rand() * 1.8, 'rgba(255,244,200,0.8)');
  beam(o, GOLD, HX0 + 22, ry - 3, w - 44, 4);
  beam(o, WOOD, HX0 - 12, ey + 1, w + 24, 5);
  // 中間的山牆和鐘
  poly(o, WOOD.deep, [[HC - 33, ey + 5], [HC, ry - 9], [HC + 33, ey + 5]]);
  poly(o, CREAM.base, [[HC - 26, ey + 3], [HC, ry - 1], [HC + 26, ey + 3]]);
  line(o, WOOD.light, 2, [[HC - 33, ey + 4], [HC, ry - 9], [HC + 33, ey + 4]]);
  ell(o, HC, ey - 14, 11.6, 11.6, GOLD.dark);
  ell(o, HC, ey - 14, 10.4, 10.4, GOLD.light);
  ell(o, HC, ey - 14, 8.6, 8.6, '#fffbe8');
  for (let i = 0; i < 12; i += 1) px(o, WOOD.deep, HC + Math.cos((i / 12) * 6.283) * 7 - 0.5, ey - 14 + Math.sin((i / 12) * 6.283) * 7 - 0.5, 1, 1);
  star5(o, HC, ry - 13, 6, GOLD.light);
  sign(o, '星空車站', HC, HY - 41, 58);
  // 煙囪
  px(o, WOOD.dark, HX1 - 44, ry - 14, 11, 22);
  px(o, WOOD.light, HX1 - 44, ry - 14, 3, 22);
  beam(o, STONE, HX1 - 46, ry - 17, 15, 4);
}
function drawHouse(c: C, d: DrawCtx): void {
  layer(c, 'st-house', HX0 - 16, HY - 112, HX1 - HX0 + 32, 122, paintHouse);
  // 台灣時間
  const m = eventNow().getTime() / 60000 + 480;
  const y = HY - 58;
  const hand = (a: number, l: number, w: number) => line(c, NAVY.deep, w, [[HC, y], [HC + Math.cos(a) * l, y + Math.sin(a) * l]]);
  hand((((m / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2, 4, 1.7);
  hand(((m % 60) / 60) * Math.PI * 2 - Math.PI / 2, 6.4, 1.1);
  steam(c, HX1 - 38, HY - 104, d.seconds, 0.4, 0.9, 0.4, 9);
}

const OX = ST.dome.x * T;
const OY = ST.dome.line * T;
function paintDome(o: C): void {
  ell(o, OX, OY + 1, 82, 5, 'rgba(12,16,54,0.45)');
  // 圓牆
  column(o, CREAM, OX - 70, OY - 34, 140, 34);
  for (const y of [OY - 23, OY - 12]) px(o, 'rgba(90,80,150,0.35)', OX - 70, y, 140, 1);
  for (let j = 0; j < 3; j += 1) for (let x = OX - 66 + (j % 2) * 10; x < OX + 68; x += 20) px(o, 'rgba(90,80,150,0.3)', x, OY - 34 + j * 11, 1, 11);
  px(o, STONE.dark, OX - 73, OY - 5, 146, 6);
  px(o, STONE.light, OX - 73, OY - 5, 146, 1.4);
  // 門、圓窗
  px(o, GOLD.dark, OX - 13, OY - 29, 26, 29);
  px(o, '#ffcf80', OX - 11, OY - 27, 22, 27);
  px(o, '#ffeeb8', OX - 11, OY - 27, 22, 9);
  px(o, WOOD.base, OX - 11, OY - 27, 6, 27);
  px(o, WOOD.light, OX - 11, OY - 27, 1.4, 27);
  for (const dx of [-48, -29, 29, 48]) { ell(o, OX + dx, OY - 17, 8, 8, GOLD.dark); ell(o, OX + dx, OY - 17, 6.8, 6.8, GOLD.light); ell(o, OX + dx, OY - 17, 5.4, 5.4, '#ffdf98'); px(o, GOLD.dark, OX + dx - 0.6, OY - 23, 1.2, 12); }
  // 圓頂
  const dy = OY - 38;
  o.save();
  o.beginPath();
  o.ellipse(OX, dy, 74, 64, 0, Math.PI, 0);
  o.closePath();
  o.clip();
  px(o, '#5d5aa8', OX - 80, dy - 70, 160, 72);
  ell(o, OX - 14, dy + 2, 66, 64, '#807cc8');
  ell(o, OX - 26, dy + 2, 48, 58, '#a6a2e2');
  ell(o, OX - 36, dy - 8, 24, 40, '#cfcbf6');
  for (const k of [-0.8, -0.52, 0.52, 0.8]) curve(o, 'rgba(50,44,110,0.55)', 1.2, OX + k * 14, dy - 64, OX + k * 72, dy - 46, OX + k * 76, dy);
  for (const y of [dy - 20, dy - 40]) px(o, 'rgba(50,44,110,0.35)', OX - 76, y, 152, 1);
  // 打開的縫：裡面是深藍，望遠鏡從這裡伸出來
  poly(o, GOLD.dark, [[OX - 4, dy - 66], [OX + 26, dy - 66], [OX + 30, dy], [OX - 8, dy]]);
  poly(o, '#161b4c', [[OX - 1, dy - 66], [OX + 23, dy - 66], [OX + 26, dy], [OX - 4, dy]]);
  o.restore();
  for (let i = 0; i < 9; i += 1) star4(o, OX + 2 + ((i * 7) % 20), dy - 8 - i * 6, 1.4, '#ffeeb8');
  beam(o, GOLD, OX - 78, dy - 3, 156, 7);
  // 望遠鏡
  o.save();
  o.translate(OX + 11, dy - 28);
  o.rotate(-1.02);
  px(o, GOLD.deep, -24, -9, 74, 18);
  column2(o, -23, -8, 38, 16);
  column2(o, 13, -10, 36, 20);
  for (const x of [-24, 12, 46]) { px(o, GOLD.deep, x, -11, 5, 22); px(o, GOLD.hi, x + 1, -11, 1.4, 22); }
  ell(o, 51, 0, 3, 10, '#a8d8ff');
  ell(o, 51, -3, 1.4, 4, '#ffffff');
  o.restore();
}
function column2(o: C, x: number, y: number, w: number, h: number): void {
  px(o, NAVY.base, x, y, w, h);
  px(o, NAVY.light, x, y + h * 0.12, w, h * 0.26);
  px(o, NAVY.hi, x, y + h * 0.18, w, 1.4);
  px(o, NAVY.dark, x, y + h * 0.68, w, h * 0.32);
}

// ═══════════════════ 小攤子 ═══════════════════
type StallKey = keyof typeof ST.stalls;
const STALL: Record<StallKey, { name: string; p: Pal; look: ReturnType<typeof lookColors> }> = {
  candy: { name: '流星糖', p: ROSE, look: lookColors(4, 2, { body: 1 }) },
  milk: { name: '月光牛奶', p: STONE, look: lookColors(0, 1, { body: 0 }) },
  donut: { name: '甜甜圈', p: LEAF, look: lookColors(2, 3, { body: 1 }) },
};
function drawStall(c: C, k: StallKey, d: DrawCtx): void {
  const s = d.seconds;
  const cx = ST.stalls[k] * T;
  const by = ST.stallLine * T;
  const { name, p, look } = STALL[k];
  layer(c, `st-stall-${k}`, cx - 42, by - 96, 84, 102, (o) => {
    ell(o, cx, by + 1, 36, 4.4, 'rgba(12,16,54,0.45)');
    px(o, WOOD.deep, cx - 28, by - 44, 56, 44);
    px(o, '#6e4a62', cx - 26, by - 42, 52, 30);
    beam(o, WOOD, cx - 26, by - 32, 52, 2.4);
    for (let i = 0; i < 9; i += 1) ell(o, cx - 22 + i * 5.6, by - 34.6, 2.2, 2.4, FLOWERS[i % 5]!);
    for (const x of [cx - 31, cx + 27]) column(o, GOLD, x, by - 47, 4, 47);
    // 屋頂
    if (k === 'candy') {
      // 一顆大星星坐在雨棚上
      for (let i = 0; i < 7; i += 1) { const q = i % 2 ? CREAM : p; poly(o, q.base, [[cx - 28 + i * 8, by - 58], [cx - 20 + i * 8, by - 58], [cx - 25 + i * 10, by - 44], [cx - 35 + i * 10, by - 44]]); ell(o, cx - 30 + i * 10, by - 43.4, 5, 3, q.base); px(o, q.hi, cx - 27 + i * 8, by - 57, 6, 1.2); }
      star5(o, cx, by - 72, 20, GOLD.dark);
      star5(o, cx, by - 73, 18.6, GOLD.base);
      star5(o, cx - 1, by - 74.4, 14, GOLD.light);
      star5(o, cx - 2.4, by - 76, 7, GOLD.hi);
      for (const dx of [-5, 3.4]) px(o, WOOD.deep, cx + dx, by - 75, 1.8, 3);
      curve(o, WOOD.deep, 1.1, cx - 3, by - 69.6, cx, by - 67, cx + 3, by - 69.6);
    } else if (k === 'milk') {
      // 彎彎的月亮屋頂
      o.save();
      const m = cached('st-moonroof', 80, 60, (q) => {
        ell(q, 40, 12, 38, 42, STONE.dark);
        ell(q, 40, 10.6, 37, 42, '#f3dca0');
        ell(q, 38, 9, 34, 40.6, '#fff2c8');
        for (const [x, y, r] of [[14, 32, 3.4], [58, 38, 4], [40, 45, 2.6], [66, 24, 2.4]] as const) ell(q, x, y, r, r * 0.8, 'rgba(210,172,110,0.6)');
        q.globalCompositeOperation = 'destination-out';
        ell(q, 40, -4, 34, 36, '#000');
      });
      o.translate(cx, by - 38);
      o.drawImage(m, -40, -60, 80, 60);
      o.restore();
      star5(o, cx, by - 74, 6.4, GOLD.light);
      line(o, GOLD.base, 0.9, [[cx, by - 90], [cx, by - 80]]);
      star4(o, cx - 16, by - 80, 3, '#fff6d0');
      star4(o, cx + 17, by - 84, 2.4, '#fff6d0');
    } else {
      // 帶環的行星屋頂
      const y = by - 60;
      const ring = (a: number, b: number) => { for (const [r, w, col] of [[37, 4.6, GOLD.dark], [36.6, 3.4, GOLD.light], [31, 2, ROSE.light]] as const) { o.strokeStyle = col; o.lineWidth = w; o.beginPath(); o.ellipse(cx, y + 3, r, r * 0.26, -0.12, a, b); o.stroke(); } };
      ring(Math.PI, Math.PI * 2);
      o.save();
      o.beginPath();
      o.rect(cx - 40, by - 96, 80, 52);
      o.clip();
      ell(o, cx, y, 26, 24, LEAF.dark);
      ell(o, cx - 2, y - 2, 23.6, 21.6, LEAF.base);
      ell(o, cx - 5, y - 5, 18, 15, LEAF.light);
      ell(o, cx - 9, y - 10, 8, 5, LEAF.hi);
      o.restore();
      ring(0, Math.PI);
    }
    beam(o, GOLD, cx - 33, by - 46, 66, 3.6);
    // 檯面、招牌
    px(o, WOOD.deep, cx - 32, by - 16, 64, 16);
    for (let i = 0; i < 6; i += 1) px(o, i % 2 ? p.base : p.dark, cx - 31 + i * 10.4, by - 14, 10, 13);
    beam(o, GOLD, cx - 34, by - 19, 68, 4);
    px(o, GOLD.deep, cx - 24, by - 13.4, 48, 11.4);
    px(o, '#1a1f50', cx - 23, by - 12.4, 46, 9.4);
    text(o, name, cx, by - 7.3, '#ffeeb4', `900 7.5px ${FONT_TC}`, 'center', 42);
  });
  c.save();
  c.beginPath();
  c.rect(cx - 26, by - 42, 52, 23);
  c.clip();
  c.drawImage(getAvatarFrame(look, 'down', 'idle'), cx - 8, by - 37);
  c.restore();
  if (k === 'candy') {
    for (const dx of [-21, 20]) {
      ell(c, cx + dx, by - 25, 7, 6.6, 'rgba(200,226,255,0.45)');
      for (let i = 0; i < 5; i += 1) star5(c, cx + dx - 3.6 + (i % 3) * 3.6, by - 22.6 - Math.floor(i / 3) * 4, 2.3, ['#ffd86a', '#ff9ec0', '#8fe0ff'][i % 3]!, s * 0.4 + i);
      px(c, WOOD.light, cx + dx - 4, by - 33, 8, 2.4);
    }
  } else if (k === 'milk') {
    for (const dx of [-25, -17, 14, 22]) {
      px(c, '#dfe8ff', cx + dx - 2.6, by - 27, 5.4, 8);
      px(c, '#ffffff', cx + dx - 2.6, by - 25, 5.4, 6);
      px(c, '#dfe8ff', cx + dx - 1.4, by - 30, 3, 3.4);
      px(c, GOLD.light, cx + dx - 1.8, by - 31, 3.8, 1.4);
      px(c, '#9ab0f0', cx + dx - 2.6, by - 23, 5.4, 1.4);
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      const x = cx + (i < 3 ? -25 + i * 7 : 12 + (i - 3) * 7);
      ell(c, x, by - 21.6, 3.4, 2.6, '#c98a56');
      ell(c, x, by - 22.4, 3.2, 2.1, ['#ff9ec0', '#a8c8ff', '#fff0b8'][i % 3]!);
      ell(c, x, by - 22.2, 1, 0.7, '#7a4a52');
      line(c, GOLD.light, 0.8, [[x - 4.6, by - 21], [x + 4.6, by - 23.4]]);
    }
  }
}

// ═══════════════════ 花園裡的東西 ═══════════════════
const LAMPS: [number, number][] = [[3.4, 20.6], [12, 20.6], [20.6, 20.6], [39.4, 20.6], [47.2, 20.6], [53, 20.6], [20.8, 30.4], [35.2, 30.4], [13.4, 36.4], [42.8, 36.4], [4.6, 30.2]];
function drawLamp(c: C, x: number, y: number): void {
  const cx = x * T;
  const by = y * T;
  layer(c, `st-lamp-${x}-${y}`, cx - 9, by - 52, 22, 56, (o) => {
    ell(o, cx, by, 5.4, 1.8, 'rgba(12,16,54,0.5)');
    column(o, NAVY, cx - 1.5, by - 40, 3, 40);
    beam(o, GOLD, cx - 3.4, by - 4, 6.8, 4);
    // 掛著一彎小月亮
    curve(o, NAVY.light, 2, cx, by - 39, cx + 1, by - 50, cx + 8, by - 47);
    ell(o, cx + 7.4, by - 38, 4.6, 5.4, GOLD.dark);
    ell(o, cx + 7.4, by - 38, 3.7, 4.5, '#fff0b4');
    star4(o, cx + 7.4, by - 38, 3.6, '#ffffff');
    px(o, GOLD.light, cx + 5, by - 44.4, 5, 1.8);
  });
}
const PX = ST.pond.x * T;
const PY = ST.pond.y * T;
const PRX = ST.pond.rx * T;
const PRY = ST.pond.ry * T;
function drawPond(c: C, d: DrawCtx): void {
  const s = d.seconds;
  layer(c, 'st-pond', PX - PRX - 10, PY - PRY - 10, PRX * 2 + 20, PRY * 2 + 20, (o) => {
    const rand = seeded(303);
    for (let i = 0; i < 46; i += 1) {
      const a = (i / 46) * Math.PI * 2;
      const x = PX + Math.cos(a) * (PRX + 3);
      const y = PY + Math.sin(a) * (PRY + 3);
      ell(o, x, y + 1.4, 7, 4, STONE.deep);
      ell(o, x, y, 6.6, 3.6, rand() < 0.5 ? STONE.base : '#a79ed4');
      ell(o, x - 1.4, y - 1.2, 3.4, 1.4, STONE.hi);
    }
    ell(o, PX, PY, PRX - 1, PRY - 1, '#141a50');
    ell(o, PX, PY + 3, PRX - 6, PRY - 6, '#232a74');
    ell(o, PX, PY + 7, PRX - 22, PRY - 14, '#3c3a92');
    ell(o, PX + 6, PY + 10, PRX - 44, PRY - 24, '#6a4ea4');
    for (let i = 0; i < 110; i += 1) {
      const a = rand() * 6.283;
      const q = Math.sqrt(rand()) * 0.93;
      o.globalAlpha = 0.4 + rand() * 0.6;
      px(o, rand() < 0.7 ? '#ffffff' : '#ffe0b0', PX + Math.cos(a) * q * (PRX - 4), PY + Math.sin(a) * q * (PRY - 4), rand() < 0.85 ? 1 : 1.8, 1);
    }
  });
  c.save();
  c.beginPath();
  c.ellipse(PX, PY, PRX - 2, PRY - 2, 0, 0, Math.PI * 2);
  c.clip();
  // 月亮的倒影：一條條晃
  for (let i = -6; i <= 6; i += 1) {
    const w = Math.sqrt(Math.max(0, 49 - i * i)) * 1.9;
    const cut = i < 2 ? (2 - i) * 0.9 : 0;
    px(c, '#ffefbe', PX - 4 - w / 2 + Math.sin(s * 1.3 + i * 0.8) * 1.4, PY + i * 1.7, w - cut * 1.4, 1.4);
  }
  for (let i = 0; i < 3; i += 1) {
    const t = (s * 0.16 + i / 3) % 1;
    c.strokeStyle = `rgba(200,214,255,${(0.42 * (1 - t)).toFixed(2)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(PX + [30, -8, 52][i]!, PY + [6, -14, -8][i]!, 4 + t * 26, 1.6 + t * 9, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // 漂在水上的小星燈
  for (let i = 0; i < 5; i += 1) {
    const x = PX + Math.cos(i * 1.3 + s * 0.06) * (PRX * 0.62);
    const y = PY + Math.sin(i * 1.3 + s * 0.06) * (PRY * 0.56) + Math.sin(s + i) * 0.8;
    ell(c, x, y + 5, 7, 2, 'rgba(255,226,150,0.35)');
    ell(c, x, y + 2, 6, 2.2, ROSE.base);
    ell(c, x, y + 1, 5, 1.6, ROSE.hi);
    star5(c, x, y - 2.4, 4.4, '#ffe9a0', Math.sin(s * 0.8 + i) * 0.2);
  }
  c.restore();
}
// 渾天儀：幾個環慢慢轉
const SPHERE = { x: 45.4, y: 35.4 };
function drawSphere(c: C, d: DrawCtx): void {
  const x = SPHERE.x * T;
  const y = SPHERE.y * T;
  const cy = y - 34;
  layer(c, 'st-sphere', x - 26, y - 18, 52, 24, (o) => {
    ell(o, x, y + 1, 21, 4, 'rgba(12,16,54,0.5)');
    column(o, STONE, x - 16, y - 7, 32, 8);
    column(o, STONE, x - 10, y - 13, 20, 7);
    px(o, STONE.hi, x - 16, y - 7, 32, 1.2);
    px(o, STONE.hi, x - 10, y - 13, 20, 1.2);
  });
  column(c, GOLD, x - 2, y - 17, 4, 6);
  const ring = (r: number, k: number, rot: number, w: number) => {
    for (const [col, lw, o] of [[GOLD.deep, w + 1.4, 0.6], [GOLD.base, w, 0], [GOLD.hi, w * 0.35, -0.5]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(x + o, cy + o, r, Math.max(0.5, r * Math.abs(k)), rot, 0, Math.PI * 2);
      c.stroke();
    }
  };
  ring(20, Math.sin(d.seconds * 0.35), 0.4, 2);
  ring(16, Math.cos(d.seconds * 0.5), -0.7, 1.8);
  star5(c, x, cy, 7, GOLD.light, d.seconds * 0.3);
  star5(c, x - 0.6, cy - 0.8, 4, '#fffbe0', d.seconds * 0.3);
  ring(20, 0.22, -0.35, 2.2);
  const a = d.seconds * 0.8;
  ell(c, x + Math.cos(a) * 20, cy + Math.sin(a) * 5, 2.6, 2.6, '#a8d8ff');
}
// 許願樹：葉子是淡藍紫色，掛著一顆顆星星
const TREE = { x: 7.9, y: 35.6 };
function drawTree(c: C, d: DrawCtx): void {
  const x = TREE.x * T;
  const y = TREE.y * T;
  layer(c, 'st-tree', x - 58, y - 108, 116, 116, (o) => {
    const rand = seeded(717);
    ell(o, x, y, 34, 6, 'rgba(12,16,54,0.45)');
    for (const [dx, w] of [[-15, 5], [14, 5], [-5, 6], [6, 6]] as const) curve(o, WOOD.dark, w, x, y - 14, x + dx * 0.4, y - 3, x + dx, y + 1);
    curve(o, WOOD.dark, 15, x, y, x - 4, y - 26, x + 1, y - 48);
    curve(o, WOOD.base, 10, x - 1.4, y - 2, x - 5, y - 26, x, y - 48);
    curve(o, WOOD.light, 3, x - 4, y - 2, x - 8, y - 26, x - 3, y - 46);
    for (const [ex, ey] of [[-30, -56], [28, -60], [-8, -78], [14, -82]] as const) curve(o, WOOD.dark, 5, x, y - 38, x + ex * 0.4, y - 48, x + ex, y + ey);
    for (const [col, n, spread, r0, lift] of [['#3c3f8c', 26, 1, 15, 0], ['#5a5fb6', 26, 0.92, 13, 4], ['#8088d6', 22, 0.78, 10, 9], ['#aeb8f2', 18, 0.6, 7, 14]] as const) for (let i = 0; i < n; i += 1) {
      const a = rand() * 6.283;
      const q = Math.sqrt(rand()) * spread;
      ell(o, x + Math.cos(a) * q * 42 - lift * 0.4, y - 68 + Math.sin(a) * q * 25 - lift, r0 * (0.7 + rand() * 0.5), r0 * (0.5 + rand() * 0.35), col);
    }
    for (let i = 0; i < 70; i += 1) px(o, rand() < 0.5 ? '#d8e0ff' : '#ffd8f0', x - 46 + rand() * 88, y - 98 + rand() * 48, 2, 1.4);
  });
  for (let i = 0; i < 11; i += 1) {
    const hx = x - 42 + i * 8.4;
    const hy = y - 58 + Math.sin(i * 2.1) * 9;
    const l = 9 + (i % 3) * 6;
    const sw = Math.sin(d.seconds * 1.1 + i) * 1.6;
    line(c, 'rgba(226,232,255,0.7)', 0.6, [[hx, hy], [hx + sw, hy + l]]);
    star5(c, hx + sw, hy + l + 3, 3.6, ['#ffe48a', '#ffc0dc', '#b8e4ff'][i % 3]!, sw * 0.1);
  }
}
// 星座牌：木頭告示板
const BOARD = { x: 14.1, y: 33 };
function drawBoard(c: C): void {
  const x = BOARD.x * T;
  const y = BOARD.y * T;
  layer(c, 'st-board', x - 28, y - 52, 56, 56, (o) => {
    ell(o, x, y, 22, 3, 'rgba(12,16,54,0.45)');
    for (const dx of [-19, 15]) column(o, WOOD, x + dx, y - 34, 4, 34);
    px(o, WOOD.deep, x - 25, y - 42, 50, 28);
    px(o, '#1a1f50', x - 23, y - 40, 46, 24);
    beam(o, WOOD, x - 28, y - 47, 56, 6);
    const pts: [number, number][] = [[-16, -26], [-12, -34], [-7, -29], [-1, -29], [4, -34], [7, -25], [1, -20], [-10, -20]];
    line(o, 'rgba(190,214,255,0.8)', 0.9, [...pts, pts[0]!].map(([a, b]) => [x + a, y + b]));
    for (const [a, b] of pts) star4(o, x + a, y + b, 2, '#fff4c4');
    for (let i = 0; i < 4; i += 1) px(o, 'rgba(255,240,200,0.8)', x + 11, y - 35 + i * 4.4, i % 2 ? 7 : 9, 1.3);
  });
}
// 月台上的站名牌、行李
function drawStopSign(c: C): void {
  const x = 17 * T;
  const y = 18.7 * T;
  layer(c, 'st-stop', x - 34, y - 40, 68, 44, (o) => {
    ell(o, x, y, 24, 2.6, 'rgba(12,16,54,0.35)');
    for (const dx of [-24, 21]) column(o, NAVY, x + dx, y - 34, 3, 34);
    px(o, NAVY.deep, x - 32, y - 34, 64, 23);
    px(o, '#f6f0ff', x - 30.6, y - 32.6, 61.2, 20.2);
    px(o, '#e8c468', x - 30.6, y - 19, 61.2, 4);
    star5(o, x, y - 17, 4, '#ffffff');
    text(o, '星空', x, y - 26.4, '#2a2f6c', `900 9.5px ${FONT_TC}`);
    text(o, '地上', x - 21, y - 26, '#6a68a8', `700 5.5px ${FONT_TC}`);
    text(o, '銀河', x + 21, y - 26, '#6a68a8', `700 5.5px ${FONT_TC}`);
  });
}
// 花田的光、螢火一樣飄起來的星塵
function drawFlowerGlow(c: C, d: DrawCtx): void {
  c.save();
  c.globalCompositeOperation = 'lighter';
  FIELDS.slice(1).forEach(([x, y, , rx, ry], i) => {
    const k = 0.75 + Math.sin(d.seconds * 0.7 + i * 1.7) * 0.25;
    c.save();
    c.translate(x * T, y * T - 4);
    c.scale(1, (ry + 0.7) / (rx + 0.7));
    shine(c, 0, 0, (rx + 0.9) * T, ['150,190,255', '255,170,220', '170,255,230'][i % 3]!, 0.4 * k);
    c.restore();
    for (let j = 0; j < 5; j += 1) {
      const t = (d.seconds * 0.12 + j / 5 + i * 0.13) % 1;
      const px0 = x * T + Math.sin(i * 3 + j * 2.4 + d.seconds * 0.3) * rx * T * 0.8;
      ell(c, px0, y * T - 4 - t * 34, 1.2, 1.2, `rgba(255,248,206,${(Math.sin(t * Math.PI) * 0.9).toFixed(2)})`);
    }
  });
  c.restore();
}
// 睡在月台上的小星獸：圓滾滾、尾巴是一顆星
function drawPet(c: C, d: DrawCtx): void {
  const x = 35.6 * T;
  const y = 20.4 * T;
  const b = Math.sin(d.seconds * 1.3) * 0.5;
  ell(c, x, y, 11, 2.4, 'rgba(12,16,54,0.4)');
  curve(c, '#d8d0ff', 2.6, x + 8, y - 3, x + 17, y - 4, x + 15, y - 12);
  star5(c, x + 15, y - 14, 4.4, '#ffe48a', Math.sin(d.seconds) * 0.3);
  ell(c, x, y - 5.4, 10.4, 6 + b, '#a79ee6');
  ell(c, x - 0.6, y - 6.4, 9.4, 4.8 + b, '#d8d0ff');
  for (const dx of [-11, -4]) poly(c, '#a79ee6', [[x + dx - 1.6, y - 9], [x + dx + 1, y - 14.6], [x + dx + 3.6, y - 9.4]]);
  ell(c, x - 6.4, y - 6.6, 6, 5, '#ece6ff');
  for (const dx of [-9.4, -5]) curve(c, '#5a508e', 1, x + dx - 1, y - 6.6, x + dx + 0.4, y - 5.4, x + dx + 1.6, y - 6.6);
  ell(c, x - 10, y - 4.6, 1.2, 0.8, '#ffb0c8');
  const t = (d.seconds * 0.3) % 1;
  c.globalAlpha = 1 - t;
  text(c, 'z', x - 12 - t * 5, y - 14 - t * 9, '#fff4c4', `900 ${(5 + t * 3).toFixed(1)}px ${FONT_TC}`);
  c.globalAlpha = 1;
}

// ── 座位 ──
function bench(c: C, x: number, y: number, p: Pal): void {
  const cx = x * T;
  const by = y * T;
  layer(c, `st-bench-${x}`, cx - 28, by - 26, 56, 32, (o) => {
    ell(o, cx, by + 1, 24, 3, 'rgba(12,16,54,0.45)');
    px(o, WOOD.deep, cx - 21, by - 20, 42, 16);
    for (let i = 0; i < 3; i += 1) { px(o, WOOD.base, cx - 20, by - 19 + i * 4.6, 40, 3.8); px(o, WOOD.hi, cx - 20, by - 19 + i * 4.6, 40, 0.9); }
    px(o, p.dark, cx - 20, by - 7, 40, 6);
    px(o, p.base, cx - 20, by - 7, 40, 4.4);
    px(o, p.light, cx - 20, by - 7, 40, 1.2);
    for (const dx of [-22, 19]) { column(o, GOLD, cx + dx, by - 14, 3, 16); star4(o, cx + dx + 1.5, by - 16, 3.6, GOLD.hi); }
  });
}
function trainSeat(c: C, x: number, y: number, facing: string): void {
  const cx = x * T;
  const by = y * T;
  const s = facing === 'right' ? -1 : 1;
  ell(c, cx, by + 1, 10, 2.2, 'rgba(12,10,44,0.45)');
  px(c, WOOD.deep, cx - 8, by - 5, 16, 6);
  px(c, ROSE.dark, cx - 8, by - 8, 16, 5);
  px(c, ROSE.base, cx - 8, by - 8, 16, 3);
  px(c, ROSE.light, cx - 8, by - 8, 16, 1);
  const bx = cx + s * 8 - 2.6;
  px(c, WOOD.deep, bx - 0.8, by - 25, 6.8, 25);
  px(c, ROSE.dark, bx, by - 23, 5.2, 18);
  px(c, ROSE.light, bx + (s < 0 ? 3 : 0), by - 23, 2.2, 18);
  px(c, GOLD.light, bx - 0.8, by - 26, 6.8, 2.2);
}
function carTable(c: C, x: number, y: number, k: number): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by + 1, 7, 2, 'rgba(12,10,44,0.45)');
  column(c, GOLD, cx - 1.6, by - 11, 3.2, 11);
  px(c, WOOD.deep, cx - 9, by - 13, 18, 4);
  px(c, CREAM.hi, cx - 9.6, by - 15, 19.2, 3.4);
  px(c, CREAM.base, cx - 9.6, by - 12.4, 19.2, 1);
  // 小檯燈、書或茶
  px(c, GOLD.base, cx - 0.6, by - 20, 1.2, 5);
  poly(c, '#ffe6a0', [[cx - 4, by - 19], [cx + 4, by - 19], [cx + 2.4, by - 24], [cx - 2.4, by - 24]]);
  if (k) { px(c, '#5f7fd0', cx + 3.4, by - 16.6, 5, 1.8); px(c, '#fffaf0', cx + 3.4, by - 17.4, 5, 0.9); } else { px(c, '#ffffff', cx + 4.4, by - 18, 3, 3); px(c, '#c98a66', cx + 4.4, by - 18, 3, 0.9); }
}
function drawSeat(c: C, i: number): void {
  const s = STARTRAIN_SEATS[i];
  if (!s) return;
  if (i < 4) { if (i % 2 === 0) bench(c, PLATFORM_BENCHES[i / 2]!, PLATFORM_Y, NAVY); }
  else if (i < 8) trainSeat(c, s.x, s.y, s.facing);
  else if (i % 2 === 0) bench(c, TERRACE_BENCHES[(i - 8) / 2]!, TERRACE_Y, ROSE);
}
// 露台中間的小望遠鏡、露台南邊的欄杆
const SCOPE = { x: 46.7, y: 29.6 };
function drawScope(c: C): void {
  const x = SCOPE.x * T;
  const y = SCOPE.y * T;
  ell(c, x, y, 10, 2.4, 'rgba(12,16,54,0.4)');
  for (const dx of [-8, 0, 8]) line(c, dx ? WOOD.light : WOOD.base, 1.8, [[x, y - 17], [x + dx, y + (dx ? 0 : 1.4)]]);
  c.save();
  c.translate(x, y - 20);
  c.rotate(-0.55);
  column2(c, -10, -3, 24, 6);
  px(c, GOLD.light, 12, -4, 3.4, 8);
  px(c, GOLD.base, -13, -2, 4, 4);
  c.restore();
}

// 最後疊的光（永遠是晚上，所以自己加亮）
const WARM = '255,196,110';
const GLOWS: [number, number, number, string, number][] = [
  ...CAR_LAMPS.map((x): [number, number, number, string, number] => [x, CAR.wall + 14, 62, WARM, 0.34]),
  ...CAR_TABLES.map((x): [number, number, number, string, number] => [x * T, CAR_Y * T - 20, 24, WARM, 0.42]),
  [(ST.car2.x0 + 2.6) * T, CAR.wall + 22, 46, WARM, 0.3],
  [(ST.car2.x1 - 2.6) * T, CAR.wall + 22, 46, WARM, 0.3],
  [ST.car2.door * T, CAR.y1 - 20, 58, WARM, 0.42],
  [ST.loco.x0 * T + 122, CAR.y1 - 70, 38, WARM, 0.34],
  [ST.loco.x0 * T - 6, CAR.y1 - 77, 44, '255,240,180', 0.6],
  [HC, HY - 24, 72, WARM, 0.34],
  [HX0 + 32, HY - 26, 46, WARM, 0.3],
  [HX1 - 32, HY - 26, 46, WARM, 0.3],
  [HC, HY + 10, 50, WARM, 0.22],
  [OX, OY - 14, 46, WARM, 0.36],
  [OX, OY + 12, 60, WARM, 0.18],
  ...[-48, -29, 29, 48].map((dx): [number, number, number, string, number] => [OX + dx, OY - 17, 20, WARM, 0.32]),
  ...LAMPS.flatMap(([x, y]): [number, number, number, string, number][] => [[x * T + 7.4, y * T - 38, 32, '255,226,150', 0.5], [x * T + 4, y * T, 30, '255,214,140', 0.16]]),
  ...(Object.values(ST.stalls) as number[]).map((x): [number, number, number, string, number] => [x * T, ST.stallLine * T - 30, 50, WARM, 0.36]),
  [ST.stalls.candy * T, ST.stallLine * T - 74, 36, '255,224,130', 0.4],
  [ST.stalls.milk * T, ST.stallLine * T - 52, 42, '255,240,200', 0.32],
  [PX, PY, 90, '150,150,255', 0.16],
  [SPHERE.x * T, SPHERE.y * T - 34, 38, '255,226,150', 0.36],
  [TREE.x * T, TREE.y * T - 54, 66, '190,190,255', 0.26],
  ...CRYSTALS.map(([x, y, z]): [number, number, number, string, number] => [x, y + z, z * 3.4, '170,200,255', 0.4]),
];
function drawGlows(c: C, d: DrawCtx): void {
  // 一次畫好、每一幀疊上去，偶爾微微閃
  const glows = cached('st-glows', W, H, (o) => {
    o.globalCompositeOperation = 'lighter';
    for (const [x, y, r, rgb, a] of GLOWS) shine(o, x, y, r, rgb, a);
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 0.94 + Math.sin(d.seconds * 1.6) * 0.06;
  c.drawImage(glows, 0, 0, W, H);
  c.restore();
}

const props: CityProp[] = [
  { y: -10, draw: drawHeavens },
  { y: -8, draw: drawTrain },
  { y: -6, draw: drawFlowerGlow },
  { y: -5, draw: drawPond },
  ...CAR_TABLES.map((x, k): CityProp => ({ y: CAR_Y + 0.02, draw: (c) => carTable(c, x, CAR_Y, k) })),
  { y: ST.car.y1 - 0.25, draw: drawCarFront },
  { y: 18.7, draw: drawStopSign },
  { y: 20.4, draw: drawPet },
  { y: ST.house.line, draw: drawHouse },
  { y: ST.dome.line, draw: (c) => layer(c, 'st-dome', OX - 84, OY - 110, 168, 118, paintDome) },
  ...(Object.keys(ST.stalls) as StallKey[]).map((k): CityProp => ({ y: ST.stallLine, draw: (c, d) => drawStall(c, k, d) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c) => drawLamp(c, x, y) })),
  { y: SCOPE.y, draw: drawScope },
  { y: BOARD.y, draw: drawBoard },
  { y: TREE.y, draw: drawTree },
  { y: SPHERE.y, draw: drawSphere },
  { y: ST.H, draw: drawGlows },
  { y: ST.H + 2, draw: drawOutside },
];

// 地圖外圍：螢幕比地圖大時接著畫星空
function drawOutside(c: C): void {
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
  px(c, '#0d1240', left - 1, top - 1, right - left + 2, 1 - top);
  px(c, '#101440', left - 1, H, right - left + 2, bottom - H + 1);
  const side = (key: string, dx: number) => cached(key, OUT_M, H, (o) => { o.translate(dx, 0); paintSky(o); });
  if (left < 0) c.drawImage(side('st-out-w', OUT_M), -OUT_M, 0, OUT_M, H);
  if (right > W) c.drawImage(side('st-out-e', -W), W, 0, OUT_M, H);
  c.restore();
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  ...PLATFORM_BENCHES.map((x) => r(x - 1.4, PLATFORM_Y - 0.6, x + 1.4, PLATFORM_Y + 0.1)),
  ...TERRACE_BENCHES.map((x) => r(x - 1.4, TERRACE_Y - 0.6, x + 1.4, TERRACE_Y + 0.1)),
  ...CAR_TABLES.map((x) => r(x - 0.6, CAR_Y - 0.3, x + 0.6, CAR_Y + 0.15)),
  r(ST.house.x0, ST.house.line - 2.2, ST.house.x1, ST.house.line + 0.1),
  r(ST.dome.x - 4.6, ST.dome.line - 2, ST.dome.x + 4.6, ST.dome.line + 0.1),
  ...(Object.values(ST.stalls) as number[]).map((x) => r(x - 2.1, ST.stallLine - 1.4, x + 2.1, ST.stallLine + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.2, y - 0.25, x + 0.2, y + 0.05)),
  r(15.4, 18.4, 18.6, 18.75),
  r(34.9, 20.1, 36.3, 20.5),
  r(SCOPE.x - 0.5, SCOPE.y - 0.3, SCOPE.x + 0.5, SCOPE.y + 0.05),
  r(BOARD.x - 1.4, BOARD.y - 0.35, BOARD.x + 1.4, BOARD.y + 0.05),
  r(TREE.x - 0.7, TREE.y - 0.6, TREE.x + 0.7, TREE.y + 0.1),
  r(SPHERE.x - 1.1, SPHERE.y - 0.6, SPHERE.x + 1.1, SPHERE.y + 0.1),
];
const blocked = (x: number, y: number): boolean => !walkable(x, y);

export const STARTRAIN: CityDef = {
  id: 'startrain',
  W: ST.W,
  H: ST.H,
  title: { 'zh-TW': '祕境 · 星空鐵道', 'en-US': 'Secret · The Starlight Railway' },
  stop: { 'zh-TW': '星空鐵道', 'en-US': 'The Starlight Railway' },
  emoji: '🌌',
  station: {
    x: ST.car2.door,
    y: ST.platform.y0 + 0.7,
    name: { 'zh-TW': '星空鐵道 · 往台北的車廂', 'en-US': 'The Starlight Railway · Car to Taipei' },
    arrive: { x: ST.car2.door - 2.6, y: ST.platform.y0 + 2.3 },
  },
  background: '#0d1240',
  soundscape: 'beach',
  // 永遠是晚上：不要再套日夜變色
  nightTint: '#ffffff',
  paintGround: paintStartrainGround,
  props,
  solid,
  blocked,
  seats: STARTRAIN_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: STARTRAIN_SHOPS,
  view3d: [
    {
      id: 'startrain',
      emoji: '🌌',
      at: { x: 22.2, y: 19.3 },
      title: { 'zh-TW': '星空鐵道 · 立體實景', 'en-US': 'Starlight Railway in 3D' },
      text: { 'zh-TW': '穿過發光的花園走上月台，坐進車廂窗邊。列車開動，銀河從窗外慢慢流過。', 'en-US': 'Walk through the glowing garden to the platform and take a window seat. The train sets off and the galaxy drifts past.' },
    },
  ],
  infos: [
    {
      at: r(ST.loco.x0 - 0.6, 9, ST.loco.x1, ST.rail),
      title: { 'zh-TW': '銀河 7 號', 'en-US': 'Galaxy No. 7' },
      text: {
        'zh-TW': '這輛車頭不燒煤，燒的是星塵，所以煙囪冒出來的煙會一閃一閃。它不趕時間，也從來沒有誤點過，因為時刻表上只寫了一行字：「等你準備好，就出發。」',
        'en-US': 'This engine burns stardust instead of coal, which is why its smoke twinkles. It never hurries and has never once been late, because the timetable has just one line: “Departs when you are ready.”',
      },
    },
    {
      at: r(ST.car.x0, ST.car.roof, ST.car.x1, ST.car.floor),
      title: { 'zh-TW': '看星星的車廂', 'en-US': 'The Stargazing Car' },
      text: {
        'zh-TW': '四扇大窗外就是銀河。老乘客會帶一本書上車，說是要讀，結果常常看著窗外發呆；車掌從來不提醒他們，只在他們回神的時候，把檯燈調亮一點點。休息夠了再翻下一頁，也是旅程的一部分。',
        'en-US': 'Four wide windows open onto the Milky Way. Regulars bring a book, then end up gazing outside. The conductor never says a word; when they come back to themselves, the lamp is simply a touch brighter. Resting before the next page is part of the journey too.',
      },
    },
    {
      at: r(ST.dome.x - 4.6, 20.6, ST.dome.x + 4.6, ST.dome.line - 0.2),
      title: { 'zh-TW': '觀星台', 'en-US': 'The Observatory' },
      text: {
        'zh-TW': '望遠鏡看得到很遠的星星，也看得到很久以前的光。守台的人說，你現在看到的每一顆，都是好多年前就出發的。所以今天做的事看不出成果也沒關係，它可能只是還在路上。',
        'en-US': 'The telescope reaches faraway stars and very old light. Every star you see tonight, the keeper says, set out many years ago. So if today’s work shows nothing yet, never mind. It may simply still be on its way.',
      },
    },
    {
      at: r(ST.pond.x - 5, ST.pond.y - 2.2, ST.pond.x + 5, ST.pond.y + 2.2),
      title: { 'zh-TW': '星星的水池', 'en-US': 'The Pool of Stars' },
      text: {
        'zh-TW': '水很淺，天空卻很深。車站的人每天晚上放五盞小星燈進去，讓迷路的流星知道哪裡可以降落。水面要等風停了才照得清楚，心也差不多是這樣。',
        'en-US': 'The water is shallow, the sky in it is deep. Each night five little star lamps are set afloat so that lost meteors know where to land. The surface only clears once the wind settles. Minds are much the same.',
      },
    },
    {
      at: r(TREE.x - 2.8, TREE.y - 6.4, TREE.x + 2.8, TREE.y),
      title: { 'zh-TW': '許願樹', 'en-US': 'The Wishing Tree' },
      text: {
        'zh-TW': '樹上的每一顆星星，都是有人完成一件事之後掛上去的。這裡的規矩跟別的許願樹相反：先做到，再許願。所以掛上去的願望，幾乎都實現了。',
        'en-US': 'Every star here was hung by someone who had just finished something. The rule runs backwards from other wishing trees: do it first, then wish. That is why nearly every wish on it has come true.',
      },
    },
    {
      at: r(BOARD.x - 1.8, BOARD.y - 3, BOARD.x + 1.8, BOARD.y),
      title: { 'zh-TW': '這裡的星座', 'en-US': 'Constellations of This Sky' },
      text: {
        'zh-TW': '抬頭看：貓座、茶壺座、書座、鯨魚座，會輪流亮起來。它們是等車的人閒著沒事連出來的，沒有神話，只有生活。站長說，如果你盯著同一片天空夠久，也可以連一個自己的。',
        'en-US': 'Look up: the Cat, the Teapot, the Book and the Whale light up in turn. Waiting passengers drew them to pass the time, so there are no myths here, only everyday life. Watch the same patch of sky long enough, the stationmaster says, and you may draw one of your own.',
      },
    },
  ],
  labels: [
    { x: PLATFORM_BENCHES[0]!, y: PLATFORM_Y + 1.1, text: { 'zh-TW': '🚉 月台長椅', 'en-US': '🚉 Platform Benches' }, color: '#bfdbfe' },
    { x: 30.3, y: ST.car.y1 + 1.4, text: { 'zh-TW': '🌠 看星星的車廂', 'en-US': '🌠 Stargazing Car' }, color: '#fbcfe8' },
    { x: SCOPE.x, y: ST.terrace.y1 + 0.7, text: { 'zh-TW': '🔭 觀星台', 'en-US': '🔭 Observatory' }, color: '#fde68a' },
  ],
  walkers: [
    { x0: 4, y0: 19.9, x1: 33.6, y1: 19.9, count: 3 },
    { x0: 5.6, y0: 28.8, x1: 38.6, y1: 28.8, count: 3 },
    { x0: 23.4, y0: 21, x1: 23.4, y1: 28, count: 1 },
    { x0: 16, y0: 35.4, x1: 21, y1: 35.4, count: 1 },
  ],
  traffic: [],
  lights: [],
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點月台長椅、車廂裡的窗邊座位或觀星台的長椅坐下專注 · 從中間的車門走進車廂 · 小攤買流星糖、月光牛奶、星環甜甜圈 · 點地標聽車站的故事 · 從東邊的車廂搭車回台北',
    'en-US': 'WASD / arrows to move · click a platform bench, a window seat in the car or a bench at the observatory to focus · step into the car through its middle door · shooting-star candy, moonlight milk and planet-ring donuts at the stalls · click landmarks for stories · board the east car for Taipei',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 走進車廂看星星 · 小攤買點心 · 東邊的車廂回台北',
    'en-US': 'Tap a seat to focus · step into the car to stargaze · snack stalls · east car to Taipei',
  },
};
