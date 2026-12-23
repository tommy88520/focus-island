// 祕境 · 蒸汽飛空港的美術：雲海和遠方的煙囪城、玻璃拱頂候船大廳、會走的鐘塔（指台灣時間）和一樓的齒輪咖啡館、
// 靠港的大飛空艇（甲板走得上去）、偶爾飛過的小飛空艇、接駁小艇、三家小店、黃銅羅盤、平台下面的鐵架和大齒輪。
// 齒輪會咬著轉、蒸汽會噴、螺旋槳會轉。最後組成 CityScene 用的 AIRSHIP。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { AIRSHIP_SEATS, AIRSHIP_SHOPS, CAFE_TABLES, CAFE_Y, DECK_BENCHES, DECK_Y, HALL_BENCHES, HALL_Y, SP, walkable } from './airship';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, text, cached } from './cityArt';
import { getAvatarFrame, lookColors } from './pixelArt';
import { eventNow } from 'src/pages/index/eventClock';

const W = SP.W * T;
const H = SP.H * T;
const NIGHT_TINT = '#565c96';
type C = CanvasRenderingContext2D;
interface Pal { hi: string; light: string; base: string; dark: string; deep: string }

const BRASS: Pal = { hi: '#fff0b8', light: '#f0ca6e', base: '#cf9a40', dark: '#94632c', deep: '#5e3c22' };
const COPPER: Pal = { hi: '#ffc39c', light: '#e39368', base: '#c0694a', dark: '#853f35', deep: '#552a2b' };
const VERDI: Pal = { hi: '#c4ead2', light: '#8accb6', base: '#5ba697', dark: '#387a76', deep: '#24545a' };
const IRON: Pal = { hi: '#a4b2c4', light: '#76859c', base: '#546178', dark: '#3b455c', deep: '#272e42' };
const BRICK: Pal = { hi: '#dc9a7c', light: '#c67c64', base: '#ab5f52', dark: '#874745', deep: '#633339' };
const WOOD: Pal = { hi: '#e8bd86', light: '#cd9860', base: '#a97446', dark: '#7a4e33', deep: '#4f3226' };
const CREAM: Pal = { hi: '#fffaea', light: '#fbeecb', base: '#eed9aa', dark: '#cbab7c', deep: '#94744f' };
const TEAL: Pal = { hi: '#8fd6d0', light: '#4fa6a8', base: '#2f7f88', dark: '#225f6c', deep: '#184553' };
const RED: Pal = { hi: '#f7a58a', light: '#dd6b57', base: '#b9443f', dark: '#873037', deep: '#5a2330' };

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
function line(c: C, color: string, w: number, pts: readonly (readonly [number, number])[]): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function curve(c: C, color: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(cx, cy, x1, y1);
  c.stroke();
}
// 直立的圓柱（煙囪、鍋爐、柱子）：左亮右暗
function column(c: C, p: Pal, x: number, y: number, w: number, h: number): void {
  px(c, p.base, x, y, w, h);
  px(c, p.light, x + w * 0.12, y, w * 0.26, h);
  px(c, p.hi, x + w * 0.2, y, Math.max(0.8, w * 0.08), h);
  px(c, p.dark, x + w * 0.66, y, w * 0.34, h);
  px(c, p.deep, x + w * 0.9, y, w * 0.1, h);
}
// 橫的梁
function beam(c: C, p: Pal, x: number, y: number, w: number, h: number): void {
  px(c, p.base, x, y, w, h);
  px(c, p.hi, x, y, w, Math.max(0.8, h * 0.16));
  px(c, p.light, x, y + h * 0.16, w, h * 0.2);
  px(c, p.dark, x, y + h * 0.7, w, h * 0.3);
}
function rivets(c: C, color: string, x0: number, x1: number, y: number, step = 8): void {
  for (let x = x0; x <= x1; x += step) px(c, color, x, y, 1.4, 1.4);
}
// 銅管：一段段接起來，轉角有套環
function pipe(c: C, p: Pal, w: number, pts: readonly (readonly [number, number])[]): void {
  line(c, p.deep, w + 1.6, pts);
  line(c, p.base, w, pts);
  line(c, p.light, w * 0.4, pts.map(([x, y]) => [x - w * 0.18, y - w * 0.18] as const));
  for (const [x, y] of pts) {
    ell(c, x, y, w * 0.78, w * 0.78, p.dark);
    ell(c, x - 0.4, y - 0.4, w * 0.5, w * 0.5, p.light);
  }
}
function bricks(c: C, x: number, y: number, w: number, h: number, rand: () => number, p: Pal = BRICK): void {
  px(c, p.dark, x, y, w, h);
  for (let j = 0; j * 5 < h; j += 1) {
    for (let i = -1; i * 10 < w; i += 1) {
      const bx = Math.max(x, x + i * 10 + (j % 2 ? 5 : 0));
      const bw = Math.min(x + w, x + i * 10 + (j % 2 ? 5 : 0) + 9.2) - bx;
      const bh = Math.min(4.2, y + h - y - j * 5);
      if (bw <= 0) continue;
      const k = rand();
      px(c, k < 0.16 ? p.light : k < 0.8 ? p.base : '#97514c', bx, y + j * 5, bw, bh);
      px(c, 'rgba(255,220,190,0.16)', bx, y + j * 5, bw, 0.9);
    }
  }
}
// 齒輪：外圈的齒、輪圈、輻條、軸心
function gear(c: C, x: number, y: number, r: number, teeth: number, a: number, p: Pal, spokes = 5): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const shape = (rr: number, color: string, dx: number, dy: number) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const t = (i / teeth) * Math.PI * 2;
      const s = (Math.PI * 2) / teeth;
      for (const [k, q] of [[0, 0.86], [0.14, 1], [0.42, 1], [0.56, 0.86]] as const) {
        const an = t + s * k;
        const px0 = Math.cos(an) * rr * q + dx;
        const py0 = Math.sin(an) * rr * q + dy;
        if (i === 0 && k === 0) c.moveTo(px0, py0);
        else c.lineTo(px0, py0);
      }
    }
    c.closePath();
    // 輻條之間挖空
    if (r > 9) for (let i = 0; i < spokes; i += 1) {
      const t0 = ((i + 0.14) / spokes) * Math.PI * 2;
      const t1 = ((i + 0.86) / spokes) * Math.PI * 2;
      c.moveTo(Math.cos(t0) * rr * 0.64 + dx, Math.sin(t0) * rr * 0.64 + dy);
      c.arc(dx, dy, rr * 0.64, t0, t1);
      const u1 = ((i + 0.72) / spokes) * Math.PI * 2;
      const u0 = ((i + 0.28) / spokes) * Math.PI * 2;
      c.arc(dx, dy, rr * 0.3, u1, u0, true);
      c.closePath();
    }
    c.fill('evenodd');
  };
  // 陰影、亮邊固定從左上來（把位移轉回去）
  const o = (sx: number, sy: number): [number, number] => [sx * Math.cos(a) + sy * Math.sin(a), -sx * Math.sin(a) + sy * Math.cos(a)];
  const lift = Math.min(1.4, r * 0.08);
  shape(r, p.deep, ...o(lift, lift));
  shape(r, p.light, ...o(-lift * 0.5, -lift * 0.5));
  shape(r * 0.98, p.base, 0, 0);
  c.restore();
  c.strokeStyle = p.dark;
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(x, y, r * 0.76, 0, Math.PI * 2);
  c.stroke();
  ell(c, x, y, r * 0.2, r * 0.2, p.dark);
  ell(c, x - 0.5, y - 0.5, r * 0.13, r * 0.13, p.hi);
}
// 一縷蒸汽：從 (x, y) 往上飄散
function steam(c: C, x: number, y: number, s: number, phase: number, size = 1, a = 0.6, drift = 6): void {
  for (let i = 0; i < 5; i += 1) {
    const t = (s * 0.28 + phase + i / 5) % 1;
    const r = (1.6 + t * 6) * size;
    ell(c, x + Math.sin(s * 0.9 + phase * 7 + i) * 1.6 + t * drift * size, y - t * 26 * size, r, r * 0.8, `rgba(255,252,244,${(a * (1 - t) * Math.min(1, t * 6)).toFixed(2)})`);
  }
}
// 一間間歇噴的安全閥：每 cycle 秒噴一下
function puff(c: C, x: number, y: number, dir: 1 | -1, s: number, cycle: number, phase: number): void {
  const t = ((s + phase * cycle) % cycle) / 1.6;
  if (t > 1) return;
  for (let i = 0; i < 6; i += 1) {
    const k = t * (0.5 + i * 0.12);
    ell(c, x + dir * (4 + k * 34), y - k * k * 12 - (i % 2) * 2, 2 + k * 7, 1.8 + k * 5, `rgba(255,252,244,${(0.75 * (1 - t)).toFixed(2)})`);
  }
}

// ═══════════════════ 天空、雲海 ═══════════════════
const OUT_M = 280;
const HORIZON = 21 * T;
function puffCloud(c: C, x: number, y: number, w: number, rand: () => number, cols: readonly [string, string, string]): void {
  const n = Math.max(4, Math.round(w / 9));
  const bumps = Array.from({ length: n }, (_, i) => {
    const k = (i + 0.5) / n;
    return { x: x - w / 2 + k * w, r: (0.35 + Math.sin(k * Math.PI) * 0.65) * w * 0.15 * (0.75 + rand() * 0.5) + 2 };
  });
  for (const b of bumps) ell(c, b.x, y - b.r * 0.5 + 2.5, b.r * 1.25, b.r, cols[2]);
  for (const b of bumps) ell(c, b.x - 1, y - b.r * 0.7, b.r * 1.15, b.r * 0.9, cols[1]);
  for (const b of bumps) ell(c, b.x - 2, y - b.r * 1.05, b.r * 0.8, b.r * 0.5, cols[0]);
}
function paintSky(c: C): void {
  const rand = seeded(8851);
  const X0 = -OUT_M;
  const XW = W + OUT_M * 2;
  const g = c.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, '#5fa6bf');
  g.addColorStop(0.35, '#93c8cc');
  g.addColorStop(0.7, '#e6e2c0');
  g.addColorStop(1, '#ffd9a4');
  c.fillStyle = g;
  c.fillRect(X0, 0, XW, H);
  // 高空的薄雲
  for (let i = 0; i < 26; i += 1) ell(c, X0 + rand() * XW, 10 + rand() * 150, 30 + rand() * 60, 1.5 + rand() * 2.5, 'rgba(255,255,255,0.28)');
  for (let i = 0; i < 13; i += 1) puffCloud(c, X0 + ((i + rand() * 0.7) / 13) * XW, 40 + rand() * 170, 46 + rand() * 54, rand, ['rgba(255,255,250,0.95)', 'rgba(250,240,224,0.9)', 'rgba(214,214,206,0.7)']);
  // 遠方的煙囪城：兩層剪影
  for (const [col, edge, win, n, hMin, hMax, foot] of [['#b9c3b4', '#cdd3bf', '#ffe9b0', 46, 24, 70, HORIZON], ['#8fa6a4', '#a9bab0', '#ffe09a', 34, 30, 96, HORIZON + 14]] as const) {
    for (let i = 0; i < n; i += 1) {
      const x = X0 + ((i + rand() * 0.9) / n) * XW;
      const w = 9 + rand() * 20;
      const h = hMin + rand() * (hMax - hMin);
      const y = foot - h;
      const kind = Math.floor(rand() * 5);
      px(c, col, x, y, w, h + 20);
      px(c, edge, x, y, 2, h);
      if (kind === 0) poly(c, col, [[x - 2, y], [x + w / 2, y - 16], [x + w + 2, y]]);
      else if (kind === 1) { ell(c, x + w / 2, y, w / 2, w * 0.4, col); px(c, col, x + w / 2 - 0.7, y - w * 0.4 - 10, 1.4, 10); }
      else if (kind === 2) for (const dx of [2, w - 6]) { px(c, col, x + dx, y - 18, 4, 18); px(c, edge, x + dx - 1, y - 19, 6, 2); }
      else if (kind === 3) { c.globalAlpha = 1; gear(c, x + w / 2, y - 4, 8, 10, rand(), { hi: edge, light: edge, base: col, dark: col, deep: col }); }
      for (let k = 0; k < h / 14; k += 1) if (rand() < 0.6) px(c, win, x + 3 + rand() * (w - 7), y + 5 + rand() * (h - 12), 1.6, 2.2);
    }
    const mist = c.createLinearGradient(0, foot - 46, 0, foot + 12);
    mist.addColorStop(0, 'rgba(255,232,196,0)');
    mist.addColorStop(1, 'rgba(255,232,196,0.85)');
    c.fillStyle = mist;
    c.fillRect(X0, foot - 46, XW, 58);
  }
  // 雲海：由遠到近，越近越大
  const sea = c.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, '#ffe7c4');
  sea.addColorStop(0.4, '#f3dccb');
  sea.addColorStop(1, '#c9c6d2');
  c.fillStyle = sea;
  c.fillRect(X0, HORIZON + 10, XW, H - HORIZON);
  for (let row = 0; row < 15; row += 1) {
    const k = row / 14;
    const y = HORIZON + 16 + k * (H - HORIZON + 6);
    const w = 44 + k * 84;
    const cols = ([['#fffaf0', '#ffeed6', '#f0d3bc'], ['#fff7f0', '#f7e4da', '#dcc6c6'], ['#f9f2f2', '#e8dce0', '#c2bccc']] as const)[Math.min(2, Math.floor(k * 3))]!;
    for (let x = X0 - 20; x < X0 + XW + 40; x += w * 0.62) puffCloud(c, x + rand() * 26, y + rand() * 12, w * (0.8 + rand() * 0.5), rand, cols);
  }
}

