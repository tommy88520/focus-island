// 馬祖北海坑道：石頭屋的石板路（對著海那頭山上的媽祖巨神像走）→ 花崗岩崖壁的大拱口 → 坑道（左邊海水道、右邊石棧道，中間一個「井」字交叉口）→ 出坑道就是整片海 → 右轉沿著海堤走。
// x 往右、z 往鏡頭；坑道是直的，沿著 -z。人走的石棧道是 y = 0，海面是 SEA_Y。
// 「井」字：主坑道 A（有棧道）、平行的 B（只有水）、兩條橫的 C1（靠村子）、C2（交叉口）。獨木舟繞一圈：A 出海、B 回來、C1 接回碼頭。
import type { Vector3 } from 'three';
import { makePath, noise, smooth } from '../path';

type P2 = readonly [number, number];

export const SEA_Y = -1.15;
// 南邊（村子）、北邊（海）的崖壁
export const ZS = -7;
export const ZN = -49;
// 棧道的左邊緣（右邊是水）、右邊岩壁
export const DECK = { x0: -2.2, x1: 2.55 } as const;

// ── 坑道的洞：直的牆到 spring，上面是拱。c 是中線、half 半寬、y0 地板（水底）──
export interface Hall { axis: 'z' | 'x'; c: number; half: number; y0: number; spring: number; top: number; from: number; to: number }
export const HALL_A: Hall = { axis: 'z', c: -3.17, half: 5.72, y0: SEA_Y - 0.6, spring: 4.3, top: 9.1, from: ZS, to: ZN };
export const HALL_B: Hall = { axis: 'z', c: -24.5, half: 3.4, y0: SEA_Y - 0.6, spring: 3.2, top: 6.7, from: -8.6, to: ZN };
export const HALL_C1: Hall = { axis: 'x', c: -12.4, half: 2.7, y0: SEA_Y - 0.6, spring: 3, top: 5.9, from: -28.4, to: -7.4 };
export const HALL_C2: Hall = { axis: 'x', c: -33.2, half: 2.8, y0: SEA_Y - 0.6, spring: 3.2, top: 6.4, from: -28.4, to: 12.5 };
export const HALLS = [HALL_A, HALL_B, HALL_C1, HALL_C2] as const;
// 斷面：橫的偏多少、多高的地方在不在洞裡（pad 往外多算一點）
export function inHall(h: Hall, x: number, y: number, z: number, pad = 0): boolean {
  const [run, across] = h.axis === 'z' ? [z, x] : [x, z];
  if (run < Math.min(h.from, h.to) || run > Math.max(h.from, h.to)) return false;
  const w = h.half + pad;
  const lat = Math.abs(across - h.c);
  const up = y - h.y0;
  if (lat > w || up > h.top + pad) return false;
  return up < h.spring || (lat / w) ** 2 + ((up - h.spring) / (h.top + pad - h.spring)) ** 2 < 1;
}

