<template>
  <!-- 蓋在地圖上的過場動畫（地圖區域內，全螢幕也跟著）。至少播 MIN_MS，載入還沒好就繼續播 -->
  <Transition name="scene-tr">
    <div v-if="shown" class="scene-tr absolute inset-0 z-40 !flex flex-col items-center justify-center overflow-hidden" :class="`scene-tr--${shown.kind}`" aria-live="polite">
      <!-- 捷運：隧道、燈一盞盞往後跑，列車開進來停一下再開走 -->
      <div v-if="shown.kind === 'mrt'" class="tr-mrt" :class="{ 'tr-mrt--hsr': shown.line === 'hsr' }">
        <div class="tr-mrt__lights"><span v-for="i in 8" :key="i" /></div>
        <div class="tr-mrt__train" :style="{ '--line': LINE_COLORS[shown.line ?? 'red'] }">
          <div v-for="car in 3" :key="car" class="tr-mrt__car">
            <span v-for="w in 4" :key="w" class="tr-mrt__window" />
            <span class="tr-mrt__stripe" />
          </div>
        </div>
        <div class="tr-mrt__rail" />
      </div>

      <!-- 飛機：雲一朵朵往後飄，飛機在中間微微上下晃 -->
      <div v-else-if="shown.kind === 'flight'" class="tr-flight">
        <div class="tr-flight__clouds"><span v-for="i in 6" :key="i" /></div>
        <div class="tr-flight__plane">✈️</div>
      </div>

      <!-- 搭船：浪一道道往後跑，郵輪在中間跟著浪起伏 -->
      <div v-else-if="shown.kind === 'ship'" class="tr-ship">
        <div class="tr-ship__waves"><span v-for="i in 6" :key="i" /></div>
        <div class="tr-ship__boat">🛳️</div>
      </div>

      <!-- 電梯：門關上、樓層數字跳、門打開 -->
      <div v-else-if="shown.kind === 'elevator'" class="tr-elev">
        <div class="tr-elev__panel">
          <span class="tr-elev__arrow">{{ shown.up === false ? '▼' : '▲' }}</span>
          <span class="font-pixel tr-elev__floor">{{ shown.label }}</span>
        </div>
        <div class="tr-elev__frame">
          <div class="tr-elev__door tr-elev__door--l" />
          <div class="tr-elev__door tr-elev__door--r" />
        </div>
      </div>

      <!-- 樓梯：一階一階的腳印 -->
      <div v-else-if="shown.kind === 'stairs'" class="tr-stairs" :class="{ 'tr-stairs--down': shown.up === false }">
        <div v-for="i in 5" :key="i" class="tr-stairs__step" :style="{ '--i': i }"><span>👣</span></div>
      </div>

      <!-- 回家／出門：小房子，門打開透出暖光 -->
      <div v-else-if="shown.kind === 'home'" class="tr-home">
        <div class="tr-home__roof" />
        <div class="tr-home__body">
          <div class="tr-home__window" />
          <div class="tr-home__door"><div class="tr-home__glow" /></div>
        </div>
      </div>

      <!-- 魔法世界：兩圈魔法陣反著轉、星星往上飄，中間一扇發光的門 -->
      <div v-else-if="shown.kind === 'magic'" class="tr-magic">
        <div class="tr-magic__ring tr-magic__ring--outer" />
        <div class="tr-magic__ring tr-magic__ring--inner" />
        <div class="tr-magic__sparks"><span v-for="i in 8" :key="i" /></div>
        <div class="tr-magic__door" />
      </div>

      <!-- 異世界：卡通卡車「咻—」從左邊衝過去、畫面一閃，星星轉圈圈（不血腥） -->
      <div v-else-if="shown.kind === 'truck'" class="tr-truck">
        <div class="tr-truck__lines"><span v-for="i in 5" :key="i" /></div>
        <div class="tr-truck__car">🚚</div>
        <span class="tr-truck__swoosh">{{ t.transition.swoosh }}</span>
        <div class="tr-truck__flash" />
        <div class="tr-truck__stars"><span v-for="i in 5" :key="i">⭐</span></div>
      </div>

      <!-- 走去找朋友：小路上的腳印一個個往前、自己走過去；到了朋友揮手、冒愛心 -->
      <div v-else-if="shown.kind === 'friend'" class="tr-friend" :class="{ 'tr-friend--arrive': shown.up === false }">
        <div class="tr-friend__path">
          <span v-for="i in 6" :key="i" class="tr-friend__step" :style="{ '--i': i }">👣</span>
        </div>
        <span class="tr-friend__me">🚶</span>
        <span class="tr-friend__pal">🧍</span>
        <span class="tr-friend__wave">👋</span>
        <span class="tr-friend__heart">💛</span>
      </div>

      <!-- 一般載入：小島在海上晃 -->
      <div v-else class="tr-load">
        <img src="/icons/logo.svg" alt="" class="tr-load__island" width="64" height="64" />
        <div class="tr-load__waves"><span v-for="i in 3" :key="i" /></div>
      </div>

      <p class="tr-label">
        {{ text }}<span class="tr-dots"><span>.</span><span>.</span><span>.</span></span>
      </p>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { transition, type TransitionState } from 'src/pages/index/sceneTransition';

