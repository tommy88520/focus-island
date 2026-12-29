// 蘭嶼的美術：北邊青綠的山（紅頭山一帶）、西邊山頭上白色的蘭嶼燈塔（晚上光束會轉）；山腳的環島公路（機車、放養的山羊）；
// 開元港候船室；傳統地下屋的部落（半埋在地下的主屋、海邊圓石堆的牆、高腳的工作房、看海的涼台、曬飛魚的架子）；
// 烤飛魚店、芋頭店、民宿；沙灘上的拼板舟（白底、紅黑兩色的幾何紋和船眼紋）、椰子水攤車、礁岩海岸的長椅；
// 海上的開元港碼頭、定時進出港的客輪、跳出水面的飛魚、奇形怪狀的礁岩、晚上點火把招飛魚的船。
// 最後組成 CityScene 用的 LANYU。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CANOES, CART, FISH_SHOP, FISH_TABLE, LANYU_SEATS, LANYU_SHOPS, LY, MINSU, MINSU_TABLE, PITS, PLATFORMS, PLATFORM_SEAT_Y, RACKS, REEF_BENCHES, REEF_BENCH_Y, TARO_SHOP, WORKSHOP } from './lanyu';
import { px, seeded } from './pixelUtil';
import { T, FONT_TC, text, glow, cached, blit, drawBench, drawFoodCart, drawPalm, drawParkedScooter, SCOOTER_COLORS } from './cityArt';

const W = LY.W * T;
const H = LY.H * T;
const SHORE = LY.shore * T;
// 拼板舟的三個顏色：白底、紅（傳統用紅土）、黑（傳統用鍋底的炭）
const BOAT_WHITE = '#f3efe4';
const BOAT_RED = '#b8322a';
const BOAT_BLACK = '#1c1a1a';
// 茅草屋頂（曬過的灰褐色）
const THATCH = '#9a8763';
const THATCH_DARK = '#76664a';
const THATCH_LIGHT = '#b5a27a';

function blob(c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

// 海邊撿來的圓石一顆顆堆成的牆（地下屋的擋土牆、部落的矮牆）
const STONE_TONES = ['#9c978d', '#b3ada2', '#878278', '#a7a194', '#c0baae', '#8f8a7f'];
function cobbleWall(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number): void {
  const rand = seeded(seed);
  px(c, '#5e5a52', x0, y0, w, h);
  for (let y = y0 + 2, row = 0; y < y0 + h + 1; y += 4, row += 1) {
    for (let x = x0 + (row % 2) * 3; x < x0 + w; x += 5 + Math.floor(rand() * 2)) {
      const rx = 2.4 + rand() * 0.8;
      oval(c, x + 2, y, rx, 1.9, STONE_TONES[Math.floor(rand() * STONE_TONES.length)] ?? '#9c978d');
      px(c, 'rgba(255,255,255,0.25)', Math.round(x + 1), Math.round(y - 1), 2, 1);
    }
  }
}

// ── 地下屋的坑（畫在地面上：從南邊斜斜往下看，看得到北邊的石牆、屋頂、主屋前面的木板牆和矮門、鋪石的前庭）──
function paintPit(c: CanvasRenderingContext2D, x0t: number, x1t: number, seed: number): void {
  const rand = seeded(seed);
  const X0 = Math.round(x0t * T);
  const X1 = Math.round(x1t * T);
  const Y0 = Math.round(LY.pitY0 * T);
  const Y1 = Math.round(LY.pitY1 * T);
  const w = X1 - X0;
  // 坑底（比地面低，暗一點）
  px(c, '#7d776b', X0, Y0, w, Y1 - Y0);
  // 北邊的石牆（看得到內側的牆面）
  cobbleWall(c, X0 + 3, Y0 + 3, w - 6, 11, seed + 1);
  px(c, 'rgba(0,0,0,0.25)', X0 + 3, Y0 + 13, w - 6, 2);
  // 主屋的屋頂：低低的、比坑緣高一點點（從前面看是梯形，茅草一條條）
  c.fillStyle = THATCH;
  c.beginPath();
  c.moveTo(X0 + 13, Y0 + 7);
  c.lineTo(X1 - 13, Y0 + 7);
  c.lineTo(X1 - 4, Y0 + 27);
  c.lineTo(X0 + 4, Y0 + 27);
  c.closePath();
  c.fill();
  for (let y = Y0 + 9; y < Y0 + 27; y += 3) {
    const k = (y - Y0 - 7) / 20;
    const l = X0 + 13 - k * 9;
    const r = X1 - 13 + k * 9;
    px(c, THATCH_DARK, Math.round(l), y, Math.round(r - l), 1);
    for (let x = l + 2; x < r - 2; x += 4 + rand() * 4) px(c, THATCH_LIGHT, Math.round(x), y + 1, 1, 2);
  }
  px(c, '#5e5038', X0 + 13, Y0 + 6, w - 26, 2);
  px(c, 'rgba(0,0,0,0.3)', X0 + 4, Y0 + 27, w - 8, 2);
  // 主屋前面的木板牆、矮門（要彎腰才進得去）
  px(c, '#7a5a3c', X0 + 6, Y0 + 29, w - 12, 8);
  for (let x = X0 + 9; x < X1 - 7; x += 5) px(c, '#664a30', x, Y0 + 29, 1, 8);
  px(c, '#94704c', X0 + 6, Y0 + 29, w - 12, 1);
  for (const k of [0.3, 0.68]) {
    const dx = Math.round(X0 + w * k);
    px(c, '#241a14', dx - 3, Y0 + 31, 7, 6);
    px(c, '#4a3524', dx - 3, Y0 + 31, 7, 1);
  }
  // 前庭：海邊的扁石頭鋪的地
  px(c, '#a8a396', X0 + 3, Y0 + 37, w - 6, Y1 - Y0 - 41);
  for (let i = 0; i < w / 3; i += 1) oval(c, X0 + 5 + rand() * (w - 10), Y0 + 39 + rand() * (Y1 - Y0 - 45), 2.2, 1.2, rand() < 0.5 ? '#bab4a6' : '#959084');
  // 前庭的靠背石（立著的長石頭，坐著可以靠）
  px(c, 'rgba(0,0,0,0.25)', X0 + 9, Y1 - 6, 6, 2);
  px(c, '#8f8a80', X0 + 10, Y1 - 15, 4, 10);
  px(c, '#b0aa9e', X0 + 10, Y1 - 15, 1, 10);
  // 東邊往下走的石階
  for (let y = Y0 + 37; y < Y1; y += 3) {
    px(c, '#bdb7aa', X1 - 13, y, 9, 2);
    px(c, '#77726a', X1 - 13, y + 2, 9, 1);
  }
  // 坑的西半邊陰影
  px(c, 'rgba(20,15,10,0.14)', X0 + 3, Y0 + 14, 6, Y1 - Y0 - 18);
  // 坑緣一圈圓石（地面高度）
  const rim = (x: number, y: number) => {
    oval(c, x, y, 2.6, 2, STONE_TONES[Math.floor(rand() * STONE_TONES.length)] ?? '#9c978d');
    px(c, 'rgba(255,255,255,0.3)', Math.round(x - 1), Math.round(y - 1), 2, 1);
  };
  for (let x = X0 + 2; x < X1; x += 5) {
    rim(x, Y0 + 2);
    if (x < X1 - 14) rim(x, Y1 - 2);
  }
  for (let y = Y0 + 6; y < Y1; y += 4) {
    rim(X0 + 2, y);
    rim(X1 - 2, y);
  }
}

// ── 地面（畫一次）──
// 山的稜線：西邊燈塔那座小山頭、中間最高的紅頭山一帶、東邊一座（形狀是取景，不是精確的地形）
const PEAKS: [number, number, number][] = [
  [-2, 5.4, 6],
  [9.4, 6.8, 6],
  [20, 4.6, 7],
  [30.5, 1.3, 11],
  [44, 3.3, 9],
  [56, 4.4, 6],
];
function ridge(x: number): number {
  let top = 9.3 * T;
  for (const [cx, y, w] of PEAKS) top = Math.min(top, y * T + Math.pow((x - cx * T) / (w * T), 2) * 5.5 * T);
  return top + Math.sin(x * 0.05) * 2 + Math.sin(x * 0.13) * 1.2;
}

export function paintLanyuGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1982);
  // 天空
  const sky = c.createLinearGradient(0, 0, 0, 7 * T);
  sky.addColorStop(0, '#5fa9e2');
  sky.addColorStop(1, '#dcf0f4');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, LY.hillFoot * T);
  for (const [x, y, w] of [[60, 16, 54], [250, 6, 40], [640, 12, 62], [820, 24, 44]] as const) {
    px(c, 'rgba(255,255,255,0.85)', x, y, w, 4);
    px(c, 'rgba(255,255,255,0.6)', x + 8, y - 3, w - 18, 3);
    px(c, 'rgba(255,255,255,0.4)', x + 4, y + 4, w - 10, 2);
  }
  // 後面一層淡淡的山
  c.fillStyle = '#8fb8a6';
  c.beginPath();
  c.moveTo(0, 9 * T);
  for (let x = 0; x <= W; x += 6) c.lineTo(x, Math.min(ridge(x) - 10, 3.6 * T + Math.sin(x * 0.012) * 14 + Math.sin(x * 0.04) * 4));
  c.lineTo(W, 9 * T);
  c.fill();
  // 前面的山：深綠的熱帶森林
  c.fillStyle = '#3f7d3e';
  c.beginPath();
  c.moveTo(0, LY.hillFoot * T + 2);
  for (let x = 0; x <= W; x += 3) c.lineTo(x, ridge(x));
  c.lineTo(W, LY.hillFoot * T + 2);
  c.fill();
  // 樹冠一團一團（越往山腳越淺）
  const greens = ['#357235', '#4b8c45', '#2e6630', '#5a9a4e', '#447f3c', '#62a253'];
  for (let i = 0; i < 1500; i += 1) {
    const x = rand() * W;
    const top = ridge(x);
    const y = top + 3 + rand() * (LY.hillFoot * T - top - 2);
    blob(c, x, y, 2 + rand() * 3.2, greens[Math.floor(rand() * greens.length)] ?? '#357235');
    if (rand() < 0.3) px(c, 'rgba(255,255,255,0.12)', Math.round(x - 1), Math.round(y - 2), 2, 1);
  }
  // 山溝（往下的深色線）
  for (const gx of [4, 15, 24, 36, 40, 51]) {
    let x = gx * T;
    for (let y = ridge(x) + 8; y < LY.hillFoot * T - 6; y += 2) {
      x += Math.sin(y * 0.08 + gx) * 0.8;
      px(c, 'rgba(20,50,25,0.2)', Math.round(x), Math.round(y), 2, 2);
    }
  }
  // 山腳的灌木、林投
  for (let x = 0; x < W; x += 5) blob(c, x + rand() * 3, LY.hillFoot * T - 3 + rand() * 2, 3 + rand() * 2, rand() < 0.5 ? '#2e6630' : '#3b7838');

  // 環島公路（柏油、兩邊白線、中間的虛線）
  const r0 = LY.road.y0 * T;
  const r1 = LY.road.y1 * T;
  px(c, '#5d6066', 0, r0, W, r1 - r0);
  for (let i = 0; i < 260; i += 1) px(c, rand() < 0.5 ? '#686b71' : '#53565c', Math.floor(rand() * W), Math.floor(r0 + rand() * (r1 - r0)), 2, 1);
  px(c, '#e8e6df', 0, r0 + 2, W, 1);
  px(c, '#e8e6df', 0, r1 - 3, W, 1);
  for (let x = 4; x < W; x += 22) px(c, '#e8e6df', x, Math.round((r0 + r1) / 2), 10, 1);
  px(c, '#b9b5aa', 0, r1, W, 2);

  // 公路以南：草地
  const grass = (x0: number, y0: number, x1: number, y1: number, base = '#86ad5e') => {
    px(c, base, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    const n = Math.floor((x1 - x0) * (y1 - y0) * 5);
    for (let i = 0; i < n; i += 1) px(c, rand() < 0.5 ? '#769d50' : '#9cc074', Math.floor(x0 * T + rand() * (x1 - x0) * T), Math.floor(y0 * T + rand() * (y1 - y0) * T), 2, 1);
  };
  grass(0, LY.road.y1 + 0.12, LY.W, LY.shore);
  // 港口的水泥地（候船室、堤道那一帶）
  px(c, '#cdcac2', 0, r1 + 2, 13.4 * T, SHORE - r1 - 2);
  for (let x = 0; x < 13.4 * T; x += 24) px(c, '#bdbab2', x, r1 + 2, 1, SHORE - r1 - 2);
  for (let y = r1 + 18; y < SHORE; y += 24) px(c, '#bdbab2', 0, y, 13.4 * T, 1);
  px(c, '#e8c33a', 0, LY.terminal.line * T + 30, 13.4 * T, 1);
  // 部落裡：主屋前、涼台下的石子地，和走到沙灘的小路
  px(c, '#b7b09f', LY.village.x0 * T, LY.pitY1 * T, (LY.village.x1 - LY.village.x0) * T, 2.2 * T);
  for (let i = 0; i < 420; i += 1) oval(c, LY.village.x0 * T + rand() * (LY.village.x1 - LY.village.x0) * T, LY.pitY1 * T + 2 + rand() * (2.2 * T - 4), 1.6, 1, rand() < 0.5 ? '#c7c0ae' : '#a19a8a');
  for (const [x0, x1] of [[19.6, 20.3], [22.9, 23.4], [28.2, 31]] as const) px(c, '#b7b09f', x0 * T, LY.pitY0 * T, (x1 - x0) * T, (LY.pitY1 - LY.pitY0) * T);
  for (const px0 of [15.8, 25, 33]) {
    for (let y = (LY.pitY1 + 2.2) * T; y < LY.sandY * T; y += 3) px(c, rand() < 0.5 ? '#c9b48a' : '#bba67c', Math.round(px0 * T + Math.sin(y * 0.1) * 2), y, 18, 3);
  }
  // 店家、民宿前的水泥地
  px(c, '#d4d0c6', (FISH_SHOP.x0 - 0.8) * T, LY.shopLine * T, (LY.W - FISH_SHOP.x0 + 0.8) * T, (20.6 - LY.shopLine) * T);
  for (let x = (FISH_SHOP.x0 - 0.8) * T; x < W; x += 20) px(c, '#c4c0b6', Math.round(x), LY.shopLine * T, 1, (20.6 - LY.shopLine) * T);
  // 地下屋的坑
  PITS.forEach((p, k) => paintPit(c, p.x0, p.x1, 300 + k * 17));

  // 沙灘
  const s0 = LY.sandY * T;
  px(c, '#e8d7aa', 13.4 * T, s0, (42 - 13.4) * T, SHORE - s0);
  for (let i = 0; i < 900; i += 1) px(c, rand() < 0.5 ? '#f3e4bc' : '#d8c494', Math.floor(13.4 * T + rand() * (42 - 13.4) * T), Math.floor(s0 + rand() * (SHORE - s0)), 1, 1);
  for (let x = 13.4 * T; x < 42 * T; x += 3) px(c, '#86ad5e', x, s0 - 1, 3, 2 + Math.round(Math.abs(Math.sin(x * 0.21)) * 3));
  px(c, 'rgba(150,120,70,0.25)', 13.4 * T, SHORE - 10, (42 - 13.4) * T, 10);
  // 東邊：礁岩海岸（看海的步道、黑黑的珊瑚礁岩、潮池）
  px(c, '#cfcac0', 42 * T, 22.6 * T, W - 42 * T, 3.4 * T);
  for (let x = 42 * T; x < W; x += 16) px(c, '#bfbab0', x, 22.6 * T, 1, 3.4 * T);
  px(c, '#a9a49a', 42 * T, 26 * T - 2, W - 42 * T, 2);
  px(c, '#45464a', 42 * T, 26 * T, W - 42 * T, SHORE - 26 * T + 6);
  for (let i = 0; i < 260; i += 1) {
    const x = 42 * T + rand() * (W - 42 * T);
    const y = 26 * T + 2 + rand() * (SHORE - 26 * T + 2);
    px(c, ['#5a5b60', '#36373b', '#6a6a6c'][Math.floor(rand() * 3)] ?? '#5a5b60', Math.round(x), Math.round(y), 2 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 2));
  }
  for (const [x, y] of [[44.2, 26.7], [49.8, 26.9], [55.6, 26.6]] as const) {
    oval(c, x * T, y * T, 7, 2.5, '#4fa6b6');
    px(c, 'rgba(255,255,255,0.5)', Math.round(x * T - 3), Math.round(y * T - 1), 3, 1);
  }
  // 礁岩和沙灘交界：沙上散著幾顆扁扁的黑石頭
  for (let i = 0; i < 9; i += 1) oval(c, 41.2 * T + rand() * 0.8 * T, 23.4 * T + rand() * 3.6 * T, 3 + rand() * 2, 1.6, rand() < 0.5 ? '#55565b' : '#6a6b70');

  // 海：近岸清澈的淺綠、往南變深藍
  const sea = c.createLinearGradient(0, SHORE, 0, H);
  sea.addColorStop(0, '#58c3c9');
  sea.addColorStop(0.35, '#2f97b5');
  sea.addColorStop(1, '#1b5a8a');
  c.fillStyle = sea;
  c.fillRect(0, SHORE, W, H - SHORE);
  // 近岸的珊瑚礁（水底淺色的一塊塊）
  for (let i = 0; i < 46; i += 1) oval(c, rand() * W, SHORE + 10 + rand() * 3.6 * T, 6 + rand() * 12, 2 + rand() * 3, `rgba(120, 215, 205, ${0.18 + rand() * 0.18})`);
  for (let i = 0; i < 280; i += 1) px(c, `rgba(255,255,255,${0.1 + rand() * 0.18})`, Math.floor(rand() * W), Math.floor(SHORE + 6 + rand() * (H - SHORE - 6)), 3 + Math.floor(rand() * 5), 1);
  // 港口那段的堤岸（水泥＋石塊）
  px(c, '#b5b1a8', 0, SHORE - 0.5 * T, 13.4 * T, 0.5 * T + 3);
  for (let x = 0; x < 13.4 * T; x += 12) px(c, '#9d998f', x, SHORE - 0.5 * T, 1, 0.5 * T + 3);
  px(c, '#e0ddd5', 0, SHORE - 0.5 * T, 13.4 * T, 1);
  for (let x = 2; x < 13.4 * T; x += 7 + rand() * 6) blob(c, x, SHORE + 4 + rand() * 3, 3 + rand() * 2, rand() < 0.5 ? '#6f6c66' : '#82807a');
  // 碼頭：堤道、長碼頭（水泥、黃色的邊線）
  const q = LY.quay;
  const st = LY.stem;
  px(c, 'rgba(10,30,50,0.35)', st.x0 * T + 3, SHORE, (st.x1 - st.x0) * T, (q.y1 - LY.shore) * T + 4);
  px(c, 'rgba(10,30,50,0.35)', q.x0 * T + 3, q.y0 * T + 4, (q.x1 - q.x0) * T, (q.y1 - q.y0) * T);
  px(c, '#c9c7c0', st.x0 * T, SHORE - 2, (st.x1 - st.x0) * T, (q.y0 - LY.shore) * T + 2);
  px(c, '#c9c7c0', q.x0 * T, q.y0 * T, (q.x1 - q.x0) * T, (q.y1 - q.y0) * T);
  for (let y = SHORE + 14; y < q.y0 * T; y += 16) px(c, '#b5b3ac', st.x0 * T, y, (st.x1 - st.x0) * T, 1);
  for (let x = q.x0 * T + 16; x < q.x1 * T; x += 24) px(c, '#b5b3ac', x, q.y0 * T, 1, (q.y1 - q.y0) * T);
  px(c, '#e8c33a', q.x0 * T, q.y0 * T + 1, (q.x1 - q.x0) * T, 1);
  px(c, '#e8c33a', st.x1 * T - 2, SHORE, 1, (q.y0 - LY.shore) * T);
  px(c, '#8a8880', q.x0 * T, q.y1 * T - 3, (q.x1 - q.x0) * T, 3);
  px(c, '#8a8880', st.x0 * T, SHORE, 2, (q.y0 - LY.shore) * T);
  for (let x = q.x0 * T + 10; x < q.x1 * T; x += 34) {
    px(c, '#26282c', x, q.y1 * T - 2, 6, 5);
    px(c, '#3e4046', x + 1, q.y1 * T - 1, 4, 1);
  }
}

