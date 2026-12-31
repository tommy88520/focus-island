<template>
  <!-- 立體實景：蓋在 2D 地圖上面，走路方式一樣，拖曳可以轉頭看。引擎在 three/engine.ts、每張地圖在 three/worlds/ -->
  <div ref="rootRef" class="absolute inset-0 z-20 overflow-hidden bg-[#1a2030]" @click.stop>
    <canvas ref="canvasRef" data-cursor="grab" class="block h-full w-full" style="touch-action: none" @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd" @wheel.prevent="onWheel" />

    <div class="pointer-events-none absolute inset-x-2 top-2 z-10 !flex !flex-nowrap items-start justify-between gap-2">
      <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" @click="emit('close')">← {{ zh ? '回到地圖' : 'Back to map' }}</button>
      <div class="!flex !flex-nowrap gap-2">
        <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" :disabled="!view" :title="zh ? '換視角（V）' : 'Change view (V)'" @click="nextCamera">🎥 {{ cameraName }}</button>
        <button type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-3 text-xs" :disabled="!view" @click="toggleNight">{{ night ? (zh ? '☀️ 白天' : '☀️ Day') : zh ? '🌙 晚上' : '🌙 Night' }}</button>
      </div>
    </div>

    <!-- 買東西的面板（跟 2D 地圖同一家店、同一個錢包） -->
    <div v-if="shop" class="pixel-panel absolute left-1/2 z-20 w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3" :class="isTouch ? 'top-16' : 'bottom-3'">
      <div class="!flex !flex-nowrap items-start justify-between gap-2">
        <p class="!mb-0 text-sm font-black">🛍️ {{ shop.name[locale] }}</p>
        <button type="button" class="pixel-btn -mr-2 -mt-1 h-11 w-11 shrink-0 !p-0 text-sm" :aria-label="zh ? '關閉' : 'Close'" @click="closeShop">✕</button>
      </div>
      <p class="!mb-0 text-[11px] font-bold text-[color:var(--px-accent-dark)] dark:!text-amber-300">「{{ shop.call[locale] }}」</p>
      <p class="!mb-2 mt-1 text-[11px] font-bold text-[color:var(--px-muted)]">🪙 {{ t.seatScene.coinsLeft(prefs.coins) }}</p>
      <div class="space-y-1.5">
        <button
          v-for="item in shop.items"
          :key="item.id"
          type="button"
          class="pixel-btn pixel-btn--primary h-auto min-h-11 w-full !flex-nowrap justify-between gap-2 px-3 py-1.5 text-left text-xs"
          :disabled="prefs.coins < item.price"
          @click="buyItem(item)"
        >
          <span>{{ item.emoji }} {{ item.name[locale] }}</span>
          <span class="shrink-0">🪙 {{ item.price }}</span>
        </button>
      </div>
      <p v-if="shop.items.every((item) => prefs.coins < item.price)" class="!mb-0 mt-2 text-[11px] text-[color:var(--px-muted)]">{{ t.seatScene.notEnoughCoins }}</p>
    </div>

    <p v-if="toast" class="pixel-panel pointer-events-none absolute left-1/2 top-16 z-10 !mb-0 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 px-3 py-1.5 text-center text-xs font-bold">{{ toast }}</p>

    <!-- 上車、逛逛、坐下、站起來 -->
    <div v-if="view && (actions.length || sitting !== null || riding !== null) && !(shop && !isTouch)" class="pointer-events-none absolute inset-x-0 bottom-3 z-10 !flex flex-col items-center justify-end gap-2 px-3" :class="isTouch && riding === null ? 'pl-36' : ''">
      <button v-if="riding !== null" type="button" class="pixel-btn pointer-events-auto h-11 whitespace-nowrap px-5 text-sm" @click="getOff">🚏 {{ zh ? '下車' : 'Get off' }}{{ isTouch ? '' : '（E）' }}</button>
      <template v-else-if="sitting === null">
        <button v-for="(a, i) in actions" :key="a.key" type="button" class="pixel-btn pixel-btn--primary pointer-events-auto h-11 max-w-full whitespace-nowrap px-5 text-sm" @click="a.go()">{{ a.text }}{{ isTouch || i ? '' : '（E）' }}</button>
      </template>
      <p v-else-if="!locked" class="pixel-panel !mb-0 px-3 py-2 text-center !text-[11px] font-bold leading-snug">{{ zh ? '坐好了，按下面的「入座」開始專注；走路就站起來' : 'Seated. Press start below to focus, or walk to stand up' }}</p>
    </div>

    <p v-if="view && hint && sitting === null && !toast && !shop" class="pixel-panel pointer-events-none absolute left-1/2 top-16 z-10 !mb-0 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 px-3 py-1.5 text-center !text-[11px] font-bold leading-snug">
      {{ isTouch ? (zh ? '搖桿走路，鏡頭跟著轉；滑動看旁邊，兩指放大縮小，🎥 換視角' : 'Stick to walk, the camera turns with you; swipe to look, pinch to zoom, 🎥 to change view') : zh ? '方向鍵／WASD 走路，鏡頭跟著轉；拖曳看旁邊，滾輪放大縮小，V 換視角' : 'Arrows or WASD to walk, the camera turns with you; drag to look, scroll to zoom, V to change view' }}
    </p>

    <div
      v-if="isTouch && view && riding === null"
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
      <div v-if="!view" class="absolute inset-0 !flex flex-col items-center justify-center gap-2 bg-[#1a2030] px-6 text-center text-amber-100">
        <p class="!mb-0 text-lg font-black">{{ emoji }} {{ title }}</p>
        <p class="!mb-0 text-xs font-bold opacity-80">{{ failed ? (zh ? '這台裝置的瀏覽器開不了 3D 畫面' : 'This browser cannot show 3D graphics') : zh ? '正在走進去…' : 'Stepping inside…' }}</p>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import type { ShopItem } from 'src/pages/index/pixel/pixelWorld';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { localPoint } from 'src/pages/index/composables/sceneFullscreen';
