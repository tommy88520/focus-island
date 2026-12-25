// 祕境 · 巨木之森的美術：霧濛濛的森林深處（一層層的遠方樹幹、斜斜的陽光）、頂天的巨木（樹皮溝紋、青苔、張開的大樹根）、
// 樹洞圖書室、樹枝上的棧道和兩間樹屋、藤蔓吊橋、貼著樹幹的木樓梯、大蘑菇攤子、鼴鼠列車、苔蘚長椅、小溪和瀑布、年輪台、蘑菇圈。
// 白天有落葉、蝴蝶和松鼠；晚上螢火蟲飛、蘑菇發光。最後組成 CityScene 用的 GIANTWOOD。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { GIANTWOOD_SEATS, GIANTWOOD_SHOPS, GW, HUT_BENCH, HUT_TABLE, LIBRARY_TABLES, LIBRARY_Y, MOSS_BENCHES, MOSS_Y, ROOTS, STREAM_HALF, streamX, walkable } from './giantwood';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, text, cached, blit } from './cityArt';
import { getAvatarFrame, lookColors } from './pixelArt';

const W = GW.W * T;
const H = GW.H * T;
const GY = GW.ground * T;
const NIGHT_TINT = '#4d5f94';
type C = CanvasRenderingContext2D;

const BARK = { hi: '#c79a6c', light: '#ab7d54', base: '#8d6345', mid: '#754f3a', dark: '#5a3b30', deep: '#402a27' };
const MOSS = { hi: '#c3dc7e', light: '#9cc465', base: '#77a950', dark: '#528540', deep: '#376539' };
const LEAF = { hi: '#a8d67a', light: '#7dbb62', base: '#569a54', dark: '#3a7a4b', deep: '#285a42' };
const WOOD = { hi: '#e0b27a', base: '#b98453', dark: '#875a39', deep: '#573826' };
const GOLD = { hi: '#ffeaa6', base: '#e9bd55', dark: '#ae8130' };
const WATER = { light: '#8fd8d0', base: '#4fa9ae', dark: '#2f7c8a' };

function ell(c: C, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.3, rx), Math.max(0.3, ry), 0, 0, Math.PI * 2);
  c.fill();
}
function poly(c: C, color: string, pts: readonly (readonly [number, number])[]): void {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function curve(c: C, color: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(cx, cy, x1, y1);
  c.stroke();
  c.lineCap = 'butt';
}
// 一團葉子：底下深、左上亮
function leaves(c: C, x: number, y: number, r: number, rand: () => number, pal: { hi: string; light: string; base: string; dark: string; deep: string } = LEAF): void {
  for (let i = 0; i < 7; i += 1) ell(c, x + (rand() - 0.5) * r * 1.7, y + (rand() - 0.3) * r * 0.9, r * (0.45 + rand() * 0.25), r * (0.36 + rand() * 0.2), pal.deep);
  for (let i = 0; i < 8; i += 1) ell(c, x + (rand() - 0.5) * r * 1.6, y + (rand() - 0.55) * r * 0.9, r * (0.35 + rand() * 0.22), r * (0.28 + rand() * 0.16), i % 2 ? pal.dark : pal.base);
  for (let i = 0; i < 6; i += 1) ell(c, x + (rand() - 0.62) * r * 1.3, y + (rand() - 0.85) * r * 0.8, r * (0.2 + rand() * 0.15), r * (0.15 + rand() * 0.1), pal.light);
  for (let i = 0; i < r * 0.9; i += 1) px(c, rand() < 0.5 ? pal.hi : pal.light, Math.round(x + (rand() - 0.6) * r * 1.6), Math.round(y + (rand() - 0.75) * r), 3, 1.5);
}
function fern(c: C, x: number, y: number, s: number, col: string = LEAF.base, hi: string = LEAF.light): void {
  for (const [dx, dy] of [[-1, -0.45], [-0.75, -0.9], [-0.25, -1.15], [0.3, -1.12], [0.78, -0.85], [1, -0.4]] as const) {
    curve(c, col, 1.6, x, y, x + dx * s * 0.45, y + dy * s * 1.1, x + dx * s, y + dy * s * 0.8);
    curve(c, hi, 0.7, x, y - 0.6, x + dx * s * 0.45, y + dy * s * 1.1 - 0.7, x + dx * s, y + dy * s * 0.8 - 0.5);
  }
}

// ═══════════════════ 森林深處 ═══════════════════
const OUT_M = 260;
function paintBackdrop(c: C): void {
  const rand = seeded(3301);
  const X0 = -OUT_M;
  const XW = W + OUT_M * 2;
  const g = c.createLinearGradient(0, 0, 0, GY + 20);
  g.addColorStop(0, '#b9dcb0');
  g.addColorStop(0.35, '#d8ecc4');
  g.addColorStop(0.7, '#a9d1b0');
  g.addColorStop(1, '#6fa88c');
  c.fillStyle = g;
  c.fillRect(X0, 0, XW, GY + 20);
  // 三層遠方的樹：越遠越淡、越細
  for (const [col, edge, n, wMin, wMax, foot] of [['#a5cdb0', '#b4d8bb', 34, 9, 18, 0.86], ['#83b59b', '#95c4a8', 24, 14, 28, 0.93], ['#5f9682', '#74a88f', 15, 22, 42, 1]] as const) {
    for (let i = 0; i < n; i += 1) {
      const x = X0 + ((i + rand() * 0.8) / n) * XW;
      const w = wMin + rand() * (wMax - wMin);
      const by = GY * foot + 8;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - w * 0.42, 0);
      c.quadraticCurveTo(x - w * 0.44, by * 0.8, x - w * 0.95, by);
      c.lineTo(x + w * 0.95, by);
      c.quadraticCurveTo(x + w * 0.44, by * 0.8, x + w * 0.42, 0);
      c.fill();
      px(c, edge, x - w * 0.36, 0, w * 0.18, by * 0.84);
      for (let k = 0; k < 2; k += 1) {
        const y = 40 + rand() * by * 0.5;
        const d = rand() < 0.5 ? -1 : 1;
        curve(c, col, w * 0.2, x, y + 10, x + d * w, y, x + d * w * 1.7, y - 12);
        ell(c, x + d * w * 1.7, y - 14, w * 0.8, w * 0.42, col);
        ell(c, x + d * w * 1.6, y - 17, w * 0.45, w * 0.22, edge);
      }
    }
    // 每層樹腳一帶的霧和灌木
    for (let x = X0; x < X0 + XW; x += 13) ell(c, x + rand() * 8, GY * foot + 6, 12 + rand() * 10, 7 + rand() * 8, col);
    const mist = c.createLinearGradient(0, GY * foot - 110, 0, GY * foot + 10);
    mist.addColorStop(0, 'rgba(226,244,214,0)');
    mist.addColorStop(1, 'rgba(226,244,214,0.38)');
    c.fillStyle = mist;
    c.fillRect(X0, GY * foot - 110, XW, 122);
  }
  // 斜斜的陽光
  for (let i = 0; i < 9; i += 1) {
    const x = X0 + ((i + rand() * 0.6) / 9) * XW;
    const w = 16 + rand() * 30;
    const s = c.createLinearGradient(0, 0, 0, GY);
    s.addColorStop(0, 'rgba(255,252,214,0.42)');
    s.addColorStop(1, 'rgba(255,252,214,0)');
    c.fillStyle = s;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + w, 0);
    c.lineTo(x + w * 1.7 - 120, GY);
    c.lineTo(x - 120, GY);
    c.fill();
  }
}
function paintGrass(c: C, x0: number, x1: number, seed: number): void {
  const rand = seeded(seed);
  const g = c.createLinearGradient(0, GY, 0, H);
  g.addColorStop(0, '#6da25c');
  g.addColorStop(0.5, '#7fb163');
  g.addColorStop(1, '#5e9654');
  c.fillStyle = g;
  c.fillRect(x0, GY - 2, x1 - x0, H - GY + 2);
  const area = ((x1 - x0) * (H - GY)) / 256;
  for (let i = 0; i < area * 0.5; i += 1) ell(c, x0 + rand() * (x1 - x0), GY + 6 + rand() * (H - GY - 8), 12 + rand() * 28, 4 + rand() * 8, rand() < 0.5 ? 'rgba(168,204,112,0.24)' : 'rgba(54,108,66,0.18)');
  for (let i = 0; i < area * 7; i += 1) {
    const x = Math.floor(x0 + rand() * (x1 - x0 - 3));
    const y = Math.floor(GY + rand() * (H - GY - 3));
    const r = rand();
    px(c, r < 0.4 ? 'rgba(54,110,62,0.5)' : r < 0.8 ? 'rgba(176,212,116,0.5)' : 'rgba(120,170,84,0.7)', x, y, 1, 2 + Math.floor(rand() * 2));
    if (r < 0.2) px(c, 'rgba(54,110,62,0.4)', x + 1, y + 1, 1, 2);
  }
  for (let i = 0; i < area * 0.28; i += 1) {
    const x = x0 + rand() * (x1 - x0);
    const y = GY + 14 + rand() * (H - GY - 18);
    ell(c, x, y, 1.3, 1.1, ['#ffffff', '#ffe58a', '#d7b6f0', '#ffc4cf'][i % 4]!);
    px(c, '#f2b03c', x - 0.4, y - 0.4, 0.9, 0.9);
  }
}

