<template>
  <!-- 選地圖（只有帳號 perks.teleport 的人看得到）：點一張地圖直接過去，或直接進它的 3D；隱藏地圖也不用解鎖 -->
  <div class="pixel-panel absolute inset-x-2 bottom-2 top-2 z-30 !flex flex-col overflow-hidden p-3 sm:left-1/2 sm:right-auto sm:w-[28rem] sm:-translate-x-1/2">
    <div class="!flex !flex-nowrap items-center justify-between gap-2">
      <p class="!mb-0 text-sm font-black">🧭 {{ t.teleport.title }}</p>
      <button type="button" class="text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="emit('close')">
        <q-icon name="close" size="18px" />
      </button>
    </div>
    <input v-model="query" type="search" class="pixel-field mt-2 h-10 w-full px-2 text-sm" :placeholder="t.teleport.search" />
    <div class="mt-2 !flex !flex-nowrap gap-1.5" role="group">
      <button type="button" class="pixel-btn h-10 flex-1 px-2 text-xs" :class="{ 'pixel-btn--primary': !only3d }" :aria-pressed="!only3d" @click="only3d = false">🗺️ {{ t.teleport.all }}</button>
      <button type="button" class="pixel-btn h-10 flex-1 px-2 text-xs" :class="{ 'pixel-btn--primary': only3d }" :aria-pressed="only3d" @click="only3d = true">🧊 {{ t.teleport.only3d }}（{{ VIEW3D_IDS.length }}）</button>
    </div>
    <div class="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pb-1 pr-1">
      <section v-for="group in groups" :key="group.region">
        <p class="!mb-1.5 text-[11px] font-black tracking-wide">{{ group.title }}</p>
        <!-- 只看 3D：一個景點一顆，直接進去 -->
        <div v-if="only3d" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button v-for="v in group.views" :key="v.id" type="button" class="pixel-btn !flex h-12 min-w-0 !flex-nowrap items-center !justify-start gap-2 px-2.5 text-left" @click="emit('go', v.city, v.id)">
            <span class="shrink-0 text-lg">{{ v.emoji }}</span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-black leading-tight">{{ v.name }}</span>
              <span v-if="v.cityName !== v.name" class="block truncate text-[10px] leading-tight text-[color:var(--px-muted)]">{{ v.cityName }}</span>
            </span>
          </button>
        </div>
        <!-- 全部：左邊去平面地圖，右邊的 3D 直接進立體實景（一張地圖有兩個景點就兩顆） -->
        <div v-else class="grid grid-cols-2 gap-2">
          <div v-for="place in group.places" :key="place.id" class="!flex min-w-0 !flex-nowrap gap-1" :class="{ 'col-span-2': place.views.length > 1 }">
            <button
              type="button"
              class="pixel-btn !flex h-11 min-w-0 flex-1 !flex-nowrap items-center !justify-start gap-1 px-2 text-left text-xs"
              :class="{ 'opacity-50': place.id === current }"
              :disabled="place.id === current"
              :title="place.name"
              @click="emit('go', place.id)"
            >
              <span class="shrink-0">{{ place.emoji }}</span>
              <span class="truncate">{{ place.name }}</span>
            </button>
            <button v-for="v in place.views" :key="v.id" type="button" class="pixel-btn pixel-btn--primary h-11 min-w-0 shrink-0 whitespace-nowrap px-2 text-xs" :aria-label="t.teleport.enter3d(v.name)" :title="t.teleport.enter3d(v.name)" @click="emit('go', v.city, v.id)">
              {{ place.views.length > 1 ? `${v.emoji} ` : '' }}3D
            </button>
          </div>
        </div>
      </section>
      <p v-if="groups.length === 0" class="!mb-0 py-6 text-center text-xs text-[color:var(--px-muted)]">{{ t.teleport.none }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { VIEW3D_IDS, VIEW3D_META, type View3dId } from 'src/pages/index/pixel/view3dMeta';
import { REGION_ORDER, passportPlaces, regionTitle, type PassportPlace, type Region } from 'src/pages/index/passport';

defineProps<{ current: string }>();
const emit = defineEmits<{ close: []; go: [id: string, view?: View3dId] }>();
const { t, locale } = useLocale();
const query = ref('');
const only3d = ref(false);

const places = computed<PassportPlace[]>(() => [
  { id: 'library', emoji: '📚', name: t.value.teleport.library, region: 'taipei' },
  ...passportPlaces(
    { park: t.value.riverPark.title, beitou: t.value.beitou.title, miaokou: t.value.miaokou.title, shilin: t.value.shilin.title, zoo: t.value.zoo.title, f1Hub: t.value.f1Hub.title, f1: t.value.f1.title },
    locale.value,
  ),
]);

interface ViewRow {
  id: View3dId;
  city: string;
  cityName: string;
  emoji: string;
  name: string;
}
const rows = computed(() =>
  places.value.map((p) => ({
    ...p,
    views: VIEW3D_IDS.filter((id) => VIEW3D_META[id].city === p.id).map((id): ViewRow => ({ id, city: p.id, cityName: p.name, emoji: VIEW3D_META[id].emoji, name: VIEW3D_META[id].name[locale.value] })),
  })),
);

// 搜尋比對地圖名和 3D 景點名（打「千本鳥居」找得到京都）
const groups = computed(() => {
  const q = query.value.trim().toLowerCase();
  const hit = (s: string) => s.toLowerCase().includes(q);
  return REGION_ORDER.map((region: Region) => {
    const inRegion = rows.value.filter((p) => p.region === region);
    return {
      region,
      title: regionTitle(region, locale.value, t.value.passport.regionTaipei, t.value.passport.regionTaiwan, t.value.passport.regionSecret),
      places: inRegion.filter((p) => !q || hit(p.name) || hit(p.id) || p.views.some((v) => hit(v.name))),
      views: inRegion.flatMap((p) => p.views.filter((v) => !q || hit(v.name) || hit(p.name) || hit(p.id))),
    };
  }).filter((g) => (only3d.value ? g.views.length : g.places.length) > 0);
});
</script>