// ═══════════════════ 平台 ═══════════════════
const Q = { x0: SP.quay.x0 * T, x1: SP.quay.x1 * T, y0: SP.quay.y0 * T, y1: SP.quay.y1 * T, bx: SP.bay.x * T, by: SP.bay.y * T };
const SIDE = 50; // 平台側面看得到的高度
function skirt(c: C, x0: number, x1: number, y: number, h: number): void {
  // 側面：鐵板、斜撐、銅管
  px(c, IRON.deep, x0, y, x1 - x0, h);
  px(c, IRON.dark, x0, y + 8, x1 - x0, h - 14);
  for (let x = x0; x < x1 - 4; x += 46) {
    const e = Math.min(x1, x + 46);
    line(c, IRON.deep, 5, [[x + 3, y + 10], [e - 3, y + h - 6]]);
    line(c, IRON.deep, 5, [[e - 3, y + 10], [x + 3, y + h - 6]]);
    line(c, IRON.base, 3, [[x + 3, y + 9], [e - 3, y + h - 7]]);
    line(c, IRON.base, 3, [[e - 3, y + 9], [x + 3, y + h - 7]]);
    column(c, IRON, x, y + 6, 6, h - 6);
  }
  column(c, IRON, x1 - 6, y + 6, 6, h - 6);
  beam(c, COPPER, x0, y + h - 9, x1 - x0, 6);
  rivets(c, COPPER.hi, x0 + 4, x1 - 4, y + h - 7, 12);
  // 邊緣的黃銅飾條
  beam(c, BRASS, x0 - 2, y - 2, x1 - x0 + 4, 9);
  rivets(c, BRASS.deep, x0 + 3, x1 - 3, y + 2, 9);
}
const LIFTERS: [number, number][] = [[120, 64], [330, 86], [566, 70], [706, 40]];
function paintQuay(c: C): void {
  const rand = seeded(4411);
  // 平台下面的升力爐：銅製的大鐘罩，往下吹著熱氣
  for (const [x, w] of LIFTERS) {
    const y = Q.y1 + SIDE - 4;
    px(c, IRON.deep, x - w * 0.5, y, w, 8);
    c.save();
    c.beginPath();
    c.moveTo(x - w * 0.42, y + 6);
    c.quadraticCurveTo(x - w * 0.5, y + 24, x - w * 0.78, y + 36);
    c.lineTo(x + w * 0.78, y + 36);
    c.quadraticCurveTo(x + w * 0.5, y + 24, x + w * 0.42, y + 6);
    c.closePath();
    c.clip();
    column(c, COPPER, x - w * 0.8, y + 4, w * 1.6, 34);
    c.restore();
    beam(c, BRASS, x - w * 0.46, y + 5, w * 0.92, 4);
    ell(c, x, y + 36, w * 0.8, 6, BRASS.dark);
    ell(c, x, y + 35, w * 0.8, 5.4, BRASS.light);
    ell(c, x, y + 36, w * 0.68, 4, '#ffb765');
    ell(c, x, y + 36.6, w * 0.46, 2.6, '#fff0b8');
  }
  skirt(c, Q.bx, Q.x1, Q.by, SIDE - 12);
  skirt(c, Q.x0, Q.bx, Q.y1, SIDE);
  // 石板地
  c.save();
  c.beginPath();
  c.rect(Q.x0, Q.y0, Q.x1 - Q.x0, Q.by - Q.y0);
  c.rect(Q.x0, Q.y0, Q.bx - Q.x0, Q.y1 - Q.y0);
  c.clip();
  px(c, '#a98f74', Q.x0, Q.y0, Q.x1 - Q.x0, Q.y1 - Q.y0);
  for (let j = 0; Q.y0 + j * 10 < Q.y1; j += 1) {
    for (let x = Q.x0 - (j % 2 ? 11 : 0); x < Q.x1; x += 22) {
      const k = rand();
      px(c, k < 0.12 ? '#e3cfae' : k < 0.5 ? '#d5bd99' : k < 0.88 ? '#ccb28d' : '#bfa583', x, Q.y0 + j * 10, 21, 9);
      px(c, 'rgba(255,248,224,0.45)', x, Q.y0 + j * 10, 21, 1);
      if (k > 0.94) px(c, 'rgba(110,84,66,0.4)', x + 5 + k * 6, Q.y0 + j * 10 + 3, 5, 1);
    }
  }
  // 沿著邊的深色鐵板帶、中間一條地毯似的暗紅磚帶
  const plate = (x: number, y: number, w: number, h: number) => {
    px(c, IRON.base, x, y, w, h);
    px(c, IRON.light, x, y, w, 1);
    px(c, IRON.dark, x, y + h - 1.5, w, 1.5);
    if (w > h) rivets(c, IRON.hi, x + 4, x + w - 4, y + h / 2 - 0.7, 14);
    else for (let yy = y + 5; yy < y + h - 3; yy += 14) px(c, IRON.hi, x + w / 2 - 0.7, yy, 1.4, 1.4);
  };
  plate(Q.x0, Q.y0, Q.x1 - Q.x0, 9);
  plate(Q.x0, Q.y1 - 9, Q.bx - Q.x0, 9);
  plate(Q.bx, Q.by - 9, Q.x1 - Q.bx, 9);
  plate(Q.x0, Q.y0, 9, Q.y1 - Q.y0);
  plate(Q.bx - 9, Q.by - 9, 9, Q.y1 - Q.by + 9);
  plate(Q.x1 - 9, Q.y0, 9, Q.by - Q.y0);
  // 東西向的主要走道：橘紅磚＋黃銅線
  const wy = 32.4 * T;
  for (const [x0, x1, y] of [[Q.x0 + 9, Q.bx - 9, wy]] as const) {
    px(c, '#b9785c', x0, y, x1 - x0, 32);
    for (let j = 0; j < 4; j += 1) for (let x = x0 - (j % 2 ? 8 : 0); x < x1; x += 16) {
      const k = rand();
      px(c, k < 0.2 ? '#d69a76' : k < 0.75 ? '#c98a68' : '#bd7d5f', Math.max(x0, x), y + j * 8, Math.min(15, x1 - x), 7);
    }
    beam(c, BRASS, x0, y - 3, x1 - x0, 3);
    beam(c, BRASS, x0, y + 32, x1 - x0, 3);
  }
  c.restore();
  paintCompass(c);
  // 排氣格柵
  for (const [x, y] of VENTS) {
    px(c, IRON.deep, x * T - 11, y * T - 5, 22, 11);
    beam(c, BRASS, x * T - 12, y * T - 6, 24, 1.5);
    beam(c, BRASS, x * T - 12, y * T + 5.5, 24, 1.5);
    for (let k = 0; k < 6; k += 1) px(c, IRON.light, x * T - 9 + k * 3.4, y * T - 4, 1.4, 9);
  }
}
const VENTS: [number, number][] = [[19, 28.2], [32.2, 36.2], [10.2, 36.2], [42.6, 28.4]];
// 廣場中間的黃銅羅盤
function paintCompass(c: C): void {
  const cx = SP.compass.x * T;
  const cy = SP.compass.y * T;
  const R = SP.compass.r * T;
  c.save();
  c.translate(cx, cy);
  c.scale(1, 0.8);
  c.translate(-cx, -cy);
  gear(c, cx, cy, R + 7, 28, 0, { ...BRASS, light: BRASS.light }, 5);
  ell(c, cx, cy, R - 1, R - 1, BRASS.dark);
  ell(c, cx, cy, R - 2.5, R - 2.5, '#2d5f6d');
  ell(c, cx, cy, R - 9, R - 9, BRASS.base);
  ell(c, cx, cy, R - 10.4, R - 10.4, '#3a7683');
  for (let i = 0; i < 32; i += 1) {
    const a = (i / 32) * Math.PI * 2;
    line(c, BRASS.light, i % 4 ? 0.7 : 1.6, [[cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)], [cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)]]);
  }
  for (let i = 0; i < 8; i += 1) {
    const a = ((i % 2 ? i : i) / 8) * Math.PI * 2 - Math.PI / 2;
    const l = i % 2 ? R * 0.42 : R * 0.76;
    const b = R * 0.13;
    const tip: [number, number] = [cx + Math.cos(a) * l, cy + Math.sin(a) * l];
    poly(c, i % 2 ? COPPER.light : BRASS.hi, [[cx, cy], [cx + Math.cos(a - 0.78) * b, cy + Math.sin(a - 0.78) * b], tip]);
    poly(c, i % 2 ? COPPER.dark : BRASS.dark, [[cx, cy], [cx + Math.cos(a + 0.78) * b, cy + Math.sin(a + 0.78) * b], tip]);
  }
  ell(c, cx, cy, 4.4, 4.4, BRASS.deep);
  ell(c, cx - 0.5, cy - 0.5, 3.2, 3.2, RED.light);
  c.restore();
}
function paintAirshipGround(c: C): void {
  paintSky(c);
  paintQuay(c);
}

