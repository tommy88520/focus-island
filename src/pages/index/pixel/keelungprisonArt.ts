// 基隆監獄的美術：
// - 遠景：陰陰的天空、基隆的山（山上的房子、飄著霧）。
// - 監獄：北牆、東西側牆（俯視）、南牆（看得到整面牆、上面蛇腹鐵絲網、大門的鐵柵門和門楣）、四個角的崗哨；
//   牆裡的仁舍、愛舍（鐵窗）、圖書室（看得到書架）、運動場（籃球場、跑道，白天有收容人走圈）、第二工場（受託加工）；
//   剖開來的巧克力工場：白色磁磚、調溫機流出巧克力、倒模、切生巧克力、撒可可粉、裝金色禮盒、冷藏櫃，收容人戴白帽口罩，管理員站在門口。
// - 大門外：自營商品展售中心（櫥窗裡的巧克力禮盒）、露天試吃座（遮陽傘）、湯圓攤、警衛亭、接見等候亭、避雨亭、東光路、公車站、街屋。
// - 基隆常下雨：照真實時間不定時飄雨（雨絲、地上的水花）。最後組成 CityScene 用的 KEELUNGPRISON。
import type { CityDef, CityProp, DrawCtx, Facing, Rect } from './city';
import { CART_NAME, HUT_SEAT_Y, KEELUNGPRISON_SEATS, KEELUNGPRISON_SHOPS, PAVILION_SEAT, PR, STORE_DOOR_X, rainAmount } from './keelungprison';
import { px, seeded } from './pixelUtil';
import { getAvatarFrame, type AvatarColors } from './pixelArt';
import { T, FONT_TC, SERIF_TC, text, cached, blit, road, tiles, zebra, drawFoodCart, drawLamp, drawStreetTree, townhouseSprite } from './cityArt';

const W = PR.W * T;
const H = PR.H * T;
const WL = PR.wall;
const CONCRETE = '#b9b6ad';
const WALL_FACE = '#a9a69c';
const WALL_DARK = '#8f8c83';
const WALL_LIGHT = '#c4c1b8';
const STEEL = '#c9ced6';
const STEEL_DARK = '#9aa1ab';
const CHOCO = '#4a2a1a';
const CHOCO_LIGHT = '#6a3e26';
const COCOA = '#7a4a30';

// ── 人：收容人（灰藍工作服；工場裡加白帽、口罩、白圍裙）、管理員（深藍制服、帽子） ──
const INMATE: AvatarColors = { hair: '#2b2b2b', hairLight: '#444444', shirt: '#9fb4c8', shirtShade: '#7f94a8' };
const OFFICER: AvatarColors = { hair: '#2b2135', hairLight: '#3d3347', shirt: '#2c3e66', shirtShade: '#1f2d4d' };
type Kind = 'cook' | 'inmate' | 'officer';
function drawFigure(c: CanvasRenderingContext2D, x: number, y: number, kind: Kind, facing: Facing, frame: 'idle' | 'walkA' | 'walkB' = 'idle'): void {
  const img = getAvatarFrame(kind === 'officer' ? OFFICER : INMATE, facing, frame);
  const sx = Math.round(x * T - img.width / 2);
  const sy = Math.round(y * T - img.height);
  px(c, 'rgba(0,0,0,0.2)', sx + 3, sy + img.height - 1, 10, 2);
  c.drawImage(img, sx, sy);
  if (kind === 'cook') {
    px(c, '#f8f8f6', sx + 4, sy + 1, 8, 4);
    px(c, '#e2e2de', sx + 3, sy + 4, 10, 1);
    if (facing === 'down') px(c, '#e4f0f4', sx + 4, sy + 10, 8, 2);
    if (facing !== 'up') px(c, '#f8f8f6', sx + 5, sy + 13, 6, 5);
  } else if (kind === 'officer') {
    px(c, '#1f2d4d', sx + 4, sy + 1, 8, 4);
    px(c, '#15171f', sx + (facing === 'right' ? 5 : 3), sy + 5, 10, 1);
    px(c, '#e8c33a', sx + 7, sy + 2, 2, 2);
  }
}

// ── 地面（畫一次）──
function hillTop(x: number): number {
  return 2.4 + Math.sin(x * 0.18) * 0.5 + Math.sin(x * 0.47 + 1) * 0.3 + Math.sin(x * 1.3) * 0.1;
}
function paintFar(c: CanvasRenderingContext2D, rand: () => number): void {
  const sky = c.createLinearGradient(0, 0, 0, PR.hillY1 * T);
  sky.addColorStop(0, '#9bb0c2');
  sky.addColorStop(1, '#cdd6de');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, PR.hillY1 * T);
  // 遠的山（淡）、近的山（綠，樹叢）
  c.fillStyle = '#8ea6a0';
  c.beginPath();
  c.moveTo(0, PR.hillY1 * T);
  for (let x = 0; x <= W; x += 4) c.lineTo(x, (1.4 + Math.sin(x / T * 0.25 + 2) * 0.5 + Math.sin(x / T * 0.7) * 0.2) * T);
  c.lineTo(W, PR.hillY1 * T);
  c.closePath();
  c.fill();
  c.fillStyle = '#4f7f52';
  c.beginPath();
  c.moveTo(0, PR.hillY1 * T);
  for (let x = 0; x <= W; x += 2) c.lineTo(x, hillTop(x / T) * T);
  c.lineTo(W, PR.hillY1 * T);
  c.closePath();
  c.fill();
  for (let i = 0; i < 900; i += 1) {
    const x = rand() * PR.W;
    const y = hillTop(x) + 0.15 + rand() * (PR.hillY1 - hillTop(x));
    const r = rand();
    c.fillStyle = r < 0.4 ? '#3f6e44' : r < 0.75 ? '#5a8c58' : '#6a9c62';
    c.beginPath();
    c.arc(x * T, y * T, 1.2 + rand() * 1.8, 0, Math.PI * 2);
    c.fill();
  }
  // 山坡上的房子（屋頂水塔）
  const walls = ['#e8dcc4', '#d6dde6', '#f0d2c0', '#e3e0d4', '#cfd8c8'];
  for (let x = 1; x < PR.W - 2; x += 2.2 + rand() * 2.5) {
    const by = (hillTop(x) + 0.9 + rand() * 0.8) * T;
    const bw = 8 + Math.floor(rand() * 7);
    const bh = 6 + Math.floor(rand() * 5);
    px(c, walls[Math.floor(rand() * walls.length)] ?? '#e8dcc4', Math.round(x * T), Math.round(by - bh), bw, bh);
    px(c, 'rgba(0,0,0,0.15)', Math.round(x * T) + bw - 2, Math.round(by - bh), 2, bh);
    for (let wx = 2; wx < bw - 2; wx += 4) px(c, '#5a6a7a', Math.round(x * T) + wx, Math.round(by - bh) + 2, 2, 2);
    if (rand() < 0.5) px(c, '#9aa3b2', Math.round(x * T) + 1, Math.round(by - bh) - 3, 3, 3);
  }
  // 霧
  for (const [y, a] of [[2.2, 0.35], [3.4, 0.25]] as const) {
    const g = c.createLinearGradient(0, (y - 0.5) * T, 0, (y + 0.5) * T);
    g.addColorStop(0, 'rgba(230,236,240,0)');
    g.addColorStop(0.5, `rgba(230,236,240,${a})`);
    g.addColorStop(1, 'rgba(230,236,240,0)');
    c.fillStyle = g;
    c.fillRect(0, (y - 0.5) * T, W, T);
  }
}

