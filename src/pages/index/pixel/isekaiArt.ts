// 異世界 · 起始之村的美術：藍天白雲（兩個月亮、偶爾飛過的小龍、小鳥）、遠山和山上的城堡（尖塔、旗子、繞著塔轉的魔法光環）、
// 森林邊、小溪和木橋、冒險者公會（木造兩層樓、劍與盾的招牌、門口的任務板、露天酒館的木桌）、噴水池廣場（水會動）、
// 風車（扇葉會轉）、麥田和稻草人、大樹、水井、茅草屋頂的民宅、轉生女神像（手上的水晶會亮）、營火、
// 三家店（肉肉燒烤攤、史萊姆果凍屋、藥草鋪）、裝飾用的武器屋、歸還之陣（地上會轉的金色魔法陣）、草地上跳來跳去的小史萊姆。
// 最後組成 CityScene 用的 ISEKAI。全部原創，不參考任何特定作品的角色或圖樣。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CREEK_HALF, FIRE_LOG, FOUNTAIN_BENCHES, FOUNTAIN_BENCH_Y, IK, ISEKAI_SEATS, ISEKAI_SHOPS, TAVERN_TABLES, TAVERN_TABLE_Y, TREE_BENCH, creekX } from './isekai';
import { px, seeded, disc } from './pixelUtil';
import { T, FONT_TC, text, glow, cached, blit } from './cityArt';
import { getAvatarFrame } from './pixelArt';

const W = IK.W * T;
const H = IK.H * T;
const HZ = IK.horizon * T;
const pick = <V>(a: readonly V[], i: number, fallback: V): V => a[((i % a.length) + a.length) % a.length] ?? fallback;

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  c.fill();
}
function poly(c: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], color: string): void {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
const a2 = (v: number) => Math.max(0, Math.min(1, v)).toFixed(2);

// ── 地面用的小工具 ──
// 泥土路：淺土色、碎石、邊緣被草咬進來一點（x、y 是格）
function dirt(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  const X0 = x0 * T;
  const Y0 = y0 * T;
  const w = (x1 - x0) * T;
  const h = (y1 - y0) * T;
  c.fillStyle = '#c9a571';
  c.beginPath();
  c.roundRect(X0, Y0, w, h, 5);
  c.fill();
  c.fillStyle = '#dcbf8e';
  c.beginPath();
  c.roundRect(X0 + 1, Y0 + 1, w - 2, h - 2, 4);
  c.fill();
  for (let i = 0; i < (w * h) / 22; i += 1) {
    const t = rand();
    px(c, t < 0.4 ? '#cfb07c' : t < 0.75 ? '#e6cfa2' : '#bfa070', Math.floor(X0 + 2 + rand() * (w - 4)), Math.floor(Y0 + 2 + rand() * (h - 4)), t < 0.85 ? 2 : 1, 1);
  }
  // 車輪壓出來的兩道（橫的路才有）
  if (w > h * 2) {
    px(c, 'rgba(150,115,70,0.18)', X0 + 4, Math.round(Y0 + h * 0.32), w - 8, 1);
    px(c, 'rgba(150,115,70,0.18)', X0 + 4, Math.round(Y0 + h * 0.7), w - 8, 1);
  }
  // 邊緣的草
  for (let x = X0 + 3; x < X0 + w - 3; x += 3 + Math.floor(rand() * 4)) {
    if (rand() < 0.6) px(c, '#86c46c', x, Y0, 2 + Math.floor(rand() * 2), 1 + Math.floor(rand() * 2));
    if (rand() < 0.6) px(c, '#86c46c', x, Y0 + h - 1 - Math.floor(rand() * 2), 2 + Math.floor(rand() * 2), 2);
  }
  for (let y = Y0 + 3; y < Y0 + h - 3; y += 3 + Math.floor(rand() * 4)) {
    if (rand() < 0.6) px(c, '#86c46c', X0, y, 1 + Math.floor(rand() * 2), 2);
    if (rand() < 0.6) px(c, '#86c46c', X0 + w - 2, y, 2, 2);
  }
}

// 石板地：在目前的 clip 裡鋪一排排暖灰色石塊
function cobble(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rand: () => number): void {
  px(c, '#a2957d', x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; y += 7, row += 1) {
    let x = x0 - (row % 2) * 5;
    while (x < x1) {
      const w = 8 + Math.floor(rand() * 6);
      const t = rand();
      px(c, t < 0.2 ? '#cdbfa5' : t < 0.55 ? '#dcd0b8' : t < 0.85 ? '#e6dcc8' : '#c8b89a', x + 1, y + 1, w - 1, 5);
      px(c, 'rgba(255,255,255,0.4)', x + 1, y + 1, w - 2, 1);
      px(c, 'rgba(90,70,40,0.15)', x + 1, y + 5, w - 1, 1);
      if (rand() < 0.05) px(c, '#8fbf6a', x + 2, y + 5, 2, 1);
      x += w;
    }
  }
}

// ── 地面（畫一次）──
export function paintIsekaiGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(4242);
  // 天空：上面飽和的藍 → 地平線淺淺的青白
  const sky = c.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#4aa3e6');
  sky.addColorStop(0.45, '#82c6f2');
  sky.addColorStop(0.85, '#cdeefa');
  sky.addColorStop(1, '#e4f6f6');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, HZ);
  // 異世界的兩個月亮（白天淡淡的）：大的淡紫、小的粉紅
  const m1 = { x: 7.5 * T, y: 2.3 * T };
  glow(c, m1.x, m1.y, 30, '255, 255, 255', 0.25);
  disc(c, 'rgba(244,240,255,0.9)', m1.x, m1.y, 13);
  disc(c, 'rgba(226,220,246,0.9)', m1.x + 3, m1.y + 2, 10);
  disc(c, 'rgba(244,240,255,0.95)', m1.x - 1, m1.y - 1, 9);
  for (const [dx, dy, r] of [[-4, -4, 2], [4, 3, 3], [-2, 6, 1], [6, -5, 1]] as const) disc(c, 'rgba(214,206,238,0.9)', m1.x + dx, m1.y + dy, r);
  const m2 = { x: 12.6 * T, y: 3.9 * T };
  glow(c, m2.x, m2.y, 14, '255, 220, 235', 0.3);
  disc(c, 'rgba(255,214,230,0.95)', m2.x, m2.y, 5);
  disc(c, 'rgba(255,236,244,0.95)', m2.x - 1, m2.y - 1, 3);
  // 地平線上的雲堤
  for (let x = -10; x < W + 20; x += 14 + Math.floor(rand() * 12)) {
    const r = 9 + rand() * 10;
    const y = 6.2 * T - rand() * 10;
    ell(c, x, y + 3, r * 1.3, r * 0.55, 'rgba(210,232,246,0.9)');
    ell(c, x, y, r * 1.3, r * 0.55, 'rgba(250,253,255,0.95)');
  }
  // 遠山（藍紫色、尖的有雪）
  const peaks: [number, number, number][] = [
    [1.5, 3.2, 6],
    [10, 2.4, 5.5],
    [18.5, 3.8, 7],
    [27, 2.8, 6],
    [35, 3.5, 6],
    [44.5, 4.4, 7.5],
    [53.5, 3.1, 6.5],
  ];
  const base = 8.6 * T;
  const ridge = (x: number) => {
    let top = 0;
    for (const [pxT, h, hw] of peaks) top = Math.max(top, h * T * Math.pow(Math.max(0, 1 - Math.abs(x - pxT * T) / (hw * T)), 1.1));
    return base - top + Math.sin(x * 0.21) * 1.2 + Math.sin(x * 0.07) * 1.6;
  };
  for (let x = 0; x < W; x += 1) {
    const top = Math.round(ridge(x));
    // 這一欄在哪座山的右邊（背光面）
    let shade = false;
    let best = -1;
    let snowLine = 0;
    for (const [pxT, h, hw] of peaks) {
      const v = h * Math.max(0, 1 - Math.abs(x - pxT * T) / (hw * T));
      if (v > best) {
        best = v;
        shade = x > pxT * T;
        snowLine = base - h * T * 0.78;
      }
    }
    px(c, shade ? '#8fa9cf' : '#a3bddf', x, top, 1, base - top + 12);
    if (top < snowLine) px(c, shade ? '#dfe8f4' : '#f6f9fd', x, top, 1, Math.round(snowLine - top + 1.5 + Math.sin(x * 0.45) * 1.5));
  }
  // 近一點的山丘（藍綠）
  for (let x = 0; x < W; x += 1) {
    const top = Math.round(9.0 * T - 0.9 * T - Math.sin(x * 0.018 + 0.6) * 0.5 * T - Math.sin(x * 0.047 + 2) * 0.3 * T);
    px(c, '#7db08c', x, top, 1, HZ - top + 4);
    if (x % 2 === 0) px(c, '#8cbf98', x, top, 1, 2);
  }
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#6fa47f' : '#8cbf98', Math.floor(rand() * W), Math.floor(7.6 * T + rand() * (HZ - 7.6 * T)), 2, 1);

  // ── 草地 ──
  px(c, '#86c46c', 0, HZ, W, H - HZ);
  for (let i = 0; i < 5200; i += 1) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(HZ + rand() * (H - HZ));
    const t = rand();
    px(c, t < 0.45 ? '#79b860' : t < 0.85 ? '#93cf78' : '#a6da86', x, y, 2, 1);
    if (t > 0.92) px(c, '#6aa954', x, y - 1, 1, 2);
  }
  // 小花（白、黃、粉、藍），南邊的草原多一點
  for (let i = 0; i < 420; i += 1) {
    const south = rand() < 0.45;
    const x = Math.floor(rand() * W);
    const y = Math.floor(south ? 40 * T + rand() * (H - 40 * T) : HZ + 8 + rand() * (H - HZ - 8));
    const col = pick(['#ffffff', '#ffe066', '#ff9ec4', '#9ec8ff', '#ffb36b'], Math.floor(rand() * 5), '#fff');
    px(c, '#5f9e4c', x, y + 1, 1, 2);
    px(c, col, x - 1, y, 3, 1);
    px(c, col, x, y - 1, 1, 3);
    px(c, '#fff6b0', x, y, 1, 1);
  }

  // ── 麥田（左半金色麥子、右半一排排高麗菜）──
  const f = IK.field;
  px(c, '#9c6b40', f.x0 * T, f.y0 * T, (f.x1 - f.x0) * T, (f.y1 - f.y0) * T);
  const mid = 12.2 * T;
  for (let y = f.y0 * T + 3; y < f.y1 * T - 2; y += 6) {
    px(c, '#87592f', f.x0 * T + 2, y + 3, (f.x1 - f.x0) * T - 4, 2);
    for (let x = f.x0 * T + 3; x < mid - 2; x += 3) {
      px(c, '#c99a3a', x, y - 2, 1, 5);
      px(c, '#efcf62', x, y - 3, 2, 2);
      if ((x + y) % 4 === 0) px(c, '#f8e08a', x, y - 4, 1, 1);
    }
    for (let x = mid + 4; x < f.x1 * T - 4; x += 8) {
      ell(c, x, y + 1, 3.5, 2.6, '#4f9a48');
      ell(c, x - 0.5, y, 2.5, 1.8, '#7cc46a');
      px(c, '#b6e59a', x - 1, y - 1, 2, 1);
    }
  }
  // 田邊的小路（風車 → 大路）
  dirt(c, 3.0, 16.0, 4.8, IK.road.y0 + 0.3, rand);

  // ── 小溪（從森林流出來，往南流出地圖）──
  for (let y = Math.floor(HZ - 6); y < H; y += 1) {
    const cx = creekX(y / T) * T;
    const half = CREEK_HALF * T;
    px(c, '#5f9a4f', Math.round(cx - half - 4), y, Math.round(half * 2 + 8), 1);
    px(c, '#cdb98c', Math.round(cx - half - 2), y, Math.round(half * 2 + 4), 1);
    px(c, '#3f97cc', Math.round(cx - half), y, Math.round(half * 2), 1);
    px(c, '#58aedd', Math.round(cx - half + 3), y, Math.round(half * 2 - 6), 1);
    px(c, '#74c2e8', Math.round(cx - half * 0.35), y, Math.round(half * 0.7), 1);
    if (y % 7 === 0) px(c, '#a9a08a', Math.round(cx - half - 3), y, 2, 2);
    if (y % 11 === 3) px(c, '#a9a08a', Math.round(cx + half + 1), y, 2, 2);
  }
  // 溪邊的小石頭、水草
  for (let i = 0; i < 40; i += 1) {
    const y = HZ + 4 + rand() * (H - HZ - 4);
    const side = rand() < 0.5 ? -1 : 1;
    const x = creekX(y / T) * T + side * (CREEK_HALF * T + 3 + rand() * 3);
    if (rand() < 0.5) {
      ell(c, x, y, 2.5, 1.6, '#8f8a80');
      px(c, '#b5b0a5', Math.round(x - 1), Math.round(y - 1), 2, 1);
    } else {
      px(c, '#4f8a3e', Math.round(x), Math.round(y - 4), 1, 5);
      px(c, '#5f9e4c', Math.round(x + 1), Math.round(y - 3), 1, 4);
    }
  }

  // ── 路 ──
  const rd = IK.road;
  dirt(c, -0.5, rd.y0, IK.plaza.x - 5, rd.y1, rand);
  dirt(c, IK.plaza.x + 5, rd.y0, IK.W + 0.5, rd.y1, rand);
  const sr = IK.south;
  dirt(c, 1.2, sr.y0, 55, sr.y1, rand);
  dirt(c, IK.lane.x0, IK.plaza.y + 2, IK.lane.x1, sr.y0 + 0.3, rand);
  // 往歸還之陣、女神像、民宅的小路
  dirt(c, 6.0, sr.y1 - 0.3, 8.4, IK.portal.y - 0.6, rand);
  dirt(c, IK.goddess.x - 1.0, IK.goddess.line + 0.3, IK.goddess.x + 1.0, rd.y0 + 0.3, rand);
  dirt(c, 49.1, 15.2, 50.7, 20.6, rand);
  dirt(c, IK.campfire.x - 2.2, rd.y1 - 0.3, IK.campfire.x + 2.2, IK.campfire.y + 1.3, rand);
  // 民宅門口的小路（往南接商店街）
  dirt(c, 3.2, IK.houses[2].line - 0.2, 4.6, sr.y0 + 0.3, rand);
  dirt(c, 9.0, IK.houses[3].line - 0.2, 10.4, sr.y0 + 0.3, rand);
  // 營火的地：一圈灰
  ell(c, IK.campfire.x * T, IK.campfire.y * T, 26, 12, '#bda67c');
  ell(c, IK.campfire.x * T, IK.campfire.y * T, 15, 7, '#8f8270');
  ell(c, IK.campfire.x * T, IK.campfire.y * T, 10, 4.5, '#5f574c');

  // ── 木橋（大路、商店街過小溪的地方）──
  for (const band of [rd, sr]) {
    const cx = creekX((band.y0 + band.y1) / 2) * T;
    const x0 = Math.round(cx - CREEK_HALF * T - 12);
    const x1 = Math.round(cx + CREEK_HALF * T + 12);
    const y0 = Math.round(band.y0 * T - 2);
    const y1 = Math.round(band.y1 * T + 2);
    px(c, 'rgba(30,60,80,0.35)', x0, y1, x1 - x0, 3);
    for (let x = x0; x < x1; x += 4) {
      px(c, (x / 4) % 2 ? '#a8723f' : '#9a6838', x, y0, 3, y1 - y0);
      px(c, '#c48c52', x, y0, 1, y1 - y0);
      px(c, '#6e4626', x + 3, y0, 1, y1 - y0);
      if ((x / 4) % 3 === 0) px(c, '#5a3a22', x + 1, y0 + 2, 1, 1);
    }
    px(c, '#6e4626', x0, y0, x1 - x0, 2);
    px(c, '#6e4626', x0, y1 - 2, x1 - x0, 2);
  }

  // ── 噴水池廣場（石板）──
  const pz = IK.plaza;
  c.save();
  c.beginPath();
  c.ellipse(pz.x * T, pz.y * T, pz.rx * T, pz.ry * T, 0, 0, Math.PI * 2);
  c.clip();
  cobble(c, (pz.x - pz.rx) * T, (pz.y - pz.ry) * T, (pz.x + pz.rx) * T, (pz.y + pz.ry) * T, rand);
  // 噴水池外一圈深色石塊
  c.strokeStyle = 'rgba(140,120,90,0.55)';
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(IK.fountain.x * T, IK.fountain.y * T + 2, IK.fountain.rx * T + 14, IK.fountain.ry * T + 9, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  c.strokeStyle = '#9a8c72';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(pz.x * T, pz.y * T, pz.rx * T - 1, pz.ry * T - 1, 0, 0, Math.PI * 2);
  c.stroke();

  // ── 公會前的木平台 ──
  const dk = IK.deck;
  px(c, '#6e4626', dk.x0 * T, dk.y0 * T, (dk.x1 - dk.x0) * T, (dk.y1 - dk.y0) * T + 3);
  for (let y = dk.y0 * T, row = 0; y < dk.y1 * T; y += 5, row += 1) {
    px(c, row % 2 ? '#b98350' : '#ad794a', dk.x0 * T, y, (dk.x1 - dk.x0) * T, 4);
    px(c, 'rgba(255,230,190,0.25)', dk.x0 * T, y, (dk.x1 - dk.x0) * T, 1);
    for (let x = dk.x0 * T + ((row * 29) % 46); x < dk.x1 * T; x += 46) px(c, '#7a4e2c', x, y, 1, 4);
  }
  px(c, '#5a3a22', dk.x0 * T, dk.y1 * T, (dk.x1 - dk.x0) * T, 3);
  // 門口的紅地毯
  px(c, '#8a2f2a', 26.7 * T, dk.y0 * T + 6, 2.6 * T, 2.1 * T);
  px(c, '#b8443a', 26.7 * T + 2, dk.y0 * T + 8, 2.6 * T - 4, 2.1 * T - 4);
  for (let x = 26.7 * T + 4; x < 29.3 * T - 4; x += 6) px(c, '#e8c25a', x, dk.y0 * T + 9, 2, 1);
  for (let x = 26.7 * T + 4; x < 29.3 * T - 4; x += 6) px(c, '#e8c25a', x, dk.y0 * T + 2.1 * T + 3, 2, 1);
  // 平台前的兩階石階
  px(c, '#b8ae9c', 26.2 * T, dk.y1 * T, 3.6 * T, 4);
  px(c, '#d6cdbb', 26.2 * T, dk.y1 * T, 3.6 * T, 1);

  // ── 女神像的小花園（圓形石板＋一圈花）──
  const gx = IK.goddess.x * T;
  const gy = (IK.goddess.line + 0.2) * T;
  ell(c, gx, gy, 2.3 * T + 3, 1.25 * T + 3, '#8fae7a');
  c.save();
  c.beginPath();
  c.ellipse(gx, gy, 2.3 * T, 1.25 * T, 0, 0, Math.PI * 2);
  c.clip();
  cobble(c, gx - 2.3 * T, gy - 1.25 * T, gx + 2.3 * T, gy + 1.25 * T, rand);
  c.restore();
  for (let k = 0; k < 26; k += 1) {
    const a = (k / 26) * Math.PI * 2;
    const x = Math.round(gx + Math.cos(a) * (2.3 * T + 5));
    const y = Math.round(gy + Math.sin(a) * (1.25 * T + 4));
    if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.45) continue; // 前面留路
    px(c, '#4f8a3e', x, y, 3, 2);
    px(c, pick(['#ffffff', '#ffd1e6', '#fff2a0', '#c9d8ff'], k, '#fff'), x, y - 1, 2, 2);
  }

  // ── 歸還之陣的石台（會亮的陣在 props 裡畫）──
  const pcx = IK.portal.x * T;
  const pcy = IK.portal.y * T;
  ell(c, pcx, pcy + 3, 46, 24, '#7a7468');
  ell(c, pcx, pcy, 46, 24, '#b5ad9c');
  ell(c, pcx, pcy, 41, 21, '#968e7e');
  for (let k = 0; k < 20; k += 1) {
    const a = (k / 20) * Math.PI * 2;
    px(c, '#cfc7b5', Math.round(pcx + Math.cos(a) * 43.5), Math.round(pcy + Math.sin(a) * 22.5), 3, 1);
  }
  // 石台邊的草
  for (let k = 0; k < 30; k += 1) {
    const a = rand() * Math.PI * 2;
    px(c, '#5f9e4c', Math.round(pcx + Math.cos(a) * 47), Math.round(pcy + Math.sin(a) * 25), 2, 2);
  }

  // ── 森林邊（地平線上一整排圓圓的樹）──
  px(c, '#2f6a3e', 0, HZ - 6, W, 8);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let x = -8 + pass * 6; x < W + 12; x += 9 + Math.floor(rand() * 7)) {
      const r = (pass ? 7 : 9) + rand() * 4;
      const y = HZ - (pass ? 3 : 9) - rand() * 4;
      if (rand() < 0.22 && pass === 0) {
        // 尖尖的針葉樹
        poly(c, [[x - r * 0.8, y + r * 0.6], [x, y - r * 1.6], [x + r * 0.8, y + r * 0.6]], '#2f6a3e');
        poly(c, [[x - r * 0.55, y + r * 0.2], [x - 1, y - r * 1.4], [x - 1, y + r * 0.2]], '#3f7f4a');
        continue;
      }
      ell(c, x, y + 2, r, r * 0.9, pass ? '#2f6a3e' : '#2a5e38');
      ell(c, x, y, r, r * 0.9, pass ? '#4a944f' : '#3d8248');
      ell(c, x - r * 0.3, y - r * 0.35, r * 0.5, r * 0.4, pass ? '#62ad5e' : '#4f9a52');
    }
  }
  // 森林邊的影子落在草地上
  px(c, 'rgba(40,80,40,0.25)', 0, HZ + 1, W, 3);
}