import { lookColors, type AvatarColors } from 'src/pages/index/pixel/pixelArt';
import type { CityShop, CityView3d } from 'src/pages/index/pixel/city';
import { CAMERA_MODES, createView, type CameraMode, type View, type World } from 'src/pages/index/three/engine';

// 每張地圖另外一包，進去那張才下載
const WORLDS: Record<CityView3d['id'], () => Promise<{ world: World }>> = {
  inari: () => import('src/pages/index/three/worlds/inari'),
  jiufen: () => import('src/pages/index/three/worlds/jiufen'),
  miyajima: () => import('src/pages/index/three/worlds/miyajima'),
  aquarium: () => import('src/pages/index/three/worlds/aquarium'),
  ninenzaka: () => import('src/pages/index/three/worlds/ninenzaka'),
  nara: () => import('src/pages/index/three/worlds/nara'),
  sapporo: () => import('src/pages/index/three/worlds/sapporo'),
  hakodate: () => import('src/pages/index/three/worlds/hakodate'),
  kanazawa: () => import('src/pages/index/three/worlds/kanazawa'),
  alishan: () => import('src/pages/index/three/worlds/alishan'),
  yehliu: () => import('src/pages/index/three/worlds/yehliu'),
  taroko: () => import('src/pages/index/three/worlds/taroko'),
  shifen: () => import('src/pages/index/three/worlds/shifen'),
  xiaoliuqiu: () => import('src/pages/index/three/worlds/xiaoliuqiu'),
  startrain: () => import('src/pages/index/three/worlds/startrain'),
  canalcity: () => import('src/pages/index/three/worlds/canalcity'),
  cloudisles: () => import('src/pages/index/three/worlds/cloudisles'),
  nakasu: () => import('src/pages/index/three/worlds/nakasu'),
  magic: () => import('src/pages/index/three/worlds/magic'),
  giantwood: () => import('src/pages/index/three/worlds/giantwood'),
  shuri: () => import('src/pages/index/three/worlds/shuri'),
  beihai: () => import('src/pages/index/three/worlds/beihai'),
  yokohama: () => import('src/pages/index/three/worlds/yokohama'),
  osaka: () => import('src/pages/index/three/worlds/osaka'),
  qingjing: () => import('src/pages/index/three/worlds/qingjing'),
  miaoli: () => import('src/pages/index/three/worlds/miaoli'),
  gaomei: () => import('src/pages/index/three/worlds/gaomei'),
  skytower: () => import('src/pages/index/three/worlds/skytower'),
  airship: () => import('src/pages/index/three/worlds/airship'),
  zhaori: () => import('src/pages/index/three/worlds/zhaori'),
  tatala: () => import('src/pages/index/three/worlds/tatala'),
  jiuqu: () => import('src/pages/index/three/worlds/jiuqu'),
};

export interface Seat3d {
  mine: boolean;
  // 別人坐著：他的樣子；空的 null
  other: AvatarColors | null;
}
const props = defineProps<{ world: CityView3d['id']; night: boolean; title: string; emoji: string; seats: Seat3d[]; locked: boolean; shops: readonly CityShop[]; holding: () => string | null }>();
const emit = defineEmits<{ close: []; sit: [index: number]; stand: []; askLeave: []; buy: [item: ShopItem, shop: number] }>();

const { locale, t } = useLocale();
const zh = locale.value === 'zh-TW';
const prefs = usePlayerPrefs();
const rootRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const stickRef = ref<HTMLDivElement | null>(null);
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const night = ref(props.night);
const failed = ref(false);
const hint = ref(true);
const view = shallowRef<View | null>(null);
let gone = false;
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