// ═══════════════════ 房子 ═══════════════════
// 在世界座標畫的靜態圖層
function layer(c: C, key: string, x0: number, y0: number, w: number, h: number, paint: (o: C) => void): void {
  c.drawImage(cached(key, w, h, (o) => { o.translate(-x0, -y0); paint(o); }), x0, y0, w, h);
}
function archWindow(c: C, x: number, y: number, w: number, h: number, frame: Pal, glass: readonly [string, string]): void {
  const shape = (g: number, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - g, y + h + g * 0.6);
    c.lineTo(x - g, y + w / 2);
    c.arc(x + w / 2, y + w / 2, w / 2 + g, Math.PI, 0);
    c.lineTo(x + w + g, y + h + g * 0.6);
    c.fill();
  };
  shape(2.6, frame.dark);
  shape(1.6, frame.light);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, glass[0]);
  g.addColorStop(1, glass[1]);
  shape(0, g);
  px(c, frame.base, x + w / 2 - 0.7, y, 1.4, h);
  for (let yy = y + w / 2; yy < y + h; yy += 9) px(c, frame.base, x, yy, w, 1.1);
  poly(c, 'rgba(255,255,255,0.35)', [[x + 2, y + h * 0.7], [x + w * 0.45, y + w * 0.3], [x + w * 0.62, y + w * 0.3], [x + 2, y + h * 0.9]]);
}
function signPlate(c: C, s: string, cx: number, cy: number, w: number): void {
  px(c, BRASS.deep, cx - w / 2 - 2, cy - 8, w + 4, 17);
  beam(c, BRASS, cx - w / 2 - 1, cy - 7, w + 2, 15);
  px(c, TEAL.deep, cx - w / 2 + 1.5, cy - 4.8, w - 3, 10.4);
  for (const x of [cx - w / 2 + 0.2, cx + w / 2 - 1.4]) for (const y of [cy - 6, cy + 5.6]) px(c, BRASS.deep, x, y, 1.2, 1.2);
  text(c, s, cx, cy + 0.6, '#ffe9ae', `900 8px ${FONT_TC}`, 'center', w - 8);
}
const HX0 = SP.hall.x0 * T;
const HX1 = SP.hall.x1 * T;
const HF = SP.hall.floor * T;
const HB = SP.hall.y1 * T;
const HR = SP.hall.roof * T;
const HC = (HX0 + HX1) / 2;
function paintHall(c: C): void {
  const rand = seeded(616);
  // 後面的兩支磚煙囪
  for (const [x, top] of [[HX0 + 14, 104], [HX1 - 34, 88]] as const) {
    bricks(c, x, top, 18, HR - top, rand);
    px(c, 'rgba(60,24,36,0.35)', x + 12, top, 6, HR - top);
    beam(c, IRON, x - 3, top - 5, 24, 7);
    beam(c, BRASS, x - 1, top + 14, 20, 3);
  }
  // 玻璃拱頂
  const ry = 66;
  const rx = (HX1 - HX0) / 2 + 2;
  c.save();
  c.beginPath();
  c.ellipse(HC, HR, rx, ry, 0, Math.PI, 0);
  c.closePath();
  const g = c.createLinearGradient(HX0, HR - ry, HX1, HR);
  g.addColorStop(0, '#dcf4ea');
  g.addColorStop(0.45, '#9dd3cf');
  g.addColorStop(1, '#5e9ea6');
  c.fillStyle = g;
  c.fill();
  c.clip();
  for (const [x, w] of [[HC - 86, 16], [HC - 60, 6], [HC + 24, 22], [HC + 54, 7]] as const) poly(c, 'rgba(255,255,255,0.3)', [[x, HR], [x + 46, HR - ry], [x + 46 + w, HR - ry], [x + w, HR]]);
  c.restore();
  for (const [k, w, p] of [[0.36, 1.6, VERDI], [0.68, 2, VERDI], [1, 5, VERDI]] as const) {
    for (const [col, lw, dy] of [[p.deep, w + 1.6, 0.6], [p.base, w, 0], [p.light, w * 0.35, -w * 0.25]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(HC, HR + dy, rx * k, ry * k, 0, Math.PI, 0);
      c.stroke();
    }
  }
  for (let i = 1; i < 12; i += 1) {
    const a = Math.PI + (i / 12) * Math.PI;
    const o = [HC + Math.cos(a) * rx, HR + Math.sin(a) * ry] as const;
    line(c, VERDI.deep, 2.6, [[HC, HR], o]);
    line(c, VERDI.light, 1, [[HC - 0.4, HR], [o[0] - 0.4, o[1]]]);
    ell(c, o[0], o[1], 2.6, 2.6, BRASS.dark);
    ell(c, o[0] - 0.5, o[1] - 0.6, 1.6, 1.6, BRASS.hi);
  }
  // 拱頂中心的半圓飾、屋脊上的風向小飛空艇
  c.fillStyle = BRASS.dark;
  c.beginPath();
  c.arc(HC, HR, 20, Math.PI, 0);
  c.fill();
  c.fillStyle = BRASS.light;
  c.beginPath();
  c.arc(HC, HR, 17, Math.PI, 0);
  c.fill();
  for (let i = 1; i < 8; i += 1) line(c, BRASS.dark, 1, [[HC, HR], [HC + Math.cos(Math.PI + (i / 8) * Math.PI) * 17, HR + Math.sin(Math.PI + (i / 8) * Math.PI) * 17]]);
  column(c, BRASS, HC - 1.5, HR - ry - 20, 3, 18);
  ell(c, HC, HR - ry - 22, 9, 3.6, RED.base);
  ell(c, HC - 1, HR - ry - 23, 7, 1.8, RED.light);
  px(c, WOOD.dark, HC - 3, HR - ry - 18, 6, 2);
  // 室內後牆
  px(c, CREAM.base, HX0 + 4, HR, HX1 - HX0 - 8, HF - HR);
  for (let x = HX0 + 6; x < HX1 - 6; x += 8) px(c, 'rgba(203,171,124,0.35)', x, HR, 3, HF - HR);
  for (const x of [HX0 + 18, HX0 + 46, HX1 - 64, HX1 - 36]) archWindow(c, x, HR + 14, 18, 44, WOOD, ['#8fcbd2', '#f6e3bc']);
  // 護牆板
  px(c, WOOD.dark, HX0 + 4, HF - 32, HX1 - HX0 - 8, 32);
  beam(c, WOOD, HX0 + 4, HF - 34, HX1 - HX0 - 8, 4);
  for (let x = HX0 + 9; x < HX1 - 20; x += 19) {
    px(c, WOOD.base, x, HF - 27, 15, 22);
    px(c, WOOD.light, x, HF - 27, 15, 1);
    px(c, WOOD.deep, x, HF - 6, 15, 1);
  }
  px(c, WOOD.deep, HX0 + 4, HF - 3, HX1 - HX0 - 8, 3);
  // 翻牌式告示板（字在 drawHallBoard 會翻）
  px(c, BRASS.deep, HC - 45, HR + 12, 90, 46);
  beam(c, BRASS, HC - 44, HR + 13, 88, 44);
  px(c, '#1c2633', HC - 41, HR + 16, 82, 38);
  text(c, '出航時刻', HC, HR + 21.4, '#ffd98a', `900 6px ${FONT_TC}`);
  // 時刻板下面的老式暖爐
  column(c, IRON, HC - 3, HF - 46 + 14, 6, 20);
  px(c, IRON.deep, HC - 13, HF - 20, 26, 22);
  column(c, IRON, HC - 12, HF - 19, 24, 19);
  beam(c, BRASS, HC - 14, HF - 21, 28, 3);
  px(c, IRON.deep, HC - 7, HF - 13, 14, 9);
  // 行李架和皮箱
  for (const [x, col, w, h] of [[HX0 + 14, COPPER, 16, 11], [HX0 + 31, TEAL, 13, 9], [HX0 + 17, WOOD, 12, 8], [HX1 - 30, RED, 16, 11], [HX1 - 44, WOOD, 13, 9]] as const) {
    const y = col === WOOD && x < HC ? HF - 12 : HF + 1;
    px(c, 'rgba(50,30,30,0.3)', x - 1, y, w + 3, 2);
    px(c, col.dark, x, y - h, w, h);
    px(c, col.base, x + 1, y - h, w - 2, h - 1.5);
    px(c, col.light, x + 1, y - h, w - 2, 1);
    for (const dx of [3, w - 5]) px(c, CREAM.dark, x + dx, y - h, 2, h);
    px(c, BRASS.hi, x + w / 2 - 1.5, y - h - 1.5, 3, 1.5);
  }
  // 地板：奶油和藍綠的菱格磚
  c.save();
  c.beginPath();
  c.rect(HX0 + 4, HF, HX1 - HX0 - 8, HB - HF + 3);
  c.clip();
  px(c, '#f0dfba', HX0, HF, HX1 - HX0, HB - HF + 3);
  for (let j = 0; j < 9; j += 1) for (let x = HX0 - 10 + (j % 2) * 10; x < HX1 + 10; x += 20) {
    const y = HF + j * 10;
    poly(c, rand() < 0.85 ? '#6fa9a2' : '#5f9a95', [[x, y - 9], [x + 9.4, y], [x, y + 9], [x - 9.4, y]]);
    poly(c, 'rgba(255,255,255,0.14)', [[x, y - 9], [x + 9.4, y], [x - 9.4, y]]);
  }
  const sh = c.createLinearGradient(0, HF, 0, HF + 22);
  sh.addColorStop(0, 'rgba(60,36,40,0.4)');
  sh.addColorStop(1, 'rgba(60,36,40,0)');
  c.fillStyle = sh;
  c.fillRect(HX0, HF, HX1 - HX0, 22);
  // 走道地毯
  px(c, RED.dark, HC - 17, HF + 14, 34, HB - HF);
  px(c, RED.base, HC - 15, HF + 14, 30, HB - HF);
  for (const x of [HC - 13, HC + 11.6]) px(c, BRASS.light, x, HF + 16, 1.4, HB - HF);
  for (let y = HF + 26; y < HB; y += 15) poly(c, BRASS.base, [[HC, y - 4], [HC + 5, y], [HC, y + 4], [HC - 5, y]]);
  c.restore();
  // 兩邊的鐵柱、正面橫梁和招牌
  for (const x of [HX0 - 2, HX1 - 10]) {
    column(c, VERDI, x + 1, HR, 10, HB - HR + 2);
    for (const y of [HR + 34, HF - 4]) beam(c, BRASS, x, y, 12, 4);
    beam(c, BRASS, x - 2, HB - 5, 16, 8);
  }
  beam(c, VERDI, HX0 - 6, HR - 5, HX1 - HX0 + 12, 12);
  rivets(c, VERDI.deep, HX0, HX1, HR + 1, 10);
  signPlate(c, '候船大廳', HC, HR + 1, 66);
}

const TX0 = SP.tower.x0 * T;
const TX1 = SP.tower.x1 * T;
const TF = SP.tower.floor * T;
const TB = SP.tower.y1 * T;
const TC = (TX0 + TX1) / 2;
const CY = SP.clock.y * T;
const UX0 = TC - 58;
const UX1 = TC + 58;
const TR = 240; // 一樓屋簷
function paintTower(c: C): void {
  const rand = seeded(929);
  // 塔頂：銅綠圓頂、尖塔
  const top = 88;
  column(c, BRASS, TC - 1.5, 10, 3, 30);
  ell(c, TC, 12, 3.4, 3.4, BRASS.light);
  ell(c, TC, 27, 4.4, 2.2, BRASS.base);
  poly(c, VERDI.dark, [[TC - 10, 52], [TC, 30], [TC + 10, 52]]);
  poly(c, VERDI.light, [[TC - 8, 52], [TC, 32], [TC - 2, 52]]);
  c.save();
  c.beginPath();
  c.moveTo(TC - 60, top);
  c.bezierCurveTo(TC - 60, top - 26, TC - 34, top - 40, TC - 10, top - 42);
  c.lineTo(TC + 10, top - 42);
  c.bezierCurveTo(TC + 34, top - 40, TC + 60, top - 26, TC + 60, top);
  c.closePath();
  c.fillStyle = VERDI.base;
  c.fill();
  c.clip();
  ell(c, TC - 26, top - 16, 30, 40, VERDI.light);
  ell(c, TC - 32, top - 18, 12, 24, VERDI.hi);
  ell(c, TC + 56, top, 34, 46, VERDI.dark);
  for (const k of [-0.92, -0.62, -0.3, 0, 0.3, 0.62, 0.92]) curve(c, 'rgba(30,80,84,0.6)', 1.2, TC + k * 9, top - 42, TC + k * 60, top - 34, TC + k * 60, top + 2);
  for (const y of [top - 28, top - 14]) px(c, 'rgba(30,80,84,0.35)', TC - 60, y, 120, 1);
  c.restore();
  // 圓頂上的小圓窗
  for (const dx of [-30, 30]) {
    ell(c, TC + dx, top - 14, 8, 8, BRASS.dark);
    ell(c, TC + dx, top - 14, 6.6, 6.6, BRASS.light);
    ell(c, TC + dx, top - 14, 5, 5, '#ffe7a6');
    px(c, BRASS.dark, TC + dx - 0.5, top - 19, 1, 10);
    px(c, BRASS.dark, TC + dx - 5, top - 14.5, 10, 1);
  }
  // 塔身
  bricks(c, UX0, top, UX1 - UX0, TR - top, rand);
  px(c, 'rgba(60,24,36,0.28)', UX1 - 26, top, 26, TR - top);
  px(c, 'rgba(255,210,170,0.12)', UX0 + 10, top, 14, TR - top);
  for (const x of [UX0 - 3, UX1 - 9]) {
    column(c, IRON, x, top, 12, TR - top);
    for (let y = top + 6; y < TR; y += 12) { px(c, IRON.hi, x + 3, y, 1.4, 1.4); px(c, IRON.deep, x + 8, y, 1.4, 1.4); }
  }
  beam(c, BRASS, UX0 - 8, top - 4, UX1 - UX0 + 16, 9);
  for (let x = UX0 - 4; x < UX1 + 4; x += 9) px(c, BRASS.deep, x, top + 5, 4, 4);
  beam(c, IRON, UX0 - 4, 196, UX1 - UX0 + 8, 6);
  rivets(c, IRON.hi, UX0, UX1, 198, 9);
  // 鐘面下的三扇亮窗
  for (const dx of [-32, -8, 16]) archWindow(c, TC + dx, 206, 16, 26, BRASS, ['#fff0b4', '#f3b45c']);
  // 鐘面
  for (const [r, col] of [[46, BRASS.deep], [44.6, BRASS.base], [43, BRASS.light], [39.6, BRASS.dark], [38, '#fff6da']] as const) ell(c, TC, CY, r, r, col);
  ell(c, TC, CY, 38, 38, '#fbeecb');
  ell(c, TC - 3, CY - 4, 33, 32, '#fffaea');
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    line(c, IRON.deep, i % 3 ? 1.6 : 3.2, [[TC + Math.cos(a) * (i % 3 ? 33 : 29.5), CY + Math.sin(a) * (i % 3 ? 33 : 29.5)], [TC + Math.cos(a) * 36, CY + Math.sin(a) * 36]]);
    ell(c, TC + Math.cos(a + 0.26) * 41.3, CY + Math.sin(a + 0.26) * 41.3, 1.1, 1.1, BRASS.deep);
  }
  // 一樓：兩側的斜屋頂
  for (const s of [-1, 1] as const) {
    const o = s < 0 ? TX0 - 7 : TX1 + 7;
    const i = s < 0 ? UX0 + 2 : UX1 - 2;
    poly(c, VERDI.deep, [[o, TR + 4], [i, TR - 34], [i, TR + 4]]);
    poly(c, s < 0 ? VERDI.light : VERDI.dark, [[o + s * -3, TR + 2], [i, TR - 32], [i, TR + 2]]);
    for (let k = 1; k < 5; k += 1) line(c, VERDI.deep, 1, [[i, TR - 32 + k * 2], [o + ((i - o) * k) / 5, TR + 2]]);
  }
  // 咖啡館後牆：磚牆、銅管
  bricks(c, TX0 + 4, TR, TX1 - TX0 - 8, TF - TR, rand, { ...BRICK, base: '#9a5a50', light: '#b3705e' });
  px(c, 'rgba(50,20,34,0.25)', TX0 + 4, TR, TX1 - TX0 - 8, 16);
  // 吧台後的層架、杯子
  px(c, WOOD.deep, TC - 34, TF - 42, 68, 42);
  px(c, WOOD.dark, TC - 32, TF - 40, 64, 38);
  for (const y of [TF - 29, TF - 16]) beam(c, WOOD, TC - 33, y, 66, 3);
  for (let i = 0; i < 11; i += 1) {
    const col = [CREAM, TEAL, COPPER, BRASS][i % 4]!;
    px(c, col.base, TC - 30 + i * 5.6, TF - 36 + (i % 3), 4, 7 - (i % 3));
    px(c, col.hi, TC - 30 + i * 5.6, TF - 36 + (i % 3), 1.2, 7 - (i % 3));
    px(c, col.dark, TC - 30 + i * 5.6, TF - 22, 4.2, 6);
    px(c, col.light, TC - 30 + i * 5.6, TF - 22, 1.4, 6);
  }
  // 地板：人字木
  c.save();
  c.beginPath();
  c.rect(TX0 + 4, TF, TX1 - TX0 - 8, TB - TF + 3);
  c.clip();
  px(c, WOOD.dark, TX0, TF, TX1 - TX0, TB - TF + 3);
  for (let y = TF - 12; y < TB + 14; y += 7) for (let x = TX0; x < TX1; x += 24) {
    const k = rand();
    const col = k < 0.3 ? '#c18c58' : k < 0.7 ? '#b57e4d' : '#a87245';
    poly(c, col, [[x, y], [x + 12, y + 7], [x + 12, y + 13.2], [x, y + 6.2]]);
    poly(c, k < 0.5 ? '#c99563' : '#b07a4a', [[x + 24, y], [x + 12, y + 7], [x + 12, y + 13.2], [x + 24, y + 6.2]]);
  }
  const sh = c.createLinearGradient(0, TF, 0, TF + 20);
  sh.addColorStop(0, 'rgba(50,24,30,0.45)');
  sh.addColorStop(1, 'rgba(50,24,30,0)');
  c.fillStyle = sh;
  c.fillRect(TX0, TF, TX1 - TX0, 20);
  c.restore();
  // 鐵柱、正面橫梁、招牌
  for (const x of [TX0 - 2, TX1 - 10]) {
    column(c, IRON, x + 1, TR, 10, TB - TR + 2);
    beam(c, BRASS, x, TR + 30, 12, 4);
    beam(c, BRASS, x - 2, TB - 5, 16, 8);
  }
  beam(c, COPPER, TX0 - 6, TR - 2, TX1 - TX0 + 12, 11);
  rivets(c, COPPER.deep, TX0, TX1, TR + 3, 10);
  signPlate(c, '齒輪咖啡館', TC, TR + 4, 74);
}

