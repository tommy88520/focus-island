// 沖繩・首里城：國際通廣場 → 守禮門 → 弧形石牆夾著的石階 → 看得到海的展望台 → 城門 → 紅白條紋的御庭和正殿。
// 座位：4、5 廣場長椅（聽三線、看守禮門），6、7 展望台面海，8、9 食堂外的木桌（2D 沖繩的同一個編號）。
import { AdditiveBlending, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type BufferGeometry, type Color, type MeshLambertMaterial } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { bench, terrain, type Lamp, type Plants } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { mountain, seaMaterial } from '../sea';
import { steam } from '../snow';
import { beside, stalls } from '../stall';
import { cutout, forestTexture, paint, stoneTexture, woodTexture } from '../textures';
import {
  Parts, Rampart, akaTexture, castleGate, cloudDome, court, faceTexture, ferry, flagTexture, footLamp, frondTexture, greenery, kokusai, lagoon, lawnTexture, limeTexture, monorail, paneTexture, paving, plazaFloor, plazaThings,
  ramparts, sandTexture, seiden, shisa, shokudo, shureimon, sideHall, signTexture, slabTexture, sobaTable, town, type V3,
} from './shuriBuild';
import { CX, GATE_Z, LENGTH, PATH, SEA_Y, TOP, edgeL, edgeR, groundAt, heightAt, inCastle, onStairs, shoreX, stepY, toWorld } from './shuriPath';

