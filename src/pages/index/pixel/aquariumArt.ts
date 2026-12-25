// 屏東海生館的美術：
// - 北牆一排大水族箱（立面）：台灣水域館（一整面水族箱牆，從高山溪流、河川、河口紅樹林到珊瑚礁、大洋，每一段有自己的魚）、
//   世界水域館的古代沉船、白鯨（在大玻璃後面游、偶爾吐泡泡圈）、極地企鵝（冰岩上搖搖擺擺走、跳進水裡游一圈再上岸）。
// - 珊瑚王國館：俯視的大水池，珊瑚、礁石、魚群、魟魚、鯊魚、海龜；中間一條透明的海底隧道（地上有輸送帶、頭上一圈圈壓克力拱），
//   魚從隧道上面游過去。東邊的大洋池（主水族箱）有繞圈的魚群風暴、鯊魚、魟魚，每 5 分鐘一場潛水員餵食秀（照真實時間）。
// - 大廳：紀念品店（鯨鯊玩偶）、天花板吊著的鯨鯊模型、會發光的水母圓柱缸、正門的藍色波浪屋簷。
// - 館外：入口廣場、鯨魚噴水池、海生館客運站、車城綠豆蒜和椰子攤、龜山（步道、涼亭）、濱海公路、海邊步道、後灣的海。
// 最後組成 CityScene 用的 AQUARIUM。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { AQ, AQUARIUM_SEATS, AQUARIUM_SHOPS, BELUGA_BENCH, CARTS, SEA_BENCH, STEP_ROWS, TAIWAN_BENCH, inPool } from './aquarium';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, text, glow, cached, blit, road, drawBench, drawFoodCart, drawPalm, drawLamp, drawSeaWaves } from './cityArt';

const W = AQ.W * T;
const H = AQ.H * T;
const TOP = AQ.tankTop * T;
const FLOOR = AQ.tankFloor * T;

// 真實時間（秒）：餵食秀照真實時間排，每個人看到的是同一場
function nowS(): number {
  return Date.now() / 1000;
}
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// 來回游：回傳 0..1 的位置和方向（1 往右、-1 往左），到邊緣會掉頭
function pingPong(seconds: number, speed: number, phase: number): { k: number; dir: 1 | -1 } {
  const t = (((seconds * speed + phase) % 2) + 2) % 2;
  return t < 1 ? { k: t, dir: 1 } : { k: 2 - t, dir: -1 };
}

