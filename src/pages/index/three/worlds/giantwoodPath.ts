// 巨木之森的路線：林間空地（右前方走進來）→ 樹洞圖書室（從正面進、從右後方出）→ 後門的小平台 → 貼著樹幹往左後方繞上去的木樓梯
// → 樹枝棧道 → 藤蔓吊橋 → 西樹屋 → 樹枝棧道 → 東樹屋。巨木站在原點，往裡面走是 -z。
// 樓上的路整條在空地的西邊、南邊，跟地上的路最近也有 9 公尺，nearest 才不會跳層。
import { CatmullRomCurve3, Vector3 } from 'three';
import { makePath, noise, smooth, type Near } from '../path';
import type { Line, LinePoint } from '../rail';

// 樹幹（離地 3 公尺以上）的半徑、樹洞裡面的半徑、樓上的高度
export const TRUNK_R = 8.3;
export const ROOM_R = 6.1;
export const TOP = 8.6;
// 洞口：角度（0 是 +z、往 +x 轉是正）、半寬、多高
export const MOUTH = { a: 0, half: 2.75, top: 5.5 };
export const BACK = { a: 2.632, half: 1.8, top: 3.7 };

// 樓梯：從 bearing（0 是 -z、往右是正）10 度左右繞到 -90 度，慢慢往樹幹靠
const wind: [number, number][] = [];
// 後門出去先向左轉一個圓弧（半徑 2.7）
for (let h = 27; h >= -76; h -= 12) { const a = (h * Math.PI) / 180; wind.push([2.19 + 2.7 * Math.cos(a), -9.43 + 2.7 * Math.sin(a)]); }
for (let b = 6; b >= -90; b -= 8) { const r = 12.35 - 1.95 * smooth(6, -40, b); const a = (b * Math.PI) / 180; wind.push([Math.sin(a) * r, -Math.cos(a) * r]); }

// 沿路的地方（路量好以後填進來）
export const AT = { mouth: 0, room: 0, back: 0, porch: 0, up0: 0, up1: 0, look: 0, br0: 0, br1: 0, west: 0, east: 0 };
const profile: [number, number][] = [[0, 0]];
let end = Infinity;
const bump = (a: number, b: number, k: number, s: number) => smooth(a - k, a, s) * (1 - smooth(b, b + k, s));