function paintInside(c: CanvasRenderingContext2D, rand: () => number): void {
  // 牆裡的水泥地、靠牆的一圈草
  px(c, CONCRETE, WL.x0 * T, WL.north * T, (WL.x1 - WL.x0) * T, (WL.south - WL.north) * T);
  for (let i = 0; i < 900; i += 1) px(c, rand() < 0.5 ? '#b2afa6' : '#c2bfb6', Math.floor((WL.x0 + rand() * (WL.x1 - WL.x0)) * T), Math.floor((WL.north + rand() * (WL.south - WL.north)) * T), 2, 1);
  px(c, '#6a9a5e', (WL.x0 + WL.thick) * T, (WL.north + 0.6) * T, (WL.x1 - WL.x0 - WL.thick * 2) * T, 10);
  // 運動場：紅色跑道、綠色球場、白線
  const y = PR.yard;
  px(c, '#b5604e', y.x0 * T, y.y0 * T, (y.x1 - y.x0) * T, (y.y1 - y.y0) * T);
  for (let k = 1; k < 4; k += 1) {
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 1;
    c.strokeRect(y.x0 * T + k * 4 + 0.5, y.y0 * T + k * 4 + 0.5, (y.x1 - y.x0) * T - k * 8 - 1, (y.y1 - y.y0) * T - k * 8 - 1);
  }
  const ix0 = (y.x0 + 1.3) * T;
  const iy0 = (y.y0 + 1.3) * T;
  const iw = (y.x1 - y.x0 - 2.6) * T;
  const ih = (y.y1 - y.y0 - 2.6) * T;
  px(c, '#4f8a5e', ix0, iy0, iw, ih);
  c.strokeStyle = '#f4f4f0';
  c.lineWidth = 1;
  c.strokeRect(ix0 + 3.5, iy0 + 3.5, iw - 7, ih - 7);
  c.beginPath();
  c.moveTo(ix0 + iw / 2, iy0 + 3.5);
  c.lineTo(ix0 + iw / 2, iy0 + ih - 3.5);
  c.stroke();
  c.beginPath();
  c.arc(ix0 + iw / 2, iy0 + ih / 2, 14, 0, Math.PI * 2);
  c.stroke();
  for (const side of [0, 1]) {
    const kx = side === 0 ? ix0 + 3.5 : ix0 + iw - 3.5;
    const dir = side === 0 ? 1 : -1;
    c.strokeRect(Math.min(kx, kx + dir * 30), iy0 + ih / 2 - 14, 30, 28);
    c.beginPath();
    c.arc(kx + dir * 30, iy0 + ih / 2, 14, side === 0 ? -Math.PI / 2 : Math.PI / 2, side === 0 ? Math.PI / 2 : (Math.PI * 3) / 2);
    c.stroke();
  }
  // 從大門往北的走道
  px(c, '#cfccc4', PR.gate.x0 * T + 8, 18.6 * T, (PR.gate.x1 - PR.gate.x0) * T - 16, (WL.south - 18.6) * T);
  // 巧克力工場的地板：白色磁磚、黃色的走道線
  const ch = PR.choco;
  tiles(c, { x0: ch.x0, y0: ch.y0, x1: ch.x1, y1: ch.y1 }, '#e8ecee', '#d4dade', 8);
  for (const yy of [16.3, 20.1]) {
    for (let x = (ch.x0 + 0.6) * T; x < (ch.x1 - 0.6) * T; x += 10) px(c, '#e8c33a', Math.round(x), Math.round(yy * T), 6, 2);
  }
  // 工場的牆（俯視：西牆有門、東牆、南牆）
  const wallTop = (x: number, yy: number, w: number, h: number) => {
    px(c, '#8a8f96', x, yy, w, h);
    px(c, '#a8aeb6', x, yy, w, 1);
  };
  wallTop(ch.x0 * T - 3, ch.y0 * T, 5, (19.2 - ch.y0) * T);
  wallTop(ch.x0 * T - 3, 21.8 * T, 5, (ch.y1 - 21.8) * T);
  wallTop(ch.x1 * T - 2, ch.y0 * T, 5, (ch.y1 - ch.y0) * T);
  wallTop(ch.x0 * T - 3, ch.y1 * T - 2, (ch.x1 - ch.x0) * T + 5, 5);
  // 門口的地墊、往門口的走道
  px(c, '#5a6a5a', ch.x0 * T - 3, 19.3 * T, 5, 2.4 * T);
  px(c, '#cfccc4', 24 * T, 20 * T, (ch.x0 - 24) * T - 3, 1.2 * T);
}

function paintOutside(c: CanvasRenderingContext2D, rand: () => number): void {
  const s = WL.south;
  // 大門外的廣場
  tiles(c, { x0: 0, y0: s, x1: PR.W, y1: PR.walkN }, '#d2cdc2', '#c4bfb4', 16);
  // 大門前：深一點的水泥、黃線（車輛停等線）
  px(c, '#bdb9ae', PR.gate.x0 * T, s * T, (PR.gate.x1 - PR.gate.x0) * T, (PR.walkN - s) * T);
  px(c, '#e8c33a', PR.gate.x0 * T, (s + 1.6) * T, (PR.gate.x1 - PR.gate.x0) * T, 2);
  // 展售中心前的木平台（露天試吃座）
  const st = PR.store;
  px(c, '#a87a52', st.x0 * T, st.line * T, (st.x1 - st.x0) * T, (PR.walkN - 0.2 - st.line) * T);
  for (let y = st.line * T; y < (PR.walkN - 0.2) * T; y += 4) px(c, '#8f6440', st.x0 * T, y, (st.x1 - st.x0) * T, 1);
  // 接見等候亭、避雨亭的地坪
  const pv = PR.pavilion;
  px(c, '#b8b2a4', pv.x0 * T, (pv.line - 1.9) * T, (pv.x1 - pv.x0) * T, 2.1 * T);
  px(c, '#b8b2a4', (PR.rainHut.x - 1.7) * T, (PR.rainHut.line - 1.6) * T, 3.4 * T, 1.8 * T);
  // 人行道、東光路
  tiles(c, { x0: 0, y0: PR.walkN, x1: PR.W, y1: PR.road.y0 }, '#cfc8ba', '#bdb6a8', 8);
  road(c, { x0: 0, y0: PR.road.y0, x1: PR.W, y1: PR.road.y1 }, rand);
  px(c, '#e8e8e0', 0, PR.road.y0 * T + 1, W, 1);
  px(c, '#e8e8e0', 0, PR.road.y1 * T - 2, W, 1);
  const mid = ((PR.road.y0 + PR.road.y1) / 2) * T;
  for (let x = 0; x < W; x += 24) px(c, '#f4f4ec', x, Math.round(mid), 12, 1);
  zebra(c, 26.6, PR.road.y0 + 0.15, 29.4, PR.road.y1 - 0.15, true);
  tiles(c, { x0: 0, y0: PR.road.y1, x1: PR.W, y1: PR.walkS }, '#cfc8ba', '#bdb6a8', 8);
  tiles(c, { x0: 0, y0: PR.walkS, x1: PR.W, y1: PR.H }, '#d6d0c4', '#c8c2b5', 16);
}

export function paintKeelungPrisonGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(693);
  paintFar(c, rand);
  paintInside(c, rand);
  paintOutside(c, rand);
}

