// 每日任務＋連續天數：每天 3 個任務（第一個固定、另外兩個照日期輪），做到就發專注幣；連續天數滿 3／7／14／30 天各發一次。
// 全部在前端算（跟專注幣、護照一樣），進度存在 PlayerPrefs.quest（雲端同步）。在 MainLayout 呼叫一次就會開始看。

import { computed, ref, watch } from 'vue';
import { Notify } from 'quasar';
import { usePlayerPrefs, type QuestDay } from 'src/composables/usePlayerPrefs';
import { useLocale } from 'src/composables/useLocale';
import { usePomodoroStore } from 'src/stores/pomodoro';

export type QuestId = 'session1' | 'sessions3' | 'min60' | 'min90' | 'away25' | 'places2';

// goal：要做到的數字；reward：專注幣
export const QUEST_DEFS: Record<QuestId, { goal: number; reward: number }> = {
  session1: { goal: 1, reward: 15 },
  sessions3: { goal: 3, reward: 30 },
  min60: { goal: 60, reward: 25 },
  min90: { goal: 90, reward: 35 },
  away25: { goal: 25, reward: 30 },
  places2: { goal: 2, reward: 25 },
};
// 3 個都做完再加
export const QUEST_BONUS = 30;
export const BONUS_ID = 'bonus';
// 「去兩個地方」每個地方至少要專注幾分鐘才算
export const PLACE_MIN = 10;
// 不算「出門」的地方：主地圖（圖書館一帶）和自己的家
const NOT_AWAY = new Set(['library', 'home']);

export const STREAK_MILESTONES = [
  { days: 3, coins: 30 },
  { days: 7, coins: 80 },
  { days: 14, coins: 150 },
  { days: 30, coins: 300 },
] as const;

// 伺服器核對後退回的任務（那天伺服器記到的專注不夠）：同一天不再自動發，免得一直來回
const DENIED_KEY = 'focus_island_quest_denied_v1';
function readDenied(): { day: string; ids: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(DENIED_KEY) ?? 'null') as { day?: unknown; ids?: unknown } | null;
    if (v && typeof v.day === 'string' && Array.isArray(v.ids)) return { day: v.day, ids: v.ids.filter((x): x is string => typeof x === 'string') };
  } catch {
    // 讀不到就當沒有
  }
  return { day: '', ids: [] };
}
export function markQuestsDenied(day: string, ids: string[]): void {
  if (!ids.length) return;
  const prev = readDenied();
  const merged = prev.day === day ? [...new Set([...prev.ids, ...ids])] : ids;
  try {
    localStorage.setItem(DENIED_KEY, JSON.stringify({ day, ids: merged }));
  } catch {
    // 無痕模式：記不住就算了
  }
}
function isDenied(day: string, id: string): boolean {
  const d = readDenied();
  return d.day === day && d.ids.includes(id);
}

