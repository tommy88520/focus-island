// 立體實景共用的星空：整圈的銀河（一張預先算好的圖包在天球上）、一點一點的星星、會連起來的星座、月亮和帶環的行星、流星，
// 還有近一點、會跟著車子往後流的星塵和星雲。全部加起來十個 draw call 左右，手機也順。
// 用法：const sky = galaxy(kit)；update 裡叫 sky.update(t, camera)。sky.flow 是銀河沿著自己轉了多少（弧度），sky.stream 是近的東西往 +x 流了幾公尺。
// 角度：銀河是一圈斜斜的帶子，phi 沿著帶子（0 在正北 -z，往東是正）、theta 是離帶子多高。
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, LinearFilter, Matrix3, Matrix4, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Points,
  RepeatWrapping, SRGBColorSpace, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, type PerspectiveCamera, type Texture,
} from 'three';
import { seeded } from 'src/pages/index/pixel/pixelUtil';
import type { Kit } from './engine';
import { smooth } from './path';
import { cutout, paint, pick } from './textures';

export interface GalaxyOptions {
  // 天球的半徑（要比最遠的東西遠、比 World.far 近）
  radius?: number;
  // 銀河在正北的高度、往東邊抬高的斜度（弧度）
  lift?: number;
  tilt?: number;
  // 星星幾顆（手機自動減半）
  stars?: number;
  seed?: number;
}
// 畫布上的像素（夜空的底、星雲、銀河）：跟方向有關的立體雜訊，左右接得起來
const N = 24;
function noise3(seed: number): (x: number, y: number, z: number) => number {
  const r = seeded(seed);
  const table = new Float32Array(N * N * N);
  for (let i = 0; i < table.length; i += 1) table[i] = r();
  const w = (v: number) => ((v % N) + N) % N;
  return (x, y, z) => {
    const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    let [fx, fy, fz] = [x - ix, y - iy, z - iz];
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const [x0, x1, y0, y1, z0, z1] = [w(ix), w(ix + 1), w(iy) * N, w(iy + 1) * N, w(iz) * N * N, w(iz + 1) * N * N];
    const row = (a: number) => table[x0 + a]! + (table[x1 + a]! - table[x0 + a]!) * fx;
    const a = row(y0 + z0) + (row(y1 + z0) - row(y0 + z0)) * fy;
    const b = row(y0 + z1) + (row(y1 + z1) - row(y0 + z1)) * fy;
    return a + (b - a) * fz;
  };
}
const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
// 銀河的中線在 phi 的地方偏高還是偏低（星星也照著這條密起來）
const wander = (phi: number) => Math.sin(phi * 2 + 0.6) * 0.035 + Math.sin(phi * 5 + 2) * 0.02;

