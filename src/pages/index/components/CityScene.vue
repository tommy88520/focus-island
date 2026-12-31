<template>
  <!-- 台灣各城市的指標地圖（獨立地圖，從台北車站搭高鐵過來）：每個城市的場地、美術在 pixel/ 底下的城市檔，這裡是共用的玩法——
       走路、坐下專注、買小吃、抽籤、看地標介紹、搭車回台北或去別的城市；同房間在這裡的人看得到彼此 -->
  <div class="relative">
    <div
      ref="containerRef"
      class="scene-box relative h-[calc(100dvh-235px)] sm:h-[calc(100dvh-262px)] min-h-[320px] w-full overflow-hidden rounded-[3px] outline-none lg:h-[calc(100dvh-262px)] lg:min-h-[460px]"
      :style="{ touchAction: 'pan-y', background: floorNow?.background ?? city.background }"
      tabindex="0"
    >
      <canvas ref="canvasRef" class="block h-full w-full" @click="handleClick" @pointermove="handleHover" />

      <ProfileCard v-if="profilePerson" :person="profilePerson" @close="profilePerson = null" @whisper="whisperTo" />

      <!-- 店家、攤位：買東西 -->
      <div v-if="shop" class="pixel-panel absolute bottom-3 left-1/2 z-10 w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3" @click.stop>
        <p class="!mb-0 text-sm font-black">🛍️ {{ shop.name[locale] }}</p>
        <p class="!mb-0 mt-0.5 text-[11px] font-bold text-[color:var(--px-accent-dark)] dark:!text-amber-300">「{{ shop.call[locale] }}」</p>
        <p class="!mb-2 mt-1 text-[11px] font-bold text-[color:var(--px-muted)]">🪙 {{ t.seatScene.coinsLeft(prefs.coins) }}</p>
        <div class="space-y-1.5">
          <button
            v-for="item in shop.items"
            :key="item.id"
            type="button"
            class="pixel-btn pixel-btn--primary h-auto min-h-10 w-full !flex-nowrap justify-between gap-2 px-3 py-1.5 text-left text-xs"
            :disabled="prefs.coins < item.price"
            @click="buy(item)"
          >
            <span>{{ item.emoji }} {{ item.name[locale] }}</span>
            <span class="shrink-0">🪙 {{ item.price }}</span>
          </button>
        </div>
        <p v-if="shop.items.every((item) => prefs.coins < item.price)" class="!mb-0 mt-2 text-[11px] text-[color:var(--px-muted)]">{{ t.seatScene.notEnoughCoins }}</p>
      </div>

      <!-- 抽籤 -->
      <div v-else-if="fortuneOpen && city.fortune" class="pixel-panel absolute bottom-3 left-1/2 z-10 w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3 text-center" @click.stop>
        <p class="!mb-1 text-sm font-black">🙏 {{ city.fortune.title[locale] }}</p>
        <p v-if="fortune" class="!mb-2 text-xs font-bold leading-relaxed">
          <span class="text-[color:var(--px-accent-dark)] dark:!text-amber-300">{{ fortune.rank[locale] }}</span>&nbsp;&nbsp;{{ fortune.text[locale] }}
        </p>
        <p v-else class="!mb-2 text-[11px] text-[color:var(--px-muted)]">{{ city.fortune.hint[locale] }}</p>
        <button type="button" class="pixel-btn pixel-btn--primary h-9 px-5 text-xs" :disabled="fortuneCooldown" @click="drawFortune">{{ fortune ? city.fortune.again[locale] : city.fortune.draw[locale] }}</button>
      </div>

      <!-- 立體實景：走到入口跳出按鈕 -->
      <div v-else-if="view3dNear" class="pixel-panel absolute bottom-3 left-1/2 z-10 w-[min(20rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3 text-center" @click.stop>
        <p class="!mb-1 text-sm font-black">{{ view3dNear.emoji }} {{ view3dNear.title[locale] }}</p>
        <p class="!mb-2 text-[11px] leading-relaxed text-[color:var(--px-muted)]">{{ view3dNear.text[locale] }}</p>
        <button type="button" class="pixel-btn pixel-btn--primary h-11 px-6 text-sm" :disabled="view3dLoading" @click="openView3d">{{ view3dLoading ? (locale === 'zh-TW' ? '載入中…' : 'Loading…') : (locale === 'zh-TW' ? '走進去' : 'Step inside') }}</button>
      </div>

      <!-- 地標介紹 -->
      <div v-else-if="info" class="pixel-panel absolute bottom-3 left-1/2 z-10 w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3" @click.stop>
        <div class="!flex !flex-nowrap items-start justify-between gap-2">
          <p class="!mb-1 text-sm font-black">📍 {{ info.title[locale] }}</p>
          <button type="button" class="text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="closeInfo">
            <q-icon name="close" size="18px" />
          </button>
        </div>
        <p class="!mb-0 text-xs leading-relaxed">{{ info.text[locale] }}</p>
      </div>

      <!-- 試煉塔：報名處領證、電梯選樓層 -->
      <div v-else-if="deskOpen" class="pixel-panel absolute bottom-3 left-1/2 z-10 w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 px-4 py-3 text-center" @click.stop>
        <p class="!mb-1 text-sm font-black">🎫 {{ locale === 'zh-TW' ? '挑戰者報名處' : 'Challenger Registration' }}</p>
        <p class="!mb-2 text-xs leading-relaxed">{{ locale === 'zh-TW' ? '塔裡一共五層，每層都有一道關卡。領了證就能搭電梯上樓；過了的關不用重來。' : 'Five floors, one trial on each. Take a card and the lift will carry you up; a trial once passed stays passed.' }}</p>
        <button type="button" class="pixel-btn pixel-btn--primary h-10 px-5 text-xs" @click="passTrial('card')">{{ locale === 'zh-TW' ? '領挑戰者證' : 'Take the card' }}</button>
      </div>
      <TowerLiftPanel v-else-if="stationOpen && city.floors" :floors="city.floors" :current="floorIndex" :passed="prefs.tower.passed" @ride="rideTo" @leave="emit('leave')" />

      <!-- 車站：回台北、去別的城市 -->
      <!-- 城市越來越多：三欄排整齊（只放城市名），太高就在面板裡捲 -->
      <div v-else-if="stationOpen" class="pixel-panel absolute bottom-3 left-1/2 z-10 max-h-[calc(100%-4.5rem)] w-[min(26rem,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto px-2.5 pb-2.5 pt-3 text-center" @click.stop>
        <p class="!mb-2 !text-[11px] font-black">{{ lineEmoji }} {{ t.city.stationPrompt(city.station.name[locale]) }}</p>
        <!-- 站多了：可以搜尋（中英文都行），上面一排是最近去過的 -->
        <input v-if="otherCities.length > 9" v-model="stopQuery" type="search" class="pixel-field mb-2 h-9 w-full px-3 text-left text-xs" :placeholder="t.stopSearch.placeholder" autocomplete="off" enterkeyhint="search" />
        <template v-if="recentCities.length">
          <p class="!mb-1 text-left !text-[10px] font-black opacity-70">{{ t.stopSearch.recent }}</p>
          <div class="mb-2 grid grid-cols-3 gap-1.5">
            <button v-for="other in recentCities" :key="other.id" type="button" class="pixel-btn h-8 min-w-0 whitespace-nowrap px-1.5 text-[11px]" :title="other.stop[locale]" @click="emit('go', other.id)"><span class="block min-w-0 truncate">{{ other.emoji }} {{ shortStop(other) }}</span></button>
          </div>
        </template>
        <div class="grid grid-cols-3 gap-1.5">
          <template v-if="!stopQuery">
            <button v-if="city.country" type="button" class="pixel-btn pixel-btn--primary col-span-3 h-9 whitespace-nowrap px-3 text-xs" @click="emit('go', 'airport')">✈️ {{ t.city.flyHome }}</button>
            <button v-else type="button" class="pixel-btn pixel-btn--primary col-span-3 h-9 whitespace-nowrap px-3 text-xs" @click="emit('leave')">{{ hiddenHere ? '🌀' : '🚉' }} {{ t.city.backToTaipei }}</button>
          </template>
          <button v-for="other in shownCities" :key="other.id" type="button" class="pixel-btn h-8 min-w-0 whitespace-nowrap px-1.5 text-[11px]" :title="other.stop[locale]" @click="emit('go', other.id)"><span class="block min-w-0 truncate">{{ other.emoji }} {{ shortStop(other) }}</span></button>
          <p v-if="stopQuery && !shownCities.length" class="col-span-3 !mb-0 py-1 text-xs opacity-70">{{ t.stopSearch.none }}</p>
        </div>
      </div>

      <!-- 機場的出境口：飛去國外的城市 -->
      <div v-else-if="gateOpen && city.gate" class="pixel-panel absolute bottom-3 left-1/2 z-10 max-h-[calc(100%-4.5rem)] w-[min(26rem,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto px-2.5 pb-2.5 pt-3 text-center" @click.stop>
        <p class="!mb-2 !text-[11px] font-black">✈️ {{ t.city.gatePrompt(city.gate.name[locale]) }}</p>
        <template v-for="g in flightGroups" :key="g.key">
          <p class="!mb-1 !mt-1.5 text-left !text-[10px] font-black text-[color:var(--px-muted)]">{{ g.title }}</p>
          <div class="grid grid-cols-3 gap-1.5">
            <button v-for="dest in g.dests" :key="dest.city.id" type="button" class="pixel-btn pixel-btn--primary h-9 min-w-0 whitespace-nowrap px-1.5 text-[11px]" :title="dest.city.stop[locale]" @click="emit('go', dest.city.id)"><span class="block min-w-0 truncate">{{ shortStop(dest.city).length > (locale === 'zh-TW' ? 4 : 8) ? '' : dest.icon }} {{ shortStop(dest.city) }}</span></button>
          </div>
        </template>
      </div>

      <!-- 碼頭：搭船去別的有碼頭的地圖（基隆港 ↔ 離島） -->
      <div v-else-if="pierOpen && city.pier" class="pixel-panel absolute bottom-3 left-1/2 z-10 max-h-[calc(100%-4.5rem)] w-[min(26rem,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto px-2.5 pb-2.5 pt-3 text-center" @click.stop>
        <p class="!mb-2 !text-[11px] font-black">🛳️ {{ t.city.pierPrompt(city.pier.name[locale]) }}</p>
        <div class="grid grid-cols-2 gap-1.5">
          <button v-for="dest in pierCities" :key="dest.id" type="button" class="pixel-btn pixel-btn--primary h-9 min-w-0 whitespace-nowrap px-1.5 text-xs" :title="dest.stop[locale]" @click="emit('go', dest.id)"><span class="block min-w-0 truncate">{{ dest.emoji }} {{ shortStop(dest) }}</span></button>
        </div>
      </div>

      <!-- 試煉塔：現在這層的關卡和進度 -->
      <div v-if="floorNow" class="pixel-panel pointer-events-none absolute left-2 top-14 z-[5] max-w-[min(17rem,calc(100%-1rem))] px-2.5 py-1.5">
        <p class="!mb-0 !text-[11px] font-black leading-snug">{{ floorNow.no }}F {{ TRIAL_TEXT[floorNow.trial].name[locale] }} {{ prefs.tower.passed.includes(floorNow.trial) ? '✅' : '' }}</p>
        <p v-if="!prefs.tower.passed.includes(floorNow.trial)" class="!mb-0 !text-[10px] font-bold leading-snug text-[color:var(--px-muted)]">{{ TRIAL_TEXT[floorNow.trial].todo[locale] }}{{ trialProgress }}</p>
      </div>
      <component
        :is="view3dComp"
        v-if="view3dComp && view3dOpen"
        ref="view3dRef"
        :world="view3dOpen.id"
        :night="isNight()"
        :title="view3dOpen.title[locale]"
        :emoji="view3dOpen.emoji"
        :seats="view3dSeats"
        :locked="disabled"
        :shops="city.shops"
        :holding="heldEmoji"
        @buy="buyIn3d"
        @close="closeView3d"
        @sit="sitAt"
        @stand="standIn3d"
        @ask-leave="askToLeave(null)"
      />
      <!-- 電梯過場 -->
      <Transition name="lift">
        <div v-if="lifting" class="absolute inset-0 z-20 !flex items-center justify-center bg-[#1c1830] text-center">
          <p class="!mb-0 text-lg font-black text-amber-200">🛗 {{ lifting }}</p>
        </div>
      </Transition>

      <div
        v-if="isTouch"
        ref="stickRef"
        class="pixel-panel absolute bottom-8 left-8 h-24 w-24 !rounded-full stick-pad"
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
    </div>
    <SceneHint :text="isTouch ? city.hintTouch[locale] : city.hintDesktop[locale]" />

    <LeaveFocusDialog v-model="leaveConfirmOpen" @confirm="confirmLeave" @hide="afterFocusEnds = null" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Component } from 'vue';
