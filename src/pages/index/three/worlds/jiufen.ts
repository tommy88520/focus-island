// 九份・豎崎路：街口 → 石階、茶樓、紅燈籠 → 觀景台看海。座位是觀景台的石椅、石階東邊小平台的長椅（跟 2D 同一組）。
import { Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, PlaneGeometry, Vector3, Color, Float32BufferAttribute } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { place, terrain, type Plants } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { mountain, seaMaterial } from '../sea';
import { forestTexture, gravelTexture, stoneTexture, woodTexture } from '../textures';
import { Town, brickTexture, buildHouses, cat, fence, hillside, lanternStrings, roofTexture, signTexture, stairs, stoneBench, streetThings, windowTexture } from './jiufenBuild';
import { LENGTH, PATH, SEA_Y, TERRACE, WALLS, heightAt, toWorld } from './jiufenPath';

const DAY: Mood = { sun: '#ffd9a2', sunI: 4.3, sky: '#d2e2ff', ground: '#a39a8c', hemi: 2.7, fog: '#cfdde0', fogD: 0.0042, top: '#6fa9de', horizon: '#f3ecd6', exposure: 0.98, bloom: 0.5, fill: 0.9 };
const NIGHT: Mood = { sun: '#93a8ff', sunI: 0.85, sky: '#5468b4', ground: '#4a3044', hemi: 1.2, fog: '#232c5c', fogD: 0.0052, top: '#0b1334', horizon: '#5a4f8c', exposure: 1.1, bloom: 0.8, fill: 0.2 };
const SUN: [number, number, number] = [0.72, 0.52, 0.46];

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time } = kit;
  const r = seeded(909);
  const terra = terrain(PATH, [-44, 56, 46, -78], 0.9);
  terra.setAttribute('uv', new Float32BufferAttribute(new Float32Array(terra.getAttribute('position').count * 2), 2));
  add(terra, kit.groundMat(forestTexture(), gravelTexture()), false);

  const t = new Town();
  const steps = new Geo(0.62);
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  const cats = new Geo();
  stairs(steps, t.wood);
  buildHouses(t, r, lampsAt);
  lanternStrings(t, lampsAt);
  streetThings(t, solid, plants, r);

  // ── 東邊的小平台：石板、欄杆、一張長椅，對面就是茶樓 ──
  const seats: SeatSpot[] = [];
  const bench = (s: number, lat: number, y: number, face: number, first: number, view: SeatSpot['view']) => {
    const q = toWorld(s, lat);
    t.at(q.x, y, q.z, face);
    stoneBench(t);
    [-0.45, 0.45].forEach((dx, i) => {
      const v = t.world(dx, 0.49, 0.02);
      seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view });
    });
  };
  {
    const mid = (TERRACE.from + TERRACE.to) / 2;
    const y = heightAt(mid);
    place(PATH, steps, mid, 3.6, y);
    t.m.copy(steps.m);
    steps.box(0, -1.6, 0, 3.4, 3.16, TERRACE.to - TERRACE.from - 0.2, { color: '#8f887c', ao: 0.5, top: '#9a9488' });
    const [a, b] = [toWorld(TERRACE.from + 0.3, 5.1), toWorld(TERRACE.to - 0.3, 5.1)];
    fence(t, [new Vector3(a.x, y, a.z), new Vector3(b.x, y, b.z)]);
    bench(mid, 3.25, y, -Math.PI / 2, 8, { yaw: -1.22, dist: 4.9, up: 1.25, aim: 1.7 });
  }

  // ── 觀景台：欄杆、兩張面海的石椅、木牌、燈籠柱 ──
  const top = heightAt(LENGTH);
  {
    const edge: Vector3[] = [];
    const push = (s: number, lat: number) => { const q = toWorld(s, lat); edge.push(new Vector3(q.x, top, q.z)); };
    push(64.5, 4.7);
    push(LENGTH, 4.7);
    push(LENGTH + 1.2, 3.4);
    push(LENGTH + 1.2, -3.4);
    push(LENGTH, -4.7);
    fence(t, edge);
    // 往海那頭看：正東偏南
    bench(LENGTH - 2.6, -1.9, top, Math.PI / 2 - 0.12, 0, { yaw: 1.42, dist: 4.6, up: 2.15, aim: 0.9 });
    bench(LENGTH - 2.6, 1.9, top, Math.PI / 2 - 0.12, 2, { yaw: 1.42, dist: 4.6, up: 2.15, aim: 0.9 });
    for (const s of seats) if (s.index < 8 && s.index % 2 === 0) solid.push({ x: s.x, z: s.z, r: 0.7 });
    for (const [s, lat] of [[62.5, 4.2], [62.5, -4.2], [LENGTH + 0.9, 4], [LENGTH + 0.9, -4]] as [number, number][]) {
      const q = toWorld(s, lat);
      t.at(q.x, top, q.z);
      t.wood.cyl(0, 0, 0, 0.07, 0.06, 2.7, 8, '#4a3324');
      t.wood.box(0, 2.62, 0, 0.9, 0.07, 0.07, { color: '#4a3324' });
      for (const x of [-0.38, 0.38]) t.redLantern(x, 2.33, 0, 1.1);
      lampsAt.push({ x: q.x, y: top + 2.1, z: q.z, r: 1.3 });
      solid.push({ ...q, r: 0.4 });
    }
    const sign = toWorld(63.6, -4.1);
    t.at(sign.x, top, sign.z, -0.5);
    for (const x of [-0.85, 0.85]) t.wood.box(x, 0.8, 0, 0.12, 1.7, 0.12, { color: '#4a3324' });
    t.wideSign(0, 1.42, 0.08, 1.9, 6);
  }
  hillside(t, plants, r, solid);
  // 貓：石階邊、平台欄杆旁、觀景台
  const catAt = (s: number, lat: number, ry: number, coat: [string, string, string]) => { const q = toWorld(s, lat); cat(cats, q.x, heightAt(s) + 0.02, q.z, ry, coat); };
  catAt(15.9, -1.62, 0.7, ['#e8a04a', '#c97a2c', '#fff2dc']);
  catAt(29.6, 4.3, -1.2, ['#f6f1e8', '#3a3430', '#ffffff']);
  catAt(66.5, 3.6, 0.6, ['#8a8a90', '#5c5c64', '#e8e8ec']);

  // ── 材質 ──
  add(t.wood.build(), building(woodTexture()));
  add(t.brick.build(), building(brickTexture()));
  add(t.stone.build(), building(stoneTexture()));
  add(t.roof.build(), building(roofTexture()));
  const signs = signTexture();
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  add(cats.build(), building(null));
  kit.addPlants(plants);
  // 濕石板：燈籠和太陽在上面有反光
  const wet = keep(new MeshPhongMaterial({ map: keep(stoneTexture()), vertexColors: true, shininess: 46, specular: new Color('#ffffff') }));
  add(steps.build(), wet, false);
  const glass = keep(new MeshBasicMaterial({ map: keep(windowTexture()) }));
  add(t.glass.build(), glass, false, false);
  // 燈籠：晚上自己發亮，被風吹得輕輕晃
  const red = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#ff2206') }));
  red.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uTime * 1.3 + position.z * 1.1 + position.x * .4) * .018; transformed.z += cos(uTime * 1.1 + position.x * 1.3) * .014;');
  };
  add(t.lantern.build(), red, false);

  // ── 海、島、漁火 ──
  const sea = keep(seaMaterial(time));
  const water = new Mesh(keep(new PlaneGeometry(1500, 1500)), sea);
  water.rotation.x = -Math.PI / 2;
  water.position.y = SEA_Y;
  scene.add(water);
  const land = new Geo();
  const GREEN = ['#9fd08c', '#aedb98', '#93c484', '#b8e0a0'];
  // 基隆山（左前方，尖尖的）、海岬、海上的基隆嶼、更遠的山
  mountain(land, 88, -96, SEA_Y - 2, 52, 74, 1.15, 0.4, GREEN, 5, 1.1);
  mountain(land, 128, -62, SEA_Y - 2, 26, 22, 2, 0.2, GREEN, 6);
  mountain(land, 236, 6, SEA_Y - 2, 13, 25, 1.9, 1.2, GREEN, 7, 0.9);
  mountain(land, 120, 128, SEA_Y - 2, 40, 26, 2.2, -0.7, GREEN, 8);
  mountain(land, 20, 190, SEA_Y - 2, 60, 34, 2.4, 0.1, GREEN, 9);
  mountain(land, -80, -40, -20, 60, 74, 1.5, 0.2, GREEN, 10);
  mountain(land, -20, -130, -20, 66, 78, 1.6, 0.1, GREEN, 11);
  add(land.build(), lambert(forestTexture()), false, false);
  const fires = new Geo();
  const streak = new Geo();
  for (let i = 0; i < 17; i += 1) {
    const a = -0.42 + r() * 1.75;
    const d = 95 + r() * 190;
    const [x, z] = [24 + Math.cos(a) * d, -30 + Math.sin(a) * d];
    fires.at(x, SEA_Y + 1.1, z);
    const k = 0.7 + d / 150;
    fires.box(0, k * 0.5, 0, k * 1.3, k, k * 1.3, { color: '#ffffff' });
    streak.at(x, SEA_Y + 0.06, z, Math.atan2(24 - x, -30 - z));
    for (let k = 0; k < 7; k += 1) streak.box((r() - 0.5) * 1.4, 0, (1.6 + k * 1.9) * (d / 60), 2.4 - k * 0.2, 0.02, 0.9 * (d / 60), { color: '#ffffff' });
  }
  const fireMat = keep(new MeshBasicMaterial({ fog: false }));
  fireMat.color.setRGB(4.4, 3, 1.5);
  const boats = add(fires.build(), fireMat, false, false);
  const shine = add(streak.build(), keep(new MeshBasicMaterial({ color: '#ffb866', transparent: true, opacity: 0.55, fog: false })), false, false);

  const set = (name: string, c: string) => (sea.uniforms[name]!.value as Color).set(c);
  return {
    shops: [doorAt(PATH, 0, 9.4, -1), doorAt(PATH, 1, 14.4, -1), doorAt(PATH, 2, 10.4, 1), doorAt(PATH, 3, 28, -1)],
    seats,
    setNight(v) {
      red.emissiveIntensity = v ? 0.82 : 0.2;
      signMat.emissiveIntensity = v ? 0.42 : 0.08;
      if (v) glass.color.setRGB(1.55, 0.98, 0.5); else glass.color.set('#8d9a9c');
      wet.specular.set(v ? '#a86a52' : '#5a5650');
      boats.visible = shine.visible = v;
      set('deep', v ? '#0c1a40' : '#2f6f94');
      set('shallow', v ? '#1c2f62' : '#5fa2b8');
      set('horizon', v ? NIGHT.horizon : '#dfe8e2');
      set('glint', v ? '#8f9fd8' : '#fff0c8');
      sea.uniforms.haze!.value = v ? 0.0021 : 0.0017;
      (sea.uniforms.sunAt!.value as Vector3).set(...SUN);
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [4, 6, -14],
  shadow: [50, 36],
  far: 620,
  start: 1.4,
  end: LENGTH - 0.6,
  margin: (s) => (s > 6 && s < 57 ? 0.62 : 0.55),
  tunnel: { from: WALLS.from, to: WALLS.to - 8 },
  walled: WALLS,
  lampColor: '#ff8a52',
  bounce: '#ffd0a4',
  nightDust: '#ffc27a',
  visitors: { shirts: [2, 5, 3, 6, 1], from: 3, span: 55, lat: 0.6 },
  beams: 8,
  build,
};
