// 清境草原：鮮乳霜淇淋站 → 草坡步道（兩邊都是羊）→ 坡頂一次看到整片草原和合歡山 → 綿羊秀看台 → 看山的長椅、滇緬小館、茶屋 → 高空步道，腳下是雲海。
// 座位（跟 2D 同一組編號）：看台 0～4；坡頂的原木長椅 5、6；高空步道觀景台 7、8；茶屋露台 9～11。
// 綿羊秀照真實時間每 180 秒一場，時間表和 2D 的 pixel/qingjingArt.ts 一樣；晚上羊都在羊舍前面睡覺，沒有表演。
import {
  AdditiveBlending, CanvasTexture, Color, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, Sprite, SpriteMaterial, type ShaderMaterial, type Vector3,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { mapleTree, type Plants } from '../build';
import { airUniforms, cloudSea, dawnSky, mistBanks, setAir, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { fluff, makeFlock, makeSheepdog, type DogPose, type SheepPose } from '../sheep';
import { steam } from '../snow';
import { doorAt } from '../stall';
import { paint, woodTexture } from '../textures';
import {
  Parts, arena, barn, castle, cowTexture, entrance, fence, flames, ground, halos, hay, kiosk, logBench, meadow, mountains, pathLamp, peakAt, pines, plankTexture, road, shingleTexture, signTexture, skywalk, teahouse, terrace, trailAt, woodBench,
  wornAt, yunnan, KIOSK, type Spot,
} from './qingjingBuild';
import { ARENA, BARN, BENCH_S, BLEACHER_X, BLEACHER_Z, LENGTH, PATH, SHOW, STAGE, TEA_S, TERRACE_S, WALK_S, YUNNAN_S, hangAt, heightAt, mapX, mapZ, nearest, rimNorth, terra, toWorld } from './qingjingPath';

const DAY: Mood = { sun: '#fff0d2', sunI: 3.7, sky: '#cfe4ff', ground: '#8c9c66', hemi: 1.9, fog: '#cfe2ee', fogD: 0.0034, top: '#3f86d0', horizon: '#dcecf4', exposure: 0.98, bloom: 0.42, fill: 0.7 };
const NIGHT: Mood = { sun: '#a4bcff', sunI: 1.5, sky: '#5a78c4', ground: '#40546a', hemi: 1.75, fog: '#1d3158', fogD: 0.0042, top: '#081029', horizon: '#26406a', exposure: 1.1, bloom: 0.8, fill: 0.24 };
const SUN: [number, number, number] = [-0.7, 0.62, 0.44];
const NOON: AirColors = {
  top: '#3b80cc', mid: '#86bbe8', hor: '#d9eaf3', away: '#c3dcf0', glow: '#ffe9c4', streak: '#f8fbff', disk: [3, 2.8, 2.4], size: 0.034, at: SUN,
  lit: '#f2f6fb', shade: '#a6bcd8', deep: '#7c98bf', rim: '#fff4dc', stars: 0,
};
const MOON: AirColors = {
  top: '#071027', mid: '#122447', hor: '#335284', away: '#22396a', glow: '#46639c', streak: '#2c4272', disk: [2.3, 2.35, 2.2], size: 0.026, at: [-0.7, 0.42, 0.6],
  lit: '#8ea9dc', shade: '#34497f', deep: '#182650', rim: '#7f9cd8', stars: 1.15,
};
const CLOUD_Y = -5.5;

// ── 綿羊秀的時間表：跟 2D 的 pixel/qingjingArt.ts 同一套（那邊沒有 export，照抄秒數）──
const CYCLE = 180;
const P = { gather0: 2, gather1: 10, drive0: 12, drive1: 24, enter1: 36, shear0: 45, cut0: 48, cut1: 100, bow1: 106, back1: 110, release0: 112, release1: 134 } as const;
type Cell = readonly [number, number];
// 前 10 隻是 2D 的那 10 隻，後 10 隻是一起跑的同伴（羊群才熱鬧）。座標是 2D 的格子
const HOMES: readonly Cell[] = [
  [13.6, 11.2], [17, 12.6], [20.4, 10.8], [23.8, 13.2], [27.2, 11.4], [30.4, 13.4], [33.2, 11], [15.4, 14.6], [25.8, 15.2], [31.4, 15.6],
  [15.4, 12.9], [18.8, 11.4], [22, 12.4], [25.4, 11.9], [28.8, 12.6], [29.6, 10.9], [32, 14.4], [18.4, 14.6], [22.2, 14.5], [28.4, 14.7],
];
const PENS: readonly Cell[] = [
  [16.6, 21], [18.4, 22.6], [16.6, 24.2], [20, 24.4], [20.6, 21.4], [21.8, 23.2], [23.4, 24.4], [25.4, 23.2], [27.2, 24.3], [29.4, 22.6],
  [17.9, 20.2], [19.4, 20.9], [17.6, 23.4], [21, 22.3], [18.4, 24.6], [22.4, 21.9], [24.8, 24.5], [26.6, 23.1], [28.4, 23.4], [30.1, 24.2],
];
const COUNT = HOMES.length;
const m2 = ([x, y]: Cell): Cell => [mapX(x), mapZ(y)];
const C0 = m2([22.6, 12.6]);
const G1 = m2([17.7, 16.4]);
const GATE = m2([17.7, 18.4]);
const PEN_MID = m2([19.6, 22.9]);
const SPOT = m2([25.9, 20.5]);
const PEN = PENS.map(m2);
// 羊群的隊形：照黃金角排成一團（公尺）
const OFFSETS: Cell[] = HOMES.map((_, i) => { const a = i * 2.4; const r = Math.sqrt(i + 0.6); return [Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.12]; });
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// 平常吃草：走一小段、停下來低頭吃草，偶爾原地跳一下。wide 是走多遠（公尺）
function grazing(home: Cell, i: number, t: number, wide: Cell): SheepPose {
  const u = (t + i * 3.7) / 9;
  const seg = Math.floor(u);
  const f = u - seg;
  const pt = (s: number): Cell => [home[0] + (hash(s, i) - 0.5) * wide[0], home[1] + (hash(s, i + 50) - 0.5) * wide[1]];
  const [a, b] = [pt(seg - 1), pt(seg)];
  if (f < 0.3) { const k = ease(f / 0.3); return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k) }; }
  const hop = hash(seg, i + 99) < 0.22 && f < 0.42 ? Math.sin(((f - 0.3) / 0.12) * Math.PI) * 0.34 : 0;
  return { x: b[0], z: b[1], hop, graze: f > 0.44 && f < 0.93 };
}
const atHome = (i: number, t: number) => grazing(m2(HOMES[i]!), i, t, [2.8, 2.6]);
const to = (a: Cell, b: Cell, k: number): SheepPose => ({ x: lerp(a[0], b[0], clamp01(k)), z: lerp(a[1], b[1], clamp01(k)) });
// 沿著幾個點走（照距離分配進度）
function along(pts: readonly Cell[], k: number): SheepPose {
  const lens = pts.slice(1).map((b, j) => Math.hypot(b[0] - pts[j]![0], b[1] - pts[j]![1]));
  let d = clamp01(k) * lens.reduce((s, v) => s + v, 0);
  for (let j = 0; j < lens.length; j += 1) {
    if (d <= lens[j]! || j === lens.length - 1) return to(pts[j]!, pts[j + 1]!, lens[j] ? d / lens[j]! : 1);
    d -= lens[j]!;
  }
  return to(pts[0]!, pts[0]!, 1);
}
const penRoute = (i: number): Cell[] => (PENS[i]![0] > 21 ? [GATE, PEN_MID, PEN[i]!] : [GATE, PEN[i]!]);
function inPen(i: number, t: number): SheepPose {
  const wob = Math.sin(t * 0.35 + i * 1.3);
  return { x: PEN[i]![0] + wob * 0.34, z: PEN[i]![1], graze: Math.sin(t * 0.21 + i) > 0.1 };
}
// 踏上舞台：斜坡那一段慢慢升高
const stageLift = (x: number, z: number) => (z > STAGE.z0 - 0.3 && z < STAGE.z1 + 0.3 ? STAGE.h * smooth(STAGE.x0 - 1.3, STAGE.x0, x) : 0);
function showSheep(i: number, abs: number, night: boolean): SheepPose {
  if (night) return { x: PEN[i]![0], z: PEN[i]![1], sleep: true, face: i * 2.1 };
  const t = ((abs % CYCLE) + CYCLE) % CYCLE;
  const cycle = Math.floor(abs / CYCLE);
  const off = OFFSETS[i]!;
  const star = i < 10 && cycle % 10 === i;
  if (t < P.gather0) return atHome(i, abs);
  if (t < P.gather1) {
    // 牧羊犬跑到後面，羊抬頭、往中間聚攏
    const g = atHome(i, abs);
    const k = ease(clamp01((t - P.gather0) / (P.gather1 - P.gather0 - 1 - (i % 3) * 0.6)));
    return to([g.x, g.z], [C0[0] + off[0] * 1.1, C0[1] + off[1] * 1.1], k);
  }
  if (t < P.drive1) {
    // 被趕著往坡下的門口跑：散開又聚攏、左右晃
    const raw = clamp01((t - P.drive0) / (P.drive1 - P.drive0));
    const k = ease(raw);
    const spread = lerp(1.1, 0.72, k) + 0.24 * Math.sin(raw * Math.PI * 3) * (1 - raw);
    const sway = Math.sin((t - P.drive0) * 0.9) * 0.6 * Math.sin(raw * Math.PI);
    return { x: lerp(C0[0], G1[0], k) + sway + off[0] * spread, z: lerp(C0[1], G1[1], k) + off[1] * spread };
  }
  const start: Cell = [G1[0] + off[0] * 0.72, G1[1] + off[1] * 0.72];
  const order = ((i % 10) * 7) % 10 + (i < 10 ? 0 : 0.5);
  // 一隻隻擠進門，再散到自己的位置
  if (t < P.enter1) return along([start, ...penRoute(i)], (t - P.drive1 - order * 0.9) / 3.2);
  if (star && t >= P.shear0 && t < P.back1) {
    const home = inPen(i, t);
    const from: Cell = [home.x, home.z];
    const foot: Cell = [STAGE.x0 - 1.5, SPOT[1]];
    const step = (q: SheepPose): SheepPose => ({ ...q, lift: stageLift(q.x, q.z) });
    if (t < P.cut0) return step(along([from, foot, SPOT], (t - P.shear0) / (P.cut0 - P.shear0)));
    if (t < P.back1 - 4) {
      const wool = 1 - clamp01((t - P.cut0) / (P.cut1 - P.cut0));
      // 剪完：開心地跳兩下
      const hop = t >= P.cut1 + 1 && t < P.bow1 ? Math.abs(Math.sin((t - P.cut1 - 1) * Math.PI * 0.8)) * 0.45 : 0;
      return { x: SPOT[0], z: SPOT[1], lift: STAGE.h, wool, hop, face: -1.15 };
    }
    return { ...step(along([SPOT, foot, from], (t - (P.back1 - 4)) / 4)), wool: 0 };
  }
  const wool = star && t >= P.back1 ? 0 : 1;
  if (t < P.release0) return { ...inPen(i, t), wool };
  if (t < P.release1) {
    // 放羊：開門、一隻隻跑回草坡（終點剛好接上之後吃草的位置）
    const end = atHome(i, abs - t + P.release1);
    const pen = inPen(i, P.release0);
    const k = (t - P.release0 - (((i % 10) * 3) % 10 + (i < 10 ? 0 : 0.5)) * 1.1) / 9;
    return { ...along([[pen.x, pen.z], ...penRoute(i).slice(0, -1).reverse(), [end.x, end.z]], k), wool };
  }
  return { ...atHome(i, abs), wool };
}