import type { MyPosition, Reader, RemotePlayer, ProfilePerson, WhisperId } from 'src/pages/index/composables/useLibrarySocket';
import { createPositionSync, createRemoteView, remoteColors, remoteLabel, type ShownRemote } from 'src/pages/index/sceneRemotes';
import type { Seat } from 'src/pages/index/components/SeatGrid.vue';
import { useLocale } from 'src/composables/useLocale';
import { localPoint } from 'src/pages/index/composables/sceneFullscreen';
import SceneHint from 'src/pages/index/components/SceneHint.vue';
import LeaveFocusDialog from 'src/pages/index/components/LeaveFocusDialog.vue';
import ProfileCard from 'src/pages/index/components/ProfileCard.vue';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { usePomodoroStore } from 'src/stores/pomodoro';
import { eventNow } from 'src/pages/index/eventClock';
import { SECRET_PUSH_S, STARTRAIN_DAY_MIN, STAR_ARRIVE, blueLantern, callStarTrain, giantwoodStampsLeft, openRoot, rootHole, secretLock } from 'src/pages/index/secrets';
import { Notify } from 'quasar';
import { AVATAR_SIZE, getAvatarFrame, lookColors, readerColors, SEATED_ROWS } from 'src/pages/index/pixel/pixelArt';
import { px, seeded, pillTextWidth, fillPillText, canvasDpr, drawLayer, layerCanvas } from 'src/pages/index/pixel/pixelUtil';
import { rememberScene, takeArrival } from 'src/pages/index/shareLocation';
import { pickSeatSpot } from 'src/pages/index/seatPick';
import { SHOP_ITEM_EMOJI, type ShopItem, type ShopItemId } from 'src/pages/index/pixel/pixelWorld';
import { drawRoadVehicle } from 'src/pages/index/pixel/miaokouArt';
import type { CityDef, CityFloor, CityId, CityInfo, CityView3d, DrawCtx, Rect } from 'src/pages/index/pixel/city';
import { CITY_META, type CityMeta } from 'src/pages/index/pixel/cityMeta';
import { CITY_ORDER, COUNTRIES, COUNTRY_NAMES } from 'src/pages/index/pixel/city';
import { drawLanternPosts, lunarSeason, lunarStringLights } from 'src/pages/index/pixel/lunar';
import TowerLiftPanel from 'src/pages/index/components/TowerLiftPanel.vue';
import { TOWER_GOLEM_MIN, TOWER_SUMMIT_MIN, TOWER_TRIALS, TRIAL_TEXT, type TowerTrial } from 'src/pages/index/tower';
import { BONUS_ID } from 'src/composables/useDailyQuests';
import { drawXmasTree, isXmasSeason } from 'src/pages/index/pixel/xmas';

const props = defineProps<{
  city: CityDef;
  seats: Seat[];
  selectedSeatId: string | null;
  disabled: boolean;
  getMateAtSeat: (seatId: string) => Reader | null | undefined;
  remotePlayers: Record<string, RemotePlayer>;
  // 從「選地圖」直接進某個立體實景
  enter3d?: CityView3d['id'] | null;
}>();
const emit = defineEmits<{ entered3d: []; leave: []; go: [city: CityId]; select: [seatId: string]; 'end-focus': []; position: [position: MyPosition]; whisper: [to: string, phrase: WhisperId] }>();

const { t, locale } = useLocale();
const prefs = usePlayerPrefs();

// ── 場地（格，1 格 = 16px）──
const T = 16;
// 換城市時元件會用 key 重建，city 不會中途換掉
const city = props.city;
const W = city.W;
const H = city.H;
const SEATS = city.seats;
const lineEmoji = CITY_META[city.id].hidden ? '🌀' : city.line === 'red' || city.line === 'metro' ? '🚇' : city.line === 'tra' || city.line === 'jr' ? '🚆' : city.line === 'airport' ? '🚈' : city.line === 'flight' ? '✈️' : '🚄';
// 城市間的面板只放城市名（括號裡的景點、轉乘說明在台北車站的路線圖上看得到），三欄才放得下
const shortStop = (c: CityMeta) => c.stop[locale.value].replace(/（.*）$| \(.*\)$/, '');
// 車站只列同一國的城市（台灣的高鐵、台鐵；日本的 JR）
// 隱藏地圖不列；人在隱藏地圖裡，車站只有一顆回台北
const hiddenHere = !!CITY_META[city.id].hidden;
const otherCities = computed<CityMeta[]>(() => (hiddenHere ? [] : (CITY_ORDER as readonly CityId[]).filter((id) => id !== city.id && !CITY_META[id].hidden && CITY_META[id].country === city.country).map((id) => CITY_META[id])));
// 車站面板的搜尋（中英文的站名、地圖名都比對）、最近去過的（旅行護照的章，照最後一次來的時間）
const stopQuery = ref('');
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const shownCities = computed<CityMeta[]>(() => {
  const q = norm(stopQuery.value);
  if (!q) return otherCities.value;
  return otherCities.value.filter((c) => [c.stop['zh-TW'], c.stop['en-US'], c.title['zh-TW'], c.title['en-US'], c.id].some((s) => norm(s).includes(q)));
});
const recentCities = computed<CityMeta[]>(() => {
  if (stopQuery.value || otherCities.value.length <= 9) return [];
  const stamps = prefs.value.stamps;
  return otherCities.value
    .filter((c) => stamps[c.id])
    .sort((a, b) => (stamps[b.id]?.last ?? 0) - (stamps[a.id]?.last ?? 0))
    .slice(0, 3);
});
// 機場出境口能飛去的國外城市：兩個城市以上的國家一組（日本、美國），只有一個城市的國家併成「其他國家」，按鈕上放國旗
const flightGroups = computed(() => {
  const byCountry = COUNTRIES.map((country) => ({ country, cities: (CITY_ORDER as readonly CityId[]).map((id) => CITY_META[id]).filter((c) => c.country === country) }));
  const groups: { key: string; title: string; dests: { city: CityMeta; icon: string }[] }[] = byCountry
    .filter((g) => g.cities.length > 1)
    .map((g) => ({ key: g.country, title: `${COUNTRY_NAMES[g.country].flag} ${COUNTRY_NAMES[g.country][locale.value]}`, dests: g.cities.map((city) => ({ city, icon: city.emoji })) }));
  const singles = byCountry.filter((g) => g.cities.length === 1).flatMap((g) => g.cities.map((city) => ({ city, icon: COUNTRY_NAMES[g.country].flag })));
  if (singles.length) groups.push({ key: 'other', title: t.value.city.otherCountries, dests: singles });
  return groups;
});

