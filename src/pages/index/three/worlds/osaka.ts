// 大阪道頓堀：戎橋（正前方是大型電子看板）→ 河岸木棧道（坐著看對岸的霓虹和倒影）→ 大招牌街（章魚、螃蟹、大阪燒、龍、霓虹，都會動）→ 新世界拱門、炸串店，盡頭是亮燈的通天閣。
// 店名、招牌、顏色、座位都照 2D 的 pixel/osaka.ts、osakaArt.ts。橋旁邊可以搭觀光船，穿過戎橋、看兩岸的招牌再回來。
import { CatmullRomCurve3, Color, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Vector3, type Material } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { canalSky, canalWater, glowDiscs, mirrored, type CanalColors, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { bulb, neonTube, crabSign, dragonSign, haloMaterial, octopusSign, okonomiSign, type SignSpot } from '../signs';
import { steam } from '../snow';
import { doorAt } from '../stall';
import { barkTexture, greenTexture, woodTexture } from '../textures';
import {
  BOAT_SEAT, Doton, SCREEN, SHOP_H, SIGN_Y, SKIPPER, billiken, bladeWord, boatPost, deckBench, deckEdge, deckLamp, dotonShop, ebisuBridge, kushiShop, kushiTable, laneWall, neonFan, pavingTexture, plainBridge, plankTexture, roofSign, screenFrame,
  screenPicture, shinsekaiArch, shopTexture, stairs, tourBoat, tsutenkaku, wallWord, type TowerParts,
} from './osakaBuild';
import { FLOOR, GROUND, NEON, bird, blockTexture, blockWindows, floorTiles, front, glassTexture, planter, plainBlock, rooftop, skyline, streetLamp, vending, wallTexture, washed, type HueLamp } from './nakasuBuild';
import { CANAL, DECK, LANE, LENGTH, MARKS, PATH, SHINSEKAI, STREET, TOWER, nearest, stepY } from './osakaPath';

const DAY: Mood = { sun: '#fff0d6', sunI: 3.1, sky: '#d2e6f8', ground: '#b8a894', hemi: 2.3, fog: '#dce8f0', fogD: 0.0026, top: '#4a94d8', horizon: '#e4f0f8', exposure: 0.9, bloom: 0.34, fill: 0.75 };
const NIGHT: Mood = { sun: '#8f9cff', sunI: 0.45, sky: '#5e5aa4', ground: '#54364e', hemi: 1, fog: '#2a1c44', fogD: 0.0048, top: '#0b0f2c', horizon: '#54305f', exposure: 1.04, bloom: 0.75, fill: 0.22 };
const SUN: [number, number, number] = [-0.5, 0.76, -0.36];
const SKY_DAY: CanalSkyColors = { top: '#3c8ad6', mid: '#8ac2ec', hor: '#e4f0f6', away: '#d4e6f2', cloud: '#ffffff', halo: '#fff0cc', disk: [3, 2.8, 2.3], at: SUN, size: 0.9993 };
const SKY_NIGHT: CanalSkyColors = { top: '#080c26', mid: '#201a4a', hor: '#6a3a6a', away: '#4a2c60', cloud: '#4a325f', halo: '#8f82d8', disk: [2.3, 2.2, 1.9], at: [-0.7, 0.45, 0.3], size: 0.9989 };
const WATER_DAY: CanalColors = { deep: '#2a6470', shallow: '#4f9698', glint: '#fff6dc', foam: '#e2f4f2', stretch: 0.012, mirror: 0.42, gain: 1 };
const WATER_NIGHT: CanalColors = { deep: '#0a1026', shallow: '#1e2046', glint: '#9f98e0', foam: '#8f86c8', stretch: 0.075, mirror: 0.7, gain: 1.7 };

// 大街：北邊、南邊的正面；房子到木棧道的厚度
const [NORTH, SOUTH] = [STREET.z - STREET.half, STREET.z + STREET.half];
const THICK = DECK.wall - SOUTH;
// 五家大招牌的店（順序照 2D 的 DOTON_SHOPS）：[左邊 x、寬、哪一邊]
const SHOPS: readonly [number, number, 'n' | 's'][] = [[36, 7.5, 'n'], [39.5, 6.5, 's'], [47, 6.5, 'n'], [50.5, 6.5, 's'], [57.5, 7.5, 'n']];
const KUSHI = { x: 71, w: 8.6 } as const;
// 木棧道的兩張長椅
const BENCH_X = [19.2, 25.4] as const;
const BENCH_Z = -1.05;
const PALE = ['#f0dcc0', '#d8e0ea', '#f2cfb8', '#e8d4a8', '#dcd0e4', '#cfe0d4', '#f6e6d0', '#e4bcae'] as const;
const hueColor = new Color();

// ── 觀光船：木棧道邊出發往西穿過戎橋，繞一圈回來再穿過橋、往東到底，從北邊回來。兩艘船差半圈，不會撞在一起 ──
const DOCK = { x: 11.6, z: 1.5 } as const;
const lap = new CatmullRomCurve3(([
  [DOCK.x, DOCK.z], [7.6, 1.9], [4, 3], [0, 3.6], [-6, 3.6], [-13, 3.6], [-19, 3.7], [-23, 4.6], [-24.6, 6.5], [-23, 8.5], [-19, 9.4], [-13, 9.5], [-6, 9.5], [0, 9.5], [8, 9.5], [16, 9.5], [24, 9.5], [31, 9.5], [36, 9.3], [39.6, 8.3], [40.8, 6.4], [39.4, 4.5], [36, 3.6],
  [30, 3.4], [24, 3.2], [19, 2.4], [15.4, 1.7],
] as const).map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
lap.arcLengthDivisions = 600;
const LAP = lap.getLength();
// 沒人上船停 34 秒，有人上船最多再等 5 秒；另一艘快到之前先開走，不會疊在一起
const [STAY, SPEED, EASE, SOON, CLEAR] = [34, 2.1, 5, 5, 6];
// 開出去繞一圈回來要多久
const TRIP = LAP / SPEED + EASE;
// 離開 q 秒之後走了多遠、多快（還沒開是負的）
function sail(q: number): { d: number; v: number } {
  if (q <= 0 || q >= TRIP) return { d: 0, v: 0 };
  if (q < EASE) return { d: (SPEED * q * q) / (2 * EASE), v: q / EASE };
  if (q > TRIP - EASE) return { d: LAP - (SPEED * (TRIP - q) ** 2) / (2 * EASE), v: (TRIP - q) / EASE };
  return { d: SPEED * (q - EASE / 2), v: 1 };
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, solid, mobile } = kit;
  const r = seeded(1615);
  const t = new Doton(kit);
  const post = (x: number, z: number, rad = 0.3) => solid.push({ x, z, r: rad });

  // ═══ 地 ═══
  const slabs = new Geo();
  const wide = new Geo();
  const [W0, W1] = [-92, 168];
  floorTiles(slabs, W0, STREET.x1 + 0.1, NORTH - 0.1, SOUTH, 4.2, '#d2c6b6', 0.2, 0, 1);
  floorTiles(slabs, -4.6, 4.6, SOUTH, DECK.wall, 2.3, '#d2c6b6', 0.2, 0, 2);
  // 大街中間一條深色的石頭
  floorTiles(slabs, -70, STREET.x1, STREET.z - 0.35, STREET.z + 0.35, 1.4, '#9a7a68', 0.4, 0.006, 3);
  floorTiles(slabs, STREET.x1 + 0.1, 126, STREET.z - SHINSEKAI.half - 0.1, STREET.z + SHINSEKAI.half + 0.1, 2.8, '#cbb090', 0.25, 0, 4);
  floorTiles(wide, W0, W1, -90, NORTH - 0.1, 14, '#a49e96', 0.12, -0.02, 5);
  floorTiles(wide, 90, W1, NORTH - 1.4, DECK.wall, 9, '#b4a694', 0.12, -0.02, 6);
  floorTiles(wide, W0, W1, DECK.south, 90, 14, '#a49e96', 0.12, -0.02, 7);
  floorTiles(slabs, -4.6, 4.6, DECK.south, 46, 2.3, '#d2c6b6', 0.2, 0, 8);
  floorTiles(t.deck, W0, W1, DECK.wall, CANAL.n, 3.1, '#bd916a', 0.45, DECK.y, 9, 0.14);
  floorTiles(t.deck, W0, W1, CANAL.s, DECK.south, 2.8, '#bd916a', 0.45, DECK.y, 10, 0.14);
  // 運河的石牆、木棧道後面的擋土牆
  t.at(0, 0, 0);
  const bank = (z: number, dir: 1 | -1, y0: number, y1: number, color: string) => {
    for (let x = W0; x < W1; x += 10) {
      const [a, b] = dir > 0 ? [x, x + 10] : [x + 10, x];
      t.stone.quad([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], [[a * 0.4 * dir, y0 * 0.4], [b * 0.4 * dir, y0 * 0.4], [b * 0.4 * dir, y1 * 0.4], [a * 0.4 * dir, y1 * 0.4]], [color], [0.6, 0.6, 1, 1]);
    }
  };
  bank(CANAL.n, 1, -4.4, DECK.y, '#9f988a');
  bank(CANAL.s, -1, -4.4, DECK.y, '#9f988a');
  // 樓梯巷要留洞，擋土牆只到兩邊
  for (const [z, dir] of [[DECK.wall - 0.03, 1], [DECK.south + 0.03, -1]] as const) for (const [x0, x1] of (dir > 0 ? [[W0, LANE.x - LANE.half], [LANE.x + LANE.half, W1]] : [[W0, W1]]) as [number, number][]) for (let x = x0; x < x1; x += 10) {
    const [a, b] = dir > 0 ? [x, Math.min(x1, x + 10)] : [Math.min(x1, x + 10), x];
    t.stone.quad([[a, DECK.y, z], [b, DECK.y, z], [b, 0.02, z], [a, 0.02, z]], [[a * 0.4 * dir, 0], [b * 0.4 * dir, 0], [b * 0.4 * dir, 0.9], [a * 0.4 * dir, 0.9]], ['#aaa394'], [0.7, 0.7, 1, 1]);
  }

  // ═══ 戎橋、樓梯、木棧道 ═══
  ebisuBridge(t);
  for (const z of [13.3, 6.5, -0.5]) for (const s of [-1, 1]) post(s * 2.94, z, 0.42);
  // 橋頭到樓梯的平台
  t.at(3.35, 0, DECK.mid);
  t.stone.box(-0.05, -1.15, 0, 0.7, 2.3, 4.6, { color: '#c9c2b4', top: '#e0d9cc' });
  stairs(t, MARKS.down, MARKS.deck, 1.9, 0.34);
  stairs(t, MARKS.up, MARKS.street, 1.9, 0.62);
  const open: [number, number][] = [...BENCH_X.map((x): [number, number] => [x - 2.4, x + 2.4]), [8.2, 15.2]];
  deckEdge(t, 3.2, 60, CANAL.n, 1, open);
  deckEdge(t, -60, -3.2, CANAL.n, 1, []);
  deckEdge(t, -60, 60, CANAL.s, -1, [[-3.4, 3.4]]);
  for (const x of [9.2, 16.2, 22.3, 28.6, 36, 44, 52, -8, -16, -24, -34]) { deckLamp(t, x, -0.55); if (x > 0 && x < 30) post(x, -0.55, 0.3); }
  for (const x of [-34, -25, -16, -7.5, 7.5, 14.5, 22, 29, 36, 44, 52]) deckLamp(t, x, 13.6);
  const seats: SeatSpot[] = [];
  BENCH_X.forEach((x, j) => {
    t.at(x, DECK.y, BENCH_Z);
    deckBench(t);
    [-0.6, 0.6].forEach((dx, i) => seats.push({ index: 4 + j * 2 + i, x: x + dx, y: DECK.y + 0.5, z: BENCH_Z, face: 0, view: { yaw: Math.PI, dist: 3.75, up: 1.42, aim: 1.6 } }));
  });
  t.at(8.6, DECK.y, -0.85, Math.PI);
  boatPost(t);
  post(8.6, -0.85, 0.4);
  // 木棧道走到底：不再往東走的地方擺花盆
  for (const [k, z] of [-5.2, -4.2, -3.2, -2.2].entries()) { t.at(34.6, DECK.y, z); planter(t, 0, 0, k + 11); }

  // ═══ 大樓的正面 ═══
  // 一棟：牆、正面（可以兩面）、屋頂；dir 1 朝南、-1 朝北
  let seed = 20;
  const top = GROUND + 4 * FLOOR + DECK.y;
  const face = (x0: number, x1: number, z: number, dir: 1 | -1, base: number, floors: number, wall: string, shops = true) => { seed += 1; t.at(dir > 0 ? x0 : x1, base, z, dir > 0 ? 0 : Math.PI); front(t, { L: x1 - x0, floors, wall, seed, shops }); };
  const mass = (x0: number, x1: number, z0: number, z1: number, base: number, H: number, wall: string) => {
    t.at((x0 + x1) / 2, 0, (z0 + z1) / 2);
    t.wall.box(0, (base + H) / 2, 0, x1 - x0 - 0.04, H - base, z1 - z0, { color: wall, top: '#8f8b92' });
    for (const s of [-1, 1]) { t.wall.box(0, H + 0.3, s * ((z1 - z0) / 2 - 0.12), x1 - x0, 0.6, 0.24, { color: wall }); t.wall.box(s * ((x1 - x0) / 2 - 0.12), H + 0.3, 0, 0.24, 0.6, z1 - z0, { color: wall }); }
  };
  // 街道北邊
  const n2 = (x0: number, x1: number, floors: number, wall: string, shops = true) => { const H = GROUND + floors * FLOOR; mass(x0, x1, NORTH - 8, NORTH, -0.1, H, wall); face(x0, x1, NORTH, 1, 0, floors, wall, shops); t.at(x0, 0, NORTH); rooftop(t, x1 - x0, 8, H, seed); };
  n2(-27, -17, 3, PALE[0]);
  n2(-17, -7, 4, PALE[5]);
  n2(7, 17, 4, PALE[1]);
  n2(17, 26.4, 3, PALE[2]);
  n2(26.4, 36, 3, PALE[3]);
  n2(43.5, 47, 3, PALE[4]);
  n2(53.5, 57.5, 4, PALE[7]);
  n2(65, STREET.x1, 3, PALE[1]);
  // 街道和木棧道中間：兩面都看得到
  const n1 = (x0: number, x1: number, wall: string, o: { street?: boolean; canal?: boolean } = {}) => { mass(x0, x1, SOUTH, DECK.wall, DECK.y - 0.1, top, wall); if (o.canal !== false) face(x0, x1, DECK.wall, 1, DECK.y, 4, wall); if (o.street !== false) face(x0, x1, SOUTH, -1, 0, 3, wall); };
  n1(-27, -16, PALE[3], { street: false });
  n1(-16, -4.6, PALE[6], { street: false });
  n1(4.6, 12.4, PALE[2], { street: false });
  n1(12.4, 20.4, PALE[5]);
  n1(20.4, LANE.x - LANE.half, PALE[0]);
  n1(LANE.x + LANE.half, 39.5, PALE[6], { canal: false });
  n1(46, 50.5, PALE[1], { canal: false });
  n1(57, 62.6, PALE[3], { canal: false });
  n1(62.6, STREET.x1, PALE[0], { canal: false });
  // 東邊河岸的背面一整排（坐船看得到）
  for (const [x0, x1, c] of [[LANE.x + LANE.half, 44, PALE[1]], [44, 54, PALE[4]]] as const) { t.at((x0 + x1) / 2, 0, DECK.wall - 0.12); t.wall.box(0, (top + DECK.y) / 2, 0, x1 - x0, top - DECK.y, 0.22, { color: c }); face(x0, x1, DECK.wall, 1, DECK.y, 4, c); }
  for (const [x0, x1] of [[54, 61], [61, 68]] as const) face(x0, x1, DECK.wall, 1, DECK.y, 4, PALE[7]);
  t.at(61, 0, DECK.wall - 0.12);
  t.wall.box(0, (top + DECK.y) / 2, 0, 14, top - DECK.y, 0.22, { color: PALE[7] });
  // 橋頭廣場兩邊、樓梯巷兩邊
  t.at(-4.6, 0, DECK.wall, Math.PI / 2);
  front(t, { L: THICK, floors: 3, wall: PALE[6], seed: 71 });
  t.at(4.6, 0, SOUTH, -Math.PI / 2);
  front(t, { L: THICK, floors: 3, wall: PALE[2], seed: 72 });
  laneWall(t, -1);
  laneWall(t, 1);
  // 南岸
  const s1 = (x0: number, x1: number, floors: number, wall: string) => { const H = DECK.y + GROUND + floors * FLOOR; mass(x0, x1, DECK.south, DECK.south + 8, DECK.y - 0.1, H, wall); face(x0, x1, DECK.south, -1, DECK.y, floors, wall); t.at(x1, 0, DECK.south, Math.PI); rooftop(t, x1 - x0, 8, H, seed); };
  s1(-26, -15, 4, PALE[1]);
  s1(-15, -4.6, 5, PALE[3]);
  s1(4.6, 10.4, 5, PALE[4]);
  s1(10.4, 19.6, 4, PALE[0]);
  s1(19.6, 25, 5, PALE[5]);
  s1(25, 34, 4, PALE[2]);
  s1(34, 43, 5, PALE[7]);
  // 橋南邊的街：兩邊的房子、街底
  for (const s of [-1, 1] as const) { t.at(s * 4.6, 0, s < 0 ? DECK.south + 8 : DECK.south, s < 0 ? Math.PI / 2 : -Math.PI / 2); front(t, { L: 8, floors: 3, wall: PALE[s < 0 ? 3 : 4], seed: 80 + s }); }

  // ═══ 五家大招牌的店 ═══
  const at: Record<'n' | 's', (x: number) => void> = { n: (x) => t.at(x, 0, NORTH), s: (x) => t.at(x, 0, SOUTH, Math.PI) };
  // 貼在正面中間的一點
  const spot = (x: number, y: number, side: 'n' | 's', k: number, z = 0.26): SignSpot => { at[side](x); const p = t.world(0, y, z); return { x: p.x, y: p.y, z: p.z, ry: side === 'n' ? 0 : Math.PI, k }; };
  SHOPS.forEach(([x, w, side], i) => { at[side](side === 'n' ? x : x + w); dotonShop(t, i, w, side === 'n' ? 8 : THICK); });
  const mid = (i: number) => SHOPS[i]![0] + SHOPS[i]![1] / 2;
  // 霓虹那家：直式的「道頓堀」一個字一個字亮，兩邊燈管往上跑
  at.n(mid(4));
  t.names.put('v-doton', 0, 3.98, 0.62, 1.86, { both: false, mode: 'roll' });
  t.flat.box(0, 6.7, 0.4, 2, 5.5, 0.4, { color: '#1f1a2a' });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k += 1) {
    const x = s * (1.24 + k * 0.42);
    neonFlow(t, x, s, k);
  }
  // 河兩岸的大招牌：一整個燈箱（比陽台還凸出來），前面趴著螃蟹、章魚、龍
  const BOX = 0.95;
  const bankAt = (x: number) => t.at(x, DECK.y, DECK.south, Math.PI);
  const bankSpot = (x: number, y: number, k: number, north = false): SignSpot => ({ x, y: DECK.y + y, z: north ? DECK.wall + BOX : DECK.south - BOX, ry: north ? 0 : Math.PI, k });
  for (const [x, w, y, h, c, shine, north] of [
    [15, 8.2, 7.5, 6.4, '#2a4a8a', '#5a86ff', false], [29.4, 7.6, 7.4, 6.6, '#f6c22e', '#ffc040', false], [-9.8, 8.4, 7.6, 6.2, '#7a1c2a', '#ff5a50', false],
    [8.5, 7.4, 7.6, 6, '#2a4a8a', '#5a86ff', true], [-9.9, 7.4, 7.6, 6, '#f6c22e', '#ffc040', true], [23.7, 7, 7.6, 5.6, '#7a1c2a', '#ff5a50', true],
  ] as const) {
    if (north) t.at(x, DECK.y, DECK.wall); else bankAt(x);
    t.flat.box(0, y, BOX / 2 - 0.05, w, h, BOX - 0.1, { color: '#2a2630' });
    t.flat.box(0, y, BOX - 0.06, w - 0.3, h - 0.3, 0.12, { color: c });
    bulbs(t, w - 0.14, h - 0.14, y, BOX);
    t.glow(0, y, BOX + 0.03, w * 0.62, h * 0.66, shine, c === '#f6c22e' ? 1.35 : 1);
    t.light(0, y - 1, 3.4, '#ffc890', 1.2);
  }

  // ═══ 霓虹字（都離地 3.5 公尺以上）═══
  // 大街：伸出來的直招牌、貼牆的
  for (const [side, id, hue, x, y, size] of [
    ['n', 'v-kuida', 'yellow', 35.2, 3.9, 0.95], ['s', 'v-ramen', 'cyan', 38.9, 3.9, 0.9], ['n', 'v-okono', 'yellow', 46.4, 3.8, 0.92], ['s', 'v-tako', 'red', 47, 3.9, 0.95], ['n', 'v-osaka', 'violet', 54.2, 3.8, 0.92], ['s', 'v-ookini', 'pink', 57.6, 3.9, 0.9],
    ['s', 'v-kani', 'red', 62.4, 3.8, 0.9], ['n', 'v-ramen', 'cyan', 24.6, 3.9, 0.9], ['s', 'v-kuida', 'yellow', 22, 3.9, 0.9], ['n', 'v-tako', 'red', 16, 3.9, 0.9], ['s', 'v-doton', 'pink', 13.4, 3.9, 0.95],
  ] as const) { at[side](x); bladeWord(t, id, hue, 0, y, size); }
  at.n(31); wallWord(t, 'h-kuida', 'red', 0, 4.2, 1.9, { mode: 'roll' });
  at.n(31); wallWord(t, 'h-osaka', 'yellow', 0, 7.2, 1.5, { mode: 'pulse', light: false });
  at.s(36.4); wallWord(t, 'v-doton', 'pink', 0.4, 4.2, 1.3);
  at.n(45.2); wallWord(t, 'v-kushi', 'green', 0.2, 4.4, 1.25);
  at.s(48.6); wallWord(t, 'v-shin', 'yellow', 0.3, 4.4, 1.3);
  at.n(55.9); wallWord(t, 'v-tako', 'red', 0.2, 4.4, 1.3);
  at.s(60); wallWord(t, 'h-ookini', 'green', 0, 4.5, 1.05);
  at.s(60); wallWord(t, 'h-doton', 'cyan', 0, 6.6, 1.2, { light: false });
  // 貼牆，不要伸出來擋到後面拱門的「新」
  at.n(65); wallWord(t, 'v-kushi', 'green', 0, 4.1, 1.2);
  at.s(65.4); wallWord(t, 'v-okono', 'yellow', 0, 4, 1.25);
  // 橋頭兩邊
  for (const [x, z, ry, id, hue, y, size] of [
    [-10.4, NORTH, 0, 'v-kani', 'red', 4, 1.3], [10.4, NORTH, 0, 'v-doton', 'pink', 4.2, 1.7], [13.6, NORTH, 0, 'v-okono', 'yellow', 4, 1.2], [-13.6, NORTH, 0, 'v-osaka', 'violet', 4, 1.2],
    [-14.9, DECK.wall, 0, 'v-kuida', 'yellow', 4, 1.3], [-21, DECK.wall, 0, 'h-okono', 'yellow', 5, 1.4],
    [13.3, DECK.wall, 0, 'v-ramen', 'cyan', 4, 1.25], [15.8, DECK.wall, 0, 'h-ookini', 'green', 4.8, 1.05], [18.6, DECK.wall, 0, 'v-osaka', 'violet', 4, 1.15], [27.75, DECK.wall, 0, 'v-tako', 'red', 4, 1.1],
    [36, DECK.wall, 0, 'v-okono', 'yellow', 4, 1.3], [40.4, DECK.wall, 0, 'h-tako', 'yellow', 5, 1.5], [46.6, DECK.wall, 0, 'v-ookini', 'pink', 4, 1.3], [56.4, DECK.wall, 0, 'v-osaka', 'violet', 4, 1.5], [60.6, DECK.wall, 0, 'h-okono', 'yellow', 5, 1.4], [-32, DECK.wall, 0, 'v-doton', 'pink', 4, 1.6], [-38, DECK.wall, 0, 'v-tako', 'red', 4, 1.5], [51, DECK.wall, 0, 'h-osaka', 'yellow', 5, 1.2], [-4.6, -8.5, Math.PI / 2, 'v-ookini', 'pink', 4, 1.2], [4.6, -8.5, -Math.PI / 2, 'v-kushi', 'green', 4, 1.3],
  ] as const) { t.at(x, z === DECK.wall ? DECK.y : 0, z, ry); wallWord(t, id, hue, 0, z === DECK.wall ? y + 1.2 : y, size); }
  // 對岸：坐在長椅上看到的
  bankAt(22.2); neonFan(t, 0, 5, 2.5, ['pink', 'violet', 'cyan', 'green', 'yellow']);
  bankAt(22.2); t.names.put('h-doton', 0, 9.6, 0.5, 1.35, { mode: 'roll' }); t.flat.box(0, 10.28, 0.25, 4.1, 1.5, 0.4, { color: '#26222e' });
  for (const [x, id, hue, y, size] of [[7.6, 'v-ookini', 'pink', 4, 1.6], [35.8, 'v-ramen', 'cyan', 4, 1.6], [39.8, 'h-kuida', 'red', 5.4, 1.5], [-20.4, 'h-osaka', 'yellow', 6, 1.7], [-6, 'v-kushi', 'green', 4, 1.3], [33, 'v-okono', 'yellow', 4.2, 1.1], [46.4, 'v-tako', 'red', 4, 1.6], [50.6, 'h-osaka', 'yellow', 5.4, 1.5], [55.4, 'v-kani', 'red', 4, 1.5], [59.6, 'v-kushi', 'green', 4, 1.6], [-31.6, 'v-ramen', 'cyan', 4, 1.6], [-37, 'v-kuida', 'yellow', 4, 1.6]] as const) { bankAt(x); wallWord(t, id, hue, 0, y, size, id === 'h-kuida' ? { mode: 'roll' } : {}); }
  for (const [x, id, hue, z, y, size, ry] of [
    [15, 'h-kani', 'red', DECK.south + 0.6, top + 0.4, 1.7, Math.PI], [29.5, 'h-tako', 'yellow', DECK.south + 0.6, top + 0.4, 1.8, Math.PI], [-9.8, 'h-osaka', 'yellow', DECK.south + 0.6, top + FLOOR + 0.4, 1.9, Math.PI], [38.4, 'h-okono', 'yellow', DECK.south + 0.6, top + FLOOR + 0.4, 1.7, Math.PI],
    [19.6, 'h-ramen', 'pink', DECK.wall - 0.6, top + 0.4, 1.6, 0], [-20, 'h-tako', 'yellow', DECK.wall - 0.6, top + 0.4, 1.8, 0], [45, 'h-kuida', 'red', DECK.wall - 0.6, top + 0.4, 1.7, 0],
  ] as const) { t.at(x, 0, z, ry); roofSign(t, id, hue, 0, y, size); }
  for (const [x, y] of [[mid(0), SHOP_H + 0.6], [mid(2), SHOP_H + 0.4]] as const) { at.n(x); t.keep(() => { t.sub(0, 0, -0.7); roofSign(t, x < 45 ? 'h-tako' : 'h-okono', x < 45 ? 'yellow' : 'red', 0, y + 0.1, 1.5); }); }

  // ═══ 戎橋正前方的大型電子看板 ═══
  mass(-7, 7, NORTH - 8, NORTH, -0.1, 12.6, '#8d92a4');
  t.at(-7, 0, NORTH);
  front(t, { L: 14, floors: 0, wall: '#8d92a4', seed: 91 });
  t.at(0, 0, NORTH);
  screenFrame(t);
  roofSign(t, 'h-doton', 'cyan', 0, 12.7, 2, 'roll');

  // ═══ 新世界 ═══
  t.at(STREET.x1, 0, STREET.z, -Math.PI / 2);
  shinsekaiArch(t, STREET.half - 0.2);
  for (const s of [-1, 1]) post(STREET.x1, STREET.z + s * (STREET.half - 0.2), 0.5);
  const [KN, KS] = [STREET.z - SHINSEKAI.half, STREET.z + SHINSEKAI.half];
  t.at(KUSHI.x, 0, KN);
  kushiShop(t, KUSHI.w, 8);
  mass(STREET.x1, KUSHI.x, KN - 6, KN, -0.1, 8, PALE[3]);
  face(STREET.x1, KUSHI.x, KN, 1, 0, 2, PALE[3]);
  // 往通天閣的街：兩邊一路到塔底下
  const k1 = (x0: number, x1: number, z: number, dir: 1 | -1, floors: number, wall: string) => { mass(x0, x1, dir > 0 ? z - 6 : z, dir > 0 ? z : z + 3.2, -0.1, GROUND + floors * FLOOR, wall); face(x0, x1, z, dir, 0, floors, wall); };
  k1(KUSHI.x + KUSHI.w, 90, KN, 1, 2, PALE[2]);
  k1(STREET.x1, 78, KS, -1, 2, PALE[5]);
  k1(78, 90, KS, -1, 3, PALE[0]);
  // 這兩棟的背面對著河（坐船看得到）
  face(STREET.x1, 78, DECK.wall, 1, DECK.y, 3, PALE[5]);
  face(78, 90, DECK.wall, 1, DECK.y, 4, PALE[0]);
  k1(90, 104, KN + 0.8, 1, 2, PALE[4]);
  k1(90, 104, KS - 0.8, -1, 2, PALE[3]);
  k1(104, 118, KN + 0.8, 1, 2, PALE[6]);
  k1(104, 118, KS - 0.8, -1, 2, PALE[1]);
  for (const [x, z, dir, id, hue, y] of [
    [70, KN, 1, 'v-shin', 'yellow', 3.8], [82, KN, 1, 'v-kushi', 'green', 3.8], [87, KN, 1, 'v-tako', 'red', 3.8], [93, KN + 0.8, 1, 'v-kuida', 'yellow', 3.7], [99, KN + 0.8, 1, 'v-ramen', 'cyan', 3.7], [106, KN + 0.8, 1, 'v-okono', 'yellow', 3.7], [113, KN + 0.8, 1, 'v-osaka', 'violet', 3.7],
    [74, KS, -1, 'v-kuida', 'yellow', 3.8], [80, KS, -1, 'v-osaka', 'violet', 3.8], [86, KS, -1, 'v-kushi', 'green', 3.8], [92, KS - 0.8, -1, 'v-ookini', 'pink', 3.7], [98, KS - 0.8, -1, 'v-kani', 'red', 3.7], [105, KS - 0.8, -1, 'v-kushi', 'green', 3.7], [112, KS - 0.8, -1, 'v-shin', 'yellow', 3.7],
  ] as const) { t.at(x, 0, z, dir > 0 ? 0 : Math.PI); bladeWord(t, id, hue, 0, y, 0.95); }
  // 炸串店門口的桌子：客人面向東邊的通天閣
  ([-1, 1] as const).forEach((s, j) => {
    t.at(SHINSEKAI.tableX, 0, STREET.z + s * SHINSEKAI.tableLat, Math.PI / 2);
    kushiTable(t);
    for (const dx of [-0.62, 0, 0.62]) { const p = t.world(dx, 0, -0.2); post(p.x, p.z, 0.75); }
    // 左手邊那位先（2D 由西到東）
    [0.55, -0.55].forEach((dx, i) => { const p = t.world(dx, 0.47, -0.72); seats.push({ index: 8 + j * 2 + i, x: p.x, y: p.y, z: p.z, face: Math.PI / 2, view: { yaw: Math.PI / 2 - s * 0.05, dist: 3.8, up: 1.3, aim: 1.95 } }); });
  });
  t.at(70.4, 0, STREET.z + 4.2, -1.9);
  billiken(t);
  post(70.4, STREET.z + 4.2, 0.95);
  const tower: TowerParts = { iron: new Geo(), deck: new Geo(), lights: new Geo(), cap: new Geo() };
  t.at(TOWER.x, 0, STREET.z, -Math.PI / 2);
  tsutenkaku(t, tower);
  // 往塔的路上，地上也有招牌的光
  t.at(0, 0, 0);
  (['yellow', 'pink', 'warm', 'green', 'warm', 'yellow', 'violet', 'warm'] as const).forEach((hue, k) => t.pool(hue, 88 + k * 4.6, STREET.z + (k % 2 ? 2.4 : -2.4), 4.6, 0.42));
  // 走到底：矮矮的車止
  for (let k = 0; k < 7; k += 1) { t.at(86.4, 0, STREET.z - 3 + k); t.flat.cyl(0, 0, 0, 0.1, 0.1, 0.62, 9, '#4a4f5a', 0.8, '#c8ced8'); t.neon.cyl(0, 0.48, 0, 0.105, 0.105, 0.05, 9, '#ffd88a'); }

  // ═══ 路邊的東西 ═══
  for (const [x, z] of [[-9, STREET.z + 3], [12, STREET.z - 3], [21, STREET.z + 3], [-20, STREET.z - 3], [91, STREET.z - 3.6], [101, STREET.z + 3.6], [111, STREET.z - 3.6]] as const) streetLamp(t, x, z);
  at.n(45.2); vending(t, -1, 0.5, '#c8482f');
  at.s(60.6); vending(t, 0, 0.5, '#2f5f9a');
  for (const [x, z, k] of [[35.2, SOUTH - 0.7, 3], [47.2, SOUTH - 0.7, 4], [66.2, NORTH + 0.7, 5], [56.6, NORTH + 0.7, 6]] as const) { t.at(x, 0, z); planter(t, 0, 0, k); }

  // ═══ 後面幾排、兩頭的大樓 ═══
  let n = 0;
  const row = (x0: number, x1: number, z: number, d: number, hMin: number, more: number, gap = 0.4) => { for (let x = x0; x < x1;) { const w = 7 + r() * 6; plainBlock(t, x + w / 2, z, w - gap, d, hMin + Math.floor(r() * more) * 2.5, PALE[(n * 3) % PALE.length]!, n); n += 1; x += w; } };
  row(-90, -30, NORTH - 5, 9.6, 10, 3);
  row(-90, -30, (SOUTH + DECK.wall) / 2, THICK, 7.5, 3);
  row(-90, -30, DECK.south + 5, 10, 10, 3);
  row(43.4, 160, DECK.south + 5, 10, 10, 3);
  row(90, 124, -4.4, 3, 7.5, 1);
  row(-60, 118, -38, 12, 12.5, 4);
  row(-70, 118, -58, 13, 17.5, 5, 3);
  row(-60, 150, 36, 12, 12.5, 4);
  row(-70, 150, 56, 13, 17.5, 5, 3);
  row(122, 160, -34, 10, 7.5, 2);
  row(146, 176, -20, 12, 7.5, 3);
  row(146, 176, -4, 10, 7.5, 3);
  plainBlock(t, 0, 50, 18, 8, 15, PALE[1], 3);
  for (const x of [-97, 172]) plainBlock(t, x, 6.5, 8, 24, 15, PALE[0], n);
  plainBridge(t, -44);
  plainBridge(t, 64);
  const far = new Geo();
  const farLights = new Geo();
  skyline(far, farLights, 40, 0, 250, 2.7, '#b4c4d2', 77, true);
  skyline(far, farLights, 40, 0, 205, 1.9, '#9fb2c2', 4242, true);

  // ═══ 材質、放進場景 ═══
  const wash = { value: new Color(0, 0, 0) };
  const floorWash = { value: new Color(0, 0, 0) };
  const two = { side: DoubleSide };
  const put = (g: Geo, m: Material, cast = true, mirrorIt = true, receive = true) => { const mesh = add(g.build(), m, cast, receive); return mirrorIt ? mirrored(mesh) : mesh; };
  put(t.wall, washed(building(wallTexture()), wash));
  put(t.flat, washed(building(null, two), wash));
  put(t.stone, washed(building(blockTexture(), two), wash));
  put(t.wood, washed(building(woodTexture()), wash));
  put(slabs, washed(lambert(pavingTexture()), floorWash), false, false);
  put(wide, washed(lambert(pavingTexture()), floorWash), false, false);
  put(t.deck, washed(lambert(plankTexture()), floorWash), false, false);
  const pair = (make: (night: boolean) => ReturnType<typeof glassTexture>) => [keep(make(false)), keep(make(true))] as const;
  const [glassTex, roomTex, blockTex] = [pair(glassTexture), pair(shopTexture), pair(blockWindows)];
  const glass = keep(new MeshBasicMaterial({ map: glassTex[0], vertexColors: true, side: DoubleSide }));
  put(t.glass, glass, false, true, false);
  const room = keep(new MeshBasicMaterial({ map: roomTex[0], vertexColors: true }));
  put(t.room, room, false, true, false);
  const neon = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  put(t.neon, neon, false, true, false);
  const haloMat = haloMaterial(kit);
  const halos = put(t.halo, haloMat, false, !mobile, false);
  const blockMat = washed(lambert(blockTex[0], { emissive: new Color('#ffffff'), emissiveMap: blockTex[1] }), wash);
  put(t.block, blockMat, false);
  put(t.leaf, washed(kit.leafy(greenTexture(), 0.02), wash), true, false).userData.ghost = true;
  if (!t.bloom.empty) put(t.bloom, washed(kit.leafy(greenTexture(), 0.021), wash), true, false).userData.ghost = true;
  if (!t.bark.empty) put(t.bark, washed(lambert(barkTexture()), wash), true, false);
  const words = t.names.finish();
  if (words) mirrored(words);
  const runs = t.run.finish();
  if (runs) mirrored(runs);
  const farMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  put(far, farMat, false, true, false);
  const farGlow = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  const farWindows = put(farLights, farGlow, false, true, false);
  // 通天閣
  const ironMat = washed(building(null, two), wash, 0.02);
  put(tower.iron, ironMat, false, false);
  put(tower.deck, ironMat, false, false);
  const towerLights = put(tower.lights, neon, false, false, false);
  const capMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  put(tower.cap, capMat, false, false, false);
  // 地上的光暈，一種顏色一塊
  const TINT = { ...NEON, warm: '#ff9c48' } as const;
  const pools = (Object.keys(t.pools) as (keyof typeof TINT)[]).filter((k) => t.pools[k].length).map((k) => glowDiscs(kit, t.pools[k], TINT[k]));
  // 電子看板的畫面
  const picture = screenPicture();
  const screenMat = keep(new MeshBasicMaterial({ map: keep(picture.texture) }));
  const screen = mirrored(add(new PlaneGeometry(SCREEN.w, SCREEN.h), screenMat, false, false));
  screen.matrix.makeTranslation(0, SCREEN.y + SCREEN.h / 2, NORTH + 0.52);
  screen.matrixWorldNeedsUpdate = true;

  // ═══ 會動的大招牌 ═══
  const signs = [
    octopusSign(kit, [spot(mid(0), SIGN_Y - 0.2, 'n', 0.96), bankSpot(29.4, 7.3, 1.12), bankSpot(-9.9, 7.5, 1.04, true)]),
    crabSign(kit, [spot(mid(1), SIGN_Y - 0.5, 's', 0.96), bankSpot(15, 6.9, 1.22), bankSpot(8.5, 7.05, 1.12, true)]),
    okonomiSign(kit, [spot(mid(2), SIGN_Y, 'n', 0.98)]),
    dragonSign(kit, [spot(mid(3), SIGN_Y - 0.05, 's', 0.96), bankSpot(-9.8, 7.5, 1.2), bankSpot(23.7, 7.5, 1.02, true)]),
  ];
  for (const s of signs) mirrored(s.mesh);

  // ═══ 天空、水 ═══
  const sky = canalSky(kit);
  const water = canalWater(kit, sky, { edges: [[W0, CANAL.n, W1, CANAL.n], [W1, CANAL.s, W0, CANAL.s]], sharp: 0.55 });
  water.setY(CANAL.y);
  // 走進大街就看不到河了：水面（和倒影那一次）先不畫
  const pond: Object3D[] = [];
  scene.traverse((o) => { if (o instanceof Mesh && o.material === water.mat) pond.push(o); });
  const shore: HueLamp[] = t.lamps.filter((l) => l.z > DECK.wall - 0.5 && l.z < DECK.south + 0.5 && l.x > -50 && l.x < 60);

  // ═══ 會動的 ═══
  const dummy = new Object3D();
  dummy.rotation.order = 'YXZ';
  const many = (g: Geo, m: Material, count: number) => { const x = keep(new InstancedMesh(keep(g.build()), m, count)); x.userData.moves = true; x.frustumCulled = false; scene.add(x); return mirrored(x); };
  const setOne = (m: InstancedMesh, i: number) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const [boatG, boatL] = [new Geo(), new Geo()];
  tourBoat(boatG, boatL);
  const plainMat = washed(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), wash);
  const boats = [many(boatG, plainMat, 2), many(boatL, neon, 2)] as const;
  const boatLamps = [0, 1].map((): HueLamp => ({ x: 0, y: CANAL.y + 1.2, z: 5, r: 0.8, hue: '#ffd8a0' }));
  shore.push(...boatLamps);
  t.lamps.push(...boatLamps);
  const [here, ahead] = [new Vector3(), new Vector3()];
  // 兩艘船各自什麼時候開（比現在晚＝還停著）
  const go = [0, 0];
  // 第 i 艘船現在的位置放進 dummy，回傳快慢
  const putBoat = (i: number, now: number) => {
    const { d, v } = sail(now - go[i]!);
    const u = (((d / LAP) % 1) + 1) % 1;
    lap.getPointAt(u, here);
    lap.getTangentAt(u, ahead);
    dummy.position.set(here.x, CANAL.y + Math.sin(now * 1.15 + i * 2) * 0.025, here.z);
    dummy.rotation.set(Math.sin(now * 0.9 + i) * 0.008, Math.atan2(ahead.x, ahead.z), Math.sin(now * 0.8 + i) * 0.014);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    return v;
  };
  // 停在碼頭、至少還有一秒才開的那艘
  const docked = (now: number) => go.findIndex((g) => g - now > 1);
  // 坐上哪一艘：上船那一刻停著的那艘
  let mine = 0;
  let clock = -99;
  let aboard = false;
  const schedule = (now: number) => {
    // 第一次、或畫面停了很久才回來：重新排，一艘停著、一艘在對面
    if (Math.abs(now - clock) > 3) { go[0] = now + STAY; go[1] = now + STAY - (STAY + TRIP) / 2; }
    clock = now;
    for (const i of [0, 1]) {
      if (now - go[i]! >= TRIP) go[i] = now + STAY;
      if (go[i]! <= now) continue;
      const other = go[1 - i]!;
      if (other <= now) go[i] = Math.max(now, Math.min(go[i]!, other + TRIP - CLEAR));
      if (aboard && i === mine) go[i] = Math.min(go[i]!, now + SOON);
    }
    aboard = false;
  };
  let asked = -9;
  const ride: Ride = {
    emoji: '🚤',
    title: { 'zh-TW': '搭觀光船遊道頓堀', 'en-US': 'Take a Dotonbori canal cruise' },
    board: { x: DOCK.x, z: -1.4, r: 3.4, up: 2.4 },
    ready: (now) => docked(now) >= 0,
    seat(now) {
      if (now - asked > 1) mine = Math.max(0, docked(now));
      asked = now;
      aboard = true;
      putBoat(mine, now);
      const p = ahead.set(...BOAT_SEAT).applyMatrix4(dummy.matrix);
      return { x: p.x, y: p.y, z: p.z, heading: Math.PI - dummy.rotation.y };
    },
    view: { dist: 3.1, up: 1.15, aim: 1.35, yaw: 0.16 },
  };
  const person = (look: readonly [number, number, number, number], k: number) => { const p = makePerson(lookColors(look[0], look[1], { body: look[2], acc: look[3] }), 40 + k * 3.7); keep(p); scene.add(p.group); return p; };
  const skippers = [person([1, 3, 0, 2], 1), person([3, 5, 1, 2], 2)];
  // 站著的人：三家店的老闆、橋上和看板前面拍照的人。[x, y, z, 臉朝哪]
  const [E, S, N] = [Math.PI / 2, Math.PI, 0];
  const folk = ([
    [38.7, 0, NORTH + 0.32, S, [0, 1, 0, 2]], [51.4, 0, NORTH + 0.32, S, [2, 4, 1, 4]], [KUSHI.x + 3.2, 0, KN + 0.75, S, [1, 6, 0, 2]],
    [-2.35, 0.86, 8.6, -E, [3, 2, 1, 0]], [-2.35, 0.86, 7.7, -E, [0, 5, 0, 0]], [-1.6, 0, NORTH + 4.6, N, [2, 6, 1, 3]], [-0.6, 0, NORTH + 4.8, N, [4, 1, 0, 0]], [2.4, 0, NORTH + 3.9, N, [1, 2, 0, 5]],
  ] as const).map(([x, y, z, heading, look], i) => ({ p: person(look, 5 + i), x, y, z, heading }));
  post(-2.35, 8.6, 0.42); post(-2.35, 7.7, 0.42);
  // 對岸走來走去的人
  const strollers = ([[7, 24, 15.4, 0.7, [2, 3, 1, 0]], [12, 38, 16.2, 0.55, [0, 6, 0, 4]], [-24, -5, 15.8, 0.6, [4, 2, 1, 0]]] as const).map(([x0, x1, z, v, look], i) => ({ p: person(look, 20 + i), x0, x1, z, v }));
  // 店門口、鍋子、龍的拉麵的熱氣
  const pot = spot(mid(3), 0, 's', 1);
  const puffs = steam(kit, [
    { x: 37.9, y: 1.2, z: NORTH + 0.8, size: 0.5, rise: 1.2 }, { x: 40, y: 1.2, z: NORTH + 0.8, size: 0.46, rise: 1.1 }, { x: 51, y: 1.2, z: NORTH + 0.8, size: 0.55, rise: 1.3 }, { x: 52.4, y: 1.2, z: NORTH + 0.8, size: 0.46, rise: 1.1 },
    { x: pot.x - 1.6, y: 0.8, z: SOUTH - 0.65, size: 0.5, rise: 1.4 }, { x: KUSHI.x + 5.4, y: 1.3, z: KN + 0.9, size: 0.5, rise: 1.2 }, { x: pot.x - 0.1, y: SIGN_Y - 1.4, z: SOUTH - 1.6, size: 0.8, rise: 1.5, spread: 0.3 },
  ], mobile ? 4 : 6, 30);
  const birdG = new Geo();
  bird(birdG);
  const GULLS = 6;
  const gulls = many(birdG, plainMat, GULLS);

  let dark = false;
  let last = 0;
  let shown = -1;
  let seated = false;
  const lampNear = mobile ? 22 : 34;
  const atX = (x: number) => nearest(x, STREET.z).s;
  return {
    seats,
    shops: [doorAt(PATH, 0, atX(38.8), -1, { stand: 2.3, r: 3.6, out: 2.9, up: 2.75 }), doorAt(PATH, 1, atX(51.2), -1, { stand: 2.3, r: 2.9, out: 2.9, up: 2.75 }), doorAt(PATH, 2, atX(KUSHI.x + 2.6), -1, { stand: 2.6, r: 3.2, out: 3.7, up: 2.9 })],
    rides: [ride],
    // 坐在桌邊的時候小牌子會擋到通天閣
    badges: () => !seated,
    setNight(v) {
      dark = v;
      sky.set(v ? SKY_NIGHT : SKY_DAY, v);
      water.set(v ? WATER_NIGHT : WATER_DAY);
      wash.value.set(v ? '#d8809a' : '#000000').multiplyScalar(v ? 0.3 : 0);
      floorWash.value.set(v ? '#d0809a' : '#000000').multiplyScalar(v ? 0.11 : 0);
      glass.map = glassTex[v ? 1 : 0];
      if (v) glass.color.setRGB(1.25, 1.1, 0.96); else glass.color.set('#dfe6ea');
      room.map = roomTex[v ? 1 : 0];
      if (v) room.color.setRGB(1.2, 1.08, 0.95); else room.color.set('#f0eae2');
      if (v) neon.color.setRGB(1.5, 1.4, 1.3); else neon.color.set('#e6dfd4');
      t.names.setNight(v, 1.6);
      t.run.setNight(v, 1.7);
      halos.visible = v;
      haloMat.color.setScalar(0.4);
      blockMat.emissiveIntensity = v ? 1 : 0;
      blockMat.color.set(v ? '#8a80a8' : '#ffffff');
      farMat.color.set(v ? '#2f2750' : '#ffffff');
      farGlow.color.setRGB(1.5, 1.3, 1.1);
      farWindows.visible = v;
      towerLights.visible = true;
      screenMat.color.setScalar(v ? 1.08 : 1);
      for (const s of signs) s.setNight(v);
      for (const p of pools) p.visible = v;
      puffs.material.opacity = v ? 0.3 : 0.5;
      puffs.material.color.set(v ? '#ffd8c0' : '#ffffff');
      gulls.visible = !v;
    },
    update(now, me, camera) {
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      seated = me.y > 0.3 && me.s > MARKS.gate;
      const inStreet = me.s > MARKS.street + 3 && me.y > -1 && camera.position.x > 34.5;
      for (const o of pond) o.visible = !inStreet;
      // 大招牌：看不到的先停
      signs.forEach((s, i) => { s.mesh.visible = i !== 2 || camera.position.z < -8; if (me.s < MARKS.gate + 12 || me.y < -1) s.update(now); });
      const tick = Math.floor(now * 10);
      if (tick !== shown && !(inStreet && me.s > MARKS.street + 8)) { shown = tick; picture.draw(now); }
      // 塔頂的燈：每三秒換一個顏色（跟 2D 一樣）
      capMat.color.set(dark ? ['#ff6060', '#60a0ff', '#ffffff', '#ffd060'][Math.floor(now / 3) % 4]! : '#d0d4da').multiplyScalar(dark ? 1.9 : 1);
      schedule(now);
      for (let i = 0; i < 2; i += 1) {
        const v = putBoat(i, now);
        for (const m of boats) m.setMatrixAt(i, dummy.matrix);
        water.boats[i]!.set(dummy.position.x, dummy.position.z, Math.sin(dummy.rotation.y), Math.cos(dummy.rotation.y));
        water.speeds[i] = v;
        boatLamps[i]!.x = dummy.position.x;
        boatLamps[i]!.z = dummy.position.z;
        const h = here.set(...SKIPPER).applyMatrix4(dummy.matrix);
        skippers[i]!.update(h.x, h.y, h.z, Math.PI - dummy.rotation.y, false, 0, now, dt);
      }
      for (const m of boats) m.instanceMatrix.needsUpdate = true;
      for (const f of folk) f.p.update(f.x, f.y, f.z, f.heading, false, 0, now, dt);
      strollers.forEach((w, i) => {
        const span = w.x1 - w.x0;
        const u = ((now * w.v) / span + i * 0.7) % 2;
        w.p.update(w.x0 + (u < 1 ? u : 2 - u) * span, DECK.y, w.z, u < 1 ? E : -E, true, now * 0.9, now, dt);
      });
      puffs.update(now, me, camera);
      if (!dark) {
        for (let i = 0; i < GULLS; i += 1) {
          const a = now * (0.1 + (i % 3) * 0.02) + i * 1.7;
          const R = 11 + (i % 4) * 5;
          dummy.position.set(12 + Math.cos(a) * R * 1.6, 11 + (i % 4) * 1.6 + Math.sin(now * 0.7 + i * 2) * 0.6, 6 + Math.sin(a) * R * 0.5);
          dummy.rotation.set(0, -a, 0.2);
          dummy.scale.set(1.3, Math.sin(now * 5.5 + i) * 1.6, 1.3);
          setOne(gulls, i);
        }
        gulls.instanceMatrix.needsUpdate = true;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
      }
      water.glows(shore, camera, dark && !inStreet ? 0.6 : 0);
      // 引擎只看近的燈
      kit.lampsAt.length = 0;
      for (const l of t.lamps) if (Math.abs(l.x - me.x) < lampNear && Math.abs(l.z - me.z) < 20) kit.lampsAt.push(l);
    },
  };
}
// 一圈燈泡（寬、高、中心高度）
function bulbs(t: Doton, w: number, h: number, y: number, z: number): void {
  const L = 2 * (w + h);
  const n = Math.round(L / 0.42);
  for (let k = 0; k < n; k += 1) {
    const d = (k / n) * L;
    const [x, v] = d < w ? [d, 0] : d < w + h ? [w, d - w] : d < w * 2 + h ? [w * 2 + h - d, h] : [0, L - d];
    bulb(t.run.geo, x - w / 2, y - h / 2 + v, z, k % 2 ? '#fff0c0' : '#ffd23f', k / 5);
  }
}
// 霓虹那家兩邊往上流的燈管
function neonFlow(t: Doton, x: number, s: number, k: number): void {
  const hue = (['pink', 'violet', 'cyan', 'green', 'yellow'] as const)[k]!;
  neonTube(t.run.geo, Array.from({ length: 12 }, (_, i): [number, number] => [x + Math.sin(i * 0.9 + k * 0.6) * 0.13 * s, 4.1 + i * 0.44]), 0.32, NEON[hue], 0.11, k * 0.17, 4);
}

