// 屏東海生館：大廳（吊著的鯨鯊模型、水母缸、紀念品店）→ 台灣水域館的水族箱牆 → 海底隧道 → 大洋池的大玻璃。
// 座位是水族箱牆前的長椅、大洋池前的階梯（跟 2D 同一組）。水、魚、珊瑚的畫法在 aquariumBuild。
import { CatmullRomCurve3, Color, CylinderGeometry, Float32BufferAttribute, MeshBasicMaterial, Vector3 } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { place, type Lamp } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { pick, woodTexture } from '../textures';
import {
  Loop, SPINE, Soft, WHALE_LEN, aqua, archRing, archStrip, archWall, beams, bed, bubbles, carpetTexture, coral, endWall, floorTexture, glassMaterial, jellies, jellyWater, makeSea, panelTexture, plain, pose,
  ray, reefFish, rock, sandTexture, sardine, seaweed, shark, sign, signTexture, strip, swayMaterial, swimmers, turtle, waterShell, whale, whaleMaterial, type SignName, type Swim,
} from './aquariumBuild';
import { DROP, EDGES, GALLERY, HALL, LENGTH, LOBBY, OCEAN, PANE, PATH, POOL, TANK, TREAD, TUBE, at, confine, frameAt } from './aquariumPath';

const DAY: Mood = { sun: '#d8f0ff', sunI: 1.5, sky: '#def0ff', ground: '#92a6bc', hemi: 1.8, fog: '#1d5f8c', fogD: 0.004, top: '#0b3a66', horizon: '#1d5f8c', exposure: 1.02, bloom: 0.45, fill: 0.45 };
const NIGHT: Mood = { sun: '#6f9cff', sunI: 0.5, sky: '#5a86e0', ground: '#2c3f80', hemi: 0.85, fog: '#0a1d4c', fogD: 0.006, top: '#050d2a', horizon: '#0a1d4c', exposure: 1.12, bloom: 0.8, fill: 0.2 };

const vec = (s: number, lat: number, y: number) => new Vector3(...at(s, lat, y));
const fwd = (s: number): [number, number, number] => { const f = frameAt(s); return [f.tx, 0, f.tz]; };
const back = (s: number): [number, number, number] => { const f = frameAt(s); return [-f.tx, 0, -f.tz]; };
const right = (s: number): [number, number, number] => { const f = frameAt(s); return [-f.tz, 0, f.tx]; };
const left = (s: number): [number, number, number] => { const f = frameAt(s); return [f.tz, 0, -f.tx]; };
const UP: [number, number, number] = [0, 1, 0];
const DOWN: [number, number, number] = [0, -1, 0];

