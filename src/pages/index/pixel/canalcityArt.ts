// 祕境 · 運河水都的美術：早晨的天空和海鳥、潟湖對岸的圓頂尖塔剪影、會漲退的運河水（石牆上的青苔線）、彩色石造樓（陽台花、百葉窗、
// 漏斗煙囪、屋頂露台）、會敲鐘的鐘樓（真的時間）、拱廊、貝殼噴泉、水門、拱橋、水上市場的攤船、來往的小船、
// 玻璃工坊、潮位柱、造船屋、兩艘船屋、水上巴士碼頭、燈塔小島。晚上燈光倒映在水裡。最後組成 CityScene 用的 CANALCITY。全部原創。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CAFE_TABLES, CAFE_Y, CANALCITY_SEATS, CANALCITY_SHOPS, CC, DECK_SOFA, DECK_TABLE, SQUARE_BENCHES, SQUARE_Y, chime, tide, walkable } from './canalcity';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, text, cached, blit } from './cityArt';
import { getAvatarFrame, lookColors } from './pixelArt';

const W = CC.W * T;
const H = CC.H * T;
const HZ = CC.horizon * T;
const BN = CC.bankN * T;
const BS = CC.bankS * T;
const QS = CC.quayS * T;
const NIGHT_TINT = '#5a649f';
type C = CanvasRenderingContext2D;

// ── 色盤：蜂蜜色的石頭、珊瑚／赭黃／薄荷的牆、陶土瓦、青綠的水 ──
const STONE = { hi: '#fbf3e2', light: '#eee2ca', base: '#dfcfb2', mid: '#c6b293', dark: '#9d8a72', deep: '#6f6156' };
const WATER = { top: '#2b7687', base: '#3a93a0', light: '#5bb4b8', hi: '#a9e2dc', deep: '#236474' };
const TILE = { hi: '#ee9c70', base: '#d3744f', dark: '#a9533c', deep: '#7d3b33' };
const TEAL = { hi: '#8fd6c8', base: '#4fa79f', dark: '#33797a', deep: '#245a62' };
const WOOD = { hi: '#d9a870', base: '#b07c4c', dark: '#7f5437', deep: '#533626' };
const GOLD = { hi: '#ffeaa6', base: '#e9bd55', dark: '#ae8130' };
const LEAF = { hi: '#a5d078', base: '#6fa957', dark: '#477f47' };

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
function line(c: C, color: string, x0: number, y0: number, x1: number, y1: number, w = 1): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
// 拱形（門、窗、橋洞）：x 左、y 頂、w 寬、h 高
function arch(c: C, color: string, x: number, y: number, w: number, h: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h);
  c.closePath();
  c.fill();
}

// ═══════════════════ 天空、潟湖、對岸剪影 ═══════════════════
const OUT_M = 260;
function skyline(c: C, x0: number, x1: number, by: number, color: string, scale: number, seed: number): void {
  const rand = seeded(seed);
  for (let x = x0; x < x1; ) {
    const w = (8 + rand() * 13) * scale;
    const h = (5 + rand() * 8) * scale;
    px(c, color, x, by - h, w + 0.5, h);
    const kind = rand();
    if (kind < 0.18) {
      // 圓頂
      px(c, color, x + w * 0.2, by - h - 3 * scale, w * 0.6, 3 * scale + 0.5);
      ell(c, x + w / 2, by - h - 3 * scale, w * 0.34, w * 0.4, color);
      px(c, color, x + w / 2 - 0.5, by - h - 3 * scale - w * 0.62, 1, w * 0.3);
    } else if (kind < 0.32) {
      // 尖塔
      const tw = 4 * scale;
      px(c, color, x + w / 2 - tw / 2, by - h - 13 * scale, tw, 13 * scale + 0.5);
      poly(c, color, [[x + w / 2 - tw / 2 - 0.5, by - h - 13 * scale], [x + w / 2, by - h - 21 * scale], [x + w / 2 + tw / 2 + 0.5, by - h - 13 * scale]]);
    } else if (kind < 0.75) {
      poly(c, color, [[x - 0.5, by - h], [x + w / 2, by - h - 3.5 * scale], [x + w + 0.5, by - h]]);
    }
    x += w;
    if (rand() < 0.16) x += (6 + rand() * 18) * scale;
  }
}

function paintBackdrop(c: C): void {
  const rand = seeded(8128);
  const X0 = -OUT_M;
  const XW = W + OUT_M * 2;
  const sky = c.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#7fc0dc');
  sky.addColorStop(0.45, '#b4dcdf');
  sky.addColorStop(0.8, '#f7e3c6');
  sky.addColorStop(1, '#fbd0ae');
  c.fillStyle = sky;
  c.fillRect(X0, 0, XW, HZ + 1);
  // 被晨光照到的長條雲
  for (let i = 0; i < 26; i += 1) {
    const x = X0 + rand() * XW;
    const y = 10 + rand() * 46;
    const w = 26 + rand() * 60;
    ell(c, x, y + 2, w * 0.5, 3, 'rgba(226,186,186,0.45)');
    ell(c, x, y, w * 0.5, 2.8, 'rgba(255,250,240,0.8)');
    ell(c, x - w * 0.12, y - 2.6, w * 0.24, 3.6, 'rgba(255,252,246,0.85)');
    ell(c, x + w * 0.16, y - 1.6, w * 0.16, 2.6, 'rgba(255,252,246,0.8)');
  }
  skyline(c, X0, X0 + XW, HZ, '#b9b7c9', 0.8, 77);
  skyline(c, X0 - 6, X0 + XW, HZ, '#94a3b8', 1, 4242);
  // 潟湖：遠處映著晨光，近處是青綠色
  const lag = c.createLinearGradient(0, HZ, 0, BN);
  lag.addColorStop(0, '#f3d3b4');
  lag.addColorStop(0.07, '#b9d4c9');
  lag.addColorStop(0.3, '#6fb9ba');
  lag.addColorStop(1, WATER.base);
  c.fillStyle = lag;
  c.fillRect(X0, HZ, XW, BN - HZ + 1);
  // 對岸的倒影
  c.save();
  c.globalAlpha = 0.22;
  c.translate(0, HZ * 2);
  c.scale(1, -1);
  skyline(c, X0 - 6, X0 + XW, HZ, '#5f7d92', 1, 4242);
  c.restore();
  px(c, 'rgba(255,248,230,0.8)', X0, HZ, XW, 1);
  for (let i = 0; i < 1100; i += 1) {
    const k = Math.pow(rand(), 0.8);
    const y = HZ + 2 + k * (BN - HZ - 3);
    px(c, rand() < 0.6 ? 'rgba(255,255,255,0.22)' : 'rgba(30,95,115,0.18)', Math.floor(X0 + rand() * XW), Math.floor(y), Math.round(2 + k * 8), 1);
  }
}

// 一塊水面的底色和波紋（主運河、內港）
function paintWater(c: C, x: number, y: number, w: number, h: number, seed: number): void {
  const rand = seeded(seed);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, WATER.top);
  g.addColorStop(Math.min(0.3, WALL_H / h), WATER.top);
  g.addColorStop(Math.min(0.6, 58 / h), WATER.base);
  g.addColorStop(1, '#46a0a8');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  // 大片深淺：水底的沙洲和水草
  for (let i = 0; i < (w * h) / 2600; i += 1) {
    ell(c, x + rand() * w, y + 26 + rand() * Math.max(1, h - 30), 20 + rand() * 46, 3 + rand() * 6, rand() < 0.55 ? 'rgba(115,200,194,0.15)' : 'rgba(26,86,106,0.13)');
  }
  for (let i = 0; i < (w * h) / 95; i += 1) {
    const yy = Math.floor(y + rand() * (h - 1));
    const l = 3 + Math.floor(rand() * 9);
    const xx = Math.floor(x + rand() * (w - l));
    const r = rand();
    px(c, r < 0.45 ? 'rgba(170,226,220,0.2)' : r < 0.8 ? 'rgba(24,82,102,0.2)' : 'rgba(255,255,255,0.16)', xx, yy, l, 1);
  }
}

// ═══════════════════ 石板地、河岸 ═══════════════════
function paving(c: C, x0: number, y0: number, x1: number, y1: number, seed: number): void {
  const rand = seeded(seed);
  px(c, STONE.base, x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; y += 8, row += 1) {
    for (let x = x0 - (row % 2) * 7; x < x1; ) {
      const w = 11 + Math.floor(rand() * 9);
      const a = Math.max(x0, x);
      const b = Math.min(x1, x + w);
      const h = Math.min(8, y1 - y);
      if (b > a) {
        px(c, ['#e2d3b7', '#dccbad', '#e8dabf', '#d8c6a8', '#e0cdb0'][Math.floor(rand() * 5)]!, a, y, b - a, h);
        px(c, 'rgba(255,250,235,0.45)', a, y, b - a, 1);
        px(c, 'rgba(120,98,76,0.28)', b - 1, y, 1, h);
        px(c, 'rgba(120,98,76,0.24)', a, y + h - 1, b - a, 1);
        if (rand() < 0.1) px(c, 'rgba(130,105,80,0.3)', a + 2 + Math.floor(rand() * 5), y + 3, 2, 1);
      }
      x += w;
    }
  }
}
// 岸邊的石條（邊上亮一條）
function coping(c: C, x0: number, x1: number, y: number): void {
  px(c, STONE.hi, x0, y - 6, x1 - x0, 6);
  px(c, STONE.mid, x0, y - 7, x1 - x0, 1);
  px(c, '#ffffff', x0, y - 2, x1 - x0, 1);
  for (let x = x0 + 14; x < x1; x += 22) px(c, STONE.mid, x, y - 6, 1, 6);
}
const WALL_H = 17;
// 面向南邊的石牆：下半截是水漲退留下的青苔
function quayWall(c: C, x0: number, x1: number, y: number, seed: number): void {
  const rand = seeded(seed);
  px(c, STONE.mid, x0, y, x1 - x0, WALL_H);
  for (let row = 0; row < 3; row += 1) {
    const yy = y + row * 6;
    for (let x = x0 - (row % 2) * 8; x < x1; x += 16) {
      const a = Math.max(x0, x);
      const b = Math.min(x1, x + 16);
      px(c, ['#cbb798', '#bfab8c', '#c6b193'][Math.floor(rand() * 3)]!, a, yy, b - a, 6);
      px(c, 'rgba(255,245,220,0.3)', a, yy, b - a, 1);
      px(c, 'rgba(80,62,50,0.35)', b - 1, yy, 1, 6);
      px(c, 'rgba(80,62,50,0.3)', a, yy + 5, b - a, 1);
    }
  }
  for (let x = x0; x < x1; x += 2) {
    const h = 7 + Math.floor(rand() * 4);
    px(c, rand() < 0.5 ? 'rgba(74,122,84,0.75)' : 'rgba(58,104,82,0.75)', x, y + WALL_H - h - 1, 2, h + 1);
  }
  const g = c.createLinearGradient(0, y, 0, y + 5);
  g.addColorStop(0, 'rgba(50,38,36,0.4)');
  g.addColorStop(1, 'rgba(50,38,36,0)');
  c.fillStyle = g;
  c.fillRect(x0, y, x1 - x0, 5);
}

// 噴泉四周的圓形鋪石：貝殼一樣的放射紋
function squareMosaic(c: C, cx: number, cy: number): void {
  for (const [r, col] of [[82, '#c9b08c'], [79, '#eadcc0'], [58, '#9fc3b8'], [55, '#e6d6b8'], [37, '#d68e68'], [34, '#eee0c6']] as const) ell(c, cx, cy, r, r * 0.52, col);
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    line(c, 'rgba(150,120,88,0.42)', cx + Math.cos(a) * 34, cy + Math.sin(a) * 34 * 0.52, cx + Math.cos(a) * 79, cy + Math.sin(a) * 79 * 0.52);
  }
  for (let i = 0; i < 14; i += 1) {
    const a = ((i + 0.5) / 14) * Math.PI * 2;
    ell(c, cx + Math.cos(a) * 68, cy + Math.sin(a) * 68 * 0.52, 3, 1.7, i % 2 ? '#d68e68' : '#5fa39a');
  }
}

function paintCanalcityGround(c: C): void {
  paintBackdrop(c);
  const { west, mid, east } = CC.isles;
  paintWater(c, 0, BN, W, BS - BN, 311);
  paintWater(c, 0, QS, W, H - QS, 727);
  // 小水道：兩岸的影子
  for (const b of CC.sideBridges) {
    const x0 = b.x0 * T;
    const x1 = b.x1 * T;
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(18,64,82,0.5)');
    g.addColorStop(0.3, 'rgba(18,64,82,0)');
    g.addColorStop(0.85, 'rgba(18,64,82,0)');
    g.addColorStop(1, 'rgba(18,64,82,0.25)');
    c.fillStyle = g;
    c.fillRect(x0, 9 * T, x1 - x0, BN - 9 * T);
    // 出水道口：慢慢接到主運河的深色
    const m = c.createLinearGradient(0, 16.4 * T, 0, BN);
    m.addColorStop(0, 'rgba(43,118,135,0)');
    m.addColorStop(1, WATER.top);
    c.fillStyle = m;
    c.fillRect(x0, 16.4 * T, x1 - x0, BN - 16.4 * T);
  }
  for (const [k, isle] of [west, mid, east].entries()) {
    const x0 = isle.x0 * T;
    const x1 = isle.x1 * T;
    paving(c, x0, 9.4 * T, x1, BN, 51 + k * 13);
    coping(c, x0, x1, BN);
    // 水道邊的石條
    if (isle.x0 > 0) {
      px(c, STONE.hi, x0, 9.4 * T, 5, BN - 9.4 * T);
      px(c, STONE.mid, x0 + 5, 9.4 * T, 1, BN - 9.4 * T - 6);
    }
    if (isle.x1 < CC.W) {
      px(c, STONE.hi, x1 - 5, 9.4 * T, 5, BN - 9.4 * T);
      px(c, STONE.mid, x1 - 6, 9.4 * T, 1, BN - 9.4 * T - 6);
    }
    quayWall(c, x0, x1, BN, 17 + k * 7);
  }
  // 牆上的繫船環、下水的石階
  for (const x of [1.6, 6.8, 11.4, 15.8, 25.6, 32.2, 44.2, 52]) {
    px(c, '#5a4a44', x * T, BN + 3, 3, 3);
    px(c, '#e0c070', x * T, BN + 5, 3, 1);
  }
  for (const x of [21.9, 42]) {
    for (let k = 0; k < 4; k += 1) {
      px(c, STONE.light, x * T + k * 2, BN - 3 + k * 5, 30 - k * 4, 5);
      px(c, STONE.hi, x * T + k * 2, BN - 3 + k * 5, 30 - k * 4, 1);
      px(c, STONE.dark, x * T + k * 2, BN + 1 + k * 5, 30 - k * 4, 1);
    }
  }
  squareMosaic(c, CC.fountain.x * T, CC.fountain.y * T);
  // 南岸
  paving(c, 0, BS, W, QS, 97);
  px(c, STONE.hi, 0, BS, W, 6);
  px(c, '#ffffff', 0, BS, W, 1);
  px(c, STONE.mid, 0, BS + 6, W, 1);
  for (let x = 14; x < W; x += 22) px(c, STONE.mid, x, BS, 1, 6);
  coping(c, 0, W, QS);
  quayWall(c, 0, W, QS, 29);
  // 南岸中間一條有花紋的步道（波浪）
  for (let x = 0; x < W; x += 2) {
    const y = 29.1 * T + Math.sin(x * 0.075) * 5;
    px(c, 'rgba(95,163,154,0.75)', x, Math.round(y), 2, 3);
    px(c, 'rgba(214,142,104,0.65)', x, Math.round(y) + 5, 2, 2);
  }
  // 橋在水面上的影子
  for (const b of CC.bridges) {
    c.fillStyle = 'rgba(14,56,74,0.35)';
    c.fillRect((b.x - b.half) * T + 7, BN + WALL_H, b.half * 2 * T, BS - BN - WALL_H);
  }
  // 彩色房子的倒影（淡淡的直條，靠近北岸）
  const rand = seeded(606);
  for (const h of HOUSES) {
    for (let y = BN + WALL_H + 4; y < BN + 70; y += 3) {
      const k = (y - BN - WALL_H) / 54;
      c.globalAlpha = 0.34 * (1 - k);
      for (let i = 0; i < 3; i += 1) {
        const w = (0.18 + rand() * 0.3) * h.w * T;
        px(c, i === 2 ? h.shutter : h.wall, Math.round(h.x * T + rand() * (h.w * T - w) + Math.sin(y * 0.7) * 2), y, Math.round(w), 1);
      }
    }
  }
  c.globalAlpha = 1;
}

