// 雲頂試煉塔的路線：擂台大門 → 天穹擂台（順著觀眾席外圈，從南邊經過西邊繞到北邊）→ 側門 → 貼著塔身往上繞的石階 → 頂樓露台（繞過登頂碑，走到看夕陽的長椅中間）。
// 方位 b 用度數：0 是北（-z）、往右轉是正；2D 地圖的上面就是北。
import { makePath, smooth } from '../path';

const D = Math.PI / 180;
export interface XZ { x: number; z: number }
export const polar = (c: XZ, b: number, r: number): XZ => ({ x: c.x + Math.sin(b * D) * r, z: c.z - Math.cos(b * D) * r });

// 擂台大廳：r 牆裡面、out 牆外面、lane 走道中間；牆高、圓頂裡面最高
export const HALL = { x: 0, z: 0, r: 15, out: 16, lane: 11.6, wall: 6, dome: 4.6 };
// 大門（南）和通往石階的側門（東北）：方位、半寬、拱從多高開始
export const GATE = { b: 180, half: 2.95, spring: 2.5 };
export const DOOR = { b: 25.2, half: 2.1, spring: 2.3 };
// 大門外面的門廳，到 z = back 為止
export const PORCH = { half: 2.95, spring: 2.5, back: 28.6, piers: [17.4, 20.8, 24.2, 27.4] };
// 上面那截塔：r 塔壁、stair 石階中間
export const UP = { x: 0, z: -29, r: 12, stair: 13.9 };
export const TOP = 9.6;
// 夕陽在哪個方位、長椅朝哪邊
export const SUN_B = -60;
export const BENCH_B = -50;
// 下沉式擂台：觀眾席外圈、每階多寬、低多少、幾階；中間的檯子
export const RING = { r: 9.8, step: 0.975, drop: 0.42, tiers: 4, stage: 3.7, high: 0.9 };
export const PIT_Y = -RING.drop * RING.tiers;
export const STAGE_Y = PIT_Y + RING.high;
export const tierR = (k: number) => RING.r - RING.step * k;
// 玻璃電梯：掛在塔的西邊，face 是車廂正面（玻璃大窗）朝哪邊；停兩層
export const LIFT = { b: -100, r: 14.55, face: -76, top: TOP, base: -31, half: 1.35, deep: 1.5 };
export const LIFT_AT = polar(UP, LIFT.b, LIFT.r);
// 雲海平均的高度
export const CLOUD_Y = -11.5;

type P = [number, number];
const xz = (p: XZ): P => [p.x, p.z];
// 先在門廳裡直直往前走（正面看到擂台），過了大門再往左彎進走道（半徑 4.5）
const pts: P[] = [[0, 22.4], [0, 21], [0, 19.5], [0, 18], [0, 16.7], [0, 15.5]];
for (const h of [20, 40, 58, 74]) pts.push([-4.5 + 4.5 * Math.cos(h * D), 15.46 - 4.5 * Math.sin(h * D)]);
for (let b = 202.8; b <= 368; b += 11.8) pts.push(xz(polar(HALL, b, HALL.lane)));
// 往左轉出側門（半徑 5）
for (const h of [80, 57, 34]) pts.push([2.31 + 5 * Math.cos(h * D), -16.44 + 5 * Math.sin(h * D)]);
pts.push([8.99, -17.42]);
for (let b = 124; b >= 36; b -= 11) pts.push(xz(polar(UP, b, UP.stair)));
// 石階頂端往左轉進露台
for (const h of [-85, -115, -142, -168]) pts.push([6.52 + 2.8 * Math.cos(h * D), -37.98 + 2.8 * Math.sin(h * D)]);
pts.push([3.85, UP.z - 7.4], [4.35, UP.z - 4.4]);
for (let b = 82; b <= 278; b += 24.5) pts.push(xz(polar(UP, b, 4.6)));
pts.push([-4.75, UP.z - 2.9], xz(polar(UP, BENCH_B, 6.9)), xz(polar(UP, BENCH_B, 9.5)));

// 沿路的地方（路量好以後填進來）：出側門、石階開始、石階結束、進到露台
export const AT = { door: 0, up0: 0, up1: 0, roof: 0 };
const profile: [number, number][] = [[0, 0]];
let end = Infinity;
export const PATH = makePath({
  points: pts,
  profile,
  halfWidth: (s) => {
    const hall = 2.3 - 0.6 * smooth(2, 5, s);
    if (s < AT.up0) return hall;
    const stair = 1.7 + 1.2 * smooth(AT.roof + 0.5, AT.roof + 6, s);
    return stair - 1 * smooth(end - 7, end - 3, s);
  },
  // 鏡頭用的「地面」：到了塔外面也跟路一樣高，鏡頭才不會掉到腳底下
  slope: ({ base }) => base,
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  const at = (p: XZ) => nearest(p.x, p.z).s;
  AT.door = at({ x: 6.75, z: -14.05 });
  AT.up0 = AT.door + 2.6;
  AT.up1 = at(polar(UP, 38, UP.stair));
  AT.roof = at({ x: 4.35, z: -39.8 });
  end = LENGTH;
  profile.push([AT.up0, 0], [AT.up1, TOP], [400, TOP]);
}
// 圓頂裡面離中心 r 的地方多高
export const vaultAt = (r: number) => HALL.wall + HALL.dome * Math.sqrt(Math.max(0, 1 - (r / HALL.r) ** 2));
// 人踩在石階的踏面上
export const stepY = (s: number) => heightAt(Math.floor(s / 0.42) * 0.42 + 0.21) + 0.02;