// ── 圍牆、崗哨 ──
// 蛇腹鐵絲網（一圈圈）：從 x0 到 x1，y 是牆頂
function razorWire(c: CanvasRenderingContext2D, x0: number, x1: number, y: number): void {
  c.strokeStyle = '#6a6e74';
  c.lineWidth = 1;
  for (let x = x0; x < x1; x += 6) {
    c.beginPath();
    c.ellipse(x + 3, y - 3, 3.5, 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  for (let x = x0; x < x1; x += 24) px(c, '#5a5e64', x, y - 8, 1, 8);
}
function drawNorthWall(c: CanvasRenderingContext2D): void {
  const y = Math.round(WL.north * T);
  px(c, WALL_DARK, WL.x0 * T, y - 14, (WL.x1 - WL.x0) * T, 14);
  for (let x = WL.x0 * T; x < WL.x1 * T; x += 32) px(c, '#827f77', Math.round(x), y - 14, 1, 14);
  px(c, WALL_LIGHT, WL.x0 * T, y - 14, (WL.x1 - WL.x0) * T, 2);
  px(c, WALL_FACE, WL.x0 * T, y, (WL.x1 - WL.x0) * T, Math.round(WL.thick * T));
  razorWire(c, WL.x0 * T, WL.x1 * T, y - 13);
}
function drawSideWalls(c: CanvasRenderingContext2D): void {
  for (const x of [WL.x0, WL.x1 - WL.thick]) {
    px(c, WALL_FACE, x * T, WL.north * T, WL.thick * T, (WL.south - WL.north) * T);
    px(c, WALL_LIGHT, x * T, WL.north * T, 2, (WL.south - WL.north) * T);
    for (let y = WL.north * T + 8; y < WL.south * T; y += 7) {
      c.strokeStyle = '#6a6e74';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(x * T + (WL.thick * T) / 2, y, 3, 3, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
}
// 南牆上的探照燈（牆左邊算起的 px）：避開大門的牌子
const FLOOD_XS = Array.from({ length: 7 }, (_, k) => 40 + k * 128).filter((x) => {
  const gx0 = (PR.gate.x0 - WL.x0) * T - 16;
  const gx1 = (PR.gate.x1 - WL.x0) * T + 16;
  return x < gx0 || x > gx1;
});
// 南牆（整面）＋大門
function southWallSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((WL.x1 - WL.x0) * T);
  const h = WL.h + 10;
  return cached(night ? 'kpr-wall-n' : 'kpr-wall-d', w, h, (c) => {
    const top = 10;
    const g0 = Math.round((PR.gate.x0 - WL.x0) * T);
    const g1 = Math.round((PR.gate.x1 - WL.x0) * T);
    px(c, WALL_FACE, 0, top, w, WL.h);
    for (let x = 0; x < w; x += 32) px(c, '#97948b', x, top, 1, WL.h);
    px(c, WALL_LIGHT, 0, top, w, 3);
    px(c, '#97948b', 0, top + WL.h - 6, w, 6);
    // 雨水的污痕
    for (let x = 6; x < w; x += 23) px(c, 'rgba(70,70,60,0.12)', x, top + 3, 3, 14 + ((x * 7) % 11));
    // 牆頂的鐵絲網
    c.save();
    razorWire(c, 0, w, top);
    c.restore();
    // 大門：兩根門柱、門楣上的牌子、鐵柵門（看得到裡面的走道）
    px(c, '#2a2e34', g0, top + 10, g1 - g0, WL.h - 10);
    px(c, '#cfccc4', g0 + 8, top + 10, g1 - g0 - 16, WL.h - 10);
    for (let x = g0 + 2; x < g1 - 2; x += 5) px(c, '#4a5058', x, top + 10, 2, WL.h - 10);
    px(c, '#4a5058', g0, top + 22, g1 - g0, 2);
    px(c, '#4a5058', g0, top + WL.h - 4, g1 - g0, 2);
    for (const x of [g0 - 8, g1]) {
      px(c, '#d8d4ca', x, top - 6, 8, WL.h + 6);
      px(c, '#b8b4aa', x + 6, top - 6, 2, WL.h + 6);
    }
    px(c, '#f2f0ea', g0 - 10, top - 8, g1 - g0 + 20, 16);
    px(c, '#1e3a64', g0 - 6, top - 5, g1 - g0 + 12, 11);
    text(c, '法務部矯正署基隆監獄', (g0 + g1) / 2, top + 0.5, '#ffffff', `800 6px ${SERIF_TC}`, 'center', g1 - g0 + 8);
    // 大門左邊的接見入口
    const dx = g0 - 46;
    px(c, '#5a5e64', dx, top + 18, 22, WL.h - 18);
    px(c, night ? '#ffe9a8' : '#7a8a9a', dx + 2, top + 20, 18, 12);
    px(c, '#f2f0ea', dx - 4, top + 10, 30, 7);
    text(c, '接見入口', dx + 11, top + 13.5, '#1e3a64', `800 4px ${FONT_TC}`);
    // 牆上的探照燈座
    for (const x of FLOOD_XS) {
      px(c, '#5a5e64', x, top + 2, 2, 6);
      px(c, night ? '#fffbe6' : '#d8d4ca', x - 3, top, 8, 4);
    }
  });
}
// 崗哨：水泥塔身、上面玻璃小屋、屋頂；小屋裡有管理員
const TOWERS: [number, number][] = [[WL.x0 + 0.3, WL.north + 0.6], [WL.x1 - 0.3, WL.north + 0.6], [WL.x0 + 0.3, WL.south + 0.05], [WL.x1 - 0.3, WL.south + 0.05]];
const TOWER_H = 62;
function drawTower(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 8, by - 1, 16, 3);
  px(c, '#b5b2a9', cx - 5, by - TOWER_H + 18, 10, TOWER_H - 18);
  px(c, '#c9c6bd', cx - 5, by - TOWER_H + 18, 2, TOWER_H - 18);
  px(c, '#8f8c83', cx - 9, by - TOWER_H + 16, 18, 3);
  px(c, '#3a4048', cx - 8, by - TOWER_H + 5, 16, 11);
  px(c, d.night ? '#ffe9a8' : '#8fb4c8', cx - 7, by - TOWER_H + 6, 14, 6);
  px(c, OFFICER.shirt, cx - 1, by - TOWER_H + 9, 3, 3);
  px(c, '#2b2135', cx - 1, by - TOWER_H + 7, 3, 2);
  px(c, '#5a5e64', cx - 10, by - TOWER_H + 2, 20, 3);
  px(c, '#6a6e74', cx - 8, by - TOWER_H, 16, 2);
  if (d.night) px(c, '#fffbe6', cx - 1, by - TOWER_H - 2, 3, 2);
}

// ── 牆裡的建築 ──
function cellSprite(key: string, x0: number, x1: number, name: string, night: boolean): HTMLCanvasElement {
  const w = Math.round((x1 - x0) * T);
  const h = 62;
  return cached(`kpr-${key}-${night ? 'n' : 'd'}`, w, h, (c) => {
    const rand = seeded(key.length * 31 + 7);
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    px(c, '#d8d2c2', 0, 8, w, h - 8);
    px(c, '#c4bead', w - 4, 8, 4, h - 8);
    // 屋頂女兒牆、水塔
    px(c, '#b8b2a2', 0, 6, w, 3);
    for (const tx of [10, w - 24]) {
      px(c, '#9aa3b2', tx, 0, 12, 7);
      px(c, '#c9ced6', tx, 0, 12, 1);
    }
    // 三層鐵窗
    for (let f = 0; f < 3; f += 1) {
      const fy = 12 + f * 15;
      px(c, '#c4bead', 0, fy + 11, w, 1);
      for (let x = 5; x < w - 8; x += 9) {
        const lit = night && rand() < 0.35;
        px(c, lit ? '#ffe2a0' : '#3a4048', x, fy, 6, 8);
        for (let b = 1; b < 6; b += 2) px(c, '#8a8f96', x + b, fy, 1, 8);
      }
    }
    // 名牌
    px(c, '#15171f', w / 2 - 12, h - 13, 24, 9);
    text(c, name, w / 2, h - 8.5, '#f4f1e8', `900 6px ${SERIF_TC}`);
  });
}
function librarySprite(night: boolean): HTMLCanvasElement {
  const l = PR.library;
  const w = Math.round((l.x1 - l.x0) * T);
  const h = 46;
  return cached(night ? 'kpr-lib-n' : 'kpr-lib-d', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    px(c, '#ece4cc', 0, 8, w, h - 8);
    px(c, '#7a5a3a', -1, 4, w + 2, 5);
    px(c, '#8a6a4a', -1, 4, w + 2, 1);
    // 大窗：看得到書架
    for (const wx of [6, w - 32]) {
      px(c, '#5a4636', wx, 14, 26, 18);
      px(c, night ? '#fff0c8' : '#dfe8ec', wx + 1, 15, 24, 16);
      for (let row = 0; row < 3; row += 1) {
        for (let k = 0; k < 10; k += 1) px(c, ['#c0392b', '#1f5fa8', '#2a7a46', '#e8c33a', '#8a3aa8'][(k + row) % 5] ?? '#c0392b', wx + 2 + k * 2, 16 + row * 5, 1, 4);
        px(c, '#8a6a4a', wx + 1, 20 + row * 5, 24, 1);
      }
    }
    px(c, '#3a3d45', w / 2 - 5, h - 14, 10, 12);
    px(c, '#15171f', w / 2 - 14, 9, 28, 5);
    text(c, '圖書室', w / 2, 11.5, '#f4f1e8', `800 4px ${FONT_TC}`);
  });
}
function shop2Sprite(): HTMLCanvasElement {
  const s = PR.shop2;
  const w = Math.round((s.x1 - s.x0) * T);
  const h = 50;
  return cached('kpr-shop2', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    // 浪板屋頂
    px(c, '#6a7a8a', -2, 4, w + 4, 10);
    for (let x = 0; x < w; x += 4) px(c, '#56667a', x, 4, 1, 10);
    px(c, '#8a9aaa', -2, 4, w + 4, 1);
    px(c, '#d0ccc0', 0, 14, w, h - 14);
    // 高窗、鐵捲門、牌子
    for (let x = 6; x < w - 10; x += 14) {
      px(c, '#3a4048', x, 18, 9, 6);
      px(c, '#8a8f96', x + 4, 18, 1, 6);
    }
    px(c, '#8a8f96', w / 2 - 16, h - 22, 32, 20);
    for (let y = h - 22; y < h - 2; y += 3) px(c, '#7a7f86', w / 2 - 16, y, 32, 1);
    px(c, '#1e3a64', 6, 27, w - 12, 8);
    text(c, '第二工場（受託加工）', w / 2, 31.5, '#ffffff', `800 4px ${FONT_TC}`, 'center', w - 14);
  });
}
// 籃球架
function drawHoop(c: CanvasRenderingContext2D, x: number, dir: number): void {
  const cx = Math.round(x * T);
  const cy = Math.round(((PR.yard.y0 + PR.yard.y1) / 2) * T);
  px(c, '#5a5e64', cx - dir * 6, cy - 2, 2, 12);
  px(c, '#f4f4f0', cx - 1, cy - 14, 3, 14);
  px(c, '#d84a2a', cx + dir * 2 - 2, cy - 6, 5, 2);
  px(c, 'rgba(255,255,255,0.6)', cx + dir * 2 - 1, cy - 4, 3, 3);
}
// 運動場上走圈的收容人（白天）
function drawYardWalkers(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (d.night) return;
  const y = PR.yard;
  const x0 = y.x0 + 0.6;
  const x1 = y.x1 - 0.6;
  const y0 = y.y0 + 1;
  const y1 = y.y1 - 0.3;
  const per = 2 * (x1 - x0 + y1 - y0);
  for (let i = 0; i < 6; i += 1) {
    let s = ((d.seconds * 0.55 + (i * per) / 6) % per + per) % per;
    let x: number;
    let yy: number;
    let facing: Facing;
    if (s < x1 - x0) {
      x = x0 + s;
      yy = y0;
      facing = 'right';
    } else if ((s -= x1 - x0) < y1 - y0) {
      x = x1;
      yy = y0 + s;
      facing = 'down';
    } else if ((s -= y1 - y0) < x1 - x0) {
      x = x1 - s;
      yy = y1;
      facing = 'left';
    } else {
      s -= x1 - x0;
      x = x0;
      yy = y1 - s;
      facing = 'up';
    }
    const frame = Math.floor(d.seconds / 0.2 + i) % 2 === 0 ? 'walkA' : 'walkB';
    drawFigure(c, x, yy, 'inmate', facing, frame);
  }
}

// ── 巧克力工場 ──
const CH = PR.choco;
// 北牆的牆面（白磁磚、高窗、牌子）
function drawChocoNorthWall(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = CH.x0 * T - 3;
  const w = (CH.x1 - CH.x0) * T + 5;
  const y = CH.y0 * T;
  px(c, '#8a8f96', x0, y - 6, w, 6);
  px(c, '#a8aeb6', x0, y - 6, w, 1);
  px(c, '#f2f4f4', x0, y, w, 16);
  for (let x = x0; x < x0 + w; x += 6) px(c, '#e2e6e8', x, y, 1, 16);
  px(c, '#e2e6e8', x0, y + 8, w, 1);
  for (let x = x0 + 20; x < x0 + w - 30; x += 56) {
    px(c, '#c9d8e0', x, y + 1, 20, 5);
    px(c, d.night ? '#2a3a4a' : '#e8f2f8', x + 1, y + 2, 18, 3);
  }
  const mx = ((CH.x0 + CH.x1) / 2) * T;
  px(c, '#6a2a2a', mx - 34, y + 3, 68, 10);
  text(c, '自營作業 巧克力工場', mx, y + 8, '#f6d9a0', `800 5px ${FONT_TC}`);
  px(c, '#2a7a46', x0 + w - 44, y + 4, 30, 8);
  text(c, '衛生第一', x0 + w - 29, y + 8, '#ffffff', `800 4px ${FONT_TC}`);
}
// 調溫機：不鏽鋼機身、上面轉的巧克力槽、出口流下來的巧克力
const TEMPER = { x: 30.2, y: 14.2 };
function drawTemper(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(TEMPER.x * T);
  const by = Math.round(TEMPER.y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 14, by, 28, 2);
  px(c, STEEL, cx - 14, by - 18, 28, 18);
  px(c, STEEL_DARK, cx - 14, by - 4, 28, 4);
  px(c, '#e2e6ea', cx - 14, by - 18, 28, 1);
  px(c, '#1a2a3a', cx - 11, by - 14, 10, 5);
  text(c, '31°C', cx - 6, by - 11.5, '#5aee8a', `700 3px ${FONT_TC}`);
  // 轉動的巧克力槽
  px(c, '#8a929c', cx - 12, by - 24, 24, 6);
  px(c, CHOCO, cx - 10, by - 23, 20, 3);
  const off = Math.floor(d.seconds * 6) % 6;
  for (let x = cx - 10 + off; x < cx + 10; x += 6) px(c, CHOCO_LIGHT, x, by - 23, 2, 1);
  // 出口流下來的巧克力（一條會晃的細流）＋接的盆
  for (let y = by - 19; y < by - 4; y += 1) px(c, CHOCO_LIGHT, cx + 9 + Math.round(Math.sin(d.seconds * 4 + y * 0.6) * 0.6), y, 2, 1);
  px(c, '#e8ecee', cx + 4, by - 5, 12, 3);
  px(c, CHOCO, cx + 5, by - 5, 10, 1);
}
// 倒模的桌子：兩盤模具，模孔一格格填滿
const MOLD = { x0: 32.6, x1: 38.6, line: 14.9 };
function steelTable(c: CanvasRenderingContext2D, x0: number, x1: number, line: number): { top: number; l: number; r: number } {
  const l = Math.round(x0 * T);
  const r = Math.round(x1 * T);
  const by = Math.round(line * T);
  px(c, 'rgba(0,0,0,0.18)', l + 2, by, r - l, 2);
  px(c, STEEL_DARK, l + 2, by - 7, 2, 7);
  px(c, STEEL_DARK, r - 4, by - 7, 2, 7);
  px(c, STEEL, l, by - 11, r - l, 4);
  px(c, '#e8ecf0', l, by - 11, r - l, 1);
  px(c, STEEL_DARK, l, by - 7, r - l, 1);
  return { top: by - 11, l, r };
}
function drawMoldTable(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const t = steelTable(c, MOLD.x0, MOLD.x1, MOLD.line);
  const filled = Math.floor((d.seconds * 0.8) % 25);
  for (let tray = 0; tray < 2; tray += 1) {
    const tx = t.l + 6 + tray * 46;
    px(c, '#d8dde2', tx, t.top - 4, 38, 5);
    for (let k = 0; k < 12; k += 1) {
      const n = tray * 12 + k;
      px(c, n < filled ? CHOCO : '#b8bec6', tx + 2 + (k % 6) * 6, t.top - 3 + Math.floor(k / 6) * 2, 4, 1);
    }
  }
  // 擠花袋
  const bx = t.l + 8 + (filled % 12) * 6 + (filled >= 12 ? 46 : 0);
  px(c, '#f4f1e8', bx, t.top - 10, 4, 6);
  px(c, CHOCO, bx + 1, t.top - 5, 2, 1);
}
// 冷藏櫃、晾巧克力的架子
function drawFridge(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(48.8 * T);
  const by = Math.round(13.7 * T);
  const w = 44;
  px(c, 'rgba(0,0,0,0.2)', x0 + 2, by, w, 2);
  px(c, STEEL, x0, by - 30, w, 30);
  px(c, '#e2e6ea', x0, by - 30, w, 1);
  px(c, STEEL_DARK, x0 + w / 2, by - 28, 1, 26);
  px(c, '#8a929c', x0 + w / 2 - 4, by - 20, 2, 8);
  px(c, '#8a929c', x0 + w / 2 + 3, by - 20, 2, 8);
  px(c, '#1a2a3a', x0 + 4, by - 27, 12, 5);
  text(c, '4°C', x0 + 10, by - 24.5, d.night ? '#7aeeff' : '#5aee8a', `700 3px ${FONT_TC}`);
}
function drawRack(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(44.4 * T);
  const by = Math.round(13.7 * T);
  const w = 34;
  px(c, '#8a8f96', x0, by - 30, 1, 30);
  px(c, '#8a8f96', x0 + w - 1, by - 30, 1, 30);
  for (let k = 0; k < 4; k += 1) {
    const y = by - 28 + k * 7;
    px(c, '#a8aeb6', x0, y + 3, w, 1);
    px(c, '#f4f1e8', x0 + 2, y, w - 4, 3);
    for (let x = x0 + 3; x < x0 + w - 4; x += 4) px(c, k % 2 === 0 ? CHOCO : COCOA, x, y, 3, 2);
  }
}
// 切生巧克力：一大片甘納許，刀子一刀刀切下去
const CUT = { x0: 31.2, x1: 37.6, line: 18.7 };
function drawCutTable(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const t = steelTable(c, CUT.x0, CUT.x1, CUT.line);
  const sx = t.l + 8;
  const sw = t.r - t.l - 16;
  px(c, '#f4f1e8', sx - 2, t.top - 5, sw + 4, 6);
  px(c, CHOCO, sx, t.top - 4, sw, 4);
  px(c, CHOCO_LIGHT, sx, t.top - 4, sw, 1);
  const k = (d.seconds % 20) / 20;
  const cuts = Math.floor(k * 12);
  for (let i = 1; i <= cuts; i += 1) px(c, '#2a160c', sx + Math.round((sw / 13) * i), t.top - 4, 1, 4);
  px(c, '#2a160c', sx, t.top - 2, sw, 1);
  // 刀：在現在切到的位置上下
  const kx = sx + Math.round((sw / 13) * (cuts + 1));
  const ky = t.top - 12 + Math.round(Math.abs(Math.sin(d.seconds * 4)) * 5);
  px(c, '#dfe4ea', kx, ky, 1, 8);
  px(c, '#3a3d45', kx - 1, ky - 3, 3, 3);
}
// 撒可可粉：一盤盤小方塊，篩子在上面抖，粉落下來
const DUST = { x0: 39, x1: 44.6, line: 18.7 };
function drawDustTable(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const t = steelTable(c, DUST.x0, DUST.x1, DUST.line);
  for (let row = 0; row < 2; row += 1) {
    for (let x = t.l + 6; x < t.r - 8; x += 5) {
      px(c, CHOCO, x, t.top - 4 + row * 2, 4, 2);
      px(c, COCOA, x, t.top - 4 + row * 2, 4, 1);
    }
  }
  const span = t.r - t.l - 20;
  const sxp = t.l + 10 + Math.round(((Math.sin(d.seconds * 0.6) + 1) / 2) * span);
  const shake = Math.round(Math.sin(d.seconds * 18));
  c.strokeStyle = '#8a8f96';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(sxp + shake, t.top - 12, 5, 2, 0, 0, Math.PI * 2);
  c.stroke();
  px(c, '#a8aeb6', sxp + shake + 5, t.top - 13, 4, 1);
  for (let i = 0; i < 6; i += 1) {
    const f = (d.seconds * 1.5 + i / 6) % 1;
    px(c, `rgba(122,74,48,${0.8 - f * 0.6})`, sxp + shake - 3 + ((i * 5) % 7), Math.round(t.top - 10 + f * 6), 1, 1);
  }
}
// 裝盒：金色禮盒，一格格放進去，旁邊疊起來
const PACK = { x0: 46, x1: 51.6, line: 18.7 };
function drawPackTable(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const t = steelTable(c, PACK.x0, PACK.x1, PACK.line);
  const n = Math.floor((d.seconds * 0.7) % 10);
  // 打開的盒子
  const bx = t.l + 6;
  px(c, '#c9a040', bx, t.top - 6, 22, 7);
  px(c, '#f4f1e8', bx + 1, t.top - 5, 20, 5);
  for (let k = 0; k < Math.min(9, n); k += 1) px(c, COCOA, bx + 2 + (k % 3) * 6, t.top - 5 + Math.floor(k / 3) * 2, 5, 2);
  px(c, '#e8c060', bx + 24, t.top - 9, 22, 3);
  // 疊好的禮盒（金色＋咖啡色緞帶）
  const stack = 1 + (Math.floor(d.seconds / 14) % 4);
  for (let k = 0; k < stack; k += 1) {
    const yy = t.top - 4 - k * 5;
    px(c, '#c9a040', t.r - 24, yy, 18, 5);
    px(c, '#e8c060', t.r - 24, yy, 18, 1);
    px(c, '#6a2a2a', t.r - 16, yy, 2, 5);
  }
}
// 門口的洗手台（進工場先洗手）
const SINK = { x0: 28.1, x1: 29.9, line: 17.4 };
function drawSink(c: CanvasRenderingContext2D): void {
  const l = Math.round(SINK.x0 * T);
  const w = Math.round((SINK.x1 - SINK.x0) * T);
  const by = Math.round(SINK.line * T);
  px(c, 'rgba(0,0,0,0.18)', l + 1, by, w, 2);
  px(c, STEEL, l, by - 12, w, 12);
  px(c, '#e8ecf0', l, by - 12, w, 1);
  px(c, '#8a929c', l + 3, by - 11, w - 6, 3);
  px(c, '#a8aeb6', l + w / 2 - 1, by - 18, 2, 6);
  px(c, '#a8aeb6', l + w / 2 - 1, by - 18, 5, 2);
  px(c, '#f4f4f0', l + w - 6, by - 20, 4, 6);
  px(c, '#5ab0e0', l + w - 5, by - 19, 2, 2);
}
// 推車：一層層的托盤（巧克力、模具）
function drawTrolley(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.18)', cx - 10, by, 20, 2);
  px(c, '#8a8f96', cx - 10, by - 26, 1, 26);
  px(c, '#8a8f96', cx + 9, by - 26, 1, 26);
  for (let k = 0; k < 4; k += 1) {
    const yy = by - 24 + k * 6;
    px(c, '#c9ced6', cx - 10, yy + 3, 20, 1);
    px(c, '#f4f1e8', cx - 9, yy, 18, 3);
    for (let xx = cx - 8; xx < cx + 8; xx += 3) px(c, k % 2 === 0 ? CHOCO : COCOA, xx, yy + 1, 2, 2);
  }
  px(c, '#3a3d45', cx - 9, by - 1, 2, 2);
  px(c, '#3a3d45', cx + 7, by - 1, 2, 2);
}
// 出貨：棧板上疊好的紙箱
function drawPallet(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(47.2 * T);
  const by = Math.round(22 * T);
  px(c, 'rgba(0,0,0,0.2)', x0, by, 56, 2);
  px(c, '#a8784a', x0, by - 3, 56, 3);
  for (let row = 0; row < 3; row += 1) {
    for (let k = 0; k < 4 - (row === 2 ? 1 : 0); k += 1) {
      const bx = x0 + 2 + k * 13 + (row === 2 ? 6 : 0);
      const yy = by - 3 - (row + 1) * 9;
      px(c, '#c8a070', bx, yy, 12, 9);
      px(c, '#b08a5a', bx, yy, 12, 1);
      px(c, '#e8d8b8', bx + 3, yy + 3, 6, 3);
    }
  }
  text(c, '出貨', x0 + 28, by + 7, '#5a5e64', `700 4px ${FONT_TC}`);
}
// 推推車走來走去的收容人（在工場南邊的走道）
function drawTrolleyWalker(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const span = 12;
  const t = ((d.seconds * 0.6) % (span * 2) + span * 2) % (span * 2);
  const k = t < span ? t : span * 2 - t;
  const dir = t < span ? 1 : -1;
  const x = 32.6 + k;
  const y = 21.2;
  const frame = Math.floor(d.seconds / 0.22) % 2 === 0 ? 'walkA' : 'walkB';
  drawTrolley(c, x + dir * 1.1, y + 0.1);
  drawFigure(c, x, y, 'cook', dir > 0 ? 'right' : 'left', frame);
}

