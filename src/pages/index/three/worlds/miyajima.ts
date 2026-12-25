// 廣島・宮島：御笠濱的石燈籠步道 → 嚴島神社朱紅迴廊 → 平舞台、火燒前，盡頭正對海上大鳥居。
// 潮位跟 2D 地圖同一個時間函式：漲潮時海水到迴廊下面、大鳥居浮在海上；退潮露出濕濕的沙地和水窪。
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, Object3D, SpotLight, Vector3, type WebGLProgramParametersWithUniforms,
} from 'three';
import { tideLevel } from 'src/pages/index/pixel/hiroshimaArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { bench as clothBench, blob, lantern, place, torii, tuft, type Plants } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { beside as cartAt, stalls } from '../stall';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { mountain } from '../sea';
import { forestTexture, gravelTexture, pick, stoneTexture, woodTexture } from '../textures';
import {
  MIRROR, RED, RED_DARK, Shrine, barkRoofTexture, beam, corridor, deerBody, deerHead, ferry, floorBoards, forest, greatTorii, grid, hall, hull, latticeTexture, loft, oysterRaft, pagoda, pine, plaqueTexture, sandTexture, setSky, skyDome, skyUniforms, water,
  type SkyColors, type V3,
} from './miyajimaBuild';
import { COAST, CORRIDOR, EDGE, FLOOR, LENGTH, PAGODA, PATH, S, TORII, bedAt, heightAt, inland, landAt, toWorld, waterAt } from './miyajimaPath';

const DAY: Mood = { sun: '#ffb066', sunI: 4.6, sky: '#efdce6', ground: '#a8765a', hemi: 1.9, fog: '#d9a6a0', fogD: 0.0023, top: '#5f7fb4', horizon: '#f6b27c', exposure: 0.95, bloom: 0.5, fill: 1.5 };
const NIGHT: Mood = { sun: '#9db4ff', sunI: 0.9, sky: '#4a64b0', ground: '#3c2c40', hemi: 1.05, fog: '#1d2c5c', fogD: 0.0032, top: '#0a1436', horizon: '#33508c', exposure: 1.1, bloom: 0.75, fill: 0.3 };
// 照在東西上的光比畫面上的太陽高一點，影子才不會拖太長
const SUN: [number, number, number] = [-0.2, 0.42, -0.88];
const SKY_DAY: SkyColors = { top: '#54749f', mid: '#dd9a86', hor: '#ffb868', away: '#d99a92', glow: '#ff9a3c', cloud: '#f08a62', disk: [2.5, 1.3, 0.36], diskSize: 0.99925, at: [-0.085, 0.118, -0.99] };
const SKY_NIGHT: SkyColors = { top: '#0a1538', mid: '#1b3068', hor: '#3d5c98', away: '#2c437c', glow: '#5a78c8', cloud: '#324a86', disk: [1.9, 1.95, 1.8], diskSize: 0.99955, at: [-0.36, 0.2, -0.91] };

// 截圖測試用：globalThis.__tide 設 0～1 就蓋掉真的潮位；平常沒設，用跟 2D 一樣的時間算
const tide = () => (globalThis as { __tide?: number }).__tide ?? tideLevel();

// 迴廊正面的中間；座位 10、11 在哪一格（沿著迴廊幾公尺、沿著走的路幾公尺）
const mid = CORRIDOR.nearest(0, -7).s;
const seatBay = mid - 1.7 - 2.42 * 1.5;
const seatAt = CORRIDOR.toWorld(seatBay, 0);
const seatS = PATH.nearest(seatAt.x, seatAt.z).s;
// 長椅旁邊那一段走道窄一點
const beside = (s: number, at: number) => smooth(at - 3.2, at - 1.7, s) * (1 - smooth(at + 1.7, at + 3.2, s));

