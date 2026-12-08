<template>
  <!-- 農曆新年紅包：活動期間第一次打開網站跳一次（IndexPage 發幣、記年份） -->
  <div class="absolute inset-0 z-40 !flex items-center justify-center bg-black/40 p-3" @click.self="emit('close')">
    <div class="pixel-panel red-card w-full max-w-[18rem] px-4 pb-4 pt-5 text-center" role="dialog" :aria-label="t.passport.redTitle">
      <div class="red-env mx-auto mt-8" aria-hidden="true">
        <div class="red-env__coins">
          <span v-for="k in 5" :key="k" class="red-env__coin" :style="{ '--k': k }" />
        </div>
        <div class="red-env__body">
          <div class="red-env__flap" />
          <div class="red-env__seal">福</div>
        </div>
      </div>
      <p class="!mb-0 mt-4 text-lg font-black">🧧 {{ t.passport.redTitle }}</p>
      <p class="!mb-0 mt-1 text-sm font-bold">{{ t.passport.redBody(coins) }}</p>
      <button type="button" class="pixel-btn pixel-btn--primary mt-4 h-11 w-full text-sm" @click="emit('close')">{{ t.passport.redOk }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLocale } from 'src/composables/useLocale';

defineProps<{ coins: number }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useLocale();
</script>

<style scoped>
.red-card {
  animation: red-pop 0.35s ease-out;
}
.red-env {
  position: relative;
  width: 84px;
  height: 104px;
}
.red-env__body {
  position: absolute;
  inset: 0;
  border-radius: 8px;
  background: linear-gradient(180deg, #e0392e 0%, #c4231b 100%);
  border: 3px solid #7a1a16;
  box-shadow: 0 4px 0 #7a1a16;
  overflow: hidden;
  animation: red-shake 0.6s ease-in-out 0.2s 2;
}
/* 上蓋：一個往下的弧，打開時往上翻 */
.red-env__flap {
  position: absolute;
  left: -3px;
  right: -3px;
  top: -3px;
  height: 40px;
  border-radius: 0 0 50% 50%;
  background: #a81d17;
  border-bottom: 3px solid #e0b23a;
  transform-origin: top center;
  animation: red-open 0.45s ease-in 1.2s forwards;
}
.red-env__seal {
  position: absolute;
  left: 50%;
  top: 28px;
  width: 30px;
  height: 30px;
  margin-left: -15px;
  border-radius: 999px;
  background: #f2cf5b;
  border: 2px solid #b8862a;
  color: #a81d17;
  font-weight: 900;
  font-size: 17px;
  line-height: 26px;
  font-family: 'PingFang TC', 'Noto Sans TC', sans-serif;
}
.red-env__coins {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
/* 金幣：金色圓、內圈、一點反光（不用 emoji，各平台長得不一樣） */
.red-env__coin {
  position: absolute;
  left: 50%;
  top: 30px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 35%, #fff3b0 0 2px, #f2cf5b 3px 6px, #e0b23a 7px);
  border: 2px solid #b8862a;
  box-shadow: inset 0 0 0 2px #f7dc7a;
  opacity: 0;
  animation: red-coin 0.9s ease-out calc(1.45s + var(--k) * 0.08s) forwards;
}
@keyframes red-pop {
  from {
    transform: scale(0.85);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@keyframes red-shake {
  0%,
  100% {
    transform: rotate(0);
  }
  25% {
    transform: rotate(-6deg);
  }
  75% {
    transform: rotate(6deg);
  }
}
@keyframes red-open {
  to {
    transform: scaleY(-0.35);
  }
}
/* 幣往上噴、散開，最後停在紅包上方 */
@keyframes red-coin {
  0% {
    opacity: 0;
    transform: translate(-50%, 0) scale(0.6);
  }
  30% {
    opacity: 1;
  }
  100% {
    opacity: 1;
    transform: translate(calc(-50% + (var(--k) - 3) * 22px), calc(-46px - (2 - (var(--k) - 3) * (var(--k) - 3) / 2) * 8px)) scale(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .red-card,
  .red-env__body,
  .red-env__flap,
  .red-env__coin {
    animation-duration: 0.01s;
    animation-delay: 0s;
  }
}
</style>
