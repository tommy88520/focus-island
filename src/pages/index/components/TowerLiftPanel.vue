<template>
  <!-- 試煉塔的電梯：選樓層（沒過前一關的鎖著，寫要做什麼）、回台北 -->
  <div class="pixel-panel absolute bottom-3 left-1/2 z-10 max-h-[calc(100%-4.5rem)] w-[min(24rem,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto px-2.5 pb-2.5 pt-3" @click.stop>
    <p class="!mb-2 text-center !text-[11px] font-black">🛗 {{ zh ? '試煉塔電梯：要去哪一層？' : 'Tower lift: which floor?' }}</p>
    <div class="space-y-1.5">
      <button
        v-for="f in rows"
        :key="f.id"
        type="button"
        class="pixel-btn !flex h-auto min-h-11 w-full !flex-nowrap !justify-between gap-2 px-3 py-1.5 !text-left"
        :class="{ 'pixel-btn--primary': f.open && !f.here }"
        :disabled="!f.open || f.here"
        @click="emit('ride', f.index)"
      >
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-black">{{ f.no }}F {{ f.name[locale] }}</span>
          <span v-if="f.hint" class="block text-[10px] font-bold leading-snug">{{ f.hint }}</span>
        </span>
        <span class="shrink-0 text-xs font-black">{{ f.here ? (zh ? '在這裡' : 'Here') : !f.open ? '🔒' : f.passed ? '✅' : '▶' }}</span>
      </button>
      <button type="button" class="pixel-btn h-10 w-full whitespace-nowrap px-3 text-xs" @click="emit('leave')">🌀 {{ t.city.backToTaipei }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import type { CityFloor } from 'src/pages/index/pixel/city';
import { TRIAL_TEXT, type TowerTrial } from 'src/pages/index/tower';

const props = defineProps<{ floors: CityFloor[]; current: number; passed: readonly TowerTrial[] }>();
const emit = defineEmits<{ ride: [index: number]; leave: [] }>();
const { t, locale } = useLocale();
const zh = computed(() => locale.value === 'zh-TW');
// 上面的樓層排上面
const rows = computed(() =>
  props.floors
    .map((f, index) => {
      const open = !f.needs || props.passed.includes(f.needs);
      const need = f.needs ? TRIAL_TEXT[f.needs] : null;
      return { id: f.id, index, no: f.no, name: TRIAL_TEXT[f.trial].name, open, here: index === props.current, passed: props.passed.includes(f.trial), hint: !open && need ? `${zh.value ? '先過' : 'First:'} ${f.no - 1}F：${need.todo[locale.value]}` : '' };
    })
    .sort((a, b) => b.no - a.no),
);
</script>
