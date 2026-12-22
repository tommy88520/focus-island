// 雲頂試煉塔 2F 石像試煉、3F 迷霧迴廊的美術（1F、4F、5F 在 skytowerArt.ts）。
// 2F：苔蘚石殿，北牆一扇符文大門，巨大的石像坐鎮在門前；地上的符文環跟著專注的進度一顆顆亮起來，過關後石像退到旁邊、門打開。
// 3F：每天換一張的石牆迷宮（tower.ts 的 buildMaze），角落有發光的蘑菇，起點和出口各一座電梯石台。全部原創。
import type { CityDef, CityInfo, CityProp, DrawCtx, Rect } from './city';
import { MAZE, MAZE_H, MAZE_W, buildMaze, mazeCell, mazeDay } from 'src/pages/index/tower';
import { disc, px, seeded } from './pixelUtil';
import { T, blit, cached, glow } from './cityArt';
import { GOLEM as G } from './skytower';

// ── 色盤：帶青的老石頭、苔蘚、青色符文光 ──
const ROCK = { hi: '#a9b8b4', light: '#8d9e9b', base: '#728482', mid: '#5c6d6e', dark: '#46555a', deep: '#303c44' };
const MOSS = { hi: '#a5c96a', base: '#74a04e', dark: '#4d7440' };
const RUNE = { hi: '#d8fff4', base: '#6fe6d0', dark: '#2c8f88' };
const GOLD = { hi: '#fbe6a4', base: '#dcb158', dark: '#a2772d' };
const RUNE_RGB = '111, 230, 208';

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  c.fill();
}
// 一塊石頭：左上受光、右下陰影、削掉四個角
function rock(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tone: { hi: string; light: string; base: string; dark: string } = ROCK): void {
  px(c, tone.dark, x + 1, y, w - 2, h);
  px(c, tone.dark, x, y + 1, w, h - 2);
  px(c, tone.base, x + 1, y + 1, w - 3, h - 3);
  px(c, tone.light, x + 1, y + 1, w - 3, Math.max(1, Math.round(h * 0.22)));
  px(c, tone.light, x + 1, y + 1, Math.max(1, Math.round(w * 0.16)), h - 3);
  px(c, tone.hi, x + 2, y + 1, w - 5, 1);
}
function mossOn(c: CanvasRenderingContext2D, x: number, y: number, w: number, rand: () => number): void {
  for (let k = 0; k < w; k += 2) {
    const h = 1 + Math.floor(rand() * 4);
    px(c, MOSS.dark, x + k, y, 2, h + 1);
    px(c, k % 4 ? MOSS.base : MOSS.hi, x + k, y, 2, h);
  }
}
// 幾種符文筆畫（6×8 px）
const GLYPHS: [number, number, number, number][][] = [
  [[2, 0, 1, 8], [0, 2, 5, 1], [1, 5, 3, 1]],
  [[0, 0, 1, 8], [0, 0, 5, 1], [4, 0, 1, 4], [0, 4, 5, 1]],
  [[0, 0, 1, 5], [4, 0, 1, 5], [0, 5, 5, 1], [2, 5, 1, 3]],
  [[0, 0, 5, 1], [2, 0, 1, 8], [0, 7, 5, 1], [0, 3, 2, 1]],
];
function glyph(c: CanvasRenderingContext2D, k: number, x: number, y: number, color: string): void {
  for (const [a, b, w, h] of GLYPHS[k % 4]!) px(c, color, x + a, y + b, w, h);
}

// ═══════════════ 2F 石像殿 ═══════════════
const GR = G.room;
const X0 = GR.x0 * T;
const X1 = GR.x1 * T;
const WALL_Y0 = GR.y0 * T;
const FLOOR_Y0 = G.floorY * T;
const FLOOR_Y1 = G.southY * T;
const NICHES = [17.2, 21.2, 34.8, 38.8, 43.6];
const POOLS: Rect[] = [
  { x0: 14.6, y0: 56.6, x1: 18, y1: 65.4 },
  { x0: 38, y0: 56.6, x1: 41.4, y1: 65.4 },
];
const FIRES: [number, number][] = [
  [20.6, 58.6],
  [35.4, 58.6],
  [20.6, 66.6],
  [35.4, 66.6],
];
// 靠牆的小石守衛
const GUARDS: [number, number, number][] = [
  [10.4, 58.6, 0],
  [10.4, 63.2, 1],
  [45.6, 58.6, 2],
  [45.6, 63.2, 3],
];

