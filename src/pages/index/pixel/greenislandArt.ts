// 綠島的美術：遠景（天空、太平洋、西邊遠遠的台灣海岸山脈）、北岸的燈塔岬角（白色燈塔、看守的小屋）、梅花鹿草地、
// 綠洲山莊（灰色高牆、鐵絲網、大門、牢房、瞭望塔）、南寮漁港（渡輪站、交通船、靠岸的郵輪、海草冰店、香腸攤、出租機車）、
// 新生訓導處舊址（咾咕石砌的高牆和鐵絲網、崗哨瞭望塔、營舍、標語牆、剖開來看得到木桌的營舍）、人權紀念碑（刻名牆、碑文）、
// 柴口的淺水珊瑚礁（可以浮潛）、朝日溫泉（海邊的圓形溫泉池、蒸氣、煮蛋的小攤）、將軍岩、外海的哈巴狗岩與睡美人岩、漁船；
// 晚上瞭望塔的探照燈會掃、燈塔光束會轉、溫泉冒暖光。最後組成 CityScene 用的 GREENISLAND。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { DESKS, DESK_Y, GI, GREENISLAND_SEATS, GREENISLAND_SHOPS, LH_BENCHES, LH_BENCH_Y, inPool, inReef, northCoast, reefDepth, rockEdge } from './greenisland';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, SERIF_TC, text, glow, cached, blit, road, tiles, zebra, drawFoodCart, drawPalm, drawLamp, drawStreetTree, drawParkedScooter, drawStoneBench, SCOOTER_COLORS } from './cityArt';

const W = GI.W * T;
const H = GI.H * T;
// 咾咕石（珊瑚礁岩）砌的牆、火山岩的礁岩
const STONE = '#a8a092';
const STONE_LIGHT = '#c4bdae';
const STONE_DARK = '#7c7568';
const BASALT = '#4e4a48';
const BASALT_LIGHT = '#6e6864';
// 監獄的灰牆
const CONCRETE = '#a9aaa6';
const CONCRETE_DARK = '#85867f';
const CONCRETE_LIGHT = '#c6c7c2';
const LIME = '#ecebe4';

// 水是哪一種：北邊的太平洋、漁港、南岸外海（淺水珊瑚礁例外）
function isWater(x: number, y: number): boolean {
  if (y < northCoast(x) && x < GI.oasis.x0) return true;
  if (x < GI.harbor.x1) return y > GI.harbor.y1;
  if (x < GI.rockX0) return y > GI.shore;
  return y > rockEdge(x);
}

// ── 小工具：一塊不規則的岩、鐵絲網 ──
function rockBlob(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, rand: () => number, base = BASALT, light = BASALT_LIGHT): void {
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath();
  c.ellipse(cx + 1, cy + ry * 0.6, rx, ry * 0.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = base;
  c.beginPath();
  for (let k = 0; k <= 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const rr = 0.78 + rand() * 0.3;
    c.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr);
  }
  c.fill();
  px(c, light, Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.6), Math.max(2, Math.round(rx * 0.7)), 2);
}

