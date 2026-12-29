// 高美濕地的美術：夕陽天空、遠方的海和一整排風力發電機、泥灘（潮溝、水窪、蟹洞、鳥腳印）、用時間模擬的潮水、
// 一叢叢雲林莞草、招潮蟹、白鷺鷥和小水鳥、木棧道（欄杆、燈柱、看夕陽的平台、拍照的遊客）、海堤和消波塊、
// 紅白條紋的高美燈塔（晚上有光束）、遊客服務站、入口牌、攤販區、停車場、客運站（公車定時進站）。座標換算：格 × T = px。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { GAOMEI_SEATS, GAOMEI_SHOPS, GM, STALLS, TABLE_SEAT_X, TABLE_SEAT_Y } from './gaomei';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, text, glow, cached, blit, drawBench, drawFoodCart, drawLamp, drawMarketTable, drawParkedScooter, drawStool } from './cityArt';

const W = GM.W * T;
const H = GM.H * T;
// 地平線（泥灘從這裡開始）、遠方的海面從哪裡開始
const HZ = GM.horizon * T;
const SEA_TOP = 4.6 * T;
// 遠方對岸（風車站的那條海岸）從哪裡開始往東
const SHORE_X = 15.5 * T;
const SUN = { x: 6.5 * T, y: 3.3 * T };
const MOON = { x: 11.5 * T, y: 1.6 * T };
const OUT_M = 26 * T;
const FAR = 3000;

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

function blob(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  c.fill();
}
function pick<V>(arr: readonly V[], u: number): V {
  return arr[Math.min(arr.length - 1, Math.floor(u * arr.length))] as V;
}

// ── 潮水：用時間模擬（8 分鐘一個漲退循環，不是真的潮汐表）。0 = 退潮、1 = 滿潮；水邊線往東推到 edgeX ──
const TIDE_CYCLE = 480;
export function tide(seconds: number): number {
  return (1 - Math.cos((seconds / TIDE_CYCLE) * Math.PI * 2)) / 2;
}
function edgeX(y: number, seconds: number): number {
  return 2.6 + tide(seconds) * 23 + Math.sin(y * 0.55 + 1.3) * 1.3 + Math.sin(y * 0.21 + 0.4) * 1.8;
}
function underWater(x: number, y: number, seconds: number): boolean {
  return x < edgeX(y, seconds);
}

// ═══════════════════ 天空、遠方的海、對岸 ═══════════════════
const CLOUDS: [number, number, number][] = [
  [-14, 1.4, 9],
  [-2, 0.6, 7],
  [10, 1.9, 10],
  [21, 0.7, 6],
  [33, 2.4, 11],
  [45, 1.0, 8],
  [58, 2.0, 9],
  [70, 0.9, 7],
];
const STARS: [number, number, number][] = (() => {
  const rand = seeded(7301);
  const out: [number, number, number][] = [];
  for (let k = 0; k < 110; k += 1) out.push([-OUT_M + rand() * (W + OUT_M * 2), -OUT_M + rand() * (OUT_M + SEA_TOP - 14), rand() * 6]);
  return out;
})();

function drawSky(c: CanvasRenderingContext2D, d: DrawCtx, x0: number, x1: number, top: number): void {
  const g = c.createLinearGradient(0, -6 * T, 0, SEA_TOP);
  if (d.night) {
    g.addColorStop(0, '#161c44');
    g.addColorStop(0.55, '#2a3372');
    g.addColorStop(0.88, '#55508c');
    g.addColorStop(1, '#86689a');
  } else {
    g.addColorStop(0, '#5b97d2');
    g.addColorStop(0.35, '#9cbde0');
    g.addColorStop(0.7, '#efc8b2');
    g.addColorStop(0.88, '#f8ae76');
    g.addColorStop(1, '#f38c52');
  }
  c.fillStyle = g;
  c.fillRect(x0, top, x1 - x0, SEA_TOP - top);
  if (d.night) {
    for (const [sx, sy, ph] of STARS) {
      if (sx < x0 || sx > x1) continue;
      const a = 0.45 + 0.4 * Math.sin(d.seconds * 1.7 + ph);
      px(c, `rgba(255,255,240,${a.toFixed(2)})`, Math.round(sx), Math.round(sy), 1, 1);
    }
    // 月亮（上弦）
    blob(c, MOON.x, MOON.y, 7, 7, '#f6f1d6');
    blob(c, MOON.x + 4, MOON.y - 1, 6, 7, '#232b62');
    px(c, '#d8d2b4', MOON.x - 4, MOON.y + 1, 2, 2);
  } else {
    // 夕陽：大光暈＋圓圓的太陽
    glow(c, SUN.x, SUN.y, 110, '255,176,96', 0.45);
    glow(c, SUN.x, SUN.y, 34, '255,226,160', 0.8);
    blob(c, SUN.x, SUN.y, 10, 10, '#ffd88a');
    blob(c, SUN.x - 1, SUN.y - 1, 7, 7, '#fff2c8');
  }
  // 雲：被夕陽從下面照成橘粉色的長條雲（慢慢飄）
  const drift = (d.seconds * 0.04) % 90;
  for (const [cx0, cy, cw] of CLOUDS) {
    let cx = (cx0 + drift + 20) % 90;
    if (cx < 0) cx += 90;
    const x = (cx - 20) * T;
    const y = cy * T;
    const w = cw * T;
    if (x + w < x0 || x > x1) continue;
    const top2 = d.night ? '#3e4478' : '#fbe9de';
    const under = d.night ? '#5a5288' : '#f4a77c';
    blob(c, x + w * 0.5, y, w * 0.5, 4, top2);
    blob(c, x + w * 0.35, y - 3, w * 0.22, 4, top2);
    blob(c, x + w * 0.62, y - 2, w * 0.18, 3, top2);
    px(c, under, Math.round(x + w * 0.08), Math.round(y + 2), Math.round(w * 0.84), 2);
    px(c, d.night ? '#6a5f94' : '#f9c49a', Math.round(x + w * 0.2), Math.round(y + 4), Math.round(w * 0.5), 1);
  }
  // 遠方的海（地平線那條）
  const sg = c.createLinearGradient(0, SEA_TOP, 0, HZ);
  sg.addColorStop(0, d.night ? '#2d3a6c' : '#5f7fa4');
  sg.addColorStop(1, d.night ? '#3e5182' : '#7397b4');
  c.fillStyle = sg;
  c.fillRect(x0, SEA_TOP, x1 - x0, HZ - SEA_TOP + 1);
  px(c, d.night ? 'rgba(160,150,200,0.6)' : 'rgba(255,214,170,0.9)', x0, SEA_TOP, x1 - x0, 1);
  // 浪紋（慢慢往東漂）
  for (let i = 0; i < 70; i += 1) {
    const yy = SEA_TOP + 3 + ((i * 7) % 19);
    const span = x1 - x0;
    const xx = x0 + ((((i * 97.3 + d.seconds * (2 + (i % 3))) % span) + span) % span);
    px(c, d.night ? 'rgba(200,210,255,0.22)' : 'rgba(255,236,214,0.45)', Math.round(xx), yy, 4 + (i % 4) * 2, 1);
  }
  // 夕陽／月光在海面上的一條光
  const cxs = d.night ? MOON.x : SUN.x;
  if (cxs > x0 - 30 && cxs < x1 + 30) {
    for (let yy = SEA_TOP + 1; yy < HZ; yy += 2) {
      const k = (yy - SEA_TOP) / (HZ - SEA_TOP);
      const half = 3 + k * 9;
      const fl = Math.sin(d.seconds * 5 + yy * 1.7);
      const w = Math.round(half * (0.6 + 0.4 * fl));
      px(c, d.night ? 'rgba(250,245,215,0.55)' : 'rgba(255,224,150,0.85)', Math.round(cxs - w + Math.sin(yy + d.seconds * 3) * 2), yy, w * 2, 1);
    }
  }
  // 對岸：一條低低的海岸線（防風林、遠方的海堤），風車就站在上面
  const sx0 = Math.max(x0, SHORE_X);
  if (sx0 < x1) {
    c.fillStyle = d.night ? '#2a3550' : '#6a7d72';
    c.beginPath();
    c.moveTo(sx0, HZ + 1);
    for (let x = sx0; x <= x1 + 4; x += 4) {
      const ramp = Math.min(1, (x - SHORE_X) / (5 * T));
      const h = (5 + Math.sin(x * 0.05) * 1.5 + Math.sin(x * 0.17) * 1) * ramp;
      c.lineTo(x, 5.5 * T - h + (1 - ramp) * 6);
    }
    c.lineTo(x1 + 4, HZ + 1);
    c.closePath();
    c.fill();
    px(c, d.night ? '#3a4766' : '#8b9a8e', sx0, Math.round(5.5 * T + 2), x1 - sx0, 1);
    px(c, d.night ? '#1e2840' : '#56685c', sx0, HZ - 2, x1 - sx0, 3);
  }
}

// ═══════════════════ 地面（固定的，畫一次） ═══════════════════
// 潮溝：從西邊海裡彎彎曲曲往東伸進泥灘（會分岔），裡面的水映著天空
const CHANNELS: { pts: [number, number][]; w: number }[] = (() => {
  const rand = seeded(7202);
  const out: { pts: [number, number][]; w: number }[] = [];
  const starts = [9, 13.5, 23.5, 28, 33.5, 37.5];
  for (const sy of starts) {
    const pts: [number, number][] = [];
    let y = sy * T;
    const len = (18 + rand() * 14) * T;
    const ph = rand() * 6;
    for (let x = -8; x < len; x += 6) {
      y += Math.sin(x * 0.02 + ph) * 2.2 + (rand() - 0.5) * 2;
      pts.push([x, y]);
    }
    out.push({ pts, w: 7 + rand() * 4 });
    // 分岔
    const at = pts[Math.floor(pts.length * (0.45 + rand() * 0.2))];
    if (at) {
      const bpts: [number, number][] = [];
      let by = at[1];
      const dir = rand() < 0.5 ? -1 : 1;
      for (let x = at[0]; x < at[0] + (6 + rand() * 6) * T; x += 6) {
        by += dir * (1.2 + rand()) + Math.sin(x * 0.05) * 0.8;
        bpts.push([x, by]);
      }
      out.push({ pts: bpts, w: 4 + rand() * 2 });
    }
  }
  return out;
})();
function strokeChannel(c: CanvasRenderingContext2D, pts: [number, number][], w: number, col: string, dy = 0): void {
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // 越往東越細：分三段畫
  const n = pts.length;
  for (let s = 0; s < 3; s += 1) {
    c.lineWidth = Math.max(1, w * (1 - s * 0.3));
    c.beginPath();
    const a = Math.floor((n * s) / 3);
    const b = Math.min(n, Math.floor((n * (s + 1)) / 3) + 1);
    for (let k = a; k < b; k += 1) {
      const p = pts[k];
      if (!p) continue;
      if (k === a) c.moveTo(p[0], p[1] + dy);
      else c.lineTo(p[0], p[1] + dy);
    }
    c.stroke();
  }
}

const POOLS: [number, number, number, number][] = (() => {
  const rand = seeded(7203);
  const out: [number, number, number, number][] = [];
  for (let k = 0; k < 30; k += 1) {
    const x = 3 + rand() * 32;
    const y = 7 + rand() * 32;
    if (y > GM.walk.y0 - 0.8 && y < GM.walk.y1 + 0.5) continue;
    if (x < GM.deck.x1 + 0.5 && y > GM.deck.y0 - 0.8 && y < GM.deck.y1 + 0.5) continue;
    out.push([x, y, 0.7 + rand() * 1.8, 0.2 + rand() * 0.25]);
  }
  return out;
})();

