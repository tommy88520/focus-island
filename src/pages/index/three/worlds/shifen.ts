// 平溪十分：老街（鐵軌穿過街中間、彩色天燈、平溪線的小火車）→ 靜安吊橋跨過基隆河 → 林間步道 → 十分瀑布的觀瀑台。晚上天燈一盞一盞往上飄。
// 座位（跟 2D 同一組編號）：北邊店前的長椅 0、1；南邊步道的長椅 2、3；河邊的石階 6～8；觀瀑台的長椅 9～11。
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Material,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { px, seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Plants } from '../build';
import type { Built, Kit, Mood, Ride, SeatSpot, ShopSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { RAIL_TOP, layTrack, poseOn } from '../rail';
import { mountain } from '../sea';
import { lanterns } from '../skylantern';
import { steam } from '../snow';
import { cutout, paint, stoneTexture, woodTexture } from '../textures';
import { fallsRock, flowWater, waterfall, type FlowPoint } from '../waterfall';
import {
  CAR, CROSSINGS, LAUNCH_S, OPEN_SEAT, SEAT_ROWS, Town, ballastTexture, bench, brickTexture, bridge, broadleaf, buildStreet, canopyTexture, cat, catTail, coalCart, deck, greenery, hillTexture, lookout, openCar, peanutCart, poles, portal, railcar, riverRocks, riverSteps, signTexture,
  slabTexture, station, streetFloor, streetThings, strings, tileTexture, tinTexture, trailStones, tunnel, wallTexture, windowTexture, type Smoke,
} from './shifenBuild';
import { BRIDGE, DECK, DECK_Y, FALLS, FRONT, LENGTH, PATH, PORTAL, PORTAL2, REST, STEPS, STREET, TRACK, TRACK_Y, UPPER, WATER, halfWidth, heightAt, inTunnel, meshAt, nearest, onBridge, riverHalf, riverX, stepY, swing, toWorld } from './shifenPath';

const DAY: Mood = { sun: '#ffe0ae', sunI: 4.1, sky: '#d0e4fa', ground: '#93997c', hemi: 2.5, fog: '#cfe0de', fogD: 0.0062, top: '#5a9cd6', horizon: '#e4efe8', exposure: 0.96, bloom: 0.42, fill: 0.95 };
const NIGHT: Mood = { sun: '#8fa6ff', sunI: 1.1, sky: '#5a72c0', ground: '#4c4450', hemi: 1.75, fog: '#1b2850', fogD: 0.006, top: '#0a1232', horizon: '#3c3c72', exposure: 1.1, bloom: 0.8, fill: 0.22 };
// 太陽在後面偏右：照亮北邊的店面和瀑布，彩虹在對面
const SUN: [number, number, number] = [0.46, 0.64, 0.6];
const FALL = { ...FALLS, bottom: WATER, top: UPPER };

function ground(kit: Kit): void {
  const [X0, X1, Z0, Z1, S] = [-62, 84, 72, -128, 1.12];
  const [nx, nz] = [Math.round((X1 - X0) / S), Math.round((Z0 - Z1) / S)];
  const [pos, mix, tint, idx]: number[][] = [[], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    const n = nearest(x, z);
    const y = meshAt(x, z, n);
    pos!.push(x, y, z);
    // 1 是水泥、碎石（房子後面、車站、廣場），0 是草地
    const town = z > -20 && z < 54 ? 1 - smooth(10, 12.5, Math.abs(x) + noise(x * 0.5, z * 0.5)) : 0;
    const path = onBridge(n.s) ? 0 : Math.min(1, Math.max(0, (halfWidth(n.s) + 0.2 + noise(x * 0.8, z * 0.8) * 0.5 - n.dist) / 0.9));
    const track = TRACK.nearest(x, z);
    const wet = 1 - smooth(-4.6, -2.6, y);
    mix!.push(Math.max(town, path, wet, !inTunnel(track.d) && y < TRACK_Y + 1.2 ? 1 - smooth(2, 3.2, track.dist) : 0));
    const k = (0.88 + noise(x * 0.19 + 4, z * 0.19) * 0.17 + noise(x * 0.8, z * 0.8 + 7) * 0.08) * (1 - 0.35 * wet) * (1 - 0.3 * mix!.at(-1)!);
    tint!.push(k, k, k * 0.95);
    // 隧道洞口：地面挖開
    const hole = track.dist < 3 && inTunnel(track.d, -0.6) && Math.min(track.d - PORTAL, PORTAL2 - track.d) < 5.4 && y < TRACK_Y + 6.5;
    if (i < nx && j < nz && !hole) { const a = j * (nx + 1) + i; idx!.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint!, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(mix!, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos!.length / 3) * 2), 2));
  g.setIndex(idx!);
  g.computeVertexNormals();
  kit.add(g, kit.groundMat(hillTexture(), slabTexture()), false);
}