function galaxyTexture(W: number, seed: number): Texture {
  const H = W / 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (c) {
    const n = noise3(seed);
    const fbm = (x: number, y: number, z: number, oct: number) => { let [v, a, k, sum] = [0, 0.5, 1, 0]; for (let i = 0; i < oct; i += 1) { v += a * n(x * k + i * 7.3, y * k, z * k + i * 3.1); sum += a; a *= 0.5; k *= 2.03; } return v / sum; };
    const img = c.createImageData(W, H);
    const [deep, mid, violet, lilac, rose, ice, peach, dust] = ['#080c2e', '#12164c', '#33297c', '#a79cf4', '#ff94c8', '#7fc4ff', '#ffdcae', '#120e38'].map(rgb);
    for (let j = 0; j < H; j += 1) {
      const th = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
      const [st, ct] = [Math.sin(th), Math.cos(th)];
      for (let i = 0; i < W; i += 1) {
        const phi = Math.PI - ((i + 0.5) / W) * Math.PI * 2;
        const [x, y, z] = [ct * Math.cos(phi) + 3, st + 3, ct * Math.sin(phi) + 3];
        const col = [deep![0], deep![1], deep![2]] as [number, number, number];
        const mix = (q: [number, number, number], k: number) => { for (let a = 0; a < 3; a += 1) col[a] = col[a]! + (q[a]! - col[a]!) * k; };
        const glow = (q: [number, number, number], k: number) => { for (let a = 0; a < 3; a += 1) col[a] = col[a]! + q[a]! * k; };
        const big = fbm(x * 1.7, y * 1.7, z * 1.7, 3);
        const d = th - wander(phi) - (big - 0.5) * 0.24;
        mix(mid!, Math.exp(-((d / 0.8) ** 2)));
        mix(violet!, Math.exp(-((d / 0.3) ** 2)) * (0.4 + big * 0.7));
        // 遠遠的幾團星雲
        const far = smooth(0.55, 0.8, fbm(x * 3.4 + 5, y * 3.4, z * 3.4, 4)) * 0.4;
        const warm = smooth(0.42, 0.58, big);
        glow(rose!, far * 0.34 * warm);
        glow(ice!, far * 0.3 * (1 - warm));
        const near = Math.abs(d);
        if (near < 0.5) {
          const cloud = fbm(x * 8.5, y * 8.5, z * 8.5, 5);
          const hue = fbm(x * 3.1 + 9, y * 3.1, z * 3.1 + 4, 2);
          // 中間比較胖、比較亮的一段（銀河的中心）
          const core = 0.3 + 0.8 * Math.exp(-(((phi - 0.35) / 0.55) ** 2)) + 0.7 * Math.exp(-(((Math.abs(phi) - 2.6) / 0.5) ** 2));
          const width = 0.105 + 0.05 * core;
          const band = Math.exp(-((d / width) ** 2)) * (0.22 + 0.78 * smooth(0.36, 0.7, cloud));
          glow(lilac!, band * (0.38 + 0.12 * core));
          glow(hue < 0.45 ? ice! : rose!, band * smooth(0.02, 0.3, Math.abs(hue - 0.47)) * 0.7);
          glow(peach!, Math.exp(-((d / (0.035 + 0.04 * core)) ** 2)) * smooth(0.3, 0.7, cloud) * (0.26 + 0.4 * core));
          // 中間彎彎曲曲的暗帶
          const lane = Math.exp(-(((d + 0.018 - (hue - 0.5) * 0.14) / 0.03) ** 2)) * smooth(0.4, 0.6, fbm(x * 11 + 2, y * 11, z * 11, 4));
          mix(dust!, Math.min(0.8, lane * 0.95));
        }
        const at = (j * W + i) * 4;
        img.data[at] = Math.min(255, col[0]); img.data[at + 1] = Math.min(255, col[1]); img.data[at + 2] = Math.min(255, col[2]); img.data[at + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.generateMipmaps = false;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  return t;
}

// 原創的星座（點連成線）：跟 2D 地圖同一組。座標是 2D 的像素，y 往下
export const SIGNS: { name: string; pts: [number, number][]; links: [number, number][] }[] = [
  { name: '貓座', pts: [[0, 18], [6, 0], [14, 10], [26, 10], [34, 0], [38, 18], [28, 32], [10, 32], [52, 50], [66, 34]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [6, 8], [8, 9]] },
  { name: '茶壺座', pts: [[0, 10], [12, 26], [16, 44], [46, 44], [52, 24], [42, 12], [22, 12], [32, 2], [66, 18], [62, 38]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [6, 7], [7, 5], [4, 8], [8, 9], [9, 3]] },
  { name: '書座', pts: [[0, 6], [26, 14], [54, 4], [56, 36], [27, 46], [1, 38]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 4]] },
  { name: '鯨魚座', pts: [[0, 20], [16, 6], [42, 4], [66, 16], [86, 10], [98, 0], [96, 20], [66, 26], [34, 34], [10, 32]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7], [7, 8], [8, 9], [9, 0]] },
];

const STAR_FS = `varying vec3 vC; varying float vKind;
  void main(){ vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
    float sq = 1.0 - smoothstep(0.55, 1.0, max(q.x, q.y));
    float cross4 = max(0.0, 1.0 - (q.x + q.y + 9.0 * q.x * q.y)) * 1.5 + 0.9 * exp(-dot(q, q) * 22.0);
    float a = mix(sq, cross4, step(0.5, vKind)); if (a < 0.02) discard; gl_FragColor = vec4(vC * a, a); }`;

export function galaxy(kit: Kit, o: GalaxyOptions = {}) {
  const { scene, keep, mobile, time } = kit;
  const { radius: R = 400, lift = 0.21, tilt = 0.17, seed = 20261 } = o;
  const r = seeded(seed);
  const sky = new Group();
  const spin = new Group();
  sky.add(spin);
  scene.add(sky);
  {
    const north = new Vector3(0, Math.sin(lift), -Math.cos(lift));
    const east = new Vector3(Math.cos(tilt), Math.sin(tilt), 0).addScaledVector(north, -Math.sin(tilt) * Math.sin(lift)).normalize();
    sky.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(north, east.clone().cross(north), east));
  }
  const flow = { value: 0 };
  const stream = { value: 0 };
  const scale = { value: 1 };
  const map = keep(galaxyTexture(mobile ? 896 : 1280, seed));
  // 把世界的方向換成這張圖的座標（水面倒影用）
  const toSky = { value: new Matrix3() };
  const glsl = `uniform sampler2D uGalaxy; uniform mat3 uToSky;
    vec3 galaxyAt(vec3 d){ vec3 q = uToSky * d; return texture2D(uGalaxy, vec2(0.5 - atan(q.z, q.x) / 6.2831853, 0.5 + asin(clamp(q.y, -1.0, 1.0)) / 3.14159265)).rgb; }`;
  const uniforms = { uGalaxy: { value: map }, uToSky: toSky };

  const ghost = <T extends Object3D>(m: T, order = 0): T => { m.userData.ghost = true; m.userData.moves = true; m.frustumCulled = false; m.renderOrder = order; return m; };
  // ── 天球：畫在所有實心的東西後面（被擋住的地方不用算）──
  const domeMat = keep(new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, transparent: true,
    uniforms: { uGalaxy: { value: map } },
    vertexShader: 'varying vec2 vUv; varying vec3 vD; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uGalaxy; varying vec2 vUv; varying vec3 vD;
      void main(){ vec3 c = texture2D(uGalaxy, vUv).rgb; float h = normalize(vD).y;
        c += vec3(0.034, 0.024, 0.095) * exp(-abs(h + 0.03) * 5.0);
        gl_FragColor = vec4(c * 1.12, 1.0); }`,
  }));
  spin.add(ghost(new Mesh(keep(new SphereGeometry(R, 56, 36)), domeMat), -20));

  // 天球上 (phi, theta) 的位置和朝向：+z 朝著看的人、+x 往東
  const place = (m: Object3D, phi: number, theta: number, dist = R * 0.94, upright = true) => {
    const p = new Vector3(Math.cos(theta) * Math.cos(phi), Math.sin(theta), Math.cos(theta) * Math.sin(phi));
    const right = new Vector3(-Math.sin(phi), 0, Math.cos(phi));
    const back = p.clone().negate();
    m.position.copy(p).multiplyScalar(dist);
    m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, back.clone().cross(right), back));
    if (upright) m.rotateZ(-tilt);
    return m;
  };

  // ── 星星 ──
  {
    const count = Math.round((o.stars ?? 7600) * (mobile ? 0.5 : 1));
    const [pos, col, kind]: [number[], number[], number[]] = [[], [], []];
    const c = new Color();
    const put = (phi: number, th: number, size: number, k: number, big: number) => {
      pos.push(Math.cos(th) * Math.cos(phi) * R * 0.97, Math.sin(th) * R * 0.97, Math.cos(th) * Math.sin(phi) * R * 0.97);
      c.set(pick(['#ffffff', '#cfe0ff', '#ffe9c4', '#ffd0e4', '#e4dcff'], r())).multiplyScalar(k);
      col.push(c.r, c.g, c.b);
      kind.push(size, r() * 6.283, big);
    };
    for (let i = 0; i < count; i += 1) {
      const phi = (r() * 2 - 1) * Math.PI;
      const th = i % 10 < 7 ? wander(phi) + (r() + r() + r() - 1.5) * (i % 10 < 4 ? 0.13 : 0.4) : Math.asin(r() * 2 - 1);
      const k = r();
      put(phi, th, k < 0.76 ? 1.5 : k < 0.96 ? 2.2 : 3.1, 0.32 + r() * 0.9, 0);
    }
    for (let i = 0; i < (mobile ? 60 : 100); i += 1) put((r() * 2 - 1) * Math.PI, (r() + r() - 1) * 0.95, 9 + r() * 10, 0.9 + r() * 0.6, 1);
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('aCol', new Float32BufferAttribute(col, 3));
    g.setAttribute('aKind', new Float32BufferAttribute(kind, 3));
    const m = keep(new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, uniforms: { uTime: time, uScale: scale },
      vertexShader: `uniform float uTime, uScale; attribute vec3 aCol, aKind; varying vec3 vC; varying float vKind;
        void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vKind = aKind.z;
          float tw = 0.5 + 0.5 * sin(uTime * (0.7 + fract(aKind.y * 5.3) * 1.7) + aKind.y);
          gl_PointSize = aKind.x * uScale * mix(1.0, 0.45 + 0.65 * tw, aKind.z);
          vC = aCol * mix(0.62 + 0.5 * tw, 0.4 + 0.9 * tw, aKind.z); }`,
      fragmentShader: STAR_FS,
    }));
    spin.add(ghost(new Points(g, m), -19));
  }

  // ── 星座：每 9 秒亮一個（一條一條連起來，名字跟著亮），一圈放兩組 ──
  const signs = { uTime: time, uNow: { value: 0 }, uAt: { value: 0 } };
  {
    const names = cutout(paint(96, 24 * SIGNS.length, (c) => {
      c.fillStyle = '#ffe9b0';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '800 18px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      SIGNS.forEach((s, i) => c.fillText(s.name, 48, i * 24 + 13));
    }, 1));
    names.minFilter = names.magFilter = LinearFilter;
    keep(names);
    const [pos, dat, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
    const k = (R * 0.94 * 0.265 * Math.PI) / 180;
    // kind：0 線、1 星星、2 名字
    const quad = (m: Matrix4, p: [number, number][], sign: number, order: number, kind: number, t: [number, number][]) => {
      const b = pos.length / 3;
      p.forEach(([x, y], i) => { const v = new Vector3(x, y, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); dat.push(sign, order, kind); uv.push(...t[i]!); });
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    const FULL: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const at: [number, number, number][] = [[0, -0.52, 0.3], [1, -0.1, 0.36], [2, 0.36, 0.33], [3, 0.86, 0.27], [2, 2.0, 0.16], [0, 2.6, -0.17], [3, -2.75, 0.17], [1, -2.05, -0.15], [3, -1.3, 0.2]];
    const spot = new Object3D();
    for (const [i, phi, th] of at) {
      const s = SIGNS[i]!;
      const w = Math.max(...s.pts.map((p) => p[0]));
      const h = Math.max(...s.pts.map((p) => p[1]));
      const q = s.pts.map(([x, y]): [number, number] => [(x - w / 2) * k, (h / 2 - y) * k]);
      place(spot, phi, th).updateMatrix();
      s.links.forEach(([a, b], n) => {
        const [A, B] = [q[a]!, q[b]!];
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const [nx, ny] = [(-(B[1] - A[1]) / l) * 0.42, ((B[0] - A[0]) / l) * 0.42];
        quad(spot.matrix, [[A[0] - nx, A[1] - ny], [B[0] - nx, B[1] - ny], [B[0] + nx, B[1] + ny], [A[0] + nx, A[1] + ny]], i, n, 0, FULL);
      });
      for (const [x, y] of q) quad(spot.matrix, [[x - 5, y - 5], [x + 5, y - 5], [x + 5, y + 5], [x - 5, y + 5]], i, 0, 1, FULL);
      const y = -(h / 2) * k - 11;
      quad(spot.matrix, [[-24, y - 6], [24, y - 6], [24, y + 6], [-24, y + 6]], i, 0, 2, [[0, 1 - (i + 1) / 4], [1, 1 - (i + 1) / 4], [1, 1 - i / 4], [0, 1 - i / 4]]);
    }
    const g = keep(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('aSign', new Float32BufferAttribute(dat, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = keep(new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide, uniforms: { ...signs, uNames: { value: names } },
      vertexShader: 'attribute vec3 aSign; varying vec3 vS; varying vec2 vUv; void main(){ vS = aSign; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uNow, uAt; uniform sampler2D uNames; varying vec3 vS; varying vec2 vUv;
        void main(){ float on = step(abs(vS.x - uNow), 0.5) * clamp(min(uAt * 5.0, (1.0 - uAt) * 5.0), 0.0, 1.0);
          vec3 c; float a;
          if (vS.z < 0.5) { float grow = clamp(uAt * 9.0 - vS.y * 0.32, 0.0, 1.0); a = (0.1 + on * step(vUv.x, grow) * 0.85) * (1.0 - smoothstep(0.55, 1.0, abs(vUv.y - 0.5) * 2.0)); c = vec3(0.62, 0.76, 1.15); }
          else if (vS.z < 1.5) { vec2 q = abs(vUv - 0.5) * (2.9 - on * 0.9); a = max(0.0, 1.0 - (q.x + q.y + 7.0 * q.x * q.y)) + 0.9 * exp(-dot(q, q) * 30.0); c = mix(vec3(0.8, 0.86, 1.1), vec3(1.5, 1.32, 0.9), on); }
          else { a = texture2D(uNames, vUv).a * on; c = vec3(1.2, 1.0, 0.62); }
          if (a < 0.01) discard; gl_FragColor = vec4(c * a, a); }`,
    }));
    spin.add(ghost(new Mesh(g, m), -17));
  }

  // ── 光暈、月亮（彎彎的）、帶環的行星 ──
  const haloTex = keep(new CanvasTexture(paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.25, 0.42], [0.55, 0.12], [1, 0]] as const) g.addColorStop(k, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, 1)));
  const plane = keep(new PlaneGeometry(1, 1));
  const halo = (phi: number, th: number, size: number, color: string, k: number) => {
    const m = ghost(place(new Mesh(plane, keep(new MeshBasicMaterial({ map: haloTex, color: new Color(color).multiplyScalar(k), transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))), phi, th, R * 0.95), -18);
    m.scale.setScalar(size);
    spin.add(m);
  };
  const deg = (R * Math.PI) / 180;
  {
    const tex = keep(cutout(paint(64, 64, (c) => {
      const disc = (x: number, y: number, q: number, color: string) => { c.fillStyle = color; for (let j = -q; j <= q; j += 1) { const w = Math.floor(Math.sqrt(q * q - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } };
      disc(32, 32, 29, '#ffe9b0');
      disc(30, 30, 26, '#fff6d8');
      for (const [x, y, q] of [[14, 38, 4], [22, 49, 3], [10, 27, 3], [34, 54, 2], [18, 20, 2]] as const) disc(x, y, q, '#ecd29a');
      c.globalCompositeOperation = 'destination-out';
      disc(45, 23, 25, '#000');
    }, 1)));
    halo(-0.93, 0.2, 34 * deg, '#ffe2a8', 0.5);
    const moon = ghost(place(new Mesh(plane, keep(new MeshBasicMaterial({ map: tex, alphaTest: 0.5, fog: false, color: new Color(1.35, 1.24, 1.0) }))), -0.93, 0.2, R * 0.78), -16);
    moon.scale.setScalar(7.4 * deg);
    spin.add(moon);
  }
  // 行星：一格一格的條紋，左上亮、右下暗（顏色直接畫死）
  const planet = (phi: number, th: number, size: number, tones: readonly string[], ring: readonly string[] | null) => {
    const g = new Group();
    const ball = keep(new SphereGeometry(1, 40, 28));
    const p = ball.getAttribute('position');
    const col: number[] = [];
    const c = new Color();
    const v = new Vector3();
    const dark = new Color('#2a1c5c');
    const sun = new Vector3(-0.62, 0.55, 0.56).normalize();
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i);
      const band = v.y * 3.4 + Math.sin(v.x * 3 + v.y * 5) * 0.16 + 4;
      c.set(tones[Math.floor(band * 1.5) % tones.length]!).lerp(dark, 1 - smooth(-0.55, 0.5, v.dot(sun)) * 0.95);
      col.push(c.r, c.g, c.b);
    }
    ball.setAttribute('color', new Float32BufferAttribute(col, 3));
    const flat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false }));
    g.add(ghost(new Mesh(ball, flat), -15));
    if (ring) {
      const mat = keep(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
      ring.forEach((tone, i) => {
        const t = keep(new TorusGeometry(1.5 + i * 0.2, 0.082, 4, 72));
        const n = t.getAttribute('position').count;
        c.set(tone);
        t.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
        const m = ghost(new Mesh(t, mat), -15);
        m.scale.z = 0.12;
        m.rotation.set(-1.27, 0.22, 0);
        g.add(m);
      });
    }
    place(g, phi, th, R * 0.78);
    g.scale.setScalar(size * 0.91 * deg);
    spin.add(g);
  };
  halo(0.6, -0.12, 26 * deg, '#ff9fc0', 0.24);
  planet(0.6, -0.12, 4.1, ['#e88ea4', '#b8659c', '#ffc0b0', '#d67a9c', '#ffd9b8'], ['#d98fae', '#f3b89a', '#ffe2b0']);
  halo(2.75, 0.14, 22 * deg, '#8fe0ff', 0.3);
  planet(2.75, 0.14, 3, ['#58b0a6', '#8fe0c4', '#3a8290', '#6cc4b4'], ['#e8c468', '#ff9ec0']);
  halo(-1.9, -0.06, 20 * deg, '#b8a0ff', 0.3);
  planet(-1.9, -0.06, 2.5, ['#8f86d8', '#b9b1f0', '#6f63b8'], null);

  // ── 流星 ──
  const METEORS = [[7, 0], [11, 0.4], [17, 0.7], [13, 0.15]] as const;
  const streak = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vC; void main(){ vUv = uv; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vC; void main(){ float w = abs(vUv.y - 0.5) * 2.0; float a = pow(max(0.0, vUv.x), 2.2) * max(0.0, 1.0 - w / (0.12 + 0.55 * vUv.x)) + 1.6 * exp(-(pow((vUv.x - 0.965) * 26.0, 2.0) + w * w * 5.0)); gl_FragColor = vec4(vC * a, a); }',
  }));
  const meteors = ghost(new InstancedMesh(plane, streak, METEORS.length), -14);
  meteors.instanceMatrix.setUsage(DynamicDrawUsage);
  for (let i = 0; i < METEORS.length; i += 1) meteors.setColorAt(i, new Color(1, 1, 1));
  scene.add(meteors);
  keep(meteors);
  const one = new Object3D();
  const [head, tail, aim] = [new Vector3(), new Vector3(), new Matrix4()];
  const tint = new Color();
  const dirOf = (yaw: number, up: number, out: Vector3) => out.set(Math.sin(yaw) * Math.cos(up), Math.sin(up), -Math.cos(yaw) * Math.cos(up));

  let inverse = new Matrix4();
  return {
    sky, spin, map, flow, stream, scale, glsl, uniforms, place, ghost, haloTex, STAR_FS,
    update(t: number, camera: PerspectiveCamera) {
      scale.value = (Math.min(window.devicePixelRatio || 1, 2) * window.innerHeight) / 620;
      sky.position.copy(camera.position);
      spin.rotation.y = -flow.value;
      sky.updateMatrixWorld();
      inverse = inverse.copy(spin.matrixWorld).invert();
      toSky.value.setFromMatrix4(inverse);
      signs.uNow.value = Math.floor(t / 9) % SIGNS.length;
      signs.uAt.value = (t % 9) / 9;
      METEORS.forEach(([cycle, ph], i) => {
        const u = (t + ph * cycle) / cycle;
        const n = Math.floor(u);
        const k = ((u - n) * cycle) / 1.3;
        if (k >= 1) one.scale.setScalar(0.0001);
        else {
          const [a, b] = [Math.abs(Math.sin(n * 12.9 + i * 4.1)), Math.abs(Math.sin(n * 7.7 + i * 2.3))];
          const [yaw, up] = [-1 + a * 2.4, 0.2 + b * 0.35];
          dirOf(yaw - k * 0.34, up - k * 0.15, head).multiplyScalar(R * 0.8);
          dirOf(yaw - k * 0.34 + 0.2 * Math.min(1, k * 3), up - k * 0.15 + 0.088 * Math.min(1, k * 3), tail).multiplyScalar(R * 0.8);
          one.position.copy(head).add(tail).multiplyScalar(0.5).add(camera.position);
          const right = head.clone().sub(tail);
          const len = right.length() + 0.01;
          right.divideScalar(len);
          const back = head.clone().normalize().negate();
          const up3 = back.clone().cross(right).normalize();
          one.quaternion.setFromRotationMatrix(aim.makeBasis(right, up3, right.clone().cross(up3)));
          one.scale.set(len, 7, 1);
          meteors.setColorAt(i, tint.setRGB(1.6, 1.5, 1.3).multiplyScalar(Math.min(1, k * 6) * (1 - k)));
        }
        one.updateMatrix();
        meteors.setMatrixAt(i, one.matrix);
      });
      meteors.instanceMatrix.needsUpdate = true;
      if (meteors.instanceColor) meteors.instanceColor.needsUpdate = true;
    },
  };
}
export type Galaxy = ReturnType<typeof galaxy>;

