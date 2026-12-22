<template>
  <!-- 旅行護照（地圖左上角打開）：每張地圖一個章，分區排；去過的蓋紅色印章、寫專注了多久，沒去過的灰色 -->
  <div class="pixel-panel absolute inset-x-2 bottom-2 top-2 z-30 !flex flex-col overflow-hidden p-3 sm:left-1/2 sm:right-auto sm:w-[28rem] sm:-translate-x-1/2">
    <div class="!flex !flex-nowrap items-center justify-between gap-2">
      <p class="!mb-0 text-sm font-black">🛂 {{ t.passport.title }}</p>
      <!-- 傳送門：只有帳號有 perks.teleport 才有（維護者測試用） -->
      <button v-if="canTeleport" type="button" class="pixel-btn ml-auto h-8 whitespace-nowrap px-2.5 text-xs" @click="emit('teleport')">🧭 {{ t.teleport.button }}</button>
      <button type="button" class="text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="emit('close')">
        <q-icon name="close" size="18px" />
      </button>
    </div>
    <div class="mt-2">
      <div class="!flex !flex-nowrap items-baseline justify-between gap-2">
        <p class="!mb-0 text-xs font-black">{{ t.passport.progress(collected, places.length) }}</p>
        <p v-if="totalMinutes > 0" class="!mb-0 text-[11px] text-[color:var(--px-muted)]">{{ t.passport.minutes(totalMinutes) }}</p>
      </div>
      <div class="pixel-field mt-1 h-3 overflow-hidden p-0">
        <div class="h-full bg-amber-400" :style="{ width: `${Math.round((collected / Math.max(1, places.length)) * 100)}%` }" />
      </div>
      <p class="!mb-0 mt-1.5 text-[11px] leading-snug text-[color:var(--px-muted)]">{{ t.passport.hint }}</p>
      <p class="!mb-0 mt-1 text-[11px] leading-snug text-[color:var(--px-muted)]">{{ t.passport.tierHint }}</p>
    </div>

    <div class="mt-2 min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
      <!-- 活動限定章：活動期間或拿過才出現 -->
      <section v-if="events.length">
        <p class="!mb-1 text-[11px] font-black tracking-wide">{{ t.passport.eventRegion }}</p>
        <p v-if="xmasNow" class="!mb-1.5 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.passport.xmasHint(XMAS_STAMP_MIN) }}</p>
        <p v-if="lunarNow" class="!mb-1.5 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.passport.lunarHint(LUNAR_STAMP_MIN) }}</p>
        <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          <div v-for="ev in events" :key="ev.id" class="pixel-field !flex min-w-0 flex-col items-center px-1 pb-1.5 pt-2 text-center" :class="{ 'opacity-60': !ev.got }">
            <span class="!flex h-11 w-11 items-center justify-center rounded-full text-2xl" :class="ev.got ? `stamp-ink stamp-${ev.kind}` : 'stamp-empty'">{{ ev.kind === 'lunar' ? '🧧' : '🎄' }}</span>
            <span class="mt-1 block w-full truncate text-[11px] font-bold leading-tight">{{ ev.kind === 'lunar' ? t.passport.lunarName(ev.year) : t.passport.xmasName(ev.year) }}</span>
            <span class="block w-full truncate text-[10px] leading-tight text-[color:var(--px-muted)]">{{ ev.got ? t.passport.gotOn(formatDate(ev.at)) : t.passport.xmasProgress(ev.min, ev.goal) }}</span>
          </div>
        </div>
      </section>
      <section v-for="group in groups" :key="group.region">
        <div class="!mb-1.5 !flex !flex-nowrap items-baseline justify-between gap-2">
          <p class="!mb-0 shrink-0 text-[11px] font-black tracking-wide">
            {{ group.title }} <span class="font-normal text-[color:var(--px-muted)]">{{ group.done }} / {{ group.places.length }}</span>
          </p>
          <p v-if="group.souvenir" class="!mb-0 min-w-0 truncate text-right text-[10px] font-bold" :class="group.complete ? 'text-[#2f8a4a] dark:!text-[#7ed99a]' : 'text-[color:var(--px-muted)]'">
            {{ group.complete ? t.passport.souvenirUnlocked(group.souvenir) : t.passport.souvenirLocked(group.silver, group.places.length) }}
          </p>
        </div>
        <p v-if="group.region === 'secret'" class="!mb-1.5 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.passport.secretHint }}</p>
        <!-- 試煉塔登頂：稱號 -->
        <p v-if="group.region === 'secret' && prefs.tower.passed.includes('summit')" class="pixel-field !mb-1.5 px-2.5 py-1.5 text-center text-[11px] font-black">🏔️ {{ locale === 'zh-TW' ? '稱號：雲頂登頂者' : 'Title: Cloudtop Summiteer' }}</p>
        <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          <div
            v-for="place in group.places"
            :key="place.id"
            class="pixel-field !flex min-w-0 flex-col items-center px-1 pb-1.5 pt-2 text-center"
            :class="{ 'opacity-45': !stamps[place.id] }"
            :title="stamps[place.id] ? t.passport.firstVisit(formatDate(stamps[place.id]!.at)) : t.passport.notYet"
          >
            <span
              class="!flex h-11 w-11 items-center justify-center rounded-full text-2xl"
              :class="stamps[place.id] ? ['stamp-ink', `stamp-t${stampTier(stamps[place.id]!.min)}`] : 'stamp-empty grayscale'"
            >{{ secretUnknown(place) ? '❓' : place.emoji }}</span>
            <span class="mt-1 block w-full truncate text-[11px] font-bold leading-tight">{{ secretUnknown(place) ? '？？？' : place.name }}</span>
            <span class="block w-full truncate text-[10px] leading-tight text-[color:var(--px-muted)]">{{ subLine(place.id) }}</span>
            <span v-if="stamps[place.id]" class="block w-full truncate text-[10px] font-bold leading-tight" :class="`tier-text-${stampTier(stamps[place.id]!.min)}`">{{ tierLine(stamps[place.id]!.min) }}</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { REGION_ORDER, REGION_SOUVENIR, isStampScene, type PassportPlace, minutesToNextTier, passportPlaces, regionSilver, regionTitle, stampCount, stampTier } from 'src/pages/index/passport';
