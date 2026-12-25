// 屏東海生館：大廳 → 台灣水域館的走道（左邊一整面水族箱）→ 海底隧道（慢慢往右彎）→ 大洋池（階梯座位往下、最前面是大玻璃）。
// 全部在室內：每一段有自己的寬和天花板，鏡頭只能待在裡面（confine）。
import type { Vector3 } from 'three';
import { makePath, smooth } from '../path';

type V3 = [number, number, number];

// 每一段：從 s 哪裡到哪裡、左右的牆（lat）、天花板的高度
export const LOBBY = { from: -7.5, to: 14, lo: -6.5, hi: 6.5, top: 7.2 };
export const GALLERY = { from: 14, to: 37, lo: -3.5, hi: 6, top: 4.6 };
// 走道左邊的水族箱：玻璃上下緣、裡面多深
export const TANK = { from: 15.2, to: 35.4, y0: 0.6, y1: 4.1, depth: 5.6 };
// 透明隧道：半寬、直的牆到多高、拱頂；foyer 是接到大洋池的一小段暗暗的通道
export const TUBE = { from: 37, to: 62, foyer: 66, half: 2.1, sill: 0.45, spring: 1.4, top: 3.55 };
// 隧道外面的水：半寬、水面
export const POOL = { half: 11, top: 8.6 };
export const HALL = { from: 66, glass: 82.6, half: 9, top: 7.7 };
// 大玻璃：半寬、上下緣；後面的水
export const PANE = { half: 8, y0: -1.35, y1: 6.65 };
export const OCEAN = { half: 13, depth: 17, y0: -2.3, y1: 8.6 };
// 階梯：每一階的邊緣在哪、降多少
export const EDGES = [70, 71.6, 73.2, 74.8];
export const DROP = 0.45;
// 走道上的半階有多深
export const TREAD = 0.5;

// 直直走 40 公尺，在隧道裡往右彎 40 度，再直直走到玻璃前
const points: [number, number][] = [];
{
  let x = 0;
  let z = 8;
  for (let i = 0; i <= 816; i += 1) {
    if (i % 34 === 0) points.push([x, z]);
    const a = 0.7 * smooth(40, 61, i / 10);
    x += Math.sin(a) * 0.1;
    z -= Math.cos(a) * 0.1;
  }
}
const profile: [number, number][] = [[-20, 0]];
EDGES.forEach((s, i) => {
  profile.push([s, -DROP * i], [s + 0.02, -DROP * (i + 0.5)], [s + TREAD, -DROP * (i + 0.5)], [s + TREAD + 0.02, -DROP * (i + 1)]);
});
profile.push([200, -DROP * EDGES.length]);

export const PATH = makePath({
  points,
  profile,
  halfWidth: (s) => (s < 40 ? 5.7 - 2.6 * smooth(11, 13.6, s) - 1 * smooth(34.4, 36.6, s) : TUBE.half + 6.4 * smooth(66.2, 67.6, s)),
  slope: ({ base }) => base,
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;

// 沿路的座標 → 世界座標
export function at(s: number, lat: number, y: number): V3 {
  const q = toWorld(s, lat);
  return [q.x, y, q.z];
}
// 拱的形狀（一圈的點）：off 往外推多少；第一點、最後一點在矮牆上緣
const ARCH_N = 14;
export function arch(off = 0, from = TUBE.sill): { lat: number; y: number; nl: number; ny: number }[] {
  const { half, spring, top } = TUBE;
  const list = [{ lat: -half - off, y: from, nl: -1, ny: 0 }];
  for (let i = 0; i <= ARCH_N; i += 1) {
    const a = Math.PI * (1 - i / ARCH_N);
    list.push({ lat: Math.cos(a) * (half + off), y: spring + Math.sin(a) * (top - spring + off), nl: Math.cos(a), ny: Math.sin(a) });
  }
  list.push({ lat: half + off, y: from, nl: 1, ny: 0 });
  return list;
}
const archTop = (lat: number, pad: number) => TUBE.spring + (TUBE.top - TUBE.spring - pad) * Math.sqrt(Math.max(0, 1 - (lat / (TUBE.half - pad * 0.5)) ** 2));

// 房間和房間中間的門：鏡頭和人在門的兩邊、視線又穿不過去的時候，鏡頭拉到人這一邊
const DOORS = [
  { s: LOBBY.to, lo: -3.5, hi: 3.5, top: 3.7 },
  { s: TUBE.from, lo: -TUBE.half, hi: TUBE.half, top: TUBE.top },
  { s: HALL.from, lo: -TUBE.half, hi: TUBE.half, top: TUBE.top },
];
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const n = nearest(cam.x, cam.z);
  let { s, lat } = n;
  const mine = nearest(me.x, me.z).lat;
  const eye = me.y + 1.1;
  for (const d of DOORS) {
    if ((s - d.s) * (me.s - d.s) >= 0) continue;
    const cross = (d.s - me.s) / (s - me.s);
    const l = mine + (lat - mine) * cross;
    const y = eye + (cam.y - eye) * cross;
    if (l > d.lo + 0.25 && l < d.hi - 0.25 && y < d.top - 0.15) continue;
    // 拉到門的這一邊
    const to = d.s + Math.sign(me.s - d.s) * 0.35;
    const k = Math.max(0, (to - me.s) / (s - me.s));
    s = me.s + (s - me.s) * k;
    lat = mine + (lat - mine) * k;
    // 貼得很近的時候抬高一點，從頭上看過去
    cam.y = Math.max(eye + (cam.y - eye) * k, eye + (1 - k) * 1.4);
  }
  s = Math.min(HALL.glass - 0.5, Math.max(LOBBY.from + 0.4, s));
  const room = s < LOBBY.to ? LOBBY : s < GALLERY.to ? GALLERY : null;
  if (room) {
    // 大廳兩邊有貨架和水母缸：鏡頭留在中間，才不會被擋住
    const busy = room === LOBBY && s > 1.6 && s < 12.8;
    const hi = busy && cam.y < 4.7 ? 2.8 : room.hi - (room === LOBBY ? 0.9 : 0.35);
    lat = Math.min(hi, Math.max(busy ? -4.8 : room.lo + (room === LOBBY ? 0.9 : 0.35), lat));
    // 大廳的天花板下面還有波浪板和燈
    cam.y = Math.min(room.top - (room === LOBBY ? 1.1 : 0.55), cam.y);
  } else if (s < HALL.from) {
    lat = Math.min(TUBE.half - 0.5, Math.max(-TUBE.half + 0.5, lat));
    cam.y = Math.min(archTop(lat, 0.4), cam.y);
  } else {
    lat = Math.min(HALL.half - 0.6, Math.max(-HALL.half + 0.6, lat));
    cam.y = Math.min(HALL.top - 0.6, cam.y);
  }
  const q = toWorld(s, lat);
  cam.x = q.x;
  cam.z = q.z;
}