// ── 天空：飄的雲、小鳥、偶爾飛過的小龍；晚上有星星 ──
const STARS: [number, number][] = (() => {
  const r = seeded(99);
  return Array.from({ length: 90 }, (): [number, number] => [Math.floor(r() * W), Math.floor(Math.pow(r(), 1.4) * 6.6 * T)]);
})();
function drawSky(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  if (d.night) {
    STARS.forEach(([x, y], i) => {
      const tw = 0.5 + 0.5 * Math.sin(s * 1.3 + i * 1.7);
      px(c, `rgba(255,255,240,${a2(0.4 + tw * 0.6)})`, x, y, 1, 1);
    });
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, W, 7.4 * T);
  c.clip();
  // 大朵的雲（慢慢往東飄）
  for (let k = 0; k < 6; k += 1) {
    const span = W + 160;
    const x = ((k * 197 + s * (2.2 + (k % 3) * 0.8)) % span) - 80;
    const y = (1.4 + (k % 3) * 1.5 + (k % 2) * 0.4) * T;
    const r = 11 + (k % 3) * 4;
    const sh = d.night ? 'rgba(170,180,210,0.5)' : 'rgba(205,225,240,0.95)';
    const bd = d.night ? 'rgba(220,226,240,0.55)' : '#ffffff';
    ell(c, x, y + 4, r * 2.1, r * 0.55, sh);
    ell(c, x - r * 0.9, y + 1, r * 0.9, r * 0.7, bd);
    ell(c, x + r * 0.2, y - r * 0.25, r * 1.1, r * 0.95, bd);
    ell(c, x + r * 1.2, y + 1, r * 0.8, r * 0.65, bd);
    ell(c, x, y + 2, r * 2, r * 0.5, bd);
    ell(c, x - r * 0.1, y - r * 0.6, r * 0.5, r * 0.3, d.night ? 'rgba(240,244,255,0.5)' : '#f4fbff');
  }
  // 小鳥（白天）
  if (!d.night) {
    for (let k = 0; k < 4; k += 1) {
      const x = ((k * 233 + s * (9 + k * 2)) % (W + 60)) - 30;
      const y = (3 + (k % 2) * 1.6) * T + Math.sin(s * 0.8 + k) * 6;
      const fl = Math.sin(s * 9 + k * 2) > 0 ? 1 : 0;
      px(c, '#4a5266', Math.round(x - 3), Math.round(y - fl), 3, 1);
      px(c, '#4a5266', Math.round(x + 1), Math.round(y - fl), 3, 1);
      px(c, '#4a5266', Math.round(x), Math.round(y), 1, 1);
    }
  }
  // 小龍：每 50 秒從東邊飛到西邊一次（小小的、可愛的剪影）
  const cyc = s % 50;
  if (cyc < 18) {
    const p = cyc / 18;
    const x = W + 40 - p * (W + 80);
    const y = 2.6 * T + Math.sin(p * 7) * 7;
    drawDragon(c, x, y, Math.sin(s * 7), d.night);
  }
  c.restore();
}
function drawDragon(c: CanvasRenderingContext2D, x: number, y: number, flap: number, night: boolean): void {
  const body = night ? '#3a3458' : '#6f5f9a';
  const belly = night ? '#4c4470' : '#9a8cc4';
  const wing = night ? '#2e2a48' : '#5a4c86';
  // 翅膀（後面那片）
  poly(c, [[x + 1, y - 1], [x + 6, y - 6 - flap * 6], [x + 9, y - 2 - flap * 3]], wing);
  // 尾巴（往後捲）
  c.strokeStyle = body;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x + 5, y);
  c.quadraticCurveTo(x + 12, y + 3, x + 15, y - 2);
  c.stroke();
  poly(c, [[x + 15, y - 2], [x + 18, y - 4], [x + 16, y]], body);
  // 身體、肚子
  ell(c, x + 2, y, 6, 3, body);
  ell(c, x + 1, y + 1, 4, 1.5, belly);
  // 脖子、頭、小角、眼睛
  ell(c, x - 4, y - 3, 2.5, 2, body);
  ell(c, x - 7, y - 5, 3.2, 2.4, body);
  px(c, body, x - 11, y - 5, 2, 2);
  px(c, belly, x - 6, y - 8, 1, 2);
  px(c, belly, x - 8, y - 8, 1, 2);
  px(c, '#fff8d0', x - 8, y - 6, 1, 1);
  // 前面那片翅膀
  poly(c, [[x - 1, y - 1], [x + 3, y - 9 - flap * 7], [x + 8, y - 8 - flap * 5], [x + 6, y - 1]], wing);
  px(c, belly, Math.round(x + 2), Math.round(y - 7 - flap * 5), 1, 4);
  // 小腳
  px(c, body, x, y + 3, 1, 2);
  px(c, body, x + 4, y + 3, 1, 2);
}

// ── 遠方山上的城堡（尖塔、旗子、窗戶晚上會亮）＋繞著主塔轉的魔法光環 ──
const CASTLE = { x: 44.5 * T, by: 5.6 * T, w: 96, h: 72 };
function castleSprite(lit: boolean): HTMLCanvasElement {
  return cached(`ik-castle-${lit ? 'n' : 'd'}`, CASTLE.w, CASTLE.h, (c) => {
    const w = CASTLE.w;
    const h = CASTLE.h;
    const wall = '#dfe3ee';
    const wallS = '#b9c1d6';
    const roof = '#4f6fb8';
    const roofS = '#3c5596';
    const win = lit ? '#ffd68a' : '#7a86a8';
    // 城牆（有垛口）
    px(c, wallS, 4, h - 22, w - 8, 22);
    px(c, wall, 4, h - 22, w - 10, 20);
    for (let x = 4; x < w - 4; x += 6) px(c, wall, x, h - 25, 4, 3);
    // 城門
    px(c, '#7a6a5a', w / 2 - 6, h - 14, 12, 14);
    disc(c, '#7a6a5a', w / 2, h - 14, 6);
    px(c, '#5a4a3a', w / 2 - 1, h - 18, 2, 18);
    // 塔：左、右、中間最高
    const tower = (cx: number, top: number, tw: number, rh: number) => {
      px(c, wallS, cx - tw / 2, top, tw, h - top);
      px(c, wall, cx - tw / 2, top, tw - 2, h - top);
      px(c, 'rgba(255,255,255,0.5)', cx - tw / 2, top, 1, h - top);
      poly(c, [[cx - tw / 2 - 2, top + 1], [cx, top - rh], [cx + tw / 2 + 2, top + 1]], roof);
      poly(c, [[cx, top - rh], [cx + tw / 2 + 2, top + 1], [cx + 1, top + 1]], roofS);
      for (let y = top + 6; y < h - 26; y += 10) {
        px(c, win, cx - 1, y, 3, 5);
        disc(c, win, cx + 0.5, y, 1);
      }
    };
    tower(14, h - 40, 12, 14);
    tower(w - 14, h - 40, 12, 14);
    tower(32, h - 48, 10, 12);
    tower(w - 32, h - 48, 10, 12);
    tower(w / 2, h - 56, 16, 18);
    px(c, win, w / 2 - 3, h - 40, 6, 6);
    disc(c, win, w / 2, h - 40, 3);
  });
}
function drawCastle(c: CanvasRenderingContext2D, d: DrawCtx, front: boolean): void {
  const x0 = CASTLE.x - CASTLE.w / 2;
  const top = CASTLE.by - CASTLE.h;
  const s = d.seconds;
  // 魔法光環：繞著主塔的斜斜的圓環，後半圈畫在塔後面、前半圈畫在塔前面
  const rcx = CASTLE.x;
  const rcy = top + 26;
  const ring = (from: number, to: number) => {
    c.strokeStyle = `rgba(150,230,255,${a2(0.65 + 0.2 * Math.sin(s * 1.5))})`;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(rcx, rcy, 22, 5, -0.12, from, to);
    c.stroke();
    for (let k = 0; k < 10; k += 1) {
      const a = s * 0.6 + (k / 10) * Math.PI * 2;
      const back = Math.sin(a) < 0;
      if (back === front) continue;
      const x = rcx + Math.cos(a) * 22;
      const y = rcy + Math.sin(a) * 5 - Math.cos(a) * 22 * Math.sin(-0.12);
      px(c, k % 2 ? '#fff6c0' : '#c8f4ff', Math.round(x), Math.round(y) - 1, 2, 2);
    }
  };
  if (!front) {
    ring(Math.PI, Math.PI * 2);
    blit(c, castleSprite(d.night), x0, CASTLE.by);
    // 塔頂的旗子（會飄）
    for (const [fx, fy, col] of [[CASTLE.x, top + 16 - 18, '#e0483a'], [x0 + 32, top + 24 - 12, '#f2c14e'], [x0 + CASTLE.w - 32, top + 24 - 12, '#f2c14e']] as const) {
      px(c, '#5a5a6a', fx, fy - 8, 1, 9);
      const wv = Math.sin(s * 4 + fx) * 1.2;
      poly(c, [[fx + 1, fy - 8], [fx + 8, fy - 6 + wv], [fx + 1, fy - 4]], col);
    }
    return;
  }
  ring(0, Math.PI);
}

// ── 小溪的水光（往下游流）──
function drawCreekShine(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const len = H - HZ;
  for (let i = 0; i < 46; i += 1) {
    const y = HZ + ((i * 53 + d.seconds * (12 + (i % 3) * 4)) % len);
    const x = creekX(y / T) * T + (((i * 7) % 11) - 5) * 1.1;
    px(c, `rgba(255,255,255,${a2(0.45 + 0.35 * Math.sin(d.seconds * 2 + i))})`, Math.round(x), Math.round(y), 2, 1);
  }
}
// 木橋的欄杆（北邊那條在人後面、南邊那條在人前面）
function drawBridgeRail(c: CanvasRenderingContext2D, band: { y0: number; y1: number }, south: boolean): void {
  const cx = creekX((band.y0 + band.y1) / 2) * T;
  const x0 = Math.round(cx - CREEK_HALF * T - 12);
  const x1 = Math.round(cx + CREEK_HALF * T + 12);
  const by = Math.round((south ? band.y1 : band.y0) * T + (south ? 2 : -1));
  for (const x of [x0, Math.round((x0 + x1) / 2) - 1, x1 - 3]) {
    px(c, '#5a3a22', x, by - 9, 3, 10);
    px(c, '#8a5a34', x, by - 9, 1, 10);
  }
  px(c, '#7a4e2c', x0, by - 8, x1 - x0, 2);
  px(c, '#b07a46', x0, by - 8, x1 - x0, 1);
  px(c, '#7a4e2c', x0, by - 4, x1 - x0, 1);
}

// ── 冒險者公會 ──
const GUILD_W = 256;
const GUILD_H = 168;
// 窗戶（晚上會亮）
function win(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lit: boolean, curtain: string): void {
  px(c, '#5a3a22', x - 2, y - 2, w + 4, h + 4);
  px(c, lit ? '#ffc864' : '#86aecb', x, y, w, h);
  if (lit) px(c, '#ffe9a8', x + 2, y + 2, w - 4, h - 4);
  else {
    px(c, '#a9cbe0', x, y, w, Math.round(h / 3));
    px(c, 'rgba(255,255,255,0.6)', x + 2, y + 2, 2, Math.round(h / 2));
  }
  px(c, curtain, x, y, 3, h);
  px(c, curtain, x + w - 3, y, 3, h);
  px(c, '#5a3a22', x + Math.round(w / 2) - 1, y, 2, h);
  px(c, '#5a3a22', x, y + Math.round(h / 2) - 1, w, 2);
}
function flowerBox(c: CanvasRenderingContext2D, x: number, y: number, w: number, seed: number): void {
  px(c, '#7a4e2c', x - 1, y, w + 2, 4);
  px(c, '#a06a3c', x - 1, y, w + 2, 1);
  for (let k = 0; k < w; k += 3) {
    px(c, '#4f9a48', x + k, y - 2, 2, 2);
    px(c, pick(['#ff6b8a', '#ffd24a', '#ffffff', '#ff9a3c'], k + seed, '#ff6b8a'), x + k, y - 3, 2, 1);
  }
}
// 劍與盾的徽章（原創：藍色圓盾、金邊、中間一顆四角星，後面兩把交叉的劍）
function emblem(c: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.strokeStyle = '#7a8494';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - s * r * 1.5, cy - r * 1.5);
    c.lineTo(cx + s * r * 1.3, cy + r * 1.3);
    c.stroke();
    c.strokeStyle = '#e8ecf2';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx - s * r * 1.5, cy - r * 1.5);
    c.lineTo(cx + s * r * 1.1, cy + r * 1.1);
    c.stroke();
    // 護手、劍柄
    c.strokeStyle = '#d9a83a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx + s * r * 1.0 - 3, cy + r * 1.0 + 3 * s);
    c.lineTo(cx + s * r * 1.0 + 3, cy + r * 1.0 - 3 * s);
    c.stroke();
    c.strokeStyle = '#6a4428';
    c.beginPath();
    c.moveTo(cx + s * r * 1.15, cy + r * 1.15);
    c.lineTo(cx + s * r * 1.45, cy + r * 1.45);
    c.stroke();
  }
  c.lineCap = 'butt';
  disc(c, '#b8862a', cx, cy, r + 1);
  disc(c, '#e8c25a', cx, cy, r);
  disc(c, '#2f5fa8', cx, cy, r - 2);
  disc(c, '#3f74c4', cx - 1, cy - 1, r - 4);
  poly(c, [[cx, cy - r + 4], [cx + 2, cy - 2], [cx + r - 4, cy], [cx + 2, cy + 2], [cx, cy + r - 4], [cx - 2, cy + 2], [cx - r + 4, cy], [cx - 2, cy - 2]], '#ffe08a');
}
function guildSprite(lit: boolean): HTMLCanvasElement {
  return cached(`ik-guild-${lit ? 'n' : 'd'}`, GUILD_W, GUILD_H, (c) => {
    const rand = seeded(777);
    const w = GUILD_W;
    const h = GUILD_H;
    const dark = '#5a3a22';
    const beam = '#6e4626';
    const plaster = '#f3e6c8';
    // 一樓牆（白灰泥＋木骨架）
    px(c, plaster, 12, 108, w - 24, 46);
    for (let i = 0; i < 160; i += 1) px(c, 'rgba(200,180,140,0.35)', Math.floor(12 + rand() * (w - 24)), Math.floor(108 + rand() * 44), 2, 1);
    for (const x of [12, 56, 100, 152, 196, w - 16]) px(c, beam, x, 108, 4, 46);
    // 斜撐（沒有窗戶的地方）
    c.strokeStyle = beam;
    c.lineWidth = 3;
    for (const [xa, xb] of [[16, 24], [48, 56], [60, 68], [92, 100], [156, 164], [188, 196], [200, 208], [232, 240]] as const) {
      c.beginPath();
      c.moveTo(xa + 1, 146);
      c.lineTo(xb, 140);
      c.stroke();
    }
    // 一樓的窗、花台
    for (const x of [24, 68, 164, 208]) {
      win(c, x, 116, 24, 20, lit, '#c0504d');
      flowerBox(c, x, 138, 24, x);
    }
    // 大門：拱形、往外開的兩扇木門，裡面是暖暖的燈和櫃台
    const dx0 = 110;
    const dx1 = 146;
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(dx0 - 3, 154);
    c.lineTo(dx0 - 3, 120);
    c.arc(128, 120, 21, Math.PI, 0);
    c.lineTo(dx1 + 3, 154);
    c.fill();
    const inside = c.createLinearGradient(0, 102, 0, 154);
    inside.addColorStop(0, '#ffb44a');
    inside.addColorStop(1, '#ffe2a0');
    c.fillStyle = inside;
    c.beginPath();
    c.moveTo(dx0, 154);
    c.lineTo(dx0, 120);
    c.arc(128, 120, 18, Math.PI, 0);
    c.lineTo(dx1, 154);
    c.fill();
    // 裡面：櫃台、掛著的燈、酒館的桌子剪影
    px(c, '#a0683a', dx0, 140, 36, 3);
    px(c, '#7a4e2c', dx0, 143, 36, 11);
    px(c, '#e8a050', 116, 136, 4, 4);
    px(c, '#f4f0e6', 134, 136, 4, 4);
    px(c, '#c58a4a', 124, 108, 8, 2);
    px(c, '#fff2b0', 126, 110, 4, 3);
    // 門扇（打開靠在兩邊）
    for (const x of [dx0 - 8, dx1 + 2]) {
      px(c, '#7a4e2c', x, 118, 6, 36);
      px(c, '#9a6438', x, 118, 1, 36);
      px(c, '#3a3d45', x, 126, 6, 2);
      px(c, '#3a3d45', x, 144, 6, 2);
    }
    // 門口的石階
    px(c, '#a49c8c', dx0 - 6, 154, 48, 6);
    px(c, '#c8c0b0', dx0 - 6, 154, 48, 1);
    px(c, '#958d7e', dx0 - 10, 160, 56, 8);
    px(c, '#b8b0a0', dx0 - 10, 160, 56, 1);
    // 門兩邊的壁燈
    for (const x of [102, 152]) {
      px(c, '#2f2f36', x, 116, 4, 1);
      px(c, '#2f2f36', x + 1, 117, 2, 3);
      px(c, '#2f2f36', x, 120, 4, 8);
      px(c, lit ? '#fff0a0' : '#f6d27a', x + 1, 121, 2, 6);
    }
    // 石頭地基
    px(c, '#7a756c', 6, 152, w - 12, 16);
    for (let y = 153, row = 0; y < h; y += 5, row += 1) {
      for (let x = 7 + (row % 2) * 6; x < w - 7; x += 10 + Math.floor(rand() * 5)) {
        if (x > dx0 - 12 && x < dx1 + 10) continue;
        const t = rand();
        px(c, t < 0.35 ? '#a39d92' : t < 0.7 ? '#b3ada2' : '#8f897f', x, y, 9, 4);
        px(c, 'rgba(255,255,255,0.3)', x, y, 9, 1);
      }
    }
    // 一樓上面的大樑（二樓往外凸出一點）
    px(c, dark, 6, 100, w - 12, 8);
    px(c, '#8a5a34', 6, 100, w - 12, 2);
    for (let x = 10; x < w - 10; x += 12) px(c, '#4a2e1a', x, 106, 4, 3);
    // 二樓牆
    px(c, '#f6ead0', 8, 58, w - 16, 42);
    for (let i = 0; i < 120; i += 1) px(c, 'rgba(200,180,140,0.3)', Math.floor(8 + rand() * (w - 16)), Math.floor(60 + rand() * 38), 2, 1);
    for (const x of [8, 50, 96, 156, 202, w - 12]) px(c, beam, x, 58, 4, 42);
    px(c, beam, 8, 58, w - 16, 3);
    // 十字斜撐
    c.strokeStyle = beam;
    c.lineWidth = 3;
    for (const [xa, xb] of [[12, 22], [40, 50], [54, 62], [86, 96], [160, 170], [192, 202], [206, 214], [234, w - 12]] as const) {
      c.beginPath();
      c.moveTo(xa, 96);
      c.lineTo(xb, 64);
      c.stroke();
    }
    for (const x of [22, 62, 172, 212]) {
      win(c, x, 68, 22, 22, lit, '#2f6fa8');
      // 綠色的百葉窗
      px(c, '#4f7a4a', x - 8, 66, 5, 26);
      px(c, '#4f7a4a', x + 25, 66, 5, 26);
      for (let y = 68; y < 92; y += 3) {
        px(c, '#3f6a3a', x - 8, y, 5, 1);
        px(c, '#3f6a3a', x + 25, y, 5, 1);
      }
    }
    // 二樓中間：招牌（深色木板、金字）＋一對拱窗
    px(c, '#3a2414', 100, 62, 56, 16);
    px(c, '#5a3a22', 101, 63, 54, 14);
    px(c, '#d9a83a', 101, 63, 54, 1);
    px(c, '#d9a83a', 101, 76, 54, 1);
    text(c, '冒險者公會', 128, 70.5, '#ffe08a', `900 9px ${FONT_TC}`);
    for (const x of [112, 132]) {
      c.fillStyle = dark;
      c.beginPath();
      c.moveTo(x - 1, 99);
      c.lineTo(x - 1, 86);
      c.arc(x + 6, 86, 7, Math.PI, 0);
      c.lineTo(x + 13, 99);
      c.fill();
      c.fillStyle = lit ? '#ffc864' : '#86aecb';
      c.beginPath();
      c.moveTo(x + 1, 99);
      c.lineTo(x + 1, 86);
      c.arc(x + 6, 86, 5, Math.PI, 0);
      c.lineTo(x + 11, 99);
      c.fill();
      px(c, dark, x + 5, 81, 2, 18);
      if (!lit) px(c, 'rgba(255,255,255,0.55)', x + 2, 86, 1, 6);
    }
    // 大屋頂（紅褐色木瓦，一排排魚鱗）
    const roofPath = () => {
      c.beginPath();
      c.moveTo(0, 62);
      c.lineTo(30, 22);
      c.lineTo(w - 30, 22);
      c.lineTo(w, 62);
      c.closePath();
    };
    roofPath();
    c.fillStyle = '#b5523a';
    c.fill();
    c.save();
    roofPath();
    c.clip();
    for (let y = 24, row = 0; y < 64; y += 5, row += 1) {
      px(c, '#9a4230', 0, y + 4, w, 1);
      for (let x = (row % 2) * 4; x < w; x += 8) {
        px(c, '#c8644a', x + 1, y, 6, 1);
        px(c, '#8a3a2a', x, y, 1, 5);
      }
    }
    px(c, 'rgba(255,255,255,0.12)', 0, 22, w, 10);
    c.restore();
    px(c, '#6e2e22', 0, 60, w, 3);
    px(c, '#5a2418', 28, 20, w - 56, 3);
    // 屋頂的老虎窗
    for (const x of [52, 186]) {
      poly(c, [[x - 12, 50], [x, 34], [x + 12, 50]], '#8a3a2a');
      px(c, '#f6ead0', x - 9, 44, 18, 12);
      win(c, x - 5, 46, 10, 9, lit, '#c0504d');
      px(c, '#6e2e22', x - 12, 56, 24, 2);
    }
    // 煙囪
    px(c, '#8f897f', 216, 4, 12, 28);
    for (let y = 6; y < 32; y += 5) px(c, '#7a756c', 216, y, 12, 1);
    px(c, '#a39d92', 214, 2, 16, 4);
    // 中間的山牆（往前凸），裡面掛著劍與盾的徽章
    poly(c, [[80, 64], [128, 4], [176, 64]], '#8a3a2a');
    poly(c, [[90, 62], [128, 14], [166, 62]], '#f6ead0');
    px(c, beam, 126, 20, 4, 42);
    px(c, beam, 100, 54, 56, 3);
    c.strokeStyle = dark;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(80, 66);
    c.lineTo(128, 6);
    c.lineTo(176, 66);
    c.stroke();
    c.strokeStyle = '#8a5a34';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(82, 64);
    c.lineTo(128, 8);
    c.lineTo(174, 64);
    c.stroke();
    emblem(c, 128, 36, 11);
  });
}
// 屋頂上的旗子（會飄）、煙囪的煙
function drawGuildLive(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = (IK.guild.x - GUILD_W / T / 2) * T;
  const top = IK.guild.line * T - GUILD_H;
  const s = d.seconds;
  for (const [fx, fy, col, len] of [[x0 + 128, top + 4, '#d9413a', 16], [x0 + 30, top + 22, '#2f6fb8', 12], [x0 + GUILD_W - 30, top + 22, '#2f6fb8', 12]] as const) {
    px(c, '#3a3d45', fx, fy - 22, 2, 22);
    disc(c, '#e8c25a', fx + 1, fy - 23, 1);
    // 燕尾旗
    const pts: [number, number][] = [];
    for (let k = 0; k <= len; k += 2) pts.push([fx + 2 + k, fy - 21 + Math.sin(s * 4 - k * 0.4) * 1.5 * (k / len)]);
    const tail = pts[pts.length - 1] ?? [fx + len, fy - 21];
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(fx + 2, fy - 21);
    for (const [x, y] of pts) c.lineTo(x, y);
    c.lineTo(tail[0] - 3, tail[1] + 3.5);
    c.lineTo(tail[0], tail[1] + 7);
    for (let k = pts.length - 1; k >= 0; k -= 1) {
      const p = pts[k];
      if (p) c.lineTo(p[0], p[1] + 7);
    }
    c.closePath();
    c.fill();
    px(c, '#ffe08a', fx + 4, Math.round(fy - 18 + Math.sin(s * 4 - 1) * 0.5), 2, 2);
  }
  for (let j = 0; j < 4; j += 1) {
    const t = (s * 0.25 + j / 4) % 1;
    const x = x0 + 222 + Math.sin(t * 5 + j) * 3 + t * 8;
    const y = top + 2 - t * 26;
    ell(c, x, y, 3 + t * 4, 2 + t * 3, `rgba(240,240,245,${a2(0.65 * (1 - t))})`);
  }
}

