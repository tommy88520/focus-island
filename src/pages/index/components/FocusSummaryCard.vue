<template>
  <!-- 專注結算卡：番茄鐘一段專注完成時跳出來，寫這次多久、在哪、拿到幾枚幣、章有沒有升級；可以存成圖片分享 -->
  <div class="absolute inset-0 z-40 !flex items-center justify-center bg-black/35 p-3" @click.self="emit('close')">
    <div class="pixel-panel summary-pop w-full max-w-[20rem] p-4 text-center" role="dialog" :aria-label="t.summary.title">
      <p class="!mb-0 text-xs font-black tracking-wide text-[color:var(--px-muted)]">🍅 {{ t.summary.title }}</p>
      <p class="!mb-0 mt-1 truncate text-base font-black">{{ data.placeEmoji }} {{ data.placeName }}</p>
      <p class="!mb-0 mt-1 text-4xl font-black leading-tight">{{ t.summary.minutes(data.minutes) }}</p>
      <div class="mt-2 !flex flex-wrap items-center justify-center gap-1.5">
        <span v-if="data.coins > 0" class="pixel-field px-2 py-0.5 text-xs font-black">🪙 {{ t.summary.coins(data.coins) }}</span>
        <span v-if="data.questCoins > 0" class="pixel-field px-2 py-0.5 text-xs font-black">📋 {{ t.quests.summaryCoins(data.questCoins) }}</span>
        <span v-if="tierUp" class="pixel-field px-2 py-0.5 text-xs font-black text-[#c0392b]">✨ {{ tierName(data.tierAfter!) }}</span>
      </div>

      <div class="mt-3 space-y-1.5 text-left">
        <p v-if="data.placeMin !== null" class="!mb-0 text-[11px] leading-snug">
          🛂 {{ t.summary.placeTotal(data.placeMin) }}
          <span class="text-[color:var(--px-muted)]">· {{ data.nextIn === null ? t.passport.maxTier : t.passport.nextTier(data.nextIn, t.passport.tierShort[(data.tierAfter ?? 0) + 1] ?? '') }}</span>
        </p>
        <div>
          <p class="!mb-0.5 text-[11px] font-bold">{{ t.summary.today(data.todayMin, data.goalMin) }}</p>
          <div class="pixel-field h-2.5 overflow-hidden p-0">
            <div class="h-full bg-amber-400" :style="{ width: `${Math.min(100, Math.round((data.todayMin / Math.max(1, data.goalMin)) * 100))}%` }" />
          </div>
        </div>
        <p class="!mb-0 text-[11px] font-bold leading-snug">
          📋 {{ t.quests.summaryLine(data.questsDone, data.questsTotal) }}
          <span v-if="data.streak > 0" class="text-[color:var(--px-muted)]">· 🔥 {{ t.quests.streak(data.streak) }}</span>
        </p>
        <p v-if="data.souvenir" class="!mb-0 pixel-field px-2 py-1 text-[11px] font-black leading-snug">{{ t.passport.souvenirToast(data.souvenir) }}</p>
      </div>

      <div class="mt-4 !flex !flex-nowrap gap-2">
        <button type="button" class="pixel-btn h-10 flex-1 px-2 text-sm" :disabled="sharing" @click="share">📷 {{ t.summary.share }}</button>
        <button type="button" class="pixel-btn pixel-btn--primary h-10 flex-1 px-2 text-sm" @click="emit('close')">{{ t.summary.close }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import type { StampTier } from 'src/pages/index/passport';
import { renderShareImage, shareOrDownload, type FocusSummary } from 'src/pages/index/focusShareImage';


const props = defineProps<{ data: FocusSummary; sceneRoot: HTMLElement | null }>();
const emit = defineEmits<{ close: [] }>();
const { t, locale } = useLocale();

const tierName = (tier: StampTier) => t.value.passport.tierNames[tier] ?? '';
const tierUp = computed(() => props.data.tierBefore !== null && props.data.tierAfter !== null && props.data.tierAfter > props.data.tierBefore);

const sharing = ref(false);
async function share(): Promise<void> {
  sharing.value = true;
  try {
    const d = props.data;
    const blob = await renderShareImage(props.sceneRoot, {
      placeEmoji: d.placeEmoji,
      placeName: d.placeName,
      minutes: d.minutes,
      coins: d.coins,
      todayMin: d.todayMin,
      tierLabel: d.tierAfter !== null && d.placeMin !== null && d.placeMin > 0 ? tierName(d.tierAfter) : null,
      texts: {
        focused: t.value.summary.imageFocused,
        minutesUnit: t.value.summary.imageMinutes,
        // 分享圖的「今天累計」後面帶連續天數
        today: (m: number) => (d.streak > 1 ? `${t.value.summary.imageToday(m)} · 🔥 ${t.value.quests.streak(d.streak)}` : t.value.summary.imageToday(m)),
      },
      date: new Date().toLocaleDateString(locale.value, { year: 'numeric', month: 'numeric', day: 'numeric' }),
    });
    if (blob) await shareOrDownload(blob, t.value.summary.shareTitle);
  } finally {
    sharing.value = false;
  }
}
</script>

<style scoped>
.summary-pop {
  animation: summary-pop 0.28s cubic-bezier(0.2, 1.4, 0.4, 1);
}
@keyframes summary-pop {
  from {
    transform: scale(0.85);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
