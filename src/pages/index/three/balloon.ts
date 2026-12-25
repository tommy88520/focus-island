// 立體實景共用的熱氣球：一瓣一瓣鼓鼓的球皮、腰帶、藤編吊籃、燃燒器的火。晚上點火的時候整顆球從裡面亮起來。
// 用法：const b = balloon(kit, { gores: ['#f39a84', '#fff4e4', '#8cc4e6', '#fff4e4'] }); 每幀 b.put(x, y, z, ry, t)，y 是籃子的地板；換日夜 b.setNight(v)。
// 人站在籃子裡：b.at(0.35, 0, 0.3) 是籃子裡那一點的世界座標（籃子大約 2 × 1.6 公尺、籃邊 0.6 公尺高，才看得到外面）。
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, FrontSide, Group, Mesh, MeshLambertMaterial, ShaderMaterial, Vector3 } from 'three';
import { px } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { Geo } from './geo';
import { paint, pick, tile } from './textures';

export interface BalloonLook {
  // 球皮的顏色，一瓣一瓣輪流
  gores: readonly string[];
  // 腰帶、腰帶上的圓點、裙邊
  belt?: string; dots?: string; skirt?: string;
  // 遠遠飄著的：面少一點、吊籃簡單一點
  far?: boolean;
  scale?: number;
}
export interface Balloon {
  group: Group;
  put: (x: number, y: number, z: number, ry: number, t: number) => void;
  at: (x: number, y: number, z: number) => Vector3;
  setNight: (night: boolean) => void;
  // 現在火開多大（0～1）
  fire: () => number;
}
// 籃子的半寬、半深、籃邊的高度；球口離地板多高、球的半徑、球有多高
export const BASKET = { x: 1, z: 0.8, rim: 0.6 };
const [MOUTH, R, TALL] = [3, 3.6, 8.3];

// 球皮的樣子：k 0 是球口、1 是球頂
function widthAt(k: number): number {
  const y = (1 - k) * (90 / 39);
  if (y <= 1.31) return Math.sqrt(Math.max(0, 1 - (y - 1) ** 2)) * R;
  const top = Math.sqrt(1 - 0.31 ** 2);
  return (top + (0.2 - top) * ((y - 1.31) / (90 / 39 - 1.31)) ** 0.85) * R;
}
const clothTexture = () => tile(paint(32, 32, (c, r) => {
  px(c, '#f6f4f2', 0, 0, 32, 32);
  for (let i = 0; i < 160; i += 1) px(c, pick(['#eceae8', '#ffffff', '#f0eeec'], r()), Math.floor(r() * 32), Math.floor(r() * 32), 1, 1 + Math.floor(r() * 3));
  // 布和布接起來的縫線
  px(c, '#dedad6', 0, 15, 32, 1);
  for (let x = 0; x < 32; x += 4) px(c, '#cfcac6', x, 16, 2, 1);
}, 61));
const wickerTexture = () => tile(paint(32, 32, (c, r) => {
  px(c, '#b98a58', 0, 0, 32, 32);
  // 一上一下穿過直的藤條：凸起來的亮、壓下去的暗
  for (let y = 0; y < 32; y += 2) for (let x = 0; x < 32; x += 4) {
    const over = (x / 4 + y / 2) % 2 === 0;
    px(c, over ? pick(['#e6c190', '#dcb380', '#efcd9e'], r()) : pick(['#b98a58', '#ad7e4e'], r()), x, y, 4, 2);
    px(c, over ? '#c99c68' : '#9a6e42', x, y + 1, 4, 1);
    if (over) px(c, '#f6dcb4', x + 1, y, 2, 1);
  }
}, 62));