function paintMud(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  const g = c.createLinearGradient(0, 0, GM.tetra.x1 * T, 0);
  g.addColorStop(0, '#5d5a55');
  g.addColorStop(0.45, '#736c5f');
  g.addColorStop(1, '#978a72');
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const n = Math.floor(((x1 - x0) * (y1 - y0)) / 60);
  for (let i = 0; i < n; i += 1) {
    const x = x0 + rand() * (x1 - x0);
    const y = y0 + rand() * (y1 - y0);
    px(c, rand() < 0.55 ? 'rgba(35,30,26,0.16)' : 'rgba(255,236,214,0.1)', Math.floor(x), Math.floor(y), 2 + Math.floor(rand() * 3), 1);
  }
  // 濕亮：西邊（靠海）的泥灘映著天空，一條條橘色、淡藍的反光
  for (let i = 0; i < Math.floor(n / 9); i += 1) {
    const x = x0 + rand() * (x1 - x0);
    const y = y0 + rand() * (y1 - y0);
    const wet = 1 - Math.min(1, Math.max(0, x / (30 * T)));
    if (rand() > wet + 0.15) continue;
    c.fillStyle = rand() < 0.55 ? `rgba(255,196,150,${(0.1 + wet * 0.16).toFixed(2)})` : `rgba(206,226,240,${(0.08 + wet * 0.14).toFixed(2)})`;
    c.fillRect(Math.round(x), Math.round(y), Math.round(10 + rand() * 34), 1 + Math.floor(rand() * 2));
  }
  // 沙紋（東邊比較乾）：一排排短短的彎線
  for (let i = 0; i < Math.floor(n / 14); i += 1) {
    const x = x0 + rand() * (x1 - x0);
    const y = y0 + rand() * (y1 - y0);
    if (x < 14 * T && rand() < 0.7) continue;
    for (let k = 0; k < 4; k += 1) {
      px(c, 'rgba(60,52,42,0.22)', Math.round(x + k * 4), Math.round(y + Math.sin(k * 1.4) * 1.5), 3, 1);
      px(c, 'rgba(255,240,220,0.14)', Math.round(x + k * 4), Math.round(y + 1 + Math.sin(k * 1.4) * 1.5), 3, 1);
    }
  }
}

function paintPool(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, night: boolean, seconds: number): void {
  const cx = x * T;
  const cy = y * T;
  const rx = (w * T) / 2;
  const ry = h * T;
  // 不規則的形狀：兩個橢圓疊在一起
  const shape = (grow: number) => {
    c.beginPath();
    c.ellipse(cx, cy, rx + grow, ry + grow * 0.6, 0, 0, Math.PI * 2);
    c.ellipse(cx + rx * 0.45, cy + ry * 0.35, rx * 0.6 + grow, ry * 0.8 + grow * 0.6, 0, 0, Math.PI * 2);
  };
  c.fillStyle = 'rgba(48,42,36,0.4)';
  shape(1.5);
  c.fill();
  const g = c.createLinearGradient(0, cy - ry, 0, cy + ry * 1.4);
  // 倒影：上緣映著藍天、下緣映著夕陽（晚上是夜空）
  if (night) {
    g.addColorStop(0, '#3a4a80');
    g.addColorStop(1, '#6a6aa0');
  } else {
    g.addColorStop(0, '#9cc0d8');
    g.addColorStop(0.6, '#d8c4b4');
    g.addColorStop(1, '#f0a878');
  }
  c.fillStyle = g;
  shape(0);
  c.fill();
  const sh = Math.sin(seconds * 1.2 + x * 3) * 0.5 + 0.5;
  px(c, night ? 'rgba(220,220,255,0.5)' : `rgba(255,255,255,${(0.45 + sh * 0.4).toFixed(2)})`, Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.3), Math.max(2, Math.round(rx * 0.6)), 1);
}
function drawPools(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const [x, y, w, h] of POOLS) {
    if (underWater(x - w / 2, y, d.seconds)) continue;
    paintPool(c, x, y, w, h, d.night, d.seconds);
  }
}

function paintTetrapod(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  // 消波塊：四隻腳的水泥塊（往下、左、右、上）
  const leg = (dx: number, dy: number, w: number) => {
    c.strokeStyle = '#8f8a80';
    c.lineWidth = w + 2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + dx, y + dy);
    c.stroke();
    c.strokeStyle = '#bdb8ac';
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + dx, y + dy);
    c.stroke();
  };
  blob(c, x + 1, y + 5 * s, 9 * s, 3 * s, 'rgba(30,26,22,0.35)');
  leg(0, -8 * s, 4 * s);
  leg(-7 * s, 4 * s, 4 * s);
  leg(7 * s, 4 * s, 4 * s);
  leg(0, 3 * s, 5 * s);
  blob(c, x, y, 3.5 * s, 3 * s, '#cfcabe');
  px(c, '#e4e0d6', Math.round(x - 2 * s), Math.round(y - 9 * s), Math.max(1, Math.round(2 * s)), Math.max(1, Math.round(3 * s)));
  px(c, '#7a756c', Math.round(x + 5 * s), Math.round(y + 5 * s), 2, 1);
}

export function paintGaomeiGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(7100);
  px(c, '#e9b48a', 0, 0, W, HZ);
  // 泥灘
  paintMud(c, 0, HZ, GM.dike.x0 * T, H, rand);
  // 潮溝
  for (const ch of CHANNELS) strokeChannel(c, ch.pts, ch.w + 3, 'rgba(52,46,40,0.55)', 1);
  for (const ch of CHANNELS) strokeChannel(c, ch.pts, ch.w, '#8fb2c6');
  for (const ch of CHANNELS) strokeChannel(c, ch.pts, Math.max(1, ch.w * 0.35), 'rgba(244,190,146,0.85)', -1);
  // 蟹洞（旁邊一顆顆擬糞小沙球）、貝殼、鳥的腳印（一串串三叉）
  for (let i = 0; i < 260; i += 1) {
    const x = (10 + rand() * 26) * T;
    const y = (7 + rand() * 32) * T;
    px(c, '#2e2924', Math.round(x), Math.round(y), 2, 2);
    for (let k = 0; k < 3; k += 1) px(c, 'rgba(200,186,160,0.8)', Math.round(x - 3 + rand() * 8), Math.round(y - 2 + rand() * 6), 1, 1);
  }
  for (let i = 0; i < 70; i += 1) px(c, rand() < 0.5 ? '#efe6d6' : '#e8c8c0', Math.round((6 + rand() * 30) * T), Math.round((7 + rand() * 32) * T), 2, 1);
  for (let t = 0; t < 9; t += 1) {
    let x = (8 + rand() * 26) * T;
    let y = (7.5 + rand() * 30) * T;
    const dx = (rand() - 0.5) * 6;
    const dy = (rand() - 0.5) * 4;
    for (let k = 0; k < 9; k += 1) {
      const ox = k % 2 ? 2 : -2;
      px(c, 'rgba(40,34,28,0.5)', Math.round(x + ox), Math.round(y), 1, 2);
      px(c, 'rgba(40,34,28,0.5)', Math.round(x + ox - 1), Math.round(y - 1), 1, 1);
      px(c, 'rgba(40,34,28,0.5)', Math.round(x + ox + 1), Math.round(y - 1), 1, 1);
      x += dx;
      y += dy;
    }
  }
  // 靠堤腳的綠藻
  for (let i = 0; i < 50; i += 1) blob(c, (33 + rand() * 3.2) * T, (7 + rand() * 32) * T, 3 + rand() * 6, 1.5 + rand() * 2, 'rgba(96,128,70,0.35)');
  // 木棧道的影子、木樁（棧道本身另外畫在潮水上面）
  px(c, 'rgba(30,24,18,0.35)', GM.walk.x0 * T, GM.walk.y1 * T, (GM.walk.x1 - GM.walk.x0) * T, 6);
  px(c, 'rgba(30,24,18,0.35)', GM.deck.x0 * T, GM.deck.y1 * T, (GM.deck.x1 - GM.deck.x0) * T, 6);

  // 海堤：靠海那面的斜坡（一階階）、堤頂步道（石板）、靠陸地那面的草坡
  const dx0 = GM.dike.x0 * T;
  const dx1 = GM.dike.x1 * T;
  px(c, '#a8a296', dx0 - 6, HZ, 14, H - HZ);
  for (let y = HZ; y < H; y += 5) px(c, '#959084', dx0 - 6, y, 14, 1);
  px(c, '#bfb9ac', dx0 + 6, HZ, 2, H - HZ);
  px(c, '#d4cec1', dx0 + 8, HZ, dx1 - dx0 - 8, H - HZ);
  for (let y = HZ, row = 0; y < H; y += 10, row += 1) {
    px(c, '#bdb6a8', dx0 + 8, y, dx1 - dx0 - 8, 1);
    for (let x = dx0 + 8 + (row % 2) * 9; x < dx1; x += 18) px(c, '#bdb6a8', x, y, 1, 10);
  }
  for (let i = 0; i < 120; i += 1) px(c, 'rgba(120,110,95,0.2)', Math.round(dx0 + 8 + rand() * (dx1 - dx0 - 8)), Math.round(HZ + rand() * (H - HZ)), 2, 1);
  // 堤頂靠海那邊的矮牆＋欄杆（棧道接上來的地方開口）
  for (const [ya, yb] of [
    [HZ, GM.walk.y0 * T - 1],
    [GM.walk.y1 * T + 1, H],
  ] as const) {
    px(c, '#9c968a', dx0 + 6, ya, 4, yb - ya);
    px(c, '#e8e3d8', dx0 + 6, ya, 1, yb - ya);
  }
  // 消波塊（堤腳，從上往下畫）
  for (let y = HZ + 6; y < H + 8; y += 9) {
    if (y > GM.walk.y0 * T - 4 && y < GM.walk.y1 * T + 8) continue;
    const j = rand();
    paintTetrapod(c, GM.tetra.x0 * T + 9 + j * 4, y, 0.9);
    if (rand() < 0.8) paintTetrapod(c, GM.tetra.x0 * T + 21 + rand() * 4, y + 4, 1);
  }
  // 東邊：靠陸地的草坡、草地
  px(c, '#6f9a4e', dx1, HZ, 8, H - HZ);
  px(c, '#86ad5e', dx1 + 8, HZ, W - dx1 - 8, 22.6 * T - HZ);
  for (let i = 0; i < 700; i += 1) {
    px(c, pick(['#7aa354', '#95bb6a', '#6e9a4a', '#a2c478'], rand()), Math.round(dx1 + 8 + rand() * (W - dx1 - 8)), Math.round(HZ + rand() * (22.6 * T - HZ)), 1, 2);
  }
  for (let i = 0; i < 40; i += 1) px(c, pick(['#f4e26a', '#f6f2e8', '#d690d0'], rand()), Math.round(dx1 + 10 + rand() * (W - dx1 - 12)), Math.round(HZ + 6 + rand() * (16 * T - HZ)), 2, 2);
  // 從棧道接過來的步道 → 燈塔廣場、服務站
  const pave = (x0: number, y0: number, x1: number, y1: number, base: string, joint: string, size = 8) => {
    px(c, base, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    for (let y = y0 * T, row = 0; y < y1 * T; y += size, row += 1) {
      px(c, joint, x0 * T, Math.round(y), (x1 - x0) * T, 1);
      for (let x = x0 * T + (row % 2) * (size / 2); x < x1 * T; x += size) px(c, joint, Math.round(x), Math.round(y), 1, size);
    }
  };
  pave(GM.dike.x1 + 0.4, 17.4, 56, 19.4, '#d9cfbb', '#c4b9a2');
  pave(44.4, 11.6, 50.8, 17.4, '#dcd3c0', '#c7bca6', 10);
  pave(50.4, 11.2, 56, 13, '#d9cfbb', '#c4b9a2');
  pave(42.6, 19.4, 44.4, 22.6, '#d9cfbb', '#c4b9a2');
  // 入口廣場（攤販區、桌椅）
  pave(GM.dike.x1 + 0.4, 22.6, 56, GM.parking.y0, '#ddd2bc', '#c9bda4', 12);
  for (let i = 0; i < 160; i += 1) px(c, 'rgba(120,100,80,0.12)', Math.round((42 + rand() * 14) * T), Math.round((22.6 + rand() * 9.6) * T), 2, 1);
  // 停車場
  const P = GM.parking;
  px(c, '#55585e', P.x0 * T, P.y0 * T, (P.x1 - P.x0) * T, (P.y1 - P.y0) * T);
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#4b4e54' : '#62656b', Math.round((P.x0 + rand() * (P.x1 - P.x0)) * T), Math.round((P.y0 + rand() * (P.y1 - P.y0)) * T), 2, 1);
  for (let x = P.x0 + 0.3; x <= P.x1; x += 1.7) px(c, 'rgba(240,240,240,0.85)', Math.round(x * T), Math.round((P.y0 + 0.4) * T), 1, Math.round(3.2 * T));
  px(c, 'rgba(240,240,240,0.85)', Math.round((P.x0 + 0.3) * T), Math.round((P.y0 + 0.4) * T), Math.round((P.x1 - P.x0 - 0.6) * T), 1);
  // 人行道（客運站）
  pave(P.x1, P.y0, 56, GM.road.y0, '#cfcac0', '#b8b2a6', 10);
  px(c, '#9a958a', GM.dike.x1 * T + 8, GM.road.y0 * T - 2, W - GM.dike.x1 * T - 8, 2);
  // 公路（往東、往南出去）
  const ry0 = GM.road.y0 * T;
  px(c, '#4f5258', dx1 + 8, ry0, W - dx1 - 8, H - ry0);
  for (let i = 0; i < 200; i += 1) px(c, rand() < 0.5 ? '#45484e' : '#5c5f66', Math.round(dx1 + 8 + rand() * (W - dx1 - 8)), Math.round(ry0 + rand() * (H - ry0)), 2, 1);
  px(c, 'rgba(240,240,240,0.8)', dx1 + 8, ry0 + 2, W - dx1 - 8, 1);
  for (let x = GM.road.exitX1 * T + 4; x < W; x += 14) px(c, '#e0b432', x, Math.round(38.9 * T), 7, 1);
  px(c, '#e0b432', Math.round(((GM.road.exitX0 + GM.road.exitX1) / 2) * T), Math.round(39.2 * T), 1, H - Math.round(39.2 * T));
  // 公車站前的停靠格
  px(c, '#e0b432', Math.round(50.2 * T), ry0 + 3, Math.round(5.4 * T), 1);
  text(c, '公車停靠區', 52.9 * T, ry0 + 9, 'rgba(240,210,90,0.85)', `700 6px ${FONT_TC}`);
}

