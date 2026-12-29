// 苗栗舊山線：勝興老街（擂茶、粄條、麻糬、木雕）→ 穿過日式木造站房到月台 → 紅磚隧道 → 一出來龍騰斷橋就在眼前 → 油桐樹下 → 架在山谷上的觀景台。鐵道自行車從月台騎過隧道、騎上斷橋後面的鐵橋。
// 座位（跟 2D 同一組編號）：月台兩張長椅 0～3；擂茶店前兩張木桌 4～7；觀景台長椅 8、9；油桐樹下長椅 10、11。油桐花只在 4、5 月開。
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D, PlaneGeometry, Vector3, type Material,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import { blockTexture, brickTexture, washed } from '../brick';
import type { Plants } from '../build';
import type { Built, Kit, Mood, Ride, SeatSpot, ShopSpot, World } from '../engine';
import { Geo } from '../geo';
import { kawaraTexture } from '../machiya';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { layTrack, poseOn } from '../rail';
import { mountain } from '../sea';
import { steam } from '../snow';
import { cutout, gravelTexture, paint, woodTexture } from '../textures';
import { flowWater, type FlowPoint } from '../waterfall';
import {
  BIKE_COLORS, BIKE_SEATS, BLOOM, BULBS, DECK_SEAT, PIER_LIGHTS, PLATFORM_BENCHES, PLATFORM_BENCH_Z, Parts, SHOPS, TEA_LAT, TEA_TABLES, TUNG_SEAT, ballastTexture, bike, brokenBridge, butterfly, canopyTexture, cat, clothTexture, concreteTexture, crownPlants, egret, fallen, floors,
  flowerTexture, greenery, hillTexture, ironBridge, pedals, petalTexture, platform, shopAt, signTexture, slabTexture, station, street, trail, tunnel, windowTexture, type Smoke,
} from './miaoliBuild';
import {
  AXIS, IRON, LENGTH, PATH, RIVER, SP, STREET_X, TOWN_Y, TRACK, TRACK_Y, TUN, TUN_D, WATER_Y, bridgeAt, frameAt, groundAt, halfWidth, heightAt, meshAt, nearest, riverHalf, toWorld,
} from './miaoliPath';

const DAY: Mood = { sun: '#ffe2b0', sunI: 4, sky: '#d2e6fa', ground: '#98a07a', hemi: 2.5, fog: '#d2e4e0', fogD: 0.0056, top: '#5a9fd8', horizon: '#e6f1ea', exposure: 0.95, bloom: 0.4, fill: 0.9 };
const NIGHT: Mood = { sun: '#9ab0ff', sunI: 1.35, sky: '#5a74c4', ground: '#46485a', hemi: 1.7, fog: '#1b2a52', fogD: 0.0056, top: '#0a1334', horizon: '#37407a', exposure: 1.1, bloom: 0.8, fill: 0.22 };
// 太陽在觀景台後面：照亮斷橋朝我們的那一面
const SUN: [number, number, number] = [-0.3, 0.6, 0.66];

// ── 地面：洞口那兩排格子靠在一起，山才會直直切下去 ──
function ground(kit: Kit): void {
  const line = (from: number, to: number, a: number, b: number, extra: readonly number[] = []): number[] => {
    const out: number[] = [];
    for (let v = from; v < to; v += v < a || v >= b ? 2.6 : 1) if (extra.every((e) => Math.abs(e - v) > 0.35)) out.push(v);
    return [...out, to, ...extra].sort((p, q) => p - q);
  };
  const xs = line(-104, 124, -60, 62, [TUN.x0 - 0.02, TUN.x0 + 0.02, TUN.x1 - 0.02, TUN.x1 + 0.02]);
  const zs = line(-88, 84, -36, 50);
  const [nx, nz] = [xs.length, zs.length];
  const [pos, mix, tint, idx]: number[][] = [[], [], [], []];
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const n = nearest(x, z);
    const y = meshAt(x, z, n);
    pos!.push(x, y, z);
    // 1 是碎石路，0 是草地
    const track = TRACK.nearest(x, z);
    const hill = x > TUN.x0 && x < TUN.x1;
    const path = hill || y > heightAt(n.s) + 0.12 ? 0 : Math.min(1, Math.max(0, (halfWidth(n.s) + 0.15 + noise(x * 0.8, z * 0.8) * 0.5 - n.dist) / 0.9)) * (n.s > SP.deck ? 0.3 : 1);
    const rail = hill || (track.d > IRON.from && track.d < IRON.to) ? 0 : (1 - smooth(1.7, 2.7, track.dist)) * (1 - smooth(0.12, 0.5, y - TRACK_Y));
    const wet = 1 - smooth(WATER_Y + 0.1, WATER_Y + 0.9, y);
    const town = x > -50 && x < -34 && z > 5 && z < 48 ? 1 : 0;
    const m = Math.max(path, rail, wet, town);
    mix!.push(m);
    const k = (0.88 + noise(x * 0.17 + 4, z * 0.17) * 0.18 + noise(x * 0.8, z * 0.8 + 7) * 0.08) * (1 - 0.32 * wet) * (1 - 0.12 * m);
    tint!.push(k, k, k * 0.95);
    if (i + 1 >= nx || j + 1 >= nz) return;
    // 洞口的牆擋住的地方不用畫
    const seam = xs[i + 1]! - x < 0.05;
    if (seam && Math.abs(z - TUN.z) < 9.8 && Math.abs(zs[j + 1]! - TUN.z) < 9.8) return;
    const a = j * nx + i;
    idx!.push(a, a + nx + 1, a + 1, a, a + nx, a + nx + 1);
  }));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint!, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(mix!, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos!.length / 3) * 2), 2));
  g.setIndex(idx!);
  g.computeVertexNormals();
  kit.add(g, kit.groundMat(hillTexture(), gravelTexture()), false);
}