// 工場裡的人（白天晚上都在，遊戲的裝飾）
const COOKS: { x: number; y: number; facing: Facing }[] = [
  { x: 30.3, y: 15.6, facing: 'up' },
  { x: 35.6, y: 14.05, facing: 'down' },
  { x: 34.4, y: 17.8, facing: 'down' },
  { x: 41.8, y: 17.8, facing: 'down' },
  { x: 47.6, y: 17.8, facing: 'down' },
  { x: 50.2, y: 17.8, facing: 'down' },
  { x: 40.6, y: 19.7, facing: 'up' },
];
const OFFICER_SPOT = { x: 29.2, y: 21 };

// ── 大門外 ──
// 自營商品展售中心：酒紅色招牌、櫥窗裡的巧克力禮盒和蛋黃酥、玻璃門
function storeSprite(night: boolean): HTMLCanvasElement {
  const s = PR.store;
  const w = Math.round((s.x1 - s.x0) * T);
  const h = 56;
  return cached(night ? 'kpr-store-n' : 'kpr-store-d', w, h, (c) => {
    px(c, 'rgba(0,0,0,0.2)', 2, h - 2, w, 2);
    px(c, '#efe8d8', 0, 6, w, h - 6);
    px(c, '#d8d0bc', 0, 4, w, 3);
    // 招牌
    px(c, '#6a2a2a', 4, 6, w - 8, 18);
    px(c, '#c9a040', 4, 6, w - 8, 1);
    px(c, '#c9a040', 4, 23, w - 8, 1);
    text(c, '自營商品展售中心', w / 2, 12, '#f6d9a0', `900 8px ${SERIF_TC}`);
    text(c, '生巧克力・蛋黃酥・醬油・麵條', w / 2, 19.5, '#f4f1e8', `700 4px ${FONT_TC}`);
    // 遮陽棚
    for (let x = 0; x < w; x += 8) px(c, (x / 8) % 2 === 0 ? '#6a2a2a' : '#efe8d8', x, 24, 8, 5);
    px(c, 'rgba(0,0,0,0.15)', 0, 29, w, 1);
    // 櫥窗：架子上的金色禮盒、巧克力、蛋黃酥
    const doorX = Math.round((STORE_DOOR_X - s.x0) * T);
    for (const [wx0, wx1] of [[6, doorX - 16], [doorX + 14, w - 6]] as const) {
      px(c, '#3a3d45', wx0 - 1, 30, wx1 - wx0 + 2, h - 34);
      px(c, night ? '#fff2d0' : '#e8eef0', wx0, 31, wx1 - wx0, h - 36);
      for (let row = 0; row < 3; row += 1) {
        const yy = 34 + row * 6;
        px(c, '#a8aeb6', wx0, yy + 4, wx1 - wx0, 1);
        for (let x = wx0 + 2; x < wx1 - 6; x += 8) {
          const kind = (x / 8 + row) % 3;
          if (kind < 1) {
            px(c, '#c9a040', x, yy, 6, 4);
            px(c, '#6a2a2a', x + 2, yy, 1, 4);
          } else if (kind < 2) {
            px(c, CHOCO, x, yy + 1, 6, 3);
            px(c, COCOA, x, yy + 1, 6, 1);
          } else {
            px(c, '#e8b860', x + 1, yy + 1, 4, 3);
            px(c, '#f8e0a0', x + 2, yy + 1, 2, 1);
          }
        }
      }
    }
    // 玻璃門
    px(c, '#3a3d45', doorX - 12, 30, 24, h - 31);
    px(c, night ? '#fff2d0' : '#9ac0d0', doorX - 11, 31, 10, h - 33);
    px(c, night ? '#fff2d0' : '#9ac0d0', doorX + 1, 31, 10, h - 33);
    px(c, '#c9a040', doorX - 2, 40, 1, 6);
    px(c, '#c9a040', doorX + 1, 40, 1, 6);
  });
}
// 門口的立牌：生巧克力每日限量
function drawSignBoard(c: CanvasRenderingContext2D): void {
  const cx = Math.round(15 * T);
  const by = Math.round(30.6 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 7, by, 14, 2);
  px(c, '#6a4a32', cx - 6, by - 2, 1, 2);
  px(c, '#6a4a32', cx + 5, by - 2, 1, 2);
  px(c, '#2a2d33', cx - 7, by - 18, 14, 16);
  px(c, '#8a6a4a', cx - 7, by - 18, 14, 1);
  text(c, '生巧克力', cx, by - 13, '#f6d9a0', `800 3px ${FONT_TC}`);
  text(c, '每日限量', cx, by - 7, '#ffffff', `700 3px ${FONT_TC}`);
}
// 露天試吃座：小圓桌＋巧克力色遮陽傘
function drawTerraceTable(c: CanvasRenderingContext2D, x: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(PR.tableY * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by + 1, 18, 2);
  px(c, '#5a5d66', cx - 1, by - 6, 2, 6);
  px(c, '#f2f0ea', cx - 9, by - 9, 18, 4);
  px(c, '#d8d4ca', cx - 9, by - 6, 18, 1);
  px(c, '#c9a040', cx - 6, by - 12, 6, 3);
  px(c, COCOA, cx + 2, by - 11, 4, 2);
  px(c, '#5a5d66', cx, by - 38, 1, 30);
  for (let k = 0; k < 8; k += 1) {
    const x0 = cx - 20 + k * 5;
    const drop = Math.round(Math.abs(k - 3.5) * 1.2);
    px(c, k % 2 === 0 ? '#2a6a52' : '#f2ecd8', x0, by - 40 + drop, 5, 7 - Math.round(drop / 2));
  }
  px(c, 'rgba(0,0,0,0.18)', cx - 20, by - 32, 40, 1);
  px(c, '#2a6a52', cx - 1, by - 42, 3, 2);
  if (d.night) px(c, '#ffe9a8', cx - 1, by - 31, 2, 2);
}
function drawCafeChair(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 5, by + 1, 10, 2);
  px(c, '#3a2a20', cx - 5, by - 14, 10, 2);
  px(c, '#3a2a20', cx - 5, by - 14, 1, 10);
  px(c, '#3a2a20', cx + 4, by - 14, 1, 10);
  px(c, '#5a3e2c', cx - 5, by - 5, 10, 2);
  px(c, '#3a2a20', cx - 4, by - 3, 1, 4);
  px(c, '#3a2a20', cx + 3, by - 3, 1, 4);
}
// 沒有椅背的長椅（面向大門坐）
function drawPlainBench(c: CanvasRenderingContext2D, x: number, y: number, w = 2.4): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#5a5d66', cx - half + 3, by - 2, 2, 4);
  px(c, '#5a5d66', cx + half - 5, by - 2, 2, 4);
  px(c, '#a8784a', cx - half, by - 6, half * 2, 5);
  px(c, '#bf8d58', cx - half, by - 6, half * 2, 1);
}
// 有椅背的長椅（面向畫面坐）
function drawBackBench(c: CanvasRenderingContext2D, x: number, y: number, w = 2.4): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 2);
  px(c, '#8a5a32', cx - half, by - 14, half * 2, 3);
  px(c, '#a8703f', cx - half, by - 14, half * 2, 1);
  px(c, '#8a5a32', cx - half, by - 5, half * 2, 4);
  px(c, '#b5804a', cx - half, by - 5, half * 2, 1);
  px(c, '#3a3d45', cx - half + 2, by - 11, 2, 11);
  px(c, '#3a3d45', cx + half - 4, by - 11, 2, 11);
}
// 警衛亭
function drawBooth(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const b = PR.booth;
  const x0 = Math.round(b.x0 * T);
  const w = Math.round((b.x1 - b.x0) * T);
  const by = Math.round(b.line * T);
  px(c, 'rgba(0,0,0,0.2)', x0 + 2, by, w, 2);
  px(c, '#f2f0ea', x0, by - 30, w, 30);
  px(c, '#1e3a64', x0, by - 14, w, 2);
  px(c, '#5a5e64', x0 - 2, by - 34, w + 4, 4);
  px(c, '#3a4048', x0 + 4, by - 26, w - 8, 10);
  px(c, d.night ? '#ffe9a8' : '#8fb4c8', x0 + 5, by - 25, w - 10, 8);
  px(c, OFFICER.shirt, x0 + w / 2 - 2, by - 20, 5, 3);
  px(c, '#1f2d4d', x0 + w / 2 - 2, by - 24, 5, 3);
  text(c, '警衛室', x0 + w / 2, by - 6, '#1e3a64', `800 4px ${FONT_TC}`);
}
// 接見等候亭：四根柱子、綠色瓦頂、掛牌
const PV = PR.pavilion;
function drawPavilionBack(c: CanvasRenderingContext2D): void {
  for (const x of [PV.x0 + 0.4, PV.x1 - 0.4]) px(c, '#6a4a32', Math.round(x * T) - 1, Math.round((PV.line - 1.7) * T) - 30, 3, 30);
}
function drawPavilionFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(PV.x0 * T);
  const x1 = Math.round(PV.x1 * T);
  const by = Math.round(PV.line * T);
  for (const x of [PV.x0 + 0.4, PV.x1 - 0.4]) {
    px(c, 'rgba(0,0,0,0.2)', Math.round(x * T) - 3, by, 7, 2);
    px(c, '#6a4a32', Math.round(x * T) - 1, by - 40, 3, 40);
  }
  // 瓦頂（俯視看到斜面）
  c.fillStyle = '#4a7a5a';
  c.beginPath();
  c.moveTo(x0 - 8, by - 38);
  c.lineTo(x1 + 8, by - 38);
  c.lineTo(x1 - 6, by - 64);
  c.lineTo(x0 + 6, by - 64);
  c.closePath();
  c.fill();
  for (let x = x0; x < x1; x += 4) px(c, '#3e6a4c', x, by - 62, 1, 23);
  px(c, '#2e5a3c', x0 - 8, by - 39, x1 - x0 + 16, 2);
  px(c, '#6a9a7a', x0 + 6, by - 64, x1 - x0 - 12, 2);
  px(c, '#f2f0ea', (x0 + x1) / 2 - 18, by - 37, 36, 8);
  text(c, '接見等候區', (x0 + x1) / 2, by - 33, '#1e3a64', `800 4px ${FONT_TC}`);
  if (d.night) px(c, '#ffe9a8', (x0 + x1) / 2 - 1, by - 28, 2, 2);
}
// 避雨亭：兩根柱子、紅色屋頂
const HUT = PR.rainHut;
function drawHutBack(c: CanvasRenderingContext2D): void {
  const cx = Math.round(HUT.x * T);
  const by = Math.round((HUT.line - 1.3) * T);
  px(c, '#6a4a32', cx - 22, by - 26, 3, 26);
  px(c, '#6a4a32', cx + 19, by - 26, 3, 26);
}
function drawHutFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(HUT.x * T);
  const by = Math.round(HUT.line * T);
  for (const dx of [-22, 19]) {
    px(c, 'rgba(0,0,0,0.2)', cx + dx - 2, by, 7, 2);
    px(c, '#6a4a32', cx + dx, by - 36, 3, 36);
  }
  c.fillStyle = '#b83a2a';
  c.beginPath();
  c.moveTo(cx - 30, by - 34);
  c.lineTo(cx + 30, by - 34);
  c.lineTo(cx + 18, by - 54);
  c.lineTo(cx - 18, by - 54);
  c.closePath();
  c.fill();
  for (let x = cx - 26; x < cx + 26; x += 4) px(c, '#9a2e22', x, by - 52, 1, 18);
  px(c, '#8a2a1e', cx - 30, by - 35, 60, 2);
  px(c, '#e8c060', cx - 2, by - 57, 4, 3);
  px(c, '#f2f0ea', cx - 10, by - 33, 20, 6);
  text(c, '避雨亭', cx, by - 30, '#8a2a1e', `800 4px ${FONT_TC}`);
  if (d.night) px(c, '#ffe9a8', cx - 1, by - 27, 2, 2);
}
// 公車站：後面的玻璃板、前面的柱子和屋頂、站牌
const BS = PR.busStop;
function drawBusBack(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(BS.x0 * T);
  const w = Math.round((BS.x1 - BS.x0) * T);
  const by = Math.round((BS.line - 0.9) * T);
  px(c, '#8a929c', x0, by - 24, w, 24);
  px(c, 'rgba(200,225,240,0.75)', x0 + 2, by - 22, w - 4, 20);
  px(c, '#1e3a64', x0 + 8, by - 20, 40, 10);
  text(c, '基隆監獄', x0 + 28, by - 15, '#ffffff', `800 5px ${FONT_TC}`);
}
function drawBusFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const x0 = Math.round(BS.x0 * T);
  const w = Math.round((BS.x1 - BS.x0) * T);
  const by = Math.round(BS.line * T);
  px(c, '#5a5e64', x0, by - 36, 2, 36);
  px(c, '#5a5e64', x0 + w - 2, by - 36, 2, 36);
  px(c, '#2a7a46', x0 - 4, by - 40, w + 8, 5);
  px(c, '#3a9a5a', x0 - 4, by - 40, w + 8, 1);
  if (d.night) px(c, '#fffbe6', x0 + 6, by - 35, w - 12, 1);
  // 站牌
  const sx = Math.round(12.2 * T);
  px(c, '#5a5e64', sx, by - 34, 2, 34);
  px(c, '#2a7a46', sx - 6, by - 42, 14, 10);
  text(c, '公車', sx + 1, by - 37, '#ffffff', `800 4px ${FONT_TC}`);
}