// ═══════════════════ 地圖外面 ═══════════════════
// 西邊外面是海、北邊是天空、南邊泥灘和海堤接著延伸、東邊是田；晚上自己乘上跟地圖一樣的夜色
const OUT_POOLS: [number, number, number, number][] = (() => {
  const rand = seeded(7401);
  const out: [number, number, number, number][] = [];
  for (let k = 0; k < 24; k += 1) out.push([3 + rand() * 32, GM.H + 0.8 + rand() * 24, 0.7 + rand() * 1.8, 0.2 + rand() * 0.25]);
  return out;
})();
function drawOutside(c: CanvasRenderingContext2D, d: DrawCtx): void {
  lights.length = staticLights;
  const M = OUT_M;
  const rand = seeded(7400);
  c.save();
  c.beginPath();
  c.rect(-FAR, -FAR, W + FAR * 2, H + FAR * 2);
  c.rect(0, 0, W, H);
  c.clip('evenodd');
  // 天空、遠方的海
  drawSky(c, d, -FAR, W + FAR, -FAR);
  // 南邊：泥灘接著往南（水窪、潮溝口），潮水一樣漲退
  paintMud(c, -M, H, GM.dike.x0 * T, H + M, rand);
  for (const [x, y, w, h] of OUT_POOLS) if (!underWater(x - w / 2, y, d.seconds)) paintPool(c, x, y, w, h, d.night, d.seconds);
  // 西邊：海
  paintWater(c, d, HZ, H + M, -M);
  px(c, d.night ? '#33507e' : '#4f86ab', -FAR, HZ, FAR - M, H + M - HZ);
  // 南邊：消波塊、海堤接著延伸
  const dx0 = GM.dike.x0 * T;
  const dx1 = GM.dike.x1 * T;
  px(c, '#a8a296', dx0 - 6, H, 14, M);
  px(c, '#d4cec1', dx0 + 8, H, dx1 - dx0 - 8, M);
  for (let y = H; y < H + M; y += 10) px(c, '#bdb6a8', dx0 + 8, y, dx1 - dx0 - 8, 1);
  px(c, '#9c968a', dx0 + 6, H, 4, M);
  for (let y = H + 6; y < H + M; y += 9) paintTetrapod(c, GM.tetra.x0 * T + 12 + ((y * 7) % 9), y, 0.9);
  // 東邊、南邊：田（一格格的田埂）、往東和往南的公路
  const fx0 = dx1;
  px(c, '#86ad5e', W, HZ, M, H + M - HZ);
  px(c, '#86ad5e', fx0, H, W - fx0, M);
  for (let y = HZ; y < H + M; y += 22) {
    for (let x = fx0; x < W + M; x += 34) {
      if (x < W && y < H) continue;
      px(c, pick(['#7aa454', '#8fb766', '#9cba5e', '#6f9a4a'], rand()), x + 2, y + 2, 30, 18);
      for (let k = 0; k < 6; k += 1) px(c, 'rgba(60,100,40,0.35)', x + 4 + k * 5, y + 4, 1, 14);
    }
  }
  const ry0 = GM.road.y0 * T;
  px(c, '#4f5258', W, ry0, M, H - ry0);
  px(c, 'rgba(240,240,240,0.8)', W, ry0 + 2, M, 1);
  for (let x = W; x < W + M; x += 14) px(c, '#e0b432', x, Math.round(38.9 * T), 7, 1);
  px(c, '#4f5258', GM.road.exitX0 * T, H, (GM.road.exitX1 - GM.road.exitX0) * T, M);
  px(c, '#e0b432', Math.round(((GM.road.exitX0 + GM.road.exitX1) / 2) * T), H, 1, M);
  // 東邊外面：幾棵防風林
  for (let k = 0; k < 8; k += 1) drawCasuarina(c, (W + 2 * T + rand() * (M - 4 * T)) / T, 8 + rand() * 26, d.seconds);
  // 再外面：收進深色
  c.fillStyle = '#7da35a';
  c.fillRect(W + M, HZ, FAR, H + FAR);
  c.fillRect(-FAR, H + M, W + FAR * 2, FAR);
  if (d.night) {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#5f6a9c';
    c.fillRect(-FAR, -FAR, W + FAR * 2, H + FAR * 2);
  }
  c.restore();
}

// 地圖裡的天空（北邊那一條）
function drawSkyIn(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, HZ + 1);
  c.clip();
  drawSky(c, d, 0, W, 0);
  c.restore();
}

// ═══════════════════ 風力發電機：9 座排在北邊的對岸，西邊遠（小）、東邊近（大），葉片會轉，晚上頂端紅燈閃 ═══════════════════
const TURBINES: { x: number; s: number }[] = [17.4, 21.8, 26.4, 31.1, 35.9, 40.8, 45.9, 51.0, 55.8].map((x, k) => ({ x, s: 0.42 + (k / 8) * 0.58 }));
function drawTurbines(c: CanvasRenderingContext2D, d: DrawCtx): void {
  TURBINES.forEach((tb, k) => {
    const s = tb.s;
    const x = Math.round(tb.x * T);
    const base = Math.round(5.35 * T + s * 7);
    const h = Math.round(26 + 64 * s);
    const hub = base - h;
    c.globalAlpha = 0.6 + 0.4 * s;
    // 細長的塔身（下面粗、上面細，左亮右暗）
    for (let y = hub; y < base; y += 1) {
      const u = (y - hub) / h;
      const w = Math.max(1, Math.round(1 + s * 1.2 + u * (1 + s * 1.6)));
      px(c, d.night ? '#8d97b8' : '#e9edf0', x - Math.floor(w / 2), y, w, 1);
      if (w >= 2) px(c, d.night ? '#6a7494' : '#b9c1c9', x - Math.floor(w / 2) + w - 1, y, 1, 1);
    }
    px(c, d.night ? '#6a7494' : '#c9cfd4', x - Math.round(2 + s * 2), base - 1, Math.round(4 + s * 4), 2);
    // 機艙
    const nw = Math.round(3 + s * 4);
    px(c, d.night ? '#9aa4c2' : '#f2f4f6', x - 1, hub - 2, nw, Math.round(2 + s * 1.5));
    px(c, d.night ? '#6a7494' : '#c3cad0', x - 1, hub - 2 + Math.round(1 + s), nw, 1);
    // 三片葉片
    const L = 8 + 26 * s;
    const a0 = d.seconds * (1.3 + (k % 3) * 0.18) + k * 0.9;
    c.strokeStyle = d.night ? '#a6b0cc' : '#f7f9fa';
    c.lineWidth = s < 0.62 ? 1 : 1.6;
    c.lineCap = 'round';
    c.beginPath();
    for (let b = 0; b < 3; b += 1) {
      const a = a0 + (b * Math.PI * 2) / 3;
      c.moveTo(x, hub);
      c.lineTo(x + Math.cos(a) * L, hub + Math.sin(a) * L);
    }
    c.stroke();
    // 葉尖的紅色警示帶
    if (s > 0.6) {
      for (let b = 0; b < 3; b += 1) {
        const a = a0 + (b * Math.PI * 2) / 3;
        px(c, '#d8463a', Math.round(x + Math.cos(a) * (L - 2)) - 1, Math.round(hub + Math.sin(a) * (L - 2)) - 1, 2, 2);
      }
    }
    blob(c, x, hub, 1.5 + s, 1.5 + s, d.night ? '#c2c9dc' : '#ffffff');
    c.globalAlpha = 1;
    // 航空警示燈：晚上一閃一閃（全部一起閃）
    const on = (d.seconds * 0.8) % 1 < 0.6;
    if (d.night && on) {
      px(c, '#ff4a3a', x - 1, hub - 4, 3, 2);
      lights.push({ x: x + 0.5, y: hub - 3, r: 8 + 8 * s, color: 'rgba(255, 70, 50, 0.85)' });
    } else px(c, '#7a2a24', x, hub - 3, 1, 1);
  });
}

// ═══════════════════ 潮水 ═══════════════════
function paintWater(c: CanvasRenderingContext2D, d: DrawCtx, y0: number, y1: number, xLeft: number): void {
  const t = tide(d.seconds);
  const maxX = (2.6 + t * 23 + 3.4) * T;
  c.save();
  c.beginPath();
  c.moveTo(xLeft, y0);
  for (let y = y0; y <= y1 + 8; y += 8) c.lineTo(edgeX(y / T, d.seconds) * T, y);
  c.lineTo(xLeft, y1 + 8);
  c.closePath();
  c.clip();
  const g = c.createLinearGradient(Math.max(xLeft, -40), 0, maxX, 0);
  g.addColorStop(0, d.night ? '#2f4f7c' : '#4b82a8');
  g.addColorStop(1, d.night ? '#4f7aa0' : '#86b4c8');
  c.globalAlpha = 0.9;
  c.fillStyle = g;
  c.fillRect(xLeft, y0, maxX - xLeft, y1 - y0 + 8);
  c.globalAlpha = 1;
  // 水面映著天空：一條條慢慢漂的亮線
  const rand = seeded(9301);
  const span = maxX - xLeft;
  const n = Math.min(260, Math.floor((span * (y1 - y0)) / 700));
  for (let i = 0; i < n; i += 1) {
    const yy = y0 + rand() * (y1 - y0);
    const xx = xLeft + ((((rand() * span + d.seconds * (2 + rand() * 4)) % span) + span) % span);
    const u = rand();
    const col = d.night ? (u < 0.5 ? 'rgba(170,190,240,0.35)' : 'rgba(20,40,80,0.3)') : u < 0.45 ? 'rgba(255,212,168,0.6)' : u < 0.8 ? 'rgba(232,242,248,0.5)' : 'rgba(36,74,104,0.35)';
    px(c, col, Math.round(xx), Math.round(yy), 4 + Math.floor(rand() * 12), 1);
  }
  // 夕陽／月光照在水上的一條光（從遠方往近處變寬）
  const cx = d.night ? MOON.x : SUN.x;
  for (let yy = y0; yy < y1; yy += 3) {
    const k = Math.min(1, (yy - HZ) / (30 * T));
    const half = 5 + k * 22;
    const fl = Math.sin(d.seconds * 4 + yy * 0.9) * 0.5 + 0.5;
    if (fl < 0.25) continue;
    const w = Math.round(half * fl);
    px(c, d.night ? 'rgba(240,236,210,0.4)' : 'rgba(255,222,150,0.75)', Math.round(cx - w + Math.sin(yy * 0.3 + d.seconds) * 4), yy, w * 2, 1);
  }
  c.restore();
  // 水邊：白色的細浪、往前推的波紋，水剛退的地方泥巴比較濕暗
  for (let y = y0; y < y1; y += 4) {
    const ex = edgeX(y / T, d.seconds) * T;
    if (ex < xLeft) continue;
    px(c, 'rgba(40,34,28,0.22)', Math.round(ex), y, 14, 4);
    const wob = Math.sin(d.seconds * 1.6 + y * 0.12) * 2;
    px(c, 'rgba(255,255,255,0.85)', Math.round(ex - 3 + wob), y, 3, 4);
    px(c, 'rgba(255,255,255,0.35)', Math.round(ex - 10 + wob * 1.5), y, 2, 4);
  }
}
function drawTide(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, HZ, W, H - HZ);
  c.clip();
  paintWater(c, d, HZ, H, 0);
  c.restore();
}

