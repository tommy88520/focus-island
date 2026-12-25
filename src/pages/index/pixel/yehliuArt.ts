// 野柳 · 地質公園的美術：天空和海（遠方的基隆嶼）、細長伸進海裡的野柳岬（黃褐色砂岩、一層層的岩理、蜂窩岩、海蝕平台、
// 潮間帶的綠藻）、岬角尖端的小山（樹、野柳燈塔、步道涼亭）、仙女鞋、燭台石（水池裡圓錐岩頂著一顆圓球）、俏皮公主、
// 女王頭（細脖子、像側臉戴皇冠的蕈狀岩，旁邊一排排隊拍照的人）、豆腐岩（方格裂縫）、林添禎塑像、蕈狀岩群、地質公園入口；
// 西邊的野柳漁港（堤防、消波塊、港口燈塔、停著和進出的漁船）、港邊的海鮮餐廳、鴨肉店；東邊的遊客中心、看海步道；
// 南邊的馬路和客運站牌（客運會進站）。會動的：浪打岩岸、浪花、漁船、海鷗、路人、排隊的人、燈塔光束。最後組成 CityScene 用的 YEHLIU。
import type { CityDef, CityProp, DrawCtx, Rect } from './city';
import { CRAB_CART, PAVILION_SEAT_Y, SEA_BENCH_X, SEA_BENCH_Y, YEHLIU_SEATS, YEHLIU_SHOPS, YL, capeEdge, onLand } from './yehliu';
import { layerSize, px, seeded } from './pixelUtil';
import { getAvatarFrame, lookColors } from './pixelArt';
import { T, FONT_TC, text, glow, cached, blit, drawBench, drawFoodCart, drawLamp, drawStreetTree } from './cityArt';

const W = YL.W * T;
const H = YL.H * T;
const SEA = '#3a8db0';
const SEA_DEEP = '#2c6f98';
const HARBOR_WATER = '#3f8798';
const ROCK = '#c9a467';
const CONCRETE = '#c8c4b8';
const PAVE = '#d6cfc0';

// 岬角的外形（畫在世界座標，像素）
function capePath(c: CanvasRenderingContext2D, grow = 0): void {
  c.beginPath();
  const y0 = YL.tipY - grow * 0.6;
  c.moveTo(capeEdge(YL.tipY)[0] * T, y0 * T);
  for (let y = YL.tipY; y <= 32; y += 0.1) c.lineTo((capeEdge(y)[1] + grow) * T, y * T);
  for (let y = 32; y >= YL.tipY; y -= 0.1) c.lineTo((capeEdge(y)[0] - grow) * T, y * T);
  c.closePath();
}

function blob(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

// ── 地面（畫一次）──
export function paintYehliuGround(c: CanvasRenderingContext2D): void {
  const rand = seeded(1964);
  // 天空
  const hz = YL.horizon * T;
  const sky = c.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, '#8ec8ec');
  sky.addColorStop(1, '#e4f3f8');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, hz);
  for (const [cx, cy, w] of [[6, 0.9, 40], [19, 0.6, 30], [44, 0.8, 46], [52, 1.3, 24]] as const) {
    blob(c, cx * T, cy * T, w / 2, 4, 'rgba(255,255,255,0.85)');
    blob(c, cx * T + w * 0.2, cy * T - 3, w / 4, 4, 'rgba(255,255,255,0.9)');
  }
  // 遠方的基隆嶼（東北方的小島）
  c.fillStyle = '#7d98a6';
  c.beginPath();
  c.moveTo(45 * T, hz);
  c.quadraticCurveTo(47 * T, hz - 14, 48.4 * T, hz - 17);
  c.quadraticCurveTo(50 * T, hz - 12, 52 * T, hz);
  c.closePath();
  c.fill();
  // 海：越遠越深
  const sea = c.createLinearGradient(0, hz, 0, H);
  sea.addColorStop(0, SEA_DEEP);
  sea.addColorStop(0.5, SEA);
  sea.addColorStop(1, '#4196b4');
  c.fillStyle = sea;
  c.fillRect(0, hz, W, H - hz);
  px(c, 'rgba(255,255,255,0.5)', 0, hz, W, 1);
  for (let i = 0; i < 520; i += 1) {
    const x = rand() * W;
    const y = hz + 2 + rand() * (H - hz);
    px(c, rand() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,50,90,0.12)', Math.floor(x), Math.floor(y), 4 + Math.floor(rand() * 8), 1);
  }
  // 岬角周圍的淺水（看得到水下的礁石）
  c.save();
  capePath(c, 1.1);
  c.fillStyle = 'rgba(110,200,200,0.35)';
  c.fill();
  capePath(c, 0.55);
  c.fillStyle = 'rgba(130,210,200,0.4)';
  c.fill();
  c.restore();
  for (let i = 0; i < 160; i += 1) {
    const y = YL.tipY + rand() * (YL.mainY - YL.tipY);
    const [xl, xr] = capeEdge(y);
    const side = rand() < 0.5;
    const x = side ? xl - 0.2 - rand() * 0.9 : xr + 0.2 + rand() * 0.9;
    if (y > YL.breakwater.y0 - 0.5 && x < xl) continue;
    blob(c, x * T, y * T, 2 + rand() * 4, 1.5 + rand() * 2, rand() < 0.5 ? 'rgba(90,80,50,0.45)' : 'rgba(60,110,90,0.4)');
  }

  // 漁港：港邊的水泥（堤防、東岸碼頭）、港內的水
  const bw = YL.breakwater;
  const hb = YL.harbor;
  px(c, CONCRETE, bw.x0 * T, bw.y0 * T, (22 - bw.x0) * T, (YL.mainY - bw.y0) * T);
  for (let x = bw.x0 * T; x < 22 * T; x += 24) px(c, 'rgba(0,0,0,0.08)', Math.round(x), bw.y0 * T, 1, (YL.mainY - bw.y0) * T);
  px(c, 'rgba(255,255,255,0.25)', bw.x0 * T, bw.y0 * T + 9, (22 - bw.x0) * T, 1);
  const hw = c.createLinearGradient(0, hb.y0 * T, 0, hb.y1 * T);
  hw.addColorStop(0, '#3a7f92');
  hw.addColorStop(1, HARBOR_WATER);
  c.fillStyle = hw;
  c.fillRect(hb.x0 * T, hb.y0 * T, (hb.x1 - hb.x0) * T, (hb.y1 - hb.y0) * T);
  // 港口（西邊）跟外海連起來
  c.fillStyle = SEA;
  c.fillRect(0, bw.y0 * T, bw.x0 * T, (bw.y1 - bw.y0) * T);
  for (let i = 0; i < 90; i += 1) px(c, rand() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(10,40,50,0.15)', Math.floor(rand() * hb.x1 * T), Math.floor(hb.y0 * T + rand() * (hb.y1 - hb.y0) * T), 5 + Math.floor(rand() * 6), 1);
  // 碼頭邊緣（輪胎護舷、岸壁）
  px(c, '#8e8a80', 0, hb.y1 * T - 3, hb.x1 * T + 3, 4);
  px(c, '#8e8a80', hb.x1 * T, hb.y0 * T, 3, (hb.y1 - hb.y0) * T);
  px(c, '#8e8a80', bw.x0 * T, bw.y1 * T - 2, (hb.x1 - bw.x0) * T, 3);
  for (let x = 1 * T; x < hb.x1 * T; x += 28) {
    blob(c, x, hb.y1 * T - 1, 4, 3, '#2a2a2e');
    blob(c, x, hb.y1 * T - 1, 2, 1.5, '#55555a');
  }
  // 堤防外側的消波塊（一排四腳的水泥塊）
  for (let x = bw.x0 * T - 6; x < 21.4 * T; x += 9) {
    const y = bw.y0 * T - 4 + ((x / 9) % 2) * 3;
    c.fillStyle = (x / 9) % 3 < 1 ? '#a9a59a' : '#bdb9ae';
    c.beginPath();
    c.moveTo(x, y - 5);
    c.lineTo(x + 6, y - 1);
    c.lineTo(x + 4, y + 5);
    c.lineTo(x - 4, y + 5);
    c.lineTo(x - 6, y - 1);
    c.closePath();
    c.fill();
    px(c, 'rgba(0,0,0,0.2)', Math.round(x) - 1, Math.round(y) + 2, 3, 3);
  }
  for (let y = bw.y0 * T - 6; y < bw.y1 * T + 4; y += 8) {
    blob(c, bw.x0 * T - 4, y, 5, 4, '#aaa69b');
  }

  // 野柳岬：海蝕平台（濕的岩石，有綠藻）→ 砂岩本體
  c.save();
  capePath(c, 0.25);
  c.fillStyle = '#9a8558';
  c.fill();
  c.clip();
  for (let i = 0; i < 380; i += 1) {
    const y = YL.tipY + rand() * (YL.mainY - YL.tipY);
    const [xl, xr] = capeEdge(y);
    const x = rand() < 0.5 ? xl - 0.25 + rand() * 0.7 : xr + 0.25 - rand() * 0.7;
    blob(c, x * T, y * T, 2 + rand() * 3, 1 + rand() * 2, rand() < 0.6 ? '#6f9a52' : '#557a40');
  }
  c.restore();
  c.save();
  capePath(c, -0.1);
  c.fillStyle = ROCK;
  c.fill();
  c.clip();
  // 一層層的岩理：微微傾斜、彎彎的條紋
  for (let k = 0; k < 200; k += 1) {
    const yy = (YL.tipY + k * 0.15) * T;
    c.strokeStyle = k % 3 === 0 ? 'rgba(150,108,60,0.35)' : k % 3 === 1 ? 'rgba(235,205,150,0.3)' : 'rgba(170,125,70,0.2)';
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 14 * T; x <= 46 * T; x += 6) {
      const y = yy + Math.sin(x * 0.012 + k * 0.4) * 5 + (x - 30 * T) * 0.06;
      if (x === 14 * T) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  // 色塊（風化的深淺）、蜂窩岩的小洞
  for (let i = 0; i < 260; i += 1) blob(c, (16 + rand() * 29) * T, (YL.tipY + rand() * 28) * T, 4 + rand() * 9, 2 + rand() * 4, rand() < 0.5 ? 'rgba(220,190,130,0.35)' : 'rgba(160,115,65,0.22)');
  for (let i = 0; i < 900; i += 1) {
    const x = Math.floor((16 + rand() * 29) * T);
    const y = Math.floor((YL.tipY + rand() * 28) * T);
    px(c, 'rgba(110,75,40,0.45)', x, y, 2, 1);
    px(c, 'rgba(255,240,200,0.35)', x, y + 1, 2, 1);
  }
  c.restore();
  // 岩岸的邊（深色的一圈）
  c.save();
  capePath(c, -0.1);
  c.strokeStyle = 'rgba(110,80,45,0.6)';
  c.lineWidth = 2;
  c.stroke();
  c.restore();

  // 岬角尖端的小山：長滿樹和草（野柳燈塔、涼亭在上面）
  c.save();
  capePath(c, -0.5);
  c.clip();
  c.fillStyle = '#6e9a4e';
  c.beginPath();
  c.moveTo(26 * T, 11.2 * T);
  c.quadraticCurveTo(30 * T, 12.2 * T, 36 * T, 11.4 * T);
  c.quadraticCurveTo(40 * T, 10.4 * T, 40 * T, 8 * T);
  c.lineTo(40 * T, 2 * T);
  c.lineTo(26 * T, 2 * T);
  c.closePath();
  c.fill();
  for (let i = 0; i < 360; i += 1) {
    const x = (26 + rand() * 14) * T;
    const y = (3.4 + rand() * 8) * T;
    blob(c, x, y, 2 + rand() * 3, 1.5 + rand() * 2, ['#5f8c44', '#7aa85a', '#557f3c', '#86b264'][Math.floor(rand() * 4)] ?? '#5f8c44');
  }
  // 小山南邊的土坡
  c.strokeStyle = 'rgba(90,70,40,0.5)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(26 * T, 11.25 * T);
  c.quadraticCurveTo(30 * T, 12.3 * T, 36 * T, 11.5 * T);
  c.quadraticCurveTo(40 * T, 10.5 * T, 40 * T, 8 * T);
  c.stroke();
  c.restore();

  // 步道：入口一路往北到涼亭（水泥步道，兩邊有邊線）
  const path: [number, number][] = [[30.5, 32], [30.5, 25.4], [31.6, 23.2], [33, 20.6], [33.4, 17], [33.2, 13.4], [32.4, 11.2], [31.8, 10.2]];
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const [w, col] of [[2.3 * T, '#b39a70'], [2 * T, '#dcd2bc']] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? c.moveTo(x * T, y * T) : c.lineTo(x * T, y * T)));
    c.stroke();
  }
  c.restore();
  // 上小山的石階
  for (let y = 10.6 * T; y < 12.8 * T; y += 4) px(c, 'rgba(120,100,70,0.45)', 31.2 * T, Math.round(y), 2.4 * T, 1);
  // 涼亭的石地板
  px(c, '#a6784a', 29.2 * T, 8.2 * T, 5.2 * T, 2.2 * T);
  for (let y = 8.2 * T; y < 10.4 * T; y += 5) px(c, '#8a6038', 29.2 * T, Math.round(y) + 4, 5.2 * T, 1);
  px(c, 'rgba(0,0,0,0.15)', 29.2 * T, 10.4 * T - 2, 5.2 * T, 2);

  // 豆腐岩：被兩組節理切成一塊塊方格，海水灌進裂縫
  const tf = YL.tofu;
  c.save();
  capePath(c, 0.9);
  c.clip();
  px(c, '#4f9eaa', tf.x0 * T, tf.y0 * T, (tf.x1 - tf.x0) * T, (tf.y1 - tf.y0) * T);
  for (let y = tf.y0 * T + 1, row = 0; y < tf.y1 * T - 4; y += 11, row += 1) {
    for (let x = tf.x0 * T + 1 + (row % 2); x < tf.x1 * T - 4; x += 11) {
      const s = 9;
      px(c, rand() < 0.3 ? '#bda06a' : '#cdb27a', Math.round(x), Math.round(y), s, s);
      px(c, 'rgba(255,245,210,0.45)', Math.round(x), Math.round(y), s, 1);
      px(c, 'rgba(80,60,30,0.3)', Math.round(x), Math.round(y) + s - 1, s, 1);
      if (rand() < 0.3) px(c, '#6f9a52', Math.round(x) + 1, Math.round(y) + s - 3, 4, 2);
    }
  }
  c.restore();

  // 燭台石的水池（潮池，跟海連著）
  const cp = YL.candlePool;
  c.fillStyle = '#7fbcbc';
  c.beginPath();
  c.ellipse(((cp.x0 + cp.x1) / 2) * T, ((cp.y0 + cp.y1) / 2) * T, ((cp.x1 - cp.x0) / 2) * T, ((cp.y1 - cp.y0) / 2) * T, -0.15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5aa4ac';
  c.beginPath();
  c.ellipse(((cp.x0 + cp.x1) / 2 + 0.3) * T, ((cp.y0 + cp.y1) / 2 + 0.2) * T, ((cp.x1 - cp.x0) / 2 - 0.6) * T, ((cp.y1 - cp.y0) / 2 - 0.5) * T, -0.15, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(110,80,45,0.55)';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(((cp.x0 + cp.x1) / 2) * T, ((cp.y0 + cp.y1) / 2) * T, ((cp.x1 - cp.x0) / 2) * T, ((cp.y1 - cp.y0) / 2) * T, -0.15, Math.PI * 0.55, Math.PI * 1.9);
  c.stroke();

  // 女王頭、俏皮公主、仙女鞋四周：地上漆的紅色警戒線（順著岩座繞一圈、細細的、有點斷斷續續）
  const q = YL.queen;
  for (const [x, y, rx, ry, seed] of [[q.x, q.y - 0.12, 35, 12, 1], [YL.princess.x, YL.princess.y - 0.12, 24, 9, 2], [YL.shoe.x + 0.1, YL.shoe.y - 0.12, 26, 8, 3]] as const) {
    c.save();
    c.strokeStyle = 'rgba(214,52,40,0.85)';
    c.lineWidth = 1.5;
    c.setLineDash([6, 2, 4, 3]);
    c.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.12) {
      const k = 1 + 0.07 * Math.sin(a * 3 + seed) + 0.04 * Math.sin(a * 5 + seed * 2);
      const px0 = x * T + Math.cos(a) * rx * k;
      const py0 = y * T + Math.sin(a) * ry * k;
      if (a === 0) c.moveTo(px0, py0);
      else c.lineTo(px0, py0);
    }
    c.stroke();
    c.restore();
  }

  // 南邊的陸地：港邊碼頭（水泥）、入口廣場（地磚）、人行道、馬路
  px(c, CONCRETE, 0, YL.mainY * T, 18 * T, (YL.shopLine - YL.mainY) * T);
  for (let x = 0; x < 18 * T; x += 24) px(c, 'rgba(0,0,0,0.07)', x, YL.mainY * T, 1, (YL.shopLine - YL.mainY) * T);
  c.save();
  c.beginPath();
  c.rect(18 * T, YL.eastCoastY * T, W - 18 * T, (YL.road.y0 - YL.eastCoastY) * T);
  c.rect(0, YL.shopLine * T, 18 * T, (YL.road.y0 - YL.shopLine) * T);
  c.clip();
  // 東邊看海步道的海岸線（陸地從 eastCoastY 開始）
  c.fillStyle = PAVE;
  c.fillRect(capeEdge(YL.eastCoastY)[1] * T - 10, YL.eastCoastY * T, W, (YL.road.y0 - YL.eastCoastY) * T);
  c.fillRect(0, YL.mainY * T + 0.5 * T, W, (YL.road.y0 - YL.mainY - 0.5) * T);
  for (let y = YL.eastCoastY * T; y < YL.road.y0 * T; y += 8) px(c, 'rgba(120,110,90,0.18)', 0, Math.round(y), W, 1);
  for (let y = YL.eastCoastY * T, row = 0; y < YL.road.y0 * T; y += 8, row += 1) for (let x = (row % 2) * 8; x < W; x += 16) px(c, 'rgba(120,110,90,0.18)', x, Math.round(y), 1, 8);
  c.restore();
  // 入口廣場跟岬角接起來的地方（砂岩的地慢慢變成地磚）
  for (let i = 0; i < 80; i += 1) blob(c, (20 + rand() * 22) * T, (YL.mainY + 0.2 + rand() * 0.8) * T, 3 + rand() * 6, 2 + rand() * 2, 'rgba(200,165,105,0.6)');
  // 看海步道邊的海堤
  const ecx = capeEdge(YL.eastCoastY)[1] * T - 6;
  px(c, '#9a958a', ecx, YL.eastCoastY * T, W - ecx, 4);
  px(c, '#b9b4a8', ecx, YL.eastCoastY * T, W - ecx, 1);
  // 遊客中心前的草地
  px(c, '#7aa85a', YL.visitor.x0 * T - 6, (YL.eastCoastY + 2.9) * T, (YL.visitor.x1 - YL.visitor.x0) * T + 12, 0.9 * T);
  for (let i = 0; i < 70; i += 1) px(c, rand() < 0.5 ? '#6a9a4e' : '#8cb86a', Math.floor((YL.visitor.x0 + rand() * (YL.visitor.x1 - YL.visitor.x0)) * T), Math.floor((YL.eastCoastY + 2.9 + rand() * 0.8) * T), 2, 2);
  // 人行道的邊石、馬路（雙向、中間黃線）
  px(c, '#a8a296', 0, YL.road.y0 * T - 3, W, 3);
  const ry0 = YL.road.y0 * T;
  px(c, '#4a4d55', 0, ry0, W, H - ry0);
  for (let i = 0; i < 400; i += 1) px(c, rand() < 0.5 ? '#42454c' : '#555862', Math.floor(rand() * W), Math.floor(ry0 + rand() * (H - ry0)), 2, 1);
  px(c, '#e8c547', 0, Math.round((YL.road.y0 + YL.road.y1) / 2 * T) - 1, W, 2);
  // 客運停靠區的白框
  px(c, 'rgba(240,240,240,0.8)', 25 * T, ry0 + 2, 9 * T, 1);
  for (let x = 25 * T; x <= 34 * T; x += 9 * T) px(c, 'rgba(240,240,240,0.8)', x, ry0 + 2, 1, 14);
  text(c, '公車', 29.5 * T, ry0 + 10, 'rgba(240,240,240,0.7)', `900 8px ${FONT_TC}`);
}