const BOX = [-64, 92, 62, -94] as const;
const mirrorOn = (m: Object3D) => { m.layers.enable(MIRROR); return m; };

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time, lampMat } = kit;
  const r = seeded(1168);

  // ── 地面：沙灘、陸地 ──
  const cells = grid(BOX, 1, bedAt);
  const seabed = cells.ground();
  const wet = { value: 0 };
  {
    const n = cells.pos.length / 3;
    const [uv, tint]: [number[], number[]] = [[], []];
    for (let i = 0; i < n; i += 1) {
      const [x, z] = [cells.pos[i * 3]!, cells.pos[i * 3 + 2]!];
      uv.push(x * 0.21, z * 0.21);
      const k = 0.9 + noise(x * 0.2 + 3, z * 0.2) * 0.14;
      // 一片片的海草
      const w = Math.max(0, noise(x * 0.13 + 20, z * 0.17) - 0.25) * 1.1;
      tint.push(k * (1 - w * 0.55), k * (1 - w * 0.2), k * (0.98 - w * 0.6));
    }
    seabed.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    seabed.setAttribute('color', new Float32BufferAttribute(tint, 3));
  }
  // 剛退潮的沙是濕的：比較暗、會反光；離水面越高越乾
  const sand = keep(new MeshPhongMaterial({ map: keep(sandTexture()), vertexColors: true, shininess: 26, specular: new Color('#ffffff') }));
  sand.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uWet = wet;
    sh.vertexShader = `varying vec3 vSand;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSand = position;');
    sh.fragmentShader = `uniform float uWet; varying vec3 vSand;\n${sh.fragmentShader}`
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 sc = floor(vSand.xz * 9.0);
        float dry = smoothstep(.55, 1.25, vSand.y - uWet + fract(sin(dot(sc, vec2(12.9898, 78.233))) * 43758.5453) * .22);
        diffuseColor.rgb *= mix(vec3(.5, .47, .47), vec3(1.), dry);`)
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\n specularStrength = mix(.55, .04, dry);');
  };
  add(seabed, sand, false);

  const inlandAt = (x: number, z: number) => { const i = inland(x, z); return i > 1.05 ? landAt(x, z, i) - (i < 3 && x > 27 ? 0.1 : 0) : -5; };
  const ground = grid([-64, 92, 62, -34], 1, inlandAt);
  const land = ground.ground();
  {
    const n = ground.pos.length / 3;
    const [path, tint]: [number[], number[]] = [[], []];
    for (let i = 0; i < n; i += 1) {
      const [x, z] = [ground.pos[i * 3]!, ground.pos[i * 3 + 2]!];
      const d = ground.pos[i * 3 + 1]! < -4 ? 0 : inland(x, z);
      path.push(Math.min(1, Math.max(0, ((x > 26 ? 8.4 : 3.2) + noise(x * 0.5, z * 0.5) * 1.2 - d) / 1.4)));
      const k = 0.88 + noise(x * 0.23 + 4, z * 0.23) * 0.16;
      tint.push(k, k, k * 0.95);
    }
    land.setAttribute('uv', new Float32BufferAttribute(new Float32Array(n * 2), 2));
    land.setAttribute('color', new Float32BufferAttribute(tint, 3));
    land.setAttribute('aPath', new Float32BufferAttribute(path, 1));
  }
  mirrorOn(add(land, kit.groundMat(forestTexture(), gravelTexture()), false));

  const t = new Shrine(new Geo(1.1), new Geo(0.5), new Geo(0.62), new Geo(), new Geo());
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const { wood, stone } = t;

  // ── 御笠濱：石板步道、海堤、石鳥居、兩排石燈籠 ──
  {
    const tones = ['#c9bda8', '#bdb09b', '#d3c8b4', '#b3a793', '#c4b7a0'];
    const D = 0.86;
    for (let s = -16; s < S.gate - 0.9; s += D) {
      let l = -3.35;
      while (l < EDGE - 0.05) {
        let w = 0.7 + r() * 0.8;
        if (EDGE - (l + w) < 0.5) w = EDGE - l;
        const v = (a: number, b: number): V3 => { const q = toWorld(a, b); return [q.x, 0.012, q.z]; };
        const [a, b, c, d] = [s + 0.012, s + D - 0.012, l + 0.014, l + w - 0.014];
        const [u, k] = [r(), r()];
        stone.at(0, 0, 0);
        stone.quad([v(a, c), v(a, d), v(b, d), v(b, c)], [[u, k], [u + w * 0.6, k], [u + w * 0.6, k + D * 0.6], [u, k + D * 0.6]], [pick(tones, r())], [1], [0, 1, 0], true);
        l += w;
      }
    }
    // 石板底下
    const base: V3[][] = [];
    for (let s = -16; s <= S.gate; s += 1) base.push(([[-3.4, -0.005], [EDGE, -0.005], [EDGE, -0.4], [-3.4, -0.4]] as const).map(([l, y]): V3 => { const q = toWorld(s, l); return [q.x, y, q.z]; }));
    loft(stone, base, () => '#8d8371', { world: true });
    // 海堤：一塊一塊的石頭
    for (let i = 0; i + 1 < COAST.length; i += 1) {
      const [[ax, az], [bx, bz]] = [COAST[i]!, COAST[i + 1]!];
      const len = Math.hypot(bx - ax, bz - az);
      if (Math.abs(ax) > 90 || az > 70) continue;
      stone.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax));
      // 陸地在行進方向的左邊（+z 那側）
      for (let k = 0; k < 4; k += 1) stone.box((k % 2 ? 0.2 : -0.2) * len * 0.5, -0.5 - k * 0.74, -0.42 + 0.03 * k, len * 1.02, 0.72, 0.9 + k * 0.04, { color: pick(['#a59c8a', '#978e7d', '#b0a795', '#8d8474'], r()), ao: 0.75, noBottom: true });
      stone.box(0, -0.02, -0.55, len + 0.03, 0.22, 1.35, { color: pick(['#c2b8a4', '#b8ad99', '#cbc1ae'], r()), noBottom: true });
    }
  }
  {
    // 石鳥居：站在起點往裡看，正好框住海上的大鳥居
    const s = 7.6;
    place(PATH, stone, s, 0, 0);
    torii(stone, 3.5, 6.1, 0.27, '#c9c2b4', '#a9a294');
    for (const lat of [-3.5, 3.5]) solid.push({ ...toWorld(s, lat), r: 0.6 });
  }
  const stoneLamp = (s: number, lat: number, k: number) => {
    const at = place(PATH, stone, s, lat, 0);
    lantern(stone, t.lamps, at, lampsAt, k);
    solid.push({ x: at.x, z: at.z, r: 0.62 });
  };
  for (const s of [2.4, 5, 10.4, 13, 23.8, 26.3]) stoneLamp(s, 2.72, 1.42);
  for (const s of [3.4, 10.8, 14.4, 18, 21.6, 25.2]) stoneLamp(s, -2.95, 1.42);

  // ── 迴廊（東邊走的、西邊對稱的）、平舞台、火燒前 ──
  const posts: number[] = [];
  for (let k = 11; k >= 0; k -= 1) posts.push(mid - 1.7 - k * 2.42);
  for (let k = 0; k <= 11; k += 1) posts.push(mid + 1.7 + k * 2.42);
  corridor(t, lampsAt, posts, () => false, (s, side) => Math.abs(s - mid) < 1 || (side >= 0 && Math.abs(s - seatBay) < 1));
  // 正面中間那兩格掛大一點的燈籠；往西迴廊的地方用朱紅的橫木擋著
  wood.at(-3.1, FLOOR, -7);
  for (const z of [-1.3, 1.3]) { wood.box(0, 0.36, z, 0.1, 0.72, 0.1, { color: RED }); wood.box(0, 0.05, z, 0.5, 0.1, 0.14, { color: RED_DARK }); }
  wood.box(0, 0.62, 0, 0.09, 0.09, 3.1, { color: RED });
  wood.box(0, 0.34, 0, 0.07, 0.07, 2.7, { color: RED });
  // 入口的木板斜坡
  {
    const ramp: V3[][] = [];
    for (let s = S.gate - 1; s <= S.gate + 1.6; s += 0.2) ramp.push([[-2.1, 0], [2.1, 0]].map(([l]): V3 => { const q = toWorld(s, l!); return [q.x, heightAt(s) + 0.014, q.z]; }));
    loft(wood, ramp, () => '#a58465', { closed: false, world: true, scale: 1 });
    floorBoards(wood, (s, l) => CORRIDOR.toWorld(s, l), 0.6, posts[0]! - 0.6, 2.1);
  }
  const deck = (x0: number, x1: number, z0: number, z1: number, front = 0, back = true) => {
    floorBoards(wood, (s, l) => ({ x: (x0 + x1) / 2 + l, z: -s }), -z0, -z1, (x1 - x0) / 2);
    wood.at((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const [w, d] = [x1 - x0, z0 - z1];
    wood.box(0, FLOOR - 0.13, 0, w, 0.22, d, { color: '#5a4636', noBottom: false });
    // 朱紅的邊；接著下一塊地板的那一段（front：中間留多寬、back）不放，才不會像一道門檻
    for (const s of [-1, 1]) {
      wood.box(s * (w / 2), FLOOR - 0.13, 0, 0.12, 0.34, d + 0.12, { color: RED_DARK });
      wood.box((s * (w / 2 + front)) / 2, FLOOR - 0.13, -d / 2, w / 2 - front, 0.34, 0.12, { color: RED_DARK });
    }
    if (back) wood.box(0, FLOOR - 0.13, d / 2, w + 0.12, 0.34, 0.12, { color: RED_DARK });
    const [nx, nz] = [Math.max(1, Math.round(w / 2.4)), Math.max(1, Math.round(d / 2.4))];
    for (let i = 0; i <= nx; i += 1) for (let j = 0; j <= nz; j += 1) {
      const [x, z] = [(-w / 2 + 0.2) + ((w - 0.4) * i) / nx, (-d / 2 + 0.2) + ((d - 0.4) * j) / nz];
      wood.cyl(x, -3, z, 0.14, 0.14, 3 + FLOOR - 0.2, 8, '#8c4632', 0.6);
      stone.at((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const bed = bedAt((x0 + x1) / 2 + x, (z0 + z1) / 2 + z);
      stone.box(x, bed + 0.06, z, 0.56, 0.44, 0.56, { color: '#9c978c', ao: 0.6 });
    }
  };
  deck(-4.9, 4.9, -9.17, -19.7, 1.95);
  deck(-1.95, 1.95, -19.7, -25.9, 0, false);
  deck(-2.4, 2.4, -1.2, -4.83);
  wood.at(0, FLOOR, 0);
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.75));
    for (const [y, w, h] of [[0.6, 0.1, 0.09], [0.38, 0.06, 0.06], [0.1, 0.09, 0.1]] as const) beam(wood, [x0, y, z0], [x1, y, z1], w, h, RED);
    for (let i = 0; i <= n; i += 1) { const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]; wood.box(x, 0.33, z, 0.11, 0.66, 0.11, { color: RED }); wood.box(x, 0.7, z, 0.14, 0.1, 0.14, { color: '#c9a24a' }); }
  };
  rail(-4.85, -9.6, -4.85, -19.65);
  rail(4.85, -9.6, 4.85, -19.65);
  rail(4.85, -19.65, 2, -19.65);
  // 平舞台兩邊矮矮的紙燈：晚上照亮地板，又不會擋到坐著的人看大鳥居
  for (const [x, z] of [[-4.45, -10.6], [-4.45, -13.1], [-4.45, -15.6], [4.45, -10.6], [4.45, -13.1], [4.45, -15.6], [4.45, -18.4]] as const) {
    t.at(x, FLOOR, z);
    wood.box(0, 0.04, 0, 0.36, 0.08, 0.36, { color: '#3a2a22' });
    t.lamps.box(0, 0.3, 0, 0.25, 0.44, 0.25, { color: '#ffffff' });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) wood.box(a * 0.14, 0.3, b * 0.14, 0.035, 0.5, 0.035, { color: '#3a2a22' });
    wood.box(0, 0.55, 0, 0.34, 0.05, 0.34, { color: '#3a2a22' });
    lampsAt.push({ x: x * 0.93, y: FLOOR + 0.75, z, r: 0.8 });
    solid.push({ x, z, r: 0.45 });
  }
  // 立著的銅燈籠：火燒前的盡頭
  for (const [x, z, k] of [[-1.72, -25.6, 1.15], [1.72, -25.6, 1.15]] as const) {
    t.at(x, FLOOR, z);
    stone.box(0, 0.1, 0, 0.44, 0.22, 0.44, { color: '#a8a294' });
    wood.cyl(0, 0.2, 0, 0.09, 0.06, 1.05 * k, 8, '#6f7a5a', 0.8);
    wood.cyl(0, 1.2 * k, 0, 0.08, 0.22, 0.1, 6, '#6f7a5a');
    t.hang(0, 1.52 * k, 0, 1.25);
    lampsAt.push({ x, y: FLOOR + 1.6 * k, z, r: 1 });
    solid.push({ x, z, r: 0.42 });
  }

  // ── 拜殿、祓殿、能舞台、客神社、岸上的房子、五重塔 ──
  hall(t, 0, 4.4, Math.PI, { w: 17, d: 8.6, wall: 3.7, rise: 5.6, over: 2, floor: FLOOR, legs: true }, lampsAt);
  hall(t, 18.5, 9.2, Math.PI, { w: 7.4, d: 4.6, wall: 2.9, rise: 3, over: 1.4, floor: FLOOR, legs: true }, lampsAt);
  hall(t, -20.5, -10.5, 0.5, { w: 5.6, d: 5.6, wall: 3.1, rise: 3.2, over: 1.5, floor: FLOOR + 0.2, legs: true, open: true, plain: true });
  for (const [x, z, ry, w] of [[-14, 19, 0.15, 7], [9, 19.5, -0.1, 9], [22, 22.5, -0.3, 7], [35, 19.5, -0.55, 6.6], [44, 27, -0.85, 7.4], [51.5, 38, -0.95, 7]] as const) {
    const y = landAt(x, z) + 0.45;
    hall(t, x, z, ry + Math.PI, { w, d: 4.8, wall: 2.8, rise: 2.3, over: 1.1, floor: Math.max(0.3, y), roof: '#6a6c74', post: '#5e4432' }, lampsAt);
  }
  pagoda(t, PAGODA.x, PAGODA.y, PAGODA.z, lampsAt);

  // ── 座位：0、1 御笠濱的長椅；8、9 平舞台西邊；10、11 迴廊邊 ──
  const seats: SeatSpot[] = [];
  // turnIn：兩個位子的鏡頭都往中間靠，柱子才不會擋到大鳥居
  const seatPair = (x: number, z: number, y: number, first: number, turn: number, turnIn: number, view: { dist: number; up: number; aim: number }) => {
    const yaw = Math.atan2(TORII.x - x, z - TORII.z);
    const face = Math.PI - yaw;
    wood.at(x, y, z, face);
    clothBench(wood);
    [0.45, -0.45].forEach((dx, i) => { const v = new Vector3(dx, 0.49, 0.02).applyMatrix4(wood.m); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view: { yaw: yaw + turn + (v.x - x) * turnIn, ...view } }); });
    solid.push({ x: x - Math.cos(face) * 0.5, z: z + Math.sin(face) * 0.5, r: 0.45 }, { x: x + Math.cos(face) * 0.5, z: z - Math.sin(face) * 0.5, r: 0.45 });
  };
  { const q = toWorld(16.8, 2.55); seatPair(q.x, q.z, 0.012, 0, 0.05, 0, { dist: 4.4, up: 1.15, aim: 1.5 }); }
  seatPair(-2.9, -17.9, FLOOR, 8, 0.06, 0, { dist: 4.6, up: 1.1, aim: 1.75 });
  { const q = CORRIDOR.toWorld(seatBay, 1.42); seatPair(q.x, q.z, FLOOR, 10, 0, 0.26, { dist: 3.7, up: 1.0, aim: 1.25 }); }

  // ── 松樹、山坡的樹、草 ──
  for (const [s, lat, H, lean] of [[-3, -4.8, 7.4, 1.6], [1.6, -5.4, 6.6, 1.3], [6, -5.3, 7.8, 1.2], [12.6, -5.2, 6.8, 1.5], [17, -6.2, 8.2, 1], [21, -5.4, 6.4, 1.6], [27, -9, 6.4, 1.2]] as const) {
    const q = toWorld(s, lat);
    const f = PATH.frameAt(s);
    pine(plants, q.x, landAt(q.x, q.z), q.z, H, lean, Math.atan2(f.tx, -f.tz), r);
  }
  for (const [x, z, H] of [[-22, 15.4, 7], [-6, 16.4, 6.4], [14.6, 16.6, 7.4], [26, 16.4, 6.4], [-35, 3, 7.4], [-38, -3, 6.6], [-46, -7, 7.6]] as const) pine(plants, x, landAt(x, z), z, H, 1.2, -1.2 + r(), r);
  const busy = [{ x: -14, z: 19, r: 5.6 }, { x: 9, z: 19.5, r: 6.4 }, { x: 22, z: 22.5, r: 5.6 }, { x: 35, z: 19.5, r: 5.4 }, { x: 44, z: 27, r: 5.6 }, { x: 51.5, z: 38, r: 5.6 }];
  for (let n = 0; n < 1500; n += 1) {
    const [x, z] = [-63 + r() * 152, 61 - r() * 92];
    const i = inland(x, z);
    const k = 1.1 + r() * 1.3;
    if (i < (x > 27 ? 11.5 : 4.4) + k || busy.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + k * 0.8)) continue;
    forest(plants, r, { x, z, i, k });
  }
  for (let n = 0; n < 700; n += 1) {
    const [x, z] = [-50 + r() * 118, 44 - r() * 60];
    const i = inland(x, z);
    if (i < (x > 27 ? 7.6 : 2.6) || i > 20) continue;
    tuft(plants.grass, r, x, landAt(x, z, i) - 0.05, z, 0.6 + r() * 0.4, 0.3 + r() * 0.4, pick(['#ffffff', '#fff2cc', '#e0ecc4'], r()), 2);
  }
  // 松樹下修剪過的杜鵑叢
  for (let s = -8; s < 27; s += 1.15) { const q = toWorld(s, -4.4 - r() * 0.3); if (Math.abs(s - 7.6) > 0.9) blob(plants.green, { x: q.x, y: 0.26, z: q.z, rx: 0.52, ry: 0.4, n: 15, size: 0.5, tones: ['#ffffff', '#e4f4d0', '#cfe4bc'] }, r, 0.6); }

  // 五重塔腳下的樹
  for (let n = 0; n < 90; n += 1) {
    const [a, d] = [r() * Math.PI * 2, 6 + r() * 15];
    const k = 1.6 + r() * 1.4;
    blob(r() < 0.2 ? plants.maple : plants.green, { x: PAGODA.x + Math.cos(a) * d * 1.15, y: -4 + 14.3 * (1 - (d / 24) ** 1.39) + k * 0.5, z: PAGODA.z + Math.sin(a) * d, rx: k, ry: k * 0.85, n: 14, size: k * 1.1, tones: ['#ffffff', '#ecffdc', '#d8ecc8'] }, r, 0.55);
  }

  // ── 材質、放進場景 ──
  mirrorOn(add(wood.build(), building(woodTexture())));
  mirrorOn(add(t.roof.build(), building(barkRoofTexture())));
  mirrorOn(add(stone.build(), building(stoneTexture())));
  const glow = keep(new MeshBasicMaterial({ map: keep(latticeTexture()) }));
  mirrorOn(add(t.glow.build(), glow, false, false));
  mirrorOn(add(t.lamps.build(), lampMat, false, false));
  const before = new Set(scene.children);
  kit.addPlants(plants);
  for (const c of scene.children) if (!before.has(c)) mirrorOn(c);

  // ── 大鳥居：晚上有燈從下面打亮 ──
  const gate = new Geo(0.5);
  const plaque = new Geo();
  const foot = bedAt(TORII.x, TORII.z);
  greatTorii(gate, plaque, foot - 0.1);
  const vermilion = lambert(woodTexture(), { emissive: new Color('#ff4a22') });
  mirrorOn(add(gate.build(), vermilion));
  const gold = lambert(plaqueTexture(), { emissive: new Color('#ffb84a') });
  mirrorOn(add(plaque.build(), gold, false));
  const spots = [-1, 1].map((k) => {
    const l = new SpotLight('#ffb070', 0, 70, 0.62, 0.7, 1);
    l.position.set(k * 9, 0.5, TORII.z + 24);
    l.target.position.set(-k * 1.5, 7.5, TORII.z);
    scene.add(l, l.target);
    return l;
  });

  // ── 對岸的山、彌山 ──
  const hills = new Geo();
  const FAR = ['#8fa0d0', '#9caad6', '#8496c8'];
  for (const [x, z, w, h, st, seed] of [[-250, -330, 74, 58, 2, 21], [-130, -380, 60, 34, 2.4, 22], [-20, -420, 60, 17, 2.8, 23], [95, -390, 70, 36, 2.2, 24], [215, -330, 84, 62, 1.8, 25], [345, -240, 80, 48, 2, 26], [-350, -190, 90, 70, 1.7, 27], [400, -90, 70, 40, 2, 28], [330, 40, 46, 24, 2.2, 29], [270, 130, 50, 34, 1.8, 30]] as const) mountain(hills, x, z, -4, w, h, st, 0.1, FAR, seed);
  const GREEN = ['#7f9c96', '#87a39b', '#79958f'];
  for (const [x, z, w, h, st, seed] of [[-128, -34, 44, 32, 1.6, 31], [-120, 70, 70, 62, 1.5, 32], [-30, 160, 84, 88, 1.5, 33], [80, 170, 80, 74, 1.6, 34], [170, 150, 60, 42, 1.8, 35]] as const) mountain(hills, x, z, -4, w, h, st, 0.2, GREEN, seed);
  mountain(hills, PAGODA.x, PAGODA.z, -4, 24, 14.3, 1.2, 0.2, GREEN, 36);
  mirrorOn(add(hills.build(), lambert(forestTexture()), false, false));

  // ── 船：渡輪、牡蠣筏、小船 ──
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  const glass = keep(new MeshBasicMaterial({ color: '#5a7488' }));
  const floaty = (g: Geo, m: MeshLambertMaterial | MeshBasicMaterial = plain) => { const mesh = add(g.build(), m, false, false); mirrorOn(mesh); return mesh; };
  const [ship, win, raft, boat] = [new Geo(), new Geo(), new Geo(), new Geo()];
  ferry(ship, win);
  const ships = [floaty(ship), floaty(win, glass)];
  oysterRaft(raft);
  const RAFTS: [number, number, number][] = [[-52, -112, 0.2], [-34, -126, 0.1], [44, -108, -0.15], [64, -122, -0.1], [52, -142, 0.05]];
  const many = (geo: BufferGeometry, n: number) => Array.from({ length: n }, () => { const m = new Mesh(geo, plain); m.matrixAutoUpdate = false; mirrorOn(m); scene.add(m); return m; });
  const rafts = many(keep(raft.build()), RAFTS.length);
  hull(boat, 6.4, 1.9, 0.85, '#e8e2d4', '#8a6a48');
  boat.box(-0.6, 1.5, 0, 1.7, 1.4, 1.3, { color: '#f2eee4' });
  boat.box(-0.6, 2.26, 0, 2, 0.12, 1.6, { color: '#4a7a94' });
  const BOATS: [number, number, number][] = [[25, -84, 2.6], [-31, -90, 0.5]];
  const boats = many(keep(boat.build()), BOATS.length);

  // ── 鹿 ──
  const body = new Geo();
  deerBody(body);
  const bodyGeo = keep(body.build());
  const heads = [true, false].map((buck) => { const g = new Geo(); deerHead(g, buck); return keep(g.build()); });
  // s、lat、朝哪邊、有沒有角、點頭的時間差
  const DEER: [number, number, number, number, number][] = [[12.6, -2.75, 0.7, 1, 0], [16.2, -2.75, 2.4, 0, 2.2], [25.05, 2.75, -2.2, 0, 4.1], [5.4, -2.75, 1.5, 0, 5.6]];
  const deer = DEER.map(([s, lat, ry, buck, p]) => {
    const g = new Group();
    const q = toWorld(s, lat);
    g.position.set(q.x, 0.02, q.z);
    g.rotation.y = ry;
    g.scale.setScalar(0.84);
    const neck = new Mesh(heads[buck ? 0 : 1], plain);
    neck.position.set(0, 0.8, 0.3);
    const torso = new Mesh(bodyGeo, plain);
    neck.castShadow = torso.castShadow = true;
    g.add(torso, neck);
    scene.add(g);
    solid.push({ x: q.x, z: q.z, r: 0.62 });
    return { neck, p };
  });

  // ── 海鷗 ──
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.2, 0.62, 0.3, 0.02, 0.62, 0.3, 0.02, 1.15, 0.16, -0.16, 0.6, 0.28, -0.14, 0, 0, 0.2, 0, 0, -0.16, -0.62, 0.3, 0.02, -0.62, 0.3, 0.02, -0.6, 0.28, -0.14, -1.15, 0.16, -0.16, 0, 0, 0.42, 0.07, 0, -0.3, -0.07, 0, -0.3], 3));
  wing.computeVertexNormals();
  const gulls = new InstancedMesh(wing, keep(new MeshBasicMaterial({ color: '#fff3e2', side: DoubleSide })), 9);
  gulls.frustumCulled = false;
  scene.add(gulls);

  // ── 天空、水 ──
  const sky = skyUniforms(time);
  const dome = skyDome(kit, sky);
  const sea = water(kit, sky, cells.surface(), BOX);
  let level = waterAt(tide());
  const setTide = () => { sea.setY(level); wet.value = level; };
  setTide();

  const tmp = new Object3D();
  const m4 = new Matrix4();
  const set = (name: 'deep' | 'shallow' | 'glint', c: string, k = 1) => (sea.mat.uniforms[name]!.value as Color).set(c).multiplyScalar(k);
  let last = 0;
  // 表參道邊的攤子
  const carts = stalls(kit, [
    { shop: 0, ...cartAt(PATH, 19.8, -4.5, 0.02), name: '紅葉饅頭', awning: '#c8452c', goods: ['#c98a4a', '#b87436', '#d8a05c'], keeper: [0, 1, 1, 4] },
    { shop: 2, ...cartAt(PATH, 8.9, -4.7, 0.02), name: '炭烤牡蠣', awning: '#2f6a8a', goods: ['#e8e0cc', '#c8c0ae'], keeper: [2, 2, 0, 1] },
  ]);

  return {
    shops: carts.shops,
    seats,
    update(t2, _me, camera, night) {
      carts.update(t2);
      dome.position.copy(camera.position);
      // 潮水慢慢動；差很多（剛進來、測試換潮位）就直接到
      const goal = waterAt(tide());
      const dt = Math.min(0.1, Math.max(0, t2 - last));
      last = t2;
      level = Math.abs(goal - level) > 0.25 ? goal : level + (goal - level) * (1 - Math.exp(-dt));
      setTide();
      // 渡輪慢慢開過去，兩分半一趟，回頭再開回來
      const u = ((t2 / 150) % 2 + 2) % 2;
      const back = u >= 1;
      const x = -210 + (back ? 2 - u : u) * 420;
      tmp.position.set(x, level + Math.sin(t2 * 0.7) * 0.08, -205);
      tmp.rotation.set(Math.sin(t2 * 0.6) * 0.012, back ? Math.PI : 0, 0);
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      for (const s of ships) { s.matrix.copy(tmp.matrix); s.matrixWorldNeedsUpdate = true; }
      const bob = (m: Mesh, [bx, bz, ry]: [number, number, number], i: number, k: number) => {
        tmp.position.set(bx, Math.max(level, bedAt(bx, bz)) + Math.sin(t2 * 0.9 + i * 2) * 0.06 * k, bz);
        tmp.rotation.set(Math.sin(t2 * 0.8 + i) * 0.03 * k, ry, Math.cos(t2 * 0.7 + i * 3) * 0.02 * k);
        tmp.updateMatrix();
        m.matrix.copy(tmp.matrix);
        m.matrixWorldNeedsUpdate = true;
      };
      rafts.forEach((m, i) => bob(m, RAFTS[i]!, i, 0.5));
      boats.forEach((m, i) => bob(m, BOATS[i]!, i, 1.4));
      // 鹿：抬頭看、低頭點兩下
      for (const d of deer) {
        const c = (t2 * 0.16 + d.p) % 1;
        const nod = c < 0.34 ? Math.sin((c / 0.34) * Math.PI * 3) ** 2 * 0.7 : Math.sin(t2 * 0.8 + d.p) * 0.04;
        d.neck.rotation.set(nod, Math.sin(t2 * 0.31 + d.p * 3) * 0.35, 0);
      }
      gulls.visible = !night;
      for (let i = 0; i < 9; i += 1) {
        const a = t2 * (0.1 + (i % 3) * 0.018) + i * 1.7;
        const rad = 15 + (i % 4) * 5;
        tmp.position.set(Math.cos(a) * rad + (i % 2 ? 9 : -5), 7.5 + (i % 5) * 2 + Math.sin(t2 * 0.5 + i) * 1.1, TORII.z + 6 + Math.sin(a) * rad * 0.6);
        tmp.rotation.set(0, -a, 0.22);
        const glide = Math.sin(t2 * 0.45 + i * 2) > 0.2 ? 0.7 : Math.sin(t2 * 9 + i) * 1.25;
        tmp.scale.set(0.95, 0.95 * glide, 0.95);
        tmp.updateMatrix();
        gulls.setMatrixAt(i, m4.copy(tmp.matrix));
      }
      gulls.instanceMatrix.needsUpdate = true;
    },
    setNight(v) {
      setSky(sky, v ? SKY_NIGHT : SKY_DAY, v);
      set('deep', v ? '#0b1a40' : '#2c5670');
      set('shallow', v ? '#1c3460' : '#6d8f86');
      set('glint', v ? '#9fb4ea' : '#ffc070', v ? 0.8 : 1.7);
      sea.mat.uniforms.haze!.value = v ? 0.0026 : 0.0024;
      vermilion.emissiveIntensity = v ? 0.09 : 0.03;
      gold.emissiveIntensity = v ? 0.3 : 0.05;
      sand.specular.set(v ? '#5a70a8' : '#ffb878');
      for (const l of spots) l.intensity = v ? 58 : 0;
      if (v) glow.color.setRGB(1.5, 0.92, 0.45); else glow.color.set('#a39a84');
      if (v) glass.color.setRGB(2.4, 1.7, 0.9); else glass.color.set('#5a7488');
    },
  };
}