// ── 任務板：小屋頂、木框、貼滿任務單（有一張是「專注 25 分鐘」，金框）＋屋頂上趴著一隻貓 ──
const BOARD_W = 100;
const BOARD_H = 78;
const QUESTS: [string, string, string][] = [
  ['打倒', '史萊姆×3', '#fbf3dc'],
  ['幫奶奶', '找貓', '#ffe1ec'],
  ['專注', '25 分鐘', '#fff4b8'],
  ['採藥草', '×5', '#e2f2d8'],
  ['不要', '拖延！', '#dcecff'],
  ['早睡', '早起', '#fbf3dc'],
];
function boardSprite(): HTMLCanvasElement {
  return cached('ik-board', BOARD_W, BOARD_H, (c) => {
    const w = BOARD_W;
    const h = BOARD_H;
    // 柱子
    for (const x of [6, w - 10]) {
      px(c, '#5a3a22', x, 10, 4, h - 10);
      px(c, '#8a5a34', x, 10, 1, h - 10);
    }
    // 小屋頂
    poly(c, [[0, 14], [8, 2], [w - 8, 2], [w, 14]], '#9a4230');
    for (let x = 2; x < w - 2; x += 6) px(c, '#b5523a', x, 4, 4, 2);
    for (let x = 0; x < w; x += 6) px(c, '#b5523a', x + 1, 9, 4, 2);
    px(c, '#6e2e22', 0, 13, w, 2);
    // 板子
    px(c, '#5a3a22', 3, 16, w - 6, 50);
    px(c, '#b8865a', 6, 19, w - 12, 44);
    for (let y = 22; y < 62; y += 6) px(c, '#a87850', 6, y, w - 12, 1);
    // 標題牌
    px(c, '#3a2414', w / 2 - 20, 15, 40, 10);
    px(c, '#d9a83a', w / 2 - 20, 15, 40, 1);
    text(c, '任務板 QUEST', w / 2, 20.5, '#ffe08a', `900 6px ${FONT_TC}`);
    // 任務單
    QUESTS.forEach(([l1, l2, col], k) => {
      const col3 = k % 3;
      const row = Math.floor(k / 3);
      const x = 9 + col3 * 28 + (k === 4 ? 1 : 0);
      const y = 27 + row * 18 + (k % 2) * 1;
      const gold = k === 2;
      if (gold) px(c, '#d9a83a', x - 1, y - 1, 26, 17);
      px(c, 'rgba(0,0,0,0.18)', x + 1, y + 1, 24, 15);
      px(c, col, x, y, 24, 15);
      px(c, 'rgba(0,0,0,0.08)', x, y + 13, 24, 2);
      text(c, l1, x + 12, y + 5, '#4a3020', `900 6px ${FONT_TC}`, 'center', 22);
      text(c, l2, x + 12, y + 11, gold ? '#c0392b' : '#4a3020', `900 6px ${FONT_TC}`, 'center', 22);
      disc(c, k % 2 ? '#3f74c4' : '#d9413a', x + 12, y, 1);
    });
    // 一張翹起來的角、一張掉在腳邊
    poly(c, [[w - 14, 63], [w - 8, 63], [w - 11, 58]], '#fbf3dc');
    // 腳邊的草
    for (const x of [4, 12, w - 14, w - 4]) {
      px(c, '#5f9e4c', x, h - 4, 2, 4);
      px(c, '#79b860', x + 2, h - 3, 2, 3);
    }
  });
}
function drawBoard(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = IK.board.x * T - BOARD_W / 2;
  const by = IK.board.line * T;
  px(c, 'rgba(0,0,0,0.2)', x0 + 4, by - 2, BOARD_W - 8, 3);
  blit(c, boardSprite(), x0, by);
  // 屋頂上的橘貓（尾巴會甩）＝「幫奶奶找貓」的那隻
  const cx = Math.round(x0 + BOARD_W - 22);
  const cy = Math.round(by - BOARD_H + 1);
  const sw = Math.sin(d.seconds * 2.2);
  c.strokeStyle = '#e0852e';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx + 5, cy);
  c.quadraticCurveTo(cx + 10, cy - 1, cx + 10 + sw * 2, cy - 6);
  c.stroke();
  ell(c, cx, cy - 2, 6, 3.2, '#f0a04a');
  ell(c, cx - 5, cy - 5, 3.5, 3, '#f0a04a');
  poly(c, [[cx - 8, cy - 6], [cx - 8, cy - 10], [cx - 5.5, cy - 7]], '#f0a04a');
  poly(c, [[cx - 4, cy - 7], [cx - 2, cy - 10], [cx - 1.5, cy - 6]], '#f0a04a');
  px(c, '#c86a20', cx - 1, cy - 4, 1, 3);
  px(c, '#c86a20', cx + 2, cy - 4, 1, 3);
  const blink = d.seconds % 4 < 0.15;
  px(c, '#2a2a2a', cx - 7, cy - 5, 1, blink ? 0.5 : 1);
  px(c, '#2a2a2a', cx - 4, cy - 5, 1, blink ? 0.5 : 1);
  px(c, '#ffb0b0', cx - 6, cy - 4, 1, 1);
}

// ── 露天酒館：木椅（人坐在椅子前面）、木桌（果汁杯、茶杯、攤開的地圖、羽毛筆、小提燈）──
function drawTavernChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 7, by + 1, 14, 2);
  px(c, '#5a3a22', cx - 7, by - 19, 2, 20);
  px(c, '#5a3a22', cx + 5, by - 19, 2, 20);
  px(c, '#8a5a34', cx - 7, by - 20, 14, 3);
  px(c, '#b07a46', cx - 7, by - 20, 14, 1);
  for (const sx of [-3, 0, 3]) px(c, '#7a4e2c', cx + sx - 1, by - 17, 2, 9);
  px(c, '#8a5a34', cx - 7, by - 5, 14, 3);
  px(c, '#b07a46', cx - 7, by - 5, 14, 1);
}
function drawTavernTable(c: CanvasRenderingContext2D, x: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(TAVERN_TABLE_Y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(0,0,0,0.22)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a3a22', cx - half + 2, by - 6, 3, 7);
  px(c, '#5a3a22', cx + half - 5, by - 6, 3, 7);
  px(c, '#9a6438', cx - half, by - 12, half * 2, 7);
  px(c, '#c08a52', cx - half, by - 12, half * 2, 1);
  for (let xx = cx - half + 8; xx < cx + half; xx += 9) px(c, '#86562f', xx, by - 11, 1, 6);
  px(c, '#6e4626', cx - half, by - 6, half * 2, 2);
  // 攤開的地圖（羊皮紙、紅色的叉叉、虛線）
  const mx = cx + (k ? 2 : -8);
  px(c, '#e8d5a8', mx - 1, by - 13, 15, 7);
  px(c, '#f4e6c0', mx, by - 13, 13, 6);
  px(c, '#7aa86a', mx + 2, by - 12, 4, 2);
  px(c, '#6aa8d8', mx + 8, by - 10, 3, 2);
  for (let j = 0; j < 4; j += 1) px(c, '#a0683a', mx + 3 + j * 2, by - 9 + (j % 2), 1, 1);
  px(c, '#d9413a', mx + 10, by - 12, 1, 1);
  px(c, '#d9413a', mx + 11, by - 11, 1, 1);
  px(c, '#d9413a', mx + 11, by - 12, 1, 1);
  px(c, '#d9413a', mx + 10, by - 11, 1, 1);
  // 木杯（柳橙汁）、茶杯（冒熱氣）
  const jx = cx + (k ? -half + 4 : half - 10);
  px(c, '#7a4e2c', jx, by - 19, 6, 8);
  px(c, '#a06a3c', jx, by - 19, 1, 8);
  px(c, '#3a3d45', jx, by - 17, 6, 1);
  px(c, '#3a3d45', jx, by - 13, 6, 1);
  px(c, '#ffa63c', jx + 1, by - 19, 4, 1);
  px(c, '#7a4e2c', jx + 6, by - 17, 2, 4);
  const tx = cx + (k ? half - 10 : -half + 5);
  px(c, '#f4f0e6', tx, by - 15, 6, 4);
  px(c, '#8a5a2a', tx + 1, by - 15, 4, 1);
  px(c, '#f4f0e6', tx + 6, by - 14, 1, 2);
  px(c, '#e0dcd2', tx - 1, by - 12, 8, 1);
  const t = (d.seconds * 0.6 + k * 0.5) % 1;
  px(c, `rgba(255,255,255,${a2(0.6 * (1 - t))})`, Math.round(tx + 2 + Math.sin(d.seconds * 2 + k) * 1.5), Math.round(by - 18 - t * 7), 2, 2);
  // 羽毛筆、墨水瓶
  const qx = cx + (k ? -4 : 6);
  px(c, '#1f2752', qx, by - 15, 3, 3);
  px(c, '#f4f0e6', qx + 2, by - 21, 1, 7);
  px(c, '#f4f0e6', qx + 3, by - 21, 1, 4);
  // 小提燈
  const lx = cx + (k ? 9 : -13);
  px(c, '#2f2f36', lx, by - 20, 5, 1);
  px(c, '#2f2f36', lx, by - 14, 5, 2);
  px(c, d.night ? '#ffe9a0' : '#f6d27a', lx + 1, by - 19, 3, 5);
  px(c, '#2f2f36', lx + 2, by - 22, 1, 2);
  if (d.night) glow(c, lx + 2, by - 16, 16, '255, 200, 120', 0.45);
}
// 木桶、木箱、乾草捆
function drawBarrel(c: CanvasRenderingContext2D, x: number, by: number): void {
  ell(c, x, by, 7, 2, 'rgba(0,0,0,0.22)');
  px(c, '#8a5a34', x - 6, by - 16, 12, 16);
  px(c, '#a8703f', x - 6, by - 16, 3, 16);
  px(c, '#6e4626', x + 3, by - 16, 3, 16);
  px(c, '#3a3d45', x - 6, by - 13, 12, 1);
  px(c, '#3a3d45', x - 6, by - 4, 12, 1);
  ell(c, x, by - 16, 6, 2, '#b07a46');
  ell(c, x, by - 16, 4.5, 1.2, '#9a6438');
}
function drawCrate(c: CanvasRenderingContext2D, x: number, by: number, s = 12): void {
  px(c, 'rgba(0,0,0,0.22)', x - s / 2, by - 1, s + 2, 3);
  px(c, '#b5844f', x - s / 2, by - s, s, s);
  px(c, '#8a5a34', x - s / 2, by - s, s, 1);
  px(c, '#8a5a34', x - s / 2, by - 1, s, 1);
  px(c, '#8a5a34', x - s / 2, by - s, 1, s);
  px(c, '#8a5a34', x + s / 2 - 1, by - s, 1, s);
  c.strokeStyle = '#8a5a34';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - s / 2 + 1, by - 1);
  c.lineTo(x + s / 2 - 1, by - s + 1);
  c.stroke();
}
function drawHay(c: CanvasRenderingContext2D, x: number, by: number): void {
  ell(c, x, by, 9, 2.5, 'rgba(0,0,0,0.2)');
  px(c, '#d9b25a', x - 9, by - 12, 18, 12);
  px(c, '#e8c878', x - 9, by - 12, 18, 2);
  for (let k = -8; k < 9; k += 3) px(c, '#c49a44', x + k, by - 10, 1, 9);
  px(c, '#a8802f', x - 9, by - 8, 18, 1);
  px(c, '#a8802f', x - 9, by - 4, 18, 1);
}
// 盆栽、酒館的小黑板（今日推薦）
function drawPot(c: CanvasRenderingContext2D, x: number, by: number): void {
  ell(c, x, by, 6, 2, 'rgba(0,0,0,0.2)');
  px(c, '#b5603a', x - 5, by - 8, 10, 8);
  px(c, '#d27a4a', x - 6, by - 9, 12, 2);
  disc(c, '#3f8a3c', x, by - 15, 6);
  disc(c, '#56a24e', x - 2, by - 17, 4);
  px(c, '#ff6b8a', x + 2, by - 18, 2, 2);
  px(c, '#ffd24a', x - 3, by - 14, 2, 2);
}
function drawMenuBoard(c: CanvasRenderingContext2D, x: number, by: number): void {
  px(c, 'rgba(0,0,0,0.2)', x - 9, by - 1, 18, 2);
  px(c, '#6e4626', x - 9, by - 24, 2, 24);
  px(c, '#6e4626', x + 7, by - 24, 2, 24);
  px(c, '#6e4626', x - 9, by - 25, 18, 2);
  px(c, '#2f3a30', x - 7, by - 23, 14, 18);
  text(c, '本日', x, by - 19, '#f4f0e6', `900 4px ${FONT_TC}`);
  text(c, '推薦', x, by - 14.5, '#f4f0e6', `900 4px ${FONT_TC}`);
  px(c, '#ffa63c', x - 4, by - 10, 3, 3);
  px(c, '#8ad06a', x + 1, by - 10, 3, 3);
}
type Clutter = [number, number, 'barrel' | 'crate' | 'hay' | 'crate2' | 'pot' | 'menu'];
const CLUTTER: Clutter[] = [
  [36.9, 19.6, 'barrel'],
  [37.7, 19.9, 'crate'],
  [37.2, 20.5, 'barrel'],
  [19.3, 18.6, 'crate2'],
  [6.6, 17.2, 'hay'],
  [1.8, 17.6, 'hay'],
  [11.1, 37.3, 'barrel'],
  [19.0, 37.3, 'crate'],
  [53.4, 37.3, 'barrel'],
  [45.7, 37.3, 'crate'],
  [55.0, 16.4, 'crate'],
  [44.6, 16.2, 'barrel'],
  [1.6, 33.4, 'barrel'],
  [25.7, 19.5, 'pot'],
  [30.3, 19.5, 'pot'],
  [34.9, 23.0, 'menu'],
];
function drawClutter(c: CanvasRenderingContext2D, x: number, y: number, k: Clutter[2]): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  if (k === 'barrel') drawBarrel(c, cx, by);
  else if (k === 'hay') drawHay(c, cx, by);
  else if (k === 'crate') drawCrate(c, cx, by);
  else if (k === 'pot') drawPot(c, cx, by);
  else if (k === 'menu') drawMenuBoard(c, cx, by);
  else {
    drawCrate(c, cx, by, 12);
    drawCrate(c, cx + 2, by - 12, 10);
  }
}