// ── 小溪：從後面的瀑布流下來，經過空地東邊 ──
export const FALLS = { x: 17.5, z: -15.5, top: 6.4 };
export const WATER = -0.62;
const creek = new CatmullRomCurve3([[17.5, -15], [17.8, -9], [18.8, -3], [20.6, 4], [23.8, 12], [25.6, 21], [27.4, 31], [31, 42], [36, 56]].map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(150);
export function creekAt(x: number, z: number): { dist: number; k: number; side: number } {
  let best = 0;
  let bd = Infinity;
  creek.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
  const [p, q] = [creek[Math.min(149, best)]!, creek[Math.min(149, best) + 1]!];
  return { dist: Math.sqrt(bd), k: best / 150, side: (x - p.x) * (q.z - p.z) - (z - p.z) * (q.x - p.x) > 0 ? -1 : 1 };
}
export const creekPoint = (k: number) => { const i = Math.min(149, Math.floor(k * 150)); const [p, q] = [creek[i]!, creek[i + 1]!]; const l = p.distanceTo(q) || 1; return { x: p.x, z: p.z, tx: (q.x - p.x) / l, tz: (q.z - p.z) / l }; };
export const CREEK_HALF = 1.65;

// ── 鼴鼠列車：繞空地一圈的環，兩頭鑽進樹根，從樹洞底下接起來 ──
const loop = new CatmullRomCurve3(([
  [-8.7, -0.75, 8.6], [-7, -0.3, 11.6], [-6.3, -0.14, 15], [-7, -0.12, 19.6], [-6.6, -0.1, 24.4], [-3.2, -0.08, 30], [2.6, -0.05, 35], [9.6, -0.02, 38.4], [16, 0, 37.4], [20, 0.02, 32.4], [20.6, 0.02, 26], [18.8, 0, 19.4], [15.6, -0.08, 13.8], [12, -0.3, 10],
  [9.5, -0.8, 7.2], [7.2, -2, 4.2], [4, -3.25, 1.6], [0, -3.6, 0.7], [-3.8, -3.25, 1.8], [-7, -2, 4.8],
] as const).map(([x, y, z]) => new Vector3(x, y, z)), true, 'centripetal');
const LN = 520;
const lps = loop.getSpacedPoints(LN);
const LOOP = loop.getLength();
export const TRACK: Line = {
  LENGTH: LOOP,
  at(d: number): LinePoint {
    const f = ((((d % LOOP) + LOOP) % LOOP) / LOOP) * LN;
    const i = Math.min(LN - 1, Math.floor(f));
    const [a, b, c] = [lps[i]!, lps[i + 1]!, lps[(i + 2) % LN]!];
    const u = f - i;
    const dir = b.clone().sub(a).normalize().lerp(c.clone().sub(b).normalize(), u).normalize();
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, tx: dir.x, ty: dir.y, tz: dir.z };
  },
  nearest(x: number, z: number) {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < LN; i += 1) { const p = lps[i]!; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    return { d: (best / LN) * LOOP, dist: Math.sqrt(bd) };
  },
};
// 東邊進洞、西邊出洞（d），中間在地底下；車站停在哪裡（車頭）
export const PORTAL_E = TRACK.nearest(9.9, 7.6).d;
export const PORTAL_W = LOOP - 0.2;
export const STATION = TRACK.nearest(-6.5, 16.6).d;
export const inTunnel = (d: number) => { const q = ((d % LOOP) + LOOP) % LOOP; return q > PORTAL_E && q < PORTAL_W; };

// ── 地面本來的樣子 ──
export function landAt(x: number, z: number): number {
  const out = Math.hypot(x - 4, z - 14);
  const wild = smooth(17, 27, out);
  let y = (noise(x * 0.16 + 3, z * 0.16) * 0.8 + noise(x * 0.45 + 9, z * 0.45) * 0.22) * (0.16 + 0.84 * wild);
  y += 0.05 * Math.max(0, out - 26) + noise(x * 0.05 + 20, z * 0.05) * 2.2 * smooth(26, 50, out);
  // 樹腳慢慢隆起來
  const r = Math.hypot(x, z);
  y += 0.5 * (1 - smooth(8.5, 13.5, r)) * smooth(0.2, 0.9, Math.abs(Math.atan2(x, z)));
  // 瀑布後面的岩台
  const [fx, fz] = [x - FALLS.x, FALLS.z - z];
  const cliff = smooth(0.3, 2.6, fz + noise(x * 0.4, 2) * 0.5) * (1 - smooth(9, 19, Math.abs(fx)));
  y += (FALLS.top - y) * cliff;
  if (cliff < 0.5) {
    const c = creekAt(x, z);
    y = WATER - 0.55 + (y - WATER + 0.55) * smooth(CREEK_HALF - 0.8, CREEK_HALF + 1.5, c.dist + noise(x * 0.5, z * 0.5) * 0.35);
  }
  const q = TRACK.nearest(x, z);
  if (!inTunnel(q.d)) y += (TRACK.at(q.d).y - 0.12 - y) * (1 - smooth(1.5, 3.6, q.dist));
  return y;
}