export function paintGolemFloor(c: CanvasRenderingContext2D): void {
  const rand = seeded(2025);
  // 北牆：大塊的石頭
  px(c, ROCK.deep, X0, WALL_Y0, X1 - X0, FLOOR_Y0 - WALL_Y0);
  for (let y = WALL_Y0, row = 0; y < FLOOR_Y0; y += 12, row += 1) {
    for (let x = X0 - (row % 2) * 14; x < X1; x += 28) {
      const t = rand();
      px(c, t < 0.3 ? '#56676a' : t < 0.65 ? '#5f7172' : '#4f5f64', x, y, 27, 11);
      px(c, 'rgba(200,225,220,0.22)', x, y, 27, 1);
      if (t > 0.86) px(c, ROCK.dark, x + 8, y + 4, 6, 1);
    }
  }
  const shade = c.createLinearGradient(0, WALL_Y0, 0, FLOOR_Y0);
  shade.addColorStop(0, 'rgba(18,24,34,0.55)');
  shade.addColorStop(0.5, 'rgba(18,24,34,0.1)');
  shade.addColorStop(1, 'rgba(18,24,34,0.35)');
  c.fillStyle = shade;
  c.fillRect(X0, WALL_Y0, X1 - X0, FLOOR_Y0 - WALL_Y0);
  // 壁龕：裡面一尊小石像剪影
  for (const nx of NICHES) {
    const cx = Math.round(nx * T);
    const by = FLOOR_Y0 - 8;
    px(c, ROCK.light, cx - 14, by - 48, 28, 50);
    c.fillStyle = '#263039';
    c.beginPath();
    c.moveTo(cx - 11, by);
    c.lineTo(cx - 11, by - 32);
    c.ellipse(cx, by - 32, 11, 13, 0, Math.PI, 0);
    c.lineTo(cx + 11, by);
    c.fill();
    rock(c, cx - 7, by - 6, 14, 7);
    rock(c, cx - 5, by - 20, 10, 15);
    rock(c, cx - 4, by - 29, 8, 9);
    px(c, RUNE.dark, cx - 2, by - 26, 1, 2);
    px(c, RUNE.dark, cx + 1, by - 26, 1, 2);
    mossOn(c, cx - 14, by - 48, 12, rand);
  }
  // 壁柱
  for (const p of [9.2, 15.2, 19.2, 23.6, 32.4, 36.8, 40.8, 46.8]) {
    const x = Math.round(p * T) - 7;
    px(c, ROCK.dark, x, WALL_Y0, 14, FLOOR_Y0 - WALL_Y0);
    px(c, ROCK.base, x + 1, WALL_Y0, 11, FLOOR_Y0 - WALL_Y0);
    px(c, ROCK.hi, x + 2, WALL_Y0, 2, FLOOR_Y0 - WALL_Y0);
    rock(c, x - 3, WALL_Y0 + 4, 20, 8);
    rock(c, x - 3, FLOOR_Y0 - 10, 20, 11);
  }
  // 地板：方方的大石板，縫裡零星長苔
  for (let y = FLOOR_Y0; y < FLOOR_Y1; y += 24) {
    for (let x = X0; x < X1; x += 32) {
      const t = rand();
      px(c, t < 0.3 ? '#87968f' : t < 0.7 ? '#84938d' : '#808f8a', x, y, 32, 24);
      px(c, 'rgba(230,245,235,0.16)', x + 1, y + 1, 30, 1);
      px(c, 'rgba(230,245,235,0.1)', x + 1, y + 1, 1, 22);
      px(c, '#74847f', x, y + 23, 32, 1);
      px(c, '#74847f', x + 31, y, 1, 24);
      if (t > 0.8) for (let k = 0; k < 5; k += 1) px(c, k % 2 ? MOSS.base : MOSS.dark, x + 22 + Math.floor(rand() * 9), y + 19 + Math.floor(rand() * 5), 3, 1);
      if (t < 0.1) {
        px(c, '#74847f', x + 9, y + 5, 1, 6);
        px(c, '#74847f', x + 10, y + 10, 6, 1);
      }
    }
  }
  px(c, 'rgba(20,28,36,0.4)', X0, FLOOR_Y0, X1 - X0, 4);
  px(c, 'rgba(20,28,36,0.18)', X0, FLOOR_Y0 + 4, X1 - X0, 5);
  // 門到南邊的步道
  const ax = G.golem.x * T;
  for (let y = FLOOR_Y0; y < FLOOR_Y1; y += 10) {
    px(c, '#a7b3a6', ax - 20, y, 40, 9);
    px(c, '#bcc6b8', ax - 20, y, 40, 1);
    px(c, '#76857f', ax - 20, y + 9, 40, 1);
  }
  // 符文環的底：兩圈刻痕
  const rcx = G.circle.x * T;
  const rcy = G.circle.y * T;
  const { rx, ry } = G.circle;
  ell(c, rcx, rcy + 1, rx * T + 7, ry * T + 5, '#5d6c6a');
  ell(c, rcx, rcy, rx * T + 6, ry * T + 4, '#9aa79c');
  ell(c, rcx, rcy, rx * T - 8, ry * T - 5, '#5d6c6a');
  ell(c, rcx, rcy, rx * T - 9, ry * T - 6, '#8b9a92');
  c.strokeStyle = '#6f7f7a';
  c.lineWidth = 1;
  for (let k = 0; k < 3; k += 1) {
    c.beginPath();
    c.ellipse(rcx, rcy, rx * T * (0.28 + k * 0.17), ry * T * (0.28 + k * 0.17), 0, 0, Math.PI * 2);
    c.stroke();
  }
  // 水池：石框、深青色的水
  for (const p of POOLS) {
    const x = p.x0 * T;
    const y = p.y0 * T;
    const w = (p.x1 - p.x0) * T;
    const h = (p.y1 - p.y0) * T;
    px(c, 'rgba(20,28,36,0.3)', x - 3, y + 2, w + 8, h + 5);
    px(c, ROCK.light, x - 5, y - 5, w + 10, h + 10);
    px(c, ROCK.hi, x - 5, y - 5, w + 10, 1);
    px(c, ROCK.dark, x - 5, y + h + 4, w + 10, 2);
    for (let k = x - 5; k < x + w + 5; k += 14) px(c, ROCK.mid, k, y - 5, 1, 5);
    px(c, '#1f5560', x, y, w, h);
    px(c, '#153f4b', x, y, w, 7);
    px(c, '#2c7078', x + 3, y + 12, w - 6, h - 16);
    mossOn(c, x - 5, y + h + 1, 16, rand);
    mossOn(c, x + w - 14, y - 4, 16, rand);
  }
  // 南邊的矮牆
  px(c, ROCK.dark, X0, FLOOR_Y1, X1 - X0, GR.y1 * T - FLOOR_Y1);
  for (let x = X0; x < X1; x += 24) rock(c, x, FLOOR_Y1 - 6, 24, 15);
  for (const [mx, mw] of [[X0 + 30, 34], [X0 + 260, 22], [X0 + 480, 40]] as const) mossOn(c, mx, FLOOR_Y1 - 6, mw, rand);
}