// 鐵絲網：一排鐵柱（頂端往外彎）＋三條鐵絲＋蛇腹形的刺網圈（x0..x1 是 px，y 是牆頂）
function barbedWire(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  for (let x = x0 + 2; x < x1; x += 14) {
    px(c, '#3a3a3e', x, y - 9, 1, 9);
    px(c, '#3a3a3e', x + 1, y - 10, 2, 1);
  }
  for (const dy of [-8, -5, -2]) px(c, 'rgba(60,60,66,0.85)', x0, y + dy, x1 - x0, 1);
  c.strokeStyle = 'rgba(70,70,76,0.9)';
  c.lineWidth = 1;
  for (let x = x0 + 3; x < x1 - 3; x += 6) {
    c.beginPath();
    c.ellipse(x, y - 5, 3.2, 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

// ── 地面（畫一次）──
function paintSky(c: CanvasRenderingContext2D, rand: () => number): void {
  const hz = GI.horizon * T;
  const sky = c.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#4fa6e6');
  sky.addColorStop(1, '#c6ecfa');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, hz);
  for (let i = 0; i < 8; i += 1) {
    c.fillStyle = `rgba(255,255,255,${0.6 + rand() * 0.3})`;
    c.beginPath();
    c.ellipse(rand() * W, 0.5 * T + rand() * 1.4 * T, 16 + rand() * 22, 4 + rand() * 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 西邊遠遠的台灣海岸山脈（淡淡的藍灰色）
  c.fillStyle = '#9db4c6';
  c.beginPath();
  c.moveTo(0, hz);
  for (let x = 0; x <= 22 * T; x += 6) {
    const k = 1 - x / (22 * T);
    c.lineTo(x, hz - k * (14 + Math.sin(x * 0.04) * 4 + Math.sin(x * 0.013 + 1) * 5));
  }
  c.lineTo(22 * T, hz);
  c.fill();
  // 太平洋
  const sea = c.createLinearGradient(0, hz, 0, GI.northShore * T);
  sea.addColorStop(0, '#4f9cc8');
  sea.addColorStop(1, '#2a7fb4');
  c.fillStyle = sea;
  c.beginPath();
  c.moveTo(0, hz);
  c.lineTo(W, hz);
  c.lineTo(W, (GI.northShore + 1) * T);
  for (let x = GI.W; x >= 0; x -= 0.25) c.lineTo(x * T, northCoast(x) * T);
  c.closePath();
  c.fill();
  for (let i = 0; i < 46; i += 1) px(c, 'rgba(255,255,255,0.4)', Math.floor(rand() * W), Math.floor(hz + 2 + rand() * (GI.northShore - GI.horizon - 0.4) * T), 4 + Math.floor(rand() * 5), 1);
  // 北岸的火山岩礁（黑色的岩塊）
  for (let x = 0; x < GI.oasis.x0; x += 0.7) {
    const y = northCoast(x) + 0.1;
    rockBlob(c, x * T + rand() * 4, y * T + rand() * 3, 5 + rand() * 4, 3 + rand() * 2, rand);
  }
}

function grassTufts(c: CanvasRenderingContext2D, r: Rect, n: number, rand: () => number): void {
  for (let i = 0; i < n; i += 1) {
    const x = Math.floor((r.x0 + rand() * (r.x1 - r.x0)) * T);
    const y = Math.floor((r.y0 + rand() * (r.y1 - r.y0)) * T);
    const k = rand();
    if (k < 0.55) {
      px(c, '#5f9440', x, y, 1, 2);
      px(c, '#5f9440', x + 2, y - 1, 1, 3);
    } else if (k < 0.85) px(c, '#9cc874', x, y, 2, 1);
    else px(c, ['#f6e27a', '#ffffff', '#f2a0b8'][Math.floor(rand() * 3)] ?? '#ffffff', x, y, 1, 1);
  }
}

// 南邊的海：外海（深藍）→ 漁港內（藍綠）→ 柴口的淺水珊瑚礁（清澈的湖水綠）
function paintSea(c: CanvasRenderingContext2D, rand: () => number): void {
  const top = GI.harbor.y1 * T;
  const deep = c.createLinearGradient(0, top, 0, H);
  deep.addColorStop(0, '#2a8cba');
  deep.addColorStop(0.5, '#1d6ea4');
  deep.addColorStop(1, '#145288');
  c.fillStyle = deep;
  c.fillRect(0, top, W, H - top);
  const harbor = c.createLinearGradient(0, top, 0, top + 6 * T);
  harbor.addColorStop(0, 'rgba(60, 165, 170, 0.45)');
  harbor.addColorStop(1, 'rgba(60, 165, 170, 0)');
  c.fillStyle = harbor;
  c.fillRect(0, top, (GI.harbor.x1 + 1) * T, 6 * T);
  const reefPath = (pad: number) => {
    c.beginPath();
    const a = GI.reef.x0 - pad;
    const b = GI.reef.x1 + pad;
    c.moveTo(a * T, GI.shore * T);
    for (let x = a; x <= b; x += 0.25) c.lineTo(x * T, reefDepth(x, pad) * T);
    c.lineTo(b * T, GI.shore * T);
    c.closePath();
  };
  c.fillStyle = 'rgba(70, 185, 195, 0.55)';
  reefPath(1);
  c.fill();
  const shallow = c.createLinearGradient(0, GI.shore * T, 0, GI.reef.y1 * T);
  shallow.addColorStop(0, '#9ae6da');
  shallow.addColorStop(0.4, '#6ad4d0');
  shallow.addColorStop(1, '#3cb8c6');
  c.fillStyle = shallow;
  reefPath(0);
  c.fill();
  c.save();
  reefPath(0);
  c.clip();
  const rx0 = GI.reef.x0;
  const rw = GI.reef.x1 - GI.reef.x0;
  for (let i = 0; i < 18; i += 1) {
    c.fillStyle = 'rgba(250, 240, 200, 0.35)';
    c.beginPath();
    c.ellipse((rx0 + rand() * rw) * T, (GI.shore + 0.8 + rand() * 4.6) * T, 10 + rand() * 14, 4 + rand() * 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 礁石塊、珊瑚（鹿角、腦紋、桌形、海葵）
  for (let i = 0; i < 12; i += 1) {
    const x = (rx0 + 0.8 + rand() * (rw - 1.6)) * T;
    const y = (GI.shore + 1.4 + rand() * 4) * T;
    const r = 6 + rand() * 9;
    c.fillStyle = 'rgba(70, 100, 100, 0.55)';
    c.beginPath();
    c.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2);
    c.fill();
  }
  const CORAL = ['#f08a9a', '#f6a85a', '#c88ad8', '#f6d65a', '#ff7a6a', '#7ad8a8'];
  for (let i = 0; i < 34; i += 1) {
    const x = Math.round((rx0 + 0.6 + rand() * (rw - 1.2)) * T);
    const y = Math.round((GI.shore + 1.2 + rand() * 4.4) * T);
    const col = CORAL[Math.floor(rand() * CORAL.length)] ?? '#f08a9a';
    const kind = Math.floor(rand() * 4);
    c.globalAlpha = 0.85;
    if (kind === 0) {
      for (const [dx, h] of [[-4, 6], [-1, 9], [2, 7], [5, 5]] as const) {
        px(c, col, x + dx, y - h, 2, h);
        px(c, col, x + dx - 1, y - h, 1, 2);
      }
    } else if (kind === 1) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y - 3, 6, 4, 0, 0, Math.PI * 2);
      c.fill();
      px(c, 'rgba(0,0,0,0.18)', x - 4, y - 4, 8, 1);
      px(c, 'rgba(255,255,255,0.3)', x - 3, y - 6, 4, 1);
    } else if (kind === 2) {
      px(c, col, x - 7, y - 6, 14, 3);
      px(c, 'rgba(255,255,255,0.3)', x - 7, y - 6, 14, 1);
      px(c, col, x - 1, y - 3, 2, 3);
    } else {
      for (let k = -3; k <= 3; k += 1) px(c, col, x + k * 1.5, y - 5 + Math.abs(k), 1, 6 - Math.abs(k));
      px(c, '#ff8a2a', x - 1, y - 4, 3, 2);
      px(c, '#ffffff', x, y - 4, 1, 2);
    }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 40; i += 1) px(c, 'rgba(255,255,255,0.18)', Math.floor((rx0 + rand() * rw) * T), Math.floor((GI.shore + 0.6 + rand() * 5) * T), 5 + Math.floor(rand() * 6), 1);
  c.restore();
  for (let i = 0; i < 140; i += 1) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(top + 6 + rand() * (H - top - 6));
    if (inReef(x / T, y / T)) continue;
    px(c, 'rgba(255,255,255,0.18)', x, y, 4 + Math.floor(rand() * 6), 1);
  }
}

// 朝日溫泉的池子：一圈砌石的池緣，乳白偏綠的泉水（池子是畫在地面上的，蒸氣另外畫）
function paintPool(c: CanvasRenderingContext2D, p: { x: number; y: number; rx: number; ry: number }, rand: () => number): void {
  const cx = p.x * T;
  const cy = p.y * T;
  const rx = p.rx * T;
  const ry = p.ry * T;
  c.fillStyle = '#6a6460';
  c.beginPath();
  c.ellipse(cx, cy + 2, rx + 5, ry + 5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#9a948a';
  c.beginPath();
  c.ellipse(cx, cy, rx + 4, ry + 4, 0, 0, Math.PI * 2);
  c.fill();
  // 池緣的石頭
  for (let k = 0; k < 28; k += 1) {
    const a = (k / 28) * Math.PI * 2;
    px(c, k % 2 ? '#b8b2a6' : '#8a8478', Math.round(cx + Math.cos(a) * (rx + 2) - 2), Math.round(cy + Math.sin(a) * (ry + 2) - 1), 4, 3);
  }
  const water = c.createRadialGradient(cx, cy - ry * 0.3, 2, cx, cy, rx);
  water.addColorStop(0, '#c4f0e6');
  water.addColorStop(0.6, '#8fd8cc');
  water.addColorStop(1, '#5ebcb4');
  c.fillStyle = water;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(40, 110, 110, 0.35)';
  c.beginPath();
  c.ellipse(cx, cy - ry + 3, rx - 2, 3, 0, Math.PI, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 6; i += 1) px(c, 'rgba(255,255,255,0.5)', Math.round(cx - rx * 0.6 + rand() * rx * 1.2), Math.round(cy - ry * 0.4 + rand() * ry * 0.8), 4, 1);
}

export function paintGreenIslandGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(6331);
  // 先整片鋪成草地，再往上畫
  px(c, '#7aaa56', 0, 0, W, H);
  grassTufts(c, { x0: 0, y0: GI.northShore, x1: GI.W, y1: GI.H }, 900, rand);
  paintSea(c, rand);
  paintSky(c, rand);
  // 北岸的岬角、草地：從公路通往燈塔的石板小路
  for (let y = GI.lighthouse.y + 0.4; y < GI.verge; y += 0.5) {
    px(c, '#c9c2b0', Math.round((GI.lighthouse.x - 0.7) * T), Math.round(y * T), Math.round(1.4 * T), 7);
    px(c, '#a9a290', Math.round((GI.lighthouse.x - 0.7) * T), Math.round(y * T) + 7, Math.round(1.4 * T), 1);
  }
  // 燈塔腳下一圈白石的平台
  c.fillStyle = '#d8d4c8';
  c.beginPath();
  c.ellipse(GI.lighthouse.x * T, GI.lighthouse.y * T - 2, 26, 9, 0, 0, Math.PI * 2);
  c.fill();
  // 燈塔草地的長椅腳下鋪石
  for (const x of LH_BENCHES) px(c, '#c9c2b0', Math.round((x - 1.6) * T), Math.round((LH_BENCH_Y - 0.5) * T), Math.round(3.2 * T), Math.round(0.8 * T));
  // 環島公路：北邊草地路肩、南邊人行道
  px(c, '#9cbc6c', 0, GI.verge * T, W, (GI.road.y0 - GI.verge) * T);
  road(c, { x0: 0, y0: GI.road.y0, x1: GI.W, y1: GI.road.y1 }, rand);
  const mid = ((GI.road.y0 + GI.road.y1) / 2) * T;
  for (let x = 0; x < W; x += 20) px(c, '#f6c945', x, mid - 1, 12, 2);
  px(c, '#f2f2f2', 0, GI.road.y0 * T + 2, W, 1);
  px(c, '#f2f2f2', 0, GI.road.y1 * T - 3, W, 1);
  zebra(c, 6.2, GI.road.y0 + 0.1, 8.2, GI.road.y1 - 0.1, false);
  zebra(c, 27.4, GI.road.y0 + 0.1, 29.6, GI.road.y1 - 0.1, false);
  text(c, '慢', 17 * T, mid + 8, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  text(c, '慢', 44 * T, mid - 8, 'rgba(255,255,255,0.75)', `900 10px ${FONT_TC}`);
  tiles(c, { x0: 0, y0: GI.road.y1, x1: GI.W, y1: GI.walkY1 }, '#d8d0c0', '#c8bfae', 8);
  // 南寮漁港：水泥碼頭（從人行道一路鋪到海邊）
  const hb = GI.harbor;
  px(c, '#bab6ac', hb.x0 * T, GI.walkY1 * T, (hb.x1 - hb.x0) * T, (hb.y1 - GI.walkY1) * T);
  for (let y = GI.walkY1 * T; y < hb.y1 * T; y += 16) px(c, '#aaa69c', 0, y, hb.x1 * T, 1);
  for (let x = 0; x < hb.x1 * T; x += 24) px(c, '#aaa69c', x, GI.walkY1 * T, 1, (hb.y1 - GI.walkY1) * T);
  for (let i = 0; i < 140; i += 1) px(c, rand() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.12)', Math.floor(rand() * hb.x1 * T), Math.floor(GI.walkY1 * T + rand() * (hb.y1 - GI.walkY1) * T), 2, 1);
  px(c, '#f6c945', 0, hb.y1 * T - 4, hb.x1 * T, 2);
  px(c, '#8a867c', 0, hb.y1 * T, hb.x1 * T, 3);
  px(c, '#8a867c', hb.x1 * T - 3, (GI.walkY1 + 6) * T, 3, (hb.y1 - GI.walkY1 - 6) * T + 3);
  for (let x = 14; x < hb.x1 * T - 8; x += 22) {
    px(c, '#2a2a2e', x, hb.y1 * T + 1, 7, 5);
    px(c, '#4a4a50', x + 2, hb.y1 * T + 2, 3, 2);
  }
  // 出租機車的停車格
  for (let x = 10; x <= 16; x += 1) px(c, '#f2f2f2', x * T - 8, 20.4 * T, 1, 1.4 * T);
  px(c, '#f2f2f2', 9.5 * T, 21.8 * T, 6.5 * T, 1);
  // 新生訓導處：營區裡的地（夯實的土、碎石），中間一條水泥路通到大門
  const cp = GI.camp;
  px(c, '#cbbf9e', cp.x0 * T, cp.y0 * T, (cp.x1 - cp.x0) * T, (cp.y1 - cp.y0) * T);
  for (let i = 0; i < 500; i += 1) px(c, rand() < 0.5 ? '#b8ab88' : '#dccfae', Math.floor((cp.x0 + rand() * (cp.x1 - cp.x0)) * T), Math.floor((cp.y0 + rand() * (cp.y1 - cp.y0)) * T), 2, 1);
  tiles(c, { x0: cp.gate0 + 0.4, y0: GI.walkY1, x1: cp.gate1 - 0.4, y1: 24.2 }, '#c8c6be', '#b2b0a8', 16);
  tiles(c, { x0: cp.x0 + 1, y0: 23.2, x1: cp.x1 - 1, y1: 24.2 }, '#c8c6be', '#b2b0a8', 16);
  // 剖開的營舍：水泥地＋木頭地板（讀書的地方）
  const rm = GI.room;
  px(c, '#9a8a70', rm.x0 * T, rm.wallY * T, (rm.x1 - rm.x0) * T, (rm.y1 - rm.wallY) * T);
  for (let y = rm.wallY * T; y < rm.y1 * T; y += 4) px(c, (y / 4) % 2 ? '#b09a76' : '#a68f6c', rm.x0 * T, y, (rm.x1 - rm.x0) * T, 3);
  for (let x = rm.x0 * T + 18; x < rm.x1 * T; x += 36) px(c, 'rgba(0,0,0,0.15)', x, rm.wallY * T, 1, (rm.y1 - rm.wallY) * T);
  px(c, 'rgba(0,0,0,0.25)', rm.x0 * T, rm.wallY * T, (rm.x1 - rm.x0) * T, 3);
  px(c, '#8a8478', rm.x0 * T, rm.y1 * T - 2, (rm.x1 - rm.x0) * T, 3);
  // 人權紀念碑：往南走下去的步道（越往下越暗，像走進地底）
  const mm = GI.memorial;
  for (let y = 17; y < mm.y1; y += 0.25) {
    const k = (y - 17) / (mm.y1 - 17);
    const g = Math.round(150 - (1 - k) * 40);
    px(c, `rgb(${g},${g - 4},${g - 10})`, mm.walk0 * T, Math.round(y * T), (mm.walk1 - mm.walk0) * T, 4);
  }
  for (let y = 17.5; y < mm.y1; y += 0.75) px(c, 'rgba(0,0,0,0.18)', mm.walk0 * T, Math.round(y * T), (mm.walk1 - mm.walk0) * T, 1);
  // 紀念碑前、步道出口的小廣場（往海邊看）
  tiles(c, { x0: mm.walk0 - 1.4, y0: mm.y1, x1: mm.walk1 + 1.4, y1: mm.y1 + 1.6 }, '#a8a49a', '#96928a', 16);
  // 從公路通往紀念碑、溫泉的小路
  tiles(c, { x0: 40.6, y0: GI.walkY1, x1: 42.2, y1: 28 }, '#c9c2b0', '#b6af9c', 16);
  // 南岸：沙灘（柴口）
  const sand = c.createLinearGradient(0, cp.y1 * T, 0, GI.shore * T);
  sand.addColorStop(0, '#efe0b4');
  sand.addColorStop(1, '#cdb47e');
  c.fillStyle = sand;
  c.fillRect(hb.x1 * T, cp.y1 * T - 4, (GI.rockX0 - hb.x1 + 1) * T, (GI.shore - cp.y1) * T + 6);
  for (let i = 0; i < 200; i += 1) px(c, rand() < 0.5 ? '#e2cc94' : '#fff6d8', Math.floor((hb.x1 + rand() * (GI.rockX0 - hb.x1)) * T), Math.floor((cp.y1 + rand() * (GI.shore - cp.y1)) * T), 1, 1);
  for (let i = 0; i < 10; i += 1) px(c, ['#ffffff', '#f4b8c8', '#f6d88a'][i % 3] ?? '#ffffff', Math.floor((hb.x1 + rand() * (GI.rockX0 - hb.x1)) * T), Math.floor((cp.y1 + 0.4 + rand() * 2) * T), 2, 2);
  // 東南邊的礁岩平台（黑色的火山岩夾著灰白的珊瑚礁）
  c.fillStyle = '#5e5852';
  c.beginPath();
  c.moveTo((GI.rockX0 - 0.6) * T, (GI.shore + 0.3) * T);
  c.lineTo((GI.rockX0 + 0.6) * T, 27.6 * T);
  c.lineTo(W, 26.4 * T);
  c.lineTo(W, (rockEdge(GI.W) + 0.2) * T);
  for (let x = GI.W; x >= GI.rockX0; x -= 0.25) c.lineTo(x * T, (rockEdge(x) + 0.2) * T);
  c.closePath();
  c.fill();
  c.fillStyle = '#76706a';
  c.beginPath();
  c.moveTo((GI.rockX0 - 0.2) * T, (GI.shore + 0.1) * T);
  c.lineTo((GI.rockX0 + 0.8) * T, 27.8 * T);
  c.lineTo(W, 26.6 * T);
  c.lineTo(W, rockEdge(GI.W) * T);
  for (let x = GI.W; x >= GI.rockX0; x -= 0.25) c.lineTo(x * T, rockEdge(x) * T);
  c.closePath();
  c.fill();
  for (let i = 0; i < 70; i += 1) {
    const x = GI.rockX0 + 0.6 + rand() * (GI.W - GI.rockX0 - 0.6);
    const y = 27.8 + rand() * (rockEdge(x) - 28.2);
    c.fillStyle = rand() < 0.5 ? 'rgba(60,56,52,0.7)' : 'rgba(150,144,134,0.55)';
    c.beginPath();
    c.ellipse(x * T, y * T, 4 + rand() * 7, 2 + rand() * 3, 0, 0, Math.PI * 2);
    c.fill();
  }
  // 溫泉池區鋪的平石（走道）
  tiles(c, { x0: 41.2, y0: 30.9, x1: 49.6, y1: 31.9 }, '#a8a296', '#948e84', 16);
  // 朝日溫泉的三個池子
  paintPool(c, GI.spring, rand);
  for (const p of GI.pools) paintPool(c, p, rand);
}

// ── 綠島燈塔：白色的圓塔、黑色的燈室和欄杆 ──
function lighthouseSprite(): HTMLCanvasElement {
  return cached('gi-lighthouse', 40, 88, (c) => {
    const cx = 20;
    const by = 86;
    px(c, 'rgba(0,0,0,0.2)', cx - 13, by - 1, 26, 3);
    // 塔身（下寬上窄），右邊一條陰影
    for (let y = 22; y < by; y += 1) {
      const k = (y - 22) / (by - 22);
      const half = Math.round(6 + k * 4);
      px(c, '#f7f7f2', cx - half, y, half * 2, 1);
      px(c, '#d8d8d0', cx + half - 3, y, 3, 1);
      px(c, '#ffffff', cx - half + 1, y, 1, 1);
    }
    // 門、小窗
    px(c, '#3a5a7a', cx - 3, by - 11, 6, 11);
    px(c, '#2a4058', cx - 3, by - 11, 6, 1);
    for (const y of [36, 52, 66]) px(c, '#3a4a5a', cx - 1, y, 2, 4);
    // 欄杆平台、燈室（黑色）、圓頂
    px(c, '#2a2d33', cx - 9, 20, 18, 3);
    for (let x = cx - 9; x <= cx + 8; x += 3) px(c, '#2a2d33', x, 16, 1, 4);
    px(c, '#2a2d33', cx - 9, 15, 18, 1);
    px(c, '#2a2d33', cx - 5, 8, 10, 12);
    px(c, '#e8f4ff', cx - 4, 10, 8, 8);
    px(c, '#ffe9a0', cx - 2, 11, 4, 6);
    px(c, '#2a2d33', cx - 1, 9, 1, 10);
    c.fillStyle = '#2a2d33';
    c.beginPath();
    c.moveTo(cx - 6, 8);
    c.quadraticCurveTo(cx, 1, cx + 6, 8);
    c.closePath();
    c.fill();
    px(c, '#2a2d33', cx, 0, 1, 3);
  });
}
function keeperSprite(): HTMLCanvasElement {
  const k = GI.keeper;
  const w = Math.round((k.x1 - k.x0) * T);
  return cached('gi-keeper', w, 36, (c) => {
    px(c, 'rgba(0,0,0,0.18)', 0, 34, w, 2);
    px(c, '#f2f0e8', 0, 10, w, 24);
    px(c, '#d8d6cc', 0, 30, w, 4);
    px(c, '#c8c4b8', -1, 6, w + 2, 5);
    px(c, '#e0ddd2', -1, 6, w + 2, 1);
    px(c, '#3a5a7a', w / 2 - 4, 18, 8, 16);
    for (const x of [5, w - 14]) {
      px(c, '#5a7a92', x, 16, 9, 8);
      px(c, '#a8c8dc', x + 1, 17, 7, 3);
    }
    text(c, '綠島燈塔', w / 2, 13.5, '#4a5058', `800 5px ${FONT_TC}`);
  });
}

// 燈塔的光束：一直在轉（白天看不到）
const LH_LAMP = { x: GI.lighthouse.x * T, y: GI.lighthouse.y * T - 72 };
const lhLights = [0, 1, 2].map(() => ({ x: LH_LAMP.x, y: LH_LAMP.y, r: 26, color: 'rgba(255, 245, 200, 0.4)' }));
function drawLighthouse(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, lighthouseSprite(), LH_LAMP.x - 20, GI.lighthouse.y * T);
  const a = d.seconds * 0.9;
  const dx = Math.cos(a);
  const dy = Math.sin(a) * 0.45;
  lhLights.forEach((l, k) => {
    const t = (k + 1) * 3.2 * T;
    l.x = LH_LAMP.x + dx * t;
    l.y = LH_LAMP.y + dy * t;
    l.r = 22 + k * 8;
  });
  if (!d.night) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  const len = 13 * T;
  const ex = LH_LAMP.x + dx * len;
  const ey = LH_LAMP.y + dy * len;
  const nx = -dy;
  const ny = dx;
  const g = c.createLinearGradient(LH_LAMP.x, LH_LAMP.y, ex, ey);
  g.addColorStop(0, 'rgba(255, 250, 220, 0.75)');
  g.addColorStop(1, 'rgba(255, 250, 220, 0)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(LH_LAMP.x + nx * 2, LH_LAMP.y + ny * 2);
  c.lineTo(ex + nx * 22, ey + ny * 22);
  c.lineTo(ex - nx * 22, ey - ny * 22);
  c.lineTo(LH_LAMP.x - nx * 2, LH_LAMP.y - ny * 2);
  c.closePath();
  c.fill();
  c.restore();
  glow(c, LH_LAMP.x, LH_LAMP.y, 10, '255, 245, 200', 0.9);
}

// ── 綠洲山莊（舊國防部綠島感訓監獄）：灰色高牆、鐵絲網、大門、兩排牢房、四角的瞭望塔 ──
const OASIS_W = Math.round((GI.oasis.x1 - GI.oasis.x0) * T);
const OASIS_H = 104;
function watchtower(c: CanvasRenderingContext2D, cx: number, by: number, h: number, wall = CONCRETE): void {
  // 水泥塔身、上面的崗哨小屋（窗戶、平頂、探照燈）
  px(c, 'rgba(0,0,0,0.25)', cx - 8, by - 1, 16, 3);
  px(c, wall, cx - 5, by - h + 14, 10, h - 14);
  px(c, CONCRETE_DARK, cx + 2, by - h + 14, 3, h - 14);
  px(c, CONCRETE_LIGHT, cx - 5, by - h + 14, 1, h - 14);
  for (let y = by - h + 20; y < by - 4; y += 8) px(c, 'rgba(0,0,0,0.12)', cx - 5, y, 10, 1);
  px(c, '#5a5d60', cx - 9, by - h + 12, 18, 2);
  px(c, LIME, cx - 8, by - h + 3, 16, 9);
  px(c, '#2a3038', cx - 6, by - h + 5, 12, 4);
  px(c, LIME, cx - 1, by - h + 5, 2, 4);
  px(c, '#4a4d52', cx - 10, by - h, 20, 3);
  px(c, '#6a6d72', cx - 10, by - h, 20, 1);
  px(c, '#2a2d33', cx + 5, by - h - 3, 4, 3);
}
function oasisSprite(): HTMLCanvasElement {
  return cached('gi-oasis', OASIS_W, OASIS_H, (c) => {
    const w = OASIS_W;
    const rand = seeded(907);
    // 圍牆裡的地
    px(c, '#b7b09e', 4, 12, w - 8, 64);
    for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#a8a08c' : '#c4bdac', Math.floor(4 + rand() * (w - 8)), Math.floor(12 + rand() * 60), 2, 1);
    // 後牆
    px(c, CONCRETE_DARK, 0, 6, w, 10);
    px(c, CONCRETE, 0, 6, w, 7);
    px(c, CONCRETE_LIGHT, 0, 5, w, 2);
    barbedWire(c, 0, w, 5);
    // 兩排牢房（兩層樓灰牆、一排排鐵窗、平頂），中間是行政樓和旗桿
    for (const [x0, x1] of [[18, 170], [232, 384]] as const) {
      const bw = x1 - x0;
      px(c, 'rgba(0,0,0,0.2)', x0 + 3, 64, bw, 4);
      px(c, '#8e8f8a', x0, 22, bw, 16);
      px(c, '#9e9f9a', x0, 22, bw, 2);
      for (let x = x0 + 6; x < x1 - 6; x += 18) px(c, '#7a7b76', x, 25, 8, 4);
      px(c, CONCRETE_LIGHT, x0, 38, bw, 27);
      px(c, CONCRETE, x0, 50, bw, 1);
      px(c, CONCRETE_DARK, x0, 63, bw, 2);
      for (let x = x0 + 5; x < x1 - 5; x += 9) {
        for (const y of [41, 53]) {
          px(c, '#2a2e34', x, y, 5, 6);
          px(c, '#8a8d92', x + 1, y, 1, 6);
          px(c, '#8a8d92', x + 3, y, 1, 6);
        }
      }
    }
    // 行政樓（比較高、白一點）、旗桿
    px(c, 'rgba(0,0,0,0.2)', 181, 66, 42, 3);
    px(c, '#9a9b96', 178, 18, 44, 14);
    px(c, LIME, 178, 32, 44, 34);
    px(c, CONCRETE_DARK, 178, 64, 44, 2);
    for (let x = 183; x < 218; x += 9) {
      px(c, '#3a4048', x, 37, 5, 7);
      px(c, '#3a4048', x, 50, 5, 7);
    }
    px(c, '#5a5d62', 228, 10, 1, 56);
    // 前牆（高、灰、上面鐵絲網），中間大門
    const fy = 66;
    px(c, CONCRETE, 0, fy, w, OASIS_H - fy);
    px(c, CONCRETE_LIGHT, 0, fy, w, 3);
    px(c, CONCRETE_DARK, 0, OASIS_H - 4, w, 4);
    for (let y = fy + 9; y < OASIS_H - 4; y += 9) px(c, 'rgba(0,0,0,0.1)', 0, y, w, 1);
    for (let x = 24; x < w; x += 32) px(c, 'rgba(0,0,0,0.12)', x, fy + 3, 1, OASIS_H - fy - 7);
    // 雨水的污痕
    for (let i = 0; i < 26; i += 1) {
      const x = Math.floor(rand() * w);
      px(c, 'rgba(60,60,55,0.18)', x, fy + 3, 2, 6 + Math.floor(rand() * 16));
    }
    barbedWire(c, 0, 168, fy);
    barbedWire(c, 232, w, fy);
    // 側牆
    px(c, CONCRETE_DARK, 0, 6, 5, OASIS_H - 6);
    px(c, CONCRETE_DARK, w - 5, 6, 5, OASIS_H - 6);
    // 大門：門樓、「綠洲山莊」四個大字、兩扇鐵門、崗亭
    const gx = w / 2;
    px(c, 'rgba(0,0,0,0.2)', gx - 34, OASIS_H - 2, 68, 2);
    px(c, '#d4d4ce', gx - 32, 50, 64, OASIS_H - 50);
    px(c, '#e6e6e0', gx - 32, 50, 64, 2);
    px(c, '#7a7b76', gx - 34, 46, 68, 5);
    px(c, '#f2f1ea', gx - 26, 54, 52, 13);
    px(c, '#8a8b86', gx - 26, 66, 52, 1);
    text(c, '綠洲山莊', gx, 61, '#a8241e', `900 10px ${SERIF_TC}`);
    px(c, '#2e3238', gx - 18, 72, 36, OASIS_H - 72);
    for (let x = gx - 17; x < gx + 18; x += 4) px(c, '#555a62', x, 73, 1, OASIS_H - 74);
    px(c, '#1a1d22', gx, 72, 1, OASIS_H - 72);
    px(c, '#555a62', gx - 18, 84, 36, 1);
    // 門口兩盞燈、崗亭
    px(c, '#3a3d42', gx - 30, 72, 4, 4);
    px(c, '#3a3d42', gx + 26, 72, 4, 4);
    px(c, LIME, gx + 44, 80, 16, 24);
    px(c, '#2a3038', gx + 47, 84, 10, 6);
    px(c, '#5a5d62', gx + 42, 77, 20, 3);
    // 牆上的字（監獄的舊名）
    text(c, '國防部綠島感訓監獄（舊址）', 92, 86, 'rgba(60,62,66,0.7)', `800 6px ${FONT_TC}`);
    // 四角的瞭望塔
    watchtower(c, 8, 22, 22);
    watchtower(c, w - 8, 22, 22);
    watchtower(c, 8, OASIS_H, 54);
    watchtower(c, w - 8, OASIS_H, 54);
  });
}

// ── 新生訓導處：咾咕石砌的高牆（當年政治犯自己從海邊搬石頭砌的「萬里長城」）、鐵絲網、大門 ──
const WALL_H = 30;
function stoneWall(c: CanvasRenderingContext2D, x0: number, x1: number, by: number, rand: () => number): void {
  px(c, 'rgba(0,0,0,0.22)', x0, by, x1 - x0, 3);
  px(c, STONE, x0, by - WALL_H, x1 - x0, WALL_H);
  // 一塊塊不規則的石頭
  for (let y = by - WALL_H + 2, row = 0; y < by - 2; y += 6, row += 1) {
    for (let x = x0 + (row % 2) * 5; x < x1 - 2; x += 9 + Math.floor(rand() * 4)) {
      const sw = 6 + Math.floor(rand() * 4);
      px(c, rand() < 0.5 ? STONE_LIGHT : '#b4ad9e', x, y, Math.min(sw, x1 - x), 4);
      px(c, STONE_DARK, x, y + 4, Math.min(sw, x1 - x), 1);
      if (rand() < 0.2) px(c, '#8a8478', x + 2, y + 1, 1, 1);
    }
  }
  px(c, '#d8d2c4', x0, by - WALL_H - 3, x1 - x0, 3);
  px(c, STONE_DARK, x0, by - WALL_H, x1 - x0, 1);
  barbedWire(c, x0, x1, by - WALL_H - 3);
}
const CAMP_N_BY = 15.5;
function campNorthSprite(): HTMLCanvasElement {
  const cp = GI.camp;
  const w = Math.round((cp.x1 - cp.x0) * T);
  return cached('gi-camp-n', w, WALL_H + 30, (c) => {
    const rand = seeded(411);
    const by = WALL_H + 26;
    const g0 = Math.round((cp.gate0 - cp.x0) * T);
    const g1 = Math.round((cp.gate1 - cp.x0) * T);
    stoneWall(c, 0, g0, by, rand);
    stoneWall(c, g1, w, by, rand);
    // 大門：兩根門柱、上面一塊橫匾「新生訓導處」
    for (const x of [g0 - 2, g1 - 6]) {
      px(c, 'rgba(0,0,0,0.25)', x - 1, by, 10, 3);
      px(c, '#e8e6de', x, by - 44, 8, 44);
      px(c, '#c8c6be', x + 6, by - 44, 2, 44);
      px(c, '#8a8b86', x - 1, by - 46, 10, 3);
    }
    px(c, '#3a3d42', g0 + 4, by - 44, g1 - g0 - 8, 12);
    px(c, '#f2f1ea', g0 + 5, by - 43, g1 - g0 - 10, 10);
    text(c, '新生訓導處', (g0 + g1) / 2, by - 37.5, '#2a2d33', `900 8px ${SERIF_TC}`, 'center', g1 - g0 - 14);
    // 牆上的標語（白底紅字，當年漆在營區外牆）
    px(c, LIME, 22, by - 24, 66, 14);
    text(c, '革命 · 新生', 55, by - 17, '#b8261e', `900 9px ${SERIF_TC}`);
    px(c, LIME, w - 92, by - 24, 66, 14);
    text(c, '國家 · 至上', w - 59, by - 17, '#b8261e', `900 9px ${SERIF_TC}`);
  });
}
function campSouthSprite(): HTMLCanvasElement {
  const cp = GI.camp;
  const w = Math.round((cp.x1 - cp.x0) * T);
  return cached('gi-camp-s', w, WALL_H + 16, (c) => {
    stoneWall(c, 0, w, WALL_H + 12, seeded(523));
  });
}
// 東西兩面的側牆：從上面看下去只看到牆頂（一條石頭帶＋鐵絲網）
function drawSideWall(c: CanvasRenderingContext2D, x: number): void {
  const cp = GI.camp;
  const y0 = Math.round(CAMP_N_BY * T) - WALL_H;
  const y1 = Math.round(cp.y1 * T);
  const x0 = Math.round(x * T);
  px(c, STONE_DARK, x0, y0, 10, y1 - y0);
  for (let y = y0; y < y1; y += 5) px(c, (y / 5) % 2 ? STONE_LIGHT : STONE, x0 + 1, y, 8, 4);
  px(c, 'rgba(0,0,0,0.25)', x0 + 10, y0, 2, y1 - y0);
  // 牆頂中間一排鐵柱、兩條鐵絲
  px(c, 'rgba(60,60,66,0.8)', x0 + 3, y0, 1, y1 - y0);
  px(c, 'rgba(60,60,66,0.8)', x0 + 6, y0, 1, y1 - y0);
  for (let y = y0 + 4; y < y1; y += 14) px(c, '#3a3a3e', x0 + 3, y - 4, 4, 2);
}

// 營舍（關著的）：白灰牆、黑瓦屋頂、鐵窗、木門上的「第五中隊」
function barracksSprite(): HTMLCanvasElement {
  const b = GI.barracks;
  const w = Math.round((b.x1 - b.x0) * T);
  return cached('gi-barracks', w + 8, 62, (c) => {
    const x0 = 4;
    px(c, 'rgba(0,0,0,0.2)', x0 + 2, 59, w, 3);
    // 屋頂（從前面看是一片斜斜的瓦）
    c.fillStyle = '#4a4e54';
    c.beginPath();
    c.moveTo(x0 - 4, 30);
    c.lineTo(x0 + 6, 6);
    c.lineTo(x0 + w - 6, 6);
    c.lineTo(x0 + w + 4, 30);
    c.closePath();
    c.fill();
    for (let y = 9; y < 30; y += 4) px(c, 'rgba(0,0,0,0.18)', x0, y, w, 1);
    for (let x = x0 + 4; x < x0 + w - 2; x += 5) px(c, 'rgba(255,255,255,0.06)', x, 7, 1, 23);
    px(c, '#3a3d42', x0 + 4, 5, w - 8, 3);
    // 牆
    px(c, LIME, x0, 30, w, 29);
    px(c, '#9a9890', x0, 52, w, 7);
    px(c, 'rgba(0,0,0,0.15)', x0, 30, w, 2);
    for (let x = x0 + 6; x < x0 + w - 8; x += 15) {
      if (Math.abs(x - (x0 + w / 2)) < 10) continue;
      px(c, '#2a3038', x, 35, 9, 10);
      for (let k = 1; k < 9; k += 2) px(c, '#8a8d92', x + k, 35, 1, 10);
      px(c, '#8a8478', x - 1, 45, 11, 1);
    }
    px(c, '#6a4a30', x0 + w / 2 - 6, 38, 12, 21);
    px(c, '#5a3c24', x0 + w / 2, 38, 1, 21);
    px(c, LIME, x0 + w / 2 - 10, 32, 20, 5);
    text(c, '第五中隊', x0 + w / 2, 34.6, '#3a3d42', `800 4px ${FONT_TC}`);
  });
}

// 標語牆：白牆紅字（當年營區到處漆著這類政治標語）
function sloganSprite(): HTMLCanvasElement {
  const s = GI.slogan;
  const w = Math.round((s.x1 - s.x0) * T);
  return cached('gi-slogan', w, 34, (c) => {
    px(c, 'rgba(0,0,0,0.22)', 2, 31, w, 3);
    px(c, '#8a8880', 0, 26, w, 6);
    px(c, LIME, 0, 4, w, 23);
    px(c, '#c8c6be', 0, 2, w, 3);
    for (let i = 0; i < 18; i += 1) px(c, 'rgba(120,110,90,0.15)', (i * 37) % w, 5 + ((i * 13) % 18), 3, 4);
    text(c, '反 共 復 國', w / 2, 15.5, '#b8261e', `900 13px ${SERIF_TC}`);
  });
}

// 剖開的營舍：後牆（白灰牆、鐵窗、黑板、書架）、兩面側牆的切面；前面不畫牆，看得到裡面的木桌
function roomWallSprite(): HTMLCanvasElement {
  const rm = GI.room;
  const w = Math.round((rm.x1 - rm.x0) * T);
  const h = Math.round((rm.wallY - CAMP_N_BY) * T) + 4;
  return cached('gi-room-wall', w, h, (c) => {
    // 屋頂的邊（切開的斷面）
    px(c, '#4a4e54', 0, 0, w, 6);
    px(c, '#3a3d42', 0, 6, w, 2);
    // 牆面、下面一圈灰色的牆裙
    px(c, LIME, 0, 8, w, h - 8);
    px(c, '#9a9890', 0, h - 12, w, 12);
    px(c, '#86847c', 0, h - 12, w, 1);
    // 鐵窗（看得到外面的天空和海）
    for (const x of [8, w - 30]) {
      px(c, '#6a6458', x - 1, 12, 24, 16);
      px(c, '#9ad4ee', x, 13, 22, 9);
      px(c, '#3a86b8', x, 22, 22, 5);
      for (let k = 2; k < 22; k += 4) px(c, '#3a3d42', x + k, 13, 1, 14);
    }
    // 黑板、粉筆字
    const bx = w / 2 - 28;
    px(c, '#6a4a30', bx - 2, 11, 60, 20);
    px(c, '#2f4a3a', bx, 13, 56, 16);
    for (const [y, len] of [[17, 40], [21, 32], [25, 44]] as const) px(c, 'rgba(240,240,230,0.55)', bx + 6, y, len, 1);
    // 牆上的月曆、書架
    px(c, '#f4f1e8', bx + 66, 13, 9, 11);
    px(c, '#c8261e', bx + 66, 13, 9, 3);
    px(c, '#7a5232', w - 54, 30, 16, 2);
    for (let k = 0; k < 5; k += 1) px(c, ['#8a3a2a', '#2a4a7a', '#c8a050', '#3a6a3a', '#6a4a8a'][k] ?? '#8a3a2a', w - 53 + k * 3, 24, 2, 6);
    px(c, 'rgba(0,0,0,0.15)', 0, h - 4, w, 4);
  });
}
function drawRoomSides(c: CanvasRenderingContext2D): void {
  const rm = GI.room;
  for (const x of [rm.x0, rm.x1 - 0.25]) {
    const x0 = Math.round(x * T);
    const y0 = Math.round(rm.wallY * T) - 30;
    const y1 = Math.round(rm.y1 * T);
    px(c, '#c8c6be', x0, y0, 4, y1 - y0);
    px(c, '#4a4e54', x0, y0, 4, 3);
    px(c, 'rgba(0,0,0,0.2)', x0 + 4, y0 + 3, 1, y1 - y0 - 3);
  }
}

// 營舍裡的木桌（坐的人畫在桌子後面）：桌上有書、筆記本、晚上點的小油燈
function drawDesk(c: CanvasRenderingContext2D, x: number, y: number, night: boolean, seed: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 10, by + 4, 20, 2);
  px(c, '#8a5a32', cx - 10, by - 8, 20, 4);
  px(c, '#a8703f', cx - 10, by - 8, 20, 1);
  px(c, '#6e4626', cx - 10, by - 4, 20, 7);
  px(c, '#5a3a20', cx - 10, by - 4, 20, 1);
  px(c, '#4a2e18', cx - 9, by + 3, 2, 2);
  px(c, '#4a2e18', cx + 7, by + 3, 2, 2);
  // 書（攤開的）、一疊書
  px(c, '#f4f1e8', cx - 6, by - 10, 8, 2);
  px(c, '#d8d2c0', cx - 2, by - 10, 1, 2);
  px(c, ['#8a3a2a', '#2a4a7a', '#3a6a3a', '#6a4a8a'][seed % 4] ?? '#8a3a2a', cx + 4, by - 11, 4, 3);
  // 小油燈
  px(c, '#6a6a70', cx + 6, by - 14, 2, 4);
  px(c, night ? '#ffd27a' : '#e8e0c8', cx + 6, by - 16, 2, 2);
  if (night) glow(c, cx + 7, by - 15, 8, '255, 210, 120', 0.6);
}
function drawDeskStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, '#7a5232', cx - 5, by - 6, 10, 3);
  px(c, '#5a3a20', cx - 4, by - 3, 2, 4);
  px(c, '#5a3a20', cx + 2, by - 3, 2, 4);
}

