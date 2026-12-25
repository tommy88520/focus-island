<template>
  <!-- 千本鳥居的立體實景：蓋在 2D 地圖上面，走路方式一樣，拖曳可以轉頭看。場景在 three/inari.ts -->
  <div ref="rootRef" class="absolute inset-0 z-20 overflow-hidden bg-[#1b2a1e]" @click.stop>
    <canvas ref="canvasRef" class="block h-full w-full" style="touch-action: none" @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd" @wheel.prevent="onWheel" />

    <div class="pointer-events-none absolute inset-x-2 top-2 z-10 !flex !flex-nowrap items-start justify-between gap-2">
      <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" @click="emit('close')">← {{ zh ? '回到地圖' : 'Back to map' }}</button>
      <div class="!flex !flex-nowrap gap-2">
        <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" :disabled="!view" :title="zh ? '換視角（V）' : 'Change view (V)'" @click="nextCamera">🎥 {{ cameraName }}</button>
        <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" :disabled="!view" @click="toggleNight">{{ night ? (zh ? '☀️ 白天' : '☀️ Day') : zh ? '🌙 晚上' : '🌙 Night' }}</button>
      </div>
    </div>

    <p v-if="view && hint" class="pixel-panel pointer-events-none absolute left-1/2 top-16 z-10 !mb-0 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 px-3 py-1.5 text-center !text-[11px] font-bold leading-snug">
      {{ isTouch ? (zh ? '搖桿走路，鏡頭跟著轉；滑動看旁邊，兩指放大縮小，🎥 換視角' : 'Stick to walk, the camera turns with you; swipe to look, pinch to zoom, 🎥 to change view') : zh ? '方向鍵／WASD 走路，鏡頭跟著轉；拖曳看旁邊，滾輪放大縮小，V 換視角' : 'Arrows or WASD to walk, the camera turns with you; drag to look, scroll to zoom, V to change view' }}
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
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { localPoint } from 'src/pages/index/composables/sceneFullscreen';
import { lookColors } from 'src/pages/index/pixel/pixelArt';
import { CAMERA_MODES, createInari, type CameraMode, type InariView } from 'src/pages/index/three/inari';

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

// ── 換視角 ──
const CAMERA_NAMES: Record<CameraMode, [string, string]> = { back: ['背後', 'Behind'], first: ['第一人稱', 'First person'], side: ['側面', 'Side'], high: ['高空', 'Overhead'] };
const cameraMode = ref<CameraMode>('back');
const cameraName = computed(() => CAMERA_NAMES[cameraMode.value][zh ? 0 : 1]);
function nextCamera(): void {
  cameraMode.value = CAMERA_MODES[(CAMERA_MODES.indexOf(cameraMode.value) + 1) % CAMERA_MODES.length] ?? 'back';
  view.value?.setCamera(cameraMode.value);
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
  if (event.code === 'KeyV') {
    if (!event.repeat) nextCamera();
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
// 兩根手指：拉開放大、捏合縮小
const touches = new Map<number, { x: number; y: number }>();
function pinchSize(): number {
  const [a, b] = [...touches.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
function dragStart(event: PointerEvent): void {
  if (!canvasRef.value) return;
  const at = localPoint(canvasRef.value, event.clientX, event.clientY);
  touches.set(event.pointerId, { x: at.x, y: at.y });
  canvasRef.value.setPointerCapture(event.pointerId);
}
function dragMove(event: PointerEvent): void {
  const from = touches.get(event.pointerId);
  if (!canvasRef.value || !from) return;
  const at = localPoint(canvasRef.value, event.clientX, event.clientY);
  const before = pinchSize();
  touches.set(event.pointerId, { x: at.x, y: at.y });
  if (touches.size === 1) view.value?.look(((at.x - from.x) / at.width) * 3.6, ((at.y - from.y) / at.height) * 1.8);
  else if (before > 0) view.value?.zoom(before / Math.max(1, pinchSize()));
}
function dragEnd(event: PointerEvent): void {
  touches.delete(event.pointerId);
}
function onWheel(event: WheelEvent): void {
  view.value?.zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.003));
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
