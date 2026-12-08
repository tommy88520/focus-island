<template>
  <!-- 加到主畫面＋通知說明：選單入口、手機專注完第一次的小提示都會打開（installGuide.ts） -->
  <q-dialog v-model="installGuideOpen">
    <div class="pixel-panel w-[min(26rem,calc(100vw-2rem))] p-4" role="dialog" :aria-label="t.install.title">
      <div class="!flex !flex-nowrap items-center justify-between gap-2">
        <p class="!mb-0 text-base font-black">📲 {{ t.install.title }}</p>
        <button type="button" class="!flex h-9 w-9 items-center justify-center text-[color:var(--px-muted)]" :aria-label="t.seatScene.profileClose" @click="installGuideOpen = false">
          <q-icon name="close" size="20px" />
        </button>
      </div>

      <p v-if="platform === 'standalone'" class="!mb-0 mt-2 text-sm font-bold">{{ t.install.already }}</p>
      <template v-else>
        <p class="!mb-0 mt-1 text-xs leading-snug text-[color:var(--px-muted)]">{{ t.install.lead }}</p>

        <button v-if="canPromptInstall && platform !== 'ios'" type="button" class="pixel-btn pixel-btn--primary mt-3 h-11 w-full text-sm" @click="install">{{ t.install.installNow }}</button>

        <!-- 三種裝置的步驟：預設是現在這台，可以切換看別的 -->
        <div class="mt-3 grid grid-cols-3 gap-1.5">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="pixel-btn h-9 px-1 text-xs"
            :class="{ 'pixel-btn--active': shown === tab.id }"
            @click="shown = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
        <ol class="pixel-field !mb-0 mt-2 list-none space-y-2 p-3 text-sm">
          <li v-for="(step, i) in steps" :key="i" class="!flex !flex-nowrap items-start gap-2 leading-snug">
            <span class="!flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--px-accent)] text-xs font-black text-[#3b2a20]">{{ i + 1 }}</span>
            <span class="min-w-0 flex-1 pt-0.5">
              {{ step }}
              <q-icon v-if="stepIcon(i)" :name="stepIcon(i)" size="18px" class="ml-0.5 align-text-bottom text-[#2f7ae5]" />
            </span>
          </li>
        </ol>
      </template>

      <!-- 通知 -->
      <div class="mt-4">
        <p class="!mb-0 text-sm font-black">{{ t.install.notifyTitle }}</p>
        <p class="!mb-0 mt-1 text-xs leading-snug text-[color:var(--px-muted)]">{{ t.install.notifyLead }}</p>
        <p v-if="platform === 'ios' || (platform === 'standalone' && ios)" class="!mb-0 mt-1 text-xs font-bold leading-snug">{{ t.install.notifyIos }}</p>
        <p v-if="android" class="!mb-0 mt-1 text-xs font-bold leading-snug">{{ t.install.notifyAndroid }}</p>
        <p v-if="prefs.notifications && permission === 'granted'" class="!mb-0 mt-2 text-sm font-bold">{{ t.install.notifyIsOn }}</p>
        <p v-else-if="permission === 'denied'" class="!mb-0 mt-2 text-xs font-bold text-[#e25a4a]">{{ t.install.notifyBlocked }}</p>
        <button v-else-if="permission !== 'unsupported' && !android" type="button" class="pixel-btn mt-2 h-10 w-full text-sm" @click="turnOnNotify">{{ t.install.notifyOn }}</button>
      </div>
    </div>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useLocale } from 'src/composables/useLocale';
import { usePlayerPrefs } from 'src/composables/usePlayerPrefs';
import { canPromptInstall, installGuideOpen, installPlatform, isIOS, promptInstall, type InstallPlatform } from 'src/composables/installGuide';
import { notifyPermission, requestNotifyPermission } from 'src/composables/focusNotify';

const { t } = useLocale();
const prefs = usePlayerPrefs();

type Tab = Exclude<InstallPlatform, 'standalone'>;
const platform = ref<InstallPlatform>('desktop');
const ios = ref(false);
const android = ref(false);
const shown = ref<Tab>('ios');
const permission = ref(notifyPermission());

// 每次打開重新判斷（裝好之後從主畫面開，狀態會變）
watch(
  installGuideOpen,
  (open) => {
    if (!open) return;
    platform.value = installPlatform();
    ios.value = isIOS();
    android.value = /Android/i.test(navigator.userAgent);
    shown.value = platform.value === 'standalone' ? 'ios' : platform.value;
    permission.value = notifyPermission();
  },
  { immediate: true },
);

const tabs = computed<{ id: Tab; label: string }[]>(() => [
  { id: 'ios', label: t.value.install.tabIos },
  { id: 'android', label: t.value.install.tabAndroid },
  { id: 'desktop', label: t.value.install.tabDesktop },
]);
const steps = computed(() => (shown.value === 'ios' ? t.value.install.iosSteps : shown.value === 'android' ? t.value.install.androidSteps : t.value.install.desktopSteps));
// iPhone 的「分享」「加入主畫面」配上長得一樣的圖示，比較好找
function stepIcon(i: number): string {
  if (shown.value !== 'ios') return '';
  return i === 1 ? 'ios_share' : i === 2 ? 'add_box' : '';
}

async function install(): Promise<void> {
  if (await promptInstall()) installGuideOpen.value = false;
}

async function turnOnNotify(): Promise<void> {
  const granted = await requestNotifyPermission();
  prefs.value.notifications = granted;
  permission.value = notifyPermission();
}
</script>