// ── 鐵道自行車：三台一隊，月台 → 隧道 → 鐵橋上停下來看斷橋、原地轉身 → 騎回來。人在軌道上就停下來等 ──
// 兩台中間要留得比背後鏡頭遠（坐第一台的時候鏡頭才不會在第二台的棚子裡）
const GAP = 3.9;
const NOSE = 1.1;
const HOME = TRACK.nearest(-29.5, -3.7).d;
const STAY = { home: 18, bridge: 9, riding: 17 };
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function convoy() {
  const st = { d: HOME, dir: 1 as 1 | -1, v: 0, wait: 12, turn: 0, held: false, kept: 0 };
  return {
    st,
    // turn：0 車頭朝鐵橋、1 朝月台
    ready: () => st.held || (st.d < HOME + 0.1 && st.wait > 1.2 && st.turn < 0.02),
    step(dt: number, me: { x: number; z: number }, cam: { x: number; y: number; z: number }, aboard: boolean) {
      const home = st.d < HOME + 1;
      st.held = false;
      if (st.wait > 0) {
        if (aboard) st.wait = Math.min(st.wait, home ? 2.5 : STAY.riding);
        // 有人在月台上就等一下再開，免得剛走到車就跑了（最多多等 40 秒）
        else if (home && st.kept < 40 && Math.hypot(me.x + 29.5, me.z + 1.55) < 13) { st.kept += dt; st.wait = Math.max(st.wait, 2); }
        const to = home ? 0 : 1;
        // 停穩了先原地轉半圈
        st.turn += Math.sign(to - st.turn) * Math.min(Math.abs(to - st.turn), dt / 3.2);
        st.wait = Math.max(st.wait - dt, Math.abs(to - st.turn) > 0.001 ? 0.3 : -1);
        return;
      }
      const head = st.dir > 0 ? st.d + NOSE : st.d - GAP * 2 - NOSE;
      let gap = Infinity;
      const look = (x: number, z: number, room: number) => {
        const q = TRACK.nearest(x, z);
        if (q.dist > 1.35) return;
        const ahead = (q.d - head) * st.dir;
        if (ahead > -1) gap = Math.min(gap, Math.max(0, ahead - room));
      };
      if (!aboard && me.x > -24 && me.x < TUN.x0 + 1) {
        look(me.x, me.z, 1.3);
        if (gap < Infinity && cam.y < 3) look(cam.x, cam.z, 0.9);
      }
      const stop = st.dir > 0 ? IRON.stop - st.d : st.d - HOME;
      const want = Math.min(4.4, Math.sqrt(Math.max(0, 1.2 * stop)) + 0.05, Math.sqrt(4 * gap));
      st.v = want < st.v ? Math.max(want, st.v - 6 * dt) : Math.min(want, st.v + 1.1 * dt);
      st.d += st.dir * Math.min(st.v * dt, gap, Math.max(0, stop));
      if (gap < 0.02) st.v = 0;
      st.held = gap < 0.1;
      if (stop < 0.05) { st.kept = 0; st.wait = st.dir > 0 ? STAY.bridge : STAY.home; st.dir = st.dir > 0 ? -1 : 1; st.v = 0; }
    },
  };
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid, time, mobile } = kit;
  const r = seeded(1907);
  fallen.length = 0;
  ground(kit);
  const t = new Parts();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const flowers = new Geo();
  const smoke: Smoke[] = [];
  const slab = new Geo(0.5);
  street(t, plants, lampsAt, smoke, solid, r);
  station(t, lampsAt, plants, solid, r);
  floors(t, slab, r);
  platform(t, lampsAt, plants, solid, r);
  const outside = lampsAt.length;
  const tube = { brick: new Geo(0.5), stone: new Geo(0.42), floor: new Geo(0.5) };
  tunnel(t, tube, lampsAt, r);
  const inside = lampsAt.slice(outside);
  trail(t, lampsAt, solid, r);
  const ruin = new Parts();
  brokenBridge(ruin, r);
  crownPlants(plants, r);
  const iron = new Parts();
  ironBridge(iron, lampsAt, r);
  greenery(plants, flowers, r, mobile);
  // 溪裡的石頭
  const rocks: { x: number; z: number; r: number }[] = [];
  for (let i = 0; i < 70; i += 1) {
    const q = RIVER.at(62 + r() * 92);
    const lat = (r() < 0.5 ? -1 : 1) * (0.6 + r() * 2.4);
    const [x, z, k] = [q.x - q.tz * lat, q.z + q.tx * lat, 0.22 + r() ** 2 * 0.7];
    ruin.at(x, WATER_Y - 0.25, z, r() * 3);
    ruin.stone.cyl(0, 0, 0, k, k * 0.62, 0.2 + k * 0.5, 7, ['#a8a294', '#968f80', '#b8b2a4'][i % 3]!, 0.7, '#c4beb0');
    rocks.push({ x, z, r: k });
  }

  // ── 鐵軌 ──
  const track = { stone: new Geo(0.8), wood: new Geo(1.2), steel: new Geo() };
  const lay = { gauge: 0.98, tie: 1.95, gap: 0.6, bed: 1.38, seed: 1907 };
  layTrack(track, TRACK, { ...lay, from: 14, to: TUN_D[0] });
  layTrack(track, TRACK, { ...lay, from: TUN_D[1], to: IRON.from - 1.2 });
  layTrack(track, TRACK, { ...lay, from: IRON.from - 1.2, to: IRON.to + 1.2, bed: 0, tie: 2.1 });
  layTrack(track, TRACK, { ...lay, from: IRON.to + 1.2 });
  const under = new Geo();
  layTrack({ stone: under, wood: under, steel: under }, TRACK, { ...lay, from: TUN_D[0], to: TUN_D[1], tones: { tie: ['#4a3a2c', '#42342a'], rail: '#5a5048', top: '#a8a49c', stone: '#5c564e' } });

  // ── 遠山 ──
  const peaks = new Geo();
  const GREEN = ['#ffffff', '#eef8e6', '#dceed4', '#f4fbe8'];
  for (const [x, z, w, h, k, ry, sharp] of [
    [-20, -150, 40, 46, 1.5, 0.1, 1], [44, -160, 40, 58, 1.4, 0.4, 1.15], [104, -128, 42, 52, 1.4, 0.8, 1.1], [150, -58, 44, 60, 1.4, 1.5, 1.15], [158, 24, 44, 48, 1.5, 1.6, 1], [128, 104, 44, 54, 1.4, 2.3, 1.1],
    [54, 146, 42, 44, 1.6, 0.2, 1], [-30, 150, 44, 50, 1.5, 0.1, 1.1], [-104, 116, 42, 46, 1.5, 0.8, 1], [-150, 34, 42, 50, 1.5, 1.5, 1.1], [-146, -56, 44, 54, 1.5, 1.8, 1], [-90, -126, 42, 46, 1.5, 2.6, 1.1],
  ] as const) mountain(peaks, x, z, -10, w, h, k, ry, GREEN, Math.round(x * 3 + z + 900), sharp);
  add(peaks.build(), lambert(canopyTexture()), false, false);

  // ── 溪 ──
  const flow = (x: number, z: number): FlowPoint | null => {
    const q = RIVER.nearest(x, z);
    const e = q.dist - riverHalf(q.d);
    if (e > 1.9) return null;
    const p = RIVER.at(q.d);
    const v = 1.1 * (1 - 0.5 * smooth(-1.5, 1, e));
    let foam = 0.5 * smooth(-1, 0.5, e);
    for (const b of rocks) { const d = Math.hypot(x - b.x, z - b.z); if (d < b.r + 0.8) foam = Math.max(foam, 0.7 * (1 - smooth(b.r * 0.7, b.r + 0.8, d))); }
    return { y: WATER_Y, fx: p.tx * v, fz: p.tz * v, foam, deep: 1 - smooth(-2, 0.3, e) };
  };
  const water = flowWater(kit, [28, 76, -46, 52], mobile ? 0.8 : 0.62, flow);

  // ── 材質 ──
  const glow = { level: { value: 0 }, tone: { value: new Color('#ffcc90') } };
  const lit = { level: { value: 1 }, tone: { value: new Color('#ffae62') } };
  const [brickMap, blockMap, woodMap] = [brickTexture(), blockTexture(), woodTexture()];
  add(t.brick.build(), building(brickMap));
  add(t.stone.build(), building(blockMap));
  add(t.wood.build(), building(woodMap));
  add(t.plain.build(), building(null));
  add(t.roof.build(), building(kawaraTexture()));
  add(t.concrete.build(), building(concreteTexture()));
  add(slab.build(), lambert(slabTexture()), false);
  add(ruin.brick.build(), washed(lambert(brickMap), PIER_LIGHTS, glow, 'ruin'));
  add(ruin.stone.build(), washed(lambert(blockMap), PIER_LIGHTS, glow, 'ruin'));
  add(iron.plain.build(), building(null));
  add(iron.wood.build(), building(woodMap));
  add(iron.concrete.build(), building(concreteTexture()));
  add(iron.lamp.build(), kit.lampMat, false, false);
  add(track.stone.build(), lambert(ballastTexture()), false);
  add(track.wood.build(), lambert(woodMap), false);
  const steel = keep(new MeshLambertMaterial({ vertexColors: true }));
  add(track.steel.build(), steel, false);
  add(under.build(), steel, false);
  // 隧道：洞壁自己擋光，不然太陽和月亮會穿過山照進來；燈一直開著
  const bulbs = BULBS.map((b) => ({ x: b.x, y: b.y - 0.35, z: b.z - 0.5, r: 5.4, k: 0.95 }));
  add(tube.brick.build(), washed(lambert(brickMap, { side: DoubleSide }), bulbs, lit, 'tube'));
  add(tube.stone.build(), washed(lambert(blockMap, { side: DoubleSide }), bulbs, lit, 'tube'));
  add(tube.floor.build(), washed(lambert(concreteTexture()), bulbs, lit, 'tube'), false);
  kit.addPlants(plants);
  if (!flowers.empty) add(flowers.build(), kit.leafy(flowerTexture(), 0.031), false);
  add(t.lamp.build(), kit.lampMat, false, false);
  const red = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.red.build(), red, false, false);
  const cosy = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.inside.build(), cosy, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  const [glassDay, glassNight] = [keep(windowTexture(false)), keep(windowTexture(true))];
  const glass = keep(new MeshBasicMaterial({ map: glassDay }));
  add(t.glass.build(), glass, false, false);
  // 布簾、花布棚：下緣隨風飄
  const cloths = clothTexture();
  const clothMat = lambert(cloths, { side: DoubleSide, emissive: new Color('#ffffff'), emissiveMap: cloths });
  add(t.cloth.build(), thin(clothMat, 'noren', (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float cw = (1. - uv.y) * (sin(uTime * 1.5 + position.z * 1.9 + position.x) + .5 * sin(uTime * 2.7 + position.z * 3.1)); transformed.x += cw * .06; transformed.y += abs(cw) * .008; }`);
  }), true);

  // ── 落花 ──
  const flat = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const dummy = new Object3D();
  if (fallen.length) {
    const petals = new InstancedMesh(flat, keep(new MeshLambertMaterial({ map: keep(petalTexture()), alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveIntensity: 0.08 })), fallen.length);
    fallen.forEach((q, i) => { dummy.position.set(q.x, q.y + 0.03 + (i % 5) * 0.003, q.z); dummy.rotation.set(0, i * 2.4, 0); dummy.scale.setScalar(q.k); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix); });
    petals.receiveShadow = true;
    petals.frustumCulled = false;
    scene.add(petals);
    keep(petals);
  }

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, a.z - b.z);
  // 月台：看著鐵軌一路鑽進紅磚隧道
  PLATFORM_BENCHES.forEach((x, i) => [-0.6, 0.6].forEach((dx, k) => seats.push({ index: i * 2 + k, x: x + dx, y: TOWN_Y + 0.475, z: PLATFORM_BENCH_Z, face: Math.PI, view: { yaw: 0.98, dist: 4.7, up: 1.55, aim: 1.15 } })));
  // 擂茶店前的木桌：看得到整條老街和街尾的站房
  TEA_TABLES.forEach((s, i) => [1, -1].forEach((e, k) => seats.push({ index: 4 + i * 2 + k, x: STREET_X + TEA_LAT, y: TOWN_Y + 0.455, z: 36 - s + e * 1.08, face: e > 0 ? Math.PI : 0, view: { yaw: i ? 0.27 : 0.2, dist: 4.1, up: 1.45, aim: 1.35 } })));
  // 觀景台：斷橋、山谷，後面是鐵橋
  {
    const q = toWorld(DECK_SEAT.s, DECK_SEAT.lat);
    const f = frameAt(DECK_SEAT.s);
    [-0.6, 0.6].forEach((e, k) => { const at = { x: q.x - f.tz * e, z: q.z + f.tx * e }; seats.push({ index: 8 + k, ...at, y: heightAt(DECK_SEAT.s) + 0.475, face: Math.atan2(f.tx, f.tz), view: { yaw: yawTo(q, bridgeAt(0.5, 0)), dist: 4.9, up: 1.75, aim: 1.95 } }); });
  }
  // 油桐樹下：隔著山谷看斷橋
  {
    const q = toWorld(TUNG_SEAT.s, TUNG_SEAT.lat);
    const f = frameAt(TUNG_SEAT.s);
    [-0.6, 0.6].forEach((e, k) => { seats.push({ index: 10 + k, x: q.x + f.tx * e, z: q.z + f.tz * e, y: heightAt(TUNG_SEAT.s) + 0.475, face: Math.atan2(f.tz, -f.tx), view: { yaw: yawTo(q, AXIS), dist: 4.6, up: 1.5, aim: 1.5 } }); });
  }

  // ── 店：0 擂茶、1 粄條、2 麻糬 ──
  const shops: ShopSpot[] = [];
  const keepers: { person: ReturnType<typeof makePerson>; x: number; z: number; heading: number }[] = [];
  (['tea', 'banTiao', 'mochi'] as const).forEach((kind, i) => {
    const h = SHOPS.find((v) => v.kind === kind)!;
    const q = shopAt(h);
    shops.push({ shop: i, x: STREET_X + h.side * 2, z: q.z, r: 2.7, badge: { x: STREET_X + h.side * (h.out - 1.15), z: q.z }, up: 3.7 });
    // 檯子後面的老闆
    const person = makePerson(lookColors([1, 3, 0][i]!, [2, 4, 0][i]!, { body: i === 1 ? 0 : 1, acc: [2, 0, 4][i]! }), 80 + i);
    scene.add(person.group);
    keep(person);
    const local = [-0.35, 0.35, -0.2][i]!;
    keepers.push({ person, x: q.x + h.side * 1.15, z: q.z - h.side * local, heading: h.side < 0 ? Math.PI / 2 : -Math.PI / 2 });
  });

  // ── 鐵道自行車 ──
  const metal = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#1c2026') }));
  const beamOn = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const soft = keep(new CanvasTexture(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const d = Math.min(1, Math.hypot(x - 15.5, y - 15.5) / 16); px(c, `rgba(255,255,255,${((1 - d) ** 1.6).toFixed(3)})`, x, y); }
  }, 1)));
  const shade = keep(new MeshBasicMaterial({ map: soft, color: '#000000', transparent: true, opacity: 0.55, depthWrite: false }));
  const crank = new Geo();
  pedals(crank);
  const crankGeo = keep(crank.build());
  const bikes = BIKE_COLORS.map((color) => {
    const p = new Parts();
    bike(p, color);
    const g = new Group();
    const put = (geo: BufferGeometry, m: Material) => { const mesh = new Mesh(keep(geo), m); mesh.receiveShadow = m === metal; mesh.castShadow = m === metal; mesh.userData.moves = true; g.add(mesh); return mesh; };
    put(p.plain.build(), metal); put(p.wood.build(), metal); put(p.lamp.build(), beamOn);
    const cranks = BIKE_SEATS.map((v) => { const m = new Mesh(crankGeo, metal); m.position.set(v[0], 0.58, 0.42); m.userData.moves = true; g.add(m); return m; });
    const dark = new Mesh(flat, shade);
    dark.scale.set(2.3, 1, 3);
    dark.position.y = -0.09;
    dark.userData.moves = true;
    g.add(dark);
    scene.add(g);
    return { g, cranks };
  });
  // 車頭燈照在鐵軌上的光
  const ray = new Mesh(flat, keep(new MeshBasicMaterial({ map: soft, color: '#ffdf9a', transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false })));
  ray.scale.set(2.8, 1, 7);
  ray.userData.moves = true;
  scene.add(ray);
  const line = convoy();
  // 後面兩台的乘客；第一台留給自己
  const riders = ([[1, 0], [1, 1], [2, 0]] as const).slice(0, mobile ? 1 : 3).map(([b, k], i) => {
    const person = makePerson(lookColors((i * 2 + 2) % 5, (i * 3 + 1) % 6, { body: i % 2, acc: [3, 1, 0][i]! }), 60 + i);
    scene.add(person.group);
    keep(person);
    return { person, b, k };
  });
  // 每一格只往前走一次：坐在車上的時候，引擎會先問座位在哪，再叫 update
  const was = { now: -1, me: { x: 0, z: 0 }, cam: { x: 0, y: 9, z: 0 }, aboard: false, riding: false };
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    line.step(dt, was.me, was.cam, was.aboard);
  };
  const bikeAt = (k: number) => {
    const q = poseOn(TRACK, line.st.d - k * GAP, 0.74, 1);
    const u = line.st.turn;
    return { ...q, ry: q.ry - Math.PI * u * u * (3 - 2 * u) };
  };
  const spot = new Vector3();
  const up = new Vector3(0, 1, 0);
  const seatOf = (q: { x: number; y: number; z: number; ry: number }, v: readonly [number, number, number]) => { spot.set(...v).applyAxisAngle(up, q.ry); return spot.set(spot.x + q.x, spot.y + q.y, spot.z + q.z); };
  // 出了隧道、在鐵橋上：頭慢慢轉過去看斷橋
  const watching = bridgeAt(0, 0);
  const bikeRide: Ride = {
    emoji: '🚲',
    title: { 'zh-TW': '騎鐵道自行車', 'en-US': 'Ride the Rail Bike' },
    board: { x: -29.5, z: -1.55, get r() { return line.st.held ? 60 : 2.5; }, up: 2.1 },
    ready: () => line.ready(),
    seat(now) {
      was.aboard = was.riding = true;
      drive(now);
      const q = bikeAt(0);
      const p = seatOf(q, BIKE_SEATS[0]!);
      const { d, turn } = line.st;
      const ahead = Math.PI - q.ry;
      const go = smooth(TUN_D[1] - 1, TUN_D[1] + 7, d) * 0.8;
      const back = smooth(IRON.from - 4, IRON.from + 14, d);
      const w = go + (back - go) * turn;
      const side = Math.max(-1.15, Math.min(1.15, norm(yawTo(p, watching) - ahead)));
      return { x: p.x, y: p.y, z: p.z, heading: norm(ahead + side * w) };
    },
    view: { dist: 3.1, up: 1.1, aim: 0.85 },
  };
  const hull = Array.from({ length: 6 }, () => { const c = { x: 999, z: 0, r: 0.95 }; solid.push(c); return c; });

  // ── 白鷺鷥、蝴蝶 ──
  const flapping = (speed: number, high: number, key: string) => {
    const m = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: new Color('#ffffff'), emissiveIntensity: 0.12 }));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.y += abs(position.x) * ${high.toFixed(2)} * sin(uTime * ${speed.toFixed(1)} + instanceMatrix[3].x * .3);`);
    };
    m.customProgramCacheKey = () => `flap-${key}`;
    return m;
  };
  const birds = new InstancedMesh(keep(egret().build()), flapping(5.2, 0.55, 'egret'), 6);
  const flies = new InstancedMesh(keep(butterfly().build()), flapping(13, 1.4, 'fly'), mobile ? 5 : 9);
  for (let i = 0; i < flies.count; i += 1) flies.setColorAt(i, new Color(['#ffffff', '#ffe27a', '#8ac4ff', '#ffb45a'][i % 4]));
  for (const m of [birds, flies]) { m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(m); keep(m); }

  // ── 貓 ──
  const catMat = building(null);
  for (const [x, y, z, ry, coat] of [
    [STREET_X - 3.3, TOWN_Y, 19.4, 0.9, ['#e8a04a', '#c97a2c', '#fff2dc']], [-37.6, TOWN_Y, 1.9, 2.6, ['#f6f1e8', '#3a3430', '#ffffff']],
  ] as const) { const g = new Geo(); g.at(x, y, z, ry); cat(g, coat); add(g.build(), catMat); }

  // ── 熱氣、晚上地上的光 ──
  const steamy = steam(kit, smoke, mobile ? 5 : 8, 24);
  const outdoors = lampsAt.filter((l) => !inside.includes(l));
  const spillMat = keep(new MeshBasicMaterial({ map: soft, color: '#ffa050', transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false }));
  const spills = new InstancedMesh(flat, spillMat, outdoors.length);
  outdoors.forEach((l, i) => {
    const n = nearest(l.x, l.z);
    const paved = (Math.abs(l.x - STREET_X) < 9 && l.z > 7 && l.z < 48) || (l.x < -24 && l.z < 8);
    const y = l.y > 1.2 && l.x > 20 && l.z < 0 ? l.y - 1.05 : paved ? TOWN_Y : n.dist < halfWidth(n.s) + 0.3 ? heightAt(n.s) : meshAt(l.x, l.z, n);
    dummy.position.set(l.x, y + 0.035, l.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(2.4 + l.r * 1.6);
    dummy.updateMatrix();
    spills.setMatrixAt(i, dummy.matrix);
  });
  scene.add(spills);
  keep(spills);

  // ── 雲 ──
  const cloudTex = keep(cutout(paint(96, 32, (c, q) => {
    for (let k = 0; k < 26; k += 1) { const [x, w] = [14 + q() * 68, 7 + q() * 10]; const y = 25 - Math.sin(((x - 6) / 84) * Math.PI) * 13 * q(); for (let i = -w; i < w; i += 1) { const h = Math.sqrt(1 - (i / w) ** 2) * w * 0.52; px(c, '#ffffff', Math.round(x + i), Math.round(y - h), 1, Math.round(h)); } }
    for (let x = 0; x < 96; x += 1) { const d = c.getImageData(x, 0, 1, 32).data; for (let y = 31; y > 0; y -= 1) if (d[y * 4 + 3]) { px(c, '#dfe8f0', x, y - 2, 1, 3); break; } }
  }, 9)));
  cloudTex.magFilter = NearestFilter;
  const cloudMat = keep(new MeshBasicMaterial({ map: cloudTex, alphaTest: 0.5, fog: false }));
  const cloudGeo = keep(new PlaneGeometry(1, 0.34));
  const clouds = Array.from({ length: 11 }, (_, i) => { const m = new Mesh(cloudGeo, cloudMat); const k = 46 + r() * 46; m.scale.set(k, k, 1); scene.add(m); return { m, a: (i / 11) * Math.PI * 2 + r() * 0.3, h: 78 + r() * 62 }; });

  const everything = [...lampsAt];
  let last = 0;
  const next = new Vector3();
  const birdAt = (i: number, q: number, out: Vector3) => {
    const a = q * (0.16 + (i % 3) * 0.014) + i * 0.42;
    const c = bridgeAt(-2 + (i % 2) * 3, -6 + (i > 3 ? 14 : 0));
    return out.set(c.x + Math.cos(a) * (17 + i * 1.6), -1.5 + i * 1.1 + Math.sin(q * 0.3 + i * 2) * 1.2, c.z + Math.sin(a) * (15 + i * 1.3));
  };
  return {
    seats,
    shops,
    rides: [bikeRide],
    setNight(v) {
      water.setNight(v);
      glow.level.value = v ? 1.3 : 0;
      lit.level.value = v ? 1.15 : 1;
      glass.map = v ? glassNight : glassDay;
      if (v) glass.color.setRGB(1.3, 0.98, 0.62); else glass.color.set('#ffffff');
      if (v) cosy.color.setRGB(1.12, 0.84, 0.54); else cosy.color.set('#a89f8e');
      if (v) red.color.setRGB(2.6, 2.2, 1.8); else red.color.setRGB(0.95, 0.9, 0.85);
      signMat.emissiveIntensity = v ? 0.55 : 0.06;
      clothMat.emissiveIntensity = v ? 0.22 : 0.03;
      if (v) beamOn.color.setRGB(4.4, 3.8, 2.6); else beamOn.color.setRGB(1.5, 1.4, 1.1);
      steamy.material.color.set(v ? '#ffdcb4' : '#ffffff');
      steamy.material.opacity = v ? 0.3 : 0.42;
      spills.visible = v;
      birds.visible = flies.visible = !v;
      for (const c of clouds) c.m.visible = !v;
      // 白天只有隧道裡的燈亮著
      lampsAt.length = 0;
      lampsAt.push(...(v ? everything : inside));
    },
    update(now, me, camera, night) {
      const dt = last ? Math.min(0.05, Math.max(0, now - last)) : 0;
      last = now;
      water.update();

      // ── 自行車 ──
      Object.assign(was.me, { x: me.x, z: me.z });
      Object.assign(was.cam, { x: camera.position.x, y: camera.position.y, z: camera.position.z });
      if (!was.riding) was.aboard = false;
      drive(now);
      const aboard = was.riding;
      was.riding = false;
      const { d, dir, v } = line.st;
      // 進隧道就暗下來
      const mid = d - GAP;
      metal.color.setScalar(1 - 0.45 * smooth(TUN_D[0], TUN_D[0] + 4, mid) * (1 - smooth(TUN_D[1] - 4, TUN_D[1], mid)));
      bikes.forEach((b, k) => {
        const q = bikeAt(k);
        b.g.position.set(q.x, q.y + Math.sin(now * 15 + k) * 0.004 * Math.min(1, v), q.z);
        b.g.rotation.set(0, q.ry, Math.sin(now * 2.9 + k * 1.4) * 0.006 * Math.min(1, v));
        b.cranks.forEach((c, i) => { c.rotation.x = d * 1.5 * dir + i * 1.3; });
        for (const p of riders) if (p.b === k) { const at = seatOf(q, BIKE_SEATS[p.k]!); p.person.update(at.x, at.y, at.z, Math.PI - q.ry, false, 0, now, dt, true); }
      });
      {
        const q = bikeAt(dir > 0 ? 0 : 2);
        ray.position.set(q.x + Math.sin(q.ry) * 4, q.y + 0.04, q.z + Math.cos(q.ry) * 4);
        ray.rotation.y = q.ry;
        ray.visible = night;
      }
      // 空地上：人不會走進車子裡
      hull.forEach((c, k) => {
        const q = TRACK.at(d + 0.7 - k * 1.75);
        c.x = !aboard && q.x > -25 && q.x < TUN.x0 + 1.5 ? q.x : 999;
        c.z = q.z;
      });

      for (const p of keepers) if (Math.hypot(p.x - me.x, p.z - me.z) < 26) p.person.update(p.x, TOWN_Y + 0.62, p.z, p.heading + Math.sin(now * 0.4 + p.z) * 0.25, false, 0, now, dt);
      steamy.update(now, me, camera);
      if (night) return;
      for (let i = 0; i < birds.count; i += 1) {
        birdAt(i, now, dummy.position);
        birdAt(i, now + 0.1, next);
        dummy.rotation.set(0, 0, 0);
        dummy.lookAt(next);
        dummy.rotateZ(-0.22);
        dummy.scale.setScalar(Math.max(0.001, 1.3 * smooth(11, 16, dummy.position.distanceTo(camera.position))));
        dummy.updateMatrix();
        birds.setMatrixAt(i, dummy.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < flies.count; i += 1) {
        const s = [SP.out + 5, SP.tung - 4, SP.tung + 1, SP.tung + 6, SP.deck - 3, SP.ramp1 + 1, SP.out + 9, 21, SP.deck + 4][i]! + Math.sin(now * 0.21 + i * 1.7) * 1.8;
        const q = toWorld(s, (i % 2 ? 2.1 : -1.9) + Math.sin(now * 0.37 + i * 3) * 0.7);
        dummy.position.set(q.x, heightAt(s) + 1 + Math.sin(now * 1.7 + i * 2) * 0.22 + Math.sin(now * 0.5 + i) * 0.3, q.z);
        dummy.rotation.set(-0.25, now * 0.5 + i * 2 + Math.sin(now * 0.8 + i) * 1.5, 0);
        dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 3 ? 0.001 : 0.95);
        dummy.updateMatrix();
        flies.setMatrixAt(i, dummy.matrix);
      }
      flies.instanceMatrix.needsUpdate = true;
      for (const c of clouds) { const a = c.a + now * 0.0016; c.m.position.set(camera.position.x + Math.sin(a) * 270, c.h, camera.position.z + Math.cos(a) * 270); c.m.lookAt(camera.position.x, c.h * 0.7, camera.position.z); }
    },
  };
}

