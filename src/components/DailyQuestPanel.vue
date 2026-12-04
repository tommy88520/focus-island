<template>
  <!-- 每日任務＋連續天數（頁首的「🔥 任務」打開）：手機上幾乎滿版，電腦上置中 -->
  <q-dialog :model-value="modelValue" position="standard" @update:model-value="emit('update:modelValue', $event)">
    <div class="pixel-panel w-[min(24rem,calc(100vw-1.5rem))] p-3" role="dialog" :aria-label="t.quests.title">
      <div class="!flex !flex-nowrap items-center justify-between gap-2">
        <p class="!mb-0 text-sm font-black">📋 {{ t.quests.title }}</p>
        <button type="button" class="!flex h-8 w-8 items-center justify-center text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="emit('update:modelValue', false)">
          <q-icon name="close" size="18px" />
        </button>
      </div>

      <!-- 連續天數 -->
      <div class="pixel-field mt-2 px-3 py-2.5">
        <div class="!flex !flex-nowrap items-center gap-2">
          <span class="text-2xl leading-none" :class="{ grayscale: q.streak.value === 0 }">🔥</span>
          <div class="min-w-0 flex-1">
            <p class="!mb-0 text-base font-black leading-tight">{{ t.quests.streak(q.streak.value) }}</p>
            <p class="!mb-0 text-[11px] leading-snug text-[color:var(--px-muted)]">{{ streakSub }}</p>
          </div>
        </div>
        <p class="!mb-1 mt-2 text-[10px] font-bold text-[color:var(--px-muted)]">{{ t.quests.last7 }}</p>
        <div class="grid grid-cols-7 gap-1">
          <div v-for="day in week" :key="day.date" class="!flex flex-col items-center gap-0.5">
            <span
              class="!flex h-7 w-full items-center justify-center rounded-[3px] border-2 text-sm"
              :class="day.focused ? 'border-[#8a4b1f] bg-amber-400' : 'border-[color:var(--px-muted)] opacity-40'"
            >{{ day.focused ? '🔥' : '' }}</span>
            <span class="text-[10px] leading-none" :class="day.isToday ? 'font-black' : 'text-[color:var(--px-muted)]'">{{ day.label }}</span>
          </div>
        </div>
      </div>

      <!-- 今天的 3 個任務 -->
      <div class="mt-2 space-y-1.5">
        <div v-for="quest in q.quests.value" :key="quest.id" class="pixel-field px-2.5 py-2" :class="{ 'opacity-75': quest.done }">
          <div class="!flex !flex-nowrap items-center gap-2">
            <span class="text-base leading-none">{{ quest.done ? '✅' : '⬜' }}</span>
            <p class="!mb-0 min-w-0 flex-1 text-xs font-black leading-snug" :class="{ 'line-through': quest.done }">{{ t.quests.names[quest.id]?.(quest.goal) }}</p>
            <span class="shrink-0 text-[11px] font-black">🪙 +{{ quest.reward }}</span>
          </div>
          <p v-if="t.quests.hints[quest.id] && !quest.done" class="!mb-0 mt-0.5 pl-7 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.quests.hints[quest.id] }}</p>
          <div class="mt-1.5 !flex !flex-nowrap items-center gap-2 pl-7">
            <div class="pixel-field h-2 flex-1 overflow-hidden p-0">
              <div class="h-full" :class="quest.done ? 'bg-[#4caf6a]' : 'bg-amber-400'" :style="{ width: `${Math.round((quest.value / quest.goal) * 100)}%` }" />
            </div>
            <span class="shrink-0 text-[10px] font-bold text-[color:var(--px-muted)]">{{ quest.value }}／{{ quest.goal }}</span>
          </div>
        </div>
        <p class="!mb-0 px-1 text-[11px] font-black" :class="q.bonusDone.value ? 'text-[#2f8a4a] dark:!text-[#7ed99a]' : ''">
          {{ q.bonusDone.value ? '🎉' : '🎁' }} {{ t.quests.bonus(QUEST_BONUS) }}
        </p>
      </div>
      <p class="!mb-0 mt-2 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.quests.footer }}</p>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { usePomodoroStore } from 'src/stores/pomodoro';
import { QUEST_BONUS, useDailyQuests } from 'src/composables/useDailyQuests';

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
const { t, locale } = useLocale();
const store = usePomodoroStore();
const q = useDailyQuests();

const streakSub = computed(() => {
  if (q.streak.value === 0) return t.value.quests.streakZero;
  if (!q.todayHasFocus.value) return t.value.quests.streakKeep;
  const next = q.nextMilestone.value;
  return next ? t.value.quests.streakNext(next.days - q.streak.value, next.days, next.coins) : t.value.quests.streakMax;
});

const week = computed(() =>
  store.last7Days.map((d) => ({
    date: d.date,
    focused: d.focusedSeconds > 0,
    isToday: d.date === store.todayKey,
    label: new Date(`${d.date}T12:00:00`).toLocaleDateString(locale.value, { weekday: 'narrow' }),
  })),
);
</script>