export const PATH = makePath({
  points: [
    [9.5, 29], [7.1, 24.5], [4.7, 20], [2.6, 16], [1, 12.2], [0.15, 8.6], [0, 5], [0.1, 2], [0.9, -1], [2.3, -3.9], [3.7, -6.4],
    ...wind, [-10.55, 4], [-11.1, 9], [-11.8, 15], [-12.4, 20], [-12.5, 24], [-11.6, 28.4], [-8.9, 31.9], [-5.4, 33.8], [-1.4, 34.6],
  ],
  profile,
  halfWidth: (s) => 2.75 - 0.65 * smooth(AT.mouth - 3, AT.mouth, s) + 0.1 * bump(AT.room - 3, AT.room + 3, 1.5, s) - 0.85 * smooth(AT.back - 2.6, AT.back - 0.6, s) + 0.4 * bump(AT.back + 1.6, AT.porch, 0.8, s) + 0.1 * smooth(AT.up0, AT.up0 + 1, s)
    + 0.9 * bump(AT.look - 2.6, AT.look + 2.6, 1.4, s) - 0.4 * bump(AT.br0, AT.br1, 0.5, s) + 1.65 * bump(AT.west - 2.8, AT.west + 2.8, 1.1, s) + 1.7 * smooth(AT.east - 4.2, AT.east - 2.8, s) - 3 * smooth(end + 0.3, end + 0.9, s),
  // 給鏡頭用的地面：樓上的路旁邊先假裝還有地板，再慢慢掉到真的地面，鏡頭才不會沉下去
  slope: ({ x, z, near: { s }, base, d }) => {
    const land = Math.max(-1, landAt(x, z));
    return s > AT.up0 ? Math.max(land, base + (land - base) * smooth(2.6, 8, d)) : base + (land - base) * smooth(0, 3, d);
  },
});
{
  const at = (x: number, z: number) => PATH.nearest(x, z).s;
  end = PATH.LENGTH;
  Object.assign(AT, { mouth: at(0.1, 8.4), room: at(0.3, 0.8), back: at(3.6, -6.3), porch: at(4.6, -10.6), up0: at(2.4, -12.2), up1: at(-10.4, 0), look: at(-10.7, 5), br0: at(-11.05, 8.6), br1: at(-11.98, 16.6), west: at(-12.5, 22.4), east: end - 3.6 });
  profile.push([AT.up0, 0], [AT.up1, TOP], [AT.br0, TOP]);
  for (let k = 1; k < 10; k += 1) profile.push([AT.br0 + ((AT.br1 - AT.br0) * k) / 10, TOP - 0.5 * 4 * (k / 10) * (1 - k / 10)]);
  profile.push([AT.br1, TOP], [AT.west + 4, TOP], [AT.east - 5, TOP + 0.5], [400, TOP + 0.5]);
}
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
export const onBridge = (s: number) => s > AT.br0 && s < AT.br1;
// 樓梯一階多長（跟引擎算腳步的一樣）
export const STEP = 0.42;

// 畫出來的地面：樹洞裡鋪了地板、樓上的路是架高的
export function meshAt(x: number, z: number, near: Near = nearest(x, z)): number {
  const land = landAt(x, z);
  const { s, dist } = near;
  if (Math.hypot(x, z) < 7.4) return -0.4;
  if (s > AT.up0 + 0.5) return land;
  const y = land * smooth(0, 3, Math.max(0, dist - halfWidth(s)));
  return s > AT.mouth - 0.6 && dist < halfWidth(s) + 0.7 ? Math.min(y, -0.22) : y;
}

// ── 吊橋輕輕晃：畫面（shader）和走在上面的人用同一個算法 ──
export const swing = { t: 0, k: 0.035 };
export const bounce = (u: number, t: number, k: number) => Math.sin(Math.PI * u) * k * (Math.sin(t * 2.1 + u * 5) + 0.55 * Math.sin(t * 3.3 - u * 9));
export const stepY = (s: number): number => {
  if (s > AT.up0 && s < AT.up1) return heightAt(AT.up0 + (Math.floor((s - AT.up0) / STEP) + 1) * STEP);
  const y = heightAt(s) + 0.02;
  return onBridge(s) ? y + bounce((s - AT.br0) / (AT.br1 - AT.br0), swing.t, swing.k) : y;
};
