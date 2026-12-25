// 魔法世界（浮空書院）的路線：傳送陣 → 三家店的廣場 → 星光大樹和星象儀 → 穿過大書塔 → 星空露台 → 小吊橋 → 雲海小島。往前走是 -z。
import type { Vector3 } from 'three';
import { makePath, noise, smooth } from '../path';

// 大書塔：中心、裡面的半徑、外牆的半徑、石台的半徑、裡面地板的高度
export const TOWER = { x: 0, z: -16, rin: 9.5, rout: 11, plinth: 12, floor: 0.5 };
// 門（南北各一個）：半寬、拱從哪裡開始、拱頂（離塔裡的地板）
export const DOOR = { half: 2, spring: 2.9, top: 4.7 };
export const doorTop = (x: number): number => DOOR.spring + (DOOR.top - DOOR.spring) * Math.sqrt(Math.max(0, 1 - (x / DOOR.half) ** 2));

export const PORTAL = { x: 0, z: 40.5, r: 3 };
export const TREE = { x: -12.4, z: 3.6 };
export const POND = { x: -14.2, z: 12.6, rx: 3.6, rz: 2.3 };
export const ORRERY = { x: 10.2, z: 5, r: 4.7 };
export const STACK = { x: -8.6, z: -2.4 };
export const TENT = { x: -9.4, z: 20.4, ry: 1.12 };
// 三家店（跟 MAGIC_SHOPS 同一個順序）
export const SHOPS = [
  { x: -8.6, z: 31.4, ry: 1.0 },
  { x: 8.6, z: 31.8, ry: -1.0 },
  { x: 9, z: 20.6, ry: -1.1 },
] as const;
// 星空露台的木地板、會飛的大書停的地方
export const DECK = { x0: -8, x1: 12.4, z0: -24, z1: -45, y: 0.48 };
export const DAIS = { x: 5.7, z: -1.5, r: 1.7 };

// 兩座島：中心、半徑、底下垂多深
export interface Isle { x: number; z: number; rx: number; rz: number; y: number; depth: number; seed: number }
export const MAIN: Isle = { x: 0, z: 2, rx: 24, rz: 50, y: 0, depth: 24, seed: 4 };
export const ISLET: Isle = { x: 31.8, z: -53.6, rx: 7, rz: 6.6, y: 0.3, depth: 8, seed: 9 };
export const CLOUD_Y = -15;
export const edge = (a: number, seed: number) => 1 + 0.035 * Math.sin(3 * a + seed) + 0.025 * Math.sin(5 * a + seed * 1.7) + 0.012 * Math.sin(11 * a + seed * 0.3);
// 離島中心多遠：0 是中心、1 是邊緣
export function rimOf(i: Isle, x: number, z: number): number {
  const [u, v] = [(x - i.x) / i.rx, (z - i.z) / i.rz];
  return Math.hypot(u, v) / edge(Math.atan2(v, u), i.seed);
}
export function rimAt(i: Isle, a: number, k = 1): { x: number; z: number } {
  const e = edge(a, i.seed) * k;
  return { x: i.x + Math.cos(a) * i.rx * e, z: i.z + Math.sin(a) * i.rz * e };
}

