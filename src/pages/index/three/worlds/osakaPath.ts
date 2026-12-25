// 大阪道頓堀：戎橋上（正前方是大型電子看板）→ 橋頭右邊的樓梯下到河岸木棧道 → 樓梯回到街上 → 大招牌街 → 新世界的拱門、炸串店，盡頭是通天閣。
// x 往東、z 往南。運河在 z 0～13（跟 2D 一樣橫著流），街道在北岸；木棧道比街道低 2.2 公尺，水面再低 0.8 公尺。
import { makePath, smooth } from '../path';

export const CANAL = { n: 0, s: 13, y: -3 } as const;
// 木棧道的高度、北岸和南岸靠房子的那條線、路中間
export const DECK = { y: -2.2, wall: -6.2, south: 18.6, mid: -3.4 } as const;
export const BRIDGE = { half: 3.1, z0: 13.6, z1: -0.6, rise: 0.9 } as const;
// 回街上的樓梯巷：中心、半寬
export const LANE = { x: 31, half: 2.6 } as const;
// 大招牌街：中心線、半寬（路面）、東邊的盡頭（新世界的拱門）
export const STREET = { z: -15, half: 4.2, x1: 68.4 } as const;
// 新世界：半寬、炸串店的桌子
export const SHINSEKAI = { half: 5.6, x1: 90, tableX: 77.2, tableLat: 3.15 } as const;
export const TOWER = { x: 132, h: 31 } as const;
// 樓梯一階多深（跟引擎的腳步一樣）、一座幾階
export const TREAD = 0.42;
const STEPS = 12;
export const bridgeY = (z: number) => (z < BRIDGE.z0 && z > BRIDGE.z1 ? BRIDGE.rise * Math.sin(((z - BRIDGE.z1) / (BRIDGE.z0 - BRIDGE.z1)) * Math.PI) : 0);

const profile: [number, number][] = [[0, 0], [400, 0]];
let marks = { down: 999, deck: 999, up: 999, street: 999, gate: 999 };
export const PATH = makePath({
  points: [
    [0, 13.4], [0, 10], [0, 6.5], [0, 3], [0.2, 0.2], [1.2, -2.2], [3.2, -3.3], [5.6, DECK.mid], [9, DECK.mid], [14, DECK.mid], [20, DECK.mid], [24.4, DECK.mid], [27, DECK.mid], [29.3, -4], [30.6, -5.2], [LANE.x, -7], [LANE.x, -9.2], [LANE.x, -11.2],
    [31.6, -13.2], [33.2, -14.6], [35.6, STREET.z], [40, STREET.z], [48, STREET.z], [56, STREET.z], [64, STREET.z], [72, STREET.z], [78, STREET.z], [83, STREET.z],
  ],
  profile,
  // 橋 2.4 → 樓梯 1.85 → 木棧道 2.2 → 樓梯 1.85 → 大街 3 → 新世界 2.4（兩邊有桌子）
  halfWidth: (s) => {
    const { down, deck, up, street, gate } = marks;
    const k = (a: number, b: number) => smooth(a, b, s);
    return 2.4 - 0.55 * k(down - 7, down - 2) + 0.35 * k(deck, deck + 2.5) - 0.35 * k(up - 6.5, up - 2.5) + 1.15 * k(street, street + 5) - 0.6 * k(gate - 1, gate + 3);
  },
  // 河上、房子那邊都當平地：站在水邊轉頭看的時候鏡頭不會掉下去；遠一點才回到街道的高度
  slope: ({ base, d }) => -0.1 + (base + 0.1) * (1 - smooth(7, 13, d)),
});
export const { LENGTH, heightAt, frameAt, toWorld, nearest, halfWidth, groundAt } = PATH;
{
  const first = (ok: (x: number, z: number) => boolean, from = 0) => { for (let s = from; s < LENGTH; s += 0.05) { const f = frameAt(s); if (ok(f.x, f.z)) return s; } return LENGTH; };
  const snap = (s: number) => Math.ceil(s / TREAD) * TREAD;
  const down = snap(first((x) => x > 3.3));
  const deck = down + STEPS * TREAD;
  const up = snap(first((x, z) => x > 20 && z < -6.05));
  const street = up + STEPS * TREAD;
  marks = { down, deck, up, street, gate: first((x) => x > STREET.x1) };
  const list: [number, number][] = [];
  for (let s = 0; s < down - 0.3; s += 0.25) list.push([s, bridgeY(frameAt(s).z)]);
  list.push([down, 0], [deck, DECK.y], [up, DECK.y], [street, 0], [400, 0]);
  profile.splice(0, profile.length, ...list);
}
export const MARKS = marks;
// 腳踩的高度：樓梯一階一階，其他的地方照路面
export const stepY = (s: number) => {
  const { down, deck, up, street } = marks;
  const on = (s > down && s < deck) || (s > up && s < street);
  return (on ? heightAt(Math.floor(s / TREAD + 1e-4) * TREAD + TREAD / 2) : heightAt(s)) + 0.02;
};
