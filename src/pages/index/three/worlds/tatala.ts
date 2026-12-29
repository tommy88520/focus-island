// 蘭嶼拼板舟：環島公路旁的水芋田、山羊 → 石階往下穿過半埋在地下的傳統家屋、涼台 → 沙灘上一整排紅白黑的拼板舟、飛魚架、營火 → 礁岩岬角看海蝕拱門和雙獅岩。
// 白天是大太陽、藍綠色的海；晚上是銀河，海上有點著火把招飛魚的船。座位（跟 2D 同一組編號）：兩座涼台 0～3、礁岩海岸的長椅 4～7。
// 坐船 rides：族人帶你划體驗船，穿過拱門繞一圈（沙灘上的船是各家的，只看不碰）。海浪在 surf.ts，天空在 clouds.ts。
import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, type Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector3,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, place, tuft, type Plants } from '../build';
import { airUniforms, dawnSky, setAir, type AirColors } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { mountain } from '../sea';
import { stalls, type StallDef } from '../stall';
import { laceTexture, ocean, spray, type Splash, type SurfColors } from '../surf';
import { pick, stoneTexture, woodTexture } from '../textures';
import { frondTexture } from './xiaoliuqiuBuild';
import { Parts, Rock, bar, rockMaterial, rockTexture, rope, silverGrassTexture, windMaterial, type V3 } from './yehliuBuild';
import { bladeTexture, bollard, crag, deckBench, lump, meteors, pandanus, reefGround, ridge, roadTexture, scooter } from './zhaoriBuild';
import {
  BASALT, LOOK_H, PEBBLE, bake, boatShed, butterflies, cumulus, driedTexture, fishRack, flames, flyingFish, goats, hullTexture, lbar, lionRock, lookout, owl, paddyWater, panel, pebbleTexture, pitHouse, reflections, sailor, seaArch, signTexture, taro, taroTexture, tatala, thatchTexture, workshop, type Goat,
} from './tatalaBuild';
import {
  ARCH, COAST, FLIGHTS, LENGTH, PADDIES, PATH, PLOTS, ROAD_HALF, ROAD_LEN, ROUTE_LEN, S, STEP, confine, frameAt, fromRoute, halfWidth, heightAt, inland, landAt, meshY, nearest, roadAt, roadNear, routeAt, sandy, stepY, toWorld,
} from './tatalaPath';

const DAY: Mood = { sun: '#fff2dc', sunI: 4.3, sky: '#c0e0ff', ground: '#c0b08c', hemi: 1.95, fog: '#c0dcee', fogD: 0.0015, top: '#2a78d0', horizon: '#cce8f6', exposure: 0.98, bloom: 0.34, fill: 0.55 };
const NIGHT: Mood = { sun: '#a4bcff', sunI: 1.5, sky: '#3c5698', ground: '#2a3044', hemi: 0.98, fog: '#121d40', fogD: 0.0024, top: '#050a22', horizon: '#22396a', exposure: 1.14, bloom: 0.85, fill: 0.26 };
const dirOf = (yaw: number, up: number): [number, number, number] => [Math.sin(yaw), up, -Math.cos(yaw)];
// 太陽在背後左邊的高處：照亮沙灘上那排船的側面和海上的岩石
const SUN = dirOf(-2.45, 1.05);
const NOON: AirColors = {
  top: '#2470cc', mid: '#74b8ee', hor: '#cdeaf6', away: '#cdeaf6', glow: '#fff4d8', streak: '#ffffff', disk: [3.4, 3.2, 2.7], size: 0.035, at: SUN,
  lit: '#ffffff', shade: '#1f6a92', deep: '#17506c', rim: '#fff4d8', stars: 0,
};
const STARS: AirColors = {
  top: '#03081c', mid: '#0a1738', hor: '#223d70', away: '#182a56', glow: '#4a68a8', streak: '#1e3262', disk: [2.4, 2.45, 2.35], size: 0.028, at: dirOf(-2.2, 0.5),
  lit: '#8ea9dc', shade: '#0a1836', deep: '#081230', rim: '#7f9cd8', stars: 1.25,
};
const SEA_DAY: SurfColors = { deep: '#0b5aa0', shallow: '#2fcac2', crest: '#a4f6e2', foam: '#ffffff', foamShade: '#bcdcea', hor: '#aedcf2', away: '#a4d4f0', up: '#3c8edc', glint: [1.3, 1.26, 1.15], road: 0.24, sun: dirOf(-0.55, 0.5) };
const SEA_NIGHT: SurfColors = { deep: '#04102a', shallow: '#0f3a62', crest: '#2b6c90', foam: '#a4bcec', foamShade: '#465e96', hor: '#26447a', away: '#182c58', up: '#081430', glint: [0.5, 0.6, 0.95], road: 0.6, sun: dirOf(0.1, 0.4) };