// ═══════════════════ 雲林莞草：一片片成叢的莎草（每片先畫成小圖，兩張輪流當作被風吹） ═══════════════════
const SEDGE: { x: number; y: number; rx: number; ry: number; seed: number }[] = [
  { x: 16.5, y: 10.5, rx: 4.2, ry: 2.4, seed: 1 },
  { x: 24.5, y: 12.6, rx: 3.6, ry: 2.0, seed: 2 },
  { x: 20.5, y: 8.2, rx: 3.0, ry: 1.3, seed: 3 },
  { x: 30.5, y: 9.4, rx: 3.0, ry: 2.0, seed: 4 },
  { x: 14.5, y: 23.4, rx: 3.4, ry: 2.0, seed: 5 },
  { x: 9.5, y: 27.5, rx: 4.0, ry: 2.4, seed: 6 },
  { x: 18.5, y: 31.6, rx: 4.6, ry: 2.6, seed: 7 },
  { x: 27.0, y: 34.4, rx: 3.4, ry: 1.8, seed: 8 },
  { x: 11.5, y: 35.8, rx: 3.0, ry: 1.6, seed: 9 },
  { x: 31.5, y: 25.0, rx: 2.4, ry: 1.4, seed: 10 },
  { x: 7.0, y: 11.4, rx: 2.8, ry: 1.6, seed: 11 },
];
function sedgeSprite(k: number, frame: number): HTMLCanvasElement {
  const p = SEDGE[k] ?? SEDGE[0]!;
  const w = Math.ceil(p.rx * 2 * T) + 12;
  const h = Math.ceil(p.ry * 2 * T) + 16;
  return cached(`gaomei-sedge-${k}-${frame}`, w, h, (c) => {
    const rand = seeded(500 + p.seed);
    const cx = w / 2;
    const cy = h / 2 + 6;
    const tufts: [number, number][] = [];
    const n = Math.floor(p.rx * p.ry * 9);
    for (let i = 0; i < n; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand());
      tufts.push([cx + Math.cos(a) * rr * p.rx * T, cy + Math.sin(a) * rr * p.ry * T]);
    }
    tufts.sort((a, b) => a[1] - b[1]);
    // 底下濕濕的陰影
    c.fillStyle = 'rgba(40,52,30,0.35)';
    c.beginPath();
    c.ellipse(cx, cy + 2, p.rx * T, p.ry * T, 0, 0, Math.PI * 2);
    c.fill();
    const lean = frame === 0 ? 0 : 1;
    for (const [tx, ty] of tufts) {
      const blades = 4 + Math.floor(rand() * 3);
      const hh = 6 + rand() * 5;
      for (let b = 0; b < blades; b += 1) {
        const bx = Math.round(tx - 3 + b * 1.5);
        const bh = Math.round(hh - Math.abs(b - blades / 2) * 1.2);
        const col = pick(['#4f7f34', '#5f9140', '#6fa24a', '#83b558'], rand());
        px(c, col, bx, Math.round(ty - bh + 2), 1, Math.max(2, bh - 2));
        // 尖端往東歪（風從西邊海上吹來）
        px(c, col, bx + lean + (b % 2), Math.round(ty - bh), 1, 2);
        if (rand() < 0.25) px(c, '#a88c4a', bx + lean, Math.round(ty - bh - 1), 1, 1);
      }
    }
  });
}
function drawSedge(c: CanvasRenderingContext2D, d: DrawCtx): void {
  SEDGE.forEach((p, k) => {
    const frame = Math.floor(d.seconds / 1.1 + k * 0.37) % 2;
    const s = sedgeSprite(k, frame);
    const w = Math.ceil(p.rx * 2 * T) + 12;
    const h = Math.ceil(p.ry * 2 * T) + 16;
    // 漲潮淹到的草叢只露出上半截（淡一點）
    c.globalAlpha = underWater(p.x, p.y, d.seconds) ? 0.55 : 1;
    blit(c, s, p.x * T - w / 2, p.y * T - h / 2 + h - 6);
    c.globalAlpha = 1;
  });
}

// ═══════════════════ 招潮蟹：退潮才出洞，雄蟹一隻大螯（橘紅、白）上下揮；偶爾橫著跑、縮回洞裡 ═══════════════════
const CRABS: { x: number; y: number; claw: string; big: 1 | -1; ph: number }[] = (() => {
  const rand = seeded(7501);
  const out: { x: number; y: number; claw: string; big: 1 | -1; ph: number }[] = [];
  const spots: [number, number][] = [
    [33.4, 15.6],
    [30.2, 21.4],
    [34.6, 22.6],
    [27.4, 20.8],
    [31.8, 27.8],
    [24.6, 23.6],
    [35.0, 31.6],
    [29.0, 30.2],
    [22.0, 16.0],
    [26.6, 15.4],
    [34.2, 11.2],
    [20.6, 21.0],
    [33.0, 36.2],
    [28.0, 38.2],
    [15.6, 20.8],
    [17.8, 15.8],
  ];
  for (const [x, y] of spots) out.push({ x, y, claw: rand() < 0.65 ? '#f08a3a' : '#f2ede2', big: rand() < 0.5 ? 1 : -1, ph: rand() * 20 });
  return out;
})();
function drawCrabs(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (const cr of CRABS) {
    const cx = Math.round(cr.x * T);
    const cy = Math.round(cr.y * T);
    if (underWater(cr.x - 0.6, cr.y, d.seconds)) continue;
    // 洞
    px(c, '#221e1a', cx - 1, cy, 3, 2);
    const t = (d.seconds + cr.ph) % 14;
    if (t > 11.5) continue; // 縮回洞裡
    const run = t > 9 ? Math.sin((t - 9) * 2.5) * 6 : 0;
    const x = cx + Math.round(run) + 4;
    const y = cy - 1;
    // 身體（藍灰的殼）、眼柄、腳
    px(c, 'rgba(0,0,0,0.25)', x - 3, y + 2, 7, 1);
    px(c, '#4a5a70', x - 3, y - 2, 7, 3);
    px(c, '#6c7e96', x - 2, y - 2, 5, 1);
    px(c, '#2a2420', x - 2, y - 4, 1, 2);
    px(c, '#2a2420', x + 2, y - 4, 1, 2);
    const step = Math.floor(d.seconds * 8 + cr.ph) % 2;
    px(c, '#3a3430', x - 4, y + step, 1, 2);
    px(c, '#3a3430', x + 4, y + 1 - step, 1, 2);
    // 大螯（揮）、小螯
    const up = Math.sin(d.seconds * 3.2 + cr.ph) > 0.1;
    const bx = cr.big > 0 ? x + 4 : x - 7;
    px(c, cr.claw, bx, y - (up ? 6 : 2), 4, 3);
    px(c, cr.claw, bx + (cr.big > 0 ? 0 : 3), y - (up ? 3 : 0), 1, up ? 3 : 1);
    px(c, 'rgba(255,255,255,0.6)', bx, y - (up ? 6 : 2), 4, 1);
    px(c, cr.claw, cr.big > 0 ? x - 4 : x + 4, y - 1, 1, 1);
  }
}

// ═══════════════════ 水鳥：白鷺鷥沿著水邊慢慢走、低頭啄；小水鳥（鷸、鴴）成群在水邊小跑步；偶爾一群鳥飛過天空 ═══════════════════
const EGRETS = [
  { y: 12.2, off: 0, dx: 1.2 },
  { y: 25.6, off: 21, dx: 0.8 },
  { y: 33.2, off: 40, dx: 1.6 },
];
const EGRET_CYCLE = 64;
const EGRET_FLY = 10;
function egretState(k: number, seconds: number): { x: number; y: number; alt: number; flying: boolean; facing: number; peck: boolean } {
  const e = EGRETS[k] ?? EGRETS[0]!;
  const t = (((seconds + e.off) % EGRET_CYCLE) + EGRET_CYCLE) % EGRET_CYCLE;
  const wander = Math.sin((seconds + e.off) / 9) * 1.4;
  const y = e.y + wander;
  const x = Math.min(35, edgeX(y, seconds) + e.dx + Math.sin((seconds + e.off) / 5) * 0.4);
  const facing = Math.cos((seconds + e.off) / 9) >= 0 ? 1 : -1;
  if (t > EGRET_CYCLE - EGRET_FLY) {
    const f = (t - (EGRET_CYCLE - EGRET_FLY)) / EGRET_FLY;
    const a = f * Math.PI * 2;
    return { x: x + Math.sin(a) * 5, y: y - (1 - Math.cos(a)) * 1.5, alt: Math.sin(f * Math.PI) * 2.6, flying: true, facing: Math.cos(a) >= 0 ? 1 : -1, peck: false };
  }
  return { x, y, alt: 0, flying: false, facing, peck: Math.sin(seconds * 0.9 + k * 2) > 0.7 };
}
function drawEgret(c: CanvasRenderingContext2D, k: number, d: DrawCtx, flyingLayer: boolean): void {
  const st = egretState(k, d.seconds);
  if (st.flying !== flyingLayer) return;
  const x = Math.round(st.x * T);
  const y = Math.round(st.y * T);
  const f = st.facing;
  if (st.flying) {
    blob(c, x, y + 2, 6, 1.5, 'rgba(0,0,0,0.18)');
    const by = y - Math.round(st.alt * T) - 10;
    const flap = Math.sin(d.seconds * 9 + k);
    px(c, '#f6f6f2', x - 4, by, 9, 3);
    c.fillStyle = '#ffffff';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 2, by + 1);
      c.lineTo(x + s * 11, by - 5 * flap);
      c.lineTo(x + s * 6, by + 2);
      c.closePath();
      c.fill();
    }
    px(c, '#f6f6f2', x + f * 5 - (f < 0 ? 2 : 0), by - 1, 3, 2);
    px(c, '#e8c43a', x + f * 8 - (f < 0 ? 2 : 0), by, 3, 1);
    px(c, '#2a2a2a', x - f * 6 - 1, by + 2, 3, 1);
    return;
  }
  // 腳邊的倒影／水漬
  blob(c, x, y + 1, 5, 1.2, 'rgba(255,255,255,0.18)');
  px(c, '#2a2a2a', x - 1, y - 6, 1, 7);
  px(c, '#2a2a2a', x + 1, y - 6, 1, 7);
  blob(c, x, y - 9, 5, 3, '#f6f6f2');
  px(c, '#d8d8d0', x - f * 5 - 1, y - 8, 3, 2);
  if (st.peck) {
    px(c, '#f6f6f2', x + f * 4, y - 9, 2, 5);
    px(c, '#f6f6f2', x + f * 5, y - 5, 3, 2);
    px(c, '#e8c43a', x + f * 7 + (f < 0 ? -1 : 1), y - 3, 2, 3);
  } else {
    px(c, '#f6f6f2', x + f * 3, y - 14, 2, 5);
    px(c, '#f6f6f2', x + f * 4, y - 17, 2, 3);
    px(c, '#f6f6f2', x + f * 4, y - 19, 3, 2);
    px(c, '#2a2a2a', x + f * 5, y - 19, 1, 1);
    px(c, '#e8c43a', x + f * 6 + (f < 0 ? -2 : 1), y - 18, 3, 1);
  }
}
// 小水鳥：一群 5 隻，在水邊跟著浪前前後後小跑
const PLOVERS = [
  { y: 20.6, off: 3 },
  { y: 29.4, off: 11 },
  { y: 8.8, off: 7 },
];
function drawPlovers(c: CanvasRenderingContext2D, d: DrawCtx): void {
  PLOVERS.forEach((g, gi) => {
    for (let k = 0; k < 5; k += 1) {
      const y = g.y + ((k * 0.37) % 1.2) - 0.4;
      const run = Math.sin((d.seconds + g.off) * 0.8 + k * 0.4);
      const x = edgeX(y, d.seconds) + 0.6 + (k % 3) * 0.35 + run * 0.8;
      const bx = Math.round(x * T);
      const by = Math.round(y * T);
      const dir = Math.cos((d.seconds + g.off) * 0.8 + k * 0.4) > 0 ? 1 : -1;
      const step = Math.floor(d.seconds * 10 + k + gi) % 2;
      px(c, '#2a2420', bx - 1 + step, by - 2, 1, 2);
      px(c, '#2a2420', bx + 1 - step, by - 2, 1, 2);
      px(c, '#8a7458', bx - 3, by - 6, 6, 3);
      px(c, '#f2eee4', bx - 2, by - 4, 5, 2);
      px(c, '#8a7458', bx + dir * 2, by - 8, 3, 2);
      px(c, '#1a1a1a', bx + dir * 4 + (dir < 0 ? -1 : 0), by - 7, 2, 1);
    }
  });
}
// 天上飛過的一群鳥（剪影）
function drawFlock(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cycle = 46;
  const t = d.seconds % cycle;
  if (t > 26) return;
  const x0 = W + 40 - t * 40;
  const y0 = 2.4 * T + Math.sin(t * 0.4) * 6;
  for (let k = 0; k < 7; k += 1) {
    const row = Math.floor((k + 1) / 2);
    const side = k % 2 ? 1 : -1;
    const x = Math.round(x0 + row * 9);
    const y = Math.round(y0 + side * row * 4);
    const flap = Math.sin(d.seconds * 8 + k) > 0;
    const col = d.night ? '#c8cce0' : '#3a3440';
    px(c, col, x - 3, y + (flap ? -1 : 1), 3, 1);
    px(c, col, x, y, 1, 1);
    px(c, col, x + 1, y + (flap ? -1 : 1), 3, 1);
  }
}

