// 雲頂試煉塔的關卡：五層，每層過關才能搭電梯去下一層。過關紀錄在 PlayerPrefs.tower（登入會雲端同步），過一次就不用重來。
// 1F 領挑戰者證 → 2F 在石像前專注 TOWER_GOLEM_MIN 分鐘 → 3F 走出迷霧迷宮 → 4F 今天的每日任務全部做完 → 5F 塔裡累計專注 TOWER_SUMMIT_MIN 分鐘登頂。
import type { Text2 } from './pixel/city';

export const TOWER_TRIALS = ['card', 'golem', 'maze', 'arena', 'summit'] as const;
export type TowerTrial = (typeof TOWER_TRIALS)[number];
export interface TowerProgress {
  passed: TowerTrial[];
  // 在 2F 坐著專注的分鐘數
  golemMin: number;
}
export const TOWER_GOLEM_MIN = 25;
export const TOWER_SUMMIT_MIN = 180;
// 2F 的座位：試煉塔 12 個座位裡的第幾個開始（到最後）
export const TOWER_GOLEM_SEAT = 8;

export function cleanTower(v: unknown): TowerProgress {
  const p = v as Partial<TowerProgress> | null | undefined;
  const passed = Array.isArray(p?.passed) ? TOWER_TRIALS.filter((id) => p.passed!.includes(id)) : [];
  const golemMin = Number.isInteger(p?.golemMin) && (p?.golemMin as number) >= 0 ? Math.min(p?.golemMin as number, 100_000) : 0;
  return { passed, golemMin };
}
export function mergeTower(a: unknown, b: unknown): TowerProgress {
  const x = cleanTower(a);
  const y = cleanTower(b);
  return { passed: TOWER_TRIALS.filter((id) => x.passed.includes(id) || y.passed.includes(id)), golemMin: Math.max(x.golemMin, y.golemMin) };
}

// 每一關的名字、要做什麼、過關時說的話
export const TRIAL_TEXT: Record<TowerTrial, { name: Text2; todo: Text2; done: Text2 }> = {
  card: {
    name: { 'zh-TW': '報名大廳', 'en-US': 'Registration Hall' },
    todo: { 'zh-TW': '到東邊的報名處領挑戰者證', 'en-US': 'Get a challenger card at the east counter' },
    done: { 'zh-TW': '🎫 領到挑戰者證！搭電梯去 2F 吧', 'en-US': '🎫 Challenger card issued! Take the lift to 2F' },
  },
  golem: {
    name: { 'zh-TW': '石像試煉', 'en-US': 'Trial of the Golem' },
    todo: { 'zh-TW': '坐在石像前專注，累計 25 分鐘', 'en-US': 'Focus before the golem, 25 min in total' },
    done: { 'zh-TW': '🗿 石像認可了你的專注，讓開了路！', 'en-US': '🗿 The golem honours your focus and steps aside!' },
  },
  maze: {
    name: { 'zh-TW': '迷霧迴廊', 'en-US': 'Corridor of Mist' },
    todo: { 'zh-TW': '穿過迷霧，找到東北角發光的出口', 'en-US': 'Cross the mist to the glowing exit in the north-east' },
    done: { 'zh-TW': '🌫️ 走出迷霧了！4F 的門開了', 'en-US': '🌫️ You made it through the mist! 4F is open' },
  },
  arena: {
    name: { 'zh-TW': '天穹擂台', 'en-US': 'Sky-Vault Arena' },
    todo: { 'zh-TW': '完成今天 3 個每日任務，再來這層', 'en-US': 'Finish all 3 daily quests today, then come here' },
    done: { 'zh-TW': '⚔️ 守門人向你行禮，頂樓的樓梯開了！', 'en-US': '⚔️ The gatekeeper bows — the way to the roof is open!' },
  },
  summit: {
    name: { 'zh-TW': '雲海之巔', 'en-US': 'Summit of Clouds' },
    todo: { 'zh-TW': '在塔裡累計專注 3 小時', 'en-US': 'Focus 3 hours in the tower in total' },
    done: { 'zh-TW': '🏔️ 登頂！你的名字刻上了登頂碑', 'en-US': '🏔️ Summit reached! Your name is on the stele' },
  },
};

// ── 3F 的迷宮：每天換一張，同一天每個人都一樣 ──
// 格子 cols × rows，走道寬 2 格、牆厚 1 格；wall[y][x] 是牆
export const MAZE = { x0: 9.5, y0: 75.5, cols: 12, rows: 7 } as const;
export const MAZE_W = MAZE.cols * 3 + 1;
export const MAZE_H = MAZE.rows * 3 + 1;
export const mazeCell = (i: number, j: number): { x: number; y: number } => ({ x: MAZE.x0 + 2 + i * 3, y: MAZE.y0 + 2 + j * 3 });

export function mazeDay(now = new Date()): number {
  return Math.floor((now.getTime() + 8 * 3600_000) / 86_400_000);
}
export function buildMaze(day: number): boolean[][] {
  let s = (day * 2654435761) >>> 0 || 1;
  const rand = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const wall = Array.from({ length: MAZE_H }, () => Array.from({ length: MAZE_W }, () => true));
  const open = (x: number, y: number) => {
    const row = wall[y];
    if (row) row[x] = false;
  };
  const carve = (i: number, j: number) => {
    for (const dy of [1, 2]) for (const dx of [1, 2]) open(i * 3 + dx, j * 3 + dy);
  };
  const seen = new Set<number>([(MAZE.rows - 1) * MAZE.cols]);
  const stack: [number, number][] = [[0, MAZE.rows - 1]];
  carve(0, MAZE.rows - 1);
  while (stack.length) {
    const [i, j] = stack[stack.length - 1]!;
    const next = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dy]) => i + dx >= 0 && i + dx < MAZE.cols && j + dy >= 0 && j + dy < MAZE.rows && !seen.has((j + dy) * MAZE.cols + i + dx));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const [dx, dy] = next[Math.floor(rand() * next.length)]!;
    // 打通中間那道牆
    for (const k of [1, 2]) {
      if (dx) open((dx > 0 ? i + 1 : i) * 3, j * 3 + k);
      else open(i * 3 + k, (dy > 0 ? j + 1 : j) * 3);
    }
    carve(i + dx, j + dy);
    seen.add((j + dy) * MAZE.cols + i + dx);
    stack.push([i + dx, j + dy]);
  }
  return wall;
}