const shade = new Color();
export function balloon(kit: Kit, o: BalloonLook): Balloon {
  const { keep, scene, time } = kit;
  const group = new Group();
  const { belt = '#f2bf4f', dots = '#fff6d8', skirt = '#cf6f5d' } = o;
  const low = !!o.far;

  // ── 球皮 ──
  const N = low ? 12 : 16;
  const SUB = low ? 2 : 4;
  const rows: number[] = [];
  const M = low ? 14 : 24;
  for (let j = 0; j <= M; j += 1) rows.push(j / M);
  // 腰帶的上下緣
  const BELT = [0.44, 0.505] as const;
  rows.push(...BELT);
  rows.sort((a, b) => a - b);
  const [pos, nor, uv, col, idx]: number[][] = [[], [], [], [], []];
  const spot = (a: number, k: number, out: Vector3): Vector3 => {
    // 一瓣中間鼓出來、縫線的地方凹下去
    const g = Math.abs(Math.sin((a * N) / 2));
    const w = widthAt(k) * (0.955 + 0.045 * g ** 0.7);
    return out.set(Math.sin(a) * w, MOUTH + TALL * k, Math.cos(a) * w);
  };
  const [p, q, s, e1, e2] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const tint = new Geo();
  for (let i = 0; i < N; i += 1) for (let j = 0; j < rows.length - 1; j += 1) {
    const [k0, k1] = [rows[j]!, rows[j + 1]!];
    if (k1 - k0 < 0.002) continue;
    const banded = k0 >= BELT[0] - 0.001 && k1 <= BELT[1] + 0.001;
    const color = banded ? belt : k0 > 0.955 ? '#ffffff' : o.gores[i % o.gores.length]!;
    for (let u = 0; u < SUB; u += 1) {
      const base = pos!.length / 3;
      const [a0, a1] = [((i + u / SUB) / N) * Math.PI * 2, ((i + (u + 1) / SUB) / N) * Math.PI * 2];
      for (const [a, k] of [[a0, k0], [a1, k0], [a1, k1], [a0, k1]] as const) {
        spot(a, k, p);
        const h = 0.01;
        e1.subVectors(spot(a + h, k, q), spot(a - h, k, s));
        e2.subVectors(spot(a, Math.min(1, k + h), q), spot(a, Math.max(0, k - h), s));
        e1.cross(e2).normalize();
        if (e1.lengthSq() < 0.5) e1.set(0, 1, 0);
        pos!.push(p.x, p.y, p.z);
        nor!.push(e1.x, e1.y, e1.z);
        uv!.push(a * 3.2, k * 5);
        paintTo(color, col!);
      }
      idx!.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const skin = keep(new BufferGeometry());
  for (const [name, list, n] of [['position', pos!, 3], ['normal', nor!, 3], ['uv', uv!, 2], ['color', col!, 3]] as const) skin.setAttribute(name, new Float32BufferAttribute(list, n));
  skin.setIndex(idx!);
  const glow = { value: 0.1 };
  const cloth = keep(new MeshLambertMaterial({ map: keep(clothTexture()), vertexColors: true, side: DoubleSide }));
  cloth.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow;
    sh.vertexShader = `varying float vUp;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n vUp = (position.y - ${MOUTH.toFixed(2)}) / ${TALL.toFixed(2)};`);
    // 光從球口往上照：下半邊最亮
    sh.fragmentShader = `uniform float uGlow; varying float vUp;\n${sh.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(1., .72, .42), vec3(1., .5, .3), vUp) * uGlow * mix(1.25, .3, smoothstep(0., .95, vUp));');
  };
  cloth.customProgramCacheKey = () => 'balloon-cloth';
  const mesh = (g: BufferGeometry, m: MeshLambertMaterial | ShaderMaterial | typeof kit.lampMat, cast = false) => { const x = new Mesh(g, m); x.userData.moves = true; x.castShadow = cast; x.receiveShadow = false; group.add(x); return x; };
  mesh(skin, cloth);

  // ── 腰帶的圓點、裙邊、吊繩、燃燒器 ──
  const ring = (k: number, n: number, put: (a: number, w: number, y: number) => void) => { for (let i = 0; i < n; i += 1) put((i / n) * Math.PI * 2, widthAt(k), MOUTH + TALL * k); };
  if (!low) ring(0.472, 32, (a, w, y) => { tint.at(Math.sin(a) * w * 0.995, y, Math.cos(a) * w * 0.995, a); tint.box(0, 0, 0, 0.16, 0.16, 0.05, { color: dots }); });
  tint.at(0, 0, 0);
  const NS = low ? 10 : 20;
  const mw = widthAt(0);
  for (let i = 0; i < NS; i += 1) {
    const [a, b] = [(i / NS) * Math.PI * 2, ((i + 1) / NS) * Math.PI * 2];
    const at = (t: number, w: number, y: number): [number, number, number] => [Math.sin(t) * w, y, Math.cos(t) * w];
    const y = MOUTH + 0.03;
    const uvs: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    tint.quad([at(a, mw * 1.12, y - 0.42), at(b, mw * 1.12, y - 0.42), at(b, mw, y), at(a, mw, y)], uvs, [i % 2 ? skirt : '#fff4e4'], [0.9, 0.9, 1, 1]);
    tint.quad([at(b, mw * 1.12, y - 0.42), at(a, mw * 1.12, y - 0.42), at(a, mw, y), at(b, mw, y)], uvs, [i % 2 ? skirt : '#fff4e4'], [0.7]);
  }
  const rod = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, color: string) => {
    const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    tint.at(a[0], a[1], a[2], Math.atan2(d.x, d.z), Math.acos(Math.min(1, Math.max(-1, d.y / len))));
    tint.cyl(0, 0, 0, r, r, len, low ? 3 : 5, color);
  };
  const { x: bx, z: bz, rim } = BASKET;
  const TOP = 2.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // 角柱：從籃子往上收到燃燒器的架子，再用繩子接到球口
    rod([sx * (bx - 0.05), rim, sz * (bz - 0.05)], [sx * 0.52, TOP, sz * 0.46], 0.032, '#a87d4c');
    rod([sx * 0.52, TOP, sz * 0.46], [sx * mw * 0.75, MOUTH - 0.36, sz * mw * 0.75], 0.016, '#7a5a3c');
    if (!low) rod([sx * (bx - 0.05), rim, sz * (bz - 0.05)], [sx * mw * 1.02, MOUTH - 0.3, sz * mw * 0.5], 0.012, '#7a5a3c');
  }
  for (const sz of [-1, 1]) rod([-0.56, TOP, sz * 0.46], [0.56, TOP, sz * 0.46], 0.035, '#5a5a66');
  for (const sx of [-1, 1]) rod([sx * 0.52, TOP, -0.5], [sx * 0.52, TOP, 0.5], 0.035, '#5a5a66');
  rod([-0.52, TOP, 0], [0.52, TOP, 0], 0.035, '#5a5a66');
  tint.at(0, 0, 0);
  for (const sx of [-0.17, 0.17]) { tint.cyl(sx, TOP - 0.02, 0, 0.1, 0.13, 0.2, 10, '#8d8d9a', 0.7, '#3a3a44'); tint.cyl(sx, TOP + 0.18, 0, 0.13, 0.13, 0.04, 10, '#c9a24a'); }

  // ── 藤編吊籃 ──
  const wall = low ? tint : new Geo(1.5);
  const cane = low ? '#b9844e' : '#ffffff';
  wall.at(0, 0, 0);
  for (const s of [-1, 1]) {
    wall.box(0, rim / 2 - 0.06, s * (bz - 0.04), bx * 2, rim + 0.1, 0.08, { color: cane, ao: 0.66 });
    wall.box(s * (bx - 0.04), rim / 2 - 0.06, 0, 0.08, rim + 0.1, bz * 2 - 0.16, { color: cane, ao: 0.66 });
  }
  tint.at(0, 0, 0);
  tint.box(0, -0.06, 0, bx * 2 - 0.1, 0.1, bz * 2 - 0.1, { color: '#8a5f3a', top: '#b98a58' });
  tint.box(0, -0.13, 0, bx * 2 + 0.06, 0.07, bz * 2 + 0.06, { color: '#5c3c28' });
  // 皮革包的籃邊
  for (const s of [-1, 1]) {
    tint.box(0, rim, s * (bz - 0.04), bx * 2 + 0.08, 0.1, 0.15, { color: '#7a4c2e', top: '#a87048' });
    tint.box(s * (bx - 0.04), rim, 0, 0.15, 0.1, bz * 2 + 0.08, { color: '#7a4c2e', top: '#a87048' });
  }
  if (!low) {
    // 沙包、郵差包（珊瑚色、白色的信）
    for (const [x, z, a] of [[-bx - 0.1, -0.35, 0], [-bx - 0.1, 0.35, 0], [bx + 0.1, 0.4, 0], [0.5, -bz - 0.1, 1]] as const) {
      tint.at(x, 0, z, a ? Math.PI / 2 : 0);
      tint.cyl(0, 0.05, 0, 0.1, 0.12, 0.26, 8, '#d9c39a', 0.75, '#e8d6b0');
      tint.cyl(0, 0.31, 0, 0.12, 0.03, 0.09, 8, '#bfa77c');
      tint.box(0, 0.48, 0, 0.02, 0.2, 0.02, { color: '#7a5a3c' });
    }
    tint.at(bx + 0.02, 0.28, -0.28, Math.PI / 2);
    tint.box(0, 0, 0.06, 0.5, 0.36, 0.14, { color: '#f39a84', ao: 0.8 });
    tint.box(0, 0.1, 0.14, 0.5, 0.18, 0.03, { color: '#cf6f5d' });
    tint.box(-0.08, 0.22, 0.05, 0.24, 0.12, 0.04, { color: '#fffaf0' });
    tint.box(0.1, 0.2, 0.08, 0.2, 0.1, 0.03, { color: '#dbe8f4' });
  }
  if (!low) mesh(keep(wall.build()), keep(new MeshLambertMaterial({ map: keep(wickerTexture()), vertexColors: true })));
  mesh(keep(tint.build()), keep(new MeshLambertMaterial({ vertexColors: true, side: low ? DoubleSide : FrontSide })));

  // 籃邊的兩盞小燈（晚上亮）
  if (!low) {
    const lamp = new Geo();
    for (const s of [-1, 1]) lamp.cyl(s * (bx + 0.02), rim + 0.1, bz - 0.02, 0.07, 0.07, 0.15, 8, '#ffffff', 1, '#ffffff');
    mesh(keep(lamp.build()), kit.lampMat);
  }

  // ── 火 ──
  const burn = { value: 0.2 };
  const flameMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: time, uFire: burn },
    vertexShader: `uniform float uTime, uFire; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.y = ${(TOP + 0.2).toFixed(2)} + (p.y - ${(TOP + 0.2).toFixed(2)}) * (.22 + uFire); p.x += sin(uTime * 23. + p.y * 7.) * .03 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uFire; varying vec2 vUv; void main(){ float x = abs(vUv.x * 2. - 1.); float a = (1. - smoothstep(.15, 1. - vUv.y * .75, x)) * (1. - smoothstep(.5, 1., vUv.y)) * (.5 + .5 * uFire);
      vec3 c = mix(vec3(3., 2.2, 1.), vec3(2.2, .7, .16), smoothstep(.0, .8, x + vUv.y * .6)); c = mix(vec3(.5, .8, 2.2), c, smoothstep(.0, .18, vUv.y)); gl_FragColor = vec4(c * a, 1.); }`,
  }));
  const flame = new Geo();
  for (const sx of [-0.17, 0.17]) for (const a of [0.4, 1.97]) {
    const [dx, dz] = [Math.cos(a) * 0.24, Math.sin(a) * 0.24];
    const y = TOP + 0.2;
    flame.quad([[sx - dx, y, -dz], [sx + dx, y, dz], [sx + dx, y + 1.5, dz], [sx - dx, y + 1.5, -dz]], [[0, 0], [1, 0], [1, 1], [0, 1]], ['#ffffff'], [1]);
  }
  const fire = mesh(keep(flame.build()), flameMat);
  fire.renderOrder = 2;
  group.scale.setScalar(o.scale ?? 1);
  scene.add(group);

  let night = false;
  const phase = o.gores.length * 1.7 + (o.scale ?? 1) * 5 + o.gores[0]!.charCodeAt(1) * 0.13;
  const world = new Vector3();
  return {
    group,
    put(x, y, z, ry, t) {
      group.position.set(x, y, z);
      group.rotation.set(Math.sin(t * 0.7 + phase) * 0.012, ry, Math.sin(t * 0.53 + phase * 2) * 0.016);
      group.updateMatrixWorld();
      // 每七秒點一次火
      const u = (t + phase) % 7;
      const on = Math.min(1, u / 0.25) * Math.min(1, Math.max(0, (1.9 - u) / 0.7));
      burn.value = on * (0.9 + 0.1 * Math.sin(t * 31));
      // 火關掉以後，球裡的光慢慢暗下來
      const warm = u < 1.2 ? Math.min(1, u / 0.35) : Math.exp(-(u - 1.2) * 0.9);
      glow.value = night ? 0.55 + 0.75 * warm : 0.1 + 0.07 * warm;
    },
    at: (x, y, z) => world.set(x, y, z).applyMatrix4(group.matrixWorld),
    setNight(v) { night = v; },
    fire: () => burn.value,
  };
}
function paintTo(hex: string, out: number[]): void {
  shade.set(hex);
  out.push(shade.r, shade.g, shade.b);
}