// 告示板：一行行翻牌
const BOARD: [string, string][] = [['06:10', '雲上燈塔'], ['09:45', '暖風群島'], ['13:20', '北極星站'], ['18:05', '月背港'], ['??:??', '台北']];
function drawHallBoard(c: C, d: DrawCtx): void {
  const flip = d.seconds / 5;
  for (let k = 0; k < 3; k += 1) {
    const f = flip + k * 0.12;
    const row = BOARD[(Math.floor(f) + k) % BOARD.length]!;
    const y = HR + 29 + k * 9.4;
    const turning = f % 1 < 0.05;
    px(c, '#2b394a', HC - 38, y - 4, 76, 8.4);
    px(c, '#151d28', HC - 38, y, 76, 0.7);
    if (turning) continue;
    text(c, row[0], HC - 35, y + 0.6, '#ffd98a', `800 6px ${FONT_TC}`, 'left');
    text(c, row[1], HC + 35, y + 0.6, '#f4efe0', `800 6px ${FONT_TC}`, 'right');
  }
  // 暖爐的火
  const fl = 0.7 + Math.sin(d.seconds * 9) * 0.15 + Math.sin(d.seconds * 5.3) * 0.15;
  px(c, '#c8502c', HC - 6, HF - 12, 12, 7);
  ell(c, HC, HF - 7, 4.6, 3.6 * fl, '#ff9c3c');
  ell(c, HC + 0.4, HF - 6.4, 2.6, 2.2 * fl, '#ffe08a');
  for (const x of [-3, 0, 3]) px(c, IRON.deep, HC + x - 0.4, HF - 12, 0.9, 7);
}
function drawClock(c: C, d: DrawCtx): void {
  // 台灣時間
  const m = eventNow().getTime() / 60000 + 480;
  const hand = (a: number, l: number, w: number, color: string) => line(c, color, w, [[TC - Math.cos(a) * l * 0.2, CY - Math.sin(a) * l * 0.2], [TC + Math.cos(a) * l, CY + Math.sin(a) * l]]);
  if (d.night) ell(c, TC, CY, 37, 37, 'rgba(255,226,140,0.55)');
  // 鐘面中間露出來的小齒輪
  gear(c, TC - 9, CY + 10, 9.5, 10, d.seconds * 0.4, BRASS, 4);
  gear(c, TC + 7.6, CY + 13, 7.6, 8, -d.seconds * 0.5 + 0.2, COPPER, 4);
  hand((((m / 60) % 12) / 12) * Math.PI * 2 - Math.PI / 2, 20, 4, IRON.deep);
  hand(((m % 60) / 60) * Math.PI * 2 - Math.PI / 2, 30, 2.6, IRON.deep);
  hand((((m * 60) % 60) / 60) * Math.PI * 2 - Math.PI / 2, 32, 0.9, RED.base);
  ell(c, TC, CY, 3, 3, BRASS.deep);
  ell(c, TC - 0.5, CY - 0.5, 1.8, 1.8, BRASS.hi);
}
// 塔外兩側咬著轉的大齒輪、咖啡館牆上的齒輪組
function drawTowerGears(c: C, d: DrawCtx): void {
  const s = d.seconds * 0.35;
  gear(c, UX0 - 13, 176, 24, 16, s, BRASS, 6);
  gear(c, UX0 - 31, 208, 14, 10, -s * 1.6 + 0.12, COPPER, 5);
  gear(c, UX1 + 14, 184, 21, 14, -s * 1.1, COPPER, 6);
  gear(c, UX1 + 25, 212, 13, 9, s * 1.7 + 0.2, BRASS, 5);
}
function drawCafeWall(c: C, d: DrawCtx): void {
  const s = d.seconds * 0.4;
  gear(c, TX0 + 34, TF - 30, 20, 14, s, BRASS, 5);
  gear(c, TX0 + 57, TF - 46, 9.6, 8, -s * 1.75 + 0.2, COPPER, 4);
  gear(c, TX1 - 35, TF - 32, 19, 14, -s, COPPER, 5);
  gear(c, TX1 - 57, TF - 47, 9.6, 8, s * 1.75, BRASS, 4);
  pipe(c, COPPER, 3, [[TX0 + 13, TF - 2], [TX0 + 13, TF - 48]]);
  pipe(c, COPPER, 3, [[TX1 - 13, TF - 2], [TX1 - 13, TF - 48]]);
  // 蒸汽咖啡機和店員
  c.drawImage(getAvatarFrame(lookColors(3, 4, { body: 1 }), 'down', 'idle'), TC + 8, TF - 14);
  px(c, WOOD.deep, TC - 33, TF + 3, 66, 14);
  px(c, WOOD.base, TC - 32, TF + 4, 64, 11);
  for (let x = TC - 30; x < TC + 28; x += 12.6) px(c, WOOD.dark, x, TF + 6, 10, 8);
  beam(c, BRASS, TC - 35, TF, 70, 4);
  column(c, COPPER, TC - 25, TF - 17, 18, 17);
  ell(c, TC - 16, TF - 17, 9, 4, COPPER.light);
  ell(c, TC - 18, TF - 18, 4, 1.6, COPPER.hi);
  px(c, BRASS.light, TC - 17, TF - 26, 2, 7);
  ell(c, TC - 16, TF - 9, 3, 3, CREAM.hi);
  line(c, RED.base, 0.8, [[TC - 16, TF - 9], [TC - 14.4 + Math.sin(d.seconds * 3), TF - 10.6]]);
  for (const x of [-4, 1]) { px(c, CREAM.hi, TC + x, TF - 4, 3.6, 4); px(c, CREAM.dark, TC + x + 2.8, TF - 4, 0.8, 4); }
  steam(c, TC - 16, TF - 26, d.seconds, 0.3, 0.6);
}

// ═══════════════════ 飛空艇 ═══════════════════
// 氣囊：分段明暗、縱向接縫、橫向骨架、一條腰帶
function balloon(c: C, cx: number, cy: number, rx: number, ry: number, p: Pal, band: Pal): void {
  const path = () => {
    c.beginPath();
    c.moveTo(cx - rx, cy);
    c.bezierCurveTo(cx - rx, cy - ry * 0.82, cx - rx * 0.62, cy - ry, cx - rx * 0.12, cy - ry);
    c.bezierCurveTo(cx + rx * 0.45, cy - ry, cx + rx * 0.82, cy - ry * 0.56, cx + rx, cy);
    c.bezierCurveTo(cx + rx * 0.82, cy + ry * 0.56, cx + rx * 0.45, cy + ry, cx - rx * 0.12, cy + ry);
    c.bezierCurveTo(cx - rx * 0.62, cy + ry, cx - rx, cy + ry * 0.82, cx - rx, cy);
    c.closePath();
  };
  c.save();
  path();
  c.fillStyle = p.deep;
  c.fill();
  c.clip();
  ell(c, cx - rx * 0.05, cy - ry * 0.18, rx * 1.02, ry * 0.98, p.dark);
  ell(c, cx - rx * 0.07, cy - ry * 0.36, rx, ry * 0.9, p.base);
  ell(c, cx - rx * 0.12, cy - ry * 0.56, rx * 0.88, ry * 0.62, p.light);
  ell(c, cx - rx * 0.2, cy - ry * 0.72, rx * 0.6, ry * 0.2, p.hi);
  // 腰帶：兩條曲線之間
  const arc = (k: number, color: string, w: number) => curve(c, color, w, cx - rx, cy, cx, cy + ry * 2 * k, cx + rx, cy);
  arc(0.16, band.deep, ry * 0.3);
  arc(0.15, band.base, ry * 0.25);
  arc(0.09, band.light, ry * 0.07);
  arc(-0.02, BRASS.light, Math.max(0.8, ry * 0.03));
  arc(0.32, BRASS.base, Math.max(0.8, ry * 0.03));
  for (const k of [-0.78, -0.42, 0.6, 0.84]) arc(k, 'rgba(70,44,44,0.22)', Math.max(0.6, ry * 0.016));
  for (const k of [-0.74, -0.48, -0.22, 0.04, 0.3, 0.54, 0.76]) {
    c.strokeStyle = 'rgba(70,44,44,0.26)';
    c.lineWidth = Math.max(0.6, ry * 0.018);
    c.beginPath();
    c.ellipse(cx + k * rx, cy, Math.abs(k + 0.1) * rx * 0.14 + 0.5, ry, 0, k < -0.1 ? Math.PI / 2 : -Math.PI / 2, k < -0.1 ? Math.PI * 1.5 : Math.PI / 2);
    c.stroke();
  }
  c.restore();
  // 機鼻的黃銅帽
  ell(c, cx - rx + ry * 0.05, cy, ry * 0.09, ry * 0.2, BRASS.dark);
  ell(c, cx - rx + ry * 0.03, cy - ry * 0.03, ry * 0.06, ry * 0.13, BRASS.hi);
}
function fins(c: C, cx: number, cy: number, rx: number, ry: number, p: Pal): void {
  poly(c, p.dark, [[cx + rx * 0.62, cy - ry * 0.5], [cx + rx * 0.98, cy - ry * 1.02], [cx + rx * 1.06, cy - ry * 0.94], [cx + rx * 0.98, cy]]);
  poly(c, p.light, [[cx + rx * 0.66, cy - ry * 0.5], [cx + rx * 0.97, cy - ry * 0.94], [cx + rx * 0.93, cy - ry * 0.1]]);
  poly(c, p.deep, [[cx + rx * 0.62, cy + ry * 0.5], [cx + rx * 0.98, cy + ry * 0.96], [cx + rx * 1.06, cy + ry * 0.88], [cx + rx * 0.98, cy]]);
  poly(c, p.dark, [[cx + rx * 0.68, cy + ry * 0.46], [cx + rx * 0.97, cy + ry * 0.86], [cx + rx * 0.95, cy + ry * 0.1]]);
}
// 側面看的螺旋槳：葉片快轉成一片淡影，偶爾閃一下
function propeller(c: C, x: number, y: number, r: number, s: number, speed = 9): void {
  ell(c, x, y, r * 0.16 + 0.6, r, 'rgba(255,244,214,0.3)');
  const k = Math.sin(s * speed);
  poly(c, BRASS.dark, [[x - 1, y], [x + 1.4, y], [x + k * 1.2 + 1.4, y - r * Math.abs(k)], [x + k * 1.2 - 1, y - r * Math.abs(k)]]);
  poly(c, BRASS.light, [[x - 1, y], [x + 1.4, y], [x - k * 1.2 + 1.4, y + r * Math.abs(k)], [x - k * 1.2 - 1, y + r * Math.abs(k)]]);
  ell(c, x, y, r * 0.16 + 0.8, r * 0.2 + 0.4, BRASS.base);
}

