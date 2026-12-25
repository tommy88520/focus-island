// 立體實景的像素貼圖：全部用程式畫在小畫布上，放大時一格一格的（NearestFilter），跟 2D 地圖同一種味道。
import { CanvasTexture, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';

type C = CanvasRenderingContext2D;

export function paint(w: number, h: number, draw: (c: C, rand: () => number) => void, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (c) draw(c, seeded(seed));
  return canvas;
}
// 會重複鋪的貼圖：遠的地方用 mipmap 才不會閃
export function tile(canvas: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = NearestFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
// 去背的圖（葉子、字、人）：不用 mipmap，遠的才不會變透明
export function cutout(canvas: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.generateMipmaps = false;
  return t;
}
export const pick = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))]!;

// 木頭（接近白色，顏色用頂點色乘上去）：直的木紋、裂縫、節
export const woodTexture = () => tile(paint(32, 64, (c, r) => {
  px(c, '#ece6e0', 0, 0, 32, 64);
  for (let x = 0; x < 32; x += 1) {
    const k = r();
    if (k < 0.45) px(c, k < 0.12 ? '#cdc3ba' : k < 0.28 ? '#dcd4cc' : '#f8f4f0', x, 0, 1, 64);
  }
  for (let i = 0; i < 26; i += 1) px(c, pick(['#c9beb4', '#d6ccc3', '#fffdfa'], r()), Math.floor(r() * 32), Math.floor(r() * 64), 1, 3 + Math.floor(r() * 12));
  for (let i = 0; i < 3; i += 1) { const x = Math.floor(r() * 29); const y = Math.floor(r() * 60); px(c, '#bfb2a6', x, y, 3, 3); px(c, '#a89a8d', x + 1, y + 1, 1, 1); }
}, 71));

// 石頭：花崗岩的斑點、裂縫、幾塊青苔
export const stoneTexture = () => tile(paint(64, 64, (c, r) => {
  px(c, '#dcd8d0', 0, 0, 64, 64);
  for (let i = 0; i < 900; i += 1) px(c, pick(['#cdc8bf', '#e8e5de', '#c2bdb3', '#d5d0c6', '#efece6'], r()), Math.floor(r() * 64), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 1);
  for (let i = 0; i < 9; i += 1) {
    let x = r() * 64;
    let y = r() * 64;
    for (let k = 0; k < 9; k += 1) { px(c, '#aaa499', Math.floor(x) % 64, Math.floor(y) % 64); x += r() * 2 - 0.4; y += r() * 2 - 0.8; if (x < 0) x += 64; if (y < 0) y += 64; }
  }
  for (let i = 0; i < 5; i += 1) {
    const x = r() * 64;
    const y = r() * 64;
    for (let k = 0; k < 26; k += 1) px(c, pick(['#a9b489', '#b9c29c', '#98a677'], r()), Math.floor(x + (r() + r() - 1) * 8 + 64) % 64, Math.floor(y + (r() + r() - 1) * 6 + 64) % 64);
  }
}, 23));

export const barkTexture = () => tile(paint(32, 64, (c, r) => {
  px(c, '#8a6a52', 0, 0, 32, 64);
  for (let i = 0; i < 90; i += 1) px(c, pick(['#6e5240', '#9c7a60', '#7b5d49', '#5c4335', '#ab886c'], r()), Math.floor(r() * 32), Math.floor(r() * 64), 1 + Math.floor(r() * 2), 5 + Math.floor(r() * 18));
  for (let i = 0; i < 40; i += 1) px(c, pick(['#7f8a5a', '#95a069'], r()), Math.floor(r() * 32), Math.floor(r() * 64), 1, 2);
}, 47));

// 森林的地面：苔、落葉、小樹枝
export const forestTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#5f6b3c', 0, 0, 128, 128);
  for (let i = 0; i < 70; i += 1) {
    const x = r() * 128;
    const y = r() * 128;
    const tone = pick([['#55613a', '#4b5733'], ['#76854a', '#6b7a44'], ['#6d5a3a', '#7c6844'], ['#83914f', '#76854a']], r());
    for (let k = 0; k < 60; k += 1) px(c, pick(tone, r()), Math.floor(x + (r() + r() - 1) * 13 + 128) % 128, Math.floor(y + (r() + r() - 1) * 10 + 128) % 128, 2, 1);
  }
  for (let i = 0; i < 230; i += 1) {
    const x = Math.floor(r() * 126);
    const y = Math.floor(r() * 126);
    const leaf = pick(['#c4512c', '#d9782f', '#a8472a', '#dba03f', '#8a5a34', '#b8662f'], r());
    px(c, leaf, x, y, 2, 1);
    px(c, leaf, x + (r() < 0.5 ? 0 : 1), y + 1, 1, 1);
  }
}, 91));

// 廣場的碎石
export const gravelTexture = () => tile(paint(128, 128, (c, r) => {
  px(c, '#c9bfae', 0, 0, 128, 128);
  for (let i = 0; i < 2600; i += 1) {
    const x = Math.floor(r() * 128);
    const y = Math.floor(r() * 128);
    px(c, pick(['#b8ad9b', '#d9d0c0', '#a99e8d', '#e4dccd', '#c0b5a3'], r()), x, y, 1 + Math.floor(r() * 2), 1);
  }
  for (let i = 0; i < 34; i += 1) px(c, pick(['#c4512c', '#d9782f', '#dba03f'], r()), Math.floor(r() * 126), Math.floor(r() * 126), 2, 1);
}, 13));

