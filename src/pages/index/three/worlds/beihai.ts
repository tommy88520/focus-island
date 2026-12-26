// 馬祖北海坑道：閩東石頭屋的石板路 → 花崗岩崖壁的大拱口 → 坑道（左邊海水道會倒映燈光，中間一個「井」字交叉口）→ 走出來是整片海，晚上浪花是藍眼淚 → 沿著海堤走到底，對岸山上是媽祖巨神像。
// 座位（跟 2D 同一組編號）：海堤的長椅 0～3 面海；8、9 是魚麵店門口的矮桌。
import {
  CatmullRomCurve3, Color, DirectionalLight, DoubleSide, DynamicDrawUsage, HemisphereLight, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector3, type Material, type Mesh,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Plants } from '../build';
import { canalSky, glowDiscs, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { Rock, marbleDetail, marbleMaterial } from '../marble';
import { smooth } from '../path';
import { makePerson, type Person } from '../people';
import { mountain } from '../sea';
import { steam } from '../snow';
import { beside, doorAt, stalls } from '../stall';
import { spray, type Splash } from '../surf';
import { forestTexture, woodTexture } from '../textures';
import {
  BENCHES, BENCH_LAT, CENSER, HOUSES, Parts, TABLE, archRing, ashlarTexture, boulders, bunker, caveLamps, caveLights, caveWater, caves, censer, cliffs, ferry, fishingBoat, flagTexture, graniteTexture, greenery, gritTexture, gull, hillTexture, kayak, makeSea, mazu,
  mouthThings, paddle, paneTextures, roofTexture, rubbleTexture, seaLift, seawallThings, signTexture, slogan, tearLit, tearUniforms, temple, terrainMeshes, tetrapods, villageHouses, ways, CAVE_LAMPS, type Glow,
} from './beihaiBuild';
import { DOCK, END, HALL_A, HALL_B, LENGTH, LOOP, PATH, S, SEA_Y, STATUE, TEMPLE, ZN, ZS, confine, deckLeft, heightAt, toWorld } from './beihaiPath';

const DAY: Mood = { sun: '#fff0d2', sunI: 3.5, sky: '#d4e8f8', ground: '#a89c88', hemi: 2.3, fog: '#cfe2ea', fogD: 0.0022, top: '#3f8fd8', horizon: '#dcedf2', exposure: 0.96, bloom: 0.4, fill: 0.8 };
const NIGHT: Mood = { sun: '#a4c0ff', sunI: 1.45, sky: '#4668b8', ground: '#22344e', hemi: 1.1, fog: '#0e1c3e', fogD: 0.0026, top: '#050c26', horizon: '#1c3562', exposure: 1.12, bloom: 0.85, fill: 0.16 };
const SUN: [number, number, number] = [-0.45, 0.8, 0.42];
const SKY_DAY: CanalSkyColors = { top: '#2f7fcf', mid: '#7fbbe6', hor: '#dcedf0', away: '#c4dff0', cloud: '#ffffff', halo: '#fff2d0', disk: [5, 4.6, 3.8], at: SUN, size: 0.9993 };
const SKY_NIGHT: CanalSkyColors = { top: '#040a22', mid: '#0c1c46', hor: '#1f3a6c', away: '#152a54', cloud: '#1b2f5c', halo: '#7f9fe0', disk: [2.6, 2.7, 2.9], at: [-0.72, 0.4, -0.5], size: 0.99975 };
const WARM = new Color('#ffb060');
const BLUE = new Color('#2fa8ff');
const LAMPLIT = new Color('#a8856a');

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time, mobile } = kit;
  const r = seeded(20317);
  const tears = tearUniforms(kit);
  const pools: [number, number, number, number, number][] = [];

  // ═══ 岩石：崖壁、坑道、礁石 ═══
  const granite = graniteTexture();
  const detail = marbleDetail();
  const wet = { value: 1 };
  const outside = new Rock(caveLights());
  cliffs(outside);
  boulders(outside, r);
  const cliffGlow = { value: 0 };
  add(outside.build(), tearLit(marbleMaterial(kit, granite, detail, { glow: cliffGlow, wet }, 'beihai'), tears, 'rock'));
  const inside = new Rock(caveLights());
  caves(inside);
  const caveGlow = { value: 1 };
  // 洞壁自己也要擋光，月光才不會穿過山照進來
  add(inside.build(), marbleMaterial(kit, granite, detail, { glow: caveGlow, wet: { value: 0.9 } }, 'beihai-in'));

  // ═══ 地形 ═══
  const groundMat = tearLit(kit.groundMat(hillTexture(), gritTexture()), tears, 'ground');
  groundMat.side = DoubleSide;
  for (const g of terrainMeshes(mobile)) add(g, groundMat).userData.ghost = true;

  // ═══ 石頭屋、路、海堤、廟 ═══
  const t = new Parts();
  const hulls = new Geo();
  ways(t);
  villageHouses(t, r, lampsAt, solid, pools);
  mouthThings(t, hulls, solid, lampsAt, pools);
  caveLamps(t);
  const ring = ['#d6d0c2', '#c4bdae', '#cfc8b9', '#b8b1a3'];
  t.at(0, 0, 0);
  archRing(t.ashlar, HALL_A, ZS + 0.35, 1, 0.95, ring, r);
  archRing(t.ashlar, HALL_A, ZN - 0.6, -1, 0.75, ring, r);
  archRing(t.ashlar, HALL_B, ZN - 0.6, -1, 0.7, ring, r);
  seawallThings(t, lampsAt, solid, pools);
  temple(t, lampsAt, solid, pools);
  censer(t);
  slogan(t);
  bunker(t, solid);
  tetrapods(t.plain, r);

  const [rubbleMat, ashlarMat, flagMat] = [building(rubbleTexture()), tearLit(building(ashlarTexture()), tears, 'ashlar'), lambert(flagTexture())];
  add(t.rubble.build(), rubbleMat);
  add(t.ashlar.build(), ashlarMat);
  add(t.flag.build(), flagMat, false);
  add(t.roof.build(), building(roofTexture(), { side: DoubleSide }));
  const woodMat = building(woodTexture());
  add(t.wood.build(), woodMat);
  add(t.plain.build(), tearLit(building(null, { side: DoubleSide }), tears, 'plain'));
  const paint = building(null, { side: DoubleSide });
  add(hulls.build(), paint);
  const signMap = signTexture();
  const signMat = lambert(signMap, { emissive: new Color('#ffffff'), emissiveMap: signMap });
  add(t.sign.build(), signMat, false);
  const [pane, paneGlow] = paneTextures();
  const paneMat = lambert(pane, { emissive: new Color('#ffb866'), emissiveMap: keep(paneGlow) });
  add(t.pane.build(), paneMat, false);
  add(t.lamp.build(), kit.lampMat, false, false);

  // 媽祖巨神像：晚上底下的投射燈往上打
  const flood = { value: new Color(0, 0, 0) };
  const statueMat = keep(new MeshLambertMaterial({ vertexColors: true }));
  statueMat.onBeforeCompile = (sh) => {
    sh.uniforms.uFlood = flood;
    sh.vertexShader = `varying vec3 vFN;\nvarying float vFY;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFN = normal; vFY = position.y;');
    sh.fragmentShader = `uniform vec3 uFlood;\nvarying vec3 vFN;\nvarying float vFY;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      float fk = max(0., dot(normalize(vFN), normalize(vec3(-.74, -.3, .5)))) * .95 + .16;
      outgoingLight += diffuseColor.rgb * uFlood * fk * (1. - .32 * smoothstep(${(STATUE.y + 4).toFixed(1)}, ${(STATUE.y + 29).toFixed(1)}, vFY));
      #include <opaque_fragment>`);
  };
  statueMat.customProgramCacheKey = () => 'beihai-mazu';
  add(mazu().scale(0.86, 0.86, 0.86).rotateY(STATUE.face).translate(STATUE.x, STATUE.y, STATUE.z), statueMat, false);

  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  greenery(plants, r, mobile);
  kit.addPlants(plants);

  // ═══ 天空、海、坑道裡的水 ═══
  const sky = canalSky(kit);
  const sea = makeSea(kit, sky, tears);
  const canal = caveWater(kit, tears);
  // 遠遠的島：高登、北竿
  const isles = new Geo();
  const GREEN = ['#d2e2d0', '#c2d6c4', '#dceada', '#b8cebc'];
  for (const [x, z, w, h, k, seed] of [[-190, -330, 60, 40, 2.2, 3], [-60, -430, 50, 30, 2.6, 4], [70, -420, 70, 46, 2, 5], [230, -300, 60, 40, 1.9, 6], [-330, -170, 60, 52, 1.8, 7], [330, -180, 70, 48, 1.8, 8]] as const) mountain(isles, x, z, SEA_Y - 3, w, h, k, 0.3 * seed - 1.2, GREEN, seed, 1.25);
  const isleMat = lambert(forestTexture(), { emissive: new Color('#7fa3a8') });
  add(isles.build(), isleMat, false, false);
  // 漁船（釣小管的燈）、客輪
  const [boats, boatLamps] = [new Geo(), new Geo()];
  for (const [x, z, ry] of [[-34, -176, 0.4], [12, -205, 2.8], [52, -168, 0.2], [96, -214, 3.4]] as const) { boats.at(x, SEA_Y, z, ry); boatLamps.at(x, SEA_Y, z, ry); fishingBoat(boats, boatLamps); }
  add(boats.build(), paint, false, false);
  const squid = keep(new MeshBasicMaterial());
  add(boatLamps.build(), squid, false, false);
  const [shipG, shipL] = [new Geo(), new Geo()];
  ferry(shipG, shipL);
  const glass = keep(new MeshBasicMaterial());
  const moving = (g: Geo, m: Material, cast = false): Mesh => { const q = add(g.build(), m, cast, false); q.userData.moves = true; q.userData.ghost = true; q.frustumCulled = false; return q; };
  const ship = [moving(shipG, paint), moving(shipL, glass)];

  // 海堤腳下的浪花
  const splashes: Splash[] = [];
  for (const [s, power] of [[S.wall + 1.5, 0.3], [BENCHES[0]! + 4.4, 0.34], [BENCHES[1]! - 3.6, 0.26], [LENGTH - 2, 0.36]] as const) {
    const q = toWorld(s, -deckLeft(s) - 2.1);
    const f = PATH.frameAt(s);
    splashes.push({ x: q.x, y: SEA_Y + 0.25, z: q.z, d: 1.6, nx: f.tz, nz: -f.tx, power });
  }
  splashes.push({ x: 8.6, y: SEA_Y + 0.3, z: -88, d: 0.6, nx: -1, nz: 0, power: 0.7 }, { x: 13, y: SEA_Y + 0.3, z: -84.6, d: 0.6, nx: 0, nz: 1, power: 0.6 }, { x: -16.6, y: SEA_Y + 0.3, z: -53, d: 1, nx: 0, nz: -1, power: 0.45 });
  const drops = spray(kit, splashes, 46);

  // ═══ 三家店 ═══
  const carts = stalls(kit, [{ shop: 0, ...beside(PATH, S.mouth - 4.6, 3.75, heightAt(S.mouth - 4.6) - 0.05), name: '繼光餅', awning: '#c23a2c', goods: ['#e2b468', '#d8a050', '#ecc884'], ware: 'bowl', keeper: [2, 5, 0, 4] }]);
  const shops = [
    ...carts.shops,
    doorAt(PATH, 1, HOUSES.noodle.s, -1, { stand: 2.1, r: 2.7, out: 5, up: 3.7 }),
    doorAt(PATH, 2, HOUSES.pastry.s, 1, { stand: 2.1, r: 2.7, out: 3.9, up: 3.7 }),
  ];
  t.on(HOUSES.noodle.s, HOUSES.noodle.lat, Math.PI / 2);
  const cook = { at: t.world(0.2, 0.08, -1.25), heading: Math.PI - t.ry };
  const pot = t.world(-0.3, 1.2, -0.6);
  t.on(HOUSES.pastry.s, HOUSES.pastry.lat, -Math.PI / 2);
  const baker = { at: t.world(0.3, 0.08, -1.25), heading: Math.PI - t.ry };
  const person = (hair: number, shirt: number, body: number, acc: number, seed: number): Person => { const p = keep(makePerson(lookColors(hair, shirt, { body, acc }), seed)); scene.add(p.group); return p; };
  const cookP = person(1, 1, 1, 0, 3);
  const bakerP = person(3, 6, 0, 0, 5);
  const guideP = person(2, 3, 0, 1, 7);
  const rowers = [person(4, 0, 1, 0, 9), person(0, 4, 0, 2, 11)];
  const worshipper = person(3, 5, 1, 0, 13);

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  BENCHES.forEach((s, i) => {
    t.on(s, BENCH_LAT, -Math.PI / 2);
    // 第一張看浪花和礁島，第二張往右偏一點，把媽祖像放進畫面
    for (const k of [0, 1]) { const q = t.world(k ? 0.52 : -0.52, 0.47, 0); seats.push({ index: i * 2 + k, x: q[0], y: q[1], z: q[2], face: t.ry, view: { yaw: i ? 0.88 : 0.76, dist: 5, up: 2, aim: 2 } }); }
  });
  t.on(TABLE.s, TABLE.lat);
  {
    const [a, b] = [t.world(0, 0.41, -TABLE.gap), t.world(0, 0.41, TABLE.gap)];
    const back = Math.PI - t.ry;
    seats.push({ index: 8, x: a[0], y: a[1], z: a[2], face: t.ry, view: { yaw: back + 0.42, dist: 4.4, up: 1.7, aim: 1.2 } });
    seats.push({ index: 9, x: b[0], y: b[1], z: b[2], face: t.ry + Math.PI, view: { yaw: back + Math.PI + 0.16, dist: 4.2, up: 1.6, aim: 1.4 } });
  }
  const bowls = [t.world(0, 0.72, -0.2), t.world(0, 0.72, 0.2)];
  const warm = steam(kit, [{ x: pot[0], y: pot[1], z: pot[2], size: 0.5, rise: 1.1 }, ...bowls.map((q) => ({ x: q[0], y: q[1], z: q[2], size: 0.2, rise: 0.5 })), { x: CENSER.x, y: TEMPLE.y + 1.25, z: CENSER.z, size: 0.55, rise: 1.8 }], 7, 30);

  // ═══ 獨木舟：停在小碼頭等人，搭上去才出發，繞一圈回來 ═══
  const lap = new CatmullRomCurve3(LOOP.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
  lap.arcLengthDivisions = 600;
  const LAP = lap.getLength();
  const [WAIT, SPEED, EASE] = [1.6, 2.7, 4];
  const GO = LAP / SPEED;
  const sail = (u: number) => {
    const T = GO + EASE;
    if (u < WAIT) return { d: 0, v: 0 };
    const q = (u - WAIT) % (T + 5);
    if (q > T) return { d: LAP, v: 0 };
    if (q < EASE) return { d: (SPEED * q * q) / (2 * EASE), v: q / EASE };
    if (q > T - EASE) return { d: LAP - (SPEED * (T - q) ** 2) / (2 * EASE), v: (T - q) / EASE };
    return { d: SPEED * (q - EASE / 2), v: 1 };
  };
  const hullG = (tint: string) => { const g = new Geo(); kayak(g, tint); return g; };
  const oarG = () => { const g = new Geo(); paddle(g); return g; };
  const crafts = ['#e8742a', '#e8b42a', '#2f86c0', '#d8402e'].map((tint) => ({ hull: moving(hullG(tint), paint, false), oar: moving(oarG(), paint), v: 0 }));
  const [float, oar, mat] = [new Object3D(), new Object3D(), new Vector3()];
  float.rotation.order = 'YXZ';
  const [spot, ahead] = [new Vector3(), new Vector3()];
  const place = (i: number, x: number, z: number, tx: number, tz: number, v: number, at: number) => {
    const c = crafts[i]!;
    const beat = at * 2.5 + i * 2;
    // 浮在浪上：船頭、船中間、船尾的浪有多高，船就跟著抬多高、斜多少
    const n = Math.hypot(tx, tz) || 1;
    const [ex, ez] = [(tx / n) * 1.7, (tz / n) * 1.7];
    const [bow, mid, stern] = [seaLift(x + ex, z + ez, at, 1.7), seaLift(x, z, at), seaLift(x - ex, z - ez, at, 1.7)];
    float.position.set(x, SEA_Y + 0.07 + Math.max(mid, (bow + stern) / 2) + Math.sin(at * 1.2 + i) * 0.015, z);
    float.rotation.set(Math.sin(at * 0.9 + i) * 0.012 - Math.atan2(bow - stern, 3.4), Math.atan2(tx, tz), Math.sin(at * 0.8 + i) * 0.02 + Math.sin(beat) * 0.02 * v);
    float.updateMatrix();
    c.hull.matrix.copy(float.matrix);
    // 左一下、右一下地划
    oar.position.set(0, 0.56 + 0.03 * Math.cos(beat * 2), 0.34);
    oar.rotation.set(0, Math.cos(beat) * 0.42 * v, Math.sin(beat) * 0.42 * v + 0.05);
    oar.updateMatrix();
    c.oar.matrix.multiplyMatrices(float.matrix, oar.matrix);
    for (const m of [c.hull, c.oar]) m.matrixWorldNeedsUpdate = true;
    tears.uBoat.value[i]!.set(x, z, tx / n, tz / n);
    tears.uGo.value[i] = v;
    return mat.set(0, 0.14, -0.05).applyMatrix4(float.matrix);
  };
  let begun = -1;
  let aboard = false;
  const mineAt = (at: number, i: number, lead: number) => {
    const { d, v } = begun < 0 ? { d: 0, v: 0 } : sail(at - begun);
    const u = (((d + lead) % LAP) + LAP) % LAP / LAP;
    lap.getPointAt(u, spot);
    lap.getTangentAt(u, ahead);
    return place(i, spot.x, spot.z, ahead.x, ahead.z, v, at);
  };
  const ride: Ride = {
    emoji: '🛶',
    title: { 'zh-TW': '划獨木舟', 'en-US': 'Paddle a kayak' },
    board: { x: -0.5, z: DOCK.z, r: 3.2, up: 2.1 },
    // 船沒人搭的時候一直停在碼頭
    ready: () => true,
    seat(at) {
      if (begun < 0) begun = at;
      aboard = true;
      const p = mineAt(at, 0, 0);
      return { x: p.x, y: p.y, z: p.z, heading: Math.PI - float.rotation.y };
    },
    view: { dist: 5, up: 2.2, aim: 0.8, yaw: 0.1 },
  };

  // ═══ 海鷗 ═══
  const GULLS = mobile ? 9 : 15;
  const gullMat = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  gullMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fp = instanceMatrix[3].x * .3 + instanceMatrix[3].y; transformed.y += abs(position.x) * abs(position.x) * .7 * sin(uTime * 6. + fp) * step(.05, abs(position.x)) * (.4 + .6 * step(0., sin(uTime * .7 + fp)));');
  };
  gullMat.customProgramCacheKey = () => 'beihai-gull';
  const gulls = keep(new InstancedMesh(keep(gull()), gullMat, GULLS));
  gulls.frustumCulled = false;
  gulls.instanceMatrix.setUsage(DynamicDrawUsage);
  scene.add(gulls);
  const flock = Array.from({ length: GULLS }, (_, i) => ({ x: i < 6 ? 13 : 16 + r() * 34, z: i < 6 ? -89 : -74 - r() * 24, a: 6 + r() * 12, y: 3.5 + r() * 8, w: (0.16 + r() * 0.14) * (r() < 0.5 ? -1 : 1), p: r() * 6 }));

  // ═══ 燈：白天只有坑道裡的亮著；晚上海堤腳下多幾盞藍的 ═══
  for (const [x, y, z] of CAVE_LAMPS) lampsAt.push({ x: x - Math.sign(x + 3) * 0.3, y, z, r: 1.1, day: true } as Glow);
  for (let s = S.bend - 1; s < LENGTH + 1; s += 4.2) { const q = toWorld(s, -deckLeft(s) - 0.9); lampsAt.push({ x: q.x, y: 0.15, z: q.z, r: 0.55, c: BLUE, tear: true } as Glow); }
  const all = lampsAt.splice(0) as Glow[];
  const tearLamps = all.filter((l) => l.tear);
  const discs = glowDiscs(kit, pools, '#c87a34');

  let dark = false;
  let last = 0;
  let sun: DirectionalLight | null = null;
  let hemi: HemisphereLight | null = null;
  const o = new Object3D();
  const HEAD = crafts.length;
  return {
    seats,
    shops,
    rides: [ride],
    update(at, me, camera) {
      const dt = last ? Math.min(0.05, at - last) : 0;
      last = at;
      carts.update(at);
      warm.update(at, me, camera);
      if (!aboard) { begun = -1; mineAt(at, 0, 0); }
      const riding = aboard;
      // 船就貼著海堤划：藍光調小，頭才不會整顆變白
      for (const l of tearLamps) l.r = riding ? 0.16 : 0.5;
      aboard = false;
      // 教練的船在前面帶路；另外兩艘在海上慢慢繞
      { const p = mineAt(at, 1, 9.5); guideP.update(p.x, p.y, p.z, Math.PI - float.rotation.y, false, 0, at, dt, true); }
      for (let i = 2; i < HEAD; i += 1) {
        const k = i === 2 ? { x: 45, z: -80, a: 13, b: 9, w: 0.075, p: 0 } : { x: -4, z: -82, a: 6, b: 6, w: -0.11, p: 2 };
        const a = at * k.w + k.p;
        const p = place(i, k.x + Math.cos(a) * k.a, k.z + Math.sin(a) * k.b, -Math.sin(a) * k.a * Math.sign(k.w), Math.cos(a) * k.b * Math.sign(k.w), 0.8, at);
        rowers[i - 2]!.update(p.x, p.y, p.z, Math.PI - float.rotation.y, false, 0, at, dt, true);
      }
      tears.uMe.value.set(me.x, me.z);
      cookP.update(cook.at[0], cook.at[1], cook.at[2], cook.heading, false, 0, at, dt);
      bakerP.update(baker.at[0], baker.at[1], baker.at[2], baker.heading, false, 0, at, dt);
      worshipper.update(CENSER.x - 1.35, TEMPLE.y + 0.12, CENSER.z + 0.3, Math.PI / 2, false, 0, at, dt);
      // 客輪慢慢開過去
      {
        const x = ((at * 2.4 + 260) % 620) - 310;
        o.position.set(x, SEA_Y + 0.2, -262);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        for (const m of ship) { m.matrix.copy(o.matrix); m.matrixWorldNeedsUpdate = true; }
      }
      if (!dark) {
        flock.forEach((b, i) => {
          const a = at * b.w + b.p;
          o.position.set(b.x + Math.cos(a) * b.a, b.y + Math.sin(at * 0.4 + b.p) * 0.8, b.z + Math.sin(a) * b.a * 0.8);
          o.rotation.set(0, Math.atan2(-Math.sin(a) * b.w, Math.cos(a) * b.w * 0.8), Math.sign(b.w) * -0.3, 'YXZ');
          o.scale.setScalar(o.position.distanceTo(camera.position) < 5 ? 0.001 : 1.15);
          o.updateMatrix();
          gulls.setMatrixAt(i, o.matrix);
        });
        gulls.instanceMatrix.needsUpdate = true;
      }
      // 坑道裡沒有天光
      sun ??= scene.children.find((c): c is DirectionalLight => c instanceof DirectionalLight && c.castShadow) ?? null;
      hemi ??= scene.children.find((c): c is HemisphereLight => c instanceof HemisphereLight) ?? null;
      const cave = me.z < ZS && me.z > ZN && me.x < 14 && (!riding || me.x < 4) ? smooth(ZS, ZS - 6, me.z) * smooth(ZN, ZN + 6, me.z) : 0;
      const shore = smooth(ZN + 2, ZN - 8, me.z);
      if (hemi) hemi.intensity = (dark ? NIGHT : DAY).hemi * (1 + cave * (dark ? 0.75 : -0.42)) * (dark ? 1 - 0.22 * shore : 1);
      // 坑道裡的反光是燈泡的暖色，不是夜空的藍
      if (hemi && dark) { hemi.color.set(NIGHT.sky).lerp(LAMPLIT, cave * 0.75); hemi.groundColor.set(NIGHT.ground).lerp(LAMPLIT, cave * 0.5); }
      cliffGlow.value = dark ? 0.5 : 0;
    },
    setNight(v) {
      dark = v;
      sky.set(v ? SKY_NIGHT : SKY_DAY, v);
      const c = (x: { value: Color }, s: string) => x.value.set(s);
      tears.uTear.value = v ? 1 : 0;
      c(sea.uDeep, v ? '#04122c' : '#1b6f96');
      c(sea.uShallow, v ? '#08304a' : '#3fb0b4');
      c(sea.uCrest, v ? '#0c4a6a' : '#6fd0c8');
      c(sea.uFoam, v ? '#9fd8f0' : '#ffffff');
      c(sea.uFoamShade, v ? '#3f7fa8' : '#cfe6ee');
      if (v) sea.uGlint.value.set(0.3, 0.36, 0.5); else sea.uGlint.value.set(1.1, 1, 0.8);
      c(canal.uRock, v ? '#0b0a0c' : '#1a1816');
      c(canal.uDeep, v ? '#020a12' : '#04222a');
      c(canal.uSee, v ? '#0e3a44' : '#1c5a5c');
      c(canal.uOut, v ? '#12305e' : '#86b8cc');
      c(canal.uIn, v ? '#0e1c34' : '#b8c4bc');
      caveGlow.value = v ? 1.1 : 1;
      wet.value = v ? 0.8 : 1;
      signMat.emissiveIntensity = v ? 0.5 : 0.08;
      paneMat.emissiveIntensity = v ? 1.5 : 0.12;
      flood.value.set(v ? '#ffe6c0' : '#000000').multiplyScalar(v ? 1.05 : 0);
      isleMat.emissive.set(v ? '#0c1830' : '#5f8086');
      isleMat.color.set(v ? '#6a86c0' : '#ffffff');
      if (v) squid.color.setRGB(2.2, 3, 2.7); else squid.color.set('#e8efe8');
      if (v) glass.color.setRGB(2.6, 1.9, 1.1); else glass.color.set('#5f7488');
      drops.set(v ? '#a4ecff' : '#ffffff', v ? '#2a9ae8' : '#d4e8f0');
      warm.material.color.set(v ? '#c8b8a8' : '#ffffff');
      gulls.visible = !v;
      discs.visible = v;
      lampsAt.length = 0;
      lampsAt.push(...all.filter((l) => v || l.day));
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [6, 0, -24],
  shadow: [52, 50],
  far: 620,
  farBlur: 0.4,
  sitRange: 3,
  start: 1.4,
  end: END,
  margin: (s) => 0.6 - 0.05 * smooth(S.mouth - 2, S.mouth + 2, s),
  walled: { from: S.mouth - 1, to: S.out + 1 },
  confine,
  lookUp: (s) => 1.2 * (1 - smooth(8, 18, s)) + 1.2 * smooth(S.wall, S.wall + 6, s),
  lampColor: '#ffb060',
  bounce: '#ffb878',
  nightDust: '#7fdcff',
  dayLamps: 0.8,
  lampTint: (l) => (l as Glow).c ?? WARM,
  visitors: { shirts: [2, 5, 3, 6, 1], from: 4, span: S.wall - 6, lat: 0.8 },
  drifting: (s) => 0.3 + 0.1 * smooth(S.out, S.wall, s),
  beams: 0,
  build,
};