// 上塔的三階、吊橋的兩頭
export const TREAD = 0.42;
export const STAIRS = { from: 0, to: 0 };
export const BRIDGE = { a: { x: 12.3, z: -38.8 }, b: { x: 26.8, z: -49 }, from: 0, to: 0, sag: 0.7, len: 0 };
BRIDGE.len = Math.hypot(BRIDGE.b.x - BRIDGE.a.x, BRIDGE.b.z - BRIDGE.a.z);
const mix = (k: number): [number, number] => [BRIDGE.a.x + (BRIDGE.b.x - BRIDGE.a.x) * k, BRIDGE.a.z + (BRIDGE.b.z - BRIDGE.a.z) * k];
const profile: [number, number][] = [[0, 0]];
const RISE = TOWER.floor / 3;
const marks = { hall: [0, 0], deck: 0 };
export const PATH = makePath({
  points: [
    [0, 43], [0, 38], [0, 33], [0, 27], [-0.5, 21], [-0.9, 15], [-0.6, 9], [0, 3.5], [0, -1], [0, -6], [0, -12], [0, -20], [0, -26], [0, -30.5], [0.7, -34.2], [3.2, -36.8], [7.4, -37.9],
    [BRIDGE.a.x, BRIDGE.a.z], mix(0.33), mix(0.67), [BRIDGE.b.x, BRIDGE.b.z], [29.6, -51.6], [31.8, -54.2],
  ],
  profile,
  halfWidth: (s) => {
    // 傳送陣兩邊有石柱，窄一點才不會卡住
    const open = 3.4 + 0.6 * smooth(5.2, 9, s) + 1 * smooth(20, 27, s);
    const door = 1.75;
    if (s < marks.hall[0]! - 1.2) return open + (door + 0.6 - open) * smooth(STAIRS.from - 3.5, STAIRS.from, s);
    if (s < marks.hall[1]! + 1.2) {
      const k = smooth(marks.hall[0]! + 0.4, marks.hall[0]! + 2.4, s) * (1 - smooth(marks.hall[1]! - 2.4, marks.hall[1]! - 0.4, s));
      return door + 0.6 + 0.6 * k;
    }
    if (s < BRIDGE.from) return 2.35 + 2.3 * smooth(marks.hall[1]! + 1.2, marks.hall[1]! + 5, s) * (1 - smooth(BRIDGE.from - 4, BRIDGE.from - 0.4, s)) - 1 * smooth(BRIDGE.from - 3, BRIDGE.from - 0.3, s);
    return s < BRIDGE.to ? 1.35 : 1.35 + 1.5 * smooth(BRIDGE.to + 0.3, BRIDGE.to + 3, s);
  },
  // 鏡頭用的「地面」：島外面也跟路一樣高，鏡頭才不會掉到腳底下（畫出來的島另外算）
  slope: ({ base }) => base,
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
STAIRS.from = nearest(0, -2.95).s;
STAIRS.to = STAIRS.from + TREAD * 3;
marks.hall = [nearest(0, TOWER.z + TOWER.rin).s, nearest(0, TOWER.z - TOWER.rin).s];
export const HALL = { from: marks.hall[0]!, to: marks.hall[1]! };
BRIDGE.from = nearest(BRIDGE.a.x, BRIDGE.a.z).s;
BRIDGE.to = nearest(BRIDGE.b.x, BRIDGE.b.z).s;
export const deckAt = (u: number) => TOWER.floor + (ISLET.y - TOWER.floor) * u - BRIDGE.sag * 4 * u * (1 - u);
profile.push([STAIRS.from, 0], [STAIRS.to, TOWER.floor], [BRIDGE.from, TOWER.floor]);
for (let k = 1; k <= 12; k += 1) profile.push([BRIDGE.from + ((BRIDGE.to - BRIDGE.from) * k) / 12, deckAt(k / 12)]);
profile.push([400, ISLET.y]);

// 吊橋輕輕晃：畫面（shader）和走在上面的人用同一個算法
export const swing = { t: 0, k: 0.03 };
export const SWAY = 'transformed.y += sin(3.14159 * bu) * uK * (sin(uTime * 1.7 + bu * 5.) + .5 * sin(uTime * 2.9 - bu * 9.));';
export function stepY(s: number): number {
  if (s < STAIRS.from) return 0.02;
  if (s < STAIRS.to) return RISE * (Math.floor((s - STAIRS.from) / TREAD) + 1) + 0.02;
  if (s > BRIDGE.from && s < BRIDGE.to) {
    const u = (s - BRIDGE.from) / (BRIDGE.to - BRIDGE.from);
    return deckAt(u) + 0.02 + Math.sin(Math.PI * u) * swing.k * (Math.sin(swing.t * 1.7 + u * 5) + 0.5 * Math.sin(swing.t * 2.9 - u * 9));
  }
  return heightAt(s) + 0.02;
}

// 哪裡鋪石頭：0 是草、1 是石頭
export function pavedAt(x: number, z: number): number {
  const n = nearest(x, z);
  const wob = noise(x * 0.8, z * 0.8) * 0.35;
  const disc = (cx: number, cz: number, r: number) => r - Math.hypot(x - cx, z - cz);
  const way = n.s > BRIDGE.from - 1 && n.s < BRIDGE.to ? -9 : Math.min(2.1, halfWidth(n.s)) - n.dist;
  return Math.min(1, Math.max(0, (Math.max(way, disc(0, 27, 6.6), disc(0, 40.5, 4.6), disc(SHOPS[0].x, SHOPS[0].z, 4), disc(SHOPS[1].x, SHOPS[1].z, 4), disc(SHOPS[2].x, SHOPS[2].z, 3.8), disc(TENT.x, TENT.z, 3), disc(0, 2, 5.6), disc(ORRERY.x, ORRERY.z, ORRERY.r + 0.9), disc(TOWER.x, TOWER.z, 14)) + wob + 0.3) / 0.9));
}
// 地面高度：鋪石頭的地方是平的，草地有一點起伏，邊緣往下彎
export function topAt(i: Isle, x: number, z: number): number {
  const u = rimOf(i, x, z);
  const wild = 1 - pavedAt(x, z);
  const pond = i === MAIN ? smooth(1, 1.7, Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz)) : 1;
  const bump = noise(x * 0.16 + i.seed, z * 0.16) * 0.32 + noise(x * 0.5, z * 0.5 + i.seed) * 0.1;
  return i.y + (bump + 0.08) * wild * pond * (1 - smooth(0.82, 0.98, u)) - 0.6 * smooth(0.88, 1, u) ** 2;
}

// ── 鏡頭：人在塔裡就留在塔裡（從門看進來、看出去的可以在外面）；人在外面不要鑽進塔身 ──
export const inHall = (x: number, z: number, r = TOWER.rin) => Math.hypot(x - TOWER.x, z - TOWER.z) < r;
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const eye = me.y + 1.2;
  const [mx, mz] = [me.x - TOWER.x, me.z - TOWER.z];
  const [dx, dz] = [cam.x - me.x, cam.z - me.z];
  const mr = Math.hypot(mx, mz);
  const cr = Math.hypot(cam.x - TOWER.x, cam.z - TOWER.z);
  const high = cam.y > me.y + 4;
  // 視線穿過門：在門洞的兩頭都沒碰到牆
  const through = (sign: number) => {
    for (const r of [TOWER.rin - 0.3, TOWER.rout + 0.1]) {
      // 人和鏡頭在這圈牆的同一邊：不用穿過去
      if (cr > r === mr > r) continue;
      const k = (sign * Math.sqrt(r * r - DOOR.half ** 2) - mz) / (dz || 1e-6);
      if (k <= 0 || k >= 1) return false;
      const [x, y] = [mx + dx * k, eye + (cam.y - eye) * k - TOWER.floor];
      if (Math.abs(x) > DOOR.half - 0.42 || y > doorTop(x) - 0.35) return false;
    }
    return Math.abs(cr) > TOWER.rout + 0.3 || cr < TOWER.rin - 0.3 || (Math.abs(cam.x - TOWER.x) < DOOR.half - 0.45 && cam.y - TOWER.floor < doorTop(cam.x) - 0.4);
  };
  if (mr < TOWER.rin) {
    const room = high ? 8 : 8.75;
    if (cr <= room || through(Math.sign(dz))) return;
    if (mr >= room - 0.2) { const k = Math.max(0.15, Math.min(1, (room - 0.2) / cr)); cam.x = TOWER.x + (cam.x - TOWER.x) * k; cam.z = TOWER.z + (cam.z - TOWER.z) * k; return; }
    const [a, b, c] = [dx * dx + dz * dz, mx * dx + mz * dz, mr * mr - room * room];
    const k = Math.min(1, (-b + Math.sqrt(Math.max(0, b * b - a * c))) / (a || 1));
    cam.set(me.x + dx * k, high ? cam.y : eye + (cam.y - eye) * k + (1 - k) * 0.5, me.z + dz * k);
    return;
  }
  // 人在塔外、鏡頭要去的地方在塔裡（剛走出門、從上面看）
  if (cr < TOWER.rout + 0.7 && mr > TOWER.rout + 0.6 && cam.y < 34 && !(!high && through(Math.sign(mz)))) {
    const out = TOWER.rout + 1.2;
    const k = out / Math.max(0.5, cr);
    if (high) { const side = Math.abs(cam.x) < 0.3 ? 1 : Math.sign(cam.x); const a = Math.atan2(mx, mz) + side * 0.42; cam.set(TOWER.x + Math.sin(a) * (out + 2.4), cam.y, TOWER.z + Math.cos(a) * (out + 2.4)); } else { cam.x = TOWER.x + (cam.x - TOWER.x) * k; cam.z = TOWER.z + (cam.z - TOWER.z) * k; }
  }
}