// ── 每一幀：浪打岩岸、海面的反光、浪花（燈塔、船的光也在這裡清掉重放）──
const lights: CityDef['lights'] = [];
let staticLights = 0;

// 地圖左右、上下外面：把天空和海接著畫出去（不然會露出 CSS 底色）；晚上自己換成調暗後的顏色
function drawOutside(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const hz = YL.horizon * T;
  const far = 3000;
  const n = d.night;
  const sky = c.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, n ? '#355390' : '#8ec8ec');
  sky.addColorStop(1, n ? '#555f97' : '#e4f3f8');
  const sea = c.createLinearGradient(0, hz, 0, H);
  sea.addColorStop(0, n ? '#102e5d' : SEA_DEEP);
  sea.addColorStop(0.5, n ? '#163b6c' : SEA);
  sea.addColorStop(1, n ? '#183e6e' : '#4196b4');
  for (const [x0, x1] of [[-far, 0], [W, W + far]] as const) {
    c.fillStyle = sky;
    c.fillRect(x0, -far, x1 - x0, far + hz);
    c.fillStyle = sea;
    c.fillRect(x0, hz, x1 - x0, H - hz);
  }
  c.fillStyle = n ? '#355390' : '#8ec8ec';
  c.fillRect(0, -far, W, far);
  c.fillStyle = n ? '#1b1d2a' : '#3a3d45';
  c.fillRect(-far, H, W + far * 2, far);
}

function coastFoam(c: CanvasRenderingContext2D, d: DrawCtx): void {
  lights.length = staticLights;
  const s = d.seconds;
  // 海面的反光（只畫在海上）
  for (let i = 0; i < 90; i += 1) {
    const y = (YL.horizon + 0.4) * T + (((i * 53) % 101) / 101) * (H - (YL.horizon + 1) * T);
    const x = (((i * 137 + s * (4 + (i % 4) * 1.5)) % (W + 30)) - 15);
    if (onLand(x / T, y / T, -0.6)) continue;
    px(c, `rgba(235,250,255,${(0.25 + 0.2 * Math.sin(s * 1.3 + i)).toFixed(2)})`, Math.round(x), Math.round(y), 5 + (i % 3) * 3, 1);
  }
  // 岬角兩邊：白浪一推一推打上岩岸
  for (let y = YL.tipY + 0.2; y < YL.eastCoastY; y += 0.22) {
    const [xl, xr] = capeEdge(y);
    const push = (1 + Math.sin(s * 1.4 + y * 1.3)) * 0.5;
    const alpha = (0.45 + 0.45 * push).toFixed(2);
    if (y < YL.breakwater.y0 - 0.4) {
      px(c, `rgba(255,255,255,${alpha})`, Math.round((xl - 0.35 - push * 0.35) * T), Math.round(y * T), 4, 2);
      px(c, 'rgba(255,255,255,0.35)', Math.round((xl - 0.75 - push * 0.4) * T), Math.round(y * T) + 1, 3, 1);
    }
    px(c, `rgba(255,255,255,${alpha})`, Math.round((xr + 0.15 + push * 0.35) * T), Math.round(y * T), 4, 2);
    px(c, 'rgba(255,255,255,0.35)', Math.round((xr + 0.55 + push * 0.4) * T), Math.round(y * T) + 1, 3, 1);
  }
  // 堤防外面、看海步道前的浪
  for (let x = 0; x < W; x += 6) {
    const p = Math.sin(s * 1.2 + x * 0.04);
    if (x < capeEdge(YL.breakwater.y0)[0] * T && x > YL.breakwater.x0 * T - 10) px(c, `rgba(255,255,255,${(0.5 + 0.3 * p).toFixed(2)})`, x, Math.round(YL.breakwater.y0 * T - 9 - (1 + p) * 2), 5, 2);
    if (x > capeEdge(YL.eastCoastY)[1] * T) {
      px(c, `rgba(255,255,255,${(0.55 + 0.3 * p).toFixed(2)})`, x, Math.round(YL.eastCoastY * T - 3 - (1 + p) * 2.5), 6, 2);
      px(c, 'rgba(255,255,255,0.3)', x + 2, Math.round(YL.eastCoastY * T - 8 - (1 + p) * 2), 4, 1);
    }
  }
  // 浪打到大石頭上濺起的浪花
  for (const [sx, sy, per, off] of [[capeEdge(7)[1] + 0.3, 7, 5.5, 0], [capeEdge(13)[0] - 0.3, 13, 6.2, 2.1], [capeEdge(17)[1] + 0.3, 17, 5.1, 3.7], [capeEdge(24.5)[1] + 0.2, 24.5, 6.8, 1.2], [YL.breakwater.x0 + 2, YL.breakwater.y0 - 0.5, 7.4, 4.4], [capeEdge(5)[0] - 0.3, 5, 5.8, 2.9]] as const) {
    const t = ((s + off) % per) / 1.3;
    if (t > 1) continue;
    const bx = sx * T;
    const by = sy * T;
    for (let k = 0; k < 9; k += 1) {
      const a = (k / 8) * Math.PI;
      const r = 3 + t * 13;
      px(c, `rgba(255,255,255,${(0.85 * (1 - t)).toFixed(2)})`, Math.round(bx + Math.cos(a) * r - 1), Math.round(by - Math.sin(a) * r * 1.1 - t * 4), 3, 2);
    }
    blob(c, bx, by - 2, 5 + t * 6, 3 + t * 2, `rgba(255,255,255,${(0.6 * (1 - t)).toFixed(2)})`);
  }
  // 港內的小漣漪
  for (let i = 0; i < 14; i += 1) {
    const x = (((i * 71 + s * 3) % (YL.harbor.x1 * T)));
    const y = YL.harbor.y0 * T + 6 + ((i * 29) % 80);
    px(c, 'rgba(255,255,255,0.2)', Math.round(x), Math.round(y), 5, 1);
  }
}

