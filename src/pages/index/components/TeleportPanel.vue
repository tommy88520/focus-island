<template>
  <!-- 傳送門（只有帳號 perks.teleport 的人看得到，給維護者測試用）：點一張地圖直接過去，隱藏地圖也不用解鎖 -->
  <div class="pixel-panel absolute inset-x-2 bottom-2 top-2 z-30 !flex flex-col overflow-hidden p-3 sm:left-1/2 sm:right-auto sm:w-[28rem] sm:-translate-x-1/2">
    <div class="!flex !flex-nowrap items-center justify-between gap-2">
      <p class="!mb-0 text-sm font-black">🧭 {{ t.teleport.title }}</p>
      <button type="button" class="text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="emit('close')">
        <q-icon name="close" size="18px" />
      </button>
    </div>
    <input v-model="query" type="search" class="pixel-field mt-2 h-10 w-full px-2 text-sm" :placeholder="t.teleport.search" />
    <div class="mt-2 min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
      <section v-for="group in groups" :key="group.region">
        <p class="!mb-1.5 text-[11px] font-black tracking-wide">{{ group.title }}</p>
        <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          <button
            v-for="place in group.places"
            :key="place.id"
            type="button"
            class="pixel-btn !flex h-10 min-w-0 !flex-nowrap items-center gap-1 px-2 text-left text-xs"
            :class="{ 'opacity-50': place.id === current }"
            :disabled="place.id === current"
            @click="emit('go', place.id)"
          >
            <span class="shrink-0">{{ place.emoji }}</span>
            <span class="truncate">{{ place.name }}</span>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { REGION_ORDER, passportPlaces, regionTitle, type PassportPlace, type Region } from 'src/pages/index/passport';

defineProps<{ current: string }>();
const emit = defineEmits<{ close: []; go: [id: string] }>();
const { t, locale } = useLocale();
const query = ref('');

const places = computed<PassportPlace[]>(() => [
  { id: 'library', emoji: '📚', name: t.value.teleport.library, region: 'taipei' },
  ...passportPlaces(
    { park: t.value.riverPark.title, beitou: t.value.beitou.title, miaokou: t.value.miaokou.title, shilin: t.value.shilin.title, zoo: t.value.zoo.title, f1Hub: t.value.f1Hub.title, f1: t.value.f1.title },
    locale.value,
  ),
]);

const groups = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = q ? places.value.filter((p) => p.name.toLowerCase().includes(q) || p.id.includes(q)) : places.value;
  return REGION_ORDER.map((region: Region) => ({
    region,
    title: regionTitle(region, locale.value, t.value.passport.regionTaipei, t.value.passport.regionTaiwan, t.value.passport.regionSecret),
    places: list.filter((p) => p.region === region),
  })).filter((g) => g.places.length > 0);
});
</script>
