// 阿里山：森林鐵路的木造月台（紅色小火車）→ 沿著鐵軌走進霧裡的檜木林 → 木棧道繞上去 → 神木 → 觀日台看雲海和玉山日出。
// 座位（跟 2D 同一組編號）：棧道旁的長椅 4、5；觀日台的長椅 6、7；月台的兩張木桌 8～11。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3, type FogExp2,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Plants } from '../build';
import { airUniforms, cloudSea, dawnSky, lightShafts, mistBanks, setAir, sunGlow, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { layTrack, poseOn } from '../rail';
import { stalls, type StallDef } from '../stall';
import { woodTexture } from '../textures';
import {
  COACH, COUPLE, LAND, LOCO, Loft, Parts, SACRED, STACK, TABLES, ballastTexture, bench, boardwalk, cards, cherryTexture, coach, cypressBark, cypressTexture, forest, giants, loco, mossTexture, newCar, onTrail, openCar, OPEN_SEAT, pheasant, plankTexture, platform,
  ridges, signTexture, table, tileRoofTexture, trailTexture, type Car, type Spot,
} from './alishanBuild';
import { LENGTH, PATH, TRACK, VIEW_S, deepAt, frameAt, groundAt, halfWidth, heightAt, nearest, openAt, rim, stepY, toWorld } from './alishanPath';

const DAY: Mood = { sun: '#ffc88a', sunI: 4.5, sky: '#cfe0f2', ground: '#8f8468', hemi: 2.25, fog: '#cfc6c0', fogD: 0.011, top: '#6f9ccc', horizon: '#ffd2a0', exposure: 0.98, bloom: 0.5, fill: 1.15 };
const NIGHT: Mood = { sun: '#9fbcff', sunI: 1.05, sky: '#4f70ae', ground: '#34424a', hemi: 1.3, fog: '#1b2f4c', fogD: 0.013, top: '#0a1430', horizon: '#26406a', exposure: 1.1, bloom: 0.8, fill: 0.24 };
// 照在東西上的光比畫面上的太陽高，影子才不會拖太長
const SUN: [number, number, number] = [-0.8, 0.52, 0.14];
const DAWN: AirColors = {
  top: '#4a83c6', mid: '#d9b8b8', hor: '#ffc684', away: '#c0b8cc', glow: '#ff9c44', streak: '#ffb890', disk: [3.6, 2.7, 1.5], size: 0.037, at: [-1, 0.079, -0.085],
  lit: '#ffe0b6', shade: '#a096bf', deep: '#5d6da6', rim: '#ffb058', stars: 0,
};
const MOON: AirColors = {
  top: '#081029', mid: '#13244c', hor: '#33507f', away: '#1a2c52', glow: '#46639c', streak: '#2c4272', disk: [2.3, 2.35, 2.2], size: 0.026, at: [-1, 0.185, 0.43],
  lit: '#8ea9dc', shade: '#33487e', deep: '#17254e', rim: '#7f9cd8', stars: 1,
};
// 霧的顏色和濃度：月台、森林裡、觀日台
const AIR = {
  day: { fog: ['#d9cdc4', '#a9c3c8', '#eec3a0'], d: [0.0105, 0.033, 0.0042], mist: ['#ffe6cc', '#d6e6e6', '#ffdcb8'], dark: ['#dcc6bc', '#9fbcc4', '#d8b0a8'], k: [0.2, 0.42, 0.12] },
  night: { fog: ['#1c3050', '#28495f', '#1c2f56'], d: [0.012, 0.026, 0.0042], mist: ['#3c5880', '#4a7088', '#40609a'], dark: ['#243a5c', '#2c4a62', '#2c4474'], k: [0.12, 0.24, 0.08] },
} as const;
const CLOUD_Y = -10;

// ── 小火車的時刻表：進來先停 26 秒 → 鳴笛、往森林開走 → 過一會兒再開回來 ──
const CYCLE = 108;
const RUN = 88;
const HOME = 45.5;
function trainAt(t: number): { d: number; v: number; gone: boolean } {
  const u = t % CYCLE;
  const pull = (k: number) => k * k * (1.6 - 0.6 * k);
  if (u < 26) return { d: 0, v: 0, gone: false };
  if (u < 52) { const k = (u - 26) / 26; return { d: RUN * pull(k), v: 1, gone: false }; }
  if (u < 60) return { d: RUN, v: 0, gone: true };
  if (u < 86) { const k = 1 - (u - 60) / 26; return { d: RUN * pull(k), v: -1, gone: false }; }
  return { d: 0, v: 0, gone: false };
}

function ground(kit: Kit): void {
  const [X0, X1, Z0, Z1] = LAND;
  const S = 0.85;
  const [nx, nz] = [Math.round((X1 - X0) / S), Math.round((Z0 - Z1) / S)];
  const [pos, mix, tint, idx]: number[][] = [[], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [X0 + ((X1 - X0) * i) / nx, Z0 + ((Z1 - Z0) * j) / nz];
    const n = nearest(x, z);
    pos!.push(x, groundAt(x, z, n), z);
    const near = Math.min(1, Math.max(0, (halfWidth(n.s) + 0.3 + noise(x * 0.8, z * 0.8) * 0.5 - n.dist) / 0.9));
    mix!.push(near * onTrail(n.s));
    const k = 0.86 + noise(x * 0.19 + 4, z * 0.19) * 0.17 + noise(x * 0.8, z * 0.8 + 7) * 0.08;
    tint!.push(k, k, k * 0.95);
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; idx!.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos!, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint!, 3));
  g.setAttribute('aPath', new Float32BufferAttribute(mix!, 1));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos!.length / 3) * 2), 2));
  g.setIndex(idx!);
  g.computeVertexNormals();
  kit.add(g, kit.groundMat(mossTexture(), trailTexture()), false);
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, leafy, lampsAt, solid, time, mobile } = kit;
  const r = seeded(1912);
  ground(kit);
  const t = new Parts();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  platform(t, lampsAt, solid);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  const yawAt = (s: number) => { const f = frameAt(s); return Math.atan2(f.tx, -f.tz); };
  // 站在 (s, lat) 面朝 yaw（跟鏡頭同一種角度）放一張椅子
  const sit = (s: number, lat: number, yaw: number, first: number, wide: number, y: number, view: Omit<SeatSpot['view'], 'yaw'>, look = yaw) => {
    const q = toWorld(s, lat);
    const face = Math.PI - yaw;
    t.at(q.x, y, q.z, face);
    [-wide, wide].forEach((dx, i) => { const v = t.world(dx, 0.48, 0.02); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view: { yaw: look, ...view } }); });
  };
  // 棧道旁：木棧道往外凸一小塊，看對面霧裡的巨木
  const REST_S = 58.6;
  sit(REST_S, -2.05, yawAt(REST_S) + 1.25, 4, 0.45, heightAt(REST_S), { dist: 4.4, up: 1.35, aim: 1.75 }, yawAt(REST_S) + 0.98);
  bench(t);
  {
    const f = frameAt(REST_S);
    const q = toWorld(REST_S, -2.2);
    for (let k = 0; k < 9; k += 1) { t.wood.at(q.x + f.tx * (k - 4) * 0.3, heightAt(REST_S) - 0.012, q.z + f.tz * (k - 4) * 0.3, Math.atan2(-f.tx, -f.tz)); t.wood.box(0, -0.05, 0, 1.75, 0.09, 0.29, { color: k % 2 ? '#a38264' : '#97775a', along: true }); }
  }
  // 觀日台：正對太陽和雲海
  const VIEW = LENGTH - 3.1;
  sit(VIEW, -1.7, -Math.PI / 2, 6, 0.45, heightAt(VIEW), { dist: 4.5, up: 2.05, aim: 1.42 }, -Math.PI / 2 + 0.05);
  bench(t);
  solid.push({ ...toWorld(VIEW, -1.7), r: 1 });
  TABLES.forEach((s, k) => {
    sit(s, -3.75, Math.PI / 2, 8 + k * 2, 0.4, 0, { dist: 4.4, up: 1.4, aim: 1.05 }, Math.PI / 2 + (k ? 0.62 : 0.5));
    table(t, k);
  });
  const glows = boardwalk(t, lampsAt, [{ s: REST_S, side: -1 }]);

  // ── 森林 ──
  const L = new Loft();
  const [leaf, blossom, card] = [new Geo(), new Geo(), new Geo()];
  const sitSpots: Spot[] = [{ ...toWorld(REST_S, -2.6), r: 2.4 }, { ...toWorld(REST_S - 2.4, -5.4), r: 1.7 }, { x: -9.7, z: -60.9, r: 1.3 }, { x: -7.6, z: -59.2, r: 1.2 }];
  forest(L, leaf, blossom, card, plants, [...solid, ...sitSpots], mobile);

  // ── 鐵軌 ──
  const track = { stone: new Geo(0.8), wood: new Geo(1.2), steel: new Geo() };
  layTrack(track, TRACK, { to: TRACK.LENGTH - 8 });

  // ── 材質 ──
  // 晚上神木腳下有燈往上打
  const up = { value: 0 };
  add(L.build(), thin(lambert(cypressBark()), 'cypress', (sh) => {
    sh.uniforms.uUp = up;
    sh.vertexShader = `varying vec3 vAt;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position;');
    sh.fragmentShader = `uniform float uUp;\nvarying vec3 vAt;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float du = distance(vAt.xz, vec2(${SACRED.x.toFixed(2)}, ${SACRED.z.toFixed(2)})); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .66, .34) * uUp * (1. - smoothstep(3.6, 7., du)) * exp(-max(0., vAt.y - 3.6) * .13) * (.55 + .45 * smoothstep(-5., 4., vAt.z - (${SACRED.z.toFixed(2)}))); }`);
  }));
  const leafMat = leafy(cypressTexture(), 0.043);
  add(leaf.build(), leafMat, false);
  add(blossom.build(), leafy(cherryTexture(), 0.033), false);
  add(card.build(), cards(kit), false, false);
  kit.addPlants(plants);
  const wood = building(woodTexture());
  add(t.wood.build(), wood);
  add(t.plank.build(), building(plankTexture()));
  add(t.stone.build(), building(ballastTexture()));
  add(t.roof.build(), building(tileRoofTexture()));
  add(t.paint.build(), building(null));
  add(t.lamp.build(), kit.lampMat, false, false);
  const glow = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), glow, false, false);
  const signs = signTexture();
  const signMat = lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  add(track.stone.build(), lambert(ballastTexture()), false);
  add(track.wood.build(), lambert(woodTexture()), false);
  const steel = keep(new MeshLambertMaterial({ vertexColors: true }));
  add(track.steel.build(), steel, false);

  // ── 攤車：月台兩頭、神木前、觀日台 ──
  const cart = (shop: number, s: number, lat: number, ry: number, name: string, awning: string, goods: string[], ware: NonNullable<StallDef['ware']>, keeper: NonNullable<StallDef['keeper']>): StallDef => {
    const q = toWorld(s, lat);
    return { shop, x: q.x, y: stepY(s), z: q.z, ry, name, awning, goods, ware, keeper };
  };
  const carts = stalls(kit, [
    cart(1, 24.9, -3.7, Math.PI / 2, '竹筒飯', '#4f8a3c', ['#7ab86a'], 'tube', [1, 4, 1, 4]),
    cart(0, 78.2, 2.55, -yawAt(78.2) - Math.PI / 2, '高山愛玉', '#d9a01a', ['#f6e08a', '#f2d670', '#ffe9a0'], 'bowl', [0, 5, 0, 2]),
    cart(3, VIEW_S + 1.9, 3.9, Math.PI, '高山茶', '#2a7a46', ['#c9a83a', '#b8c860'], 'cup', [3, 3, 1, 0]),
    cart(2, 1.6, -3.6, Math.PI / 2, '阿里山咖啡', '#7a4a2a', ['#4a2e1c', '#6a4428'], 'cup', [2, 2, 0, 1]),
  ]);

  // ── 小火車：車頭在下坡那頭，把兩節客車和最前面的觀光敞車推上山 ──
  const painted = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#3a0a0e') }));
  const glass = keep(new MeshBasicMaterial({ color: '#53646e' }));
  const head = keep(new MeshBasicMaterial({ color: '#fff3dc' }));
  const carMeshes = (make: (c: Car) => void) => {
    const c = newCar();
    make(c);
    return [[c.body, painted], [c.glass, glass], [c.lamp, head], [c.sign, signMat]].flatMap(([g, m]) => ((g as Geo).empty ? [] : [{ g: keep((g as Geo).build()), m: m as MeshLambertMaterial | MeshBasicMaterial }]));
  };
  const [engineParts, coachParts, openParts] = [carMeshes(loco), carMeshes(coach), carMeshes(openCar)];
  const shadowMat = keep(new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.34, depthWrite: false }));
  const shadowGeo = keep(new PlaneGeometry(1.9, 6.1).rotateX(-Math.PI / 2).translate(0, -0.1, 0));
  const cars = [0, 1, 2, 3].map((k) => {
    const meshes = [...(k === 3 ? openParts : k ? coachParts : engineParts), { g: shadowGeo, m: shadowMat }].map(({ g, m }) => { const mesh = new Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.userData.moves = true; mesh.receiveShadow = m === painted; scene.add(mesh); return mesh; });
    return { meshes, at: k ? LOCO + COUPLE + (k - 1) * (COACH + COUPLE) + COACH / 2 : LOCO / 2 };
  });
  // 車頭燈照出去的光（晚上、霧裡）
  const beamMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uK: { value: 0.2 } },
    vertexShader: 'varying float vZ; varying vec3 vN, vV; void main(){ vZ = position.z; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uK; varying float vZ; varying vec3 vN, vV; void main(){ float a = pow(abs(dot(normalize(vN), normalize(vV))) + .0001, 1.6) * pow(max(0., 1. - vZ), 1.8) * uK; gl_FragColor = vec4(vec3(1., .86, .6) * a, 1.); }',
  }));
  const coneGeo = new BufferGeometry();
  {
    const [p, n, ix]: number[][] = [[], [], []];
    for (let i = 0; i <= 20; i += 1) { const a = (i / 20) * Math.PI * 2; for (const k of [0, 1]) { p!.push(Math.sin(a) * (0.14 + k * 1.5), Math.cos(a) * (0.14 + k * 1.5) - k * 0.5, k); n!.push(Math.sin(a), Math.cos(a), 0); } if (i < 20) ix!.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
    coneGeo.setAttribute('position', new Float32BufferAttribute(p!, 3));
    coneGeo.setAttribute('normal', new Float32BufferAttribute(n!, 3));
    coneGeo.setIndex(ix!);
  }
  const beam = new Mesh(keep(coneGeo), beamMat);
  beam.matrixAutoUpdate = false;
  beam.frustumCulled = false;
  scene.add(beam);
  // 白煙：每一團記得自己是什麼時候、從哪裡冒出來的
  const PUFFS = mobile ? 34 : 54;
  const smokeMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uLit: { value: new Color() }, uDark: { value: new Color() } },
    // 每一團：位置在矩陣第四欄、大小在第一格、濃度在第二格、轉多少在第三格
    vertexShader: `varying vec2 vP; varying float vA, vS; void main(){
      vec4 c = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); vP = uv * 2. - 1.; vA = instanceMatrix[1][1] * smoothstep(.6, 2.4, -c.z); vS = instanceMatrix[2][2];
      c.xy += position.xy * instanceMatrix[0][0] * 2.; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform vec3 uLit, uDark; varying vec2 vP; varying float vA, vS;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        float n = vn(vP * 2.2 + vS * 17.) * .6 + vn(vP * 5. + vS * 31.) * .4;
        float a = (1. - smoothstep(.25, 1., length(vP) + (n - .5) * .7)) * vA;
        if (a < .01) discard;
        gl_FragColor = vec4(mix(uDark, uLit, clamp(.55 + .45 * vP.y - .3 * vP.x + (n - .5) * .7, 0., 1.)), a);
      }`,
  }));
  const smoke = new InstancedMesh(keep(new PlaneGeometry(1, 1)), smokeMat, PUFFS);
  smoke.frustumCulled = false;
  scene.add(smoke);
  keep(smoke);

  // ── 天空、雲海、山、光、霧 ──
  const air = airUniforms(kit);
  dawnSky(kit, air);
  const eye = { x: -34, z: -57 };
  const mountains = ridges(kit, air, eye, CLOUD_Y - 14);
  const sea = cloudSea(kit, air, { x: -30, z: -57, y: CLOUD_Y, yaw: -Math.PI / 2, spread: 2.05, reach: 520, puff: 36, lift: 17, speed: 1.1, land: (x, z) => (x > -62 ? groundAt(x, z) : -60) });
  const halo = sunGlow(kit, air, 230, 250);
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  // 森林裡一層一層的霧（路中間矮一點、淡一點）
  const N = mobile ? 26 : 44;
  const inWoods = mistBanks(kit, Array.from({ length: N }, (_, i) => {
    const s = 26 + (i / N) * 64 + r() * 2;
    const lat = (i % 2 ? 1 : -1) * (i % 5 === 0 ? 1.5 : 5 + r() * 9);
    const q = toWorld(s, lat);
    const h = 2.4 + r() * 2.8;
    return bank(q.x, groundAt(q.x, q.z) + h * 0.42, q.z, 9 + r() * 8, h, i % 5 === 0 ? 0.55 : 1);
  }), { near: 9, drift: 2.6 });
  // 懸崖邊：雲一陣一陣湧上來；遠的雲頂上再飄幾朵
  const shore = mistBanks(kit, [
    ...Array.from({ length: mobile ? 16 : 26 }, (_, i) => { const z = -57 + (i - 12) * 6.4 * (mobile ? 1.6 : 1) + r() * 4; const x = rim(z) - 4 - r() * 13; return bank(x, CLOUD_Y + 2.6 + r() * 3, z, 16 + r() * 16, 5 + r() * 4, 0.9); }),
    ...Array.from({ length: 18 }, (_, i) => { const a = -Math.PI / 2 + (i / 17 - 0.5) * 2.3; const d = 90 + r() * 170; return bank(eye.x + Math.sin(a) * d, CLOUD_Y + 3 + r() * 3 + d * 0.012, eye.z - Math.cos(a) * d, d * (0.26 + r() * 0.2), d * 0.045 + 2, 0.8); }),
  ], { near: 12, drift: 5, order: -4 });
  const rays: Bank[] = [];
  for (let i = 0; i < 30; i += 1) {
    const s = 29 + (i / 30) * 58 + r() * 1.6;
    const q = toWorld(s, (r() - 0.42) * 10);
    rays.push({ x: q.x, y: groundAt(q.x, q.z) - 0.4, z: q.z, w: 0.7 + r() * 2.1, h: 19 + r() * 6, p: r() * 9, k: 0.45 + r() * 0.75 });
  }
  // 照在神木身上的幾道
  for (const [x, z, w] of [[-10.6, -62.6, 1.6], [-8.4, -61.4, 2.4], [-4.2, -61, 1.4], [-2.2, -63.4, 2]] as const) rays.push({ x, y: groundAt(x, z), z, w, h: 26, p: x, k: 1.1 });
  const shafts = lightShafts(kit, rays, SUN);

  // ── 晚上：小燈腳下的光、螢火蟲 ──
  const dummy = new Object3D();
  const poolMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ float a = max(0., 1. - length(vP)); gl_FragColor = vec4(vec3(1., .56, .2) * a * a * .5, 1.); }',
  }));
  const pools = new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), poolMat, glows.length);
  glows.forEach((v, i) => { dummy.position.copy(v); dummy.rotation.set(0, 0, 0); dummy.scale.set(2.9, 1, 2.9); dummy.updateMatrix(); pools.setMatrixAt(i, dummy.matrix); });
  pools.computeBoundingSphere();
  scene.add(pools);
  keep(pools);
  const FLIES = mobile ? 90 : 170;
  const flyG = keep(new BufferGeometry());
  {
    const [p, k]: number[][] = [[], []];
    for (let i = 0; i < FLIES; i += 1) { const s = 30 + r() * 60; const q = toWorld(s, (r() < 0.5 ? -1 : 1) * (halfWidth(s) + 0.4 + r() * 7)); p!.push(q.x, groundAt(q.x, q.z) + 0.3 + r() * 1.9, q.z); k!.push(r() * 30); }
    flyG.setAttribute('position', new Float32BufferAttribute(p!, 3));
    flyG.setAttribute('aP', new Float32BufferAttribute(k!, 1));
  }
  const flies = new Points(flyG, keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uTime: time },
    vertexShader: `attribute float aP; uniform float uTime; varying float vK; void main(){
      vec3 q = position + vec3(sin(uTime * .5 + aP), sin(uTime * .8 + aP * 2.) * .4, cos(uTime * .43 + aP * 1.3)) * .7;
      vec4 v = viewMatrix * vec4(q, 1.); vK = pow(.5 + .5 * sin(uTime * 1.5 + aP * 4.), 3.) * smoothstep(1.2, 3., -v.z);
      gl_Position = projectionMatrix * v; gl_PointSize = clamp(projectionMatrix[1][1] * 95. / -v.z, 2., 26.); }`,
    fragmentShader: 'varying float vK; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = ((1. - smoothstep(.2, .34, d)) * 1.6 + pow(max(0., 1. - d), 2.) * .55) * vK; gl_FragColor = vec4(vec3(.8, 1.15, .32) * a, 1.); }',
  })));
  flies.frustumCulled = false;
  scene.add(flies);

  // ── 帝雉：兩隻，在小路和棧道旁邊慢慢走、低頭啄 ──
  const shape = pheasant();
  const [bodyG, headG, legG] = [keep(shape.body.build()), keep(shape.head.build()), keep(shape.leg.build())];
  const feather = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#0c1230') }));
  const birds = [{ s: 35, lat: -1.95, run: 1.9, p: 0 }, { s: 52.6, lat: -2.35, run: 1.3, p: 9 }, { s: 31.4, lat: -2.2, run: 1, p: 17 }].map((b) => {
    const parts = [new Mesh(bodyG, feather), new Mesh(headG, feather), new Mesh(legG, feather), new Mesh(legG, feather)];
    const o = new Object3D();
    parts.forEach((m) => { m.receiveShadow = true; o.add(m); });
    parts[1]!.position.set(0, 0.32, 0.13);
    parts[2]!.position.set(-0.045, 0.2, 0.02);
    parts[3]!.position.set(0.045, 0.2, 0.02);
    o.scale.setScalar(1.15);
    scene.add(o);
    return { ...b, o, parts };
  });
  // 觀日台前面飛過的一群小鳥
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.1, 0, 0, 0.16, 0.5, 0.2, -0.05, 0, 0, 0.16, 0, 0, -0.1, -0.5, 0.2, -0.05, 0, 0, 0.26, 0.05, 0, -0.24, -0.05, 0, -0.24], 3));
  wing.computeVertexNormals();
  const swiftMat = keep(new MeshBasicMaterial({ color: '#4a4058', side: DoubleSide, fog: false }));
  const swifts = new InstancedMesh(wing, swiftMat, 11);
  swifts.frustumCulled = false;
  scene.add(swifts);
  keep(swifts);

  // ── 每一幀 ──
  const [ca, cb] = [new Color(), new Color()];
  const mixed = (list: readonly string[], deep: number, open: number, out: Color) => out.set(list[0]!).lerp(cb.set(list[1]!), deep).lerp(cb.set(list[2]!), open);
  const mist = new Color();
  const dark = new Color();
  const m4 = new Matrix4();
  const base = new Matrix4();
  const tip = new Vector3();
  let begin = -1;
  const stackAt = (when: number, out: Vector3) => { const q = poseOn(TRACK, HOME + trainAt(when).d + LOCO / 2, 1.55, -1); dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.ry, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); return out.set(...STACK).applyMatrix4(dummy.matrix); };
  // 搭車：坐在最前面的敞車裡，跟著開進森林再回來
  const rideCar = cars[3]!;
  const gate = poseOn(TRACK, HOME + rideCar.at, 2, -1);
  let aboard = false;
  const trainRide: Ride = {
    emoji: '🚂',
    title: { 'zh-TW': '搭森林小火車', 'en-US': 'Ride the forest train' },
    board: { x: gate.x - 1.9, z: gate.z, r: 3, up: 2.6 },
    ready: (now) => begin >= 0 && (now - begin) % CYCLE < 25,
    seat(now) {
      aboard = true;
      const tt = begin < 0 ? 0 : now - begin;
      const q = poseOn(TRACK, HOME + trainAt(tt).d + rideCar.at, 2, -1);
      dummy.position.set(q.x, q.y, q.z);
      dummy.rotation.set(0, q.ry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      tip.set(...OPEN_SEAT).applyMatrix4(m4.makeRotationX(q.rx)).applyMatrix4(dummy.matrix);
      return { x: tip.x, y: tip.y, z: tip.z, heading: -q.ry };
    },
    view: { dist: 2.7, up: 1.15, aim: 0.75 },
  };
  return {
    seats,
    shops: carts.shops,
    rides: [trainRide],
    setNight(v) {
      setAir(air, v ? MOON : DAWN);
      mountains.set(v ? '#16254a' : '#5a4f74', v ? '#2a4070' : '#9a86a4');
      if (v) glow.color.setRGB(1.5, 0.98, 0.5); else glow.color.set('#c9b79a');
      if (v) glass.color.setRGB(2, 1.35, 0.66); else glass.color.set('#5f727c');
      if (v) head.color.setRGB(4, 3.2, 2); else head.color.setRGB(1.7, 1.5, 1.15);
      signMat.emissiveIntensity = v ? 0.36 : 0.1;
      painted.emissiveIntensity = v ? 0.55 : 0.28;
      steel.emissive.set(v ? '#0c1420' : '#000000');
      smokeMat.uniforms.uLit!.value.set(v ? '#7f95bc' : '#fff4e6');
      smokeMat.uniforms.uDark!.value.set(v ? '#33456a' : '#c3b4b4');
      pools.visible = flies.visible = v;
      up.value = v ? 0.62 : 0;
      beamMat.uniforms.uK!.value = v ? 0.16 : 0.05;
      swifts.visible = !v;
    },
    update(now, me, camera, night) {
      if (begin < 0) begin = now;
      const tt = now - begin;
      const deep = deepAt(me.s);
      const open = openAt(me.s);
      const a = night ? AIR.night : AIR.day;
      const fog = scene.fog as FogExp2;
      mixed(a.fog, deep, open, ca);
      fog.color.copy(ca);
      const by = (list: readonly number[]) => (list[0]! + (list[1]! - list[0]!) * deep) * (1 - open) + list[2]! * open;
      fog.density = by(a.d);
      air.aMistColor.value.copy(ca);
      air.aMist.value = deep * 0.9;
      inWoods.set(mixed(a.mist, deep, open, mist), mixed(a.dark, deep, open, dark), by(a.k));
      const wide = smooth(70, 90, me.s);
      shore.set(night ? '#7f98cc' : '#ffdcb4', night ? '#2c3f70' : '#b49ab4', (night ? 0.26 : 0.4) * wide);
      sea.show(wide);
      mountains.mesh.visible = wide > 0.01;
      halo.update(camera, wide * (night ? 0.4 : 0.85), night ? 0.15 : 1);
      shafts.set(night ? '#7f9cd0' : '#ffd9a0', night ? 0.05 * deep : 0.2 * Math.max(deep, 0.25 * (1 - open)) * (1 - open));

      carts.update(now);

      // 火車（有人坐在上面的時候，開到森林深處也不能不見）
      const tr = trainAt(tt);
      const hide = tr.gone && !aboard;
      aboard = false;
      const shake = tr.v ? Math.sin(tt * 17) * 0.004 : 0;
      cars.forEach((c, i) => {
        const q = poseOn(TRACK, HOME + tr.d + c.at, i ? 2 : 1.55, -1);
        dummy.position.set(q.x, q.y + shake, q.z);
        dummy.rotation.set(0, q.ry, Math.sin(tt * 2.1 + i) * (tr.v ? 0.006 : 0));
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        base.copy(dummy.matrix).multiply(m4.makeRotationX(q.rx));
        for (const m of c.meshes) { m.matrix.copy(base); m.matrixWorldNeedsUpdate = true; m.visible = !hide; }
        if (!i) { beam.matrix.copy(base).multiply(m4.makeScale(1, 1, 13).setPosition(0, 1.92, 2.74)); beam.matrixWorldNeedsUpdate = true; beam.visible = !hide; }
      });
      // 煙：停著慢慢冒，鳴笛和開動的時候大口大口的
      const LIFE = 6;
      for (let i = 0; i < PUFFS; i += 1) {
        const age = ((((tt - (i * LIFE) / PUFFS) % LIFE) + LIFE) % LIFE);
        const born = Math.max(0, tt - age);
        const st = trainAt(born);
        const u = born % CYCLE;
        const whistle = u > 23.4 && u < 26.4;
        const strong = whistle ? 1.25 : st.v ? 1 : 0.62;
        stackAt(born, tip);
        const k = age / LIFE;
        const wob = Math.sin(i * 12.9);
        // 鳴笛：三分之一的白氣往旁邊噴
        const side = whistle && i % 3 === 0 ? 1.6 * Math.min(1, age * 1.4) : 0;
        dummy.position.set(tip.x + wob * 0.35 * k + side + 0.5 * k * k, tip.y + 0.1 + age * (0.62 - side * 0.2) * (0.8 + 0.3 * strong), tip.z + Math.cos(i * 7.3) * 0.35 * k + 0.7 * k);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set((0.2 + 1.15 * k ** 0.75) * (0.7 + 0.3 * strong), st.gone ? 0 : Math.min(1, age * 3) * (1 - k) ** 1.2 * 0.62 * Math.min(1.2, strong + 0.15), ((i * 0.37) % 1) + 0.01);
        dummy.updateMatrix();
        smoke.setMatrixAt(i, dummy.matrix);
      }
      smoke.instanceMatrix.needsUpdate = true;

      // 帝雉：走幾步、停下來啄一啄、再走回去；人靠近就往林子裡退一點
      for (const b of birds) {
        const c = (now * 0.085 + b.p) % 2;
        const [go, w] = [c < 1 ? 1 : -1, c % 1];
        const walking = w < 0.55;
        const k = smooth(0, 0.55, w);
        const along = (go > 0 ? k : 1 - k) * 2 - 1;
        const s = b.s + along * b.run;
        const near = toWorld(s, b.lat);
        const shy = smooth(3.2, 1.4, Math.hypot(near.x - me.x, near.z - me.z)) * 1.1;
        const q = toWorld(s, b.lat - shy);
        const f = frameAt(s);
        b.o.position.set(q.x, groundAt(q.x, q.z) + 0.01, q.z);
        b.o.rotation.y = Math.atan2(f.tx * go, f.tz * go) + (walking ? 0 : Math.sin(w * 9 + b.p) * 0.5);
        const step = walking ? Math.sin(now * 9 + b.p) : 0;
        const peck = walking ? Math.sin(now * 9 + b.p) * 0.08 : Math.max(0, Math.sin(now * 3.4 + b.p)) ** 2 * 1.25;
        b.parts[1]!.rotation.x = peck;
        b.parts[2]!.rotation.x = step * 0.6;
        b.parts[3]!.rotation.x = -step * 0.6;
      }
      if (!night) {
        for (let i = 0; i < 11; i += 1) {
          const turn = now * 0.045 + Math.floor(i / 6) * 2.4;
          const [row, sd] = [Math.floor((i % 6) / 2) + (i % 2), i % 2 ? 1 : -1];
          const g = -0.6 + ((turn % 3) / 3) * 1.5;
          const R = 62 + Math.floor(i / 6) * 20;
          dummy.position.set(eye.x - Math.cos(g) * R + row * 1.6, 10.5 + Math.floor(i / 6) * 4 + Math.sin(now * 0.4 + i) * 0.5, eye.z - Math.sin(g) * R + sd * row * 1.8);
          dummy.rotation.set(0, Math.PI - g, 0);
          dummy.scale.set(1.5, 1.5 * Math.sin(now * 8 + i * 1.3), 1.5);
          dummy.updateMatrix();
          swifts.setMatrixAt(i, dummy.matrix);
        }
        swifts.instanceMatrix.needsUpdate = true;
        swifts.visible = wide > 0.2;
      }
    },
  };
}

// 鏡頭不要鑽進巨木、車站和火車裡
const TREES = giants();
function keepClear(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  if (Math.hypot(at.x - me.x, at.z - me.z) < 1) return;
  const high = at.y - me.y > 5;
  for (const t of TREES) {
    const [dx, dz] = [at.x - t.x, at.z - t.z];
    const d = Math.hypot(dx, dz);
    const R = t.r * 1.35 + 0.45;
    if (d < R && d > 0.01) { at.x = t.x + (dx / d) * R; at.z = t.z + (dz / d) * R; }
  }
  // 觀日台：留在欄杆附近，不要退進旁邊的樹裡
  if (me.s > VIEW_S - 3) at.z += (Math.min(-57 + 6, Math.max(-57 - 6, at.z)) - at.z) * smooth(VIEW_S - 3, VIEW_S, me.s);
  if (!high) {
    // 火車會開過去的那一條：退回人這一邊
    const q = TRACK.nearest(at.x, at.z);
    if (q.dist < 1.7 || (at.z > -9 && at.x > 2.2)) {
      const c = TRACK.at(q.d);
      const w = 1.45 / (Math.hypot(me.x - c.x, me.z - c.z) || 1);
      at.x = c.x + (me.x - c.x) * w;
      at.z += (at.z > -9 ? 0 : c.z + (me.z - c.z) * w - at.z);
    }
    // 車站
    if (at.x < -3.4 && at.x > -10 && at.z > 6 && at.z < 16) at.x = -3.4;
  }
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-12, 2, -20],
  shadow: [52, 32],
  far: 800,
  farBlur: 0.3,
  sitRange: 4.3,
  start: 1.4,
  end: LENGTH - 0.8,
  margin: (s) => 0.55 + 0.35 * smooth(VIEW_S - 2, VIEW_S, s),
  stepY,
  lookUp: (s) => 0.5 * smooth(28, 40, s) * (1 - smooth(84, 92, s)) + 1.5 * smooth(62, 69, s) * (1 - smooth(74, 78, s)),
  lampColor: '#ffb469',
  nightDust: '#d8ff8a',
  visitors: { shirts: [2, 5, 3, 6], from: 5, span: 66, lat: 0.72 },
  leaves: ['#c98a4a', '#a8b858', '#e0b060', '#f4b8cc'],
  drifting: (s) => 1 - 0.94 * smooth(86, 96, s),
  beams: 0,
  confine: keepClear,
  build,
};