// 一叢葉子（去背）：上面亮、下面暗
function leafCluster(seed: number, size: number, n: number, tones: readonly string[], leaf: (c: C, x: number, y: number, color: string, r: () => number) => void): HTMLCanvasElement {
  return paint(size, size, (c, r) => {
    for (let i = 0; i < n; i += 1) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (size / 2 - 3);
      const x = Math.floor(size / 2 + Math.cos(a) * d);
      const y = Math.floor(size / 2 + Math.sin(a) * d * 0.92);
      // 後畫的在上層，用亮一點的顏色
      const k = Math.min(0.999, Math.max(0, (i / n) * 0.75 + (0.5 - y / size) * 0.45 + r() * 0.2));
      leaf(c, x, y, pick(tones, k), r);
    }
  }, seed);
}
export const mapleTexture = () => cutout(leafCluster(5, 32, 84, ['#8f2a1c', '#b5391f', '#cf4a25', '#e2632b', '#ee8434', '#f6ab45'], (c, x, y, color, r) => {
  px(c, color, x, y, 2, 2);
  if (r() < 0.6) px(c, color, x - 1, y + 1);
  if (r() < 0.6) px(c, color, x + 2, y);
}));
export const greenTexture = () => cutout(leafCluster(8, 32, 90, ['#2c4a2a', '#385c31', '#47713a', '#5a8745', '#74a052', '#93b964'], (c, x, y, color, r) => {
  px(c, color, x, y, 2, 1);
  px(c, color, x + (r() < 0.5 ? 0 : 1), y + 1, 2, 1);
}));
// 杉樹：一束束往下垂的針葉
export const cedarTexture = () => cutout(leafCluster(12, 32, 70, ['#1f3a2c', '#294a34', '#355c3c', '#456f45', '#5a8350'], (c, x, y, color, r) => {
  px(c, color, x, y - 1, 1, 4 + Math.floor(r() * 3));
  px(c, color, x - 1, y, 3, 2);
}));
// 蕨：從中間往外彎的葉子
export const fernTexture = () => cutout(paint(32, 24, (c, r) => {
  for (let k = 0; k < 9; k += 1) {
    const dir = (k - 4) / 4;
    const len = 13 - Math.abs(dir) * 1.5;
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      const x = Math.round(16 + dir * i * 1.15);
      const y = Math.round(23 - i * 1.55 * (1 - Math.abs(dir) * 0.45) + t * t * 9);
      px(c, pick(['#4d7a3a', '#6a9a48', '#87b45a', '#3c6431'], r() * 0.7 + t * 0.3), x - 1, y, 3, 1);
      if (i % 2) px(c, '#7aa850', x, y - 1, 1, 1);
    }
  }
}, 31));
export const grassTexture = () => cutout(paint(24, 16, (c, r) => {
  for (let i = 0; i < 24; i += 1) {
    const h = 5 + Math.floor(r() * 10);
    const lean = r() * 4 - 2;
    const color = pick(['#5f7f3a', '#7c9c48', '#98b45a', '#4c6a31', '#b0a850'], r());
    for (let k = 0; k < h; k += 1) px(c, color, Math.round(i + (lean * k * k) / 160), 15 - k);
  }
}, 37));

// 一片落葉
export const leafTexture = () => cutout(paint(8, 8, (c) => {
  px(c, '#ffffff', 3, 1, 2, 6);
  px(c, '#ffffff', 1, 3, 6, 2);
  px(c, '#e6d6d0', 2, 2, 1, 1);
  px(c, '#e6d6d0', 5, 5, 1, 1);
  px(c, '#cbb4ac', 3, 6, 1, 2);
}, 1));

// 柱子背面的字（奉納、日期）：畫完把半透明的邊切掉，變成像素字
// 左邊那根、右邊那根，兩個一組
const COLUMNS: string[][] = [['奉', '納'], ['令和八年十二月吉日'], ['奉', '納'], ['平成二十年五月吉日'], ['合格祈願'], ['令和三年四月吉日'], ['奉', '納'], ['昭和六十年正月吉日'], ['學業成就'], ['平成元年十一月建之']];
export const TEXT_COLUMNS = COLUMNS.length;
export const pillarTextTexture = () => cutout(paint(32 * COLUMNS.length, 224, (c) => {
  c.fillStyle = '#17110f';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  COLUMNS.forEach((words, i) => {
    const text = words.join('');
    const size = text.length <= 2 ? 29 : text.length <= 4 ? 27 : 22;
    c.font = `900 ${size}px "Noto Serif TC", "Songti TC", serif`;
    [...text].forEach((ch, k) => c.fillText(ch, i * 32 + 16, 16 + k * (size + 1.6)));
  });
  const img = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = (img.data[i] ?? 0) > 110 ? 255 : 0;
  c.putImageData(img, 0, 0);
}, 1));

// 大鳥居的匾額、奧社的旗子
export const signTexture = () => cutout(paint(64, 96, (c, r) => {
  // 左半：匾額（黑底金字）
  px(c, '#c9983a', 0, 0, 30, 44);
  px(c, '#1d1614', 3, 3, 24, 38);
  c.fillStyle = '#f0c45a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 15px "Noto Serif TC", "Songti TC", serif';
  c.fillText('稻', 15, 13);
  c.fillText('荷', 15, 31);
  // 右半：旗子（紅底白字）
  px(c, '#cf3527', 34, 0, 26, 96);
  for (let y = 0; y < 96; y += 1) if (r() < 0.3) px(c, '#bd2c20', 34, y, 26, 1);
  px(c, '#ffffff', 34, 0, 26, 3);
  c.fillStyle = '#fff6ee';
  c.font = '900 16px "Noto Serif TC", "Songti TC", serif';
  ['奉', '納', '稻', '荷', '神'].forEach((ch, i) => c.fillText(ch, 47, 15 + i * 17));
}, 3));