// ═══════════════════ 巨木 ═══════════════════
const TX = GW.trunk.x * T;
function half(y: number): number {
  const k = Math.max(0, (y / T - GW.trunk.flare) / (GW.trunk.foot - GW.trunk.flare));
  return GW.trunk.half * T + Math.pow(k, 2.3) * 58 + Math.sin(y * 0.035) * 3;
}
function trunkPath(c: C): void {
  const by = GW.trunk.foot * T + 6;
  c.beginPath();
  c.moveTo(TX - half(0), -2);
  for (let y = 0; y <= by; y += 4) c.lineTo(TX - half(y), y);
  for (let x = -half(by); x <= half(by); x += 6) c.lineTo(TX + x, by + Math.sin(x * 0.11) * 4 + 3);
  for (let y = by; y >= 0; y -= 4) c.lineTo(TX + half(y), y);
  c.closePath();
}
function paintTrunk(c: C): void {
  const rand = seeded(909);
  const by = GW.trunk.foot * T + 10;
  c.save();
  trunkPath(c);
  const g = c.createLinearGradient(TX - 170, 0, TX + 170, 0);
  g.addColorStop(0, BARK.mid);
  g.addColorStop(0.22, BARK.light);
  g.addColorStop(0.5, BARK.base);
  g.addColorStop(0.8, BARK.mid);
  g.addColorStop(1, BARK.deep);
  c.fillStyle = g;
  c.fill();
  c.clip();
  // 樹皮：一片片直的長鱗片，順著樹幹張開
  for (let i = 0; i < 520; i += 1) {
    const u = rand() * 2 - 1;
    const y0 = rand() * by - 20;
    const len = 24 + rand() * 70;
    const wob = (rand() - 0.5) * 7;
    const at = (y: number) => TX + u * half(y);
    const lit = u < -0.1 ? 1 : u < 0.4 ? 0.6 : 0.25;
    const r = rand();
    curve(c, r < 0.5 ? BARK.dark : r < 0.62 ? BARK.deep : BARK.base, 1.5 + rand() * 2.4, at(y0), y0, at(y0 + len / 2) + wob, y0 + len / 2, at(y0 + len), y0 + len);
    c.globalAlpha = lit * 0.75;
    curve(c, rand() < 0.35 ? BARK.hi : BARK.light, 1 + rand(), at(y0) + 2.4, y0 + 3, at(y0 + len / 2) + wob + 2.4, y0 + len / 2, at(y0 + len) + 2, y0 + len - 4);
    c.globalAlpha = 1;
  }
  // 樹節
  for (const [x, y, r] of [[-96, 60, 9], [84, 96, 11], [-116, 292, 8], [118, 300, 9], [30, 36, 7]] as const) {
    ell(c, TX + x, y, r + 3, (r + 3) * 1.3, BARK.dark);
    ell(c, TX + x - 1, y - 1, r + 1, (r + 1) * 1.25, BARK.light);
    ell(c, TX + x, y, r * 0.8, r, BARK.deep);
    ell(c, TX + x + 1, y + 2, r * 0.45, r * 0.6, '#2c1c1d');
  }
  // 往樹腳越來越多的青苔
  for (let i = 0; i < 620; i += 1) {
    const u = rand() * 2 - 1;
    const y = by - Math.pow(rand(), 2.1) * by * 0.95;
    if (rand() > 0.35 + Math.abs(u) * 0.6) continue;
    ell(c, TX + u * half(y), y, 3 + rand() * 8, 1.6 + rand() * 3, [MOSS.dark, MOSS.base, MOSS.deep, MOSS.light][Math.floor(rand() * 4)]!);
  }
  // 右邊的暗面
  const sh = c.createLinearGradient(TX + 20, 0, TX + 210, 0);
  sh.addColorStop(0, 'rgba(40,24,40,0)');
  sh.addColorStop(1, 'rgba(40,24,40,0.5)');
  c.fillStyle = sh;
  c.fillRect(TX, 0, 240, by + 10);
  c.restore();
}
function paintRoot(c: C, s: (typeof ROOTS)[number], seed: number): void {
  const rand = seeded(seed);
  const n = 40;
  const pt = (t: number): [number, number, number] => [
    (s.x0 + (s.x1 - s.x0) * t) * T + Math.sin(t * 5 + seed) * 5 * t,
    (s.y0 + (s.y1 - s.y0) * t) * T - Math.sin(t * Math.PI) * 5,
    s.r * T * (1 - t * 0.78),
  ];
  for (let i = 0; i <= n; i += 1) {
    const [x, y, r] = pt(i / n);
    ell(c, x + 2, y + r * 0.55, r * 1.05, r * 0.55, 'rgba(34,62,40,0.35)');
  }
  for (const [k, col] of [[1, BARK.dark], [0.9, BARK.mid], [0.7, BARK.base], [0.42, BARK.light]] as const) {
    for (let i = 0; i <= n; i += 1) {
      const [x, y, r] = pt(i / n);
      ell(c, x - (1 - k) * r * 0.4, y - (1 - k) * r * 0.75, r * k, r * k * 0.78, col);
    }
  }
  for (let i = 0; i < 46; i += 1) {
    const [x, y, r] = pt(rand());
    ell(c, x + (rand() - 0.5) * r * 1.3, y - r * (0.25 + rand() * 0.4), 2 + rand() * 4, 1.4 + rand() * 1.8, [MOSS.base, MOSS.dark, MOSS.light][i % 3]!);
  }
}

// 樹洞圖書室：洞口一圈捲起來的樹皮，裡面是弧形書牆
const HL = GW.hollow;
function hollowPath(c: C, grow: number): void {
  const x0 = HL.x0 * T - grow;
  const x1 = HL.x1 * T + grow;
  const y0 = HL.y0 * T - grow;
  const y1 = HL.y1 * T + 4;
  const m = (x0 + x1) / 2;
  c.beginPath();
  c.moveTo(x0 - grow * 0.4, y1);
  c.bezierCurveTo(x0 + 4, y1 - 70, x0 - 6, y0 + 26, m - 26, y0 + 4);
  c.quadraticCurveTo(m + 4, y0 - 9, m + 34, y0 + 8);
  c.bezierCurveTo(x1 + 8, y0 + 34, x1 - 6, y1 - 66, x1 + grow * 0.4, y1);
  c.closePath();
}
function paintHollow(c: C): void {
  const x0 = HL.x0 * T;
  const x1 = HL.x1 * T;
  const fy = HL.floor * T;
  const y1 = HL.y1 * T + 4;
  const rand = seeded(414);
  for (const [k, col] of [[13, BARK.dark], [10, BARK.light], [7, BARK.hi], [4, BARK.base], [2, BARK.deep]] as const) {
    hollowPath(c, k);
    c.fillStyle = col;
    c.fill();
  }
  c.save();
  hollowPath(c, 0);
  c.clip();
  px(c, '#6b4433', x0 - 10, HL.y0 * T - 12, x1 - x0 + 20, y1 - HL.y0 * T + 14);
  // 頂上的木紋
  for (let i = 0; i < 9; i += 1) curve(c, i % 2 ? '#7c5240' : '#583629', 3, x0 - 6, fy - 70 + i * 3, TX, HL.y0 * T - 22 + i * 7, x1 + 6, fy - 70 + i * 3);
  // 書牆：五層，兩邊往前彎
  for (let row = 0; row < 5; row += 1) {
    const y = fy - 14 - row * 15;
    px(c, '#3e2620', x0, y - 11, x1 - x0, 12);
    for (let x = x0 + 2; x < x1 - 3; ) {
      const w = 2 + Math.floor(rand() * 3);
      const h = 7 + Math.floor(rand() * 4);
      if (rand() < 0.93) {
        const col = ['#c9604a', '#e0a24c', '#5b9a86', '#6c86b8', '#e9dcbc', '#93619a', '#8fae5a'][Math.floor(rand() * 7)]!;
        px(c, col, x, y + 1 - h, w, h);
        px(c, 'rgba(255,255,255,0.3)', x, y + 1 - h, 1, h);
        if (w > 3) px(c, GOLD.base, x + 1, y - h + 3, w - 2, 1);
      }
      x += w + (rand() < 0.08 ? 4 : 0);
    }
    px(c, WOOD.hi, x0 - 4, y + 1, x1 - x0 + 8, 1);
    px(c, WOOD.dark, x0 - 4, y + 2, x1 - x0 + 8, 2);
  }
  for (const x of [x0 + 34, TX - 1, x1 - 36]) {
    px(c, WOOD.base, x, HL.y0 * T, 4, fy - HL.y0 * T);
    px(c, WOOD.hi, x, HL.y0 * T, 1, fy - HL.y0 * T);
  }
  // 圓窗
  ell(c, TX + 1, fy - 62, 14, 14, WOOD.dark);
  ell(c, TX + 1, fy - 62, 12, 12, WOOD.hi);
  ell(c, TX + 1, fy - 62, 10, 10, '#cdeab0');
  ell(c, TX - 2, fy - 65, 5, 4, '#f0fbd4');
  px(c, WOOD.hi, TX, fy - 72, 2, 20);
  px(c, WOOD.hi, TX - 9, fy - 63, 20, 2);
  // 地板：年輪紋的木地板＋地毯
  px(c, '#c08e5e', x0 - 14, fy, x1 - x0 + 28, y1 - fy + 4);
  for (let y = fy; y < y1 + 4; y += 6) {
    px(c, 'rgba(90,54,38,0.4)', x0 - 14, y + 5, x1 - x0 + 28, 1);
    px(c, 'rgba(255,232,190,0.35)', x0 - 14, y, x1 - x0 + 28, 1);
    for (let x = x0 - 14 + ((y * 5) % 34); x < x1 + 14; x += 34) px(c, 'rgba(90,54,38,0.4)', x, y, 1, 6);
  }
  px(c, 'rgba(50,28,26,0.35)', x0 - 14, fy, x1 - x0 + 28, 4);
  ell(c, TX, fy + 45, 62, 21, '#a34c46');
  ell(c, TX, fy + 45, 58, 19, '#e6c98e');
  ell(c, TX, fy + 45, 55, 17.6, '#b95b50');
  ell(c, TX, fy + 45, 34, 10.5, '#d98a68');
  ell(c, TX, fy + 45, 18, 5.4, '#e6c98e');
  c.restore();
  // 洞口上面的牌子
  px(c, WOOD.deep, TX - 34, HL.y0 * T - 15, 68, 15);
  px(c, WOOD.hi, TX - 33, HL.y0 * T - 14, 66, 13);
  px(c, '#f3dcab', TX - 32, HL.y0 * T - 13, 64, 10);
  text(c, '樹洞圖書室', TX, HL.y0 * T - 7.6, WOOD.deep, `900 8.4px ${FONT_TC}`);
  for (const dx of [-26, 25]) px(c, '#6f8f4a', TX + dx, HL.y0 * T - 22, 1.5, 8);
}

// ═══════════════════ 樹枝、棧道、樓梯 ═══════════════════
const DY0 = GW.deck.y0 * T;
const DY1 = GW.deck.y1 * T;
function limb(c: C, dir: 1 | -1): void {
  const rand = seeded(dir > 0 ? 71 : 72);
  const n = 90;
  const x0 = TX + dir * 128;
  const len = 14.4 * T + 60;
  const at = (t: number): [number, number, number] => [x0 + dir * len * t, DY1 + 26 - Math.sin(t * 2.2) * 15 - t * 6, 33 * (1 - t * 0.72)];
  for (const [k, col] of [[1, BARK.deep], [0.9, BARK.mid], [0.7, BARK.base], [0.4, BARK.light]] as const) {
    for (let i = 0; i <= n; i += 1) {
      const [x, y, r] = at(i / n);
      ell(c, x, y - (1 - k) * r * 0.75, r * 0.8, r * k, col);
    }
  }
  for (let i = 0; i < 90; i += 1) {
    const t = rand();
    const [x, y, r] = at(t);
    const dy = (rand() * 2 - 1) * r * 0.7;
    curve(c, rand() < 0.6 ? BARK.dark : BARK.hi, 1 + rand(), x, y + dy, x + dir * 12, y + dy - 1.5, x + dir * 26, y + dy * 0.9 - 2);
  }
  for (let i = 0; i < 70; i += 1) {
    const [x, y, r] = at(rand());
    ell(c, x, y - r * (0.5 + rand() * 0.35), 4 + rand() * 6, 2 + rand() * 2, [MOSS.base, MOSS.light, MOSS.dark][i % 3]!);
  }
  // 小枝和葉子、垂下來的藤
  for (const [t, dx, dy] of [[0.34, 18, 34], [0.62, 26, 28], [0.98, 26, 2], [0.86, 14, 24]] as const) {
    const [x, y, r] = at(t);
    curve(c, BARK.mid, 5, x, y + r * 0.4, x + dir * dx * 0.4, y + dy * 0.7, x + dir * dx, y + dy);
    leaves(c, x + dir * dx, y + dy + 4, 17, rand);
  }
  for (let i = 0; i < 9; i += 1) {
    const [x, y, r] = at(0.12 + i * 0.1);
    const l = 22 + rand() * 46;
    curve(c, LEAF.deep, 1.3, x, y + r * 0.7, x + 3, y + r + l * 0.5, x - 1, y + r + l);
    for (let k = 4; k < l; k += 5) ell(c, x + (k % 2 ? 2.4 : -1.6), y + r * 0.8 + k, 2.2, 1.4, k % 3 ? LEAF.base : LEAF.light);
  }
}
function planks(c: C, x0: number, x1: number): void {
  px(c, 'rgba(38,24,28,0.35)', x0 + 2, DY1 + 5, x1 - x0 - 2, 5);
  // 棧板橫鋪：越靠後面越窄、越暗，看起來才像地板
  const rows = [4, 5, 6, 6, 7, 8];
  let y = DY0;
  rows.forEach((h, i) => {
    px(c, ['#a87547', '#b5804e', '#c08a56', '#c4915c', '#ca9861', '#cf9e67'][i]!, x0, y, x1 - x0, h);
    px(c, 'rgba(255,236,196,0.32)', x0, y, x1 - x0, 1);
    px(c, 'rgba(86,52,36,0.5)', x0, y + h - 1, x1 - x0, 1);
    for (let x = x0 + 12 + ((i * 41) % 50); x < x1 - 4; x += 52) {
      px(c, 'rgba(86,52,36,0.55)', x, y, 1, h);
      px(c, 'rgba(70,42,32,0.7)', x - 2, y + h / 2, 1, 1);
      px(c, 'rgba(70,42,32,0.7)', x + 2, y + h / 2, 1, 1);
    }
    y += h;
  });
  px(c, 'rgba(50,28,30,0.3)', x0, DY0, x1 - x0, 2);
  px(c, WOOD.hi, x0, DY1 - 1, x1 - x0, 2);
  px(c, WOOD.dark, x0, DY1 + 1, x1 - x0, 5);
  px(c, WOOD.deep, x0, DY1 + 5, x1 - x0, 1);
}
function hangBridge(c: C, a: number, b: number): void {
  const sag = (x: number) => Math.sin(((x - a) / (b - a)) * Math.PI) * 6;
  const y0 = 12.6 * T;
  const y1 = 13.8 * T;
  for (let x = a; x < b; x += 6) {
    const s = sag(x + 3);
    px(c, Math.floor(x / 6) % 2 ? '#c4915c' : '#b07e4c', x, y0 + s, 5, y1 - y0);
    px(c, 'rgba(255,236,196,0.35)', x, y0 + s, 5, 1);
    px(c, WOOD.dark, x, y1 + s, 5, 3);
  }
}
function drawBridgeVines(c: C, a: number, b: number, front: boolean): void {
  const base = front ? 13.8 * T + 1 : 12.6 * T;
  const m = (a + b) / 2;
  curve(c, LEAF.deep, 2.4, a, base - 13, m, base - 1, b, base - 13);
  curve(c, MOSS.base, 1, a, base - 14, m, base - 2, b, base - 14);
  for (let x = a + 5; x < b; x += 9) {
    const u = (x - a) / (b - a);
    const y = base - 13 + 2 * u * (1 - u) * 12;
    px(c, LEAF.deep, x, y, 1, base + Math.sin(u * Math.PI) * 6 - y);
    ell(c, x + 2, y + 2, 2.4, 1.6, Math.floor(x) % 2 ? LEAF.light : LEAF.base);
    if (Math.floor(x / 9) % 3 === 0) ell(c, x - 1, y, 1.7, 1.7, '#f7a8bc');
  }
}
function paintStairs(c: C, sx: number): void {
  const x = Math.round(sx * T) - 14;
  const y0 = DY1 - 2;
  const y1 = GY + 6;
  px(c, 'rgba(36,20,26,0.4)', x + 4, y0, 32, y1 - y0 + 2);
  for (let y = y0, k = 0; y < y1; y += 7, k += 1) {
    px(c, WOOD.deep, x, y, 28, 7);
    px(c, k % 2 ? '#cf9c66' : '#c39059', x + 1, y, 26, 5);
    px(c, 'rgba(255,238,200,0.55)', x + 1, y, 26, 1);
  }
  for (const rx of [x - 3, x + 27]) {
    px(c, WOOD.dark, rx, y0, 4, y1 - y0);
    px(c, WOOD.hi, rx, y0, 1, y1 - y0);
    for (let y = y0 + 8; y < y1; y += 26) {
      px(c, WOOD.deep, rx - 1, y, 6, 5);
      px(c, WOOD.hi, rx - 1, y, 6, 1);
    }
  }
}