// ── 魚（側面）：x、y 是身體中間（px），len 是身長 ──
function fishSide(c: CanvasRenderingContext2D, x: number, y: number, dir: number, len: number, body: string, belly?: string, stripe?: string, wag = 0): void {
  const h = Math.max(2, len * 0.42);
  c.fillStyle = body;
  c.beginPath();
  c.ellipse(x, y, len / 2, h / 2, 0, 0, Math.PI * 2);
  c.fill();
  // 尾鰭（會擺）
  const tx = x - dir * (len / 2 - 0.5);
  const tw = Math.max(2, len * 0.32);
  c.beginPath();
  c.moveTo(tx, y);
  c.lineTo(tx - dir * tw, y - h * 0.6 + wag);
  c.lineTo(tx - dir * tw, y + h * 0.6 + wag);
  c.closePath();
  c.fill();
  if (belly) {
    c.fillStyle = belly;
    c.beginPath();
    c.ellipse(x, y + h * 0.18, len * 0.4, h * 0.25, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (stripe) {
    c.fillStyle = stripe;
    c.fillRect(Math.round(x - len * 0.08), Math.round(y - h / 2), Math.max(1, Math.round(len * 0.1)), Math.round(h));
    if (len >= 8) c.fillRect(Math.round(x - dir * len * 0.25), Math.round(y - h / 2 + 1), Math.max(1, Math.round(len * 0.08)), Math.round(h - 2));
  }
  c.fillStyle = '#10141c';
  c.fillRect(Math.round(x + dir * len * 0.3), Math.round(y - h * 0.2), 1, 1);
}

// 魚（俯視）：a 是游的方向（弧度）
function fishTop(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, body: string, wag = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = body;
  c.beginPath();
  c.ellipse(0, 0, len / 2, len * 0.18, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(-len / 2 + 1, 0);
  c.lineTo(-len / 2 - len * 0.28, -len * 0.2 + wag);
  c.lineTo(-len / 2 - len * 0.28, len * 0.2 + wag);
  c.closePath();
  c.fill();
  c.restore();
}

// 鯊魚（側面）：灰背、白肚、背鰭、長長的尾鰭
function sharkSide(c: CanvasRenderingContext2D, x: number, y: number, dir: number, len: number, seconds: number, body = '#7a8794'): void {
  const wag = Math.sin(seconds * 4 + x * 0.05) * 1.5;
  const h = len * 0.22;
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(x + dir * len * 0.5, y + 1);
  c.quadraticCurveTo(x + dir * len * 0.2, y - h * 0.9, x - dir * len * 0.3, y - h * 0.3);
  c.lineTo(x - dir * len * 0.5, y + wag * 0.3);
  c.lineTo(x - dir * len * 0.3, y + h * 0.4);
  c.quadraticCurveTo(x + dir * len * 0.2, y + h * 0.8, x + dir * len * 0.5, y + 1);
  c.fill();
  // 尾鰭（上長下短）
  c.beginPath();
  c.moveTo(x - dir * len * 0.46, y);
  c.lineTo(x - dir * len * 0.62, y - h * 1.2 + wag);
  c.lineTo(x - dir * len * 0.56, y + wag * 0.4);
  c.lineTo(x - dir * len * 0.6, y + h * 0.7 + wag);
  c.closePath();
  c.fill();
  // 背鰭、胸鰭
  c.beginPath();
  c.moveTo(x + dir * len * 0.08, y - h * 0.7);
  c.lineTo(x - dir * len * 0.04, y - h * 1.6);
  c.lineTo(x - dir * len * 0.12, y - h * 0.55);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(x + dir * len * 0.12, y + h * 0.4);
  c.lineTo(x - dir * len * 0.02, y + h * 1.2);
  c.lineTo(x - dir * len * 0.02, y + h * 0.4);
  c.closePath();
  c.fill();
  // 白肚子、眼睛、鰓裂
  c.fillStyle = '#e6ecf0';
  c.beginPath();
  c.ellipse(x + dir * len * 0.12, y + h * 0.35, len * 0.3, h * 0.25, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#10141c';
  c.fillRect(Math.round(x + dir * len * 0.36), Math.round(y - h * 0.25), 1, 1);
  c.fillStyle = 'rgba(30,40,50,0.5)';
  for (let k = 0; k < 3; k += 1) c.fillRect(Math.round(x + dir * (len * 0.26 - k * 2)), Math.round(y - h * 0.1), 1, Math.round(h * 0.45));
}

// 魟魚（側面，拍翅膀）
function raySide(c: CanvasRenderingContext2D, x: number, y: number, dir: number, len: number, seconds: number): void {
  const flap = Math.sin(seconds * 2.2 + x * 0.03) * len * 0.12;
  c.fillStyle = '#4a5866';
  c.beginPath();
  c.moveTo(x + dir * len * 0.4, y);
  c.quadraticCurveTo(x, y - len * 0.12 - flap, x - dir * len * 0.4, y + flap * 0.6);
  c.quadraticCurveTo(x, y + len * 0.1, x + dir * len * 0.4, y);
  c.fill();
  c.fillStyle = '#d8dee4';
  c.fillRect(Math.round(x - len * 0.2), Math.round(y + 1), Math.round(len * 0.4), 1);
  c.strokeStyle = '#4a5866';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x - dir * len * 0.35, y + 1);
  c.lineTo(x - dir * len * 0.85, y + 2 + flap * 0.3);
  c.stroke();
}

// 魟魚（俯視）：菱形、兩邊的翅膀會一縮一放
function rayTop(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, seconds: number, body = '#3e4c5a', spots = false): void {
  const flap = 0.8 + Math.sin(seconds * 2 + x * 0.02) * 0.2;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = 'rgba(10,40,70,0.25)';
  c.beginPath();
  c.ellipse(4, 6, len * 0.4, len * 0.5 * flap, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(len * 0.45, 0);
  c.quadraticCurveTo(len * 0.1, -len * 0.6 * flap, -len * 0.25, -len * 0.08);
  c.lineTo(-len * 0.3, 0);
  c.lineTo(-len * 0.25, len * 0.08);
  c.quadraticCurveTo(len * 0.1, len * 0.6 * flap, len * 0.45, 0);
  c.fill();
  // 細長的尾巴
  c.strokeStyle = body;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-len * 0.3, 0);
  c.lineTo(-len * 0.95, Math.sin(seconds * 3) * 2);
  c.stroke();
  if (spots) {
    c.fillStyle = 'rgba(255,255,255,0.7)';
    for (const [sx, sy] of [[0.1, -0.2], [0.05, 0.22], [-0.1, -0.08], [0.2, 0.05], [-0.05, 0.12]] as const) c.fillRect(Math.round(sx * len), Math.round(sy * len * flap), 1, 1);
  }
  c.fillStyle = 'rgba(255,255,255,0.15)';
  c.fillRect(Math.round(len * 0.05), -1, Math.round(len * 0.25), 1);
  c.restore();
}

// 鯊魚（俯視）
function sharkTop(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, seconds: number): void {
  const wag = Math.sin(seconds * 3.5 + x * 0.05) * 0.18;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = 'rgba(10,40,70,0.22)';
  c.beginPath();
  c.ellipse(5, 6, len * 0.5, len * 0.1, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#6a7884';
  c.beginPath();
  c.ellipse(len * 0.05, 0, len * 0.45, len * 0.09, 0, 0, Math.PI * 2);
  c.fill();
  // 胸鰭
  c.beginPath();
  c.moveTo(len * 0.12, -len * 0.06);
  c.lineTo(-len * 0.06, -len * 0.24);
  c.lineTo(-len * 0.02, -len * 0.05);
  c.moveTo(len * 0.12, len * 0.06);
  c.lineTo(-len * 0.06, len * 0.24);
  c.lineTo(-len * 0.02, len * 0.05);
  c.fill();
  // 尾巴（會擺）
  c.save();
  c.translate(-len * 0.38, 0);
  c.rotate(wag);
  c.beginPath();
  c.moveTo(0, -len * 0.04);
  c.lineTo(-len * 0.2, -len * 0.12);
  c.lineTo(-len * 0.14, 0);
  c.lineTo(-len * 0.2, len * 0.08);
  c.lineTo(0, len * 0.04);
  c.fill();
  c.restore();
  // 背鰭（俯視看到一條深色）
  c.fillStyle = '#4e5a66';
  c.fillRect(Math.round(-len * 0.06), -1, Math.round(len * 0.12), 2);
  c.restore();
}

// 海龜（俯視，鰭會划）
function turtleTop(c: CanvasRenderingContext2D, x: number, y: number, a: number, s: number, seconds: number): void {
  const paddle = Math.sin(seconds * 2 + x * 0.1) * 0.5;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.fillStyle = 'rgba(10,40,70,0.22)';
  c.beginPath();
  c.ellipse(3, 5, 8, 6, 0, 0, Math.PI * 2);
  c.fill();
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
  c.fillStyle = '#6a8a54';
  c.fillRect(7, -2, 4, 4);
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
  c.restore();
}

// 往上冒的泡泡（x、y 是起點 px）
function bubbles(c: CanvasRenderingContext2D, x: number, y: number, rise: number, seconds: number, n = 4, speed = 0.5): void {
  for (let k = 0; k < n; k += 1) {
    const t = (seconds * speed + k / n) % 1;
    const bx = x + Math.sin(seconds * 3 + k * 2) * 1.5;
    const by = y - t * rise;
    c.fillStyle = `rgba(230,250,255,${0.75 * (1 - t)})`;
    c.fillRect(Math.round(bx), Math.round(by), k % 2 === 0 ? 2 : 1, k % 2 === 0 ? 2 : 1);
  }
}

// 水裡從上面斜斜照下來的光
function lightRays(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seconds: number, n = 4): void {
  for (let k = 0; k < n; k += 1) {
    const x = x0 + ((k + 0.5) / n) * w + Math.sin(seconds * 0.3 + k * 1.7) * 8;
    const a = 0.06 + 0.04 * Math.sin(seconds * 0.7 + k * 2.1);
    c.fillStyle = `rgba(220,250,255,${a})`;
    c.beginPath();
    c.moveTo(x - 4, y0);
    c.lineTo(x + 6, y0);
    c.lineTo(x + 6 + h * 0.35, y0 + h);
    c.lineTo(x - 10 + h * 0.35, y0 + h);
    c.closePath();
    c.fill();
  }
}

// 水族箱的外框（深色金屬框＋上面一條名牌）＋玻璃的反光
function tankFrame(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, title?: string, sub?: string): void {
  const w = x1 - x0;
  const h = y1 - y0;
  c.fillStyle = 'rgba(255,255,255,0.08)';
  c.beginPath();
  c.moveTo(x0 + w * 0.12, y0);
  c.lineTo(x0 + w * 0.12 + 10, y0);
  c.lineTo(x0 + w * 0.12 - 20, y1);
  c.lineTo(x0 + w * 0.12 - 30, y1);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(x0 + w * 0.62, y0);
  c.lineTo(x0 + w * 0.62 + 4, y0);
  c.lineTo(x0 + w * 0.62 - 26, y1);
  c.lineTo(x0 + w * 0.62 - 30, y1);
  c.closePath();
  c.fill();
  px(c, '#0b1120', x0 - 3, y0 - 3, w + 6, 3);
  px(c, '#0b1120', x0 - 3, y1, w + 6, 3);
  px(c, '#0b1120', x0 - 3, y0, 3, h);
  px(c, '#0b1120', x1, y0, 3, h);
  px(c, '#2a3550', x0 - 3, y1 + 1, w + 6, 1);
  if (title) {
    const tw = Math.max(36, title.length * 7 + (sub ? sub.length * 3.2 : 0) + 10);
    const cx = (x0 + x1) / 2;
    px(c, '#0b1120', Math.round(cx - tw / 2), y0 - 9, Math.round(tw), 9);
    px(c, '#38bdf8', Math.round(cx - tw / 2), y0 - 9, Math.round(tw), 1);
    text(c, title, sub ? cx - sub.length * 1.6 - 2 : cx, y0 - 4.5, '#e0f2fe', `700 6px ${FONT_TC}`);
    if (sub) text(c, sub, cx + title.length * 3.5 + 1, y0 - 4.5, '#7dd3fc', `600 4px ${FONT_TC}`);
  }
}

// ── 地面（畫一次）──
// 室內地毯（深藍，暗暗的才看得清楚水族箱）
function paintCarpet(c: CanvasRenderingContext2D, r: Rect, rand: () => number, base = '#1c2742', fleck = '#24314f'): void {
  px(c, base, r.x0 * T, r.y0 * T, (r.x1 - r.x0) * T, (r.y1 - r.y0) * T);
  const n = Math.floor((r.x1 - r.x0) * (r.y1 - r.y0) * 6);
  for (let i = 0; i < n; i += 1) px(c, fleck, Math.floor((r.x0 + rand() * (r.x1 - r.x0)) * T), Math.floor((r.y0 + rand() * (r.y1 - r.y0)) * T), 2, 1);
}

// 隔牆（俯視看到牆頂，南邊看得到一點牆面）：y0..y1，跳過 gaps
function paintWall(c: CanvasRenderingContext2D, y0: number, y1: number, gaps: [number, number][]): void {
  const segs: [number, number][] = [];
  let x = 0;
  for (const [a, b] of gaps) {
    if (a > x) segs.push([x, a]);
    x = b;
  }
  if (x < AQ.W) segs.push([x, AQ.W]);
  const top = Math.round(y0 * T);
  const mid = Math.round((y0 + (y1 - y0) * 0.35) * T);
  const bot = Math.round(y1 * T);
  for (const [a, b] of segs) {
    const xa = Math.round(a * T);
    const w = Math.round((b - a) * T);
    px(c, '#0d1426', xa, top, w, mid - top);
    px(c, '#3a4a6e', xa, top, w, 1);
    px(c, '#2c3a5c', xa, mid, w, bot - mid);
    // 牆腳一條藍色的間接燈
    px(c, '#3aa0d8', xa, bot - 2, w, 1);
    px(c, 'rgba(60,170,230,0.25)', xa, bot, w, 2);
  }
  // 開口兩邊的牆角
  for (const [a, b] of gaps) {
    for (const e of [a, b]) {
      if (e <= 0 || e >= AQ.W) continue;
      px(c, '#46587e', Math.round(e * T) - 1, top, 2, bot - top);
    }
  }
}

// 台灣水域館的水族箱牆：從左到右是高山溪流 → 河川 → 河口紅樹林 → 珊瑚礁 → 大洋
const TW_X0 = AQ.taiwanTank.x0 * T;
const TW_X1 = AQ.taiwanTank.x1 * T;
const TW_W = TW_X1 - TW_X0;
const TW_ZONES: { at: number; zh: string; en: string }[] = [
  { at: 0.1, zh: '高山溪流', en: 'STREAM' },
  { at: 0.31, zh: '河川', en: 'RIVER' },
  { at: 0.51, zh: '河口', en: 'ESTUARY' },
  { at: 0.71, zh: '珊瑚礁', en: 'REEF' },
  { at: 0.91, zh: '大洋', en: 'OCEAN' },
];
function paintTaiwanTank(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = c.createLinearGradient(TW_X0, 0, TW_X1, 0);
  g.addColorStop(0, '#8fd8d0');
  g.addColorStop(0.2, '#6cc0b0');
  g.addColorStop(0.4, '#6fa880');
  g.addColorStop(0.55, '#5f9a86');
  g.addColorStop(0.7, '#2fa6d0');
  g.addColorStop(0.85, '#1f7cc0');
  g.addColorStop(1, '#154f96');
  c.fillStyle = g;
  c.fillRect(TW_X0, TOP, TW_W, FLOOR - TOP);
  // 越深越暗
  const v = c.createLinearGradient(0, TOP, 0, FLOOR);
  v.addColorStop(0, 'rgba(255,255,255,0.18)');
  v.addColorStop(0.15, 'rgba(255,255,255,0)');
  v.addColorStop(1, 'rgba(0,20,50,0.3)');
  c.fillStyle = v;
  c.fillRect(TW_X0, TOP, TW_W, FLOOR - TOP);
  // 水面（溪流段水比較淺，上面露出岩石和蕨類）
  px(c, 'rgba(255,255,255,0.5)', TW_X0, Math.round(TOP + 6), TW_W, 1);
  const bottom = FLOOR - 4;
  // 溪流：大石頭、鵝卵石，左上角一道小瀑布的岩壁
  c.fillStyle = '#6a6a5e';
  c.beginPath();
  c.moveTo(TW_X0, TOP);
  c.lineTo(TW_X0 + 34, TOP);
  c.lineTo(TW_X0 + 30, TOP + 30);
  c.lineTo(TW_X0 + 18, TOP + 50);
  c.lineTo(TW_X0, TOP + 56);
  c.fill();
  c.fillStyle = '#7e7e70';
  c.fillRect(TW_X0, TOP, 26, 4);
  for (let i = 0; i < 6; i += 1) px(c, '#3f7a3c', TW_X0 + 2 + i * 5, TOP + 2 + (i % 2) * 3, 4, 2);
  for (let i = 0; i < 46; i += 1) {
    const x = TW_X0 + rand() * TW_W * 0.32;
    const r = 2 + rand() * 4;
    c.fillStyle = ['#8a8676', '#a09a88', '#6e6a5e', '#b4ae9a'][i % 4] ?? '#8a8676';
    c.beginPath();
    c.ellipse(x, bottom - r * 0.5 + rand() * 3, r * 1.3, r, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (const [x, r] of [[0.08, 10], [0.18, 13], [0.27, 9]] as const) {
    c.fillStyle = '#5e5e54';
    c.beginPath();
    c.ellipse(TW_X0 + TW_W * x, bottom - r * 0.4, r * 1.4, r, 0, Math.PI, 0);
    c.fill();
    px(c, 'rgba(255,255,255,0.18)', Math.round(TW_X0 + TW_W * x - r * 0.6), Math.round(bottom - r * 1.1), Math.round(r * 0.8), 2);
    px(c, '#4f7a3c', Math.round(TW_X0 + TW_W * x - r * 0.5), Math.round(bottom - r * 1.3), Math.round(r), 2);
  }
  // 河川：沙底、水草
  for (let i = 0; i < 26; i += 1) {
    const x = Math.round(TW_X0 + TW_W * (0.33 + rand() * 0.16));
    const h = 10 + rand() * 18;
    for (let k = 0; k < h; k += 2) px(c, k % 4 === 0 ? '#3f8a3a' : '#5aa04a', x + Math.round(Math.sin(k * 0.3 + i) * 1.5), Math.round(bottom - k), 2, 2);
  }
  px(c, '#b8a678', Math.round(TW_X0 + TW_W * 0.3), bottom, Math.round(TW_W * 0.2), 4);
  // 河口紅樹林：從水面往下長的支柱根、泥灘
  px(c, '#6a5a44', Math.round(TW_X0 + TW_W * 0.48), bottom - 2, Math.round(TW_W * 0.14), 6);
  for (let i = 0; i < 9; i += 1) {
    const x = Math.round(TW_X0 + TW_W * (0.49 + i * 0.014));
    c.strokeStyle = '#5a4430';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, TOP + 4);
    c.quadraticCurveTo(x + (i % 2 ? 6 : -6), TOP + 30, x + (i % 2 ? 3 : -4), bottom);
    c.stroke();
  }
  c.fillStyle = '#4a7a3a';
  c.beginPath();
  c.ellipse(TW_X0 + TW_W * 0.555, TOP + 2, TW_W * 0.08, 6, 0, 0, Math.PI);
  c.fill();
  // 珊瑚礁：一叢叢彩色的珊瑚、海葵
  px(c, '#e8dcb0', Math.round(TW_X0 + TW_W * 0.62), bottom, Math.round(TW_W * 0.38), 4);
  const CORAL = ['#f08a9a', '#f6a85a', '#c88ad8', '#f6d65a', '#ff7a6a', '#7ad8a8'];
  for (let i = 0; i < 22; i += 1) {
    const x = Math.round(TW_X0 + TW_W * (0.63 + rand() * 0.18));
    const col = CORAL[i % CORAL.length] ?? '#f08a9a';
    const h = 6 + Math.floor(rand() * 14);
    if (i % 3 === 0) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, bottom, 5 + rand() * 4, h * 0.5, 0, Math.PI, 0);
      c.fill();
      px(c, 'rgba(0,0,0,0.15)', x - 3, bottom - 3, 6, 1);
    } else {
      px(c, col, x, bottom - h, 2, h);
      px(c, col, x - 3, bottom - h * 0.7, 2, h * 0.5);
      px(c, col, x + 3, bottom - h * 0.8, 2, h * 0.5);
      px(c, col, x - 3, bottom - h * 0.7, 4, 1);
    }
  }
  // 大洋：深藍，底下暗暗的礁岩
  c.fillStyle = '#123e72';
  c.beginPath();
  c.moveTo(TW_X0 + TW_W * 0.82, FLOOR);
  for (let x = 0.82; x <= 1.001; x += 0.02) c.lineTo(TW_X0 + TW_W * x, bottom - 6 - Math.sin(x * 40) * 4);
  c.lineTo(TW_X1, FLOOR);
  c.fill();
  // 底下的介紹牌（每一段的名字）
  px(c, '#0b1120', TW_X0, FLOOR, TW_W, 3);
  for (const z of TW_ZONES) {
    const x = TW_X0 + TW_W * z.at;
    px(c, '#e8eef4', Math.round(x - 14), FLOOR + 3, 28, 9);
    px(c, '#2a6a9a', Math.round(x - 14), FLOOR + 3, 28, 1);
    text(c, z.zh, x, FLOOR + 6.5, '#1a2a44', `700 4px ${FONT_TC}`);
    text(c, z.en, x, FLOOR + 10, '#4a6a8a', `600 2.6px ${FONT_TC}`);
  }
}

// 沉船水族箱：沙底、斜躺的古代木船（斷掉的桅杆、船肋）、陶罐
const WR_X0 = AQ.wreckTank.x0 * T;
const WR_X1 = AQ.wreckTank.x1 * T;
function paintWreckTank(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = c.createLinearGradient(0, TOP, 0, FLOOR);
  g.addColorStop(0, '#3a9ac4');
  g.addColorStop(1, '#14507e');
  c.fillStyle = g;
  c.fillRect(WR_X0, TOP, WR_X1 - WR_X0, FLOOR - TOP);
  px(c, 'rgba(255,255,255,0.45)', WR_X0, Math.round(TOP + 5), WR_X1 - WR_X0, 1);
  c.fillStyle = '#c8b68a';
  c.beginPath();
  c.moveTo(WR_X0, FLOOR);
  c.lineTo(WR_X0, FLOOR - 12);
  c.quadraticCurveTo((WR_X0 + WR_X1) / 2, FLOOR - 22, WR_X1, FLOOR - 10);
  c.lineTo(WR_X1, FLOOR);
  c.fill();
  // 船身（斜躺，一半埋在沙裡）
  const cx = (WR_X0 + WR_X1) / 2 + 6;
  const by = FLOOR - 14;
  c.fillStyle = '#4a3422';
  c.beginPath();
  c.moveTo(cx - 52, by - 4);
  c.quadraticCurveTo(cx - 10, by + 14, cx + 46, by - 18);
  c.lineTo(cx + 40, by - 30);
  c.quadraticCurveTo(cx - 10, by - 6, cx - 50, by - 16);
  c.closePath();
  c.fill();
  // 船板的線、破洞
  c.strokeStyle = '#6a4c30';
  c.lineWidth = 1;
  for (let k = 0; k < 4; k += 1) {
    c.beginPath();
    c.moveTo(cx - 50, by - 13 + k * 3);
    c.quadraticCurveTo(cx - 8, by + 2 + k * 3, cx + 42, by - 27 + k * 3);
    c.stroke();
  }
  px(c, '#1a2a3a', Math.round(cx - 6), by - 10, 10, 6);
  px(c, '#1a2a3a', Math.round(cx + 18), by - 20, 6, 5);
  // 船肋（露出來的骨架）
  c.strokeStyle = '#5a4028';
  c.lineWidth = 2;
  for (let k = 0; k < 5; k += 1) {
    const x = cx - 40 + k * 8;
    c.beginPath();
    c.moveTo(x, by - 12 + k);
    c.quadraticCurveTo(x - 2, by - 30, x + 4, by - 36 + k * 2);
    c.stroke();
  }
  // 斷掉的桅杆
  c.strokeStyle = '#5a4028';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx + 10, by - 14);
  c.lineTo(cx + 30, by - 58);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx + 18, by - 40);
  c.lineTo(cx + 40, by - 36);
  c.stroke();
  // 陶罐、錨
  for (const [x, s] of [[WR_X0 + 12, 1], [WR_X0 + 22, 0.8], [WR_X1 - 16, 0.9]] as const) {
    c.fillStyle = '#a8603a';
    c.beginPath();
    c.ellipse(x, FLOOR - 10, 4 * s, 5 * s, 0.3, 0, Math.PI * 2);
    c.fill();
    px(c, '#8a4a2a', Math.round(x - 1), Math.round(FLOOR - 16 * s), 3, 3);
  }
  c.strokeStyle = '#3a3a3a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(WR_X1 - 30, FLOOR - 28);
  c.lineTo(WR_X1 - 30, FLOOR - 12);
  c.moveTo(WR_X1 - 36, FLOOR - 15);
  c.quadraticCurveTo(WR_X1 - 30, FLOOR - 8, WR_X1 - 24, FLOOR - 15);
  c.stroke();
  for (let i = 0; i < 14; i += 1) px(c, '#3f8a5a', Math.round(WR_X0 + rand() * (WR_X1 - WR_X0)), Math.round(FLOOR - 10 - rand() * 8), 1, 4 + Math.floor(rand() * 5));
}

// 白鯨的水族箱：冷冷的淡藍色、灰色岩壁
const BL_X0 = AQ.belugaTank.x0 * T;
const BL_X1 = AQ.belugaTank.x1 * T;
function paintBelugaTank(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = c.createLinearGradient(0, TOP, 0, FLOOR);
  g.addColorStop(0, '#9ad6ee');
  g.addColorStop(0.5, '#4aa6d4');
  g.addColorStop(1, '#2a74a8');
  c.fillStyle = g;
  c.fillRect(BL_X0, TOP, BL_X1 - BL_X0, FLOOR - TOP);
  px(c, 'rgba(255,255,255,0.6)', BL_X0, Math.round(TOP + 5), BL_X1 - BL_X0, 1);
  // 岩壁（左右兩邊、底部）
  c.fillStyle = '#7a8a96';
  c.beginPath();
  c.moveTo(BL_X0, FLOOR);
  c.lineTo(BL_X0, TOP + 20);
  c.lineTo(BL_X0 + 14, TOP + 34);
  c.lineTo(BL_X0 + 10, TOP + 60);
  c.lineTo(BL_X0 + 30, FLOOR - 8);
  c.lineTo(BL_X1 - 40, FLOOR - 6);
  c.lineTo(BL_X1 - 18, FLOOR - 20);
  c.lineTo(BL_X1 - 12, TOP + 30);
  c.lineTo(BL_X1, TOP + 14);
  c.lineTo(BL_X1, FLOOR);
  c.fill();
  c.fillStyle = '#9aaab4';
  for (let i = 0; i < 16; i += 1) px(c, '#9aaab4', Math.round(BL_X0 + rand() * (BL_X1 - BL_X0)), Math.round(FLOOR - 6 - rand() * 4), 4 + Math.floor(rand() * 6), 1);
  px(c, '#a8b8c2', BL_X0 + 2, TOP + 22, 8, 1);
  px(c, '#a8b8c2', BL_X1 - 10, TOP + 18, 7, 1);
}

// 企鵝區：上面是白色的冰岩（企鵝站著走）、下面是冰冷的水
const PG_X0 = AQ.penguinTank.x0 * T;
const PG_X1 = AQ.penguinTank.x1 * T;
const ICE_Y = AQ.iceLine * T;
function paintPenguinTank(c: CanvasRenderingContext2D, rand: () => number): void {
  // 背景牆（冷冷的灰藍）
  const bg = c.createLinearGradient(0, TOP, 0, ICE_Y);
  bg.addColorStop(0, '#c8dcea');
  bg.addColorStop(1, '#a8c4d8');
  c.fillStyle = bg;
  c.fillRect(PG_X0, TOP, PG_X1 - PG_X0, ICE_Y - TOP);
  // 後面高一點的冰岩
  c.fillStyle = '#e8f2f8';
  c.beginPath();
  c.moveTo(PG_X0, ICE_Y);
  c.lineTo(PG_X0, TOP + 14);
  c.lineTo(PG_X0 + 18, TOP + 8);
  c.lineTo(PG_X0 + 30, TOP + 18);
  c.lineTo(PG_X0 + 48, TOP + 10);
  c.lineTo(PG_X0 + 70, TOP + 20);
  c.lineTo(PG_X0 + 90, TOP + 12);
  c.lineTo(PG_X1, TOP + 22);
  c.lineTo(PG_X1, ICE_Y);
  c.fill();
  c.fillStyle = '#c8dcea';
  for (let i = 0; i < 10; i += 1) px(c, '#c8dcea', Math.round(PG_X0 + rand() * (PG_X1 - PG_X0)), Math.round(TOP + 20 + rand() * 18), 6, 1);
  // 冰台（企鵝走的那一層）：前緣一條藍白的冰
  px(c, '#f4fafe', PG_X0, ICE_Y - 6, PG_X1 - PG_X0, 6);
  px(c, '#bcd8ea', PG_X0, ICE_Y, PG_X1 - PG_X0, 2);
  // 水
  const g = c.createLinearGradient(0, ICE_Y, 0, FLOOR);
  g.addColorStop(0, '#5ab4dc');
  g.addColorStop(1, '#1e6aa0');
  c.fillStyle = g;
  c.fillRect(PG_X0, ICE_Y + 2, PG_X1 - PG_X0, FLOOR - ICE_Y - 2);
  px(c, 'rgba(255,255,255,0.6)', PG_X0, ICE_Y + 2, PG_X1 - PG_X0, 1);
  for (let i = 0; i < 8; i += 1) px(c, '#e8f2f8', Math.round(PG_X0 + rand() * (PG_X1 - PG_X0 - 10)), FLOOR - 5, 8, 3);
}

// 珊瑚王國館的大水池（俯視）
const PL = { x0: AQ.pool.x0 * T, x1: AQ.pool.x1 * T, y0: AQ.pool.y0 * T, y1: AQ.pool.y1 * T };
const TN = { y0: AQ.tunnel.y0 * T, y1: AQ.tunnel.y1 * T };
function paintPool(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = c.createLinearGradient(0, PL.y0, 0, PL.y1);
  g.addColorStop(0, '#1a6aa4');
  g.addColorStop(0.5, '#2386bc');
  g.addColorStop(1, '#1a6aa4');
  c.fillStyle = g;
  c.fillRect(PL.x0, PL.y0, PL.x1 - PL.x0, PL.y1 - PL.y0);
  // 水底的沙（淺色斑）
  for (let i = 0; i < 40; i += 1) {
    c.fillStyle = 'rgba(240,230,190,0.22)';
    c.beginPath();
    c.ellipse(PL.x0 + rand() * (PL.x1 - PL.x0), PL.y0 + rand() * (PL.y1 - PL.y0), 10 + rand() * 18, 4 + rand() * 5, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 礁石
  for (let i = 0; i < 22; i += 1) {
    const x = PL.x0 + 10 + rand() * (PL.x1 - PL.x0 - 20);
    const top = rand() < 0.5;
    const y = top ? PL.y0 + 8 + rand() * (TN.y0 - PL.y0 - 20) : TN.y1 + 10 + rand() * (PL.y1 - TN.y1 - 20);
    const rx = 8 + rand() * 12;
    c.fillStyle = 'rgba(40,70,90,0.6)';
    c.beginPath();
    c.ellipse(x, y + 2, rx, rx * 0.55, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(110,140,140,0.65)';
    c.beginPath();
    c.ellipse(x - 1, y, rx * 0.8, rx * 0.4, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 珊瑚：鹿角、腦紋、桌形、海葵
  const CORAL = ['#f08a9a', '#f6a85a', '#c88ad8', '#f6d65a', '#ff7a6a', '#7ad8a8', '#ffb4c8'];
  for (let i = 0; i < 120; i += 1) {
    const x = Math.round(PL.x0 + 6 + rand() * (PL.x1 - PL.x0 - 12));
    const top = rand() < 0.5;
    const y = Math.round(top ? PL.y0 + 6 + rand() * (TN.y0 - PL.y0 - 14) : TN.y1 + 8 + rand() * (PL.y1 - TN.y1 - 14));
    const col = CORAL[Math.floor(rand() * CORAL.length)] ?? '#f08a9a';
    const kind = Math.floor(rand() * 4);
    c.globalAlpha = 0.9;
    if (kind === 0) {
      px(c, col, x, y, 1, 5);
      px(c, col, x - 2, y + 1, 2, 1);
      px(c, col, x - 2, y - 1, 1, 2);
      px(c, col, x + 1, y + 2, 2, 1);
      px(c, col, x + 2, y, 1, 2);
    } else if (kind === 1) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, 3 + rand() * 2, 0, Math.PI * 2);
      c.fill();
      px(c, 'rgba(0,0,0,0.18)', x - 2, y, 4, 1);
    } else if (kind === 2) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2);
      c.fill();
      px(c, 'rgba(255,255,255,0.25)', x - 3, y - 1, 5, 1);
    } else {
      for (let k = 0; k < 5; k += 1) px(c, col, x + Math.round(Math.cos(k * 1.26) * 3), y + Math.round(Math.sin(k * 1.26) * 3), 1, 1);
      px(c, '#fff3', x, y, 1, 1);
    }
    c.globalAlpha = 1;
  }
  // 水池的邊（水泥＋壓克力邊）
  px(c, '#5a6e88', PL.x0, PL.y0, PL.x1 - PL.x0, 2);
  px(c, '#5a6e88', PL.x0, PL.y1 - 2, PL.x1 - PL.x0, 2);
  // 海底隧道的地板：中間兩條輸送帶（灰色、黃邊），兩邊走道
  px(c, '#2a3858', PL.x0, TN.y0, PL.x1 - PL.x0, TN.y1 - TN.y0);
  for (const [a, b] of [[TN.y0 + 6, TN.y0 + 17], [TN.y1 - 17, TN.y1 - 6]] as const) {
    px(c, '#4a5264', PL.x0 + 8, a, PL.x1 - PL.x0 - 16, b - a);
    px(c, '#e8c040', PL.x0 + 8, a, PL.x1 - PL.x0 - 16, 1);
    px(c, '#e8c040', PL.x0 + 8, b - 1, PL.x1 - PL.x0 - 16, 1);
    for (let x = PL.x0 + 10; x < PL.x1 - 10; x += 4) px(c, '#3a4252', x, a + 2, 1, b - a - 4);
  }
  // 隧道兩邊的壓克力牆腳（亮亮的邊）
  px(c, '#9ad8f0', PL.x0, TN.y0 - 2, PL.x1 - PL.x0, 2);
  px(c, '#9ad8f0', PL.x0, TN.y1, PL.x1 - PL.x0, 2);
  px(c, 'rgba(255,255,255,0.4)', PL.x0, TN.y0 - 3, PL.x1 - PL.x0, 1);
}

// 大洋池（主水族箱，立面）
const MT = { x0: AQ.mainTank.x0 * T, x1: AQ.mainTank.x1 * T, y0: AQ.mainTank.y0 * T + 4, y1: AQ.mainTank.y1 * T };
function paintMainTank(c: CanvasRenderingContext2D, rand: () => number): void {
  const g = c.createLinearGradient(0, MT.y0, 0, MT.y1);
  g.addColorStop(0, '#4ab4e0');
  g.addColorStop(0.35, '#1f82c0');
  g.addColorStop(1, '#0f4a86');
  c.fillStyle = g;
  c.fillRect(MT.x0, MT.y0, MT.x1 - MT.x0, MT.y1 - MT.y0);
  px(c, 'rgba(255,255,255,0.55)', MT.x0, MT.y0 + 4, MT.x1 - MT.x0, 1);
  // 底下的珊瑚礁岩、沙
  c.fillStyle = '#d8c89a';
  c.fillRect(MT.x0, MT.y1 - 6, MT.x1 - MT.x0, 6);
  c.fillStyle = '#3a5a6a';
  c.beginPath();
  c.moveTo(MT.x0, MT.y1);
  c.lineTo(MT.x0, MT.y1 - 34);
  c.lineTo(MT.x0 + 20, MT.y1 - 40);
  c.lineTo(MT.x0 + 44, MT.y1 - 22);
  c.lineTo(MT.x0 + 70, MT.y1 - 14);
  c.lineTo(MT.x0 + 90, MT.y1 - 6);
  c.lineTo(MT.x1 - 90, MT.y1 - 6);
  c.lineTo(MT.x1 - 60, MT.y1 - 24);
  c.lineTo(MT.x1 - 30, MT.y1 - 30);
  c.lineTo(MT.x1, MT.y1 - 44);
  c.lineTo(MT.x1, MT.y1);
  c.fill();
  const CORAL = ['#f08a9a', '#f6a85a', '#c88ad8', '#f6d65a', '#ff7a6a', '#7ad8a8'];
  for (let i = 0; i < 40; i += 1) {
    const left = i % 2 === 0;
    const x = Math.round(left ? MT.x0 + rand() * 80 : MT.x1 - rand() * 84);
    const y = Math.round(MT.y1 - 4 - rand() * (left ? 28 : 34));
    const col = CORAL[i % CORAL.length] ?? '#f08a9a';
    px(c, col, x, y - 4, 2, 6);
    px(c, col, x - 2, y - 2, 2, 3);
    px(c, col, x + 2, y - 3, 2, 3);
  }
  for (let i = 0; i < 10; i += 1) {
    const x = Math.round(MT.x0 + 100 + rand() * (MT.x1 - MT.x0 - 200));
    px(c, '#6a8a6a', x, MT.y1 - 10, 1, 4);
    px(c, '#a89a70', x - 4, MT.y1 - 6, 10, 1);
  }
}

export function paintAquariumGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(669);
  // 北牆（水族箱上面的牆）
  px(c, '#0b1120', 0, 0, W, Math.round(TOP) + 2);
  // 北邊展館的地毯：靠水族箱的地上有一點水光
  paintCarpet(c, { x0: 0, y0: AQ.tankTop, x1: AQ.W, y1: AQ.wallA.y0 }, rand);
  const glowRow = c.createLinearGradient(0, FLOOR, 0, FLOOR + 3 * T);
  glowRow.addColorStop(0, 'rgba(70,170,220,0.28)');
  glowRow.addColorStop(1, 'rgba(70,170,220,0)');
  c.fillStyle = glowRow;
  c.fillRect(0, FLOOR, W, 3 * T);
  // 北牆的水族箱
  px(c, '#0b1120', 0, Math.round(TOP), W, Math.round(FLOOR - TOP));
  paintTaiwanTank(c, rand);
  paintWreckTank(c, rand);
  paintBelugaTank(c, rand);
  paintPenguinTank(c, rand);
  // 西邊走廊、東邊走道、階梯、大廳
  paintCarpet(c, { x0: 0, y0: AQ.wallA.y1, x1: AQ.pool.x0, y1: AQ.wallB.y0 }, rand);
  paintCarpet(c, { x0: AQ.eastWalk.x0, y0: AQ.wallA.y1, x1: AQ.W, y1: AQ.wallB.y0 }, rand);
  paintPool(c, rand);
  paintMainTank(c, rand);
  // 大洋池前的階梯（三層，每層前緣一條藍色的地燈）
  const st = AQ.steps;
  const tiers = 3;
  for (let k = 0; k < tiers; k += 1) {
    const y0 = (st.y0 + ((st.y1 - st.y0) / tiers) * k) * T;
    const y1 = (st.y0 + ((st.y1 - st.y0) / tiers) * (k + 1)) * T;
    px(c, k % 2 === 0 ? '#243256' : '#2a3a62', AQ.mainTank.x0 * T + 6, Math.round(y0), Math.round((AQ.W - AQ.mainTank.x0) * T - 6), Math.round(y1 - y0));
    px(c, '#3a4e7e', AQ.mainTank.x0 * T + 6, Math.round(y1) - 3, Math.round((AQ.W - AQ.mainTank.x0) * T - 6), 2);
    for (let x = AQ.mainTank.x0 * T + 14; x < W - 8; x += 22) px(c, '#5ad0ff', x, Math.round(y1) - 2, 2, 1);
  }
  const mglow = c.createLinearGradient(0, MT.y1, 0, MT.y1 + 3 * T);
  mglow.addColorStop(0, 'rgba(70,170,230,0.3)');
  mglow.addColorStop(1, 'rgba(70,170,230,0)');
  c.fillStyle = mglow;
  c.fillRect(MT.x0, MT.y1, MT.x1 - MT.x0, 3 * T);
  // 大廳：淺色石材地板，中間一條藍色波浪的拼花
  const lb = AQ.lobby;
  px(c, '#cdd6de', 0, lb.y0 * T, W, (AQ.facade.y1 - lb.y0) * T);
  for (let x = 0; x < W; x += 32) {
    for (let y = lb.y0 * T; y < AQ.facade.y0 * T; y += 32) {
      px(c, '#c0cad4', x, Math.round(y), 1, 32);
      px(c, '#c0cad4', x, Math.round(y), 32, 1);
    }
  }
  for (let x = 0; x < W; x += 2) {
    const y = (lb.y0 + 4.6) * T + Math.sin(x * 0.05) * 4;
    px(c, '#4a8ac0', x, Math.round(y), 2, 3);
    px(c, '#8ac0e0', x, Math.round(y + 6), 2, 1);
  }
  // 紀念品店（木地板）
  const gs = AQ.giftShop;
  px(c, '#c8a070', gs.x0 * T, lb.y0 * T, (gs.x1 - gs.x0) * T, (lb.y1 - lb.y0) * T);
  for (let y = lb.y0 * T; y < lb.y1 * T; y += 6) px(c, '#b48c5c', gs.x0 * T, Math.round(y), (gs.x1 - gs.x0) * T, 1);
  // 隔牆（開口的地上也要鋪地毯，不然晚上那一格是透明的、會被夜色染成一塊紫色）
  paintCarpet(c, { x0: 0, y0: AQ.wallA.y0, x1: AQ.W, y1: AQ.wallA.y1 }, rand);
  paintCarpet(c, { x0: 0, y0: AQ.wallB.y0, x1: AQ.W, y1: AQ.wallB.y1 }, rand);
  paintWall(c, AQ.wallA.y0, AQ.wallA.y1, [[AQ.westHall.x0, AQ.westHall.x1], [AQ.eastWalk.x0, AQ.eastWalk.x1]]);
  paintWall(c, AQ.wallB.y0, AQ.wallB.y1, [[AQ.westHall.x0, AQ.westHall.x1], [AQ.eastWalk.x0, AQ.eastWalk.x1]]);
  // 地圖的東西兩邊是外牆
  px(c, '#0b1120', 0, 0, Math.round(AQ.westHall.x0 * T), Math.round(AQ.facade.y0 * T));
  px(c, '#0b1120', W - 8, 0, 8, Math.round(AQ.facade.y0 * T));
  paintOutside(c, rand);
  paintFacade(c);
}

// 正門的南牆（從館外看到的牆面）：上面一條藍色波浪的屋簷、一排藍玻璃窗、館名
function paintFacade(c: CanvasRenderingContext2D): void {
  const f = AQ.facade;
  const y0 = Math.round(f.y0 * T);
  const y1 = Math.round(f.y1 * T);
  const dx0 = Math.round(AQ.door.x0 * T);
  const dx1 = Math.round(AQ.door.x1 * T);
  for (const [a, b] of [[0, dx0], [dx1, W]] as const) {
    // 牆面
    px(c, '#eef2f4', a, y0 + 8, b - a, y1 - y0 - 8);
    px(c, '#d4dce2', a, y1 - 3, b - a, 3);
    // 藍玻璃窗帶
    px(c, '#2a5a8a', a, y0 + 16, b - a, 12);
    for (let x = a + 6; x < b; x += 18) px(c, '#8ac8ea', x, y0 + 17, 1, 10);
    px(c, 'rgba(255,255,255,0.35)', a, y0 + 17, b - a, 1);
    // 藍色波浪的屋簷（一個個浪頭，白色浪花）
    c.fillStyle = '#1f6fb8';
    c.beginPath();
    c.moveTo(a, y0 + 10);
    for (let x = a; x <= b; x += 2) c.lineTo(x, y0 + 4 - Math.abs(Math.sin(x * 0.045)) * 6);
    c.lineTo(b, y0 + 12);
    c.lineTo(a, y0 + 12);
    c.closePath();
    c.fill();
    px(c, '#155a9a', a, y0 + 10, b - a, 3);
    for (let x = a; x < b; x += 2) px(c, '#e8f6ff', x, Math.round(y0 + 3 - Math.abs(Math.sin(x * 0.045)) * 6), 2, 1);
  }
  // 館名（左右兩邊的牆上）
  text(c, '國立海洋生物博物館', dx0 / 2, y1 - 8, '#1f4f7a', `900 7px ${FONT_TC}`);
  text(c, 'NATIONAL MUSEUM OF MARINE BIOLOGY & AQUARIUM', (dx1 + W) / 2, y1 - 8, '#1f4f7a', `700 4.4px ${FONT_TC}`);
  // 門口的地墊
  px(c, '#3a4a5e', dx0, y0 + 4, dx1 - dx0, y1 - y0 - 6);
  for (let y = y0 + 6; y < y1 - 2; y += 3) px(c, '#4a5a70', dx0 + 2, y, dx1 - dx0 - 4, 1);
  // 自動門的框（開著）
  px(c, '#9aa8b8', dx0 - 3, y0 + 6, 3, y1 - y0 - 6);
  px(c, '#9aa8b8', dx1, y0 + 6, 3, y1 - y0 - 6);
  px(c, 'rgba(160,210,240,0.5)', dx0, y0 + 6, 10, y1 - y0 - 8);
  px(c, 'rgba(160,210,240,0.5)', dx1 - 10, y0 + 6, 10, y1 - y0 - 8);
}

// 館外：廣場、龜山、公路、海邊步道、海
function paintOutside(c: CanvasRenderingContext2D, rand: () => number): void {
  const pz = AQ.plaza;
  // 廣場：淺色地磚，鋪一條條海浪紋
  px(c, '#e2ddd0', 0, pz.y0 * T, W, (AQ.road.y0 - pz.y0) * T);
  for (let x = 0; x < W; x += 16) {
    for (let y = pz.y0 * T; y < AQ.road.y0 * T; y += 16) {
      px(c, '#d4cebe', x, Math.round(y), 16, 1);
      px(c, '#d4cebe', x, Math.round(y), 1, 16);
    }
  }
  for (let k = 0; k < 2; k += 1) {
    for (let x = 0; x < W; x += 2) {
      const y = (pz.y0 + 1.6 + k * 3.8) * T + Math.sin(x * 0.04 + k) * 5;
      px(c, '#9ac4dc', x, Math.round(y), 2, 2);
    }
  }
  // 草地
  for (const [x0, y0, x1, y1] of [[0.4, 32.8, 11.6, 35.2], [14, 37.2, 21, 38.4], [34.6, 37.6, 46.6, 38.4]] as const) {
    px(c, '#6aa84a', x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    for (let i = 0; i < (x1 - x0) * 6; i += 1) px(c, '#4f8a3c', Math.floor((x0 + rand() * (x1 - x0)) * T), Math.floor((y0 + rand() * (y1 - y0)) * T), 1, 2);
  }
  // 龜山：綠色的小山，步道的石階彎彎曲曲上去
  const hl = AQ.hill;
  c.fillStyle = '#4a8a3c';
  c.beginPath();
  c.moveTo(hl.x0 * T, hl.y1 * T);
  c.quadraticCurveTo((hl.x0 + 1) * T, (hl.y0 - 0.2) * T, (hl.x0 + 4.4) * T, (hl.y0 - 0.2) * T);
  c.lineTo(W, (hl.y0 - 0.2) * T);
  c.lineTo(W, hl.y1 * T);
  c.closePath();
  c.fill();
  for (let i = 0; i < 70; i += 1) {
    c.fillStyle = ['#2f6a34', '#3d7a3c', '#5a9a4a', '#6aa84a'][i % 4] ?? '#3d7a3c';
    c.beginPath();
    c.arc((hl.x0 + 1.4 + rand() * (AQ.W - hl.x0 - 1.4)) * T, (hl.y0 + 0.4 + rand() * (hl.y1 - hl.y0 - 1)) * T, 4 + rand() * 6, 0, Math.PI * 2);
    c.fill();
  }
  // 步道石階
  for (let k = 0; k < 12; k += 1) {
    const t = k / 11;
    const x = (hl.x0 + 1.8 + t * 5 + Math.sin(t * 6) * 1.2) * T;
    const y = (hl.y1 - 0.5 - t * 5) * T;
    px(c, '#c8b898', Math.round(x - 5), Math.round(y), 10, 3);
    px(c, '#a89878', Math.round(x - 5), Math.round(y) + 3, 10, 1);
  }
  // 山腳的珊瑚礁岩
  for (let i = 0; i < 6; i += 1) {
    c.fillStyle = '#a99c86';
    c.beginPath();
    c.ellipse((hl.x0 + 1 + i * 1.3) * T, (hl.y1 - 0.2) * T, 8, 4, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 濱海公路
  road(c, { x0: 0, y0: AQ.road.y0, x1: AQ.W, y1: AQ.road.y1 }, rand);
  px(c, '#bfbfbf', 0, AQ.road.y0 * T - 2, W, 2);
  // 公車灣的黃線
  for (let x = (AQ.busStop.x - 3) * T; x < (AQ.busStop.x + 3) * T; x += 8) px(c, '#e8c040', Math.round(x), Math.round(AQ.road.y0 * T + 2), 4, 1);
  text(c, 'BUS', AQ.busStop.x * T, AQ.road.y0 * T + 8, 'rgba(255,255,255,0.7)', `700 6px ${FONT_TC}`);
  // 海邊步道（木棧道）
  const pm = AQ.promenade;
  px(c, '#b48a5a', 0, pm.y0 * T, W, (pm.y1 - pm.y0) * T);
  for (let x = 0; x < W; x += 6) px(c, '#9a7246', x, pm.y0 * T, 1, (pm.y1 - pm.y0) * T);
  px(c, '#d8b080', 0, pm.y0 * T, W, 1);
  // 海：後灣的海（近岸淺綠、遠一點深藍），岸邊幾塊礁岩
  const sea = c.createLinearGradient(0, AQ.sea * T, 0, H);
  sea.addColorStop(0, '#5ac8d0');
  sea.addColorStop(0.4, '#2a9ac4');
  sea.addColorStop(1, '#1a6aa4');
  c.fillStyle = sea;
  c.fillRect(0, AQ.sea * T, W, H - AQ.sea * T);
  for (const x of [3, 15, 36, 47, 53]) {
    c.fillStyle = '#7a6e5c';
    c.beginPath();
    c.ellipse(x * T, (AQ.sea + 0.7) * T, 10, 4, 0, 0, Math.PI * 2);
    c.fill();
    px(c, '#a99c86', x * T - 6, Math.round((AQ.sea + 0.5) * T), 8, 2);
  }
  // 步道的欄杆
  for (let x = 4; x < W; x += 16) px(c, '#e8e2d4', x, Math.round(AQ.sea * T) - 6, 2, 6);
  px(c, '#f2eee4', 0, Math.round(AQ.sea * T) - 6, W, 2);
}

// ── 北牆的水族箱（會動的）──
// 台灣水域館：每一段有自己的魚（zone 是水族箱寬度的比例，y 是水族箱高度的比例）
type TankFish = { z0: number; z1: number; y: number; speed: number; phase: number; len: number; body: string; belly?: string; stripe?: string; n: number };
const TW_FISH: TankFish[] = [
  // 高山溪流：台灣鏟頜魚（苦花）、櫻花鉤吻鮭
  { z0: 0.06, z1: 0.3, y: 0.62, speed: 0.06, phase: 0, len: 6, body: '#8a9a7a', belly: '#d8dcc8', n: 4 },
  { z0: 0.1, z1: 0.28, y: 0.42, speed: 0.045, phase: 0.7, len: 9, body: '#8a8a6a', belly: '#e8b0a8', stripe: '#5a5a48', n: 2 },
  // 河川：鯝魚、溪哥（雄魚身上有紅藍條紋）
  { z0: 0.3, z1: 0.48, y: 0.55, speed: 0.05, phase: 0.3, len: 8, body: '#9aa088', belly: '#e0e0d0', n: 3 },
  { z0: 0.31, z1: 0.47, y: 0.75, speed: 0.07, phase: 1.1, len: 6, body: '#6a9ac0', stripe: '#d85a5a', n: 3 },
  // 河口：烏魚（豆仔魚）
  { z0: 0.48, z1: 0.62, y: 0.4, speed: 0.06, phase: 0.5, len: 9, body: '#a8b4bc', belly: '#e8eef2', n: 3 },
  // 珊瑚礁：小丑魚、藍倒吊、黃色的蝶魚、神仙魚
  { z0: 0.62, z1: 0.82, y: 0.78, speed: 0.04, phase: 0.2, len: 5, body: '#f6802a', stripe: '#ffffff', n: 3 },
  { z0: 0.62, z1: 0.82, y: 0.5, speed: 0.06, phase: 1.3, len: 7, body: '#2a5ad8', belly: '#f6d03a', n: 3 },
  { z0: 0.63, z1: 0.83, y: 0.32, speed: 0.05, phase: 0.9, len: 6, body: '#f6d03a', stripe: '#1a1a1a', n: 4 },
  // 大洋：鬼頭刀、鮪魚、一小群銀色的魚
  { z0: 0.8, z1: 0.99, y: 0.38, speed: 0.07, phase: 0.1, len: 16, body: '#3aa070', belly: '#f0d040', n: 1 },
  { z0: 0.8, z1: 0.99, y: 0.6, speed: 0.09, phase: 1.5, len: 18, body: '#24406a', belly: '#c8d4e0', n: 1 },
  { z0: 0.82, z1: 0.98, y: 0.25, speed: 0.08, phase: 0.6, len: 5, body: '#c8d8e8', n: 8 },
];
function drawTankFish(c: CanvasRenderingContext2D, list: TankFish[], x0: number, w: number, y0: number, h: number, seconds: number): void {
  list.forEach((f, fi) => {
    for (let k = 0; k < f.n; k += 1) {
      const p = pingPong(seconds, f.speed * (1 + (k % 3) * 0.08), f.phase + k * 0.11);
      const x = x0 + w * (f.z0 + (f.z1 - f.z0) * p.k) + Math.sin(k * 2.1) * 3;
      const y = y0 + h * f.y + Math.sin(seconds * 0.8 + k * 1.7 + fi) * 3 + (k % 3) * 3 - 3;
      fishSide(c, x, y, p.dir, f.len, f.body, f.belly, f.stripe, Math.sin(seconds * 6 + k) * 0.8);
    }
  });
}
function drawTaiwanTank(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(TW_X0, TOP, TW_W, FLOOR - TOP);
  c.clip();
  // 左上角的小瀑布
  for (let k = 0; k < 14; k += 1) {
    const t = (d.seconds * 0.9 + k / 14) % 1;
    px(c, `rgba(255,255,255,${0.75 - t * 0.5})`, TW_X0 + 28 + (k % 4) * 2, Math.round(TOP + t * 46), 1, 4);
  }
  for (let k = 0; k < 4; k += 1) px(c, `rgba(255,255,255,${0.4 + 0.3 * Math.sin(d.seconds * 5 + k)})`, TW_X0 + 22 + k * 5, TOP + 46, 4, 1);
  lightRays(c, TW_X0, TOP, TW_W, FLOOR - TOP, d.seconds, 7);
  drawTankFish(c, TW_FISH, TW_X0, TW_W, TOP, FLOOR - TOP, d.seconds);
  // 河口泥灘上的彈塗魚（偶爾跳一下）
  for (let k = 0; k < 3; k += 1) {
    const x = TW_X0 + TW_W * (0.5 + k * 0.035);
    const hop = Math.max(0, Math.sin(d.seconds * 1.5 + k * 2.2)) ** 6 * 6;
    px(c, '#6a5a3a', Math.round(x), Math.round(FLOOR - 9 - hop), 5, 2);
    px(c, '#4a3a22', Math.round(x + 3), Math.round(FLOOR - 10 - hop), 1, 1);
  }
  // 大洋那段的一隻大海龜慢慢游
  const tp = pingPong(d.seconds, 0.025, 0.4);
  const tx = TW_X0 + TW_W * (0.84 + 0.12 * tp.k);
  c.fillStyle = '#6a5a32';
  c.beginPath();
  c.ellipse(tx, FLOOR - 30, 9, 4, 0, 0, Math.PI * 2);
  c.fill();
  px(c, '#6a8a54', Math.round(tx + tp.dir * 9 - 2), FLOOR - 32, 4, 3);
  px(c, '#5a7a4a', Math.round(tx - 2), Math.round(FLOOR - 26 + Math.sin(d.seconds * 2) * 2), 6, 2);
  bubbles(c, TW_X0 + TW_W * 0.72, FLOOR - 8, 60, d.seconds, 5, 0.35);
  c.restore();
  tankFrame(c, TW_X0, TOP, TW_X1, FLOOR, '台灣水域館', 'TAIWAN WATERS');
}

// 沉船：大石斑在船邊、一群黃色的笛鯛、船的破洞冒泡
const WR_FISH: TankFish[] = [
  { z0: 0.1, z1: 0.8, y: 0.45, speed: 0.03, phase: 0.2, len: 16, body: '#7a6a4a', belly: '#a8987a', stripe: '#5a4a32', n: 1 },
  { z0: 0.05, z1: 0.95, y: 0.28, speed: 0.06, phase: 0.8, len: 6, body: '#f0c040', belly: '#f8f0d0', n: 7 },
  { z0: 0.2, z1: 0.9, y: 0.62, speed: 0.05, phase: 1.4, len: 7, body: '#d86a5a', belly: '#f0d0c8', n: 3 },
];
function drawWreckTank(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(WR_X0, TOP, WR_X1 - WR_X0, FLOOR - TOP);
  c.clip();
  lightRays(c, WR_X0, TOP, WR_X1 - WR_X0, FLOOR - TOP, d.seconds, 3);
  drawTankFish(c, WR_FISH, WR_X0, WR_X1 - WR_X0, TOP, FLOOR - TOP, d.seconds);
  bubbles(c, (WR_X0 + WR_X1) / 2 + 2, FLOOR - 22, 60, d.seconds, 5, 0.4);
  c.restore();
  tankFrame(c, WR_X0, TOP, WR_X1, FLOOR, '古代沉船', 'SHIPWRECK');
}

// 白鯨（側面）：白白圓圓的身體、額頭鼓鼓的（額隆）、小小的鰭、尾鰭上下擺
function beluga(c: CanvasRenderingContext2D, x: number, y: number, dir: number, len: number, seconds: number): void {
  const kick = Math.sin(seconds * 2.4 + x * 0.02) * 3;
  const h = len * 0.3;
  c.fillStyle = 'rgba(20,60,100,0.18)';
  c.beginPath();
  c.ellipse(x, y + h * 0.9, len * 0.4, 2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f2f6f8';
  c.beginPath();
  // 身體：前面圓、後面收細
  c.moveTo(x + dir * len * 0.5, y + h * 0.05);
  c.bezierCurveTo(x + dir * len * 0.5, y - h * 0.75, x + dir * len * 0.2, y - h * 0.65, x - dir * len * 0.05, y - h * 0.5);
  c.quadraticCurveTo(x - dir * len * 0.3, y - h * 0.35, x - dir * len * 0.42, y + kick * 0.3);
  c.quadraticCurveTo(x - dir * len * 0.3, y + h * 0.45, x, y + h * 0.5);
  c.quadraticCurveTo(x + dir * len * 0.42, y + h * 0.55, x + dir * len * 0.5, y + h * 0.05);
  c.fill();
  // 尾鰭
  c.beginPath();
  c.moveTo(x - dir * len * 0.4, y + kick * 0.3);
  c.lineTo(x - dir * len * 0.56, y - 4 + kick);
  c.lineTo(x - dir * len * 0.52, y + kick * 0.6);
  c.lineTo(x - dir * len * 0.56, y + 4 + kick);
  c.closePath();
  c.fill();
  // 胸鰭、肚子的陰影、眼睛、嘴角（看起來在笑）
  c.fillStyle = '#d8e2e8';
  c.beginPath();
  c.ellipse(x + dir * len * 0.18, y + h * 0.42, 4, 2, dir * 0.5, 0, Math.PI * 2);
  c.fill();
  c.fillRect(Math.round(x - len * 0.3), Math.round(y + h * 0.3), Math.round(len * 0.6), 1);
  c.fillStyle = '#2a3440';
  c.fillRect(Math.round(x + dir * len * 0.34), Math.round(y - h * 0.1), 1, 1);
  c.fillStyle = '#a8b4bc';
  c.fillRect(Math.round(x + dir * len * 0.4 - (dir > 0 ? 0 : 3)), Math.round(y + h * 0.18), 3, 1);
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.fillRect(Math.round(x + dir * len * 0.1 - 3), Math.round(y - h * 0.5), 6, 1);
}
const BELUGAS = [
  { speed: 0.035, phase: 0, y: 0.45, len: 38, bob: 0.5 },
  { speed: 0.028, phase: 1.2, y: 0.68, len: 32, bob: 0.7 },
];
function drawBelugaTank(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const w = BL_X1 - BL_X0;
  const h = FLOOR - TOP;
  c.save();
  c.beginPath();
  c.rect(BL_X0, TOP, w, h);
  c.clip();
  lightRays(c, BL_X0, TOP, w, h, d.seconds, 4);
  BELUGAS.forEach((b, i) => {
    const p = pingPong(d.seconds, b.speed, b.phase);
    const x = BL_X0 + 26 + (w - 52) * ease(p.k);
    const y = TOP + h * b.y + Math.sin(d.seconds * b.bob + i) * 5;
    beluga(c, x, y, p.dir, b.len, d.seconds);
    // 每 16 秒吐一次泡泡圈（一圈圈往上飄、慢慢變大）
    const t = (d.seconds + i * 8) % 16;
    if (t < 5) {
      const k = t / 5;
      const bx = x + p.dir * b.len * 0.48;
      c.strokeStyle = `rgba(240,252,255,${0.8 * (1 - k)})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(bx, y - 6 - k * 34, 3 + k * 6, 1.2 + k * 1.8, 0, 0, Math.PI * 2);
      c.stroke();
      bubbles(c, bx, y - 4, 20, d.seconds, 3, 0.8);
    }
  });
  c.restore();
  tankFrame(c, BL_X0, TOP, BL_X1, FLOOR, '白鯨', 'BELUGA WHALE');
}

// 企鵝：站著（黑背白肚、橘色的嘴和腳）、游泳（橫的魚雷）
function penguinStand(c: CanvasRenderingContext2D, x: number, foot: number, dir: number, waddle: number): void {
  const xx = Math.round(x);
  const y = Math.round(foot);
  const tilt = Math.round(waddle);
  px(c, 'rgba(0,0,0,0.18)', xx - 3, y, 7, 1);
  px(c, '#f08a2a', xx - 2, y - 1, 2, 1);
  px(c, '#f08a2a', xx + 1, y - 1, 2, 1);
  px(c, '#1a1e28', xx - 3 + tilt, y - 10, 6, 9);
  px(c, '#f4f4f0', xx - 2 + tilt + (dir > 0 ? 1 : 0), y - 8, 3, 7);
  px(c, '#1a1e28', xx - 2 + tilt, y - 12, 4, 3);
  px(c, '#ffffff', xx - 1 + tilt + (dir > 0 ? 1 : -1), y - 12, 2, 1);
  px(c, '#f08a2a', xx + tilt + (dir > 0 ? 2 : -3), y - 11, 2, 1);
  px(c, '#2a2e38', xx + (dir > 0 ? -4 : 3) + tilt, y - 8, 1, 4);
}
function penguinSwim(c: CanvasRenderingContext2D, x: number, y: number, dir: number, seconds: number): void {
  const flap = Math.sin(seconds * 8 + x) > 0 ? 1 : 0;
  c.fillStyle = '#1a1e28';
  c.beginPath();
  c.ellipse(x, y, 6, 2.4, 0, 0, Math.PI * 2);
  c.fill();
  px(c, '#f4f4f0', Math.round(x - 4), Math.round(y + 1), 8, 1);
  px(c, '#f08a2a', Math.round(x + dir * 6 - (dir > 0 ? 0 : 1)), Math.round(y - 1), 2, 1);
  px(c, '#2a2e38', Math.round(x - 1), Math.round(y - 3 - flap), 3, 1);
  bubbles(c, x - dir * 6, y, 10, seconds, 2, 1.2);
}
const PENGUINS_WALK = [
  { speed: 0.02, phase: 0, z0: 0.08, z1: 0.48 },
  { speed: 0.016, phase: 0.6, z0: 0.3, z1: 0.9 },
  { speed: 0.025, phase: 1.3, z0: 0.12, z1: 0.6 },
  { speed: 0.012, phase: 0.2, z0: 0.55, z1: 0.92 },
];
function drawPenguinTank(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const w = PG_X1 - PG_X0;
  c.save();
  c.beginPath();
  c.rect(PG_X0, TOP, w, FLOOR - TOP);
  c.clip();
  // 冰台上散步的企鵝
  PENGUINS_WALK.forEach((p, i) => {
    const m = pingPong(d.seconds, p.speed, p.phase);
    const x = PG_X0 + w * (p.z0 + (p.z1 - p.z0) * m.k);
    penguinStand(c, x, ICE_Y - 4 - (i % 2), m.dir, Math.sin(d.seconds * 7 + i) > 0 ? 1 : 0);
  });
  // 站在冰台邊上的兩隻（不動，偶爾轉頭）
  penguinStand(c, PG_X0 + w * 0.7, ICE_Y - 3, Math.sin(d.seconds * 0.4) > 0 ? 1 : -1, 0);
  penguinStand(c, PG_X0 + w * 0.76, ICE_Y - 4, Math.sin(d.seconds * 0.3 + 2) > 0 ? -1 : 1, 0);
  // 跳水：每 12 秒一隻從冰台邊跳進水裡（拋物線＋水花），潛下去游走
  const t = d.seconds % 12;
  const jx0 = PG_X0 + w * 0.82;
  if (t < 1.2) {
    const k = t / 1.2;
    const x = jx0 - k * 26;
    const y = ICE_Y - 6 - Math.sin(k * Math.PI) * 10 + k * 12;
    penguinSwim(c, x, y, -1, d.seconds);
  } else if (t < 2.4) {
    const k = (t - 1.2) / 1.2;
    for (let s = 0; s < 6; s += 1) px(c, `rgba(255,255,255,${0.9 * (1 - k)})`, Math.round(jx0 - 26 + Math.cos(s) * (4 + k * 8)), Math.round(ICE_Y + 2 - Math.abs(Math.sin(s * 1.3)) * (6 * (1 - k))), 2, 2);
  }
  // 水裡游的企鵝（快快地繞來繞去）
  for (let i = 0; i < 3; i += 1) {
    const m = pingPong(d.seconds, 0.08 + i * 0.02, i * 0.7);
    const x = PG_X0 + 8 + (w - 16) * ease(m.k);
    const y = ICE_Y + 12 + i * 9 + Math.sin(d.seconds * 1.6 + i * 2) * 4;
    penguinSwim(c, x, y, m.dir, d.seconds + i);
  }
  // 人工降雪（冷冷的）
  for (let k = 0; k < 10; k += 1) {
    const fy = TOP + ((d.seconds * 8 + k * 13) % (ICE_Y - TOP - 6));
    px(c, 'rgba(255,255,255,0.8)', Math.round(PG_X0 + ((k * 23 + Math.sin(d.seconds + k) * 4) % w)), Math.round(fy), 1, 1);
  }
  c.restore();
  tankFrame(c, PG_X0, TOP, PG_X1, FLOOR, '極地企鵝', 'PENGUINS');
}

// ── 珊瑚王國館的大水池（俯視）：魚群、魟魚、鯊魚、海龜，有的從隧道上面游過去 ──
type Loop = { cx: number; cy: number; ax: number; ay: number; w: number; p: number; q: number };
function loopPos(l: Loop, seconds: number): { x: number; y: number; a: number } {
  const k = seconds * l.w + l.p;
  const x = l.cx + Math.sin(k) * l.ax;
  const y = l.cy + Math.sin(k * 2 + l.q) * l.ay;
  const dx = Math.cos(k) * l.ax;
  const dy = Math.cos(k * 2 + l.q) * l.ay * 2;
  return { x: x * T, y: y * T, a: Math.atan2(dy, dx) };
}
const POOL_RAYS: Loop[] = [
  { cx: 15, cy: 17.2, ax: 7, ay: 4, w: 0.03, p: 0, q: 0.5 },
  { cx: 27, cy: 17.4, ax: 7, ay: 4.2, w: 0.025, p: 2, q: 1.6 },
];
const POOL_SHARKS: Loop[] = [
  { cx: 21, cy: 17.3, ax: 13, ay: 3.6, w: 0.02, p: 1, q: 0.2 },
  { cx: 20, cy: 17.3, ax: 12, ay: 4, w: 0.026, p: 3.6, q: 2.4 },
];
const POOL_TURTLE: Loop = { cx: 30, cy: 17.2, ax: 4, ay: 4.2, w: 0.022, p: 0.5, q: 0 };
const POOL_SCHOOLS: { l: Loop; n: number; col: string; len: number }[] = [
  { l: { cx: 12, cy: 14, ax: 5, ay: 1.2, w: 0.05, p: 0, q: 0 }, n: 9, col: '#f6d03a', len: 5 },
  { l: { cx: 24, cy: 20.5, ax: 8, ay: 1, w: -0.04, p: 1, q: 1 }, n: 12, col: '#c8d8e8', len: 5 },
  { l: { cx: 30, cy: 13.8, ax: 4, ay: 1, w: 0.06, p: 2, q: 0.4 }, n: 7, col: '#3a6ae8', len: 6 },
  // 這群會穿過隧道上面
  { l: { cx: 19, cy: 17.3, ax: 3, ay: 4.6, w: 0.045, p: 0.3, q: 1.2 }, n: 10, col: '#f6802a', len: 5 },
  { l: { cx: 9.5, cy: 20, ax: 2.4, ay: 1.2, w: -0.07, p: 0, q: 0 }, n: 6, col: '#ff8aa8', len: 4 },
];
function drawPool(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(PL.x0, PL.y0 + 2, PL.x1 - PL.x0, PL.y1 - PL.y0 - 4);
  c.clip();
  // 隧道裡偏藍的水光（人走在裡面也是藍的）＋一圈圈的壓克力拱
  c.fillStyle = 'rgba(70,170,230,0.16)';
  c.fillRect(PL.x0, TN.y0 - 3, PL.x1 - PL.x0, TN.y1 - TN.y0 + 6);
  for (let x = PL.x0 + 12; x < PL.x1 - 4; x += 40) {
    c.fillStyle = 'rgba(200,240,255,0.22)';
    c.fillRect(x, TN.y0 - 3, 3, TN.y1 - TN.y0 + 6);
    px(c, 'rgba(255,255,255,0.35)', x, TN.y0 - 3, 1, TN.y1 - TN.y0 + 6);
  }
  // 魚群（每一隻跟著帶頭的、稍微錯開）
  for (const s of POOL_SCHOOLS) {
    for (let k = 0; k < s.n; k += 1) {
      const p = loopPos(s.l, d.seconds - k * 0.35);
      const ox = Math.sin(k * 2.3) * 5;
      const oy = Math.cos(k * 1.7) * 4;
      fishTop(c, p.x + ox, p.y + oy, p.a, s.len, s.col, Math.sin(d.seconds * 8 + k) * 0.6);
    }
  }
  const tp = loopPos(POOL_TURTLE, d.seconds);
  turtleTop(c, tp.x, tp.y, tp.a, 1.2, d.seconds);
  POOL_RAYS.forEach((l, i) => {
    const p = loopPos(l, d.seconds);
    rayTop(c, p.x, p.y, p.a, i === 0 ? 30 : 24, d.seconds, i === 0 ? '#2e3a48' : '#4a5a6a', i === 0);
  });
  for (const l of POOL_SHARKS) {
    const p = loopPos(l, d.seconds);
    sharkTop(c, p.x, p.y, p.a, 40, d.seconds);
  }
  // 水面的波光（整池，隧道上面也有）
  for (let i = 0; i < 70; i += 1) {
    const x = PL.x0 + ((i * 37.3 + d.seconds * (5 + (i % 4) * 2)) % (PL.x1 - PL.x0));
    const y = PL.y0 + ((i * 23.7) % (PL.y1 - PL.y0));
    const a = 0.18 + 0.18 * Math.sin(d.seconds * 2 + i);
    if (a > 0.05) px(c, `rgba(255,255,255,${a})`, Math.round(x), Math.round(y), 4 + (i % 3) * 2, 1);
  }
  c.restore();
  // 隧道兩端的拱門
  for (const x of [PL.x0, PL.x1]) {
    px(c, '#5a6e88', x - 3, TN.y0 - 8, 6, TN.y1 - TN.y0 + 10);
    px(c, '#8aa0bc', x - 3, TN.y0 - 8, 6, 2);
    px(c, '#3a4a64', x - 3, TN.y1 + 2, 6, 2);
  }
}
// 隧道口的牌子（西口）
function drawTunnelSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(2.6 * T);
  const by = Math.round(15.4 * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 18, by, 36, 2);
  px(c, '#3a4a64', cx - 1, by - 14, 2, 14);
  px(c, '#0b1120', cx - 22, by - 30, 44, 18);
  px(c, '#38bdf8', cx - 22, by - 30, 44, 1);
  text(c, '海底隧道 →', cx, by - 24, '#e0f2fe', `800 6px ${FONT_TC}`);
  text(c, 'UNDERWATER TUNNEL', cx, by - 16.5, '#7dd3fc', `600 3.6px ${FONT_TC}`);
}

// ── 大洋池（主水族箱）：繞圈的魚群風暴、鯊魚、魟魚、大隻的曲紋唇魚；每 5 分鐘一場潛水員餵食秀 ──
const SHOW_CYCLE = 300;
const SHOW = { in1: 14, feed1: 74, out1: 88 };
function showT(): number {
  return nowS() % SHOW_CYCLE;
}
function showStatus(): { zh: string; color: string } {
  const t = showT();
  if (t < SHOW.in1) return { zh: '潛水員下水中', color: '#fde68a' };
  if (t < SHOW.feed1) return { zh: '餵食秀進行中！', color: '#fde68a' };
  if (t < SHOW.out1) return { zh: '餵食秀結束', color: '#a7f3d0' };
  const left = Math.ceil(SHOW_CYCLE - t);
  return { zh: `下一場餵食秀 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, color: '#e0f2fe' };
}
// 潛水員在水裡的位置（px）；不在水裡回傳 null
function diverPos(seconds: number): { x: number; y: number; feeding: boolean } | null {
  const t = showT();
  const fx = (MT.x0 + MT.x1) / 2 + 10;
  const fy = MT.y0 + (MT.y1 - MT.y0) * 0.45;
  const sx = MT.x1 - 40;
  if (t < SHOW.in1) {
    const k = ease(t / SHOW.in1);
    return { x: lerp(sx, fx, k), y: lerp(MT.y0 + 2, fy, k), feeding: false };
  }
  if (t < SHOW.feed1) return { x: fx + Math.sin(seconds * 0.5) * 6, y: fy + Math.sin(seconds * 0.9) * 3, feeding: true };
  if (t < SHOW.out1) {
    const k = ease((t - SHOW.feed1) / (SHOW.out1 - SHOW.feed1));
    return { x: lerp(fx, sx, k), y: lerp(fy, MT.y0 + 2, k), feeding: false };
  }
  return null;
}
function drawDiver(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, feeding: boolean): void {
  const kick = Math.sin(seconds * 3) * 2;
  const xx = Math.round(x);
  const yy = Math.round(y);
  // 身體橫躺（頭朝左），黑色潛水衣、黃色氣瓶
  px(c, '#1a1e28', xx - 8, yy - 2, 14, 5);
  px(c, '#f6c030', xx - 5, yy - 5, 9, 3);
  px(c, '#1a1e28', xx - 12, yy - 3, 5, 5);
  px(c, '#7dd3fc', xx - 13, yy - 2, 3, 2);
  // 腳蹼
  px(c, '#1a1e28', xx + 6, yy - 1 + Math.round(kick), 6, 2);
  px(c, '#2a6ad8', xx + 11, yy - 2 + Math.round(kick), 4, 3);
  px(c, '#1a1e28', xx + 6, yy + 2 - Math.round(kick), 6, 2);
  px(c, '#2a6ad8', xx + 11, yy + 1 - Math.round(kick), 4, 3);
  // 手（餵食時伸出去，撒飼料）
  if (feeding) {
    px(c, '#1a1e28', xx - 14, yy + 2, 6, 2);
    for (let k = 0; k < 6; k += 1) {
      const t = (seconds * 0.7 + k / 6) % 1;
      px(c, `rgba(240,210,150,${1 - t})`, Math.round(xx - 15 + Math.sin(k * 2.1) * 6 * t), Math.round(yy + 3 + t * 16), 1, 1);
    }
  }
  bubbles(c, xx - 11, yy - 6, 60, seconds, 5, 0.7);
}
function drawMainTank(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const w = MT.x1 - MT.x0;
  const h = MT.y1 - MT.y0;
  c.save();
  c.beginPath();
  c.rect(MT.x0, MT.y0, w, h);
  c.clip();
  lightRays(c, MT.x0, MT.y0, w, h, d.seconds, 6);
  const diver = diverPos(d.seconds);
  // 魚群風暴：平常在左邊繞圈，餵食時整群游到潛水員旁邊
  const home = { x: MT.x0 + w * 0.3, y: MT.y0 + h * 0.42 };
  const t = showT();
  const gather = diver ? (t < SHOW.in1 ? ease(t / SHOW.in1) * 0.6 : t < SHOW.feed1 ? 1 : 1 - ease((t - SHOW.feed1) / (SHOW.out1 - SHOW.feed1))) : 0;
  const cx = diver ? lerp(home.x, diver.x - 18, gather) : home.x;
  const cy = diver ? lerp(home.y, diver.y + 6, gather) : home.y;
  for (let k = 0; k < 46; k += 1) {
    const a = d.seconds * (0.5 + gather * 0.5) + (k / 46) * Math.PI * 2 * 3;
    const r = 10 + (k % 5) * 5 - gather * 4;
    const x = cx + Math.cos(a) * r * 1.6;
    const y = cy + Math.sin(a) * r * 0.55 + ((k % 7) - 3) * 2.4;
    const dir = -Math.sin(a) >= 0 ? 1 : -1;
    fishSide(c, x, y, dir, 6, k % 4 === 0 ? '#e8eef4' : '#a8b8c8', undefined, undefined, Math.sin(d.seconds * 8 + k) * 0.6);
  }
  // 大隻的曲紋唇魚（蘇眉）
  const hw = pingPong(d.seconds, 0.022, 0.6);
  fishSide(c, MT.x0 + 40 + (w - 80) * ease(hw.k), MT.y0 + h * 0.66, hw.dir, 22, '#3a8a8a', '#6ab8a8', '#2a6a7a', Math.sin(d.seconds * 3) * 1.2);
  // 鯊魚、魟魚
  const s1 = pingPong(d.seconds, 0.03, 0);
  sharkSide(c, MT.x0 + 30 + (w - 60) * s1.k, MT.y0 + h * 0.3, s1.dir, 40, d.seconds);
  const s2 = pingPong(d.seconds, 0.024, 1.1);
  sharkSide(c, MT.x0 + 30 + (w - 60) * s2.k, MT.y0 + h * 0.58, s2.dir, 34, d.seconds, '#8a96a2');
  const r1 = pingPong(d.seconds, 0.02, 0.4);
  raySide(c, MT.x0 + 40 + (w - 80) * ease(r1.k), MT.y1 - 22 + Math.sin(d.seconds * 0.6) * 4, r1.dir, 30, d.seconds);
  if (diver) drawDiver(c, diver.x, diver.y, d.seconds, diver.feeding);
  bubbles(c, MT.x0 + 24, MT.y1 - 30, 60, d.seconds, 5, 0.3);
  bubbles(c, MT.x1 - 30, MT.y1 - 36, 60, d.seconds + 0.5, 5, 0.35);
  c.restore();
  tankFrame(c, MT.x0, MT.y0, MT.x1, MT.y1);
  // 上面的名牌＋餵食秀時刻
  const st = showStatus();
  const cx2 = (MT.x0 + MT.x1) / 2;
  px(c, '#0b1120', Math.round(cx2 - 66), MT.y0 - 11, 132, 11);
  px(c, '#38bdf8', Math.round(cx2 - 66), MT.y0 - 11, 132, 1);
  text(c, '大洋池', cx2 - 46, MT.y0 - 5.5, '#e0f2fe', `800 6px ${FONT_TC}`);
  text(c, st.zh, cx2 + 14, MT.y0 - 5.5, st.color, `700 5px ${FONT_TC}`);
}

// ── 座位的家具 ──
// 面向水族箱（背對畫面）的長椅：每個座位畫自己那一半（座板在人後面、椅背在人前面）
function benchHalfSeat(c: CanvasRenderingContext2D, x: number, y: number): void {
  const x0 = Math.round((x - 0.7) * T);
  const w = Math.round(1.4 * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', x0, by + 1, w, 3);
  px(c, '#6a4a32', x0, by - 5, w, 4);
  px(c, '#8a6444', x0, by - 5, w, 1);
  px(c, '#2a2e38', x0 + 3, by - 1, 2, 3);
  px(c, '#2a2e38', x0 + w - 5, by - 1, 2, 3);
}
function benchHalfBack(c: CanvasRenderingContext2D, x: number, y: number): void {
  const x0 = Math.round((x - 0.7) * T);
  const w = Math.round(1.4 * T);
  const by = Math.round((y + 0.3) * T);
  px(c, '#5a3e2a', x0, by - 4, w, 3);
  px(c, '#7a5a3e', x0, by - 4, w, 1);
  px(c, '#2a2e38', x0 + 4, by - 1, 2, 3);
  px(c, '#2a2e38', x0 + w - 6, by - 1, 2, 3);
}
// 階梯上的坐墊
function stepCushion(c: CanvasRenderingContext2D, x: number, y: number, i: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 8, by, 16, 2);
  px(c, ['#2a9ab8', '#3a7ad8', '#2ab89a'][i % 3] ?? '#2a9ab8', cx - 8, by - 4, 16, 4);
  px(c, 'rgba(255,255,255,0.3)', cx - 8, by - 4, 16, 1);
}
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = AQUARIUM_SEATS[i];
  if (!s) return;
  if (i < 4) benchHalfSeat(c, s.x, s.y);
  else if (i < 10) stepCushion(c, s.x, s.y, i);
  else if (i === 10) drawBench(c, SEA_BENCH.x, SEA_BENCH.y, 2.8);
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number): void {
  const s = AQUARIUM_SEATS[i];
  if (!s) return;
  if (i < 4) benchHalfBack(c, s.x, s.y);
}

// ── 大廳 ──
// 紀念品店：靠北牆的架子（鯨鯊、企鵝、白鯨玩偶）、收銀台、店員
const GS = AQ.giftShop;
function giftShopSprite(): HTMLCanvasElement {
  const w = Math.round((GS.x1 - GS.x0) * T);
  const h = 44;
  return cached('aq-gift', w, h, (c) => {
    // 架子（北牆）
    px(c, '#7a5232', 0, 0, w, 20);
    for (let row = 0; row < 3; row += 1) {
      px(c, '#a8784a', 0, 5 + row * 6, w, 1);
      for (let x = 3; x < w - 6; x += 9) {
        const kind = (x / 9 + row) % 3;
        const yy = 1 + row * 6;
        if (kind < 1) {
          // 鯨鯊玩偶（藍灰色、白點）
          px(c, '#4a6a9a', x, yy + 1, 7, 3);
          px(c, '#4a6a9a', x + 6, yy, 2, 4);
          px(c, '#ffffff', x + 1, yy + 1, 1, 1);
          px(c, '#ffffff', x + 4, yy + 2, 1, 1);
          px(c, '#e8eef4', x, yy + 3, 6, 1);
        } else if (kind < 2) {
          // 企鵝
          px(c, '#1a1e28', x + 2, yy, 4, 4);
          px(c, '#f4f4f0', x + 3, yy + 1, 2, 3);
          px(c, '#f08a2a', x + 3, yy + 4, 2, 1);
        } else {
          // 白鯨
          px(c, '#f2f6f8', x, yy + 1, 7, 3);
          px(c, '#d8e2e8', x + 6, yy + 1, 2, 2);
        }
      }
    }
    // 招牌
    px(c, '#1f6fb8', Math.round(w / 2 - 34), 21, 68, 9);
    text(c, '紀念品 GIFT SHOP', w / 2, 25.5, '#ffffff', `800 5px ${FONT_TC}`);
    // 收銀台（在南邊，前面是客人站的地方）
    const cy = h - 12;
    px(c, '#f2eee4', Math.round(1.8 * T), cy, Math.round(6.4 * T), 10);
    px(c, '#1f6fb8', Math.round(1.8 * T), cy + 6, Math.round(6.4 * T), 2);
    px(c, '#d8d2c4', Math.round(1.8 * T), cy, Math.round(6.4 * T), 2);
    // 檯面上的大鯨鯊玩偶
    px(c, '#4a6a9a', Math.round(7.2 * T), cy - 5, 14, 5);
    px(c, '#4a6a9a', Math.round(7.2 * T) + 13, cy - 7, 3, 7);
    for (const [dx, dy] of [[2, 1], [5, 2], [8, 1], [11, 3]] as const) px(c, '#ffffff', Math.round(7.2 * T) + dx, cy - 5 + dy, 1, 1);
    px(c, '#e8eef4', Math.round(7.2 * T), cy - 1, 12, 1);
    px(c, '#3a3d45', Math.round(1.9 * T), cy - 4, 8, 4);
    px(c, '#8ad0f0', Math.round(1.9 * T) + 1, cy - 3, 6, 2);
  });
}
function drawGiftShop(c: CanvasRenderingContext2D): void {
  // 店員站在收銀台後面
  const clerk = getAvatarFrame(lookColors(2, 5, { body: 1 }), 'down', 'idle');
  const cx = Math.round((GS.x0 + 4.4) * T);
  const by = Math.round(GS.counterY * T);
  c.drawImage(clerk, cx - clerk.width / 2, by - 14 - clerk.height + 8);
  blit(c, giftShopSprite(), GS.x0 * T, by + 2);
}
// 大廳的服務台
function drawInfoDesk(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(31.6 * T);
  const by = Math.round(25.6 * T);
  const staff = getAvatarFrame(lookColors(4, 2, { body: 0 }), 'down', 'idle');
  c.drawImage(staff, x0 + 28 - staff.width / 2, by - 12 - staff.height + 8);
  px(c, 'rgba(0,0,0,0.2)', x0, by, 56, 3);
  px(c, '#f2eee4', x0, by - 12, 56, 12);
  px(c, '#d8d2c4', x0, by - 12, 56, 2);
  px(c, '#1f6fb8', x0, by - 5, 56, 2);
  text(c, '服務台 INFO', x0 + 28, by - 8, '#1f4f7a', `700 4px ${FONT_TC}`);
}

// 天花板吊著的鯨鯊模型（側面）：深藍灰、白點、白肚、寬寬的嘴；地上有影子
const SM = AQ.sharkModel;
function drawSharkModel(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = SM.x * T;
  const cy = SM.y * T - 18 + Math.sin(d.seconds * 0.4) * 1;
  const L = SM.len * T;
  const sway = Math.sin(d.seconds * 0.5) * 0.02;
  // 吊線
  c.strokeStyle = 'rgba(200,210,220,0.5)';
  c.lineWidth = 1;
  for (const k of [-0.3, 0.05, 0.3]) {
    c.beginPath();
    c.moveTo(cx + k * L, cy - 60);
    c.lineTo(cx + k * L, cy - 8);
    c.stroke();
  }
  c.save();
  c.translate(cx, cy);
  c.rotate(sway);
  // 尾鰭（直立的半月形）
  c.fillStyle = '#3e5268';
  c.beginPath();
  c.moveTo(-L * 0.44, -2);
  c.lineTo(-L * 0.58, -26);
  c.lineTo(-L * 0.52, 0);
  c.lineTo(-L * 0.56, 16);
  c.lineTo(-L * 0.44, 4);
  c.closePath();
  c.fill();
  // 身體
  c.beginPath();
  c.moveTo(L * 0.5, 2);
  c.bezierCurveTo(L * 0.48, -16, L * 0.2, -18, -L * 0.1, -14);
  c.quadraticCurveTo(-L * 0.35, -9, -L * 0.46, -1);
  c.quadraticCurveTo(-L * 0.3, 8, 0, 12);
  c.quadraticCurveTo(L * 0.4, 12, L * 0.5, 2);
  c.fill();
  // 背鰭、胸鰭
  c.beginPath();
  c.moveTo(-L * 0.02, -14);
  c.lineTo(-L * 0.1, -30);
  c.lineTo(-L * 0.16, -12);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(L * 0.22, 8);
  c.lineTo(L * 0.08, 22);
  c.lineTo(L * 0.06, 10);
  c.closePath();
  c.fill();
  // 白肚子
  c.fillStyle = '#e6ecf0';
  c.beginPath();
  c.moveTo(L * 0.48, 4);
  c.quadraticCurveTo(L * 0.2, 13, -L * 0.2, 8);
  c.quadraticCurveTo(L * 0.2, 6, L * 0.48, 4);
  c.fill();
  // 白點、條紋（鯨鯊的棋盤花紋）
  c.fillStyle = 'rgba(240,246,250,0.9)';
  for (let i = 0; i < 46; i += 1) {
    const u = -0.38 + (i % 12) * 0.07;
    const v = Math.floor(i / 12);
    const x = u * L + (v % 2) * 3;
    const y = -11 + v * 4.5 + Math.abs(u) * 6;
    if (y < 7) c.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  c.fillStyle = 'rgba(30,45,60,0.35)';
  for (let k = 0; k < 4; k += 1) c.fillRect(Math.round(L * 0.25 - k * 5), -6, 1, 10);
  // 嘴、眼睛
  c.fillStyle = '#1a2230';
  c.fillRect(Math.round(L * 0.42), 2, Math.round(L * 0.08), 2);
  c.fillRect(Math.round(L * 0.4), -6, 2, 2);
  c.restore();
}
function drawSharkShadow(c: CanvasRenderingContext2D): void {
  c.fillStyle = 'rgba(20,40,70,0.16)';
  c.beginPath();
  c.ellipse(SM.x * T, (SM.y + 2.2) * T, SM.len * T * 0.45, 9, 0, 0, Math.PI * 2);
  c.fill();
}

// 水母圓柱缸：玻璃圓柱、會換顏色的燈、海月水母一縮一縮往上飄
const JELLY_COLORS = ['180, 120, 255', '90, 180, 255', '255, 130, 200'];
function drawJellyTank(c: CanvasRenderingContext2D, x: number, i: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(AQ.jellyY * T);
  const top = by - 50;
  const rgb = JELLY_COLORS[(i + Math.floor(d.seconds / 8)) % JELLY_COLORS.length] ?? '90, 180, 255';
  px(c, 'rgba(0,0,0,0.3)', cx - 14, by, 28, 3);
  // 底座
  px(c, '#1a2030', cx - 13, by - 8, 26, 8);
  px(c, '#3a4258', cx - 13, by - 8, 26, 1);
  // 玻璃柱裡的水
  const g = c.createLinearGradient(0, top, 0, by - 8);
  g.addColorStop(0, `rgba(${rgb}, 0.35)`);
  g.addColorStop(1, `rgba(${rgb}, 0.75)`);
  c.fillStyle = '#0b1424';
  c.fillRect(cx - 11, top, 22, by - 8 - top);
  c.fillStyle = g;
  c.fillRect(cx - 11, top, 22, by - 8 - top);
  // 水母
  for (let k = 0; k < 3; k += 1) {
    const t = (d.seconds * 0.05 + k / 3 + i * 0.2) % 1;
    const jx = cx - 5 + k * 5 + Math.sin(d.seconds * 0.6 + k * 2) * 2;
    const jy = by - 12 - t * (by - 20 - top);
    const pulse = Math.sin(d.seconds * 2.5 + k) * 0.8;
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(jx, jy, 3.6 + pulse * 0.6, 2.4 - pulse * 0.3, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)';
    for (let s = -2; s <= 2; s += 2) c.fillRect(Math.round(jx + s), Math.round(jy), 1, 3 + Math.round(Math.abs(Math.sin(d.seconds * 2 + s)) * 2));
  }
  px(c, 'rgba(255,255,255,0.3)', cx - 9, top + 2, 2, by - 12 - top);
  // 上蓋
  px(c, '#1a2030', cx - 12, top - 4, 24, 4);
  px(c, '#3a4258', cx - 12, top - 4, 24, 1);
  if (d.night) glow(c, cx, by - 30, 26, rgb, 0.3);
}

// 正門的波浪雨遮（人走進門口會被它遮住一點）
function drawCanopy(c: CanvasRenderingContext2D): void {
  const x0 = Math.round((AQ.door.x0 - 1.4) * T);
  const x1 = Math.round((AQ.door.x1 + 1.4) * T);
  const y = Math.round((AQ.facade.y0 + 0.7) * T);
  // 柱子
  for (const x of [x0 + 3, x1 - 5]) {
    px(c, '#d4dce2', x, y, 3, Math.round(AQ.facade.y1 * T) - y);
    px(c, '#a8b4bc', x + 2, y, 1, Math.round(AQ.facade.y1 * T) - y);
  }
  c.fillStyle = '#2a86d0';
  c.beginPath();
  c.moveTo(x0, y + 6);
  for (let x = x0; x <= x1; x += 2) c.lineTo(x, y - 2 - Math.abs(Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 3)) * 9);
  c.lineTo(x1, y + 6);
  c.closePath();
  c.fill();
  px(c, '#1a62a8', x0, y + 3, x1 - x0, 4);
  for (let x = x0; x < x1; x += 2) px(c, '#f0faff', x, Math.round(y - 3 - Math.abs(Math.sin(((x - x0) / (x1 - x0)) * Math.PI * 3)) * 9), 2, 1);
  text(c, '海生館', (x0 + x1) / 2, y + 5, '#ffffff', `900 5px ${FONT_TC}`);
}

// ── 館外 ──
// 鯨魚噴水池：圓形水池，中間一隻藍色的鯨魚躍出水面、噴氣孔噴水
const FT = AQ.fountain;
function drawFountain(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = FT.x * T;
  const cy = FT.y * T;
  const rx = FT.rx * T;
  const ry = FT.ry * T;
  c.fillStyle = '#b8b0a0';
  c.beginPath();
  c.ellipse(cx, cy + 3, rx + 3, ry + 3, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#d8d2c4';
  c.beginPath();
  c.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4ab0d8';
  c.beginPath();
  c.ellipse(cx, cy + 1, rx - 1, ry - 1, 0, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + d.seconds * 0.3;
    const a2 = 0.3 + 0.3 * Math.sin(d.seconds * 2 + i);
    px(c, `rgba(255,255,255,${a2})`, Math.round(cx + Math.cos(a) * rx * 0.7), Math.round(cy + 1 + Math.sin(a) * ry * 0.6), 5, 1);
  }
  // 鯨魚（拱起來的背、上翹的尾巴）
  c.fillStyle = '#2a5a9a';
  c.beginPath();
  c.moveTo(cx - 30, cy + 2);
  c.quadraticCurveTo(cx - 10, cy - 26, cx + 18, cy - 10);
  c.quadraticCurveTo(cx + 26, cy - 4, cx + 28, cy + 2);
  c.closePath();
  c.fill();
  c.fillStyle = '#e8eef4';
  c.beginPath();
  c.moveTo(cx - 28, cy + 2);
  c.quadraticCurveTo(cx - 10, cy - 8, cx + 8, cy + 2);
  c.closePath();
  c.fill();
  // 尾巴
  c.fillStyle = '#2a5a9a';
  c.beginPath();
  c.moveTo(cx + 24, cy - 2);
  c.lineTo(cx + 34, cy - 20);
  c.lineTo(cx + 30, cy - 10);
  c.lineTo(cx + 40, cy - 16);
  c.closePath();
  c.fill();
  px(c, 'rgba(255,255,255,0.45)', Math.round(cx - 14), Math.round(cy - 17), 14, 1);
  px(c, '#10141c', Math.round(cx - 22), Math.round(cy - 6), 2, 2);
  // 噴氣孔噴出來的水
  const sx = cx - 12;
  const sy = cy - 20;
  for (let k = 0; k < 16; k += 1) {
    const t = (d.seconds * 0.8 + k / 16) % 1;
    const spread = (k % 2 ? 1 : -1) * (2 + (k % 4) * 2);
    const x = sx + spread * t * 3;
    const y = sy - Math.sin(t * Math.PI) * 20 + t * 12;
    px(c, `rgba(230,248,255,${0.9 - t * 0.6})`, Math.round(x), Math.round(y), 2, 2);
  }
}

// 海生館客運站：藍色屋頂的候車亭、站牌
const BS = AQ.busStop;
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(BS.x * T);
  const by = Math.round(BS.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 28, by, 56, 3);
  // 後牆（玻璃）＋椅子
  px(c, 'rgba(160,200,230,0.55)', cx - 26, by - 30, 52, 22);
  px(c, '#8a9aa8', cx - 26, by - 30, 52, 1);
  px(c, '#5a6a7a', cx - 20, by - 10, 40, 3);
  px(c, '#3a3d45', cx - 18, by - 7, 2, 7);
  px(c, '#3a3d45', cx + 16, by - 7, 2, 7);
  // 柱子、屋頂
  px(c, '#6a7a8a', cx - 27, by - 34, 3, 34);
  px(c, '#6a7a8a', cx + 24, by - 34, 3, 34);
  px(c, '#1f6fb8', cx - 31, by - 39, 62, 6);
  px(c, '#4a9ae0', cx - 31, by - 39, 62, 1);
  // 站名
  px(c, '#ffffff', cx - 22, by - 28, 44, 10);
  text(c, '海生館站', cx, by - 23, '#1f4f7a', `900 6px ${FONT_TC}`);
  // 時刻表／路線牌（左營、恆春、墾丁）
  px(c, '#3a3d45', cx + 31, by - 30, 2, 30);
  px(c, '#e8a020', cx + 26, by - 40, 12, 12);
  text(c, '🚌', cx + 32, by - 34, '#ffffff', `7px ${FONT_TC}`);
  px(c, '#f4f2ea', cx + 27, by - 26, 10, 12);
  for (let k = 0; k < 4; k += 1) px(c, '#8a8a8a', cx + 28, by - 24 + k * 3, 8, 1);
  if (d.night) glow(c, cx, by - 24, 30, '220, 240, 255', 0.35);
}

// 龜山上的涼亭
function drawPavilion(c: CanvasRenderingContext2D): void {
  const cx = Math.round(53.2 * T);
  const by = Math.round(34.6 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 16, by, 32, 3);
  px(c, '#b8a888', cx - 14, by - 3, 28, 3);
  px(c, '#8a3a2a', cx - 12, by - 18, 2, 15);
  px(c, '#8a3a2a', cx + 10, by - 18, 2, 15);
  c.fillStyle = '#2a6a4a';
  c.beginPath();
  c.moveTo(cx - 20, by - 17);
  c.lineTo(cx, by - 30);
  c.lineTo(cx + 20, by - 17);
  c.closePath();
  c.fill();
  px(c, '#1f5a3a', cx - 20, by - 18, 40, 2);
  px(c, '#e8c040', cx - 1, by - 33, 2, 3);
  text(c, '龜山步道', cx, by + 6, '#f4f2ea', `700 4px ${FONT_TC}`);
}

// 外海：漁船、遠遠的郵輪（慢慢開過去）
function drawOffshore(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, AQ.sea * T, W, H - AQ.sea * T);
  c.clip();
  const bx = ((d.seconds * 4) % (W + 120)) - 60;
  const by = (AQ.H - 1.2) * T;
  px(c, '#f4f4f0', Math.round(bx), by - 6, 28, 5);
  px(c, '#2a5a8a', Math.round(bx), by - 1, 30, 3);
  px(c, '#e8e2d4', Math.round(bx) + 8, by - 10, 10, 4);
  px(c, '#d84a3a', Math.round(bx) + 12, by - 14, 3, 4);
  for (let k = 0; k < 4; k += 1) px(c, 'rgba(255,255,255,0.5)', Math.round(bx) - 6 - k * 6, by + 1, 4, 1);
  if (d.night) glow(c, bx + 14, by - 6, 18, '255, 240, 200', 0.5);
  c.restore();
}

// ── 組成 CityScene 用的資料 ──
const PALMS: [number, number][] = [[13.2, 33.8], [2.6, 34.6], [21.6, 38.1], [34.2, 38.1], [46.4, 34.4], [9.6, 33.4]];
const ROAD_LAMPS: [number, number][] = [[11.6, 38.65], [24.4, 38.65], [36.6, 38.65], [45.6, 38.65]];
const WALK_LAMPS: [number, number][] = [[8, 43.05], [40, 43.05], [50, 43.05]];
const PLANTS: [number, number][] = [[11.2, 23.9], [17.4, 29.2], [34.6, 29.2], [6.6, 10.6], [26.4, 10.6], [6.6, 23.9]];
function drawPlant(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by, 10, 2);
  px(c, '#e8e2d4', cx - 4, by - 7, 8, 7);
  px(c, '#c8c0b0', cx - 4, by - 2, 8, 2);
  c.fillStyle = '#3f8a4a';
  for (const [dx, dy, r] of [[0, -14, 6], [-4, -10, 4], [4, -11, 4]] as const) {
    c.beginPath();
    c.arc(cx + dx, by + dy, r, 0, Math.PI * 2);
    c.fill();
  }
  px(c, '#5aa85a', cx - 2, by - 18, 3, 2);
}

const props: CityProp[] = [
  // 北牆的水族箱（人在前面走會擋住）
  { y: AQ.tankFloor, draw: (c, d) => drawTaiwanTank(c, d) },
  { y: AQ.tankFloor, draw: (c, d) => drawWreckTank(c, d) },
  { y: AQ.tankFloor, draw: (c, d) => drawBelugaTank(c, d) },
  { y: AQ.tankFloor, draw: (c, d) => drawPenguinTank(c, d) },
  // 珊瑚王國館：整池的魚畫在隧道裡的人後面（魚從人頭上游過去）
  { y: AQ.pool.y1 - 0.05, draw: (c, d) => drawPool(c, d) },
  { y: 15.4, draw: (c) => drawTunnelSign(c) },
  { y: AQ.mainTank.y1, draw: (c, d) => drawMainTank(c, d) },
  // 大廳
  { y: AQ.lobby.y0 + 0.1, draw: (c) => drawSharkShadow(c) },
  { y: GS.counterY, draw: (c) => drawGiftShop(c) },
  { y: 25.6, draw: (c) => drawInfoDesk(c) },
  ...AQ.jellyTanks.map((x, i): CityProp => ({ y: AQ.jellyY, draw: (c, d) => drawJellyTank(c, x, i, d) })),
  { y: AQ.lobby.y1 - 0.1, draw: (c, d) => drawSharkModel(c, d) },
  ...PLANTS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPlant(c, x, y) })),
  { y: AQ.facade.y1 + 0.05, draw: (c) => drawCanopy(c) },
  // 館外
  { y: FT.y + FT.ry, draw: (c, d) => drawFountain(c, d) },
  { y: BS.y, draw: (c, d) => drawBusStop(c, d) },
  ...CARTS.map((s, i): CityProp => ({ y: AQ.cartY, draw: (c, d) => drawFoodCart(c, s.x, AQ.cartY, s.name, s.awning, s.food, d.seconds + i * 0.4, 23 + i * 7) })),
  { y: 34.6, draw: (c) => drawPavilion(c) },
  { y: AQ.sea + 0.02, draw: (c, d) => drawSeaWaves(c, 0, AQ.W, AQ.sea + 0.1, AQ.H, d.seconds) },
  { y: AQ.H - 0.5, draw: (c, d) => drawOffshore(c, d) },
  ...PALMS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPalm(c, x, y, d.seconds, 36) })),
  ...[...ROAD_LAMPS, ...WALK_LAMPS].map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 噴水池（橢圓）、珊瑚王國館的水（隧道以外）不能走
