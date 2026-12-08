// 農曆新年活動（台灣時間，除夕前 7 天 ～ 元宵節）：主地圖台北車站前右邊草坪一組春節擺設（生肖、燈籠架＋春聯）、
// 站前路燈各掛一顆紅燈籠，幾張華人城市地圖各掛一串燈籠（CityDef.lunarSpot）。
// 活動期間專注滿 25 分鐘拿「新春限定章」（id = lunarYYYY，跟聖誕一樣不算進一般章數）；第一次打開網站發 88 枚專注幣紅包。
// 日期查表寫死（農曆沒辦法簡單算），表外的年份不辦。全部用時間算，不加伺服器狀態。

import { eventNow } from '../eventClock';
import { px } from './pixelUtil';

export type Zodiac = 'goat' | 'monkey' | 'rooster';

// 春節（正月初一）、元宵（正月十五）：月份 1 起算
const TABLE: Record<number, { newYear: [number, number]; lantern: [number, number]; zodiac: Zodiac }> = {
  2027: { newYear: [2, 6], lantern: [2, 20], zodiac: 'goat' },
  2028: { newYear: [1, 26], lantern: [2, 9], zodiac: 'monkey' },
  2029: { newYear: [2, 13], lantern: [2, 27], zodiac: 'rooster' },
};

export const LUNAR_STAMP_MIN = 25;
export const LUNAR_GIFT_COINS = 88;

function taiwanDate(now: Date): Date {
  return new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60_000);
}

export interface LunarSeason {
  year: number;
  zodiac: Zodiac;
}

// 現在是不是活動期間：除夕前 7 天（= 初一前 8 天）00:00 ～ 元宵當天 23:59（台灣時間）
export function lunarSeason(now = eventNow()): LunarSeason | null {
  const tw = taiwanDate(now);
  const year = tw.getFullYear();
  const row = TABLE[year];
  if (!row) return null;
  const day = Date.UTC(year, tw.getMonth(), tw.getDate());
  const start = Date.UTC(year, row.newYear[0] - 1, row.newYear[1] - 8);
  const end = Date.UTC(year, row.lantern[0] - 1, row.lantern[1]);
  return day >= start && day <= end ? { year, zodiac: row.zodiac } : null;
}

export function isLunarSeason(now = eventNow()): boolean {
  return lunarSeason(now) !== null;
}

// 今年的限定章 id（存進 PlayerPrefs.stamps；id 只能英數）
export function lunarEventId(now = eventNow()): string {
  return `lunar${taiwanDate(now).getFullYear()}`;
}

// ── 畫法（世界座標 px）──

// 一顆紅燈籠：cx 中心、top 是掛繩的頂端；s = 1 小、2 大；晚上燈籠本身亮（光暈由場景的燈光層畫）
export function drawLantern(c: CanvasRenderingContext2D, cx: number, top: number, s: 1 | 2, seconds: number, night: boolean): void {
  const u = s;
  // 輕輕晃
  const sway = Math.round(Math.sin(seconds * 1.6 + cx * 0.37) * 0.6 * u);
  const x = Math.round(cx) + sway;
  px(c, '#5a3a22', x, top, 1, 2 * u);
  const y = top + 2 * u;
  // 上蓋
  px(c, '#e0b23a', x - 2 * u, y, 5 * u, u);
  // 燈籠身：圓圓的（三段寬度）
  const body = night ? '#ff5a3c' : '#d9342b';
  const lite = night ? '#ffd27a' : '#ef5a42';
  const dark = night ? '#d9342b' : '#a8221d';
  px(c, body, x - 3 * u, y + u, 7 * u, u);
  px(c, body, x - 4 * u, y + 2 * u, 9 * u, 4 * u);
  px(c, body, x - 3 * u, y + 6 * u, 7 * u, u);
  // 骨架的直紋＋亮面
  px(c, dark, x - 2 * u, y + 2 * u, u, 4 * u);
  px(c, dark, x + 2 * u, y + 2 * u, u, 4 * u);
  px(c, lite, x - 3 * u, y + 2 * u, u, 2 * u);
  if (night) px(c, '#fff1b8', x - u, y + 3 * u, 2 * u, 2 * u);
  // 下蓋＋流蘇
  px(c, '#e0b23a', x - 2 * u, y + 7 * u, 5 * u, u);
  px(c, '#e0b23a', x, y + 8 * u, u, 3 * u);
  px(c, '#f2cf5b', x - u, y + 10 * u, 3 * u, u);
}

