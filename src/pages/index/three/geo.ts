// 立體實景的造型工具：把方塊、圓柱、片、小方塊（voxel）收集成一整塊網格，一種貼圖畫一次就好。
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

const tmp = new Vector3();
const col = new Color();
type V3 = readonly [number, number, number];

export interface BoxOpts {
  color: string;
  // 底下的顏色乘多少（假的環境光遮蔽）
  ao?: number;
  top?: string;
  // 木紋沿著長邊走：貼圖轉 90 度
  along?: boolean;
  noBottom?: boolean;
}

export class Geo {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  private rand = 1;
  m = new Matrix4();

  get empty(): boolean {
    return !this.idx.length;
  }

  // perMeter：貼圖一公尺重複幾次
  constructor(private perMeter = 1) {}

  at(x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): this {
    this.m.makeRotationY(ry).setPosition(x, y, z);
    if (rx) this.m.multiply(new Matrix4().makeRotationX(rx));
    if (rz) this.m.multiply(new Matrix4().makeRotationZ(rz));
    return this;
  }

  private nextUv(): [number, number] {
    this.rand = (this.rand * 16807) % 2147483647;
    return [Math.floor((this.rand % 997) / 997 * 32) / 32, Math.floor((this.rand % 691) / 691 * 32) / 32];
  }

  // 四個角逆時針；normal 不給就用面的方向
  quad(p: readonly [V3, V3, V3, V3], uv: readonly [number, number][], colors: readonly string[], shade: readonly number[], normal?: V3, world = false): void {
    const base = this.pos.length / 3;
    let n: Vector3;
    if (normal) n = new Vector3(...normal);
    else {
      const a = new Vector3(...p[0]);
      n = new Vector3(...p[1]).sub(a).cross(new Vector3(...p[3]).sub(a)).normalize();
    }
    if (!world) n.transformDirection(this.m);
    p.forEach((v, i) => {
      tmp.set(...v);
      if (!world) tmp.applyMatrix4(this.m);
      this.pos.push(tmp.x, tmp.y, tmp.z);
      this.nor.push(n.x, n.y, n.z);
      this.uv.push(uv[i]![0], uv[i]![1]);
      col.set(colors[i % colors.length]!);
      const k = shade[i % shade.length]!;
      this.col.push(col.r * k, col.g * k, col.b * k);
    });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // 中心在 (x, y, z) 的方塊（在 m 的座標裡）
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts): void {
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2];
    const ao = o.ao ?? 1;
    const k = this.perMeter;
    const face = (p: readonly [V3, V3, V3, V3], fw: number, fh: number, color: string, shade: number[]) => {
      const [u, v] = this.nextUv();
      const a = fw * k;
      const b = fh * k;
      this.quad(p, o.along ? [[u, v], [u, v + a], [u + b, v + a], [u + b, v]] : [[u, v], [u + a, v], [u + a, v + b], [u, v + b]], [color], shade);
    };
    const side = [ao, ao, 1, 1];
    face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], w, h, o.color, side);
    face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], w, h, o.color, side);
    face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], d, h, o.color, side);
    face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], d, h, o.color, side);
    face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], w, d, o.top ?? o.color, [1]);
    if (!o.noBottom) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], w, d, o.color, [ao]);
  }

  // 直立的圓柱：底在 y0
  cyl(x: number, y0: number, z: number, r0: number, r1: number, h: number, n: number, color: string, ao = 1, topColor?: string): void {
    const [u, v] = this.nextUv();
    const k = this.perMeter;
    const around = Math.max(1, Math.round(2 * Math.PI * r0 * k * 4) / 4);
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const p = (a: number, r: number, y: number): V3 => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
      const base = this.pos.length / 3;
      this.quad([p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y0 + h), p(a0, r1, y0 + h)],
        [[u + (i / n) * around, v], [u + ((i + 1) / n) * around, v], [u + ((i + 1) / n) * around, v + h * k], [u + (i / n) * around, v + h * k]], [color], [ao, ao, 1, 1]);
      // 圓柱的法線是平滑的
      [a0, a1, a1, a0].forEach((a, j) => {
        tmp.set(Math.sin(a), 0, Math.cos(a)).transformDirection(this.m);
        const o = (base + j) * 3;
        this.nor[o] = tmp.x;
        this.nor[o + 1] = tmp.y;
        this.nor[o + 2] = tmp.z;
      });
      if (topColor) this.quad([p(a0, r1, y0 + h), p(a1, r1, y0 + h), [x, y0 + h, z], [x, y0 + h, z]], [[u, v], [u + r1 * k, v], [u, v + r1 * k], [u, v + r1 * k]], [topColor], [1], [0, 1, 0]);
    }
  }

  // 小方塊堆的造型：at 回傳顏色或 null（空的），只畫露在外面的面
  voxels(n: V3, size: number, origin: V3, at: (x: number, y: number, z: number) => string | null): void {
    const [nx, ny, nz] = n;
    const grid: (string | null)[] = [];
    const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) grid.push(at(origin[0] + (i + 0.5) * size, origin[1] + (j + 0.5) * size, origin[2] + (k + 0.5) * size));
    const full = (i: number, j: number, k: number) => i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz && grid[id(i, j, k)] !== null;
    for (let k = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) {
      const color = grid[id(i, j, k)];
      if (!color) continue;
      const [x0, y0, z0] = [origin[0] + i * size, origin[1] + j * size, origin[2] + k * size];
      const [x1, y1, z1] = [x0 + size, y0 + size, z0 + size];
      const uv: [number, number][] = [[(i % 32) / 32, (j % 32) / 32], [((i % 32) + 1) / 32, (j % 32) / 32], [((i % 32) + 1) / 32, ((j % 32) + 1) / 32], [(i % 32) / 32, ((j % 32) + 1) / 32]];
      const f = (p: readonly [V3, V3, V3, V3], s: number) => this.quad(p, uv, [color], [s]);
      // 每顆的明暗差一點點
      const s = 0.94 + ((i * 7 + j * 13 + k * 5) % 5) * 0.03;
      if (!full(i, j, k + 1)) f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], s);
      if (!full(i, j, k - 1)) f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], s);
      if (!full(i + 1, j, k)) f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], s);
      if (!full(i - 1, j, k)) f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], s);
      if (!full(i, j + 1, k)) f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], s);
      if (!full(i, j - 1, k)) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], s * 0.8);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}
