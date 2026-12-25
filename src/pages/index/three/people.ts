// 立體實景裡的人：圓圓的 Q 版小人，髮色、衣服、男生女生、配件都照 2D 地圖的角色。
// 走路會擺手擺腳、站著會呼吸和眨眼。身高約 1.32 公尺，面向 +z。
import type {
  BufferGeometry} from 'three';
import { CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AvatarColors } from 'src/pages/index/pixel/pixelArt';

const SKIN = '#f8d5b6';
const DARK = '#2b2135';
const PANTS = '#46557a';
const HEAD = { x: 0.268, y: 0.25, z: 0.258 };
const HEAD_Y = 1.03;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 頭髮：比頭大一點的球，臉的那塊縮進頭裡面；瀏海分成幾撮，上面一圈亮光
function hairGeometry(colors: AvatarColors): BufferGeometry {
  const src = new SphereGeometry(1, 64, 44);
  src.deleteAttribute('uv');
  src.deleteAttribute('normal');
  const g = mergeVertices(src, 1e-4);
  src.dispose();
  const p = g.getAttribute('position');
  const base = new Color(colors.hair);
  const light = new Color(colors.hairLight);
  const shade = base.clone().multiplyScalar(0.72);
  const col: number[] = [];
  const v = new Vector3();
  const c = new Color();
  const girl = colors.body === 1;
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i).normalize();
    const a = Math.abs(Math.atan2(v.x, v.z));
    const side = Math.atan2(v.x, v.z);
    // 髮際線的高度：前面是瀏海、兩邊是鬢角、後面到脖子
    const bangs = 0.3 - 0.17 * Math.abs(Math.sin(side * 2.9 + 0.55)) + (girl ? 0.02 : 0.05) * Math.cos(side * 2);
    const line = a < 0.85 ? bangs : bangs + (-0.34 - bangs) * smooth(0.85, 1.25, a) + (-0.5 + 0.05 * Math.sin(side * 11)) * smooth(1.3, 1.95, a);
    const t = smooth(line - 0.045, line + 0.05, v.y);
    const lock = 1 + 0.018 * Math.sin(side * 9) * (1 - Math.abs(v.y));
    // 後腦往脖子收
    const r = 0.9 - 0.06 * smooth(-0.5, -0.95, v.y) + t * (0.205 + 0.03 * smooth(0.2, 0.9, v.y)) * lock;
    p.setXYZ(i, v.x * r * HEAD.x, v.y * r * HEAD.y + 0.008, v.z * r * HEAD.z - 0.006);
    const ring = smooth(0.5, 0.58, v.y) * (1 - smooth(0.66, 0.74, v.y)) * (0.55 + 0.45 * Math.sin(side * 7));
    c.copy(shade).lerp(base, smooth(line, line + 0.35, v.y)).lerp(light, Math.max(0, ring) * 0.85);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export interface Person {
  group: Group;
  // swim：0 走路、1 浮潛（身體趴平、踢水，戴面鏡、呼吸管、蛙鞋），身體在 y 上面半公尺。sit：坐著，y 是椅面的高度。heading：0 = 往 -z 走、往右轉是正；phase 是走路的節奏（秒）
  update: (x: number, y: number, z: number, heading: number, moving: boolean, phase: number, t: number, dt: number, sit?: boolean, swim?: number) => void;
  setOpacity: (o: number) => void;
  dispose: () => void;
}

