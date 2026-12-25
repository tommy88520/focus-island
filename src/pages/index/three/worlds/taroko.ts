// 太魯閣峽谷：紅色鋼橋 → 鑿出來的隧道 → 燕子口步道（一線天）→ 伸到溪上的觀景台，對面是長春祠和瀑布。
// 座位（跟 2D 同一組編號）：觀景台的長椅 3、4、5；燕子口步道旁的石椅 9、10、11。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, Vector3, type FogExp2,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Plants } from '../build';
import { lightShafts, mistBanks, type Bank } from '../clouds';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { Rock, marbleDetail, marbleMaterial, marbleTexture, type RockLight } from '../marble';
import { smooth } from '../path';
import { mountain } from '../sea';
import { stalls, type StallDef } from '../stall';
import { forestTexture, paint, stoneTexture, tile, woodTexture } from '../textures';
import {
  BENCH_LAT, BULBS, DECK_BENCH, FALL_U, HOLES, LIGHTS, Parts, SHOP_S, SWALLOW, asphaltTexture, bridge, bulbs, butterfly, cliffs, deck, fallMaterial, flapping, gallery, greenery, lit, mouth, riverMaterial, riverSurface, shrine, sign, signTexture, slabTexture,
  steelTexture, stones, swallow, tileTexture, waterfall,
} from './tarokoBuild';
import { BACK_BORE, BORE, END, LENGTH, PATH, S_BACK, S_DECK, S_IN, S_OUT, WATER_Y, confine, frameAt, gorge, gorgeAt, heightAt, pathYaw, toWorld } from './tarokoPath';