// 不參加表演的羊：[沿路幾公尺, 偏多少, 大小]；大多在上坡的步道兩邊，有幾隻就站在路上
const ROAMERS: readonly Cell[] = [
  [15.5, -4.6], [16.6, -3.4], [17.5, 4.4], [19.6, 0.5], [21, 6.8], [22.6, -6.4], [24.2, 3.4], [25.4, 4.6], [26.4, -1.3], [28.2, -5.2], [30, 6], [18.4, -9.4], [23.4, 10.8], [28.6, 11.6], [13.8, 8.2], [20.6, -13.5],
];
const LAMBS = new Set([1, 7, 13]);
// 山坳、西邊的山坡、高空步道旁邊的草坡
const FAR: readonly Cell[] = [[27.6, -9.5], [30.4, -15], [26.2, -20], [34.6, -9], [33.8, -18.5], [-13.6, -13], [-16.4, -20.5], [-12, 2.4]];
const HERD: { home: Cell; bed: Cell; k: number }[] = [...ROAMERS.map(([s, lat]): Cell => { const q = toWorld(s, lat); return [q.x, q.z]; }), ...FAR].map((home, i) => ({
  home, k: LAMBS.has(i) ? 0.66 : 0.94 + hash(i, 3) * 0.16,
  // 晚上：睡在羊舍前面
  bed: [BARN.x - 1.9 + (i % 6) * 1.42 + hash(i, 8) * 0.4, BARN.z + 3.9 + Math.floor(i / 6) * 1.5 + hash(i, 9) * 0.4],
}));

