// 專注結算卡的分享圖（1080×1350，IG 貼文比例）：當下的地圖畫面當背景，下面一張像素風的卡片寫這次專注了多久、在哪裡。
// 全部用 canvas 畫（字直接畫在大畫布上，不會糊）；地圖畫布讀不出來（被汙染）就只畫底色。

import type { StampTier } from './passport';

// 結算卡的內容（IndexPage 算好傳給 FocusSummaryCard）
export interface FocusSummary {
  minutes: number;
  coins: number;
  placeEmoji: string;
  placeName: string;
  // 這張地圖（有護照章的才有）累計分鐘、這次前後的章階級、離下一階幾分
  placeMin: number | null;
  tierBefore: StampTier | null;
  tierAfter: StampTier | null;
  nextIn: number | null;
  todayMin: number;
  goalMin: number;
  // 這次剛解鎖的紀念品名字
  souvenir: string | null;
  // 這次發的任務、連續天數獎勵；今天任務完成幾個；連續天數
  questCoins: number;
  questsDone: number;
  questsTotal: number;
  streak: number;
}

export interface ShareImageData {
  placeEmoji: string;
  placeName: string;
  minutes: number;
  coins: number;
  todayMin: number;
  tierLabel: string | null;
  texts: { focused: string; minutesUnit: string; today: (m: number) => string };
  date: string;
}

const W = 1080;
const H = 1350;
const FONT = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif';

// 畫面上最大的那張畫布就是地圖
function sceneCanvas(root: HTMLElement | null): HTMLCanvasElement | null {
  if (!root) return null;
  let best: HTMLCanvasElement | null = null;
  for (const c of Array.from(root.querySelectorAll('canvas'))) {
    if (c.width * c.height > (best ? best.width * best.height : 0)) best = c;
  }
  return best;
}

function pixelBox(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // 像素風：方角、粗黑框、底下一條陰影
  c.fillStyle = '#3b2a20';
  c.fillRect(x, y + 12, w, h);
  c.fillRect(x - 6, y - 6, w + 12, h + 12);
  c.fillStyle = '#fbf3e2';
  c.fillRect(x, y, w, h);
}

export async function renderShareImage(sceneRoot: HTMLElement | null, d: ShareImageData): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.fillStyle = '#2b3a55';
  c.fillRect(0, 0, W, H);
  const src = sceneCanvas(sceneRoot);
  if (src && src.width > 0 && src.height > 0) {
    // 照比例蓋滿整張（cover），像素不要平滑
    const boxH = H;
    const scale = Math.max(W / src.width, boxH / src.height);
    const sw = W / scale;
    const sh = boxH / scale;
    c.imageSmoothingEnabled = false;
    try {
      c.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, W, boxH);
    } catch {
      // 讀不到就算了，留底色
    }
  }
  // 往下漸暗，卡片才看得清楚
  const g = c.createLinearGradient(0, 560, 0, H);
  g.addColorStop(0, 'rgba(20, 17, 31, 0)');
  g.addColorStop(1, 'rgba(20, 17, 31, 0.92)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  // 上面的小標：Focus Island
  c.fillStyle = 'rgba(20, 17, 31, 0.7)';
  c.fillRect(40, 40, 380, 84);
  c.fillStyle = '#fbbf24';
  c.font = `900 44px ${FONT}`;
  c.textBaseline = 'middle';
  c.fillText('🏝️ Focus Island', 62, 84);

  // 卡片
  const cx = 70;
  const cy = 740;
  const cw = W - 140;
  const ch = 520;
  pixelBox(c, cx, cy, cw, ch);
  c.fillStyle = '#3b2a20';
  c.textBaseline = 'alphabetic';
  c.font = `900 56px ${FONT}`;
  c.fillText(`${d.placeEmoji} ${d.placeName}`, cx + 50, cy + 100, cw - 100);

  c.fillStyle = '#8a6a4a';
  c.font = `800 40px ${FONT}`;
  c.fillText(d.texts.focused, cx + 50, cy + 190);
  c.fillStyle = '#3b2a20';
  c.font = `900 170px ${FONT}`;
  const num = String(d.minutes);
  c.fillText(num, cx + 44, cy + 360);
  const nw = c.measureText(num).width;
  c.font = `900 60px ${FONT}`;
  c.fillText(d.texts.minutesUnit, cx + 64 + nw, cy + 360);

  // 右邊：專注幣、章
  c.textAlign = 'right';
  c.font = `900 52px ${FONT}`;
  c.fillStyle = '#d99a0b';
  if (d.coins > 0) c.fillText(`🪙 +${d.coins}`, cx + cw - 50, cy + 260);
  if (d.tierLabel) {
    c.fillStyle = '#c0392b';
    c.font = `900 44px ${FONT}`;
    c.fillText(`🛂 ${d.tierLabel}`, cx + cw - 50, cy + 340);
  }
  c.textAlign = 'left';

  // 底下一條：今天累計、日期
  c.fillStyle = '#f1e2c4';
  c.fillRect(cx, cy + ch - 110, cw, 110);
  c.fillStyle = '#3b2a20';
  c.fillRect(cx, cy + ch - 114, cw, 4);
  c.font = `800 40px ${FONT}`;
  c.fillText(d.texts.today(d.todayMin), cx + 50, cy + ch - 42);
  c.textAlign = 'right';
  c.fillStyle = '#8a6a4a';
  c.fillText(d.date, cx + cw - 50, cy + ch - 42);
  c.textAlign = 'left';

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

// iPhone：叫出分享選單（可以存到相簿、傳 IG）；不支援就下載 png
export async function shareOrDownload(blob: Blob, title: string): Promise<void> {
  const file = new File([blob], 'focus-island.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return;
    } catch (e) {
      // 使用者按取消：什麼都不做
      if ((e as Error)?.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'focus-island.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
