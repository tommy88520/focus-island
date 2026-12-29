// 鹿港九曲巷自己東西的畫法：紅瓦屋頂、燕尾脊、天后宮三川殿、紅磚街屋、中山路的洋樓、彎彎的磚巷（甕牆、花磚窗）、十宜樓的跑馬廊、意樓、半邊井、茶坊的三合院、
// 手繪燈籠、被九降風吹的進香旗、香爐、三輪車。店名、招牌跟 2D 一樣是自己取的。
import type { BufferGeometry} from 'three';
import { Color, Float32BufferAttribute, FrontSide, InstancedMesh, Matrix4, MeshLambertMaterial, Object3D, Vector3, type Texture } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from '../engine';
import { weather } from '../brick';
import { Geo } from '../geo';
import { cutout, paint, pick, tile } from '../textures';
import { frameAt, toWorld } from './jiuquPath';

export type V3 = [number, number, number];
type Rand = () => number;
type C = CanvasRenderingContext2D;
type UV = [number, number];
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const GOLD = '#f0c860';
export const WOOD = '#6e4428';
export const DARKWOOD = '#43281a';
const GRANITE = '#cfc8ba';

// ═══ 貼圖 ═══
// 紅瓦：一公尺四壟，筒瓦亮、瓦溝暗，一片一片接起來
export const roofTileTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  const ridge = ['#7c362c', '#aa5444', '#c67260', '#d28674', '#b8604e', '#904438', '#54261f'];
  for (let k = 0; k < 4; k += 1) {
    const x = k * 16;
    px(c, '#82443a', x, 0, 16, 64);
    px(c, '#6e362e', x + 8, 0, 3, 64);
    ridge.forEach((col, i) => px(c, col, x + i, 0, 1, 64));
    for (let y = 0; y < 64; y += 8) {
      px(c, 'rgba(50,16,10,0.55)', x + 7, y, 9, 1);
      px(c, 'rgba(255,190,150,0.22)', x + 8, y + 1, 7, 1);
      if (y % 16 === 0) { px(c, 'rgba(50,16,10,0.5)', x, y, 7, 1); px(c, 'rgba(255,214,180,0.35)', x + 1, y + 1, 4, 1); }
    }
    for (let i = 0; i < 7; i += 1) px(c, pick(['rgba(70,24,16,0.35)', 'rgba(255,200,160,0.22)', 'rgba(110,120,70,0.4)'], r()), x + Math.floor(r() * 14), Math.floor(r() * 62), 2, 2 + Math.floor(r() * 3));
  }
}, 811));
// 老街的紅磚地：人字砌
export const paveTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#7c6a60', 0, 0, 96, 96);
  const tones = ['#b08474', '#a4786a', '#bc9484', '#9a6c5e', '#b48a7c', '#a87e70', '#8e6458', '#a89890'];
  const brick = (x: number, y: number, w: number, h: number) => {
    const t = pick(tones, r());
    for (const ox of [0, 96, -96]) for (const oy of [0, 96, -96]) { px(c, t, x + ox + 1, y + oy + 1, w - 1, h - 1); px(c, 'rgba(255,226,200,0.25)', x + ox + 1, y + oy + 1, w - 1, 1); px(c, 'rgba(60,20,12,0.22)', x + ox + 1, y + oy + h - 1, w - 1, 1); }
  };
  for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) {
    const h = (((i - j) % 4) + 4) % 4;
    if (h === 0) brick(i * 12, j * 12, 24, 12);
    if (h === 3) brick(i * 12, j * 12, 12, 24);
  }
  for (let i = 0; i < 260; i += 1) px(c, pick(['rgba(70,30,20,0.2)', 'rgba(255,220,196,0.18)', 'rgba(110,116,80,0.25)'], r()), Math.floor(r() * 95), Math.floor(r() * 95), 1 + Math.floor(r() * 2), 1);
}, 812));
// 天井的尺磚：一塊 30 公分，斜斜的光澤
export const courtTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#74584c', 0, 0, 64, 64);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 4; x += 1) {
    px(c, pick(['#c49080', '#b88272', '#cc9c8c', '#ae7868', '#c08a7a'], r()), x * 16 + 1, y * 16 + 1, 15, 15);
    px(c, 'rgba(255,230,206,0.3)', x * 16 + 1, y * 16 + 1, 15, 1);
    for (let i = 0; i < 5; i += 1) px(c, pick(['rgba(80,34,22,0.2)', 'rgba(255,226,200,0.2)'], r()), x * 16 + 2 + Math.floor(r() * 11), y * 16 + 2 + Math.floor(r() * 12), 2, 1);
  }
}, 813));
// 柏油路
export const asphaltTexture = (): Texture => tile(paint(64, 64, (c, r) => {
  px(c, '#a4a2a6', 0, 0, 64, 64);
  for (let i = 0; i < 520; i += 1) px(c, pick(['#96949a', '#b2b0b4', '#8c8a90', '#aaa8ac'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
}, 814));

// 白灰牆、洋樓的灰泥：大塊大塊的淡色差、雨水往下流的痕跡、幾條細細的裂縫
export const limeTexture = (): Texture => tile(paint(96, 96, (c, r) => {
  px(c, '#f3efe6', 0, 0, 96, 96);
  for (let i = 0; i < 46; i += 1) px(c, pick(['rgba(255,255,255,0.22)', 'rgba(214,204,186,0.2)', 'rgba(226,218,202,0.26)'], r()), Math.floor(r() * 90) - 8, Math.floor(r() * 90) - 6, 14 + Math.floor(r() * 26), 6 + Math.floor(r() * 16));
  for (let i = 0; i < 9; i += 1) px(c, 'rgba(196,184,162,0.2)', Math.floor(r() * 94), Math.floor(r() * 40), 1 + Math.floor(r() * 2), 18 + Math.floor(r() * 40));
  for (let k = 0; k < 3; k += 1) { let [x, y] = [Math.floor(r() * 80), Math.floor(r() * 60)]; for (let i = 0; i < 16; i += 1) { px(c, 'rgba(150,136,116,0.34)', x, y, 1, 2); y += 2; x += Math.floor(r() * 3) - 1; } }
}, 816));

// 一張大圖：匾額、招牌、春聯、門神、旗子。照順序排進架子裡
type Draw = (c: C, x: number, y: number, w: number, h: number) => void;
const word = (text: string, bg: string, fg: string, o: { size?: number; tall?: boolean; edge?: string; font?: string } = {}): Draw => (c, x, y, w, h) => {
  px(c, o.edge ?? fg, x, y, w, h);
  px(c, bg, x + 2, y + 2, w - 4, h - 4);
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const n = [...text].length;
  const step = o.tall ? (h - 10) / n : (w - 12) / n;
  const size = o.size ?? Math.min(o.tall ? w - 8 : h - 8, step * 1.02);
  c.font = `900 ${size}px ${o.font ?? SERIF}`;
  [...text].forEach((ch, i) => (o.tall ? c.fillText(ch, x + w / 2, y + 5 + step * (i + 0.5) + 1) : c.fillText(ch, x + 6 + step * (i + 0.5), y + h / 2 + 1)));
};
// 門神：甲冑、背旗、長柄兵器，紅底
const god = (armor: string, flip: boolean): Draw => (c, x, y, w, h) => {
  c.save();
  c.translate(x + (flip ? w : 0), y);
  c.scale(flip ? -1 : 1, 1);
  px(c, '#a8241c', 0, 0, w, h);
  px(c, '#7e1812', 0, 0, 1, h);
  px(c, GOLD, 2, 2, w - 4, 1); px(c, GOLD, 2, h - 3, w - 4, 1); px(c, GOLD, 2, 2, 1, h - 4); px(c, GOLD, w - 3, 2, 1, h - 4);
  const m = w / 2;
  // 背旗
  for (const [fx, fy, col] of [[m - 17, 20, '#2f8f6a'], [m + 10, 18, '#e8b23c'], [m - 19, 32, '#3a68b8'], [m + 12, 31, '#e06a3a']] as const) { px(c, col, fx, fy, 9, 11); px(c, '#fff0c8', fx, fy, 9, 1); }
  // 帽、臉、鬍子
  px(c, GOLD, m - 8, 14, 16, 4); px(c, armor, m - 7, 9, 14, 6); px(c, '#e84a30', m - 2, 5, 4, 5);
  px(c, '#f4cfa4', m - 6, 18, 12, 11); px(c, '#241a16', m - 5, 21, 4, 2); px(c, '#241a16', m + 1, 21, 4, 2); px(c, '#241a16', m - 6, 27, 12, 5); px(c, '#241a16', m - 3, 31, 6, 5);
  // 甲
  px(c, armor, m - 13, 32, 26, 30); px(c, GOLD, m - 13, 32, 26, 2); px(c, GOLD, m - 13, 48, 26, 3); px(c, '#f4e2b0', m - 4, 44, 8, 8);
  for (let i = 0; i < 6; i += 1) for (let k = 0; k < 3; k += 1) px(c, 'rgba(255,240,200,0.35)', m - 11 + i * 4, 36 + k * 4, 2, 2);
  px(c, '#e0703a', m - 17, 34, 5, 18); px(c, '#e0703a', m + 12, 34, 5, 18); px(c, '#f4cfa4', m - 17, 51, 5, 5); px(c, '#f4cfa4', m + 12, 51, 5, 5);
  // 裙甲、靴
  px(c, '#e8b23c', m - 12, 62, 24, 8); px(c, armor, m - 11, 70, 9, 12); px(c, armor, m + 2, 70, 9, 12); px(c, '#241a16', m - 13, 82, 12, 6); px(c, '#241a16', m + 1, 82, 12, 6);
  // 長柄
  px(c, '#f4e2b0', w - 9, 10, 2, 78); px(c, '#dfe8f0', w - 12, 6, 7, 14); px(c, '#ffffff', w - 11, 7, 2, 12);
  c.restore();
};
const flag = (text: string, bg: string, fg: string): Draw => (c, x, y, w, h) => {
  px(c, bg, x, y, w, h);
  px(c, fg, x, y, w, 3); px(c, fg, x, y + h - 3, w, 3);
  // 鋸齒邊
  for (let k = y; k < y + h; k += 8) { px(c, GOLD, x + w - 5, k, 5, 4); c.clearRect(x + w - 3, k + 4, 3, 4); }
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const n = [...text].length;
  c.font = `900 ${Math.min(w - 10, ((h - 12) / n) * 0.96)}px ${SERIF}`;
  [...text].forEach((ch, i) => c.fillText(ch, x + (w - 5) / 2, y + 7 + ((h - 12) / n) * (i + 0.5)));
};
// 紙燈籠上畫的花（貼在手繪燈籠上）
const BLACKG = '#17110d';
const PICS: Record<string, [number, number, Draw]> = {
  temple: [220, 78, word('天后宮', BLACKG, GOLD)],
  lane: [168, 58, word('九曲巷', '#efe6d2', '#3a2216', { edge: '#7a4a30' })],
  winter: [168, 46, word('曲巷冬晴', '#efe6d2', '#3a2216', { edge: '#7a4a30' })],
  tea: [190, 56, word('古厝茶坊', BLACKG, GOLD)],
  yilou: [112, 54, word('意樓', BLACKG, GOLD)],
  shiyi: [150, 50, word('十宜樓', BLACKG, GOLD)],
  well: [32, 96, word('半邊井', '#e8dcc0', '#5a2a1a', { tall: true })],
  saying: [280, 50, word('一府二鹿三艋舺', '#f0e6d0', '#2a4a6a', { edge: '#f0e6d0' })],
  oldst: [180, 54, word('鹿港老街', '#efe6d2', '#8a2418', { edge: '#8a2418' })],
  street: [44, 132, word('鹿港老街', '#2c4a3c', '#f4e6b8', { tall: true })],
  tin: [130, 46, word('錫藝', BLACKG, GOLD)],
  cake: [150, 46, word('糕仔舖', BLACKG, GOLD)],
  noodle: [150, 46, word('麵線糊', '#8a2418', '#ffe6b0')],
  lantern: [130, 46, word('燈籠', BLACKG, GOLD)],
  fan: [130, 46, word('扇莊', BLACKG, GOLD)],
  carving: [130, 46, word('木雕', '#5a3420', '#f6dfa8')],
  oyster: [150, 46, word('蚵仔煎', '#1f5a6a', '#fff2cc')],
  incense: [130, 46, word('香舖', BLACKG, GOLD)],
  b0: [120, 34, word('布行', '#e8dcc0', '#2a3f6a')], b1: [120, 34, word('藥舖', '#e8dcc0', '#7a2a1c')], b2: [120, 34, word('書局', '#e8dcc0', '#2c4a3c')], b3: [120, 34, word('茶行', '#e8dcc0', '#3f5a2a')],
  b4: [120, 34, word('餅店', '#e8dcc0', '#8a3a4a')], b5: [120, 34, word('鐘錶', '#e8dcc0', '#3a3a46')], b6: [120, 34, word('照相館', '#e8dcc0', '#4a2f5a')], b7: [120, 34, word('五金', '#e8dcc0', '#4a3a2a')],
  c0: [20, 118, word('巷彎風自靜', '#c42a20', '#1c1410', { tall: true })], c1: [20, 118, word('心定路常通', '#c42a20', '#1c1410', { tall: true })],
  c2: [20, 118, word('一壺閒日月', '#c42a20', '#1c1410', { tall: true })], c3: [20, 118, word('半卷好光陰', '#c42a20', '#1c1410', { tall: true })],
  fu: [40, 40, (c, x, y, w) => { c.save(); c.translate(x + w / 2, y + w / 2); c.rotate(Math.PI / 4); px(c, '#c42a20', -13, -13, 26, 26); c.strokeStyle = GOLD; c.strokeRect(-11.5, -11.5, 23, 23); c.restore(); c.fillStyle = '#1c1410'; c.font = `900 20px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('福', x + w / 2, y + w / 2 + 1); }],
  god0: [52, 96, god('#2f62b0', false)], god1: [52, 96, god('#2a8250', true)], god2: [52, 96, god('#8a3aa0', false)], god3: [52, 96, god('#c06a24', true)],
  f0: [44, 150, flag('天上聖母', '#c8281e', '#ffe9b0')], f1: [44, 150, flag('合境平安', '#e8a81e', '#8a1c14')], f2: [44, 150, flag('風調雨順', '#1f6a4a', '#ffe9b0')], f3: [44, 150, flag('鹿港進香', '#2a4a9a', '#ffe9b0')],
  round: [64, 64, (c, x, y) => {
    // 意樓的圓窗：木框、花格子
    c.fillStyle = '#4a2a1a'; c.beginPath(); c.arc(x + 32, y + 32, 32, 0, 7); c.fill();
    c.fillStyle = '#ffe2a4'; c.beginPath(); c.arc(x + 32, y + 32, 27, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(x + 32, y + 32, 27, 0, 7); c.clip();
    for (let k = 6; k < 64; k += 9) { px(c, '#7a3a22', x + k, y, 2, 64); px(c, '#7a3a22', x, y + k, 64, 2); }
    c.fillStyle = '#7a3a22'; c.beginPath(); c.arc(x + 32, y + 32, 13, 0, 7); c.fill(); c.fillStyle = '#ffe2a4'; c.beginPath(); c.arc(x + 32, y + 32, 10, 0, 7); c.fill();
    px(c, '#7a3a22', x + 31, y + 19, 2, 26); px(c, '#7a3a22', x + 19, y + 31, 26, 2); c.restore();
  }],
  flower: [48, 48, (c, x, y) => {
    // 綠釉花磚窗
    px(c, '#2f7a68', x, y, 48, 48);
    for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const [a, b] = [x + i * 16, y + j * 16]; px(c, '#1b2a26', a + 2, b + 2, 12, 12); px(c, '#58b096', a + 6, b + 1, 4, 14); px(c, '#58b096', a + 1, b + 6, 14, 4); px(c, '#a4e0c8', a + 6, b + 6, 4, 4); }
  }],
};
const AW = 1024;
const AH = 512;
const RECT = {} as Record<string, [number, number, number, number]>;
{
  let [x, y, row] = [0, 0, 0];
  for (const [k, [w, h]] of Object.entries(PICS).sort((a, b) => b[1][1] - a[1][1])) {
    if (x + w > AW) { x = 0; y += row + 2; row = 0; }
    RECT[k] = [x, y, w, h];
    x += w + 2;
    row = Math.max(row, h);
  }
}
export const pictureTexture = (): Texture => cutout(paint(AW, AH, (c) => { for (const [k, [w, h, draw]] of Object.entries(PICS)) { const [x, y] = RECT[k]!; draw(c, x, y, w, h); } }, 3));
export const picUv = (k: string): UV[] => { const [x, y, w, h] = RECT[k]!; const [u0, u1, v0, v1] = [x / AW, (x + w) / AW, 1 - (y + h) / AH, 1 - y / AH]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };

// 透光的窗、店裡：0 直櫺窗 1 花格窗 2 店裡的櫃子 3 掛滿燈籠 4 神明廳 5 廟裡的燭火 6 洋樓的玻璃窗 7 茶葉罐
const PANES = 8;
export const paneTexture = (): Texture => cutout(paint(64 * PANES, 64, (c, r) => {
  const warm = (x: number) => { px(c, '#ffe6b4', x, 0, 64, 64); px(c, '#fff4d6', x + 14, 8, 36, 22); px(c, '#f2c684', x, 48, 64, 16); };
  for (let k = 0; k < PANES; k += 1) {
    const x = k * 64;
    warm(x);
    if (k === 0) { for (let i = 0; i < 64; i += 8) px(c, '#5a3420', x + i, 0, 4, 64); px(c, '#5a3420', x, 0, 64, 4); px(c, '#5a3420', x, 30, 64, 4); px(c, '#5a3420', x, 60, 64, 4); }
    if (k === 1) { for (let i = 0; i < 64; i += 10) { px(c, '#6a3a22', x + i, 0, 2, 64); px(c, '#6a3a22', x, i, 64, 2); } for (let i = 5; i < 64; i += 20) for (let j = 5; j < 64; j += 20) { px(c, '#6a3a22', x + i, j, 7, 7); px(c, '#ffe6b4', x + i + 2, j + 2, 3, 3); } px(c, '#4a2818', x, 0, 64, 3); px(c, '#4a2818', x, 61, 64, 3); px(c, '#4a2818', x, 0, 3, 64); px(c, '#4a2818', x + 61, 0, 3, 64); }
    if (k === 2 || k === 7) for (const y of [16, 34, 52]) { px(c, '#7a4a2c', x, y, 64, 3); for (let i = 0; i < 9; i += 1) { const [w, h] = [4 + Math.floor(r() * 3), 6 + Math.floor(r() * 7)]; px(c, pick(k === 2 ? ['#b8c2ca', '#8f9aa6', '#dfe6ea', '#c89a5a'] : ['#8a3a2a', '#3f6a4a', '#c08a3a', '#4a4a5a'], r()), x + 2 + i * 7, y - h, w, h); } }
    if (k === 3) for (let i = 0; i < 9; i += 1) { const [a, b] = [x + 4 + (i % 5) * 12, i < 5 ? 10 : 34]; const col = pick(['#e2402a', '#f2c84a', '#f6efe0', '#e87a9a'], r()); px(c, col, a, b, 9, 12); px(c, '#fff6d8', a + 3, b + 2, 3, 8); px(c, '#3a2418', a + 2, b - 2, 5, 2); }
    if (k === 4 || k === 5) { px(c, '#7a2418', x, 0, 64, 64); px(c, '#a83420', x + 8, 6, 48, 40); px(c, GOLD, x + 14, 10, 36, 4); px(c, '#2a1a14', x + 24, 18, 16, 20); px(c, '#f6d27a', x + 28, 20, 8, 6); px(c, '#e84a30', x + 27, 26, 10, 11); px(c, '#5a2c1a', x + 6, 44, 52, 20); for (const i of [10, 18, 44, 52]) { px(c, '#fff2b0', x + i, 36, 3, 4); px(c, '#ff9a3a', x + i, 40, 3, 5); } if (k === 5) for (let i = 0; i < 60; i += 1) px(c, i % 2 ? '#ffd878' : '#ff9a4a', x + Math.floor(r() * 62), Math.floor(r() * 62), 2, 1); }
    if (k === 6) { for (const i of [0, 21, 42, 62]) px(c, '#efe8d8', x + i, 0, 2, 64); for (const j of [0, 20, 42, 62]) px(c, '#efe8d8', x, j, 64, 2); }
  }
}, 815));

// ═══ 一起移動的一組網格 ═══
export class Old {
  brick = new Geo(0.5);
  wood = new Geo(1.3);
  stone = new Geo(0.62);
  lime = new Geo(0.42);
  roof = new Geo(1);
  paint = new Geo();
  pic = new Geo();
  pane = new Geo();
  lamp = new Geo();
  cloth = new Geo();
  // 旗子每個點離竿子多遠（0～1）
  free: number[] = [];
  lanterns: { x: number; y: number; z: number; k: number; c: string }[] = [];
  private all = [this.brick, this.wood, this.stone, this.lime, this.roof, this.paint, this.pic, this.pane, this.lamp, this.cloth];
  at(x: number, y: number, z: number, ry = 0): this { for (const g of this.all) g.at(x, y, z, ry); return this; }
  get m(): Matrix4 { return this.wood.m; }
  world(x: number, y: number, z: number): Vector3 { return new Vector3(x, y, z).applyMatrix4(this.m); }
  // 在自己的座標裡再挪一下、轉一下
  sub(x: number, y: number, z: number, ry: number, rx: number, rz: number, f: () => void): void {
    const keep = this.m.clone();
    const m = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).setPosition(x, y, z);
    for (const g of this.all) g.m.copy(keep).multiply(m);
    f();
    for (const g of this.all) g.m.copy(keep);
  }
  picture(k: string, x: number, y: number, z: number, w: number, frame = true): number {
    const [, , a, b] = RECT[k]!;
    const h = (w * b) / a;
    if (frame) this.wood.box(x, y, z - 0.04, w + 0.08, h + 0.08, 0.07, { color: DARKWOOD });
    this.pic.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], picUv(k), ['#ffffff'], [1]);
    return h;
  }
  window(x: number, y: number, z: number, w: number, h: number, kind: number, tint = '#ffffff'): void {
    const [u0, u1] = [(kind + 0.004) / PANES, (kind + 0.996) / PANES];
    this.pane.quad([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], [tint], [1]);
  }
  // 有框的窗
  framed(x: number, y: number, z: number, w: number, h: number, kind: number, tone = DARKWOOD, sill = GRANITE): void {
    this.window(x, y, z + 0.02, w, h, kind);
    for (const s of [-1, 1]) this.wood.box(x + s * (w / 2 + 0.04), y, z + 0.03, 0.09, h + 0.1, 0.12, { color: tone });
    this.wood.box(x, y + h / 2 + 0.05, z + 0.03, w + 0.18, 0.1, 0.12, { color: tone });
    this.stone.box(x, y - h / 2 - 0.05, z + 0.06, w + 0.3, 0.1, 0.2, { color: sill });
  }
  lantern(x: number, y: number, z: number, k = 1, c = '#e8301c'): void {
    const v = this.world(x, y, z);
    this.lanterns.push({ x: v.x, y: v.y, z: v.z, k, c });
  }
}

// 一片屋面：屋簷 (z0, y0) → 屋脊 (z1, y1)，往裡凹一點（越靠屋脊越陡），兩端往上翹 lift。朝 +z 的那面；back 是背面那片
export interface RoofShape { w: number; z0: number; z1: number; y0: number; y1: number; lift?: number; n?: number; m?: number; x?: number; tone?: string }
const bend = (t: number) => Math.abs(t) ** 2.6;
export function slope(o: Old, f: RoofShape): void {
  const { w, z0, z1, y0, y1, lift = 0, x = 0, tone = '#ffffff' } = f;
  const n = f.n ?? (lift ? Math.max(8, Math.round(w / 1.1)) : Math.max(1, Math.round(w / 2.4)));
  const m = f.m ?? 3;
  const run = Math.hypot(z1 - z0, y1 - y0);
  const front = z0 > z1;
  const p = (i: number, j: number): V3 => {
    const t = (i / n) * 2 - 1;
    const u = j / m;
    return [x + (t * w) / 2, y0 + (y1 - y0) * (0.72 * u + 0.28 * u * u) + lift * bend(t), z0 + (z1 - z0) * u];
  };
  const uv = (i: number, j: number): UV => [(i / n) * w, (j / m) * run];
  for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) {
    const q: [V3, V3, V3, V3] = front ? [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)] : [p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)];
    const v: UV[] = front ? [uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1)] : [uv(i + 1, j), uv(i, j), uv(i, j + 1), uv(i + 1, j + 1)];
    const k = 0.9 + 0.12 * (j / m);
    o.roof.quad(q, v, [tone], [k, k, k + 0.04, k + 0.04]);
    // 簷底
    const lo = q.map(([a, b, c]): V3 => [a, b - 0.12, c]) as [V3, V3, V3, V3];
    o.wood.quad([lo[1], lo[0], lo[3], lo[2]], v, ['#9a4a34'], [0.62]);
    if (j === 0) o.paint.quad([lo[0], lo[1], q[1], q[0]], v, ['#a8482f'], [0.9]);
  }
}
// 屋簷邊的瓦當：一顆一顆圓圓的
export function eaveTiles(o: Old, f: RoofShape): void {
  const { w, z0, y0, lift = 0, x = 0 } = f;
  const n = Math.round(w / 0.25);
  const s = z0 > f.z1 ? 1 : -1;
  for (let i = 0; i < n; i += 1) {
    const t = ((i + 0.5) / n) * 2 - 1;
    o.paint.box(x + (t * w) / 2 - 0.045, y0 + lift * bend(t) - 0.015, z0 + s * 0.02, 0.11, 0.11, 0.05, { color: i % 2 ? '#e08a64' : '#d47a56' });
  }
}
// 屋脊：跟著翹起來的線走；tail 是燕尾伸出去多長；花是剪黏
export function ridge(o: Old, f: { w: number; y: number; z: number; h: number; lift?: number; tail?: number; x?: number; body?: string; flowers?: Rand }): void {
  const { w, y, z, h, lift = 0, tail = 0, x = 0, body = '#e8dcc2' } = f;
  const n = Math.max(6, Math.round(w / 0.8));
  const at = (t: number) => y + lift * bend(t);
  const seg = (xa: number, xb: number, ya: number, yb: number, ha: number, hb: number, d: number, c: string, g = o.paint) => {
    const q = (s: number): [V3, V3, V3, V3] => (s > 0 ? [[xa, ya, z + d], [xb, yb, z + d], [xb, yb + hb, z + d], [xa, ya + ha, z + d]] : [[xb, yb, z - d], [xa, ya, z - d], [xa, ya + ha, z - d], [xb, yb + hb, z - d]]);
    const uv: UV[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad(q(1), uv, [c], [0.86, 0.86, 1, 1]);
    g.quad(q(-1), uv, [c], [0.8, 0.8, 0.94, 0.94]);
    g.quad([[xa, ya + ha, z + d], [xb, yb + hb, z + d], [xb, yb + hb, z - d], [xa, ya + ha, z - d]], uv, [c], [1.05]);
  };
  for (let i = 0; i < n; i += 1) {
    const [t0, t1] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    const [xa, xb] = [x + (t0 * w) / 2, x + (t1 * w) / 2];
    seg(xa, xb, at(t0), at(t1), h, h, 0.13, body);
    seg(xa, xb, at(t0) + h, at(t1) + h, 0.09, 0.09, 0.2, '#c0492f');
    seg(xa, xb, at(t0) - 0.02, at(t1) - 0.02, 0.09, 0.09, 0.19, '#c0492f');
    if (f.flowers) {
      const r = f.flowers;
      for (let k = 0; k < 2; k += 1) {
        const u = (k + 0.5) / 2;
        const [fx, fy] = [xa + (xb - xa) * u, at(t0) + (at(t1) - at(t0)) * u + h * 0.52];
        const c = pick(['#e0402c', '#f0b02c', '#3a7ad0', '#e878a8', '#ffffff'], r());
        for (const s of [1, -1]) {
          o.paint.box(fx, fy, z + s * 0.145, 0.11, 0.11, 0.05, { color: '#f8d860' });
          for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]] as const) o.paint.box(fx + a, fy + b * Math.min(1, h * 2), z + s * 0.14, 0.09, 0.09, 0.04, { color: c });
          o.paint.box(fx + 0.21, fy - 0.03, z + s * 0.138, 0.08, 0.14, 0.03, { color: '#3f9a5a' });
        }
      }
    }
  }
  // 燕尾：兩條細細的尾巴往外、往上
  if (tail) for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) {
    const [u0, u1] = [i / 6, (i + 1) / 6];
    const X = (u: number) => x + s * (w / 2 + u * tail);
    const Y = (u: number) => at(1) + (u * 0.42 + u * u * 0.62) * tail;
    for (const d of [-1, 1]) {
      const open = d * (0.03 + u0 * 0.13);
      const [a, b] = s > 0 ? [u0, u1] : [u1, u0];
      const zz = z + open;
      const H = (u: number) => Math.max(0.05, (h + 0.08) * (1 - u) ** 0.8);
      const quad = (side: number): [V3, V3, V3, V3] => (side > 0 ? [[X(a), Y(a), zz + 0.05], [X(b), Y(b), zz + 0.05], [X(b), Y(b) + H(b), zz + 0.05], [X(a), Y(a) + H(a), zz + 0.05]] : [[X(b), Y(b), zz - 0.05], [X(a), Y(a), zz - 0.05], [X(a), Y(a) + H(a), zz - 0.05], [X(b), Y(b) + H(b), zz - 0.05]]);
      const uv: UV[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      o.paint.quad(quad(1), uv, ['#c0492f'], [0.95]);
      o.paint.quad(quad(-1), uv, ['#c0492f'], [0.85]);
      o.paint.quad([[X(a), Y(a) + H(a), zz + 0.05], [X(b), Y(b) + H(b), zz + 0.05], [X(b), Y(b) + H(b), zz - 0.05], [X(a), Y(a) + H(a), zz - 0.05]], uv, ['#e8d8b8'], [1]);
    }
  }
}
// 馬背山牆：上緣圓圓拱起來的側牆（朝 ±x），白邊
export function gable(o: Old, x: number, face: 1 | -1, z0: number, z1: number, y0: number, y1: number, color: string): void {
  const n = 9;
  const mid = (z0 + z1) / 2;
  const top = (u: number) => y0 + (y1 - y0) * Math.max(0, 1 - Math.abs(u) ** 1.25) + 0.22 * Math.exp(-((u / 0.24) ** 2));
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    const Z = (u: number) => mid + (u * (z0 - z1)) / 2;
    const q: [V3, V3, V3, V3] = [[x, y0, Z(a)], [x, y0, Z(b)], [x, top(b), Z(b)], [x, top(a), Z(a)]];
    const uv: UV[] = q.map((v): UV => [v[2] * 0.5, v[1] * 0.5]);
    if (face > 0) o.brick.quad([q[1], q[0], q[3], q[2]], [uv[1]!, uv[0]!, uv[3]!, uv[2]!], [color], [0.96]);
    else o.brick.quad(q, uv, [color], [0.96]);
    // 白邊
    const e = x + face * 0.05;
    const r: [V3, V3, V3, V3] = [[e, top(a) - 0.05, Z(a)], [e, top(b) - 0.05, Z(b)], [e, top(b) + 0.12, Z(b)], [e, top(a) + 0.12, Z(a)]];
    if (face > 0) o.paint.quad([r[1], r[0], r[3], r[2]], uv, ['#eee4cc'], [1]);
    else o.paint.quad(r, uv, ['#eee4cc'], [1]);
    const w: [V3, V3, V3, V3] = [[x - 0.09, top(a) + 0.12, Z(a)], [x - 0.09, top(b) + 0.12, Z(b)], [x + 0.09, top(b) + 0.12, Z(b)], [x + 0.09, top(a) + 0.12, Z(a)]];
    o.paint.quad([w[3], w[2], w[1], w[0]].reverse() as [V3, V3, V3, V3], uv, ['#c0492f'], [1], [0, 1, 0]);
  }
}
// 整間房子的屋頂：前後兩片、屋脊、兩邊馬背（局部座標：正面在 z = 0，往 -z 深 D）
export function house(o: Old, w: number, D: number, y: number, rise: number, q: { over?: number; wall?: string; tail?: number; tiles?: boolean; back?: boolean; flowers?: Rand } = {}): void {
  const over = q.over ?? 0.55;
  const drop = (rise / (D / 2)) * over;
  const f = { w: w + 0.24, z1: -D / 2, y1: y + rise };
  slope(o, { ...f, z0: over, y0: y - drop });
  if (q.tiles) eaveTiles(o, { ...f, z0: over, y0: y - drop });
  if (q.back !== false) slope(o, { ...f, z0: -D - over, y0: y - drop, m: 1 });
  ridge(o, { w: w + 0.2, y: y + rise - 0.05, z: -D / 2, h: 0.24, lift: q.tail ? 0.3 : 0.12, tail: q.tail ?? 0, ...(q.flowers ? { flowers: q.flowers } : {}) });
  for (const s of [-1, 1] as const) gable(o, (s * w) / 2, s, 0, -D, y - 0.1, y + rise + 0.05, q.wall ?? '#ffffff');
}

// ═══ 老街的紅磚街屋 ═══
export type Trade = 'tin' | 'cake' | 'noodle' | 'lantern' | 'fan' | 'carving' | 'oyster' | 'incense' | 'home';
const TONES = ['#e2b4ac', '#d6a49a', '#e4bcb2', '#cc9a90', '#dcaca2'];
export function shophouse(o: Old, w: number, D: number, kind: Trade, seed: number, r: Rand, lampsAt: { x: number; y: number; z: number; r: number }[]): void {
  const tone = TONES[seed % TONES.length]!;
  const two = kind !== 'home' || seed % 2 === 0;
  const [G, H] = [3.05, two ? 5.5 : 3.5];
  const open = kind !== 'home';
  const pier = 0.5;
  // 身體：兩側、後面；正面分開做
  o.brick.box(0, H / 2, -D / 2 - 0.9, w, H, D - 1.8, { color: tone, ao: 0.75, noBottom: true });
  for (const s of [-1, 1]) o.brick.box(s * (w / 2 - pier / 2), G / 2, -0.45, pier, G, 0.9, { color: tone, ao: 0.7 });
  for (const s of [-1, 1]) o.stone.box(s * (w / 2 - pier / 2), 0.3, -0.42, pier + 0.05, 0.6, 0.92, { color: GRANITE, ao: 0.75 });
  o.brick.box(0, (G + H) / 2 - 0.1, -0.45, w, H - G + 0.2, 0.9, { color: tone, ao: 0.85 });
  // 門檻石、亭仔腳的石板
  o.stone.box(0, 0.05, 0.55, w - 0.04, 0.2, 1.2, { color: '#c4bcae', ao: 0.8 });
  const inner = w - pier * 2;
  if (open) {
    // 店裡：一整面亮亮的櫃子、地板、櫃檯
    o.window(0, 1.55, -0.86, inner, 2.7, kind === 'lantern' ? 3 : kind === 'incense' ? 7 : 2);
    o.wood.box(0, 0.2, -0.42, inner, 0.06, 0.9, { color: '#8a5a38' });
    // 卸下來的門板靠在兩邊
    for (const s of [-1, 1]) for (let k = 0; k < 3; k += 1) o.wood.box(s * (inner / 2 - 0.1 - k * 0.05), 1.35, -0.12 + k * 0.07, 0.34, 2.45, 0.05, { color: k % 2 ? '#7c4c2c' : '#6c3f24' });
    goods(o, kind, inner, r);
  } else {
    // 關著的木門板，中間兩扇門神，兩邊直櫺窗
    o.wood.box(0, 1.5, -0.3, inner, 2.8, 0.12, { color: '#6c3f24' });
    for (const s of [-1, 1]) { o.picture(s < 0 ? 'god0' : 'god1', s * 0.52, 1.35, -0.2, 1, false); if (inner > 3.4) { o.framed(s * (inner / 2 - 0.55), 1.7, -0.23, 0.75, 1.15, 0); o.brick.box(s * (inner / 2 - 0.55), 0.6, -0.2, 1.05, 0.95, 0.12, { color: tone }); } }
    o.stone.box(0, 0.22, -0.12, inner, 0.14, 0.3, { color: GRANITE });
  }
  // 門楣、斗栱、春聯
  o.wood.box(0, G - 0.12, -0.02, w, 0.26, 0.24, { color: DARKWOOD, along: true });
  for (let x = -w / 2 + 0.4; x < w / 2; x += 0.9) o.wood.box(x, G + 0.05, 0.35, 0.09, 0.12, 0.95, { color: '#5c3520' });
  const pair = seed % 2 ? ['c0', 'c1'] : ['c2', 'c3'];
  for (const s of [-1, 1]) o.picture(pair[s < 0 ? 0 : 1]!, s * (w / 2 - pier / 2), 1.72, 0.012, 0.26, false);
  // 披簷
  slope(o, { w: w + 0.16, z0: 1.28, z1: 0, y0: G + 0.02, y1: G + 0.62, m: 2 });
  eaveTiles(o, { w: w + 0.16, z0: 1.28, z1: 0, y0: G + 0.02, y1: G + 0.62 });
  // 招牌掛在披簷上面
  if (open) o.sub(0, G + 0.74, 0.62, 0, -0.12, 0, () => { o.picture(kind, 0, 0, 0.05, Math.min(2.1, w * 0.42)); });
  if (two) {
    // 二樓：木窗、窗板、磚雕的腰帶
    const n = w > 5 ? 2 : 1;
    for (let k = 0; k < n; k += 1) {
      const x = n === 1 ? 0 : (k - 0.5) * w * 0.52;
      o.framed(x, 4.62, 0, 0.95, 0.95, seed % 3 === 0 ? 1 : 0);
      for (const s of [-1, 1]) o.wood.box(x + s * 0.76, 4.62, 0.07, 0.42, 1, 0.05, { color: ['#3f6f5e', '#7a4128', '#4a6a8a'][seed % 3]! });
    }
    for (let x = -w / 2 + 0.12; x < w / 2; x += 0.24) o.brick.box(x, H - 0.16, 0.03, 0.12, 0.12, 0.1, { color: '#ffd0bc' });
  }
  house(o, w, D, H, 1.45, { wall: tone, tiles: true });
  // 屋簷下兩顆燈籠
  for (const s of [-1, 1]) o.lantern(s * (w / 2 - 0.62), G - 0.42, 1.08, 1.12, kind === 'lantern' ? pick(['#ffd24a', '#ff8fb0', '#fff0d8'], r()) : '#e8301c');
  const v = o.world(0, 2.35, 1.3);
  lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1.1 });
}
// 每一行檯面上不一樣
function goods(o: Old, kind: Trade, w: number, r: Rand): void {
  const g = o.paint;
  const counter = (y: number, d: number, tone = '#8a5a38') => { o.wood.box(0, y / 2 + 0.1, 0.12, w * 0.62, y, d, { color: tone, ao: 0.7 }); o.wood.box(0, y + 0.12, 0.12, w * 0.66, 0.06, d + 0.1, { color: '#a87448', along: true }); };
  const Y = 0.93;
  const span = w * 0.58;
  if (kind === 'tin') {
    counter(0.78, 0.55);
    for (let i = 0; i < 7; i += 1) { const x = (i / 6 - 0.5) * span; const c = i % 3 === 1 ? '#f2f6fa' : '#c4ced8'; g.cyl(x, Y, 0.12, 0.09, 0.05, 0.05, 8, c); g.cyl(x, Y + 0.05, 0.12, 0.03, 0.03, 0.14 + (i % 2) * 0.12, 6, c); g.cyl(x, Y + 0.18 + (i % 2) * 0.12, 0.12, 0.05, 0.11, 0.1, 8, c, 1, '#8894a2'); if (i % 3 === 1) g.box(x, Y + 0.42, 0.12, 0.04, 0.18, 0.04, { color: '#d83a28' }); }
  } else if (kind === 'cake') {
    counter(0.78, 0.75);
    for (let k = 0; k < 3; k += 1) { const x = (k - 1) * span * 0.34; o.wood.box(x, Y + 0.02, 0.14, span * 0.3, 0.05, 0.6, { color: '#c89a64' }); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) g.box(x + (i - 1.5) * span * 0.068, Y + 0.075, 0.14 + (j - 1.5) * 0.14, span * 0.05, 0.06, 0.1, { color: ['#fdf6e8', '#f6c4cc', '#d8e6b4'][k]!, top: ['#ffffff', '#ffd8de', '#e6f2c8'][k]! }); }
    for (const s of [-1, 1]) for (let j = 0; j < 4; j += 1) g.box(s * span * 0.56, Y + 0.08 + j * 0.14, 0.05, 0.3, 0.13, 0.3, { color: j % 2 ? '#c8302a' : '#f2c14a' });
  } else if (kind === 'noodle') {
    counter(0.74, 0.7, '#7a4a30');
    g.cyl(-span * 0.22, Y - 0.02, 0.12, 0.3, 0.34, 0.3, 14, '#8f98a4', 0.8, '#d8b07a');
    for (let i = 0; i < 6; i += 1) { const x = span * (0.06 + (i % 3) * 0.16); g.cyl(x, Y, i < 3 ? 0.28 : 0.02, 0.05, 0.1, 0.08, 9, '#f6efe2', 0.9, i % 2 ? '#d8a868' : '#c89454'); g.box(x, Y + 0.09, i < 3 ? 0.28 : 0.02, 0.04, 0.02, 0.04, { color: '#5a9a48' }); }
    for (let k = 0; k < 4; k += 1) g.cyl(span * 0.46, Y + k * 0.05, 0.1, 0.06, 0.11, 0.05, 9, '#f6efe2');
  } else if (kind === 'lantern') {
    counter(0.7, 0.5);
    for (let i = 0; i < 6; i += 1) o.lantern((i / 5 - 0.5) * span * 1.3, 2.15 + (i % 2) * 0.28, -0.32, 0.95, ['#e8301c', '#ffd24a', '#fff0d8', '#ff8fb0', '#8fd0c0', '#ffb060'][i]);
    for (let i = 0; i < 4; i += 1) g.cyl((i / 3 - 0.5) * span, Y, 0.12, 0.09, 0.09, 0.02, 8, pick(['#e8301c', '#f2c14a', '#3a7ad0', '#2f8f5a'], r()), 1, pick(['#ff6a4a', '#ffe07a', '#6aa8f0', '#5ac08a'], r()));
  } else if (kind === 'fan') {
    counter(0.75, 0.5);
    for (let i = 0; i < 7; i += 1) o.sub((i / 6 - 0.5) * span * 1.36, 1.95 + (i % 2) * 0.42, -0.62, 0, Math.PI / 2, 0, () => { g.cyl(0, 0, 0, 0.23, 0.23, 0.02, 14, '#fbf3e0', 1, ['#ffe9c8', '#ffd8dc', '#dcecd4', '#fff6e4'][i % 4]); g.box(0, 0.03, 0.02, 0.18, 0.02, 0.05, { color: ['#d8483a', '#5a8a4a', '#e07a9a'][i % 3]! }); g.box(0.04, 0.03, -0.05, 0.06, 0.02, 0.12, { color: '#6a4a34' }); g.box(0, 0.01, 0.33, 0.035, 0.03, 0.24, { color: '#9a6a3c' }); });
    for (let i = 0; i < 5; i += 1) o.sub((i / 4 - 0.5) * span, Y + 0.02, 0.12, i, 0, 0, () => { g.box(0, 0, 0, 0.3, 0.02, 0.1, { color: ['#e8c890', '#d88a7a', '#a8c0a0'][i % 3]! }); });
  } else if (kind === 'carving') {
    counter(0.72, 0.6, '#6c4226');
    for (let i = 0; i < 5; i += 1) { const x = (i / 4 - 0.5) * span; const c = i % 2 ? '#d8a468' : '#b87c46'; g.box(x, Y + 0.05, 0.12, 0.2, 0.1, 0.2, { color: '#7a4a2a' }); g.cyl(x, Y + 0.1, 0.12, 0.1, 0.07, 0.24, 7, c); g.cyl(x, Y + 0.34, 0.12, 0.065, 0.06, 0.12, 7, c, 1, c); if (i % 2) { g.box(x - 0.09, Y + 0.24, 0.14, 0.06, 0.05, 0.12, { color: c }); g.box(x + 0.09, Y + 0.24, 0.14, 0.06, 0.05, 0.12, { color: c }); } }
    for (let k = 0; k < 5; k += 1) o.wood.box(w * 0.36, 1.05 + k * 0.01, -0.5 + k * 0.08, 0.26, 1.9 - k * 0.2, 0.06, { color: k % 2 ? '#c89058' : '#b07c48' });
  } else if (kind === 'oyster') {
    counter(0.72, 0.85, '#5a6a72');
    o.stone.cyl(-span * 0.2, Y - 0.04, 0.14, 0.42, 0.42, 0.06, 18, '#4a4c52', 1, '#3a3c42');
    for (const [x, z] of [[-0.32, 0.06], [-0.06, 0.22], [-0.2, -0.1]] as const) { g.cyl(-span * 0.2 + x * 0.7 + 0.13, Y + 0.02, 0.14 + z, 0.15, 0.14, 0.025, 10, '#f0c45a', 1, '#f6d880'); g.box(-span * 0.2 + x * 0.7 + 0.16, Y + 0.05, 0.14 + z, 0.07, 0.03, 0.06, { color: '#8a949a' }); g.box(-span * 0.2 + x * 0.7 + 0.1, Y + 0.05, 0.16 + z, 0.08, 0.02, 0.05, { color: '#5aa04a' }); }
    o.wood.box(span * 0.3, Y + 0.08, 0.12, 0.62, 0.16, 0.5, { color: '#a87448' });
    for (let i = 0; i < 26; i += 1) g.box(span * 0.3 + (r() - 0.5) * 0.52, Y + 0.17 + r() * 0.05, 0.12 + (r() - 0.5) * 0.4, 0.09, 0.05, 0.07, { color: pick(['#c8c4b8', '#8f949a', '#e6e2d6', '#6f757c'], r()) });
  } else if (kind === 'incense') {
    counter(0.7, 0.6);
    for (let i = 0; i < 8; i += 1) { const x = (i / 7 - 0.5) * span; const c = ['#d8342a', '#e8b03a', '#b8402c', '#8a5a3a'][i % 4]!; g.cyl(x, Y, 0.12, 0.075, 0.12, 0.42, 9, c, 0.9, '#f4d8a0'); g.box(x, Y + 0.16, 0.12, 0.2, 0.05, 0.2, { color: '#f2dca0' }); }
    // 盤香掛在上面
    for (let i = 0; i < 4; i += 1) for (let k = 0; k < 5; k += 1) g.cyl((i / 3 - 0.5) * span * 1.1, 2.5 - k * 0.1, -0.35, 0.06 + k * 0.055, 0.05 + k * 0.055, 0.035, 12, '#c8923c', 1, '#e0b060');
  }
}

// ═══ 中山路的洋樓：騎樓的拱、花台、山頭 ═══
const STUCCO = ['#f0dcb4', '#dcb0a4', '#c4d4c0', '#e2ae9a', '#e6d8c4', '#cfa094', '#bcccd4', '#ecc890', '#f0e4d0', '#d4a89c'];
export function baroque(o: Old, w: number, D: number, seed: number): void {
  const c = STUCCO[seed % STUCCO.length]!;
  const [G, H] = [3.3, 6.5];
  // 紅磚的、抹灰的混著排；線腳、窗框都是白灰
  const g = [1, 5, 9].includes(seed % STUCCO.length) ? o.brick : o.lime;
  const t = o.lime;
  g.box(0, H / 2, -D / 2 - 1, w, H, D - 2, { color: c, ao: 0.8, noBottom: true });
  for (const s of [-1, 1]) { g.box(s * (w / 2 - 0.24), G / 2, -0.25, 0.48, G, 0.5, { color: c, ao: 0.72 }); o.stone.box(s * (w / 2 - 0.24), 0.3, -0.24, 0.54, 0.6, 0.56, { color: GRANITE, ao: 0.75 }); t.box(s * (w / 2 - 0.24), G - 0.62, -0.24, 0.56, 0.12, 0.56, { color: '#f8f0de' }); }
  g.box(0, (G + H) / 2, -0.6, w, H - G, 1.2, { color: c, ao: 0.9 });
  // 騎樓裡面
  o.window(0, 1.5, -1.98, w - 1.2, 2.6, seed % 3 === 0 ? 2 : 7);
  for (const s of [-1, 1]) o.lantern(s * (w / 2 - 1.1), G - 0.72, 0.2, 1.15, (seed + (s > 0 ? 1 : 0)) % 3 ? '#e8301c' : '#ffd24a');
  for (let i = 0; i < 4; i += 1) { const [x, q] = [-w / 2 + 1 + i * 0.5, 0.24 + ((seed + i) % 3) * 0.1]; o.wood.box(x, q / 2 + 0.05, -1.5, 0.44, q, 0.5, { color: '#a87448', ao: 0.7 }); o.paint.box(x, q + 0.1, -1.5, 0.36, 0.1, 0.42, { color: ['#e8b04a', '#d8583a', '#8ab05a', '#f0e0c0'][(seed + i) % 4]! }); }
  // 拱
  const half = w / 2 - 0.48;
  if (seed % 2) for (let i = 0; i < 8; i += 1) { const [a, b] = [(i / 8) * 2 - 1, ((i + 1) / 8) * 2 - 1]; const m = (a + b) / 2; const y = G - 0.72 + Math.sqrt(1 - m * m) * 0.6; g.box(m * half, (y + G) / 2, -0.25, (half * 2) / 8 + 0.01, G - y, 0.46, { color: c }); }
  t.box(0, G + 0.08, 0.08, w + 0.06, 0.2, 0.34, { color: '#f8f0de' });
  t.box(0, H - 0.06, 0.12, w + 0.12, 0.24, 0.42, { color: '#f8f0de' });
  o.picture(`b${seed % 8}`, 0, G + 0.55, 0.07, Math.min(2.4, w * 0.5));
  const n = 3;
  for (let k = 0; k < n; k += 1) {
    const x = (k - 1) * (w / n) * 0.94;
    o.window(x, 5.1, 0.025, 0.95, 1.35, 6);
    for (const e of [-1, 1]) o.wood.box(x + e * 0.54, 5.1, 0.05, 0.16, 1.4, 0.08, { color: ['#3f6f5e', '#8a4a30', '#4a6a8a'][seed % 3]! });
    // 窗台上的花
    if ((seed + k) % 3 === 0) for (let i = 0; i < 7; i += 1) o.paint.box(x - 0.42 + i * 0.14, 4.48 + (i % 2) * 0.05, 0.16, 0.13, 0.13, 0.13, { color: i % 3 ? '#6a9a4a' : ['#e8508a', '#ff8a4a', '#f2d04a'][seed % 3]! });
    t.box(x, 5.86, 0.06, 1.2, 0.14, 0.2, { color: '#f8f0de' });
    t.box(x, 4.36, 0.08, 1.2, 0.1, 0.24, { color: '#f8f0de' });
  }
  // 女兒牆、山頭
  g.box(0, H + 0.35, 0.02, w, 0.7, 0.24, { color: c });
  for (const s of [-1, 1]) t.box(s * (w / 2 - 0.18), H + 0.5, 0.04, 0.36, 1.05, 0.36, { color: '#f8f0de' });
  const P = [1.7, 1.35, 0.9];
  P.forEach((a, i) => (i === 1 ? t : g).box(0, H + 0.62 + i * 0.34, 0.05, a * (w / 4.8), 0.36, 0.28, { color: i === 1 ? '#f8f0de' : c }));
  o.paint.cyl(0, H + 0.9, 0.14, 0.01, 0.01, 0.01, 3, c);
  o.sub(0, H + 0.96, 0.2, 0, Math.PI / 2, 0, () => { o.paint.cyl(0, 0, 0, 0.26, 0.24, 0.05, 12, '#c8583c', 1, '#e8dcc0'); });
}

// 沒有鄰居擋住的側牆：樓上兩扇窗、樓下一面字、兩顆燈籠（在房子的座標裡，side 是哪一邊）
export function sideWall(o: Old, w: number, D: number, side: 1 | -1, sign: string, two = true): void {
  o.sub(side * (w / 2 + 0.02), 0, -D / 2 - 0.4, (side * Math.PI) / 2, 0, 0, () => {
    o.stone.box(0, 0.3, 0.02, D - 1.2, 0.6, 0.1, { color: GRANITE, ao: 0.75 });
    if (two) for (const s of [-1, 1]) { o.framed(s * 1.3, 4.7, 0, 0.95, 1, s > 0 ? 1 : 0); for (const e of [-1, 1]) o.wood.box(s * 1.3 + e * 0.76, 4.7, 0.06, 0.4, 1.04, 0.05, { color: '#3f6f5e' }); }
    o.brick.box(0, 3.42, 0.03, D - 1.2, 0.14, 0.1, { color: '#f2d2c6' });
    o.picture(sign, 0, 2.45, 0.09, sign === 'saying' ? 3.9 : 2.5);
    for (const s of [-1, 1]) { o.wood.box(s * (D / 2 - 1), 3.1, 0.24, 0.05, 0.05, 0.5, { color: DARKWOOD }); o.lantern(s * (D / 2 - 1), 2.7, 0.44, 1.2); }
    for (let i = 0; i < 3; i += 1) { o.stone.box((i - 1) * 0.86, 1.3, 0.03, 0.76, 0.76, 0.1, { color: '#d2c8b6' }); o.picture('flower', (i - 1) * 0.86, 1.3, 0.09, 0.62, false); }
  });
}
// 中山路的路燈：墨綠色的鑄鐵柱，兩盞玻璃燈（一左一右）
export function streetLamp(o: Old): void {
  const c = '#23443c';
  o.stone.cyl(0, 0, 0, 0.22, 0.18, 0.3, 8, GRANITE);
  o.paint.cyl(0, 0.3, 0, 0.09, 0.05, 3.5, 8, c);
  for (const y of [0.9, 2.6]) o.paint.cyl(0, y, 0, 0.1, 0.1, 0.08, 8, '#d8a83c');
  o.paint.box(0, 3.72, 0, 1.3, 0.06, 0.06, { color: c });
  o.paint.cyl(0, 3.8, 0, 0.06, 0.01, 0.26, 6, '#d8a83c');
  for (const s of [-1, 1]) { o.lamp.cyl(s * 0.6, 3.3, 0, 0.09, 0.14, 0.3, 8, '#ffe2a8'); o.paint.cyl(s * 0.6, 3.6, 0, 0.19, 0.03, 0.14, 8, c); o.paint.cyl(s * 0.6, 3.25, 0, 0.05, 0.1, 0.05, 8, c); }
}
// 停在路邊的機車（車頭朝 +z）
export function scooter(o: Old, c: string): void {
  const g = o.paint;
  for (const z of [-0.6, 0.62]) o.sub(-0.06, 0.24, z, 0, 0, Math.PI / 2, () => { g.cyl(0, -0.06, 0, 0.24, 0.24, 0.12, 10, '#26262a', 1, '#26262a'); g.cyl(0, -0.07, 0, 0.12, 0.12, 0.14, 8, '#b8c0c8', 1, '#b8c0c8'); });
  g.box(0, 0.5, -0.42, 0.3, 0.36, 0.72, { color: c, ao: 0.8 }); g.box(0, 0.73, -0.36, 0.3, 0.12, 0.8, { color: '#2a2422', top: '#4a403c' });
  g.box(0, 0.3, 0.14, 0.32, 0.07, 0.5, { color: '#3a3a40' });
  o.sub(0, 0.66, 0.46, 0, -0.24, 0, () => { g.box(0, 0, 0, 0.36, 0.74, 0.1, { color: c }); g.box(0, 0.44, 0, 0.26, 0.16, 0.18, { color: c }); g.box(0, 0.44, 0.1, 0.15, 0.1, 0.03, { color: '#fff4d0' }); g.box(0, 0.5, -0.05, 0.62, 0.04, 0.05, { color: '#2a2a2e' }); for (const s of [-1, 1]) g.box(s * 0.27, 0.66, 0, 0.1, 0.08, 0.02, { color: '#c8d4dc' }); });
  g.box(0, 0.52, -0.8, 0.16, 0.08, 0.04, { color: '#e8402c' }); g.box(0, 0.36, -0.82, 0.2, 0.13, 0.02, { color: '#ffffff' });
}

// 遠處的房子：一個方塊、兩片紅瓦
export function farHouse(o: Old, x: number, z: number, w: number, d: number, h: number, ry: number, tone: string, roof: string): void {
  o.at(x, 0, z, ry);
  o.lime.box(0, h / 2, -d / 2, w, h, d, { color: tone, ao: 0.8, noBottom: true });
  const rise = 1.3;
  for (const f of [true, false]) slope(o, { w: w + 0.3, z0: f ? 0.4 : -d - 0.4, z1: -d / 2, y0: h - 0.15, y1: h + rise, m: 1, n: 1, tone: roof });
  for (const s of [-1, 1]) { const X = (s * w) / 2; const q: [V3, V3, V3, V3] = s > 0 ? [[X, h, 0], [X, h, -d], [X, h + rise, -d / 2], [X, h + rise, -d / 2]] : [[X, h, -d], [X, h, 0], [X, h + rise, -d / 2], [X, h + rise, -d / 2]]; o.lime.quad(q, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], [tone], [0.92]); }
  o.paint.box(0, h + rise + 0.06, -d / 2, w + 0.3, 0.16, 0.24, { color: '#d8c8a8' });
}

// ═══ 沿著路的帶子：地面、巷子的牆、屋頂 ═══
export type Edge = (s: number) => readonly [lat: number, y: number];
export function ribbon(g: Geo, s0: number, s1: number, A: Edge, B: Edge, q: { k: number; v: 'y' | 'slope' | 'flat'; color?: string | ((s: number, y: number) => string); a?: number; b?: number; step?: number; m?: number }): void {
  const n = Math.max(1, Math.ceil((s1 - s0) / (q.step ?? 0.7)));
  const m = q.m ?? 1;
  const tint = (s: number, y: number) => (typeof q.color === 'function' ? q.color(s, y) : q.color ?? '#ffffff');
  const [ka, kb] = [q.a ?? 1, q.b ?? 1];
  for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) {
    const at = (s: number, t: number) => {
      const [[la, ya], [lb, yb]] = [A(s), B(s)];
      const [lat, y] = [la + (lb - la) * t, ya + (yb - ya) * t];
      const p = toWorld(s, lat);
      const run = Math.hypot(lb - la, yb - ya);
      const v = q.v === 'y' ? y : q.v === 'flat' ? lat : run * (yb > ya ? t : 1 - t);
      return { p: [p.x, y, p.z] as V3, uv: [s * q.k, v * q.k] as UV, c: tint(s, y), k: ka + (kb - ka) * t };
    };
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    const [t0, t1] = [j / m, (j + 1) / m];
    const c = [at(a, t0), at(a, t1), at(b, t1), at(b, t0)];
    g.quad(c.map((e) => e.p) as [V3, V3, V3, V3], c.map((e) => e.uv), c.map((e) => e.c), c.map((e) => e.k), undefined, true);
  }
}
// 站到巷子的牆前面：正面朝路中間
export function atWall(o: Old, s: number, side: 1 | -1, lat: number, y = 0): void {
  const f = frameAt(s);
  const p = toWorld(s, side * lat);
  o.at(p.x, y, p.z, Math.atan2(-f.tx, -f.tz) + (side < 0 ? Math.PI / 2 : -Math.PI / 2));
}
export interface Lot { s0: number; s1: number; side: 1 | -1; h: number; kind: 'wall' | 'house' | 'jars'; tone?: string; plaster?: string; ridge?: number }
export function lot(o: Old, q: Lot, wall: number): void {
  const { s0, s1, side, h, kind } = q;
  const L = side * wall;
  const seed = side * 31;
  const tone = new Color(q.tone ?? '#dcb0a4');
  const c = new Color();
  const color = (s: number, y: number) => { c.set(weather(s, y, seed)).multiply(tone); return `#${c.getHexString()}`; };
  const face = (y0: number, y1: number, g: Geo, col: string | typeof color, lat = L, k = 0.5) => {
    const [top, low]: [Edge, Edge] = [() => [lat, y1], () => [lat, y0]];
    ribbon(g, s0, s1, side < 0 ? top : low, side < 0 ? low : top, { k, v: 'y', color: col, m: Math.max(1, Math.round((y1 - y0) / 1.1)), a: side < 0 ? 1 : y0 < 0.1 ? 0.66 : 0.95, b: side < 0 ? (y0 < 0.1 ? 0.66 : 0.95) : 1 });
  };
  // 牆腳的石頭
  const foot = L - side * 0.07;
  face(-0.05, 0.42, o.stone, '#c2b8a6', foot, 0.62);
  const cap = (g: Geo, a: number, b: number, y0: number, y1: number, col: string, k = 1) => { const [p, r]: [Edge, Edge] = [() => [a, y0], () => [b, y1]]; ribbon(g, s0, s1, a < b ? p : r, a < b ? r : p, { k, v: 'slope', color: col, step: 0.6 }); };
  cap(o.stone, foot, L + side * 0.01, 0.42, 0.42, '#d2c8b6', 0.62);
  if (q.plaster) { const mid = Math.min(1.35, h * 0.45); face(0.42, mid, o.brick, color); face(mid, h, o.lime, q.plaster, L, 0.42); cap(o.brick, L - side * 0.05, L + side * 0.01, mid, mid + 0.04, '#ffd8c4', 0.5); } else face(0.42, h, o.brick, color);
  if (kind === 'house') {
    // 屋簷伸出來一點，紅瓦往後面升上去
    const R = q.ridge ?? 2.6;
    const rise = R * 0.52;
    cap(o.roof, L - side * 0.42, L + side * R, h - 0.1, h + rise, '#ffffff');
    cap(o.wood, L + side * 0.02, L - side * 0.42, h - 0.12, h - 0.24, '#9a4a34');
    const e = L - side * 0.42;
    ribbon(o.paint, s0, s1, side < 0 ? () => [e, h - 0.1] : () => [e, h - 0.24], side < 0 ? () => [e, h - 0.24] : () => [e, h - 0.1], { k: 1, v: 'y', color: '#b8553a', step: 0.6 });
    for (let s = s0 + 0.12; s < s1; s += 0.26) { atWall(o, s, side, Math.abs(e), 0); o.paint.box(0, h - 0.13, 0.02, 0.11, 0.11, 0.05, { color: '#dc8460' }); }
    // 屋脊、後面那片、兩頭的山牆
    const top = L + side * R;
    for (const [a, b, y0, y1, col] of [[top - side * 0.14, top - side * 0.14, h + rise - 0.05, h + rise + 0.24, '#e8dcc2'], [top + side * 0.14, top + side * 0.14, h + rise - 0.05, h + rise + 0.24, '#d8ccb2']] as const) {
      const out = (a - top) * side < 0 ? side < 0 : side > 0;
      ribbon(o.paint, s0, s1, out ? () => [a, y1] : () => [a, y0], out ? () => [b, y0] : () => [b, y1], { k: 1, v: 'y', color: col });
    }
    cap(o.paint, top - side * 0.2, top + side * 0.2, h + rise + 0.24, h + rise + 0.241, '#c0492f');
    cap(o.roof, L + side * R * 1.9, top, h + 0.1, h + rise, '#ffffff');
    for (const [s, dir] of [[s0, -1], [s1, 1]] as const) {
      const p = (lat: number, y: number): V3 => { const v = toWorld(s, lat); return [v.x, y, v.z]; };
      const [a, b, d, e2] = [p(L, 0), p(L + side * R * 1.9, 0), p(L + side * R, h + rise), p(L, h - 0.1)];
      const back = p(L + side * R * 1.9, h);
      const uv: UV[] = [[0, 0], [R * 0.95, 0], [R * 0.5, (h + rise) * 0.5], [0, h * 0.5]];
      const flip = dir * side > 0;
      const quad = (q4: V3[], u: UV[]) => { if (flip) { q4.reverse(); u.reverse(); } o.brick.quad(q4 as [V3, V3, V3, V3], u, [`#${tone.getHexString()}`], [0.85], undefined, true); };
      quad([b, a, e2, back], [uv[1]!, uv[0]!, uv[3]!, [R * 0.95, h * 0.5]]);
      quad([back, e2, d, d], [[R * 0.95, h * 0.5], uv[3]!, uv[2]!, uv[2]!]);
    }
  } else {
    // 牆頭的瓦：兩邊斜下去，中間一條脊
    cap(o.roof, L - side * 0.24, L + side * 0.16, h, h + 0.2, '#ffffff');
    cap(o.roof, L + side * 0.56, L + side * 0.16, h, h + 0.2, '#f0e0d8');
    cap(o.paint, L - side * 0.24, L + side * 0.02, h, h - 0.02, '#8a3a28');
    for (let s = s0 + 0.12; s < s1; s += 0.26) { atWall(o, s, side, Math.abs(L) - 0.24, 0); o.paint.box(0, h - 0.01, 0, 0.1, 0.1, 0.05, { color: '#dc8460' }); }
    const T = L + side * 0.16;
    for (const d of [-0.07, 0.07]) { const out = d < 0; ribbon(o.paint, s0, s1, out ? () => [T + d, h + 0.3] : () => [T + d, h + 0.12], out ? () => [T + d, h + 0.12] : () => [T + d, h + 0.3], { k: 1, v: 'y', color: '#d8c8a8' }); }
    ribbon(o.paint, s0, s1, () => [T - 0.07, h + 0.3], () => [T + 0.07, h + 0.3], { k: 1, v: 'flat', color: '#efe2c6' });
    // 牆的背面
    const [t, l]: [Edge, Edge] = [() => [L + side * 0.4, h], () => [L + side * 0.4, 0]];
    ribbon(o.brick, s0, s1, side < 0 ? l : t, side < 0 ? t : l, { k: 0.5, v: 'y', color: '#d89a84', a: 0.8, b: 0.8 });
  }
}
// 甕牆：一個一個酒甕橫著砌進牆裡，看到圓圓的底
export function jarWall(o: Old, s0: number, s1: number, side: 1 | -1, wall: number, h: number): void {
  const rows = Math.floor((h - 0.75) / 0.42);
  for (let j = 0; j < rows; j += 1) for (let s = s0 + 0.35 + (j % 2) * 0.21; s < s1 - 0.25; s += 0.42) {
    atWall(o, s, side, wall, 0.72 + j * 0.42);
    const k = Math.abs(Math.sin(s * 12.7 + j * 5.3));
    const c = ['#8a4a2c', '#74402a', '#9a5a34', '#5e3a2a', '#a86a3e'][Math.floor(k * 5) % 5]!;
    o.sub(0, 0, 0, 0, Math.PI / 2, 0, () => { o.paint.cyl(0, 0, 0, 0.185, 0.165, 0.06, 10, c, 0.75); o.paint.cyl(0, 0.06, 0, 0.165, 0.09, 0.035, 10, '#b4764a', 0.95, '#8a5232'); o.paint.cyl(0, 0.08, 0, 0.06, 0.05, 0.02, 7, '#4a2c1e', 1, '#3a2218'); });
  }
}
// 牆上的老木門：石框、門楣、門釘、春聯（正面朝 +z）
export function oldDoor(o: Old, couplet: readonly [string, string], color = '#8a2f22', w = 1.25): void {
  o.stone.box(0, 0.1, 0.12, w + 0.7, 0.24, 0.42, { color: GRANITE });
  for (const s of [-1, 1]) o.stone.box(s * (w / 2 + 0.14), 1.25, 0.03, 0.28, 2.3, 0.2, { color: GRANITE, ao: 0.8 });
  o.stone.box(0, 2.5, 0.03, w + 0.7, 0.28, 0.22, { color: GRANITE });
  for (const s of [-1, 1]) { o.wood.box((s * w) / 4, 1.28, 0.02, w / 2 - 0.02, 2.14, 0.08, { color }); o.paint.cyl(s * 0.12, 1.2, 0.07, 0.05, 0.05, 0.03, 8, '#d8a83c', 1, '#f2cc6a'); for (let j = 0; j < 3; j += 1) o.paint.box((s * w) / 4, 0.7 + j * 0.62, 0.07, 0.06, 0.06, 0.03, { color: '#d8a83c' }); }
  for (const s of [-1, 1]) o.picture(couplet[s < 0 ? 0 : 1], s * (w / 2 + 0.14), 1.36, 0.14, 0.22, false);
  o.picture('fu', 0, 1.6, 0.075, 0.36, false);
  // 小小的門罩
  slope(o, { w: w + 1, z0: 0.62, z1: 0.02, y0: 2.72, y1: 2.98, m: 1, n: 1 });
  eaveTiles(o, { w: w + 1, z0: 0.62, z1: 0.02, y0: 2.72, y1: 2.98 });
}

// ═══ 隘門：巷口的磚拱門（t 已經放到路中間，+z 朝來的人）═══
export function laneGate(o: Old, half: number, front: string, back: string): void {
  const [H, D] = [4.5, 0.62];
  for (const s of [-1, 1]) { o.brick.box(s * (half + 0.5), 1.5, 0, 1, 3.1, D, { color: '#e0b4aa', ao: 0.7 }); o.stone.box(s * (half + 0.5), 0.22, 0, 1.1, 0.5, D + 0.12, { color: GRANITE }); }
  // 拱：一塊一塊磚
  const n = 14;
  const y = (x: number) => 2.45 + Math.sqrt(Math.max(0, 1 - (x / half) ** 2)) * 1;
  for (let i = 0; i < n; i += 1) { const x = ((i + 0.5) / n) * 2 * half - half; const b = y(x); o.brick.box(x, (b + H - 0.65) / 2 + 0.02, 0, (2 * half) / n + 0.005, H - 0.65 - b + 0.04, D, { color: '#e0b4aa' }); }
  for (const f of [-1, 1]) for (let i = 0; i <= 15; i += 1) { const a = (i / 15) * Math.PI; o.sub(Math.cos(a) * (half + 0.1), 2.45 + Math.sin(a) * 1.08, f * (D / 2 + 0.01), 0, 0, a, () => { o.brick.box(0, 0, 0, 0.24, 0.26, 0.05, { color: i % 2 ? '#f2d2c6' : '#e09a80' }); }); }
  o.brick.box(0, H - 0.42, 0, half * 2 + 2, 0.5, D, { color: '#dcaea2' });
  o.brick.box(0, H - 0.12, 0, half * 2 + 2.14, 0.12, D + 0.14, { color: '#f2d2c6' });
  o.picture(front, 0, H - 0.52, D / 2 + 0.09, 1.55);
  o.sub(0, 0, 0, Math.PI, 0, 0, () => { o.picture(back, 0, H - 0.52, D / 2 + 0.09, 1.7); });
  for (const b of [true, false]) slope(o, { w: half * 2 + 2.3, z0: b ? 0.72 : -0.72, z1: 0, y0: H - 0.04, y1: H + 0.42, lift: 0.18, m: 1 });
  eaveTiles(o, { w: half * 2 + 2.3, z0: 0.72, z1: 0, y0: H - 0.04, y1: H + 0.42, lift: 0.18 });
  ridge(o, { w: half * 2 + 2.2, y: H + 0.38, z: 0, h: 0.2, lift: 0.2, tail: 0.55 });
  for (const s of [-1, 1]) o.lantern(s * (half + 0.45), 2.75, D / 2 + 0.3, 1.25);
}
// 半邊井：牆上一個拱洞，一半的井欄在外面、一半在裡面（正面朝 +z）
export function halfWell(o: Old): void {
  const g = o.paint;
  g.box(0, 1, 0.02, 1.3, 1.6, 0.03, { color: '#241813' });
  for (let i = 0; i <= 12; i += 1) { const a = (i / 12) * Math.PI; o.sub(Math.cos(a) * 0.78, 1.28 + Math.sin(a) * 0.72, 0.05, 0, 0, a, () => { o.brick.box(0, 0, 0, 0.26, 0.2, 0.12, { color: i % 2 ? '#f2d2c6' : '#e8a288' }); }); }
  for (const s of [-1, 1]) o.brick.box(s * 0.78, 0.66, 0.05, 0.26, 1.3, 0.12, { color: '#dcaea2' });
  for (let i = 0; i < 6; i += 1) { const [x, y] = [(i / 5 - 0.5) * 1.1, 1.36 + Math.sqrt(Math.max(0, 0.42 - ((i / 5 - 0.5) * 1.1) ** 2))]; g.box(x, y, 0.015, 0.24, 0.3, 0.03, { color: '#241813' }); }
  // 井欄：外面看得到半圈花崗石
  for (let i = 0; i < 9; i += 1) { const a = ((i + 0.5) / 9) * Math.PI; o.sub(Math.cos(a) * 0.68, 0.34, Math.sin(a) * 0.68 + 0.02, Math.PI / 2 - a, 0, 0, () => { o.stone.box(0, 0, 0, 0.26, 0.72, 0.17, { color: i % 2 ? '#c8c0b0' : '#b8b0a0', ao: 0.7, top: '#ddd6c8' }); }); }
  g.cyl(0, 0.42, 0.04, 0.6, 0.6, 0.02, 14, '#2a6a7a', 1, '#3f8a9a');
  // 木桶和繩子
  o.wood.cyl(1.12, 0, 0.42, 0.15, 0.19, 0.32, 10, '#9a6a3c', 0.75, '#4a8a9a');
  g.cyl(1.12, 0.08, 0.42, 0.162, 0.165, 0.03, 10, '#4a4a50');
  g.cyl(1.12, 0.24, 0.42, 0.186, 0.19, 0.03, 10, '#4a4a50');
  o.picture('well', -1.2, 1.55, 0.08, 0.34);
}

// ═══ 十宜樓的跑馬廊：架在巷子上面的走廊，綠釉花瓶欄杆 ═══
export function gallery(o: Old, half: number, y: number): void {
  const L = 1.05;
  const W = half * 2 + 0.3;
  o.wood.box(0, y + 0.1, 0, W, 0.2, L * 2, { color: '#7c4a2e', along: true, ao: 0.6 });
  for (let x = -half + 0.2; x < half; x += 0.52) o.wood.box(x, y - 0.06, 0, 0.13, 0.14, L * 2 - 0.1, { color: DARKWOOD });
  for (const s of [-1, 1]) {
    const z = s * (L - 0.06);
    o.brick.box(0, y + 0.32, z, W, 0.3, 0.16, { color: '#dcaea2' });
    o.brick.box(0, y + 1.12, z, W, 0.12, 0.2, { color: '#f2d2c6' });
    // 花瓶欄杆
    for (let x = -half + 0.16; x < half; x += 0.27) { o.paint.cyl(x, y + 0.47, z, 0.05, 0.09, 0.2, 8, '#2f8a72', 0.8); o.paint.cyl(x, y + 0.67, z, 0.09, 0.045, 0.2, 8, '#46ac8c'); o.paint.cyl(x, y + 0.87, z, 0.045, 0.075, 0.19, 8, '#2f8a72'); }
    for (const e of [-1, 1]) o.wood.box(e * (half - 0.1), y + 1.8, z, 0.15, 1.5, 0.15, { color: '#8a3324' });
    o.wood.box(0, y + 2.46, z, W, 0.16, 0.14, { color: '#8a3324', along: true });
  }
  slope(o, { w: W + 0.1, z0: L + 0.42, z1: 0, y0: y + 2.5, y1: y + 3.12, m: 2 });
  slope(o, { w: W + 0.1, z0: -L - 0.42, z1: 0, y0: y + 2.5, y1: y + 3.12, m: 2 });
  eaveTiles(o, { w: W + 0.1, z0: L + 0.42, z1: 0, y0: y + 2.5, y1: y + 3.12 });
  eaveTiles(o, { w: W + 0.1, z0: -L - 0.42, z1: 0, y0: y + 2.5, y1: y + 3.12 });
  ridge(o, { w: W, y: y + 3.08, z: 0, h: 0.18 });
  o.picture('shiyi', 0, y + 0.3, L + 0.1, 1.15);
  o.sub(0, 0, 0, Math.PI, 0, 0, () => { o.picture('shiyi', 0, y + 0.3, L + 0.1, 1.15); });
  for (const s of [-1, 1]) for (const e of [-1, 1]) o.lantern(e * (half - 0.55), y + 2.12, s * (L + 0.05), 1);
}

// ═══ 意樓：紅磚的一樓、白灰牆的二樓，圓圓的窗看著楊桃樹（正面朝 +z）═══
export function yilou(o: Old, r: Rand): void {
  const [w, D, G, H] = [6.4, 5.5, 3, 5.9];
  o.brick.box(0, G / 2, -D / 2, w, G, D, { color: '#dcaca0', ao: 0.7, noBottom: true });
  o.stone.box(0, 0.25, -D / 2, w + 0.12, 0.5, D + 0.12, { color: GRANITE, noBottom: true });
  o.lime.box(0, (G + H) / 2, -D / 2, w, H - G, D, { color: '#f4ead4', ao: 0.92 });
  o.brick.box(0, G + 0.05, 0.05, w + 0.1, 0.2, 0.24, { color: '#f2d2c6' });
  // 一樓：門、直櫺窗
  oldDoor(o, ['c2', 'c3'], '#7a2a1e', 1.3);
  for (const s of [-1, 1]) o.framed(s * 2.1, 1.65, 0, 0.95, 1.2, 0);
  // 二樓：圓窗、兩邊花格窗、木欄杆
  o.picture('round', 0, 4.55, 0.06, 1.75, false);
  o.window(0, 4.55, 0.03, 0.9, 0.9, 0);
  for (const s of [-1, 1]) { o.framed(s * 2.05, 4.5, 0, 1, 1.15, 1); for (const e of [-1, 1]) o.wood.box(s * 2.05 + e * 0.78, 4.5, 0.06, 0.4, 1.2, 0.05, { color: '#3f6f5e' }); }
  o.picture('yilou', 0, 3.42, 0.14, 1.1);
  for (let x = -w / 2 + 0.12; x < w / 2; x += 0.24) o.brick.box(x, H - 0.12, 0.04, 0.12, 0.12, 0.1, { color: '#ffd0bc' });
  house(o, w, D, H, 1.5, { tail: 0.75, tiles: true, flowers: r, wall: '#dcaca0' });
  for (const s of [-1, 1]) o.lantern(s * 1.35, 2.62, 0.55, 1.15);
}

// ═══ 茶坊的正廳：三開間、燕尾脊、中間的門打開看得到神明廳（正面朝 +z）═══
export function teaHall(o: Old, w: number, r: Rand): void {
  const [D, H] = [6, 4];
  o.stone.box(0, 0.12, -D / 2 + 0.5, w + 0.3, 0.3, D + 1.6, { color: '#c4bcae', noBottom: true });
  o.brick.box(0, H / 2, -D / 2 - 0.5, w, H, D - 1, { color: '#deb0a4', ao: 0.72, noBottom: true });
  // 正面：中間門廳、兩邊磚牆和窗
  for (const s of [-1, 1]) {
    o.brick.box(s * (w / 4 + 0.75), 2.05, -0.5, w / 2 - 1.5, 3.7, 0.7, { color: '#deb0a4', ao: 0.75 });
    o.stone.box(s * (w / 4 + 0.75), 0.5, -0.46, w / 2 - 1.46, 0.6, 0.72, { color: GRANITE });
    o.framed(s * (w / 4 + 0.72), 1.95, -0.15, 1.5, 1.25, 1, '#6a2a1e');
    // 斗砌的磚花
    for (let i = 0; i < 5; i += 1) o.brick.box(s * (w / 4 + 0.72) + (i - 2) * 0.42, 1, -0.13, 0.2, 0.2, 0.06, { color: i % 2 ? '#ffd8c4' : '#dc967c' });
    // 門扇打開
    o.sub(s * 1.42, 1.62, -0.2, s * 0.9, 0, 0, () => { o.wood.box(-s * 0.42, 0, 0, 0.86, 2.6, 0.07, { color: '#8a2f22' }); o.picture(s < 0 ? 'god2' : 'god3', -s * 0.42, 0, 0.045, 0.8, false); });
    o.wood.cyl(s * 1.6, 0.25, 0.55, 0.13, 0.12, 3.35, 10, '#8a3324');
    o.stone.cyl(s * 1.6, 0.24, 0.55, 0.22, 0.18, 0.2, 10, GRANITE);
    o.wood.cyl(s * (w / 2 - 0.35), 0.25, 0.55, 0.13, 0.12, 3.35, 10, '#8a3324');
    o.picture(s < 0 ? 'c0' : 'c1', s * 1.6, 1.75, 0.7, 0.24, false);
  }
  o.window(0, 1.72, -0.95, 2.9, 2.8, 4);
  o.wood.box(0, 3.62, 0.55, w, 0.24, 0.2, { color: '#8a3324', along: true });
  for (let x = -w / 2 + 0.3; x <= w / 2; x += 0.6) o.paint.box(x, 3.62, 0.67, 0.22, 0.14, 0.03, { color: pick(['#2f8a72', '#e8b03a', '#3a68b8'], r()) });
  o.picture('tea', 0, 3.2, 0.7, 1.9);
  house(o, w, D + 0.6, H, 1.75, { over: 0.95, tail: 1.05, tiles: true, flowers: r, wall: '#deb0a4' });
  for (const s of [-1, 1]) { o.lantern(s * 1.28, 2.55, 0.8, 1.35); o.lantern(s * (w / 2 - 1.5), 2.9, 0.95, 1.1); }
}
// 護龍（廂房）：矮一點
export function wing(o: Old, w: number, D: number, seed: number): void {
  const H = 2.85;
  o.brick.box(0, H / 2, -D / 2, w, H, D, { color: '#d8aa9e', ao: 0.7, noBottom: true });
  o.stone.box(0, 0.22, -D / 2, w + 0.1, 0.44, D + 0.1, { color: GRANITE, noBottom: true });
  const n = Math.max(2, Math.round(w / 2.6));
  for (let k = 0; k < n; k += 1) {
    const x = ((k + 0.5) / n - 0.5) * w;
    if ((k + seed) % 2) { for (const s of [-1, 1]) o.wood.box(x + s * 0.3, 1.25, 0.02, 0.58, 2.2, 0.07, { color: '#7a4128' }); o.wood.box(x, 2.42, 0.04, 1.5, 0.14, 0.14, { color: DARKWOOD }); o.picture('fu', x, 1.6, 0.07, 0.34, false); } else o.framed(x, 1.6, 0, 1.15, 1.05, k % 3 ? 1 : 0);
  }
  house(o, w, D, H, 1.15, { over: 0.65, tiles: true, wall: '#d8aa9e' });
}
// 八仙桌、長板凳
export function teaTable(o: Old): void {
  o.wood.box(0, 0.74, 0, 0.92, 0.07, 0.92, { color: '#8a4a2c', along: true });
  o.wood.box(0, 0.64, 0, 0.82, 0.12, 0.82, { color: '#6c3820' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.wood.box(a * 0.37, 0.32, b * 0.37, 0.08, 0.64, 0.08, { color: '#6c3820' });
  const g = o.paint;
  // 茶盤、壺、杯、一碟鳳眼糕
  o.wood.box(-0.06, 0.79, 0.02, 0.46, 0.03, 0.32, { color: '#c08a54' });
  g.cyl(-0.12, 0.8, 0.02, 0.07, 0.075, 0.09, 10, '#8a3f2a', 0.85, '#a85a3c');
  g.cyl(-0.12, 0.89, 0.02, 0.02, 0.015, 0.03, 6, '#6a2c1c', 1, '#6a2c1c');
  g.box(-0.02, 0.86, 0.02, 0.07, 0.025, 0.025, { color: '#8a3f2a' });
  for (const [x, z] of [[0.06, 0.1], [0.08, -0.04], [0.02, -0.1]] as const) g.cyl(x, 0.805, z, 0.02, 0.032, 0.035, 8, '#f8f2e6', 0.9, '#c88a3c');
  g.cyl(0.28, 0.78, 0.24, 0.1, 0.12, 0.02, 10, '#f8f2e6', 1, '#ffffff');
  for (let i = 0; i < 4; i += 1) g.box(0.25 + (i % 2) * 0.07, 0.82, 0.21 + Math.floor(i / 2) * 0.07, 0.055, 0.035, 0.04, { color: ['#fff6e4', '#f6c4cc'][i % 2]! });
}
export function plankBench(o: Old, w: number, tone = '#8a5230'): void {
  o.wood.box(0, 0.44, 0, w, 0.06, 0.32, { color: tone, along: true });
  for (const s of [-1, 1]) { for (const e of [-1, 1]) o.sub(s * (w / 2 - 0.16), 0.21, e * 0.1, 0, e * -0.12, s * 0.08, () => { o.wood.box(0, 0, 0, 0.06, 0.44, 0.06, { color: '#6a3c22' }); }); o.wood.box(s * (w / 2 - 0.16), 0.2, 0, 0.05, 0.05, 0.24, { color: '#6a3c22' }); }
}
// 石桌、石鼓凳
export function stoneTable(o: Old): void {
  o.stone.cyl(0, -0.02, 0, 0.3, 0.2, 0.3, 12, '#b8b0a2', 0.7);
  o.stone.cyl(0, 0.28, 0, 0.18, 0.24, 0.36, 12, '#c4bcae', 0.85);
  o.stone.cyl(0, 0.64, 0, 0.56, 0.58, 0.1, 20, '#cfc8ba', 0.85, '#dcd6ca');
  // 刻好的棋盤和棋子
  for (let i = -3; i <= 3; i += 1) { o.paint.box(i * 0.09, 0.742, 0, 0.012, 0.004, 0.6, { color: '#7a7468' }); o.paint.box(0, 0.742, i * 0.09, 0.6, 0.004, 0.012, { color: '#7a7468' }); }
  for (const [x, z, c] of [[-0.18, 0.18, '#a8281e'], [0.09, 0.09, '#1f1a18'], [0, -0.18, '#a8281e'], [0.27, -0.09, '#1f1a18'], [-0.09, -0.09, '#1f1a18'], [0.18, 0.27, '#a8281e']] as const) o.paint.cyl(x, 0.744, z, 0.036, 0.034, 0.02, 9, '#e2c08a', 1, c);
}
export function stoneStool(o: Old): void {
  o.stone.cyl(0, 0, 0, 0.17, 0.22, 0.2, 12, '#b8b0a2', 0.75);
  o.stone.cyl(0, 0.2, 0, 0.22, 0.18, 0.2, 12, '#c4bcae', 1, '#dcd6ca');
}

// ═══ 天后宮三川殿（正面朝 +z，中心在 x = 0）═══
export function temple(o: Old, half: number, r: Rand): void {
  const g = o.paint;
  const W = half * 2;
  const stone = '#d6d0c4';
  // 台基、台階
  o.stone.box(0, 0.24, -3.4, W + 0.8, 0.5, 9.4, { color: stone, ao: 0.8, noBottom: true });
  for (let k = 0; k < 3; k += 1) o.stone.box(0, 0.08 + k * 0.13, 2.1 - k * 0.32, 8 - k * 0.1, 0.17, 0.7, { color: k % 2 ? '#c8c1b3' : stone, ao: 0.85 });
  // 中間的御路石雕
  o.sub(0, 0.3, 1.86, 0, -0.42, 0, () => { o.stone.box(0, 0, 0, 1.6, 0.1, 1, { color: '#bdb6a8' }); for (let i = 0; i < 14; i += 1) g.box(Math.sin(i * 0.9) * 0.45, 0.07, -0.42 + i * 0.064, 0.2, 0.06, 0.09, { color: i % 2 ? '#e8e2d4' : '#cfc8b8' }); });
  const F = 0.49;
  const [bay, wall] = [3.9, -2.5];
  // 後牆：石雕的堵、門、窗
  o.stone.box(0, F + 2.2, wall - 0.3, W, 4.4, 0.6, { color: '#c9c2b4', ao: 0.7 });
  o.stone.box(0, F + 0.5, wall + 0.04, W, 1, 0.2, { color: '#b4ad9f', ao: 0.8 });
  const doors = (x: number, w: number, h: number, a: string, b: string) => {
    o.stone.box(x, F + h / 2, wall + 0.08, w + 0.5, h + 0.24, 0.24, { color: '#a8a194' });
    for (const s of [-1, 1]) o.sub(x + s * (w / 4), F + h / 2, wall + 0.23, 0, 0, 0, () => { o.pic.quad([[-w / 4, -h / 2, 0], [w / 4, -h / 2, 0], [w / 4, h / 2, 0], [-w / 4, h / 2, 0]], picUv(s < 0 ? a : b), ['#ffffff'], [1]); });
    o.wood.box(x, F + h + 0.2, wall + 0.26, w + 0.6, 0.22, 0.2, { color: '#7a1c14' });
    for (const s of [-1, 1]) { o.stone.cyl(x + s * (w / 2 + 0.24), F, wall + 0.55, 0.2, 0.18, 0.22, 10, '#c0b9ab'); o.sub(x + s * (w / 2 + 0.24), F + 0.46, wall + 0.55, 0, 0, Math.PI / 2, () => { o.stone.cyl(0, -0.09, 0, 0.25, 0.25, 0.18, 14, '#b0a99b', 1, '#d8d2c6'); }); }
  };
  // 中門開著：看得到裡面的燭火
  o.window(0, F + 1.6, wall + 0.22, 2.3, 3.2, 5);
  o.stone.box(0, F + 3.36, wall + 0.1, 3, 0.3, 0.28, { color: '#a8a194' });
  for (const s of [-1, 1]) { o.stone.box(s * 1.32, F + 1.6, wall + 0.1, 0.3, 3.3, 0.28, { color: '#a8a194' }); o.sub(s * 1.15, F + 1.6, wall + 0.3, s * 1.05, 0, 0, () => { o.pic.quad([[s > 0 ? -1.1 : 0, -1.6, 0.03], [s > 0 ? 0 : 1.1, -1.6, 0.03], [s > 0 ? 0 : 1.1, 1.6, 0.03], [s > 0 ? -1.1 : 0, 1.6, 0.03]], picUv(s < 0 ? 'god0' : 'god1'), ['#ffffff'], [1]); o.wood.box(s > 0 ? -0.55 : 0.55, 0, 0, 1.12, 3.2, 0.05, { color: '#8a1f16' }); }); }
  for (const s of [-1, 1]) {
    doors(s * 6.2, 1.9, 2.7, s < 0 ? 'god2' : 'god0', s < 0 ? 'god3' : 'god1');
    // 龍虎堵、八角窗
    for (const x of [2.75, 8.6]) { o.stone.box(s * x, F + 2.1, wall + 0.1, 1.4, 1.7, 0.2, { color: '#e0dacd' }); o.sub(s * x, F + 2.1, wall + 0.22, 0, Math.PI / 2, 0, () => { o.stone.cyl(0, 0, 0, 0.55, 0.52, 0.1, 8, '#a49d90', 1, '#4a4038'); }); for (let i = 0; i < 9; i += 1) g.box(s * x + Math.sin(i * 1.7) * 0.36, F + 2.1 + Math.cos(i * 1.7) * 0.36, wall + 0.34, 0.14, 0.12, 0.08, { color: pick(['#c8c0b0', '#f0ebe0', '#d8a83c'], r()) }); }
    o.brick.box(s * (half - 0.25), F + 2.1, -1.2, 0.55, 4.2, 2.8, { color: '#dcaca0', ao: 0.75 });
    o.stone.box(s * (half - 0.25), F + 1.9, 0.24, 0.62, 3.8, 0.12, { color: '#d8d2c6' });
    g.box(s * (half - 0.25), F + 2.5, 0.33, 0.4, 0.9, 0.06, { color: '#3a7a9a' });
    g.box(s * (half - 0.25), F + 2.5, 0.37, 0.2, 0.5, 0.05, { color: '#f0b03a' });
  }
  // 龍柱：龍繞著石柱往上盤
  for (const x of [-bay + 0.35, bay - 0.35]) {
    o.stone.cyl(x, F, -0.05, 0.42, 0.36, 0.3, 12, '#b4ad9f', 0.8, '#cfc8ba');
    o.stone.cyl(x, F + 0.3, -0.05, 0.25, 0.24, 3.55, 12, '#c4bdb0', 0.85);
    const s = Math.sign(x);
    for (let i = 0; i < 66; i += 1) {
      const u = i / 65;
      const a = u * 13 * s;
      const rad = 0.3 + 0.03 * Math.sin(i * 0.9);
      const k = 0.17 * (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.3 + 0.12) * Math.PI * 0.75));
      o.sub(x + Math.sin(a) * rad, F + 0.5 + u * 3.1, -0.05 + Math.cos(a) * rad, a, 0, s * 0.4, () => { o.stone.box(0, 0, 0, 0.2, k, k, { color: i % 3 ? '#e2dccf' : '#cfc8ba' }); if (i % 3 === 0) o.stone.box(0, k * 0.5, k * 0.45, 0.06, 0.08, 0.08, { color: '#f2ede2' }); });
    }
    // 龍頭
    const a = 13 * s;
    o.sub(x + Math.sin(a) * 0.4, F + 3.6, -0.05 + Math.cos(a) * 0.4, a, 0.3, 0, () => { o.stone.box(0, 0, 0.05, 0.3, 0.24, 0.32, { color: '#efeadf' }); o.stone.box(0, -0.05, 0.25, 0.2, 0.12, 0.16, { color: '#e2dccf' }); for (const e of [-1, 1]) { o.stone.box(e * 0.11, 0.18, -0.06, 0.05, 0.2, 0.05, { color: '#efeadf' }); g.box(e * 0.09, 0.08, 0.21, 0.05, 0.05, 0.03, { color: '#241a16' }); } });
  }
  for (const x of [-half + 0.6, half - 0.6]) o.stone.cyl(x, F, -0.05, 0.22, 0.21, 3.75, 10, '#c4bdb0', 0.85);
  // 彩繪的樑枋、斗栱、吊筒
  const beam = (x0: number, x1: number, y: number, z: number, h: number) => {
    o.wood.box((x0 + x1) / 2, y, z, x1 - x0, h, 0.26, { color: '#8a1f16', along: true });
    const n = Math.round((x1 - x0) / 0.62);
    for (let i = 0; i < n; i += 1) { const x = x0 + ((i + 0.5) / n) * (x1 - x0); const c = ['#1f7a6a', '#2a58a8', '#1f7a6a', '#c8902c'][i % 4]!; g.box(x, y, z + 0.14, ((x1 - x0) / n) * 0.86, h * 0.72, 0.03, { color: c }); g.box(x, y, z + 0.16, 0.18, h * 0.42, 0.02, { color: '#ffe6a0' }); }
  };
  beam(-bay, bay, F + 4.05, -0.05, 0.46);
  for (const s of [-1, 1]) beam(s < 0 ? -half + 0.3 : bay, s < 0 ? -bay : half - 0.3, F + 3.6, -0.05, 0.4);
  const brackets = (x0: number, x1: number, y: number) => { for (let x = x0 + 0.35; x < x1; x += 0.74) { for (let k = 0; k < 3; k += 1) g.box(x, y + k * 0.15, 0.08 + k * 0.17, 0.3 + k * 0.06, 0.1, 0.3, { color: ['#1f7a6a', '#c8302a', '#e8b03a'][k]! }); } };
  brackets(-bay, bay, F + 4.36);
  for (const s of [-1, 1]) brackets(s < 0 ? -half : bay, s < 0 ? -bay : half, F + 3.88);
  for (const x of [-half + 1.4, -bay - 0.7, -bay + 1.2, bay - 1.2, bay + 0.7, half - 1.4]) { g.cyl(x, F + 3.2, 0.62, 0.05, 0.13, 0.18, 8, '#e8b03a'); g.cyl(x, F + 3.38, 0.62, 0.13, 0.1, 0.28, 8, '#c8302a'); }
  o.picture('temple', 0, F + 3.86, 0.62, 2.9);
  // 屋頂：兩邊低、中間高，屋簷和屋脊都往兩端翹
  for (const s of [-1, 1]) {
    const f = { w: half - bay + 1.1, x: s * ((half + bay) / 2 + 0.2), z1: -2.6, y1: F + 6.5, lift: 0.34 };
    slope(o, { ...f, z0: 1.5, y0: F + 4.25, m: 4 });
    eaveTiles(o, { ...f, z0: 1.5, y0: F + 4.25 });
    slope(o, { ...f, z0: -6.8, y0: F + 4.25, m: 1 });
    ridge(o, { w: f.w - 0.2, x: f.x, y: F + 6.45, z: -2.6, h: 0.5, lift: 0.34, tail: 1.15, flowers: r });
    // 垂脊
    for (const e of [-1, 1]) for (let k = 0; k < 7; k += 1) { const u = (k + 0.5) / 7; g.box(f.x + e * (f.w / 2 - 0.12), F + 4.25 + 2.25 * (0.72 * u + 0.28 * u * u) + 0.34 + 0.14, 1.5 - 4.1 * u, 0.2, 0.22, 0.66, { color: k % 2 ? '#e8dcc2' : '#dccfae' }); }
    o.brick.box(f.x, F + 5, -2.7, f.w - 1, 2.6, 0.6, { color: '#dcaca0' });
  }
  const mid = { w: bay * 2 + 1.3, z1: -2.6, y1: F + 8, lift: 0.42 };
  slope(o, { ...mid, z0: 1.75, y0: F + 5.2, m: 5 });
  eaveTiles(o, { ...mid, z0: 1.75, y0: F + 5.2 });
  slope(o, { ...mid, z0: -7, y0: F + 5.2, m: 1 });
  ridge(o, { w: mid.w - 0.2, y: F + 7.95, z: -2.6, h: 0.62, lift: 0.42, tail: 1.5, flowers: r });
  for (const e of [-1, 1]) for (let k = 0; k < 8; k += 1) { const u = (k + 0.5) / 8; g.box(e * (mid.w / 2 - 0.14), F + 5.2 + 2.8 * (0.72 * u + 0.28 * u * u) + 0.42 + 0.16, 1.75 - 4.35 * u, 0.24, 0.26, 0.64, { color: k % 2 ? '#e8dcc2' : '#dccfae' }); }
  // 垂脊尾端的小人物
  for (const [x, y, z] of [[-mid.w / 2 + 0.14, F + 6.1, 1.5], [mid.w / 2 - 0.14, F + 6.1, 1.5], [-half - 0.3, F + 5.1, 1.2], [half + 0.3, F + 5.1, 1.2]] as const) { g.cyl(x, y - 0.1, z, 0.13, 0.08, 0.34, 7, pick(['#e0402c', '#3a7ad0', '#2f8f5a'], r())); g.cyl(x, y + 0.24, z, 0.08, 0.07, 0.14, 7, '#f6d2a8', 1, '#241a16'); g.box(x, y + 0.42, z, 0.18, 0.07, 0.12, { color: '#e8b03a' }); }
  // 雙龍搶珠
  const base = F + 8.75;
  g.cyl(0, base - 0.1, -2.6, 0.3, 0.2, 0.3, 8, '#3a7ad0');
  g.cyl(0, base + 0.18, -2.6, 0.17, 0.25, 0.18, 10, '#ff5a2a'); g.cyl(0, base + 0.36, -2.6, 0.25, 0.12, 0.2, 10, '#ff7a3a', 1, '#ffd86a');
  for (let i = 0; i < 7; i += 1) o.sub(0, base + 0.36, -2.6, 0, 0, (i / 6 - 0.5) * 3.4, () => { g.box(0, 0.42, 0, 0.1, 0.32, 0.07, { color: i % 2 ? '#ffb03a' : '#ff6a2a' }); });
  for (const s of [-1, 1]) dragon(o, s, base, r);
  // 後殿的屋頂從後面露出來
  slope(o, { w: 17, z0: -7.6, z1: -11.4, y0: F + 6.4, y1: F + 10, lift: 0.6, m: 3, tone: '#f4e4dc' });
  ridge(o, { w: 16.8, y: F + 9.95, z: -11.4, h: 0.6, lift: 0.6, tail: 1.8, flowers: r });
  o.stone.box(0, F + 3.4, -11.4, 16, 6.8, 6, { color: '#c8b8a0', noBottom: true });
  // 燈籠：大的兩顆、屋簷下一整排
  for (const s of [-1, 1]) o.lantern(s * 2.15, F + 3.05, 0.75, 2.3);
  for (const x of [-3.7, -2.75, 2.75, 3.7]) o.lantern(x, F + 4.62, 1.5, 1.15, Math.abs(x) < 3 ? '#ffc83a' : '#e8301c');
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) o.lantern(s * (bay + 1 + i * 1.12), F + 3.78, 1.28, 1.05, i % 2 ? '#e8301c' : '#ffc83a');
}
// 剪黏的龍：身體波浪一樣，頭朝中間的火珠
function dragon(o: Old, s: number, base: number, r: Rand): void {
  const g = o.paint;
  const N = 40;
  const X = (u: number) => s * (0.85 + u * 3.1);
  const Y = (u: number) => base + 0.42 + Math.sin(u * 9.5 + 0.4) * 0.26 * (0.5 + u * 0.7) + (u > 0.8 ? (u - 0.8) * 2.4 : 0);
  for (let i = 0; i < N; i += 1) {
    const u = i / (N - 1);
    const k = 0.27 * (1 - 0.72 * u) + 0.03;
    const a = Math.atan2(Y(u + 0.02) - Y(u - 0.02), X(u + 0.02) - X(u - 0.02));
    o.sub(X(u), Y(u), -2.6, 0, 0, a, () => {
      g.box(0, 0, 0, 0.13, k, k, { color: ['#2a9a6a', '#1f8060', '#3ab080'][i % 3]!, top: '#48c090' });
      g.box(0, -k * 0.36, 0, 0.135, k * 0.4, k * 0.8, { color: '#f0d070' });
      if (i % 2 === 0) g.box(0, k * 0.5 + 0.05, 0, 0.07, 0.13, 0.04, { color: i % 4 ? '#f0a02c' : '#e8482c' });
    });
  }
  for (const u of [0.22, 0.62]) for (const e of [-1, 1]) { g.box(X(u), Y(u) - 0.24, -2.6 + e * 0.16, 0.09, 0.3, 0.08, { color: '#1f8060' }); g.box(X(u) - s * 0.08, Y(u) - 0.4, -2.6 + e * 0.18, 0.22, 0.07, 0.12, { color: '#f0d070' }); }
  // 頭、角、鬚、尾巴
  o.sub(X(-0.04), Y(0) + 0.12, -2.6, 0, 0, 0, () => {
    g.box(0, 0, 0, 0.34, 0.3, 0.32, { color: '#2a9a6a' }); g.box(-s * 0.24, -0.05, 0, 0.24, 0.15, 0.24, { color: '#3ab080' }); g.box(-s * 0.2, -0.17, 0, 0.26, 0.06, 0.2, { color: '#e8482c' });
    for (const e of [-1, 1]) { g.box(-s * 0.08, 0.07, e * 0.17, 0.08, 0.08, 0.03, { color: '#ffffff' }); g.box(-s * 0.1, 0.07, e * 0.185, 0.04, 0.05, 0.02, { color: '#1a1210' }); o.sub(s * 0.1, 0.24, e * 0.1, 0, 0, -s * 0.7, () => { g.box(0, 0.08, 0, 0.05, 0.28, 0.05, { color: '#f0d070' }); }); g.box(-s * 0.36, 0.06, e * 0.16, 0.26, 0.03, 0.03, { color: '#f0a02c' }); }
    for (let i = 0; i < 4; i += 1) g.box(s * (0.16 + i * 0.05), 0.16 - i * 0.1, 0, 0.12, 0.1, 0.36 - i * 0.05, { color: pick(['#f0a02c', '#e8482c'], r()) });
  });
  for (let i = 0; i < 4; i += 1) o.sub(X(1.02), Y(1) + 0.05, -2.6, 0, 0, -s * (0.1 + i * 0.35), () => { g.box(0, 0.18, 0, 0.07, 0.36, 0.05, { color: i % 2 ? '#e8482c' : '#f0a02c' }); });
}
// 石獅（正面朝 +z）
export function stoneLion(o: Old, flip: 1 | -1): void {
  const g = o.stone;
  g.box(0, 0.3, 0, 0.95, 0.6, 1.15, { color: '#b8b1a3', ao: 0.8 });
  g.box(0, 0.63, 0, 1.05, 0.1, 1.25, { color: '#d0c9bb' });
  const c = '#c9c3b6';
  g.box(0, 0.98, -0.18, 0.56, 0.6, 0.62, { color: c, ao: 0.8 });
  g.box(0, 1.2, 0.12, 0.5, 0.5, 0.36, { color: '#d4cec2' });
  for (const s of [-1, 1]) { g.box(s * 0.18, 0.88, 0.32, 0.16, 0.44, 0.17, { color: c }); g.box(s * 0.18, 0.72, 0.42, 0.2, 0.1, 0.26, { color: '#dcd6ca' }); g.box(s * 0.29, 0.8, -0.26, 0.16, 0.26, 0.4, { color: c }); }
  o.sub(0, 1.62, 0.2, flip * 0.35, 0, 0, () => {
    g.box(0, 0, 0, 0.56, 0.5, 0.48, { color: '#d8d2c6' });
    for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2; g.box(Math.sin(a) * 0.32, Math.cos(a) * 0.3, -0.04, 0.18, 0.18, 0.4, { color: i % 2 ? '#bdb6a8' : '#cbc4b6' }); }
    g.box(0, -0.1, 0.3, 0.34, 0.2, 0.18, { color: '#e2ddd2' }); g.box(0, -0.2, 0.33, 0.26, 0.07, 0.14, { color: '#8a2f22' }); g.box(0, 0.02, 0.38, 0.12, 0.08, 0.06, { color: '#b0a99b' });
    for (const s of [-1, 1]) { g.box(s * 0.13, 0.11, 0.25, 0.1, 0.09, 0.05, { color: '#3a342e' }); g.box(s * 0.13, 0.18, 0.26, 0.14, 0.05, 0.07, { color: '#e8e3d8' }); }
  });
  if (flip > 0) { g.cyl(0.18, 0.7, 0.46, 0.12, 0.15, 0.1, 10, '#d8a83c'); g.cyl(0.18, 0.8, 0.46, 0.15, 0.08, 0.1, 10, '#d8a83c', 1, '#d8a83c'); }
  o.paint.box(0, 1.28, 0.36, 0.42, 0.12, 0.04, { color: '#d8302a' });
}
// 天公爐：三隻腳的銅爐，上面兩層小屋頂，插滿香
export function burner(o: Old, r: Rand): void {
  const g = o.paint;
  o.stone.cyl(0, 0, 0, 1.15, 1.1, 0.2, 14, '#c4bcae', 0.8, '#d6cfc2');
  for (let i = 0; i < 3; i += 1) { const a = (i / 3) * Math.PI * 2 + 0.5; g.cyl(Math.sin(a) * 0.5, 0.2, Math.cos(a) * 0.5, 0.07, 0.12, 0.45, 8, '#a87428', 0.7); }
  g.cyl(0, 0.6, 0, 0.5, 0.74, 0.2, 16, '#b8842e', 0.7); g.cyl(0, 0.8, 0, 0.74, 0.72, 0.36, 16, '#c8943a'); g.cyl(0, 1.16, 0, 0.8, 0.8, 0.08, 16, '#e0b050', 1, '#8a8074');
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; g.box(Math.sin(a) * 0.74, 0.98, Math.cos(a) * 0.74, 0.12, 0.16, 0.12, { color: i % 2 ? '#f0c860' : '#a86a24' }); }
  for (const s of [-1, 1]) { g.box(s * 0.84, 1.3, 0, 0.08, 0.44, 0.24, { color: '#e0b050' }); g.box(s * 0.9, 1.52, 0, 0.16, 0.1, 0.24, { color: '#e0b050' }); }
  // 香
  for (let i = 0; i < 34; i += 1) { const [a, q] = [r() * 7, Math.sqrt(r()) * 0.6]; const h = 0.3 + r() * 0.24; const [x, z] = [Math.sin(a) * q, Math.cos(a) * q]; g.box(x, 1.22 + h / 2, z, 0.018, h, 0.018, { color: '#c8342a' }); o.lamp.box(x, 1.23 + h, z, 0.026, 0.026, 0.026, { color: '#ff9a4a' }); }
}
// 金爐：一座小小的塔
export function furnace(o: Old): void {
  const C = ['#c8583c', '#e8dcc2', '#c8583c'];
  o.stone.cyl(0, 0, 0, 1.15, 1.1, 0.35, 8, GRANITE, 0.8, '#d8d2c6');
  let y = 0.35;
  [0.92, 0.72, 0.52].forEach((R, i) => {
    const h = 1.25 - i * 0.22;
    o.brick.cyl(0, y, 0, R, R, h, 8, '#dcaca0', 0.8);
    for (let k = 0; k < 8; k += 1) { const a = ((k + 0.5) / 8) * Math.PI * 2; o.sub(Math.sin(a) * R * 0.94, y + h * 0.5, Math.cos(a) * R * 0.94, a, 0, 0, () => { o.paint.box(0, 0, 0, R * 0.42, h * 0.5, 0.05, { color: i === 0 && k === 7 ? '#2a1a14' : ['#2f8a72', '#e8b03a', '#3a68b8'][k % 3]! }); }); }
    y += h;
    o.roof.cyl(0, y, 0, R + 0.42, R * 0.72, 0.36, 8, '#ffffff', 0.9);
    o.paint.cyl(0, y - 0.04, 0, R + 0.44, R + 0.44, 0.06, 8, C[i]!);
    for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; o.paint.box(Math.sin(a) * (R + 0.46), y + 0.08, Math.cos(a) * (R + 0.46), 0.09, 0.2, 0.09, { color: '#e8b03a' }); }
    y += 0.34;
  });
  o.paint.cyl(0, y, 0, 0.12, 0.2, 0.2, 8, '#2f8a72'); o.paint.cyl(0, y + 0.2, 0, 0.2, 0.02, 0.4, 8, '#e8b03a');
}

// ═══ 進香旗：竹竿和布；布從竿子往風吹的方向飄 ═══
export function banner(o: Old, key: string, wind: readonly [number, number], H = 4.6): void {
  o.wood.cyl(0, 0, 0, 0.05, 0.035, H, 7, '#c8a45c');
  o.paint.cyl(0, H, 0, 0.07, 0.01, 0.22, 6, '#e8b03a');
  o.stone.box(0, 0.12, 0, 0.42, 0.26, 0.42, { color: '#b8b1a3' });
  const at = o.world(0, 0, 0);
  const uv = picUv(key);
  const [u0, u1, v0, v1] = [uv[0]![0], uv[1]![0], uv[0]![1], uv[2]![1]];
  const [w, h] = [0.98, 3.3];
  const N = 8;
  for (let i = 0; i < N; i += 1) {
    const [a, b] = [i / N, (i + 1) / N];
    const p = (t: number, y: number): V3 => [at.x + wind[0] * t * w, at.y + H - 0.2 - y, at.z + wind[1] * t * w];
const at0 = (t: number) => u0 + (u1 - u0) * t;
    o.cloth.quad([p(a, h), p(b, h), p(b, 0), p(a, 0)], [[at0(a), v0], [at0(b), v0], [at0(b), v1], [at0(a), v1]], ['#ffffff'], [1], [wind[1], 0.2, -wind[0]], true);
    // 背面：字也要是正的
    o.cloth.quad([p(b, h), p(a, h), p(a, 0), p(b, 0)], [[at0(1 - b), v0], [at0(1 - a), v0], [at0(1 - a), v1], [at0(1 - b), v1]], ['#ffffff'], [1], [-wind[1], 0.2, wind[0]], true);
    o.free.push(a, b, b, a, b, a, a, b);
  }
}
// 布的材質：離竿子越遠飄得越厲害（從 uv 反推不出來，用位置算：沿著風的方向）
export function clothMaterial(kit: Kit, map: Texture, wind: readonly [number, number]): MeshLambertMaterial {
  const m = kit.lambert(map, { alphaTest: 0.5, side: FrontSide, emissive: new Color('#ffffff'), emissiveMap: map });
  m.emissiveIntensity = 0.12;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `uniform float uTime; attribute float aFree;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float w = aFree; float q = uTime * 7. - w * 5.5 + position.y * .9 + position.x * 1.7;
        float gust = .7 + .3 * sin(uTime * .7 + position.x * .3);
        transformed.x += ${(-wind[1]).toFixed(3)} * sin(q) * .2 * w * gust; transformed.z += ${wind[0].toFixed(3)} * sin(q) * .2 * w * gust; transformed.y += (cos(q * .7) * .07 - .1 * (1. - gust)) * w; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  };
  m.customProgramCacheKey = () => 'jiuqu-cloth';
  return m;
}
export function clothGeometry(o: Old): BufferGeometry {
  const b = o.cloth.build();
  b.setAttribute('aFree', new Float32BufferAttribute(o.free, 1));
  return b;
}

// ═══ 燈籠：圓鼓鼓的紙燈籠，風一吹就晃；晚上自己亮 ═══
export function lanternMesh(kit: Kit, list: readonly { x: number; y: number; z: number; k: number; c: string }[]): { glow: { value: number }; meshes: InstancedMesh[] } {
  const g = new Geo();
  const R = [0.085, 0.16, 0.19, 0.19, 0.16, 0.085];
  for (let i = 0; i < 5; i += 1) g.cyl(0, -0.17 + i * 0.066, 0, R[i]!, R[i + 1]!, 0.066, 12, ['#d8d8d8', '#f2f2f2', '#ffffff', '#f2f2f2', '#dedede'][i]!);
  // 骨架的細線
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; g.box(Math.sin(a) * 0.186, -0.005, Math.cos(a) * 0.186, 0.012, 0.17, 0.012, { color: '#b8a890' }); }
  const cap = new Geo();
  cap.cyl(0, 0.155, 0, 0.1, 0.085, 0.04, 9, '#2a1c14', 1, '#2a1c14');
  cap.cyl(0, -0.205, 0, 0.085, 0.1, 0.04, 9, '#2a1c14');
  cap.box(0, 0.26, 0, 0.012, 0.16, 0.012, { color: '#2a1c14' });
  cap.box(0, -0.3, 0, 0.035, 0.18, 0.035, { color: '#f0b83c' });
  cap.box(0, -0.4, 0, 0.055, 0.05, 0.055, { color: '#f0b83c' });
  const glow = { value: 0.2 };
  const swing = (sh: { uniforms: Record<string, { value: unknown }>; vertexShader: string }) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = instanceMatrix[3].xyz; float gale = 1. - smoothstep(12., 17., o.x) ; gale = max(gale, .28);
        float a = (sin(uTime * 1.5 + o.x * 1.7 + o.z * 1.1) * .16 - .1) * gale; float b = sin(uTime * 1.2 + o.z * 1.9 + o.x) * .12 * gale; float d = .34 - position.y;
        transformed.x += a * d; transformed.z -= b * d; }`);
  };
  const paper = kit.keep(new MeshLambertMaterial({ vertexColors: true }));
  paper.onBeforeCompile = (sh) => {
    swing(sh);
    sh.uniforms.uGlow = glow;
    sh.fragmentShader = `uniform float uGlow;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * uGlow;');
  };
  paper.customProgramCacheKey = () => 'jiuqu-paper';
  const dark = kit.keep(new MeshLambertMaterial({ vertexColors: true }));
  dark.onBeforeCompile = swing;
  dark.customProgramCacheKey = () => 'jiuqu-cap';
  const o = new Object3D();
  const c = new Color();
  const meshes = ([[g, paper], [cap, dark]] as const).map(([q, m], i) => {
    const mesh = kit.keep(new InstancedMesh(kit.keep(q.build()), m, list.length));
    list.forEach((l, n) => { o.position.set(l.x, l.y, l.z); o.scale.setScalar(l.k); o.rotation.set(0, n * 1.3, 0); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); if (!i) mesh.setColorAt(n, c.set(l.c)); });
    mesh.frustumCulled = false;
    mesh.userData.ghost = true;
    mesh.castShadow = !i;
    kit.scene.add(mesh);
    return mesh;
  });
  return { glow, meshes };
}

// ═══ 三輪車：前面一輪、後面兩輪，後座兩人份，車篷收在後面（車頭朝 +z）═══
export function pedicab(): { frame: Geo; wood: Geo; lamp: Geo; wheel: Geo; seat: V3; saddle: V3; wheels: V3[]; bulb: V3 } {
  const [f, w, l, q] = [new Geo(), new Geo(1.3), new Geo(), new Geo()];
  const RED = '#c42e22';
  const STEEL = '#8a929c';
  const rod = (g: Geo, a: V3, b: V3, r: number, c: string) => { const m = g.m.clone(); const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length(); d.normalize(); g.at(a[0], a[1], a[2], Math.atan2(d.x, d.z), Math.acos(Math.min(1, Math.max(-1, d.y)))); g.cyl(0, 0, 0, r, r, len, 7, c); g.m.copy(m); };
  // 後座：木箱、椅墊、椅背、扶手
  w.box(0, 0.5, -0.42, 1.12, 0.12, 0.86, { color: '#7a4a2c', along: true });
  f.box(0, 0.6, -0.4, 1.06, 0.12, 0.62, { color: '#a8281e', top: '#d8483a' });
  f.box(0, 0.88, -0.74, 1.06, 0.5, 0.12, { color: '#a8281e' });
  for (let i = 0; i < 5; i += 1) f.box(-0.42 + i * 0.21, 0.92, -0.675, 0.04, 0.04, 0.02, { color: '#f2c860' });
  f.box(0, 0.36, 0.12, 1, 0.05, 0.42, { color: '#5a4030', top: '#8a6a4a' });
  for (const s of [-1, 1]) {
    f.box(s * 0.57, 0.76, -0.42, 0.06, 0.4, 0.8, { color: RED });
    f.box(s * 0.57, 0.97, -0.42, 0.08, 0.04, 0.84, { color: '#f2c860' });
    f.box(s * 0.57, 0.72, -0.42, 0.075, 0.16, 0.3, { color: '#f2c860' });
    // 輪蓋
    for (let i = 0; i < 6; i += 1) { const a = -0.3 + (i / 5) * 2.4; const m = f.m.clone(); f.at(s * 0.7, 0.4 + Math.sin(a) * 0.46, -0.42 + Math.cos(a) * 0.46, 0, -a + Math.PI / 2); f.box(0, 0, 0, 0.13, 0.03, 0.24, { color: '#2a5a8a' }); f.m.copy(m); }
  }
  // 收起來的車篷：一摺一摺在椅背後面
  for (let i = 0; i < 4; i += 1) { f.box(0, 1.1 + i * 0.045, -0.86 - i * 0.05, 1.16, 0.09, 0.2, { color: i % 2 ? '#e8d8b0' : '#1f6a5a' }); }
  // 車架、把手、坐墊、鏈條
  rod(f, [0, 0.45, -0.1], [0, 0.5, 0.62], 0.035, RED);
  rod(f, [0, 0.5, 0.62], [0, 0.9, 0.55], 0.03, STEEL);
  rod(f, [0, 0.52, 0.62], [0, 0.9, 1.22], 0.035, RED);
  rod(f, [0, 0.42, 0.7], [0, 0.42, 1.12], 0.03, RED);
  rod(f, [0, 0.84, 0.62], [0, 0.92, 1.2], 0.03, RED);
  for (const s of [-1, 1]) rod(f, [s * 0.07, 0.36, 1.42], [s * 0.05, 0.98, 1.2], 0.022, STEEL);
  rod(f, [0, 0.96, 1.2], [0, 1.16, 1.12], 0.024, STEEL);
  rod(f, [-0.32, 1.16, 1.02], [0.32, 1.16, 1.02], 0.02, STEEL);
  for (const s of [-1, 1]) f.box(s * 0.3, 1.16, 1, 0.12, 0.05, 0.05, { color: '#241c1a' });
  f.box(0, 0.93, 0.54, 0.24, 0.07, 0.3, { color: '#3a2a22' });
  for (let i = 0; i < 5; i += 1) { const a = 0.2 + (i / 4) * 2; const m = f.m.clone(); f.at(0, 0.36 + Math.sin(a) * 0.42, 1.42 + Math.cos(a) * 0.42, 0, -a + Math.PI / 2); f.box(0, 0, 0, 0.1, 0.025, 0.24, { color: '#2a5a8a' }); f.m.copy(m); }
  // 車燈
  f.box(0, 0.98, 1.36, 0.14, 0.14, 0.1, { color: STEEL });
  l.box(0, 0.98, 1.42, 0.1, 0.1, 0.03, { color: '#ffffff' });
  // 輪子：輪胎、輪圈、輻條（轉軸在 x）
  const n = 18;
  for (let i = 0; i < n; i += 1) { const a = ((i + 0.5) / n) * Math.PI * 2; q.at(0, Math.sin(a) * 0.355, Math.cos(a) * 0.355, 0, -a + Math.PI / 2); q.box(0, 0, 0, 0.055, 0.045, 0.128, { color: '#2a2826' }); q.box(0, -0.03, 0, 0.04, 0.02, 0.118, { color: '#c8ced6' }); }
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; q.at(0, Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0, -a); q.box(0, 0, 0, 0.012, 0.012, 0.33, { color: '#b8c0c8' }); }
  q.at(0, 0, 0, 0, 0, Math.PI / 2);
  q.cyl(0, -0.06, 0, 0.05, 0.05, 0.12, 8, '#8a929c', 1, '#8a929c');
  return { frame: f, wood: w, lamp: l, wheel: q, seat: [0, 0.68, -0.36], saddle: [0, 0.98, 0.52], wheels: [[-0.7, 0.38, -0.42], [0.7, 0.38, -0.42], [0, 0.38, 1.42]], bulb: [0, 0.98, 1.6] };
}
