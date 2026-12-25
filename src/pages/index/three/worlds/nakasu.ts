// 福岡中洲屋台：霓虹巷子 → 那珂川邊一整排屋台（坐進去跟老闆面對面）→ 過橋 → 對岸柳樹下的長椅，看整排燈光倒映在河上。
// 攤子、招牌的字、座位、顏色都照 2D 的 pixel/fukuoka.ts、fukuokaArt.ts。
import { AdditiveBlending, Color, DoubleSide, InstancedMesh, LinearFilter, MeshBasicMaterial, MeshLambertMaterial, Object3D, type Material } from 'three';
import { YATAI as STALLS } from 'src/pages/index/pixel/fukuoka';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { canalSky, canalWater, glowDiscs, mirrored, type CanalColors, type CanalSkyColors } from '../canal';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { barkTexture, greenTexture, woodTexture } from '../textures';
import { yatais } from '../yatai';
import {
  City, FLOOR, GROUND, NEON, TOWER, alleyArch, bird, blade, blockTexture, blockWindows, bloomTexture, brickTexture, bridge, cat, crates, farBridge, flatSign, flicker, floorTiles, front, glassTexture, haloTexture, lanternString, lawnTexture,
  neonBowl, neonMug, plainBlock, planter, quay, railing, riverBench, rooftop, sakura, signTexture, skyline, slabTexture, streetLamp, tower, vending, wallTexture, washed, willow, willowTexture, yakatabune, type HueLamp, type Neon,
} from './nakasuBuild';
import { ALLEY, BENCH_X, BENCH_Z, BRIDGE, FACADE, LENGTH, MARKS, PATH, RIVER, YATAI_X, YATAI_Z, bridgeY } from './nakasuPath';

const DAY: Mood = { sun: '#fff0d6', sunI: 3.2, sky: '#cfe4f6', ground: '#b3a794', hemi: 2.2, fog: '#dce8f0', fogD: 0.0026, top: '#4f97d8', horizon: '#e4f0f8', exposure: 0.92, bloom: 0.36, fill: 0.55 };
const NIGHT: Mood = { sun: '#8f9cff', sunI: 0.5, sky: '#5a5a9c', ground: '#4a3650', hemi: 0.95, fog: '#241c42', fogD: 0.0046, top: '#0b0f2c', horizon: '#4a3266', exposure: 1.06, bloom: 0.8, fill: 0.2 };
const SUN: [number, number, number] = [-0.42, 0.72, 0.55];
const SKY_DAY: CanalSkyColors = { top: '#3f8ed6', mid: '#8cc4ec', hor: '#e2f0f8', away: '#d2e6f4', cloud: '#ffffff', halo: '#fff0cc', disk: [3, 2.8, 2.3], at: [-0.42, 0.72, 0.55], size: 0.9993 };
const SKY_NIGHT: CanalSkyColors = { top: '#080c26', mid: '#1c1a48', hor: '#5c3a72', away: '#4a2f68', cloud: '#40305f', halo: '#8f82d8', disk: [2.3, 2.2, 1.9], at: [-0.75, 0.42, 0.36], size: 0.9989 };
const WATER_DAY: CanalColors = { deep: '#2a5f78', shallow: '#4f93a8', glint: '#fff6dc', foam: '#e6f4f8', stretch: 0.012, mirror: 0.4, gain: 1 };
const WATER_NIGHT: CanalColors = { deep: '#0a1026', shallow: '#1c2246', glint: '#9f98e0', foam: '#8f86c8', stretch: 0.075, mirror: 0.68, gain: 1.75 };

