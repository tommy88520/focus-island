// 綠島朝日溫泉：環島公路旁的草原坡頂（攤車、機車、梅花鹿）→ 沿著海崖的木階梯 → 礁岩平台上三個冒著蒸氣的圓形溫泉池 → 木棧道盡頭看日出的平台。
// 白天是剛日出的時候（太陽在海面上），晚上是滿天星星、流星和燈塔的光。座位（跟 2D 同一組編號）：溫泉石椅 4～7 泡在主池裡、燈塔草地的長椅 8～11 放在日出平台。
// 騎機車 rides：環島公路繞一整圈（燈塔、梅花鹿、漁港、樓門岩）。海浪在 surf.ts，天空在 clouds.ts。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector3,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, place, tuft, type Plants } from '../build';
import { airUniforms, dawnSky, setAir, sunGlow, type AirColors } from '../clouds';
import { makeHerd, type DeerSpec } from '../deer';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { mountain } from '../sea';
import { steam, type SteamSpot } from '../snow';
import { stalls, type StallDef } from '../stall';
import { laceTexture, ocean, spray, type Splash, type SurfColors } from '../surf';
import { pick, stoneTexture, woodTexture } from '../textures';
import { frondTexture } from './xiaoliuqiuBuild';
import { Parts, Rock, bar, boat, harborLight, house, rockMaterial, rockTexture, rope, silverGrassTexture, tetrapod, windMaterial, type V3 } from './yehliuBuild';
import {
  LAVA, SCOOT, TOWER, WALL, bathThings, bladeTexture, bollard, crag, deckBench, eggWell, helmet, keeperHouse, lightTower, lump, meteors, pandanus, panel, poolWall, reefGround, ridge, roadRibbon, roadTexture, rockGate, scooter, scope, signTexture, springWater,
} from './zhaoriBuild';
import {
  COAST, DECK_Y, DIKE, LENGTH, LIGHT, PATH, POOLS, ROAD_HALF, ROAD_LEN, S, STEP, SUN_YAW, bluffIn, confine, frameAt, halfWidth, heightAt, inland, landAt, meshY, nearest, roadAt, roadNear, stepY, toWorld,
} from './zhaoriPath';

const DAY: Mood = { sun: '#ffdcb0', sunI: 4.3, sky: '#c4d6fa', ground: '#a8946c', hemi: 2.1, fog: '#e8d4cc', fogD: 0.0019, top: '#4a90d0', horizon: '#ffd4a4', exposure: 1.0, bloom: 0.5, fill: 1.15 };
const NIGHT: Mood = { sun: '#a4bcff', sunI: 1.35, sky: '#40599c', ground: '#2a3044', hemi: 0.98, fog: '#141f44', fogD: 0.0024, top: '#060c26', horizon: '#26406f', exposure: 1.12, bloom: 0.85, fill: 0.24 };
const dirOf = (yaw: number, up: number): [number, number, number] => [Math.sin(yaw), up, -Math.cos(yaw)];
const SUN = dirOf(SUN_YAW + 0.12, 0.5);
const DAWN: AirColors = {
  top: '#4a9ce4', mid: '#dcd8e4', hor: '#ffcf86', away: '#a8c8f0', glow: '#ff9a50', streak: '#ffc4a4', disk: [3.9, 2.9, 1.6], size: 0.04, at: dirOf(SUN_YAW, 0.125),
  lit: '#ffe6c4', shade: '#1f6480', deep: '#17506c', rim: '#ffbe70', stars: 0,
};
const STARS: AirColors = {
  top: '#040a20', mid: '#0c1a3e', hor: '#28467c', away: '#14244c', glow: '#4a68a8', streak: '#22386a', disk: [2.4, 2.45, 2.35], size: 0.028, at: dirOf(SUN_YAW + 0.02, 0.36),
  lit: '#8ea9dc', shade: '#0a1836', deep: '#081230', rim: '#7f9cd8', stars: 1.15,
};
const SEA_DAY: SurfColors = { deep: '#0f5a88', shallow: '#36b0ac', crest: '#8ae8cc', foam: '#fffaf0', foamShade: '#b6c8dc', hor: '#ffcc8c', away: '#90b8e4', up: '#4a9cdc', glint: [2.5, 1.7, 0.8], road: 1, sun: DAWN.at };
const SEA_NIGHT: SurfColors = { deep: '#05122c', shallow: '#103860', crest: '#2b6c90', foam: '#aac2ee', foamShade: '#4a629a', hor: '#2c4c84', away: '#101f46', up: '#091634', glint: [0.8, 0.95, 1.25], road: 1, sun: STARS.at };

// ── 地面：溫泉這一側細格子，整座島粗格子 ──
const FINE = { x0: -26, x1: 24, z0: 24, z1: -108 };
function groundMesh(x0: number, x1: number, z0: number, z1: number, step: number, coarse: boolean): BufferGeometry {
  const [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z0 - z1) / step)];
  const [pos, tint, sea, green, sand, idx]: [number[], number[], number[], number[], number[], number[]] = [[], [], [], [], [], []];
  const inFine = (x: number, z: number, m: number) => x > FINE.x0 + m && x < FINE.x1 - m && z < FINE.z0 - m && z > FINE.z1 + m;
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz];
    const d = inland(x, z);
    const y = coarse ? landAt(x, z, d) - (inFine(x, z, 0.4) ? 0.8 : 0) : meshY(x, z, d);
    pos.push(x, y, z);
    sea.push(d);
    const wild = noise(x * 0.32, z * 0.32) * 0.9 + noise(x * 0.9, z * 0.9) * 0.4;
    const b = d > -2 ? bluffIn(x, z) : -9;
    const q = coarse || z > 6 ? null : nearest(x, z);
    // 階梯、棧道底下還是岩石；坡頂的廣場踩出土來
    const worn = q ? Math.max(smooth(S.steps - 1, S.steps + 1, q.s) * (1 - smooth(0.2, 1.4, q.dist - halfWidth(q.s))), 0) : 0;
    green.push(Math.max(smooth(0.1, 1.6, b + wild * 0.8), smooth(-3.4, -1.4, b + wild * 1.6) * smooth(6, 9, d) * 0.8) * (1 - worn));
    // 南岸和漁港旁的沙灘
    sand.push(smooth(20, 34, z + 0.2 * Math.abs(x + 30)) * (1 - smooth(4, 7.5, d + wild)) * smooth(-9, -4, d));
    const k = 0.92 + noise(x * 0.17 + 4, z * 0.17) * 0.12;
    tint.push(k, k, k);
  }
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const a = j * (nx + 1) + i;
    const four = [a, a + 1, a + nx + 1, a + nx + 2];
    if (four.every((q) => sea[q]! < -8)) continue;
    if (coarse && four.every((q) => inFine(pos[q * 3]!, pos[q * 3 + 2]!, 2))) continue;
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

// ── 海：漁港的防波堤裡面沒有浪 ──
const inHarbor = (x: number, z: number) => x > DIKE.x && x < -86 && z > DIKE.z0 && z < DIKE.z1;
const offShore = (x: number, z: number) => {
  if (inHarbor(x, z)) return 40;
  const d = -inland(x, z);
  if (d < 0) return d;
  return Math.min(d, Math.max(0.1, Math.hypot(x - DIKE.x, z - Math.min(DIKE.z1, Math.max(DIKE.z0, z))) - 2));
};
const FAR_BOATS: [number, number, number, number][] = [[62, -190, 0.4, 0.5], [150, -160, 2.8, 0.4], [-60, -240, 0.9, 0.6], [190, -60, 2.4, 0.5], [-190, -40, 0.2, 0.3], [40, 170, 1.8, 0.4]];
const MOORED: [number, number, number][] = [[-91.5, -31, 1.5], [-94, -20, 1.62], [-97.6, -29, 4.6], [-93, -12.6, 1.4]];

