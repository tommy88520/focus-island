// 京都・二年坂：石板坡 → 石階 → 轉過彎看到八坂塔 → 塔下的小空地。座位是甘味處前面兩張紅毛氈長凳（2D 京都的 0～3 號）。
import { AdditiveBlending, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, Vector3, type MeshLambertMaterial } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { lantern, terrain, type Plants } from '../build';
import { smooth } from '../path';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { Machi, addMachi, clothTexture, kawaraTexture, lanternTexture, plasterTexture, signTexture } from '../machiya';
import { mountain } from '../sea';
import { cutout, forestTexture, gravelTexture, paint, stoneTexture, woodTexture } from '../textures';
import { TOWER_K, buildHouses, catTail, fallenLeaves, gardens, lightPools, loafCat, pagoda, paving, sittingCat, stand, streetThings, surroundings, towerSpot } from './ninenzakaBuild';
import { LENGTH, PATH, WALLS, heightAt, nearest, stepY, toWorld, wallLat } from './ninenzakaPath';

const DAY: Mood = { sun: '#ffca86', sunI: 4.3, sky: '#e2e4ee', ground: '#bda488', hemi: 2.85, fog: '#f0dab4', fogD: 0.0045, top: '#8ab4d8', horizon: '#ffdca4', exposure: 0.96, bloom: 0.45, fill: 0.7 };
const NIGHT: Mood = { sun: '#8f9cf0', sunI: 0.8, sky: '#5f70c0', ground: '#564450', hemi: 1.6, fog: '#34386e', fogD: 0.0056, top: '#10205c', horizon: '#6f62a6', exposure: 1.1, bloom: 0.62, fill: 0.2 };
const SUN: [number, number, number] = [0.42, 0.52, 0.74];

