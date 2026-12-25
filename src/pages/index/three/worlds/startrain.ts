// 祕境・星空鐵道：漂在星空裡的小車站，永遠是晚上。花園的小路 → 月台（三個小攤子、長椅、銀河 7 號）→ 走進看星星的車廂 → 觀星台的露臺。
// 坐在車廂窗邊：車子慢慢開動，月台往後退走，窗外的銀河一直流過去；站起來就慢慢停回月台。
// 做法：車廂不動，動的是整座島（offset，往 +x）和星空（sky.flow、sky.stream）。座位編號跟 2D 同一組。
import {
  BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, SphereGeometry, TorusGeometry, Vector3, type FogExp2,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, place, tuft, type Lamp } from '../build';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { galaxy, nebulae, starStream } from '../galaxy';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { makeLine } from '../rail';
import { doorAt } from '../stall';
import { pick, woodTexture } from '../textures';
import {
  Bag, CART_SEAT, CLOCK, FLOWERS, GOLD, ISLETS, NAVY, ROSE, SEAT_Z, Solids, TABLES, WOOD, bench, bladeTexture, brickTexture, carTaipei, carpetTexture, cart, farTrain, flowerTexture, glassMesh, ground, hangLamp, headBeam, house, islet, loco,
  meadowTexture, moonLamp, observatory, pathTexture, pet, platform, pond, pondMesh, pools, rim, rockTexture, roofTexture, scope, sidingTexture, signBoard, signTexture, sphereStand, stall, starCar, starGeometry, starLeafTexture, starTrack, stardust,
  stopSign, terrace, windowTexture, wishTree, type StallKind,
} from './startrainBuild';
import { CAR, DOME, GROUND, HOUSE, LENGTH, PATH, POND, RAIL_Y, RAIL_Z, SOUTH, STAIRS, TERRACE, TREAD, frameAt, inland, nearest, shore, stepY, toWorld } from './startrainPath';

const NIGHT: Mood = { sun: '#d0d0ff', sunI: 1.1, sky: '#8e9cee', ground: '#66589a', hemi: 1.55, fog: '#17164c', fogD: 0.0012, top: '#080c2e', horizon: '#1c1a56', exposure: 1.1, bloom: 0.68, fill: 0.35 };
const SUN: [number, number, number] = [-0.5, 0.8, -0.42];

// ── 車子開不開（車門、走路的快慢、鏡頭也要知道）──
// offset：島往後退了幾公尺（負的是還在前面、正要停進來）；v：現在多快
const trip = { offset: 0, v: 0, open: 1 };
const FAR = 330;
const CRUISE = 6.2;
const inCar = (me: { x: number; z: number }) => me.x > CAR.x0 && me.x < CAR.x1 && me.z < CAR.z1 + 0.25 && me.z > CAR.z0 - 0.2;
const seated = (me: { x: number; z: number }) => me.z < -3.9 && me.x > CAR.in0 && me.x < CAR.in1;
const DOORS = [nearest(CAR.in0, -2.55).s, nearest(CAR.in1, -2.5).s] as const;
const PORCH = [nearest(CAR.x0, -0.7).s, nearest(CAR.x1, -0.7).s] as const;