function paintPath(c: C): void {
  const rand = seeded(222);
  const lay = (pts: readonly (readonly [number, number])[], w: number) => {
    for (const [col, k] of [['rgba(70,100,52,0.35)', 1.18], ['#b8925f', 1], ['#c9a570', 0.78]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x * T, y * T) : c.moveTo(x * T, y * T)));
      c.stroke();
    }
    c.lineCap = 'butt';
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[i + 1]!;
      const n = Math.hypot(bx - ax, by - ay) * 3;
      for (let j = 0; j < n; j += 1) {
        const t = rand();
        const x = (ax + (bx - ax) * t) * T + (rand() - 0.5) * w * 0.8;
        const y = (ay + (by - ay) * t) * T + (rand() - 0.5) * w * 0.7;
        ell(c, x, y + 0.8, 3 + rand() * 3, 1.8 + rand() * 1.4, 'rgba(110,80,52,0.45)');
        ell(c, x, y, 3 + rand() * 3, 1.6 + rand() * 1.4, rand() < 0.5 ? '#dec290' : '#d2b27e');
      }
    }
  };
  lay([[28, 26.6], [28, 30], [27.8, 34], [28, 38.4]], 40);
  lay([[5, 31.8], [9, 33.6], [16, 34], [28, 33.8], [36, 34.2], [41.6, 34], [47, 34], [50.4, 33.6]], 28);
  lay([[20.9, 27], [21.4, 30], [24.4, 33.4]], 20);
  lay([[35.1, 27], [34.4, 30], [31.6, 33.4]], 20);
  lay([[50.4, 33.8], [50.6, 36]], 20);
}
function paintStream(c: C): void {
  const rand = seeded(818);
  const y0 = 25.6 * T;
  const ribbon = (extra: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    for (let y = y0; y <= H; y += 4) c.lineTo((streamX(y / T) - STREAM_HALF) * T - extra + Math.sin(y * 0.2) * 1.5, y);
    for (let y = H; y >= y0; y -= 4) c.lineTo((streamX(y / T) + STREAM_HALF) * T + extra + Math.sin(y * 0.23 + 1) * 1.5, y);
    c.fill();
  };
  ribbon(7, '#4f7f4c');
  ribbon(4, '#b9a27c');
  ribbon(1, WATER.dark);
  ribbon(-3, WATER.base);
  ribbon(-13, '#63bcb9');
  for (let i = 0; i < 70; i += 1) {
    const y = y0 + rand() * (H - y0);
    const s = rand() < 0.5 ? -1 : 1;
    const x = streamX(y / T) * T + s * (STREAM_HALF * T + 2 + rand() * 4);
    const r = 2 + rand() * 4;
    ell(c, x, y + 1, r, r * 0.65, '#7f7a70');
    ell(c, x - 0.6, y, r * 0.8, r * 0.48, rand() < 0.3 ? MOSS.base : '#b5afa2');
  }
}

function paintGiantwoodGround(c: C): void {
  paintBackdrop(c);
  paintGrass(c, 0, W, 640);
  // 空地北緣的灌木（樹幹兩邊）
  const rand = seeded(5150);
  for (let x = -6; x < W + 10; x += 15) {
    const near = Math.abs(x - TX) < 170;
    if (!near) leaves(c, x + rand() * 6, GY - 2 + rand() * 5, 15 + rand() * 7, rand);
  }
  // 瀑布後面的岩壁
  const fx = streamX(25.6) * T;
  for (let i = 0; i < 26; i += 1) {
    const dx = (rand() - 0.5) * 74;
    const y = GY - 66 + rand() * 64 + Math.abs(dx) * 0.5;
    if (y > GY + 2) continue;
    const r = 9 + rand() * 9;
    ell(c, fx + dx, y + 2, r, r * 0.72, '#5f6b64');
    ell(c, fx + dx - 1.5, y - 1, r * 0.85, r * 0.55, '#8f9a8c');
    if (rand() < 0.6) ell(c, fx + dx - 2, y - r * 0.45, r * 0.6, r * 0.24, MOSS.base);
  }
  // 瀑布頂上：長滿苔的岩台，後面還有一叢灌木
  for (let i = 0; i < 6; i += 1) leaves(c, fx - 40 + i * 16, GY - 92 + Math.abs(i - 2.5) * 6, 15, rand);
  for (const [dx, dy, w, h] of [[0, -78, 34, 11], [-31, -66, 17, 13], [31, -67, 17, 13], [-38, -44, 14, 12], [38, -46, 14, 12]] as const) {
    ell(c, fx + dx, GY + dy + 3, w, h, '#5f6b64');
    ell(c, fx + dx - 1, GY + dy, w * 0.94, h * 0.85, '#8f9a8c');
    ell(c, fx + dx - 2, GY + dy - h * 0.5, w * 0.8, h * 0.42, MOSS.base);
    ell(c, fx + dx - 5, GY + dy - h * 0.62, w * 0.5, h * 0.22, MOSS.light);
  }
  paintStream(c);
  paintPath(c);
  limb(c, -1);
  limb(c, 1);
  for (let i = 0; i < 9; i += 1) ell(c, TX, GY + 6, 218 - i * 6, 26 - i * 2, 'rgba(34,62,40,0.07)');
  paintTrunk(c);
  ROOTS.forEach((s, i) => paintRoot(c, s, 31 + i * 5));
  paintHollow(c);
  for (const s of GW.stairs) paintStairs(c, s);
  planks(c, GW.west.x0 * T, GW.west.x1 * T);
  planks(c, GW.east.x0 * T, GW.east.x1 * T);
  planks(c, GW.ring.x0 * T - 4, GW.ring.x1 * T + 4);
  hangBridge(c, GW.west.x1 * T, GW.ring.x0 * T - 4);
  hangBridge(c, GW.ring.x1 * T + 4, GW.east.x0 * T);
  // 樹腳的蕨和小花
  for (const [x, y, s] of [[15.6, 27, 12], [22.6, 27, 9], [33.4, 27, 9], [40.2, 27.3, 11], [11, 27.4, 13], [46.4, 27.2, 12], [52, 27.4, 14], [1.4, 27.6, 13]] as const) fern(c, x * T, y * T, s, LEAF.dark, LEAF.light);
  // 蘑菇圈的地面：一圈發亮的苔
  for (const [r, col] of [[46, 'rgba(196,224,130,0.4)'], [36, 'rgba(120,176,88,0.7)'], [25, 'rgba(196,224,130,0.55)']] as const) ell(c, GW.fairy.x * T, GW.fairy.y * T, r, r * 0.5, col);
}