// ── 噴水池：石頭水池、中間兩層的水盤、往上噴的水、會擴散的漣漪 ──
function drawFountain(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.fountain.x * T;
  const cy = IK.fountain.y * T;
  const rx = IK.fountain.rx * T;
  const ry = IK.fountain.ry * T;
  const s = d.seconds;
  // 池壁（後面）＋水
  ell(c, cx, cy + 4, rx + 2, ry + 2, 'rgba(0,0,0,0.18)');
  ell(c, cx, cy - 2, rx, ry, '#c8c0b0');
  ell(c, cx, cy - 1, rx - 4, ry - 3, '#4ea8d8');
  ell(c, cx, cy, rx - 6, ry - 5, '#6cc0e8');
  // 漣漪
  for (let k = 0; k < 3; k += 1) {
    const t = (s * 0.5 + k / 3) % 1;
    c.strokeStyle = `rgba(255,255,255,${a2(0.7 * (1 - t))})`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(cx, cy, 6 + t * (rx - 12), 2 + t * (ry - 7), 0, 0, Math.PI * 2);
    c.stroke();
  }
  // 池底的硬幣（閃一下）
  for (const [dx, dy] of [[-18, 2], [14, -3], [22, 3], [-8, -5]] as const) {
    const tw = Math.sin(s * 2 + dx) > 0.7;
    px(c, tw ? '#fff6c0' : '#d9a83a', cx + dx, cy + dy, 2, 1);
  }
  // 池壁（前面那半圈）：石塊
  c.save();
  c.beginPath();
  c.rect(cx - rx - 2, cy - 2, rx * 2 + 4, ry + 12);
  c.clip();
  c.strokeStyle = '#b5ad9c';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(cx, cy - 2, rx - 2, ry - 2, 0, 0, Math.PI);
  c.stroke();
  c.restore();
  for (let k = 0; k <= 12; k += 1) {
    const a = (k / 12) * Math.PI;
    const x = cx + Math.cos(a) * (rx - 1);
    const y = cy - 2 + Math.sin(a) * (ry - 1);
    px(c, '#9a9282', Math.round(x), Math.round(y), 1, 7);
  }
  c.fillStyle = '#b5ad9c';
  c.beginPath();
  c.ellipse(cx, cy + 3, rx, ry, 0, 0, Math.PI);
  c.lineTo(cx - rx, cy - 2);
  c.ellipse(cx, cy - 2, rx, ry, 0, Math.PI, 0, true);
  c.closePath();
  c.fill();
  c.strokeStyle = '#dcd4c4';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, cy - 2, rx, ry, 0, 0, Math.PI);
  c.stroke();
  for (let k = 1; k < 10; k += 1) {
    const a = (k / 10) * Math.PI;
    px(c, '#8f8778', Math.round(cx + Math.cos(a) * rx), Math.round(cy - 1 + Math.sin(a) * ry), 1, 4);
  }
  // 中間的柱子、兩層水盤
  px(c, '#a8a090', cx - 3, cy - 24, 6, 24);
  px(c, '#d0c8b8', cx - 3, cy - 24, 2, 24);
  ell(c, cx, cy - 22, 13, 4, '#b5ad9c');
  ell(c, cx, cy - 23, 11, 2.8, '#6cc0e8');
  ell(c, cx, cy - 20, 13, 2.5, 'rgba(0,0,0,0)');
  px(c, '#a8a090', cx - 2, cy - 34, 4, 11);
  ell(c, cx, cy - 34, 7, 2.5, '#b5ad9c');
  ell(c, cx, cy - 35, 5.5, 1.6, '#6cc0e8');
  // 往上噴、往下落的水
  const top = cy - 44 - Math.sin(s * 3) * 1.5;
  px(c, 'rgba(220,245,255,0.9)', cx - 1, top, 2, cy - 35 - top);
  for (const side of [-1, 1]) {
    c.strokeStyle = 'rgba(200,238,255,0.85)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx, top + 1);
    c.quadraticCurveTo(cx + side * 6, top - 2, cx + side * 7, cy - 34);
    c.stroke();
    c.beginPath();
    c.moveTo(cx + side * 9, cy - 23);
    c.quadraticCurveTo(cx + side * 15, cy - 22, cx + side * 17, cy - 8);
    c.stroke();
  }
  // 水珠
  for (let k = 0; k < 10; k += 1) {
    const t = (s * 0.9 + k / 10) % 1;
    const side = k % 2 ? 1 : -1;
    const x = cx + side * (6 + t * 12);
    const y = cy - 22 + t * t * 18;
    px(c, `rgba(255,255,255,${a2(0.9 - t * 0.5)})`, Math.round(x), Math.round(y), 1, 2);
  }
  // 落水處的白色水花
  for (const side of [-1, 1]) ell(c, cx + side * 17, cy - 7, 3 + Math.sin(s * 5 + side) * 0.8, 1.2, 'rgba(255,255,255,0.75)');
}
// 花圃（木框、彩色的花）
function drawFlowerBed(c: CanvasRenderingContext2D, x: number, y: number, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  ell(c, cx, by, 15, 4, 'rgba(0,0,0,0.18)');
  px(c, '#7a4e2c', cx - 14, by - 6, 28, 6);
  px(c, '#a06a3c', cx - 14, by - 6, 28, 1);
  px(c, '#6a4a2e', cx - 13, by - 8, 26, 3);
  for (let j = 0; j < 9; j += 1) {
    const fx = cx - 12 + j * 3;
    const fy = by - 10 - ((j * 5 + k) % 3);
    px(c, '#4f9a48', fx, fy, 2, 4);
    px(c, pick(['#ff6b8a', '#ffd24a', '#ffffff', '#c58aff', '#ff9a3c'], j + k, '#ff6b8a'), fx - 1, fy - 2, 3, 2);
  }
}

// ── 西邊：風車（扇葉會轉）、麥田的柵欄和稻草人、大樹、水井 ──
const MILL_W = 64;
const MILL_H = 92;
function millSprite(): HTMLCanvasElement {
  return cached('ik-mill', MILL_W, MILL_H, (c) => {
    const w = MILL_W;
    const h = MILL_H;
    // 塔身（往上變窄的石塔）
    const body = () => {
      c.beginPath();
      c.moveTo(14, h);
      c.lineTo(20, 34);
      c.lineTo(44, 34);
      c.lineTo(50, h);
      c.closePath();
    };
    body();
    c.fillStyle = '#e8dcc0';
    c.fill();
    c.save();
    body();
    c.clip();
    for (let y = 36, row = 0; y < h; y += 6, row += 1) {
      px(c, '#cbbd9e', 0, y + 5, w, 1);
      for (let x = (row % 2) * 6; x < w; x += 12) px(c, '#cbbd9e', x, y, 1, 6);
    }
    px(c, 'rgba(0,0,0,0.12)', 38, 34, 14, h - 34);
    px(c, 'rgba(255,255,255,0.25)', 18, 34, 5, h - 34);
    c.restore();
    // 門、窗
    px(c, '#5a3a22', 26, h - 20, 12, 20);
    disc(c, '#5a3a22', 32, h - 20, 6);
    px(c, '#8a5a34', 27, h - 19, 10, 19);
    disc(c, '#8a5a34', 32, h - 20, 5);
    px(c, '#5a3a22', 32, h - 24, 1, 24);
    px(c, '#5a3a22', 28, 54, 8, 9);
    px(c, '#86aecb', 29, 55, 6, 7);
    px(c, '#5a3a22', 31, 55, 1, 7);
    // 屋頂（尖尖的木瓦）
    poly(c, [[14, 38], [32, 8], [50, 38]], '#8a4a30');
    poly(c, [[32, 8], [50, 38], [33, 38]], '#6e3a24');
    for (let y = 14; y < 38; y += 5) {
      const half = ((y - 8) / 30) * 18;
      px(c, '#a85a3a', 32 - half, y, half * 2, 1);
    }
    px(c, '#5a3a22', 13, 37, 38, 3);
    // 扇葉的軸
    disc(c, '#5a3a22', 32, 28, 4);
  });
}
function drawMill(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.windmill.x * T;
  const by = IK.windmill.line * T;
  ell(c, cx, by, 22, 4, 'rgba(0,0,0,0.2)');
  blit(c, millSprite(), cx - MILL_W / 2, by);
  const hx = cx;
  const hy = by - MILL_H + 28;
  const rot = d.seconds * 0.7;
  for (let k = 0; k < 4; k += 1) {
    c.save();
    c.translate(hx, hy);
    c.rotate(rot + (k * Math.PI) / 2);
    c.fillStyle = '#5a3a22';
    c.fillRect(-1, -38, 2, 38);
    // 格子帆
    c.fillStyle = 'rgba(245,236,214,0.92)';
    c.fillRect(1, -37, 8, 28);
    c.fillStyle = '#8a5a34';
    for (let y = -37; y <= -9; y += 7) c.fillRect(1, y, 8, 1);
    c.fillRect(5, -37, 1, 28);
    c.fillRect(9, -37, 1, 28);
    c.restore();
  }
  disc(c, '#3a2414', Math.round(hx), Math.round(hy), 3);
  disc(c, '#d9a83a', Math.round(hx), Math.round(hy), 1);
}
// 柵欄：橫的一段（y 是地面線）、直的一段
function fenceH(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  const by = Math.round(y * T);
  for (let x = Math.round(x0 * T); x <= x1 * T; x += 12) {
    px(c, '#7a4e2c', x, by - 12, 3, 13);
    px(c, '#a8703f', x, by - 12, 1, 13);
    px(c, '#5a3a22', x, by - 13, 3, 1);
  }
  px(c, '#9a6438', Math.round(x0 * T), by - 10, Math.round((x1 - x0) * T) + 3, 2);
  px(c, '#9a6438', Math.round(x0 * T), by - 5, Math.round((x1 - x0) * T) + 3, 2);
  px(c, '#c08a52', Math.round(x0 * T), by - 10, Math.round((x1 - x0) * T) + 3, 1);
}
function fenceV(c: CanvasRenderingContext2D, x: number, y0: number, y1: number): void {
  const cx = Math.round(x * T);
  for (let y = Math.round(y0 * T); y <= y1 * T; y += 10) {
    px(c, '#7a4e2c', cx - 1, y - 12, 3, 13);
    px(c, '#a8703f', cx - 1, y - 12, 1, 13);
  }
  px(c, '#9a6438', cx, Math.round(y0 * T) - 10, 1, Math.round((y1 - y0) * T) + 2);
}
function drawScarecrow(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(12.4 * T);
  const by = Math.round(14.2 * T);
  const sway = Math.round(Math.sin(d.seconds * 1.2) * 1);
  px(c, 'rgba(0,0,0,0.2)', cx - 4, by - 1, 9, 2);
  px(c, '#7a4e2c', cx, by - 26, 2, 26);
  px(c, '#7a4e2c', cx - 10, by - 20, 22, 2);
  // 衣服、補丁
  px(c, '#4f74b8', cx - 5, by - 21, 12, 11);
  px(c, '#e0c060', cx + 2, by - 17, 3, 3);
  px(c, '#d9b25a', cx - 10 + sway, by - 19, 4, 2);
  px(c, '#d9b25a', cx + 8 + sway, by - 19, 4, 2);
  // 頭（麻布袋）、草帽
  disc(c, '#e8d4a8', cx + 1, by - 25, 4);
  px(c, '#3a2a1a', cx - 1, by - 26, 1, 1);
  px(c, '#3a2a1a', cx + 2, by - 26, 1, 1);
  px(c, '#3a2a1a', cx, by - 24, 2, 1);
  px(c, '#d9b25a', cx - 6, by - 29, 14, 2);
  px(c, '#e8c878', cx - 2, by - 33, 7, 4);
  px(c, '#c0504d', cx - 2, by - 30, 7, 1);
  // 停在手上的小鳥
  px(c, '#6a5040', cx + 10, by - 23, 3, 2);
  px(c, '#6a5040', cx + 12, by - 24, 1, 1);
}

// 大樹（綠色的大橡樹，掛著紅果子）
const TREE_W = 144;
const TREE_H = 124;
function treeSprite(): HTMLCanvasElement {
  return cached('ik-tree', TREE_W, TREE_H, (c) => {
    const rand = seeded(311);
    const cx = TREE_W / 2;
    const by = TREE_H;
    // 根、樹幹
    c.fillStyle = '#6b4a2e';
    c.beginPath();
    c.moveTo(cx - 22, by - 1);
    c.quadraticCurveTo(cx - 9, by - 6, cx - 8, by - 26);
    c.lineTo(cx - 7, by - 56);
    c.lineTo(cx + 7, by - 56);
    c.lineTo(cx + 8, by - 26);
    c.quadraticCurveTo(cx + 9, by - 6, cx + 24, by - 1);
    c.closePath();
    c.fill();
    px(c, '#8a6440', cx - 6, by - 50, 3, 44);
    px(c, '#4e341e', cx + 4, by - 50, 2, 46);
    px(c, '#4e341e', cx - 1, by - 30, 3, 4);
    c.strokeStyle = '#6b4a2e';
    c.lineWidth = 4;
    for (const [dx, dy] of [[-34, -70], [32, -72], [-14, -90], [16, -92]] as const) {
      c.beginPath();
      c.moveTo(cx, by - 50);
      c.quadraticCurveTo(cx + dx * 0.3, by - 64, cx + dx, by + dy);
      c.stroke();
    }
    // 樹冠
    const blobs: [number, number, number, string][] = [
      [-42, -64, 20, '#2f6e34'],
      [42, -64, 20, '#2f6e34'],
      [0, -80, 34, '#3a7e3c'],
      [-26, -90, 24, '#3a7e3c'],
      [26, -90, 24, '#3a7e3c'],
      [-36, -72, 16, '#4a9446'],
      [34, -74, 17, '#4a9446'],
      [-10, -96, 20, '#4a9446'],
      [14, -98, 17, '#56a24e'],
      [0, -70, 20, '#468e42'],
      [-20, -104, 11, '#68b45a'],
      [18, -106, 10, '#68b45a'],
      [-40, -76, 8, '#68b45a'],
      [42, -76, 7, '#68b45a'],
    ];
    for (const [dx, dy, r, col] of blobs) disc(c, col, cx + dx, by + dy, r);
    for (let i = 0; i < 90; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand());
      const x = cx + Math.cos(a) * rr * 54;
      const y = by - 84 + Math.sin(a) * rr * 28;
      px(c, rand() < 0.7 ? '#7cc46a' : '#2f6e34', Math.round(x), Math.round(y), 2, 1);
    }
    // 紅果子
    for (let i = 0; i < 14; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = 0.4 + rand() * 0.55;
      const x = Math.round(cx + Math.cos(a) * rr * 48);
      const y = Math.round(by - 80 + Math.sin(a) * rr * 24);
      disc(c, '#d9413a', x, y, 2);
      px(c, '#ff9a8a', x - 1, y - 1, 1, 1);
    }
    // 樹幹上刻的字（原創的小塗鴉：愛心）
    px(c, '#3e2814', cx - 2, by - 22, 1, 1);
    px(c, '#3e2814', cx + 1, by - 22, 1, 1);
    px(c, '#3e2814', cx - 2, by - 21, 4, 1);
    px(c, '#3e2814', cx - 1, by - 20, 2, 1);
  });
}
function drawTree(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.tree.x * T;
  const by = IK.tree.line * T;
  ell(c, cx, by, 34, 7, 'rgba(20,60,20,0.25)');
  blit(c, treeSprite(), cx - TREE_W / 2, by);
  // 飄下來的葉子
  for (let i = 0; i < 4; i += 1) {
    const t = (d.seconds * 0.12 + i / 4) % 1;
    const x = cx - 30 + ((i * 23) % 60) + Math.sin(t * 8 + i) * 6;
    const y = by - 70 + t * 78;
    px(c, `rgba(110,180,80,${a2(1 - t * 0.6)})`, Math.round(x), Math.round(y), 2, 1);
  }
}
const WELL_W = 40;
const WELL_H = 48;
function wellSprite(): HTMLCanvasElement {
  return cached('ik-well', WELL_W, WELL_H, (c) => {
    const w = WELL_W;
    const h = WELL_H;
    // 柱子、小屋頂、轆轤、繩子和水桶
    px(c, '#5a3a22', 5, 8, 3, h - 16);
    px(c, '#5a3a22', w - 8, 8, 3, h - 16);
    poly(c, [[0, 12], [w / 2, 0], [w, 12]], '#9a4230');
    poly(c, [[w / 2, 0], [w, 12], [w / 2, 12]], '#7a3424');
    px(c, '#6e2e22', 0, 11, w, 2);
    px(c, '#7a4e2c', 6, 16, w - 12, 3);
    px(c, '#3a3d45', w - 6, 15, 3, 2);
    px(c, '#c8b48a', w / 2, 19, 1, 8);
    px(c, '#8a5a34', w / 2 - 3, 27, 7, 5);
    px(c, '#3a3d45', w / 2 - 3, 28, 7, 1);
    // 石頭井身（前面）
    ell(c, w / 2, 32, 16, 4, '#8f897f');
    ell(c, w / 2, 32, 13, 2.6, '#2a4a5a');
    px(c, '#a39d92', 4, 32, w - 8, h - 34);
    for (let y = 33, row = 0; y < h - 2; y += 4, row += 1) {
      for (let x = 4 + (row % 2) * 3; x < w - 4; x += 6) {
        px(c, row % 2 ? '#b8b2a6' : '#aaa498', x, y, 5, 3);
      }
    }
    px(c, 'rgba(0,0,0,0.15)', w - 10, 32, 6, h - 34);
  });
}
function drawWell(c: CanvasRenderingContext2D): void {
  const cx = IK.well.x * T;
  const by = IK.well.line * T;
  ell(c, cx, by, 18, 3.5, 'rgba(0,0,0,0.2)');
  blit(c, wellSprite(), cx - WELL_W / 2, by);
}

