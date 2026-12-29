// 苗栗舊山線的路線：勝興老街 → 穿過站房 → 右轉到月台 → 下到鐵道旁的空地 → 紅磚隧道（跟鐵道自行車共用一個大洞，中間隔欄杆）→ 出隧道，龍騰斷橋在正前方 → 油桐樹下 → 架在山谷上的觀景台。
// 隧道沿著 +x；斷橋、鐵橋斜斜地跨過山谷，自己有一套座標：u 沿著橋、v 往觀景台那邊。
import { type Near, makePath, noise, smooth } from '../path';
import { makeLine } from '../rail';

// 老街、月台的高度；鐵道、隧道是 0；觀景台
export const TOWN_Y = 0.55;
export const TRACK_Y = -0.16;
export const DECK_Y = -1.2;
export const FLOOR_Y = -10;
export const WATER_Y = -10.25;

// ── 隧道：洞的中心線在路的左邊一點，左半邊是鐵軌 ──
export const TUN = { x0: -16, x1: 0, z: -1.75, half: 3.7, spring: 2.05, top: 5.35 };
export const inHill = (x: number) => x > TUN.x0 && x < TUN.x1;
// 站房（中心的 x、正面和背面的 z）、店面離路中間多遠
export const STREET_X = -42;
export const STATION = { front: 12.5, back: 7.5 };
export const FRONT = 3.7;
export const PLATFORM = { x0: -54, x1: -24.6, z0: -2.45, z1: 7.4 };

// ── 橋 ──
export const DIR = { x: 0.5766, z: 0.817 };
export const AXIS = { x: 38, z: 1 };
export const bridgeAt = (u: number, v: number) => ({ x: AXIS.x + DIR.x * u - DIR.z * v, z: AXIS.z + DIR.z * u + DIR.x * v });
export const BRIDGE_RY = Math.atan2(-DIR.z, DIR.x);
// 五座橋墩（2D 的順序，由左到右）；鐵橋在斷橋後面
export const PIERS = [-12.6, -5.4, 1.8, 9, 16.2];
export const IRON_V = -16;
const iron = (u: number): [number, number, number] => { const q = bridgeAt(u, IRON_V); return [q.x, TRACK_Y, q.z]; };

// 鐵軌：月台西邊 → 月台 → 隧道 → 往左繞過斷橋的橋台 → 鐵橋 → 對岸的山裡
export const TRACK = makeLine([
  [-104, TRACK_Y, -20], [-86, TRACK_Y, -12.4], [-70, TRACK_Y, -6.4], [-58, TRACK_Y, -3.9], [-46, TRACK_Y, -3.7], [-34, TRACK_Y, -3.7], [-22, TRACK_Y, -3.7], [-10, TRACK_Y, -3.7], [0, TRACK_Y, -3.7], [4.6, TRACK_Y, -4.3], [9.2, TRACK_Y, -6.6], [14, TRACK_Y, -11.4], [18.6, TRACK_Y, -18], [23.4, TRACK_Y, -24.6], [29.4, TRACK_Y, -28.6], [35.4, TRACK_Y, -28.4],
  iron(-18.4), iron(-12), iron(-4), iron(4), iron(12), iron(20), iron(28), iron(36), [79, TRACK_Y, 35], [84, TRACK_Y, 48], [86, TRACK_Y, 64],
], 620);
const dOf = (u: number) => { const q = bridgeAt(u, IRON_V); return TRACK.nearest(q.x, q.z).d; };
export const IRON = { from: dOf(-17), to: dOf(27), truss0: dOf(-13), truss1: dOf(3.4), stop: dOf(15) };
export const TUN_D = [TRACK.nearest(TUN.x0, -3.7).d, TRACK.nearest(TUN.x1, -3.7).d] as const;

// ── 魚藤坪溪 ──
export const RIVER = makeLine([
  [92, 0, -92], [86, 0, -74], [79, 0, -54], [70, 0, -36], [60, 0, -20], [51.4, 0, -9.4], [44, 0, -4.8], [37, 0, -0.4], [33.4, 0, 7], [33.2, 0, 17], [36.6, 0, 28], [44, 0, 42], [55, 0, 58], [68, 0, 78], [80, 0, 100],
], 300);
export const riverHalf = (d: number) => 1.75 + 0.35 * Math.sin(d * 0.31) + 0.25 * Math.sin(d * 0.83 + 1);