// ── 女王頭：寬寬的岩座、細細的脖子、像側臉的頭（往右看，後腦勺高高的像皇冠／髮髻）──
// flip：-1 往左看；pal：0 女王頭、1 俏皮公主（顏色淡一點）
function headPath(c: CanvasRenderingContext2D, cx: number, by: number, s: number, f: number): void {
  const P = (x: number, y: number): [number, number] => [cx + x * s * f, by + y * s];
  // 從脖子後面開始，往後上方是長長的後腦勺（皇冠／髮髻），再繞到前面的額頭、鼻子、嘴唇、下巴
  const pts: [number, number][] = [
    P(-4, -38), P(-9, -44), P(-14, -52), P(-18, -60), P(-22, -68), P(-21, -75), P(-15, -79), P(-7, -78), P(0, -74), P(5, -68),
    P(8, -62), P(7.5, -59.5), P(10, -56.5), P(13.8, -52), P(10.2, -50.6), P(11.2, -48.6), P(9.2, -47.3), P(10.4, -46), P(8.8, -43), P(4, -40.4),
  ];
  c.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  c.closePath();
}
function paintQueen(c: CanvasRenderingContext2D, cx: number, by: number, s: number, f: number, pal: 0 | 1): void {
  const head = pal === 0 ? '#c99a5e' : '#d4aa70';
  const headLight = pal === 0 ? '#e6c28a' : '#eccb94';
  const headDark = pal === 0 ? '#93673c' : '#a07a4a';
  const neck = pal === 0 ? '#86603c' : '#946c46';
  // 岩座
  c.fillStyle = '#a28a60';
  c.beginPath();
  c.moveTo(cx - 24 * s, by);
  c.lineTo(cx - 22 * s, by - 7 * s);
  c.quadraticCurveTo(cx - 14 * s, by - 15 * s, cx - 5 * s, by - 16 * s);
  c.lineTo(cx + 6 * s, by - 16 * s);
  c.quadraticCurveTo(cx + 17 * s, by - 13 * s, cx + 23 * s, by - 6 * s);
  c.lineTo(cx + 25 * s, by);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,235,190,0.35)';
  c.beginPath();
  c.ellipse(cx - 8 * s, by - 12 * s, 12 * s, 3 * s, -0.1, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(70,50,30,0.25)';
  c.beginPath();
  c.ellipse(cx + 14 * s, by - 5 * s, 9 * s, 4 * s, 0, 0, Math.PI * 2);
  c.fill();
  for (let k = 0; k < 14; k += 1) px(c, 'rgba(90,65,35,0.5)', Math.round(cx + ((k * 37) % 40 - 20) * s), Math.round(by - ((k * 13) % 12 + 2) * s), 2, 1);
  // 脖子：細細長長，中間最細（被風化）
  c.fillStyle = neck;
  c.beginPath();
  c.moveTo(cx - 6 * s * f, by - 15 * s);
  c.quadraticCurveTo(cx - 1.6 * s * f, by - 27 * s, cx - 2.6 * s * f, by - 33 * s);
  c.lineTo(cx - 5 * s * f, by - 40 * s);
  c.lineTo(cx + 5.5 * s * f, by - 40 * s);
  c.quadraticCurveTo(cx + 1.8 * s * f, by - 28 * s, cx + 6 * s * f, by - 15 * s);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,220,170,0.28)';
  c.fillRect(Math.round(cx - (f > 0 ? 2 : 0) * s), Math.round(by - 34 * s), Math.max(1, Math.round(1.2 * s)), Math.round(17 * s));
  // 頭
  c.save();
  headPath(c, cx, by, s, f);
  c.fillStyle = head;
  c.fill();
  c.clip();
  // 層理：順著頭的方向、淡淡的斜紋
  for (let k = 0; k < 9; k += 1) {
    c.strokeStyle = k % 2 === 0 ? 'rgba(140,95,50,0.28)' : 'rgba(250,225,175,0.25)';
    c.lineWidth = 1.2 * s;
    c.beginPath();
    c.moveTo(cx - 30 * s * f, by - (84 - k * 5) * s);
    c.lineTo(cx + 20 * s * f, by - (62 - k * 5) * s);
    c.stroke();
  }
  // 受光的臉（前面）、後腦勺深一點、下緣背光
  c.fillStyle = headLight;
  c.beginPath();
  c.ellipse(cx + 3 * s * f, by - 58 * s, 7 * s, 13 * s, -0.2 * f, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = headDark;
  c.beginPath();
  c.ellipse(cx - 16 * s * f, by - 72 * s, 9 * s, 7 * s, -0.8 * f, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(80,50,25,0.3)';
  c.beginPath();
  c.ellipse(cx - 8 * s * f, by - 44 * s, 10 * s, 5 * s, -0.6 * f, 0, Math.PI * 2);
  c.fill();
  // 後腦勺上粗糙的「皇冠」：一點點凹洞和亮點
  for (let k = 0; k < 12; k += 1) px(c, 'rgba(60,40,20,0.55)', Math.round(cx + (-22 + ((k * 7) % 16)) * s * f), Math.round(by - (66 + ((k * 5) % 13)) * s), 2, 1);
  for (let k = 0; k < 6; k += 1) px(c, 'rgba(255,235,190,0.6)', Math.round(cx + (-18 + ((k * 5) % 12)) * s * f), Math.round(by - (72 + ((k * 3) % 6)) * s), 1, 1);
  // 眼窩、嘴角的陰影（看起來像側臉）
  px(c, 'rgba(60,35,15,0.65)', Math.round(cx + (f > 0 ? 4.5 : -7.5) * s), Math.round(by - 59 * s), Math.max(2, Math.round(3 * s)), Math.max(1, Math.round(1.3 * s)));
  px(c, 'rgba(60,35,15,0.4)', Math.round(cx + (f > 0 ? 6.5 : -9.5) * s), Math.round(by - 47.3 * s), Math.max(2, Math.round(3 * s)), 1);
  c.restore();
  headPath(c, cx, by, s, f);
  c.strokeStyle = 'rgba(80,52,28,0.6)';
  c.lineWidth = 1;
  c.stroke();
}
function queenSprite(): HTMLCanvasElement {
  return cached('yl-queen', 70, 96, (c) => paintQueen(c, 38, 94, 1.12, 1, 0));
}
function princessSprite(): HTMLCanvasElement {
  return cached('yl-princess', 48, 64, (c) => paintQueen(c, 22, 62, 0.72, -1, 1));
}
function replicaSprite(): HTMLCanvasElement {
  return cached('yl-replica', 52, 72, (c) => paintQueen(c, 26, 70, 0.82, 1, 0));
}
function drawQueen(c: CanvasRenderingContext2D): void {
  const q = YL.queen;
  px(c, 'rgba(0,0,0,0.22)', q.x * T - 30, q.y * T - 3, 62, 5);
  blit(c, queenSprite(), q.x * T - 38, q.y * T + 2);
}
function drawPrincess(c: CanvasRenderingContext2D): void {
  const p = YL.princess;
  px(c, 'rgba(0,0,0,0.2)', p.x * T - 16, p.y * T - 2, 32, 4);
  blit(c, princessSprite(), p.x * T - 22, p.y * T + 2);
}
// 遊客中心前的複製品（矮矮的石台，旁邊一塊小牌子）
function drawReplica(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const r = YL.replica;
  const cx = Math.round(r.x * T);
  const by = Math.round(r.y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 22, by - 1, 44, 3);
  px(c, '#9a958a', cx - 21, by - 6, 42, 6);
  px(c, '#b9b4a8', cx - 21, by - 6, 42, 1);
  blit(c, replicaSprite(), cx - 26, by - 5);
  px(c, '#4a4f58', cx + 22, by - 10, 2, 10);
  px(c, '#2f5a6e', cx + 17, by - 19, 12, 9);
  text(c, '複製', cx + 23, by - 14.5, d.night ? '#ffe9a8' : '#f4efe2', `900 5px ${FONT_TC}`);
}

// ── 蕈狀岩：圓圓的岩頭、短短的脖子、底下一塊岩座 ──
function mushroomSprite(seed: number): HTMLCanvasElement {
  const rand = seeded(seed * 31 + 5);
  const r = 7 + Math.floor(rand() * 6);
  const neckH = 5 + Math.floor(rand() * 7);
  const w = r * 2 + 12;
  const h = r * 2 + neckH + 10;
  return cached(`yl-mush-${seed}`, w, h, (c) => {
    const cx = w / 2;
    const by = h - 1;
    blob(c, cx, by - 3, r + 3, 4, '#a28a60');
    blob(c, cx - 2, by - 4, r, 2, 'rgba(255,235,190,0.3)');
    const nw = Math.max(3, Math.round(r * (0.35 + rand() * 0.25)));
    px(c, '#946a42', Math.round(cx - nw / 2), by - 4 - neckH, nw, neckH + 1);
    px(c, 'rgba(255,220,170,0.3)', Math.round(cx - nw / 2), by - 4 - neckH, 1, neckH);
    const hy = by - 4 - neckH - r * 0.8;
    c.save();
    c.beginPath();
    c.ellipse(cx, hy, r, r * 0.85, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
    c.fillStyle = rand() < 0.5 ? '#c8975a' : '#bf8c52';
    c.fill();
    c.clip();
    for (let k = 0; k < r; k += 2) px(c, k % 4 === 0 ? 'rgba(140,95,50,0.35)' : 'rgba(250,220,170,0.22)', cx - r, Math.round(hy - r + k * 2), r * 2, 1);
    blob(c, cx - r * 0.35, hy - r * 0.35, r * 0.45, r * 0.35, 'rgba(255,230,180,0.45)');
    blob(c, cx + r * 0.2, hy + r * 0.55, r * 0.9, r * 0.35, 'rgba(80,50,25,0.3)');
    for (let k = 0; k < 6; k += 1) px(c, 'rgba(80,55,30,0.5)', Math.round(cx - r * 0.6 + rand() * r * 1.2), Math.round(hy - r * 0.5 + rand() * r), 2, 1);
    c.restore();
  });
}
const MUSHROOMS: [number, number, number][] = [
  [20.6, 27.2, 1], [22.8, 25.4, 2], [24.4, 28.2, 3], [26.4, 25.8, 4], [22.4, 29.4, 5], [27.4, 28.6, 6],
  [34.2, 25.4, 8], [36.2, 27, 9], [40.2, 27.6, 11], [37.4, 29.2, 12], [35, 29.4, 13], [42.6, 28.8, 15],
  [36.6, 18.6, 16], [38.8, 19.6, 17],
];
function drawMushroom(c: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const s = mushroomSprite(seed);
  blit(c, s, x * T - layerSize(s).w / 2, y * T + 2);
}

// ── 燭台石：水池裡的圓錐岩，頂上一顆圓圓的結核，四周一圈被海水沖出的環溝 ──
const CANDLES: [number, number, number][] = [
  [36.8, 13.4, 1],
  [38.6, 14.6, 0.85],
  [37.4, 15.3, 0.7],
];
function drawCandle(c: CanvasRenderingContext2D, x: number, y: number, s: number, d: DrawCtx): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  // 環溝的水紋
  const ripple = Math.sin(d.seconds * 1.5 + x) * 1.5;
  c.strokeStyle = 'rgba(230,250,250,0.6)';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, by - 1, 13 * s + ripple, 4 * s + ripple * 0.3, 0, 0, Math.PI * 2);
  c.stroke();
  blob(c, cx, by - 1, 11 * s, 3.5 * s, '#b49260');
  // 圓錐
  c.fillStyle = '#b8935c';
  c.beginPath();
  c.moveTo(cx - 10 * s, by - 1);
  c.quadraticCurveTo(cx - 5 * s, by - 10 * s, cx - 2.5 * s, by - 20 * s);
  c.lineTo(cx + 2.5 * s, by - 20 * s);
  c.quadraticCurveTo(cx + 5 * s, by - 10 * s, cx + 10 * s, by - 1);
  c.closePath();
  c.fill();
  for (let k = 0; k < 5; k += 1) px(c, 'rgba(120,85,45,0.45)', Math.round(cx - (9 - k * 1.6) * s), Math.round(by - (3 + k * 3.5) * s), Math.round((18 - k * 3.2) * s), 1);
  c.fillStyle = 'rgba(255,230,180,0.35)';
  c.beginPath();
  c.moveTo(cx - 7 * s, by - 2);
  c.lineTo(cx - 2 * s, by - 19 * s);
  c.lineTo(cx - 0.5 * s, by - 19 * s);
  c.lineTo(cx - 3 * s, by - 2);
  c.closePath();
  c.fill();
  // 頂上的圓球（燭火）
  blob(c, cx, by - 24 * s, 5 * s, 5 * s, '#7a5a3a');
  blob(c, cx - 1.6 * s, by - 25.5 * s, 2 * s, 1.8 * s, 'rgba(220,190,140,0.6)');
}