const plainOf = (kit: Kit): MeshLambertMaterial => kit.keep(new MeshLambertMaterial({ vertexColors: true }));

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, leafy, lampsAt, solid, mobile } = kit;
  Object.assign(trip, { offset: 0, v: 0, open: 1 });
  const r = seeded(897);
  const run = { value: 0 };
  const here = { value: 1 };
  const sky = galaxy(kit, { radius: 400 });
  starStream(kit, sky, { north: -11, south: 14, run });
  nebulae(kit, sky, { z: [-160, -46], y: [-46, 4] });

  // ── 材質 ──
  const signs = signTexture();
  const windows = windowTexture();
  const mats = {
    plain: building(null), wood: building(woodTexture()), board: building(sidingTexture()), stone: building(brickTexture()), roof: building(roofTexture()), round: building(null),
    warm: keep(new MeshBasicMaterial({ map: keep(windows), vertexColors: true, color: new Color(1.7, 1.38, 1.02) })),
    glow: kit.lampMat,
    sign: lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs, emissiveIntensity: 0.62 }),
  };
  // 小攤子：從側面看的時候在人的周圍開一個洞（背板才不會整片擋住）
  const thin = { ...mats, plain: kit.thin(plainOf(kit), 'st-plain'), round: kit.thin(plainOf(kit), 'st-plain'), wood: kit.thin(lambert(woodTexture()), 'st-wood'), board: kit.thin(lambert(sidingTexture()), 'st-wood'), roof: kit.thin(lambert(roofTexture()), 'st-wood') };
  // 跟著島一起往後退的東西
  const isle: { m: Object3D; base: Vector3 }[] = [];
  const land = <T extends Object3D>(m: T): T => { isle.push({ m, base: m.position.clone() }); return m; };
  const lay = (b: Bag, o: { isle?: boolean; ghost?: boolean; thin?: boolean } = {}): Mesh[] => (Object.keys(mats) as (keyof typeof mats)[]).filter((k) => !b[k].empty).map((k) => {
    const lit = k === 'glow' || k === 'warm' || k === 'sign';
    const m = add(b[k].build(), (o.thin ? thin : mats)[k], !lit, k !== 'glow' && k !== 'warm');
    if (o.ghost) m.userData.ghost = true;
    if (o.isle) land(m);
    return m;
  });

  // ═══ 島 ═══
  const I = new Bag();
  const carLamps: Lamp[] = [];
  const isleLamps: Lamp[] = [];
  land(add(ground(), kit.groundMat(meadowTexture(), pathTexture()), false));
  const rock = new Geo();
  rim(rock, I);
  land(add(rock.build(), building(rockTexture()), false, false));
  // 樓梯、月台（西邊的邊跟樓梯平行）
  const top = STAIRS.to;
  const off = (lat: number): [number, number] => { const q = toWorld(top, lat); return [q.x, q.z]; };
  const f = frameAt(top);
  const mid = off(0);
  const back = (mid[1] - -1.3) / f.tx;
  platform(I, { a: [mid[0] + f.tz * back, -1.3], c: off(2.1) });
  for (let i = 0; i < 5; i += 1) {
    const y = GROUND + (-GROUND / 6) * (i + 1);
    place(PATH, I.stone, STAIRS.from + TREAD * (i + 0.5) + 0.02, 0, 0);
    I.stone.box(0, (y + GROUND) / 2 - 0.05, 0, 3.9, y - GROUND + 0.1, TREAD + 0.03, { color: i % 2 ? '#ece6ff' : '#dcd4f8', ao: 0.8 });
    I.plain.m.copy(I.stone.m);
    I.plain.box(0, y - 0.02, TREAD / 2 + 0.01, 3.9, 0.045, 0.03, { color: '#ffd868' });
  }
  terrace(I);
  scope(I);
  house(I, isleLamps);
  observatory(I, isleLamps);
  pond(I);

  // ── 月台上：站名牌、三個小攤子、路燈 ──
  const seats: SeatSpot[] = [];
  const pair = (x: number, y: number, z: number, yaw: number, first: number, tone: typeof ROSE, view: SeatSpot['view']) => {
    I.at(x, y, z, Math.PI - yaw);
    bench(I, tone);
    [-0.46, 0.46].forEach((dx, i) => { const v = I.world(dx, 0.49, 0.04); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face: Math.PI - yaw, view }); });
    for (const dx of [-0.5, 0, 0.5]) { const v = I.world(dx, 0, 0); solid.push({ x: v.x, z: v.z, r: 0.62 }); }
  };
  pair(-16.4, 0, 2.95, 0, 0, NAVY, { yaw: 0.62, dist: 4.3, up: 1.05, aim: 1.25 });
  pair(31.4, 0, 3.0, 0, 2, NAVY, { yaw: -0.62, dist: 4.3, up: 1.05, aim: 1.3 });
  pair(40.7, 0, 7.75, 0.6, 8, ROSE, { yaw: 0.6, dist: 3.9, up: 0.9, aim: 1.35 });
  pair(44.6, 0, 7.75, 0.6, 10, ROSE, { yaw: 0.52, dist: 3.9, up: 0.9, aim: 1.35 });
  I.at(-12.7, 0, 3.05, Math.PI);
  stopSign(I);
  const S = new Bag();
  const KINDS: [StallKind, number][] = [['candy', -9.2], ['milk', -4.2], ['donut', 0.8]];
  const keepers = KINDS.map(([kind, x], i) => {
    S.at(x, 0, 2.95, Math.PI);
    stall(S, isleLamps, kind);
    for (const dx of [-0.7, 0, 0.7]) solid.push({ x: x + dx, z: 2.85, r: 0.75 });
    const p = makePerson([lookColors(4, 2, { body: 1 }), lookColors(0, 1, { body: 0 }), lookColors(2, 3, { body: 1 })][i]!, 31 + i * 3.7);
    keep(p);
    scene.add(p.group);
    return { p, x: x + 0.15, y: 0.05, z: 3.4, heading: 0 };
  });
  const glows: Parameters<typeof pools>[1][number][] = [];
  const lampAt = (x: number, z: number, y: number, ry: number, k = 1) => { I.at(x, y, z, ry); moonLamp(I, isleLamps, k); const v = I.world(0.6, 0, 0); glows.push({ x: v.x, y: y + 0.035, z: v.z, r: 2.5, color: '#ffc878', k: 0.34 }); solid.push({ x, z, r: 0.35 }); };
  for (const [x, ry] of [[-19.6, Math.PI / 2], [-6.7, Math.PI / 2], [3.9, Math.PI / 2], [12, Math.PI / 2], [20, Math.PI / 2], [27.8, Math.PI / 2]] as const) lampAt(x, 3.25, 0, ry);
  for (const [s, lat] of [[4, -2.7], [10.5, 2.7], [17, -2.7], [22.4, 2.8]] as const) { const q = toWorld(s, lat); const g = frameAt(s); lampAt(q.x, q.z, GROUND, Math.atan2(-g.tx, -g.tz) + (lat < 0 ? 0 : Math.PI)); }
  for (const [x, z, ry] of [[-10, 7.6, 0.4], [6, 7.8, 2.6], [17, 7.4, 0], [-19.6, 21.6, 2], [35.2, 7.1, 0]] as const) lampAt(x, z, x > 30 ? 0 : GROUND, ry);
  for (const [, x] of KINDS) glows.push({ x, y: 0.035, z: 1.7, r: 2.3, color: '#ffbe78', k: 0.32 });
  glows.push({ x: HOUSE.x, y: GROUND + 0.05, z: HOUSE.z + 4.2, r: 3.6, color: '#ffbe78', k: 0.36 }, { x: DOME.x, y: 0.035, z: DOME.z - 6.4, r: 3, color: '#ffbe78', k: 0.3 });
  // 車廂的光灑到月台上
  for (const x of [9.8, 13.9, 18, 22.1]) glows.push({ x, y: 0.035, z: 0.2, r: 2.6, color: '#ffb870', k: 0.26 });
  // 月台上的花箱、行李
  for (const x of [9.8, 14.4, 17.6, 22.4, 24.8]) {
    I.at(x, 0, 3.05);
    I.wood.box(0, 0.2, 0, 1.5, 0.4, 0.5, { color: WOOD.hi, ao: 0.7 });
    for (let i = 0; i < 16; i += 1) I.round.ball([-0.65 + (i % 8) * 0.185, 0.46 + r() * 0.12, i > 7 ? 0.12 : -0.12], 0.1, i % 3 ? pick(FLOWERS, r()) : '#58b0a6', 7, 1.15);
  }
  for (const [x, z, w, h, c] of [[-14.1, 3.0, 0.62, 0.46, '#bd5a80'], [-14.0, 3.0, 0.5, 0.34, '#58b0a6'], [5.4, 2.7, 0.7, 0.5, '#5468bc'], [6.1, 2.9, 0.5, 0.62, '#b67f66']] as const) {
    const y = c === '#58b0a6' ? 0.46 : 0;
    I.at(x, y, z, x * 0.7);
    I.plain.box(0, h / 2, 0, w, h, 0.28, { color: c });
    for (const q of [-0.3, 0.3]) I.plain.box(q * w, h / 2, 0, 0.05, h + 0.02, 0.3, { color: GOLD.base });
    I.plain.box(0, h + 0.04, 0, 0.18, 0.04, 0.05, { color: GOLD.dark });
  }

  // ── 花園：星座牌、渾天儀、許願樹、花田 ──
  {
    const q = toWorld(7.4, -3.5);
    I.at(q.x, GROUND, q.z, 0.72);
    signBoard(I, isleLamps);
    solid.push({ x: q.x, z: q.z, r: 0.8 });
  }
  const orb = { x: -31.4, z: 10.6 };
  I.at(orb.x, GROUND, orb.z);
  sphereStand(I);
  isleLamps.push({ x: orb.x, y: 0.75, z: orb.z, r: 0.6 });
  const tree = new Geo();
  const crowns = wishTree(I);
  const tones = ['#ffffff', '#eae6ff', '#d8dcff', '#ffe6f6'];
  crowns.forEach((c) => blob(tree, { x: c.x, y: c.y, z: c.z, rx: c.r, ry: c.r * 0.72, n: 46, size: 0.95, tones }, r));
  // 旁邊幾棵小一點的樹
  for (const [x, z, k] of [[-43, 9, 1], [-42.5, 17, 0.8], [-39.6, 0.8, 0.9], [-29, 25.6, 1], [-4.6, 12.6, 0.85], [5.5, 12.8, 1.05], [15, 12.4, 0.9], [22.2, 8.6, 0.8], [-13, 22.8, 1], [1.5, 20.4, 0.9]] as const) {
    if (!inland(x, z)) continue;
    I.wood.at(x, GROUND - 0.1, z);
    I.wood.cyl(0, 0, 0, 0.17 * k, 0.1 * k, 1.9 * k, 8, WOOD.hi, 0.8);
    for (const [dx, dy, dz, q] of [[0, 2.5, 0, 1], [-0.5, 2.0, 0.3, 0.75], [0.5, 2.1, -0.2, 0.75]] as const) blob(tree, { x: x + dx * k, y: GROUND + dy * k, z: z + dz * k, rx: q * k, ry: q * k * 0.8, n: 24, size: 0.8 * k, tones }, r);
  }
  const leafTex = starLeafTexture();
  const leafMat = leafy(leafTex, 0.034);
  leafMat.emissive.set('#6a70c8');
  leafMat.emissiveMap = leafTex;
  leafMat.emissiveIntensity = 0.55;
  land(add(tree.build(), leafMat, true));
  // 發光的小花、草
  const bloom = new Geo();
  const grass = new Geo();
  const away = (x: number, z: number) => {
    if (!inland(x, z) || z < 4.2) return false;
    const [a, b] = shore(z);
    if (x - a < 0.5 || b - x < 0.5 || SOUTH - z < 0.5) return false;
    if (Math.hypot((x - POND.x) / (POND.rx + 1.3), (z - POND.z) / (POND.rz + 1.3)) < 1 || Math.hypot(x - DOME.x, z - DOME.z) < DOME.r + 0.5) return false;
    if (Math.abs(x - HOUSE.x) < HOUSE.w / 2 + 0.4 && Math.abs(z - HOUSE.z) < HOUSE.d / 2 + 0.9) return false;
    if ((x > 32.6 && z < 8) || (x > TERRACE.x0 - 0.3 && z < TERRACE.z1 + 0.2)) return false;
    return nearest(x, z).dist > 2.55;
  };
  const petal = (x: number, z: number, i: number) => {
    const y = GROUND - 0.02;
    const h = 0.42 + r() * 0.2;
    const w = 0.28;
    const u: [number, number][] = [[i / 5, 0], [(i + 1) / 5, 0], [(i + 1) / 5, 1], [i / 5, 1]];
    const a = r() * Math.PI;
    for (const t of [a, a + Math.PI / 2]) { const [dx, dz] = [(Math.cos(t) * w) / 2, (Math.sin(t) * w) / 2]; bloom.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz]], u, ['#ffffff'], [1], [0, 1, 0], true); }
  };
  const FIELDS: [number, number, number, number, number][] = [[-39.6, 20, 2.4, 3.6, 90], [-36.8, 12.4, 3.4, 2.2, 90], [-33, 21.6, 1.8, 2.2, 60], [-27, 12.6, 2.4, 2.4, 90], [-31, 26.2, 5, 2, 130], [-17.6, 9.8, 5, 2, 130], [-19, 24.6, 5, 2.4, 130], [-9, 17, 4, 3, 120], [-8, 9.6, 5, 1.8, 90], [3, 9.8, 5, 1.7, 90], [14, 9.6, 6, 1.9, 120], [10, 15, 5, 2.4, 100], [22.4, 11.6, 2.6, 2.4, 60], [-42, 6, 2, 3, 60]];
  for (const [x, z, rx, rz, n] of FIELDS) {
    let hit = false;
    for (let i = 0; i < n; i += 1) { const a = r() * 6.283; const q = Math.sqrt(r()); const [px, pz] = [x + Math.cos(a) * q * rx, z + Math.sin(a) * q * rz]; if (away(px, pz)) { petal(px, pz, Math.floor(r() * 5)); hit = true; } }
    if (hit) glows.push({ x, y: GROUND + 0.12, z, r: Math.max(rx, rz) + 0.6, color: pick(['#8fb8ff', '#ff9fd8', '#8fffe0'], r()), k: 0.16 });
  }
  for (let i = 0; i < 1300; i += 1) { const [x, z] = [-46 + r() * 86, 4 + r() * 25]; if (away(x, z)) tuft(grass, r, x, GROUND - 0.03, z, 0.5 + r() * 0.35, 0.24 + r() * 0.24, pick(['#ffffff', '#d8f4ff', '#c4e8f0'], r()), 2); }
  const flowers = flowerTexture();
  const flowerMat = leafy(flowers, 0.027);
  flowerMat.emissive.set('#ffffff');
  flowerMat.emissiveMap = flowers;
  flowerMat.emissiveIntensity = 0.32;
  land(add(bloom.build(), flowerMat, false, false));
  land(add(grass.build(), leafy(bladeTexture(), 0.026), false, false));
  lay(I, { isle: true });
  const booths = lay(S, { isle: true, thin: true }).map((m) => { const side = m.material as MeshLambertMaterial; const key = (Object.keys(thin) as (keyof typeof thin)[]).find((k) => thin[k] === side)!; return { m, side, top: mats[key] }; });
  const pool = pools(kit, glows, here);
  land(add(pool.geometry, pool.material, false, false)).renderOrder = 1;
  const water = pondMesh(kit, sky);
  land(add(water.geometry, water.material, false, false));

  // ═══ 列車（不動）═══
  const engine = new Bag();
  const stack = loco(engine, carLamps);
  carTaipei(engine, carLamps);
  lay(engine);
  const car = new Bag();
  const roof = new Bag();
  const carpet = new Geo();
  starCar(car, roof, carpet, carLamps);
  lay(car, { ghost: true });
  const lid = lay(roof, { ghost: true });
  add(carpet.build(), building(carpetTexture()), false).userData.ghost = true;
  const glass = glassMesh(kit);
  add(glass.geometry, glass.material, false, false).userData.ghost = true;
  // 吊燈、車門
  const [hangS, hangG] = [new Solids(), new Geo()];
  hangLamp(hangS, hangG);
  const HANG = [11.9, 16, 20.1];
  const hangs = [new InstancedMesh(keep(hangS.build()), mats.plain, 3), new InstancedMesh(keep(hangG.build()), mats.glow, 3)];
  for (const m of hangs) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; Object.assign(m.userData, { ghost: true, moves: true }); scene.add(m); keep(m); }
  for (const x of HANG) carLamps.push({ x, y: 2.62, z: -3.1, r: 0.85 });
  const doors = [CAR.in0 + 0.06, CAR.in1 - 0.06].map((x) => {
    const b = new Bag();
    b.at(0, 0, 0);
    b.wood.box(0, 0.45, 0, 0.05, 0.9, 1.76, { color: WOOD.light });
    b.wood.box(0, 2.15, 0, 0.05, 0.24, 1.76, { color: WOOD.light });
    for (const z of [-0.82, 0.82]) b.wood.box(0, 1.46, z, 0.05, 1.14, 0.12, { color: WOOD.light });
    b.plain.box(0, 0.92, 0, 0.07, 0.05, 1.76, { color: GOLD.light });
    b.round.star([0, 0.48, 0], 0.22, GOLD.light, [0, Math.PI / 2, 0], 0.26, 1.5);
    return { x, meshes: lay(b, { ghost: true }).map((m) => { m.userData.moves = true; return m; }) };
  });

  // ── 鐵軌：中間一段平的，兩頭往銀河彎上去 ──
  const ends = [
    makeLine([[-48, RAIL_Y, RAIL_Z], [-60, RAIL_Y + 0.4, RAIL_Z - 0.6], [-78, 3.5, -8], [-100, 13, -24], [-118, 30, -54], [-122, 52, -96], [-108, 78, -150]]),
    makeLine([[48, RAIL_Y, RAIL_Z], [60, RAIL_Y + 0.4, RAIL_Z - 0.6], [78, 3.5, -8], [100, 13, -26], [116, 30, -58], [118, 52, -100], [104, 76, -156]]),
  ];
  const LOOP = makeLine([[-20.4, RAIL_Y + 0.1, RAIL_Z], [-28, RAIL_Y + 0.1, RAIL_Z], [-40, -0.2, -2.6], [-52, 1.6, 4], [-56, 3, 18], [-48, 4, 33], [-28, 4.4, 39], [-6, 4, 37], [14, 3.4, 30], [32, 3.2, 24], [48, 4, 18], [57, 5.4, 4], [52, 7, -10], [34, 7.6, -16], [14, 7.2, -16.4], [-2, 5, -14], [-11, 1.6, -8.6], [-15.4, -0.5, -4.2], [-20.4, RAIL_Y + 0.1, RAIL_Z]], 420);
  const track = starTrack(kit, ends, LOOP, sky.stream, run);
  const rails = sky.ghost(new Mesh(keep(track.geometry), track.material), 0);
  scene.add(rails);
  scene.add(stardust(kit, sky, stack, run, mobile ? 34 : 60));
  const beam = sky.ghost(headBeam(kit), 2);
  scene.add(beam);

  // ── 會動的：樹上的星星、水池的星燈、渾天儀、時鐘、小星獸 ──
  const starG = keep(starGeometry(0.35));
  const starMat = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const hung = Array.from({ length: 30 }, (_, i) => { const c = crowns[i % crowns.length]!; const a = i * 2.4; const d = c.r * (0.55 + r() * 0.5); return { x: c.x + Math.cos(a) * d, y: c.y - c.r * (0.25 + r() * 0.4), z: c.z + Math.sin(a) * d, l: 0.3 + r() * 0.6, p: r() * 6 }; });
  const stars = new InstancedMesh(starG, starMat, hung.length + 5);
  const strings = keep(new BufferGeometry());
  strings.setAttribute('position', new Float32BufferAttribute([-0.008, 0, 0, 0.008, 0, 0, 0.008, -1, 0, -0.008, -1, 0, 0, 0, -0.008, 0, 0, 0.008, 0, -1, 0.008, 0, -1, -0.008], 3));
  strings.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 4, 6, 5, 4, 7, 6]);
  const cords = new InstancedMesh(strings, keep(new MeshBasicMaterial({ color: '#c8ccf4' })), hung.length);
  for (let i = 0; i < stars.count; i += 1) stars.setColorAt(i, new Color(i >= hung.length ? '#ffe08a' : ['#ffe48a', '#ffc0dc', '#b8e4ff'][i % 3]!).multiplyScalar(1.9));
  const boatS = new Solids();
  boatS.ball([0, 0.02, 0], [0.3, 0.09, 0.3], ROSE.base, 14);
  boatS.ball([0, 0.06, 0], [0.24, 0.07, 0.24], ROSE.hi, 14, 1.3);
  const boats = new InstancedMesh(keep(boatS.build()), mats.plain, 5);
  for (const m of [stars, cords, boats]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; Object.assign(m.userData, { ghost: true, moves: true }); scene.add(m); keep(m); }
  const brass = keep(new MeshLambertMaterial({ color: GOLD.light, emissive: '#6a4c1c' }));
  const rings = [[0.92, 0.035], [0.74, 0.03], [0.92, 0.045]].map(([R, t]) => { const m = new Mesh(keep(new TorusGeometry(R, t, 8, 44)), brass); m.userData.moves = true; m.position.set(orb.x, 0.95, orb.z); scene.add(m); return land(m); });
  const heart = new Mesh(starG, keep(new MeshBasicMaterial({ color: new Color(2.4, 1.9, 0.9) })));
  heart.scale.setScalar(0.24);
  heart.position.set(orb.x, 0.95, orb.z);
  const bead = new Mesh(keep(new SphereGeometry(0.09, 12, 10)), keep(new MeshBasicMaterial({ color: new Color(1, 1.6, 2.2) })));
  for (const m of [heart, bead]) { m.userData.moves = true; scene.add(m); land(m); }
  const handMat = keep(new MeshBasicMaterial({ color: '#1c2250' }));
  const hands = [[0.3, 0.055], [0.44, 0.035]].map(([l, w]) => {
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute([-w! / 2, -0.05, 0, w! / 2, -0.05, 0, w! / 2, l!, 0, -w! / 2, l!, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new Mesh(g, handMat);
    m.userData.moves = true;
    m.position.set(HOUSE.x, CLOCK.y, HOUSE.z + CLOCK.dz);
    scene.add(m);
    return land(m);
  });
  const beastS = new Solids();
  pet(beastS);
  const beast = new Mesh(keep(beastS.build()), mats.plain);
  beast.position.set(-18.2, 0.01, 2.95);
  solid.push({ x: -18.2, z: 2.95, r: 0.62 });
  beast.rotation.y = Math.PI - 0.5;
  beast.userData.moves = true;
  scene.add(beast);
  land(beast);

  // ── 窗外漂過去的小島、遠遠的另一班車 ──
  const islets = Array.from({ length: ISLETS }, (_, i) => {
    const s = new Solids();
    islet(s, i);
    const m = sky.ghost(new Mesh(keep(s.build()), mats.plain));
    scene.add(m);
    const z = [-17, -30, -23, -46, -34, -20, -62][i]!;
    return { m, x: [-34, -8, 27, 52, -76, 84, 12][i]!, y: [-1.2, 5.5, -2.6, 9, -5, 1.6, -9][i]!, z, k: 0.8 + (i % 3) * 0.25 + Math.max(0, -z - 24) * 0.018, p: i * 1.7 };
  });
  const SPAN = 105;
  const trainS = new Solids();
  farTrain(trainS);
  const other = sky.ghost(new Mesh(keep(trainS.build()), keep(new MeshLambertMaterial({ vertexColors: true, emissive: '#1a2050', fog: false }))));
  scene.add(other);

  // ── 繞島一圈的星星小車 ──
  const cartB = new Bag();
  cart(cartB);
  const cartMeshes = lay(cartB, { ghost: true }).map((m) => { m.userData.moves = true; return m; });
  const boarding = { x: -20, z: 0.5 };
  const spin = { d: 0, v: 0, hold: 0, aboard: false, at: -1 };
  let lastDrive = 0;
  const m4 = new Matrix4();
  const dummy = new Object3D();
  const v3 = new Vector3();
  const poseCart = () => {
    const [a, b] = [LOOP.at(Math.max(0, spin.d - 0.75)), LOOP.at(Math.min(LOOP.LENGTH, spin.d + 0.75))];
    const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    dummy.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, (a.z + b.z) / 2);
    dummy.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    return { heading: Math.atan2(dx, -dz) };
  };
  const drive = (t: number) => {
    const dt = lastDrive ? Math.min(0.05, Math.max(0, t - lastDrive)) : 0;
    lastDrive = spin.at = t;
    if (!spin.aboard) { spin.d = spin.v = 0; return; }
    if (spin.hold > 0) { spin.hold -= dt; spin.v = 0; return; }
    if (spin.d >= LOOP.LENGTH - 0.05) spin.d = 0;
    const left = LOOP.LENGTH - spin.d;
    spin.v = Math.min(spin.v + 1.3 * dt, 7.6, Math.sqrt(2 * 1.2 * left) + 0.05);
    spin.d = Math.min(LOOP.LENGTH, spin.d + spin.v * dt);
    if (left < 0.08) { spin.d = LOOP.LENGTH; spin.hold = 7; }
  };
  const ride: Ride = {
    emoji: '🌠',
    title: { 'zh-TW': '搭星星小車繞島一圈', 'en-US': 'Ride the star cart around the island' },
    board: { ...boarding, r: 2.5, up: 2.2 },
    ready: () => Math.abs(trip.offset) < 0.02,
    seat(t) {
      if (!spin.aboard) { spin.aboard = true; spin.hold = 1.6; spin.d = 0; }
      if (spin.at !== t) drive(t);
      const { heading } = poseCart();
      v3.set(...CART_SEAT).applyMatrix4(dummy.matrix);
      return { x: v3.x, y: v3.y, z: v3.z, heading };
    },
    view: { dist: 3.7, up: 1.85, aim: 0.85 },
  };

  // ── 人：月台上散步的、花園裡的、車掌、看望遠鏡的 ──
  const cast = ([[2, 5, 1, 4], [0, 6, 0, 3], [3, 4, 1, 0], [3, 1, 0, 2], [1, 3, 0, 5]] as const).slice(0, mobile ? 4 : 5).map(([hair, shirt, body, acc], i) => { const p = makePerson(lookColors(hair, shirt, { body, acc }), 5 + i * 2.3); keep(p); scene.add(p.group); return p; });
  const strolls = [{ from: 30, to: 50, lat: -0.95, v: 0.62, p: 0.2 }, { from: 5, to: 47, lat: 1.0, v: 0.72, p: 0.9 }];

  const baseLamps = isleLamps.map((l) => l.x);
  lampsAt.push(...carLamps, ...isleLamps);
  const homes = seats.map((s) => ({ s, x: s.x, y: s.y }));
  // 車廂裡的四個位子：面對面、窗邊
  TABLES.forEach((x, k) => [-1, 1].forEach((side, i) => {
    seats.push({ index: 4 + k * 2 + i, x: x + side * 0.93, y: 0.5, z: SEAT_Z, face: (-side * Math.PI) / 2, view: { yaw: -side * 0.5, dist: 3.0, up: 0.98, aim: 1.12 } });
  }));

  let last = 0;
  let sat = 0;
  let shown = 0;
  let speed = 0;
  return {
    seats,
    rides: [ride],
    shops: KINDS.map(([, x], i) => doorAt(PATH, i, nearest(x, 0.9).s, 1, { stand: 1, r: 2, out: 1.75, up: 1.62 })),
    // 開出去的時候月台不在這裡，頭上的小牌子也不要留在半空中
    badges: () => Math.abs(trip.offset) < 0.5,
    setNight() {
      kit.lampMat.color.setRGB(3.6, 2.0, 0.85);
    },
    update(t, me, camera) {
      const dt = last ? Math.min(0.05, Math.max(0, t - last)) : 0;
      last = t;
      // ── 開車、停車 ──
      const on = seated(me);
      sat = on ? sat + dt : 0;
      const before = trip.offset;
      if (on && sat > 1.4) {
        trip.v = Math.min(CRUISE, trip.v + 0.75 * dt);
        trip.offset = Math.min(FAR, trip.offset + trip.v * dt);
        speed = trip.v;
      } else if (!on && trip.offset !== 0) {
        // 停回月台：剛開出去就站起來，慢慢倒回來；開遠了，島從前面過來，越來越慢，剛好停在門口。人已經走到門邊就快一點
        if (trip.offset > 30) trip.offset = -118;
        const left = Math.abs(trip.offset);
        const way = trip.offset < 0 ? 1 : -1;
        const wait = me.s < DOORS[0] + 1.6 || me.s > DOORS[1] - 1.6 ? 1.6 : 1;
        trip.v = Math.min(34, 0.35 + Math.sqrt(2 * 5.2 * left)) * wait;
        const next = left - trip.v * dt;
        trip.offset = next < 0.012 ? 0 : -way * next;
        if (!trip.offset) trip.v = 0;
        speed = trip.v * way;
      } else if (!on) speed = trip.v = 0;
      const going = trip.offset !== 0;
      trip.open += ((going ? 0 : 1) - trip.open) * (1 - Math.exp(-dt * 5));
      sky.stream.value += speed * dt;
      sky.flow.value += (0.0009 + Math.max(-9, Math.min(speed, 9)) * 0.00125) * dt;
      run.value = Math.min(1, Math.abs(trip.offset) / 40);
      here.value = 1 - smooth(30, 190, Math.abs(trip.offset));
      const fog = scene.fog as FogExp2;
      fog.density = NIGHT.fogD + 0.0085 * smooth(30, 240, Math.abs(trip.offset));
      const x = trip.offset;
      if (x !== before || shown !== x) {
        shown = x;
        for (const { m, base } of isle) {
          m.visible = x < FAR - 1;
          if (m.matrixAutoUpdate) m.position.x = base.x + x;
          else { m.matrix.makeTranslation(x, 0, 0); m.matrixWorldNeedsUpdate = true; }
        }
        isleLamps.forEach((l, i) => { l.x = baseLamps[i]! + x; });
        for (const h of homes) { h.s.x = h.x + x; h.s.y = x > FAR - 1 ? -400 : h.y; }
      }
      const live = x < FAR - 1;
      sky.update(t, camera);

      // 小攤子：高空看的時候換回一般的（只在人的周圍開洞）
      const lofty = camera.position.y - me.y > 5;
      for (const b of booths) b.m.material = lofty ? b.top : b.side;
      // 車頂：從上面看的時候打開
      const above = camera.position.y > CAR.top + 0.5 && inCar(me);
      for (const m of lid) m.visible = !above;
      // 吊燈跟著車子輕輕晃
      HANG.forEach((hx, i) => {
        dummy.position.set(hx, 3.45, -3.1);
        dummy.rotation.set(Math.sin(t * 1.5 + i) * (0.02 + run.value * 0.035), 0, Math.sin(t * 1.1 + i * 0.7) * (0.015 + run.value * 0.03) - Math.min(0.05, speed * 0.004));
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        for (const m of hangs) { m.setMatrixAt(i, dummy.matrix); m.instanceMatrix.needsUpdate = true; m.visible = !above; }
      });
      doors.forEach((d) => d.meshes.forEach((m) => { m.matrix.makeTranslation(d.x, 0, -2.52 - trip.open * 1.72); m.matrixWorldNeedsUpdate = true; }));

      // 樹上的星星、水池的星燈
      hung.forEach((h, i) => {
        const sw = Math.sin(t * 1.1 + h.p) * 0.12;
        dummy.position.set(h.x + x, h.y, h.z);
        dummy.rotation.set(sw, 0, sw * 0.8);
        dummy.scale.set(1, h.l, 1);
        dummy.updateMatrix();
        cords.setMatrixAt(i, dummy.matrix);
        dummy.position.set(h.x + x + Math.sin(sw * 0.8) * h.l, h.y - h.l - 0.1, h.z - Math.sin(sw) * h.l);
        dummy.rotation.set(0, t * 0.5 + h.p, sw);
        dummy.scale.setScalar(0.13);
        dummy.updateMatrix();
        stars.setMatrixAt(i, dummy.matrix);
      });
      for (let i = 0; i < 5; i += 1) {
        const a = i * 1.3 + t * 0.06;
        const [bx, by, bz] = [POND.x + Math.cos(a) * POND.rx * 0.6 + x, GROUND + 0.08 + Math.sin(t + i) * 0.015, POND.z + Math.sin(a) * POND.rz * 0.56];
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0, a, Math.sin(t * 0.9 + i) * 0.05);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        boats.setMatrixAt(i, dummy.matrix);
        dummy.position.y = by + 0.27;
        dummy.rotation.set(0, t * 0.4 + i, 0);
        dummy.scale.setScalar(0.16);
        dummy.updateMatrix();
        stars.setMatrixAt(hung.length + i, dummy.matrix);
      }
      for (const m of [stars, cords, boats]) { m.instanceMatrix.needsUpdate = true; m.visible = live; }
      rings[0]!.rotation.set(0.4, t * 0.35, 0);
      rings[1]!.rotation.set(-0.5, -t * 0.5, 0.4);
      rings[2]!.rotation.set(Math.PI / 2 - 0.35, 0, 0);
      heart.rotation.y = t * 0.6;
      bead.position.set(orb.x + x + Math.cos(t * 0.8) * 0.92, 0.95 + Math.sin(t * 0.8) * 0.3, orb.z + Math.sin(t * 0.8) * 0.87);
      const now = Date.now() / 60000 + 480;
      hands[0]!.rotation.z = -(((now / 60) % 12) / 12) * Math.PI * 2;
      hands[1]!.rotation.z = -((now % 60) / 60) * Math.PI * 2;
      const breath = Math.sin(t * 1.3) * 0.025;
      beast.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);

      // 小島：車子開的時候一座一座流過去，到底了縮小、從另一頭再來
      for (const o of islets) {
        const px = ((((o.x + sky.stream.value * (0.9 + o.z * 0.004) + SPAN) % (SPAN * 2)) + SPAN * 2) % (SPAN * 2)) - SPAN;
        o.m.position.set(px, o.y + Math.sin(t * 0.35 + o.p) * 0.35, o.z);
        o.m.rotation.y = o.p + t * 0.03;
        o.m.scale.setScalar(Math.max(0.001, o.k * (1 - smooth(SPAN - 30, SPAN - 2, Math.abs(px)))));
      }
      // 另一班車：75 秒一趟，從東邊飛到西邊，中間低低的
      const k = (t % 75) / 34;
      other.visible = k < 1;
      if (k < 1) { const u = k - 0.45; other.position.set(170 - k * 350, 24 + u * u * 95, -135); other.rotation.z = Math.atan2(-2 * u * 95, 350) * -1; }

      // ── 小車 ──
      if (spin.at !== t) { spin.aboard = false; drive(t); }
      poseCart();
      m4.copy(dummy.matrix);
      for (const m of cartMeshes) { m.matrix.copy(m4); m.matrixWorldNeedsUpdate = true; m.visible = x === 0; }

      // ── 人 ──
      for (const q of keepers) { q.p.update(q.x + x, q.y, q.z, q.heading, false, 0, t, dt); q.p.group.visible = live; }
      // 擋在鏡頭和自己中間的人慢慢變透明
      const mine = Math.hypot(me.x - camera.position.x, me.z - camera.position.z);
      const clear = (p: (typeof cast)[number], px: number, pz: number, there = live) => { const gap = Math.hypot(px - camera.position.x, pz - camera.position.z); p.setOpacity(there ? Math.min(1, Math.max(0, (Math.max(gap - mine, gap - 5.5) + 0.2) / 1.2)) : 0); };
      strolls.forEach((w, i) => {
        const p = cast[i]!;
        const u = ((t * w.v) / (w.to - w.from) + w.p) % 2;
        const s = w.from + (u < 1 ? u : 2 - u) * (w.to - w.from);
        const g = frameAt(s);
        const dir = u < 1 ? 1 : -1;
        const q = toWorld(s, w.lat);
        p.update(q.x + x, stepY(s), q.z, Math.atan2(g.tx * dir, -g.tz * dir), true, t * (0.75 + w.v * 0.3), t, dt);
        clear(p, q.x + x, q.z);
      });
      // 車掌站在車廂後頭看窗外；露臺上看望遠鏡的、水池邊的
      const stand = [[-21.6 + x, GROUND + 0.02, 14.0, -2.5], [23.2, 0.02, -4.35, -0.4], [45.5 + x, 0.02, 4.55, 0.95]] as const;
      stand.forEach(([px, py, pz, heading], i) => {
        const p = cast[i + 2];
        if (!p) return;
        p.update(px, py, pz, heading, false, 0, t, dt);
        if (i !== 1) p.group.visible = live;
        clear(p, px, pz, live || i === 1);
      });
    },
  };
}