const BL = { x: SP.balloon.x * T, y: SP.balloon.y * T, rx: SP.balloon.rx * T, ry: SP.balloon.ry * T };
const DX0 = SP.deck.x0 * T;
const DX1 = SP.deck.x1 * T;
const DY0 = SP.deck.y0 * T;
const DY1 = SP.deck.y1 * T;
const GX0 = SP.gang.x0 * T;
const GX1 = SP.gang.x1 * T;
const NACELLES = [-62, 60];
function paintShip(c: C): void {
  // 尾舵
  poly(c, RED.deep, [[DX1 - 8, DY0 + 16], [894, DY0 - 6], [894, DY1 + 24], [DX1 - 4, DY1 + 16]]);
  poly(c, RED.base, [[DX1 - 6, DY0 + 18], [891, DY0 - 2], [891, DY1 + 16], [DX1 - 4, DY1 + 10]]);
  for (let y = DY0 + 12; y < DY1 + 14; y += 12) px(c, RED.dark, DX1 - 2, y, 20, 1.2);
  // 船身：從甲板邊往下收的木殼
  const hull: [number, number][] = [[DX0 - 16, DY0 + 26], [DX0 + 14, DY1 - 2], [DX1 + 4, DY1 - 2], [DX1 - 12, DY1 + 42], [DX0 + 58, DY1 + 42], [DX0 + 14, DY1 + 26]];
  c.save();
  c.beginPath();
  hull.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = WOOD.base;
  c.fill();
  c.clip();
  for (let k = 0; k < 7; k += 1) {
    px(c, [WOOD.light, WOOD.base, WOOD.base, '#99683f', '#8a5b3a', WOOD.dark, '#694331'][k]!, DX0 - 20, DY1 + k * 6.4, 320, 6);
    px(c, WOOD.deep, DX0 - 20, DY1 + 5.6 + k * 6.4, 320, 0.9);
  }
  px(c, TEAL.dark, DX0 - 20, DY1 + 12, 320, 14);
  px(c, TEAL.base, DX0 - 20, DY1 + 13, 320, 11);
  px(c, BRASS.light, DX0 - 20, DY1 + 11, 320, 1.6);
  px(c, BRASS.dark, DX0 - 20, DY1 + 25, 320, 1.6);
  poly(c, WOOD.hi, [[DX0 - 16, DY0 + 26], [DX0 + 14, DY1 - 2], [DX0 + 22, DY1 - 2], [DX0 + 18, DY1 + 28]]);
  poly(c, 'rgba(30,14,26,0.28)', [[DX0, DY1 + 28], [DX1 + 10, DY1 + 28], [DX1, DY1 + 44], [DX0, DY1 + 44]]);
  c.restore();
  for (let x = DX0 + 34; x < DX1 - 10; x += 27) {
    if (x > GX0 - 12 && x < GX1 + 12) continue;
    ell(c, x, DY1 + 18.4, 6, 6, BRASS.dark);
    ell(c, x, DY1 + 18.4, 5, 5, BRASS.light);
    ell(c, x, DY1 + 18.4, 3.6, 3.6, '#ffe3a0');
    ell(c, x - 1, DY1 + 17.2, 1.4, 1.1, '#fffbe8');
  }
  text(c, '晨星號', DX0 + 200, DY1 + 33.4, BRASS.light, `900 8px ${FONT_TC}`);
  // 甲板：船頭尖、船尾平
  const deck: [number, number][] = [[DX0 - 16, DY0 + 25], [DX0 + 12, DY0], [DX1 + 4, DY0], [DX1 + 4, DY1], [DX0 + 12, DY1]];
  poly(c, WOOD.deep, deck.map(([x, y]) => [x, y + 1.5]));
  c.save();
  c.beginPath();
  deck.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  const rand = seeded(313);
  px(c, '#b98a5a', DX0 - 20, DY0, 320, DY1 - DY0);
  for (let y = DY0; y < DY1; y += 6) {
    for (let x = DX0 - 20 - rand() * 40; x < DX1 + 8; x += 48) {
      px(c, ['#dcb27c', '#d4a872', '#cb9d67', '#d9ae78'][Math.floor(rand() * 4)]!, x, y, 47, 5.2);
      px(c, 'rgba(110,70,44,0.6)', x + 1.5, y + 2, 1, 1);
      px(c, 'rgba(110,70,44,0.6)', x + 44, y + 2, 1, 1);
    }
  }
  px(c, 'rgba(60,36,40,0.22)', DX0 - 20, DY0, 320, 5);
  // 氣囊落在甲板上的淡影
  ell(c, BL.x, (DY0 + DY1) / 2, 130, 20, 'rgba(70,50,70,0.13)');
  c.restore();
  beam(c, BRASS, DX0 + 11, DY1 - 1.5, DX1 - DX0 - 6, 3.4);
  // 後欄杆
  rail(c, DX0 + 12, DX1 + 3, DY0 + 1);
  // 船艙
  const x0 = SP.cabin.x0 * T;
  const x1 = SP.cabin.x1 * T;
  const by = SP.cabin.line * T;
  px(c, 'rgba(60,36,40,0.3)', x0 - 3, by, x1 - x0 + 6, 3);
  px(c, WOOD.dark, x0, by - 32, x1 - x0, 32);
  for (let x = x0 + 1; x < x1 - 2; x += 6) px(c, WOOD.base, x, by - 32, 5, 31);
  beam(c, COPPER, x0 - 4, by - 38, x1 - x0 + 8, 8);
  ell(c, (x0 + x1) / 2, by - 38, (x1 - x0) / 2, 5, COPPER.base);
  ell(c, (x0 + x1) / 2 - 6, by - 40, (x1 - x0) / 3.4, 2, COPPER.light);
  px(c, WOOD.deep, x0 + 5, by - 23, 14, 23);
  px(c, TEAL.base, x0 + 6, by - 22, 12, 22);
  px(c, TEAL.light, x0 + 6, by - 22, 2, 22);
  ell(c, x0 + 12, by - 16, 3.4, 3.4, BRASS.light);
  ell(c, x0 + 12, by - 16, 2.4, 2.4, '#ffe3a0');
  px(c, BRASS.hi, x0 + 15.4, by - 10, 1.4, 1.8);
  px(c, BRASS.dark, x0 + 25, by - 23, 28, 13);
  px(c, '#ffe3a0', x0 + 26.4, by - 21.6, 25.2, 10);
  for (const dx of [34, 42.6]) px(c, BRASS.dark, x0 + dx, by - 22, 1.4, 11);
  // 舷梯
  px(c, WOOD.deep, GX0 - 1, DY1, GX1 - GX0 + 2, Q.y0 - DY1 + 6);
  for (let y = DY1; y < Q.y0 + 5; y += 6) {
    px(c, (y / 6) % 2 < 1 ? '#d9ae78' : '#cb9d67', GX0, y, GX1 - GX0, 5.2);
    px(c, 'rgba(255,240,210,0.4)', GX0, y, GX1 - GX0, 0.9);
  }
}
function rail(c: C, x0: number, x1: number, y: number): void {
  for (let x = x0; x <= x1 + 1; x += 13) {
    px(c, BRASS.dark, x, y - 11, 2.2, 12);
    px(c, BRASS.hi, x, y - 11, 0.8, 12);
    ell(c, x + 1.1, y - 12, 1.9, 1.9, BRASS.light);
  }
  beam(c, BRASS, x0, y - 9.6, x1 - x0 + 2, 2.2);
  px(c, BRASS.dark, x0, y - 4.6, x1 - x0 + 2, 1.1);
}
function paintBalloon(c: C): void {
  // 吊索：從氣囊的腰接到甲板前後兩側
  for (const k of [-0.68, -0.44, -0.2, 0.06, 0.3, 0.54]) {
    const y = BL.y + BL.ry * Math.sqrt(1 - k * k) * 0.86;
    const x = BL.x + k * BL.rx;
    line(c, IRON.deep, 1, [[x, y], [BL.x + k * 200 + 3, DY0 - 8]]);
    line(c, 'rgba(255,240,200,0.4)', 0.5, [[x - 0.6, y], [BL.x + k * 200 + 2.4, DY0 - 8]]);
  }
  fins(c, BL.x, BL.y, BL.rx * 0.98, BL.ry, RED);
  balloon(c, BL.x, BL.y, BL.rx, BL.ry, CREAM, TEAL);
  // 徽章：齒輪裡一顆星
  gear(c, BL.x - 22, BL.y - 26, 21, 14, 0, BRASS, 5);
  ell(c, BL.x - 22, BL.y - 26, 15, 15, TEAL.dark);
  const star: [number, number][] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 4.4 : 13;
    return [BL.x - 22 + Math.cos(a) * r, BL.y - 26 + Math.sin(a) * r];
  });
  poly(c, BRASS.hi, star);
  // 兩具吊在氣囊下的引擎
  for (const dx of NACELLES) {
    const x = BL.x + dx;
    const y = BL.y + BL.ry + 12;
    line(c, IRON.dark, 2, [[x - 8, y - 6], [x - 5, y - 20]]);
    line(c, IRON.dark, 2, [[x + 8, y - 6], [x + 5, y - 20]]);
    px(c, COPPER.dark, x - 16, y - 7, 32, 14);
    beam(c, COPPER, x - 15, y - 7, 30, 13);
    ell(c, x - 15, y - 0.4, 4, 6.8, COPPER.light);
    px(c, BRASS.light, x + 6, y - 7, 2, 13);
    px(c, BRASS.light, x - 6, y - 7, 2, 13);
    px(c, IRON.deep, x - 2, y - 13, 3, 6);
  }
}
function drawShipMoving(c: C, d: DrawCtx): void {
  for (const [i, dx] of NACELLES.entries()) {
    propeller(c, BL.x + dx + 19, BL.y + BL.ry + 12, 15, d.seconds + i, 3.2);
    steam(c, BL.x + dx - 1, BL.y + BL.ry - 2, d.seconds, i * 0.4, 0.45, 0.45, 10);
  }
}
// 甲板前面的欄杆（人在它後面）、船頭的舵輪
function drawDeckFront(c: C): void {
  rail(c, DX0 + 12, GX0 - 4, DY1 + 2);
  rail(c, GX1 + 1, DX1 + 2, DY1 + 2);
  for (const x of [GX0 - 2, GX1]) {
    line(c, WOOD.dark, 1.6, [[x + 1, DY1 - 8], [x + 1, Q.y0 - 7]]);
    px(c, BRASS.base, x, Q.y0 - 10, 2.6, 15);
    ell(c, x + 1.3, Q.y0 - 11, 2.2, 2.2, BRASS.hi);
  }
}
const HELM = { x: 38, y: 19.2 };
function drawHelm(c: C, d: DrawCtx): void {
  const x = HELM.x * T;
  const y = HELM.y * T;
  ell(c, x, y, 7, 2.2, 'rgba(60,36,40,0.35)');
  column(c, WOOD, x - 3, y - 14, 6, 14);
  beam(c, BRASS, x - 5, y - 2, 10, 3);
  const a = Math.sin(d.seconds * 0.5) * 0.5;
  for (let i = 0; i < 8; i += 1) line(c, WOOD.dark, 1.8, [[x, y - 18], [x + Math.cos(a + (i / 8) * Math.PI * 2) * 11.5, y - 18 + Math.sin(a + (i / 8) * Math.PI * 2) * 11.5]]);
  for (const [r, col, w] of [[8, WOOD.deep, 3.6], [8, WOOD.light, 2]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y - 18, r, 0, Math.PI * 2);
    c.stroke();
  }
  ell(c, x, y - 18, 2.4, 2.4, BRASS.hi);
}

// 遠遠飛過的小飛空艇（tone 決定顏色）
const TONES: [Pal, Pal][] = [[RED, CREAM], [BRASS, TEAL], [VERDI, BRASS], [CREAM, RED]];
function smallShip(c: C, x: number, y: number, z: number, tone: number, dir: 1 | -1, s: number, night: boolean): void {
  c.save();
  c.translate(x, y + Math.sin(s * 0.7 + tone) * 2);
  c.scale(-dir * z, z);
  const [p, b] = TONES[tone % TONES.length]!;
  c.drawImage(cached(`sp-small-${tone}`, 116, 62, (o) => {
    o.translate(52, 24);
    for (const k of [-18, -6, 6, 18]) line(o, IRON.deep, 0.7, [[k, 14], [k * 0.7, 29]]);
    fins(o, 0, 0, 44, 18, b);
    balloon(o, 0, 0, 46, 19, p, b);
    poly(o, WOOD.deep, [[-19, 27], [19, 27], [15, 36], [-13, 36]]);
    poly(o, WOOD.light, [[-18, 27], [18, 27], [16.6, 30.4], [-16, 30.4]]);
    for (let k = -11; k < 14; k += 6) px(o, '#ffe3a0', k, 31.6, 2.8, 2.4);
  }), -52, -24, 116, 62);
  propeller(c, 21, 32, 7, s, 6);
  if (night) ell(c, 0, 33, 16, 4, 'rgba(255,220,130,0.35)');
  c.restore();
}
const FLIGHT_LINES = [
  { cycle: 95, phase: 0.1, y: 84, z: 0.8, tone: 0, dir: 1 },
  { cycle: 130, phase: 0.55, y: 40, z: 0.5, tone: 1, dir: -1 },
  { cycle: 160, phase: 0.8, y: 232, z: 0.42, tone: 2, dir: 1 },
] as const;
const STARS = (() => {
  const rand = seeded(77);
  return Array.from({ length: 90 }, () => [rand() * W, Math.pow(rand(), 1.5) * 260, 0.6 + rand() * 1.1, rand() * 6] as const);
})();
function drawStars(c: C, d: DrawCtx): void {
  if (!d.night) return;
  for (const [x, y, z, p] of STARS) {
    c.globalAlpha = 0.65 + Math.sin(d.seconds * 1.4 + p) * 0.35;
    px(c, '#ffffff', x - z, y - z * 0.35, z * 2, z * 0.7);
    px(c, '#ffffff', x - z * 0.35, y - z, z * 0.7, z * 2);
  }
  c.globalAlpha = 1;
}
function drawFlyers(c: C, d: DrawCtx): void {
  // 真的時間，大家看到的一樣
  const s = eventNow().getTime() / 1000;
  for (const f of FLIGHT_LINES) {
    const t = (s / f.cycle + f.phase) % 1;
    const x = f.dir > 0 ? -90 + t * (W + 180) : W + 90 - t * (W + 180);
    smallShip(c, x, f.y + Math.sin(t * Math.PI * 2) * 10, f.z, f.tone, f.dir, d.seconds, d.night);
  }
}
// 接駁小艇：停在東南角，輕輕上下飄
const FX = SP.ferry.x * T;
const FY = SP.ferry.line * T;
function drawFerry(c: C, d: DrawCtx): void {
  const bob = Math.sin(d.seconds * 0.9) * 1.8;
  c.save();
  c.translate(0, bob);
  layer(c, 'sp-ferry', FX - 76, FY - 156, 152, 190, (o) => {
    for (const k of [-30, -12, 8, 28]) line(o, IRON.deep, 1.1, [[FX + k, FY - 62], [FX + k * 0.95, FY - 20]]);
    fins(o, FX, FY - 92, 60, 40, TEAL);
    balloon(o, FX, FY - 92, 62, 42, RED, CREAM);
    // 船艙：小木船＋雨棚
    poly(o, WOOD.deep, [[FX - 46, FY - 14], [FX + 42, FY - 14], [FX + 34, FY + 14], [FX - 30, FY + 14]]);
    poly(o, WOOD.light, [[FX - 44, FY - 13], [FX + 40, FY - 13], [FX + 38, FY - 5], [FX - 40, FY - 5]]);
    poly(o, WOOD.base, [[FX - 40, FY - 5], [FX + 38, FY - 5], [FX + 35, FY + 4], [FX - 35, FY + 4]]);
    poly(o, WOOD.dark, [[FX - 35, FY + 4], [FX + 35, FY + 4], [FX + 32, FY + 12], [FX - 29, FY + 12]]);
    beam(o, BRASS, FX - 47, FY - 17, 90, 4);
    for (const x of [-34, 30]) column(o, BRASS, FX + x, FY - 44, 3, 28);
    for (let k = 0; k < 9; k += 1) poly(o, k % 2 ? CREAM.light : RED.light, [[FX - 42 + k * 9, FY - 46], [FX - 33 + k * 9, FY - 46], [FX - 33 + k * 9, FY - 37], [FX - 37.5 + k * 9, FY - 34.5], [FX - 42 + k * 9, FY - 37]]);
    beam(o, BRASS, FX - 44, FY - 49, 84, 3.4);
    px(o, WOOD.dark, FX - 28, FY - 24, 54, 8);
    beam(o, RED, FX - 28, FY - 26, 54, 4);
    text(o, '回台北', FX - 2, FY + 0.2, CREAM.hi, `900 8px ${FONT_TC}`);
  });
  propeller(c, FX + 48, FY - 2, 14, d.seconds, 5);
  c.drawImage(getAvatarFrame(lookColors(0, 1, { body: 0 }), 'left', 'idle'), FX - 28, FY - 38);
  ell(c, FX + 38, FY - 26, 3.4, 4, d.night ? '#fff0b0' : '#f3d489');
  c.restore();
  // 登船踏板
  px(c, WOOD.deep, Q.bx - 4, SP.ferry.y0 * T - 1, 25, 17);
  for (let x = Q.bx - 3; x < Q.bx + 18; x += 5) px(c, '#d9ae78', x, SP.ferry.y0 * T, 4.2, 14);
}

