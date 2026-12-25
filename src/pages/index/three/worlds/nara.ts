// 奈良・春日大社石燈籠參道：奈良公園的草地和鹿 → 一之鳥居 → 森林裡上百盞石燈籠（右邊有茶屋）→ 石階 → 南門、迴廊的銅燈籠 → 院子的紫藤架。
// 座位：茶屋前兩張紅傘緣台（2D 的 4～7）、公園看鹿的長椅（8、9）。
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, type FogExp2, type Vector3 } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { torii, type Plants } from '../build';
import { makeHerd, type DeerSpec } from '../deer';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { smooth } from '../path';
import { paint, woodTexture } from '../textures';
import {
  Parts, barkRoofTexture, bigTrees, cedarBark, court, crackerCart, farAway, forest, ground, hangingMeshes, lanternMeshes, lawnTexture, layLanterns, mossTexture, oldStoneTexture, parkBench, parkThings, paving,
  redBench, signTexture, southGate, tallUv, teahouse, toriiRope, wisteria, type Hanging, type Spot,
} from './naraBuild';
import { COURT, PATH, TORII_S, frameAt, groundAt, halfWidth, heightAt, nearest, onSand, stepY, toWorld } from './naraPath';

const DAY: Mood = { sun: '#ffe0ac', sunI: 4.7, sky: '#d8eaff', ground: '#8d9268', hemi: 2.4, fog: '#d2e0c6', fogD: 0.0045, top: '#7ab6ea', horizon: '#f0f3dc', exposure: 0.98, bloom: 0.5, fill: 1.05 };
const NIGHT: Mood = { sun: '#9dbaff', sunI: 1.0, sky: '#4a6aa6', ground: '#2f3a3c', hemi: 1.15, fog: '#14263e', fogD: 0.007, top: '#0a1430', horizon: '#26406a', exposure: 1.1, bloom: 0.8, fill: 0.22 };
const SUN: [number, number, number] = [0.82, 0.55, 0.28];