// 碼頭能去的地方：其他有碼頭的地圖
const pierCities = computed<CityMeta[]>(() => (CITY_ORDER as readonly CityId[]).filter((id) => id !== city.id && CITY_META[id].pier && !CITY_META[id].hidden).map((id) => CITY_META[id]));

// 12 月：這張地圖有指定位置就放一棵聖誕樹（擋路）
const XMAS = isXmasSeason() && city.xmasTree ? city.xmasTree : null;
const LUNAR = lunarSeason() && city.lunarSpot ? city.lunarSpot : null;

// ── 樓層（只有試煉塔有）：同一個座標系裡的不同區塊，me.y 落在哪個 span 就是哪一層 ──
const WHOLE: Rect = { x0: 0, y0: 0, x1: W, y1: H };
const floorIndex = ref(0);
const floorNow = computed<CityFloor | null>(() => city.floors?.[floorIndex.value] ?? null);
const floorOf = (y: number) => Math.max(0, city.floors?.findIndex((f) => y >= f.span[0] && y < f.span[1]) ?? 0);
const hasPassed = (id: TowerTrial) => prefs.value.tower.passed.includes(id);
const floorOpen = (i: number) => {
  const needs = city.floors?.[i]?.needs;
  return !needs || hasPassed(needs);
};
const lifting = ref('');
const deskOpen = ref(false);

const inRect = (x: number, y: number, r: Rect) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
const blocked = (x: number, y: number) =>
  x < 0.5 || x > W - 0.5 || y < 0.5 || y > H - 0.5 ||
  city.solid.some((r) => inRect(x, y, r)) ||
  SEATS.some((s) => Math.abs(x - s.x) < 0.42 && Math.abs(y - s.y) < 0.4) ||
  (city.blocked?.(x, y) ?? false) ||
  (city.gates?.some((g) => !hasPassed(g.until) && inRect(x, y, g.at)) ?? false) ||
  (XMAS !== null && Math.abs(x - XMAS.x) < 1.6 && y > XMAS.y - 0.9 && y < XMAS.y + 0.2);

// ── 點別人的名牌 ──
const profilePerson = ref<ProfilePerson | null>(null);
function pickPerson(x: number, y: number): boolean {
  const remote = shownRemotes.find((o) => Math.abs(x - o.x) < 0.6 && y > o.y - 1.4 && y < o.y + 0.4);
  if (remote) {
    profilePerson.value = { ...remote.remote };
    return true;
  }
  for (let i = 0; i < SEATS.length; i += 1) {
    const spot = SEATS[i];
    const seat = props.seats[i];
    const mate = seat ? props.getMateAtSeat(seat.id) : null;
    if (spot && mate && Math.abs(x - spot.x) < 0.6 && y > spot.y - 1.4 && y < spot.y + 0.6) {
      profilePerson.value = { ...mate };
      return true;
    }
  }
  return false;
}
function whisperTo(to: string, phrase: WhisperId): void {
  if (to) emit('whisper', to, phrase);
  profilePerson.value = null;
}
const syncPosition = createPositionSync((pos) => emit('position', pos));
const viewRemotes = createRemoteView();
let shownRemotes: ShownRemote[] = [];

const containerRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const stickRef = ref<HTMLDivElement | null>(null);
const isTouch = ref(false);

// ── 現在站在哪裡前面：車站 > 抽籤 > 店家（同時只開一個面板）；地標介紹是點了才開 ──
const shopAt = ref<number | null>(null);
const fortuneOpen = ref(false);
const stationOpen = ref(false);
watch(stationOpen, (open) => {
  if (!open) stopQuery.value = '';
});
const gateOpen = ref(false);
const pierOpen = ref(false);
const info = ref<CityInfo | null>(null);
// 買完東西：先走開才會再跳出同一家
let shopLock: number | null = null;
const shop = computed(() => (shopAt.value !== null ? city.shops[shopAt.value] ?? null : null));

// ── 自己 ──
const me = { x: city.station.arrive.x, y: city.station.arrive.y, facing: 'down' as 'up' | 'down' | 'left' | 'right', moving: false, walkClock: 0 };
let stationLock = true;
let seatedIndex: number | null = null;
let walkTarget: number | null = null;
let stuckFor = 0;
const keys = new Set<string>();
const stick = { x: 0, y: 0 };
const knob = ref({ x: 0, y: 0 });
let stickPointer: number | null = null;

// 買到的東西拿在手上 3 分鐘（別人也看得到）
const HOLD_ITEM_S = 180;
let heldItem: { id: ShopItemId; until: number } | null = null;
function heldItemNow(): ShopItemId | null {
  if (heldItem && performance.now() / 1000 > heldItem.until) heldItem = null;
  return heldItem?.id ?? null;
}
// 頭上冒出的一句話（老闆的招呼、自己的「好吃！」）
const bubbles = new Map<string, { text: string; until: number }>();
function say(key: string, text: string, seconds = 2.6): void {
  bubbles.set(key, { text, until: performance.now() / 1000 + seconds });
}

function buy(item: ShopItem): void {
  if (prefs.value.coins < item.price) return;
  prefs.value.coins -= item.price;
  heldItem = { id: item.id, until: performance.now() / 1000 + HOLD_ITEM_S };
  if (shopAt.value !== null) say(`shop:${shopAt.value}`, t.value.seatScene.vendorThanks);
  say('me', `${item.emoji} ${t.value.seatScene.yummy}`, 2);
  shopLock = shopAt.value;
  shopAt.value = null;
  containerRef.value?.focus({ preventScroll: true });
}

// ── 抽籤 ──
const fortune = ref<{ rank: { 'zh-TW': string; 'en-US': string }; text: { 'zh-TW': string; 'en-US': string } } | null>(null);
const fortuneCooldown = ref(false);
function drawFortune(): void {
  const list = city.fortune?.fortunes ?? [];
  if (fortuneCooldown.value || !list.length) return;
  fortune.value = list[Math.floor(Math.random() * list.length)] ?? null;
  fortuneCooldown.value = true;
  window.setTimeout(() => {
    fortuneCooldown.value = false;
  }, 2500);
}

// ── 立體實景：按了才下載 three.js；開著的時候 2D 地圖停下來，人留在入口 ──
// 站在哪個入口旁邊、現在開著哪一個（一張地圖可以有好幾個）
const view3dNear = shallowRef<CityView3d>();
const view3dOpen = shallowRef<CityView3d>();
const view3dLoading = ref(false);
const view3dComp = shallowRef<Component>();
let gone = false;
async function openView3d(): Promise<void> {
  const spot = view3dNear.value;
  if (!spot || view3dLoading.value || view3dComp.value || props.disabled) return;
  view3dLoading.value = true;
  keys.clear();
  try {
    const mod = await import('src/pages/index/components/View3D.vue');
    if (!gone && !props.disabled) {
      view3dOpen.value = spot;
      view3dComp.value = mod.default;
    }
  } catch {
    Notify.create({ message: locale.value === 'zh-TW' ? '立體實景載入失敗，重新整理再試一次' : 'Could not load the 3D view. Refresh and try again.', color: 'negative', position: 'top' });
  }
  view3dLoading.value = false;
}
// 從「選地圖」直接進來：人先站到那個入口，離開 3D 就在那裡
function enterFromPicker(): void {
  const id = props.enter3d;
  if (!id) return;
  emit('entered3d');
  const spot = city.view3d?.find((v) => v.id === id);
  if (!spot || props.disabled) return;
  seatedIndex = null;
  walkTarget = null;
  shopAt.value = null;
  info.value = null;
  me.x = spot.at.x;
  me.y = spot.at.y;
  me.facing = 'up';
  stationLock = false;
  if (city.floors) floorIndex.value = floorOf(me.y);
  view3dNear.value = spot;
  void openView3d();
}
// 3D 裡的長椅就是 2D 的座位：坐下、站起來、別人坐著都照這邊的
const view3dRef = ref<{ seatForFocus: () => number | null } | null>(null);
const view3dSeats = computed(() =>
  SEATS.map((_, i) => {
    const state = seatState(i);
    const mate = props.seats[i] ? props.getMateAtSeat(props.seats[i]?.id ?? '') : null;
    return { mine: state === 'me', other: mate && state !== 'me' ? readerColors(mate) : state === 'taken' ? TAKEN_COLORS : null };
  }),
);
// 在 3D 裡站起來：2D 的人回到入口
function standIn3d(): void {
  seatedIndex = null;
  if (!view3dOpen.value) return;
  me.x = view3dOpen.value.at.x;
  me.y = view3dOpen.value.at.y;
  me.facing = 'up';
}
// 在 3D 的攤子買東西：同一個錢包，東西一樣拿 3 分鐘（別人在 2D 地圖上也看得到）
function buyIn3d(item: ShopItem): void {
  if (prefs.value.coins < item.price) return;
  prefs.value.coins -= item.price;
  heldItem = { id: item.id, until: performance.now() / 1000 + HOLD_ITEM_S };
}
function heldEmoji(): string | null {
  const item = heldItemNow();
  return item ? SHOP_ITEM_EMOJI[item] : null;
}
function closeView3d(): void {
  view3dComp.value = undefined;
  keys.clear();
  containerRef.value?.focus({ preventScroll: true });
}

