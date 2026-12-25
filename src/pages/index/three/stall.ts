// 立體實景共用的小攤車：木頭推車、條紋棚子、招牌、一排吃的、兩盞燈籠，後面站一個老闆。原本沒畫店面的地圖用這個賣東西。
// 用法：const carts = stalls(kit, [{ shop: 0, x, y, z, ry, name: '竹筒飯', awning: '#4f8a3c', goods: ['#7ab86a', '#c9a86a'] }])；
// carts.shops 放進 Built.shops，update 裡叫 carts.update(t)。ry 是攤子正面（客人站的那邊）朝哪，0 朝 +z。
import { MeshLambertMaterial } from 'three';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import type { Kit, ShopSpot } from './engine';
import { Geo } from './geo';
import type { Path } from './path';
import { makePerson } from './people';
import { cutout, paint, woodTexture } from './textures';

export interface StallDef {
  // city.shops 的編號
  shop: number;
  x: number; y: number; z: number; ry: number;
  // 招牌上的字（最多五個字）
  name: string;
  awning: string;
  // 檯面上吃的顏色，一個顏色一盤
  goods: readonly string[];
  // bowl 碗、tube 竹筒、cup 杯子（預設 bowl）
  ware?: 'bowl' | 'tube' | 'cup';
  // 老闆的髮型、衣服、配件（lookColors）
  keeper?: readonly [hair: number, shirt: number, body: number, acc: number];
}
// 路上已經畫好的店：s 是沿路幾公尺、side 店在左（-1）還是右（1）；小牌子掛在離路中間 out 公尺、離地 up 公尺
export function doorAt(path: Path, shop: number, s: number, side: -1 | 1, o: { stand?: number; r?: number; out?: number; up?: number } = {}): ShopSpot {
  const q = path.toWorld(s, side * (o.stand ?? 1.2));
  return { shop, x: q.x, z: q.z, r: o.r ?? 2, badge: { ...path.toWorld(s, side * (o.out ?? 2)), y: path.heightAt(s) + (o.up ?? 2.4) } };
}
// 路邊的攤車：正面朝著路中間
export function beside(path: Path, s: number, lat: number, y?: number): Pick<StallDef, 'x' | 'y' | 'z' | 'ry'> {
  const q = path.toWorld(s, lat);
  const f = path.frameAt(s);
  const k = lat > 0 ? -1 : 1;
  return { x: q.x, y: y ?? path.groundAt(q.x, q.z) + 0.03, z: q.z, ry: Math.atan2(-f.tz * k, f.tx * k) };
}
const CREAM = '#fff4dc';
const DARK = '#5a3c28';
const ROW = 40;