// ── 崗哨瞭望塔（新生訓導處的兩個角落）與探照燈 ──
const CAMP_TOWERS: [number, number][] = [
  [GI.camp.x0 + 0.4, CAMP_N_BY + 0.2],
  [GI.camp.x1 - 0.4, GI.camp.y1 + 0.05],
];
const TOWER_H = 62;
function drawCampTower(c: CanvasRenderingContext2D, x: number, y: number): void {
  watchtower(c, Math.round(x * T), Math.round(y * T), TOWER_H, LIME);
}

// 探照燈：從塔頂往地上掃（用時間算角度，每個人看到的一樣）；光照到的地方用 lights 補亮
interface Beam {
  x: number;
  y: number;
  h: number;
  base: number;
  spread: number;
  speed: number;
  reach: number;
  phase: number;
}
const BEAMS: Beam[] = [
  { x: CAMP_TOWERS[0]?.[0] ?? 18.6, y: CAMP_TOWERS[0]?.[1] ?? 15.7, h: TOWER_H - 2, base: Math.PI * 0.28, spread: 0.75, speed: 0.45, reach: 7, phase: 0 },
  { x: CAMP_TOWERS[1]?.[0] ?? 40, y: CAMP_TOWERS[1]?.[1] ?? 27.8, h: TOWER_H - 2, base: Math.PI * 1.22, spread: 0.75, speed: 0.4, reach: 7, phase: 2 },
  { x: GI.oasis.x0 + 0.5, y: GI.oasis.line, h: 56, base: Math.PI * 0.42, spread: 0.6, speed: 0.5, reach: 4.6, phase: 1 },
  { x: GI.oasis.x1 - 0.5, y: GI.oasis.line, h: 56, base: Math.PI * 0.62, spread: 0.6, speed: 0.38, reach: 4.6, phase: 3.5 },
];
const beamLights = BEAMS.map(() => [0, 1].map(() => ({ x: 0, y: 0, r: 30, color: 'rgba(255, 250, 225, 0.5)' })));
function beamTarget(b: Beam, seconds: number): { x: number; y: number } {
  const a = b.base + Math.sin(seconds * b.speed + b.phase) * b.spread;
  return { x: (b.x + Math.cos(a) * b.reach) * T, y: (b.y + Math.sin(a) * b.reach * 0.7) * T };
}
function drawBeams(c: CanvasRenderingContext2D, d: DrawCtx): void {
  BEAMS.forEach((b, i) => {
    const sx = b.x * T + 6;
    const sy = b.y * T - b.h - 1;
    const t = beamTarget(b, d.seconds);
    const ls = beamLights[i];
    if (ls?.[0]) Object.assign(ls[0], { x: t.x, y: t.y, r: 30 });
    if (ls?.[1]) Object.assign(ls[1], { x: (sx + t.x * 2) / 3, y: (sy + t.y * 2) / 3, r: 16 });
    if (!d.night) return;
    const ang = Math.atan2(t.y - sy, t.x - sx);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const g = c.createLinearGradient(sx, sy, t.x, t.y);
    g.addColorStop(0, 'rgba(255, 252, 230, 0.8)');
    g.addColorStop(1, 'rgba(255, 252, 230, 0.25)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(sx + nx * 1.5, sy + ny * 1.5);
    c.lineTo(t.x + nx * 14, t.y + ny * 14);
    c.lineTo(t.x - nx * 14, t.y - ny * 14);
    c.lineTo(sx - nx * 1.5, sy - ny * 1.5);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255, 252, 230, 0.35)';
    c.beginPath();
    c.ellipse(t.x, t.y, 16, 9, 0, 0, Math.PI * 2);
    c.fill();
    glow(c, sx, sy, 6, '255, 252, 230', 0.9);
  });
}