function closeInfo(): void {
  info.value = null;
  containerRef.value?.focus({ preventScroll: true });
}

function input(): { x: number; y: number } {
  const x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) || stick.x;
  const y = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0) || stick.y;
  return { x, y };
}

const TAKEN_COLORS = { hair: '#6b7280', hairLight: '#8b93a1', shirt: '#94a3b8', shirtShade: '#6f7d91' };
function seatState(i: number): 'empty' | 'me' | 'mate' | 'taken' {
  const seat = props.seats[i];
  if (!seat) return 'taken';
  if (props.selectedSeatId === seat.id) return 'me';
  if (props.getMateAtSeat(seat.id)) return 'mate';
  return seat.available ? 'empty' : 'taken';
}

function sitAt(i: number): void {
  const seat = props.seats[i];
  const spot = SEATS[i];
  if (!seat || !spot) return;
  seatedIndex = i;
  walkTarget = null;
  me.x = spot.x;
  me.y = spot.y;
  me.facing = spot.facing;
  shopAt.value = null;
  info.value = null;
  if (props.selectedSeatId !== seat.id) emit('select', seat.id);
}

function seatForFocus(): string | null {
  if (view3dComp.value) {
    const at = view3dRef.value?.seatForFocus() ?? null;
    return at === null ? null : (props.seats[at]?.id ?? null);
  }
  const i = seatedIndex ?? walkTarget ?? nearestSeat();
  const seat = i === null ? undefined : props.seats[i];
  const spot = i === null ? undefined : SEATS[i];
  if (i === null || !seat || !spot || (seatState(i) !== 'empty' && seatState(i) !== 'me')) return null;
  seatedIndex = i;
  walkTarget = null;
  me.x = spot.x;
  me.y = spot.y;
  me.facing = spot.facing;
  return seat.id;
}

function positionForShare(): { x: number; y: number } {
  return { x: me.x, y: me.y };
}

defineExpose({ seatForFocus, positionForShare });

// 站起來：往座位面向的反方向（椅子後面）退一步，退不了就往下
function standUp(): void {
  const spot = seatedIndex === null ? null : SEATS[seatedIndex];
  seatedIndex = null;
  if (!spot) return;
  const off = spot.facing === 'up' ? [0, 0.9] : spot.facing === 'down' ? [0, -0.9] : spot.facing === 'left' ? [0.9, 0] : [-0.9, 0];
  for (const [dx, dy] of [off, [0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]] as [number, number][]) {
    if (!blocked(spot.x + dx, spot.y + dy)) {
      me.x = spot.x + dx;
      me.y = spot.y + dy;
      return;
    }
  }
  me.x = spot.x;
  me.y = spot.y + 0.9;
}

// 座位前面走過去坐的那一點（跟 standUp 一樣的方向）
function seatApproach(i: number): { x: number; y: number } {
  const spot = SEATS[i];
  if (!spot) return { x: me.x, y: me.y };
  const off = spot.facing === 'up' ? [0, 0.9] : spot.facing === 'down' ? [0, -0.9] : spot.facing === 'left' ? [0.9, 0] : [-0.9, 0];
  const [dx = 0, dy = 0] = off;
  return blocked(spot.x + dx, spot.y + dy) ? { x: spot.x, y: spot.y + 0.9 } : { x: spot.x + dx, y: spot.y + dy };
}