// ═══════════════════ 平台上的東西 ═══════════════════
type StallKey = keyof typeof SP.stalls;
const STALL: Record<StallKey, { name: string; p: Pal; q: Pal; look: ReturnType<typeof lookColors> }> = {
  bun: { name: '蒸汽包子', p: RED, q: CREAM, look: lookColors(0, 3, { body: 0 }) },
  cookie: { name: '齒輪餅乾', p: BRASS, q: CREAM, look: lookColors(4, 0, { body: 1 }) },
  tea: { name: '鍋爐奶茶', p: TEAL, q: CREAM, look: lookColors(2, 5, { body: 0 }) },
};
function drawStall(c: C, k: StallKey, d: DrawCtx): void {
  const s = d.seconds;
  const cx = Math.round(SP.stalls[k] * T);
  const by = SP.stallLine * T;
  const { name, p, q, look } = STALL[k];
  layer(c, `sp-stall-${k}`, cx - 46, by - 84, 92, 92, (o) => {
    ell(o, cx, by + 1, 40, 4.5, 'rgba(70,46,44,0.35)');
    // 後板、裡面
    px(o, WOOD.deep, cx - 32, by - 50, 64, 50);
    px(o, '#6b4634', cx - 30, by - 48, 60, 34);
    beam(o, WOOD, cx - 29, by - 37, 58, 2.6);
    for (let i = 0; i < 9; i += 1) px(o, [CREAM.base, COPPER.light, TEAL.light][i % 3]!, cx - 27 + i * 6.2, by - 43 + (i % 2), 4, 6 - (i % 2));
    for (const x of [cx - 35, cx + 30]) column(o, BRASS, x, by - 54, 5, 54);
    if (k === 'tea') {
      // 退休的老鍋爐：立在店後面
      column(o, COPPER, cx + 8, by - 72, 22, 44);
      ell(o, cx + 19, by - 72, 11, 7, COPPER.light);
      ell(o, cx + 16, by - 74, 5, 2.6, COPPER.hi);
      for (const y of [by - 66, by - 56]) beam(o, BRASS, cx + 7, y, 24, 2.4);
      column(o, IRON, cx + 17, by - 84, 4, 8);
    }
    // 雨棚：一格格直條，邊緣圓弧
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 ? q : p;
      const x0 = cx - 40 + i * 10;
      poly(o, r.base, [[cx - 32 + i * 8, by - 64], [cx - 24 + i * 8, by - 64], [x0 + 10, by - 48], [x0, by - 48]]);
      poly(o, r.light, [[cx - 32 + i * 8, by - 64], [cx - 24 + i * 8, by - 64], [cx - 24 + i * 8 + 0.8, by - 60], [cx - 32 + i * 8 - 0.8, by - 60]]);
      px(o, r.dark, x0, by - 48, 10, 3);
      ell(o, x0 + 5, by - 45, 5, 3.4, r.base);
    }
    beam(o, BRASS, cx - 34, by - 67, 68, 4);
    // 檯面、招牌
    px(o, WOOD.deep, cx - 36, by - 17, 72, 17);
    for (let i = 0; i < 6; i += 1) px(o, i % 2 ? WOOD.base : '#b57e4d', cx - 35 + i * 11.7, by - 15, 11, 14);
    beam(o, BRASS, cx - 38, by - 20, 76, 4);
    px(o, BRASS.deep, cx - 25, by - 14, 50, 11.4);
    px(o, CREAM.light, cx - 24, by - 13, 48, 9.4);
    text(o, name, cx, by - 7.9, WOOD.deep, `900 7.5px ${FONT_TC}`, 'center', 44);
  });
  // 店員、檯面上的東西
  c.save();
  c.beginPath();
  c.rect(cx - 30, by - 46, 60, 26);
  c.clip();
  c.drawImage(getAvatarFrame(look, 'down', 'idle'), cx - 8, by - 39);
  c.restore();
  if (k === 'bun') {
    for (const [dx, n] of [[-23, 3], [22, 2]] as const) {
      for (let i = 0; i < n; i += 1) {
        px(c, WOOD.dark, cx + dx - 8, by - 25 - i * 5.4, 16, 5);
        px(c, WOOD.hi, cx + dx - 7.4, by - 25 - i * 5.4, 14.8, 3.4);
        px(c, WOOD.base, cx + dx - 7.4, by - 23 - i * 5.4, 14.8, 0.8);
      }
      for (const b of [-4, 1.6]) { ell(c, cx + dx + b + 1, by - 25.6 - (n - 1) * 5.4, 3.4, 2.6, '#e8d8bc'); ell(c, cx + dx + b + 0.6, by - 26.2 - (n - 1) * 5.4, 3, 2.2, '#fffaf0'); }
      steam(c, cx + dx, by - 28 - (n - 1) * 5.4, s, dx * 0.1 + 3, 0.6);
    }
    // 汽笛：每 12 秒響一次噴汽
    column(c, BRASS, cx + 29, by - 78, 5, 14);
    ell(c, cx + 31.5, by - 78, 4, 2, BRASS.hi);
    puff(c, cx + 34, by - 77, 1, s, 12, 0.2);
  } else if (k === 'cookie') {
    for (let i = 0; i < 6; i += 1) {
      const x = cx + (i < 3 ? -29 + i * 7 : 13 + (i - 3) * 7);
      gear(c, x + 1, by - 24, 4.6, 8, i, { hi: '#fff0c8', light: '#f2c987', base: '#dba25a', dark: '#a66c36', deep: '#7a4a28' });
    }
    // 招牌大齒輪餅乾，慢慢轉
    gear(c, cx, by - 72, 12, 10, s * 0.3, { hi: '#fff0c8', light: '#f5d091', base: '#dba25a', dark: '#a66c36', deep: '#7a4a28' }, 5);
  } else {
    for (const dx of [-28, -20, -12]) {
      px(c, CREAM.hi, cx + dx, by - 26, 5, 6);
      px(c, '#c89468', cx + dx, by - 26, 5, 1.8);
      px(c, CREAM.dark, cx + dx + 4, by - 24, 1, 4);
      steam(c, cx + dx + 2, by - 27, s, dx * 0.13 + 5, 0.35);
    }
    // 壓力表
    ell(c, cx + 19, by - 61, 4.6, 4.6, BRASS.dark);
    ell(c, cx + 19, by - 61, 3.6, 3.6, '#fffaea');
    const a = -2.2 + Math.sin(s * 1.7) * 0.5;
    line(c, RED.base, 1, [[cx + 19, by - 61], [cx + 19 + Math.cos(a) * 3, by - 61 + Math.sin(a) * 3]]);
    steam(c, cx + 19, by - 84, s, 0.6, 0.8);
  }
}
// 煤氣燈
const LAMPS: [number, number][] = [[3, 26.8], [20.7, 26.3], [22, 31.6], [32, 31.6], [42.4, 25.8], [53, 26], [3.4, 36.4], [17.4, 36.6], [36.6, 36.6], [46.3, 29.6]];
function drawLamp(c: C, x: number, y: number, night: boolean): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by, 6, 1.8, 'rgba(70,46,44,0.35)');
  beam(c, IRON, cx - 4, by - 4, 8, 4);
  column(c, IRON, cx - 1.6, by - 36, 3.2, 33);
  beam(c, BRASS, cx - 3, by - 20, 6, 2);
  line(c, BRASS.dark, 1.2, [[cx - 6, by - 32], [cx + 6, by - 32]]);
  beam(c, BRASS, cx - 5, by - 38, 10, 2.6);
  poly(c, night ? '#ffe89c' : '#f7edcf', [[cx - 4, by - 38], [cx + 4, by - 38], [cx + 5.4, by - 48], [cx - 5.4, by - 48]]);
  poly(c, night ? '#fffbe0' : '#ffffff', [[cx - 2, by - 38.6], [cx, by - 38.6], [cx - 0.4, by - 47], [cx - 3.2, by - 47]]);
  poly(c, BRASS.dark, [[cx - 7, by - 47.6], [cx + 7, by - 47.6], [cx + 2, by - 53], [cx - 2, by - 53]]);
  poly(c, BRASS.light, [[cx - 6, by - 47.6], [cx, by - 47.6], [cx - 0.4, by - 52.4], [cx - 1.8, by - 52.4]]);
  ell(c, cx, by - 54, 1.6, 1.6, BRASS.hi);
}
// 大廳和鐘塔中間的鍋爐：整個平台的動力
const BOILER = { x: 19, y: 25 };
function drawBoiler(c: C, d: DrawCtx): void {
  const x = BOILER.x * T;
  const y = BOILER.y * T;
  layer(c, 'sp-boiler', x - 34, y - 130, 68, 136, (o) => {
    ell(o, x, y, 26, 4, 'rgba(70,46,44,0.4)');
    pipe(o, COPPER, 5, [[x - 14, y - 74], [x - 14, y - 98], [x - 32, y - 98]]);
    pipe(o, COPPER, 5, [[x + 14, y - 74], [x + 14, y - 88], [x + 32, y - 88]]);
    column(o, BRICK, x - 5, y - 124, 10, 48);
    beam(o, IRON, x - 8, y - 128, 16, 6);
    column(o, COPPER, x - 22, y - 70, 44, 66);
    ell(o, x, y - 70, 22, 12, COPPER.base);
    ell(o, x - 5, y - 73, 13, 6, COPPER.light);
    ell(o, x - 8, y - 75, 6, 2.4, COPPER.hi);
    for (const yy of [y - 64, y - 40, y - 12]) { beam(o, BRASS, x - 23, yy, 46, 4); rivets(o, BRASS.deep, x - 20, x + 20, yy + 1.4, 8); }
    beam(o, IRON, x - 25, y - 6, 50, 7);
    ell(o, x, y - 24, 10, 9, IRON.deep);
    ell(o, x, y - 24, 8.4, 7.4, IRON.base);
  });
  const fl = 0.75 + Math.sin(d.seconds * 8) * 0.12 + Math.sin(d.seconds * 4.7) * 0.13;
  ell(c, x, y - 24, 6.4, 5.6, '#a83c28');
  ell(c, x, y - 22.6, 4.8, 4 * fl, '#ff9238');
  ell(c, x, y - 21.6, 2.6, 2.6 * fl, '#ffe690');
  for (const dx of [-3.6, 0, 3.6]) px(c, IRON.deep, x + dx - 0.5, y - 30, 1, 12);
  ell(c, x, y - 50, 6.4, 6.4, BRASS.dark);
  ell(c, x, y - 50, 5.2, 5.2, '#fffaea');
  const a = -1.9 + Math.sin(d.seconds * 1.1) * 0.7;
  line(c, RED.base, 1.2, [[x, y - 50], [x + Math.cos(a) * 4.4, y - 50 + Math.sin(a) * 4.4]]);
  steam(c, x, y - 128, d.seconds, 0, 1.3, 0.7, 12);
  puff(c, x + 24, y - 60, 1, d.seconds, 9, 0.5);
}
// 繫著飛空艇機鼻的鐵架塔
const MAST = { x: 34.9, y: 25 };
function drawMast(c: C, d: DrawCtx): void {
  const x = MAST.x * T;
  const y = MAST.y * T;
  layer(c, 'sp-mast', x - 18, 96, 44, y - 92, (o) => {
    ell(o, x, y, 15, 3.4, 'rgba(70,46,44,0.4)');
    const w = (yy: number) => 4 + ((yy - 118) / (y - 118)) * 9;
    for (let yy = 124; yy < y - 6; yy += 17) {
      const n = Math.min(y - 3, yy + 17);
      line(o, IRON.dark, 1.8, [[x - w(yy), yy], [x + w(n), n]]);
      line(o, IRON.dark, 1.8, [[x + w(yy), yy], [x - w(n), n]]);
      px(o, IRON.base, x - w(yy), yy, w(yy) * 2, 1.8);
    }
    for (const s of [-1, 1]) {
      line(o, IRON.deep, 4, [[x + s * 4, 118], [x + s * 13, y - 2]]);
      line(o, s < 0 ? IRON.light : IRON.base, 2.4, [[x + s * 4 - 0.4, 118], [x + s * 13 - 0.4, y - 2]]);
    }
    beam(o, IRON, x - 16, y - 5, 32, 6);
    beam(o, BRASS, x - 9, 113, 20, 6);
    column(o, BRASS, x - 2, 100, 4, 14);
    line(o, IRON.deep, 3, [[x + 4, BL.y], [BL.x - BL.rx + 2, BL.y]]);
  });
  ell(c, x, 99, 2.6, 2.6, Math.floor(d.seconds) % 2 ? '#ff7a5a' : RED.dark);
}
// 平台邊的欄杆
function fence(c: C, x0: number, x1: number, y: number): void {
  for (let x = x0; x <= x1; x += 16) {
    column(c, IRON, x, y - 14, 3, 15);
    ell(c, x + 1.5, y - 15, 2.2, 2.2, BRASS.light);
  }
  beam(c, BRASS, x0, y - 12, x1 - x0 + 3, 2.4);
  px(c, IRON.dark, x0, y - 6, x1 - x0 + 3, 1.4);
}
function fenceV(c: C, x: number, y0: number, y1: number): void {
  px(c, BRASS.dark, x, y0 - 12, 3, y1 - y0);
  px(c, BRASS.light, x, y0 - 12, 1.2, y1 - y0);
  for (let y = y0; y <= y1; y += 16) {
    column(c, IRON, x, y - 14, 3, 14);
    ell(c, x + 1.5, y - 15, 2.2, 2.2, BRASS.light);
  }
}
// 平台下面會轉的大齒輪、噴汽
function drawUnder(c: C, d: DrawCtx): void {
  const s = d.seconds * 0.22;
  const y = Q.y1 + 30;
  for (const [x, r, n, dir, p] of [[96, 25, 16, 1, BRASS], [137, 18, 12, -1.34, COPPER], [300, 22, 14, 1.1, COPPER], [340, 20, 13, -1.2, BRASS], [377, 17, 11, 1.4, IRON], [560, 26, 16, -1, BRASS], [602, 18, 12, 1.34, IRON]] as const) gear(c, x, y + (r % 3) - 2, r, n, s * dir, p, 6);
  pipe(c, COPPER, 5, [[172, Q.y1 + 12], [172, Q.y1 + 36], [252, Q.y1 + 36]]);
  pipe(c, VERDI, 5, [[420, Q.y1 + 38], [510, Q.y1 + 38], [510, Q.y1 + 14]]);
  puff(c, 256, Q.y1 + 36, 1, d.seconds, 7, 0.1);
  puff(c, 416, Q.y1 + 38, -1, d.seconds, 8, 0.6);
  // 升力爐往下吹的熱氣
  for (const [x, w] of LIFTERS) for (let i = 0; i < 7; i += 1) {
    const t = (d.seconds * 0.5 + i / 7) % 1;
    ell(c, x + Math.sin(i * 2.4) * w * 0.5 * (1 + t * 0.6), Q.y1 + SIDE + 34 + t * 34, 5 + t * 12, 3 + t * 7, `rgba(255,244,222,${(0.6 * (1 - t)).toFixed(2)})`);
  }
}
// 木箱、木桶
const CARGO: [number, number, number][] = [[2.6, 31.6, 0], [21, 36.4, 1], [40.6, 36.5, 0], [51.4, 25.4, 1]];
function drawCargo(c: C, x: number, y: number, k: number): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by, 17, 3, 'rgba(70,46,44,0.35)');
  const crate = (dx: number, dy: number, z: number, col: Pal) => {
    px(c, col.deep, cx + dx, by + dy - z, z, z);
    px(c, col.base, cx + dx + 1, by + dy - z + 1, z - 2, z - 2);
    px(c, col.light, cx + dx + 1, by + dy - z + 1, z - 2, 2);
    line(c, col.dark, 2, [[cx + dx + 2, by + dy - 2], [cx + dx + z - 2, by + dy - z + 3]]);
    px(c, col.dark, cx + dx + 1, by + dy - 3, z - 2, 2);
    for (const [a, b] of [[1, 1], [z - 2.4, 1], [1, z - 2.4], [z - 2.4, z - 2.4]] as const) px(c, BRASS.light, cx + dx + a, by + dy - z + b, 1.4, 1.4);
  };
  const barrel = (dx: number, dy: number) => {
    column(c, WOOD, cx + dx, by + dy - 15, 12, 15);
    ell(c, cx + dx + 6, by + dy - 15, 6, 2.4, WOOD.dark);
    ell(c, cx + dx + 6, by + dy - 15.4, 5, 1.7, WOOD.light);
    for (const yy of [-12, -4]) px(c, BRASS.dark, cx + dx - 0.4, by + dy + yy, 12.8, 1.8);
  };
  if (k) { barrel(-14, -2); barrel(1, 0); } else { crate(-15, 0, 16, WOOD); crate(2, 1, 13, COPPER); crate(-10, -16, 11, TEAL); }
}
// 銅盆裡的修剪樹
const POTS: [number, number][] = [[1.95, 25.1], [17.5, 28.6], [33.9, 28.4], [20.8, 28.8]];
function drawPot(c: C, x: number, y: number): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by, 8, 2.2, 'rgba(70,46,44,0.35)');
  px(c, WOOD.dark, cx - 1, by - 20, 2.4, 12);
  for (const [yy, r] of [[-17, 8], [-27, 5.6]] as const) {
    ell(c, cx, by + yy, r, r * 0.86, '#2f6b58');
    ell(c, cx - r * 0.15, by + yy - r * 0.15, r * 0.82, r * 0.7, '#4c9070');
    ell(c, cx - r * 0.3, by + yy - r * 0.35, r * 0.48, r * 0.36, '#86c18a');
  }
  poly(c, COPPER.dark, [[cx - 6.6, by - 10], [cx + 6.6, by - 10], [cx + 4.6, by], [cx - 4.6, by]]);
  poly(c, COPPER.light, [[cx - 5.6, by - 10], [cx - 1, by - 10], [cx - 1, by], [cx - 4, by]]);
  beam(c, COPPER, cx - 7.6, by - 12, 15.2, 3);
}
// 發條搬運機器人：在南邊來回送行李
function robotX(s: number): { x: number; dir: 1 | -1; stop: boolean } {
  const t = (s / 46) % 1;
  const k = t < 0.42 ? t / 0.42 : t < 0.5 ? 1 : t < 0.92 ? 1 - (t - 0.5) / 0.42 : 0;
  return { x: 23.4 + k * 8, dir: t < 0.46 ? 1 : -1, stop: (t >= 0.42 && t < 0.5) || t >= 0.92 };
}
function drawRobot(c: C, d: DrawCtx): void {
  const { x, dir, stop } = robotX(d.seconds);
  const by = 36.4 * T - (stop ? 0 : Math.abs(Math.sin(d.seconds * 7)) * 1);
  c.save();
  c.translate(x * T, by);
  c.scale(dir, 1);
  ell(c, 0, 0, 10, 2.4, 'rgba(70,46,44,0.35)');
  gear(c, 0, -4, 4.6, 8, stop ? 0 : d.seconds * 4, IRON);
  px(c, BRASS.deep, -7.6, -20, 15, 13.6);
  column(c, BRASS, -7, -19.6, 14, 12.6);
  ell(c, 1, -13, 3.2, 3.2, CREAM.hi);
  line(c, RED.base, 0.9, [[1, -13], [1 + Math.cos(d.seconds * 2) * 2.2, -13 + Math.sin(d.seconds * 2) * 2.2]]);
  px(c, IRON.base, -1, -22, 3, 3);
  px(c, COPPER.deep, -6, -31.6, 13, 10);
  column(c, COPPER, -5.4, -31, 12, 9);
  const blink = d.seconds % 4 < 0.15;
  for (const ex of [0.4, 4.4]) ell(c, ex, -26.8, 1.7, blink ? 0.4 : 1.7, '#fff3b0');
  px(c, BRASS.light, 0, -35, 1.4, 4);
  ell(c, 0.7, -35.6, 1.5, 1.5, RED.light);
  // 背上的發條、手上的皮箱
  c.save();
  c.translate(-9, -14);
  c.scale(1, Math.cos(d.seconds * 2.4));
  ell(c, 0, -3, 2, 2.4, BRASS.light);
  ell(c, 0, 3, 2, 2.4, BRASS.light);
  c.restore();
  px(c, BRASS.dark, -9, -15, 3, 1.6);
  line(c, IRON.base, 2, [[4, -16], [9, -12]]);
  px(c, RED.dark, 6, -12, 10, 7);
  px(c, RED.light, 6.6, -11.6, 8.8, 1.4);
  px(c, BRASS.hi, 10, -13, 2.4, 1.2);
  c.restore();
}
// 機械貓：趴在箱子旁甩尾巴
function drawCat(c: C, d: DrawCtx): void {
  const x = 35.2 * T;
  const y = 34.9 * T;
  ell(c, x, y, 10, 2, 'rgba(70,46,44,0.35)');
  const w = Math.sin(d.seconds * 1.6) * 4;
  curve(c, COPPER.dark, 2.2, x + 7, y - 3, x + 14, y - 3 - w * 0.3, x + 13 + w * 0.4, y - 10 - w * 0.4);
  ell(c, x, y - 4, 9, 4.6, COPPER.dark);
  ell(c, x - 0.6, y - 4.8, 8, 3.8, COPPER.base);
  ell(c, x - 2, y - 6, 5, 1.6, COPPER.light);
  poly(c, COPPER.dark, [[x - 12, y - 9], [x - 11, y - 14], [x - 8, y - 10.6]]);
  poly(c, COPPER.dark, [[x - 6, y - 10.6], [x - 3.4, y - 14], [x - 2.6, y - 8.6]]);
  ell(c, x - 7.4, y - 7.4, 5, 4.2, COPPER.base);
  ell(c, x - 8.4, y - 8.6, 3, 1.8, COPPER.light);
  const open = Math.sin(d.seconds * 0.5) > -0.2;
  for (const dx of [-9.4, -5.8]) px(c, open ? '#c8ffe0' : COPPER.deep, x + dx, y - 7.8, 1.6, open ? 1.8 : 0.6);
  gear(c, x + 2, y - 4.4, 2.8, 7, d.seconds, BRASS);
}

