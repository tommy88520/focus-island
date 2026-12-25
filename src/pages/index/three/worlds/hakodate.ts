// 函館・八幡坂：從坡頂的石板廣場一路往下走到港邊，盡頭是函館港和摩周丸，左轉是金森紅磚倉庫。
// 座位（跟 2D 同一組）：0～3 坡頂兩張長椅、6～9 金森倉庫前海邊兩張長椅。
import {
  AdditiveBlending, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, Points, Vector3,
} from 'three';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, terrain, tuft, type Plants } from '../build';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { smooth } from '../path';
import { mountain, seaMaterial } from '../sea';
import { cutout, forestTexture, paint, stoneTexture, woodTexture } from '../textures';
import {
  Parts, RAMEN, TRAM_HALF, asphaltTexture, bench, buildHouses, buildTown, cableAt, canopyTexture, church, cityTexture, farShore, glintMesh, groupOf, labelUv, lawnTexture, market, marker, mashu, metalRoofTexture, mountainMesh, mountainThings, paverTexture, paving, plazaThings,
  publicHall, quayside, redBrickTexture, roundTree, settsTexture, sidingTexture, signTexture, slabTexture, sparkMesh, squidBoat, squidCart, streetLamp, tram, tramWires, warehouses, windowTexture, type Spark,
} from './hakodateBuild';
import { LENGTH, PATH, QUAY, ROAD, SEA_Y, TOP, WALL, hillAt, landAt } from './hakodatePath';