// ── 蘭嶼燈塔：山頭上白色的混凝土塔、黑色的圓頂燈籠，塔腳一圈白牆 ──
const LH_W = 44;
const LH_H = 66;
function lighthouseSprite(night: boolean): HTMLCanvasElement {
  return cached(night ? 'ly-lh-n' : 'ly-lh-d', LH_W, LH_H, (c) => {
    const cx = LH_W / 2;
    const h = LH_H;
    // 塔腳的白牆、小屋
    px(c, '#e9e7e0', 4, h - 10, LH_W - 8, 10);
    px(c, '#c9c6bd', 4, h - 2, LH_W - 8, 2);
    px(c, '#ffffff', 4, h - 10, LH_W - 8, 1);
    px(c, '#f4f3ee', 6, h - 18, 12, 9);
    px(c, '#c9c6bd', 6, h - 19, 12, 1);
    px(c, '#4a5560', 9, h - 15, 3, 4);
    // 塔身（往上收一點）
    for (let y = h - 50; y < h - 9; y += 1) {
      const k = (y - (h - 50)) / 41;
      const half = Math.round(5 + k * 2);
      px(c, '#f6f5f0', cx - half, y, half * 2, 1);
      px(c, '#d4d1c8', cx + half - 3, y, 3, 1);
    }
    px(c, '#3a4048', cx - 1, h - 30, 2, 3);
    px(c, '#3a4048', cx - 1, h - 42, 2, 3);
    // 迴廊（黑色欄杆）
    px(c, '#2a2c30', cx - 8, h - 51, 16, 2);
    for (let x = cx - 8; x <= cx + 7; x += 2) px(c, '#2a2c30', x, h - 55, 1, 4);
    px(c, '#2a2c30', cx - 8, h - 55, 16, 1);
    // 燈籠（玻璃）、黑色圓頂
    px(c, night ? '#fff6d0' : '#a9c4d2', cx - 4, h - 58, 8, 6);
    px(c, '#2a2c30', cx - 4, h - 58, 1, 6);
    px(c, '#2a2c30', cx + 3, h - 58, 1, 6);
    c.fillStyle = '#22242a';
    c.beginPath();
    c.arc(cx, h - 58, 5, Math.PI, 0);
    c.fill();
    px(c, '#22242a', cx, h - 65, 1, 3);
  });
}
// 光束：一直在轉，轉到正對畫面時閃一下（實際是每 24 秒一組閃四次白光，這裡簡化成每 6 秒轉一圈、閃一次）
const LH_LAMP = { x: LY.lighthouse.x * T, y: LY.lighthouse.line * T - 55 };
const LH_LIGHT = { x: LH_LAMP.x, y: LH_LAMP.y, r: 10, color: 'rgba(255, 248, 220, 0.5)' };
function lighthouseFlash(seconds: number): number {
  return Math.pow(Math.max(0, Math.sin((seconds / 6) * Math.PI * 2)), 10);
}
function drawLighthouse(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const f = lighthouseFlash(d.seconds);
  LH_LIGHT.r = 10 + f * 26;
  if (d.night) {
    // 光束：從燈籠往兩邊（對面那條被塔擋住看不到），長度照轉的角度縮放
    const a = (d.seconds / 6) * Math.PI * 2;
    const reach = Math.cos(a) * 15 * T;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, LY.hillFoot * T);
    c.clip();
    const g = c.createLinearGradient(LH_LAMP.x, 0, LH_LAMP.x + reach, 0);
    g.addColorStop(0, 'rgba(255, 246, 210, 0.22)');
    g.addColorStop(1, 'rgba(255, 246, 210, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(LH_LAMP.x, LH_LAMP.y - 1);
    c.lineTo(LH_LAMP.x + reach, LH_LAMP.y - 10);
    c.lineTo(LH_LAMP.x + reach, LH_LAMP.y + 8);
    c.closePath();
    c.fill();
    c.restore();
  }
  blit(c, lighthouseSprite(d.night), LH_LAMP.x - LH_W / 2, LY.lighthouse.line * T);
  if (d.night && f > 0.05) px(c, `rgba(255,255,240,${0.5 + f * 0.5})`, Math.round(LH_LAMP.x - 3), Math.round(LH_LAMP.y - 2), 6, 4);
}