const DAY: Mood = { sun: '#ffecca', sunI: 3.3, sky: '#dce8f2', ground: '#a8aea2', hemi: 3.1, fog: '#d8e6e6', fogD: 0.0072, top: '#5f9fd8', horizon: '#eaf3ea', exposure: 0.98, bloom: 0.45, fill: 0.75 };
const NIGHT: Mood = { sun: '#a9c4ff', sunI: 3, sky: '#5478c0', ground: '#2c5468', hemi: 1.45, fog: '#1b3660', fogD: 0.0085, top: '#0a1434', horizon: '#27477c', exposure: 1.12, bloom: 0.8, fill: 0.2 };
const SUN: [number, number, number] = [-0.54, 0.82, -0.19];

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, lampsAt, solid, time, mobile } = kit;
  const r = seeded(2024);

  // ═══ 岩石 ═══
  const rock = new Rock(LIGHTS);
  const cliff = cliffs(rock);
  mouth(rock, BORE, S_IN + 0.3, 1, { deep: 1.9, wide: 0.8, tint: [0.86, 0.85, 0.82], amp: 0.05 });
  mouth(rock, BORE, S_OUT - 0.2, -1, { deep: 1.5, wide: 1.5, tint: [0.92, 0.92, 0.9], amp: 0.5 });
  mouth(rock, BACK_BORE, S_BACK - 0.4, -1, { deep: 1.6, wide: 0.8, tint: [0.86, 0.85, 0.82], amp: 0.05 });
  stones(rock);
  const uGlow = { value: 0 };
  const wet = { value: 1 };
  const [marble, detail] = [marbleTexture(), marbleDetail()];
  const [block, open] = rock.split((x, y, z) => {
    if (y < 20) return false;
    const { u, w } = gorgeAt(x, z);
    return w < 0 && (u < 26 ? y > 24 : u > 57 && y > 22);
  });
  const cliffMat = marbleMaterial(kit, marble, detail, { glow: uGlow, wet });
  add(block, cliffMat);
  add(open, cliffMat, false);
  // 隧道裡面：燈一直開著
  const bore = new Rock(BULBS.filter((b) => b.where === 'tunnel' || b.where === 'back').map((b): RockLight => ({ x: b.x, y: b.y - 0.2, z: b.z, r: 5.4, color: '#ff9c3e', k: 2.7 })));
  bore.tunnel(PATH, BORE, { day: 0.8, dark: 0.2 });
  bore.tunnel(PATH, BACK_BORE, { day: 0.8, dark: 0.16, ends: [false, true] });
  const boreGlow = { value: 1 };
  // 洞壁自己也要擋光，不然太陽和月亮會穿過山照在牆上
  add(bore.build(), marbleMaterial(kit, marble, detail, { glow: boreGlow, wet: { value: 0.7 } }));

  // ═══ 橋、步道、觀景台、祠 ═══
  const t = new Parts();
  bridge(t);
  gallery(t, solid);
  deck(t);
  bulbs(t);
  shrine(t);
  {
    // 隧道洞門上的小牌子
    const s = S_IN - 1.66;
    t.on(s, 0);
    t.paint.box(0, 5.05, -0.05, 1.7, 0.86, 0.14, { color: '#24483a' });
    sign(t.sign, 'gorge', 0, 5.05, 0.03, 1.6);
  }
  const plants: Plants = { bark: new Geo(0.5), maple: new Geo(), green: new Geo(), cedar: new Geo(), fern: new Geo(), grass: new Geo() };
  greenery(plants, cliff, mobile);
  kit.addPlants(plants);

  const warm = { value: new Color(0, 0, 0) };
  const stoneMap = stoneTexture();
  add(t.steel.build(), building(steelTexture()));
  add(t.stone.build(), building(stoneMap));
  add(t.road.build(), lambert(asphaltTexture()), false);
  add(t.slab.build(), lambert(slabTexture()), false);
  add(t.wood.build(), building(woodTexture()));
  add(t.paint.build(), lit(keep(new MeshLambertMaterial({ vertexColors: true })), warm, 'paint'));
  add(t.roof.build(), lit(lambert(tileTexture(), { side: DoubleSide }), warm, 'roof'));
  add(t.hall.build(), lit(lambert(stoneMap), warm, 'hall'));
  const signs = signTexture();
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  add(t.bulb.build(), kit.lampMat, false, false);
  const glass = keep(new MeshBasicMaterial());
  add(t.glass.build(), glass, false, false);

  // ═══ 水 ═══
  const blank = tile(paint(2, 2, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); }, 1));
  const river = riverMaterial(kit, blank);
  add(riverSurface(), river.material, false);
  const falls = fallMaterial(kit, blank);
  add(waterfall(), falls.material, false);

  // ═══ 遠山：峽谷兩頭的盡頭 ═══
  const land = new Geo();
  const GREEN = ['#cfe6dc', '#dcefe4', '#c2dcd2', '#e6f4ea'];
  const far = (u: number, w: number, w0: number, h: number, stretch: number, seed: number) => { const q = gorge(u, w); mountain(land, q.x, q.z, WATER_Y - 4, w0, h, stretch, 0.4 * seed, GREEN, seed, 1.05); };
  far(205, -6, 44, 84, 1.3, 5); far(208, 70, 52, 66, 1.4, 6); far(200, -90, 50, 80, 1.4, 7);
  {
    // 起點背後：順著溪谷的方向再退遠一點
    const [a, b] = [gorge(-94, 0), gorge(-80, 0)];
    mountain(land, a.x + (a.x - b.x) * 5, a.z + (a.z - b.z) * 5, WATER_Y - 4, 56, 92, 1.5, 0.4, GREEN, 8, 1.05);
  }
  const haze = lambert(forestTexture(), { emissive: new Color('#7fa3a8') });
  add(land.build(), haze, false, false);

  // ═══ 水氣、光束 ═══
  const low: Bank[] = [];
  for (let i = 0; i < (mobile ? 9 : 18); i += 1) { const u = -6 + i * (mobile ? 11 : 5.6) + r() * 2; const q = gorge(u, -1.5 + r() * 3 + (u > 66 && u < 86 ? 7 : 0)); low.push({ x: q.x, y: WATER_Y + 1 + r() * 1.4, z: q.z, w: 9 + r() * 5, h: 2.6 + r() * 1.6, p: r() * 9, k: 0.8 }); }
  const mist = mistBanks(kit, low, { near: 6, drift: 1.6, order: 1 });
  const sprayAt: Bank[] = [];
  for (let i = 0; i < (mobile ? 4 : 7); i += 1) { const q = gorge(FALL_U + (r() - 0.5) * 6, 14.6 + r() * 1.6); sprayAt.push({ x: q.x, y: WATER_Y + 0.7 + r() * 1.4, z: q.z, w: 4.5 + r() * 3, h: 2.4 + r() * 2, p: r() * 9 }); }
  const spray = mistBanks(kit, sprayAt, { near: 4, drift: 0.5, order: 1 });
  // 光從一線天斜斜打進谷裡
  const shaftAt: Bank[] = [];
  for (let i = 0; i < (mobile ? 8 : 15); i += 1) { const k = (i + 0.5) / (mobile ? 8 : 15); const u = k < 0.6 ? 36 + k * 26 : 52 + (k - 0.6) * 85; const q = gorge(u, 1 + r() * 3 + (u > 66 ? 5 : 0)); shaftAt.push({ x: q.x, y: WATER_Y + r() * 5, z: q.z, w: 1.4 + r() * 3.2, h: 34 + r() * 12, p: r() * 9, k: 0.6 + r() * 0.4 }); }
  const shafts = lightShafts(kit, shaftAt, SUN);

  // 一線星空：星星跟著鏡頭走，岩壁會擋住
  const starG = keep(new BufferGeometry());
  {
    const [at, tone]: [number[], number[]] = [[], []];
    for (let i = 0; i < (mobile ? 700 : 1300); i += 1) { const a = r() * Math.PI * 2; const h = 0.12 + r() * 0.88; const q = Math.sqrt(1 - h * h); at.push(Math.cos(a) * q * 240, h * 240, Math.sin(a) * q * 240); const k = 0.35 + r() ** 3 * 1.6; tone.push(k * (0.85 + r() * 0.3), k * 0.95, k * (1 + r() * 0.3)); }
    starG.setAttribute('position', new Float32BufferAttribute(at, 3));
    starG.setAttribute('color', new Float32BufferAttribute(tone, 3));
  }
  const stars = new Points(starG, keep(new PointsMaterial({ size: 1.9, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true })));
  stars.frustumCulled = false;
  scene.add(stars);

  // ═══ 三個攤子（2D 遊客中心前那三攤）：橋頭、燕子口的岩洞裡、觀景台前 ═══
  const cart = (shop: number, s: number, name: string, awning: string, goods: readonly string[], ware: NonNullable<StallDef['ware']>, keeper: NonNullable<StallDef['keeper']>): StallDef => {
    const q = toWorld(s, -3.2);
    const f = frameAt(s);
    return { shop, x: q.x, y: heightAt(s) - 0.1, z: q.z, ry: Math.atan2(-f.tz, f.tx), name, awning, goods, ware, keeper };
  };
  const carts = stalls(kit, [
    cart(1, S_IN - 3.4, '竹筒飯', '#4f8a3c', ['#7ab86a'], 'tube', [1, 4, 1, 4]),
    cart(0, SHOP_S, '小米麻糬', '#c23a2c', ['#f4e2a0', '#f6d8dc', '#fff6e6'], 'bowl', [0, 5, 0, 2]),
    cart(2, S_DECK - 2.2, '馬告香腸', '#d98a2a', ['#a8452c', '#8e3a26', '#c0603a'], 'bowl', [3, 3, 0, 5]),
  ]);
  const cartLamps = lampsAt.splice(0).map((l) => ({ ...l, day: false }));

  // 瀑布的水珠
  const DROPS = mobile ? 36 : 80;
  const dropMat = keep(new MeshBasicMaterial({ color: '#f4ffff', transparent: true, opacity: 0.85 }));
  const drops = new InstancedMesh(keep(new PlaneGeometry(0.11, 0.11)), dropMat, DROPS);
  const dropSeeds = Array.from({ length: DROPS }, () => ({ u: FALL_U + (r() + r() - 1) * 3.4, w: 15.5 - r() * 0.8, p: r(), v: 1.6 + r() * 1.6, du: (r() - 0.5) * 2.4, dw: -0.6 - r() * 2, k: 0.7 + r() * 0.9 }));

  // ═══ 燕子、蝴蝶 ═══
  const BIRDS = mobile ? 26 : 46;
  const birdMat = flapping(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), time, 17, 0.75);
  const birds = new InstancedMesh(keep(swallow()), birdMat, BIRDS);
  const flock = Array.from({ length: BIRDS }, (_, i) => {
    const h = HOLES[Math.floor(r() * HOLES.length)]!;
    const free = i % 5 > 2;
    // free：在峽谷裡繞圈的；其他的從洞裡飛出來、繞一圈再飛回去
    return { free, u: free ? 38 + r() * 34 : h.u, w: free ? -1.5 + r() * 1.5 : 5.2, y: free ? 1.5 + r() * 9 : h.y, a: (r() < 0.5 ? -1 : 1) * (free ? 7 + r() * 8 : 3 + r() * 6), b: free ? 2.4 + r() * 1.6 : 5 + r() * 3.4, up: 0.8 + r() * 1.8, T: free ? 7 + r() * 4 : 6 + r() * 5, p: r() };
  });
  const FLIES = 9;
  const flyMat = flapping(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), time, 11, 1.5);
  const flies = new InstancedMesh(keep(butterfly()), flyMat, FLIES);
  const WINGS = ['#ffd23f', '#ffffff', '#5ab4ff', '#ff9a3c', '#ffe88a'];
  const flySeeds = Array.from({ length: FLIES }, (_, i) => { flies.setColorAt(i, new Color(WINGS[i % 5])); const s = [S_OUT + 5, SWALLOW[0]! + 1, SWALLOW[1]! - 2, SWALLOW[2]! + 2, S_DECK - 3, LENGTH - 4, S_OUT + 9, S_IN - 3, LENGTH][i]!; return { s, lat: i % 2 ? 2.9 : -2, p: r() * 9 }; });
  for (const m of [drops, birds, flies]) { m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(m); }

  // 晚上地上的光暈：遠遠的燈也看得到
  const poolMat = keep(new MeshBasicMaterial({ map: keep(tile(paint(32, 32, (c) => {
    const img = c.createImageData(32, 32);
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5; const k = Math.round(255 * Math.max(0, 1 - d) ** 1.8); img.data.set([k, k, k, 255], (y * 32 + x) * 4); }
    c.putImageData(img, 0, 0);
  }, 2))), color: '#c8702a', transparent: true, blending: AdditiveBlending, depthWrite: false }));
  const ground = BULBS.filter((b) => b.where !== 'back');
  const pools = new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), poolMat, ground.length);
  const dummy = new Object3D();
  ground.forEach((b, i) => {
    const n = PATH.nearest(b.x, b.z);
    const q = toWorld(n.s, Math.max(-1.3, Math.min(1.3, n.lat)));
    dummy.position.set(q.x, heightAt(n.s) + 0.03, q.z);
    dummy.scale.setScalar(b.where === 'deck' ? 3.6 : 4.4);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  pools.frustumCulled = false;
  scene.add(pools);

  // ═══ 座位 ═══
  const seats: SeatSpot[] = [];
  DECK_BENCH.lats.forEach((lat, i) => {
    const q = toWorld(DECK_BENCH.s, lat);
    const f = frameAt(DECK_BENCH.s);
    seats.push({ index: 3 + i, x: q.x, y: heightAt(LENGTH) + 0.47, z: q.z, face: Math.atan2(f.tx, f.tz), view: { yaw: pathYaw(LENGTH - 1) - lat * 0.055, dist: 5.2, up: 2.4, aim: 1.75 } });
  });
  SWALLOW.forEach((s, i) => {
    const q = toWorld(s, BENCH_LAT);
    const f = frameAt(s);
    seats.push({ index: 9 + i, x: q.x, y: heightAt(s) + 0.47, z: q.z, face: Math.atan2(-f.tz, f.tx), view: { yaw: pathYaw(s) + 0.68, dist: 4.6, up: 2.5, aim: 1.15 } });
  });

  // 燈：白天只有隧道裡的亮著
  const all = BULBS.filter((b) => b.where !== 'back').map((b) => ({ x: b.x, y: b.y - 0.15, z: b.z, r: b.r, day: b.where === 'tunnel' })).concat(cartLamps);
  const next = new Vector3();
  const now = new Vector3();
  const birdAt = (b: (typeof flock)[number], t: number, out: Vector3): number => {
    const k = (((t / b.T + b.p) % 1) + 1) % 1;
    const a = k * Math.PI * 2;
    let u: number;
    let w: number;
    let y: number;
    if (b.free) { u = b.u + Math.sin(a) * b.a; w = b.w + Math.cos(a) * b.b; y = b.y + Math.sin(a * 2 + b.p * 9) * b.up; } else {
      u = b.u + Math.sin(a) * b.a * (0.6 + 0.4 * Math.sin(a / 2)); w = b.w - (1 - Math.cos(a)) * 0.5 * b.b; y = b.y + Math.sin(a * 2) * b.up * Math.sin(a / 2) + (1 - Math.cos(a)) * 0.5 * b.up;
    }
    const q = gorge(u, w);
    out.set(q.x, y, q.z);
    // 進出洞的時候在裡面，看不到
    return b.free ? 1 : smooth(0, 0.05, k) * (1 - smooth(0.95, 1, k));
  };
  return {
    seats,
    shops: carts.shops,
    update(t, me, camera, night) {
      carts.update(t);
      if (!night) {
        flock.forEach((b, i) => {
          const size = birdAt(b, t, now);
          birdAt(b, t + 0.06, next);
          dummy.position.copy(now);
          dummy.rotation.set(0, 0, 0);
          dummy.lookAt(next);
          dummy.rotateZ(Math.sin(t * 0.9 + i) * 0.5);
          // 太靠近鏡頭的先藏起來
          dummy.scale.setScalar(size * (now.distanceTo(camera.position) < 5.5 ? 0.001 : 1.05));
          dummy.updateMatrix();
          birds.setMatrixAt(i, dummy.matrix);
        });
        birds.instanceMatrix.needsUpdate = true;
        flySeeds.forEach((f, i) => {
          const s = f.s + Math.sin(t * 0.21 + f.p) * 2.2;
          const q = toWorld(s, f.lat + Math.sin(t * 0.37 + f.p * 2) * 0.8);
          dummy.position.set(q.x, heightAt(s) + 1.15 + Math.sin(t * 1.7 + f.p) * 0.25 + Math.sin(t * 0.5 + f.p) * 0.35, q.z);
          dummy.rotation.set(-0.25, t * 0.5 + f.p + Math.sin(t * 0.8 + f.p) * 1.5, 0);
          dummy.scale.setScalar(dummy.position.distanceTo(camera.position) < 5 ? 0.001 : 0.9);
          dummy.updateMatrix();
          flies.setMatrixAt(i, dummy.matrix);
        });
        flies.instanceMatrix.needsUpdate = true;
      }
      dropSeeds.forEach((d, i) => {
        const k = (t * 0.95 + d.p) % 1;
        const q = gorge(d.u + d.du * k, d.w + d.dw * k);
        dummy.position.set(q.x, WATER_Y + 0.15 + d.v * 4 * k * (1 - k) * 0.55, q.z);
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.setScalar(d.k * (1 - k * 0.6));
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;
      stars.position.copy(camera.position);
      const slit = smooth(S_OUT - 2, S_OUT + 6, me.s);
      shafts.set(night ? '#7fa4e8' : '#ffeec4', (night ? 0.06 : 0.32) * (0.45 + 0.55 * slit));
    },
    setNight(v) {
      const c = (x: { value: Color }, s: string) => x.value.set(s);
      uGlow.value = v ? 1 : 0;
      boreGlow.value = v ? 1.15 : 1;
      wet.value = v ? 0.8 : 1;
      warm.value.set(v ? '#ffb466' : '#000000').multiplyScalar(v ? 0.95 : 0);
      signMat.emissiveIntensity = v ? 0.42 : 0.1;
      if (v) glass.color.setRGB(2.6, 1.6, 0.7); else glass.color.set('#5d5348');
      c(river.u.uDeep, v ? '#0d4a5c' : '#17858c');
      c(river.u.uMilk, v ? '#2c7f8e' : '#8fdccd');
      c(river.u.uFoam, v ? '#b8d4ec' : '#ffffff');
      c(river.u.uSky, v ? '#1c3c74' : '#cfeeea');
      c(river.u.uLamp, '#ff9a40');
      river.u.uLampK.value = v ? 1 : 0;
      falls.u.uLift.value.set(v ? '#3a4c6c' : '#101818');
      falls.u.uShade.value.set(v ? '#8fc4cc' : '#6fb4c0');
      haze.emissive.set(v ? '#101f3c' : '#5f8086');
      mist.set(v ? '#6f9cd0' : '#f2fffc', v ? '#24446c' : '#bfe0dc', v ? 0.16 : 0.24);
      spray.set(v ? '#9cc0ea' : '#ffffff', v ? '#4a6c98' : '#d8f0f0', v ? 0.24 : 0.42);
      birds.visible = flies.visible = !v;
      pools.visible = stars.visible = v;
      dropMat.color.set(v ? '#a8c4e8' : '#f4ffff');
      (scene.fog as FogExp2 | null)?.color.set(v ? NIGHT.fog : DAY.fog);
      lampsAt.length = 0;
      lampsAt.push(...all.filter((l) => v || l.day));
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [14, 8, -34],
  shadow: [64, 52],
  far: 420,
  farBlur: 0.45,
  start: 1.4,
  end: END,
  margin: (s) => 0.6 - 0.3 * smooth(S_DECK, S_DECK + 3, s),
  tunnel: { from: S_IN + 1, to: S_OUT - 5 },
  walled: { from: S_IN - 2, to: S_OUT + 1 },
  confine,
  lookUp: (s) => 1.1 * (1 - smooth(8, 16, s)) + 1 * smooth(S_OUT, S_OUT + 6, s) * (1 - smooth(S_DECK - 8, S_DECK, s)) + 0.5 * smooth(S_DECK, S_DECK + 4, s),
  lampColor: '#ffb060',
  bounce: '#ffb878',
  nightDust: '#ffd98a',
  dayLamps: 0.8,
  visitors: { shirts: [2, 5, 3, 6, 1], from: 3, span: 78, lat: 0.62 },
  beams: 0,
  build,
};