// 燈籠的高度（含掛繩、流蘇），給別人排版用
export const LANTERN_H = (s: 1 | 2) => 13 * s;

// 一串燈籠：從 (x0, y) 拉到 (x1, y)、中間往下垂，n 顆
export function drawLanternString(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, n: number, seconds: number, night: boolean): void {
  const sag = Math.min(10, (x1 - x0) * 0.08);
  const at = (f: number) => y + Math.round(Math.sin(f * Math.PI) * sag);
  for (let x = x0; x <= x1; x += 1) px(c, '#3a2a1e', x, at((x - x0) / (x1 - x0)), 1, 1);
  for (let k = 0; k < n; k += 1) {
    const f = (k + 0.5) / n;
    const lx = x0 + f * (x1 - x0);
    drawLantern(c, lx, at(f) + 1, 1, seconds + k, night);
  }
}

// 城市地圖的一串：兩根紅柱子（高約 3 格）、中間一條燈籠；x 是左柱、y 是地面、w 是寬（都是 px）
export function drawLanternPosts(c: CanvasRenderingContext2D, x: number, y: number, w: number, seconds: number, night: boolean): void {
  const top = y - 46;
  for (const pxX of [x, x + w]) {
    px(c, 'rgba(0,0,0,0.22)', pxX - 3, y - 1, 8, 3);
    px(c, '#8f1f1a', pxX - 1, top, 3, y - top);
    px(c, '#c9332a', pxX - 1, top, 1, y - top);
    px(c, '#e0b23a', pxX - 2, top - 2, 5, 2);
    px(c, '#e0b23a', pxX - 2, y - 4, 5, 2);
  }
  drawLanternString(c, x + 2, x + w - 1, top + 2, Math.max(2, Math.round(w / 15)), seconds, night);
}

// 城市那串燈籠晚上的光暈（世界座標 px；spot 是格）
export function lunarStringLights(spot: { x: number; y: number; w: number }): { x: number; y: number; r: number; color: string }[] {
  const T = 16;
  const n = Math.max(2, Math.round((spot.w * T) / 15));
  return Array.from({ length: n }, (_, k) => ({ x: spot.x * T + 2 + ((k + 0.5) / n) * (spot.w * T - 3), y: spot.y * T - 46 + 10, r: 16, color: 'rgba(255, 120, 80, 0.42)' }));
}

// 春聯一條（直的）：紅底、金色小字（用小方塊排成像字的花紋；字太小畫真的字會糊）
function couplet(c: CanvasRenderingContext2D, x: number, y: number, h: number): void {
  px(c, '#b8231d', x, y, 5, h);
  px(c, '#d9342b', x, y, 1, h);
  for (let k = 0; k * 5 + 3 < h; k += 1) {
    const gy = y + 2 + k * 5;
    px(c, '#f2cf5b', x + 1, gy, 3, 1);
    px(c, '#f2cf5b', x + 2, gy + 1, 1, 2);
    if (k % 2 === 0) px(c, '#f2cf5b', x + 1, gy + 2, 1, 1);
    else px(c, '#f2cf5b', x + 3, gy + 2, 1, 1);
  }
}