// ── 民宅（茅草屋頂、木骨架白牆、煙囪；晚上窗戶亮）──
const HOUSE_W = 80;
const HOUSE_H = 72;
const HOUSE_WALLS = ['#f3e6c8', '#f6dccb', '#e8e2c8', '#f0e0bc'];
function houseSprite(seed: number, lit: boolean): HTMLCanvasElement {
  return cached(`ik-house-${seed}-${lit ? 'n' : 'd'}`, HOUSE_W, HOUSE_H, (c) => {
    const rand = seeded(seed * 131);
    const w = HOUSE_W;
    const h = HOUSE_H;
    const wall = pick(HOUSE_WALLS, seed, '#f3e6c8');
    const doorLeft = seed % 2 === 1;
    // 牆、木骨架、石頭地基
    px(c, wall, 8, 36, w - 16, h - 36);
    px(c, '#6e4626', 8, 36, 3, h - 36);
    px(c, '#6e4626', w - 11, 36, 3, h - 36);
    px(c, '#6e4626', 8, 52, w - 16, 2);
    px(c, '#8f897f', 6, h - 6, w - 12, 6);
    for (let x = 7; x < w - 8; x += 7) px(c, '#a39d92', x, h - 5, 6, 3);
    // 門
    const dx = doorLeft ? 16 : w - 30;
    px(c, '#4e341e', dx - 1, h - 26, 16, 21);
    disc(c, '#4e341e', dx + 7, h - 26, 8);
    px(c, '#8a5a34', dx, h - 26, 14, 20);
    disc(c, '#8a5a34', dx + 7, h - 26, 7);
    for (let x = dx + 3; x < dx + 14; x += 4) px(c, '#6e4626', x, h - 31, 1, 25);
    px(c, '#e8c25a', dx + 11, h - 16, 2, 2);
    // 窗（兩扇，花台）
    const wx = doorLeft ? [38, 56] : [14, 32];
    for (const x of wx) {
      win(c, x, 42, 12, 11, lit, seed % 2 ? '#c0504d' : '#4f7ab8');
      flowerBox(c, x, 55, 12, seed + x);
    }
    // 茅草屋頂（厚厚圓圓的）
    const roof = () => {
      c.beginPath();
      c.moveTo(0, 42);
      c.quadraticCurveTo(2, 34, 12, 14);
      c.quadraticCurveTo(w / 2, 4, w - 12, 14);
      c.quadraticCurveTo(w - 2, 34, w, 42);
      c.quadraticCurveTo(w / 2, 46, 0, 42);
      c.closePath();
    };
    roof();
    c.fillStyle = '#d4aa52';
    c.fill();
    c.save();
    roof();
    c.clip();
    for (let y = 6; y < 46; y += 4) {
      for (let x = (y % 8) / 2; x < w; x += 3) {
        const t = rand();
        px(c, t < 0.4 ? '#c49a44' : t < 0.75 ? '#e2bc66' : '#b48a38', x, y + Math.floor(rand() * 2), 1, 3);
      }
    }
    px(c, 'rgba(255,240,200,0.18)', 0, 0, w / 2, 24);
    px(c, 'rgba(0,0,0,0.12)', 0, 38, w, 8);
    c.restore();
    // 屋脊
    c.strokeStyle = '#a8802f';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(12, 15);
    c.quadraticCurveTo(w / 2, 5, w - 12, 15);
    c.stroke();
    // 煙囪
    const chx = doorLeft ? w - 24 : 16;
    px(c, '#8f897f', chx, 2, 9, 16);
    px(c, '#a39d92', chx - 1, 0, 11, 3);
    for (let y = 5; y < 18; y += 4) px(c, '#7a756c', chx, y, 9, 1);
    // 牆角的長春藤（偶數的房子）
    if (seed % 2 === 0) {
      for (let k = 0; k < 18; k += 1) px(c, k % 3 ? '#4f9a48' : '#6ab45a', w - 12 + ((k * 3) % 4), 40 + k * 1.6, 3, 2);
    }
  });
}
function drawHouse(c: CanvasRenderingContext2D, k: number, d: DrawCtx): void {
  const hs = IK.houses[k];
  if (!hs) return;
  const cx = hs.x * T;
  const by = hs.line * T;
  px(c, 'rgba(0,0,0,0.2)', cx - HOUSE_W / 2 + 6, by - 1, HOUSE_W - 12, 3);
  blit(c, houseSprite(hs.seed, d.night), cx - HOUSE_W / 2, by);
  const chx = cx - HOUSE_W / 2 + (hs.seed % 2 === 1 ? HOUSE_W - 20 : 20);
  for (let j = 0; j < 3; j += 1) {
    const t = (d.seconds * 0.22 + j / 3 + k * 0.17) % 1;
    ell(c, chx + Math.sin(t * 5 + j) * 2 + t * 6, by - HOUSE_H - t * 22, 2 + t * 3, 1.5 + t * 2.5, `rgba(240,240,245,${a2(0.6 * (1 - t))})`);
  }
}

