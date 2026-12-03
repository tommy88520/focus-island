<template>
  <!-- 旅行護照（地圖左上角打開）：每張地圖一個章，分區排；去過的蓋紅色印章、寫專注了多久，沒去過的灰色 -->
  <div class="pixel-panel absolute inset-x-2 bottom-2 top-2 z-30 !flex flex-col overflow-hidden p-3 sm:left-1/2 sm:right-auto sm:w-[28rem] sm:-translate-x-1/2">
    <div class="!flex !flex-nowrap items-center justify-between gap-2">
      <p class="!mb-0 text-sm font-black">🛂 {{ t.passport.title }}</p>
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
    </div>

    <div class="mt-2 min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
      <section v-for="group in groups" :key="group.region">
        <p class="!mb-1.5 text-[11px] font-black tracking-wide">
          {{ group.title }} <span class="font-normal text-[color:var(--px-muted)]">{{ group.done }} / {{ group.places.length }}</span>
        </p>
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
              :class="stamps[place.id] ? 'stamp-ink' : 'stamp-empty grayscale'"
            >{{ place.emoji }}</span>
            <span class="mt-1 block w-full truncate text-[11px] font-bold leading-tight">{{ place.name }}</span>
            <span class="block w-full truncate text-[10px] leading-tight text-[color:var(--px-muted)]">{{ subLine(place.id) }}</span>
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
import { REGION_ORDER, passportPlaces, regionTitle, stampCount } from 'src/pages/index/passport';

const emit = defineEmits<{ close: [] }>();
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
const totalMinutes = computed(() => Object.values(stamps.value).reduce((sum, s) => sum + s.min, 0));
const groups = computed(() =>
  REGION_ORDER.map((region) => {
    const list = places.value.filter((p) => p.region === region);
    return { region, title: regionTitle(region, locale.value, t.value.passport.regionTaipei, t.value.passport.regionTaiwan), places: list, done: list.filter((p) => stamps.value[p.id]).length };
  }).filter((g) => g.places.length > 0),
);

const formatDate = (ms: number) => new Date(ms).toLocaleDateString(locale.value, { year: 'numeric', month: 'numeric', day: 'numeric' });
function subLine(id: string): string {
  const s = stamps.value[id];
  if (!s) return t.value.passport.notYet;
  return s.min > 0 ? t.value.passport.minutes(s.min) : t.value.passport.visited;
}
</script>

<style scoped>
/* 蓋好的章：紅色印泥的圈、稍微歪一點 */
.stamp-ink {
  border: 2px solid #c0392b;
  box-shadow: inset 0 0 0 2px rgba(192, 57, 43, 0.25);
  transform: rotate(-8deg);
  background: rgba(192, 57, 43, 0.08);
}
.stamp-empty {
  border: 2px dashed rgba(127, 127, 127, 0.5);
}
</style>