// ── 開元港候船室：白色的一層樓、藍色的斜屋頂、大片窗、售票口，門口的船班看板 ──
const TERMINAL_H = 58;
function terminalSprite(): HTMLCanvasElement {
  const w = Math.round((LY.terminal.x1 - LY.terminal.x0) * T);
  return cached('ly-terminal', w, TERMINAL_H, (c) => {
    const h = TERMINAL_H;
    // 斜屋頂（藍色鐵皮）
    c.fillStyle = '#2f6fa8';
    c.beginPath();
    c.moveTo(6, 10);
    c.lineTo(w - 6, 10);
    c.lineTo(w, 24);
    c.lineTo(0, 24);
    c.closePath();
    c.fill();
    for (let x = 4; x < w; x += 5) px(c, '#285f92', x, 11 + (x < 6 || x > w - 6 ? 6 : 0), 1, 13);
    px(c, '#1f4f80', 0, 23, w, 2);
    // 牆、窗、門
    px(c, '#f2f0ea', 4, 25, w - 8, h - 25);
    px(c, '#d6d3ca', 4, h - 3, w - 8, 3);
    // 牆上一條拼板舟的紅黑三角紋（當地常見的裝飾）
    for (let x = 6; x < w - 8; x += 6) {
      c.fillStyle = (x / 6) % 2 < 1 ? BOAT_RED : BOAT_BLACK;
      c.beginPath();
      c.moveTo(x, 31);
      c.lineTo(x + 6, 31);
      c.lineTo(x + 3, 27);
      c.closePath();
      c.fill();
    }
    for (let x = 12; x < w - 40; x += 22) {
      px(c, '#3e5a70', x, 35, 16, 13);
      px(c, '#9cc6dc', x + 1, 36, 14, 5);
      px(c, '#f2f0ea', x + 7, 35, 1, 13);
    }
    // 售票口
    px(c, '#3e5a70', w - 38, 37, 12, 9);
    px(c, '#c9d8e0', w - 37, 38, 10, 4);
    // 玻璃門
    const dx = Math.round(w / 2) - 9;
    px(c, '#2a3a48', dx, 35, 18, h - 38);
    px(c, '#7fb0c8', dx + 1, 36, 7, h - 40);
    px(c, '#7fb0c8', dx + 10, 36, 7, h - 40);
    // 招牌
    px(c, '#ffffff', w / 2 - 34, 13, 68, 9);
    px(c, '#1f4f80', w / 2 - 34, 21, 68, 1);
    text(c, '開元港 候船室', w / 2, 17.5, '#1f4f80', `900 7px ${FONT_TC}`);
  });
}
// 港邊的機車出租：一排機車、一塊手寫的牌子（來蘭嶼的人多半在港口租機車環島）
const RENTAL = { x0: 1.6, y: 20.4, n: 5 };
function drawRental(c: CanvasRenderingContext2D): void {
  for (let k = 0; k < RENTAL.n; k += 1) drawParkedScooter(c, RENTAL.x0 + k * 0.8, RENTAL.y, SCOOTER_COLORS[(k * 2 + 1) % SCOOTER_COLORS.length] ?? '#e25a4a');
  const cx = Math.round((RENTAL.x0 + RENTAL.n * 0.8 + 0.2) * T);
  const by = Math.round(RENTAL.y * T);
  px(c, '#6e5038', cx - 1, by - 14, 2, 14);
  px(c, '#f4efe0', cx - 11, by - 24, 22, 11);
  px(c, '#8a6a48', cx - 11, by - 14, 22, 1);
  text(c, '機車出租', cx, by - 18.5, '#c8382a', `900 5px ${FONT_TC}`);
}
// 門口的船班看板（通用的字）
function drawFerryBoard(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(10.2 * T);
  const by = Math.round(16.9 * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by, 18, 2);
  px(c, '#4a4d55', cx - 7, by - 10, 2, 10);
  px(c, '#4a4d55', cx + 5, by - 10, 2, 10);
  px(c, '#1f4f80', cx - 10, by - 24, 20, 15);
  px(c, d.night ? '#ffe9a8' : '#ffffff', cx - 8, by - 22, 16, 2);
  text(c, '台東', cx, by - 16, d.night ? '#ffe9a8' : '#ffffff', `900 5px ${FONT_TC}`);
  px(c, '#f6c945', cx - 6, by - 12, 12, 1);
}

// ── 工作房：高腳的木造小屋（地板架高、茅草屋頂），放工具、也可以睡覺 ──
const WORK_H = 48;
function workshopSprite(): HTMLCanvasElement {
  const w = Math.round((WORKSHOP.x1 - WORKSHOP.x0) * T);
  return cached('ly-workshop', w, WORK_H, (c) => {
    const h = WORK_H;
    // 架高的柱子、地板下的陰影
    px(c, 'rgba(0,0,0,0.25)', 2, h - 3, w - 4, 3);
    for (const x of [4, w / 2 - 1, w - 7]) px(c, '#5a4030', Math.round(x), h - 12, 3, 12);
    px(c, '#6e5038', 2, h - 14, w - 4, 3);
    // 木板牆、門
    px(c, '#8a6a48', 4, h - 30, w - 8, 16);
    for (let x = 7; x < w - 5; x += 4) px(c, '#74563a', x, h - 30, 1, 16);
    px(c, '#2a1f18', w / 2 - 4, h - 26, 8, 11);
    px(c, '#b08a5c', 4, h - 30, w - 8, 1);
    // 茅草的兩坡頂
    c.fillStyle = THATCH;
    c.beginPath();
    c.moveTo(-1, h - 28);
    c.lineTo(w / 2, h - 46);
    c.lineTo(w + 1, h - 28);
    c.closePath();
    c.fill();
    for (let y = h - 44; y < h - 28; y += 3) {
      const k = (y - (h - 46)) / 18;
      px(c, THATCH_DARK, Math.round(w / 2 - k * (w / 2 + 1)), y, Math.round(k * (w + 2)), 1);
    }
    px(c, '#5e5038', w / 2 - 2, h - 47, 4, 2);
  });
}

// ── 涼台：四根柱子把木頭地板架高，上面是茅草屋頂；族人在上面乘涼、聊天、看海、看出海的船回來 ──
// cx 是中間（格），sy 是坐的高度（座位的 y）：地板的前緣就在座位那一條，柱子往下到地面
function drawPlatform(c: CanvasRenderingContext2D, x: number, sy: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(sy * T);
  const half = 23;
  // 地面的陰影、後面兩根柱子
  px(c, 'rgba(0,0,0,0.22)', cx - half, by + 9, half * 2, 3);
  px(c, '#5a4030', cx - half + 4, by - 36, 3, 36);
  px(c, '#5a4030', cx + half - 7, by - 36, 3, 36);
  // 屋頂（茅草、兩坡）
  c.fillStyle = THATCH;
  c.beginPath();
  c.moveTo(cx - half - 5, by - 32);
  c.lineTo(cx - half + 6, by - 46);
  c.lineTo(cx + half - 6, by - 46);
  c.lineTo(cx + half + 5, by - 32);
  c.closePath();
  c.fill();
  for (let y = by - 44; y < by - 32; y += 3) px(c, THATCH_DARK, cx - half - 2, y, half * 2 + 4, 1);
  for (let x2 = cx - half; x2 < cx + half; x2 += 5) px(c, THATCH_LIGHT, x2, by - 33, 1, 2);
  px(c, '#5e5038', cx - half + 6, by - 47, half * 2 - 12, 2);
  px(c, 'rgba(0,0,0,0.25)', cx - half - 3, by - 32, half * 2 + 6, 2);
  // 地板（從斜上方看得到板面）
  px(c, '#a37a4c', cx - half, by - 12, half * 2, 10);
  for (let y = by - 10; y < by - 2; y += 3) px(c, '#8c6640', cx - half, y, half * 2, 1);
  px(c, '#bf9462', cx - half, by - 12, half * 2, 1);
  px(c, '#6e5038', cx - half, by - 2, half * 2, 3);
  // 前面兩根柱子（從地面一路到屋頂）、柱腳的石頭
  for (const x2 of [cx - half + 1, cx + half - 4]) {
    px(c, '#6a4a34', x2, by - 33, 3, 44);
    px(c, '#7f5c40', x2, by - 33, 1, 44);
    oval(c, x2 + 1.5, by + 10, 3, 1.6, '#8f8a80');
  }
  // 側邊架著的木梯（一根原木刻出踏階）
  px(c, '#6e5038', cx + half + 2, by - 1, 3, 11);
  for (let y = by; y < by + 10; y += 3) px(c, '#4a3524', cx + half + 2, y, 3, 1);
}

// ── 曬飛魚的架子：兩根柱子、橫竿上一排排剖開的飛魚 ──
function drawRack(c: CanvasRenderingContext2D, x0t: number, x1t: number, y: number): void {
  const x0 = Math.round(x0t * T);
  const x1 = Math.round(x1t * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.18)', x0, by, x1 - x0, 2);
  for (const x of [x0, x1 - 2, Math.round((x0 + x1) / 2)]) px(c, '#6e5038', x, by - 26, 2, 26);
  for (const ry of [by - 25, by - 14]) {
    px(c, '#8a6a48', x0 - 2, ry, x1 - x0 + 4, 2);
    // 剖開的飛魚：銀藍色的身體、深色的頭（頭朝上掛著）
    for (let x = x0 + 3; x < x1 - 3; x += 5) {
      px(c, '#2e3a48', x, ry + 2, 3, 2);
      px(c, '#9fb3c4', x, ry + 4, 3, 6);
      px(c, '#d8e2ea', x + 1, ry + 4, 1, 5);
      px(c, '#6e8296', x, ry + 9, 3, 1);
    }
  }
}