// ── 三家店＋武器屋 ──
const SHOP_W = 96;
type ShopKey = 'meat' | 'jelly' | 'herb';
const SHOP_H: Record<ShopKey | 'weapon', number> = { meat: 84, jelly: 90, herb: 92, weapon: 88 };
const KEEPERS: Record<ShopKey | 'weapon', { hair: string; hairLight: string; shirt: string; shirtShade: string }> = {
  meat: { hair: '#5a3a22', hairLight: '#7a5232', shirt: '#f4efe6', shirtShade: '#d8d0c0' },
  jelly: { hair: '#f29ac0', hairLight: '#ffc0da', shirt: '#6ac8d8', shirtShade: '#4aa8b8' },
  herb: { hair: '#d8d8d8', hairLight: '#f0f0f0', shirt: '#4f8a4a', shirtShade: '#3f7a3a' },
  weapon: { hair: '#c0503a', hairLight: '#e07050', shirt: '#5a5f6e', shirtShade: '#464a58' },
};
function nameBoard(c: CanvasRenderingContext2D, cx: number, y: number, w: number, s: string): void {
  px(c, '#3a2414', cx - w / 2 - 1, y - 1, w + 2, 12);
  px(c, '#7a4e2c', cx - w / 2, y, w, 10);
  px(c, '#a06a3c', cx - w / 2, y, w, 1);
  px(c, '#3a2414', cx - w / 2 + 1, y + 2, 1, 1);
  px(c, '#3a2414', cx + w / 2 - 2, y + 2, 1, 1);
  text(c, s, cx, y + 5.5, '#fff1c8', `900 7px ${FONT_TC}`);
}
// 帶骨大肉（小圖示、烤架上那支都用這個）
function meatIcon(c: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0): void {
  // 骨頭兩端
  for (const s of [-1, 1]) {
    disc(c, '#f4efe0', Math.round(x + s * (r + 3)), Math.round(y - 1), Math.max(1, Math.round(r * 0.35)));
    disc(c, '#f4efe0', Math.round(x + s * (r + 3)), Math.round(y + 1), Math.max(1, Math.round(r * 0.35)));
    px(c, '#f4efe0', Math.round(x + s * (r + 1) - (s < 0 ? 2 : 0)), Math.round(y - 1), 3, 2);
  }
  ell(c, x, y, r + 1, r * 0.75 + 1, '#6a2e1a');
  ell(c, x, y, r, r * 0.75, '#a8502e');
  // 烤得油亮的那一面（轉的時候會跟著移動）
  ell(c, x + Math.sin(turn) * r * 0.4, y - r * 0.25, r * 0.55, r * 0.28, '#d2793e');
  px(c, '#ffd39a', Math.round(x - r * 0.3 + Math.sin(turn) * r * 0.4), Math.round(y - r * 0.4), 2, 1);
}
function meatBack(): HTMLCanvasElement {
  const h = SHOP_H.meat;
  return cached('ik-shop-meat-b', SHOP_W, h, (c) => {
    // 後牆（木板）
    px(c, '#8a5a34', 8, 30, SHOP_W - 16, h - 30);
    for (let x = 8; x < SHOP_W - 8; x += 6) px(c, '#7a4e2c', x, 30, 1, h - 30);
    // 掛著的香腸、火腿
    px(c, '#5a3a22', 12, 40, SHOP_W - 24, 1);
    for (let x = 16; x < SHOP_W - 16; x += 7) {
      px(c, '#c8b48a', x + 1, 40, 1, 3);
      ell(c, x + 1.5, 47, 2, 4, '#a0452c');
      px(c, '#c86848', x + 1, 44, 1, 3);
    }
    ell(c, 70, 50, 6, 8, '#b0563a');
    px(c, '#f4efe0', 69, 40, 3, 4);
    // 烤爐（後面亮亮的炭火）
    px(c, '#3a3d45', 14, 56, 34, 14);
    px(c, '#ff8a3c', 16, 58, 30, 3);
    px(c, '#ffd36a', 20, 58, 6, 2);
    px(c, '#ffd36a', 34, 58, 5, 2);
    // 屋頂（木板斜屋頂）
    poly(c, [[0, 34], [10, 18], [SHOP_W - 10, 18], [SHOP_W, 34]], '#6e4626');
    for (let y = 20; y < 34; y += 4) px(c, '#86562f', 4, y, SHOP_W - 8, 1);
    px(c, '#4e341e', 0, 33, SHOP_W, 2);
    // 屋頂上的大招牌：帶骨大肉的圖案＋店名
    px(c, '#3a2414', 14, 0, 68, 19);
    px(c, '#5a3a22', 15, 1, 66, 17);
    px(c, '#d9a83a', 15, 1, 66, 1);
    meatIcon(c, 27, 10, 5);
    text(c, '肉肉燒烤', 56, 10, '#ffe08a', `900 9px ${FONT_TC}`);
    px(c, '#3a2414', 22, 18, 2, 4);
    px(c, '#3a2414', 72, 18, 2, 4);
  });
}
function meatFront(): HTMLCanvasElement {
  const h = SHOP_H.meat;
  return cached('ik-shop-meat-f', SHOP_W, h, (c) => {
    // 紅白條紋遮陽棚（波浪邊）
    for (let x = 6; x < SHOP_W - 6; x += 8) {
      const col = (x / 8) % 2 ? '#f4efe6' : '#d9413a';
      px(c, col, x, 34, 8, 8);
      c.fillStyle = col;
      c.beginPath();
      c.arc(x + 4, 42, 4, 0, Math.PI);
      c.fill();
    }
    px(c, 'rgba(0,0,0,0.15)', 6, 34, SHOP_W - 12, 1);
    // 柱子
    px(c, '#5a3a22', 6, 34, 3, h - 34);
    px(c, '#5a3a22', SHOP_W - 9, 34, 3, h - 34);
    // 吧台、盤子上的肉
    px(c, '#b07a46', 26, h - 22, SHOP_W - 34, 4);
    px(c, '#d29a5e', 26, h - 22, SHOP_W - 34, 1);
    px(c, '#8a5a34', 28, h - 18, SHOP_W - 38, 18);
    for (let x = 32; x < SHOP_W - 12; x += 12) px(c, '#7a4e2c', x, h - 15, 8, 12);
    for (const x of [36, 66]) {
      ell(c, x, h - 23, 9, 2.5, '#e8e4da');
      meatIcon(c, x, h - 26, 4);
    }
    // 吧台上的小黑板：價錢
    px(c, '#8a5a34', SHOP_W - 26, h - 39, 18, 1);
    px(c, '#2f3a30', SHOP_W - 25, h - 38, 16, 12);
    text(c, '100G', SHOP_W - 17, h - 32, '#f4f0e6', `700 5px ${FONT_TC}`);
  });
}
function jellyBack(): HTMLCanvasElement {
  const h = SHOP_H.jelly;
  return cached('ik-shop-jelly-b', SHOP_W, h, (c) => {
    // 牆（奶油粉）、木條
    px(c, '#fbeee6', 8, 40, SHOP_W - 16, h - 40);
    for (const x of [8, 60, SHOP_W - 11]) px(c, '#d9a88a', x, 40, 3, h - 40);
    // 展示窗：一層層彩色果凍杯
    px(c, '#c99a7a', 13, 50, 44, 26);
    px(c, '#fff8f0', 15, 52, 40, 22);
    const COLS = ['#5ab8f0', '#7ad86a', '#f29ac0', '#ffd24a', '#b48aff'];
    for (const [y, off] of [[61, 0], [72, 2]] as const) {
      px(c, '#d9a88a', 15, y, 40, 2);
      for (let k = 0; k < 6; k += 1) {
        const x = 17 + k * 6 + off;
        if (x > 50) continue;
        px(c, 'rgba(255,255,255,0.8)', x, y - 6, 5, 6);
        px(c, pick(COLS, k + off, '#5ab8f0'), x, y - 5, 5, 5);
        px(c, 'rgba(255,255,255,0.7)', x + 1, y - 4, 1, 2);
      }
    }
    // 門（淺藍、圓窗）
    px(c, '#4a8aa8', 66, 56, 18, h - 56);
    disc(c, '#4a8aa8', 75, 56, 9);
    px(c, '#7ac4dc', 67, 56, 16, h - 56);
    disc(c, '#7ac4dc', 75, 56, 8);
    disc(c, '#fff8f0', 75, 60, 4);
    px(c, '#ffd24a', 80, 74, 2, 2);
    // 果凍屋頂：半透明的藍綠色圓頂，邊緣滴下來
    const roof = () => {
      c.beginPath();
      c.moveTo(0, 44);
      c.quadraticCurveTo(4, 8, SHOP_W / 2, 6);
      c.quadraticCurveTo(SHOP_W - 4, 8, SHOP_W, 44);
      c.closePath();
    };
    roof();
    c.fillStyle = '#3aa8bc';
    c.fill();
    c.save();
    roof();
    c.clip();
    const g = c.createLinearGradient(0, 6, 0, 44);
    g.addColorStop(0, '#9ae8f2');
    g.addColorStop(1, '#4cc0d0');
    c.fillStyle = g;
    c.fillRect(2, 8, SHOP_W - 4, 36);
    // 果凍裡面的小泡泡
    for (const [x, y, r] of [[22, 30, 2], [70, 24, 3], [50, 36, 1], [34, 18, 1], [78, 36, 2]] as const) {
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
    // 亮亮的反光
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(SHOP_W / 2, 46, 34, Math.PI * 1.2, Math.PI * 1.45);
    c.stroke();
    // 滴下來的果凍
    for (const [x, len] of [[8, 4], [18, 7], [30, 3], [46, 6], [60, 4], [74, 8], [88, 3]] as const) {
      px(c, '#4cc0d0', x - 2, 42, 5, len);
      disc(c, '#4cc0d0', x, 42 + len, 2);
      px(c, 'rgba(255,255,255,0.7)', x - 1, 43, 1, Math.max(1, len - 2));
    }
    // 屋頂上的水滴形招牌（原創的小果凍臉）
    poly(c, [[SHOP_W / 2, 0], [SHOP_W / 2 - 6, 10], [SHOP_W / 2 + 6, 10]], '#f29ac0');
    disc(c, '#f29ac0', SHOP_W / 2, 11, 6);
    px(c, '#3a2a3a', SHOP_W / 2 - 3, 10, 1, 2);
    px(c, '#3a2a3a', SHOP_W / 2 + 2, 10, 1, 2);
    px(c, '#ffffff', SHOP_W / 2 - 3, 5, 2, 2);
  });
}
function jellyFront(): HTMLCanvasElement {
  const h = SHOP_H.jelly;
  return cached('ik-shop-jelly-f', SHOP_W, h, (c) => {
    // 粉紅條紋吧台
    px(c, '#f6c8d8', 10, h - 16, 52, 4);
    px(c, '#ffffff', 10, h - 16, 52, 1);
    for (let x = 12; x < 60; x += 6) {
      px(c, (x / 6) % 2 ? '#ffffff' : '#f29ac0', x, h - 12, 6, 12);
    }
    px(c, '#d97aa0', 10, h - 12, 52, 1);
    nameBoard(c, SHOP_W / 2, 30, 48, '史萊姆果凍');
  });
}
function herbBack(): HTMLCanvasElement {
  const h = SHOP_H.herb;
  return cached('ik-shop-herb-b', SHOP_W, h, (c) => {
    const rand = seeded(5151);
    // 牆（深色木板）
    px(c, '#6e5236', 8, 38, SHOP_W - 16, h - 38);
    for (let x = 8; x < SHOP_W - 8; x += 5) px(c, '#5e4430', x, 38, 1, h - 38);
    // 店裡：一層層的瓶瓶罐罐
    px(c, '#3a2a1c', 14, 48, 68, 32);
    const COLS = ['#7ad86a', '#e0a040', '#b48aff', '#5ab8f0', '#f07a6a'];
    for (const y of [58, 68, 78]) {
      px(c, '#8a5a34', 14, y, 68, 2);
      for (let x = 17; x < 78; x += 6 + Math.floor(rand() * 2)) {
        const col = pick(COLS, Math.floor(rand() * COLS.length), '#7ad86a');
        if (rand() < 0.5) {
          px(c, col, x, y - 6, 4, 6);
          px(c, '#c8b48a', x + 1, y - 8, 2, 2);
        } else {
          disc(c, col, x + 2, y - 3, 2);
          px(c, '#e8e0d0', x + 1, y - 7, 2, 2);
        }
        px(c, 'rgba(255,255,255,0.6)', x, y - 5, 1, 2);
      }
    }
    // 綠色木瓦屋頂、青苔
    poly(c, [[0, 42], [16, 12], [SHOP_W - 16, 12], [SHOP_W, 42]], '#4f8a4a');
    for (let y = 14, row = 0; y < 42; y += 5, row += 1) {
      px(c, '#3f7a3a', 0, y + 4, SHOP_W, 1);
      for (let x = (row % 2) * 4; x < SHOP_W; x += 8) px(c, '#62a05a', x + 1, y, 5, 1);
    }
    // 把屋頂外面的木瓦修掉
    c.save();
    c.globalCompositeOperation = 'destination-out';
    poly(c, [[0, 42], [0, 0], [16, 0], [16, 12]], '#000');
    poly(c, [[SHOP_W, 42], [SHOP_W, 0], [SHOP_W - 16, 0], [SHOP_W - 16, 12]], '#000');
    c.restore();
    for (const [x, y] of [[24, 22], [60, 30], [76, 18]] as const) {
      px(c, '#7cc46a', x, y, 5, 2);
      px(c, '#9ad880', x + 1, y - 1, 3, 1);
    }
    px(c, '#2f5a2a', 0, 41, SHOP_W, 2);
    px(c, '#2f5a2a', 14, 10, SHOP_W - 28, 3);
  });
}
function herbFront(): HTMLCanvasElement {
  const h = SHOP_H.herb;
  return cached('ik-shop-herb-f', SHOP_W, h, (c) => {
    // 吧台：研缽、瓶子
    px(c, '#8a5a34', 12, h - 16, 72, 4);
    px(c, '#b07a46', 12, h - 16, 72, 1);
    px(c, '#6e4626', 14, h - 12, 68, 12);
    for (let x = 18; x < 80; x += 12) px(c, '#5a3a22', x, h - 10, 8, 8);
    ell(c, 26, h - 19, 6, 3, '#9a948a');
    ell(c, 26, h - 20, 4.5, 1.5, '#5a8a4a');
    px(c, '#c8c0b0', 28, h - 27, 2, 8);
    for (const [x, col] of [[62, '#7ad86a'], [70, '#e0a040']] as const) {
      px(c, col, x, h - 23, 5, 7);
      px(c, '#c8b48a', x + 1, h - 25, 3, 2);
      px(c, 'rgba(255,255,255,0.6)', x + 1, h - 22, 1, 3);
    }
    // 茶壺
    ell(c, 46, h - 20, 5, 4, '#e8e0d0');
    px(c, '#e8e0d0', 51, h - 22, 3, 1);
    px(c, '#c8b48a', 45, h - 25, 3, 2);
    // 地上的盆栽藥草
    for (const x of [6, SHOP_W - 8]) {
      px(c, '#b5603a', x - 4, h - 8, 9, 8);
      px(c, '#d27a4a', x - 4, h - 8, 9, 1);
      for (let k = -3; k <= 3; k += 2) {
        px(c, '#4f9a48', x + k, h - 16 + Math.abs(k), 2, 8 - Math.abs(k));
        px(c, '#7cc46a', x + k, h - 17 + Math.abs(k), 2, 2);
      }
    }
    nameBoard(c, SHOP_W / 2, 28, 40, '藥草鋪');
    // 葉子圖案
    px(c, '#7cc46a', SHOP_W / 2 - 26, 30, 4, 6);
    px(c, '#4f9a48', SHOP_W / 2 - 25, 30, 1, 7);
  });
}
// 武器屋（裝飾，不賣東西）：下面石牆、上面木骨架、深藍石板屋頂、門口的武器架和盾、鐵砧
function weaponBack(): HTMLCanvasElement {
  const h = SHOP_H.weapon;
  return cached('ik-shop-weapon-b', SHOP_W, h, (c) => {
    const rand = seeded(919);
    px(c, '#f0e4c8', 6, 36, SHOP_W - 12, 26);
    for (const x of [6, 34, 62, SHOP_W - 9]) px(c, '#5a3a22', x, 36, 3, 26);
    px(c, '#5a3a22', 6, 36, SHOP_W - 12, 3);
    px(c, '#7a756c', 6, 60, SHOP_W - 12, h - 60);
    for (let y = 61, row = 0; y < h; y += 5, row += 1) {
      for (let x = 7 + (row % 2) * 5; x < SHOP_W - 7; x += 9 + Math.floor(rand() * 4)) px(c, rand() < 0.5 ? '#a39d92' : '#b3ada2', x, y, 8, 4);
    }
    // 門口：裡面是熔爐的火光
    px(c, '#3a2414', 12, 64, 20, h - 64);
    px(c, '#2a1a10', 14, 66, 16, h - 66);
    px(c, '#ff8a3c', 16, h - 10, 12, 6);
    px(c, '#ffd36a', 19, h - 9, 5, 3);
    // 窗：掛著一面盾
    px(c, '#5a3a22', 42, 42, 16, 16);
    px(c, '#86aecb', 44, 44, 12, 12);
    disc(c, '#c0503a', 50, 50, 4);
    disc(c, '#e8c25a', 50, 50, 1);
    // 屋頂（深藍石板）
    poly(c, [[0, 40], [14, 10], [SHOP_W - 14, 10], [SHOP_W, 40]], '#4a5a78');
    for (let y = 12, row = 0; y < 40; y += 4, row += 1) {
      px(c, '#3a4864', 0, y + 3, SHOP_W, 1);
      for (let x = (row % 2) * 5; x < SHOP_W; x += 10) px(c, '#5a6c8e', x + 1, y, 7, 1);
    }
    c.save();
    c.globalCompositeOperation = 'destination-out';
    poly(c, [[0, 40], [0, 0], [14, 0], [14, 10]], '#000');
    poly(c, [[SHOP_W, 40], [SHOP_W, 0], [SHOP_W - 14, 0], [SHOP_W - 14, 10]], '#000');
    c.restore();
    px(c, '#2a3448', 0, 39, SHOP_W, 2);
    // 煙囪
    px(c, '#6a655c', 70, 0, 10, 14);
    px(c, '#8f897f', 69, 0, 12, 2);
  });
}
function weaponFront(): HTMLCanvasElement {
  const h = SHOP_H.weapon;
  return cached('ik-shop-weapon-f', SHOP_W, h, (c) => {
    // 武器架：三把劍、一支長槍
    px(c, '#5a3a22', 52, h - 30, 40, 3);
    px(c, '#5a3a22', 52, h - 6, 40, 3);
    px(c, '#5a3a22', 52, h - 30, 2, 27);
    px(c, '#5a3a22', 90, h - 30, 2, 27);
    for (const x of [58, 66, 74]) {
      px(c, '#d8dde6', x, h - 40, 2, 32);
      px(c, '#ffffff', x, h - 40, 1, 30);
      px(c, '#d9a83a', x - 2, h - 12, 6, 2);
      px(c, '#6a4428', x, h - 10, 2, 5);
    }
    px(c, '#8a5a34', 84, h - 46, 2, 42);
    poly(c, [[82, h - 46], [85, h - 54], [88, h - 46]], '#d8dde6');
    // 靠在架子邊的圓盾（藍、紅）
    disc(c, '#5a3a22', 50, h - 9, 8);
    disc(c, '#3f74c4', 50, h - 9, 7);
    disc(c, '#e8c25a', 50, h - 9, 2);
    disc(c, '#5a3a22', 44, h - 7, 7);
    disc(c, '#c0503a', 44, h - 7, 6);
    px(c, '#f4f0e6', 43, h - 12, 2, 10);
    px(c, '#f4f0e6', 39, h - 8, 10, 2);
    // 鐵砧
    px(c, '#3a3d45', 22, h - 12, 20, 5);
    px(c, '#5a5f6e', 22, h - 12, 20, 1);
    poly(c, [[16, h - 12], [22, h - 12], [22, h - 9]], '#3a3d45');
    px(c, '#3a3d45', 28, h - 7, 8, 7);
    px(c, '#2a2d35', 25, h - 2, 14, 2);
    // 招牌：交叉的劍＋店名
    nameBoard(c, SHOP_W / 2, 26, 40, '武器屋');
    px(c, '#3a2414', SHOP_W / 2 - 1, 22, 2, 4);
  });
}
function drawShop(c: CanvasRenderingContext2D, k: ShopKey | 'weapon', d: DrawCtx): void {
  const sx = (k === 'weapon' ? IK.weapon.x : IK.shops[k]) * T;
  const x0 = sx - SHOP_W / 2;
  const by = IK.shopLine * T;
  const s = d.seconds;
  const hh = SHOP_H[k];
  px(c, 'rgba(0,0,0,0.22)', x0 + 4, by - 1, SHOP_W - 8, 3);
  const back = k === 'meat' ? meatBack() : k === 'jelly' ? jellyBack() : k === 'herb' ? herbBack() : weaponBack();
  const front = k === 'meat' ? meatFront() : k === 'jelly' ? jellyFront() : k === 'herb' ? herbFront() : weaponFront();
  blit(c, back, x0, by);
  // 老闆（站在吧台後面）
  const keeper = getAvatarFrame(KEEPERS[k], 'down', 'idle');
  const kx = k === 'meat' ? x0 + 50 : k === 'jelly' ? x0 + 36 : k === 'herb' ? x0 + 48 : x0 + 30;
  const ky = k === 'meat' ? by - 20 : k === 'jelly' ? by - 14 : k === 'herb' ? by - 14 : by - 9;
  c.drawImage(keeper, Math.round(kx - keeper.width / 2), Math.round(ky - keeper.height + 6));
  blit(c, front, x0, by);
  if (k === 'meat') {
    // 前面的火堆：Y 字架子、轉著的帶骨大肉
    const fx = x0 + 14;
    const fy = by - 2;
    for (const dx of [-11, 11]) {
      px(c, '#5a3a22', fx + dx - 1, fy - 22, 2, 22);
      px(c, '#5a3a22', fx + dx - 3, fy - 24, 2, 3);
      px(c, '#5a3a22', fx + dx + 1, fy - 24, 2, 3);
    }
    for (const [dx, col] of [[-6, '#8f897f'], [-2, '#a39d92'], [3, '#8f897f'], [7, '#a39d92']] as const) ell(c, fx + dx, fy, 2.5, 1.6, col);
    const fl = Math.sin(s * 11) * 1.5;
    poly(c, [[fx - 6, fy - 1], [fx - 3, fy - 10 - fl], [fx, fy - 4], [fx + 2, fy - 12 + fl], [fx + 6, fy - 1]], '#ff7a2a');
    poly(c, [[fx - 3, fy - 1], [fx - 1, fy - 7 + fl], [fx + 1, fy - 3], [fx + 3, fy - 8 - fl], [fx + 4, fy - 1]], '#ffd36a');
    glow(c, fx, fy - 6, 14, '255, 160, 70', 0.35 + 0.1 * Math.sin(s * 9));
    px(c, '#3a2a1a', fx - 12, fy - 21, 24, 1);
    meatIcon(c, fx, fy - 21, 5, s * 2.5);
    for (let j = 0; j < 4; j += 1) {
      const t = (s * 0.4 + j / 4) % 1;
      ell(c, fx + Math.sin(t * 6 + j) * 3, fy - 28 - t * 26, 2 + t * 3, 1.5 + t * 2, `rgba(230,230,235,${a2(0.55 * (1 - t))})`);
    }
  } else if (k === 'jelly') {
    // 吧台上的果凍杯（Q 彈 Q 彈地晃）
    const COLS = ['#5ab8f0', '#7ad86a', '#f29ac0', '#ffd24a'];
    for (let j = 0; j < 4; j += 1) {
      const x = x0 + 16 + j * 12;
      const y = by - 16;
      const wob = Math.sin(s * 6 + j * 1.3) * 0.8;
      px(c, 'rgba(255,255,255,0.85)', x - 1, y - 4, 9, 4);
      ell(c, x + 3.5, y - 5, 3.5 + wob * 0.4, 3 - wob * 0.4, pick(COLS, j, '#5ab8f0'));
      px(c, 'rgba(255,255,255,0.8)', x + 2, y - 7, 1, 1);
      px(c, '#3a2a3a', x + 2, y - 5, 1, 1);
      px(c, '#3a2a3a', x + 5, y - 5, 1, 1);
    }
  } else if (k === 'herb') {
    // 屋簷下一束束的藥草（風吹會晃）
    for (let j = 0; j < 6; j += 1) {
      const x = x0 + 12 + j * 14;
      const sw = Math.sin(s * 1.3 + j) * 1;
      px(c, '#c8b48a', x, by - hh + 42, 1, 4);
      const col = pick(['#5a9a48', '#8a9a3a', '#4f8a6a', '#9a7a4a'], j, '#5a9a48');
      poly(c, [[x - 3 + sw, by - hh + 54], [x - 1, by - hh + 46], [x + 2, by - hh + 46], [x + 4 + sw, by - hh + 54]], col);
      px(c, '#d9413a', x - 1, by - hh + 46, 4, 1);
    }
    // 茶壺冒的熱氣
    for (let j = 0; j < 2; j += 1) {
      const t = (s * 0.5 + j / 2) % 1;
      px(c, `rgba(255,255,255,${a2(0.6 * (1 - t))})`, Math.round(x0 + 46 + Math.sin(s * 2 + j) * 2), Math.round(by - 27 - t * 10), 2, 2);
    }
  } else {
    // 鐵砧上的火花（一陣一陣）
    const beat = s % 1.6;
    if (beat < 0.5) {
      for (let j = 0; j < 6; j += 1) {
        const t = beat / 0.5;
        const a = -Math.PI / 2 + (j - 2.5) * 0.45;
        px(c, j % 2 ? '#ffd36a' : '#ff8a3c', Math.round(x0 + 32 + Math.cos(a) * t * 12), Math.round(by - 13 + Math.sin(a) * t * 10 + t * t * 6), 1, 1);
      }
    }
    glow(c, x0 + 22, by - 8, 14, '255, 150, 60', 0.25 + 0.1 * Math.sin(s * 5));
  }
}

// ── 轉生女神像：石座、白色大理石的女神（小翅膀、長髮）、手上捧著會亮的水晶、頭上的光環 ──
const GOD_W = 64;
const GOD_H = 78;
function goddessSprite(): HTMLCanvasElement {
  return cached('ik-goddess', GOD_W, GOD_H, (c) => {
    const w = GOD_W;
    const hh = GOD_H;
    const cx = w / 2;
    const marble = '#f2f3f7';
    const mShade = '#c9cedc';
    // 石座三層
    px(c, '#8f897f', 8, hh - 10, w - 16, 10);
    px(c, '#b8b2a6', 8, hh - 10, w - 16, 2);
    px(c, '#a39d92', 14, hh - 22, w - 28, 12);
    px(c, '#c8c2b6', 14, hh - 22, w - 28, 2);
    px(c, '#b8b2a6', 18, hh - 26, w - 36, 4);
    // 石座上的金色牌子
    px(c, '#b8862a', cx - 12, hh - 19, 24, 7);
    px(c, '#e8c25a', cx - 11, hh - 18, 22, 5);
    text(c, '轉生女神', cx, hh - 15.5, '#6a4a1a', `900 4px ${FONT_TC}`);
    // 翅膀（後面）
    for (const s of [-1, 1]) {
      const wx = cx + s * 9;
      poly(c, [[wx, hh - 54], [wx + s * 16, hh - 64], [wx + s * 18, hh - 52], [wx + s * 14, hh - 42], [wx + s * 4, hh - 36]], mShade);
      poly(c, [[wx, hh - 54], [wx + s * 15, hh - 62], [wx + s * 16, hh - 52], [wx + s * 12, hh - 44], [wx + s * 3, hh - 39]], marble);
      for (let k = 0; k < 3; k += 1) px(c, mShade, Math.round(wx + s * (6 + k * 4)), hh - 52 + k * 3, 1, 6);
    }
    // 長髮（垂到背後）
    const top = hh - 60;
    px(c, mShade, cx - 7, top + 1, 14, 16);
    px(c, '#e6e9f0', cx - 6, top + 1, 12, 16);
    // 長裙：往下散開、裙襬有波浪、斜斜的褶子、腰上一條金色緞帶
    poly(c, [[cx - 5, top + 12], [cx + 5, top + 12], [cx + 6, top + 18], [cx + 13, hh - 27], [cx - 13, hh - 27], [cx - 6, top + 18]], marble);
    for (let x = cx - 13; x < cx + 13; x += 4) disc(c, marble, x + 2, hh - 27, 2);
    c.strokeStyle = mShade;
    c.lineWidth = 1;
    for (const [a, b] of [[-2, -8], [1, -2], [3, 5], [5, 10]] as const) {
      c.beginPath();
      c.moveTo(cx + a, top + 20);
      c.lineTo(cx + b, hh - 27);
      c.stroke();
    }
    px(c, mShade, cx + 6, top + 18, 2, hh - 27 - top - 18);
    px(c, '#e8c25a', cx - 6, top + 17, 12, 2);
    px(c, '#c9a24a', cx + 2, top + 19, 2, 5);
    // 手臂（往前捧著水晶）
    c.strokeStyle = marble;
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (const sd of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx + sd * 6, top + 13);
      c.lineTo(cx + sd * 4, top + 21);
      c.stroke();
    }
    c.lineCap = 'butt';
    // 頭、瀏海、閉著眼睛微笑、髮上的小花
    disc(c, marble, cx, top + 5, 5);
    px(c, '#e6e9f0', cx - 5, top - 1, 10, 4);
    px(c, '#e6e9f0', cx - 6, top + 1, 2, 7);
    px(c, '#e6e9f0', cx + 4, top + 1, 2, 7);
    px(c, mShade, cx - 3, top + 6, 2, 1);
    px(c, mShade, cx + 1, top + 6, 2, 1);
    px(c, mShade, cx - 1, top + 8, 2, 1);
    px(c, 'rgba(255,180,200,0.5)', cx - 4, top + 7, 1, 1);
    px(c, 'rgba(255,180,200,0.5)', cx + 3, top + 7, 1, 1);
    px(c, '#f6d25a', cx + 3, top, 2, 2);
    // 腳邊的花、兩根蠟燭
    for (const [x, col] of [[12, '#ff9ec4'], [18, '#ffffff'], [w - 18, '#fff2a0'], [w - 12, '#ff9ec4']] as const) {
      px(c, '#4f9a48', x, hh - 6, 2, 6);
      px(c, col, x - 1, hh - 8, 4, 3);
    }
    for (const x of [20, w - 22]) {
      px(c, '#f6efe0', x, hh - 32, 3, 6);
      px(c, '#c9a24a', x - 1, hh - 26, 5, 1);
    }
  });
}
function drawGoddess(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.goddess.x * T;
  const by = IK.goddess.line * T;
  const s = d.seconds;
  ell(c, cx, by, 26, 5, 'rgba(0,0,0,0.2)');
  blit(c, goddessSprite(), cx - GOD_W / 2, by);
  // 光環（上下浮）
  const hy = by - GOD_H + 15 + Math.sin(s * 1.5) * 1;
  c.strokeStyle = '#f6d25a';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(cx, hy, 7, 2, 0, 0, Math.PI * 2);
  c.stroke();
  // 水晶（會呼吸地亮）
  const pulse = 0.5 + 0.5 * Math.sin(s * 2);
  const ox = cx;
  const oy = by - GOD_H + 40;
  glow(c, ox, oy, 14 + pulse * 4, '150, 230, 255', 0.35 + pulse * 0.25);
  poly(c, [[ox, oy - 6], [ox + 4, oy], [ox, oy + 5], [ox - 4, oy]], '#7fdcf6');
  poly(c, [[ox, oy - 6], [ox - 4, oy], [ox, oy + 5]], '#c8f6ff');
  px(c, '#ffffff', ox - 1, oy - 3, 1, 2);
  // 蠟燭的火
  for (const dx of [-GOD_W / 2 + 21, GOD_W / 2 - 21]) {
    const fl = Math.sin(s * 9 + dx) > 0 ? 1 : 0;
    px(c, '#ffb347', Math.round(cx + dx), by - 35 - fl, 1, 3 + fl);
    if (d.night) glow(c, cx + dx, by - 34, 8, '255, 200, 120', 0.5);
  }
  // 飄上去的光點
  for (let i = 0; i < 6; i += 1) {
    const t = (s * 0.3 + i / 6) % 1;
    const x = cx + Math.sin(i * 2.3 + t * 4) * 16;
    const y = by - 30 - t * 46;
    px(c, `rgba(255,250,200,${a2(0.9 * (1 - t))})`, Math.round(x), Math.round(y), 1, 1);
  }
}

// ── 營火：一圈石頭、交叉的木柴、會跳的火、往上飛的火星；旁邊插著兩支烤香腸 ──
function drawCampfire(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.campfire.x * T;
  const cy = IK.campfire.y * T;
  const s = d.seconds;
  for (let k = 0; k < 10; k += 1) {
    const a = (k / 10) * Math.PI * 2;
    ell(c, cx + Math.cos(a) * 9, cy + Math.sin(a) * 4, 3, 2, k % 2 ? '#8f897f' : '#a39d92');
  }
  c.strokeStyle = '#6a4428';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx - 8, cy + 1);
  c.lineTo(cx + 7, cy - 4);
  c.moveTo(cx + 8, cy + 1);
  c.lineTo(cx - 7, cy - 4);
  c.stroke();
  // 火（三層，高度會跳）
  const fl = (k: number) => Math.sin(s * 9 + k * 1.7) * 2 + Math.sin(s * 15 + k) * 1;
  poly(c, [[cx - 8, cy - 1], [cx - 5, cy - 12 - fl(1)], [cx - 2, cy - 7], [cx, cy - 18 - fl(2)], [cx + 3, cy - 8], [cx + 5, cy - 13 - fl(3)], [cx + 8, cy - 1]], '#ff6a2a');
  poly(c, [[cx - 5, cy - 1], [cx - 3, cy - 9 - fl(4)], [cx, cy - 13 - fl(5)], [cx + 3, cy - 9 - fl(6)], [cx + 5, cy - 1]], '#ffb340');
  poly(c, [[cx - 2, cy - 1], [cx, cy - 7 - fl(7) * 0.5], [cx + 2, cy - 1]], '#fff2a0');
  glow(c, cx, cy - 6, d.night ? 30 : 16, '255, 170, 80', d.night ? 0.45 : 0.25);
  for (let i = 0; i < 6; i += 1) {
    const t = (s * 0.6 + i / 6) % 1;
    px(c, `rgba(255,${180 + i * 10},90,${a2(1 - t)})`, Math.round(cx + Math.sin(i * 2.1 + t * 5) * 6), Math.round(cy - 14 - t * 30), 1, 1);
  }
  // 插在地上的烤香腸
  for (const s2 of [-1, 1]) {
    c.strokeStyle = '#8a6a42';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx + s2 * 18, cy + 3);
    c.lineTo(cx + s2 * 9, cy - 10);
    c.stroke();
    ell(c, cx + s2 * 10, cy - 9, 2, 1.4, '#b0482c');
  }
}
// 營火邊的木頭椅（一根橫躺的圓木）
function drawLogSeat(c: CanvasRenderingContext2D): void {
  const cx = Math.round(FIRE_LOG.x * T);
  const by = Math.round(FIRE_LOG.y * T);
  const half = 22;
  px(c, 'rgba(0,0,0,0.22)', cx - half, by, half * 2, 3);
  px(c, '#7a5232', cx - half, by - 8, half * 2, 8);
  px(c, '#9a6a42', cx - half, by - 8, half * 2, 2);
  for (let x = cx - half + 3; x < cx + half - 3; x += 5) px(c, '#5e3e24', x, by - 5 + ((x / 5) % 2), 3, 1);
  for (const s of [-1, 1]) {
    ell(c, cx + s * half, by - 4, 3, 4, '#5e3e24');
    ell(c, cx + s * half, by - 4, 2, 3, '#d8b07a');
    px(c, '#a8804a', cx + s * half, by - 4, 1, 1);
  }
  // 長出來的小香菇
  px(c, '#f4efe6', cx + half - 6, by - 10, 1, 2);
  px(c, '#d9413a', cx + half - 7, by - 11, 3, 1);
}
// 大樹下的長椅（木頭、有椅背）
function drawWoodBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round(1.35 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 2);
  px(c, '#5a3a22', cx - half + 1, by - 15, 3, 16);
  px(c, '#5a3a22', cx + half - 4, by - 15, 3, 16);
  px(c, '#8a5a34', cx - half, by - 14, half * 2, 3);
  px(c, '#b07a46', cx - half, by - 14, half * 2, 1);
  px(c, '#8a5a34', cx - half, by - 10, half * 2, 2);
  px(c, '#9a6438', cx - half, by - 5, half * 2, 3);
  px(c, '#c08a52', cx - half, by - 5, half * 2, 1);
  px(c, '#5a3a22', cx - half + 2, by - 2, 2, 3);
  px(c, '#5a3a22', cx + half - 4, by - 2, 2, 3);
}

