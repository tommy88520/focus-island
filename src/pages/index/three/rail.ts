// 立體實景共用的鐵路：一條彎彎的線（makeLine）、照著線鋪道碴、枕木、鐵軌（layTrack）、把一節車放到線上（poseOn）。
// 窄軌（森林鐵路 0.76 公尺）是預設值，軌距、枕木、要不要道碴都可以換。
import { CatmullRomCurve3, Vector3 } from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Geo } from './geo';

type V3 = [number, number, number];
export interface LinePoint { x: number; y: number; z: number; tx: number; ty: number; tz: number }
export interface Line {
  LENGTH: number;
  // 沿著線走 d 公尺的位置和方向（超出頭尾沿直線延伸）；y 是道碴的頂面
  at: (d: number) => LinePoint;
  // 離線最近的那一點：走了幾公尺、多遠
  nearest: (x: number, z: number) => { d: number; dist: number };
}
// 枕木底到軌頂的高度：車輪踩在 y + RAIL_TOP
export const RAIL_TOP = 0.25;

export function makeLine(points: readonly (readonly [number, number, number])[], samples = 260): Line {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), false, 'centripetal');
  const LENGTH = curve.getLength();
  const at0 = curve.getSpacedPoints(samples);
  const at = (d: number): LinePoint => {
    const k = Math.min(samples - 1, Math.max(0, Math.floor((d / LENGTH) * samples)));
    const [a, b] = [at0[k]!, at0[k + 1]!];
    const len = a.distanceTo(b) || 1;
    // 方向也跟著慢慢轉，車子過彎才不會一格一格
    const c = at0[Math.min(samples, k + 2)]!;
    const u = Math.min(1, Math.max(0, (d / LENGTH) * samples - k));
    const dir = b.clone().sub(a).normalize().lerp(k + 2 <= samples ? c.clone().sub(b).normalize() : b.clone().sub(a).normalize(), u).normalize();
    const over = (d - (k / samples) * LENGTH) / len;
    return { x: a.x + (b.x - a.x) * over, y: a.y + (b.y - a.y) * over, z: a.z + (b.z - a.z) * over, tx: dir.x, ty: dir.y, tz: dir.z };
  };
  const nearest = (x: number, z: number) => {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i <= samples; i += 1) {
      const p = at0[i]!;
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    // 投影到前後那一小段，才不會一格一格的
    const [a, b] = best < samples ? [at0[best]!, at0[best + 1]!] : [at0[best - 1]!, at0[best]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
    const from = best < samples ? best : best - 1;
    const u = Math.min(1, Math.max(best > 0 && best < samples ? -1 : 0, k));
    return { d: ((from + u) / samples) * LENGTH, dist: Math.min(Math.sqrt(bd), Math.hypot(a.x + dx * u - x, a.z + dz * u - z)) };
  };
  return { LENGTH, at, nearest };
}

export interface TrackOptions {
  from?: number;
  to?: number;
  gauge?: number;
  // 枕木多長、隔多遠
  tie?: number;
  gap?: number;
  // 道碴的半寬（0＝不鋪，例如鐵軌嵌在街上）
  bed?: number;
  tones?: { tie: readonly string[]; rail: string; top: string; stone: string };
  seed?: number;
}
export interface TrackParts { stone: Geo; wood: Geo; steel: Geo }

export function layTrack(g: TrackParts, line: Line, o: TrackOptions = {}): void {
  const { from = 0, to = line.LENGTH, gauge = 0.76, tie = 1.5, gap = 0.62, bed = 1.25 } = o;
  const tones = o.tones ?? { tie: ['#6e5240', '#7c5f4a', '#5f4636', '#866a54'], rail: '#6a5a52', top: '#c6ccd2', stone: '#a39c92' };
  const r = seeded(o.seed ?? 762);
  // 道碴：上面平、兩邊斜下去
  if (bed > 0) {
    const n = Math.ceil((to - from) / 1.2);
    const rim = (k: number): V3[] => {
      const p = line.at(from + ((to - from) * k) / n);
      const wob = 0.06 * Math.sin(k * 2.3) + 0.04 * Math.sin(k * 5.1);
      return ([[-bed - 0.55 - wob, -0.42], [-bed + wob, 0.05], [bed + wob, 0.05], [bed + 0.55 - wob, -0.42]] as const).map(([lat, h]): V3 => [p.x - p.tz * lat, p.y + h, p.z + p.tx * lat]);
    };
    for (let k = 0; k < n; k += 1) {
      const [a, b] = [rim(k), rim(k + 1)];
      const v = k * 1.2 * 0.6;
      for (let i = 0; i < 3; i += 1) {
        const u = i * 0.9;
        g.stone.quad([a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [[u, v], [u + (i === 1 ? bed * 1.2 : 0.4), v], [u + (i === 1 ? bed * 1.2 : 0.4), v + 0.72], [u, v + 0.72]], [tones.stone], [i === 1 ? 0.92 : 0.72], undefined, true);
      }
    }
  }
  for (let d = from; d < to; d += gap) {
    const p = line.at(d);
    const turn = [Math.atan2(p.tx, p.tz) + (r() - 0.5) * 0.05, -Math.asin(p.ty)] as const;
    g.wood.at(p.x, p.y, p.z, ...turn);
    g.steel.at(p.x, p.y, p.z, ...turn);
    g.wood.box((r() - 0.5) * 0.06, 0.06, 0, tie + (r() - 0.5) * 0.12, 0.13, 0.2, { color: tones.tie[Math.floor(r() * tones.tie.length)]!, along: true, ao: 0.7, noBottom: true });
    // 道釘
    for (const s of [-1, 1]) g.steel.box((s * gauge) / 2, 0.14, 0, 0.2, 0.03, 0.12, { color: '#5c4a42', noBottom: true });
  }
  // 鐵軌：底、腰、頭（頭頂被車輪磨得亮亮的）
  const n = Math.ceil((to - from) / 0.8);
  for (const s of [-1, 1]) {
    const c = (s * (gauge + 0.05)) / 2;
    const prof: [number, number, string, number][] = [[-0.055, 0.12, tones.rail, 0.6], [-0.03, 0.15, tones.rail, 0.7], [-0.03, RAIL_TOP, tones.rail, 0.9], [0.03, RAIL_TOP, tones.top, 1], [0.03, 0.15, tones.rail, 0.9], [0.055, 0.12, tones.rail, 0.7]];
    const row = (k: number): V3[] => { const p = line.at(from + ((to - from) * k) / n); return prof.map(([x, y]): V3 => [p.x - p.tz * (c + x), p.y + y, p.z + p.tx * (c + x)]); };
    for (let k = 0; k < n; k += 1) {
      const [a, b] = [row(k), row(k + 1)];
      for (let i = 0; i < 5; i += 1) g.steel.quad([a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [[0, 0], [0.1, 0], [0.1, 0.8], [0, 0.8]], [i === 2 ? tones.top : tones.rail], [prof[i]![3]], undefined, true);
    }
  }
}

// 一節車放在線上：兩個轉向架在中心前後 half 公尺。face 1＝車頭朝 d 變大的方向
export function poseOn(line: Line, d: number, half: number, face: 1 | -1): { x: number; y: number; z: number; ry: number; rx: number } {
  const [a, b] = [line.at(d - half), line.at(d + half)];
  const [dx, dy, dz] = [(b.x - a.x) * face, (b.y - a.y) * face, (b.z - a.z) * face];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + RAIL_TOP, z: (a.z + b.z) / 2, ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, Math.hypot(dx, dz)) };
}
