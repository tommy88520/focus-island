// 鏡頭不鑽進東西裡：把路兩旁不會動的實心東西（牆、樹幹、柱子、屋頂）切成 0.3 公尺的小格子記下來，鏡頭要去的地方有東西就往人這邊靠。
// 進場之後一點一點算（每幀幾毫秒），算好之前鏡頭照舊。葉子、玻璃、煙霧、會動的東西不算。
import { InstancedMesh, Matrix4, Mesh, ShaderMaterial, Vector3, type Material, type Object3D, type Scene } from 'three';
import type { Path } from './path';

const CELL = 0.3;
// 路兩邊算到多遠、往上算到多高、地上多高以下的不算
const REACH = 11;
const TALL = 11;
const LOW = 0.45;
// 地面高度每格多大
const G = 0.9;

export interface Blocks {
  // 每幀叫一次，做 ms 毫秒；全部做完回 true
  work: (ms: number) => boolean;
  hit: (x: number, y: number, z: number) => boolean;
  // 從頭（from）到鏡頭想去的地方（to）：最遠能退幾公尺。through：中間有東西也沒關係，只看鏡頭那一點。roomy：鏡頭前面、兩旁也要空一點（轉頭看旁邊的時候，邊邊才不會有一根樹幹）。narrow：中間有細的東西擋著（樹幹、柱子）
  reach: (from: Vector3, to: Vector3, through: boolean, roomy?: boolean) => { d: number; narrow: boolean };
}

const solidMat = (m: Material) => m.visible && !m.transparent && !m.alphaTest && !(m instanceof ShaderMaterial) && m.depthWrite;

