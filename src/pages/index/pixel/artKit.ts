// 蒸汽飛空港、星空鐵道共用的畫圖小工具：橢圓、多邊形、圓柱、橫梁、銅管、磚牆、齒輪、蒸汽、靜態圖層。
import { px } from './pixelUtil';
import { cached } from './cityArt';

type C = CanvasRenderingContext2D;
export interface Pal { hi: string; light: string; base: string; dark: string; deep: string }


export function ell(c: C, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.3, rx), Math.max(0.3, ry), 0, 0, Math.PI * 2);
  c.fill();
}
export function poly(c: C, color: string, pts: readonly (readonly [number, number])[]): void {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
export function line(c: C, color: string, w: number, pts: readonly (readonly [number, number])[]): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
export function curve(c: C, color: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number): void {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(cx, cy, x1, y1);
  c.stroke();
}
// 直立的圓柱（煙囪、鍋爐、柱子）：左亮右暗
export function column(c: C, p: Pal, x: number, y: number, w: number, h: number): void {
  px(c, p.base, x, y, w, h);
  px(c, p.light, x + w * 0.12, y, w * 0.26, h);
  px(c, p.hi, x + w * 0.2, y, Math.max(0.8, w * 0.08), h);
  px(c, p.dark, x + w * 0.66, y, w * 0.34, h);
  px(c, p.deep, x + w * 0.9, y, w * 0.1, h);
}
// 橫的梁
export function beam(c: C, p: Pal, x: number, y: number, w: number, h: number): void {
  px(c, p.base, x, y, w, h);
  px(c, p.hi, x, y, w, Math.max(0.8, h * 0.16));
  px(c, p.light, x, y + h * 0.16, w, h * 0.2);
  px(c, p.dark, x, y + h * 0.7, w, h * 0.3);
}
export function rivets(c: C, color: string, x0: number, x1: number, y: number, step = 8): void {
  for (let x = x0; x <= x1; x += step) px(c, color, x, y, 1.4, 1.4);
}
// 銅管：一段段接起來，轉角有套環
export function pipe(c: C, p: Pal, w: number, pts: readonly (readonly [number, number])[]): void {
  line(c, p.deep, w + 1.6, pts);
  line(c, p.base, w, pts);
  line(c, p.light, w * 0.4, pts.map(([x, y]) => [x - w * 0.18, y - w * 0.18] as const));
  for (const [x, y] of pts) {
    ell(c, x, y, w * 0.78, w * 0.78, p.dark);
    ell(c, x - 0.4, y - 0.4, w * 0.5, w * 0.5, p.light);
  }
}
export function bricks(c: C, x: number, y: number, w: number, h: number, rand: () => number, p: Pal): void {
  px(c, p.dark, x, y, w, h);
  for (let j = 0; j * 5 < h; j += 1) {
    for (let i = -1; i * 10 < w; i += 1) {
      const bx = Math.max(x, x + i * 10 + (j % 2 ? 5 : 0));
      const bw = Math.min(x + w, x + i * 10 + (j % 2 ? 5 : 0) + 9.2) - bx;
      const bh = Math.min(4.2, y + h - y - j * 5);
      if (bw <= 0) continue;
      const k = rand();
      px(c, k < 0.16 ? p.light : k < 0.8 ? p.base : '#97514c', bx, y + j * 5, bw, bh);
      px(c, 'rgba(255,220,190,0.16)', bx, y + j * 5, bw, 0.9);
    }
  }
}
// 齒輪：外圈的齒、輪圈、輻條、軸心
export function gear(c: C, x: number, y: number, r: number, teeth: number, a: number, p: Pal, spokes = 5): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const shape = (rr: number, color: string, dx: number, dy: number) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const t = (i / teeth) * Math.PI * 2;
      const s = (Math.PI * 2) / teeth;
      for (const [k, q] of [[0, 0.86], [0.14, 1], [0.42, 1], [0.56, 0.86]] as const) {
        const an = t + s * k;
        const px0 = Math.cos(an) * rr * q + dx;
        const py0 = Math.sin(an) * rr * q + dy;
        if (i === 0 && k === 0) c.moveTo(px0, py0);
        else c.lineTo(px0, py0);
      }
    }
    c.closePath();
    // 輻條之間挖空
    if (r > 9) for (let i = 0; i < spokes; i += 1) {
      const t0 = ((i + 0.14) / spokes) * Math.PI * 2;
      const t1 = ((i + 0.86) / spokes) * Math.PI * 2;
      c.moveTo(Math.cos(t0) * rr * 0.64 + dx, Math.sin(t0) * rr * 0.64 + dy);
      c.arc(dx, dy, rr * 0.64, t0, t1);
      const u1 = ((i + 0.72) / spokes) * Math.PI * 2;
      const u0 = ((i + 0.28) / spokes) * Math.PI * 2;
      c.arc(dx, dy, rr * 0.3, u1, u0, true);
      c.closePath();
    }
    c.fill('evenodd');
  };
  // 陰影、亮邊固定從左上來（把位移轉回去）
  const o = (sx: number, sy: number): [number, number] => [sx * Math.cos(a) + sy * Math.sin(a), -sx * Math.sin(a) + sy * Math.cos(a)];
  const lift = Math.min(1.4, r * 0.08);
  shape(r, p.deep, ...o(lift, lift));
  shape(r, p.light, ...o(-lift * 0.5, -lift * 0.5));
  shape(r * 0.98, p.base, 0, 0);
  c.restore();
  c.strokeStyle = p.dark;
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(x, y, r * 0.76, 0, Math.PI * 2);
  c.stroke();
  ell(c, x, y, r * 0.2, r * 0.2, p.dark);
  ell(c, x - 0.5, y - 0.5, r * 0.13, r * 0.13, p.hi);
}
// 一縷蒸汽：從 (x, y) 往上飄散
export function steam(c: C, x: number, y: number, s: number, phase: number, size = 1, a = 0.6, drift = 6): void {
  for (let i = 0; i < 5; i += 1) {
    const t = (s * 0.28 + phase + i / 5) % 1;
    const r = (1.6 + t * 6) * size;
    ell(c, x + Math.sin(s * 0.9 + phase * 7 + i) * 1.6 + t * drift * size, y - t * 26 * size, r, r * 0.8, `rgba(255,252,244,${(a * (1 - t) * Math.min(1, t * 6)).toFixed(2)})`);
  }
}
// 在世界座標畫的靜態圖層
export function layer(c: C, key: string, x0: number, y0: number, w: number, h: number, paint: (o: C) => void): void {
  c.drawImage(cached(key, w, h, (o) => { o.translate(-x0, -y0); paint(o); }), x0, y0, w, h);
}