function blocked(x: number, y: number): boolean {
  if (inPool(x, y)) return true;
  return ((x - FT.x) / (FT.rx + 0.3)) ** 2 + ((y - FT.y) / (FT.ry + 0.3)) ** 2 < 1;
}
const solid: Rect[] = [
  // 北牆的水族箱
  r(0, 0, AQ.W, AQ.tankFloor + 0.1),
  // 隔牆（留西邊走廊、東邊走道兩個開口）
  r(AQ.westHall.x1, AQ.wallA.y0 - 0.1, AQ.eastWalk.x0, AQ.wallA.y1 + 0.1),
  r(AQ.eastWalk.x1, AQ.wallA.y0 - 0.1, AQ.W, AQ.wallA.y1 + 0.1),
  r(AQ.westHall.x1, AQ.wallB.y0 - 0.1, AQ.eastWalk.x0, AQ.wallB.y1 + 0.1),
  r(AQ.eastWalk.x1, AQ.wallB.y0 - 0.1, AQ.W, AQ.wallB.y1 + 0.1),
  // 大洋池
  r(AQ.mainTank.x0, AQ.mainTank.y0, AQ.W, AQ.mainTank.y1 + 0.15),
  // 隧道口的牌子
  r(2.3, 15, 2.9, 15.45),
  // 紀念品店的架子、收銀台
  r(GS.x0 - 1, AQ.lobby.y0, GS.x1, AQ.lobby.y0 + 1.3),
  r(GS.x0 + 1.8, GS.counterY - 0.8, GS.x0 + 8.2, GS.counterY + 0.15),
  // 服務台、水母缸、盆栽
  r(31.6, 24.8, 35.1, 25.65),
  ...AQ.jellyTanks.map((x) => r(x - 0.85, AQ.jellyY - 0.55, x + 0.85, AQ.jellyY + 0.15)),
  ...PLANTS.map(([x, y]) => r(x - 0.3, y - 0.4, x + 0.3, y + 0.1)),
  // 南牆（正門留開口）、雨遮的柱子
  r(0, AQ.lobby.y1 - 0.1, AQ.door.x0, AQ.facade.y1),
  r(AQ.door.x1, AQ.lobby.y1 - 0.1, AQ.W, AQ.facade.y1),
  // 館外：候車亭、攤車、龜山、海
  r(BS.x - 1.8, BS.y - 0.7, BS.x + 2.1, BS.y + 0.1),
  ...CARTS.map((s) => r(s.x - 1.25, AQ.cartY - 0.8, s.x + 1.25, AQ.cartY - 0.05)),
  r(AQ.hill.x0, AQ.hill.y0, AQ.W, AQ.hill.y1 - 0.2),
  r(0, AQ.sea - 0.25, AQ.W, AQ.H),
  r(SEA_BENCH.x - 1.4, SEA_BENCH.y - 0.75, SEA_BENCH.x + 1.4, SEA_BENCH.y - 0.45),
  ...PALMS.map(([x, y]) => r(x - 0.2, y - 0.3, x + 0.2, y + 0.1)),
  ...[...ROAD_LAMPS, ...WALK_LAMPS].map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

// 晚上：館內的水族箱發出藍綠色的水光，水母缸換顏色，館外路燈
const lights: CityDef['lights'] = [
  ...[0.1, 0.3, 0.5, 0.7, 0.9].map((k) => ({ x: TW_X0 + TW_W * k, y: FLOOR - 20, r: 70, color: 'rgba(60, 190, 230, 0.4)' })),
  { x: (WR_X0 + WR_X1) / 2, y: FLOOR - 20, r: 70, color: 'rgba(60, 170, 230, 0.4)' },
  { x: (BL_X0 + BL_X1) / 2, y: FLOOR - 20, r: 84, color: 'rgba(120, 210, 250, 0.45)' },
  { x: (PG_X0 + PG_X1) / 2, y: FLOOR - 24, r: 70, color: 'rgba(170, 220, 255, 0.45)' },
  ...[10, 18, 26, 33].map((x) => ({ x: x * T, y: 17.3 * T, r: 80, color: 'rgba(40, 170, 230, 0.4)' })),
  ...[0.2, 0.5, 0.8].map((k) => ({ x: MT.x0 + (MT.x1 - MT.x0) * k, y: MT.y1 - 20, r: 90, color: 'rgba(50, 160, 240, 0.45)' })),
  ...AQ.jellyTanks.map((x) => ({ x: x * T, y: AQ.jellyY * T - 26, r: 40, color: 'rgba(160, 130, 255, 0.4)' })),
  { x: 23 * T, y: 26.5 * T, r: 110, color: 'rgba(200, 225, 255, 0.3)' },
  { x: ((GS.x0 + GS.x1) / 2) * T, y: 25.6 * T, r: 70, color: 'rgba(255, 220, 160, 0.4)' },
  { x: 28 * T, y: AQ.facade.y0 * T + 20, r: 80, color: 'rgba(255, 230, 180, 0.45)' },
  ...[...ROAD_LAMPS, ...WALK_LAMPS].map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 36 })),
  ...CARTS.map((s) => ({ x: s.x * T, y: AQ.cartY * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.55)' })),
  { x: FT.x * T, y: FT.y * T, r: 56, color: 'rgba(120, 200, 255, 0.4)' },
  { x: BS.x * T, y: BS.y * T - 24, r: 44, color: 'rgba(220, 240, 255, 0.45)' },
];

export const AQUARIUM: CityDef = {
  id: 'aquarium',
  line: 'hsr',
  W: AQ.W,
  H: AQ.H,
  title: { 'zh-TW': '屏東 · 國立海洋生物博物館', 'en-US': 'Pingtung · National Museum of Marine Biology & Aquarium' },
  stop: { 'zh-TW': '海生館（左營轉客運）', 'en-US': 'NMMBA Aquarium (bus via Zuoying)' },
  emoji: '🐋',
  station: {
    x: BS.x,
    y: BS.y + 0.9,
    name: { 'zh-TW': '海生館站（往左營）', 'en-US': 'Aquarium Stop (bus to Zuoying)' },
    arrive: { x: BS.x + 3, y: BS.y + 0.6 },
  },
  background: '#0b1120',
  soundscape: 'beach',
  paintGround: paintAquariumGround,
  props,
  solid,
  blocked,
  seats: AQUARIUM_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i) => drawSeatFront(c, i),
  shops: AQUARIUM_SHOPS,
  view3d: [
    {
      id: 'aquarium',
      emoji: '🐋',
      at: { x: 4.8, y: 17.3 },
      title: { 'zh-TW': '海底隧道 · 立體實景', 'en-US': 'Underwater Tunnel in 3D' },
      text: { 'zh-TW': '鯨鯊從頭頂慢慢游過去，走到底坐在大洋池的階梯上專注。（鯨鯊是想像的，真的已經回到大海了）', 'en-US': 'A whale shark glides overhead; walk on and focus on the steps by the Open Ocean Tank. (The whale shark is imagined — the real ones are back in the sea.)' },
    },
  ],
  infos: [
    {
      at: r(14, AQ.facade.y0, AQ.door.x0, AQ.facade.y1),
      title: { 'zh-TW': '國立海洋生物博物館', 'en-US': 'National Museum of Marine Biology & Aquarium' },
      text: {
        'zh-TW': '大家口中的「海生館」，在屏東車城鄉後灣，旁邊就是龜山和墾丁國家公園的海岸。2000 年開館，先開放台灣水域館和珊瑚王國館，之後再加上世界水域館，是台灣最大的公立水族館之一，也是海洋生物研究、復育的機構。很有名的活動是「夜宿海生館」：晚上睡在海底隧道或大水族箱前面。這張地圖把三個展館塞進一棟樓，展區的位置、建築外觀（藍色波浪屋簷）都是簡化過的，不是真實的平面圖。',
        'en-US': 'Known locally as “Haishengguan”, it sits at Houwan in Checheng, Pingtung, beside Turtle Hill and the Kenting coast. It opened in 2000 with the Waters of Taiwan and Coral Kingdom pavilions, later adding the Waters of the World — one of Taiwan’s largest public aquariums and a marine research and conservation institute. Its overnight stays, sleeping in the tunnel or in front of a giant tank, are famous. This map squeezes three pavilions into one building; the layout and the blue wave-roof look are simplified, not the real floor plan.',
      },
    },
    {
      at: r(AQ.taiwanTank.x0, AQ.tankTop, AQ.taiwanTank.x1, AQ.tankFloor + 0.4),
      title: { 'zh-TW': '台灣水域館', 'en-US': 'Waters of Taiwan' },
      text: {
        'zh-TW': '跟著一滴水從高山流到大海：從高山溪流（櫻花鉤吻鮭、台灣鏟頜魚）、中下游的河川、河口的紅樹林和泥灘（彈塗魚、招潮蟹），到海岸、珊瑚礁和黑潮流過的大洋。館裡最大的水族箱是「大洋池」，以前飼養鯨鯊的就是這裡。這張地圖把整條路線濃縮成一面水族箱牆，左到右就是上游到外海。',
        'en-US': 'Follow a drop of water from the mountains to the sea: high-mountain streams (Formosan landlocked salmon, Taiwan shovel-jaw carp), rivers, mangrove estuaries and mudflats (mudskippers, fiddler crabs), then coasts, coral reefs and the open ocean of the Kuroshio. The hall’s biggest tank, the “Open Ocean Tank”, is where whale sharks were once kept. Here the whole route is condensed into one tank wall, upstream on the left to open sea on the right.',
      },
    },
    {
      at: r(AQ.pool.x0, AQ.tunnel.y0, AQ.pool.x1, AQ.tunnel.y1),
      title: { 'zh-TW': '珊瑚王國館與海底隧道', 'en-US': 'Coral Kingdom & the Underwater Tunnel' },
      text: {
        'zh-TW': '珊瑚王國館展示熱帶珊瑚礁的生態，最有名的是長約 84 公尺的海底隧道：透明的壓克力拱頂從頭上彎過去，地上有輸送帶慢慢載著人走，魟魚、鯊魚、海龜和成群的魚就從頭上、身邊游過。館裡還有古代沉船造景、珊瑚礁潮池。台灣南部的墾丁海域就有豐富的珊瑚礁，但珊瑚很怕海水變熱、污染，近年白化越來越常見。',
        'en-US': 'Coral Kingdom shows tropical reef life. Its star is an underwater tunnel about 84 m long: a clear acrylic arch curves overhead and a moving walkway carries you slowly along while rays, sharks, turtles and schools of fish glide above and beside you. The pavilion also has an ancient shipwreck scene and reef touch pools. Kenting’s waters nearby are rich in coral, but warming seas and pollution make bleaching ever more common.',
      },
    },
    {
      at: r(AQ.wreckTank.x0, AQ.tankTop, AQ.wreckTank.x1, AQ.tankFloor + 0.4),
      title: { 'zh-TW': '古代沉船', 'en-US': 'The Ancient Shipwreck' },
      text: {
        'zh-TW': '海生館裡有一艘仿古代帆船的沉船造景，船身斜躺在沙底、桅杆斷了，石斑和成群的魚把破船當成家——真實的海裡，沉船和人工魚礁也會慢慢長出珊瑚、聚集魚群。真正的沉船區在珊瑚王國館裡，這張地圖把它搬到北邊這一排水族箱。',
        'en-US': 'The aquarium has a replica ancient sailing ship lying wrecked on the sand, mast snapped, with groupers and schools of fish living in it — in the real sea, wrecks and artificial reefs slowly grow coral and draw fish too. The real shipwreck section is inside Coral Kingdom; this map moves it to the northern row of tanks.',
      },
    },
    {
      at: r(AQ.belugaTank.x0, AQ.tankTop, AQ.belugaTank.x1, AQ.tankFloor + 0.4),
      title: { 'zh-TW': '世界水域館與白鯨', 'en-US': 'Waters of the World & the Belugas' },
      text: {
        'zh-TW': '世界水域館帶你看古代海洋、海藻森林、深海和極地水域。最受歡迎的是白鯨：全身白色、額頭鼓鼓的（叫額隆，用來發出、接收聲音），會吐泡泡圈，被叫做「海中的金絲雀」。海生館的白鯨是從俄羅斯引進的，但把野外捕捉的大型鯨豚圈養在水族館裡一直有爭議，動保團體批評空間太小、會影響牠們的健康和壽命，國際上也越來越多水族館不再展示鯨豚。',
        'en-US': 'Waters of the World covers ancient seas, kelp forests, the deep sea and polar waters. Its favourites are the belugas: all white, with a bulging forehead (the “melon”, used for making and hearing sounds), blowing bubble rings — “canaries of the sea”. The aquarium’s belugas came from Russia, but keeping wild-caught whales in tanks has long been controversial: animal-welfare groups say tanks are too small and harm their health and lifespan, and more and more aquariums worldwide no longer display cetaceans.',
      },
    },
    {
      at: r(AQ.penguinTank.x0, AQ.tankTop, AQ.penguinTank.x1, AQ.tankFloor + 0.4),
      title: { 'zh-TW': '極地水域的企鵝', 'en-US': 'Penguins of the Polar Waters' },
      text: {
        'zh-TW': '世界水域館的極地區住著來自南半球的企鵝，展示區靠製冰、低溫空調維持冷冷的環境。企鵝不會飛，翅膀變成像船槳的鰭，在岸上走得搖搖擺擺，一下水就變成游泳高手；黑背白肚的顏色讓牠們在水裡從上面、下面看都不容易被發現。野生的企鵝幾乎都住在南半球，北極是沒有企鵝的。',
        'en-US': 'The polar zone of Waters of the World houses penguins from the Southern Hemisphere, kept cool with ice machines and chilled air. Penguins can’t fly — their wings became paddle-like flippers, so they waddle on land but turn into expert swimmers in water; their black backs and white bellies camouflage them from above and below. Wild penguins live almost entirely in the Southern Hemisphere — there are none in the Arctic.',
      },
    },
    {
      at: r(SM.x - SM.len / 2, AQ.lobby.y0, SM.x + SM.len / 2, SM.y + 0.6),
      title: { 'zh-TW': '鯨鯊（天花板上的模型）', 'en-US': 'Whale Shark (the Model Overhead)' },
      text: {
        'zh-TW': '鯨鯊是世界上最大的魚，可以長到十幾公尺，身上有白點和格子花紋，卻只吃浮游生物和小魚，是溫和的濾食者。台灣以前會捕撈鯨鯊（俗稱「豆腐鯊」），2008 年起全面禁止捕撈、販售。海生館曾經在大洋池飼養鯨鯊，後來不再展示，並把鯨鯊野放回大海。大廳吊著的鯨鯊模型是這張地圖畫的，提醒大家牠們應該在大海裡游。',
        'en-US': 'The whale shark is the world’s largest fish, growing over ten metres, patterned with white spots and a checkerboard — yet it is a gentle filter feeder eating plankton and small fish. Taiwan once fished them (“tofu shark”); catching and selling them has been fully banned since 2008. The aquarium once kept whale sharks in its Open Ocean Tank, later stopped displaying them and released them back to the sea. The model hanging in this lobby is this map’s own, a reminder that they belong in the ocean.',
      },
    },
  ],
  labels: [
    { x: TAIWAN_BENCH.x, y: 8.3, text: { 'zh-TW': '🐟 台灣水域館（水族箱前長椅）', 'en-US': '🐟 Waters of Taiwan benches' }, color: '#7dd3fc' },
    { x: BELUGA_BENCH.x, y: 8.3, text: { 'zh-TW': '🐳 白鯨水族箱前長椅', 'en-US': '🐳 Beluga tank benches' }, color: '#bae6fd' },
    { x: 21, y: 15.4, text: { 'zh-TW': '🌊 海底隧道（走進去看魚從頭上游過）', 'en-US': '🌊 Underwater tunnel — walk through!' }, color: '#5eead4' },
    { x: 47.8, y: STEP_ROWS[0] ? STEP_ROWS[0].y - 1.25 : 18.3, text: { 'zh-TW': '🪑 大洋池階梯座位（看魚發呆）', 'en-US': '🪑 Open Ocean Tank steps' }, color: '#fde68a' },
    { x: SEA_BENCH.x, y: SEA_BENCH.y - 1.5, text: { 'zh-TW': '🌅 後灣看海長椅', 'en-US': '🌅 Houwan sea-view bench' }, color: '#fdba74' },
  ],
  walkers: [
    { x0: 1.2, y0: 7.6, x1: 54.8, y1: 7.6, count: 4 },
    { x0: 3.4, y0: 7.4, x1: 3.4, y1: 28.6, count: 2 },
    { x0: 2, y0: 17.3, x1: 37, y1: 17.3, count: 3 },
    { x0: 37.1, y0: 7.6, x1: 37.1, y1: 28.6, count: 1 },
    { x0: 11.4, y0: 28.4, x1: 42, y1: 28.4, count: 3 },
    { x0: 28, y0: 28.6, x1: 28, y1: 33.4, count: 1 },
    { x0: 1, y0: 33, x1: 46.8, y1: 33, count: 2 },
    { x0: 1, y0: 37.9, x1: 46.8, y1: 37.9, count: 2 },
    { x0: 1, y0: 41.9, x1: 55, y1: 41.9, count: 3 },
  ],
  traffic: [
    { y: 39.4, dir: 1, x0: 0, x1: AQ.W, count: 2 },
    { y: 40.4, dir: -1, x0: 0, x1: AQ.W, count: 2 },
  ],
  // 室內為主：晚上不要壓太暗，水族箱才亮得起來
  nightTint: '#7f8ab8',
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 走進海底隧道看魚從頭上游過 · 點水族箱前的長椅、大洋池的階梯或海邊長椅坐下專注 · 大洋池每 5 分鐘一場餵食秀 · 紀念品店買鯨鯊玩偶、館外吃車城綠豆蒜 · 點水族箱看介紹 · 海生館站搭客運回左營',
    'en-US': 'WASD / arrows to move · walk the underwater tunnel with fish swimming overhead · click a tank bench, the Open Ocean steps or the sea-view bench to focus · a diver feeding show every 5 minutes · whale shark plush in the gift shop, mung bean dessert outside · click tanks for info · bus back to Zuoying at the Aquarium Stop',
  },
  hintTouch: {
    'zh-TW': '走進海底隧道看魚 · 點長椅或大洋池階梯坐下專注 · 每 5 分鐘餵食秀 · 走到店買東西 · 點水族箱看介紹 · 海生館站搭客運',
    'en-US': 'Walk the underwater tunnel · tap a bench or the ocean-tank steps to focus · feeding show every 5 min · visit the shops · tap tanks for info · bus at the Aquarium Stop',
  },
};