export function makePerson(colors: AvatarColors, seed = 0): Person {
  const group = new Group();
  const junk: { dispose: () => void }[] = [];
  const mats = new Map<string, MeshLambertMaterial>();
  const mat = (color: string, extra: { vertex?: boolean; alpha?: number } = {}) => {
    const key = `${color}|${extra.vertex ? 1 : 0}|${extra.alpha ?? 1}`;
    let m = mats.get(key);
    if (!m) {
      m = new MeshLambertMaterial({ color: extra.vertex ? '#ffffff' : color, emissive: extra.vertex ? '#000000' : color, emissiveIntensity: 0.1, ...(extra.vertex ? { vertexColors: true } : {}), ...(extra.alpha ? { transparent: true, opacity: extra.alpha, side: DoubleSide } : {}) });
      m.userData.alpha = extra.alpha ?? 1;
      mats.set(key, m);
      junk.push(m);
    }
    return m;
  };
  const put = (parent: Group, g: BufferGeometry, m: MeshLambertMaterial, x = 0, y = 0, z = 0) => {
    junk.push(g);
    const mesh = new Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const ball = (parent: Group, r: number, color: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
    const m = put(parent, new SphereGeometry(r, 20, 14), mat(color), x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const girl = colors.body === 1;

  // ── 身體 ──
  const body = new Group();
  group.add(body);
  const lathe = (pts: [number, number][]) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 28);
  const torso = put(body, lathe([[0, 0.385], [0.15, 0.385], [0.168, 0.41], [0.166, 0.48], [0.152, 0.6], [0.132, 0.69], [0.095, 0.755], [0.05, 0.785], [0, 0.79]]), mat(colors.shirt));
  torso.scale.z = 0.84;
  const hem = put(body, new TorusGeometry(0.16, 0.014, 8, 28), mat(colors.shirtShade), 0, 0.4, 0);
  hem.rotation.x = Math.PI / 2;
  hem.scale.y = 0.84;
  // 領口
  const collar = put(body, new TorusGeometry(0.062, 0.016, 8, 20), mat(colors.shirtShade), 0, 0.772, 0);
  collar.rotation.x = Math.PI / 2;
  if (girl) {
    const skirt = put(body, lathe([[0, 0.32], [0.16, 0.3], [0.222, 0.245], [0.232, 0.25], [0.2, 0.34], [0.165, 0.42], [0.1, 0.45]]), mat(colors.shirtShade));
    skirt.scale.z = 0.88;
  } else ball(body, 0.152, PANTS, 0, 0.375, 0, 1, 0.5, 0.84);

  // ── 手、腳（轉軸在肩膀、大腿根）──
  const limb = (x: number, y: number) => {
    const g = new Group();
    g.position.set(x, y, 0);
    body.add(g);
    return g;
  };
  const arms = [-1, 1].map((s) => {
    const g = limb(s * 0.142, 0.7);
    g.rotation.z = s * 0.2;
    put(g, new CapsuleGeometry(0.05, 0.085, 6, 14), mat(colors.shirt), 0, -0.055, 0);
    put(g, new CapsuleGeometry(0.036, 0.13, 6, 12), mat(SKIN), 0, -0.155, 0);
    ball(g, 0.046, SKIN, 0, -0.255, 0);
    return g;
  });
  const legs = [-1, 1].map((s) => {
    const g = limb(s * 0.074, 0.36);
    put(g, new CapsuleGeometry(girl ? 0.047 : 0.064, 0.2, 6, 14), mat(girl ? SKIN : PANTS), 0, -0.13, 0);
    if (girl) put(g, new CylinderGeometry(0.052, 0.052, 0.07, 14), mat('#fbf7f0'), 0, -0.265, 0);
    ball(g, 0.07, girl ? '#7a4a3a' : '#3a3344', 0, -0.312, 0.022, 0.92, 0.66, 1.4);
    return g;
  });

  // ── 頭 ──
  const head = new Group();
  head.position.y = HEAD_Y;
  body.add(head);
  put(head, new SphereGeometry(1, 40, 30), mat(SKIN)).scale.set(HEAD.x, HEAD.y, HEAD.z);
  put(head, hairGeometry(colors), mat('hair', { vertex: true }));
  // 臉上的東西貼著頭的表面放
  const onFace = (x: number, y: number, lift = 0) => HEAD.z * Math.sqrt(Math.max(0, 1 - (x / HEAD.x) ** 2 - (y / HEAD.y) ** 2)) + lift;
  const eyes = [-1, 1].map((s) => {
    const g = new Group();
    g.position.set(s * 0.098, -0.034, onFace(0.098, -0.034, -0.004));
    g.rotation.y = s * 0.36;
    head.add(g);
    ball(g, 0.036, DARK, 0, 0, 0, 0.86, 1.3, 0.34);
    ball(g, 0.0115, '#ffffff', 0.009, 0.018, 0.0115, 1, 1.1, 0.4);
    ball(g, 0.006, '#ffffff', -0.01, -0.016, 0.0115, 1, 1, 0.4);
    return g;
  });
  for (const s of [-1, 1]) {
    const cheek = put(head, new CircleGeometry(0.034, 20), mat('#f58f8f', { alpha: 0.55 }), s * 0.158, -0.098, onFace(0.158, -0.098, 0.004));
    cheek.rotation.y = s * 0.66;
    cheek.rotation.x = 0.35;
    cheek.scale.y = 0.62;
    if (!girl) ball(head, 0.045, SKIN, s * 0.262, -0.035, -0.01, 0.6, 1, 0.8);
  }
  const mouth = put(head, new TorusGeometry(0.02, 0.0052, 6, 14, Math.PI), mat('#8a3f3f'), 0, -0.098, onFace(0, -0.098, 0.001));
  mouth.rotation.z = Math.PI;
  if (girl) {
    // 長髮：後面一片垂到肩膀下面、兩邊各一撮
    const long = put(head, new SphereGeometry(1, 28, 20), mat(colors.hair), 0, -0.15, -0.088);
    long.scale.set(0.27, 0.36, 0.185);
    for (const s of [-1, 1]) {
      const lock = put(head, new CapsuleGeometry(0.05, 0.23, 6, 14), mat(colors.hair), s * 0.236, -0.15, 0.028);
      lock.rotation.z = s * -0.05;
      lock.scale.z = 0.8;
    }
  }

  // ── 配件（編號照 ACCESSORIES）──
  const acc = colors.acc ?? 0;
  const dome = (color: string, k: number, from: number) => {
    const m = put(head, new SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, from), mat(color), 0, 0.012, -0.006);
    m.scale.set(HEAD.x * k, HEAD.y * k, HEAD.z * k);
    return m;
  };
  if (acc === 1) {
    for (const s of [-1, 1]) {
      const z = onFace(0.098, -0.034, 0.018);
      const ring = put(head, new TorusGeometry(0.062, 0.0085, 8, 26), mat(DARK), s * 0.1, -0.034, z);
      ring.rotation.y = s * 0.3;
      const lens = put(head, new CircleGeometry(0.06, 24), mat('#cfeaf8', { alpha: 0.28 }), s * 0.1, -0.034, z);
      lens.rotation.y = s * 0.3;
    }
    const bridge = put(head, new CapsuleGeometry(0.007, 0.05, 4, 8), mat(DARK), 0, -0.024, onFace(0, -0.03, 0.022));
    bridge.rotation.z = Math.PI / 2;
  } else if (acc === 2) {
    dome('#e25a4a', 1.2, Math.PI * 0.41);
    ball(head, 0.022, '#b8402f', 0, 0.315, -0.006, 1, 0.6, 1);
    const brim = ball(head, 0.17, '#b8402f', 0, 0.085, 0.275, 1.12, 0.085, 1);
    brim.rotation.x = 0.16;
  } else if (acc === 3) {
    dome('#4f8fd9', 1.21, Math.PI * 0.4);
    const cuff = put(head, new TorusGeometry(0.3, 0.036, 10, 34), mat('#2f6db3'), 0, 0.105, -0.006);
    cuff.rotation.x = Math.PI / 2;
    cuff.scale.y = 0.965;
    ball(head, 0.07, '#ffffff', 0, 0.345, -0.006);
  } else if (acc === 4) {
    const f = new Group();
    f.position.set(0.205, 0.165, 0.17);
    f.rotation.set(-0.45, 0.75, 0);
    head.add(f);
    for (let k = 0; k < 5; k += 1) ball(f, 0.034, '#f472b6', Math.sin((k / 5) * Math.PI * 2) * 0.042, Math.cos((k / 5) * Math.PI * 2) * 0.042, 0, 1, 1, 0.5);
    ball(f, 0.024, '#f6c945', 0, 0, 0.012, 1, 1, 0.7);
  } else if (acc === 5) {
    put(head, new TorusGeometry(0.312, 0.018, 10, 40, Math.PI), mat('#3a3d45'), 0, 0.0, -0.006);
    for (const s of [-1, 1]) {
      const cup = put(head, new CylinderGeometry(0.082, 0.082, 0.05, 24), mat('#3a3d45'), s * 0.302, -0.03, 0);
      cup.rotation.z = Math.PI / 2;
      const pad = put(head, new CylinderGeometry(0.06, 0.06, 0.056, 24), mat('#a7b0c0'), s * 0.306, -0.03, 0);
      pad.rotation.z = Math.PI / 2;
    }
  } else if (acc === 6) {
    const band = put(head, new CylinderGeometry(0.165, 0.15, 0.07, 30, 1, true), mat('#f6c945'), 0, 0.29, -0.006);
    band.material.side = DoubleSide;
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      put(head, new ConeGeometry(0.034, 0.08, 4), mat('#f6c945'), Math.sin(a) * 0.16, 0.355, Math.cos(a) * 0.16 - 0.006);
      ball(head, 0.014, k % 2 ? '#f472b6' : '#e25a4a', Math.sin(a) * 0.164, 0.29, Math.cos(a) * 0.164 - 0.006);
    }
  }

  // ── 浮潛用具：第一次下水才做 ──
  let gear: Group[] | null = null;
  const makeGear = (): Group[] => {
    const mask = new Group();
    head.add(mask);
    const strap = put(mask, new TorusGeometry(1, 0.05, 8, 40), mat('#20262e'), 0, 0.0, -0.006);
    strap.rotation.x = Math.PI / 2 + 0.08;
    strap.scale.set(HEAD.x * 1.13, HEAD.z * 1.14, 0.5);
    for (const s of [-1, 1]) {
      const z = onFace(0.098, -0.034, 0.03);
      const rim = put(mask, new TorusGeometry(0.076, 0.018, 8, 26), mat('#20262e'), s * 0.088, -0.03, z);
      rim.rotation.y = s * 0.26;
      rim.scale.y = 0.86;
      const lens = put(mask, new CircleGeometry(0.075, 24), mat('#a6ecff', { alpha: 0.42 }), s * 0.088, -0.03, z);
      lens.rotation.y = s * 0.26;
      lens.scale.y = 0.86;
    }
    ball(mask, 0.03, '#20262e', 0, -0.045, onFace(0, -0.045, 0.03), 1, 0.9, 0.7);
    // 呼吸管：咬嘴 → 沿著臉頰往後上方，頂端一圈亮橘色
    const pipe = (pts: [number, number, number][], r: number, color: string) => pts.slice(1).forEach((b, i) => {
      const a = pts[i]!;
      const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const m = put(mask, new CapsuleGeometry(r, d.length(), 4, 10), mat(color), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    });
    pipe([[0.015, -0.12, 0.245], [0.14, -0.14, 0.24], [0.27, -0.07, 0.12], [0.31, 0.08, -0.02], [0.32, 0.3, -0.16]], 0.017, '#ffd23f');
    pipe([[0.32, 0.3, -0.16], [0.322, 0.37, -0.205]], 0.022, '#ff6a2a');
    const fins = legs.map((g, i) => {
      const f = new Group();
      f.position.set(0, -0.31, 0.02);
      g.add(f);
      ball(f, 0.075, '#ffb01f', 0, 0, 0, 0.95, 1.05, 0.9);
      const blade = put(f, lathe([[0, -0.34], [0.09, -0.335], [0.112, -0.3], [0.105, -0.2], [0.062, -0.01], [0, 0]]), mat('#ffc93c'), (i ? 1 : -1) * 0.012, 0, 0);
      blade.scale.z = 0.14;
      for (const x of [-0.05, 0.05]) put(f, new CapsuleGeometry(0.009, 0.24, 4, 6), mat('#f08a1c'), (i ? 1 : -1) * 0.012 + x, -0.16, 0.012);
      return f;
    });
    opacity = -1;
    return [mask, ...fins];
  };
  let lastY: number | null = null;
  let dive = 0;

  let turn: number | null = null;
  let stride = 0;
  let opacity = 1;
  return {
    group,
    update(x, y, z, heading, moving, phase, t, dt, sit = false, swim = 0) {
      // 坐著：大腿根（0.36）放到椅面上
      group.position.set(x, sit ? y - 0.3 : y, z);
      const want = Math.PI - heading;
      turn = turn === null ? want : turn + Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * (1 - Math.exp(-dt * 12));
      group.rotation.y = turn;
      stride += ((moving ? 1 : 0) - stride) * (1 - Math.exp(-dt * 11));
      const w = phase * 9.6 + seed;
      const swing = Math.sin(w) * stride;
      legs.forEach((g, i) => { g.rotation.x = sit ? -1.22 + Math.sin(t * 1.3 + seed + i * 2.4) * 0.07 : swing * (i ? 0.72 : -0.72); });
      arms.forEach((g, i) => { g.rotation.x = sit ? -0.62 : swing * (i ? -0.6 : 0.6); });
      const breathe = Math.sin(t * 2.1 + seed);
      body.position.y = Math.abs(Math.cos(w)) * 0.028 * stride + breathe * 0.004 * (1 - stride);
      body.rotation.x = 0.06 * stride;
      body.rotation.z = Math.sin(w) * 0.025 * stride;
      head.rotation.y = Math.sin(t * 0.6 + seed) * 0.12 * (1 - stride);
      head.rotation.z = Math.sin(w) * -0.02 * stride;
      if (swim > 0.001) {
        // 浮潛：身體往前趴平、頭抬起來看前面，手慢慢往兩邊划，腳上下踢
        gear ??= makeGear();
        const k = swim * swim * (3 - 2 * swim);
        const mix = (a: number, b: number) => a + (b - a) * k;
        // 往下潛就頭朝下一點、往上浮就抬起來
        const rise = lastY === null || !dt ? 0 : (y - lastY) / dt;
        dive += (Math.max(-0.4, Math.min(0.4, -rise * 0.55)) - dive) * (1 - Math.exp(-dt * 4));
        const lie = 1.42 * k + dive * k;
        const stroke = t * (0.9 + 0.75 * stride) + seed;
        const pull = Math.sin(stroke * 1.35 + Math.sin(stroke * 1.35) * 0.5) * 0.5 + 0.5;
        const hip = 0.45;
        body.rotation.x = mix(body.rotation.x, lie);
        body.rotation.z = mix(body.rotation.z, Math.sin(t * 0.9 + seed) * 0.07);
        body.position.y = mix(body.position.y, hip + 0.1 - hip * Math.cos(lie) + Math.sin(t * 1.15 + seed) * 0.05);
        body.position.z = -hip * Math.sin(lie) * k;
        const kick = t * (3.4 + 5 * stride);
        legs.forEach((g, i) => { g.rotation.x = mix(g.rotation.x, 0.1 + Math.sin(kick + i * Math.PI) * (0.16 + 0.2 * stride)); });
        arms.forEach((g, i) => {
          const s = i ? 1 : -1;
          g.rotation.x = mix(g.rotation.x, -0.28 - 0.5 * (1 - pull) * pull * 4 * 0.5);
          g.rotation.z = mix(s * 0.2, s * (2.72 - 1.75 * pull));
        });
        head.rotation.x = mix(0, -0.92 - dive * 0.5);
        head.rotation.z = mix(head.rotation.z, 0);
        gear.forEach((g, i) => { g.visible = swim > 0.02; g.scale.setScalar(i ? Math.min(1, 0.4 + swim * 1.6) : 1); });
        gear[2]!.rotation.x = Math.sin(kick - 0.9 + Math.PI) * 0.25 * k;
        gear[1]!.rotation.x = Math.sin(kick - 0.9) * 0.25 * k;
      } else if (gear) {
        gear.forEach((g) => { g.visible = false; });
        body.position.z = 0;
        head.rotation.x = 0;
        arms.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * 0.2; });
      }
      lastY = y;
      const blink = (t + seed * 1.7) % 3.7 < 0.13 ? 0.12 : 1;
      eyes.forEach((g) => { g.scale.y = blink; });
    },
    setOpacity(o) {
      if (Math.abs(o - opacity) < 0.01) return;
      opacity = o;
      group.visible = o > 0.02;
      for (const m of mats.values()) {
        const alpha = m.userData.alpha as number;
        m.transparent = alpha * o < 0.999;
        m.opacity = alpha * o;
      }
    },
    dispose() {
      junk.forEach((j) => j.dispose());
    },
  };
}