// 符文大門：過關前是關著的石門，過關後打開、裡面透出光
function drawRuneGate(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = G.golem.x * T;
  const by = FLOOR_Y0;
  const open = d.passed?.includes('golem') ?? false;
  blit(c, cached(`st-runegate-${open}`, 92, 88, (g) => {
    rock(g, 0, 8, 16, 80);
    rock(g, 76, 8, 16, 80);
    rock(g, 2, 0, 88, 16);
    for (let k = 0; k < 5; k += 1) glyph(g, k, 14 + k * 14, 4, open ? RUNE.base : ROCK.dark);
    for (let k = 0; k < 4; k += 1) {
      glyph(g, k + 1, 5, 24 + k * 14, open ? RUNE.base : ROCK.dark);
      glyph(g, k + 2, 81, 24 + k * 14, open ? RUNE.base : ROCK.dark);
    }
    if (open) {
      const lg = g.createLinearGradient(0, 16, 0, 88);
      lg.addColorStop(0, '#effff4');
      lg.addColorStop(1, '#7fd8c8');
      g.fillStyle = lg;
      g.fillRect(16, 16, 60, 72);
      for (let y = 84, k = 0; y > 34; y -= 6, k += 1) {
        px(g, 'rgba(48,96,100,0.45)', 18 + k * 2, y, 56 - k * 4, 2);
        px(g, 'rgba(255,255,255,0.7)', 18 + k * 2, y - 3, 56 - k * 4, 3);
      }
    } else {
      px(g, ROCK.deep, 16, 16, 60, 72);
      rock(g, 17, 17, 29, 71);
      rock(g, 46, 17, 29, 71);
      px(g, ROCK.deep, 45, 17, 2, 71);
      g.strokeStyle = ROCK.dark;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(46, 48, 15, 0, Math.PI * 2);
      g.stroke();
      glyph(g, 2, 43, 44, ROCK.hi);
    }
    mossOn(g, 4, 0, 26, seeded(5));
  }), cx - 46, by + 2);
  if (open) glow(c, cx, by - 30, 60, '190, 255, 235', 0.35 + 0.08 * Math.sin(d.seconds * 1.4));
}

