// 番茄鐘的瀏覽器通知：只在頁面不在前景時跳（在前景已經有頁面內的提示）。
// 權限要在使用者按下按鈕時才能要，所以 requestNotifyPermission 只從點擊事件呼叫。

export function notifySupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notifyPermission(): NotificationPermission | 'unsupported' {
  return notifySupported() ? Notification.permission : 'unsupported';
}

export async function requestNotifyPermission(): Promise<boolean> {
  if (!notifySupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    return (await Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

// 只發通知用的 service worker（public/notify-sw.js，不快取）：Android Chrome 只能從 service worker 發通知。
// 開網站時就註冊（便宜、不影響載入），通知優先走它，沒有再用 new Notification()
let swReg: ServiceWorkerRegistration | null = null;
export function registerNotifyWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker
    .register('/notify-sw.js', { scope: '/' })
    .then((reg) => (swReg = reg))
    .catch(() => {
      // 註冊不了（無痕、舊瀏覽器）：電腦還是可以直接發
    });
}

const NOTIFY_OPTS = { icon: '/icons/icon-192x192.png', tag: 'focus-island-timer' };

export function sendFocusNotification(title: string, body: string): void {
  if (!notifySupported() || Notification.permission !== 'granted' || !document.hidden) return;
  if (swReg?.active) {
    swReg.showNotification(title, { ...NOTIFY_OPTS, body }).catch(() => directNotify(title, body));
    return;
  }
  directNotify(title, body);
}

function directNotify(title: string, body: string): void {
  try {
    const n = new Notification(title, { ...NOTIFY_OPTS, body });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Android Chrome 沒有 service worker 時不能直接發，就算了
  }
}