// ── 仙女鞋：一隻像高跟鞋的岩石（鞋跟、鞋口、尖尖的鞋頭）──
function drawShoe(c: CanvasRenderingContext2D): void {
  const cx = Math.round(YL.shoe.x * T);
  const by = Math.round(YL.shoe.y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 18, by - 2, 40, 4);
  blob(c, cx, by - 2, 20, 3, '#a28a60');
  c.fillStyle = '#bf945a';
  c.beginPath();
  c.moveTo(cx + 20, by - 3);
  c.quadraticCurveTo(cx + 19, by - 9, cx + 12, by - 11);
  c.quadraticCurveTo(cx + 4, by - 13, cx - 1, by - 17);
  c.lineTo(cx - 12, by - 25);
  c.quadraticCurveTo(cx - 17, by - 26, cx - 17, by - 20);
  c.lineTo(cx - 15, by - 12);
  c.lineTo(cx - 14, by - 3);
  c.lineTo(cx - 11, by - 3);
  c.quadraticCurveTo(cx - 9, by - 10, cx - 3, by - 7);
  c.quadraticCurveTo(cx + 6, by - 3, cx + 20, by - 3);
  c.closePath();
  c.fill();
  // 鞋口
  c.fillStyle = '#6e4e2e';
  c.beginPath();
  c.ellipse(cx - 7, by - 19, 6, 2.6, 0.6, 0, Math.PI * 2);
  c.fill();
  px(c, 'rgba(255,235,190,0.5)', cx - 16, by - 21, 2, 8);
  c.strokeStyle = 'rgba(255,235,190,0.5)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx + 1, by - 14);
  c.quadraticCurveTo(cx + 10, by - 10, cx + 17, by - 8);
  c.stroke();
  px(c, 'rgba(90,60,30,0.5)', cx - 3, by - 5, 22, 1);
}

// ── 林添禎塑像：花崗岩台座上的銅像（伸手往海的方向）──
function drawStatue(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(YL.statue.x * T);
  const by = Math.round(YL.statue.y * T);
  // 兩層的花崗岩台座＋銅牌
  px(c, 'rgba(0,0,0,0.25)', cx - 16, by - 1, 33, 4);
  px(c, '#8a8680', cx - 15, by - 7, 30, 7);
  px(c, '#a8a49c', cx - 15, by - 7, 30, 2);
  px(c, '#6e6a64', cx + 11, by - 5, 4, 5);
  px(c, '#96928a', cx - 11, by - 25, 22, 18);
  px(c, '#b4b0a8', cx - 11, by - 25, 22, 2);
  px(c, '#76726a', cx + 7, by - 23, 4, 16);
  for (let k = 0; k < 6; k += 1) px(c, 'rgba(60,55,50,0.35)', cx - 9 + ((k * 7) % 16), by - 22 + ((k * 5) % 12), 1, 1);
  px(c, '#4a3a22', cx - 7, by - 19, 13, 8);
  px(c, '#b08a4a', cx - 7, by - 19, 13, 1);
  text(c, '林添禎', cx - 0.5, by - 14.8, d.night ? '#f6d68a' : '#e0c070', `900 4px ${FONT_TC}`);
  // 銅像：往前跨一步、右手伸向海（深銅色、左上受光）
  const base = by - 25;
  const dark = '#4a3418';
  const bronze = '#6e5028';
  const hi = '#b08a4e';
  // 腳（前腳弓、後腳伸直）
  px(c, dark, cx - 5, base - 2, 6, 2);
  px(c, dark, cx + 2, base - 2, 6, 2);
  c.strokeStyle = bronze;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - 2, base - 3);
  c.lineTo(cx - 1, base - 14);
  c.moveTo(cx + 5, base - 3);
  c.lineTo(cx + 2, base - 9);
  c.lineTo(cx + 1, base - 14);
  c.stroke();
  // 身體（略微前傾）、頭
  c.fillStyle = bronze;
  c.beginPath();
  c.moveTo(cx - 4, base - 14);
  c.lineTo(cx + 4, base - 14);
  c.lineTo(cx + 5, base - 27);
  c.lineTo(cx - 3, base - 27);
  c.closePath();
  c.fill();
  px(c, hi, cx - 3, base - 26, 2, 11);
  px(c, dark, cx + 3, base - 25, 2, 11);
  px(c, bronze, cx - 2, base - 35, 7, 7);
  px(c, hi, cx - 2, base - 35, 3, 3);
  px(c, dark, cx + 3, base - 32, 2, 4);
  px(c, bronze, cx, base - 29, 3, 2);
  // 手：右手往前上方伸出去、左手往後
  c.strokeStyle = bronze;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(cx + 3, base - 25);
  c.lineTo(cx + 10, base - 31);
  c.lineTo(cx + 15, base - 36);
  c.moveTo(cx - 2, base - 25);
  c.lineTo(cx - 7, base - 19);
  c.stroke();
  c.strokeStyle = hi;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(cx + 3, base - 26);
  c.lineTo(cx + 14, base - 37);
  c.stroke();
  c.lineCap = 'butt';
  px(c, bronze, cx + 14, base - 38, 3, 3);
}

// ── 岬角尖端：野柳燈塔（白色圓塔、黑色燈室）──
function drawLighthouse(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(YL.lighthouse.x * T);
  const by = Math.round(YL.lighthouse.y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 12, by - 1, 24, 3);
  px(c, '#e6e2d8', cx - 11, by - 8, 22, 8);
  c.fillStyle = '#f6f4ee';
  c.beginPath();
  c.moveTo(cx - 8, by - 6);
  c.lineTo(cx - 6, by - 44);
  c.lineTo(cx + 6, by - 44);
  c.lineTo(cx + 8, by - 6);
  c.closePath();
  c.fill();
  px(c, 'rgba(0,0,0,0.1)', cx + 3, by - 44, 4, 38);
  px(c, '#6a6e76', cx - 2, by - 14, 4, 7);
  px(c, '#9fb8c8', cx - 1, by - 32, 2, 3);
  px(c, '#2f333b', cx - 9, by - 47, 18, 3);
  for (let x = cx - 9; x < cx + 9; x += 3) px(c, '#2f333b', x, by - 50, 1, 3);
  px(c, d.night ? '#fff4b0' : '#cfe2ea', cx - 5, by - 55, 10, 8);
  px(c, '#2f333b', cx - 5, by - 55, 10, 1);
  px(c, '#2f333b', cx - 1, by - 55, 1, 8);
  c.fillStyle = '#3a3e46';
  c.beginPath();
  c.moveTo(cx - 7, by - 55);
  c.lineTo(cx, by - 61);
  c.lineTo(cx + 7, by - 55);
  c.closePath();
  c.fill();
  px(c, '#3a3e46', cx, by - 64, 1, 3);
  if (d.night) {
    // 旋轉的光束：沿著方向放一串光
    const a = d.seconds * 0.7;
    const lx = cx;
    const ly = by - 51;
    glow(c, lx, ly, 14, '255, 245, 190', 0.9);
    for (let k = 1; k <= 16; k += 1) {
      lights.push({ x: lx + Math.cos(a) * k * 26, y: ly + Math.sin(a) * k * 14, r: 10 + k * 3.6, color: `rgba(255, 245, 190, ${(0.62 - k * 0.032).toFixed(2)})` });
    }
    lights.push({ x: lx, y: ly, r: 40, color: 'rgba(255, 245, 200, 0.7)' });
  }
}

// ── 港口燈塔（堤防西端，紅色）──
function drawHarborLight(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(YL.harborLight.x * T);
  const by = Math.round(YL.harborLight.y * T);
  px(c, 'rgba(0,0,0,0.25)', cx - 8, by - 1, 16, 3);
  px(c, '#bdb9ae', cx - 7, by - 6, 14, 6);
  px(c, '#d8382c', cx - 5, by - 34, 10, 28);
  px(c, '#f4f1ea', cx - 5, by - 26, 10, 4);
  px(c, '#f4f1ea', cx - 5, by - 16, 10, 4);
  px(c, 'rgba(0,0,0,0.15)', cx + 2, by - 34, 3, 28);
  px(c, '#2f333b', cx - 6, by - 36, 12, 2);
  const blink = Math.floor(d.seconds * 1.2) % 3 === 0;
  px(c, d.night && blink ? '#ff8a7a' : '#b83020', cx - 3, by - 42, 6, 6);
  px(c, '#2f333b', cx - 4, by - 44, 8, 2);
  if (d.night && blink) {
    glow(c, cx, by - 39, 10, '255, 120, 100', 0.8);
    lights.push({ x: cx, y: by - 39, r: 50, color: 'rgba(255, 110, 90, 0.6)' });
  }
}

// ── 步道涼亭：背面（地板上的長椅、後面兩根柱子）和前面（屋頂、前面兩根柱子）分開畫，坐的人夾在中間 ──
const PV = YL.pavilion;
function drawPavilionBack(c: CanvasRenderingContext2D): void {
  const cx = Math.round(PV.x * T);
  for (const x of [cx - 34, cx + 31]) {
    px(c, '#6a4a2e', x, Math.round(8.5 * T) - 40, 3, 40);
    px(c, '#8a6440', x, Math.round(8.5 * T) - 40, 1, 40);
  }
  // 長椅（有椅背，坐的人面向南邊的海）
  drawBench(c, PV.x, PAVILION_SEAT_Y - 0.02, 4.4);
}
function drawPavilionFront(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(PV.x * T);
  const fy = Math.round(10.3 * T);
  for (const x of [cx - 36, cx + 33]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, fy - 1, 6, 3);
    px(c, '#6a4a2e', x, fy - 44, 3, 44);
    px(c, '#8a6440', x, fy - 44, 1, 44);
  }
  // 屋頂：深灰瓦、翹起來的屋簷
  const ey = fy - 46;
  c.fillStyle = '#4a5560';
  c.beginPath();
  c.moveTo(cx - 46, ey + 2);
  c.quadraticCurveTo(cx - 36, ey - 2, cx - 26, ey - 18);
  c.lineTo(cx + 26, ey - 18);
  c.quadraticCurveTo(cx + 36, ey - 2, cx + 46, ey + 2);
  c.closePath();
  c.fill();
  for (let x = cx - 30; x < cx + 30; x += 4) px(c, 'rgba(0,0,0,0.18)', x, ey - 15, 1, 15);
  px(c, '#36404a', cx - 44, ey - 1, 88, 3);
  px(c, '#5e6a76', cx - 26, ey - 19, 52, 2);
  px(c, '#a8382c', cx - 2, ey - 24, 4, 6);
  if (d.night) glow(c, cx, ey + 6, 10, '255, 220, 150', 0.6);
  px(c, d.night ? '#ffe9a8' : '#d8d2b8', cx - 2, ey + 2, 4, 4);
}

// ── 女王頭排隊拍照：最前面一個人站在女王頭旁邊擺姿勢，一個人幫他拍，後面排一列；每 9 秒換下一個 ──
const QUEUE_Y = 20.5;
const QUEUE_X0 = 34.6;
const QUEUE_GAP = 0.85;
const QUEUE_N = 6;
const POSER = { x: 32.8, y: 18.3 };
const SHOOTER = { x: 33.3, y: 20.5 };
function personLook(n: number): ReturnType<typeof lookColors> {
  const k = ((n % 997) + 997) % 997;
  return lookColors(k % 5, (k * 3 + 1) % 6, { body: k % 2 });
}
function drawStand(c: CanvasRenderingContext2D, x: number, y: number, look: ReturnType<typeof lookColors>, facing: 'up' | 'down' | 'left' | 'right', walking = false, t = 0): void {
  const frame = getAvatarFrame(look, facing, walking ? (Math.floor(t / 0.14) % 2 === 0 ? 'walkA' : 'walkB') : 'idle');
  px(c, 'rgba(0,0,0,0.25)', Math.round(x * T - 5), Math.round(y * T + 3), 10, 2);
  c.drawImage(frame, Math.round(x * T - frame.width / 2), Math.round(y * T + 5 - frame.height));
}
function queueState(seconds: number): { n: number; t: number } {
  const s = seconds + 10000;
  const n = Math.floor(s / 9);
  return { n, t: s - n * 9 };
}
function drawPoser(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const { n, t } = queueState(d.seconds);
  // 剛輪到的人走過去（前 1.2 秒），之後比 V
  if (t < 1.2) {
    const k = t / 1.2;
    drawStand(c, QUEUE_X0 - 0.6 + (POSER.x - QUEUE_X0 + 0.6) * k, QUEUE_Y + (POSER.y - QUEUE_Y) * k, personLook(n), 'up', true, d.seconds);
    return;
  }
  drawStand(c, POSER.x, POSER.y, personLook(n), 'down');
  const top = Math.round(POSER.y * T + 5 - 24);
  const bob = Math.floor(d.seconds * 2) % 2;
  px(c, '#f2c9a0', Math.round(POSER.x * T) + 5, top + 6 - bob, 2, 6);
  px(c, '#f2c9a0', Math.round(POSER.x * T) + 5, top + 3 - bob, 1, 3);
  px(c, '#f2c9a0', Math.round(POSER.x * T) + 7, top + 3 - bob, 1, 3);
}
function drawShooter(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const { t } = queueState(d.seconds);
  drawStand(c, SHOOTER.x, SHOOTER.y, personLook(424242), 'up');
  const cx = Math.round(SHOOTER.x * T);
  const top = Math.round(SHOOTER.y * T + 5 - 24);
  px(c, '#f2c9a0', cx + 4, top - 1, 2, 11);
  px(c, '#2a2e36', cx + 2, top - 6, 6, 5);
  if (t > 3 && (t * 2.2) % 1 < 0.12) glow(c, cx + 5, top - 4, 12, '255, 255, 255', 0.9);
}
function drawQueue(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const { n, t } = queueState(d.seconds);
  const slide = t < 1.2 ? 1 - t / 1.2 : 0;
  for (let k = QUEUE_N - 1; k >= 0; k -= 1) {
    const x = QUEUE_X0 + (k + slide) * QUEUE_GAP;
    drawStand(c, x, QUEUE_Y, personLook(n + 1 + k), 'left', slide > 0, d.seconds + k);
  }
}
// 排隊的欄杆（矮柱＋紅繩）
function drawQueueRope(c: CanvasRenderingContext2D): void {
  const y = Math.round((QUEUE_Y + 0.55) * T);
  const x0 = Math.round((QUEUE_X0 - 0.5) * T);
  const x1 = Math.round((QUEUE_X0 + QUEUE_N * QUEUE_GAP) * T);
  for (let x = x0; x <= x1; x += Math.round((x1 - x0) / 3)) {
    px(c, 'rgba(0,0,0,0.2)', x - 2, y, 5, 2);
    px(c, '#c9ccd6', x, y - 11, 2, 11);
    px(c, '#eef0f4', x - 1, y - 12, 4, 2);
  }
  c.strokeStyle = '#c62828';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let x = x0; x < x1; x += Math.round((x1 - x0) / 3)) {
    c.moveTo(x + 1, y - 10);
    c.quadraticCurveTo(x + (x1 - x0) / 6, y - 5, x + (x1 - x0) / 3, y - 10);
  }
  c.stroke();
  // 「排隊拍照」的小牌子
  px(c, '#4a4f58', x1 + 10, y - 16, 2, 16);
  px(c, '#2f5a6e', x1 + 2, y - 27, 18, 11);
  text(c, '排隊', x1 + 11, y - 21.5, '#f4efe2', `900 6px ${FONT_TC}`);
}

