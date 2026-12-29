// 雲頂試煉塔：從大門走進天穹擂台（星圖圓頂、下沉式觀眾席、四角火盆的光柱、台上兩個人在比劃）→ 沿著塔身往上繞的石階 → 頂樓露台（風旗、登頂碑、看夕陽的長椅）。
// 西邊掛著玻璃電梯：往下穿進雲裡，在一樓停一下，再從雲裡升上來。3D 裡不判定過關。
// 座位（跟 2D 同一組編號）：露台長椅 0–1、2–3，擂台觀眾席 4–7。2F 的 8–11 不放（坐下會跳過關卡）。
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, ShaderMaterial, Vector3,
  type Material, type PerspectiveCamera, type WebGLProgramParametersWithUniforms,
} from 'three';
import { lookColors, type AvatarColors } from 'src/pages/index/pixel/pixelArt';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import { airUniforms, cloudSea, dawnSky, mistBanks, setAir, sunGlow, type AirColors, type Bank } from '../clouds';
import type { Built, Kit, Mood, Ride, SeatSpot, World } from '../engine';
import { Geo } from '../geo';
import { smooth } from '../path';
import { makePerson } from '../people';
import { stalls } from '../stall';
import { barkTexture, cedarTexture, woodTexture } from '../textures';
import {
  BENCHES, BRAZIERS, DIAL, GOLD, GONG, INDIGO, Parts, RED, RIDER, STAND_B, STAND_R, TEAL, bannerTexture, brickTexture, compassTexture, crowd, domeTexture, flowerTexture, hall, liftCar, liftMatrix, peaks, sandTexture, shaft, shingleTexture, signTexture, slabTexture, spectator, stageTexture,
  terrace, tower, type Fire,
} from './skytowerBuild';
import { AT, BENCH_B, CLOUD_Y, HALL, LENGTH, LIFT, LIFT_AT, PATH, PORCH, RING, STAGE_Y, SUN_B, TOP, UP, polar, stepY, vaultAt } from './skytowerPath';

const D = Math.PI / 180;
const toward = (b: number, up: number): [number, number, number] => [Math.sin(b * D) * Math.cos(up * D), Math.sin(up * D), -Math.cos(b * D) * Math.cos(up * D)];
const DAY: Mood = { sun: '#ffc08a', sunI: 3.3, sky: '#e6cfe6', ground: '#b096a4', hemi: 1.75, fog: '#dcb4c4', fogD: 0.0028, top: '#7a86cc', horizon: '#ffc79a', exposure: 0.92, bloom: 0.45, fill: 0.6 };
const NIGHT: Mood = { sun: '#a4b8ff', sunI: 1.3, sky: '#6478c8', ground: '#4c4680', hemi: 1.45, fog: '#2c356e', fogD: 0.0028, top: '#0a1036', horizon: '#4a4a8c', exposure: 1.1, bloom: 0.8, fill: 0.28 };
const AIR_DAY: AirColors = { top: '#7484cc', mid: '#d4a2c4', hor: '#ffbe84', away: '#c9b4dc', glow: '#ffa552', streak: '#ffd9cc', disk: [4, 3, 1.7], size: 0.05, at: toward(SUN_B, 7), lit: '#ffe4d6', shade: '#b294c8', deep: '#8672b4', rim: '#ffc890', stars: 0 };
const AIR_NIGHT: AirColors = { top: '#0a1036', mid: '#1c2662', hor: '#51509a', away: '#262e62', glow: '#9ab0ff', streak: '#4a5a9c', disk: [2.4, 2.4, 2.4], size: 0.045, at: toward(-40, 15), lit: '#9fb0e8', shade: '#414d92', deep: '#202a66', rim: '#a8b8f0', stars: 1 };
const SUN = toward(SUN_B, 27);

// ── 電梯的時刻表（秒）：頂樓停、往下、一樓停、往上 ──
const STOP = 9;
const DOWN = 13;
const REST = 4;
const UPWARD = 14;
const CYCLE = STOP + DOWN + REST + UPWARD;
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
function liftAt(t: number): { y: number; dir: number } {
  const p = ((t % CYCLE) + CYCLE) % CYCLE;
  const span = LIFT.top - LIFT.base;
  if (p < STOP) return { y: LIFT.top, dir: 0 };
  if (p < STOP + DOWN) return { y: LIFT.top - span * ease((p - STOP) / DOWN), dir: -1 };
  if (p < STOP + DOWN + REST) return { y: LIFT.base, dir: 0 };
  return { y: LIFT.base + span * ease((p - STOP - DOWN - REST) / UPWARD), dir: 1 };
}
// 擂台上的套路（跟 2D 同一個算法）：a 白衣、b 紅衣，x 是離中間幾公尺、y 跳多高
function bout(s: number) {
  const p = (s % 3.6) / 3.6;
  const hit = p >= 0.36 && p < 0.44 ? (p - 0.36) / 0.08 : p >= 0.76 && p < 0.84 ? (p - 0.76) / 0.08 : -1;
  const q = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
  let [ax, bx, ay, by, goA, goB] = [-22, 22, 0, 0, false, false];
  if (p < 0.22) { ay = Math.abs(Math.sin(p * 40)) * 1.5; by = Math.abs(Math.sin(p * 40 + 1)) * 1.5; } else if (p < 0.36) { ax = -22 + 15 * q((p - 0.22) / 0.14); goA = true; } else if (p < 0.46) { ax = -7; bx = 22 + 5 * Math.sin(((p - 0.36) / 0.1) * Math.PI); } else if (p < 0.6) { ax = -7 - 15 * q((p - 0.46) / 0.14); goA = true; } else if (p < 0.68) ay = Math.abs(Math.sin(p * 40)) * 1.5;
  else if (p < 0.88) { const u = (p - 0.68) / 0.2; bx = 22 - 14 * Math.sin(u * Math.PI); by = Math.sin(u * Math.PI) * 11; ax = -22 - (u > 0.4 && u < 0.8 ? 3 * Math.sin(((u - 0.4) / 0.4) * Math.PI) : 0); goB = true; } else by = Math.abs(Math.sin(p * 40)) * 1.5;
  const K = 0.06;
  return { ax: ax * K, bx: bx * K, ay: ay * K, by: by * K, goA, goB, hit };
}

