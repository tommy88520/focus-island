// 立體實景共用的摩天輪：會轉的輪子、永遠保持水平的車廂、一段段變色的 LED、中間的數字時鐘，可以搭。
// 用法：const wheel = ferrisWheel(kit, { x, y, z, ry, hub, rim, arm, cabins, turn, clock, title })；wheel.ride 放進 Built.rides，
// update 裡叫 wheel.update(t)，setNight 裡叫 wheel.setNight(night)；要倒映在水面的話把 wheel.meshes 交給 canal.ts 的 mirrored。
// 座標：正面朝 +z（ry 轉），輪子在 x-y 平面上轉；坐在裡面的人背對正面、往外（-z）看，所以前面不會有輪子擋著。
import { CanvasTexture, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Line3, LinearMipmapLinearFilter, Matrix4, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, Object3D, SRGBColorSpace, ShaderMaterial, Vector3, type Camera, type Mesh } from 'three';
import { limb } from './build';
import type { Kit, Ride } from './engine';
import { Geo } from './geo';
import { woodTexture } from './textures';

export interface WheelOptions {
  // 地面上的中心、正面朝哪邊
  x: number; y: number; z: number; ry: number;
  // 軸心離地多高、輪圈的半徑、車廂中心離軸心多遠
  hub: number; rim: number; arm: number;
  cabins: number;
  // 轉一圈幾秒
  turn: number;
  // 車廂的顏色（照順序輪流）
  colors: readonly string[];
  // 中間的時鐘顯示什麼（預設沒有時鐘）、下面一行小字
  clock?: () => string;
  title?: string;
  // 腳往兩旁、往前後張開多遠
  wide?: number; deep?: number;
  // 上車的地方（摩天輪的座標：a 往右、b 往正面）
  board: { a: number; b: number; r?: number };
  // 上去的時候往左看、下來的時候往右看，最多轉多少（弧度）
  pan?: number;
  // 最高點往右轉多少（弧度）：朝最好看的那一邊
  top?: number;
}
export const CABIN = { floor: -1.05, seat: -0.6, r: 0.98 } as const;
type V3 = [number, number, number];
const STEEL = '#f1f4f7';
const UV1: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
// 一根桿子；畫完把座標放回原點
function rod(g: Geo, a: V3, b: V3, r0: number, r1: number, color: string): void {
  limb(g, new Vector3(...a), new Vector3(...b), r0, r1, color);
  g.at(0, 0, 0);
}

// ── 七段數字的時鐘 ──
const SEG: Record<string, number> = { 0: 0b1110111, 1: 0b0010010, 2: 0b1011101, 3: 0b1011011, 4: 0b0111010, 5: 0b1101011, 6: 0b1101111, 7: 0b1010010, 8: 0b1111111, 9: 0b1111011 };
function paintClock(c: CanvasRenderingContext2D, text: string, title: string): void {
  const disc = (r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); };
  c.clearRect(0, 0, 256, 256);
  disc(127, '#eef2f6'); disc(117, '#aeb8c4'); disc(113, '#121826');
  const digit = (ch: string, x: number) => {
    const bits = SEG[ch];
    if (bits === undefined) { c.fillStyle = '#8dffbe'; c.fillRect(x + 3, 108, 8, 8); c.fillRect(x + 3, 132, 8, 8); return; }
    // 上、左上、右上、中、左下、右下、下
    const parts = [[4, 0, 26, 7], [0, 4, 7, 27], [27, 4, 7, 27], [4, 29, 26, 7], [0, 35, 7, 27], [27, 35, 7, 27], [4, 58, 26, 7]] as const;
    parts.forEach(([dx, dy, w, h], i) => { c.fillStyle = bits & (1 << (6 - i)) ? '#8dffbe' : '#1b2836'; c.fillRect(x + dx, 92 + dy, w, h); });
  };
  let x = 128 - (text.length === 5 ? 90 : text.length * 21);
  for (const ch of text) { digit(ch, x); x += ch === ':' ? 18 : 41; }
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '800 17px "Noto Sans TC", "PingFang TC", "Hiragino Sans", sans-serif';
  c.fillText(title, 128, 184, 176);
}