// 隧道裡：鏡頭留在洞裡，側面、高空改成順著隧道看
function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const inTube = (x: number, pad: number) => x > TUN.x0 - pad && x < TUN.x1 + pad;
  if (me.s > SP.ramp1 && me.s < SP.out + 14 && Math.abs(me.z - TUN.z) < TUN.half && (inTube(me.x, 0.6) || inTube(cam.x, 0.7))) {
    const far = Math.hypot(cam.x - me.x, cam.z - me.z);
    if (far < 1) return;
    const z = Math.min(1.3, Math.max(-4.7, cam.z));
    if (Math.abs(z - cam.z) > 0.6 && inTube(me.x, 0.6)) {
      const want = Math.min(5, far);
      cam.x = me.x - Math.sqrt(Math.max(0, want * want - (z - me.z) ** 2));
    }
    cam.z = z;
    const k = (z - TUN.z) / TUN.half;
    cam.y = Math.min(cam.y, TUN.spring + (TUN.top - TUN.spring) * Math.sqrt(Math.max(0, 1 - k * k)) - 0.5);
    return;
  }
  // 旁邊是山坡：側面視角靠近一點，不要被山坡墊得高高的往下看
  if (me.s > SP.out && me.s < SP.deck + 4) {
    const g = groundAt(cam.x, cam.z);
    if (g > me.y + 1.6 && cam.y < g + 0.85) {
      const [dx, dz] = [cam.x - me.x, cam.z - me.z];
      let k = 1;
      while (k > 0.56 && groundAt(me.x + dx * k, me.z + dz * k) > me.y + 1.6) k -= 0.05;
      cam.x = me.x + dx * k;
      cam.z = me.z + dz * k;
      cam.y = Math.max(groundAt(cam.x, cam.z) + 0.8, me.y + 2.4);
    }
    return;
  }
  // 站房中間的通道：不要鑽進天花板（高空視角會看穿屋頂，不用管）
  if (Math.abs(cam.x - STREET_X) < 3 && cam.z > 7 && cam.z < 15 && cam.y < TOWN_Y + 4.2) cam.y = Math.min(cam.y, TOWN_Y + 2.72);
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [6, 0, 4],
  shadow: [66, 46],
  far: 420,
  farBlur: 0.5,
  start: 1.4,
  end: LENGTH - 0.75,
  margin: (s) => (s < 22 ? 0.55 : 0.45),
  tunnel: { from: SP.in + 1, to: SP.out - 5 },
  walled: { from: -9, to: 30.5 },
  confine,
  lookUp: (s) => 0.45 * (1 - smooth(14, 21, s)) + 0.95 * smooth(SP.deck - 4, SP.deck + 2, s),
  lampColor: '#ffb468',
  bounce: '#ffb070',
  dayLamps: 0.8,
  nightDust: '#d8f08a',
  visitors: { shirts: [2, 5, 1, 4], from: 3, span: 84, lat: 0.85 },
  leaves: BLOOM ? ['#ffffff', '#fbf8ea', '#ffffff'] : ['#8fb45e', '#b4c870', '#78a052'],
  drifting: (s) => (s > SP.in - 2 && s < SP.out ? 0 : s < 40 ? 0.35 : 1) * (1 - 0.6 * smooth(SP.deck, SP.deck + 4, s)),
  beams: 0,
  build,
};
