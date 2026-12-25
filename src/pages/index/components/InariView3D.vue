<template>
  <!-- 千本鳥居的立體實景：蓋在 2D 地圖上面，走路方式一樣，拖曳可以轉頭看。場景在 three/inari.ts -->
  <div ref="rootRef" class="absolute inset-0 z-20 overflow-hidden bg-[#1b2a1e]" @click.stop>
    <canvas ref="canvasRef" class="block h-full w-full" style="touch-action: none" @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd" />

    <div class="pointer-events-none absolute inset-x-2 top-2 z-10 !flex !flex-nowrap items-start justify-between gap-2">
      <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" @click="emit('close')">← {{ zh ? '回到地圖' : 'Back to map' }}</button>
      <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" :disabled="!view" @click="toggleNight">{{ night ? (zh ? '☀️ 看白天' : '☀️ Day') : zh ? '🌙 看晚上' : '🌙 Night' }}</button>
    </div>

    <p v-if="view && hint" class="pixel-panel pointer-events-none absolute left-1/2 top-16 z-10 !mb-0 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 px-3 py-1.5 text-center !text-[11px] font-bold leading-snug">
      {{ isTouch ? (zh ? '搖桿走路，在畫面上滑動可以轉頭看' : 'Use the stick to walk, swipe to look around') : zh ? '方向鍵／WASD 走路，按住滑鼠拖曳可以轉頭看' : 'Arrow keys or WASD to walk, drag to look around' }}
    </p>

    <div
      v-if="isTouch && view"
      ref="stickRef"
      class="pixel-panel stick-pad absolute bottom-8 left-8 h-24 w-24 !rounded-full"
      style="touch-action: none"
      @touchstart.prevent
      @touchmove.prevent
      @pointerdown="stickDown"
      @pointermove="stickMove"
      @pointerup="stickUp"
      @pointercancel="stickUp"
    >
      <div
        class="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 rounded-full border-2 border-[color:var(--px-ink)] bg-[color:var(--px-accent)]"
        :style="{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }"
      ></div>
    </div>

    <Transition name="veil">
      <div v-if="!view" class="absolute inset-0 !flex flex-col items-center justify-center gap-2 bg-[#1b2a1e] px-6 text-center text-amber-100">
        <p class="!mb-0 text-lg font-black">⛩️ {{ title }}</p>
        <p class="!mb-0 text-xs font-bold opacity-80">{{ failed ? (zh ? '這台裝置的瀏覽器開不了 3D 畫面' : 'This browser cannot show 3D graphics') : zh ? '正在走上參道…' : 'Walking up the path…' }}</p>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { localPoint } from 'src/pages/index/composables/sceneFullscreen';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { createInari, type InariView } from 'src/pages/index/three/inari';

const props = defineProps<{ night: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

const { locale } = useLocale();
const zh = locale.value === 'zh-TW';
const prefs = usePlayerPrefs();
const rootRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const stickRef = ref<HTMLDivElement | null>(null);
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const night = ref(props.night);
const failed = ref(false);
const hint = ref(true);
const view = shallowRef<InariView | null>(null);
let timers: number[] = [];

function toggleNight(): void {
  night.value = !night.value;
  view.value?.setNight(night.value);
}

// ── 走路：鍵盤、搖桿 ──
const KEYS: Record<string, readonly [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const held = new Set<string>();
const stick = { x: 0, y: 0 };
const knob = ref({ x: 0, y: 0 });
let stickPointer: number | null = null;
function input(): { x: number; y: number } {
  let x = stick.x;
  let y = stick.y;
  for (const code of held) {
    x += KEYS[code]?.[0] ?? 0;
    y += KEYS[code]?.[1] ?? 0;
  }
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
}
function onKeyDown(event: KeyboardEvent): void {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target instanceof HTMLElement ? event.target : null;
  if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
  if (event.code === 'Escape') {
    emit('close');
    return;
  }
  if (!KEYS[event.code]) return;
  event.preventDefault();
  held.add(event.code);
}
const onKeyUp = (event: KeyboardEvent) => held.delete(event.code);
const release = () => held.clear();

function updateStick(event: PointerEvent): void {
  if (!stickRef.value) return;
  const at = localPoint(stickRef.value, event.clientX, event.clientY);
  let x = at.x - at.width / 2;
  let y = at.y - at.height / 2;
  const len = Math.hypot(x, y);
  if (len > 30) {
    x = (x / len) * 30;
    y = (y / len) * 30;
  }
  knob.value = { x, y };
  stick.x = len > 6 ? x / 30 : 0;
  stick.y = len > 6 ? y / 30 : 0;
}
function stickDown(event: PointerEvent): void {
  stickPointer = event.pointerId;
  stickRef.value?.setPointerCapture(event.pointerId);
  updateStick(event);
}
function stickMove(event: PointerEvent): void {
  if (event.pointerId === stickPointer) updateStick(event);
}
function stickUp(): void {
  stickPointer = null;
  stick.x = 0;
  stick.y = 0;
  knob.value = { x: 0, y: 0 };
}

// ── 轉頭看：拖曳（全螢幕把地圖轉 90 度時，座標也要跟著轉，所以用 localPoint） ──
let drag: { id: number; x: number; y: number } | null = null;
function dragStart(event: PointerEvent): void {
  if (!canvasRef.value || drag) return;
  const at = localPoint(canvasRef.value, event.clientX, event.clientY);
  drag = { id: event.pointerId, x: at.x, y: at.y };
  canvasRef.value.setPointerCapture(event.pointerId);
}
function dragMove(event: PointerEvent): void {
  if (!canvasRef.value || drag?.id !== event.pointerId) return;
  const at = localPoint(canvasRef.value, event.clientX, event.clientY);
  view.value?.look(((at.x - drag.x) / at.width) * 3.6, ((at.y - drag.y) / at.height) * 1.8);
  drag = { id: event.pointerId, x: at.x, y: at.y };
}
function dragEnd(event: PointerEvent): void {
  if (drag?.id === event.pointerId) drag = null;
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', release);
  // 先讓「正在走上參道」畫出來，再開始蓋場景（手機要一兩秒）
  timers = [
    window.setTimeout(() => {
      if (!canvasRef.value) return;
      try {
        view.value = createInari(canvasRef.value, { input, colors: () => lookColors(prefs.value.hair, prefs.value.shirt, prefs.value), night: night.value, mobile: isTouch, onExit: () => emit('close') });
      } catch {
        failed.value = true;
      }
    }, 80),
    window.setTimeout(() => {
      hint.value = false;
    }, 9000),
  ];
});
onBeforeUnmount(() => {
  timers.forEach((id) => window.clearTimeout(id));
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', release);
  view.value?.dispose();
});
</script>

<style scoped>
.veil-leave-active {
  transition: opacity 0.7s;
}
.veil-leave-to {
  opacity: 0;
}
</style>