function hashDay(day: string): number {
  let h = 7;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// 那天的 3 個任務（同一天每台裝置、每個人都一樣）
export function questsFor(day: string): QuestId[] {
  const h = hashDay(day);
  const second: QuestId[] = ['sessions3', 'min60', 'min90'];
  const third: QuestId[] = ['away25', 'places2'];
  return ['session1', second[h % 3]!, third[(h >>> 4) % 2]!];
}

function dateKey(d: Date): string {
  return d.toLocaleDateString('sv-SE');
}

// 這段連續是從哪天開始的（今天還沒專注的話，連續停在昨天）
function streakStart(streak: number, todayHasFocus: boolean): string {
  const d = new Date();
  d.setDate(d.getDate() - (todayHasFocus ? 0 : 1) - (streak - 1));
  return dateKey(d);
}

// 這次開頁面以來任務、連續天數發了多少幣（結算卡要分開寫）
const rewardCoins = ref(0);
let started = false;

export function useDailyQuests() {
  const prefs = usePlayerPrefs();
  const store = usePomodoroStore();
  const { t } = useLocale();

  // 今天的任務紀錄（換日了就當作空的）
  const today = computed<QuestDay>(() => {
    const q = prefs.value.quest;
    return q.day === store.todayKey ? q : { day: store.todayKey, places: {}, done: [] };
  });

  const awayMinutes = computed(() => Object.entries(today.value.places).reduce((sum, [id, m]) => sum + (NOT_AWAY.has(id) ? 0 : m), 0));
  const placesCount = computed(() => Object.values(today.value.places).filter((m) => m >= PLACE_MIN).length);

  function progressOf(id: QuestId): number {
    switch (id) {
      case 'session1':
      case 'sessions3':
        return store.todayCompletedSessions;
      case 'min60':
      case 'min90':
        return store.todayFocusedMinutes;
      case 'away25':
        return awayMinutes.value;
      case 'places2':
        return placesCount.value;
    }
  }

  const quests = computed(() =>
    questsFor(store.todayKey).map((id) => {
      const def = QUEST_DEFS[id];
      const value = Math.min(def.goal, progressOf(id));
      return { id, goal: def.goal, reward: def.reward, value, done: today.value.done.includes(id) || value >= def.goal };
    }),
  );
  const doneCount = computed(() => quests.value.filter((q) => q.done).length);
  const bonusDone = computed(() => today.value.done.includes(BONUS_ID));
  const streak = computed(() => store.currentStreak);
  const todayHasFocus = computed(() => store.todayFocusedSeconds > 0);
  // 下一個連續天數獎勵
  const nextMilestone = computed(() => STREAK_MILESTONES.find((m) => m.days > streak.value) ?? null);

  // 專注的分鐘記在哪張地圖（IndexPage 每多專注一分鐘呼叫）
  function recordMinutes(loc: string, delta: number): void {
    if (!/^[a-z0-9]{1,20}$/.test(loc) || delta <= 0) return;
    const q = today.value;
    prefs.value.quest = { ...q, places: { ...q.places, [loc]: (q.places[loc] ?? 0) + delta } };
  }

  function grant(coins: number, message: string): void {
    prefs.value.coins += coins;
    rewardCoins.value += coins;
    Notify.create({ message, color: 'amber-9', position: 'top', timeout: 4000 });
  }

  // 做到的任務發幣（每個只發一次）
  function settleQuests(): void {
    if (!store.progressInitialized) return;
    const q = today.value;
    const done = [...q.done];
    for (const quest of quests.value) {
      if (quest.value < quest.goal || done.includes(quest.id) || isDenied(q.day, quest.id)) continue;
      done.push(quest.id);
      grant(quest.reward, t.value.quests.doneToast(t.value.quests.names[quest.id]?.(quest.goal) ?? '', quest.reward));
    }
    if (!done.includes(BONUS_ID) && !isDenied(q.day, BONUS_ID) && quests.value.every((x) => done.includes(x.id))) {
      done.push(BONUS_ID);
      grant(QUEST_BONUS, t.value.quests.bonusToast(QUEST_BONUS));
    }
    if (done.length !== q.done.length || q.day !== prefs.value.quest.day) prefs.value.quest = { ...q, done };
  }

  // 連續天數到了 3／7／14／30 天：同一段連續每個門檻發一次
  function settleStreak(): void {
    if (!store.progressInitialized || streak.value <= 0) return;
    const start = streakStart(streak.value, todayHasFocus.value);
    const paid = new Set(prefs.value.streakPaid);
    const fresh = STREAK_MILESTONES.filter((m) => streak.value >= m.days && !paid.has(`${start}:${m.days}`));
    if (!fresh.length) return;
    prefs.value.streakPaid = [...prefs.value.streakPaid, ...fresh.map((m) => `${start}:${m.days}`)].slice(-40);
    for (const m of fresh) grant(m.coins, t.value.quests.streakToast(m.days, m.coins));
  }

  if (!started) {
    started = true;
    watch(
      () => [store.progressInitialized, store.todayKey, store.todayCompletedSessions, store.todayFocusedMinutes, awayMinutes.value, placesCount.value],
      () => settleQuests(),
      { immediate: true },
    );
    watch(
      () => [store.progressInitialized, streak.value],
      (value, old) => {
        const now = value[1] as number;
        const before = old?.[1];
        // 今天第一次專注把連續天數往上推：提示一下（載入紀錄時不跳）
        if (store.isRunning && typeof before === 'number' && now === before + 1 && now >= 2) {
          Notify.create({ message: t.value.quests.streakUp(now), color: 'deep-orange-8', position: 'top', timeout: 3500 });
        }
        settleStreak();
      },
      { immediate: true },
    );
  }

  return { quests, doneCount, bonusDone, streak, todayHasFocus, nextMilestone, recordMinutes, rewardCoins, awayMinutes, placesCount };
}