// ── 油燈路燈：木柱、鐵臂、掛著的提燈 ──
function drawOilLamp(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#5a3a22', cx - 1, by - 30, 3, 30);
  px(c, '#8a5a34', cx - 1, by - 30, 1, 30);
  px(c, '#3a3d45', cx - 1, by - 31, 9, 2);
  px(c, '#3a3d45', cx + 6, by - 29, 1, 3);
  // 提燈
  const sw = Math.round(Math.sin(d.seconds * 1.2 + k) * 0.6);
  px(c, '#2f2f36', cx + 3 + sw, by - 26, 7, 2);
  px(c, '#2f2f36', cx + 3 + sw, by - 17, 7, 2);
  px(c, '#2f2f36', cx + 3 + sw, by - 24, 1, 7);
  px(c, '#2f2f36', cx + 9 + sw, by - 24, 1, 7);
  px(c, d.night ? '#ffe9a0' : '#f6d27a', cx + 4 + sw, by - 24, 5, 7);
  px(c, d.night ? '#fff8d8' : '#ffe9b0', cx + 5 + sw, by - 23, 2, 4);
  if (d.night) glow(c, cx + 6, by - 21, 14, '255, 200, 120', 0.4);
}

// ── 歸還之陣：地上金色的魔法陣（外圈的記號慢慢轉、中間兩個方塊反方向轉、中央往上的箭頭）、四顆符文石、往上飄的光 ──
function drawReturnCircle(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.portal.x * T;
  const cy = IK.portal.y * T;
  const s = d.seconds;
  const pulse = 0.5 + 0.5 * Math.sin(s * 1.4);
  c.save();
  c.translate(cx, cy);
  c.scale(1, 0.52);
  const g = c.createRadialGradient(0, 0, 4, 0, 0, 40);
  g.addColorStop(0, `rgba(255,240,170,${a2(0.5 + pulse * 0.2)})`);
  g.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = g;
  c.fillRect(-40, -40, 80, 80);
  c.strokeStyle = `rgba(255,226,130,${a2(0.8 + pulse * 0.2)})`;
  c.lineWidth = 1.6;
  for (const r of [38, 33]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  // 外圈的記號
  c.fillStyle = '#fff6d0';
  for (let k = 0; k < 18; k += 1) {
    const a = s * 0.22 + (k / 18) * Math.PI * 2;
    c.save();
    c.translate(Math.cos(a) * 35.5, Math.sin(a) * 35.5);
    c.rotate(a);
    if (k % 3 === 0) c.fillRect(-1, -1.6, 2, 3.2);
    else if (k % 3 === 1) {
      c.fillRect(-1.6, -0.5, 3.2, 1);
      c.fillRect(-0.5, -1.6, 1, 3.2);
    } else c.fillRect(-1.6, -0.6, 3.2, 1.2);
    c.restore();
  }
  // 兩個方塊（八芒星），反方向轉
  c.strokeStyle = `rgba(255,250,220,${a2(0.75 + pulse * 0.25)})`;
  c.lineWidth = 1.4;
  for (let q = 0; q < 2; q += 1) {
    c.save();
    c.rotate(-s * 0.3 + (q * Math.PI) / 4);
    c.strokeRect(-20, -20, 40, 40);
    c.restore();
  }
  c.beginPath();
  c.arc(0, 0, 13, 0, Math.PI * 2);
  c.stroke();
  c.restore();
  // 中央往上的箭頭（回家的方向）
  const ay = cy - 2 - pulse * 2;
  poly(c, [[cx, ay - 6], [cx + 5, ay - 1], [cx + 2, ay - 1], [cx + 2, ay + 3], [cx - 2, ay + 3], [cx - 2, ay - 1], [cx - 5, ay - 1]], `rgba(255,248,210,${a2(0.75 + pulse * 0.25)})`);
}
function drawReturnMotes(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = IK.portal.x * T;
  const cy = IK.portal.y * T;
  for (let i = 0; i < 14; i += 1) {
    const t = (d.seconds * 0.32 + i / 14) % 1;
    const a = i * 2.39;
    const x = cx + Math.cos(a) * (6 + (i % 4) * 8);
    const y = cy + Math.sin(a) * (3 + (i % 4) * 4) - t * 50;
    px(c, i % 3 ? `rgba(255,240,170,${a2(0.9 * (1 - t))})` : `rgba(255,255,255,${a2(0.9 * (1 - t))})`, Math.round(x), Math.round(y), 1, 2);
  }
}
const RUNE_STONES: [number, number][] = [
  [IK.portal.x - 3.1, IK.portal.y - 0.9],
  [IK.portal.x + 3.1, IK.portal.y - 0.9],
  [IK.portal.x - 2.8, IK.portal.y + 1.3],
  [IK.portal.x + 2.8, IK.portal.y + 1.3],
];
function drawRuneStone(c: CanvasRenderingContext2D, x: number, y: number, i: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by - 1, 11, 3);
  poly(c, [[cx - 5, by], [cx - 4, by - 14], [cx, by - 17], [cx + 4, by - 14], [cx + 5, by]], '#8f897f');
  poly(c, [[cx - 5, by], [cx - 4, by - 14], [cx, by - 17], [cx - 1, by]], '#aaa498');
  px(c, '#6e6a62', cx + 3, by - 13, 1, 13);
  // 苔蘚
  px(c, '#6aa054', cx - 5, by - 3, 4, 3);
  const lit = 0.55 + 0.45 * Math.sin(d.seconds * 2 + i);
  const col = `rgba(255,226,130,${a2(d.night ? 1 : lit)})`;
  px(c, col, cx - 1, by - 12, 2, 1);
  px(c, col, cx - 1, by - 12, 1, 6);
  px(c, col, cx - 1, by - 9, 3, 1);
  px(c, col, cx + 1, by - 8, 1, 3);
}
// 歡迎木牌
function drawWelcome(c: CanvasRenderingContext2D): void {
  const cx = Math.round(IK.welcome.x * T);
  const by = Math.round(IK.welcome.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 4, by - 1, 9, 2);
  px(c, '#5a3a22', cx - 1, by - 26, 3, 26);
  px(c, '#3a2414', cx - 22, by - 32, 44, 20);
  px(c, '#b07a46', cx - 21, by - 31, 42, 18);
  px(c, '#c89058', cx - 21, by - 31, 42, 1);
  px(c, '#9a6438', cx - 21, by - 23, 42, 1);
  text(c, '歡迎來到', cx, by - 27, '#3a2414', `900 6px ${FONT_TC}`);
  text(c, '起始之村！', cx, by - 18.5, '#3a2414', `900 6px ${FONT_TC}`);
  // 釘子、小花
  px(c, '#3a3d45', cx - 19, by - 29, 1, 1);
  px(c, '#3a3d45', cx + 18, by - 29, 1, 1);
  px(c, '#4f9a48', cx + 3, by - 5, 2, 5);
  px(c, '#ff9ec4', cx + 2, by - 7, 4, 2);
}
// 指路牌
function drawSignpost(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 4, by - 1, 9, 2);
  px(c, '#5a3a22', cx - 1, by - 34, 3, 34);
  const arm = (yy: number, dir: 1 | -1, s: string) => {
    const x0 = dir > 0 ? cx + 1 : cx - 31;
    px(c, '#8a5a34', x0, yy, 30, 8);
    px(c, '#b07a46', x0, yy, 30, 1);
    c.fillStyle = '#8a5a34';
    c.beginPath();
    if (dir > 0) {
      c.moveTo(x0 + 30, yy);
      c.lineTo(x0 + 34, yy + 4);
      c.lineTo(x0 + 30, yy + 8);
    } else {
      c.moveTo(x0, yy);
      c.lineTo(x0 - 4, yy + 4);
      c.lineTo(x0, yy + 8);
    }
    c.fill();
    text(c, s, x0 + 15, yy + 4.5, '#fff1c8', `900 5px ${FONT_TC}`);
  };
  arm(by - 33, -1, '歸還之陣');
  arm(by - 24, 1, '女神像');
  arm(by - 15, -1, '風車');
  disc(c, '#e8c25a', cx, by - 35, 2);
}

// ── 草地上跳來跳去的小史萊姆（原創造型：圓滾滾的半透明果凍、兩顆點點眼睛）──
interface SlimeRoute {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  body: string;
  dark: string;
  speed: number;
  phase: number;
  size: number;
}
const SLIMES: SlimeRoute[] = [
  { x0: 45.6, y0: 42.2, x1: 54.2, y1: 43.4, body: '#6cc8f0', dark: '#3a8ec0', speed: 0.45, phase: 0, size: 1 },
  { x0: 1.6, y0: 24.6, x1: 4.6, y1: 23.6, body: '#8ee07a', dark: '#4fa848', speed: 0.35, phase: 0.4, size: 0.85 },
  { x0: 15.4, y0: 42.6, x1: 26.2, y1: 43.6, body: '#f7a6cc', dark: '#d06a9a', speed: 0.4, phase: 0.7, size: 1 },
  { x0: 52.2, y0: 18.8, x1: 54.6, y1: 23.6, body: '#ffd86a', dark: '#d0a038', speed: 0.3, phase: 0.2, size: 0.8 },
];
function slimePos(r: SlimeRoute, s: number): { x: number; y: number; hop: number; squash: number; dir: number } {
  const len = Math.hypot(r.x1 - r.x0, r.y1 - r.y0);
  const u = ((s * r.speed) / len + r.phase) % 2;
  const k = u < 1 ? u : 2 - u;
  const dir = u < 1 ? Math.sign(r.x1 - r.x0) || 1 : -(Math.sign(r.x1 - r.x0) || 1);
  const ht = (s * 1.4 + r.phase * 3) % 1;
  // 跳起來（0–0.55）、落地壓扁（0.55–0.75）、停一下
  const hop = ht < 0.55 ? Math.sin((ht / 0.55) * Math.PI) * 7 * r.size : 0;
  const squash = ht >= 0.55 && ht < 0.75 ? Math.sin(((ht - 0.55) / 0.2) * Math.PI) : ht < 0.08 ? 0.5 : 0;
  return { x: r.x0 + (r.x1 - r.x0) * k, y: r.y0 + (r.y1 - r.y0) * k, hop, squash, dir };
}
function drawSlime(c: CanvasRenderingContext2D, r: SlimeRoute, d: DrawCtx): void {
  const p = slimePos(r, d.seconds);
  const x = Math.round(p.x * T);
  const y = Math.round(p.y * T);
  const sz = r.size;
  ell(c, x, y, (6 - p.hop * 0.25) * sz, 1.8 * sz, 'rgba(0,0,0,0.2)');
  const by = y - p.hop;
  const w = 7 * sz * (1 + p.squash * 0.22);
  const hh = 9 * sz * (1 - p.squash * 0.28);
  const dome = (ww: number, hgt: number, yy: number) => {
    c.beginPath();
    c.moveTo(x - ww, yy);
    c.bezierCurveTo(x - ww, yy - hgt * 0.75, x - ww * 0.55, yy - hgt, x, yy - hgt);
    c.bezierCurveTo(x + ww * 0.55, yy - hgt, x + ww, yy - hgt * 0.75, x + ww, yy);
    c.quadraticCurveTo(x, yy + 1.5, x - ww, yy);
    c.closePath();
  };
  dome(w + 1, hh + 1, by);
  c.fillStyle = r.dark;
  c.fill();
  dome(w, hh, by - 0.5);
  c.fillStyle = r.body;
  c.globalAlpha = 0.9;
  c.fill();
  c.globalAlpha = 1;
  // 裡面淺一點的果凍感、反光
  ell(c, x + w * 0.15, by - hh * 0.3, w * 0.55, hh * 0.3, 'rgba(255,255,255,0.22)');
  ell(c, x - w * 0.45, by - hh * 0.68, 1.6 * sz, 1.1 * sz, 'rgba(255,255,255,0.9)');
  px(c, 'rgba(255,255,255,0.9)', Math.round(x - w * 0.2), Math.round(by - hh * 0.82), 1, 1);
  // 點點眼睛（看往走的方向）、腮紅
  const ex = Math.round(x + p.dir * 1.5 * sz);
  const ey = Math.round(by - hh * 0.45);
  const blink = (d.seconds + r.phase * 5) % 3.2 < 0.12;
  px(c, '#1f2430', ex - 3, ey, 1, blink ? 1 : 2);
  px(c, '#1f2430', ex + 2, ey, 1, blink ? 1 : 2);
  px(c, 'rgba(255,120,150,0.55)', ex - 5, ey + 2, 2, 1);
  px(c, 'rgba(255,120,150,0.55)', ex + 3, ey + 2, 2, 1);
}

// ── 座位家具 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = ISEKAI_SEATS[i];
  if (!s) return;
  if (i < 4) drawTavernChair(c, s.x, s.y);
  else if (i < 8) {
    if (i % 2 === 0) drawWoodBench(c, FOUNTAIN_BENCHES[(i - 4) / 2] ?? 21.4, FOUNTAIN_BENCH_Y);
  } else if (i === 8) drawLogSeat(c);
  else if (i === 10) drawWoodBench(c, TREE_BENCH.x, TREE_BENCH.y);
}

const LAMPS: [number, number][] = [
  [17.9, 26.1],
  [37.6, 26.1],
  [25.6, 33.2],
  [30.2, 33.2],
  [2.4, 26.1],
  [12.2, 26.1],
  [44.6, 26.1],
  [54.4, 26.1],
  [11.4, 37.4],
  [19.4, 37.4],
  [38.2, 37.4],
  [46.2, 37.4],
  [46.2, 22.4],
  [51.0, 22.4],
  [10.8, 43.6],
  [21.0, 18.9],
];
const FLOWER_BEDS: [number, number][] = [
  [21.0, 24.9],
  [35.0, 24.9],
  [20.4, 32.2],
  [35.6, 32.2],
];
const SIGNPOST = { x: 18.2, y: 29.9 };

