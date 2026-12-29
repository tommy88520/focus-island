// 高美濕地：攤販區和紅白條紋的高美燈塔（海堤擋住，還看不到濕地）→ 石階走上海堤，濕地、夕陽、整排風車一次打開 → 堤頂步道 → 木棧道一路往西 → 看夕陽的平台。
// 潮水 8 分鐘漲退一次，跟 2D 同一個 tide()、同一個時間（兩邊都是 requestAnimationFrame 的時間），漲退的高低 2D、3D 一樣。
// 白天是金色的夕陽倒映在水上；晚上是銀河、星星的倒影，加上風車頂的紅燈、燈塔轉動的光束和棧道的矮燈。
import { CircleGeometry, Color, DoubleSide, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector2, Vector3, type BufferGeometry, type Material } from 'three';
import { tide } from 'src/pages/index/pixel/gaomeiArt';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Lamp } from '../build';
import { MIRROR, canalSky, canalWater, glowDiscs, mirrored, type CanalColors, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { mountain } from '../sea';
import { steam } from '../snow';
import { stalls } from '../stall';
import { barkTexture, grassTexture, woodTexture } from '../textures';
import { turbines } from '../turbine';
import {
  BAY, LENS_Y, Parts, banner, beamGeometry, beamMaterial, bench, boardwalk, burrow, busStop, car, casuarina, concreteTexture, crab, crestTexture, deckThings, egret, farShore, floors, flowerBed, flyer, gateSign, hut, lighthouse, mudGeometry, mudTexture,
  needleTexture, planter, plazaTexture, plover, roadTexture, scooter, seawall, sedge, sedgeTexture, signTexture, slopeGrass, starDome, streetLamp, table, tetrapod, turfTexture, washed, wetMud, type Floors, type MudColors,
} from './gaomeiBuild';
import { BOARD, CREST, DIKE, HIGH, LENGTH, LOW, MARKS, VIEW, margin, mudAt, nearest, shoreX, stepY, toWorld } from './gaomeiPath';

const DAY: Mood = { sun: '#ffc48a', sunI: 2.7, sky: '#f4dcd0', ground: '#b0907a', hemi: 2.1, fog: '#f3b48c', fogD: 0.0017, top: '#6a96c8', horizon: '#f6b384', exposure: 0.86, bloom: 0.34, fill: 1.25 };
const NIGHT: Mood = { sun: '#93a8f4', sunI: 0.8, sky: '#5670b8', ground: '#3a4468', hemi: 1.15, fog: '#2c3466', fogD: 0.0014, top: '#0a1236', horizon: '#4a4a86', exposure: 1.08, bloom: 0.7, fill: 0.3 };
const SUN_AT: [number, number, number] = [-0.165, 0.118, -0.98];
const MOON_AT: [number, number, number] = [-0.24, 0.27, -0.93];
const SKY_DAY: CanalSkyColors = { top: '#7a88c0', mid: '#e8b6a4', hor: '#fb9a56', away: '#e6b4a8', cloud: '#ffc49c', halo: '#ff9c50', disk: [2.6, 1.9, 1.05], at: SUN_AT, size: 0.99925 };
const SKY_NIGHT: CanalSkyColors = { top: '#090f34', mid: '#1c2760', hor: '#6a5c94', away: '#3c4484', cloud: '#3a4280', halo: '#7f8cd8', disk: [1.9, 1.84, 1.6], at: MOON_AT, size: 0.99955 };
const WATER_DAY: CanalColors = { deep: '#5d7186', shallow: '#9a8f92', glint: '#ffc88a', foam: '#fff0dc', stretch: 0.0035, mirror: 0.72, gain: 1 };
const WATER_NIGHT: CanalColors = { deep: '#0c1536', shallow: '#1c2a58', glint: '#8f9ce0', foam: '#8fa0d8', stretch: 0.01, mirror: 0.74, gain: 1.35 };

// 燈塔、桌子、攤車
const TOWER = { x: -5.6, z: 14.6 };
// 棧道從這裡（z）開始往西
const MARKS_Z = -2.6;
const TABLES = [[-18.8, 15.7, '#2f8a8a'], [-18.8, 19.7, '#e07a3a'], [-18.8, 23.7, '#2f6ab0']] as const;
// 角度（0 朝西、往右轉是正）→ 從 a 看向 b
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, -(b.z - a.z));

