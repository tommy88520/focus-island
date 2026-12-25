// 立體實景的路線：每張地圖都是「一條路」（公尺）。x 往右、y 往上、z 往鏡頭；s 是沿著路走了幾公尺、lat 是往右偏多少。
import { CatmullRomCurve3, Vector3 } from 'three';

export interface Frame { x: number; z: number; tx: number; tz: number }
export interface Near { s: number; lat: number; dist: number }
export interface Path {
  LENGTH: number;
  heightAt: (s: number) => number;
  // s 那一點的位置和前進方向；超出頭尾就沿著直線延伸
  frameAt: (s: number) => Frame;
  // 路的座標 → 世界座標
  toWorld: (s: number, lat: number) => { x: number; z: number };
  nearest: (x: number, z: number) => Near;
  // 平地的半寬
  halfWidth: (s: number) => number;
  // 地面高度（路兩邊的地形）
  groundAt: (x: number, z: number, near?: Near) => number;
}
export interface PathDef {
  points: readonly (readonly [number, number])[];
  // 高度：[s, 公尺]，中間直線連起來
  profile: readonly (readonly [number, number])[];
  halfWidth: (s: number) => number;
  // base 是路面高度，d 是離平地邊緣多遠（大於 0）
  slope: (at: { x: number; z: number; near: Near; base: number; d: number; length: number }) => number;
}

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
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

const N = 700;
export function makePath(def: PathDef): Path {
  const curve = new CatmullRomCurve3(def.points.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
  const LENGTH = curve.getLength();
  const samples = curve.getSpacedPoints(N).map((p) => ({ x: p.x, z: p.z }));
  function heightAt(s: number): number {
    for (let i = 1; i < def.profile.length; i += 1) {
      const [s1, h1] = def.profile[i]!;
      const [s0, h0] = def.profile[i - 1]!;
      if (s <= s1) return h0 + ((h1 - h0) * Math.max(0, s - s0)) / (s1 - s0);
    }
    return def.profile[def.profile.length - 1]![1];
  }
  function frameAt(s: number): Frame {
    const k = Math.min(N - 1, Math.max(0, Math.floor((s / LENGTH) * N)));
    const a = samples[k]!;
    const b = samples[k + 1]!;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const tx = (b.x - a.x) / len;
    const tz = (b.z - a.z) / len;
    const d = s - (k / N) * LENGTH;
    return { x: a.x + tx * d, z: a.z + tz * d, tx, tz };
  }
  function toWorld(s: number, lat: number): { x: number; z: number } {
    const f = frameAt(s);
    return { x: f.x - f.tz * lat, z: f.z + f.tx * lat };
  }

  function nearest(x: number, z: number): Near {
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
  const { halfWidth } = def;
  function groundAt(x: number, z: number, near = nearest(x, z)): number {
    const base = heightAt(near.s) - 0.1;
    const d = Math.max(0, near.dist - halfWidth(near.s));
    return d <= 0 ? base : def.slope({ x, z, near, base, d, length: LENGTH });
  }
  return { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt };
}
