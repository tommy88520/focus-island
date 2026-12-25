// 小琉球：中澳沙灘（木平台、遮陽傘、浮潛出租，海裡立著花瓶岩）→ 走進淺水 → 在珊瑚礁之間浮潛、跟綠蠵龜並排游一段 → 美人洞的木棧道看夕陽。
// 白天的顏色跟著走到哪裡變：下水前是大太陽的藍綠色，浮上來已經是黃昏。海、海龜、岩石的畫法在 xiaoliuqiuBuild。
import { CatmullRomCurve3, Color, DirectionalLight, DynamicDrawUsage, FogExp2, HemisphereLight, InstancedMesh, MeshLambertMaterial, Object3D, Vector3, type Material } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, place, tuft, type Lamp, type Plants } from '../build';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson, type Person } from '../people';
import { mountain } from '../sea';
import { stalls } from '../stall';
import { greenTexture, pick, woodTexture } from '../textures';
import { Soft, coral, ray, reefFish, rock, sardine, seaweed, type Swim } from './aquariumBuild';
import {
  BOAT_SEAT, Turtles, beams, blades, cliffs, coralSand, dome, fish, frondTexture, glassBoat, greenGround, gull, hermitCrab, lands, lens, makeSea, motes, palm, pane, plain, reefRock, setSea, sign, signTexture, surface, swimmers, thicket, trail, vaseRock, wet,
  type Cave, type Palette, type V3,
} from './xiaoliuqiuBuild';
import { LENGTH, PATH, S, VASE, WALK, bedAt, boulders, confine, frameAt, groundY, heightAt, nearest, swim, toWorld } from './xiaoliuqiuPath';

// 太陽在右後方：沙灘上順光，坐在棧道的長椅上正對著它
const AZ: readonly [number, number] = [0.906, 0.423];
const sunAt = (up: number): V3 => [AZ[0] * Math.cos(up), Math.sin(up), AZ[1] * Math.cos(up)];
const NOON: Palette = {
  top: '#2f86dc', mid: '#6fbcf0', hor: '#cdeefa', away: '#bfe6f6', glow: '#fff0c8', cloud: '#ffffff', shade: '#a9cbe4',
  body: '#35cfc6', blue: '#1286bc', glint: '#fff8e0', foam: '#ffffff',
  deep: '#0a5f94', flat: '#1f9cc4', bright: '#86ecf0', caus: '#d8fff2', tint: '#8fd4e0',
  sun: '#fff0d4', sunI: 3.1, sky: '#cfeaff', ground: '#d8c8a4', hemi: 1.35, fog: '#c4e8f6', fogD: 0.0021,
  disk: [3, 2.8, 2.3], diskSize: 0.9994, at: sunAt(0.72), clouds: 1,
};
const DUSK: Palette = {
  top: '#4a78b8', mid: '#e8b49a', hor: '#ffc266', away: '#d8a8b0', glow: '#ff9a3c', cloud: '#ffd0a0', shade: '#b47c94',
  body: '#4aa6a4', blue: '#2a6a94', glint: '#ffb45a', foam: '#fff0dc',
  deep: '#0d5684', flat: '#2a8cae', bright: '#b8e4c4', caus: '#ffe9b0', tint: '#94c8cc',
  sun: '#ffbe80', sunI: 3.1, sky: '#f0d0c4', ground: '#b48864', hemi: 1.3, fog: '#f0c09c', fogD: 0.0026,
  disk: [2.6, 1.55, 0.6], diskSize: 0.99905, at: sunAt(0.13), clouds: 0.95,
};
const DARK: Palette = {
  top: '#081434', mid: '#142c62', hor: '#3a5a94', away: '#27427a', glow: '#5a7ac0', cloud: '#3c5590', shade: '#1a2c58',
  body: '#1a6a92', blue: '#0d3568', glint: '#bcd4ff', foam: '#a8cce8',
  deep: '#041c50', flat: '#0b3d84', bright: '#3a90dc', caus: '#6ab4f0', tint: '#86a8e8',
  sun: '#9db8ff', sunI: 1.15, sky: '#4e6cb8', ground: '#33406c', hemi: 1.05, fog: '#22407a', fogD: 0.0028,
  disk: [1.9, 1.95, 1.85], diskSize: 0.99955, at: sunAt(0.31), clouds: 0.55,
};
const mood = (p: Palette, exposure: number, bloom: number, fill: number): Mood => ({ sun: p.sun, sunI: p.sunI, sky: p.sky, ground: p.ground, hemi: p.hemi, fog: p.fog, fogD: p.fogD, top: p.top, horizon: p.hor, exposure, bloom, fill });
const DAY = mood(NOON, 0.94, 0.4, 0.55);
const NIGHT = mood(DARK, 1.12, 0.75, 0.25);
// 從下水到上岸，白天慢慢變成黃昏
const dusk = (s: number) => smooth(S.land - 18, S.land - 7, s);