// ── 雨（照真實時間）──
function drawRain(c: CanvasRenderingContext2D): void {
  const now = Date.now();
  const amt = rainAmount(now);
  if (amt <= 0) return;
  const s = now / 1000;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  px(c, `rgba(90,105,120,${0.12 * amt})`, 0, 0, W, H);
  const n = Math.round(260 * amt);
  c.strokeStyle = 'rgba(220,232,245,0.55)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < n; i += 1) {
    const x = ((i * 97.3 + s * 40) % (W + 40)) - 20;
    const y = ((i * 53.7 + s * 260) % (H + 40)) - 20;
    c.moveTo(x, y);
    c.lineTo(x - 3, y + 9);
  }
  c.stroke();
  // 地上的水花（牆外的地上）
  for (let i = 0; i < Math.round(50 * amt); i += 1) {
    const f = (s * 2 + i * 0.37) % 1;
    const x = ((i * 131.7) % W);
    const y = (WL.south + 0.5) * T + ((i * 71.3) % ((PR.H - WL.south - 0.5) * T));
    c.strokeStyle = `rgba(230,240,250,${0.6 * (1 - f)})`;
    c.beginPath();
    c.ellipse(x, y, 1 + f * 4, 0.5 + f * 1.5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

// ── 街屋 ──
const HOUSE_WORDS = ['麵店', '雜貨', '早餐', '五金', '機車行', '藥局', '洗衣', '便當'];
const HOUSES: { x0: number; x1: number; floors: number; seed: number }[] = (() => {
  const out: { x0: number; x1: number; floors: number; seed: number }[] = [];
  const widths = [3.8, 4.2, 3.4, 4, 3.6];
  let x = PR.housesX0;
  let i = 0;
  while (x < PR.W - 0.01) {
    let w = widths[i % widths.length] ?? 3.8;
    if (PR.W - x - w < 2) w = PR.W - x;
    out.push({ x0: x, x1: x + w, floors: 2, seed: 700 + i * 11 });
    x += w;
    i += 1;
  }
  return out;
})();

// ── 座位 ──
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = KEELUNGPRISON_SEATS[i];
  if (!s) return;
  if (i < 6) drawCafeChair(c, s.x, s.y);
  else if (i === 6) drawPlainBench(c, PAVILION_SEAT.x, PAVILION_SEAT.y + 0.15);
  else if (i === 8) drawBackBench(c, HUT.x, HUT_SEAT_Y + 0.1);
  else if (i === 10) drawBackBench(c, 8, s.y + 0.1);
}

// ── 擺設 ──
const LAMPS: [number, number][] = [[17.4, 33.5], [34.6, 33.5], [47, 33.5], [3, 37.15], [22, 37.15], [40, 37.15], [54, 37.15]];
const TREES: [number, number][] = [[17.6, 27.4], [47.4, 27.2], [54.4, 29.6], [1.2, 39.8], [14.6, 40.4]];
const YARD_HOOPS: [number, number][] = [[PR.yard.x0 + 1.6, 1], [PR.yard.x1 - 1.6, -1]];

const props: CityProp[] = [
  // 牆、崗哨
  { y: WL.north, draw: (c) => drawNorthWall(c) },
  { y: WL.north + 0.01, draw: (c) => drawSideWalls(c) },
  ...TOWERS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawTower(c, x, y, d) })),
  { y: WL.south, draw: (c, d) => blit(c, southWallSprite(d.night), WL.x0 * T, WL.south * T) },
  // 牆裡
  { y: PR.cellA.line, draw: (c, d) => blit(c, cellSprite('cellA', PR.cellA.x0, PR.cellA.x1, '仁舍', d.night), PR.cellA.x0 * T, PR.cellA.line * T) },
  { y: PR.cellB.line, draw: (c, d) => blit(c, cellSprite('cellB', PR.cellB.x0, PR.cellB.x1, '愛舍', d.night), PR.cellB.x0 * T, PR.cellB.line * T) },
  { y: PR.library.line, draw: (c, d) => blit(c, librarySprite(d.night), PR.library.x0 * T, PR.library.line * T) },
  ...YARD_HOOPS.map(([x, dir]): CityProp => ({ y: (PR.yard.y0 + PR.yard.y1) / 2 + 0.6, draw: (c) => drawHoop(c, x, dir) })),
  { y: PR.yard.y0 + 0.5, draw: (c, d) => drawYardWalkers(c, d) },
  { y: PR.shop2.line, draw: (c) => blit(c, shop2Sprite(), PR.shop2.x0 * T, PR.shop2.line * T) },
  // 巧克力工場
  { y: CH.y0 + 0.01, draw: (c, d) => drawChocoNorthWall(c, d) },
  { y: TEMPER.y, draw: (c, d) => drawTemper(c, d) },
  { y: MOLD.line, draw: (c, d) => drawMoldTable(c, d) },
  { y: 13.7, draw: (c, d) => drawFridge(c, d) },
  { y: 13.7, draw: (c) => drawRack(c) },
  { y: CUT.line, draw: (c, d) => drawCutTable(c, d) },
  { y: DUST.line, draw: (c, d) => drawDustTable(c, d) },
  { y: PACK.line, draw: (c, d) => drawPackTable(c, d) },
  ...COOKS.map((p): CityProp => ({ y: p.y, draw: (c) => drawFigure(c, p.x, p.y, 'cook', p.facing) })),
  { y: SINK.line, draw: (c) => drawSink(c) },
  { y: 22, draw: (c) => drawPallet(c) },
  { y: 21.3, draw: (c, d) => drawTrolleyWalker(c, d) },
  { y: OFFICER_SPOT.y, draw: (c) => drawFigure(c, OFFICER_SPOT.x, OFFICER_SPOT.y, 'officer', 'right') },
  // 大門外
  { y: PR.store.line, draw: (c, d) => blit(c, storeSprite(d.night), PR.store.x0 * T, PR.store.line * T) },
  { y: 30.6, draw: (c) => drawSignBoard(c) },
  ...PR.tables.map((x): CityProp => ({ y: PR.tableY, draw: (c, d) => drawTerraceTable(c, x, d) })),
  { y: PR.cartY, draw: (c, d) => drawFoodCart(c, PR.cartX, PR.cartY, CART_NAME, '#c0392b', ['#f4f1e8', '#7a9a3a', '#f4f1e8'], d.seconds, 41) },
  { y: PR.booth.line, draw: (c, d) => drawBooth(c, d) },
  { y: PV.line - 1.7, draw: (c) => drawPavilionBack(c) },
  { y: PV.line, draw: (c, d) => drawPavilionFront(c, d) },
  { y: HUT.line - 1.3, draw: (c) => drawHutBack(c) },
  { y: HUT.line + 0.05, draw: (c, d) => drawHutFront(c, d) },
  { y: BS.line - 0.9, draw: (c) => drawBusBack(c) },
  { y: BS.line + 0.05, draw: (c, d) => drawBusFront(c, d) },
  ...HOUSES.map((b): CityProp => ({ y: PR.housesLine, draw: (c) => blit(c, townhouseSprite('kpr', b, HOUSE_WORDS), b.x0 * T, PR.housesLine * T) })),
  ...TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  // 雨在最上面
  { y: 99, draw: (c) => drawRain(c) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 牆裡、山上都不能走（只能在大門外）
function blocked(x: number, y: number): boolean {
  return y < WL.south + 0.15;
}
const solid: Rect[] = [
  r(PR.store.x0, WL.south, PR.store.x1, PR.store.line - 0.1),
  r(PR.booth.x0, PR.booth.line - 1.2, PR.booth.x1, PR.booth.line - 0.1),
  r(PR.cartX - 1.25, PR.cartY - 0.8, PR.cartX + 1.25, PR.cartY - 0.05),
  ...PR.tables.map((x) => r(x - 0.3, PR.tableY - 0.25, x + 0.3, PR.tableY)),
  ...[PV.x0 + 0.4, PV.x1 - 0.4].flatMap((x) => [r(x - 0.15, PV.line - 1.9, x + 0.2, PV.line - 1.6), r(x - 0.15, PV.line - 0.25, x + 0.2, PV.line)]),
  ...[-22, 19].map((dx) => r(HUT.x + dx / T - 0.1, HUT.line - 0.25, HUT.x + dx / T + 0.25, HUT.line)),
  r(BS.x0, BS.line - 1.2, BS.x1, BS.line - 0.85),
  r(12.1, BS.line - 0.25, 12.4, BS.line),
  r(PR.housesX0, PR.housesLine - 1.8, PR.W, PR.housesLine),
  r(14.5, 30.3, 15.5, 30.65),
  ...TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
];

const lights: CityDef['lights'] = [
  // 牆上的探照燈、崗哨
  ...FLOOD_XS.map((x) => ({ x: WL.x0 * T + x, y: WL.south * T - WL.h + 4, r: 46, color: 'rgba(255, 252, 230, 0.5)' })),
  ...TOWERS.map(([x, y]) => ({ x: x * T, y: y * T - TOWER_H + 8, r: 26, color: 'rgba(255, 240, 200, 0.55)' })),
  // 舍房、圖書室的窗
  { x: ((PR.cellA.x0 + PR.cellA.x1) / 2) * T, y: PR.cellA.line * T - 30, r: 60, color: 'rgba(255, 220, 150, 0.25)' },
  { x: ((PR.cellB.x0 + PR.cellB.x1) / 2) * T, y: PR.cellB.line * T - 30, r: 60, color: 'rgba(255, 220, 150, 0.25)' },
  { x: ((PR.library.x0 + PR.library.x1) / 2) * T, y: PR.library.line * T - 20, r: 40, color: 'rgba(255, 230, 170, 0.45)' },
  // 工場的日光燈
  ...[31, 36, 41, 46, 50].map((x) => ({ x: x * T, y: 16.5 * T, r: 52, color: 'rgba(235, 245, 255, 0.4)' })),
  // 大門、警衛亭、展售中心、試吃座、湯圓攤
  { x: ((PR.gate.x0 + PR.gate.x1) / 2) * T, y: WL.south * T + 10, r: 56, color: 'rgba(255, 245, 220, 0.4)' },
  { x: ((PR.booth.x0 + PR.booth.x1) / 2) * T, y: PR.booth.line * T - 20, r: 30, color: 'rgba(255, 233, 168, 0.5)' },
  ...[0.25, 0.75].map((k) => ({ x: (PR.store.x0 + (PR.store.x1 - PR.store.x0) * k) * T, y: PR.store.line * T - 14, r: 56, color: 'rgba(255, 225, 170, 0.5)' })),
  ...PR.tables.map((x) => ({ x: x * T, y: (PR.tableY - 2) * T, r: 26, color: 'rgba(255, 220, 150, 0.5)' })),
  { x: PR.cartX * T, y: PR.cartY * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.55)' },
  // 等候亭、避雨亭、公車站
  { x: ((PV.x0 + PV.x1) / 2) * T, y: PV.line * T - 28, r: 40, color: 'rgba(255, 233, 168, 0.45)' },
  { x: HUT.x * T, y: HUT.line * T - 26, r: 30, color: 'rgba(255, 233, 168, 0.45)' },
  { x: ((BS.x0 + BS.x1) / 2) * T, y: BS.line * T - 30, r: 40, color: 'rgba(230, 245, 255, 0.45)' },
  ...HOUSES.filter((_, i) => i % 2 === 0).map((b) => ({ x: ((b.x0 + b.x1) / 2) * T, y: PR.housesLine * T - 12, r: 34, color: 'rgba(255, 210, 140, 0.4)' })),
  ...LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 34 })),
];

