// 立體實景共用的風力發電機：白色的塔、會轉的三片葉片（葉尖一段紅）、塔頂一閃一閃的航空警示紅燈。全部用 InstancedMesh，一整排五個 draw call、一座約 330 個三角形。
// 用法：const mill = turbines(kit, [{ x, y, z, hub: 30 }], { mirror: true })；update 裡叫 mill.update(t)，setNight 裡叫 mill.setNight(night)。
// mirror：也畫進 canal.ts 的水面倒影。ry 是葉片正面朝哪（0 朝 +z）；rate 一秒轉幾弧度、phase 一開始的角度（跟 2D 同一套數字就會同步）。
import { Color, CustomBlending, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, BufferGeometry, InstancedMesh, MeshLambertMaterial, Object3D, OneFactor, Points, ShaderMaterial, type BufferGeometry as Buffer } from 'three';
import { MIRROR } from './canal';
import type { Kit } from './engine';
import { Geo } from './geo';

export interface TurbineDef {
  x: number; y: number; z: number;
  // 輪轂離地多高；葉片預設是它的 0.56 倍
  hub: number;
  blade?: number;
  ry?: number;
  rate?: number;
  phase?: number;
}
export interface TurbineOptions {
  mirror?: boolean;
  color?: string;
  // 葉尖的警示帶（null 不畫）
  tip?: string | null;
  // 紅燈：一秒閃幾次、亮的比例（預設跟 2D 高美濕地一樣）
  blink?: number;
  duty?: number;
}
type V3 = [number, number, number];
const UV: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

// 塔：高 1，底在 0；底下一圈水泥基座
function towerGeometry(): Buffer {
  const g = new Geo();
  const N = 12;
  const R = [[0, 0.047], [0.012, 0.047], [0.0121, 0.036], [0.35, 0.031], [0.7, 0.025], [1, 0.0195]] as const;
  for (let j = 0; j + 1 < R.length; j += 1) g.cyl(0, R[j]![0], 0, R[j]![1], R[j + 1]![1], R[j + 1]![0] - R[j]![0], N, j < 2 ? '#c4c6c4' : '#ffffff');
  g.box(0, 0.045, 0.0345, 0.016, 0.034, 0.005, { color: '#8d979f' });
  return g.build();
}
// 機艙：輪轂高 1 的單位，正面朝 +z
function nacelleGeometry(): Buffer {
  const g = new Geo();
  g.box(0, 0.006, -0.032, 0.046, 0.044, 0.118, { color: '#ffffff', ao: 0.86 });
  g.box(0, 0.032, -0.036, 0.034, 0.01, 0.094, { color: '#f4f6f8' });
  g.box(0, 0.004, -0.092, 0.036, 0.034, 0.012, { color: '#ccd3d9' });
  g.box(0, 0.042, -0.07, 0.004, 0.018, 0.004, { color: '#8d979f' });
  g.box(0, 0.053, -0.07, 0.013, 0.011, 0.013, { color: '#a03028' });
  return g.build();
}
// 三片葉片：長 1，在 xy 平面上轉；根部圓、中間寬、尖端細，稍微扭一點
function rotorGeometry(tip: string | null): Buffer {
  const g = new Geo();
  const CUTS = [[0.02, 0.026, 0.022, 0], [0.09, 0.03, 0.02, 0.5], [0.2, 0.058, 0.013, 0.36], [0.42, 0.044, 0.009, 0.22], [0.68, 0.031, 0.006, 0.12], [0.84, 0.023, 0.004, 0.06], [0.92, 0.018, 0.003, 0.03], [1, 0.006, 0.002, 0]] as const;
  for (let b = 0; b < 3; b += 1) {
    const a = (b * Math.PI * 2) / 3;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    // r 沿著葉片、e 弦的方向（-1 後緣、1 前緣）、f 厚度
    const at = (k: number, e: number, f: number): V3 => {
      const [r, w, d, twist] = CUTS[k]!;
      const x = e * w * (e < 0 ? 1.15 : 0.6) * Math.cos(twist) + f * d * Math.sin(twist);
      const z = f * d * Math.cos(twist) - e * w * Math.sin(twist) * 0.7;
      return [x * c + r * s, r * c - x * s, z + 0.03 + r * r * 0.02];
    };
    for (let k = 0; k + 1 < CUTS.length; k += 1) {
      const color = tip && k === CUTS.length - 3 ? tip : '#ffffff';
      const ring: readonly (readonly [number, number])[] = [[-1, 0], [0, 1], [1, 0], [0, -1]];
      ring.forEach(([e, f], i) => {
        const [e1, f1] = ring[(i + 1) % 4]!;
        g.quad([at(k, e1, f1), at(k, e, f), at(k + 1, e, f), at(k + 1, e1, f1)], UV, [color], [i < 2 ? 1 : 0.82]);
      });
    }
  }
  // 中間的整流罩
  const N = 8;
  const R = [[0.034, 0], [0.036, 0.03], [0.026, 0.056], [0.002, 0.07]] as const;
  for (let j = 0; j + 1 < R.length; j += 1) for (let i = 0; i < N; i += 1) {
    const P = (q: number, k: number): V3 => { const v = (q / N) * Math.PI * 2; return [Math.cos(v) * R[k]![0], Math.sin(v) * R[k]![0], R[k]![1]]; };
    g.quad([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], UV, ['#f2f4f6'], [1]);
  }
  return g.build();
}