import { GARDEN_ITEM_BY_ID } from 'src/pages/index/pixel/homeArt';
import { isEventStampId, isXmasSeason, XMAS_STAMP_MIN, xmasEventId } from 'src/pages/index/pixel/xmas';
import { LUNAR_STAMP_MIN, lunarEventId, lunarSeason } from 'src/pages/index/pixel/lunar';

defineProps<{ canTeleport?: boolean }>();
const emit = defineEmits<{ close: []; teleport: [] }>();
const { t, locale } = useLocale();
const prefs = usePlayerPrefs();

const stamps = computed(() => prefs.value.stamps);
const places = computed(() =>
  passportPlaces(
    { park: t.value.riverPark.title, beitou: t.value.beitou.title, miaokou: t.value.miaokou.title, shilin: t.value.shilin.title, zoo: t.value.zoo.title, f1Hub: t.value.f1Hub.title, f1: t.value.f1.title },
    locale.value,
  ),
);
const collected = computed(() => stampCount(stamps.value));
const totalMinutes = computed(() => Object.entries(stamps.value).reduce((sum, [id, s]) => sum + (isStampScene(id) ? s.min : 0), 0));
const groups = computed(() =>
  REGION_ORDER.map((region) => {
    const list = places.value.filter((p) => p.region === region);
    const silver = regionSilver(stamps.value, region);
    const souvenirId = REGION_SOUVENIR[region];
    const souvenir = souvenirId ? GARDEN_ITEM_BY_ID[souvenirId] : undefined;
    return {
      region,
      title: regionTitle(region, locale.value, t.value.passport.regionTaipei, t.value.passport.regionTaiwan, t.value.passport.regionSecret),
      places: list,
      done: list.filter((p) => stamps.value[p.id]).length,
      silver: silver.done,
      complete: silver.total > 0 && silver.done >= silver.total,
      souvenir: souvenir ? `${souvenir.emoji} ${souvenir.name[locale.value]}` : '',
    };
  }).filter((g) => g.places.length > 0),
);