// ── 漁船（白船身、藍或紅的腰線、小船艙、桅桿和旗子）──
const BOAT_COLS: [string, string][] = [
  ['#f4f4f0', '#1f6fb8'],
  ['#f4f4f0', '#d8382c'],
  ['#e8f0f4', '#2a8a5a'],
  ['#f6efe0', '#1f6fb8'],
];
function drawBoat(c: CanvasRenderingContext2D, x: number, by: number, dir: 1 | -1, cols: [string, string], night: boolean, len = 44): void {
  const half = len / 2;
  c.fillStyle = cols[0];
  c.beginPath();
  c.moveTo(x - half * dir, by - 9);
  c.lineTo(x + (half + 5) * dir, by - 12);
  c.lineTo(x + (half - 4) * dir, by);
  c.lineTo(x - (half - 3) * dir, by);
  c.closePath();
  c.fill();
  px(c, cols[1], Math.round(x - half + 2), by - 5, len - 4, 2);
  px(c, 'rgba(0,0,0,0.25)', Math.round(x - half + 3), by, len - 6, 2);
  // 船艙（在船尾那一側）
  const cab = Math.round(x - dir * half * 0.35);
  px(c, '#e8ecf0', cab - 8, by - 20, 16, 11);
  px(c, cols[1], cab - 9, by - 22, 18, 2);
  for (let k = -6; k < 6; k += 5) px(c, night ? '#ffe9a8' : '#3a5a7a', cab + k, by - 18, 3, 3);
  // 桅桿、集魚燈、旗子
  const mast = Math.round(x + dir * half * 0.25);
  px(c, '#4a4f58', mast, by - 34, 1, 25);
  px(c, '#4a4f58', mast - 6, by - 28, 13, 1);
  for (let k = -5; k <= 5; k += 5) px(c, night ? '#fffbe0' : '#e8e8e2', mast + k, by - 27, 2, 2);
  px(c, cols[1] === '#d8382c' ? '#f6c945' : '#d8382c', mast + 1, by - 34, 6, 4);
}
// 港內停的漁船（跟著浪上下）
const MOORED: [number, number, 1 | -1, number][] = [
  [3.6, 30.9, 1, 0],
  [7.2, 30.9, -1, 1],
  [10.8, 30.9, 1, 2],
  [13.6, 27.4, -1, 3],
];
function drawMoored(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const m = MOORED[i];
  if (!m) return;
  const [x, y, dir, col] = m;
  const bob = Math.round(Math.sin(d.seconds * 1.1 + i * 1.7) * 1);
  drawBoat(c, x * T, Math.round(y * T) + bob, dir, BOAT_COLS[col % BOAT_COLS.length] ?? ['#f4f4f0', '#1f6fb8'], d.night, 40);
  if (d.night) lights.push({ x: x * T, y: y * T - 26, r: 26, color: 'rgba(255, 250, 220, 0.45)' });
}
// 進出漁港的漁船：從港內開出港口、往西北出海，再開回來（沿著折線來回）
const ROUTE: [number, number][] = [[10.6, 28.2], [2.2, 28], [2, 23.6], [1.4, 18.6], [-4, 15.4]];
function routePoint(k: number): { x: number; y: number; dir: 1 | -1 } {
  const lens = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - (ROUTE[i]?.[0] ?? 0), p[1] - (ROUTE[i]?.[1] ?? 0)));
  const total = lens.reduce((a, b) => a + b, 0);
  let dist = k * total;
  for (let i = 0; i < lens.length; i += 1) {
    const L = lens[i] ?? 1;
    const a = ROUTE[i] ?? [0, 0];
    const b = ROUTE[i + 1] ?? a;
    if (dist <= L || i === lens.length - 1) {
      const t = Math.min(1, dist / L);
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dir: b[0] >= a[0] ? 1 : -1 };
    }
    dist -= L;
  }
  return { x: 0, y: 0, dir: 1 };
}
function sailingBoat(seconds: number): { x: number; y: number; dir: 1 | -1 } {
  // 140 秒一輪：停 20 秒 → 開出去 50 秒 → 在外面 20 秒 → 開回來 50 秒
  const t = (seconds + 30) % 140;
  if (t < 20) return { ...routePoint(0), dir: 1 };
  if (t < 70) return { ...routePoint((t - 20) / 50), dir: -1 };
  if (t < 90) return { ...routePoint(1), dir: -1 };
  return { ...routePoint(1 - (t - 90) / 50), dir: 1 };
}
function drawSailing(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const p = sailingBoat(d.seconds);
  const x = p.x * T;
  const by = Math.round(p.y * T + Math.sin(d.seconds * 1.3) * 1);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  for (let k = 0; k < 5; k += 1) px(c, `rgba(255,255,255,${(0.5 - k * 0.09).toFixed(2)})`, Math.round(x - p.dir * (26 + k * 6)), by - 1 + (k % 2), 6, 1);
  drawBoat(c, x, by, p.dir, BOAT_COLS[1] ?? ['#f4f4f0', '#d8382c'], d.night, 44);
  c.restore();
  if (d.night) lights.push({ x, y: by - 28, r: 34, color: 'rgba(255, 250, 220, 0.55)' });
}
// 外海慢慢開過的漁船（岬角東邊、西邊）
function drawFarBoats(c: CanvasRenderingContext2D, d: DrawCtx): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  for (const [lane, speed, x0, x1, dir, col] of [[9.2, 7, 41, 58, -1, 2], [15.4, 6, -3, 23, 1, 0], [4.6, 4, -3, 30, 1, 3]] as const) {
    const span = (x1 - x0) * T;
    const prog = ((d.seconds * speed) % (span + 60)) - 30;
    const x = dir > 0 ? x0 * T + prog : x1 * T - prog;
    const by = Math.round(lane * T + Math.sin(d.seconds + lane) * 1);
    const scale = lane < 6 ? 0.7 : 1;
    // 只在海上畫（被岬角擋住的部分不要畫）
    if (onLand(x / T, lane, -1.4)) continue;
    c.save();
    c.translate(x, by);
    c.scale(scale, scale);
    drawBoat(c, 0, 0, dir, BOAT_COLS[col] ?? ['#f4f4f0', '#1f6fb8'], d.night, 36);
    c.restore();
    if (d.night) lights.push({ x, y: by - 22 * scale, r: 24, color: 'rgba(255, 250, 220, 0.5)' });
  }
  c.restore();
}

// ── 海鷗：在海上繞圈飛，翅膀一上一下 ──
function drawGulls(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const flock: [number, number, number, number, number][] = [
    [10, 12, 4, 0.35, 0],
    [12, 14, 3, 0.3, 2],
    [46, 14, 4.5, 0.28, 1],
    [44, 20, 3, 0.4, 3.3],
    [22, 6, 5, 0.25, 4.1],
    [6, 34, 2.4, 0.45, 5],
    [50, 6, 3.5, 0.33, 2.6],
  ];
  for (const [cx, cy, r, w, ph] of flock) {
    const a = d.seconds * w + ph;
    const x = Math.round((cx + Math.cos(a) * r) * T);
    const y = Math.round((cy + Math.sin(a) * r * 0.45) * T);
    const flap = Math.sin(d.seconds * 6 + ph * 3) > 0;
    px(c, 'rgba(0,0,0,0.08)', x - 3, y + 26, 6, 1);
    px(c, '#f8f8f6', x - 2, y, 5, 2);
    px(c, '#f2b020', x + (Math.cos(a + Math.PI / 2) > 0 ? 3 : -3), y, 1, 1);
    if (flap) {
      px(c, '#9aa3ae', x - 6, y - 2, 4, 1);
      px(c, '#9aa3ae', x - 3, y - 1, 2, 1);
      px(c, '#9aa3ae', x + 3, y - 1, 2, 1);
      px(c, '#9aa3ae', x + 4, y - 2, 4, 1);
    } else {
      px(c, '#9aa3ae', x - 6, y + 1, 4, 1);
      px(c, '#9aa3ae', x + 4, y + 1, 4, 1);
    }
  }
}
// 堤防上停著的海鷗
function drawStandingGull(c: CanvasRenderingContext2D, x: number, y: number, d: DrawCtx, k: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const peck = Math.floor(d.seconds * 0.7 + k) % 4 === 0 ? 1 : 0;
  px(c, '#f2b020', cx - 1, by - 2, 1, 2);
  px(c, '#f2b020', cx + 1, by - 2, 1, 2);
  px(c, '#f8f8f6', cx - 3, by - 7, 7, 5);
  px(c, '#9aa3ae', cx - 2, by - 7, 6, 2);
  px(c, '#2a2a2e', cx - 4, by - 6, 2, 2);
  px(c, '#f8f8f6', cx + 3, by - 10 + peck, 3, 3);
  px(c, '#f2b020', cx + 6, by - 9 + peck, 2, 1);
}