export function turbines(kit: Kit, defs: readonly TurbineDef[], o: TurbineOptions = {}) {
  const { scene, keep } = kit;
  const { blink = 0.8, duty = 0.66 } = o;
  const mat = keep(new MeshLambertMaterial({ vertexColors: true, color: o.color ?? '#ffffff', emissive: new Color('#000000'), side: DoubleSide }));
  const many = (g: Buffer) => {
    const m = keep(new InstancedMesh(keep(g), mat, defs.length));
    m.frustumCulled = false;
    m.userData.moves = true;
    if (o.mirror) m.layers.enable(MIRROR);
    scene.add(m);
    return m;
  };
  const [towers, heads, rotors] = [many(towerGeometry()), many(nacelleGeometry()), many(rotorGeometry(o.tip === undefined ? '#d8463a' : o.tip))];
  rotors.instanceMatrix.setUsage(DynamicDrawUsage);
  const dummy = new Object3D();
  dummy.rotation.order = 'YXZ';
  const lights: number[] = [];
  const list = defs.map((d, i) => {
    const ry = d.ry ?? 0;
    dummy.position.set(d.x, d.y, d.z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(d.hub);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
    dummy.position.y = d.y + d.hub;
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    const lamp = { x: d.x - Math.sin(ry) * d.hub * 0.07, y: d.y + d.hub * 1.06, z: d.z - Math.cos(ry) * d.hub * 0.07 };
    lights.push(lamp.x, lamp.y, lamp.z);
    return { x: d.x + Math.sin(ry) * d.hub * 0.018, y: d.y + d.hub * 1.006, z: d.z + Math.cos(ry) * d.hub * 0.018, ry, L: d.blade ?? d.hub * 0.56, rate: d.rate ?? 1.3 + (i % 3) * 0.18, phase: d.phase ?? i * 0.9, lamp };
  });
  // 紅燈：再遠也至少有幾個像素；只往上加亮度，水面的倒影才不會被蓋掉一塊
  const spots = keep(new BufferGeometry());
  spots.setAttribute('position', new Float32BufferAttribute(lights, 3));
  const lampMat = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor,
    uniforms: { uOn: { value: 0 }, uTint: { value: new Color(3.4, 0.34, 0.2) } },
    vertexShader: 'void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(1800. / max(1., -p.z), 8.5, 30.); }',
    fragmentShader: 'uniform float uOn; uniform vec3 uTint; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(uTint * uOn * (a * a * .55 + smoothstep(.36, .22, d)), 0.); }',
  }));
  const lamps = new Points(spots, lampMat);
  lamps.frustumCulled = false;
  lamps.visible = false;
  if (o.mirror) lamps.layers.enable(MIRROR);
  scene.add(lamps);
  return {
    meshes: [towers, heads, rotors, lamps] as const,
    // 每一座的紅燈在哪（要在水面拉長光用）
    lamps: list.map((d) => d.lamp),
    // 紅燈現在亮不亮
    lit: (t: number) => (t * blink) % 1 < duty,
    setNight(night: boolean) {
      lamps.visible = night;
      mat.emissive.set(night ? '#1c2444' : '#000000');
    },
    update(t: number) {
      list.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.ry, -(t * d.rate + d.phase));
        dummy.scale.setScalar(d.L);
        dummy.updateMatrix();
        rotors.setMatrixAt(i, dummy.matrix);
      });
      rotors.instanceMatrix.needsUpdate = true;
      lampMat.uniforms.uOn!.value = (t * blink) % 1 < duty ? 1 : 0.3;
    },
  };
}
export type Turbines = ReturnType<typeof turbines>;