const props = defineProps<{ loading: boolean }>();
const { t } = useLocale();

const MIN_MS = 1300;
const LINE_COLORS = { red: '#e3002c', green: '#008659', orange: '#f39800', blue: '#0070bd', brown: '#c48c31', hsr: '#e8641c', purple: '#8246af', jr: '#1a8c3a' } as const;
const shown = ref<TransitionState | null>(null);
let timer: number | undefined;

const text = computed(() => {
  const s = shown.value;
  if (!s) return '';
  const tr = t.value.transition;
  if (s.kind === 'mrt') return s.line === 'hsr' ? tr.hsr(s.label) : s.line === 'jr' ? tr.jr(s.label) : tr.mrt(s.label);
  if (s.kind === 'flight') return tr.flight(s.label);
  if (s.kind === 'ship') return tr.ship(s.label);
  if (s.kind === 'elevator') return tr.elevator(s.label);
  if (s.kind === 'stairs') return s.up === false ? tr.stairsDown : tr.stairsUp;
  if (s.kind === 'home') return s.label || tr.home;
  if (s.kind === 'magic') return s.up === false ? tr.magicBack : tr.magic(s.label);
  if (s.kind === 'truck') return tr.truck(s.label);
  if (s.kind === 'friend') return s.up === false ? tr.friendArrive(s.label) : tr.friendGo(s.label);
  return s.label || tr.loading;
});

// 播夠久、而且載入好了才收
function tryHide(): void {
  window.clearTimeout(timer);
  const s = shown.value;
  if (!s) return;
  // 卡車要播完整段（衝過去、一閃、轉生），魔法陣也多留一下
  const min = s.kind === 'truck' ? 2600 : s.kind === 'magic' || s.kind === 'friend' ? 1900 : MIN_MS;
  const left = min - (performance.now() - s.startedAt);
  if (left > 0 || props.loading) {
    timer = window.setTimeout(tryHide, Math.max(80, left));
    return;
  }
  shown.value = null;
  transition.value = null;
}

watch(
  transition,
  (s) => {
    if (!s) return;
    shown.value = s;
    tryHide();
  },
  { immediate: true },
);

// 沒有人先叫過場、自己在載入（第一次打開、斷線重連）：放一般載入
watch(
  () => props.loading,
  (loading) => {
    if (loading && !shown.value) {
      shown.value = { kind: 'loading', label: '', startedAt: performance.now() };
      tryHide();
    } else if (!loading) tryHide();
  },
  { immediate: true },
);

onBeforeUnmount(() => window.clearTimeout(timer));
</script>