// 棧道北邊凸出去的那一塊底下
const inBay = (x: number, z: number) => { const n = nearest(x, z); return n.s > BAY.s0 - 0.4 && n.s < BAY.s1 + 0.4 && n.lat > 0 && n.lat < BAY.lat + 0.4; };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, mobile, lampsAt } = kit;
  const r = seeded(825);
  const t = new Parts();
  const f: Floors = { turf: new Geo(), plaza: new Geo(), crest: new Geo(), road: new Geo() };
  const lamps: Lamp[] = [];
  const seats: SeatSpot[] = [];
  const sit = (index: number, dx: number, y: number, dz: number, face: number, view: SeatSpot['view']) => { const v = t.world(dx, y, dz); seats.push({ index, x: v.x, y: v.y, z: v.z, face, view }); };

  floors(t, f);
  seawall(t, f);

  // ═══ 攤販區：兩台攤車、直立旗、三張陽傘桌（座位 9–11，看燈塔和堤上的天空）═══
  const carts = stalls(kit, [
    { shop: 0, x: -18.5, y: 0, z: 29.2, ry: Math.PI / 2, name: '筒仔米糕', awning: '#b8452a', goods: ['#6b4226', '#f2e3c0', '#6b4226', '#c98a4a'], keeper: [0, 4, 0, 2] },
    { shop: 1, x: -9.5, y: 0, z: 28.6, ry: -Math.PI / 2, name: '芋頭酥', awning: '#7b4fb0', goods: ['#c8a0e0', '#f6e7c8', '#b58ad8', '#f6e7c8'], ware: 'bowl', keeper: [3, 5, 1, 4] },
  ]);
  t.at(-18.2, 0, 31.4, 0.12); banner(t, 'flag0');
  t.at(-10.3, 0, 26.5, 0.12); banner(t, 'flag1');
  TABLES.forEach(([x, z, color], i) => {
    const seat = { x, z };
    const at = { x: x + 0.36, z: z - 0.98 };
    t.at(at.x, 0, at.z);
    table(t, color, [[-0.36, 0.98], [0.5, -0.92], [1.02, 0.24]]);
    const yaw = toward(seat, TOWER);
    sit(9 + i, -0.36, 0.42, 0.98, Math.atan2(0.36, -0.98), { yaw: yaw - [0.3, 0.12, 0.06][i]!, dist: 4.6, up: 0.95, aim: 1.6 });
  });

  // ═══ 高美燈塔、塔下的長椅（座位 7、8）、入口牌、服務站 ═══
  t.at(TOWER.x, 0, TOWER.z, -0.25);
  lighthouse(t);
  for (const [i, x, z] of [[7, -9.9, 23.2], [8, -9.2, 19.2]] as const) {
    const yaw = toward({ x, z }, TOWER);
    t.at(x, 0, z, Math.PI - yaw);
    bench(t);
    sit(i, 0, 0.5, 0.02, Math.PI - yaw, { yaw: yaw - (i === 7 ? 0.05 : 0.12), dist: i === 7 ? 4.6 : 5.8, up: i === 7 ? 0.7 : 0.55, aim: i === 7 ? 2.35 : 2.7 });
  }
  t.at(-9.1, 0, 12.2, 0.02); gateSign(t);
  t.at(3.2, 0, 20.4, -Math.PI / 2); hut(t);
  flowerBed(t, -9.2, -8.2, 12.2, 17, 26, 3);
  flowerBed(t, -3.4, 5.4, 11.9, 13.4, 60, 4);
  flowerBed(t, -24.4, -17.2, 11.9, 12.8, 46, 5);
  for (const [x, z, H, s] of [[-1.2, 13.2, 8.2, 1], [3.4, 12.6, 9.4, 2], [8, 11.4, 8.6, 3], [12.4, 13.6, 9.8, 4], [17.4, 11.8, 9, 5], [22.8, 14.4, 9.6, 6], [28.6, 12.4, 8.8, 7], [35, 14, 9.4, 8], [9.6, 27, 8.6, 9], [13.6, 31, 9.4, 10], [10.4, 35.6, 8.4, 11], [-27, 14.2, 8.4, 12], [-31.6, 17.6, 9.2, 13], [-28.4, 23, 8.2, 14], [-33, 28.6, 9.4, 15], [-28.6, 34.6, 8.6, 16], [-38.4, 13.4, 9, 17], [-46, 15.4, 9.4, 18]] as const) casuarina(t, x, z, H, s);
  for (const [x, z, ry] of [[-21.8, 27.2, Math.PI / 2], [-6.4, 25.4, -Math.PI / 2], [-16.9, 12.4, Math.PI], [-1.6, 33, -Math.PI / 2]] as const) streetLamp(t, lamps, x, 0, z, ry);

  // ═══ 後面：停車場、候車亭 ═══
  for (const [x, z, c] of [[-20.2, 41.2, '#e8ecf0'], [-14.4, 41.2, '#c8352b'], [-5.7, 41.2, '#3a5a8a']] as const) { t.at(x, 0, z, Math.PI); car(t, c); }
  for (const [x, c] of [[-1.8, '#f2f2f2'], [-0.8, '#3b82f6']] as const) { t.at(x, 0, 40.4, Math.PI + 0.12); scooter(t, c); }
  t.at(-24, 0, 37.4); t.flat.cyl(0, 0, 0, 0.04, 0.04, 2.6, 8, '#6a6e78'); t.flat.box(0, 2.4, 0, 0.7, 0.7, 0.05, { color: '#174a86' }); t.label('park', 0, 2.4, 0.03, 0.66, 0.66);
  planter(t, -20.4, 37.3, 5.4, 11); planter(t, -7.8, 37.3, 5.4, 12);
  for (const [x, z, H, s] of [[-29, 57.2, 8.8, 21], [-22.4, 57.6, 9.6, 22], [-19, 57, 8, 26], [-8.4, 57.4, 9, 23], [-2.6, 57.2, 9.8, 24], [4.4, 57.6, 8.6, 25]] as const) casuarina(t, x, z, H, s);
  t.at(12.6, 0.05, 45.9, 0); busStop(t, lamps);
  streetLamp(t, lamps, -16.6, 0, 47.4, Math.PI, 3.6);

  // ═══ 堤頂：長椅座位 6、5、4（從南到北，面西）、路燈 ═══
  for (const [i, x] of [[6, -9.2], [5, -6.3], [4, -3.4]] as const) {
    t.at(x, CREST, -1.62, Math.PI);
    bench(t);
    sit(i, 0, 0.5, 0.02, Math.PI, { yaw: 0.1, dist: 4.3, up: 1.2, aim: 1.42 });
  }
  for (const x of [-21, -8.6, 2.6, 14]) streetLamp(t, lamps, x, CREST, 2.55, Math.PI, 2.9);

  // ═══ 木棧道、平台：座位 0–3 ═══
  boardwalk(t, lamps);
  deckThings(t, lamps);
  // 0、1 前排（右、左），2、3 後排（右、左）；後排各往外偏一點，看出去不會疊到前排
  for (const [i, s, lat, turn] of [[0, 9.6, 2.7, 0], [1, 9.6, -2.7, 0.04], [2, 5, 3, 0.3], [3, 5, -3, -0.32]] as const) {
    const q = toWorld(MARKS.deck + s, lat);
    t.at(q.x, BOARD, q.z, Math.PI - turn);
    bench(t);
    sit(i, 0, 0.5, 0.02, Math.PI - turn, { yaw: turn, dist: 4.4, up: 1.22, aim: 1.42 });
  }
  // 拍照的遊客：平台最前面兩個角落、棧道凸出去的那一塊
  const PHOTO = [
    { s: LENGTH + 0.5, lat: 4.05, h: 0.12, look: [1, 2, 0], kind: 'phone' },
    { s: LENGTH + 0.3, lat: -3.95, h: -0.08, look: [3, 5, 1], kind: 'tripod' },
    { s: (BAY.s0 + BAY.s1) / 2 - 0.9, lat: 2.35, h: 1.35, look: [2, 1, 0], kind: 'selfie' },
    { s: (BAY.s0 + BAY.s1) / 2 + 0.6, lat: 2.4, h: 1.2, look: [4, 6, 1], kind: 'phone' },
  ] as const;
  const photogs = PHOTO.map((p, i) => {
    const q = toWorld(p.s, p.lat);
    const person = makePerson(lookColors(p.look[0], p.look[1], { body: p.look[2] }), 51 + i * 2.7);
    keep(person);
    scene.add(person.group);
    t.at(q.x, BOARD, q.z, Math.PI - p.h);
    if (p.kind === 'tripod') {
      for (const [dx, dz] of [[-0.26, -0.1], [0.26, -0.1], [0, 0.34]] as const) t.rod([0, 0.98, 0.5], [dx, 0, 0.5 + dz], 0.016, 0.014, '#2a2a30');
      t.flat.box(0, 1.06, 0.5, 0.18, 0.13, 0.12, { color: '#1e1e24' });
      t.flat.box(0, 1.06, 0.6, 0.09, 0.09, 0.1, { color: '#5a5a66' });
    } else {
      const y = p.kind === 'selfie' ? 1.14 : 0.98;
      t.flat.box(0.12, y, 0.36, 0.1, 0.17, 0.02, { color: '#1a1a22' });
      t.flat.box(0.12, y, 0.348, 0.08, 0.14, 0.004, { color: '#9ac4e8' });
    }
    return { person, x: q.x, z: q.z, h: p.h, flash: t.world(p.kind === 'tripod' ? 0 : 0.12, 1.06, 0.62) };
  });

  // ═══ 對岸、東邊的遠山 ═══
  const [shore, shoreGlow, hills] = [new Geo(), new Geo(), new Geo()];
  const shoreLights = farShore(shore, shoreGlow, mobile);
  for (const [x, z, w, h, s] of [[-180, 460, 170, 34, 1], [70, 490, 190, 42, 2], [300, 430, 150, 36, 3], [-400, 380, 150, 30, 4]] as const) mountain(hills, x, z, -2, w, h, 1.4, 0.2 * s, ['#8f9a8c', '#87938a', '#99a290'], s * 17);

  // ═══ 材質、放進場景 ═══
  const wash = { value: new Color(0, 0, 0) };
  const two = { side: DoubleSide };
  const put = (g: Geo | BufferGeometry, m: Material, cast = true, mirror = false, receive = true) => { const mesh = add(g instanceof Geo ? g.build() : g, m, cast, receive); return mirror ? mirrored(mesh) : mesh; };
  const stoneMat = washed(building(concreteTexture(), two), wash);
  put(t.stone, stoneMat);
  put(t.wood, washed(building(woodTexture(), two), wash), true, true);
  put(t.flat, washed(building(null, two), wash), true, true);
  const gem = keep(new MeshBasicMaterial({ vertexColors: true }));
  put(t.gem, gem, false, true, false);
  const lens = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  put(t.lens, lens, false, false, false);
  const signMap = signTexture();
  signMap.minFilter = LinearFilter;
  const signMat = lambert(signMap, { emissive: new Color('#ffffff'), emissiveMap: signMap });
  put(t.sign, signMat, false);
  put(t.leaf, washed(kit.leafy(needleTexture(), 0.034), wash)).userData.ghost = true;
  put(t.bark, washed(lambert(barkTexture()), wash));
  put(f.turf, washed(lambert(turfTexture()), wash), false);
  put(f.plaza, washed(lambert(plazaTexture()), wash), false);
  put(f.crest, washed(lambert(crestTexture()), wash), false);
  put(f.road, washed(lambert(roadTexture()), wash), false);
  const farMat = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  put(shore, farMat, false, true, false);
  put(hills, farMat, false, false, false);
  put(shoreGlow, gem, false, true, false);
  const [reeds, blades] = [new Geo(), new Geo()];
  sedge(reeds, mobile);
  slopeGrass(blades, mobile);
  put(reeds, washed(kit.leafy(sedgeTexture(), 0.03), wash), false, !mobile).userData.ghost = true;
  put(blades, washed(kit.leafy(grassTexture(), 0.028), wash), false).userData.ghost = true;
  const glow = glowDiscs(kit, lamps.map((l) => [l.x, l.z < MARKS_Z ? BOARD + 0.02 : l.y > CREST + 1.5 && l.z < 3 ? CREST + 0.02 : 0.02, l.z, l.r < 1 ? 1.5 : 3.4, l.r < 1 ? 0.42 : 0.5] as const), '#ff9c48');

  // 消波塊：堆在堤腳
  const TETRA: Vector3[] = [];
  for (let x = -96; x < 50; x += 1.75) for (const [z, y] of [[-7.5, -0.1], [-8.9, -0.32]] as const) { const v = new Vector3(x + r() * 0.8, y + r() * 0.24, z + (r() - 0.5) * 0.7); if (Math.abs(v.x) > 3.5 && r() < 0.94) TETRA.push(v); }
  const dummy = new Object3D();
  dummy.rotation.order = 'YXZ';
  const many = (g: BufferGeometry, m: Material, n: number, mirror = false, cast = false) => { const x = keep(new InstancedMesh(keep(g), m, n)); x.frustumCulled = false; x.userData.moves = true; x.castShadow = cast; scene.add(x); return mirror ? mirrored(x) : x; };
  const set = (m: InstancedMesh, i: number) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const blocks = many(tetrapod(), washed(lambert(concreteTexture()), wash), TETRA.length, false, true);
  blocks.receiveShadow = true;
  TETRA.forEach((v, i) => { dummy.position.copy(v); dummy.rotation.set(r() * 2 - 1, r() * 6.28, r() * 0.8); dummy.scale.setScalar(0.86 + r() * 0.24); set(blocks, i); });

  // ═══ 泥灘、天空、水 ═══
  const level = { value: LOW };
  const tones: MudColors = { hor: new Color(), away: new Color(), glint: new Color(), foam: new Color(), level, sun: new Vector2() };
  put(mudGeometry(), wetMud(lambert(mudTexture()), tones, kit.time), false);
  const sky = canalSky(kit);
  const stars = mirrored(starDome(kit));
  const water = canalWater(kit, sky, { sharp: 0.6 });
  // 水面自己算的天空沒有太陽（只有光暈）：另外放一顆只有倒影看得到的
  const disk = new Mesh(keep(new CircleGeometry(1, 28)), keep(new MeshBasicMaterial({ fog: false })));
  disk.layers.set(MIRROR);
  disk.frustumCulled = false;
  scene.add(disk);
  const beads = lamps.filter((l) => l.z < MARKS_Z).map((l) => ({ ...l, hue: '#ffb060' })).concat(shoreLights.filter(([, z]) => z > -60).map(([x, z]) => ({ x, y: 3.5, z, r: 1, hue: '#ffb868' })));

  // ═══ 風力發電機：9 座排在北邊的對岸，西邊遠、東邊近（順序、轉速跟 2D 一樣）═══
  const mill = turbines(kit, [-468, -394, -328, -268, -213, -164, -118, -74, -32].map((z, k) => ({ x: shoreX(z) + 11 - k * 0.3, y: 0.8, z, hub: 31, ry: -0.62, rate: 1.3 + (k % 3) * 0.18, phase: k * 0.9 + Math.PI / 2 })), { mirror: true });

  // ═══ 燈塔的光束 ═══
  const beamMat = keep(beamMaterial());
  const beam = new Mesh(keep(beamGeometry(74, 0.34, 4.2)), beamMat);
  beam.position.set(TOWER.x, LENS_Y, TOWER.z);
  beam.frustumCulled = false;
  beam.renderOrder = 3;
  scene.add(mirrored(beam));

  // ═══ 動物 ═══
  const animal = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  // 招潮蟹：住在棧道兩旁、退潮會露出來的泥上
  const homes: { x: number; z: number; y: number; ry: number; ph: number; k: number; up: number; big: 1 | -1 }[] = [];
  for (let i = 0; i < 900 && homes.length < (mobile ? 30 : 46); i += 1) {
    const q = toWorld(MARKS.steps1 - 3 + r() * (MARKS.deck - MARKS.steps1), (r() < 0.5 ? -1 : 1) * (2.5 + r() ** 1.5 * 7));
    const y = mudAt(q.x, q.z);
    if (y < LOW + 0.12 || inBay(q.x, q.z) || homes.some((h) => Math.hypot(h.x - q.x, h.z - q.z) < 1.1)) continue;
    homes.push({ x: q.x, z: q.z, y, ry: r() * 6.28, ph: r() * 20, k: 0.95 + r() * 0.4, up: 0, big: r() < 0.5 ? 1 : -1 });
  }
  const crabG = crab();
  const crabs = many(crabG.body, animal, homes.length);
  const claws = many(crabG.claw, animal, homes.length);
  const holes = many(burrow(), animal, homes.length);
  homes.forEach((h, i) => {
    claws.setColorAt(i, new Color(r() < 0.65 ? '#ff8c34' : '#fbf6ea'));
    dummy.position.set(h.x, h.y - 0.005, h.z); dummy.rotation.set(0, h.ry, 0); dummy.scale.setScalar(h.k); set(holes, i);
  });
  // 白鷺鷥 3 隻：跟 2D 一樣 64 秒一輪，最後 10 秒飛起來繞一圈
  const egretG = egret();
  const EGRETS = [{ x: 9.4, z: -29, off: 0 }, { x: -8.2, z: -47, off: 21 }, { x: 11.4, z: -61, off: 40 }];
  const egrets = many(egretG.body, animal, 3, true);
  const necks = many(egretG.neck, animal, 3, true);
  const wings = many(flyer(), animal, 3 + 7, true);
  // 小水鳥 3 群：在水邊跟著浪前後小跑
  const plovers = many(plover(), animal, 15, true);
  const GROUPS = [{ x: 6.8, z: -36, off: 3, at: -36 }, { x: -7.6, z: -28, off: 11, at: -28 }, { x: 13.5, z: -47, off: 7, at: -47 }];
  const flashes = many(new CircleGeometry(1, 10), keep(new MeshBasicMaterial({ color: new Color(4, 4, 3.6), fog: false })), 4);
  const puffs = steam(kit, [{ x: -18.6, y: 1.12, z: 29.7, size: 0.4, rise: 1.1, spread: 0.14 }, { x: -18.6, y: 1.12, z: 29.3, size: 0.34, rise: 0.9, spread: 0.12 }], mobile ? 4 : 7, 26);

  // 這一點附近的水邊在哪
  const edgeNear = (x: number, z: number) => {
    const wet = (q: number) => mudAt(x, q) < level.value;
    const now = wet(z);
    for (let k = 1; k < 26; k += 1) for (const s of [1, -1]) if (wet(z + s * k * 0.4) !== now) return z + s * (k * 0.4 - 0.2);
    return z;
  };
  // 攤車的燈是 stalls 自己放進 lampsAt 的
  const all = [...lampsAt, ...lamps];
  let dark = false;
  let last = 0;
  let checked = -9;
  const reach = mobile ? 24 : 34;

  return {
    seats,
    shops: carts.shops,
    setNight(v) {
      dark = v;
      const c = v ? SKY_NIGHT : SKY_DAY;
      sky.set(c, v);
      water.set(v ? WATER_NIGHT : WATER_DAY);
      tones.hor.set(v ? '#6a669c' : '#f2a878'); tones.away.set(v ? '#38427e' : '#d8b0a4'); tones.glint.set(v ? '#7f8cd0' : '#ff9c50'); tones.foam.set(v ? '#8f9cd0' : '#fff2e2');
      tones.sun.set(c.at[0], c.at[2]).normalize();
      disk.material.color.setRGB(...c.disk).multiplyScalar(v ? 0.9 : 0.62);
      stars.visible = v;
      wash.value.set(v ? '#8f8cc0' : '#000000').multiplyScalar(v ? 0.16 : 0);
      if (v) { gem.color.setRGB(2.5, 2.1, 1.7); lens.color.setRGB(2.4, 1.95, 1.1); } else { gem.color.set('#f0e8d8'); lens.color.set('#dfe9ee'); }
      signMat.emissiveIntensity = v ? 0.42 : 0.08;
      glow.visible = v;
      beam.visible = v;
      mill.setNight(v);
      puffs.material.color.set(v ? '#c8b8b0' : '#fff4ea');
    },
    update(now, me, camera) {
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      const high = tide(now);
      level.value = LOW + (HIGH - LOW) * high;
      water.setY(level.value + Math.sin(now * 0.7) * 0.004);
      const at = dark ? MOON_AT : SUN_AT;
      const size = Math.tan(Math.acos((dark ? SKY_NIGHT : SKY_DAY).size)) * 700;
      disk.position.set(camera.position.x + at[0] * 700, at[1] * 700, camera.position.z + at[2] * 700);
      disk.scale.setScalar(size);
      mill.update(now);
      carts.update(now);
      // 2D 的燈塔：一秒轉 0.9 弧度
      beam.rotation.set(-0.02, -now * 0.9, 0, 'YXZ');
      for (const p of photogs) p.person.update(p.x, BOARD, p.z, p.h, false, 0, now, dt);
      photogs.forEach((p, i) => { const on = (now * 0.5 + i * 0.37) % 1 < 0.04; dummy.position.copy(p.flash); dummy.lookAt(camera.position); dummy.scale.setScalar(on ? 0.09 : 0.0001); set(flashes, i); });
      flashes.instanceMatrix.needsUpdate = true;

      // 招潮蟹：退潮才出洞；人走近就縮回去
      homes.forEach((h, i) => {
        const c = (now + h.ph) % 14;
        const out = h.y > level.value + 0.03 && c < 11.5 && Math.hypot(h.x - me.x, h.z - me.z) > 3.1;
        h.up += ((out ? 1 : 0) - h.up) * (1 - Math.exp(-dt * (out ? 2.2 : 9)));
        const run = c > 9 && c < 11.5 ? Math.sin((c - 9) * 2.5) * 0.5 : 0;
        const side = (0.24 + run) * h.up;
        const [sn, cs] = [Math.sin(h.ry), Math.cos(h.ry)];
        dummy.position.set(h.x + cs * side, h.y - 0.24 * (1 - h.up) * h.k + (run ? Math.abs(Math.sin(now * 22)) * 0.012 : 0), h.z - sn * side);
        dummy.rotation.set(0, h.ry, 0);
        dummy.scale.setScalar(h.up < 0.03 ? 0.0001 : h.k);
        set(crabs, i);
        // 大螯：上下揮
        const wave = 0.5 + 0.5 * Math.sin(now * 3.2 + h.ph);
        const [ox, oy, oz] = [0.1 * h.big * h.k, 0.1 * h.k, 0.06 * h.k];
        dummy.position.x += cs * ox + sn * oz;
        dummy.position.y += oy;
        dummy.position.z += -sn * ox + cs * oz;
        dummy.rotation.set(0, h.ry, h.big * wave * 0.95);
        dummy.scale.x *= h.big;
        set(claws, i);
      });
      crabs.instanceMatrix.needsUpdate = claws.instanceMatrix.needsUpdate = true;

      // 白鷺鷥
      EGRETS.forEach((e, k) => {
        const c = (now + e.off) % 64;
        const fly = Math.max(0, (c - 54) / 10);
        const z = e.z + Math.sin((now + e.off) / 9) * 1.4;
        const x = e.x + Math.sin((now + e.off) / 5) * 0.4;
        const y = Math.max(mudAt(x, z), level.value - 0.32);
        const face = Math.cos((now + e.off) / 9) >= 0 ? 0 : Math.PI;
        dummy.scale.setScalar(fly > 0 ? 0.0001 : 1.12);
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, face + 0.3 * k, 0);
        set(egrets, k);
        const peck = smooth(0.6, 0.85, Math.sin(now * 0.9 + k * 2));
        dummy.position.set(x + Math.sin(face + 0.3 * k) * 0.2, y + 0.76, z + Math.cos(face + 0.3 * k) * 0.2);
        dummy.rotation.x = peck * 1.9;
        set(necks, k);
        const a = fly * Math.PI * 2;
        dummy.position.set(x + Math.sin(a) * 6, y + 0.7 + Math.sin(fly * Math.PI) * 3.4, z - (1 - Math.cos(a)) * 5);
        dummy.rotation.set(-Math.cos(fly * Math.PI) * 0.3, Math.atan2(Math.cos(a) * 6, -Math.sin(a) * 5), 0);
        dummy.scale.setScalar(fly > 0 ? 1.5 : 0.0001);
        dummy.scale.y *= Math.sin(now * 9 + k) * 1.5;
        set(wings, k);
      });
      egrets.instanceMatrix.needsUpdate = necks.instanceMatrix.needsUpdate = true;
      // 一群鳥從北往南飛過夕陽前面（46 秒一次）
      const c = now % 46;
      for (let k = 0; k < 7; k += 1) {
        const row = Math.floor((k + 1) / 2);
        const s = k % 2 ? 1 : -1;
        dummy.position.set(82 - c * 7.4 + row * 2.6, 23 + Math.sin(c * 0.4) * 1.6 + s * row * 0.4, -112 + s * row * 2.4);
        dummy.rotation.set(0, -Math.PI / 2, 0);
        dummy.scale.setScalar(c < 26 ? 2.6 : 0.0001);
        dummy.scale.y *= Math.sin(now * 6.4 + k * 0.7) * 1.4;
        set(wings, 3 + k);
      }
      wings.instanceMatrix.needsUpdate = true;
      // 小水鳥
      if (now - checked > 1.5) { checked = now; for (const g of GROUPS) g.at = edgeNear(g.x, g.z); }
      GROUPS.forEach((g, gi) => {
        g.z += (g.at - g.z) * Math.min(1, dt * 0.8);
        for (let k = 0; k < 5; k += 1) {
          const u = (now + g.off) * 0.8 + k * 0.4;
          const x = g.x + ((k * 0.37) % 1.2) * 1.6 - 0.8;
          const z = g.z + (k % 3) * 0.35 + Math.sin(u) * 0.8;
          dummy.position.set(x, Math.max(mudAt(x, z), level.value - 0.05) + Math.abs(Math.sin(now * 11 + k)) * 0.012, z);
          dummy.rotation.set(0, Math.cos(u) > 0 ? 0 : Math.PI, 0);
          dummy.scale.setScalar(1.15);
          set(plovers, gi * 5 + k);
        }
      });
      plovers.instanceMatrix.needsUpdate = true;

      puffs.update(now, me, camera);
      water.glows(beads, camera, dark ? 0.42 : 0);
      lampsAt.length = 0;
      for (const l of all) if (Math.abs(l.x - me.x) < reach && Math.abs(l.z - me.z) < reach) lampsAt.push(l);
    },
  };
}