// 一片片朝著鏡頭（只繞直的軸轉）的東西：火、光柱。x、y、z 是底的中心
function uprights(list: readonly Fire[]): BufferGeometry {
  const g = new BufferGeometry();
  const [at, size, corner, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  list.forEach((f, i) => {
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { at.push(f.x, f.y, f.z); size.push(f.w, f.h, f.p); corner.push(u, v); }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  g.setAttribute('position', new Float32BufferAttribute(at, 3));
  g.setAttribute('aSize', new Float32BufferAttribute(size, 3));
  g.setAttribute('uv', new Float32BufferAttribute(corner, 2));
  g.setIndex(idx);
  return g;
}
const UPRIGHT = `attribute vec3 aSize; varying vec2 vUv; varying float vP, vD;
  void main(){ vec3 to = cameraPosition - position; vec3 side = normalize(vec3(to.z, 0., -to.x)); vUv = uv; vP = aSize.z;
    vec3 w = position + side * (uv.x - .5) * aSize.x + vec3(0., uv.y * aSize.y, 0.) + normalize(vec3(to.x, 0., to.z)) * .06; vD = distance(cameraPosition, w);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }`;

function build(kit: Kit): Built {
  const { scene, keep, add, lambert, thin, leafy, lampsAt, solid, time, mobile } = kit;
  const r = seeded(8437);
  const t = new Parts();
  const fires: Fire[] = [];
  const dummy = new Object3D();
  hall(t, r, lampsAt, fires);
  tower(t, r, lampsAt, fires);
  terrace(t, r, lampsAt, solid);
  shaft(t, lampsAt);

  // ═══ 材質 ═══
  // 塔身：雲海以下慢慢變成雲的顏色；鏡頭到雲下面的時候（below）改成暗一點的紫
  const below = { value: 0 };
  const cloudTint = { value: new Color() };
  const under = { value: new Color() };
  // 側面、高空視角只把牆和柱子變透明，地板、觀眾席的踏面留著（不然腳下會破一個洞）
  const floors = (sh: WebGLProgramParametersWithUniforms) => {
    sh.vertexShader = `varying float vUpN;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vUpN = 0.;\n#else\n vUpN = normal.y;\n#endif');
    sh.fragmentShader = `varying float vUpN;\n${sh.fragmentShader}`.replace('if (uHole.z > 0.0 &&', 'if (vUpN < 0.7 && uHole.z > 0.0 &&');
  };
  const misty = (sh: WebGLProgramParametersWithUniforms) => {
    floors(sh);
    Object.assign(sh.uniforms, { uBelow: below, uCloud: cloudTint, uUnder: under });
    sh.vertexShader = `varying vec3 vAtW;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAtW = position;');
    sh.fragmentShader = `uniform float uBelow; uniform vec3 uCloud, uUnder; varying vec3 vAtW;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      outgoingLight = mix(outgoingLight, outgoingLight * uUnder, smoothstep(-6., -15., vAtW.y) * uBelow);
      outgoingLight = mix(outgoingLight, uCloud, smoothstep(-5.5, -14., vAtW.y) * (1. - uBelow) * .92);
      #include <opaque_fragment>`);
  };
  // 擂台裡面：天光只從窗戶和圓洞進來，火盆的暖光自己算
  const room = { amb: { value: 0.6 }, warm: { value: 1 }, day: { value: 1 }, sky: { value: new Color() } };
  const glows = BRAZIERS.map(([x, y, z]) => `vec3(${x.toFixed(2)}, ${(y + 1.9).toFixed(2)}, ${z.toFixed(2)})`);
  const torches = fires.filter((f) => f.w < 0.5 && Math.hypot(f.x, f.z) < HALL.r + 8 && f.z > -14).map((f) => `vec3(${f.x.toFixed(2)}, ${(f.y + 0.3).toFixed(2)}, ${f.z.toFixed(2)})`);
  const inside = (sh: WebGLProgramParametersWithUniforms) => {
    floors(sh);
    Object.assign(sh.uniforms, { uAmb: room.amb, uWarm: room.warm, uDay: room.day, uSky: room.sky, uT: time });
    sh.vertexShader = `varying vec3 vIn;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vIn = (instanceMatrix * vec4(position, 1.)).xyz;
      #else
        vIn = position;
      #endif`);
    sh.fragmentShader = `uniform float uAmb, uWarm, uDay, uT; uniform vec3 uSky; varying vec3 vIn;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      { float f = 0., g = 0., d;
        ${glows.map((v, i) => `d = dot(vIn - ${v}, vIn - ${v}); f += (.94 + .06 * sin(uT * ${7 + i}. + ${i}.)) / (1. + d * .16);`).join('\n        ')}
        ${torches.map((v) => `d = dot(vIn - ${v}, vIn - ${v}); g += 1. / (1. + d * 1.5);`).join('\n        ')}
        float q = length(vIn.xz);
        float sky = smoothstep(6., 15., q) * .5 * (1. - smoothstep(5., 7., vIn.y)) + exp(-q * q * .05) * .5;
        outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * uAmb + totalEmissiveRadiance + diffuseColor.rgb * (vec3(1., .6, .28) * (f + g * .5) * uWarm + uSky * sky * uDay); }
      #include <opaque_fragment>`);
  };
  const brick = keep(brickTexture());
  const slab = keep(slabTexture());
  const wood = keep(woodTexture());
  const plainMat = () => keep(new MeshLambertMaterial({ vertexColors: true }));
  const out = (m: MeshLambertMaterial, key = 'st-out') => thin(m, key, misty);
  const inn = (m: MeshLambertMaterial, key = 'st-in') => thin(m, key, inside);
  add(t.brick.build(), out(lambert(brick)));
  add(t.brickIn.build(), inn(lambert(brick)));
  add(t.slab.build(), out(lambert(slab)));
  add(t.slabIn.build(), inn(lambert(slab)));
  add(t.plain.build(), out(plainMat(), 'st-out0'));
  add(t.plainIn.build(), inn(plainMat(), 'st-in0'));
  add(t.round.build(), out(plainMat(), 'st-out0'));
  add(t.roundIn.build(), inn(plainMat(), 'st-in0'));
  add(t.wood.build(), out(lambert(wood)));
  add(t.woodIn.build(), inn(lambert(wood)));
  add(t.tile.build(), out(lambert(shingleTexture())));
  add(t.sand.build(), inn(lambert(sandTexture())));
  const starMap = domeTexture();
  const vaultMat = inn(lambert(starMap, { emissive: new Color('#ffffff'), emissiveMap: starMap }));
  add(t.vault.build(), vaultMat);
  add(t.stage.build(), inn(lambert(stageTexture(), { alphaTest: 0.5 })));
  add(t.compass.build(), lambert(compassTexture(), { alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false);
  add(t.lamp.build(), kit.lampMat, false, false);
  // 窗：白天是暗的玻璃映著天色，晚上從裡面亮
  const panes = keep(new MeshBasicMaterial({ vertexColors: true }));
  add(t.glow.build(), panes, false, false);
  const signs = keep(signTexture());
  const signMat = lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs });
  add(t.sign.build(), signMat, false);
  const signIn = inn(lambert(signs, { alphaTest: 0.5, emissive: new Color('#ffffff'), emissiveMap: signs }), 'st-insign');
  add(t.signIn.build(), signIn, false);
  add(t.leaf.build(), leafy(cedarTexture(), 0.028));
  add(t.bark.build(), thin(lambert(barkTexture()), 'st-bark'));
  add(t.flower.build(), leafy(flowerTexture(), 0.027), false);
  // 垂幕：下面那頭輕輕擺
  const hang = (sh: WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uWave = time;
    sh.vertexShader = `uniform float uWave;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k = 1. - uv.y; transformed += normal * k * k * (.1 + .1 * sin(uWave * 1.3 + position.x * 2. + position.z + uv.y * 3.)); }');
  };
  const cloth = keep(bannerTexture());
  add(t.cloth.build(), thin(lambert(cloth, { alphaTest: 0.5, side: DoubleSide }), 'st-cloth', (sh) => { hang(sh); misty(sh); }));
  add(t.clothIn.build(), thin(lambert(cloth, { alphaTest: 0.5, side: DoubleSide }), 'st-cloth-in', (sh) => { hang(sh); inside(sh); }));
  // 風旗：一路往東飄
  add(t.flag.build(), thin(keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })), 'st-flag', (sh) => {
    sh.uniforms.uWave = time;
    sh.vertexShader = `uniform float uWave;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = uWave * 4.2 - uv.x * 8.; transformed.z += sin(ph + position.z) * .34 * uv.x; transformed.y += sin(ph + 1.) * .12 * uv.x - uv.x * .22; }`);
  }), false).userData.ghost = true;
  const glassMat = keep(new MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.12, depthWrite: false, side: DoubleSide }));
  add(t.glass.build(), glassMat, false, false).renderOrder = 4;

  // ═══ 火、光柱、擂台上的光圈 ═══
  const fireMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: { uTime: time, uK: { value: 1 } },
    vertexShader: UPRIGHT,
    fragmentShader: `${NOISE} uniform float uTime, uK; varying vec2 vUv; varying float vP, vD;
      void main(){
        vec2 p = floor(vUv * vec2(18., 26.)) / vec2(18., 26.);
        float x = (p.x - .47) * 2.; float y = p.y;
        x += (vn(vec2(vP, y * 3. - uTime * 3.4)) - .5) * .9 * y;
        float w = .8 * pow(max(0., 1. - y), .75) * (.35 + .65 * smoothstep(0., .22, y));
        float body = 1. - abs(x) / max(w, .001);
        body -= (vn(vec2(x * 3. + vP, y * 5. - uTime * 5.)) - .3) * .85 * y;
        if (body < 0.) discard;
        vec3 c = body > .62 && y < .55 ? vec3(2.6, 2.1, 1.05) : body > .3 ? vec3(2.4, 1.25, .28) : vec3(1.9, .5, .12);
        gl_FragColor = vec4(c * uK, smoothstep(.5, 1.1, vD)); }`,
  }));
  const flames = new Mesh(keep(uprights(fires)), fireMat);
  flames.frustumCulled = false;
  flames.renderOrder = 2;
  scene.add(flames);
  // 火盆上的光柱、從圓洞照到擂台上的天光
  const pillarMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime: time, uFire: { value: 0.3 }, uSkyC: { value: new Color() } },
    vertexShader: UPRIGHT,
    fragmentShader: `uniform float uTime, uFire; uniform vec3 uSkyC; varying vec2 vUv; varying float vP, vD;
      void main(){
        float x = abs(vUv.x * 2. - 1.); float a = pow(max(0., 1. - x), 1.8) * smoothstep(0., .08, vUv.y) * smoothstep(1.4, 5., vD);
        vec3 c = vP > 50. ? uSkyC * smoothstep(1.02, .75, vUv.y) * (.9 + .1 * sin(uTime * .4)) : vec3(1., .72, .36) * uFire * (1. - vUv.y * .85) * (.8 + .2 * sin(uTime * 1.7 + vP * 1.4)) * (.85 + .15 * sin(vUv.x * 40. + uTime));
        gl_FragColor = vec4(c * a, 1.); }`,
  }));
  const pillars = new Mesh(keep(uprights([...BRAZIERS.map(([x, y, z], i): Fire => ({ x, y: y + 1.5, z, w: 1.25, h: 9.4, p: i })), { x: 0, y: STAGE_Y, z: 0, w: 5.4, h: vaultAt(0) - STAGE_Y, p: 99 }])), pillarMat);
  pillars.frustumCulled = false;
  pillars.renderOrder = 3;
  scene.add(pillars);
  const emberMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uTime: time },
    vertexShader: `attribute vec3 aSeed; uniform float uTime; varying float vA; varying vec2 vUv; void main(){ float u = fract(uTime * .28 + aSeed.x); vec3 c = position + vec3(sin(u * 9. + aSeed.y * 6.) * .28, u * 3.6, cos(u * 7. + aSeed.z * 6.) * .28); vA = (1. - u) * smoothstep(0., .1, u); vUv = uv;
      vec4 v = viewMatrix * vec4(c, 1.); v.xy += (uv - .5) * .055; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(2.2, 1.1, .35) * vA, 1.); }',
  }));
  {
    const E = mobile ? 9 : 16;
    const g = keep(new BufferGeometry());
    const [at, seed, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
    BRAZIERS.forEach(([x, y, z]) => { for (let i = 0; i < E; i += 1) { const s = [r(), r(), r()]; const n = at.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { at.push(x, y + 1.6, z); seed.push(...s); uv.push(a, b); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } });
    g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('aSeed', new Float32BufferAttribute(seed, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new Mesh(g, emberMat);
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
  }
  // 檯面上會呼吸的金光；打中的時候往外擴一圈
  const pulseMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uTime: time, uHit: { value: -1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uHit; varying vec2 vP; float line(float q, float at, float w){ return smoothstep(w, 0., abs(q - at)); }
      void main(){ float q = length(vP) / ${RING.stage.toFixed(2)}; float a = line(q, .72, .05) * (.16 + .2 * (.5 + .5 * sin(uTime * 2.)));
        if (uHit >= 0.) a += line(q, .12 + uHit * .8, .09) * 1.3 * (1. - uHit); gl_FragColor = vec4(vec3(1., .82, .45) * a, 1.); }`,
  }));
  const pulse = new Mesh(keep(new PlaneGeometry(RING.stage * 2, RING.stage * 2).rotateX(-Math.PI / 2)), pulseMat);
  pulse.position.y = STAGE_Y + 0.02;
  pulse.renderOrder = 1;
  scene.add(pulse);

  // ═══ 會動的東西 ═══
  const shine = keep(new MeshLambertMaterial({ vertexColors: true }));
  const moving = (g: BufferGeometry, m: Material, to: Object3D) => { const x = new Mesh(keep(g), m); x.userData.moves = true; x.receiveShadow = m === shine; to.add(x); return x; };
  // 銅鑼：每 12 秒敲一下（跟 2D 一樣）
  const gong = new Group();
  {
    const g = new Geo();
    g.at(0, 0, 0, 0, Math.PI / 2);
    g.cyl(0, -0.06, 0, 0.82, 0.86, 0.12, 30, '#a87a3c', 1, '#c99c52'); g.cyl(0, 0.05, 0, 0.62, 0.6, 0.03, 30, '#8a622c', 1, '#d2a65c'); g.cyl(0, 0.07, 0, 0.26, 0.2, 0.07, 20, '#efcd85', 1, '#ffe9ae');
    g.at(0, 0, 0);
    for (const x of [-0.4, 0.4]) g.box(x, 0.86, 0, 0.03, 0.4, 0.03, { color: '#d8c8a0' });
    moving(g.build(), shine, gong);
  }
  gong.position.set(GONG.x, 1.34, GONG.z);
  gong.rotation.order = 'YXZ';
  gong.rotation.y = -279 * D;
  scene.add(gong);
  const waveMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uU: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uU; varying vec2 vUv; void main(){ float q = length(vUv - .5) * 2.; float a = 0.; for (int j = 0; j < 2; j++) a += smoothstep(.05, 0., abs(q - (.4 + (uU + float(j) * .16) * .5))); a = a * .6 + exp(-q * q * 9.) * .45; gl_FragColor = vec4(vec3(1., .86, .5) * a * (1. - uU) * smoothstep(1., .85, q), 1.); }',
  }));
  const wave = new Mesh(keep(new PlaneGeometry(3.6, 3.6)), waveMat);
  wave.position.z = 0.16;
  wave.userData.moves = true;
  gong.add(wave);

  // 觀眾
  const seatsIn = crowd(r);
  const fans = [0, 1, 2, 3].map((k) => {
    const list = seatsIn.filter((x) => x.k === k);
    const m = new InstancedMesh(keep(spectator(k)), inn(plainMat(), 'st-in0'), list.length);
    m.frustumCulled = false;
    m.userData.ghost = true;
    scene.add(m);
    keep(m);
    return { m, list };
  });
  const cheer = (now: number) => {
    const { hit } = bout(now);
    fans.forEach(({ m, list }) => {
      list.forEach((x, i) => {
        const p = polar(HALL, x.b, x.r);
        const up = hit >= 0 && (i + Math.floor(now / 3.6)) % 3 === 0 ? Math.sin(hit * Math.PI) * 0.12 : 0;
        dummy.position.set(p.x, x.y + up, p.z);
        dummy.rotation.set(Math.sin(now * 0.9 + i * 1.7) * 0.03, -x.b * D + Math.sin(now * 0.4 + i * 2.3) * 0.16, 0);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  };
  dummy.scale.setScalar(1);
  // 比劃的兩個人（白衣、紅衣）、石階口的守門人
  const cast = (c: AvatarColors, seed: number) => { const p = makePerson(c, seed); scene.add(p.group); keep(p); return p; };
  const white = cast({ hair: '#2a2230', hairLight: '#4a3c52', shirt: '#f2ede2', shirtShade: '#cdc4b2' }, 81);
  const red = cast({ hair: '#e8d6a8', hairLight: '#fff1c8', shirt: '#b8403b', shirtShade: '#88302b' }, 84);
  const guard = cast(lookColors(2, 1, { body: 0 }), 88);
  const post = polar(HALL, 12.4, 13.9);

  // ═══ 座位、商店 ═══
  const seats: SeatSpot[] = [];
  const side = polar({ x: 0, z: 0 }, BENCH_B + 90, 1);
  BENCHES.forEach((p, i) => [-0.6, 0.6].forEach((d, k) => seats.push({ index: i * 2 + k, x: p.x + side.x * d, y: TOP + 0.48, z: p.z + side.z * d, face: Math.PI - BENCH_B * D, view: { yaw: (BENCH_B + (i ? -7 : -3)) * D, dist: 4.1, up: 1.95, aim: 1.32 } })));
  STAND_B.forEach((b, i) => { const p = polar(HALL, b, STAND_R); seats.push({ index: 4 + i, x: p.x, y: -RING.drop + 0.14, z: p.z, face: -b * D, view: { yaw: (b + 180) * D, dist: 4.1, up: 2.0, aim: 1.12 } }); });
  const atWall = (b: number) => { const p = polar(HALL, b, 13.95); return { x: p.x, y: 0, z: p.z, ry: -b * D }; };
  const carts = stalls(kit, [
    { shop: 0, ...atWall(222.5), name: '冠軍便當', awning: RED.base, goods: ['#e0a040', '#6fae5a', '#a3343b', '#f6efe0'], keeper: [0, 0, 0, 0] },
    { shop: 1, ...atWall(204), name: '能量飯糰', awning: INDIGO.base, goods: ['#fbf8f0', '#26332a', '#fbf8f0'], keeper: [1, 4, 1, 4] },
    { shop: 2, ...atWall(156), name: '雲頂汽水', awning: TEAL.base, goods: ['#8fdce6', '#dff6fa'], ware: 'cup', keeper: [3, 3, 0, 2] },
  ]);

  // ═══ 電梯 ═══
  const car = new Group();
  const body = liftCar();
  const carWood = lambert(wood, { emissive: new Color('#1c120a') });
  const brass = keep(new MeshLambertMaterial({ vertexColors: true, emissive: new Color('#140e06') }));
  const bulb = keep(new MeshBasicMaterial({ color: '#fff0d0' }));
  moving(body.wood.build(), carWood, car);
  moving(body.metal.build(), brass, car);
  moving(body.dome, brass, car);
  moving(body.lamp.build(), bulb, car);
  const panesCar = moving(body.glass.build(), glassMat, car);
  panesCar.renderOrder = 5;
  const dial = new InstancedMesh(keep(new PlaneGeometry(DIAL.w, 0.11)), keep(new MeshBasicMaterial({ color: '#ffffff' })), 5);
  for (let i = 0; i < 5; i += 1) dial.setMatrixAt(i, dummy.matrix.makeTranslation(DIAL.x - 0.56 + i * 0.28, DIAL.y - 0.02, DIAL.z));
  dial.userData.moves = true;
  dial.frustumCulled = false;
  car.add(dial);
  keep(dial);
  scene.add(car);
  const carLamp = { x: 0, y: 0, z: 0, r: 1.3 };
  lampsAt.push(carLamp);
  // 配重、鋼纜、上車平台的門
  const weight = new Group();
  { const g = new Geo(); g.box(-1.28, 0, 1.6, 0.3, 1.5, 0.22, { color: '#8e7f6d', top: '#b4a48c' }); moving(g.build(), shine, weight); }
  scene.add(weight);
  const cable = new Group();
  { const g = new Geo(); for (const x of [-0.12, 0.12]) g.box(x, 0.5, 0, 0.03, 1, 0.03, { color: '#4a4040' }); moving(g.build(), shine, cable); }
  scene.add(cable);
  const gates = [-1, 1].map((s) => {
    const g = new Geo();
    for (let i = 0; i < 4; i += 1) g.box(s * (0.14 + i * 0.3), 0.55, 0, 0.04, 1.0, 0.04, { color: '#b88d46' });
    for (const y of [0.08, 1.04]) g.box(s * 0.6, y, 0, 1.18, 0.06, 0.05, { color: '#efcd85' });
    const h = new Group();
    moving(g.build(), shine, h);
    scene.add(h);
    return { h, s };
  });
  // 機房上會轉的齒輪
  const gear = new Group();
  { const g = new Geo(); g.at(0, 0, 0, 0, Math.PI / 2); g.cyl(0, 0, 0, 0.5, 0.5, 0.12, 20, GOLD.base, 1, GOLD.hi); g.cyl(0, 0.1, 0, 0.16, 0.16, 0.08, 12, '#7c5b2b', 1, '#b88d46'); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2; g.at(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.06, 0, 0, a); g.box(0, 0, 0, 0.2, 0.17, 0.12, { color: GOLD.base }); } moving(g.build(), shine, gear); }
  liftMatrix(0).decompose(gear.position, gear.quaternion, dummy.scale);
  gear.position.add(new Vector3(0, TOP + 4.75, 2.04).applyQuaternion(gear.quaternion));
  const gearBase = gear.quaternion.clone();
  scene.add(gear);
  dummy.scale.setScalar(1);
  const m4 = new Matrix4();
  const rider = new Vector3();
  let begin = 0;
  let started = false;
  let aboard = false;
  const seatAt = (now: number) => rider.set(...RIDER).applyMatrix4(liftMatrix(liftAt(started ? now - begin : 0).y, m4));
  const ride: Ride = {
    emoji: '🛗',
    title: { 'zh-TW': '搭玻璃電梯', 'en-US': 'Ride the glass lift' },
    board: { ...polar(UP, LIFT.b + 2, 9.2), r: 4, up: 2.4 },
    ready: (now) => started && (now - begin) % CYCLE < STOP - 1,
    seat(now) {
      aboard = true;
      const p = seatAt(now);
      return { x: p.x, y: p.y, z: p.z, heading: LIFT.face * D };
    },
    view: { dist: 2.12, up: 1.74, aim: 1.36 },
    stand: true,
  };

  // ═══ 天空、雲海、遠山 ═══
  const air = airUniforms(kit);
  dawnSky(kit, air);
  const CZ = -14;
  const sea = cloudSea(kit, air, { x: 0, z: CZ, y: CLOUD_Y, yaw: 0, spread: Math.PI, reach: 520, puff: 26, lift: 10, speed: 1 });
  // 雲層下面還有一層雲：只有搭電梯下去才看得到
  const deep = cloudSea(kit, air, { x: 0, z: CZ, y: LIFT.base - 9.5, yaw: SUN_B * D, spread: Math.PI, reach: 460, puff: 30, lift: 9, speed: 0.7 });
  // 從下面往上看的雲層
  const ceilMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: { ...air, uK: { value: 0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${NOISE} uniform vec3 aHor, aAway, aSun, cShade, cDeep, cRim; uniform float uTime, uK; varying vec3 vW;
      void main(){ vec3 v = normalize(vW - cameraPosition); float d = distance(vW, cameraPosition);
        vec2 p = floor(vW.xz * 1.6) / 1.6 + uTime * .5; float n = vn(p * .055) * .55 + vn(p * .15 + 7.) * .3 + vn(p * .42) * .15;
        float to = dot(normalize(v.xz), normalize(aSun.xz)) * .5 + .5; vec3 hor = mix(aAway, aHor, smoothstep(.3, 1., to));
        vec3 c = mix(cDeep * .82, cShade, smoothstep(.3, .72, n)); c += cRim * pow(to, 4.) * smoothstep(.5, .75, n) * .3 * smoothstep(20., 120., d);
        c = mix(c, hor, 1. - exp(-pow(d / 190., 2.))); gl_FragColor = vec4(c, uK * (1. - smoothstep(330., 470., d)) * smoothstep(1., 9., d)); }`,
  }));
  const ceiling = new Mesh(keep(new PlaneGeometry(960, 960).rotateX(-Math.PI / 2)), ceilMat);
  ceiling.position.set(LIFT_AT.x, CLOUD_Y, LIFT_AT.z);
  ceiling.renderOrder = -6;
  scene.add(ceiling);
  const halo = sunGlow(kit, air, 230, 250);
  const bank = (x: number, y: number, z: number, w: number, h: number, k = 1): Bank => ({ x, y, z, w, h, p: r() * 20, k });
  const banks: Bank[] = [];
  // 塔腳邊一圈一圈的雲，遠的一團一團
  for (let k = 0; k < (mobile ? 12 : 22); k += 1) { const b = (k / (mobile ? 12 : 22)) * 360 + r() * 10; const north = Math.cos(b * D) > -0.1; const p = polar(north ? UP : HALL, b, 19 + r() * 7); banks.push(bank(p.x, CLOUD_Y + 1.8 + r() * 2.6, p.z, 13 + r() * 9, 4 + r() * 2.4, 0.9)); }
  for (let k = 0; k < (mobile ? 10 : 18); k += 1) { const b = (k / 18) * 360 * (mobile ? 1.8 : 1) + r() * 12; const d = 95 + r() * 190; const p = polar({ x: 0, z: CZ }, b, d); banks.push(bank(p.x, CLOUD_Y + 5 + r() * 4 + d * 0.012, p.z, d * (0.24 + r() * 0.2), d * 0.045 + 3, 0.8)); }
  const mist = mistBanks(kit, banks, { near: 11, drift: 4.5, order: -5 });
  // 電梯穿過雲層時擦過身邊的雲
  const passing = mistBanks(kit, Array.from({ length: mobile ? 9 : 16 }, (): Bank => {
    const a = LIFT.face + (r() - 0.5) * 230;
    const p = polar(LIFT_AT, a, 4.5 + r() * 9);
    return bank(p.x, CLOUD_Y + 1.5 + (r() - 0.5) * 9, p.z, 8 + r() * 6, 3 + r() * 2.5, 1);
  }), { near: 3.2, drift: 1.2, order: 4 });
  const range = peaks();
  const peakMat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
  const peakLit = keep(new MeshBasicMaterial({ color: '#ffffff', fog: false }));
  for (const [g, m] of [[range.body, peakMat], [range.lit, peakLit]] as const) { const x = add(g.build(), m, false, false); x.frustumCulled = false; }

  // 鳥：三三兩兩繞著塔飛
  const birdMat = keep(new ShaderMaterial({
    side: DoubleSide, fog: false, uniforms: { uTime: time },
    vertexShader: `uniform float uTime; varying float vS; void main(){ float p = instanceMatrix[3].x; vec3 q = position; float beat = sin(uTime * 7. + p * 3.) * smoothstep(-.3, .5, sin(uTime * .6 + p)); q.y += abs(q.x) * (.18 + .55 * beat); vS = abs(position.x);
      float a = uTime * instanceMatrix[3].z + p; float d = instanceMatrix[0].x; float c = cos(a), s = sin(a); vec3 w = vec3(-6. + s * d, instanceMatrix[3].y + sin(uTime * .4 + p) * 1.6, -26. + c * d);
      vec3 f = normalize(vec3(c, 0., -s)); vec3 l = vec3(-f.z, 0., f.x); gl_Position = projectionMatrix * viewMatrix * vec4(w + l * q.x + vec3(0., q.y, 0.) + f * q.z, 1.); }`,
    fragmentShader: 'varying float vS; void main(){ gl_FragColor = vec4(mix(vec3(1., .96, .94), vec3(.62, .54, .7), smoothstep(.3, .75, vS)), 1.); }',
  }));
  const wing = new Geo();
  for (const s of [-1, 1]) { wing.quad([[0, 0, 0.16], [s * 0.42, 0, 0.12], [s * 0.42, 0, -0.1], [0, 0, -0.14]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]); wing.quad([[s * 0.42, 0, 0.12], [s * 0.86, 0, -0.1], [s * 0.86, 0, -0.14], [s * 0.42, 0, -0.1]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]); }
  const birds = new InstancedMesh(keep(wing.build()), birdMat, 15);
  for (let i = 0; i < 15; i += 1) { const gang = Math.floor(i / 5); dummy.matrix.identity(); const e = dummy.matrix.elements; e[0] = 34 + gang * 13 + (i % 5) * 1.7; e[12] = gang * 2.1 + (i % 5) * 0.045 * (i % 2 ? 1 : 1.6); e[13] = 8 + gang * 4 + (i % 3) * 0.7; e[14] = 0.1 - gang * 0.022; birds.setMatrixAt(i, dummy.matrix); }
  birds.frustumCulled = false;
  birds.userData.ghost = true;
  scene.add(birds);
  keep(birds);
  // 晚上的流星
  const meteorMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float a = pow(max(0., vUv.x), 2.2) * max(0., 1. - abs(vUv.y * 2. - 1.)); gl_FragColor = vec4(vec3(1.5, 1.6, 2.) * a * uA, 1.); }',
  }));
  const meteor = new Mesh(keep(new PlaneGeometry(46, 0.9)), meteorMat);
  meteor.frustumCulled = false;
  meteor.userData.moves = true;
  scene.add(meteor);
  // 晚上地上的光
  const poolMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float q = length(vUv - .5) * 2.; float a = pow(max(0., 1. - q), 2.); gl_FragColor = vec4(vec3(1., .6, .28) * a * .42, 1.); }',
  }));
  const ground = lampsAt.filter((l) => l.y > TOP && l.y < TOP + 3 && Math.hypot(l.x - UP.x, l.z - UP.z) < 12);
  const pool = new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), poolMat, ground.length);
  ground.forEach((l, i) => { const b = Math.atan2(l.x - UP.x, -(l.z - UP.z)) / D; const p = polar(UP, b, 9.9); dummy.position.set(p.x, TOP + 0.03, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(5.4, 1, 5.4); dummy.updateMatrix(); pool.setMatrixAt(i, dummy.matrix); });
  dummy.scale.setScalar(1);
  pool.userData.ghost = true;
  scene.add(pool);
  keep(pool);

  const c = new Color();
  const lit = { night: false, mist: new Color(), dark: new Color() };
  let last = 0;
  let level = -1;
  return {
    seats,
    shops: carts.shops,
    rides: [ride],
    setNight(v) {
      lit.night = v;
      level = -1;
      const a = v ? AIR_NIGHT : AIR_DAY;
      setAir(air, a);
      cloudTint.value.set(v ? '#39458a' : '#c9a9cc');
      under.value.set(v ? '#8f98d8' : '#a992bc');
      room.amb.value = v ? 0.42 : 0.62;
      room.warm.value = v ? 1.15 : 0.62;
      room.day.value = v ? 0.12 : 0.5;
      room.sky.value.set(v ? '#6a80d8' : '#ffd2b4');
      vaultMat.emissiveIntensity = v ? 0.5 : 0.24;
      if (v) panes.color.setRGB(2.9, 1.75, 0.75); else panes.color.set('#6d5a86');
      signMat.emissiveIntensity = v ? 0.5 : 0.1;
      signIn.emissiveIntensity = v ? 0.35 : 0.16;
      glassMat.opacity = v ? 0.07 : 0.12;
      pillarMat.uniforms.uFire!.value = v ? 0.62 : 0.42;
      (pillarMat.uniforms.uSkyC!.value as Color).set(v ? '#24306a' : '#6e5040');
      fireMat.uniforms.uK!.value = v ? 1.15 : 1;
      if (v) peakMat.color.set('#4a56a0'); else peakMat.color.set('#ffffff');
      if (v) peakLit.color.setRGB(3, 1.9, 0.8); else peakLit.color.set('#ffdca0');
      if (v) bulb.color.setRGB(3.2, 2.3, 1.2); else bulb.color.setRGB(1.5, 1.25, 0.9);
      carWood.emissiveIntensity = brass.emissiveIntensity = v ? 2.4 : 1;
      lit.mist.set(v ? '#8494d8' : '#ffece4');
      lit.dark.set(v ? '#38447e' : '#c8acd2');
      mist.set(lit.mist, lit.dark, v ? 0.32 : 0.5);
      pool.visible = meteor.visible = v;
      birds.visible = !v;
    },
    update(now, me, camera: PerspectiveCamera, night) {
      if (!started) { started = true; begin = now; last = now; }
      const dt = Math.min(0.05, Math.max(0, now - last));
      last = now;
      // 有人上車：最多再等 5 秒就開
      const stay = (now - begin) % CYCLE;
      if (aboard && stay < STOP - 5) begin -= STOP - 5 - stay;
      const riding = aboard;
      aboard = false;
      const at = liftAt(now - begin);
      liftMatrix(at.y, m4).decompose(car.position, car.quaternion, dummy.scale);
      dummy.scale.setScalar(1);
      weight.quaternion.copy(car.quaternion); weight.position.copy(car.position); weight.position.y = LIFT.top + LIFT.base - at.y + 1.5;
      cable.quaternion.copy(car.quaternion); cable.position.copy(car.position); cable.position.y = at.y + 3.4; cable.scale.y = Math.max(0.01, TOP + 3.7 - at.y - 3.4);
      const l = rider.set(0, 2.3, 0.4).applyMatrix4(m4);
      carLamp.x = l.x; carLamp.y = l.y; carLamp.z = l.z;
      // 平台的門：電梯停在頂樓才開
      const open = smooth(TOP - 0.6, TOP - 0.02, at.y);
      gates.forEach(({ h, s }) => { h.quaternion.copy(car.quaternion); h.position.set(s * open * 0.02, 0.02, 1.9 + open * 0).applyQuaternion(car.quaternion); h.position.x += LIFT_AT.x; h.position.y += TOP; h.position.z += LIFT_AT.z; h.scale.x = 1 - open * 0.86; if (open) h.position.add(rider.set(s * 1.04 * open, 0, 0).applyQuaternion(car.quaternion)); });
      if (at.dir) gear.rotateZ(at.dir * dt * 2.4); else gear.quaternion.slerp(gearBase, 0);
      // 樓層表：現在最靠近哪一層
      const f = [TOP, 0, -10.5, -19.5, LIFT.base].reduce((best, y, i, all) => (Math.abs(y - at.y) < Math.abs(all[best]! - at.y) ? i : best), 0);
      if (f !== level) { level = f; for (let i = 0; i < 5; i += 1) dial.setColorAt(i, i === f ? c.setRGB(2.4, 1.6, 0.6) : c.set('#6a5a48')); if (dial.instanceColor) dial.instanceColor.needsUpdate = true; }

      // 鏡頭在雲上面還是下面：穿過雲層的那一兩秒身邊飄過霧
      const y = camera.position.y;
      const deepIn = riding ? 1 - smooth(-13, -8.5, y) : 0;
      const fog = riding ? smooth(-15.5, -12, y) * (1 - smooth(-8, -3.5, y)) : 0;
      below.value = deepIn;
      sea.show(1 - deepIn);
      deep.show(riding ? 1 - smooth(-9, -5, y) : 0);
      ceilMat.uniforms.uK!.value = deepIn;
      ceiling.visible = deepIn > 0.01;
      air.aMist.value = fog * 0.72;
      air.aMistColor.value.copy(lit.dark).lerp(lit.mist, 0.45);
      const near = riding ? smooth(-22, -13, y) * (1 - smooth(-6, 3, y)) : 0;
      passing.set(lit.mist, lit.dark, near * (night ? 0.42 : 0.6));

      const inHall = me.s < AT.up0 + 6;
      flames.visible = inHall || me.y < TOP - 0.5;
      for (const g of [white.group, red.group, guard.group]) g.visible = inHall;
      fans.forEach(({ m }) => { m.visible = inHall; });
      if (inHall) {
        const b = bout(now);
        white.update(b.ax, STAGE_Y + b.ay, 0, Math.PI / 2, b.goA, now, now, dt);
        red.update(b.bx, STAGE_Y + b.by, 0, -Math.PI / 2, b.goB, now + 0.4, now, dt);
        guard.update(post.x, 0, post.z, (12.4 + 180) * D + Math.sin(now * 0.3) * 0.2, false, 0, now, dt);
        pulseMat.uniforms.uHit!.value = b.hit;
        cheer(now);
        carts.update(now);
        const u = now % 12;
        gong.rotation.x = u < 1.4 ? Math.sin(u * 22) * (1.4 - u) * 0.07 : 0;
        waveMat.uniforms.uU!.value = Math.min(1, u / 1.6);
        wave.visible = u < 1.6;
      }
      if (night) {
        const u = (now % 11) / 1.1;
        const n = Math.floor(now / 11);
        meteorMat.uniforms.uA!.value = u < 1 ? Math.sin(u * Math.PI) : 0;
        const a = (SUN_B + Math.sin(n * 7.3) * 40) * D;
        meteor.position.set(camera.position.x + Math.sin(a) * 260 + u * 60, camera.position.y + 98 - u * 34, camera.position.z - Math.cos(a) * 260);
        meteor.lookAt(camera.position.x, camera.position.y, camera.position.z);
        meteor.rotateZ(-0.5);
      }
      halo.update(camera, (night ? 0.45 : 0.62) * (1 - fog * 0.8), night ? 0.15 : 0.6);
    },
  };
}

