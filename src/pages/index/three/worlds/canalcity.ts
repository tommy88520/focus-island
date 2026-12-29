// 運河水都（隱藏地圖）：水上巴士碼頭、兩艘船屋 → 南岸的玻璃工坊和水上市場 → 大石橋 → 鐘樓廣場 → 水巷咖啡座。
// 晚上整排燈光倒映在水面，小船慢慢划過。可以搭小船穿過橋洞、經過鐘樓廣場前面繞一圈。
import { BoxGeometry, CatmullRomCurve3, Color, DoubleSide, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Vector3, type Material } from 'three';
import { chime, tide as tideNow } from 'src/pages/index/pixel/canalcity';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { canalSky, canalWater, glowDiscs, hull, mirrored, WAKES, type CanalColors, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { barkTexture, greenTexture, cutout, paint, woodTexture } from '../textures';
import {
  FOUNTAIN, GAUGE, GOLD, LAMP_HUES, ROWER, SEAT, STALLS, STALL_Z, TOWER, Town, WOOD, ball, barrelTexture, bird, blockTexture, bloomTexture, bollard, cafeTable, clockTexture, clockTower, crates, easel, flowers, fountain, gauge,
  grandBridge, hall, house, houseboat, island, islet, lampPost, lathe, lemonPot, lightString, louverTexture, mosaicTexture, oar, pavingTexture, pierDeck, pierGate, pigeon, plainHouse, plasterTexture, pole, rideBoat, shelfTexture, shellBench,
  sideBridge, signTexture, skyline, sleepingCat, smallBoat, smallBridge, stallBoat, swan, tree, washed, waterBus, waterGate, waveTexture, windowTexture, workshop, type BoatKind, type House, type HueLamp,
} from './canalcityBuild';
import { CANAL, HOUSE_Z, ISLES, LENGTH, MARKS, NORTH_END, PATH, SOUTH, frameAt, toWorld } from './canalcityPath';

const DAY: Mood = { sun: '#ffdcae', sunI: 3.5, sky: '#cfe4f4', ground: '#b09a86', hemi: 2.35, fog: '#e6dcd0', fogD: 0.0024, top: '#6db4d8', horizon: '#f7dcc0', exposure: 0.92, bloom: 0.42, fill: 0.5 };
const NIGHT: Mood = { sun: '#8fa6ff', sunI: 0.75, sky: '#4c74b4', ground: '#33405f', hemi: 1.05, fog: '#1d2756', fogD: 0.0042, top: '#0a1236', horizon: '#3a4488', exposure: 1.08, bloom: 0.85, fill: 0.16 };
const SUN: [number, number, number] = [0.55, 0.6, 0.58];
const SKY_DAY: CanalSkyColors = { top: '#5fa9d6', mid: '#a9d8e2', hor: '#ffd9b0', away: '#e6e2d8', cloud: '#fffaf0', halo: '#ffd9a0', disk: [3, 2.5, 1.7], at: [0.5, 0.42, 0.76], size: 0.9991 };
const SKY_NIGHT: CanalSkyColors = { top: '#080f30', mid: '#17235c', hor: '#4a56a0', away: '#2c3778', cloud: '#34407e', halo: '#6f82d8', disk: [2.3, 2.2, 1.9], at: [-0.2, 0.33, 0.92], size: 0.9988 };
const WATER_DAY: CanalColors = { deep: '#20697a', shallow: '#4fa8ae', glint: '#fff0c8', foam: '#e6fbf6', stretch: 0.011, mirror: 0.36, gain: 1 };
const WATER_NIGHT: CanalColors = { deep: '#071429', shallow: '#122c52', glint: '#9fb0e8', foam: '#7f9cd0', stretch: 0.06, mirror: 0.6, gain: 1.7 };

// 水位：平均比岸低 0.85 公尺，漲退各 0.15（跟 2D 同一套時間）；截圖測試用 globalThis.__tide 蓋掉
const MEAN = -0.85;
const tide = () => (globalThis as { __tide?: number }).__tide ?? tideNow(Date.now());
const waterY = () => MEAN + (tide() - 0.5) * 0.3;

const [WEST, MID, EAST] = ISLES;
const NORTH_HOUSES: House[] = ([
  [-21.95, 4.9, 3, '#e8a07c', '#4f8f8a', 'tile', undefined, undefined],
  [-16.4, 6, 3, '#f1cf86', '#3f7f86', 'terrace', '#d2694f', '水巷咖啡'],
  [-10.95, 4.8, 4, '#a9cdb9', '#b0604a', 'gable', undefined, undefined],
  [-5.9, 5, 3, '#e9b7b0', '#5b7fa0', 'tile', '#5b9fa0', '面具舖'],
  [29.8, 4.8, 3, '#a8c4d8', '#c4714f', 'gable', '#e0a848', '花市'],
  [34.6, 4.7, 4, '#efbf7e', '#5a8f6a', 'tile', undefined, undefined],
  [39.1, 4.3, 3, '#d98d86', '#f0e2c6', 'terrace', '#6a9c78', '海圖行'],
  [43.4, 4.2, 3, '#f0e0b8', '#4f8f8a', 'tile', undefined, undefined],
] as const).map(([x, w, floors, wall, shutter, roof, awning, sign], i) => ({ x, z: HOUSE_Z, ry: 0, w, d: 7, floors, wall, shutter, roof, seed: i, sides: i === 0 || i === 3 || i === 4 || i === 7, ...(awning ? { awning } : {}), ...(sign ? { sign } : {}) }));
const SOUTH_HOUSES: House[] = [
  // 西邊兩棟面向內港（從碼頭看過來是正面），背後是運河
  { x: -28.4, z: -10.4, ry: 0, w: 4.6, d: 6.4, floors: 3, wall: '#f0c98c', shutter: '#4f8f8a', roof: 'tile', awning: '#5b9fa0', seed: 11, sides: true, back: true },
  { x: -23.6, z: -10.4, ry: 0, w: 4.4, d: 6.4, floors: 2, wall: '#e6a596', shutter: '#3f7f86', roof: 'terrace', seed: 12, sides: true, back: true },
  // 東邊一排面向運河
  { x: 31.4, z: -17.4, ry: Math.PI, w: 5, d: 6.4, floors: 3, wall: '#a9cdb9', shutter: '#b0604a', roof: 'gable', awning: '#d2694f', seed: 13, sides: true, back: true },
  { x: 36.6, z: -17.4, ry: Math.PI, w: 5, d: 6.4, floors: 2, wall: '#f1cf86', shutter: '#5b7fa0', roof: 'tile', seed: 14, back: true },
  { x: 41.8, z: -17.4, ry: Math.PI, w: 5, d: 6.4, floors: 3, wall: '#dd9a88', shutter: '#4f8f8a', roof: 'tile', awning: '#e0a848', seed: 15, sides: true, back: true },
];

// 來往的小船：北邊那條往東、南邊那條往西；跟搭的那艘同一個週期，永遠不會撞在一起
const TRAFFIC: (BoatKind & { z: number; dir: 1 | -1; p: number })[] = [
  { z: -36.3, dir: 1, p: 0.42, col: '#2f5f73', trim: GOLD.base, kind: 'ferry' },
  { z: -28.75, dir: -1, p: 0.3, col: '#b2574a', trim: '#f6e6c8', kind: 'flowers' },
  { z: -36.3, dir: 1, p: 0.92, col: '#6d8a5c', trim: '#f6e6c8', kind: 'crates' },
  { z: -28.75, dir: -1, p: 0.8, col: '#48558a', trim: GOLD.base, kind: 'ferry' },
];
const SPAN: [number, number] = [-58, 72];

// ── 搭的小船：從南岸出發往西繞出去，經過咖啡座、鐘樓廣場，穿過橋洞，在水門前掉頭，再穿過橋洞回來 ──
const LANDING = { x: -9.6, z: -26.35 };
const lap = new CatmullRomCurve3(([
  [LANDING.x, LANDING.z], [-12.4, -26.7], [-15.6, -28.9], [-16.2, -32], [-13, -33.9], [-7, -33.8], [0, -33.6], [6, -33.5], [12, -33.4], [18, -33.5], [23.4, -34.2], [27, -33.7], [28.2, -31.9], [25.8, -30.7], [20, -30.7], [12, -30.8], [5, -30.8], [-1.6, -30.5], [-5.4, -28.6], [-7.4, -26.9],
] as const).map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
lap.arcLengthDivisions = 500;
const LAP = lap.getLength();
export const [STAY, SPEED, EASE] = [22, 2.1, 5];
export const CYCLE = STAY + LAP / SPEED + EASE;
export function sail(t: number): { d: number; v: number } {
  const u = t % CYCLE;
  if (u < STAY) return { d: 0, v: 0 };
  const [q, T] = [u - STAY, CYCLE - STAY];
  if (q < EASE) return { d: (SPEED * q * q) / (2 * EASE), v: q / EASE };
  if (q > T - EASE) return { d: LAP - (SPEED * (T - q) ** 2) / (2 * EASE), v: (T - q) / EASE };
  return { d: SPEED * (q - EASE / 2), v: 1 };
}
export const boatAt = (d: number, at: Vector3, ahead: Vector3) => { const u = (((d / LAP) % 1) + 1) % 1; lap.getPointAt(u, at); lap.getTangentAt(u, ahead); };
export const trafficX = (k: number, t: number) => { const b = TRAFFIC[k]!; const u = (t / (CYCLE * 2) + b.p) % 1; return b.dir > 0 ? SPAN[0] + u * (SPAN[1] - SPAN[0]) : SPAN[1] - u * (SPAN[1] - SPAN[0]); };
export const TRAFFIC_Z = TRAFFIC.map((b) => b.z);

const f0 = frameAt(4);
const PIER_RY = Math.atan2(-f0.tx, -f0.tz);
const hueColor = new Color();

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, solid, mobile } = kit;
  const r = seeded(4321);
  const t = new Town();
  const lamps: HueLamp[] = [];
  const seats: SeatSpot[] = [];
  const paving = new Geo();
  // 碼頭的座標：原點在路的起點，x 往右、-z 往前
  const pier = (x = 0, z = 0, ry = 0) => { const p = toWorld(-z, x); t.at(p.x, 0, p.z, PIER_RY + ry); };
  const sit = (index: number, dx: number, y: number, dz: number, face: number, view: SeatSpot['view']) => { const v = t.world(dx, y, dz); seats.push({ index, x: v.x, y: v.y, z: v.z, face, view }); };

  // ═══ 地和石牆 ═══
  const S: [boolean, boolean, boolean, boolean] = [true, true, true, true];
  const edges = [
    ...island(t, paving, SOUTH.x0, SOUTH.x1, CANAL.s, SOUTH.z1, S),
    ...island(t, paving, WEST.x0, WEST.x1, NORTH_END, CANAL.n, S),
    ...island(t, paving, MID.x0, MID.x1, NORTH_END, CANAL.n, S),
    ...island(t, paving, EAST.x0, EAST.x1, NORTH_END, CANAL.n, S),
  ];
  // 廣場的圓形鋪石、南岸的波浪步道
  const mosaic = new Geo();
  mosaic.at(FOUNTAIN.x, 0.014, FOUNTAIN.z);
  mosaic.quad([[-5.3, 0, 5.3], [5.3, 0, 5.3], [5.3, 0, -5.3], [-5.3, 0, -5.3]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1], [0, 1, 0]);
  const wave = new Geo();
  for (let x = SOUTH.x0 + 1; x < SOUTH.x1 - 2; x += 4) wave.quad([[x, 0.012, -18.5], [x + 4, 0.012, -18.5], [x + 4, 0.012, -20.1], [x, 0.012, -20.1]], [[x / 4, 0], [x / 4 + 1, 0], [x / 4 + 1, 1], [x / 4, 1]], ['#ffffff'], [1], [0, 1, 0], true);

  // ═══ 北岸：房子、鐘樓、拱廊、噴泉 ═══
  for (const h of [...NORTH_HOUSES, ...SOUTH_HOUSES]) house(t, h);
  clockTower(t);
  hall(t, 5.35, 8, 0);
  hall(t, 18.65, 8, 1);
  fountain(t);
  solid.push({ x: FOUNTAIN.x, z: FOUNTAIN.z, r: 2.5 });
  // 後面幾排：從水道、屋頂之間看過去不會空空的
  const WALLS = ['#e8a07c', '#f1cf86', '#a9cdb9', '#e9b7b0', '#a8c4d8', '#efbf7e', '#d98d86', '#f0e0b8', '#c9d4b0'];
  let k = 0;
  const row = (x0: number, x1: number, z: number) => { for (let x = x0; x < x1 - 3;) { const w = Math.min(x1 - x, 4 + r() * 2); plainHouse(t, x + w / 2, z, w - 0.1, 6, 3 + Math.floor(r() * 2.4), WALLS[(k * 4 + 2) % WALLS.length]!, k); k += 1; x += w; } };
  for (const z of [-59.5, -70, -79]) { row(WEST.x0 + 0.4, WEST.x1 - 0.4, z); row(MID.x0 + 0.4, MID.x1 - 0.4, z - 3); row(EAST.x0 + 0.4, 58, z); }
  row(45.8, 60, HOUSE_Z);
  row(46, 60, -11);
  // 遠一點的圓頂教堂、細長的塔
  for (const [x, z, h, dome] of [[-15, -66.5, 13, 1], [36, -67, 12, 1], [-7, -77, 17, 0], [48, -75, 18, 0]] as const) {
    t.at(x, 0, z);
    t.stone.cyl(0, 0, 0, dome ? 2.6 : 1.3, dome ? 2.6 : 1.15, h, dome ? 14 : 8, '#e8d8ba', 0.9);
    if (dome) lathe(t.flat, 0, h, 0, [[2.8, 0], [2.7, 0.9], [2.1, 1.9], [1.1, 2.7], [0.4, 3], [0.36, 3.7], [0.02, 4.6]], 14, (j, i) => (i % 2 ? '#4fa79f' : j % 2 ? '#489c95' : '#5fb3aa'));
    else { t.flat.cyl(0, h, 0, 1.5, 0.05, 4.2, 8, '#cc6f4c'); ball(t.flat, 0, h + 4.3, 0, 0.22, GOLD.base, 1, 6, 4); }
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.28; const R = dome ? 2.62 : 1.24; t.gem.box(Math.sin(a) * R, h - 2, Math.cos(a) * R, 0.34, 1.1, 0.34, { color: '#ffc070' }); }
  }

  // ═══ 橋 ═══
  grandBridge(t, lamps);
  sideBridge(t, MEAN);
  // 水巷裡再過去還有一座小橋、東邊水道的橋、水門
  const hump = (cx: number, half: number, rise: number) => (x: number) => (Math.abs(x - cx) < half ? rise * Math.cos(((x - cx) / half) * Math.PI * 0.5) : 0);
  smallBridge(t, -1, -66, 1.1, hump(-1, 3.2, 0.9), -4.2, 2.2, MEAN);
  smallBridge(t, 25, -45.5, 1.3, hump(25, 3.3, 0.75), 21.7, 28.3, MEAN);
  waterGate(t, 25, -56);

  // ═══ 碼頭、門架、水上巴士 ═══
  pier();
  pierDeck(t, -4.6, MARKS.shore + 0.35, 2.15);
  pier(0, -19.3);
  pierGate(t);
  for (const s of [-1, 1]) { const q = toWorld(19.3, s * 1.88); solid.push({ ...q, r: 0.3 }); }
  pier(0, 7.2);
  waterBus(t);
  { const q = toWorld(1.2, 0); void q; pier(1.55, 1.9, 0.4); t.flat.box(0, 0.28, 0, 0.56, 0.56, 0.3, { color: '#b2574a' }); for (const x of [-0.14, 0.14]) t.flat.box(x, 0.28, 0, 0.05, 0.58, 0.32, { color: GOLD.base }); t.flat.box(0.42, 0.19, 0.1, 0.42, 0.38, 0.28, { color: '#4f8f98', top: '#79b5ba' }); t.flat.box(0, 0.6, 0, 0.2, 0.06, 0.06, { color: WOOD.dark }); }

  // ═══ 船屋：西邊那艘有小桌（8–9），東邊那艘有軟墊沙發（10–11）═══
  const A = { s: 6.1, lat: -4.05, L: 9.2 };
  const B = { s: 15.5, lat: -4.05, L: 8.6 };
  pier(A.lat, -A.s);
  houseboat(t, 0, A.L, [1.75, 4.25]);
  {
    pier(A.lat + 0.1, -A.s - 2.3);
    const g = t.flat;
    g.cyl(0, 0.02, 0, 0.26, 0.22, 0.05, 10, '#5b7070');
    g.cyl(0, 0.07, 0, 0.045, 0.045, 0.58, 6, '#6b7f80');
    t.wood.cyl(0, 0.64, 0, 0.48, 0.48, 0.06, 14, '#d9a870', 1, '#e8bc84');
    g.cyl(0.18, 0.7, 0.1, 0.035, 0.05, 0.08, 10, '#ffffff', 1, '#7a4a30');
    g.cyl(-0.2, 0.7, -0.05, 0.035, 0.05, 0.08, 10, '#ffffff', 1, '#7a4a30');
    t.gem.cyl(0, 0.7, -0.18, 0.06, 0.07, 0.16, 8, '#ffd890');
    for (const s of [-1, 1]) {
      g.cyl(s * 0.92, 0.4, 0, 0.24, 0.24, 0.06, 12, '#e0a24c', 1, '#eab868');
      for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]] as const) g.cyl(s * 0.92 + dx, 0.02, dz, 0.018, 0.018, 0.4, 5, '#4e6668');
      g.box(s * 1.14, 0.8, 0, 0.05, 0.32, 0.42, { color: '#e0a24c' });
      for (const dz of [-0.16, 0.16]) g.box(s * 1.14, 0.55, dz, 0.03, 0.4, 0.03, { color: '#4e6668' });
      sit(s < 0 ? 8 : 9, s * 0.92, 0.5, 0, PIER_RY + (s < 0 ? Math.PI / 2 : -Math.PI / 2), { yaw: s < 0 ? -0.28 : 0.5, dist: 3.7, up: 1.5, aim: 1.2 });
    }
  }
  pier(B.lat, -B.s);
  houseboat(t, 1, B.L, [-3.7, -0.7]);
  {
    // 沙發背對碼頭，面向內港和燈塔
    pier(B.lat + 0.75, -B.s + 1.75, -Math.PI / 2 - 0.12);
    const g = t.flat;
    t.wood.box(0, 0.2, 0, 2.3, 0.3, 0.8, { color: WOOD.dark, along: true });
    g.box(0, 0.42, 0.04, 2.1, 0.17, 0.74, { color: '#5fa3aa', top: '#7dbcc2' });
    for (const s of [-1, 1]) { g.box(s * 0.52, 0.64, -0.3, 1, 0.36, 0.2, { color: '#4f8f98', top: '#79b5ba' }); t.wood.box(s * 1.16, 0.45, 0, 0.12, 0.62, 0.82, { color: WOOD.base }); }
    g.box(-0.82, 0.64, -0.1, 0.3, 0.3, 0.14, { color: '#f6d06a' });
    g.box(0.84, 0.64, -0.1, 0.3, 0.3, 0.14, { color: '#e9785c' });
    for (const [i, x] of [-0.42, 0.42].entries()) sit(10 + i, x, 0.52, 0.1, PIER_RY - Math.PI / 2 - 0.12, { yaw: -1.4, dist: 4.1, up: 1.3, aim: 1.05 });
  }
  // 船屋上的燈串
  const onPier = (x: number, y: number, z: number): [number, number, number] => { const p = toWorld(-z, x); return [p.x, y, p.z]; };
  for (const [boat, z0, z1, n] of [[A, -4.2, 1.6, 11], [B, -0.6, 4, 9]] as const) {
    // 掛在外側那邊，不擋著看鐘樓
    const side = -1;
    const [a, b] = [onPier(boat.lat + side * 1.6, 2.35, -boat.s + z0), onPier(boat.lat + side * 1.6, 2.35, -boat.s + z1)];
    for (const p of [a, b]) { t.at(p[0], 0, p[2]); t.wood.cyl(0, 0, 0, 0.045, 0.04, 2.4, 6, WOOD.dark); }
    lightString(t, a, b, 0.55, n, side + 3);
    lamps.push({ x: (a[0] + b[0]) / 2, y: 1.8, z: (a[2] + b[2]) / 2, r: 0.7, hue: '#ffd488' });
  }

  // ═══ 南岸：玻璃工坊、造船屋、潮位柱、樹 ═══
  workshop(t, 'glass', -2.4, -15.6, Math.PI);
  workshop(t, 'yard', 21.8, -16.4, Math.PI);
  gauge(t);
  solid.push({ x: GAUGE.x, z: GAUGE.z, r: 1 });
  lamps.push({ x: -0.4, y: 1.2, z: -17.4, r: 1.7, hue: '#ff8a40' });
  tree(t, 6.2, -13.2, 4.2, true, 1);
  tree(t, 14.4, -14.6, 4.6, false, 2);
  tree(t, 27, -20.4, 4, true, 3);
  tree(t, -27.6, -21.4, 4.4, false, 4);
  tree(t, -21.4, -21.2, 3.8, true, 5);
  tree(t, 47, -21, 4.4, false, 6);
  crates(t, -13.8, -23.6, 0.3);
  crates(t, 10.4, -17.2, 2.6);
  sleepingCat(t, 3.8, -17.6, 0.6);
  // 搭船的石階、牌子
  t.at(-9.6, 0, CANAL.s);
  for (let i = 0; i < 4; i += 1) t.stone.box(0, -0.12 - i * 0.2, 0.2 - 0.0 - i * 0.16 - 0.1, 2.2, 0.2, 0.5, { color: '#f4e9d2' });
  t.at(-11.2, 0, -24.3, 0.35);
  for (const x of [-0.5, 0.5]) t.wood.box(x, 0.85, 0, 0.09, 1.7, 0.09, { color: WOOD.dark });
  t.wood.box(0, 1.5, 0, 1.6, 0.46, 0.07, { color: WOOD.deep });
  t.label('小船搭乘處', 0, 1.5, 0.045, 1.5, 0.38);
  t.keep(() => { t.sub(0, 0, 0, Math.PI); t.label('小船搭乘處', 0, 1.5, 0.045, 1.5, 0.38); });
  solid.push({ x: -11.2, z: -24.3, r: 0.7 });

  // ═══ 廣場、咖啡座 ═══
  const BZ = -41.9;
  for (const [j, x] of [7.8, 16.2].entries()) {
    shellBench(t, x, BZ);
    solid.push({ x: x - 0.7, z: BZ, r: 0.75 }, { x: x + 0.7, z: BZ, r: 0.75 });
    for (const [i, dx] of [-0.62, 0.62].entries()) sit(4 + j * 2 + i, dx, 0.53, 0.06, 0, { yaw: j ? Math.PI - 0.3 : Math.PI + 0.12, dist: 4.4, up: 1.75, aim: 0.72 });
  }
  const CZ = -42;
  for (const [j, x] of [-16, -8.6].entries()) {
    cafeTable(t, x, CZ, j ? '#4f9fa0' : '#d2694f');
    solid.push({ x, z: CZ, r: 1.35 });
    for (const [i, s] of [-1, 1].entries()) sit(j * 2 + i, s * 0.95, 0.45, 0, (-s * Math.PI) / 2, { yaw: 2.32, dist: 4.1, up: 1.4, aim: 0.85 });
  }
  for (const [x, z, s] of [[-18.9, -48.6, 1], [-13.7, -48.7, 2], [-8.4, -48.7, 3], [-3.7, -48.4, 4], [9.1, -52.6, 5], [14.9, -52.6, 6], [22.2, -48, 7], [31.9, -48.6, 8], [36.8, -48.6, 9]] as const) lemonPot(t, x, z, s);
  crates(t, 41, -48.4, 0.1);
  easel(t, -23.7, -41.2, 0.6);
  // 菜單黑板、書車、地球儀桌
  t.at(-13.2, 0, -47.9, 0.2);
  t.wood.box(0, 0.55, 0, 0.62, 1, 0.07, { color: WOOD.dark });
  t.flat.box(0, 0.6, 0.045, 0.5, 0.8, 0.01, { color: '#2f4a4c' });
  for (let i = 0; i < 5; i += 1) t.flat.box(-0.04 + (i % 2) * 0.03, 0.9 - i * 0.13, 0.055, 0.34 - (i % 3) * 0.06, 0.035, 0.01, { color: i ? '#e8eee6' : '#f6d06a' });
  t.at(3.4, 0, -51.4);
  t.wood.box(0, 0.62, 0, 1.8, 0.86, 0.5, { color: WOOD.dark });
  for (const y of [0.42, 0.82]) for (let i = 0; i < 16; i += 1) t.flat.box(-0.8 + i * 0.106, y, 0.24, 0.085, 0.28 - (i % 3) * 0.03, 0.06, { color: ['#d2694f', '#5fa39a', '#e9bd55', '#7a8fb0', '#f2e6cc'][(i * 3) % 5]! });
  for (const x of [-0.62, 0.62]) t.flat.cyl(x, 0, 0, 0.16, 0.16, 0.18, 8, WOOD.deep);
  t.at(20.6, 0, -51.4);
  t.wood.box(0, 0.7, 0, 1.6, 0.07, 0.7, { color: WOOD.hi });
  for (const x of [-0.7, 0.7]) t.wood.box(x, 0.35, 0, 0.08, 0.7, 0.6, { color: WOOD.dark });
  t.flat.cyl(0.4, 0.74, 0, 0.14, 0.05, 0.08, 8, GOLD.dark);
  ball(t.flat, 0.4, 1.06, 0, 0.26, '#4fa0b4', 1, 12, 8);
  ball(t.flat, 0.34, 1.12, 0.06, 0.225, '#9cc67a', 1, 7, 5);
  t.flat.box(-0.35, 0.75, 0.02, 0.6, 0.02, 0.42, { color: '#f6ead0' });
  // 花市門口的花桶
  for (let i = 0; i < 7; i += 1) { t.at(28 + i * 0.52, 0, -48.4 + (i % 2) * 0.35); t.flat.cyl(0, 0, 0, 0.17, 0.22, 0.4, 9, i % 2 ? '#8fa7b0' : '#c9785a', 0.8); flowers(t, 0, 0.5, 0, 0.36, i); flowers(t, 0, 0.66, 0, 0.3, i); }

  // ═══ 路燈、繫船柱、曬衣繩 ═══
  let n = 0;
  const post = (x: number, z: number) => { lampPost(t, lamps, x, z, n); solid.push({ x, z, r: 0.3 }); n += 1; };
  for (const x of [-22.6, -12.2, -4.2, 3.2, 20.4, 28, 34, 40, 47, 55]) post(x, -39.75);
  for (const x of [-29, -19, -6.8, 3.9, 19.4, 25, 31, 38, 45, 53]) post(x, -24.75);
  for (const [x, z] of [[-9, -15.6], [9.8, -17.2], [28.4, -17.2]] as const) post(x, z);
  for (const x of [-19.4, -7.6, 4.8, 13, 27.6]) post(x, -9);
  for (const [s, lat] of [[1.2, 1.9], [11.2, 1.9]] as const) { const q = toWorld(s, lat); lampPost(t, lamps, q.x, q.z, n); solid.push({ ...q, r: 0.3 }); n += 1; }
  for (const x of [5.4, 18.6]) post(x, -48.15);
  for (const [x, z] of [[-11, -56], [1.3, -56], [-3.3, -62], [1.3, -70]] as const) lampPost(t, lamps, x < -5 ? -3.3 : x, z, n++);
  for (const [x, z, c] of [[-19.6, -37.6, '#d2694f'], [-11.4, -37.6, '#4f8fa0'], [-1.8, -37.8, '#d2694f'], [3.4, -37.6, '#4f8fa0'], [20.2, -37.6, '#d2694f'], [30.6, -37.6, '#4f8fa0'], [37, -37.6, '#d2694f'], [-15, -25.3, '#4f8fa0'], [18, -26.2, '#4f8fa0'], [27.4, -26.2, '#d2694f'], [-26, -26.2, '#4f8fa0'], [-1.6, -53, '#4f8fa0']] as const) pole(t, x, z, c);
  for (const [s, lat] of [[1.9, -2.35], [10.6, -2.35], [19.9, -2.35], [-3.4, 2.5], [8, 2.5], [16, 2.5]] as const) { const q = toWorld(s, lat); pole(t, q.x, q.z, s % 2 ? '#d2694f' : '#4f8fa0', 0.95); }
  for (const x of [-17.4, -14.6, 6.2, 24]) bollard(t, x, -24.5);
  for (const x of [-18.4, 10.2]) bollard(t, x, -39.5);
  // 曬衣繩：橫過水巷
  for (const [z, y, x0, x1] of [[-52.6, 5, -3.4, 1.35], [-58, 6.2, -3.2, 1.2]] as const) {
    let was = new Vector3(x0, y, z);
    for (let i = 1; i <= 10; i += 1) {
      const u = i / 10;
      const p = new Vector3(x0 + (x1 - x0) * u, y - Math.sin(u * Math.PI) * 0.35, z);
      t.at(0, 0, 0);
      t.flat.quad([[was.x, was.y, z], [p.x, p.y, z], [p.x, p.y + 0.02, z], [was.x, was.y + 0.02, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#8b7a6c'], [1]);
      if (i > 1 && i < 10) { const h = 0.62 + (i % 3) * 0.2; t.cloth.quad([[p.x - 0.21, p.y - h, z], [p.x + 0.17, p.y - h, z], [p.x + 0.17, p.y, z], [p.x - 0.21, p.y, z]], [[0, 1], [1, 1], [1, 0], [0, 0]], [['#ffffff', '#ee8f78', '#8fcabf', '#f6d98a', '#a8bfe0'][i % 5]!], [1]); }
      was = p;
    }
  }
  islet(t);

  // ═══ 對岸 ═══
  const far = new Geo();
  const farLights = new Geo();
  skyline(far, farLights, 4, -30, 250, 2.1, '#c3bfcc', 77, false);
  skyline(far, farLights, 4, -30, 205, 1.7, '#97a6ba', 4242, true);

  // ═══ 材質、放進場景 ═══
  const wash = { value: new Color(0, 0, 0) };
  // 地上淡一點：靠路燈腳下的光暈
  const floorWash = { value: new Color(0, 0, 0) };
  const two = { side: DoubleSide };
  const put = (g: Geo, m: Material, cast = true, mirror = true, receive = true) => { const mesh = add(g.build(), m, cast, receive); return mirror ? mirrored(mesh) : mesh; };
  const flatMat = washed(building(null, two), wash);
  put(t.plaster, washed(building(plasterTexture(), two), wash));
  put(t.stone, washed(building(blockTexture(), two), wash));
  put(t.shut, washed(building(louverTexture(), two), wash), false);
  put(t.roof, washed(building(barrelTexture(), two), wash));
  const woodMat = washed(building(woodTexture(), two), wash);
  put(t.wood, woodMat);
  put(t.flat, flatMat);
  put(t.shelf, washed(lambert(shelfTexture()), wash), false);
  const glassTex = [keep(windowTexture(false)), keep(windowTexture(true))] as const;
  const glass = keep(new MeshBasicMaterial({ map: glassTex[0], side: DoubleSide }));
  put(t.glass, glass, false, true, false);
  const gem = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  put(t.gem, gem, false, true, false);
  const signMap = signTexture();
  signMap.minFilter = LinearFilter;
  const signMat = lambert(signMap, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signMap });
  put(t.sign, signMat, false, true);
  put(t.leaf, washed(kit.leafy(greenTexture(), 0.02), wash), true, !mobile).userData.ghost = true;
  put(t.bloom, washed(kit.leafy(bloomTexture(), 0.021), wash), true, !mobile).userData.ghost = true;
  put(t.cloth, washed(kit.leafy(cutout(paint(4, 4, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 4, 4); }, 1)), 0.029), wash), false).userData.ghost = true;
  put(t.bark, washed(lambert(barkTexture()), wash));
  put(paving, washed(lambert(pavingTexture()), floorWash), false, false);
  const decal = { alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  put(mosaic, washed(lambert(mosaicTexture(), decal), floorWash), false, false);
  put(wave, washed(lambert(waveTexture(), decal), floorWash), false, false);
  const farMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  put(far, farMat, false, true, false);
  const farGlow = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  farGlow.color.setRGB(1.9, 1.6, 1.2);
  const farWindows = put(farLights, farGlow, false, true, false);
  const glow = glowDiscs(kit, lamps.map((l) => [l.x, (l.z < -23.5 && l.z > -41 && Math.abs(l.x - 12) < 3 ? l.y - 1.6 : 0.03), l.z, l.r > 1.5 ? 4.4 : 3.1, 0.5] as const), '#ff9c48');

  // ═══ 天空、水 ═══
  const sky = canalSky(kit);
  const shoreLamps = lamps.filter((l) => (l.z > -40.5 && l.z < -23.5) || l.z > -8);
  const islandEdges = edges.map(([a, b, c, d]) => [a, b, c, d] as const);
  const water = canalWater(kit, sky, { edges: islandEdges, sharp: 0.55 });

  // ═══ 會動的 ═══
  const dummy = new Object3D();
  dummy.rotation.order = 'YXZ';
  const moving = <T extends Mesh>(m: T): T => { m.userData.moves = true; m.frustumCulled = false; mirrored(m); return m; };
  const place = (list: readonly Mesh[]) => { for (const m of list) { m.matrix.copy(dummy.matrix); m.matrixWorldNeedsUpdate = true; } };
  const boatMat = washed(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), wash);
  const float = (g: Geo, m: Material) => moving(add(g.build(), m, false));
  // 水上市場：整排跟著水面起伏
  const market = new Town();
  for (const i of [0, 1, 2] as const) stallBoat(market, i);
  const marketMeshes = [float(market.flat, boatMat), float(market.wood, woodMat), float(market.gem, gem), float(market.sign, signMat)];
  const stallLamps = STALLS.map((x) => { const l: HueLamp = { x: x.x, y: 1.2, z: STALL_Z + 1.3, r: 1.3, hue: '#ffb868' }; lamps.push(l); return l; });
  // 攤船會跟著水晃，引擎的鏡頭不認得：放看不見的箱子（不畫），站在攤子前往南看，鏡頭才不會跑到棚子後面
  const block = new InstancedMesh(keep(new BoxGeometry(3.9, 2.9, 2.1)), keep(new MeshBasicMaterial()), STALLS.length);
  STALLS.forEach((x, i) => block.setMatrixAt(i, new Matrix4().makeTranslation(x.x, 1.95, STALL_Z - 0.05)));
  block.layers.set(31);
  block.matrixAutoUpdate = false;
  scene.add(block);
  const keepers = STALLS.map((x, i) => { const p = makePerson(lookColors(x.look[0], x.look[1], { body: x.look[2], acc: x.look[3] }), 40 + i * 3.1); keep(p); scene.add(p.group); return p; });
  // 停著的空船
  const moored = new Geo();
  for (const [x, z, ry, col, trim] of [[-1.9, -50, 0, '#4f7f6a', '#f6e6c8'], [26, -49.6, Math.PI, '#a8584c', GOLD.base], [22, -26.2, Math.PI / 2, '#48558a', '#f6e6c8'], [-22.6, -37.9, -Math.PI / 2, '#2f6476', GOLD.base], [-2.6, -6.9, Math.PI / 2, '#b2574a', '#f6e6c8'], [33.6, -37.9, Math.PI / 2, '#6d8a5c', '#f6e6c8']] as const) {
    moored.at(x, 0, z, ry);
    hull(moored, { len: 4.2, beam: 1.15, depth: 0.4, color: col, trim });
    for (const b of [-0.8, 0.5]) moored.box(0, 0.3, b, 0.84, 0.06, 0.3, { color: WOOD.hi });
  }
  // 遠一點內港上的帆船
  for (const [x, z, c] of [[-34, 34, '#f7efe0'], [18, 26, '#e79a72'], [44, 40, '#8fcabf'], [-66, -34, '#f7efe0']] as const) {
    moored.at(x, 0, z, x * 0.7);
    hull(moored, { len: 6, beam: 1.7, depth: 0.6, color: '#6a5148', trim: '#f6e6c8' });
    moored.cyl(0, 0.3, 0.3, 0.05, 0.04, 6.6, 6, WOOD.dark);
    moored.quad([[0, 1.1, 0.1], [0, 1.1, -2.6], [0, 6.6, 0.1], [0, 6.6, 0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
    moored.quad([[0, 1.1, 0.6], [0, 1.1, 2.6], [0, 5.6, 0.5], [0, 5.6, 0.5]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#fffaf0'], [1]);
  }
  const mooredMesh = float(moored, boatMat);
  // 來往的小船、槳
  const oarG = new Geo();
  oar(oarG);
  const oarGeo = keep(oarG.build());
  const oarOf = () => { const m = new Mesh(oarGeo, boatMat); m.matrixAutoUpdate = false; scene.add(m); return moving(m); };
  const boats = TRAFFIC.map((b, i) => { const [g, l] = [new Geo(), new Geo()]; smallBoat(g, l, i, b); return { b, list: [float(g, boatMat), float(l, gem)], oar: oarOf(), lamp: ((): HueLamp => { const q = { x: 0, y: 0.6, z: b.z, r: 0.7, hue: LAMP_HUES[(i * 3) % LAMP_HUES.length]! }; lamps.push(q); return q; })() }; });
  // 搭的那艘
  const [rg, rl] = [new Geo(), new Geo()];
  rideBoat(rg, rl);
  const mine = { list: [float(rg, boatMat), float(rl, gem)], oar: oarOf(), rower: makePerson(lookColors(1, 6, { body: 0, acc: 2 }), 77), lamp: { x: 0, y: 0.8, z: 0, r: 0.9, hue: '#ffc878' } as HueLamp };
  keep(mine.rower);
  scene.add(mine.rower.group);
  lamps.push(mine.lamp);
  const [spot, ahead] = [new Vector3(), new Vector3()];
  const putMine = (now: number) => {
    const { d, v } = sail(now);
    boatAt(d, spot, ahead);
    dummy.position.set(spot.x, waterY() + Math.sin(now * 1.15) * 0.025, spot.z);
    dummy.rotation.set(Math.sin(now * 0.9) * 0.01, Math.atan2(ahead.x, ahead.z), Math.sin(now * 0.8 + 1) * 0.018);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    return v;
  };
  const oarMatrix = new Matrix4();
  const oarSpin = new Object3D();
  const putOar = (m: Mesh, x: number, y: number, z: number, now: number, v: number) => {
    oarSpin.position.set(x, y, z);
    oarSpin.rotation.set(Math.sin(now * 2.1) * 0.42 * v, 0, x < 0 ? -0.5 : 0.5);
    oarSpin.updateMatrix();
    m.matrix.copy(oarMatrix.multiplyMatrices(dummy.matrix, oarSpin.matrix));
    m.matrixWorldNeedsUpdate = true;
  };
  const ride: Ride = {
    emoji: '🛶',
    title: { 'zh-TW': '搭小船遊運河', 'en-US': 'Take a canal boat ride' },
    board: { x: -9.6, z: -24, r: 3.6, up: 2.6 },
    ready: (now) => now % CYCLE < STAY - 1,
    seat(now) {
      putMine(now);
      const p = ahead.set(...SEAT).applyMatrix4(dummy.matrix);
      return { x: p.x, y: p.y, z: p.z, heading: Math.PI - dummy.rotation.y };
    },
    view: { dist: 3, up: 1.12, aim: 0.95, yaw: 0.22 },
  };

  // 鐘面、指針、大鐘
  const faces = new Geo();
  for (let i = 0; i < 4; i += 1) { const a = (i * Math.PI) / 2; const R = TOWER.half + 0.16; faces.at(TOWER.x + Math.sin(a) * R, TOWER.clockY, TOWER.z - TOWER.half + Math.cos(a) * R, a); faces.quad([[-1.5, -1.5, 0], [1.5, -1.5, 0], [1.5, 1.5, 0], [-1.5, 1.5, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]); }
  const clockTex = [keep(clockTexture(false)), keep(clockTexture(true))] as const;
  const clockMat = keep(new MeshBasicMaterial({ map: clockTex[0], alphaTest: 0.5 }));
  put(faces, clockMat, false, true, false);
  const handMat = keep(new MeshBasicMaterial({ color: '#fff6de' }));
  const hand = (len: number, w: number) => { const g = keep(new PlaneGeometry(w, len)); g.translate(0, len / 2 - 0.12, 0); const m = new InstancedMesh(g, handMat, 4); scene.add(m); return moving(m); };
  const [hourHand, minuteHand] = [hand(0.78, 0.15), hand(1.16, 0.09)];
  const bellG = new Geo();
  bellG.at(0, 0, 0);
  bellG.box(0, 0.05, 0, 1.5, 0.12, 0.12, { color: WOOD.dark });
  lathe(bellG, 0, -1.3, 0, [[0.62, 0], [0.6, 0.1], [0.46, 0.4], [0.38, 0.9], [0.24, 1.16], [0.02, 1.25]], 14, (j) => (j === 0 ? GOLD.dark : j === 2 ? GOLD.hi : GOLD.base));
  ball(bellG, 0, -1.36, 0, 0.13, GOLD.dark, 1, 8, 5);
  const bell = float(bellG, boatMat);

  // 噴泉的水、煙、鴿子、海鳥和白鴿、天鵝
  const many = (g: Geo | PlaneGeometry, m: Material, count: number) => { const x = new InstancedMesh(g instanceof Geo ? keep(g.build()) : keep(g), m, count); scene.add(x); return moving(x); };
  const DROPS = mobile ? 30 : 64;
  const dropG = new Geo();
  dropG.at(0, 0, 0);
  dropG.box(0, 0, 0, 0.045, 0.1, 0.045, { color: '#ffffff' });
  const dropMat = keep(new MeshBasicMaterial({ color: '#e8fbfa', transparent: true, opacity: 0.75 }));
  const drops = many(dropG, dropMat, DROPS);
  const PUFFS = [[0.5, 6.9, -13, 1], [-0.0, 0, 0, 0], ...[A, B].map((b, i) => { const p = toWorld(b.s + (i ? 2.2 : -2.6), b.lat - 0.9); return [p.x, 3.3, p.z, 0.6]; })] as [number, number, number, number][];
  PUFFS[0] = [-5.3, 7, -13, 1];
  PUFFS[1] = [STALLS[0].x - 0.85, 1, STALL_Z + 0.64, 0.42];
  const puffG = new Geo();
  puffG.at(0, 0, 0);
  ball(puffG, 0, 0, 0, 0.3, '#ffffff', 0.85, 8, 5);
  const puffMat = keep(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }));
  const puffs = many(puffG, puffMat, PUFFS.length * 5);
  const pigeonG = new Geo();
  pigeon(pigeonG);
  const pigeons = many(pigeonG, boatMat, 8);
  const birdG = new Geo();
  bird(birdG);
  const [GULLS, DOVES] = [7, 14];
  const birds = many(birdG, boatMat, GULLS + DOVES);
  const swanG = new Geo();
  swan(swanG);
  const swans = many(swanG, boatMat, 4);
  // 潮位柱：玻璃管裡的水、紅色浮標
  const tubeG = new Geo();
  tubeG.at(0, 0, 0);
  tubeG.cyl(0, 0, 0, 0.13, 0.13, 1, 10, '#ffffff', 1, '#ffffff');
  const tubeMat = keep(new MeshBasicMaterial({ color: '#48b4c0' }));
  const tube = float(tubeG, tubeMat);
  const buoyG = new Geo();
  buoyG.at(0, 0, 0);
  ball(buoyG, 0, 0, 0, 0.16, '#ee6f50', 0.7, 8, 5);
  const buoy = float(buoyG, boatMat);

  const setOne = (m: InstancedMesh, i: number) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  let dark = false;
  let last = 0;
  const flock: Built['update'] = (now) => {
    const Y = waterY();
    const ring = chime(Date.now());
    dummy.scale.setScalar(1);
    // 白天的海鳥；整點敲鐘時白鴿繞著塔頂飛一圈
    for (let i = 0; i < GULLS + DOVES; i += 1) {
      const dove = i >= GULLS;
      const show = dove ? ring.hour && ring.swing > 0 : !dark;
      const a = now * (dove ? 0.55 + (i % 4) * 0.07 : 0.09 + (i % 3) * 0.02) + i * (dove ? 0.9 : 1.7);
      const R = dove ? 4 + (i % 5) * 1.3 : 16 + (i % 4) * 7;
      dummy.position.set((dove ? TOWER.x : 0) + Math.cos(a) * R, (dove ? 15.4 + (i % 3) * 0.8 : 11 + (i % 4) * 2.2) + Math.sin(now * 0.7 + i * 2) * 0.6, (dove ? TOWER.z - TOWER.half : -30) + Math.sin(a) * R);
      dummy.rotation.set(0, -a, 0.2);
      dummy.scale.set(1, Math.sin(now * (dove ? 11 : 5.5) + i) * 1.3, 1).multiplyScalar(show ? 1.5 : 0.0001);
      setOne(birds, i);
    }
    birds.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 8; i += 1) {
      const s = now * 0.2 + i * 7;
      dummy.position.set(6.4 + ((i * 1.93) % 4) + (i % 2 ? 7.6 : 0) + Math.sin(s) * 0.6, 0.01, -47.6 - (i % 4) * 0.62 + Math.cos(s * 0.8) * 0.3);
      dummy.rotation.set(Math.max(0, Math.sin(now * 4.4 + i * 2)) * (i % 3 ? 0.7 : 0), Math.cos(s) > 0 ? 1.4 : -1.6, 0);
      dummy.scale.setScalar(1.25);
      setOne(pigeons, i);
    }
    pigeons.instanceMatrix.needsUpdate = true;
    // 天鵝一家在內港慢慢游
    for (let i = 0; i < 4; i += 1) {
      const a = now * 0.035 - i * 0.13;
      dummy.position.set(-34 + Math.cos(a) * 6.4 + (i % 2) * 0.5, Y + Math.sin(now * 1.6 + i) * 0.015, -1 + Math.sin(a) * 3.6);
      dummy.rotation.set(0, Math.atan2(-Math.sin(a) * 6.4, Math.cos(a) * 3.6), 0);
      dummy.scale.setScalar(i < 2 ? 1.25 : 0.68);
      setOne(swans, i);
    }
    swans.instanceMatrix.needsUpdate = true;
  };
  const machine = (now: number) => {
    // 指針：台灣時間；大鐘整點、每刻鐘會搖
    const ms = Date.now();
    const min = ((ms / 60000) % 60 + 60) % 60;
    const hr = (ms / 3600000 + 8) % 12;
    for (const [m, u, out] of [[hourHand, hr / 12, 0.22], [minuteHand, min / 60, 0.25]] as const) {
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        dummy.position.set(TOWER.x + Math.sin(a) * (TOWER.half + out), TOWER.clockY, TOWER.z - TOWER.half + Math.cos(a) * (TOWER.half + out));
        dummy.rotation.set(0, a, -u * Math.PI * 2);
        dummy.scale.setScalar(1);
        setOne(m, i);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    dummy.position.set(TOWER.x, 16.45, TOWER.z - TOWER.half);
    dummy.rotation.set(Math.sin(now * 4.4) * 0.5 * chime(ms).swing, 0, 0);
    dummy.updateMatrix();
    place([bell]);
    for (let i = 0; i < DROPS; i += 1) {
      const u = (now * 0.75 + i / DROPS + (i % 7) * 0.13) % 1;
      const a = i * 2.4;
      const R = 0.15 + u * 1.25;
      dummy.position.set(FOUNTAIN.x + Math.cos(a) * R, 2 + Math.sin(u * Math.PI) * 0.55 - u * u * 1.5, FOUNTAIN.z + Math.sin(a) * R);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1 - u * 0.4);
      setOne(drops, i);
    }
    drops.instanceMatrix.needsUpdate = true;
    PUFFS.forEach(([x, y, z, s], j) => {
      for (let i = 0; i < 5; i += 1) {
        const u = (now * 0.13 + i / 5 + j * 0.07) % 1;
        dummy.position.set(x + Math.sin(now * 0.8 + i * 2) * 0.12 + u * 1.3 * s, y + u * 3 * s, z + u * 0.4);
        dummy.scale.setScalar(s * (0.35 + u * 1.5) * Math.min(1, (1 - u) * 3));
        setOne(puffs, j * 5 + i);
      }
    });
    puffs.instanceMatrix.needsUpdate = true;
  };

  const lampNear = mobile ? 30 : 60;
  return {
    seats,
    shops: STALLS.map((x, i) => ({ shop: i, x: x.x, z: -24, r: 3.1, up: 3.1, badge: { x: x.x, z: STALL_Z + 0.9, y: 3.15 } })),
    rides: [ride],
    setNight(v) {
      dark = v;
      sky.set(v ? SKY_NIGHT : SKY_DAY, v);
      water.set(v ? WATER_NIGHT : WATER_DAY);
      wash.value.set(v ? '#ffa45c' : '#000000').multiplyScalar(v ? 0.36 : 0);
      floorWash.value.set(v ? '#ff9a5c' : '#000000').multiplyScalar(v ? 0.07 : 0);
      glass.map = glassTex[v ? 1 : 0];
      if (v) glass.color.setRGB(1.75, 1.45, 1.1); else glass.color.set('#dfe6ea');
      if (v) gem.color.setRGB(3.3, 2.9, 2.5); else gem.color.set('#f2ece2');
      clockMat.map = clockTex[v ? 1 : 0];
      if (v) clockMat.color.setRGB(1.5, 1.35, 1.05); else clockMat.color.set('#ece6da');
      handMat.color.set(v ? '#7a3f22' : '#fff6de');
      signMat.emissiveIntensity = v ? 0.55 : 0.06;
      farMat.color.set(v ? '#27315f' : '#ffffff');
      farWindows.visible = v;
      glow.visible = v;
      dropMat.color.set(v ? '#9fd8ea' : '#f2fdfc');
      tubeMat.color.set(v ? '#5fe0e0' : '#48b4c0');
    },
    update(now, me, camera) {
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      const Y = waterY();
      water.setY(Y);
      // 攤船
      const bob = Y + Math.sin(now * 1.2) * 0.02;
      dummy.position.set(0, bob, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      place(marketMeshes);
      place([mooredMesh]);
      keepers.forEach((p, i) => p.update(STALLS[i]!.x + 0.12, bob + 0.64, STALL_Z + 0.1, Math.PI, false, 0, now, dt));
      for (const l of stallLamps) l.y = bob + 2.1;
      // 小船
      boats.forEach((x, i) => {
        const px = trafficX(i, now);
        dummy.position.set(px, Y + Math.sin(now * 1.5 + i * 2) * 0.03, x.b.z);
        dummy.rotation.set(0, (x.b.dir * Math.PI) / 2, Math.sin(now * 1.1 + i) * 0.03);
        dummy.updateMatrix();
        place(x.list);
        putOar(x.oar, 0.5, 0.95, -1.25, now + i, 1);
        x.lamp.x = px + x.b.dir * 1.7;
        if (i < WAKES - 1) { water.boats[i]!.set(px, x.b.z, x.b.dir, 0); water.speeds[i] = 0.8; }
      });
      const v = putMine(now);
      place(mine.list);
      putOar(mine.oar, ROWER[0] - 0.42, 1, ROWER[2] + 0.12, now, v);
      const h = spot.set(...ROWER).applyMatrix4(dummy.matrix);
      mine.rower.update(h.x, h.y, h.z, Math.PI - dummy.rotation.y, false, 0, now, dt);
      mine.lamp.x = dummy.position.x;
      mine.lamp.z = dummy.position.z;
      water.boats[WAKES - 1]!.set(dummy.position.x, dummy.position.z, Math.sin(dummy.rotation.y), Math.cos(dummy.rotation.y));
      water.speeds[WAKES - 1] = v;
      // 潮位柱
      const level = 0.35 + tide() * 1.5;
      dummy.position.set(GAUGE.x, 0.44, GAUGE.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, level, 1);
      dummy.updateMatrix();
      place([tube]);
      dummy.position.y = 0.46 + level;
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      place([buoy]);
      flock?.(now, me, null as never, dark);
      machine(now);
      // 水邊的燈在水裡的倒影
      water.glows(shoreLamps, camera, dark ? 0.75 : 0);
      // 引擎只看近的燈
      kit.lampsAt.length = 0;
      for (const l of lamps) if (Math.abs(l.x - me.x) < lampNear && Math.abs(l.z - me.z) < 24) kit.lampsAt.push(l);
    },
  };
}

// 側面、高空的鏡頭不退到房子裡：北岸停在牆前面（水巷那條縫可以往裡退），南岸停在工坊前面
function confine(at: Vector3, me: { z: number }): void {
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  if (me.z < -39) at.z = Math.max(at.z, at.x < -1 ? mix(HOUSE_Z + 1, -62, smooth(-3.4, -2.4, at.x)) : mix(-62, -52.3, smooth(0.2, 1.2, at.x)));
  else if (me.z > -25.5 && me.z < -18) {
    const k = Math.max(smooth(-8.4, -6.8, at.x) * (1 - smooth(2, 3.6, at.x)), smooth(15.8, 17.4, at.x) * (1 - smooth(26.2, 27.8, at.x)));
    at.z = Math.min(at.z, mix(-8, -16.5, k));
  }
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [2, 0, -30],
  shadow: [50, 40],
  far: 640,
  farBlur: 0.4,
  sitRange: 4,
  start: 1.4,
  end: LENGTH - 0.7,
  margin: () => 0.5,
  confine,
  // 橋上往前走，抬頭看鐘樓
  lookUp: (s) => 1.25 * smooth(MARKS.bridge0 - 1, MARKS.bridge0 + 6, s) * (1 - smooth(MARKS.bridge1 - 1, MARKS.bridge1 + 4, s)) + 0.35 * (1 - smooth(14, 24, s)),
  lampColor: '#ffb868',
  lampTint: (l) => hueColor.set((l as HueLamp).hue ?? '#ffb868'),
  bounce: '#ffd0a4',
  nightDust: '#ffd890',
  dayDust: '#fff0c8',
  leaves: ['#f7b9c8', '#ffdbe2', '#ffffff', '#f29ab0'],
  drifting: () => 0.35,
  visitors: { shirts: [2, 5, 3, 6], from: 26, span: LENGTH - 32, lat: 0.95 },
  beams: 0,
  build,
};