// ── 牧羊犬 ──
const DOG_SIT = m2([20.4, 17.7]);
const DOG_ASIDE = m2([21.6, 17.1]);
function dogAt(abs: number, night: boolean): DogPose {
  if (night) return { x: BARN.x + 3.4, z: BARN.z + 3.4, mode: 'sleep', face: 0.9 };
  const t = ((abs % CYCLE) + CYCLE) % CYCLE;
  const seg = (a: Cell, b: Cell, k: number): DogPose => ({ ...to(a, b, ease(clamp01(k))), mode: 'run' });
  const sit = (at: Cell, mode: DogPose['mode'], face: number): DogPose => ({ x: at[0], z: at[1], mode, face });
  if (t < P.gather0) return sit(DOG_SIT, 'sit', 2.6);
  const wide: Cell = [C0[0] + 9, C0[1] + 3];
  const behind: Cell = [C0[0], C0[1] - 7.4];
  if (t < P.gather0 + 3) return seg(DOG_SIT, wide, (t - P.gather0) / 3);
  if (t < P.gather0 + 6) return seg(wide, behind, (t - P.gather0 - 3) / 3);
  if (t < P.drive1 + 8) {
    // 在羊群後面左右來回跑（越接近門口越收）
    const k = ease(clamp01((t - P.drive0) / (P.drive1 - P.drive0)));
    const amp = Math.min(1, (t - P.gather0 - 6) / 2) * (t > P.drive1 ? Math.max(0, 1 - (t - P.drive1) / 8) : 1);
    const w = t - P.gather0 - 6;
    return { x: lerp(C0[0], G1[0], k) + Math.sin(w * 1.7) * lerp(4.4, 3, k) * amp, z: lerp(C0[1], G1[1], k) - lerp(7.4, 5.4, k) - Math.cos(w * 1.7) * 0.8 * amp, mode: amp > 0.05 ? 'run' : 'sit', face: 0 };
  }
  if (t < P.drive1 + 12) return seg([G1[0], G1[1] - 5.4], DOG_SIT, (t - P.drive1 - 8) / 4);
  if (t < P.release0) return sit(DOG_SIT, 'sit', 0.5);
  if (t < P.release0 + 1.2) return seg(DOG_SIT, DOG_ASIDE, (t - P.release0) / 1.2);
  if (t < P.release1) return sit(DOG_ASIDE, 'sit', -1.2);
  if (t < P.release1 + 1.2) return seg(DOG_ASIDE, DOG_SIT, (t - P.release1) / 1.2);
  return sit(DOG_SIT, 'lie', 0.4);
}
function status(t: number, night: boolean): { zh: string; en: string; color: string } {
  if (night) return { zh: '今日表演結束', en: 'SEE YOU TOMORROW', color: '#c8d0e0' };
  if (t < P.enter1) return { zh: '牧羊犬趕羊中', en: 'HERDING', color: '#ffd23f' };
  if (t < P.cut0) return { zh: '準備剪羊毛', en: 'GET READY', color: '#ffd23f' };
  if (t < P.cut1) return { zh: '剪羊毛中', en: 'SHEARING NOW', color: '#ffd23f' };
  if (t < P.release1) return { zh: '謝幕・放羊', en: 'BACK TO PASTURE', color: '#9ae66a' };
  const left = Math.ceil(CYCLE - t);
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return { zh: `下一場 ${clock}`, en: `NEXT SHOW ${clock}`, color: '#ffffff' };
}
// 冬天（11～3 月）山頂有雪，跟 2D 一樣
const snowy = () => { const m = new Date().getMonth() + 1; return m >= 11 || m <= 3; };
// 截圖測試用：globalThis.__tide 設成一場的第幾秒，就從那裡開始演（加 1000 是沒有雪的季節）；平常沒設，用真實時間
const debugTide = () => (globalThis as { __tide?: number }).__tide;