export function makeBlocks(scene: Scene, path: Path, stepY: (s: number) => number): Blocks {
  let [x0, x1, z0, z1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let s = 0; s <= path.LENGTH; s += 0.5) {
    const f = path.frameAt(s);
    const y = stepY(s);
    x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 -= REACH; x1 += REACH; z0 -= REACH; z1 += REACH; y0 -= 3; y1 += TALL;
  const [nx, ny, nz] = [Math.ceil((x1 - x0) / CELL), Math.ceil((y1 - y0) / CELL), Math.ceil((z1 - z0) / CELL)];
  const bits = new Uint32Array(((nx * ny * nz) >> 5) + 1);
  // 地面的高度（離路太遠的記 NaN＝不算）
  const [gx, gz] = [Math.ceil((x1 - x0) / G) + 1, Math.ceil((z1 - z0) / G) + 1];
  const floor = new Float32Array(gx * gz).fill(NaN);
  const floorAt = (x: number, z: number) => floor[Math.round((z - z0) / G) * gx + Math.round((x - x0) / G)] ?? NaN;

  function mark(x: number, y: number, z: number): void {
    const f = floorAt(x, z);
    if (!(y > f + LOW) || y >= y1 || y < y0 || x < x0 || x >= x1 || z < z0 || z >= z1) return;
    const i = (Math.floor((y - y0) / CELL) * nz + Math.floor((z - z0) / CELL)) * nx + Math.floor((x - x0) / CELL);
    bits[i >> 5]! |= 1 << (i & 31);
  }
  const [a, b, c, box] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  function triangle(): void {
    const [lx, hx, lz, hz, ly, hy] = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z), Math.min(a.y, b.y, c.y), Math.max(a.y, b.y, c.y)];
    if (hx < x0 || lx > x1 || hz < z0 || lz > z1 || hy < y0 || ly > y1) return;
    const size = Math.max(hx - lx, hy - ly, hz - lz);
    // 海面、遠山那種超大的不算
    if (size > 45) return;
    const n = Math.max(1, Math.ceil(size / (CELL * 0.8)));
    for (let i = 0; i <= n; i += 1) for (let j = 0; j <= n - i; j += 1) {
      const [u, v] = [i / n, j / n];
      const w = 1 - u - v;
      mark(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v);
    }
  }

  // 會動的：矩陣自己管的（kit.add 放的）卻一直說要重算，或標了 userData.moves
  const moving = new Set<Object3D>();
  let frames = 0;
  const wanted = (o: Object3D): o is Mesh => {
    if (!(o instanceof Mesh) || !o.visible || o.userData.moves || o.userData.ghost) return false;
    // 一群一群的（鹿、鳥、葉子）：每幀更新的不算，放好就不動的才算
    if (o instanceof InstancedMesh ? o.instanceMatrix.version > 2 || !o.frustumCulled : o.matrixAutoUpdate) return false;
    return (Array.isArray(o.material) ? o.material : [o.material as Material]).every(solidMat);
  };

  function* build(): Generator<void> {
    // 先看幾幀誰在動
    while (frames < 12) {
      frames += 1;
      scene.traverse((o) => { if (!o.matrixAutoUpdate && o.matrixWorldNeedsUpdate && frames > 2) moving.add(o); });
      yield;
    }
    for (let j = 0; j < gz; j += 1) {
      for (let i = 0; i < gx; i += 1) {
        const [x, z] = [x0 + i * G, z0 + j * G];
        const n = path.nearest(x, z);
        if (n.dist > REACH) continue;
        const g = path.groundAt(x, z, n);
        floor[j * gx + i] = n.dist < path.halfWidth(n.s) + 0.5 ? Math.max(g, stepY(Math.min(path.LENGTH, Math.max(0, n.s)))) : g;
      }
      yield;
    }
    const list: Mesh[] = [];
    scene.traverse((o) => { if (wanted(o) && !moving.has(o)) list.push(o); });
    const inst = new Matrix4();
    const m4 = new Matrix4();
    for (const mesh of list) {
      const pos = mesh.geometry.getAttribute('position');
      const index = mesh.geometry.getIndex();
      // 地面自己有高度，不用切
      if (!pos || mesh.geometry.getAttribute('aPath')) continue;
      const many = mesh instanceof InstancedMesh ? mesh.count : 1;
      const count = Math.floor((index ? index.count : pos.count) / 3);
      for (let k = 0; k < many; k += 1) {
        m4.copy(mesh.matrixWorld);
        if (mesh instanceof InstancedMesh) { mesh.getMatrixAt(k, inst); m4.multiply(inst); }
        for (let t = 0; t < count; t += 1) {
          const at = (v: number) => (index ? index.getX(t * 3 + v) : t * 3 + v);
          a.fromBufferAttribute(pos, at(0)).applyMatrix4(m4);
          b.fromBufferAttribute(pos, at(1)).applyMatrix4(m4);
          c.fromBufferAttribute(pos, at(2)).applyMatrix4(m4);
          triangle();
          if (t % 200 === 199) yield;
        }
        yield;
      }
    }
  }
  const job = build();
  let done = false;

  const hit = (x: number, y: number, z: number) => {
    if (x < x0 || x >= x1 || y < y0 || y >= y1 || z < z0 || z >= z1) return false;
    const i = (Math.floor((y - y0) / CELL) * nz + Math.floor((z - z0) / CELL)) * nx + Math.floor((x - x0) / CELL);
    return (bits[i >> 5]! & (1 << (i & 31))) !== 0;
  };
  const near = (x: number, y: number, z: number) => hit(x, y, z) || hit(x + 0.36, y, z) || hit(x - 0.36, y, z) || hit(x, y, z + 0.36) || hit(x, y, z - 0.36) || hit(x, y + 0.25, z) || hit(x, y - 0.25, z);
  const out = { d: 0, narrow: false };
  return {
    work(ms) {
      if (done) return true;
      const end = performance.now() + ms;
      do { if (job.next().done) { done = true; break; } } while (frames >= 12 && performance.now() < end);
      return done;
    },
    hit,
    reach(from, to, through, roomy = false) {
      const dir = box.copy(to).sub(from);
      const L = dir.length();
      out.d = L;
      out.narrow = false;
      if (!done || L < 0.5) return out;
      dir.divideScalar(L);
      // 左右各偏 0.4 公尺再走一條：三條都被擋住才是牆，只擋到中間的是柱子
      const flat = Math.hypot(dir.x, dir.z) || 1;
      const [sx, sz] = [(-dir.z / flat) * 0.4, (dir.x / flat) * 0.4];
      let limit = L;
      let [l, m, r] = [9, 9, 9];
      for (let d = 0.5; d < L; d += 0.15) {
        const [x, y, z] = [from.x + dir.x * d, from.y + dir.y * d, from.z + dir.z * d];
        if (hit(x, y, z)) { m = 0; if (d < L - 0.6) out.narrow = true; } else m += 0.15;
        l = hit(x + sx, y, z + sz) ? 0 : l + 0.15;
        r = hit(x - sx, y, z - sz) ? 0 : r + 0.15;
        // 厚的東西斜斜擋著，三條撞到的地方會差一點
        if (!through && Math.max(l, m, r) < 0.7) { limit = Math.max(0.6, d - 0.7); break; }
      }
      // 鏡頭那一點旁邊要是空的
      let d = limit;
      while (d > 1.1 && near(from.x + dir.x * d, from.y + dir.y * d, from.z + dir.z * d)) d -= 0.15;
      out.d = d > 1.1 ? d : Math.min(limit, 1.4);
      if (roomy) {
        const clear = (q: number) => {
          for (const back of [0, 0.4, 0.8, 1.2, 1.6]) {
            const [x, y, z] = [from.x + dir.x * (q - back), from.y + dir.y * (q - back), from.z + dir.z * (q - back)];
            for (const k of [0, 1, -1, 2, -2, 2.8, -2.8]) if (hit(x + sx * k, y, z + sz * k)) return false;
          }
          return true;
        };
        for (let q = out.d; q > 3; q -= 0.2) if (clear(q)) { out.d = q; break; }
      }
      return out;
    },
  };
}
