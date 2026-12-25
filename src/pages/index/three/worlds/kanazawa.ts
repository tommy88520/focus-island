// 金澤：東茶屋街（紅褐色細格子的茶屋、金箔店）→ 梅之橋 → 兼六園園門 → 曲水和苔地 → 霞之池南岸，正對徽軫燈籠和雪吊的唐崎松。
// 晚秋雨後的早晨；晚上茶屋的格子透出暖光，兼六園由下往上打燈。
import {
  AdditiveBlending, Color, DynamicDrawUsage, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Vector3, type Material,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, lantern, tuft } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { Machi, addMachi, clothTexture, lanternTexture, machiya, plainHouse, signTexture } from '../machiya';
import { smooth } from '../path';
import { mountain } from '../sea';
import { barkTexture, cutout, fernTexture, forestTexture, grassTexture, greenTexture, mapleTexture, paint, pick, stoneTexture, woodTexture } from '../textures';
import {
  GREENS, ORANGE, RED, RINGS, Ropes, Town, UpLights, blindTexture, buildStreet, castle, cat, catTail, duck, endai, flowMaterial, gasLamp, gate, goldMaterial, goldShop, ground, heron, karasaki, koiGeometry, kotoji, latticeMaterial, litter,
  mirrorOn, mossTexture, newGarden, newSky, nijiBridge, pavilion, paving, pineTexture, pondWater, riverBanks, rock, ropeMaterial, skyDome, slabTexture, stand, streamGeometry, tree, wetGravel, wetStone, willow, willowMaterial, woodBridge, yukiPine,
  type Spot,
} from './kanazawaBuild';
import { BRIDGE, GATE_S, ISLAND, KOTOJI, LENGTH, PATH, PINE, PLAZA_S, RIVER, STREAM, STREET, frameAt, halfWidth, heightAt, landAt, nearest, pondIn, stepY, stream, streamY, toWorld } from './kanazawaPath';

const DAY: Mood = { sun: '#ffe7c0', sunI: 4.2, sky: '#dce9f6', ground: '#8c8a72', hemi: 2.75, fog: '#d9e4e4', fogD: 0.0062, top: '#7fb0d8', horizon: '#e6eeea', exposure: 0.96, bloom: 0.42, fill: 0.95 };
const NIGHT: Mood = { sun: '#93abf0', sunI: 0.75, sky: '#4c62a8', ground: '#33343e', hemi: 1.15, fog: '#18244a', fogD: 0.0058, top: '#0a1436', horizon: '#26386a', exposure: 1.1, bloom: 0.7, fill: 0.2 };
const SUN: [number, number, number] = [0.5, 0.64, 0.58];

const TALL = [['兼六園', '#b5b0a5', '#2c2a26'], ['金箔', '#17120f', '#f2cb5c'], ['甘味', '#4a2a20', '#f2e2c4'], ['棒茶', '#4a2a20', '#f2e2c4'], ['九谷', '#4a2a20', '#f2e2c4'], ['地酒', '#4a2a20', '#f2e2c4'], ['茶屋', '#4a2a20', '#f2e2c4'], ['茶店', '#efe4cc', '#4a2a1c']] as const;
const WIDE = [['金箔屋', '#17120f', '#f2cb5c'], ['御茶店', '#efe2c6', '#4a2a1c'], ['金箔屋', '#17120f', '#f2cb5c'], ['御茶店', '#efe2c6', '#4a2a1c']] as const;
const NOREN = [['松', '#3b3560', '#efe6d4'], ['金箔', '#17120f', '#f2cb5c'], ['甘', '#36573f', '#f2ead4'], ['棒茶', '#6e3a24', '#f4e6cc'], ['九谷', '#28506a', '#f2ead4'], ['酒', '#33383e', '#f0e8d6'], ['梅', '#7a2c3c', '#f6e8dc'], ['茶', '#e8dcc0', '#5a2e1e']] as const;
const FLAGS = [['御茶', '#efe4cc', '#2f5d3a'], ['抹茶', '#3f6a3a', '#fff6e0']] as const;
const LANTERNS = [['茶', '#3a2420'], ['金', '#7a5410'], ['兼', '#2c2a26'], ['松', '#2f4a34']] as const;