// 飛在天上的星空列車（側面、小小的）：車頭加兩節車廂，朝左開；(x, y) 是車頭最前面的輪子底下。
// 蒸汽飛空港以外的兩個地方用：十分開下來接人、星空鐵道遠遠飛過
export const STAR_TRAIN_W = 168;
export function starTrain(c: C, x: number, y: number, z: number, angle: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(z, z);
  // 腳下的光軌、拖在後面的星塵
  c.globalCompositeOperation = 'lighter';
  const trail = c.createLinearGradient(0, 0, STAR_TRAIN_W + 130, 0);
  trail.addColorStop(0, 'rgba(255,236,170,0.75)');
  trail.addColorStop(0.55, 'rgba(170,190,255,0.5)');
  trail.addColorStop(1, 'rgba(170,190,255,0)');
  c.fillStyle = trail;
  c.fillRect(-14, -1, STAR_TRAIN_W + 144, 1.6);
  c.fillRect(-14, 2.4, STAR_TRAIN_W + 144, 0.8);
  for (let i = 0; i < 26; i += 1) {
    const t = (s * 0.5 + i / 26) % 1;
    ell(c, STAR_TRAIN_W + t * 130, -14 + Math.sin(i * 2.3) * 13 + t * 6, 1.6 * (1 - t), 1.6 * (1 - t), `rgba(255,240,190,${(0.9 * (1 - t)).toFixed(2)})`);
  }
  c.globalCompositeOperation = 'source-over';
  c.drawImage(cached('star-train-small', STAR_TRAIN_W + 8, 48, (o) => {
    o.translate(6, 44);
    const wheel = (wx: number, r: number) => { ell(o, wx, -r, r, r, '#0f1636'); ell(o, wx, -r, r * 0.7, r * 0.7, '#d9a94e'); ell(o, wx, -r, r * 0.35, r * 0.35, '#1c2656'); };
    // 車頭
    poly(o, '#d9a94e', [[-5, -2], [4, -12], [6, -2]]);
    px(o, '#2b3a7c', 2, -24, 34, 16);
    px(o, '#5a6fc0', 2, -24, 34, 3.6);
    px(o, '#1c2656', 2, -11, 34, 3);
    ell(o, 3, -16, 3, 8, '#1c2656');
    ell(o, 1.6, -17, 2.6, 3, '#fff2b4');
    poly(o, '#1c2656', [[8, -24], [14, -24], [16, -36], [6, -36]]);
    px(o, '#d9a94e', 5, -37, 12, 2.4);
    ell(o, 24, -25, 4, 4, '#d9a94e');
    px(o, '#2b3a7c', 34, -35, 16, 28);
    px(o, '#d9a94e', 32, -37, 20, 3);
    px(o, '#ffe6a0', 37, -31, 9, 9);
    for (const [wx, r] of [[8, 4], [18, 4], [30, 6], [43, 6]] as const) wheel(wx, r);
    // 兩節車廂
    for (const x0 of [55, 113]) {
      px(o, '#1c2656', x0 - 4, -9, 5, 2.4);
      px(o, '#2b3a7c', x0, -32, 53, 26);
      px(o, '#5a6fc0', x0, -32, 53, 2);
      px(o, '#d9a94e', x0, -13, 53, 1.8);
      ell(o, x0 + 26.5, -32, 28, 4.6, '#1c2656');
      px(o, '#d9a94e', x0 - 1.6, -33, 56, 1.8);
      for (let k = 0; k < 5; k += 1) { px(o, '#d9a94e', x0 + 3.4 + k * 10, -28, 7.4, 11.4); px(o, '#ffe9a8', x0 + 4.2 + k * 10, -27.2, 5.8, 9.8); }
      for (const wx of [8, 17, 37, 46]) wheel(x0 + wx, 3.6);
    }
  }), -6, -44, STAR_TRAIN_W + 8, 48);
  steam(c, 11, -37, s, 0.2, 0.7, 0.75, 34);
  c.restore();
}