// ── 座位 ──
function pew(c: C, x: number, y: number, p: Pal, wood: Pal): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by + 1, 24, 3, 'rgba(60,36,40,0.35)');
  // 椅背、坐墊、鐵腳
  px(c, wood.deep, cx - 21, by - 20, 42, 16);
  px(c, wood.base, cx - 20, by - 19, 40, 13);
  px(c, wood.hi, cx - 20, by - 19, 40, 1.4);
  for (let k = -16; k < 18; k += 6) px(c, wood.dark, cx + k, by - 16, 1, 9);
  px(c, p.dark, cx - 20, by - 7, 40, 6);
  px(c, p.base, cx - 20, by - 7, 40, 4.4);
  px(c, p.light, cx - 20, by - 7, 40, 1.2);
  for (const dx of [-22, 19]) {
    column(c, BRASS, cx + dx, by - 13, 3, 15);
    ell(c, cx + dx + 1.5, by - 13.6, 2.4, 2, BRASS.light);
  }
}
function cafeChair(c: C, x: number, y: number, facing: string, p: Pal): void {
  const cx = x * T;
  const by = y * T;
  const s = facing === 'right' ? -1 : 1;
  ell(c, cx, by + 0.6, 8, 2, 'rgba(50,24,30,0.35)');
  for (const dx of [-5, 4]) px(c, IRON.dark, cx + dx, by - 4, 1.4, 5);
  ell(c, cx, by - 4, 7, 2.8, p.dark);
  ell(c, cx, by - 5, 6.6, 2.4, p.base);
  px(c, IRON.dark, cx + s * 6 - 1, by - 20, 2.4, 17);
  px(c, p.dark, cx + s * 6 - 1.8, by - 20, 4, 11);
  px(c, p.light, cx + s * 6 - 1.8, by - 20, 1.6, 11);
}
// 齒輪當桌面的咖啡桌
function cafeTable(c: C, x: number, y: number, k: number, d: DrawCtx): void {
  const cx = x * T;
  const by = y * T;
  ell(c, cx, by + 1, 10, 2.6, 'rgba(50,24,30,0.35)');
  column(c, IRON, cx - 2, by - 10, 4, 10);
  ell(c, cx, by, 6, 2, IRON.dark);
  c.save();
  c.translate(cx, by - 11);
  c.scale(1, 0.46);
  gear(c, 0, 3, 11.4, 14, 0, { ...BRASS, light: BRASS.dark, base: BRASS.dark });
  gear(c, 0, 0, 11.4, 14, 0, BRASS);
  c.restore();
  ell(c, cx, by - 11, 8.4, 3.7, 'rgba(255,248,220,0.6)');
  // 燈泡小檯燈、咖啡
  px(c, BRASS.dark, cx - 0.7, by - 18, 1.4, 7);
  ell(c, cx, by - 20, 2.7, 3.1, d.night ? '#fff3b8' : '#fbe6ac');
  ell(c, cx - 0.7, by - 21, 1, 1.2, '#ffffff');
  px(c, CREAM.hi, cx + (k ? -6.4 : 4), by - 14, 3, 3);
  px(c, '#7a4a30', cx + (k ? -6.4 : 4), by - 14, 3, 0.9);
  steam(c, cx + (k ? -5 : 5.4), by - 14, d.seconds, k * 0.4, 0.28);
}
function drawSeat(c: C, i: number): void {
  const s = AIRSHIP_SEATS[i];
  if (!s) return;
  if (i < 4) { if (i % 2 === 0) pew(c, HALL_BENCHES[i / 2]!, HALL_Y, RED, WOOD); }
  else if (i < 8) { if (i % 2 === 0) pew(c, DECK_BENCHES[(i - 4) / 2]!, DECK_Y, TEAL, WOOD); }
  else cafeChair(c, s.x, s.y, s.facing, i < 10 ? TEAL : RED);
}

// 登船口的立牌
const SIGN = { x: 44.6, y: 34.1 };
function drawBoardSign(c: C, d: DrawCtx): void {
  const x = SIGN.x * T;
  const y = SIGN.y * T;
  ell(c, x, y, 8, 2, 'rgba(70,46,44,0.35)');
  column(c, IRON, x - 1.6, y - 30, 3.2, 30);
  signPlate(c, '登船口 →', x, y - 34, 48);
  gear(c, x, y - 47, 6, 9, d.seconds * 0.5, BRASS);
}
// 屋頂之間的三角旗
function drawBunting(c: C, d: DrawCtx): void {
  const string = (x0: number, y0: number, x1: number, y1: number, sag: number) => {
    curve(c, IRON.dark, 0.8, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
    const n = Math.round(Math.abs(x1 - x0) / 12);
    for (let i = 1; i < n; i += 1) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t;
      const y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
      const w = Math.sin(d.seconds * 2 + i) * 1.2;
      poly(c, [RED.light, CREAM.light, TEAL.light, BRASS.light][i % 4]!, [[x - 3.6, y], [x + 3.6, y], [x + w, y + 8]]);
    }
  };
  string(HX1 + 4, HR - 4, UX0 - 4, 118, 14);
  string(UX1 + 4, 112, MAST.x * T - 6, 118, 9);
}
// 天上飄過的雲（在最前面、平台底下）
function drawMist(c: C, d: DrawCtx): void {
  for (let i = 0; i < 5; i += 1) {
    const s = cached(`sp-mist-${i}`, 170, 60, (o) => puffCloud(o, 85, 42, 140, seeded(50 + i), ['rgba(255,250,246,0.96)', 'rgba(238,226,230,0.94)', 'rgba(200,192,208,0.9)']));
    const x = ((i * 230 + d.seconds * (3 + i * 0.6)) % (W + 340)) - 170;
    c.drawImage(s, x, H - 44 + (i % 3) * 7, 170, 60);
  }
}

const props: CityProp[] = [
  { y: -10, draw: drawStars },
  { y: -9, draw: drawFlyers },
  { y: -8.5, draw: drawBunting },
  { y: -8, draw: (c, d) => {
    layer(c, 'sp-hall', HX0 - 12, 70, HX1 - HX0 + 24, HB - 60, paintHall);
    layer(c, 'sp-tower', TX0 - 14, 4, TX1 - TX0 + 28, TB + 4, paintTower);
    drawHallBoard(c, d);
    drawTowerGears(c, d);
    drawClock(c, d);
    drawCafeWall(c, d);
    steam(c, HX0 + 23, 98, d.seconds, 0.3, 1.1, 0.55, 12);
    steam(c, HX1 - 25, 82, d.seconds, 0.7, 1.1, 0.55, 12);
  } },
  { y: -7, draw: (c, d) => {
    layer(c, 'sp-ship', DX0 - 24, DY0 - 40, W - DX0 + 24, Q.y0 - DY0 + 60, paintShip);
    layer(c, 'sp-balloon', BL.x - BL.rx - 8, BL.y - BL.ry - 8, W - BL.x + BL.rx + 8, DY0 - BL.y + BL.ry + 10, paintBalloon);
    drawShipMoving(c, d);
  } },
  { y: -6, draw: drawUnder },
  ...CAFE_TABLES.map((x, k): CityProp => ({ y: CAFE_Y + 0.02, draw: (c, d) => cafeTable(c, x, CAFE_Y, k, d) })),
  { y: HELM.y, draw: drawHelm },
  { y: SP.deck.y1 + 0.05, draw: drawDeckFront },
  // 平台北緣（房子和船之間的空隙）
  { y: 24.32, draw: (c) => { fence(c, Q.x0 + 1, HX0 - 6, Q.y0 + 4); fence(c, DX0 - 14, GX0 - 16, Q.y0 + 4); fence(c, GX1 + 6, Q.x1 - 4, Q.y0 + 4); } },
  { y: BOILER.y, draw: drawBoiler },
  { y: MAST.y, draw: drawMast },
  ...(Object.keys(SP.stalls) as StallKey[]).map((k): CityProp => ({ y: SP.stallLine, draw: (c, d) => drawStall(c, k, d) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...CARGO.map(([x, y, k]): CityProp => ({ y, draw: (c) => drawCargo(c, x, y, k) })),
  ...POTS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPot(c, x, y) })),
  ...VENTS.map(([x, y], i): CityProp => ({ y: y + 0.4, draw: (c, d) => steam(c, x * T, y * T, d.seconds, i * 0.27, 0.8, 0.4) })),
  { y: SP.bay.y, draw: (c) => fence(c, Q.bx + 2, Q.x1 - 4, Q.by - 1) },
  { y: SIGN.y, draw: drawBoardSign },
  { y: 34.9, draw: drawCat },
  { y: SP.ferry.line, draw: drawFerry },
  { y: 36.4, draw: drawRobot },
  { y: SP.quay.y1, draw: (c) => {
    fenceV(c, Q.x0 + 1, Q.y0 + 20, Q.y1 - 2);
    fenceV(c, Q.x1 - 4, Q.y0 + 20, Q.by - 1);
    fenceV(c, Q.bx - 4, Q.by + 10, SP.ferry.y0 * T - 8);
    fence(c, Q.x0 + 1, Q.bx - 4, Q.y1 - 1);
  } },
  { y: SP.H + 0.5, draw: drawMist },
  { y: SP.H + 2, draw: drawOutside },
];

