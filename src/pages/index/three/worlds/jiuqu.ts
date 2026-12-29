// 鹿港九曲巷：天后宮的廟埕（香爐、進香旗、老榕樹下的石桌）→ 紅磚老街（麵線糊、糕仔舖、燈籠、蚵仔煎）→ 隘門、半邊井，鑽進彎彎的九曲巷（甕牆、十宜樓的跑馬廊、意樓和楊桃樹）→ 古厝茶坊的天井。
// 廟埕上九降風吹得旗子啪啪響，進了巷子就沒有風。白天是秋天的下午；晚上整條街的燈籠都亮。
// 座位（跟 2D 同一組編號）：榕樹下的石桌 0～3、茶坊的八仙桌 4～7、老街的長板凳 8～11。搭乘 rides：觀光三輪車繞老街一圈。
import { Color, DoubleSide, DynamicDrawUsage, BufferGeometry, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector3 } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blockTexture, brickTexture, washed, type Wash } from '../brick';
import { blob, limb, type Plants } from '../build';
import { airUniforms, dawnSky, setAir, type AirColors } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { steam } from '../snow';
import { beside, doorAt, stalls } from '../stall';
import { pick, stoneTexture, woodTexture } from '../textures';
import { cat } from './jiufenBuild';
import { cumulus } from './tatalaBuild';
import {
  Old, asphaltTexture, atWall, banner, baroque, burner, clothGeometry, clothMaterial, courtTexture, farHouse, furnace, gallery, halfWell, jarWall, laneGate, lanternMesh, limeTexture, lot, oldDoor, paneTexture, paveTexture, pedicab, pictureTexture, plankBench, ribbon, roofTileTexture, scooter, shophouse, sideWall, stoneLion, stoneStool, stoneTable, streetLamp, teaHall, teaTable, temple, wing, yilou, type Lot, type Trade,
} from './jiuquBuild';
import { EAST, LANE_WALL, LENGTH, LOOP_LEN, PATH, PLAZA, S, STREET_WALL, TEMPLE, YARD, ZHONGSHAN, frameAt, loopAt, toWorld, vacant } from './jiuquPath';

const DAY: Mood = { sun: '#ffe0ae', sunI: 4.5, sky: '#c4daf6', ground: '#c09a80', hemi: 1.75, fog: '#e6dcc8', fogD: 0.0036, top: '#3f86cc', horizon: '#f3e3c4', exposure: 0.96, bloom: 0.36, fill: 0.6 };
const NIGHT: Mood = { sun: '#a4b8ff', sunI: 0.95, sky: '#46508e', ground: '#3a2834', hemi: 0.95, fog: '#1c1c3a', fogD: 0.0062, top: '#0a1030', horizon: '#3a3260', exposure: 1.12, bloom: 0.85, fill: 0.2 };
const dirOf = (yaw: number, up: number): [number, number, number] => [Math.sin(yaw), up, -Math.cos(yaw)];
// 下午的太陽在西南邊：照亮天后宮的正面、老街北邊的店，斜斜切進巷子
const SUN = dirOf(-2.42, 0.95);
const AFTERNOON: AirColors = {
  top: '#2f78c4', mid: '#86b8e2', hor: '#f4e4c6', away: '#dfe6e6', glow: '#ffe6b0', streak: '#fff6e4', disk: [3.4, 3, 2.3], size: 0.035, at: SUN,
  lit: '#ffffff', shade: '#c8b8a0', deep: '#a89880', rim: '#fff0d0', stars: 0,
};
const MOON: AirColors = {
  top: '#060a24', mid: '#141a44', hor: '#4a3c66', away: '#2a2850', glow: '#6a70b0', streak: '#3a3c70', disk: [2.6, 2.5, 2.1], size: 0.042, at: dirOf(0.62, 0.5),
  lit: '#8a90c8', shade: '#1a1a3c', deep: '#12122c', rim: '#9098d0', stars: 0.8,
};
// 九降風：從東北邊的海口吹過來，往西南去
const WIND = [-0.78, 0.63] as const;