// 菱形的「春」字斗方
function springDiamond(c: CanvasRenderingContext2D, cx: number, cy: number): void {
  for (let r = -6; r <= 6; r += 1) {
    const half = 6 - Math.abs(r);
    px(c, '#c9271f', cx - half, cy + r, half * 2 + 1, 1);
  }
  px(c, '#e0b23a', cx - 6, cy, 1, 1);
  px(c, '#e0b23a', cx + 6, cy, 1, 1);
  c.save();
  c.fillStyle = '#ffd34a';
  c.font = '700 8px "PingFang TC", "Noto Sans TC", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('春', cx + 0.5, cy + 0.5);
  c.restore();
}

// 燈籠架（小牌樓）：兩根紅柱貼春聯、紅橫樑上一片黃色琉璃瓦屋頂（兩端翹起），橫樑正中掛「春」斗方＋一顆大燈籠，
// 兩端伸出去的地方各一顆小燈籠；x 左柱、base 地面線、w 寬（px）
export const RACK_H = 52;
export function drawLanternRack(c: CanvasRenderingContext2D, x: number, base: number, w: number, seconds: number, night: boolean): void {
  const top = base - RACK_H;
  px(c, 'rgba(0,0,0,0.22)', x - 4, base - 2, w + 8, 4);
  for (const pxX of [x, x + w - 4]) {
    px(c, '#7a1a16', pxX, top, 4, base - top);
    px(c, '#b8231d', pxX, top, 2, base - top);
    px(c, '#3a2a1e', pxX - 1, base - 4, 6, 4);
    couplet(c, pxX - (pxX === x ? 0 : 1), top + 12, 30);
  }
  // 橫樑
  px(c, '#7a1a16', x - 9, top - 3, w + 18, 5);
  px(c, '#c9332a', x - 9, top - 3, w + 18, 2);
  px(c, '#2f6a5a', x - 7, top, w + 14, 1);
  // 屋頂：一排排往上收的琉璃瓦，最上面一條紅屋脊，兩端翹起來
  for (let r = 0; r < 6; r += 1) {
    const half = (w + 20) / 2 - r * 1.5;
    const ry = top - 4 - r;
    px(c, r % 2 === 0 ? '#d9a52e' : '#f0c24a', Math.round(x + w / 2 - half), ry, Math.round(half * 2), 1);
  }
  for (let k = 0; k < w + 18; k += 4) px(c, '#b8862a', x - 9 + k, top - 9, 1, 5);
  px(c, '#8f1f1a', x - 2, top - 11, w + 4, 2);
  px(c, '#d9a52e', x - 14, top - 7, 4, 2);
  px(c, '#d9a52e', x - 15, top - 9, 2, 2);
  px(c, '#d9a52e', x + w + 10, top - 7, 4, 2);
  px(c, '#d9a52e', x + w + 13, top - 9, 2, 2);
  springDiamond(c, Math.round(x + w / 2), top + 9);
  for (const [lx, s, k, dy] of lanternRackSpots(x, w)) drawLantern(c, lx, top + dy, s, seconds + k * 0.7, night);
}

// 燈籠架上三顆燈籠：x 中心、大小、晃動相位、掛繩頂端離柱頂多遠（場景畫光暈也用：燈籠中心 ≈ 柱頂 + dy + 6×大小）
export function lanternRackSpots(x: number, w: number): [number, 1 | 2, number, number][] {
  return [
    [x - 6, 1, 0, 2],
    [x + w / 2, 2, 1, 15],
    [x + w + 6, 1, 2, 2],
  ];
}

// 生肖擺飾：紅色台座＋可愛的生肖（羊、猴、雞）；cx 中心、base 地面線
export function drawZodiac(c: CanvasRenderingContext2D, zodiac: Zodiac, cx: number, base: number, seconds: number): void {
  cx = Math.round(cx);
  // 台座
  px(c, 'rgba(0,0,0,0.22)', cx - 15, base - 2, 30, 4);
  px(c, '#8f1f1a', cx - 13, base - 9, 26, 8);
  px(c, '#c9332a', cx - 13, base - 9, 26, 2);
  px(c, '#e0b23a', cx - 14, base - 10, 28, 1);
  px(c, '#e0b23a', cx - 13, base - 3, 26, 1);
  // 台座正面的金色小元寶
  px(c, '#f2cf5b', cx - 3, base - 7, 6, 2);
  px(c, '#f2cf5b', cx - 2, base - 8, 4, 1);
  const g = base - 10; // 腳踩的高度
  const bob = Math.sin(seconds * 2) > 0.92 ? -1 : 0; // 偶爾點個頭
  if (zodiac === 'goat') drawGoat(c, cx, g, bob);
  else if (zodiac === 'monkey') drawMonkey(c, cx, g, bob);
  else drawRooster(c, cx, g, bob);
}