// 柔柔的圓（霧、地上的燈光）
function softTexture(): CanvasTexture {
  return new CanvasTexture(paint(64, 64, (c) => {
    const img = c.createImageData(64, 64);
    for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) {
      const d = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31);
      img.data.set([255, 255, 255, Math.round(255 * (1 - d * d * (3 - 2 * d)))], (y * 64 + x) * 4);
    }
    c.putImageData(img, 0, 0);
  }, 1));
}

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid } = kit;
  const r = seeded(752);
  ground(kit);
  const t = new Parts();
  const slabs = new Geo(0.62);
  const paper = new Geo();
  const flat = new Geo(0.4);
  const bark = new Geo(0.5);
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  paving(slabs);

  // ── 公園 ──
  const seats: SeatSpot[] = [];
  parkThings(t, solid);
  crackerCart(t, solid, lampsAt, 11.4, 7.2);
  const park = { x: -5.1, z: 14.4, ry: -Math.PI / 2 - 0.05 };
  const parkSeats = parkBench(t, solid, park.x, park.z, park.ry);

  // ── 一之鳥居 ──
  t.on(TORII_S, 0);
  torii(t.wood, 3, 6.2, 0.29, '#de4b2e', '#2a2220');
  for (const s of [-1, 1]) solid.push({ ...toWorld(TORII_S, s * 3), r: 0.55 });
  toriiRope(t, paper, 2.75, 4.2);

  // ── 石燈籠、茶屋、南門、院子 ──
  const stones = layLanterns(bigTrees(), lampsAt);
  const steam: Vector3[] = [];
  teahouse(t, solid, lampsAt, steam);
  const tea = [
    { ...redBench(t, solid, lampsAt, 46.6, 4.15, -Math.PI / 2, true), s: 46.6, back: 0, lean: -0.36 },
    { ...redBench(t, solid, lampsAt, 50.5, 4.15, -Math.PI / 2, false), s: 50.5, back: Math.PI, lean: 0.36 },
  ];
  const yawAt = (s: number) => { const f = frameAt(s); return Math.atan2(f.tx, -f.tz); };
  // 前面那張往裡看、後面那張往回看：都是一整排石燈籠
  tea.forEach((b, k) => b.seats.forEach((v, i) => seats.push({ index: 4 + k * 2 + i, x: v.x, y: v.y, z: v.z, face: b.ry, view: { yaw: yawAt(b.s) + b.back + b.lean, dist: 4.7, up: 1.15, aim: 0.8 } })));
  parkSeats.forEach((v, i) => seats.push({ index: 8 + i, x: v.x, y: v.y, z: v.z, face: park.ry, view: { yaw: -0.36, dist: 5, up: 1.3, aim: 1.1 } }));
  const hanging: Hanging[] = [];
  southGate(t, hanging, lampsAt);
  const flowers = court(t, plants, hanging, lampsAt, solid, r);
  for (const q of bigTrees()) if (nearest(q.x, q.z).s > 95) solid.push({ x: q.x, z: q.z, r: q.r * 1.35 });
  const trees = forest(bark, plants, solid, stones);
  const fixed: Spot[] = [...solid, ...trees];
  const hill = new Geo(0.05);
  const away = new Parts();
  farAway(flat, hill, away);

  // ── 材質 ──
  // 朱紅的柱子晚上被燈籠照著，遠遠也看得到一點自己的顏色
  const wood = building(woodTexture());
  const lit = { value: 0 };
  const holes = wood.onBeforeCompile.bind(wood);
  wood.onBeforeCompile = (sh, gl) => {
    holes(sh, gl);
    sh.uniforms.uLit = lit;
    sh.fragmentShader = `uniform float uLit;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.5) * uLit;');
  };
  wood.customProgramCacheKey = () => 'nara-wood';
  add(t.wood.build(), wood);
  // 大佛殿、五重塔：只有在公園才看得到，走進森林就不畫
  const temples = [add(away.wood.build(), wood, false, false), add(away.stone.build(), lambert(oldStoneTexture()), false, false), add(away.roofs.build(), lambert(barkRoofTexture()), false, false)];
  add(t.stone.build(), building(oldStoneTexture()));
  add(slabs.build(), lambert(oldStoneTexture()), false);
  add(t.roofs.build(), building(barkRoofTexture()));
  add(bark.build(), thin(lambert(cedarBark()), 'cedar'));
  kit.addPlants(plants);
  add(flowers.build(), wisteria(kit), false);
  add(flat.build(), lambert(mossTexture()), false, false);
  add(hill.build(), lambert(lawnTexture()), false, false);
  add(t.lamp.build(), kit.lampMat, false, false);
  add(paper.build(), keep(new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide })), false);
  const glow = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), glow, false, false);
  const signs = signTexture();
  const signMat = thin(lambert(signs, { alphaTest: 0.5, side: DoubleSide, emissive: new Color('#ffffff'), emissiveMap: signs }), 'nara-sign');
  add(t.sign.build(), signMat, false);
  const stoneLamps = lanternMeshes(kit, stones, signs);
  const bronze = hangingMeshes(kit, hanging);

  // ── 旗子：鹿仙貝、參道、御茶 ──
  const flags: { mesh: Mesh; phase: number }[] = [];
  const pole = new Geo(1);
  for (const [s, lat, i] of [[9.2, 8.2, 0], [55.6, 4.6, 5], [42.4, 4.7, 5]] as const) {
    const f = frameAt(s);
    const q = toWorld(s, lat);
    const y = groundAt(q.x, q.z);
    const ry = Math.atan2(-f.tx, -f.tz);
    pole.at(q.x, y, q.z, ry);
    pole.cyl(0, 0, 0, 0.035, 0.03, 2.9, 6, '#5a473a');
    pole.box(-0.28, 2.78, 0, 0.66, 0.035, 0.035, { color: '#5a473a' });
    const g = keep(new PlaneGeometry(0.58, 1.74, 3, 8));
    const uv = g.getAttribute('uv');
    const [a, , b] = tallUv(i);
    for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a![0] + uv.getX(k) * (b![0] - a![0]), a![1] + uv.getY(k) * (b![1] - a![1]));
    const m = new Mesh(g, signMat);
    m.position.set(q.x, y + 1.88, q.z);
    m.rotation.y = ry;
    m.translateX(-0.32);
    scene.add(m);
    flags.push({ mesh: m, phase: s });
    fixed.push({ ...q, r: 0.3 });
  }
  add(pole.build(), building(woodTexture()));

  // ── 鹿 ──
  const at = (s: number, lat: number) => toWorld(s, lat);
  const mid = frameAt(57.6);
  const deer: DeerSpec[] = [
    // 站在路中間點頭的那隻
    { ...at(57.6, 0), roam: 0, stag: true, ry: Math.atan2(-mid.tx, -mid.tz), aside: at(57.4, 1.62), size: 1.06 },
    // 公園草地上的一群
    { x: -8.6, z: 8.6, roam: 2.2, stag: true, size: 1.08, ry: 0.9 },
    { x: -12.4, z: 11.4, roam: 2.6, ry: 2.2 },
    { x: -14.6, z: 5.4, roam: 2.8, tone: '#f0e2d2', ry: -0.6 },
    { x: -10.2, z: 4.6, roam: 1.8, size: 0.66, ry: 1.4 },
    { x: -9.8, z: 14.6, roam: 0, lie: true, tone: '#fff2e0', ry: 1.1 },
    { ...at(9.2, -2.7), roam: 0.7, ry: 0.5, tone: '#f4e6d8' },
    { ...at(9.3, 4.7), roam: 0.7, ry: 0.9 },
    { x: -19, z: 1.5, roam: 3, ry: 0.4, stag: true },
    // 茶屋對面、森林裡、南門前
    { ...at(49.6, -2.9), roam: 0.5, ry: 2, size: 0.96 },
    { ...at(33, -7.4), roam: 1.6, tone: '#ecdccb' },
    { ...at(84.6, -3.6), roam: 1, ry: 0.6 },
  ];
  const blocked = (x: number, z: number) => {
    const n = nearest(x, z);
    // 路人走的那一條不能擋
    if (Math.abs(n.lat) < 1.75 && n.s < 54) return true;
    if (n.s > 87 || (n.s > 80 && Math.abs(n.lat) > 5.2)) return true;
    return fixed.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.42);
  };
  // 站在沙地、草地上（路上的石板比地面高一點）
  const floor = (x: number, z: number) => {
    const n = nearest(x, z);
    return n.s > 14.7 && n.s < 81 && Math.abs(n.lat) < halfWidth(n.s) - 0.3 ? heightAt(n.s) : onSand(n.s) && n.s > 81 ? heightAt(n.s) - 0.09 : groundAt(x, z, n);
  };
  const herd = makeHerd(kit, deer, { ground: floor, blocked });

  // ── 薄霧、地上的燈光、茶的熱氣 ──
  const soft = keep(softTexture());
  const dummy = new Object3D();
  const plane = keep(new PlaneGeometry(1, 1));
  const cloud = (n: number, color: string, opacity: number) => {
    const m = new InstancedMesh(plane, keep(new MeshBasicMaterial({ map: soft, color, transparent: true, opacity, depthWrite: false, fog: false })), n);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(m);
    keep(m);
    return m;
  };
  const MIST = kit.mobile ? 16 : 26;
  const mist = cloud(MIST, '#eef6e6', 0.2);
  // 靠近鏡頭就淡掉
  thin(mist.material, 'mist', (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= smoothstep(7.0, 17.0, vHoleZ);'); });
  const mistAt = Array.from({ length: MIST }, (_, i) => {
    const s = 20 + (i / MIST) * 46 + r() * 2;
    const lat = (i % 2 ? 1 : -1) * (i % 5 === 0 ? 1 : 4.5 + r() * 7);
    const q = toWorld(s, lat);
    const h = 2.2 + r() * 1.6;
    return { ...q, y: groundAt(q.x, q.z) + h * 0.5 + 0.3, w: 7 + r() * 6, h, p: r() * 9 };
  });
  const STEAM = 7;
  const puffs = cloud(STEAM, '#ffffff', 0.22);
  // 每盞石燈籠前面地上一圈暖暖的光
  const front = stones.filter((l) => { const n = nearest(l.x, l.z); return Math.abs(n.lat) < halfWidth(n.s) + 1 && n.s < 66.5; });
  const poolMat = keep(new MeshBasicMaterial({ map: soft, color: '#ff9a3a', transparent: true, opacity: 0.34, blending: AdditiveBlending, depthWrite: false, fog: false }));
  const pools = new InstancedMesh(plane, poolMat, front.length);
  front.forEach((l, i) => {
    const n = nearest(l.x, l.z);
    const q = toWorld(n.s, n.lat - Math.sign(n.lat) * 1.15);
    dummy.position.set(q.x, heightAt(n.s) + 0.045, q.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(2.7, 2.7, 1);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  pools.computeBoundingSphere();
  scene.add(pools);
  keep(pools);

  return {
    shops: [doorAt(PATH, 0, 11.4, 1, { stand: 5.2, r: 2.8, out: 7, up: 2.9 }), doorAt(PATH, 1, 48.4, 1, { stand: 2.8, r: 3, out: 6.4, up: 2.9 })],
    seats,
    setNight(v) {
      stoneLamps.setNight(v);
      bronze.setNight(v);
      pools.visible = v;
      lit.value = v ? 0.2 : 0;
      signMat.emissiveIntensity = v ? 0.3 : 0.06;
      if (v) glow.color.setRGB(1.5, 0.95, 0.42); else glow.color.set('#b9b096');
      const mm = mist.material;
      mm.color.set(v ? '#6f8fb8' : '#f1f6e4');
      mm.opacity = v ? 0.06 : 0.15;
    },
    update(time, me, camera, night) {
      herd.update(time, me);
      // 公園看得遠、森林裡起霧、上面又清楚一點
      const wood = smooth(14, 30, me.s) - 0.55 * smooth(74, 84, me.s);
      (scene.fog as FogExp2).density = night ? 0.007 + wood * 0.011 : 0.0045 + wood * 0.0105;
      for (const m of temples) m.visible = me.s < 23;
      for (const f of flags) {
        const p = f.mesh.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin(time * 2.1 + f.phase + p.getX(i) * 4 - p.getY(i) * 1.7) * 0.07 * (0.3 - p.getX(i)));
        p.needsUpdate = true;
      }
      const turn = Math.atan2(camera.position.x - me.x, camera.position.z - me.z);
      mistAt.forEach((m, i) => {
        dummy.position.set(m.x + Math.sin(time * 0.06 + m.p) * 2.4, m.y + Math.sin(time * 0.13 + m.p) * 0.25, m.z + Math.cos(time * 0.05 + m.p) * 1.8);
        dummy.rotation.set(0, turn, 0);
        dummy.scale.set(m.w, m.h, 1);
        dummy.updateMatrix();
        mist.setMatrixAt(i, dummy.matrix);
      });
      mist.instanceMatrix.needsUpdate = true;
      const pot = steam[0]!;
      for (let i = 0; i < STEAM; i += 1) {
        const k = (time * 0.28 + i / STEAM) % 1;
        dummy.position.set(pot.x + Math.sin(time * 0.9 + i * 2) * 0.1 * k, pot.y + k * 0.8, pot.z + k * 0.12);
        dummy.rotation.set(0, turn, 0);
        dummy.scale.setScalar(0.14 + Math.sin(k * Math.PI) * 0.28);
        dummy.updateMatrix();
        puffs.setMatrixAt(i, dummy.matrix);
      }
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [11, 3, -32],
  shadow: [60, 44],
  far: 330,
  farBlur: 0.55,
  sitRange: 4.8,
  start: 1.4,
  end: COURT.to - 2.6,
  margin: (s) => (s > 86 && s < 95 ? 0.4 : 0.55),
  tunnel: { from: 87, to: 92 },
  stepY,
  walled: { from: 84.5, to: 118 },
  lampColor: '#ffab5c',
  bounce: '#ffd8b0',
  visitors: { shirts: [2, 5, 3, 6], from: 3, span: 49, lat: 0.8 },
  leaves: ['#a9bd58', '#8fae4a', '#d8bc5e', '#c4cf78'],
  beams: 40,
  build,
};