// 石像：疊起來的大石塊，肩膀和頭上長苔，胸口一個符文，眼睛慢慢發亮
const GW = 128;
const GH = 116;
function golemSprite(): HTMLCanvasElement {
  return cached('st-golem', GW, GH, (c) => {
    const rand = seeded(88);
    // 腳（盤坐）
    rock(c, 14, 88, 46, 24);
    rock(c, 68, 88, 46, 24);
    rock(c, 6, 98, 30, 16);
    rock(c, 92, 98, 30, 16);
    // 身體
    rock(c, 32, 46, 64, 50);
    rock(c, 40, 76, 48, 20);
    px(c, ROCK.dark, 46, 72, 36, 1);
    // 手臂：肩、上臂、前臂、放在膝上的拳頭
    for (const s of [-1, 1]) {
      const m = (x: number, w: number) => (s < 0 ? x : GW - x - w);
      rock(c, m(12, 32), 34, 32, 26);
      rock(c, m(8, 22), 56, 22, 24);
      rock(c, m(12, 26), 78, 26, 16);
      rock(c, m(26, 20), 82, 20, 17);
      for (const k of [0, 5, 10]) px(c, ROCK.dark, m(29 + k, 1), 86, 1, 10);
      px(c, ROCK.deep, m(16, 18), 60, 18, 1);
    }
    // 頭：方方的、眉骨突出、下巴
    rock(c, 44, 10, 40, 38);
    rock(c, 41, 18, 46, 9);
    px(c, ROCK.deep, 46, 27, 36, 9);
    rock(c, 59, 25, 10, 14);
    px(c, ROCK.deep, 53, 42, 22, 2);
    rock(c, 50, 4, 28, 9);
    // 胸口的符文凹槽
    ell(c, 64, 62, 13, 11, ROCK.dark);
    ell(c, 64, 62, 11.5, 9.5, ROCK.deep);
    // 裂紋、苔、小花
    for (const [x, y] of [[38, 54], [84, 68], [20, 44], [104, 42], [74, 14]] as const) {
      px(c, ROCK.dark, x, y, 1, 5);
      px(c, ROCK.dark, x + 1, y + 4, 4, 1);
      px(c, ROCK.dark, x + 4, y + 5, 1, 4);
    }
    mossOn(c, 14, 34, 24, rand);
    mossOn(c, 90, 34, 18, rand);
    mossOn(c, 50, 4, 22, rand);
    mossOn(c, 16, 88, 14, rand);
    mossOn(c, 96, 98, 18, rand);
    for (const [x, y, col] of [[18, 32, '#fff6d8'], [30, 33, '#ffd0e0'], [66, 2, '#fff6d8'], [98, 32, '#d7c8ff']] as const) {
      px(c, col, x, y, 3, 3);
      px(c, GOLD.base, x + 1, y + 1, 1, 1);
    }
  });
}
const golemX = (d: DrawCtx): number => (d.passed?.includes('golem') ? G.golem.aside : G.golem.x);
function drawGolem(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(golemX(d) * T);
  const done = d.passed?.includes('golem') ?? false;
  const by = Math.round((done ? G.golem.asideY : G.golem.y) * T);
  const power = done ? 1 : (d.trial ?? 0);
  ell(c, cx + 4, by - 2, 66, 10, 'rgba(20,28,36,0.4)');
  blit(c, golemSprite(), cx - GW / 2, by);
  const top = by - GH;
  const breathe = 0.5 + 0.5 * Math.sin(d.seconds * 1.2);
  const a = 0.35 + 0.65 * power * (0.7 + 0.3 * breathe);
  // 眼睛（過關後瞇起來笑）
  for (const ex of [-12, 6]) {
    if (done) {
      px(c, RUNE.base, cx + ex, top + 31, 6, 1);
      px(c, RUNE.base, cx + ex + 1, top + 30, 4, 1);
    } else {
      px(c, `rgba(${RUNE_RGB},${a.toFixed(2)})`, cx + ex, top + 29, 6, 4);
      px(c, `rgba(230,255,248,${a.toFixed(2)})`, cx + ex + 2, top + 30, 2, 2);
    }
  }
  glow(c, cx, top + 31, 24, RUNE_RGB, 0.25 * a);
  c.save();
  c.globalAlpha = a;
  c.translate(cx - 5, top + 54);
  c.scale(2, 2);
  glyph(c, 2, 0, 0, RUNE.base);
  c.restore();
  glow(c, cx, top + 62, 26, RUNE_RGB, 0.35 * a);
}