// 近一點的星塵：一點一點飄在旁邊，車子開的時候往 +x 流。north 是只在 z 小於這裡才有；south 那一邊跟著 run（0～1）慢慢出現
export function starStream(kit: Kit, sky: Galaxy, o: { count?: number; north: number; south: number; run: { value: number }; span?: number }): Points {
  const { keep, time, mobile } = kit;
  const r = seeded(4711);
  const n = Math.round((o.count ?? 620) * (mobile ? 0.55 : 1));
  const span = o.span ?? 150;
  const [pos, col, kind]: [number[], number[], number[]] = [[], [], []];
  const c = new Color();
  for (let i = 0; i < n; i += 1) {
    const south = i % 3 === 0;
    const d = 2 + r() ** 1.8 * 120;
    pos.push((r() * 2 - 1) * span, -22 + r() * (24 + d * 0.5), south ? o.south + d : o.north - d);
    c.set(pick(['#fff3c8', '#ffd0ea', '#bfe0ff', '#ffffff', '#d8ccff'], r())).multiplyScalar(0.7 + r() * 0.7);
    col.push(c.r, c.g, c.b);
    kind.push(0.16 + r() * 0.2, r() * 6.283, south ? 1 : 0);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aCol', new Float32BufferAttribute(col, 3));
  g.setAttribute('aKind', new Float32BufferAttribute(kind, 3));
  const m = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, uniforms: { uTime: time, uScale: sky.scale, uStream: sky.stream, uRun: o.run },
    vertexShader: `uniform float uTime, uScale, uStream, uRun; attribute vec3 aCol, aKind; varying vec3 vC; varying float vKind;
      void main(){ vec3 p = position; float L = ${(span * 2).toFixed(1)}; p.x = mod(p.x + uStream + L * 0.5, L) - L * 0.5; p.y += sin(uTime * 0.4 + aKind.y) * 0.5;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float s = aKind.x * 780.0 / max(1.0, -mv.z); vKind = step(4.0, s);
        gl_PointSize = clamp(s * mix(1.0, 1.7, vKind), 1.2, 15.0) * uScale;
        float edge = 1.0 - smoothstep(L * 0.38, L * 0.5, abs(p.x));
        vC = aCol * edge * mix(1.0, uRun, aKind.z) * (0.6 + 0.4 * sin(uTime * 1.3 + aKind.y)) * min(1.0, 0.35 + s * 0.25); }`,
    fragmentShader: sky.STAR_FS,
  }));
  const p = sky.ghost(new Points(g, m), 2);
  kit.scene.add(p);
  return p;
}