// ═══════════════════ 木棧道、看夕陽的平台（畫在潮水上面） ═══════════════════
const PLANK = ['#b88a58', '#ad7f4e', '#c29464', '#b3845a'];
function deckSprite(): HTMLCanvasElement {
  const x0 = GM.deck.x0 * T;
  const x1 = GM.walk.x1 * T;
  const y0 = GM.deck.y0 * T;
  const y1 = GM.deck.y1 * T;
  const w = x1 - x0;
  const h = y1 - y0 + 12;
  return cached('gaomei-deck', w, h, (c) => {
    const rand = seeded(7601);
    const area = (ax0: number, ay0: number, ax1: number, ay1: number) => {
      const X0 = ax0 * T - x0;
      const Y0 = ay0 * T - y0;
      const X1 = ax1 * T - x0;
      const Y1 = ay1 * T - y0;
      // 側面（看得到的南緣）、木樁
      px(c, '#5a3c22', X0, Y1, X1 - X0, 4);
      for (let x = X0 + 6; x < X1; x += 24) {
        px(c, '#4a3220', x, Y1, 4, 11);
        px(c, '#6a4a2e', x, Y1, 1, 11);
      }
      // 一片片南北向的木板（板縫、釘子、深淺）
      for (let x = X0, k = 0; x < X1; x += 4, k += 1) {
        px(c, pick(PLANK, rand()), x, Y0, 3, Y1 - Y0);
        px(c, '#7a5432', x + 3, Y0, 1, Y1 - Y0);
        if (rand() < 0.3) px(c, 'rgba(255,240,210,0.25)', x, Y0 + Math.floor(rand() * (Y1 - Y0 - 6)), 3, 4 + Math.floor(rand() * 8));
        px(c, '#5e4028', x + 1, Y0 + 3, 1, 1);
        px(c, '#5e4028', x + 1, Y1 - 4, 1, 1);
        if (Y1 - Y0 > 60) px(c, '#5e4028', x + 1, Math.round((Y0 + Y1) / 2), 1, 1);
      }
      px(c, 'rgba(255,240,210,0.3)', X0, Y0, X1 - X0, 1);
    };
    area(GM.walk.x0 - 0.2, GM.walk.y0, GM.walk.x1, GM.walk.y1);
    area(GM.deck.x0, GM.deck.y0, GM.deck.x1, GM.deck.y1);
  });
}
function drawDeck(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = deckSprite();
  blit(c, s, GM.deck.x0 * T, GM.deck.y1 * T + 12);
  // 木樁旁的水紋（漲潮時）
  for (let x = GM.deck.x0 * T + 6; x < GM.walk.x1 * T; x += 24) {
    const yb = (x < GM.deck.x1 * T ? GM.deck.y1 : GM.walk.y1) * T + 11;
    if (!underWater(x / T, yb / T, d.seconds)) continue;
    const rp = (d.seconds * 0.7 + x * 0.01) % 1;
    c.strokeStyle = `rgba(255,255,255,${(0.5 * (1 - rp)).toFixed(2)})`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(x + 2, yb, 3 + rp * 5, 1 + rp, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

// 欄杆：一根根木柱＋兩條橫木；北邊（人走在前面）、南邊（擋在人前面）、平台西邊（南北向）
function railH(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  const X0 = Math.round(x0 * T);
  const X1 = Math.round(x1 * T);
  const by = Math.round(y * T);
  for (let x = X0; x <= X1 - 2; x += 16) {
    px(c, '#5a3c22', x, by - 12, 3, 13);
    px(c, '#8a5f38', x, by - 12, 1, 13);
  }
  px(c, '#6a4628', X1 - 3, by - 12, 3, 13);
  px(c, '#8f6440', X0, by - 13, X1 - X0, 3);
  px(c, '#b48656', X0, by - 13, X1 - X0, 1);
  px(c, '#7a5432', X0, by - 7, X1 - X0, 2);
}
function railV(c: CanvasRenderingContext2D, x: number, y0: number, y1: number): void {
  const X = Math.round(x * T);
  const Y0 = Math.round(y0 * T);
  const Y1 = Math.round(y1 * T);
  px(c, '#7a5432', X, Y0 - 13, 3, Y1 - Y0);
  px(c, '#b48656', X, Y0 - 13, 1, Y1 - Y0);
  for (let y = Y0; y <= Y1; y += 16) {
    px(c, '#5a3c22', X, y - 12, 3, 13);
    px(c, '#8a5f38', X, y - 12, 1, 13);
  }
}
// 棧道上的矮燈柱（晚上亮）
const BOLLARDS = [15, 20, 25, 30, 35];
const DECK_LAMPS: [number, number][] = [
  [GM.deck.x0 + 0.2, GM.deck.y0 + 0.1],
  [GM.deck.x1 - 0.4, GM.deck.y0 + 0.1],
];
function drawBollard(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, '#3a3028', cx - 2, by - 16, 5, 16);
  px(c, '#5a4a3a', cx - 2, by - 16, 1, 16);
  px(c, night ? '#fff0b0' : '#d8d0b8', cx - 2, by - 13, 5, 3);
  px(c, '#2a221c', cx - 3, by - 18, 7, 2);
}
function drawDeckLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, '#3a3028', cx, by - 34, 3, 34);
  px(c, '#5a4a3a', cx, by - 34, 1, 34);
  px(c, '#2a221c', cx - 3, by - 40, 9, 3);
  px(c, night ? '#fff0b0' : '#e8e0c8', cx - 2, by - 37, 7, 4);
  px(c, '#2a221c', cx - 2, by - 33, 7, 1);
}
function drawNorthRail(c: CanvasRenderingContext2D, d: DrawCtx): void {
  railH(c, GM.deck.x0, GM.deck.x1, GM.deck.y0 + 0.1);
  railH(c, GM.deck.x1, GM.walk.x1, GM.walk.y0 + 0.1);
  railV(c, GM.deck.x1 - 0.1, GM.deck.y0 + 0.1, GM.walk.y0 + 0.1);
  for (const x of BOLLARDS) drawBollard(c, x, GM.walk.y0 + 0.15, d.night);
  for (const [x, y] of DECK_LAMPS) drawDeckLamp(c, x, y, d.night);
  // 平台上的解說牌（雲林莞草、招潮蟹的圖）
  const bx = Math.round(8.8 * T);
  const by = Math.round((GM.deck.y0 + 0.15) * T);
  px(c, '#4a3220', bx - 12, by - 10, 2, 10);
  px(c, '#4a3220', bx + 10, by - 10, 2, 10);
  px(c, '#6a4628', bx - 14, by - 26, 28, 17);
  px(c, '#f2ecd8', bx - 12, by - 24, 24, 13);
  px(c, '#5f9140', bx - 10, by - 18, 1, 5);
  px(c, '#6fa24a', bx - 8, by - 19, 1, 6);
  px(c, '#5f9140', bx - 6, by - 17, 1, 4);
  px(c, '#4a5a70', bx + 2, by - 16, 5, 3);
  px(c, '#f08a3a', bx + 7, by - 19, 3, 2);
  text(c, '高美濕地', bx, by - 21, '#3a5a2a', `700 4px ${FONT_TC}`);
}
function drawSouthRail(c: CanvasRenderingContext2D, part: 'deck' | 'walk'): void {
  if (part === 'deck') railH(c, GM.deck.x0, GM.deck.x1, GM.deck.y1);
  else railH(c, GM.deck.x1, GM.walk.x1, GM.walk.y1);
}
function drawWestRail(c: CanvasRenderingContext2D): void {
  railV(c, GM.deck.x0, GM.deck.y0 + 0.1, GM.deck.y1);
}
function drawEastStub(c: CanvasRenderingContext2D): void {
  railV(c, GM.deck.x1 - 0.1, GM.walk.y1, GM.deck.y1);
}

// 平台、棧道上拍照的遊客（固定站著，手機舉高，偶爾閃一下）
const PHOTOGS: { x: number; y: number; facing: 'left' | 'up'; hair: number; shirt: number; body: number; kind: 'phone' | 'tripod' | 'selfie' }[] = [
  { x: 5.6, y: 17.7, facing: 'left', hair: 1, shirt: 2, body: 0, kind: 'phone' },
  { x: 5.6, y: 19.9, facing: 'left', hair: 3, shirt: 5, body: 1, kind: 'tripod' },
  { x: 22.6, y: 17.5, facing: 'up', hair: 2, shirt: 1, body: 0, kind: 'selfie' },
  { x: 23.6, y: 17.5, facing: 'up', hair: 4, shirt: 6, body: 1, kind: 'phone' },
];
function drawPhotog(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const p = PHOTOGS[k];
  if (!p) return;
  const x = Math.round(p.x * T);
  const y = Math.round(p.y * T);
  px(c, 'rgba(0,0,0,0.25)', x - 5, y + 3, 10, 2);
  if (p.kind === 'tripod') {
    // 三腳架＋相機（在人的西邊）
    c.strokeStyle = '#2a2a30';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x - 11, y - 14);
    c.lineTo(x - 15, y + 3);
    c.moveTo(x - 11, y - 14);
    c.lineTo(x - 8, y + 3);
    c.moveTo(x - 11, y - 14);
    c.lineTo(x - 11, y + 4);
    c.stroke();
    px(c, '#1e1e24', x - 15, y - 19, 7, 5);
    px(c, '#5a5a66', x - 17, y - 18, 2, 3);
  }
  const fr = getAvatarFrame(lookColors(p.hair, p.shirt, { body: p.body }), p.facing, 'idle');
  c.drawImage(fr, x - fr.width / 2, y + 5 - fr.height);
  const flash = (d.seconds * 0.5 + k * 0.37) % 1 < 0.04;
  if (p.kind === 'phone' || p.kind === 'selfie') {
    const hx = p.facing === 'left' ? x - 8 : x + (p.kind === 'selfie' ? -1 : 2);
    const hy = p.facing === 'left' ? y - 14 : y - 24;
    px(c, '#1a1a22', hx, hy, p.facing === 'left' ? 2 : 4, p.facing === 'left' ? 5 : 6);
    px(c, p.facing === 'left' ? '#1a1a22' : '#9ac4e8', hx + 1, hy + 1, p.facing === 'left' ? 1 : 2, p.facing === 'left' ? 3 : 4);
    if (flash) glow(c, hx + 1, hy + 2, 10, '255,255,255', 0.9);
  } else if (flash) glow(c, x - 17, y - 17, 10, '255,255,255', 0.9);
}

// ═══════════════════ 海堤上的路燈 ═══════════════════
const DIKE_LAMPS: [number, number][] = [
  [40.9, 7.6],
  [40.9, 15.6],
  [40.9, 23.4],
  [40.9, 31.4],
];
const PLAZA_LAMPS: [number, number][] = [
  [42.4, 27.6],
  [55.4, 27.6],
  [49.4, 32],
];

