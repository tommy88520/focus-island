// 京都・千本鳥居：廣場 → 鳥居隧道 → 奧社。座位是奧社前面的長椅（2D 地圖的最後兩個座位）。
import { DoubleSide, Mesh, MeshLambertMaterial, PlaneGeometry, Float32BufferAttribute } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { bench, lantern, place, terrain, torii, type Plants } from '../build';
import type { Built, Kit, World } from '../engine';
import { beside, stalls } from '../stall';
import { Geo } from '../geo';
import { forestTexture, gravelTexture, pillarTextTexture, signTexture, stoneTexture, woodTexture } from '../textures';
import { PEDESTAL_H, forest, fox, paving, pedestal, shrine, toriiRow } from './inariBuild';
import { GATE_S, PATH, SHRINE_S, TUNNEL, frameAt, groundAt, heightAt, toWorld } from './inariPath';

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, lampsAt, solid } = kit;
  const terra = terrain(PATH, [-36, 38, 34, -86]);
  // 地形沒有 uv：補一份空的，map 才會啟用
  terra.setAttribute('uv', new Float32BufferAttribute(new Float32Array((terra.getAttribute('position').count) * 2), 2));
  add(terra, kit.groundMat(forestTexture(), gravelTexture()), false);
  const woodG = new Geo(1.5);
  const stoneG = new Geo(0.62);
  const lampG = new Geo(1);
  const textG = new Geo(1);
  const paperG = new Geo(1);
  paving(stoneG);
  toriiRow(woodG, textG, lampG, lampsAt);
  place(PATH, woodG, GATE_S, 0, heightAt(GATE_S) - 0.05);
  torii(woodG, 2.65, 5.3, 0.25, '#e4492c', '#2a2220');
  for (const s of [-1, 1]) solid.push({ ...toWorld(GATE_S, s * 2.65), r: 0.5 });

  // 狐狸：廣場兩隻、奧社前兩隻
  const foxStone = lambert(woodTexture(), { map: null });
  const foxes = [keep(fox(true)), keep(fox(false))];
  const foxSpots: [number, number, number][] = [[7.4, -3.5, 0.42], [7.4, 3.5, -0.42], [SHRINE_S - 5.6, -2.7, 0.35], [SHRINE_S - 5.6, 2.7, -0.35]];
  foxSpots.forEach(([s, lat, turn], i) => {
    const at = place(PATH, stoneG, s, lat, undefined, turn);
    pedestal(stoneG);
    const m = new Mesh(foxes[i % 2], foxStone);
    m.position.set(at.x, at.y + PEDESTAL_H, at.z);
    m.rotation.y = at.ry;
    m.scale.setScalar(i < 2 ? 1.12 : 0.92);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    solid.push({ x: at.x, z: at.z, r: 0.85 });
  });
  // 石燈籠
  const lanternSpots: [number, number, number][] = [[3.2, -2.5, 1.12], [3.2, 2.5, 1.12], [11.6, -2.7, 1], [11.6, 2.7, 1], [19.5, 2.35, 0.86], [26, -2.35, 0.86], [32.5, 2.35, 0.86], [39.5, -2.35, 0.86], [46.5, 2.35, 0.86], [53.5, -2.35, 0.86], [SHRINE_S - 8, -2.9, 1], [SHRINE_S - 8, 2.9, 1], [SHRINE_S - 2.4, -3.9, 1.1], [SHRINE_S - 2.4, 3.9, 1.1]];
  for (const [s, lat, k] of lanternSpots) {
    const at = place(PATH, stoneG, s, lat);
    lantern(stoneG, lampG, at, lampsAt, k);
    solid.push({ x: at.x, z: at.z, r: 0.5 });
  }
  // 奧社
  const okusha = place(PATH, woodG, SHRINE_S, 0, heightAt(SHRINE_S) - 0.1);
  shrine(woodG, stoneG, lampG, paperG, okusha, lampsAt);
  // 旁邊堆著信眾奉納的小鳥居
  const r = seeded(404);
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2) % 3;
    const at = toWorld(SHRINE_S + 0.9 - row * 0.55 + r() * 0.2, side * (3.7 + ((i * 0.37) % 1.8)));
    const step = 0.36 - row * 0.16;
    woodG.at(at.x, groundAt(at.x, at.z) + step + 0.04, at.z, okusha.ry + (r() - 0.5) * 0.5, -0.06 - r() * 0.14);
    torii(woodG, 0.16 + r() * 0.1, 0.5 + r() * 0.35, 0.024, ['#e4492c', '#dc4327', '#c9583c'][i % 3]!, '#2a2220');
  }
  for (const side of [-1, 1]) for (let row = 0; row < 3; row += 1) {
    const at = toWorld(SHRINE_S + 0.9 - row * 0.55, side * 4.6);
    stoneG.at(at.x, groundAt(at.x, at.z), at.z, okusha.ry);
    stoneG.box(0, 0.36 - row * 0.16 - 0.2, 0, 2.3, 0.5, 0.62, { color: '#aaa498', ao: 0.6, noBottom: true });
  }
  // 長椅、旗子
  const seat = place(PATH, woodG, SHRINE_S - 6.2, 4.7, undefined, -0.9);
  bench(woodG);
  solid.push({ x: seat.x, z: seat.z, r: 0.9 });
  const flags: { mesh: Mesh; phase: number }[] = [];
  const sign = keep(signTexture());
  const signMat = keep(new MeshLambertMaterial({ map: sign, alphaTest: 0.5, side: DoubleSide }));
  const flagSpots: [number, number][] = [[1.2, -4.1], [1.2, 4.1], [5.3, -5.1], [5.3, 5.1], [SHRINE_S - 9.2, -3.9], [SHRINE_S - 9.2, 3.9], [SHRINE_S - 3.6, -5.6], [SHRINE_S - 3.6, 5.9]];
  flagSpots.forEach(([s, lat], i) => {
    const at = place(PATH, woodG, s, lat);
    woodG.cyl(0, 0, 0, 0.035, 0.03, 3.1, 6, '#5a473a');
    woodG.box(0.3, 2.98, 0, 0.72, 0.035, 0.035, { color: '#5a473a' });
    const g = keep(new PlaneGeometry(0.62, 2.2, 3, 8));
    const uv = g.getAttribute('uv');
    for (let k = 0; k < uv.count; k += 1) uv.setX(k, (34 + uv.getX(k) * 26) / 64);
    const m = new Mesh(g, signMat);
    m.position.set(at.x, at.y + 1.86, at.z);
    m.rotation.y = at.ry;
    m.translateX(0.35);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    flags.push({ mesh: m, phase: i * 1.7 });
    solid.push({ x: at.x, z: at.z, r: 0.35 });
  });
  // 大鳥居的匾額
  {
    const f = frameAt(GATE_S);
    const g = keep(new PlaneGeometry(0.72, 1.06));
    const uv = g.getAttribute('uv');
    for (let k = 0; k < uv.count; k += 1) { uv.setX(k, (uv.getX(k) * 30) / 64); uv.setY(k, 1 - ((1 - uv.getY(k)) * 44) / 96); }
    const m = new Mesh(g, signMat);
    m.position.set(f.x, heightAt(GATE_S) + 4.42, f.z + 0.42);
    m.rotation.x = 0.14;
    scene.add(m);
  }

  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  forest(plants, [...solid, { x: okusha.x, z: okusha.z, r: 4.2 }]);
  add(woodG.build(), kit.building(woodTexture()));
  add(stoneG.build(), lambert(stoneTexture()));
  kit.addPlants(plants);
  add(textG.build(), lambert(pillarTextTexture(), { alphaTest: 0.5 }), false);
  add(paperG.build(), keep(new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide })), false);
  add(lampG.build(), kit.lampMat, false, false);

  // 參道口的攤子
  const carts = stalls(kit, [
    { shop: 0, ...beside(PATH, 3.35, -5.5), name: '抹茶霜淇淋', awning: '#4f8a3c', goods: ['#9cc46a', '#86b254', '#b4d488'], ware: 'cup', keeper: [3, 4, 1, 4] },
    { shop: 1, ...beside(PATH, SHRINE_S - 6.6, -5.6), name: '生八橋', awning: '#7a4a8a', goods: ['#f0e4cc', '#cfe0a8', '#e0b8a0'], keeper: [1, 5, 0, 2] },
  ]);

  return {
    shops: carts.shops,
    // 長椅上左右兩個位子；鏡頭看得到狐狸和後面的奧社
    seats: [-0.42, 0.42].map((dx, i) => ({
      index: 10 + i,
      x: seat.x + Math.cos(seat.ry) * dx,
      y: seat.y + 0.49,
      z: seat.z - Math.sin(seat.ry) * dx,
      face: seat.ry,
      view: { yaw: -0.42, dist: 4.6, up: 1.1, aim: 0.75 },
    })),
    update(t) {
      carts.update(t);
      for (const f of flags) {
        const p = f.mesh.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin(t * 2 + f.phase + p.getX(i) * 4 - p.getY(i) * 1.6) * 0.07 * (p.getX(i) + 0.31));
        p.needsUpdate = true;
      }
    },
  };
}

export const world: World = {
  path: PATH,
  day: { sun: '#ffdca6', sunI: 5.2, sky: '#d6e6ff', ground: '#a8805a', hemi: 2.1, fog: '#cfdabb', fogD: 0.0145, top: '#86bdf0', horizon: '#f4f1d6', exposure: 0.98, bloom: 0.55, fill: 1.15 },
  night: { sun: '#9dbaff', sunI: 1.15, sky: '#4a68a8', ground: '#3a3050', hemi: 1.15, fog: '#16244a', fogD: 0.024, top: '#0a1230', horizon: '#263a6e', exposure: 1.1, bloom: 0.8, fill: 0.25 },
  sunDir: [0.86, 0.5, 0.2],
  center: [-0.5, 5, -21],
  shadow: [46, 34],
  start: 1.6,
  end: SHRINE_S - 3.35,
  margin: (s) => (s > 12.5 && s < 62.5 ? 0.7 : 0.5),
  tunnel: TUNNEL,
  visitors: { shirts: [2, 3, 6, 5], from: 4, span: 62, lat: 0.45 },
  leaves: ['#e2582f', '#f0943a', '#c8402a', '#f2bb4c'],
  beams: 22,
  build,
};