// 活動章：拿過的（滿 25 分）＋今年活動期間還在集的
const xmasNow = isXmasSeason();
const lunarNow = lunarSeason() !== null;
const events = computed(() => {
  // 現在正在辦的活動（還沒開始集也先放一格空的）
  const live = [...(xmasNow ? [xmasEventId()] : []), ...(lunarNow ? [lunarEventId()] : [])];
  const goalOf = (id: string) => (id.startsWith('lunar') ? LUNAR_STAMP_MIN : XMAS_STAMP_MIN);
  return Object.entries(stamps.value)
    .filter(([id, s]) => isEventStampId(id) && (s.min >= goalOf(id) || live.includes(id)))
    .concat(live.filter((id) => !stamps.value[id]).map((id) => [id, { at: 0, last: 0, min: 0 }]))
    .map(([id, s]) => {
      const kind = id.startsWith('lunar') ? ('lunar' as const) : ('xmas' as const);
      return { id, kind, year: id.replace(/^\D+/, ''), goal: goalOf(id), got: s.min >= goalOf(id), min: s.min, at: s.at };
    })
    // 正在辦的排前面，其他照年份新到舊（同一年聖誕比較晚，排前面）
    .sort((a, b) => Number(live.includes(b.id)) - Number(live.includes(a.id)) || b.year.localeCompare(a.year) || (a.kind === 'lunar' ? 1 : -1));
});
const formatDate = (ms: number) => new Date(ms).toLocaleDateString(locale.value, { year: 'numeric', month: 'numeric', day: 'numeric' });
// 章的階級＋離下一階還差多少
function tierLine(min: number): string {
  const tier = stampTier(min);
  const next = minutesToNextTier(min);
  const name = t.value.passport.tierNames[tier] ?? '';
  return next === null ? `🌈 ${name}` : t.value.passport.nextTier(next, t.value.passport.tierShort[tier + 1] ?? '');
}
// 祕境：沒去過的不露出名字
const secretUnknown = (place: PassportPlace) => place.region === 'secret' && !stamps.value[place.id];
function subLine(id: string): string {
  const s = stamps.value[id];
  if (!s) return t.value.passport.notYet;
  return s.min > 0 ? t.value.passport.minutes(s.min) : t.value.passport.visited;
}
</script>

<style scoped>
/* 蓋好的章：印泥的圈、稍微歪一點；顏色照階級（銅、銀、金、彩虹） */
.stamp-ink {
  border: 2px solid #c0392b;
  box-shadow: inset 0 0 0 2px rgba(192, 57, 43, 0.25);
  transform: rotate(-8deg);
  background: rgba(192, 57, 43, 0.08);
}
.stamp-t0 {
  border-color: #b0763a;
  box-shadow: inset 0 0 0 2px rgba(176, 118, 58, 0.25);
  background: rgba(176, 118, 58, 0.1);
}
.stamp-t1 {
  border: 3px solid #9aa6b2;
  box-shadow: inset 0 0 0 2px rgba(220, 228, 236, 0.7);
  background: rgba(154, 166, 178, 0.16);
}
.stamp-t2 {
  border: 3px solid #e0a412;
  box-shadow: inset 0 0 0 2px rgba(255, 226, 120, 0.8), 0 0 6px rgba(240, 180, 20, 0.55);
  background: rgba(240, 190, 40, 0.18);
}
.stamp-t3 {
  border: 3px solid transparent;
  background:
    linear-gradient(var(--px-panel-2), var(--px-panel-2)) padding-box,
    conic-gradient(#ff5a5a, #ffb03a, #f5e04a, #5ad17a, #4aa8ff, #a86bff, #ff5a5a) border-box;
  box-shadow: 0 0 8px rgba(255, 180, 90, 0.6);
  animation: stamp-shine 2.4s ease-in-out infinite;
}
@keyframes stamp-shine {
  50% {
    box-shadow: 0 0 12px rgba(150, 120, 255, 0.75);
  }
}
.stamp-xmas {
  border-color: #2f8a4a;
  box-shadow: inset 0 0 0 2px rgba(217, 72, 58, 0.5), 0 0 6px rgba(47, 138, 74, 0.5);
  background: rgba(47, 138, 74, 0.14);
}
.stamp-lunar {
  border-color: #c9271f;
  box-shadow: inset 0 0 0 2px rgba(224, 178, 58, 0.6), 0 0 6px rgba(201, 39, 31, 0.5);
  background: rgba(201, 39, 31, 0.12);
}
.tier-text-0 {
  color: #b0763a;
}
.tier-text-1 {
  color: #7d8a97;
}
.tier-text-2 {
  color: #c98d06;
}
.tier-text-3 {
  color: #a86bff;
}
.stamp-empty {
  border: 2px dashed rgba(127, 127, 127, 0.5);
}
</style>
