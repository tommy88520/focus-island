// 魔法世界（浮空書院）：傳送陣 → 三家店的廣場 → 星光大樹、星象儀 → 走進大書塔（抬頭看不到頂的書牆）→ 星空露台 → 小吊橋 → 雲海小島。
// 座位（跟 2D 同一組編號）：書塔裡的兩張長桌 0～3、露台看月亮的長椅 4～7、星光大樹下的石椅 8～9、雲海小島的長椅 10～11。
import {
  AdditiveBlending, BackSide, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3,
  type BufferAttribute, type BufferGeometry, type Material, type Texture,
} from 'three';
import type { AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { bookWallTexture, flyingBooks, Form, readingChair, readingTable } from '../books';
import { blob } from '../build';
import { airUniforms, cloudSea, dawnSky, mistBanks, setAir, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, ShopSpot, World } from '../engine';
import type { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { steam, type SteamSpot } from '../snow';
import { woodTexture } from '../textures';
import {
  ashlarTexture, Bag, balustrade, bladeTexture, bridge, bushTexture, cliffTexture, cocoaHouse, constellationTexture, cookieOven, crystalLamp, crystals, CYAN, deck, fallsGeo, farIsle, flowerTexture, flyingDais, fringe, giantBooks, glowBush, GOLD, hallFloorTexture, hallLow, hangingStars, isleTop, KETTLE,
  meadow, meadowTexture, moonBench, moonTexture, onDeck, orreryBase, pavingTexture, PILLARS, plankTexture, portalStage, portalTexture, POTION_TONES, potionShop, railTexture, roseTexture, scaleTexture, shaft, signpost, signTexture, softTexture, starLeafTexture, starTree, stoneBench, SUN_Y, telescope, tent, towerOuter, underside, VIOLET,
  type Fall, type Glow,
} from './magicBuild';
import { BRIDGE, CLOUD_Y, confine, DAIS, DECK, HALL, halfWidth, inHall, ISLET, LENGTH, MAIN, nearest, ORRERY, PATH, pavedAt, POND, PORTAL, rimAt, rimOf, SHOPS, STACK, STAIRS, stepY, SWAY, swing, TENT, toWorld, topAt, TOWER, TREE, type Isle } from './magicPath';

const DAY: Mood = { sun: '#ffc49a', sunI: 2.7, sky: '#dcc0f4', ground: '#9a7cb4', hemi: 1.75, fog: '#c79ac4', fogD: 0.0042, top: '#33297a', horizon: '#f2ae9e', exposure: 0.95, bloom: 0.5, fill: 0.55 };
const NIGHT: Mood = { sun: '#a4b8ff', sunI: 1.25, sky: '#5f76c8', ground: '#4c4680', hemi: 1.5, fog: '#2c356e', fogD: 0.0038, top: '#0a1036', horizon: '#4a4a8c', exposure: 1.1, bloom: 0.8, fill: 0.25 };
// 白天是黃昏：紫色的天、橘粉色的地平線，月亮已經出來了
const AIR_DAY: AirColors = { top: '#30277a', mid: '#8a56a6', hor: '#ffb491', away: '#c07fb4', glow: '#ffdcb8', streak: '#ffc4c0', disk: [1.5, 1.4, 1.2], size: 0.08, at: [0, 0.3, -1], lit: '#ffdcd6', shade: '#a883cc', deep: '#7562b2', rim: '#ffe2c0', stars: 0.42 };
const AIR_NIGHT: AirColors = { top: '#0a1036', mid: '#1c2662', hor: '#4c4c90', away: '#262e62', glow: '#9ab0ff', streak: '#4a5a9c', disk: [1.7, 1.65, 1.5], size: 0.08, at: [0, 0.3, -1], lit: '#9fb0e8', shade: '#414d92', deep: '#202a66', rim: '#a8b8f0', stars: 1 };
const SUN: [number, number, number] = [-0.6, 0.62, 0.5];

const KEEPERS: AvatarColors[] = [
  { hair: '#6b4636', hairLight: '#8a5a44', shirt: '#2b3a7a', shirtShade: '#1f2c60' },
  { hair: '#e8c890', hairLight: '#f6dcb0', shirt: '#f4ead8', shirtShade: '#d8ccb4', body: 1 },
  { hair: '#2f8f83', hairLight: '#4fb0a2', shirt: '#4a2a7a', shirtShade: '#3a1f62', body: 1 },
];

// ── 會飛的大書：繞著書塔轉一圈半、越飛越高，再從廣場上面滑回來 ──
const REST_Y = 0.62;
const LOOP = new CatmullRomCurve3(([
  [DAIS.x, REST_Y, DAIS.z], [12, 2.2, -2.4], [17, 4.4, -9], [18, 7, -18], [13, 9.8, -28], [3, 12.5, -33], [-9, 15, -31], [-16.5, 17.6, -22], [-17, 20, -10], [-9, 22.6, 0], [3, 25, 1.5], [13, 27, -5.5], [16.5, 28.6, -17], [10, 30, -28], [-3, 30, -31], [-15, 27, -24], [-19, 21.5, -10], [-15, 15.5, 5], [-5, 9.5, 14], [3, 5, 14.5], [4.4, 2.7, 8], [5.4, 1.1, 2.4],
] as const).map(([x, y, z]) => new Vector3(x, y, z)), true, 'centripetal');
LOOP.arcLengthDivisions = 600;
const LOOP_LEN = LOOP.getLength();

const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }`;
const PLAIN_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, leafy, groundMat, lampsAt, solid, time, mobile } = kit;
  const r = seeded(7531);
  const lamps: Glow[] = lampsAt;
  const soft = keep(softTexture());
  const dummy = new Object3D();
  const flat = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // 外面的東西 t、書塔上半 up（人在裡面就收起來）、塔裡的 low／near（一直都在）、far（人在裡面才畫）
  const [t, up, low, far] = [new Bag(), new Bag(), new Bag(), new Bag()];
  const rose = new Form();
  const fire = new Form();
  const span = { wood: new Form(1.2), rope: new Form() };

  // ═══ 島 ═══
  add(isleTop([MAIN, ISLET], mobile ? 0.8 : 1), groundMat(meadowTexture(), pavingTexture()), false);
  for (const i of [MAIN, ISLET]) { underside(t, i, r, mobile ? 0.75 : 1); fringe(t, i, i === MAIN ? 120 : 34, r); }

  // ═══ 書塔 ═══
  towerOuter(t, up, rose, lamps);
  hallLow(low, lamps, solid);
  shaft(low, far);
  hangingStars(far);

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  const sit = (b: Bag, x: number, y: number, z: number, yaw: number, first: number, spots: readonly number[], h: number, view: SeatSpot['view'], dz = 0) => {
    const face = Math.PI - yaw;
    b.at(x, y, z, face);
    spots.forEach((dx, i) => { const v = b.world(dx, h, dz); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
  };
  // 書塔裡的兩張長桌：斜斜對著大廳中間，前面是一整面書牆
  for (const [i, s] of [-1, 1].entries()) {
    const yaw = -s * 0.6;
    const ry = Math.PI - yaw;
    const [x, z] = [s * 4.4, -15.75];
    low.at(x, TOWER.floor, z, ry);
    readingTable(low, 2.6, 1, r, i ? { cloth: '#7a3d5a', lamp: '#c0504d' } : { cloth: '#3f3a86' });
    for (const dx of [-0.65, 0.65]) low.in(dx, 0, -0.92, 0, () => readingChair(low, i ? '#a8506a' : '#5a58ac'));
    const lamp = low.world(0, 1.25, 0.1);
    lamps.push({ x: lamp.x, y: lamp.y, z: lamp.z, r: 0.6 });
    for (const dx of [-0.8, 0, 0.8]) { const p = low.world(dx, 0, 0); solid.push({ x: p.x, z: p.z, r: 0.62 }); }
    for (const dx of [-0.65, 0.65]) { const p = low.world(dx, 0, -0.92); solid.push({ x: p.x, z: p.z, r: 0.42 }); }
    sit(low, x, TOWER.floor, z, yaw, i * 2, [0.65, -0.65], 0.48, { yaw: yaw * 0.95, dist: 4, up: 1.15, aim: 1.6 }, -0.92);
  }
  // 露台的兩張長椅：正對著月亮
  for (const [i, x] of [-2.9, 3.1].entries()) {
    sit(t, x, DECK.y, -41.3, 0, 4 + i * 2, [0.52, -0.52], 0.47, { yaw: i ? -0.03 : 0.08, dist: 4.3, up: 1.75, aim: 1.7 }, 0.02);
    moonBench(t);
    solid.push({ x: x - 0.6, z: -41.3, r: 0.7 }, { x: x + 0.6, z: -41.3, r: 0.7 });
  }
  // 星光大樹下的石椅：左邊書塔、右邊星象儀
  {
    const [x, z] = [-6.7, 8.4];
    sit(t, x, topAt(MAIN, x, z), z, 0.8, 8, [0.52, -0.52], 0.5, { yaw: 0.68, dist: 4.3, up: 1.35, aim: 2.05 });
    stoneBench(t);
    for (const s of [-0.6, 0.6]) solid.push({ x: x + s * 0.7, z: z + s * 0.72, r: 0.7 });
  }
  // 雲海小島：回頭看整座書院
  {
    const [x, z] = [33.5, -55.7];
    sit(t, x, topAt(ISLET, x, z), z, -2.46, 10, [-0.52, 0.52], 0.47, { yaw: -2.4, dist: 4.3, up: 1.6, aim: 1.75 }, 0.02);
    moonBench(t);
    for (const s of [-0.6, 0.6]) solid.push({ x: x + s * 0.77, z: z + s * 0.64, r: 0.7 });
  }

  // ═══ 三家店、占卜亭 ═══
  const shops: ShopSpot[] = [];
  const spots: SteamSpot[] = [];
  const people: { person: ReturnType<typeof makePerson>; x: number; y: number; z: number; h: number; near: number; hall: boolean }[] = [];
  const stand = (colors: AvatarColors, seed: number, x: number, y: number, z: number, h: number, near = 34, hall = false) => { const person = makePerson(colors, seed); scene.add(person.group); keep(person); people.push({ person, x, y, z, h, near, hall }); };
  const KEEP_AT = [[-0.8, 0.42, 0.5], [0.5, 0.36, 0.5], [0.3, 0.36, 0.5]] as const;
  const OPEN_X = [-0.8, 0.2, 0.3] as const;
  let kettle = new Vector3();
  let chimney = new Vector3();
  SHOPS.forEach((s, i) => {
    t.at(s.x, 0, s.z, s.ry);
    if (i === 0) { cocoaHouse(t, lamps); chimney = t.world(1.5, 5.8, -0.9); for (const x of [-1.9, -1.15, -0.4]) { const q = t.world(x, 1.3, 1.7); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.16, rise: 0.5, spread: 0.05 }); } } else if (i === 1) { cookieOven(t, lamps, fire); const q = t.world(-1.15, 3.9, -0.45); spots.push({ x: q.x, y: q.y, z: q.z, size: 0.5, rise: 1.7 }); } else { potionShop(t, lamps); kettle = t.world(KETTLE.x, 0.98, KETTLE.z); spots.push({ x: kettle.x, y: kettle.y + 0.1, z: kettle.z, size: 0.42, rise: 1.2, spread: 0.2 }); }
    const [kx, ky, kz] = KEEP_AT[i]!;
    const p = t.world(kx, ky, kz);
    stand(KEEPERS[i]!, 60 + i, p.x, p.y, p.z, Math.PI - s.ry);
    const f = t.world(OPEN_X[i]!, 0, 2.7);
    const b = t.world(OPEN_X[i]!, 0, 1.9);
    shops.push({ shop: i, x: f.x, z: f.z, r: Math.max(3, nearest(f.x, f.z).dist + 0.8), badge: { x: b.x, z: b.z }, up: 3.75 });
    for (const dx of [-1.9, -0.7, 0.7, 1.9]) { const q = t.world(dx, 0, 0.9); solid.push({ x: q.x, z: q.z, r: 1.05 }); }
  });
  {
    const q = t.at(TENT.x, 0, TENT.z, TENT.ry);
    tent(t, lamps);
    const p = q.world(0, 0, -0.15);
    stand({ hair: '#cfd4e6', hairLight: '#eef0f8', shirt: '#5a3a92', shirtShade: '#43287a', body: 1 }, 71, p.x, 0, p.z, Math.PI - TENT.ry);
    solid.push({ x: TENT.x, z: TENT.z, r: 2.2 });
  }
  const ballAt = t.at(TENT.x, 0, TENT.z, TENT.ry).world(0, 1.04, 0.75);

  // ═══ 廣場、大樹、星象儀、大書堆 ═══
  portalStage(t);
  const crowns = starTree(t, TREE.x, topAt(MAIN, TREE.x, TREE.z), TREE.z, r);
  solid.push({ x: TREE.x, z: TREE.z, r: 1.6 });
  orreryBase(t);
  solid.push({ x: ORRERY.x, z: ORRERY.z, r: 1.3 });
  t.at(STACK.x, topAt(MAIN, STACK.x, STACK.z), STACK.z, 0.55);
  giantBooks(t);
  solid.push({ x: STACK.x, z: STACK.z, r: 2 });
  t.at(DAIS.x, 0, DAIS.z);
  flyingDais(t);
  solid.push({ x: DAIS.x, z: DAIS.z, r: DAIS.r });
  t.at(5.7, 0, 26, 0.1);
  signpost(t);
  solid.push({ x: 5.7, z: 26, r: 0.35 });
  // 傳送陣後面的石欄杆
  balustrade(t, Array.from({ length: 13 }, (_, i): [number, number] => { const q = rimAt(MAIN, 1.571 + (i / 12 - 0.5) * 1.15, 0.925); return [q.x, q.z]; }), 0);

  // ═══ 露台、吊橋 ═══
  deck(t);
  t.at(-6.2, DECK.y, -43.1, 0.12);
  telescope(t);
  solid.push({ x: -6.2, z: -43.1, r: 0.5 });
  bridge(t, span.wood, span.rope);

  // ═══ 水晶路燈：沿著路，都在走得到的範圍外面；坐著看出去的前面不放 ═══
  const pools: [number, number, number, number, string][] = [];
  const posts: [number, number, number, string][] = [];
  for (const [s, side, hue] of [[7.5, -1, CYAN], [7.5, 1, VIOLET], [17.4, -1, VIOLET], [17.4, 1, CYAN], [28.2, -1, CYAN], [27.4, 1, VIOLET], [33.4, 1, CYAN], [43.6, -1, VIOLET]] as const) { const q = toWorld(s, side * (halfWidth(s) + 0.4)); posts.push([q.x, 0, q.z, hue]); }
  posts.push([-7.1, DECK.y, -28.4, CYAN], [11.5, DECK.y, -28.4, VIOLET], [-7.1, DECK.y, -36.4, VIOLET], [11.4, DECK.y, -34.6, CYAN], [28.4, topAt(ISLET, 28.4, -56.8), -56.8, CYAN]);
  for (const [x, y, z, hue] of posts) { t.at(x, y, z); crystalLamp(t, lamps, hue); solid.push({ x, z, r: 0.25 }); pools.push([x, y + 0.06, z, 5.4, hue]); }

  // ═══ 草、花、發光的灌木、水晶、邊邊的小樹 ═══
  const busyAt: readonly (readonly [number, number, number])[] = [
    ...SHOPS.map((s) => [s.x, s.z, 3.6] as const), [TENT.x, TENT.z, 2.7], [TREE.x, TREE.z, 1.6], [POND.x, POND.z, 0], [ORRERY.x, ORRERY.z, 5.3], [STACK.x, STACK.z, 2.5], [DAIS.x, DAIS.z, 2.2], [TOWER.x, TOWER.z, 12.6], [-9.7, -7.1, 2.8], [9.7, -7.1, 2.8], [-6.7, 8.4, 1.6], [5.7, 26, 0.7], [33.5, -55.7, 1.6], ...posts.map(([x, , z]) => [x, z, 0.6] as const),
  ];
  const busy = (x: number, z: number) => onDeck(x, z) || Math.hypot((x - POND.x) / (POND.rx + 0.5), (z - POND.z) / (POND.rz + 0.5)) < 1 || busyAt.some(([a, b, q]) => Math.hypot(a - x, b - z) < q);
  meadow(t, MAIN, mobile ? 1500 : 2700, busy, r);
  meadow(t, ISLET, mobile ? 160 : 260, busy, r);
  // 樹：銀紫色的樹幹、藍綠色的葉子
  const smallTree = (i: Isle, x: number, z: number, h: number) => {
    const y = topAt(i, x, z);
    t.at(x, y, z);
    const lean = (r() - 0.5) * 0.5;
    t.bark.tube((k) => [Math.sin(k * 2) * lean * 0.5, -0.2 + k * h * 0.66, k * lean * 0.6], (k) => h * 0.045 * (1.3 - k * 0.75), '#8a7298', 6, 7);
    for (const [dx, dy, dz, q] of [[0, 0.78, 0, 0.3], [-0.2, 0.62, 0.1, 0.22], [0.2, 0.66, -0.08, 0.23], [0.04, 0.95, 0.06, 0.18]] as const) blob(t.leaf, { x: x + (dx + lean * 0.12) * h, y: y + dy * h, z: z + (dz + lean * 0.14) * h, rx: q * h, ry: q * h * 0.72, n: mobile ? 20 : 30, size: 0.2 * h + 0.24, tones: ['#ffffff', '#e4fbf8', '#d2f0f4', '#fff0fa'] }, r, 0.6);
  };
  for (const [x, z, h] of [[-14.6, 38.6, 5], [14.4, 38.8, 4.4], [-16.6, 30.2, 5.6], [17, 28.4, 5.2], [-18, 21, 4.6], [18.6, 15.6, 5.4], [20.4, 6.4, 4.2], [-20.6, 4, 4.8], [19, -4.4, 5], [-19.4, -8.4, 5.4], [18.2, -17.6, 5.6], [-18, -20.6, 5], [-13.8, -30.2, 4.4], [16.6, -29.6, 4], [13.8, 22.8, 3.8], [-9.4, 42.2, 3.6]] as const) smallTree(MAIN, x, z, h);
  smallTree(ISLET, 36, -50.4, 3.4);
  smallTree(ISLET, 28.6, -58, 3);
  smallTree(ISLET, 34.6, -48.8, 2.4);
  // 灌木和水晶：沿著鋪石頭的邊、散在草地上
  const lone: [number, number][] = [];
  const free = (x: number, z: number, gap: number) => pavedAt(x, z) < 0.02 && !busy(x, z) && rimOf(MAIN, x, z) < 0.93 && lone.every(([a, b]) => Math.hypot(a - x, b - z) > gap) && nearest(x, z).dist > halfWidth(nearest(x, z).s) + 0.4;
  for (let k = 0, n = 0; k < 900 && n < (mobile ? 44 : 64); k += 1) {
    const q = rimAt(MAIN, r() * 6.283, 0.2 + Math.sqrt(r()) * 0.72);
    // 石椅前面只放矮的
    if (!free(q.x, q.z, 2.1) || (q.x > -7 && q.x < 2 && q.z < 8.4 && q.z > -2)) continue;
    lone.push([q.x, q.z]);
    const y = topAt(MAIN, q.x, q.z);
    if (n % 3 === 0) { const pink = r() < 0.42; crystals(t, q.x, y, q.z, 0.8 + r() * 0.75, pink, r); pools.push([q.x, y + 0.07, q.z, 3.4, pink ? '#ff9ad8' : '#8ae6ff']); } else glowBush(t, r, q.x, y - 0.05, q.z, 0.75 + r() * 0.55);
    n += 1;
  }
  for (const [x, z, k, pink] of [[36.2, -55.2, 0.9, false], [30.4, -49, 0.7, true], [27.6, -53.4, 0.6, false]] as const) { const y = topAt(ISLET, x, z); crystals(t, x, y, z, k, pink, r); pools.push([x, y + 0.07, z, 3, pink ? '#ff9ad8' : '#8ae6ff']); }
  glowBush(t, r, 35.2, topAt(ISLET, 35.2, -58), -58, 0.8);

  // ═══ 材質 ═══
  const rockMat = lambert(cliffTexture(), { emissive: new Color('#2a1c3c') });
  const wood = keep(woodTexture());
  const planks = keep(plankTexture());
  const stone = keep(ashlarTexture());
  const scales = keep(scaleTexture());
  const wall = keep(bookWallTexture());
  const rails = keep(railTexture());
  const signs = keep(signTexture());
  // 自己會亮的東西：顏色乘上亮度
  const glows: { value: number }[] = [];
  const glowing = <T extends MeshLambertMaterial>(m: T, k: { value: number }, key: string): T => { const old = m.onBeforeCompile.bind(m); m.onBeforeCompile = (sh, x) => { old(sh, x); sh.uniforms.uGlow = k; sh.fragmentShader = `uniform float uGlow;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;'); }; m.customProgramCacheKey = () => `magic-glow-${key}`; glows.push(k); return m; };
  const gem = { value: 0.4 };
  const crystalMat = glowing(building(null), gem, 'gem');
  const shelfGlow = { value: 0.2 };
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs, alphaTest: 0.5 });
  const windows = keep(new MeshBasicMaterial({ vertexColors: true }));
  const lay = (f: Form, m: Material, cast = true, receive = true) => (f.empty ? null : add(f.build(), m, cast, receive));
  lay(t.wood, building(wood));
  lay(t.plank, building(planks));
  lay(t.stone, building(stone));
  lay(t.roof, building(scales));
  lay(t.plain, building(null));
  lay(t.rock, rockMat, false, false);
  lay(t.bark, thin(lambert(cliffTexture()), 'magic-bark'));
  lay(t.lamp, kit.lampMat, false, false);
  lay(t.warm, windows, false, false);
  lay(t.crystal, crystalMat, false, false);
  lay(t.sign, signMat, false);
  const leafMat = leafy(starLeafTexture(), 0.032);
  const bushMat = leafy(bushTexture(), 0.0255);
  const flowerMat = leafy(flowerTexture(), 0.0265);
  for (const m of [leafMat, bushMat, flowerMat]) m.emissiveMap = m.map;
  const green = (g: Geo, m: Material, cast: boolean) => { if (!g.empty) add(g.build(), m, cast); };
  green(t.leaf, leafMat, true);
  green(t.bush, bushMat, false);
  green(t.flower, flowerMat, false);
  green(t.grass, leafy(bladeTexture(), 0.0285), false);

  // 書塔上半：人在裡面的時候不畫，但是影子要在
  const upMats: Material[] = [];
  const upMeshes: Mesh[] = [];
  const upper = (f: Form, m: Material, cast = true) => { if (f.empty) return; upMats.push(m); const x = add(f.build(), m, cast, cast); x.userData.ghost = true; upMeshes.push(x); };
  upper(up.stone, lambert(stone));
  upper(up.roof, lambert(scales));
  upper(up.plain, keep(new MeshLambertMaterial({ vertexColors: true })));
  upper(up.books, glowing(lambert(wall), shelfGlow, 'shelf'));
  const upLit = keep(new MeshBasicMaterial({ vertexColors: true }));
  upper(up.warm, upLit, false);
  const roseMat = keep(new MeshBasicMaterial({ map: roseTexture(), vertexColors: true }));
  upper(rose, roseMat, false);

  // 書塔的影子：牆只有朝外的一面，陽光和月光會從背面漏進大廳，另外放一層只投影子、看不到的殼（南北的門留著）
  {
    const shell = new Form();
    for (const a of [0.2, Math.PI + 0.2]) shell.lathe(TOWER.x, TOWER.z, [[10.6, 0.4], [10.6, 5.2]], 40, '#000000', { a0: a, a1: a + Math.PI - 0.4 });
    shell.lathe(TOWER.x, TOWER.z, [[10.6, 5.2], [10.6, 7.1], [9.7, 7.3], [9.7, 12.1], [8.7, 12.3], [8.7, 16.6], [7.6, 16.8], [7.6, 20.3], [6.4, 20.5], [6.4, 23.6], [0.1, 32]], 48, '#000000');
    const m = add(shell.build(), keep(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide })), true, false);
    m.userData.ghost = true;
  }
  // 塔裡面：暖暖的光從底下照上去，越上面越淡、最後融進光裡（看不到頂）
  const warmth = { value: 0.5 };
  const haze = { value: new Color() };
  const inside = <T extends MeshLambertMaterial>(m: T, key: string): T => {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uWarm: warmth, uHaze: haze });
      sh.vertexShader = `varying float vWy;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWy = position.y;');
      sh.fragmentShader = `uniform float uWarm; uniform vec3 uHaze; varying float vWy;\n${sh.fragmentShader}`
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.12, .92, .74) * uWarm * (1. + .35 * smoothstep(4., 14., vWy));')
        // 月光、夕陽照不進塔裡
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directDiffuse *= 1. - smoothstep(6., 11., vWy);')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, pow(smoothstep(9., 62., vWy), .8) * .97);');
    };
    m.customProgramCacheKey = () => `magic-in-${key}`;
    return m;
  };
  const farMeshes: Mesh[] = [];
  const inMat = { wood: inside(lambert(wood), 'm'), plain: inside(keep(new MeshLambertMaterial({ vertexColors: true })), 'p'), books: inside(lambert(wall), 'm'), rail: inside(lambert(rails, { alphaTest: 0.5, side: DoubleSide }), 'r') };
  const starLamp = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  for (const b of [low, far]) {
    const put = (f: Form, m: Material, receive = true) => { if (f.empty) return; const x = add(f.build(), m, false, receive); if (b === far) { x.userData.ghost = true; farMeshes.push(x); } };
    put(b.wood, inMat.wood);
    put(b.plain, inMat.plain);
    put(b.books, inMat.books);
    put(b.rail, inMat.rail);
    put(b.lamp, starLamp, false);
  }
  const floorMat = lambert(hallFloorTexture(), { vertexColors: false });
  const disc = (R: number, m: Material, x: number, y: number, z: number) => { const g = new CircleGeometry(R, 72).rotateX(-Math.PI / 2).translate(x, y, z); const mesh = add(g, m, false); return mesh; };
  disc(9.6, floorMat, TOWER.x, TOWER.floor + 0.004, TOWER.z);
  const starsMat = lambert(constellationTexture(), { vertexColors: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  starsMat.emissiveMap = starsMat.map;
  disc(ORRERY.r, starsMat, ORRERY.x, 0.03, ORRERY.z);
  // 塔頂那團光
  const topMat = keep(new MeshBasicMaterial({ color: '#ffffff', fog: false }));
  { const m = add(new CircleGeometry(9.6, 48).rotateX(Math.PI / 2).translate(TOWER.x, 65.5, TOWER.z), topMat, false, false); m.userData.ghost = true; farMeshes.push(m); }
  // 從上面灑下來的光：看得到斜邊就不像光了，邊邊淡掉
  const coneMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime: time, uColor: { value: new Color() } },
    vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uTime; varying vec3 vN, vV; varying float vY; void main(){ float d = length(vV); float k = pow(abs(dot(normalize(vN), vV / d)), 2.4); gl_FragColor = vec4(uColor * k * smoothstep(5., 22., vY) * (1. - smoothstep(46., 64., vY)) * smoothstep(3., 12., d) * (.9 + .1 * sin(uTime * .4 + vY * .2)), 1.); }',
  }));
  { const m = add(new CylinderGeometry(4.6, 2.6, 60, 40, 1, true).translate(TOWER.x, 34, TOWER.z), coneMat, false, false); m.userData.ghost = true; farMeshes.push(m); }

  // 吊橋：跟著同一個算法晃
  const uK = { value: swing.k };
  const [bx, bz] = [(BRIDGE.b.x - BRIDGE.a.x) / BRIDGE.len, (BRIDGE.b.z - BRIDGE.a.z) / BRIDGE.len];
  const sway = (m: MeshLambertMaterial, key: string) => thin(m, key, (sh) => {
    Object.assign(sh.uniforms, { uTime: time, uK });
    sh.vertexShader = `uniform float uTime, uK;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float bu = clamp(dot(position.xz - vec2(${BRIDGE.a.x.toFixed(2)}, ${BRIDGE.a.z.toFixed(2)}), vec2(${bx.toFixed(5)}, ${bz.toFixed(5)})) / ${BRIDGE.len.toFixed(3)}, 0., 1.); ${SWAY} }`);
  });
  lay(span.wood, sway(lambert(wood), 'magic-planks'));
  { const m = lay(span.rope, sway(keep(new MeshLambertMaterial({ vertexColors: true })), 'magic-ropes')); if (m) m.userData.ghost = true; }

  // 池塘：映著星星
  const tint = { value: new Color() };
  const pondMat = keep(new ShaderMaterial({
    fog: false, uniforms: { uTime: time, uTint: tint },
    vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE} uniform float uTime; uniform vec3 uTint; varying vec3 vW; void main(){ vec2 p = floor(vW.xz * 14.) / 14.; vec3 v = normalize(cameraPosition - vW);
      float n = vn(p * 2.2 + vec2(uTime * .22, -uTime * .3)) * .6 + vn(p * 5. - vec2(uTime * .4, uTime * .2)) * .4; vec3 c = mix(vec3(.12, .16, .44), vec3(.62, .56, .86), pow(1. - max(v.y, 0.), 2.) * .8 + .12); c += step(.7, n) * vec3(.16, .22, .26);
      float s = hash(floor(vW.xz * 7.)); c += step(.965, s) * (.5 + .5 * sin(uTime * 1.6 + s * 900.)) * vec3(.9, .95, 1.1); gl_FragColor = vec4(c * uTint, 1.); }`,
  }));
  {
    const g = new CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(POND.rx, 1, POND.rz).translate(POND.x, topAt(MAIN, POND.x, POND.z) + 0.05, POND.z);
    add(g, pondMat, false, false);
    const rim = new Form(0.25);
    for (let k = 0; k < 26; k += 1) { const a = (k / 26) * 6.283; const q = 0.2 + r() * 0.14; rim.ball([POND.x + Math.cos(a) * (POND.rx + 0.08), topAt(MAIN, POND.x, POND.z) + 0.03, POND.z + Math.sin(a) * (POND.rz + 0.08)], [q * 1.35, q * 0.72, q * 1.1], k % 3 ? '#bab2cc' : '#9d92bc', 7); }
    for (let k = 0; k < 7; k += 1) { const a = k * 2.4; const d = 0.35 + (k % 3) * 0.2; const [x, y, z] = [POND.x + Math.cos(a) * POND.rx * d, topAt(MAIN, POND.x, POND.z) + 0.07, POND.z + Math.sin(a) * POND.rz * d]; rim.disc(x, y, z, 0.3, 12, '#4c9c80'); if (k % 2) for (let j = 0; j < 6; j += 1) rim.ball([x + Math.cos(j * 1.05) * 0.08, y + 0.07, z + Math.sin(j * 1.05) * 0.08], [0.05, 0.08, 0.05], '#ffd2ec', 6); }
    lay(rim, building(stone));
  }

  // ═══ 會動的東西 ═══
  const flame = keep(new MeshBasicMaterial({ color: '#ffb040' }));
  lay(fire, flame, false, false);
  const metal = glowing(keep(new MeshLambertMaterial({ vertexColors: true })), { value: 0.14 }, 'metal');
  const moving = (g: BufferGeometry, m: Material, to: Object3D) => { const x = new Mesh(keep(g), m); Object.assign(x.userData, { moves: true, ghost: true }); to.add(x); return x; };
  // 傳送陣：兩層反著轉
  const ringMat = (tex: Texture) => keep(new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const rings = [ringMat(portalTexture(false)), ringMat(portalTexture(true))].map((m, i) => { const x = moving(new PlaneGeometry(PORTAL.r * 2, PORTAL.r * 2).rotateX(-Math.PI / 2), m, scene); x.position.set(PORTAL.x, 0.045 + i * 0.012, PORTAL.z); return x; });
  const pillarLight = keep(new ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime: time, uK: { value: 0.3 } }, vertexShader: PLAIN_VS, fragmentShader: 'uniform float uTime, uK; varying vec2 vUv; void main(){ float bar = .55 + .45 * sin(vUv.x * 75.4 + uTime * .7); gl_FragColor = vec4(mix(vec3(.45, .85, 1.), vec3(.75, .6, 1.), vUv.y) * pow(max(0., 1. - vUv.y), 2.2) * bar * uK, 1.); }' }));
  { const x = moving(new CylinderGeometry(PORTAL.r * 0.98, PORTAL.r * 0.96, 1.7, 48, 1, true).translate(0, 0.87, 0), pillarLight, scene); x.position.set(PORTAL.x, 0.03, PORTAL.z); }
  // 浮著的水晶：傳送陣的四根石柱上、大書塔的塔尖
  const gemGeo = new Form();
  gemGeo.lathe(0, 0, [[0, -0.42], [0.25, 0.08], [0, 0.58]], 6, (j) => (j ? '#e4f8ff' : CYAN), { flat: true });
  const gems = new InstancedMesh(keep(gemGeo.build()), crystalMat, PILLARS.length + 1);
  Object.assign(gems.userData, { moves: true, ghost: true });
  gems.frustumCulled = false;
  scene.add(gems);
  keep(gems);
  // 星象儀
  const ORBITS = [{ R: 1.15, v: 1.1, tilt: 0.28, p: 0, q: 0.2, c: '#7ad0ff' }, { R: 1.8, v: 0.7, tilt: -0.2, p: 2, q: 0.27, c: '#ff9a7a' }, { R: 2.5, v: 0.42, tilt: 0.14, p: 4, q: 0.34, c: '#c9a8f7' }];
  const orbits = ORBITS.map((o, i) => {
    const g = new Group();
    const f = new Form();
    f.ring(0, 0, 0, o.R, 0.045, GOLD.light, 56, 6);
    f.ball([o.R, 0, 0], o.q, o.c, 16);
    if (i === 2) f.ring(o.R, 0, 0, o.q * 1.55, 0.035, GOLD.hi, 24, 5);
    if (i === 1) f.ball([-o.R, 0, 0], 0.1, '#f4f0e6', 10);
    moving(f.build(), metal, g);
    g.position.set(ORRERY.x, SUN_Y, ORRERY.z);
    g.rotation.order = 'ZYX';
    scene.add(g);
    return g;
  });
  const sunMat = keep(new MeshBasicMaterial({ color: '#ffd36a' }));
  { const x = moving(new SphereGeometry(0.42, 18, 12), sunMat, scene); x.position.set(ORRERY.x, SUN_Y, ORRERY.z); }
  lamps.push({ x: ORRERY.x, y: SUN_Y, z: ORRERY.z, r: 1.5 });
  pools.push([ORRERY.x, 0.06, ORRERY.z, 8, '#ffc870']);
  // 水晶球
  const orbMat = keep(new MeshBasicMaterial({ color: '#c9b4ff' }));
  { const x = moving(new SphereGeometry(0.21, 18, 12), orbMat, scene); x.position.copy(ballAt); }
  // 魔藥鍋的湯：顏色慢慢換
  const brewMat = keep(new MeshBasicMaterial({ color: '#7aff9a' }));
  { const x = moving(new CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), brewMat, scene); x.position.copy(kettle); }

  // 光點：傳送陣往上飄的、煙囪冒的星星、鍋子的泡泡、大樹下飄落的
  const MOTES = { portal: mobile ? 14 : 26, star: 6, bubble: 9, tree: mobile ? 14 : 28 };
  const moteMat = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const motes = new InstancedMesh(keep(new OctahedronGeometry(1, 0)), moteMat, MOTES.portal + MOTES.star + MOTES.bubble + MOTES.tree);
  Object.assign(motes.userData, { moves: true, ghost: true });
  motes.frustumCulled = false;
  scene.add(motes);
  keep(motes);
  const [cA, cB] = [new Color(), new Color()];
  const brew = (now: number, o: Color) => { const k = (now * 0.12) % POTION_TONES.length; const i = Math.floor(k); return o.set(POTION_TONES[i]!).lerp(cB.set(POTION_TONES[(i + 1) % POTION_TONES.length]!), smooth(0.6, 1, k - i)); };
  const frac = (v: number) => v - Math.floor(v);
  let bright = 1;
  const sparkle = (now: number) => {
    let n = 0;
    const put = (x: number, y: number, z: number, k: number, c: Color) => { dummy.position.set(x, y, z); dummy.rotation.set(0, now * 1.3 + n, 0); dummy.scale.set(k, k * 1.35, k); dummy.updateMatrix(); motes.setMatrixAt(n, dummy.matrix); motes.setColorAt(n, c.multiplyScalar(bright)); n += 1; };
    for (let i = 0; i < MOTES.portal; i += 1) { const u = frac(now * (0.1 + (i % 5) * 0.016) + i * 0.381); const a = i * 2.4 + now * 0.25; const d = 0.7 + ((i * 37) % 23) / 10; put(PORTAL.x + Math.cos(a) * d, 0.1 + u * 3, PORTAL.z + Math.sin(a) * d, 0.055 * Math.sin(u * Math.PI), cA.set(i % 3 ? CYAN : '#d8b8ff')); }
    for (let i = 0; i < MOTES.star; i += 1) { const u = frac(now * 0.16 + i / MOTES.star); put(chimney.x + Math.sin(u * 5 + i) * 0.3 * u, chimney.y + u * 2.6, chimney.z + u * 0.4, 0.13 * Math.sin(u * Math.PI), cA.set(i % 2 ? '#ffe08a' : '#fff6d8')); }
    for (let i = 0; i < MOTES.bubble; i += 1) { const u = frac(now * (0.3 + (i % 3) * 0.05) + i * 0.29); const a = i * 2.1; put(kettle.x + Math.cos(a) * 0.3 * (1 + u * 0.5), kettle.y + u * u * 1.5, kettle.z + Math.sin(a) * 0.3 * (1 + u * 0.5), 0.075 * Math.min(1, u * 5) * (1 - u ** 4), brew(now + i, cA)); }
    for (let i = 0; i < MOTES.tree; i += 1) { const c = crowns[i % crowns.length]!; const u = frac(now * (0.045 + (i % 4) * 0.008) + i * 0.618); const a = i * 1.9; const d = c.r * (0.3 + ((i * 13) % 7) / 9); put(c.x + Math.cos(a + u) * d, c.y - 1 - u * (c.y - 0.8), c.z + Math.sin(a + u) * d, 0.05 * Math.sin(u * Math.PI), cA.set(i % 3 ? '#9ff0e0' : '#ffd6f2')); }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
  };

  // ── 會飛的書：塔裡一大群往上盤旋、塔外一小群繞著塔 ──
  const SWARM = mobile ? 72 : 120;
  const swarm = Array.from({ length: SWARM }, (_, i) => { const h = (i + 0.5) / SWARM; return { d: 3 + r() * 4.5, y: 4.6 + 40 * h ** 1.5, v: (r() < 0.8 ? 1 : -1) * (0.7 + r() * 0.8), p: r() * 6.283, k: 0.55 + r() * 0.45 + h * 0.5 }; });
  const orbitPose = (o: Object3D, now: number, q: { d: number; y: number; v: number; p: number; k: number }, wave: number) => {
    const a = q.p + (now * q.v) / q.d;
    const d = q.d + Math.sin(now * 0.3 + q.p * 3) * 0.4;
    o.position.set(TOWER.x + Math.sin(a) * d, q.y + Math.sin(now * 0.55 + q.p * 5) * wave, TOWER.z + Math.cos(a) * d);
    const s = Math.sign(q.v);
    o.rotation.set(-0.12 * Math.cos(now * 0.55 + q.p * 5), Math.atan2(Math.cos(a) * s, -Math.sin(a) * s), 0.22 * s, 'YXZ');
    o.scale.setScalar(q.k);
  };
  // 太靠近鏡頭的縮小（從高空看的時候才不會一大片擋在眼前）
  const eye = new Vector3();
  const flock = flyingBooks(kit, SWARM, (i, now, o) => { orbitPose(o, now, swarm[i]!, 0.55); o.scale.multiplyScalar(Math.max(0.001, smooth(2.4, 5, o.position.distanceTo(eye)))); }, { glow: 0.42 });
  const outer = Array.from({ length: 16 }, (_, i) => ({ d: 13.4 + r() * 3.4, y: 9 + r() * 20, v: 1.7 + r() * 0.9, p: i * 0.393 + r() * 0.3, k: 0.95 + r() * 0.35 }));
  const roam = flyingBooks(kit, outer.length, (i, now, o) => orbitPose(o, now, outer[i]!, 1), { glow: 0.3, seed: 31 });

  // ── 坐會飛的大書 ──
  const BIG = 3.1;
  const trip = { d: 0, v: 0, hold: 0, aboard: false, at: -1 };
  let lastDrive = 0;
  const book = new Object3D();
  const [here, back, ahead] = [new Vector3(), new Vector3(), new Vector3()];
  const poseBook = (now: number) => {
    const u = trip.d / LOOP_LEN;
    LOOP.getPointAt(Math.min(1, u), here);
    // 停著的時候朝第一段路，飛的時候朝前進的方向、轉彎往裡面側一點
    LOOP.getPointAt(Math.max(0.0005, Math.min(0.9995, u - 1.4 / LOOP_LEN)), back);
    LOOP.getPointAt(Math.max(0.003, Math.min(0.9999, u + 1.8 / LOOP_LEN)), ahead);
    if (u < 0.002) back.copy(here);
    const home = Math.min(1, Math.min(trip.d, LOOP_LEN - trip.d) / 9);
    const [dx, dy, dz] = [ahead.x - back.x, ahead.y - back.y, ahead.z - back.z];
    const heading = Math.atan2(dx, -dz);
    const far2 = LOOP.getPointAt((u + 7 / LOOP_LEN) % 1, ahead);
    const bend = Math.atan2(Math.sin(Math.atan2(far2.x - here.x, -(far2.z - here.z)) - heading), Math.cos(Math.atan2(far2.x - here.x, -(far2.z - here.z)) - heading));
    book.position.copy(here).y += Math.sin(now * 1.4) * 0.05;
    book.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.55 * home, Math.PI - heading, Math.max(-0.3, Math.min(0.3, bend * 0.45)) * home, 'YXZ');
    book.scale.setScalar(BIG);
    book.updateMatrix();
    return heading;
  };
  const drive = (now: number) => {
    const dt = lastDrive ? Math.min(0.05, Math.max(0, now - lastDrive)) : 0;
    lastDrive = trip.at = now;
    if (!trip.aboard) { trip.d = trip.v = 0; return; }
    if (trip.hold > 0) { trip.hold -= dt; trip.v = 0; return; }
    if (trip.d >= LOOP_LEN - 0.05) trip.d = 0;
    const left = LOOP_LEN - trip.d;
    trip.v = Math.min(trip.v + 1.2 * dt, 6.6, Math.sqrt(2 * 0.9 * left) + 0.05);
    trip.d = Math.min(LOOP_LEN, trip.d + trip.v * dt);
    if (left < 0.08) { trip.d = LOOP_LEN; trip.hold = 7; }
  };
  const saddle = new Form();
  saddle.box(0, 0.03, 0, 0.24, 0.045, 0.2, { color: '#8a3d6a', top: '#b05a88' });
  for (const s of [-1, 1]) for (const z of [-1, 1]) saddle.ball([s * 0.12, 0.03, z * 0.1], 0.016, GOLD.light, 6);
  const big = flyingBooks(kit, 1, (_, now, o) => { poseBook(now); o.position.copy(book.position); o.rotation.copy(book.rotation); o.scale.copy(book.scale); }, { flap: 0.1, rest: 0.17, speed: 2, glow: 0.3, covers: ['#4a3f9a'], seed: 5 });
  const cushion = moving(saddle.build(), metal, scene);
  cushion.matrixAutoUpdate = false;
  const seatV = new Vector3();
  const ride: Ride = {
    emoji: '📖',
    title: { 'zh-TW': '坐會飛的大書繞書塔', 'en-US': 'Ride the flying book' },
    board: { x: 4.1, z: -1.5, r: 4.9, up: 2.4 },
    ready: () => true,
    seat(now) {
      if (!trip.aboard) { trip.aboard = true; trip.hold = 1.6; trip.d = 0; }
      if (trip.at !== now) drive(now);
      const heading = poseBook(now);
      seatV.set(0, 0.055, -0.02).applyMatrix4(book.matrix);
      return { x: seatV.x, y: seatV.y, z: seatV.z, heading };
    },
    view: { dist: 5.4, up: 2, aim: 1.15, yaw: -0.5 },
  };

  // ── 塔裡看書的人、露台看望遠鏡的人（都不在座位正前方）──
  stand(lookColors(1, 5, { body: 1, acc: 3 }), 31, TOWER.x + Math.sin(1.95) * 8, TOWER.floor, TOWER.z + Math.cos(1.95) * 8, Math.PI - 1.95, 26, true);
  stand(lookColors(3, 2, { body: 0, acc: 2 }), 37, TOWER.x + Math.sin(0.62) * 8.1, TOWER.floor, TOWER.z + Math.cos(0.62) * 8.1, Math.PI - 0.62, 26, true);
  stand(lookColors(2, 4, { body: 1, acc: 0 }), 43, TOWER.x + Math.sin(4.42) * 8, TOWER.floor, TOWER.z + Math.cos(4.42) * 8, Math.PI - 4.42, 26, true);
  stand(lookColors(0, 3, { body: 0, acc: 5 }), 47, -6.15, DECK.y, -42.35, 0.05, 34);

  // ═══ 天空：月亮、極光、流星 ═══
  const air = airUniforms(kit);
  dawnSky(kit, air);
  const moonMat = keep(new MeshBasicMaterial({ map: moonTexture(), transparent: true, alphaTest: 0.4, depthWrite: false, fog: false }));
  const moon = moving(new PlaneGeometry(1, 1), moonMat, scene);
  moon.renderOrder = -8;
  moon.frustumCulled = false;
  moon.scale.setScalar(420 * 0.178);
  const aurora = { value: 1 };
  const auroraMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: BackSide, blending: AdditiveBlending, uniforms: { uTime: time, uA: aurora },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE} uniform float uTime, uA; varying vec3 vP;
      vec3 veil(float a, float y, float p, float base){
        float line = base + .055 * sin(a * 3.1 + uTime * .07 + p) + .035 * sin(a * 7.3 - uTime * .05 + p * 2.) + .05 * vn(vec2(a * 2. + p, uTime * .04));
        float h = y - line; float ray = .35 + .65 * vn(vec2(a * 34. + p * 9. + uTime * .16, uTime * .12)) * (.6 + .7 * vn(vec2(a * 9. - uTime * .06, p)));
        float body = smoothstep(-.012, .02, h) * exp(-max(h, 0.) * (5.5 + 5. * vn(vec2(a * 5. + uTime * .05, p + 4.))));
        return mix(vec3(.25, 1., .68), vec3(.62, .36, 1.), smoothstep(.02, .24, h)) * body * ray * smoothstep(.12, .5, vn(vec2(a * 1.6 + p * 3., uTime * .02 + p)) + .12); }
      void main(){ float a = floor(atan(vP.x, -vP.z) * 260.) / 260.; float y = floor(vP.y / 300. * 260.) / 260.; float side = smoothstep(2.35, 1.2, abs(a + .15));
        vec3 c = veil(a, y, 0., .24) + veil(a, y, 2.7, .42) * .7; gl_FragColor = vec4(c * side * uA, 1.); }`,
  }));
  const curtain = moving(new CylinderGeometry(300, 300, 260, 64, 1, true).translate(0, 150, 0), auroraMat, scene);
  curtain.renderOrder = -8.5;
  curtain.frustumCulled = false;
  const meteorMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: PLAIN_VS,
    fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float a = pow(max(0., vUv.x), 2.2) * max(0., 1. - abs(vUv.y * 2. - 1.)); gl_FragColor = vec4(vec3(1.5, 1.6, 2.) * a * uA, 1.); }',
  }));
  const meteor = moving(new PlaneGeometry(46, 0.9), meteorMat, scene);
  meteor.frustumCulled = false;

  // ═══ 雲海、霧、遠方的島、瀑布、天燈 ═══
  const sea = cloudSea(kit, air, { x: 4, z: -5, y: CLOUD_Y, yaw: 0, spread: Math.PI, reach: 520, puff: 27, lift: 14, speed: 1 });
  {
    const p = sea.mesh.geometry.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < p.count; i += 1) if (Math.hypot(p.getX(i) - 4, p.getZ(i) + 5) < 5.05) p.setXYZ(i, 4, p.getY(i), -5);
  }
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  const banks: Bank[] = [];
  for (const [i, n] of [[MAIN, mobile ? 10 : 18], [ISLET, 6]] as const) for (let k = 0; k < n; k += 1) { const q = rimAt(i, r() * 6.28, 0.95 + r() * 0.35); banks.push(bank(q.x, CLOUD_Y + 4 + r() * 3, q.z, 15 + r() * 12, 4.5 + r() * 3, 0.9)); }
  for (let k = 0; k < (mobile ? 9 : 18); k += 1) { const a = (k / (mobile ? 9 : 18)) * 6.28 + r() * 0.2; const d = 100 + r() * 190; banks.push(bank(Math.sin(a) * d, CLOUD_Y + 4 + r() * 4 + d * 0.014, -Math.cos(a) * d, d * (0.24 + r() * 0.2), d * 0.045 + 3, 0.8)); }
  const mist = mistBanks(kit, banks, { near: 10, drift: 4.5, order: -5 });
  const floating = <T extends Material>(m: T, key: string, k: number): T => { m.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.y += ${k.toFixed(2)} * sin(uTime * .3 + instanceMatrix[3].x);`); }; m.customProgramCacheKey = () => `magic-float-${key}`; return m; };
  const farMat = floating(keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#000000') })), 'far', 0.14);
  const farLit = floating(keep(new MeshBasicMaterial({ color: '#ffffff' })), 'lit', 0.14);
  // 近的幾座自己擺（有瀑布），遠的散在四周；露台正前方留給月亮
  const PLACED: [number, number, number, number, number, number][] = [[-52, 1, -62, 2.1, 0.6, 0], [58, 5, -20, 2.3, 2.2, 1], [-60, 8, 18, 2.4, 1.2, 2], [54, -2, 48, 2, 4, 0], [-44, -3, 66, 1.8, 5, 1], [44, 9, -104, 2.2, 3.1, 2], [-24, -4, -98, 1.7, 0.2, 1]];
  const FAR = PLACED.map((q) => q);
  for (let i = 0; i < 22; i += 1) { const a = (i / 22) * Math.PI * 2 + (r() - 0.5) * 0.16; const d = 130 + 40 * Math.max(0, Math.cos(a)) ** 3 + ((i * 7) % 9) * 21 + r() * 20; FAR.push([Math.sin(a) * d, -6 + r() * 14 + d * 0.035, -20 - Math.cos(a) * d, 1.2 + r() * 1.1 + d * 0.0045, r() * 6.28, i % 3]); }
  const spread = (geo: BufferGeometry, m: Material, list: readonly (readonly [number, number, number, number, number])[]) => {
    const mesh = new InstancedMesh(keep(geo), m, list.length);
    list.forEach(([x, y, z, s, a], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
    mesh.frustumCulled = false;
    mesh.userData.ghost = true;
    scene.add(mesh);
    keep(mesh);
    return mesh;
  };
  for (let k = 0; k < 3; k += 1) { const list = FAR.filter((q) => q[5] === k).map(([x, y, z, s, a]) => [x, y, z, s, a] as const); const { body, glow } = farIsle(k); spread(body.build(), farMat, list); if (!glow.empty) spread(glow.build(), farLit, list); }
  const falls: Fall[] = [0.24, 2.94, -0.42, -2.62].map((a, i) => ({ ...rimAt(MAIN, a, 0.99), y: -0.62, a: Math.atan2(Math.sin(a) * MAIN.rx, Math.cos(a) * MAIN.rz), w: 1.5 + (i % 2) * 0.7, h: 14 }));
  falls.push({ ...rimAt(ISLET, 2.7, 0.99), y: -0.3, a: 2.7, w: 1.2, h: 14 });
  for (const [x, y, z, s, , k] of PLACED.slice(0, 5)) { const a = Math.atan2(-z - 10, -x) + (k - 1) * 0.5; falls.push({ x: x + Math.cos(a) * 4.8 * s, y: y - 0.3, z: z + Math.sin(a) * 4.8 * s, a, w: 1.1 * s, h: y - CLOUD_Y }); }
  const fallMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, fog: false, uniforms: { uTime: time, uTint: tint },
    vertexShader: 'attribute vec3 color; varying vec2 vUv; varying float vH; void main(){ vUv = uv; vH = color.r * 30.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${NOISE} uniform float uTime; uniform vec3 uTint; varying vec2 vUv; varying float vH;
      void main(){ float layer = step(2.5, vUv.x); float x = vUv.x - layer * 3.; float y = vUv.y * vH; float n = vn(vec2(vUv.x * 9., y * .42 - uTime * 1.5)) * .55 + vn(vec2(vUv.x * 21., y * .9 - uTime * 2.6)) * .45;
        float cut = floor(n * 6.) / 6.; float rim = smoothstep(0., .22, x) * smoothstep(1., .78, x);
        float a = mix(.92, .3 + cut * .7, smoothstep(0., .5, vUv.y)) * rim * (1. - smoothstep(.5, 1., vUv.y));
        gl_FragColor = vec4(mix(vec3(.62, .72, .98), vec3(1.), .25 + cut) * uTint, a); }`,
  }));
  { const m = add(fallsGeo(falls), fallMat, false, false); m.renderOrder = -3; m.userData.ghost = true; }
  // 飄在島四周的星星燈
  const lanternGeo = new OctahedronGeometry(0.3, 0).scale(0.72, 1.25, 0.72);
  const lanternMat = floating(keep(new MeshBasicMaterial({ color: '#ffffff' })), 'lantern', 0.5);
  const lanterns: [number, number, number, number, number][] = [];
  for (let i = 0; i < (mobile ? 30 : 50); i += 1) { const a = r() * 6.283; const k = 0.92 + r() * 0.75; const q = rimAt(MAIN, a, k); const y = 3.2 + r() * 13; if (Math.hypot(q.x - TOWER.x, q.z - TOWER.z) < 21 || (q.z < -44 && Math.abs(q.x) < 14 && y < 9)) continue; lanterns.push([q.x, y, q.z, 0.8 + r() * 0.7, r() * 3]); }
  spread(lanternGeo, lanternMat, lanterns);

  // 地上的光暈
  for (const s of SHOPS) { const q = t.at(s.x, 0, s.z, s.ry).world(0, 0.06, 2.4); pools.push([q.x, q.y, q.z, 6, '#ffb060']); }
  pools.push([PORTAL.x, 0.05, PORTAL.z, 9, '#8ad8ff'], [TREE.x, 0.2, TREE.z, 11, '#7ae0d0'], [0, 0.54, -5, 7, '#ffb868'], [0, 0.54, -27.4, 6, '#ffb868'], [DAIS.x, 0.25, DAIS.z, 4.6, '#b8a0ff'], [BRIDGE.a.x - 0.5, DECK.y + 0.06, BRIDGE.a.z, 4, '#ffb060'], [BRIDGE.b.x + 0.4, ISLET.y + 0.12, BRIDGE.b.z - 0.4, 4, '#ffb060']);
  const poolMat = keep(new MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const pool = new InstancedMesh(flat, poolMat, pools.length);
  pools.forEach(([x, y, z, w, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, 1, w); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); pool.setColorAt(i, cA.set(c)); });
  pool.userData.ghost = true;
  scene.add(pool);
  keep(pool);
  const steamy = steam(kit, spots, 6, 22);

  let last = 0;
  let dark = false;
  // 換日夜的那一下要重算影子：書塔上半一定要在
  let shade = 0;
  const moonAt = (k: number) => { const yaw = 0.36 + (0.05 - 0.36) * k; const el = 0.37 + (0.185 - 0.37) * k; air.aSun.value.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)); };
  return {
    seats,
    shops,
    rides: [ride],
    setNight(v) {
      dark = v;
      shade = 3;
      setAir(air, v ? AIR_NIGHT : AIR_DAY);
      bright = v ? 1.7 : 1;
      gem.value = v ? 0.85 : 0.4;
      shelfGlow.value = v ? 1.05 : 0.14;
      warmth.value = v ? 0.5 : 0.56;
      haze.value.set(v ? '#ffc98a' : '#ffdcb0').multiplyScalar(v ? 0.62 : 0.8);
      topMat.color.copy(haze.value);
      coneMat.uniforms.uColor!.value.set(v ? '#ffb878' : '#ffd2a0').multiplyScalar(v ? 0.13 : 0.16);
      if (v) windows.color.setRGB(2.5, 1.9, 1.2); else windows.color.setRGB(1.05, 0.98, 0.9);
      upLit.color.copy(windows.color);
      roseMat.color.setScalar(v ? 1.7 : 0.95);
      if (v) starLamp.color.setRGB(2.6, 1.7, 0.85); else starLamp.color.setRGB(2.1, 1.6, 1.0);
      if (v) farLit.color.setRGB(3, 1.9, 0.8); else farLit.color.set('#ffd9a0');
      if (v) lanternMat.color.setRGB(2.8, 1.8, 0.85); else lanternMat.color.setRGB(1.3, 1.05, 0.72);
      farMat.emissive.set(v ? '#161c40' : '#1c1230');
      rockMat.emissive.set(v ? '#10122e' : '#2a1c3c');
      signMat.emissiveIntensity = v ? 0.5 : 0.12;
      leafMat.emissive.set(v ? '#5a7a80' : '#1c2422');
      bushMat.emissive.set(v ? '#56707a' : '#181c1c');
      flowerMat.emissive.set(v ? '#5a5a80' : '#141414');
      starsMat.emissive.set(v ? '#8a8ab0' : '#2c2c3c');
      if (v) sunMat.color.setRGB(3.2, 2.1, 0.75); else sunMat.color.setRGB(1.5, 1.15, 0.5);
      rings.forEach((m, i) => { const [a, b, c]: [number, number, number] = v ? (i ? [1.2, 0.9, 1.7] : [0.8, 1.5, 1.9]) : (i ? [0.75, 0.6, 1] : [0.55, 0.9, 1.1]); (m.material as MeshBasicMaterial).color.setRGB(a, b, c); });
      pillarLight.uniforms.uK!.value = v ? 0.5 : 0.28;
      if (v) tint.value.setRGB(0.5, 0.58, 0.95); else tint.value.setRGB(1, 0.9, 0.96);
      mist.set(v ? '#8a9cdc' : '#ffe2de', v ? '#38447e' : '#b694d0', v ? 0.3 : 0.44);
      if (v) moonMat.color.setRGB(1.08, 1.05, 0.98); else moonMat.color.setRGB(1.25, 1.16, 1.04);
      aurora.value = v ? 0.62 : 0.13;
      flock.glow.value = v ? 0.42 : 0.4;
      roam.glow.value = v ? 0.5 : 0.18;
      big.glow.value = v ? 0.4 : 0.16;
      steamy.material.color.set(v ? '#c8b8e0' : '#ffeef0');
      steamy.material.opacity = v ? 0.28 : 0.4;
      poolMat.opacity = v ? 0.34 : 0.1;
      meteor.visible = v;
    },
    update(now, me, camera, night) {
      const dt = last ? Math.min(0.05, Math.max(0, now - last)) : 0;
      last = now;
      if (trip.at !== now) { trip.aboard = false; drive(now); }
      swing.t = now;
      const onSpan = me.s > BRIDGE.from && me.s < BRIDGE.to && !trip.aboard;
      swing.k += ((onSpan ? 0.07 : 0.03) - swing.k) * (1 - Math.exp(-dt * 1.2));
      uK.value = swing.k;

      // 鏡頭在塔裡：畫看不到頂的書牆；在外面：畫塔的上半
      const [cx, cz] = [camera.position.x, camera.position.z];
      const within = inHall(cx, cz, 11.6) && !trip.aboard;
      const deep = within || (inHall(me.x, me.z, TOWER.rin + 1) && !trip.aboard);
      for (const m of farMeshes) m.visible = deep;
      for (const m of upMeshes) m.visible = !within || shade > 0;
      for (const m of upMats) m.colorWrite = m.depthWrite = !within;
      if (shade > 0) shade -= 1;
      const near = Math.hypot(cx - TOWER.x, cz - TOWER.z);
      flock.mesh.visible = near < 27 && !trip.aboard;
      eye.copy(camera.position);
      if (flock.mesh.visible) flock.update(now);
      roam.mesh.visible = !within;
      if (roam.mesh.visible) roam.update(now);
      big.update(now);
      cushion.matrix.copy(book.matrix);
      cushion.matrixWorldNeedsUpdate = true;

      // 月亮：在廣場看是掛在書塔右上方，走到露台就在正前方（換位置的時候被書塔擋著）
      moonAt(trip.aboard ? 0 : smooth(39.5, 46, me.s));
      moon.position.copy(camera.position).addScaledVector(air.aSun.value, 420);
      moon.lookAt(camera.position);
      curtain.position.set(cx, camera.position.y * 0.5, cz);

      rings[0]!.rotation.y = now * 0.22;
      rings[1]!.rotation.y = -now * 0.35;
      PILLARS.forEach(([x, z], i) => { dummy.position.set(PORTAL.x + x, 2.22 + Math.sin(now * 1.1 + i * 1.6) * 0.1, PORTAL.z + z); dummy.rotation.set(0, now * 0.6 + i, 0); dummy.scale.setScalar(0.85); dummy.updateMatrix(); gems.setMatrixAt(i, dummy.matrix); });
      dummy.position.set(TOWER.x, 36.5 + Math.sin(now * 0.8) * 0.15, TOWER.z);
      dummy.rotation.set(0, now * 0.4, 0);
      dummy.scale.setScalar(within ? 0.0001 : 2.6);
      dummy.updateMatrix();
      gems.setMatrixAt(PILLARS.length, dummy.matrix);
      gems.instanceMatrix.needsUpdate = true;
      orbits.forEach((g, i) => { const o = ORBITS[i]!; g.rotation.set(0, -now * o.v * 0.55 + o.p, o.tilt); });
      brew(now, cA);
      brewMat.color.copy(cA).multiplyScalar(dark ? 1.5 : 0.95);
      orbMat.color.set('#c9b4ff').lerp(cB.set('#9fe6ff'), 0.5 + 0.5 * Math.sin(now * 0.7)).multiplyScalar((dark ? 1.7 : 1.1) + 0.2 * Math.sin(now * 1.9));
      const f = 0.85 + 0.15 * Math.sin(now * 9) * Math.sin(now * 5.3);
      flame.color.setRGB((dark ? 3.4 : 2) * f, (dark ? 1.5 : 0.95) * f, 0.3 * f);
      sparkle(now);

      for (const k of people) {
        const gap = Math.hypot(k.x - cx, k.z - cz);
        const see = gap < k.near && (!k.hall || near < 22);
        k.person.group.visible = see;
        if (see) k.person.update(k.x, k.y, k.z, k.h + Math.sin(now * 0.3 + k.x) * 0.16, false, 0, now, dt);
      }
      if (night) {
        const u = (now % 11) / 1.1;
        meteorMat.uniforms.uA!.value = u < 1 ? Math.sin(u * Math.PI) : 0;
        const a = Math.sin(Math.floor(now / 11) * 7.3) * 0.9;
        meteor.position.set(cx + Math.sin(a) * 260 + u * 60, camera.position.y + 128 - u * 34, cz - Math.cos(a) * 260);
        meteor.lookAt(camera.position);
        meteor.rotateZ(-0.5);
      }
      steamy.update(now, me, camera);
    },
  };
}

const tall = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
const inTower = (s: number) => smooth(HALL.from - 0.5, HALL.from + 2.5, s) * (1 - smooth(HALL.to - 3, HALL.to - 0.2, s));
const hues = new Map<string, Color>();

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [0, 0, 0],
  shadow: [54, 44],
  far: 640,
  farBlur: 0.3,
  start: 1.4,
  end: LENGTH - 1.1,
  margin: (s) => (s > BRIDGE.from && s < BRIDGE.to ? 0.62 : 0.6),
  sitRange: 3.6,
  stepY,
  confine,
  // 書塔很高：在廣場抬頭看塔尖，進塔以後抬頭看往上一直延伸的書牆（直的手機多抬一點）
  lookUp: (s) => {
    const k = inTower(s);
    const out = s < STAIRS.from ? 1.5 - 0.5 * smooth(30, STAIRS.from, s) : s < BRIDGE.from ? 0.7 : 0.4;
    return out + ((tall() ? 2.4 : 1.6) - out) * k;
  },
  gaze: (s) => 15 * inTower(s),
  lampColor: '#ffb86a',
  lampTint: (l) => { const h = (l as Glow).hue ?? '#ffb86a'; let c = hues.get(h); if (!c) { c = new Color(h); hues.set(h, c); } return c; },
  dayLamps: 0.7,
  nightDust: '#a8dcff',
  dayDust: '#ffe6d0',
  visitors: { shirts: [2, 5, 4], from: 9, span: 20, lat: 1.5 },
  beams: 0,
  build,
};