// ═══════════════════ 會動的背景：瀑布、溪水、光塵 ═══════════════════
function drawFlow(c: C, d: DrawCtx): void {
  const s = d.seconds;
  const fx = streamX(25.6) * T;
  const top = GY - 74;
  for (let i = -13; i <= 13; i += 1) {
    const x = Math.round(fx + i * 1.6);
    px(c, ['#8fdcd6', '#b8ece4', '#6cc4c4'][(i + 15) % 3]!, x, top + Math.abs(i) * 0.5, 2, GY + 4 - top - Math.abs(i) * 0.5);
  }
  for (let i = 0; i < 34; i += 1) {
    const k = (s * (0.9 + (i % 5) * 0.12) + i * 0.137) % 1;
    px(c, 'rgba(255,255,255,0.8)', Math.round(fx - 20 + ((i * 17) % 41)), Math.round(top + k * (GY - top - 5)), 1.5, 7);
  }
  for (let i = 0; i < 9; i += 1) {
    const k = (s * 0.7 + i / 9) % 1;
    ell(c, fx - 20 + i * 5, GY + 3 - k * 5, 3 + k * 4, 2 + k * 2, `rgba(240,255,250,${(0.65 * (1 - k)).toFixed(2)})`);
  }
  for (let i = 0; i < 46; i += 1) {
    const y = GY + 8 + ((s * (13 + (i % 4) * 4) + i * 41) % (H - GY - 6));
    const x = streamX(y / T) * T + (((i * 29) % 37) - 18);
    px(c, `rgba(226,252,246,${(0.35 + (i % 3) * 0.17).toFixed(2)})`, Math.round(x), Math.round(y), 1.5, 4 + (i % 3) * 2);
  }
}
function drawAir(c: C, d: DrawCtx): void {
  const s = d.seconds;
  if (d.night) return;
  // 光塵、落葉、蝴蝶
  for (let i = 0; i < 44; i += 1) {
    const x = ((i * 97 + s * (3 + (i % 3))) % W) + Math.sin(s * 0.6 + i) * 6;
    const y = (i * 61 + s * 2.4) % H;
    const a = 0.3 + 0.35 * Math.sin(s * 1.3 + i * 2);
    if (a > 0.05) px(c, `rgba(255,252,206,${a.toFixed(2)})`, x, y, 1.6, 1.6);
  }
  for (let i = 0; i < 13; i += 1) {
    const k = (s * (0.028 + (i % 4) * 0.006) + i * 0.173) % 1;
    const x = ((i * 151) % W) + Math.sin(s * 0.8 + i * 2) * 22;
    const f = Math.sin(s * 2 + i);
    ell(c, x, k * H, 2.8, 0.8 + Math.abs(f) * 1.3, [LEAF.light, '#e6c85a', LEAF.hi][i % 3]!);
  }
  for (let i = 0; i < 5; i += 1) {
    const x = ([10, 25, 32, 48, 53][i]! + Math.sin(s * 0.33 + i * 2) * 2.4) * T;
    const y = ([35, 31, 39, 30, 36][i]! + Math.sin(s * 0.51 + i) * 1.1) * T;
    const f = 0.6 + Math.abs(Math.sin(s * 8 + i)) * 2.6;
    const col = ['#f7a8bc', '#8fc6ee', '#ffd86a', '#ffffff', '#c9a6ee'][i]!;
    ell(c, x - f * 0.8, y, f, 2.6, col);
    ell(c, x + f * 0.8, y, f, 2.6, col);
    px(c, '#4a3630', x - 0.4, y - 2.4, 0.9, 5);
  }
}
// 螢火蟲：晚上的光點，每一隻自己慢慢飄、一明一滅
const FLIES = Array.from({ length: 40 }, () => ({ x: -99, y: -99, r: 10, color: 'rgba(214, 255, 120, 0.8)' }));
function drawFlies(c: C, d: DrawCtx): void {
  const s = d.seconds;
  FLIES.forEach((f, i) => {
    if (!d.night) {
      f.x = -99;
      return;
    }
    const hx = ((i * 137.5) % 540) / 10 + 1;
    const hy = i % 3 === 0 ? 15 + ((i * 7.3) % 10) : 27.5 + ((i * 5.7) % 13.5);
    const x = (hx + Math.sin(s * 0.23 + i * 1.7) * 1.6 + Math.sin(s * 0.71 + i) * 0.4) * T;
    const y = (hy + Math.cos(s * 0.31 + i * 2.1) * 0.9) * T;
    const a = Math.max(0, Math.sin(s * (0.9 + (i % 5) * 0.13) + i * 2.4));
    f.x = x;
    f.y = y;
    f.r = 7 + a * 7;
    f.color = `rgba(${i % 4 ? '214, 255, 120' : '255, 232, 130'}, ${(0.1 + a * 0.85).toFixed(2)})`;
    px(c, '#f4ffb4', x - 0.8, y - 0.8, 1.6, 1.6);
  });
}

// ═══════════════════ 樹屋、樹枝上的東西 ═══════════════════
const HUT_W = 112;
const HUT_H = 116;
function hutSprite(k: 0 | 1, night: boolean): HTMLCanvasElement {
  return cached(`gw-hut-${k}-${night ? 1 : 0}`, HUT_W, HUT_H, (c) => {
    const B = HUT_H;
    const m = HUT_W / 2;
    const rand = seeded(60 + k);
    const wall = k ? '#d9b07a' : '#cf9f6c';
    // 牆：直的木板
    px(c, wall, m - 38, B - 50, 76, 50);
    for (let x = m - 38; x < m + 38; x += 7) {
      px(c, rand() < 0.5 ? 'rgba(255,240,205,0.22)' : 'rgba(110,70,45,0.13)', x, B - 50, 6, 50);
      px(c, 'rgba(92,56,38,0.45)', x + 6, B - 50, 1, 50);
    }
    px(c, 'rgba(70,40,36,0.18)', m + 20, B - 50, 18, 50);
    for (const x of [m - 40, m + 36]) {
      px(c, BARK.mid, x, B - 54, 5, 54);
      px(c, BARK.light, x, B - 54, 2, 54);
    }
    px(c, WOOD.dark, m - 38, B - 4, 76, 4);
    // 圓門、圓窗
    const dx = k ? m - 24 : m + 6;
    ell(c, dx + 9, B - 22, 13, 13, WOOD.deep);
    px(c, WOOD.deep, dx - 4, B - 22, 26, 22);
    ell(c, dx + 9, B - 22, 11, 11, k ? '#5f8f6c' : '#b85f4a');
    px(c, k ? '#5f8f6c' : '#b85f4a', dx - 2, B - 22, 22, 22);
    for (const o of [3, 9, 15]) px(c, 'rgba(0,0,0,0.18)', dx - 2 + o, B - 31, 1, 31);
    ell(c, dx + 9, B - 22, 4, 4, night ? '#ffe08c' : '#bfe0cc');
    ell(c, dx + 17, B - 13, 1.4, 1.4, GOLD.base);
    const wx = k ? m + 19 : m - 20;
    ell(c, wx, B - 27, 13, 13, WOOD.deep);
    ell(c, wx, B - 27, 11.4, 11.4, WOOD.hi);
    ell(c, wx, B - 27, 9.4, 9.4, night ? '#ffdf8c' : '#8fc2b4');
    if (!night) ell(c, wx - 3, B - 30, 3, 2.4, '#d3efdf');
    px(c, WOOD.hi, wx - 1, B - 37, 2, 20);
    px(c, WOOD.hi, wx - 10, B - 28, 20, 2);
    px(c, WOOD.dark, wx - 13, B - 14, 26, 5);
    for (let i = 0; i < 13; i += 1) ell(c, wx - 12 + i * 2, B - 15 - (i % 2) * 2, 2, 1.8, i % 3 ? LEAF.base : ['#f7a8bc', '#ffe58a'][k]!);
    // 茅草／苔蘚的大屋頂
    const top = 14;
    for (const [grow, col] of [[4, BARK.dark], [0, k ? '#8a9e4e' : '#b98a4e']] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(m - 52 - grow, B - 46 + grow);
      c.quadraticCurveTo(m - 32, B - 62, m - 8, top - grow);
      c.quadraticCurveTo(m, top - 7 - grow, m + 8, top - grow);
      c.quadraticCurveTo(m + 32, B - 62, m + 52 + grow, B - 46 + grow);
      c.quadraticCurveTo(m, B - 36 + grow, m - 52 - grow, B - 46 + grow);
      c.fill();
    }
    for (let i = 0; i < 240; i += 1) {
      const t = Math.pow(rand(), 0.7);
      const y = top + 4 + t * (B - 64 - top);
      const hw = 6 + Math.pow(t, 1.35) * 41;
      const u = rand() * 2 - 1;
      px(c, k ? [MOSS.light, MOSS.dark, MOSS.base, MOSS.hi][i % 4]! : ['#d8ab68', '#94683a', '#c99a58', '#e8c484'][i % 4]!, m + u * hw, y, 1.6, 4 + rand() * 4);
    }
    if (!k) for (let i = 0; i < 16; i += 1) ell(c, m - 34 + rand() * 68, B - 54 + rand() * 8, 4 + rand() * 3, 2, MOSS.base);
    for (let x = m - 48; x < m + 50; x += 6) px(c, k ? MOSS.deep : '#7a5432', x, B - 46 + Math.cos((x - m) / 34) * 5, 3, 4);
    // 煙囪、小旗
    px(c, '#9a938a', m + (k ? -30 : 22), top + 16, 9, 20);
    px(c, '#c5beb2', m + (k ? -30 : 22), top + 16, 3, 20);
    px(c, '#6f6a66', m + (k ? -32 : 20), top + 13, 13, 4);
    ell(c, m, top - 7, 3, 3, GOLD.base);
  });
}
function drawHut(c: C, k: 0 | 1, d: DrawCtx): void {
  const x = Math.round(GW.houses[k] * T);
  const by = Math.round(GW.houseLine * T);
  px(c, 'rgba(40,24,28,0.3)', x - 42, by - 1, 88, 4);
  blit(c, hutSprite(k, d.night), x - HUT_W / 2, by);
  const sx = x + (k ? -25 : 27);
  for (let i = 0; i < 4; i += 1) {
    const t = (d.seconds * 0.24 + i / 4) % 1;
    ell(c, sx + Math.sin(d.seconds + i * 2) * 2 + t * 7, by - HUT_H + 26 - t * 24, 2 + t * 3.4, 1.7 + t * 2.4, `rgba(248,250,240,${(0.55 * (1 - t)).toFixed(2)})`);
  }
}
// 棧道前緣的欄杆（粗樹枝綁的）
function drawRail(c: C, xa: number, xb: number, gaps: readonly number[] = []): void {
  const y = DY1 + 1;
  const open = (x: number) => gaps.some((g) => Math.abs(x - g * T) < 15);
  for (let x = xa; x <= xb; x += 1) {
    if (open(x)) continue;
    px(c, BARK.light, x, y - 13 + Math.sin(x * 0.09) * 0.8, 1, 2);
    px(c, BARK.dark, x, y - 11 + Math.sin(x * 0.09) * 0.8, 1, 1);
    px(c, BARK.mid, x, y - 6, 1, 1.5);
  }
  for (let x = xa; x <= xb; x += 17) {
    if (open(x)) continue;
    px(c, BARK.dark, x, y - 15, 3, 16);
    px(c, BARK.light, x, y - 15, 1, 16);
  }
  for (const g of gaps) for (const o of [-16, 14]) {
    px(c, BARK.dark, g * T + o, y - 18, 4, 19);
    px(c, BARK.light, g * T + o, y - 18, 1, 19);
    ell(c, g * T + o + 2, y - 19, 2.6, 2.2, MOSS.base);
  }
}
// 掛燈：橡實形的提燈
const HANGERS: [number, number][] = [[14.2, 11.6], [17.2, 11.6], [38.8, 11.6], [41.9, 11.6], [22.7, 17.6], [33.3, 17.6]];
function acorn(c: C, x: number, y: number, night: boolean): void {
  ell(c, x, y + 3, 3.6, 4.4, night ? '#ffe698' : '#f4d08a');
  ell(c, x - 1, y + 2, 1.3, 2, '#fffbe0');
  ell(c, x, y - 0.6, 4.4, 2.3, BARK.mid);
  px(c, BARK.dark, x - 0.5, y - 4, 1, 3);
  px(c, BARK.dark, x - 0.5, y + 7, 1, 1.5);
}
function drawHangers(c: C, d: DrawCtx): void {
  HANGERS.forEach(([x, y], i) => {
    const sx = x * T + Math.sin(d.seconds * 1.1 + i) * 1.1;
    curve(c, LEAF.deep, 1, x * T, y * T - 26, x * T, y * T - 12, sx, y * T - 3);
    acorn(c, sx, y * T, d.night);
  });
}