// 腳下和遠處一團一團的星雲：永遠朝著鏡頭的軟軟的片，也跟著車子往後流
export function nebulae(kit: Kit, sky: Galaxy, o: { count?: number; z: readonly [number, number]; y: readonly [number, number]; span?: number }): Mesh {
  const { keep, mobile, time } = kit;
  const r = seeded(808);
  const n = Math.round((o.count ?? 26) * (mobile ? 0.55 : 1));
  const span = o.span ?? 190;
  const tex = keep(new CanvasTexture(paint(128, 128, (c, q) => {
    for (let i = 0; i < 46; i += 1) {
      const a = q() * 6.283;
      const d = Math.sqrt(q()) * 34;
      const [x, y, k] = [64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.62, 10 + q() * 20];
      const g = c.createRadialGradient(x, y, 0, x, y, k);
      g.addColorStop(0, 'rgba(255,255,255,0.17)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }
  }, 77)));
  const [pos, corner, col, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const c = new Color();
  for (let i = 0; i < n; i += 1) {
    const z = o.z[0] + (o.z[1] - o.z[0]) * ((i + r()) / n);
    const p = [((i * 0.618) % 1) * 2 * span - span, o.y[0] + r() * (o.y[1] - o.y[0]), z] as const;
    const w = 26 + Math.abs(z) * 0.32 + r() * 16;
    c.set(pick(['#6a58d8', '#c060b0', '#4a80d0', '#8a5ad0', '#e08ab8'], r())).multiplyScalar(0.13 + r() * 0.1);
    for (const [e, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(...p); corner.push(e * w, v * w * 0.42, r()); col.push(c.r, c.g, c.b); }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const g = keep(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aCorner', new Float32BufferAttribute(corner, 3));
  g.setAttribute('aCol', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = keep(new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide, uniforms: { uTime: time, uStream: sky.stream, uMap: { value: tex } },
    vertexShader: `uniform float uTime, uStream; attribute vec3 aCorner, aCol; varying vec3 vC; varying vec2 vUv;
      void main(){ vec3 p = position; float L = ${(span * 2).toFixed(1)}; p.x = mod(p.x + uStream + L * 0.5, L) - L * 0.5; p.y += sin(uTime * 0.13 + p.z) * 0.8;
        vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += aCorner.xy; gl_Position = projectionMatrix * mv; vUv = sign(aCorner.xy) * 0.5 + 0.5;
        vC = aCol * (1.0 - smoothstep(L * 0.34, L * 0.5, abs(p.x))) * smoothstep(12.0, 40.0, -mv.z); }`,
    fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying vec2 vUv; void main(){ float a = texture2D(uMap, vUv).a; gl_FragColor = vec4(vC * a, a); }',
  }));
  const mesh = sky.ghost(new Mesh(g, m), -13);
  kit.scene.add(mesh);
  return mesh;
}