// ── 人權紀念碑：碑文牆（面向南邊的步道）、兩面刻滿名字的黑色石牆、步道盡頭的百合花 ──
const INSCRIPTION_BY = 16.9;
function inscriptionSprite(): HTMLCanvasElement {
  return cached('gi-inscription', 152, 34, (c) => {
    px(c, 'rgba(0,0,0,0.25)', 2, 31, 150, 3);
    px(c, '#2e3034', 0, 6, 150, 26);
    px(c, '#45484e', 0, 6, 150, 2);
    px(c, '#222428', 0, 29, 150, 3);
    text(c, '綠島人權紀念碑', 75, 12.5, '#e8d9a8', `900 7px ${SERIF_TC}`);
    text(c, '在那個時代，有多少母親，', 75, 20, '#d8d4c8', `700 5px ${SERIF_TC}`);
    text(c, '為她們被囚禁在這個島上的孩子，長夜哭泣', 75, 25.5, '#d8d4c8', `700 5px ${SERIF_TC}`, 'center', 140);
  });
}
function nameWallSprite(key: string): HTMLCanvasElement {
  const mm = GI.memorial;
  const h = Math.round((mm.y1 - INSCRIPTION_BY) * T);
  return cached(`gi-namewall-${key}`, 14, h + 10, (c) => {
    // 牆越往南（步道越深）越高：牆頂一條、牆面刻滿名字（一行行白色細線）
    for (let y = 0; y < h; y += 1) {
      const k = y / h;
      const face = Math.round(2 + k * 8);
      px(c, '#2e3034', 0, y + 4, 14, 1);
      px(c, '#1e2024', key === 'w' ? 14 - face : 0, y + 4, face, 1);
    }
    px(c, '#4a4d52', 0, 4, 14, 1);
    for (let y = 8; y < h; y += 3) {
      const len = 3 + ((y * 7) % 6);
      px(c, 'rgba(230,226,214,0.55)', key === 'w' ? 14 - len - 1 : 1, y + 4, len, 1);
    }
    px(c, 'rgba(0,0,0,0.25)', 0, h + 4, 14, 3);
  });
}
function drawLilies(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  for (let k = -3; k <= 3; k += 1) {
    px(c, '#4a7a3a', cx + k * 3, by - 7, 1, 7);
    px(c, '#ffffff', cx + k * 3 - 1, by - 9 - (k % 2 ? 1 : 0), 3, 2);
    px(c, '#f2e8a0', cx + k * 3, by - 9 - (k % 2 ? 1 : 0), 1, 1);
  }
}