// ── 坐下：坐的是 2D 地圖同一個座位 ──
const near = ref<number | null>(null);
const sitting = ref<number | null>(null);
function sitDown(index: number | null): void {
  if (index === null || !view.value) return;
  sitting.value = index;
  view.value.sit(index);
  emit('sit', index);
}
// ── 買東西：走到攤子旁邊按「逛逛」 ──
const nearShop = ref<number | null>(null);
const shopOpen = ref(false);
const shop = computed(() => (shopOpen.value && nearShop.value !== null ? props.shops[nearShop.value] ?? null : null));
const toast = ref('');
let toastTimer = 0;
function show(text: string, ms = 2600): void {
  toast.value = text;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.value = '';
  }, ms);
}
function closeShop(): void {
  shopOpen.value = false;
}
function buyItem(item: ShopItem): void {
  if (nearShop.value === null || prefs.value.coins < item.price) return;
  emit('buy', item, nearShop.value);
  shopOpen.value = false;
  show(`${item.emoji} ${t.value.seatScene.yummy}`);
}

// ── 搭車：車停著的時候才能上；下車會回到上車的地方 ──
const nearRide = ref<number | null>(null);
const riding = ref<number | null>(null);
function getOn(index: number): void {
  if (!view.value) return;
  riding.value = index;
  held.clear();
  stickUp();
  view.value.ride(index);
  show(zh ? '坐好囉！等一下就開車，拖曳可以轉頭看' : 'All aboard! Departing soon — drag to look around', 4200);
}
function getOff(): void {
  riding.value = null;
  view.value?.ride(null);
}
const actions = computed(() => {
  const list: { key: string; text: string; go: () => void }[] = [];
  const ride = nearRide.value === null ? undefined : view.value?.rides()[nearRide.value];
  const at = nearRide.value;
  if (ride && at !== null) list.push({ key: 'ride', text: `${ride.emoji} ${ride.title[locale.value]}`, go: () => getOn(at) });
  const s = nearShop.value === null ? undefined : props.shops[nearShop.value];
  if (s && !shopOpen.value) list.push({ key: 'shop', text: `🛍️ ${s.name[locale.value]}`, go: () => { shopOpen.value = true; } });
  if (near.value !== null) list.push({ key: 'sit', text: `🪑 ${zh ? '坐下' : 'Sit down'}`, go: () => sitDown(near.value) });
  return list;
});

// 座位被別人坐走、或伺服器換掉我的座位：站起來
watch(
  () => (sitting.value === null ? true : !!props.seats[sitting.value]?.mine),
  (mine) => {
    if (mine) return;
    void nextTick(() => {
      if (sitting.value === null || props.seats[sitting.value]?.mine) return;
      sitting.value = null;
      view.value?.sit(null);
      emit('stand');
    });
  },
);
// 按「入座」：已經坐著，或就在空位旁邊
function seatForFocus(): number | null {
  if (riding.value !== null) getOff();
  if (sitting.value === null) sitDown(view.value?.nearSeat() ?? null);
  return sitting.value;
}
defineExpose({ seatForFocus });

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
    if (shopOpen.value) closeShop();
    else emit('close');
    return;
  }
  if (event.code === 'KeyV') {
    if (!event.repeat) nextCamera();
    return;
  }
  if (event.code === 'KeyE' || event.code === 'Space') {
    // 焦點在按鈕上：空白鍵是按那顆按鈕
    if (target?.closest('button')) return;
    event.preventDefault();
    if (event.repeat || sitting.value !== null) return;
    if (riding.value !== null) getOff();
    else if (!shopOpen.value) actions.value[0]?.go();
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

async function start(): Promise<void> {
  try {
    const { world } = await WORLDS[props.world]();
    if (gone || !canvasRef.value) return;
    view.value = createView(
      canvasRef.value,
      {
        input,
        colors: () => lookColors(prefs.value.hair, prefs.value.shirt, prefs.value),
        night: night.value,
        mobile: isTouch,
        onExit: () => emit('close'),
        seatAt: (i) => props.seats[i]?.other ?? null,
        onNearSeat: (i) => {
          near.value = i;
        },
        onNearShop: (i) => {
          nearShop.value = i;
          shopOpen.value = false;
        },
        onNearRide: (i) => {
          nearRide.value = i;
        },
        holding: () => props.holding(),
        locked: () => props.locked,
        onAskLeave: () => {
          release();
          stickUp();
          emit('askLeave');
        },
        onStand: () => {
          sitting.value = null;
          emit('stand');
        },
      },
      world,
    );
  } catch {
    failed.value = true;
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', release);
  // 先讓「正在走上參道」畫出來，再開始蓋場景（手機要一兩秒）
  timers = [
    window.setTimeout(() => {
      void start();
    }, 80),
    window.setTimeout(() => {
      hint.value = false;
    }, 9000),
  ];
});
onBeforeUnmount(() => {
  gone = true;
  timers.forEach((id) => window.clearTimeout(id));
  window.clearTimeout(toastTimer);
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