const stationX = 13;

export const KEELUNGPRISON: CityDef = {
  id: 'keelungprison',
  line: 'tra',
  W: PR.W,
  H: PR.H,
  title: { 'zh-TW': '基隆 · 監獄裡的巧克力工場', 'en-US': 'Keelung · The Prison Chocolate Workshop' },
  stop: { 'zh-TW': '基隆監獄', 'en-US': 'Keelung Prison' },
  emoji: '🍫',
  station: {
    x: stationX,
    y: BS.line + 0.2,
    name: { 'zh-TW': '基隆監獄公車站（往基隆車站）', 'en-US': 'Keelung Prison Bus Stop (to Keelung Station)' },
    arrive: { x: stationX + 1.6, y: BS.line - 0.3 },
  },
  background: '#4f6a55',
  soundscape: 'city',
  paintGround: paintKeelungPrisonGround,
  props,
  solid,
  blocked,
  seats: KEELUNGPRISON_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: KEELUNGPRISON_SHOPS,
  infos: [
    {
      at: r(PR.gate.x0, WL.south - 3, PR.gate.x1, WL.south),
      title: { 'zh-TW': '基隆監獄', 'en-US': 'Keelung Prison' },
      text: {
        'zh-TW': '法務部矯正署基隆監獄在基隆市東光路，是關男性受刑人的監獄。高高的圍牆上有鐵絲網，四個角有崗哨，裡面有舍房、工場、運動場和圖書室。根據監獄公開的資料，平均約有三百多位收容人分在三個工場作業。這張地圖的建築配置和巧克力工場是遊戲畫的，不是監獄實際的樣子。',
        'en-US': 'Keelung Prison, run by the Agency of Corrections, is on Dongguang Road in Keelung and holds male inmates. Behind its high, wire-topped walls and corner watchtowers are cell blocks, workshops, an exercise yard and a library. According to the prison’s public information, about three hundred inmates work in three workshops. The layout and the chocolate workshop on this map are drawn for the game and are not what the real prison looks like.',
      },
    },
    {
      at: r(CH.x0, CH.y0, CH.x1, CH.y1),
      title: { 'zh-TW': '巧克力工場（遊戲裡的）', 'en-US': 'The Chocolate Workshop (in the Game)' },
      text: {
        'zh-TW': '這是遊戲裡想像的工場：收容人戴著帽子、口罩，先把巧克力調溫、倒進模具；再把巧克力和鮮奶油拌成甘納許，鋪平冰硬後切成一塊塊、撒上可可粉，就是入口即化的生巧克力。生巧克力水分多，要冷藏、盡快吃完。真實的基隆監獄沒有做巧克力，工場主要是接電子、玩具、文具、紙袋的加工組裝。',
        'en-US': 'This workshop is imagined for the game: inmates in caps and masks temper chocolate and pour it into molds, then mix chocolate and fresh cream into ganache, chill it flat, cut it into cubes and dust it with cocoa — melt-in-the-mouth nama chocolate. Because it holds so much moisture, nama chocolate must be refrigerated and eaten soon. The real Keelung Prison does not make chocolate; its workshops mainly assemble electronics, toys, stationery and paper bags on contract.',
      },
    },
    {
      at: r(PR.store.x0, 26.2, PR.store.x1, PR.store.line),
      title: { 'zh-TW': '監獄做的巧克力（真的有）', 'en-US': 'Prison-Made Chocolate (It’s Real)' },
      text: {
        'zh-TW': '台灣的監獄裡真的有收容人在做巧克力：臺中女子監獄的手工巧克力是全國監所最熱銷的自營商品之一，曾經一年賣出約 900 萬元，進巧克力工場的人要先考取丙級廚師證照；桃園女子監獄的生巧克力用 70% 的巧克力加鮮奶油，在網路上爆紅、常常買不到。醬油、麵條、蛋黃酥等「監獄美食」也很受歡迎，可以在矯正機關的展售中心和網路商城買到。',
        'en-US': 'Inmates in Taiwan really do make chocolate: the handmade chocolate of Taichung Women’s Prison is one of the best-selling prison products in the country — about NT$9 million in one year — and workers must first earn a Grade C chef’s license; the nama chocolate of Taoyuan Women’s Prison, made with 70% chocolate and fresh cream, went viral online and often sells out. Prison-made soy sauce, noodles and egg yolk pastries are popular too, sold at correctional product stores and an online shop.',
      },
    },
    {
      at: r(PR.shop2.x0, PR.shop2.line - 3.1, PR.shop2.x1, PR.shop2.line),
      title: { 'zh-TW': '作業：受託加工與自營作業', 'en-US': 'Prison Work: Contract Jobs & Own Products' },
      text: {
        'zh-TW': '大部分收容人白天要到工場「作業」：有的是接外面工廠的加工訂單（受託加工），有的是監所自己生產、自己賣的「自營作業」，像食品、醬油、木工、陶藝。作業的收入扣掉成本後，一部分發給收容人當「勞作金」，一部分提撥作為犯罪被害人補償金。學到的手藝和考到的證照，也是出獄後找工作的本錢。',
        'en-US': 'Most inmates spend the day “working” in workshops: some take assembly orders from outside factories, others make and sell the prison’s own products — food, soy sauce, woodwork, ceramics. After costs, part of the income goes to inmates as a small wage and part funds compensation for crime victims. The skills and licenses they gain are also a foundation for finding work after release.',
      },
    },
    {
      at: r(PV.x0, PV.line - 4, PV.x1, PV.line),
      title: { 'zh-TW': '接見', 'en-US': 'Visiting' },
      text: {
        'zh-TW': '家人朋友可以來「接見」收容人：先在接見室登記、排隊，時間到了隔著玻璃用電話講話，一次大約三十分鐘；現在也可以預約視訊接見。監所偶爾會辦「懇親會」，讓家人面對面坐在一起吃飯。很多家人一大早就搭公車來排隊，所以門口有等候的地方。',
        'en-US': 'Family and friends can come to “visit” an inmate: they register at the visiting room, queue, and then talk by phone through a glass window, usually for about thirty minutes; video visits can now be booked too. Prisons also hold occasional family days when relatives can sit together and share a meal. Many families arrive by bus early in the morning to queue, so there is a waiting area by the gate.',
      },
    },
    {
      at: r(PR.library.x0, PR.library.line - 2.9, PR.library.x1, PR.library.line),
      title: { 'zh-TW': '圖書室與更生：出獄之後', 'en-US': 'The Library & Starting Over' },
      text: {
        'zh-TW': '監獄裡有圖書室，也有進修班和技能訓練，不少收容人在裡面讀書、考證照。關在監所裡的人叫「收容人」；服完刑、重新回到社會的人叫「更生人」。找工作、租房子常常因為前科被拒絕，所以有更生保護會幫忙就業、創業，也有人學了烘焙、咖啡的手藝，出來後自己開店。重新開始不容易，多一點接納，他們就多一點機會。',
        'en-US': 'The prison has a library as well as classes and vocational training, and many inmates study and earn licenses inside. People held in prison are called “inmates”; those who have served their sentence and returned to society are called gengshengren — people starting life anew. A criminal record often gets them turned away from jobs and rentals, so the Taiwan After-Care Association helps with employment and starting businesses, and some open their own bakeries or cafés with skills learned inside. A fresh start is hard — a little acceptance gives them a better chance.',
      },
    },
  ],
  labels: [
    { x: (CH.x0 + CH.x1) / 2, y: CH.y0 - 0.75, text: { 'zh-TW': '🍫 巧克力工場（收容人作業中）', 'en-US': '🍫 Chocolate workshop (inmates at work)' }, color: '#fdba74' },
    { x: 8.6, y: PR.walkN - 0.1, text: { 'zh-TW': '☕ 露天試吃座', 'en-US': '☕ Tasting terrace' }, color: '#fde68a' },
    { x: PAVILION_SEAT.x, y: PV.line - 4.6, text: { 'zh-TW': '🪑 接見等候亭', 'en-US': '🪑 Visitors’ waiting pavilion' }, color: '#bae6fd' },
    { x: HUT.x, y: HUT.line - 4.1, text: { 'zh-TW': '☔ 避雨亭', 'en-US': '☔ Rain shelter' }, color: '#fca5a5' },
    { x: 8, y: BS.line - 3.4, text: { 'zh-TW': '🚌 候車亭長椅', 'en-US': '🚌 Bus shelter bench' }, color: '#a7f3d0' },
  ],
  walkers: [
    { x0: 16.6, y0: 26.4, x1: 55.4, y1: 26.4, count: 2 },
    { x0: 28, y0: 26.2, x1: 28, y1: 33.4, count: 1 },
    { x0: 16.6, y0: 30.3, x1: 47.6, y1: 30.3, count: 2 },
    { x0: 1, y0: 33.2, x1: 16, y1: 33.2, count: 1 },
    { x0: 0.5, y0: 33.8, x1: 55.5, y1: 33.8, count: 3 },
    { x0: 0.5, y0: 36.65, x1: 55.5, y1: 36.65, count: 3 },
    { x0: 0.6, y0: 40, x1: 15, y1: 40, count: 1 },
  ],
  traffic: [
    { y: 34.65, dir: 1, x0: 0, x1: PR.W, count: 3 },
    { y: 35.75, dir: -1, x0: 0, x1: PR.W, count: 3 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點露天試吃座、接見等候亭、避雨亭或候車亭的長椅坐下專注 · 看牆裡的巧克力工場（收容人在調溫、切生巧克力、撒可可粉、裝盒）· 展售中心買生巧克力和蛋黃酥 · 點地標看介紹 · 基隆常下雨 · 公車站搭車回台北',
    'en-US': 'WASD / arrows to move · click a terrace table, the waiting pavilion, the rain shelter or the bus bench to focus · watch the chocolate workshop inside the walls · buy nama chocolate and egg yolk pastries at the store · click landmarks for info · it often rains in Keelung · take the bus back to Taipei',
  },
  hintTouch: {
    'zh-TW': '點座位坐下專注 · 看巧克力工場 · 展售中心買生巧克力 · 點地標看介紹 · 公車站搭車',
    'en-US': 'Tap a seat to focus · watch the chocolate workshop · buy nama chocolate · tap landmarks · bus stop to travel',
  },
};
