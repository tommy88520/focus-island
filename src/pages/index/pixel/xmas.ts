// 聖誕活動（每年 12 月，台灣時間）：主地圖台北車站前一棵大聖誕樹、幾張城市地圖各一棵小的；
// 活動期間專注滿 25 分鐘拿「聖誕限定章」（護照的活動分區，id = xmasYYYY）。全部用時間算，不加伺服器狀態。

import { eventNow } from '../eventClock';
import { px } from './pixelUtil';

function taiwanDate(now: Date): Date {
  return new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60_000);
}

export function isXmasSeason(now = eventNow()): boolean {
  return taiwanDate(now).getMonth() === 11;
}

// 今年的限定章 id（存進 PlayerPrefs.stamps；id 只能英數）
export function xmasEventId(now = eventNow()): string {
  return `xmas${taiwanDate(now).getFullYear()}`;
}
export const XMAS_STAMP_MIN = 25;

// 活動限定章（聖誕 xmasYYYY、農曆新年 lunarYYYY）：不算進一般章數
export function isEventStampId(id: string): boolean {
  return /^(xmas|lunar)\d{4}$/.test(id);
}

const BULBS = ['#ff4a4a', '#ffd34a', '#4ab8ff', '#7dff7a', '#ff8ad8'];

// 聖誕樹：cx 是樹幹中心、base 是地面線（像素）；s = 1 是小樹（高約 3 格）、s = 2 是大樹（高約 6 格）
// 晚上的光暈由各場景的燈光層畫（圓形漸層），這裡不畫
export function drawXmasTree(c: CanvasRenderingContext2D, cx: number, base: number, s: 1 | 2, seconds: number): void {
  const u = s;
  // 影子、樹幹、盆
  px(c, 'rgba(0,0,0,0.22)', cx - 14 * u, base - 3 * u, 28 * u, 4 * u);
  px(c, '#6b4a2f', cx - 2 * u, base - 8 * u, 4 * u, 6 * u);
  px(c, '#b23a30', cx - 6 * u, base - 5 * u, 12 * u, 5 * u);
  px(c, '#d9534a', cx - 6 * u, base - 5 * u, 12 * u, 1 * u);
  px(c, '#f2d16b', cx - 6 * u, base - 3 * u, 12 * u, 1 * u);
  // 三層樹葉（每層是往上收的一排排）
  const layers = [
    { bottom: base - 7 * u, h: 14 * u, half: 15 * u },
    { bottom: base - 17 * u, h: 13 * u, half: 12 * u },
    { bottom: base - 26 * u, h: 12 * u, half: 9 * u },
  ];
  const bulbs: [number, number][] = [];
  layers.forEach((L, li) => {
    for (let r = 0; r < L.h; r += 1) {
      const half = Math.max(1, Math.round(L.half * (1 - r / L.h)));
      const y = L.bottom - r;
      px(c, '#1f5a35', cx - half, y, half * 2, 1);
      px(c, '#2f7a45', cx - half + 1, y, Math.max(1, half - 1), 1);
      if (r % (3 * u) === 0 && half > 3) px(c, '#4a9a5a', cx - half + 2, y, 2, 1);
    }
    // 底緣的一圈雪白（大樹才有）
    if (s === 2) px(c, '#e8f2f6', cx - L.half + 2, L.bottom, L.half * 2 - 4, 1);
    // 金色彩帶：從左下斜到右上
    for (let k = 0; k < L.half * 2 - 4; k += 1) {
      const gx = cx - L.half + 2 + k;
      const gy = Math.round(L.bottom - 2 - k * (L.h * 0.5) / (L.half * 2));
      const half = Math.round(L.half * (1 - (L.bottom - gy) / L.h));
      if (Math.abs(gx - cx) < half - 1) px(c, k % 4 < 2 ? '#e8c13a' : '#f7e08a', gx, gy, 1, u);
    }
    // 燈泡掛在每層斜斜的一排
    const n = (5 - li) * u;
    for (let k = 0; k < n; k += 1) {
      const f = (k + 0.5) / n;
      const bx = Math.round(cx - L.half * 0.85 + f * L.half * 1.7);
      const by = Math.round(L.bottom - 2 * u - ((k * 7) % 5) * u - f * L.h * 0.25);
      // 只掛在葉子上（不要浮在外面）
      const half = L.half * (1 - (L.bottom - by) / L.h);
      if (Math.abs(bx - cx) < half - u - 1) bulbs.push([bx, by]);
    }
  });
  // 彩球、燈泡：輪流閃
  const tick = Math.floor(seconds * 2.5);
  bulbs.forEach(([bx, by], i) => {
    const on = (i + tick) % 3 !== 0;
    const col = BULBS[(i + Math.floor(tick / 3)) % BULBS.length] ?? '#ffd34a';
    if (!on) return;
    px(c, col, bx, by, u + 1, u + 1);
  });
  // 頂端的星星
  const top = layers[2]!.bottom - layers[2]!.h;
  px(c, '#ffd34a', cx - 1 * u, top - 5 * u, 2 * u, 6 * u);
  px(c, '#ffd34a', cx - 3 * u, top - 3 * u, 6 * u, 2 * u);
  px(c, '#fff3b0', cx - 1 * u, top - 3 * u, 1 * u, 1 * u);
  // 禮物盒（大樹才放）
  if (s === 2) {
    const gifts: [number, number, number, string, string][] = [
      [-20, 9, 8, '#d9483a', '#ffd34a'],
      [12, 10, 7, '#3a7bd5', '#f4eee2'],
      [-11, 6, 6, '#3f9b5a', '#ff8ad8'],
      [20, 7, 6, '#f2c230', '#d9483a'],
    ];
    for (const [dx, w, h, box, ribbon] of gifts) {
      const gx = cx + dx;
      px(c, 'rgba(0,0,0,0.2)', gx, base - 1, w, 2);
      px(c, box, gx, base - h, w, h);
      px(c, ribbon, gx + Math.floor(w / 2) - 1, base - h, 2, h);
      px(c, ribbon, gx, base - Math.ceil(h / 2), w, 1);
      px(c, ribbon, gx + Math.floor(w / 2) - 3, base - h - 2, 2, 2);
      px(c, ribbon, gx + Math.floor(w / 2) + 1, base - h - 2, 2, 2);
    }
  }
}