type Glow = Lamp & { c: Color };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time, mobile } = kit;
  const r = seeded(4242);
  const sea = makeSea(time);
  const few = mobile ? 0.5 : 1;
  const wall = new Geo(0.5);
  const lobbyFloor = new Geo(0.5);
  const hallFloor = new Geo(0.4);
  const galleryFloor = new Geo(0.4);
  const steps = new Geo(0.4);
  const tubeFloor = new Geo(0.5);
  // 沒有貼圖的東西、木頭、招牌、天花板的燈、引導燈、玻璃、水的盡頭
  const body = new Geo();
  const wood = new Geo(1.2);
  const signs = new Geo();
  const down = new Geo();
  const guide = new Geo();
  const glass = new Geo(0.25);
  const shell = new Geo();
  const toys = new Soft();
  const reef = new Soft();
  const weed = new Soft();
  const dayLamps: Glow[] = [];
  const nightLamps: Glow[] = [];
  const lamp = (s: number, lat: number, y: number, power: number, c: string, when: 'day' | 'night' | 'both' = 'both') => {
    const [x, , z] = at(s, lat, 0);
    const l: Glow = { x, y, z, r: power, c: new Color(c) };
    if (when !== 'night') dayLamps.push(l);
    if (when !== 'day') nightLamps.push(when === 'both' ? { ...l, r: power * 1.1 } : l);
  };
  const light = (s: number, lat: number, y: number, rad: number) => { const [x, , z] = at(s, lat, 0); down.at(x, y, z); down.cyl(0, -0.03, 0, rad, rad, 0.05, 10, '#ffffff'); down.quad([[-rad * 0.8, -0.03, -rad * 0.8], [rad * 0.8, -0.03, -rad * 0.8], [rad * 0.8, -0.03, rad * 0.8], [-rad * 0.8, -0.03, rad * 0.8]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1], DOWN); };

  // ═══ 大廳 ═══
  {
    const { from, to, lo, hi, top } = LOBBY;
    strip(lobbyFloor, from, to, [lo, 0], [hi, 0], UP, '#d2dadf', 0.5);
    strip(wall, from, to, [lo, 0], [lo, top], right(0), '#f6f0e4', 0.5, 100, [0.8, 0.8, 1, 1]);
    strip(wall, from, to, [hi, 0], [hi, top], left(0), '#f6f0e4', 0.5, 100, [0.8, 0.8, 1, 1]);
    strip(wall, from, to, [lo, top], [hi, top], DOWN, '#4a7ca6', 0.5);
    endWall(wall, from, lo, hi, 0, top, fwd(0), '#f6f0e4', 0.5);
    endWall(wall, to, lo, hi, 0, top, back(0), '#2f7fb0', 0.5, { lo: -3.5, hi: 3.5, top: 3.7 });
    // 牆上的波浪：兩層，一條一條高高低低
    for (const [k, tone, base] of [[0, '#3fa6d0', 1.75], [1, '#1f6ea6', 1.15]] as const) for (let s = from; s < to; s += 0.5) for (const side of [-1, 1]) {
      const h = base + Math.sin(s * 0.9 + k * 2 + side) * 0.26;
      place(PATH, body, s + 0.25, side * (hi - 0.03 - k * 0.04), 0);
      body.box(0, h / 2, 0, 0.06 + k * 0.05, h, 0.5, { color: tone, top: '#d8f6ff' });
    }
    for (const [k, tone, base] of [[0, '#3fa6d0', 1.75], [1, '#1f6ea6', 1.15]] as const) for (let x = 4.35; x < hi; x += 0.5) for (const side of [-1, 1]) {
      const h = base + Math.sin(x * 1.1 + k * 2 + side) * 0.26;
      place(PATH, body, from + 0.03 + k * 0.04, side * x, 0);
      body.box(0, h / 2, 0, 0.5, h, 0.06 + k * 0.05, { color: tone, top: '#d8f6ff' });
    }
    // 天花板的波浪板
    for (let s = from + 0.8; s < to; s += 0.95) { place(PATH, body, s, 0, 0); body.box(0, top - 0.45 - Math.sin(s * 0.55) * 0.3, 0, 12.6, 0.22, 0.07, { color: Math.floor(s) % 2 ? '#a8d8ee' : '#6fb8dc', ao: 0.8 }); }
    for (const s of [-5, -1, 3, 7, 11]) for (const lat of [-3.4, 3.4]) { light(s, lat, top - 0.9, 0.26); place(PATH, body, s, lat, 0); body.cyl(0, top - 0.9, 0, 0.03, 0.03, 0.9, 5, '#dfeaf2'); lamp(s, lat, 4.2, 1.35, '#ffd9a0', 'day'); }
    // 正門：霧面玻璃門、出口
    place(PATH, signs, from + 0.04, 0, 0);
    signs.m.multiply(signs.m.clone().identity().makeRotationY(Math.PI));
    for (const x of [-3, -1, 1, 3]) sign(signs, 'door', x, 1.5, 0, 2);
    sign(signs, 'exit', 0, 3.4, 0, 1.1);
    // 門楣上的大招牌、門框
    place(PATH, signs, to - 0.06, 0, 0);
    sign(signs, 'main', 0, 4.72, 0, 5.8);
    sign(signs, 'taiwan', 0, 3.93, 0, 2);
    place(PATH, body, to - 0.06, 0, 0);
    for (const x of [-3.5, 3.5]) body.box(x, 1.85, 0, 0.24, 3.9, 0.3, { color: '#e4f2f8', ao: 0.8 });
    body.box(0, 3.72, 0, 7.24, 0.16, 0.3, { color: '#e4f2f8' });
    // 地上的引導燈
    for (let s = -5; s < 36; s += 1.5) for (const lat of [-2.1, 2.1]) { if (s > 14 && lat > 0) continue; place(PATH, guide, s, lat, 0); guide.box(0, 0.006, 0, 0.07, 0.012, 0.5, { color: '#ffffff', noBottom: true }); }
  }
  // 水母圓柱缸
  const jelly: Parameters<typeof jellies>[1] = [];
  const cylWater = jellyWater(kit);
  const cylGlass = glassMaterial(kit, sea, 0.1);
  const RJ = 0.92;
  [3.4, 7.2, 11].forEach((s, i) => {
    const lat = 4.35;
    const c = vec(s, lat, 0);
    body.at(c.x, 0, c.z);
    body.cyl(0, 0, 0, RJ + 0.16, RJ + 0.1, 0.55, 24, '#dcebf4', 0.75, '#ffffff');
    body.cyl(0, 3.5, 0, RJ + 0.1, RJ + 0.16, 0.4, 24, '#dcebf4', 0.9, '#ffffff');
    guide.at(c.x, 0, c.z);
    guide.cyl(0, 0.44, 0, RJ + 0.135, RJ + 0.125, 0.06, 20, '#ffffff');
    const tube = new CylinderGeometry(RJ, RJ, 3.1, 24, 1, true).translate(c.x, 2.025, c.z);
    tube.setAttribute('color', new Float32BufferAttribute(new Array(tube.getAttribute('position').count * 3).fill(i / 3), 3));
    add(tube, cylWater, false, false);
    add(new CylinderGeometry(RJ + 0.02, RJ + 0.02, 3.1, 24, 1, true).translate(c.x, 2.025, c.z), cylGlass, false, false);
    for (let k = 0; k < 7; k += 1) jelly.push({ p: [c.x + (r() - 0.5) * 0.8, 1.0 + k * 0.3, c.z + (r() - 0.5) * 0.8], h: 0.5, size: 0.13 + r() * 0.12, hue: i / 3 + r() * 0.12 });
    solid.push({ x: c.x, z: c.z, r: RJ + 0.5 });
    lamp(s, lat - 1.2, 1.9, 1.1, ['#7f9cff', '#c88cff', '#6fd0ff'][i]!);
  });
  place(PATH, signs, 7.2, 6.36, 0, -Math.PI / 2);
  sign(signs, 'jelly', 0, 4.4, 0, 1.9);
  const jellyMat = jellies(kit, jelly);

  // 紀念品店：貨架、條紋遮陽棚、櫃台、一排一排的鯨鯊娃娃
  const plush = (g: Soft, x: number, y: number, z: number, k: number, ry: number, tone: string) => {
    g.m.makeRotationY(ry).setPosition(x, y, z);
    g.ball(0, 0.13 * k, 0, 0.13 * k, 0.11 * k, 0.21 * k, (_a, b) => (b < -0.15 ? '#ffffff' : tone), 10);
    for (const [a, b] of [[-0.05, 0.02], [0.05, -0.03], [0, 0.1], [-0.04, -0.1]] as const) g.ball(a * k, 0.232 * k, b * k, 0.014 * k, 0.01 * k, 0.014 * k, '#ffffff', 5);
    g.fin([0, 0.14 * k, -0.16 * k], [0, 0.12 * k, -0.2 * k], [0, 0.29 * k, -0.33 * k], 0.02 * k, tone);
    for (const s of [-1, 1]) g.fin([s * 0.11 * k, 0.1 * k, 0.08 * k], [s * 0.11 * k, 0.1 * k, -0.02 * k], [s * 0.24 * k, 0.05 * k, -0.05 * k], 0.02 * k, tone);
    g.eyes(0.105 * k, 0.15 * k, 0.13 * k, 0.018 * k);
    g.m.identity();
  };
  const TOYS = ['#4a88b8', '#4a88b8', '#f08aa8', '#6ac0b0', '#4a88b8', '#8a8fd0'];
  {
    const q = place(PATH, wood, 5.6, -6.42, 0, Math.PI / 2);
    for (const g of [body, signs]) g.m.copy(wood.m);
    const W = 6.6;
    const spot = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(wood.m);
    wood.box(0, 1.35, 0.06, W, 2.7, 0.1, { color: '#a87850', ao: 0.7 });
    for (const y of [0.45, 1.05, 1.65, 2.25]) {
      wood.box(0, y, 0.3, W, 0.06, 0.46, { color: '#d0a070', along: true });
      for (let x = -W / 2 + 0.35; x < W / 2 - 0.2; x += 0.52) { const p = spot(x, y + 0.03, 0.32); plush(toys, p.x, p.y, p.z, 1.15, q.ry + (r() - 0.5) * 0.5, pick(TOYS, r())); }
    }
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) wood.box(x, 1.4, 0.3, 0.08, 2.8, 0.5, { color: '#8a5f3e', ao: 0.7 });
    const n = 22;
    for (let k = 0; k < n; k += 1) {
      const [x0, x1] = [-W / 2 - 0.1 + (k / n) * (W + 0.2), -W / 2 - 0.1 + ((k + 1) / n) * (W + 0.2)];
      const c = k % 2 ? '#fff4e0' : '#e0644a';
      body.quad([[x0, 2.75, 1.25], [x1, 2.75, 1.25], [x1, 3.15, 0], [x0, 3.15, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [1]);
      body.quad([[x1, 2.74, 1.25], [x0, 2.74, 1.25], [x0, 3.14, 0], [x1, 3.14, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], [0.6]);
      body.box((x0 + x1) / 2, 2.68, 1.25, x1 - x0, 0.2, 0.03, { color: c });
    }
    sign(signs, 'gift', 0, 3.62, 0.5, 3.2);
    body.box(0, 3.62, 0.44, 3.34, 0.78, 0.08, { color: '#fff4e0' });
    // 櫃台
    wood.box(1.1, 0.48, 2.1, 2.7, 0.96, 0.62, { color: '#d0a070', ao: 0.7, top: '#f0dcc0' });
    body.box(0.35, 1.1, 2.1, 0.42, 0.3, 0.32, { color: '#e8eef2' });
    const big = spot(1.7, 0.97, 2.1);
    plush(toys, big.x, big.y, big.z, 2.6, q.ry + 0.5, '#4a88b8');
    for (const x of [0.1, 1.1, 2.1]) { const p = spot(x, 0, 2.1); solid.push({ x: p.x, z: p.z, r: 0.85 }); }
    lamp(5.6, -4.6, 2.5, 0.8, '#ffd8a0');
  }

  // 天花板吊著的鯨鯊模型：頭朝著門口
  const model = Array.from({ length: SPINE }, () => new Vector3());
  const [tail, nose] = [vec(12.5, -5.1, 4.85), vec(6.1, -2.3, 4.85)];
  const whaleGeo = whale();
  add(whaleGeo, whaleMaterial(kit, sea, model, false), false, false).frustumCulled = false;
  for (const k of [0.32, 0.62]) for (const x of [-0.5, 0.5]) { const p = tail.clone().lerp(nose, k); body.at(p.x + x, 5.3, p.z); body.cyl(0, 0, 0, 0.012, 0.012, 1.9, 4, '#dfeaf2'); }

  // ═══ 台灣水域館 ═══
  {
    const { from, to, lo, hi, top } = GALLERY;
    const STEP = 3.55;
    strip(galleryFloor, from, to, [lo, 0], [STEP, 0], UP, '#6d90b8', 0.4);
    strip(wall, from, to, [lo, top], [hi, top], DOWN, '#1c3a60', 0.5);
    strip(wall, from, to, [hi, 0], [hi, top], left(20), '#4d86b0', 0.5, 100, [0.75, 0.75, 1, 1]);
    // 右邊高一階的平台
    strip(wood, from, to, [STEP, 0.18], [hi, 0.18], UP, '#d0a070', 0.6);
    strip(body, from, to, [STEP, 0], [STEP, 0.18], left(20), '#35587e', 1);
    strip(guide, from + 0.1, to - 0.1, [STEP - 0.01, 0.12], [STEP - 0.01, 0.16], left(20), '#ffffff', 1);
    endWall(wall, from + 0.02, lo, hi, 0, top, fwd(20), '#3a6c98', 0.5, { lo: -3.5, hi: 3.5, top: 3.7 });
    // 水族箱的框
    const N = '#2c5078';
    strip(wall, from, to, [lo, 0], [lo, TANK.y0], right(20), N, 0.5);
    strip(wall, from, to, [lo, TANK.y1], [lo, top], right(20), N, 0.5);
    for (const [a, b] of [[from, TANK.from], [TANK.to, to]] as const) strip(wall, a, b, [lo, TANK.y0], [lo, TANK.y1], right(20), N, 0.5);
    strip(body, TANK.from, TANK.to, [lo, TANK.y0], [lo + 0.22, TANK.y0], UP, '#cfe4f0', 1);
    strip(body, TANK.from, TANK.to, [lo + 0.22, TANK.y0 - 0.12], [lo + 0.22, TANK.y0], right(20), '#9fc0d6', 1);
    strip(glass, TANK.from, TANK.to, [lo, TANK.y0], [lo, TANK.y1], right(20), '#ffffff', 0.25);
    for (let i = 0; i <= 4; i += 1) { place(PATH, body, TANK.from + ((TANK.to - TANK.from) * i) / 4, lo + 0.02, 0); body.box(0, (TANK.y0 + TANK.y1) / 2, 0, 0.1, TANK.y1 - TANK.y0, 0.13, { color: '#9fc0d6' }); }
    // 牆上的海報
    (['p0', 'p1', 'p2', 'p3', 'p4', 'p5'] as SignName[]).forEach((n, i) => {
      place(PATH, signs, 16.4 + i * 3.5, hi - 0.08, 0, -Math.PI / 2);
      sign(signs, n, 0, 2.25, 0, 1.35);
      body.m.copy(signs.m);
      body.box(0, 2.25, -0.05, 1.5, 1.95, 0.08, { color: '#e4f2f8' });
      light(16.4 + i * 3.5, hi - 1, top - 0.03, 0.12);
      if (i % 2 === 0) lamp(17.4 + i * 3.5, 4.2, 3.6, 0.75, '#ffe2b4', 'day');
    });
    for (let s = 15.5; s < 36; s += 2.6) light(s, 0.6, top - 0.03, 0.12);
    // 平台上的海龜模型
    for (const s of [19.6, 31.4]) {
      const c = vec(s, 5.2, 0.18);
      body.at(c.x, c.y, c.z);
      body.cyl(0, 0, 0, 0.42, 0.36, 0.75, 16, '#e4f2f8', 0.7, '#ffffff');
      const g = turtle();
      g.scale(0.85, 0.85, 0.85).rotateX(-0.35).rotateY(-1.2).translate(c.x, c.y + 1.0, c.z);
      add(g, plain(kit), false);
    }
    for (let s = 17; s < 36; s += 3.4) lamp(s, -2.5, 2.4, 1.05, '#6fd8ff');
    // 水：背景、水面、沙地
    const lat = lo - TANK.depth;
    strip(shell, TANK.from - 1, TANK.to + 1, [lat, -0.4], [lat, 5.4], right(20), '#ffffff', 1);
    strip(shell, TANK.from - 1, TANK.to + 1, [lat, 5.4], [lo - 0.01, 5.4], DOWN, '#ffffff', 1);
    for (const [s, d] of [[TANK.from - 1, fwd(20)], [TANK.to + 1, back(20)]] as const) endWall(shell, s, lat, lo - 0.01, -0.4, 5.4, d, '#ffffff', 1);
  }
  const sand = sandTexture();
  const sandMat = aqua(lambert(sand), sea, { key: 'sand', water: true, caus: 1.15 });
  const tankBed = (s: number, l: number) => 0.42 + (GALLERY.lo - l) * 0.13 + noise(s * 0.6, l * 0.7) * 0.18;
  add(bed(TANK.from - 1, TANK.to + 1, GALLERY.lo - TANK.depth, GALLERY.lo - 0.02, 0.6, tankBed), sandMat, false, false);
  // 從左到右：高山溪流的石頭和水草 → 河口 → 珊瑚礁
  for (let i = 0; i < 46; i += 1) {
    const s = TANK.from + 0.4 + (i / 46) * (TANK.to - TANK.from - 0.8);
    const l = GALLERY.lo - 0.9 - r() * 4;
    const y = tankBed(s, l) - 0.1;
    const river = s < 21;
    const p = at(s, l, y);
    if (i % 3 === 0) rock(reef, ...at(s, Math.min(l, GALLERY.lo - 1.5), y), 0.45 + r() * 0.6, 0.4 + r() * 0.8, r, river ? ['#6a6e6c', '#7a9a5a'] : ['#5a6480', '#a58aa0']);
    else if (river || (s < 25 && r() < 0.5)) seaweed(weed, ...p, 0.8 + r() * 1.5, r);
    else coral(reef, weed, ...p, 0.7 + r() * 0.5, i % 6, r);
  }

  // ═══ 海底隧道 ═══
  {
    const { from, to, foyer, half, sill } = TUBE;
    archWall(wall, from - 0.02, GALLERY.lo, GALLERY.hi, 0, GALLERY.top, back(30), '#1f4a78', 0.5);
    strip(tubeFloor, from - 0.1, foyer, [-half - 0.1, 0], [half + 0.1, 0], UP, '#86a8c8', 0.5, 0.8);
    for (const d of [-1, 1]) {
      const inner = d < 0 ? right : left;
      const n = 29;
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [from + ((foyer - from) * i) / n, from + ((foyer - from) * (i + 1)) / n];
        const m = (a + b) / 2;
        strip(body, a, b, [d * (half - 0.14), 0], [d * (half - 0.14), sill], inner(m), '#5f8cb0', 1, 100, [0.7, 0.7, 1, 1]);
        strip(body, a, b, [d * (half - 0.14), sill], [d * (half + 0.12), sill], UP, '#b8d4e6', 1);
        strip(guide, a, b, [d * (half - 0.15), 0.3], [d * (half - 0.15), 0.35], inner(m), '#ffffff', 1);
      }
    }
    archStrip(glass, from, to, 0, '#ffffff', 0.25, 0.8);
    // 接縫的框、門口的亮邊
    for (let s = from; s <= to + 0.1; s += 25 / 6) { archStrip(body, s - 0.06, s + 0.06, -0.09, '#6f9cbc', 1); archRing(body, s - 0.06, -0.09, 0.04, back(s), '#4f7c9e'); archRing(body, s + 0.06, -0.09, 0.04, fwd(s), '#4f7c9e'); }
    archRing(guide, from - 0.05, 0.03, 0.1, back(30), '#ffffff', 0);
    place(PATH, signs, from - 0.06, 0, 0);
    sign(signs, 'tunnel', 0, 4.12, 0, 3);
    // 隧道後面暗暗的一小段
    archStrip(wall, to, foyer, 0.02, '#2a4c78', 0.5, 0.8, 0);
    for (const s of [63.3, 64.7]) { archStrip(guide, s - 0.03, s + 0.03, -0.03, '#ffffff', 1); }
    for (let s = 39; s < 62; s += 3.4) lamp(s, 0, 2.9, 0.85, '#7fe0ff');
    lamp(64, 0, 2.6, 0.5, '#6fb8ff');
    // 外面的水
    for (let s = from; s < to; s += 1) {
      for (const d of [-1, 1]) strip(shell, s, s + 1, [d * POOL.half, -0.8], [d * POOL.half, POOL.top], d < 0 ? right(s) : left(s), '#ffffff', 1);
      strip(shell, s, s + 1, [-POOL.half, POOL.top], [POOL.half, POOL.top], DOWN, '#ffffff', 1);
    }
    archWall(shell, from + 0.02, -POOL.half, POOL.half, -0.8, POOL.top, fwd(from), '#ffffff', 1, 0.05);
    archWall(shell, to - 0.02, -POOL.half, POOL.half, -0.8, POOL.top, back(to), '#ffffff', 1, 0.05);
  }
  const poolBed = (s: number, l: number) => 0.12 + Math.max(0, Math.abs(l) - 2.4) * 0.12 + noise(s * 0.5, l * 0.6) * 0.3 * smooth(2.2, 4, Math.abs(l));
  add(bed(TUBE.from, TUBE.to, 2.12, POOL.half, 0.75, poolBed), sandMat, false, false);
  add(bed(TUBE.from, TUBE.to, -POOL.half, -2.12, 0.75, poolBed), sandMat, false, false);
  for (let i = 0; i < 120; i += 1) {
    const s = TUBE.from + 0.9 + r() * (TUBE.to - TUBE.from - 1.8);
    const d = 2.75 + r() ** 1.4 * 6.6;
    const l = (i % 2 ? 1 : -1) * d;
    const p = at(s, l, poolBed(s, l) - 0.06);
    const k = d < 3.6 ? 0.55 + r() * 0.25 : 0.8 + r() * 0.7;
    if (i % 5 === 0 && d > 3.8) rock(reef, ...at(s, l + Math.sign(l) * 0.9, poolBed(s, l) - 0.06), 0.6 + r() * 0.8, 0.6 + r() * 1.2, r);
    else if (i % 9 === 1) seaweed(weed, ...p, 1 + r() * 1.2, r);
    else coral(reef, weed, ...p, k, Math.floor(r() * 6), r);
  }

  // ═══ 大洋池 ═══
  const front = -DROP * EDGES.length;
  const yaw = Math.atan2(fwd(75)[0], -fwd(75)[2]);
  const seats: SeatSpot[] = [];
  {
    const { from, glass: G, half, top } = HALL;
    const CARPET = '#5f7fb0';
    const lv = [0, ...EDGES.map((_, i) => -DROP * (i + 1))];
    const cut = [from, ...EDGES, G];
    for (let i = 0; i < cut.length - 1; i += 1) {
      const [a, b, y] = [cut[i]!, cut[i + 1]!, lv[i]!];
      strip(i && i < cut.length - 2 ? steps : hallFloor, a, b, [-half, y], [half, y], UP, i % 2 ? '#d8aa7c' : i === 2 ? '#c4946a' : CARPET, 0.4);
      if (i === 0) continue;
      endWall(steps, a, -half, half, y, lv[i - 1]!, fwd(75), '#a87850', 0.4);
      // 走道中間的半階、邊緣的燈
      place(PATH, wood, a + TREAD / 2, 0, y);
      wood.box(0, DROP / 4, 0, 2.2, DROP / 2, TREAD, { color: '#e8c8a0', noBottom: true });
      place(PATH, guide, a - 0.04, 0, lv[i - 1]);
      for (const x of [-1, 1]) guide.box(x * (half / 2 + 0.6), 0.008, 0, half - 1.4, 0.016, 0.05, { color: '#ffffff', noBottom: true });
      guide.box(0, 0.008, 0, 1.9, 0.016, 0.03, { color: '#ffffff', noBottom: true });
    }
    archWall(wall, from + 0.02, -half, half, front, top, fwd(70), '#3a5f92', 0.5);
    for (const d of [-1, 1]) {
      strip(wall, from, G, [d * half, front], [d * half, top], d < 0 ? right(75) : left(75), '#32568a', 0.5, 100, [0.8, 0.8, 1, 1]);
      for (let s = from + 0.6, i = 0; s < G - 0.3; s += 0.7, i += 1) { place(PATH, body, s, d * (half - 0.07), 0); body.box(0, 3.4 + Math.sin(i * 0.5) * 0.7, 0, 0.14, 4.6 + Math.sin(i * 0.5) * 1.1, 0.26, { color: i % 2 ? '#3f6ba6' : '#355c94', ao: 0.7 }); }
    }
    strip(wall, from, G, [-half, top], [half, top], DOWN, '#1c3560', 0.5);
    for (let s = 67.6; s < 81; s += 2.6) for (const lat of [-6.6, -3.3, 0, 3.3, 6.6]) light(s, lat, top - 0.03, 0.1);
    // 大玻璃和它的框
    const FR = '#2b4a78';
    for (const [a, b, c, d] of [[-half, -PANE.half, front, top], [PANE.half, half, front, top], [-PANE.half, PANE.half, front, PANE.y0], [-PANE.half, PANE.half, PANE.y1, top]] as const) endWall(wall, G, a, b, c, d, back(75), FR, 0.5);
    place(PATH, body, G - 0.04, 0, 0);
    for (const x of [-PANE.half, PANE.half]) body.box(x, (PANE.y0 + PANE.y1) / 2, 0, 0.2, PANE.y1 - PANE.y0 + 0.2, 0.24, { color: '#a8c8de' });
    for (const y of [PANE.y0, PANE.y1]) body.box(0, y, 0, PANE.half * 2 + 0.2, 0.18, 0.24, { color: '#a8c8de' });
    endWall(glass, G, -PANE.half, PANE.half, PANE.y0, PANE.y1, back(75), '#ffffff', 0.25);
    place(PATH, body, G - 0.7, 0, front);
    for (let x = -7.5; x <= 7.6; x += 2.5) body.cyl(x, 0, 0, 0.035, 0.035, 0.8, 7, '#a8c8de');
    body.box(0, 0.82, 0, 15.2, 0.07, 0.07, { color: '#d8ecf6' });
    place(PATH, signs, from + 0.1, 0, 0);
    signs.m.multiply(signs.m.clone().identity().makeRotationY(Math.PI));
    sign(signs, 'ocean', 0, 4.4, 0, 3.6);
    for (const lat of [-5.6, 0, 5.6]) lamp(80, lat, 1.6, 1.5, '#62c8ff');
    for (const lat of [-6, 6]) lamp(72, lat, 2.2, 0.85, '#6fa8ff');
    lamp(73, 0, 1.4, 0.9, '#a8d0ff');
    lamp(68.4, 0, 3, 0.6, '#8fc0ff');

    // 階梯座位：坐在邊緣、腳放在下一階
    const cushion = (s: number, lat: number, y: number, c: string) => { place(PATH, body, s, lat, y); body.box(0, 0.045, 0, 0.62, 0.09, 0.5, { color: c, ao: 0.8 }); };
    const rows: [number, number, number[]][] = [[4, 3, [-5.2, -2.4, 3.8]], [7, 2, [-3.8, 2.4, 5.2]]];
    for (const [first, edge, lats] of rows) lats.forEach((lat, i) => {
      const y = lv[edge]!;
      const s = EDGES[edge]! - 0.27;
      cushion(s, lat, y, ['#ffb84a', '#ff8a7a', '#5ad0c8'][(i + edge) % 3]!);
      const p = vec(s, lat, y + 0.12);
      seats.push({ index: first + i, x: p.x, y: p.y, z: p.z, face: Math.atan2(fwd(75)[0], fwd(75)[2]), view: { yaw: yaw - lat * 0.035, dist: 5.6, up: 1.95, aim: 1.55 } });
    });
    for (const [edge, lat, c] of [[3, -7.4, '#5ad0c8'], [3, 6.2, '#ffb84a'], [2, -6.2, '#ff8a7a'], [2, 7.4, '#5ad0c8'], [1, -5, '#ffb84a'], [1, 3.6, '#ff8a7a'], [1, 6.4, '#ffb84a']] as const) cushion(EDGES[edge]! - 0.27, lat, lv[edge]!, c);

    // 玻璃後面的水
    const [w, far, y0, y1] = [OCEAN.half, G + OCEAN.depth, OCEAN.y0 - 0.6, OCEAN.y1];
    for (const d of [-1, 1]) strip(shell, G + 0.02, far, [d * w, y0], [d * w, y1], d < 0 ? right(75) : left(75), '#ffffff', 1);
    endWall(shell, far, -w, w, y0, y1, back(75), '#ffffff', 1);
    strip(shell, G + 0.02, far, [-w, y1], [w, y1], DOWN, '#ffffff', 1);
  }
  const G = HALL.glass;
  const oceanBed = (s: number, l: number) => OCEAN.y0 + 0.3 + (s - G) * 0.05 + noise(s * 0.35, l * 0.35) * 0.45;
  add(bed(G + 0.02, G + OCEAN.depth, -OCEAN.half, OCEAN.half, 0.85, oceanBed), sandMat, false, false);
  for (let i = 0; i < 74; i += 1) {
    const s = G + 0.9 + r() * 14.5;
    // 中間留給大魚，珊瑚集中在兩邊和前面
    const l = (r() < 0.72 ? (r() < 0.5 ? -1 : 1) * (4.2 + r() * 7.5) : (r() - 0.5) * 9);
    const p = at(s, l, oceanBed(s, l) - 0.08);
    if (i % 3 === 0) rock(reef, ...at(s + 1.9, l, oceanBed(s + 1.9, l) - 0.08), 0.7 + r() * 1.1, 0.5 + r() * (Math.abs(l) > 6 ? 2.6 : 0.6), r);
    else coral(reef, weed, ...p, 0.85 + r() * 0.75, i % 6, r);
  }

  // ═══ 長椅（水族箱牆前） ═══
  {
    const q = place(PATH, wood, 25.3, 2.35, 0, -Math.PI / 2);
    wood.box(0, 0.42, 0, 2.1, 0.09, 0.62, { color: '#d8b088', along: true });
    for (const x of [-0.75, 0.75]) wood.box(x, 0.19, 0, 0.12, 0.38, 0.5, { color: '#6a88a8', ao: 0.7 });
    [0.5, -0.5].forEach((dx, i) => {
      const v = new Vector3(dx, 0.48, 0.02).applyMatrix4(wood.m);
      seats.push({ index: i, x: v.x, y: v.y, z: v.z, face: q.ry, view: { yaw: -1.3, dist: 3.5, up: 1.3, aim: 1.15 } });
    });
    for (const s of [24.7, 25.9]) { const p = vec(s, 2.35, 0); solid.push({ x: p.x, z: p.z, r: 0.62 }); }
  }

  // ═══ 魚 ═══
  const swim = (s: number, lat: number, y: number, a: number, b: number, o: Partial<Swim> = {}): Swim => {
    const p = at(s, lat, y);
    const f = frameAt(s);
    return { x: p[0], y: p[1], z: p[2], rot: Math.atan2(f.tz, f.tx), a, b, phase: r() * 6.283, speed: 0.3, size: 0.3, bob: 0.1, seed: r() * 9, ...o };
  };
  // 一群：同一個圈，前後左右上下散開
  const school = (list: Swim[], n: number, s: number, lat: number, y: number, a: number, b: number, o: { speed: number; size: number; tall: number; wide: number; arc: number }) => {
    const p0 = r() * 6.283;
    for (let i = 0; i < Math.round(n * few); i += 1) { const k = 1 + (r() + r() - 1) * o.wide; list.push(swim(s, lat, y + (r() + r() - 1) * o.tall, a * k, b * k, { phase: p0 + (r() + r() - 1) * o.arc, speed: o.speed * (1 + (r() - 0.5) * 0.02 * (o.arc < 3 ? 0 : 1)), size: o.size * (0.8 + r() * 0.4), bob: 0.08 })); }
  };
  const silver: Swim[] = [];
  // 沙丁魚球：大洋池裡一大團，隧道旁邊一小團
  const ball = (n: number, s: number, lat: number, y: number, R: number, H: number) => {
    for (let i = 0; i < Math.round(n * few); i += 1) {
      const h = (r() + r() - 1) * 0.98;
      const k = R * Math.sqrt(1 - h * h) * (0.55 + 0.45 * Math.sqrt(r()));
      silver.push(swim(s, lat, y + h * H, k, k, { speed: -0.85 / Math.max(0.7, k), size: 0.42 + r() * 0.1, bob: 0.14 }));
    }
  };
  ball(620, G + 8.6, 4.2, 3.2, 2.3, 2.5);
  ball(240, 48.5, 4.35, 3.5, 1.3, 1.6);
  school(silver, 80, 26, -6.4, 3.1, 7.5, 1.2, { speed: 0.16, size: 0.26, tall: 0.45, wide: 0.16, arc: 0.7 });
  const [yellow, clowns, blue, pink]: Swim[][] = [[], [], [], []];
  school(yellow!, 26, 45, 6.2, 2.2, 5.2, 1.8, { speed: 0.13, size: 0.36, tall: 0.6, wide: 0.2, arc: 0.55 });
  school(yellow!, 22, 45, 0, 5, 3.2, 5.4, { speed: 0.14, size: 0.36, tall: 0.4, wide: 0.16, arc: 0.6 });
  school(yellow!, 30, G + 3.6, -4.6, 0.4, 2.6, 4.4, { speed: 0.12, size: 0.42, tall: 0.7, wide: 0.2, arc: 0.6 });
  school(yellow!, 14, 30.5, -5.9, 2.2, 3.4, 1, { speed: 0.18, size: 0.32, tall: 0.5, wide: 0.2, arc: 0.6 });
  school(blue!, 18, 41, -5.6, 2.4, 2.6, 1.9, { speed: 0.2, size: 0.34, tall: 0.6, wide: 0.24, arc: 0.7 });
  school(blue!, 16, G + 4.6, 5.4, 0.2, 2.4, 3.2, { speed: -0.16, size: 0.4, tall: 0.6, wide: 0.2, arc: 0.7 });
  school(blue!, 10, 23, -5.6, 1.7, 3, 0.9, { speed: -0.2, size: 0.3, tall: 0.4, wide: 0.2, arc: 0.7 });
  school(pink!, 40, 48.5, 5.2, 1.7, 3.4, 1.5, { speed: -0.24, size: 0.22, tall: 0.6, wide: 0.3, arc: 1.1 });
  school(pink!, 36, 55, -4.9, 1.7, 3.6, 1.4, { speed: 0.22, size: 0.22, tall: 0.6, wide: 0.3, arc: 1.2 });
  school(pink!, 34, 29, -5.4, 1.6, 4.2, 1, { speed: 0.2, size: 0.2, tall: 0.5, wide: 0.3, arc: 1.2 });
  // 小丑魚：在海葵旁邊繞小圈
  const homes: [number, number, (s: number, l: number) => number][] = [[43, 3.1, poolBed], [50, -3.1, poolBed], [56, 3.05, poolBed], [32.6, -4.5, tankBed], [27.6, -4.4, tankBed], [G + 1.3, -2.2, oceanBed], [G + 1.4, 2.9, oceanBed]];
  for (const [s, l, y] of homes) {
    const p = at(s, l, y(s, l));
    for (const [a, b] of [[0, 0], [0.42, 0.2]] as const) coral(reef, weed, p[0] + a, p[1] - 0.05, p[2] + b, 1.15, 5, r);
    for (let i = 0; i < 4; i += 1) clowns!.push(swim(s, l, p[1] + 0.55 + r() * 0.3, 0.28 + r() * 0.22, 0.24 + r() * 0.2, { speed: (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), size: 0.24 + r() * 0.06, bob: 0.07 }));
  }
  swimmers(kit, sea, sardine(), 'fish', silver);
  swimmers(kit, sea, reefFish('butterfly'), 'fish', yellow!);
  swimmers(kit, sea, reefFish('clown'), 'fish', clowns!);
  swimmers(kit, sea, reefFish('tang'), 'fish', blue!);
  swimmers(kit, sea, reefFish('anthias'), 'fish', pink!);
  // 大魚：鯊魚、魟魚、海龜。隧道旁邊的都離拱頂遠遠的
  swimmers(kit, sea, shark(), 'shark', [
    swim(49.5, 6.6, 1.75, 9, 2.4, { speed: 0.13, size: 2.3, bob: 0.3 }), swim(47, 0, 7.7, 7, 6, { speed: -0.12, size: 2, bob: 0.3 }), swim(54, -7, 2.2, 5.6, 2, { speed: 0.16, size: 1.8, bob: 0.2 }),
    swim(G + 7, -1, 5.6, 4.4, 8.6, { speed: 0.12, size: 2.6, bob: 0.4 }), swim(G + 12, 2, 1, 2.6, 8, { speed: -0.12, size: 2.4, bob: 0.4 }), swim(G + 3, 0, -0.5, 1.5, 7, { speed: 0.14, size: 1.7, bob: 0.2 }),
  ]);
  swimmers(kit, sea, ray(), 'ray', [
    swim(48.6, 0, 4.7, 4.2, 3.6, { speed: 0.15, size: 1.7, bob: 0.2 }), swim(56, 5.6, 2.3, 3.4, 2, { speed: -0.18, size: 1.4, bob: 0.3 }), swim(43, -7, 1.9, 3.6, 2, { speed: 0.17, size: 1.3, bob: 0.2 }),
    swim(G + 5, -4, 5.4, 2.8, 4.6, { speed: -0.15, size: 2.2, bob: 0.5 }), swim(G + 9, 3, 0.4, 4, 6.6, { speed: 0.1, size: 1.9, bob: 0.3 }), swim(G + 2.2, 4, 0.7, 1, 3, { speed: 0.2, size: 1.3, bob: 0.3 }),
  ]);
  swimmers(kit, sea, turtle(), 'turtle', [
    swim(50, 4.4, 2.6, 6, 1.3, { speed: -0.09, size: 0.85, bob: 0.3 }), swim(41, 0, 5.3, 2.8, 4.6, { speed: 0.1, size: 0.9, bob: 0.2 }), swim(G + 2.4, -2, 5.5, 0.9, 5, { speed: 0.08, size: 1.1, bob: 0.5 }), swim(G + 6, 6, 5.4, 2, 3.4, { speed: -0.1, size: 1, bob: 0.4 }),
  ]);

  // ═══ 鯨鯊 ═══
  const SPEED = 0.95;
  const loop = (f: (a: number) => Vector3) => new Loop(new CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => f((i / 28) * Math.PI * 2)), true).getSpacedPoints(260).slice(0, -1));
  const giant = (route: Loop, mark: number) => {
    const spine = Array.from({ length: SPINE }, () => new Vector3());
    add(whaleGeo, whaleMaterial(kit, sea, spine, true), false, false).frustumCulled = false;
    return { spine, route, mark, d: mark - 9 };
  };
  // 隧道：右邊低低地游過來，爬高、整隻從前面的頭頂橫過去，再繞到左邊
  const over = loop((a) => { const l = Math.cos(a) * 8; return vec(49.6 + Math.sin(a) * 7.6, l, 3.3 + 2.4 * (1 - smooth(4, 7.2, Math.abs(l)))); });
  // 大洋池：從左到右游過玻璃前面，再從後面繞回來
  const along = loop((a) => vec(G + 8.3 - Math.cos(a) * 4.5, Math.sin(a) * 9, 2.5 + Math.cos(a * 2) * 0.35 + Math.sin(a) * 0.4));
  const giants = [giant(over, over.near(vec(57.2, 0, 5.7))), giant(along, along.near(vec(G + 3.8, 0, 2.8)))] as const;

  // ═══ 光束、氣泡 ═══
  const rays: Parameters<typeof beams>[2] = [];
  for (let i = 0; i < 26; i += 1) rays.push({ p: at(TUBE.from + 1.5 + (i / 26) * 22, (i % 2 ? 1 : -1) * (i % 5 === 0 ? 0.6 : 3 + r() * 6), POOL.top), w: 0.6 + r() * 1.5, h: i % 5 === 0 ? 4.6 : 7.6 });
  for (let i = 0; i < 20; i += 1) rays.push({ p: at(G + 2 + r() * 12, -10 + (i / 20) * 20, OCEAN.y1), w: 0.8 + r() * 2.2, h: 8 + r() * 2 });
  for (let i = 0; i < 9; i += 1) rays.push({ p: at(TANK.from + 1 + i * 2.2, -5 - r() * 2.4, 5.3), w: 0.5 + r() * 0.8, h: 4.3 });
  const rayMat = beams(kit, sea, rays);
  const foam: Parameters<typeof bubbles>[2] = [];
  const specks = (n: number, s0: number, s1: number, l0: number, l1: number, y0: number, h: number, skip = 0) => { for (let i = 0; i < Math.round(n * few); i += 1) { const l = l0 + r() * (l1 - l0); foam.push({ p: at(s0 + r() * (s1 - s0), l, Math.abs(l) < skip ? 3.8 : y0), rise: 0.05 + r() * 0.08, size: 0.012 + r() * 0.014, h: Math.abs(l) < skip ? h - 3.8 : h }); } };
  specks(420, TUBE.from, TUBE.to, -10, 10, 0.2, 8, 2.5);
  specks(420, G + 0.3, G + 14, -11, 11, -1.8, 10);
  specks(140, TANK.from, TANK.to, -8.6, -3.7, 0.7, 4.4);
  for (const [s, l, y, h] of [[42, 4, 0.4, 8], [51, -3.6, 0.4, 8], [58, 4.4, 0.4, 8], [G + 2.4, -6.4, -1.8, 10], [G + 3, 6.8, -1.8, 10], [19, -5, 0.8, 4.4], [33.6, -4.8, 0.8, 4.4]] as const) for (let i = 0; i < 26; i += 1) { const p = at(s, l, y); foam.push({ p: [p[0] + (r() - 0.5) * 0.4, p[1], p[2] + (r() - 0.5) * 0.4], rise: 0.7 + r() * 0.5, size: 0.036 + r() * 0.05, h }); }
  bubbles(kit, sea, foam);

  // ═══ 材質 ═══
  const mirror = (p: Vector3, n: [number, number, number], half: number, h: number, k: number) => { const nn = new Vector3(...n); return { p, n: nn, a: new Vector3(-nn.z, 0, nn.x), half, h, k }; };
  const tiles = floorTexture();
  const carpet = carpetTexture();
  add(lobbyFloor.build(), aqua(lambert(tiles), sea, { key: 'floor-lobby', caus: 0.4, mirror: mirror(vec(LOBBY.to, 0, 0), fwd(10), 3.5, 3.6, 0.5) }), false);
  add(galleryFloor.build(), aqua(lambert(carpet), sea, { key: 'floor-gallery', caus: 0.9, mirror: mirror(vec((TANK.from + TANK.to) / 2, GALLERY.lo, TANK.y0), left(20), 10.1, 3.5, 0.55) }), false);
  add(tubeFloor.build(), aqua(lambert(tiles), sea, { key: 'floor-tube', caus: 1 }), false);
  add(hallFloor.build(), aqua(lambert(carpet), sea, { key: 'floor-hall', caus: 1.25, mirror: mirror(vec(G, 0, PANE.y0), fwd(75), PANE.half, 8, 0.6) }), false);
  add(steps.build(), aqua(lambert(woodTexture()), sea, { key: 'floor-steps', caus: 1.1, mirror: mirror(vec(G, 0, PANE.y0), fwd(75), PANE.half, 8, 0.12) }), false);
  add(wall.build(), aqua(lambert(panelTexture()), sea, { key: 'wall', caus: 0.12 }), false);
  add(body.build(), plain(kit), false);
  add(wood.build(), building(woodTexture()));
  add(toys.build(), plain(kit), false);
  add(shell.build(), keep(waterShell(sea)), false, false);
  add(reef.build(), aqua(plain(kit), sea, { key: 'reef', water: true, caus: 0.9, grain: true }), false, false);
  add(weed.build(), swayMaterial(kit, sea), false, false);
  add(glass.build(), glassMaterial(kit, sea, 0.05), false, false);
  const map = signTexture();
  const signMat = lambert(map, { emissive: new Color('#ffffff'), emissiveMap: map });
  add(signs.build(), signMat, false, false);
  const downMat = keep(new MeshBasicMaterial());
  add(down.build(), downMat, false, false);
  const guideMat = keep(new MeshBasicMaterial());
  add(guide.build(), guideMat, false, false);

  // 站在玻璃前看魚的人、紀念品店的店員
  const people = ([[80.6, -5.3, 0, 2, 0, 0], [80.5, -4.6, 3, 5, 1, 4], [80.7, 5.6, 1, 3, 0, 2], [4.7, -5.5, 2, 4, 1, 0]] as const).map(([s, lat, hair, shirt, girl, acc], i) => {
    const p = makePerson(lookColors(hair, shirt, { body: girl, acc }), 5 + i * 2.3);
    scene.add(p.group);
    keep(p);
    const q = vec(s, lat, s > 60 ? front : 0);
    return { p, q, heading: s > 60 ? yaw + (i === 0 ? 0.3 : i === 1 ? -0.3 : -0.2) : Math.PI / 2 };
  });

  let was = 0;
  let last = 0;
  const swing = new Vector3();
  return {
    shops: [doorAt(PATH, 0, 6.2, -1, { stand: 3.6, r: 2.4, out: 4.6, up: 2.1 })],
    seats,
    update(t, me) {
      const dt = last ? Math.min(0.1, t - last) : 0;
      last = t;
      // 快走到的時候讓鯨鯊剛好游過來（那時候還看不到牠）
      if (was < 20 && me.s >= 20) giants[0].d = giants[0].mark - SPEED * (Math.max(0, 47.5 - me.s) / 3.1);
      if (was < 56 && me.s >= 56) giants[1].d = giants[1].mark - SPEED * (Math.max(0, 74 - me.s) / 3.1 + 2.5);
      was = me.s;
      for (const g of giants) { g.d += SPEED * dt; pose(g.spine, g.route, g.d, t); }
      // 吊著的模型：只有一點點晃
      model.forEach((p, i) => {
        const k = i / (SPINE - 1);
        p.lerpVectors(tail, nose, 0.5 + (k - 0.5) * (8.4 / WHALE_LEN));
        p.add(swing.set(Math.sin(k * 5 + 0.6) * 0.32 + Math.sin(t * 0.5 + k * 2) * 0.05, Math.sin(k * 3) * 0.15 + Math.sin(t * 0.4) * 0.03, 0));
      });
      for (const o of people) o.p.update(o.q.x, o.q.y, o.q.z, o.heading, false, 0, t, dt);
    },
    setNight(v) {
      sea.uDeep.value.set(v ? '#08276a' : '#08508e');
      sea.uShal.value.set(v ? '#1f6cc4' : '#4fcbe6');
      sea.uCausC.value.set(v ? '#3f86d8' : '#b8f4ff');
      sea.uMurk.value = v ? 0.042 : 0.04;
      sea.uLift.value = v ? 0.3 : 0.05;
      rayMat.uniforms.uK!.value = v ? 0.12 : 0.24;
      jellyMat.uniforms.uK!.value = v ? 1.25 : 0.95;
      cylWater.uniforms.uK!.value = v ? 1.15 : 1;
      if (v) { downMat.color.set('#1c3a70'); guideMat.color.setRGB(0.35, 1.7, 2.3); } else { downMat.color.setRGB(1.7, 1.45, 1.05); guideMat.color.set('#8fe4f4'); }
      signMat.emissiveIntensity = v ? 0.5 : 0.28;
      lampsAt.length = 0;
      lampsAt.push(...(v ? nightLamps : dayLamps));
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: [0.16, 1, 0.24],
  center: [12, 0, -30],
  shadow: [52, 52],
  far: 120,
  start: 1.4,
  end: LENGTH - 0.6,
  margin: () => 0.6,
  tunnel: { from: 39, to: 56 },
  walled: { from: 15, to: 65 },
  confine,
  bounce: '#7fd8ff',
  dayDust: '#bfefff',
  nightDust: '#6fd8ff',
  dayLamps: 0.75,
  lampTint: (l) => (l as Glow).c,
  visitors: { shirts: [2, 5, 3, 6, 1], from: 3, span: 65, lat: 0.6 },
  beams: 0,
  build,
};