// 鏡頭留在街道裡：大街兩邊、樓梯巷、木棧道靠房子那邊
function confine(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  if (me.y < -2.4) return;
  if (me.s > MARKS.street - 1) {
    // 剛從樓梯巷走出來：鏡頭還在巷子裡
    if (me.x < LANE.x + 4.5 && at.x > LANE.x - LANE.half + 0.5 && at.x < LANE.x + LANE.half - 0.5) return;
    // 俯視的時候再往路中間靠：招牌都伸到街上來了
    const wide = (at.x > STREET.x1 ? SHINSEKAI.half - 0.6 : STREET.half - 0.55) - smooth(3.6, 5.4, at.y) * 3.2;
    at.z = Math.min(STREET.z + wide, Math.max(STREET.z - wide, at.z));
  } else if (me.s > MARKS.up - 2 && at.z < DECK.wall + 0.5) at.x = Math.min(LANE.x + LANE.half - 0.5, Math.max(LANE.x - LANE.half + 0.5, at.x));
  else if (me.s > MARKS.deck) at.z = Math.max(DECK.wall + 0.6, at.z);
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [38, 0, -4],
  shadow: [56, 40],
  far: 640,
  farBlur: 0.35,
  start: 1.4,
  end: LENGTH - 0.6,
  margin: () => 0.5,
  stepY,
  confine,
  // 大街抬頭看招牌、新世界抬頭看通天閣
  lookUp: (s) => 0.35 * (1 - smooth(MARKS.down - 6, MARKS.down, s)) + 0.3 * smooth(MARKS.deck, MARKS.deck + 4, s) * (1 - smooth(MARKS.up - 2, MARKS.up + 2, s)) + 1.05 * smooth(MARKS.street + 4, MARKS.street + 12, s),
  gaze: (s) => 1 + 3.4 * smooth(MARKS.street - 2, MARKS.street + 4, s),
  lampColor: '#ffbe78',
  lampTint: (l) => hueColor.set((l as HueLamp).hue ?? '#ffbe78'),
  bounce: '#ffd0a4',
  nightDust: '#ffd8a0',
  dayDust: '#fff4d8',
  visitors: { shirts: [2, 5, 3, 6], from: MARKS.street + 6, span: MARKS.gate - MARKS.street - 8, lat: 1.05 },
  beams: 0,
  build,
};