// ═══════════════════ 蘑菇：攤子、發光蘑菇、路燈 ═══════════════════
type StallKey = keyof typeof GW.stalls;
const STALL: Record<StallKey, { cap: string; hi: string; dark: string; name: string; look: ReturnType<typeof lookColors> }> = {
  cookie: { cap: '#e0a040', hi: '#f6cc78', dark: '#b0742a', name: '蜂蜜堅果餅', look: lookColors(2, 0, { body: 1 }) },
  tea: { cap: '#8a78c8', hi: '#b8a8ea', dark: '#6354a0', name: '莓果茶', look: lookColors(1, 2, { body: 1 }) },
  soup: { cap: '#d2574a', hi: '#f08a74', dark: '#a03a38', name: '蘑菇濃湯', look: lookColors(4, 3, { body: 0 }) },
};
const ST_W = 84;
const ST_H = 80;
function stallCap(k: StallKey): HTMLCanvasElement {
  return cached(`gw-cap-${k}`, ST_W, 46, (c) => {
    const { cap, hi, dark } = STALL[k];
    const m = ST_W / 2;
    ell(c, m, 35, 39, 8, '#efe0c0');
    ell(c, m, 37, 37, 6, '#d8c39c');
    for (let i = -8; i <= 8; i += 1) curve(c, 'rgba(140,108,76,0.5)', 0.8, m + i * 2, 33, m + i * 3.4, 37, m + i * 4.4, 40 - Math.abs(i) * 0.3);
    const shape = (g: number) => {
      c.beginPath();
      c.moveTo(m - 41 - g, 34);
      c.bezierCurveTo(m - 40 - g, 6 - g, m - 17, 2 - g, m, 2 - g);
      c.bezierCurveTo(m + 17, 2 - g, m + 40 + g, 6 - g, m + 41 + g, 34);
      c.quadraticCurveTo(m, 26, m - 41 - g, 34);
    };
    shape(0);
    c.fillStyle = cap;
    c.fill();
    c.save();
    c.clip();
    ell(c, m + 26, 26, 34, 26, dark);
    ell(c, m - 2, 20, 33, 25, cap);
    ell(c, m - 14, 9, 16, 6, hi);
    for (const [x, y, r] of [[-26, 21, 5], [-8, 12, 4.4], [9, 21, 6], [26, 14, 4], [32, 27, 4], [-17, 28, 3], [3, 5, 3]] as const) {
      ell(c, m + x, y + 0.8, r, r * 0.75, 'rgba(90,50,50,0.25)');
      ell(c, m + x, y, r, r * 0.75, '#fff4dc');
    }
    c.restore();
  });
}
function drawStall(c: C, k: StallKey, d: DrawCtx): void {
  const s = d.seconds;
  const cx = Math.round(GW.stalls[k] * T);
  const by = Math.round(GW.stallLine * T);
  const { cap, name, look } = STALL[k];
  ell(c, cx, by + 1, 36, 5, 'rgba(34,62,40,0.4)');
  // 胖胖的菇柄，中間挖空當店面
  c.fillStyle = '#f0e2c4';
  c.beginPath();
  c.moveTo(cx - 25, by - 44);
  c.quadraticCurveTo(cx - 25, by - 14, cx - 32, by);
  c.lineTo(cx + 32, by);
  c.quadraticCurveTo(cx + 25, by - 14, cx + 25, by - 44);
  c.fill();
  poly(c, 'rgba(140,104,80,0.22)', [[cx + 16, by - 44], [cx + 25, by - 44], [cx + 32, by], [cx + 18, by]]);
  ell(c, cx, by - 26, 21, 17, WOOD.dark);
  ell(c, cx, by - 26, 19, 15, d.night ? '#c98a4c' : '#7c5844');
  for (let i = 0; i < 6; i += 1) px(c, ['#f0dcae', '#d98a68', '#8fae5a', '#e0a24c'][i % 4]!, cx - 14 + i * 5, by - 36, 3, 4);
  px(c, WOOD.hi, cx - 15, by - 32, 30, 1);
  c.drawImage(getAvatarFrame(look, 'down', 'idle'), cx - 8, by - 34);
  // 檯面（剖開的原木）
  px(c, WOOD.deep, cx - 27, by - 17, 54, 5);
  px(c, WOOD.hi, cx - 28, by - 19, 56, 3);
  px(c, '#e8cf9c', cx - 24, by - 12, 48, 11);
  px(c, 'rgba(120,80,50,0.35)', cx - 24, by - 2, 48, 1);
  text(c, name, cx, by - 6.2, WOOD.deep, `900 7px ${FONT_TC}`, 'center', 44);
  if (k === 'cookie') {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i += 1) for (const j of [0, 1]) {
      ell(c, cx + side * (11 + i * 5.5), by - 20 - j * 3, 3, 1.9, '#b9783a');
      ell(c, cx + side * (11 + i * 5.5), by - 21 - j * 3, 2.5, 1.3, '#edbe72');
      px(c, '#7c4a26', cx + side * (11 + i * 5.5) - 1, by - 21.5 - j * 3, 1, 1);
    }
  } else if (k === 'tea') {
    for (const [i, x] of [-23, -16, 11, 18].entries()) {
      px(c, '#f2f8ee', x + cx, by - 28, 5, 9);
      px(c, i % 2 ? '#cf4f78' : '#6a62c8', x + cx, by - 26, 5, 7);
      px(c, 'rgba(255,255,255,0.6)', x + cx, by - 26, 1, 6);
      ell(c, x + cx + 2.5, by - 28, 1.8, 1.4, i % 2 ? '#e8708f' : '#8a80e8');
      const t = (s * 0.5 + i * 0.3) % 1;
      ell(c, x + cx + 2.5 + Math.sin(s * 2 + i), by - 31 - t * 9, 1.4 + t, 1.2 + t, `rgba(255,255,255,${(0.6 * (1 - t)).toFixed(2)})`);
    }
  } else {
    ell(c, cx + 18, by - 21, 9, 3.6, '#3f4448');
    px(c, '#4c5258', cx + 9, by - 26, 18, 6);
    ell(c, cx + 18, by - 26, 9, 3, '#5c646a');
    ell(c, cx + 18, by - 26, 7.4, 2.2, '#eccf98');
    ell(c, cx + 16 + Math.sin(s * 1.4) * 2, by - 26, 2, 1, '#b8784a');
    for (let i = 0; i < 3; i += 1) {
      ell(c, cx - 20 + i * 6, by - 20, 2.7, 1.5, '#f2ead6');
      const t = (s * 0.4 + i / 3) % 1;
      ell(c, cx + 14 + i * 4 + Math.sin(s * 1.6 + i) * 2, by - 30 - t * 18, 1.6 + t * 3, 1.4 + t * 2, `rgba(255,252,240,${(0.6 * (1 - t)).toFixed(2)})`);
    }
  }
  blit(c, stallCap(k), cx - ST_W / 2, by - ST_H + 46);
  const lx = cx + 34 + Math.sin(s * 1.2 + cx) * 0.8;
  px(c, BARK.dark, lx - 0.5, by - 46, 1, 6);
  acorn(c, lx, by - 37, d.night);
  void cap;
}
// 發光蘑菇（叢）：白天是粉彩的，晚上發光（光在 lights）
const SHROOM_COLS = [['#7fd8d4', '#c8f6ee', '120, 240, 236'], ['#b79bea', '#e4d6ff', '196, 160, 255'], ['#f3a3c0', '#ffdbe6', '255, 160, 200'], ['#a5dc7c', '#e2fac2', '180, 250, 140']] as const;
const SHROOMS: [number, number, number, number][] = [
  [10.4, 30, 0, 1], [15.8, 30.2, 1, 0.9], [39.8, 29.6, 0, 1], [25, 27.4, 3, 0.7], [31.6, 27.4, 3, 0.7], [1.6, 35.6, 1, 1.2], [8.4, 38.6, 2, 1], [14.4, 39.8, 0, 1.2], [38.6, 38.8, 1, 1.1], [54, 29, 2, 1.1], [47.4, 29.6, 3, 0.9], [54.4, 40.2, 0, 1.2], [46.8, 40, 2, 0.9], [20.4, 40.8, 3, 0.8], [35.6, 41, 0, 0.9],
];
const FAIRY = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 11) * Math.PI * 2 + 0.29;
  return [GW.fairy.x + Math.cos(a) * 2.5, GW.fairy.y + Math.sin(a) * 1.25, i % 4, 0.55 + (i % 3) * 0.1] as [number, number, number, number];
});
function drawShroom(c: C, x: number, y: number, k: number, z: number, d: DrawCtx): void {
  const [cap, hi] = SHROOM_COLS[k]!;
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by, 12 * z, 2.6 * z, 'rgba(34,62,40,0.35)');
  for (const [dx, h, r] of [[-7, 9, 5], [7, 8, 4.4], [0, 17, 8]] as const) {
    const sx = cx + dx * z;
    const top = by - h * z;
    poly(c, d.night ? hi : '#f4ead2', [[sx - 1.5 * z, top], [sx + 1.5 * z, top], [sx + 2.4 * z, by], [sx - 2.4 * z, by]]);
    c.fillStyle = cap;
    c.beginPath();
    c.ellipse(sx, top + 1, r * z, r * 0.95 * z, 0, Math.PI, 0);
    c.fill();
    ell(c, sx, top + 1, r * z, 1.7 * z, d.night ? '#ffffff' : hi);
    ell(c, sx - r * 0.35 * z, top - r * 0.45 * z, r * 0.28 * z, r * 0.2 * z, hi);
    ell(c, sx + r * 0.4 * z, top - r * 0.25 * z, r * 0.16 * z, r * 0.13 * z, '#ffffff');
  }
}
const LAMPS: [number, number][] = [[24.6, 30.2], [31.4, 30.2], [9.2, 35.2], [18.4, 35.6], [37.8, 35.8], [47.2, 32.6], [28, 40.2], [2, 32.8]];
function drawLamp(c: C, x: number, y: number, night: boolean): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by, 6, 1.8, 'rgba(34,62,40,0.4)');
  curve(c, BARK.dark, 3, cx - 3, by, cx - 5, by - 24, cx + 1, by - 34);
  curve(c, BARK.light, 1, cx - 4, by - 2, cx - 6, by - 24, cx, by - 34);
  curve(c, BARK.dark, 2, cx + 1, by - 34, cx + 6, by - 38, cx + 7, by - 32);
  ell(c, cx - 3, by - 34, 4, 2.4, LEAF.base);
  ell(c, cx - 5, by - 36, 3, 1.8, LEAF.light);
  acorn(c, cx + 7, by - 28, night);
}

