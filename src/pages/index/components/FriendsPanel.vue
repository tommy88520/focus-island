<template>
  <!-- 好友（地圖左上角、自己家右上角都打得開）：我的好友碼、用碼加好友、別人的邀請、好友清單（去他家） -->
  <div class="pixel-panel absolute inset-x-2 bottom-2 top-2 z-30 !flex flex-col overflow-hidden p-3 sm:left-1/2 sm:right-auto sm:w-[26rem] sm:-translate-x-1/2">
    <div class="!flex !flex-nowrap items-center justify-between gap-2">
      <p class="!mb-0 text-sm font-black">👥 {{ t.friends.title }}</p>
      <button type="button" class="text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="emit('close')">
        <q-icon name="close" size="18px" />
      </button>
    </div>

    <!-- 分頁：好友／本週排行 -->
    <div class="mt-2 grid grid-cols-2 gap-1.5">
      <button type="button" class="pixel-btn h-9 text-xs" :class="{ 'pixel-btn--primary': tab === 'list' }" @click="tab = 'list'">👥 {{ t.friends.tabList }}</button>
      <button type="button" class="pixel-btn h-9 text-xs" :class="{ 'pixel-btn--primary': tab === 'rank' }" @click="tab = 'rank'">🏆 {{ t.friends.tabRank }}</button>
    </div>

    <!-- 排行榜：好友（本週，各自裝置回報）／全服（伺服器記的，本週或今天） -->
    <div v-if="tab === 'rank'" class="mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
      <div class="!flex !flex-nowrap gap-1.5">
        <button type="button" class="pixel-btn h-9 min-w-0 flex-1 px-1 text-xs" :class="{ 'pixel-btn--active': rankScope === 'friends' }" @click="rankScope = 'friends'">👥 {{ t.friends.scopeFriends }}</button>
        <button type="button" class="pixel-btn h-9 min-w-0 flex-1 px-1 text-xs" :class="{ 'pixel-btn--active': rankScope === 'global' }" @click="showGlobal(rankPeriod)">🌏 {{ t.friends.scopeGlobal }}</button>
        <template v-if="rankScope === 'global'">
          <button type="button" class="pixel-btn h-9 min-w-0 flex-1 px-1 text-xs" :class="{ 'pixel-btn--active': rankPeriod === 'week' }" @click="showGlobal('week')">{{ t.friends.periodWeek }}</button>
          <button type="button" class="pixel-btn h-9 min-w-0 flex-1 px-1 text-xs" :class="{ 'pixel-btn--active': rankPeriod === 'day' }" @click="showGlobal('day')">{{ t.friends.periodDay }}</button>
        </template>
      </div>

      <!-- 全服 -->
      <template v-if="rankScope === 'global'">
        <p class="!mb-1 text-[11px] font-bold text-[color:var(--px-muted)]">{{ t.friends.globalHint }}</p>
        <div v-if="globalState.status === 'loading'" class="pixel-field px-3 py-3 text-xs">{{ t.friends.globalLoading }}</div>
        <div v-else-if="globalState.status === 'soon'" class="pixel-field px-3 py-5 text-center">
          <p class="!mb-1 text-3xl">🏗️</p>
          <p class="!mb-1 text-sm font-black">{{ t.friends.globalSoon }}</p>
          <p class="!mb-0 text-[11px] leading-snug text-[color:var(--px-muted)]">{{ t.friends.globalSoonBody }}</p>
        </div>
        <div v-else-if="globalState.status === 'error'" class="pixel-field px-3 py-3 text-xs">{{ t.friends.globalError }}</div>
        <template v-else>
          <div
            v-for="row in globalState.data.top"
            :key="row.userId"
            class="pixel-field !flex !flex-nowrap items-center gap-2 px-2 py-1.5"
            :class="{ 'ring-2 ring-amber-400': row.userId === globalState.data.me?.userId }"
          >
            <span class="w-6 shrink-0 text-center text-sm font-black">{{ rankMedal(row.rank) }}</span>
            <FriendAvatar :look="row.look" />
            <p class="!mb-0 min-w-0 flex-1 truncate text-sm font-bold">
              {{ row.name }}<span v-if="row.userId === globalState.data.me?.userId" class="ml-1 text-[10px] text-[color:var(--px-muted)]">{{ t.friends.me }}</span>
            </p>
            <span class="shrink-0 text-sm font-black">{{ t.friends.weekMin(row.minutes) }}</span>
          </div>
          <p v-if="!globalState.data.top.length" class="pixel-field !mb-0 px-3 py-3 text-xs">{{ t.friends.globalEmpty }}</p>
          <!-- 我不在前 50：分隔一下，再放我的那一列 -->
          <template v-if="globalState.data.me && meOutsideTop">
            <p class="!mb-0 text-center text-xs font-black text-[color:var(--px-muted)]">⋯</p>
            <div class="pixel-field !flex !flex-nowrap items-center gap-2 px-2 py-1.5 ring-2 ring-amber-400">
              <span class="w-6 shrink-0 text-center text-xs font-black">{{ globalState.data.me.rank }}</span>
              <FriendAvatar :look="globalState.data.me.look" />
              <p class="!mb-0 min-w-0 flex-1 truncate text-sm font-bold">
                {{ globalState.data.me.name }}<span class="ml-1 text-[10px] text-[color:var(--px-muted)]">{{ t.friends.me }}</span>
              </p>
              <span class="shrink-0 text-sm font-black">{{ t.friends.weekMin(globalState.data.me.minutes) }}</span>
            </div>
          </template>
          <p v-if="globalState.data.meHidden" class="!mb-0 pt-1 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.friends.globalHidden }}</p>
        </template>
      </template>

      <!-- 好友：自己＋好友，本週專注分鐘由多到少 -->
      <template v-else>
      <p class="!mb-1 text-[11px] font-bold text-[color:var(--px-muted)]">{{ t.friends.rankHint }}</p>
      <div
        v-for="(row, i) in ranking"
        :key="row.key"
        class="pixel-field !flex !flex-nowrap items-center gap-2 px-2 py-1.5"
        :class="{ 'ring-2 ring-amber-400': row.isMe }"
      >
        <span class="w-6 shrink-0 text-center text-sm font-black">{{ medal(i) }}</span>
        <FriendAvatar :look="row.look" />
        <div class="min-w-0 flex-1">
          <p class="!mb-0 truncate text-sm font-bold">{{ row.name }}<span v-if="row.isMe" class="ml-1 text-[10px] text-[color:var(--px-muted)]">{{ t.friends.me }}</span></p>
          <p class="!mb-0 text-[10px] text-[color:var(--px-muted)]">
            {{ t.friends.todayMin(row.stats.todayMin) }}<template v-if="row.stats.streak > 0"> · 🔥 {{ t.quests.streak(row.stats.streak) }}</template>
          </p>
        </div>
        <span class="shrink-0 text-sm font-black">{{ t.friends.weekMin(row.stats.weekMin) }}</span>
      </div>
      <div v-if="!friends.length" class="pixel-field px-3 py-2.5">
        <p class="!mb-1 text-xs">{{ t.friends.rankEmpty }}</p>
        <p class="font-pixel !mb-0 text-base font-bold tracking-[0.2em]">{{ myCode || '……' }}</p>
      </div>
      <p class="!mb-0 pt-1 text-[10px] leading-snug text-[color:var(--px-muted)]">{{ t.friends.rankNote }}</p>
      </template>
    </div>

    <div v-else class="mt-2 min-h-0 flex-1 space-y-3 overflow-y-auto">
      <!-- 我的好友碼 -->
      <div class="pixel-field !flex !flex-nowrap items-center justify-between gap-2 px-3 py-2">
        <div class="min-w-0">
          <p class="!mb-0 text-[10px] font-black tracking-wide text-[color:var(--px-muted)]">{{ t.friends.myCode }}</p>
          <p class="font-pixel !mb-0 text-lg font-bold tracking-[0.2em]">{{ myCode || '……' }}</p>
        </div>
        <button type="button" class="pixel-btn h-9 shrink-0 px-3 text-xs" :disabled="!myCode" @click="shareCode">
          {{ copied ? t.friends.copied : t.friends.share }}
        </button>
      </div>

      <!-- 加好友 -->
      <form class="!flex !flex-nowrap gap-2" @submit.prevent="submit">
        <input
          v-model="codeInput"
          class="pixel-field h-10 min-w-0 flex-1 px-3 font-pixel text-base uppercase tracking-[0.2em]"
          :placeholder="t.friends.codePlaceholder"
          maxlength="6"
          autocapitalize="characters"
          autocomplete="off"
          spellcheck="false"
        />
        <button type="submit" class="pixel-btn pixel-btn--primary h-10 shrink-0 px-3 text-xs" :disabled="codeInput.trim().length !== 6 || busy">
          {{ t.friends.add }}
        </button>
      </form>
      <p v-if="message" class="!mb-0 -mt-1 text-xs font-bold" :class="messageOk ? 'text-emerald-500' : 'text-[#e25a4a]'">{{ message }}</p>

      <!-- 別人邀請我 -->
      <div v-if="incoming.length">
        <p class="!mb-1 text-[10px] font-black tracking-wide text-[color:var(--px-muted)]">{{ t.friends.incoming }}</p>
        <div v-for="p in incoming" :key="p.code" class="pixel-field mb-1.5 !flex !flex-nowrap items-center gap-2 px-2 py-1.5">
          <FriendAvatar :look="p.look" />
          <span class="min-w-0 flex-1 truncate text-sm font-bold">{{ p.name }}</span>
          <button type="button" class="pixel-btn pixel-btn--primary h-8 shrink-0 px-2 text-xs" @click="accept(p.code)">{{ t.friends.accept }}</button>
          <button type="button" class="pixel-btn h-8 shrink-0 px-2 text-xs" @click="remove(p.code)">{{ t.friends.decline }}</button>
        </div>
      </div>

      <!-- 好友 -->
      <div>
        <p class="!mb-1 text-[10px] font-black tracking-wide text-[color:var(--px-muted)]">{{ t.friends.list(friends.length) }}</p>
        <p v-if="!friends.length" class="!mb-0 text-xs text-[color:var(--px-muted)]">{{ t.friends.empty }}</p>
        <div v-for="p in sortedFriends" :key="p.code" class="pixel-field mb-1.5 px-2 py-1.5">
          <div class="!flex !flex-nowrap items-center gap-2">
            <FriendAvatar :look="p.look" />
            <div class="min-w-0 flex-1">
              <p class="!mb-0 truncate text-sm font-bold">{{ p.theme === 'villa' ? '🏡 ' : '' }}{{ p.name }}</p>
              <p class="!mb-0 truncate text-[10px] leading-snug" :class="p.presence.online ? 'text-[#2f8a4a] dark:!text-[#7ed99a]' : 'text-[color:var(--px-muted)]'">
                {{ p.presence.online ? `🟢 ${whereText(p)}` : `⚪ ${t.friends.offline}` }}<template v-if="p.presence.online && p.presence.focusing"> · 🍅 {{ t.friends.focusing }}</template>
              </p>
              <p class="!mb-0 text-[10px] text-[color:var(--px-muted)]">
                {{ t.friends.todayMin(statsOf(p.days).todayMin) }}<template v-if="statsOf(p.days).streak > 0"> · 🔥 {{ t.quests.streak(statsOf(p.days).streak) }}</template>
              </p>
            </div>
            <button type="button" class="pixel-btn h-8 w-8 shrink-0 text-xs" :aria-label="t.friends.remove" :title="t.friends.remove" @click="confirmRemove(p)">
              <q-icon name="person_remove" size="16px" />
            </button>
          </div>
          <div class="mt-1.5 grid grid-cols-2 gap-1.5" :class="{ '!grid-cols-1': !p.presence.online || !me }">
            <button v-if="p.presence.online && canGo(p)" type="button" class="pixel-btn pixel-btn--primary h-8 px-1 text-xs" @click="emit('goto', p)">📍 {{ t.friends.goTo }}</button>
            <button v-else type="button" class="pixel-btn h-8 px-1 text-xs" @click="emit('visit', p.code)">🏠 {{ t.friends.visit }}</button>
            <button
              v-if="p.presence.online && me"
              type="button"
              class="pixel-btn h-8 px-1 text-xs"
              :disabled="invitedRecently(p.userId)"
              @click="invite(p)"
            >{{ invitedRecently(p.userId) ? `✅ ${t.friends.invited}` : `🍅 ${t.friends.inviteFocus}` }}</button>
          </div>
        </div>
      </div>

      <!-- 我送出的邀請 -->
      <div v-if="outgoing.length">
        <p class="!mb-1 text-[10px] font-black tracking-wide text-[color:var(--px-muted)]">{{ t.friends.outgoing }}</p>
        <div v-for="p in outgoing" :key="p.code" class="pixel-field mb-1.5 !flex !flex-nowrap items-center gap-2 px-2 py-1.5">
          <FriendAvatar :look="p.look" />
          <span class="min-w-0 flex-1 truncate text-sm font-bold">{{ p.name }}</span>
          <button type="button" class="pixel-btn h-8 shrink-0 px-2 text-xs" @click="remove(p.code)">{{ t.friends.cancel }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { statsOf, useFriends, type FocusStats, type Friend, type FriendProfile } from 'src/composables/useFriends';
import type { Look } from 'src/composables/usePlayerPrefs';
import FriendAvatar from 'src/pages/index/components/FriendAvatar.vue';
import { useLeaderboard, type LeaderPeriod } from 'src/composables/useLeaderboard';
import { canMeet } from 'src/pages/index/friendTravel';

const props = defineProps<{
  // 地圖 id → 「emoji 名字」（IndexPage 給，跟護照用同一份名字）
  // 家裡打開的沒有這兩個：只看在線和「去他家」，不能直接去找、邀請
  placeName?: (scene: string) => string;
  me?: { name: string; look: Look; stats: FocusStats };
}>();
const emit = defineEmits<{ close: []; visit: [code: string]; goto: [friend: Friend]; invite: [friend: Friend] }>();
const { t } = useLocale();
const tab = ref<'list' | 'rank'>('list');
const { myCode, friends, incoming, outgoing, refresh, add, accept, remove } = useFriends();
const codeInput = ref('');
const message = ref('');
const messageOk = ref(false);
const busy = ref(false);
const copied = ref(false);

async function submit(): Promise<void> {
  busy.value = true;
  const result = await add(codeInput.value);
  busy.value = false;
  messageOk.value = result === 'sent' || result === 'accepted' || result === 'pending' || result === 'already';
  message.value = t.value.friends.result[result];
  if (messageOk.value) codeInput.value = '';
}

// 在線的排前面（專注中的再前面）
const sortedFriends = computed(() =>
  [...friends.value].sort((a, b) => Number(b.presence.online) - Number(a.presence.online) || Number(b.presence.focusing) - Number(a.presence.focusing)),
);

function whereText(p: Friend): string {
  if (p.presence.inHome === 'own') return t.value.friends.atOwnHome;
  if (p.presence.inHome === 'other') return t.value.friends.atFriendHome;
  return props.placeName ? props.placeName(p.presence.scene || 'library') : t.value.friends.online;
}

// 在自己家就用「去他家」；在別人家、賽車地圖沒辦法直接過去
function canGo(p: Friend): boolean {
  return !!props.me && canMeet(p.presence);
}

// 邀請過的 60 秒內按鈕變「已邀請」
const invitedAt = ref<Record<string, number>>({});
const now = ref(Date.now());
function invitedRecently(userId: string): boolean {
  return now.value - (invitedAt.value[userId] ?? 0) < 60_000;
}
function invite(p: Friend): void {
  invitedAt.value = { ...invitedAt.value, [p.userId]: Date.now() };
  emit('invite', p);
}

const ranking = computed(() =>
  [
    ...(props.me ? [{ key: 'me', name: props.me.name, look: props.me.look, stats: props.me.stats, isMe: true }] : []),
    ...friends.value.map((p) => ({ key: p.code, name: p.name, look: p.look, stats: statsOf(p.days), isMe: false })),
  ].sort((a, b) => b.stats.weekMin - a.stats.weekMin || b.stats.streak - a.stats.streak),
);
const medal = (i: number) => ['🥇', '🥈', '🥉'][i] ?? String(i + 1);

// 全服排行（後端還沒部署時顯示「即將開放」）
const rankScope = ref<'friends' | 'global'>('friends');
const rankPeriod = ref<LeaderPeriod>('week');
const leaderboard = useLeaderboard();
const globalState = computed(() => leaderboard.states.value[rankPeriod.value]);
const rankMedal = (rank: number) => ['🥇', '🥈', '🥉'][rank - 1] ?? String(rank);
const meOutsideTop = computed(() => {
  const g = globalState.value;
  if (g.status !== 'ok' || !g.data.me) return false;
  const me = g.data.me.userId;
  return !g.data.top.some((r) => r.userId === me);
});
function showGlobal(period: LeaderPeriod): void {
  rankScope.value = 'global';
  rankPeriod.value = period;
  void leaderboard.load(period);
}

function confirmRemove(p: FriendProfile): void {
  if (window.confirm(t.value.friends.removeConfirm(p.name))) void remove(p.code);
}

// 分享好友碼：手機用系統分享，電腦複製
async function shareCode(): Promise<void> {
  const text = t.value.friends.shareText(myCode.value);
  try {
    if (window.matchMedia('(pointer: coarse)').matches && typeof navigator.share === 'function') {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    copied.value = true;
    window.setTimeout(() => (copied.value = false), 1800);
  } catch {
    // 使用者取消分享
  }
}

// 開著的時候每 30 秒更新一次在線狀態
let timer: number | undefined;
onMounted(() => {
  void refresh();
  timer = window.setInterval(() => {
    now.value = Date.now();
    void refresh();
  }, 30_000);
});
onUnmounted(() => window.clearInterval(timer));
</script>