// 符文環上的 12 顆石頭：照專注的進度一顆顆亮
const RING_STONES = Array.from({ length: 12 }, (_, k) => {
  const a = -Math.PI / 2 + (k / 12) * Math.PI * 2;
  return { x: G.circle.x * T + Math.cos(a) * (G.circle.rx * T - 1), y: G.circle.y * T + Math.sin(a) * (G.circle.ry * T - 0.5), k };
});
function drawRing(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const lit = (d.passed?.includes('golem') ? 1 : (d.trial ?? 0)) * 12;
  for (const s of RING_STONES) {
    const on = s.k < lit;
    const x = Math.round(s.x);
    const y = Math.round(s.y);
    if (on) glow(c, x, y, 16, RUNE_RGB, 0.4 + 0.15 * Math.sin(d.seconds * 2 + s.k));
    ell(c, x, y + 1.5, 9, 6, ROCK.dark);
    ell(c, x, y, 9, 5.5, on ? '#4f8f8a' : ROCK.base);
    ell(c, x - 1, y - 1, 7, 3.6, on ? '#66b0a6' : ROCK.light);
    glyph(c, s.k, x - 3, y - 4, on ? RUNE.hi : ROCK.dark);
  }
}

function drawBlueFire(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 1, by, 11, 3, 'rgba(20,28,36,0.35)');
  rock(c, cx - 8, by - 6, 16, 7);
  rock(c, cx - 4, by - 20, 8, 15);
  rock(c, cx - 11, by - 26, 22, 8);
  const s = d.seconds;
  glow(c, cx, by - 34, 34, RUNE_RGB, 0.3);
  for (const [dx, h, col] of [[-4, 11, RUNE.dark], [4, 12, RUNE.dark], [0, 18, RUNE.base], [0, 10, RUNE.hi]] as const) {
    const hh = h + Math.sin(s * 7 + k * 2 + dx) * 2.5;
    const sway = Math.sin(s * 4 + k + dx) * 1.5;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(cx + dx - 4, by - 25);
    c.quadraticCurveTo(cx + dx - 4, by - 25 - hh * 0.5, cx + dx + sway, by - 25 - hh);
    c.quadraticCurveTo(cx + dx + 4, by - 25 - hh * 0.5, cx + dx + 4, by - 25);
    c.fill();
  }
}
function drawPools(c: CanvasRenderingContext2D, d: DrawCtx): void {
  POOLS.forEach((p, k) => {
    const w = (p.x1 - p.x0) * T;
    const h = (p.y1 - p.y0) * T;
    for (let i = 0; i < 9; i += 1) {
      const y = p.y0 * T + 12 + ((i * 29 + k * 11) % (h - 18));
      const x = p.x0 * T + 5 + ((i * 17 + Math.sin(d.seconds * 0.6 + i) * 4 + 20) % (w - 18));
      px(c, 'rgba(190,240,235,0.4)', Math.round(x), Math.round(y), 9, 1);
    }
    // 荷葉和發光的蓮花
    for (const [u, v] of [[0.3, 0.28], [0.68, 0.55], [0.32, 0.82]] as const) {
      const x = Math.round((p.x0 + (p.x1 - p.x0) * u) * T);
      const y = Math.round(p.y0 * T + h * v + Math.sin(d.seconds * 0.8 + u * 9 + k) * 1);
      ell(c, x, y + 2, 10, 4.5, '#2f6b4a');
      ell(c, x - 1, y + 1, 9, 3.8, '#4d9360');
      glow(c, x, y - 3, 13, '255, 200, 235', 0.35);
      for (const [dx, dy] of [[-4, 0], [4, 0], [-2, -3], [2, -3], [0, -1]] as const) ell(c, x + dx, y - 2 + dy, 2.6, 3, dx === 0 ? '#fff0f8' : '#f7b8da');
      px(c, GOLD.hi, x - 1, y - 3, 2, 2);
    }
  });
}
function drawGuard(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  blit(c, cached(`st-guard-${k}`, 40, 60, (g) => {
    ell(g, 21, 56, 17, 4, 'rgba(20,28,36,0.35)');
    rock(g, 5, 46, 30, 12);
    rock(g, 10, 24, 20, 24);
    rock(g, 5, 27, 8, 17);
    rock(g, 27, 27, 8, 17);
    rock(g, 11, 8, 18, 17);
    px(g, ROCK.deep, 13, 15, 14, 4);
    px(g, RUNE.dark, 15, 16, 3, 2);
    px(g, RUNE.dark, 22, 16, 3, 2);
    glyph(g, k, 17, 32, RUNE.dark);
    mossOn(g, k % 2 ? 11 : 6, k % 2 ? 8 : 27, 9, seeded(k + 40));
    if (k % 2) rock(g, 16, 2, 8, 7);
  }), cx - 20, by + 3);
}
// 坐禪的石墩：青色的墊子
export function drawTrialSeat(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 1, by + 4, 13, 4, 'rgba(20,28,36,0.35)');
  ell(c, cx, by + 2, 12, 5, ROCK.dark);
  ell(c, cx, by - 1, 12, 5, ROCK.light);
  ell(c, cx, by - 2, 10.5, 4.2, '#2f8a83');
  ell(c, cx - 1, by - 3, 8, 2.8, '#6cc2b6');
}
// 牆上的電梯門（2F）
function drawWallLift(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(G.lift.x * T);
  const by = FLOOR_Y0;
  blit(c, cached('st-walllift', 48, 64, (g) => {
    rock(g, 0, 2, 48, 62);
    px(g, GOLD.dark, 6, 10, 36, 54);
    px(g, GOLD.base, 7, 11, 34, 53);
    px(g, '#3d3456', 10, 14, 28, 50);
    px(g, '#5b4f7c', 11, 15, 12, 49);
    px(g, '#5b4f7c', 25, 15, 12, 49);
    px(g, '#8a7cb0', 12, 16, 3, 40);
    px(g, '#8a7cb0', 26, 16, 3, 40);
    px(g, GOLD.hi, 7, 11, 34, 1);
  }), cx - 24, by + 1);
  const on = 0.6 + 0.4 * Math.sin(d.seconds * 2);
  disc(c, `rgba(255,214,120,${on.toFixed(2)})`, cx, by - 57, 2);
}