// ── 南寮漁港：渡輪站、交通船、靠岸的郵輪、郵輪碼頭的牌子、繫船柱 ──
function terminalSprite(): HTMLCanvasElement {
  const w = Math.round((GI.terminal.x1 - GI.terminal.x0) * T);
  return cached('gi-terminal', w, 54, (c) => {
    px(c, '#f4f6f8', 0, 12, w, 42);
    px(c, '#1f7a5a', 0, 8, w, 6);
    px(c, '#3aa07a', 0, 8, w, 1);
    c.fillStyle = '#2a8a66';
    c.beginPath();
    c.moveTo(-2, 9);
    c.lineTo(w / 2, 1);
    c.lineTo(w + 2, 9);
    c.closePath();
    c.fill();
    px(c, '#ffffff', 6, 16, w - 12, 11);
    px(c, '#1f7a5a', 6, 16, w - 12, 1);
    text(c, '南寮漁港 旅客服務中心', w / 2, 21.5, '#1f3a30', `900 7px ${FONT_TC}`, 'center', w - 16);
    for (let x = 6; x < w / 2 - 10; x += 14) {
      px(c, '#3a5a7a', x, 31, 11, 9);
      px(c, '#a8d4ec', x + 1, 32, 9, 5);
    }
    px(c, '#15171f', w / 2 + 14, 30, 30, 14);
    text(c, '往台東富岡', w / 2 + 29, 34, '#f6c945', `900 5px ${FONT_TC}`);
    for (let k = 0; k < 2; k += 1) px(c, '#7ae08a', w / 2 + 17, 38 + k * 3, 24, 1);
    px(c, '#6a8aa8', w / 2 - 8, 32, 18, 22);
    px(c, '#c9e4f4', w / 2 - 7, 33, 7, 21);
    px(c, '#c9e4f4', w / 2 + 1, 33, 8, 21);
    px(c, 'rgba(0,0,0,0.15)', 0, 52, w, 2);
  });
}
function drawFerry(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = GI.ferry;
  const x0 = Math.round(f.x0 * T);
  const w = Math.round((f.x1 - f.x0) * T);
  const by = Math.round(f.water * T + Math.sin(d.seconds * 0.8) * 1);
  px(c, 'rgba(0,40,60,0.35)', x0 + 2, by, w, 4);
  c.fillStyle = '#f4f6f8';
  c.beginPath();
  c.moveTo(x0, by - 14);
  c.lineTo(x0 + w - 12, by - 14);
  c.lineTo(x0 + w, by - 10);
  c.lineTo(x0 + w - 8, by);
  c.lineTo(x0 + 4, by);
  c.closePath();
  c.fill();
  px(c, '#1f7a5a', x0 + 2, by - 6, w - 12, 3);
  px(c, '#e8a82a', x0 + 4, by - 3, w - 16, 2);
  text(c, '綠島 ↔ 富岡', x0 + w / 2 - 8, by - 10, '#1f3a30', `900 5px ${FONT_TC}`);
  px(c, '#e8ecf0', x0 + 8, by - 30, w - 34, 16);
  px(c, '#c9d2dc', x0 + 8, by - 30, w - 34, 2);
  for (let x = x0 + 12; x < x0 + w - 30; x += 8) px(c, d.night ? '#ffe9a8' : '#2f4a6a', x, by - 26, 6, 5);
  px(c, '#f4f6f8', x0 + w - 40, by - 40, 18, 10);
  px(c, d.night ? '#ffe9a8' : '#2f4a6a', x0 + w - 37, by - 37, 12, 4);
  px(c, '#3a3d45', x0 + w - 32, by - 50, 2, 10);
  px(c, '#3a3d45', x0 + w - 37, by - 48, 12, 1);
  px(c, '#ff5a3a', x0 + 14, by - 22, 4, 4);
  px(c, '#ffffff', x0 + 15, by - 21, 2, 2);
}
// 靠岸的小郵輪：深藍船身、白色的三層船艙、煙囪
function drawCruise(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = GI.cruise;
  const x0 = Math.round(f.x0 * T);
  const w = Math.round((f.x1 - f.x0) * T);
  const by = Math.round(f.water * T + Math.sin(d.seconds * 0.6 + 1) * 0.8);
  px(c, 'rgba(0,40,60,0.35)', x0 + 2, by, w, 4);
  c.fillStyle = '#1e3a64';
  c.beginPath();
  c.moveTo(x0, by - 16);
  c.lineTo(x0 + w - 14, by - 16);
  c.lineTo(x0 + w + 2, by - 12);
  c.lineTo(x0 + w - 10, by);
  c.lineTo(x0 + 6, by);
  c.closePath();
  c.fill();
  px(c, '#e23a2a', x0 + 6, by - 3, w - 18, 2);
  px(c, '#ffffff', x0 + 2, by - 16, w - 16, 2);
  for (let x = x0 + 8; x < x0 + w - 18; x += 7) px(c, d.night ? '#ffe9a8' : '#a8c8e0', x, by - 10, 3, 3);
  // 船艙三層
  for (const [dy, inset] of [[-28, 8], [-38, 16], [-46, 26]] as const) {
    px(c, '#f6f8fa', x0 + inset, by + dy, w - inset * 2 - 6, dy === -28 ? 12 : dy === -38 ? 10 : 8);
    for (let x = x0 + inset + 3; x < x0 + w - inset - 10; x += 6) px(c, d.night ? '#ffe9a8' : '#3a5a7a', x, by + dy + 3, 4, 3);
  }
  // 煙囪
  px(c, '#1e3a64', x0 + w / 2 - 6, by - 58, 12, 12);
  px(c, '#e23a2a', x0 + w / 2 - 6, by - 55, 12, 3);
  // 船頭的旗桿
  px(c, '#3a3d45', x0 + w - 18, by - 34, 1, 18);
  px(c, '#f6c945', x0 + w - 17, by - 34, 6, 4);
}
const BOLLARDS = [3, 6.4, 9.8, 12.6, 16.2];
function drawBollard(c: CanvasRenderingContext2D, x: number): void {
  const cx = Math.round(x * T);
  const by = Math.round((GI.harbor.y1 - 0.15) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by, 7, 2);
  px(c, '#2a2a30', cx - 2, by - 6, 5, 6);
  px(c, '#2a2a30', cx - 3, by - 7, 7, 2);
  px(c, '#4a4a52', cx - 1, by - 6, 1, 5);
}
const PIER = { x: 13.4, y: GI.harbor.y1 - 0.7 };
const PIER_SIGN_X = 15.2;
const PIER_SIGN_Y = GI.harbor.y1 - 1.6;
function drawPierSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(PIER_SIGN_X * T);
  const by = Math.round(PIER_SIGN_Y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#5a5d66', cx, by - 22, 2, 22);
  px(c, '#1e3a64', cx - 14, by - 32, 30, 11);
  px(c, '#ffffff', cx - 13, by - 31, 28, 1);
  text(c, '郵輪碼頭', cx + 1, by - 26, '#ffffff', `900 6px ${FONT_TC}`);
  if (d.night) glow(c, cx + 1, by - 26, 18, '200, 230, 255', 0.4);
}

// 海草冰店：白牆藍邊、浪板屋頂、大招牌、冰櫃裡一盆盆海草凍
function iceShopSprite(): HTMLCanvasElement {
  const s = GI.iceShop;
  const w = Math.round((s.x1 - s.x0) * T);
  return cached('gi-ice', w, 62, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, 59, w, 3);
    // 浪板屋頂
    px(c, '#3a8ab8', -1, 10, w + 2, 9);
    for (let x = 0; x < w; x += 4) px(c, '#2a6a98', x, 10, 1, 9);
    px(c, '#5aaad8', -1, 10, w + 2, 1);
    // 招牌
    px(c, '#ffffff', 10, 0, w - 20, 12);
    px(c, '#1f6a9a', 10, 0, w - 20, 1);
    px(c, '#1f6a9a', 10, 11, w - 20, 1);
    text(c, '綠島海草冰', w / 2, 6.5, '#1f6a9a', `900 8px ${FONT_TC}`);
    // 牆、店面
    px(c, '#f6f4ee', 0, 19, w, 40);
    px(c, '#2a7ab8', 0, 19, w, 2);
    px(c, '#3a3d45', 8, 26, w - 16, 22);
    px(c, '#fdf6e0', 9, 27, w - 18, 20);
    // 菜單、冰櫃（綠色的海草凍）、剉冰機
    px(c, '#2a2d33', 12, 29, 22, 14);
    text(c, '海草冰', 23, 33, '#f6c945', `800 5px ${FONT_TC}`);
    text(c, '$50', 23, 39, '#ffffff', `800 5px ${FONT_TC}`);
    px(c, '#c8d8e0', 40, 36, 34, 11);
    for (let x = 42; x < 72; x += 8) {
      px(c, '#f2f2f2', x, 38, 6, 4);
      px(c, '#5a8a3a', x + 1, 38, 4, 2);
    }
    px(c, '#9aa3b2', w - 34, 30, 10, 17);
    px(c, '#e8ecf0', w - 32, 26, 6, 5);
    px(c, '#6a7080', w - 30, 31, 2, 4);
    // 前面的檯子
    px(c, '#2a7ab8', 0, 48, w, 11);
    px(c, '#5aaad8', 0, 48, w, 1);
    text(c, '冰涼 · 消暑', w / 2, 53.5, '#ffffff', `800 5px ${FONT_TC}`);
  });
}

// 溫泉蛋的小攤：竹棚、招牌、熱水池上吊著竹籃（裡面是雞蛋）、蒸氣
function eggStallSprite(): HTMLCanvasElement {
  return cached('gi-egg', 52, 48, (c) => {
    px(c, 'rgba(0,0,0,0.22)', 4, 45, 44, 3);
    // 竹柱、茅草棚
    px(c, '#9a7a42', 6, 12, 2, 34);
    px(c, '#9a7a42', 44, 12, 2, 34);
    c.fillStyle = '#c8a860';
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(8, 4);
    c.lineTo(44, 4);
    c.lineTo(52, 16);
    c.closePath();
    c.fill();
    for (let x = 2; x < 50; x += 3) px(c, '#a8884a', x, 7, 1, 8);
    px(c, '#8a6a3a', 0, 15, 52, 2);
    // 招牌
    px(c, '#f4ead0', 14, 18, 24, 9);
    px(c, '#8a3a1a', 14, 18, 24, 1);
    text(c, '溫泉蛋', 26, 22.8, '#8a3a1a', `900 6px ${FONT_TC}`);
    // 熱水池（石頭砌的方池）
    px(c, '#6a6460', 8, 34, 36, 11);
    px(c, '#9a948a', 8, 34, 36, 2);
    px(c, '#9ad8cc', 10, 36, 32, 6);
    // 竹竿上吊的竹籃
    px(c, '#8a6a3a', 10, 30, 32, 1);
    for (const x of [14, 23, 32]) {
      px(c, '#6a5030', x + 2, 31, 1, 4);
      px(c, '#b8904a', x, 35, 6, 4);
      px(c, '#f6ecd4', x + 1, 35, 2, 2);
      px(c, '#f6ecd4', x + 3, 36, 2, 2);
    }
    // 一盤生雞蛋
    px(c, '#c8c0b0', 40, 28, 10, 3);
    for (let k = 0; k < 4; k += 1) px(c, '#f6ecd4', 41 + k * 2, 26, 2, 2);
  });
}
const EGG_W = 52;
function drawEggStall(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(GI.eggX * T);
  const by = Math.round(GI.eggY * T);
  blit(c, eggStallSprite(), cx - EGG_W / 2, by + 2);
  steam(c, cx - 4, by - 8, d.seconds, 3, 10);
}