// 老街的店：[從 s 幾公尺, 到, 左右, 哪一行]
const STREET: [number, number, -1 | 1, Trade][] = [
  [28.4, 33.3, -1, 'tin'], [33.45, 38.6, -1, 'cake'], [38.75, 44, -1, 'noodle'], [44.15, 49, -1, 'lantern'],
  [28, 33.2, 1, 'oyster'], [33.35, 38, 1, 'carving'], [38.15, 42.8, 1, 'fan'], [42.95, 47.2, 1, 'home'],
];
// 九曲巷兩邊的牆
const LANE: Lot[] = [
  { s0: 56, s1: 60.6, side: -1, h: 2.75, kind: 'wall' },
  { s0: 60.6, s1: 66, side: -1, h: 3, kind: 'jars', tone: '#e8c0a4', plaster: '#e4d4b8' },
  { s0: 66, s1: 70.8, side: -1, h: 4.9, kind: 'house', plaster: '#efe4cc' },
  { s0: 70.8, s1: 76.2, side: -1, h: 5.9, kind: 'house', tone: '#d8a69a' },
  { s0: 76.2, s1: 82, side: -1, h: 2.7, kind: 'wall', plaster: '#eadbc0' },
  { s0: 82, s1: 88.4, side: -1, h: 2.35, kind: 'wall' },
  { s0: 88.4, s1: 94.2, side: -1, h: 3.3, kind: 'house', tone: '#e0b4aa', ridge: 2.2 },
  { s0: 94.2, s1: 102.3, side: -1, h: 2.8, kind: 'wall', tone: '#d6aa9c' },
  { s0: 56, s1: 61.4, side: 1, h: 3.5, kind: 'house', ridge: 2 },
  { s0: 61.4, s1: 65.6, side: 1, h: 2.7, kind: 'wall', plaster: '#eadcc4' },
  { s0: 65.6, s1: 70.6, side: 1, h: 2.35, kind: 'wall', tone: '#d2a294' },
  { s0: 70.6, s1: 76.2, side: 1, h: 5.9, kind: 'house', tone: '#dcb0a4', ridge: 2.3 },
  { s0: 76.2, s1: 80.6, side: 1, h: 2.5, kind: 'wall' },
  { s0: 89.2, s1: 94.8, side: 1, h: 3.4, kind: 'house', plaster: '#f0e6d0', ridge: 2.2 },
  { s0: 94.8, s1: 102.3, side: 1, h: 2.5, kind: 'wall', tone: '#dcb0a4' },
];
const YILOU = { x: 50.3, z: -35.2, ry: -1.02 };
const STARFRUIT = { x: 48.9, z: -30.4 };
const BANYAN = { x: -10.6, z: 7.6 };
const TABLES: [number, number][] = [[-6.3, 3.6], [-6.4, 9.9]];
const TEA: [number, number][] = [[YARD.x - 3.35, -56.7], [YARD.x + 3.35, -56.7]];
const FIRE = { x: TEMPLE.x - 0.6, z: -5.6 };
const BOARD = { x: 5.2, z: 5 };
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ── 三輪車：停在廟埕邊；有人坐就出發繞一圈 ──
const SPEED = 2.8;
function tour() {
  const st = { d: 0, v: 0, wait: 2.2, out: false };
  return {
    st,
    step(dt: number, aboard: boolean) {
      if (!st.out) {
        if (!aboard) { st.wait = 2.2; return; }
        st.wait -= dt;
        if (st.wait > 0) return;
        st.out = true;
        st.d = st.v = 0;
      }
      const left = LOOP_LEN - st.d;
      st.v = Math.min(SPEED, st.v + dt * 0.8, Math.sqrt(Math.max(0, 1.1 * left)) + 0.07);
      st.d += st.v * dt;
      if (left < 0.03) { st.d = 0; st.v = 0; st.out = false; st.wait = 6; }
    },
  };
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, lampMat, mobile } = kit;
  const r = seeded(1784);
  const air = airUniforms(kit);
  const o = new Old();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const lamp = (x: number, y: number, z: number, q = 1) => lampsAt.push({ x, y, z, r: q });

  // ═══ 地面 ═══
  const [slab, pave, court, road, soil] = [new Geo(), new Geo(), new Geo(), new Geo(), new Geo()];
  const flat = (g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, k: number, tone: string, cell = 2.4) => {
    const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / cell)), Math.max(1, Math.round((z0 - z1) / cell))];
    const c = new Color();
    const at = (i: number, j: number) => { const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz]; const v = 0.93 + noise(x * 0.21 + 3, z * 0.21) * 0.1 + noise(x * 0.8, z * 0.8) * 0.04; return { p: [x, y, z] as [number, number, number], uv: [x * k, -z * k] as [number, number], c: `#${c.set(tone).multiplyScalar(v).getHexString()}` }; };
    for (let i = 0; i < nx; i += 1) for (let j = 0; j < nz; j += 1) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; g.quad(q.map((e) => e.p) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], q.map((e) => e.uv), q.map((e) => e.c), [1], [0, 1, 0], true); }
  };
  flat(soil, -150, 190, 130, -190, -0.12, 0.3, '#c0a890', 12);
  flat(slab, PLAZA.x0 - 1.2, PLAZA.x1 + 1.6, PLAZA.z0, PLAZA.z1 - 2.2, -0.045, 0.52, '#f2ead8');
  // 廟埕中間一條紅磚的神道
  flat(pave, TEMPLE.x - 1.9, TEMPLE.x + 1.9, 18, -9.6, -0.03, 1.08, '#ffe8dc');
  flat(road, ZHONGSHAN.x0, ZHONGSHAN.x1, ZHONGSHAN.z + ZHONGSHAN.half, ZHONGSHAN.z - ZHONGSHAN.half, -0.05, 0.5, '#d6cec2');
  flat(road, EAST.x - EAST.half, EAST.x + EAST.half, 19.6, -8, -0.052, 0.5, '#d2cabe');
  for (const [z0, z1] of [[ZHONGSHAN.z - 3.2, ZHONGSHAN.z - 4.6], [ZHONGSHAN.z + 4.4, ZHONGSHAN.z + 3.2]] as const) flat(slab, ZHONGSHAN.x0, ZHONGSHAN.x1, z0, z1, 0.02, 0.8, '#d8d0c2');
  for (let x = -44; x < 68; x += 3.4) o.paint.at(x, -0.044, ZHONGSHAN.z).box(0, 0, 0, 1.6, 0.004, 0.1, { color: '#e8e2d2' });
  flat(pave, 33, 52, 0.4, -10.6, -0.03, 1.08, '#f4e2d8');
  flat(pave, 40, 54, -26, -40.6, -0.03, 1.08, '#eedcd0');
  flat(court, YARD.x - 7, YARD.x + 7, -50.4, -62.6, -0.02, 0.84, '#ffece0');
  // 老街、九曲巷的磚路：靠牆的地方暗一點；中間一條花崗石
  const tint = (s: number) => { const v = 0.95 + noise(s * 0.4, 2) * 0.06; return `#${new Color('#fff0e6').multiplyScalar(v).getHexString()}`; };
  const path = (s0: number, s1: number, half: number) => {
    ribbon(pave, s0, s1, () => [-half, 0], () => [-half + 0.7, 0], { k: 1.08, v: 'flat', color: tint, a: 0.62, b: 0.95 });
    ribbon(pave, s0, s1, () => [-half + 0.7, 0], () => [half - 0.7, 0], { k: 1.08, v: 'flat', color: tint, a: 0.95, b: 0.95, m: 2 });
    ribbon(pave, s0, s1, () => [half - 0.7, 0], () => [half, 0], { k: 1.08, v: 'flat', color: tint, a: 0.95, b: 0.62 });
  };
  path(22, 53, STREET_WALL);
  path(53, 102.8, LANE_WALL + 0.06);
  const strip = (s0: number, s1: number, l: number, w: number, tone: string) => ribbon(slab, s0, s1, () => [l - w / 2, 0.012], () => [l + w / 2, 0.012], { k: 0.52, v: 'flat', color: tone });
  strip(18, 53, 0, 0.62, '#e8dfcc');
  strip(53, 102.8, 0, 0.5, '#ded4c0');
  for (const s of [-1, 1]) strip(24, 50, s * 2.72, 0.24, '#b8ae9c');
  strip(54, 102.8, -1.62, 0.2, '#9a9080');

  // ═══ 天后宮、廟埕 ═══
  o.at(TEMPLE.x, 0, TEMPLE.z);
  temple(o, TEMPLE.half, r);
  lamp(TEMPLE.x - 2, 3.2, -11, 1.8); lamp(TEMPLE.x + 2, 3.2, -11, 1.8); lamp(TEMPLE.x - 7, 3.4, -11, 1.4); lamp(TEMPLE.x + 7, 3.4, -11, 1.4); lamp(TEMPLE.x, 2.2, -14, 1.6);
  for (const s of [-1, 1] as const) { o.at(TEMPLE.x + s * 5, 0, -8.9); stoneLion(o, s); solid.push({ x: TEMPLE.x + s * 5, z: -8.9, r: 0.8 }); }
  o.at(FIRE.x, 0, FIRE.z);
  burner(o, r);
  lamp(FIRE.x, 1.8, FIRE.z, 0.9);
  o.at(-11.2, 0, -5.6);
  furnace(o);
  // 廟兩邊的圍牆
  const wallBox = (x0: number, x1: number, z: number, h: number) => { o.at((x0 + x1) / 2, 0, z); const w = x1 - x0; o.brick.box(0, h / 2, 0, w, h, 0.4, { color: '#dcaea2', ao: 0.72 }); o.stone.box(0, 0.2, 0, w + 0.02, 0.4, 0.5, { color: '#c8c0b0' }); o.roof.box(0, h + 0.06, 0, w, 0.12, 0.7, { color: '#f0d8cc' }); o.paint.box(0, h + 0.17, 0, w, 0.12, 0.16, { color: '#e8dcc2' }); };
  wallBox(-15, -10.2, -13.2, 3);
  wallBox(12.2, 16.4, -13.2, 3);
  // 進香旗
  ([[-7.6, -8.4, 'f0'], [9.8, -8.4, 'f0'], [-9.4, -8.2, 'f1'], [11.6, -8.2, 'f2'], [-12.2, 0.6, 'f3'], [11.4, 9, 'f1'], [5.4, 18.2, 'f3'], [-11.4, 16.4, 'f2']] as const).forEach(([x, z, k]) => { o.at(x, 0, z); banner(o, k, WIND, 4.7); solid.push({ x, z, r: 0.35 }); });
  // 廟埕兩邊的燈籠柱、拉到廟前的燈籠串
  const cord = (a: Vector3, b: Vector3, n: number, sag: number, tones: readonly string[], k = 1) => {
    const p = (t: number) => a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t));
    for (let i = 0; i < 10; i += 1) limb(o.paint, p(i / 10), p((i + 1) / 10), 0.014, 0.014, '#3a2a22');
    o.at(0, 0, 0);
    for (let i = 0; i < n; i += 1) { const q = p((i + 0.5) / n); o.lantern(q.x, q.y - 0.34 * k, q.z, k, tones[i % tones.length]); }
  };
  const MIX = ['#e8301c', '#ffd24a', '#fff0d8', '#ff8fb0', '#e8301c', '#8fd0c0'] as const;
  for (const [x, z] of [[12.9, 1.4], [11.2, 12.8]] as const) { o.at(x, 0, z); o.wood.cyl(0, 0, 0, 0.09, 0.07, 5.2, 8, '#8a3324'); o.stone.cyl(0, 0, 0, 0.24, 0.2, 0.36, 10, '#c8c0b0', 0.8, '#dcd6ca'); solid.push({ x, z, r: 0.35 }); }
  cord(new Vector3(11.2, 5.1, 12.8), new Vector3(12.9, 5.1, 1.4), 7, 0.7, ['#e8301c'], 1.2);
  lamp(-7.4, 3.4, 6.4, 1.4); lamp(-4, 3.9, -2, 1.2); lamp(2, 3.8, -2, 1.2); lamp(7, 3.9, -2, 1.2); lamp(11, 4.2, 6, 1.2);

  // 老榕樹：樹圍、氣根、大大的樹冠
  {
    const { x, z } = BANYAN;
    o.at(x, 0, z);
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; o.sub(Math.sin(a) * 1.75, 0.24, Math.cos(a) * 1.75, a, 0, 0, () => { o.stone.box(0, 0, 0, 0.96, 0.52, 0.3, { color: i % 2 ? '#c8c0b0' : '#bab2a2', ao: 0.8 }); }); }
    soil.at(x, 0, z).cyl(0, 0.1, 0, 1.7, 1.7, 0.26, 12, '#7a5a40', 1, '#8a6a4c');
    const v = (a: number, q: number, y: number) => new Vector3(x + Math.sin(a) * q, y, z + Math.cos(a) * q);
    for (let i = 0; i < 7; i += 1) limb(plants.bark, v(i * 0.9, 0.62, 0.2), v(i * 0.9 + 0.5, 0.2, 2.5), 0.32, 0.26, '#8a7866');
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.72 + 0.2;
      const tip = v(a, 2.4 + (i % 3) * 0.7, 4.3 + (i % 2) * 0.8);
      limb(plants.bark, v(a, 0.15, 2.3), tip, 0.24, 0.1, '#7e6c5a');
      blob(plants.green, { x: tip.x, y: tip.y + 0.7, z: tip.z, rx: 1.75, ry: 1.15, n: mobile ? 80 : 120, size: 0.62, tones: ['#b8d890', '#9cc878', '#86b468', '#cfe6a4'] }, r);
      // 氣根
      for (let k = 0; k < 4; k += 1) { const p = v(a + (k - 1.5) * 0.16, 1.4 + k * 0.42, 3.9); limb(plants.bark, p, new Vector3(p.x, 1.3 + ((i * 3 + k) % 5) * 0.4, p.z), 0.022, 0.014, '#a08a70'); }
    }
    blob(plants.green, { x, y: 6.3, z, rx: 2.5, ry: 1.3, n: mobile ? 110 : 170, size: 0.66, tones: ['#c4e09c', '#a8d084', '#cfe6a4'] }, r);
    // 樹枝上掛著燈籠
    o.at(0, 0, 0);
    for (let i = 0; i < 8; i += 1) { const p = v(0.3 + i * 0.78, 2.5 + (i % 2) * 0.9, 3.25 + (i % 3) * 0.3); o.lantern(p.x, p.y, p.z, 1.1, i % 3 ? '#e8301c' : '#ffd24a'); limb(o.paint, new Vector3(p.x, p.y + 0.3, p.z), new Vector3(p.x, p.y + 1.1, p.z), 0.01, 0.01, '#3a2a22'); }
    // 樹幹綁著紅布
    o.at(x, 0, z);
    o.paint.cyl(0, 1.3, 0, 0.74, 0.7, 0.34, 12, '#d8302a');
    solid.push({ x, z, r: 2 });
  }
  // 石桌
  const seats: SeatSpot[] = [];
  TABLES.forEach(([x, z], i) => {
    o.at(x, 0, z);
    stoneTable(o);
    solid.push({ x, z, r: 0.75 });
    ([-1, 1] as const).forEach((s, k) => {
      o.at(x + s * 0.95, 0, z);
      stoneStool(o);
      seats.push({ index: i * 2 + k, x: x + s * 0.95, y: 0.4, z, face: s < 0 ? Math.PI / 2 : -Math.PI / 2, view: { yaw: i ? 0.4 : 0.34, dist: 4.2, up: 1.35, aim: 1.05 } });
    });
  });

  // ═══ 老街 ═══
  for (const [s0, s1, side, kind] of STREET) {
    atWall(o, (s0 + s1) / 2, side, STREET_WALL);
    shophouse(o, s1 - s0, 6.6, kind, Math.round(s0 * 3 + side), r, lampsAt);
    if (s0 < 28.5) { sideWall(o, s1 - s0, 6.6, side, side < 0 ? 'saying' : 'oldst'); const v = o.world((side * (s1 - s0)) / 2 + side * 0.9, 2.7, -3.6); lamp(v.x, v.y, v.z, 1.2); }
    if (s1 > 47 && side > 0) sideWall(o, s1 - s0, 6.6, -1, 'winter', false);
  }
  // 街上拉過去的手繪燈籠
  for (const s of [27.4, 31, 34.8, 38.6, 42.4, 46.2]) { const [a, b] = [toWorld(s, -STREET_WALL + 0.2), toWorld(s + 0.5, STREET_WALL - 0.2)]; cord(new Vector3(a.x, 5.25, a.z), new Vector3(b.x, 5.25, b.z), 6, 0.45, s % 2 > 1 ? MIX : [...MIX].reverse(), 1.05); const m = toWorld(s, 0); lamp(m.x, 4.3, m.z, 1.1); }
  { const [a, b] = [new Vector3(44.2, 4.4, -9.2), new Vector3(43.6, 5, 0.4)]; cord(a, b, 7, 0.5, MIX, 1.05); lamp(44, 3.9, -4.4, 1.1); }
  // 街口的石碑、盆栽
  { const q = toWorld(25, 3.9); o.at(q.x, 0, q.z + 1.2, -0.7); o.stone.box(0, 1.15, 0, 0.86, 2.3, 0.28, { color: '#c8c0b0', ao: 0.8 }); o.stone.box(0, 0.12, 0, 1.2, 0.26, 0.6, { color: '#b0a898' }); o.picture('street', 0, 1.3, 0.15, 0.56, false); solid.push({ x: q.x, z: q.z + 1.2, r: 0.6 }); }
  const pot = (x: number, z: number, k: number, kind: number) => {
    o.at(x, 0, z);
    const c = ['#8a4a2c', '#3f6f8a', '#b8683c', '#5a6a4a'][kind % 4]!;
    o.paint.cyl(0, 0, 0, 0.17 * k, 0.25 * k, 0.4 * k, 10, c, 0.75, '#5a4030');
    o.paint.cyl(0, 0.38 * k, 0, 0.27 * k, 0.27 * k, 0.05 * k, 10, c, 1, '#5a4030');
    blob(plants.green, { x, y: 0.78 * k, z, rx: 0.34 * k, ry: 0.36 * k, n: 16, size: 0.32 * k, tones: ['#b0d488', '#90c070', '#cfe4a0'] }, r);
    if (kind % 2) for (let i = 0; i < 16; i += 1) { const a = i * 2.4; o.paint.box(Math.sin(a) * 0.29 * k, (0.64 + ((i * 7) % 9) * 0.055) * k, Math.cos(a) * 0.29 * k, 0.045, 0.04, 0.045, { color: ['#e8508a', '#ffb03a', '#e8402c', '#ffffff'][kind % 4]! }); }
  };
  const potAt = (s: number, lat: number, k = 1, kind = 0) => { const q = toWorld(s, lat); pot(q.x, q.z, k, kind); };
  for (const [s, lat, kind] of [[33.4, -3.25, 1], [38.7, -3.3, 0], [44.1, -3.3, 3], [33.3, 3.3, 2], [38.1, 3.3, 1], [42.9, 3.3, 0], [27.7, -3.4, 3], [47, 3.4, 3]] as const) potAt(s, lat, 0.95, kind);
  // 長板凳：錫藝、燈籠店的亭仔腳
  ([[29.6, 8, 1.3], [47.7, 10, -1.5]] as const).forEach(([s, first, yaw]) => {
    atWall(o, s, -1, STREET_WALL - 0.78);
    plankBench(o, 1.5);
    const f = frameAt(s);
    const face = Math.atan2(-f.tx, -f.tz) + Math.PI / 2;
    [-0.38, 0.38].forEach((dx, i) => { const v = o.world(dx, 0.62, 0); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view: { yaw, dist: 4.1, up: 1.35, aim: 0.8 } }); });
    const q = o.world(0, 0, 0);
    solid.push({ x: q.x, z: q.z, r: 0.7 });
  });

  // ═══ 廟埕兩邊、中山路、東邊的街 ═══
  const row = (x: number, z: number, ry: number, w: number, D: number, kind: Trade | number, seed: number) => { o.at(x, 0, z, ry); if (typeof kind === 'number') baroque(o, w, D, kind); else shophouse(o, w, D, kind, seed, r, lampsAt); };
  ([['home', 1], ['incense', 2], ['home', 4], ['home', 6], ['home', 3]] as const).forEach(([k, n], i) => row(-14.6, 15.4 - i * 5.3, Math.PI / 2, 5.2, 6, k, n));
  row(14.5, 9.6, -Math.PI / 2, 4, 5, 'home', 8);
  row(43.7, 9.6, Math.PI / 2, 4.1, 5, 4, 0);
  for (let i = 0; i < 6; i += 1) row(17 + i * 4.86, 18.1, 0, 4.8, 6.6, i, 0);
  for (let i = 0; i < 17; i += 1) row(-21.5 + i * 4.9, 27.4, Math.PI, 4.84, 7, (i * 7 + 3) % 40, 0);
  for (let i = 0; i < 4; i += 1) row(-18.2 - i * 4.9, 18.1, 0, 4.84, 7, i ? i + 7 : 'home', 2);
  for (let i = 0; i < 4; i += 1) row(54.2 + i * 4.9, 18.1, 0, 4.84, 7, i + 11, 0);
  for (let i = 0; i < 4; i += 1) row(51, 9.2 - i * 4.9, -Math.PI / 2, 4.84, 6, i % 2 ? 'home' : i + 5, i * 2 + 1);
  // 路的兩頭是丁字路口，正對著兩間洋樓
  for (const [i, z] of [[0, 17.9], [1, 22.8], [2, 27.7]] as const) { row(71.6, z, -Math.PI / 2, 4.84, 7, i * 3 + 2, 0); row(-47.6, z, Math.PI / 2, 4.84, 7, i * 3 + 4, 0); }
  // 轉角的側牆
  for (const [x, z, ry, side, w, D, sign] of [[54.2, 18.1, 0, -1, 4.84, 7, 'saying'], [41.3, 18.1, 0, 1, 4.8, 6.6, 'oldst'], [51, 9.2, -Math.PI / 2, 1, 4.84, 6, 'oldst'], [43.7, 9.6, Math.PI / 2, 1, 4.1, 5, 'winter']] as const) { o.at(x, 0, z, ry); sideWall(o, w, D, side, sign); }
  // 路燈、機車、橫過馬路的燈籠
  for (let i = 0; i < 9; i += 1) { const [x, s] = [-30 + i * 11.4, i % 2 ? 1 : -1]; if (s < 0 && x > 4 && x < 14) continue; o.at(x, 0.02, ZHONGSHAN.z + s * 3.85); streetLamp(o); lamp(x, 3.3, ZHONGSHAN.z + s * 3.6, 1.2); }
  for (const [x, z, a, c] of [[18.4, 19.1, 0.3, 0], [19.3, 19.1, 0.25, 1], [20.2, 19.15, 0.34, 2], [29.6, 26.5, 2.9, 3], [30.5, 26.45, 2.8, 0], [36.6, 19.1, 0.3, 4], [37.5, 19.1, 0.2, 1], [52.6, 26.5, 2.9, 2], [53.5, 26.5, 2.85, 3], [49.4, 12.6, -1.3, 0], [49.4, 11.7, -1.25, 4], [9.6, 26.5, 2.9, 1]] as const) { o.at(x, 0.02, z, a); scooter(o, ['#e8e4dc', '#c8382c', '#3a6a9a', '#e8b84a', '#5a8a6a'][c]!); }
  for (const x of [17.6, 27.4, 37.2, 57, 0]) { cord(new Vector3(x, 5.4, ZHONGSHAN.z - 4.5), new Vector3(x + 1.2, 5.4, ZHONGSHAN.z + 4.4), 7, 0.5, x % 2 > 0.5 ? MIX : [...MIX].reverse(), 1.15); lamp(x + 0.6, 4.4, ZHONGSHAN.z, 1.1); }
  cord(new Vector3(44.6, 5.2, 9.4), new Vector3(50.6, 5.2, 8.4), 5, 0.4, MIX, 1.1); lamp(47.4, 4.3, 9, 1.1);
  // 巷口右邊的街屋
  row(47.6, -9.9, 0, 6.8, 4.6, 'home', 2);

  // ═══ 九曲巷 ═══
  // 巷口：老街最後一間店轉進來的斜牆，牆上是半邊井
  {
    const [a, b] = [toWorld(49.1, -STREET_WALL), toWorld(55.4, -LANE_WALL - 0.9)];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const w = Math.hypot(dx, dz);
    const ry = Math.atan2(-dz, dx);
    o.at((a.x + b.x) / 2, 0, (a.z + b.z) / 2, ry);
    o.brick.box(0, 1.5, -0.2, w + 0.3, 3, 0.4, { color: '#dcaea2', ao: 0.72 });
    o.stone.box(0, 0.2, -0.18, w + 0.32, 0.4, 0.46, { color: '#c8c0b0' });
    o.roof.box(0, 3.06, -0.2, w + 0.3, 0.12, 0.72, { color: '#f0d8cc' });
    o.paint.box(0, 3.17, -0.2, w + 0.3, 0.12, 0.16, { color: '#e8dcc2' });
    o.sub(0.1, 0, 0, 0, 0, 0, () => { halfWell(o); });
    const q = o.world(0.1, 0, 0.4);
    solid.push({ x: q.x, z: q.z, r: 0.85 });
    const l = o.world(1.15, 2.5, 0.5);
    o.sub(1.35, 2.62, 0.4, 0, 0, 0, () => { o.wood.box(0, 0.3, -0.2, 0.05, 0.05, 0.5, { color: '#43281a' }); o.lantern(0, 0, 0, 1.1); });
    lamp(l.x, 2.4, l.z, 1);
  }
  const onPath = (s: number) => { const f = frameAt(s); o.at(f.x, 0, f.z, Math.atan2(-f.tx, -f.tz)); return f; };
  { const f = onPath(S.gate); laneGate(o, 1.95, 'lane', 'winter'); lamp(f.x, 3, f.z + 0.9, 1.3); }
  for (const l of LANE) lot(o, l, LANE_WALL);
  jarWall(o, 60.6, 66, -1, LANE_WALL, 3);
  // 門
  const door = (s: number, side: 1 | -1, pair: readonly [string, string], c: string, w?: number) => { atWall(o, s, side, LANE_WALL - 0.02); oldDoor(o, pair, c, w); };
  door(63.4, 1, ['c0', 'c1'], '#8a2f22');
  door(79, -1, ['c2', 'c3'], '#3f5f4a');
  door(98.6, -1, ['c0', 'c1'], '#7a3a22');
  door(73.6, 1, ['c2', 'c3'], '#7a2a1e', 1.1);
  // 窗：住家的直櫺窗、花格窗、花磚窗
  const win = (s: number, side: 1 | -1, y: number, w: number, h: number, kind: number) => { atWall(o, s, side, LANE_WALL); o.framed(0, y, 0, w, h, kind); };
  for (const [s, side, y, w, h, k] of [[58.8, 1, 2.15, 0.9, 0.95, 0], [68, -1, 1.9, 0.95, 1.05, 0], [68.4, -1, 3.95, 1.05, 0.95, 1], [72.4, -1, 1.85, 0.9, 1.05, 0], [72.3, -1, 4.75, 1, 1, 1], [75, -1, 4.75, 1, 1, 1], [71.8, 1, 4.75, 1, 1, 1], [75.2, 1, 4.75, 1, 1, 0], [91.3, -1, 1.9, 1.1, 1.05, 1], [91.8, 1, 1.95, 1.1, 1.05, 0]] as const) win(s, side, y, w, h, k);
  for (const s of [77.4, 78.35, 79.3]) { atWall(o, s, 1, LANE_WALL); o.stone.box(0, 1.55, 0.02, 0.86, 0.86, 0.1, { color: '#d2c8b6' }); o.picture('flower', 0, 1.55, 0.08, 0.7, false); }
  // 十宜樓的跑馬廊
  { const f = onPath(S.bridge - 3); gallery(o, LANE_WALL + 0.1, 3.3); lamp(f.x, 3, f.z, 1.2); }
  // 牆上的燈籠
  for (const [s, side, y, c] of [[58.6, -1, 2.3, 0], [62, 1, 2.3, 1], [66.4, 1, 2, 0], [69.6, -1, 2.7, 2], [77, -1, 2.35, 0], [80.4, 1, 2.1, 1], [83.6, -1, 1.98, 0], [89.8, -1, 2.55, 0], [90, 1, 2.6, 2], [94, -1, 2.55, 1], [96.8, 1, 2.1, 0], [100.8, -1, 2.4, 0]] as const) {
    atWall(o, s, side, LANE_WALL);
    o.wood.box(0, y + 0.42, 0.24, 0.05, 0.05, 0.5, { color: '#43281a' });
    o.wood.box(0, y + 0.3, 0.03, 0.09, 0.4, 0.06, { color: '#43281a' });
    o.lantern(0, y, 0.44, 1.1, ['#e8301c', '#ffd24a', '#ff8fb0'][c]);
    const v = o.world(0, y - 0.1, 0.6);
    lamp(v.x, v.y, v.z, 0.9);
  }
  // 意樓、前面的小院子、楊桃樹
  o.at(YILOU.x, 0, YILOU.z, YILOU.ry);
  yilou(o, r);
  { const v = o.world(0, 2.4, 1.2); lamp(v.x, v.y, v.z, 1.3); }
  {
    // 院子的矮牆：從巷子的牆接到意樓的角落
    const pts = [toWorld(80.6, LANE_WALL + 0.02), toWorld(82, LANE_WALL + 0.35), { x: 47.4, z: -30.9 - 1.2 }, { x: 49.4, z: -32.1 }].map((p) => new Vector3(p.x, 0, p.z));
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const w = a.distanceTo(b);
      o.at((a.x + b.x) / 2, 0, (a.z + b.z) / 2, Math.atan2(-(b.z - a.z), b.x - a.x));
      o.brick.box(0, 0.62, 0, w + 0.24, 1.24, 0.3, { color: '#dcaea2', ao: 0.75 });
      o.brick.box(0, 1.3, 0, w + 0.3, 0.12, 0.4, { color: '#f2d2c6' });
    }
    const { x, z } = STARFRUIT;
    const v = (a: number, q: number, y: number) => new Vector3(x + Math.sin(a) * q, y, z + Math.cos(a) * q);
    limb(plants.bark, v(0, 0, 0), v(2.6, 0.35, 1.9), 0.2, 0.15, '#9a806a');
    for (let i = 0; i < 6; i += 1) {
      const a = i * 1.05 + 0.4;
      const tip = v(a, 1.35, 3.2 + (i % 2) * 0.5);
      limb(plants.bark, v(2.6, 0.35, 1.85), tip, 0.12, 0.05, '#8a705a');
      blob(plants.green, { x: tip.x, y: tip.y + 0.25, z: tip.z, rx: 1.15, ry: 0.8, n: mobile ? 50 : 74, size: 0.46, tones: ['#c0e088', '#a4d070', '#8cbc5c', '#d8eca0'] }, r);
      // 楊桃：黃綠色、五個角；開小小的粉紅花
      for (let k = 0; k < 4; k += 1) { const p = v(a + (k - 1.5) * 0.4, 1.3 + (k % 2) * 0.5, tip.y - 0.45 - (k % 3) * 0.16); o.at(p.x, p.y, p.z, k); for (let q = 0; q < 3; q += 1) o.sub(0, 0, 0, (q / 3) * Math.PI, 0, 0, () => { o.paint.box(0, 0, 0, 0.13, 0.19, 0.035, { color: k % 3 ? '#e8d83c' : '#b8d44a' }); }); }
      for (let k = 0; k < 7; k += 1) { const p = v(a + k * 0.4, 1.5 + (k % 3) * 0.3, tip.y + 0.1 + (k % 4) * 0.2); o.paint.at(p.x, p.y, p.z).box(0, 0, 0, 0.06, 0.06, 0.06, { color: '#f090b8' }); }
    }
    blob(plants.green, { x: x - 0.2, y: 4.2, z: z + 0.1, rx: 1.4, ry: 0.8, n: mobile ? 50 : 80, size: 0.46, tones: ['#cce694', '#b0d878'] }, r);
    pot(47.9, -36.9, 1.1, 1); pot(48.9, -33.4, 1, 3); pot(46.9, -31.2 - 0.4, 0.8, 2);
  }
  // 牆頭垂下來的九重葛、牆後面的樹
  const vine = (s: number, side: 1 | -1, h: number, w: number, tones: readonly string[]) => {
    for (let k = 0; k < 3; k += 1) {
      const q = toWorld(s + (k - 1) * w * 0.55, side * (LANE_WALL - 0.02));
      blob(plants.green, { x: q.x, y: h + 0.06 - Math.abs(k - 1) * 0.12, z: q.z, rx: 0.62, ry: 0.5, n: 34, size: 0.36, tones: ['#a8cc80', '#8cb868', '#c4dc98'] }, r);
      for (let i = 0; i < 150; i += 1) { const [a, u] = [r() * 7, r() * 1.9 - 0.95]; const d = 0.66 * Math.sqrt(1 - u * u * 0.7); o.paint.at(q.x + Math.sin(a) * d, h + 0.04 + u * 0.56, q.z + Math.cos(a) * d, r() * 3, r()).box(0, 0, 0, 0.046, 0.04, 0.046, { color: pick(tones, r()) }); }
    }
  };
  vine(59, -1, 2.95, 1.5, ['#e8408c', '#f060a4', '#d03078', '#ff8cc0']);
  vine(85.4, -1, 2.6, 1.7, ['#ff7a3a', '#f05a4a', '#ff9c5a', '#ffb878']);
  vine(99.6, 1, 2.75, 1.4, ['#e8408c', '#f060a4', '#ffffff', '#ff8cc0']);
  const tree = (x: number, z: number, h: number, k: number, tones: readonly string[] = ['#a8cc80', '#90ba68', '#c0dc94']) => {
    limb(plants.bark, new Vector3(x, 0, z), new Vector3(x + 0.2, h * 0.62, z), 0.2 * k, 0.13 * k, '#8a745e');
    for (let i = 0; i < 4; i += 1) { const a = i * 1.7 + x; blob(plants.green, { x: x + Math.sin(a) * 0.9 * k, y: h * (0.74 + (i % 2) * 0.14), z: z + Math.cos(a) * 0.9 * k, rx: 1.2 * k, ry: 0.95 * k, n: 40, size: 0.6 * k, tones }, r); }
  };
  for (const [s, lat, h, k] of [[58.5, -5, 5.6, 1], [68.4, 5.2, 5.4, 1], [79, -5.4, 5.6, 1.1], [84.6, -4.6, 5, 0.9], [97.6, 4.8, 5.4, 1], [100.4, -5.4, 5.2, 1], [64, 6, 6, 1.1]] as const) { const q = toWorld(s, lat); tree(q.x, q.z, h, k); }
  for (const [x, z, h, k] of [[-13.4, -17, 7, 1.5], [15.4, -17, 6.6, 1.3], [27, 9.6, 6, 1.1], [36, 9.2, 5.6, 1], [-19, 24, 6.5, 1.3], [33, -20, 6.5, 1.2], [54, -24, 6.4, 1.2], [33.6, -36, 6.4, 1.2], [56, -44, 6.8, 1.3]] as const) tree(x, z, h, k);
  // 巷子裡的雜物：盆栽、腳踏車、板凳、水缸
  for (const [s, lat, k, kind] of [[57.4, -1.66, 0.8, 1], [61.9, 1.62, 0.9, 0], [65.2, 1.66, 0.75, 3], [67.2, 1.62, 0.8, 1], [76.6, -1.6, 0.9, 2], [81.2, -1.62, 0.8, 3], [90.6, 1.62, 0.85, 1], [93.4, -1.62, 0.85, 0], [96.6, -1.6, 0.8, 1], [97.4, -1.62, 0.7, 2]] as const) potAt(s, lat, k, kind);

  // ═══ 古厝茶坊 ═══
  o.at(YARD.x, 0, -50.9);
  laneGate(o, 1.95, 'tea', 'lane');
  for (const s of [-1, 1]) { const x = YARD.x + s * 4.9; o.at(x, 0, -50.9); o.brick.box(0, 1.35, 0, 4, 2.7, 0.4, { color: '#dcaea2', ao: 0.72 }); o.stone.box(0, 0.2, 0, 4.02, 0.4, 0.5, { color: '#c8c0b0' }); o.roof.box(0, 2.76, 0, 4, 0.12, 0.7, { color: '#f0d8cc' }); o.paint.box(0, 2.87, 0, 4, 0.12, 0.16, { color: '#e8dcc2' }); for (const e of [-0.7, 0.7]) { o.stone.box(e, 1.6, 0, 0.96, 0.96, 0.46, { color: '#d2c8b6' }); for (const f of [1, -1]) o.sub(e, 1.6, 0, f > 0 ? 0 : Math.PI, 0, 0, () => { o.picture('flower', 0, 0, 0.245, 0.78, false); }); } }
  for (const s of [-1, 1]) { o.at(YARD.x + s * 6.7, 0, -56.6, -s * Math.PI / 2); wing(o, 10.6, 3.4, s > 0 ? 1 : 0); }
  o.at(YARD.x, 0, -62.4);
  teaHall(o, 12.6, r);
  lamp(YARD.x - 1.2, 2.3, -61, 1.4); lamp(YARD.x + 1.2, 2.3, -61, 1.4); lamp(YARD.x - 4.6, 2.5, -60.8, 1); lamp(YARD.x + 4.6, 2.5, -60.8, 1); lamp(YARD.x, 2.8, -52, 1.2);
  // 天井上面拉的燈籠
  cord(new Vector3(YARD.x - 6.2, 3.6, -53.4), new Vector3(YARD.x + 6.2, 3.6, -59.4), 8, 0.4, MIX, 1);
  cord(new Vector3(YARD.x + 6.2, 3.6, -53.4), new Vector3(YARD.x - 6.2, 3.6, -59.4), 8, 0.4, [...MIX].reverse(), 1);
  lamp(YARD.x - 3.4, 3, -55, 1.1); lamp(YARD.x + 3.4, 3, -55, 1.1);
  TEA.forEach(([x, z], i) => {
    o.at(x, 0, z);
    teaTable(o);
    solid.push({ x, z, r: 0.95 });
    ([-1, 1] as const).forEach((s, k) => {
      o.at(x + s * 0.98, 0, z, Math.PI / 2);
      plankBench(o, 1.05, '#7c4628');
      seats.push({ index: 4 + i * 2 + k, x: x + s * 0.98, y: 0.62, z, face: s < 0 ? Math.PI / 2 : -Math.PI / 2, view: { yaw: (i ? -1 : 1) * (i === k ? 0.2 : 0.42), dist: 3.4, up: 1.2, aim: 0.95 } });
    });
  });
  // 水缸種睡蓮、桂花樹、盆栽
  for (const [x, z] of [[YARD.x - 2.6, -53], [YARD.x + 5.2, -52.6]] as const) { o.at(x, 0, z); o.paint.cyl(0, 0, 0, 0.34, 0.5, 0.42, 14, '#6a3a26', 0.75); o.paint.cyl(0, 0.42, 0, 0.5, 0.46, 0.2, 14, '#7a4630', 1, '#2f5a5a'); for (let i = 0; i < 5; i += 1) { const a = i * 1.3; o.paint.cyl(Math.sin(a) * 0.24, 0.63, Math.cos(a) * 0.24, 0.12, 0.12, 0.012, 8, '#5a9a4a', 1, '#78b85a'); } o.paint.cyl(0.06, 0.64, 0.02, 0.03, 0.09, 0.09, 8, '#f8a8c8', 1, '#ffe08a'); solid.push({ x, z, r: 0.6 }); }
  tree(YARD.x + 5.2, -59.8, 4, 0.72, ['#b8d488', '#98bc6c', '#d8e8a4']);
  for (let i = 0; i < 40; i += 1) { const a = r() * 7; o.paint.at(YARD.x + 5.2 + Math.sin(a) * 1.1, 2.6 + r() * 1.2, -59.8 + Math.cos(a) * 1.1).box(0, 0, 0, 0.05, 0.05, 0.05, { color: '#ffd24a' }); }
  pot(YARD.x - 5.4, -52, 1, 1); pot(YARD.x - 5.3, -60.4, 1.1, 0); pot(YARD.x - 2.2, -60.9, 0.95, 3); pot(YARD.x + 2.2, -60.9, 0.95, 1);

  // ═══ 遠處的紅瓦屋頂、樹 ═══
  for (let x = -96; x < 150; x += 9.4) for (let z = 96; z > -150; z -= 9) {
    const [jx, jz] = [x + (r() - 0.5) * 2.2, z + (r() - 0.5) * 2];
    if (!vacant(jx, jz)) continue;
    const k = r();
    if (k < 0.1) { if (jx > -46 && jx < 90 && jz > -90 && jz < 60) tree(jx, jz, 5.5 + r() * 2, 1.25); continue; }
    farHouse(o, jx, jz, 6.4 + r() * 2.2, 6 + r() * 1.6, 2.9 + (k > 0.72 ? 2.6 : 0) + r() * 0.5, (Math.floor(r() * 4) * Math.PI) / 2 + (r() - 0.5) * 0.12, pick(['#d8a08a', '#cf9580', '#e4d6bc', '#dcc8ac', '#c98c76'], r()), pick(['#ffffff', '#f0dcd2', '#ffe8dc', '#e4ccc2'], r()));
  }

  // ═══ 貓 ═══
  const cats = new Geo();
  const catAt = (s: number, lat: number, ry: number, coat: [string, string, string], y = 0.02) => { const q = toWorld(s, lat); cat(cats, q.x, y, q.z, ry, coat); };
  catAt(70.2, 1.5, 0.4, ['#e8a04a', '#c97a2c', '#fff2dc']);
  catAt(92.6, 1.55, -1, ['#f6f1e8', '#3a3430', '#ffffff']);
  catAt(80.3, 2.2, -0.6, ['#8a8a90', '#5c5c64', '#e8e8ec'], 2.8);
  cat(cats, YARD.x - 2.9, 0.02, -59.6, 0.5, ['#3a3430', '#2a2624', '#f0ebe2']);

  // ═══ 攤車 ═══
  const carts = stalls(kit, [{ shop: 0, ...beside(PATH, 2, 5.5, 0), name: '炸蝦猴', awning: '#c8402c', goods: ['#e08a4a', '#f0b060', '#d87a3a'], keeper: [0, 6, 1, 1] }]);

  // ═══ 三輪車 ═══
  const model = pedicab();
  const mine = new Group();
  mine.userData.moves = true;
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  const boards = lambert(woodTexture());
  const part = (g: Geo, m: MeshLambertMaterial | MeshBasicMaterial, to: Object3D = mine) => { const k = new Mesh(keep(g.build()), m); k.castShadow = k.receiveShadow = true; k.userData.moves = true; k.frustumCulled = false; to.add(k); return k; };
  part(model.frame, plain); part(model.wood, boards); part(model.lamp, lampMat);
  const wheelGeo = keep(model.wheel.build());
  const wheels = model.wheels.map((p) => { const k = new Mesh(wheelGeo, plain); k.userData.moves = true; k.frustumCulled = false; k.position.set(...p); mine.add(k); return k; });
  scene.add(mine);
  const driver = makePerson(lookColors(0, 6, { body: 0, acc: 0 }), 5);
  scene.add(driver.group);
  keep(driver);
  // 斗笠
  const hatG = new Geo();
  hatG.cyl(0, 0, 0, 0.36, 0.02, 0.2, 14, '#e2c080', 0.8, '#e2c080');
  hatG.cyl(0, 0.005, 0, 0.02, 0.35, 0.004, 14, '#b89454');
  hatG.cyl(0, 0.04, 0, 0.3, 0.28, 0.02, 14, '#c8a060');
  const hat = new Mesh(keep(hatG.build()), plain);
  hat.userData.moves = true;
  scene.add(hat);
  const trip = tour();
  const was = { now: -1, aboard: false, asked: false };
  const bow = { x: BOARD.x, y: 1.1, z: BOARD.z, r: 0.9 };
  lampsAt.push(bow);
  let [turn, started, lean] = [0, false, 0];
  const v3 = new Vector3();
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    trip.step(dt, was.aboard);
    const { d, v } = trip.st;
    const [a, b] = [loopAt(d), loopAt(d + 1.3)];
    const want = Math.atan2(b.x - a.x, b.z - a.z);
    if (!started) { turn = want; started = true; }
    const off = norm(want - turn);
    turn = norm(turn + off * (1 - Math.exp(-dt * 3.2)));
    lean += (off * 0.12 - lean) * (1 - Math.exp(-dt * 3));
    mine.position.set(a.x, 0.02 + Math.abs(Math.sin(now * 7)) * 0.006 * Math.min(1, v), a.z);
    mine.rotation.set(0, turn, lean, 'YXZ');
    for (const w of wheels) w.rotation.x += (v * dt) / 0.38;
    wheels[2]!.rotation.y = Math.max(-0.5, Math.min(0.5, off * 1.4));
    mine.updateMatrixWorld();
    v3.set(...model.saddle).applyMatrix4(mine.matrixWorld);
    const bob = Math.sin(d * 3.1) * 0.02 * Math.min(1, v);
    driver.update(v3.x, v3.y + bob, v3.z, norm(Math.PI - turn), false, 0, now, dt, true);
    hat.position.set(v3.x + Math.sin(turn) * 0.01, v3.y + bob + 0.93, v3.z + Math.cos(turn) * 0.01);
    hat.rotation.set(0.08, turn, 0, 'YXZ');
    v3.set(...model.bulb).applyMatrix4(mine.matrixWorld);
    bow.x = v3.x; bow.y = v3.y; bow.z = v3.z;
  };
  const ride: Ride = {
    emoji: '🛺',
    title: { 'zh-TW': '坐三輪車逛老街', 'en-US': 'Ride a pedicab around the old street' },
    board: { x: BOARD.x, z: BOARD.z, r: 2.6, up: 2.3 },
    ready: () => !trip.st.out,
    seat(now) {
      was.asked = was.aboard = true;
      drive(now);
      const q = v3.set(...model.seat).applyMatrix4(mine.matrixWorld);
      return { x: q.x, y: q.y, z: q.z, heading: Math.PI - turn };
    },
    view: { dist: 4.6, up: 1.95, aim: 0.95, yaw: 0.24 },
  };
  { const p = loopAt(0); solid.push({ x: p.x, z: p.z, r: 0.9 }, { x: p.x + p.tx * 1.1, z: p.z + p.tz * 1.1, r: 0.6 }); }

  // ═══ 人 ═══
  interface Extra { x: number; y: number; z: number; face: number; sit: boolean; c: ReturnType<typeof lookColors> }
  const at = (s: number, lat: number) => toWorld(s, lat);
  const crowd: Extra[] = [
    // 在天公爐前面拜拜的人
    { x: FIRE.x - 0.5, y: 0.02, z: FIRE.z + 1.75, face: Math.PI, sit: false, c: lookColors(1, 3, { body: 1, acc: 0 }) },
    { x: FIRE.x + 0.6, y: 0.02, z: FIRE.z + 1.9, face: Math.PI - 0.1, sit: false, c: lookColors(0, 5, { body: 0, acc: 0 }) },
    // 糕仔舖、麵線糊、蚵仔煎的老闆
    { ...at(36, -4.55), y: 0.24, face: 0, sit: false, c: lookColors(3, 6, { body: 1, acc: 1 }) },
    { ...at(41.3, -4.55), y: 0.24, face: 0, sit: false, c: lookColors(4, 1, { body: 1, acc: 0 }) },
    { ...at(30.6, 4.6), y: 0.24, face: Math.PI, sit: false, c: lookColors(0, 2, { body: 0, acc: 0 }) },
    // 茶坊的老闆
    { x: YARD.x + 2.4, y: 0.3, z: -61.4, face: -0.3, sit: false, c: lookColors(2, 4, { body: 1, acc: 0 }) },
  ];
  const people = crowd.filter((_, i) => !mobile || i !== 1).map((p, i) => { const person = makePerson(p.c, 4 + i * 1.9); scene.add(person.group); keep(person); if (i < 2) solid.push({ x: p.x, z: p.z, r: 0.35 }); return { person, ...p, i }; });

  // ═══ 晚上打在廟、榕樹、廟埕上的燈 ═══
  const two = { level: { value: 0 }, tone: { value: new Color('#ffb878') } };
  const wash: Wash[] = [
    { x: TEMPLE.x, y: 3.6, z: -9.6, r: 9, k: 1.2 }, { x: TEMPLE.x - 8, y: 3.4, z: -9.4, r: 8 }, { x: TEMPLE.x + 8, y: 3.4, z: -9.4, r: 8 }, { x: TEMPLE.x, y: 12.4, z: -9, r: 11, k: 1.1 }, { x: TEMPLE.x - 8.6, y: 10, z: -9, r: 9, k: 0.9 }, { x: TEMPLE.x + 8.6, y: 10, z: -9, r: 9, k: 0.9 },
    { x: -7.6, y: 3, z: 6.6, r: 7.5 }, { x: 11.4, y: 4, z: 7, r: 8, k: 0.8 }, { x: 2, y: 4.4, z: 1, r: 10, k: 0.5 }, { x: 24, y: 4.6, z: ZHONGSHAN.z, r: 13, k: 0.7 }, { x: 40, y: 4.6, z: ZHONGSHAN.z, r: 13, k: 0.7 }, { x: 47.4, y: 4.4, z: 8, r: 10, k: 0.7 },
  ];
  const lit = <T extends MeshLambertMaterial>(m: T) => washed(m, wash, two, 'jiuqu');

  // ═══ 放進場景 ═══
  const soft = (m: MeshLambertMaterial, a: number, b: number, c: number) => { m.color.setRGB(a, b, c); return m; };
  add(soil.build(), lambert(stoneTexture()), false);
  add(slab.build(), lit(lambert(blockTexture())), false);
  add(pave.build(), lit(soft(lambert(paveTexture()), 0.88, 1.08, 1.26)), false);
  add(court.build(), lambert(courtTexture()), false);
  add(road.build(), lit(lambert(asphaltTexture())), false);
  add(o.brick.build(), lit(soft(building(brickTexture()), 0.86, 1.16, 1.5)));
  add(o.wood.build(), lit(building(woodTexture())));
  add(o.stone.build(), lit(building(stoneTexture())));
  add(o.lime.build(), lit(building(limeTexture())));
  add(o.roof.build(), lit(soft(building(roofTileTexture()), 0.86, 1.06, 1.24)));
  add(o.paint.build(), lit(building(null)));
  const pics = pictureTexture();
  const picMat = lambert(pics, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: pics });
  add(o.pic.build(), picMat, false);
  const pane = keep(new MeshBasicMaterial({ map: keep(paneTexture()) }));
  add(o.pane.build(), pane, false, false);
  const cloth = clothMaterial(kit, pictureTexture(), WIND);
  const flags = add(clothGeometry(o), cloth);
  flags.userData.ghost = true;
  if (!o.lamp.empty) add(o.lamp.build(), lampMat, false, false);
  add(cats.build(), building(null));
  kit.addPlants(plants);
  const paper = lanternMesh(kit, o.lanterns);

  // ═══ 天空、煙 ═══
  dawnSky(kit, air);
  air.aMilky.value.set(0.9, 0.5, 0.4);
  const clouds = cumulus(kit, [{ x: -190, y: 40, z: -360, k: 46, seed: 3 }, { x: 60, y: 34, z: -430, k: 54, seed: 5 }, { x: 260, y: 44, z: -250, k: 58, seed: 8 }, { x: 380, y: 60, z: 40, k: 60, seed: 2 }, { x: 150, y: 96, z: -380, k: 28, seed: 7 }, { x: -330, y: 66, z: -120, k: 58, seed: 9 }]);
  const cakeAt = (s: number, lat: number, y: number) => { const q = toWorld(s, lat); return { x: q.x, y, z: q.z }; };
  const smoke = steam(kit, [
    { x: FIRE.x, y: 1.7, z: FIRE.z, size: 0.8, rise: 3, spread: 0.5 }, { x: FIRE.x + 0.2, y: 1.6, z: FIRE.z + 0.2, size: 0.6, rise: 2.4, spread: 0.4 }, { x: -11.2, y: 4.4, z: -5.6, size: 0.7, rise: 3, spread: 0.4 },
    { ...cakeAt(40.4, -3.95, 1.3), size: 0.5, rise: 1.2 }, { ...cakeAt(31.4, 3.9, 1.1), size: 0.5, rise: 1.2 }, { x: 5.4, y: 1.3, z: 12.2, size: 0.45, rise: 1.1 },
    { x: TEA[0]![0] - 0.12, y: 0.98, z: TEA[0]![1], size: 0.16, rise: 0.5, spread: 0.05 }, { x: TEA[1]![0] - 0.12, y: 0.98, z: TEA[1]![1], size: 0.16, rise: 0.5, spread: 0.05 },
  ], 7, 30);

  // ═══ 九降風吹著跑的葉子：廟埕上貼著地面，巷子上空從屋頂飛過去 ═══
  const GUST = mobile ? 44 : 80;
  const leafG = keep(new BufferGeometry());
  leafG.setAttribute('position', new Float32BufferAttribute([-0.055, 0, 0, 0, 0, -0.03, 0.055, 0, 0, -0.055, 0, 0, 0.055, 0, 0, 0, 0, 0.03], 3));
  leafG.computeVertexNormals();
  const gust = keep(new InstancedMesh(leafG, keep(new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide })), GUST));
  gust.frustumCulled = false;
  gust.userData.moves = true;
  gust.instanceMatrix.setUsage(DynamicDrawUsage);
  { const c = new Color(); for (let i = 0; i < GUST; i += 1) gust.setColorAt(i, c.set(['#d8a24a', '#c87a3a', '#a8b060', '#e8c878'][i % 4]!)); }
  scene.add(gust);
  const bits = Array.from({ length: GUST }, (_, i) => ({ a: r() * 40, b: (r() - 0.5) * 26, h: r(), v: 0.75 + r() * 0.6, p: r() * 9, low: i % 3 !== 0 }));
  // 燕子
  const wingG = keep(new BufferGeometry());
  wingG.setAttribute('position', new Float32BufferAttribute([0, 0, -0.08, 0, 0, 0.1, 0.34, 0.1, 0, 0.34, 0.1, 0, 0.62, 0.02, -0.16, 0.3, 0.09, -0.08, 0, 0, 0.1, 0, 0, -0.08, -0.34, 0.1, 0, -0.34, 0.1, 0, -0.3, 0.09, -0.08, -0.62, 0.02, -0.16, 0, 0.02, 0.2, 0.07, 0, -0.3, -0.07, 0, -0.3], 3));
  wingG.computeVertexNormals();
  const BIRDS = mobile ? 7 : 12;
  const birds = keep(new InstancedMesh(wingG, keep(new MeshBasicMaterial({ color: '#2a3048', side: DoubleSide })), BIRDS));
  birds.frustumCulled = false;
  birds.userData.moves = true;
  scene.add(birds);

  const dummy = new Object3D();
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  let before = -1;
  let dark = false;
  return {
    seats,
    shops: [...carts.shops.map((x) => ({ ...x, r: 3.4 })), doorAt(PATH, 1, 36, -1, { stand: 1.6, r: 2.4, out: 2.9, up: 2.2 }), doorAt(PATH, 2, 41.3, -1, { stand: 1.6, r: 2.4, out: 2.9, up: 2.2 }), doorAt(PATH, 3, 30.6, 1, { stand: 1.6, r: 2.4, out: 2.9, up: 2.2 })],
    rides: [ride],
    setNight(v) {
      dark = v;
      setAir(air, v ? MOON : AFTERNOON);
      paper.glow.value = v ? 1.25 : 0.16;
      picMat.emissiveIntensity = v ? 0.34 : 0.1;
      cloth.emissiveIntensity = v ? 0.3 : 0.12;
      two.level.value = v ? 1.25 : 0;
      if (v) pane.color.setRGB(1.35, 0.92, 0.52); else pane.color.set('#a08a74');
      smoke.material.opacity = v ? 0.24 : 0.42;
      smoke.material.color.set(v ? '#b8a8c0' : '#fff8ee');
      clouds.group.visible = !v;
      birds.visible = !v;
    },
    update(now, me, camera) {
      const dt = before < 0 ? 0 : Math.min(0.05, now - before);
      before = now;
      // 沒有人坐著的那一幀：停在廟埕邊
      if (!was.asked) was.aboard = false;
      drive(now);
      was.asked = false;
      carts.update(now);
      smoke.update(now, me, camera);
      for (const p of people) p.person.update(p.x, p.y, p.z, p.face + Math.sin(now * 0.27 + p.i * 1.9) * (p.i < 2 ? 0.05 : 0.3), false, 0, now, dt, p.sit);
      // 風裡的葉子：一陣一陣
      const calm = smooth(12, 19, me.x);
      bits.forEach((b, i) => {
        const run = wrap(b.a + now * 6.4 * b.v + Math.sin(now * 0.5 + b.p) * 2, 40) - 20;
        const side = b.b + Math.sin(now * 1.7 + b.p) * 0.6;
        const x = me.x + WIND[0] * run - WIND[1] * side;
        const z = me.z + WIND[1] * run + WIND[0] * side;
        const hop = Math.abs(Math.sin(now * 2.6 * b.v + b.p));
        const y = b.low && calm < 0.5 ? 0.12 + hop * (0.4 + b.h * 1.1) : 6 + b.h * 4 + hop * 0.6;
        const gone = (b.low && calm < 0.5 && (x > 12.6 || z < -9.4 || x < -13.4)) || Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z) < 4;
        dummy.position.set(x, y, z);
        dummy.rotation.set(now * 7 * b.v + b.p, now * 4 + b.p, now * 5.5);
        dummy.scale.setScalar(gone ? 0 : Math.min(1, (20 - Math.abs(run)) / 4) * (dark ? 0.8 : 1));
        dummy.updateMatrix();
        gust.setMatrixAt(i, dummy.matrix);
      });
      gust.instanceMatrix.needsUpdate = true;
      if (dark) return;
      for (let i = 0; i < BIRDS; i += 1) {
        const home = i % 3;
        const dir = i % 2 ? 1 : -1;
        const a = now * (0.34 + (i % 4) * 0.05) * dir + i * 2.1;
        const rad = 6 + (i % 5) * 2.6;
        const [cx, cz] = ([[TEMPLE.x, -12], [30, -6], [43, -34]] as const)[home]!;
        dummy.position.set(cx + Math.cos(a) * rad * 1.4, 11.5 + (i % 4) * 1.5 + Math.sin(now * 0.8 + i) * 1.2, cz + Math.sin(a) * rad);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * 1.4 * dir, Math.cos(a) * dir), 0.4 * dir);
        dummy.scale.set(0.8, 0.8 * (Math.sin(now * 0.9 + i * 2) > 0 ? 0.6 : Math.sin(now * 16 + i) * 2), 0.8);
        dummy.updateMatrix();
        birds.setMatrixAt(i, dummy.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [19, 3, -20],
  shadow: [58, 46],
  far: 900,
  farBlur: 0.3,
  sitRange: 4.4,
  start: 1.4,
  end: LENGTH - 0.9,
  margin: (s) => 0.5 + 0.12 * smooth(50, 54, s) * (1 - smooth(102, 104, s)),
  stepY: () => 0.03,
  walled: { from: 26, to: 101 },
  lampColor: '#ffae6c',
  bounce: '#ffd8be',
  nightDust: '#ffc070',
  visitors: { shirts: [2, 5, 3], from: 58, span: 42, lat: 0.62 },
  leaves: ['#c8a04a', '#b87a3a', '#9aa85a'],
  drifting: (s) => 0.25 + 0.35 * smooth(80, 88, s),
  beams: 6,
  // 廟埕抬頭看燕尾脊
  lookUp: (s) => 0.9 * (1 - smooth(6, 14, s)),
  build,
};
