// 野柳：地質公園入口 → 走下海蝕平台，兩旁都是蕈狀岩 → 女王頭（排隊拍照的人）→ 仙女鞋、燭台石、豆腐岩 → 爬上岬角的小山、涼亭 → 繞過野柳燈塔，回頭看整條岬角和海。
// 白天是夕陽：有浪、有風的太平洋岸邊（浪在 surf.ts）；晚上滿月、燈塔的光慢慢轉一圈。座位（跟 2D 同一組編號）：女王頭觀景區的石椅 3～5、岬角步道的涼亭 9～11。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Points, ShaderMaterial, SpotLight, Vector3,
} from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { blob, limb, place, type Plants } from '../build';
import { airUniforms, dawnSky, setAir, sunGlow, type AirColors } from '../clouds';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { mountain } from '../sea';
import { stalls, type StallDef } from '../stall';
import { laceTexture, ocean, spray, type Splash, type SurfColors } from '../surf';
import { forestTexture, pick, stoneTexture, woodTexture } from '../textures';
import {
  Parts, Rock, TOWER, bar, board, boat, boulder, candle, fossilTexture, gate, groundMaterial, harborLight, house, lighthouse, longBench, mushroom, pavilion, queen, redLineTexture, rockMaterial, rockTexture, rope, shoe, signTexture, silverGrassTexture,
  statue, stoneSeat, tetrapod, tofu, visitorCentre, windMaterial, type Neck, type V3,
} from './yehliuBuild';
import { CANDLES, CAPE, LENGTH, LIGHT, PATH, PAVILION, PRINCESS, QUEEN, QUEEN_FACE, S, SEA_Y, SHOE, STATUE, SUN_YAW, TOFU, frameAt, groundAt, halfWidth, heightAt, hillAt, inland, landAt, nearest, stairs, stepY, toWorld } from './yehliuPath';

const DAY: Mood = { sun: '#ffba7c', sunI: 5.0, sky: '#b6ccf4', ground: '#a88464', hemi: 2.0, fog: '#e4b898', fogD: 0.002, top: '#2f74bc', horizon: '#ffb45e', exposure: 0.98, bloom: 0.5, fill: 1.05 };
const NIGHT: Mood = { sun: '#a8c4ff', sunI: 1.7, sky: '#3f5fa8', ground: '#2c3048', hemi: 1.0, fog: '#16264c', fogD: 0.0026, top: '#081230', horizon: '#2c4a86', exposure: 1.1, bloom: 0.8, fill: 0.22 };
const dirOf = (yaw: number, up: number): [number, number, number] => [Math.sin(yaw), up, -Math.cos(yaw)];
// 照在東西上的光比畫面上的太陽高一點，影子長長的但不會蓋滿整片
const SUN = dirOf(SUN_YAW + 0.12, 0.47);
const DUSK: AirColors = {
  top: '#2470bc', mid: '#e8b89a', hor: '#ffb548', away: '#a8bcd8', glow: '#ff8a2a', streak: '#ffb27a', disk: [3.8, 2.3, 0.85], size: 0.036, at: dirOf(SUN_YAW, 0.118),
  lit: '#ffe0b6', shade: '#1b4866', deep: '#143a58', rim: '#ffb058', stars: 0,
};
const MOON: AirColors = {
  top: '#060d26', mid: '#112148', hor: '#33548c', away: '#182a54', glow: '#5a7cc0', streak: '#2c4272', disk: [2.5, 2.5, 2.3], size: 0.034, at: dirOf(SUN_YAW + 0.02, 0.3),
  lit: '#8ea9dc', shade: '#0c1c3e', deep: '#0a1634', rim: '#7f9cd8', stars: 1,
};
const SEA_DAY: SurfColors = { deep: '#0c3457', shallow: '#23707e', crest: '#4fb0a0', foam: '#fff2dc', foamShade: '#b9b4c4', hor: '#ffab52', away: '#7f9cc8', up: '#3f7cbc', glint: [2.6, 1.35, 0.42], road: 1, sun: DUSK.at };
const SEA_NIGHT: SurfColors = { deep: '#06142f', shallow: '#12335a', crest: '#2b6088', foam: '#b4c8ee', foamShade: '#51689c', hor: '#34568e', away: '#14264e', up: '#0c1a3c', glint: [0.85, 1.0, 1.3], road: 1.1, sun: MOON.at };