export function stalls(kit: Kit, defs: readonly StallDef[]): { shops: ShopSpot[]; update: (t: number) => void } {
  const { add, keep, building, lambert, scene, solid, lampsAt } = kit;
  const wood = new Geo(1.2);
  const tint = new Geo();
  const lamp = new Geo();
  const sign = new Geo();
  const board = cutout(paint(192, ROW * defs.length, (c) => {
    defs.forEach((d, i) => {
      c.fillStyle = '#4a2f1e';
      c.fillRect(0, i * ROW, 192, ROW);
      c.fillStyle = '#f6e3b4';
      c.fillRect(3, i * ROW + 3, 186, ROW - 6);
      c.fillStyle = '#5a2c1a';
      c.font = '900 25px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(d.name, 96, i * ROW + ROW / 2 + 1, 176);
    });
  }, 5));
  const all = [wood, tint, lamp, sign];
  const keepers = defs.map((d, n) => {
    const put = (x = 0, y = 0, z = 0, turn = 0, rz = 0) => {
      const [s, c] = [Math.sin(d.ry), Math.cos(d.ry)];
      const p = { x: d.x + x * c + z * s, y: d.y + y, z: d.z - x * s + z * c };
      for (const g of all) g.at(p.x, p.y, p.z, d.ry + turn, 0, rz);
      return p;
    };
    put();
    // 推車：木板的箱子、檯面、兩根把手
    wood.box(0, 0.58, 0, 1.9, 0.52, 0.74, { color: '#b07a4c', ao: 0.8, along: true });
    for (const x of [-0.62, 0, 0.62]) wood.box(x, 0.58, 0.375, 0.05, 0.5, 0.03, { color: '#8a5a38' });
    wood.box(0, 0.88, 0.02, 2.06, 0.08, 0.92, { color: '#c99a68', top: '#d8ab78', along: true });
    for (const z of [-0.26, 0.26]) wood.box(1.24, 0.72, z, 0.5, 0.05, 0.05, { color: DARK });
    for (const [x, z] of [[-0.92, -0.38], [0.92, -0.38], [-0.92, 0.38], [0.92, 0.38]] as const) wood.box(x, 1.5, z, 0.07, 1.2, 0.07, { color: DARK });
    wood.box(0.8, 0.17, 0, 0.09, 0.34, 0.5, { color: DARK, ao: 0.7 });
    // 條紋棚子：從後面斜到前面，前緣垂一小截
    const N = 9;
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [-1.12 + (i / N) * 2.24, -1.12 + ((i + 1) / N) * 2.24];
      const color = i % 2 ? CREAM : d.awning;
      const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
      tint.quad([[a, 2.02, 0.78], [b, 2.02, 0.78], [b, 2.3, -0.5], [a, 2.3, -0.5]], uv, [color], [0.96, 0.96, 1, 1]);
      tint.quad([[a, 2.26, -0.5], [b, 2.26, -0.5], [b, 1.98, 0.78], [a, 1.98, 0.78]], uv, [color], [0.62]);
      tint.quad([[a, 1.86, 0.79], [b, 1.86, 0.79], [b, 2.02, 0.78], [a, 2.02, 0.78]], uv, [color], [0.92]);
      tint.quad([[b, 1.86, 0.775], [a, 1.86, 0.775], [a, 2.02, 0.77], [b, 2.02, 0.77]], uv, [color], [0.6]);
    }
    for (const x of [-1.12, 1.12]) tint.quad([[x, 1.98, 0.78], [x, 2.26, -0.5], [x, 2.3, -0.5], [x, 2.02, 0.78]], [[0, 0], [1, 0], [1, 1], [0, 1]], [d.awning], [0.8]);
    // 招牌：掛在檯面前面
    const [v0, v1] = [1 - (n + 1) / defs.length, 1 - n / defs.length];
    sign.quad([[-0.74, 0.43, 0.402], [0.74, 0.43, 0.402], [0.74, 0.74, 0.402], [-0.74, 0.74, 0.402]], [[0, v0], [1, v0], [1, v1], [0, v1]], ['#ffffff'], [1]);
    // 吃的：前排一盤一盤，後排蒸籠或罐子
    const M = Math.max(5, d.goods.length);
    for (let i = 0; i < M; i += 1) {
      const x = -0.76 + (i / (M - 1)) * 1.3;
      const color = d.goods[i % d.goods.length]!;
      if (d.ware === 'tube') {
        for (const k of [0, 1, 2]) tint.cyl(x + (k - 1) * 0.075, 0.92, 0.27 + (k % 2) * 0.05, 0.036, 0.036, 0.3, 8, i % 2 ? '#6f9e4a' : '#86b35c', 0.85, '#fbf6ea');
      } else if (d.ware === 'cup') {
        for (const k of [0, 1]) { tint.cyl(x + (k - 0.5) * 0.12, 0.92, 0.26 + k * 0.05, 0.04, 0.052, 0.12, 10, CREAM, 0.9); tint.cyl(x + (k - 0.5) * 0.12, 1.03, 0.26 + k * 0.05, 0.047, 0.047, 0.012, 10, color, 1, color); }
      } else {
        tint.cyl(x, 0.92, 0.28, 0.07, 0.11, 0.07, 12, CREAM, 0.85);
        tint.cyl(x, 0.975, 0.28, 0.1, 0.06, 0.05, 12, color, 0.95, color);
      }
    }
    for (const x of [-0.6, -0.26]) { tint.cyl(x, 0.92, -0.12, 0.15, 0.15, 0.2, 14, '#d8ac72', 0.8, '#ecd0a0'); tint.cyl(x, 0.98, -0.12, 0.153, 0.153, 0.03, 14, '#a87a48'); }
    // 銅壺、錢盒
    tint.cyl(0.42, 0.92, -0.12, 0.12, 0.13, 0.16, 12, '#c98a4a', 0.75, '#e0a868');
    tint.cyl(0.42, 1.08, -0.12, 0.1, 0.03, 0.06, 12, '#e0a868', 1, '#8a5a30');
    wood.box(0.78, 0.98, 0.12, 0.24, 0.13, 0.18, { color: '#8a5a38', top: '#a87248' });
    // 燈籠
    for (const x of [-1, 1]) {
      lamp.cyl(x, 1.58, 0.72, 0.09, 0.09, 0.2, 10, '#ffffff', 1, '#ffffff');
      tint.cyl(x, 1.78, 0.72, 0.065, 0.05, 0.04, 10, DARK);
      tint.cyl(x, 1.54, 0.72, 0.05, 0.065, 0.04, 10, DARK);
      tint.box(x, 1.87, 0.72, 0.015, 0.12, 0.015, { color: DARK });
    }
    const glow = put(0, 1.6, 0.8);
    lampsAt.push({ ...glow, r: 0.9 });
    // 輪子
    for (const z of [-0.42, 0.42]) {
      const w = put(-0.52, 0.32, z, -Math.PI / 2, Math.PI / 2);
      void w;
      tint.cyl(0, -0.035, 0, 0.32, 0.32, 0.07, 18, '#6a4630', 0.9, '#a5754a');
      tint.cyl(0, -0.05, 0, 0.07, 0.07, 0.1, 10, '#d8b070', 1, '#e8c890');
    }
    for (const x of [-0.6, 0, 0.6]) solid.push({ ...put(x, 0, 0), r: 0.72 });
    const [hair, shirt, body, acc] = d.keeper ?? [n % 5, (n * 2 + 1) % 7, n % 2, n % 2 ? 4 : 2];
    const person = makePerson(lookColors(hair, shirt, { body, acc }), 31 + n * 3.7);
    keep(person);
    scene.add(person.group);
    return { person, at: put(0.1, 0, -0.78), heading: Math.PI - d.ry };
  });
  add(wood.build(), building(woodTexture()));
  add(tint.build(), building(null));
  add(lamp.build(), kit.lampMat, false, false);
  add(sign.build(), sign.empty ? keep(new MeshLambertMaterial()) : lambert(board, { alphaTest: 0.5, emissive: '#3a2a1c' }), false);
  let last = 0;
  return {
    shops: defs.map((d) => ({ shop: d.shop, x: d.x + Math.sin(d.ry) * 1.1, z: d.z + Math.cos(d.ry) * 1.1, r: 2.8, up: 2.75, badge: { x: d.x, z: d.z } })),
    update(t) {
      const dt = last ? Math.min(0.05, t - last) : 0;
      last = t;
      for (const k of keepers) k.person.update(k.at.x, k.at.y, k.at.z, k.heading, false, 0, t, dt);
    },
  };
}
