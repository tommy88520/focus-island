// 巨木之森：林間空地（蘑菇店、苔蘚長椅、發光蘑菇圈、鼴鼠列車）→ 走進樹洞圖書室 → 從後門出來，沿著樹幹繞上去 → 樹枝棧道、藤蔓吊橋 → 西樹屋 → 東樹屋看整棵巨木。
// 座位（跟 2D 同一組編號）：苔蘚長椅 0–1、2–3；西樹屋小桌 4–5；東樹屋長椅 6–7；圖書室兩桌 8–9、10–11。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3, type FogExp2, type WebGLProgramParametersWithUniforms,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { Loft, barkMaterial, inArch } from '../bigtree';
import type { Plants } from '../build';
import { lightShafts, mistBanks, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { layTrack, poseOn } from '../rail';
import { beside, doorAt } from '../stall';
import { woodTexture } from '../textures';
import {
  CAR, DOCK, FAIRY, HUTS, LANTERN, OWL, Parts, RIDER, TABLES, acorn, backdrop, bore, branchLamp, bridgePosts, canopyMats, cliff, dirtGround, fairyRing, forest, giant, grassGround, hut, hutBench, library, logTable, moleCar, moleHead, mossBench, owl, owlHole, plankTexture, plantTrees, portal,
  ringStand, ringsTexture, roundDeck, signTexture, snail, squirrel, stall, station, stick, stump, thatchTexture, tunnel, vineBridge, walkways, water, type Car, type Pool, type Puff, type Spot,
} from './giantwoodBuild';
import { AT, BACK, LENGTH, MOUTH, PATH, PORTAL_E, STATION, TOP, TRACK, frameAt, halfWidth, heightAt, inTunnel, landAt, meshAt, nearest, stepY, swing, toWorld } from './giantwoodPath';

const DAY: Mood = { sun: '#ffe2a6', sunI: 4.5, sky: '#eef4d4', ground: '#93905c', hemi: 2.35, fog: '#d3e4b6', fogD: 0.0115, top: '#b4d8ac', horizon: '#e8f2c6', exposure: 1.14, bloom: 0.5, fill: 0.75 };
const NIGHT: Mood = { sun: '#9fc0ff', sunI: 0.95, sky: '#4c74a4', ground: '#2c4a48', hemi: 1.25, fog: '#1d4452', fogD: 0.0125, top: '#0c1c38', horizon: '#24505e', exposure: 1.1, bloom: 0.85, fill: 0.22 };
const SUN: [number, number, number] = [0.52, 0.8, 0.42];

// ── 鼴鼠列車：在車站停 20 秒，繞空地一圈，鑽過樹根底下回來 ──
const STOP = 20;
const RUN = 31;
const CYCLE = STOP + RUN;
function trainAt(t: number): { d: number; go: number } {
  const u = ((t % CYCLE) + CYCLE) % CYCLE;
  if (u < STOP) return { d: 0, go: 0 };
  const k = (u - STOP) / RUN;
  const a = 0.1;
  const f = (k < a ? (k * k) / (2 * a) : k < 1 - a ? k - a / 2 : 1 - a - (1 - k) ** 2 / (2 * a)) / (1 - a);
  return { d: TRACK.LENGTH * f, go: Math.min(1, k / a, (1 - k) / a) };
}

function ground(kit: Kit): void {
  const [X0, X1, Z0, Z1] = [-84, 88, 100, -76];
  // 走的地方格子細一點，遠的粗一點
  const line = (a: number, b: number, c: number, d: number) => { const out: number[] = []; for (let v = a; v <= b + 0.01; v += v >= c && v < d ? 0.78 : 2.6) out.push(v); return out; };
  const xs = line(X0, X1, -24, 30);
  const zs = line(Z1, Z0, -22, 46);
  const [pos, mix, tint, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const nx = xs.length;
  for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
    const n = nearest(x, z);
    pos.push(x, meshAt(x, z, n), z);
    const near = n.s < AT.mouth + 2 ? Math.min(1, Math.max(0, (halfWidth(n.s) - 0.15 + noise(x * 0.8, z * 0.8) * 0.55 - n.dist) / 0.9)) : 0;
    // 車站前面也踩成土
    const dock = Math.min(1, Math.max(0, (2.6 - Math.hypot((x - DOCK.x - 3) * 0.7, z - DOCK.z)) / 0.9));
    mix.push(Math.max(near, dock));
    const k = (0.88 + noise(x * 0.19 + 4, z * 0.19) * 0.15 + noise(x * 0.8, z * 0.8 + 7) * 0.07) * (0.62 + 0.38 * smooth(8.5, 14, Math.hypot(x, z)));
    tint.push(k, k, k * 0.95);
    if (i < nx - 1 && j < zs.length - 1) {
      const q = TRACK.nearest((x + xs[i + 1]!) / 2, (z + zs[j + 1]!) / 2);
      // 樹根隧道那一條挖開
      if (inTunnel(q.d) && q.d > PORTAL_E + 0.2 && q.dist < 1.9) continue;
      const a = j * nx + i;
      idx.push(a, a + nx + 1, a + 1, a, a + nx, a + nx + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(mix, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.add(bore(g), kit.groundMat(grassGround(), dirtGround()), false);
}

const thatchRepeat = () => { const m = thatchTexture(); m.repeat.set(14, 5); return m; };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid, time, mobile } = kit;
  const r = seeded(873);
  ground(kit);
  const t = new Parts();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const [leaf, core, ring] = [new Geo(), new Loft(), new Geo()];
  const pools: Pool[] = [];
  const puffs: Puff[] = [];
  const taken: Spot[] = [];

  giant(t, leaf, core, r, mobile);
  owlHole(t);
  portal(t, 0.1, 1, true, 3);
  portal(t, PORTAL_E + 0.1, -1, false, 8);
  tunnel(t, r);
  station(t, lampsAt, pools);
  walkways(t, lampsAt, pools, r);
  bridgePosts(t);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  // 放一張椅子：站在 (x, z) 面朝 yaw（跟鏡頭同一種角度）；t 停在椅子的位置、正面 +z
  const sit = (x: number, y: number, z: number, yaw: number, list: readonly (readonly [number, number])[], high: number, view: SeatSpot['view']) => {
    const face = Math.PI - yaw;
    t.at(x, y, z, face);
    for (const [index, dx] of list) { const v = t.world(dx, high, 0.02); seats.push({ index, x: v.x, y: v.y, z: v.z, face, view }); }
  };
  const bench = (s: number, lat: number, yaw: number, first: number, view: SeatSpot['view']) => {
    const q = toWorld(s, lat);
    sit(q.x, meshAt(q.x, q.z), q.z, yaw, [[first, -0.45], [first + 1, 0.45]], 0.49, view);
    mossBench(t, r);
    taken.push({ x: q.x, z: q.z, r: 1.7 });
    for (const dx of [-0.75, 0.75]) { const v = t.world(dx, 0, 0); solid.push({ x: v.x, z: v.z, r: 0.6 }); }
  };
  // 左邊那張看樹洞和列車，右邊那張看蘑菇圈和整棵巨木
  bench(16, -3.5, -0.12, 0, { yaw: -0.1, dist: 4.4, up: 1.85, aim: 1.5 });
  bench(10.7, 3.5, -0.34, 2, { yaw: -0.3, dist: 4.4, up: 1.9, aim: 1.6 });
  // 西樹屋的小桌
  {
    const q = toWorld(AT.west, -1.85);
    const y = heightAt(AT.west);
    sit(q.x - 0.86, y, q.z, Math.PI / 2, [[4, 0]], 0.47, { yaw: 0.3, dist: 3.9, up: 1.5, aim: 0.95 });
    stump(t);
    sit(q.x + 0.86, y, q.z, -Math.PI / 2, [[5, 0]], 0.47, { yaw: -0.92, dist: 3.8, up: 1.35, aim: 1.05 });
    stump(t);
    t.at(q.x, y, q.z, Math.PI / 2);
    logTable(t, lampsAt, 0);
    solid.push({ x: q.x, z: q.z, r: 0.75 }, { x: q.x - 0.86, z: q.z, r: 0.45 });
  }
  // 東樹屋的長椅：正對巨木和整片空地
  {
    const q = toWorld(AT.east - 0.4, -1);
    const yaw = Math.atan2(-q.x, q.z);
    sit(q.x, heightAt(AT.east), q.z, yaw, [[6, -0.45], [7, 0.45]], 0.5, { yaw: yaw + 0.04, dist: 4.3, up: 2.25, aim: 1.05 });
    hutBench(t);
    // 椅子旁邊一盞矮矮的燈
    stick(t.bark, t.world(1.35, -0.05, -0.3), t.world(1.42, 1.62, -0.32), 0.05, 0.035, 0.4);
    stick(t.bark, t.world(1.42, 1.6, -0.32), t.world(1.2, 1.7, -0.2), 0.03);
    acorn(t, t.world(1.2, 1.68, -0.2), lampsAt, 1.05, 1.2);
    solid.push({ x: q.x, z: q.z, r: 0.95 });
  }

  // ── 圖書室（自己一組材質：燈光算在裡面）──
  const lib = new Parts();
  const glows = library(lib, lampsAt, r);
  const VIEWS: Record<number, SeatSpot['view']> = {
    8: { yaw: -0.46, dist: 2.9, up: 1.45, aim: 0.95 },
    9: { yaw: Math.PI + 0.4, dist: 2.9, up: 1.15, aim: 0.95 },
    10: { yaw: 0.9, dist: 2.7, up: 1.2, aim: 0.95 },
    11: { yaw: Math.PI + 0.05, dist: 2.9, up: 1.15, aim: 0.95 },
  };
  TABLES.forEach((q, i) => [0.98, -0.98].forEach((dz, k) => {
    const index = 8 + i * 2 + k;
    seats.push({ index, x: q.x, y: 0.47, z: q.z + dz, face: k ? 0 : Math.PI, view: VIEWS[index]! });
  }));

  // ── 三家蘑菇店 ──
  const spots = [{ key: 'cookie', s: 8.6, lat: -5.5 }, { key: 'tea', s: 2.6, lat: -5.5 }, { key: 'soup', s: 3.6, lat: 5.4 }] as const;
  const keepers = spots.map((q, i) => {
    const p = { ...toWorld(q.s, q.lat), ry: beside(PATH, q.s, q.lat, 0).ry };
    taken.push({ x: p.x, z: p.z, r: 2.9 });
    solid.push({ x: p.x, z: p.z, r: 1.75 });
    const at = stall(t, q.key, p.x, p.z, p.ry, lampsAt, puffs, r);
    // 跟 2D 同一組髮型、衣服
    const [hair, shirt, body] = ([[2, 0, 1], [1, 2, 1], [4, 3, 0]] as const)[i]!;
    const person = makePerson(lookColors(hair, shirt, { body, acc: [2, 4, 0][i]! }), 21 + i * 4.1);
    keep(person);
    scene.add(person.group);
    pools.push({ x: p.x + Math.sin(p.ry) * 2.2, y: 0.06, z: p.z + Math.cos(p.ry) * 2.2, r: 2.6, color: '#ff9a48' });
    return { person, at };
  });
  const shops = spots.map((q, i) => doorAt(PATH, i, q.s, q.lat < 0 ? -1 : 1, { stand: 2.1, r: 2.8, out: 3.1, up: 3.15 }));

  // ── 空地上的東西 ──
  fairyRing(t, pools, r);
  taken.push({ x: FAIRY.x, z: FAIRY.z, r: 2.4 }, { x: DOCK.x + 0.4, z: DOCK.z, r: 2.2 });
  t.at(5.3, meshAt(5.3, 10.3), 10.3, -0.12);
  ringStand(t, ring, r);
  taken.push({ x: 5.3, z: 10.3, r: 1.6 });
  for (const [s, side] of [[0.6, -1], [13.4, 1], [11.8, -1], [18.6, 1]] as const) {
    const q = toWorld(s, side * (halfWidth(s) + 0.45));
    const f = frameAt(s);
    branchLamp(t, q.x, q.z, Math.atan2(f.tx * side, f.tz * side), lampsAt, pools);
    taken.push({ x: q.x, z: q.z, r: 0.5 });
  }
  // 樹屋（自己一組材質：從側面看的時候會讓開）
  const cabin = new Parts();
  HUTS.forEach((h, i) => {
    const y = i ? TOP + 0.5 : TOP;
    roundDeck(t, h.x, h.z, 2.35, y, r);
    cabin.at(h.x, y, h.z, h.ry);
    hut(cabin, i as 0 | 1, lampsAt, puffs, r);
  });
  const rocks = new Loft();
  cliff(rocks, r);
  const trees = forest(kit, t, leaf, core, plants, taken, pools, r);

  // ── 鐵軌 ──
  const track = { stone: new Geo(0.8), wood: new Geo(1.2), steel: new Geo() };
  layTrack(track, TRACK, { gauge: 0.66, tie: 1.15, gap: 0.52, bed: 0.72, tones: { tie: ['#875a39', '#7a5034', '#946643'], rail: '#7a8286', top: '#c8d0d4', stone: '#9a8a6c' } });

  // ── 材質 ──
  const up = { value: 0 };
  const sway = { value: swing.k };
  // 晚上：洞口的暖光照在樹皮上，樹腳有一點點往上打的光
  const barkMat = barkMaterial(kit, 'giant', (sh) => {
    sh.uniforms.uUp = up;
    sh.fragmentShader = `uniform float uUp;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float dm = distance(vAt, vec3(0., 2.6, 9.6)); float dt = length(vAt.xz);
        totalEmissiveRadiance += diffuseColor.rgb * uUp * (vec3(1., .6, .28) * exp(-dm * .32) * 1.5 + vec3(.3, .75, .7) * .34 * (1. - smoothstep(9., 15., dt)) * exp(-max(0., vAt.y) * .11)); }`);
  });
  add(bore(t.bark.build()), barkMat);
  const mats = canopyMats(kit);
  add(core.build(), mats.core);
  add(leaf.build(), mats.leaf, false);
  plantTrees(kit, trees, { bark: barkMaterial(kit, 'small'), core: mats.core, leaf: mats.leaf });
  kit.addPlants(plants);
  add(t.wood.build(), building(woodTexture()));
  add(t.plank.build(), building(plankTexture()));
  add(t.plain.build(), building(null));
  const smoothMat = keep(new MeshLambertMaterial({ vertexColors: true }));
  add(t.smooth.build(), thin(smoothMat, 'gw-smooth'));
  add(rocks.build(), smoothMat);
  add(cabin.bark.build(), barkMat);
  add(cabin.wood.build(), thin(lambert(woodTexture()), 'gw-hut'));
  add(cabin.plank.build(), thin(lambert(plankTexture()), 'gw-hut'));
  add(cabin.plain.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-hut0'));
  add(cabin.smooth.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-smooth'));
  const vineMat = thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'gw-vine');
  add(t.leaf.build(), vineMat, false);
  add(cabin.leaf.build(), vineMat, false);
  add(cabin.roof.build(), thin(lambert(thatchRepeat()), 'gw-roof'));
  const glass = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.lamp.build(), glass, false, false);
  add(cabin.lamp.build(), glass, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  add(ring.build(), lambert(ringsTexture(), { alphaTest: 0.5 }), false);
  const glow = keep(thin(new MeshBasicMaterial({ vertexColors: true }), 'gw-glow'));
  add(cabin.glow.build(), glow, false, false);
  // 發光的蘑菇：白天粉粉的、晚上自己亮
  const lit = { value: 0 };
  const shineMat = thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-shine', (sh) => {
    sh.uniforms.uLit = lit;
    sh.fragmentShader = `uniform float uLit;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * uLit;');
  });
  add(t.shine.build(), shineMat);
  add(track.stone.build(), lambert(dirtGround()), false);
  add(track.wood.build(), lambert(woodTexture()), false);
  const steel = keep(new MeshLambertMaterial({ vertexColors: true }));
  add(track.steel.build(), steel, false);

  // 圖書室：天光進不來的地方暗一點，檯燈、吊燈的暖光自己算
  const room = { amb: { value: 0.5 }, warm: { value: 1 }, day: { value: 1 } };
  const inside = (sh: WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, { uAmb: room.amb, uWarm: room.warm, uDay: room.day });
    sh.vertexShader = `varying vec3 vIn;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIn = position;');
    const at = (v: Vector3) => `vec3(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;
    sh.fragmentShader = `uniform float uAmb, uWarm, uDay;\nvarying vec3 vIn;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      { float f = 0.;
        ${glows.map((v) => `f += .62 / (1. + dot(vIn - ${at(v)}, vIn - ${at(v)}) * .42);`).join('\n        ')}
        float sky = exp(-distance(vIn, vec3(0., 1.6, 7.6)) * .42) * 1.3 + exp(-distance(vIn, vec3(3.6, 1.2, -6.4)) * .55);
        outgoingLight = outgoingLight * uAmb + diffuseColor.rgb * (vec3(1., .69, .36) * f * uWarm + vec3(.8, 1., .72) * sky * uDay); }
      #include <opaque_fragment>`);
  };
  add(lib.wood.build(), thin(lambert(woodTexture()), 'gw-in', inside));
  add(lib.plank.build(), thin(lambert(plankTexture()), 'gw-in', inside));
  add(lib.plain.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-in0', inside));
  add(lib.smooth.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-in0', inside));
  add(lib.leaf.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'gw-in2', inside), false);
  // 圖書室的燈白天也點著
  const cosy = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(lib.lamp.build(), cosy, false, false);
  add(lib.shine.build(), shineMat, false);
  const pane = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(lib.glow.build(), pane, false, false);

  // ── 吊橋 ──
  {
    const [wood, vine, vl] = [new Geo(1.2), new Loft(), new Geo()];
    vineBridge(wood, vine, vl, r);
    const [a, b] = [toWorld(AT.br0, 0).z, toWorld(AT.br1, 0).z];
    const move = (sh: WebGLProgramParametersWithUniforms) => {
      sh.uniforms.uT = time;
      sh.uniforms.uSway = sway;
      sh.vertexShader = `uniform float uT, uSway;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float su = clamp((position.z - (${a.toFixed(3)})) / (${(b - a).toFixed(3)}), 0., 1.); transformed.y += sin(3.14159 * su) * uSway * (sin(uT * 2.1 + su * 5.) + .55 * sin(uT * 3.3 - su * 9.)); }`);
    };
    // 晃得很小：影子和鏡頭照原來的位置算
    add(wood.build(), thin(lambert(woodTexture()), 'gw-swing', move));
    add(vine.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'gw-swing2', move));
    add(vl.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'gw-swing3', move), false);
  }

  // ── 列車 ──
  const painted = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#20302c') }));
  const carWood = lambert(woodTexture(), { emissive: new Color('#2c1c10') });
  const eyes = keep(new MeshBasicMaterial({ color: '#fff3dc' }));
  const shadowMat = keep(new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }));
  const shadowGeo = keep(new PlaneGeometry(1.25, 1.95).rotateX(-Math.PI / 2).translate(0, -0.17, 0));
  const meshesOf = (c: Car): Mesh[] => {
    const list: [BufferGeometry, MeshLambertMaterial | MeshBasicMaterial][] = [[shadowGeo, shadowMat]];
    if (!c.body.empty) list.push([keep(c.body.build()), painted]);
    if (!c.wood.empty) list.push([keep(c.wood.build()), carWood]);
    if (!c.lamp.empty) list.push([keep(c.lamp.build()), eyes]);
    return list.map(([g, m]) => {
      const mesh = new Mesh(g, m);
      mesh.matrixAutoUpdate = false;
      mesh.userData.moves = true;
      mesh.receiveShadow = m === painted || m === carWood;
      scene.add(mesh);
      return mesh;
    });
  };
  const cars = [
    { meshes: meshesOf(moleHead()), at: -CAR.head, half: 0.5 },
    { meshes: meshesOf(moleCar(0)), at: -CAR.head * 2 - CAR.gap - CAR.len / 2, half: 0.55 },
    { meshes: meshesOf(moleCar(1)), at: -CAR.head * 2 - CAR.gap * 2 - CAR.len * 1.5, half: 0.55 },
  ];

  const lantern = { x: 0, y: -50, z: 0, r: 1.1 };
  lampsAt.push(lantern);

  // ── 水、遠方、霧、光 ──
  const flow = water(kit);
  const far = backdrop(kit);
  const BANKS = mobile ? 15 : 30;
  const mist = mistBanks(kit, Array.from({ length: BANKS }, (_, i): Bank => {
    const [a, d, h] = [(i / BANKS) * 6.283 + r() * 0.3, 27 + r() * 26, 4 + r() * 4];
    const [x, z] = [3 + Math.sin(a) * d, 12 + Math.cos(a) * d];
    return { x, y: landAt(x, z) + h * 0.6 + r() * 2, z, w: 18 + r() * 14, h, p: r() * 20, k: 1 };
  }), { near: 14, drift: 3 });
  const RAYS = [
    [-1.5, 13.5, 1.6, 0.9], [2.2, 11.6, 2.6, 1], [8, 13.6, 2, 1.1], [12.6, 18, 2.8, 0.8], [6.2, 19.5, 1.4, 0.6], [-3, 21, 2.2, 0.8], [-14, -8, 2.4, 0.9], [-17.5, 0, 3, 0.9], [-15.6, 8, 2.2, 0.8], [-20, 13, 3, 0.8], [-7, 14.5, 2.4, 0.8], [-9, 29, 2.4, 0.7],
    [15.5, 9.5, 2.4, 0.9], [9.4, -11, 2.2, 1], [14, -8, 3, 0.9], [3, -15.5, 2, 0.9], [-5, -15, 2.6, 0.9], [18, 27, 3, 0.7], [-24, 24, 3.4, 0.8], [-22, -12, 3.6, 0.8], [23, 6, 3, 0.8], [6, 38, 2.6, 0.6],
  ] as const;
  const shafts = lightShafts(kit, RAYS.slice(0, mobile ? 12 : RAYS.length).map(([x, z, w, k]): Bank => ({ x, y: landAt(x, z) - 0.3, z, w, h: 25 + r() * 6, p: r() * 9, k })), SUN);

  // ── 晚上地上的光暈 ──
  const dummy = new Object3D();
  const c = new Color();
  const poolMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vP; varying vec3 vC; void main(){ vP = uv * 2. - 1.; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; varying vec3 vC; void main(){ float a = max(0., 1. - length(vP)); gl_FragColor = vec4(vC * a * a * .5, 1.); }',
  }));
  const halo = new InstancedMesh(keep(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), poolMat, pools.length);
  pools.forEach((v, i) => { dummy.position.set(v.x, v.y + 0.02, v.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(v.r, 1, v.r); dummy.updateMatrix(); halo.setMatrixAt(i, dummy.matrix); halo.setColorAt(i, c.set(v.color)); });
  halo.computeBoundingSphere();
  scene.add(halo);
  keep(halo);

  // ── 螢火蟲、煙 ──
  const flyG = keep(new BufferGeometry());
  {
    const [p, k]: [number[], number[]] = [[], []];
    while (k.length < (mobile ? 110 : 210)) {
      const [a, d] = [r() * 6.283, 4 + r() ** 0.7 * 26];
      const [x, z] = [2 + Math.sin(a) * d, 15 + Math.cos(a) * d];
      if (Math.hypot(x, z) < 11) continue;
      p.push(x, Math.max(-0.3, landAt(x, z)) + 0.4 + (k.length % 3 ? r() * 2.4 : 3 + r() * 8), z);
      k.push(r() * 30);
    }
    flyG.setAttribute('position', new Float32BufferAttribute(p, 3));
    flyG.setAttribute('aP', new Float32BufferAttribute(k, 1));
  }
  const flies = new Points(flyG, keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uTime: time },
    vertexShader: `attribute float aP; uniform float uTime; varying float vK, vG; void main(){
      vec3 q = position + vec3(sin(uTime * .5 + aP), sin(uTime * .8 + aP * 2.) * .4, cos(uTime * .43 + aP * 1.3)) * .9;
      vec4 v = viewMatrix * vec4(q, 1.); vK = pow(.5 + .5 * sin(uTime * 1.5 + aP * 4.), 3.) * smoothstep(1.2, 3., -v.z); vG = fract(aP * 3.7);
      gl_Position = projectionMatrix * v; gl_PointSize = clamp(projectionMatrix[1][1] * 95. / -v.z, 2., 26.); }`,
    fragmentShader: 'varying float vK, vG; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = ((1. - smoothstep(.2, .34, d)) * 1.6 + pow(max(0., 1. - d), 2.) * .55) * vK; gl_FragColor = vec4(mix(vec3(.8, 1.15, .32), vec3(1.15, .9, .3), step(.75, vG)) * a, 1.); }',
  })));
  flies.frustumCulled = false;
  scene.add(flies);
  const smokeG = keep(new BufferGeometry());
  {
    const [p, a]: [number[], number[]] = [[], []];
    puffs.forEach((q, i) => { for (let k = 0; k < 4; k += 1) { p.push(q.x, q.y, q.z); a.push(q.size, q.rise, i * 0.37 + k / 4); } });
    smokeG.setAttribute('position', new Float32BufferAttribute(p, 3));
    smokeG.setAttribute('aS', new Float32BufferAttribute(a, 3));
  }
  const smokeMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uTime: time, uC: { value: new Color() }, uA: { value: 0.4 }, uH: { value: 560 } },
    vertexShader: `attribute vec3 aS; uniform float uTime, uH; varying float vK, vS; void main(){ float k = fract(uTime * .22 + aS.z); vS = aS.z; vK = min(1., k * 6.) * (1. - k);
      vec3 q = position + vec3(sin(uTime * .9 + aS.z * 20.) * .1 * k + .3 * k * k, k * aS.y, cos(aS.z * 17.) * .12 * k) * (.5 + aS.x);
      vec4 v = viewMatrix * vec4(q, 1.); vK *= smoothstep(.8, 2.4, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = min(90., uH * .5 * projectionMatrix[1][1] * aS.x * (.35 + k) / -v.z); }`,
    fragmentShader: `uniform vec3 uC; uniform float uA; varying float vK, vS; void main(){ vec2 p = floor(gl_PointCoord * 14.) / 14. - .47; float n = fract(sin(dot(p + vS, vec2(12.9, 78.2))) * 43758.5); float a = (1. - smoothstep(.2, .5, length(p) + n * .09)) * vK * uA; if (a < .01) discard; gl_FragColor = vec4(uC, a); }`,
  }));
  const smoke = new Points(smokeG, smokeMat);
  smoke.frustumCulled = false;
  scene.add(smoke);

  // ── 動物：貓頭鷹館長、三隻松鼠、蝸牛、蝴蝶 ──
  const fur = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#1c1410') }));
  const animal = (L: Loft, parent: Object3D = scene) => { const m = new Mesh(keep(L.build()), fur); m.userData.moves = true; m.receiveShadow = true; parent.add(m); return m; };
  const bird = owl();
  const owlBody = animal(bird.body);
  owlBody.position.set(OWL.x, OWL.y, OWL.z + 0.2);
  const owlHead = animal(bird.head, owlBody);
  owlHead.position.set(0, 0.74, 0.03);
  const lid = animal(bird.lid, owlHead);
  const sq = new Loft();
  squirrel(sq);
  const sqG = keep(sq.build());
  const post = toWorld(AT.look + 1.6, -halfWidth(AT.look));
  const nuts = [{ x: 3.4, z: 25.8, y: 0, ry: 2.2, k: 1.25 }, { x: post.x, z: post.z, y: TOP + 1, ry: 1.9, k: 1.1 }, { x: -1.1, z: 12.6, y: 0, ry: 1.2, k: 1.2 }].map((q) => {
    const m = new Mesh(sqG, fur);
    const y = q.y || meshAt(q.x, q.z);
    m.position.set(q.x, y, q.z);
    m.scale.setScalar(q.k);
    m.userData.moves = true;
    scene.add(m);
    return { m, ry: q.ry, y };
  });
  const sn = new Loft();
  snail(sn);
  const slow = animal(sn);
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, 0.07, 0.13, 0, 0.12, 0.11, 0, -0.03, 0, 0, 0.07, 0.11, 0, -0.03, 0, 0, -0.05, 0, 0, -0.01, 0.1, 0, -0.03, 0.07, 0, -0.13], 3));
  wing.computeVertexNormals();
  const HOMES = [[6.9, 13.4], [1, 20], [9, 22], [-1, 15], [11, 17], [-12, 12], [4, 27], [-9, 24], [6, 11]] as const;
  const flutter = new InstancedMesh(wing, keep(new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide })), HOMES.length * 2);
  flutter.frustumCulled = false;
  for (let i = 0; i < HOMES.length * 2; i += 1) flutter.setColorAt(i, c.set(['#f7a8bc', '#8fc6ee', '#ffd86a', '#ffffff', '#c9a6ee'][Math.floor(i / 2) % 5]!));
  scene.add(flutter);
  keep(flutter);

  // ── 每一幀 ──
  const m4 = new Matrix4();
  const base = new Matrix4();
  const tip = new Vector3();
  let begin = 0;
  let started = false;
  let last = 0;
  let aboard = false;
  const pose = (d: number, half: number) => { const q = poseOn(TRACK, d, half, 1); dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.ry, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); return q; };
  const moleRide: Ride = {
    emoji: '🚂',
    title: { 'zh-TW': '搭鼴鼠列車', 'en-US': 'Ride the mole train' },
    board: { x: DOCK.x + 1.9, z: DOCK.z - 0.2, r: 4.2, up: 2.5 },
    ready: (now) => started && (now - begin) % CYCLE < STOP - 1,
    seat(now) {
      aboard = true;
      const car = cars[2]!;
      const q = pose(STATION + trainAt(started ? now - begin : 0).d + car.at, car.half);
      tip.set(...RIDER).applyMatrix4(m4.makeRotationX(q.rx)).applyMatrix4(dummy.matrix);
      return { x: tip.x, y: tip.y, z: tip.z, heading: Math.PI - q.ry };
    },
    view: { dist: 2.35, up: 1.02, aim: 0.7 },
  };
  return {
    seats,
    shops,
    rides: [moleRide],
    setNight(v) {
      const f = scene.fog as FogExp2;
      flow.set(v, f.color, f.density);
      far(v);
      mist.set(v ? '#4a8494' : '#e6f4d4', v ? '#20505e' : '#a9cfac', v ? 0.2 : 0.3);
      shafts.set(v ? '#7fb4d8' : '#fff0b4', v ? 0.055 : 0.3);
      if (v) glow.color.setRGB(2.1, 1.7, 1.1); else glow.color.set('#cfe0c0');
      if (v) glass.color.setRGB(3.5, 2.5, 1.5); else glass.color.set('#fff4e0');
      if (v) cosy.color.setRGB(3.2, 2.3, 1.4); else cosy.color.setRGB(2, 1.65, 1.15);
      if (v) pane.color.setRGB(0.34, 0.62, 0.66); else pane.color.setRGB(1.25, 1.25, 1.1);
      if (v) eyes.color.setRGB(3.6, 3, 1.7); else eyes.color.setRGB(1.1, 1.15, 1);
      signMat.emissiveIntensity = v ? 0.36 : 0.08;
      painted.emissiveIntensity = v ? 1 : 0.3;
      carWood.emissiveIntensity = v ? 1 : 0;
      steel.emissive.set(v ? '#0c1a20' : '#000000');
      lit.value = v ? 1.5 : 0.12;
      up.value = v ? 1 : 0.1;
      room.amb.value = v ? 0.55 : 0.42;
      room.warm.value = v ? 1.05 : 1.15;
      room.day.value = v ? 0.06 : 0.62;
      halo.visible = v;
      flies.visible = v;
      flutter.visible = !v;
      smokeMat.uniforms.uC!.value.set(v ? '#8fa8b4' : '#f8faf0');
      smokeMat.uniforms.uA!.value = v ? 0.3 : 0.5;
    },
    update(now, me, _camera, night) {
      if (!started) { started = true; begin = now; last = now; }
      const dt = Math.min(0.05, now - last);
      last = now;
      swing.t = now;
      // 有人在橋上走，晃大一點
      const on = me.s > AT.br0 && me.s < AT.br1;
      swing.k += ((on ? 0.05 : 0.028) - swing.k) * (1 - Math.exp(-dt * 1.5));
      sway.value = swing.k;
      // 有人上車：最多再等 5 秒就開
      const stay = (now - begin) % CYCLE;
      if (aboard && stay < STOP - 5) begin -= STOP - 5 - stay;
      aboard = false;
      const tr = trainAt(now - begin);
      cars.forEach((q, i) => {
        const p = pose(STATION + tr.d + q.at, q.half);
        base.copy(dummy.matrix).multiply(m4.makeRotationX(p.rx)).multiply(m4.makeRotationZ(Math.sin(now * 3.1 + i) * 0.012 * tr.go));
        if (!i) base.multiply(m4.makeTranslation(0, Math.sin(now * (tr.go ? 13 : 2.6)) * 0.008, 0));
        for (const m of q.meshes) { m.matrix.copy(base); m.matrixWorldNeedsUpdate = true; }
        if (i === 2) { tip.set(LANTERN[0] * 0.9, LANTERN[1] + 0.35, -1.05).applyMatrix4(base); lantern.x = tip.x; lantern.y = tip.y; lantern.z = tip.z; }
      });
      keepers.forEach(({ person, at }) => person.update(at.x, at.y, at.z, Math.PI - at.ry, false, 0, now, dt));
      // 貓頭鷹：慢慢轉頭看著人，偶爾眨眼；白天瞇著眼
      const look = Math.atan2(me.x - OWL.x, Math.max(2, me.z - OWL.z));
      owlHead.rotation.y += (Math.max(-0.9, Math.min(0.9, look)) + 0.2 * Math.sin(now * 0.35) - owlHead.rotation.y) * (1 - Math.exp(-dt * 1.6));
      owlHead.rotation.z = 0.12 * Math.sin(now * 0.23);
      const shut = now % 5.3 < 0.18 ? 1 : night ? 0 : 0.52;
      lid.scale.set(1, Math.max(0.01, shut), 1);
      lid.position.y = 0.25 * (1 - shut);
      lid.visible = shut > 0;
      for (const [i, q] of nuts.entries()) {
        const u = (now * 0.5 + i * 1.7) % 4;
        q.m.rotation.set(u < 2.6 ? 0.05 + 0.05 * Math.sin(now * 17) : 0, q.ry + (u > 3 ? 0.5 * Math.sin(now * 2) : 0), 0);
        q.m.position.y = q.y + (u > 2.8 && u < 3 ? 0.06 : 0);
      }
      const crawl = (now * 0.011) % 2;
      const sx = 8.4 + (crawl < 1 ? crawl : 2 - crawl) * 3.4;
      slow.position.set(sx, meshAt(sx, 23.4) + 0.02, 23.4);
      slow.rotation.y = (crawl < 1 ? 1 : -1) * (Math.PI / 2);
      slow.scale.z = 1 + 0.06 * Math.sin(now * 2);
      if (night) return;
      HOMES.forEach(([hx, hz], i) => {
        const p = i * 2.3;
        const flap = 0.25 + Math.abs(Math.sin(now * 9 + p)) * 1.1;
        for (const s of [0, 1]) {
          dummy.position.set(hx + Math.sin(now * 0.33 + p) * 1.9, (i === 5 || i === 7 ? TOP + 1 : 0.9) + Math.sin(now * 0.9 + p) * 0.4 + Math.sin(now * 5 + p) * 0.05, hz + Math.cos(now * 0.41 + p * 1.7) * 1.7);
          dummy.rotation.set(0, now * 0.4 + p + (s ? Math.PI : 0), 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          base.copy(dummy.matrix).multiply(m4.makeRotationZ(flap)).multiply(m4.makeScale(1.25, 1.25, s ? -1.25 : 1.25));
          flutter.setMatrixAt(i * 2 + s, base);
        }
      });
      flutter.instanceMatrix.needsUpdate = true;
      smokeMat.uniforms.uH!.value = window.innerHeight * Math.min(2, window.devicePixelRatio || 1);
    },
  };
}