// ═══════════════════ 車站：樹根隧道和鼴鼠列車 ═══════════════════
function tunnelSprite(night: boolean): HTMLCanvasElement {
  return cached(`gw-tunnel-${night ? 1 : 0}`, 140, 92, (c) => {
    const rand = seeded(88);
    // 長滿草的土丘，被大樹根抱著
    c.fillStyle = '#6b5140';
    c.beginPath();
    c.moveTo(0, 92);
    c.quadraticCurveTo(10, 26, 66, 20);
    c.quadraticCurveTo(126, 22, 140, 92);
    c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 90; i += 1) ell(c, rand() * 140, 30 + rand() * 62, 3 + rand() * 6, 2 + rand() * 3, rand() < 0.5 ? '#7c604b' : '#5a4237');
    for (let i = 0; i < 230; i += 1) {
      const x = rand() * 140;
      ell(c, x, 18 + Math.pow(Math.abs(x - 68) / 70, 2) * 42 + rand() * 17, 4 + rand() * 6, 2.5 + rand() * 3, [MOSS.base, MOSS.light, MOSS.dark, MOSS.base][i % 4]!);
    }
    c.restore();
    for (const [x0, y0, mx, my, x1, y1, w] of [[134, 52, 118, 22, 96, 40, 11], [96, 40, 104, 62, 118, 92, 9], [8, 70, 18, 30, 44, 36, 10], [44, 36, 28, 60, 24, 92, 9]] as const) {
      curve(c, BARK.dark, w, x0, y0, mx, my, x1, y1);
      curve(c, BARK.base, w * 0.7, x0, y0 - 1, mx, my - 1, x1, y1);
      curve(c, BARK.hi, w * 0.2, x0, y0 - 3, mx, my - 3, x1 - 1, y1);
    }
    // 隧道口
    ell(c, 70, 66, 31, 31, WOOD.deep);
    px(c, WOOD.deep, 39, 66, 62, 26);
    for (let i = 0; i <= 10; i += 1) {
      const a = Math.PI + (i / 10) * Math.PI;
      c.save();
      c.translate(70 + Math.cos(a) * 28, 66 + Math.sin(a) * 28);
      c.rotate(a);
      px(c, i % 2 ? '#a9a294' : '#c3bcab', -4, -4.4, 8, 8.6);
      c.restore();
    }
    for (const x of [38, 94]) for (let y = 68; y < 92; y += 8) px(c, (y / 4) % 4 < 2 ? '#a9a294' : '#c3bcab', x, y, 8, 7);
    ell(c, 70, 66, 23.6, 23.6, '#2a1c20');
    px(c, '#2a1c20', 46.4, 66, 47.2, 26);
    ell(c, 70, 74, 12, 12, night ? '#6b4a2c' : '#3e2b2a');
    // 站牌
    px(c, WOOD.deep, 40, 24, 60, 14);
    px(c, '#f3dcab', 41, 25, 58, 12);
    text(c, '鼴鼠列車站', 70, 31.4, WOOD.deep, `900 8.4px ${FONT_TC}`);
  });
}
function drawTunnel(c: C, d: DrawCtx): void {
  const x = Math.round(GW.tunnel.x * T);
  const by = Math.round(GW.tunnel.line * T);
  ell(c, x, by, 70, 6, 'rgba(34,62,40,0.4)');
  blit(c, tunnelSprite(d.night), x - 70, by + 2);
  // 鐵軌
  for (let i = 0; i < 4; i += 1) px(c, WOOD.dark, x - 17, by - 5 + i * 5, 34, 3);
  for (const o of [-12, 10]) px(c, '#9aa2a6', x + o, by - 8, 2, 24);
  // 圓滾滾的列車頭，剛從洞裡探出來
  const y = by + 4 + Math.sin(d.seconds * 1.6) * 0.5;
  ell(c, x, y + 2, 17, 4, 'rgba(30,22,24,0.45)');
  ell(c, x, y - 14, 17, 16, '#4f7f78');
  ell(c, x - 2, y - 16, 14, 13, '#6ba398');
  px(c, '#4f7f78', x - 17, y - 14, 34, 14);
  px(c, GOLD.base, x - 17, y - 5, 34, 2);
  for (const o of [-8, 8]) {
    ell(c, x + o, y - 19, 5.4, 5.4, GOLD.base);
    ell(c, x + o, y - 19, 4, 4, d.night ? '#fff2b4' : '#d6f0e6');
  }
  ell(c, x, y - 10, 4, 3, '#f1a6ae');
  ell(c, x - 1, y - 11, 1.4, 0.9, '#ffffff');
  for (const o of [-1, 1]) for (const k of [0, 1, 2]) curve(c, '#e9e2cf', 0.7, x + o * 5, y - 9, x + o * 10, y - 10 + k * 2, x + o * 14, y - 11 + k * 3);
  for (const o of [-12, 7]) px(c, '#3a3236', x + o, y - 1, 6, 4);
}

// ═══════════════════ 東岸：藤蔓橋、年輪台、蘑菇圈 ═══════════════════
function drawCreekBridge(c: C): void {
  const a = 41 * T;
  const b = 46 * T;
  const y0 = GW.bridge.y0 * T;
  const y1 = GW.bridge.y1 * T;
  const up = (x: number) => Math.sin(((x - a) / (b - a)) * Math.PI) * 5;
  px(c, 'rgba(20,62,70,0.35)', a + 10, y1 + 2, b - a - 20, 7);
  for (let x = a; x < b; x += 6) {
    const u = up(x + 3);
    px(c, Math.floor(x / 6) % 2 ? '#cf9c66' : '#ba8752', x, y0 - u, 5.4, y1 - y0);
    px(c, 'rgba(255,238,200,0.5)', x, y0 - u, 5.4, 1);
    px(c, WOOD.deep, x, y1 - u, 5.4, 4);
  }
}
function drawCreekRail(c: C, front: boolean): void {
  const a = 41 * T;
  const b = 46 * T;
  const y = (front ? GW.bridge.y1 : GW.bridge.y0) * T;
  curve(c, LEAF.deep, 3, a, y - 10, (a + b) / 2, y - 21, b, y - 10);
  curve(c, MOSS.light, 1, a, y - 11, (a + b) / 2, y - 22, b, y - 11);
  for (let i = 0; i <= 8; i += 1) {
    const u = i / 8;
    const x = a + (b - a) * u;
    const t = y - 10 - 2 * u * (1 - u) * 11;
    px(c, i % 4 ? LEAF.deep : BARK.dark, x - (i % 4 ? 0.5 : 1.5), t, i % 4 ? 1 : 3, y - Math.sin(u * Math.PI) * 5 - t + 2);
    ell(c, x + 3, t + 1, 3, 1.8, i % 2 ? LEAF.light : LEAF.base);
    if (i % 3 === 1) ell(c, x - 2, t - 1, 2, 2, i % 2 ? '#f7a8bc' : '#ffffff');
  }
}
function ringsSprite(): HTMLCanvasElement {
  return cached('gw-rings', 92, 82, (c) => {
    // 立起來的巨木切片
    ell(c, 47, 40, 40, 38, BARK.deep);
    ell(c, 45, 39, 40, 38, BARK.base);
    ell(c, 45, 39, 37, 35, '#e9c48c');
    const rand = seeded(12);
    for (let r = 34; r > 2; r -= 1.6 + rand() * 1.8) {
      c.strokeStyle = rand() < 0.3 ? 'rgba(130,78,44,0.85)' : 'rgba(168,110,64,0.55)';
      c.lineWidth = 0.7 + rand() * 0.9;
      c.beginPath();
      c.ellipse(45 - (34 - r) * 0.12, 39 + (34 - r) * 0.08, r, r * 0.95, 0.2, 0, Math.PI * 2);
      c.stroke();
    }
    ell(c, 41, 42, 2, 2, '#8a5432');
    curve(c, 'rgba(110,64,40,0.7)', 1.2, 42, 42, 60, 50, 74, 58);
    // 標著年份的小旗
    for (const [x, y, col] of [[52, 34, '#d2574a'], [62, 28, '#5b9a86'], [70, 40, '#6c86b8'], [30, 24, '#e0a040']] as const) {
      px(c, WOOD.deep, x, y - 7, 1, 8);
      poly(c, col, [[x + 1, y - 7], [x + 7, y - 5], [x + 1, y - 3]]);
    }
    for (let i = 0; i < 22; i += 1) ell(c, 12 + i * 3.1, 76 - Math.sin((i / 21) * Math.PI) * 2, 5, 3.4, [MOSS.base, MOSS.dark, MOSS.light][i % 3]!);
  });
}
function drawFairyLight(c: C, d: DrawCtx): void {
  // 蘑菇圈中間慢慢往上飄的光點
  for (let i = 0; i < 10; i += 1) {
    const k = (d.seconds * 0.16 + i / 10) % 1;
    const a = i * 2.4 + d.seconds * 0.3;
    ell(c, GW.fairy.x * T + Math.cos(a) * 20 * (1 - k * 0.4), GW.fairy.y * T + Math.sin(a) * 8 - k * 34, 1.3, 1.3, `rgba(${d.night ? '236,255,190' : '255,255,226'},${(0.9 * (1 - k)).toFixed(2)})`);
  }
}

// ═══════════════════ 動物 ═══════════════════
function drawSquirrel(c: C, x: number, y: number, f: 1 | -1, s: number): void {
  const nib = Math.sin(s * 9) > 0.3 ? 1 : 0;
  ell(c, x, y, 6, 1.4, 'rgba(34,40,34,0.3)');
  curve(c, '#a8602f', 5, x - f * 4, y - 2, x - f * 10, y - 7, x - f * 6, y - 13);
  curve(c, '#d08a4c', 2, x - f * 5, y - 3, x - f * 10, y - 7, x - f * 6, y - 12);
  ell(c, x, y - 4, 4, 4.4, '#b86c38');
  ell(c, x + f * 1.4, y - 3.4, 2, 3, '#f0d6ac');
  ell(c, x + f * 3, y - 9 + nib * 0.4, 3.2, 2.9, '#b86c38');
  poly(c, '#a8602f', [[x + f, y - 11], [x + f * 1.6, y - 14.5], [x + f * 3, y - 11.4]]);
  px(c, '#2c1c1d', x + f * 4 - 0.5, y - 10 + nib * 0.4, 1.1, 1.1);
  ell(c, x + f * 5, y - 5 + nib, 1.7, 1.9, '#7c4a26');
}
function drawOwl(c: C, d: DrawCtx): void {
  const x = 28 * T;
  const y = GW.deck.y0 * T - 34;
  // 站在樹幹樹洞口的貓頭鷹館長
  ell(c, x, y + 4, 17, 19, BARK.dark);
  ell(c, x, y + 4, 14.5, 16.5, '#2c1c1d');
  ell(c, x, y + 8, 9.4, 11.5, '#9a7452');
  ell(c, x, y + 11, 6.4, 8, '#ead2a6');
  for (let i = 0; i < 6; i += 1) px(c, '#b98d62', x - 4 + (i % 3) * 3.4, y + 9 + Math.floor(i / 3) * 4, 1.6, 2);
  const blink = d.seconds % 5.3 < 0.18;
  for (const o of [-4, 4]) {
    ell(c, x + o, y + 1, 4.6, 4.6, '#f5e6c4');
    if (blink) px(c, '#6b4a36', x + o - 3, y + 1, 6, 1);
    else {
      ell(c, x + o, y + 1, 3.2, 3.2, '#f2b03c');
      ell(c, x + o + Math.sin(d.seconds * 0.4) * 1, y + 1, 1.8, 1.8, '#231a1c');
      px(c, '#ffffff', x + o - 1, y - 0.6, 1, 1);
    }
  }
  poly(c, '#d98a34', [[x - 1.6, y + 3], [x + 1.6, y + 3], [x, y + 6.4]]);
  for (const o of [-1, 1]) poly(c, '#9a7452', [[x + o * 3, y - 3], [x + o * 8.6, y - 8], [x + o * 8, y - 1]]);
  px(c, BARK.light, x - 14, y + 19, 28, 3);
  for (const o of [-5, 2]) px(c, '#d98a34', x + o, y + 17, 3, 3);
}
function drawSnail(c: C, d: DrawCtx): void {
  const u = (d.seconds * 0.014) % 2;
  const k = u < 1 ? u : 2 - u;
  const f = u < 1 ? 1 : -1;
  const x = (30.4 + k * 6) * T;
  const y = 39.6 * T;
  ell(c, x, y, 8, 1.5, 'rgba(34,62,40,0.35)');
  px(c, '#e8d2a0', x - 7, y - 3, 14, 3);
  ell(c, x + f * 8, y - 4, 2.4, 3, '#e8d2a0');
  for (const o of [0, 2]) px(c, '#c9ad78', x + f * (8 + o), y - 9, 0.8, 4);
  ell(c, x - f, y - 7, 6, 5.6, '#d98a68');
  ell(c, x - f, y - 7, 4, 3.6, '#f0b48e');
  ell(c, x - f, y - 7, 1.8, 1.6, '#b8634a');
}