// ═══════════════════ 高美燈塔：紅白橫條紋的八角塔、陽台、燈室、紅色圓頂；影子往東；晚上光束會轉 ═══════════════════
const LH_H = 104;
function lighthouseSprite(night: boolean): HTMLCanvasElement {
  const w = 60;
  const h = LH_H + 30;
  return cached(`gaomei-lh-${night ? 1 : 0}`, w, h, (c) => {
    const cx = w / 2;
    const by = h - 2;
    // 基座（兩層水泥台）＋門
    px(c, '#a8a398', cx - 18, by - 8, 36, 8);
    px(c, '#cfcabe', cx - 18, by - 8, 36, 2);
    px(c, '#bab5a9', cx - 14, by - 14, 28, 6);
    px(c, '#ddd8cc', cx - 14, by - 14, 28, 1);
    const top = by - 14 - LH_H + 30;
    // 塔身：往上漸細，6 段紅白
    const bands = 7;
    for (let y = by - 14; y > top; y -= 1) {
      const u = (by - 14 - y) / (by - 14 - top);
      const half = Math.round(11 - u * 4);
      const band = Math.floor(u * bands);
      const red = band % 2 === 0;
      px(c, red ? '#c8352b' : '#f3efe6', cx - half, y, half * 2, 1);
      px(c, red ? '#e0584a' : '#ffffff', cx - half + 2, y, 2, 1);
      px(c, red ? '#9a2620' : '#cfc8ba', cx + half - 4, y, 4, 1);
      px(c, red ? '#7e1e1a' : '#b5ae9f', cx + half - 1, y, 1, 1);
    }
    // 小窗
    for (const wy of [by - 36, by - 62]) {
      px(c, '#2a2f38', cx - 2, wy, 4, 6);
      px(c, '#5a6070', cx - 2, wy, 4, 1);
    }
    px(c, '#3a2e26', cx - 4, by - 24, 8, 10);
    px(c, '#5a4a3a', cx - 4, by - 24, 8, 1);
    // 陽台（欄杆）
    const gy = top - 2;
    px(c, '#2f3540', cx - 12, gy, 24, 3);
    for (let x = cx - 11; x < cx + 12; x += 3) px(c, '#2f3540', x, gy - 5, 1, 5);
    px(c, '#2f3540', cx - 12, gy - 6, 24, 1);
    // 燈室（玻璃）、圓頂
    px(c, '#2f3540', cx - 6, gy - 16, 12, 11);
    px(c, night ? '#fff2b0' : '#bcd6e4', cx - 5, gy - 15, 10, 9);
    px(c, night ? '#ffffff' : '#e6f2f8', cx - 4, gy - 14, 2, 7);
    px(c, '#2f3540', cx - 1, gy - 15, 1, 9);
    c.fillStyle = '#c8352b';
    c.beginPath();
    c.moveTo(cx - 8, gy - 16);
    c.quadraticCurveTo(cx, gy - 27, cx + 8, gy - 16);
    c.closePath();
    c.fill();
    px(c, '#e0584a', cx - 4, gy - 21, 3, 2);
    px(c, '#2f3540', cx, gy - 29, 1, 4);
    blob(c, cx + 0.5, gy - 29, 1.5, 1.5, '#2f3540');
  });
}
function drawLighthouse(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(GM.lighthouse.x * T);
  const by = Math.round(GM.lighthouse.line * T);
  // 影子：夕陽在西邊，影子往東斜斜拉長
  c.fillStyle = 'rgba(30,36,24,0.22)';
  c.beginPath();
  c.moveTo(cx + 6, by - 2);
  c.lineTo(cx + 78, by - 12);
  c.lineTo(cx + 80, by - 4);
  c.lineTo(cx + 6, by + 4);
  c.closePath();
  c.fill();
  const s = lighthouseSprite(d.night);
  blit(c, s, cx - 30, by + 2);
  if (d.night) {
    // 光束：繞著燈室轉，往外一顆顆越來越淡的光
    const lx = cx;
    const ly = by - LH_H - 4;
    const a = d.seconds * 0.9;
    const dx = Math.cos(a);
    const dy = Math.sin(a) * 0.35;
    for (let k = 1; k <= 9; k += 1) lights.push({ x: lx + dx * k * 22, y: ly + dy * k * 22, r: 8 + k * 3.2, color: `rgba(255, 244, 200, ${(0.55 - k * 0.05).toFixed(2)})` });
    lights.push({ x: lx, y: ly, r: 30, color: 'rgba(255, 244, 200, 0.8)' });
  }
}

// ═══════════════════ 東邊的建築、樹、招牌 ═══════════════════
// 木麻黃（海邊的防風林）：細高、針狀的葉子一串串垂下來
function drawCasuarina(c: CanvasRenderingContext2D, x: number, y: number, seconds: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 3);
  px(c, '#5c4330', cx - 1, by - 34, 3, 34);
  px(c, '#7a5a40', cx - 1, by - 34, 1, 34);
  const sway = Math.round(Math.sin(seconds * 0.9 + x) * 1);
  const layers: [number, number, string][] = [
    [-44, 6, '#3f6440'],
    [-38, 9, '#476e46'],
    [-30, 11, '#3f6440'],
    [-22, 12, '#4f7a4c'],
  ];
  for (const [dy, half, col] of layers) {
    for (let k = -half; k <= half; k += 2) {
      const len = 6 + ((k + half) % 5);
      px(c, col, cx + k + sway, by + dy, 1, len);
      if ((k + half) % 4 === 0) px(c, '#5f8a56', cx + k + sway, by + dy + len - 1, 1, 1);
    }
  }
}
const CASUARINAS: [number, number][] = [
  [42.4, 9.4],
  [43.8, 7.6],
  [55.2, 15.4],
  [41.9, 36.4],
];

// 遊客服務站（附廁所）：木作外牆、灰瓦斜屋頂、招牌、男女廁標誌
function hutSprite(night: boolean): HTMLCanvasElement {
  const w = (GM.hut.x1 - GM.hut.x0) * T + 8;
  const h = 64;
  return cached(`gaomei-hut-${night ? 1 : 0}`, w, h, (c) => {
    const x0 = 4;
    const x1 = w - 4;
    const by = h - 1;
    px(c, 'rgba(0,0,0,0.2)', x0 - 2, by - 2, x1 - x0 + 6, 3);
    // 牆（直條木板）
    px(c, '#e6dcc8', x0, by - 34, x1 - x0, 34);
    for (let x = x0; x < x1; x += 5) px(c, '#d2c6ae', x, by - 34, 1, 34);
    px(c, '#9a8a70', x0, by - 3, x1 - x0, 3);
    // 屋頂
    c.fillStyle = '#5a6470';
    c.beginPath();
    c.moveTo(x0 - 4, by - 33);
    c.lineTo(x0 + 8, by - 52);
    c.lineTo(x1 - 8, by - 52);
    c.lineTo(x1 + 4, by - 33);
    c.closePath();
    c.fill();
    for (let y = by - 50; y < by - 33; y += 4) px(c, '#4a535e', x0, y, x1 - x0, 1);
    px(c, '#7a8490', x0 + 8, by - 52, x1 - x0 - 16, 2);
    // 招牌
    px(c, '#2f5a3a', x0 + 10, by - 32, x1 - x0 - 20, 9);
    text(c, '遊客服務站', (x0 + x1) / 2, by - 27.5, '#f4ecd0', `700 6px ${FONT_TC}`);
    // 窗、門、廁所
    const win = night ? '#ffe7a0' : '#7fa6bf';
    px(c, win, x0 + 6, by - 20, 14, 10);
    px(c, '#ffffff', x0 + 6, by - 20, 14, 1);
    px(c, '#6a5a44', x0 + 12, by - 20, 1, 10);
    px(c, '#5a4a38', x0 + 26, by - 22, 12, 19);
    px(c, night ? '#ffe7a0' : '#8fb0c4', x0 + 28, by - 20, 8, 6);
    px(c, '#2f6ab0', x1 - 26, by - 21, 8, 8);
    px(c, '#c84a4a', x1 - 14, by - 21, 8, 8);
    for (const [ix, col] of [
      [x1 - 22, '#ffffff'],
      [x1 - 10, '#ffffff'],
    ] as const) {
      px(c, col, ix - 1, by - 20, 2, 2);
      px(c, col, ix - 1, by - 17, 2, 3);
    }
    px(c, '#4a3a2c', x1 - 26, by - 12, 8, 9);
    px(c, '#4a3a2c', x1 - 14, by - 12, 8, 9);
  });
}
function drawHut(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, hutSprite(d.night), GM.hut.x0 * T - 4, GM.hut.line * T);
}

// 入口牌：木框＋「高美濕地」大字、夕陽和風車的圖
function signSprite(): HTMLCanvasElement {
  return cached('gaomei-sign', 76, 46, (c) => {
    const by = 45;
    px(c, 'rgba(0,0,0,0.22)', 4, by - 2, 68, 3);
    px(c, '#5a3c22', 8, by - 30, 5, 30);
    px(c, '#5a3c22', 63, by - 30, 5, 30);
    px(c, '#7a5432', 8, by - 30, 1, 30);
    px(c, '#6a4628', 2, by - 42, 72, 26);
    px(c, '#f4ead2', 5, by - 39, 66, 20);
    // 小小的夕陽、海、風車
    const g = c.createLinearGradient(0, by - 39, 0, by - 19);
    g.addColorStop(0, '#fbd8b0');
    g.addColorStop(1, '#f3a46e');
    c.fillStyle = g;
    c.fillRect(5, by - 39, 18, 20);
    blob(c, 14, by - 26, 4, 4, '#fff0c0');
    px(c, '#5f7fa4', 5, by - 23, 18, 4);
    px(c, '#ffffff', 19, by - 35, 1, 12);
    px(c, '#ffffff', 16, by - 35, 7, 1);
    px(c, '#ffffff', 19, by - 38, 1, 6);
    text(c, '高美濕地', 47, by - 32, '#2f4a6a', `900 10px ${FONT_TC}`);
    text(c, 'GAOMEI WETLANDS', 47, by - 23, '#8a5a32', `700 4px ${FONT_TC}`);
    px(c, '#8f6440', 2, by - 43, 72, 2);
  });
}
function drawSign(c: CanvasRenderingContext2D): void {
  blit(c, signSprite(), GM.sign.x * T - 38, GM.sign.line * T + 1);
}

// 攤販區：攤車上掛的旗子（招牌字）、一排塑膠桌椅＋陽傘
function drawStall(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const s = STALLS[k];
  if (!s) return;
  const rice = s.kind === 'rice';
  drawFoodCart(c, s.x, GM.stallY, rice ? '筒仔米糕' : '芋頭酥', rice ? '#b8452a' : '#7b4fb0', rice ? ['#6b4226', '#f2e3c0', '#6b4226', '#c98a4a'] : ['#c8a0e0', '#f6e7c8', '#b58ad8', '#f6e7c8'], d.seconds, 30 + k * 3);
  // 旁邊立著的直立旗
  const fx = Math.round((s.x + 1.55) * T);
  const by = Math.round(GM.stallY * T);
  px(c, '#6a6e78', fx, by - 44, 1, 44);
  const wave = Math.round(Math.sin(d.seconds * 2 + k) * 1);
  px(c, rice ? '#c8352b' : '#7b4fb0', fx + 1, by - 43 + wave, 7, 26);
  px(c, '#ffffff', fx + 1, by - 43 + wave, 7, 1);
  const words = rice ? ['米', '糕'] : ['芋', '酥'];
  words.forEach((wd, i) => text(c, wd, fx + 4.5, by - 37 + i * 9 + wave, '#fff6d8', `900 6px ${FONT_TC}`));
}
function drawTable(c: CanvasRenderingContext2D, x: number): void {
  const ty = TABLE_SEAT_Y - 0.8;
  drawMarketTable(c, x, ty);
  // 陽傘
  const cx = Math.round(x * T);
  const by = Math.round(ty * T);
  px(c, '#e8e4da', cx, by - 40, 1, 31);
  const col = ['#2f8a8a', '#e07a3a', '#2f6ab0'][TABLE_SEAT_X.indexOf(x) % 3] ?? '#2f8a8a';
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(cx - 20, by - 34);
  c.quadraticCurveTo(cx, by - 50, cx + 21, by - 34);
  c.closePath();
  c.fill();
  for (let k = -16; k <= 16; k += 8) px(c, 'rgba(255,255,255,0.5)', cx + k, by - 36 - Math.round((1 - (k / 20) ** 2) * 8), 1, Math.round((1 - (k / 20) ** 2) * 8) + 2);
  px(c, 'rgba(0,0,0,0.12)', cx - 20, by - 34, 41, 1);
}