const DAY: Mood = { sun: '#fff0d6', sunI: 3.7, sky: '#d4e6ff', ground: '#b9b4a8', hemi: 2.75, fog: '#cfe3f2', fogD: 0.0013, top: '#3f8fdc', horizon: '#cfe8f8', exposure: 0.95, bloom: 0.35, fill: 0.85 };
const NIGHT: Mood = { sun: '#8fa6ff', sunI: 0.7, sky: '#4f6fd0', ground: '#3e3c5c', hemi: 1.35, fog: '#22386f', fogD: 0.0017, top: '#0a1c54', horizon: '#4668b4', exposure: 1.1, bloom: 0.72, fill: 0.2 };
const SUN: [number, number, number] = [0.4, 0.68, 0.6];
// 從哪裡看港口：水面倒影往這裡拉
const EYE = { x: -4, z: -50 };
const SHIP = { x: 3, z: -178, ry: Math.PI + 0.12 };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time } = kit;
  const r = seeded(1859);
  const mobile = kit.mobile;

  // ── 地形 ──
  const terra = terrain(PATH, [-156, 156, 22, -QUAY + 1], 1.5);
  terra.setAttribute('uv', new Float32BufferAttribute(new Float32Array(terra.getAttribute('position').count * 2), 2));
  add(terra, kit.groundMat(lawnTexture(), slabTexture()), false);
  add(mountainMesh(), lambert(canopyTexture()), false, false);

  const near = new Parts();
  const town = new Parts();
  const mark = new Parts();
  const setts = new Geo();
  const paver = new Geo();
  const slab = new Geo();
  const asphalt = new Geo();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const sparks: Spark[] = [];
  const glints: Spark[] = [];
  paving({ setts, paver, slab, asphalt, flat: near });
  buildHouses(near, lampsAt);
  const yardTrees: { x: number; z: number; k: number }[] = [];
  buildTown(town, yardTrees);
  for (const t of yardTrees) roundTree(plants, t.x, landAt(t.x, t.z), t.z, t.k * 1.35, r, 0.6);
  tramWires(near);
  church(mark, 13.5, TOP, 13, Math.PI);
  publicHall(mark, -16.5, TOP, 13.5, Math.PI);
  warehouses(mark, lampsAt);
  market(near, lampsAt);
  quayside(near, lampsAt);
  plazaThings(near, lampsAt, sparks);
  for (const [x, s] of [[-6.4, 90.2], [6.6, 90.6], [6.6, 101]] as const) { near.at(x, 0.03, -s); streetLamp(near, lampsAt); }

  // ── 坡道兩旁：行道樹、路燈一路排下去 ──
  const bulbTrees: [number, number, number][] = [];
  const tree = (x: number, s: number, k = 1.05) => {
    const y = s > 73 ? 0.03 : hillAt(s) + 0.1;
    roundTree(plants, x, y, -s, k, r);
    near.at(x, y, -s);
    near.plain.box(0, 0.03, 0, 1.1, 0.08, 1.1, { color: '#4c4a44' });
    near.plain.box(0, 0.05, 0, 0.8, 0.08, 0.8, { color: '#6b5a44' });
    bulbTrees.push([x, y, -s]);
  };
  for (const side of [-1, 1]) {
    for (const s of [13.4, 22, 30.5, 40.8, 50.9, side > 0 ? 58 : 59.6, 69.6]) tree(side * 4.95, s);
    for (const s of [7.4, 17.7, 26.2, 35.2, 46, 54.6, side > 0 ? 60.6 : 64.4, 71.6]) { near.at(side * (s < 8 ? 5.7 : 3.85), hillAt(s) + 0.1, -s); streetLamp(near, lampsAt); }
    for (const s of [-4.5, -13]) { near.at(side * 5.2, TOP, -s); streetLamp(near, lampsAt); }
    // 坡頂兩旁：矮石牆、樹籬、一叢一叢的薰衣草
    for (let s = 4; s < 13; s += 1) for (let k = 0; k < 4; k += 1) {
      const x = side * (7.3 + k * 1.9 + r() * 0.8);
      const y = landAt(x, -s);
      if (k % 2) blob(plants.green, { x, y: y + 0.45, z: -s, rx: 0.75, ry: 0.55, n: 9, size: 0.7, tones: ['#ecffd2', '#d8f2bc'] }, r);
      for (let q = 0; q < 5; q += 1) near.plain.at(x + (r() - 0.5) * 1.4, y + 0.5 + r() * 0.2, -s + (r() - 0.5)).box(0, 0, 0, 0.1, 0.34, 0.1, { color: ['#8a6cc8', '#a486dc', '#7458b4'][q % 3]! });
      tuft(plants.grass, r, x + 0.4, y, -s + 0.4, 0.9, 0.6, '#d8f0c0', 2);
    }
    for (let s = 3; s < 13; s += 1) { near.at(side * (WALL + 0.12), hillAt(s + 0.5) - 0.1, -s - 0.5); near.stone.box(0, 0.24, 0, 0.36, 0.72, 0.99, { color: s % 2 ? '#bdb6a8' : '#aea798', top: '#d0cabd' }); }
  }
  for (const [x, s] of [[-6.2, 86.2], [7.4, 86.2], [6.8, 98], [6.8, 106], [-48, 100], [-56, 104], [-52, 92], [-62, 96]] as const) tree(x, s, 1.15);
  for (const [x, z] of [[7.4, 6], [-6.4, 7.5], [22, 18], [27, 9], [-29, 9], [-31, 17], [3.5, 19.5], [-4, 20.5], [30, 2], [-33, 0]] as const) tree(x, -z, 1.5);
  for (const [x, z] of [[-3, 9], [3.2, 9]] as const) { near.at(x, TOP, z); near.stone.box(0, 0.22, 0, 1.8, 0.5, 1, { color: '#bdb6a8' }); for (let q = 0; q < 46; q += 1) near.plain.box((r() - 0.5) * 1.6, 0.56 + r() * 0.24, (r() - 0.5) * 0.8, 0.13, 0.2, 0.13, { color: ['#8a6cc8', '#a486dc', '#6fa05a', '#b99be8'][q % 4]! }); }
  near.at(7.6, landAt(7.6, -2.4) + 0.1, -2.4, -0.3);
  marker(near);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  const seatPair = (x: number, y: number, z: number, face: number, first: number, view: SeatSpot['view']) => {
    near.at(x, y, z, face);
    bench(near);
    // 面向港口的時候 +x 在左手邊：編號小的在右邊（2D 地圖的左邊）
    [-0.46, 0.46].forEach((dx, i) => { const v = near.world(dx, 0.48, 0.02); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
  };
  seatPair(3.75, TOP + 0.02, -0.95, Math.PI + 0.06, 0, { yaw: -0.09, dist: 4.4, up: 0.7, aim: 1.15 });
  seatPair(-3.75, TOP + 0.02, -0.95, Math.PI - 0.06, 2, { yaw: -0.03, dist: 4.4, up: 0.7, aim: 1.15 });
  seatPair(-16, 0.03, -QUAY + 1.9, Math.PI - 0.24, 6, { yaw: 0.27, dist: 4.7, up: 1.5, aim: 1.2 });
  seatPair(-30.4, 0.03, -QUAY + 1.9, Math.PI - 0.34, 8, { yaw: 0.4, dist: 4.7, up: 1.5, aim: 1.2 });

  // ── 烏賊飯餐車、熱氣、布條 ──
  near.at(-19, 0.03, -99.9, Math.PI);
  squidCart(near, lampsAt);
  const pipe = { x: WALL - 0.3, y: hillAt(RAMEN.s) + 6.4, z: -RAMEN.s - RAMEN.w * 0.36 };
  const steamAt = [new Vector3(pipe.x, pipe.y, pipe.z), new Vector3(-18.35, 1.75, -99.95), new Vector3(WALL - 1, hillAt(RAMEN.s) + 1, -RAMEN.s + 1.6)];
  near.at(WALL - 1, hillAt(RAMEN.s - 1.6) + 0.1, -RAMEN.s + 1.6);
  near.plain.cyl(0, 0, 0, 0.26, 0.26, 0.5, 10, '#6a4a34');
  near.plain.cyl(0, 0.5, 0, 0.3, 0.3, 0.36, 12, '#b8bcc2', 1, '#e8d8a0');
  // 菜單板
  near.at(WALL - 1.1, hillAt(RAMEN.s + 2.6) + 0.1, -RAMEN.s - 2.6, -Math.PI / 2 + 0.5);
  near.wood.box(0, 0.5, 0, 0.66, 0.9, 0.06, { color: '#7a5638' });
  near.label('menu', 0, 0.56, 0.035, 0.56);

  const signs = signTexture();
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs, side: DoubleSide, alphaTest: 0.5 });
  const flags: { mesh: Mesh; p: number }[] = [];
  const nobori = (key: string, x: number, y: number, z: number, ry: number) => {
    near.at(x, y, z, ry);
    near.plain.cyl(0, 0, 0, 0.035, 0.03, 2.9, 6, '#e8e4da');
    near.plain.box(0.27, 2.8, 0, 0.6, 0.03, 0.03, { color: '#e8e4da' });
    const g = keep(new PlaneGeometry(0.54, 1.89, 3, 8));
    const uv = g.getAttribute('uv');
    const [a, , b] = labelUv(key);
    for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a![0] + uv.getX(k) * (b![0] - a![0]), a![1] + uv.getY(k) * (b![1] - a![1]));
    const m = new Mesh(g, signMat);
    const q = near.world(0.31, 1.84, 0);
    m.position.copy(q);
    m.rotation.y = ry;
    scene.add(m);
    flags.push({ mesh: m, p: x * 1.3 + z });
  };
  nobori('nramen', 5.55, hillAt(60.4) + 0.1, -60.4, -0.5);
  nobori('nramen', 5.55, hillAt(68) + 0.1, -68, -0.5);
  nobori('nika', -17.2, 0.03, -100.1, Math.PI);
  nobori('nika', -20.8, 0.03, -100.1, Math.PI);
  nobori('nkaisen', 10.6, 0.03, -90, -Math.PI / 2 - 0.6);
  nobori('nkaisen', 10.6, 0.03, -105.4, -Math.PI / 2 - 0.6);

  // ── 山、纜車、對岸 ──
  const conifers = new Geo();
  mountainThings(town, conifers, sparks);
  const land = new Geo();
  const city = new Geo(1 / 14);
  farShore(land, city, sparks, glints);
  const peaks = new Geo(0.4);
  const BLUE = ['#9db8b4', '#a6c0ba', '#94b0b0', '#aec6c0'];
  mountain(peaks, 250, -640, -6, 130, 74, 1.9, 0.1, BLUE, 5);
  mountain(peaks, 40, -720, -6, 120, 60, 2.2, -0.1, BLUE, 6);
  // 駒岳：尖尖的那座
  mountain(peaks, -120, -700, -6, 128, 104, 1.5, 0.2, ['#a2b8bc', '#aabfc2', '#98aeb4'], 7, 1.35);
  mountain(peaks, -330, -640, -6, 130, 66, 2, 0.3, BLUE, 8);
  mountain(peaks, 470, -480, -6, 130, 62, 1.8, 1.1, BLUE, 9);
  mountain(peaks, -560, -420, -6, 130, 52, 2, 2, BLUE, 10);
  mountain(peaks, 430, -200, -8, 90, 40, 1.8, 1.5, BLUE, 11);
  // 山腳的町晚上一點一點的燈
  for (let i = 0; i < 420; i += 1) {
    const side = r() < 0.5 ? -1 : 1;
    const x = side * (13 + r() * 98);
    const z = -8 - r() * 98;
    sparks.push({ x, y: Math.max(0, landAt(x, z)) + 2.6 + r() * 1.6, z, size: 0.62, color: ['#ffcf7a', '#ffe2a8', '#ffb95a', '#e4eeff'][i % 4]! });
  }
  for (const [x, y, z] of bulbTrees) for (let k = 0; k < 26; k += 1) {
    const a = k * 2.4;
    const v = 1 - (k / 26) * 1.7;
    const q = Math.sqrt(Math.max(0, 1 - v * v));
    sparks.push({ x: x + Math.cos(a) * q * 1.12, y: y + 2.65 + v * 1.05, z: z + Math.sin(a) * q * 1.12, size: 0.13, color: k % 5 ? '#ffd27a' : '#fff4d6' });
  }

  // ── 材質 ──
  // 晚上遠的燈照不到：牆自己帶一點暖光（地標被燈打亮，比較亮）
  const glowTown = { value: 0 };
  const glowMark = { value: 0 };
  const lit = (m: MeshLambertMaterial, glow: { value: number }, key: string) => {
    const base = m.onBeforeCompile.bind(m);
    m.onBeforeCompile = (sh, gl) => {
      base(sh, gl);
      sh.uniforms.uGlowUp = glow;
      sh.vertexShader = `varying vec3 vLitN;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLitN = normal;');
      sh.fragmentShader = `uniform float uGlowUp;\nvarying vec3 vLitN;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.52) * uGlowUp * (0.42 + 0.42 * abs(vLitN.z) + 0.16 * abs(vLitN.x)) * (1.0 - 0.8 * max(0.0, vLitN.y));');
    };
    m.customProgramCacheKey = () => `hakodate-${key}`;
    return m;
  };
  const glassNight = keep(windowTexture(true));
  const glassDay = keep(windowTexture(false));
  const glass = keep(new MeshBasicMaterial({ map: glassDay }));
  const maps = { siding: sidingTexture(), wood: woodTexture(), stone: stoneTexture(), roof: metalRoofTexture(), brick: redBrickTexture() };
  const matsOf = (glow: { value: number }, hole: boolean) => {
    const make = (map: (typeof maps)[keyof typeof maps] | null) => lit(hole ? building(map) : map ? lambert(map) : keep(new MeshLambertMaterial({ vertexColors: true })), glow, hole ? 'hole' : 'plain');
    return { siding: make(maps.siding), wood: make(maps.wood), stone: make(maps.stone), roof: make(maps.roof), brick: make(maps.brick), plain: make(null), glass, sign: signMat, lamp: kit.lampMat };
  };
  const nearMats = matsOf(glowTown, true);
  const markMats = matsOf(glowMark, true);
  const place = (p: Parts, m: ReturnType<typeof matsOf>, cast: boolean) => {
    for (const key of ['siding', 'wood', 'stone', 'roof', 'brick', 'plain'] as const) if (!p[key].empty) add(p[key].build(), m[key], cast);
    if (!p.glass.empty) add(p.glass.build(), glass, false, false);
    if (!p.sign.empty) add(p.sign.build(), signMat, false);
    if (!p.lamp.empty) add(p.lamp.build(), kit.lampMat, false, false);
  };
  // 會動的東西也用同一組材質，先做好再放
  const trams = ([true, false] as const).map((retro) => { const p = new Parts(); tram(p, retro); return groupOf(p, nearMats, keep); });
  const bulbs: Vector3[] = [];
  const shipParts = new Parts();
  mashu(shipParts, bulbs);
  const ship = groupOf(shipParts, markMats, keep);
  ship.position.set(SHIP.x, SEA_Y, SHIP.z);
  ship.rotation.y = SHIP.ry;
  scene.add(ship);
  ship.updateMatrixWorld(true);
  for (const b of bulbs) { b.applyMatrix4(ship.matrixWorld); sparks.push({ x: b.x, y: b.y, z: b.z, size: 1.1, color: '#ffe6ac' }); }
  // 摩周丸靠著的棧橋
  town.at(24, SEA_Y, -190);
  town.stone.box(0, 0.4, 0, 110, 2.4, 9, { color: '#b8b2a6', top: '#ccc6ba' });
  for (let x = -50; x < 54; x += 9) { town.plain.cyl(x, -1, 4.6, 0.4, 0.4, 2.4, 8, '#4a4844'); sparks.push({ x: 24 + x, y: 5, z: -187, size: 1.6, color: '#fff0c4' }); }
  place(near, nearMats, true);
  place(town, nearMats, false);
  place(mark, markMats, true);
  const stoneWet = keep(new MeshPhongMaterial({ map: keep(settsTexture()), vertexColors: true, shininess: 30, specular: new Color('#ffffff') }));
  add(setts.build(), stoneWet, false);
  const slabWet = keep(new MeshPhongMaterial({ map: keep(slabTexture()), vertexColors: true, shininess: 26, specular: new Color('#ffffff') }));
  add(slab.build(), slabWet, false);
  add(paver.build(), lambert(paverTexture()), false);
  add(asphalt.build(), lambert(asphaltTexture()), false);
  add(conifers.build(), lit(keep(new MeshLambertMaterial({ vertexColors: true })), { value: 0 }, 'plain'), false, false);
  kit.addPlants(plants);
  add(land.build(), lambert(lawnTexture()), false, false);
  add(peaks.build(), lambert(forestTexture()), false, false);
  const cityNight = keep(cityTexture(true));
  const cityMat = lambert(cityTexture(false), { emissive: new Color('#ffffff'), emissiveMap: cityNight });
  add(city.build(), cityMat, false, false);

  // ── 海 ──
  const sea = keep(seaMaterial(time));
  const water = new Mesh(keep(new PlaneGeometry(2600, 2600)), sea);
  water.rotation.x = -Math.PI / 2;
  water.position.y = SEA_Y;
  scene.add(water);

  // ── 烏賊船：一整排集魚燈 ──
  const boats = [[-40, -168, 0.4, 1], [-78, -236, 2.7, 1.25], [58, -252, 0.2, 1.25], [-22, -300, 3.4, 1.5], [-140, -300, 0.3, 1.5], [104, -330, 2.9, 1.5], [-96, -140, 2.5, 1], [-45, -113.4, 0.02, 0.9], [-58, -113.6, 3.12, 0.95], [-81, -113.4, 0.05, 1]] as const;
  const boatParts = new Parts();
  squidBoat(boatParts);
  const hulls = new InstancedMesh(keep(boatParts.plain.build()), keep(new MeshLambertMaterial({ vertexColors: true })), boats.length);
  const fishMat = keep(new MeshBasicMaterial({ fog: false }));
  const fishing = new InstancedMesh(keep(boatParts.lamp.build()), fishMat, boats.length);
  for (const m of [hulls, fishing]) { m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(m); keep(m); }
  for (const l of lampsAt) if (Math.abs(l.x) < 6 && l.z < 5 && l.r > 1.2) sparks.push({ x: l.x, y: l.y + 0.2, z: l.z, size: 0.95, color: '#ffc874' });
  for (const [x, z, , k] of boats) for (let q = 0; q < 5; q += 1) sparks.push({ x: x + (q - 2) * 1.6 * k, y: SEA_Y + 3.6 * k, z: z + 0.6, size: 3.4, color: '#dcffe8' });

  // ── 燈海、水面的倒影 ──
  const scale = { value: 1 };
  const sm = sparkMesh(sparks, keep, time, scale);
  const lights = new Points(sm.geometry, sm.material);
  lights.frustumCulled = false;
  scene.add(lights);
  const far = (x: number, z: number) => Math.hypot(x - EYE.x, z - EYE.z);
  const gm = glintMesh([
    ...glints.map((q) => ({ x: q.x, z: q.z, color: q.color, w: far(q.x, q.z) / 150, len: far(q.x, q.z) * 0.5, k: 2.8 })),
    ...boats.map(([x, z, , k]) => ({ x, z: z + 1, color: '#d4ffe6', w: 3.4 * k, len: Math.min(80, far(x, z) * 0.45), k: 1.9 })),
    ...Array.from({ length: 13 }, (_, i) => ({ x: SHIP.x - 27 + i * 4.5, z: SHIP.z + 6.5, color: i % 3 ? '#ffd48a' : '#ffeec4', w: 1.7, len: 56, k: 2.2 })),
    ...[-46, -36.5, -23.2, -9.6, 5, 14, 26].map((x) => ({ x, z: -QUAY - 0.4, color: '#ffbe6a', w: 0.8, len: -13, k: 0.7 })),
  ], EYE, keep, time);
  const shimmer = new Mesh(gm.geometry, gm.material);
  shimmer.frustumCulled = false;
  scene.add(shimmer);

  // ── 地上的光暈：順著坡一盞一盞排下去 ──
  const soft = keep(cutout(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const k = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); c.fillStyle = `rgba(255,255,255,${(k * k * (3 - 2 * k)).toFixed(3)})`; c.fillRect(x, y, 1, 1); }
  }, 1)));
  const pools = new Geo();
  for (const l of lampsAt) {
    const ground = -l.z > 0 && -l.z < 73 ? hillAt(-l.z) : l.z >= 0 ? TOP : 0;
    if (l.y - ground > 4.6 || Math.abs(l.x) > 60) continue;
    const R = 1.8 + l.r * 1.75;
    for (let i = 0; i < 4; i += 1) {
      const [z0, z1] = [l.z + R - (i / 4) * R * 2, l.z + R - ((i + 1) / 4) * R * 2];
      const h = (z: number) => (-z > 72.2 ? 0.06 : hillAt(-z) + 0.135);
      pools.quad([[l.x - R, h(z0), z0], [l.x + R, h(z0), z0], [l.x + R, h(z1), z1], [l.x - R, h(z1), z1]], [[0, i / 4], [1, i / 4], [1, (i + 1) / 4], [0, (i + 1) / 4]], ['#ffffff'], [1], [0, 1, 0], true);
    }
  }
  const pool = add(pools.build(), keep(new MeshBasicMaterial({ map: soft, color: '#ffa850', transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false })), false, false);

  // ── 天空：白天的雲、晚上的月亮 ──
  const cloudTex = keep(cutout(paint(96, 40, (c, q) => {
    const puffs = Array.from({ length: 15 }, (_, i) => [10 + i * 5.4 + q() * 4, 27 - Math.sin((i / 14) * Math.PI) * 11 - q() * 5, 6 + Math.sin((i / 14) * Math.PI) * 6 + q() * 3] as const);
    for (const [dy, color] of [[3, '#d6e6f4'], [0, '#ffffff']] as const) for (const [x, y, R] of puffs) for (let b = -R; b <= R; b += 1) { const w = Math.floor(Math.sqrt(R * R - b * b)); if (y + b + dy < 34) px(c, color, Math.floor(x - w), Math.floor(y + b + dy), w * 2, 1); }
  }, 77)));
  const cloudMat = keep(new MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
  const plane = keep(new PlaneGeometry(1, 1));
  const clouds = ([[-0.62, 0.2, 150], [-0.2, 0.3, 190], [0.18, 0.15, 120], [0.52, 0.25, 180], [1.1, 0.2, 170], [-1.3, 0.22, 170], [2.3, 0.36, 180], [3.4, 0.4, 160], [4.2, 0.34, 190]] as const).map(([a, up, w]) => {
    const m = new Mesh(plane, cloudMat);
    m.scale.set(w, w * 0.42, 1);
    m.renderOrder = -1;
    scene.add(m);
    return { m, a, up };
  });
  const moon = new Mesh(plane, keep(new MeshBasicMaterial({
    map: keep(cutout(paint(24, 24, (c) => { for (let y = 0; y < 24; y += 1) for (let x = 0; x < 24; x += 1) if (Math.hypot(x - 11.5, y - 11.5) < 11 && Math.hypot(x - 15.5, y - 8.5) > 9.5) px(c, '#fff6da', x, y); }, 1))), transparent: true, depthWrite: false, fog: false,
  })));
  moon.scale.setScalar(26);
  scene.add(moon);

  // ── 海鷗 ──
  const gullG = new Geo();
  gullG.box(0, 0, 0, 0.14, 0.13, 0.5, { color: '#ffffff' });
  gullG.box(0, 0.03, 0.3, 0.12, 0.12, 0.16, { color: '#ffffff' });
  gullG.box(0, 0.01, 0.42, 0.05, 0.05, 0.1, { color: '#f0a93a' });
  gullG.box(0, 0, -0.32, 0.18, 0.03, 0.2, { color: '#e2e8ee' });
  for (const s of [-1, 1]) for (const [a, b, c] of [[0.05, 0.45, '#eef2f6'], [0.45, 0.8, '#c4ced8'], [0.8, 0.98, '#4a5058']] as const) {
    const back = (x: number) => -0.16 - x * 0.1;
    gullG.quad(s > 0 ? [[a, 0.03, 0.14 - a * 0.1], [b, 0.03, 0.14 - b * 0.1], [b, 0.03, back(b)], [a, 0.03, back(a)]] : [[-b, 0.03, 0.14 - b * 0.1], [-a, 0.03, 0.14 - a * 0.1], [-a, 0.03, back(a)], [-b, 0.03, back(b)]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
  }
  const gullMat = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  gullMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n float gp = instanceMatrix[3].y * 2.0; transformed.y += max(0.0, abs(position.x) - 0.06) * (0.2 + sin(uTime * 7.5 + gp) * 0.5 * smoothstep(-0.5, 0.4, sin(uTime * 0.7 + gp)));');
  };
  const GULLS = mobile ? 9 : 14;
  const gulls = new InstancedMesh(keep(gullG.build()), gullMat, GULLS);
  gulls.frustumCulled = false;
  scene.add(gulls);
  keep(gulls);
  const gullAt = Array.from({ length: GULLS }, (_, i) => (i < 4
    ? { x: (i - 1.5) * 4, z: -34 - i * 9, y: 13 - i * 1.6, R: 6 + i * 2, v: 0.32 + r() * 0.1, p: r() * 6 }
    : { x: -46 + r() * 66, z: -118 - r() * 34, y: 3.5 + r() * 7, R: 6 + r() * 12, v: (0.24 + r() * 0.16) * (r() < 0.5 ? -1 : 1), p: r() * 6 }));

  // ── 熱氣 ──
  const puffTex = keep(cutout(paint(16, 16, (c) => { for (const [x, y, w, h] of [[5, 1, 6, 14], [1, 5, 14, 6], [3, 3, 10, 10]] as const) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, y, w, h); } }, 1)));
  const PUFF = 10;
  const steamMat = keep(new MeshBasicMaterial({ map: puffTex, transparent: true, opacity: 0.34, depthWrite: false }));
  const steam = new InstancedMesh(keep(new PlaneGeometry(0.34, 0.34)), steamMat, steamAt.length * PUFF);
  steam.frustumCulled = false;
  scene.add(steam);
  keep(steam);

  // ── 纜車：兩台一上一下 ──
  const cabin = new Parts();
  cabin.at(0, 0, 0);
  cabin.plain.box(0, -3.1, 0, 3, 2.4, 4.4, { color: '#d2352c', top: '#a8241e' });
  cabin.plain.box(0, -3.75, 0, 3.06, 0.4, 4.46, { color: '#f6f4ee' });
  for (const s of [-1, 1]) { cabin.in(s * 1.5, 0, 0, (s * Math.PI) / 2, () => { for (const k of [-1.35, 0, 1.35]) cabin.win(k, -2.75, 0.03, 1.2, 1, 7); }); cabin.in(0, 0, s * 2.2, s > 0 ? 0 : Math.PI, () => cabin.win(0, -2.75, 0.03, 2.5, 1, 7)); }
  cabin.plain.box(0, -1, 0, 0.16, 2, 0.16, { color: '#3a3d45' });
  cabin.plain.box(0, 0, 0, 0.3, 0.3, 1.8, { color: '#3a3d45' });
  const cabins = [0, 1].map(() => { const g = groupOf(cabin, markMats, keep); scene.add(g); return g; });
  {
    const rope = new Geo();
    for (const off of [-3, 3]) for (let k = 0; k < 30; k += 1) {
      const [a, b] = [cableAt(k / 30, off), cableAt((k + 1) / 30, off)];
      for (const e of [0, 1]) { const w = 0.07; const [p, q] = e ? [b, a] : [a, b]; rope.quad([[p.x - (e ? -w : w), p.y, p.z], [p.x + (e ? -w : w), p.y, p.z], [q.x + (e ? -w : w), q.y, q.z], [q.x - (e ? -w : w), q.y, q.z]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#3a3d45'], [1]); }
    }
    add(rope.build(), keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), false, false);
  }

  // ── 市電：沒人就開過去；有人在馬路上，還沒到斑馬線的停在線前面，已經過來的停在人前面 ──
  const shade = keep(new MeshBasicMaterial({ map: soft, color: '#000000', transparent: true, opacity: 0.5, depthWrite: false }));
  const beam = keep(new MeshBasicMaterial({ map: soft, color: '#ffe2a0', transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
  const cars = trams.map((g, i) => {
    const dir = i ? -1 : 1;
    const half = i ? TRAM_HALF.modern : TRAM_HALF.retro;
    const track = i ? ROAD.west : ROAD.east;
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    const under = new Mesh(plane, shade);
    under.rotation.x = -Math.PI / 2;
    under.scale.set(half * 2.5, 3.6, 1);
    under.position.y = 0.045;
    const ray = new Mesh(plane, beam);
    ray.rotation.x = -Math.PI / 2;
    ray.scale.set(9, 4, 1);
    ray.position.set(half + 3.4, 0.06, 0);
    g.add(under, ray);
    scene.add(g);
    // 車身排成一串圓：人不會走進電車裡
    const body = Array.from({ length: Math.ceil((half * 2) / 0.8) + 1 }, () => { const c = { x: 999, z: -track, r: 1.42 }; solid.push(c); return c; });
    return { g, dir, half, track, body, ray, x: i ? 52 : -30, v: 0, cruise: i ? 6 : 5 };
  });
  const LOOP = 118;
  // 搭市電：站在最前面的車門邊。人站在斑馬線上，電車停下來就能上
  const EDGE = 96;
  let aboard = false;
  let hold = 0;
  let drivenAt = -1;
  let seen = { me: { x: 0, s: 0 }, camera: { x: 0, z: 0 } };
  const drive = (dt: number, me: { x: number; s: number }, camera: { x: number; z: number }) => {
    // 鏡頭還在軌道上也算（不然電車會從鏡頭穿過去）
    const onRoad = (x: number, s: number) => s > ROAD.from - 0.6 && s < ROAD.to + 0.5 && Math.abs(x) < 9;
    const crossing = !aboard && (onRoad(me.x, me.s) || onRoad(camera.x, -camera.z));
    for (const c of cars) {
      if (aboard && c === cars[0]) {
        // 有人在車上：停一下就開，開到鎮的盡頭畫面暗一下、從另一頭回來，再停在斑馬線前面
        const stop = -5.3 - c.half;
        const left = c.x < stop - 0.04 ? stop - c.x : Infinity;
        if (hold > 0) { hold -= dt; c.v = 0; } else {
          c.v = Math.min(c.v + 1.1 * dt, 7.5, Math.sqrt(2 * 1.3 * left) + 0.05);
          c.x += Math.min(c.v * dt, left);
          if (left < 0.08) { c.x = stop; hold = 8; }
          if (c.x > EDGE) c.x = -EDGE;
        }
        c.g.position.set(c.x, 0.03 + Math.sin(c.x * 1.7) * 0.012 * Math.min(1, c.v), -c.track);
        continue;
      }
      const front = c.x + c.dir * c.half;
      let gap = Infinity;
      const line = (-c.dir * 5.3 - front) * c.dir;
      if (crossing && line > -0.3) gap = Math.max(0, line);
      const ahead = (me.x - front) * c.dir;
      if (Math.abs(me.s - c.track) < 2.3 && ahead > -0.2) gap = Math.min(gap, Math.max(0, ahead - 1.5));
      const want = Math.min(c.cruise, Math.sqrt(2 * 2.4 * gap));
      c.v = want < c.v ? Math.max(want, c.v - 9 * dt) : Math.min(want, c.v + 1.5 * dt);
      const step = Math.min(c.v * dt, gap);
      if (gap < 0.02) c.v = 0;
      c.x += c.dir * step;
      if (c.x * c.dir > LOOP) c.x = -c.dir * LOOP;
      c.g.position.set(c.x, 0.03 + Math.sin(c.x * 1.7) * 0.012 * Math.min(1, c.v), -c.track);
      c.body.forEach((b, k) => { b.x = c.x - c.half + 0.5 + (k / (c.body.length - 1)) * (c.half * 2 - 1); });
    }
  };

  const dummy = new Object3D();
  const set = (name: string, c: string) => (sea.uniforms[name]!.value as Color).set(c);
  let last = 0;
  const advance = (t: number) => {
    const dt = last ? Math.min(0.05, Math.max(0, t - last)) : 0;
    last = drivenAt = t;
    drive(dt, seen.me, seen.camera);
  };
  const retro = cars[0]!;
  const tramRide: Ride = {
    emoji: '🚋',
    title: { 'zh-TW': '搭市電', 'en-US': 'Ride the tram' },
    board: { x: -4.2, z: -retro.track, r: 7.8, up: 2.6 },
    ready: () => retro.v < 0.05 && Math.abs(retro.x + retro.half + 5.3) < 0.4,
    seat(t) {
      if (!aboard) hold = 3;
      aboard = true;
      if (drivenAt !== t) advance(t);
      return { x: retro.x + retro.half - 0.5, y: retro.g.position.y + 0.64, z: -retro.track, heading: Math.PI / 2 };
    },
    view: { dist: 2.9, up: 1.7, aim: 1.15 },
    stand: true,
    dim: () => smooth(EDGE - 7, EDGE - 1, Math.abs(retro.x)),
  };
  return {
    rides: [tramRide],
    shops: [doorAt(PATH, 2, 63.4, 1, { r: 2.4, out: 3.6 }), { shop: 3, x: -19, z: -101.6, r: 3.2, up: 2.9, badge: { x: -19, z: -100.2 } }, { shop: 0, x: 0.9, z: -95.4, r: 2.4, up: 2.6, badge: { x: 7, z: -96 } }, { shop: 1, x: -1.4, z: -100.4, r: 2.4, up: 2.6, badge: { x: 7, z: -101 } }],
    seats,
    setNight(v) {
      glass.map = v ? glassNight : glassDay;
      if (v) glass.color.setRGB(1.5, 1.2, 0.86); else glass.color.set('#ffffff');
      glowTown.value = v ? 0.2 : 0;
      glowMark.value = v ? 0.72 : 0;
      signMat.emissiveIntensity = v ? 0.55 : 0.05;
      cityMat.emissiveIntensity = v ? 1.5 : 0;
      stoneWet.specular.set(v ? '#8a6a48' : '#2c2c2c');
      slabWet.specular.set(v ? '#6a5238' : '#262626');
      lights.visible = shimmer.visible = pool.visible = moon.visible = v;
      for (const c of clouds) c.m.visible = !v;
      for (const c of cars) c.ray.visible = v;
      if (v) fishMat.color.setRGB(4.2, 5.2, 4.4); else fishMat.color.set('#eef4ee');
      steamMat.color.set(v ? '#ffe0b8' : '#ffffff');
      set('deep', v ? '#0a1d4e' : '#2571b4');
      set('shallow', v ? '#1b3d80' : '#58a8d6');
      set('horizon', v ? '#3a5aa4' : '#b4d8ee');
      set('glint', v ? '#2c4484' : '#5a94bc');
      sea.uniforms.haze!.value = v ? 0.0019 : 0.0016;
      (sea.uniforms.sunAt!.value as Vector3).set(-0.3, 0.5, -1);
    },
    update(t, me, camera) {
      seen = { me, camera: camera.position };
      if (drivenAt !== t) { aboard = false; advance(t); }
      scale.value = (Math.min(window.devicePixelRatio || 1, 2) * window.innerHeight) / 560;
      ship.position.y = SEA_Y + Math.sin(t * 0.6) * 0.07;
      ship.rotation.x = Math.sin(t * 0.43) * 0.004;
      boats.forEach(([x, z, ry, k], i) => {
        dummy.position.set(x + (z < -120 ? Math.sin(t * 0.04 + i * 2) * 3 : 0), SEA_Y + Math.sin(t * 0.9 + i) * 0.13, z);
        dummy.rotation.set(Math.sin(t * 0.8 + i * 1.7) * 0.03, ry, Math.sin(t * 0.6 + i) * 0.02);
        dummy.scale.setScalar(k);
        dummy.updateMatrix();
        hulls.setMatrixAt(i, dummy.matrix);
        fishing.setMatrixAt(i, dummy.matrix);
      });
      hulls.instanceMatrix.needsUpdate = fishing.instanceMatrix.needsUpdate = true;
      gullAt.forEach((g, i) => {
        const a = t * g.v + g.p;
        dummy.position.set(g.x + Math.cos(a) * g.R, g.y + Math.sin(t * 0.5 + g.p) * 0.7, g.z + Math.sin(a) * g.R * 0.7);
        const dir = Math.sign(g.v);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * dir, Math.cos(a) * 0.7 * dir), dir * 0.3, 'YXZ');
        dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 5 ? 0.001 : 1.15);
        dummy.updateMatrix();
        gulls.setMatrixAt(i, dummy.matrix);
      });
      gulls.instanceMatrix.needsUpdate = true;
      steamAt.forEach((q, i) => {
        for (let k = 0; k < PUFF; k += 1) {
          const u = (t * 0.3 + k / PUFF + i * 0.13) % 1;
          dummy.position.set(q.x + Math.sin(t * 0.8 + k * 2.1 + u * 3) * 0.13 * (0.3 + u) - u * 0.2, q.y - 0.2 + u * (i ? 1.1 : 2.1), q.z + Math.cos(t * 0.6 + k) * 0.08);
          dummy.quaternion.copy(camera.quaternion);
          dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 2 ? 0.001 : Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7 * (0.5 + u * 1.2) * (i ? 1 : 1.7) + 0.001);
          dummy.updateMatrix();
          steam.setMatrixAt(i * PUFF + k, dummy.matrix);
        }
      });
      steam.instanceMatrix.needsUpdate = true;
      for (const f of flags) {
        const p = f.mesh.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin(t * 2.6 + f.p + p.getX(i) * 4 - p.getY(i) * 1.7) * 0.09 * (p.getX(i) + 0.27));
        p.needsUpdate = true;
      }
      // 纜車：兩端停一下
      const leg = (t % 96) / 48;
      const e = smooth(0.08, 0.92, leg < 1 ? leg : 2 - leg);
      cabins.forEach((g, i) => g.position.copy(cableAt(i ? 1 - e : e, i ? 3 : -3)));
      for (const c of clouds) {
        const a = c.a + t * 0.0006;
        c.m.position.set(camera.position.x + Math.sin(a) * 700, camera.position.y + c.up * 700, camera.position.z - Math.cos(a) * 700);
        c.m.rotation.y = -a;
      }
      moon.position.set(camera.position.x - 150, camera.position.y + 215, camera.position.z - 640);
      moon.lookAt(camera.position);
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-4, 4, -50],
  shadow: [66, 64],
  far: 1150,
  farBlur: 0.1,
  sitRange: 5.4,
  start: 1.4,
  end: LENGTH - 3,
  // 坡頂兩邊是長椅
  margin: (s) => PATH.halfWidth(s) - 2.5 - 0.95 * smooth(2.4, 5, s),
  stepY: (s) => heightOn(s),
  // 往下走：整條坡、海和對岸的山都要在畫面裡
  lookUp: (s) => 0.85 - 0.45 * smooth(66, 80, s) - 0.25 * smooth(94, 104, s),
  // 坡頂的鏡頭抬高一點才看得到下面的坡；兩旁有房子的地方鏡頭留在街上
  confine: (camera, me) => {
    const away = Math.hypot(camera.x - me.x, camera.z - me.z);
    if (away < 1) return;
    if (camera.z > me.z) camera.y += 1.7 * (1 - smooth(3, 11, me.s)) * Math.min(1, (camera.z - me.z) / 3);
    const s = -camera.z;
    const inTown = smooth(8, 13, s) * (1 - smooth(70, 73, s));
    const a = Math.abs(camera.x);
    if (inTown > 0 && a > 3.4) camera.x = Math.sign(camera.x) * (a + (3.4 - a) * inTown);
    // 馬路上：鏡頭留在斑馬線裡面，不會卡進停在兩邊的電車
    if (s > 72 && s < 84 && a > 4.4) camera.x = Math.sign(camera.x) * 4.4;
    // 紅磚倉庫前面
    if (camera.x < -6.4 && s > 82 && s < 99.2) camera.z = -99.2;
  },
  lampColor: '#ffc27a',
  bounce: '#ffdcae',
  nightDust: '#ffdf9a',
  dayDust: '#ffffff',
  visitors: { shirts: [2, 5, 3, 6, 1], from: 3, span: 62, lat: 1.7 },
  beams: 0,
  build,
};
function heightOn(s: number): number {
  return (s > 72.2 ? 0.03 : hillAt(s)) + 0.02;
}