// ── 拼板舟：細長的白色船身（看得到側板一整片白），兩端高高翹起；
// 沿著船舷是水平的帶狀紋（紅、黑、白相間，帶子裡是小三角和折線），船眼紋（同心圓）只畫在兩端翹起的高處 ──
const CANOE_SIZE = { sea: { w: 58, h: 26 }, small: { w: 80, h: 34 }, big: { w: 96, h: 40 } } as const;
type CanoeSize = keyof typeof CANOE_SIZE;
function canoeSprite(size: CanoeSize): HTMLCanvasElement {
  const { w, h } = CANOE_SIZE[size];
  return cached(`ly-canoe5-${size}`, w, h, (c) => {
    // 船中段側板的高度、兩端翹起的量
    const side = Math.round(h * 0.5);
    const mid = w / 2;
    const kk = (x: number): number => Math.min(1, Math.abs(x + 0.5 - mid) / mid);
    // 船舷（上緣）、船底：中段平直，到兩端才一起收尖往上翹
    const gun = (x: number): number => h - 2 - side - Math.pow(kk(x), 4) * (h - 3 - side);
    const keel = (x: number): number => h - 2 - Math.pow(kk(x), 3.2) * (h - 6);
    for (let x = 0; x < w; x += 1) {
      const g = Math.round(gun(x));
      const b = Math.round(keel(x));
      if (b <= g) continue;
      // 白色的側板
      px(c, BOAT_WHITE, x, g, 1, b - g);
      // 船底的陰影、底線
      px(c, 'rgba(60,50,40,0.16)', x, b - 3, 1, 3);
      px(c, '#6e6a62', x, b - 1, 1, 1);
      // 船舷的黑邊
      px(c, BOAT_BLACK, x, g, 1, 1);
      // 側板的拼縫（淡淡的一條，看得出是木板拼的）
      const seam = Math.round(g + (b - g) * 0.62);
      if (seam > g + 11 || (size === 'sea' && seam > g + 9)) px(c, '#d6cfbd', x, seam, 1, 1);
      // 水平的帶狀紋：只畫在船身中段（兩端翹起的地方留白）
      if (kk(x) > 0.6) continue;
      const row = (dy: number, col: string) => {
        if (g + dy < b - 3) px(c, col, x, g + dy, 1, 1);
      };
      // 紅帶（裡面一排白色的小三角）
      row(2, BOAT_RED);
      row(3, BOAT_RED);
      row(4, BOAT_RED);
      const t = x % 6;
      if (t === 2) row(3, BOAT_WHITE);
      if (t >= 1 && t <= 3) row(4, BOAT_WHITE);
      row(5, BOAT_BLACK);
      // 白帶裡一條黑色的細折線
      const z = Math.abs((x % 6) - 3);
      row(6 + Math.min(2, z), BOAT_BLACK);
      row(9, BOAT_BLACK);
      if (size !== 'sea') {
        row(10, BOAT_RED);
        row(11, BOAT_RED);
      }
    }
    // 船眼紋：兩端翹起的高處各一個同心圓（黑、白、紅、黑點），大船外圈多一圈紅黑相間的小點
    const r = size === 'big' ? 4 : size === 'small' ? 3.5 : 2.5;
    for (const sgn of [-1, 1]) {
      const ex = Math.round(mid + sgn * mid * 0.72);
      const ey = Math.round((gun(ex) + keel(ex)) / 2) - 1;
      if (size === 'big') {
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2;
          px(c, k % 2 ? BOAT_RED : BOAT_BLACK, Math.round(ex + Math.cos(a) * (r + 1.6)), Math.round(ey + Math.sin(a) * (r + 1.6)), 1, 1);
        }
      }
      blob(c, ex + 0.5, ey + 0.5, r, BOAT_BLACK);
      blob(c, ex + 0.5, ey + 0.5, r - 1, BOAT_WHITE);
      blob(c, ex + 0.5, ey + 0.5, Math.max(1, r - 2), BOAT_RED);
      px(c, BOAT_BLACK, ex, ey, 1, 1);
    }
    // 翹起的船頭、船尾尖端塗黑；大船的尖端插一撮羽毛
    for (const tx of [0, w - 2]) {
      const g = Math.round(gun(tx));
      px(c, BOAT_BLACK, tx, g, 2, 3);
      if (size === 'big') {
        px(c, '#2a2626', tx + (tx ? 1 : 0), g - 4, 1, 4);
        px(c, '#f2f0ea', tx - (tx ? 0 : 0), g - 6, 2, 2);
      }
    }
  });
}
// 沙灘上的拼板舟：墊在兩根圓木上
function drawCanoe(c: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, big: boolean): void {
  const { w } = CANOE_SIZE[big ? 'big' : 'small'];
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(60,40,20,0.22)', cx - w / 2 + 6, by - 1, w - 12, 3);
  for (const k of [-0.26, 0.26]) {
    px(c, '#6e5038', Math.round(cx + k * w) - 4, by - 3, 8, 3);
    px(c, '#8a6a48', Math.round(cx + k * w) - 4, by - 3, 8, 1);
  }
  c.save();
  c.translate(cx, 0);
  c.scale(dir, 1);
  blit(c, canoeSprite(big ? 'big' : 'small'), -w / 2, by - 2);
  c.restore();
}

// ── 東邊的店：烤飛魚店、芋頭小舖、民宿（水泥平頂屋，屋頂上有水塔）──
function shopSprite(kind: 'fish' | 'taro'): HTMLCanvasElement {
  const b = kind === 'fish' ? FISH_SHOP : TARO_SHOP;
  const w = Math.round((b.x1 - b.x0) * T);
  const h = kind === 'fish' ? 56 : 64;
  return cached(`ly-shop-${kind}`, w, h, (c) => {
    const wall = kind === 'fish' ? '#f1ede2' : '#e9dfc4';
    // 平頂、水塔
    px(c, '#d8d2c2', 2, 12, w - 4, 4);
    px(c, '#3e6f8f', w - 18, 2, 12, 10);
    px(c, '#5a8aaa', w - 18, 2, 12, 2);
    // 牆
    px(c, wall, 3, 16, w - 6, h - 16);
    px(c, 'rgba(0,0,0,0.12)', w - 6, 16, 3, h - 16);
    if (kind === 'fish') {
      // 拼板舟紋的彩繪帶
      for (let x = 4; x < w - 6; x += 6) {
        c.fillStyle = (x / 6) % 2 < 1 ? BOAT_RED : BOAT_BLACK;
        c.beginPath();
        c.moveTo(x, 20);
        c.lineTo(x + 6, 20);
        c.lineTo(x + 3, 24);
        c.closePath();
        c.fill();
      }
      // 遮雨棚、店面（掛著幾串曬乾的飛魚）
      px(c, '#2f8a8a', 0, 26, w, 5);
      for (let x = 0; x < w; x += 6) px(c, '#3aa0a0', x, 26, 3, 5);
      px(c, '#3a2c22', 8, 32, w - 16, h - 34);
      px(c, '#8a6a48', 8, h - 12, w - 16, 3);
      for (let x = 13; x < w - 12; x += 7) {
        px(c, '#9fb3c4', x, 33, 3, 7);
        px(c, '#2e3a48', x, 33, 3, 1);
      }
      // 招牌
      px(c, '#fbf6e8', w / 2 - 20, 5, 40, 10);
      px(c, BOAT_RED, w / 2 - 20, 14, 40, 1);
      text(c, '烤飛魚', w / 2, 10, BOAT_RED, `900 7px ${FONT_TC}`);
    } else {
      // 兩層：二樓的小窗、一樓的店面（竹簍裡的芋頭）
      px(c, '#4a6a80', 10, 20, 10, 9);
      px(c, '#4a6a80', w - 22, 20, 10, 9);
      px(c, '#9cc6dc', 11, 21, 8, 3);
      px(c, '#9cc6dc', w - 21, 21, 8, 3);
      px(c, '#7a5aa0', 0, 33, w, 5);
      for (let x = 0; x < w; x += 6) px(c, '#9070b8', x, 33, 3, 5);
      px(c, '#3a2c22', 7, 39, w - 14, h - 41);
      px(c, '#8a6a48', 7, h - 11, w - 14, 3);
      for (let k = 0; k < 3; k += 1) {
        const x = 12 + k * 16;
        px(c, '#a88a52', x, h - 16, 12, 5);
        for (let j = 0; j < 3; j += 1) blob(c, x + 3 + j * 3, h - 17, 2, j % 2 ? '#8a6a8a' : '#a0809a');
      }
      px(c, '#fbf6e8', w / 2 - 16, 5, 32, 10);
      px(c, '#7a5aa0', w / 2 - 16, 14, 32, 1);
      text(c, '芋頭', w / 2, 10, '#6a4a90', `900 7px ${FONT_TC}`);
    }
  });
}
const MINSU_H = 70;
function minsuSprite(): HTMLCanvasElement {
  const w = Math.round((MINSU.x1 - MINSU.x0) * T);
  return cached('ly-minsu', w, MINSU_H, (c) => {
    const h = MINSU_H;
    // 平頂、水塔、太陽能熱水器
    px(c, '#d8d2c2', 2, 6, w - 4, 4);
    px(c, '#3e6f8f', 14, 0, 12, 7);
    px(c, '#5a8aaa', 14, 0, 12, 2);
    px(c, '#2a3a50', w - 40, 1, 22, 5);
    // 牆（淺藍）
    px(c, '#dfeef0', 3, 10, w - 6, h - 10);
    px(c, 'rgba(0,0,0,0.1)', w - 7, 10, 4, h - 10);
    // 二樓：陽台欄杆、窗
    for (let x = 10; x < w - 14; x += 26) {
      px(c, '#3e5a70', x, 15, 16, 14);
      px(c, '#9cc6dc', x + 1, 16, 14, 6);
    }
    px(c, '#ffffff', 3, 31, w - 6, 2);
    for (let x = 4; x < w - 4; x += 4) px(c, '#ffffff', x, 33, 1, 4);
    px(c, '#c9d8dc', 3, 37, w - 6, 1);
    // 牆上一條拼板舟的紅黑三角紋彩繪
    for (let x = 6; x < w - 8; x += 6) {
      c.fillStyle = (x / 6) % 2 < 1 ? BOAT_RED : BOAT_BLACK;
      c.beginPath();
      c.moveTo(x, 44);
      c.lineTo(x + 6, 44);
      c.lineTo(x + 3, 40);
      c.closePath();
      c.fill();
    }
    px(c, BOAT_BLACK, 6, 44, w - 14, 1);
    // 一樓：藍色的門、窗
    px(c, '#2f6fa8', 14, h - 24, 14, 24);
    px(c, '#4a8ac0', 15, h - 23, 5, 22);
    px(c, '#4a8ac0', 22, h - 23, 5, 22);
    for (const x of [40, 70]) {
      px(c, '#3e5a70', x, h - 22, 18, 12);
      px(c, '#9cc6dc', x + 1, h - 21, 16, 5);
    }
    // 招牌（通用的字）
    px(c, '#2f6fa8', w - 60, 46, 50, 9);
    text(c, '海邊民宿', w - 35, 50.5, '#ffffff', `900 6px ${FONT_TC}`);
  });
}
// 烤飛魚店門口的炭烤爐（冒煙）
const GRILL = { x: 36.6, y: 16.9 };
function drawGrill(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(GRILL.x * T);
  const by = Math.round(GRILL.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 8, by, 16, 2);
  px(c, '#3a3c42', cx - 6, by - 4, 2, 4);
  px(c, '#3a3c42', cx + 4, by - 4, 2, 4);
  px(c, '#4a4d55', cx - 8, by - 9, 16, 5);
  px(c, d.night ? '#ff8a3a' : '#c84a2a', cx - 7, by - 10, 14, 1);
  for (let k = 0; k < 3; k += 1) {
    px(c, '#9fb3c4', cx - 6 + k * 5, by - 12, 4, 2);
    px(c, '#2e3a48', cx - 6 + k * 5, by - 12, 1, 2);
  }
  for (let k = 0; k < 3; k += 1) {
    const t = (d.seconds * 0.5 + k / 3) % 1;
    px(c, `rgba(240,240,240,${0.45 * (1 - t)})`, Math.round(cx - 3 + k * 3 + Math.sin(d.seconds * 1.5 + k) * 3), Math.round(by - 14 - t * 16), 3, 2);
  }
}

// ── 木桌、坐的木頭長凳 ──
function drawWoodTable(c: CanvasRenderingContext2D, x: number, y: number, food: 'fish' | 'tea'): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 17, by + 1, 34, 3);
  px(c, '#5a3e26', cx - 15, by - 5, 2, 6);
  px(c, '#5a3e26', cx + 13, by - 5, 2, 6);
  px(c, '#8a5a32', cx - 17, by - 9, 34, 5);
  px(c, '#b07a46', cx - 17, by - 9, 34, 1);
  for (const dx of [-10, 4]) {
    if (food === 'fish') {
      px(c, '#f4f0e6', cx + dx, by - 11, 8, 2);
      px(c, '#7a6a52', cx + dx + 1, by - 12, 6, 1);
    } else {
      px(c, '#f4f0e6', cx + dx + 1, by - 13, 4, 4);
      px(c, '#c8a060', cx + dx + 1, by - 13, 4, 1);
    }
  }
  if (food === 'tea') {
    blob(c, cx - 1, by - 12, 3, '#6a8a3a');
    px(c, '#f2f0ea', cx - 1, by - 16, 1, 2);
  }
}
function drawSeatBench(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 6, by + 1, 12, 2);
  px(c, '#5a3e26', cx - 5, by - 2, 2, 3);
  px(c, '#5a3e26', cx + 3, by - 2, 2, 3);
  px(c, '#8a5a32', cx - 6, by - 5, 12, 3);
  px(c, '#b07a46', cx - 6, by - 5, 12, 1);
}
function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = LANYU_SEATS[i];
  if (!s) return;
  if (i >= 8) drawSeatBench(c, s.x, s.y);
}