function eyes(c: CanvasRenderingContext2D, cx: number, y: number, gap: number): void {
  px(c, '#2a1d17', cx - gap - 1, y, 2, 2);
  px(c, '#2a1d17', cx + gap, y, 2, 2);
  px(c, '#ffffff', cx - gap - 1, y, 1, 1);
  px(c, '#ffffff', cx + gap, y, 1, 1);
}

// 羊（2027）：坐著、毛茸茸、彎角、紅圍巾掛金鈴鐺
function drawGoat(c: CanvasRenderingContext2D, cx: number, g: number, bob: number): void {
  const wool = '#f6f0e2';
  const shade = '#ddd3bf';
  // 身體（一團一團的毛）
  px(c, shade, cx - 8, g - 11, 16, 10);
  px(c, wool, cx - 9, g - 12, 18, 8);
  px(c, wool, cx - 7, g - 14, 14, 3);
  for (const [dx, dy] of [[-9, -10], [7, -10], [-5, -13], [3, -13]] as const) px(c, '#ffffff', cx + dx, g + dy, 2, 2);
  // 前腳、蹄
  px(c, shade, cx - 5, g - 4, 3, 4);
  px(c, shade, cx + 2, g - 4, 3, 4);
  px(c, '#5a4636', cx - 5, g - 1, 3, 1);
  px(c, '#5a4636', cx + 2, g - 1, 3, 1);
  // 頭
  const h = g - 26 + bob;
  px(c, wool, cx - 6, h, 12, 11);
  px(c, wool, cx - 5, h - 1, 10, 1);
  px(c, shade, cx - 6, h + 10, 12, 1);
  // 瀏海的毛
  px(c, '#ffffff', cx - 3, h - 2, 6, 3);
  // 彎彎的角（兩邊往外捲）
  const horn = '#c9a26b';
  const hornD = '#9c7a4c';
  px(c, horn, cx - 9, h - 2, 4, 2);
  px(c, horn, cx - 10, h, 2, 3);
  px(c, hornD, cx - 9, h + 3, 2, 1);
  px(c, horn, cx + 5, h - 2, 4, 2);
  px(c, horn, cx + 8, h, 2, 3);
  px(c, hornD, cx + 7, h + 3, 2, 1);
  // 耳朵（往兩邊）
  px(c, wool, cx - 10, h + 4, 4, 2);
  px(c, '#f3a8a8', cx - 9, h + 4, 2, 1);
  px(c, wool, cx + 6, h + 4, 4, 2);
  px(c, '#f3a8a8', cx + 7, h + 4, 2, 1);
  eyes(c, cx, h + 4, 3);
  px(c, '#f3a8a8', cx - 5, h + 7, 2, 1);
  px(c, '#f3a8a8', cx + 3, h + 7, 2, 1);
  px(c, '#7a5a48', cx - 1, h + 8, 2, 1);
  // 小鬍子
  px(c, '#ffffff', cx - 1, h + 11, 2, 3);
  // 紅圍巾＋鈴鐺
  px(c, '#d9342b', cx - 7, g - 15, 14, 2);
  px(c, '#f2cf5b', cx - 1, g - 13, 3, 3);
  px(c, '#b8862a', cx, g - 11, 1, 1);
}

