// 蒸汽飛空港：玻璃拱頂的候船大廳 → 港口廣場（大鍋爐、齒輪咖啡館、三家小店、黃銅羅盤）→ 舷梯 → 停在雲上的大飛空艇晨星號。
// 廣場邊有接駁小艇：先繞到平台底下看齒輪和升力爐，再飛到比鐘塔高的地方回頭看整座港口。
// 座位（跟 2D 同一組編號）：候船大廳長椅 0–1、2–3，甲板長椅 4–5、6–7，咖啡館 8–9、10–11。
import {
  AdditiveBlending, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3,
  type BufferGeometry, type Material, type Texture, type WebGLProgramParametersWithUniforms,
} from 'three';
import type { AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { Form } from '../books';
import { BRASS, also, gearTrains, metalTexture, plateTexture, shine, shiny, type GearTrain } from '../brass';
import { airUniforms, cloudSea, dawnSky, lightShafts, mistBanks, setAir, sunGlow, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, ShopSpot, World } from '../engine';
import { smooth } from '../path';
import { makePerson } from '../people';
import { steam, type SteamSpot } from '../snow';
import { cutout, paint } from '../textures';
import {
  BOARD_AT, BOARD_SIZE, Bag, CREAM, E, ENGINE_Y, NACELLES, RED, SHUTTLE, TEAL, TOWER_GEARS, UNDER_GEARS, bagTexture, barrels, bigBoiler, boardKey, brickTexture, bunting, cafeChair, cafeTable, carpetTexture, chimneyCity, clockHand, compassTexture, cookieSign, crates,
  diamondTexture, drawBoard, fence, gasLamp, gate, gearCat, hall, helmWheel, hullTexture, labelTexture, laneTexture, mast, pavingTexture, pew, plankTexture, platform, propeller, robot, ship, shuttle, smallShip, stall, topiary, tower, under, windKey, type StallKey,
} from './airshipBuild';
import { BOB, BOILER, CAFE, CLOUD_Y, DOCK, GANG, HALL, HELM, LENGTH, PATH, SHIP, TOWER, bob, bobAt, halfWidth, nearest, stepY, toWorld } from './airshipPath';

const D = Math.PI / 180;
const toward = (b: number, up: number): [number, number, number] => [Math.sin(b * D) * Math.cos(up * D), Math.sin(up * D), -Math.cos(b * D) * Math.cos(up * D)];
// 太陽在左前方（船頭那邊）：大廳裡的光從左邊的玻璃斜進來，走上甲板正好迎著它
const SUN_B = -66;
const DAY: Mood = { sun: '#ffd09a', sunI: 3.3, sky: '#d6e4e8', ground: '#b8947a', hemi: 1.85, fog: '#ecd0b0', fogD: 0.0024, top: '#5f9cb8', horizon: '#ffdca6', exposure: 0.92, bloom: 0.45, fill: 0.55 };
const NIGHT: Mood = { sun: '#a4bcff', sunI: 1.2, sky: '#5f74c0', ground: '#4e4474', hemi: 1.4, fog: '#2a3466', fogD: 0.0026, top: '#0a1436', horizon: '#46508e', exposure: 1.1, bloom: 0.8, fill: 0.28 };
const AIR_DAY: AirColors = { top: '#4f8fae', mid: '#9cc8c2', hor: '#ffd08c', away: '#c6dad4', glow: '#ffb050', streak: '#fff0d6', disk: [4, 3.1, 1.8], size: 0.05, at: toward(SUN_B, 9), lit: '#fff0da', shade: '#c4a6a4', deep: '#98849a', rim: '#ffd08a', stars: 0 };
const AIR_NIGHT: AirColors = { top: '#0a1436', mid: '#18265e', hor: '#4c5298', away: '#222e60', glow: '#9ab4ff', streak: '#4a5c9c', disk: [2.4, 2.4, 2.4], size: 0.045, at: toward(-48, 17), lit: '#9cb0e4', shade: '#3e4c8c', deep: '#1e2a62', rim: '#a8bcf0', stars: 1 };
const SUN = toward(SUN_B, 31);

// ── 三家小店（跟 AIRSHIP_SHOPS 同一個順序）──
const STALLS: { key: StallKey; x: number; z: number; ry: number; keeper: AvatarColors }[] = [
  { key: 'bun', x: 3.35, z: -31.2, ry: -1.2, keeper: { hair: '#3a2a30', hairLight: '#5c4450', shirt: '#c9544c', shirtShade: '#96383c' } },
  { key: 'cookie', x: 2.75, z: -36.9, ry: -1.62, keeper: { hair: '#c98a4a', hairLight: '#e8b070', shirt: '#e0b65a', shirtShade: '#a87f38', body: 1 } },
  { key: 'tea', x: -0.65, z: -51.5, ry: 0.78, keeper: { hair: '#d8d4d0', hairLight: '#ffffff', shirt: '#3f97a0', shirtShade: '#2a6c78' } },
];
// 廣場上的煤氣燈
const LAMPS: readonly (readonly [number, number])[] = [[-5.9, -23.4], [5.9, -23.4], [-7.4, -29.3], [1.6, -39.9], [-6.9, -45.4], [3.9, -55.6], [9.5, -60.5], [13.5, -60.5], [12.7, -48.4], [-15.5, -56.5]];

// ═══ 接駁小艇繞一圈的路 ═══
const MOOR = new Vector3(DOCK.x, 0, DOCK.z);
const LOOP = new CatmullRomCurve3([
  MOOR, new Vector3(12.2, -0.5, -37.5), new Vector3(15.6, -2.8, -28), new Vector3(18.6, -5, -14), new Vector3(19, -5.6, 1), new Vector3(14.6, -5.6, 14), new Vector3(2, -5, 22.5), new Vector3(-13, -3.4, 21), new Vector3(-25, 0.4, 9),
  new Vector3(-33, 7, -8), new Vector3(-40, 15, -28), new Vector3(-44, 22, -50), new Vector3(-39, 27.5, -73), new Vector3(-22, 30, -93), new Vector3(2, 29.5, -101), new Vector3(26, 25.5, -95), new Vector3(41, 18, -77), new Vector3(41, 9.5, -58),
  new Vector3(32, 3.6, -46.4), new Vector3(20, 0.7, -43.4),
], true, 'centripetal');
LOOP.arcLengthDivisions = 600;
const LOOP_LEN = LOOP.getLength();
const SPEED = 7.4;
function voyage() {
  const st = { d: 0, v: 0, wait: 3, out: false };
  return {
    st,
    step(dt: number, aboard: boolean) {
      if (!st.out) {
        // 有人坐上來，等三秒就開；沒有人就一直停在碼頭
        if (!aboard) { st.wait = 3; return; }
        st.wait -= dt;
        if (st.wait > 0) return;
        st.out = true;
        st.d = st.v = 0;
      }
      const left = LOOP_LEN - st.d;
      st.v = Math.min(SPEED, st.v + dt * 1.1, Math.sqrt(Math.max(0, 1.7 * left)) + 0.08);
      st.d += st.v * dt;
      if (left < 0.03) { st.d = 0; st.v = 0; st.out = false; st.wait = 6; }
    },
  };
}
const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const softTexture = (): Texture => cutout(paint(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(0.7, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
}, 1));

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, thin, lampsAt, solid, time, mobile } = kit;
  const r = seeded(6126);
  const S = shine(SUN);
  const B = new Bag();
  const V = new Bag();
  const [glass, fan, cafeGlass] = [new Form(), new Form(), new Form()];
  const [bagForm, hullForm] = [new Form(), new Form()];
  const spots: SteamSpot[] = [];
  const puffs: SteamSpot[] = [];
  const dummy = new Object3D();
  const flat = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // ═══ 造型 ═══
  platform(B);
  under(B, puffs);
  hall(B, glass, fan, lampsAt, r);
  tower(B, cafeGlass, lampsAt, spots);
  bigBoiler(B, lampsAt, spots);
  gate(B, lampsAt);
  mast(B);
  ship(V, bagForm, hullForm, lampsAt, spots);
  // 平台邊的欄杆：小艇和舷梯那裡留口
  const rail = (...p: [number, number][]) => { for (let i = 0; i + 1 < p.length; i += 1) fence(B, [p[i]![0], 0.03, p[i]![1]], [p[i + 1]![0], 0.03, p[i + 1]![1]], 0.95, 1.8); };
  B.at(0, 0, 0);
  rail([8.7, DOCK.z + 0.95], [8.7, -23.7], [11.2, -23.7], [11.2, 11.7], [-11.2, 11.7], [-11.2, -24.3], [-21.7, -24.3], [-21.7, -52.3], [-29.7, -52.3], [-29.7, -65.2], [-22.3, -65.2], [-22.3, -60.7], [GANG.x - GANG.half - 0.15, -60.7]);
  rail([GANG.x + GANG.half + 0.15, -60.7], [16.2, -60.7], [16.2, -47.6], [8.7, -47.6], [8.7, DOCK.z - 0.95]);

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  const sit = (bag: Bag, x: number, y: number, z: number, yaw: number, first: number, dxs: readonly number[], h: number, view: SeatSpot['view'], dz = 0.04) => {
    const face = Math.PI - yaw;
    bag.at(x, y, z, face);
    dxs.forEach((dx, i) => { const v = bag.world(dx, h, dz); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
  };
  // 面朝 -z 坐：長椅自己的左邊是畫面的右邊
  for (const [i, x] of [-5.25, 5.25].entries()) {
    sit(B, x, 0, -8.6, 0, i * 2, [0.55, -0.55], 0.52, { yaw: i ? -0.1 : 0.1, dist: 4.3, up: 1.75, aim: 1.2 });
    pew(B, i ? TEAL : RED);
  }
  for (const [i, x] of [-6.4, 2].entries()) {
    sit(V, x, SHIP.y, SHIP.z - 2.35, 0, 4 + i * 2, [0.55, -0.55], 0.52, { yaw: i ? -0.42 : -0.3, dist: 4.4, up: 1.75, aim: 1.25 });
    pew(V, i ? RED : TEAL);
    for (const d of [-0.8, 0, 0.8]) solid.push({ x: x + d, z: SHIP.z - 2.35, r: 0.55 });
  }
  const tables = [[-10.1, -39.5], [-10.1, -34.4]] as const;
  tables.forEach(([x, z], i) => {
    B.at(x, 0.05, z);
    cafeTable(B, i, lampsAt, spots);
    solid.push({ x, z, r: 0.6 });
    // 兩個人面對面，鏡頭從店裡往外看廣場和飛空艇
    const view = { yaw: i ? 0.98 : 1.12, dist: 4.3, up: 1.7, aim: 1.15 };
    for (const s of [-1, 1]) {
      sit(B, x, 0.05, z + s * 0.92, s < 0 ? Math.PI : 0, 8 + i * 2 + (s > 0 ? 1 : 0), [0], 0.49, view, 0);
      cafeChair(B, i ? TEAL : RED);
      solid.push({ x, z: z + s * 0.92, r: 0.4 });
    }
  });

  // ═══ 店家、人 ═══
  const shops: ShopSpot[] = [];
  const keepers: { person: ReturnType<typeof makePerson>; x: number; y: number; z: number; h: number; near: number; deck?: boolean }[] = [];
  const stand = (colors: AvatarColors, seed: number, x: number, y: number, z: number, h: number, near = 34, deck = false) => { const person = makePerson(colors, seed); scene.add(person.group); keep(person); keepers.push({ person, x, y, z, h, near, ...(deck ? { deck } : {}) }); };
  STALLS.forEach((s, i) => {
    B.at(s.x, 0, s.z, s.ry);
    const p = stall(B, s.key, lampsAt, spots);
    stand(s.keeper, 40 + i, p.x, 0, p.z, Math.PI - s.ry);
    const f = B.world(0, 0, 1.6);
    const n = nearest(f.x, f.z);
    shops.push({ shop: i, x: f.x, z: f.z, r: Math.max(3, n.dist + 0.7), badge: { x: s.x, z: s.z }, up: s.key === 'cookie' ? 4.5 : 3.6 });
    for (const dx of [-1.2, 0, 1.2]) { const q = B.world(dx, 0, 0.3); solid.push({ x: q.x, z: q.z, r: 0.9 }); }
  });
  stand({ hair: '#5a3a2c', hairLight: '#80563e', shirt: '#4a4e6a', shirtShade: '#33364c', acc: 1 }, 51, 7.5, 0, DOCK.z - 1.75, Math.PI + 1.25);
  stand({ hair: '#8a4a3a', hairLight: '#b06a50', shirt: '#f3e3c0', shirtShade: '#cdb488', body: 1 }, 52, -15.1, 0.4, (CAFE.z0 + CAFE.z1) / 2 + 0.5, E);
  stand({ hair: '#e4e0da', hairLight: '#ffffff', shirt: '#2f4a72', shirtShade: '#20345a' }, 53, HELM.x + 1.1, SHIP.y, SHIP.z + 1.35, E - 0.5, 44, true);
  stand({ hair: '#4a2e3e', hairLight: '#6c465a', shirt: '#d98a4a', shirtShade: '#a86434', body: 1 }, 54, 13.4, SHIP.y, SHIP.z - 1.7, -E + 0.4, 40, true);
  solid.push({ x: HELM.x, z: SHIP.z, r: 0.6 });

  // ═══ 廣場的小東西 ═══
  for (const [x, z] of LAMPS) { B.at(x, 0, z, 0.6); gasLamp(B.metal, B.lamp, lampsAt, 1.25, 1); solid.push({ x, z, r: 0.3 }); }
  for (const [x, z, ry] of [[-18.6, -57.4, 0.3], [-12.2, -58.4, -0.2], [7.2, -26.6, 0.5], [14.6, -50.2, -0.4], [-26.4, -56.2, 0.8]] as const) { B.at(x, 0, z, ry); crates(B, ry); }
  for (const [x, z, ry] of [[-19.4, -46.4, 0], [7.4, -30, 1], [-16, -58.6, 2], [15, -53.6, 0.7], [-19.8, -28.2, 1.4]] as const) { B.at(x, 0, z, ry); barrels(B); }
  for (const [x, z] of [[-7.1, -45.9], [6.9, -39.6], [-3.6, -56.4], [7.6, -24.6], [14.9, -59.6], [-12.4, -45]] as const) { B.at(x, 0, z); topiary(B, r); }
  const flags = new Form();
  B.at(0, 0, 0);
  for (const [a, b, sag] of [
    [[-5.2, 9.4, HALL.z1 - 0.3], [TOWER.x + 3.9, 12.4, TOWER.z + 3.9], 1.2], [[5.4, 9.2, HALL.z1 - 0.3], [2.3, 3.1, -30], 0.9], [[TOWER.x + 4, 12.4, TOWER.z - 1], [8.2, 3.2, DOCK.z + 1.2], 1.4],
    [[TOWER.x + 3.9, 12.4, TOWER.z - 3.9], [9.5, 3.9, -60.5], 1.8], [[3.9, 3.9, -55.6], [-15.5, 3.9, -56.5], 1],
  ] as const) bunting(flags, B.metal, a, b, sag);

  // ═══ 材質 ═══
  // 側面、高空視角把擋住人的東西變透明，腳踩的地板留著（不然會破一個洞）：top 是地板最高到哪
  const floors = (sh: WebGLProgramParametersWithUniforms, top: number) => {
    sh.vertexShader = `varying float vUpN;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vUpN = 0.;\n#else\n vUpN = normal.y * step(position.y, ${top.toFixed(2)});\n#endif`);
    sh.fragmentShader = `varying float vUpN;\n${sh.fragmentShader}`.replace('if (uHole.z > 0.0 &&', 'if (vUpN < 0.7 && uHole.z > 0.0 &&');
  };
  // 晨星號整艘輕輕上下飄
  const uBob = { value: 0 };
  const lift = (sh: WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uBob = uBob;
    sh.vertexShader = `uniform float uBob;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n ${BOB}`);
  };
  const tex = { metal: metalTexture(), plate: plateTexture(), plank: plankTexture(), brick: brickTexture(), stone: pavingTexture(), sign: labelTexture() };
  const glowMats: MeshBasicMaterial[] = [];
  const paneMats: MeshBasicMaterial[] = [];
  const fireMats: MeshBasicMaterial[] = [];
  const signMats: MeshLambertMaterial[] = [];
  const dialMat = keep(new MeshBasicMaterial({ vertexColors: true }));
  // 燈罩也跟著燈柱一起變透明
  thin(kit.lampMat, 'air-lamp');
  // 一整袋的造型變成網格。kind：ship 會跟著船飄、boat 是小艇（放進 to 裡）
  const pack = (bag: Bag, kind: '' | 'ship' | 'boat' | 'toy', to: Object3D | null = null) => {
    const extra = (sh: WebGLProgramParametersWithUniforms) => { floors(sh, kind === 'ship' ? SHIP.y + 0.09 : 0.1); if (kind === 'ship') lift(sh); };
    const key = kind === 'ship' ? '-ship' : '';
    const put = (f: Form, m: () => Material, shadow = true) => {
      if (f.empty) return;
      const mat = m();
      if (!to) { add(f.build(), mat, shadow, shadow); return; }
      const mesh = new Mesh(keep(f.build()), mat);
      mesh.userData.moves = true;
      to.add(mesh);
    };
    const basic = (list: MeshBasicMaterial[], name: string) => () => { const m = keep(new MeshBasicMaterial({ vertexColors: true })); list.push(m); return thin(m, `air-${name}${key}`, kind === 'ship' ? lift : undefined); };
    put(bag.metal, () => shiny(thin(lambert(tex.metal), `air-metal${key}`, extra), S));
    put(bag.plate, () => shiny(thin(lambert(tex.plate), `air-plate${key}`, extra), S, 0.5));
    put(bag.wood, () => thin(lambert(tex.plank), `air-wood${key}`, extra));
    put(bag.plank, () => thin(lambert(tex.plank), `air-wood${key}`, extra));
    put(bag.brick, () => thin(lambert(tex.brick), `air-wood${key}`, extra));
    put(bag.stone, () => lambert(tex.stone));
    put(bag.paint, () => thin(keep(new MeshLambertMaterial({ vertexColors: true })), `air-paint${key}`, extra));
    put(bag.lamp, () => kit.lampMat, false);
    put(bag.glow, basic(glowMats, 'glow'), false);
    put(bag.dial, () => dialMat, false);
    put(bag.fire, basic(fireMats, 'fire'), false);
    put(bag.pane, basic(paneMats, 'pane'), false);
    put(bag.sign, () => { const m = lambert(tex.sign, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: tex.sign }); signMats.push(m); return kind === 'ship' ? also(m, 'air-sign-ship', lift) : m; }, false);
  };
  pack(B, '');
  pack(V, 'ship');
  const bagMap = bagTexture(CREAM, RED, 31);
  const bagMat = thin(lambert(bagMap, { emissive: new Color('#ffc890'), emissiveMap: bagMap }), 'air-bag', lift);
  add(bagForm.build(), bagMat);
  add(hullForm.build(), thin(lambert(hullTexture()), 'air-hull', lift));
  // 三角旗：離繩子越遠飄得越多
  const flagMat = thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'air-flag', (sh) => {
    sh.uniforms.uWave = time;
    sh.vertexShader = `uniform float uWave;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = uWave * 3.1 + position.x * .9 + position.z * .7; transformed.xz += uv.y * vec2(.16, .1) * (sin(ph) + .5 * sin(ph * 2.3)); transformed.y += uv.y * .05 * sin(ph * 1.7); }`);
  });
  add(flags.build(), flagMat, false).userData.ghost = true;

  // ── 貼在地上的：大廳的菱格磚、地毯、廣場的磚道、羅盤 ──
  const over = (map: Texture, k: number) => lambert(map, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
  const sheet = (x0: number, x1: number, z0: number, z1: number, y: number, ku: number, kv: number) => {
    const f = new Form();
    f.surf(4, 10, (u, v) => [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * v], { color: '#ffffff', uv: (u, v) => [ku > 0 ? (x0 + (x1 - x0) * u) * ku : u, (z0 + (z1 - z0) * v) * kv] });
    return f.build();
  };
  add(sheet(-HALL.half + 0.05, HALL.half - 0.05, HALL.z0, HALL.z1 - 0.1, 0.012, 0.42, 0.42), over(diamondTexture(), 1), false);
  add(sheet(-1.55, 1.55, HALL.z0 - 1, HALL.z1 + 0.35, 0.02, 0, 0.36), over(carpetTexture(), 2), false);
  {
    const f = new Form();
    const [a, b] = [22.4, GANG.s0 + 0.1];
    f.surf(4, 70, (u, v) => { const s = a + (b - a) * v; const p = toWorld(s, (u - 0.5) * 2 * Math.min(1.75, halfWidth(s))); return [p.x, 0.016, p.z]; }, { color: '#ffffff', uv: (u, v) => [u, (b - a) * v * 0.42] });
    add(f.build(), over(laneTexture(), 1), false);
  }
  {
    const p = new Mesh(flat, lambert(compassTexture(), { vertexColors: false, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    p.position.set(-4.05, 0.024, -36.6);
    p.scale.set(6.2, 1, 6.2);
    p.receiveShadow = true;
    scene.add(p);
  }

  // ── 玻璃：正著看很透，斜斜看映著天色；晚上從外面看是暖的 ──
  const gU = { uSky: { value: new Color() }, uLow: { value: new Color() }, uWarm: { value: 0 }, uOut: { value: 0 }, uTime: time };
  const cafeOut = { value: 1 };
  const glassy = (uOut: { value: number }) => keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: { ...gU, uOut },
    vertexShader: 'varying vec3 vW, vN; varying vec2 vUv; void main(){ vW = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uSky, uLow; uniform float uWarm, uOut; varying vec3 vW, vN; varying vec2 vUv;
      void main(){
        vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN); float k = 1. - abs(dot(n, v));
        vec3 q = reflect(-v, dot(n, v) < 0. ? -n : n);
        vec2 c = fract(vUv); float streak = step(.62, fract((c.x + c.y) * .9 + floor(vUv.x) * .37 + floor(vUv.y) * .61)) * step(fract((c.x + c.y) * .9 + floor(vUv.x) * .37 + floor(vUv.y) * .61), .8);
        vec3 col = mix(uLow, uSky, smoothstep(-.1, .6, q.y)) + streak * .12;
        float a = mix(.1, .34, uOut) + k * k * .4 + streak * .07;
        col = mix(col, vec3(1.3, .74, .32) * (1. - .45 * smoothstep(4., 12.5, vW.y)), uWarm * uOut * .75);
        gl_FragColor = vec4(col, a * mix(1., .62, uWarm)); }`,
  }));
  const hallGlass = glassy(gU.uOut);
  for (const [f, mat] of [[glass, hallGlass], [fan, hallGlass], [cafeGlass, glassy(cafeOut)]] as const) { const m = add(f.build(), mat, false, false); m.renderOrder = 4; m.userData.ghost = true; }

  // ═══ 翻牌告示板 ═══
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [BOARD_SIZE[0] * 2, BOARD_SIZE[1] * 2];
  const pen = canvas.getContext('2d')!;
  pen.scale(2, 2);
  const boardMap = keep(new CanvasTexture(canvas));
  boardMap.colorSpace = SRGBColorSpace;
  boardMap.anisotropy = 4;
  let shown = '';
  const flip = (now: number) => { const k = boardKey(now); if (k === shown) return; shown = k; drawBoard(pen, k); boardMap.needsUpdate = true; };
  flip(0);
  const board = new Mesh(keep(new PlaneGeometry(3.4, 2.12)), keep(new MeshBasicMaterial({ map: boardMap })));
  board.position.set(BOARD_AT.x + Math.sin(BOARD_AT.ry) * 0.045, 1.35 + 1.06, BOARD_AT.z + Math.cos(BOARD_AT.ry) * 0.045);
  board.rotation.y = BOARD_AT.ry;
  scene.add(board);

  // ═══ 會轉的：齒輪、鐘針、螺旋槳、舵輪、餅乾招牌 ═══
  const spinMat = (key: string) => shiny(thin(lambert(tex.metal), `air-spin${key}`), S);
  const gearMat = spinMat('');
  const gears = gearTrains(kit, gearMat, [
    ...UNDER_GEARS, ...TOWER_GEARS,
    ...tables.map(([x, z], i): GearTrain => ({ x, y: 0.05 + 0.75, z, flat: true, m: 0.048, speed: i ? 0.3 : -0.3, list: [{ n: 22, tone: BRASS, thick: 0.05 }] })),
  ]);
  const copies = (g: BufferGeometry, m: Material, n: number) => { const x = new InstancedMesh(keep(g), m, n); x.userData.moves = true; x.frustumCulled = false; scene.add(x); keep(x); return x; };
  const hands = ([0, 1, 2] as const).map((k) => copies(clockHand(k).build(), gearMat, 4));
  const props = copies(propeller(1.7).build(), gearMat, 5);
  const wheel = new Mesh(keep(helmWheel().build()), thin(lambert(tex.plank), 'air-wood'));
  wheel.position.set(HELM.x + 0.42, SHIP.y + 1.28, SHIP.z);
  wheel.rotation.order = 'YXZ';
  wheel.rotation.y = E;
  wheel.userData.moves = true;
  scene.add(wheel);
  const cookie = new Mesh(keep(cookieSign().build()), keep(new MeshLambertMaterial({ vertexColors: true })));
  { const s = STALLS[1]!; B.at(s.x, 0, s.z, s.ry); const p = B.world(0, 3.7, -0.2); cookie.position.copy(p); }
  cookie.userData.moves = true;
  scene.add(cookie);

  // ═══ 發條機器人、機械貓 ═══
  const bot = new Group();
  { const b = new Bag(); robot(b); pack(b, 'toy', bot); }
  const key = new Mesh(keep(windKey().build()), gearMat);
  key.position.set(0, 0.66, -0.3);
  key.userData.moves = true;
  bot.add(key);
  scene.add(bot);
  const cat = new Group();
  { const b = new Bag(); gearCat(b); pack(b, 'toy', cat); }
  cat.position.set(-5.3, 0.02, -5.2);
  cat.rotation.y = -0.5;
  scene.add(cat);

  // ═══ 接駁小艇 ═══
  const boat = new Group();
  boat.rotation.order = 'YXZ';
  {
    const [b, bag] = [new Bag(), new Form()];
    shuttle(b, bag);
    pack(b, 'boat', boat);
    const m = new Mesh(keep(bag.build()), thin(lambert(bagTexture(CREAM, TEAL, 12, 384)), 'air-boatbag'));
    m.userData.moves = true;
    boat.add(m);
  }
  scene.add(boat);
  const pilot = makePerson({ hair: '#2e2630', hairLight: '#4c4050', shirt: '#b5503f', shirtShade: '#82363a', acc: 1 }, 77);
  scene.add(pilot.group);
  keep(pilot);
  const trip = voyage();
  const was = { now: -1, aboard: false, asked: false };
  const [here, ahead, tmp] = [new Vector3(), new Vector3(), new Vector3()];
  let [ry, nose, gaze, roll] = [0, 0, 0, 0];
  const glowAt = { x: MOOR.x, y: MOOR.y + 1.4, z: MOOR.z + 2.4, r: 1 };
  lampsAt.push(glowAt);
  const drive = (now: number) => {
    if (was.now === now) return;
    const dt = was.now < 0 ? 0 : Math.min(0.05, Math.max(0, now - was.now));
    was.now = now;
    trip.step(dt, was.aboard);
    const { d } = trip.st;
    LOOP.getPointAt(Math.min(1, d / LOOP_LEN), here);
    LOOP.getPointAt(((d + 7) / LOOP_LEN) % 1, ahead);
    // 船頭慢慢轉到前進的方向；快到碼頭的時候轉回停船的角度，橫著靠過來
    const away = smooth(0.5, 9, d) * smooth(8, 30, LOOP_LEN - d);
    const want = norm(Math.atan2(ahead.x - here.x, ahead.z - here.z)) * (away > 0.001 ? 1 : 0);
    const go = away * (1 - Math.exp(-dt * 1.5)) + (1 - away) * (1 - Math.exp(-dt * 0.9));
    const turn = norm((away > 0.5 ? want : 0) - ry);
    ry = norm(ry + turn * go);
    roll += (Math.max(-0.12, Math.min(0.12, -turn * 0.35 * away)) - roll) * (1 - Math.exp(-dt * 1.6));
    const flatGo = Math.hypot(ahead.x - here.x, ahead.z - here.z) || 1;
    nose += (Math.max(-0.16, Math.min(0.16, -((ahead.y - here.y) / flatGo) * 0.4)) * away - nose) * (1 - Math.exp(-dt * 1.4));
    boat.position.set(here.x, here.y + Math.sin(now * 0.9) * 0.045, here.z);
    boat.rotation.set(nose, ry, roll + Math.sin(now * 0.7) * 0.008);
    boat.updateMatrixWorld();
    // 坐著的人往港口那邊轉過去一點看
    const aim = norm(Math.atan2(-3 - here.x, -40 - here.z) - ry);
    const side = Math.max(-0.8, Math.min(0.8, aim * 0.55)) * smooth(6, 26, d) * smooth(6, 40, LOOP_LEN - d);
    gaze += (side - gaze) * (1 - Math.exp(-dt * 0.8));
    tmp.set(...SHUTTLE.lamp).applyMatrix4(boat.matrixWorld);
    Object.assign(glowAt, { x: tmp.x, y: tmp.y, z: tmp.z });
  };
  const ride: Ride = {
    emoji: '🚢',
    title: { 'zh-TW': '搭接駁小艇', 'en-US': 'Ride the shuttle' },
    board: { x: DOCK.gate.x, z: DOCK.gate.z, r: 4.2, up: 3.5 },
    ready: () => !trip.st.out,
    seat(now) {
      was.asked = was.aboard = true;
      drive(now);
      tmp.set(SHUTTLE.seat[0] + 0.34, SHUTTLE.seat[1] + 0.04, SHUTTLE.seat[2]).applyMatrix4(boat.matrixWorld);
      return { x: tmp.x, y: tmp.y, z: tmp.z, heading: Math.PI - (ry + gaze) };
    },
    view: { dist: 4.7, up: 2, aim: 1.15 },
  };

  // ═══ 天空、雲海、遠方 ═══
  const air = airUniforms(kit);
  dawnSky(kit, air);
  const [CX, CZ] = [-4, -32];
  const sea = cloudSea(kit, air, { x: CX, z: CZ, y: CLOUD_Y, yaw: 0, spread: Math.PI, reach: 520, puff: 27, lift: 13, speed: 1.1 });
  // 雲海的格子正中間空著一圈；平台底下看得到，把最裡面那圈收到中心補起來
  {
    const p = sea.mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 1) if (Math.hypot(p.getX(i) - CX, p.getZ(i) - CZ) < 5.05) p.setXYZ(i, CX, p.getY(i), CZ);
  }
  const halo = sunGlow(kit, air, 230, 250);
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  const banks: Bank[] = [];
  for (let k = 0; k < (mobile ? 12 : 22); k += 1) { const a = r() * 6.28; const d = 0.7 + r() * 0.6; banks.push(bank(-5 + Math.sin(a) * 26 * d, CLOUD_Y + 4 + r() * 2.6, -28 + Math.cos(a) * 44 * d, 14 + r() * 11, 4 + r() * 3, 0.9)); }
  for (let k = 0; k < (mobile ? 10 : 18); k += 1) { const a = (k / 18) * 6.28 * (mobile ? 1.8 : 1) + r() * 0.2; const d = 100 + r() * 190; banks.push(bank(CX + Math.sin(a) * d, CLOUD_Y + 4 + r() * 4 + d * 0.014, CZ - Math.cos(a) * d, d * (0.24 + r() * 0.2), d * 0.045 + 3, 0.8)); }
  const mist = mistBanks(kit, banks, { near: 10, drift: 4.5, order: -5 });
  // 煙囪城：一片剪影，越往下越融進雲裡
  const [city, wins] = [new Form(), new Form()];
  const smokes: { x: number; y: number; z: number; k: number }[] = [];
  chimneyCity(city, wins, smokes, CX, CZ, CLOUD_Y);
  const cU = { uTop: { value: new Color() }, uFoot: { value: new Color() } };
  const cityMat = keep(new ShaderMaterial({
    fog: false, uniforms: cU,
    vertexShader: 'attribute vec3 color; varying vec3 vC, vW, vN; void main(){ vC = color; vW = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uTop, uFoot; varying vec3 vC, vW, vN; void main(){ float k = smoothstep(${(CLOUD_Y + 5).toFixed(1)}, ${(CLOUD_Y + 30).toFixed(1)}, vW.y); float l = .9 + .16 * dot(normalize(vN), vec3(-.8, .3, -.5)); gl_FragColor = vec4(mix(uFoot, uTop * l * (.8 + .2 * vC.g), k), 1.); }`,
  }));
  for (const [f, m] of [[city, cityMat]] as const) { const x = add(f.build(), m, false, false); x.renderOrder = -8; x.userData.ghost = true; x.frustumCulled = false; }
  const winMat = keep(new MeshBasicMaterial({ fog: false, vertexColors: true }));
  { const x = add(wins.build(), winMat, false, false); x.renderOrder = -7.9; x.userData.ghost = true; x.frustumCulled = false; }
  const smoke = mistBanks(kit, smokes.flatMap((s) => [0, 1, 2].map((i): Bank => ({ x: s.x + i * 7, y: s.y + 4 + i * 5.5, z: s.z, w: (13 + i * 9) * s.k, h: (7 + i * 4) * s.k, p: i * 3 + s.x, k: 0.9 - i * 0.22 }))), { near: 10, drift: 3, order: -6 });
  // 遠遠飛過的小飛空艇
  const FLEET = ([[CREAM, RED], [TEAL, BRASS]] as const).map(([a, b]) => smallShip(a, b));
  const fleetMat = keep(new MeshLambertMaterial({ vertexColors: true }));
  const fleetGlow = keep(new MeshBasicMaterial({ vertexColors: true }));
  const COURSES: readonly (readonly [cx: number, cz: number, rad: number, y: number, speed: number, at: number, k: number])[] = [[-8, -50, 78, 13, 0.028, 0.4, 1.5], [0, -20, 118, 24, -0.018, 2.4, 1.7], [-14, -66, 58, 3, 0.036, 3.6, 1.25], [10, -40, 150, 9, 0.014, 5, 2]];
  const fleet = FLEET.map(({ body, glow }) => [copies(body.build(), fleetMat, 2), copies(glow.build(), fleetGlow, 2)] as const);

  // 大廳裡斜斜的光、晚上地上的光
  const shafts = lightShafts(kit, [[2.4, 4.6], [3.4, -1.4], [2.2, -7.6], [3.6, -13.4], [2.6, -19]].map(([x, z], i): Bank => ({ x: x!, y: 0, z: z!, w: 1.5 + (i % 2) * 0.7, h: 12, p: i * 2.1, k: 1 })), SUN);
  const pools: [number, number, number, number, string][] = [];
  for (const s of STALLS) { B.at(s.x, 0, s.z, s.ry); const q = B.world(0, 0, 1.7); pools.push([q.x, 0.05, q.z, 5, '#ffa85a']); }
  for (const [x, z] of LAMPS) pools.push([x, 0.05, z, 5.4, '#ffb060']);
  for (const z of [-4, -11, -17.5]) for (const x of [-3.6, 3.6]) pools.push([x, 0.04, z, 6.5, '#ffb468']);
  pools.push([-9.6, 0.1, -34.4, 5, '#ffa850'], [-9.6, 0.1, -39.6, 5, '#ffa850'], [-6.6, 0.05, -37, 5.5, '#ffa850'], [BOILER.x + 2.3, 0.05, BOILER.z + 1.7, 5, '#ff8a40'], [7, 0.05, DOCK.z, 5, '#ffb060']);
  for (const x of [6.6, -3, -12.6]) pools.push([x, SHIP.y + 0.06, SHIP.z, 5.6, '#ffb060']);
  pools.push([15, SHIP.y + 0.06, SHIP.z, 4.6, '#ffb060'], [HELM.x + 1.4, SHIP.y + 0.06, SHIP.z, 3.6, '#ffb060']);
  const poolMat = keep(new MeshBasicMaterial({ map: softTexture(), transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  const pool = new InstancedMesh(flat, poolMat, pools.length);
  pools.forEach(([x, y, z, w, c], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, 1, w); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); pool.setColorAt(i, new Color(c)); });
  pool.userData.ghost = true;
  scene.add(pool);
  keep(pool);
  const steamy = steam(kit, spots, 7, 34);
  const blow = steam(kit, puffs, mobile ? 4 : 6, 46);

  let last = 0;
  let dark = false;
  return {
    seats,
    shops,
    rides: [ride],
    setNight(v) {
      dark = v;
      setAir(air, v ? AIR_NIGHT : AIR_DAY);
      S.sky.value.set(v ? '#4a5a9c' : '#ffe2b4');
      S.glint.value.set(v ? '#a8bcf0' : '#fff0cc');
      for (const m of glowMats) if (v) m.color.setRGB(2.6, 1.65, 0.72); else m.color.setRGB(0.86, 0.8, 0.74);
      for (const m of paneMats) if (v) m.color.set('#2a3a78'); else m.color.setRGB(1.02, 1.1, 1.06);
      for (const m of signMats) m.emissiveIntensity = v ? 0.62 : 0.12;
      if (v) dialMat.color.setRGB(1.9, 1.55, 0.92); else dialMat.color.set('#fff6e4');
      bagMat.emissiveIntensity = v ? 0.16 : 0.05;
      if (v) winMat.color.setRGB(2.1, 1.35, 0.6); else winMat.color.set('#ffe6b8');
      cU.uTop.value.set(v ? '#262f62' : '#b79aa2');
      cU.uFoot.value.set(v ? '#5d6db4' : '#f0d3b6');
      fleetMat.emissive.set(v ? '#1a2250' : '#000000');
      if (v) fleetGlow.color.setRGB(3, 1.9, 0.8); else fleetGlow.color.set('#d8c8a8');
      gU.uSky.value.set(v ? '#33447e' : '#bfe4e2');
      gU.uLow.value.set(v ? '#26305c' : '#ffe4b8');
      gU.uWarm.value = v ? 1 : 0;
      shafts.set('#ffdca0', v ? 0 : 0.13);
      mist.set(v ? '#8a9cdc' : '#fff6e6', v ? '#38447e' : '#dcc0b4', v ? 0.3 : 0.5);
      smoke.set(v ? '#4a5690' : '#f4e2d0', v ? '#2c3668' : '#c4a8a4', v ? 0.4 : 0.5);
      steamy.material.color.set(v ? '#c8bcd4' : '#ffffff');
      steamy.material.opacity = v ? 0.28 : 0.42;
      blow.material.color.set(v ? '#ffb070' : '#fff2dc');
      blow.material.opacity = v ? 0.22 : 0.34;
      pool.visible = v;
    },
    update(now, me, camera, night) {
      const dt = last ? Math.min(0.05, Math.max(0, now - last)) : 0;
      last = now;
      bob.value = uBob.value = bobAt(now);
      if (!was.asked) was.aboard = false;
      drive(now);
      was.asked = false;
      if (me.z > -30) flip(now);
      gears.update(now);
      // 鐘：台灣時間
      const sec = Math.floor(Date.now() / 1000) + 8 * 3600;
      const turns = [(sec % 43200) / 43200, (sec % 3600) / 3600, (sec % 60) / 60];
      hands.forEach((m, k) => {
        for (let i = 0; i < 4; i += 1) {
          dummy.position.set(TOWER.x + Math.sin(i * E) * TOWER.half, TOWER.clock, TOWER.z + Math.cos(i * E) * TOWER.half);
          dummy.rotation.set(0, i * E, -turns[k]! * Math.PI * 2, 'YXZ');
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          m.setMatrixAt(i, dummy.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
      });
      NACELLES.forEach(([x, z], i) => { dummy.position.set(x + 1.62, ENGINE_Y + bob.value, z); dummy.rotation.set(0, E, now * (1.5 + i * 0.13), 'YXZ'); dummy.scale.setScalar(1); dummy.updateMatrix(); props.setMatrixAt(i, dummy.matrix); });
      tmp.set(...SHUTTLE.prop).applyMatrix4(boat.matrixWorld);
      dummy.position.copy(tmp);
      dummy.rotation.set(0, ry + Math.PI, now * (trip.st.out ? 11 : 1.2), 'YXZ');
      dummy.scale.setScalar(0.44);
      dummy.updateMatrix();
      props.setMatrixAt(4, dummy.matrix);
      props.instanceMatrix.needsUpdate = true;
      wheel.position.y = SHIP.y + 1.28 + bob.value;
      wheel.rotation.z = Math.sin(now * 0.35) * 0.5 + Math.sin(now * 0.83) * 0.12;
      cookie.rotation.y = now * 0.7;
      // 搬運機器人：在鐘塔北邊的貨堆中間繞圈，偶爾停下來上發條
      {
        const u = now * 0.16 + Math.sin(now * 0.16) * 0.6;
        const at = (q: number) => [-12.6 + Math.sin(q) * 4.4, -51 + Math.cos(q) * 3.6] as const;
        const [[x, z], [x2, z2]] = [at(u), at(u + 0.05)];
        bot.position.set(x, 0.02 + Math.abs(Math.sin(now * 5)) * 0.02, z);
        bot.rotation.set(0, Math.atan2(x2 - x, z2 - z), Math.sin(now * 5) * 0.03);
        key.rotation.z = now * 2.2;
      }
      cat.scale.set(1, 1 + Math.sin(now * 1.6) * 0.03, 1);
      COURSES.forEach(([cx, cz, rad, y, speed, start, k], i) => {
        const a = start + now * speed;
        dummy.position.set(cx + Math.sin(a) * rad, y + Math.sin(now * 0.2 + i * 2) * 1.2, cz + Math.cos(a) * rad);
        dummy.rotation.set(0, a + (speed > 0 ? E : -E), 0, 'YXZ');
        dummy.scale.setScalar(k);
        dummy.updateMatrix();
        for (const m of fleet[i % 2]!) { m.setMatrixAt(Math.floor(i / 2), dummy.matrix); m.instanceMatrix.needsUpdate = true; }
      });
      for (const k of keepers) {
        const gap = Math.hypot(k.x - camera.position.x, k.z - camera.position.z);
        k.person.group.visible = gap < k.near;
        if (gap < k.near) k.person.update(k.x, k.y + (k.deck ? bob.value : 0), k.z, k.h + Math.sin(now * 0.3 + k.x) * 0.16, false, 0, now, dt);
      }
      {
        tmp.set(...SHUTTLE.pilot).applyMatrix4(boat.matrixWorld);
        const gap = Math.hypot(tmp.x - camera.position.x, tmp.z - camera.position.z);
        pilot.group.visible = gap < 44;
        if (gap < 44) pilot.update(tmp.x, tmp.y, tmp.z, Math.PI - ry, false, 0, now, dt);
      }
      const flick = 1 + 0.12 * Math.sin(now * 9) + 0.08 * Math.sin(now * 23.7);
      for (const m of fireMats) if (dark) m.color.setRGB(2.5 * flick, 1.45 * flick, 0.8 * flick); else m.color.setRGB(1.35 * flick, 1.05 * flick, 0.85 * flick);
      const c = camera.position;
      gU.uOut.value = c.z < HALL.z1 || c.z > HALL.z0 || Math.abs(c.x) > HALL.half || (c.y > HALL.wall && Math.hypot(c.x, c.y - HALL.wall) > HALL.half) ? 1 : 0;
      cafeOut.value = c.x < CAFE.x1 + 3 && c.x > CAFE.x0 && c.z < CAFE.z0 && c.z > CAFE.z1 && c.y < CAFE.h ? 0 : 1;
      halo.update(camera, night ? 0.5 : 0.75, night ? 0.15 : 0.7);
      steamy.update(now, me, camera);
      blow.update(now, me, camera);
    },
  };
}

// 大廳裡：鏡頭留在牆和玻璃拱頂裡面；剛走出來的時候從大門的樑下面過。咖啡館裡坐著：不穿出後牆、屋頂
function indoors(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const inside = smooth(HALL.z1 - 1.5, HALL.z1 + 0.5, me.z);
  if (inside > 0 || (me.s < 40 && at.z > HALL.z1 - 1)) {
    const wall = HALL.half - 0.65;
    const x = Math.max(-wall, Math.min(wall, at.x));
    at.x = x;
    at.z = Math.min(HALL.z0 - 0.7, at.z);
    const q = Math.hypot(at.x, Math.max(0, at.y - HALL.wall));
    if (at.y > HALL.wall && q > wall) at.y = HALL.wall + Math.sqrt(Math.max(0, wall * wall - at.x * at.x));
    // 人在外面、鏡頭還在裡面：不要隔著門楣看
    const door = (1 - inside) * smooth(HALL.z1 - 1, HALL.z1 + 0.6, at.z);
    if (at.y > 3.4) at.y += (3.4 - at.y) * door;
  }
  if (me.x < CAFE.x1 + 0.2 && me.z < CAFE.z0 && me.z > CAFE.z1) {
    at.x = Math.max(CAFE.x0 + 1, at.x);
    at.z = Math.min(CAFE.z0 - 0.6, Math.max(CAFE.z1 + 0.6, at.z));
    if (at.x < CAFE.x1 + 1) at.y = Math.min(CAFE.h - 0.7, at.y);
  }
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-3, 4, -34],
  shadow: [52, 36],
  far: 640,
  farBlur: 0.3,
  sitRange: 3.4,
  start: 1.4,
  end: LENGTH - 2,
  margin: () => 0.5,
  stepY,
  lookUp: (s) => 0.55 * (1 - smooth(20, 26, s)) + 0.4 * smooth(26, 32, s) * (1 - smooth(48, 56, s)),
  gaze: () => 2.4,
  lampColor: '#ffb469',
  nightDust: '#ffd9a0',
  dayDust: '#fff0d4',
  visitors: { shirts: [1, 3, 5], from: 25, span: 34, lat: 2.4 },
  beams: 0,
  confine: indoors,
  build,
};