// 蒸氣：一縷縷往上飄、慢慢散掉
function steam(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, n: number, spread: number): void {
  for (let k = 0; k < n; k += 1) {
    const t = (seconds * 0.35 + k / n) % 1;
    const sx = x + ((k * 7) % spread) - spread / 2 + Math.sin(seconds * 1.3 + k * 2) * 3 + t * 4;
    const sy = y - t * 22;
    const a = 0.75 * (1 - t);
    c.fillStyle = `rgba(248,250,255,${a})`;
    c.beginPath();
    c.ellipse(sx, sy, 3 + t * 5, 2 + t * 3, 0, 0, Math.PI * 2);
    c.fill();
  }
}
function drawSpringSteam(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = GI.spring;
  steam(c, s.x * T, s.y * T, d.seconds, 7, s.rx * T * 1.6);
  for (const p of GI.pools) steam(c, p.x * T, p.y * T, d.seconds + p.x, 3, p.rx * T * 1.4);
  // 泉水冒泡
  for (let k = 0; k < 6; k += 1) {
    const t = (d.seconds * 0.8 + k * 0.37) % 1;
    const bx = s.x * T + Math.cos(k * 2.1) * s.rx * T * 0.6;
    const bby = s.y * T + Math.sin(k * 2.1) * s.ry * T * 0.5;
    if (t < 0.5) px(c, 'rgba(255,255,255,0.7)', Math.round(bx), Math.round(bby), 2, 2);
  }
  if (d.night) glow(c, s.x * T, s.y * T, s.rx * T + 10, '255, 200, 130', 0.25);
}
// 溫泉的石椅（圓圓的石頭凳）
function drawSpringStool(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(cx, by + 1, 7, 2.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4a4440';
  c.beginPath();
  c.ellipse(cx, by - 2, 7, 4.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#7a7268';
  c.beginPath();
  c.ellipse(cx, by - 3, 6, 3.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c8c0b0';
  c.beginPath();
  c.ellipse(cx, by - 5, 5, 2.2, 0, 0, Math.PI * 2);
  c.fill();
  // 坐墊（毛巾）
  px(c, '#f2f2f2', cx - 3, by - 6, 6, 2);
}
// 朝日溫泉的木牌
function drawSpringSign(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(50.6 * T);
  const by = Math.round(31.4 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 14, by, 30, 2);
  px(c, '#6a4428', cx - 12, by - 14, 2, 14);
  px(c, '#6a4428', cx + 12, by - 14, 2, 14);
  px(c, '#8a5a32', cx - 15, by - 24, 32, 11);
  px(c, '#a8703f', cx - 15, by - 24, 32, 1);
  text(c, '朝日溫泉', cx + 1, by - 18.5, '#fff4d8', `900 7px ${SERIF_TC}`);
  if (d.night) glow(c, cx + 1, by - 18, 16, '255, 200, 130', 0.35);
}

// ── 礁岩：將軍岩（像戴著盔帽的將軍側臉）、外海的哈巴狗岩與睡美人岩 ──
function generalSprite(): HTMLCanvasElement {
  return cached('gi-general', 44, 56, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.ellipse(22, 53, 20, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = BASALT;
    c.beginPath();
    c.moveTo(4, 54);
    c.lineTo(8, 30);
    c.lineTo(12, 14);
    c.lineTo(16, 6);
    c.lineTo(26, 4);
    c.lineTo(32, 10);
    c.lineTo(30, 18);
    c.lineTo(35, 22);
    c.lineTo(32, 28);
    c.lineTo(36, 36);
    c.lineTo(40, 54);
    c.closePath();
    c.fill();
    c.fillStyle = BASALT_LIGHT;
    c.beginPath();
    c.moveTo(12, 16);
    c.lineTo(16, 8);
    c.lineTo(22, 7);
    c.lineTo(16, 20);
    c.lineTo(12, 40);
    c.lineTo(9, 40);
    c.closePath();
    c.fill();
    for (const [x, y] of [[20, 26], [24, 38], [16, 46], [30, 44]] as const) px(c, '#3a3634', x, y, 3, 2);
    // 頂上一點草
    px(c, '#5f9440', 18, 4, 6, 2);
    px(c, '#7aaa56', 20, 3, 3, 1);
  });
}
function drawSeaRocks(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const foam = (x: number, y: number, w: number) => {
    for (let k = 0; k < w; k += 4) px(c, `rgba(255,255,255,${0.5 + 0.3 * Math.sin(d.seconds * 2 + k + x)})`, Math.round(x + k), Math.round(y + Math.sin(d.seconds * 1.5 + k) * 1), 4, 1);
  };
  // 哈巴狗岩：坐著的小狗（圓圓的頭、垂下來的耳朵、翹起的鼻子）
  const hx = 40.4 * T;
  const hy = 40.6 * T;
  c.fillStyle = BASALT;
  c.beginPath();
  c.moveTo(hx - 18, hy);
  c.lineTo(hx - 16, hy - 12);
  c.lineTo(hx - 8, hy - 18);
  c.lineTo(hx - 6, hy - 28);
  c.lineTo(hx + 2, hy - 34);
  c.lineTo(hx + 10, hy - 32);
  c.lineTo(hx + 15, hy - 27);
  c.lineTo(hx + 12, hy - 24);
  c.lineTo(hx + 8, hy - 22);
  c.lineTo(hx + 10, hy - 12);
  c.lineTo(hx + 16, hy);
  c.closePath();
  c.fill();
  px(c, BASALT_LIGHT, hx - 4, hy - 31, 8, 2);
  px(c, '#3a3634', hx - 2, hy - 30, 4, 9);
  px(c, '#2a2624', hx + 6, hy - 28, 2, 2);
  foam(hx - 22, hy, 42);
  // 睡美人岩：躺著的側臉（額頭、鼻子、嘴唇、下巴），後面接著身體，頭髮散在海上
  const bx = 47.2 * T;
  const by = 41.6 * T;
  c.save();
  c.translate(0, by);
  c.scale(1, 1.7);
  c.translate(0, -by);
  c.fillStyle = BASALT;
  c.beginPath();
  c.moveTo(bx - 40, by);
  c.lineTo(bx - 38, by - 6);
  c.lineTo(bx - 30, by - 9);
  c.lineTo(bx - 24, by - 15);
  c.lineTo(bx - 20, by - 14);
  c.lineTo(bx - 18, by - 19);
  c.lineTo(bx - 15, by - 17);
  c.lineTo(bx - 13, by - 18);
  c.lineTo(bx - 11, by - 15);
  c.lineTo(bx - 6, by - 14);
  c.lineTo(bx + 4, by - 11);
  c.lineTo(bx + 12, by - 13);
  c.lineTo(bx + 22, by - 10);
  c.lineTo(bx + 32, by - 7);
  c.lineTo(bx + 42, by);
  c.closePath();
  c.fill();
  px(c, BASALT_LIGHT, bx - 20, by - 15, 6, 1);
  px(c, BASALT_LIGHT, bx + 4, by - 11, 16, 1);
  c.restore();
  foam(bx - 44, by, 88);
}

// ── 梅花鹿：棕色身上有白點，走一走、停下來低頭吃草（用時間算）──
interface DeerLane {
  x0: number;
  x1: number;
  y: number;
  phase: number;
  buck: boolean;
}
const DEER: DeerLane[] = [
  { x0: 16.4, x1: 22.6, y: 8.4, phase: 0, buck: true },
  { x0: 23.4, x1: 29.2, y: 9.8, phase: 13, buck: false },
  { x0: 19.6, x1: 24, y: 6.9, phase: 27, buck: false },
  { x0: 1.2, x1: 4.6, y: 7, phase: 7, buck: false },
  { x0: 51.6, x1: 54.8, y: 25.4, phase: 19, buck: true },
];
function drawDeer(c: CanvasRenderingContext2D, lane: DeerLane, seconds: number): void {
  const u = (seconds + lane.phase) % 44;
  let k: number;
  let dir: 1 | -1;
  let grazing = false;
  if (u < 12) {
    k = u / 12;
    dir = 1;
  } else if (u < 22) {
    k = 1;
    dir = 1;
    grazing = true;
  } else if (u < 34) {
    k = 1 - (u - 22) / 12;
    dir = -1;
  } else {
    k = 0;
    dir = -1;
    grazing = true;
  }
  const cx = Math.round((lane.x0 + (lane.x1 - lane.x0) * k) * T);
  const by = Math.round(lane.y * T);
  const step = grazing ? 0 : Math.floor(seconds * 6) % 2;
  const body = '#b0703a';
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 2);
  for (const [lx, alt] of [[-5, 0], [-3, 1], [3, 0], [5, 1]] as const) px(c, '#6a4428', cx + lx * dir, by - 7 + (alt === step ? 1 : 0), 1, 7 - (alt === step ? 1 : 0));
  px(c, body, cx - 7, by - 12, 14, 6);
  px(c, '#e2c49a', cx - 6, by - 7, 12, 1);
  px(c, '#ffffff', cx - 7 * dir - (dir > 0 ? 0 : 2), by - 12, 3, 3);
  // 梅花鹿身上的白點
  for (const [sx, sy] of [[-4, -11], [-1, -10], [2, -11], [4, -9], [-3, -9], [1, -8]] as const) px(c, '#f4e6cc', cx + sx * dir, by + sy, 1, 1);
  const hx = cx + dir * 7;
  if (grazing) {
    px(c, body, hx - (dir > 0 ? 0 : 3), by - 10, 3, 6);
    px(c, body, hx + (dir > 0 ? 1 : -5), by - 5, 4, 4);
  } else {
    px(c, body, hx - (dir > 0 ? 1 : 2), by - 17, 3, 7);
    px(c, body, hx + (dir > 0 ? 0 : -4), by - 19, 5, 4);
    px(c, '#2a1a14', hx + (dir > 0 ? 4 : -4), by - 18, 1, 1);
    px(c, body, hx - dir * 2, by - 21, 1, 2);
    if (lane.buck) {
      px(c, '#d9c4a0', hx, by - 25, 1, 6);
      px(c, '#d9c4a0', hx - dir * 2, by - 24, 1, 2);
      px(c, '#d9c4a0', hx + dir, by - 26, 1, 2);
    }
  }
}
// 「梅花鹿出沒 請勿餵食」的牌子
function drawDeerSign(c: CanvasRenderingContext2D): void {
  const cx = Math.round(15.6 * T);
  const by = Math.round(10.5 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 3, by, 7, 2);
  px(c, '#5a5d66', cx, by - 16, 2, 16);
  c.fillStyle = '#f6c945';
  c.beginPath();
  c.moveTo(cx + 1, by - 30);
  c.lineTo(cx + 12, by - 19);
  c.lineTo(cx + 1, by - 8);
  c.lineTo(cx - 10, by - 19);
  c.closePath();
  c.fill();
  c.strokeStyle = '#2a2d33';
  c.lineWidth = 1;
  c.stroke();
  text(c, '鹿', cx + 1, by - 19, '#2a2d33', `900 8px ${FONT_TC}`);
}

// ── 南岸的浪、淺水珊瑚礁的水面光紋、外海的漁船 ──
function drawSurface(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let i = 0; i < 30; i += 1) {
    const x = GI.reef.x0 + ((i * 2.37 + d.seconds * (0.15 + (i % 3) * 0.05)) % (GI.reef.x1 - GI.reef.x0));
    const y = GI.shore + 0.5 + ((i * 0.61) % 5);
    if (!inReef(x, y)) continue;
    const a = 0.25 + 0.3 * Math.sin(d.seconds * 2 + i);
    if (a > 0.05) px(c, `rgba(255,255,255,${a})`, Math.round(x * T), Math.round(y * T), 4 + (i % 3) * 2, 1);
  }
  const push = Math.sin(d.seconds * 0.9) * 3;
  for (let x = GI.harbor.x1 * T; x < (GI.rockX0 - 0.4) * T; x += 6) {
    const yy = GI.shore * T + push + Math.sin(x * 0.05 + d.seconds) * 1.5;
    px(c, 'rgba(255,255,255,0.85)', Math.round(x), Math.round(yy), 6, 2);
    px(c, 'rgba(255,255,255,0.35)', Math.round(x), Math.round(yy - 3), 6, 1);
  }
  for (let x = GI.reef.x0; x < GI.reef.x1; x += 0.4) {
    const y = reefDepth(x) + 0.5 + Math.sin(d.seconds * 1.1 + x * 0.8) * 0.12;
    px(c, `rgba(255,255,255,${0.35 + 0.3 * Math.sin(d.seconds * 1.5 + x * 2)})`, Math.round(x * T), Math.round(y * T), 5, 1);
  }
  for (let x = GI.rockX0 - 0.4; x < GI.W; x += 0.5) {
    const y = rockEdge(x) + 0.3 + Math.sin(d.seconds * 1.3 + x) * 0.1;
    px(c, `rgba(255,255,255,${0.5 + 0.3 * Math.sin(d.seconds * 2 + x)})`, Math.round(x * T), Math.round(y * T), 6, 1);
  }
}
// 北岸拍上礁岩的浪
function drawNorthSurf(c: CanvasRenderingContext2D, d: DrawCtx): void {
  for (let x = 0; x < GI.oasis.x0; x += 0.5) {
    const y = northCoast(x) - 0.25 + Math.sin(d.seconds * 1.2 + x) * 0.08;
    px(c, `rgba(255,255,255,${0.45 + 0.3 * Math.sin(d.seconds * 2 + x * 1.3)})`, Math.round(x * T), Math.round(y * T), 6, 1);
  }
}
const FISHING_BOATS: [number, number][] = [[6, 38.6], [22, 41.4], [32, 43.2], [54, 39.6], [13, 42.8]];
function drawOffshore(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  // 開往台東的交通船（往西開出去）
  const fx = Math.round((GI.W + 8 - ((d.seconds * 0.04) % 1) * (GI.W + 16)) * T);
  const fy = Math.round(39.6 * T + Math.sin(d.seconds * 0.9) * 1);
  px(c, 'rgba(255,255,255,0.6)', fx + 22, fy + 1, 16, 2);
  c.fillStyle = '#f4f6f8';
  c.beginPath();
  c.moveTo(fx + 22, fy - 8);
  c.lineTo(fx - 16, fy - 8);
  c.lineTo(fx - 24, fy - 5);
  c.lineTo(fx - 18, fy);
  c.lineTo(fx + 20, fy);
  c.closePath();
  c.fill();
  px(c, '#1f7a5a', fx - 18, fy - 3, 38, 2);
  px(c, '#e8ecf0', fx - 10, fy - 15, 24, 7);
  for (let x = fx - 8; x < fx + 12; x += 5) px(c, d.night ? '#ffe9a8' : '#2f4a6a', x, fy - 13, 3, 3);
  for (const [bx, by] of FISHING_BOATS) {
    const x = Math.round(bx * T);
    const y = Math.round(by * T + Math.sin(d.seconds * 0.9 + bx) * 1.5);
    px(c, '#f2f2f2', x - 9, y - 4, 18, 4);
    px(c, '#2a7aa8', x - 9, y - 1, 18, 1);
    px(c, '#3a3d45', x - 2, y - 9, 6, 5);
    px(c, '#3a3d45', x + 6, y - 14, 1, 10);
    if (d.night) {
      px(c, '#fff8d8', x + 4, y - 14, 5, 2);
      glow(c, x + 6, y - 12, 12, '255, 250, 210', 0.6);
    }
  }
  c.restore();
}

// ── 組成 CityScene 用的資料 ──
const RENTAL_SCOOTERS: [number, number][] = [10.1, 11.1, 12.1, 13.1, 14.1, 15.1].map((x): [number, number] => [x, 21.7]);
const HARBOR_LAMPS: [number, number][] = [[0.8, 26.6], [9.2, 23.8], [16.6, 22.4]];
const ROAD_LAMPS: [number, number][] = [[3, GI.walkY1 - 0.1], [24.6, GI.walkY1 - 0.1], [33, GI.walkY1 - 0.1], [46, GI.walkY1 - 0.1], [54, GI.walkY1 - 0.1]];
const TREES: [number, number][] = [[29.8, 9.2], [14.2, 6.6], [43.4, 26.2], [55.2, 15.8], [41.8, 15.4]];
const PALMS: [number, number][] = [[17.7, 29.2], [35.2, 29], [0.8, 15.4]];

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = GREENISLAND_SEATS[i];
  if (!s) return;
  if (i < 4) drawDeskStool(c, s.x, s.y);
  else if (i < 8) drawSpringStool(c, s.x, s.y);
  else if (i % 2 === 0) drawStoneBench(c, s.x + 0.6, s.y + 0.15, 2.6);
}
function drawSeatFront(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const s = GREENISLAND_SEATS[i];
  if (!s || i >= 4) return;
  drawDesk(c, s.x, s.y + 0.12, d.night, i);
}