// ── 礁岩、林投、山羊 ──
// 海岸的黑色礁岩（珊瑚礁石灰岩，尖尖凹凹的）
function drawReefRock(c: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number): void {
  const rand = seeded(seed);
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const w = Math.round(14 * s);
  const hgt = Math.round(10 * s);
  px(c, 'rgba(0,0,0,0.25)', cx - w, by - 1, w * 2, 3);
  c.fillStyle = '#6a6a6e';
  c.beginPath();
  c.moveTo(cx - w, by);
  for (let k = 0; k <= 8; k += 1) {
    const xx = cx - w + (k / 8) * w * 2;
    const yy = by - hgt * Math.sin((k / 8) * Math.PI) - (k % 2 ? rand() * 4 * s : 0);
    c.lineTo(xx, yy);
  }
  c.lineTo(cx + w, by);
  c.closePath();
  c.fill();
  for (let k = 0; k < 8 * s; k += 1) px(c, rand() < 0.5 ? '#626368' : '#36373b', Math.round(cx - w * 0.7 + rand() * w * 1.4), Math.round(by - hgt * 0.8 + rand() * hgt * 0.7), 2, 1);
  px(c, 'rgba(255,255,255,0.15)', cx - Math.round(w * 0.4), by - hgt + 1, Math.round(w * 0.6), 1);
}
const REEF_ROCKS: [number, number, number][] = [
  [43.6, 27.2, 1],
  [50, 27.3, 0.8],
  [56.4, 27.1, 1.1],
];
// 林投（海邊的灌木，長長的葉子往外翻）
function drawPandanus(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 10, by, 20, 2);
  for (const dx of [-3, 0, 3]) px(c, '#7a6040', cx + dx, by - 6, 1, 6);
  c.strokeStyle = '#4f8a3a';
  c.lineWidth = 2;
  for (const [dx, dy] of [[-12, -4], [-9, -12], [-3, -16], [4, -15], [10, -11], [12, -3], [0, -10]] as const) {
    c.beginPath();
    c.moveTo(cx, by - 6);
    c.quadraticCurveTo(cx + dx * 0.4, by - 6 + dy, cx + dx, by - 6 + dy * 0.6);
    c.stroke();
  }
  blob(c, cx + 4, by - 9, 2.5, '#d8a038');
}
const PANDANUS: [number, number][] = [[13.9, 21.4], [35.6, 21.2], [41, 21.3]];
const PALMS: [number, number][] = [[38.6, 21.4], [12.8, 19.6]];

// 放養的山羊：在路邊、坡上慢慢晃（有時停下來低頭吃草）
interface Goat {
  x: number;
  y: number;
  range: number;
  speed: number;
  ph: number;
  coat: string;
  patch: string;
}
const GOATS: Goat[] = [
  { x: 27, y: 12.15, range: 2.6, speed: 0.05, ph: 0, coat: '#f2efe8', patch: '#3a3230' },
  { x: 29.2, y: 12.35, range: 2, speed: 0.06, ph: 2, coat: '#6a4a34', patch: '#2a201a' },
  { x: 46, y: 12.2, range: 2.2, speed: 0.045, ph: 4, coat: '#2a2624', patch: '#f2efe8' },
  { x: 38, y: 9.4, range: 1.4, speed: 0.04, ph: 1, coat: '#f2efe8', patch: '#8a6a48' },
  { x: 55.8, y: 22.2, range: 0.9, speed: 0.05, ph: 3, coat: '#8a6a48', patch: '#2a201a' },
];
function goatPos(g: Goat, s: number): { x: number; dir: 1 | -1; walking: boolean } {
  const t = s * g.speed + g.ph;
  const v = Math.cos(t);
  return { x: g.x + Math.sin(t) * g.range, dir: v >= 0 ? 1 : -1, walking: Math.abs(v) > 0.35 };
}
function drawGoat(c: CanvasRenderingContext2D, g: Goat, d: DrawCtx): void {
  const p = goatPos(g, d.seconds);
  const cx = Math.round(p.x * T);
  const by = Math.round(g.y * T);
  const step = p.walking && Math.floor(d.seconds * 4) % 2 === 0;
  const graze = !p.walking && Math.sin(d.seconds * 0.7 + g.ph) > 0;
  c.save();
  c.translate(cx, 0);
  c.scale(p.dir, 1);
  px(c, 'rgba(0,0,0,0.2)', -6, by, 12, 2);
  // 腳
  px(c, '#2a2422', -5, by - 4, 1, 4 - (step ? 1 : 0));
  px(c, '#2a2422', -3, by - 4, 1, 4 - (step ? 0 : 1));
  px(c, '#2a2422', 3, by - 4, 1, 4 - (step ? 1 : 0));
  px(c, '#2a2422', 5, by - 4, 1, 4 - (step ? 0 : 1));
  // 身體、斑塊、短尾巴
  px(c, g.coat, -6, by - 9, 13, 5);
  px(c, g.patch, -2, by - 9, 4, 3);
  px(c, g.coat, -7, by - 10, 2, 2);
  // 頭、角、鬍子
  const hy = graze ? by - 6 : by - 12;
  px(c, g.coat, 6, hy, 4, 4);
  px(c, '#2a2422', 9, hy + 1, 1, 1);
  px(c, '#5a4a3a', 6, hy - 2, 1, 2);
  px(c, '#5a4a3a', 7, hy - 3, 1, 1);
  px(c, g.patch, 8, hy + 4, 1, 2);
  px(c, g.coat, 6, by - 8, 2, hy < by - 8 ? 2 : 0);
  c.restore();
}

// ── 客輪（從台東來的白色客船）：藍色的腰帶、兩層一排排窗、駕駛台在前面 ──
const SHIP_W = 224;
const SHIP_H = 64;
function shipSprite(night: boolean): HTMLCanvasElement {
  return cached(night ? 'ly-ship-n' : 'ly-ship-d', SHIP_W, SHIP_H, (c) => {
    const w = SHIP_W;
    const h = SHIP_H;
    const win = night ? '#ffe9a8' : '#2a4a66';
    // 船身：船頭在左（西）
    c.fillStyle = '#f6f6f2';
    c.beginPath();
    c.moveTo(0, h - 24);
    c.lineTo(w - 4, h - 24);
    c.lineTo(w, h - 20);
    c.lineTo(w - 3, h);
    c.lineTo(16, h);
    c.closePath();
    c.fill();
    px(c, '#1f4f8a', 14, h - 6, w - 17, 6);
    px(c, '#2f8ad0', 6, h - 15, w - 10, 3);
    px(c, '#58b0e0', 10, h - 11, w - 14, 1);
    text(c, '台東 ⇄ 蘭嶼', 64, h - 19, '#1f4f8a', `900 6px ${FONT_TC}`);
    for (let x = 96; x < w - 12; x += 8) px(c, win, x, h - 21, 4, 3);
    // 上層客艙（兩層，往船尾收）
    const deck = (x0: number, x1: number, y: number, hh: number) => {
      px(c, '#fbfbf8', x0, y, x1 - x0, hh);
      px(c, '#d8dbe0', x0, y + hh - 1, x1 - x0, 1);
      for (let x = x0 + 5; x < x1 - 5; x += 7) px(c, win, x, y + 3, 5, hh - 6);
      px(c, '#c9ced6', x0, y - 3, x1 - x0, 1);
      for (let x = x0; x < x1; x += 4) px(c, '#c9ced6', x, y - 3, 1, 3);
    };
    deck(26, w - 14, h - 36, 12);
    deck(44, w - 50, h - 48, 11);
    // 駕駛台（斜斜的深色大窗）
    c.fillStyle = '#fbfbf8';
    c.beginPath();
    c.moveTo(30, h - 37);
    c.lineTo(42, h - 58);
    c.lineTo(90, h - 58);
    c.lineTo(90, h - 37);
    c.closePath();
    c.fill();
    px(c, '#2a3a4a', 46, h - 55, 40, 6);
    if (night) px(c, 'rgba(120,220,255,0.5)', 46, h - 55, 40, 6);
    // 桅杆、雷達
    px(c, '#9aa3b2', 70, h - 64, 2, 7);
    px(c, '#c9ced6', 64, h - 63, 14, 2);
    // 救生筏（白色圓筒）、船尾的旗桿
    for (const x of [110, 136, 162]) px(c, '#e8e8e4', x, h - 40, 12, 4);
    px(c, '#9aa3b2', w - 8, h - 40, 1, 16);
  });
}
// 客輪的時刻：一趟 160 秒：0–22 秒從東邊開進來（船頭朝西）、22–110 秒靠岸（舷梯放下）、
// 110–124 秒收舷梯、慢慢原地轉向、124–146 秒往東開出去，之後外海沒有船
const SHIP_CYCLE = 160;
interface ShipState {
  x: number;
  dir: -1 | 1;
  sx: number;
  docked: boolean;
  moving: boolean;
  visible: boolean;
}
function shipState(seconds: number): ShipState {
  const t = seconds % SHIP_CYCLE;
  const dock = LY.ship.x0 * T;
  const away = W + 12;
  if (t < 22) {
    const k = t / 22;
    const e = 1 - Math.pow(1 - k, 2);
    return { x: away + (dock - away) * e, dir: -1, sx: 1, docked: false, moving: true, visible: true };
  }
  if (t < 110) return { x: dock, dir: -1, sx: 1, docked: true, moving: false, visible: true };
  if (t < 124) {
    const k = (t - 110) / 14;
    const e = (1 - Math.cos(Math.PI * k)) / 2;
    return { x: dock + e * 10, dir: 1, sx: Math.cos(Math.PI * e), docked: false, moving: false, visible: true };
  }
  if (t < 146) {
    const k = (t - 124) / 22;
    return { x: dock + 10 + (away - dock - 10) * k * k, dir: 1, sx: -1, docked: false, moving: true, visible: true };
  }
  return { x: away, dir: 1, sx: -1, docked: false, moving: false, visible: false };
}
const SHIP_LIGHT_AT = [0.3, 0.6, 0.85];
const SHIP_LIGHTS: { x: number; y: number; r: number; color: string }[] = SHIP_LIGHT_AT.map(() => ({ x: 0, y: LY.ship.water * T - 34, r: 0, color: 'rgba(255, 230, 170, 0.35)' }));
function drawShip(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = shipState(d.seconds);
  const mid = s.x + SHIP_W / 2;
  SHIP_LIGHTS.forEach((l, k) => {
    l.x = mid + ((SHIP_LIGHT_AT[k] ?? 0.5) - 0.5) * SHIP_W * s.sx;
    l.r = s.visible ? 34 * Math.max(0.4, Math.abs(s.sx)) : 0;
  });
  if (!s.visible) return;
  const by = LY.ship.water * T + Math.round(Math.sin(d.seconds * 0.5) * 0.7);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  if (s.moving) {
    const tail = s.dir < 0 ? s.x + SHIP_W : s.x;
    for (let k = 0; k < 10; k += 1) {
      const wx = tail + (s.dir < 0 ? 1 : -1) * (k * 8 + ((d.seconds * 20) % 8));
      px(c, `rgba(255,255,255,${0.6 - k * 0.05})`, Math.round(wx), Math.round(by - 2 + (k % 2) * 3), 7, 2);
    }
  }
  if (!s.moving && !s.docked) {
    for (let k = 0; k < 8; k += 1) {
      const wx = mid + Math.cos(d.seconds * 0.8 + k) * SHIP_W * 0.45;
      px(c, 'rgba(255,255,255,0.5)', Math.round(wx), Math.round(by - 1 + (k % 3)), 6, 1);
    }
  }
  const hw = (SHIP_W / 2) * Math.abs(s.sx);
  px(c, 'rgba(10,30,45,0.35)', Math.round(mid - hw + 6), by + 1, Math.max(4, Math.round(hw * 2 - 12)), 3);
  c.translate(Math.round(mid), 0);
  const sx = Math.abs(s.sx) < 0.12 ? (s.sx < 0 ? -0.12 : 0.12) : s.sx;
  c.scale(sx, 1);
  blit(c, shipSprite(d.night), -SHIP_W / 2, by);
  c.restore();
}
function drawGangway(c: CanvasRenderingContext2D, d: DrawCtx): void {
  if (!shipState(d.seconds).docked) return;
  const gx = Math.round(LY.gangwayX * T);
  const top = Math.round(LY.ship.water * T - 16);
  const bot = Math.round((LY.quay.y0 + 0.5) * T);
  for (let y = top; y < bot; y += 1) {
    const k = (y - top) / (bot - top);
    px(c, '#8a929c', gx - 4 + Math.round(k * 6), y, 9, 1);
  }
  px(c, '#d8dde2', gx - 5, top - 4, 1, bot - top);
  px(c, '#d8dde2', gx + 11, top - 4, 1, bot - top);
}
const BOLLARDS = [14, 17.4, 23, 26.2];
function drawBollard(c: CanvasRenderingContext2D, x: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round((LY.quay.y0 + 0.45) * T);
  if (shipState(d.seconds).docked) {
    c.strokeStyle = '#d8c8a0';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx, by - 5);
    c.quadraticCurveTo(cx + (x < 20 ? 4 : -4), by - 6, cx + (x < 20 ? 10 : -10), LY.ship.water * T - 14);
    c.stroke();
  }
  px(c, 'rgba(0,0,0,0.25)', cx - 3, by, 7, 2);
  px(c, '#2a2a30', cx - 2, by - 6, 5, 6);
  px(c, '#2a2a30', cx - 3, by - 7, 7, 2);
  px(c, '#4a4a52', cx - 1, by - 6, 1, 5);
}
// 碼頭盡頭的紅色小燈桿
function drawQuayBeacon(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round((LY.quay.x0 + 0.6) * T);
  const by = Math.round((LY.quay.y1 - 0.2) * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 5, by - 1, 10, 3);
  px(c, '#d8382a', cx - 3, by - 22, 6, 22);
  px(c, '#f4f4f4', cx - 3, by - 15, 6, 3);
  px(c, '#f4f4f4', cx - 3, by - 7, 6, 3);
  px(c, '#2a2c32', cx - 4, by - 25, 8, 3);
  const on = d.night && Math.floor(d.seconds) % 3 === 0;
  px(c, on ? '#ff6a5a' : '#8a2a22', cx - 1, by - 28, 3, 3);
  if (on) glow(c, cx, by - 27, 9, '255, 90, 70', 0.6);
}