// 迴廊有屋頂：背後的鏡頭留在屋簷下；側面、高空改到靠海那一側的外面，從屋簷下看進來（不會卡在柱子或屋頂裡）
function keepClear(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const w = smooth(S.gate - 1.5, S.gate + 1.5, me.s) * (1 - smooth(S.stage - 6, S.stage - 2.5, me.s));
  if (w <= 0 || Math.hypot(at.x - me.x, at.z - me.z) < 1) return;
  const n = CORRIDOR.nearest(at.x, at.z);
  const h = at.y - me.y;
  const seated = CORRIDOR.nearest(me.x, me.z).lat > 1.25;
  if (seated) { const d = Math.hypot(at.x - me.x, at.z - me.z); const k = Math.min(1, 4.4 / d); at.x = me.x + (at.x - me.x) * k; at.z = me.z + (at.z - me.z) * k; }
  if (seated || (Math.abs(n.lat) < 1.5 && h < 4.6)) { at.y = Math.min(at.y, FLOOR + 2.5 + (1 - w) * 4); return; }
  const s = CORRIDOR.nearest(me.x, me.z).s;
  const q = CORRIDOR.toWorld(Math.max(s - 5, Math.min(s + 5, n.s)), Math.max(6.6, Math.abs(n.lat)));
  at.x += (q.x - at.x) * w;
  at.z += (q.z - at.z) * w;
  at.y += (me.y + (h > 5 ? h * 0.52 : Math.min(h, 2.3)) - at.y) * w;
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [14, 0, -14],
  shadow: [54, 36],
  far: 700,
  farBlur: 0.12,
  start: 1.4,
  end: LENGTH - 0.6,
  // 步道上走不到兩排石燈籠那裡、繞開長椅，貼著邊走才不會卡住
  margin: (s) => 1.15 + 0.7 * beside(s, 16.8) + 0.45 * beside(s, seatS) - 0.67 * smooth(S.gate - 3, S.gate, s),
  stepY: (s) => heightAt(s) + 0.02,
  tunnel: { from: S.gate + 0.5, to: S.stage - 7 },
  lampColor: '#ffb066',
  bounce: '#ff9a70',
  nightDust: '#ffcf8a',
  visitors: { shirts: [2, 5, 3, 6], from: 9, span: 42, lat: 0.75 },
  leaves: ['#d9582c', '#e8893a', '#c4432a'],
  beams: 0,
  confine: keepClear,
  build,
};