// 地圖外圍：螢幕比地圖大時接著畫天空和雲海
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
  px(c, '#5fa6bf', left - 1, top - 1, right - left + 2, 1 - top);
  px(c, '#d9d2dc', left - 1, H, right - left + 2, bottom - H + 1);
  const side = (key: string, dx: number) => cached(key, OUT_M, H, (o) => { o.translate(dx, 0); paintSky(o); });
  if (left < 0) c.drawImage(side('sp-out-w', OUT_M), -OUT_M, 0, OUT_M, H);
  if (right > W) c.drawImage(side('sp-out-e', -W), W, 0, OUT_M, H);
  if (d.night) {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = NIGHT_TINT;
    c.fillRect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  }
  c.restore();
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  ...HALL_BENCHES.map((x) => r(x - 1.4, HALL_Y - 0.6, x + 1.4, HALL_Y + 0.1)),
  ...DECK_BENCHES.map((x) => r(x - 1.4, DECK_Y - 0.6, x + 1.4, DECK_Y + 0.1)),
  ...CAFE_TABLES.map((x) => r(x - 0.5, CAFE_Y - 0.3, x + 0.5, CAFE_Y + 0.15)),
  // 吧台、大廳暖爐
  r(TC / T - 2.2, SP.tower.floor, TC / T + 2.2, SP.tower.floor + 1.1),
  r(HC / T - 0.9, SP.hall.floor, HC / T + 0.9, SP.hall.floor + 0.4),
  r(SP.cabin.x0 - 0.2, SP.deck.y0, SP.cabin.x1 + 1, SP.cabin.line + 0.15),
  r(HELM.x - 0.4, HELM.y - 0.3, HELM.x + 0.4, HELM.y + 0.1),
  r(BOILER.x - 1.5, 24, BOILER.x + 1.5, BOILER.y + 0.1),
  r(MAST.x - 0.9, 24, MAST.x + 0.9, MAST.y + 0.1),
  ...(Object.values(SP.stalls) as number[]).map((x) => r(x - 2.4, SP.stallLine - 1.6, x + 2.4, SP.stallLine + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.25, y - 0.25, x + 0.25, y + 0.05)),
  ...CARGO.map(([x, y]) => r(x - 1, y - 0.7, x + 1, y + 0.05)),
  ...POTS.map(([x, y]) => r(x - 0.45, y - 0.4, x + 0.45, y + 0.05)),
  r(SIGN.x - 0.25, SIGN.y - 0.25, SIGN.x + 0.25, SIGN.y + 0.05),
  r(34.5, 34.5, 35.9, 35),
];
const blocked = (x: number, y: number): boolean => !walkable(x, y);

const warm = 'rgba(255, 200, 110, 0.62)';
const lights: CityDef['lights'] = [
  // 候船大廳：整間亮、玻璃拱頂透光
  { x: HC, y: HR - 24, r: 120, color: 'rgba(190, 236, 220, 0.38)' },
  { x: HC - 58, y: HF - 14, r: 98, color: 'rgba(255, 214, 140, 0.72)' },
  { x: HC + 58, y: HF - 14, r: 98, color: 'rgba(255, 214, 140, 0.72)' },
  { x: HC, y: HF + 42, r: 124, color: 'rgba(255, 206, 130, 0.5)' },
  { x: HC, y: HF - 6, r: 30, color: 'rgba(255, 150, 70, 0.7)' },
  // 鐘塔：鐘面、窗、咖啡館
  { x: TC, y: CY, r: 66, color: 'rgba(255, 232, 160, 0.85)' },
  { x: TC, y: 220, r: 46, color: 'rgba(255, 200, 110, 0.6)' },
  ...[-30, 30].map((dx) => ({ x: TC + dx, y: 74, r: 18, color: warm })),
  { x: TC, y: TF - 20, r: 92, color: 'rgba(255, 190, 100, 0.55)' },
  { x: TC, y: TF + 40, r: 84, color: 'rgba(255, 190, 100, 0.4)' },
  ...CAFE_TABLES.map((x) => ({ x: x * T, y: CAFE_Y * T - 19, r: 26, color: warm })),
  // 飛空艇：打在氣囊上的光、舷窗、船艙
  { x: BL.x - 40, y: BL.y + 30, r: 120, color: 'rgba(255, 226, 170, 0.38)' },
  { x: BL.x + 60, y: BL.y + 30, r: 96, color: 'rgba(255, 226, 170, 0.32)' },
  { x: SP.cabin.x0 * T + 38, y: SP.cabin.line * T - 16, r: 36, color: warm },
  ...[0, 1, 2, 3, 4].map((k) => ({ x: DX0 + 40 + k * 60, y: DY1 + 18, r: 34, color: 'rgba(255, 214, 130, 0.5)' })),
  ...DECK_BENCHES.map((x) => ({ x: x * T, y: DECK_Y * T, r: 50, color: 'rgba(255, 210, 130, 0.35)' })),
  ...LAMPS.flatMap(([x, y]) => [
    { x: x * T, y: y * T - 43, r: 36, color: 'rgba(255, 220, 130, 0.7)' },
    { x: x * T, y: y * T, r: 34, color: 'rgba(255, 210, 130, 0.26)' },
  ]),
  ...(Object.values(SP.stalls) as number[]).map((x) => ({ x: x * T, y: SP.stallLine * T - 30, r: 50, color: 'rgba(255, 204, 120, 0.65)' })),
  { x: BOILER.x * T, y: BOILER.y * T - 22, r: 40, color: 'rgba(255, 140, 60, 0.7)' },
  { x: SP.compass.x * T, y: SP.compass.y * T, r: 60, color: 'rgba(255, 224, 150, 0.22)' },
  { x: FX, y: FY - 26, r: 58, color: 'rgba(255, 214, 130, 0.55)' },
  { x: FX, y: FY - 84, r: 60, color: 'rgba(255, 190, 150, 0.3)' },
  { x: SIGN.x * T, y: SIGN.y * T - 34, r: 28, color: warm },
  ...LIFTERS.map(([x, w]) => ({ x, y: Q.y1 + SIDE + 34, r: w * 1.1, color: 'rgba(255, 176, 90, 0.6)' })),
];

export const AIRSHIP: CityDef = {
  id: 'airship',
  W: SP.W,
  H: SP.H,
  title: { 'zh-TW': '祕境 · 蒸汽飛空港', 'en-US': 'Secret · The Steam Skyport' },
  stop: { 'zh-TW': '蒸汽飛空港', 'en-US': 'The Steam Skyport' },
  emoji: '⚙️',
  station: {
    x: SP.bay.x - 1.1,
    y: SP.ferry.y0 + 0.7,
    name: { 'zh-TW': '蒸汽飛空港 · 接駁小艇登船口', 'en-US': 'The Steam Skyport · Shuttle Dock' },
    arrive: { x: SP.bay.x - 3.4, y: SP.ferry.y0 + 0.9 },
  },
  background: '#5fa6bf',
  soundscape: 'city',
  nightTint: NIGHT_TINT,
  paintGround: paintAirshipGround,
  props,
  solid,
  blocked,
  seats: AIRSHIP_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: AIRSHIP_SHOPS,
  infos: [
    {
      at: r(TC / T - 3, 5, TC / T + 3, 12.4),
      title: { 'zh-TW': '不趕路的大鐘', 'en-US': 'The Unhurried Clock' },
      text: {
        'zh-TW': '港口的每一顆齒輪都接到這座鐘上，指針走的是台灣時間。修鐘的師傅說，它從來不會走快，也不會走慢，因為齒輪一次只管好眼前的下一格。心急的時候抬頭看它一眼，你也只要管好下一格就行。',
        'en-US': 'Every gear in the port is linked to this clock, which keeps Taiwan time. It never runs fast or slow, says the clockkeeper, because a gear only ever minds the very next tooth. When you feel rushed, look up: you only need to mind the next one too.',
      },
    },
    {
      at: r(SP.balloon.x - 9, 3, SP.balloon.x + 9, 12),
      title: { 'zh-TW': '晨星號', 'en-US': 'The Morning Star' },
      text: {
        'zh-TW': '港裡最老的飛空艇，飛過的雲比誰都多。退休以後它留在這裡，甲板開放給想安靜坐一會兒的人。老船長立了一條規矩：坐下來專心的人，船就算是在航行。所以航海日誌到今天還一頁頁寫下去。',
        'en-US': 'The oldest airship in port has crossed more clouds than any other. Retired now, it opens its deck to anyone who wants to sit quietly. The old captain made one rule: whenever someone aboard is focusing, the ship counts as under way. The logbook is still being filled today.',
      },
    },
    {
      at: r(SP.hall.x0, 8.6, SP.hall.x1, SP.hall.floor),
      title: { 'zh-TW': '候船大廳', 'en-US': 'The Waiting Hall' },
      text: {
        'zh-TW': '玻璃拱頂是用退役飛空艇的骨架搭的，下雨時整間大廳會叮叮咚咚響。告示板上的航班幾乎都準時，只有「台北」那一班寫著問號——它要等搭船的人把事情做完，才決定什麼時候開。',
        'en-US': 'The glass vault rests on ribs from a retired airship, and in the rain the whole hall chimes. Nearly every flight on the board is punctual. Only the one to Taipei shows question marks: it waits until its passengers finish what they came to do.',
      },
    },
    {
      at: r(BOILER.x - 1.6, BOILER.y - 5.6, BOILER.x + 1.6, BOILER.y),
      title: { 'zh-TW': '港口的心臟', 'en-US': 'The Heart of the Port' },
      text: {
        'zh-TW': '這座鍋爐推動整個港口的齒輪。剛點火的時候要燒很久，指針才會動一下；可是一旦熱起來，只要偶爾添一鏟，就能穩穩跑一整天。鍋爐工常跟新來的人說：開始那二十分鐘最難，撐過去就順了。',
        'en-US': 'This boiler drives every gear in the port. From cold it burns a long while before the needle even twitches, but once hot, a shovelful now and then keeps it steady all day. The first twenty minutes are the hardest, the stokers tell newcomers. After that, it runs.',
      },
    },
    {
      at: r(SP.compass.x - 3, SP.compass.y - 2.4, SP.compass.x + 3, SP.compass.y + 2.4),
      title: { 'zh-TW': '黃銅羅盤', 'en-US': 'The Brass Compass' },
      text: {
        'zh-TW': '出航前，船員會站到羅盤中間，說一件今天要完成的事，再往那個方向走。羅盤沒有寫東西南北，因為這裡的人相信，知道自己要做什麼，才算知道方向。',
        'en-US': 'Before sailing, crews stand at the center, name one thing they mean to finish today, and walk off in that direction. The compass bears no letters: people here believe that knowing what you want to do is what it means to know your way.',
      },
    },
    {
      at: r(SP.ferry.x - 4, SP.ferry.line - 9, SP.ferry.x + 4, SP.ferry.line + 1),
      title: { 'zh-TW': '接駁小艇', 'en-US': 'The Shuttle' },
      text: {
        'zh-TW': '往台北的小艇只有一條航線，降落的地方是一座很大的機場。它不在任何航空公司的名單上，偶爾會溜進那邊的航班看板，寫著一個奇怪的登機門號碼。看到的人不多，會走過去的人更少。',
        'en-US': 'The shuttle flies a single route, landing at a very large airport. No airline lists it, yet now and then it slips onto the departures board there with an odd gate number. Few people notice. Fewer still walk over.',
      },
    },
  ],
  labels: [
    { x: HC / T, y: HALL_Y + 1.2, text: { 'zh-TW': '🧳 候船大廳', 'en-US': '🧳 Waiting Hall' }, color: '#fecaca' },
    { x: 41.2, y: SP.deck.y1 + 0.9, text: { 'zh-TW': '⛵ 晨星號甲板', 'en-US': '⛵ Morning Star Deck' }, color: '#a5f3fc' },
    { x: TC / T, y: CAFE_Y + 1.4, text: { 'zh-TW': '☕ 齒輪咖啡館', 'en-US': '☕ Cogwheel Café' }, color: '#fde68a' },
  ],
  walkers: [
    { x0: 4, y0: 33.4, x1: 43, y1: 33.4, count: 4 },
    { x0: 21, y0: 26.6, x1: 33.4, y1: 26.6, count: 2 },
    { x0: 45.5, y0: 19.9, x1: 45.5, y1: 32, count: 1 },
    { x0: 47, y0: 25.9, x1: 50, y1: 25.9, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點候船大廳的長椅、齒輪咖啡館的椅子或晨星號甲板的座位坐下專注 · 走舷梯上飛空艇 · 小店買蒸汽包子、齒輪餅乾、鍋爐奶茶 · 點地標聽港口的故事 · 搭接駁小艇回台北',
    'en-US': 'WASD / arrows to move · click a bench in the waiting hall, a café chair or a seat on the airship deck to focus · walk up the gangway to board · steam buns, cogwheel cookies and boiler milk tea at the stalls · click landmarks for stories · take the shuttle home',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 走舷梯上飛空艇 · 小店買點心 · 搭接駁小艇回台北',
    'en-US': 'Tap a seat to focus · gangway to the airship · snack stalls · shuttle home',
  },
};
