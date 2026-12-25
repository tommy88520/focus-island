// 札幌・大通公園 → 拉麵橫丁（冬天）：雪地步道的正前方是電視塔 → 薄野的霓虹街 → 紅燈籠和暖簾的窄巷 → 盡頭的「味噌」拉麵店。
// 座位（跟 2D 同一組）：0～3 大通公園兩張長椅、4～5「味噌」的吧台、6～7「札幌」的吧台。
import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, NearestFilter, PlaneGeometry, SRGBColorSpace, SphereGeometry, Vector3,
  type Texture,
} from 'three';
import { lookColors, type AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { terrain } from '../build';
import type { Built, Kit, Mood, SeatSpot, World } from '../engine';
import { doorAt } from '../stall';
import { Geo } from '../geo';
import { clothTexture, kawaraTexture, paneTexture, plasterTexture, signTexture } from '../machiya';
import { noise, smooth } from '../path';
import { makePerson } from '../people';
import { Snow, dusted, footprints, iceMaterial, snowGround, snowMaterial, snowTexture, snowfall, steam, type Print, type SteamSpot } from '../snow';
import { barkTexture, cutout, paint, stoneTexture, woodTexture } from '../textures';
import {
  City, MANHOLES, MISO_GAP, PANEL, SAPPORO_BAR, STOOL, alley, catSitting, catTail, catWalking, cornCart, downtown, drawClock, facadeLitTexture, facadeTexture, menuTexture, neonTexture, park, parkBench, paving,
  redLanternTexture, tvTower, walkway, wetTexture, type Lit,
} from './sapporoBuild';
import { ALLEY_FROM, BENCHES, END, FRONT, LENGTH, PATH, SHELTERS, STREET_FROM, TOWER, frameAt, groundAt, halfWidth, nearest, toWorld } from './sapporoPath';

const DAY: Mood = { sun: '#ffeccb', sunI: 3.4, sky: '#b9d3ff', ground: '#c3d0e6', hemi: 1.7, fog: '#d3e3f5', fogD: 0.0027, top: '#4a90dc', horizon: '#dcebf8', exposure: 1.05, bloom: 0.35, fill: 0.35 };
const NIGHT: Mood = { sun: '#9ab6ff', sunI: 0.75, sky: '#5674c8', ground: '#2c3a6a', hemi: 1.15, fog: '#1b2958', fogD: 0.0052, top: '#0a1338', horizon: '#33457e', exposure: 1.08, bloom: 0.75, fill: 0.2 };
const SUN: [number, number, number] = [-0.7, 0.5, 0.45];

const TALL = [['ラーメン', '#a8281c', '#fff0d0'], ['味噌', '#f2e6c8', '#8a2016'], ['醤油', '#2a201a', '#f2d27a'], ['塩', '#f2e6c8', '#2a3f7a'], ['餃子', '#5a2a5a', '#fff0d8'], ['辛味噌', '#c8321e', '#ffe9b0'], ['バター', '#e8b830', '#4a2a14'], ['札幌', '#2a3f7a', '#fff4dc']] as const;
const WIDE = [['味噌', '#f2e6c8', '#8a2016'], ['札幌', '#f2e6c8', '#2a1a14'], ['醤油', '#2a201a', '#f2d27a'], ['塩', '#f2e6c8', '#2a3f7a'], ['餃子', '#f2e6c8', '#4a2450'], ['辛味噌', '#8a2016', '#ffe9b0'], ['バター', '#f0cf6a', '#4a2a14'], ['大通公園', '#8a6a4c', '#fff8e8']] as const;
const NOREN = [['味噌', '#2a3f7a', '#f4efe2'], ['札幌', '#9a2a20', '#f8eedc'], ['醤油', '#3a5a2a', '#f4efe2'], ['塩', '#f4efe2', '#2a3f7a'], ['餃子', '#5a2a5a', '#f8eedc'], ['辛味噌', '#c8321e', '#ffe9b0'], ['バター', '#d8a830', '#3a2010'], ['麺', '#23484a', '#f4efe2']] as const;
const FLAGS = [['ラーメン', '#c8321e', '#fff4dc'], ['味噌', '#2a3f7a', '#fff4dc'], ['餃子', '#5a2a5a', '#fff4dc'], ['バター', '#e8b830', '#4a2a14'], ['塩', '#f4efe2', '#2a3f7a'], ['とうきび', '#f0c03a', '#6a3410'], ['雪まつり', '#3a78c8', '#ffffff'], ['札幌', '#c8321e', '#fff4dc']] as const;

type Mat = MeshLambertMaterial | MeshPhongMaterial;
// 自己帶一點光（晚上的鐵塔、店裡、雪雕）：顏色乘上 rgb × value，high 是越高越暗的速度
function selfLit<T extends Mat>(m: T, value: { value: number }, rgb: string, fall = 0): T {
  const before = m.onBeforeCompile.bind(m);
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, gl) => {
    before(sh, gl);
    sh.uniforms.uSelf = value;
    sh.vertexShader = `varying float vSelfY;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vSelfY = transformed.y;');
    sh.fragmentShader = `varying float vSelfY;\nuniform float uSelf;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(${rgb}) * uSelf * exp(-max(0.0, vSelfY) * ${fall.toFixed(4)});`);
  };
  m.customProgramCacheKey = () => `self-${rgb}-${fall}-${key()}`;
  return m;
}
function spotTexture(): Texture {
  return cutout(paint(32, 32, (c) => {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) { const k = Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15.5); c.fillStyle = `rgba(255,255,255,${(k * k * (3 - 2 * k)).toFixed(3)})`; c.fillRect(x, y, 1, 1); }
  }, 1));
}

let dark = false;
const OFF = new Color(0, 0, 0);
const WARM = new Color('#ff9a54');

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, building, thin, lampsAt, solid, time, mobile } = kit;
  const r = seeded(4310);

  // ── 雪地 ──
  const terra = terrain(PATH, [-46, 50, 46, -96], mobile ? 0.8 : 0.66);
  {
    const p = terra.getAttribute('position');
    const n = terra.getAttribute('normal');
    const c = terra.getAttribute('color');
    const [low, high, tone] = [new Color('#c4d3ea'), new Color('#ffffff'), new Color()];
    for (let i = 0; i < p.count; i += 1) {
      // 凹下去的地方藍一點
      const k = 0.55 + (p.getY(i) - 0.15) * 0.9 + noise(p.getX(i) * 0.3, p.getZ(i) * 0.3) * 0.18 - (1 - n.getY(i)) * 1.2;
      tone.copy(low).lerp(high, Math.min(1, Math.max(0, k)));
      c.setXYZ(i, tone.r, tone.g, tone.b);
    }
    terra.setAttribute('uv', new Float32BufferAttribute(new Float32Array(p.count * 2), 2));
    terra.getAttribute('aPath').array.fill(0);
  }
  const glint = { value: 2.4 };
  const groundMat = snowGround(kit, glint);
  add(terra, groundMat, false);
  const walk = new Snow('#ffffff', '#c9d6eb');
  walkway(walk, r);
  add(walk.build(), groundMat, false);
  const floor = new Geo();
  paving(floor, r);
  const wet = keep(new MeshPhongMaterial({ map: keep(wetTexture()), vertexColors: true, shininess: 42, specular: new Color('#ffffff') }));
  add(floor.build(), wet, false);

  // ── 城 ──
  const t = new City(lampsAt);
  const bark = new Geo(0.5);
  park(t, bark, solid, r);
  const grill = cornCart(t, solid);
  downtown(t, r);
  const { folk, steam: hot } = alley(t, solid, r);

  // ── 座位 ──
  const seats: SeatSpot[] = [];
  BENCHES.forEach((b, k) => {
    t.at(b.x, 0, b.z, Math.PI);
    parkBench(t);
    [0.45, -0.45].forEach((dx, i) => {
      const v = t.world(dx, 0.49, -0.02);
      seats.push({ index: k * 2 + i, x: v.x, y: v.y, z: v.z, face: Math.PI, view: { yaw: k ? -0.15 : 0.15, dist: 4.7, up: 0.8, aim: 1.42 } });
    });
    solid.push({ x: b.x, z: b.z, r: 0.95 });
  });
  {
    const q = toWorld(LENGTH, 0);
    t.at(q.x, 0, q.z);
    [-MISO_GAP, MISO_GAP].forEach((dx, i) => { const v = t.world(dx, STOOL.y, STOOL.z); seats.push({ index: 4 + i, x: v.x, y: v.y, z: v.z, face: Math.PI, view: { yaw: i ? 0.42 : -0.42, dist: 3.6, up: 1.22, aim: 0.72 } }); });
    const p = toWorld(SAPPORO_BAR.s, FRONT);
    t.at(p.x, 0, p.z, -Math.PI / 2);
    [SAPPORO_BAR.gap, -SAPPORO_BAR.gap].forEach((dx, i) => { const v = t.world(dx, STOOL.y, STOOL.z); seats.push({ index: 6 + i, x: v.x, y: v.y, z: v.z, face: Math.PI / 2, view: { yaw: 0.6, dist: 3.9, up: 1.2, aim: 0.78 } }); });
  }

  // ── 材質 ──
  const wood = woodTexture();
  const sh = SHELTERS;
  add(t.wood.build(), dusted(building(wood), sh));
  add(t.plaster.build(), dusted(building(plasterTexture()), sh));
  add(t.stone.build(), dusted(building(stoneTexture()), sh));
  add(t.roof.build(), dusted(building(kawaraTexture()), sh));
  add(t.metal.build(), dusted(thin(keep(new MeshLambertMaterial({ vertexColors: true })), 'sp-metal'), sh));
  const inside = { value: 0.2 };
  add(t.room.build(), selfLit(building(wood), inside, '1.0, 0.66, 0.36'));
  const lit = facadeLitTexture();
  const facade = building(facadeTexture(), { emissive: new Color('#ffffff'), emissiveMap: keep(lit) });
  add(t.facade.build(), facade);
  const glass = keep(new MeshBasicMaterial({ map: keep(paneTexture()) }));
  add(t.glass.build(), glass, false, false);
  const inner = keep(new MeshBasicMaterial({ map: glass.map }));
  if (!t.inner.empty) add(t.inner.build(), inner, false, false);
  const signs = signTexture(TALL, WIDE);
  const signMat = lambert(signs, { emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  const menus = menuTexture();
  const menuMat = lambert(menus, { emissive: new Color('#ffd9a8'), emissiveMap: menus });
  add(t.menu.build(), menuMat, false);
  add(t.paper.build(), dusted(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), sh, 0));
  add(bark.build(), thin(lambert(barkTexture()), 'sp-bark'));
  const snowMat = snowMaterial(kit, glint);
  add(t.snow.build(), snowMat);
  const carved = { value: 0 };
  add(t.carve.build(), selfLit(snowMaterial(kit, glint), carved, '0.35, 0.5, 1.0'));
  const ice = iceMaterial(kit);
  add(t.ice.build(), ice, false, false);
  add(t.lampG.build(), kit.lampMat, false, false);
  // 被風吹的布、輕輕晃的燈籠
  const wave = (m: MeshLambertMaterial, code: string, head: string) => {
    m.onBeforeCompile = (p) => {
      p.uniforms.uTime = time;
      p.vertexShader = `uniform float uTime;${head}\n${p.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`);
    };
    m.customProgramCacheKey = () => code;
  };
  const clothMap = clothTexture(NOREN, FLAGS);
  const cloth = lambert(clothMap, { side: DoubleSide, emissive: new Color('#ffb070'), emissiveMap: clothMap });
  wave(cloth, 'float gust = 0.55 + 0.45 * sin(uTime * 0.4 + position.z * 0.15); transformed += normal * (0.4 + sin(uTime * 1.9 + position.x * 1.5 + position.z * 1.2 + position.y * 1.6) * 0.75 + sin(uTime * 3.7 + position.x * 3.1 + position.z * 2.7) * 0.3) * aSway * gust * 0.1;', 'attribute float aSway;');
  const clothG = t.cloth.build();
  clothG.setAttribute('aSway', new Float32BufferAttribute(t.sway, 1));
  add(clothG, cloth, false).frustumCulled = false;
  const lanternMap = redLanternTexture();
  const lantern = lambert(lanternMap, { emissive: new Color('#ffc07a'), emissiveMap: lanternMap });
  wave(lantern, 'transformed.x += sin(uTime * 1.3 + position.z * 1.1 + position.x * .4) * .014; transformed.z += cos(uTime * 1.1 + position.x * 1.3 + position.z) * .012;', '');
  add(t.lantern.build(), lantern, false);
  // 霓虹：有幾塊會閃、偶爾接觸不良
  const neon = keep(new MeshBasicMaterial({ map: keep(neonTexture()), vertexColors: true }));
  neon.onBeforeCompile = (p) => {
    p.uniforms.uTime = time;
    p.vertexShader = `attribute float aBlink;\nvarying float vOn;\nuniform float uTime;\n${p.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float beat = fract(uTime * 0.31 + aBlink);
      vOn = aBlink > 0.0 ? (beat < 0.12 || (beat > 0.2 && beat < 0.24) ? 0.22 : 1.0) : 0.95 + 0.05 * sin(uTime * 9.0 + position.x);`);
    p.fragmentShader = `varying float vOn;\n${p.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vOn;');
  };
  neon.customProgramCacheKey = () => 'sp-neon';
  const neonG = t.neon.build();
  neonG.setAttribute('aBlink', new Float32BufferAttribute(t.blink, 1));
  add(neonG, neon, false, false);
  // 樹上的小燈：一顆一顆慢慢明暗
  const bulb = keep(new MeshBasicMaterial({ vertexColors: true }));
  const bulbOn = { value: 1 };
  bulb.onBeforeCompile = (p) => {
    p.uniforms.uTime = time;
    p.uniforms.uBulb = bulbOn;
    p.vertexShader = `varying float vTw;\nuniform float uTime;\n${p.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 tc = floor(position * 5.0); vTw = 0.72 + 0.28 * sin(uTime * 1.6 + dot(tc, vec3(1.7, 2.3, 3.1)));');
    p.fragmentShader = `varying float vTw;\nuniform float uBulb;\n${p.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vTw * uBulb;');
  };
  bulb.customProgramCacheKey = () => 'sp-bulb';

  // ── 電視塔：自己一組網格，晚上整座亮起來 ──
  const tw = new City([]);
  tvTower(tw);
  const towerLit = { value: 0 };
  const tl = <T extends Mat>(m: T) => selfLit(m, towerLit, '1.0, 0.62, 0.42', 0.012);
  add(tw.metal.build(), tl(dusted(lambert(plasterTexture()))));
  add(tw.plaster.build(), tl(dusted(lambert(plasterTexture()))));
  add(tw.stone.build(), dusted(lambert(stoneTexture())));
  add(tw.snow.build(), snowMat);
  add(tw.glass.build(), glass, false, false);
  add(tw.bulb.build(), bulb, false, false);
  add(t.bulb.build(), bulb, false, false);
  // 數字時鐘：玩家現在的時間，冒號一秒一秒閃
  const face = document.createElement('canvas');
  face.width = 118;
  face.height = 40;
  const pen = face.getContext('2d');
  const clockTex = keep(new CanvasTexture(face));
  clockTex.colorSpace = SRGBColorSpace;
  clockTex.magFilter = NearestFilter;
  const clockMat = keep(new MeshBasicMaterial({ map: clockTex, fog: false }));
  let shown = -1;
  const tick = () => {
    const now = new Date();
    if (!pen || now.getSeconds() === shown) return;
    shown = now.getSeconds();
    drawClock(pen, now);
    clockTex.needsUpdate = true;
  };
  tick();
  for (const [x, z, ry, w] of [[0, 2.63, 0, PANEL.w], [5.08, 0, Math.PI / 2, 4.7], [-5.08, 0, -Math.PI / 2, 4.7]] as const) {
    const m = new Mesh(keep(new PlaneGeometry(w, (w / PANEL.w) * PANEL.h)), clockMat);
    m.position.set(TOWER.x + x, PANEL.y - 0.1, TOWER.z + z);
    m.rotation.y = ry;
    scene.add(m);
  }

  // ── 雪山 ──
  const land = new Snow();
  for (const [x, z, w, h, k, ry, seed] of [[-122, -160, 88, 78, 1.3, 0.3, 5], [-54, -226, 76, 56, 1.6, 0, 6], [-206, -70, 90, 74, 1.4, 1.2, 7], [-190, 70, 90, 60, 1.6, 1.6, 8], [66, -240, 80, 40, 1.9, 0, 9], [190, -130, 80, 52, 1.7, -0.9, 10], [205, 40, 80, 50, 1.8, 1.5, 11], [20, 210, 90, 48, 2, 0, 12]] as const) land.peak(x, z, -5, w, h, k, ry, seed);
  // 遠處的雪原
  const plain = new Geo(0.02);
  plain.at(0, 0, 0);
  plain.box(0, -0.75, -20, 620, 0.6, 620, { color: '#e4edf9', noBottom: true });
  const landMat = lambert(snowTexture());
  add(land.build(), landMat, false, false);
  add(plain.build(), landMat, false, false);

  // ── 地上的光暈：順著雪地的起伏鋪 ──
  const pools = new Geo();
  const top = (x: number, z: number) => { const n = nearest(x, z); return Math.max(groundAt(x, z, n), n.dist < halfWidth(n.s) + 0.4 ? 0.02 : -0.1) + 0.045; };
  for (const q of t.spots) {
    const N = q.r > 1.5 && nearest(q.x, q.z).s < STREET_FROM ? 7 : 1;
    const hs: number[] = [];
    const P = (i: number, j: number): [number, number, number] => {
      const [x, z] = [q.x + ((i / N) * 2 - 1) * q.r, q.z + (1 - (j / N) * 2) * q.r];
      return [x, (hs[j * (N + 1) + i] ??= N === 1 ? top(q.x, q.z) : top(x, z)), z];
    };
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) pools.quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [[i / N, j / N], [(i + 1) / N, j / N], [(i + 1) / N, (j + 1) / N], [i / N, (j + 1) / N]], [q.c], [1], [0, 1, 0], true);
  }
  const pool = add(pools.build(), keep(new MeshBasicMaterial({ map: keep(spotTexture()), vertexColors: true, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false })), false, false);

  // ── 師傅和客人 ──
  const people = folk.map((f) => {
    const chef = f.kind === 'chef';
    const look: AvatarColors = chef ? { ...lookColors(Math.floor(f.seed) % 3, 1), shirt: '#f4f1ea', shirtShade: '#31508a' } : lookColors(Math.floor(f.seed * 3) % 5, Math.floor(f.seed * 5) % 6, { body: Math.floor(f.seed) % 2, acc: 3 });
    const person = makePerson(look, f.seed);
    if (chef) {
      // 白色的帽子
      const cap = new Mesh(keep(new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.53)), keep(new MeshLambertMaterial({ color: '#f2f4f8' })));
      cap.scale.set(0.332, 0.26, 0.322);
      cap.position.set(0, 1.12, -0.004);
      person.group.add(cap);
    }
    scene.add(person.group);
    keep(person);
    return { ...f, person };
  });
  // 攤車的老闆
  {
    const q = new Vector3(grill[0], 0, grill[2]);
    const person = makePerson({ ...lookColors(1, 3), shirt: '#e8b830', shirtShade: '#b07a1a', acc: 2 }, 8);
    scene.add(person.group);
    keep(person);
    const away = new Vector3(-Math.sin(1.15), 0, -Math.cos(1.15));
    q.addScaledVector(away, 0.86);
    people.push({ x: q.x, y: -0.02, z: q.z, face: 1.15, kind: 'chef', seed: 8, person });
  }

  // ── 貓 ──
  const coat = building(null);
  const cats = new Geo();
  const sitCat = (s: number, lat: number, ry: number, c: readonly [string, string, string]) => { const q = toWorld(s, lat); cats.at(q.x, 0.01, q.z, ry); catSitting(cats, c); };
  sitCat(ALLEY_FROM + 2.2, 1.28, -0.5, ['#f6f1e8', '#3a3430', '#ffffff']);
  add(cats.build(), coat);
  const mesh = (draw: (g: Geo) => void) => { const g = new Geo(); draw(g); const m = new Mesh(keep(g.build()), coat); m.castShadow = false; m.receiveShadow = true; return m; };
  const ORANGE = ['#e8a04a', '#c97a2c', '#fff2dc'] as const;
  const stray = new Group();
  const walking = new Group();
  const resting = new Group();
  walking.add(mesh((g) => catWalking(g, ORANGE)));
  resting.add(mesh((g) => catSitting(g, ORANGE)));
  const legs = [[-0.045, 0.15], [0.045, 0.15], [-0.045, -0.15], [0.045, -0.15]].map(([x, z]) => {
    const m = mesh((g) => g.box(0, -0.09, 0, 0.044, 0.18, 0.05, { color: '#fff2dc' }));
    m.position.set(x ?? 0, 0.18, z ?? 0);
    walking.add(m);
    return m;
  });
  const tails = [walking, resting].map((g, i) => {
    const m = mesh((q) => catTail(q, ORANGE[0], ORANGE[1]));
    m.position.set(0, i ? 0.01 : 0.22, i ? -0.17 : -0.22);
    g.add(m);
    return m;
  });
  stray.add(walking, resting);
  scene.add(stray);
  // 在兩間店中間來回走，走到了就坐一下
  const [CAT_A, CAT_B, CAT_LAT] = [90.4, 98.6, -1.12];
  const moveCat = (now: number) => {
    const u = now % 52;
    const go = u < 17 || (u >= 26 && u < 43);
    const k = u < 17 ? u / 17 : u < 26 ? 1 : u < 43 ? 1 - (u - 26) / 17 : 0;
    const s = CAT_A + (CAT_B - CAT_A) * k;
    const q = toWorld(s, CAT_LAT + Math.sin(k * 9) * 0.12);
    const f = frameAt(s);
    const dir = u < 26 ? 1 : -1;
    stray.position.set(q.x, 0.008, q.z);
    stray.rotation.y = go ? Math.atan2(f.tx * dir, f.tz * dir) : Math.PI / 2 - 0.4;
    walking.visible = go;
    resting.visible = !go;
    legs.forEach((m, i) => { m.rotation.x = Math.sin(now * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5; });
    tails[0]!.rotation.set(0.9, Math.sin(now * 2) * 0.3, 0);
    tails[1]!.rotation.y = Math.sin(now * 1.3) * 0.5;
  };

  // ── 雪花、腳印、熱氣 ──
  const flakes = snowfall(kit, { count: mobile ? 700 : 1500, shelters: SHELTERS, size: 0.042 });
  const old: Print[] = [];
  for (const [lat, a, b, way] of [[-0.9, -3, 44, 1], [1.2, 4, 46, -1], [0.35, 16, 46, 1]] as const) for (let s = a, i = 0; s < b; s += 0.44, i += 1) {
    const off = lat + Math.sin(s * 0.21 + lat) * 0.4 + (i % 2 ? 0.085 : -0.085);
    const q = toWorld(s, off);
    const f = frameAt(s);
    old.push({ x: q.x, z: q.z, heading: Math.atan2(f.tx * way, -f.tz * way) + (r() - 0.5) * 0.24 });
  }
  const prints = footprints(kit, { old, ground: (x, z) => (nearest(x, z).s < STREET_FROM - 0.3 ? 0.016 : null) });
  const spots: SteamSpot[] = hot.map(([x, y, z]) => ({ x, y, z, size: y > 1.2 ? 0.42 : 0.2, rise: y > 1.2 ? 0.95 : 0.5, spread: y > 1.2 ? 0.13 : 0.05 }));
  spots.push({ x: grill[0], y: grill[1], z: grill[2], size: 0.36, rise: 1.0 });
  for (const m of MANHOLES) spots.push({ x: m.x, y: 0.05, z: m.z, size: 0.8, rise: 1.9, spread: 0.32 });
  // 屋頂、牆邊的排氣口
  for (const [s, lat] of [[88.6, 2.1], [93.4, -2.1], [98.8, 2.1], [104.2, -2.1]] as const) { const q = toWorld(s, lat); spots.push({ x: q.x, y: 3.1, z: q.z, size: 0.7, rise: 1.9, spread: 0.3 }); }
  const mist = steam(kit, spots, mobile ? 5 : 7);

  return {
    shops: [{ shop: 1, x: grill[0] + 0.6, z: grill[2] + 0.4, r: 3.4, up: 3, badge: { x: grill[0], z: grill[2] } }, doorAt(PATH, 0, LENGTH - 1.6, 1, { stand: 0, r: 2.4, out: 0, up: 2.6 })],
    seats,
    setNight(v) {
      dark = v;
      inside.value = v ? 0.5 : 0.3;
      carved.value = v ? 0.28 : 0;
      towerLit.value = v ? 0.6 : 0;
      bulbOn.value = v ? 2.6 : 0.95;
      facade.emissiveIntensity = v ? 0.85 : 0;
      if (v) glass.color.setRGB(1.35, 0.92, 0.52); else glass.color.set('#c9b896');
      if (v) inner.color.setRGB(1.3, 0.88, 0.5); else inner.color.set('#6a5c4a');
      signMat.emissiveIntensity = v ? 0.36 : 0.1;
      menuMat.emissiveIntensity = v ? 0.24 : 0.12;
      cloth.emissiveIntensity = v ? 0.26 : 0.06;
      lantern.emissiveIntensity = v ? 0.95 : 0.4;
      if (v) neon.color.setRGB(2.5, 2.5, 2.5); else neon.color.setRGB(0.95, 0.95, 0.95);
      if (v) clockMat.color.setRGB(2.3, 2.1, 1.6); else clockMat.color.setRGB(1.05, 1.02, 0.95);
      ice.emissiveIntensity = v ? 0.42 : 0.1;
      wet.specular.set(v ? '#8a6a5a' : '#59616e');
      pool.visible = v;
      glint.value = v ? 1.4 : 2.6;
      prints.color.set(v ? '#5a6aa0' : '#ffffff');
      mist.material.color.set(v ? '#ffe6cc' : '#ffffff');
      mist.material.opacity = v ? 0.3 : 0.4;
    },
    update(now, me, camera, night) {
      tick();
      const deep = smooth(ALLEY_FROM - 6, ALLEY_FROM + 4, me.s);
      // 晚上：公園是冷冷的藍白，巷子裡被燈籠照成暖色
      flakes.color.setRGB(...(night ? [0.62 + 0.55 * deep, 0.72 + 0.02 * deep, 1.0 - 0.52 * deep] as const : [1.0, 1.02, 1.06] as const));
      flakes.set({ amount: (night ? 1 : 0.62) * (1 - 0.35 * deep), alpha: night ? 0.95 : 0.9 });
      prints.update(now, me);
      mist.update(now, me, camera);
      moveCat(now);
      for (const p of people) {
        const near = Math.hypot(p.x - me.x, p.z - me.z) < 26;
        p.person.group.visible = near;
        if (!near) continue;
        const busy = p.kind === 'chef' ? Math.sin(now * 0.35 + p.seed) * 0.24 : 0;
        p.person.update(p.x + Math.cos(p.face) * busy, p.y, p.z - Math.sin(p.face) * busy, Math.PI - p.face + busy * 0.8, p.kind === 'chef' && Math.abs(Math.cos(now * 0.35 + p.seed)) > 0.5, now * 0.45, now, 1 / 60, p.kind === 'guest');
      }
    },
  };
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [6, 6, -24],
  shadow: [62, 44],
  far: 430,
  farBlur: 0.22,
  sitRange: 3.4,
  start: 1.4,
  end: END,
  margin: (s) => (s > ALLEY_FROM - 3 ? 0.6 : 0.55),
  stepY: () => 0,
  tunnel: { from: ALLEY_FROM, to: LENGTH },
  walled: { from: STREET_FROM + 5, to: LENGTH + 12 },
  // 公園：鏡頭放低、抬頭看整座塔；走近了再抬高一點
  lookUp: (s) => (1.05 + 0.4 * smooth(10, 34, s)) * (1 - smooth(38, 48, s)) + 0.75 * smooth(50, 56, s) * (1 - smooth(76, 84, s)) + 0.3 * smooth(80, 88, s),
  lampColor: '#ffa45c',
  bounce: '#ffc894',
  dayDust: '#ffffff',
  nightDust: '#dfe8ff',
  dayLamps: 0.55,
  lampTint: (l) => (!dark && !(l as Lit).day ? OFF : (l as Lit).c ?? WARM),
  // 巷子裡鏡頭留在屋簷中間、不穿過盡頭的吧台
  confine: (camera) => {
    const n = nearest(camera.x, camera.z);
    if (n.s < ALLEY_FROM + 0.5) return;
    const s = Math.min(LENGTH - 0.75, n.s);
    const room = Math.max(1.3, 2.4 - (n.s - ALLEY_FROM) * 0.5);
    const q = toWorld(s, Math.max(-room, Math.min(room, n.lat)));
    camera.x = q.x;
    camera.z = q.z;
  },
  visitors: { shirts: [2, 5, 3, 6], from: 2, span: 62, lat: 1.35 },
  beams: 0,
  build,
};