const lotus = 'rgba(255, 190, 230, 0.4)';
export const golemProps: CityProp[] = [
  { y: 47.1, draw: drawRuneGate },
  { y: 47.2, draw: drawWallLift },
  { y: 47.3, draw: drawRing },
  { y: 47.4, draw: drawPools },
  { y: G.golem.y, sortY: (d) => (d.passed?.includes('golem') ? G.golem.asideY : G.golem.y), draw: drawGolem },
  ...FIRES.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawBlueFire(c, x, y, d, k) })),
  ...GUARDS.map(([x, y, k]): CityProp => ({ y, draw: (c) => drawGuard(c, x, y, k) })),
];
const box = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
export const golemSolid: Rect[] = [
  ...POOLS.map((p) => box(p.x0 - 0.5, p.y0 - 0.6, p.x1 + 0.5, p.y1 + 0.2)),
  ...FIRES.map(([x, y]) => box(x - 0.7, y - 0.5, x + 0.7, y + 0.1)),
  ...GUARDS.map(([x, y]) => box(x - 1, y - 0.6, x + 1, y + 0.2)),
  // 石像過關後坐的位置一直擋著；原本坐的位置用 gates 擋
  box(G.golem.aside - 3.8, G.golem.asideY - 1.8, G.golem.aside + 3.8, G.golem.asideY + 0.1),
];
export const golemLights: CityDef['lights'] = [
  ...FIRES.map(([x, y]) => ({ x: x * T, y: y * T - 32, r: 62, color: `rgba(${RUNE_RGB}, 0.5)` })),
  { x: G.golem.x * T, y: G.golem.y * T - 60, r: 90, color: 'rgba(150, 235, 220, 0.28)' },
  { x: G.circle.x * T, y: G.circle.y * T, r: 110, color: 'rgba(150, 235, 220, 0.22)' },
  { x: G.lift.x * T, y: FLOOR_Y0 - 26, r: 44, color: 'rgba(255, 214, 140, 0.5)' },
  ...POOLS.map((p) => ({ x: ((p.x0 + p.x1) / 2) * T, y: ((p.y0 + p.y1) / 2) * T, r: 60, color: lotus })),
];