// ═══════════════════ 座位 ═══════════════════
function mossBench(c: C, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(MOSS_Y * T);
  ell(c, cx, by + 5, 31, 4, 'rgba(34,62,40,0.4)');
  // 倒下的粗樹根當椅背，座面是厚厚的苔蘚
  curve(c, BARK.dark, 12, cx - 27, by - 6, cx, by - 21, cx + 27, by - 6);
  curve(c, BARK.base, 9, cx - 27, by - 7, cx, by - 22, cx + 27, by - 7);
  curve(c, BARK.hi, 1.6, cx - 24, by - 11, cx, by - 24, cx + 22, by - 11);
  px(c, BARK.dark, cx - 24, by - 1, 48, 6);
  px(c, BARK.base, cx - 24, by - 1, 48, 3);
  for (const o of [-26, 26]) {
    ell(c, cx + o, by + 1, 6, 6, BARK.dark);
    ell(c, cx + o, by, 5, 5, '#d8ae78');
    ell(c, cx + o, by, 2.6, 2.6, '#b98453');
  }
  for (let i = 0; i < 17; i += 1) ell(c, cx - 22 + i * 2.8, by - 3 + Math.sin(i * 2) * 0.6, 3.4, 2.6, [MOSS.base, MOSS.light, MOSS.dark][i % 3]!);
  for (let i = 0; i < 12; i += 1) px(c, MOSS.hi, cx - 21 + i * 3.7, by - 5 + (i % 2), 2, 1);
  for (const o of [-14, 12]) ell(c, cx + o, by - 17 + Math.abs(o) * 0.2, 5, 2.6, MOSS.base);
  ell(c, cx + 19, by - 14, 2, 1.8, '#ffffff');
  ell(c, cx - 20, by - 13, 1.8, 1.7, '#f7a8bc');
}
function stump(c: C, x: number, y: number): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by + 4, 7, 1.8, 'rgba(34,24,26,0.35)');
  px(c, BARK.mid, cx - 6, by - 2, 12, 6);
  px(c, BARK.light, cx - 6, by - 2, 2, 6);
  ell(c, cx, by - 2, 6, 2.6, '#e9c48c');
  ell(c, cx, by - 2, 3.4, 1.4, '#c99a62');
}
function logTable(c: C, x: number, y: number, night: boolean, k: number): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by + 4, 11, 2.6, 'rgba(34,24,26,0.35)');
  px(c, BARK.mid, cx - 4, by - 7, 8, 11);
  px(c, BARK.light, cx - 4, by - 7, 2, 11);
  ell(c, cx, by - 7, 11, 4.2, BARK.dark);
  ell(c, cx, by - 9, 11, 4.2, '#e9c48c');
  ell(c, cx, by - 9, 7, 2.6, 'rgba(180,122,72,0.5)');
  px(c, ['#5b9a86', '#c9604a', '#6c86b8'][k % 3]!, cx - 7, by - 12, 7, 2.4);
  px(c, '#fbf3df', cx - 7, by - 10, 7, 1);
  acorn(c, cx + 5, by - 17, night);
}
function armchair(c: C, x: number, y: number, facing: string, col: string, hi: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const back = facing === 'right' ? -1 : 1;
  ell(c, cx, by + 4, 9, 2, 'rgba(40,20,20,0.35)');
  ell(c, cx + back * 6, by - 11, 4, 9, col);
  px(c, col, cx + back * 6 - 4, by - 11, 8, 13);
  ell(c, cx + back * 6 - 0.8, by - 14, 2.2, 5, hi);
  px(c, col, cx - 7, by - 3, 14, 6);
  ell(c, cx, by - 3, 7, 2.6, hi);
  px(c, WOOD.deep, cx - 6, by + 3, 2, 2);
  px(c, WOOD.deep, cx + 4, by + 3, 2, 2);
}
function hutBench(c: C): void {
  const cx = Math.round(HUT_BENCH.x * T);
  const by = Math.round(HUT_BENCH.y * T);
  px(c, 'rgba(34,24,26,0.3)', cx - 22, by + 3, 46, 3);
  for (const o of [-20, 17]) {
    px(c, BARK.dark, cx + o, by - 18, 4, 23);
    px(c, BARK.light, cx + o, by - 18, 1, 23);
  }
  for (const y of [-16, -10]) {
    px(c, WOOD.base, cx - 22, by + y, 44, 4);
    px(c, WOOD.hi, cx - 22, by + y, 44, 1);
  }
  px(c, WOOD.hi, cx - 22, by - 4, 44, 3);
  px(c, WOOD.dark, cx - 22, by - 1, 44, 3);
  for (const [o, col, hi] of [[-19, '#c9604a', '#e88a70'], [1, '#e0a24c', '#f6cc84']] as const) {
    px(c, col, cx + o, by - 5, 18, 3);
    px(c, hi, cx + o, by - 5, 18, 1);
  }
}
function drawSeat(c: C, i: number): void {
  const s = GIANTWOOD_SEATS[i];
  if (!s) return;
  if (i < 4) {
    if (i % 2 === 0) mossBench(c, MOSS_BENCHES[i / 2]!);
  } else if (i < 6) stump(c, s.x, s.y);
  else if (i === 6) hutBench(c);
  else if (i > 7) armchair(c, s.x, s.y, s.facing, i < 10 ? '#4f7f6c' : '#a34c56', i < 10 ? '#7cb096' : '#d07c80');
}

// 前景：地圖最南邊的蕨叢和葉子、最上面垂下來的樹冠
function foreSprite(): HTMLCanvasElement {
  return cached('gw-fore', W, 60, (c) => {
    const rand = seeded(1777);
    for (let x = -10; x < W + 16; x += 21) {
      if (Math.abs(x - streamX(43) * T) < 34) continue;
      leaves(c, x + rand() * 8, 50 + rand() * 8, 17 + rand() * 6, rand, { hi: LEAF.light, light: LEAF.base, base: LEAF.dark, dark: LEAF.deep, deep: '#1e4836' });
      if (rand() < 0.6) fern(c, x + 8, 50, 17 + rand() * 7, LEAF.deep, LEAF.base);
    }
  });
}
function canopySprite(): HTMLCanvasElement {
  return cached('gw-canopy', W, 110, (c) => {
    const rand = seeded(2468);
    for (let x = -8; x < W + 20; x += 24) {
      const k = Math.min(1, Math.abs(x - TX) / 300);
      const y = 4 + k * 34 + rand() * 14;
      for (let yy = -8; yy < y; yy += 17) leaves(c, x + rand() * 14 - 7, yy, 22 + rand() * 7, rand);
      if (rand() < 0.7) {
        const l = 18 + rand() * 34;
        curve(c, LEAF.deep, 1.3, x, y, x + 4, y + l * 0.5, x + 1, y + l);
        for (let j = 0; j < l; j += 5) ell(c, x + (j % 2 ? 3 : -1), y + j, 2.4, 1.5, j % 3 ? LEAF.base : LEAF.hi);
      }
    }
  });
}

const HERBS: [number, number, number][] = [[11.6, 36.8, 11], [16, 37.6, 12], [39.6, 31.4, 10], [48.4, 35.4, 10], [53.6, 34.4, 12], [3.8, 37.6, 13], [25.4, 39.2, 10], [6.4, 40.6, 14], [40.2, 40.4, 12], [49.8, 40.8, 13]];
const props: CityProp[] = [
  { y: -9, draw: drawFlow },
  { y: -8, draw: drawOwl },
  // 樹枝上：吊橋後面的藤、樹屋、座位的桌子、前面的欄杆
  { y: -7, draw: (c) => { drawBridgeVines(c, GW.west.x1 * T, GW.ring.x0 * T - 4, false); drawBridgeVines(c, GW.ring.x1 * T + 4, GW.east.x0 * T, false); } },
  { y: GW.houseLine, draw: (c, d) => { drawHut(c, 0, d); drawHut(c, 1, d); } },
  { y: 12.25, draw: (c, d) => { drawHangers(c, d); drawSquirrel(c, 14 * T - 20, DY0 + 5, -1, d.seconds); } },
  { y: HUT_TABLE.y + 0.02, draw: (c, d) => logTable(c, HUT_TABLE.x, HUT_TABLE.y, d.night, 0) },
  { y: GW.deck.y1 + 0.05, draw: (c) => {
    drawRail(c, GW.west.x0 * T, GW.west.x1 * T - 2);
    drawRail(c, GW.east.x0 * T, GW.east.x1 * T - 2);
    drawRail(c, GW.ring.x0 * T, GW.ring.x1 * T - 2, GW.stairs);
    drawBridgeVines(c, GW.west.x1 * T, GW.ring.x0 * T - 4, true);
    drawBridgeVines(c, GW.ring.x1 * T + 4, GW.east.x0 * T, true);
  } },
  // 樹洞圖書室
  ...LIBRARY_TABLES.map((x, k): CityProp => ({ y: LIBRARY_Y + 0.02, draw: (c, d) => logTable(c, x, LIBRARY_Y, d.night, k + 1) })),
  // 地面
  { y: GW.tunnel.line, draw: drawTunnel },
  ...(Object.keys(GW.stalls) as StallKey[]).map((k): CityProp => ({ y: GW.stallLine, draw: (c, d) => drawStall(c, k, d) })),
  { y: 26.3, draw: (c) => { drawCreekBridge(c); drawCreekRail(c, false); } },
  { y: GW.bridge.y1 + 0.1, draw: (c) => drawCreekRail(c, true) },
  { y: GW.rings.y, draw: (c) => { ell(c, GW.rings.x * T, GW.rings.y * T, 42, 6, 'rgba(34,62,40,0.4)'); blit(c, ringsSprite(), GW.rings.x * T - 46, GW.rings.y * T + 3); } },
  ...[...SHROOMS, ...FAIRY].map(([x, y, k, z]): CityProp => ({ y, draw: (c, d) => drawShroom(c, x, y, k, z, d) })),
  { y: GW.fairy.y + 0.5, draw: drawFairyLight },
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...HERBS.map(([x, y, s]): CityProp => ({ y, draw: (c) => fern(c, x * T, y * T, s, LEAF.dark, LEAF.light) })),
  { y: 38.2, draw: (c, d) => drawSquirrel(c, 12.6 * T, 38.2 * T, 1, d.seconds + 3) },
  { y: 39.6, draw: drawSnail },
  { y: GW.H, draw: (c) => blit(c, foreSprite(), 0, H) },
  { y: GW.H + 0.5, draw: (c) => c.drawImage(canopySprite(), 0, 0, W, 110) },
  { y: GW.H + 1, draw: drawAir },
  { y: GW.H + 1.1, draw: drawFlies },
  { y: GW.H + 2, draw: drawOutside },
];

// 地圖外圍：螢幕比地圖大時接著畫森林和草地
function drawOutside(c: C, d: DrawCtx): void {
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
  px(c, LEAF.deep, left - 1, top - 1, right - left + 2, 1 - top);
  px(c, '#1e4836', left - 1, H, right - left + 2, bottom - H + 1);
  const side = (key: string, dx: number, x0: number) => cached(key, OUT_M, H, (o) => {
    o.translate(dx, 0);
    paintBackdrop(o);
    paintGrass(o, x0, x0 + OUT_M, 77);
    const rand = seeded(x0 + 900);
    for (let x = x0; x < x0 + OUT_M + 20; x += 15) leaves(o, x, GY + rand() * 5, 18, rand);
    for (let x = x0; x < x0 + OUT_M + 20; x += 22) for (const y of [0, 16, 34]) leaves(o, x, y, 24, rand);
  });
  if (left < 0) c.drawImage(side('gw-out-w', OUT_M, -OUT_M), -OUT_M, 0, OUT_M, H);
  if (right > W) c.drawImage(side('gw-out-e', -W, W), W, 0, OUT_M, H);
  if (d.night) {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = NIGHT_TINT;
    c.fillRect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  }
  c.restore();
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  ...GW.houses.map((x) => r(x - 2.7, 9, x + 2.7, GW.houseLine + 0.15)),
  r(HUT_TABLE.x - 0.4, HUT_TABLE.y - 0.3, HUT_TABLE.x + 0.4, HUT_TABLE.y + 0.15),
  r(HUT_BENCH.x - 1.4, HUT_BENCH.y - 0.5, HUT_BENCH.x + 1.4, HUT_BENCH.y + 0.1),
  ...LIBRARY_TABLES.map((x) => r(x - 0.4, LIBRARY_Y - 0.3, x + 0.4, LIBRARY_Y + 0.15)),
  ...MOSS_BENCHES.map((x) => r(x - 1.9, MOSS_Y - 0.6, x + 1.9, MOSS_Y + 0.15)),
  r(0, 26, GW.tunnel.x + 4.2, GW.tunnel.line + 0.1),
  ...(Object.values(GW.stalls) as number[]).map((x) => r(x - 2, GW.stallLine - 1.6, x + 2, GW.stallLine + 0.05)),
  r(GW.rings.x - 2.5, GW.rings.y - 0.6, GW.rings.x + 2.5, GW.rings.y + 0.15),
  ...SHROOMS.map(([x, y, , z]) => r(x - 0.5 * z, y - 0.35, x + 0.5 * z, y + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.35, y - 0.2, x + 0.2, y + 0.05)),
];
const blocked = (x: number, y: number): boolean => !walkable(x, y);

