// 千本鳥居立體實景的路線和地形：一條往山上彎的參道（公尺），前面是廣場、中間是鳥居隧道、最上面是奧社的空地。
// 座標：x 往右、y 往上、z 往鏡頭（所以往山上走是 -z）。s 是沿著參道走了幾公尺。
import { CatmullRomCurve3, Vector3 } from 'three';

const POINTS: [number, number][] = [
  [0, 18], [0, 11], [0, 4], [1.4, -3], [2.8, -10], [1.6, -17.5], [-2.2, -24], [-4.6, -31], [-3.8, -38], [-1, -44], [0.2, -51], [0.2, -62],
];
const curve = new CatmullRomCurve3(POINTS.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
const N = 700;
export const LENGTH = curve.getLength();
const samples = curve.getSpacedPoints(N).map((p) => ({ x: p.x, z: p.z }));

// 隧道從哪裡開始、到哪裡結束；大鳥居、奧社在哪
export const TUNNEL = { from: 13.5, to: 62 };
export const GATE_S = 9.5;
export const SHRINE_S = LENGTH - 3.4;

// 高度：平的地方和石階輪流
const PROFILE: [number, number][] = [
  [0, 0], [12.4, 0], [16.6, 1.3], [22, 1.5], [29, 3.7], [35, 3.95], [44, 6.7], [49, 6.95], [59, 9.7], [63, 9.9], [200, 9.9],
];
export function heightAt(s: number): number {
  for (let i = 1; i < PROFILE.length; i += 1) {
    const [s1, h1] = PROFILE[i]!;
    const [s0, h0] = PROFILE[i - 1]!;
    if (s <= s1) return h0 + ((h1 - h0) * Math.max(0, s - s0)) / (s1 - s0);
  }
  return PROFILE[PROFILE.length - 1]![1];
}

export interface Frame { x: number; z: number; tx: number; tz: number }
// s 那一點的位置和前進方向；超出頭尾就沿著直線延伸
export function frameAt(s: number): Frame {
  const k = Math.min(N - 1, Math.max(0, Math.floor((s / LENGTH) * N)));
  const a = samples[k]!;
  const b = samples[k + 1]!;
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const tx = (b.x - a.x) / len;
  const tz = (b.z - a.z) / len;
  const d = s - (k / N) * LENGTH;
  return { x: a.x + tx * d, z: a.z + tz * d, tx, tz };
}
// 參道座標 → 世界座標：lat 往右是正
export function toWorld(s: number, lat: number): { x: number; z: number } {
  const f = frameAt(s);
  return { x: f.x - f.tz * lat, z: f.z + f.tx * lat };
}

export interface Near { s: number; lat: number; dist: number }
export function nearest(x: number, z: number): Near {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i <= N; i += 1) {
    const p = samples[i]!;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const p = samples[best]!;
  const q = best < N ? samples[best + 1]! : p;
  const o = best < N ? p : samples[best - 1]!;
  const len = Math.hypot(q.x - o.x, q.z - o.z) || 1;
  const tx = (q.x - o.x) / len;
  const tz = (q.z - o.z) / len;
  const dx = x - p.x;
  const dz = z - p.z;
  return { s: (best / N) * LENGTH + dx * tx + dz * tz, lat: -dx * tz + dz * tx, dist: Math.sqrt(bd) };
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// 平地的半寬：廣場、上面的空地比較寬
export function halfWidth(s: number): number {
  return 1.75 + 5.2 * (1 - smooth(8, 13, s)) + 4.9 * smooth(62, 66, s);
}

// 平滑的雜訊（值 -1～1）
function hash(ix: number, iz: number): number {
  const v = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
export function noise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz) * (1 - ux) + hash(ix + 1, iz) * ux;
  const b = hash(ix, iz + 1) * (1 - ux) + hash(ix + 1, iz + 1) * ux;
  return (a * (1 - uz) + b * uz) * 2 - 1;
}

// 地面高度：參道兩邊是山坡（左邊往上、右邊有高有低），奧社後面靠著山
export function groundAt(x: number, z: number, near = nearest(x, z)): number {
  const { s, lat, dist } = near;
  const base = heightAt(s) - 0.1;
  const d = Math.max(0, dist - halfWidth(s));
  if (d <= 0) return base;
  const k = smooth(0, 3.5, d);
  const left = 0.3 + 0.12 * Math.sin(s * 0.09);
  const right = -0.02 + 0.2 * Math.sin(s * 0.07 + 0.6);
  let slope = lat < 0 ? left : right;
  // 頭尾：廣場外面是平的，奧社後面是山
  const f = Math.abs(lat) / Math.max(0.01, dist);
  if (s > LENGTH - 1) slope = slope * f + 0.42 * (1 - f);
  if (s < 1) slope = slope * f * 0.6;
  return base + 0.16 * smooth(0, 0.7, d) + slope * d * k + noise(x * 0.35, z * 0.35) * 0.4 * k + noise(x * 1.1 + 9, z * 1.1) * 0.12 * k;
}