// 鏡頭留在看得到人的地方：擂台裡不穿出牆和圓頂；爬石階的時候不鑽進塔身
const LANE_CAM = 12.4;
function keepClear(at: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const w = 1 - smooth(AT.door - 3, AT.door - 0.4, me.s);
  if (w > 0) {
    // 人在門廳裡：鏡頭留在門廳兩面牆中間；走進大廳以後：留在走道上面，外側的攤車、銅鑼、盆栽不鑽進去
    const inPorch = smooth(11.2, 12.8, me.z) * smooth(12.6, 14, at.z);
    const q = Math.hypot(at.x, at.z);
    // 轉過去看擂台的時候鏡頭在人和牆中間：可以退到牆邊，才看得到人
    const [dx, dz, lane] = [at.x - me.x, at.z - me.z, Math.hypot(me.x, me.z) || 1];
    const facingIn = (dx * me.x + dz * me.z) / lane / (Math.hypot(dx, dz) || 1);
    const most = LANE_CAM + (HALL.r - 0.7 - LANE_CAM) * smooth(0.3, 0.75, facingIn);
    const k = 1 + (Math.min(1, most / q) - 1) * w * (1 - inPorch);
    const wall = PORCH.half - 0.5;
    at.x = at.x * k + (Math.max(-wall, Math.min(wall, at.x)) - at.x) * inPorch;
    at.z = Math.min(at.z * k, PORCH.back - 0.7);
    const now = Math.hypot(at.x, at.z);
    const top = now > HALL.r - 0.5 ? PORCH.spring + PORCH.half - 0.8 : vaultAt(now) - 0.9;
    if (at.y > top) at.y += (top - at.y) * w;
  } else if (me.s < AT.up1 + 1 && at.y < TOP + 1.4) {
    const [dx, dz] = [at.x - UP.x, at.z - UP.z];
    const d = Math.hypot(dx, dz) || 1;
    if (d < UP.r + 0.5) { at.x = UP.x + (dx / d) * (UP.r + 0.5); at.z = UP.z + (dz / d) * (UP.r + 0.5); }
  }
}

export const world: World = {
  path: PATH,
  day: DAY,
  night: NIGHT,
  sunDir: SUN,
  center: [0, 3, -13],
  shadow: [38, 30],
  far: 640,
  farBlur: 0.3,
  sitRange: 3.4,
  start: 1.4,
  end: LENGTH - 0.6,
  margin: () => 0.45,
  stepY,
  lookUp: (s) => 0.7 * (1 - smooth(AT.door - 6, AT.door, s)),
  gaze: (s) => 1 + 2.5 * (1 - smooth(AT.door - 4, AT.door, s)),
  lampColor: '#ffb469',
  nightDust: '#ffd9a0',
  dayDust: '#fff0d4',
  // 路人只在擂台西半邊來回走，不會走到觀眾席座位後面
  visitors: { shirts: [3, 5, 1], from: 13, span: 24, lat: 0.7 },
  drifting: (s) => 1 - 0.6 * smooth(AT.up0, AT.up0 + 4, s),
  beams: 0,
  confine: keepClear,
  build,
};