// ── 港邊的海鮮餐廳（兩層樓、紅底黃字的大招牌、門口一排海鮮水族箱）──
const RS = YL.restaurant;
function restaurantSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((RS.x1 - RS.x0) * T);
  const h = 78;
  return cached(`yl-rest-${night ? 'n' : 'd'}`, w, h, (c) => {
    // 牆：白色磁磚、二樓窗
    px(c, '#ece8de', 2, 18, w - 4, h - 18);
    for (let y = 20; y < h - 26; y += 4) px(c, 'rgba(0,0,0,0.04)', 2, y, w - 4, 1);
    px(c, '#9aa2ac', 0, 14, w, 5);
    px(c, '#c2c8d0', 0, 14, w, 1);
    // 屋頂上的大招牌
    px(c, '#4a4f58', 20, 4, 2, 10);
    px(c, '#4a4f58', w - 22, 4, 2, 10);
    px(c, '#c8102e', 8, 0, w - 16, 12);
    px(c, '#f6c945', 8, 0, w - 16, 1);
    px(c, '#f6c945', 8, 11, w - 16, 1);
    text(c, '野柳漁港 · 活海產', w / 2, 6.5, night ? '#fff2a0' : '#f6d64a', `900 8px ${FONT_TC}`);
    for (let x = 10; x < w - 14; x += 16) {
      px(c, '#5a4636', x, 23, 12, 12);
      px(c, night ? '#ffe3a0' : '#a8c8d8', x + 1, 24, 10, 10);
      px(c, 'rgba(255,255,255,0.4)', x + 2, 25, 3, 3);
    }
    // 一樓：遮雨棚、店面（打開的）、水族箱
    const fy = h - 30;
    for (let x = 0; x < w; x += 8) px(c, (x / 8) % 2 === 0 ? '#1f6fb8' : '#f4f1e8', x, fy - 6, 8, 6);
    px(c, 'rgba(0,0,0,0.2)', 0, fy, w, 1);
    px(c, night ? '#f8e2b0' : '#d9d2c2', 4, fy + 1, w - 8, 29);
    // 店裡的圓桌、紅色椅子
    for (const x of [w * 0.62, w * 0.82]) {
      px(c, '#c8102e', Math.round(x) - 9, fy + 14, 18, 3);
      px(c, '#f4f1e8', Math.round(x) - 8, fy + 12, 16, 2);
      px(c, '#6a5040', Math.round(x) - 1, fy + 17, 2, 8);
      px(c, '#e23a2a', Math.round(x) - 13, fy + 18, 4, 6);
      px(c, '#e23a2a', Math.round(x) + 9, fy + 18, 4, 6);
    }
    // 水族箱（左半邊兩層）：螃蟹、魚、氣泡
    for (const ty of [fy + 3, fy + 15]) {
      px(c, '#3a3e46', 6, ty, w * 0.46, 11);
      px(c, '#6ec0d8', 7, ty + 1, w * 0.46 - 2, 9);
      px(c, 'rgba(255,255,255,0.35)', 7, ty + 1, w * 0.46 - 2, 1);
      for (let x = 12; x < w * 0.46; x += 11) {
        if ((x + ty) % 3 === 0) {
          px(c, '#e8582a', x, ty + 6, 6, 3);
          px(c, '#e8582a', x - 2, ty + 5, 2, 1);
          px(c, '#e8582a', x + 6, ty + 5, 2, 1);
        } else {
          px(c, '#c0c8d0', x, ty + 4, 5, 2);
          px(c, '#c0c8d0', x + 5, ty + 3, 2, 4);
        }
      }
    }
    px(c, '#ece8de', 0, fy + 1, 4, 29);
    px(c, '#ece8de', w - 4, fy + 1, 4, 29);
  });
}
function drawRestaurant(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, restaurantSprite(d.night), RS.x0 * T, YL.shopLine * T);
  // 門口的保麗龍箱、冰塊
  const by = Math.round(YL.shopLine * T);
  for (const [x, col] of [[RS.x1 * T - 18, '#f4f6f8'], [RS.x1 * T - 30, '#f4f6f8']] as const) {
    px(c, 'rgba(0,0,0,0.2)', x - 1, by + 1, 12, 2);
    px(c, col, x, by - 7, 10, 8);
    px(c, '#d8dce2', x, by - 7, 10, 1);
    px(c, '#e8582a', x + 2, by - 9, 6, 2);
  }
}
// ── 金山鴨肉：小小的店面（紅招牌、窗口吊著鴨、鋁門）──
const DK = YL.duck;
function duckSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((DK.x1 - DK.x0) * T);
  const h = 60;
  return cached(`yl-duck-${night ? 'n' : 'd'}`, w, h, (c) => {
    px(c, '#e6dcc4', 2, 6, w - 4, h - 6);
    px(c, '#8a7e6a', 0, 3, w, 4);
    for (let x = 8; x < w - 10; x += 16) {
      px(c, '#5a4636', x, 12, 11, 10);
      px(c, night ? '#ffe3a0' : '#b8cfd8', x + 1, 13, 9, 8);
    }
    // 招牌
    px(c, '#b71c1c', 4, 25, w - 8, 10);
    px(c, '#f6c945', 4, 25, w - 8, 1);
    text(c, '金山鴨肉', w / 2, 30.5, night ? '#fff2a0' : '#ffffff', `900 8px ${FONT_TC}`);
    // 店面：白鐵檯、吊著的鴨、切肉的砧板
    const fy = 36;
    px(c, night ? '#f8e2b0' : '#d9d2c2', 4, fy, w - 8, h - fy);
    px(c, '#6a5040', 6, fy + 2, w - 12, 1);
    for (let x = 10; x < w - 12; x += 9) {
      px(c, '#3a3d45', x + 2, fy + 2, 1, 3);
      blob(c, x + 2.5, fy + 9, 3, 4.5, '#c98a4a');
      px(c, 'rgba(255,255,255,0.3)', x + 1, fy + 6, 1, 3);
    }
    px(c, '#9aa3b2', 4, h - 9, w - 8, 3);
    px(c, '#d6dae2', 4, h - 9, w - 8, 1);
    px(c, '#c9ccd6', 4, h - 6, w - 8, 6);
    px(c, '#e6dcc4', 0, fy, 4, h - fy);
    px(c, '#e6dcc4', w - 4, fy, 4, h - fy);
  });
}
function drawDuckShop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  blit(c, duckSprite(d.night), DK.x0 * T, YL.shopLine * T);
  const by = Math.round(YL.shopLine * T);
  for (let k = 0; k < 2; k += 1) {
    const t = (d.seconds * 0.5 + k / 2) % 1;
    px(c, `rgba(255,255,255,${(0.35 * (1 - t)).toFixed(2)})`, Math.round(((DK.x0 + DK.x1) / 2) * T - 4 + k * 8), Math.round(by - 12 - t * 12), 3, 2);
  }
}

// ── 遊客中心：現代的低矮建築，一層層的屋頂像砂岩的岩層，大片玻璃 ──
const VC = YL.visitor;
function visitorSprite(night: boolean): HTMLCanvasElement {
  const w = Math.round((VC.x1 - VC.x0) * T);
  const h = 72;
  return cached(`yl-visitor-${night ? 'n' : 'd'}`, w, h, (c) => {
    // 一層層的屋頂（左右錯開，像岩層）
    const slabs: [number, number, number, string][] = [
      [10, w - 30, 6, '#e2c896'],
      [2, w - 8, 14, '#cfae78'],
      [16, w, 22, '#e8d4a8'],
    ];
    for (const [x0, x1, y, col] of slabs) {
      px(c, col, x0, y, x1 - x0, 7);
      px(c, 'rgba(255,255,255,0.5)', x0, y, x1 - x0, 1);
      px(c, 'rgba(0,0,0,0.15)', x0, y + 6, x1 - x0, 1);
    }
    for (let x = 14; x < w - 32; x += 10) px(c, '#7aa85a', x, 4, 6, 2);
    // 牆和玻璃帷幕
    px(c, '#cfc6b2', 6, 29, w - 12, h - 29);
    const gy = 34;
    px(c, night ? '#ffe8b0' : '#8fb8cc', 12, gy, w - 24, h - gy - 4);
    for (let x = 12; x < w - 12; x += 14) px(c, '#5a6470', x, gy, 2, h - gy - 4);
    px(c, '#5a6470', 12, gy + 14, w - 24, 1);
    if (!night) {
      c.fillStyle = 'rgba(255,255,255,0.3)';
      for (let x = 18; x < w - 20; x += 42) {
        c.beginPath();
        c.moveTo(x, gy);
        c.lineTo(x + 12, gy);
        c.lineTo(x - 4, h - 4);
        c.lineTo(x - 16, h - 4);
        c.closePath();
        c.fill();
      }
    } else {
      // 裡面的人影
      for (let x = 30; x < w - 20; x += 37) px(c, 'rgba(90,70,50,0.45)', x, h - 18, 4, 12);
    }
    // 自動門、招牌
    const dx = Math.round(w / 2) - 14;
    px(c, '#4a5560', dx - 2, h - 24, 32, 20);
    px(c, night ? '#fff0c8' : '#a8cad8', dx, h - 22, 13, 18);
    px(c, night ? '#fff0c8' : '#a8cad8', dx + 15, h - 22, 13, 18);
    px(c, '#3a4048', 6, h - 4, w - 12, 4);
    px(c, '#3a4a40', w - 96, 25, 84, 10);
    text(c, '野柳地質公園 遊客中心', w - 54, 30, night ? '#fff2c0' : '#f4efe2', `900 7px ${FONT_TC}`, 'center', 80);
  });
}
function drawVisitor(c: CanvasRenderingContext2D, d: DrawCtx): void {
  px(c, 'rgba(0,0,0,0.2)', VC.x0 * T + 4, VC.line * T, (VC.x1 - VC.x0) * T - 8, 3);
  blit(c, visitorSprite(d.night), VC.x0 * T, VC.line * T);
}

// ── 地質公園入口：兩根砂岩色的柱子，上面一塊橫匾 ──
function drawGate(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const g = YL.gate;
  const by = Math.round(g.y * T);
  for (const x of [Math.round(g.x0 * T), Math.round(g.x1 * T) - 10]) {
    px(c, 'rgba(0,0,0,0.25)', x - 1, by - 1, 12, 3);
    px(c, '#b89660', x, by - 40, 10, 40);
    for (let y = by - 40; y < by; y += 5) px(c, 'rgba(120,85,45,0.4)', x, y, 10, 1);
    px(c, 'rgba(255,235,190,0.35)', x, by - 40, 2, 40);
  }
  const x0 = Math.round(g.x0 * T) - 6;
  const x1 = Math.round(g.x1 * T) + 6;
  px(c, '#3e4a3e', x0, by - 54, x1 - x0, 15);
  px(c, '#c8a46a', x0, by - 54, x1 - x0, 2);
  px(c, '#c8a46a', x0, by - 41, x1 - x0, 2);
  text(c, '野柳地質公園', (x0 + x1) / 2, by - 49, d.night ? '#ffe9a8' : '#f4e6c0', `900 7px ${FONT_TC}`);
  text(c, 'YEHLIU GEOPARK', (x0 + x1) / 2, by - 43.5, d.night ? '#ffe9a8' : '#e8d6a8', `700 4px ${FONT_TC}`);
}

// ── 客運站牌：藍色候車亭、站牌 ──
function drawBusStop(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const cx = Math.round(YL.busStop.x * T);
  const by = Math.round(YL.busStop.line * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 30, by - 1, 52, 3);
  px(c, '#4a5560', cx - 28, by - 34, 2, 34);
  px(c, '#4a5560', cx + 18, by - 34, 2, 34);
  px(c, 'rgba(170,210,230,0.55)', cx - 26, by - 30, 44, 18);
  px(c, '#1f5fa8', cx - 32, by - 38, 56, 5);
  px(c, '#4f8fe0', cx - 32, by - 38, 56, 1);
  px(c, '#8a5a32', cx - 22, by - 9, 34, 3);
  px(c, '#3a3d45', cx - 20, by - 6, 2, 6);
  px(c, '#3a3d45', cx + 8, by - 6, 2, 6);
  // 站牌
  const sx = cx + 26;
  px(c, '#6a6e76', sx, by - 40, 2, 40);
  px(c, '#f4f6f8', sx - 6, by - 50, 14, 14);
  px(c, '#1f5fa8', sx - 6, by - 50, 14, 4);
  text(c, '野柳', sx + 1, by - 41, '#1f2937', `900 5px ${FONT_TC}`);
  if (d.night) glow(c, cx - 4, by - 32, 12, '230, 240, 255', 0.6);
}
// 客運：從東邊進站、停一下、往西開走（90 秒一輪）
const BUS_Y = 42.5;
function busX(seconds: number): number | null {
  const t = (seconds + 40) % 90;
  const stop = YL.busStop.x - 0.6;
  if (t < 8) {
    const k = t / 8;
    return stop + (YL.W + 4 - stop) * (1 - k) * (1 - k);
  }
  if (t < 20) return stop;
  if (t < 30) {
    const k = (t - 20) / 10;
    return stop - (stop + 6) * k * k;
  }
  return null;
}
function drawBus(c: CanvasRenderingContext2D, d: DrawCtx): void {
  const bx = busX(d.seconds);
  if (bx === null) return;
  const x = Math.round(bx * T);
  const by = Math.round(BUS_Y * T);
  const len = 84;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  px(c, 'rgba(0,0,0,0.3)', x - len / 2, by - 1, len, 4);
  px(c, '#f4f6f8', x - len / 2, by - 30, len, 26);
  px(c, '#2a8a5a', x - len / 2, by - 12, len, 4);
  px(c, '#1f5fa8', x - len / 2, by - 8, len, 3);
  px(c, '#d6dae2', x - len / 2, by - 31, len, 2);
  for (let k = 0; k < 8; k += 1) px(c, d.night ? '#fff0c0' : '#5a7a92', x - len / 2 + 14 + k * 9, by - 26, 7, 9);
  px(c, d.night ? '#fff0c0' : '#5a7a92', x - len / 2 + 2, by - 27, 9, 14);
  px(c, '#2a2e36', x - len / 2 + 4, by - 29, 7, 2);
  px(c, '#15171f', x - len / 2 + 12, by - 4, 10, 6);
  px(c, '#15171f', x + len / 2 - 22, by - 4, 10, 6);
  px(c, '#8a8e96', x - len / 2 + 15, by - 2, 4, 2);
  px(c, '#8a8e96', x + len / 2 - 19, by - 2, 4, 2);
  px(c, d.night ? '#fff6c0' : '#f0f0d0', x - len / 2, by - 10, 2, 3);
  px(c, '#e23a2a', x + len / 2 - 2, by - 10, 2, 3);
  c.restore();
  if (d.night) {
    lights.push({ x: x - len / 2 - 10, y: by - 8, r: 34, color: 'rgba(255, 245, 200, 0.5)' });
    lights.push({ x, y: by - 22, r: 40, color: 'rgba(255, 240, 190, 0.35)' });
  }
}

