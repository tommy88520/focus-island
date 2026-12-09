// 「加到主畫面」：說明對話框開關（選單、專注完的小提示都會打開它）、判斷平台、Android／電腦 Chrome 的安裝提示。
// 只註冊發通知用的 service worker（public/notify-sw.js，不快取；public/sw.js 是拆掉舊 SW 用的），beforeinstallprompt 不一定會來；沒來就照步驟手動加。
import { ref } from 'vue';

export type InstallPlatform = 'standalone' | 'ios' | 'android' | 'desktop';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const installGuideOpen = ref(false);
const deferred = ref<BeforeInstallPromptEvent | null>(null);
export const canPromptInstall = ref(false);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred.value = e as BeforeInstallPromptEvent;
    canPromptInstall.value = true;
  });
  window.addEventListener('appinstalled', () => {
    deferred.value = null;
    canPromptInstall.value = false;
  });
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

// iPad 的 Safari 會說自己是 Mac：有觸控的 Mac 當成 iPad
export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function installPlatform(): InstallPlatform {
  if (isStandalone()) return 'standalone';
  if (isIOS()) return 'ios';
  if (/Android/i.test(navigator.userAgent)) return 'android';
  return 'desktop';
}

// 手機（直的或小螢幕觸控）：決定要不要跳「加到主畫面」的小提示
export function isPhoneBrowser(): boolean {
  const p = installPlatform();
  return p === 'ios' || p === 'android';
}

// iOS 版本（16.4 起加到主畫面的網頁才收得到通知）；不是 iOS 回 null
export function iosVersion(): number | null {
  const m = /OS (\d+)_(\d+)/.exec(navigator.userAgent);
  if (!isIOS()) return null;
  return m ? Number(m[1]) + Number(m[2]) / 100 : null;
}

export async function promptInstall(): Promise<boolean> {
  const e = deferred.value;
  if (!e) return false;
  await e.prompt();
  const { outcome } = await e.userChoice;
  deferred.value = null;
  canPromptInstall.value = false;
  return outcome === 'accepted';
}

// 專注完第一次跳的提示：跳過一次就不再跳
const HINT_KEY = 'focus_island_install_hint_v1';
export function installHintSeen(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return true;
  }
}
export function markInstallHintSeen(): void {
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    // ignore
  }
}
