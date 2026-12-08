// 全服排行（後端 GET /api/v1/leaderboard）：伺服器自己記的專注時間，只算登入後坐在座位上專注的分鐘。
// 後端還沒部署（404）時是 'soon'，畫面顯示「即將開放」。同一個期間 60 秒內不重抓。
import { ref } from 'vue';
import { accountRequest } from 'src/composables/useAccount';
import type { Look } from 'src/composables/usePlayerPrefs';

export type LeaderPeriod = 'week' | 'day';
export interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  look: Look;
  minutes: number;
}
export interface LeaderData {
  top: LeaderRow[];
  me: LeaderRow | null;
  meHidden: boolean;
}
export type LeaderState = { status: 'loading' } | { status: 'soon' } | { status: 'error' } | { status: 'ok'; data: LeaderData };

const int = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);

function parseRow(raw: unknown): LeaderRow | null {
  const r = raw as { rank?: unknown; userId?: unknown; name?: unknown; look?: Record<string, unknown> | null; minutes?: unknown } | null;
  if (!r || typeof r.name !== 'string' || typeof r.userId !== 'string') return null;
  const look = r.look ?? {};
  return { rank: int(r.rank), userId: r.userId, name: r.name, look: { hair: int(look.hair), shirt: int(look.shirt), body: look.body === 1 ? 1 : 0, acc: int(look.acc) }, minutes: int(r.minutes) };
}

const states = ref<Record<LeaderPeriod, LeaderState>>({ week: { status: 'loading' }, day: { status: 'loading' } });
const fetchedAt: Record<LeaderPeriod, number> = { week: 0, day: 0 };

export function useLeaderboard() {
  async function load(period: LeaderPeriod, force = false): Promise<void> {
    if (!force && Date.now() - fetchedAt[period] < 60_000 && states.value[period].status === 'ok') return;
    if (states.value[period].status !== 'ok') states.value = { ...states.value, [period]: { status: 'loading' } };
    try {
      const res = await accountRequest(`/api/v1/leaderboard?period=${period}`);
      if (res.status === 404) {
        states.value = { ...states.value, [period]: { status: 'soon' } };
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { top?: unknown[]; me?: unknown; meHidden?: unknown };
      const top = (Array.isArray(body.top) ? body.top : []).map(parseRow).filter((r): r is LeaderRow => r !== null);
      states.value = { ...states.value, [period]: { status: 'ok', data: { top, me: parseRow(body.me), meHidden: body.meHidden === true } } };
      fetchedAt[period] = Date.now();
    } catch {
      if (states.value[period].status !== 'ok') states.value = { ...states.value, [period]: { status: 'error' } };
    }
  }
  return { states, load };
}