// ═══════════════════ 會動的水：潮水線、波光 ═══════════════════
function drawTideStrip(c: C, xa: number, xb: number, y: number, t: number, s: number): void {
  const x0 = Math.floor(xa);
  const x1 = Math.ceil(xb);
  const show = Math.round(14 - t * 9);
  px(c, WATER.top, x0, y + show, x1 - x0, WALL_H + 1 - show);
  // 牆上剛退掉的濕痕、貼著牆的水花
  px(c, 'rgba(40,60,58,0.28)', x0, y + show - 2, x1 - x0, 2);
  for (let x = x0; x < x1; x += 5) {
    const k = Math.sin(x * 0.21 + s * 1.4) + Math.sin(x * 0.083 - s * 0.9);
    px(c, k > 0.2 ? 'rgba(226,248,242,0.85)' : 'rgba(150,214,210,0.55)', x, y + show + (k > 1 ? 1 : 0), Math.min(5, x1 - x), 1);
  }
}
const GLINTS = (() => {
  const rand = seeded(9091);
  return Array.from({ length: 150 }, (_, i) => {
    const south = i % 5 > 2;
    return { x: rand() * W, y: south ? QS + 22 + rand() * (H - QS - 24) : BN + 22 + rand() * (BS - BN - 26), p: rand() * 6.28, w: 4 + rand() * 9, v: 2 + rand() * 4 };
  });
})();
function drawWater(c: C, d: DrawCtx): void {
  const t = tide(Date.now());
  const s = d.seconds;
  for (const isle of Object.values(CC.isles)) drawTideStrip(c, isle.x0 * T, isle.x1 * T, BN, t, s);
  drawTideStrip(c, 0, W, QS, t, s + 7);
  for (const g of GLINTS) {
    const a = Math.sin(s * 1.1 + g.p);
    if (a < 0.1) continue;
    const x = (g.x + s * g.v) % W;
    px(c, `rgba(222,250,244,${(a * 0.5).toFixed(2)})`, Math.round(x), Math.round(g.y), Math.round(g.w * a), 1);
  }
  // 潟湖上的晨光
  for (let i = 0; i < 40; i += 1) {
    const a = Math.sin(s * 1.6 + i * 1.9);
    if (a < 0.3) continue;
    const k = ((i * 53) % 97) / 97;
    px(c, `rgba(255,246,220,${(a * 0.6).toFixed(2)})`, Math.round(((i * 131) % W) + Math.sin(s * 0.3 + i) * 5), Math.round(HZ + 3 + k * 58), Math.round(3 + k * 6), 1);
  }
}
// 遠處的帆船、海鳥
function drawFar(c: C, d: DrawCtx): void {
  const s = d.seconds;
  for (const [k, sail] of ['#f7efe0', '#e79a72', '#8fcabf'].entries()) {
    const x = ((s * (1.6 + k * 0.5) + k * 340) % (W + 60)) - 30;
    const y = HZ + 9 + k * 8;
    const z = 0.8 + k * 0.25;
    poly(c, sail, [[x, y - 15 * z], [x + 8 * z, y - 3 * z], [x, y - 3 * z]]);
    poly(c, 'rgba(255,255,255,0.75)', [[x - 1, y - 12 * z], [x - 6 * z, y - 3 * z], [x - 1, y - 3 * z]]);
    poly(c, '#6a5148', [[x - 8 * z, y - 2 * z], [x + 9 * z, y - 2 * z], [x + 6 * z, y + 1], [x - 6 * z, y + 1]]);
    px(c, 'rgba(255,255,255,0.35)', Math.round(x - 8 * z), Math.round(y + 2), Math.round(16 * z), 1);
  }
  if (d.night) {
    ell(c, MOON.x, MOON.y, 8, 8, '#ffffff');
    ell(c, MOON.x - 2, MOON.y - 1, 2, 1.6, '#dfe4f2');
    ell(c, MOON.x + 3, MOON.y + 3, 1.4, 1.2, '#dfe4f2');
    return;
  }
  for (let i = 0; i < 7; i += 1) {
    const x = ((s * (9 + (i % 3) * 2) + i * 137) % (W + 80)) - 40;
    const y = 22 + (i % 4) * 11 + Math.sin(s * 0.7 + i * 2) * 5;
    const f = Math.sin(s * 6 + i) * 2.4;
    line(c, '#ffffff', x - 4, y - f, x, y, 1.2);
    line(c, '#dfe6ea', x, y, x + 4, y - f, 1.2);
  }
}

// ═══════════════════ 彩色石造樓 ═══════════════════
interface House {
  x: number;
  w: number;
  floors: number;
  wall: string;
  shade: string;
  shutter: string;
  roof: 'tile' | 'gable' | 'terrace';
  awning?: string;
  sign?: string;
}
const HOUSES: House[] = [
  { x: 0, w: 4.1, floors: 3, wall: '#e8a07c', shade: '#cb7f62', shutter: '#4f8f8a', roof: 'tile' },
  { x: 4.1, w: 5, floors: 3, wall: '#f1cf86', shade: '#d2a95f', shutter: '#3f7f86', roof: 'terrace', awning: '#d2694f', sign: '水巷咖啡' },
  { x: 9.1, w: 4, floors: 4, wall: '#a9cdb9', shade: '#82ab98', shutter: '#b0604a', roof: 'gable' },
  { x: 13.1, w: 3.8, floors: 3, wall: '#e9b7b0', shade: '#cb938f', shutter: '#5b7fa0', roof: 'tile', awning: '#5b9fa0', sign: '面具舖' },
  { x: 41.1, w: 4, floors: 3, wall: '#a8c4d8', shade: '#829fb8', shutter: '#c4714f', roof: 'gable', awning: '#e0a848', sign: '花市' },
  { x: 45.1, w: 3.9, floors: 4, wall: '#efbf7e', shade: '#cd985c', shutter: '#5a8f6a', roof: 'tile' },
  { x: 49, w: 3.6, floors: 3, wall: '#d98d86', shade: '#b76d6a', shutter: '#f0e2c6', roof: 'terrace', awning: '#6a9c78', sign: '海圖行' },
  { x: 52.6, w: 3.4, floors: 3, wall: '#f0e0b8', shade: '#d0bb90', shutter: '#4f8f8a', roof: 'tile' },
];
const FLOOR_H = 21;
const GROUND_H = 27;
function tileRoof(c: C, x: number, y: number, w: number, h: number, inset: number, col = TILE): void {
  poly(c, col.base, [[x, y + h], [x + inset, y], [x + w - inset, y], [x + w, y + h]]);
  c.save();
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x + inset, y);
  c.lineTo(x + w - inset, y);
  c.lineTo(x + w, y + h);
  c.closePath();
  c.clip();
  for (let yy = y, row = 0; yy < y + h; yy += 4, row += 1) {
    for (let xx = x - (row % 2) * 2.5; xx < x + w; xx += 5) {
      px(c, (Math.floor(xx * 7 + row * 13) % 5) < 2 ? col.hi : col.base, xx, yy, 4, 3);
      px(c, col.dark, xx + 4, yy, 1, 4);
      px(c, col.dark, xx + 1, yy + 3, 3, 1);
    }
  }
  c.fillStyle = 'rgba(90,30,40,0.14)';
  c.fillRect(x + w * 0.62, y, w * 0.4, h);
  c.restore();
  px(c, col.hi, x + inset - 1, y - 1, w - inset * 2 + 2, 2);
  px(c, col.deep, x, y + h, w, 1);
}
function chimney(c: C, x: number, by: number, wall: string): void {
  px(c, wall, x, by - 13, 5, 13);
  px(c, 'rgba(0,0,0,0.15)', x + 3, by - 13, 2, 13);
  poly(c, TILE.base, [[x, by - 13], [x - 2.5, by - 19], [x + 7.5, by - 19], [x + 5, by - 13]]);
  px(c, TILE.hi, x - 2.5, by - 20, 10, 1.5);
}
function flowers(c: C, x: number, y: number, w: number, seed: number): void {
  const rand = seeded(seed + 3);
  px(c, '#8a5a44', x, y + 1, w, 2);
  for (let i = 0; i < w; i += 1) {
    px(c, rand() < 0.5 ? LEAF.base : LEAF.dark, x + i, y - 1 + Math.floor(rand() * 2), 1, 2 + Math.floor(rand() * 3));
    if (rand() < 0.45) px(c, ['#f2607a', '#ffd35c', '#ffffff', '#f79ac0'][seed % 4]!, x + i, y - 1 + Math.floor(rand() * 3), 1, 1);
  }
}
function houseWindow(c: C, x: number, y: number, h: House, night: boolean, seed: number): void {
  const lit = night && seed % 3 !== 1;
  px(c, STONE.light, x - 1, y + 1, 9, 13);
  arch(c, STONE.light, x - 1, y - 1, 9, 8);
  arch(c, lit ? '#ffdf8c' : '#4b6a7c', x, y, 7, 13);
  if (lit) px(c, '#fff3c4', x + 1, y + 6, 5, 4);
  else {
    px(c, '#83a9b6', x + 1, y + 3, 2, 4);
    px(c, '#6c93a4', x + 4, y + 8, 2, 3);
  }
  px(c, lit ? '#c98f4a' : '#e6dcc8', x + 3, y + 1, 1, 12);
  px(c, lit ? '#c98f4a' : '#e6dcc8', x, y + 6, 7, 1);
  for (const sx of [x - 5, x + 8]) {
    px(c, h.shutter, sx, y + 2, 4, 11);
    px(c, 'rgba(255,255,255,0.28)', sx, y + 2, 1, 11);
    for (let k = 4; k < 13; k += 2) px(c, 'rgba(0,0,0,0.18)', sx + 1, y + k, 3, 1);
  }
  px(c, STONE.hi, x - 2, y + 13, 11, 2);
  px(c, 'rgba(60,40,40,0.25)', x - 2, y + 15, 11, 1);
}
function houseSprite(k: number, night: boolean): HTMLCanvasElement {
  const h = HOUSES[k]!;
  const w = Math.round(h.w * T);
  const wallH = GROUND_H + (h.floors - 1) * FLOOR_H + 4;
  const top = h.roof === 'gable' ? 32 : 36;
  return cached(`cc-house-${k}-${night ? 1 : 0}`, w + 8, wallH + top, (c) => {
    const X = 4;
    const Y = top;
    const B = Y + wallH;
    const rand = seeded(k * 97 + 5);
    // 牆：左邊受光、右邊有影子、斑駁的灰泥和露出來的磚
    px(c, h.wall, X, Y, w, wallH);
    for (let i = 0; i < 26; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.15)' : 'rgba(110,60,50,0.09)', X + rand() * (w - 9), Y + rand() * (wallH - 6), 4 + rand() * 7, 2 + rand() * 4);
    for (let i = 0; i < 2; i += 1) {
      const bx = X + 4 + rand() * (w - 20);
      const by = B - 16 + rand() * 6;
      for (let j = 0; j < 3; j += 1) for (let m = 0; m < 2 + (j % 2); m += 1) px(c, m % 2 ? '#bb6d55' : '#a95c49', bx + m * 5 + (j % 2) * 2, by + j * 3, 4, 2);
    }
    px(c, 'rgba(255,248,225,0.35)', X, Y, 2, wallH);
    px(c, h.shade, X + w - 4, Y, 4, wallH);
    // 牆角的石塊、樓層線、底座
    for (let y = Y + 2, j = 0; y < B - 6; y += 6, j += 1) {
      px(c, STONE.light, X, y, j % 2 ? 4 : 6, 5);
      px(c, STONE.base, X + w - (j % 2 ? 4 : 6), y, j % 2 ? 4 : 6, 5);
    }
    for (let f = 0; f < h.floors - 1; f += 1) {
      const y = B - GROUND_H - f * FLOOR_H;
      px(c, STONE.light, X, y - 2, w, 2);
      px(c, 'rgba(70,45,45,0.25)', X, y, w, 1);
    }
    px(c, STONE.mid, X, B - 5, w, 5);
    px(c, STONE.light, X, B - 5, w, 1);
    // 樓上的窗
    const cols = h.w > 4.5 ? 3 : 2;
    const step = w / cols;
    for (let f = 1; f < h.floors; f += 1) {
      const y = B - GROUND_H - (f - 1) * FLOOR_H - 19;
      for (let i = 0; i < cols; i += 1) {
        const x = Math.round(X + step * (i + 0.5) - 3.5);
        houseWindow(c, x, y, h, night, k * 5 + f * 3 + i);
        if ((k + f + i) % 2 === 0) flowers(c, x - 2, y + 13, 11, k + f + i);
      }
    }
    // 一樓：門、櫥窗、遮陽棚、招牌
    const doorX = X + (k % 2 ? w - 21 : 9);
    arch(c, STONE.light, doorX - 2, B - 24, 15, 24);
    arch(c, h.shutter, doorX, B - 22, 11, 22);
    px(c, 'rgba(0,0,0,0.25)', doorX + 5, B - 20, 1, 20);
    px(c, 'rgba(255,255,255,0.25)', doorX + 1, B - 16, 3, 5);
    px(c, GOLD.base, doorX + 7, B - 11, 1, 2);
    px(c, STONE.hi, doorX - 3, B - 2, 17, 2);
    const wx = k % 2 ? X + 8 : X + w - 32;
    px(c, STONE.light, wx - 2, B - 20, 26, 14);
    px(c, night ? '#ffd98a' : '#557787', wx, B - 18, 22, 10);
    if (!night) px(c, '#8db4bd', wx + 2, B - 17, 5, 4);
    for (let j = 0; j < 4; j += 1) px(c, ['#e9785c', '#f6d06a', '#7fb8a4', '#f0eadc'][(j + k) % 4]!, wx + 2 + j * 5, B - 12, 3, 4);
    px(c, h.shutter, wx + 7, B - 18, 1, 10);
    px(c, h.shutter, wx + 14, B - 18, 1, 10);
    if (h.awning) {
      for (let j = 0; j < 28; j += 4) {
        const col = (j / 4) % 2 ? '#fbf2e0' : h.awning;
        poly(c, col, [[wx - 1 + j * 0.92, B - 27], [wx - 1 + (j + 4) * 0.92, B - 27], [wx + 1 + j, B - 20], [wx - 3 + j, B - 20]]);
        ell(c, wx - 1 + j, B - 20, 2, 1.8, col);
      }
      px(c, 'rgba(0,0,0,0.18)', wx - 3, B - 18, 28, 1.5);
    }
    if (h.sign) {
      px(c, WOOD.deep, wx - 1, B - GROUND_H - 7, 25, 9);
      px(c, '#f8edd4', wx, B - GROUND_H - 6, 23, 7);
      text(c, h.sign, wx + 11.5, B - GROUND_H - 2.3, WOOD.deep, `900 5.4px ${FONT_TC}`, 'center', 21);
    }
    // 屋頂
    if (h.roof === 'tile') {
      chimney(c, X + (k % 2 ? 10 : w - 18), Y - 8, h.wall);
      tileRoof(c, X - 3, Y - 17, w + 6, 17, 7);
      px(c, STONE.light, X - 1, Y + 1, w + 2, 3);
      for (let x = X + 1; x < X + w; x += 5) px(c, STONE.dark, x, Y + 2, 2, 2);
    } else if (h.roof === 'gable') {
      // 弧線的山牆：中間一扇圓窗
      const m = X + w / 2;
      c.fillStyle = h.wall;
      c.beginPath();
      c.moveTo(X, Y + 1);
      c.lineTo(X, Y - 5);
      c.quadraticCurveTo(X + 12, Y - 6, m - 11, Y - 20);
      c.quadraticCurveTo(m, Y - 32, m + 11, Y - 20);
      c.quadraticCurveTo(X + w - 12, Y - 6, X + w, Y - 5);
      c.lineTo(X + w, Y + 1);
      c.fill();
      c.strokeStyle = STONE.hi;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(X - 1, Y - 5);
      c.quadraticCurveTo(X + 12, Y - 6, m - 11, Y - 20);
      c.quadraticCurveTo(m, Y - 32, m + 11, Y - 20);
      c.quadraticCurveTo(X + w - 12, Y - 6, X + w + 1, Y - 5);
      c.stroke();
      ell(c, m, Y - 13, 6, 6, STONE.light);
      ell(c, m, Y - 13, 4.4, 4.4, night ? '#ffdf8c' : '#4b6a7c');
      px(c, STONE.light, m - 0.5, Y - 17, 1, 9);
      px(c, STONE.light, m - 4, Y - 13.5, 9, 1);
      px(c, STONE.light, X, Y, w, 2);
      ell(c, m, Y - 28, 2.4, 2.4, GOLD.base);
    } else {
      // 屋頂露台：木架、花草、曬的布
      px(c, 'rgba(60,40,40,0.25)', X, Y - 1, w, 2);
      for (const p of [X + 6, X + w - 9]) px(c, WOOD.dark, p, Y - 30, 2, 24);
      px(c, WOOD.base, X + 2, Y - 31, w - 5, 2);
      px(c, WOOD.hi, X + 2, Y - 31, w - 5, 1);
      for (let x = X + 5; x < X + w - 6; x += 6) px(c, WOOD.base, x, Y - 33, 1, 4);
      for (let x = X + 3; x < X + w - 5; x += 1) if (rand() < 0.62) px(c, rand() < 0.2 ? '#f79ac0' : rand() < 0.5 ? LEAF.base : LEAF.dark, x, Y - 32 + rand() * 2, 2, 2 + rand() * 6);
      px(c, h.shutter, X + w / 2 - 6, Y - 24, 12, 13);
      px(c, 'rgba(255,255,255,0.3)', X + w / 2 - 6, Y - 20, 12, 2);
      px(c, STONE.hi, X - 1, Y - 11, w + 2, 2);
      for (let x = X; x < X + w; x += 5) {
        px(c, STONE.light, x, Y - 9, 3, 8);
        px(c, STONE.mid, x + 2, Y - 9, 1, 8);
      }
      px(c, STONE.light, X - 1, Y - 1, w + 2, 2);
    }
  });
}