export const world: World = {
  path: PATH,
  day: NIGHT,
  night: NIGHT,
  alwaysNight: true,
  sunDir: SUN,
  center: [0, 0, 10],
  shadow: [52, 34],
  far: 520,
  farBlur: 0,
  start: 1.4,
  end: LENGTH - 1.8,
  margin: (s) => 0.6 - 0.25 * smooth(50, 54, s) * (1 - smooth(77, 80, s)),
  // 車廂裡的鏡頭貼近一點、跟著走道轉
  tunnel: { from: PORCH[0] + 0.5, to: PORCH[1] - 3 },
  stepY,
  // 車子還沒停好：在門口等一下
  pace: (s) => (trip.offset !== 0 && ((s > DOORS[0] - 2 && s < DOORS[0] + 0.55) || (s > DOORS[1] - 0.55 && s < DOORS[1] + 2)) ? 0 : 1),
  lookUp: (s) => 0.95 - 0.55 * smooth(24, 32, s) + 0.35 * smooth(82, 90, s) - 0.4 * smooth(50, 55, s) * (1 - smooth(76, 82, s)),
  confine: (camera, me) => {
    // 往觀星台的那一段：鏡頭不要貼著往台北的車廂
    if (me.x > 25 && me.x < 40 && me.z > CAR.z1) camera.z += (Math.max(camera.z, me.z - 1.3) - camera.z) * smooth(CAR.z1, 0.4, me.z);
    // 觀星台：不要退到欄杆外面、也不要低到木板下面
    if (me.x > TERRACE.x0 + 1) { camera.x = Math.min(TERRACE.x1 - 0.5, camera.x); camera.y = Math.max(0.75, camera.y); }
    if (!inCar(me)) return;
    // 往銀河那邊、往月台那邊都可以退出去一點（那兩面看得穿），但是不要退進攤子和路燈裡
    camera.z = Math.min(0.9, Math.max(-5.0, camera.z));
    const inside = camera.z > CAR.z0 - 0.3 && camera.z < CAR.z1 + 0.3 && camera.x > CAR.x0 - 0.3 && camera.x < CAR.x1 + 0.3;
    if (inside && camera.y < 5) camera.y = Math.min(CAR.top - 0.45, camera.y);
  },
  lampColor: '#ffc27a',
  bounce: '#ffcf9a',
  nightDust: '#fff0b8',
  visitors: { shirts: [], from: 3, span: 60, lat: 0.9 },
  beams: 0,
  build,
};