// 中洲的大樓：[左邊 x、右邊 x、樓上幾層、牆的顏色（2D 的顏色提亮）]，由西到東
const lift = (c: string) => `#${new Color(c).multiplyScalar(2.4).lerp(new Color('#fff0e0'), 0.24).getHexString()}`;
const BLDGS: [number, number, number, string][] = [
  [-45.6, -37, 2, '#4e4a58'], [-37, -28.9, 3, '#5a4e48'], [-28.9, -18.8, 3, '#3e4a5a'], [-18.8, -10.6, 2, '#62564e'], [-10.6, -ALLEY.half, 3, '#4a5260'],
  [ALLEY.half, 11.3, 3, '#504858'], [11.3, 21.1, 2, '#3e4652'], [21.1, 30.2, 3, '#5e5250'], [30.2, 39, 2, '#46505c'], [39, 48.6, 3, '#544a56'],
];
const DEPTH = FACADE - ALLEY.north;
const hueColor = new Color();
// 遊船：兩艘，往西開（跟 2D 一樣）；[z, 相位]
const BOATS = [[5.2, 0.36], [9.6, 0.9]] as const;
const [BOAT_X0, BOAT_X1, BOAT_V] = [-95, 135, 1.5] as const;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, solid, mobile } = kit;
  const r = seeded(1889);
  const t = new City();
  const post = (x: number, z: number, rad = 0.3) => solid.push({ x, z, r: rad });

  // ═══ 地 ═══
  const slabs = new Geo();
  const bricks = new Geo();
  const lawn = new Geo();
  const [W0, W1] = [-110, 150];
  floorTiles(slabs, W0, W1, -9, RIVER.n, 3, '#cdbfa6', 0.2, 0, 1);
  floorTiles(slabs, W0, W1, FACADE - 0.1, -9, 2.6, '#c2bcb2', 0.25, 0, 2);
  floorTiles(bricks, -ALLEY.half, ALLEY.half, ALLEY.north, FACADE - 0.1, 2.15, '#b0664e', 0.55, 0.004, 3);
  floorTiles(slabs, W0, W1, -26.4, ALLEY.north, 4, '#b8b2a8', 0.25, 0, 4);
  floorTiles(bricks, W0, W1, -33.4, -26.4, 7, '#82808c', 0.02, -0.03, 5, 0.05);
  floorTiles(slabs, W0, W1, -70, -33.4, 12, '#a49e96', 0.12, 0, 6);
  floorTiles(slabs, W0, W1, RIVER.s, 21.6, 2.55, '#d4cdbd', 0.22, 0, 7);
  floorTiles(lawn, W0, W1, 21.6, 32, 5.2, '#86b268', 0.3, 0.02, 8, 0.14);
  floorTiles(slabs, W0, W1, 32, 80, 12, '#a8a298', 0.12, 0, 9);
  // 馬路：中間白線、對著巷子的斑馬線
  t.at(0, 0, 0);
  for (let x = -60; x < 80; x += 4) t.flat.box(x, -0.02, -29.9, 2, 0.02, 0.14, { color: '#e8e8e8' });
  for (let k = 0; k < 7; k += 1) t.flat.box(0, -0.015, -26.9 - k * 0.95, 3.2, 0.025, 0.45, { color: '#ececec' });
  // 草地的邊
  t.flat.box((W0 + W1) / 2, 0.07, 21.6, W1 - W0, 0.18, 0.2, { color: '#a8a294' });

  // ═══ 河岸：石牆、欄杆、橋 ═══
  const low = -2.6;
  quay(t, W0, W1, RIVER.n, 1, low);
  quay(t, W0, W1, RIVER.s, -1, low);
  railing(t, -60, BRIDGE.x - BRIDGE.half - 0.1, -0.28);
  railing(t, BRIDGE.x + BRIDGE.half + 0.1, 100, -0.28);
  bridge(t);
  for (const s of [-1, 1]) for (const z of [BRIDGE.z0, BRIDGE.z1]) post(BRIDGE.x + s * (BRIDGE.half - 0.14), z, 0.3);
  farBridge(t, -58);
  farBridge(t, 104);

  // ═══ 中洲的大樓 ═══
  BLDGS.forEach(([x0, x1, floors, color], i) => {
    const [L, H, wall] = [x1 - x0, GROUND + floors * FLOOR, lift(color)];
    t.at((x0 + x1) / 2, 0, FACADE - DEPTH / 2);
    t.wall.box(0, H / 2, 0, L - 0.04, H, DEPTH, { color: wall, top: '#8f8b92', noBottom: true });
    t.at(x0, 0, FACADE);
    front(t, { L, floors, wall, seed: i + 3 });
    for (const z of [-0.12, -DEPTH + 0.12]) t.wall.box(L / 2, H + 0.35, z, L, 0.7, 0.24, { color: wall });
    for (const x of [0.12, L - 0.12]) t.wall.box(x, H + 0.35, -DEPTH / 2, 0.24, 0.7, DEPTH, { color: wall });
    rooftop(t, L, DEPTH, H, i);
    // 背面（從巷子北邊的馬路看得到）
    if (Math.abs(x0) < 20) { t.at(x1, 0, ALLEY.north, Math.PI); front(t, { L, floors, wall, seed: i + 23 }); }
  });
  // 馬路對面：回頭看巷子的時候看得到
  t.at(-19, 0, -33.3);
  t.wall.box(19, (GROUND + 3 * FLOOR) / 2, -0.12, 38, GROUND + 3 * FLOOR, 0.2, { color: lift('#62564e') });
  front(t, { L: 38, floors: 3, wall: lift('#62564e'), seed: 52 });
  // 巷子兩邊的牆：左右各一排小店
  t.at(-ALLEY.half, 0, FACADE, Math.PI / 2);
  front(t, { L: DEPTH, floors: 3, wall: lift('#4a5260'), seed: 41 });
  blade(t, 'ホルモン', 'red', 1.7, 4.2, 0.62);
  blade(t, '寿司', 'green', 4, 4.1, 0.7);
  blade(t, 'スナック', 'pink', 10.6, 3.4, 0.6);
  t.at(ALLEY.half, 0, ALLEY.north, -Math.PI / 2);
  front(t, { L: DEPTH, floors: 3, wall: lift('#504858'), seed: 44 });
  blade(t, '酒場', 'green', 1, 3.5, 0.66);
  blade(t, '焼肉', 'yellow', 7.7, 4.2, 0.7);
  blade(t, 'ラウンジ', 'violet', 10.5, 4.1, 0.6);
  t.at(10.95, 0, FACADE);
  vending(t, 0, 1.25, '#c8482f');
  t.at(33.9, 0, FACADE);
  vending(t, 0, 1.25, '#2f5f9a');
  for (const [z, y] of [[-20.6, 5.7], [-16.8, 5.9], [-13.6, 5.7]] as const) { t.at(0, 0, z); lanternString(t, ALLEY.half, y, 3); }
  t.at(0, 0, FACADE + 0.35);
  const bulbs = alleyArch(t, ALLEY.half - 0.02);
  for (const s of [-1, 1]) post(s * (ALLEY.half - 0.02), FACADE + 0.35, 0.3);

  // 河邊正面的霓虹：每座屋台後面都有幾塊
  const wallSign = (word: Parameters<typeof flatSign>[1], hue: Neon, x: number, y: number, k = 0.86) => { t.at(x, 0, FACADE); flatSign(t, word, hue, 0, y, k); };
  wallSign('餃子', 'yellow', 4.5, 5, 1);
  wallSign('クラブ', 'pink', 9.5, 4.2, 0.98);
  wallSign('月あかり', 'violet', 12.6, 3.7, 0.92);
  wallSign('居酒屋', 'red', 16.6, 4.2, 1);
  wallSign('焼鳥', 'yellow', 19.7, 5, 1.02);
  wallSign('カラオケ', 'green', 23.2, 4, 0.94);
  wallSign('スナック', 'pink', 28.9, 3.9, 0.94);
  wallSign('水炊き', 'cyan', 31.7, 4.2, 0.98);
  wallSign('BAR', 'red', 35, 4.4, 1);
  wallSign('旅館', 'violet', 38, 4.6, 1.02);
  wallSign('居酒屋', 'yellow', 42.6, 4.6, 0.98);
  wallSign('カラオケ', 'cyan', 46.8, 4, 0.94);
  for (const [w, h, x, y] of [['寿司', 'green', -4.6, 5], ['ホルモン', 'red', -8.8, 3.9], ['BAR', 'cyan', -12.4, 4.2], ['博多', 'yellow', -16.8, 4.8], ['酒場', 'green', -21, 5], ['ラウンジ', 'violet', -26.8, 4], ['焼肉', 'yellow', -30.6, 5], ['スナック', 'pink', -35, 4], ['カラオケ', 'cyan', -39.4, 3.8], ['居酒屋', 'red', -43.4, 4.2]] as const) wallSign(w, h, x, y, 0.96);
  t.at(7, 0, FACADE);
  neonBowl(t, 0, 5.1, 1.15);
  t.at(26.1, 0, FACADE);
  neonMug(t, 0, 5.2, 1.15);
  // 大樓之間伸出來的招牌：沿著河岸走的時候一路看過去
  for (const [w, h, x, y] of [['寿司', 'green', 11.3, 3.5], ['ホルモン', 'red', 21.1, 3.1], ['焼肉', 'yellow', 30.2, 3.5], ['ラウンジ', 'violet', 39.2, 3.1], ['酒場', 'green', -10.6, 3.5], ['居酒屋', 'red', -18.8, 3.2]] as const) { t.at(x, 0, FACADE); blade(t, w, h, 0, y, 0.74); }
  // 屋頂的大招牌
  for (const [k, x, floors, hue] of [[1, 16.2, 2, 'cyan'], [0, 34.6, 2, 'pink'], [0, -23.8, 3, 'pink']] as const) {
    const y = GROUND + floors * FLOOR + 0.7;
    t.at(x, 0, FACADE - 0.6);
    const w = t.wide(k, 0, y + 0.5, 0.13, 1.35);
    t.flat.box(0, y + 1.18, 0, w + 0.16, 1.52, 0.22, { color: '#2b2832' });
    for (let i = 0; i < 5; i += 1) t.flat.box((i / 4 - 0.5) * w * 0.9, y + 0.1, -0.1, 0.08, 1.1, 0.08, { color: '#5a5d66' });
    t.halo.quad([[-w * 0.8, y - 1.2, 0.2], [w * 0.8, y - 1.2, 0.2], [w * 0.8, y + 3.6, 0.2], [-w * 0.8, y + 3.6, 0.2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [NEON[hue]], [0.55]);
    t.lamps.push({ x, y: y + 1, z: FACADE + 1, r: 0.8, hue: NEON[hue] });
  }

  // ═══ 後面、兩邊、對岸的大樓 ═══
  const PALE = ['#e6d8c8', '#c4ccd8', '#ecd6b4', '#d8b8a4', '#e2cfc6', '#c4d4cc', '#f0e8da', '#c9a896'];
  let n = 0;
  const row = (x0: number, x1: number, z: number, d: number, hMin: number, hMore: number, gap = 0.4) => {
    for (let x = x0; x < x1;) { const w = 7 + r() * 6; plainBlock(t, x + w / 2, z, w - gap, d, hMin + Math.floor(r() * hMore) * 2.5, PALE[(n * 3) % PALE.length]!, n); n += 1; x += w; }
  };
  row(-116, -58, FACADE - 6.2, 12.4, 7.5, 4);
  plainBlock(t, -51.8, FACADE - 6.2, 12, 12.4, 10, '#b8bcc6', 5);
  row(48.6, 146, FACADE - 6.2, 12.4, 7.5, 4);
  row(-104, 6, -40, 13, 10, 5);
  // 中間矮一點：從對岸的長椅看得到後面的福岡塔
  row(6, 32, -40, 13, 7.5, 2);
  row(32, 146, -40, 13, 10, 5);
  row(-90, 0, -60, 13, 15, 6, 3);
  row(32, 130, -60, 13, 15, 6, 3);
  row(-104, 146, 41, 14, 7.5, 4);
  row(-90, 130, 62, 14, 12.5, 5, 3);
  // 兩邊那幾排也掛招牌
  for (const [w, h, x, y] of [['焼鳥', 'yellow', 52, 4.4], ['水炊き', 'cyan', 58, 3.6], ['スナック', 'pink', 65, 3.4], ['寿司', 'green', 72, 4], ['居酒屋', 'red', 80, 3.6], ['旅館', 'violet', 90, 4], ['BAR', 'cyan', -50, 3.6], ['餃子', 'yellow', -55, 4], ['クラブ', 'pink', -65, 3.6], ['居酒屋', 'red', -74, 3.6]] as const) wallSign(w, h, x, y, 1.05);

  // ═══ 路燈、路邊的東西 ═══
  for (const x of [-34, -24, -14, -4.5, 10.7, 18.1, 25.5, 32.9, 54, 64, 74]) { streetLamp(t, x, -0.62); post(x, -0.62); }
  for (const x of [-6, 13.2, 27.5, 38.6, 50, 60, 72]) { streetLamp(t, x, 14.85); post(x, 14.85); }
  for (const x of [-12, 5, 24]) streetLamp(t, x, -25);
  for (const x of [-2, 8, 17.5, 35.6, 46.5, 56]) { streetLamp(t, x, 21.2); post(x, 21.2); }
  for (const [x, z, k] of [[10.4, -7.6, 1], [11.1, -7.2, 2], [18, -7.7, 3], [25.2, -7.4, 5], [32.8, -7.6, 6], [33.5, -7.3, 7], [40.6, -7.6, 8], [40.9, -5.8, 9], [48.4, -1.4, 10]] as const) { t.at(x, 0, z); planter(t, 0, 0, k); post(x, z, 0.35); }
  for (const [x, z, k] of [[18.4, -8.4, 0], [25.7, -8.2, 1], [3.6, -10.4, 2]] as const) { t.at(x, 0, z, 0.2 * k); crates(t, 0, 0, k); post(x, z, 0.45); }
  // 巷口的直式燈箱「中洲屋台」
  t.at(3.15, 0, -9.6, -0.5);
  t.flat.box(0, 1.05, 0, 0.66, 2.1, 0.3, { color: '#2b2832' });
  for (const a of [0, Math.PI]) t.keep(() => { t.sub(0, 0, 0, a); t.words('中洲屋台', 'red', 0, 0.12, 0.155, 0.48); });
  t.light(0, 1.3, 0.7, NEON.red, 0.6);
  post(3.15, -9.6, 0.5);

  // ═══ 對岸：長椅、柳樹、櫻花 ═══
  const seats: SeatSpot[] = [];
  BENCH_X.forEach((x, j) => {
    t.at(x, 0, BENCH_Z);
    riverBench(t);
    for (const dx of [-0.8, 0, 0.8]) post(x + dx, BENCH_Z, 0.5);
    [-0.6, 0.6].forEach((dx, i) => seats.push({ index: 8 + j * 2 + i, x: x + dx, y: 0.49, z: BENCH_Z - 0.02, face: Math.PI, view: { yaw: 0, dist: 4.1, up: 1.5, aim: 1.52 } }));
  });
  for (const [x, z, H] of [[17.4, 15.7, 5.6], [37.9, 15.9, 5.4], [8.4, 15.6, 5.8], [49, 15.8, 5.6], [57, 15.6, 5.4], [-4, 15.7, 5.6], [66, 15.7, 5.6]] as const) { willow(t, x, z, H + r() * 0.4, 2.2, r); post(x, z, 0.5); }
  for (const x of [-8, 1, 10, 18.5, 26.5, 35, 44, 53, 62]) sakura(t, x + r(), 24.6 + r() * 2.6, 4 + r() * 0.7, r);
  const hedge = new Geo(1.4);
  for (let x = -60; x < 100; x += 2) hedge.box(x, 0.5, 30.6, 1.96, 1 + r() * 0.16, 1.1, { color: '#5f8a4c', top: '#7aa862', ao: 0.7 });
  cat(t, 28.3, 0.02, 16.4, 0.6, ['#d8862f', '#f4e6d0']);
  cat(t, 25.6, 0.02, -5.2, 2.2, ['#efe8dc', '#3a322e']);

  // ═══ 五座屋台 ═══
  const LOOK = [[0, 2, 0, 0], [3, 4, 1, 0], [1, 6, 0, 0], [2, 3, 0, 0], [4, 5, 1, 0]] as const;
  const ROOF = ['#7a5638', '#6a4a34', '#80603f', '#6f5038', '#7a5638'] as const;
  const carts = yatais(kit, STALLS.map((s, i) => ({ x: YATAI_X[i]!, y: 0, z: YATAI_Z, ry: 0, noren: s.noren, norenColor: s.norenColor, sign: s.sign, food: s.food, keeper: LOOK[i]!, roof: ROOF[i]! })), { mirror: (m) => { mirrored(m); } });
  for (let i = 0; i < 4; i += 1) for (const side of [-1, 1] as const) {
    // 鏡頭稍微斜一點：老闆才不會被自己的頭擋住
    seats.push({ index: i * 2 + (side < 0 ? 0 : 1), ...carts.seat(i, side), view: { yaw: side * 0.25, dist: 4, up: 1.25, aim: 1.78 } });
  }
  for (const l of carts.lamps) t.lamps.push({ ...l, hue: '#ffbe78' });
  for (const x of YATAI_X) { t.pools.warm.push([x, 0.035, YATAI_Z + 1.3, 3.3, 0.6]); for (const s of [-1, 1]) t.pools.red.push([x + s * 1.8, 0.04, YATAI_Z + 1.2, 1.5, 0.35]); }
  // 關東煮攤前坐著的兩位客人（裝飾，跟 2D 一樣）
  const guests = ([-1, 1] as const).map((s, k) => { const p = makePerson(lookColors(k + 2, k * 3 + 1, { body: k }), 91 + k * 5.7); keep(p); scene.add(p.group); return { p, at: carts.seat(4, s) }; });

  // ═══ 遠景 ═══
  const far = new Geo();
  const farLights = new Geo();
  skyline(far, farLights, 20, 0, 236, 2.5, '#b4c4d2', 77, true);
  skyline(far, farLights, 20, 0, 188, 1.7, '#9fb2c2', 4242, true);
  const towerG = new Geo();
  tower(towerG);

  // ═══ 材質、放進場景 ═══
  const wash = { value: new Color(0, 0, 0) };
  const floorWash = { value: new Color(0, 0, 0) };
  const nightK = { value: 0 };
  const two = { side: DoubleSide };
  const put = (g: Geo, m: Material, cast = true, mirrorIt = true, receive = true) => { const mesh = add(g.build(), m, cast, receive); return mirrorIt ? mirrored(mesh) : mesh; };
  put(t.wall, washed(building(wallTexture()), wash));
  put(t.flat, washed(building(null, two), wash));
  put(t.stone, washed(building(blockTexture(), two), wash));
  put(t.wood, washed(building(woodTexture()), wash));
  put(slabs, washed(lambert(slabTexture()), floorWash), false, false);
  put(bricks, washed(lambert(brickTexture()), floorWash), false, false);
  put(lawn, washed(lambert(lawnTexture()), floorWash), false, false);
  put(hedge, washed(lambert(lawnTexture()), wash), true, false);
  const glassTex = [keep(glassTexture(false)), keep(glassTexture(true))] as const;
  const glass = keep(new MeshBasicMaterial({ map: glassTex[0], vertexColors: true, side: DoubleSide }));
  put(t.glass, glass, false, true, false);
  const signTex = [keep(signTexture(false)), keep(signTexture(true))] as const;
  for (const x of signTex) x.magFilter = LinearFilter;
  const signMat = flicker(keep(new MeshBasicMaterial({ map: signTex[0], vertexColors: true })), kit.time, nightK);
  put(t.sign, signMat, false, true, false);
  const neon = keep(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  put(t.neon, neon, false, true, false);
  const haloTex = keep(haloTexture());
  haloTex.magFilter = LinearFilter;
  const haloMat = keep(new MeshBasicMaterial({ map: haloTex, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  const halos = put(t.halo, haloMat, false, !mobile, false);
  const blockTex = [keep(blockWindows(false)), keep(blockWindows(true))] as const;
  const blockMat = washed(lambert(blockTex[0], { emissive: new Color('#ffffff'), emissiveMap: blockTex[1] }), wash);
  put(t.block, blockMat, false);
  put(t.leaf, washed(kit.leafy(greenTexture(), 0.02), wash), true, !mobile).userData.ghost = true;
  put(t.bloom, washed(kit.leafy(bloomTexture(), 0.021), wash), true, !mobile).userData.ghost = true;
  put(t.bark, washed(lambert(barkTexture()), wash), true, !mobile);
  const strandMat = kit.thin(lambert(willowTexture(), { alphaTest: 0.5, side: DoubleSide }), 'nk-willow', (sh) => {
    sh.uniforms.uTime = kit.time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float breeze = sin(uTime * 0.9 + position.x * 0.5 + position.z * 0.4) + 0.4 * sin(uTime * 2.1 + position.x * 1.9);
      transformed.x += breeze * 0.17 * uv.y;
      transformed.z += cos(uTime * 0.7 + position.x * 0.8) * 0.1 * uv.y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  });
  put(t.strands, washed(strandMat, wash), true, !mobile).userData.ghost = true;
  const farMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  put(far, farMat, false, true, false);
  const farGlow = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  const farWindows = put(farLights, farGlow, false, true, false);
  const towerMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  put(towerG, towerMat, false, true, false);
  // 地上的光暈，一種顏色一塊
  const TINT = { ...NEON, warm: '#ff9c48' } as const;
  const pools = (Object.keys(t.pools) as (keyof typeof TINT)[]).filter((k) => t.pools[k].length).map((k) => glowDiscs(kit, t.pools[k], TINT[k]));

  // ═══ 天空、水 ═══
  const sky = canalSky(kit);
  const water = canalWater(kit, sky, { edges: [[W0, RIVER.n, W1, RIVER.n], [W1, RIVER.s, W0, RIVER.s]], sharp: 0.55 });
  water.setY(RIVER.y);
  // 倒在水裡的光：霓虹、燈籠、河邊的路燈
  const shore: HueLamp[] = [
    ...t.lamps.filter((l) => l.z > FACADE - 0.5 && l.z < 15.2 && l.x > -60),
    ...YATAI_X.flatMap((x) => [-1.8, 1.8].map((s) => ({ x: x + s, y: 1.75, z: YATAI_Z + 0.55, r: 1, hue: '#ff5a3c' }))),
  ];

  // ═══ 會動的 ═══
  const dummy = new Object3D();
  const many = (g: Geo, m: Material, count: number) => {
    const x = keep(new InstancedMesh(keep(g.build()), m, count));
    x.userData.moves = true;
    x.frustumCulled = false;
    scene.add(x);
    return mirrored(x);
  };
  const setOne = (m: InstancedMesh, i: number) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const [boatG, boatL] = [new Geo(), new Geo()];
  yakatabune(boatG, boatL);
  const boatMat = washed(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), wash);
  const boats = [many(boatG, boatMat, BOATS.length), many(boatL, neon, BOATS.length)] as const;
  const boatLamps = BOATS.map(([z]): HueLamp => ({ x: 0, y: 0.6, z, r: 0.7, hue: '#ffa060' }));
  shore.push(...boatLamps);
  // 拱門的小燈泡（一顆一顆跑）
  const bulbG = new Geo();
  bulbG.box(0, 0, 0, 0.1, 0.1, 0.07, { color: '#ffffff' });
  const bulbMat = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const lights = many(bulbG, bulbMat, bulbs.length);
  bulbs.forEach((p, i) => { dummy.position.set(...p); setOne(lights, i); lights.setColorAt(i, hueColor.set('#ffffff')); });
  // 福岡塔的燈：一節一節往上換顏色
  const bandG = new Geo();
  bandG.box(0, 0, 0, 1, 1, 1, { color: '#ffffff' });
  const bandMat = keep(new MeshBasicMaterial({ color: '#ffffff', fog: false }));
  const bands = many(bandG, bandMat, TOWER.bands);
  for (let i = 0; i < TOWER.bands; i += 1) {
    const y = 13 + (i / TOWER.bands) * (TOWER.h - 16);
    const w = (9.5 - (y / TOWER.h) * 4.6) * 1.62;
    dummy.position.set(TOWER.x, y, TOWER.z + w * 0.4);
    dummy.scale.set(w, 2.6, 0.6);
    setOne(bands, i);
    bands.setColorAt(i, hueColor.set('#ffffff'));
  }
  dummy.scale.setScalar(1);
  const BAND = ['#5ad6ff', '#ff6ad5', '#7aee6a', '#ffd23f'].map((c) => new Color(c).multiplyScalar(1.7));
  // 白天的海鳥
  const birdG = new Geo();
  bird(birdG);
  const GULLS = 7;
  const gulls = many(birdG, boatMat, GULLS);

  let dark = false;
  let last = 0;
  let beat = -1;
  let seated = false;
  const lampNear = mobile ? 22 : 34;
  return {
    seats,
    shops: [0, 1, 2, 3].map((i) => ({ shop: i, ...carts.front(i, 1.7), r: 3, badge: { x: YATAI_X[i]!, z: YATAI_Z + 0.4, y: 3.35 } })),
    // 坐在屋台裡的時候小牌子會擋到霓虹，先收起來
    badges: () => !seated,
    setNight(v) {
      dark = v;
      nightK.value = v ? 1 : 0;
      sky.set(v ? SKY_NIGHT : SKY_DAY, v);
      water.set(v ? WATER_NIGHT : WATER_DAY);
      wash.value.set(v ? '#d8809a' : '#000000').multiplyScalar(v ? 0.3 : 0);
      floorWash.value.set(v ? '#c8789a' : '#000000').multiplyScalar(v ? 0.075 : 0);
      glass.map = glassTex[v ? 1 : 0];
      if (v) glass.color.setRGB(1.3, 1.15, 1); else glass.color.set('#dfe6ea');
      signMat.map = signTex[v ? 1 : 0];
      if (v) signMat.color.setScalar(1.75); else signMat.color.set('#eeeae2');
      if (v) neon.color.setRGB(1.55, 1.45, 1.35); else neon.color.set('#e6dfd4');
      halos.visible = v;
      haloMat.color.setScalar(0.42);
      blockMat.emissiveIntensity = v ? 1 : 0;
      blockMat.color.set(v ? '#8a80a8' : '#ffffff');
      farMat.color.set(v ? '#2c2750' : '#ffffff');
      farGlow.color.setRGB(1.5, 1.3, 1.1);
      farWindows.visible = v;
      towerMat.color.set(v ? '#39446a' : '#ffffff');
      bands.visible = v;
      bulbMat.color.setScalar(v ? 2 : 0.8);
      for (const p of pools) p.visible = v;
      gulls.visible = !v;
      carts.setNight(v);
      beat = -1;
    },
    update(now, me, camera) {
      const dt = last ? Math.min(0.05, now - last) : 0;
      last = now;
      seated = me.y > 0.3 && me.z < -5;
      carts.update(now, me, camera);
      for (const g of guests) g.p.update(g.at.x, g.at.y, g.at.z, Math.PI - g.at.face, false, 0, now, dt, true);
      // 屋形船：往西慢慢開
      const span = BOAT_X1 - BOAT_X0;
      BOATS.forEach(([z, p], i) => {
        const x = BOAT_X1 - ((now * BOAT_V + p * span) % span);
        dummy.position.set(x, RIVER.y + Math.sin(now * 1.1 + i * 2) * 0.03, z);
        dummy.rotation.set(0, -Math.PI / 2, Math.sin(now * 0.9 + i) * 0.015);
        for (const m of boats) setOne(m, i);
        boatLamps[i]!.x = x;
        water.boats[i]!.set(x, z, -1, 0);
        water.speeds[i] = 0.9;
      });
      dummy.rotation.set(0, 0, 0);
      for (const m of boats) m.instanceMatrix.needsUpdate = true;
      // 一秒換四次就好
      const tick = Math.floor(now * 4);
      if (tick !== beat) {
        beat = tick;
        for (let i = 0; i < bulbs.length; i += 1) lights.setColorAt(i, hueColor.set(dark && (i + tick) % 4 === 0 ? '#6a5a30' : '#ffd23f'));
        lights.instanceColor!.needsUpdate = true;
        for (let i = 0; i < TOWER.bands; i += 1) bands.setColorAt(i, BAND[(((Math.floor((i - tick * 0.35) / 3) % 4) + 4) % 4)]!);
        bands.instanceColor!.needsUpdate = true;
      }
      if (!dark) {
        for (let i = 0; i < GULLS; i += 1) {
          const a = now * (0.1 + (i % 3) * 0.02) + i * 1.7;
          const R = 11 + (i % 4) * 5;
          dummy.position.set(22 + Math.cos(a) * R * 1.8, 9 + (i % 4) * 1.6 + Math.sin(now * 0.7 + i * 2) * 0.6, 7 + Math.sin(a) * R * 0.7);
          dummy.rotation.set(0, -a, 0.2);
          dummy.scale.set(1.3, Math.sin(now * 5.5 + i) * 1.6, 1.3);
          setOne(gulls, i);
        }
        gulls.instanceMatrix.needsUpdate = true;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
      }
      water.glows(shore, camera, dark ? 0.62 : 0);
      // 引擎只看近的燈
      kit.lampsAt.length = 0;
      for (const l of t.lamps) if (Math.abs(l.x - me.x) < lampNear && Math.abs(l.z - me.z) < 20) kit.lampsAt.push(l);
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [20, 0, 2],
  shadow: [48, 40],
  far: 640,
  farBlur: 0.35,
  start: 1.4,
  end: LENGTH - 0.7,
  margin: () => 0.5,
  stepY: (s) => (s > MARKS.bridge0 - 2 && s < MARKS.bridge1 + 2 ? bridgeY(PATH.frameAt(s).z) : 0) + 0.02,
  walled: { from: -14, to: MARKS.quay + 1.5 },
  // 巷子裡抬頭看招牌；對岸往前看一點天空
  lookUp: (s) => 0.55 * (1 - smooth(8, 14, s)) + 0.25 * smooth(MARKS.bridge1, MARKS.bridge1 + 6, s),
  lampColor: '#ffbe78',
  lampTint: (l) => hueColor.set((l as HueLamp).hue ?? '#ffbe78'),
  bounce: '#ffd0a4',
  nightDust: '#ffd8a0',
  dayDust: '#fff4d8',
  leaves: ['#f6b7c9', '#f9c9d6', '#fbdde5', '#ffffff'],
  drifting: (s) => 0.6 * smooth(MARKS.bridge1 - 2, MARKS.bridge1 + 6, s),
  visitors: { shirts: [2, 5, 3, 6], from: 17, span: LENGTH - 24, lat: 0.95 },
  beams: 0,
  build,
};