// ── 小東西 ──
function drawHillTree(c: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const big = seed % 3 === 0 ? 1.15 : 0.9;
  px(c, 'rgba(0,0,0,0.22)', cx - 9, by - 1, 18, 3);
  px(c, '#5c3d22', cx - 2, by - 12, 3, 12);
  for (const [dx, dy, r, col] of [[-6, -16, 7, '#2f6a3a'], [6, -17, 7, '#2f6a3a'], [0, -23, 8, '#3d7a42'], [-3, -17, 6, '#4c8a4a'], [4, -21, 5, '#5a9a52']] as const) {
    blob(c, cx + dx * big, by + dy * big, r * big, r * big, col);
  }
}
// 看海步道的欄杆（矮矮的白色欄杆）
function drawSeaRail(c: CanvasRenderingContext2D): void {
  const x0 = Math.round(capeEdge(YL.eastCoastY)[1] * T);
  const y = Math.round((YL.eastCoastY + 0.25) * T);
  for (let x = x0; x < W; x += 12) px(c, '#e8e6e0', x, y - 10, 2, 10);
  px(c, '#f4f2ec', x0, y - 11, W - x0, 2);
  px(c, '#c8c6c0', x0, y - 5, W - x0, 1);
}
// 堤防北邊的矮牆（坐在上面看海）
function drawParapet(c: CanvasRenderingContext2D): void {
  const bw = YL.breakwater;
  const x1 = capeEdge(bw.y0)[0] * T;
  const y = Math.round((bw.y0 + 0.5) * T);
  px(c, '#a9a59a', bw.x0 * T, y - 8, x1 - bw.x0 * T, 8);
  px(c, '#c8c4b8', bw.x0 * T, y - 8, x1 - bw.x0 * T, 2);
  for (let x = bw.x0 * T; x < x1; x += 20) px(c, 'rgba(0,0,0,0.12)', Math.round(x), y - 6, 1, 6);
}
// 碼頭的繫船柱
function drawBollard(c: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 4, by, 9, 2);
  px(c, '#3a3d45', cx - 3, by - 6, 7, 6);
  px(c, '#4a4f58', cx - 4, by - 8, 9, 3);
}
// 沒有椅背的木長椅（坐的人背對畫面看海）
function drawPlankBench(c: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  const half = Math.round((w * T) / 2);
  px(c, 'rgba(0,0,0,0.2)', cx - half, by + 1, half * 2, 3);
  px(c, '#8a5a32', cx - half, by - 5, half * 2, 5);
  px(c, '#b5804a', cx - half, by - 5, half * 2, 2);
  px(c, '#4a3020', cx - half + 2, by, 3, 2);
  px(c, '#4a3020', cx + half - 5, by, 3, 2);
}
// 砂岩石椅（一塊方方的石頭）
function drawRockSeat(c: CanvasRenderingContext2D, x: number, y: number, grey: boolean): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.22)', cx - 8, by, 16, 3);
  px(c, grey ? '#a9a59a' : '#b8935c', cx - 7, by - 6, 14, 7);
  px(c, grey ? '#c8c4b8' : '#d6b47a', cx - 7, by - 6, 14, 2);
  px(c, grey ? 'rgba(0,0,0,0.1)' : 'rgba(120,85,45,0.4)', cx - 7, by - 2, 14, 1);
}
// 解說牌
function drawBoard(c: CanvasRenderingContext2D, x: number, y: number, word: string): void {
  const cx = Math.round(x * T);
  const by = Math.round(y * T);
  px(c, 'rgba(0,0,0,0.2)', cx - 9, by - 1, 18, 2);
  px(c, '#4a4f58', cx - 1, by - 10, 2, 10);
  c.fillStyle = '#2f4a3e';
  c.beginPath();
  c.moveTo(cx - 10, by - 10);
  c.lineTo(cx + 10, by - 10);
  c.lineTo(cx + 10, by - 20);
  c.lineTo(cx - 10, by - 18);
  c.closePath();
  c.fill();
  text(c, word, cx, by - 14.5, '#f4efe2', `900 5px ${FONT_TC}`, 'center', 18);
}
// 拍燭台石的遊客
function drawTourist(c: CanvasRenderingContext2D, x: number, y: number, facing: 'up' | 'left' | 'right' | 'down', seed: number, d: DrawCtx): void {
  drawStand(c, x, y, personLook(seed * 17 + 3), facing);
  const cx = Math.round(x * T);
  const top = Math.round(y * T + 5 - 24);
  const flash = (d.seconds * 0.35 + seed * 0.41) % 1 < 0.05;
  const hx = facing === 'left' ? cx - 8 : cx + 5;
  px(c, '#2a2e36', hx, top + 6, 4, 4);
  if (flash) glow(c, hx + 2, top + 8, 10, '255, 255, 255', 0.8);
}

function drawSeat(c: CanvasRenderingContext2D, i: number): void {
  const s = YEHLIU_SEATS[i];
  if (!s) return;
  if (i < 3) drawPlankBench(c, s.x, s.y - 0.01, 1.6);
  else if (i < 6) drawRockSeat(c, s.x, s.y + 0.02, false);
  else if (i < 9) {
    // 堤防上：鋪一塊坐墊，旁邊放釣竿
    const cx = Math.round(s.x * T);
    const by = Math.round(s.y * T);
    px(c, 'rgba(0,0,0,0.15)', cx - 6, by - 2, 13, 3);
    px(c, '#3b82f6', cx - 6, by - 4, 12, 4);
    px(c, '#5a9af6', cx - 6, by - 4, 12, 1);
    if (i === 7) {
      c.strokeStyle = '#3a3d45';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(cx + 9, by - 2);
      c.lineTo(cx + 18, by - 30);
      c.stroke();
      px(c, 'rgba(255,255,255,0.6)', cx + 18, by - 30, 1, 10);
    }
  }
}

// ── 組成 CityScene 用的資料 ──
const HILL_TREES: [number, number][] = [[29.4, 6.4], [31.6, 5.2], [37.2, 8.4], [28.6, 8.6], [36.4, 10.6], [33, 7.2], [38.4, 6.8], [27.6, 10.4]];
const STREET_TREES: [number, number][] = [[19.4, 34.6], [25.2, 34.6], [19.4, 40.6], [1.2, 40.6], [12, 40.6]];
const LAMPS: [number, number][] = [[18.2, 32.6], [26.4, 31.6], [34.6, 31.6], [44.6, 31.6], [51.4, 31.6], [3, 32.6], [11.6, 32.6], [15.4, 24.8], [8.6, 40.6], [36.6, 40.6], [48.4, 40.6], [32.6, 24.8], [33.8, 14.6]];
const BOLLARDS: [number, number][] = [[2, 31.9], [5.6, 31.9], [9.2, 31.9], [12.8, 31.9], [15.9, 28.6]];
const GULLS_STANDING: [number, number][] = [[14.4, 22.9], [5.6, 31.95], [53.6, 29.75]];
const TOURISTS: { x: number; y: number; facing: 'up' | 'left' | 'right' | 'down' }[] = [
  { x: 34.4, y: 13.8, facing: 'right' },
  { x: 25.8, y: 18.2, facing: 'left' },
  { x: 27.8, y: 17.9, facing: 'left' },
];
const BOARDS: [number, number, string][] = [[27.6, 16.4, '俏皮公主'], [35.4, 16.8, '燭台石'], [26.8, 18.6, '豆腐岩'], [38.8, 11.4, '仙女鞋']];

const props: CityProp[] = [
  { y: -200, draw: (c, d) => drawOutside(c, d) },
  { y: -100, draw: (c, d) => coastFoam(c, d) },
  { y: -90, draw: (c, d) => drawFarBoats(c, d) },
  { y: YL.lighthouse.y, draw: (c, d) => drawLighthouse(c, d) },
  ...HILL_TREES.map(([x, y], i): CityProp => ({ y, draw: (c) => drawHillTree(c, x, y, i) })),
  { y: 8.5, draw: (c) => drawPavilionBack(c) },
  { y: 10.3, draw: (c, d) => drawPavilionFront(c, d) },
  { y: YL.shoe.y, draw: (c) => drawShoe(c) },
  ...CANDLES.map(([x, y, s]): CityProp => ({ y, draw: (c, d) => drawCandle(c, x, y, s, d) })),
  { y: YL.princess.y, draw: (c) => drawPrincess(c) },
  { y: YL.queen.y, draw: (c) => drawQueen(c) },
  { y: POSER.y, sortY: (d) => (queueState(d.seconds).t < 1.2 ? QUEUE_Y : POSER.y), draw: (c, d) => drawPoser(c, d) },
  { y: SHOOTER.y, draw: (c, d) => drawShooter(c, d) },
  { y: QUEUE_Y, draw: (c, d) => drawQueue(c, d) },
  { y: QUEUE_Y + 0.56, draw: (c) => drawQueueRope(c) },
  { y: YL.statue.y, draw: (c, d) => drawStatue(c, d) },
  ...MUSHROOMS.map(([x, y, seed]): CityProp => ({ y, draw: (c) => drawMushroom(c, x, y, seed) })),
  ...TOURISTS.map((t, i): CityProp => ({ y: t.y, draw: (c, d) => drawTourist(c, t.x, t.y, t.facing, i, d) })),
  ...BOARDS.map(([x, y, w]): CityProp => ({ y, draw: (c) => drawBoard(c, x, y, w) })),
  { y: YL.breakwater.y0 + 0.5, draw: (c) => drawParapet(c) },
  { y: YL.harborLight.y, draw: (c, d) => drawHarborLight(c, d) },
  ...MOORED.map((m, i): CityProp => ({ y: m[1], draw: (c, d) => drawMoored(c, i, d) })),
  { y: 28, sortY: (d) => sailingBoat(d.seconds).y, draw: (c, d) => drawSailing(c, d) },
  ...BOLLARDS.map(([x, y]): CityProp => ({ y, draw: (c) => drawBollard(c, x, y) })),
  ...GULLS_STANDING.map(([x, y], k): CityProp => ({ y, draw: (c, d) => drawStandingGull(c, x, y, d, k) })),
  { y: YL.gate.y, draw: (c, d) => drawGate(c, d) },
  { y: YL.eastCoastY + 0.25, draw: (c) => drawSeaRail(c) },
  { y: YL.shopLine, draw: (c, d) => drawRestaurant(c, d) },
  { y: YL.shopLine, draw: (c, d) => drawDuckShop(c, d) },
  { y: VC.line, draw: (c, d) => drawVisitor(c, d) },
  { y: YL.replica.y, draw: (c, d) => drawReplica(c, d) },
  { y: CRAB_CART.y, draw: (c, d) => drawFoodCart(c, CRAB_CART.x, CRAB_CART.y, '萬里蟹', '#d8382c', ['#e8582a', '#e8582a', '#f4efe2'], d.seconds, 11) },
  { y: YL.busStop.line, draw: (c, d) => drawBusStop(c, d) },
  { y: BUS_Y, draw: (c, d) => drawBus(c, d) },
  ...STREET_TREES.map(([x, y]): CityProp => ({ y, draw: (c) => drawStreetTree(c, x, y) })),
  ...LAMPS.map(([x, y]): CityProp => ({ y, draw: (c, d) => drawLamp(c, x, y, d.night) })),
  { y: 999, draw: (c, d) => drawGulls(c, d) },
];

const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
// 海、港內的水、燭台石的水池、豆腐岩不能走
function blocked(x: number, y: number): boolean {
  if (!onLand(x, y, 0.25)) return true;
  const cp = YL.candlePool;
  const ex = (x - (cp.x0 + cp.x1) / 2) / ((cp.x1 - cp.x0) / 2);
  const ey = (y - (cp.y0 + cp.y1) / 2) / ((cp.y1 - cp.y0) / 2);
  if (ex * ex + ey * ey < 1.05) return true;
  const tf = YL.tofu;
  if (x > tf.x0 && x < tf.x1 && y > tf.y0 && y < tf.y1) return true;
  return false;
}
const q = YL.queen;
const solid: Rect[] = [
  // 女王頭（紅線裡面）、俏皮公主、仙女鞋、塑像、燈塔
  r(q.x - 1.9, q.y - 1.5, q.x + 1.7, q.y + 0.7),
  r(24.1, 15.2, 26.7, 16.9),
  r(35, 10.3, 37.9, 11.5),
  r(39.2, 24.1, 41.2, 24.7),
  r(YL.lighthouse.x - 0.8, YL.lighthouse.y - 0.6, YL.lighthouse.x + 0.8, YL.lighthouse.y + 0.1),
  // 涼亭的柱子、長椅
  r(PV.x - 2.3, 8.1, PV.x - 1.9, 8.6),
  r(PV.x + 1.9, 8.1, PV.x + 2.3, 8.6),
  r(PV.x - 2.4, 10, PV.x - 2, 10.35),
  r(PV.x + 2, 10, PV.x + 2.4, 10.35),
  r(PV.x - 2.2, PAVILION_SEAT_Y - 0.75, PV.x + 2.2, PAVILION_SEAT_Y - 0.45),
  // 排隊的人、欄杆、拍照的人
  r(QUEUE_X0 - 0.5, QUEUE_Y - 0.3, QUEUE_X0 + QUEUE_N * QUEUE_GAP + 1.4, QUEUE_Y + 0.6),
  r(SHOOTER.x - 0.3, SHOOTER.y - 0.3, SHOOTER.x + 0.3, SHOOTER.y + 0.05),
  ...MUSHROOMS.map(([x, y]) => r(x - 0.6, y - 0.45, x + 0.6, y + 0.1)),
  ...TOURISTS.map((t) => r(t.x - 0.3, t.y - 0.3, t.x + 0.3, t.y + 0.05)),
  ...BOARDS.map(([x, y]) => r(x - 0.2, y - 0.2, x + 0.2, y + 0.05)),
  // 堤防的矮牆、港口燈塔
  r(YL.breakwater.x0, YL.breakwater.y0, capeEdge(YL.breakwater.y0)[0], YL.breakwater.y0 + 0.5),
  r(YL.harborLight.x - 0.5, YL.harborLight.y - 0.4, YL.harborLight.x + 0.5, YL.harborLight.y + 0.1),
  // 入口的柱子
  r(YL.gate.x0, YL.gate.y - 0.4, YL.gate.x0 + 0.65, YL.gate.y + 0.1),
  r(YL.gate.x1 - 0.65, YL.gate.y - 0.4, YL.gate.x1, YL.gate.y + 0.1),
  // 看海的欄杆
  r(capeEdge(YL.eastCoastY)[1], YL.eastCoastY, YL.W, YL.eastCoastY + 0.35),
  // 店、遊客中心、複製品、攤車、候車亭
  r(RS.x0, YL.mainY + 1.6, RS.x1, YL.shopLine - 0.1),
  r(DK.x0, YL.mainY + 1.6, DK.x1, YL.shopLine - 0.1),
  r(VC.x0 + 0.3, VC.line - 4, VC.x1 - 0.3, VC.line - 0.1),
  r(YL.replica.x - 1.4, YL.replica.y - 0.5, YL.replica.x + 1.6, YL.replica.y + 0.05),
  r(CRAB_CART.x - 1.25, CRAB_CART.y - 0.8, CRAB_CART.x + 1.25, CRAB_CART.y - 0.05),
  r(YL.busStop.x - 1.9, YL.busStop.line - 0.6, YL.busStop.x + 1.3, YL.busStop.line - 0.05),
  // 座位前的椅子
  ...SEA_BENCH_X.map((x) => r(x - 0.8, SEA_BENCH_Y - 0.35, x + 0.8, SEA_BENCH_Y - 0.1)),
  ...HILL_TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...STREET_TREES.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.1)),
  ...LAMPS.map(([x, y]) => r(x - 0.1, y - 0.2, x + 0.2, y + 0.05)),
  ...BOLLARDS.map(([x, y]) => r(x - 0.25, y - 0.3, x + 0.25, y + 0.05)),
];