const props: CityProp[] = [
  { y: -3, draw: (c, d) => drawSky(c, d) },
  { y: -2.6, draw: (c, d) => drawCastle(c, d, false) },
  { y: -2.5, draw: (c, d) => drawCastle(c, d, true) },
  { y: -1.6, draw: (c, d) => drawCreekShine(c, d) },
  { y: -1.5, draw: (c, d) => drawReturnCircle(c, d) },
  { y: IK.road.y0, draw: (c) => drawBridgeRail(c, IK.road, false) },
  { y: IK.road.y1 + 0.15, draw: (c) => drawBridgeRail(c, IK.road, true) },
  { y: IK.south.y0, draw: (c) => drawBridgeRail(c, IK.south, false) },
  { y: IK.south.y1 + 0.15, draw: (c) => drawBridgeRail(c, IK.south, true) },
  { y: IK.guild.line, draw: (c, d) => blit(c, guildSprite(d.night), IK.guild.x * T - GUILD_W / 2, IK.guild.line * T) },
  { y: IK.guild.line + 0.01, draw: (c, d) => drawGuildLive(c, d) },
  { y: IK.board.line, draw: (c, d) => drawBoard(c, d) },
  ...TAVERN_TABLES.map((x, k): CityProp => ({ y: TAVERN_TABLE_Y, draw: (c, d) => drawTavernTable(c, x, d, k) })),
  { y: IK.fountain.y + 0.4, draw: (c, d) => drawFountain(c, d) },
  ...FLOWER_BEDS.map(([x, y], k): CityProp => ({ y, draw: (c) => drawFlowerBed(c, x, y, k) })),
  { y: IK.windmill.line, draw: (c, d) => drawMill(c, d) },
  { y: IK.field.y0, draw: (c) => fenceH(c, IK.field.x0, IK.field.x1, IK.field.y0) },
  { y: IK.field.y1, draw: (c) => fenceH(c, IK.field.x0, IK.field.x1, IK.field.y1) },
  { y: IK.field.y1 - 0.01, draw: (c) => fenceV(c, IK.field.x0, IK.field.y0, IK.field.y1) },
  { y: IK.field.y1 - 0.01, draw: (c) => fenceV(c, IK.field.x1, IK.field.y0, IK.field.y1) },
  { y: 14.2, draw: (c, d) => drawScarecrow(c, d) },
  { y: IK.tree.line, draw: (c, d) => drawTree(c, d) },
  { y: IK.well.line, draw: (c) => drawWell(c) },
  ...IK.houses.map((hs, k): CityProp => ({ y: hs.line, draw: (c, d) => drawHouse(c, k, d) })),
  ...(['meat', 'jelly', 'herb'] as const).map((k): CityProp => ({ y: IK.shopLine, draw: (c, d) => drawShop(c, k, d) })),
  { y: IK.weapon.line, draw: (c, d) => drawShop(c, 'weapon', d) },
  { y: IK.goddess.line, draw: (c, d) => drawGoddess(c, d) },
  { y: IK.campfire.y, draw: (c, d) => drawCampfire(c, d) },
  { y: IK.portal.y + 0.5, draw: (c, d) => drawReturnMotes(c, d) },
  ...RUNE_STONES.map(([x, y], i): CityProp => ({ y, draw: (c, d) => drawRuneStone(c, x, y, i, d) })),
  { y: IK.welcome.y, draw: (c) => drawWelcome(c) },
  { y: SIGNPOST.y, draw: (c) => drawSignpost(c, SIGNPOST.x, SIGNPOST.y) },
  ...LAMPS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawOilLamp(c, x, y, d, k) })),
  ...CLUTTER.map(([x, y, k]): CityProp => ({ y, draw: (c) => drawClutter(c, x, y, k) })),
  ...SLIMES.map((r): CityProp => ({ y: r.y0, sortY: (d) => slimePos(r, d.seconds).y, draw: (c, d) => drawSlime(c, r, d) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 公會（後面看不到人）
  r(IK.guild.x0 - 0.2, IK.horizon, IK.guild.x1 + 0.2, IK.guild.line - 0.05),
  r(IK.board.x - 2.9, IK.board.line - 0.5, IK.board.x + 2.9, IK.board.line - 0.05),
  ...TAVERN_TABLES.map((x) => r(x - 1.35, TAVERN_TABLE_Y - 0.45, x + 1.35, TAVERN_TABLE_Y)),
  ...FOUNTAIN_BENCHES.map((x) => r(x - 1.35, FOUNTAIN_BENCH_Y - 0.35, x + 1.35, FOUNTAIN_BENCH_Y)),
  r(TREE_BENCH.x - 1.35, TREE_BENCH.y - 0.35, TREE_BENCH.x + 1.35, TREE_BENCH.y),
  r(FIRE_LOG.x - 1.45, FIRE_LOG.y - 0.4, FIRE_LOG.x + 1.45, FIRE_LOG.y),
  r(IK.campfire.x - 0.8, IK.campfire.y - 0.4, IK.campfire.x + 0.8, IK.campfire.y + 0.35),
  ...FLOWER_BEDS.map(([x, y]) => r(x - 0.9, y - 0.45, x + 0.9, y + 0.05)),
  r(IK.windmill.x - 1.6, IK.windmill.line - 1.6, IK.windmill.x + 1.6, IK.windmill.line - 0.05),
  r(IK.field.x0 - 0.1, IK.field.y0 - 0.5, IK.field.x1 + 0.2, IK.field.y1),
  r(IK.tree.x - 0.9, IK.tree.line - 0.6, IK.tree.x + 0.9, IK.tree.line - 0.05),
  r(IK.well.x - 1.1, IK.well.line - 0.7, IK.well.x + 1.1, IK.well.line - 0.05),
  ...IK.houses.map((hs) => r(hs.x - 2.4, hs.line - 2.2, hs.x + 2.4, hs.line - 0.05)),
  ...(['meat', 'jelly', 'herb'] as const).map((k) => r(IK.shops[k] - 2.9, IK.shopLine - 1.6, IK.shops[k] + 2.9, IK.shopLine - 0.05)),
  r(IK.weapon.x - 2.9, IK.weapon.line - 1.6, IK.weapon.x + 2.9, IK.weapon.line - 0.05),
  r(IK.goddess.x - 1.4, IK.goddess.line - 0.8, IK.goddess.x + 1.4, IK.goddess.line - 0.05),
  ...RUNE_STONES.map(([x, y]) => r(x - 0.35, y - 0.35, x + 0.35, y + 0.05)),
  r(IK.welcome.x - 0.25, IK.welcome.y - 0.3, IK.welcome.x + 0.25, IK.welcome.y + 0.05),
  r(SIGNPOST.x - 0.25, SIGNPOST.y - 0.3, SIGNPOST.x + 0.25, SIGNPOST.y + 0.05),
  ...LAMPS.map(([x, y]) => r(x - 0.2, y - 0.25, x + 0.2, y + 0.05)),
  ...CLUTTER.map(([x, y, k]) => (k === 'hay' ? r(x - 0.6, y - 0.4, x + 0.6, y + 0.05) : r(x - 0.4, y - 0.35, x + 0.4, y + 0.05))),
];
// 北邊是森林和天空、噴水池、小溪（只有兩座木橋可以過）
const blocked = (x: number, y: number): boolean => {
  if (y < IK.walkY0) return true;
  const f = IK.fountain;
  if (((x - f.x) / (f.rx + 0.15)) ** 2 + ((y - f.y) / (f.ry + 0.2)) ** 2 < 1) return true;
  if (Math.abs(x - creekX(y)) < CREEK_HALF + 0.25) {
    const onBridge = (y > IK.road.y0 + 0.1 && y < IK.road.y1 - 0.05) || (y > IK.south.y0 + 0.1 && y < IK.south.y1 - 0.05);
    if (!onBridge) return true;
  }
  return false;
};

const warm = 'rgba(255, 200, 130, 0.45)';
const gx0 = IK.guild.x * T - GUILD_W / 2;
const gTop = IK.guild.line * T - GUILD_H;
const lights: CityDef['lights'] = [
  // 兩個月亮、城堡、魔法光環
  { x: 7.5 * T, y: 2.3 * T, r: 44, color: 'rgba(235, 230, 255, 0.55)' },
  { x: 12.6 * T, y: 3.9 * T, r: 20, color: 'rgba(255, 200, 225, 0.55)' },
  { x: CASTLE.x, y: CASTLE.by - 30, r: 46, color: 'rgba(255, 210, 140, 0.35)' },
  { x: CASTLE.x, y: CASTLE.by - CASTLE.h + 26, r: 30, color: 'rgba(150, 230, 255, 0.45)' },
  ...STARS.filter((_, i) => i % 4 === 0).map(([x, y]) => ({ x, y, r: 3, color: 'rgba(255, 255, 240, 0.8)' })),
  // 公會：門、窗、招牌
  { x: gx0 + 128, y: gTop + 132, r: 46, color: 'rgba(255, 190, 100, 0.6)' },
  { x: gx0 + 128, y: gTop + 70, r: 40, color: 'rgba(255, 210, 130, 0.45)' },
  { x: gx0 + 128, y: gTop + 36, r: 26, color: 'rgba(255, 220, 140, 0.3)' },
  ...[36, 80, 176, 220].map((x) => ({ x: gx0 + x, y: gTop + 126, r: 26, color: warm })),
  ...[33, 73, 183, 223].map((x) => ({ x: gx0 + x, y: gTop + 79, r: 24, color: warm })),
  ...[104, 154].map((x) => ({ x: gx0 + x, y: gTop + 124, r: 14, color: 'rgba(255, 220, 150, 0.6)' })),
  // 酒館桌上的小提燈
  ...TAVERN_TABLES.map((x) => ({ x: x * T, y: TAVERN_TABLE_Y * T - 18, r: 30, color: 'rgba(255, 200, 120, 0.5)' })),
  // 噴水池、營火、女神像、歸還之陣
  { x: IK.fountain.x * T, y: IK.fountain.y * T - 10, r: 46, color: 'rgba(160, 210, 255, 0.25)' },
  { x: IK.campfire.x * T, y: IK.campfire.y * T - 8, r: 64, color: 'rgba(255, 160, 70, 0.6)' },
  { x: IK.campfire.x * T, y: IK.campfire.y * T - 8, r: 24, color: 'rgba(255, 220, 140, 0.6)' },
  { x: IK.goddess.x * T, y: IK.goddess.line * T - GOD_H + 40, r: 40, color: 'rgba(150, 230, 255, 0.55)' },
  { x: IK.goddess.x * T, y: IK.goddess.line * T - 30, r: 40, color: 'rgba(255, 230, 180, 0.25)' },
  { x: IK.portal.x * T, y: IK.portal.y * T, r: 64, color: 'rgba(255, 230, 140, 0.5)' },
  ...RUNE_STONES.map(([x, y]) => ({ x: x * T, y: y * T - 10, r: 12, color: 'rgba(255, 226, 130, 0.5)' })),
  // 民宅的窗
  ...IK.houses.map((hs) => ({ x: hs.x * T, y: hs.line * T - 24, r: 40, color: 'rgba(255, 200, 120, 0.4)' })),
  // 店
  { x: IK.shops.meat * T - 34, y: IK.shopLine * T - 10, r: 40, color: 'rgba(255, 160, 70, 0.55)' },
  { x: IK.shops.meat * T + 8, y: IK.shopLine * T - 30, r: 46, color: warm },
  { x: IK.shops.jelly * T, y: IK.shopLine * T - 30, r: 50, color: 'rgba(150, 230, 240, 0.4)' },
  { x: IK.shops.herb * T, y: IK.shopLine * T - 30, r: 50, color: 'rgba(200, 255, 170, 0.35)' },
  { x: IK.weapon.x * T - 26, y: IK.shopLine * T - 10, r: 36, color: 'rgba(255, 150, 60, 0.5)' },
  // 油燈
  ...LAMPS.map(([x, y]) => ({ x: x * T + 6, y: y * T - 21, r: 34, color: 'rgba(255, 200, 120, 0.5)' })),
];

export const ISEKAI: CityDef = {
  id: 'isekai',
  W: IK.W,
  H: IK.H,
  title: { 'zh-TW': '異世界 · 起始之村', 'en-US': 'Another World · The Starting Village' },
  stop: { 'zh-TW': '起始之村', 'en-US': 'Starting Village' },
  emoji: '⚔️',
  station: {
    x: IK.portal.x,
    y: IK.portal.y,
    name: { 'zh-TW': '歸還之陣', 'en-US': 'Return Circle' },
    arrive: { x: IK.welcome.x + 0.9, y: IK.portal.y + 0.4 },
  },
  background: '#86c46c',
  soundscape: 'market',
  nightTint: '#6670a6',
  paintGround: paintIsekaiGround,
  props,
  solid,
  blocked,
  seats: ISEKAI_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: ISEKAI_SHOPS,
  fortune: {
    at: r(IK.goddess.x - 1.6, IK.goddess.line, IK.goddess.x + 1.6, IK.goddess.line + 1.4),
    label: { x: IK.goddess.x, y: IK.goddess.line - 5.2 },
    title: { 'zh-TW': '轉生女神像', 'en-US': 'Goddess of Rebirth' },
    hint: { 'zh-TW': '雙手合十，向女神祈求一個新技能。', 'en-US': 'Put your hands together and ask the goddess for a new skill.' },
    draw: { 'zh-TW': '祈禱', 'en-US': 'Pray' },
    again: { 'zh-TW': '再祈禱一次', 'en-US': 'Pray again' },
    fortunes: [
      { rank: { 'zh-TW': '技能獲得', 'en-US': 'New Skill' }, text: { 'zh-TW': '獲得技能【專注力 Lv.MAX】：接下來 25 分鐘，手機的誘惑對你無效。', 'en-US': 'Skill acquired: [Focus Lv.MAX] — for the next 25 minutes, your phone’s temptations have no effect.' } },
      { rank: { 'zh-TW': '稱號獲得', 'en-US': 'New Title' }, text: { 'zh-TW': '獲得稱號【不拖延的勇者】：今天的第一件事，現在馬上開始。', 'en-US': 'Title earned: [Hero Who Doesn’t Procrastinate] — start today’s first task right now.' } },
      { rank: { 'zh-TW': '技能獲得', 'en-US': 'New Skill' }, text: { 'zh-TW': '獲得技能【速讀】：今天翻頁速度 +30%。但還是要看懂喔。', 'en-US': 'Skill acquired: [Speed Reading] — page-turning speed +30% today. You still have to understand it, though.' } },
      { rank: { 'zh-TW': '被動技能', 'en-US': 'Passive Skill' }, text: { 'zh-TW': '獲得被動技能【早睡早起】：今晚早點睡，明天早上 HP、MP 全滿。', 'en-US': 'Passive acquired: [Early to Bed] — sleep early tonight and wake with full HP and MP.' } },
      { rank: { 'zh-TW': '稱號獲得', 'en-US': 'New Title' }, text: { 'zh-TW': '獲得稱號【史萊姆之友】：休息時間到了就好好休息，史萊姆會在草地上等你。', 'en-US': 'Title earned: [Friend of Slimes] — when break time comes, really rest. The slimes will wait for you on the grass.' } },
      { rank: { 'zh-TW': '技能獲得', 'en-US': 'New Skill' }, text: { 'zh-TW': '獲得技能【筆記術 Lv.5】：重點寫下來，魔力就不會從腦袋漏出去。', 'en-US': 'Skill acquired: [Note-Taking Lv.5] — write down the key points and your mana won’t leak out of your head.' } },
      { rank: { 'zh-TW': '隱藏技能', 'en-US': 'Hidden Skill' }, text: { 'zh-TW': '獲得隱藏技能【鬧鐘無效化】……抱歉，這個技能被女神收回了。請準時起床。', 'en-US': 'Hidden skill acquired: [Alarm Immunity]… sorry, the goddess just took it back. Please get up on time.' } },
      { rank: { 'zh-TW': '稱號獲得', 'en-US': 'New Title' }, text: { 'zh-TW': '獲得稱號【番茄鐘大師】：今天每完成一顆番茄鐘，經驗值加倍。', 'en-US': 'Title earned: [Pomodoro Master] — double EXP for every pomodoro you finish today.' } },
      { rank: { 'zh-TW': '技能獲得', 'en-US': 'New Skill' }, text: { 'zh-TW': '獲得技能【分心退散】：想滑手機的時候，對它說一聲「退下」。', 'en-US': 'Skill acquired: [Banish Distraction] — when you want to scroll your phone, tell it: “Begone.”' } },
      { rank: { 'zh-TW': '技能獲得', 'en-US': 'New Skill' }, text: { 'zh-TW': '獲得技能【水分補給】：喝一杯回復藥草茶，專注力回復 50%。', 'en-US': 'Skill acquired: [Hydration] — drink a cup of healing herb tea to restore 50% focus.' } },
      { rank: { 'zh-TW': '女神的祝福', 'en-US': 'Goddess’s Blessing' }, text: { 'zh-TW': '女神說：你已經比昨天的自己更強了。今天也慢慢升級吧。', 'en-US': 'The goddess says: you’re already stronger than yesterday’s you. Keep leveling up, one step at a time.' } },
    ],
  },
  infos: [
    { at: r(IK.guild.x0 + 1, IK.horizon, IK.guild.x1 - 1, IK.guild.line - 0.1), title: { 'zh-TW': '冒險者公會', 'en-US': 'Adventurers’ Guild' }, text: { 'zh-TW': '村子裡最熱鬧的地方。一樓是櫃台和酒館（只賣果汁和茶，因為大家都在讀書），二樓是冒險者的宿舍。聽說櫃台小姐看一眼就知道你今天專注了幾分鐘。', 'en-US': 'The liveliest place in the village. Downstairs are the front desk and a tavern (juice and tea only — everyone’s studying); upstairs are the adventurers’ dorms. They say the receptionist can tell how many minutes you focused today with a single glance.' } },
    { at: r(IK.board.x - 3, IK.board.line - 4.8, IK.board.x + 3, IK.board.line), title: { 'zh-TW': '任務板', 'en-US': 'Quest Board' }, text: { 'zh-TW': '任務單每天都會換，只有「專注 25 分鐘」那張永遠貼在正中間，金框的。報酬是一顆番茄。至於「幫奶奶找貓」——抬頭看看任務板的屋頂。', 'en-US': 'The quests change every day, except one: “Focus for 25 minutes,” always pinned dead center in a gold frame. The reward is one tomato. As for “Help Grandma find her cat” — try looking at the board’s roof.' } },
    { at: r(IK.fountain.x - 2.6, IK.fountain.y - 2.6, IK.fountain.x + 2.6, IK.fountain.y + 1.3), title: { 'zh-TW': '噴水池廣場', 'en-US': 'Fountain Square' }, text: { 'zh-TW': '村民相信對著噴水池丟一枚銅幣，考試就會過。池底的銅幣多到村長每年要撈一次，拿去修公會的屋頂。', 'en-US': 'Villagers believe tossing a copper coin into the fountain means you’ll pass your exam. So many coins pile up that the village chief fishes them out every year to repair the guild’s roof.' } },
    { at: r(IK.portal.x - 2.6, IK.portal.y - 1.4, IK.portal.x + 2.6, IK.portal.y + 1.4), title: { 'zh-TW': '歸還之陣', 'en-US': 'Return Circle' }, text: { 'zh-TW': '每一個「轉生者」都是在這個陣旁邊醒來的，手上還拿著原本世界的筆記。站上去就能回到台北——不用再被卡車撞一次，請放心。', 'en-US': 'Every “reincarnated” newcomer wakes up beside this circle, still holding their notes from the old world. Step on it to go back to Taipei — no second truck required, don’t worry.' } },
    { at: r(40.5, 0.3, 48.5, 5.6), title: { 'zh-TW': '山上的城堡', 'en-US': 'The Castle on the Mountain' }, text: { 'zh-TW': '國王住在山上的城堡，塔邊那圈光環是宮廷魔法師的結界。傳說國王也在準備考試，所以城堡晚上總是亮著燈。偶爾飛過的小龍是送信的。', 'en-US': 'The king lives in the mountain castle; the ring of light around the tower is the court mage’s barrier. Legend has it the king is studying for an exam too, which is why the castle lights stay on all night. The little dragon you sometimes see is the mail carrier.' } },
    { at: r(13, 40.4, 40, IK.H), title: { 'zh-TW': '史萊姆草原', 'en-US': 'Slime Meadow' }, text: { 'zh-TW': '這裡的史萊姆圓滾滾、軟綿綿，一點都不兇。牠們很怕吵，所以村子裡大家說話都輕聲細語——剛好很適合讀書。', 'en-US': 'The slimes here are round, squishy and not the least bit fierce. They hate noise, so everyone in the village speaks softly — which happens to be perfect for studying.' } },
    { at: r(IK.weapon.x - 3, IK.weapon.line - 5.4, IK.weapon.x + 3, IK.weapon.line), title: { 'zh-TW': '武器屋', 'en-US': 'Weapon Shop' }, text: { 'zh-TW': '老闆每天叮叮噹噹地打鐵，但最暢銷的其實是「勇者之筆」和「不會斷的鉛筆芯」。門口的盾牌只是裝飾，請不要拿去擋作業。', 'en-US': 'The smith hammers away all day, but the real bestsellers are the “Hero’s Pen” and “unbreakable pencil leads.” The shields out front are just decoration — please don’t use them to block homework.' } },
  ],
  labels: [
    { x: IK.guild.x, y: TAVERN_TABLE_Y + 1.7, text: { 'zh-TW': '⚔️ 冒險者公會酒館', 'en-US': '⚔️ Guild Tavern' }, color: '#fde68a' },
    { x: IK.fountain.x, y: FOUNTAIN_BENCH_Y + 0.1, text: { 'zh-TW': '⛲ 噴水池廣場', 'en-US': '⛲ Fountain Square' }, color: '#bae6fd' },
    { x: FIRE_LOG.x, y: FIRE_LOG.y - 1.45, text: { 'zh-TW': '🔥 營火', 'en-US': '🔥 Campfire' }, color: '#fdba74' },
    { x: TREE_BENCH.x, y: TREE_BENCH.y + 1.1, text: { 'zh-TW': '🌳 大樹下', 'en-US': '🌳 Under the Big Tree' }, color: '#bbf7d0' },
  ],
  walkers: [
    { x0: 1.5, y0: 27.6, x1: 17.5, y1: 27.6, count: 2 },
    { x0: 38.5, y0: 27.5, x1: 54.5, y1: 27.5, count: 2 },
    { x0: 2, y0: 38.7, x1: 54, y1: 38.7, count: 3 },
    { x0: 28, y0: 30.4, x1: 28, y1: 37.2, count: 1 },
    { x0: 20.2, y0: 25.3, x1: 35.8, y1: 25.3, count: 1 },
    { x0: 48.6, y0: 23.6, x1: 48.6, y1: 27.4, count: 1 },
  ],
  traffic: [],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點公會酒館的木桌、噴水池的長椅、營火邊或大樹下的椅子坐下專注 · 走到店前買帶骨大肉、史萊姆果凍、回復藥草茶 · 到轉生女神像祈禱抽技能 · 點地標聽村子的小故事 · 站上歸還之陣回台北',
    'en-US': 'WASD / arrows to move · click a guild tavern table, a fountain bench, the campfire log or the bench under the big tree to focus · walk up to the shops for meat on the bone, slime jelly and healing herb tea · pray at the Goddess of Rebirth for a new skill · click landmarks for village tales · step on the Return Circle to go back to Taipei',
  },
  hintTouch: {
    'zh-TW': '點椅子坐下專注 · 店前買點心 · 女神像抽技能 · 歸還之陣回台北',
    'en-US': 'Tap a seat to focus · shops · goddess skills · Return Circle home',
  },
};