// ── 海上的礁岩：圓圓的饅頭形大石、兩座並排的尖岩（取景的造型，不是特定哪一座）──
function drawDomeRock(c: CanvasRenderingContext2D): void {
  const cx = Math.round(50.2 * T);
  const by = Math.round(33.6 * T);
  oval(c, cx, by + 1, 34, 4, 'rgba(255,255,255,0.35)');
  c.fillStyle = '#5a5850';
  c.beginPath();
  c.moveTo(cx - 30, by);
  c.bezierCurveTo(cx - 30, by - 40, cx + 30, by - 40, cx + 30, by);
  c.closePath();
  c.fill();
  c.fillStyle = '#6f6c62';
  c.beginPath();
  c.moveTo(cx - 26, by - 2);
  c.bezierCurveTo(cx - 26, by - 34, cx + 8, by - 36, cx + 6, by - 2);
  c.closePath();
  c.fill();
  // 頂上的草、岩面的橫紋
  oval(c, cx - 4, by - 28, 14, 4, '#5f8a48');
  oval(c, cx + 6, by - 27, 8, 3, '#4a7a3a');
  for (let k = 0; k < 5; k += 1) px(c, 'rgba(30,28,24,0.35)', cx - 24 + k * 3, by - 18 + k * 4, 30 - k * 4, 1);
  px(c, 'rgba(255,255,255,0.7)', cx - 30, by - 1, 60, 1);
}
function drawTwinRock(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(39.4 * T);
  const by = Math.round(41.8 * T);
  const foam = Math.sin(d.seconds * 1.2) * 2;
  oval(c, cx, by + 1, 40 + foam, 4, 'rgba(255,255,255,0.4)');
  const peak = (x0: number, x1: number, top: number, tone: string) => {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(cx + x0, by);
    c.lineTo(cx + x0 + 6, by - top * 0.5);
    c.lineTo(cx + (x0 + x1) / 2 - 3, by - top);
    c.lineTo(cx + (x0 + x1) / 2 + 4, by - top + 5);
    c.lineTo(cx + x1 - 4, by - top * 0.4);
    c.lineTo(cx + x1, by);
    c.closePath();
    c.fill();
  };
  peak(-36, -2, 44, '#4a4842');
  peak(-2, 34, 38, '#56534c');
  px(c, 'rgba(255,255,255,0.18)', cx - 22, by - 40, 6, 1);
  px(c, 'rgba(255,255,255,0.18)', cx + 14, by - 34, 6, 1);
  oval(c, cx - 19, by - 41, 5, 2, '#5f8a48');
  px(c, 'rgba(255,255,255,0.75)', cx - 36, by - 1, 70, 1);
}

// ── 海上的小船：白天在海上划的拼板舟；晚上點起火把招飛魚 ──
const SEA_BOATS: [number, number][] = [[5.4, 41.4], [29.4, 42.2], [50.6, 40.2]];
const TORCH_LIGHTS = SEA_BOATS.map(([x, y]) => ({ x: x * T, y: y * T - 24, r: 0, color: 'rgba(255, 170, 80, 0.45)' }));
function drawSeaBoat(c: CanvasRenderingContext2D, x: number, y: number, k: number, d: DrawCtx): void {
  const bob = Math.round(Math.sin(d.seconds * 1.1 + k * 1.7) * 1.2);
  const cx = Math.round(x * T);
  const by = Math.round(y * T) + bob;
  const dir: 1 | -1 = k % 2 ? -1 : 1;
  // 人（划槳的）
  for (const dx of [-6, 6]) {
    px(c, '#2a2826', cx + dx - 2, by - 17, 5, 6);
    px(c, '#6a4a34', cx + dx - 1, by - 20, 3, 3);
  }
  const row = Math.sin(d.seconds * 1.6 + k) * 3;
  c.strokeStyle = '#6e5038';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx - 6, by - 13);
  c.lineTo(cx - 12 + row, by - 2);
  c.stroke();
  c.save();
  c.translate(cx, 0);
  c.scale(dir, 1);
  blit(c, canoeSprite('sea'), -CANOE_SIZE.sea.w / 2, by + 4);
  c.restore();
  // 吃水線（下半截泡在水裡）
  px(c, 'rgba(40,120,160,0.85)', cx - CANOE_SIZE.sea.w / 2, by - 1, CANOE_SIZE.sea.w, 5);
  px(c, 'rgba(255,255,255,0.6)', cx - CANOE_SIZE.sea.w / 2 + 2, by - 1, CANOE_SIZE.sea.w - 4, 1);
  // 晚上：船頭立一支火把（火光一閃一閃）
  const tl = TORCH_LIGHTS[k];
  if (!d.night) {
    if (tl) tl.r = 0;
    return;
  }
  const tx = cx + dir * 17;
  px(c, '#5a4030', tx, by - 22, 1, 14);
  const fl = Math.sin(d.seconds * 9 + k * 2) + Math.sin(d.seconds * 13 + k);
  px(c, '#ffb040', tx - 1, by - 26 - (fl > 0 ? 1 : 0), 3, 4);
  px(c, '#fff0b0', tx, by - 25, 1, 2);
  if (tl) {
    tl.x = tx + 0.5;
    tl.y = by - 24;
    tl.r = 16 + fl * 1.5;
  }
  // 海面上的火光倒影（點狀、淡淡的）
  for (let j = 0; j < 3; j += 1) px(c, `rgba(255, 190, 110, ${0.35 - j * 0.1})`, tx - 2 + ((j + Math.floor(d.seconds * 3)) % 2) * 2, by + 4 + j * 3, 3, 1);
}

// ── 飛魚：每隔幾秒，海面上某一處有一隻飛魚跳出來，張開長長的胸鰭貼著水面滑一段 ──
const FISH_SLOTS = [
  { period: 7, off: 0 },
  { period: 9, off: 3.1 },
  { period: 11, off: 6.4 },
  { period: 8, off: 1.7 },
];
function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function drawFlyingFish(c: CanvasRenderingContext2D, d: DrawCtx): void {
  FISH_SLOTS.forEach((f, k) => {
    const tt = d.seconds + f.off;
    const n = Math.floor(tt / f.period);
    const t = tt - n * f.period;
    const dur = 1.4;
    if (t > dur + 0.4) return;
    const x0 = (29 + hash01(n * 7 + k) * 26) * T;
    const y0 = (38.6 + hash01(n * 13 + k + 5) * 4.4) * T;
    const dir = hash01(n * 3 + k) < 0.5 ? -1 : 1;
    const len = 3.2 * T;
    // 起跳、落水的水花
    if (t < 0.35) px(c, `rgba(255,255,255,${0.7 - t * 2})`, Math.round(x0 - 3), Math.round(y0 - 1), 7, 2);
    if (t > dur && t < dur + 0.4) {
      const ex = x0 + dir * len;
      px(c, `rgba(255,255,255,${0.7 - (t - dur) * 1.6})`, Math.round(ex - 4), Math.round(y0 - 1), 8, 2);
      return;
    }
    if (t > dur) return;
    const u = t / dur;
    const x = Math.round(x0 + dir * len * u);
    const y = Math.round(y0 - Math.sin(Math.PI * u) * 10);
    px(c, 'rgba(10,40,60,0.25)', x - 3, Math.round(y0 + 1), 6, 1);
    // 身體（深藍背、銀白肚）、展開的胸鰭
    px(c, '#2a4a6a', x - 3, y, 6, 1);
    px(c, '#dfe8ee', x - 3, y + 1, 6, 1);
    px(c, '#2a4a6a', x + dir * 3, y, 1, 1);
    const flap = Math.floor(d.seconds * 12) % 2;
    px(c, 'rgba(160,200,230,0.9)', x - 2, y - 2 - flap, 4, 1);
    px(c, 'rgba(160,200,230,0.9)', x - 1, y - 1, 2, 1);
    px(c, '#2a4a6a', x - dir * 4, y - 1, 1, 1);
    px(c, '#2a4a6a', x - dir * 4, y + 2, 1, 1);
  });
}

// ── 海浪 ──
const inQuay = (x: number, y: number): boolean => {
  const q = LY.quay;
  const st = LY.stem;
  return (x > q.x0 * T - 2 && x < q.x1 * T + 2 && y > q.y0 * T - 2 && y < q.y1 * T + 4) || (x > st.x0 * T - 2 && x < st.x1 * T + 2 && y < q.y0 * T);
};
function drawSea(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const s = d.seconds;
  for (let i = 0; i < 70; i += 1) {
    const y = SHORE + 10 + (((i * 37) % 97) / 97) * (H - SHORE - 12);
    const x = ((i * 131 + s * (5 + (i % 4) * 2)) % (W + 20)) - 10;
    if (inQuay(x, y) || inQuay(x + 8, y)) continue;
    px(c, `rgba(235,250,255,${0.25 + 0.2 * Math.sin(s * 1.4 + i)})`, Math.round(x), Math.round(y), 5 + (i % 3) * 3, 1);
  }
  // 沙灘那段：浪一推一推地爬上沙灘（濕沙的痕跡）
  for (let x = 13.4 * T; x < 42 * T; x += 4) {
    const push = Math.sin(s * 0.8 + x * 0.006) * 4;
    const yy = SHORE + 2 - Math.max(0, push) + Math.sin(x * 0.05 + s) * 1;
    px(c, 'rgba(255,255,255,0.85)', x, Math.round(yy), 4, 2);
    px(c, 'rgba(255,255,255,0.35)', x, Math.round(yy + 4), 4, 1);
  }
  // 港口堤岸、礁岩那段：打在石頭上的白浪
  for (let x = 0; x < W; x += 6) {
    if (x >= 13.4 * T - 4 && x < 42 * T) continue;
    if (inQuay(x + 3, SHORE + 4)) continue;
    const yy = SHORE + 6 + Math.sin(s * 0.9 + x * 0.004) * 2.5 + Math.sin(x * 0.05 + s) * 1.2;
    px(c, 'rgba(255,255,255,0.8)', x, Math.round(yy), 6, 2);
    px(c, 'rgba(255,255,255,0.3)', x, Math.round(yy + 3), 6, 1);
  }
  const q = LY.quay;
  for (let x = q.x0 * T; x < q.x1 * T; x += 6) {
    const yy = q.y1 * T + 4 + Math.sin(x * 0.07 + s * 1.2) * 1.2;
    px(c, 'rgba(255,255,255,0.55)', Math.round(x), Math.round(yy), 5, 1);
  }
}

