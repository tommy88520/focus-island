// 浮雲群島：主島（雲朵長椅、三個小吃攤、熱氣球站）→ 會晃的吊橋 → 樹屋島 → 一塊塊發光的石板 → 瞭望島（石塔、小風車、看雲海的長椅）。腳下全是雲，熱氣球慢慢飄過去。
// 座位（跟 2D 同一組編號）：瞭望島北緣的長椅 0～3、樹屋平台的小桌 4～7、主島南緣的雲朵長椅 8～11。
import {
  AdditiveBlending, CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3, Vector4, type BufferGeometry, type Material,
} from 'three';
import type { AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { balloon, type Balloon } from '../balloon';
import { airUniforms, cloudSea, dawnSky, mistBanks, setAir, sunGlow, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, ShopSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { steam, type SteamSpot } from '../snow';
import { barkTexture, woodTexture } from '../textures';
import {
  CHIMES, FALL_A, ISLETS, MILL, POND, Parts, Round, SHADES, SHADE_Y, SWING, TABLES, TOWER, TRAILS, Tops, booth, bridge, bush, cliffTexture, cloudBench, dock, fallsGeo, farIsle, fence, flowerTexture, flowers, fringe, garden, islet, lampPost, leavesTexture, lookBench,
  masonryTexture, meadow, meadowTexture, millBody, millSails, oldTree, pebble, plazaTexture, pondGeo, rabbit, runeTexture, scope, sheep, sheepHead, shingleTexture, signTexture, signpost, smallTree, softTexture, stall, stoneGeo, swingFrame, tower, trailTexture, treeDeck, underside, vineTexture, wayAt,
  bladesTexture, petalTexture, type Fall, type Spot, type StallKind,
} from './cloudislesBuild';
import { BRIDGE, CLOUD_Y, GARDEN, LENGTH, LOOK, MAIN, PATH, STONES, SWAY, TREE, halfWidth, onBridge, onStones, press, rimAt, stepY, stoneAtS, stoneY, swing, toWorld, topAt, type Isle } from './cloudislesPath';

const DAY: Mood = { sun: '#fff0d2', sunI: 3.5, sky: '#cfe4ff', ground: '#b8acd0', hemi: 2.25, fog: '#dcd8f0', fogD: 0.0042, top: '#5f9fe2', horizon: '#f0dcea', exposure: 0.9, bloom: 0.4, fill: 0.7 };
const NIGHT: Mood = { sun: '#a4b8ff', sunI: 1.25, sky: '#5f76c8', ground: '#4c4680', hemi: 1.55, fog: '#2c356e', fogD: 0.0038, top: '#0a1036', horizon: '#4a4a8c', exposure: 1.1, bloom: 0.8, fill: 0.25 };
const AIR_DAY: AirColors = { top: '#5f9fe2', mid: '#a6cbf1', hor: '#f8dbe4', away: '#dcd8f0', glow: '#ffe2b0', streak: '#ffffff', disk: [3, 2.8, 2.2], size: 0.04, at: [-0.42, 0.34, -0.9], lit: '#fffafc', shade: '#b4bae6', deep: '#8a94d0', rim: '#fff0dc', stars: 0 };
const AIR_NIGHT: AirColors = { top: '#0a1036', mid: '#1c2662', hor: '#4c4c90', away: '#262e62', glow: '#9ab0ff', streak: '#4a5a9c', disk: [2.4, 2.5, 2.7], size: 0.05, at: [0.42, 0.3, -0.9], lit: '#9fb0e8', shade: '#414d92', deep: '#202a66', rim: '#a8b8f0', stars: 1 };
const SUN: [number, number, number] = [-0.8, 0.62, 0.12];

// ── 小吃攤（跟 CLOUDISLES_SHOPS 同一個順序）──
const STALLS: { kind: StallKind; x: number; z: number; ry: number; keeper: AvatarColors }[] = [
  { kind: 'candy', x: -3.9, z: 4.6, ry: Math.PI / 2 - 0.35, keeper: { hair: '#f2d0a8', hairLight: '#fff0d4', shirt: '#f59ab8', shirtShade: '#c4607f' } },
  { kind: 'fizz', x: 6.6, z: 4.6, ry: -Math.PI / 2 + 0.35, keeper: { hair: '#3a2f48', hairLight: '#5a4c6c', shirt: '#8cc4e6', shirtShade: '#5f97c2', body: 1 } },
  { kind: 'bun', x: -4, z: -0.9, ry: Math.PI / 2 - 0.12, keeper: { hair: '#7a4a30', hairLight: '#9a6646', shirt: '#fff4e2', shirtShade: '#e2d2b8' } },
];
const BOOTH = { x: 8.9, z: -5.2, ry: -0.95 };
const PLAZA = { x: 1.2, z: 0.9, r: 4.1 };

// ── 熱氣球繞一圈的路 ──
const MOOR = new Vector3(9.95, 0.1, -17.2);
const LOOP = new CatmullRomCurve3([
  MOOR, new Vector3(8, 1.6, -23), new Vector3(11, 3.7, -29.5), new Vector3(20, 5.2, -31.5), new Vector3(30, 6.8, -41), new Vector3(31, 9, -60), new Vector3(16, 10.8, -84), new Vector3(-7, 11, -87), new Vector3(-29, 10.5, -83), new Vector3(-45, 9.5, -66),
  new Vector3(-53, 8, -42), new Vector3(-52, 6.8, -16), new Vector3(-39, 5.6, 6), new Vector3(-21, 4.6, 20), new Vector3(-3, 4, 26.5), new Vector3(14, 3.6, 22.5), new Vector3(23.5, 3, 9), new Vector3(21, 1.8, -6), new Vector3(15, 0.7, -14),
], true, 'centripetal');
LOOP.arcLengthDivisions = 500;
const LOOP_LEN = LOOP.getLength();
function voyage() {
  const st = { d: 0, v: 0, wait: 4, out: false };
  return {
    st,
    step(dt: number, aboard: boolean) {
      if (!st.out) {
        // 有人坐上來，等四秒就起飛；沒有人就一直停在碼頭
        if (!aboard) { st.wait = 4; return; }
        st.wait -= dt;
        if (st.wait > 0) return;
        st.out = true;
        st.d = st.v = 0;
      }
      const left = LOOP_LEN - st.d;
      st.v = Math.min(4.3, st.v + dt * 0.5, Math.sqrt(Math.max(0, 0.9 * left)) + 0.08);
      st.d += st.v * dt;
      if (left < 0.03) { st.d = 0; st.v = 0; st.out = false; st.wait = 7; }
    },
  };
}

const FALLING = `float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }`;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, leafy, groundMat, lampsAt, solid, time, mobile } = kit;
  const r = seeded(4207);
  const t = new Parts();
  const soft = keep(softTexture());
  const dummy = new Object3D();
  const flat = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // ═══ 島的頂面、底下的土石 ═══
  const tops = new Tops();
  const table: [Isle, keyof typeof TRAILS, boolean][] = [[MAIN, 'main', true], [TREE, 'tree', true], [LOOK, 'look', true], [GARDEN, 'garden', false]];
  for (const [i, k, main] of table) {
    tops.add(i, (x, z) => topAt(i, x, z), (x, z) => wayAt(TRAILS[k], x, z, main));
    underside(t.rock, i, r);
    fringe(t, i, r, 34);
  }
  add(tops.build(), groundMat(meadowTexture(), trailTexture()), false);

  // ═══ 主島 ═══
  const seats: SeatSpot[] = [];
  const sit = (x: number, y: number, z: number, yaw: number, first: number, spots: readonly number[], view: SeatSpot['view'], dz = 0.04) => {
    const face = Math.PI - yaw;
    t.at(x, y, z, face);
    spots.forEach((dx, i) => { const v = t.world(dx, 0.48, dz); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
  };
  // 雲朵長椅：朝南看雲海和小屋島。鏡頭裡右邊是 -x，編號從 2D 的左邊（-x）開始
  for (const [i, x] of [-1.75, 3.95].entries()) {
    sit(x, topAt(MAIN, x, 10.4), 10.4, Math.PI, 8 + i * 2, [-0.5, 0.5], { yaw: Math.PI + (i ? -0.22 : 0.2), dist: 4.3, up: 2.15, aim: 1.05 });
    cloudBench(t);
    solid.push({ x: x - 0.6, z: 10.4, r: 0.75 }, { x: x + 0.6, z: 10.4, r: 0.75 });
  }
  const shops: ShopSpot[] = [];
  const spots: SteamSpot[] = [];
  const keepers: { person: ReturnType<typeof makePerson>; x: number; y: number; z: number; h: number; sit?: boolean; near: number }[] = [];
  const stand = (colors: AvatarColors, seed: number, x: number, y: number, z: number, h: number, near = 34, seated = false) => { const person = makePerson(colors, seed); scene.add(person.group); keep(person); keepers.push({ person, x, y, z, h, near, ...(seated ? { sit: true } : {}) }); };
  STALLS.forEach((s, i) => {
    const y = topAt(MAIN, s.x, s.z);
    t.at(s.x, y, s.z, s.ry);
    stall(t, s.kind, lampsAt);
    const p = t.world(0, 0, -0.18);
    stand(s.keeper, 70 + i, p.x, y, p.z, Math.PI - s.ry);
    const f = t.world(0, 0, 1.5);
    const n = PATH.nearest(f.x, f.z);
    shops.push({ shop: i, x: f.x, z: f.z, r: Math.max(3, n.dist + 0.7), badge: { x: s.x, z: s.z }, up: 3.55 });
    for (const dx of [-0.95, 0, 0.95]) { const q = t.world(dx, 0, 0.2); solid.push({ x: q.x, z: q.z, r: 0.85 }); }
    if (s.kind === 'bun') { const q = t.world(0.5, 1.2, 0.5); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.3, rise: 0.8 }); }
  });
  { const y = topAt(MAIN, BOOTH.x, BOOTH.z); t.at(BOOTH.x, y, BOOTH.z, BOOTH.ry); booth(t, lampsAt); const p = t.world(-1.1, 0, 1.85); stand({ hair: '#4a3040', hairLight: '#6a4a5a', shirt: '#4f9a9c', shirtShade: '#357273', body: 1 }, 74, p.x, y, p.z, Math.PI - BOOTH.ry - 0.3); }
  dock(t, lampsAt, r);
  t.at(-4.9, topAt(MAIN, -4.9, 8.4), 8.4, 0.5);
  signpost(t);
  // 燈柱都立在走得到的範圍外面，人才不會卡在燈柱和路邊中間
  const posts = ([[-6.2, 6.6, 1], [6.3, 8, -1], [5.9, -2.6, -1], [-5.8, -4.6, 1]] as const).map(([x0, z0, s]): [number, number, number] => {
    const n = PATH.nearest(x0, z0);
    const c = toWorld(n.s, 0);
    const k = Math.max(1, (halfWidth(n.s) + 0.15) / n.dist);
    return [c.x + (x0 - c.x) * k, c.z + (z0 - c.z) * k, s];
  });
  for (const [x, z, s] of posts) { t.at(x, topAt(MAIN, x, z), z); lampPost(t, lampsAt, s); solid.push({ x, z, r: 0.3 }); }
  const sakura: [number, number, number, boolean][] = [[-8.4, 6.6, 4.6, true], [10.6, 6.4, 4.2, false], [-10.8, 0.4, 5, false], [12.2, 0.6, 3.6, true], [-8.6, 10, 2.8, false], [8.6, 10, 3, true], [-11.8, -4.4, 3.4, true]];
  for (const [x, z, h, pink] of sakura) smallTree(t, r, x, topAt(MAIN, x, z), z, h, pink);
  for (const [x, z, k, c] of [[-6.4, 8.8, 1, '#ffd0e0'], [6.9, 10.6, 0.9, '#fff6d8'], [-6.8, 3, 1.1, '#d7c8ff'], [9, 2.6, 1.2, '#ffd0e0'], [-6.4, -3.6, 0.9, '#fff6d8'], [11.2, -2, 1, '#d7c8ff'], [2.6, -11.2, 0.8, '#ffd0e0'], [-3, -11.4, 0.9, '#d7c8ff']] as const) bush(t, r, x, topAt(MAIN, x, z), z, k, c);

  // ═══ 樹屋島 ═══
  oldTree(t, r, lampsAt);
  treeDeck(t, r, lampsAt, solid);
  TABLES.forEach((q, i) => {
    const view = { yaw: i ? 1.02 : 1.38, dist: 4.5, up: 1.9, aim: 1.15 };
    sit(q.x, TREE.y + 0.05, q.z - 0.98, Math.PI, 4 + i * 2, [0], view, 0);
    sit(q.x, TREE.y + 0.05, q.z + 0.98, 0, 5 + i * 2, [0], view, 0);
  });
  swingFrame(t);
  bush(t, r, -30.8, topAt(TREE, -30.8, -25.8), -25.8, 1.1, '#ffd0e0');
  bush(t, r, -20.2, topAt(TREE, -20.2, -32.5), -32.5, 0.9, '#fff6d8');
  bush(t, r, -34.6, topAt(TREE, -34.6, -40), -40, 1.2, '#d7c8ff');

  // ═══ 瞭望島 ═══
  for (const [i, x] of [-8.6, -3.4].entries()) {
    const y = topAt(LOOK, x, -72.4);
    // 朝北坐：長椅自己的右邊是 -x
    sit(x, y, -72.4, 0, i * 2, [0.5, -0.5], { yaw: i ? 0.06 : -0.06, dist: 4.5, up: 1.9, aim: 1.3 });
    lookBench(t);
    solid.push({ x: x - 0.5, z: -72.3, r: 0.72 }, { x: x + 0.5, z: -72.3, r: 0.72 });
  }
  t.at(-6, topAt(LOOK, -6, -74.6), -74.6, 0.12);
  scope(t);
  solid.push({ x: -6, z: -74.6, r: 0.5 });
  tower(t, lampsAt, r);
  millBody(t, lampsAt);
  fence(t);
  for (const [x, z, s] of [[-11.8, -61, 1], [-1.2, -69.6, -1], [-12.2, -69.4, 1]] as const) { t.at(x, topAt(LOOK, x, z), z); lampPost(t, lampsAt, s); }
  for (const [x, z, h, p] of [[-16.6, -61.6, 2.8, true], [3.9, -61.4, 3.2, true], [-16.2, -71.4, 2.4, false]] as const) smallTree(t, r, x, topAt(LOOK, x, z), z, h, p);
  for (const [x, z, k, c] of [[0.6, -71.6, 0.9, '#ffd0e0'], [-12.6, -73, 0.8, '#fff6d8'], [-2.4, -59.4, 0.9, '#d7c8ff'], [5, -70, 0.9, '#fff6d8']] as const) bush(t, r, x, topAt(LOOK, x, z), z, k, c);

  // ═══ 花園島 ═══
  garden(t, r, lampsAt);

  // 草和花：避開建築
  const busy: Spot[] = [
    ...STALLS.map((s) => ({ x: s.x, z: s.z, r: 2 })), { ...BOOTH, r: 2.4 }, { ...PLAZA }, { x: 6.4, z: -11, r: 1.9 }, { x: -26.7, z: -33.6, r: 4.9 }, { x: -33.6, z: -32, r: 1.7 }, { x: TOWER.x, z: TOWER.z, r: 2.6 }, { x: MILL.x, z: MILL.z, r: 2.2 }, { ...POND, r: 2.6 }, { x: 15.6, z: -49.3, r: 2.2 },
    { x: -1.75, z: 10.4, r: 1.3 }, { x: 3.95, z: 10.4, r: 1.3 }, { x: -8.6, z: -72.4, r: 1.2 }, { x: -3.4, z: -72.4, r: 1.2 }, { x: 11.2, z: -48.9, r: 1.9 }, { x: 6.4, z: -43.6, r: 1.3 }, { x: 14.8, z: -42.6, r: 1.5 },
  ];
  const dense = mobile ? 0.6 : 1;
  meadow(t, MAIN, TRAILS.main, true, busy, 620 * dense, r);
  meadow(t, TREE, TRAILS.tree, true, busy, 420 * dense, r);
  meadow(t, LOOK, TRAILS.look, true, busy, 420 * dense, r);
  meadow(t, GARDEN, TRAILS.garden, false, busy, 260 * dense, r);
  // 月光鈴蘭：路邊一小叢一小叢，晚上會亮
  const bells: [number, number, number, string][] = [];
  const BELL = ['#a8d4ff', '#ffb4d4', '#c4b0ff'];
  for (const s of [1.5, 5.5, 17.5, 20.5, BRIDGE.to + 2.2, BRIDGE.to + 5, STONES.from - 5, STONES.from - 2, STONES.to + 2.2, STONES.to + 5, STONES.to + 8.5, STONES.to + 11]) for (const e of [-1, 1]) {
    const q = toWorld(s, e * (halfWidth(s) + 0.45 + r() * 0.3));
    if (busy.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < b.r)) continue;
    const i = s < BRIDGE.from ? MAIN : s < STONES.to ? TREE : LOOK;
    for (let k = 0; k < 4; k += 1) { const [x, z] = [q.x + (r() - 0.5) * 0.9, q.z + (r() - 0.5) * 0.9]; flowers(t, r, x, topAt(i, x, z) - 0.03, z, BELL[(k + Math.round(s)) % 3]!, 0.95, true); }
    bells.push([q.x, topAt(i, q.x, q.z) + 0.05, q.z, BELL[Math.round(s) % 3]!]);
  }
  // 吊橋、石板旁邊浮著的小石塊
  for (const [x, y, z, w] of [[-10, -2.4, -20.5, 0.7], [-19.5, -1.6, -16.4, 0.55], [-21.6, 0.2, -19.2, 0.4], [-12.4, -0.4, -26.8, 0.5], [-24, 2.6, -49, 0.6], [-12.4, 1.6, -47.6, 0.5], [-20.4, 4.4, -55.6, 0.7], [-10, 4, -53, 0.4], [18.4, -1.6, -13, 0.6], [-17.6, -2, 3.2, 0.8]] as const) pebble(t, r, x, y, z, w, w > 0.45);

  // ═══ 吊橋 ═══
  const span = { wood: new Geo(1.4), rope: new Geo(), bulb: new Geo() };
  bridge(t, span, lampsAt, solid, r);

  // ═══ 材質 ═══
  // 底下照不到太陽：自己帶一點雲反上來的光
  const rockMat = lambert(cliffTexture(), { emissive: new Color('#1c1830') });
  const wood = woodTexture();
  add(t.wood.build(), building(wood));
  add(t.stone.build(), building(masonryTexture()));
  add(t.roof.build(), building(shingleTexture()));
  add(t.rock.build(), rockMat, false, false);
  add(t.plain.build(), building(null));
  add(t.puff.build(), keep(new MeshLambertMaterial({ vertexColors: true })));
  add(t.bark.build(), thin(lambert(barkTexture()), 'isle-bark'));
  add(t.leaf.build(), leafy(leavesTexture(), 0.03));
  add(t.petal.build(), leafy(petalTexture(), 0.031));
  const vine = leafy(vineTexture(), 0.045);
  add(t.vine.build(), vine, false);
  const petal = leafy(flowerTexture(), 0.026);
  add(t.flower.build(), petal, false);
  const bellMat = leafy(flowerTexture(), 0.027);
  bellMat.emissiveMap = bellMat.map;
  add(t.bell.build(), bellMat, false);
  add(t.grass.build(), leafy(bladesTexture(), 0.028), false);
  add(t.lamp.build(), kit.lampMat, false, false);
  const windows = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), windows, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs, alphaTest: 0.5 });
  add(t.sign.build(), signMat, false);
  {
    const p = new Mesh(flat, lambert(plazaTexture(), { vertexColors: false, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    p.position.set(PLAZA.x, 0.035, PLAZA.z);
    p.scale.set(PLAZA.r * 2, 1, PLAZA.r * 2);
    p.receiveShadow = true;
    scene.add(p);
  }

  // 吊橋：跟著同一個算法晃
  const uK = { value: swing.k };
  const [bx, bz] = [(BRIDGE.b.x - BRIDGE.a.x) / BRIDGE.len, (BRIDGE.b.z - BRIDGE.a.z) / BRIDGE.len];
  const sway = (m: MeshLambertMaterial, key: string) => thin(m, key, (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uK = uK;
    sh.vertexShader = `uniform float uTime, uK;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float bu = clamp(dot(position.xz - vec2(${BRIDGE.a.x.toFixed(2)}, ${BRIDGE.a.z.toFixed(2)}), vec2(${bx.toFixed(5)}, ${bz.toFixed(5)})) / ${BRIDGE.len.toFixed(3)}, 0., 1.); ${SWAY}
        transformed.x -= side * ${bz.toFixed(5)}; transformed.z += side * ${bx.toFixed(5)}; }`);
  });
  add(span.wood.build(), sway(lambert(woodTexture()), 'isle-planks'));
  add(span.rope.build(), sway(keep(new MeshLambertMaterial({ vertexColors: true })), 'isle-ropes')).userData.ghost = true;
  const bulbMat = keep(new MeshLambertMaterial({ color: '#fff0d4', emissive: new Color('#ffb45e') }));
  add(span.bulb.build(), sway(bulbMat, 'isle-bulbs'), false, false);

  // ═══ 會浮沉的小島：頂點跟著自己那座島上下 ═══
  const bobbing = <T extends Material>(m: T, key: string): T => {
    const old = m.onBeforeCompile.bind(m);
    const isles = { value: ISLETS.map(({ isle: i }, k) => new Vector4(i.x, i.z, Math.max(i.rx, i.rz) * 1.7, k * 1.7)) };
    m.onBeforeCompile = (sh, renderer) => {
      old(sh, renderer);
      sh.uniforms.uTime = time;
      sh.uniforms.uIsles = isles;
      const head = sh.vertexShader.includes('uniform float uTime') ? '' : 'uniform float uTime;\n';
      sh.vertexShader = `${head}uniform vec4 uIsles[${ISLETS.length}];\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        for (int i = 0; i < ${ISLETS.length}; i++) if (distance(position.xz, uIsles[i].xy) < uIsles[i].z) transformed.y += .28 * sin(uTime * .42 + uIsles[i].w);`);
    };
    m.customProgramCacheKey = () => `isle-bob-${key}`;
    return m;
  };
  const f = new Parts();
  const lids = new Tops();
  ISLETS.forEach((_, k) => islet(f, lids, k, r));
  const lens = keep(new MeshBasicMaterial({ vertexColors: true }));
  const panes = keep(new MeshBasicMaterial({ vertexColors: true }));
  const afar = (g: { empty: boolean; build: () => BufferGeometry }, m: () => Material, key: string) => { if (!g.empty) add(g.build(), bobbing(m(), key), false, false).userData.ghost = true; };
  add(lids.build(), bobbing(groundMat(meadowTexture(), trailTexture()), 'top'), false, false);
  afar(f.rock, () => lambert(cliffTexture()), 'rock');
  afar(f.wood, () => lambert(woodTexture()), 'wood');
  afar(f.stone, () => lambert(masonryTexture()), 'stone');
  afar(f.roof, () => lambert(shingleTexture()), 'roof');
  afar(f.plain, () => keep(new MeshLambertMaterial({ vertexColors: true })), 'plain');
  afar(f.bark, () => lambert(barkTexture()), 'bark');
  afar(f.leaf, () => leafy(leavesTexture(), 0.032), 'leaf');
  afar(f.petal, () => leafy(petalTexture(), 0.033), 'petal');
  afar(f.vine, () => leafy(vineTexture(), 0.046), 'vine');
  afar(f.flower, () => leafy(flowerTexture(), 0.029), 'flower');
  afar(f.grass, () => leafy(bladesTexture(), 0.031), 'grass');
  afar(f.lamp, () => lens, 'lens');
  afar(f.glow, () => panes, 'panes');

  // ═══ 瀑布：從島邊掉進雲裡 ═══
  const falls: Fall[] = [{ ...rimAt(GARDEN, FALL_A, 1), y: GARDEN.y - 0.1, a: FALL_A, w: 1.5, h: 14 }];
  for (const { isle: i, fall } of ISLETS) if (fall !== undefined) falls.push({ ...rimAt(i, fall, 0.98), y: i.y - 0.05, a: fall, w: 1.1, h: i.y - CLOUD_Y - 1 });
  const tint = { value: new Color() };
  const fallMat = bobbing(keep(new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, fog: false, uniforms: { uTime: time, uTint: tint },
    vertexShader: `uniform float uTime; attribute float aV; varying vec2 vUv; varying float vV; void main(){ vUv = uv; vV = aV; vec3 transformed = position;
      #include <begin_vertex>
      gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.); }`.replace('vec3 transformed = position;', ''),
    fragmentShader: `${FALLING} uniform float uTime; uniform vec3 uTint; varying vec2 vUv; varying float vV;
      void main(){ float x = fract(vUv.x); float x0 = vUv.x; float n = vn(vec2(x0 * 9., vUv.y * 5. - uTime * 1.5)) * .55 + vn(vec2(x0 * 21., vUv.y * 11. - uTime * 2.6)) * .45;
        float cut = floor(n * 6.) / 6.; float rim = x0 > 3. ? smoothstep(0., .22, x0 - 3.7) * smoothstep(1., .78, x0 - 3.7) : smoothstep(0., .22, x) * smoothstep(1., .78, x);
        float a = mix(.92, .3 + cut * .7, smoothstep(0., .5, vV)) * rim * (1. - smoothstep(.45, 1., vV));
        gl_FragColor = vec4(mix(vec3(.55, .78, .95), vec3(1.), .25 + cut) * uTint, a); }`,
  })), 'falls');
  const fallMesh = add(fallsGeo(falls), fallMat, false, false);
  fallMesh.renderOrder = -3;
  fallMesh.userData.ghost = true;
  // 池塘、小溪
  const pondMat = keep(new ShaderMaterial({
    side: DoubleSide, fog: false, uniforms: { uTime: time, uTint: tint },
    vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${FALLING} uniform float uTime; uniform vec3 uTint; varying vec3 vW; void main(){ vec2 p = floor(vW.xz * 14.) / 14.; vec3 v = normalize(cameraPosition - vW);
      float n = vn(p * 2.2 + vec2(uTime * .25, -uTime * .4)) * .6 + vn(p * 5. - vec2(uTime * .5, uTime * .2)) * .4; vec3 c = mix(vec3(.2, .52, .72), vec3(.62, .84, .95), pow(1. - max(v.y, 0.), 2.) * .8 + .15); c += step(.68, n) * .28; gl_FragColor = vec4(c * uTint, 1.); }`,
  }));
  add(pondGeo(), pondMat, false, false);

  // ═══ 發光的石板 ═══
  const EXTRA = 9;
  const stoneMat = lambert(masonryTexture());
  const slabs = new InstancedMesh(keep(stoneGeo().build()), stoneMat, STONES.n + EXTRA);
  const runeMat = keep(new MeshBasicMaterial({ map: runeTexture(), transparent: true, depthWrite: false }));
  const runes = new InstancedMesh(flat, runeMat, STONES.n + EXTRA);
  const ringMat = keep(new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.5 }));
  const halos = new InstancedMesh(flat, ringMat, STONES.n + EXTRA);
  for (const m of [slabs, runes, halos]) { m.frustumCulled = false; scene.add(m); keep(m); }
  slabs.receiveShadow = true;
  // 另一排：從瞭望島連到花園島，只是看的
  const g0 = rimAt(GARDEN, -2.5, 1.12);
  const g1 = rimAt(LOOK, 0.62, 1.1);
  const slabAt = Array.from({ length: STONES.n + EXTRA }, (_, k) => {
    if (k < STONES.n) { const q = toWorld(STONES.from + (k + 0.5) * ((STONES.to - STONES.from) / STONES.n), k % 2 ? 0.1 : -0.1); return { x: q.x, z: q.z, ry: k * 1.9, k: 1.12 }; }
    const u = (k - STONES.n + 0.5) / EXTRA;
    return { x: g0.x + (g1.x - g0.x) * u, z: g0.z + (g1.z - g0.z) * u, ry: k * 1.3, k: 0.85 };
  });
  const cyan = new Color();

  // ═══ 風車、鞦韆、風鈴、旗子、動物 ═══
  const cloth = building(null, { side: DoubleSide });
  const metal = building(null);
  const moving = (g: { build: () => BufferGeometry }, m: Material, to: Object3D) => { const x = new Mesh(keep(g.build()), m); x.userData.moves = true; x.castShadow = false; x.receiveShadow = false; to.add(x); return x; };
  const sails = new Group();
  { const [w, c] = [new Geo(), new Geo()]; millSails(w, c); moving(w, metal, sails); moving(c, cloth, sails); }
  sails.position.copy(new Vector3(0, MILL.hub, 1.62).applyAxisAngle(new Vector3(0, 1, 0), MILL.ry)).add(new Vector3(MILL.x, LOOK.y, MILL.z));
  sails.rotation.order = 'YXZ';
  sails.rotation.y = MILL.ry;
  scene.add(sails);
  const swingSeat = new Group();
  { const g = new Geo(); for (const s of [-0.34, 0.34]) g.box(s, -0.95, 0, 0.025, 1.9, 0.025, { color: '#d9c08e' }); g.box(0, -1.9, 0, 0.86, 0.06, 0.32, { color: '#b5814f', top: '#d8a86e' }); moving(g, metal, swingSeat); }
  swingSeat.rotation.order = 'YXZ';
  swingSeat.position.set(SWING.x, topAt(TREE, SWING.x, SWING.z) + 2.42, SWING.z);
  scene.add(swingSeat);
  const chimes = new Group();
  { const g = new Geo(); for (const [i, c] of ['#bfe3f6', '#ffd2e2', '#fff4c8', '#d7c8ff', '#c8f0d4'].entries()) { const [x, l] = [-0.9 + i * 0.45, 0.4 + (i % 3) * 0.16]; g.box(x, -l / 2, 0, 0.015, l, 0.015, { color: '#6a5444' }); g.cyl(x, -l - 0.2, 0, 0.14, 0.08, 0.22, 10, c, 0.85, c); g.box(x, -l - 0.32, 0, 0.012, 0.2, 0.012, { color: '#6a5444' }); g.box(x, -l - 0.52, 0, 0.12, 0.26, 0.015, { color: '#fff8ea' }); } moving(g, metal, chimes); }
  chimes.position.set(CHIMES.x, topAt(GARDEN, CHIMES.x, CHIMES.z) + 2.4, CHIMES.z);
  chimes.rotation.order = 'YXZ';
  scene.add(chimes);
  const flag = new Mesh(keep(new PlaneGeometry(1.5, 0.7, 8, 1).translate(0.75, 0, 0)), thin(keep(new MeshLambertMaterial({ color: '#f39a84', side: DoubleSide })), 'isle-flag', (sh) => { sh.uniforms.uTime = time; sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(position.x * 4. - uTime * 5.) * .13 * position.x; transformed.y *= 1. - position.x * .35;'); }));
  flag.position.set(TOWER.x, LOOK.y + 14.2, TOWER.z);
  flag.rotation.y = 0.5;
  flag.userData.moves = true;
  scene.add(flag);
  const wool = keep(new MeshLambertMaterial({ vertexColors: true }));
  const flock = ([[13.6, -45.2, 0.6], [10.6, -46.8, 2.4]] as const).map(([x, z, ry], i) => {
    const [g, head, b, l, h, m] = [new Group(), new Group(), new Round(), new Geo(), new Round(), new Geo()];
    sheep(b, l); sheepHead(h, m);
    moving(b, wool, g); moving(l, metal, g); moving(h, wool, head); moving(m, metal, head);
    g.add(head);
    g.position.set(x, topAt(GARDEN, x, z) + 0.02, z);
    g.rotation.y = ry;
    scene.add(g);
    return { head, i };
  });
  const bunnies = ([[GARDEN, 7.6, -48.9, 0.4, '#fbf7f0', '#ddd4dc'], [TREE, -30.6, -37.4, 1.4, '#d8b48c', '#b08a68'], [MAIN, 7.8, 8.6, -2.2, '#fbf7f0', '#ddd4dc'], [LOOK, -9.8, -68.4, 1.9, '#d8b48c', '#b08a68']] as const).map(([i, x, z, ry, a, b], k) => {
    const g = new Group();
    const body = new Round();
    rabbit(body, a, b);
    moving(body, wool, g);
    g.rotation.y = ry;
    scene.add(g);
    return { g, x, z, y: topAt(i, x, z) - 0.01, k };
  });
  // 養蜂人、在樹屋平台看書的人
  { const x = 17; const z = -47.6; stand({ hair: '#e8c98a', hairLight: '#f6e2b0', shirt: '#f2ead8', shirtShade: '#cdbf9f', acc: 3 }, 81, x, topAt(GARDEN, x, z), z, 0.6); }

  // ═══ 熱氣球 ═══
  const main = balloon(kit, { gores: ['#f39a84', '#fff4e4', '#8cc4e6', '#fff4e4'], belt: '#f2bf4f' });
  const pilot = makePerson({ hair: '#6a4030', hairLight: '#8d5a42', shirt: '#5f97c2', shirtShade: '#466f96', acc: 1 }, 88);
  scene.add(pilot.group);
  keep(pilot);
  const drifters: { b: Balloon; at: (now: number) => [number, number, number] }[] = [
    { b: balloon(kit, { gores: ['#f2bf4f', '#fff4e4', '#f7d98a', '#fff4e4'], belt: '#cf6f5d', scale: 0.85, far: mobile }), at: (n) => [-0.5 + Math.sin(n * 0.045) * 3.4, 8.2 + Math.sin(n * 0.16) * 1.1, -37 + Math.cos(n * 0.045) * 4] },
    { b: balloon(kit, { gores: ['#cf6f5d', '#ffd9c8', '#f39a84', '#ffeede'], belt: '#fff4e4', scale: 0.95, far: mobile }), at: (n) => [-36 + Math.sin(n * 0.038 + 1) * 3, 7.6 + Math.sin(n * 0.14 + 2) * 1.2, -11 + Math.cos(n * 0.038 + 1) * 3.4] },
    // 瞭望島的長椅前面：慢慢飄過去
    { b: balloon(kit, { gores: ['#8cc4e6', '#ffffff', '#5f97c2', '#ffffff'], belt: '#f2bf4f', dots: '#ffffff', scale: 1.15 }), at: (n) => [-7 + Math.sin(n * 0.032 - 0.5) * 21, 9.2 + Math.sin(n * 0.12) * 1.3, -104 - Math.cos(n * 0.05) * 5] },
    { b: balloon(kit, { gores: ['#b8a2f2', '#fff4e4'], belt: '#f59ab8', scale: 1.2, far: true }), at: (n) => [38 + Math.sin(n * 0.025) * 12, 9 + Math.sin(n * 0.1 + 4) * 1.5, 40 + Math.cos(n * 0.025) * 10] },
    { b: balloon(kit, { gores: ['#f59ab8', '#ffeef4', '#f7c873', '#ffeef4'], belt: '#ffffff', scale: 1.3, far: true }), at: (n) => [62 + Math.sin(n * 0.02 + 2) * 16, 14 + Math.sin(n * 0.09) * 2, -92 + Math.cos(n * 0.02) * 14] },
  ];
  const trip = voyage();
  const was = { now: -1, aboard: false, asked: false };
  const [here, ahead] = [new Vector3(), new Vector3()];
  let ry = Math.PI / 2;
  // 籃子裡的燈：跟著氣球走
  const glowAt = { x: MOOR.x, y: MOOR.y + 1.5, z: MOOR.z, r: 1.15 };
  lampsAt.push(glowAt);
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    trip.step(dt, was.aboard);
    const u = trip.st.d / LOOP_LEN;
    LOOP.getPointAt(Math.min(1, u), here);
    LOOP.getPointAt((u + 9 / LOOP_LEN) % 1, ahead);
    // 籃子慢慢轉到前進的方向，停下來的時候轉回碼頭
    const away = smooth(2, 16, trip.st.d) * smooth(2, 16, LOOP_LEN - trip.st.d);
    const want = away > 0 ? Math.atan2(ahead.x - here.x, ahead.z - here.z) + Math.PI : ry;
    let turn = want - ry;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    ry += turn * (1 - Math.exp(-dt * 0.55 * away));
    const rest = 1 - Math.min(1, trip.st.v / 1.2);
    main.put(here.x, here.y + Math.sin(now * 0.7) * (0.05 + 0.1 * (1 - rest)), here.z, ry, now);
    const l = main.at(0, 1.55, 0.5);
    glowAt.x = l.x; glowAt.y = l.y; glowAt.z = l.z;
  };
  // 坐著的人看的方向：前進的方向，經過島的時候往島那邊轉一點（島都在左手邊）
  let gaze = 0;
  const ride: Ride = {
    emoji: '🎈',
    title: { 'zh-TW': '搭熱氣球', 'en-US': 'Ride the balloon' },
    board: { x: 4.6, z: -8, r: 6.2, up: 2.7 },
    ready: () => !trip.st.out,
    seat(now) {
      was.asked = was.aboard = true;
      drive(now);
      const p = main.at(0.32, 0.02, -0.28);
      gaze = -ry - 0.95 * smooth(12, 40, trip.st.d) * smooth(6, 30, LOOP_LEN - trip.st.d);
      return { x: p.x, y: p.y, z: p.z, heading: gaze };
    },
    view: { dist: 4.4, up: 1.9, aim: 1.2 },
    stand: true,
  };

  // ═══ 天空、雲海、霧、遠方的島 ═══
  const air = airUniforms(kit);
  // 雲絲在正南方有一條接縫（角度從 π 跳到 -π），這裡坐著剛好會看到：東南那一段慢慢換成接得上的
  const heaven = dawnSky(kit, air).material as ShaderMaterial;
  heaven.fragmentShader = heaven.fragmentShader
    .replace('float n = fbm(', 'float turn = smoothstep(2.2, 3.1, az), cx = floor((az - 6.283185) * 240.) / 240.;\n        float n = fbm(')
    .replace('float m = smoothstep(.5', 'n = mix(n, fbm(vec2(cx * 2.2 + uTime * .004, cell.y * 21. + cx * 1.4)), turn); n2 = mix(n2, fbm(vec2(cx * 5. - uTime * .006 + 9., cell.y * 46.)), turn);\n        float m = smoothstep(.5');
  const sea = cloudSea(kit, air, { x: -10, z: -34, y: CLOUD_Y, yaw: 0, spread: Math.PI, reach: 520, puff: 27, lift: 14, speed: 1 });
  // 雲海的格子正中間空著一圈（給站在中間的世界用的）；這裡從高處看得到，把最裡面那圈收到中心補起來
  {
    const p = sea.mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) if (Math.hypot(p.getX(i) + 10, p.getZ(i) + 34) < 5.05) p.setXYZ(i, -10, p.getY(i), -34);
  }
  const halo = sunGlow(kit, air, 230, 250);
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  const banks: Bank[] = [];
  for (const i of [MAIN, TREE, LOOK, GARDEN]) for (let k = 0; k < (mobile ? 5 : 9); k += 1) { const a = r() * 6.28; const q = rimAt(i, a, 0.7 + r() * 0.7); banks.push(bank(q.x, CLOUD_Y + 4.4 + r() * 2.4, q.z, 13 + r() * 10, 4 + r() * 3, 0.9)); }
  for (let k = 0; k < (mobile ? 10 : 18); k += 1) { const a = (k / 18) * 6.28 * (mobile ? 1.8 : 1) + r() * 0.2; const d = 95 + r() * 190; banks.push(bank(-10 + Math.sin(a) * d, CLOUD_Y + 4 + r() * 4 + d * 0.014, -34 - Math.cos(a) * d, d * (0.24 + r() * 0.2), d * 0.045 + 3, 0.8)); }
  // 吊橋、石板底下飄過去的幾縷
  for (const [x, y, z, w] of [[-15, -7.4, -18, 15], [-10, -8.6, -26, 13], [-19, -6.6, -11, 11], [-13, -5.6, -50, 14], [-22, -6.4, -52, 13], [3, -8, -29, 16]] as const) banks.push(bank(x, y, z, w, w * 0.27, 0.9));
  const mist = mistBanks(kit, banks, { near: 10, drift: 4.5, order: -5 });
  // 島的影子落在雲上
  const shadeMat = keep(new MeshBasicMaterial({ map: soft, color: '#7f86c4', transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
  const shades = new InstancedMesh(flat, shadeMat, SHADES.length);
  SHADES.forEach(([x, z, a, b], i) => { dummy.position.set(x, SHADE_Y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(a * 2, 1, b * 2); dummy.updateMatrix(); shades.setMatrixAt(i, dummy.matrix); });
  shades.renderOrder = -6;
  scene.add(shades);
  keep(shades);
  // 遠方的小島
  const floatFar = <T extends Material>(m: T, key: string): T => { m.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += .14 * sin(uTime * .3 + instanceMatrix[3].x);'); }; m.customProgramCacheKey = () => `isle-far-${key}`; return m; };
  const farMat = floatFar(keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#000000') })), 'body');
  const farLit = floatFar(keep(new MeshBasicMaterial({ color: '#ffffff' })), 'lit');
  const FAR: [number, number, number, number, number][] = [];
  for (let i = 0; i < 27; i += 1) {
    const a = (i / 27) * Math.PI * 2 + (r() - 0.5) * 0.16;
    // 瞭望島前面留空，看得到一整片雲
    const d = 118 + 40 * Math.max(0, Math.cos(a)) ** 3 + ((i * 7) % 9) * 24 + r() * 20;
    FAR.push([-10 + Math.sin(a) * d, -7 + r() * 13 + d * 0.035, -34 - Math.cos(a) * d, 1.1 + r() * 1.1 + d * 0.0045, r() * 6.28]);
  }
  for (let k = 0; k < 3; k += 1) {
    const list = FAR.filter((_, i) => i % 3 === k);
    const { body, glow } = farIsle(k);
    for (const [g, m] of [[body, farMat], [glow, farLit]] as const) {
      if (g.empty) continue;
      const mesh = new InstancedMesh(keep(g.build()), m, list.length);
      list.forEach(([x, y, z, s, a], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
      mesh.frustumCulled = false;
      scene.add(mesh);
      keep(mesh);
    }
  }
  // 鳥：三三兩兩繞著島飛
  const birdMat = keep(new ShaderMaterial({
    side: DoubleSide, fog: false, uniforms: { uTime: time },
    vertexShader: `uniform float uTime; varying float vS; void main(){ float p = instanceMatrix[3].x; vec3 q = position; float beat = sin(uTime * 7. + p * 3.) * smoothstep(-.3, .5, sin(uTime * .6 + p)); q.y += abs(q.x) * (.18 + .55 * beat); vS = abs(position.x);
      float a = uTime * instanceMatrix[3].z + p; float d = instanceMatrix[0].x; float c = cos(a), s = sin(a); vec3 w = vec3(-10. + s * d, instanceMatrix[3].y + sin(uTime * .4 + p) * 1.6, -36. + c * d * 1.25);
      vec3 f = normalize(vec3(c, 0., -s * 1.25)); vec3 l = vec3(-f.z, 0., f.x); gl_Position = projectionMatrix * viewMatrix * vec4(w + l * q.x + vec3(0., q.y, 0.) + f * q.z, 1.); }`,
    fragmentShader: 'varying float vS; void main(){ gl_FragColor = vec4(mix(vec3(.98, .97, 1.), vec3(.66, .68, .84), smoothstep(.3, .75, vS)), 1.); }',
  }));
  const wing = new Geo();
  for (const s of [-1, 1]) wing.quad([[0, 0, 0.16], [s * 0.42, 0, 0.12], [s * 0.42, 0, -0.1], [0, 0, -0.14]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  for (const s of [-1, 1]) wing.quad([[s * 0.42, 0, 0.12], [s * 0.86, 0, -0.1], [s * 0.86, 0, -0.14], [s * 0.42, 0, -0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  const birds = new InstancedMesh(keep(wing.build()), birdMat, 15);
  for (let i = 0; i < 15; i += 1) { const gang = Math.floor(i / 5); dummy.matrix.identity(); const e = dummy.matrix.elements; e[0] = 27 + gang * 14 + (i % 5) * 1.6; e[12] = gang * 2.1 + (i % 5) * 0.045 * (i % 2 ? 1 : 1.6); e[13] = 6 + gang * 3.4 + (i % 3) * 0.7; e[14] = 0.11 - gang * 0.025; birds.setMatrixAt(i, dummy.matrix); }
  birds.frustumCulled = false;
  birds.userData.ghost = true;
  scene.add(birds);
  keep(birds);
  // 晚上：塔頂慢慢轉的光、流星
  const beamMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float y = abs(vUv.y * 2. - 1.); float a = pow(max(0., 1. - y), 1.6) * pow(max(0., 1. - vUv.x), 1.5) * smoothstep(0., .04, vUv.x); gl_FragColor = vec4(vec3(1., .84, .56) * a * .42, 1.); }',
  }));
  const beam = new Group();
  { const g = new Geo(); for (const s of [1, -1]) for (const v of [0, 1]) { const w = (k: number): [number, number, number] => (v ? [0, k, 0] : [0, 0, k]); const [a, b] = [w(0.25), w(3.4)]; const at = (x: number, q: number[], k: number): [number, number, number] => [x * s, q[1]! * k, q[2]! * k]; g.quad([at(0.6, a, -1), at(38, b, -1), at(38, b, 1), at(0.6, a, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]); } moving(g, beamMat, beam); }
  beam.position.set(TOWER.x, LOOK.y + 8.65, TOWER.z);
  beam.rotation.order = 'YXZ';
  scene.add(beam);
  const meteorMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float a = pow(max(0., vUv.x), 2.2) * max(0., 1. - abs(vUv.y * 2. - 1.)); gl_FragColor = vec4(vec3(1.5, 1.6, 2.) * a * uA, 1.); }',
  }));
  const meteor = new Mesh(keep(new PlaneGeometry(46, 0.9)), meteorMat);
  meteor.frustumCulled = false;
  meteor.userData.moves = true;
  scene.add(meteor);

  // 晚上地上的光
  const pools: [number, number, number, number, string][] = [];
  for (const s of STALLS) { t.at(s.x, topAt(MAIN, s.x, s.z), s.z, s.ry); const q = t.world(0, 0.06, 1.7); pools.push([q.x, q.y, q.z, 5, '#ffa85a']); }
  for (const [x, z] of posts) pools.push([x, topAt(MAIN, x, z) + 0.06, z, 5, '#ffa85a']);
  t.at(BOOTH.x, 0, BOOTH.z, BOOTH.ry);
  { const q = t.world(0.3, 0.08, 2.6); pools.push([q.x, q.y, q.z, 5.4, '#ffa85a'], [6, 0.1, -10.6, 4, '#ffa85a'], [9.2, 0.1, -15.9, 3.8, '#ffa85a']); }
  pools.push([-26.4, 1.7, -31.5, 5, '#ffb468'], [-26.4, 1.7, -36, 5, '#ffb468'], [-11.8, 6.08, -61, 5, '#ffa85a'], [-1.2, 6.08, -69.6, 5, '#ffa85a'], [-12.2, 6.08, -69.4, 5, '#ffa85a'], [-11.4, 6.08, -65.8, 5, '#ffa85a'], [8.6, 0.72, -47.2, 5, '#ffa85a'], [16, 0.72, -44.4, 5, '#ffa85a'], [BRIDGE.a.x, 0.06, BRIDGE.a.z + 0.8, 4, '#ffa85a'], [BRIDGE.b.x - 0.6, 1.68, BRIDGE.b.z - 1, 4, '#ffa85a']);
  for (const [x, y, z, c] of bells) pools.push([x, y, z, 2.1, c]);
  const poolMat = keep(new MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const pool = new InstancedMesh(flat, poolMat, pools.length);
  pools.forEach(([x, y, z, w, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, 1, w); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); pool.setColorAt(i, new Color(c)); });
  pool.userData.ghost = true;
  scene.add(pool);
  keep(pool);
  const steamy = steam(kit, spots, 6, 22);

  let last = 0;
  let dark = false;
  return {
    seats,
    shops,
    rides: [ride],
    setNight(v) {
      dark = v;
      setAir(air, v ? AIR_NIGHT : AIR_DAY);
      for (const b of [main, ...drifters.map((d) => d.b)]) b.setNight(v);
      if (v) windows.color.setRGB(15, 8.6, 1.5); else windows.color.set('#ffffff');
      if (v) panes.color.setRGB(17, 9.4, 1.7); else panes.color.set('#ffffff');
      if (v) lens.color.setRGB(4.2, 2.8, 1.2); else lens.color.set('#fff0c0');
      if (v) farLit.color.setRGB(3, 1.8, 0.75); else farLit.color.set('#7f88b0');
      farMat.emissive.set(v ? '#161c40' : '#000000');
      rockMat.emissive.set(v ? '#0c1028' : '#1c1830');
      signMat.emissiveIntensity = v ? 0.5 : 0.08;
      bulbMat.emissiveIntensity = v ? 2.8 : 0.12;
      bellMat.emissive.set(v ? '#8e96ee' : '#000000');
      if (v) tint.value.setRGB(0.42, 0.5, 0.86); else tint.value.setRGB(1, 1, 1);
      mist.set(v ? '#8a9cdc' : '#ffffff', v ? '#38447e' : '#c6caec', v ? 0.3 : 0.5);
      shadeMat.color.set(v ? '#161c4c' : '#7f86c4');
      ringMat.opacity = v ? 0.55 : 0.16;
      steamy.material.color.set(v ? '#c8b8d8' : '#ffffff');
      steamy.material.opacity = v ? 0.26 : 0.4;
      pool.visible = beam.visible = meteor.visible = v;
      birds.visible = !v;
    },
    update(now, me, camera, night) {
      const dt = last ? Math.min(0.05, Math.max(0, now - last)) : 0;
      last = now;
      if (!was.asked) was.aboard = false;
      drive(now);
      was.asked = false;
      // 吊橋：有人走在上面晃得大一點
      swing.t = now;
      swing.k += ((onBridge(me.s) ? 0.085 : 0.035) - swing.k) * (1 - Math.exp(-dt * 1.2));
      uK.value = swing.k;
      // 石板：踩到的那塊沉一點、亮起來，走過以後慢慢暗
      const on = onStones(me.s) && !was.aboard ? stoneAtS(me.s) : -1;
      slabAt.forEach((q, k) => {
        const own = k < STONES.n;
        if (own) press[k] = press[k]! + ((k === on ? 1 : 0) - press[k]!) * (1 - Math.exp(-dt * (k === on ? 9 : 1.1)));
        const u = own ? 0 : (k - STONES.n + 0.5) / EXTRA;
        const y = own ? stoneY(k, now) : GARDEN.y + (LOOK.y - GARDEN.y) * u + Math.sin(now * 0.7 + k) * 0.08;
        dummy.position.set(q.x, y, q.z);
        dummy.rotation.set(0, q.ry, 0);
        dummy.scale.set(q.k, 1, q.k);
        dummy.updateMatrix();
        slabs.setMatrixAt(k, dummy.matrix);
        dummy.position.y = y + 0.022;
        dummy.rotation.y = k * 0.7;
        dummy.scale.set(1.3 * q.k, 1, 1.3 * q.k);
        dummy.updateMatrix();
        runes.setMatrixAt(k, dummy.matrix);
        const lit = (own ? press[k]! : 0) * 1.5 + 0.16 * Math.sin(now * 1.3 - k * 0.7);
        runes.setColorAt(k, dark ? cyan.setRGB(0.55 + lit * 0.7, 1.5 + lit * 1.4, 2.1 + lit * 1.6) : cyan.setRGB(0.2 + lit * 0.4, 0.58 + lit * 0.7, 0.78 + lit * 0.7));
        dummy.position.y = y - 0.12;
        dummy.scale.set(3.6 * q.k, 1, 3.6 * q.k);
        dummy.updateMatrix();
        halos.setMatrixAt(k, dummy.matrix);
        halos.setColorAt(k, cyan.setRGB(0.3 + lit * 0.3, 0.72 + lit * 0.5, 1 + lit * 0.5));
      });
      for (const m of [slabs, runes, halos]) m.instanceMatrix.needsUpdate = true;
      for (const m of [runes, halos]) if (m.instanceColor) m.instanceColor.needsUpdate = true;

      sails.rotation.z = -now * 0.75;
      swingSeat.rotation.set(Math.sin(now * 1.25) * 0.24, 0.5, 0);
      chimes.rotation.set(Math.sin(now * 1.7) * 0.07, CHIMES.ry, Math.sin(now * 1.1 + 1) * 0.05);
      beam.rotation.y = now * 0.22;
      for (const s of flock) { const eat = smooth(-0.2, 0.5, Math.sin(now * 0.35 + s.i * 2.4)); s.head.position.set(0, 0.86 - 0.42 * eat, 0.52 + 0.06 * eat); s.head.rotation.set(0.15 + 0.75 * eat + Math.sin(now * 5) * 0.05 * eat, Math.sin(now * 0.6 + s.i) * 0.4 * (1 - eat), 0); }
      for (const b of bunnies) { const u = (now * 0.5 + b.k * 0.37) % 4; const hop = u < 1 ? Math.abs(Math.sin(u * Math.PI * 2)) : 0; const side = Math.floor((now * 0.5 + b.k * 0.37) / 4) % 2 ? 1 : -1; const k = side * (Math.min(1, u) - 0.5) * 0.9; b.g.position.set(b.x + Math.sin(b.g.rotation.y) * k * side, b.y + hop * 0.16, b.z + Math.cos(b.g.rotation.y) * k * side); }
      drifters.forEach(({ b, at }, i) => { const [x, y, z] = at(now); b.put(x, y, z, now * 0.03 + i, now); });
      for (const k of keepers) {
        const gap = Math.hypot(k.x - camera.position.x, k.z - camera.position.z);
        k.person.group.visible = gap < k.near;
        if (gap < k.near) k.person.update(k.x, k.y, k.z, k.h + Math.sin(now * 0.3 + k.x) * 0.16, false, 0, now, dt, k.sit);
      }
      {
        const p = main.at(-0.46, 0.02, 0.24);
        const gap = Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
        pilot.group.visible = gap < 42;
        if (gap < 42) pilot.update(p.x, p.y, p.z, -ry + 0.5, false, 0, now, dt);
      }
      if (night) {
        const u = (now % 11) / 1.1;
        const n = Math.floor(now / 11);
        meteorMat.uniforms.uA!.value = u < 1 ? Math.sin(u * Math.PI) : 0;
        const a = Math.sin(n * 7.3) * 1.1;
        meteor.position.set(camera.position.x + Math.sin(a) * 260 + u * 60, camera.position.y + 118 - u * 34, camera.position.z - Math.cos(a) * 260);
        meteor.lookAt(camera.position.x, camera.position.y, camera.position.z);
        meteor.rotateZ(-0.5);
      }
      halo.update(camera, night ? 0.5 : 0.75, night ? 0.15 : 0.7);
      steamy.update(now, me, camera);
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-8, 2, -30],
  shadow: [50, 34],
  far: 640,
  farBlur: 0.3,
  start: 1.4,
  end: LENGTH - 0.6,
  margin: (s) => (onBridge(s) || onStones(s) ? 0.62 : 0.55),
  sitRange: 3.6,
  stepY,
  lampColor: '#ffb86a',
  nightDust: '#a8dcff',
  dayDust: '#fff4e0',
  visitors: { shirts: [1, 3, 5], from: 3, span: 16, lat: 1.6 },
  leaves: ['#ffd6e4', '#fff4f8', '#a5da7e'],
  drifting: (s) => (onBridge(s) || onStones(s) ? 0.25 : s > BRIDGE.to && s < STONES.from ? 1 : 0.5),
  beams: 0,
  build,
};