// ── 路 ──
let mark = { bend: 999, wide: 999 };
export const PATH = makePath({
  points: [
    [-16, 14], [-12.6, 10.34], [-9.2, 6.7], [-5.9, 3.2], [-2.9, -0.2], [-0.95, -3.2], [-0.15, -6.5], [0, -10], [0, -16], [0, -22], [0, -28], [0, -34], [0, -40], [0, -46], [0, -52.2],
    [0.9, -56], [3.8, -59.3], [8.4, -61.4], [14, -62], [20, -61.5], [26, -59.7], [31, -57.2], [33.4, -55.7],
  ],
  profile: [[0, 2.2], [4, 2.1], [20, 0.1], [23, 0], [400, 0]],
  halfWidth: (s) => 2.9 - 0.65 * smooth(21, 25, s) + 0.45 * smooth(mark.bend, mark.wide, s),
  slope: ({ x, z, near: { s, lat }, base }) => {
    // 坑道裡：棧道旁邊就是水
    if (z < ZS + 1 && z > ZN - 3 && Math.abs(x) < 14) return x < DECK.x0 - 0.1 ? SEA_Y : -0.1;
    // 海堤靠海那邊
    if (s > mark.bend - 3 && lat < 0) return -lat < deckLeft(s) + 0.4 ? base : SEA_Y;
    return landAt(x, z);
  },
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
const sAt = (x: number, z: number) => nearest(x, z).s;
export const S = { mouth: sAt(-0.1, ZS), dock: sAt(0, -19), cross: sAt(0, HALL_C2.c), out: sAt(0, ZN), bend: sAt(0, -52), wall: sAt(6, -60.6) };
mark = { bend: S.bend, wide: S.wall };
export const END = LENGTH - 1.4;
// 海堤的石板往海那邊鋪到哪裡（剛出坑道的時候窄，左邊是水道）
export const deckLeft = (s: number) => 2.2 + 1.8 * smooth(S.bend + 0.5, S.wall, s);
export const DECK_RIGHT = 3.7;
export const pathYaw = (s: number) => { const f = frameAt(Math.min(LENGTH - 0.5, Math.max(0, s))); return Math.atan2(f.tx, -f.tz); };

// 媽祖巨神像：隔著海灣的山頂上，面向海灣（從石板路和海堤都看得到正面）
export const STATUE = { x: 114, z: -108, y: 11, face: Math.atan2(-0.84, 0.54) } as const;
export const ISLET = { x: 13, z: -89, r: 5 } as const;
export const TEMPLE = { x: 20.5, z: -48.6, y: 1.05 } as const;
// 枕戈待旦的白牆
export const SLOGAN = { x: 63, z: -31, y: 5.4, ry: Math.atan2(-0.86, -0.5) } as const;

// ── 海岸線：陸地的外框 ──
const SEAWALL: P2[] = [];
for (let s = S.bend - 1; s <= LENGTH + 1.6; s += 1.4) { const q = toWorld(s, -deckLeft(s) + 0.1); SEAWALL.push([q.x, q.z]); }
const COAST: P2[] = [
  [-170, -30], [-120, -48], [-84, -42], [-58, -56], [-38, -52], [-32, -49.6], [-2.2, -49.6], ...SEAWALL,
  [39, -55], [44, -47], [53, -40], [66, -38], [78, -43], [86, -58], [88, -78], [85, -98], [90, -118], [102, -130], [120, -132], [133, -120], [138, -98], [146, -70], [164, -48], [240, -36], [240, 150], [-170, 150],
];
function toCoast(x: number, z: number): number {
  let bd = Infinity;
  let inside = false;
  for (let i = 0; i < COAST.length; i += 1) {
    const [ax, az] = COAST[i]!;
    const [bx, bz] = COAST[(i + 1) % COAST.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    bd = Math.min(bd, (ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2);
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) inside = !inside;
  }
  return Math.sqrt(bd) * (inside ? 1 : -1);
}
// 離海岸多遠：陸地是正的、海是負的
export const inland = toCoast;

// ── 陸地 ──
// 坑道上面的山：從村子看過去，右邊降下來，才看得到後面的媽祖像
export function ridge(x: number, z: number): number {
  const top = 4 + 3.3 * smooth(8.6, 5, x) + 4.6 * smooth(5.4, 0, x) + 2.4 * smooth(-4, -16, x) + 9 * smooth(-40, -90, x) + 24 * smooth(-80, -140, x);
  // 交叉口上面再高一點，蓋得住坑道
  const over = 5.5 * smooth(-14, -26, z) * smooth(21, 14, x) * smooth(1, 9, x);
  return top + over + noise(x * 0.11, z * 0.11) * 0.7 + noise(x * 0.35 + 7, z * 0.35) * 0.25 - 1.2 * smooth(16, 34, x);
}
// 村子：石板路往下走，左邊一層一層的平台，後面是山坡
export const TIERS = [{ lat: -10.6, up: 3.1 }, { lat: -19.4, up: 6.4 }] as const;
export function village(x: number, z: number): number {
  const n = nearest(x, z);
  const s = Math.min(24, n.s);
  const left = -n.lat;
  const base = heightAt(Math.max(0, s));
  const tiers = 3.1 * smooth(11.4, 11.9, left) + 3.3 * smooth(20.2, 20.7, left) + 14 * smooth(27, 80, left);
  const back = 9 * smooth(-10, -40, n.s) + 22 * smooth(-36, -110, n.s);
  return base - 0.1 + Math.max(tiers * smooth(34, 22, n.s), back) + noise(x * 0.09 + 3, z * 0.09) * 0.8 * smooth(12, 30, Math.abs(n.lat)) + 0.4 * smooth(8, 20, n.lat);
}
// 南邊的崖壁有多陡：坑道口是直的，往兩旁變成山坡
const sheerS = (x: number) => 0.35 + 24 * smooth(-19, -36, x) + 11 * smooth(6.5, 13, x);
const WALK: P2[] = [];
for (let s = S.out; s <= LENGTH; s += 1) { const q = toWorld(s, 0); WALK.push([q.x, q.z]); }
// 離海堤上那條路多遠
const toWalk = (x: number, z: number) => Math.sqrt(WALK.reduce((m, [a, b]) => Math.min(m, (a - x) ** 2 + (b - z) ** 2), Infinity));
export function landAt(x: number, z: number, i = toCoast(x, z)): number {
  if (i <= 0) return SEA_Y - 0.4 - Math.min(5, -i * 0.5);
  const up = 1 - smooth(ZS - 0.9, ZS - 0.9 + sheerS(x), z);
  let h = up > 0 ? ridge(x, z) * up : 0;
  if (up < 1) h += village(x, z) * (1 - up);
  // 對岸的岬角：媽祖像站的山
  const d = Math.hypot((x - STATUE.x) * (x < STATUE.x ? 1.05 : 0.8), (z - STATUE.z) * (z > STATUE.z ? 0.62 : 1.05));
  h = Math.max(h * smooth(70, 48, x) + 2.5 * smooth(48, 70, x), STATUE.y * (1 - smooth(8, 30, d)) + noise(x * 0.12, z * 0.12) * 1.3 * smooth(8, 16, d));
  // 枕戈待旦那面山坡、遠遠的陸地
  h = Math.max(h, 8 * (1 - smooth(5, 26, Math.hypot(x - 68, (z + 25) * 0.9))) + noise(x * 0.14, z * 0.14) * 0.6, 24 * smooth(90, 190, x) * smooth(-60, 20, z) + noise(x * 0.05, z * 0.05) * 5 * smooth(80, 130, x));
  // 海堤後面：先是平的，再慢慢上去；廟的平台
  let shore = false;
  if (z < -34 && x > -3 && x < 50) {
    const D = toWalk(x, z);
    shore = D < 6;
    // 崖壁（z = ZN）南邊、靠近坑道的那一塊還是整座山
    const k = z > ZN + 0.4 ? smooth(9, 17, x) : 1;
    h = -0.1 + (h + 0.1) * (1 - k + k * smooth(DECK_RIGHT + 1.4, 18, D));
    const [tx, tz] = [Math.abs(x - TEMPLE.x), Math.abs(z - TEMPLE.z - 0.4)];
    h = TEMPLE.y - 0.12 + (h - TEMPLE.y + 0.12) * Math.max(smooth(9.4, 13, tx), smooth(6.4, 8.6, tz));
  }
  // 岸邊：崖壁那一段是直的，其他的是礁石坡
  const wide = z > ZN - 1 && x < 12 && x > -34 ? 0.4 : shore ? 0.05 : 7 + 22 * smooth(-36, -52, x);
  return SEA_Y - 0.4 + (h - SEA_Y + 0.4) * smooth(0, wide, i + (wide > 1 ? noise(x * 0.4, z * 0.4) * 0.9 : 0));
}

// ── 獨木舟的路線（繞一圈）：碼頭 → A 出海 → 沿著海堤外面、繞礁島 → B 回來 → C1 接回碼頭 ──
export const DOCK = { x: -3.5, z: -19 } as const;
export const LOOP: readonly P2[] = [
  [DOCK.x, DOCK.z], [-4.3, -25], [-5.3, -33], [-5.5, -42], [-5.6, -51], [-5.4, -59], [-1.5, -67], [7, -72.5], [18, -73], [26.5, -78], [28, -88], [21, -98], [9, -100], [-4, -94], [-14, -83], [-21, -70], [-24.3, -58], [-24.5, -48], [-24.5, -36], [-24.5, -22],
  [-23.4, -15.2], [-19.4, -12.5], [-12, -12.4], [-7, -13], [-4.3, -15.4],
];

// ── 鏡頭：坑道裡不鑽進岩壁、不低到水裡 ──
export function confine(cam: Vector3, me: { x: number; y: number; z: number; s: number }): void {
  const inside = cam.z < ZS + 0.6 && cam.z > ZN - 0.6 && Math.abs(cam.x) < 14;
  if (!inside) {
    // 海堤外面：鏡頭不要貼著水
    if (me.s > S.out) cam.y = Math.max(cam.y, SEA_Y + 1.5);
    return;
  }
  const flat = Math.hypot(cam.x - me.x, cam.z - me.z);
  // 從背後看：往水道那邊偏一點，看得到水裡的燈
  const deep = smooth(ZS + 0.6, ZS - 4, cam.z) * smooth(ZN - 0.6, ZN + 4, cam.z);
  if (flat > 1 && Math.abs(cam.x) < 1.6 && me.z < ZS - 1) cam.x -= 0.95 * deep;
  // 轉頭看岩壁、看水道：坑道窄，引擎只讓鏡頭退一公尺多。看岩壁就退到水道上面，看水道就退到旁邊斜斜地看，人才在畫面裡（高空視角不用）
  const close = smooth(0.6, 1.2, flat) * smooth(4.6, 3.2, flat) * smooth(3.6, 3.2, cam.y - me.y);
  if (close > 0) {
    const [ux, uz] = [(cam.x - me.x) / flat, (cam.z - me.z) / flat];
    const x = Math.min(1.9, Math.max(HALL_A.c - HALL_A.half + 1.1, me.x + ux * 5.6));
    const least = Math.sqrt(Math.max(0, 4.8 ** 2 - (x - me.x) ** 2));
    const z = me.z + (Math.abs(uz * 5.6) > least ? uz * 5.6 : least * (smooth(-0.5, -0.15, uz) * 2 - 1));
    cam.x += (x - cam.x) * close;
    cam.z += (z - cam.z) * close;
  }
  const across = cam.z < HALL_C2.c + 1.6 && cam.z > HALL_C2.c - 1.6;
  if (!across) cam.x = Math.min(1.9, Math.max(HALL_A.c - HALL_A.half + 1.1, cam.x));
  const k = Math.min(0.96, Math.abs(cam.x - HALL_A.c) / HALL_A.half);
  const roof = HALL_A.y0 + HALL_A.spring + (HALL_A.top - HALL_A.spring) * Math.sqrt(1 - k * k);
  cam.y = Math.min(roof - 0.75, Math.max(SEA_Y + 1.1, cam.y));
}