const warm = 'rgba(255, 190, 100, 0.62)';
const lights: CityDef['lights'] = [
  // 樹洞圖書室：整個洞暖暖的亮
  { x: TX, y: (HL.y0 + 5.4) * T, r: 104, color: 'rgba(255, 178, 88, 0.7)' },
  { x: TX, y: LIBRARY_Y * T, r: 84, color: 'rgba(255, 196, 110, 0.4)' },
  ...LIBRARY_TABLES.map((x) => ({ x: x * T + 5, y: LIBRARY_Y * T - 14, r: 24, color: warm })),
  { x: TX, y: 27.6 * T, r: 66, color: 'rgba(255, 190, 100, 0.35)' },
  // 樹屋
  ...GW.houses.flatMap((x, k) => [
    { x: x * T + (k ? 19 : -20), y: GW.houseLine * T - 27, r: 34, color: warm },
    { x: x * T, y: GW.houseLine * T - 12, r: 56, color: 'rgba(255, 190, 100, 0.35)' },
  ]),
  { x: HUT_TABLE.x * T + 5, y: HUT_TABLE.y * T - 14, r: 28, color: warm },
  ...HANGERS.map(([x, y]) => ({ x: x * T, y: y * T + 3, r: 30, color: warm })),
  { x: 28 * T, y: DY0 - 30, r: 24, color: 'rgba(255, 200, 110, 0.45)' },
  ...LAMPS.flatMap(([x, y]) => [
    { x: x * T + 7, y: y * T - 25, r: 34, color: warm },
    { x: x * T, y: y * T, r: 26, color: 'rgba(255, 190, 100, 0.22)' },
  ]),
  ...(Object.values(GW.stalls) as number[]).flatMap((x) => [
    { x: x * T, y: GW.stallLine * T - 26, r: 44, color: 'rgba(255, 190, 100, 0.65)' },
    { x: x * T + 34, y: GW.stallLine * T - 34, r: 20, color: warm },
  ]),
  // 鼴鼠列車的大燈
  ...[-8, 8].map((dx) => ({ x: GW.tunnel.x * T + dx, y: GW.tunnel.line * T - 15, r: 22, color: 'rgba(255, 236, 160, 0.75)' })),
  { x: GW.tunnel.x * T, y: GW.tunnel.line * T + 14, r: 40, color: 'rgba(255, 220, 140, 0.35)' },
  // 發光蘑菇
  ...[...SHROOMS, ...FAIRY].map(([x, y, k, z]) => ({ x: x * T, y: y * T - 12 * z, r: 34 * z, color: `rgba(${SHROOM_COLS[k]![2]}, 0.7)` })),
  { x: GW.fairy.x * T, y: GW.fairy.y * T, r: 60, color: 'rgba(190, 255, 200, 0.3)' },
  { x: streamX(25.6) * T, y: GY - 26, r: 56, color: 'rgba(150, 225, 240, 0.3)' },
  ...FLIES,
];

export const GIANTWOOD: CityDef = {
  id: 'giantwood',
  W: GW.W,
  H: GW.H,
  title: { 'zh-TW': '祕境 · 巨木之森', 'en-US': 'Secret · The Giantwood' },
  stop: { 'zh-TW': '巨木之森', 'en-US': 'The Giantwood' },
  emoji: '🌳',
  station: {
    x: GW.tunnel.x,
    y: GW.tunnel.line + 1,
    name: { 'zh-TW': '巨木之森 · 鼴鼠列車站', 'en-US': 'The Giantwood · Mole Train Stop' },
    arrive: { x: GW.tunnel.x + 3, y: GW.tunnel.line + 3 },
  },
  background: LEAF.deep,
  soundscape: 'zoo',
  nightTint: NIGHT_TINT,
  paintGround: paintGiantwoodGround,
  props,
  solid,
  blocked,
  seats: GIANTWOOD_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: GIANTWOOD_SHOPS,
  view3d: [
    {
      id: 'giantwood',
      emoji: '🌳',
      at: { x: 28, y: 29 },
      title: { 'zh-TW': '巨木之森 · 立體實景', 'en-US': 'The Giantwood in 3D' },
      text: { 'zh-TW': '走進樹洞裡的圖書室，再沿著樹幹繞上樹梢，在樹屋裡看整座森林。', 'en-US': 'Step into the library inside the hollow, then wind up the trunk to the treehouses above the forest.' },
    },
  ],
  infos: [
    {
      at: r(HL.x0, HL.y0 - 1.2, HL.x1, HL.floor),
      title: { 'zh-TW': '樹洞圖書室', 'en-US': 'The Hollow Library' },
      text: {
        'zh-TW': '很久以前一道雷打進巨木，燒空了樹心，樹卻沒有倒，反而從裡面長出新的樹皮。村民把這個洞清乾淨，沿著弧形的牆釘上書架。書放久了會染上淡淡的木頭香，據說在這裡讀過的東西，之後只要聞到下雨的森林就會想起來。',
        'en-US': 'Long ago lightning burned out the heart of the great tree, yet it never fell; new bark simply grew on the inside. The villagers swept the hollow clean and nailed shelves along its curving wall. The books pick up a faint scent of wood, and they say whatever you read here comes back to you whenever you smell a rainy forest.',
      },
    },
    {
      at: r(26, 8.4, 30, 11.8),
      title: { 'zh-TW': '貓頭鷹館長', 'en-US': 'The Owl Librarian' },
      text: {
        'zh-TW': '圖書室的館長白天瞇著眼，晚上睜得又大又圓，其實一整天都在看你有沒有坐好。牠從來不催人還書，只會在你分心的時候輕輕「咕」一聲。村民說，被咕過三次的人，那天的功課一定寫得完。',
        'en-US': 'By day the librarian squints, by night its eyes are wide and round, but it is always watching how you sit. It never chases overdue books; it only gives a soft hoot when your mind wanders. Three hoots, the villagers say, and you are sure to finish your work that day.',
      },
    },
    {
      at: r(GW.houses[0] - 3, 5, GW.houses[0] + 3, GW.houseLine),
      title: { 'zh-TW': '樹枝上的村子', 'en-US': 'The Village on the Boughs' },
      text: {
        'zh-TW': '巨木的一根樹枝就比一般的樹幹還粗，剛好放得下一間房子。蓋樹屋有個規矩：不准釘釘子進樹裡，全部用藤蔓綁，每年樹長粗一點，就把結鬆一鬆。所以這裡的房子都有點歪，也都還在慢慢長高。',
        'en-US': 'A single bough of the great tree is thicker than an ordinary trunk, just wide enough for a house. There is one rule for builders: no nails in the tree. Everything is tied with vines, and each year, as the tree thickens, the knots are loosened a little. That is why every house here leans, and why each is still slowly rising.',
      },
    },
    {
      at: r(GW.rings.x - 2.6, GW.rings.y - 4.8, GW.rings.x + 2.6, GW.rings.y),
      title: { 'zh-TW': '年輪台', 'en-US': 'The Ring Stand' },
      text: {
        'zh-TW': '這是一根自己掉下來的老樹枝切成的，光是樹枝就有好幾百圈。寬的圈是雨水多的年，窄的圈是辛苦的年，插小旗的地方是村裡的大事。看久了會發現，窄的那幾圈最密、最硬——撐過難熬的日子，樹反而長得更結實。',
        'en-US': 'Sliced from an old bough that fell on its own, this piece alone has hundreds of rings. Wide rings mark rainy years, narrow ones the hard years, and the little flags are village milestones. Look long enough and you notice the narrow rings are the densest and toughest: the hard years made the tree stronger.',
      },
    },
    {
      at: r(GW.fairy.x - 3, GW.fairy.y - 1.8, GW.fairy.x + 3, GW.fairy.y + 1.6),
      title: { 'zh-TW': '會發光的蘑菇圈', 'en-US': 'The Glowing Mushroom Ring' },
      text: {
        'zh-TW': '白天看起來只是一圈粉粉的蘑菇，天黑以後就會亮起來，螢火蟲也跟著飛出來。森林裡的孩子學會說話以前，先學會在蘑菇圈旁邊安靜坐著。他們說蘑菇的光跟著呼吸走，你慢下來，光就會跟著慢下來。',
        'en-US': 'By day it is just a ring of pastel mushrooms; after dark it lights up and the fireflies come out to join it. Children of the forest learn to sit quietly beside it before they learn to talk. The glow follows your breath, they say: slow down, and the light slows down with you.',
      },
    },
    {
      at: r(GW.tunnel.x - 4, GW.tunnel.line - 5, GW.tunnel.x + 4, GW.tunnel.line - 0.5),
      title: { 'zh-TW': '鼴鼠列車', 'en-US': 'The Mole Train' },
      text: {
        'zh-TW': '巨木的根一直伸到很遠的地方，鼴鼠就沿著樹根挖隧道、鋪鐵軌。列車沒有時刻表，司機把鼻子貼在鐵軌上，感覺到有人想回家就出發。最長的一條根通到一座高山上，那裡也有一棵很老的樹，繞著它走完一圈，兩棵樹就會打一聲招呼。',
        'en-US': 'The great roots reach very far, and the moles dig tunnels and lay track alongside them. There is no timetable: the driver rests its nose on the rail and leaves when it feels someone wanting to go home. The longest root runs to a high mountain where another very old tree stands. Walk one full circle around it, and the two trees say hello.',
      },
    },
  ],
  labels: [
    { x: 28, y: MOSS_Y + 1.1, text: { 'zh-TW': '🌿 苔蘚長椅', 'en-US': '🌿 Moss Benches' }, color: '#bbf7d0' },
    { x: HUT_TABLE.x, y: GW.deck.y1 + 1, text: { 'zh-TW': '🏡 西樹屋小桌', 'en-US': '🏡 West Treehouse Table' }, color: '#fde68a' },
    { x: HUT_BENCH.x, y: GW.deck.y1 + 1, text: { 'zh-TW': '🍃 東樹屋長椅', 'en-US': '🍃 East Treehouse Bench' }, color: '#fdba74' },
    { x: 28, y: LIBRARY_Y + 1.5, text: { 'zh-TW': '📚 樹洞圖書室', 'en-US': '📚 Hollow Library' }, color: '#fbcfe8' },
  ],
  walkers: [
    { x0: 10, y0: 34, x1: 40.4, y1: 34, count: 3 },
    { x0: 28, y0: 27.4, x1: 28, y1: 39, count: 1 },
    { x0: 14.4, y0: 13.2, x1: 41.6, y1: 13.2, count: 2 },
    { x0: 35.1, y0: 14.6, x1: 35.1, y1: 27, count: 1 },
    { x0: 47, y0: 34, x1: 54, y1: 34, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點苔蘚長椅、樹洞圖書室的沙發或樹屋的座位坐下專注 · 走樓梯上樹枝、過藤蔓吊橋到樹屋 · 蘑菇攤子買堅果餅、莓果茶、濃湯 · 點地標聽森林的故事 · 晚上看螢火蟲 · 搭鼴鼠列車回台北',
    'en-US': 'WASD / arrows to move · click a moss bench, a library armchair or a treehouse seat to focus · climb the stairs and cross the vine bridges · mushroom stalls for nut cookies, berry tea and soup · click landmarks for stories · fireflies at night · take the mole train home',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 蘑菇攤買點心 · 走樓梯上樹屋 · 搭鼴鼠列車回台北',
    'en-US': 'Tap a seat to focus · mushroom stalls · stairs to the treehouses · mole train home',
  },
};