// 停車場：停好的車、機車；P 牌
const PARKED: { x: number; col: string }[] = [
  { x: 43.1, col: '#e8ecf0' },
  { x: 44.8, col: '#c8352b' },
  { x: 48.2, col: '#3a5a8a' },
];
function drawParkedCar(c: CanvasRenderingContext2D, x: number, col: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(35.8 * T);
  const w2 = 10;
  px(c, 'rgba(0,0,0,0.3)', cx - w2, by - 1, w2 * 2, 3);
  px(c, col, cx - w2 + 1, by - 34, w2 * 2 - 2, 16);
  px(c, '#4a6a82', cx - w2 + 3, by - 32, w2 * 2 - 6, 5);
  px(c, 'rgba(255,255,255,0.35)', cx - w2 + 1, by - 34, w2 * 2 - 2, 1);
  px(c, col, cx - w2, by - 18, w2 * 2, 15);
  px(c, '#4a6a82', cx - w2 + 2, by - 17, w2 * 2 - 4, 5);
  px(c, '#e23a2a', cx - w2 + 1, by - 9, 3, 2);
  px(c, '#e23a2a', cx + w2 - 4, by - 9, 3, 2);
  px(c, '#f2f2f2', cx - 3, by - 8, 6, 2);
  px(c, '#15171f', cx - w2 + 1, by - 3, 4, 3);
  px(c, '#15171f', cx + w2 - 5, by - 3, 4, 3);
}
function drawParkingSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(42.5 * T);
  const by = Math.round(32.5 * T);
  px(c, '#6a6e78', cx, by - 26, 2, 26);
  px(c, '#1f5fa8', cx - 5, by - 34, 12, 12);
  px(c, '#ffffff', cx - 5, by - 34, 12, 1);
  text(c, 'P', cx + 1, by - 27.5, '#ffffff', `900 9px ${FONT_TC}`);
}

// 客運站：候車亭（藍色頂棚、長椅、路線圖）＋站牌
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(GM.busStop.x * T);
  const by = Math.round(GM.busStop.line * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 30, by - 1, 60, 3);
  px(c, '#7a8a96', cx - 28, by - 36, 2, 36);
  px(c, '#7a8a96', cx + 26, by - 36, 2, 36);
  px(c, 'rgba(190,220,240,0.45)', cx - 26, by - 30, 52, 22);
  px(c, '#e8f2f8', cx - 26, by - 30, 52, 1);
  px(c, '#1f5fa8', cx - 32, by - 42, 64, 6);
  px(c, '#3a7ac8', cx - 32, by - 42, 64, 1);
  text(c, '高美濕地', cx, by - 39, '#ffffff', `700 5px ${FONT_TC}`);
  // 長椅
  px(c, '#9a7a52', cx - 18, by - 10, 36, 3);
  px(c, '#5a5e66', cx - 16, by - 7, 2, 7);
  px(c, '#5a5e66', cx + 14, by - 7, 2, 7);
  // 路線圖
  px(c, '#f4f4f0', cx - 22, by - 27, 14, 14);
  for (let k = 0; k < 4; k += 1) px(c, ['#c8352b', '#2a8a4a', '#1f5fa8', '#e0a030'][k] ?? '#999', cx - 20, by - 25 + k * 3, 10, 1);
  // 站牌
  const sx = cx + 34;
  px(c, '#6a6e78', sx, by - 40, 2, 40);
  px(c, '#2a8a4a', sx - 6, by - 48, 14, 10);
  px(c, '#ffffff', sx - 4, by - 46, 10, 1);
  text(c, '站', sx + 1, by - 42, '#ffffff', `900 6px ${FONT_TC}`);
  if (d.night) px(c, '#fff6c8', cx - 26, by - 35, 52, 1);
}

// ═══════════════════ 公車：從東邊開進來，在站前停一下，再往西、轉南開走 ═══════════════════
type Pt = [number, number];
const BUS_ROUTE: Pt[] = [
  [62, 38.9],
  [52.4, 38.9],
  [44.6, 38.9],
  [44.6, 45],
];
const BUS_CYCLE = 64;
const BUS_SPEED = 3;
const BUS_STOP_AT = (62 - 52.4) / BUS_SPEED;
const BUS_DWELL = 14;
function busNow(seconds: number): { x: number; y: number; dx: number; dy: number } | null {
  const t = ((seconds % BUS_CYCLE) + BUS_CYCLE) % BUS_CYCLE;
  let dist: number;
  if (t < BUS_STOP_AT) dist = t * BUS_SPEED;
  else if (t < BUS_STOP_AT + BUS_DWELL) dist = BUS_STOP_AT * BUS_SPEED;
  else dist = (t - BUS_DWELL) * BUS_SPEED;
  let left = dist;
  for (let k = 1; k < BUS_ROUTE.length; k += 1) {
    const a = BUS_ROUTE[k - 1] ?? [0, 0];
    const b = BUS_ROUTE[k] ?? a;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= len) {
      const u = left / Math.max(0.01, len);
      return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
    }
    left -= len;
  }
  return null;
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
    // 側面（往西開，車頭在左）：白色車身、綠色腰帶、跑馬燈寫目的地
    const len = 86;
    const x0 = x - len / 2;
    px(c, 'rgba(0,0,0,0.3)', x0, by - 1, len, 4);
    px(c, '#f4f6f8', x0, by - 32, len, 28);
    px(c, '#d6dae2', x0, by - 33, len, 2);
    px(c, '#2a9a5a', x0, by - 12, len, 5);
    px(c, '#f0a030', x0, by - 7, len, 2);
    for (let k = 0; k < 7; k += 1) px(c, d.night ? '#fff0c0' : '#4a6a82', x0 + 16 + k * 10, by - 28, 8, 11);
    px(c, d.night ? '#fff0c0' : '#4a6a82', x0 + 1, by - 29, 10, 17);
    // 前門（停站時打開）
    const open = Math.abs(p.x - 52.4) < 0.05;
    px(c, open ? '#2a2f38' : '#9aa8b4', x0 + 12, by - 27, 6, 22);
    px(c, '#15171f', x0 + 3, by - 32, 30, 5);
    text(c, '高美濕地', x0 + 18, by - 29.5, '#ffb030', `700 4px ${FONT_TC}`);
    px(c, '#15171f', x0 + 14, by - 5, 11, 6);
    px(c, '#15171f', x0 + len - 22, by - 5, 11, 6);
    px(c, '#8a8e96', x0 + 17, by - 3, 4, 2);
    px(c, '#8a8e96', x0 + len - 19, by - 3, 4, 2);
    px(c, '#fff6c0', x0, by - 10, 2, 3);
    px(c, '#e23a2a', x0 + len - 2, by - 10, 2, 3);
    if (open && Math.floor(d.seconds * 2) % 2 === 0) px(c, '#ffb030', x0 - 1, by - 14, 2, 2);
    if (d.night) lights.push({ x: x0 - 14, y: by - 8, r: 38, color: 'rgba(255, 245, 200, 0.5)' });
  } else {
    // 往南開走（看到車頭）
    const w2 = 15;
    const roof = 40;
    px(c, 'rgba(0,0,0,0.3)', x - w2, by - 1, w2 * 2, 4);
    px(c, '#e8ebef', x - w2, by - 30 - roof, w2 * 2, roof);
    px(c, '#2a9a5a', x - w2 + 3, by - 30 - roof + 4, 3, roof - 8);
    px(c, '#2a9a5a', x + w2 - 6, by - 30 - roof + 4, 3, roof - 8);
    px(c, '#c9ced6', x - 5, by - 30 - roof + 8, 10, 8);
    px(c, '#f4f6f8', x - w2, by - 30, w2 * 2, 28);
    px(c, '#15171f', x - w2 + 2, by - 29, w2 * 2 - 4, 4);
    text(c, '高美濕地', x, by - 27, '#ffb030', `700 4px ${FONT_TC}`);
    px(c, d.night ? '#fff0c0' : '#4a6a82', x - w2 + 2, by - 24, w2 * 2 - 4, 11);
    px(c, '#2a9a5a', x - w2, by - 12, w2 * 2, 3);
    px(c, '#fff6c0', x - w2 + 1, by - 8, 4, 3);
    px(c, '#fff6c0', x + w2 - 5, by - 8, 4, 3);
    px(c, '#15171f', x - w2 + 1, by - 3, 6, 4);
    px(c, '#15171f', x + w2 - 7, by - 3, 6, 4);
    if (d.night) lights.push({ x, y: by + 10, r: 34, color: 'rgba(255, 245, 200, 0.5)' });
  }
  c.restore();
}

// ═══════════════════ 座位 ═══════════════════
// 側面的長椅（面西坐）：座板南北向、椅背立在東邊
function drawSideBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const top = Math.round(y * T) - 12;
  const len = 22;
  px(c, 'rgba(0,0,0,0.22)', cx - 6, top + 3, 16, len);
  px(c, '#3a3d45', cx - 6, top + len - 2, 2, 4);
  px(c, '#3a3d45', cx + 3, top + len - 2, 2, 4);
  px(c, '#8a5a32', cx - 7, top, 12, len);
  for (let xx = cx - 7; xx < cx + 5; xx += 3) px(c, '#a8703f', xx, top, 1, len);
  px(c, '#6a4428', cx - 7, top + len - 2, 12, 2);
  px(c, '#3a3d45', cx + 6, top - 8, 2, len + 8);
  px(c, '#8a5a32', cx + 5, top - 10, 4, len + 4);
  px(c, '#b5804a', cx + 5, top - 10, 1, len + 4);
  px(c, '#6a4428', cx + 8, top - 10, 1, len + 4);
  for (const yy of [top - 1, top + len - 4]) {
    px(c, '#2a2d35', cx - 7, yy, 15, 2);
    px(c, '#4a4d55', cx - 7, yy, 15, 1);
  }
}
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = GAOMEI_SEATS[i];
  if (!s) return;
  if (i < 7) drawSideBench(c, s.x, s.y);
  else if (i < 9) drawBench(c, s.x, s.y + 0.15, 1.7);
  else drawStool(c, s.x, s.y + 0.2, '#2f8a8a');
}

// ═══════════════════ 燈 ═══════════════════
const lights: CityDef['lights'] = [
  ...BOLLARDS.map((x) => ({ x: x * T, y: GM.walk.y0 * T - 9, r: 26, color: 'rgba(255, 214, 150, 0.55)' })),
  ...DECK_LAMPS.map(([x, y]) => ({ x: x * T + 2, y: y * T - 36, r: 48, color: 'rgba(255, 214, 150, 0.55)' })),
  ...DIKE_LAMPS.map(([x, y]) => ({ x: x * T + 5, y: y * T - 26, r: 44 })),
  ...PLAZA_LAMPS.map(([x, y]) => ({ x: x * T + 5, y: y * T - 26, r: 48 })),
  ...STALLS.map((s) => ({ x: s.x * T, y: GM.stallY * T - 16, r: 44, color: 'rgba(255, 220, 150, 0.5)' })),
  { x: (GM.hut.x0 + 1) * T, y: GM.hut.line * T - 16, r: 30, color: 'rgba(255, 225, 160, 0.5)' },
  { x: GM.busStop.x * T, y: GM.busStop.line * T - 30, r: 40, color: 'rgba(220, 235, 255, 0.45)' },
  { x: MOON.x, y: MOON.y, r: 40, color: 'rgba(230, 230, 255, 0.3)' },
];
const staticLights = lights.length;