const TALL = [['御抹茶', '#2f4a34', '#f2e6c4'], ['和菓子', '#efe4cc', '#5a2a1c'], ['陶器', '#33414e', '#f0e6d0'], ['お茶', '#5a3a26', '#f4e2b0'], ['京扇子', '#efe4cc', '#27384a'], ['和傘', '#6a2a22', '#f6e8cc'], ['香', '#4a3344', '#f0dcc0'], ['二年坂', '#b8b1a5', '#2e2a26']] as const;
const WIDE = [['甘味處', '#efe2c6', '#7a1f1a'], ['宇治抹茶', '#2f4a34', '#f2e6c4'], ['生八ッ橋', '#4a3058', '#f4e8d4'], ['清水燒', '#4a3324', '#f0dcb0'], ['京菓子', '#efe2c6', '#4a2a1c'], ['京扇子', '#27384a', '#f0e2c0'], ['和傘', '#5e2a20', '#f6e8cc'], ['二年坂', '#4a3324', '#f0dcb0']] as const;
const NOREN = [['茶', '#2f5d3a', '#f4ecd6'], ['八', '#5a3a7a', '#f4ecd6'], ['甘', '#a8262a', '#f8eedc'], ['京', '#1f2a44', '#f0e6d2'], ['菓', '#ece2cc', '#5a2a1c'], ['陶', '#5a3a22', '#f2e4c6'], ['扇', '#2c4c5e', '#f2e8d2'], ['傘', '#b98a3a', '#3a2418']] as const;
const FLAGS = [['抹茶', '#3f6a3a', '#fff6e0'], ['八橋', '#6a4a86', '#fff6e6'], ['甘味', '#b8322a', '#fff0d8'], ['お茶', '#efe4cc', '#2f5d3a'], ['京都', '#1f2a44', '#f6ead0'], ['陶器', '#5a3a22', '#f6ead0'], ['紅葉', '#c8582c', '#fff0d8'], ['和傘', '#b8322a', '#fff0d8']] as const;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time } = kit;
  const r = seeded(217);
  const terra = terrain(PATH, [-62, 80, 58, -150], 1.15);
  terra.setAttribute('uv', new Float32BufferAttribute(new Float32Array(terra.getAttribute('position').count * 2), 2));
  add(terra, kit.groundMat(forestTexture(), gravelTexture()), false);

  const t = new Machi(lampsAt);
  const steps = new Geo(0.62);
  const lampG = new Geo();
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  paving(steps);
  buildHouses(t);
  streetThings(t, steps, plants, solid, r);
  gardens(t, plants, solid, r);
  fallenLeaves(t.paper, r);
  const tower = towerSpot();
  surroundings(t, plants, r, tower);

  // ── 甘味處前面：兩張紅毛氈長凳、野點傘。坐著都朝塔那頭 ──
  const seats: SeatSpot[] = [];
  const bench = (s: number, lat: number, first: number, umbrella: number, view: SeatSpot['view']) => {
    const q = stand(t, s, lat, heightAt(s) + 0.02, Math.PI);
    const face = Math.atan2(tower.x - q.x, tower.z - q.z);
    t.at(q.x, heightAt(s) + 0.02, q.z, face);
    t.redBench();
    // 面朝塔的時候 +x 是左邊；左右兩個位子
    [0.45, -0.45].forEach((dx, i) => { const v = t.world(dx, 0.49, 0); seats.push({ index: first + i, x: v.x, y: v.y, z: v.z, face, view }); });
    t.nodate(umbrella, -0.15, 0, 1.4, 2.6);
    t.light(umbrella * 0.6, 1.9, 0.3, 0.7);
    solid.push({ ...q, r: 0.85 });
    const u = t.world(umbrella, 0, -0.15);
    solid.push({ x: u.x, z: u.z, r: 0.35 });
  };
  bench(55.2, 2.95, 0, -1.75, { yaw: 0.08, dist: 4.7, up: 0.42, aim: 1.72 });
  bench(60.9, 3.75, 2, -1.65, { yaw: 0.05, dist: 4.4, up: 0.42, aim: 1.72 });
  for (const [s, lat] of [[57.6, 5.6], [62.2, 5.4], [52.6, 5.8]] as const) { stand(t, s, lat, heightAt(s) + 0.02, 0.3); t.andon(0, 0, 0, 0.78); }
  stand(t, 62.1, 6.9, heightAt(62));
  t.flag(0, 0, 2, 0, 2.6);

  // 塔下的空地：石燈籠、石標
  const top = heightAt(LENGTH);
  for (const [s, lat] of [[90, -5.3], [90, 5.3], [LENGTH - 0.6, -4.6], [LENGTH - 0.6, 4.6]] as const) {
    const q = stand(t, s, lat, top);
    t.stone.m.copy(t.m);
    lantern(t.stone, lampG, { x: q.x, y: top, z: q.z, ry: 0 }, lampsAt, 1.1);
    solid.push({ ...q, r: 0.55 });
  }

  // ── 貓 ──
  const cats = new Geo();
  const tails: { mesh: Mesh; ry: number; p: number }[] = [];
  const coatMat = building(null);
  const sit = (s: number, lat: number, ry: number, coat: readonly [string, string, string], p: number) => {
    const q = toWorld(s, lat);
    cats.at(q.x, heightAt(s) + 0.01, q.z, ry);
    sittingCat(cats, coat);
    const g = new Geo();
    catTail(g, coat[0], coat[1]);
    const m = new Mesh(keep(g.build()), coatMat);
    m.position.set(q.x - Math.sin(ry) * 0.17, heightAt(s) + 0.01, q.z - Math.cos(ry) * 0.17);
    scene.add(m);
    tails.push({ mesh: m, ry, p });
  };
  sit(9, -(wallLat(9) - 0.62), 0.9, ['#e8a04a', '#c97a2c', '#fff2dc'], 0);
  sit(36.6, wallLat(36.6) - 0.62, -0.7, ['#f6f1e8', '#3a3430', '#ffffff'], 2);
  sit(57.4, 2.15, -0.5, ['#f3ead8', '#d88a3a', '#ffffff'], 4);
  sit(92.6, -3.4, 0.6, ['#7c7c84', '#54545c', '#e8e8ec'], 6);
  { const q = toWorld(66.2, 3.68); cats.at(q.x, heightAt(66.45) - 0.05 + 2.1, q.z, -Math.PI / 2 + 0.3); loafCat(cats, ['#d8b48a', '#a87848', '#fff2dc']); }

  // ── 八坂塔：自己一組網格，晚上從下面打燈（直接算在材質裡，不多開燈）──
  const p = new Machi([]);
  p.at(tower.x, tower.y, tower.z, 0.2);
  p.push(0, 0, 0, 0, 0, 0, TOWER_K);
  pagoda(p);
  const glow = { value: 0 };
  const base = { value: new Vector3(tower.x, tower.y, tower.z) };
  const lit = (m: MeshLambertMaterial) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = glow;
      sh.uniforms.uBase = base;
      sh.vertexShader = `uniform vec3 uBase;\nvarying float vUp;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 rel = position - uBase;
        vec2 face = abs(rel.x) > abs(rel.z) ? vec2(sign(rel.x), 0.0) : vec2(0.0, sign(rel.z));
        vec3 toLamp = vec3(face.x, 0.0, face.y) * 9.0 + vec3(0.0, 0.3, 0.0) - vec3(rel.x * abs(face.x), rel.y, rel.z * abs(face.y));
        vUp = max(0.0, dot(normal, normalize(toLamp)) * 0.85 + 0.15) * (0.6 + 0.4 * exp(-max(0.0, rel.y) * 0.07));`);
      sh.fragmentShader = `uniform float uGlow;\nvarying float vUp;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1.0, 0.92, 0.62) * vUp * uGlow;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'pagoda-lit';
    return m;
  };
  add(p.wood.build(), lit(lambert(woodTexture())));
  add(p.plaster.build(), lit(lambert(plasterTexture())));
  add(p.stone.build(), lit(lambert(stoneTexture())));
  add(p.roof.build(), lit(lambert(kawaraTexture())));

  // ── 材質 ──
  const night = addMachi(kit, t, {
    sign: signTexture(TALL, WIDE),
    cloth: clothTexture(NOREN, FLAGS),
    lantern: lanternTexture([['京', '#3a2a22'], ['甘', '#8a1f1a'], ['茶', '#2a4a30'], ['菓', '#4a2a1c']]),
  });
  add(cats.build(), coatMat);
  add(lampG.build(), kit.lampMat, false, false);
  kit.addPlants(plants);
  const wet = keep(new MeshPhongMaterial({ map: keep(stoneTexture()), vertexColors: true, shininess: 38, specular: new Color('#ffffff') }));
  add(steps.build(), wet, false);

  // 門口、燈籠下面地上的光（晚上才有）
  const pools = new Geo();
  lightPools(pools, lampsAt);
  const spotTex = keep(cutout(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const k = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); c.fillStyle = `rgba(255,255,255,${(k * k * (3 - 2 * k)).toFixed(3)})`; c.fillRect(x, y, 1, 1); }
  }, 1)));
  const pool = add(pools.build(), keep(new MeshBasicMaterial({ map: spotTex, vertexColors: true, color: '#ff9a48', transparent: true, opacity: 0.27, blending: AdditiveBlending, depthWrite: false })), false, false);

  // ── 東山：塔後面和右邊一層一層的山 ──
  const land = new Geo();
  const HILL = ['#9fb084', '#b2b886', '#c8a874', '#a4b48a', '#c69468', '#94a880'];
  mountain(land, 88, -70, 4, 46, 40, 1.7, 1.2, HILL, 5);
  mountain(land, 50, -168, 2, 56, 36, 1.9, 0.2, HILL, 6);
  mountain(land, -46, -196, -4, 60, 30, 2.1, -0.1, HILL, 7);
  mountain(land, 112, 30, 0, 50, 38, 1.6, 1.4, HILL, 8);
  mountain(land, -150, -60, -16, 60, 34, 2.2, 1.5, HILL, 9);
  mountain(land, -90, 110, -16, 70, 34, 2, 0.8, HILL, 10);
  mountain(land, 60, 130, -8, 60, 34, 2, -0.5, HILL, 11);
  add(land.build(), lambert(forestTexture()), false, false);

  // ── 蒸氣：抹茶店、和菓子店、甘味處的爐子 ──
  const puffTex = keep(cutout(paint(16, 16, (c) => { for (const [x, y, w, h] of [[5, 1, 6, 14], [1, 5, 14, 6], [3, 3, 10, 10]] as const) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, y, w, h); } }, 1)));
  const spots: Vector3[] = [];
  const stove = (s: number, lat: number, turn: number) => {
    const q = stand(t, s, lat, heightAt(s), turn);
    spots.push(new Vector3(q.x, heightAt(s) + 0.95, q.z));
    return q;
  };
  const pot = new Geo(0.62);
  for (const [s, lat] of [[6.6, -(wallLat(6) - 0.4)], [16.2, wallLat(16) - 0.4], [41.6, wallLat(41.6) - 0.4], [58.2, wallLat(58) + 3.9], [61.4, -(wallLat(61) - 0.4)]] as const) {
    const q = stove(s, lat, 0);
    pot.at(q.x, heightAt(s), q.z);
    pot.cyl(0, 0, 0, 0.24, 0.26, 0.42, 10, '#9a5f42', 0.65, '#5a3a2a');
    pot.cyl(0, 0.42, 0, 0.17, 0.2, 0.16, 10, '#37342f', 0.8);
    pot.cyl(0, 0.58, 0, 0.2, 0.06, 0.07, 10, '#45413b');
    pot.cyl(0, 0.65, 0, 0.03, 0.03, 0.04, 6, '#2a2622', 1, '#2a2622');
  }
  add(pot.build(), building(stoneTexture()));
  const PUFF = 9;
  const steamMat = keep(new MeshBasicMaterial({ map: puffTex, transparent: true, opacity: 0.3, depthWrite: false }));
  const steam = new InstancedMesh(keep(new PlaneGeometry(0.3, 0.3)), steamMat, spots.length * PUFF);
  steam.frustumCulled = false;
  scene.add(steam);
  const dummy = new Object3D();
  let dark = false;

  return {
    shops: [doorAt(PATH, 1, 15.6, 1), doorAt(PATH, 0, 42.7, 1), doorAt(PATH, 2, 56.6, 1, { stand: 1.4, out: 2.9 })],
    seats,
    update(now, _me, camera) {
      for (const c of tails) c.mesh.rotation.y = c.ry + Math.sin(now * 1.1 + c.p) * 0.42 * (0.6 + 0.4 * Math.sin(now * 0.37 + c.p));
      spots.forEach((q, i) => {
        for (let k = 0; k < PUFF; k += 1) {
          const u = (now * 0.32 + k / PUFF + i * 0.13) % 1;
          dummy.position.set(q.x + Math.sin(now * 0.8 + k * 2.1 + u * 3) * 0.12 * (0.3 + u) + u * 0.1, q.y - 0.3 + u * 1.15, q.z + Math.cos(now * 0.6 + k) * 0.06);
          dummy.quaternion.copy(camera.quaternion);
          // 冒出來、散掉；太靠近鏡頭不畫
          dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 2 ? 0.001 : Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7 * (0.5 + u * 1.1) + 0.001);
          dummy.updateMatrix();
          steam.setMatrixAt(i * PUFF + k, dummy.matrix);
        }
      });
      steam.instanceMatrix.needsUpdate = true;
      glow.value = dark ? 1.6 + 0.02 * Math.sin(time.value * 2) : 0;
    },
    setNight(v) {
      dark = v;
      night(v);
      glow.value = v ? 1.6 : 0;
      pool.visible = v;
      wet.specular.set(v ? '#6e5236' : '#4a443a');
      steamMat.color.set(v ? '#ffdcae' : '#ffffff');
      steamMat.opacity = v ? 0.22 : 0.32;
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [6, 8, -34],
  shadow: [40, 52],
  far: 420,
  farBlur: 0.3,
  start: 1.4,
  end: LENGTH - 0.8,
  margin: (s) => (s < 86 ? 0.72 : 0.6),
  stepY,
  tunnel: { from: WALLS.from, to: WALLS.to - 8 },
  walled: WALLS,
  // 轉過彎：鏡頭放低、微微抬頭，整座塔都在畫面裡；走到塔下再抬高一點
  lookUp: (s) => 0.52 * Math.min(1, Math.max(0, (s - 38) / 8)) + 0.55 * Math.min(1, Math.max(0, (s - 74) / 14)),
  lampColor: '#ffcb8e',
  bounce: '#ffdcae',
  nightDust: '#ffd9a0',
  // 塔下的空地：鏡頭留在土牆裡面；人在最裡面往回看的時候，鏡頭升高越過圍籬
  confine: (camera, me) => {
    if (me.s < 84) return;
    const n = nearest(camera.x, camera.z);
    const s = Math.min(LENGTH + 3.4, n.s);
    // 街口兩邊有牆：還在街上的時候窄一點
    const room = 2.3 + 3.4 * smooth(86, 88, s);
    const q = toWorld(s, Math.max(-room, Math.min(room, n.lat)));
    camera.x = q.x;
    camera.z = q.z;
    camera.y += 1.5 * Math.min(1, Math.max(0, (s - LENGTH + 0.6) / 1.4));
  },
  visitors: { shirts: [6, 2, 5, 1], from: 3, span: 80, lat: 0.75 },
  leaves: ['#e2582f', '#f0943a', '#c8402a', '#f2bb4c'],
  beams: 7,
  build,
};