// ═══════════════ 3F 迷霧迴廊 ═══════════════
const WALL = buildMaze(mazeDay());
const isWall = (x: number, y: number): boolean => WALL[Math.floor(y - MAZE.y0)]?.[Math.floor(x - MAZE.x0)] ?? true;
export const MAZE_START = mazeCell(0, MAZE.rows - 1);
export const MAZE_EXIT = mazeCell(MAZE.cols - 1, 0);
// 人有一點寬度：左右、頭腳各留一些
export function mazeBlocked(x: number, y: number): boolean {
  return [-0.32, 0.32].some((dx) => [-0.05, 0.42].some((dy) => isWall(x + dx, y + dy)));
}
// 死路（三面是牆的格子）放發光的蘑菇，當作「這裡走過了」的記號
const DEAD_ENDS: [number, number][] = [];
for (let j = 0; j < MAZE.rows; j += 1) {
  for (let i = 0; i < MAZE.cols; i += 1) {
    const { x, y } = mazeCell(i, j);
    const closed = [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].filter(([dx = 0, dy = 0]) => isWall(x + dx, y + dy)).length;
    const end = (i === 0 && j === MAZE.rows - 1) || (i === MAZE.cols - 1 && j === 0);
    if (closed === 3 && !end) DEAD_ENDS.push([x - 0.55, y - 0.25]);
  }
}
export function paintMazeFloor(c: CanvasRenderingContext2D): void {
  const rand = seeded(mazeDay());
  const ox = MAZE.x0 * T;
  const oy = MAZE.y0 * T;
  px(c, '#3d4660', 0, 72 * T, 56 * T, 34 * T);
  // 地板：小石板
  for (let y = 0; y < MAZE_H * 2; y += 1) {
    for (let x = 0; x < MAZE_W; x += 1) {
      const t = rand();
      const gx = ox + x * T - (y % 2) * 8;
      const gy = oy + y * 8;
      px(c, t < 0.3 ? '#a3a9bf' : t < 0.7 ? '#9aa1b8' : '#acb2c6', gx, gy, 16, 8);
      px(c, 'rgba(255,255,255,0.3)', gx, gy, 15, 1);
      px(c, '#7f86a0', gx, gy + 7, 16, 1);
      px(c, '#7f86a0', gx + 15, gy, 1, 8);
      if (t > 0.94) mossOn(c, gx + 3, gy + 4, 6, rand);
    }
  }
  // 地板錯縫會凸出迷宮左右，蓋回來
  px(c, '#3d4660', ox - T, oy, T, MAZE_H * T);
  px(c, '#3d4660', ox + MAZE_W * T, oy, T, MAZE_H * T);
  // 牆：上面是牆頂，南邊沒有接牆的露出立面，下面有影子
  WALL.forEach((row, y) =>
    row.forEach((on, x) => {
      if (!on) return;
      const gx = ox + x * T;
      const gy = oy + y * T;
      const south = WALL[y + 1]?.[x] ?? false;
      px(c, '#6d7594', gx, gy, T, T);
      px(c, '#7d86a6', gx, gy, T, south ? T : 8);
      if (!(WALL[y - 1]?.[x] ?? false)) px(c, '#aab2cc', gx, gy, T, 2);
      if (!(row[x - 1] ?? false)) px(c, '#98a1bf', gx, gy, 2, south ? T : 8);
      if (!(row[x + 1] ?? false)) px(c, '#5d6584', gx + 14, gy, 2, south ? T : 8);
      if ((x * 7 + y * 13) % 5 === 0) px(c, '#6a7292', gx + 4, gy + 3, 7, 1);
      if (!south) {
        px(c, '#525a78', gx, gy + 8, T, 8);
        px(c, '#606987', gx + 1, gy + 9, (x % 2 ? 6 : 13), 3);
        px(c, '#606987', gx + (x % 2 ? 8 : 1), gy + 13, (x % 2 ? 7 : 9), 2);
        px(c, 'rgba(30,34,58,0.38)', gx, gy + T, T, 4);
        px(c, 'rgba(30,34,58,0.16)', gx, gy + T + 4, T, 3);
        if (rand() < 0.22) mossOn(c, gx, gy + 7, 12, rand);
      }
    }),
  );
}
// 起點、出口的電梯石台（出口是金色的）
function drawPad(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, exit: boolean): void {
  const cx = Math.round(x * T);
  const cy = Math.round(y * T);
  const rgb = exit ? '255, 214, 130' : RUNE_RGB;
  ell(c, cx, cy + 2, 14, 8, '#525a78');
  ell(c, cx, cy, 14, 8, exit ? GOLD.dark : RUNE.dark);
  ell(c, cx, cy - 0.5, 12.5, 7, exit ? GOLD.base : '#58b8aa');
  ell(c, cx, cy - 0.5, 9, 5, exit ? GOLD.hi : RUNE.hi);
  glyph(c, exit ? 0 : 1, cx - 2, cy - 4, exit ? GOLD.dark : RUNE.dark);
  const h = 40 + Math.sin(d.seconds * 1.5) * 4;
  const g = c.createLinearGradient(0, cy - h, 0, cy);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(1, `rgba(${rgb}, 0.5)`);
  c.fillStyle = g;
  c.fillRect(cx - 11, cy - h, 22, h);
  for (let k = 0; k < 5; k += 1) {
    const t = (d.seconds * 0.4 + k / 5) % 1;
    px(c, `rgba(${rgb}, ${(1 - t).toFixed(2)})`, Math.round(cx - 9 + ((k * 7) % 18)), Math.round(cy - 2 - t * h), 2, 2);
  }
}
function drawShrooms(c: CanvasRenderingContext2D, x: number, y: number, k: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const col = [['#8fe0ff', '#4aa3d8', '130, 215, 255'], ['#ffb8e4', '#d873b4', '255, 170, 225'], ['#d3c2ff', '#9478dc', '195, 175, 255']][k % 3] as [string, string, string];
  glow(c, cx, by - 6, 20, col[2], 0.35 + 0.12 * Math.sin(d.seconds * 1.6 + k));
  for (const [dx, h, r] of [[-4, 8, 4.5], [4, 5, 3.5], [0, 12, 3]] as const) {
    px(c, '#eef0fa', cx + dx - 1, by - h, 2, h);
    ell(c, cx + dx, by - h, r, r * 0.65, col[1]);
    ell(c, cx + dx - 0.5, by - h - 1, r * 0.8, r * 0.4, col[0]);
    px(c, '#ffffff', cx + dx - 1, by - h - 1, 1, 1);
  }
}
export const mazeProps: CityProp[] = [
  { y: 73.1, draw: (c, d) => drawPad(c, MAZE_START.x, MAZE_START.y, d, false) },
  { y: 73.2, draw: (c, d) => drawPad(c, MAZE_EXIT.x, MAZE_EXIT.y, d, true) },
  ...DEAD_ENDS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawShrooms(c, x, y, k, d) })),
];
export const mazeLights: CityDef['lights'] = [
  { x: MAZE_START.x * T, y: MAZE_START.y * T - 10, r: 46, color: `rgba(${RUNE_RGB}, 0.45)` },
  { x: MAZE_EXIT.x * T, y: MAZE_EXIT.y * T - 10, r: 54, color: 'rgba(255, 214, 130, 0.6)' },
  ...DEAD_ENDS.map(([x, y]) => ({ x: x * T, y: y * T - 6, r: 24, color: 'rgba(190, 200, 255, 0.45)' })),
];