// ═══════════════════ props ═══════════════════
const props: CityProp[] = [
  { y: -300, draw: (c, d) => drawOutside(c, d) },
  { y: -290, draw: (c, d) => drawSkyIn(c, d) },
  { y: -280, draw: (c, d) => drawFlock(c, d) },
  { y: -270, draw: (c, d) => drawTurbines(c, d) },
  { y: -200, draw: (c, d) => drawTide(c, d) },
  { y: -195, draw: (c, d) => drawPools(c, d) },
  { y: -190, draw: (c, d) => drawSedge(c, d) },
  { y: -180, draw: (c, d) => drawCrabs(c, d) },
  { y: -170, draw: (c, d) => drawPlovers(c, d) },
  ...EGRETS.map((_, k): CityProp => ({ y: -160, draw: (c, d) => drawEgret(c, k, d, false) })),
  { y: -100, draw: (c, d) => drawDeck(c, d) },
  { y: GM.deck.y0 + 0.1, draw: (c, d) => drawNorthRail(c, d) },
  { y: GM.deck.y0 + 0.12, draw: (c) => drawWestRail(c) },
  { y: GM.walk.y1, draw: (c) => drawSouthRail(c, 'walk') },
  { y: GM.deck.y1, draw: (c) => drawEastStub(c) },
  { y: GM.deck.y1, draw: (c) => drawSouthRail(c, 'deck') },
  ...PHOTOGS.map((p, k): CityProp => ({ y: p.y, draw: (c, d) => drawPhotog(c, k, d) })),
  ...DIKE_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...PLAZA_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...CASUARINAS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawCasuarina(c, x, y, d.seconds) })),
  { y: GM.lighthouse.line, draw: (c, d) => drawLighthouse(c, d) },
  { y: GM.hut.line, draw: (c, d) => drawHut(c, d) },
  { y: GM.sign.line, draw: (c) => drawSign(c) },
  ...STALLS.map((s, k): CityProp => ({ y: GM.stallY, draw: (c, d) => drawStall(c, k, d) })),
  ...TABLE_SEAT_X.map((x): CityProp => ({ y: TABLE_SEAT_Y - 0.8, draw: (c) => drawTable(c, x) })),
  ...PARKED.map((p): CityProp => ({ y: 35.8, draw: (c) => drawParkedCar(c, p.x, p.col) })),
  ...[46.4, 47.1].map((x, k): CityProp => ({ y: 36.9, draw: (c) => drawParkedScooter(c, x, 36.9, k ? '#3b82f6' : '#f2f2f2') })),
  { y: 32.5, draw: (c) => drawParkingSign(c) },
  { y: GM.busStop.line, draw: (c, d) => drawBusStop(c, d) },
  { y: 38.9, sortY: (d) => busNow(d.seconds)?.y ?? 38.9, draw: (c, d) => drawBus(c, d) },
  ...EGRETS.map((_, k): CityProp => ({ y: 100, draw: (c, d) => drawEgret(c, k, d, true) })),
];

// ═══════════════════ 碰撞 ═══════════════════
// 泥灘不能下去（保護區），只能走木棧道和平台；北邊遠方的海、對岸走不到
function blocked(x: number, y: number): boolean {
  if (y < GM.horizon + 0.6) return true;
  if (x < GM.dike.x0 + 0.55) {
    const w = GM.walk;
    if (x >= w.x0 - 0.2 && y > w.y0 + 0.4 && y < w.y1 - 0.15) return false;
    const dk = GM.deck;
    if (x > dk.x0 + 0.35 && x < dk.x1 && y > dk.y0 + 0.45 && y < dk.y1 - 0.15) return false;
    return true;
  }
  return false;
}
const solid: Rect[] = [
  r(GM.lighthouse.x - 1.1, GM.lighthouse.line - 0.85, GM.lighthouse.x + 1.1, GM.lighthouse.line + 0.1),
  r(GM.hut.x0 + 0.1, GM.hut.line - 2.2, GM.hut.x1 - 0.1, GM.hut.line - 0.05),
  r(GM.sign.x - 2.1, GM.sign.line - 0.35, GM.sign.x + 2.1, GM.sign.line + 0.05),
  ...STALLS.map((s) => r(s.x - 1.35, GM.stallY - 0.8, s.x + 1.35, GM.stallY - 0.05)),
  ...TABLE_SEAT_X.map((x) => r(x - 1.15, TABLE_SEAT_Y - 1.4, x + 1.15, TABLE_SEAT_Y - 0.75)),
  ...PARKED.map((p) => r(p.x - 0.65, 33.6, p.x + 0.65, 35.85)),
  r(46, 36.3, 47.5, 36.95),
  r(GM.busStop.x - 1.9, GM.busStop.line - 0.5, GM.busStop.x + 1.8, GM.busStop.line - 0.05),
  ...PHOTOGS.map((p) => r(p.x - 0.35, p.y - 0.3, p.x + 0.35, p.y + 0.1)),
  ...DIKE_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...PLAZA_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...CASUARINAS.map(([x, y]) => r(x - 0.25, y - 0.25, x + 0.25, y + 0.1)),
  r(42.4, 32.2, 42.7, 32.55),
];

export const GAOMEI: CityDef = {
  id: 'gaomei',
  line: 'tra',
  W: GM.W,
  H: GM.H,
  title: { 'zh-TW': '高美濕地', 'en-US': 'Gaomei Wetlands' },
  stop: { 'zh-TW': '高美濕地（清水站轉客運）', 'en-US': 'Gaomei Wetlands (bus via Qingshui)' },
  emoji: '🌅',
  station: {
    x: GM.busStop.x,
    y: GM.busStop.line + 0.7,
    name: { 'zh-TW': '高美濕地客運站', 'en-US': 'Gaomei Bus Stop' },
    arrive: { x: GM.busStop.x - 2, y: GM.busStop.line + 0.9 },
  },
  background: '#7a7262',
  soundscape: 'beach',
  paintGround: paintGaomeiGround,
  props,
  solid,
  blocked,
  seats: GAOMEI_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: GAOMEI_SHOPS,
  view3d: [
    {
      id: 'gaomei',
      emoji: '🌅',
      at: { x: 34, y: 18.4 },
      title: { 'zh-TW': '高美濕地的夕陽 · 立體實景', 'en-US': 'Gaomei Wetlands at Sunset in 3D' },
      text: { 'zh-TW': '走上海堤，濕地、夕陽和整排風車一次打開；沿著木棧道走進倒影裡，看招潮蟹出洞，在盡頭的平台坐下來專注。', 'en-US': 'Climb the seawall and the wetland, the sunset and a row of wind turbines open up at once. Follow the boardwalk into the reflections, spot fiddler crabs, and focus on the deck at the end.' },
    },
  ],
  infos: [
    {
      at: r(GM.sign.x - 2.4, GM.sign.line - 2.8, GM.sign.x + 2.4, GM.sign.line + 0.1),
      title: { 'zh-TW': '濕地保育', 'en-US': 'Wetland Conservation' },
      text: {
        'zh-TW': '高美濕地在大甲溪出海口的南邊，是泥灘和沙地混在一起的潮間帶，漲潮時被海水淹沒、退潮時露出一大片灘地，螃蟹、貝類、魚和來覓食的水鳥都靠它生活，已經劃為野生動物保護區。為了保護生態，遊客只能走木棧道，不能自己走下泥灘，也不要抓螃蟹、撿貝殼。地圖上的潮水漲退是用時間模擬的，想看真的退潮或夕陽，出發前請查潮汐表和日落時間。',
        'en-US': 'Gaomei lies just south of the Dajia River mouth: an intertidal flat of mixed mud and sand, flooded at high tide and laid bare at low tide. Crabs, shellfish, fish and foraging waterbirds all depend on it, and it is a protected wildlife refuge. To protect it, visitors must stay on the boardwalk — no walking out onto the flats, catching crabs or collecting shells. The tide on this map is simulated over time; check a tide table and the sunset time before you go.',
      },
    },
    {
      at: r(12.2, 8.2, 28.4, 14.8),
      title: { 'zh-TW': '雲林莞草', 'en-US': 'Yunlin Bulrush' },
      text: {
        'zh-TW': '泥灘上一叢叢綠色的草是雲林莞草，一種長在河口、潮間帶的莎草科植物，因為最早在雲林採到而得名。它的根和地下莖能抓住泥沙，草叢裡躲著螃蟹、彈塗魚，也是水鳥覓食的地方。高美濕地有一大片雲林莞草，漲潮時只露出草尖，退潮時整片綠油油的。',
        'en-US': 'The green clumps on the mud are Yunlin bulrush (Bolboschoenus planiculmis), a sedge of estuaries and tidal flats named after Yunlin, where it was first collected in Taiwan. Its roots and rhizomes hold the sediment, and the clumps shelter crabs and mudskippers and feed waterbirds. Gaomei has a large stand of it — at high tide only the tips poke out; at low tide it is a sheet of green.',
      },
    },
    {
      at: r(19.5, 20.2, 35.8, 29.6),
      title: { 'zh-TW': '招潮蟹', 'en-US': 'Fiddler Crabs' },
      text: {
        'zh-TW': '退潮時泥灘上會冒出很多小螃蟹。雄的招潮蟹有一隻特別大的螯，會一直上下揮動，看起來像在招呼潮水回來，所以叫「招潮蟹」；其實是在吸引雌蟹、宣示地盤。牠們住在泥灘上挖的洞裡，一邊吃泥裡的有機物，一邊把吃剩的泥搓成小球留在洞口，漲潮或有人靠近就躲回洞裡。',
        'en-US': 'When the tide goes out, the flats fill with little crabs. Male fiddler crabs have one oversized claw that they wave up and down, as if beckoning the tide back — the Chinese name means “tide-calling crab”. In fact they are courting females and guarding territory. They live in burrows, sift the mud for food and leave tiny balls of it by the entrance, ducking back inside when the tide comes in or someone gets too close.',
      },
    },
    {
      at: r(15.5, 0, GM.W, GM.horizon - 0.2),
      title: { 'zh-TW': '風力發電機', 'en-US': 'Wind Turbines' },
      text: {
        'zh-TW': '台中海邊冬天的東北季風又強又穩，沿著海岸蓋了一整排風力發電機，把風變成電。白色的風車排成一列，越遠越小，傍晚襯著橘紅色的夕陽、倒映在濕地的水面上，是高美濕地最有名的風景。晚上塔頂的紅燈一閃一閃，是提醒飛機的航空警示燈。',
        'en-US': 'The northeast monsoon blows strong and steady along the Taichung coast in winter, so a long row of wind turbines stands along the shore turning wind into electricity. The line of white turbines shrinking into the distance, set against an orange sunset and mirrored in the wetland, is Gaomei’s signature view. At night the red lights blinking on top warn aircraft.',
      },
    },
    {
      at: r(GM.lighthouse.x - 1.3, GM.lighthouse.line - 7.4, GM.lighthouse.x + 1.3, GM.lighthouse.line),
      title: { 'zh-TW': '高美燈塔', 'en-US': 'Gaomei Lighthouse' },
      text: {
        'zh-TW': '濕地北邊紅白橫條紋的燈塔是高美燈塔，以前為台中港一帶的船隻指引方向，後來停止使用，現在成了高美濕地的地標，常常和夕陽、風車一起入鏡。（地圖把燈塔畫在入口旁邊，比實際近。）',
        'en-US': 'The red-and-white striped tower north of the wetland is the Gaomei Lighthouse. It once guided ships near Taichung Port; now retired, it has become a landmark of the wetland, often photographed with the sunset and the turbines. (The map places it closer to the entrance than it really is.)',
      },
    },
  ],
  labels: [
    { x: 8.8, y: 23, text: { 'zh-TW': '🌅 夕陽平台長椅', 'en-US': '🌅 Sunset deck benches' }, color: '#fde68a' },
    { x: 39.8, y: 11.6, text: { 'zh-TW': '🧱 海堤長椅', 'en-US': '🧱 Seawall benches' }, color: '#e5e7eb' },
    { x: 47.5, y: 18.1, text: { 'zh-TW': '🗼 燈塔旁長椅', 'en-US': '🗼 Lighthouse benches' }, color: '#fecaca' },
    { x: 47.8, y: 31.6, text: { 'zh-TW': '🍽️ 攤販區桌椅', 'en-US': '🍽️ Stall tables' }, color: '#bbf7d0' },
  ],
  walkers: [
    { x0: 6.4, y0: 18.3, x1: 40, y1: 18.3, count: 3 },
    { x0: 40.2, y0: 7, x1: 40.2, y1: 37.4, count: 2 },
    { x0: 41.8, y0: 23.6, x1: 55.6, y1: 23.6, count: 2 },
    { x0: 49.6, y0: 33.6, x1: 55.6, y1: 33.6, count: 1 },
    { x0: 43.2, y0: 13.6, x1: 43.2, y1: 22.4, count: 1 },
  ],
  traffic: [{ y: 39.7, dir: 1, x0: 41.8, x1: 56, count: 1 }],
  xmasTree: { x: 54.2, y: 20.8 },
  lunarSpot: { x: 46.4, y: 23, w: 5.6 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點夕陽平台、海堤、燈塔旁的長椅或攤販區桌椅坐下專注 · 走到攤車前買筒仔米糕、芋頭酥 · 點地標看介紹 · 潮水會漲退（模擬的） · 客運站搭車回清水',
    'en-US': 'WASD / arrows to move · click a sunset-deck, seawall or lighthouse bench, or a stall table, to focus · walk up to the carts for tube rice cake and taro pastry · click landmarks for info · the tide rises and falls (simulated) · the bus stop takes you back to Qingshui',
  },
  hintTouch: {
    'zh-TW': '點長椅或桌椅坐下專注 · 走到攤車前買東西 · 點地標看介紹 · 客運站',
    'en-US': 'Tap a bench or table to focus · visit the carts · tap landmarks · bus stop',
  },
};
