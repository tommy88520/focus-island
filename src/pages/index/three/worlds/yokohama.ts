// 橫濱港未來：兩棟紅磚倉庫夾著的廣場（正前方是對岸的大摩天輪）→ 海邊步道（石椅、噴水池、肉包攤、老飯店、中華街的牌樓，前面停著冰川丸）
// → 白色的小橋 → 摩天輪腳下。可以搭上摩天輪，轉到最高點看整個港。中間的時鐘顯示日本時間（跟 2D 同一個 jstClock）。
import { CatmullRomCurve3, Color, DoubleSide, InstancedMesh, LinearFilter, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector3, type Material, type Mesh } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { jstClock } from 'src/pages/index/pixel/yokohamaArt';
import type { Lamp } from '../build';
import { canalSky, canalWater, glowDiscs, mirrored, type CanalColors, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, SeatSpot, ShopSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { mountain } from '../sea';
import { steam } from '../snow';
import { barkTexture, woodTexture } from '../textures';
import { ferrisWheel } from '../wheel';
import {
  Kitset, SHIP, TOWN_TONES, bayBridge, block, brickTexture, bunStall, cafeTable, chainRail, cnRoof, crane, cruise, curveHotel, diner, dressing, floorPoly, foodTruck, footbridge, fountain, gasLamp, gate, ginkgo, ginkgoTexture, gull, hallWave, hikawa, kaikan,
  hotel, landmark, lantern, lawnTexture, lightString, litTexture, paneTexture, plasterTexture, plazaBench, plazaTexture, pole, promTexture, queens, roadTexture, roses, sail, seawall, signTexture, slateTexture, stoneBench, towerTexture, warehouse, washed,
} from './yokohamaBuild';
import { COAST, CORNER, EDGE, ISLE, LENGTH, MARKS, PATH, PIER_HEAD, QUAY_HEAD, WATER_Y, WHEEL, atWheel, coastZ, heightAt, pier, quay, toWorld } from './yokohamaPath';

const DAY: Mood = { sun: '#ffe9c8', sunI: 3.3, sky: '#cfe6fb', ground: '#b8aa98', hemi: 2.3, fog: '#d3e6f3', fogD: 0.0031, top: '#4f9ade', horizon: '#dcedf7', exposure: 0.92, bloom: 0.36, fill: 0.55 };
const NIGHT: Mood = { sun: '#8fa6ff', sunI: 0.7, sky: '#4668ac', ground: '#33405f', hemi: 1, fog: '#1c2654', fogD: 0.0026, top: '#08102a', horizon: '#3c3a6c', exposure: 1.06, bloom: 0.72, fill: 0.16 };
const SKY_DAY: CanalSkyColors = { top: '#4c98dc', mid: '#92c8ee', hor: '#e2f0f8', away: '#cfe4f2', cloud: '#ffffff', halo: '#fff0cc', disk: [3, 2.7, 2.1], at: [0.5, 0.62, 0.6], size: 0.9992 };
const SKY_NIGHT: CanalSkyColors = { top: '#070d26', mid: '#141f4e', hor: '#4a467c', away: '#2c3068', cloud: '#2c3468', halo: '#6f82d8', disk: [1.5, 1.45, 1.3], at: [0.62, 0.36, -0.78], size: 0.9994 };
const WATER_DAY: CanalColors = { deep: '#1d5c86', shallow: '#4d9cc0', glint: '#fff4d8', foam: '#eaf8ff', stretch: 0.01, mirror: 0.3, gain: 1 };
const WATER_NIGHT: CanalColors = { deep: '#060f24', shallow: '#10244a', glint: '#9fb0e8', foam: '#7f9cd0', stretch: 0.055, mirror: 0.62, gain: 1.6 };

// 日本時間 11、12 月銀杏是黃的（跟 2D 一樣）
const month = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Tokyo' }).format(new Date()));
const YELLOW = month === 11 || month === 12;

// 摩天輪：軸心 20.5 公尺高、車廂離軸心 18.9 公尺，72 秒轉一圈
export const HUB = 20.5;
export const ARM = 18.9;
// 面向海、面向陸地（rotation.y）
const TO_SEA = Math.PI * 1.5 - QUAY_HEAD;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, solid, mobile, lampsAt } = kit;
  const r = seeded(2121);
  const t = new Kitset();
  const lamps: Lamp[] = [];
  const seats: SeatSpot[] = [];
  const shops: ShopSpot[] = [];
  const [plaza, prom, road, lawn] = [new Geo(), new Geo(), new Geo(), new Geo()];

  // ═══ 地面 ═══
  // 整塊陸地（柏油），岸邊一段一段接起來
  for (let i = 1; i < COAST.length; i += 1) { const [a, b] = [COAST[i - 1]!, COAST[i]!]; floorPoly(road, [a, b, [b[0], 150], [a[0], 150]], -0.02, 0.24); }
  const zw = COAST[0]![1];
  floorPoly(plaza, [[-62, zw], [COAST[2]![0], zw], [10, -34], [10, 11], [-62, 11]], 0, 0.115);
  floorPoly(plaza, [[10, -34], [24, -20], [24, 11], [10, 11]], 0, 0.115);
  floorPoly(prom, [quay(-1.6, -EDGE), quay(CORNER + 5, -EDGE), quay(CORNER + 5, 8), quay(-1.6, 4)], 0.008, 0.13);
  floorPoly(prom, [quay(CORNER + 5, -EDGE), pier(66), [pier(66)[0], pier(66)[1] + 9], quay(CORNER + 9, 8.4), quay(CORNER + 5, 8)], 0.008, 0.13);
  // 倉庫前面的舊鐵軌
  for (const x of [-2.6, -1.4]) { t.at(x, 0.011, -9, 0); t.flat.box(0, 0, 0, 0.12, 0.012, 38, { color: '#6d6a68' }); t.flat.box(0.11, 0, 0, 0.06, 0.008, 38, { color: '#3d3c3e' }); }
  // 公園的草地：中間留一條小路通到噴水池
  const grass = (d0: number, d1: number, a: number, b: number) => {
    floorPoly(lawn, [quay(d0, a), quay(d1, a), quay(d1, b), quay(d0, b)], 0.05, 0.16);
    for (const [p, q] of [[quay(d0, a), quay(d1, a)], [quay(d1, a), quay(d1, b)], [quay(d1, b), quay(d0, b)], [quay(d0, b), quay(d0, a)]] as const) { const len = Math.hypot(q[0] - p[0], q[1] - p[1]); t.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0])); t.wall.box(0, 0.05, 0, len + 0.14, 0.13, 0.16, { color: '#d8d0c0' }); }
  };
  grass(0.4, 9.4, 4.4, 9);
  grass(12.6, 19, 4.4, 9);
  grass(0.4, 6.4, 9, 20);
  grass(15.6, 21.6, 9, 20);
  grass(6.4, 15.6, 17.4, 20);
  floorPoly(prom, [quay(9.4, 4), quay(12.6, 4), quay(12.6, 9.2), quay(9.4, 9.2)], 0.012, 0.13);
  floorPoly(prom, [quay(6.4, 9), quay(15.6, 9), quay(15.6, 17.4), quay(6.4, 17.4)], 0.012, 0.13);
  // 中華街的小路
  floorPoly(plaza, [quay(43.4, 8), quay(49.8, 8), quay(49.8, 46), quay(43.4, 46)], 0.014, 0.16, '#e8a894');

  // ═══ 岸邊的石牆、鐵鍊欄杆 ═══
  const isle = [atWheel(ISLE.a1, ISLE.b0), atWheel(ISLE.a0, ISLE.b0), atWheel(ISLE.a0, ISLE.b1), atWheel(ISLE.a1, ISLE.b1)] as const;
  const FAR: readonly (readonly [number, number])[] = [[-320, -30], [-210, -118], [-140, -160], [-72, -178], [0, -188], [66, -194], [106, -206], [128, -330]];
  const edges: [number, number, number, number][] = [];
  const shore = (list: readonly (readonly [number, number])[], wall: boolean) => { for (let i = 1; i < list.length; i += 1) { const [a, b] = [list[i - 1]!, list[i]!]; edges.push([a[0], a[1], b[0], b[1]]); if (wall) seawall(t, a, b, WATER_Y - 0.7); } };
  shore([...COAST].reverse(), true);
  shore([...isle, isle[0]], true);
  shore(FAR, true);
  floorPoly(prom, isle, 0, 0.13);
  for (let i = 1; i < FAR.length; i += 1) { const [a, b] = [FAR[i - 1]!, FAR[i]!]; floorPoly(road, [a, b, [b[0] * 1.05, -420], [a[0] * 1.25, -420]], 0, 0.1, '#b8b4aa'); }
  chainRail(t, [-46, zw + 0.5], [-3.6, zw + 0.5]);
  chainRail(t, quay(-0.9, -EDGE + 0.5), quay(39.7, -EDGE + 0.5));
  chainRail(t, pier(1.2, -0.5), pier(62, -0.5));
  const isleRail = (a0: number, b0: number, a1: number, b1: number) => chainRail(t, atWheel(a0, b0), atWheel(a1, b1));
  isleRail(ISLE.a0 + 0.5, ISLE.b1 - 0.5, 7.3, ISLE.b1 - 0.5);
  isleRail(12.9, ISLE.b1 - 0.5, ISLE.a1 - 0.5, ISLE.b1 - 0.5);
  isleRail(ISLE.a0 + 0.5, ISLE.b0 + 0.5, ISLE.a0 + 0.5, ISLE.b1 - 0.5);
  isleRail(ISLE.a1 - 0.5, ISLE.b0 + 0.5, ISLE.a1 - 0.5, ISLE.b1 - 0.5);
  isleRail(ISLE.a0 + 0.5, ISLE.b0 + 0.5, ISLE.a1 - 0.5, ISLE.b0 + 0.5);

  // ═══ 紅磚倉庫廣場 ═══
  t.at(-9.6, 0, -6, Math.PI / 2);
  warehouse(t, 31, 12, 2);
  t.at(9.6, 0, -2.5, -Math.PI / 2);
  warehouse(t, 22, 12, 1);
  t.at(-7, 0, -17.6, Math.PI / 2);
  foodTruck(t, lamps);
  const truckMan = t.world(0.36, 0.95, -0.3);
  shops.push({ shop: 3, x: -4.3, z: -17.8, r: 3, badge: { x: -6, z: -17.8, y: 3.7 } });
  // 燈泡串：順著兩邊的倉庫往海邊拉，不擋中間的摩天輪
  for (const [x, zs] of [[-7.4, [6, -4, -14, -25]], [7.4, [6, -4, -14.6]]] as const) {
    for (const z of zs) pole(t, x, z, 5.4);
    for (let i = 1; i < zs.length; i += 1) lightString(t, [x, 5.35, zs[i - 1]!], [x, 5.35, zs[i]!], 0.9, 13);
  }
  for (const [x, z] of [[-6.6, -3.4], [6.6, 1], [6.6, -12.6]] as const) gasLamp(t, lamps, x, z);
  const sit = (index: number, dx: number, y: number, dz: number, face: number, view: SeatSpot['view']) => { const v = t.world(dx, y, dz); seats.push({ index, x: v.x, y: v.y, z: v.z, face, view }); };
  {
    const face = Math.PI + 0.3;
    // 離走道遠一點：貼著右邊走的人才不會被椅子擋住
    t.at(5.95, 0, -7.4, face);
    plazaBench(t);
    for (const k of [-0.75, 0, 0.75]) { const p = t.world(k, 0, 0); solid.push({ x: p.x, z: p.z, r: 0.5 }); }
    for (const [i, dx] of [0.6, -0.6].entries()) sit(6 + i, dx, 0.5, 0.04, face, { yaw: -0.17, dist: 4.6, up: 1.05, aim: 1.62 });
  }
  // 木桶花盆
  for (const [x, z] of [[-7.9, 1.4], [-7.9, -10.4], [8, -5.6], [8, 4.6]] as const) roses(t, x, z, 0.9, 1.6, 0, Math.round(x + z * 3) + 40);

  // ═══ 海邊步道：石椅 0–5 面向港未來 ═══
  for (const [j, d] of [5.6, 12.2, 18.8].entries()) {
    const q = quay(d, -2.75);
    t.at(q[0], 0, q[1], TO_SEA);
    stoneBench(t);
    for (const [i, dx] of [0.62, -0.62].entries()) sit(j * 2 + i, dx, 0.52, 0.04, TO_SEA, { yaw: [-0.28, -0.31, -0.37][j]!, dist: 4.7, up: 0.95, aim: 2.05 });
  }
  for (const d of [2.4, 9, 15.8, 23, 35.4]) { const q = quay(d, 3.7); gasLamp(t, lamps, q[0], q[1]); }
  for (const d of [-0.6, 24.6, 33]) { const q = quay(d, -3.1); gasLamp(t, lamps, q[0], q[1]); }
  for (const [d, k, H] of [[1.6, 8, 6.4], [17.4, 7.6, 6.6], [2.6, 18.6, 7], [9, 19, 6.6], [15, 18.8, 7.2], [20.4, 18.4, 6.6], [4.4, 12.6, 6], [19.6, 12.4, 6.2]] as const) { const q = quay(d, k); ginkgo(t, q[0], q[1], H, YELLOW, Math.round(d * 7 + k)); }
  const pool = quay(11, 13.2);
  const jug = fountain(t, pool[0], pool[1], TO_SEA);
  for (const [d, k, w, l] of [[7.4, 7.6, 3, 1], [14.6, 7.6, 3, 1], [7.2, 16.2, 1.1, 1.8], [14.8, 16.2, 1.1, 1.8]] as const) { const q = quay(d, k); roses(t, q[0], q[1], w, l, TO_SEA, Math.round(d * 3 + k)); }
  // 山下公園的牌子
  { const q = quay(3.2, 4.9); t.at(q[0], 0, q[1], TO_SEA + 0.5); t.wall.box(0, 0.42, 0, 1.9, 0.84, 0.3, { color: '#cfc7b8', ao: 0.7 }); t.label('山下公園', 0, 0.5, 0.16, 1.6, 0.42); }
  // 肉包蒸籠攤（中華街的攤子推到步道上）
  const stallAt = quay(20.9, 4.9);
  t.at(stallAt[0], 0, stallAt[1], TO_SEA);
  const buns = bunStall(t, lamps);
  const bunMan = t.world(1.1, 0.34, -0.8);
  { const [q, b] = [quay(20.9, 3), quay(20.9, 4.6)]; shops.push({ shop: 0, x: q[0], z: q[1], r: 3.6, badge: { x: b[0], z: b[1], y: 3.2 } }); }

  // ═══ 港之丘飯店、中華料理、善鄰門 ═══
  { const q = quay(30, 8.4); t.at(q[0], 0, q[1], TO_SEA); hotel(t, lamps); }
  for (const d of [25.6, 34.2]) { const q = quay(d, 6); t.at(q[0], 0, q[1], TO_SEA); cafeTable(t); }
  { const [q, b] = [quay(30, 4), quay(30, 5.9)]; shops.push({ shop: 1, x: q[0], z: q[1], r: 4.6, badge: { x: b[0], z: b[1], y: 4.3 } }); }
  { const q = quay(40.2, 8.2); t.at(q[0], 0, q[1], TO_SEA); diner(t, lamps); }
  { const [q, b] = [quay(40, 4.4), quay(40, 6.6)]; shops.push({ shop: 2, x: q[0], z: q[1], r: 5.4, badge: { x: b[0], z: b[1], y: 3.6 } }); }
  { const q = quay(46.8, 8.4); t.at(q[0], 0, q[1], TO_SEA); gate(t, lamps); }
  // 牌樓後面的街：兩排紅色、黃色的街屋，一串串燈籠
  const china = (d: number, k: number, turn: number, w: number, h: number, color: string) => {
    const q = quay(d, k);
    t.at(q[0], 0, q[1], TO_SEA + turn);
    t.wall.box(0, h / 2, -3, w, h, 6, { color, noBottom: true });
    cnRoof(t, 0, h, -3, w + 1.2, 7.2, 1.5);
    for (let y = 3.8; y < h - 1.4; y += 2.5) for (let x = -w / 2 + 1; x < w / 2; x += 1.6) { t.pane(x, y, 0.05, 1, 1.5, (Math.floor(x * 3 + y) & 3) === 1 ? 1 : 0); t.flat.box(x, y + 1.55, 0.06, 1.2, 0.1, 0.12, { color: '#e0b03a' }); }
    t.pane(0, 0.3, 0.05, w * 0.8, 2.3, 2);
    t.flat.box(0, 3, 0.2, w * 0.86, 0.6, 0.3, { color: '#7a1a1a' });
    for (const x of [-w * 0.34, 0, w * 0.34]) lantern(t, x, 2.75, 0.6, 0.8);
  };
  china(53.8, 8.6, 0, 6.4, 8, '#e8c46a');
  china(60.6, 8.8, 0, 6.2, 9.4, '#c8342a');
  for (const [i, k] of [17.6, 24, 30.4, 37].entries()) { china(43.2, k, -Math.PI / 2, 5.8, 7.4 + (i % 3) * 1.2, ['#e8c46a', '#c8342a', '#b8d0b0', '#a8242a'][i]!); china(50, k, Math.PI / 2, 5.8, 8.6 - (i % 2) * 1.2, ['#a8242a', '#e8c46a', '#c8342a', '#e8c46a'][i]!); }
  for (const k of [12, 17, 22, 28]) {
    const [a, b] = [quay(43.4, k), quay(49.8, k)];
    for (let i = 1; i < 7; i += 1) { const u = i / 7; t.at(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u); lantern(t, 0, 4.9 - Math.sin(u * Math.PI) * 0.5, 0, 1); }
  }

  // ═══ 冰川丸 ═══
  const out = SHIP.beam / 2 + 1.7;
  const bow = Math.atan2(-Math.sin(PIER_HEAD), Math.cos(PIER_HEAD));
  { const q = pier(31, out); t.at(q[0], WATER_Y, q[1], bow); hikawa(t); dressing(t); }
  // 舷梯
  { const q = pier(36, 0.2); t.at(q[0], 0, q[1], bow - Math.PI / 2); t.rod([0, 0.1, 1.6], [0, 2.3, -1.9], 0.09, 0.09, '#d8d4ca'); for (const s of [-0.45, 0.45]) { t.rod([s, 1, 1.6], [s, 3.2, -1.9], 0.03, 0.03, '#ffffff'); t.rod([s, 0.1, 1.6], [s, 2.3, -1.9], 0.05, 0.05, '#e8e4da'); } for (let i = 0; i < 9; i += 1) t.flat.box(0, 0.12 + i * 0.27, 1.55 - i * 0.43, 0.9, 0.05, 0.36, { color: '#d8d4ca' }); }
  for (const d of [12, 24, 38, 50]) { const q = pier(d, -2.6); gasLamp(t, lamps, q[0], q[1]); }
  for (const d of [10, 20, 32, 44, 54]) { const q = pier(d, -0.9); t.at(q[0], 0, q[1]); t.flat.cyl(0, 0, 0, 0.2, 0.17, 0.4, 10, '#2c3038'); t.flat.cyl(0, 0.4, 0, 0.28, 0.24, 0.14, 10, '#3a3f49', 1, '#4a505c'); }

  // ═══ 小橋、摩天輪的島 ═══
  footbridge(t, toWorld, heightAt, MARKS.bridge0 - 0.5, MARKS.bridge1 + 0.5, 1.6);
  const wheelPut = (a: number, b: number, ry = 0) => { const q = atWheel(a, b); t.at(q[0], 0, q[1], WHEEL.ry + ry); };
  wheelPut(0, 0);
  // 月台：前後各一塊，中間讓車廂經過
  for (const s of [-1, 1]) {
    t.wood.box(0, 0.2, s * 2, 11, 0.4, 1.66, { color: '#b8875a', top: '#cf9f6e', along: true, ao: 0.7 });
    t.flat.box(0, 0.41, s * 1.2, 11, 0.03, 0.1, { color: '#f6c945' });
  }
  for (const x of [-5.4, -3.6, 3.6, 5.4]) t.flat.box(x, 0.9, 2.72, 0.06, 1, 0.06, { color: '#eef2f6' });
  for (const s of [-1, 1]) for (const y of [0.9, 1.38]) t.flat.box(s * 4.5, y, 2.72, 1.9, 0.05, 0.05, { color: '#eef2f6' });
  for (let i = 0; i < 2; i += 1) t.wall.box(0, 0.13 - i * 0.065, 3 + i * 0.32, 5, 0.26 - i * 0.13, 0.36, { color: '#d8d0c0' });
  // 售票亭、立牌
  wheelPut(-9.6, 6.6, 0.45);
  t.wall.box(0, 1.35, 0, 3, 2.7, 2.4, { color: '#eef2f6', ao: 0.86 });
  t.flat.box(0, 0.4, 0, 3.06, 0.8, 2.46, { color: '#3b82f6' });
  t.flat.box(0, 2.8, 0.1, 3.7, 0.2, 3.2, { color: '#e8402e' });
  t.pane(0, 1.05, 1.22, 2.2, 1.2, 3);
  t.flat.box(0, 1, 1.36, 2.4, 0.08, 0.4, { color: '#ffffff' });
  t.flat.box(0, 3.26, 0.9, 3.5, 0.72, 0.1, { color: '#c9d4e0' });
  t.label('COSMO CLOCK 21', 0, 3.26, 0.96, 3.4, 0.62);
  { const p = t.world(0, 2.3, 1.9); lamps.push({ x: p.x, y: p.y, z: p.z, r: 1.2 }); solid.push({ x: p.x, z: p.z, r: 0.3 }); }
  for (const [a, b] of [[13.6, 14.4], [4.6, 11.4], [-3.4, 9], [-16, 13], [17.6, 4], [-21, 2], [-14, -7], [12, -7], [0, -8]] as const) { const q = atWheel(a, b); gasLamp(t, lamps, q[0], q[1]); solid.push({ x: q[0], z: q[1], r: 0.35 }); }
  for (const [a, b, w, l] of [[-14, 15.4, 8, 1.4], [0.4, 14.6, 6, 1.4], [18.4, 10.6, 1.5, 5], [-22.6, 9, 1.4, 6]] as const) { const q = atWheel(a, b); roses(t, q[0], q[1], w, l, WHEEL.ry, Math.round(a + b * 5) + 90); }
  for (const [a, b, H] of [[-20.6, 14.6, 5.4], [-24, -3, 5.6], [19.4, 15.4, 5.2], [18.6, -5, 5.6]] as const) { const q = atWheel(a, b); ginkgo(t, q[0], q[1], H, YELLOW, Math.round(a * 3 + b) + 200); }

  // ═══ 對岸：港未來 21（跟 2D 同一個順序：地標大廈、皇后廣場、弧形飯店、帆船飯店、會議場、起重機、海灣大橋）═══
  t.at(-101, 0, -190, 0.3); landmark(t);
  t.at(-70, 0, -200, 0.12); queens(t, 17, 15, 62);
  t.at(-50, 0, -204, 0.08); queens(t, 16, 15, 51);
  t.at(-31, 0, -207, 0.05); queens(t, 15, 15, 42);
  t.at(-11, 0, -210); curveHotel(t);
  t.at(23, 0, -212, -0.06); sail(t);
  t.at(62, 0, -214, -0.1); hallWave(t);
  t.at(84, 0, -224, 0.5); crane(t);
  t.at(100, 0, -214, 0.4); crane(t);
  t.at(192, 0, -247, 0.06); bayBridge(t);
  for (const [x, z, w, d, h] of [[-128, -196, 16, 14, 40], [-146, -186, 14, 14, 54], [-164, -176, 18, 16, 36], [-184, -160, 14, 14, 46], [-120, -226, 15, 15, 58], [-84, -232, 18, 16, 48], [-58, -236, 16, 16, 66], [-36, -240, 18, 16, 44], [-8, -246, 16, 16, 50], [8, -240, 18, 16, 38], [44, -264, 17, 16, 46], [66, -268, 20, 16, 36], [-206, -150, 18, 16, 30], [-160, -214, 18, 18, 50]] as const) block(t, x, z, w, d, h * 0.72, Math.abs(Math.round(x + h)), 0.1);
  for (let i = 0; i < 46; i += 1) { const u = i / 46; const x = -290 + u * 390; const z = -(60 + 146 * Math.min(1, (u * 1.5) ** 0.62)) - 14 - r() * 10; block(t, x, z, 8 + r() * 7, 9, 7 + r() * 12, i, r() * 0.4 - 0.1); }
  // 岸邊一排小燈，倒映在水裡
  for (let i = 1; i < FAR.length - 1; i += 1) { const [a, b] = [FAR[i - 1]!, FAR[i]!]; const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k < n; k += 1) { const u = (k + 0.5) / n; t.at(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u - 1.4); t.flat.cyl(0, 0, 0, 0.12, 0.1, 3, 5, '#5a6070'); t.gem.box(0, 3.2, 0, 0.55, 0.55, 0.55, { color: k % 7 === 3 ? '#bfe0ff' : '#ffcf88' }); } }

  // ═══ 後面的街區、高架上的電車、遠山 ═══
  // 廣場後面、公園後面各一排老洋樓
  for (const [x, w, f, c] of [[-23, 13, 2, '#e8cfa8'], [-8.4, 14, 3, '#d9a88c'], [7, 14, 2, '#f0e2c6'], [21.4, 13, 3, '#c98a70']] as const) { t.at(x, 0, 19.4, Math.PI); kaikan(t, w, 8, f, c, Math.round(x) + 40); }
  for (const [d, w, f, c] of [[4.6, 13, 2, '#e0b89c'], [18.8, 13, 3, '#efe0c0']] as const) { const q = quay(d, 26); t.at(q[0], 0, q[1], TO_SEA); kaikan(t, w, 8, f, c, Math.round(d)); }
  let k = 0;
  const town = (x0: number, x1: number, z0: number, z1: number, low: number, high: number) => { for (let z = z0; z < z1; z += 17) for (let x = x0; x < x1; x += 13 + r() * 5) { if (z > 25 && z < 45) continue; block(t, x, z, 10 + r() * 4, 11 + r() * 3, low + r() * (high - low), (k += 1), 0, TOWN_TONES); } };
  town(-180, 190, 52, 140, 12, 34);
  town(-184, -26, -12, 24, 8, 20);
  town(62, 190, -74, 24, 10, 26);
  town(46, 62, -14, 24, 9, 17);
  for (let x = -30; x < 60; x += 9) ginkgo(t, x + 3, 13.6, 6.4, YELLOW, x + 90);
  for (const x of [-18, -5, 8, 21]) gasLamp(t, lamps, x, 12.2);
  t.at(0, 0, 36);
  t.wall.box(5, 7.4, 0, 380, 1, 7, { color: '#c4c8cc', ao: 0.7 });
  for (const s of [-1, 1]) t.wall.box(5, 8.3, s * 3.4, 380, 0.9, 0.2, { color: '#d8dcdf' });
  for (let x = -180; x < 190; x += 12) t.wall.box(x, 3.5, 0, 1.6, 7, 5, { color: '#b4b8bc', ao: 0.7 });
  const hills = new Geo();
  for (const [x, z, w, h, s] of [[-250, -400, 130, 38, 1], [-40, -430, 150, 30, 2], [-420, -190, 120, 44, 3], [-300, 230, 140, 32, 4], [120, 300, 160, 28, 5], [330, 60, 110, 26, 6]] as const) mountain(hills, x, z, -2, w, h, 1.3, 0.3 * s, ['#8fb0a8', '#86a8a4', '#98b8ae'], s * 31);

  // ═══ 材質、放進場景 ═══
  const wash = { value: new Color(0, 0, 0) };
  const floorWash = { value: new Color(0, 0, 0) };
  const two = { side: DoubleSide };
  const put = (g: Geo, m: Material, cast = true, mirror = true, receive = true) => { const mesh = add(g.build(), m, cast, receive); return mirror ? mirrored(mesh) : mesh; };
  put(t.brick, washed(building(brickTexture(), two), wash));
  put(t.wall, washed(building(plasterTexture(), two), wash));
  put(t.roof, building(slateTexture(), two));
  const woodMat = washed(building(woodTexture(), two), wash);
  put(t.wood, woodMat);
  const flatMat = washed(building(null, two), wash);
  put(t.flat, flatMat);
  const panes = [keep(paneTexture(false)), keep(paneTexture(true))] as const;
  const glass = keep(new MeshBasicMaterial({ map: panes[0], side: DoubleSide }));
  put(t.glass, glass, false, true, false);
  const gem = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  put(t.gem, gem, false, true, false);
  const signMap = signTexture();
  signMap.minFilter = LinearFilter;
  const signMat = lambert(signMap, { emissive: new Color('#ffffff'), emissiveMap: signMap, side: DoubleSide });
  put(t.sign, signMat, false, true);
  put(t.leaf, washed(kit.leafy(ginkgoTexture(), 0.02), wash), true, !mobile).userData.ghost = true;
  put(t.bark, washed(lambert(barkTexture()), wash));
  const towerMat = lambert(towerTexture(), { emissive: new Color('#ffffff'), emissiveMap: keep(litTexture()), emissiveIntensity: 0, side: DoubleSide });
  put(t.tower, towerMat, false);
  put(hills, keep(new MeshLambertMaterial({ vertexColors: true })), false, true, false);
  put(road, washed(lambert(roadTexture()), floorWash), false, false);
  put(plaza, washed(lambert(plazaTexture()), floorWash), false, false);
  put(prom, washed(lambert(promTexture()), floorWash), false, false);
  put(lawn, washed(lambert(lawnTexture()), floorWash), false, false);
  const glow = glowDiscs(kit, lamps.map((l) => [l.x, 0.03, l.z, 3.2, 0.42] as const), '#ff9c48');

  // ═══ 摩天輪 ═══
  const wheel = ferrisWheel(kit, {
    x: WHEEL.x, y: 0, z: WHEEL.z, ry: WHEEL.ry, hub: HUB, rim: 17.2, arm: ARM, cabins: 30, turn: 72, colors: ['#e8402e', '#f6c945', '#3b82f6', '#2bb673', '#f4f6f8', '#ec6aa8'],
    clock: jstClock, title: 'COSMO CLOCK 21', wide: 8.6, deep: 5.4, board: { a: 0, b: 4.4, r: 3 }, pan: 0.36, top: 0.5,
  });
  for (const m of wheel.meshes) mirrored(m);

  // ═══ 天空、水 ═══
  const sky = canalSky(kit);
  const water = canalWater(kit, sky, { edges, sharp: 0.55 });
  water.setY(WATER_Y);
  const shoreLamps = lamps.filter((l) => Math.abs(l.z - coastZ(l.x)) < 7 || (l.z < coastZ(l.x) - 4)).map((l) => ({ ...l, hue: '#ffb868' }));

  // ═══ 會動的 ═══
  const dummy = new Object3D();
  const moving = <T extends Mesh>(m: T): T => { m.userData.moves = true; m.frustumCulled = false; mirrored(m); return m; };
  const loop = (pts: readonly (readonly [number, number])[], speed: number) => { const c = new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 400; const L = c.getLength(); return { c, T: L / speed }; };
  // 遊覽船繞外港一大圈，水上巴士在步道前面的水面
  const boats = [
    { big: true, ...loop([[-150, -106], [-96, -100], [-52, -112], [-20, -130], [30, -134], [84, -126], [130, -140], [84, -166], [0, -166], [-80, -146]], 3.4), phase: 0.18 },
    { big: false, ...loop([[-84, -58], [-46, -42], [-16, -43], [0, -57], [-8, -66], [-30, -63], [-58, -78], [-88, -76]], 2.6), phase: 0.5 },
  ].map((b) => {
    const s = new Kitset();
    s.at(0, 0, 0);
    cruise(s, b.big);
    const list = [[s.flat, flatMat], [s.glass, glass], [s.gem, gem]] as const;
    return { ...b, meshes: list.filter(([g]) => !g.empty).map(([g, m]) => moving(add(g.build(), m, false, false))) };
  });
  // 水藍色的根岸線電車：八節
  const car = new Kitset();
  car.at(0, 0, 0);
  car.flat.box(0, 1.9, 0, 17.4, 2.6, 2.7, { color: '#dfe5ea' });
  car.flat.box(0, 1.3, 0, 17.44, 0.5, 2.74, { color: '#38b0de' });
  car.flat.box(0, 3, 0, 17.44, 0.3, 2.74, { color: '#38b0de' });
  car.flat.box(0, 3.3, 0, 17, 0.2, 2.3, { color: '#aab2ba' });
  for (const s of [0, Math.PI]) car.in(0, 0, 0, s, () => { for (let i = 0; i < 9; i += 1) car.pane(-7.4 + i * 1.85, 1.7, 1.39, 1.3, 1, 4); });
  const CARS = 8;
  const many = (g: Geo, m: Material, n: number) => { const x = new InstancedMesh(keep(g.build()), m, n); keep(x); scene.add(x); return moving(x); };
  const train = [many(car.flat, flatMat, CARS), many(car.glass, glass, CARS)];
  const DROPS = mobile ? 18 : 40;
  const dropG = new Geo();
  dropG.at(0, 0, 0);
  dropG.box(0, 0, 0, 0.055, 0.12, 0.055, { color: '#ffffff' });
  const dropMat = keep(new MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.8 }));
  const drops = many(dropG, dropMat, DROPS);
  const gullG = new Geo();
  gull(gullG);
  const GULLS = 12;
  const gulls = many(gullG, keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), GULLS);
  const puffs = steam(kit, [...buns.map((p) => ({ x: p.x, y: p.y, z: p.z, size: 0.42, rise: 1.15, spread: 0.12 })), { x: truckMan.x + 0.9, y: 1.62, z: truckMan.z - 0.4, size: 0.26, rise: 0.5, spread: 0.1 }], mobile ? 4 : 7, 26);
  const clerks = [makePerson(lookColors(2, 4, { body: 1, acc: 2 }), 41), makePerson(lookColors(2, 5, { body: 1 }), 47)] as const;
  for (const p of clerks) { keep(p); scene.add(p.group); }
  const [spot, ahead] = [new Vector3(), new Vector3()];
  const spill = new Vector3(Math.sin(TO_SEA + Math.PI / 2), 0, Math.cos(TO_SEA + Math.PI / 2));
  const set = (m: InstancedMesh, i: number) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  let dark = false;
  let last = 0;
  // 遠的燈不用算
  const reach = mobile ? 26 : 40;

  return {
    seats,
    shops,
    rides: [wheel.ride],
    setNight(v) {
      dark = v;
      sky.set(v ? SKY_NIGHT : SKY_DAY, v);
      water.set(v ? WATER_NIGHT : WATER_DAY);
      wash.value.set(v ? '#ffa45c' : '#000000').multiplyScalar(v ? 0.34 : 0);
      floorWash.value.set(v ? '#ff9a6c' : '#000000').multiplyScalar(v ? 0.06 : 0);
      glass.map = panes[v ? 1 : 0];
      if (v) glass.color.setRGB(1.45, 1.22, 0.98); else glass.color.set('#dfe6ea');
      if (v) gem.color.setRGB(2.3, 2.05, 1.85); else gem.color.set('#f4eee4');
      signMat.emissiveIntensity = v ? 0.55 : 0.05;
      towerMat.emissiveIntensity = v ? 0.95 : 0;
      glow.visible = v;
      dropMat.color.set(v ? '#9fc8ea' : '#f2fbff');
      wheel.setNight(v);
      puffs.material.color.set(v ? '#d8c4b0' : '#ffffff');
    },
    update(now, me, camera) {
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      wheel.update(now, camera);
      boats.forEach((b, i) => {
        const u = (now / b.T + b.phase) % 1;
        b.c.getPointAt(u, spot);
        b.c.getTangentAt(u, ahead);
        dummy.position.set(spot.x, WATER_Y + Math.sin(now * 0.9 + i) * 0.05, spot.z);
        dummy.rotation.set(Math.sin(now * 0.7 + i) * 0.008, Math.atan2(ahead.x, ahead.z), Math.sin(now * 0.8 + i * 2) * 0.014);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        for (const m of b.meshes) { m.matrix.copy(dummy.matrix); m.matrixWorldNeedsUpdate = true; }
        water.boats[i]!.set(spot.x - ahead.x * (b.big ? 7.5 : 3.6), spot.z - ahead.z * (b.big ? 7.5 : 3.6), ahead.x, ahead.z);
        water.speeds[i] = 0.9;
      });
      dummy.rotation.set(0, 0, 0);
      const x0 = ((now * 14) % 620) - 330;
      for (let i = 0; i < CARS; i += 1) { const x = x0 + i * 18; dummy.position.set(x, 7.9, 36); dummy.scale.setScalar(x > -183 && x < 193 ? 1 : 0.0001); for (const m of train) set(m, i); }
      for (const m of train) m.instanceMatrix.needsUpdate = true;
      // 水從水瓶流下來
      for (let i = 0; i < DROPS; i += 1) {
        const u = (now * 0.85 + i / DROPS + (i % 5) * 0.09) % 1;
        const wob = ((i * 7) % 11) / 11 - 0.5;
        dummy.position.set(jug.x + spill.x * (u * 0.85 + wob * 0.06) + spill.z * wob * 0.16 * u, jug.y - u * u * 3.5, jug.z + spill.z * (u * 0.85 + wob * 0.06) - spill.x * wob * 0.16 * u);
        dummy.scale.set(1, 1 + u * 1.4, 1);
        set(drops, i);
      }
      drops.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < GULLS; i += 1) {
        const a = now * (0.12 + (i % 4) * 0.025) * (i % 2 ? 1 : -1) + i * 1.9;
        const R = 9 + (i % 5) * 5;
        const way = i % 2 ? 1 : -1;
        dummy.position.set(-6 + (i % 3) * 12 + Math.cos(a) * R, 7 + (i % 5) * 2.4 + Math.sin(now * 0.6 + i * 2) * 0.8, -58 - (i % 4) * 14 + Math.sin(a) * R);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * way, Math.cos(a) * way), 0.2 * way);
        // 晚上海鷗回去睡覺
        dummy.scale.set(1, Math.sin(now * (4.6 + (i % 3)) + i) * 1.2, 1).multiplyScalar(dark ? 0.0001 : 1.5);
        set(gulls, i);
      }
      gulls.instanceMatrix.needsUpdate = true;
      puffs.update(now, me, camera);
      clerks[0].update(truckMan.x, truckMan.y, truckMan.z, Math.PI / 2, false, 0, now, dt);
      clerks[1].update(bunMan.x, bunMan.y, bunMan.z, Math.PI - TO_SEA, false, 0, now, dt);
      water.glows(shoreLamps, camera, dark ? 0.7 : 0);
      lampsAt.length = 0;
      for (const l of lamps) if (Math.abs(l.x - me.x) < reach && Math.abs(l.z - me.z) < reach) lampsAt.push(l);
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: [0.5, 0.62, 0.6],
  center: [6, 0, -44],
  shadow: [58, 44],
  far: 680,
  farBlur: 0.25,
  start: 1.4,
  end: LENGTH - 0.6,
  // 步道上離石椅遠一點，貼著左邊走也不會卡在椅子上
  margin: (s) => 0.5 + 0.48 * smooth(MARKS.turn - 2, MARKS.turn + 2, s) * (1 - smooth(MARKS.bridge0 - 12, MARKS.bridge0 - 6, s)),
  // 廣場上抬頭看對岸的摩天輪；過橋以後越走越近、抬得越高
  lookUp: (s) => 1 - 0.6 * smooth(20, 30, s) + 0.75 * smooth(MARKS.bridge0 - 4, MARKS.bridge0 + 4, s) - 0.15 * smooth(MARKS.bridge1 + 8, MARKS.bridge1 + 16, s),
  gaze: () => 2.4,
  lampColor: '#ffbe78',
  bounce: '#ffd0a4',
  nightDust: '#ffd890',
  dayDust: '#fff6dc',
  ...(YELLOW ? { leaves: ['#ffd23e', '#ffdf6a', '#f2b828', '#ffe88c'] } : {}),
  drifting: (s) => (s > MARKS.turn && s < MARKS.turn + 24 ? 0.4 : 0.12),
  visitors: { shirts: [2, 5, 3, 6], from: 8, span: 56, lat: 0.95 },
  beams: 0,
  build,
};