// ═══════════════════ 鐘樓、拱廊、噴泉 ═══════════════════
const TOWER_W = 78;
const TOWER_H = 178;
function towerSprite(night: boolean): HTMLCanvasElement {
  return cached(`cc-tower-${night ? 1 : 0}`, TOWER_W, TOWER_H, (c) => {
    const m = TOWER_W / 2;
    const B = TOWER_H;
    // 塔身
    const bx = m - 25;
    const bodyTop = 62;
    px(c, '#efdcbc', bx, bodyTop, 50, B - bodyTop);
    const rand = seeded(1201);
    for (let y = bodyTop, row = 0; y < B; y += 6, row += 1) {
      for (let x = bx - (row % 2) * 6; x < bx + 50; x += 12) {
        const a = Math.max(bx, x);
        const b = Math.min(bx + 50, x + 12);
        px(c, ['#f2e1c4', '#ecd7b4', '#e8d2ae'][Math.floor(rand() * 3)]!, a, y, b - a, 6);
        px(c, 'rgba(140,110,80,0.25)', b - 1, y, 1, 6);
        px(c, 'rgba(140,110,80,0.22)', a, y + 5, b - a, 1);
      }
    }
    px(c, 'rgba(255,252,240,0.5)', bx, bodyTop, 3, B - bodyTop);
    px(c, 'rgba(130,85,80,0.2)', bx + 37, bodyTop, 13, B - bodyTop);
    // 珊瑚色的腰帶、壁柱
    for (const y of [bodyTop + 44, B - 34]) {
      px(c, STONE.hi, bx - 3, y, 56, 3);
      px(c, '#d98663', bx - 1, y + 3, 52, 4);
      px(c, '#b8674c', bx - 1, y + 6, 52, 1);
      px(c, STONE.light, bx - 2, y + 7, 54, 2);
    }
    for (const x of [bx - 2, bx + 46]) {
      px(c, STONE.hi, x, bodyTop + 53, 6, 28);
      px(c, STONE.mid, x + 5, bodyTop + 53, 1, 28);
    }
    // 窗
    for (const dx of [-13, 6]) {
      arch(c, STONE.hi, m + dx - 1.5, bodyTop + 56, 10, 21);
      arch(c, night ? '#ffdf8c' : '#48687c', m + dx, bodyTop + 58, 7, 18);
      px(c, STONE.light, m + dx + 3, bodyTop + 59, 1, 17);
      px(c, STONE.light, m + dx, bodyTop + 67, 7, 1);
    }
    // 大門
    arch(c, STONE.hi, m - 13, B - 27, 26, 27);
    arch(c, '#d98663', m - 11, B - 25, 22, 25);
    arch(c, TEAL.dark, m - 9, B - 23, 18, 23);
    px(c, TEAL.deep, m - 0.5, B - 23, 1, 23);
    for (const dx of [-7, 2]) {
      px(c, TEAL.base, m + dx, B - 14, 5, 5);
      px(c, TEAL.base, m + dx, B - 7, 5, 5);
    }
    ell(c, m, B - 28, 3.5, 3, GOLD.base);
    // 鐘面（針另外畫）
    ell(c, m, bodyTop + 22, 19, 19, STONE.hi);
    ell(c, m, bodyTop + 22, 17.4, 17.4, GOLD.dark);
    ell(c, m, bodyTop + 22, 16.4, 16.4, GOLD.base);
    ell(c, m, bodyTop + 22, 14.4, 14.4, night ? '#fff0bd' : '#2f6f84');
    ell(c, m, bodyTop + 22, 9, 9, night ? '#ffe39a' : '#3c8599');
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const big = i % 3 === 0;
      ell(c, m + Math.sin(a) * 12, bodyTop + 22 - Math.cos(a) * 12, big ? 1.5 : 0.8, big ? 1.5 : 0.8, night ? '#a5602f' : GOLD.hi);
    }
    // 鐘室：四根柱子、三個拱（鐘另外畫）
    px(c, STONE.hi, bx - 5, bodyTop - 3, 60, 4);
    px(c, STONE.mid, bx - 5, bodyTop + 1, 60, 2);
    px(c, '#ecd9b8', bx + 2, 32, 46, bodyTop - 35);
    px(c, night ? '#7a5236' : '#4b5c70', bx + 7, 40, 36, bodyTop - 43);
    arch(c, night ? '#7a5236' : '#4b5c70', bx + 12, 34, 26, 26);
    for (const x of [bx + 2, bx + 43]) {
      px(c, STONE.hi, x, 32, 6, bodyTop - 35);
      px(c, STONE.mid, x + 5, 32, 1, bodyTop - 35);
    }
    px(c, STONE.hi, bx - 1, 29, 52, 4);
    px(c, STONE.mid, bx - 1, 33, 52, 1);
    // 青綠色的圓頂、金色的尖
    c.fillStyle = TEAL.base;
    c.beginPath();
    c.moveTo(m - 24, 30);
    c.quadraticCurveTo(m - 24, 14, m, 9);
    c.quadraticCurveTo(m + 24, 14, m + 24, 30);
    c.fill();
    c.fillStyle = TEAL.dark;
    c.beginPath();
    c.moveTo(m + 8, 30);
    c.quadraticCurveTo(m + 11, 16, m, 9);
    c.quadraticCurveTo(m + 24, 14, m + 24, 30);
    c.fill();
    c.strokeStyle = TEAL.hi;
    c.lineWidth = 1.2;
    for (const dx of [-17, -9]) {
      c.beginPath();
      c.moveTo(m + dx, 30);
      c.quadraticCurveTo(m + dx, 16, m, 9);
      c.stroke();
    }
    px(c, GOLD.base, m - 1, 2, 2, 8);
    ell(c, m, 8, 2.6, 2.6, GOLD.hi);
  });
}
function drawTower(c: C, d: DrawCtx): void {
  const x = Math.round(CC.tower.x * T);
  const by = Math.round(CC.tower.y * T);
  px(c, 'rgba(60,44,44,0.25)', x - 27, by - 1, 60, 4);
  blit(c, towerSprite(d.night), x - TOWER_W / 2, by);
  const top = by - TOWER_H;
  const now = Date.now();
  // 指針：台灣時間
  const min = ((now / 60000) % 60 + 60) % 60;
  const hr = (now / 3600000 + 8) % 12;
  const fy = top + 84;
  const hand = (a: number, len: number, w: number) => line(c, d.night ? '#7a3f22' : '#fff6de', x, fy, x + Math.sin(a) * len, fy - Math.cos(a) * len, w);
  hand((hr / 12) * Math.PI * 2, 6.5, 2);
  hand((min / 60) * Math.PI * 2, 10.5, 1.3);
  ell(c, x, fy, 1.5, 1.5, GOLD.hi);
  // 鐘：整點、每刻鐘會搖
  const ring = chime(now);
  const a = Math.sin(d.seconds * 4.4) * 0.5 * ring.swing;
  c.save();
  c.translate(x, top + 38);
  c.rotate(a);
  px(c, WOOD.dark, -9, -2, 18, 2);
  c.fillStyle = GOLD.base;
  c.beginPath();
  c.moveTo(-3, 0);
  c.quadraticCurveTo(-7, 3, -8, 14);
  c.lineTo(8, 14);
  c.quadraticCurveTo(7, 3, 3, 0);
  c.fill();
  px(c, GOLD.hi, -5, 3, 2, 9);
  px(c, GOLD.dark, 4, 4, 2, 9);
  px(c, GOLD.dark, -9, 13, 18, 2);
  ell(c, -a * 9, 16, 2, 2, GOLD.dark);
  c.restore();
  if (ring.swing > 0) {
    for (let i = 0; i < 3; i += 1) {
      const k = (d.seconds * 0.55 + i / 3) % 1;
      c.strokeStyle = `rgba(255,240,190,${((1 - k) * 0.7 * ring.swing).toFixed(2)})`;
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(x, top + 47, 18 + k * 60, 9 + k * 30, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
}
// 整點敲鐘時從塔頂飛出來的白鴿（夜裡也飛）
function drawDoves(c: C, d: DrawCtx): void {
  const ring = chime(Date.now());
  if (!ring.hour || ring.swing <= 0) return;
  const x = CC.tower.x * T;
  const y = CC.tower.y * T - TOWER_H + 40;
  for (let i = 0; i < 14; i += 1) {
    const a = d.seconds * (0.5 + (i % 4) * 0.07) + i * 0.9;
    const r = 34 + (i % 5) * 16;
    const px0 = x + Math.cos(a) * r * 1.7;
    const py = y + Math.sin(a) * r * 0.42 + (i % 3) * 7;
    const f = Math.sin(d.seconds * 11 + i) * 3;
    line(c, '#ffffff', px0 - 4, py - f, px0, py, 1.6);
    line(c, '#e8edf0', px0, py, px0 + 4, py - f, 1.6);
  }
}

const HALL_W = 96;
const HALL_H = 88;
function hallSprite(side: 0 | 1, night: boolean): HTMLCanvasElement {
  return cached(`cc-hall-${side}-${night ? 1 : 0}`, HALL_W, HALL_H, (c) => {
    const w = HALL_W;
    const B = HALL_H;
    const wall = side ? '#f0d9b8' : '#f3e0c0';
    px(c, wall, 2, 28, w - 4, B - 28);
    px(c, 'rgba(255,252,240,0.45)', 2, 28, 3, B - 28);
    // 二樓：長窗、陽台欄杆
    for (let i = 0; i < 5; i += 1) {
      const x = 10 + i * 17;
      arch(c, STONE.hi, x - 2, 32, 12, 20);
      arch(c, night ? '#ffdf8c' : '#4b6a7c', x, 34, 8, 18);
      px(c, STONE.light, x + 3.5, 35, 1, 17);
      if (!night) px(c, '#86adb8', x + 1, 39, 2, 6);
    }
    px(c, STONE.hi, 0, 51, w, 2);
    for (let x = 2; x < w - 2; x += 4) px(c, STONE.light, x, 53, 2, 5);
    px(c, STONE.mid, 0, 57, w, 2);
    // 一樓：拱廊，裡面有書和燈
    px(c, '#e2ccaa', 2, 59, w - 4, B - 59);
    for (let i = 0; i < 5; i += 1) {
      const x = 5 + i * 17.5;
      arch(c, STONE.hi, x - 1, 61, 16, B - 61);
      arch(c, night ? '#8a5c38' : '#5a5560', x + 1, 63, 12, B - 63);
      px(c, night ? '#c98a4a' : '#746a70', x + 1, B - 7, 12, 7);
      for (let j = 0; j < 4; j += 1) px(c, ['#d2694f', '#5fa39a', '#e9bd55', '#7a8fb0'][(j + i + side) % 4]!, x + 2.5 + j * 2.6, B - 13, 2, 6);
      px(c, WOOD.dark, x + 2, B - 7, 10, 1);
      px(c, night ? '#fff0b4' : '#d8c49a', x + 6, 68, 2, 3);
    }
    // 屋簷、瓦、欄杆上的石球
    tileRoof(c, 0, 12, w, 14, 8);
    px(c, STONE.hi, 0, 26, w, 3);
    px(c, 'rgba(70,45,45,0.25)', 0, 29, w, 2);
    for (const x of [6, w / 2, w - 6]) {
      px(c, STONE.light, x - 2, 5, 4, 8);
      ell(c, x, 4, 3, 3, STONE.hi);
    }
    // 中間的旗子／匾
    px(c, side ? '#5b7fa0' : TEAL.base, w / 2 - 14, 44, 28, 9);
    px(c, GOLD.base, w / 2 - 14, 44, 28, 1);
    text(c, side ? '潮汐書院' : '水都書庫', w / 2, 49, '#fff8e4', `900 6px ${FONT_TC}`);
  });
}
const FOUNTAIN_W = 60;
function fountainSprite(): HTMLCanvasElement {
  return cached('cc-fountain', FOUNTAIN_W, 48, (c) => {
    const m = FOUNTAIN_W / 2;
    ell(c, m, 36, 28, 11.5, STONE.dark);
    ell(c, m, 33, 28, 11.5, STONE.hi);
    ell(c, m, 33, 25, 9.6, STONE.mid);
    ell(c, m, 34, 24.4, 8.8, WATER.base);
    ell(c, m - 6, 32, 12, 4, WATER.light);
    // 扇貝造型的水盤
    px(c, STONE.mid, m - 3, 20, 6, 15);
    px(c, STONE.hi, m - 3, 20, 2, 15);
    c.fillStyle = '#f4cfb8';
    c.beginPath();
    c.moveTo(m - 13, 15);
    c.quadraticCurveTo(m, 30, m + 13, 15);
    c.fill();
    ell(c, m, 15, 13, 4, '#fbe6d4');
    ell(c, m, 15.5, 11, 3, WATER.light);
    for (const dx of [-8, -4, 0, 4, 8]) line(c, '#d9a58c', m + dx, 18, m + dx * 0.3, 23);
    ell(c, m, 10, 3.2, 3.2, '#fff8f0');
    ell(c, m - 1, 9, 1.2, 1.2, '#ffffff');
  });
}
function drawFountain(c: C, d: DrawCtx): void {
  const x = Math.round(CC.fountain.x * T);
  const by = Math.round(CC.fountain.y * T) + 7;
  blit(c, fountainSprite(), x - FOUNTAIN_W / 2, by);
  const top = by - 48;
  for (let i = 0; i < 26; i += 1) {
    const k = (d.seconds * 0.8 + i / 26) % 1;
    const a = (i * 2.4) % 6.28;
    const r = k * 17;
    px(c, `rgba(236,252,250,${(0.95 - k * 0.5).toFixed(2)})`, Math.round(x + Math.cos(a) * r), Math.round(top + 7 - Math.sin(k * Math.PI) * 11 + k * k * 25 + Math.sin(a) * r * 0.25), 1, 2);
  }
  for (let i = 0; i < 3; i += 1) {
    const k = (d.seconds * 0.5 + i / 3) % 1;
    c.strokeStyle = `rgba(220,250,246,${(0.7 * (1 - k)).toFixed(2)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(x, top + 34, 8 + k * 15, 3 + k * 5, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

// ═══════════════════ 水門、橋 ═══════════════════
const GATE_W = 92;
const GATE_H = 98;
function gateSprite(night: boolean): HTMLCanvasElement {
  return cached(`cc-gate-${night ? 1 : 0}`, GATE_W, GATE_H, (c) => {
    const m = GATE_W / 2;
    const B = GATE_H;
    for (const x of [m - 40, m + 24]) {
      px(c, '#e3cda8', x, 26, 16, B - 26);
      const rand = seeded(x + 9);
      for (let y = 26, j = 0; y < B; y += 6, j += 1) {
        px(c, rand() < 0.5 ? '#ead7b6' : '#dac39c', x, y, 16, 5);
        px(c, 'rgba(120,92,70,0.3)', x + (j % 2 ? 5 : 10), y, 1, 6);
      }
      px(c, STONE.hi, x, 26, 2, B - 26);
      px(c, 'rgba(110,75,70,0.25)', x + 12, 26, 4, B - 26);
      px(c, STONE.hi, x - 2, 24, 20, 3);
      arch(c, night ? '#ffdf8c' : '#4b6a7c', x + 5, 38, 6, 12);
      // 尖頂
      poly(c, TEAL.base, [[x - 2, 24], [x + 8, 3], [x + 18, 24]]);
      poly(c, TEAL.dark, [[x + 9, 24], [x + 8, 3], [x + 18, 24]]);
      line(c, TEAL.hi, x + 1, 22, x + 8, 5);
      ell(c, x + 8, 3, 2, 2, GOLD.base);
      px(c, STONE.mid, x - 2, B - 6, 20, 6);
      px(c, STONE.hi, x - 2, B - 7, 20, 2);
    }
    // 中間的機房：大齒輪和絞盤
    px(c, '#d9886a', m - 25, 34, 50, 17);
    px(c, 'rgba(255,240,220,0.35)', m - 25, 34, 50, 2);
    tileRoof(c, m - 28, 25, 56, 9, 5);
    px(c, STONE.hi, m - 26, 50, 52, 4);
    px(c, STONE.mid, m - 26, 53, 52, 1);
    for (const dx of [-17, 11]) arch(c, night ? '#ffdf8c' : '#4b6a7c', m + dx, 37, 6, 11);
    // 門洞後面的影子
    px(c, 'rgba(20,60,76,0.28)', m - 24, 54, 48, 4);
  });
}
function drawGate(c: C, d: DrawCtx): void {
  const x = Math.round(CC.gate.x * T);
  const by = Math.round(CC.gate.y * T);
  const t = tide(Date.now());
  // 閘門：水位越高放得越低
  const dy = Math.round(4 + t * 16);
  const gy = by - GATE_H + 50;
  for (let i = 0; i < 6; i += 1) {
    const gx = x - 24 + i * 8;
    px(c, i % 2 ? WOOD.base : '#a37045', gx, gy, 8, dy + 6);
    px(c, WOOD.dark, gx + 7, gy, 1, dy + 6);
  }
  px(c, '#6c727c', x - 24, gy + dy, 48, 2);
  px(c, '#6c727c', x - 24, gy + dy - 7, 48, 1);
  for (let i = 0; i < 6; i += 1) poly(c, '#6c727c', [[x - 23 + i * 8, gy + dy + 6], [x - 20 + i * 8, gy + dy + 10], [x - 17 + i * 8, gy + dy + 6]]);
  blit(c, gateSprite(d.night), x - GATE_W / 2, by);
  // 齒輪慢慢轉
  c.save();
  c.translate(x, by - GATE_H + 42);
  c.rotate(t * 5);
  ell(c, 0, 0, 7, 7, GOLD.dark);
  for (let i = 0; i < 8; i += 1) {
    c.rotate(Math.PI / 4);
    px(c, GOLD.dark, -1.5, -9, 3, 4);
  }
  ell(c, 0, 0, 5.4, 5.4, GOLD.base);
  ell(c, 0, 0, 2.2, 2.2, WOOD.deep);
  c.restore();
}

// 小水道的拱橋（側面看得到橋洞）
function sideBridgeSprite(): HTMLCanvasElement {
  const w = Math.round(3.6 * T) + 16;
  return cached('cc-sidebridge', w, 62, (c) => {
    const y0 = 8;
    const y1 = 8 + Math.round((CC.sideBridgeY.y1 - CC.sideBridgeY.y0) * T);
    // 橋面
    for (let x = 0; x < w; x += 1) {
      const up = Math.round(Math.sin((x / w) * Math.PI) * 4);
      px(c, STONE.hi, x, y0 - up, 1, 3);
      px(c, x % 7 < 1 ? STONE.mid : '#e5d6ba', x, y0 + 3 - up, 1, y1 - y0 - 3);
      // 側牆
      px(c, STONE.hi, x, y1 - up, 1, 3);
      px(c, x % 9 < 1 ? STONE.dark : STONE.base, x, y1 + 3 - up, 1, 22 + up);
    }
    for (let y = y0 + 9; y < y1 - 3; y += 7) for (let x = 2; x < w; x += 1) px(c, 'rgba(140,110,80,0.22)', x, y - Math.round(Math.sin((x / w) * Math.PI) * 4), 1, 1);
    // 橋洞
    const m = w / 2;
    c.fillStyle = STONE.hi;
    c.beginPath();
    c.ellipse(m, y1 + 25, 27, 20, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = '#1f5a6a';
    c.beginPath();
    c.ellipse(m, y1 + 25, 24, 17, 0, Math.PI, 0);
    c.fill();
    px(c, '#2f7f8c', m - 22, y1 + 18, 44, 7);
    for (const [dx, yy, l] of [[-16, 19, 10], [2, 21, 13], [-6, 23, 8]] as const) px(c, 'rgba(190,238,230,0.6)', m + dx, y1 + yy, l, 1);
    c.fillStyle = GOLD.base;
    c.fillRect(m - 3, y1 + 1, 6, 6);
    ell(c, m, y1 + 4, 1.6, 1.6, '#d2694f');
  });
}
// 跨主運河的橋：橋面中間拱起來（用亮暗表現），兩邊欄杆
function bridgeSprite(k: number): HTMLCanvasElement {
  const b = CC.bridges[k]!;
  const w = Math.round(b.half * 2 * T);
  const h = Math.round(BS - BN) + 14;
  return cached(`cc-bridge-${k}`, w + 14, h, (c) => {
    const X = 7;
    const base = b.grand ? ['#e9dbc0', '#dfceb0'] : [WOOD.base, '#a67246'];
    for (let y = 0; y < h; y += 1) {
      const u = y / h;
      const lum = Math.sin(u * Math.PI);
      const step = b.grand ? 5 : 4;
      px(c, base[Math.floor(y / step) % 2]!, X, y, w, 1);
      if (y % step === 0) px(c, b.grand ? 'rgba(130,102,78,0.4)' : 'rgba(70,42,28,0.5)', X, y, w, 1);
      if (y % step === 1) px(c, 'rgba(255,250,232,0.4)', X, y, w, 1);
      px(c, `rgba(255,248,226,${(lum * 0.28).toFixed(3)})`, X, y, w, 1);
      if (u > 0.55) px(c, `rgba(96,66,60,${((u - 0.55) * 0.35).toFixed(3)})`, X, y, w, 1);
    }
    if (b.grand) {
      // 中間一條磁磚
      px(c, '#5fa39a', X + w / 2 - 5, 0, 10, h);
      for (let y = 2; y < h; y += 8) {
        ell(c, X + w / 2, y + 2, 3, 2.4, '#f3e3c4');
        ell(c, X + w / 2, y + 2, 1.4, 1.2, '#d68e68');
      }
    }
    // 欄杆：外側面、頂面
    for (const s of [0, 1]) {
      const x = s ? X + w - 1 : X - 5;
      px(c, b.grand ? STONE.mid : WOOD.dark, x, 0, 6, h);
      px(c, b.grand ? STONE.hi : WOOD.hi, x + 1, 0, 4, h);
      for (let y = 6; y < h; y += 13) {
        px(c, b.grand ? STONE.mid : WOOD.deep, x, y + 5, 6, 1);
        px(c, b.grand ? '#ffffff' : '#ecc48c', x, y, 6, 5);
      }
    }
  });
}
function drawBridge(c: C, k: number): void {
  const b = CC.bridges[k]!;
  const s = bridgeSprite(k);
  blit(c, s, (b.x - b.half) * T - 7, BS + 7);
}

// ═══════════════════ 船 ═══════════════════
// 尖頭翹起來的小船：x 中心、by 吃水線、len 長、dir 方向
function hull(c: C, x: number, by: number, len: number, depth: number, dir: 1 | -1, col: string, trim: string): void {
  const L = len / 2;
  c.save();
  c.translate(x, by);
  c.scale(dir, 1);
  ell(c, 0, 1, L * 0.96, 2.4, 'rgba(16,58,76,0.45)');
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-L - 2, -depth - 4);
  c.quadraticCurveTo(-L * 0.8, -depth + 1, 0, -depth + 1);
  c.quadraticCurveTo(L * 0.8, -depth + 1, L + 4, -depth - 9);
  c.quadraticCurveTo(L * 0.95, 0, L * 0.62, 1);
  c.lineTo(-L * 0.7, 1);
  c.quadraticCurveTo(-L * 0.98, 0, -L - 2, -depth - 4);
  c.fill();
  c.strokeStyle = trim;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-L - 2, -depth - 4);
  c.quadraticCurveTo(-L * 0.8, -depth + 1, 0, -depth + 1);
  c.quadraticCurveTo(L * 0.8, -depth + 1, L + 4, -depth - 9);
  c.stroke();
  // 船頭捲起來的貝殼
  ell(c, L + 3, -depth - 9, 2.6, 2.6, trim);
  ell(c, L + 3, -depth - 9, 1, 1, col);
  c.restore();
}
interface Boat {
  y: number;
  dir: 1 | -1;
  v: number;
  p: number;
  col: string;
  trim: string;
  kind: 'ferry' | 'flowers' | 'crates';
}
const BOATS: Boat[] = [
  { y: 22.6, dir: 1, v: 11, p: 120, col: '#2f5f73', trim: GOLD.base, kind: 'ferry' },
  { y: 24.1, dir: -1, v: 8, p: 500, col: '#b2574a', trim: '#f6e6c8', kind: 'flowers' },
  { y: 22.6, dir: 1, v: 11, p: 640, col: '#6d8a5c', trim: '#f6e6c8', kind: 'crates' },
  { y: 24.1, dir: -1, v: 8, p: 60, col: '#48558a', trim: GOLD.base, kind: 'ferry' },
];
// 會動的燈：船燈、市場、水面倒影（畫的時候改位置）
const boatLamps = BOATS.map(() => ({ x: -99, y: 0, r: 26, color: 'rgba(255, 184, 96, 0.7)' }));
const boatGlints = BOATS.map(() => ({ x: -99, y: 0, r: 14, color: 'rgba(255, 178, 84, 0.45)' }));
function drawBoats(c: C, d: DrawCtx): void {
  const s = d.seconds;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  for (const [k, b] of BOATS.entries()) {
    const span = W + 120;
    const run = (s * b.v + b.p) % span;
    const x = b.dir > 0 ? run - 60 : W + 60 - run;
    const by = Math.round(b.y * T + Math.sin(s * 1.6 + k) * 0.9);
    // 船後面的水痕
    for (let i = 0; i < 6; i += 1) {
      const wx = x - b.dir * (22 + i * 9);
      px(c, `rgba(222,248,244,${(0.5 - i * 0.07).toFixed(2)})`, Math.round(wx), by - 2 + (i % 2) * 3, 7, 1);
    }
    // 撐船的人、客人、貨（先畫，下半身被船身擋住）
    const man = getAvatarFrame(lookColors(k % 5, 3 + (k % 2), { body: k % 2 }), b.dir > 0 ? 'right' : 'left', 'idle');
    c.drawImage(man, Math.round(x - b.dir * 15 - 8), by - 26);
    ell(c, x - b.dir * 15, by - 25, 6, 1.8, '#e9cf96');
    ell(c, x - b.dir * 15, by - 27, 3, 2, '#d8b878');
    const sway = Math.sin(s * 1.6 + k) * 5;
    line(c, WOOD.dark, x - b.dir * 11, by - 25, x - b.dir * (24 + sway), by + 3, 1.4);
    if (b.kind === 'ferry') {
      for (const [i, dx] of [0, 9].entries()) {
        const f = getAvatarFrame(lookColors((k + i * 2) % 5, (k + i) % 4, { body: i }), b.dir > 0 ? 'right' : 'left', 'idle');
        c.drawImage(f, 0, 0, 16, 14, Math.round(x + b.dir * dx - 8), by - 19, 16, 14);
      }
    } else if (b.kind === 'flowers') {
      for (let i = 0; i < 9; i += 1) {
        const fx = x + b.dir * (-5 + i * 2.8);
        ell(c, fx, by - 9 - (i % 2) * 2.5, 2.8, 2.6, LEAF.base);
        ell(c, fx, by - 11 - (i % 2) * 2.5, 1.9, 1.7, ['#ffd35c', '#f2607a', '#ffffff', '#c79af0'][i % 4]!);
      }
    } else {
      for (let i = 0; i < 3; i += 1) {
        const bx = Math.round(x + b.dir * (-3 + i * 8) - 4);
        px(c, WOOD.base, bx, by - 14, 8, 8);
        px(c, WOOD.hi, bx, by - 14, 8, 1);
        px(c, WOOD.dark, bx + 7, by - 14, 1, 8);
        for (let j = 0; j < 3; j += 1) ell(c, bx + 1.5 + j * 2.4, by - 15, 1.5, 1.5, ['#f08c4a', '#f3c84f', '#9cc65a'][i]!);
      }
    }
    hull(c, x, by, 44, 7, b.dir, b.col, b.trim);
    // 船頭的燈
    const lx = x + b.dir * 21;
    px(c, '#5a4636', Math.round(lx), by - 23, 1, 9);
    ell(c, lx + 0.5, by - 24, 2.6, 3, d.night ? '#fff0b0' : '#f3d79a');
    Object.assign(boatLamps[k]!, { x: lx, y: by - 23 });
    Object.assign(boatGlints[k]!, { x: lx + Math.sin(s * 2) * 2, y: by + 7 });
  }
  c.restore();
}

// ── 水上市場的攤船 ──
type StallKey = keyof typeof CC.market;
const STALL: Record<StallKey, { awn: string; col: string; name: string; look: ReturnType<typeof lookColors> }> = {
  skewer: { awn: '#d2694f', col: '#2f6476', name: '烤魚串', look: lookColors(3, 2, { body: 0 }) },
  soda: { awn: '#3f9aa8', col: '#e0a24c', name: '港口蘇打', look: lookColors(1, 1, { body: 1 }) },
  tart: { awn: '#e3b04b', col: '#9c5560', name: '杏仁塔', look: lookColors(4, 0, { body: 1 }) },
};
const STALL_W = 72;
function stallCanopy(k: StallKey): HTMLCanvasElement {
  return cached(`cc-stall-${k}`, STALL_W, 26, (c) => {
    const { awn } = STALL[k];
    // 有弧度的條紋棚
    for (let x = 4; x < STALL_W - 4; x += 1) {
      const u = (x - 4) / (STALL_W - 8);
      const up = Math.sin(u * Math.PI) * 6;
      px(c, Math.floor((x - 4) / 8) % 2 ? '#fdf4e2' : awn, x, 9 - up, 1, 11);
      px(c, 'rgba(255,255,255,0.3)', x, 9 - up, 1, 2);
      px(c, 'rgba(60,30,30,0.18)', x, 17 - up, 1, 3);
    }
    for (let x = 4; x < STALL_W - 4; x += 8) {
      const u = (x + 0 - 4) / (STALL_W - 8);
      ell(c, x + 4, 20 - Math.sin(Math.min(1, u + 0.06) * Math.PI) * 6, 4, 2.6, ((x - 4) / 8) % 2 ? '#fdf4e2' : awn);
    }
  });
}
function drawStall(c: C, k: StallKey, d: DrawCtx): void {
  const s = d.seconds;
  const { col, name, look } = STALL[k];
  const cx = Math.round(CC.market[k] * T);
  const by = Math.round(CC.marketY * T + Math.sin(s * 1.3 + cx) * 0.8);
  for (const dx of [-27, 25]) px(c, WOOD.dark, cx + dx, by - 46, 2, 40);
  c.drawImage(getAvatarFrame(look, 'down', 'idle'), cx - 8, by - 33);
  hull(c, cx, by, 66, 9, 1, col, '#f8e8c8');
  // 檯面、貨
  px(c, WOOD.dark, cx - 24, by - 13, 48, 4);
  px(c, WOOD.hi, cx - 24, by - 15, 48, 3);
  px(c, '#f8edd4', cx - 17, by - 8, 34, 7);
  text(c, name, cx, by - 4.3, WOOD.deep, `900 5.6px ${FONT_TC}`, 'center', 32);
  if (k === 'skewer') {
    px(c, '#4a4448', cx - 23, by - 19, 15, 4);
    px(c, Math.sin(s * 7) > 0 ? '#ff9a4a' : '#e8603a', cx - 22, by - 17, 13, 1);
    for (let i = 0; i < 3; i += 1) {
      ell(c, cx - 20 + i * 5, by - 21, 2.2, 1.3, '#d99a5a');
      px(c, '#f0dcb4', cx - 20 + i * 5, by - 20, 1, 3);
    }
    for (let i = 0; i < 4; i += 1) ell(c, cx + 11 + i * 3.4, by - 17 - (i % 2), 3, 1.6, i % 2 ? '#9fb8c8' : '#7f9fb4');
    for (let i = 0; i < 4; i += 1) {
      const t = (s * 0.45 + i / 4) % 1;
      ell(c, cx - 15 + Math.sin(s * 1.5 + i) * 3, by - 24 - t * 24, 1.5 + t * 2.5, 1.2 + t * 2, `rgba(250,246,240,${(0.5 * (1 - t)).toFixed(2)})`);
    }
  } else if (k === 'soda') {
    for (let i = 0; i < 8; i += 1) {
      if (i === 3 || i === 4) continue;
      const x = cx - 22 + i * 6;
      px(c, '#dff4f6', x, by - 24, 4, 9);
      px(c, ['#58b8d8', '#5ad0c0', '#7aa8ec'][i % 3]!, x, by - 21, 4, 6);
      px(c, '#ffffff', x, by - 21, 1, 5);
      px(c, '#f2607a', x + 2, by - 27, 1, 4);
      const t = (s * 0.7 + i * 0.3) % 1;
      px(c, `rgba(255,255,255,${(1 - t).toFixed(2)})`, x + 1 + (i % 2), Math.round(by - 17 - t * 5), 1, 1);
    }
  } else {
    for (let i = 0; i < 8; i += 1) {
      if (i === 3 || i === 4) continue;
      const x = cx - 20 + i * 6;
      for (const j of [0, 1]) {
        ell(c, x, by - 17 - j * 3, 3, 1.8, '#c88645');
        ell(c, x, by - 18 - j * 3, 2.4, 1.2, '#f6dc94');
      }
      px(c, '#fff6e0', x - 1, by - 22, 2, 1);
    }
  }
  blit(c, stallCanopy(k), cx - STALL_W / 2, by - 34);
  const lx = cx + 30 + Math.sin(s * 1.4 + cx) * 0.8;
  px(c, '#5a4636', Math.round(lx), by - 40, 1, 4);
  ell(c, lx + 0.5, by - 33, 3.4, 4.2, d.night ? '#ffe79c' : '#fbe9c4');
  px(c, STALL[k].awn, Math.round(lx - 2), by - 37, 5, 1);
  px(c, STALL[k].awn, Math.round(lx - 2), by - 30, 5, 1);
}

// ── 船屋：船艙（屋頂花園）、甲板 ──
function houseboatSprite(k: 0 | 1, night: boolean): HTMLCanvasElement {
  const b = CC.boats[k];
  const w = Math.round((b.x1 - b.x0) * T);
  return cached(`cc-hb-${k}-${night ? 1 : 0}`, w + 12, 112, (c) => {
    const X = 6;
    const y0 = 34;
    const y1 = y0 + Math.round((CC.deck.y1 - CC.deck.y0) * T);
    const col = k ? '#a94f4a' : '#2f6476';
    // 甲板
    c.beginPath();
    c.moveTo(X + 14, y0);
    c.lineTo(X + w - 14, y0);
    c.quadraticCurveTo(X + w, y0 + 4, X + w, y1);
    c.lineTo(X, y1);
    c.quadraticCurveTo(X, y0 + 4, X + 14, y0);
    c.closePath();
    c.fillStyle = '#c4925e';
    c.fill();
    c.save();
    c.clip();
    for (let y = y0; y < y1; y += 5) {
      px(c, (y - y0) % 10 < 5 ? '#c9985f' : '#c4925a', X, y, w, 5);
      px(c, 'rgba(90,54,34,0.4)', X, y + 4, w, 1);
      px(c, 'rgba(255,236,200,0.22)', X, y, w, 1);
      px(c, 'rgba(90,54,34,0.4)', X + 24 + ((y * 37) % Math.max(1, w - 48)), y, 1, 5);
    }
    px(c, 'rgba(255,240,210,0.6)', X, y0, w, 1);
    c.restore();
    // 船舷：漆色、白線、圓窗
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(X - 3, y1 - 4);
    c.lineTo(X + w + 3, y1 - 4);
    c.quadraticCurveTo(X + w - 1, y1 + 22, X + w - 14, y1 + 25);
    c.lineTo(X + 14, y1 + 25);
    c.quadraticCurveTo(X + 1, y1 + 22, X - 3, y1 - 4);
    c.fill();
    px(c, '#fbeccc', X - 3, y1 - 5, w + 6, 3);
    px(c, GOLD.base, X - 1, y1 + 3, w + 2, 1);
    px(c, 'rgba(0,0,0,0.18)', X + 8, y1 + 19, w - 16, 6);
    for (let i = 0; i < 6; i += 1) {
      const x = X + 26 + (i * (w - 52)) / 5;
      ell(c, x, y1 + 11, 4.4, 4.4, GOLD.base);
      ell(c, x, y1 + 11, 3, 3, night ? '#ffdf8c' : '#a8d4d8');
    }
    // 船艙
    const cx0 = X + Math.round((b.cabin.x0 - b.x0) * T);
    const cw = Math.round((b.cabin.x1 - b.cabin.x0) * T);
    const cb = y0 + 38;
    px(c, 'rgba(60,36,30,0.3)', cx0 - 2, cb, cw + 6, 3);
    px(c, k ? '#f3e2c0' : '#f0d9a6', cx0, cb - 32, cw, 32);
    for (let x = cx0; x < cx0 + cw; x += 5) px(c, 'rgba(120,84,60,0.2)', x, cb - 32, 1, 32);
    px(c, 'rgba(255,255,255,0.45)', cx0, cb - 32, 2, 32);
    const door = k ? cx0 + 8 : cx0 + cw - 20;
    px(c, WOOD.dark, door - 1, cb - 25, 14, 25);
    px(c, col, door, cb - 24, 12, 24);
    ell(c, door + 6, cb - 17, 3, 3, night ? '#ffdf8c' : '#a8d4d8');
    px(c, GOLD.base, door + 9, cb - 10, 1, 2);
    for (let i = 0; i < 2; i += 1) {
      const x = (k ? door + 20 : cx0 + 8) + i * 25;
      px(c, WOOD.dark, x - 1, cb - 25, 19, 14);
      px(c, night ? '#ffdf8c' : '#6fa3b0', x, cb - 24, 17, 12);
      px(c, '#fff8e6', x, cb - 24, 4, 9);
      px(c, '#fff8e6', x + 13, cb - 24, 4, 9);
      px(c, WOOD.dark, x + 8, cb - 24, 1, 12);
      flowers(c, x - 1, cb - 11, 19, k + i);
    }
    // 屋頂花園
    px(c, k ? '#8c4340' : '#285666', cx0 - 5, cb - 36, cw + 10, 5);
    px(c, 'rgba(255,255,255,0.3)', cx0 - 5, cb - 36, cw + 10, 1);
    const rand = seeded(k * 31 + 8);
    px(c, LEAF.dark, cx0 - 1, cb - 44, cw + 2, 8);
    for (let i = 0; i < 70; i += 1) {
      const x = cx0 + rand() * cw;
      const y = cb - 48 + rand() * 11;
      ell(c, x, y, 1.6 + rand() * 1.8, 1.4 + rand() * 1.4, [LEAF.hi, LEAF.base, LEAF.dark, LEAF.base][i % 4]!);
      if (i % 4 === 0) ell(c, x, y - 1, 1.1, 1.1, ['#f2607a', '#ffd35c', '#ffffff', '#c79af0'][(i / 4) % 4]!);
    }
    px(c, '#e8dcc4', cx0 + (k ? cw - 18 : 10), cb - 60, 5, 18);
    px(c, '#6c727c', cx0 + (k ? cw - 19 : 9), cb - 62, 7, 3);
  });
}
function drawHouseboat(c: C, k: 0 | 1, d: DrawCtx): void {
  const b = CC.boats[k];
  const x = Math.round(b.x0 * T) - 6;
  const top = Math.round(CC.deck.y0 * T) - 34;
  const w = Math.round((b.x1 - b.x0) * T);
  ell(c, x + 6 + w / 2, top + 104, w / 2, 7, 'rgba(16,58,76,0.4)');
  blit(c, houseboatSprite(k, d.night), x, top + 112);
  // 船邊的水紋
  for (let i = 0; i < w - 20; i += 9) {
    const a = Math.sin(i * 0.4 + d.seconds * 1.7);
    if (a > -0.2) px(c, `rgba(222,250,244,${(0.35 + a * 0.35).toFixed(2)})`, x + 16 + i, top + 104 + (a > 0.5 ? 1 : 0), 6, 1);
  }
  // 煙囪的煙
  const sx = Math.round((k ? b.cabin.x1 * T - 15 : b.cabin.x0 * T + 13));
  for (let i = 0; i < 4; i += 1) {
    const t = (d.seconds * 0.28 + i / 4) % 1;
    ell(c, sx + Math.sin(d.seconds + i * 2) * 2 + t * 6, top + 8 - t * 20, 1.6 + t * 3, 1.4 + t * 2.2, `rgba(250,248,244,${(0.5 * (1 - t)).toFixed(2)})`);
  }
  // 跳板
  const p = Math.round(b.plank * T);
  px(c, 'rgba(16,58,76,0.35)', p - 6, QS + 3, 16, CC.deck.y0 * T - QS);
  px(c, '#dcb27a', p - 8, QS - 4, 16, CC.deck.y0 * T - QS + 8);
  for (let y = QS - 4; y < CC.deck.y0 * T + 3; y += 4) px(c, WOOD.dark, p - 8, y, 16, 1);
  px(c, WOOD.hi, p - 9, QS - 4, 1, CC.deck.y0 * T - QS + 8);
  px(c, WOOD.deep, p + 8, QS - 4, 1, CC.deck.y0 * T - QS + 8);
}
// 甲板前緣的欄杆、救生圈、燈串（畫在坐著的人前面）
function drawDeckRail(c: C, k: 0 | 1, d: DrawCtx): void {
  const b = CC.boats[k];
  const y = Math.round(CC.deck.y1 * T) - 4;
  const x0 = Math.round(b.x0 * T) + 1;
  const x1 = Math.round(b.x1 * T) - 1;
  for (let x = x0; x <= x1; x += 19) px(c, '#fbeccc', x, y - 8, 2, 8);
  px(c, '#fbeccc', x0, y - 9, x1 - x0 + 2, 1.5);
  px(c, 'rgba(251,236,204,0.7)', x0, y - 5, x1 - x0 + 2, 1);
  const rx = k ? x0 + 12 : x1 - 12;
  ell(c, rx, y - 3, 5, 5, '#f6f2ea');
  ell(c, rx, y - 3, 2.3, 2.3, k ? '#a94f4a' : '#2f6476');
  for (const [dx, dy] of [[-4, 0], [3, 0], [0, -4], [0, 3]] as const) px(c, '#e25f4c', rx + dx - 0.5, y - 3 + dy - 0.5, 2, 2);
  void d;
}
const DECK_STRINGS = [
  { x0: 11.2, x1: 17.6, y: 33.35 },
  { x0: 21.4, x1: 27.6, y: 33.35 },
];
function drawDeckLights(c: C, d: DrawCtx): void {
  for (const { x0, x1, y } of DECK_STRINGS) {
    const a = x0 * T;
    const b = x1 * T;
    for (const x of [a, b]) px(c, WOOD.dark, Math.round(x) - 1, y * T, 2, 32);
    c.strokeStyle = '#6b5340';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(a, y * T);
    c.quadraticCurveTo((a + b) / 2, y * T + 16, b, y * T);
    c.stroke();
    for (let i = 1; i < 9; i += 1) {
      const u = i / 9;
      const lx = a + (b - a) * u;
      const ly = y * T + 16 * 2 * u * (1 - u) + 2;
      ell(c, lx, ly, 1.8, 2.2, d.night ? '#fff1b0' : ['#f6d06a', '#f2a08a', '#9fd6c8'][i % 3]!);
    }
  }
}

// ── 水上巴士和碼頭（車站）──
function busSprite(night: boolean): HTMLCanvasElement {
  return cached(`cc-bus-${night ? 1 : 0}`, 168, 52, (c) => {
    c.fillStyle = '#f6ead0';
    c.beginPath();
    c.moveTo(4, 30);
    c.lineTo(164, 26);
    c.quadraticCurveTo(156, 48, 144, 50);
    c.lineTo(18, 50);
    c.quadraticCurveTo(8, 48, 4, 30);
    c.fill();
    c.fillStyle = TEAL.dark;
    c.beginPath();
    c.moveTo(7, 40);
    c.lineTo(159, 40);
    c.quadraticCurveTo(153, 49, 144, 50);
    c.lineTo(18, 50);
    c.quadraticCurveTo(10, 48, 7, 40);
    c.fill();
    px(c, '#e08560', 6, 36, 155, 3);
    // 客艙、窗、屋頂
    px(c, '#fbf3e0', 22, 14, 112, 18);
    for (let i = 0; i < 7; i += 1) {
      px(c, TEAL.dark, 26 + i * 15, 16, 13, 12);
      px(c, night ? '#ffe29a' : '#8cc4cc', 27 + i * 15, 17, 11, 10);
      if (!night) px(c, '#c4e6e6', 28 + i * 15, 18, 3, 6);
      else px(c, '#c88a4a', 31 + i * 15, 22, 4, 5);
    }
    px(c, TEAL.base, 17, 9, 122, 5);
    px(c, TEAL.hi, 17, 9, 122, 1);
    px(c, TEAL.deep, 17, 13, 122, 1);
    px(c, '#fbf3e0', 138, 17, 12, 12);
    px(c, night ? '#ffe29a' : '#8cc4cc', 140, 18, 9, 7);
    px(c, '#e08560', 136, 13, 17, 4);
    px(c, '#f8edd4', 58, 1, 46, 8);
    text(c, '水都 1 路', 81, 5.2, TEAL.deep, `900 6px ${FONT_TC}`);
  });
}
function drawBus(c: C, d: DrawCtx): void {
  const by = Math.round(CC.bus.water * T + Math.sin(d.seconds * 1.1) * 0.9);
  const x = Math.round(CC.bus.x * T) - 84;
  ell(c, x + 84, by, 78, 5, 'rgba(16,58,76,0.45)');
  blit(c, busSprite(d.night), x, by);
  for (let i = 0; i < 130; i += 9) {
    const a = Math.sin(i * 0.5 + d.seconds * 1.9);
    if (a > 0) px(c, `rgba(222,250,244,${(a * 0.7).toFixed(2)})`, x + 20 + i, by, 6, 1);
  }
}
function drawPier(c: C): void {
  const { x0, x1, y1 } = CC.pier;
  const X = x0 * T;
  const w = (x1 - x0) * T;
  const h = y1 * T - QS;
  px(c, 'rgba(16,58,76,0.35)', X + 4, QS, w, h + 12);
  for (let x = X + 6; x < X + w; x += 26) px(c, WOOD.deep, x, y1 * T, 5, 12);
  for (let y = QS - 5, j = 0; y < y1 * T; y += 5, j += 1) {
    px(c, ['#cd9c66', '#c4925e', '#c89760'][j % 3]!, X, y, w, 5);
    px(c, 'rgba(255,240,205,0.3)', X, y, w, 1);
    px(c, 'rgba(90,54,34,0.42)', X, y + 4, w, 1);
    px(c, 'rgba(90,54,34,0.35)', X + 20 + ((j * 43) % (w - 40)), y, 1, 4);
    for (const nx of [4, w - 5]) px(c, 'rgba(70,42,28,0.6)', X + nx, y + 2, 1, 1);
  }
  px(c, WOOD.hi, X, QS - 5, w, 1);
  px(c, WOOD.dark, X, y1 * T - 1, w, 5);
  px(c, WOOD.hi, X, y1 * T - 2, w, 1);
}
// 碼頭入口的門架：站牌、時刻表、布簾
function drawPierArch(c: C, d: DrawCtx): void {
  const x0 = CC.pier.x0 * T + 3;
  const x1 = CC.pier.x1 * T - 3;
  const by = QS + 6;
  for (const x of [x0, x1 - 5]) {
    px(c, 'rgba(40,30,30,0.3)', x - 2, by - 1, 10, 3);
    for (let y = 0; y < 50; y += 1) px(c, Math.floor((y + 2) / 6) % 2 ? '#fbf3e0' : '#4f9fa0', x, by - 50 + y, 5, 1);
    px(c, 'rgba(0,0,0,0.15)', x + 4, by - 50, 1, 50);
    ell(c, x + 2.5, by - 52, 4, 4, GOLD.base);
    ell(c, x + 1.5, by - 53, 1.4, 1.4, GOLD.hi);
  }
  px(c, TEAL.deep, x0 + 4, by - 49, x1 - x0 - 8, 14);
  px(c, TEAL.base, x0 + 4, by - 48, x1 - x0 - 8, 12);
  px(c, GOLD.base, x0 + 4, by - 48, x1 - x0 - 8, 1);
  text(c, '水上巴士碼頭', (x0 + x1) / 2, by - 41.5, '#fff8e4', `900 8px ${FONT_TC}`);
  for (let i = 0; i < 12; i += 1) {
    const x = x0 + 7 + i * ((x1 - x0 - 18) / 11);
    poly(c, ['#e9785c', '#f6d06a', '#fbf3e0', '#7fc0b4'][i % 4]!, [[x - 3, by - 35], [x + 5, by - 35], [x + 1, by - 28 + Math.sin(d.seconds * 2 + i) * 0.8]]);
  }
}

// ═══════════════════ 南岸的東西 ═══════════════════
const LOW_W = 104;
const LOW_H = 74;
function workshopSprite(kind: 'glass' | 'yard', night: boolean): HTMLCanvasElement {
  return cached(`cc-shop-${kind}-${night ? 1 : 0}`, LOW_W, LOW_H, (c) => {
    const B = LOW_H;
    const g = kind === 'glass';
    const wall = g ? '#dfa58a' : '#cbb58c';
    px(c, wall, 4, 28, 96, B - 28);
    const rand = seeded(g ? 5 : 6);
    if (g) for (let y = 28, j = 0; y < B - 4; y += 5, j += 1) for (let x = 4 - (j % 2) * 5; x < 100; x += 10) if (rand() < 0.35) px(c, rand() < 0.5 ? '#cf8b70' : '#e8b59c', Math.max(4, x), y, 9, 4);
    if (!g) for (let x = 4; x < 100; x += 6) px(c, x % 4 ? '#bfa67a' : '#b0966a', x, 28, 1, B - 28);
    px(c, STONE.mid, 4, B - 4, 96, 4);
    // 大門洞
    if (g) {
      arch(c, STONE.light, 9, B - 36, 38, 36);
      arch(c, '#4a3038', 11, B - 34, 34, 34);
      // 窯
      ell(c, 28, B - 6, 13, 13, '#8c5244');
      ell(c, 28, B - 6, 8, 9, '#ff9c40');
      ell(c, 28, B - 4, 5, 6, '#ffe28a');
      px(c, '#4a3038', 11, B - 2, 34, 2);
    } else {
      px(c, WOOD.dark, 7, B - 36, 48, 36);
      px(c, '#4c3a34', 9, B - 34, 44, 34);
      // 造到一半的船：龍骨和肋骨
      c.strokeStyle = '#e2b67c';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(11, B - 22);
      c.quadraticCurveTo(30, B - 3, 51, B - 22);
      c.stroke();
      for (let i = 0; i < 6; i += 1) {
        const x = 16 + i * 6;
        line(c, '#c8955c', x, B - 24, x + (30 - x) * 0.1, B - 9 - Math.abs(x - 31) * 0.3, 1.5);
      }
      px(c, WOOD.dark, 18, B - 8, 4, 8);
      px(c, WOOD.dark, 40, B - 8, 4, 8);
    }
    // 櫥窗
    const wx = g ? 54 : 62;
    const ww = g ? 38 : 30;
    px(c, STONE.light, wx - 2, B - 30, ww + 4, 20);
    px(c, night ? '#ffe2a0' : '#d8ecec', wx, B - 28, ww, 16);
    if (g) {
      for (let i = 0; i < 6; i += 1) {
        const x = wx + 4 + i * 6;
        const col = ['#e9605c', '#3fa8c0', '#f0b440', '#7a6ac8', '#4fb088', '#ee8ab0'][i]!;
        ell(c, x, B - 16, 2.4, 3, col);
        px(c, col, x - 0.7, B - 23 - (i % 2) * 2, 1.5, 6 + (i % 2) * 2);
        px(c, '#ffffff', x - 1, B - 18, 1, 2);
      }
    } else {
      line(c, '#7d8794', wx + 5, B - 26, wx + 5, B - 15, 1.5);
      line(c, '#7d8794', wx + 13, B - 26, wx + 18, B - 15, 1.5);
      ell(c, wx + 24, B - 20, 4, 4, '#a07850');
      ell(c, wx + 24, B - 20, 2.2, 2.2, night ? '#ffe2a0' : '#d8ecec');
    }
    px(c, WOOD.dark, wx - 2, B - 11, ww + 4, 2);
    // 屋頂、招牌
    if (g) {
      px(c, '#b86a52', 78, 2, 10, 20);
      px(c, STONE.light, 76, 1, 14, 3);
    }
    tileRoof(c, 0, 12, LOW_W, 17, 9, g ? TILE : TEAL);
    px(c, 'rgba(60,40,40,0.25)', 4, 30, 96, 2);
    px(c, WOOD.deep, 53, 31, 40, 10);
    px(c, '#f8edd4', 54, 32, 38, 8);
    text(c, g ? '玻璃工坊' : '造船屋', 73, 36.3, WOOD.deep, `900 6.6px ${FONT_TC}`);
  });
}
function drawGlassSmoke(c: C, d: DrawCtx): void {
  const x = CC.glass.x0 * T - 2 + 83;
  const y = CC.glass.line * T - LOW_H;
  for (let i = 0; i < 5; i += 1) {
    const t = (d.seconds * 0.22 + i / 5) % 1;
    ell(c, x + t * 12 + Math.sin(d.seconds + i) * 2, y - t * 30, 2 + t * 5, 1.8 + t * 3.6, `rgba(250,244,238,${(0.55 * (1 - t)).toFixed(2)})`);
  }
}
// 潮位柱：玻璃管裡的水跟運河一起漲退
function drawGauge(c: C, d: DrawCtx): void {
  const x = Math.round(CC.gauge.x * T);
  const by = Math.round(CC.gauge.y * T);
  px(c, 'rgba(50,36,36,0.3)', x - 11, by - 1, 24, 4);
  px(c, STONE.mid, x - 11, by - 5, 22, 6);
  px(c, STONE.hi, x - 11, by - 6, 22, 2);
  px(c, STONE.base, x - 8, by - 50, 16, 45);
  px(c, STONE.hi, x - 8, by - 50, 3, 45);
  px(c, STONE.mid, x + 6, by - 50, 2, 45);
  px(c, GOLD.dark, x - 4, by - 47, 8, 40);
  px(c, d.night ? '#dff6ee' : '#e4f3ee', x - 3, by - 46, 6, 38);
  const lv = Math.round(5 + tide(Date.now()) * 28 + Math.sin(d.seconds * 1.5) * 0.6);
  px(c, d.night ? '#5fe0e0' : '#48b4c0', x - 3, by - 8 - lv, 6, lv);
  px(c, '#ffffff', x - 3, by - 8 - lv, 1, lv);
  ell(c, x, by - 9 - lv, 2.6, 1.8, '#ee6f50');
  for (let i = 0; i < 5; i += 1) px(c, '#a5703c', x + 4, by - 13 - i * 7, i % 2 ? 2 : 4, 1);
  px(c, STONE.hi, x - 11, by - 54, 22, 4);
  poly(c, TEAL.base, [[x - 10, by - 54], [x, by - 65], [x + 10, by - 54]]);
  poly(c, TEAL.dark, [[x + 1, by - 54], [x, by - 65], [x + 10, by - 54]]);
  ell(c, x, by - 66, 2.2, 2.2, GOLD.base);
}
// 樹（圓圓的樹冠、石頭花台）
function treeSprite(k: number): HTMLCanvasElement {
  return cached(`cc-tree-${k}`, 56, 72, (c) => {
    const m = 28;
    px(c, STONE.mid, m - 13, 64, 26, 8);
    px(c, STONE.hi, m - 14, 62, 28, 3);
    px(c, WOOD.dark, m - 3, 36, 6, 27);
    px(c, WOOD.base, m - 3, 36, 2, 27);
    const pal = k % 2 ? ['#e58a9e', '#f3aebb', '#fbd4d8'] : [LEAF.dark, LEAF.base, LEAF.hi];
    const rand = seeded(k * 7 + 40);
    for (const [dx, dy, r] of [[-12, 30, 12], [12, 30, 12], [0, 18, 15], [-9, 20, 11], [10, 20, 11], [0, 32, 11]] as const) ell(c, m + dx, dy, r, r * 0.92, pal[0]!);
    for (const [dx, dy, r] of [[-12, 27, 9], [11, 27, 9], [-1, 14, 11], [2, 27, 9]] as const) ell(c, m + dx, dy, r, r * 0.86, pal[1]!);
    for (let i = 0; i < 46; i += 1) {
      const a = rand() * 6.28;
      const r = Math.sqrt(rand());
      px(c, i % 3 ? pal[2]! : pal[0]!, m + Math.cos(a) * r * 20 - 2, 21 + Math.sin(a) * r * 14, 2 + rand() * 2, 1.5);
    }
    for (let x = m - 11; x < m + 11; x += 2) px(c, x % 3 ? LEAF.base : '#ffd35c', x, 60 + (x % 2), 2, 2);
  });
}
const TREES: [number, number, number][] = [[9.2, 31.9, 0], [17.4, 31.9, 1], [32, 31.9, 0], [38.6, 31.9, 1]];

// 廣場兩側的小東西：檸檬樹盆、菜單黑板、畫架、書車、地球儀桌、望遠鏡、行李
type Thing = 'lemon' | 'menu' | 'easel' | 'books' | 'globe' | 'scope' | 'crates' | 'luggage';
const THINGS: { k: Thing; x: number; y: number; w: number }[] = [
  { k: 'lemon', x: 3.9, y: 13.9, w: 0.5 },
  { k: 'menu', x: 6.6, y: 13.95, w: 0.4 },
  { k: 'lemon', x: 9.1, y: 13.9, w: 0.5 },
  { k: 'crates', x: 11.6, y: 14, w: 0.8 },
  { k: 'lemon', x: 16.3, y: 13.9, w: 0.5 },
  { k: 'easel', x: 2.6, y: 17.2, w: 0.5 },
  { k: 'books', x: 24.2, y: 13.5, w: 0.9 },
  { k: 'lemon', x: 26.7, y: 13.4, w: 0.5 },
  { k: 'lemon', x: 31.3, y: 13.4, w: 0.5 },
  { k: 'globe', x: 33.9, y: 13.55, w: 0.8 },
  { k: 'lemon', x: 48.9, y: 13.9, w: 0.5 },
  { k: 'crates', x: 51.4, y: 14, w: 0.8 },
  { k: 'lemon', x: 53.4, y: 13.9, w: 0.5 },
  { k: 'scope', x: 52.6, y: 18.7, w: 0.4 },
  { k: 'easel', x: 44, y: 17.6, w: 0.5 },
  { k: 'luggage', x: 46.4, y: 35.2, w: 0.5 },
];
function drawThing(c: C, o: (typeof THINGS)[number]): void {
  const x = Math.round(o.x * T);
  const y = Math.round(o.y * T);
  px(c, 'rgba(40,30,34,0.22)', x - Math.round(o.w * 15), y - 1, Math.round(o.w * 32), 3);
  if (o.k === 'lemon') {
    poly(c, '#c9785a', [[x - 6, y - 9], [x + 6, y - 9], [x + 4.5, y], [x - 4.5, y]]);
    px(c, '#e59a78', x - 7, y - 10, 14, 2);
    px(c, WOOD.dark, x - 1, y - 18, 2, 8);
    ell(c, x, y - 23, 8, 7.5, LEAF.dark);
    ell(c, x - 1, y - 24.5, 6.4, 5.6, LEAF.base);
    ell(c, x - 2.5, y - 26.5, 3, 2.2, LEAF.hi);
    for (const [dx, dy] of [[-4, -20], [3, -26], [4, -20], [-1, -23]] as const) ell(c, x + dx, y + dy, 1.5, 1.8, '#ffd94a');
  } else if (o.k === 'menu') {
    poly(c, WOOD.dark, [[x - 6, y], [x - 5, y - 18], [x + 5, y - 18], [x + 6, y]]);
    px(c, '#2f4a4c', x - 4, y - 16, 8, 12);
    for (let i = 0; i < 4; i += 1) px(c, i ? '#e8eee6' : '#f6d06a', x - 3, y - 14 + i * 2.6, 4 + ((i * 3) % 3), 1);
  } else if (o.k === 'easel') {
    line(c, WOOD.dark, x - 1, y - 24, x - 7, y, 1.5);
    line(c, WOOD.dark, x + 1, y - 24, x + 7, y, 1.5);
    px(c, WOOD.base, x - 8, y - 9, 16, 2);
    px(c, '#fffaf0', x - 8, y - 23, 16, 14);
    px(c, '#f9d9b8', x - 7, y - 22, 14, 5);
    px(c, '#4fa0a8', x - 7, y - 17, 14, 7);
    px(c, '#e08560', x - 5, y - 19, 4, 3);
    px(c, '#efcf86', x, y - 21, 3, 5);
    px(c, 'rgba(255,255,255,0.7)', x - 4, y - 14, 6, 1);
  } else if (o.k === 'books') {
    px(c, WOOD.dark, x - 14, y - 15, 28, 13);
    px(c, WOOD.hi, x - 15, y - 16, 30, 2);
    for (const yy of [y - 13, y - 7]) for (let i = 0; i < 12; i += 1) px(c, ['#d2694f', '#5fa39a', '#e9bd55', '#7a8fb0', '#f2e6cc'][(i * 3 + yy) % 5]!, x - 12 + i * 2, yy + (i % 3 === 0 ? 1 : 0), 1.7, 4);
    for (let i = 0; i < 4; i += 1) px(c, ['#7a8fb0', '#e9bd55', '#d2694f', '#5fa39a'][i]!, x - 9 + i * 0.6, y - 18 - i * 1.6, 10, 1.6);
    for (const dx of [-9, 9]) {
      ell(c, x + dx, y - 1, 3, 3, WOOD.deep);
      ell(c, x + dx, y - 1, 1.2, 1.2, GOLD.base);
    }
  } else if (o.k === 'globe') {
    px(c, WOOD.hi, x - 13, y - 11, 26, 2);
    px(c, WOOD.dark, x - 13, y - 9, 26, 2);
    for (const dx of [-11, 9]) px(c, WOOD.dark, x + dx, y - 8, 2, 8);
    poly(c, '#f6ead0', [[x - 11, y - 12], [x + 2, y - 12], [x + 3, y - 10], [x - 12, y - 10]]);
    line(c, '#d2694f', x - 9, y - 11, x, y - 11.4, 0.8);
    px(c, GOLD.dark, x + 5, y - 13, 6, 2);
    ell(c, x + 8, y - 18, 5.4, 5.4, '#4fa0b4');
    ell(c, x + 6.5, y - 19, 2.2, 1.8, '#9cc67a');
    ell(c, x + 10, y - 16.5, 1.6, 2, '#9cc67a');
    c.strokeStyle = GOLD.base;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x + 8, y - 18, 6.6, -1.3, 1.9);
    c.stroke();
  } else if (o.k === 'scope') {
    line(c, WOOD.dark, x, y - 14, x - 5, y, 1.5);
    line(c, WOOD.dark, x, y - 14, x + 5, y, 1.5);
    line(c, WOOD.dark, x, y - 14, x, y - 1, 1.5);
    line(c, GOLD.dark, x - 7, y - 12, x + 7, y - 20, 4);
    line(c, GOLD.hi, x - 7, y - 13, x + 7, y - 21, 1);
    line(c, '#8a5a3c', x - 2, y - 15, x + 3, y - 18, 4);
  } else if (o.k === 'crates') {
    for (const [dx, dy, col] of [[-12, 0, '#f08c4a'], [1, 0, '#b8d060'], [-6, -9, '#f2607a']] as const) {
      px(c, WOOD.base, x + dx, y - 9 + dy, 12, 9);
      px(c, WOOD.hi, x + dx, y - 9 + dy, 12, 1);
      px(c, WOOD.dark, x + dx, y - 5 + dy, 12, 1);
      px(c, WOOD.dark, x + dx + 11, y - 9 + dy, 1, 9);
      if (dy || dx > 0) for (let i = 0; i < 4; i += 1) ell(c, x + dx + 2 + i * 2.7, y - 10 + dy, 1.7, 1.7, col);
    }
  } else {
    px(c, '#b2574a', x - 8, y - 11, 12, 11);
    px(c, '#d2806c', x - 8, y - 11, 12, 1);
    px(c, GOLD.base, x - 5, y - 11, 1, 11);
    px(c, GOLD.base, x, y - 11, 1, 11);
    px(c, WOOD.dark, x - 4, y - 13, 4, 2);
    px(c, '#4f8f98', x + 3, y - 7, 8, 7);
    px(c, '#79b5ba', x + 3, y - 7, 8, 1);
  }
}

// 路燈：貝殼座、玻璃燈
const LAMPS: [number, number][] = [
  [2.2, 18.9], [10.5, 18.9], [16.2, 18.9], [22, 18.9], [26.6, 19], [31.4, 19], [36.2, 18.9], [42, 18.9], [46.6, 18.9], [50.4, 18.9], [54.8, 18.9],
  [1.6, 27.6], [7, 27.6], [26.4, 27.6], [31.6, 27.6], [38, 27.6], [45.4, 27.6], [51.6, 27.6],
  [3, 32.6], [20, 32.6], [35.2, 32.6], [47.9, 32.6],
];
function drawLamp(c: C, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(40,30,34,0.28)', cx - 4, by - 1, 10, 3);
  px(c, '#2f5058', cx - 3, by - 3, 6, 3);
  px(c, '#3b666c', cx - 1, by - 27, 2, 25);
  px(c, '#6b9a9a', cx - 1, by - 27, 1, 25);
  px(c, '#2f5058', cx - 4, by - 28, 8, 1.5);
  px(c, night ? '#fff3bd' : '#f4e3b8', cx - 3, by - 36, 6, 8);
  px(c, night ? '#ffffff' : '#fff8e2', cx - 2, by - 35, 2, 5);
  poly(c, '#2f5058', [[cx - 5, by - 36], [cx, by - 41], [cx + 5, by - 36]]);
  ell(c, cx, by - 41.5, 1.3, 1.3, GOLD.base);
}
// 條紋繫船柱
const POLES: [number, number, string][] = [
  [1.2, 21.7, '#d2694f'], [6.6, 21.7, '#4f8fa0'], [14.6, 21.7, '#d2694f'], [24, 21.7, '#4f8fa0'], [34.4, 21.7, '#d2694f'], [43.8, 21.7, '#4f8fa0'], [53.4, 21.7, '#d2694f'],
  [4.2, 38.4, '#4f8fa0'], [19.5, 38.4, '#d2694f'], [35.3, 38.4, '#4f8fa0'], [49.9, 38.2, '#d2694f'], [18.2, 12.4, '#4f8fa0'],
];
function drawPole(c: C, x: number, y: number, col: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx + 1.5, by, 4.5, 1.4, 'rgba(210,244,238,0.6)');
  for (let i = 0; i < 24; i += 1) px(c, Math.floor(i / 4) % 2 ? '#fbf0da' : col, cx, by - 24 + i, 3, 1);
  px(c, 'rgba(0,0,0,0.18)', cx + 2, by - 24, 1, 24);
  ell(c, cx + 1.5, by - 25, 2.6, 2.4, GOLD.base);
}
// 停在小水道、內港的空船
const MOORED: [number, number, 1 | -1, string, string][] = [
  [19, 13.8, 1, '#4f7f6a', '#f6e6c8'], [38.9, 14, -1, '#a8584c', GOLD.base], [9.6, 41.6, 1, '#48558a', '#f6e6c8'], [28.4, 42.4, -1, '#2f6476', GOLD.base],
];
function drawMoored(c: C, k: number, d: DrawCtx): void {
  const [x, y, dir, col, trim] = MOORED[k]!;
  const by = Math.round(y * T + Math.sin(d.seconds * 1.2 + k * 2) * 0.9);
  px(c, WOOD.hi, x * T - 12, by - 8, 24, 3);
  px(c, k % 2 ? '#e9785c' : '#f6d06a', x * T - 6, by - 10, 9, 4);
  hull(c, x * T, by, 34, 6, dir, col, trim);
}
// 曬衣繩：橫過西邊小水道
function drawLaundry(c: C, d: DrawCtx): void {
  const a = 16.6 * T;
  const b = 21.6 * T;
  const y = 8.4 * T;
  const at = (u: number) => y + Math.sin(u * Math.PI) * 6;
  c.strokeStyle = '#8b7a6c';
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(a, y);
  c.quadraticCurveTo((a + b) / 2, y + 12, b, y);
  c.stroke();
  for (let i = 0; i < 6; i += 1) {
    const u = (i + 0.8) / 6.6;
    const x = a + (b - a) * u;
    const sw = Math.sin(d.seconds * 1.7 + i * 0.8) * 1.4;
    const h = 9 + (i % 3) * 3;
    poly(c, ['#ffffff', '#ee8f78', '#8fcabf', '#f6d98a', '#a8bfe0', '#ffffff'][i]!, [[x - 4, at(u)], [x + 4, at(u)], [x + 4 + sw, at(u) + h], [x - 4 + sw, at(u) + h]]);
    px(c, 'rgba(60,60,80,0.12)', x + 1, at(u), 3, h - 1);
  }
}
// 花市門口的花桶、咖啡店門口的黑板、書箱
function drawBuckets(c: C, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(40,30,34,0.22)', cx - 24, by - 1, 50, 3);
  for (let i = 0; i < 6; i += 1) {
    const bx = cx - 22 + i * 8;
    px(c, i % 2 ? '#8fa7b0' : '#c9785a', bx, by - 7, 7, 7);
    px(c, 'rgba(255,255,255,0.35)', bx, by - 7, 1, 7);
    for (let j = 0; j < 5; j += 1) {
      ell(c, bx + 0.8 + j * 1.4, by - 10 - (j % 2) * 3, 1.8, 1.8, j % 2 ? LEAF.base : LEAF.dark);
      ell(c, bx + 1 + j * 1.3, by - 12 - ((j + i) % 3) * 1.8, 1.5, 1.5, ['#f2607a', '#ffd35c', '#c79af0', '#ffffff', '#ff9a5c', '#f79ac0'][i]!);
    }
  }
}
// 睡在南岸的貓、廣場的鴿子
function drawCat(c: C, d: DrawCtx): void {
  const x = 22.6 * T;
  const y = 28 * T;
  const b = Math.sin(d.seconds * 1.3) * 0.5;
  ell(c, x, y, 7, 1.6, 'rgba(40,30,34,0.25)');
  ell(c, x, y - 3, 6, 3.4 + b * 0.4, '#e8a25a');
  ell(c, x - 5, y - 4, 2.8, 2.5, '#e8a25a');
  poly(c, '#e8a25a', [[x - 7.4, y - 5], [x - 7, y - 8], [x - 5, y - 6]]);
  poly(c, '#e8a25a', [[x - 4.6, y - 6], [x - 3.4, y - 8], [x - 2.8, y - 5]]);
  px(c, '#c47c3a', x - 1, y - 6, 1, 3);
  px(c, '#c47c3a', x + 2, y - 6, 1, 3);
  px(c, '#6b4028', x - 6, y - 4, 1, 0.8);
  c.strokeStyle = '#d99048';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x + 4, y - 2, 3.5, -0.4, 1.8 + b * 0.5);
  c.stroke();
}
function drawPigeons(c: C, d: DrawCtx): void {
  for (let i = 0; i < 6; i += 1) {
    const s = d.seconds * 0.25 + i * 7;
    const x = (24.6 + ((i * 1.9) % 8.6)) * T + Math.sin(s) * 9;
    const y = (14.3 + (i % 3) * 0.32) * T;
    const f = Math.cos(s) > 0 ? 1 : -1;
    const peck = Math.sin(d.seconds * 5 + i) > 0.6 ? 1.5 : 0;
    ell(c, x, y, 3, 0.8, 'rgba(40,30,34,0.2)');
    ell(c, x, y - 2.4, 3, 1.9, i % 3 ? '#8f9bb0' : '#f2f0ea');
    ell(c, x + f * 2.6, y - 4 + peck, 1.3, 1.3, i % 3 ? '#66758e' : '#ffffff');
    px(c, '#e8a03c', x + f * 4 - 0.5, y - 4 + peck, 1, 1);
    px(c, '#d0605a', x, y - 1, 1, 1);
  }
}
// 內港東南角的小島：矮燈塔、樹、石頭
function isletSprite(night: boolean): HTMLCanvasElement {
  return cached(`cc-islet-${night ? 1 : 0}`, 104, 96, (c) => {
    ell(c, 52, 80, 48, 13, 'rgba(18,62,80,0.4)');
    ell(c, 52, 76, 46, 13, '#a08e78');
    ell(c, 52, 72, 46, 13, '#cbb99a');
    ell(c, 52, 70, 43, 11, LEAF.base);
    ell(c, 44, 68, 30, 7, LEAF.hi);
    for (let i = 0; i < 16; i += 1) ell(c, 10 + i * 5.6, 78 + Math.sin(i * 0.4) * 5, 3.4, 2.4, i % 2 ? '#b8a68a' : '#dccdb0');
    // 燈塔
    poly(c, '#fbf3e2', [[34, 72], [38, 28], [54, 28], [58, 72]]);
    poly(c, 'rgba(130,90,90,0.18)', [[49, 72], [49, 28], [54, 28], [58, 72]]);
    poly(c, '#e08560', [[35.4, 58], [36.4, 47], [55.6, 47], [56.6, 58]]);
    poly(c, 'rgba(110,50,40,0.25)', [[49, 58], [49, 47], [55.6, 47], [56.6, 58]]);
    arch(c, TEAL.dark, 42.5, 62, 7, 11);
    px(c, STONE.mid, 34, 26, 24, 3);
    px(c, night ? '#fff6c4' : '#cfe8e6', 39, 15, 14, 11);
    px(c, TEAL.dark, 45.5, 15, 1, 11);
    poly(c, TEAL.base, [[36, 15], [46, 4], [56, 15]]);
    ell(c, 46, 4, 2, 2, GOLD.base);
    // 小樹、花
    for (const [x, r] of [[72, 9], [82, 7], [18, 6]] as const) {
      px(c, WOOD.dark, x - 1, 60, 3, 11);
      ell(c, x, 56, r, r * 0.95, LEAF.dark);
      ell(c, x - 1.5, 54, r * 0.7, r * 0.62, LEAF.base);
    }
    for (let i = 0; i < 12; i += 1) ell(c, 60 + ((i * 17) % 32), 71 + (i % 3) * 2, 1.2, 1.2, ['#ffffff', '#ffd35c', '#f79ac0'][i % 3]!);
  });
}
const beacon = { x: CC.islet.x * T - 6, y: CC.islet.y * T - 60, r: 60, color: 'rgba(255, 236, 170, 0.8)' };
function drawIslet(c: C, d: DrawCtx): void {
  blit(c, isletSprite(d.night), CC.islet.x * T - 52, CC.islet.y * T + 16);
  beacon.r = 34 + (Math.sin(d.seconds * 1.2) + 1) * 24;
}
// 天鵝一家
function drawSwans(c: C, d: DrawCtx): void {
  for (const [k, z] of [1, 1, 0.55, 0.55].entries()) {
    const u = (d.seconds * 0.012 + k * 0.022) % 2;
    const p = u < 1 ? u : 2 - u;
    const f = u < 1 ? 1 : -1;
    const x = (17 + p * 20) * T;
    const y = 41 * T + Math.sin(d.seconds * 0.5 + k) * 4 + (k % 2) * 5;
    ell(c, x, y + 1, 8 * z, 1.8 * z, 'rgba(16,58,76,0.35)');
    ell(c, x, y - 2 * z, 7 * z, 4 * z, z < 1 ? '#c9c4bc' : '#ffffff');
    ell(c, x - f * 2 * z, y - 4 * z, 5 * z, 2.6 * z, z < 1 ? '#d8d4cc' : '#f0f2f4');
    c.strokeStyle = z < 1 ? '#c9c4bc' : '#ffffff';
    c.lineWidth = 2.4 * z;
    c.beginPath();
    c.moveTo(x + f * 5 * z, y - 3 * z);
    c.quadraticCurveTo(x + f * 10 * z, y - 8 * z, x + f * 6 * z, y - 12 * z);
    c.stroke();
    ell(c, x + f * 7 * z, y - 12.5 * z, 2 * z, 1.7 * z, z < 1 ? '#c9c4bc' : '#ffffff');
    px(c, '#ee8a3c', x + f * 9 * z - 1, y - 12.5 * z, 2.5 * z, 1.2 * z);
  }
}

// ═══════════════════ 座位 ═══════════════════
function drawParasol(c: C, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, '#e8dcc4', cx - 1, by - 46, 2, 38);
  const col = k ? '#4f9fa0' : '#d2694f';
  for (let i = 0; i < 8; i += 1) {
    const a = cx - 25 + i * 6.25;
    poly(c, i % 2 ? '#fdf4e2' : col, [[cx, by - 58], [a, by - 41], [a + 6.4, by - 41]]);
    ell(c, a + 3.1, by - 41, 3.1, 2, i % 2 ? '#fdf4e2' : col);
  }
  poly(c, 'rgba(60,30,40,0.12)', [[cx, by - 58], [cx + 4, by - 40], [cx + 25, by - 40]]);
  ell(c, cx, by - 58, 2, 2, GOLD.base);
}
function roundTable(c: C, x: number, y: number, top: string, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx, by + 3, 9, 2.4, 'rgba(40,30,34,0.25)');
  px(c, '#6b7f80', cx - 1, by - 7, 2, 10);
  px(c, '#6b7f80', cx - 4, by + 2, 8, 1);
  ell(c, cx, by - 7, 9, 3.6, '#a58a68');
  ell(c, cx, by - 8.4, 9, 3.6, top);
  ell(c, cx - 4, by - 9.4, 2, 1.2, '#ffffff');
  px(c, '#8a5a3c', cx - 5, by - 10.4, 2, 1);
  px(c, '#5b9fa0', cx + 2, by - 10, 5, 2);
  px(c, '#fbf3e0', cx + 2, by - 10.6, 5, 1);
  px(c, night ? '#fff2b0' : '#f2607a', cx - 0.5, by - 13, 2, 3);
}
function chair(c: C, x: number, y: number, facing: string, col: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx, by + 3.5, 6, 1.6, 'rgba(40,30,34,0.22)');
  px(c, '#4e6668', cx - 5, by - 1, 1, 5);
  px(c, '#4e6668', cx + 4, by - 1, 1, 5);
  ell(c, cx, by - 1.5, 5.6, 2.4, col);
  ell(c, cx, by - 2.2, 4.4, 1.5, 'rgba(255,255,255,0.35)');
  const bx = facing === 'right' ? cx - 7 : cx + 5;
  px(c, '#4e6668', bx, by - 14, 2, 14);
  px(c, col, bx, by - 13, 2, 8);
}
function squareBench(c: C, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(SQUARE_Y * T);
  px(c, 'rgba(40,30,34,0.25)', cx - 23, by + 3, 48, 3);
  // 靠背：石頭、中間嵌貝殼
  px(c, STONE.mid, cx - 23, by - 17, 46, 15);
  px(c, STONE.hi, cx - 24, by - 19, 48, 4);
  px(c, STONE.light, cx - 22, by - 15, 44, 11);
  px(c, '#8fc3b6', cx - 21, by - 13, 42, 3);
  ell(c, cx, by - 20, 5, 4, '#f4cfb8');
  for (const dx of [-3, 0, 3]) line(c, '#d9a58c', cx + dx, by - 23, cx, by - 17, 0.8);
  // 座面、墊子
  px(c, STONE.hi, cx - 24, by - 4, 48, 4);
  px(c, STONE.mid, cx - 24, by, 48, 4);
  for (const dx of [-19, 1]) {
    px(c, '#d2694f', cx + dx, by - 5, 18, 3);
    px(c, '#ee9a7c', cx + dx, by - 5, 18, 1);
  }
}
function deckSofa(c: C): void {
  const cx = Math.round(DECK_SOFA.x * T);
  const by = Math.round(DECK_SOFA.y * T);
  px(c, 'rgba(40,30,34,0.25)', cx - 23, by + 3, 48, 3);
  px(c, WOOD.dark, cx - 23, by - 15, 46, 17);
  px(c, '#4f8f98', cx - 21, by - 16, 20, 13);
  px(c, '#4f8f98', cx + 1, by - 16, 20, 13);
  px(c, '#79b5ba', cx - 21, by - 16, 20, 2);
  px(c, '#79b5ba', cx + 1, by - 16, 20, 2);
  px(c, '#5fa3aa', cx - 21, by - 5, 42, 6);
  px(c, '#8fcacc', cx - 21, by - 5, 42, 1);
  px(c, '#3c747c', cx, by - 5, 1, 6);
  for (const dx of [-25, 21]) {
    px(c, WOOD.base, cx + dx, by - 10, 4, 13);
    px(c, WOOD.hi, cx + dx, by - 10, 4, 2);
  }
  px(c, '#f6d06a', cx - 20, by - 11, 6, 6);
  px(c, '#e9785c', cx + 14, by - 11, 6, 6);
}
function drawSeat(c: C, i: number, d: DrawCtx): void {
  const s = CANALCITY_SEATS[i];
  if (!s) return;
  if (i < 4) chair(c, s.x, s.y, s.facing, i < 2 ? '#d2694f' : '#4f9fa0');
  else if (i < 8) {
    if (i % 2 === 0) squareBench(c, SQUARE_BENCHES[(i - 4) / 2]!);
  } else if (i < 10) chair(c, s.x, s.y, s.facing, '#e0a24c');
  else if (i === 10) deckSofa(c);
  void d;
}

// ═══════════════════ 組起來 ═══════════════════
const sideBridgeY = CC.sideBridgeY;
const props: CityProp[] = [
  { y: -9, draw: drawFar },
  { y: -8, draw: drawWater },
  { y: -7, draw: drawLaundry },
  { y: -6.6, draw: drawGate },
  ...HOUSES.map((h, k): CityProp => ({ y: CC.houseLine, draw: (c, d) => blit(c, houseSprite(k, d.night), h.x * T - 4, CC.houseLine * T) })),
  { y: CC.hallLine - 0.1, draw: (c, d) => { blit(c, hallSprite(0, d.night), 21 * T, CC.hallLine * T); blit(c, hallSprite(1, d.night), 31 * T, CC.hallLine * T); } },
  { y: CC.tower.y, draw: drawTower },
  // 水上的東西先畫，橋再蓋上去，人才走得到橋上
  { y: -6, draw: (c, d) => { drawMoored(c, 0, d); drawMoored(c, 1, d); } },
  ...CC.sideBridges.map((b): CityProp => ({ y: -5, draw: (c) => blit(c, sideBridgeSprite(), b.x0 * T - 8, sideBridgeY.y0 * T - 8 + 62) })),
  ...POLES.map(([x, y, col]): CityProp => ({ y: y > 30 ? y : -4.6, draw: (c) => drawPole(c, x, y, col) })),
  { y: -4.5, draw: drawBoats },
  ...CC.bridges.map((_, k): CityProp => ({ y: -4, draw: (c) => drawBridge(c, k) })),
  { y: -3.9, draw: (c, d) => { drawHouseboat(c, 0, d); drawHouseboat(c, 1, d); drawPier(c); } },
  // 廣場、岸邊
  { y: 14.9, draw: drawPigeons },
  { y: CC.fountain.y + 0.3, draw: drawFountain },
  ...CAFE_TABLES.flatMap((x, k): CityProp[] => [
    { y: CAFE_Y - 0.02, draw: (c) => drawParasol(c, x, CAFE_Y, k) },
    { y: CAFE_Y + 0.02, draw: (c, d) => roundTable(c, x, CAFE_Y, '#fbf3e0', d.night) },
  ]),
  { y: 13.75, draw: (c) => drawBuckets(c, 44.6, 13.75) },
  ...THINGS.map((o): CityProp => ({ y: o.y, draw: (c) => drawThing(c, o) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...(Object.keys(CC.market) as StallKey[]).map((k): CityProp => ({ y: CC.marketY, draw: (c, d) => drawStall(c, k, d) })),
  // 南岸
  { y: CC.glass.line, draw: (c, d) => { blit(c, workshopSprite('glass', d.night), CC.glass.x0 * T - 2, CC.glass.line * T); drawGlassSmoke(c, d); } },
  { y: CC.yard.line, draw: (c, d) => blit(c, workshopSprite('yard', d.night), CC.yard.x0 * T - 4, CC.yard.line * T) },
  { y: CC.gauge.y, draw: drawGauge },
  { y: 28, draw: drawCat },
  ...TREES.map(([x, y, k]): CityProp => ({ y, draw: (c) => blit(c, treeSprite(k), x * T - 28, y * T + 2) })),
  // 船屋甲板、碼頭
  { y: DECK_TABLE.y + 0.02, draw: (c, d) => roundTable(c, DECK_TABLE.x, DECK_TABLE.y, '#d9a870', d.night) },
  { y: CC.deck.y0 + 0.3, draw: drawDeckLights },
  { y: CC.deck.y1 - 0.1, draw: (c, d) => { drawDeckRail(c, 0, d); drawDeckRail(c, 1, d); } },
  { y: QS / T + 0.35, draw: drawPierArch },
  { y: CC.bus.water, draw: drawBus },
  { y: CC.islet.y, draw: drawIslet },
  { y: 41.5, draw: drawSwans },
  { y: 41.6, draw: (c, d) => drawMoored(c, 2, d) },
  { y: 42.4, draw: (c, d) => drawMoored(c, 3, d) },
  { y: CC.H + 1, draw: drawDoves },
  { y: CC.H + 2, draw: drawOutside },
];

// 地圖外圍：螢幕比地圖大時接著畫天空、潟湖和水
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
  px(c, '#7fc0dc', left - 1, top - 1, right - left + 2, 1 - top);
  px(c, '#46a0a8', left - 1, HZ, right - left + 2, bottom - HZ + 1);
  const side = (key: string, dx: number) => cached(key, OUT_M, H, (o) => {
    o.translate(dx, 0);
    paintBackdrop(o);
    paintWater(o, -OUT_M, BN, W + OUT_M * 2, H - BN, 515);
  });
  if (left < 0) c.drawImage(side('cc-out-w', OUT_M), -OUT_M, 0, OUT_M, H);
  if (right > W) c.drawImage(side('cc-out-e', -W), W, 0, OUT_M, H);
  if (d.night) {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = NIGHT_TINT;
    c.fillRect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  }
  c.restore();
}

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  r(21, 9, 37, CC.hallLine + 0.15),
  r(CC.fountain.x - 1.75, CC.fountain.y - 0.8, CC.fountain.x + 1.75, CC.fountain.y + 0.45),
  ...CAFE_TABLES.map((x) => r(x - 0.4, CAFE_Y - 0.3, x + 0.4, CAFE_Y + 0.15)),
  ...SQUARE_BENCHES.map((x) => r(x - 1.5, SQUARE_Y - 0.5, x + 1.5, SQUARE_Y + 0.1)),
  r(DECK_TABLE.x - 0.4, DECK_TABLE.y - 0.3, DECK_TABLE.x + 0.4, DECK_TABLE.y + 0.15),
  r(DECK_SOFA.x - 1.5, DECK_SOFA.y - 0.5, DECK_SOFA.x + 1.5, DECK_SOFA.y + 0.1),
  r(43, 13, 46.4, 13.85),
  ...THINGS.map((o) => r(o.x - o.w, o.y - 0.4, o.x + o.w, o.y + 0.05)),
  ...LAMPS.map(([x, y]) => r(x - 0.2, y - 0.2, x + 0.25, y + 0.05)),
  r(CC.glass.x0 - 0.2, 29.2, CC.glass.x1 + 0.1, CC.glass.line + 0.05),
  r(CC.yard.x0 - 0.2, 29.2, CC.yard.x1 + 0.4, CC.yard.line + 0.05),
  r(CC.gauge.x - 0.8, CC.gauge.y - 0.4, CC.gauge.x + 0.8, CC.gauge.y + 0.1),
  ...TREES.map(([x, y]) => r(x - 0.9, y - 0.5, x + 0.9, y + 0.15)),
  ...CC.boats.map((b) => r(b.cabin.x0 - 0.1, CC.deck.y0 - 0.2, b.cabin.x1 + 0.1, CC.deck.y0 + 2.45)),
  ...[CC.pier.x0 + 0.35, CC.pier.x1 - 0.35].map((x) => r(x - 0.3, CC.quayS + 0.1, x + 0.3, CC.quayS + 0.45)),
];
const blocked = (x: number, y: number): boolean => !walkable(x, y);

const warm = 'rgba(255, 184, 96, 0.6)';
// 晚上的星星、月亮（天空被夜色壓暗，用燈光層點上去）和月光在潟湖上的倒影
const MOON = { x: 19 * T, y: 24 };
const STAR_LIGHTS: CityDef['lights'] = (() => {
  const rand = seeded(6174);
  return Array.from({ length: 48 }, (_, i) => ({ x: rand() * W, y: Math.pow(rand(), 1.4) * 58, r: i % 5 ? 2.4 : 4.5, color: i % 5 ? 'rgba(225, 235, 255, 0.8)' : 'rgba(255, 246, 220, 0.95)' })).filter((s) => Math.hypot(s.x - MOON.x, s.y - MOON.y) > 24 && Math.abs(s.x - CC.tower.x * T) > 32);
})();
// 路燈在水裡的倒影：一串往下拉長、越來越淡的光
const reflect = (x: number, y0: number, a = 0.5): CityDef['lights'] => [0, 1, 2, 3].map((k) => ({ x: x * T + (k % 2 ? 1.5 : -1), y: y0 + k * 9, r: 11 - k, color: `rgba(255, 178, 84, ${(a * (1 - k * 0.2)).toFixed(2)})` }));
const lights: CityDef['lights'] = [
  ...STAR_LIGHTS,
  { x: MOON.x, y: MOON.y, r: 54, color: 'rgba(214, 224, 255, 0.4)' },
  { x: MOON.x, y: MOON.y, r: 13, color: 'rgba(255, 250, 230, 1)' },
  ...[90, 98, 107, 117].map((y, k) => ({ x: MOON.x + (k % 2 ? 5 : -4), y, r: 13 - k, color: 'rgba(220, 230, 255, 0.4)' })),
  ...LAMPS.map(([x, y]) => ({ x: x * T, y: y * T - 32, r: 42, color: warm })),
  ...LAMPS.map(([x, y]) => ({ x: x * T, y: y * T, r: 26, color: 'rgba(255, 184, 96, 0.25)' })),
  ...LAMPS.filter(([, y]) => y < 20).flatMap(([x]) => reflect(x, BN + 21)),
  ...LAMPS.filter(([, y]) => y > 32).flatMap(([x]) => reflect(x, QS + 21)),
  // 房子的窗
  ...HOUSES.flatMap((h, k) => [
    { x: (h.x + h.w / 2) * T, y: CC.houseLine * T - 14, r: 40, color: 'rgba(255, 205, 130, 0.42)' },
    { x: (h.x + h.w * (k % 2 ? 0.3 : 0.7)) * T, y: CC.houseLine * T - 44, r: 26, color: 'rgba(255, 205, 130, 0.35)' },
  ]),
  // 書庫、書院的拱廊
  ...[22.2, 24, 25.8, 32.2, 34, 35.8].map((x) => ({ x: x * T, y: CC.hallLine * T - 16, r: 26, color: 'rgba(255, 200, 120, 0.42)' })),
  // 鐘面、鐘室、大門
  { x: CC.tower.x * T, y: CC.tower.y * T - TOWER_H + 84, r: 46, color: 'rgba(255, 230, 160, 0.75)' },
  { x: CC.tower.x * T, y: CC.tower.y * T - TOWER_H + 48, r: 30, color: 'rgba(255, 190, 110, 0.6)' },
  { x: CC.fountain.x * T, y: CC.fountain.y * T - 10, r: 44, color: 'rgba(150, 235, 235, 0.4)' },
  // 水門
  ...[-32, 32].map((dx) => ({ x: CC.gate.x * T + dx, y: CC.gate.y * T - 54, r: 20, color: warm })),
  // 市場的船、來往的船
  ...Object.values(CC.market).flatMap((x) => [
    { x: x * T, y: CC.marketY * T - 20, r: 46, color: 'rgba(255, 205, 130, 0.6)' },
    { x: x * T + 30, y: CC.marketY * T - 33, r: 18, color: 'rgba(255, 225, 150, 0.75)' },
  ]),
  ...boatLamps,
  ...boatGlints,
  // 玻璃工坊的窯、造船屋、潮位柱
  { x: CC.glass.x0 * T + 26, y: CC.glass.line * T - 8, r: 46, color: 'rgba(255, 150, 60, 0.75)' },
  { x: CC.glass.x0 * T + 70, y: CC.glass.line * T - 20, r: 34, color: warm },
  { x: CC.yard.x0 * T + 72, y: CC.yard.line * T - 20, r: 32, color: warm },
  { x: CC.gauge.x * T, y: CC.gauge.y * T - 26, r: 30, color: 'rgba(110, 230, 235, 0.45)' },
  // 船屋：窗、燈串、水裡的倒影
  ...CC.boats.map((b) => ({ x: ((b.cabin.x0 + b.cabin.x1) / 2) * T, y: CC.deck.y0 * T + 20, r: 48, color: 'rgba(255, 205, 130, 0.5)' })),
  ...DECK_STRINGS.flatMap(({ x0, x1, y }) => [0.18, 0.5, 0.82].map((u) => ({ x: (x0 + (x1 - x0) * u) * T, y: y * T + 9, r: 30, color: 'rgba(255, 220, 150, 0.4)' }))),
  ...CC.boats.flatMap((b) => [0.2, 0.5, 0.8].flatMap((u) => reflect(b.x0 + (b.x1 - b.x0) * u, CC.deck.y1 * T + 30, 0.32))),
  // 水上巴士、碼頭、燈塔
  ...[-46, -14, 18, 50].map((dx) => ({ x: CC.bus.x * T + dx, y: CC.bus.water * T - 30, r: 28, color: 'rgba(255, 220, 150, 0.45)' })),
  ...[-2.4, 0, 2.4].flatMap((dx) => reflect(CC.bus.x + dx, CC.bus.water * T + 6, 0.35)),
  ...[CC.pier.x0 + 0.35, CC.pier.x1 - 0.35].map((x) => ({ x: x * T, y: QS - 46, r: 26, color: warm })),
  beacon,
];

export const CANALCITY: CityDef = {
  id: 'canalcity',
  W: CC.W,
  H: CC.H,
  title: { 'zh-TW': '祕境 · 運河水都', 'en-US': 'Secret · The Canal City' },
  stop: { 'zh-TW': '運河水都', 'en-US': 'The Canal City' },
  emoji: '🛶',
  station: {
    x: 43.7,
    y: 34.9,
    name: { 'zh-TW': '運河水都 · 水上巴士碼頭', 'en-US': 'The Canal City · Water Bus Pier' },
    arrive: { x: 43.7, y: 32 },
  },
  background: '#46a0a8',
  soundscape: 'beach',
  nightTint: NIGHT_TINT,
  paintGround: paintCanalcityGround,
  props,
  solid,
  blocked,
  seats: CANALCITY_SEATS,
  drawSeat,
  shops: CANALCITY_SHOPS,
  view3d: [
    {
      id: 'canalcity',
      emoji: '🛶',
      at: { x: 29, y: 29.6 },
      title: { 'zh-TW': '運河水都 · 立體實景', 'en-US': 'The Canal City in 3D' },
      text: { 'zh-TW': '從水上巴士碼頭走過大石橋，在鐘樓廣場坐下來，看整排燈光倒映在水面，小船慢慢划過。', 'en-US': 'Stroll from the water-bus pier over the great stone bridge, then sit in Clock Square as the lights ripple on the canal and little boats drift by.' },
    },
  ],
  infos: [
    {
      at: r(CC.tower.x - 1.7, CC.tower.y - 10.6, CC.tower.x + 1.7, CC.tower.y),
      title: { 'zh-TW': '守時鐘樓', 'en-US': 'The Timekeeper’s Tower' },
      text: {
        'zh-TW': '水都沒有馬路，船夫看不到路標，只能聽鐘聲辨方向，所以全城最高的不是宮殿，而是這座鐘樓。鐘面走的是真的時間：每到整點，大鐘會敲響、塔頂的白鴿繞著圓頂飛一圈；每過一刻鐘也會輕輕晃一下。城裡的人說，聽到鐘響，就該抬頭看看遠方，喝口水，再回去做手上的事。',
        'en-US': 'With no streets to follow, the boatmen steer by sound — so the tallest building in town is not a palace but this bell tower. Its clock keeps real time: on the hour the great bell rings and white doves circle the dome, and every quarter it sways softly. When you hear it, the locals say, look up, drink some water, then return to your work.',
      },
    },
    {
      at: r(CC.gate.x - 2.6, CC.gate.y - 6, CC.gate.x + 2.6, CC.gate.y),
      title: { 'zh-TW': '東水門', 'en-US': 'The East Water Gate' },
      text: {
        'zh-TW': '潟湖的水每天漲漲退退，水門就是水都的門。漲潮時，金色的大齒輪會把木閘門慢慢放低，不讓海水一下子湧進巷子；退潮時再拉高，讓一夜的積水流回海裡。守門人退休前只留下一句話：「門不是用來關住水的，是用來跟水商量的。」',
        'en-US': 'The lagoon rises and falls all day, and this gate is the city’s front door. As the tide comes in, the golden gear lowers the wooden sluice so the sea doesn’t rush the alleys; as it ebbs, the gate lifts and lets the water home. The old keeper left one saying behind: “A gate is not for shutting water out. It is for talking things over with it.”',
      },
    },
    {
      at: r(CC.gauge.x - 1, CC.gauge.y - 4.2, CC.gauge.x + 1, CC.gauge.y),
      title: { 'zh-TW': '潮位柱', 'en-US': 'The Tide Pillar' },
      text: {
        'zh-TW': '玻璃管裡的水接著運河，紅色浮標停在哪一格，運河的水就有多高。看看對岸石牆：露出來的青苔越多，表示潮水退得越低。地圖上大約八分鐘漲退一次，比真的潮汐快得多——剛好夠你專注一小段，再抬頭看水位變了多少。',
        'en-US': 'The glass tube is fed by the canal, so the red float shows how high the water stands. Look at the walls across the way: the more green moss you see, the lower the tide. Here a full tide takes about eight minutes, far quicker than a real one — just enough to focus for a while, then look up and see how much has changed.',
      },
    },
    {
      at: r(CC.glass.x0, CC.glass.line - 4.4, CC.glass.x1, CC.glass.line),
      title: { 'zh-TW': '玻璃工坊', 'en-US': 'The Glass Workshop' },
      text: {
        'zh-TW': '工坊的窯從來不熄火。師傅把潟湖的白沙燒成玻璃，做成全城路燈的燈罩，每一個顏色都差一點點，所以晚上倒映在運河裡的光，沒有兩道是一樣的。學徒要先學會等：玻璃太燙不能碰、太冷不能彎，只有剛剛好的那幾秒可以動手。',
        'en-US': 'The furnace here never goes out. The masters melt white lagoon sand into the lamp glass for the whole city, each shade a little different, so no two reflections on the canal are ever alike. Apprentices first learn to wait: too hot and you can’t touch it, too cold and it won’t bend — only a few seconds are just right.',
      },
    },
    {
      at: r(CC.yard.x0, CC.yard.line - 4.4, CC.yard.x1, CC.yard.line),
      title: { 'zh-TW': '造船屋', 'en-US': 'The Boatyard' },
      text: {
        'zh-TW': '城裡的小孩十歲時會來這裡，跟師傅一起釘自己的第一艘船。船頭捲起來的貝殼由自己刻，刻得歪也沒關係，那就是別人認出你的方式。偶爾有船做好了卻沒有人來領，師傅就不寫名字，讓它自己漂出去——聽說有人在很遠的港口見過它。',
        'en-US': 'At ten, every child in the city comes here to build a first boat. They carve the curled shell on its bow themselves; a crooked one is fine, since that is how friends will know it is you. Now and then a finished boat is never claimed. The master leaves it nameless and lets it drift — and people say it has been seen in a harbor far away.',
      },
    },
    {
      at: r(21, CC.hallLine - 5, 27, CC.hallLine),
      title: { 'zh-TW': '水都書庫', 'en-US': 'The Canal Library' },
      text: {
        'zh-TW': '一樓的拱廊是全城最大的書架。因為怕淹水，最珍貴的書都放在二樓，一樓只擺大家可以隨手拿走的。規矩只有一條：拿一本、留一本。對面的潮汐書院教人看星星、算潮水，下課後學生會抱著書到廣場的貝殼長椅上，一路讀到點燈。',
        'en-US': 'The arcade is the biggest bookshelf in town. For fear of floods the precious volumes live upstairs, while the ground floor holds books anyone may take. There is one rule: take one, leave one. The Tide Academy across the square teaches stars and tides, and after class its students read on the shell benches until the lamps are lit.',
      },
    },
  ],
  labels: [
    { x: 10.5, y: CAFE_Y + 1.3, text: { 'zh-TW': '☕ 運河邊咖啡座', 'en-US': '☕ Canal-side Café' }, color: '#fdba74' },
    { x: CC.fountain.x, y: SQUARE_Y + 0.7, text: { 'zh-TW': '🕰️ 鐘樓廣場長椅', 'en-US': '🕰️ Clock Square Benches' }, color: '#fde68a' },
    { x: 14.6, y: CC.deck.y1 + 0.9, text: { 'zh-TW': '⛵ 船屋甲板小桌', 'en-US': '⛵ Houseboat Table' }, color: '#bae6fd' },
    { x: DECK_SOFA.x + 0.6, y: CC.deck.y1 + 0.9, text: { 'zh-TW': '🛋️ 船屋甲板沙發', 'en-US': '🛋️ Houseboat Sofa' }, color: '#a7f3d0' },
  ],
  walkers: [
    { x0: 1.2, y0: 15.9, x1: 26.4, y1: 16.2, count: 2 },
    { x0: 32, y0: 16.3, x1: 54.6, y1: 16.3, count: 2 },
    { x0: 29, y0: 18.6, x1: 29, y1: 28, count: 1 },
    { x0: 48.4, y0: 17.6, x1: 48.4, y1: 28, count: 1 },
    { x0: 1.4, y0: 28.4, x1: 48.6, y1: 28.4, count: 3 },
    { x0: 10.6, y0: 30.6, x1: 47, y1: 30.6, count: 2 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點運河邊咖啡座、鐘樓廣場的長椅或船屋甲板坐下專注 · 走到水上市場的船邊買烤魚串、港口蘇打、杏仁塔 · 點地標聽水都的故事 · 整點看鐘樓敲鐘 · 到水上巴士碼頭搭船回台北',
    'en-US': 'WASD / arrows to move · click a café chair, a square bench or a houseboat seat to focus · walk up to the market boats for fish skewers, harbor soda and almond tarts · click landmarks for stories · watch the bell ring on the hour · take the water bus home',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 市場的船買點心 · 點地標看故事 · 碼頭搭船回台北',
    'en-US': 'Tap a seat to focus · market boats · tap landmarks · water bus home',
  },
};