export const world: World = {
  path: VIEW,
  day: DAY,
  night: NIGHT,
  // 光從西邊來，比畫面上的夕陽高一點：影子才不會長到整片都是暗的
  sunDir: [-0.2, 0.52, -0.83],
  center: [-6, 0, -16],
  shadow: [31, 36],
  far: 900,
  farBlur: 0.12,
  start: 1.4,
  end: LENGTH - 0.6,
  margin,
  stepY,
  // 起點抬頭看燈塔；上了海堤以後看天空和風車
  lookUp: (s) => 1.05 - 0.75 * smooth(12, 22, s) + 0.5 * smooth(MARKS.crest, MARKS.crest + 4, s) + 0.1 * smooth(MARKS.deck - 6, MARKS.deck, s),
  gaze: () => 2.2,
  lampColor: '#ffbe78',
  bounce: '#ffd0a4',
  nightDust: '#ffe0a0',
  dayDust: '#ffe6c0',
  drifting: (s) => 0.3 - 0.18 * smooth(MARKS.stair1 - 3, MARKS.stair1 + 2, s),
  visitors: { shirts: [2, 5, 3, 6], from: MARKS.steps1 + 1, span: 36, lat: 0.85 },
  beams: 0,
  // 站在堤頂回頭看燈塔：鏡頭在海那一邊，不跟著斜坡掉下去（會被堤頂的矮牆整個擋住）
  confine: (at, me) => { if (me.z > DIKE.top1 && at.z < me.z - 1 && me.y > CREST - 0.3) at.y = Math.max(at.y, me.y + 1.75 * smooth(DIKE.top1 + 1.5, DIKE.top1 - 0.5, at.z)); },
  build,
};