// ── 環島的機車：停在公路邊；騎出去繞一圈回來 ──
const PARK = { x: -8.2, z: -14.6 };
const at0 = roadNear(PARK.x, PARK.z);
const PARK_SIDE = -at0.d;
const LANE = 1.15;
const SPEED = 7.6;
function voyage() {
  const st = { d: 0, v: 0, wait: 2.4, out: false };
  return {
    st,
    step(dt: number, aboard: boolean) {
      if (!st.out) {
        // 有人坐上來，等兩秒多就出發；沒有人就停在路邊
        if (!aboard) { st.wait = 2.4; return; }
        st.wait -= dt;
        if (st.wait > 0) return;
        st.out = true;
        st.d = st.v = 0;
      }
      const left = ROAD_LEN - st.d;
      st.v = Math.min(SPEED, st.v + dt * 1.5, Math.sqrt(Math.max(0, 2.2 * left)) + 0.08);
      st.d += st.v * dt;
      if (left < 0.03) { st.d = 0; st.v = 0; st.out = false; st.wait = 6; }
    },
  };
}
const rideSide = (d: number) => LANE + (PARK_SIDE - LANE) * (1 - smooth(1, 17, d) * (1 - smooth(ROAD_LEN - 20, ROAD_LEN - 0.5, d)));
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, lampMat, mobile } = kit;
  const r = seeded(6331);
  const air = airUniforms(kit);
  const lace = keep(laceTexture());

  // ═══ 地面 ═══
  const gu = { hor: { value: new Color() }, up: { value: new Color() }, foam: { value: new Color() }, lace: { value: lace }, sun: air.aSun };
  const groundMat = reefGround(kit, gu);
  add(groundMesh(FINE.x0, FINE.x1, FINE.z0, FINE.z1, mobile ? 0.85 : 0.7, false), groundMat, true).userData.ghost = true;
  add(groundMesh(-104, 34, 70, -120, mobile ? 1.7 : 1.4, true), groundMat, false).userData.ghost = true;
  add(roadRibbon(ROAD_HALF, (_x, _z, y) => y + 0.035), lambert(roadTexture(), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false).userData.ghost = true;

  // ═══ 石頭 ═══
  const ru = { sun: air.aSun, rim: { value: new Color() } };
  const rockMat = rockMaterial(kit, keep(rockTexture()), ru, keep(new MeshLambertMaterial({ vertexColors: true })));
  const reef = new Rock();
  const splashes: Splash[] = [];
  const poolGap = (x: number, z: number) => Math.min(...POOLS.map((p) => Math.hypot(x - p.x, z - p.z) - p.r));
  let seed = 1;
  for (let i = 0; i < COAST.length; i += 1) {
    const [[ax, az], [bx, bz]] = [COAST[i]!, COAST[(i + 1) % COAST.length]!];
    const len = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [-(bz - az) / len, (bx - ax) / len];
    // 走路看得到的這一側密一點
    const east = ax > -24 && az < 16;
    const beach = az > 26 || (ax < -84 && az > -44 && az < 4);
    for (let u = r() * 2; u < len; u += (east ? 1.5 : beach ? 9 : 3.4) + r() * (east ? 1.6 : 3)) {
      const o = (r() - 0.45) * 3.6;
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * o, az + ((bz - az) * u) / len + nz * o];
      const big = 0.55 + r() * r() * 1.5;
      crag(reef, x, Math.max(-1.8, landAt(x, z) - 0.6), z, big, 0.9 + big * (0.6 + r() * 0.5), seed += 1);
    }
    // 離岸幾公尺的礁石：浪打上去噴水花
    if (!beach) for (let u = 2 + r() * 3; u < len; u += (east ? 6 : 12) + r() * 5) {
      const o = 3 + r() * 5;
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * o, az + ((bz - az) * u) / len + nz * o];
      const big = 0.9 + r() * 1.3;
      crag(reef, x, -1.6, z, big, 2.1 + r() * 1.5, seed += 1);
      splashes.push({ x: x + nx * big * 0.7, y: 0.25, z: z + nz * big * 0.7, d: Math.max(0.2, -inland(x, z) - big * 0.4), nx, nz, power: (east ? 0.95 : 0.7) * (0.6 + r() * 0.5) });
    }
    if (!beach) for (let u = 1.5 + r() * 2; u < len; u += east ? 4.4 : 11) {
      const [x, z] = [ax + ((bx - ax) * u) / len + nx * 0.4, az + ((bz - az) * u) / len + nz * 0.4];
      splashes.push({ x, y: 0.3, z, d: Math.max(0, -inland(x, z)), nx, nz, power: (east ? 0.8 : 0.65) * (0.5 + r() * 0.65) });
    }
  }
  // 平台上散落的礁石：不擋路、不擋池子和看出去的方向
  for (let n = 0, k = 0; n < 1500 && k < 74; n += 1) {
    const [x, z] = [-14 + r() * 34, -26 - r() * 76];
    const q = nearest(x, z);
    const d = inland(x, z);
    const big = 0.3 + r() ** 2 * 1.05;
    const gap = q.dist - halfWidth(q.s) - big * 1.5;
    if (d < 1.4 || bluffIn(x, z) > -0.6 || gap < 0.5 || poolGap(x, z) < 1 + big * 1.4 || q.s < 30) continue;
    // 從主池、平台往日出看過去的那一片放矮的
    const open = x > 8 && z > -84 && z < -48;
    k += 1;
    crag(reef, x, landAt(x, z) - 0.3, z, big, (0.45 + big * (0.7 + r() * 0.7)) * (open ? 0.55 : 1) + 0.3, seed += 1);
    if (gap < 1.4) solid.push({ x, z, r: big * 1.1 });
  }
  // 崖腳滾下來的大石頭
  for (let n = 0, k = 0; n < 900 && k < (mobile ? 30 : 46); n += 1) {
    const [x, z] = [-26 + r() * 42, 4 - r() * 104];
    const b = bluffIn(x, z);
    if (b > -1.5 || b < -3.6 || inland(x, z) < 3) continue;
    const q = nearest(x, z);
    const big = 0.7 + r() * 1.2;
    if (q.dist < halfWidth(q.s) + big * 1.3 + (q.s < 50 ? 2.2 : 0.8)) continue;
    k += 1;
    crag(reef, x, landAt(x, z) - big * 0.5, z, big, big * (1.2 + r() * 0.7), seed += 1, WALL);
  }
  add(reef.build(), rockMat);
  // 外海的奇岩：哈巴狗岩和睡美人岩、將軍岩；公路穿過去的樓門岩
  const giants = new Rock();
  const [BX, BZ] = [26, -158];
  ridge(giants, BX, BZ, -0.12, [[-21, -1.5, 1.4], [-18.6, 2.6, 2.6], [-16.8, 5.6, 3.1], [-15.2, 6.5, 3.2], [-14.1, 7.7, 2.6], [-13.2, 6.1, 2.8], [-12.1, 6.5, 2.7], [-10.6, 3.6, 2.4], [-8.6, 4.2, 3.2], [-5.4, 7.6, 4], [-2.6, 5.4, 3.9], [1.2, 4.9, 3.8], [5, 5.6, 4], [9.4, 4.6, 3.6], [13.6, 7.8, 3.2], [17.4, 3.8, 2.6], [20.4, 3.9, 2], [21.8, 2.2, 1.6], [23.4, -1.5, 1]], 3);
  {
    const [x, z] = [BX - 30, BZ + 3];
    lump(giants, x, 2, z, 4.9, 6, 4.2, 11);
    lump(giants, x + 1.6, 6.4, z + 0.4, 3.5, 4.4, 3.3, 12);
    lump(giants, x + 3.2, 10.4, z + 0.6, 3.2, 3, 3.1, 13);
    // 扁扁的嘴、垂下來的耳朵、前腳、捲起來的尾巴
    lump(giants, x + 5.9, 9.6, z + 0.8, 1.4, 1.25, 1.7, 14, LAVA, 0.8);
    for (const s of [-1, 1]) lump(giants, x + 2.4, 9.8, z + 0.6 + s * 3, 1.3, 2.3, 0.8, 15 + s, LAVA, 0.8);
    lump(giants, x + 4.9, 1.6, z + 0.6, 1.4, 4.4, 1.9, 18);
    lump(giants, x - 4.6, 5.8, z, 1.7, 2.6, 1.4, 19);
    lump(giants, x + 0.6, -1.4, z + 0.4, 8, 2.4, 5.6, 20);
  }
  {
    // 將軍岩：頭盔、披風、雙手拄著劍，站在海裡
    const [x, z] = [21.5, -104];
    lump(giants, x, -0.8, z, 4, 2, 3.4, 31);
    lump(giants, x, 3, z, 2.1, 4.2, 1.7, 32);
    lump(giants, x + 0.5, 3.4, z + 0.6, 2.3, 3.6, 1.2, 33);
    lump(giants, x - 0.1, 6.4, z, 1.8, 1.5, 1.35, 34);
    lump(giants, x - 0.2, 8.5, z, 1.02, 1.2, 1, 35, LAVA, 0.7);
    lump(giants, x - 0.2, 9.9, z, 0.42, 1, 0.4, 36, LAVA, 0.6);
    for (const s of [-1, 1]) lump(giants, x - 0.9, 5, z + s * 1.45, 0.62, 1.7, 0.55, 37 + s, LAVA, 0.6);
    splashes.push({ x: x - 3.4, y: 0.3, z: z + 1.6, d: Math.max(0.2, -inland(x - 3, z + 1)), nx: -0.7, nz: 0.7, power: 1.1 });
  }
  const gateU = roadNear(-38, 45.4).u;
  const GATE = roadAt(gateU);
  rockGate(giants, GATE.x, GATE.y, GATE.z, GATE.tx, GATE.tz, 5.6, 8.4, 5);
  for (const s of [-1, 1]) for (const [k, h, q] of [[8.6, 4.4, 2.6], [10.6, 2.6, 2.1]] as const) { const p = roadAt(gateU + s * 1.6, s * k); lump(giants, p.x, landAt(p.x, p.z) + h * 0.3, p.z, q, h, q * 1.1, 50 + k * s); }
  add(giants.build(), rockMat, false);

  // ═══ 方塊做的東西 ═══
  const t = new Parts(new Geo(0.6), new Geo(1), new Geo(), new Geo(), new Geo(), new Geo());
  const put = (s: number, lat: number, y?: number, turn = 0) => { const q = place(PATH, t.paint, s, lat, y, turn); t.at(q.x, q.y, q.z, q.ry); return q; };
  // ── 木階梯、木棧道 ──
  {
    const tones = ['#b58a5e', '#a87d52', '#c1966a', '#9f7549', '#b98f62'];
    const plank = (s: number, d: number, y: number, hw: number) => {
      const q = toWorld(s, 0);
      const f = frameAt(s);
      t.wood.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz));
      t.wood.box((r() - 0.5) * 0.04, -0.05, 0, hw * 2, 0.1, d, { color: pick(tones, r()), along: true, ao: 0.7 });
    };
    for (let k = Math.ceil(21 / STEP); k < 46 / STEP; k += 1) { const s = k * STEP + STEP / 2; plank(s, STEP + 0.07, stepY(s) - 0.02, halfWidth(s)); }
    for (let s = S.walk + 0.12; s < LENGTH + 0.6; s += 0.25) plank(s, 0.235, stepY(Math.min(s, LENGTH)) - 0.02, halfWidth(Math.min(s, LENGTH)) + (s > LENGTH ? 0.02 : 0));
    // 底下的柱子和橫樑
    for (const [a, b] of [[21.4, 45], [S.walk + 1, LENGTH + 0.4]] as const) for (let s = a; s <= b; s += 2.1) for (const side of [-1, 1]) {
      const l = side * (halfWidth(Math.min(s, LENGTH)) - 0.16);
      const q = toWorld(s, l);
      const y = heightAt(s);
      const g = landAt(q.x, q.z);
      if (g > y - 0.3) continue;
      t.wood.at(q.x, 0, q.z);
      t.wood.cyl(0, g - 0.3, 0, 0.1, 0.09, y - g + 0.2, 7, '#7d5a3a', 0.7);
      if (side > 0) bar(t.wood, [q.x, y - 0.2, q.z], (() => { const p = toWorld(s, -l); return [p.x, y - 0.2, p.z] as V3; })(), 0.07, '#85623f');
    }
    // 斜樑
    for (const side of [-1, 1]) for (let s = 21; s < 45.6; s += 2) { const [a, b] = [toWorld(s, side * (halfWidth(s) - 0.05)), toWorld(s + 2, side * (halfWidth(s + 2) - 0.05))]; bar(t.wood, [a.x, heightAt(s) - 0.16, a.z], [b.x, heightAt(s + 2) - 0.16, b.z], 0.08, '#7d5a3a'); }
  }
  // ── 木欄杆 ──
  const rail = (s0: number, s1: number, side: number, out = 0) => {
    const n = Math.max(1, Math.round((s1 - s0) / 1.6));
    const p = (i: number, h: number): V3 => { const s = s0 + ((s1 - s0) * i) / n; const q = toWorld(s, side * (halfWidth(Math.min(s, LENGTH)) + out)); return [q.x, heightAt(s) + h, q.z]; };
    for (let i = 0; i <= n; i += 1) {
      const [x, y, z] = p(i, 0);
      t.wood.at(x, y, z);
      t.wood.cyl(0, -0.4, 0, 0.07, 0.065, 1.34, 7, '#8a6642', 0.8, '#a88258');
      if (i < n) { bar(t.wood, p(i, 0.92), p(i + 1, 0.92), 0.045, '#a9825a'); bar(t.wood, p(i, 0.5), p(i + 1, 0.5), 0.032, '#9c7850'); }
    }
  };
  rail(21.2, 45.6, 1); rail(21.2, 45.6, -1);
  rail(S.walk + 0.3, LENGTH + 0.4, -1); rail(S.walk + 0.3, LENGTH + 0.4, 1);
  {
    const hw = halfWidth(LENGTH);
    const [a, b] = [toWorld(LENGTH + 0.4, -hw), toWorld(LENGTH + 0.4, hw)];
    for (let i = 0; i <= 5; i += 1) { t.wood.at(a.x + ((b.x - a.x) * i) / 5, DECK_Y, a.z + ((b.z - a.z) * i) / 5); t.wood.cyl(0, -0.4, 0, 0.07, 0.065, 1.34, 7, '#8a6642', 0.8, '#a88258'); }
    for (const [h, k] of [[0.92, 0.045], [0.5, 0.032]] as const) bar(t.wood, [a.x, DECK_Y + h, a.z], [b.x, DECK_Y + h, b.z], k, '#a9825a');
  }
  // 坡頂右邊：矮木樁和繩子
  {
    const pt = (s: number): V3 => { const q = toWorld(s, halfWidth(s) + 0.5); return [q.x, landAt(q.x, q.z), q.z]; };
    for (let s = -3; s < 19; s += 2.1) { const [a, b] = [pt(s), pt(s + 2.1)]; t.wood.at(...a); t.wood.cyl(0, -0.3, 0, 0.085, 0.075, 1.05, 7, '#8a6642', 0.75, '#b08a60'); if (s + 2.1 < 19) rope(t.paint, [a[0], a[1] + 0.62, a[2]], [b[0], b[1] + 0.62, b[2]], 0.13, '#e8d8b4'); }
  }
  // ── 石板：坡頂的廣場、礁岩平台上的路、池子旁邊 ──
  const slab = (x: number, y: number, z: number, w: number, d: number, turn: number, dark = 0) => { t.stone.at(x, y, z, turn); t.stone.box(0, -0.09, 0, w, 0.22, d, { color: pick(dark ? ['#9b9486', '#8d8678', '#a8a092'] : ['#cfc3a8', '#c2b598', '#dacfb4', '#b9ab8f'], r()), ao: 0.6 }); };
  for (const [s0, s1, dark] of [[-14, 21, 0], [46, S.walk + 0.2, 1]] as const) for (let s = s0 + 0.3; s < s1; s += 0.62) {
    const hw = halfWidth(Math.max(0, s)) - (dark ? 0.05 : 0.25);
    const f = frameAt(s);
    let l = -hw - r() * 0.3;
    while (l < hw) {
      const w = 0.6 + r() * 0.85;
      const [a, b] = [Math.max(-hw, l), Math.min(hw, l + w)];
      if (b - a > 0.22 && r() > (Math.abs(l + w / 2) > hw * 0.7 ? 0.3 : 0.03)) { const q = toWorld(s + (r() - 0.5) * 0.06, (a + b) / 2); slab(q.x, heightAt(s) + 0.005 + r() * 0.018, q.z, b - a - 0.05, 0.57, Math.atan2(-f.tx, -f.tz) + (r() - 0.5) * 0.05, dark); }
      l += w;
    }
  }
  for (const p of POOLS) for (let k = 0; k < p.r * 11; k += 1) {
    const [a, d] = [(k / (p.r * 11)) * Math.PI * 2 + r() * 0.1, p.r + 1.05 + (k % 2) * 0.62 + r() * 0.12];
    const [x, z] = [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d];
    const q = nearest(x, z);
    if (q.dist < halfWidth(q.s) || poolGap(x, z) < 0.8 || r() < 0.2) continue;
    slab(x, meshY(x, z) + 0.07, z, 0.62 + r() * 0.3, 0.56, a, 1);
  }

  // ── 三個溫泉池 ──
  // 下池子的開口朝路這邊
  const gaps = POOLS.map((p) => { const q = nearest(p.x, p.z); const c = toWorld(q.s, 0); return Math.atan2(c.x - p.x, c.z - p.z); });
  POOLS.forEach((p, i) => { poolWall(t, p, 1.35, r, gaps[i]! + (i ? 0 : -0.95)); solid.push({ x: p.x, z: p.z, r: p.r + 0.62 }); });
  const su = { body: { value: new Color() }, edge: { value: new Color() }, glint: { value: new Color() }, lamp: { value: new Color() } };
  // 池子旁邊：水溫的牌子、木桶、毛巾、涼鞋
  POOLS.forEach((p, i) => {
    const a = gaps[i]! + (i ? 0.62 : -1.62);
    const [x, z] = [p.x + Math.sin(a) * (p.r + 0.95), p.z + Math.cos(a) * (p.r + 0.95)];
    t.at(x, meshY(x, z), z, gaps[i]);
    t.wood.box(0, 0.45, 0, 0.08, 1.1, 0.08, { color: '#7a5434' });
    t.wood.box(0, 1.08, -0.02, 0.8, 0.44, 0.05, { color: '#7a5434' });
    panel(t, (['warm', 'mild', 'hot'] as const)[i]!, 0, 1.08, 0.012, 0.74);
    for (const [da, d, kind] of [[-0.5, 0.36, 0], [-0.38, 1.1, 1 + ((i + 1) % 3)], [-0.62, 1.15, 1], [0.44, 1.05, 2 + (i % 2)], [-2.5, 0.36, 0], [-2.75, 0.34, 1]] as const) {
      const b = gaps[i]! + (i ? 0 : -0.95) + da * (3.6 / p.r) * (Math.abs(da) > 1 ? 0.9 : 1);
      const [bx, bz] = [p.x + Math.sin(b) * (p.r + d), p.z + Math.cos(b) * (p.r + d)];
      const q = nearest(bx, bz);
      if (d > 0.9 && q.dist < halfWidth(q.s) - 0.3) continue;
      t.at(bx, d < 0.5 ? p.y + 0.23 : meshY(bx, bz) + 0.12, bz, b + r());
      bathThings(t, kind);
    }
  });

  // ── 牌子、大門 ──
  put(20.6, 0, heightAt(20.6));
  for (const s of [-1, 1]) {
    t.wood.cyl(s * 2.05, -0.8, 0, 0.17, 0.145, 4.9, 10, '#6e4526', 0.75);
    t.stone.cyl(s * 2.05, -0.5, 0, 0.32, 0.28, 0.72, 8, '#9a948a', 0.7, '#b8b2a6');
    solid.push({ ...toWorld(20.6, s * 2.05), r: 0.35 });
    t.lamp.box(s * 1.62, 3.02, 0.02, 0.2, 0.28, 0.2, { color: '#ffffff' });
    t.wood.box(s * 1.62, 3.2, 0.02, 0.28, 0.06, 0.28, { color: '#4a2c1a' });
    const v = t.world(s * 1.62, 3, 0.02);
    lampsAt.push({ x: v.x, y: v.y, z: v.z, r: 1 });
  }
  t.wood.box(0, 3.95, 0, 5.1, 0.2, 0.26, { color: '#7d5230', along: true });
  t.wood.box(0, 3.36, 0, 4.3, 0.13, 0.18, { color: '#7d5230', along: true });
  t.wood.box(0, 3.66, 0, 2.5, 0.5, 0.1, { color: '#4a2c1a' });
  panel(t, 'gate', 0, 3.66, 0.062, 2.42);
  {
    // 茅草一樣的小屋簷
    for (const s of [-1, 1]) { const v = (x: number, y: number, z: number): V3 => [x, y, z]; t.wood.quad(s > 0 ? [v(-2.75, 4.06, 0.62), v(2.75, 4.06, 0.62), v(2.6, 4.42, 0), v(-2.6, 4.42, 0)] : [v(2.75, 4.06, -0.62), v(-2.75, 4.06, -0.62), v(-2.6, 4.42, 0), v(2.6, 4.42, 0)], [[0, 0], [5, 0], [5, 0.6], [0, 0.6]], ['#c8a45c'], [0.85, 0.85, 1.05, 1.05]); t.wood.quad(s > 0 ? [v(2.75, 4.05, 0.62), v(-2.75, 4.05, 0.62), v(-2.6, 4.4, 0), v(2.6, 4.4, 0)] : [v(-2.75, 4.05, -0.62), v(2.75, 4.05, -0.62), v(2.6, 4.4, 0), v(-2.6, 4.4, 0)], [[0, 0], [5, 0], [5, 0.6], [0, 0.6]], ['#8a6a3a'], [0.6]); }
  }
  const post = (s: number, lat: number, key: Parameters<typeof panel>[1], w: number, y: number, turn = 0, base?: number) => {
    const q = put(s, lat, base, turn);
    for (const k of [-1, 1]) t.wood.box(k * (w / 2 - 0.12), y / 2 - 0.1, -0.06, 0.09, y + 0.5, 0.09, { color: '#6e4526' });
    t.wood.box(0, y, -0.03, w + 0.08, 0.1, 0.05, { color: '#6e4526' });
    panel(t, key, 0, y, 0.0, w);
    solid.push({ x: q.x, z: q.z, r: 0.45 });
  };
  post(17.6, 3.6, 'down', 1.9, 1.3, -0.55);
  post(1.2, 4.6, 'island', 2.3, 1.5, -0.9);
  post(70.4, 3.4, 'rock', 1.9, 1.15, -0.5);
  post(S.deck + 0.4, -3.1, 'sunrise', 1.8, 1.35, 0.6, DECK_Y);

  // ── 燈塔、小屋、矮牆 ──
  const LY = landAt(LIGHT.x, LIGHT.z);
  t.at(LIGHT.x, LY, LIGHT.z, 2.0);
  lightTower(t);
  {
    const [x, z] = [LIGHT.x - 6.6, LIGHT.z + 0.2];
    t.at(x, landAt(x, z) - 0.1, z, 2.5);
    // 公路就在旁邊，小屋要避開
    if (Math.abs(roadNear(x, z).d) > ROAD_HALF + 3.4) keeperHouse(t);
    for (let k = 0; k < 9; k += 1) { const a = -0.9 + k * 0.4; const [wx, wz] = [LIGHT.x + Math.sin(a) * 4, LIGHT.z - Math.cos(a) * 4]; t.stone.at(wx, landAt(wx, wz), wz, -a); t.stone.box(0, 0.2, 0, 1.66, 0.9, 0.3, { color: '#f4f0e6', ao: 0.75 }); }
  }

  // ── 環島公路：海邊的護欄石、里程碑、路牌、電線桿 ──
  for (let u = 0; u < ROAD_LEN; u += 2.6) {
    const q = roadAt(u, ROAD_HALF + 0.55);
    if (Math.hypot(q.x - PARK.x, q.z - PARK.z) < 11 || q.z > 6 && q.x > -8 || Math.abs(((u - gateU + ROAD_LEN * 1.5) % ROAD_LEN) - ROAD_LEN / 2) < 5) continue;
    // 木階梯旁邊不放：從階梯往上看會擋在鏡頭前面
    if (nearest(q.x, q.z).dist < 9) continue;
    t.stone.at(q.x, landAt(q.x, q.z), q.z, Math.atan2(q.tx, q.tz));
    const k = Math.round(u / 2.6) % 2;
    t.stone.box(0, 0.18, 0, 0.3, 0.72, 1.7, { color: k ? '#f4f1e8' : '#ece8dc', ao: 0.7 });
    if (Math.abs(q.z) > 0) t.paint.at(q.x, landAt(q.x, q.z), q.z, Math.atan2(q.tx, q.tz)).box(-0.155, 0.36, 0, 0.012, 0.16, 0.5, { color: k ? '#e0382c' : '#f2c03c' });
  }
  const roadSign = (u: number, side: number, key: Parameters<typeof panel>[1], w: number, y: number) => {
    const q = roadAt(u, side);
    t.at(q.x, landAt(q.x, q.z), q.z, Math.atan2(-q.tx, -q.tz));
    t.paint.cyl(0, -0.3, -0.05, 0.05, 0.045, y + 0.5, 7, '#c4c8ce');
    panel(t, key, 0, y, 0.0, w);
    t.paint.box(0, y, -0.012, w * 0.9, w * 0.2, 0.012, { color: '#8a8e96' });
  };
  const uOf = (x: number, z: number) => roadNear(x, z).u;
  roadSign(uOf(-20, -36), -3.4, 'deer', 0.9, 2.1);
  roadSign(uOf(-22.6, -62), 3.6, 'light', 2, 1.9);
  roadSign(uOf(-60, -88), 3.5, 'limit', 0.85, 2.1);
  roadSign(uOf(-80, 10), 3.5, 'limit', 0.85, 2.1);
  roadSign(gateU - 17, 3.5, 'arch', 2, 1.8);
  // 電線桿沿著靠山那邊
  {
    const poles: V3[] = [];
    for (let u = uOf(-66, -82); u < uOf(-6, 39.6) + (uOf(-6, 39.6) < uOf(-66, -82) ? ROAD_LEN : 0); u += 17) {
      const q = roadAt(u, -4.4);
      const y = landAt(q.x, q.z);
      t.paint.at(q.x, y, q.z, Math.atan2(q.tx, q.tz));
      t.paint.cyl(0, -0.5, 0, 0.14, 0.1, 7.4, 8, '#9a968c');
      t.paint.box(0, 6.3, 0, 1.7, 0.1, 0.1, { color: '#6a6660' });
      for (const x of [-0.75, 0, 0.75]) t.paint.cyl(x, 6.35, 0, 0.05, 0.04, 0.16, 6, '#e8e6de');
      poles.push([q.x, y + 6.5, q.z]);
    }
    for (let i = 0; i + 1 < poles.length; i += 1) for (const o of [-0.6, 0.6]) { const [a, b] = [poles[i]!, poles[i + 1]!]; rope(t.paint, [a[0] + o, a[1], a[2]], [b[0] + o, b[1], b[2]], 0.7, '#3a3d46'); }
  }
  // ── 漁港：防波堤、紅燈塔、消波塊、碼頭和一排房子 ──
  for (let z = DIKE.z0; z < DIKE.z1; z += 3) { t.stone.at(DIKE.x, 0, z + 1.5); t.stone.box(0, -0.7, 0, 3, 3.6, 3.02, { color: pick(['#b4aea2', '#a9a397', '#bdb7ab'], r()), ao: 0.6 }); t.stone.box(-1.25, 1.4, 0, 0.5, 0.7, 3.02, { color: '#c4beb2' }); }
  for (let x = DIKE.x; x < -88; x += 3) { t.stone.at(x + 1.5, 0, DIKE.z1); t.stone.box(0, -0.7, 0, 3.02, 3.4, 3, { color: pick(['#b4aea2', '#a9a397'], r()), ao: 0.6 }); }
  for (let i = 0; i < 34; i += 1) tetrapod(t.stone, DIKE.x - 2.4 - r() * 1.8, -0.8 - r() * 0.5, DIKE.z0 + (i / 34) * (DIKE.z1 - DIKE.z0), r);
  t.at(DIKE.x, 1.1, DIKE.z0 + 1.4);
  harborLight(t);
  for (let z = -40; z < -10; z += 4) { const x = -87.4 - 2.4 * smooth(-32, -14, z); t.stone.at(x, 0, z + 2); t.stone.box(0, -0.6, 0, 3.4, 3, 4.05, { color: pick(['#a9a397', '#b4aea2'], r()), ao: 0.6 }); }
  // 房子都在公路靠山那一邊，正面朝路
  for (const [u, w, d, n, wall, roof] of ([[-78, -44, 6.4, 5.4, 2, '#f0ead8', '#3f7a8a'], [-77.4, -35.5, 6, 5.4, 1, '#e8c8a8', '#a83a2c'], [-77.4, -27, 7, 5.6, 2, '#d8e4e0', '#5a7a8a'], [-78.4, -18, 6, 5.4, 3, '#f4e6c4', '#b8603c'], [-80.4, -8.6, 6.6, 5.4, 1, '#e4dcd0', '#3f8a7a'], [-82, 2, 6, 5.4, 2, '#f0d8c4', '#8a5a48']] as const).map(([x, z, ...q]) => [uOf(x, z), ...q] as const)) {
    const q = roadAt(u, -(ROAD_HALF + 1.7 + d / 2));
    t.at(q.x, roadAt(u).y - 0.2, q.z, Math.atan2(-q.tz, q.tx));
    house(t, w, d, n, wall, roof, r);
  }

  // ═══ 攤子 ═══
  const cart = (shop: number, s: number, lat: number, name: string, awning: string, goods: readonly string[], keeper: readonly [number, number, number, number], ware?: 'cup' | 'bowl'): StallDef => {
    const q = toWorld(s, lat);
    const f = frameAt(s);
    return { shop, x: q.x, y: heightAt(s) + 0.02, z: q.z, ry: Math.atan2(-f.tx, -f.tz) + (lat > 0 ? -1 : 1) * 1.2, name, awning, goods, keeper, ...(ware ? { ware } : {}) };
  };
  const EGG_S = 51.2;
  const carts = stalls(kit, [
    cart(0, 6.6, -4.5, '海草冰', '#2f9aa8', ['#5a3a2a', '#f4f0e6', '#c88a3c', '#6a4632'], [1, 2, 1, 4], 'cup'),
    cart(1, 10.4, -4.6, '飛魚卵香腸', '#e0563a', ['#c8543a', '#d86a44', '#b8442e'], [0, 5, 0, 2]),
    cart(2, EGG_S, -4.3, '溫泉蛋', '#c8a04a', ['#f6e8cc', '#ecd2aa', '#fff6e4'], [2, 3, 0, 1]),
  ]);
  const wells: { x: number; y: number; z: number; r: number }[] = [];
  const wellAt = put(54.7, -4.4, undefined, Math.PI / 2 - 0.3);
  const eggSteam = eggWell(t, wells, r);
  solid.push({ x: wellAt.x, z: wellAt.z, r: 1.1 });
  {
    const q = put(56.9, -4.5, undefined, 0.9);
    for (const k of [-1, 1]) t.wood.box(k * 0.72, 0.5, -0.05, 0.08, 1.4, 0.08, { color: '#6e4526' });
    panel(t, 'egg', 0, 1.1, 0, 1.7);
    solid.push({ x: q.x, z: q.z, r: 0.4 });
  }

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  // 主池裡：靠著池壁坐在水裡的台階上，對著海和日出
  const main = POOLS[0]!;
  [-0.62, -0.2, 0.22, 0.64].forEach((o, i) => {
    const yaw = SUN_YAW + o;
    const [x, z] = [main.x - Math.sin(yaw) * (main.r - 0.46), main.z + Math.cos(yaw) * (main.r - 0.46)];
    const look = SUN_YAW + o * 0.25;
    seats.push({ index: 4 + i, x, y: main.y - 0.27, z, face: Math.PI - look, view: { yaw: look, dist: 3.6, up: 1.6, aim: 0.95 } });
  });
  // 日出平台：兩張長椅
  ([[-1.55, -0.12], [1.5, 0.1]] as const).forEach(([lat, o], i) => {
    const s = LENGTH - 4.6;
    const q = toWorld(s, lat);
    const yaw = SUN_YAW - 0.16 + o;
    t.at(q.x, DECK_Y + 0.03, q.z, Math.PI - yaw);
    deckBench(t);
    solid.push({ x: q.x, z: q.z, r: 0.8 });
    // 坐的人面向 +z，左手邊是 +x
    [0.45, -0.45].forEach((dx, k) => { const v = t.world(dx, 0.46, 0.06); seats.push({ index: 8 + i * 2 + k, x: v.x, y: v.y, z: v.z, face: Math.PI - yaw, view: { yaw: yaw + 0.02, dist: 3.9, up: 1.35, aim: 0.9 } }); });
  });
  { const q = toWorld(LENGTH - 0.6, 1.4); t.at(q.x, DECK_Y, q.z, Math.PI - 0.3); scope(t); solid.push({ x: q.x, z: q.z, r: 0.35 }); }

  // ═══ 小燈 ═══
  const pools: V3[] = [];
  const lamp = (s: number, lat: number, y?: number) => { const q = toWorld(s, lat); const g = y ?? meshY(q.x, q.z); bollard(t, q.x, g, q.z, lampsAt); pools.push([q.x, g + 0.09, q.z]); };
  for (const [s, side] of [[3, 1], [9, 1], [15, 1]] as const) lamp(s, side * (halfWidth(s) + 0.9));
  for (let s = 23; s < 46; s += 4.4) lamp(s, (Math.round(s) % 2 ? 1 : -1) * (halfWidth(s) - 0.12), stepY(s));
  for (const [s, lat] of [[48.4, 3.1], [57.6, -3.2], [66.4, -3], [68.6, 2.9]] as const) lamp(s, lat);
  for (const [s, side] of [[76, 1], [81, -1], [S.deck + 2.6, 1], [LENGTH - 0.4, -1]] as const) lamp(s, side * (halfWidth(s) - 0.2), heightAt(s));

  // ═══ 植物 ═══
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const [reed, blade, fruit] = [new Geo(), new Geo(), new Geo()];
  const clear = (x: number, z: number, k: number) => {
    const q = nearest(x, z);
    const road = roadNear(x, z);
    // 階梯旁邊空出來：往右轉頭看海的時候，鏡頭會退到崖邊
    return (z > 3 || q.dist > halfWidth(q.s) + k + (q.s > 21 && q.s < 47 ? 3.4 : 0)) && Math.abs(road.d) > ROAD_HALF + 0.35 + k * 0.7 && Math.hypot(x - LIGHT.x, z - LIGHT.z) > 3 + k && !(z > -20 && z < 2 && x < 0 && x > -10 - k) && !(z >= 2 && z < 14 && Math.abs(x) < 4 + k);
  };
  // 草：溫泉這一側的坡頂和崖邊、公路兩旁
  for (let n = 0; n < (mobile ? 2100 : 3600); n += 1) {
    const byRoad = n % 2 === 1;
    let [x, z] = [-26 + r() * 38, 14 - r() * 116];
    if (byRoad) { const q = roadAt(r() * ROAD_LEN, (r() < 0.5 ? -1 : 1) * (ROAD_HALF + 0.6 + r() * r() * 5)); [x, z] = [q.x, q.z]; }
    if (bluffIn(x, z) < (byRoad ? 0.4 : 1.2) || !clear(x, z, 0.3)) continue;
    const y = landAt(x, z) - 0.06;
    const H = 0.34 + r() * 0.5 + (noise(x * 0.14, z * 0.14) > 0.2 ? 0.4 : 0);
    const a = r() * Math.PI;
    for (const b of [a, a + 1.4]) { const [dx, dz] = [Math.cos(b) * H * 0.42, Math.sin(b) * H * 0.42]; reed.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + H, z + dz], [x - dx, y + H, z - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#f4ffd8', '#e4f4b8', '#fff4cc', '#d8ecb0'], r())], [0.75, 0.75, 1.08, 1.08], [0, 1, 0], true); }
  }
  for (let n = 0; n < 700; n += 1) { const [x, z] = [-20 + r() * 34, 16 - r() * 110]; if (bluffIn(x, z) < 0.8 || !clear(x, z, 0.2)) continue; tuft(plants.grass, r, x, landAt(x, z) - 0.03, z, 0.5, 0.22 + r() * 0.16, pick(['#eaffc8', '#d8f0b0', '#fff8d0'], r()), 2); }
  // 林投：崖邊、海邊
  const thorn = (x: number, z: number, H: number) => pandanus(plants.bark, blade, fruit, x, landAt(x, z), z, H, r);
  for (const [x, z, H] of [[9.2, 9, 1.5], [8.2, 1.4, 1.2], [6.8, -5.4, 1.3], [-15.8, -34, 1.5], [-15.2, -45, 1.4], [-16.4, -55, 1.7], [-18.6, -63, 1.5], [-18.4, -73.5, 1.6], [-17.8, -83, 1.3]] as const) if (clear(x, z, 0.9)) thorn(x, z, H);
  for (let n = 0, k = 0; n < 900 && k < (mobile ? 26 : 44); n += 1) {
    const q = roadAt(r() * ROAD_LEN, 4 + r() * 4);
    if (!clear(q.x, q.z, 1) || bluffIn(q.x, q.z) < 0.4 || q.x > -18 && q.z < 10) continue;
    k += 1;
    thorn(q.x, q.z, 1 + r() * 0.9);
  }
  // 椰子樹：漁港和南岸
  const palms = new Geo();
  const palm = (x: number, z: number, H: number) => {
    const [dir, lean, y0] = [r() * 6.28, H * 0.22, landAt(x, z) - 0.3];
    const p = (k: number) => new Vector3(x + Math.sin(dir) * lean * k * k, y0 + H * k, z - Math.cos(dir) * lean * k * k);
    for (let i = 0; i < 6; i += 1) limb(plants.bark, p(i / 6), p((i + 1.06) / 6), 0.2 - 0.09 * (i / 6), 0.18 - 0.09 * (i / 6), i % 2 ? '#c9b79c' : '#b8a589');
    const top = p(1);
    for (let i = 0; i < 13; i += 1) {
      const a = (i / 13) * Math.PI * 2 + r() * 0.25;
      let tilt = i % 3 === 0 ? 0.9 : i % 3 === 1 ? 0.45 : 0.05;
      let q = top.clone();
      for (let k = 0; k < 4; k += 1) {
        const w = q.clone().add(new Vector3(Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)).multiplyScalar(0.72));
        for (const s of [-1, 1]) { const [sx, sz] = [Math.cos(a) * s * 0.55, -Math.sin(a) * s * 0.55]; palms.quad([[q.x, q.y, q.z], [w.x, w.y, w.z], [w.x + sx, w.y - 0.24, w.z + sz], [q.x + sx, q.y - 0.24, q.z + sz]], [[k / 4, 0.5], [(k + 1) / 4, 0.5], [(k + 1) / 4, s > 0 ? 1 : 0], [k / 4, s > 0 ? 1 : 0]], [pick(['#ffffff', '#f2ffd8', '#e2f4c4'], r())], [i % 3 === 2 ? 0.8 : 1], [0, 1, 0], true); }
        q = w;
        tilt -= 0.4;
      }
    }
  };
  for (const [x, z, H] of [[-84.6, -47, 5.4], [-85, -30.6, 4.8], [-84.4, 10, 5.6], [-82, 20, 5], [-72, 38, 5.4], [-60, 46, 5.8], [-26, 50.4, 5], [-10, 47, 5.4], [5, 38, 5], [-85.4, -2, 5]] as const) palm(x, z, H);
  // 山上的樹、灌木
  const TONES = [['#ffffff', '#ecffdc', '#d8ecc8'], ['#c8dcb0', '#b4cc9c', '#d8e4b8'], ['#f0f6c8', '#dce8b4', '#f8f8d8']] as const;
  for (let n = 0, k = 0; n < 2600 && k < (mobile ? 190 : 330); n += 1) {
    const [x, z] = [-80 + r() * 84, 42 - r() * 124];
    const road = roadNear(x, z);
    // 燈塔岬角的草原留給梅花鹿
    if (road.d < 7 || bluffIn(x, z) < 6 || (z < -50 && road.d < 17) || (road.d < 13 && r() < 0.6)) continue;
    k += 1;
    const w = 1.5 + r() * 1.7;
    blob(plants.green, { x, y: landAt(x, z) + w * 0.5, z, rx: w, ry: w * 0.8, n: 11, size: w * 1.15, tones: pick(TONES, r()) }, r, 0.55);
  }
  for (let n = 0, k = 0; n < 800 && k < 46; n += 1) {
    const [x, z] = [-25 + r() * 36, 20 - r() * 116];
    if (bluffIn(x, z) < 1 || !clear(x, z, 1.1) || (x > 0 && z < 6)) continue;
    k += 1;
    const w = 0.45 + r() * 0.5;
    blob(plants.green, { x, y: landAt(x, z) + w * 0.4, z, rx: w, ry: w * 0.62, n: 14, size: 0.66, tones: pick(TONES, r()) }, r, 0.55);
  }

  // 崖壁上長出來的草和小灌木
  for (let n = 0, k = 0; n < 1600 && k < (mobile ? 46 : 80); n += 1) {
    const [x, z] = [-18 + r() * 34, 8 - r() * 104];
    const b = bluffIn(x, z);
    const q = nearest(x, z);
    if (b < -1.7 || b > 0.9 || q.dist < halfWidth(q.s) + (q.s < 47 ? 4.4 : 1.6)) continue;
    k += 1;
    const w = 0.24 + r() * 0.34;
    if (k % 3) blob(plants.green, { x, y: landAt(x, z) + w * 0.25, z, rx: w * 1.3, ry: w, n: 9, size: 0.5, tones: pick(TONES, r()) }, r, 0.5);
    else tuft(plants.fern, r, x, landAt(x, z) - 0.06, z, 0.9, 0.55, pick(['#ffffff', '#e4f8cc'], r()), 3);
  }

  // ═══ 材質、放進場景 ═══
  add(t.stone.build(), building(stoneTexture()));
  add(t.wood.build(), building(woodTexture()));
  add(t.paint.build(), building(null));
  const signs = keep(signTexture());
  const signMat = keep(new MeshLambertMaterial({ map: signs, vertexColors: true, alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs }));
  add(t.sign.build(), signMat, false);
  const glow = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), glow, false, false);
  add(t.lamp.build(), lampMat, false, false);
  add(reed.build(), windMaterial(kit, silverGrassTexture(), 0.2), false);
  add(blade.build(), windMaterial(kit, bladeTexture(), 0.05), true);
  add(palms.build(), kit.leafy(frondTexture(), 0.02), true);
  add(fruit.build(), keep(new MeshLambertMaterial({ vertexColors: true })), false);
  kit.addPlants(plants);
  springWater(kit, air, [...POOLS, ...wells], su);

  // ═══ 海、水花、天空、蒸氣 ═══
  const sea = ocean(kit, { box: [-124, 44, 82, -132], step: mobile ? 1.6 : 1.2, y: 0, shore: offShore, lace });
  const foam = spray(kit, splashes, 40);
  dawnSky(kit, air);
  {
    // 銀河從哈巴狗岩後面的海平線斜斜地升上來
    const a = SUN_YAW - 0.5;
    const [h, side] = [new Vector3(Math.sin(a), 0, -Math.cos(a)), new Vector3(Math.cos(a), 0, Math.sin(a))];
    air.aMilky.value.copy(h).cross(side.multiplyScalar(0.62).add(new Vector3(0, 0.78, 0)));
  }
  const halo = sunGlow(kit, air, 300, 250);
  const shoot = meteors(kit);
  const vapors: SteamSpot[] = [];
  POOLS.forEach((p, i) => { for (let k = 0; k < (i ? 5 : 8); k += 1) { const [a, d] = [k * 2.4 + i, Math.sqrt((k + 0.5) / (i ? 5 : 8)) * p.r * 0.86]; vapors.push({ x: p.x + Math.sin(a) * d, y: p.y + 0.15, z: p.z + Math.cos(a) * d, size: 1.15 + r() * 0.5, rise: 1.7 + r() * 0.9, spread: 0.4 }); } });
  vapors.push({ x: eggSteam[0], y: eggSteam[1], z: eggSteam[2], size: 0.6, rise: 1.5, spread: 0.25 });
  const mist = steam(kit, vapors, mobile ? 5 : 7, 70);

  // ═══ 遠方：海平線上的台灣（西邊）═══
  const hills = new Geo();
  for (const [x, z, w, h, st, sd] of [[-430, -110, 70, 40, 2.6, 71], [-470, 0, 90, 58, 2.4, 72], [-440, 130, 80, 46, 2.6, 73], [-400, 230, 70, 30, 2.8, 74]] as const) mountain(hills, x, z, -4, w, h, st, 0.1, ['#b8c4d8', '#c4cee0', '#aebcd2'], sd);
  const far = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  add(hills.build(), far, false, false);

  // ═══ 船 ═══
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  const boatLamp = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const kinds = ['#2f7ab8', '#c8442c'].map((c) => { const [g, l] = [new Geo(), new Geo()]; boat(g, l, c); return [keep(g.build()), keep(l.build())] as const; });
  const ships = [...MOORED, ...FAR_BOATS].map((_, i) => kinds[i % 2]!.map((g, k) => { const m = new Mesh(g, k ? boatLamp : plain); m.matrixAutoUpdate = false; m.userData.moves = true; m.frustumCulled = false; scene.add(m); return m; }));
  const dummy = new Object3D();
  const setShip = (i: number, x: number, z: number, ry: number, now: number, k: number) => {
    dummy.position.set(x, -0.1 + Math.sin(now * 0.9 + i * 2.1) * 0.14 * k, z);
    dummy.rotation.set(Math.sin(now * 0.8 + i) * 0.05 * k, ry, Math.cos(now * 0.66 + i * 3) * 0.045 * k);
    dummy.scale.setScalar(i >= MOORED.length ? 1.6 : 0.95);
    dummy.updateMatrix();
    for (const m of ships[i]!) { m.matrix.copy(dummy.matrix); m.matrixWorldNeedsUpdate = true; }
  };

  // ═══ 機車 ═══
  const COLORS = [['#3fb0b8', '#2a6a74'], ['#f0c23c', '#8a6a20'], ['#e8584a', '#7a2a28'], ['#f4f0e6', '#8a8a90']] as const;
  const bikes = COLORS.map(([a, b]) => { const s = scooter(a, b); return { body: keep(s.body), light: keep(s.light) }; });
  // 停成一排：車頭朝公路
  ([[1, 0], [2, 1.05], [3, 2.1], [0, 3.15], [2, 4.2]] as const).forEach(([k, o], i) => {
    const q = roadAt(at0.u - 2.2 - o, PARK_SIDE - 0.7 + (i % 2) * 0.12);
    for (const g of [bikes[k]!.body, bikes[k]!.light]) { const m = new Mesh(g, g === bikes[k]!.light ? lampMat : plain); m.position.set(q.x, landAt(q.x, q.z) + 0.02, q.z); m.rotation.y = Math.atan2(q.tz, -q.tx) + (r() - 0.5) * 0.14; m.castShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m); }
    solid.push({ x: q.x, z: q.z, r: 0.6 });
  });
  const mine = new Group();
  mine.userData.moves = true;
  const hat = new Mesh(keep(helmet()), plain);
  hat.visible = false;
  for (const m of [new Mesh(bikes[0]!.body, plain), new Mesh(bikes[0]!.light, lampMat)]) { m.userData.moves = true; m.frustumCulled = false; mine.add(m); }
  hat.userData.moves = true;
  hat.frustumCulled = false;
  scene.add(hat);
  // 車頭燈照在路上的一片光
  const headMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ float d = vP.y; float w = abs(vP.x - .5) * 2. / (.25 + .75 * d); float a = smoothstep(1., .2, w) * smoothstep(0., .1, d) * pow(max(0., 1. - d), 1.4); gl_FragColor = vec4(vec3(1., .86, .56) * a * .55, 1.); }',
  }));
  const headlight = new Mesh(keep(new PlaneGeometry(6, 10).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.09, 5.4)), headMat);
  headlight.visible = false;
  headlight.frustumCulled = false;
  mine.add(headlight);
  scene.add(mine);
  const trip = voyage();
  const was = { now: -1, aboard: false, asked: false };
  const headLamp = { x: PARK.x, y: 9, z: PARK.z, r: 1 };
  lampsAt.push(headLamp);
  let [turn, lean, pitch] = [0, 0, 0];
  let started = false;
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    trip.step(dt, was.aboard);
    const { d, v } = trip.st;
    const [a, b] = [roadAt(at0.u + d, rideSide(d)), roadAt(at0.u + d + 1.6, rideSide(Math.min(ROAD_LEN, d + 1.6)))];
    // 路邊的草地跟路面差一點點
    const off = smooth(LANE, PARK_SIDE, rideSide(d));
    const y = (off > 0.3 ? a.y + (landAt(a.x, a.z) - a.y) * smooth(0.3, 0.8, off) : a.y) + 0.04;
    const want = Math.atan2(b.x - a.x, b.z - a.z);
    const dir = trip.st.out ? want : Math.atan2(a.tx, a.tz);
    if (!started) { turn = dir; started = true; }
    const step = norm(dir - turn);
    turn = norm(turn + step * (1 - Math.exp(-dt * 5)));
    lean += (Math.max(-0.12, Math.min(0.12, -step * 0.7)) * Math.min(1, v / 4) - lean) * (1 - Math.exp(-dt * 3));
    pitch += (-Math.atan2(b.y - a.y, 1.6) * Math.min(1, v) - pitch) * (1 - Math.exp(-dt * 4));
    mine.position.set(a.x, y + Math.abs(Math.sin(now * 17)) * 0.006 * Math.min(1, v), a.z);
    mine.rotation.set(pitch, turn, was.aboard ? lean : 0.12, 'YXZ');
    mine.updateMatrixWorld();
    Object.assign(headLamp, { x: a.x + Math.sin(turn) * 1.6, y: y + 0.8, z: a.z + Math.cos(turn) * 1.6 });
  };
  const seatV = new Vector3();
  const ride: Ride = {
    emoji: '🛵',
    title: { 'zh-TW': '騎機車環島', 'en-US': 'Ride around the island' },
    board: { x: PARK.x + 2.1, z: PARK.z + 0.4, r: 3.2, up: 2.4 },
    ready: () => !trip.st.out,
    seat(now) {
      was.asked = was.aboard = true;
      drive(now);
      seatV.set(0, SCOOT.seat, SCOOT.z).applyMatrix4(mine.matrixWorld);
      hat.position.set(seatV.x, seatV.y + 0.73, seatV.z);
      hat.rotation.y = turn;
      return { x: seatV.x, y: seatV.y, z: seatV.z, heading: Math.PI - turn };
    },
    view: { dist: 4.3, up: 1.75, aim: 0.95, yaw: 0.1 },
  };

  // ═══ 梅花鹿 ═══
  const deer: DeerSpec[] = [
    { x: 6.8, z: 5, roam: 1.6 }, { x: 7.6, z: -2.4, roam: 1.4, stag: true }, { x: 5.6, z: 10.5, roam: 1.4, size: 0.82 }, { x: 5.4, z: -7.2, roam: 0.8, lie: true, ry: 0.8 },
    { x: -16.6, z: -47, roam: 0.7, ry: 1.6 }, { x: -17.6, z: -69, roam: 0.8, stag: true, ry: 1.8 },
    { x: -27.6, z: -56, roam: 2.4 }, { x: -30, z: -61, roam: 2.4, stag: true }, { x: -29.4, z: -68, roam: 2, size: 0.85 }, { x: -33, z: -72, roam: 1.4, lie: true, ry: 2.4 }, { x: -36, z: -80, roam: 2.2 }, { x: -45, z: -86, roam: 2 }, { x: -52, z: -83, roam: 1.8, stag: true },
  ];
  const herd = makeHerd(kit, mobile ? deer.filter((_, i) => i !== 2 && i !== 9 && i !== 11) : deer, { ground: (x, z) => landAt(x, z), blocked: (x, z) => bluffIn(x, z) < 1.4 || !clear(x, z, 0.5) });

  // ═══ 人：泡湯的、煮蛋的、拍日出的 ═══
  interface Extra { x: number; y: number; z: number; face: number; sit: boolean; c: ReturnType<typeof lookColors> }
  const soak = (i: number, yaw: number, c: Extra['c']): Extra => { const p = POOLS[i]!; return { x: p.x - Math.sin(yaw) * (p.r - 0.46), y: p.y - 0.3, z: p.z + Math.cos(yaw) * (p.r - 0.46), face: yaw, sit: true, c }; };
  const onPath = (s: number, lat: number, face: number, c: Extra['c'], y?: number): Extra => { const q = toWorld(s, lat); return { x: q.x, y: y ?? meshY(q.x, q.z) + 0.08, z: q.z, face, sit: false, c }; };
  const crowd: Extra[] = [
    soak(0, SUN_YAW + 2.1, lookColors(1, 4, { body: 1, acc: 4 })), soak(0, SUN_YAW + 2.62, lookColors(0, 1, { body: 0, acc: 0 })),
    soak(1, 0.5, lookColors(3, 5, { body: 1, acc: 0 })), soak(1, -0.4, lookColors(2, 2, { body: 0, acc: 0 })), soak(2, 0.1, lookColors(4, 3, { body: 0, acc: 0 })),
    onPath(53.05, -3.5, -1.0, lookColors(2, 6, { body: 1, acc: 2 })), onPath(LENGTH - 1.5, -3.1, 0.3, lookColors(0, 3, { body: 0, acc: 3 }), DECK_Y + 0.03), onPath(LENGTH - 0.8, -2.6, 0.45, lookColors(1, 5, { body: 1, acc: 4 }), DECK_Y + 0.03),
  ];
  const people = crowd.filter((_, i) => !mobile || (i !== 4 && i !== 7)).map((p, i) => { const person = makePerson(p.c, 4 + i * 1.9); scene.add(person.group); keep(person); if (!p.sit) solid.push({ x: p.x, z: p.z, r: 0.35 }); return { person, ...p, i }; });

  // ═══ 晚上的光：遠的燈、小燈腳下、燈塔的光束 ═══
  const halos: [number, number, number, number][] = [[LIGHT.x, LY + TOWER - 0.4, LIGHT.z, 5.4], [DIKE.x, 6.2, DIKE.z0 + 1.4, 3], ...[-44, -35.5, -27, -18, -8.6, 2].map((z): [number, number, number, number] => [-81.6, 5, z, 3.6]), ...FAR_BOATS.map((): [number, number, number, number] => [0, 0, 0, 7])];
  const haloG = keep(new BufferGeometry());
  haloG.setAttribute('position', new Float32BufferAttribute(halos.flatMap(([x, y, z]) => [x, y, z]), 3));
  haloG.setAttribute('aSize', new Float32BufferAttribute(halos.map((h) => h[3]), 1));
  const lights = new Points(haloG, keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    vertexShader: 'attribute float aSize; void main(){ vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(projectionMatrix[1][1] * aSize * 330. / -v.z, 5., 150.); }',
    fragmentShader: 'void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.6) * .8; gl_FragColor = vec4(vec3(1., .74, .4) * a, 1.); }',
  })));
  lights.frustumCulled = false;
  lights.renderOrder = 5;
  scene.add(lights);
  const spotsOn = keep(new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ float a = max(0., 1. - length(vP)); gl_FragColor = vec4(vec3(1., .6, .26) * a * a * .42, 1.); }',
  })), pools.length));
  pools.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(3.2, 1, 3.2); dummy.updateMatrix(); spotsOn.setMatrixAt(i, dummy.matrix); });
  spotsOn.computeBoundingSphere();
  scene.add(spotsOn);
  const beamMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying float vZ, vF; varying vec3 vN, vV; void main(){ vZ = abs(position.z) / 90.; vec4 p = modelViewMatrix * vec4(position, 1.); vF = smoothstep(9., 34., distance(cameraPosition.xz, modelMatrix[3].xz)); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float vZ, vF; varying vec3 vN, vV; void main(){ float a = (.35 + .65 * vF) * pow(abs(dot(normalize(vN), normalize(vV))) + .0001, 1.8) * pow(max(0., 1. - vZ), 1.5) * .34; gl_FragColor = vec4(vec3(1., .93, .7) * a, 1.); }',
  }));
  const cone = keep(new BufferGeometry());
  {
    const [p, n, ix]: [number[], number[], number[]] = [[], [], []];
    for (const s of [1, -1]) { const b = p.length / 3; for (let i = 0; i <= 22; i += 1) { const a = (i / 22) * Math.PI * 2; for (const k of [0, 1]) { p.push(Math.sin(a) * (0.3 + k * 4.8), Math.cos(a) * (0.3 + k * 3.2) - k * 2.2, s * k * 90); n.push(Math.sin(a), Math.cos(a), 0); } if (i < 22) ix.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2, b + i * 2 + 3, b + i * 2 + 2); } }
    cone.setAttribute('position', new Float32BufferAttribute(p, 3));
    cone.setAttribute('normal', new Float32BufferAttribute(n, 3));
    cone.setIndex(ix);
  }
  const beam = new Mesh(cone, beamMat);
  beam.position.set(LIGHT.x, LY + TOWER - 0.4, LIGHT.z);
  beam.frustumCulled = false;
  beam.renderOrder = 6;
  scene.add(beam);

  // ═══ 海鳥 ═══
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.14, 0, 0, 0.18, 0.55, 0.24, 0.04, 0.55, 0.24, 0.04, 1.12, 0.1, -0.2, 0.52, 0.22, -0.13, 0, 0, 0.18, 0, 0, -0.14, -0.55, 0.24, 0.04, -0.55, 0.24, 0.04, -0.52, 0.22, -0.13, -1.12, 0.1, -0.2, 0, 0.03, 0.42, 0.08, 0, -0.34, -0.08, 0, -0.34], 3));
  wing.computeVertexNormals();
  const GULLS = mobile ? 8 : 14;
  const gulls = keep(new InstancedMesh(wing, keep(new MeshBasicMaterial({ color: '#fff4e6', side: DoubleSide })), GULLS));
  gulls.frustumCulled = false;
  scene.add(gulls);
  const m4 = new Matrix4();
  const haloAt = haloG.getAttribute('position');
  const FIRST = halos.length - FAR_BOATS.length;
  let before = -1;
  let dark = false;
  return {
    seats,
    shops: carts.shops.map((x) => ({ ...x, r: 3.6 })),
    rides: [ride],
    setNight(v) {
      dark = v;
      setAir(air, v ? STARS : DAWN);
      sea.set(v ? SEA_NIGHT : SEA_DAY);
      foam.set(v ? '#bcd0f8' : '#fff8ec', v ? '#5068a4' : '#c4ccdc');
      gu.hor.value.set(v ? '#30508c' : '#ffbc70').multiplyScalar(v ? 0.8 : 1);
      gu.up.value.set(v ? '#101e42' : '#8cc4ec');
      gu.foam.value.set(v ? '#6a84b8' : '#f8ecdc');
      ru.rim.value.set(v ? '#6c8cd4' : '#ffa450').multiplyScalar(v ? 0.9 : 1.1);
      su.body.value.set(v ? '#2f7884' : '#7ed0c8');
      su.edge.value.set(v ? '#4f98a0' : '#c4f0e4');
      su.glint.value.set(v ? '#54689c' : '#ffe0a8');
      su.lamp.value.set(v ? '#ffb060' : '#000000').multiplyScalar(v ? 0.95 : 0);
      far.color.set(v ? '#24376a' : '#c4d4f0');
      mist.material.color.set(v ? '#b8c4e4' : '#fff6ea');
      mist.material.opacity = v ? 0.17 : 0.32;
      if (v) glow.color.setRGB(1.7, 1.1, 0.52); else glow.color.set('#8a98a0');
      if (v) boatLamp.color.setRGB(4.4, 4.0, 3.0); else boatLamp.color.set('#f4f0e2');
      signMat.emissiveIntensity = v ? 0.42 : 0.12;
      lights.visible = beam.visible = spotsOn.visible = shoot.visible = v;
      gulls.visible = !v;
      sea.uniforms.uBeamColor.value.set('#fff0b8');
    },
    update(now, me, camera, night) {
      const dt = before < 0 ? 0 : Math.min(0.05, now - before);
      before = now;
      // 沒有人坐著的那一幀：停在路邊
      if (!was.asked) was.aboard = false;
      drive(now);
      was.asked = false;
      hat.visible = was.aboard;
      headlight.visible = dark && was.aboard;
      carts.update(now);
      mist.update(now, me, camera);
      herd.update(now, was.aboard ? { x: 999, z: 999 } : me);
      halo.update(camera, night ? 0.26 : 0.8, night ? 0.1 : 0.85);
      const spin = now * ((Math.PI * 2) / 14);
      beam.rotation.y = spin;
      sea.uniforms.uBeam.value.set(LIGHT.x, LIGHT.z, Math.PI - spin, night ? 0.5 : 0);
      for (const p of people) p.person.update(p.x, p.y, p.z, p.face + Math.sin(now * 0.27 + p.i * 1.9) * (p.sit ? 0.16 : 0.22), false, 0, now, dt, p.sit);
      MOORED.forEach(([x, z, ry], i) => setShip(i, x, z, ry, now, 0.5));
      FAR_BOATS.forEach(([x, z, ry, v], i) => {
        const go = Math.sin(now * 0.012 * v + i * 2) * 26;
        const [bx, bz] = [x + Math.cos(ry) * go, z - Math.sin(ry) * go];
        setShip(MOORED.length + i, bx, bz, ry, now, 1);
        haloAt.setXYZ(FIRST + i, bx, 4.4, bz);
      });
      haloAt.needsUpdate = true;
      if (night) return;
      for (let i = 0; i < GULLS; i += 1) {
        // 一群在溫泉外面的浪上，一群繞著燈塔
        const tip = i % 3 === 0;
        const a = now * (0.13 + (i % 4) * 0.02) * (i % 2 ? 1 : -1) + i * 2.1;
        const rad = 8 + (i % 5) * 3.4;
        const dir = i % 2 ? 1 : -1;
        dummy.position.set((tip ? -19 : 30) + Math.cos(a) * rad * 1.3, (tip ? 24 : 6) + (i % 4) * 1.6 + Math.sin(now * 0.6 + i) * 0.9, (tip ? -93 : -76) + Math.sin(a) * rad);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * 1.3 * dir, Math.cos(a) * dir), 0.25 * dir);
        dummy.scale.set(0.8, 0.8 * (Math.sin(now * 0.5 + i * 2) > 0.1 ? 0.75 + Math.sin(now * 1.4 + i) * 0.12 : Math.sin(now * 9 + i) * 1.3), 0.8);
        dummy.updateMatrix();
        gulls.setMatrixAt(i, m4.copy(dummy.matrix));
      }
      gulls.instanceMatrix.needsUpdate = true;
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-1, 3, -42],
  shadow: [58, 30],
  far: 1000,
  farBlur: 0.16,
  sitRange: 3.4,
  start: 5,
  end: LENGTH - 0.9,
  margin: (s) => 0.5 + 0.1 * smooth(20, 22, s) * (1 - smooth(45, 47, s)),
  stepY,
  confine,
  lookUp: (s) => 0.35 * smooth(46, 52, s) * (1 - smooth(S.deck - 4, S.deck, s)) - 0.5 * smooth(8, 14, s) * (1 - smooth(20, 26, s)),
  lampColor: '#ffbe78',
  nightDust: '#ffd890',
  visitors: { shirts: [2, 5, 6], from: 9, span: 60, lat: 0.9 },
  beams: 0,
  drifting: () => 0.1,
  build,
};