const campSouthBy = GI.camp.y1;
const props: CityProp[] = [
  { y: GI.lighthouse.y, draw: (c, d) => drawLighthouse(c, d) },
  { y: GI.keeper.line, draw: (c) => blit(c, keeperSprite(), GI.keeper.x0 * T, GI.keeper.line * T) },
  { y: 0.5, draw: (c, d) => drawNorthSurf(c, d) },
  { y: 10.5, draw: (c) => drawDeerSign(c) },
  ...DEER.map((lane): CityProp => ({ y: lane.y, draw: (c, d) => drawDeer(c, lane, d.seconds) })),
  { y: GI.oasis.line, draw: (c) => blit(c, oasisSprite(), GI.oasis.x0 * T, GI.oasis.line * T) },
  // 漁港
  { y: GI.iceShop.line, draw: (c) => blit(c, iceShopSprite(), GI.iceShop.x0 * T, GI.iceShop.line * T) },
  { y: GI.cartY, draw: (c, d) => drawFoodCart(c, GI.cartX, GI.cartY, '飛魚卵香腸', '#c0392b', ['#b8442a', '#e8a070', '#b8442a'], d.seconds, 23) },
  ...RENTAL_SCOOTERS.map(([x, y], i): CityProp => ({ y, draw: (c) => drawParkedScooter(c, x, y, SCOOTER_COLORS[i % SCOOTER_COLORS.length] ?? '#f2f2f2') })),
  { y: GI.terminal.line, draw: (c) => blit(c, terminalSprite(), GI.terminal.x0 * T, GI.terminal.line * T) },
  ...BOLLARDS.map((x): CityProp => ({ y: GI.harbor.y1 - 0.15, draw: (c) => drawBollard(c, x) })),
  { y: PIER_SIGN_Y, draw: (c, d) => drawPierSign(c, d) },
  { y: GI.ferry.water, draw: (c, d) => drawFerry(c, d) },
  { y: GI.cruise.water, draw: (c, d) => drawCruise(c, d) },
  // 新生訓導處
  { y: CAMP_N_BY, draw: (c) => blit(c, campNorthSprite(), GI.camp.x0 * T, CAMP_N_BY * T + 4) },
  { y: CAMP_N_BY + 0.01, draw: (c) => drawSideWall(c, GI.camp.x0) },
  { y: CAMP_N_BY + 0.01, draw: (c) => drawSideWall(c, GI.camp.x1 - 0.62) },
  { y: campSouthBy, draw: (c) => blit(c, campSouthSprite(), GI.camp.x0 * T, campSouthBy * T + 4) },
  { y: GI.barracks.line, draw: (c) => blit(c, barracksSprite(), GI.barracks.x0 * T - 4, GI.barracks.line * T) },
  { y: GI.room.wallY, draw: (c) => blit(c, roomWallSprite(), GI.room.x0 * T, GI.room.wallY * T) },
  { y: GI.room.wallY + 0.01, draw: (c) => drawRoomSides(c) },
  { y: GI.slogan.line, draw: (c) => blit(c, sloganSprite(), GI.slogan.x0 * T, GI.slogan.line * T) },
  ...CAMP_TOWERS.map(([x, y]): CityProp => ({ y: y + 0.02, draw: (c) => drawCampTower(c, x, y) })),
  // 人權紀念碑
  { y: INSCRIPTION_BY, draw: (c) => blit(c, inscriptionSprite(), ((GI.memorial.walk0 + GI.memorial.walk1) / 2) * T - 76, INSCRIPTION_BY * T) },
  { y: INSCRIPTION_BY + 0.01, draw: (c) => blit(c, nameWallSprite('w'), (GI.memorial.walk0 - 0.85) * T, GI.memorial.y1 * T + 6) },
  { y: INSCRIPTION_BY + 0.01, draw: (c) => blit(c, nameWallSprite('e'), GI.memorial.walk1 * T - 1, GI.memorial.y1 * T + 6) },
  { y: GI.memorial.y1 + 1.2, draw: (c) => drawLilies(c, GI.memorial.walk0 - 0.6, GI.memorial.y1 + 1.2) },
  { y: GI.memorial.y1 + 1.2, draw: (c) => drawLilies(c, GI.memorial.walk1 + 0.6, GI.memorial.y1 + 1.2) },
  // 南岸：溫泉、煮蛋攤、將軍岩、浪、外海
  { y: GI.eggY, draw: (c, d) => drawEggStall(c, d) },
  { y: GI.spring.y + 0.2, draw: (c, d) => drawSpringSteam(c, d) },
  { y: 31.4, draw: (c, d) => drawSpringSign(c, d) },
  { y: GI.general.y, draw: (c) => blit(c, generalSprite(), GI.general.x * T - 22, GI.general.y * T + 2) },
  { y: GI.shore + 0.04, draw: (c, d) => drawSurface(c, d) },
  { y: 40.6, draw: (c, d) => drawSeaRocks(c, d) },
  { y: 38, draw: (c, d) => drawOffshore(c, d) },
  ...PALMS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPalm(c, x, y, d.seconds, 38) })),
  ...TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  ...HARBOR_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  ...ROAD_LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  // 探照燈畫在最上面（光是從高處照下來的）
  { y: 99, draw: (c, d) => drawBeams(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 海裡不能走（柴口的淺水珊瑚礁例外，可以下去浮潛）；溫泉池裡不能走
function blocked(x: number, y: number): boolean {
  return (isWater(x, y) && !inReef(x, y)) || inPool(x, y);
}
const cp = GI.camp;
const mm = GI.memorial;
const solid: Rect[] = [
  // 北岸：燈塔、看守小屋、綠洲山莊
  r(GI.lighthouse.x - 0.8, GI.lighthouse.y - 0.6, GI.lighthouse.x + 0.8, GI.lighthouse.y),
  r(GI.keeper.x0, GI.keeper.line - 1.4, GI.keeper.x1, GI.keeper.line - 0.1),
  r(GI.oasis.x0, 0, GI.oasis.x1, GI.oasis.line - 0.15),
  r(15.5, 10.2, 15.8, 10.5),
  // 漁港
  r(GI.iceShop.x0, 15, GI.iceShop.x1, GI.iceShop.line - 0.15),
  r(GI.cartX - 1.25, GI.cartY - 0.8, GI.cartX + 1.25, GI.cartY - 0.05),
  ...RENTAL_SCOOTERS.map(([x, y]) => r(x - 0.3, y - 0.4, x + 0.3, y)),
  r(GI.terminal.x0, 19.8, GI.terminal.x1, GI.terminal.line - 0.15),
  ...BOLLARDS.map((x) => r(x - 0.2, GI.harbor.y1 - 0.5, x + 0.25, GI.harbor.y1)),
  r(PIER_SIGN_X - 0.1, PIER_SIGN_Y - 0.3, PIER_SIGN_X + 0.25, PIER_SIGN_Y),
  // 新生訓導處：外牆（北邊大門開著）、營舍、標語牆、瞭望塔、剖開的營舍
  r(cp.x0, CAMP_N_BY - 0.6, cp.gate0, CAMP_N_BY),
  r(cp.gate1, CAMP_N_BY - 0.6, cp.x1, CAMP_N_BY),
  r(cp.x0, CAMP_N_BY, cp.x0 + 0.65, cp.y1),
  r(cp.x1 - 0.65, CAMP_N_BY, cp.x1, cp.y1),
  r(cp.x0, cp.y1 - 0.5, cp.x1, cp.y1),
  r(GI.barracks.x0, 18.2, GI.barracks.x1, GI.barracks.line - 0.15),
  r(GI.slogan.x0, GI.slogan.line - 0.45, GI.slogan.x1, GI.slogan.line - 0.1),
  r(GI.room.x0, CAMP_N_BY, GI.room.x1, GI.room.wallY - 0.1),
  r(GI.room.x0, GI.room.wallY, GI.room.x0 + 0.3, GI.room.y1),
  r(GI.room.x1 - 0.3, GI.room.wallY, GI.room.x1, GI.room.y1),
  ...DESKS.map((x) => r(x - 0.6, DESK_Y + 0.25, x + 0.6, DESK_Y + 0.6)),
  ...CAMP_TOWERS.map(([x, y]) => r(x - 0.4, y - 0.5, x + 0.4, y)),
  // 人權紀念碑：碑文牆、兩面刻名牆
  r(mm.walk0 - 4.6, INSCRIPTION_BY - 0.6, mm.walk1 + 4.6, INSCRIPTION_BY - 0.1),
  r(mm.walk0 - 0.85, INSCRIPTION_BY, mm.walk0, mm.y1),
  r(mm.walk1, INSCRIPTION_BY, mm.walk1 + 0.85, mm.y1),
  // 南岸
  r(GI.eggX - 1.4, GI.eggY - 0.9, GI.eggX + 1.4, GI.eggY - 0.05),
  r(GI.general.x - 1.1, GI.general.y - 0.7, GI.general.x + 1.1, GI.general.y),
  r(50.3, 31.1, 51.6, 31.4),
  ...PALMS.map(([x, y]) => r(x - 0.2, y - 0.3, x + 0.2, y + 0.1)),
  ...TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...HARBOR_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...ROAD_LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

const lights: CityDef['lights'] = [
  ...ROAD_LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 34 })),
  ...HARBOR_LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 40, color: 'rgba(255, 230, 170, 0.55)' })),
  { x: ((GI.terminal.x0 + GI.terminal.x1) / 2) * T, y: GI.terminal.line * T - 20, r: 60, color: 'rgba(220, 240, 255, 0.45)' },
  { x: ((GI.iceShop.x0 + GI.iceShop.x1) / 2) * T, y: GI.iceShop.line * T - 16, r: 56, color: 'rgba(220, 240, 255, 0.45)' },
  { x: GI.cartX * T, y: GI.cartY * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.55)' },
  { x: GI.ferry.x0 * T + 60, y: GI.ferry.water * T - 24, r: 50, color: 'rgba(255, 233, 168, 0.4)' },
  { x: ((GI.cruise.x0 + GI.cruise.x1) / 2) * T, y: GI.cruise.water * T - 30, r: 64, color: 'rgba(255, 233, 168, 0.45)' },
  { x: PIER_SIGN_X * T, y: PIER_SIGN_Y * T - 26, r: 26, color: 'rgba(200, 230, 255, 0.5)' },
  // 營舍裡桌上的小油燈
  ...DESKS.map((x) => ({ x: (x + 0.45) * T, y: (DESK_Y + 0.3) * T - 15, r: 26, color: 'rgba(255, 200, 110, 0.55)' })),
  // 瞭望塔、綠洲山莊大門的燈
  ...CAMP_TOWERS.map(([x, y]) => ({ x: x * T, y: y * T - TOWER_H + 6, r: 20, color: 'rgba(255, 240, 200, 0.5)' })),
  { x: (GI.oasis.x0 + GI.oasis.x1) / 2 * T - 28, y: GI.oasis.line * T - 30, r: 22, color: 'rgba(255, 230, 170, 0.55)' },
  { x: (GI.oasis.x0 + GI.oasis.x1) / 2 * T + 28, y: GI.oasis.line * T - 30, r: 22, color: 'rgba(255, 230, 170, 0.55)' },
  // 紀念碑前的地燈（安靜的白光）
  { x: ((mm.walk0 + mm.walk1) / 2) * T, y: INSCRIPTION_BY * T - 12, r: 46, color: 'rgba(230, 235, 255, 0.4)' },
  { x: ((mm.walk0 + mm.walk1) / 2) * T, y: mm.y1 * T, r: 30, color: 'rgba(230, 235, 255, 0.3)' },
  // 溫泉的暖光、煮蛋攤、燈塔的燈室
  { x: GI.spring.x * T, y: GI.spring.y * T, r: 80, color: 'rgba(255, 190, 120, 0.45)' },
  ...GI.pools.map((p) => ({ x: p.x * T, y: p.y * T, r: 40, color: 'rgba(255, 190, 120, 0.4)' })),
  { x: GI.eggX * T, y: GI.eggY * T - 20, r: 36, color: 'rgba(255, 210, 140, 0.5)' },
  { x: 50.6 * T, y: 31.4 * T - 18, r: 24, color: 'rgba(255, 200, 130, 0.45)' },
  { x: LH_LAMP.x, y: LH_LAMP.y, r: 40, color: 'rgba(255, 245, 200, 0.7)' },
  ...FISHING_BOATS.map(([x, y]) => ({ x: x * T + 6, y: y * T - 12, r: 26, color: 'rgba(255, 250, 210, 0.55)' })),
  // 會動的光：燈塔的光束、探照燈照到的地方（每一幀在 drawLighthouse／drawBeams 裡更新位置）
  ...lhLights,
  ...beamLights.flat(),
];

const stationX = (GI.terminal.x0 + GI.terminal.x1) / 2;