// ── 火車的時刻表：瀑布旁邊 → 隧道 → 老街停下來等人上車 → 開回瀑布。人在鐵軌上就停下來等 ──
const TRAIN_L = CAR.len * 3 + CAR.gap * 2;
const AT0 = TRACK.nearest(0, 20).d;
// 車頭（往隧道那一頭，敞車）停的地方：老街北邊；瀑布旁邊
const BOARD_S = 27.5;
const TOWN = AT0 + BOARD_S + CAR.len / 2;
const FAR = TRACK.LENGTH - 1.6;
const STAY = { town: 22, falls: 46, riding: 15 };
function trains() {
  const st = { d: FAR, dir: -1 as 1 | -1, v: 0, wait: 13, away: 0, bell: 0, held: false };
  return {
    st,
    // 停在老街、還來得及上車；人站在鐵軌上把車擋下來了，也可以直接上
    ready: () => st.held || (st.d < TOWN + 0.1 && st.wait > 1.5),
    step(dt: number, me: { x: number; z: number }, cam: { x: number; y: number; z: number }, aboard: boolean) {
      const inTown = st.d - TRAIN_L < AT0 + 44;
      st.held = false;
      if (st.wait > 0) {
        // 有人上車就早一點開；在瀑布那邊載著人不會停太久
        if (aboard) st.wait = Math.min(st.wait, inTown ? 5 : STAY.riding);
        st.wait -= dt;
        // 快開了：先閃燈，路人往兩邊讓
        const soon = st.wait < (inTown ? 4 : 1);
        st.bell = soon ? 1 : 0;
        st.away += ((inTown || soon ? 1 : 0) - st.away) * (1 - Math.exp(-dt * 1.6));
        return;
      }
      const head = st.dir > 0 ? st.d : st.d - TRAIN_L;
      // 前面有人（或鏡頭跟在人後面）：停在兩公尺外
      let gap = Infinity;
      const look = (x: number, z: number, room: number) => {
        const q = TRACK.nearest(x, z);
        if (q.dist > 1.66 || q.d > PORTAL) return;
        const ahead = (q.d - head) * st.dir;
        if (ahead > -1) gap = Math.min(gap, Math.max(0, ahead - room));
      };
      if (!aboard) {
        look(me.x, me.z, 2.2);
        if ((gap < Infinity || TRACK.nearest(me.x, me.z).dist < 1.66) && cam.y < 3.4) look(cam.x, cam.z, 1.3);
      }
      // 街上開很慢，出了街才加速；快到瀑布的時候慢慢滑進去
      const slow = 1 - smooth(AT0 + 44, AT0 + 60, st.d - TRAIN_L * (st.dir > 0 ? 1 : 0.4));
      const stop = st.dir < 0 ? st.d - TOWN : FAR - st.d;
      const want = Math.min(8.4 - 4.8 * slow, Math.sqrt(Math.max(0, 1.1 * stop)) + 0.05, Math.sqrt(4 * gap));
      st.v = want < st.v ? Math.max(want, st.v - 7 * dt) : Math.min(want, st.v + 1.1 * dt);
      st.d += st.dir * Math.min(st.v * dt, gap, Math.max(0, stop));
      if (gap < 0.02) st.v = 0;
      st.held = inTown && gap < 0.1;
      if (stop < 0.06) { st.dir = st.dir > 0 ? -1 : 1; st.wait = st.dir > 0 ? STAY.town : STAY.falls; st.v = 0; }
      const busy = st.d - TRAIN_L < AT0 + (st.dir < 0 ? 78 : 44);
      st.bell = busy ? 1 : 0;
      st.away += ((busy ? 1 : 0) - st.away) * (1 - Math.exp(-dt * 1.6));
    },
  };
}
// 鏡頭要躲開的火車（confine 用；坐在車上的時候不躲）
const rolling = { front: -999, back: -999 };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid, time, mobile } = kit;
  const r = seeded(1921);
  ground(kit);
  const t = new Town();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const smoke: Smoke[] = [];
  const floor = new Geo(0.5);
  const rocks = new Geo(0.5);
  const cliff = new Geo(1);

  // ── 老街 ──
  streetFloor(floor, r);
  buildStreet(t, r, lampsAt, smoke, plants);
  strings(t, lampsAt);
  poles(t);
  streetThings(t, plants, r, solid);
  station(t, lampsAt, plants, r);
  portal(t, PORTAL, -1);
  portal(t, PORTAL2, 1);
  const tube = new Geo();
  tunnel(t, tube);
  lookout(t, lampsAt);
  const track = { stone: new Geo(0.8), wood: new Geo(1.2), steel: new Geo() };
  const lay = { gauge: 0.98, tie: 1.95, gap: 0.6, bed: 1.38, seed: 1921 };
  layTrack(track, TRACK, { ...lay, to: PORTAL + 1.5 });
  layTrack(track, TRACK, { ...lay, from: PORTAL2 - 1.5 });
  // 隧道裡的鐵軌：暗暗的
  const under = new Geo();
  layTrack({ stone: under, wood: under, steel: under }, TRACK, { ...lay, from: PORTAL + 1.5, to: PORTAL2 - 1.5, tones: { tie: ['#3a2c22', '#33261e'], rail: '#4a4240', top: '#8a8684', stone: '#3c3835' } });

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  const sit = (x: number, y: number, z: number, yaw: number, first: number, spots: readonly number[], seatY: number, view: SeatSpot['view']) => {
    const face = Math.PI - yaw;
    t.at(x, y, z, face);
    spots.forEach((dx, i) => { const v = t.world(dx, seatY, 0.02); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
  };
  // 北邊：天燈店前面，看著老街往回亮過來
  sit(-2.5, 0, 20 - 26.4, 0.95, 0, [-0.45, 0.45], 0.48, { yaw: 0.34, dist: 3.7, up: 0.95, aim: 1.5 });
  bench(t);
  // 南邊：冰品店前面的空地，整條街和天空都在前面
  sit(2.3, 0, 20 - 8, -0.62, 2, [-0.45, 0.45], 0.48, { yaw: -0.44, dist: 4.5, up: 1.5, aim: 1.95 });
  bench(t);
  for (const [x, z] of [[-2.5, -6.4], [2.3, 12]] as const) solid.push({ x, z, r: 0.72 });
  // 觀瀑台：正對瀑布的一張長椅
  {
    const q = toWorld(LENGTH - 3.4, -2.1);
    sit(q.x, DECK_Y, q.z, 0, 9, [-1.2, 0, 1.2], 0.48, { yaw: 0.02, dist: 4.7, up: 1.75, aim: 1.75 });
    bench(t, 3.8);
    for (const dx of [-1.2, 0, 1.2]) solid.push({ x: q.x + dx, z: q.z, r: 0.62 });
  }
  // 吊橋旁的河邊石階：坐第二階，看著吊橋和上游的瀑布
  riverSteps(floor, r);
  [0, 1, 2].forEach((k) => {
    const z = STEPS.z0 + 1 + k * 1.15;
    const y = -STEPS.rise;
    sit(STEPS.x + STEPS.run * 1.45, y, z, 1.0, 6 + k, [0], 0.09, { yaw: 0.34, dist: 4.5, up: 1.75, aim: 1.15 });
    // 竹蓆坐墊
    t.wood.box(0, 0.03, 0, 0.5, 0.05, 0.46, { color: '#c9a86a', along: true });
  });

  // ── 吊橋、步道、觀瀑台 ──
  trailStones(floor, t.wood, r);
  const span = { wood: new Geo(1.4), steel: new Geo(), bulb: new Geo() };
  bridge(t, span, lampsAt, solid, r);
  { const q = toWorld(50.4, -4.6); t.at(q.x, heightAt(50), q.z, 0.75); coalCart(t); solid.push({ ...q, r: 1.35 }); }
  { const q = toWorld(REST.s, 2.7); const f = PATH.frameAt(REST.s); t.at(q.x, heightAt(REST.s) - 0.02, q.z, Math.atan2(f.tz, -f.tx)); peanutCart(t, lampsAt); solid.push({ ...q, r: 1.35 }); }
  // 「十分瀑布」木牌、路燈
  t.stand(REST.s + 5, 2.5, undefined, -0.3);
  for (const x of [-0.75, 0.75]) t.wood.box(x, 0.8, 0, 0.12, 1.9, 0.12, { color: '#5a3e24' });
  t.wood.box(0, 1.42, 0, 2.1, 0.56, 0.08, { color: '#8a6038', along: true });
  t.label('falls', 0, 1.42, 0.045, 2);
  for (const [s, lat] of [[43.5, -2.6], [55.5, -3.4], [BRIDGE.to + 3.4, 2.1], [BRIDGE.to + 13, 2.1], [REST.s - 3.6, 2.9], [REST.s + 8, 2.1]] as const) {
    const q = toWorld(s, lat);
    t.at(q.x, heightAt(s) - 0.03, q.z);
    t.wood.cyl(0, 0, 0, 0.07, 0.055, 2.3, 8, '#6a4a2c');
    t.wood.box(0.2, 2.2, 0, 0.5, 0.06, 0.06, { color: '#6a4a2c' });
    t.lamp.box(0.38, 1.95, 0, 0.19, 0.27, 0.19, { color: '#ffffff' });
    for (const y of [1.79, 2.11]) t.plain.box(0.38, y, 0, 0.25, 0.04, 0.25, { color: '#3a2a1c' });
    lampsAt.push({ x: q.x + 0.38, y: heightAt(s) + 1.9, z: q.z, r: 1.25 });
    solid.push({ ...q, r: 0.35 });
  }
  deck(t, plants, lampsAt, solid, r);

  // ── 河、瀑布、山 ──
  const boulders = riverRocks(rocks, r);
  fallsRock(cliff, FALL, 24, r);
  for (let i = 0; i < 16; i += 1) broadleaf(plants, FALLS.x + (r() - 0.5) * 46, FALLS.z - 24 - r() * 9, 5 + r() * 3, 2.4 + r(), r, UPPER + 0.2);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) broadleaf(plants, FALLS.x + s * (FALLS.half + 3.4 + r() * 7), FALLS.z - 1.5 - r() * 17, 4 + r() * 3, 1.9 + r(), r);
  greenery(plants, r, mobile);
  const river = (x: number, z: number): FlowPoint | null => {
    const rh = riverHalf(z);
    const e = Math.abs(x - riverX(z)) - rh;
    if (e > 2.4 || z < FALLS.z - 0.4) return null;
    // 往下游（+z）流，跟著河彎
    const bend = (riverX(z + 2) - riverX(z - 2)) / 4;
    const pool = smooth(72, 84, -z);
    const v = (1.25 - 0.8 * pool) * (1 - 0.5 * smooth(-3, 1, e));
    let foam = 0.62 * smooth(-1.7, 0.2, e) * (1 - 0.4 * pool);
    for (const b of boulders) { const q = Math.hypot(x - b.x, (z - b.z - 0.5 * b.r) * 0.75); if (q < b.r + 1.4) foam = Math.max(foam, 0.7 * (1 - smooth(b.r * 0.8, b.r + 1.3, q))); }
    return { y: WATER, fx: bend * v, fz: v, foam, deep: 1 - smooth(-4.5, 0.2, e) };
  };
  const water = flowWater(kit, [-4, 58, FALLS.z - 1, 60], mobile ? 0.9 : 0.7, river, FALL);
  const upper = flowWater(kit, [6, 50, -127, FALLS.z + 1.6], 1, (x, z) => (Math.abs(x - FALLS.x) < FALLS.half + 2 && z < FALLS.z - 3 ? { y: UPPER + 0.05, fx: 0, fz: 1.3, foam: 0.3 + 0.2 * noise(x * 0.4, z * 0.4), deep: 0.3 } : null));
  const falls = waterfall(kit, { ...FALL, out: 1.6, rainbow: { dx: 7, forward: 8, r: 12.5 } });

  const peaks = new Geo();
  const GREEN = ['#ffffff', '#eef8e6', '#dceed4', '#f4fbe8'];
  // 平溪的山：小小的、尖尖的一座接一座
  for (const [x, z, w, h, k, ry, sharp] of [
    [-34, -148, 30, 50, 1.1, 0.2, 1.25], [4, -176, 34, 62, 1.2, 0.5, 1.2], [44, -190, 40, 52, 1.5, 0.1, 1], [92, -160, 40, 58, 1.3, 0.7, 1.2], [-84, -110, 40, 56, 1.3, 0.3, 1.15], [-104, -44, 42, 50, 1.4, 1.2, 1], [-110, 34, 44, 56, 1.4, 1.6, 1.1],
    [-62, 124, 40, 44, 1.6, 0.4, 1], [8, 150, 44, 54, 1.5, 0.1, 1.15], [78, 128, 44, 46, 1.5, 2.6, 1], [128, 48, 46, 56, 1.4, 1.4, 1.15], [134, -56, 44, 50, 1.3, 1.7, 1.05],
  ] as const) mountain(peaks, x, z, -8, w, h, k, ry, GREEN, Math.round(x * 3 + z + 700), sharp);
  add(peaks.build(), lambert(canopyTexture()), false, false);

  // ── 材質 ──
  add(t.wall.build(), building(wallTexture()));
  add(t.tile.build(), building(tileTexture()));
  add(t.brick.build(), building(brickTexture()));
  add(t.tin.build(), building(tinTexture(), { side: DoubleSide }));
  const wood = woodTexture();
  add(t.wood.build(), building(wood));
  const stone = stoneTexture();
  add(t.stone.build(), building(stone));
  add(t.plain.build(), building(null));
  add(floor.build(), lambert(slabTexture()), false);
  add(rocks.build(), lambert(stoneTexture()), true);
  add(cliff.build(), lambert(stoneTexture()), false);
  add(track.stone.build(), lambert(ballastTexture()), false);
  add(track.wood.build(), lambert(woodTexture()), false);
  const steel = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#000000') }));
  add(track.steel.build(), steel, false);
  const tubeMat = keep(new MeshBasicMaterial({ vertexColors: true, map: brickTexture() }));
  add(tube.build(), tubeMat, false, false);
  add(under.build(), keep(new MeshBasicMaterial({ vertexColors: true })), false, false);
  kit.addPlants(plants);
  add(t.lamp.build(), kit.lampMat, false, false);
  // 店裡：自己有光
  const cosy = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.inside.build(), cosy, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  const [glassDay, glassNight] = [keep(windowTexture(false)), keep(windowTexture(true))];
  const glass = keep(new MeshBasicMaterial({ map: glassDay }));
  add(t.glass.build(), glass, false, false);

  // 吊橋：跟著同一個算法上下晃、左右輕輕擺
  const uK = { value: swing.k };
  const sway = (m: MeshLambertMaterial, key: string) => thin(m, key, (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uK = uK;
    sh.vertexShader = `uniform float uTime, uK;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float bu = clamp((position.x - ${BRIDGE.x0.toFixed(2)}) / ${(BRIDGE.x1 - BRIDGE.x0).toFixed(2)}, 0., 1.); float bs = sin(3.14159 * bu);
        transformed.y += bs * uK * (sin(uTime * 2.1 + bu * 5.) + .55 * sin(uTime * 3.3 - bu * 9.)); transformed.z += bs * uK * .7 * sin(uTime * 1.3 + bu * 2.); }`);
  });
  add(span.wood.build(), sway(lambert(woodTexture()), 'planks'));
  add(span.steel.build(), sway(keep(new MeshLambertMaterial({ vertexColors: true })), 'cables'));
  const bulbMat = keep(new MeshLambertMaterial({ color: '#f4e6c8', emissive: new Color('#ffb45e') }));
  add(span.bulb.build(), sway(bulbMat, 'bulbs'), false, false);

  // ── 天燈：掛著的、天上飄的、街上有人在放的 ──
  const sky = lanterns(kit, SUN);
  const hung = sky.batch(t.hung.length, !mobile);
  t.hung.forEach((h, i) => hung.put(i, h.m, { pair: Math.abs(Math.round(h.pair)), word: Math.abs(Math.round(h.word)), lit: h.lit, swing: h.swing }));
  hung.flush();
  sky.field({ count: mobile ? 170 : 320, center: [12, -46], near: 14, reach: 118, low: 8, high: 78, wind: [0.1, -0.12], scale: 1.5, day: 0.06 });
  // 瀑布上面也飄著一群
  sky.field({ count: mobile ? 26 : 50, center: [28, -104], near: 3, reach: 42, low: 13, high: 62, wind: [0.05, 0.05], scale: 1.8, day: 0.05 });
  const spots = (mobile ? LAUNCH_S.slice(1) : LAUNCH_S).map((s, j) => ({ x: 0, y: stepY(s), z: 20 - s, ry: j % 2 ? 0.12 : -0.1, period: 19 + j * 3, off: [2, 9, 5][j]!, aside: 2.35 }));
  const pads = sky.launches(spots);

  // ── 火車 ──
  const metal = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#20242c') }));
  const beamOn = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const tailOn = keep(new MeshBasicMaterial({ color: '#ff3a2a' }));
  const off = keep(new MeshBasicMaterial({ color: '#6a5a50' }));
  const soft = keep(new CanvasTexture(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const d = Math.min(1, Math.hypot(x - 15.5, y - 15.5) / 16); px(c, `rgba(255,255,255,${((1 - d) ** 1.6).toFixed(3)})`, x, y); }
  }, 1)));
  const shade = keep(new MeshBasicMaterial({ map: soft, color: '#000000', transparent: true, opacity: 0.6, depthWrite: false }));
  const flat = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  // 觀景敞車、中間那節、有駕駛座的那節
  const carGeo = (['open', 'mid', 'cab'] as const).map((kind) => {
    const p = new Town();
    const [lamp, tail] = [new Geo(), new Geo()];
    if (kind === 'open') openCar(p, lamp, tail); else railcar(p, kind === 'cab', lamp, tail);
    const cab = kind !== 'mid';
    return { plain: keep(p.plain.build()), glass: p.glass.empty ? null : keep(p.glass.build()), sign: kind === 'cab' ? keep(p.sign.build()) : null, lamp: cab ? keep(lamp.build()) : null, tail: cab ? keep(tail.build()) : null };
  });
  const cars = [0, 1, 2].map((k) => {
    const g = new Group();
    const q = carGeo[k]!;
    const put = (geo: BufferGeometry | null, m: Material) => { if (!geo) return null; const mesh = new Mesh(geo, m); mesh.receiveShadow = m === metal; mesh.userData.moves = true; g.add(mesh); return mesh; };
    put(q.plain, metal); put(q.glass, glass); put(q.sign, signMat);
    const [lamp, tail] = [put(q.lamp, beamOn), put(q.tail, tailOn)];
    const under = new Mesh(flat, shade);
    under.userData.moves = true;
    under.scale.set(3.7, 1, CAR.len + 1.6);
    under.position.y = -0.13;
    g.add(under);
    scene.add(g);
    return { g, lamp, tail };
  });
  // 車頭燈照在鐵軌上的光
  const ray = new Mesh(flat, keep(new MeshBasicMaterial({ map: soft, color: '#ffdf9a', transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false })));
  ray.scale.set(3.6, 1, 11);
  scene.add(ray);
  ray.userData.moves = true;
  const line = trains();
  // 敞車上的乘客
  const riders = (mobile ? [[-0.56, 0]] : [[-0.56, 0], [0.56, 4]] as const).map(([x, row], i) => {
    const person = makePerson(lookColors((i * 2 + 2) % 5, (i * 3 + 1) % 6, { body: i % 2, acc: i ? 1 : 3 }), 60 + i);
    scene.add(person.group);
    keep(person);
    return { person, at: new Vector3(x, OPEN_SEAT[1], SEAT_ROWS[row]) };
  });
  // 每一格只往前走一次：坐在車上的時候，引擎會先問座位在哪，再叫 update
  const was = { now: -1, me: { x: 0, z: 0 }, cam: { x: 0, y: 9, z: 0 }, aboard: false, riding: false };
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    line.step(dt, was.me, was.cam, was.aboard);
  };
  // 第 k 節車廂現在的位置
  const carAt = (k: number) => poseOn(TRACK, line.st.d - CAR.len / 2 - k * (CAR.len + CAR.gap), CAR.len * 0.31, k === 2 ? -1 : 1);
  const spot = new Vector3();
  const up = new Vector3(0, 1, 0);
  const seatOf = (q: { x: number; y: number; z: number; ry: number }, v: readonly [number, number, number]) => { spot.set(...v).applyAxisAngle(up, q.ry); return spot.set(spot.x + q.x, spot.y + q.y, spot.z + q.z); };
  const trainRide: Ride = {
    emoji: '🚃',
    title: { 'zh-TW': '搭平溪線小火車', 'en-US': 'Ride the Pingxi Line' },
    board: { x: 2.2, z: 20 - BOARD_S, get r() { return line.st.held ? 60 : 4.4; }, up: 1.9 },
    ready: () => line.ready(),
    seat(now) {
      was.aboard = was.riding = true;
      drive(now);
      const q = carAt(0);
      const p = seatOf(q, OPEN_SEAT);
      // 靠近瀑布的時候慢慢轉過去看
      return { x: p.x, y: p.y, z: p.z, heading: Math.PI - q.ry - 0.62 * smooth(FAR - 15, FAR - 3, line.st.d) };
    },
    view: { dist: 2.7, up: 1.2, aim: 0.85 },
  };
  const at20 = (s: number, x: number) => ({ x, z: 20 - s });
  const cart = toWorld(REST.s, 1.2);
  const cartAt = toWorld(REST.s, 2.7);
  // SHIFEN_SHOPS：0 雞翅包飯、1 山豬肉香腸、2 花生捲冰淇淋（老街冰品店、步道旁的攤車都買得到）
  const shops: ShopSpot[] = [
    { shop: 0, ...at20(5.9, -2.3), r: 2.9, badge: at20(5.9, -2.9), up: 1.9 },
    { shop: 1, ...at20(12.5, -2.3), r: 2.9, badge: at20(12.5, -2.9), up: 1.9 },
    { shop: 2, ...at20(9.8, 2.4), r: 2.6, badge: at20(9.4, 4.4), up: 1.9 },
    { shop: 2, ...cart, badge: cartAt, up: 2.7 },
  ];
  // 車身排成一串圓：人不會走進火車裡
  const hull = Array.from({ length: Math.ceil(TRAIN_L / 0.8) + 1 }, () => { const c = { x: 999, z: 0, r: 1.62 }; solid.push(c); return c; });
  // 平交道的紅燈
  const red = [0, 1].map(() => keep(new MeshBasicMaterial({ color: '#5a1a16' })));
  {
    const gs = red.map(() => new Geo());
    for (const c of CROSSINGS) gs.forEach((g, i) => { g.at(c.x, 0, c.z, c.ry); g.box((i ? 1 : -1) * 0.26, 2.25, 0.075, 0.2, 0.2, 0.04, { color: '#ffffff' }); g.box((i ? 1 : -1) * 0.26, 2.25, -0.02, 0.2, 0.2, 0.04, { color: '#ffffff' }); });
    gs.forEach((g, i) => add(g.build(), red[i]!, false, false));
  }

  // ── 在鐵軌上散步的人：火車來了退到旁邊 ──
  const strollers = (mobile ? [0] : [0, 1, 2]).map((i) => {
    const person = makePerson(lookColors((i * 2 + 1) % 5, [4, 0, 2][i]!, { body: i % 2 ? 0 : 1, acc: [4, 0, 1][i]! }), 21 + i * 3);
    scene.add(person.group);
    keep(person);
    return { person, from: [23, 3, 26][i]!, span: [9, 9, 6][i]!, p: i * 0.8, v: [0.6, 0.52, 0.45][i]!, side: i % 2 ? 1 : -1, clock: i * 4 };
  });
  // 觀瀑台欄杆邊拍照的人
  const shooters = (mobile ? [] : [[LENGTH - 0.5, 1.6], [LENGTH - 0.5, 2.35]] as const).map(([s, lat], i) => {
    const q = toWorld(s, lat);
    const person = makePerson(lookColors((i * 3 + 2) % 5, (i * 2 + 3) % 6, { body: i % 2, acc: i ? 2 : 4 }), 40 + i);
    scene.add(person.group);
    keep(person);
    solid.push({ ...q, r: 0.45 });
    return { person, q };
  });

  // ── 貓 ──
  const catMat = building(null);
  const tails = ([
    [-3.1, 0, 20 - 12, 1.2, ['#e8a04a', '#c97a2c', '#fff2dc']], [3.05, 0, 20 - 27.6, -1.1, ['#f6f1e8', '#3a3430', '#ffffff']], [-2.2, 0.46, 33, 1.4, ['#8a8a90', '#5c5c64', '#e8e8ec']], [30.6, DECK_Y, -62.4, 0.6, ['#3a3436', '#2a2628', '#f4efe6']],
  ] as const).map(([x, y, z, ry, coat], i) => {
    const g = new Group();
    const body = new Geo();
    cat(body, coat);
    const tail = new Mesh(keep(catTail(coat[0], coat[1]).build()), catMat);
    tail.position.z = -0.18;
    g.add(new Mesh(keep(body.build()), catMat), tail);
    g.position.set(x, y + 0.01, z);
    g.rotation.y = ry;
    g.scale.setScalar(1.05);
    scene.add(g);
    return { g, tail, i };
  });

  // ── 煙：烤雞翅、烤香腸、鍋子 ──
  const steamy = steam(kit, smoke, mobile ? 5 : 8, 26);
  // 晚上地上的光：每盞燈腳下一塊暖暖的
  const dummy = new Object3D();
  const spill: [number, number, number, number, number, string][] = [];
  for (let s = -4; s < STREET.to; s += 2.7) for (const e of [-1, 1]) spill.push([e * (FRONT - 1.1 + (e > 0 && s > 4.6 && s < 11 ? 1.6 : 0)), 0.02, 20 - s, 3.8, 3.4, '#ff9a4a']);
  for (const [s, lat] of [[43.5, -2.4], [55.5, -3], [BRIDGE.to + 3.4, 1.7], [BRIDGE.to + 13, 1.7], [REST.s - 1, 1.5], [REST.s + 8, 1.7], [LENGTH - 1, 3], [LENGTH - 1, -4.4], [DECK.from + 0.6, 2.4]] as const) { const q = toWorld(s, lat); spill.push([q.x, heightAt(s) + 0.03, q.z, 4, 4, '#ffa456']); }
  for (let s = BRIDGE.from + 1.4; s < BRIDGE.to; s += 2.4) { const q = toWorld(s, 0); spill.push([q.x, heightAt(s) + 0.07, q.z, 3.4, 2.3, '#ffa456']); }
  const spillMat = keep(new MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false }));
  const spills = new InstancedMesh(flat, spillMat, spill.length);
  spill.forEach(([x, y, z, a, b, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(a, 1, b); dummy.updateMatrix(); spills.setMatrixAt(i, dummy.matrix); spills.setColorAt(i, new Color(c)); });
  scene.add(spills);
  keep(spills);

  // ── 雲：白天幾朵像素的雲；山腰一條一條的薄霧 ──
  const cloudTex = keep(cutout(paint(96, 32, (c, q) => {
    for (let k = 0; k < 26; k += 1) { const [x, w] = [14 + q() * 68, 7 + q() * 10]; const y = 25 - Math.sin(((x - 6) / 84) * Math.PI) * 13 * q(); for (let i = -w; i < w; i += 1) { const h = Math.sqrt(1 - (i / w) ** 2) * w * 0.52; px(c, '#ffffff', Math.round(x + i), Math.round(y - h), 1, Math.round(h)); } }
    for (let x = 0; x < 96; x += 1) { const d = c.getImageData(x, 0, 1, 32).data; for (let y = 31; y > 0; y -= 1) if (d[y * 4 + 3]) { px(c, '#dfe8f0', x, y - 2, 1, 3); break; } }
  }, 9)));
  cloudTex.magFilter = NearestFilter;
  const cloudMat = keep(new MeshBasicMaterial({ map: cloudTex, alphaTest: 0.5, fog: false }));
  const cloudGeo = keep(new PlaneGeometry(1, 0.34));
  const clouds = Array.from({ length: 11 }, (_, i) => { const m = new Mesh(cloudGeo, cloudMat); const k = 46 + r() * 46; m.scale.set(k, k, 1); scene.add(m); return { m, a: (i / 11) * Math.PI * 2 + r() * 0.3, h: 78 + r() * 62 }; });
  const hazeMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: { uTime: time, uC: { value: new Color() }, uA: { value: 0.4 } },
    vertexShader: 'varying vec2 vP; varying float vS; void main(){ vP = uv; vS = instanceMatrix[3].x; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uA; uniform vec3 uC; varying vec2 vP; varying float vS;
      void main(){ float x = vP.x * 6.28; float top = .62 + .2 * sin(x * 1.5 + vS + uTime * .05) + .12 * sin(x * 3.7 - vS * 2. - uTime * .07);
        float a = smoothstep(0., .3, vP.y) * smoothstep(top, top - .45, vP.y) * smoothstep(0., .22, vP.x) * smoothstep(1., .78, vP.x); gl_FragColor = vec4(uC, a * uA); }`,
  }));
  const HAZE = [[-30, 16, -112, 90, 13], [30, 24, -138, 110, 15], [88, 15, -120, 90, 13], [-76, 15, -60, 84, 13], [-80, 14, 30, 90, 12], [4, 17, 110, 120, 13], [98, 15, 20, 100, 13]] as const;
  const haze = new InstancedMesh(keep(new PlaneGeometry(1, 1)), hazeMat, HAZE.length);
  HAZE.forEach(([x, y, z, w, h], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, Math.atan2(12 - x, -30 - z), 0); dummy.scale.set(w, h, 1); dummy.updateMatrix(); haze.setMatrixAt(i, dummy.matrix); });
  haze.frustumCulled = false;
  scene.add(haze);
  keep(haze);

  let last = 0;
  const roof = new Color();
  return {
    seats,
    shops,
    rides: [trainRide],
    setNight(v) {
      sky.setNight(v);
      falls.setNight(v);
      water.setNight(v);
      upper.setNight(v);
      glass.map = v ? glassNight : glassDay;
      if (v) glass.color.setRGB(1.3, 0.98, 0.62); else glass.color.set('#ffffff');
      if (v) cosy.color.setRGB(1.12, 0.84, 0.54); else cosy.color.set('#a59c8c');
      if (v) tubeMat.color.setRGB(0.95, 0.72, 0.5); else tubeMat.color.set('#c9bcac');
      signMat.emissiveIntensity = v ? 0.62 : 0.06;
      bulbMat.emissiveIntensity = v ? 3 : 0.1;
      metal.emissiveIntensity = v ? 0.9 : 0.25;
      steel.emissive.set(v ? '#1c1a22' : '#000000');
      if (v) beamOn.color.setRGB(4.5, 3.9, 2.7); else beamOn.color.setRGB(2, 1.8, 1.35);
      if (v) tailOn.color.setRGB(3, 0.3, 0.2); else tailOn.color.set('#c8322a');
      steamy.material.color.set(v ? '#ffdcb4' : '#ffffff');
      steamy.material.opacity = v ? 0.3 : 0.42;
      spills.visible = v;
      for (const c of clouds) c.m.visible = !v;
      hazeMat.uniforms.uC!.value.set(v ? '#4a5c96' : '#ffffff');
      hazeMat.uniforms.uA!.value = v ? 0.3 : 0.55;
    },
    update(now, me, camera, night) {
      const dt = last ? Math.min(0.05, Math.max(0, now - last)) : 0;
      last = now;
      // 吊橋：有人走在上面晃得大一點
      swing.t = now;
      swing.k += ((onBridge(me.s) ? 0.062 : 0.028) - swing.k) * (1 - Math.exp(-dt * 1.2));
      uK.value = swing.k;
      sky.update(now);
      falls.update();
      water.update();
      upper.update();

      // ── 火車 ──
      Object.assign(was.me, { x: me.x, z: me.z });
      Object.assign(was.cam, { x: camera.position.x, y: camera.position.y, z: camera.position.z });
      if (!was.riding) was.aboard = false;
      drive(now);
      const aboard = was.riding;
      was.riding = false;
      const { d, dir, v, away, bell } = line.st;
      // 車開進隧道就暗下來
      const dim = 1 - 0.62 * smooth(PORTAL + 1, PORTAL + 6, d - CAR.len / 2) * (1 - smooth(PORTAL2 - 6, PORTAL2 - 1, d - CAR.len / 2));
      metal.color.copy(roof.setScalar(dim));
      cars.forEach((c, k) => {
        const q = carAt(k);
        c.g.position.set(q.x, q.y + Math.sin(now * 13 + k) * 0.004 * Math.min(1, v), q.z);
        c.g.rotation.set(0, q.ry, Math.sin(now * 2.3 + k * 1.4) * 0.004 * Math.min(1, v));
        if (!k) for (const p of riders) { const at = seatOf(q, [p.at.x, p.at.y, p.at.z]); p.person.update(at.x, at.y, at.z, Math.PI - q.ry, false, 0, now, dt, true); }
        const lead = (k === 0 && dir > 0) || (k === 2 && dir < 0);
        if (c.lamp) c.lamp.material = lead ? beamOn : off;
        if (c.tail) c.tail.material = lead ? off : tailOn;
      });
      const nose = dir > 0 ? d : d - TRAIN_L;
      {
        const q = TRACK.at(nose + dir * 5.4);
        ray.position.set(q.x, q.y + RAIL_TOP + 0.03, q.z);
        ray.rotation.y = Math.atan2(q.tx, q.tz);
        ray.visible = night && (nose < PORTAL || nose > PORTAL2);
      }
      // 迎面走來的時候往旁邊滑開，不會兩邊都卡住
      const mine = me.x >= 0 ? 1 : -1;
      hull.forEach((c, k) => {
        const e = d - 0.55 - (k / (hull.length - 1)) * (TRAIN_L - 1.1);
        const q = TRACK.at(e);
        const end = k < 2 || k > hull.length - 3;
        const live = e < PORTAL && !aboard;
        c.x = live ? q.x - (end ? mine * 0.45 : 0) : 999;
        c.z = q.z;
      });
      rolling.front = aboard ? -999 : 20 - (d - AT0) - 1.4;
      rolling.back = aboard ? -999 : 20 - (d - TRAIN_L - AT0) + 1.4;
      red.forEach((m, i) => { const on = bell > 0 && Math.floor(now * 2.2) % 2 === i; if (on) m.color.setRGB(night ? 4.6 : 2.6, 0.3, 0.16); else m.color.set('#4a1814'); });

      // ── 人 ──
      pads.update(now, away, camera.position);
      for (const p of strollers) {
        const moving = away < 0.3;
        if (moving) p.clock += dt;
        const u = ((p.clock * p.v) / p.span + p.p) % 2;
        const s = p.from + (u < 1 ? u : 2 - u) * p.span;
        const go = u < 1 ? 1 : -1;
        const lat = p.side * (0.35 + 1.75 * smooth(0, 0.9, away));
        const stepping = away > 0.03 && away < 0.93;
        const z = 20 - s;
        // 讓路：先往旁邊走，站好以後轉過來看火車
        const heading = moving && !stepping ? (go > 0 ? 0 : Math.PI) : stepping ? (p.side * (bell ? 1 : -1) * Math.PI) / 2 : (-p.side * Math.PI) / 2;
        p.person.update(lat, stepY(s), z, heading, moving || stepping, p.clock + (stepping ? now : 0), now, dt);
        const gap = Math.hypot(lat - camera.position.x, z - camera.position.z);
        p.person.setOpacity(Math.min(1, Math.max(0, (gap - 0.8) / 1.2)));
      }
      shooters.forEach(({ person, q }, i) => { person.update(q.x, DECK_Y + 0.02, q.z, i ? 0.12 : -0.1, false, 0, now, dt); });
      for (const c of tails) { c.tail.rotation.y = Math.sin(now * 1.6 + c.i * 2) * 0.45; c.g.children[0]!.scale.y = 1 + Math.sin(now * 2 + c.i) * 0.012; }
      steamy.update(now, me, camera);
      if (!night) for (const c of clouds) { const a = c.a + now * 0.0016; c.m.position.set(camera.position.x + Math.sin(a) * 270, c.h, camera.position.z + Math.cos(a) * 270); c.m.lookAt(camera.position.x, c.h * 0.7, camera.position.z); }
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [16, 0, -30],
  shadow: [58, 46],
  far: 420,
  farBlur: 0.7,
  start: 1.4,
  end: LENGTH - 0.75,
  margin: (s) => (s < 38 ? 0.55 : onBridge(s) ? 0.42 : 0.45),
  sitRange: 3.7,
  stepY,
  walled: { from: -9, to: 39 },
  lookUp: (s) => 0.55 * (1 - smooth(34, 42, s)) + 0.5 * smooth(DECK.from - 4, DECK.from + 2, s),
  confine: (at) => {
    // 火車經過的時候鏡頭讓到旁邊；不貼到店面
    if (at.z < -20 || at.z > 40 || at.y > 3.6) return;
    if (at.z > rolling.front && at.z < rolling.back && Math.abs(at.x) < 1.95) at.x = at.x >= 0 ? 1.95 : -1.95;
  },
  lampColor: '#ffb066',
  nightDust: '#ffc27a',
  visitors: { shirts: [1, 3, 5, 2], from: 3, span: 33, lat: 1.8 },
  leaves: ['#9ac070', '#c8d080', '#7aa858'],
  drifting: (s) => (s < 38 ? 0.25 : 1) * (1 - 0.8 * smooth(DECK.from - 6, DECK.from, s)),
  beams: 5,
  build,
};