// 側面、高空：在圖書室裡就留在洞裡；爬樓梯的時候不鑽進樹幹
function keepClear(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const [mine, d] = [Math.hypot(me.x, me.z), Math.hypot(at.x, at.z) || 1];
  if (me.y < 1.2) {
    const w = 1 - smooth(4.4, 6.8, mine);
    // 從洞口看進來的那條線不用管
    const through = [MOUTH, BACK].some((q) => inArch(q, at.x, at.y + 0.4, at.z, -0.45));
    if (w > 0 && !through) {
      const lim = at.y - me.y > 5 ? 4.4 : 5.1;
      if (d > lim) { const k = 1 + (lim / d - 1) * w; at.x *= k; at.z *= k; }
      at.y += (Math.min(at.y, me.y + 6.4) - at.y) * w;
    }
  }
  if (me.s > AT.up0 + 1.5 && mine > 9.6 && d < 9.9) { at.x *= 9.9 / d; at.z *= 9.9 / d; }
}

const inRoom = (s: number) => smooth(AT.mouth - 1, AT.mouth + 2, s) * (1 - smooth(AT.back - 2, AT.back + 1, s));
export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [0, 4, 14],
  shadow: [42, 38],
  far: 190,
  farBlur: 0.35,
  sitRange: 3.9,
  start: 1.4,
  end: LENGTH - 0.9,
  margin: (s) => 0.45 + 0.15 * smooth(AT.west - 4, AT.west, s),
  stepY,
  lookUp: (s) => 0.75 * (1 - smooth(12, 21, s)) + 0.25 * inRoom(s),
  gaze: (s) => 1 + 3.5 * inRoom(s),
  lampColor: '#ffb469',
  nightDust: '#d8ff8a',
  dayDust: '#fffcc8',
  // 路人只會來回走；折返的兩頭（s=5.5、96）都不在座位前面
  visitors: { shirts: [3, 5, 1, 6], from: 5.5, span: 90.5, lat: 0.42 },
  leaves: ['#7dbb62', '#e6c85a', '#a8d67a', '#c98a4a'],
  drifting: (s) => (1 - 0.85 * inRoom(s)) * (1 - 0.6 * smooth(AT.up1, AT.br0, s)),
  beams: 0,
  confine: keepClear,
  build,
};