export const GREENISLAND: CityDef = {
  id: 'greenisland',
  line: 'tra',
  W: GI.W,
  H: GI.H,
  title: { 'zh-TW': '綠島 · 人權園區與海底溫泉', 'en-US': 'Green Island · Human Rights Park & Sea Hot Spring' },
  stop: { 'zh-TW': '綠島（台東轉船）', 'en-US': 'Green Island (ferry via Taitung)' },
  emoji: '🏝️',
  station: {
    x: stationX,
    y: GI.terminal.line + 0.8,
    name: { 'zh-TW': '南寮漁港（往台東）', 'en-US': 'Nanliao Harbor (ferry to Taitung)' },
    arrive: { x: stationX + 2, y: GI.terminal.line + 2 },
  },
  pier: { x: PIER.x, y: PIER.y, name: { 'zh-TW': '南寮港郵輪碼頭', 'en-US': 'Nanliao Cruise Pier' } },
  background: '#1d6ea4',
  soundscape: 'beach',
  paintGround: paintGreenIslandGround,
  props,
  solid,
  blocked,
  swim: inReef,
  seats: GREENISLAND_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  drawSeatFront: (c, i, d) => drawSeatFront(c, i, d),
  shops: GREENISLAND_SHOPS,
  view3d: [
    {
      id: 'zhaori',
      emoji: '♨️',
      at: { x: 50.8, y: 32.4 },
      title: { 'zh-TW': '朝日溫泉 · 立體實景', 'en-US': 'Zhaori Hot Spring in 3D' },
      text: {
        'zh-TW': '從草原坡頂走木階梯下到海邊，泡進冒著熱氣的圓形溫泉池，對著太平洋看日出；晚上是銀河和流星。坡頂還可以騎機車環島一圈。',
        'en-US': 'Take the wooden steps down to the shore and soak in a steaming round pool as the sun rises over the Pacific, or under the Milky Way at night. You can also ride a scooter around the island from the hilltop.',
      },
    },
  ],
  infos: [
    {
      at: r(GI.ferry.x0, GI.harbor.y1 + 0.2, GI.ferry.x1, GI.ferry.water),
      title: { 'zh-TW': '綠島：從火燒島到綠島', 'en-US': 'Green Island: Once “Fire-Burned Island”' },
      text: {
        'zh-TW': '綠島在台東外海約 33 公里，是一座火山島，舊名「火燒島」（傳說是漁民在山頂燒火替出海的人指路），1949 年改名綠島。從台東富岡漁港搭船大約 50 分鐘到南寮漁港，上岸後大家租機車環島（一圈約 20 公里）。這張地圖把散在全島的地方集中在一起：人權園區、將軍岩、哈巴狗岩與睡美人岩其實在島的東北邊，綠島燈塔在北邊的中寮附近，朝日溫泉在東南邊。',
        'en-US': 'Green Island lies about 33 km off Taitung. This volcanic island was once called “Huoshao” (Fire-Burned) Island — legend says fishermen lit fires on the hill to guide boats home — and was renamed in 1949. Ferries from Fugang Harbor take about 50 minutes to Nanliao Harbor, and visitors rent scooters to ride the ~20 km ring road. This map gathers places spread around the island: the human rights park, General Rock and the Pug & Sleeping Beauty rocks are really on the northeast coast, the lighthouse is in the north, and Zhaori Hot Spring is in the southeast.',
      },
    },
    {
      at: r(cp.x0, CAMP_N_BY - 2, cp.gate0, 21),
      title: { 'zh-TW': '新生訓導處（1951–1965）', 'en-US': 'New Life Correction Center (1951–1965)' },
      text: {
        'zh-TW': '白色恐怖時期，1951 年國民政府在綠島設「新生訓導處」，關押被以叛亂罪判刑的政治犯，前後有上千人被送到這裡，很多人只是因為讀了禁書、參加讀書會或被誣告。他們被編成中隊，白天上思想改造的課、勞動，自己上山砍茅草、到海邊敲咾咕石，蓋營舍、砌起這道被叫作「萬里長城」的圍牆。1965 年後政治犯陸續移到台東泰源等地。附近的「十三中隊」公墓，埋著死在島上、沒有家人來認領的人。現在這裡是國家人權博物館的綠島白色恐怖紀念園區，營舍裡的桌子是後來重建的展示，請安靜參觀。',
        'en-US': 'During the White Terror, in 1951 the government set up the “New Life Correction Center” on Green Island to hold political prisoners convicted of sedition — over a thousand people, many guilty only of reading banned books, joining study groups or being falsely accused. Organized into squads, they sat through thought-reform classes and did hard labor: cutting thatch and hauling coral stone to build their own barracks and this wall, nicknamed the “Great Wall”. After 1965 prisoners were moved to places like Taiyuan in Taitung. Nearby, the “13th Squad” cemetery holds those who died here unclaimed. Today it is part of the National Human Rights Museum’s White Terror memorial park; the desks in the barracks are a reconstruction. Please visit quietly.',
      },
    },
    {
      at: r(GI.oasis.x0, 5.6, GI.oasis.x1, GI.oasis.line),
      title: { 'zh-TW': '綠洲山莊', 'en-US': 'Oasis Villa' },
      text: {
        'zh-TW': '名字聽起來像渡假村，其實是 1972 年啟用的「國防部綠島感訓監獄」，用來關押政治犯，高牆、鐵絲網、一間間小牢房，管理比新生訓導處更嚴。柏楊、施明德等人都曾被關在綠島。1987 年解除戒嚴後政治犯陸續移出，監獄後來關閉。現在整修成國家人權博物館園區的一部分，可以進去看當年的牢房和受難者的口述故事。（地圖上把它畫在公路北邊，實際就在新生訓導處旁邊。）',
        'en-US': 'Despite its holiday-resort name, “Oasis Villa” was the Ministry of Defense’s Green Island Reform Prison, opened in 1972 to hold political prisoners behind high walls, barbed wire and tiny cells, under even stricter control than the earlier camp. Writers and activists such as Bo Yang and Shih Ming-teh were held on Green Island. After martial law was lifted in 1987 the political prisoners were gradually moved out and the prison later closed. It is now part of the National Human Rights Museum, where you can see the cells and hear survivors’ testimonies. (On this map it sits north of the road; in reality it is right beside the old camp.)',
      },
    },
    {
      at: r(mm.walk0 - 4.6, mm.y0, mm.walk1 + 4.6, mm.y1 + 1.6),
      title: { 'zh-TW': '人權紀念碑', 'en-US': 'Human Rights Monument' },
      text: {
        'zh-TW': '1999 年落成的綠島人權紀念碑，是一條往海邊慢慢走下去的步道，兩旁的牆上刻著白色恐怖時期在綠島被關押過的人的名字，越往下走牆越高，像走進那個沉重的年代。碑文是曾被關在綠島近十年的作家柏楊寫的：「在那個時代，有多少母親，為她們被囚禁在這個島上的孩子，長夜哭泣」。紀念碑面向大海，旁邊的海邊立著將軍岩。',
        'en-US': 'Completed in 1999, the Green Island Human Rights Monument is a path descending slowly toward the sea, its walls carved with the names of those imprisoned here during the White Terror; the walls rise as you walk down, as if into that heavy era. The inscription was written by author Bo Yang, himself held on Green Island for nearly ten years: “In that era, how many mothers wept through long nights for their children imprisoned on this island.” The monument faces the sea, with General Rock standing on the shore nearby.',
      },
    },
    {
      at: r(GI.lighthouse.x - 1.4, GI.lighthouse.y - 5, GI.lighthouse.x + 1.4, GI.lighthouse.y),
      title: { 'zh-TW': '綠島燈塔', 'en-US': 'Green Island Lighthouse' },
      text: {
        'zh-TW': '1937 年 12 月，美國郵輪「胡佛總統號」在綠島外海觸礁擱淺，島民划著小船冒險救援，船上的人全部獲救。事後美方捐助、在綠島北岸蓋了這座白色燈塔（1939 年完工），二戰時被炸壞，1948 年修復。燈塔高約 33 公尺，晚上光束一圈圈掃過太平洋，替船隻指路。這裡的草地很適合坐下來看海。',
        'en-US': 'In December 1937 the American liner SS President Hoover ran aground off Green Island; islanders rowed out in small boats and everyone aboard was saved. With American donations afterwards, this white lighthouse was built on the north coast (completed 1939). Damaged in WWII, it was restored in 1948. About 33 m tall, its beam sweeps the Pacific at night to guide ships. The lawn here is a lovely spot to sit and watch the sea.',
      },
    },
    {
      at: r(GI.spring.x - GI.spring.rx, GI.spring.y - GI.spring.ry, GI.spring.x + GI.spring.rx, GI.spring.y + GI.spring.ry),
      title: { 'zh-TW': '朝日溫泉', 'en-US': 'Zhaori Hot Spring' },
      text: {
        'zh-TW': '綠島東南角的朝日溫泉是很少見的海底（海水）溫泉：海水滲進地底、被火山的熱加熱後從礁岩縫裡冒出來，常被說是世界上少數幾處之一。海邊有幾個圓形的溫泉池，晚上可以邊泡邊看星空，清晨看日出（所以叫「朝日」）。退潮時礁岩間的泉眼很燙，大家會把雞蛋放在竹籃裡吊進去煮溫泉蛋。從這裡往海上看，還看得到像小狗守著躺著的女孩的「哈巴狗岩與睡美人岩」（實際在島的東北邊）。',
        'en-US': 'Zhaori, on the southeast tip, is a rare seawater hot spring: seawater seeps underground, is heated by volcanic rock, and bubbles up through the reef — often called one of only a few in the world. Round pools by the sea let you soak under the stars at night or watch the sunrise (zhaori means “morning sun”). The vents are so hot that people cook eggs in bamboo baskets. Out at sea you can also spot the “Pug and Sleeping Beauty” rocks — a little dog guarding a reclining girl (really off the northeast coast).',
      },
    },
    {
      at: r(16, 6, 29.6, 10.4),
      title: { 'zh-TW': '綠島的梅花鹿', 'en-US': 'Green Island’s Sika Deer' },
      text: {
        'zh-TW': '1970 年代綠島很多人家養梅花鹿取鹿茸，後來鹿茸價格下跌、養的人變少，很多鹿被放養或跑到野外，在島上繁衍，現在估計有上千隻，路邊、草地、民宿門口都常看到。牠們是野生的：不要餵食、不要摸，騎機車要小心牠們突然跑出來。',
        'en-US': 'In the 1970s many Green Island families raised sika deer for their antler velvet. When prices fell, many deer were released or wandered off and multiplied in the wild — today there are thought to be over a thousand, often seen by roads, on lawns and outside guesthouses. They are wild: don’t feed or touch them, and watch out for them on the road when riding.',
      },
    },
  ],
  labels: [
    { x: 35.1, y: 15.9, text: { 'zh-TW': '📖 營舍裡的木桌', 'en-US': '📖 Barracks desks' }, color: '#fde68a' },
    { x: 45.4, y: 30.2, text: { 'zh-TW': '♨️ 朝日溫泉（石椅）', 'en-US': '♨️ Zhaori Hot Spring seats' }, color: '#fdba74' },
    { x: 7.2, y: 9.7, text: { 'zh-TW': '🗼 燈塔草地（看海石椅）', 'en-US': '🗼 Lighthouse lawn benches' }, color: '#bae6fd' },
    { x: 28, y: 32.6, text: { 'zh-TW': '🤿 柴口浮潛區（走進淺水）', 'en-US': '🤿 Chaikou snorkel zone' }, color: '#5eead4' },
  ],
  walkers: [
    { x0: 0.6, y0: 11.1, x1: 30.4, y1: 11.1, count: 3 },
    { x0: 0.6, y0: 14, x1: 55.4, y1: 14, count: 4 },
    { x0: 1, y0: 25.2, x1: 16.6, y1: 25.2, count: 3 },
    { x0: 17.7, y0: 14.6, x1: 17.7, y1: 28.6, count: 1 },
    { x0: 19.6, y0: 23.7, x1: 39, y1: 23.7, count: 2 },
    { x0: 28.5, y0: 15.8, x1: 28.5, y1: 23.4, count: 1 },
    { x0: 18.4, y0: 29.2, x1: 35, y1: 29.2, count: 2 },
    { x0: 41.4, y0: 14.6, x1: 41.4, y1: 29.4, count: 1 },
    { x0: mm.walk0 + 1.6, y0: 17.6, x1: mm.walk0 + 1.6, y1: mm.y1 + 1, count: 1 },
    { x0: 39.6, y0: 36, x1: 55, y1: 36, count: 2 },
    // 浮潛的人（走在淺水區裡會畫成只露出頭的泳客）
    { x0: 23.4, y0: 32.8, x1: 32.6, y1: 32.8, count: 2 },
    { x0: 25, y0: 34.6, x1: 31, y1: 34.6, count: 1 },
  ],
  traffic: [
    // 環島公路：機車為主（CityScene 會混一些計程車）
    { y: 12.35, dir: 1, x0: 0, x1: GI.W, count: 3 },
    { y: 13.2, dir: -1, x0: 0, x1: GI.W, count: 3 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點營舍裡的木桌、溫泉邊的石椅或燈塔草地的石椅坐下專注 · 走進柴口的淺水區浮潛 · 買海草冰、飛魚卵香腸、自己煮溫泉蛋 · 點地標看介紹 · 南寮漁港搭船回台東，郵輪碼頭搭船去別的島',
    'en-US': 'WASD / arrows to move · click a barracks desk, hot-spring stone seat or lighthouse bench to focus · walk into the Chaikou shallows to snorkel · grab seaweed ice, roe sausage or cook a hot-spring egg · click landmarks for info · Nanliao Harbor ferry back to Taitung, cruise pier to other islands',
  },
  hintTouch: {
    'zh-TW': '點木桌、石椅坐下專注 · 走進淺水區浮潛 · 走到攤子買東西 · 點地標看介紹 · 南寮漁港搭船',
    'en-US': 'Tap a desk or bench to focus · walk into the shallows to snorkel · visit the stalls · tap landmarks · Nanliao Harbor ferry',
  },
};