export const trialInfos: CityInfo[] = [
  {
    at: box(G.golem.x - 4, G.golem.y - 6.5, G.golem.x + 4, G.golem.y),
    title: { 'zh-TW': '守殿石像', 'en-US': 'The Temple Golem' },
    text: {
      'zh-TW': '在這裡坐了不知道幾百年的石像。它聽不見話，也推不動，只認得一件事：有沒有人真的在它面前靜下心來。坐到石墩上專注，地上的符文會一顆顆亮起來，全部亮了，它就會慢慢站起來讓路。',
      'en-US': 'It has sat here for longer than anyone remembers. It hears no words and cannot be pushed; it knows only one thing — whether someone has truly grown still before it. Focus on the stone seats and the runes light one by one. When all are lit, it rises and makes way.',
    },
  },
  {
    at: box(POOLS[0]!.x0, POOLS[0]!.y0, POOLS[0]!.x1, POOLS[0]!.y1),
    title: { 'zh-TW': '靜心池', 'en-US': 'The Stilling Pool' },
    text: {
      'zh-TW': '池裡的蓮花只在安靜的時候開。以前的修行者會先在池邊看自己的倒影，等水面不晃了，才走到石像前坐下。',
      'en-US': 'Its lotuses open only in quiet. Climbers of old would watch their reflection here, and take a seat before the golem only once the water stopped trembling.',
    },
  },
];