<style scoped>
.scene-tr {
  background: radial-gradient(circle at 50% 45%, #2a2d42 0%, #14151d 75%);
  color: #fff;
  border-radius: 3px;
}
.scene-tr-enter-active {
  transition: opacity 0.18s ease-out;
}
.scene-tr-leave-active {
  transition: opacity 0.35s ease-in;
}
.scene-tr-enter-from,
.scene-tr-leave-to {
  opacity: 0;
}
.tr-label {
  margin: 22px 0 0;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #fbbf24;
  text-align: center;
  padding: 0 16px;
}
.tr-dots span {
  animation: tr-dot 1.2s infinite;
  opacity: 0;
}
.tr-dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.tr-dots span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes tr-dot {
  30%,
  70% {
    opacity: 1;
  }
}

/* ── 捷運 ── */
.tr-mrt {
  position: relative;
  width: min(420px, 88%);
  height: 120px;
  overflow: hidden;
  border-radius: 6px;
  background: linear-gradient(#20222c, #2c2f3b 60%, #1a1b22);
  box-shadow: inset 0 0 0 3px #0e0f14;
}
.tr-mrt__lights {
  position: absolute;
  inset: 10px 0 auto 0;
  height: 6px;
  display: flex;
  gap: 48px;
  animation: tr-lights 0.5s linear infinite;
}
.tr-mrt__lights span {
  flex: none;
  width: 14px;
  height: 5px;
  background: #ffe7a3;
  box-shadow: 0 0 10px 2px rgba(255, 220, 140, 0.6);
}
@keyframes tr-lights {
  to {
    transform: translateX(-62px);
  }
}
.tr-mrt__train {
  position: absolute;
  bottom: 22px;
  left: 0;
  display: flex;
  gap: 4px;
  animation: tr-train 1.3s cubic-bezier(0.45, 0, 0.3, 1) both;
}
@keyframes tr-train {
  0% {
    transform: translateX(110%);
  }
  45%,
  60% {
    transform: translateX(8%);
  }
  100% {
    transform: translateX(-120%);
  }
}
.tr-mrt__car {
  position: relative;
  width: 112px;
  height: 52px;
  background: linear-gradient(#f4f6f9, #d4d9e1);
  border: 3px solid #15171f;
  border-radius: 10px 10px 4px 4px;
  display: flex;
  gap: 6px;
  padding: 8px 8px 0;
}
.tr-mrt__car:first-child {
  border-radius: 22px 10px 4px 4px;
}
/* 高鐵：車頭拉長成流線形 */
.tr-mrt--hsr .tr-mrt__car:first-child {
  border-radius: 64px 10px 4px 34px / 44px 10px 4px 20px;
  padding-left: 30px;
}
.tr-mrt__window {
  width: 20px;
  height: 18px;
  background: #8fc7e8;
  border: 2px solid #15171f;
  border-radius: 3px;
}
.tr-mrt__stripe {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 9px;
  height: 7px;
  background: var(--line);
}
.tr-mrt__rail {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 14px;
  height: 5px;
  background: repeating-linear-gradient(90deg, #6b6f7a 0 18px, #4a4d56 18px 22px);
}

/* ── 電梯 ── */
.tr-elev {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.tr-elev__panel {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 4px 12px;
  margin-bottom: 8px;
  background: #0e0f14;
  border: 3px solid #3a3d45;
  border-radius: 4px;
  color: #ff9b4a;
  text-shadow: 0 0 6px rgba(255, 155, 74, 0.8);
}
.tr-elev__arrow {
  animation: tr-blink 0.6s steps(2) infinite;
}
.tr-elev__floor {
  font-size: 18px;
  font-weight: 700;
}
@keyframes tr-blink {
  50% {
    opacity: 0.2;
  }
}
.tr-elev__frame {
  position: relative;
  width: 150px;
  height: 160px;
  overflow: hidden;
  background: #fff3c4;
  border: 6px solid #8d929c;
  border-bottom-width: 3px;
  box-shadow: 0 0 40px rgba(255, 230, 160, 0.25);
}
.tr-elev__door {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 50%;
  background: linear-gradient(90deg, #b9bec7, #d9dde3 50%, #a8adb6);
  border: 2px solid #6b707a;
  animation: tr-doors 1.3s ease-in-out both;
}
.tr-elev__door--l {
  left: 0;
  --from: -100%;
}
.tr-elev__door--r {
  right: 0;
  --from: 100%;
}
@keyframes tr-doors {
  0% {
    transform: translateX(var(--from));
  }
  30%,
  70% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(var(--from));
  }
}

/* ── 走去找朋友 ── */
.tr-friend {
  position: relative;
  width: min(360px, 86%);
  height: 110px;
}
.tr-friend__path {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 18px;
  height: 18px;
  border-radius: 9px;
  background: #4a5a3a;
  box-shadow: inset 0 -3px 0 #3a4a2c;
  display: flex;
  justify-content: space-around;
  align-items: center;
}
.tr-friend__step {
  font-size: 11px;
  opacity: 0;
  transform: rotate(90deg);
  animation: tr-friend-step 1.8s calc(var(--i) * 0.16s) infinite;
}
@keyframes tr-friend-step {
  10%,
  60% {
    opacity: 0.9;
  }
  85% {
    opacity: 0;
  }
}
.tr-friend__me,
.tr-friend__pal {
  position: absolute;
  bottom: 26px;
  font-size: 34px;
  line-height: 1;
}
.tr-friend__me {
  left: 6%;
  transform: scaleX(-1);
  animation: tr-friend-walk 1.8s ease-in-out forwards, tr-friend-bob 0.36s ease-in-out infinite;
}
.tr-friend__pal {
  right: 6%;
}
@keyframes tr-friend-walk {
  to {
    left: calc(94% - 78px);
  }
}
@keyframes tr-friend-bob {
  50% {
    margin-bottom: 3px;
  }
}
.tr-friend__wave {
  position: absolute;
  right: calc(6% + 26px);
  bottom: 62px;
  font-size: 20px;
  transform-origin: 70% 90%;
  animation: tr-friend-wave 0.5s ease-in-out infinite alternate;
}
@keyframes tr-friend-wave {
  from {
    transform: rotate(-18deg);
  }
  to {
    transform: rotate(18deg);
  }
}
.tr-friend__heart {
  position: absolute;
  left: 50%;
  bottom: 70px;
  font-size: 18px;
  opacity: 0;
}
/* 到了：兩個人已經站在一起，冒愛心 */
.tr-friend--arrive .tr-friend__me {
  left: calc(94% - 78px);
  animation: none;
}
.tr-friend--arrive .tr-friend__step {
  animation: none;
  opacity: 0.35;
}
.tr-friend--arrive .tr-friend__heart {
  left: calc(94% - 52px);
  animation: tr-friend-heart 1.4s ease-out infinite;
}
@keyframes tr-friend-heart {
  0% {
    opacity: 0;
    transform: translateY(6px) scale(0.6);
  }
  30% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateY(-18px) scale(1.1);
  }
}

/* ── 樓梯 ── */
.tr-stairs {
  position: relative;
  width: 220px;
  height: 150px;
}
.tr-stairs__step {
  position: absolute;
  left: calc((var(--i) - 1) * 40px);
  bottom: calc((var(--i) - 1) * 26px);
  width: 48px;
  height: 26px;
  background: #b48a5c;
  border-top: 4px solid #d6aa72;
  box-shadow: 0 4px 0 #6b4a2f;
}
.tr-stairs--down .tr-stairs__step {
  left: auto;
  right: calc((var(--i) - 1) * 40px);
}
.tr-stairs__step span {
  position: absolute;
  left: 12px;
  top: -24px;
  font-size: 18px;
  opacity: 0;
  animation: tr-step 1.3s infinite;
  animation-delay: calc(var(--i) * 0.18s);
}
@keyframes tr-step {
  0% {
    opacity: 0;
    transform: translateY(4px);
  }
  20%,
  60% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
  }
}

/* ── 回家 ── */
.tr-home {
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: tr-pop 0.4s ease-out both;
}
@keyframes tr-pop {
  from {
    transform: scale(0.85);
    opacity: 0;
  }
}
.tr-home__roof {
  width: 0;
  height: 0;
  border-left: 82px solid transparent;
  border-right: 82px solid transparent;
  border-bottom: 56px solid #c4553f;
  filter: drop-shadow(0 3px 0 #8e3a2b);
}
.tr-home__body {
  position: relative;
  width: 134px;
  height: 92px;
  background: #f1e3c6;
  border: 4px solid #6b4a2f;
  border-top: none;
}
.tr-home__window {
  position: absolute;
  left: 16px;
  top: 16px;
  width: 30px;
  height: 26px;
  background: #ffd98a;
  border: 3px solid #6b4a2f;
  box-shadow: 0 0 14px rgba(255, 210, 120, 0.7);
}
.tr-home__door {
  position: absolute;
  right: 22px;
  bottom: 0;
  width: 36px;
  height: 56px;
  background: #2b1d14;
  border: 3px solid #6b4a2f;
  border-bottom: none;
  overflow: hidden;
}
.tr-home__door::after {
  content: '';
  position: absolute;
  inset: 0;
  background: #8a5c3a;
  transform-origin: left center;
  animation: tr-door 1.3s ease-in-out both;
}
.tr-home__glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(#ffe9a8, #ffc96b);
}
@keyframes tr-door {
  0%,
  20% {
    transform: perspective(80px) rotateY(0deg);
  }
  70%,
  100% {
    transform: perspective(80px) rotateY(-75deg);
  }
}

/* ── 一般載入 ── */
.tr-load {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.tr-load__island {
  width: 72px;
  height: 72px;
  image-rendering: pixelated;
  animation: tr-bob 1.6s ease-in-out infinite;
}
@keyframes tr-bob {
  50% {
    transform: translateY(-8px) rotate(-3deg);
  }
}
.tr-load__waves {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}
.tr-load__waves span {
  width: 26px;
  height: 6px;
  border-radius: 6px;
  background: #5ab9e8;
  animation: tr-wave 1.2s ease-in-out infinite;
}
.tr-load__waves span:nth-child(2) {
  animation-delay: 0.2s;
}
.tr-load__waves span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes tr-wave {
  50% {
    transform: translateY(-4px);
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scene-tr * {
    animation-duration: 0.01s !important;
    animation-iteration-count: 1 !important;
  }
}
.tr-ship {
  position: relative;
  width: 220px;
  height: 120px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(#7cc4ef 0%, #bfe6fb 46%, #2f7fc0 47%, #1d5f99 100%);
}
.tr-ship__waves span {
  position: absolute;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  animation: tr-wave 1.4s linear infinite;
}
.tr-ship__waves span:nth-child(1) { top: 64px; width: 34px; animation-delay: 0s; }
.tr-ship__waves span:nth-child(2) { top: 76px; width: 22px; animation-delay: -0.45s; }
.tr-ship__waves span:nth-child(3) { top: 90px; width: 40px; animation-delay: -0.9s; }
.tr-ship__waves span:nth-child(4) { top: 104px; width: 28px; animation-delay: -0.25s; }
.tr-ship__waves span:nth-child(5) { top: 70px; width: 18px; animation-delay: -1.1s; }
.tr-ship__waves span:nth-child(6) { top: 98px; width: 46px; animation-delay: -0.7s; }
@keyframes tr-wave {
  from { left: 230px; }
  to { left: -60px; }
}
.tr-ship__boat {
  position: absolute;
  left: 50%;
  top: 44%;
  font-size: 46px;
  line-height: 1;
  transform: translate(-50%, -50%) scaleX(-1);
  animation: tr-rock 1.6s ease-in-out infinite;
}
@keyframes tr-rock {
  0%, 100% { margin-top: -2px; rotate: -3deg; }
  50% { margin-top: 3px; rotate: 3deg; }
}
.tr-flight {
  position: relative;
  width: 220px;
  height: 120px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(#4f9fe0, #a8d8f5);
}
.tr-flight__clouds span {
  position: absolute;
  width: 46px;
  height: 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  animation: tr-cloud 1.1s linear infinite;
}
.tr-flight__clouds span:nth-child(1) { top: 14px; animation-delay: 0s; }
.tr-flight__clouds span:nth-child(2) { top: 40px; animation-delay: -0.35s; width: 30px; }
.tr-flight__clouds span:nth-child(3) { top: 70px; animation-delay: -0.7s; }
.tr-flight__clouds span:nth-child(4) { top: 94px; animation-delay: -0.2s; width: 36px; }
.tr-flight__clouds span:nth-child(5) { top: 26px; animation-delay: -0.85s; width: 24px; }
.tr-flight__clouds span:nth-child(6) { top: 84px; animation-delay: -0.55s; width: 52px; }
@keyframes tr-cloud {
  from { left: 230px; }
  to { left: -60px; }
}
.tr-flight__plane {
  position: absolute;
  left: 50%;
  top: 50%;
  font-size: 44px;
  line-height: 1;
  transform: translate(-50%, -50%) rotate(45deg);
  animation: tr-bob 1.2s ease-in-out infinite;
}
@keyframes tr-bob {
  0%, 100% { margin-top: -3px; }
  50% { margin-top: 3px; }
}
.tr-magic {
  position: relative;
  width: 160px;
  height: 160px;
}
.tr-magic__ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px dashed #c9a7ff;
  box-shadow: 0 0 18px rgba(167, 128, 255, 0.7), inset 0 0 18px rgba(167, 128, 255, 0.5);
  animation: tr-spin 3s linear infinite;
}
.tr-magic__ring--inner {
  inset: 24px;
  border: 2px dotted #ffd86b;
  box-shadow: 0 0 12px rgba(255, 216, 107, 0.6);
  animation-direction: reverse;
  animation-duration: 2s;
}
@keyframes tr-spin {
  to { rotate: 360deg; }
}
.tr-magic__door {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 34px;
  height: 52px;
  border-radius: 17px 17px 3px 3px;
  translate: -50% -50%;
  background: radial-gradient(circle at 50% 40%, #fffbe6 0%, #ffe28a 35%, #b78cff 100%);
  box-shadow: 0 0 24px #ffe28a;
  animation: tr-glow 1.2s ease-in-out infinite;
}
@keyframes tr-glow {
  0%, 100% { scale: 1; opacity: 0.9; }
  50% { scale: 1.12; opacity: 1; }
}
.tr-magic__sparks span {
  position: absolute;
  bottom: 10px;
  width: 4px;
  height: 4px;
  background: #fff6c2;
  box-shadow: 0 0 6px #ffe28a;
  animation: tr-rise 1.6s linear infinite;
}
.tr-magic__sparks span:nth-child(1) { left: 20px; animation-delay: 0s; }
.tr-magic__sparks span:nth-child(2) { left: 46px; animation-delay: -0.4s; }
.tr-magic__sparks span:nth-child(3) { left: 70px; animation-delay: -1.1s; }
.tr-magic__sparks span:nth-child(4) { left: 92px; animation-delay: -0.7s; }
.tr-magic__sparks span:nth-child(5) { left: 112px; animation-delay: -1.4s; }
.tr-magic__sparks span:nth-child(6) { left: 134px; animation-delay: -0.2s; }
.tr-magic__sparks span:nth-child(7) { left: 58px; animation-delay: -0.95s; }
.tr-magic__sparks span:nth-child(8) { left: 104px; animation-delay: -0.55s; }
@keyframes tr-rise {
  from { transform: translateY(0); opacity: 0; }
  20% { opacity: 1; }
  to { transform: translateY(-140px); opacity: 0; }
}
.scene-tr--magic {
  background: radial-gradient(circle at 50% 45%, #3b2a6b 0%, #120d26 75%);
}
.tr-truck {
  position: relative;
  width: 240px;
  height: 130px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(#8fd0ff 0%, #c9ecff 60%, #8a8f99 61%, #5d626b 100%);
}
.tr-truck__lines span {
  position: absolute;
  left: 0;
  height: 2px;
  width: 60px;
  background: rgba(255, 255, 255, 0.9);
  animation: tr-speed 0.35s linear infinite;
}
.tr-truck__lines span:nth-child(1) { top: 50px; animation-delay: 0s; }
.tr-truck__lines span:nth-child(2) { top: 66px; animation-delay: -0.12s; width: 40px; }
.tr-truck__lines span:nth-child(3) { top: 84px; animation-delay: -0.22s; }
.tr-truck__lines span:nth-child(4) { top: 98px; animation-delay: -0.06s; width: 30px; }
.tr-truck__lines span:nth-child(5) { top: 112px; animation-delay: -0.3s; width: 50px; }
@keyframes tr-speed {
  from { translate: 260px 0; }
  to { translate: -80px 0; }
}
/* 卡車：0–0.9 秒從左邊衝到右邊出去 */
.tr-truck__car {
  position: absolute;
  top: 46px;
  left: -70px;
  font-size: 54px;
  line-height: 1;
  transform: scaleX(-1);
  animation: tr-truck-run 0.9s cubic-bezier(0.55, 0, 0.9, 0.6) forwards;
}
@keyframes tr-truck-run {
  from { left: -70px; }
  to { left: 260px; }
}
.tr-truck__swoosh {
  position: absolute;
  top: 14px;
  left: 50%;
  translate: -50% 0;
  font-size: 22px;
  font-weight: 900;
  font-style: italic;
  color: #fff;
  text-shadow: 2px 2px 0 #e25a4a, -1px -1px 0 #1f2937;
  opacity: 0;
  animation: tr-pop-in 0.9s ease-out 0.15s forwards;
}
@keyframes tr-pop-in {
  0% { opacity: 0; scale: 0.6; }
  30% { opacity: 1; scale: 1.15; }
  100% { opacity: 1; scale: 1; }
}
/* 0.85 秒畫面一閃白，之後換成異世界的天空 */
.tr-truck__flash {
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: 0;
  animation: tr-flash 1.6s ease-out 0.85s forwards;
}
@keyframes tr-flash {
  0% { opacity: 0; }
  12% { opacity: 1; background: #fff; }
  100% { opacity: 1; background: radial-gradient(circle at 50% 50%, #fff7d6 0%, #b6e0ff 55%, #7fb3e8 100%); }
}
.tr-truck__stars {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 90px;
  height: 90px;
  translate: -50% -50%;
  opacity: 0;
  animation: tr-show 0.3s ease-out 1.2s forwards, tr-spin 2s linear 1.2s infinite;
}
.tr-truck__stars span {
  position: absolute;
  font-size: 18px;
  line-height: 1;
}
.tr-truck__stars span:nth-child(1) { left: 36px; top: 0; }
.tr-truck__stars span:nth-child(2) { left: 72px; top: 26px; }
.tr-truck__stars span:nth-child(3) { left: 58px; top: 68px; }
.tr-truck__stars span:nth-child(4) { left: 12px; top: 68px; }
.tr-truck__stars span:nth-child(5) { left: 0; top: 26px; }
@keyframes tr-show {
  to { opacity: 1; }
}
</style>