// ── 路燈（蘭嶼的路燈不多，只有幾盞）──
function drawRoadLamp(c: CanvasRenderingContext2D, x: number, y: number, night: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 3, by - 1, 7, 2);
  px(c, '#4a4f58', cx, by - 30, 2, 30);
  px(c, '#5e6470', cx, by - 30, 1, 30);
  px(c, '#4a4f58', cx - 3, by - 32, 8, 2);
  px(c, night ? '#ffe9b0' : '#e8e4d4', cx - 2, by - 30, 6, 2);
}
const ROAD_LAMPS: [number, number][] = [[13, 10.05], [36.4, 10.05], [55.6, 10.05]];
const QUAY_LAMPS: [number, number][] = [[5, 36.65], [21.8, 36.65]];

// 晚上：候船室、店、民宿、地下屋的門亮起來
function drawLitWindows(c: CanvasRenderingContext2D, d: DrawCtx, what: 'terminal' | 'shops' | 'minsu' | 'pits'): void {
  if (!d.night) return;
  const warm = 'rgba(255, 214, 140, 0.8)';
  if (what === 'terminal') {
    const t = LY.terminal;
    const w = (t.x1 - t.x0) * T;
    for (let x = 12; x < w - 40; x += 22) px(c, warm, Math.round(t.x0 * T + x + 1), Math.round(t.line * T - TERMINAL_H + 36), 14, 5);
    px(c, 'rgba(255, 236, 190, 0.6)', Math.round(t.x0 * T + w / 2 - 8), Math.round(t.line * T - TERMINAL_H + 36), 16, TERMINAL_H - 40);
    return;
  }
  if (what === 'shops') {
    px(c, 'rgba(255, 200, 120, 0.55)', Math.round(FISH_SHOP.x0 * T + 8), Math.round(LY.shopLine * T - 24), Math.round((FISH_SHOP.x1 - FISH_SHOP.x0) * T - 16), 10);
    px(c, 'rgba(255, 200, 120, 0.55)', Math.round(TARO_SHOP.x0 * T + 7), Math.round(LY.shopLine * T - 25), Math.round((TARO_SHOP.x1 - TARO_SHOP.x0) * T - 14), 10);
    px(c, warm, Math.round(TARO_SHOP.x0 * T + 11), Math.round(LY.shopLine * T - 64 + 21), 8, 3);
    return;
  }
  if (what === 'minsu') {
    const x0 = MINSU.x0 * T;
    const top = LY.shopLine * T - MINSU_H;
    for (const [x, y, ww, hh] of [[11, 16, 14, 6], [63, 16, 14, 6], [41, MINSU_H - 21, 16, 5], [71, MINSU_H - 21, 16, 5]] as const) px(c, warm, Math.round(x0 + x), Math.round(top + y), ww, hh);
    return;
  }
  for (const p of PITS) {
    const w = (p.x1 - p.x0) * T;
    px(c, 'rgba(255, 190, 110, 0.6)', Math.round(p.x0 * T + w * 0.68 - 2), Math.round(LY.pitY0 * T + 32), 5, 4);
  }
}

// ── 擺設 ──
const props: CityProp[] = [
  { y: LY.lighthouse.line, draw: (c, d) => drawLighthouse(c, d) },
  ...GOATS.map((g): CityProp => ({ y: g.y, draw: (c, d) => drawGoat(c, g, d) })),
  { y: LY.terminal.line, draw: (c) => blit(c, terminalSprite(), LY.terminal.x0 * T, LY.terminal.line * T) },
  { y: LY.terminal.line + 0.01, draw: (c, d) => drawLitWindows(c, d, 'terminal') },
  { y: 16.9, draw: (c, d) => drawFerryBoard(c, d) },
  { y: RENTAL.y, draw: (c) => drawRental(c) },
  { y: LY.pitY1, draw: (c, d) => drawLitWindows(c, d, 'pits') },
  { y: WORKSHOP.line, draw: (c) => blit(c, workshopSprite(), WORKSHOP.x0 * T, WORKSHOP.line * T) },
  ...PLATFORMS.map((x): CityProp => ({ y: PLATFORM_SEAT_Y - 0.01, draw: (c) => drawPlatform(c, x, PLATFORM_SEAT_Y) })),
  ...RACKS.map((rk): CityProp => ({ y: rk.y, draw: (c) => drawRack(c, rk.x0, rk.x1, rk.y) })),
  { y: LY.shopLine, draw: (c) => blit(c, shopSprite('fish'), FISH_SHOP.x0 * T, LY.shopLine * T) },
  { y: LY.shopLine, draw: (c) => blit(c, shopSprite('taro'), TARO_SHOP.x0 * T, LY.shopLine * T) },
  { y: LY.shopLine, draw: (c) => blit(c, minsuSprite(), MINSU.x0 * T, LY.shopLine * T) },
  { y: LY.shopLine + 0.01, draw: (c, d) => drawLitWindows(c, d, 'shops') },
  { y: LY.shopLine + 0.01, draw: (c, d) => drawLitWindows(c, d, 'minsu') },
  { y: GRILL.y, draw: (c, d) => drawGrill(c, d) },
  { y: FISH_TABLE.y, draw: (c) => drawWoodTable(c, FISH_TABLE.x, FISH_TABLE.y, 'fish') },
  { y: MINSU_TABLE.y, draw: (c) => drawWoodTable(c, MINSU_TABLE.x, MINSU_TABLE.y, 'tea') },
  { y: CART.y, draw: (c, d) => drawFoodCart(c, CART.x, CART.y, '椰子水', '#2f8a5a', ['#6a8a3a', '#8aa84a', '#6a8a3a'], d.seconds, 2) },
  ...CANOES.map((b): CityProp => ({ y: b.y, draw: (c) => drawCanoe(c, b.x, b.y, b.dir, b.big) })),
  ...PANDANUS.map(([x, y]): CityProp => ({ y, draw: (c) => drawPandanus(c, x, y) })),
  ...PALMS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawPalm(c, x, y, d.seconds, 40) })),
  ...REEF_BENCHES.map((x): CityProp => ({ y: REEF_BENCH_Y - 0.01, draw: (c) => drawBench(c, x, REEF_BENCH_Y, 2.6) })),
  ...REEF_ROCKS.map(([x, y, s], k): CityProp => ({ y, draw: (c) => drawReefRock(c, x, y, s, 700 + k) })),
  { y: LY.shore, draw: (c, d) => drawSea(c, d) },
  { y: 33.6, draw: (c) => drawDomeRock(c) },
  { y: 41.8, draw: (c, d) => drawTwinRock(c, d) },
  ...SEA_BOATS.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawSeaBoat(c, x, y, k, d) })),
  { y: 38.5, draw: (c, d) => drawFlyingFish(c, d) },
  { y: LY.ship.water, draw: (c, d) => drawShip(c, d) },
  { y: LY.quay.y0 + 0.3, draw: (c, d) => drawGangway(c, d) },
  ...BOLLARDS.map((x): CityProp => ({ y: LY.quay.y0 + 0.45, draw: (c, d) => drawBollard(c, x, d) })),
  { y: LY.quay.y1 - 0.2, draw: (c, d) => drawQuayBeacon(c, d) },
  ...[...ROAD_LAMPS, ...QUAY_LAMPS].map(([x, y]): CityProp => ({ y, draw: (c, d) => drawRoadLamp(c, x, y, d.night) })),
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
const solid: Rect[] = [
  // 山、候船室、地下屋的坑、工作房、店家民宿
  r(0, 0, LY.W, LY.hillFoot),
  r(LY.terminal.x0, LY.road.y1, LY.terminal.x1, LY.terminal.line),
  ...PITS.map((p) => r(p.x0, LY.road.y1, p.x1, LY.pitY1)),
  r(WORKSHOP.x0, 13.6, WORKSHOP.x1, WORKSHOP.line),
  r(FISH_SHOP.x0, LY.road.y1, Math.max(MINSU.x1, TARO_SHOP.x1), LY.shopLine),
  // 涼台（地板底下、柱子）、曬魚架、炭烤爐、木桌、攤車、看板
  ...PLATFORMS.map((x) => r(x - 1.5, PLATFORM_SEAT_Y - 1.2, x + 1.6, PLATFORM_SEAT_Y + 0.6)),
  ...RACKS.map((rk) => r(rk.x0 - 0.1, rk.y - 0.35, rk.x1 + 0.1, rk.y + 0.05)),
  r(GRILL.x - 0.5, GRILL.y - 0.35, GRILL.x + 0.5, GRILL.y + 0.05),
  ...[FISH_TABLE, MINSU_TABLE].map((t) => r(t.x - 1.1, t.y - 0.4, t.x + 1.1, t.y + 0.1)),
  r(CART.x - 1.3, CART.y - 0.9, CART.x + 1.3, CART.y),
  r(9.6, 16.6, 10.8, 16.95),
  // 拼板舟（只看不碰）
  ...CANOES.map((b) => {
    const half = CANOE_SIZE[b.big ? 'big' : 'small'].w / 32 - 0.35;
    return r(b.x - half, b.y - 0.55, b.x + half, b.y + 0.05);
  }),
  // 機車出租
  r(RENTAL.x0 - 0.3, RENTAL.y - 0.45, RENTAL.x0 + RENTAL.n * 0.8 + 0.6, RENTAL.y + 0.05),
  // 林投、椰子樹、礁岩、路燈、繫船柱
  ...PANDANUS.map(([x, y]) => r(x - 0.6, y - 0.4, x + 0.6, y + 0.05)),
  ...PALMS.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.05)),
  ...REEF_ROCKS.map(([x, y, s]) => r(x - 0.85 * s, y - 0.45, x + 0.85 * s, y + 0.05)),
  ...[...ROAD_LAMPS, ...QUAY_LAMPS].map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.25, y + 0.05)),
  ...BOLLARDS.map((x) => r(x - 0.25, LY.quay.y0 + 0.1, x + 0.25, LY.quay.y0 + 0.5)),
];
// 海：碼頭（堤道＋長碼頭）以外都不能走；礁岩海岸的步道以南（黑色礁岩）也不能走
const blocked = (x: number, y: number): boolean => {
  if (x > 42 && y > 26.1) return true;
  if (y < LY.shore - 0.4) return false;
  const q = LY.quay;
  const st = LY.stem;
  if (x > st.x0 + 0.2 && x < st.x1 - 0.2 && y < q.y0 + 0.5) return false;
  if (x > q.x0 + 0.2 && x < q.x1 - 0.3 && y > q.y0 + 0.2 && y < q.y1 - 0.2) return false;
  return true;
};

// 晚上的燈：都是小小、柔柔的點（不要刺眼）
const lights: CityDef['lights'] = [
  // 燈塔（閃的時候變大，每幀在 drawLighthouse 裡改）
  LH_LIGHT,
  // 候船室、店、民宿、地下屋的門
  { x: ((LY.terminal.x0 + LY.terminal.x1) / 2) * T, y: LY.terminal.line * T - 18, r: 56, color: 'rgba(255, 230, 180, 0.4)' },
  { x: ((FISH_SHOP.x0 + FISH_SHOP.x1) / 2) * T, y: LY.shopLine * T - 18, r: 36, color: 'rgba(255, 200, 130, 0.4)' },
  { x: ((TARO_SHOP.x0 + TARO_SHOP.x1) / 2) * T, y: LY.shopLine * T - 20, r: 30, color: 'rgba(255, 200, 130, 0.38)' },
  { x: (MINSU.x0 + 3) * T, y: LY.shopLine * T - 40, r: 26, color: 'rgba(255, 210, 150, 0.3)' },
  { x: (MINSU.x0 + 7) * T, y: LY.shopLine * T - 16, r: 30, color: 'rgba(255, 210, 150, 0.32)' },
  ...PITS.map((p) => ({ x: (p.x0 + (p.x1 - p.x0) * 0.68) * T, y: LY.pitY0 * T + 34, r: 14, color: 'rgba(255, 180, 100, 0.35)' })),
  // 炭烤爐的火、木桌上的小燈、攤車
  { x: GRILL.x * T, y: GRILL.y * T - 10, r: 14, color: 'rgba(255, 140, 70, 0.4)' },
  { x: FISH_TABLE.x * T, y: FISH_TABLE.y * T - 14, r: 24, color: 'rgba(255, 210, 150, 0.32)' },
  { x: MINSU_TABLE.x * T, y: MINSU_TABLE.y * T - 14, r: 24, color: 'rgba(255, 210, 150, 0.32)' },
  { x: CART.x * T, y: (CART.y - 1.5) * T, r: 26, color: 'rgba(255, 210, 150, 0.38)' },
  // 路燈、碼頭燈
  ...[...ROAD_LAMPS, ...QUAY_LAMPS].map(([x, y]) => ({ x: x * T + 1, y: y * T - 29, r: 30, color: 'rgba(255, 226, 170, 0.4)' })),
  // 招飛魚的火把（每幀改位置、亮度）、客輪的窗（跟著船走）
  ...TORCH_LIGHTS,
  ...SHIP_LIGHTS,
];