function nearestSeat(): number | null {
  let best: number | null = null;
  let bestDist = 1.6;
  SEATS.forEach((_, i) => {
    const a = seatApproach(i);
    const d = Math.hypot(me.x - a.x, me.y - a.y);
    if (d < bestDist && seatState(i) === 'empty') {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

function updateWalk(dt: number): void {
  if (lifting.value) return;
  if (props.disabled && seatedIndex === null) {
    const mine = props.seats.findIndex((s) => s.id === props.selectedSeatId);
    if (mine >= 0) sitAt(mine);
  }
  let { x, y } = input();
  if (seatedIndex !== null) {
    if ((x === 0 && y === 0) || props.disabled) return;
    standUp();
  }
  if (x === 0 && y === 0 && walkTarget !== null) {
    const a = seatApproach(walkTarget);
    x = a.x - me.x;
    y = a.y - me.y;
    if (Math.hypot(x, y) < 0.2 || stuckFor > 0.5) {
      const target = walkTarget;
      walkTarget = null;
      stuckFor = 0;
      if (seatState(target) === 'empty') sitAt(target);
      return;
    }
  } else if (x !== 0 || y !== 0) {
    walkTarget = null;
  }
  me.moving = x !== 0 || y !== 0;
  if (me.moving) {
    const length = Math.hypot(x, y);
    const nx = me.x + (x / length) * 4.2 * dt;
    const ny = me.y + (y / length) * 4.2 * dt;
    const bx = me.x;
    const by = me.y;
    // 站的地方變成不能走（宮島漲潮淹到沙灘）就不擋，讓人走得出來
    const stuck = blocked(me.x, me.y);
    const inMap = (x: number, y: number) => x >= 0.5 && x <= W - 0.5 && y >= 0.5 && y <= H - 0.5;
    if (stuck ? inMap(nx, me.y) : !blocked(nx, me.y)) me.x = nx;
    if (stuck ? inMap(me.x, ny) : !blocked(me.x, ny)) me.y = ny;
    stuckFor = walkTarget !== null && Math.hypot(me.x - bx, me.y - by) < 0.01 ? stuckFor + dt : 0;
    me.facing = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    me.walkClock += dt;
    if (info.value) info.value = null;
    // 走樓梯換層（擂台 ↔ 頂樓）
    if (city.floors) floorIndex.value = floorOf(me.y);
  }
  // 站在哪裡前面就打開哪個面板：車站 > 抽籤 > 店家
  const atStation = floorNow.value ? floorNow.value.lifts.some((l) => (!l.after || hasPassed(l.after)) && Math.hypot(me.x - l.x, me.y - l.y) < (floorNow.value?.fog ? 1 : 1.4)) : Math.hypot(me.x - city.station.x, me.y - city.station.y) < 1.4;
  if (!atStation) stationLock = false;
  stationOpen.value = atStation && !stationLock;
  gateOpen.value = !stationOpen.value && !!city.gate && Math.hypot(me.x - city.gate.x, me.y - city.gate.y) < 1.6;
  pierOpen.value = !stationOpen.value && !gateOpen.value && !!city.pier && Math.hypot(me.x - city.pier.x, me.y - city.pier.y) < 1.6;
  fortuneOpen.value = !stationOpen.value && !gateOpen.value && !pierOpen.value && !!city.fortune && inRect(me.x, me.y, city.fortune.at);
  if (!fortuneOpen.value) fortune.value = null;
  view3dNear.value = props.disabled || stationOpen.value ? undefined : city.view3d?.find((v) => Math.hypot(me.x - v.at.x, me.y - v.at.y) < 1.3);
  deskOpen.value = !stationOpen.value && !!city.desk && !hasPassed('card') && inRect(me.x, me.y, city.desk);
  if (floorNow.value?.trial === 'maze' && !hasPassed('maze')) {
    const exit = floorNow.value.lifts[1];
    if (exit && Math.hypot(me.x - exit.x, me.y - exit.y) < 1) passTrial('maze');
  }
  const here = city.shops.findIndex((s) => inRect(me.x, me.y, s.at));
  if (here !== shopLock) shopLock = null;
  const next = !stationOpen.value && !gateOpen.value && !pierOpen.value && !fortuneOpen.value && here >= 0 && here !== shopLock ? here : null;
  if (next !== null && next !== shopAt.value) say(`shop:${next}`, city.shops[next]?.call[locale.value] ?? '');
  shopAt.value = next;
}

// ── 祕密出口（CityDef.secret）：站在那塊區域往指定方向推 SECRET_PUSH_S 秒；能不能去看 secrets.ts ──
const pomodoro = usePomodoroStore();
let secretPush = 0;
let secretFired = false;
let secretHintAt = -99;
const SECRETS = city.secret ? [city.secret].flat() : [];
// 要先繞一圈的（神木）：累計繞了多少角度，走太遠就重來
const CIRCLE = SECRETS.find((s) => s.circle)?.circle;
let circleTurn = 0;
let circleAngle: number | null = null;
function secretNotice(message: string): void {
  const now = performance.now() / 1000;
  if (now - secretHintAt < 6) return;
  secretHintAt = now;
  Notify.create({ message, color: 'deep-purple-7', position: 'top', timeout: 5000 });
}
function updateCircle(): void {
  if (!CIRCLE) return;
  const dx = me.x - CIRCLE.x;
  const dy = me.y - CIRCLE.y;
  if (seatedIndex !== null || Math.hypot(dx, dy) > CIRCLE.r) {
    circleTurn = 0;
    circleAngle = null;
    return;
  }
  const a = Math.atan2(dy, dx);
  if (circleAngle !== null) circleTurn += Math.atan2(Math.sin(a - circleAngle), Math.cos(a - circleAngle));
  circleAngle = a;
  if (Math.abs(circleTurn) < Math.PI * 2) return;
  circleTurn = 0;
  if (rootHole() > 0) return;
  const left = giantwoodStampsLeft(prefs.value.stamps);
  if (left === 0) {
    openRoot();
    secretHintAt = -99;
    secretNotice(t.value.city.secretRootOpen);
  } else secretNotice(t.value.city.secretRoot(left));
}
// 藍色天燈飄到頭上（十分）：達成條件就叫星空列車下來，車到了才出發；中途走開就不載
const LANTERN = SECRETS.find((s) => s.lantern);
let starLeft: number | null = null;
function updateLantern(dt: number): void {
  if (!LANTERN || secretFired || props.disabled) return;
  const here = seatedIndex === null && inRect(me.x, me.y, LANTERN.at);
  if (starLeft !== null) {
    starLeft -= dt;
    if (starLeft > 0) return;
    starLeft = null;
    if (!here) return;
    secretFired = true;
    emit('go', LANTERN.to);
    return;
  }
  const lamp = here ? blueLantern(eventNow()) : null;
  if (!lamp || Math.abs(lamp.x - me.x) > 1) return;
  if (pomodoro.bestDayMinutes < STARTRAIN_DAY_MIN) {
    secretNotice(t.value.city.secretLantern((Math.floor(pomodoro.bestDayMinutes / 6) / 10).toFixed(1)));
    return;
  }
  starLeft = STAR_ARRIVE + 0.8;
  callStarTrain(me.x);
  secretHintAt = -99;
  secretNotice(t.value.city.secretLanternOpen);
}
function updateSecret(dt: number): void {
  updateCircle();
  updateLantern(dt);
  const sec = SECRETS.find((s) => !s.lantern && inRect(me.x, me.y, s.at));
  if (seatedIndex !== null || props.disabled) return;
  if (!sec) {
    secretPush = 0;
    return;
  }
  const { x, y } = input();
  const pushing = sec.push === 'up' ? y < -0.5 : sec.push === 'down' ? y > 0.5 : sec.push === 'left' ? x < -0.5 : x > 0.5;
  if (!pushing) {
    secretPush = Math.max(0, secretPush - dt * 2);
    return;
  }
  secretPush += dt;
  if (secretPush < SECRET_PUSH_S || secretFired) return;
  secretPush = 0;
  const lock = secretLock(sec.to, { streak: pomodoro.currentStreak, now: eventNow(), stamps: prefs.value.stamps });
  if (lock === 'open') {
    secretFired = true;
    emit('go', sec.to);
    return;
  }
  if (lock === 'quiet') return;
  secretNotice('hoursLeft' in lock ? t.value.city.secretFlight(lock.hoursLeft) : 'piersLeft' in lock ? t.value.city.secretPiers(lock.piersLeft) : t.value.city.secretStreak(lock.streakLeft));
}

// ── 試煉塔的關卡（規則在 tower.ts）──
function passTrial(id: TowerTrial): void {
  if (hasPassed(id)) return;
  prefs.value.tower = { ...prefs.value.tower, passed: TOWER_TRIALS.filter((x) => x === id || hasPassed(x)) };
  deskOpen.value = false;
  Notify.create({ message: TRIAL_TEXT[id].done[locale.value], color: 'amber-9', position: 'top', timeout: 5000 });
  containerRef.value?.focus({ preventScroll: true });
}
const questsAllDone = computed(() => prefs.value.quest.day === pomodoro.todayKey && prefs.value.quest.done.includes(BONUS_ID));
const towerMin = computed(() => prefs.value.stamps[city.id]?.min ?? 0);
const trialProgress = computed(() => {
  const trial = floorNow.value?.trial;
  if (trial === 'golem') return `（${Math.min(TOWER_GOLEM_MIN, prefs.value.tower.golemMin)}/${TOWER_GOLEM_MIN}）`;
  if (trial === 'summit') return `（${Math.min(TOWER_SUMMIT_MIN, towerMin.value)}/${TOWER_SUMMIT_MIN}）`;
  return '';
});
if (city.floors) {
  watch(
    () => [floorNow.value?.trial, prefs.value.tower.golemMin, pomodoro.isRunning, questsAllDone.value, towerMin.value] as const,
    ([trial, golemMin, running, quests, total]) => {
      // 番茄鐘結束那一刻的最後一分鐘不一定算得到，停下來時差 1 分也算過
      if (trial === 'golem' && (golemMin >= TOWER_GOLEM_MIN || (!running && golemMin >= TOWER_GOLEM_MIN - 1))) passTrial('golem');
      if (trial === 'arena' && quests) passTrial('arena');
      if (trial === 'summit' && total >= TOWER_SUMMIT_MIN) passTrial('summit');
    },
    { immediate: true },
  );
}
let liftTimers: number[] = [];
function rideTo(i: number): void {
  const floor = city.floors?.[i];
  if (!floor || !floorOpen(i) || lifting.value) return;
  lifting.value = `${floor.no}F ${TRIAL_TEXT[floor.trial].name[locale.value]}`;
  keys.clear();
  stationOpen.value = false;
  liftTimers = [
    window.setTimeout(() => {
      if (seatedIndex !== null) standUp();
      walkTarget = null;
      Object.assign(me, { ...floor.arrive, facing: 'down', moving: false });
      floorIndex.value = i;
      stationLock = true;
      info.value = null;
    }, 350),
    window.setTimeout(() => {
      lifting.value = '';
      containerRef.value?.focus({ preventScroll: true });
    }, 950),
  ];
}

// ── 路人（用時間算的裝飾）：沿著線段來回走 ──
const WALKERS = city.walkers.flatMap((lane, li) =>
  Array.from({ length: lane.count }, (_, i) => {
    const r = seeded(li * 97 + i * 13 + 5);
    const side = (r() - 0.5) * 0.6;
    const horizontal = Math.abs(lane.x1 - lane.x0) >= Math.abs(lane.y1 - lane.y0);
    return {
      lane,
      off: horizontal ? { x: 0, y: side } : { x: side, y: 0 },
      speed: 0.45 + r() * 0.5,
      phase: r(),
      colors: lookColors(Math.floor(r() * 5), Math.floor(r() * 4), { body: r() < 0.5 ? 1 : 0 }),
    };
  }),
);
function walkerPos(w: (typeof WALKERS)[number], seconds: number): { x: number; y: number; facing: 'up' | 'down' | 'left' | 'right' } {
  const { x0, y0, x1, y1 } = w.lane;
  const span = Math.hypot(x1 - x0, y1 - y0) || 1;
  const tt = ((seconds * w.speed) / span + w.phase) % 2;
  const k = tt < 1 ? tt : 2 - tt;
  const forward = tt < 1;
  const dx = (x1 - x0) * (forward ? 1 : -1);
  const dy = (y1 - y0) * (forward ? 1 : -1);
  const facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  return { x: x0 + (x1 - x0) * k + w.off.x, y: y0 + (y1 - y0) * k + w.off.y, facing };
}

// ── 馬路上的車（裝飾）──
const VEHICLE_COLORS = ['#e25a4a', '#f2f2f2', '#3b82f6', '#2bb673', '#f6c945', '#8bd3c7'];
const VEHICLES = city.traffic.flatMap((lane, li) =>
  Array.from({ length: lane.count }, (_, i) => {
    const r = seeded(li * 131 + i * 29 + 7);
    return {
      lane,
      // 每三台一台計程車（以前用亂數抽，種子太接近，每台都抽到計程車）
      kind: (li + i) % 3 === 0 ? ('taxi' as const) : ('scooter' as const),
      speed: 2.4 + r() * 1.8,
      phase: (i + r() * 0.5) / lane.count,
      color: VEHICLE_COLORS[Math.floor(r() * VEHICLE_COLORS.length)] ?? '#e25a4a',
      rider: VEHICLE_COLORS[Math.floor(r() * VEHICLE_COLORS.length)] ?? '#3b82f6',
    };
  }),
);
function vehiclePos(v: (typeof VEHICLES)[number], seconds: number): { x: number; y: number; dir: 1 | -1 } {
  const { x0, x1, y, dir } = v.lane;
  const span = x1 - x0 + 6;
  const k = ((seconds * v.speed) / span + v.phase) % 1;
  return { x: dir > 0 ? x0 - 3 + k * span : x1 + 3 - k * span, y, dir };
}

// ── 光線：照台灣時間，晚上燈會亮（設定裡關掉「場景跟著時間」就照深淺色模式） ──
function isNight(): boolean {
  if (!prefs.value.sceneClock) return document.body.classList.contains('body--dark');
  const hour = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Taipei' }).format(new Date())) % 24;
  return hour >= 18 || hour < 5;
}

// ── 畫 ──
let ctx: CanvasRenderingContext2D | null = null;
let ground: HTMLCanvasElement | null = null;
// 底圖用幾倍畫：畫面放大倍數 × 螢幕像素（變了就重畫），招牌的字和線條才清楚
let groundRes = 1;
let groundFloor = 0;
const view = { scale: 2, ox: 0, oy: 0 };

function paintGround(): HTMLCanvasElement {
  const R = floorNow.value?.rect ?? WHOLE;
  const { canvas, c } = layerCanvas((R.x1 - R.x0) * T, (R.y1 - R.y0) * T, groundRes);
  c?.translate(-R.x0 * T, -R.y0 * T);
  if (c) city.paintGround(c, floorNow.value?.id);
  return canvas;
}

function drawSeated(c: CanvasRenderingContext2D, i: number, d: DrawCtx): void {
  const spot = SEATS[i];
  if (!spot) return;
  const x = Math.round(spot.x * T);
  const y = Math.round(spot.y * T);
  city.drawSeat(c, i, d);
  const state = seatState(i);
  if (state === 'me' && seatedIndex !== i) {
    c.fillStyle = `rgba(251, 191, 36, ${0.35 + Math.sin(d.seconds * 3) * 0.15})`;
    c.fillRect(x - 7, y + 3, 14, 2);
  }
  const occupied = state === 'mate' || state === 'taken' || (state === 'me' && seatedIndex === i);
  if (occupied) {
    const mate = props.seats[i] ? props.getMateAtSeat(props.seats[i]?.id ?? '') : null;
    const colors = state === 'me' ? lookColors(prefs.value.hair, prefs.value.shirt, prefs.value) : mate ? readerColors(mate) : TAKEN_COLORS;
    const sprite = getAvatarFrame(colors, spot.facing, 'idle');
    c.drawImage(sprite, 0, 0, AVATAR_SIZE.w, SEATED_ROWS, x - AVATAR_SIZE.w / 2, y - 2 - SEATED_ROWS, AVATAR_SIZE.w, SEATED_ROWS);
  }
  city.drawSeatFront?.(c, i, d);
}

function drawPerson(c: CanvasRenderingContext2D, x: number, y: number, colors: ReturnType<typeof lookColors>, facing: 'up' | 'down' | 'left' | 'right', moving: boolean, clock: number): void {
  const frame = moving ? (Math.floor(clock / 0.14) % 2 === 0 ? 'walkA' : 'walkB') : 'idle';
  if (city.swim?.(x, y)) {
    drawSwimmer(c, x, y, colors, facing, clock);
    return;
  }
  px(c, 'rgba(0,0,0,0.25)', Math.round(x * T - 5), Math.round(y * T + 3), 10, 2);
  c.drawImage(getAvatarFrame(colors, facing, frame), Math.round(x * T - AVATAR_SIZE.w / 2), Math.round(y * T + 5 - AVATAR_SIZE.h));
}

// 浮潛：泡在水裡只露出頭和肩膀，戴蛙鏡、咬呼吸管，身邊一圈漣漪（看位置算的，別人看到的也一樣）
function drawSwimmer(c: CanvasRenderingContext2D, x: number, y: number, colors: ReturnType<typeof lookColors>, facing: 'up' | 'down' | 'left' | 'right', clock: number): void {
  const bob = Math.round(Math.sin(clock * 2.4) * 0.8);
  const left = Math.round(x * T - AVATAR_SIZE.w / 2);
  const water = Math.round(y * T) + bob;
  const top = water + 9 - AVATAR_SIZE.h;
  c.save();
  c.beginPath();
  c.rect(left - 2, top - 2, AVATAR_SIZE.w + 4, water - top + 2);
  c.clip();
  c.drawImage(getAvatarFrame(colors, facing, 'idle'), left, top);
  c.restore();
  const cx = Math.round(x * T);
  // 蛙鏡（面向畫面才看得到鏡片）＋呼吸管
  const headY = top + 4;
  if (facing !== 'up') {
    const gx = facing === 'left' ? cx - 5 : facing === 'right' ? cx - 1 : cx - 4;
    const gw = facing === 'down' ? 8 : 6;
    px(c, '#0f172a', gx, headY + 3, gw, 3);
    px(c, '#7dd3fc', gx + 1, headY + 4, gw - 2, 1);
  }
  const tubeX = facing === 'left' ? cx + 3 : cx - 5;
  px(c, '#f97316', tubeX, headY - 3, 2, 8);
  px(c, '#fde047', tubeX, headY - 4, 2, 1);
  // 漣漪
  const r = 7 + (clock * 3) % 3;
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(cx, water + 0.5, r, 2.2, 0, 0, Math.PI * 2);
  c.stroke();
  px(c, 'rgba(255,255,255,0.55)', cx - 6, water - 1, 3, 1);
  px(c, 'rgba(255,255,255,0.55)', cx + 4, water, 3, 1);
}

// 名牌不能超出畫面（手機很窄）：東西本身在畫面外就不畫，在畫面內但名牌太寬就往內推
let pillMaxX = Infinity;
const PILL_H = 20;
interface PillBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
// 名牌的框（畫面座標）；東西在畫面外回 null
function pillBox(c: CanvasRenderingContext2D, text: string, cx: number, bottom: number): (PillBox & { cx: number }) | null {
  c.font = '700 12px system-ui, -apple-system, "PingFang TC", sans-serif';
  const width = pillTextWidth(c, text) + 14;
  if (cx < 0 || cx > pillMaxX) return null;
  cx = Math.min(Math.max(cx, width / 2 + 4), pillMaxX - width / 2 - 4);
  return { cx, x0: cx - width / 2, x1: cx + width / 2, y0: bottom - PILL_H, y1: bottom };
}
const boxesHit = (a: PillBox, b: PillBox) => a.x0 < b.x1 + 2 && b.x0 < a.x1 + 2 && a.y0 < b.y1 + 1 && b.y0 < a.y1 + 1;
// 地圖上固定的名牌（車站、店家、座位區…）：照優先順序放，跟已經放好的疊到就往上推，推 2 次還疊就不畫
function placePill(c: CanvasRenderingContext2D, placed: PillBox[], text: string, cx: number, bottom: number, color: string, must = false): void {
  for (let tries = 0; tries < 3; tries += 1) {
    const b = pillBox(c, text, cx, bottom - tries * (PILL_H + 3));
    if (!b) return;
    if (must || !placed.some((p) => boxesHit(p, b))) {
      placed.push(b);
      pill(c, text, cx, b.y1, color);
      return;
    }
  }
}
function pill(c: CanvasRenderingContext2D, text: string, cx: number, bottom: number, color: string): void {
  c.font = '700 12px system-ui, -apple-system, "PingFang TC", sans-serif';
  const width = pillTextWidth(c, text) + 14;
  if (cx < 0 || cx > pillMaxX) return;
  cx = Math.min(Math.max(cx, width / 2 + 4), pillMaxX - width / 2 - 4);
  const height = PILL_H;
  c.fillStyle = 'rgba(15, 23, 42, 0.86)';
  c.beginPath();
  c.roundRect(Math.round(cx - width / 2), Math.round(bottom - height), width, height, height / 2);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  fillPillText(c, text, cx, bottom - height / 2 + 0.5);
}

// 對話泡泡（白底、尖角朝下）
function bubble(c: CanvasRenderingContext2D, text: string, cx: number, bottom: number): void {
  c.font = '700 12px system-ui, -apple-system, "PingFang TC", sans-serif';
  const width = Math.min(220, pillTextWidth(c, text) + 16);
  const height = 22;
  const x = Math.round(cx - width / 2);
  const y = Math.round(bottom - height - 6);
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#3b2a20';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(x, y, width, height, 6);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(cx - 4, y + height);
  c.lineTo(cx, y + height + 6);
  c.lineTo(cx + 4, y + height);
  c.fillStyle = '#ffffff';
  c.fill();
  c.fillStyle = '#3b2a20';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  fillPillText(c, text, cx, y + height / 2 + 0.5);
}

function render(seconds: number): void {
  const canvas = canvasRef.value;
  const container = containerRef.value;
  if (!ctx || !canvas || !container) return;
  const cssW = container.clientWidth;
  const cssH = container.clientHeight;
  pillMaxX = cssW;
  const dpr = canvasDpr();
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const scale = cssW >= 900 ? 3 : 2;
  const follow = (size: number, world: number, at: number) => (world <= size ? (size - world) / 2 : Math.min(0, Math.max(size - world, size / 2 - at)));
  const floor = floorNow.value;
  const R = floor?.rect ?? WHOLE;
  const ox = Math.round((follow(cssW, (R.x1 - R.x0) * T * scale, (me.x - R.x0) * T * scale) - R.x0 * T * scale) * dpr) / dpr;
  // 左上角有一排按鈕：地圖最上緣可以再往下捲一點
  const TOP_PAD = 52;
  const followY = (size: number, world: number, at: number) => (world <= size - TOP_PAD ? (size - world + TOP_PAD) / 2 : Math.min(TOP_PAD, Math.max(size - world, size / 2 - at)));
  // 城市裡高樓多：鏡頭往上偏一點，站在樓下也看得到屋頂
  const oy = Math.round((followY(cssH, (R.y1 - R.y0) * T * scale, (me.y - 2.2 - R.y0) * T * scale) - R.y0 * T * scale) * dpr) / dpr;
  Object.assign(view, { scale, ox, oy });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, oy * dpr);
  if (!ground || scale * dpr !== groundRes || floorIndex.value !== groundFloor) {
    groundRes = scale * dpr;
    groundFloor = floorIndex.value;
    ground = paintGround();
  }
  if (ground) drawLayer(ctx, ground, R.x0 * T, R.y0 * T, (R.x1 - R.x0) * T, (R.y1 - R.y0) * T);
  const c = ctx;
  // 有樓層：只畫這一層的東西，不畫到這層的外面
  const drawn = (y: number) => !floor || (y >= floor.draws[0] && y < floor.draws[1] && !(floor.skip && y > floor.skip[0] && y < floor.skip[1]));
  const seen = (x: number, y: number) => !floor || (inRect(x, y, R) && (!floor.fog || hasPassed(floor.trial) || Math.hypot(x - me.x, y - me.y) < floor.fog));
  c.save();
  if (floor) {
    c.beginPath();
    c.rect(R.x0 * T, R.y0 * T, (R.x1 - R.x0) * T, (R.y1 - R.y0) * T);
    c.clip();
  }
  const d: DrawCtx = { seconds, night: isNight(), ...(floor ? { passed: prefs.value.tower.passed, trial: Math.min(1, prefs.value.tower.golemMin / TOWER_GOLEM_MIN) } : {}) };

  const items: { y: number; draw: () => void }[] = [];
  for (const p of city.props) if (drawn(p.y)) items.push({ y: p.sortY ? p.sortY(d) : p.y, draw: () => p.draw(c, d) });
  if (XMAS) items.push({ y: XMAS.y, draw: () => drawXmasTree(c, XMAS.x * T, XMAS.y * T, 2, seconds) });
  if (LUNAR) items.push({ y: LUNAR.y, draw: () => drawLanternPosts(c, LUNAR.x * T, LUNAR.y * T, LUNAR.w * T, seconds, d.night) });
  SEATS.forEach((spot, i) => {
    if (drawn(spot.y)) items.push({ y: spot.y, draw: () => drawSeated(c, i, d) });
  });
  for (const w of WALKERS) {
    const p = walkerPos(w, seconds);
    if (drawn(p.y)) items.push({ y: p.y, draw: () => drawPerson(c, p.x, p.y, w.colors, p.facing, true, seconds + w.phase) });
  }
  for (const v of VEHICLES) {
    const p = vehiclePos(v, seconds);
    items.push({ y: p.y, draw: () => drawRoadVehicle(c, v.kind, p.x, p.y, p.dir, v.color, v.rider) });
  }
  if (seatedIndex === null) items.push({ y: me.y + 0.35, draw: () => drawPerson(c, me.x, me.y, lookColors(prefs.value.hair, prefs.value.shirt, prefs.value), me.facing, me.moving, me.walkClock) });
  for (const other of shownRemotes) if (drawn(other.y)) items.push({ y: other.y + 0.35, draw: () => drawPerson(c, other.x, other.y, remoteColors(other.remote), other.remote.facing, other.remote.moving, seconds) });
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

  // 晚上：整張地圖調暗偏藍，燈、窗戶再加亮
  if (d.night) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = city.nightTint ?? '#5f6a9c';
    c.fillRect(0, 0, W * T, H * T);
    c.globalCompositeOperation = 'lighter';
    // 會動的燈（船、車）開出地圖時光暈不要畫到地圖外面
    c.beginPath();
    c.rect(0, 0, W * T, H * T);
    c.clip();
    const xmasLights = XMAS ? [{ x: XMAS.x * T, y: XMAS.y * T - 40, r: 56, color: 'rgba(255, 220, 150, 0.3)' }, { x: XMAS.x * T, y: XMAS.y * T - 100, r: 28 + Math.sin(seconds * 3) * 4, color: 'rgba(255, 230, 120, 0.6)' }] : [];
    const lunarLights = LUNAR ? lunarStringLights(LUNAR) : [];
    for (const l of [...city.lights, ...xmasLights, ...lunarLights]) {
      if (!drawn(l.y / T)) continue;
      const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      g.addColorStop(0, l.color ?? 'rgba(255, 210, 140, 0.45)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    c.restore();
  }

  if (floor?.fog) drawFog(c, R, floor.fog, hasPassed(floor.trial), d);
  c.restore();

  // ── 螢幕座標：手上的東西、名牌、泡泡 ──
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const screen = (x: number, y: number) => ({ x: ox + x * T * scale, y: oy + y * T * scale });
  ctx.font = `${Math.round(9 * scale)}px system-ui, "Apple Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const mine = heldItemNow();
  if (mine && seatedIndex === null) {
    const p = screen(me.x + 0.45, me.y - 0.55);
    ctx.fillText(SHOP_ITEM_EMOJI[mine], p.x, p.y);
  }
  for (const other of shownRemotes) {
    if (!other.remote.item || !seen(other.x, other.y)) continue;
    const p = screen(other.x + 0.45, other.y - 0.55);
    ctx.fillText(SHOP_ITEM_EMOJI[other.remote.item], p.x, p.y);
  }
  // 站到車站／出境口／碼頭旁邊時，那幾個名牌往上讓開，才不會跟「我」的名牌疊在一起
  const mp = seatedIndex === null ? screen(me.x, me.y - 1) : null;
  const dodgeMe = (p: { x: number; y: number }, text: string) => {
    if (!mp) return p;
    ctx!.font = '700 12px system-ui, -apple-system, "PingFang TC", sans-serif';
    const w = pillTextWidth(ctx!, text) + 14;
    const meW = pillTextWidth(ctx!, t.value.common.meLabel) + 14;
    return Math.abs(p.x - mp.x) < (w + meW) / 2 + 2 && Math.abs(p.y - mp.y) < 22 ? { x: p.x, y: mp.y - 23 } : p;
  };
  // 地圖縮小（手機）時名牌會擠在一起：車站類一定畫，再來求籤、店家、座位區，疊到的往上推或省略
  const placed: PillBox[] = [];
  for (const at of floor?.lifts.filter((l) => !l.after || hasPassed(l.after)) ?? [city.station]) {
    if (!seen(at.x, at.y)) continue;
    const stationText = floor ? ('after' in at && at.after ? `✨ ${locale.value === 'zh-TW' ? `往 ${floor.no + 1}F` : `To ${floor.no + 1}F`}` : `🛗 ${locale.value === 'zh-TW' ? '登塔電梯' : 'Tower Lift'}`) : `${lineEmoji} ${city.station.name[locale.value]}`;
    const sp = dodgeMe(screen(at.x, at.y - 1.2), stationText);
    placePill(ctx, placed, stationText, sp.x, sp.y, '#fbbf24', true);
  }
  if (city.gate) {
    const gateText = `✈️ ${city.gate.name[locale.value]}`;
    const gp = dodgeMe(screen(city.gate.x, city.gate.y - 1.2), gateText);
    placePill(ctx, placed, gateText, gp.x, gp.y, '#7dd3fc', true);
  }
  if (city.pier) {
    const pierText = `🛳️ ${city.pier.name[locale.value]}`;
    const pp = dodgeMe(screen(city.pier.x, city.pier.y - 1.2), pierText);
    placePill(ctx, placed, pierText, pp.x, pp.y, '#7dd3fc', true);
  }
  if (city.fortune) {
    const fp = screen(city.fortune.label.x, city.fortune.label.y);
    placePill(ctx, placed, `🙏 ${city.fortune.title[locale.value]}`, fp.x, fp.y, '#f2c14e');
  }
  city.shops.forEach((s) => {
    const at = s.label ?? { x: (s.at.x0 + s.at.x1) / 2, y: s.at.y0 };
    if (!seen(at.x, at.y)) return;
    const p = screen(at.x, at.y);
    placePill(ctx!, placed, `🛍️ ${s.name[locale.value]}`, p.x, p.y, '#94a3b8');
  });
  for (const l of city.labels) {
    if (!seen(l.x, l.y)) continue;
    const p = screen(l.x, l.y);
    placePill(ctx, placed, l.text[locale.value], p.x, p.y, l.color);
  }
  if (mp) pill(ctx, floor && hasPassed('summit') ? `🏔️ ${t.value.common.meLabel}` : t.value.common.meLabel, mp.x, mp.y, '#fbbf24');
  for (const other of shownRemotes) {
    if (!seen(other.x, other.y)) continue;
    const op = screen(other.x, other.y - 1);
    pill(ctx, remoteLabel(other), op.x, op.y, '#2dd4bf');
  }
  SEATS.forEach((spot, i) => {
    const mate = props.seats[i] ? props.getMateAtSeat(props.seats[i]?.id ?? '') : null;
    if (!mate || !seen(spot.x, spot.y)) return;
    const p = screen(spot.x, spot.y - 1.4);
    pill(ctx!, mate.displayName, p.x, p.y, '#2dd4bf');
  });
  // 對話泡泡：老闆在店家名牌上方，自己在頭上
  const now = performance.now() / 1000;
  for (const [key, b] of bubbles) {
    if (now > b.until) {
      bubbles.delete(key);
      continue;
    }
    const s = key.startsWith('shop:') ? city.shops[Number(key.slice(5))] : undefined;
    const sAt = s ? s.label ?? { x: (s.at.x0 + s.at.x1) / 2, y: s.at.y0 } : null;
    const at = key === 'me' ? screen(me.x, me.y - 1.6) : sAt ? screen(sAt.x, sAt.y - 1.4) : null;
    if (at) bubble(ctx, b.text, at.x, at.y);
  }
}

// 迷霧：身邊看得清楚，往外越來越濃，上面有幾團慢慢飄的霧；過了關就只剩薄薄一層
function drawFog(c: CanvasRenderingContext2D, R: Rect, radius: number, cleared: boolean, d: DrawCtx): void {
  const rgb = d.night ? '58, 60, 104' : '196, 202, 226';
  const dense = cleared ? 0.22 : 1;
  const x = me.x * T;
  const y = me.y * T;
  const g = c.createRadialGradient(x, y, radius * T * 0.45, x, y, radius * T);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(0.55, `rgba(${rgb}, ${dense * 0.42})`);
  g.addColorStop(1, `rgba(${rgb}, ${dense})`);
  c.fillStyle = g;
  c.fillRect(R.x0 * T, R.y0 * T, (R.x1 - R.x0) * T, (R.y1 - R.y0) * T);
  const puffRgb = d.night ? '92, 96, 150' : '232, 236, 248';
  const span = (R.x1 - R.x0) * T + 160;
  for (let k = 0; k < 16; k += 1) {
    const px0 = R.x0 * T - 80 + ((k * 137 + d.seconds * (4 + (k % 4) * 2)) % span);
    const py0 = (R.y0 + 1.5 + ((k * 5.7) % (R.y1 - R.y0 - 2))) * T;
    const near = Math.min(1, Math.max(0, Math.hypot(px0 - x, py0 - y) / (radius * T) - 0.6));
    const rx = 60 + (k % 5) * 12;
    c.save();
    c.translate(px0, py0);
    c.scale(1, 0.24 + (k % 3) * 0.06);
    const soft = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    soft.addColorStop(0, `rgba(${puffRgb}, ${(cleared ? 0.16 : 0.5) * near})`);
    soft.addColorStop(1, `rgba(${puffRgb}, 0)`);
    c.fillStyle = soft;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }
}

let rafId = 0;
let last = 0;
function frame(time: number): void {
  rafId = requestAnimationFrame(frame);
  const seconds = time / 1000;
  const dt = last ? Math.min(0.05, seconds - last) : 0;
  last = seconds;
  if (!view3dComp.value) {
    updateWalk(dt);
    updateSecret(dt);
  }
  shownRemotes = viewRemotes(props.remotePlayers, city.id, dt);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const item = heldItemNow();
  rememberScene(city.id, positionForShare(), seatedIndex !== null, seconds);
  syncPosition(
    seatedIndex !== null
      ? { x: me.x, y: me.y, facing: me.facing, moving: false, hidden: true, scene: city.id, ...(item ? { item } : {}) }
      : { x: r2(me.x), y: r2(me.y), facing: me.facing, moving: me.moving, scene: city.id, ...(item ? { item } : {}) },
    seconds,
  );
  if (!view3dComp.value) render(seconds);
}

// ── 輸入 ──
const KEY_MAP: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

function ignoreKey(event: KeyboardEvent): boolean {
  const target = event.target instanceof HTMLElement ? event.target : null;
  if (!target || target === containerRef.value) return false;
  if (target.closest('textarea, select, [contenteditable="true"], [role="dialog"]')) return true;
  if (target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'checkbox') return true;
  if (!containerRef.value?.contains(target)) {
    if (event.code !== 'Space' && !KEY_MAP[event.code]) return event.code === 'Enter';
    target.blur();
    containerRef.value?.focus({ preventScroll: true });
    return false;
  }
  return target.closest('button, a') !== null && ['Space', 'Enter'].includes(event.code);
}

const leaveConfirmOpen = ref(false);
let afterFocusEnds: (() => void) | null = null;
let leaveAction: (() => void) | null = null;

function askToLeave(action: (() => void) | null): boolean {
  if (!props.disabled) return false;
  if (!leaveConfirmOpen.value) {
    afterFocusEnds = action;
    leaveConfirmOpen.value = true;
  }
  keys.clear();
  return true;
}

function confirmLeave(): void {
  leaveAction = afterFocusEnds;
  afterFocusEnds = null;
  leaveConfirmOpen.value = false;
  emit('end-focus');
}

watch(
  () => props.disabled,
  (disabled) => {
    // 開始專注：在 3D 裡坐好了就留在 3D，不然回 2D 坐到自己的座位
    if (disabled && view3dComp.value && seatedIndex === null) closeView3d();
    if (disabled) return;
    leaveConfirmOpen.value = false;
    const action = leaveAction;
    leaveAction = null;
    afterFocusEnds = null;
    containerRef.value?.focus({ preventScroll: true });
    action?.();
  },
);

// 站在地標旁邊（1.2 格內）按 E 看介紹
function nearInfo(): CityInfo | null {
  const pad = 1.2;
  return city.infos.find((i) => me.x > i.at.x0 - pad && me.x < i.at.x1 + pad && me.y > i.at.y0 - pad && me.y < i.at.y1 + pad) ?? null;
}

function onKeyDown(event: KeyboardEvent): void {
  if (view3dComp.value) return;
  if (ignoreKey(event) || event.metaKey || event.ctrlKey || event.altKey) return;
  if (props.disabled && (KEY_MAP[event.code] || ['KeyE', 'Space'].includes(event.code))) {
    event.preventDefault();
    if (!event.repeat) askToLeave(null);
    return;
  }
  const dir = KEY_MAP[event.code];
  if (dir) {
    event.preventDefault();
    keys.add(dir);
    return;
  }
  if (event.code === 'KeyE' || event.code === 'Space') {
    event.preventDefault();
    if (view3dNear.value) void openView3d();
    else if (deskOpen.value) passTrial('card');
    else if (stationOpen.value) {
      if (!city.floors) emit('leave');
    }
    else if (fortuneOpen.value) drawFortune();
    else if (seatedIndex !== null) standUp();
    else {
      const seat = nearestSeat();
      if (seat !== null) sitAt(seat);
      else info.value = info.value ? null : nearInfo();
    }
  }
}

function onKeyUp(event: KeyboardEvent): void {
  const dir = KEY_MAP[event.code];
  if (dir) keys.delete(dir);
}

// 點座位：走過去坐；點地標：看介紹；點抽籤的名牌附近：走過去
function handleClick(event: MouseEvent): void {
  containerRef.value?.focus({ preventScroll: true });
  const at = canvasRef.value ? localPoint(canvasRef.value, event.clientX, event.clientY) : null;
  if (!at) return;
  const x = (at.x - view.ox) / view.scale / T;
  const y = (at.y - view.oy) / view.scale / T;
  // 點到這層外面（畫面比地圖大）不算
  if (floorNow.value && !inRect(x, y, floorNow.value.rect)) return;
  if (pickPerson(x, y)) return;
  if (props.disabled) {
    const clicked = pickSeatSpot(SEATS, x, y, (i) => seatState(i) === 'empty');
    if (clicked < 0 || clicked !== seatedIndex) askToLeave(() => handleClick(event));
    return;
  }
  const seat = pickSeatSpot(SEATS, x, y, (i) => seatState(i) === 'empty');
  if (seat >= 0 && seatState(seat) === 'empty') {
    if (seatedIndex !== null) standUp();
    walkTarget = seat;
    return;
  }
  const landmark = city.infos.find((i) => inRect(x, y, i.at));
  if (landmark) info.value = landmark;
}

// 滑鼠移到空位、地標上面：游標換成手指（樣式在 app.scss）
function handleHover(event: PointerEvent): void {
  const canvas = canvasRef.value;
  if (!canvas || event.pointerType !== 'mouse') return;
  const at = localPoint(canvas, event.clientX, event.clientY);
  const x = (at.x - view.ox) / view.scale / T;
  const y = (at.y - view.oy) / view.scale / T;
  const inFloor = !floorNow.value || inRect(x, y, floorNow.value.rect);
  const seat = inFloor && !props.disabled ? pickSeatSpot(SEATS, x, y, (i) => seatState(i) === 'empty') : -1;
  const hit = inFloor && !props.disabled && ((seat >= 0 && seatState(seat) === 'empty') || city.infos.some((i) => inRect(x, y, i.at)));
  canvas.dataset.cursor = hit ? 'pointer' : '';
}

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
  if (askToLeave(null)) return;
  stickPointer = event.pointerId;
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

function clearKeys(): void {
  keys.clear();
}

onMounted(() => {
  ctx = canvasRef.value?.getContext('2d') ?? null;
  isTouch.value = window.matchMedia('(pointer: coarse)').matches;
  // 分享連結：站到朋友旁邊；坐過的位子就坐回去；不然站在車站出口
  const arrival = takeArrival(city.id);
  const mine = props.seats.findIndex((s) => s.id === props.selectedSeatId);
  if (arrival && floorOpen(floorOf(arrival.y))) {
    const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].map(([dx = 0, dy = 0]) => ({ x: arrival.x + dx, y: arrival.y + dy })).find((p) => !blocked(p.x, p.y));
    if (spot) {
      me.x = spot.x;
      me.y = spot.y;
      stationLock = false;
    }
  } else if (mine >= 0) sitAt(mine);
  if (city.floors) floorIndex.value = floorOf(me.y);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);
  containerRef.value?.focus({ preventScroll: true });
  enterFromPicker();
  rafId = requestAnimationFrame(frame);
});
// 已經在這座城市裡選它的 3D
watch(() => props.enter3d, enterFromPicker);

watch(
  () => props.selectedSeatId,
  (id) => {
    if (seatedIndex !== null && props.seats[seatedIndex]?.id !== id) standUp();
  },
);

onBeforeUnmount(() => {
  gone = true;
  cancelAnimationFrame(rafId);
  liftTimers.forEach((id) => window.clearTimeout(id));
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', clearKeys);
});
</script>

<style scoped>
.lift-enter-active,
.lift-leave-active {
  transition: opacity 0.28s;
}
.lift-enter-from,
.lift-leave-to {
  opacity: 0;
}
</style>