const CAVES: Cave[] = [{ x: -43.7, z: -65.6, w: 2.1, h: 3.7, deep: 4 }, { x: -44.2, z: -75.6, w: 1.25, h: 2.5, deep: 3 }];
type Glow = Lamp & { c?: Color };
const WARM = new Color('#ffc078');

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time, mobile, lampMat } = kit;
  const r = seeded(9271);
  const sea = makeSea(time);
  const few = mobile ? 0.5 : 1;
  boulders.length = 0;
  const wood = new Geo(1.1);
  const flat = new Geo();
  const rocks = new Geo();
  const lamps = new Geo();
  const signs = new Geo();
  const palmBark = new Geo(0.6);
  const frond = new Geo();
  const bush = new Geo();
  const reef = new Soft();
  const weed = new Soft();
  const toys = new Soft();
  const plants: Plants = { bark: new Geo(), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const lamp = (x: number, y: number, z: number, power: number, c?: string) => { const l: Glow = { x, y, z, r: power, ...(c ? { c: new Color(c) } : {}) }; lampsAt.push(l); return l; };
  const bulb = (x: number, y: number, z: number, k = 0.055) => { lamps.at(x, y, z); lamps.cyl(0, -k, 0, k * 0.7, k, k, 6, '#ffffff'); lamps.cyl(0, 0, 0, k, k * 0.4, k, 6, '#ffffff', 1, '#ffffff'); };
  // 兩點之間垂下來的線
  const rope = (g: Geo, a: Vector3, b: Vector3, sag: number, w: number, color: string, each?: (p: Vector3, i: number) => void) => {
    const n = Math.max(3, Math.round(a.distanceTo(b) / 0.42));
    const p = (i: number) => { const t = i / n; const q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); return q; };
    for (let i = 0; i < n; i += 1) { const [q, e] = [p(i), p(i + 1)]; const d = e.clone().sub(q); const len = d.length(); g.at((q.x + e.x) / 2, (q.y + e.y) / 2, (q.z + e.z) / 2, Math.atan2(d.x, d.z), -Math.asin(d.y / len)); g.box(0, 0, 0, w, w, len * 1.03, { color }); if (each && i) each(q, i); }
  };

  // ═══ 地形、海面、天空 ═══
  const { ground, water } = lands();
  add(ground, wet(kit.groundMat(greenGround(), coralSand()), sea, { key: 'ground', caus: 0.95, sand: true }), false);
  surface(kit, sea, water);
  dome(kit, sea);
  const glass = lens(kit, sea);
  vaseRock(rocks, bush, r);
  cliffs(rocks, bush, CAVES, r);
  thicket(bush, r);
  // 對岸：台灣島的大武山，淡淡的
  const far = new Geo();
  for (const [x, z, w, h, k] of [[-190, -330, 90, 34, 2.2], [-60, -360, 80, 46, 2], [70, -350, 74, 38, 2.1], [170, -330, 70, 24, 2.2]] as const) mountain(far, x, z, -3, w, h, k, 0.1, ['#839fae'], 300 + x);
  const farMat = keep(new MeshLambertMaterial({ vertexColors: true }));
  add(far.build(), farMat, false, false);

  // ═══ 沙灘 ═══
  const seats: SeatSpot[] = [];
  const DECKS = [{ x: -3.25, z: 10.6, y: 1.3, c: '#e23a2a', first: 4 }, { x: -3.25, z: 5.3, y: 0.92, c: '#2a8a9a', first: 6 }] as const;
  const strings: Vector3[] = [];
  for (const d of DECKS) {
    const [W, D] = [4.1, 4.6];
    // 木平台：一條一條的木板、四邊的框、短短的柱子
    for (let i = 0; i < 20; i += 1) { wood.at(d.x - W / 2 + ((i + 0.5) / 20) * W, d.y - 0.035, d.z); wood.box(0, 0, 0, W / 20 - 0.018, 0.07, D, { color: pick(['#c89a68', '#b98a5a', '#d4a878', '#c09262'], r()), along: true }); }
    wood.at(d.x, d.y - 0.17, d.z);
    for (const s of [-1, 1]) { wood.box(0, 0, s * (D / 2 - 0.05), W, 0.2, 0.1, { color: '#8f633c' }); wood.box(s * (W / 2 - 0.05), 0, 0, 0.1, 0.2, D, { color: '#8f633c', along: true }); }
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) wood.box(a * (W / 2 - 0.2), -0.45, b * (D / 2 - 0.2), 0.14, 0.9, 0.14, { color: '#6f4a2c', ao: 0.6 });
    // 上平台的一階
    wood.at(d.x + W / 2 + 0.2, d.y - 0.27, d.z + 1.2);
    wood.box(0, 0, 0, 0.36, 0.08, 1.4, { color: '#c89a68', along: true });
    // 遮陽傘：八片一紅一白
    // 傘在左前方，坐在右邊那張的時候花瓶岩不會被傘擋住
    const [ux, uz] = [d.x - 1.35, d.z - 0.95];
    flat.at(ux, d.y, uz);
    flat.cyl(0, 0, 0, 0.035, 0.03, 3.05, 8, '#f0ead8');
    flat.cyl(0, 0, 0, 0.24, 0.2, 0.1, 12, '#c8bfa8', 0.8, '#d8d0bc');
    flat.cyl(0, 3.02, 0, 0.05, 0.02, 0.12, 6, '#f0ead8');
    const RIM = 1.75;
    for (let k = 0; k < 16; k += 1) {
      const [a, b] = [(k / 16) * 6.2832, ((k + 1) / 16) * 6.2832];
      const c = Math.floor(k / 2) % 2 ? d.c : '#fffaf0';
      const p = (t: number, q: number, y: number): V3 => [Math.sin(t) * q, y, Math.cos(t) * q];
      const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const [q0, y0, q1, y1] of [[RIM, 2.52, 0.95, 2.84], [0.95, 2.84, 0, 3.03]] as const) {
        flat.quad([p(a, q0, y0), p(b, q0, y0), p(b, q1, y1), p(a, q1, y1)], uv, [c], [1]);
        flat.quad([p(b, q0, y0 - 0.01), p(a, q0, y0 - 0.01), p(a, q1, y1 - 0.01), p(b, q1, y1 - 0.01)], uv, [c], [0.74]);
      }
      // 傘邊的荷葉邊
      flat.quad([p(a, RIM, 2.36), p(b, RIM, 2.36), p(b, RIM, 2.52), p(a, RIM, 2.52)], uv, [c], [0.95]);
      flat.quad([p(b, RIM - 0.01, 2.36), p(a, RIM - 0.01, 2.36), p(a, RIM - 0.01, 2.52), p(b, RIM - 0.01, 2.52)], uv, [c], [0.7]);
    }
    // 兩張躺椅，面向海
    [0.95, -0.45].forEach((dx, i) => {
      const x = d.x + dx + 0.05;
      const z = d.z - 0.35;
      wood.at(x, d.y, z);
      for (const s of [-1, 1]) { wood.box(s * 0.29, 0.27, -0.05, 0.06, 0.07, 1.75, { color: '#a8743f', along: true }); for (const q of [-0.8, 0.62]) wood.box(s * 0.29, 0.13, q, 0.06, 0.26, 0.06, { color: '#8a5a32' }); }
      for (let k = 0; k < 9; k += 1) wood.box(0, 0.31, -0.86 + k * 0.145, 0.62, 0.025, 0.1, { color: '#c89058' });
      flat.at(x, d.y, z);
      flat.box(0, 0.36, -0.28, 0.56, 0.08, 1.2, { color: '#fbf6ea' });
      for (const q of [-0.62, -0.3]) flat.box(0, 0.362, q, 0.565, 0.083, 0.12, { color: '#3aa8b8' });
      // 斜斜的椅背
      wood.at(x, d.y + 0.33, z + 0.36, 0, 0.62);
      wood.box(0, 0.4, 0, 0.62, 0.85, 0.05, { color: '#b07a48' });
      flat.m.copy(wood.m);
      flat.box(0, 0.4, -0.06, 0.55, 0.78, 0.08, { color: '#fbf6ea' });
      flat.box(0, 0.62, -0.11, 0.4, 0.2, 0.06, { color: '#3aa8b8' });
      const yaw = Math.atan2(VASE.x - x, z - VASE.z);
      seats.push({ index: d.first + (dx > 0 ? 0 : 1), x, y: d.y + 0.4, z: z + 0.02, face: Math.PI - yaw * 0.45, view: { yaw: yaw * 0.9 + (i ? 0.02 : -0.02), dist: 4.9, up: 1.35, aim: 1.5 } });
    });
    // 小圓桌：椰子、面鏡
    const tx = d.x + 0.3;
    wood.at(tx, d.y, d.z - 0.55);
    wood.cyl(0, 0, 0, 0.04, 0.04, 0.42, 6, '#8a5a32');
    wood.cyl(0, 0.42, 0, 0.24, 0.24, 0.04, 14, '#c89058', 1, '#d8a870');
    toys.ball(tx - 0.07, d.y + 0.57, d.z - 0.55, 0.1, 0.11, 0.1, (_x, y) => (y > 0.7 ? '#f8f2e0' : '#7fae4a'), 12);
    toys.tube(new Vector3(tx - 0.07, d.y + 0.62, d.z - 0.55), new Vector3(tx, d.y + 0.84, d.z - 0.57), 0.012, '#ff6a5a', '#ffffff', 5);
    toys.ball(tx + 0.1, d.y + 0.49, d.z - 0.47, 0.075, 0.03, 0.045, '#22303c', 10);
    // 平台四角的燈柱，之後拉燈串
    for (const [a, b] of [[-1, 1], [-1, -1], [1, -1], [1, 1]] as const) {
      // 避開四個座位往花瓶岩看的方向
      const [px0, pz] = [d.x + (a > 0 ? -1 : a * (W / 2 - 0.08)), d.z + (a < 0 && b > 0 ? 0.3 : b * (D / 2 - 0.08))];
      if (a > 0 && b > 0) continue;
      // 後面那個平台的前緣就在另外兩個座位的鏡頭前面：柱子往後放，另一條燈串直接拉到前面那把傘
      if (d.first === 4 && b < 0) {
        if (a > 0) { const f = DECKS[1]; strings.push(new Vector3(f.x - 1.35, f.y + 2.95, f.z - 0.95)); continue; }
        wood.at(px0, d.y, d.z - 0.6);
        wood.cyl(0, 0, 0, 0.05, 0.04, 2.5, 7, '#a8743f');
        strings.push(new Vector3(px0, d.y + 2.45, d.z - 0.6));
        continue;
      }
      wood.at(px0, d.y, pz);
      wood.cyl(0, 0, 0, 0.05, 0.04, 2.5, 7, '#a8743f');
      strings.push(new Vector3(px0, d.y + 2.45, pz));
    }
    strings.push(new Vector3(ux, d.y + 2.95, uz));
    for (let q = -2; q <= 2; q += 1) solid.push({ x: d.x + 1.05, z: d.z + q * 0.95, r: 1.2 });
    lamp(d.x + 0.6, d.y + 2.1, d.z - 1.2, 1.1);
    lamp(d.x - 0.9, d.y + 2.1, d.z + 0.4, 0.8);
  }
  // 平台後面的轉角：斜斜的一排，沿著左邊走過來會滑過去
  for (const [x, z] of [[-4.7, 14.7], [-3.7, 13.1], [-2.8, 11.7]] as const) solid.push({ x, z, r: 2 });
  for (const o of [0, 4]) {
    const top = strings[o + 3]!;
    for (const k of [0, 1, 2]) rope(flat, top, strings[o + k]!, 0.16, 0.014, '#4a3a2c', (p) => bulb(p.x, p.y - 0.07, p.z));
    rope(flat, strings[o]!, strings[o + 1]!, 0.34, 0.014, '#4a3a2c', (p) => bulb(p.x, p.y - 0.07, p.z));
    rope(flat, strings[o + 1]!, strings[o + 2]!, 0.3, 0.014, '#4a3a2c', (p) => bulb(p.x, p.y - 0.07, p.z));
  }

  // 玻璃底船的木碼頭：從沙灘伸到海裡
  {
    const [X, Y, a, b] = [-6.4, 0.78, 2.7, -7.6];
    for (let z = a; z > b; z -= 0.25) { wood.at(X, Y, z); wood.box(0, 0, 0, 1.7, 0.075, 0.228, { color: pick(['#c89a68', '#b98a5a', '#d4a878', '#c09262'], r()) }); }
    for (const s of [-1, 1]) {
      wood.at(X + s * 0.74, Y - 0.15, (a + b) / 2);
      wood.box(0, 0, 0, 0.12, 0.22, a - b, { color: '#7a5434', along: true });
      for (let z = a - 0.3; z > b; z -= 2.45) { const g = groundY(X + s * 0.8, z); wood.at(X + s * 0.8, 0, z); wood.cyl(0, g - 0.4, 0, 0.1, 0.085, Y + 0.45 - g + 0.4, 8, '#7a5838', 0.6); wood.cyl(0, Y + 0.44, 0, 0.115, 0.115, 0.05, 8, '#d8c49c', 1, '#e8d8b4'); }
    }
    // 上碼頭的兩階、船的牌子、最外面的燈
    for (const [y, z] of [[0.52, a + 0.3], [0.26, a + 0.6]] as const) { wood.at(X, y, z); wood.box(0, 0, 0, 1.5, 0.08, 0.34, { color: '#b98a5a' }); }
    const [px0, pz] = [X + 0.95, a - 0.1];
    for (const g of [wood, signs]) g.at(px0, 0, pz, 0.35);
    wood.cyl(0, -0.3, 0, 0.055, 0.05, 2.5, 7, '#8a5f3a');
    wood.box(0, 1.88, 0.03, 1.44, 0.45, 0.06, { color: '#8a5a32' });
    sign(signs, 'boat', 0, 1.88, 0.065, 1.38);
    for (const z of [b + 0.35, -2.4]) { wood.at(X - 0.8, Y, z); wood.cyl(0, 0, 0, 0.05, 0.04, 1.9, 7, '#8a5f3a'); bulb(X - 0.8, Y + 2, z, 0.11); lamp(X - 0.5, Y + 1.7, z, 0.85); }
  }

  // 浮潛出租的小攤：茅草屋頂、檯子上一排面鏡和呼吸管、掛著救生衣、救生圈、插在沙裡的蛙鞋
  const STALL = { x: 7, z: 12.2, ry: -0.75 };
  {
    const y = groundY(STALL.x, STALL.z) - 0.05;
    const base = () => { for (const g of [wood, flat, signs]) g.at(STALL.x, y, STALL.z, STALL.ry); };
    base();
    for (const [a, b] of [[-1.4, 0.7], [1.4, 0.7], [-1.4, -0.7], [1.4, -0.7]] as const) wood.cyl(a, -0.4, b, 0.07, 0.06, 2.85, 8, '#8a5f3a', 0.75);
    wood.box(0, 0.5, 0.55, 2.9, 0.95, 0.12, { color: '#a8743f', ao: 0.7 });
    wood.box(0, 1.0, 0.5, 3.1, 0.07, 0.62, { color: '#d0a070', along: true });
    wood.box(0, 1.2, -0.72, 2.8, 2.1, 0.06, { color: '#9a6a40', ao: 0.7 });
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 5; k += 1) for (let i = 0; i < 26; i += 1) {
      // 一層一層的茅草
      const [x0, x1] = [-1.85 + (i / 26) * 3.7, -1.85 + ((i + 1) / 26) * 3.7];
      const [z0, y0] = [1.3 - k * 0.27, 2.32 + k * 0.19];
      const c = pick(['#d8b468', '#c8a058', '#e4c47c', '#b89048'], r());
      const drop = 0.08 + r() * 0.08;
      flat.quad([[x0, y0 - drop, z0 + 0.07], [x1, y0 - drop, z0 + 0.07], [x1, y0 + 0.24, z0 - 0.3], [x0, y0 + 0.24, z0 - 0.3]], uv, [c], [0.8, 0.8, 1, 1]);
      flat.quad([[x1, y0 - drop, -z0 - 0.07], [x0, y0 - drop, -z0 - 0.07], [x0, y0 + 0.24, -z0 + 0.3], [x1, y0 + 0.24, -z0 + 0.3]], uv, [c], [0.8, 0.8, 1, 1]);
      if (!k) flat.quad([[x1, y0 - 0.02, 1.3], [x0, y0 - 0.02, 1.3], [x0, 3.2, 0], [x1, 3.2, 0]], uv, ['#8a6a38'], [0.7]);
    }
    sign(signs, 'rent', 0, 2.0, 1.36, 1.7);
    flat.box(0, 2.0, 1.33, 1.76, 0.6, 0.04, { color: '#1f6ab0' });
    const spot = (x: number, yy: number, z: number) => new Vector3(x, yy, z).applyMatrix4(wood.m);
    ['#f97316', '#fde047', '#22c55e', '#ec4899', '#38bdf8'].forEach((c, i) => {
      const x = -1.2 + i * 0.56;
      const p = spot(x, 1.08, 0.55);
      toys.ball(p.x, p.y, p.z, 0.11, 0.055, 0.07, '#1c2530', 10);
      toys.ball(p.x + 0.02, p.y + 0.03, p.z + 0.02, 0.085, 0.045, 0.055, '#8fdcf8', 8);
      toys.tube(spot(x + 0.17, 1.05, 0.45), spot(x + 0.2, 1.45, 0.38), 0.018, c, '#ffffff', 6);
    });
    for (let i = 0; i < 4; i += 1) { const x = -1.05 + i * 0.42; flat.box(x, 1.62, -0.62, 0.32, 0.5, 0.12, { color: '#ff7a1a', ao: 0.8 }); flat.box(x, 1.62, -0.555, 0.06, 0.5, 0.02, { color: '#ffd23f' }); }
    for (const x of [0.75, 1.15]) for (let k = 0; k < 12; k += 1) { const a = (k / 12) * 6.283; const p = spot(x + Math.sin(a) * 0.17, 1.62 + Math.cos(a) * 0.17, -0.6); toys.ball(p.x, p.y, p.z, 0.06, 0.06, 0.05, k % 3 ? '#e23a2a' : '#ffffff', 6); }
    ['#fde047', '#3b82f6', '#ec4899', '#22c55e'].forEach((c, i) => { for (const k of [0, 0.17]) { flat.at(STALL.x - 1.9 - i * 0.42 + k, groundY(STALL.x - 2 - i * 0.4, STALL.z + 1.2), STALL.z + 1.6 + i * 0.12, 0.2, -0.16); flat.box(0, 0.26, 0, 0.14, 0.6, 0.03, { color: c }); flat.box(0, 0.6, 0, 0.09, 0.16, 0.06, { color: '#20262e' }); } });
    for (const a of [-1.2, 0, 1.2]) { const p = spot(a, 0, 0.2); solid.push({ x: p.x, z: p.z, r: 1.05 }); }
    const p = spot(0, 2.05, 0.9);
    for (const x of [-1.5, -0.9, 0.9, 1.5]) { const b = spot(x, 2.2, 1.42); bulb(b.x, b.y, b.z, 0.07); }
    lamp(p.x, p.y, p.z, 1);
  }
  // 牌子：中澳沙灘、看海龜要保持距離
  const board = (n: 'beach' | 'turtle' | 'cave', x: number, y: number, z: number, ry: number, w: number, h: number, up: number) => {
    for (const g of [wood, signs]) g.at(x, y, z, ry);
    for (const s of [-1, 1]) wood.box(s * (w / 2 - 0.1), up / 2 - 0.15, -0.05, 0.08, up + 0.3 + h * 0.5, 0.08, { color: '#7a5232', ao: 0.7 });
    wood.box(0, up + h / 2, -0.03, w + 0.06, h + 0.06, 0.06, { color: '#8a5a32' });
    sign(signs, n, 0, up + h / 2, 0.005, w);
  };
  board('beach', -5.4, groundY(-5.4, 15.4), 15.4, 0.35, 1.9, 0.61, 1.05);
  board('turtle', 4.2, groundY(4.2, 2.6), 2.6, -0.3, 1.25, 0.73, 0.75);
  // 椰子樹：左右各一叢，框住花瓶岩
  for (const [x, z, H, lean, dir] of [[-7.6, 13.6, 7.2, 2.2, 0.7], [-9.2, 7.6, 8.2, 2.6, 1.1], [-11, 11.6, 6.6, 1.4, -0.6], [10.6, 15.5, 7.6, 2.3, -0.5], [14.5, 19, 8.4, 2.2, 0.5], [13, 25, 7, 1.6, -1.2], [-10, 21, 7.4, 1.8, 1.3], [6, 27.6, 7.8, 1.6, 0.4], [-4.6, 28, 7, 1.4, 0.9], [21, 30, 7.6, 2, 0.4]] as const) {
    palm(palmBark, frond, toys, x, z, H, lean, dir, r);
    solid.push({ x, z, r: 0.55 });
  }
  // 馬鞍藤、草、林投、碎珊瑚、漂流木
  for (let i = 0; i < 520; i += 1) {
    const [x, z] = [-14 + r() * 40, 14 + r() * 18];
    if (Math.abs(x) < 4.4 - (z - 14) * 0.02 || groundY(x, z) > 2.6 || r() > (Math.abs(x) - 4) * 0.12 + (z - 14) * 0.03) continue;
    tuft(plants.grass, r, x, groundY(x, z) - 0.04, z, 0.45 + r() * 0.35, 0.16 + r() * 0.3, pick(['#ffffff', '#f0ffd8', '#fff4d0'], r()), 2);
    if (i % 4 === 0) toys.ball(x + 0.1, groundY(x, z) + 0.14 + r() * 0.06, z, 0.06, 0.045, 0.06, pick(['#e07ac0', '#f0a0d4'], r()), 6);
  }
  for (const [x, z] of [[-9, 16.5], [-12, 17], [9, 21.5], [12.6, 21.8], [16, 24], [-7.2, 24.6], [8, 30], [18, 27]] as const) for (let k = 0; k < 4; k += 1) blob(bush, { x: x + (r() - 0.5) * 2, y: groundY(x, z) + 0.35 + r() * 0.3, z: z + (r() - 0.5) * 2, rx: 0.8, ry: 0.62, n: 14, size: 0.8, tones: ['#ffffff', '#e4f6cc', '#cde6ac'] }, r, 0.55);
  for (let i = 0; i < 130; i += 1) {
    const [x, z] = [-13 + r() * 34, 1.2 + r() ** 0.7 * 17];
    const y = groundY(x, z);
    if (y < 0.06 || y > 2.3) continue;
    const k = r();
    if (k < 0.55) toys.ball(x, y + 0.01, z, 0.03 + r() * 0.04, 0.02 + r() * 0.02, 0.03 + r() * 0.05, pick(['#ffffff', '#f4e2d4', '#e8cdbc'], r()), 5);
    else { const a = r() * 6.28; toys.tube(new Vector3(x, y + 0.02, z), new Vector3(x + Math.sin(a) * 0.13, y + 0.03, z + Math.cos(a) * 0.13), 0.014, '#fffaf0', '#fffaf0', 4); if (k > 0.8) toys.tube(new Vector3(x + Math.sin(a) * 0.06, y + 0.025, z + Math.cos(a) * 0.06), new Vector3(x + Math.sin(a + 1) * 0.12, y + 0.03, z + Math.cos(a + 1) * 0.12), 0.011, '#fffaf0', '#fffaf0', 4); }
  }
  for (const [x, z, a, l] of [[10.6, 6.6, 0.4, 2.2], [-9.4, 4.2, -0.8, 1.7]] as const) { wood.at(x, groundY(x, z) + 0.1, z, a, Math.PI / 2 - 0.05); wood.cyl(0, 0, 0, 0.14, 0.08, l, 8, '#cbb89c', 1, '#e0d0b4'); }
  // 沙灘後面堤上的幾間店：潛水、民宿、伴手禮
  ([['dive', 1.5, 41, '#d6eaf2', '#3f86ac', 0], ['inn', 9.5, 41.6, '#f4f1e8', '#8a9aa8', 1], ['gift', 17.5, 43.4, '#f2dcc8', '#b8603c', 0]] as const).forEach(([n, x, z, wall, roof, tall]) => {
    const y = groundY(x, z) - 0.2;
    const H = 3.1 + tall * 2.6;
    for (const g of [wood, flat, signs, lamps]) g.at(x, y, z, Math.PI);
    flat.box(0, H / 2, 0, 6.6, H, 5, { color: wall, ao: 0.75 });
    flat.box(0, H + 0.12, 0, 7.1, 0.26, 5.5, { color: roof });
    for (let f = 0; f <= tall; f += 1) for (const q of [-2, 0, 2]) { if (!f && !q) continue; flat.box(q, 1.5 + f * 2.7, 2.51, 1.25, 1.15, 0.05, { color: '#5a7488' }); lamps.box(q, 1.5 + f * 2.7, 2.53, 1.05, 0.95, 0.05, { color: '#ffffff' }); flat.box(q, 1.5 + f * 2.7, 2.565, 0.06, 0.95, 0.03, { color: '#5a7488' }); }
    wood.box(0, 1.05, 2.52, 1.2, 2.1, 0.08, { color: '#8a5f3a' });
    for (let k = 0; k < 11; k += 1) flat.quad([[-3.3 + k * 0.6, 2.45, 3.6], [-2.7 + k * 0.6, 2.45, 3.6], [-2.7 + k * 0.6, 2.8, 2.5], [-3.3 + k * 0.6, 2.8, 2.5]], [[0, 0], [1, 0], [1, 1], [0, 1]], [k % 2 ? '#ffffff' : roof], [1]);
    sign(signs, n, 0, H + 0.62, 2.6, 2);
    flat.box(0, H + 0.62, 2.56, 2.1, 0.95, 0.06, { color: roof });
  });

  // ═══ 珊瑚礁 ═══
  const at = (s: number, lat: number) => toWorld(s, lat);
  // 哪一種珊瑚比較多（海扇、海葵很細，少一點）
  const KINDS = [0, 1, 2, 3, 1, 2, 4, 3, 0, 5];
  const [R0, R1] = [S.float + 3, S.land - 8];
  // 大石頭：左右兩排，中間是游泳的水道；右邊中段空出來給海龜並排游
  const big: { x: number; z: number; w: number; h: number; y: number }[] = [];
  const bommie = (s: number, lat: number, w: number, h: number) => {
    const p = at(s, lat);
    if (Math.hypot(p.x - VASE.x, p.z - VASE.z) < w + 5.6 || big.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < (b.w + w) * 0.72)) return;
    const y = bedAt(p.x, p.z);
    if (y + h > -0.7) h = -0.7 - y;
    if (h < 0.5) return;
    big.push({ ...p, w, h, y });
    boulders.push({ x: p.x, y, z: p.z, r: w * 1.05, h });
    rock(reef, p.x, y, p.z, w, h, r, pick([['#6f6a80', '#b498a4'], ['#77705f', '#b8a888'], ['#5f6c80', '#9aa4a8'], ['#806a6c', '#c49c94']] as const, r()));
    for (let k = 0; k < 2; k += 1) { const a = r() * 6.28; rock(reef, p.x + Math.sin(a) * w * 0.85, y, p.z + Math.cos(a) * w * 0.85, w * 0.5, h * (0.35 + r() * 0.3), r, ['#6a6878', '#a8989c']); }
    const n = Math.round((2 + w * 1.4) * (mobile ? 0.7 : 1));
    for (let k = 0; k < n; k += 1) {
      const a = k * 2.4 + r();
      const up = 0.25 + r() * 0.75;
      const d = Math.sqrt(1 - up * up) * 0.92;
      coral(reef, weed, p.x + Math.sin(a) * d * w, y + up * h * 0.93, p.z + Math.cos(a) * d * w, 0.6 + r() * 0.75, KINDS[Math.floor(r() * 10)]!, r);
    }
  };
  // 一定要有的幾塊（構圖）：入口左邊、轉彎外側的高牆、海龜出現的背景、出口前
  for (const [s, lat, w, h] of [[34, -8, 2.4, 3], [40, -9.5, 3.2, 4.1], [46.5, -7.4, 2, 2.4], [52, -10.4, 3.4, 4.3], [58, -7.8, 2.3, 2.8], [64, -9.6, 2.9, 3.6], [45, 13.5, 3.2, 3.7], [53, 15.5, 3.6, 4.2], [61, 13.2, 3, 3.4], [68, 11.4, 2.5, 2.8], [71, -7, 1.9, 2.2], [75, 8.2, 1.9, 1.9]] as const) bommie(s, lat, w, h);
  for (let i = 0; i < 90; i += 1) { const s = R0 + r() * (R1 - R0 + 4); const side = r() < 0.5 ? -1 : 1; const lat = side * ((side > 0 && s > 38 && s < 72 ? 12 : 6.8) + r() * 15); bommie(s, lat, 1 + r() * 2.2, 0.8 + r() * 3); }
  // 沙地上的珊瑚：路中間的矮矮的，游過去看得到
  const placed: { x: number; z: number }[] = [];
  const floorCoral = (s: number, lat: number, k: number, kind: number) => {
    const p = at(s, lat);
    if (big.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < b.w * 1.05) || placed.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.75) || Math.hypot(p.x - VASE.x, p.z - VASE.z) < 4.4) return;
    placed.push(p);
    coral(reef, weed, p.x, bedAt(p.x, p.z) - 0.06, p.z, k, kind, r);
  };
  for (let i = 0; i < Math.round(112 * (mobile ? 0.8 : 1)); i += 1) { const lat = (r() < 0.5 ? -1 : 1) * r() ** 0.8 * 12; floorCoral(R0 + 1 + r() * (R1 - R0), lat, Math.abs(lat) < 2.6 ? 0.55 + r() * 0.3 : 0.8 + r() * 0.8, KINDS[Math.floor(r() * 10)]!); }
  // 快上岸的沙坡：幾叢矮的
  for (const [s, lat, kind] of [[75, -3.4, 0], [77, 3.2, 3], [79, -4.6, 2], [80.5, 4.6, 0], [82, -2.8, 3], [83, 5.6, 2], [84.5, -5, 0], [85, 3, 3], [86.5, 4.4, 0]] as const) floorCoral(s, lat, 0.62, kind);
  // 花瓶岩腳下的珊瑚
  for (let k = 0; k < 26; k += 1) { const [a, d] = [k * 2.4, 3.6 + r() * 2.6]; const [x, z] = [VASE.x + Math.sin(a) * d, VASE.z + Math.cos(a) * d]; coral(reef, weed, x, Math.max(bedAt(x, z), -6.4 + Math.max(0, 5.2 - d) * 1.25) - 0.05, z, 0.7 + r() * 0.6, k % 6, r); }
  // 海草床：海龜在這裡吃草
  const meadow = at(58, 4.4);
  for (let i = 0; i < Math.round(420 * few); i += 1) { const [a, d] = [r() * 6.28, Math.sqrt(r()) * 5]; const [x, z] = [meadow.x + Math.sin(a) * d, meadow.z + Math.cos(a) * d * 0.8]; blades(weed, x, bedAt(x, z) - 0.04, z, 0.4 + r() * 0.4, pick(['#5fae52', '#7cc05c', '#4a9a56'], r()), r); }
  for (let i = 0; i < 26; i += 1) { const p = at(R0 + r() * (R1 - R0), (r() < 0.5 ? -1 : 1) * (4 + r() * 9)); if (!big.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < b.w)) seaweed(weed, p.x, bedAt(p.x, p.z) - 0.05, p.z, 1 + r() * 1.3, r); }
  // 藍指海星、海參、硨磲貝
  for (let i = 0; i < 22; i += 1) {
    const p = at(R0 + r() * (R1 - R0), (r() - 0.5) * 11);
    const y = bedAt(p.x, p.z) + 0.03;
    if (big.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < b.w)) continue;
    if (i % 3) for (let k = 0; k < 5; k += 1) { const a = (k / 5) * 6.283 + i; toys.tube(new Vector3(p.x, y, p.z), new Vector3(p.x + Math.sin(a) * 0.24, y, p.z + Math.cos(a) * 0.24), 0.034, i % 2 ? '#2f6af0' : '#ff7a3a', i % 2 ? '#5a94ff' : '#ffb070', 6); }
    else {
      for (const s of [-1, 1]) toys.ball(p.x + s * 0.07, y + 0.1, p.z, 0.12, 0.2, 0.34, '#cfc4ac', 12);
      for (let k = -5; k <= 5; k += 1) toys.ball(p.x + Math.sin(k * 1.9) * 0.07, y + 0.29 - Math.abs(k) * 0.012, p.z + k * 0.056, 0.07, 0.035, 0.045, k % 2 ? '#4a5af0' : '#2ad0d8', 6);
    }
  }
  // 浮潛區的浮球線：一顆橘、一顆黃
  const line: Vector3[] = [];
  for (const [x, z] of [[24, -6], [23, -16], [19.5, -27], [12.5, -37], [2, -47], [-9, -57], [-21, -65]] as const) line.push(new Vector3(x, 0, z));
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const n = Math.round(a.distanceTo(b) / 1.7);
    for (let k = 0; k < n; k += 1) { const p = a.clone().lerp(b, k / n); toys.ball(p.x, 0.03, p.z, 0.17, 0.15, 0.17, (i + k) % 2 ? '#ff7a1a' : '#fde047', 9); }
    rope(flat, a.clone().setY(-0.02), b.clone().setY(-0.02), 0, 0.025, '#e8e2d0');
  }
  // 停在外面的小漁船
  for (const [x, z, ry, c] of [[34, -46, 0.5, '#3a8ab8'], [58, -22, -0.7, '#2f9a7a'], [22, -82, 1.1, '#d8603a'], [46, 34, 0.2, '#3a8ab8']] as const) {
    flat.at(x, 0, z, ry);
    const ring = (y: number, w: number, l: number): V3[] => [[0, y + 0.45, l], [w, y + 0.1, l * 0.45], [w, y, -l * 0.8], [w * 0.75, y, -l], [-w * 0.75, y, -l], [-w, y, -l * 0.8], [-w, y + 0.1, l * 0.45]];
    const rows = [ring(-0.5, 0.7, 2.6), ring(0.25, 1.1, 3.3), ring(0.65, 1.2, 3.6), ring(0.85, 1.22, 3.65)];
    for (let k = 0; k < 3; k += 1) for (let i = 0; i < 7; i += 1) { const j = (i + 1) % 7; flat.quad([rows[k]![j]!, rows[k]![i]!, rows[k + 1]![i]!, rows[k + 1]![j]!], [[0, 0], [1, 0], [1, 1], [0, 1]], [k === 1 ? c : k ? '#ffffff' : '#c8483a'], [1]); }
    flat.box(0, 0.7, -0.3, 2.2, 0.08, 6, { color: '#e8dcc4' });
    flat.box(0, 1.45, -1.2, 1.5, 1.5, 1.8, { color: '#fbf8f0', ao: 0.85 });
    flat.box(0, 2.25, -1.2, 1.8, 0.12, 2.1, { color: c });
    flat.box(0, 1.75, -0.28, 1.2, 0.5, 0.04, { color: '#3a5468' });
    flat.cyl(0, 2.3, -1.2, 0.04, 0.03, 1.6, 5, '#e8e2d0');
    lamps.at(x, 0, z, ry);
    lamps.box(0, 3.85, -1.2, 0.16, 0.16, 0.16, { color: '#ffffff' });
  }

  // ═══ 美人洞的木棧道 ═══
  {
    const H = WALK.half;
    const TONES = ['#b98a5c', '#a87a4e', '#c79a6a', '#b08254'];
    const end = LENGTH + 1.6;
    const deckY = (s: number) => (s < WALK.up ? heightAt(Math.floor((s - WALK.from) / 0.5) * 0.5 + WALK.from + 0.25) : WALK.y);
    for (let s = WALK.from; s < end; s += 0.25) { place(PATH, wood, s + 0.125, 0, deckY(s) - 0.04); wood.box(0, 0, 0, H * 2 + 0.1, 0.075, 0.228, { color: pick(TONES, r()) }); if (s < WALK.up && Math.round((s - WALK.from) * 4) % 2 === 0) wood.box(0, -0.13, 0.1, H * 2, 0.2, 0.03, { color: '#7a5434' }); }
    for (let s = WALK.from + 0.6; s < end; s += 1) for (const lat of [-H + 0.12, H - 0.12]) { place(PATH, wood, s, lat, deckY(s) - 0.2); wood.box(0, 0, 0, 0.12, 0.24, 1.04, { color: '#7a5434', along: true }); }
    for (let s = WALK.up; s < end; s += 2.4) for (const lat of [-H + 0.12, H - 0.12]) { const q = place(PATH, wood, s, lat, 0); const g = groundY(q.x, q.z); wood.cyl(0, g - 0.4, 0, 0.1, 0.09, WALK.y - g + 0.3, 7, '#6f4c30', 0.6); }
    // 往海伸出去的兩個看海平台
    const gaps: [number, number][] = [];
    const OUT = 3.1;
    S.bench.forEach((s, i) => {
      const D = 2;
      gaps.push([s - D, s + D]);
      for (let k = 0; k < 13; k += 1) { place(PATH, wood, s, H + 0.05 + (k + 0.5) * (OUT / 13), WALK.y - 0.04); wood.box(0, 0, 0, OUT / 13 - 0.02, 0.075, D * 2, { color: pick(TONES, r()), along: true }); }
      for (const a of [-1, 1]) for (const lat of [H + 0.4, H + OUT - 0.15]) { const q = place(PATH, wood, s + a * (D - 0.15), lat, 0); const g = groundY(q.x, q.z); wood.cyl(0, g - 0.5, 0, 0.12, 0.1, WALK.y - g + 0.4, 7, '#6f4c30', 0.6); }
      place(PATH, wood, s, H + OUT, WALK.y - 0.2);
      wood.box(0, 0, 0, 0.1, 0.26, D * 2, { color: '#7a5434', along: true });
      // 長椅：朝著夕陽和花瓶岩
      const c = at(s, H + 1.15);
      const yaw = 2.2;
      const face = Math.PI - yaw;
      wood.at(c.x, WALK.y, c.z, face);
      for (let k = 0; k < 4; k += 1) wood.box(0, 0.45, -0.21 + k * 0.14, 1.9, 0.055, 0.12, { color: ['#d8a870', '#c8965e'][k % 2]! });
      for (const x of [-0.72, 0.72]) { wood.box(x, 0.21, 0, 0.12, 0.42, 0.46, { color: '#7a5434', ao: 0.7 }); }
      wood.box(0, 0.2, 0, 1.4, 0.07, 0.08, { color: '#7a5434' });
      [0.47, -0.47].forEach((dx, k) => { const v = new Vector3(dx, 0.48, 0.02).applyMatrix4(wood.m); seats.push({ index: i * 2 + k, x: v.x, y: v.y, z: v.z, face, view: { yaw: yaw + 0.02, dist: 4.3, up: 1.2, aim: 1.42 } }); });
      for (const x of [-0.6, 0.6]) { const v = new Vector3(x, 0, 0).applyMatrix4(wood.m); solid.push({ x: v.x, z: v.z, r: 0.62 }); }
    });
    // 欄杆：木柱和兩條繩子，平台那裡繞出去
    const post = (s: number, lat: number, light = false) => {
      const y = s < WALK.up ? deckY(s) : WALK.y;
      const q = place(PATH, wood, s, lat, y);
      wood.box(0, 0.42, 0, 0.11, 0.9, 0.11, { color: '#8a6040', ao: 0.8 });
      wood.box(0, 0.89, 0, 0.15, 0.05, 0.15, { color: '#a87a4e' });
      if (light) { lamps.m.copy(wood.m); lamps.box(0, 1.03, 0, 0.13, 0.2, 0.13, { color: '#ffffff' }); wood.box(0, 1.16, 0, 0.21, 0.05, 0.21, { color: '#6f4c30' }); lamp(q.x, y + 1.3, q.z, 1); }
      return new Vector3(q.x, y, q.z);
    };
    let last: Vector3 | null = null;
    const next = (s: number, lat: number, light = false) => { const p = post(s, lat, light); if (last) for (const h of [0.46, 0.78]) rope(flat, last.clone().setY(last.y + h), p.clone().setY(p.y + h), 0.07, 0.03, '#d8c49c'); last = p; };
    const lat0 = H - 0.05;
    const run = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 1.9)); for (let i = 0; i <= n; i += 1) next(a + ((b - a) * i) / n, lat0, (i % 2 === 0 && a < WALK.up) || i === n); };
    run(WALK.from + 0.3, gaps[0]![0] - 0.02);
    gaps.forEach(([a, b], i) => {
      for (const [s, lat] of [[a, H + OUT / 2], [a, H + OUT - 0.08], [(a + b) / 2, H + OUT - 0.08], [b, H + OUT - 0.08], [b, H + OUT / 2]] as const) next(s, lat);
      run(b + 0.02, i ? end - 0.1 : gaps[1]![0] - 0.02);
    });
    next(end - 0.1, 0);
    next(end - 0.1, -H + 0.1);
    // 靠崖那邊矮矮的燈
    for (const s of [WALK.up + 1, S.bench[0] - 0.6, S.bench[0] + 4.2, S.bench[1] + 0.4, S.bench[1] + 5]) {
      const q = place(PATH, wood, s, -H + 0.14, WALK.y);
      wood.box(0, 0.2, 0, 0.14, 0.4, 0.14, { color: '#6f4c30' });
      lamps.m.copy(wood.m);
      lamps.box(0, 0.47, 0, 0.16, 0.16, 0.16, { color: '#ffffff' });
      wood.box(0, 0.575, 0, 0.24, 0.05, 0.24, { color: '#6f4c30' });
      lamp(q.x + 0.3, q.y + 0.8, q.z, 0.8);
    }
    // 美人洞：洞口的木牌、洞裡的光
    const cave = CAVES[0]!;
    // 牌子立在階梯左邊，走上來正對著
    { const s = WALK.from + 1.2; const [q, f] = [at(s, -2.75), frameAt(s)]; board('cave', q.x, groundY(q.x, q.z), q.z, Math.atan2(-f.tx, -f.tz) + 0.25, 1.5, 0.53, 1.35); }
    lamp(cave.x - 2, 1.5, cave.z, 1.2, '#ffb060');
    // 洞裡和崖腳的石頭、礁岩平台上的潮池
    for (let i = 0; i < 60; i += 1) {
      const s = S.land - 3 + r() * 36;
      const lat = r() < 0.45 ? -3 - r() * 0.9 : 2.6 + r() * 5.4;
      const p = at(s, lat);
      if (Math.abs(lat) < 5.2 && lat > 0 && s < WALK.from + 1) continue;
      const g = groundY(p.x, p.z);
      const w = 0.3 + r() * 0.8;
      rock(toys, p.x, g - 0.06, p.z, w, w * (0.45 + r() * 0.4), r, ['#a3967e', '#c0b49a']);
    }
  }
  // 左邊的礁岩海岸、上岸的小沙灘旁邊的石頭
  for (let i = 0; i < 110; i += 1) {
    const [x, z] = [-15 - r() * 22, -2 - r() * 54];
    const g = groundY(x, z);
    const n = nearest(x, z);
    if (g < -2.6 || g > 1.7 || n.dist < 5.4) continue;
    const w = 0.4 + r() ** 2 * 1.7;
    rock(toys, x, g - 0.1, z, w, w * (0.5 + r() * 0.5), r, g < 0.1 ? ['#7f7a64', '#a09780'] : ['#a3967e', '#c4b89e']);
  }

  // ═══ 魚 ═══
  const ring = (s: number, lat: number, y: number, a: number, b: number, o: Partial<Swim> = {}): Swim => { const p = at(s, lat); const f = frameAt(s); return { x: p.x, y, z: p.z, rot: Math.atan2(f.tz, f.tx), a, b, phase: r() * 6.283, speed: 0.3, size: 0.3, bob: 0.1, seed: r() * 9, ...o }; };
  const school = (list: Swim[], n: number, s: number, lat: number, y: number, a: number, b: number, o: { speed: number; size: number; tall: number; wide: number; arc: number }) => {
    const p0 = r() * 6.283;
    for (let i = 0; i < Math.round(n * few); i += 1) { const k = 1 + (r() + r() - 1) * o.wide; list.push(ring(s, lat, y + (r() + r() - 1) * o.tall, a * k, b * k, { phase: p0 + (r() + r() - 1) * o.arc, speed: o.speed, size: o.size * (0.8 + r() * 0.4), bob: 0.08 })); }
  };
  const [silver, sergeants, chromis, parrots, idols, butter, clowns, pinks]: Swim[][] = [[], [], [], [], [], [], [], []];
  // 石頭上面一團一團的藍綠光鰓魚、花鱸
  big.filter((b) => b.h > 1.7).slice(0, 12).forEach((b, i) => {
    const list = i % 2 ? pinks! : chromis!;
    for (let k = 0; k < Math.round((i % 2 ? 20 : 26) * few); k += 1) { const q = b.w * (0.35 + r() * 0.75); list.push({ x: b.x, y: Math.min(-0.5, b.y + b.h + 0.25 + (r() + r()) * 0.55), z: b.z, rot: r() * 3, a: q, b: q * (0.5 + r() * 0.4), phase: r() * 6.283, speed: (i % 4 < 2 ? 1 : -1) * (0.22 + r() * 0.12), size: 0.17 + r() * 0.09, bob: 0.12, seed: r() * 9 }); }
  });
  school(sergeants!, 22, 36, -4.9, -2.7, 4, 1.4, { speed: 0.2, size: 0.3, tall: 0.6, wide: 0.24, arc: 0.7 });
  school(sergeants!, 20, 50, -5.4, -2.4, 4.4, 1.2, { speed: -0.18, size: 0.32, tall: 0.6, wide: 0.24, arc: 0.6 });
  school(sergeants!, 16, 72, 6, -2.3, 3, 1.6, { speed: 0.2, size: 0.28, tall: 0.5, wide: 0.24, arc: 0.7 });
  school(butter!, 10, 43, -5.2, -3.6, 3.4, 1.3, { speed: 0.16, size: 0.4, tall: 0.4, wide: 0.24, arc: 0.4 });
  school(butter!, 8, 62, -5.6, -3.2, 2.8, 1.2, { speed: -0.17, size: 0.4, tall: 0.4, wide: 0.24, arc: 0.4 });
  school(idols!, 6, 39, 6.8, -3.4, 2.8, 1.8, { speed: 0.17, size: 0.42, tall: 0.3, wide: 0.2, arc: 0.45 });
  school(idols!, 6, 55, -6.2, -3.4, 4, 1.6, { speed: 0.15, size: 0.46, tall: 0.3, wide: 0.2, arc: 0.4 });
  for (let i = 0; i < 9; i += 1) parrots!.push(ring(36 + i * 4.4, (i % 2 ? 1 : -1) * (5.4 + r() * 1.6), -3.9 - r() * 0.7, 2.2 + r() * 2, 1 + r(), { speed: (r() < 0.5 ? -1 : 1) * 0.17, size: 0.62 + r() * 0.2 }));
  // 丁香魚：右上方一大群閃閃的
  for (let i = 0; i < Math.round(200 * few); i += 1) { const h = (r() + r() - 1) * 0.95; const k = 3 * Math.sqrt(1 - h * h) * (0.55 + 0.45 * Math.sqrt(r())); silver!.push(ring(57.5, 11.5, -2.5 + h * 1.6, k * 1.35, k, { speed: -0.7 / Math.max(0.8, k), size: 0.24 + r() * 0.08, bob: 0.1 })); }
  school(silver!, 60, 41, 7.5, -1.7, 6, 3, { speed: 0.17, size: 0.24, tall: 0.5, wide: 0.24, arc: 0.7 });
  // 小丑魚和海葵：晚上海葵有一點光
  for (const [s, lat] of [[35, 2.6], [41, -2.9], [47, -3.2], [54, -2.6], [61.5, 2.7], [67, -3]] as const) {
    const p = at(s, lat);
    const y = bedAt(p.x, p.z);
    for (const [a, b] of [[0, 0], [0.4, 0.22], [-0.2, 0.4]] as const) coral(reef, weed, p.x + a, y - 0.05, p.z + b, 1.15, 5, r);
    for (let i = 0; i < 4; i += 1) clowns!.push({ x: p.x, y: y + 0.6 + r() * 0.3, z: p.z, rot: 0, a: 0.28 + r() * 0.24, b: 0.26 + r() * 0.2, phase: r() * 6.28, speed: (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), size: 0.24 + r() * 0.06, bob: 0.07, seed: r() * 9 });
    lamp(p.x, y + 1.1, p.z, 0.75, lat > 0 ? '#5fc8ff' : '#a88cff');
  }
  swimmers(kit, sea, sardine(), 'fish', silver!);
  swimmers(kit, sea, fish('sergeant'), 'fish', sergeants!);
  swimmers(kit, sea, fish('chromis'), 'fish', chromis!);
  swimmers(kit, sea, fish('parrot'), 'fish', parrots!);
  swimmers(kit, sea, fish('idol'), 'fish', idols!);
  swimmers(kit, sea, reefFish('butterfly'), 'fish', butter!);
  swimmers(kit, sea, reefFish('clown'), 'fish', clowns!);
  swimmers(kit, sea, fish('anthias'), 'fish', pinks!);
  swimmers(kit, sea, ray(), 'ray', [ring(66, 13, -3.4, 5, 3, { speed: 0.1, size: 1.6, bob: 0.3 })]);
  // 海鷗：花瓶岩附近、沙灘上面、棧道外面
  swimmers(kit, sea, gull(), 'gull', [[VASE.x, 13.6, VASE.z, 7], [VASE.x + 3, 11.8, VASE.z + 6, 11], [4, 8.6, -4, 9], [-26, 9, -76, 10], [-24, 6.6, -70, 7], [14, 15, -30, 14], [-20, 12, -84, 13]].map(([x, y, z, a], i): Swim => ({ x: x!, y: y!, z: z!, rot: i, a: a!, b: a! * 0.7, phase: i * 2.1, speed: (i % 2 ? -1 : 1) * (3.2 / a!), size: 0.95, bob: 0.8, seed: i * 1.7 })));

  // ═══ 光束、小點、氣泡 ═══
  const shafts: Parameters<typeof beams>[2] = [];
  const nb = mobile ? 20 : 40;
  for (let i = 0; i < nb; i += 1) { const p = at(R0 - 2 + (i / nb) * (R1 - R0 + 14), (i % 2 ? 1 : -1) * (1.6 + r() * 9)); shafts.push({ p: [p.x + 1.4, -0.03, p.z + 0.7], w: 0.5 + r() * 1.7, h: 5 + r() * 1.4 }); }
  const light = beams(kit, sea, shafts);
  const columns: V3[] = [[36, -5], [44, 5.6], [51, -4.6], [59, -5.4], [65, 5.4], [73, -4.4]].map(([s, lat]): V3 => { const p = at(s!, lat!); return [p.x, bedAt(p.x, p.z) + 0.1, p.z]; });
  motes(kit, sea, Math.round(420 * few), columns);
  const puff = trail(kit, sea, mobile ? 160 : 320);
  // 人身邊的藍光：一盞跟著走的燈
  const mine = lamp(0, -99, 0, 0, '#3fb0ff');

  // ═══ 海龜 ═══
  const pod = new Turtles(kit, sea, 5);
  const o = new Object3D();
  o.rotation.order = 'YXZ';
  // 自己繞圈的：中心、半徑、多深、快慢、大小
  const loops = [
    { s: 45, lat: 9.6, y: -2.2, a: 5, b: 2.6, w: 0.11, k: 1.15, p: 1 },
    { s: 63, lat: -5.9, y: -1.9, a: 5.6, b: 1.7, w: -0.1, k: 1, p: 2.4 },
    { s: 38, lat: -5.6, y: -2.4, a: 4.6, b: 1.5, w: 0.12, k: 0.9, p: 4 },
  ].map((l) => { const c = at(l.s, l.lat); const f = frameAt(l.s); return { ...l, cx: c.x, cz: c.z, rot: Math.atan2(f.tz, f.tx), roll: 0 }; });
  // 趴在海草床上吃草的那隻
  const grazer = { x: meadow.x, z: meadow.z, ry: 2.1 };
  // 陪玩家游一段的那隻
  const wait = at(50, 7);
  const pal = { x: wait.x, y: -2.6, z: wait.z, vx: 0, vy: 0, vz: 0, yaw: 0, roll: 0, phase: 0, beat: 1 };
  // 划水：用力划一下、滑一段
  const stroke = (p: number) => p + Math.sin(p) * 0.55;

  // ═══ 人：出租攤的教練、另一個在浮潛的人、棧道盡頭看海的人 ═══
  const others = ([[2, 1, 0, 2], [1, 4, 1, 0], [3, 2, 1, 4], [0, 5, 0, 2], [4, 3, 1, 1]] as const).map(([hair, shirt, girl, acc], i) => { const p = makePerson(lookColors(hair, shirt, { body: girl, acc }), 4 + i * 2.7); scene.add(p.group); keep(p); return p; });
  const crabs = new InstancedMesh(keep(hermitCrab()), wet(plain(kit), sea, { key: 'crab' }), 6);
  crabs.instanceMatrix.setUsage(DynamicDrawUsage);
  crabs.frustumCulled = false;
  scene.add(crabs);

  // ═══ 材質 ═══
  const woodMat = wet(building(woodTexture()), sea, { key: 'wood' });
  add(wood.build(), woodMat);
  const flatMat = wet(building(null), sea, { key: 'flat' });
  add(flat.build(), flatMat);
  add(rocks.build(), wet(lambert(reefRock()), sea, { key: 'rock', caus: 0.8 }));
  // 大礁石 confine 會擋；上面細細的珊瑚不要去推鏡頭
  add(reef.build(), wet(kit.thin(plain(kit), 'lq-reef'), sea, { key: 'reef', caus: 0.85, grain: true })).userData.ghost = true;
  add(weed.build(), wet(plain(kit), sea, { key: 'weed', caus: 0.6, body: 'aqP.x += sin(uTime * 0.9 + position.x * 1.1 + position.z * 0.7) * 0.17 * uv.y; aqP.z += cos(uTime * 0.7 + position.z * 1.5) * 0.12 * uv.y;' }), false, false).userData.ghost = true;
  add(toys.build(), wet(plain(kit), sea, { key: 'toys', caus: 0.6 }));
  add(palmBark.build(), wet(lambert(woodTexture()), sea, { key: 'palm' }));
  add(frond.build(), kit.leafy(frondTexture(), 0.045));
  add(bush.build(), kit.leafy(greenTexture(), 0.031));
  kit.addPlants(plants);
  const signMap = signTexture();
  const signMat = lambert(signMap, { emissive: new Color('#ffffff'), emissiveMap: signMap });
  add(signs.build(), signMat, false, false);
  add(lamps.build(), lampMat, false, false);

  // ═══ 岸上的三台攤車：椰子水、旗魚黑輪在水邊，麻花捲在沙灘入口 ═══
  const carts = stalls(kit, ([
    [2, 6.3, 8.1, -Math.PI / 2 + 0.12, '現剖椰子', '#2a9a5a', ['#7fae4a', '#93c25a', '#f4efdc'], 'bowl', [2, 3, 0, 1]],
    [1, 6, 4.9, -Math.PI / 2 - 0.08, '旗魚黑輪', '#1f5fa8', ['#d8a058', '#c88a44', '#e8bc78'], 'tube', [1, 0, 1, 4]],
    [0, -5.6, 19.4, Math.PI / 2, '麻花捲', '#d8603a', ['#c8843c', '#e0a858', '#a86a2c'], 'bowl', [3, 5, 1, 2]],
  ] as const).map(([shop, x, z, ry, name, awning, goods, ware, keeper]) => ({ shop, x, y: groundY(x, z) + 0.02, z, ry, name, awning, goods, ware, keeper })));
  // 路在沙灘中間，伸手的範圍放大一點
  const shops = carts.shops.map((x) => ({ ...x, r: 5.6 }));

  // ═══ 玻璃底船：從木碼頭出發，繞花瓶岩一圈回來 ═══
  const DOCK = { x: -6.4, z: -9.1 };
  const lap = new CatmullRomCurve3([[DOCK.x, DOCK.z], [-10.2, -10.5], [-11.6, -16], [-9, -23], [-2.5, -29.5], [6, -32], [14.5, -29], [18.4, -20.5], [16.2, -12.4], [10.4, -9.8], [4, -13.2], [-1.4, -11.4]].map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
  lap.arcLengthDivisions = 400;
  const LAP = lap.getLength();
  const [STAY, GO, EASE] = [26, LAP / 1.9, 5];
  // 停在碼頭 STAY 秒，再開 GO 秒；頭尾慢慢加速、慢慢停
  const sail = (t: number) => {
    const u = t % (STAY + GO + EASE);
    if (u < STAY) return { d: 0, v: 0 };
    const [q, T] = [u - STAY, GO + EASE];
    const v = LAP / GO;
    if (q < EASE) return { d: (v * q * q) / (2 * EASE), v: q / EASE };
    if (q > T - EASE) return { d: LAP - (v * (T - q) ** 2) / (2 * EASE), v: (T - q) / EASE };
    return { d: v * (q - EASE / 2), v: 1 };
  };
  const hull = [new Geo(), new Geo(1.1), new Geo(), new Geo(), new Geo()] as const;
  glassBoat(...hull);
  const boatMats: Material[] = [flatMat, woodMat, pane(kit, sea), lampMat, signMat];
  const boat = hull.map((g, i) => { const m = add(g.build(), boatMats[i]!, i < 2, i < 2); m.userData.moves = true; m.frustumCulled = false; return m; });
  const float = new Object3D();
  float.rotation.order = 'YXZ';
  const [spot, ahead] = [new Vector3(), new Vector3()];
  const putBoat = (t: number) => {
    const { d, v } = sail(t);
    lap.getPointAt((d / LAP) % 1, spot);
    lap.getTangentAt((d / LAP) % 1, ahead);
    float.position.set(spot.x, Math.sin(t * 1.1) * 0.035, spot.z);
    float.rotation.set(Math.sin(t * 0.9) * 0.012 - v * 0.015, Math.atan2(ahead.x, ahead.z), Math.sin(t * 0.75 + 1) * 0.02);
    float.updateMatrix();
    return v;
  };
  let aboard = false;
  const boatRide: Ride = {
    emoji: '⛵',
    title: { 'zh-TW': '搭玻璃底船', 'en-US': 'Ride the glass-bottom boat' },
    board: { x: -5.4, z: 1.5, r: 6.2, up: 2.7 },
    ready: (t) => { const u = t % (STAY + GO + EASE); return u < STAY - 1; },
    seat(t) {
      aboard = true;
      putBoat(t);
      const p = ahead.set(...BOAT_SEAT).applyMatrix4(float.matrix);
      return { x: p.x, y: p.y, z: p.z, heading: Math.PI - float.rotation.y };
    },
    view: { dist: 2.8, up: 1.25, aim: 0.85, yaw: 0.3 },
  };
  const boatLamp = lamp(DOCK.x, 2, DOCK.z, 0.9);

  // ── 每一幀 ──
  let dark = false;
  let last = 0;
  let splash = 0;
  let wasY = 9;
  let breath = 0;
  let glowAt = 0;
  let mix = -1;
  const prev = new Vector3();
  let sun: DirectionalLight | null = null;
  let hemi: HemisphereLight | null = null;
  const tone = new Color();
  // 水裡的光：偏藍綠
  const WET_DAY = { sun: new Color('#d4fbff'), sky: new Color('#9fe0ee'), ground: new Color('#5f9ca8') };
  const WET_NIGHT = { sun: new Color('#8ab4ff'), sky: new Color('#4a86e0'), ground: new Color('#28509c') };
  const setLights = (k: number, under: number, below: boolean) => {
    sun ??= scene.children.find((c): c is DirectionalLight => c instanceof DirectionalLight && c.castShadow) ?? null;
    hemi ??= scene.children.find((c): c is HemisphereLight => c instanceof HemisphereLight) ?? null;
    const [a, b] = dark ? [DARK, DARK] : [NOON, DUSK];
    const w = dark ? WET_NIGHT : WET_DAY;
    const lerp = (p: number, q: number) => p + (q - p) * k;
    if (sun) { sun.color.set(a.sun).lerp(tone.set(b.sun), k).lerp(w.sun, under * 0.7); sun.intensity = lerp(a.sunI, b.sunI) * (1 - under * 0.18); }
    if (hemi) { hemi.color.set(a.sky).lerp(tone.set(b.sky), k).lerp(w.sky, under * 0.8); hemi.groundColor.set(a.ground).lerp(tone.set(b.ground), k).lerp(w.ground, under * 0.8); hemi.intensity = lerp(a.hemi, b.hemi) * (1 + under * 0.25); }
    if (scene.fog instanceof FogExp2) { if (below) { scene.fog.color.copy(sea.uFlat.value); scene.fog.density = 0.032; } else { scene.fog.color.copy(sea.uAir.value); scene.fog.density = sea.uAirD.value; } }
  };
  return {
    seats,
    shops,
    rides: [boatRide],
    update(t, me, camera) {
      const dt = last ? Math.min(0.1, t - last) : 0;
      last = t;
      // 坐在船上：人在水面上，不算在水裡
      const w = aboard ? 0 : swim(me.s);
      aboard = false;
      carts.update(t);
      const v = putBoat(t);
      for (const m of boat) { m.matrix.copy(float.matrix); m.matrixWorldNeedsUpdate = true; }
      sea.uBoat.value.set(float.position.x, float.position.z, Math.sin(float.rotation.y), Math.cos(float.rotation.y));
      sea.uGo.value = v;
      boatLamp.x = float.position.x; boatLamp.z = float.position.z;
      // 顏色：白天看走到哪裡
      const k = dark ? 0 : dusk(me.s);
      if (k !== mix) { mix = k; setSea(sea, dark ? DARK : NOON, dark ? DARK : DUSK, k, dark); }
      const below = camera.position.y < 0;
      sea.uIn.value = below ? 1 : 0;
      setLights(k, w, below);
      // 水線和剛下水的氣泡
      if (wasY >= 0 && below && dt) splash = 1;
      wasY = camera.position.y;
      splash = Math.max(0, splash - dt * 1.15);
      const e = camera.matrixWorld.elements;
      glass.uni.uCam.value.set(camera.position.y, e[5], -e[9]);
      glass.uni.uTan.value = Math.tan((camera.fov * Math.PI) / 360);
      glass.uni.uAsp.value = camera.aspect;
      glass.uni.uSplash.value = below ? splash : 0;
      glass.mesh.visible = splash > 0.01 || Math.abs(camera.position.y) < 0.22;

      // 人：呼吸管的氣泡、晚上划過去的藍光
      const speed = dt ? Math.hypot(me.x - prev.x, me.z - prev.z) / dt : 0;
      const going = speed > 0.3 && speed < 9;
      const [hx, hz] = going ? [(me.x - prev.x) / (speed * dt), (me.z - prev.z) / (speed * dt)] : [frameAt(me.s).tx, frameAt(me.s).tz];
      prev.set(me.x, me.y, me.z);
      if (w > 0.6) {
        breath += dt;
        const body = me.y + 0.55;
        if (breath > 3.4) breath = 0;
        if (breath < 0.75 && dt && Math.floor(breath * 16) !== Math.floor((breath - dt) * 16)) puff(me.x + hx * 0.75 + (Math.random() - 0.5) * 0.14, body + 0.3, me.z + hz * 0.75 + (Math.random() - 0.5) * 0.14, t, 0, 0.02 + Math.random() * 0.035);
        if (dark) {
          glowAt += dt * (going ? 46 : 9);
          while (glowAt > 1) { glowAt -= 1; const [a, b, c] = [(Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 0.7, Math.random() * 1.5 - 0.7]; puff(me.x + hx * c - hz * a, body + b, me.z + hz * c + hx * a, t, 1, 0.022 + Math.random() * 0.03); }
        }
      }
      mine.x = me.x; mine.z = me.z; mine.y = w > 0.2 ? me.y + 0.1 : -99;
      mine.r = dark ? w * (going ? 0.62 : 0.34) : 0;

      // ── 海龜 ──
      loops.forEach((l, i) => {
        const a = l.p + l.w * t;
        const [lx, lz] = [Math.cos(a) * l.a, Math.sin(a) * l.b];
        const [dx, dz] = [-Math.sin(a) * l.a * Math.sign(l.w), Math.cos(a) * l.b * Math.sign(l.w)];
        const [c, s] = [Math.cos(l.rot), Math.sin(l.rot)];
        let [x, z] = [l.cx + lx * c - lz * s, l.cz + lx * s + lz * c];
        const y = l.y + Math.sin(t * 0.23 + i * 2) * 0.35;
        // 離人至少三公尺：太近就往外讓
        const [ox, oz] = [x - me.x, z - me.z];
        const d = Math.hypot(ox, oz) || 1;
        if (d < 3.2) { x = me.x + (ox / d) * (3.2 - (3.2 - d) * 0.15); z = me.z + (oz / d) * (3.2 - (3.2 - d) * 0.15); }
        // 側面看的時候也不要貼著鏡頭游過去
        const [vx, vz] = [x - camera.position.x, z - camera.position.z];
        const vd = Math.hypot(vx, vz) || 1;
        if (vd < 3) { x += (vx / vd) * (3 - vd); z += (vz / vd) * (3 - vd); }
        const [ex, ez] = [dx * c - dz * s, dx * s + dz * c];
        const bend = Math.abs(l.a * l.b) / Math.max(1, (dx * dx + dz * dz) ** 1.5 / 10);
        o.position.set(x, y, z);
        o.rotation.set(-Math.cos(t * 0.23 + i * 2) * 0.12, Math.atan2(ex, ez), Math.sign(l.w) * Math.min(0.42, bend * 0.16));
        o.scale.setScalar(l.k);
        const p = t * 1.75 + i * 2;
        pod.set(i, o, stroke(p), 0.85);
      });
      {
        // 趴著吃草，偶爾抬頭；人靠近也不理
        const y = bedAt(grazer.x, grazer.z) + 0.3;
        o.position.set(grazer.x + Math.sin(t * 0.13) * 0.5, y + Math.max(0, Math.sin(t * 0.31)) * 0.14, grazer.z + Math.cos(t * 0.11) * 0.3);
        o.rotation.set(0.12 + Math.sin(t * 0.62) * 0.09, grazer.ry + Math.sin(t * 0.13) * 0.25, 0.04);
        o.scale.setScalar(1.05);
        pod.set(3, o, t * 0.7, 0.3);
      }
      {
        // 並排游：人游到這一段，牠從前面靠過來，在右邊三公尺外一起游，最後往右邊外海轉開
        const near = me.s > 41 && me.s < 65 && w > 0.5;
        const gone = me.s >= 65;
        const lat = nearest(me.x, me.z).lat;
        // 直的畫面比較窄：游在前面一點，才看得到牠
        const tall = camera.aspect < 0.9;
        const goal = near ? at(me.s + (tall ? 6.4 : 2.1) + Math.sin(t * 0.32) * 0.7, Math.min(6.6, Math.max(tall ? 1.6 : 3.1, lat + (tall ? 2.1 : 3.3) + Math.sin(t * 0.21) * 0.25))) : gone ? at(70 + Math.sin(t * 0.09) * 7, 14 + Math.cos(t * 0.09) * 5) : at(50 + Math.sin(t * 0.22) * 2.6, 6.6 + Math.cos(t * 0.22) * 2);
        const gy = near ? Math.min(-0.9, me.y + 0.62 + Math.sin(t * 0.4) * 0.3) : gone ? -2 : -2.7;
        const far = Math.hypot(goal.x - pal.x, goal.z - pal.z);
        // 突然換到很遠的地方（跳轉、剛進來）：直接從後面一點游過來
        if (near && far > 13) { const b = at(me.s - 1.5, Math.max(3.1, lat + 3.6)); pal.x = b.x; pal.z = b.z; pal.y = gy; const f = frameAt(me.s); pal.vx = f.tx * 1.6; pal.vz = f.tz * 1.6; pal.yaw = Math.atan2(f.tx, f.tz); }
        const top = 2.5;
        const pull = Math.min(top, far * 0.95) / (far || 1);
        const ease = 1 - Math.exp(-dt * 1.5);
        pal.vx += ((goal.x - pal.x) * pull - pal.vx) * ease;
        pal.vz += ((goal.z - pal.z) * pull - pal.vz) * ease;
        pal.vy += (Math.max(-0.5, Math.min(0.5, (gy - pal.y) * 0.8)) - pal.vy) * ease;
        pal.x += pal.vx * dt; pal.y += pal.vy * dt; pal.z += pal.vz * dt;
        const [ox, oz] = [pal.x - me.x, pal.z - me.z];
        const d = Math.hypot(ox, oz) || 1;
        if (d < 2.9) { pal.x = me.x + (ox / d) * 2.9; pal.z = me.z + (oz / d) * 2.9; }
        const f = frameAt(me.s);
        // 停下來等的時候頭還是朝著游的方向
        const [ax, az] = [pal.vx + (near ? f.tx * 0.7 : 0), pal.vz + (near ? f.tz * 0.7 : 0)];
        const sp = Math.hypot(pal.vx, pal.vz);
        if (Math.hypot(ax, az) > 0.12) {
          const turn = Math.atan2(Math.sin(Math.atan2(ax, az) - pal.yaw), Math.cos(Math.atan2(ax, az) - pal.yaw));
          const step = turn * (1 - Math.exp(-dt * 1.8));
          pal.yaw += step;
          pal.roll += ((dt ? Math.max(-0.5, Math.min(0.5, (-step / dt) * 0.55)) : 0) - pal.roll) * (1 - Math.exp(-dt * 2.2));
        }
        pal.beat += (Math.min(1, 0.45 + sp * 0.35) - pal.beat) * (1 - Math.exp(-dt * 1.5));
        pal.phase += dt * (1 + sp * 0.62);
        o.position.set(pal.x, pal.y, pal.z);
        o.rotation.set(-pal.vy * 0.5, pal.yaw, pal.roll);
        o.scale.setScalar(1.12);
        pod.set(4, o, stroke(pal.phase), 0.55 + 0.45 * pal.beat);
      }
      pod.done();

      // ── 人、寄居蟹 ──
      const [coach, diver, watcher, captain, guest] = others as [Person, Person, Person, Person, Person];
      { const p = ahead.set(0.55, 0.17, -2.3).applyMatrix4(float.matrix); captain.update(p.x, p.y, p.z, Math.PI - float.rotation.y, false, 0, t, dt); }
      { const p = ahead.set(0.6, 0.6, 1.05).applyMatrix4(float.matrix); guest.update(p.x, p.y, p.z, Math.PI - float.rotation.y, false, 0, t, dt, true); }
      coach.update(5.4, groundY(5.4, 13.9) + 0.02, 13.9, -1.1, false, 0, t, dt);
      {
        // 另一個浮潛的人：在水面附近繞大圈
        const a = t * 0.13;
        const c = at(60, -13);
        const [x, z] = [c.x + Math.cos(a) * 6, c.z + Math.sin(a) * 4];
        diver.update(x, -1.15, z, Math.atan2(-Math.sin(a) * 6, -Math.cos(a) * 4), true, t, t, dt, false, 1);
      }
      { const q = at(LENGTH + 0.8, 1.15); watcher.update(q.x, WALK.y + 0.01, q.z, 2.1, false, 0, t, dt); }
      for (let i = 0; i < 6; i += 1) {
        // 走一段、停一下
        const run = t * 0.22 + i * 1.7;
        const go = Math.floor(run) + smooth(0.35, 1, run % 1);
        const a = go * 0.9 + i * 2;
        const [cx, cz] = ([[1.9, 13.6], [-0.4, 9], [2.6, 7.2], [0.9, 3.6], [3, 10.4], [-0.6, 5]] as const)[i]!;
        const [x, z] = [cx + Math.sin(a) * 0.7, cz + Math.cos(a * 1.3) * 0.7];
        o.position.set(x, groundY(x, z) + 0.005 + (run % 1 > 0.35 ? Math.abs(Math.sin(t * 16)) * 0.006 : 0), z);
        o.rotation.set(0, Math.atan2(Math.cos(a) * 0.7, -Math.sin(a * 1.3) * 0.9), 0);
        o.scale.setScalar(1.15);
        o.updateMatrix();
        crabs.setMatrixAt(i, o.matrix);
      }
      crabs.instanceMatrix.needsUpdate = true;
    },
    setNight(v) {
      dark = v;
      mix = -1;
      sea.uMurk.value = v ? 0.048 : 0.047;
      sea.uLift.value = v ? 0.24 : 0.07;
      light.uK.value = v ? 0.2 : 0.3;
      signMat.emissiveIntensity = v ? 0.55 : 0.12;
      farMat.color.set(v ? '#5a78b8' : '#ffffff');
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: sunAt(0.66),
  center: [-14, 0, -32],
  shadow: [56, 52],
  far: 620,
  farBlur: 0.45,
  sitRange: 3.4,
  start: 1.4,
  end: LENGTH - 0.8,
  margin: (s) => 0.6 - 0.1 * smooth(S.land, WALK.up, s),
  stepY: (s) => (s < WALK.from || s > WALK.up ? heightAt(s) : heightAt(Math.floor((s - WALK.from) / 0.5) * 0.5 + WALK.from + 0.25)) + 0.01,
  swim,
  pace: (s) => 1 - 0.38 * swim(s) - 0.2 * smooth(S.shore + 1, S.float - 1, s) * (1 - swim(s)) * (s < S.float + 4 ? 1 : 0),
  confine,
  dayDust: '#e8fcff',
  nightDust: '#58c8ff',
  lampTint: (l) => (l as Glow).c ?? WARM,
  drifting: (s) => 0.12 + 0.6 * swim(s),
  visitors: { shirts: [2, 5], from: 3, span: 13, lat: 1.5 },
  beams: 0,
  build,
};