export function ferrisWheel(kit: Kit, o: WheelOptions) {
  const { add, keep, building, scene } = kit;
  const { hub, rim, arm, cabins: N } = o;
  const [wide, deep] = [o.wide ?? hub * 0.42, o.deep ?? hub * 0.26];
  const base = new Matrix4().makeRotationY(o.ry).setPosition(o.x, o.y, o.z);
  const world = (a: number, y: number, b: number) => new Vector3(a, y, b).applyMatrix4(base);

  // 橫躺在軸心上的圓柱
  const drum = (g: Geo, z0: number, z1: number, r: number, color: string) => { const p = world(0, hub, z0); g.at(p.x, p.y, p.z, o.ry, Math.PI / 2); g.cyl(0, 0, 0, r, r, z1 - z0, 32, color, 1); };

  // ═══ 不會動的：腳、軸、地上的基座 ═══
  const legs = new Geo();
  const foot = new Geo(0.5);
  for (const b of [-1, 1]) {
    for (const a of [-1, 1]) {
      limb(legs, world(a * 0.5, hub - 0.4, b * 1.75), world(a * wide, 0.5, b * deep), 0.3, 0.42, STEEL);
      const p = world(a * wide, 0, b * deep);
      foot.at(p.x, o.y, p.z, o.ry);
      foot.box(0, 0.3, 0, 1.7, 0.6, 1.7, { color: '#cfd4da', ao: 0.8 });
      foot.box(0, 0.68, 0, 1.15, 0.18, 1.15, { color: '#e6eaee' });
      kit.solid.push({ x: p.x, z: p.z, r: 1.15 });
    }
    // 兩根橫樑
    for (const k of [0.3, 0.62]) { const q = (s: number) => world(s * (0.5 + (wide - 0.5) * (1 - k)), 0.5 + (hub - 0.9) * k, b * (1.75 + (deep - 1.75) * (1 - k))); limb(legs, q(-1), q(1), 0.13, 0.13, STEEL); }
  }
  drum(legs, -2.1, 2.1, 0.95, '#d6dce3');
  const legMesh = add(legs.build(), building(null, { side: DoubleSide }));
  const footMesh = add(foot.build(), building(null));

  // ═══ 轉的：兩圈輪圈、內圈、輻條、撐車廂的短臂 ═══
  const rot = new Geo();
  const led = new Geo();
  const tags: number[] = [];
  const at = (u: number, r: number, z: number): V3 => [Math.sin(u * Math.PI * 2) * r, -Math.cos(u * Math.PI * 2) * r, z];
  rot.at(0, 0, 0);
  led.at(0, 0, 0);
  // 一條燈：u 是角度（0～1）、r 是離軸心多遠（0～1），給 shader 算顏色
  const glow = (p: [V3, V3, V3, V3], tag: [number, number][]) => { led.quad(p, UV1, ['#ffffff'], [1]); for (const [u, r] of tag) tags.push(u, r); };
  const RIMS = 120;
  const Z = 0.95;
  for (let i = 0; i < RIMS; i += 1) {
    const [u, v] = [i / RIMS, (i + 1) / RIMS];
    for (const z of [-Z, Z]) {
      const s = Math.sign(z);
      const band = (r0: number, r1: number, d: number, col: string) => {
        rot.quad([at(u, r1, z - d), at(v, r1, z - d), at(v, r1, z + d), at(u, r1, z + d)], UV1, [col], [1]);
        rot.quad([at(u, r0, z - d), at(v, r0, z - d), at(v, r0, z + d), at(u, r0, z + d)], UV1, [col], [0.78]);
        for (const q of [-d, d]) rot.quad([at(u, r0, z + q), at(v, r0, z + q), at(v, r1, z + q), at(u, r1, z + q)], UV1, [col], [0.94], [0, 0, Math.sign(q)]);
      };
      band(rim - 0.26, rim, 0.12, STEEL);
      band(rim - 1.3, rim - 1.16, 0.07, '#dfe5ea');
      if (i % 2 === 0) band(rim * 0.52 - 0.08, rim * 0.52, 0.06, '#dfe5ea');
      glow([at(u, rim - 0.36, z + s * 0.14), at(v, rim - 0.36, z + s * 0.14), at(v, rim + 0.1, z + s * 0.14), at(u, rim + 0.1, z + s * 0.14)], [[u, 1], [v, 1], [v, 1], [u, 1]]);
      // 兩圈中間的斜撐
      if (i % 2 === 0) { const w = (i + 2) / RIMS; const [a, b] = i % 4 ? [rim - 0.26, rim - 1.16] : [rim - 1.16, rim - 0.26]; rod(rot, at(u, a, z), at(w, b, z), 0.035, 0.035, '#dfe5ea'); }
    }
    if (i % 4 === 0) rod(rot, at(u, rim - 0.13, -Z), at(u, rim - 0.13, Z), 0.05, 0.05, '#dfe5ea');
  }
  for (let i = 0; i < N; i += 1) {
    const u = i / N;
    for (const s of [-1, 1]) {
      const [p, q] = [at(u, 1.5, s * 1.45), at(u, rim - 0.2, s * Z)];
      rod(rot, p, q, 0.05, 0.05, '#e6ebf0');
      // 輻條上的燈：一片細細的，朝外
      const [ca, sa] = [Math.cos(u * Math.PI * 2) * 0.1, Math.sin(u * Math.PI * 2) * 0.1];
      const [p0, q0] = [at(u, 4.4, s * 1.42), at(u, rim - 1.4, s * 1.06)];
      glow([[p0[0] - ca, p0[1] - sa, p0[2]], [p0[0] + ca, p0[1] + sa, p0[2]], [q0[0] + ca, q0[1] + sa, q0[2]], [q0[0] - ca, q0[1] - sa, q0[2]]], [[u, 4.4 / rim], [u, 4.4 / rim], [u, 0.92], [u, 0.92]]);
      // 短臂：只到車廂外面，不伸進去
      for (const e of [-0.011, 0.011]) rod(rot, at(u + e, rim, s * Z), at(u, arm - 1.2, s * 0.32), 0.055, 0.055, STEEL);
    }
    rod(rot, at(u, arm - 1.2, -0.45), at(u, arm - 1.2, 0.45), 0.1, 0.1, '#c3cbd4');
  }
  for (const s of [-1, 1]) { rot.at(0, 0, s > 0 ? 1.2 : -1.6, 0, Math.PI / 2); rot.cyl(0, 0, 0, 1.75, 1.75, 0.4, 24, '#dfe5ea', 1, '#c3cbd4'); }
  rot.at(0, 0, 0);
  const moving = <T extends Mesh>(m: T): T => { m.userData.moves = true; m.frustumCulled = false; return m; };
  const rotMat = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  const rotMesh = moving(add(rot.build(), rotMat, false));
  const ledGeo = led.build();
  ledGeo.setAttribute('aLed', new Float32BufferAttribute(tags, 2));
  // LED：照時間換花樣（一圈彩虹、一圈圈往外、六瓣、金白閃爍）
  const ledMat = keep(new ShaderMaterial({
    side: DoubleSide, fog: false,
    uniforms: { uTime: kit.time, uOn: { value: 0 } },
    vertexShader: 'attribute vec2 aLed; varying vec2 vL; varying vec2 vU; void main(){ vL = aLed; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uOn; varying vec2 vL; varying vec2 vU;
      vec3 hue(float h){ return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
      float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 look(float k){
        float u = vL.x, r = vL.y, t = uTime;
        if (k < .5) return mix(vec3(1.), hue(u + t * .1 + r * .15), .86);
        if (k < 1.5) { float w = fract(r * 1.6 - t * .22); return mix(hue(.52 + r * .22 + sin(t * .3) * .1), vec3(1., .96, .9), smoothstep(.75, 1., w)) * (.45 + .75 * w); }
        if (k < 2.5) { float p = step(.5, fract(u * 6. + t * .06)); return mix(vec3(1., .3, .62), vec3(.25, .72, 1.), p) * (.72 + .4 * sin(r * 9. - t * 2.)); }
        float s = rnd(vec2(floor(u * 180.), floor(r * 14.)) + floor(t * 3. + rnd(vec2(floor(u * 180.), 3.)) * 3.));
        return mix(vec3(1., .74, .3), vec3(1., .97, .9), s) * (.55 + .7 * step(.6, s));
      }
      void main(){
        float q = uTime / 15.; float k = mod(floor(q), 4.);
        vec3 c = mix(look(k), look(mod(k + 1., 4.)), smoothstep(.9, 1., fract(q)));
        gl_FragColor = vec4(mix(vec3(.8, .84, .88), c * 1.3, uOn), 1.);
      }`,
  }));
  const ledMesh = moving(add(ledGeo, ledMat, false, false));

  // ═══ 車廂：下半截有顏色、上面是大窗，四根細柱子靠兩旁，正前方和正後方是空的 ═══
  const [shell, trim, roof] = [new Geo(), new Geo(1.2), new Geo()];
  for (const g of [shell, trim, roof]) g.at(0, 0, 0);
  const R = CABIN.r;
  const SIDES = 16;
  const ring = (k: number, r: number, y: number): V3 => { const a = ((k + 0.5) / SIDES) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  // 矮牆：兩旁高、前後低
  const wall = (k: number) => { const a = ((k + 0.5) / SIDES) * Math.PI * 2; return -0.36 + 0.2 * Math.sin(a) ** 2; };
  for (let i = 0; i < SIDES; i += 1) {
    const col = i % 4 === 1 ? '#ffffff' : '#f4f4f4';
    shell.quad([ring(i, R * 0.8, CABIN.floor - 0.14), ring(i + 1, R * 0.8, CABIN.floor - 0.14), ring(i + 1, R, CABIN.floor + 0.18), ring(i, R, CABIN.floor + 0.18)], UV1, [col], [0.74, 0.74, 0.9, 0.9]);
    shell.quad([ring(i, R, CABIN.floor + 0.18), ring(i + 1, R, CABIN.floor + 0.18), ring(i + 1, R, wall(i + 1)), ring(i, R, wall(i))], UV1, [col], [0.92, 0.92, 1, 1]);
    trim.quad([ring(i, 0, CABIN.floor), ring(i, 0, CABIN.floor), ring(i, R * 0.95, CABIN.floor), ring(i + 1, R * 0.95, CABIN.floor)], UV1, ['#b98a5c'], [0.9], [0, 1, 0]);
    trim.quad([ring(i, R * 0.8, CABIN.floor - 0.14), ring(i + 1, R * 0.8, CABIN.floor - 0.14), ring(i, 0, CABIN.floor - 0.2), ring(i, 0, CABIN.floor - 0.2)], UV1, ['#aab2bb'], [0.7], [0, -1, 0]);
    // 內側、窗台的邊
    trim.quad([ring(i + 1, R * 0.95, CABIN.floor), ring(i, R * 0.95, CABIN.floor), ring(i, R * 0.95, wall(i)), ring(i + 1, R * 0.95, wall(i + 1))], UV1, ['#efe9dc'], [0.8, 0.8, 1, 1]);
    rod(trim, ring(i, R * 0.985, wall(i)), ring(i + 1, R * 0.985, wall(i + 1)), 0.035, 0.035, '#ffffff');
    // 屋簷和柱子跟屋頂一起：自己坐的那個不畫，風景才不會被切斷
    rod(roof, ring(i, R * 0.985, 0.9), ring(i + 1, R * 0.985, 0.9), 0.035, 0.035, '#ffffff');
    roof.quad([ring(i, R * 1.05, 0.9), ring(i + 1, R * 1.05, 0.9), ring(i + 1, R * 0.62, 1.16), ring(i, R * 0.62, 1.16)], UV1, [col], [0.92, 0.92, 1, 1]);
    roof.quad([ring(i, R * 0.62, 1.16), ring(i + 1, R * 0.62, 1.16), [0, 1.24, 0], [0, 1.24, 0]], UV1, [col], [1], [0, 1, 0]);
    roof.quad([ring(i, R * 1.05, 0.9), ring(i + 1, R * 1.05, 0.9), [0, 0.92, 0], [0, 0.92, 0]], UV1, ['#d8d2c4'], [0.8], [0, -1, 0]);
  }
  for (const a of [-1, 1]) for (const b of [-0.42, 0.42]) rod(roof, [a * R * 0.9, -0.2, b * R], [a * R * 0.9, 0.92, b * R], 0.028, 0.028, '#ffffff');
  // 兩張面對面的木椅
  for (const b of [-0.5, 0.5]) { trim.box(0, CABIN.seat - 0.05, b, 1.3, 0.07, 0.42, { color: '#d8a46a', along: true }); trim.box(0, CABIN.floor + 0.18, b, 1.1, 0.34, 0.3, { color: '#8f6848', ao: 0.7 }); }
  const many = (g: Geo, m: MeshLambertMaterial) => { const x = new InstancedMesh(keep(g.build()), m, N); x.receiveShadow = false; scene.add(x); keep(x); return moving(x); };
  const warm = { emissive: new Color('#ffb060'), emissiveIntensity: 0 };
  const shellMat = keep(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  const trimMat = keep(new MeshLambertMaterial({ map: keep(woodTexture()), vertexColors: true, side: DoubleSide, ...warm }));
  const [shells, trims, roofs] = [many(shell, shellMat), many(trim, trimMat), many(roof, shellMat)];
  const tint = new Color();
  for (let k = 0; k < N; k += 1) { tint.set(o.colors[k % o.colors.length]!); shells.setColorAt(k, tint); roofs.setColorAt(k, tint); }

  // ═══ 中間的時鐘（不跟著轉，前後各一面）═══
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const face = keep(new CanvasTexture(canvas));
  face.colorSpace = SRGBColorSpace;
  face.magFilter = NearestFilter;
  face.minFilter = LinearMipmapLinearFilter;
  face.anisotropy = 4;
  const clockMat = keep(new MeshBasicMaterial({ map: face, alphaTest: 0.5 }));
  let shown = '';
  const meshes: Mesh[] = [legMesh, footMesh, rotMesh, ledMesh, shells, trims, roofs];
  if (o.clock) {
    const g = new Geo();
    const S = 3.9;
    for (const [b, turn] of [[2.2, 0], [-2.2, Math.PI]] as const) { const p = world(0, hub, b); g.at(p.x, p.y, p.z, o.ry + turn); g.quad([[-S, -S, 0], [S, -S, 0], [S, S, 0], [-S, S, 0]], UV1, ['#ffffff'], [1]); }
    meshes.push(add(g.build(), clockMat, false, false));
    // 時鐘的厚度
    const rimG = new Geo();
    drum(rimG, -2.15, 2.15, S * 0.985, '#c9d1da');
    meshes.push(moving(add(rimG.build(), rotMat, false)));
  }

  // ═══ 時刻 ═══
  // 第 k 個車廂轉到哪：0 在最下面，先往左上去（從正面看是順時針）
  const angle = (k: number, t: number) => ((((t / o.turn + k / N) % 1) + 1) % 1) * Math.PI * 2;
  const cabinAt = (k: number, t: number, out = new Vector3()) => { const a = angle(k, t); return out.set(-Math.sin(a) * arm, hub - Math.cos(a) * arm, 0).applyMatrix4(base); };
  // 正在經過底下的那個（離最低點最近）
  const lowest = (t: number) => { let best = 0; let d = 9; for (let k = 0; k < N; k += 1) { const a = angle(k, t); const q = Math.min(a, Math.PI * 2 - a); if (q < d) { d = q; best = k; } } return best; };
  const spot = new Vector3();
  let mine = -1;
  const b0 = world(o.board.a, 0, o.board.b);
  let facing = 0;
  const view = { dist: 3, up: 1.2, aim: 0.86 };
  const ride: Ride = {
    emoji: '🎡',
    title: { 'zh-TW': '搭摩天輪', 'en-US': 'Ride the Ferris wheel' },
    board: { x: b0.x, z: b0.z, r: o.board.r ?? 2.6, up: 2.6 },
    // 車廂一個接一個經過，永遠有一個在底下；人在外面的時候才會問，順便忘掉上次坐的那個
    ready: () => { mine = -1; return true; },
    seat(t) {
      if (mine < 0) mine = lowest(t);
      cabinAt(mine, t, spot);
      const a = angle(mine, t);
      // 越高越往下看，才看得到底下的水面和岸邊的燈；快到最高點時轉向 top 那邊
      const high = (1 - Math.cos(a)) / 2;
      view.up = 1.2 + 0.75 * high;
      view.aim = 0.86 + 0.26 * high;
      view.dist = 3 - 0.25 * high;
      facing = -o.ry - (o.pan ?? 0.34) * Math.sin(a) + (o.top ?? 0) * high ** 3;
      return { x: spot.x - Math.sin(facing) * 0.42, y: spot.y + CABIN.seat, z: spot.z + Math.cos(facing) * 0.42, heading: facing };
    },
    view,
  };

  const dummy = new Object3D();
  const spin = new Matrix4();
  const line = new Line3();
  const [self, foot3] = [new Vector3(), new Vector3()];
  return {
    ride,
    meshes,
    cabinAt,
    // 有人坐的是第幾個車廂（沒有是 -1）
    riding: () => mine,
    // 有給鏡頭的話，搭乘時擋在鏡頭和自己中間的車廂先不畫
    update(t: number, camera?: Camera) {
      const seen = mine >= 0 && camera ? cabinAt(mine, t, self) && line.set(camera.position, self) : null;
      spin.makeRotationZ(-(t / o.turn) * Math.PI * 2).setPosition(0, hub, 0).premultiply(base);
      for (const m of [rotMesh, ledMesh]) { m.matrix.copy(spin); m.matrixWorldNeedsUpdate = true; }
      for (let k = 0; k < N; k += 1) {
        dummy.position.copy(cabinAt(k, t, spot));
        // 風吹一點點晃；有人坐的不晃
        // 自己坐的那個跟著人一起轉，大窗永遠在正前方
        dummy.rotation.set(0, k === mine ? -facing : o.ry, k === mine ? 0 : Math.sin(t * 1.1 + k * 1.7) * 0.022);
        const cover = seen && k !== mine && seen.closestPointToPoint(dummy.position, true, foot3).distanceTo(dummy.position) < 1.7 && dummy.position.distanceTo(self) > 1;
        dummy.scale.setScalar(cover ? 0.0001 : 1);
        dummy.updateMatrix();
        shells.setMatrixAt(k, dummy.matrix);
        trims.setMatrixAt(k, dummy.matrix);
        // 自己坐的那個不畫屋頂，才看得到天空
        if (k === mine) { dummy.scale.setScalar(0.0001); dummy.updateMatrix(); }
        roofs.setMatrixAt(k, dummy.matrix);
      }
      for (const m of [shells, trims, roofs]) m.instanceMatrix.needsUpdate = true;
      if (!o.clock || !ctx) return;
      const now = o.clock();
      if (now === shown) return;
      shown = now;
      paintClock(ctx, now, o.title ?? '');
      face.needsUpdate = true;
    },
    setNight(night: boolean) {
      ledMat.uniforms.uOn!.value = night ? 1 : 0;
      trimMat.emissiveIntensity = night ? 0.3 : 0;
      clockMat.color.setScalar(night ? 1.25 : 0.95);
    },
  };
}
export type FerrisWheel = ReturnType<typeof ferrisWheel>;
