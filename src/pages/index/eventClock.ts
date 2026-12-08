// 活動（聖誕、農曆新年）用的「現在時間」。開發環境可以在 localStorage 設 focus_island_debug_now（ISO 時間字串）
// 假裝是別的日子來看活動畫面；正式站一律用真的時間。
const DEBUG_KEY = 'focus_island_debug_now';

export function eventNow(): Date {
  if (import.meta.env.DEV) {
    try {
      const raw = localStorage.getItem(DEBUG_KEY);
      const d = raw ? new Date(raw) : null;
      if (d && Number.isFinite(d.getTime())) return d;
    } catch {
      // ignore
    }
  }
  return new Date();
}