// ── 蕈狀岩放在哪裡 ──
interface Spot { x: number; z: number; H: number; R: number; neck: Neck; seed: number; near: number }
const lineGap = (x: number, z: number, [ax, az, bx, bz]: readonly [number, number, number, number]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(ax + dx * k - x, az + dz * k - z);
};
function rocks(): Spot[] {
  const r = seeded(4000);
  // 一進來看到的那幾顆：高的、矮的、細脖子的、胖的，自己排
  const list: Spot[] = ([
    [-5.2, -3.4, 3.1, 1.12, 'thin'], [5.6, -4.6, 2.5, 1.3, 'thick'], [-8.4, -7.6, 2.2, 1.18, 'thick'], [4.6, -10.6, 3.3, 1.2, 'thin'], [-4.8, -8.6, 1.35, 0.95, 'none'], [8.8, -1.8, 1.6, 1.1, 'none'], [-9.6, -1.2, 1.7, 0.95, 'thick'], [11.8, -6.4, 2.9, 1.24, 'thin'], [-11.2, -10.4, 2.7, 1.0, 'thin'],
    [3.6, -15.6, 2.1, 1.1, 'thick'], [7.6, -15.2, 2.7, 1.05, 'thin'], [1.6, -20.4, 2.9, 1.15, 'thin'], [-1.6, -24, 2.3, 1.3, 'thick'], [-12.4, -16.4, 2.4, 0.96, 'thin'], [6, -21.6, 1.5, 1.2, 'none'], [11, -19, 2.4, 1.1, 'thick'], [-5.4, -26.6, 2.8, 1.02, 'thin'],
  ] as const).map(([x, z, H, R, neck], i) => ({ x, z, H, R, neck, seed: i + 1, near: 1 }));
  // 不要擋到的地方：女王頭、石椅和坐著的鏡頭、路旁的名石、看過去的那幾條線
  const keep: [number, number, number][] = [[QUEEN.x, QUEEN.z, 5], [-12.4, -30, 3.2], [-8.4, -30, 3], [SHOE.x, SHOE.z, 3], [TOFU.x, TOFU.z, 4.8], [PRINCESS.x, PRINCESS.z, 2.4], [STATUE.x, STATUE.z, 2.8], ...CANDLES.map(([x, z, k]): [number, number, number] => [x, z, 2.5 * k])];
  const sight = [[-6.7, -18.7, QUEEN.x, QUEEN.z, 2.7], [-9.9, -21.2, -27, -31.6, 2.6], [-13, -30, -30, -34, 4.6], [-13, -30, -30, -28.6, 3.4], [-14, -35, SHOE.x, SHOE.z, 1.6]] as const;
  let seed = 40;
  for (let n = 0; n < 5200 && list.length < 122; n += 1) {
    const [x, z] = [-29 + r() * 50, 3 - r() * 50];
    const size = r() ** 1.5;
    const R = 0.5 + size * 0.75;
    const i = inland(x, z);
    if (i < 1.7 + R || hillAt(x, z) > 0.7 || z > -0.4 - 0.1 * Math.abs(x)) continue;
    const q = nearest(x, z);
    const gap = q.dist - halfWidth(q.s) - R * 1.25;
    if (gap < 0.75) continue;
    if (keep.some(([a, b, k]) => Math.hypot(a - x, b - z) < k + R) || sight.some(([a, b, c, d, w]) => lineGap(x, z, [a, b, c, d]) < w + R * 0.8)) continue;
    // 一群一群的，不是平均撒開
    if (noise(x * 0.13 + 8, z * 0.13) + r() * 0.9 < 0.12) continue;
    if (list.some((b) => Math.hypot(b.x - x, b.z - z) < (b.R + R) * 1.06 + 0.3)) continue;
    const u = r();
    const neck: Neck = u < 0.44 ? 'thin' : u < 0.77 ? 'thick' : 'none';
    list.push({ x, z, R, H: R * (neck === 'thin' ? 2.1 + r() * 0.75 : neck === 'thick' ? 1.6 + r() * 0.5 : 1.0 + r() * 0.45) + (neck === 'none' ? 0.1 : 0.25), neck, seed: seed += 1, near: smooth(16, 3, gap) });
  }
  // 這一顆剛好在路旁鏡頭的位置，往右看會被它的頭擋到
  return list.filter((b) => Math.hypot(b.x + 5.4, b.z + 10.57) > 0.3);
}
const ROCKS = rocks();
// ── 地面：近的一塊細格子，後面的陸地粗格子 ──
const FINE = { x0: -37, x1: 37, z0: 31, z1: -86 };
function groundMesh(x0: number, x1: number, z0: number, z1: number, step: number, coarse: boolean): BufferGeometry {
  const [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z0 - z1) / step)];
  const [pos, tint, sea, green, idx]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) {
    const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz];
    const d = inland(x, z);
    const y = coarse ? landAt(x, z, d) - (x > FINE.x0 && x < FINE.x1 && z < FINE.z0 ? 0.6 : 0) : groundAt(x, z);
    pos.push(x, y, z);
    sea.push(d);
    const h = hillAt(x, z);
    const wild = noise(x * 0.35, z * 0.35) * 1.3;
    const hill = smooth(0.9, 2.2, h + wild * 0.5) * smooth(3, 5.6, d + wild);
    const back = smooth(4.4, 6.4, Math.abs(x) * smooth(4, 8, z) + wild) * smooth(3, 7, d + wild) * smooth(3, 7, z);
    const q = coarse ? null : nearest(x, z);
    green.push(Math.max(hill, back, coarse ? smooth(4, 9, d + wild) : 0) * (q ? smooth(0, 0.9, q.dist - halfWidth(q.s) + wild * 0.2) : 1));
    const k = 0.93 + noise(x * 0.17 + 4, z * 0.17) * 0.13;
    tint.push(k, k * (1.03 + noise(x * 0.06, z * 0.06 + 3) * 0.05), k * 1.16);
  }
  for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) {
    const a = j * (nx + 1) + i;
    const four = [a, a + 1, a + nx + 1, a + nx + 2];
    if (four.every((q) => sea[q]! < -5)) continue;
    if (coarse && four.every((q) => pos[q * 3]! > FINE.x0 + 2 && pos[q * 3]! < FINE.x1 - 2 && pos[q * 3 + 2]! < FINE.z0 - 2)) continue;
    idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('aSea', new Float32BufferAttribute(sea, 1));
  g.setAttribute('aGreen', new Float32BufferAttribute(green, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ── 漁港：防波堤在哪裡（海浪也用它擋）──
const DIKE = { x0: -49, x1: -13, z: 4.4 };
const inHarbor = (x: number, z: number) => x > -68 && x < -15 && z > DIKE.z && z < 27;
const offShore = (x: number, z: number) => {
  if (inHarbor(x, z)) return 40;
  const d = -inland(x, z);
  return d < 0 ? d : Math.min(d, Math.max(0.1, Math.hypot(x - Math.min(DIKE.x1, Math.max(DIKE.x0, x)), z - DIKE.z) - 2));
};
const MOORED: [number, number, number][] = [[-24, 21, 0.1], [-34, 22, 0], [-43, 21.4, -0.08], [-29, 9.6, 3.1], [-55, 21, 0.05]];
// 外海的漁船：晚上點著一整排燈
const FAR_BOATS: [number, number, number, number][] = [[-150, -96, 0.4, 0.5], [-210, -58, 2.8, 0.4], [-96, -190, 0.9, 0.6], [70, -210, 2.4, 0.5], [-250, -170, 0.2, 0.3], [150, -130, 1.8, 0.4]];

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid, time, lampMat, mobile } = kit;
  const r = seeded(2207);
  const air = airUniforms(kit);
  const lace = keep(laceTexture());

  // ── 地面、岩石 ──
  const gu = { hor: { value: new Color() }, up: { value: new Color() }, foam: { value: new Color() }, lace: { value: lace }, sun: air.aSun };
  const groundMat = groundMaterial(kit, gu);
  // 地面自己有高度，鏡頭不用躲
  add(groundMesh(FINE.x0, FINE.x1, FINE.z0, FINE.z1, 0.7, false), groundMat, true).userData.ghost = true;
  add(groundMesh(-150, 130, 150, 2, 4, true), groundMat, false).userData.ghost = true;
  const stoneMap = keep(rockTexture());
  const ru = { sun: air.aSun, rim: { value: new Color() } };
  const rockMat = rockMaterial(kit, stoneMap, ru, keep(new MeshLambertMaterial({ vertexColors: true })));
  const rock = new Rock();
  for (const b of ROCKS) mushroom(rock, { ...b, y: groundAt(b.x, b.z) - 0.05, detail: 0.46 + 0.42 * b.near });
  add(rock.build(), rockMat);
  // 名石：女王頭（最細）、俏皮公主、燭台石、仙女鞋、豆腐岩
  const star = new Rock();
  const QY = groundAt(QUEEN.x, QUEEN.z) + 0.16;
  queen(star, QUEEN.x, QY, QUEEN.z, 1.1, Math.PI / 2 - QUEEN_FACE);
  queen(star, PRINCESS.x, groundAt(PRINCESS.x, PRINCESS.z) + 0.06, PRINCESS.z, 0.6, Math.PI / 2 - QUEEN_FACE + Math.PI * 0.86, 0.6, 1);
  shoe(star, SHOE.x, groundAt(SHOE.x, SHOE.z) + 0.2, SHOE.z, -0.72, 1.18);
  tofu(star, TOFU.x, TOFU.z, TOFU.ry, groundAt, r);
  const rings = CANDLES.map(([x, z, k], i) => ({ x, z, ...candle(star, x, groundAt(x, z) + 0.02, z, k, i * 3 + 1) }));
  add(star.build(), rockMat);
  // 海邊的礁石、海裡的石頭
  const reef = new Rock();
  const splashes: Splash[] = [];
  {
    let seed = 1;
    const c = CAPE;
    for (let i = 0; i + 1 < c.length; i += 1) {
      const [[ax, az], [bx, bz]] = [c[i]!, c[i + 1]!];
      const len = Math.hypot(bx - ax, bz - az);
      // 陸地在左手邊，往右是海
      const [nx, nz] = [-(bz - az) / len, (bx - ax) / len];
      const out = inland((ax + bx) / 2 + nx, (az + bz) / 2 + nz) < inland((ax + bx) / 2 - nx, (az + bz) / 2 - nz) ? 1 : -1;
      const west = ax < 6 && az < 0;
      for (let u = r() * 1.6; u < len; u += 1.7 + r() * 1.5) {
        const [ex, ez] = [ax + ((bx - ax) * u) / len, az + ((bz - az) * u) / len];
        const o = (r() - 0.35) * 2.4;
        const [x, z] = [ex + nx * out * o, ez + nz * out * o];
        const big = 0.6 + r() * r() * 1.5;
        boulder(reef, x, Math.max(-2.3, landAt(x, z) - 0.55), z, big, 0.7 + big * (0.7 + r() * 0.5), seed += 1, 0.9);
      }
      // 離岸幾公尺的礁石
      for (let u = 2 + r() * 3; u < len && az < 8; u += 5.5 + r() * 5) {
        const o = 2.6 + r() * 4.4;
        const [x, z] = [ax + ((bx - ax) * u) / len + nx * out * o, az + ((bz - az) * u) / len + nz * out * o];
        const big = 0.9 + r() * 1.2;
        boulder(reef, x, -2.7, z, big, 1.9 + r() * 1.1, seed += 1, 1.1);
        splashes.push({ x: x + nx * out * big * 0.7, y: SEA_Y + 0.25, z: z + nz * out * big * 0.7, d: o + big * 0.6, nx: nx * out, nz: nz * out, power: (west ? 1 : 0.55) * (0.6 + r() * 0.5) });
      }
      // 平台的邊緣：從海那邊往裡找到露出水面的地方
      for (let u = 1 + r() * 2; u < len && az < 3; u += west ? 3.1 : 5.4) {
        const [ex, ez] = [ax + ((bx - ax) * u) / len, az + ((bz - az) * u) / len];
        let o = 3;
        while (o > -3 && landAt(ex + nx * out * o, ez + nz * out * o) < SEA_Y + 0.15) o -= 0.2;
        const [x, z] = [ex + nx * out * (o + 0.25), ez + nz * out * (o + 0.25)];
        splashes.push({ x, y: SEA_Y + 0.3, z, d: Math.max(0, -inland(x, z)), nx: nx * out, nz: nz * out, power: (west ? 1.15 : 0.6) * (0.55 + r() * 0.65) });
      }
    }
  }
  add(reef.build(), rockMat);

  // ── 方塊做的東西 ──
  const t = new Parts(new Geo(0.6), new Geo(1), new Geo(), new Geo(), new Geo(), new Geo());
  // 石板、石階：入口、下平台的階梯、整條山上的步道、盡頭的平台
  {
    const tones = ['#c8ab80', '#bb9d72', '#d2b78e', '#b09268', '#c4a67c'];
    const D = 0.42;
    for (let k = -16; k < (LENGTH + 0.8) / D; k += 1) {
      const s = k * D + D / 2;
      if (s > S.flat - 0.2 && s < S.hill) continue;
      // 入口的廣場寬一點，兩邊擺攤車
      const hw = s < 5.6 ? 5.6 : s > LENGTH - 0.6 ? 2.4 : halfWidth(s) + 0.02;
      const y = stepY(Math.min(s, LENGTH)) - 0.02;
      const up = stairs(s);
      let l = -hw + (up ? 0 : -r() * 0.3);
      while (l < hw - 0.02) {
        const w = Math.min(hw - l, 0.7 + r() * 0.8);
        const b = Math.max(l, -hw);
        const q = toWorld(s, (b + l + w) / 2);
        const f = frameAt(s);
        t.stone.at(q.x, y + r() * 0.006, q.z, Math.atan2(-f.tx, -f.tz));
        t.stone.box(0, -0.16, 0, l + w - b - 0.014, 0.32, D + (up ? 0.05 : -0.008), { color: pick(tones, r()), ao: 0.66 });
        l += w;
      }
    }
  }
  // 木欄杆
  const rail = (s0: number, s1: number, side: number, out = 0.14) => {
    const n = Math.max(1, Math.round((s1 - s0) / 1.7));
    const at = (i: number, h: number): V3 => { const s = s0 + ((s1 - s0) * i) / n; const q = toWorld(s, side * (halfWidth(s) + out)); return [q.x, heightAt(s) + h, q.z]; };
    for (let i = 0; i <= n; i += 1) {
      const [x, y, z] = at(i, 0);
      t.wood.at(x, y, z);
      t.wood.cyl(0, -0.5, 0, 0.075, 0.07, 1.42, 7, '#8a6642', 0.8, '#a88258');
      if (i < n) for (const h of [0.5, 0.82]) bar(t.wood, at(i, h), at(i + 1, h), 0.042, '#9c7850');
    }
  };
  for (const side of [-1, 1]) rail(7.4, S.flat, side, 0.16);
  rail(S.hill + 1, S.pavilion - 3.1, 1);
  rail(S.pavilion + 3, LENGTH + 0.4, 1);
  rail(S.hill + 1, 74, -1);
  rail(LENGTH - 7.4, LENGTH + 0.4, -1);
  {
    // 盡頭的欄杆
    const [a, b] = [toWorld(LENGTH + 0.5, -2.5), toWorld(LENGTH + 0.5, 2.5)];
    const y = heightAt(LENGTH);
    for (let i = 0; i <= 3; i += 1) { t.wood.at(a.x + ((b.x - a.x) * i) / 3, y, a.z + ((b.z - a.z) * i) / 3); t.wood.cyl(0, -0.5, 0, 0.075, 0.07, 1.42, 7, '#8a6642', 0.8, '#a88258'); }
    for (const h of [0.5, 0.82]) bar(t.wood, [a.x, y + h, a.z], [b.x, y + h, b.z], 0.042, '#9c7850');
  }
  const put = (s: number, lat: number, y?: number, turn = 0) => { const at = place(PATH, t.paint, s, lat, y, turn); t.at(at.x, at.y, at.z, at.ry); return at; };
  // 大門在身後：一進來整片蕈狀岩都在眼前，回頭才看到門
  put(-0.6, 0, heightAt(0) - 0.2);
  gate(t, 4, lampsAt);
  for (const lat of [-4, 4]) solid.push({ ...toWorld(-0.6, lat), r: 0.75 });
  put(50.4, -3.9, undefined, 0.5); board(t, 0);
  put(56.6, 3.5, undefined, -0.4); board(t, 1);
  put(61.6, 3.1, undefined, -0.5); board(t, 2);
  put(60.4, -3.2, undefined, 0.4); board(t, 3);
  t.at(STATUE.x, groundAt(STATUE.x, STATUE.z), STATUE.z, 0.3);
  statue(t);
  const LY = groundAt(LIGHT.x, LIGHT.z);
  t.at(LIGHT.x, LY, LIGHT.z, 2.1);
  lighthouse(t);

  // ── 攤車：入口廣場的兩邊（跟 2D 同一組店：1 金山鴨肉、2 萬里蟹小攤）──
  const cart = (shop: number, s: number, lat: number, name: string, awning: string, goods: readonly string[], keeper: readonly [number, number, number, number]): StallDef => {
    const q = toWorld(s, lat);
    const f = frameAt(s);
    // 正面朝路
    return { shop, x: q.x, y: heightAt(s), z: q.z, ry: Math.atan2(-f.tx, -f.tz) + (lat > 0 ? -1 : 1) * 1.25, name, awning, goods, keeper };
  };
  const carts = stalls(kit, [
    cart(2, 4.7, 4.5, '萬里蟹', '#d8382c', ['#e8582a', '#f07a3a', '#d8442a'], [1, 2, 1, 4]),
    cart(1, 5, -4.5, '金山鴨肉', '#2f6db3', ['#c98a52', '#e0b080', '#b87444'], [0, 5, 0, 2]),
  ]);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  // 女王頭觀景區：三塊方方的石頭，一排對著女王頭的側面
  [-28.3, -30, -31.7].forEach((z, i) => {
    const x = -13.25 + Math.abs(i - 1) * 0.12;
    const yaw = Math.atan2(QUEEN.x - x, z - QUEEN.z);
    const face = Math.PI - yaw;
    const y = groundAt(x, z);
    t.at(x, y, z, face);
    stoneSeat(t, ['#c89c60', '#bb8f54', '#d0a66a'][i]!);
    solid.push({ x, z, r: 0.62 });
    seats.push({ index: 3 + i, x, y: y + 0.48, z, face, view: { yaw: yaw + 0.07 + (1 - i) * 0.02, dist: 4.2, up: 1.0, aim: 1.8 } });
  });
  // 岬角步道的涼亭
  {
    const face = Math.PI - PAVILION.yaw;
    t.at(PAVILION.x, PAVILION.y, PAVILION.z, face);
    pavilion(t, lampsAt);
    const m = t.paint.m.clone();
    const b = new Vector3(0, 0, 1.05).applyMatrix4(m);
    t.at(b.x, PAVILION.y, b.z, face);
    longBench(t, 3.9);
    // 坐的人面向 +z：左手邊是 +x
    [1.25, 0, -1.25].forEach((dx, i) => { const v = t.world(dx, 0.46, 0.02); seats.push({ index: 9 + i, x: v.x, y: v.y, z: v.z, face, view: { yaw: PAVILION.yaw + 0.02 - dx * 0.03, dist: 3.5, up: 1.7, aim: 0.7 } }); });
  }

  // ── 紅色的警戒線、海膽化石 ──
  const line = new Geo();
  const stripe = (pts: { x: number; z: number }[], w: number) => {
    let u = r() * 4;
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const [nx, nz] = [(-(b.z - a.z) / len) * w, ((b.x - a.x) / len) * w];
      const v = (p: { x: number; z: number }, s: number): V3 => [p.x + nx * s, groundAt(p.x + nx * s, p.z + nz * s) + 0.035, p.z + nz * s];
      line.quad([v(a, 1), v(b, 1), v(b, -1), v(a, -1)], [[u, 0], [u + len * 0.6, 0], [u + len * 0.6, 1], [u, 1]], ['#ffffff'], [1], [0, 1, 0], true);
      u += len * 0.6;
    }
  };
  for (const [side, a, b] of [[-1, 14.6, 40.4], [-1, 53.6, 61.4], [1, 14.6, 43], [1, 52.4, 61.4]] as const) {
    const pts = [];
    for (let s = a; s <= b; s += 0.4) pts.push(toWorld(s, side * (halfWidth(s) + 0.42 + noise(s * 0.3, side) * 0.12)));
    stripe(pts, 0.075);
  }
  stripe(Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return { x: QUEEN.x + Math.cos(a) * 3, z: QUEEN.z + Math.sin(a) * 3 }; }), 0.08);
  const fossil = new Geo();
  for (let n = 0; n < 900 && n < 60 * 15; n += 1) {
    const s = 13 + r() * 48;
    const lat = (r() - 0.5) * 11;
    const q = toWorld(s, lat);
    if (inland(q.x, q.z) < 4 || ROCKS.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < b.R * 1.3) || r() > 0.05) continue;
    const [k, a] = [0.075 + r() * 0.075, r() * 6.28];
    const v = (u: number, w: number): V3 => { const [x, z] = [q.x + (u * Math.cos(a) - w * Math.sin(a)) * k, q.z + (u * Math.sin(a) + w * Math.cos(a)) * k]; return [x, groundAt(x, z) + 0.03, z]; };
    fossil.quad([v(-1, 1), v(1, 1), v(1, -1), v(-1, -1)], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1], [0, 1, 0], true);
  }

  // ── 女王頭旁邊：繩子圍欄、排隊拍照的人 ──
  const post = (x: number, z: number) => { t.paint.at(x, groundAt(x, z), z); t.paint.cyl(0, 0, 0, 0.17, 0.15, 0.06, 10, '#4a4f58', 1, '#5e646e'); t.paint.cyl(0, 0.05, 0, 0.035, 0.035, 0.86, 7, '#c8a46a'); t.paint.cyl(0, 0.9, 0, 0.06, 0.03, 0.08, 7, '#e0c080', 1, '#e0c080'); };
  const ropes = (pts: (readonly [number, number])[]) => pts.forEach(([x, z], i) => { post(x, z); const q = pts[i + 1]; if (q) rope(t.paint, [x, groundAt(x, z) + 0.86, z], [q[0], groundAt(...q) + 0.86, q[1]], 0.14, '#c8302a'); });
  ropes([-1.5, -1.02, -0.54, -0.06, 0.42, 0.9, 1.38].map((a) => [QUEEN.x + Math.cos(a) * 2.75, QUEEN.z + Math.sin(a) * 2.75] as const));
  // 排隊的一列：站在路的左邊，繩子隔開
  const qAt = (i: number) => toWorld(42.6 - i * 1.15, -3.55);
  ropes([0, 1, 2, 3].map((i) => { const q = toWorld(43 - i * 1.7, -2.95); return [q.x, q.z] as const; }));
  const crowd = [
    { x: -20.9, z: -27.5, look: [QUEEN.x + 9, QUEEN.z + 4], c: lookColors(1, 5, { body: 1, acc: 4 }) },
    { x: -18.5, z: -26.4, look: [-20.9, -27.5], c: lookColors(0, 2, { body: 0, acc: 2 }) },
    ...Array.from({ length: mobile ? 2 : 3 }, (_, i) => { const [q, p] = [qAt(i), qAt(i - 1)]; return { x: q.x, z: q.z, look: [p.x, p.z], c: lookColors((i * 2 + 3) % 5, (i * 3 + 1) % 7, { body: i % 2 ? 0 : 1, acc: [5, 0, 3, 1, 0][i] ?? 0 }) }; }),
  ].map((p, i) => {
    const person = makePerson(p.c, 5 + i * 1.9);
    scene.add(person.group);
    keep(person);
    return { person, x: p.x, y: groundAt(p.x, p.z) + 0.02, z: p.z, heading: Math.atan2(p.look[0]! - p.x, p.z - p.look[1]!), i };
  });

  // ── 小燈：平台上、山上的步道 ──
  const pools: V3[] = [];
  const bollard = (s: number, side: number) => {
    const q = toWorld(s, side * (halfWidth(s) + (s > S.hill ? 0.05 : 0.75)));
    const y = s > S.hill || s < S.flat ? heightAt(s) : groundAt(q.x, q.z);
    t.at(q.x, y, q.z);
    t.paint.cyl(0, -0.3, 0, 0.07, 0.06, 0.92, 8, '#3a3e46');
    t.lamp.cyl(0, 0.62, 0, 0.075, 0.075, 0.16, 8, '#ffffff');
    t.paint.cyl(0, 0.78, 0, 0.12, 0.09, 0.05, 8, '#3a3e46', 1, '#4a4f58');
    lampsAt.push({ x: q.x, y: y + 0.85, z: q.z, r: 0.72 });
    pools.push([q.x, y + 0.07, q.z]);
  };
  for (const [s, side] of [[16, 1], [20, -1], [25, 1], [30, -1], [35.5, 1], [53.8, 1], [58.4, 1]] as const) bollard(s, side);
  for (let s = 64; s < LENGTH; s += 4.6) bollard(s, Math.abs(s - S.pavilion) < 3.4 ? -1 : 1);

  // ── 漁港：防波堤、港口燈塔、消波塊、碼頭和房子 ──
  for (let x = DIKE.x0; x < DIKE.x1 + 2; x += 3) {
    t.stone.at(x + 1.5, 0, DIKE.z + noise(x, 1) * 0.05);
    t.stone.box(0, -1.4, 0, 3.02, 3.9, 3, { color: pick(['#b4aea2', '#a9a397', '#bdb7ab'], r()), ao: 0.6 });
    t.stone.box(0, 0.85, -1.25, 3.02, 0.7, 0.5, { color: '#c4beb2' });
  }
  for (let i = 0; i < 46; i += 1) tetrapod(t.stone, DIKE.x0 - 0.5 + (i / 46) * 34, -1.0 - r() * 0.6, DIKE.z - 2.5 - r() * 1.8, r);
  t.at(DIKE.x0 + 1.4, 0.9, DIKE.z);
  harborLight(t);
  for (let x = -66; x < -16; x += 4) { t.stone.at(x + 2, 0, 26.4); t.stone.box(0, -0.75, 0, 4.02, 2.6, 1.6, { color: pick(['#a9a397', '#b4aea2'], r()), ao: 0.6 }); }
  const lift = (x: number, z: number) => landAt(x, z) - 0.2;
  for (const [x, z, w, d, n, wall, roof, sg] of [[-26, 33, 11, 7, 2, '#ece8de', '#9aa2ac', 1], [-38, 34, 7, 7, 1, '#e4d8c4', '#a83a2c', 0], [-46.5, 34, 7.4, 7, 3, '#dcd4c4', '#8a8f98', 0], [-55, 35, 7, 7, 2, '#d8c8b0', '#b8603c', 0], [-63.5, 35, 7.5, 7, 3, '#e6e2d8', '#7a8a96', 0], [-33, 46, 8, 7, 3, '#d4ccc0', '#8a5a48', 0], [-50, 47, 8, 7, 2, '#e8dcc8', '#6a7a8a', 0], [-74, 40, 8, 7, 2, '#dcd2c2', '#a85a3c', 0]] as const) { t.at(x, lift(x, z), z, Math.PI); house(t, w, d, n, wall, roof, r, !!sg); }
  t.at(20, lift(20, 21) - 0.1, 22, -2.75);
  visitorCentre(t);

  // ── 旗子：入口右邊一排 ──
  const flags = new Geo();
  const flag = (x: number, y: number, z: number, H: number, color: string, w = 1.5) => {
    t.paint.at(x, y, z);
    t.paint.cyl(0, 0, 0, 0.05, 0.035, H, 7, '#d8d8d4');
    t.paint.cyl(0, H, 0, 0.07, 0.03, 0.1, 7, '#e0b84a');
    const N = 10;
    // 風從太陽那邊吹過來
    const [dx, dz] = [-SUN[0], -SUN[2]];
    for (let i = 0; i < N; i += 1) {
      const p = (k: number, h: number): V3 => [x + dx * w * (k / N), y + H - 0.1 - h * w * 0.62, z + dz * w * (k / N)];
      flags.quad([p(i, 1), p(i + 1, 1), p(i + 1, 0), p(i, 0)], [[i / N, 0], [(i + 1) / N, 0], [(i + 1) / N, 1], [i / N, 1]], [color], [1]);
      const h = 0.36;
      if (i < N) flags.quad([[p(i, 1)[0], p(i, 1)[1] + h * 0.35, p(i, 1)[2]], [p(i + 1, 1)[0], p(i + 1, 1)[1] + h * 0.35, p(i + 1, 1)[2]], [p(i + 1, 1)[0], p(i + 1, 1)[1] + h * 0.8, p(i + 1, 1)[2]], [p(i, 1)[0], p(i, 1)[1] + h * 0.8, p(i, 1)[2]]].map((v): V3 => [v[0]! + dz * 0.012, v[1]!, v[2]! - dx * 0.012]) as [V3, V3, V3, V3], [[i / N, 0], [(i + 1) / N, 0], [(i + 1) / N, 0], [i / N, 0]], ['#fff4dc'], [1]);
    }
  };
  ([[7.4, 7.6, '#e8923a'], [8, 5, '#2f8f9a'], [8.6, 2.4, '#d8483a'], [-7.4, 6.4, '#2f8f9a']] as const).forEach(([x, z, c]) => flag(x, groundAt(x, z) - 0.2, z, 4.6, c));

  // ── 山上的草、樹 ──
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const reed = new Geo();
  const clear = (x: number, z: number, k: number) => { const q = nearest(x, z); return q.dist > halfWidth(q.s) + k && Math.hypot(x - LIGHT.x, z - LIGHT.z) > 2.6 + k * 0.5 && (k < 1.5 || lineGap(x, z, [LIGHT.x, LIGHT.z, 9, -65]) > 3.4) && Math.hypot(x - PAVILION.x, z - PAVILION.z) > 3.6 + k * 0.4; };
  // 從涼亭、盡頭看出去的方向不要種高的
  const open = (x: number, z: number) => lineGap(x, z, [PAVILION.x, PAVILION.z, PAVILION.x - 9, PAVILION.z + 15]) > 5.4 && lineGap(x, z, [-11, -55, -14, -38]) > 5;
  for (let n = 0; n < (mobile ? 1900 : 3000); n += 1) {
    const [x, z] = [-22 + r() * 42, -34 - r() * 46];
    const h = hillAt(x, z);
    if (h < 1.1 + r() || inland(x, z) < 3.4 || !clear(x, z, 0.32)) continue;
    const y = groundAt(x, z) - 0.05;
    const near = clear(x, z, 1) ? 1 : 0.62;
    const H = (0.65 + r() * 0.75) * near * (open(x, z) ? 1 : 0.72);
    const a = r() * Math.PI;
    for (const b of [a, a + 1.4]) { const [dx, dz] = [Math.cos(b) * H * 0.42, Math.sin(b) * H * 0.42]; reed.quad([[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + H, z + dz], [x - dx, y + H, z - dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], [pick(['#ffffff', '#fff0d0', '#e8ecc8', '#ffe8c0'], r())], [0.7, 0.7, 1.05, 1.05], [0, 1, 0], true); }
  }
  const TONES = [['#ffffff', '#ecffdc', '#d8ecc8'], ['#c8dcb0', '#b4cc9c', '#d8e4b8'], ['#eef0c0', '#dce4b0', '#f4f4d0']] as const;
  // 被海風吹歪的矮樹、海邊的灌木
  for (let n = 0, k = 0; n < 900 && k < 62; n += 1) {
    const [x, z] = [-20 + r() * 39, -42 - r() * 37];
    const big = r() < 0.36 && open(x, z);
    if (hillAt(x, z) < 1.8 || inland(x, z) < 4.6 || !clear(x, z, big ? 1.9 : 1.1) || !open(x, z)) continue;
    k += 1;
    const y = groundAt(x, z);
    const tones = pick(TONES, r());
    if (!big) { const w = 0.6 + r() * 0.6; blob(plants.green, { x, y: y + w * 0.45, z, rx: w, ry: w * 0.62, n: 16, size: 0.72, tones }, r, 0.55); continue; }
    const H = 1.7 + r() * 1.3;
    // 往下風處歪
    const lean = 0.7 + r() * 0.6;
    const top = new Vector3(x - SUN[0] * lean, y + H, z - SUN[2] * lean);
    limb(plants.bark, new Vector3(x, y - 0.2, z), top, 0.13, 0.07, '#a08a72');
    for (let i = 0; i < 4; i += 1) blob(plants.green, { x: top.x - SUN[0] * i * 0.42 + (r() - 0.5) * 0.7, y: top.y + 0.15 + (r() - 0.4) * 0.45, z: top.z - SUN[2] * i * 0.42 + (r() - 0.5) * 0.7, rx: 0.95, ry: 0.5, n: 15, size: 0.8, tones }, r, 0.45);
  }
  // 後面山上的樹、入口兩邊的樹叢
  for (let n = 0; n < 620; n += 1) {
    const [x, z] = [-120 + r() * 220, 20 + r() * 88];
    const d = inland(x, z);
    if (d < 13 || (Math.abs(x) < 5 && z < 40) || (x > 8 && x < 32 && z < 32) || (x < -20 && x > -80 && z < 52)) continue;
    const k = 1.8 + r() * 1.8;
    blob(plants.green, { x, y: landAt(x, z, d) + k * 0.5, z, rx: k, ry: k * 0.8, n: 12, size: k * 1.15, tones: pick(TONES, r()) }, r, 0.55);
  }
  for (const [x, z, k] of [[-8, 11.6, 1.1], [-8.6, 8.4, 0.9], [8, 12.6, 1.2], [-10.4, 13, 1.4], [10.6, 13.6, 1.4], [-7.4, 17.6, 1.3], [7.4, 18.6, 1.4], [-8.6, 4.6, 0.7]] as const) blob(plants.green, { x, y: groundAt(x, z) + k * 0.45, z, rx: k, ry: k * 0.72, n: 26, size: 0.75, tones: TONES[0] }, r, 0.6);

  // ── 材質、放進場景 ──
  add(t.stone.build(), building(stoneTexture()));
  add(t.wood.build(), building(woodTexture()));
  add(t.paint.build(), building(null));
  const signs = keep(signTexture());
  const signMat = keep(new MeshLambertMaterial({ map: signs, vertexColors: true, emissive: new Color('#ffffff'), emissiveMap: signs }));
  add(t.sign.build(), signMat, false);
  const glow = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), glow, false, false);
  add(t.lamp.build(), lampMat, false, false);
  const flat = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false } as const;
  add(line.build(), lambert(redLineTexture(), { ...flat, opacity: 0.86 }), false);
  add(fossil.build(), lambert(fossilTexture(), { alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false);
  add(reed.build(), windMaterial(kit, silverGrassTexture(), 0.3), false);
  kit.addPlants(plants);
  add(flags.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'yehliu-flag', (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float fw = sin(position.x * 4.2 + position.z * 3.1 - uTime * 7.) * .13 * uv.x; transformed.x += ${(-SUN[2]).toFixed(3)} * fw; transformed.z += ${SUN[0].toFixed(3)} * fw; transformed.y += sin(uTime * 3. + position.x) * .05 * uv.x; }`);
  }), false);

  // 燭台石的水溝：圓圓的一圈水，映著天空
  const moatMat = keep(new ShaderMaterial({
    fog: false, uniforms: { uTime: time, uHor: gu.hor, uUp: gu.up, uSun: air.aSun },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uHor, uUp, uSun; varying vec3 vW;
      void main(){ vec2 p = floor(vW.xz * 22.) / 22.; vec3 d = normalize(vW - cameraPosition);
        vec3 r = normalize(vec3(d.x + sin(p.x * 8. + uTime * 1.7) * .03, abs(d.y) + sin(p.y * 11. - uTime * 2.1 + p.x * 5.) * .04, d.z));
        float to = pow(max(0., dot(normalize(r.xz), normalize(uSun.xz))), 5.);
        vec3 c = mix(uHor * (.5 + .8 * to), uUp, smoothstep(0., .6, r.y));
        gl_FragColor = vec4(mix(vec3(.05, .13, .14) + uUp * .12, c, .25 + .6 * pow(1. - abs(d.y), 2.)), 1.); }`,
  }));
  const dummy = new Object3D();
  const disc = keep(new PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2));
  const moats = keep(new InstancedMesh(disc, moatMat, rings.length));
  rings.forEach((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, i, 0); dummy.scale.set(q.r * 0.88, 1, q.r * 0.88); dummy.updateMatrix(); moats.setMatrixAt(i, dummy.matrix); });
  moats.frustumCulled = false;
  scene.add(moats);

  // ── 海、浪花、天空 ──
  const sea = ocean(kit, { box: [-62, 50, 30, -112], step: mobile ? 1.25 : 0.95, y: SEA_Y, shore: offShore, lace });
  const foam = spray(kit, splashes, 48);
  dawnSky(kit, air);
  const halo = sunGlow(kit, air, 300, 250);

  // ── 遠方：基隆嶼、後面的山、西邊的海岸 ──
  const hills = new Geo();
  mountain(hills, 268, -300, -6, 34, 46, 1.35, 0.4, ['#7f8cb4', '#8894ba', '#7682aa'], 51, 0.9);
  for (const [x, z, w, h, st, seed] of [[-60, 128, 60, 46, 1.6, 52], [16, 150, 72, 58, 1.7, 53], [104, 138, 60, 42, 1.8, 54], [-150, 120, 74, 60, 1.7, 55]] as const) mountain(hills, x, z, -6, w, h, st, 0.2, ['#8a9a72', '#94a47a', '#82906c'], seed);
  for (const [x, z, w, h, st, seed] of [[-250, 110, 80, 62, 2, 56], [-360, 70, 80, 44, 2.4, 57], [-470, 10, 70, 26, 3, 58], [210, 130, 80, 52, 2, 59], [330, 60, 90, 44, 2.2, 60], [430, -40, 70, 26, 2.6, 61]] as const) mountain(hills, x, z, -6, w, h, st, 0.1, ['#8e96b8', '#9aa2c2', '#848cae'], seed);
  add(hills.build(), lambert(forestTexture()), false, false);

  // ── 船 ──
  const plain = keep(new MeshLambertMaterial({ vertexColors: true }));
  const boatLamp = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const kinds = ['#2f6db3', '#b8342a'].map((c) => { const [g, l] = [new Geo(), new Geo()]; boat(g, l, c); return [keep(g.build()), keep(l.build())] as const; });
  const FLEET = MOORED.length + FAR_BOATS.length + 1;
  const ships = Array.from({ length: FLEET }, (_, i) => kinds[i % 2]!.map((g, k) => { const m = new Mesh(g, k ? boatLamp : plain); m.matrixAutoUpdate = false; m.userData.moves = true; m.frustumCulled = false; scene.add(m); return m; }));
  // 從漁港開出去、繞一圈再回來（沿著折線）
  const ROUTE: [number, number][] = [[-56, 14], [-72, 8], [-100, -4], [-124, -40], [-104, -88], [-118, -112], [-168, -84], [-170, -30], [-120, 0], [-80, 12]];
  const legs = ROUTE.map((p, i) => { const q = ROUTE[(i + 1) % ROUTE.length]!; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const total = legs.reduce((a, b) => a + b, 0);
  const sail = (d: number) => { let u = ((d % total) + total) % total; let i = 0; while (u > legs[i]!) { u -= legs[i]!; i += 1; } const [p, q] = [ROUTE[i]!, ROUTE[(i + 1) % ROUTE.length]!]; const k = u / legs[i]!; return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k }; };

  // ── 晚上的光：遠的燈一團一團亮、步道小燈腳下的光、燈塔的光束 ──
  const halos: [number, number, number, number][] = [[LIGHT.x, LY + TOWER - 0.4, LIGHT.z, 5], [DIKE.x0 + 1.4, 6, DIKE.z, 3.2], ...[-26, -38, -46.5, -55, -63.5].map((x): [number, number, number, number] => [x, 2.4, 28, 4.4]), ...FAR_BOATS.map((): [number, number, number, number] => [0, 0, 0, 7]), [0, 0, 0, 4]];
  const haloG = keep(new BufferGeometry());
  haloG.setAttribute('position', new Float32BufferAttribute(halos.flatMap(([x, y, z]) => [x, y, z]), 3));
  haloG.setAttribute('aSize', new Float32BufferAttribute(halos.map((h) => h[3]), 1));
  const haloMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending,
    vertexShader: 'attribute float aSize; void main(){ vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(projectionMatrix[1][1] * aSize * 330. / -v.z, 5., 150.); }',
    fragmentShader: 'void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.6) * .8; gl_FragColor = vec4(vec3(1., .74, .4) * a, 1.); }',
  }));
  const lights = new Points(haloG, haloMat);
  lights.frustumCulled = false;
  lights.renderOrder = 5;
  scene.add(lights);
  const poolMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ float a = max(0., 1. - length(vP)); gl_FragColor = vec4(vec3(1., .6, .26) * a * a * .42, 1.); }',
  }));
  const spotsOn = keep(new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), poolMat, pools.length));
  pools.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(3.2, 1, 3.2); dummy.updateMatrix(); spotsOn.setMatrixAt(i, dummy.matrix); });
  spotsOn.computeBoundingSphere();
  scene.add(spotsOn);
  const beamMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide,
    // 站在燈塔腳下時光束調淡，不然掃過來會變成一大塊亮面
    vertexShader: 'varying float vZ, vF; varying vec3 vN, vV; void main(){ vZ = abs(position.z) / 82.; vec4 p = modelViewMatrix * vec4(position, 1.); vF = smoothstep(16., 46., distance(cameraPosition.xz, modelMatrix[3].xz)); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float vZ, vF; varying vec3 vN, vV; void main(){ float a = vF * pow(abs(dot(normalize(vN), normalize(vV))) + .0001, 1.8) * pow(max(0., 1. - vZ), 1.5) * .34; gl_FragColor = vec4(vec3(1., .93, .7) * a, 1.); }',
  }));
  const cone = new BufferGeometry();
  {
    const [p, n, ix]: [number[], number[], number[]] = [[], [], []];
    for (const s of [1, -1]) { const b = p.length / 3; for (let i = 0; i <= 22; i += 1) { const a = (i / 22) * Math.PI * 2; for (const k of [0, 1]) { p.push(Math.sin(a) * (0.3 + k * 4.6), Math.cos(a) * (0.3 + k * 3.2) - k * 3.4, s * k * 82); n.push(Math.sin(a), Math.cos(a), 0); } if (i < 22) ix.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2, b + i * 2 + 3, b + i * 2 + 2); } }
    cone.setAttribute('position', new Float32BufferAttribute(p, 3));
    cone.setAttribute('normal', new Float32BufferAttribute(n, 3));
    cone.setIndex(ix);
  }
  const beam = new Mesh(keep(cone), beamMat);
  beam.position.set(LIGHT.x, LY + TOWER - 0.35, LIGHT.z);
  beam.frustumCulled = false;
  beam.renderOrder = 6;
  scene.add(beam);
  // 女王頭的打燈：從地上往上，柔柔的
  const spots = ([[-17.4, -27.2, 1], [-19.6, -34.6, 0.55]] as const).map(([x, z, k]) => {
    const l = new SpotLight('#ffc48a', 0, 16, 0.62, 0.9, 1.1);
    l.position.set(x, 0.4, z);
    l.target.position.set(QUEEN.x, QY + 3.2, QUEEN.z);
    scene.add(l, l.target);
    return { l, k };
  });

  // ── 海鷗 ──
  const wing = keep(new BufferGeometry());
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, -0.14, 0, 0, 0.18, 0.55, 0.24, 0.04, 0.55, 0.24, 0.04, 1.12, 0.1, -0.2, 0.52, 0.22, -0.13, 0, 0, 0.18, 0, 0, -0.14, -0.55, 0.24, 0.04, -0.55, 0.24, 0.04, -0.52, 0.22, -0.13, -1.12, 0.1, -0.2, 0, 0.03, 0.42, 0.08, 0, -0.34, -0.08, 0, -0.34], 3));
  wing.computeVertexNormals();
  const GULLS = mobile ? 9 : 16;
  const gulls = keep(new InstancedMesh(wing, keep(new MeshBasicMaterial({ color: '#fff0dc', side: DoubleSide })), GULLS));
  gulls.frustumCulled = false;
  scene.add(gulls);

  // 浪花飛到路上的地方也不能走：女王頭的紅線、名石
  for (const [x, z, k] of [[QUEEN.x, QUEEN.z, 3.1], [SHOE.x, SHOE.z, 2.2], [PRINCESS.x, PRINCESS.z, 1.4]] as const) solid.push({ x, z, r: k });

  const m4 = new Matrix4();
  const haloAt = haloG.getAttribute('position');
  const FIRST = 7;
  const setShip = (i: number, x: number, z: number, ry: number, now: number, k: number) => {
    dummy.position.set(x, SEA_Y + 0.1 + Math.sin(now * 0.9 + i * 2.1) * 0.16 * k, z);
    dummy.rotation.set(Math.sin(now * 0.8 + i) * 0.05 * k, ry, Math.cos(now * 0.66 + i * 3) * 0.045 * k);
    dummy.scale.setScalar(i >= MOORED.length ? 1.5 : 1);
    dummy.updateMatrix();
    for (const m of ships[i]!) { m.matrix.copy(dummy.matrix); m.matrixWorldNeedsUpdate = true; }
  };
  let before = -1;
  return {
    seats,
    // 路在中間，攤車在兩邊：直直走過去也要跳得出「逛逛」
    shops: carts.shops.map((x) => ({ ...x, r: 4.4 })),
    setNight(v) {
      setAir(air, v ? MOON : DUSK);
      sea.set(v ? SEA_NIGHT : SEA_DAY);
      foam.set(v ? '#c4d6fa' : '#fff3de', v ? '#5a72aa' : '#d8b8a8');
      gu.hor.value.set(v ? '#3a5c98' : '#ffa850').multiplyScalar(v ? 0.8 : 1);
      gu.up.value.set(v ? '#16284e' : '#86bce4');
      gu.foam.value.set(v ? '#6f88b8' : '#f4e2cc');
      ru.rim.value.set(v ? '#7c9ce0' : '#ff9434').multiplyScalar(v ? 1.0 : 1.25);
      if (v) glow.color.setRGB(1.7, 1.1, 0.52); else glow.color.set('#8a8f94');
      if (v) boatLamp.color.setRGB(4.4, 4.0, 3.0); else boatLamp.color.set('#f4f0e2');
      signMat.emissiveIntensity = v ? 0.42 : 0.12;
      lights.visible = beam.visible = spotsOn.visible = v;
      gulls.visible = !v;
      for (const s of spots) s.l.intensity = v ? 26 * s.k : 0;
      sea.uniforms.uBeamColor.value.set('#fff0b8');
    },
    update(now, _me, camera, night) {
      const dt = before < 0 ? 0 : Math.min(0.05, now - before);
      before = now;
      carts.update(now);
      halo.update(camera, night ? 0.3 : 0.75, night ? 0.1 : 0.8);
      // 燈塔：14 秒一圈，兩邊各一道
      const turn = now * ((Math.PI * 2) / 14);
      beam.rotation.y = turn;
      sea.uniforms.uBeam.value.set(LIGHT.x, LIGHT.z, Math.PI - turn, night ? 0.5 : 0);
      crowd.forEach((c) => {
        // 擺姿勢的人、幫忙拍的人偶爾動一動；排隊的站著等
        const sway = c.i < 2 ? Math.sin(now * 0.5 + c.i * 2) * 0.12 : Math.sin(now * 0.23 + c.i * 1.7) * 0.35;
        c.person.update(c.x, c.y, c.z, c.heading + sway, false, 0, now, dt);
      });
      MOORED.forEach(([x, z, ry], i) => setShip(i, x, z, ry, now, 0.5));
      FAR_BOATS.forEach(([x, z, ry, v], i) => {
        const go = Math.sin(now * 0.012 * v + i * 2) * 26;
        const [bx, bz] = [x + Math.cos(ry) * go, z - Math.sin(ry) * go];
        setShip(MOORED.length + i, bx, bz, ry, now, 1);
        haloAt.setXYZ(FIRST + i, bx, 3.4, bz);
      });
      {
        const d = now * 2.3;
        const [p, q] = [sail(d), sail(d + 3)];
        const i = FLEET - 1;
        setShip(i, p.x, p.z, Math.atan2(-(q.z - p.z), q.x - p.x), now, 1);
        haloAt.setXYZ(FIRST + FAR_BOATS.length, p.x, 3.2, p.z);
      }
      haloAt.needsUpdate = true;
      if (!night) {
        for (let i = 0; i < GULLS; i += 1) {
          // 一群在女王頭外面的浪上，一群在岬角尖端
          const tip = i % 3 === 0;
          const a = now * (0.13 + (i % 4) * 0.02) * (i % 2 ? 1 : -1) + i * 2.1;
          const rad = 9 + (i % 5) * 3.6;
          const dir = i % 2 ? 1 : -1;
          dummy.position.set((tip ? 4 : -37) + Math.cos(a) * rad * 1.3, (tip ? 12 : 4.6) + (i % 4) * 1.5 + Math.sin(now * 0.6 + i) * 0.9, (tip ? -84 : -34) + Math.sin(a) * rad);
          dummy.rotation.set(0, Math.atan2(-Math.sin(a) * 1.3 * dir, Math.cos(a) * dir), 0.25 * dir);
          // 逆風滑翔，偶爾拍幾下
          dummy.scale.set(0.8, 0.8 * (Math.sin(now * 0.5 + i * 2) > 0.1 ? 0.75 + Math.sin(now * 1.4 + i) * 0.12 : Math.sin(now * 9 + i) * 1.3), 0.8);
          dummy.updateMatrix();
          gulls.setMatrixAt(i, m4.copy(dummy.matrix));
        }
        gulls.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [-3, 1, -32],
  shadow: [48, 27],
  far: 1000,
  farBlur: 0.16,
  sitRange: 4.9,
  start: 5,
  end: LENGTH - 0.8,
  margin: (s) => 0.55 + 0.2 * smooth(LENGTH - 7, LENGTH - 5, s),
  stepY,
  lookUp: (s) => 0.9 * smooth(26, 34, s) * (1 - smooth(43, 48, s)) + 0.5 * smooth(62, 68, s) * (1 - smooth(80, 84, s)) + 0.2 * smooth(91, 96, s) * (1 - smooth(103, 109, s)) - 1.5 * smooth(LENGTH - 9, LENGTH - 2, s),
  lampColor: '#ffbe78',
  nightDust: '#a8c8ff',
  visitors: { shirts: [2, 5, 6], from: 9, span: 66, lat: 0.9 },
  beams: 0,
  drifting: () => 0.1,
  build,
};