// ── 地面：走路的這一帶細格子，整座島粗格子 ──
const FINE = { x0: -34, x1: 70, z0: 12, z1: -76 };
function groundMesh(x0: number, x1: number, z0: number, z1: number, step: number, coarse: boolean): BufferGeometry {
  const [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z0 - z1) / step)];
  const [pos, tint, sea, green, sand, idx]: [number[], number[], number[], number[], number[], number[]] = [[], [], [], [], [], []];
  const inFine = (x: number, z: number, m: number) => x > FINE.x0 + m && x < FINE.x1 - m && z < FINE.z0 - m && z > FINE.z1 + m;
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz];
    const d = inland(x, z);
    // 小灣裡沒有浪打上來
    const s = sandy(x);
    const y = coarse ? landAt(x, z, d) : meshY(x, z, d);
    // 礁岩上面高的地方浪打不上來
    sea.push(d > -1 ? d + (7 - 3.6 * s) * (1 - smooth(5, 14, fromRoute(x, z))) + Math.max(0, y - 1.1) * 4.4 * (1 - s) : d);
    pos.push(x, y - (coarse && inFine(x, z, 0.4) ? 1.2 : 0), z);
    const wild = noise(x * 0.32, z * 0.32) * 0.9 + noise(x * 0.9, z * 0.9) * 0.4;
    const q = coarse || z > 2 ? null : nearest(x, z);
    const worn = q ? 1 - smooth(-0.1, 1.1, q.dist - halfWidth(q.s)) : 0;
    const beach = smooth(13.6, 15.4, d + wild * 1.2);
    const rock = smooth(5.6, 8, d + wild * 1.6);
    green.push((beach * s + rock * (1 - s)) * (1 - worn));
    sand.push(smooth(0.36, 0.56, s + noise(x * 0.5 + 3, z * 0.5) * 0.22) * (1 - smooth(16.2, 18.4, d + wild)) * smooth(-11, -5, d));
    // 山上是樹林：深一點的綠
    const road = coarse ? roadNear(x, z).d : 0;
    const deepG = smooth(9, 26, road + wild * 5);
    const k = 0.92 + noise(x * 0.17 + 4, z * 0.17) * 0.12;
    tint.push(k * (1 - 0.46 * deepG), k * (1 - 0.3 * deepG), k * (1 - 0.42 * deepG));
  }
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const a = j * (nx + 1) + i;
    const four = [a, a + 1, a + nx + 1, a + nx + 2];
    if (four.every((q) => sea[q]! < -11)) continue;
    if (coarse && four.every((q) => inFine(pos[q * 3]!, pos[q * 3 + 2]!, 2.4))) continue;
    idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('aSea', new Float32BufferAttribute(sea, 1));
  g.setAttribute('aGreen', new Float32BufferAttribute(green, 1));
  g.setAttribute('aSand', new Float32BufferAttribute(sand, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ── 海：體驗船走的那條水道沒有碎浪，船才不會被浪蓋過去 ──
const offShore = (x: number, z: number) => {
  const d = -inland(x, z);
  if (d < -2) return d;
  return d + 34 * (1 - smooth(4, 15, fromRoute(x, z)));
};
// 跟 surf.ts 的湧浪同一條式子：船跟著海面起伏
const swell = (x: number, z: number, t: number) => 0.2 * Math.sin(x * 0.23 + z * 0.15 + t * 0.95) + 0.14 * Math.sin(-x * 0.13 + z * 0.36 + t * 1.25) + 0.09 * Math.sin(x * 0.55 - z * 0.24 - t * 1.7);

// ── 沙灘上的船：船頭朝海，斜斜地露出側面。kind 紋樣、big 大船 ──
const CANOES: { x: number; z: number; turn: number; kind: number; big?: boolean }[] = [
  { x: -5.4, z: -50.9, turn: 0.3, kind: 3 }, { x: 4, z: -52, turn: -0.22, kind: 0 }, { x: 12.8, z: -53, turn: -0.12, kind: 1, big: true }, { x: 21.2, z: -51.7, turn: -0.26, kind: 2 }, { x: 28.8, z: -50.6, turn: -0.16, kind: 0 },
];
// 海上的船（晚上點火把）
const FISHERS: [number, number, number][] = [[-12, -92, 0.6], [8, -124, 2.2], [66, -132, 4], [92, -88, 5.1], [34, -168, 1.2]];
const FIRE = { x: 19.4, z: -40.2 };
const BOARD = { x: 40, z: -49.6 };

// ── 體驗船：停在小灣；有人坐就划出去繞一圈 ──
const SPEED = 3.15;
function voyage() {
  const st = { d: 0, v: 0, wait: 2.6, out: false };
  return {
    st,
    step(dt: number, aboard: boolean) {
      if (!st.out) {
        if (!aboard) { st.wait = 2.6; return; }
        st.wait -= dt;
        if (st.wait > 0) return;
        st.out = true;
        st.d = st.v = 0;
      }
      const left = ROUTE_LEN - st.d;
      st.v = Math.min(SPEED, st.v + dt * 0.75, Math.sqrt(Math.max(0, 0.9 * left)) + 0.07);
      st.d += st.v * dt;
      if (left < 0.03) { st.d = 0; st.v = 0; st.out = false; st.wait = 6; }
    },
  };
}
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, lampMat, mobile } = kit;
  const r = seeded(7413);
  const air = airUniforms(kit);
  const lace = keep(laceTexture());

  // ═══ 地面 ═══
  const gu = { hor: { value: new Color() }, up: { value: new Color() }, foam: { value: new Color() }, lace: { value: lace }, sun: air.aSun };
  const groundMat = reefGround(kit, gu);
  add(groundMesh(FINE.x0, FINE.x1, FINE.z0, FINE.z1, mobile ? 0.95 : 0.75, false), groundMat, true).userData.ghost = true;
  add(groundMesh(-150, 168, 128, -76, mobile ? 3 : 2.5, true), groundMat, false).userData.ghost = true;
  {
    // 公路：一條帶子貼在地上
    const g = new Geo();
    const N = Math.round(ROAD_LEN / 1.6);
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [roadAt((i / N) * ROAD_LEN), roadAt(((i + 1) / N) * ROAD_LEN)];
      const v = (q: typeof a, s: number): V3 => [q.x - q.tz * s, q.y + 0.04, q.z + q.tx * s];
      const [v0, v1] = [(i * 1.6) / 6, ((i + 1) * 1.6) / 6];
      g.quad([v(b, -ROAD_HALF), v(b, ROAD_HALF), v(a, ROAD_HALF), v(a, -ROAD_HALF)], [[0, v1], [1, v1], [1, v0], [0, v0]], ['#ffffff'], [1], [0, 1, 0], true);
    }
    add(g.build(), lambert(roadTexture(), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: DoubleSide }), false).userData.ghost = true;
  }

  // ═══ 石頭 ═══
  const ru = { sun: air.aSun, rim: { value: new Color() } };
  const rockMat = rockMaterial(kit, keep(rockTexture()), ru, keep(new MeshLambertMaterial({ vertexColors: true })));
  const reef = new Rock();
  const splashes: Splash[] = [];
  let seed = 1;
  for (let i = 1; i + 2 < COAST.length; i += 1) {
    const [[ax, az], [bx, bz]] = [COAST[i]!, COAST[i + 1]!];
    const len = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [(bz - az) / len, -(bx - ax) / len];
    const close = ax > -40 && ax < 76;
    for (let u = r() * 2; u < len; u += (close ? 1.4 : 4) + r() * (close ? 1.5 : 4)) {
      const o = (r() - 0.42) * 3.6;
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * o, az + ((bz - az) * u) / len + nz * o];
      if (r() < sandy(x) * 1.2 || Math.hypot(x - BOARD.x, z - BOARD.z) < 5 || fromRoute(x, z) < 2.7) continue;
      const big = 0.5 + r() * r() * 1.5;
      crag(reef, x, Math.max(-1.8, landAt(x, z) - 0.7), z, big, 0.8 + big * (0.5 + r() * 0.5), seed += 1, BASALT);
    }
    // 離岸的礁石、打上來的水花
    for (let u = 2 + r() * 3; u < len; u += (close ? 5.4 : 14) + r() * 6) {
      const o = 3 + r() * 6;
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * o, az + ((bz - az) * u) / len + nz * o];
      if (sandy(x) > 0.1 || fromRoute(x, z) < 5) continue;
      const big = 0.9 + r() * 1.4;
      crag(reef, x, -1.6, z, big, 2.1 + r() * 1.6, seed += 1, BASALT);
      splashes.push({ x: x + nx * big * 0.7, y: 0.25, z: z + nz * big * 0.7, d: Math.max(0.2, offShore(x, z) - big * 0.4), nx, nz, power: (close ? 0.95 : 0.7) * (0.6 + r() * 0.5) });
    }
    for (let u = 1.5 + r() * 2; u < len; u += close ? 4.2 : 12) {
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * 0.4, az + ((bz - az) * u) / len + nz * 0.4];
      if (sandy(x) > 0.05 || fromRoute(x, z) < 6) continue;
      splashes.push({ x, y: 0.3, z, d: Math.max(0, offShore(x, z)), nx, nz, power: (close ? 0.85 : 0.65) * (0.5 + r() * 0.65) });
    }
  }
  // 岬角上散落的礁石、沙灘上零星的卵石：不擋路、不擋長椅看出去的方向
  for (let n = 0, k = 0; n < 1600 && k < 62; n += 1) {
    const [x, z] = [43 + r() * 26, -34 - r() * 34];
    const q = nearest(x, z);
    const big = 0.35 + r() ** 2 * 1.3;
    const gap = q.dist - halfWidth(q.s) - big * 1.4;
    if (inland(x, z) < 1 || sandy(x) > 0.2 || gap < 0.45 || (q.s > LENGTH - 6 && z < -60)) continue;
    k += 1;
    crag(reef, x, landAt(x, z) - 0.35, z, big, 0.5 + big * (0.7 + r() * 0.9), seed += 1, BASALT);
    if (gap < 1.4) solid.push({ x, z, r: big * 1.1 });
  }
  for (let n = 0, k = 0; n < 500 && k < 34; n += 1) {
    const [x, z] = [-28 + r() * 66, -40 - r() * 16];
    const [d, q] = [inland(x, z), nearest(x, z)];
    if (d < 0.6 || d > 13 || q.dist < halfWidth(q.s) + 0.7 || CANOES.some((c) => Math.abs(c.x - x) < 2.2) || Math.hypot(x - BOARD.x, z - BOARD.z) < 3.5) continue;
    k += 1;
    const w = 0.16 + r() ** 2 * 0.5;
    lump(reef, x, landAt(x, z), z, w * 1.2, w * 0.62, w, seed += 1, PEBBLE, 0.5, 9, 6);
  }
  // ── 海上的岩石：海蝕拱門、雙獅岩、軍艦岩 ──
  const giants = new Rock();
  const caps: V3[] = [];
  seaArch(giants, ARCH.x, -2.2, ARCH.z, ARCH.tx, ARCH.tz, 6.6, 12.4);
  caps.push([ARCH.x + 10.4, 4.6, ARCH.z + 2.6], [ARCH.x + 2.4, 12.6, ARCH.z + 0.8], [ARCH.x - 1.6, 12.4, ARCH.z - 0.4], [ARCH.x - 9.6, 3.8, ARCH.z - 3]);
  // 雙獅岩：兩隻趴著的獅子面對面
  lionRock(giants, 78, -126, 0.12, 1.15, 61);
  lionRock(giants, 113, -129, Math.PI - 0.1, 1.2, 87);
  caps.push([72, 6.2, -125.6], [119, 6.4, -128.6]);
  // 軍艦岩：兩塊長長的礁，艦橋、砲塔、煙囪
  ridge(giants, -46, -186, 0.12, [[-27, -1.5, 1.6], [-24, 3, 2.6], [-15, 3.6, 3.6], [-12.4, 3.4, 3.4], [-11.6, 6.4, 2.6], [-8, 6.2, 2.6], [-7.2, 9.6, 2.4], [-3.4, 13.4, 2.4], [-1.6, 9.4, 2.6], [1, 9, 2.6], [2.4, 11.4, 1.8], [4.6, 10.8, 1.8], [5.6, 6.2, 2.8], [12, 5.8, 3], [13.2, 3.8, 3.6], [23, 4.6, 2.8], [28, 5.4, 1.6], [29.6, -1.5, 1]], 9, BASALT);
  ridge(giants, 2, -204, 0.2, [[-14, -1.5, 1.4], [-11, 2.8, 2.4], [-4, 3.6, 3], [-3, 6.8, 2.2], [0.6, 7.4, 2.2], [2, 3.8, 2.8], [10, 3.4, 2.2], [13, -1.5, 1]], 21, BASALT);
  add(giants.build(), rockMat, false);

  // ═══ 部落 ═══
  const t = new Parts(new Geo(0.6), new Geo(1), new Geo(), new Geo(), new Geo(), new Geo());
  const town = { pebble: new Geo(0.62), thatch: new Geo() };
  const dried = new Geo();
  const every = (x: number, y: number, z: number, ry = 0) => { t.at(x, y, z, ry); for (const g of [town.pebble, town.thatch]) g.at(x, y, z, ry); };
  const put = (s: number, lat: number, y?: number, turn = 0) => { const q = place(PATH, t.paint, s, lat, y, turn); every(q.x, q.y, q.z, q.ry); return q; };
  PLOTS.forEach((p, i) => {
    pitHouse(town, t, p, r, { stair: (i === 1 || i === 4 || i === 5 ? -1 : 1), dark: i === 2 || i === 4, rocks: reef });
    lampsAt.push({ x: (p.x0 + p.x1) / 2, y: p.f + 1.2, z: (p.z0 + p.z1) / 2 - 1.4, r: 0.8 });
    if (p.near) {
      const z = p.z0 + 1.75;
      const c = (p.x0 + p.x1) / 2 + (i === 1 ? 1.4 : -1.4);
      fishRack(t, dried, [c - 1.5, p.f, z], [c + 1.5, p.f, z], 1.55, r, 1);
    }
  });
  add(reef.build(), rockMat);
  const huts: [number, number, number][] = [[-19.2, -17.4, 0], [18, -26, 0.05], [-18.6, -34.6, 0.06], [16.2, -11.6, -0.06], [-20.4, -26.2, 0.1]];
  for (const [x, z, ry] of huts) { every(x, landAt(x, z), z, ry); workshop(town, t); }
  // 兩座涼台
  const LOOKS = ([[27.2, -4.9], [36.2, 4.7]] as const).map(([s, lat]) => { const q = toWorld(s, lat); const y = landAt(q.x, q.z); every(q.x, y, q.z); lookout(town, t); solid.push({ x: q.x, z: q.z, r: 2 }); return { ...q, y: y + LOOK_H }; });
  // ── 石階、石板路 ──
  const slab = (x: number, y: number, z: number, w: number, d: number, turn: number, tone = 0, h = 0.22) => { t.stone.at(x, y, z, turn); t.stone.box(0, -h / 2 + 0.02, 0, w, h, d, { color: pick(tone ? ['#9b9486', '#8d8678', '#a8a092'] : ['#b9b2a4', '#aba497', '#c6bfb1', '#9f988c'], r()), ao: 0.55 }); };
  const lay = (s: number, d: number, hw: number, y: number, tone: number, h: number, gaps: number) => {
    const f = frameAt(s);
    let l = -hw - r() * 0.25;
    while (l < hw) {
      const w = 0.5 + r() * 0.62;
      const [a, b] = [Math.max(-hw, l), Math.min(hw, l + w)];
      if (b - a > 0.2 && r() > gaps) { const q = toWorld(s, (a + b) / 2); slab(q.x, y + r() * 0.016, q.z, b - a - 0.035, d, Math.atan2(-f.tx, -f.tz) + (r() - 0.5) * 0.04, tone, h); }
      l += w;
    }
  };
  for (const [a, b] of FLIGHTS) for (let k = Math.ceil(a / STEP); k * STEP < b; k += 1) { const s = k * STEP + STEP / 2; lay(s, STEP + 0.03, halfWidth(s) + 0.06, stepY(s) - 0.02, 0, 0.34, 0); }
  for (const [a, b] of [[-4, 8], [11.7, 20.4], [25, 30.6], [34.3, 38]] as const) for (let s = a + 0.28; s < b; s += 0.56) lay(s, 0.52, halfWidth(Math.max(0, s)), heightAt(s) + 0.012, 0, 0.22, 0.05);
  for (let s = S.rock - 0.5; s < LENGTH + 0.8; s += 0.6) lay(s, 0.55, halfWidth(Math.min(s, LENGTH)) - 0.1, heightAt(s) + 0.012, 1, 0.24, 0.1);
  // 石階兩邊矮矮的卵石牆
  const OPEN: [number, number, number][] = [[-1, 24.4, 30.4], [1, 29.4, 31.4], [1, 33.4, 39.2], [-1, 6, 8.6]];
  for (const side of [-1, 1]) for (let s = 8.4; s < 42; s += 0.85) {
    if (OPEN.some(([k, a, b]) => k === side && s > a && s < b)) continue;
    const q = toWorld(s, side * (halfWidth(s) + 0.42));
    const f = frameAt(s);
    const y = Math.min(heightAt(s), landAt(q.x, q.z));
    town.pebble.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz));
    town.pebble.box(0, 0.12, 0, 0.46, 0.86, 0.88, { color: '#ffffff', top: '#e8efd4', ao: 0.6 });
  }
  // ── 牌子 ──
  const post = (s: number, lat: number, key: Parameters<typeof panel>[1], w: number, y: number, turn = 0) => {
    const q = put(s, lat, meshY(toWorld(s, lat).x, toWorld(s, lat).z), turn);
    for (const k of [-1, 1]) t.wood.box(k * (w / 2 - 0.14), y / 2 - 0.1, -0.07, 0.09, y + 0.5, 0.09, { color: '#6e4526' });
    panel(t, key, 0, y, 0, w);
    solid.push({ x: q.x, z: q.z, r: 0.45 });
  };
  post(2.6, -4.5, 'gate', 2.6, 1.75, 0.75);
  post(5.4, 4.4, 'taro', 1.3, 1, -0.8);
  post(12.6, -3.3, 'house', 1.7, 1.15, 0.5);
  post(47.4, -3.7, 'look', 1.9, 1.2, 0.55);
  post(64.4, -3.5, 'season', 2.3, 1.15, 0.6);
  post(75.6, -3.5, 'ride', 1.9, 1.25, 0.6);
  post(84.4, 3.1, 'reef', 1.7, 1.15, -0.5);
  {
    const q = roadAt(roadNear(-14, 5).u, ROAD_HALF + 1);
    every(q.x, landAt(q.x, q.z), q.z, Math.PI - 0.5);
    t.paint.cyl(0, -0.3, -0.05, 0.05, 0.045, 2.6, 7, '#c4c8ce');
    panel(t, 'goat', 0, 2, 0, 0.85);
  }

  // ═══ 沙灘 ═══
  // ── 拼板舟：墊在圓木上，船頭朝海 ──
  const small = [0, 1, 2, 3].map((k) => tatala(k, 5.9, 1.28, 0.66, 1.66));
  const bigOne = tatala(1, 8.2, 1.62, 0.8, 2.14, { feathers: true, oars: true, n: 42 });
  const [hulls, woods]: [{ g: BufferGeometry; m: Matrix4 }[], { g: BufferGeometry; m: Matrix4 }[]] = [[], []];
  const o3 = new Object3D();
  CANOES.forEach((c) => {
    const b = c.big ? bigOne : small[c.kind]!;
    const L = c.big ? 8.2 : 5.9;
    // 順著沙灘的坡斜斜地擺
    const [dx, dz] = [Math.sin(c.turn), -Math.cos(c.turn)];
    const [y0, y1] = [landAt(c.x - dx * L * 0.25, c.z - dz * L * 0.25), landAt(c.x + dx * L * 0.25, c.z + dz * L * 0.25)];
    o3.position.set(c.x, (y0 + y1) / 2 + 0.17, c.z);
    o3.rotation.set(Math.atan2(y0 - y1, L * 0.5), Math.PI - c.turn, 0, 'YXZ');
    o3.scale.setScalar(1);
    o3.updateMatrix();
    hulls.push({ g: b.hull, m: o3.matrix.clone() });
    woods.push({ g: b.wood, m: o3.matrix.clone() });
    for (const k of c.big ? [-0.3, -0.1, 0.1, 0.3] : [-0.24, 0.02, 0.26]) {
      const [x, z] = [c.x + dx * L * k, c.z + dz * L * k];
      const w = c.big ? 1.1 : 0.85;
      const y = landAt(x, z) + 0.06 + Math.abs(k) ** 3 * 0.8;
      bar(t.wood, [x - dz * w, y, z + dx * w], [x + dz * w, y, z - dx * w], 0.1, pick(['#a68458', '#94744c', '#b8956a'], r()), 8);
      // 兩邊撐住船身的石頭
      if (k !== 0.02) for (const s of [-1, 1]) slab(x - dz * s * w * 0.72, y + 0.24, z + dx * s * w * 0.72, 0.3, 0.3, r() * 3, 1, 0.36);
    }
    for (const k of [-0.32, 0, 0.32]) solid.push({ x: c.x + dx * L * k, z: c.z + dz * L * k, r: c.big ? 1.1 : 0.9 });
  });
  // 船屋：草棚底下停一艘沒有花紋的船
  const SHED = { x: -14.6, z: -48.4 };
  every(SHED.x, landAt(SHED.x, SHED.z), SHED.z, 0.1);
  boatShed(town, t, 6.4);
  o3.position.set(SHED.x, landAt(SHED.x, SHED.z) + 0.16, SHED.z);
  o3.rotation.set(0.06, Math.PI + 0.1, 0, 'YXZ');
  o3.updateMatrix();
  hulls.push({ g: small[3]!.hull, m: o3.matrix.clone() });
  woods.push({ g: small[3]!.wood, m: o3.matrix.clone() });
  const hullTex = hullTexture();
  const hullMat = lambert(hullTex, { side: DoubleSide });
  add(bake(hulls), hullMat);
  const boatWood = building(woodTexture());
  add(bake(woods), boatWood);

  // ── 攤子、飛魚架、營火 ──
  const cart = (shop: number, s: number, lat: number, turn: number, name: string, awning: string, goods: readonly string[], keeper: readonly [number, number, number, number], ware?: 'cup' | 'bowl'): StallDef => {
    const q = toWorld(s, lat);
    const f = frameAt(s);
    return { shop, x: q.x, y: Math.max(heightAt(s), meshY(q.x, q.z)) + 0.02, z: q.z, ry: Math.atan2(-f.tx, -f.tz) + (lat > 0 ? -1 : 1) * turn, name, awning, goods, keeper, ...(ware ? { ware } : {}) };
  };
  const carts = stalls(kit, [
    cart(0, 49.4, 4.3, 1.25, '烤飛魚', '#c8402e', ['#c8803a', '#b06a2c', '#dc9a4c'], [0, 5, 0, 2]),
    cart(1, 6.2, -4.3, 1.1, '芋頭小舖', '#7a5aa8', ['#c4a8d8', '#d8c4e4', '#b090c8'], [2, 3, 1, 1]),
    cart(2, 74, 4.4, 1.25, '椰子水', '#3f9a58', ['#6fae4a', '#8cc060', '#5a9a40'], [1, 2, 1, 4], 'cup'),
  ]);
  const yard = (x: number, z: number): V3 => [x, landAt(x, z), z];
  fishRack(t, dried, yard(11.8, -39.9), yard(16.2, -40.1), 1.95, r);
  fishRack(t, dried, yard(12.2, -37.5), yard(16.4, -37.7), 1.95, r);
  fishRack(t, dried, yard(24.2, -38.9), yard(29.2, -38.7), 1.95, r);
  { const [x, y, z] = yard(10.6, -38.3); every(x, y, z, Math.PI * 0.94); for (const k of [-1, 1]) t.wood.box(k * 0.55, 0.45, -0.07, 0.08, 1.4, 0.08, { color: '#6e4526' }); every(x, y, z, Math.PI * 0.94 + Math.PI); panel(t, 'fish', 0, 1.1, 0.12, 1.35); }
  for (const x of [11.8, 13.2, 14.6, 16, 24.6, 26, 27.4, 28.8]) solid.push({ x, z: x < 20 ? -40 : -38.8, r: 0.8 });
  const FY = landAt(FIRE.x, FIRE.z);
  for (let k = 0; k < 11; k += 1) { const a = (k / 11) * Math.PI * 2; slab(FIRE.x + Math.sin(a) * 0.62, FY + 0.2, FIRE.z + Math.cos(a) * 0.62, 0.32, 0.26, a, 1, 0.34); }
  for (let k = 0; k < 5; k += 1) { const a = k * 1.27; bar(t.wood, [FIRE.x + Math.sin(a) * 0.46, FY + 0.05, FIRE.z + Math.cos(a) * 0.46], [FIRE.x - Math.sin(a) * 0.08, FY + 0.5, FIRE.z - Math.cos(a) * 0.08], 0.055, k % 2 ? '#4a3626' : '#6b4d34'); }
  const LOGS: [number, number, number][] = [[FIRE.x - 1.75, FIRE.z + 0.3, 1.35], [FIRE.x + 0.3, FIRE.z + 1.75, 0.05]];
  for (const [x, z, a] of LOGS) { const y = landAt(x, z) + 0.2; bar(t.wood, [x - Math.cos(a) * 0.85, y, z + Math.sin(a) * 0.85], [x + Math.cos(a) * 0.85, y, z - Math.sin(a) * 0.85], 0.21, '#8a6a48', 9); }
  solid.push({ x: FIRE.x, z: FIRE.z, r: 1 });
  lampsAt.push({ x: FIRE.x, y: FY + 1, z: FIRE.z, r: 1.5 });
  // 漁網和玻璃浮球掛在船屋旁邊
  for (let k = 0; k < 5; k += 1) { const [x, z] = [SHED.x + 2.2 + (k % 3) * 0.34, SHED.z - 2.6 + Math.floor(k / 3) * 0.4]; t.paint.at(x, landAt(x, z) + 0.02, z); t.paint.cyl(0, 0, 0, 0.09, 0.17, 0.12, 9, ['#3fa8b0', '#e8a03a', '#4f8f5a'][k % 3]!, 0.8); t.paint.cyl(0, 0.12, 0, 0.17, 0.08, 0.12, 9, ['#5cc4c8', '#f4b85a', '#6aa874'][k % 3]!, 1, '#d8ecec'); }

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  const toArch = (x: number, z: number) => Math.atan2(ARCH.x - x, -(ARCH.z - z));
  LOOKS.forEach((q, i) => [-0.15, 0.95].forEach((dx, k) => {
    const yaw = toArch(q.x, q.z) - 0.02 + (k ? 0.03 : -0.03);
    seats.push({ index: i * 2 + k, x: q.x + dx, y: q.y + 0.04, z: q.z - 0.86, face: Math.PI - yaw, view: { yaw, dist: 3.5, up: 0.95, aim: 0.9 } });
  }));
  ([[-1.65, -0.46], [1.6, 0.36]] as const).forEach(([lat, yaw], i) => {
    const q = toWorld(LENGTH - 3.9, lat);
    const y = heightAt(LENGTH - 4);
    every(q.x, y + 0.03, q.z, Math.PI - yaw);
    deckBench(t);
    solid.push({ x: q.x, z: q.z, r: 0.8 });
    [0.45, -0.45].forEach((dx, k) => { const v = t.world(dx, 0.46, 0.06); seats.push({ index: 4 + i * 2 + k, x: v.x, y: v.y, z: v.z, face: Math.PI - yaw, view: { yaw: yaw + 0.02, dist: 3.9, up: 1.35, aim: 0.9 } }); });
  });

  // ═══ 小燈 ═══
  const lamp = (s: number, lat: number) => { const q = toWorld(s, lat); bollard(t, q.x, meshY(q.x, q.z), q.z, lampsAt); };
  for (const [s, lat] of [[4.4, 3.4], [11.6, 2.5], [21, -2.5], [23.6, 2.5], [32.4, 2.5], [40.4, -2.4], [52, -3], [58.4, -3], [71, -3], [79.4, 3], [87, -2.3], [92.6, 2.4], [98, -2.7], [LENGTH - 1.4, 3]] as const) lamp(s, lat);
  for (const q of LOOKS) { t.at(q.x, q.y, q.z); t.lamp.box(-1.62, 1.5, -1.1, 0.15, 0.2, 0.15, { color: '#ffffff' }); lampsAt.push({ x: q.x - 1.5, y: q.y + 1.5, z: q.z - 0.8, r: 0.8 }); }

  // ═══ 植物 ═══
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const [reed, blade, fruit, leaf, stem] = [new Geo(), new Geo(), new Geo(), new Geo(), new Geo()];
  const spots = [...LOOKS, ...carts.shops, ...huts.map(([x, z]) => ({ x, z })), { x: FIRE.x, z: FIRE.z }, { x: 14, z: -39 }, { x: 7.4, z: -38.8 }, { x: 9, z: -41 }, { x: SHED.x, z: SHED.z + 2 }, { x: 25.4, z: -38.8 }, { x: 28, z: -38.8 }];
  const clear = (x: number, z: number, k: number) => {
    const q = nearest(x, z);
    return (z > 2.4 || q.dist > halfWidth(q.s) + 0.7 + k) && Math.abs(roadNear(x, z).d) > ROAD_HALF + 0.3 + k * 0.7 && PLOTS.every((p) => Math.max(p.x0 - x, x - p.x1, p.z0 - z, z - p.z1) > 1.4 + k * 0.7) && PADDIES.every(([x0, x1, z0, z1]) => Math.max(x0 - x, x - x1, z0 - z, z - z1) > 0.4 + k) && spots.every((p) => Math.hypot(p.x - x, p.z - z) > 2 + k);
  };
  // 水芋田
  for (const [x0, x1, z0, z1, y] of PADDIES) {
    for (let x = x0 + 0.7; x < x1 - 0.3; x += 1.05) for (let z = z0 + 0.6; z < z1 - 0.3; z += 1.0) if (r() > 0.12) taro(leaf, stem, x + (r() - 0.5) * 0.34, y - 0.05, z + (r() - 0.5) * 0.3, 0.85 + r() * 0.5, r);
    // 田埂的石頭
    const edge = (x: number, z: number) => { t.stone.at(x, y, z, r() * 3); const s = 0.3 + r() * 0.24; t.stone.box(0, 0.06, 0, s * 1.3, 0.5, s, { color: pick(['#a19b90', '#b4aea2', '#8e8a82'], r()), top: r() < 0.4 ? '#9aa878' : '#c0baac', ao: 0.6 }); };
    for (let x = x0; x <= x1; x += 0.5) { edge(x, z0 - 0.05); edge(x, z1 + 0.05); }
    for (let z = z0; z <= z1; z += 0.5) { edge(x0 - 0.05, z); edge(x1 + 0.05, z); }
  }
  for (let n = 0; n < (mobile ? 1900 : 3300); n += 1) {
    const byRoad = n % 3 === 1;
    let [x, z] = [-36 + r() * 108, 5 - r() * 68];
    if (byRoad) { const q = roadAt(r() * ROAD_LEN, (r() < 0.6 ? 1 : -1) * (ROAD_HALF + 0.5 + r() * r() * 5)); [x, z] = [q.x, q.z]; }
    if (inland(x, z) < (sandy(x) > 0.3 ? 16 : 7) || !clear(x, z, 0.3)) continue;
    const y = landAt(x, z) - 0.06;
    const H = 0.3 + r() * 0.45 + (noise(x * 0.14, z * 0.14) > 0.25 ? 0.4 : 0);
    const a = r() * Math.PI;
    for (const b of [a, a + 1.4]) { const [dx, dz] = [Math.cos(b) * H * 0.42, Math.sin(b) * H * 0.42]; reed.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + H, z + dz], [x - dx, y + H, z - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#e4ffc8', '#d0f0a4', '#f0ffcc', '#c4e498'], r())], [0.75, 0.75, 1.08, 1.08], [0, 1, 0], true); }
  }
  for (let n = 0; n < 800; n += 1) { const [x, z] = [-20 + r() * 86, 3 - r() * 64]; if (inland(x, z) < (sandy(x) > 0.3 ? 15.6 : 7) || !clear(x, z, 0.1)) continue; tuft(plants.grass, r, x, landAt(x, z) - 0.03, z, 0.5, 0.2 + r() * 0.16, pick(['#eaffc8', '#d8f0b0', '#fff8d0'], r()), 2); }
  const thorn = (x: number, z: number, H: number) => pandanus(plants.bark, blade, fruit, x, landAt(x, z), z, H, r);
  for (let n = 0, k = 0; n < 1200 && k < (mobile ? 24 : 40); n += 1) {
    const [x, z] = [-44 + r() * 128, -14 - r() * 36];
    const d = inland(x, z);
    if (d < 13 || d > 21 || !clear(x, z, 1) || nearest(x, z).dist < 4.6) continue;
    k += 1;
    thorn(x, z, 1 + r() * 0.9);
  }
  // 椰子樹
  const palms = new Geo();
  const palm = (x: number, z: number, H: number, dir = r() * 6.28) => {
    const [lean, y0] = [H * 0.22, landAt(x, z) - 0.3];
    const p = (k: number) => new Vector3(x + Math.sin(dir) * lean * k * k, y0 + H * k, z - Math.cos(dir) * lean * k * k);
    for (let i = 0; i < 6; i += 1) limb(plants.bark, p(i / 6), p((i + 1.06) / 6), 0.2 - 0.09 * (i / 6), 0.18 - 0.09 * (i / 6), i % 2 ? '#c9b79c' : '#b8a589');
    const top = p(1);
    for (let i = 0; i < 13; i += 1) {
      const a = (i / 13) * Math.PI * 2 + r() * 0.25;
      let tilt = i % 3 === 0 ? 0.9 : i % 3 === 1 ? 0.45 : 0.05;
      let q = top.clone();
      for (let k = 0; k < 4; k += 1) {
        const w = q.clone().add(new Vector3(Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)).multiplyScalar(0.74));
        for (const s of [-1, 1]) { const [sx, sz] = [Math.cos(a) * s * 0.55, -Math.sin(a) * s * 0.55]; palms.quad([[q.x, q.y, q.z], [w.x, w.y, w.z], [w.x + sx, w.y - 0.24, w.z + sz], [q.x + sx, q.y - 0.24, q.z + sz]], [[k / 4, 0.5], [(k + 1) / 4, 0.5], [(k + 1) / 4, s > 0 ? 1 : 0], [k / 4, s > 0 ? 1 : 0]], [pick(['#ffffff', '#f2ffd8', '#e2f4c4'], r())], [i % 3 === 2 ? 0.8 : 1], [0, 1, 0], true); }
        q = w;
        tilt -= 0.4;
      }
    }
    for (let i = 0; i < 4; i += 1) { fruit.at(top.x + Math.sin(i * 1.7) * 0.2, top.y - 0.34, top.z + Math.cos(i * 1.7) * 0.2); fruit.cyl(0, 0, 0, 0.07, 0.13, 0.13, 8, '#7a9a3c', 0.8); fruit.cyl(0, 0.13, 0, 0.13, 0.06, 0.11, 8, '#9ab850'); }
  };
  for (const [x, z, H, dir] of [[31.8, -37.8, 5.6, 0.4], [37.6, -36.6, 6.2, -0.6], [22.6, -35.2, 5.2, 0.3], [40.6, -38.4, 5, 0.9], [-18.4, -42.6, 5.4, -0.5], [-24, -41, 6, 0.4], [7.6, -14.6, 5.4, 0.8], [33.4, -19, 6, 0], [-34, -24, 5.6, 1], [38, -28, 5.8, 2]] as const) palm(x, z, H, dir);
  // 山上的樹林
  const TONES = [['#f4ffe4', '#dcf4c8', '#c8e0b4'], ['#b8cc9c', '#a4bc88', '#c8d8a8'], ['#dce8b0', '#c8d89c', '#e8f0c4']] as const;
  for (let n = 0, k = 0; n < 5200 && k < (mobile ? 380 : 700); n += 1) {
    const [x, z] = [-112 + r() * 246, 96 - r() * 108];
    const road = roadNear(x, z);
    if (road.d < 6.4 || (road.d < 13 && r() < 0.55) || (road.d > 44 && r() < 0.45)) continue;
    k += 1;
    const w = 1.5 + r() * 2 + smooth(20, 60, road.d) * 1.6;
    blob(plants.green, { x, y: landAt(x, z) + w * 0.48, z, rx: w, ry: w * 0.8, n: 10, size: w * 1.2, tones: pick(TONES, r()) }, r, 0.55);
  }
  for (let n = 0, k = 0; n < 1500 && k < (mobile ? 60 : 96); n += 1) {
    const [x, z] = [-44 + r() * 122, 4 - r() * 50];
    if (inland(x, z) < 14.5 || !clear(x, z, 1.1)) continue;
    k += 1;
    const w = 0.45 + r() * 0.65;
    blob(plants.green, { x, y: landAt(x, z) + w * 0.4, z, rx: w, ry: w * 0.66, n: 13, size: 0.7, tones: pick(TONES, r()) }, r, 0.55);
  }
  for (const [x, y, z] of caps) for (let k = 0; k < 5; k += 1) { const w = 1 + r() * 1; blob(plants.green, { x: x + (r() - 0.5) * 4, y: y + 0.2 + r() * 0.5, z: z + (r() - 0.5) * 3, rx: w, ry: w * 0.55, n: 9, size: 1.2, tones: pick(TONES, r()) }, r, 0.5); }

  // ── 公路旁：停著的機車、護欄石、電線桿 ──
  for (let u = 30; u < ROAD_LEN - 30; u += 2.8) {
    const q = roadAt(u, -ROAD_HALF - 0.5);
    if (Math.abs(q.x) < 9 || (q.x > 4 && q.x < 19)) continue;
    t.stone.at(q.x, landAt(q.x, q.z), q.z, Math.atan2(q.tx, q.tz));
    t.stone.box(0, 0.16, 0, 0.3, 0.66, 1.7, { color: Math.round(u / 2.8) % 2 ? '#f4f1e8' : '#e6e2d6', ao: 0.7 });
  }
  {
    const poles: V3[] = [];
    for (let u = 60; u < ROAD_LEN - 50; u += 18) {
      const q = roadAt(u, 4.2);
      const y = landAt(q.x, q.z);
      t.paint.at(q.x, y, q.z, Math.atan2(q.tx, q.tz));
      t.paint.cyl(0, -0.5, 0, 0.14, 0.1, 7.2, 8, '#9a968c');
      t.paint.box(0, 6.1, 0, 1.7, 0.1, 0.1, { color: '#6a6660' });
      poles.push([q.x, y + 6.2, q.z]);
    }
    for (let i = 0; i + 1 < poles.length; i += 1) for (const o of [-0.6, 0.6]) { const [a, b] = [poles[i]!, poles[i + 1]!]; rope(t.paint, [a[0], a[1], a[2] + o], [b[0], b[1], b[2] + o], 0.7, '#3a3d46'); }
  }
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  ([['#e8584a', '#7a2a28', -6.2], ['#3fb0b8', '#2a6a74', -7.3], ['#f4f0e6', '#8a8a90', -8.4]] as const).forEach(([a, b, x], i) => {
    const s = scooter(a, b);
    const q = roadAt(roadNear(x, 4).u, -ROAD_HALF - 0.9);
    for (const [g, m] of [[s.body, plain], [s.light, lampMat]] as const) { const k = new Mesh(keep(g), m); k.position.set(q.x, landAt(q.x, q.z) + 0.02, q.z); k.rotation.y = 0.25 + i * 0.05; k.castShadow = true; k.updateMatrix(); k.matrixAutoUpdate = false; scene.add(k); }
  });

  // ═══ 材質、放進場景 ═══
  add(t.stone.build(), building(stoneTexture()));
  add(town.pebble.build(), building(pebbleTexture()));
  add(town.thatch.build(), building(thatchTexture(), { side: DoubleSide }));
  add(t.wood.build(), building(woodTexture()));
  add(t.paint.build(), building(null));
  const signs = keep(signTexture());
  const signMat = keep(new MeshLambertMaterial({ map: signs, vertexColors: true, alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs }));
  add(t.sign.build(), signMat, false);
  add(t.lamp.build(), lampMat, false, false);
  add(dried.build(), windMaterial(kit, driedTexture(), 0.05), true);
  add(reed.build(), windMaterial(kit, silverGrassTexture(), 0.2), false);
  add(blade.build(), windMaterial(kit, bladeTexture(), 0.05), true);
  add(palms.build(), kit.leafy(frondTexture(), 0.02), true);
  add(leaf.build(), kit.leafy(taroTexture(), 0.03), true);
  add(stem.build(), plain, false);
  add(fruit.build(), plain, false);
  kit.addPlants(plants);
  const mud = { value: new Color() };
  paddyWater(kit, air, PADDIES, mud);

  // ═══ 海、水花、天空 ═══
  const sea = ocean(kit, { box: [-120, 138, 24, -170], step: mobile ? 1.9 : 1.5, y: 0, shore: offShore, lace });
  const foam = spray(kit, splashes, 38);
  dawnSky(kit, air);
  {
    // 銀河從拱門後面的海平線斜斜地升上來
    const a = 0.12;
    const [h, side] = [new Vector3(Math.sin(a), 0, -Math.cos(a)), new Vector3(Math.cos(a), 0, Math.sin(a))];
    air.aMilky.value.copy(h).cross(side.multiplyScalar(0.5).add(new Vector3(0, 0.86, 0)));
  }
  const clouds = cumulus(kit, [
    { x: -150, y: 34, z: -330, k: 52, seed: 1 }, { x: 40, y: 26, z: -420, k: 44, seed: 2 }, { x: 210, y: 40, z: -300, k: 60, seed: 3 }, { x: -340, y: 60, z: -160, k: 66, seed: 4 }, { x: 360, y: 56, z: -90, k: 56, seed: 5 }, { x: 120, y: 92, z: -400, k: 30, seed: 6 }, { x: -60, y: 100, z: -380, k: 24, seed: 7 },
    { x: -70, y: 52, z: 190, k: 44, seed: 8 }, { x: 90, y: 60, z: 210, k: 52, seed: 9 },
  ]);
  const shoot = meteors(kit);

  // ═══ 遠方：小蘭嶼 ═══
  const hills = new Geo();
  for (const [x, z, w, h, st, sd] of [[-215, -300, 44, 26, 1.7, 71], [-196, -298, 30, 15, 2, 72]] as const) mountain(hills, x, z, -3, w, h, st, 0.3, ['#7fa8b8', '#8cb4bc', '#7398ac'], sd);
  const far = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  add(hills.build(), far, false, false);

  // ═══ 海上的船 ═══
  const fisher = tatala(0, 5.9, 1.28, 0.7, 1.7, { n: 16 });
  const crew = new Geo();
  sailor(crew, 0.6, '#3f6ea8');
  sailor(crew, -1, '#e8e2d2');
  lbar(crew, [0.2, 0.5, 1.5], [0.2, 2, 1.9], 0.035, '#6b4d34');
  crew.box(0.2, 2.02, 1.9, 0.14, 0.2, 0.14, { color: '#3a2a20' });
  for (const s of [-1, 1]) lbar(crew, [s * 0.3, 0.82, 0.3], [s * 1.9, 0.12, -0.2], 0.026, '#d2a878', 4);
  const inst = (g: BufferGeometry, m: MeshLambertMaterial) => { const q = keep(new InstancedMesh(keep(g), m, FISHERS.length)); q.frustumCulled = false; q.userData.moves = true; q.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(q); return q; };
  const fleet = [inst(fisher.hull, hullMat), inst(fisher.wood, boatWood), inst(crew.build(), plain)];
  const fire = flames(kit, FISHERS.length + 1);
  fire.set(FISHERS.length, FIRE.x, FY + 0.22, FIRE.z, 1.25);
  const glitter = reflections(kit, FISHERS.length, 0.42);

  // ═══ 體驗船 ═══
  const mine = new Group();
  mine.userData.moves = true;
  const own = tatala(2, 6.3, 1.4, 0.74, 1.72, { n: 38 });
  for (const [g, m] of [[own.hull, hullMat], [own.wood, boatWood]] as const) { const k = new Mesh(keep(g), m); k.castShadow = k.receiveShadow = true; k.userData.moves = true; k.frustumCulled = false; mine.add(k); }
  // 船頭掛一盞燈
  const [hang, bulb] = [new Geo(), new Geo()];
  lbar(hang, [0, 1.3, 2.7], [0, 1.95, 2.25], 0.024, '#6b4d34');
  hang.box(0, 1.93, 2.25, 0.17, 0.04, 0.17, { color: '#4a3424' });
  bulb.box(0, 1.8, 2.25, 0.13, 0.2, 0.13, { color: '#ffffff' });
  for (const [g, m] of [[hang, plain], [bulb, lampMat]] as const) { const k = new Mesh(keep(g.build()), m); k.userData.moves = true; k.frustumCulled = false; mine.add(k); }
  const oarG = new Geo();
  lbar(oarG, [-0.62, 0, 0], [1.75, 0, 0], 0.026, '#d2a878');
  oarG.box(2.02, 0, 0, 0.66, 0.03, 0.15, { color: '#e4c090' });
  const oarGeo = keep(oarG.build());
  const oars = [-1, 1].map((s) => { const p = new Group(); p.position.set(s * 0.66, 0.9, own.row[2] - 0.42); const m = new Mesh(oarGeo, plain); m.userData.moves = true; m.frustumCulled = false; m.rotation.y = s > 0 ? 0 : Math.PI; p.add(m); mine.add(p); return { p, s }; });
  scene.add(mine);
  const rower = makePerson(lookColors(0, 1, { body: 0, acc: 0 }), 3);
  scene.add(rower.group);
  keep(rower);
  const trip = voyage();
  const was = { now: -1, aboard: false, asked: false };
  const bow = { x: BOARD.x, y: 1.8, z: BOARD.z, r: 0.9 };
  lampsAt.push(bow);
  let [turn, roll, started, stroke] = [0, 0, false, 0];
  const v3 = new Vector3();
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    trip.step(dt, was.aboard);
    const { d, v } = trip.st;
    const [a, b] = [routeAt(d), routeAt(d + 1.5)];
    const want = Math.atan2(b.x - a.x, b.z - a.z);
    if (!started) { turn = want; started = true; }
    turn = norm(turn + norm(want - turn) * (1 - Math.exp(-dt * 2.4)));
    roll += (-norm(want - turn) * 0.25 - roll) * (1 - Math.exp(-dt * 2));
    // 停著的時候離岸近，水淺淺的、起伏小
    const [fx, fz] = [Math.sin(turn), Math.cos(turn)];
    const [y0, y1, y2] = [swell(a.x, a.z, now), swell(a.x + fx * 2, a.z + fz * 2, now), swell(a.x - fx * 2, a.z - fz * 2, now)];
    mine.position.set(a.x, (y0 + y1 + y2) / 3 - 0.15, a.z);
    mine.rotation.set(-Math.atan2(y1 - y2, 4), turn, roll + Math.sin(now * 1.1) * 0.02, 'YXZ');
    const go = Math.min(1, v / 1.4);
    stroke += dt * (2.5 * go);
    for (const { p, s } of oars) {
      // 划一下：槳葉入水往後推，抬起來往前送
      const [k, up] = [Math.sin(stroke), Math.cos(stroke)];
      p.rotation.set(0, s * (k * 0.46) * go + s * 0.12, s * (-0.3 - 0.09 + Math.max(-0.05, -up) * 0.3 * go), 'YXZ');
    }
    mine.updateMatrixWorld();
    v3.set(...own.row).applyMatrix4(mine.matrixWorld);
    const lean = Math.sin(stroke) * 0.09 * go;
    rower.update(v3.x - fx * lean, v3.y, v3.z - fz * lean, norm(-turn), false, 0, now, dt, true);
    v3.set(0, 1.8, 2.25).applyMatrix4(mine.matrixWorld);
    bow.x = v3.x; bow.y = v3.y; bow.z = v3.z;
  };
  const ride: Ride = {
    emoji: '🛶',
    title: { 'zh-TW': '坐拼板舟出海', 'en-US': 'Ride a tatala canoe' },
    board: { x: BOARD.x, z: BOARD.z, r: 2.8, up: 2.2 },
    ready: () => !trip.st.out,
    seat(now) {
      was.asked = was.aboard = true;
      drive(now);
      const q = v3.set(...own.seat).applyMatrix4(mine.matrixWorld);
      return { x: q.x, y: q.y, z: q.z, heading: Math.PI - turn };
    },
    view: { dist: 4.7, up: 2.05, aim: 0.85, yaw: 0.32 },
  };

  // ═══ 山羊 ═══
  const flock: Goat[] = [
    { x: 4.4, z: 5.4, ry: -2.2, tone: 0 }, { x: -4.6, z: 9.2, ry: 0.6, tone: 1 }, { x: -11, z: 1.2, ry: 1.2, tone: 2 }, { x: -12.6, z: -0.2, ry: 2.6, tone: 0, k: 0.68 }, { x: -9.4, z: -3.4, ry: 0.5, tone: 1 },
    { x: 19.6, z: 2.4, ry: -1.4, tone: 2 }, { x: 21.6, z: 0.4, ry: -0.4, tone: 0 }, { x: 58.5, z: -50, ry: -2.2, tone: 1 }, { x: 60.6, z: -52.6, ry: -1.2, tone: 2 }, { x: 61, z: -48.6, ry: 2.4, tone: 0, k: 0.7 }, { x: 4.6, z: -18.4, ry: -0.8, tone: 0, k: 0.72 }, { x: 4.4, z: -16.6, ry: -1.6, tone: 1 },
  ];
  const herd = goats(kit, flock, (x, z) => meshY(x, z));

  // ═══ 蝴蝶、角鴞、飛魚 ═══
  const FLY = [[-3.4, -10.4, 9.3], [4.2, -21, 8.4], [-3.8, -24.6, 7.6], [4.6, 1.6, 10.8], [7.2, -11.4, 9.6], [-3.6, -33, 5.6], [33.4, -40.6, 3.6]] as const;
  const wings = butterflies(kit, FLY.length);
  const bird = owl();
  const [owlMat, eyeMat] = [plain, keep(new MeshBasicMaterial({ vertexColors: true }))];
  const owls = ([[-3.9, -22.6, 0.9], [13.4, -39.95, 0]] as const).map(([x, z, h], i) => {
    const y = i ? landAt(x, z) + 1.98 : landAt(x, z) + h;
    const g = new Group();
    const eyes = new Mesh(keep(i ? bird.eyes.clone() : bird.eyes), eyeMat);
    g.add(new Mesh(keep(i ? bird.body.clone() : bird.body), owlMat), eyes);
    g.position.set(x, y, z);
    g.userData.moves = true;
    g.traverse((m) => { m.userData.moves = true; });
    scene.add(g);
    return { g, eyes, x, z };
  });
  // 第一隻停在路旁的木樁上
  { const [x, z] = [-3.9, -22.6]; bollardPost(kit, x, landAt(x, z), z, plain); }
  const SCHOOL = 7;
  const SCHOOLS = 4;
  const jump = keep(new InstancedMesh(keep(flyingFish()), plain, SCHOOL * SCHOOLS));
  jump.frustumCulled = false;
  jump.userData.moves = true;
  jump.instanceMatrix.setUsage(DynamicDrawUsage);
  scene.add(jump);
  const schools = Array.from({ length: SCHOOLS }, (_, i) => ({ t0: 1 + i * 1.7, x: 0, z: 0, a: 0, n: 0 }));
  const ZONES = [[16, -72], [2, -70], [30, -80], [66, -84], [44, -92], [70, -74], [-10, -76]] as const;

  // ═══ 人：曬飛魚的、圍著火堆的、顧船的 ═══
  interface Extra { x: number; y: number; z: number; face: number; sit: boolean; c: ReturnType<typeof lookColors> }
  const stand = (x: number, z: number, face: number, c: Extra['c']): Extra => ({ x, y: meshY(x, z) + 0.05, z, face, sit: false, c });
  const crowd: Extra[] = [
    stand(14, -41.2, Math.PI, lookColors(2, 6, { body: 1, acc: 1 })),
    { x: LOGS[0]![0], y: landAt(LOGS[0]![0], LOGS[0]![1]) + 0.36, z: LOGS[0]![1], face: 1.5, sit: true, c: lookColors(0, 3, { body: 0, acc: 3 }) },
    { x: LOGS[1]![0] + 0.3, y: landAt(LOGS[1]![0], LOGS[1]![1]) + 0.36, z: LOGS[1]![1], face: 0.1, sit: true, c: lookColors(1, 5, { body: 1, acc: 4 }) },
    stand(17, -49.4, -2.3, lookColors(0, 7, { body: 0, acc: 0 })),
    stand(-8.4, -17.2, 2.5, lookColors(3, 1, { body: 1, acc: 0 })),
  ];
  crowd[4]!.y = PLOTS[0]!.f + 0.03;
  crowd[4]!.z = -19.4;
  const people = crowd.filter((_, i) => !mobile || i !== 4).map((p, i) => { const person = makePerson(p.c, 4 + i * 1.9); scene.add(person.group); keep(person); if (!p.sit) solid.push({ x: p.x, z: p.z, r: 0.35 }); return { person, ...p, i }; });

  // ═══ 海鳥 ═══
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.14, 0, 0, 0.18, 0.55, 0.24, 0.04, 0.55, 0.24, 0.04, 1.12, 0.1, -0.2, 0.52, 0.22, -0.13, 0, 0, 0.18, 0, 0, -0.14, -0.55, 0.24, 0.04, -0.55, 0.24, 0.04, -0.52, 0.22, -0.13, -1.12, 0.1, -0.2, 0, 0.03, 0.42, 0.08, 0, -0.34, -0.08, 0, -0.34], 3));
  wing.computeVertexNormals();
  const GULLS = mobile ? 8 : 13;
  const gulls = keep(new InstancedMesh(wing, keep(new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide })), GULLS));
  gulls.frustumCulled = false;
  gulls.userData.moves = true;
  scene.add(gulls);

  const dummy = new Object3D();
  let before = -1;
  let dark = false;
  return {
    seats,
    shops: carts.shops.map((x) => ({ ...x, r: 3.6 })),
    rides: [ride],
    setNight(v) {
      dark = v;
      setAir(air, v ? STARS : NOON);
      sea.set(v ? SEA_NIGHT : SEA_DAY);
      foam.set(v ? '#b4c8f4' : '#ffffff', v ? '#4c649e' : '#c8dcea');
      gu.hor.value.set(v ? '#2a4680' : '#c4e4f4').multiplyScalar(v ? 0.8 : 0.9);
      gu.up.value.set(v ? '#0e1a3c' : '#5aa8e4');
      gu.foam.value.set(v ? '#6a84b8' : '#fbfdff');
      ru.rim.value.set(v ? '#6c8cd4' : '#ffe8c0').multiplyScalar(v ? 0.8 : 0.35);
      mud.value.set(v ? '#0c1a20' : '#5c5a38');
      far.color.set(v ? '#24376a' : '#d0e4f0');
      signMat.emissiveIntensity = v ? 0.4 : 0.12;
      clouds.group.visible = !v;
      wings.mesh.visible = !v;
      gulls.visible = !v;
      fire.mesh.visible = glitter.mesh.visible = shoot.visible = v;
      for (const q of owls) q.g.visible = v;
    },
    update(now, me) {
      const dt = before < 0 ? 0 : Math.min(0.05, now - before);
      before = now;
      // 沒有人坐著的那一幀：停在小灣裡
      if (!was.asked) was.aboard = false;
      drive(now);
      was.asked = false;
      carts.update(now);
      herd.update(now, was.aboard ? { x: 999, z: 999 } : me);
      clouds.group.rotation.y = Math.sin(now * 0.004) * 0.05;
      for (const p of people) p.person.update(p.x, p.y, p.z, p.face + Math.sin(now * 0.27 + p.i * 1.9) * (p.sit ? 0.16 : 0.22), false, 0, now, dt, p.sit);
      // 海上的船：慢慢漂
      FISHERS.forEach(([x, z, a], i) => {
        const go = Math.sin(now * 0.03 + i * 2) * 5;
        const [bx, bz] = [x + Math.sin(a) * go, z + Math.cos(a) * go];
        const ry = a + Math.sin(now * 0.11 + i) * 0.14;
        dummy.position.set(bx, swell(bx, bz, now) - 0.14, bz);
        dummy.rotation.set(Math.sin(now * 0.8 + i) * 0.04, ry, Math.cos(now * 0.7 + i * 3) * 0.05);
        dummy.scale.setScalar(1.15);
        dummy.updateMatrix();
        for (const m of fleet) m.setMatrixAt(i, dummy.matrix);
        if (dark) { v3.set(0.2, 2.05, 1.9).applyMatrix4(dummy.matrix); fire.set(i, v3.x, v3.y, v3.z, 1.15); glitter.set(i, v3.x, v3.z, 1); }
      });
      for (const m of fleet) m.instanceMatrix.needsUpdate = true;
      // 飛魚：一群一群跳出水面滑翔；坐船的時候在船旁邊跳
      schools.forEach((s, i) => {
        if (now > s.t0 + 2.6 || s.n === 0) {
          s.n += 1;
          s.t0 = Math.max(now, s.t0) + (was.aboard ? 0.7 : 1.6) + ((i * 7 + s.n * 3) % 5) * 0.5;
          const side = (i + s.n) % 2 ? 1 : -1;
          if (was.aboard && trip.st.v > 1) {
            const [fx, fz] = [Math.sin(turn), Math.cos(turn)];
            const ahead = 9 + (i % 3) * 3;
            s.x = mine.position.x + fx * ahead + fz * side * (4.8 + i * 0.7); s.z = mine.position.z + fz * ahead - fx * side * (4.8 + i * 0.7);
            s.a = turn + side * 0.4;
          } else { const [x, z] = ZONES[(i * 3 + s.n * 2) % ZONES.length]!; s.x = x + Math.sin(s.n * 5.1) * 3; s.z = z + Math.cos(s.n * 3.7) * 3; s.a = (s.n * 2.1 + i) % 6.28; }
        }
        for (let k = 0; k < SCHOOL; k += 1) {
          const u = (now - s.t0 - k * 0.1) / 1.45;
          const id = i * SCHOOL + k;
          if (u <= 0 || u >= 1) { dummy.scale.setScalar(0); dummy.position.set(0, -9, 0); dummy.updateMatrix(); jump.setMatrixAt(id, dummy.matrix); continue; }
          const a = s.a + Math.sin(k * 2.7) * 0.22;
          const go = u * (6.4 + Math.sin(k * 5) * 1.2) - 1;
          const [ox, oz] = [Math.sin(k * 3.3) * 1.5, Math.cos(k * 4.1) * 1.5];
          const top = 0.75 + Math.abs(Math.sin(k * 1.9)) * 0.55;
          const arc = Math.sin(u * Math.PI) ** 0.72;
          dummy.position.set(s.x + ox + Math.sin(a) * go, arc * top - 0.05, s.z + oz + Math.cos(a) * go);
          dummy.rotation.set(-Math.cos(u * Math.PI) * 0.55, a, Math.sin(now * 5 + k) * 0.12, 'YXZ');
          dummy.scale.setScalar(1.15);
          dummy.updateMatrix();
          jump.setMatrixAt(id, dummy.matrix);
        }
      });
      jump.instanceMatrix.needsUpdate = true;
      if (dark) {
        fire.done();
        glitter.done();
        for (const q of owls) {
          // 轉頭看人、偶爾眨眼
          const near = Math.hypot(q.x - me.x, q.z - me.z) < 9;
          q.g.rotation.y = near ? Math.atan2(me.x - q.x, me.z - q.z) : Math.sin(now * 0.3 + q.x) * 1.2 + Math.PI * 0.5;
          q.eyes.visible = (now * 0.31 + q.x) % 1 > 0.05;
        }
        return;
      }
      FLY.forEach(([x, z, y], i) => {
        const a = now * (0.42 + i * 0.05) + i * 2;
        dummy.position.set(x + Math.cos(a) * 1.5 + Math.sin(now * 0.9 + i) * 0.4, y + Math.sin(now * 1.3 + i * 2) * 0.35, z + Math.sin(a * 0.8) * 1.4);
        dummy.rotation.set(0, -a, 0.12);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        wings.mesh.setMatrixAt(i, dummy.matrix);
      });
      wings.mesh.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < GULLS; i += 1) {
        const arch = i % 3 === 0;
        const dir = i % 2 ? 1 : -1;
        const a = now * (0.13 + (i % 4) * 0.02) * dir + i * 2.1;
        const rad = 7 + (i % 5) * 3.6;
        dummy.position.set((arch ? ARCH.x : 48) + Math.cos(a) * rad * 1.3, (arch ? 15 : 8) + (i % 4) * 1.6 + Math.sin(now * 0.6 + i) * 0.9, (arch ? ARCH.z : -80) + Math.sin(a) * rad);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * 1.3 * dir, Math.cos(a) * dir), 0.25 * dir);
        dummy.scale.set(0.8, 0.8 * (Math.sin(now * 0.5 + i * 2) > 0.1 ? 0.75 + Math.sin(now * 1.4 + i) * 0.12 : Math.sin(now * 9 + i) * 1.3), 0.8);
        dummy.updateMatrix();
        gulls.setMatrixAt(i, dummy.matrix);
      }
      gulls.instanceMatrix.needsUpdate = true;
    },
  };
}
// 角鴞停的木樁
function bollardPost(kit: Kit, x: number, y: number, z: number, m: MeshLambertMaterial): void {
  const g = new Geo();
  g.at(x, y, z);
  g.cyl(0, -0.3, 0, 0.1, 0.085, 1.2, 8, '#7a5a3a', 0.7, '#a88258');
  kit.add(g.build(), m);
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [18, 4, -32],
  shadow: [62, 40],
  far: 1000,
  farBlur: 0.14,
  sitRange: 4.6,
  start: 4.4,
  end: LENGTH - 0.9,
  margin: () => 0.5,
  stepY,
  confine,
  lampColor: '#ffbe78',
  nightDust: '#ffd890',
  visitors: { shirts: [2, 5, 6], from: 10, span: 62, lat: 0.9 },
  beams: 0,
  // 坡頂往下看：鏡頭高一點，看得到屋頂和沙灘
  lookUp: (s) => -0.75 * (1 - smooth(10, 17, s)) - 0.4 * smooth(20, 24, s) * (1 - smooth(37, 41, s)),
  drifting: () => 0.08,
  build,
};