const DAY: Mood = { sun: '#fff0d2', sunI: 3.5, sky: '#d4e8fb', ground: '#c8bfa4', hemi: 2.1, fog: '#c4e2f2', fogD: 0.0016, top: '#2f86d8', horizon: '#bfe4f6', exposure: 0.92, bloom: 0.3, fill: 0.45 };
const NIGHT: Mood = { sun: '#9db2ff', sunI: 0.7, sky: '#5a70c4', ground: '#4c4658', hemi: 1.35, fog: '#22306a', fogD: 0.0026, top: '#0c1a52', horizon: '#3c4f96', exposure: 1.08, bloom: 0.6, fill: 0.18 };
const SUN: V3 = [-0.5, 0.55, 0.62];
// 近處細的地形、遠處粗的地形
const NEAR = [-26, 50, 34, -100] as const;
const FAR = [-104, 130, 140, -180] as const;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time } = kit;
  const r = seeded(1429);

  // ── 地形 ──
  const ground = kit.groundMat(lawnTexture(), sandTexture());
  const land = (box: readonly [number, number, number, number], step: number, coarse: boolean) => {
    const g = terrain(PATH, box, step);
    const pos = g.getAttribute('position');
    const mark = g.getAttribute('aPath');
    for (let i = 0; i < pos.count; i += 1) {
      const [x, z] = [pos.getX(i), pos.getZ(i)];
      const shore = smooth(9, 3, x - shoreX(z));
      if (PATH.nearest(x, z).s > 15 && z < 12) mark.setX(i, 0);
      const lane = x < -20 || z > 30 || x > 50 ? smooth(0.12, 0.5, noise(x * 0.09, z * 0.09)) * 0.8 : 0;
      mark.setX(i, Math.max(mark.getX(i), shore, lane, inCastle(x, z) ? 1 : 0));
      if (!coarse) continue;
      // 細的那塊底下：往下沉，不要冒出來
      const hid = x > NEAR[0] + step && x < NEAR[1] - step && z < NEAR[2] - step && z > NEAR[3] + step;
      pos.setY(i, pos.getY(i) - (hid ? 3 : 0.06));
    }
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
    g.computeVertexNormals();
    add(g, ground, false);
  };
  land([...NEAR], 0.7, false);
  land([...FAR], 3.2, true);

  // ── 主角：正殿、御庭兩旁、城門、守禮門（晚上從下面打燈）──
  const star = new Parts();
  seiden(star, solid);
  star.at(3, TOP, -55, Math.PI / 2);
  sideHall(star, 20);
  star.at(33, TOP, -55, -Math.PI / 2);
  sideHall(star, 20);
  castleGate(star, solid);
  shureimon(star, solid);

  // ── 路邊的東西 ──
  const p = new Parts();
  const far = new Parts();
  const far2: Lamp[] = [];
  const steamAt: { x: number; y: number; z: number; size?: number }[] = [];
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const frond = new Geo();
  const flower = new Geo();
  const wall = new Rampart();
  const floor = new Geo();
  ramparts(wall);
  paving(floor);
  plazaFloor(floor);
  court(floor);
  p.at(9.8, 0.02, 20.4, -Math.PI / 2);
  shokudo(p, lampsAt);
  plazaThings(p, wall, plants, frond, flower, lampsAt, solid, r);
  kokusai(far, far2);
  lampsAt.push(...far2.filter((l) => Math.abs(l.x) < 16));
  town(far, plants, frond, r);
  greenery(p, plants, frond, flower, r);

  // 食堂外的兩張木桌：前面一張是空的，後面一張可以坐
  const seats: SeatSpot[] = [];
  const TABLE = { x: 5.75, z: 21.4 };
  p.at(TABLE.x, 0.02, TABLE.z);
  sobaTable(p, steamAt);
  [-0.5, 0.5].forEach((dx, i) => seats.push({ index: 8 + i, x: TABLE.x + dx, y: 0.44, z: TABLE.z, face: Math.PI, view: { yaw: -0.15 - i * 0.05, dist: 3.9, up: 1.05, aim: 1.5 } }));
  solid.push({ x: TABLE.x, z: TABLE.z - 0.5, r: 1.15 });
  p.at(6.1, 0.02, 17.2, 0.12);
  sobaTable(p, []);
  solid.push({ x: 6.1, z: 16.7, r: 1.1 });

  // 廣場長椅：前面是彈三線的人，再過去是守禮門、正殿的屋頂
  const wood = new Geo(0.62);
  const seatBench = (x: number, y: number, z: number, face: number, first: number, view: SeatSpot['view']) => {
    wood.at(x, y, z, face);
    bench(wood);
    // 面朝前方的時候左邊的先
    [0.45, -0.45].forEach((dx, i) => { const v = new Vector3(dx, 0.49, 0).applyMatrix4(wood.m); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
    solid.push({ x, z, r: 0.85 });
  };
  seatBench(-4.95, 0.02, 22.4, Math.PI - 0.14, 4, { yaw: 0.2, dist: 4.3, up: 0.85, aim: 1.62 });

  // 展望台：面海的長椅、投幣望遠鏡、小燈
  const LOOK = 51.4;
  const lf = PATH.frameAt(LOOK);
  const lq = toWorld(LOOK, -5);
  const out = Math.atan2(lf.tz, -lf.tx);
  seatBench(lq.x, heightAt(LOOK) + 0.02, lq.z, out, 6, { yaw: Math.PI - out - 0.06, dist: 4.6, up: 1.9, aim: 0.95 });
  for (const [s, turn] of [[48.8, 0.15], [55.2, -0.15]] as const) {
    const y = p.on(s, -6.05, heightAt(s) + 0.02, -Math.PI / 2 + turn)[1];
    p.stone.cyl(0, 0, 0, 0.24, 0.2, 0.12, 10, '#cfc7b4');
    p.plain.cyl(0, 0.12, 0, 0.055, 0.05, 0.92, 8, '#2f6f7a');
    p.plain.box(0, 1.14, 0, 0.2, 0.2, 0.2, { color: '#e8bc4c' });
    p.plain.box(0, 1.24, 0, 0.3, 0.17, 0.46, { color: '#2f7f8a', top: '#3f97a2' });
    for (const x of [-0.08, 0.08]) { p.plain.box(x, 1.24, -0.25, 0.1, 0.12, 0.05, { color: '#20303a' }); p.plain.box(x, 1.24, 0.25, 0.09, 0.09, 0.05, { color: '#20303a' }); }
    const q = p.world(0, y, 0);
    solid.push({ x: q.x, z: q.z, r: 0.35 });
  }

  // 石階、展望台、御庭旁邊的石燈
  const foot = (s: number, lat: number) => { p.on(s, lat, heightAt(s) + 0.01); footLamp(p, lampsAt); };
  for (const s of [24.2, 31, 37.2, 43]) { foot(s, -(edgeL(s) - 0.35)); if (s !== 31) foot(s, edgeR(s) - 0.72); }
  for (const s of [47.6, 58.2, 64.6, 70.6, 76.4]) foot(s, -(edgeL(s) - 0.4));
  foot(70.6, 3.1);
  for (const z of [-44.6, -50.4, -56.2, -62]) for (const e of [-1, 1]) { p.at(CX + e * 9.9, TOP + 0.02, z); footLamp(p, lampsAt); solid.push({ x: CX + e * 9.9, z, r: 0.35 }); }

  // 城門前的一對石獅、旗子
  for (const e of [-1, 1]) {
    p.at(CX + e * 3.1, TOP, GATE_Z + 3.05);
    p.stone.box(0, 0.35, 0, 0.85, 0.74, 0.95, { color: '#d8d0be', ao: 0.75 });
    shisa(p.plain, CX + e * 3.1, TOP + 0.72, GATE_Z + 3.05, 0, 1.05, e < 0, ['#dcd5c4', '#a8a08c'], 0.05);
  }
  const cloth = new Geo();
  const flag = (x: number, y: number, z: number, H: number, color: string) => {
    p.at(x, y, z);
    p.plain.cyl(0, 0, 0, 0.05, 0.035, H, 8, '#6a2a1c');
    p.gold.cyl(0, H, 0, 0.07, 0.01, 0.16, 6, '#e8bc4c');
    for (let i = 0; i < 8; i += 1) cloth.quad([[x + (i / 8) * 1.7, y + H - 1, z], [x + ((i + 1) / 8) * 1.7, y + H - 1, z], [x + ((i + 1) / 8) * 1.7, y + H - 0.1, z], [x + (i / 8) * 1.7, y + H - 0.1, z]], [[i / 8, 0], [(i + 1) / 8, 0], [(i + 1) / 8, 1], [i / 8, 1]], [color], [1], [0, 0.3, 1], true);
  };
  { const q = toWorld(77, -2.5); flag(q.x, heightAt(77), q.z, 4.3, '#c8321f'); }
  { const q = toWorld(77, 3); flag(q.x, heightAt(77), q.z, 4.3, '#2a6ab0'); }
  for (const e of [-1, 1]) for (const [i, z] of [-47.4, -59].entries()) flag(CX + e * 11.4, TOP, z, 5, (i + (e > 0 ? 1 : 0)) % 2 ? '#2a6ab0' : '#c8321f');
  for (const x of [-2.9, 3.2]) flag(x, 0, 8.6, 3.6, x < 0 ? '#c8321f' : '#e0a83a');

  // ── 三線：凳子、彈的人、飄起來的音符 ──
  const STAGE = { x: -5.7, z: 17.9, y: 0.2 };
  p.at(STAGE.x, STAGE.y, STAGE.z);
  p.wood.cyl(0, 0, 0, 0.21, 0.23, 0.33, 14, '#a8703f', 0.8, '#c48a52');
  p.plain.cyl(0, 0.33, 0, 0.21, 0.21, 0.04, 14, '#c8321f', 1, '#d8483a');
  solid.push({ x: STAGE.x, z: STAGE.z, r: 1.5 });
  const player = makePerson(lookColors(3, 2, { body: 1, acc: 4 }), 5);
  keep(player);
  scene.add(player.group);
  const san = new Geo();
  // 圓角方形的琴身（蛇皮花紋）、長長的琴桿、三條弦
  san.at(-0.07, 0.5, 0.235, 0, 0, -0.42);
  san.box(0, 0, 0, 0.21, 0.19, 0.075, { color: '#2a1a14' });
  san.box(0, 0, 0.04, 0.18, 0.16, 0.012, { color: '#e8dcb8' });
  for (let i = 0; i < 9; i += 1) san.box(-0.06 + (i % 3) * 0.06, -0.05 + Math.floor(i / 3) * 0.05, 0.047, 0.03, 0.028, 0.004, { color: i % 2 ? '#6a5a3a' : '#8a744a' });
  san.box(0.32, 0.01, 0.015, 0.5, 0.034, 0.034, { color: '#1c1210' });
  san.box(0.6, 0.025, 0, 0.11, 0.055, 0.04, { color: '#1c1210' });
  for (let k = 0; k < 3; k += 1) { san.box(0.25, 0.002 + k * 0.01, 0.055, 0.62, 0.003, 0.003, { color: '#fff6e0' }); san.box(0.58 + k * 0.03, 0.04, 0, 0.012, 0.02, 0.13, { color: '#f0e6d0' }); }
  const plainMat = building(null);
  const sanMesh = new Mesh(keep(san.build()), plainMat);
  player.group.add(sanMesh);
  const arms = (player.group.children[0]?.children ?? []).filter((c) => c instanceof Group).slice(0, 2);
  const noteTex = ['♪', '♫'].map((t) => keep(cutout(paint(32, 32, (c) => { c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.strokeText(t, 16, 17); c.fillStyle = '#d8382a'; c.fillText(t, 16, 17); }, 1))));
  const notes = Array.from({ length: 4 }, (_, i) => {
    const m = keep(new SpriteMaterial({ map: noteTex[i % 2]!, transparent: true, depthWrite: false }));
    const s = new Sprite(m);
    scene.add(s);
    return { s, m };
  });

  // ── 材質 ──
  const glow = { value: 0 };
  const chain = (m: MeshLambertMaterial, key: string, vertex: string, decl: string, light: string) => {
    const was = m.onBeforeCompile.bind(m);
    m.onBeforeCompile = (sh, gl) => {
      was(sh, gl);
      sh.uniforms.uGlow = glow;
      sh.vertexShader = `${decl}\nvarying float vUp;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vertex}`);
      sh.fragmentShader = `uniform float uGlow;\nvarying float vUp;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${light} * vUp * uGlow;\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `shuri-${key}`;
    return m;
  };
  // 從地上往上打的燈：直的面、簷底亮，屋面淡淡的，越高越暗；城門洞裡不打
  const flood = (m: MeshLambertMaterial, key: string, k = 1) => chain(m, key, `
      float base = position.z < -38.0 ? 12.0 : 0.0;
      float high = max(0.0, position.y - base);
      float side = 1.0 - abs(normal.y);
      vUp = (side * (0.62 + 0.38 * abs(normal.z)) + max(0.0, -normal.y) * 0.95 + max(0.0, normal.y) * 0.2) * exp(-high * 0.035) * ${k.toFixed(2)};
      if (abs(position.x - 18.0) < 1.95 && abs(position.z + 40.2) < 1.95 && position.y < 15.8 && abs(normal.z) < 0.5) vUp *= 0.08;`, '', 'vec3(1.0, 0.86, 0.6)');
  const face = faceTexture();
  const signs = signTexture();
  const signMat = lambert(signs, { alphaTest: 0.5, emissiveMap: signs, emissive: '#ffffff', emissiveIntensity: 0 });
  const paneMat = keep(new MeshBasicMaterial({ map: keep(paneTexture()), vertexColors: true }));
  const put = (g: Geo, m: () => MeshLambertMaterial | MeshBasicMaterial, cast = true, receive = true) => { if (!g.empty) add(g.build(), m(), cast, receive); };
  put(star.wood, () => flood(building(woodTexture()), 'wood'));
  put(star.tile, () => flood(building(akaTexture()), 'tile', 1.5));
  put(star.lime, () => flood(building(limeTexture()), 'lime', 0.55));
  put(star.stone, () => flood(building(sandTexture()), 'stone', 0.62));
  put(star.plain, () => flood(building(null), 'plain'));
  put(star.gold, () => flood(building(null), 'gold', 1.25));
  put(star.face, () => flood(building(face), 'face', 1.1), false);
  put(p.wood, () => building(woodTexture()));
  put(p.tile, () => building(akaTexture()));
  put(p.lime, () => building(limeTexture()));
  put(p.stone, () => building(sandTexture()));
  put(p.plain, () => plainMat);
  put(p.gold, () => plainMat);
  put(wood, () => building(woodTexture()));
  put(far.wood, () => lambert(woodTexture()), false);
  put(far.tile, () => lambert(akaTexture()), false, false);
  put(far.stone, () => lambert(stoneTexture()), false);
  put(far.plain, () => lambert(paneBlank()), false, false);
  for (const g of [star.sign, p.sign, far.sign]) put(g, () => signMat, false);
  for (const g of [star.glass, p.glass, far.glass]) put(g, () => paneMat, false, false);
  for (const g of [star.lamp, p.lamp, far.lamp]) if (!g.empty) add(g.build(), kit.lampMat, false, false);
  add(wall.build(), chain(building(limeTexture()), 'wall', 'vUp = aUp;', 'attribute float aUp;', 'vec3(1.0, 0.72, 0.4)'));
  put(floor, () => lambert(slabTexture()), false);
  put(flower, () => lambert(paneBlank(), { side: DoubleSide }), false);
  if (!frond.empty) add(frond.build(), kit.leafy(frondTexture(), 0.05));
  kit.addPlants(plants);
  const clothMat = lambert(flagTexture(), { side: DoubleSide });
  clothMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fw = uv.x * (sin(uTime * 4.2 - uv.x * 6.0 + position.x) * 0.16 + sin(uTime * 2.1 - uv.x * 3.0) * 0.1); transformed.z += fw; transformed.y -= uv.x * uv.x * 0.18 - fw * 0.25;');
  };
  clothMat.customProgramCacheKey = () => 'shuri-flag';
  add(cloth.build(), clothMat, false, false);

  // 燈下面地上的光
  const pools = new Geo();
  for (const l of lampsAt) {
    const n = PATH.nearest(l.x, l.z);
    if (onStairs(n.s) && n.dist < 6) continue;
    const y = (n.dist < PATH.halfWidth(n.s) + 1 || inCastle(l.x, l.z) ? Math.max(groundAt(l.x, l.z, n) + 0.1, heightAt(n.s)) : groundAt(l.x, l.z, n)) + 0.05;
    const R = 2.5 * l.r;
    pools.quad([[l.x - R, y, l.z + R], [l.x + R, y, l.z + R], [l.x + R, y, l.z - R], [l.x - R, y, l.z - R]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1], [0, 1, 0], true);
  }
  // 正殿、守禮門的燈灑在地上
  for (const [x, y, z, rx, rz, tone] of [[CX, TOP + 0.075, -57, 17, 13, '#c8b8a0'], [0, 0.06, 10.6, 8, 6, '#b8a890']] as const) pools.quad([[x - rx, y, z + rz], [x + rx, y, z + rz], [x + rx, y, z - rz], [x - rx, y, z - rz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [tone], [1], [0, 1, 0], true);
  const spot = keep(cutout(paint(32, 32, (c) => { for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const k = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); c.fillStyle = `rgba(255,255,255,${(k * k * (3 - 2 * k)).toFixed(3)})`; c.fillRect(x, y, 1, 1); } }, 1)));
  const pool = add(pools.build(), keep(new MeshBasicMaterial({ map: spot, vertexColors: true, color: '#ff9a48', transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false })), false, false);

  // ── 海、淺灘、外海的小島、北邊和東邊的山 ──
  const sea = keep(seaMaterial(time));
  const water = new Mesh(keep(new PlaneGeometry(1500, 1500)), sea);
  water.rotation.x = -Math.PI / 2;
  water.position.set(-120, SEA_Y, -20);
  water.userData.ghost = true;
  scene.add(water);
  const shallow = lagoon(kit);
  scene.add(shallow.mesh);
  const hills = new Geo();
  const GREEN = ['#8fb46a', '#7ea660', '#a2c078', '#749c5a', '#94b870'];
  mountain(hills, 168, -40, -4, 62, 34, 1.9, 1.5, GREEN, 5);
  mountain(hills, 60, -246, -8, 70, 34, 2, 0.1, GREEN, 6);
  mountain(hills, 150, 120, -6, 62, 26, 1.9, 0.8, GREEN, 8);
  mountain(hills, 20, 196, -10, 60, 18, 2.4, 0, GREEN, 9);
  mountain(hills, -330, -150, SEA_Y - 2, 34, 17, 2.1, 1.1, GREEN, 11, 0.8);
  mountain(hills, -400, 30, SEA_Y - 2, 26, 12, 2.6, 1.6, GREEN, 12, 0.8);
  mountain(hills, -260, -290, SEA_Y - 2, 40, 24, 2.2, 0.7, GREEN, 13, 0.8);
  add(hills.build(), lambert(forestTexture()), false, false).userData.ghost = true;
  const sky = cloudDome(kit);
  scene.add(sky.mesh);

  // ── 會動的：單軌、渡輪、海鳥 ──
  const mover = (draw: (g: Geo) => void) => { const g = new Geo(); draw(g); const m = new Mesh(keep(g.build()), flatMat); m.userData.moves = true; m.frustumCulled = false; scene.add(m); return m; };
  const flatMat = lambert(paneBlank());
  const train = mover(monorail);
  const boat = mover(ferry);
  const wing = (s: number) => (g: Geo) => { g.quad([[0, 0, -0.1], [s * 0.42, 0.03, -0.12], [s * 0.42, 0.03, 0.1], [0, 0, 0.12]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1], [0, 1, 0]); g.quad([[s * 0.42, 0.03, -0.12], [s * 0.72, 0, 0.06], [s * 0.7, 0, 0.12], [s * 0.42, 0.03, 0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#5a626c'], [1], [0, 1, 0]); };
  const wingMat = lambert(paneBlank(), { side: DoubleSide });
  const [bodyG, leftG, rightG] = [(g: Geo) => { g.box(0, 0, 0, 0.13, 0.11, 0.46, { color: '#ffffff' }); g.box(0, 0.04, -0.27, 0.1, 0.1, 0.14, { color: '#ffffff' }); g.box(0, 0.03, -0.37, 0.04, 0.03, 0.1, { color: '#f0a83a' }); g.box(0, 0, 0.29, 0.15, 0.03, 0.14, { color: '#e8ecf0' }); }, wing(-1), wing(1)].map((d) => { const g = new Geo(); d(g); return keep(g.build()); }) as [BufferGeometry, BufferGeometry, BufferGeometry];
  const birds = Array.from({ length: 6 }, (_, i) => {
    const g = new Group();
    const parts = [bodyG, leftG, rightG].map((b) => { const m = new Mesh(b, wingMat); m.userData.moves = true; g.add(m); return m; });
    g.scale.setScalar(1.25);
    scene.add(g);
    return { g, parts, R: 9 + i * 3.4, v: 0.2 - i * 0.015, x: -34 - i * 5, z: -26 + i * 7, y: 12 + (i % 3) * 2.2 - i * 0.6 };
  });

  // ── 攤車、熱氣 ──
  const carts = stalls(kit, [
    { shop: 0, ...beside(PATH, 14.2, -6.4), name: 'アンダギー', awning: '#e07a1f', goods: ['#c9822e', '#d9963a', '#c9822e'], keeper: [2, 3, 0, 2] },
    { shop: 1, ...beside(PATH, 14.2, 6.4), name: '紅いも', awning: '#8a3aa8', goods: ['#b07ad0', '#f4efe2', '#b07ad0'], ware: 'cup', keeper: [1, 5, 1, 4] },
  ]);
  const hot = steam(kit, steamAt, 6);
  const hide = kit.mobile ? 4 : 6;
  birds.forEach((b, i) => { b.g.visible = i < hide; });
  let last = 0;

  return {
    seats,
    // 走在路中間也按得到
    shops: [...carts.shops.map((x) => ({ ...x, r: 6 })), { shop: 2, x: 7, z: 19, r: 7.4, badge: { x: 8.7, z: 19.4, y: 3.7 } }],
    update(t, me, camera) {
      const dt = last ? Math.min(0.05, t - last) : 0;
      last = t;
      carts.update(t);
      hot.update(t, me, camera);
      sky.mesh.position.copy(camera.position);
      // 三線：右手撥弦、左手在琴桿上換位置
      player.update(STAGE.x, STAGE.y + 0.37, STAGE.z, Math.atan2(1.5, -4.4), false, 0, t, dt, true);
      const [right, left] = arms;
      if (right && left) {
        right.rotation.set(-0.72 + Math.abs(Math.sin(t * 5.2)) * 0.16, 0, 0.3);
        left.rotation.set(-1.12, 0, 0.62 + Math.sin(t * 1.3) * 0.1);
      }
      notes.forEach(({ s, m }, i) => {
        const u = (t * 0.22 + i / notes.length) % 1;
        s.position.set(STAGE.x + 0.35 + Math.sin(t * 1.4 + i * 2) * 0.18 + (i - 1.5) * 0.14, STAGE.y + 1.55 + u * 1.25, STAGE.z + 0.1);
        s.scale.setScalar(0.24 + u * 0.06);
        m.opacity = Math.min(1, u * 5) * (1 - smooth(0.6, 1, u));
      });
      // 單軌：開過去、過一會兒再開回來
      const c = (t + 8) % 64;
      const go = c < 32 ? c / 24 : (c - 32) / 24;
      train.visible = go < 1;
      train.position.set((c < 32 ? 1 : -1) * (105 - 210 * go), 10.02, 53);
      boat.position.set(-215, SEA_Y + Math.sin(t * 0.6) * 0.15, 260 - ((t * 2.6 + 250) % 700));
      birds.forEach(({ g, parts, R, v, x, z, y }, i) => {
        const a = t * v + i * 1.7;
        g.position.set(x + Math.cos(a) * R, y + Math.sin(t * 0.4 + i) * 0.8, z + Math.sin(a) * R * 0.8);
        g.rotation.set(0, Math.atan2(Math.sin(a) * R, -Math.cos(a) * R * 0.8), 0.25);
        // 拍幾下、滑一段
        const flap = Math.sin(t * 9 + i * 2) * 0.55 * smooth(-0.2, 0.5, Math.sin(t * 0.7 + i * 1.9)) + 0.12;
        parts[1]!.rotation.z = -flap;
        parts[2]!.rotation.z = flap;
      });
    },
    setNight(v) {
      glow.value = v ? 1.3 : 0;
      pool.visible = v;
      signMat.emissiveIntensity = v ? 0.55 : 0;
      paneMat.color.set(v ? '#ffe2b4' : '#8f9698');
      hot.material.color.set(v ? '#ffdcae' : '#ffffff');
      hot.material.opacity = v ? 0.26 : 0.38;
      shallow.night.value = v ? 1 : 0;
      const mood = v ? NIGHT : DAY;
      const u = sea.uniforms as Record<'deep' | 'shallow' | 'horizon' | 'glint', { value: Color }> & { sunAt: { value: Vector3 }; haze: { value: number } };
      u.deep.value.set(v ? '#0c2358' : '#0f73b4');
      u.shallow.value.set(v ? '#1d4486' : '#2fb0cc');
      u.horizon.value.set(mood.horizon);
      u.glint.value.set(v ? '#a8b8e8' : '#8a9a90');
      u.sunAt.value.set(-0.86, 0.3, -0.42);
      u.haze.value = 0.0034;
      sky.lit.set(v ? '#6678c0' : '#ffffff');
      sky.shade.set(v ? '#33478c' : '#b4d0ea');
      sky.amount.value = v ? 0.55 : 1;
      sky.moon.value = v ? 1 : 0;
    },
  };
}
// 只看頂點色的東西也要一張圖（全白）
const paneBlank = () => cutout(paint(2, 2, (c) => px(c, '#ffffff', 0, 0, 2, 2), 1));

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [8, 6, -24],
  shadow: [62, 60],
  far: 620,
  farBlur: 0.12,
  sitRange: 5,
  start: 1.4,
  end: LENGTH - 2,
  // 廣場上的長椅、木桌、守禮門的柱子：貼著邊走也不會卡住
  margin: (s) => 0.62 + 0.94 * (1 - smooth(11.5, 14, s)) + 0.55 * smooth(14.4, 16.4, s) * (1 - smooth(19.6, 21.4, s)) + 0.5 * smooth(84, 88, s) + 1.4 * smooth(94, 100, s),
  stepY,
  // 石階兩旁都是牆：側面、高空順著石階看
  walled: { from: 21, to: 46 },
  // 一開始就看得到正殿的屋頂；走進御庭再抬高，兩層屋頂都在畫面裡
  lookUp: (s) => 0.6 - 0.25 * smooth(20, 26, s) + 0.45 * smooth(60, 72, s) + 0.9 * smooth(84, 98, s),
  lampColor: '#ffc88a',
  bounce: '#ffd8a8',
  nightDust: '#ffe0a8',
  visitors: { shirts: [1, 5, 3, 6], from: 12, span: 78, lat: 0.95 },
  leaves: ['#e8302e', '#ff8ab0', '#8cb75c', '#f6e27a'],
  drifting: (s) => 0.35 - 0.2 * smooth(45, 49, s) * (1 - smooth(57, 61, s)),
  beams: 0,
  build,
};