// 猴（2028）：咖啡色、桃色臉、大耳朵、尾巴捲起來、手捧一顆桃子
function drawMonkey(c: CanvasRenderingContext2D, cx: number, g: number, bob: number): void {
  const fur = '#8a5a36';
  const furD = '#6b4428';
  const face = '#f2c9a0';
  // 尾巴
  px(c, fur, cx + 8, g - 6, 2, 5);
  px(c, fur, cx + 9, g - 12, 2, 6);
  px(c, fur, cx + 7, g - 14, 3, 2);
  // 身體
  px(c, furD, cx - 7, g - 12, 14, 12);
  px(c, fur, cx - 6, g - 13, 12, 12);
  px(c, face, cx - 3, g - 10, 6, 7);
  // 手捧桃子
  px(c, '#f59a9a', cx - 3, g - 8, 6, 5);
  px(c, '#ffd0c8', cx - 2, g - 8, 2, 2);
  px(c, '#4f9a4a', cx, g - 10, 3, 2);
  px(c, fur, cx - 6, g - 7, 3, 3);
  px(c, fur, cx + 3, g - 7, 3, 3);
  // 頭
  const h = g - 26 + bob;
  px(c, fur, cx - 7, h, 14, 13);
  px(c, fur, cx - 6, h - 1, 12, 1);
  // 大耳朵
  px(c, fur, cx - 10, h + 4, 3, 4);
  px(c, face, cx - 9, h + 5, 1, 2);
  px(c, fur, cx + 7, h + 4, 3, 4);
  px(c, face, cx + 8, h + 5, 1, 2);
  // 臉（愛心形）
  px(c, face, cx - 5, h + 3, 4, 3);
  px(c, face, cx + 1, h + 3, 4, 3);
  px(c, face, cx - 5, h + 6, 10, 6);
  eyes(c, cx, h + 4, 2);
  px(c, '#f59a9a', cx - 5, h + 8, 2, 1);
  px(c, '#f59a9a', cx + 3, h + 8, 2, 1);
  px(c, '#7a4a38', cx - 1, h + 9, 3, 1);
  // 紅色小帽
  px(c, '#d9342b', cx - 3, h - 3, 6, 3);
  px(c, '#f2cf5b', cx - 1, h - 4, 2, 1);
}

// 雞（2029）：白色圓身、紅雞冠、黃嘴、彩色尾巴
function drawRooster(c: CanvasRenderingContext2D, cx: number, g: number, bob: number): void {
  const body = '#fbf6ea';
  const shade = '#e3dccb';
  // 尾巴（右後方翹起來）
  px(c, '#2f7a6a', cx + 6, g - 20, 3, 9);
  px(c, '#d9342b', cx + 8, g - 22, 3, 9);
  px(c, '#f2a33a', cx + 10, g - 18, 3, 7);
  // 身體
  px(c, shade, cx - 8, g - 13, 16, 12);
  px(c, body, cx - 9, g - 14, 16, 10);
  px(c, body, cx - 7, g - 16, 12, 2);
  // 翅膀
  px(c, shade, cx - 3, g - 11, 7, 5);
  px(c, '#cfc6b2', cx - 2, g - 7, 5, 1);
  // 腳
  px(c, '#f2a33a', cx - 4, g - 2, 2, 2);
  px(c, '#f2a33a', cx + 1, g - 2, 2, 2);
  // 頭
  const h = g - 26 + bob;
  px(c, body, cx - 5, h + 2, 10, 10);
  px(c, body, cx - 4, h + 1, 8, 1);
  // 雞冠
  px(c, '#e0302a', cx - 3, h - 2, 2, 3);
  px(c, '#e0302a', cx - 1, h - 3, 2, 4);
  px(c, '#e0302a', cx + 1, h - 2, 2, 3);
  eyes(c, cx, h + 5, 2);
  // 嘴＋肉垂
  px(c, '#f2a33a', cx - 1, h + 8, 3, 2);
  px(c, '#e0302a', cx - 1, h + 10, 2, 3);
  px(c, '#f59a9a', cx - 4, h + 8, 1, 1);
  px(c, '#f59a9a', cx + 4, h + 8, 1, 1);
}