lights.push(
  ...LAMPS.map(([x, y]) => ({ x: x * T + 4, y: y * T - 26, r: 38 })),
  { x: ((RS.x0 + RS.x1) / 2) * T, y: YL.shopLine * T - 14, r: 70, color: 'rgba(255, 200, 130, 0.5)' },
  { x: ((RS.x0 + RS.x1) / 2) * T, y: YL.shopLine * T - 72, r: 50, color: 'rgba(255, 120, 90, 0.45)' },
  { x: ((DK.x0 + DK.x1) / 2) * T, y: YL.shopLine * T - 12, r: 50, color: 'rgba(255, 200, 130, 0.5)' },
  { x: ((DK.x0 + DK.x1) / 2) * T, y: YL.shopLine * T - 28, r: 34, color: 'rgba(255, 120, 90, 0.45)' },
  ...[0.2, 0.4, 0.6, 0.8].map((k) => ({ x: (VC.x0 + (VC.x1 - VC.x0) * k) * T, y: VC.line * T - 20, r: 60, color: 'rgba(255, 225, 160, 0.45)' })),
  { x: ((YL.gate.x0 + YL.gate.x1) / 2) * T, y: YL.gate.y * T - 48, r: 50, color: 'rgba(255, 230, 170, 0.45)' },
  { x: YL.busStop.x * T - 4, y: YL.busStop.line * T - 30, r: 40, color: 'rgba(230, 240, 255, 0.5)' },
  { x: CRAB_CART.x * T, y: CRAB_CART.y * T - 14, r: 40, color: 'rgba(255, 215, 140, 0.5)' },
  { x: PV.x * T, y: 10.3 * T - 40, r: 36, color: 'rgba(255, 220, 150, 0.45)' },
  { x: q.x * T, y: q.y * T - 40, r: 46, color: 'rgba(255, 210, 150, 0.25)' },
);
staticLights = lights.length;

const stationX = YL.busStop.x;

export const YEHLIU: CityDef = {
  id: 'yehliu',
  line: 'tra',
  W: YL.W,
  H: YL.H,
  title: { 'zh-TW': '野柳 · 地質公園', 'en-US': 'Yehliu · Geopark' },
  stop: { 'zh-TW': '野柳（基隆轉客運）', 'en-US': 'Yehliu (bus via Keelung)' },
  emoji: '🪨',
  station: {
    x: stationX,
    y: YL.busStop.line + 0.5,
    name: { 'zh-TW': '野柳客運站', 'en-US': 'Yehliu Bus Stop' },
    arrive: { x: stationX + 3, y: YL.busStop.line + 0.2 },
  },
  background: '#2f6e8e',
  soundscape: 'beach',
  paintGround: paintYehliuGround,
  props,
  solid,
  blocked,
  seats: YEHLIU_SEATS,
  drawSeat: (c, i) => drawSeat(c, i),
  shops: YEHLIU_SHOPS,
  view3d: [
    {
      id: 'yehliu',
      emoji: '👑',
      at: { x: 30.5, y: 29.6 },
      title: { 'zh-TW': '野柳岬角步道 · 立體實景', 'en-US': 'Yehliu Cape Trail in 3D' },
      text: { 'zh-TW': '穿過夕陽下的蕈狀岩群去看女王頭，再爬上岬角，在燈塔下回頭看海。', 'en-US': 'Wander through sunset hoodoos to the Queen’s Head, then climb the cape and look back over the sea from the lighthouse.' },
    },
  ],
  infos: [
    {
      at: r(q.x - 1.9, q.y - 5.2, q.x + 1.7, q.y + 0.7),
      title: { 'zh-TW': '女王頭', 'en-US': 'Queen’s Head' },
      text: {
        'zh-TW': '野柳最有名的蕈狀岩，側面看像一位仰著頭、梳著高髻的女王，一般估計年紀約四千歲。風雨和海水一直在磨它的脖子，脖子越來越細，地質學者認為總有一天會斷掉。為了保護，旁邊畫了紅線不能靠近、也不能摸；園區另外做了一座等比例的複製品給大家近看（遊客中心前那座）。實際上排隊拍照的人常常一長串。',
        'en-US': 'Yehliu’s most famous hoodoo: seen from the side it looks like a queen with her head raised and hair piled high, and is usually said to be about 4,000 years old. Wind, rain and sea spray keep wearing its neck thinner, and geologists expect it will snap one day. A red line keeps visitors from touching it, and the park made a full-size replica you can see up close (the one by the visitor centre). The photo queue is often long.',
      },
    },
    {
      at: r(19.4, 23, 29, 30),
      title: { 'zh-TW': '蕈狀岩怎麼形成的', 'en-US': 'How the Mushroom Rocks Formed' },
      text: {
        'zh-TW': '野柳的岩層是很久很久以前在淺海堆積的砂岩，後來地殼抬升露出海面。砂岩裡有一層比較硬、含鈣質的部分，下面比較軟；海浪、風、雨把軟的磨掉得比較快，硬的留下來變成「頭」，就成了頭大頸細的蕈狀岩，這叫做差異侵蝕。野柳岬上有上百顆，入口附近這一區最多。',
        'en-US': 'Yehliu’s rock is sandstone laid down in a shallow sea long ago and later lifted above the waves. A harder, lime-rich layer sits on softer rock; waves, wind and rain wear the soft part away faster, leaving the hard cap as a “head” on a thin neck — differential erosion. There are well over a hundred of these hoodoos on the cape, most of them in this first zone near the entrance.',
      },
    },
    {
      at: r(YL.candlePool.x0, YL.candlePool.y0 - 1.6, YL.candlePool.x1, YL.candlePool.y1),
      title: { 'zh-TW': '燭台石', 'en-US': 'Candle Rocks' },
      text: {
        'zh-TW': '圓錐形的岩石頂上頂著一顆圓圓的「結核」（比較硬的球），看起來像燭台上的燭火。結核保護下面的岩石，四周被海水沖出一圈環狀的溝。燭台石就在海邊，一直在被侵蝕，形狀也慢慢在變。',
        'en-US': 'Cone-shaped rocks with a round, harder “concretion” perched on top, like a candle flame on its holder. The ball shields the rock below while seawater carves a ring-shaped groove around it. Right at the water’s edge, they are still being worn away and slowly changing shape.',
      },
    },
    {
      at: r(YL.tofu.x0, YL.tofu.y0, YL.tofu.x1, YL.tofu.y1),
      title: { 'zh-TW': '豆腐岩', 'en-US': 'Tofu Rocks' },
      text: {
        'zh-TW': '地殼擠壓讓岩層裂出兩組幾乎垂直的裂縫（節理），海水順著裂縫侵蝕，把平平的岩石切成一塊一塊方格，看起來像一盤切好的豆腐。漲潮時海水會灌進格子之間。',
        'en-US': 'Crustal pressure cracked the rock along two sets of nearly perpendicular joints; seawater eroded along them and cut the flat rock into square blocks, like a tray of sliced tofu. At high tide the sea flows in between the squares.',
      },
    },
    {
      at: r(0, YL.breakwater.y0 - 0.4, YL.harbor.x1, YL.harbor.y1),
      title: { 'zh-TW': '野柳漁港', 'en-US': 'Yehliu Fishing Harbour' },
      text: {
        'zh-TW': '在野柳岬旁邊、屬於新北市萬里區的漁港，漁船從這裡出海，港邊有不少海鮮餐廳。萬里一帶產的螃蟹統稱「萬里蟹」，每年秋天是盛產期。地圖把漁港、入口和遊客中心擠在一起，實際的距離比較遠一點。',
        'en-US': 'A fishing harbour beside the cape in Wanli District, New Taipei. Boats head out from here and seafood restaurants line the quay; crabs landed around Wanli are sold as “Wanli crab”, best in autumn. The map squeezes the harbour, entrance and visitor centre closer together than they really are.',
      },
    },
    {
      at: r(38.8, 21.4, 41.6, 25),
      title: { 'zh-TW': '林添禎塑像', 'en-US': 'Statue of Lin Tian-zhen' },
      text: {
        'zh-TW': '1964 年有一位學生在野柳岬落海，當地漁民林添禎跳下海去救，學生救起來了，他自己卻被浪捲走犧牲。後來在岬角上立了他的銅像紀念這份捨己救人的勇氣。',
        'en-US': 'In 1964 a student fell into the sea off the cape. Local fisherman Lin Tian-zhen jumped in to save him; the student was rescued, but Lin was swept away and lost his life. This bronze statue on the cape honours his courage.',
      },
    },
    {
      at: r(24, 12.4, 27, 16.9),
      title: { 'zh-TW': '俏皮公主與仙女鞋', 'en-US': 'Princess Rock & Fairy’s Shoe' },
      text: {
        'zh-TW': '俏皮公主（也叫新女王）是一顆脖子細細、側臉很像女王頭的蕈狀岩，年紀比較輕，近年被遊客票選為女王頭的「接班人」。仙女鞋是一塊像高跟鞋的岩石，鞋口、鞋跟都看得出來（在燭台石北邊）。岬角尖端的小山上有野柳燈塔，步道可以走到涼亭看海（地圖把這些都拉近了）。',
        'en-US': 'Princess Rock (the “New Queen”) is a younger hoodoo with a slim neck and a queen-like profile, recently voted by visitors as the Queen’s “successor”. The Fairy’s Shoe (north of the Candle Rocks) looks like a high-heeled shoe. The hill at the tip of the cape has Yehliu Lighthouse and a trail to a pavilion with sea views (all drawn closer together here).',
      },
    },
  ],
  labels: [
    { x: 49.8, y: 32.7, text: { 'zh-TW': '🌊 遊客中心海景長椅', 'en-US': '🌊 Sea-view benches' }, color: '#bae6fd' },
    { x: 27.9, y: 23.1, text: { 'zh-TW': '👑 女王頭觀景石椅', 'en-US': '👑 Queen’s Head seats' }, color: '#fde68a' },
    { x: 9.8, y: 24.9, text: { 'zh-TW': '⚓ 漁港堤防', 'en-US': '⚓ Harbour breakwater' }, color: '#bae6fd' },
    { x: PV.x, y: 11.6, text: { 'zh-TW': '⛰️ 岬角步道涼亭', 'en-US': '⛰️ Cape trail pavilion' }, color: '#bbf7d0' },
  ],
  walkers: [
    { x0: 30.5, y0: 30.6, x1: 30.5, y1: 25, count: 2 },
    { x0: 33.4, y0: 18.6, x1: 33.2, y1: 12.4, count: 1 },
    { x0: 1, y0: 38.9, x1: 55, y1: 38.9, count: 3 },
    { x0: 0.6, y0: 32.4, x1: 17, y1: 32.4, count: 2 },
    { x0: 45, y0: 32.5, x1: 55.4, y1: 32.5, count: 1 },
    { x0: 19, y0: 33.6, x1: 41, y1: 33.6, count: 2 },
    { x0: 6, y0: 24.8, x1: 15, y1: 24.8, count: 1 },
  ],
  traffic: [
    { y: 42.4, dir: -1, x0: 0, x1: YL.W, count: 2 },
    { y: 43.6, dir: 1, x0: 0, x1: YL.W, count: 2 },
  ],
  xmasTree: { x: 39.8, y: 40.7 },
  lights,
  hintDesktop: {
    'zh-TW': 'WASD／方向鍵移動 · 點遊客中心的海景長椅、女王頭旁的石椅、漁港堤防或岬角涼亭坐下專注 · 走到店前買萬里蟹、金山鴨肉 · 點地標看介紹 · 客運站搭車回基隆',
    'en-US': 'WASD / arrows to move · click a sea-view bench, the Queen’s Head seats, the breakwater or the cape pavilion to focus · walk up to the shops for Wanli crab and Jinshan duck · click landmarks for info · the bus stop takes you back',
  },
  hintTouch: {
    'zh-TW': '點長椅、石椅、堤防或涼亭坐下專注 · 走到店前買東西 · 點地標看介紹 · 客運站',
    'en-US': 'Tap a bench, seat, the breakwater or the pavilion to focus · visit the shops · tap landmarks · bus stop',
  },
};