// 沒有路、沒有鐵軌的時候地面長什麼樣子
export function landAt(x: number, z: number): number {
  const n = noise(x * 0.13 + 3, z * 0.13) * 0.8 + noise(x * 0.42 + 9, z * 0.42) * 0.22;
  const q = TRACK.nearest(x, z);
  const p = TRACK.at(q.d);
  // 鐵道左邊（北邊）是山坡
  const left = (x - p.x) * p.tz - (z - p.z) * p.tx;
  const north = Math.min(17, Math.max(0, left - 3.4) * 0.62) * (1 - smooth(IRON.from - 12, IRON.from + 4, q.d));
  // 隧道穿過的山：往南是一整片油桐花山坡
  const ridge = 9.6 * smooth(-33, -17.5, x) * (1 - smooth(-0.5, 17, x - 0.1 * Math.max(0, z - 10)));
  const town = (1 - smooth(-30, -24, x)) * smooth(-62, -56, x) * (1 - smooth(50, 58, z));
  let y = Math.max(north, ridge) + (town > 0 ? 0.4 * town : 0);
  // 老街外圍的山
  y += Math.min(15, Math.max(0, -58 - x) * 0.4 + Math.max(0, z - 52) * 0.42) * (1 - smooth(-10, 14, x));
  y += Math.max(0, z - 30) * 0.2 * smooth(-22, -10, x) * (1 - smooth(4, 22, x));
  y += n * (1 - town) * smooth(0.5, 4, Math.abs(z + 2) + Math.max(0, x));
  // 山谷：左岸寬寬地斜下去，右岸陡一點，過了河是山
  const r = RIVER.nearest(x, z);
  const c = RIVER.at(r.d);
  const west = (x - c.x) * c.tz - (z - c.z) * c.tx < 0;
  const wide = west ? 32 - 8.5 * smooth(2, 11, z) + 4 * smooth(26, 40, z) : 21;
  if (!west) y += Math.min(19, Math.max(0, r.dist - 18) * 0.42);
  y = FLOOR_Y + n * 0.35 + (y - FLOOR_Y) * smooth(west ? 6 : 5, wide, r.dist);
  // 河床
  return y - 0.8 * (1 - smooth(riverHalf(r.d) - 0.6, riverHalf(r.d) + 1.1, r.dist));
}
// 往上切、往下填：路和鐵軌旁邊的坡
const cut = (land: number, floor: number, d: number, up = 1.35) => (land > floor ? Math.min(land, floor + d * up) : floor + (land - floor) * smooth(0, 4.2, d));
function groundLand(x: number, z: number, base: number, d: number, near: Near): number {
  const onDeck = near.s > S.deck;
  // 出了隧道，右手邊的油桐花山坡比較緩
  const up = 1.35 - 0.93 * smooth(0.6, 6, x) * smooth(1, 4, z);
  if (inHill(x) && Math.abs(z - TUN.z) < 24) return landAt(x, z);
  const q = TRACK.nearest(x, z);
  let y = landAt(x, z);
  // 出隧道的左前方（步道和鐵軌中間）不留小土丘，斷橋才看得完整
  if (near.lat < 0 && x > 0 && near.s < S.deck + 4) { const p = TRACK.at(q.d); if ((x - p.x) * p.tz - (z - p.z) * p.tx < 0) y = Math.min(y, base - 0.12 - d * 0.1); }
  if (q.d < IRON.from + 1 || q.d > IRON.to - 1) y = cut(y, TRACK_Y - 0.3, Math.max(0, q.dist - 1.9));
  // 觀景台是架高的：下面是原來的山坡，靠山那邊挖掉
  return onDeck ? Math.min(y, base - 0.3 + d * up) : cut(y, base, d, up);
}

// tung：油桐樹下的小空地
const S = { ramp0: 0, ramp1: 0, in: 0, out: 0, tung: 0, deck: 0, end: 0 };
const profile: [number, number][] = [[0, TOWN_Y]];
export const PATH = makePath({
  points: [
    [-42, 36], [-42, 30], [-42, 24], [-42, 18], [-42, 12], [-42, 6], [-41.26, 2.75], [-39.25, 0.74], [-36.5, 0], [-31, 0], [-25, 0], [-19, 0], [-13, 0], [-7, 0], [0, 0], [4, 0.35], [8, 2], [11, 5.2], [13, 9.6], [14.2, 14.1], [16.2, 17.8], [19.6, 18.9], [22.8, 17.2], [25.8, 15.1],
  ],
  profile,
  halfWidth: (s) => 3.2 - 1 * smooth(21.8, 23.2, s) + 0.3 * smooth(29.4, 31.4, s) + 2.5 * smooth(S.ramp1 - 1, S.ramp1 + 0.6, s) - 3.45 * smooth(S.in - 4.2, S.in - 0.6, s)
    + 1.75 * smooth(S.tung - 3.6, S.tung - 1.8, s) * (1 - smooth(S.tung + 1.8, S.tung + 3.6, s)) + 0.7 * smooth(S.out + 0.4, S.out + 3, s) + 0.85 * smooth(S.end - 7, S.end - 4.6, s),
  slope: ({ x, z, near, base, d }) => {
    const { s, lat } = near;
    if (s > S.in - 0.5 && s < S.out + 0.5 && Math.abs(lat + 1.75) < 4.2) return base;
    if (x > PLATFORM.x0 && x < PLATFORM.x1 && z > PLATFORM.z0 && z < PLATFORM.z1 + 0.5) return TOWN_Y - 0.1;
    return groundLand(x, z, base, d, near);
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  const at = (x: number, z: number) => PATH.nearest(x, z).s;
  S.end = LENGTH;
  S.ramp0 = at(-24.8, 0);
  S.ramp1 = at(-21.4, 0);
  S.in = at(TUN.x0, 0);
  S.out = at(TUN.x1, 0);
  S.tung = at(12.6, 8.8);
  S.deck = LENGTH - 12.2;
  profile.push([S.ramp0, TOWN_Y], [S.ramp1, 0], [S.out + 5, 0], [S.deck - 1.5, DECK_Y], [400, DECK_Y]);
}
export const SP: Readonly<typeof S> = S;

// 畫出來的地面：鋪了石板、水泥、木板的地方都比走的地方低
export function meshAt(x: number, z: number, near: Near): number {
  if (x > PLATFORM.x0 - 0.6 && x < -21 && z > -6.4 && z < 13.5) return Math.min(-0.5, landAt(x, z));
  if (Math.abs(x - STREET_X) < 8.8 && z > 6 && z < 48) return Math.min(TOWN_Y - 0.2, landAt(x, z));
  // 隧道口：山坡從牆頂往上長
  if (inHill(x) && Math.abs(z - TUN.z) < 13) return Math.min(landAt(x, z), 7.25 + 0.85 * Math.min(x - TUN.x0, TUN.x1 - x));
  const { s, dist } = near;
  return groundLand(x, z, heightAt(s) - (s < 23 ? 0.2 : 0.06), Math.max(0, dist - halfWidth(s)), near);
}