function softTexture() {
  return cutout(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const k = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); c.fillStyle = `rgba(255,255,255,${(k * k * (3 - 2 * k)).toFixed(3)})`; c.fillRect(x, y, 1, 1); }
  }, 1));
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, leafy, lampsAt, solid, time, lampMat, mobile } = kit;
  const r = seeded(573);
  const seats: SeatSpot[] = [];

  // ── 東茶屋街 ──
  const t = new Town(lampsAt);
  buildStreet(t);
  for (const [s, side] of [[4.4, 1], [13.6, -1], [19.6, 1], [28.6, -1], [35.4, 1]] as const) gasLamp(t, solid, s, side * 2.72);
  const leafShop = goldShop(t, solid);
  const slabs = new Geo(0.62);
  paving(slabs, r);
  // 緣台：左邊坐著往街裡看；右邊坐著往回看，斜對面是金箔店
  const pair = (first: number, s: number, side: -1 | 1, yaw: number, view: Omit<SeatSpot['view'], 'yaw'>) => {
    const q = toWorld(s, side * 3.0);
    const face = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    endai(t, q.x, 0, q.z, face, side < 0 ? null : '#7a2c3c', solid).forEach((v, i) => seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view: { yaw, ...view } }));
  };
  pair(6, 8.1, -1, -0.3, { dist: 4.6, up: 1.05, aim: 1.55 });
  pair(8, 26, 1, Math.PI - 0.3, { dist: 4.6, up: 1.05, aim: 1.55 });

  // 街後面的房子、河邊的房子
  const WALLS = ['#a5674a', '#c8b494', '#8d5a44', '#d8ccb4', '#9a7258'];
  const TONES = ['#4a4c53', '#44464d', '#55575e'];
  for (const e of [-1, 1]) for (let k = 0; k < 4; k += 1) for (let j = 0; j < 7; j += 1) {
    const [x, z] = [e * (17.4 + k * 11.5 + r() * 1.2), 40 - j * 8.4 - r() * 0.6];
    if (z < -9) continue;
    t.at(x, 0, z - 3, r() < 0.5 ? Math.PI : 0);
    t.push(0, 0, 3);
    plainHouse(t, 8.6 + r() * 1.6, 5.6 + r(), r() < 0.7 ? 2 : 1, pick(WALLS, r()), pick(TONES, r()), r);
    t.pop();
  }
  for (const x of [-54, -44, -34.5, -25, 25, 34.5, 44, 54]) { t.at(x, 0, -11.4, Math.PI); plainHouse(t, 8.4, 5.4, 2, pick(WALLS, r()), pick(TONES, r()), r); }

  // ── 梅之橋、淺野川 ──
  woodBridge(t, solid, r);
  const bank = new Geo(0.62);
  riverBanks(bank, r);
  castle(t, -21, 6, -99, 0.35);

  // ── 兼六園 ──
  const g = new Machi(lampsAt);
  const p = newGarden();
  const stone = new Geo(0.62);
  const wood = new Geo(1.2);
  const lampG = new Geo();
  const fallen = new Geo();
  const ropes = new Ropes();
  gate(g, GATE_S);
  // 門兩邊的土牆、河邊的矮樹籬
  for (const e of [-1, 1]) for (let i = 0; i < 9; i += 1) {
    const s = GATE_S;
    const f = frameAt(s);
    const lat = e * (2.6 + 1.5 + i * 3);
    const q = toWorld(s, lat);
    g.at(q.x, 0.18, q.z, Math.atan2(-f.tx, -f.tz));
    wallPiece(g, 3);
  }
  kotoji(stone, lampG, r);
  lampsAt.push({ x: KOTOJI.x, y: 2.6, z: KOTOJI.z + 0.9, r: 0.8 });
  nijiBridge(stone, r);
  pavilion(g, 4.4, -92.6, 0.72);
  karasaki(p, wood, ropes, PINE.x, PINE.z, r);
  for (const [x, z, H] of [[33.6, -96.2, 3.1], [38.6, -106.6, 4.6], [27.4, -57.4, 3.9], [13.2, -40.6, 4.2], [-3.6, -42.4, 4], [35.6, -68.4, 4], [9.4, -72.6, 4.4], [-1.6, -106.5, 4.8]] as const) yukiPine(p, wood, ropes, x, z, H, r);

  // 茶店：紅傘、紅毛氈的緣台（座位 4、5）
  const TEA = 77;
  stand(g, TEA, -8.1, 0.98, Math.PI / 2);
  machiya(g, { w: 6.6, depth: 4.2, floors: 1, wood: '#7a5a44', wall: '#d8c39a', tone: '#5a5c62', bays: ['koshi', 'shop', 'door'], noren: 7, goods: 'wagashi', lanterns: 2, lanternKind: 3, board: 1, boardW: 1.9, sides: true, seed: 12 });
  {
    const f = frameAt(TEA - 0.4);
    const q = stand(g, TEA - 0.4, -3.75, heightAt(TEA) + 0.02, Math.PI / 2);
    const face = Math.atan2(-f.tx, -f.tz) + Math.PI / 2;
    g.redBench();
    [0.45, -0.45].forEach((dx, i) => { const v = g.world(dx, 0.49, 0); seats.push({ index: 4 + i, x: v.x, y: v.y, z: v.z, face, view: { yaw: Math.atan2(f.tx, -f.tz) + 0.3, dist: 4.4, up: 1.1, aim: 1.35 } }); });
    g.nodate(1.75, -0.35, 0, 1.45, 2.6);
    g.light(1.2, 1.9, 0.4, 0.8);
    solid.push({ ...q, r: 0.95 });
    const u = g.world(1.75, 0, -0.35);
    solid.push({ x: u.x, z: u.z, r: 0.35 });
  }

  // 霞之池南岸：兩張石椅，正對徽軫燈籠和唐崎松
  const benchAt = (x: number, z: number, first: number, yaw: number) => {
    const y = heightAt(LENGTH) + 0.0;
    const face = Math.PI - yaw;
    stone.at(x, y, z, face);
    stone.box(0, 0.42, 0, 2.05, 0.15, 0.62, { color: '#b9b4a8', ao: 0.85 });
    for (const s of [-1, 1]) { stone.box(s * 0.68, 0.17, 0, 0.3, 0.38, 0.5, { color: '#8f8a80', ao: 0.7 }); }
    [0.46, -0.46].forEach((dx, i) => { const v = new Vector3(dx, 0.495, 0.02).applyMatrix4(stone.m); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view: { yaw, dist: 4.6, up: 1.25, aim: 1.5 } }); });
    const [c, n] = [Math.cos(face), Math.sin(face)];
    for (const k of [-0.62, 0.62]) solid.push({ x: x + c * k, z: z - n * k, r: 0.62 });
  };
  benchAt(18.1, -71.5, 0, 0.06);
  benchAt(23.7, -71.5, 2, -0.13);
  for (const [x, z] of [[15.9, -72.4], [26.3, -72.4], [15.2, -66.4], [26.9, -66.2]] as const) { g.at(x, heightAt(LENGTH) - 0.04, z, 0.1); g.andon(0, 0, 0, 0.55); g.light(z > -70 ? (21 - x) * 0.25 : 0, 0.9, 0.2, 1.1); solid.push({ x, z, r: 0.35 }); }

  // 廣場上的石板：不規則的幾塊，通到池邊
  for (let i = 0; i < 26; i += 1) {
    const [x, z] = [21 + ((i % 3) - 1) * 0.98 + (r() - 0.5) * 0.24, -64.8 - Math.floor(i / 3) * 0.95 + (r() - 0.5) * 0.2];
    stone.at(x, heightAt(PLAZA_S + 4) - 0.02, z, r() * 3, 0, 0);
    stone.cyl(0, -0.28, 0, 0.5, 0.47, 0.3, 6 + (i % 3), pick(['#b3aea2', '#a7a297', '#bdb8ac'], r()), 0.7, pick(['#bcb7ab', '#aca79b', '#c4bfb3'], r()));
  }

  // 石燈籠、矮行燈、曲水的踏石（雁行橋）
  for (const [s, lat, k] of [[62.4, -3.4, 1.25], [71, -2.75, 1.1], [83.4, -2.8, 1.25], [91, 3.4, 1.15]] as const) {
    const q = toWorld(s, lat);
    const y = landAt(q.x, q.z);
    const f = frameAt(s);
    stone.at(q.x, y, q.z, Math.atan2(-f.tx, -f.tz));
    lantern(stone, lampG, { x: q.x, y, z: q.z, ry: 0 }, lampsAt, k);
    solid.push({ ...q, r: 0.6 });
  }
  for (const [s, lat] of [[66.6, 2.35], [87.4, -2.3]] as const) { stand(g, s, lat, heightAt(s) - 0.05); g.andon(0, 0, 0, 0.5); solid.push({ ...toWorld(s, lat), r: 0.3 }); }
  for (let i = 0; i < 9; i += 1) {
    const q = toWorld(69.3 + (i % 2) * 0.5 + i * 0.1, 2.35 + i * 0.52);
    const w = stream(q.x, q.z);
    stone.at(q.x, w.d < 1.6 ? streamY(w.u) + 0.02 : landAt(q.x, q.z) - 0.04, q.z, i);
    stone.cyl(0, -0.5, 0, 0.36, 0.34, 0.62, 6, '#aaa598', 0.6, i % 3 ? '#b8b3a6' : '#a3a888');
  }

  // ── 石頭：池邊、島上、曲水兩邊 ──
  const placed: Spot[] = [];
  for (let i = 0; i < 9000 && placed.length < 190; i += 1) {
    const [x, z] = [-2 + r() * 49, -72 - r() * 36];
    const w = pondIn(x, z);
    if (Math.abs(w + 0.05) > 0.22) continue;
    // 南岸正中間放矮一點的，不擋到坐著的人
    const front = z > -77.5 && x > 13 && x < 28;
    const k = front ? 0.3 + r() * 0.16 : 0.34 + r() * r() * 0.75;
    if (placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + k) * 0.92) || Math.hypot(x - KOTOJI.x, z - KOTOJI.z) < 1.3 || (Math.abs(x - 29.2) < 1.6 && z > -83 && z < -74)) continue;
    placed.push({ x, z, r: k });
    rock(stone, x, 0.0, z, k, front ? 0.2 : k * (0.6 + r() * 0.5), k * (0.7 + r() * 0.4), r, 0.45);
  }
  for (const [x, z, w, h] of [[30.6, -94.6, 0.9, 1.5], [31.8, -93.6, 0.7, 0.8], [35.2, -94.6, 0.9, 0.9], [36, -96.4, 0.7, 1.2], [29.6, -96.2, 0.8, 0.7], [33, -93.2, 0.5, 0.5]] as const) rock(stone, x, landAt(x, z), z, w, h, w * 0.8, r, 0.4);
  for (let i = 0; i + 1 < STREAM.length; i += 1) for (let k = 0; k < 7; k += 1) {
    const [[ax, az], [bx, bz]] = [STREAM[i]!, STREAM[i + 1]!];
    const e = k % 2 ? 1 : -1;
    const len = Math.hypot(bx - ax, bz - az);
    const u = (k + r()) / 7;
    const off = e * (0.95 + r() * 0.35);
    const [x, z] = [ax + (bx - ax) * u - ((bz - az) / len) * off, az + (bz - az) * u + ((bx - ax) / len) * off];
    if (pondIn(x, z) > -0.6) continue;
    const q = 0.16 + r() * r() * 0.4;
    rock(stone, x, streamY(stream(x, z).u) - 0.02, z, q, q * 0.8, q * 0.8, r, 0.55);
    if (r() < 0.5) tuft(p.grass, r, x + r() - 0.5, landAt(x, z) - 0.03, z + r() - 0.5, 0.7, 0.4 + r() * 0.3, pick(['#ffffff', '#fff2b8', '#e6f0c0'], r()), 3);
    if (r() < 0.22) tuft(p.fern, r, x + r() - 0.5, landAt(x, z) - 0.03, z + r() - 0.5, 0.9, 0.5, '#ffffff', 3);
  }
  { const [x, z] = STREAM[0]!; for (const [dx, dz, w, h] of [[-0.8, 0.5, 0.8, 1], [0.9, 0.6, 0.9, 1.3], [0.1, 1.1, 1, 1.6], [-1.3, -0.4, 0.5, 0.6]] as const) rock(stone, x + dx, landAt(x + dx, z + dz), z + dz, w, h, w * 0.8, r, 0.5); }

  // 池邊矮矮的竹欄：一個一個半圓
  for (let x = 13.6; x < 27.6; x += 0.62) {
    let z = -72.4;
    while (z > -76 && pondIn(x, z) < -0.42) z -= 0.05;
    wood.at(x, landAt(x, z), z, 0.06);
    const n = 7;
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
      const [x0, y0, x1, y1] = [-Math.cos(a) * 0.36, Math.sin(a) * 0.36, -Math.cos(b) * 0.36, Math.sin(b) * 0.36];
      wood.quad([[x0 * 0.94, y0 * 0.94, 0.02], [x1 * 0.94, y1 * 0.94, 0.02], [x1, y1, 0.02], [x0, y0, 0.02]], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], ['#a8975c'], [1]);
      wood.quad([[x0, y0, -0.02], [x1, y1, -0.02], [x1 * 0.94, y1 * 0.94, -0.02], [x0 * 0.94, y0 * 0.94, -0.02]], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], ['#8a7a48'], [1]);
      wood.quad([[x0, y0, 0.02], [x1, y1, 0.02], [x1, y1, -0.02], [x0, y0, -0.02]], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], ['#bcaa6c'], [1]);
    }
  }

  // ── 樹 ──
  const busy: Spot[] = [
    { x: PINE.x, z: PINE.z, r: 7.4 }, { x: 4.4, z: -92.6, r: 5.2 }, { ...toWorld(TEA, -9.5), r: 5.2 }, { x: -21, z: -99, r: 12 },
    { x: 38.6, z: -106.6, r: 3.4 }, { x: 27.4, z: -57.4, r: 2.8 }, { x: 13.2, z: -40.6, r: 3 }, { x: -3.6, z: -42.4, r: 3 }, { x: 35.6, z: -68.4, r: 3 }, { x: 9.4, z: -72.6, r: 3.2 }, { x: -1.6, z: -106.5, r: 3.4 },
  ];
  busy.push({ ...toWorld(TEA - 0.4, -3.6), r: 4.6 }, { ...toWorld(TEA + 3, 3), r: 3 });
  const trees: Spot[] = [];
  const plant = (kind: 'maple' | 'green', x: number, z: number, H: number, spread: number, tones: readonly string[]) => {
    tree(p, kind, x, z, H, spread, tones, r);
    trees.push({ x, z, r: spread });
    if (kind === 'maple') for (let i = 0; i < 46; i += 1) {
      const [a, d] = [r() * 6.3, Math.sqrt(r()) * (spread + 1.1)];
      const [fx, fz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
      if (pondIn(fx, fz) > -0.3 || stream(fx, fz).d < 1.3) continue;
      litter(fallen, fx, landAt(fx, fz) + 0.03, fz, r);
    }
  };
  // 主角的紅葉：小岬上（燈籠後面）、對岸、曲水旁、園門裡
  for (const [x, z, H, sp, tones] of [
    [32.8, -85.6, 5.4, 2.7, RED], [18.6, -108.2, 7, 3.1, RED], [25, -109.4, 6.2, 2.8, ORANGE], [30.6, -110.4, 7.2, 3.2, RED], [41.6, -92.4, 6.4, 3, ORANGE], [0.4, -82, 6, 2.8, RED],
    [6.2, -36.2, 5.6, 2.5, RED], [16.4, -45.4, 6, 2.8, ORANGE], [23.2, -50.6, 5.8, 2.7, RED], [2.4, -52.6, 5.8, 2.6, RED], [10.4, -61.6, 6, 2.7, ORANGE], [31.8, -61.4, 5.8, 2.6, RED], [-4.6, -34.6, 5.2, 2.3, ORANGE], [39.6, -78, 5.8, 2.6, RED],
  ] as const) plant('maple', x, z, H, sp, tones);
  const free = (x: number, z: number, pad: number) => {
    const n = nearest(x, z);
    if (n.dist < halfWidth(n.s) + pad + (n.s > 86 ? 3 : 1.1) || pondIn(x, z) > -(0.9 + pad * 0.7) || stream(x, z).d < 1 + pad * 0.6) return false;
    if (z > -30.5 || (z < -74 && z > -101 && x > 24 && x < 46)) return false;
    return !busy.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + pad * 0.8);
  };
  for (let i = 0; i < 2600 && trees.length < 118; i += 1) {
    const [x, z] = [-24 + r() * 88, -32 - r() * 98];
    const sp = 2 + r() * 1.3;
    if (!free(x, z, sp) || trees.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + sp) * 0.72)) continue;
    const k = r();
    if (k < 0.24) plant('maple', x, z, 5 + r() * 2, sp, k < 0.14 ? RED : ORANGE); else plant('green', x, z, 5.6 + r() * 3.4, sp, pick(GREENS, r()));
  }
  // 遠一點的林子：一大團一大團
  for (let i = 0; i < 520; i += 1) {
    const [x, z] = [-82 + r() * 190, -30 - r() * 140];
    if (x > -20 && x < 62 && z > -122) continue;
    const k = 2.4 + r() * 2.2;
    const n = r();
    blob(n < 0.2 ? p.maple : p.green, { x, y: Math.max(0, landAt(x, z)) + k * 1.1, z, rx: k, ry: k * 0.95, n: 13, size: k * 1.05, tones: n < 0.1 ? RED : n < 0.2 ? ORANGE : pick(GREENS, r()) }, r, 0.55);
  }
  // 對岸和林子裡的矮樹叢：地面才不會空空的
  for (let i = 0; i < 420; i += 1) {
    const [x, z] = [-22 + r() * 84, -34 - r() * 92];
    const n = nearest(x, z);
    if (n.dist < halfWidth(n.s) + 6 || pondIn(x, z) > -1.6 || stream(x, z).d < 2 || (z < -76 && z > -100 && x > 24 && x < 46) || busy.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
    const k = 0.6 + r() * 0.7;
    blob(r() < 0.1 ? p.maple : p.green, { x, y: landAt(x, z) + k * 0.4, z, rx: k * 1.15, ry: k * 0.7, n: 12, size: k * 0.95, tones: r() < 0.1 ? ORANGE : pick(GREENS, r()) }, r, 0.55);
  }
  // 城樓石垣前面的一排樹：從池畔看過去只露出上半截
  for (const [lx, lz] of [[-11, 9], [-6, 10], [-1, 9.4], [4, 10], [9, 9.4], [14, 8.4], [15, 3], [15.4, -2.4], [14.6, -7.6]] as const) {
    const [x, z] = [-21 + lx * Math.cos(0.35) + lz * Math.sin(0.35), -99 - lx * Math.sin(0.35) + lz * Math.cos(0.35)];
    const y = landAt(x, z);
    for (const [top, k] of [[4, 3.6], [8.6, 3.5], [12.2, 2.7]] as const) if (top > y + 0.5) blob(p.green, { x, y: top + r() * 0.8, z, rx: k, ry: k * 0.9, n: 20, size: k * 0.8, tones: pick(GREENS, r()) }, r, 0.55);
  }
  // 修剪得圓圓的杜鵑、草
  for (let i = 0; i < 520; i += 1) {
    const [x, z] = [-8 + r() * 54, -30 - r() * 80];
    const n = nearest(x, z);
    const d = n.dist - halfWidth(n.s);
    if (d < 0.75 || d > 9 || pondIn(x, z) > -0.8 || stream(x, z).d < 1.5 || busy.some((q) => Math.hypot(q.x - x, q.z - z) < q.r * 0.75)) continue;
    if (n.s > 90 && d < 2) continue;
    const y = landAt(x, z);
    if (i % 5 === 0) { const k = 0.45 + r() * 0.35; blob(p.green, { x, y: y + k * 0.42, z, rx: k, ry: k * 0.72, n: 18, size: k * 0.95, tones: pick(GREENS, r()) }, r, 0.62); } else if (i % 5 < 3) tuft(p.fern, r, x, y - 0.03, z, 0.7 + r() * 0.3, 0.4 + r() * 0.2, '#ffffff', 3); else tuft(p.grass, r, x, y - 0.03, z, 0.6, 0.25 + r() * 0.3, pick(['#ffffff', '#fff2b8', '#e6f0c0'], r()), 3);
  }
  // 路上、廣場上零星的落葉；茶屋街只有牆腳幾片
  for (let i = 0; i < 420; i += 1) {
    const s = 51 + r() * (LENGTH - 51);
    const q = toWorld(s, (r() * 2 - 1) * (halfWidth(s) + 0.2));
    litter(fallen, q.x, Math.max(heightAt(s), landAt(q.x, q.z)) - 0.04, q.z, r);
  }
  for (let i = 0; i < 70; i += 1) { const e = r() < 0.5 ? -1 : 1; litter(fallen, e * (2.5 + r() * 0.8), 0.03, 24 - r() * 36, r); }

  // ── 柳樹：街口、河的兩岸 ──
  const strands = new Geo();
  const wp = newGarden();
  willow(wp, strands, 5.6, -13.6, 6.8, 2.6, r, 0, 1.6);
  for (const [x, z] of [[-6.8, -14], [-17, -13.8], [13.4, -14], [24, -13.9]] as const) willow(wp, strands, x, z, 6 + r(), 2.7, r, 0, 0.9);
  for (const [x, z] of [[-9.2, -27.6], [7.4, -27.6], [-15.6, -27.8], [17.6, -27.6]] as const) willow(wp, strands, x, z, 5.6 + r(), 2.5, r, 0.1, 0.6);
  // 街上那棵：樹腳一圈石頭
  willow(wp, strands, 3.05, 11.9, 6.2, 1.75, r, 0, 2.55);
  bank.at(3.05, 0, 11.9);
  bank.cyl(0, -0.1, 0, 0.55, 0.52, 0.34, 10, '#a5a39e', 0.7, '#6f8a42');
  solid.push({ x: 3.05, z: 11.9, r: 0.72 });

  // ── 夜間點燈 ──
  const up = new UpLights();
  up.add(13.6, 0.2, -97.6, 13, '#ffd08a', 2.5);
  up.add(7, 0.6, -99, 11, '#ffc67a', 1.7);
  up.add(18.6, 0.8, -105.6, 8.5, '#ffb878', 2.2);
  up.add(26.6, 0.8, -107, 9, '#ffae5c', 2.4);
  up.add(33.4, 0.8, -108, 8.5, '#ffb070', 2.0);
  up.add(ISLAND.x - 0.6, 0.6, ISLAND.z + 2.2, 6.5, '#ffd596', 1.9);
  up.add(33.6, 0.5, -84, 7, '#ffb476', 2.1);
  up.add(KOTOJI.x - 0.9, 0.5, KOTOJI.z + 2.2, 5.2, '#ffe0b0', 1.9);
  up.add(41, 0.8, -90, 8, '#ffb060', 2);
  up.add(27.4, 0.9, -55.6, 6.5, '#ffce8a', 1.9);
  up.add(15.6, 1, -43.6, 9, '#ffa85a', 2.2);
  up.add(4.4, 1, -38, 7.5, '#ffb878', 1.9);
  up.add(3, 1, -50.4, 8, '#ffb070', 1.8);
  up.add(0.6, 0.8, -84, 9, '#ffa04e', 1.9);

  // ── 材質、放進場景：街（不進倒影）──
  const atlas = () => ({ sign: signTexture(TALL, WIDE), cloth: clothTexture(NOREN, FLAGS), lantern: lanternTexture(LANTERNS) });
  const townNight = addMachi(kit, t, atlas());
  const lattice = latticeMaterial(kit);
  add(t.lattice.build(), lattice.mat);
  const blindTex = blindTexture();
  const blind = lambert(blindTex, { emissive: new Color('#ff9c48'), emissiveMap: blindTex });
  add(t.blind.build(), blind);
  const gold = goldMaterial(kit);
  add(t.gold.build(), gold, false);
  add(t.flame.build(), lampMat, false, false);
  const sky = newSky(time);
  add(slabs.build(), wetStone(kit, sky, slabTexture()), false);
  add(bank.build(), lambert(stoneTexture()), false);
  add(ground(false), kit.groundMat(forestTexture(), wetGravel()), false);
  kit.addPlants(wp);
  add(strands.build(), willowMaterial(kit));

  // 園子（倒影裡看得到）
  const before = new Set(scene.children);
  const gardenNight = addMachi(kit, g, atlas());
  const put = (x: Geo, m: Material, cast = true) => { if (!x.empty) add(x.build(), m, cast); };
  put(p.bark, up.lit(thin(lambert(barkTexture()), 'kz-bark'), 0.4));
  put(p.pine, up.lit(leafy(pineTexture(), 0.022), 0.5));
  put(p.maple, up.lit(leafy(mapleTexture(), 0.035), 0.62));
  put(p.green, up.lit(leafy(greenTexture(), 0.031), 0.4));
  put(p.fern, up.lit(leafy(fernTexture(), 0.024), 0.4), false);
  put(p.grass, up.lit(leafy(grassTexture(), 0.028), 0.4), false);
  put(stone, up.lit(lambert(stoneTexture()), 0.25));
  put(wood, up.lit(thin(lambert(woodTexture()), 'kz-pole'), 0.5));
  put(fallen, keep(new MeshLambertMaterial({ vertexColors: true, side: 2 })), false);
  add(ground(true), up.lit(kit.groundMat(mossTexture(), wetGravel()), 0.3), false);
  put(lampG, lampMat, false);
  const rope = ropeMaterial(kit);
  add(ropes.build(), rope, false, false);
  const hills = new Geo();
  const HILL = ['#8fa68c', '#9fb088', '#b8a878', '#94a98f', '#b89a74', '#86a090'];
  for (const [x, z, w, h, st, ry, seed] of [[20, -262, 62, 36, 2.1, 0.1, 5], [-90, -226, 60, 42, 1.8, 0.4, 6], [128, -218, 62, 44, 1.8, -0.4, 7], [-160, -120, 54, 34, 1.7, 1.3, 8], [190, -90, 56, 36, 1.7, -1.3, 9]] as const) mountain(hills, x, z, -4, w, h, st, ry, HILL, seed);
  add(hills.build(), lambert(forestTexture()), false, false);
  for (const c of scene.children) if (!before.has(c)) mirrorOn(c);
  const back = new Geo();
  for (const [x, z, w, h, seed] of [[-60, 190, 60, 30, 10], [70, 180, 60, 34, 11]] as const) mountain(back, x, z, -4, w, h, 2, 0.2, HILL, seed);
  add(back.build(), lambert(forestTexture()), false, false);

  // ── 天空、水 ──
  const dome = skyDome(kit, sky);
  const pond = pondWater(kit, sky);
  const river = flowMaterial(kit, sky, 0.9);
  const riverG = keep(new PlaneGeometry(300, RIVER.z0 - RIVER.z1));
  riverG.rotateX(-Math.PI / 2);
  riverG.translate(0, RIVER.y, (RIVER.z0 + RIVER.z1) / 2);
  { const [q, uv] = [riverG.getAttribute('position'), riverG.getAttribute('uv')]; for (let i = 0; i < q.count; i += 1) uv.setXY(i, q.getX(i), q.getZ(i)); }
  scene.add(new Mesh(riverG, river));
  const brook = flowMaterial(kit, sky, 1.15);
  scene.add(new Mesh(keep(streamGeometry()), brook));

  // ── 會動的：鯉魚、鴨子、蒼鷺、貓、金箔屑、薄霧 ──
  const plain = up.lit(keep(new MeshLambertMaterial({ vertexColors: true })), 0.5);
  const dummy = new Object3D();
  const KOI = 9;
  const koi = new InstancedMesh(keep(koiGeometry()), keep(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6 })), KOI);
  // 畫在水面後面：隔著水還是看得到
  koi.renderOrder = 2;
  koi.frustumCulled = false;
  koi.instanceMatrix.setUsage(DynamicDrawUsage);
  ['#f0642c', '#ffffff', '#f28a34', '#ffd9c8', '#e84a26', '#f6c060', '#ffffff', '#f0642c', '#3a3a44'].forEach((c, i) => koi.setColorAt(i, new Color(c)));
  scene.add(koi);
  keep(koi);
  const mover = (geo: Geo) => { const m = new Mesh(keep(geo.build()), plain); m.castShadow = false; mirrorOn(m); scene.add(m); return m; };
  const ducks = [true, false, true].map((d) => { const q = new Geo(); duck(q, d); return mover(q); });
  const DUCKS = [{ x: 19.4, z: -82.5, a: 3.2, b: 1.6, v: 0.09, p: 0 }, { x: 19.6, z: -82.4, a: 3.2, b: 1.6, v: 0.09, p: -0.5 }, { x: 27.5, z: -91.5, a: 2.2, b: 2.4, v: -0.075, p: 1 }];
  const bird = new Geo();
  heron(bird);
  const egret = mover(bird);
  egret.position.set(35.9, landAt(35.9, -93.6) + 0.05, -93.7);
  egret.scale.setScalar(1.15);

  const cats = new Geo();
  const tails: { mesh: Mesh; ry: number; p: number }[] = [];
  const coat = building(null);
  const sitting = (x: number, y: number, z: number, ry: number, c: readonly [string, string, string], q: number) => {
    cats.at(x, y, z, ry);
    cat(cats, c);
    const m = new Mesh(keep(catTail(c[0], c[1]).build()), coat);
    m.position.set(x - Math.sin(ry) * 0.17, y, z - Math.cos(ry) * 0.17);
    scene.add(m);
    tails.push({ mesh: m, ry, p: q });
  };
  sitting(-2.55, 0.02, 24 - 13.4, 1.1, ['#f6f1e8', '#e09a4a', '#ffffff'], 0);
  sitting(2.75, 0.02, 24 - 31, -1.0, ['#3f3b3a', '#2a2726', '#f4efe6'], 2);
  sitting(20.6, heightAt(LENGTH) - 0.04, -73.1, Math.PI - 0.5, ['#e8a04a', '#c97a2c', '#fff2dc'], 4);
  { const q = toWorld(74.6, -2.5); sitting(q.x, heightAt(74.6) - 0.03, q.z, 0.4, ['#8a8a90', '#5c5c64', '#ecece8'], 6); }
  add(cats.build(), coat);

  const FLAKES = 70;
  const flakeMat = keep(new MeshBasicMaterial({ color: '#ffd35a', side: 2, transparent: true, depthWrite: false }));
  const flakes = new InstancedMesh(keep(new PlaneGeometry(0.036, 0.036)), flakeMat, FLAKES);
  flakes.frustumCulled = false;
  scene.add(flakes);
  keep(flakes);
  const flake = Array.from({ length: FLAKES }, () => ({ x: r(), y: r(), z: r(), p: r() * 9, v: 0.1 + r() * 0.14 }));

  const soft = keep(softTexture());
  const MIST = mobile ? 12 : 20;
  const plane = keep(new PlaneGeometry(1, 1));
  const mistMat = thin(keep(new MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, fog: false })), 'kz-mist', (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= smoothstep(9.0, 22.0, vHoleZ);'); });
  const mist = new InstancedMesh(plane, mistMat, MIST);
  mist.frustumCulled = false;
  mist.renderOrder = 3;
  scene.add(mist);
  keep(mist);
  const mistAt = Array.from({ length: MIST }, (_, i) => (i % 5 < 2
    ? { x: (r() - 0.5) * 44, y: RIVER.y + 1, z: -20.5 + (r() - 0.5) * 7, w: 9 + r() * 7, h: 1.7 + r(), p: r() * 9 }
    : { x: 4 + r() * 38, y: 0.75 + r() * 0.5, z: -95 - r() * 11, w: 9 + r() * 8, h: 2 + r() * 1.8, p: r() * 9 }));
  // 燈下面地上的光
  const poolMat = keep(new MeshBasicMaterial({ map: soft, color: '#ff9a48', transparent: true, opacity: 0.26, blending: AdditiveBlending, depthWrite: false }));
  const spots = lampsAt.map((l) => ({ l, n: nearest(l.x, l.z) })).filter(({ n }) => n.s > -6 && n.s < LENGTH + 1.5 && (n.s < BRIDGE.from - 1.5 || n.s > BRIDGE.to + 1) && n.dist < halfWidth(n.s) + 2.2);
  const pools = new InstancedMesh(plane, poolMat, spots.length);
  spots.forEach(({ l, n }, i) => {
    const room = n.s < 37 ? 3 : halfWidth(n.s);
    const q = toWorld(n.s, Math.max(-room, Math.min(room, n.lat)));
    dummy.position.set(q.x, heightAt(n.s) + 0.05, q.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(3.9 * l.r + 0.6, 3.9 * l.r + 0.6, 1);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  pools.computeBoundingSphere();
  scene.add(pools);
  keep(pools);

  const set = (m: { uniforms: Record<string, { value: unknown }> }, name: string, c: string) => (m.uniforms[name]!.value as Color).set(c);
  const wake = Array.from({ length: RINGS }, (_, i) => i * 0.9);
  return {
    shops: [doorAt(PATH, 0, 18.4, -1, { r: 2.2 })],
    seats,
    setNight(v) {
      townNight(v);
      gardenNight(v);
      lattice.glow.value = v ? 1.45 : 0.035;
      blind.emissiveIntensity = v ? 0.42 : 0.02;
      gold.emissiveIntensity = v ? 0.16 : 0.03;
      up.on.value = v ? 1 : 0;
      rope.userData.night.value = v ? 1 : 0;
      rope.color.set(v ? '#ffdf9c' : '#f6e8c0');
      sky.sTop.value.set(v ? '#0a1436' : '#6fa6d6');
      sky.sMid.value.set(v ? '#162452' : '#b4d0e4');
      sky.sHor.value.set(v ? '#26386a' : '#e9efe8');
      sky.sCloud.value.set(v ? '#26376a' : '#ffffff');
      sky.sShade.value.set(v ? '#1b2a58' : '#b9c8d4');
      sky.sNight.value = v ? 1 : 0;
      set(pond.mat, 'deep', v ? '#050a16' : '#26443f');
      set(pond.mat, 'shallow', v ? '#101c2a' : '#5f7a58');
      set(river, 'deep', v ? '#0c1830' : '#4c6f72');
      set(river, 'shallow', v ? '#22365c' : '#86a79e');
      set(brook, 'deep', v ? '#0c1626' : '#48635a');
      set(brook, 'shallow', v ? '#26364a' : '#93aa98');
      pools.visible = v;
      mistMat.color.set(v ? '#50659c' : '#f4f8f6');
      mistMat.opacity = v ? 0.07 : 0.2;
      flakeMat.color.set(v ? '#ffc040' : '#ffd968');
    },
    update(now, me, camera) {
      dome.position.copy(camera.position);
      // 過了園門才拍倒影
      pond.state.live = me.s > GATE_S + 2;
      for (const c of tails) c.mesh.rotation.y = c.ry + Math.sin(now * 1.1 + c.p) * 0.42 * (0.6 + 0.4 * Math.sin(now * 0.37 + c.p));
      for (let i = 0; i < KOI; i += 1) {
        const v = (i % 2 ? 1 : -1) * (0.13 + (i % 4) * 0.018);
        const a = now * v + i * 2.1;
        const [ra, rb] = [1.6 + (i % 3) * 1.1, 0.7 + (i % 4) * 0.28];
        const [x, z] = [21.2 + Math.cos(a) * ra + Math.sin(now * 0.07 + i) * 0.8, -77.4 + Math.sin(a) * rb];
        dummy.position.set(x, -0.1 - (i % 3) * 0.05, z);
        dummy.rotation.set(0, Math.atan2(-Math.sin(a) * ra * v, Math.cos(a) * rb * v) + Math.sin(now * 5 + i) * 0.16, 0);
        dummy.scale.setScalar(1.15 + (i % 3) * 0.18);
        dummy.updateMatrix();
        koi.setMatrixAt(i, dummy.matrix);
      }
      koi.instanceMatrix.needsUpdate = true;
      DUCKS.forEach((d, i) => {
        const a = now * d.v + d.p;
        const m = ducks[i]!;
        m.position.set(d.x + Math.cos(a) * d.a, 0.015 + Math.sin(now * 1.7 + i) * 0.012, d.z + Math.sin(a) * d.b);
        m.rotation.y = Math.atan2(-Math.sin(a) * d.a * d.v, Math.cos(a) * d.b * d.v) + Math.sin(now * 0.9 + i) * 0.06;
      });
      // 水面的圓圈：鴨子後面、偶爾鯉魚冒上來
      pond.rings.forEach((q, i) => {
        if (now - q.z < 4.4 + i * 0.3 || now < wake[i]!) return;
        const d = ducks[i];
        if (d) q.set(d.position.x, d.position.z, now, 0.8); else q.set(19 + ((Math.sin(now * 3.7 + i) + 1) / 2) * 4.6, -77.6 + Math.sin(now * 5.3) * 0.9, now, 1);
        wake[i] = now + 2 + i;
      });
      egret.rotation.y = -0.9 + 0.5 * smooth(-0.3, 0.3, Math.sin(now * 0.21));
      if (me.s < 40) flake.forEach((f, i) => {
        const k = (f.y + now * f.v * 0.32) % 1;
        dummy.position.set(leafShop[0] - 0.3 + f.x * 2.3 + Math.sin(now * 0.5 + f.p) * 0.3, 2.7 - k * 2.6, leafShop[2] + (f.z - 0.5) * 5.6 + Math.cos(now * 0.4 + f.p) * 0.3);
        dummy.rotation.set(now * (1 + f.x) + f.p, now * 1.7 + f.p, f.p);
        dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 1.6 ? 0.001 : 0.6 + f.z * 0.9);
        dummy.updateMatrix();
        flakes.setMatrixAt(i, dummy.matrix);
      });
      flakes.visible = me.s < 40;
      flakes.instanceMatrix.needsUpdate = true;
      const turn = Math.atan2(camera.position.x - me.x, camera.position.z - me.z);
      mistAt.forEach((m, i) => {
        dummy.position.set(m.x + Math.sin(now * 0.05 + m.p) * 2.6, m.y + Math.sin(now * 0.11 + m.p) * 0.15, m.z);
        dummy.rotation.set(0, turn, 0);
        dummy.scale.set(m.w, m.h, 1);
        dummy.updateMatrix();
        mist.setMatrixAt(i, dummy.matrix);
      });
      mist.instanceMatrix.needsUpdate = true;
    },
  };
}
// 園門兩邊的土牆：石頭牆腳、土黃的牆、一排瓦
function wallPiece(g: Machi, len: number): void {
  g.stone.box(0, 0.05, 0, len, 0.7, 0.62, { color: '#8f8b80', ao: 0.6, noBottom: true });
  g.plaster.box(0, 1.1, 0, len, 1.5, 0.4, { color: '#d8b888', ao: 0.8 });
  for (const y of [0.75, 1.15, 1.55]) g.plaster.box(0, y, 0, len, 0.05, 0.43, { color: '#f2e8d4' });
  for (const s of [0, 1]) { g.push(0, 0, 0, s * Math.PI); g.tiles(-len / 2, len / 2, [1.84, 0.5], [2.16, 0], '#55585f', { thick: 0.07, wood: '#5a4232' }); g.pop(); }
  g.roof.box(0, 2.2, 0, len, 0.14, 0.2, { color: '#55585f' });
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [12, 1, -38],
  shadow: [66, 46],
  far: 420,
  farBlur: 0.28,
  sitRange: 3.95,
  start: 1.4,
  end: LENGTH - 0.8,
  margin: (s) => 0.68 - 0.3 * smooth(36.5, 38.5, s) + 0.3 * smooth(PLAZA_S - 3, PLAZA_S, s),
  stepY,
  walled: { from: STREET.from, to: STREET.to + 1 },
  lampColor: '#ffbf78',
  nightDust: '#ffd9a0',
  // 坐在茶屋前面：鏡頭留在街上，不鑽進格子裡
  confine: (camera, me) => {
    if (me.s > 37 || camera.z < -12.6) return;
    camera.x = Math.max(-2.75, Math.min(2.75, camera.x));
  },
  visitors: { shirts: [2, 5, 3, 6], from: 5, span: 84, lat: 0.85 },
  leaves: ['#e2582f', '#f0943a', '#c8402a', '#f2bb4c'],
  beams: 0,
  build,
};