const GATE_SIGN = { x: 0.2, z: 6.3 };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, mobile } = kit;
  const r = seeded(1961);
  ground(kit);
  road(kit);
  const t = new Parts();
  const marks: Spot[] = solid;
  const glows: Vector3[] = [];
  const fires: Vector3[] = [];

  // ── 房子、圍欄、步道 ──
  entrance(t, marks, lampsAt);
  const milkman = kiosk(kit, t, marks, lampsAt);
  barn(t, lampsAt);
  hay(t, mapX(14.2), mapZ(21.4), 1.2);
  hay(t, mapX(14.4), mapZ(23), 1.75);
  hay(t, BARN.x - 4.1, BARN.z + 1.6, 0.4);
  arena(t);
  const cook = yunnan(t, marks, lampsAt, fires);
  const tea = teahouse(t, lampsAt);
  const terraceSeats = terrace(t, lampsAt);
  castle(t, 43, 28, -2.5);
  glows.push(...skywalk(t, lampsAt, marks));
  for (const [s, lat] of [[15.4, 3.5], [20.6, -3.6], [25.8, 3.6], [31, -3.6], [37, 3.7], [42.4, 3.7], [48.4, 3.7], [54.4, 3.7], [57.2, -3.6], [72.6, -3.9]] as const) pathLamp(t, lampsAt, glows, s, lat, 1.05);
  // 草原北緣、長椅兩旁、懸崖邊的柵欄
  fence(t, Array.from({ length: 13 }, (_, i) => { const x = -14 + i * 3.1; return [x, rimNorth(x) + 1.6] as const; }), 0.95, 1.7);
  const side = (list: readonly Cell[]) => fence(t, list.map(([s, lat]) => { const q = toWorld(s, lat); return [q.x, q.z] as const; }));
  side([[58.4, -4.4], [60.6, -4.6], [62.6, -4.9]]);
  side([[68, -4.9], [70.4, -4.7], [73, -4.5], [75.6, -4.2], [77, -3.9]]);
  side([[78.6, 3.6], [80.2, 2.4]]);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  const face = (yaw: number) => Math.PI - yaw;
  BLEACHER_X.forEach((x, i) => seats.push({ index: i, x, y: heightAt(46) - 0.1 + 0.48, z: BLEACHER_Z, face: face(0), view: { yaw: [0.12, 0.08, 0.02, -0.04, -0.1][i]!, dist: 4.7, up: 2.15, aim: 1.3 } }));
  const pair = (s: number, lat: number, yaw: number, first: number, wide: number, view: Omit<SeatSpot['view'], 'yaw'>, make: (p: Parts) => void, y = heightAt(s)) => {
    const q = toWorld(s, lat);
    t.at(q.x, y, q.z, face(yaw));
    make(t);
    t.at(q.x, y, q.z, face(yaw));
    [-wide, wide].forEach((dx, i) => { const v = t.world(dx, 0.5, 0.02); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face: face(yaw), view: { yaw, ...view } }); });
  };
  pair(BENCH_S, -3.7, 0.04, 5, 0.6, { dist: 4.5, up: 1.85, aim: 1.4 }, logBench, heightAt(BENCH_S) - 0.1);
  pair(LENGTH - 2.7, 0, -0.1, 7, 0.45, { dist: 4.5, up: 2, aim: 1.2 }, woodBench);
  solid.push({ ...toWorld(LENGTH - 2.7, 0), r: 0.95 });
  terraceSeats.forEach((q, i) => seats.push({ index: 9 + i, x: q.x, y: q.y, z: q.z, face: q.face, view: { yaw: [-0.42, -0.24, -0.14][i]!, dist: 4.4, up: 1.6, aim: 1.4 } }));

  // ── 草、花、樹 ──
  const houses: Spot[] = [{ ...toWorld(KIOSK.s, KIOSK.lat), r: 3.7 }, { ...toWorld(YUNNAN_S, 7.3), r: 4.1 }, { ...toWorld(TEA_S, 7.1), r: 3.4 }, { ...toWorld(TERRACE_S, 6), r: 3 }, { ...toWorld(TERRACE_S - 2.8, 6), r: 2.2 }, { ...toWorld(TERRACE_S + 2.8, 6), r: 2.2 }, { x: BARN.x, z: BARN.z, r: 3.6 }, { x: 43, z: 28, r: 7 }];
  const field = meadow(kit, (x, z, n) => {
    if (z > 51.4 && z < 59) return 0;
    if (x > STAGE.x0 - 1.2 && x < STAGE.x1 + 0.2 && z > STAGE.z0 - 0.2 && z < STAGE.z1 + 0.2) return 0;
    if (houses.some((h) => Math.hypot(h.x - x, h.z - z) < h.r)) return 0;
    const worn = Math.max(trailAt(n, x, z) * 1.25, wornAt(x, z) * 1.1);
    return Math.max(0, 1 - worn) * (hangAt(n.s) > 0.1 && n.dist < 2.4 ? 0 : 1);
  });
  const trees: { x: number; z: number; h: number }[] = [];
  for (let i = 0; i < 5200 && trees.length < (mobile ? 80 : 120); i += 1) {
    const [x, z] = [-58 + r() * 124, -62 + r() * 154];
    const n = nearest(x, z);
    if (n.dist < 11.5 || (z > 49 && z < 61) || Math.hypot(x - 43, z - 28) < 10) continue;
    const y = terra(x, z, n);
    if (y < -15) continue;
    const open = x > -14 && x < 34 && z < 8 && y > 1.5;
    const w = open ? 0 : Math.max(0.75 * smooth(-15, -24, x) * smooth(-30, -22, z), z > 60 ? 0.9 : 0, Math.abs(x) > 28 && z > 40 ? 0.7 : 0, x > 16 && z > 15 && z < 46 ? 0.3 : 0, y < 2 ? 0.55 : 0);
    if (r() > w || trees.some((q) => Math.hypot(q.x - x, q.z - z) < 2.9)) continue;
    trees.push({ x, z, h: 4.6 + r() * 4.2 });
  }
  // 路口兩棵、羊舍後面、茶屋旁邊：看得到的地方自己放
  for (const [x, z, h] of [[-13.5, 38, 7], [-16.6, 34.4, 5.6], [14.6, 40, 6.4], [-13.8, -9.4, 7.4], [-11.8, -13.2, 5.6], [-16, -5, 6.2], [42.4, 12.6, 6.8], [46, 9.6, 5.4], [20.5, 19, 6.6], [23.6, 21.4, 5.2]] as const) trees.push({ x, z, h });
  pines(kit, trees);
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  for (const [s, lat, h, w] of [[63.9, 9.6, 5.4, 2.4], [79.4, 7.4, 5, 2.2]] as const) { const q = toWorld(s, lat); mapleTree(PATH, plants, q.x, q.z, h, w, r); }
  kit.addPlants(plants);

  // ── 材質 ──
  add(t.wood.build(), building(woodTexture()));
  add(t.plank.build(), building(plankTexture()));
  add(t.roof.build(), building(shingleTexture()));
  add(t.cow.build(), building(cowTexture()));
  add(t.paint.build(), building(null));
  add(t.lamp.build(), kit.lampMat, false, false);
  const glow = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), glow, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);

  // ── 時刻牌：下面一行是現在演到哪裡、還有多久 ──
  const board = paint(208, 184, () => {}, 1);
  const boardTex = keep(new CanvasTexture(board));
  boardTex.colorSpace = SRGBColorSpace;
  boardTex.minFilter = LinearFilter;
  boardTex.generateMipmaps = false;
  const boardMat = keep(new MeshLambertMaterial({ map: boardTex, emissive: new Color('#ffffff'), emissiveMap: boardTex }));
  {
    const y = terra(GATE_SIGN.x, GATE_SIGN.z);
    const turn = 0.62;
    const post = new Parts();
    post.at(GATE_SIGN.x, y, GATE_SIGN.z, turn);
    for (const s of [-1, 1]) post.wood.box(s * 0.98, 0.95, -0.06, 0.13, 2.7, 0.13, { color: '#5a3a22', ao: 0.7 });
    post.wood.box(0, 1.62, -0.05, 2, 1.7, 0.09, { color: '#7a5230' });
    post.wood.box(0, 2.5, 0.02, 2.3, 0.08, 0.36, { color: '#8a5a32', along: true });
    add(post.wood.build(), building(woodTexture()));
    const m = new Mesh(keep(new PlaneGeometry(1.8, 1.59)), boardMat);
    post.at(GATE_SIGN.x, y, GATE_SIGN.z, turn);
    m.position.copy(post.world(0, 1.62, 0.005));
    m.rotation.y = turn;
    m.receiveShadow = true;
    scene.add(m);
  }
  let shown = '';
  const write = (clock: number, night: boolean) => {
    const s = status(clock, night);
    if (s.zh === shown) return;
    shown = s.zh;
    const c = board.getContext('2d');
    if (!c) return;
    px(c, '#f4ecd8', 0, 0, 208, 184);
    px(c, '#2f5a3a', 0, 0, 208, 5);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const word = (text: string, y: number, size: number, color: string) => { c.fillStyle = color; c.font = `900 ${size}px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`; c.fillText(text, 104, y, 196); };
    word('綿羊秀', 40, 46, '#2f5a3a');
    word('每 3 分鐘一場', 84, 25, '#7a3a20');
    px(c, '#1e2a22', 6, 106, 196, 72);
    word(s.zh, 132, 28, s.color);
    word(s.en, 162, 16, s.color);
    boardTex.needsUpdate = true;
  };

  // ── 圍欄的門、舞台上的羊毛 ──
  const gateG = new Geo(1.2);
  gateG.at(0, 0, 0);
  const GW = ARENA.gate1 - ARENA.gate0 - 0.26;
  for (const y of [0.3, 0.62, 0.94]) gateG.box(GW / 2, y, 0, GW, 0.09, 0.06, { color: '#b5804a', along: true });
  for (const x of [0.06, GW / 2, GW - 0.06]) gateG.box(x, 0.62, 0.02, 0.1, 0.84, 0.05, { color: '#8a5a32' });
  gateG.at(GW / 2, 0.62, 0.05, 0, 0, 0.24);
  gateG.box(0, 0, 0, GW, 0.08, 0.04, { color: '#a8703f', along: true });
  const gate = new Mesh(keep(gateG.build()), lambert(woodTexture()));
  gate.position.set(ARENA.gate0 + 0.13, terra(ARENA.gate0, ARENA.z0), ARENA.z0);
  gate.userData.moves = true;
  scene.add(gate);
  const fleece = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#2a2822') }));
  const pile = new Mesh(keep(fluff(0.5, 0.34, 0.44, 5, 30, 0.2, '#c4bcae', '#fffdf6')), fleece);
  const clump = new Mesh(keep(fluff(0.16, 0.11, 0.14, 3, 10, 0.2, '#d0c8ba', '#ffffff')), fleece);
  for (const m of [pile, clump]) { m.userData.moves = true; scene.add(m); }
  const PILE: Cell = [SPOT[0] + 2.1, SPOT[1] + 0.35];
  const stageY = ARENA.y + STAGE.h;

  // ── 人：霜淇淋站、小館、茶屋的老闆，舞台上的主持人和剪毛師 ──
  const staff = ([[milkman, 0, 3, 1, 4, -0.0], [cook, 2, 0, 0, 0, 0], [tea.keeper, 4, 5, 1, 0, 0]] as const).map(([at, hair, shirt, body, acc], i) => {
    const person = makePerson(lookColors(hair, shirt, { body, acc }), 40 + i * 5.1);
    keep(person);
    scene.add(person.group);
    const n = nearest(at.x, at.z);
    const c = toWorld(n.s, 0);
    return { person, at, heading: Math.atan2(c.x - at.x, -(c.z - at.z)) };
  });
  const [host, shearer] = [lookColors(3, 6, { body: 1 }), lookColors(1, 2)].map((c, i) => { const p = makePerson(c, 71 + i * 9); keep(p); scene.add(p.group); return p; });

  // ── 羊群、牧羊犬 ──
  const flock = makeFlock(kit, COUNT + HERD.length, {
    ground: terra,
    size: (i) => (i < COUNT ? 1.02 + hash(i, 1) * 0.14 : HERD[i - COUNT]!.k),
    tone: (i) => ['#ffffff', '#fbf4e6', '#f4ecdc', '#ffffff'][i % 4]!,
  });
  const dog = makeSheepdog(kit, { ground: terra });
  // 「咩～」：每隔幾秒有一隻羊叫一聲
  const bubble = keep(new CanvasTexture(paint(96, 64, (c) => {
    px(c, '#3a3440', 6, 2, 84, 46); px(c, '#3a3440', 2, 6, 92, 38); px(c, '#3a3440', 40, 48, 14, 10);
    px(c, '#ffffff', 6, 6, 84, 38); px(c, '#ffffff', 43, 44, 8, 9);
    c.fillStyle = '#3a3440'; c.font = '900 30px "PingFang TC", "Noto Sans TC", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('咩～', 49, 26);
  }, 2)));
  bubble.colorSpace = SRGBColorSpace;
  const baa = new Sprite(keep(new SpriteMaterial({ map: bubble, transparent: true, depthWrite: false, fog: false, color: '#e8e8e8' })));
  baa.renderOrder = 5;
  scene.add(baa);

  // ── 天空、群山、雲海 ──
  const air = airUniforms(kit);
  // 晚上的銀河轉到北邊，從草原斜斜跨過合歡山
  const dome = dawnSky(kit, air).material as ShaderMaterial;
  dome.fragmentShader = dome.fragmentShader.replace('vec3(.33, 1.05, -.32)', 'vec3(-.5, 1.05, .36)');
  const range = mountains(kit, air, CLOUD_Y);
  const inside = (x: number, z: number) => x > -84 && x < 98 && z > -82 && z < 98;
  cloudSea(kit, air, { x: 24, z: -12, y: CLOUD_Y, yaw: 0, spread: Math.PI, reach: 540, puff: 34, lift: 14, speed: 0.9, land: (x, z) => (inside(x, z) ? terra(x, z) : peakAt(x, z)) });
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  // 山谷邊一陣一陣湧上來的雲、遠處雲頂上的幾朵
  const shore = mistBanks(kit, [
    ...Array.from({ length: mobile ? 9 : 16 }, (_, i) => { const x = -16 + i * (mobile ? 7.2 : 4); return bank(x, CLOUD_Y + 4.6 + r() * 2.4, rimNorth(x) - 12 - r() * 12, 17 + r() * 12, 4.4 + r() * 2.6, 0.85); }),
    ...Array.from({ length: mobile ? 6 : 10 }, (_, i) => { const z = 2 - i * (mobile ? 8 : 5); return bank(60 + r() * 12, CLOUD_Y + 3.6 + r() * 2.4, z, 15 + r() * 10, 4 + r() * 2.6, 0.85); }),
    ...Array.from({ length: 16 }, (_, i) => { const a = (i / 15 - 0.5) * 2.6; const d = 120 + r() * 170; return bank(20 + Math.sin(a) * d, CLOUD_Y + 7 + r() * 5 + d * 0.02, -8 - Math.cos(a) * d, d * (0.24 + r() * 0.18), d * 0.05 + 3, 0.8); }),
  ], { near: 12, drift: 5, order: -4 });
  // 天上慢慢飄的白雲
  const cumulus = mistBanks(kit, Array.from({ length: 9 }, (_, i) => { const a = -1.9 + i * 0.46 + r() * 0.2; const d = 430 + r() * 60; return bank(20 + Math.sin(a) * d, 128 + r() * 80, -8 - Math.cos(a) * d, 110 + r() * 90, 30 + r() * 22, 1); }), { near: 20, drift: 22, order: -8 });

  // ── 火把、煙囪的煙、地上的光暈、流星 ──
  const fire = flames(kit, fires);
  const smoke = steam(kit, [{ x: tea.smoke.x, y: tea.smoke.y, z: tea.smoke.z, size: 0.62, rise: 2.6, spread: 0.34 }], 8, 46);
  const pools = halos(kit, [...glows, ...lampsAt.filter((l) => l.r > 1.2).map((l) => ({ x: l.x, y: terra(l.x, l.z) + 0.13, z: l.z, r: 5 }))], 0.55);
  const streakMat = keep(new MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));
  const streak = new Mesh(keep(new PlaneGeometry(26, 0.55)), streakMat);
  streak.frustumCulled = false;
  streak.renderOrder = -8;
  scene.add(streak);

  // 真實時間（秒）：進場時對一次，之後跟著畫面的時間走才會順；差太多（分頁睡著）再對一次
  let shift = NaN;
  let dark = false;
  let forced: number | undefined;
  const clock = (now: number) => {
    const d = debugTide();
    if (d !== undefined) { if (d !== forced) { forced = d; shift = CYCLE * 9 + (d % 1000) - now; } return now + shift; }
    const real = Date.now() / 1000;
    if (!(Math.abs(real - now - shift) < 1.5)) shift = real - now;
    return now + shift;
  };
  let last = 0;
  return {
    seats,
    shops: [
      doorAt(PATH, 0, KIOSK.s, -1, { stand: 3.2, r: 4, out: 3.7, up: 3.4 }),
      doorAt(PATH, 1, YUNNAN_S, 1, { stand: 3.1, r: 3.9, out: 4.6, up: 3.15 }),
      doorAt(PATH, 2, TEA_S, 1, { stand: 3.1, r: 3.9, out: 4.3, up: 3.5 }),
    ],
    setNight(v) {
      dark = v;
      setAir(air, v ? MOON : NOON);
      range.setNight(v);
      if (v) glow.color.setRGB(1.7, 1.12, 0.56); else glow.color.set('#a9b9c2');
      signMat.emissiveIntensity = v ? 0.36 : 0.08;
      boardMat.emissiveIntensity = v ? 0.42 : 0.1;
      shore.set(v ? '#8199ce' : '#fbfdff', v ? '#2f4374' : '#b6c9df', v ? 0.26 : 0.4);
      cumulus.set(v ? '#33487a' : '#ffffff', v ? '#1c2a52' : '#c4d6ea', v ? 0.2 : 0.62);
      pools.visible = v;
      fire.set(v ? 1.5 : 1.05);
      smoke.material.color.set(v ? '#7f8fb4' : '#ffffff');
      shown = '';
    },
    update(now, me, camera, night) {
      const abs = clock(now);
      const at = ((abs % CYCLE) + CYCLE) % CYCLE;
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      range.snow((debugTide() ?? 0) < 1000 && snowy() ? 1 : 0);
      field.update(me, camera.position);
      flock.update(now, me, (i) => {
        if (i < COUNT) return showSheep(i, abs, night);
        const h = HERD[i - COUNT]!;
        return night ? { x: h.bed[0], z: h.bed[1], sleep: true, face: i * 1.7 } : grazing(h.home, i + 20, abs, i - COUNT < ROAMERS.length ? [2.4, 2.4] : [4, 4]);
      });
      dog.update(now, me, dogAt(abs, night));
      write(at, night);

      // 圍欄的門：趕羊進來、放羊的時候打開
      const open = !night && ((at > P.drive1 - 3 && at < P.enter1 + 1) || (at > P.release0 - 1 && at < P.release1 + 1));
      gate.rotation.y += ((open ? 1.75 : 0) - gate.rotation.y) * (dt ? 1 - Math.exp(-dt * 3.4) : 1);

      // 舞台：剪下來的毛一塊塊堆起來，謝幕後收走
      const PIECES = 13;
      const cutting = !night && at >= P.cut0 && at < P.cut1;
      const fallen = night || at < P.cut0 || at >= P.release0 ? 0 : Math.floor(clamp01((at - P.cut0) / (P.cut1 - P.cut0)) * PIECES + 0.0001);
      const left = at >= P.bow1 ? fallen * (1 - clamp01((at - P.bow1) / (P.release0 - P.bow1))) : fallen;
      pile.visible = left > 0.2;
      const big = 0.3 + 0.26 * Math.sqrt(Math.max(0, left));
      pile.scale.setScalar(big);
      pile.position.set(PILE[0], stageY + 0.24 * big, PILE[1]);
      const per = (P.cut1 - P.cut0) / PIECES;
      const drop = cutting ? (((at - P.cut0) % per) / per) / 0.25 : 2;
      clump.visible = drop < 1;
      if (drop < 1) clump.position.set(lerp(SPOT[0] + 0.3, PILE[0], drop), stageY + lerp(0.8, 0.3, drop * drop) + Math.sin(drop * Math.PI) * 0.3, lerp(SPOT[1], PILE[1], drop));
      for (const p of [host, shearer]) if (p) p.group.visible = !night;
      host?.update(STAGE.x0 + 0.95, stageY, SPOT[1] + 0.3, Math.PI, false, 0, now, dt);
      const bob = cutting ? Math.sin(now * 2.2) * 0.12 : 0;
      shearer?.update(SPOT[0] + 0.62 + bob, stageY, SPOT[1] - 0.72, cutting ? Math.PI + 0.35 : Math.PI, cutting, now * 0.12, now, dt);
      for (const s of staff) s.person.update(s.at.x, s.at.y, s.at.z, s.heading, false, 0, now, dt);

      // 咩～
      const slot = Math.floor(abs / 6);
      const k = (abs / 6) % 1;
      const who = flock.at(Math.floor(hash(slot, 5) * (COUNT + HERD.length)));
      const gap = Math.hypot(who.x - camera.position.x, who.z - camera.position.z);
      const fade = night || k > 0.45 ? 0 : (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.35) * smooth(2.4, 3.6, gap) * smooth(34, 26, gap);
      baa.visible = fade > 0.01;
      baa.material.opacity = Math.max(0, fade);
      const size = 0.55 + gap * 0.02;
      baa.scale.set(size * 1.5, size, 1);
      baa.position.set(who.x, who.y + 1.55 + k * 0.5, who.z);

      smoke.update(now, me, camera);
      // 偶爾一顆流星
      const fall = (now % 23) / 0.9;
      streak.visible = dark && fall < 1;
      if (streak.visible) {
        const side = ((Math.floor(now / 23) * 137) % 100) / 100 - 0.5;
        streak.position.set(camera.position.x + side * 260 - fall * 70, camera.position.y + 150 - fall * 34, camera.position.z - 330);
        streak.rotation.set(0, 0, 0.45);
        streakMat.opacity = Math.sin(fall * Math.PI) * 1.4;
      }
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [16, 5, 6],
  shadow: [56, 46],
  far: 640,
  // 主角在遠處的草坡上，遠的地方不要糊掉
  farBlur: 0.22,
  sitRange: 3.4,
  start: 1.4,
  end: LENGTH - 0.6,
  // 看台前面留給座位；高空步道不要貼到欄杆
  margin: (s) => 0.55 + 1.1 * smooth(SHOW.from - 2, SHOW.from + 1, s) * smooth(SHOW.to, SHOW.to - 3, s) + 0.1 * smooth(WALK_S - 3, WALK_S, s),
  lookUp: (s) => 0.5 * smooth(28, 33, s) + 0.2 * smooth(80, 86, s),
  lampColor: '#ffc27a',
  bounce: '#ffe0b0',
  nightDust: '#ffe9a8',
  dayDust: '#fffbe8',
  visitors: { shirts: [2, 5, 3, 1], from: 4, span: 90, lat: 0.75 },
  beams: 0,
  build,
};