export const LANYU: CityDef = {
  id: 'lanyu',
  line: 'tra',
  W: LY.W,
  H: LY.H,
  title: { 'zh-TW': '蘭嶼 · 拼板舟與飛魚季', 'en-US': 'Orchid Island · Tatala Canoes & Flying Fish Season' },
  stop: { 'zh-TW': '蘭嶼（台東轉船）', 'en-US': 'Orchid Island (ferry via Taitung)' },
  emoji: '🛶',
  station: {
    x: 6.4,
    y: LY.terminal.line + 0.5,
    name: { 'zh-TW': '開元港候船室（搭船回台東轉台鐵）', 'en-US': 'Kaiyuan Port Terminal (ferry to Taitung, then train)' },
    arrive: { x: 6.4, y: LY.terminal.line + 1.6 },
  },
  pier: { x: LY.gangwayX + 0.6, y: LY.quay.y0 + 0.8, name: { 'zh-TW': '開元港碼頭', 'en-US': 'Kaiyuan Harbor Pier' } },
  background: '#1b5a8a',
  soundscape: 'beach',
  paintGround: paintLanyuGround,
  props,
  solid,
  blocked,
  seats: LANYU_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: LANYU_SHOPS,
  view3d: [
    {
      id: 'tatala',
      emoji: '🛶',
      at: { x: 37.2, y: 22.4 },
      title: { 'zh-TW': '拼板舟海灣 · 立體實景', 'en-US': 'Tatala Canoe Bay in 3D' },
      text: {
        'zh-TW': '從芋頭田走石階穿過半埋在地下的老屋，下到停著一排拼板舟的沙灘，走到礁岩看海蝕拱門。沙灘上的船是族人的，只看不碰；想上船，走到淺灣讓族人划體驗船載你穿過拱門。晚上有銀河和火把船。',
        'en-US': 'Walk from the taro fields down stone steps past half-buried stone houses to a beach lined with painted tatala, then out to the reef facing a sea arch. The canoes on the sand belong to local families, so please look but don’t touch; at the small cove a villager will row you through the arch in a visitor canoe. At night: the Milky Way and torch-lit boats.',
      },
    },
  ],
  infos: [
    {
      at: r(15, 22.4, 35, 25.4),
      title: { 'zh-TW': '拼板舟（tatala）', 'en-US': 'Tatala Plank Canoes' },
      text: {
        'zh-TW': '達悟族的拼板舟是用好幾種不同的木材，一塊塊木板拼起來的（一般說法是小船二十一塊、大船二十七塊），要整個家族一起上山選樹、造船。船身塗上紅、白、黑三色的紋樣，傳統上紅色來自紅土、白色來自貝殼燒的灰、黑色來自鍋底的炭；雕了紋飾的新船要舉行下水儀式。小船一兩個人划，大船可以坐十人左右，是捕飛魚的船。船是家族的財產，也有很多傳統禁忌——在沙灘上看到請只看不碰，不要觸摸、坐上去或爬上去拍照。',
        'en-US': 'The Tao people’s tatala are built from planks of several kinds of wood fitted together (commonly said to be 21 planks for a small boat and 27 for a large one), and building one takes a whole family, from choosing trees in the mountains onward. They are painted in red, white and black — traditionally red earth, lime from burnt shells, and soot from the cooking pot — and a newly carved boat is launched with a ceremony. Small boats carry one or two paddlers; the large ones about ten, for flying-fish fishing. Boats belong to families and carry many taboos: if you see them on the beach, please look but don’t touch, sit in or climb on them.',
      },
    },
    {
      at: r(LY.village.x0, LY.pitY0, LY.village.x1, LY.pitY1 + 3),
      title: { 'zh-TW': '傳統地下屋、工作房與涼台', 'en-US': 'Traditional Underground Houses' },
      text: {
        'zh-TW': '達悟族的傳統家屋把主屋蓋在地面以下，從路上只看得到低低的屋頂，四周用海邊的圓石堆成擋土牆，強風颱風也吹不到，還有排水的設計。旁邊架高的工作房放工具、也可以睡，涼台則是夏天乘涼、聊天、看海、等出海的船回來的地方。蓋一棟家屋可能要好幾年，木材由家族上山砍。現在保存最完整的在蘭嶼東南岸的野銀部落，住的多半是長輩：去參觀要尊重隱私，拍照前先問，最好請當地人導覽。這張地圖把部落畫在開元港旁邊，是取景上的簡化。',
        'en-US': 'In a traditional Tao home the main house is built below ground level, so from the road you see only a low roof ringed by retaining walls of round beach stones — out of reach of typhoon winds, with drainage built in. Beside it stand a raised workhouse for tools (and sleeping) and an open platform for cooling off, chatting, watching the sea and waiting for the boats. A house could take years to build, with timber cut in the mountains by the family. The best-preserved village today is Ivalino (Yeyin) on the southeast coast, home mostly to elders: respect their privacy, ask before taking photos, and ideally visit with a local guide. Placing the village next to Kaiyuan Port is a simplification of this map.',
      },
    },
    {
      at: r(RACKS[0]?.x0 ?? 30, 16.4, RACKS[0]?.x1 ?? 35, 18.8),
      title: { 'zh-TW': '飛魚季', 'en-US': 'Flying Fish Season' },
      text: {
        'zh-TW': '每年春天，各部落舉行招魚祭，揭開飛魚季的序幕；常見的說法是 3 到 6 月前後是捕飛魚的季節（各部落、每年的日子不太一樣）。飛魚季是達悟族一年裡最重要的時節，有很多規矩和禁忌。捕上來的飛魚剖開、抹鹽，掛在架子上曬乾，可以吃很久。傳統上會在夜裡點火把，划船出海招引飛魚；地圖晚上的海上就是這樣的船。',
        'en-US': 'Each spring the villages hold a fish-calling ceremony to open the flying fish season, commonly given as roughly March to June (dates vary by village and year). It is the most important time of the Tao year, with many customs and taboos. The catch is split, salted and hung on racks to dry so it keeps for months. Traditionally, boats went out at night with torches to draw in the fish — those are the lights you see on the sea after dark.',
      },
    },
    {
      at: r(LY.lighthouse.x - 1.6, 3.4, LY.lighthouse.x + 1.6, LY.lighthouse.line + 0.4),
      title: { 'zh-TW': '蘭嶼燈塔', 'en-US': 'Lanyu Lighthouse' },
      text: {
        'zh-TW': '在蘭嶼西北邊的山頂上，1982 年建成，白色的混凝土塔、黑色的燈籠頂。塔本身不高，但蓋在山上，燈光離海面大約 216 公尺，是台灣燈高最高的燈塔；燈光是每 24 秒一組、閃四次的白光（地圖上簡化成慢慢轉一圈閃一次）。燈塔平常不開放參觀。',
        'en-US': 'On a hilltop in the northwest of the island, built in 1982: a white concrete tower with a black lantern. The tower is short, but standing on the mountain its light is about 216 m above the sea — the highest light of any lighthouse in Taiwan. It shows a group of four white flashes every 24 seconds (simplified here to one flash per slow turn). It is normally closed to visitors.',
      },
    },
    {
      at: r(LY.terminal.x0, LY.road.y1, LY.terminal.x1, LY.terminal.line),
      title: { 'zh-TW': '開元港', 'en-US': 'Kaiyuan Port' },
      text: {
        'zh-TW': '在蘭嶼西岸的椰油村，是坐船來蘭嶼的人、還有島上的貨物進出的港口。從台東富岡漁港搭船過來大約 2 小時（旺季也有從屏東後壁湖出發的船）；冬天東北季風一吹、浪大就常停航，出發前要先查船班。地圖上的客輪是通用的白色客船。',
        'en-US': 'In Yayo (Yeyou) Village on the west coast — the port where visitors arriving by sea and the island’s goods come and go. The ferry from Fugang Harbor in Taitung takes about 2 hours (in peak season there are also boats from Houbihu in Pingtung); in winter the northeast monsoon often cancels sailings, so check before you go. The ship on this map is a generic passenger ferry.',
      },
    },
    {
      at: r(24, 10, 32, 12.6),
      title: { 'zh-TW': '環島公路與山羊', 'en-US': 'The Ring Road & the Goats' },
      text: {
        'zh-TW': '蘭嶼的環島公路大約 36 公里，沿路經過六個部落，騎機車繞一圈是最常見的玩法。路邊、坡上、海邊的礁岩上常常看得到山羊，是族人放養的，不是野生的：騎車慢一點讓牠們先過，也不要餵食。海邊還有很多被海浪、風雕出來的奇岩，常被人依形狀取名字；這張地圖海上的礁岩只是取它們的樣子，不是特定哪一座。',
        'en-US': 'The ring road around Orchid Island runs about 36 km past the six villages, and circling it by scooter is the classic way to explore. Goats graze along the road, on the slopes and on the coastal rocks — they are raised by villagers, not wild, so slow down, let them pass and don’t feed them. The coast is full of wave- and wind-carved rocks, often nicknamed for their shapes; the rocks off this map’s shore are inspired by them rather than any specific one.',
      },
    },
  ],
  labels: [
    { x: 21.5, y: 21.05, text: { 'zh-TW': '🛖 部落涼台（看海）', 'en-US': '🛖 Village platforms' }, color: '#fde68a' },
    { x: 50, y: 27.6, text: { 'zh-TW': '🪨 礁岩海岸長椅', 'en-US': '🪨 Reef benches' }, color: '#bae6fd' },
    { x: FISH_TABLE.x, y: 19.85, text: { 'zh-TW': '🐟 烤飛魚店木桌', 'en-US': '🐟 Fish shop table' }, color: '#bbf7d0' },
    { x: MINSU_TABLE.x, y: 19.85, text: { 'zh-TW': '🏠 民宿木桌', 'en-US': '🏠 Guesthouse table' }, color: '#a5f3fc' },
  ],
  walkers: [
    { x0: 1, y0: 11.3, x1: 57, y1: 11.3, count: 2 },
    { x0: 14.2, y0: 21.9, x1: 41.6, y1: 21.9, count: 2 },
    { x0: 42.6, y0: 24, x1: 57.4, y1: 24, count: 1 },
    { x0: 36.4, y0: 17.1, x1: 57.2, y1: 17.1, count: 1 },
    { x0: 1, y0: 22.4, x1: 12.4, y1: 22.4, count: 1 },
    { x0: 10, y0: 28, x1: 10, y1: 36.9, count: 1 },
    { x0: 1.6, y0: 37.2, x1: 16.4, y1: 37.2, count: 1 },
  ],
  // 公路上只有機車（第一條是空的：CityScene 每三台排一台計程車，這樣排剛好全部是機車）
  traffic: [
    { y: 10.8, dir: 1, x0: 0, x1: LY.W, count: 0 },
    { y: 10.75, dir: 1, x0: 0, x1: LY.W, count: 2 },
    { y: 11.55, dir: -1, x0: 0, x1: LY.W, count: 1 },
  ],
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點部落的涼台、礁岩海岸的長椅、烤飛魚店或民宿的木桌坐下專注 · 走到店門口、攤車買烤飛魚、芋頭、椰子水 · 點地標看介紹 · 拼板舟只看不碰 · 開元港搭船回台東或去其他離島',
    'en-US': 'WASD / arrows to move · click a village platform, a reef bench or a wooden table to focus · visit the shops and cart for grilled flying fish, taro and coconut water · click landmarks for info · look but don’t touch the canoes · Kaiyuan Port for ferries',
  },
  hintTouch: {
    'zh-TW': '點涼台、長椅或木桌坐下專注 · 走到店門口買東西 · 點地標看介紹 · 拼板舟只看不碰 · 開元港搭船',
    'en-US': 'Tap a platform, bench or table to focus · visit the shops · tap landmarks · don’t touch the canoes · Kaiyuan Port ferries',
  },
};
