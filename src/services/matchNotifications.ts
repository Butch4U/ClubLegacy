// Browser & PWA Match Kickoff Notification Helper (No window.alert)

const NOTIF_PREF_KEY = 'club_legacy_match_notifications_v1';
const SENT_NOTIFS_KEY = 'club_legacy_sent_match_notifs_v1';

export function getSavedMatchNotificationsEnabled(): boolean {
  try {
    return window.localStorage.getItem(NOTIF_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMatchNotificationsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(NOTIF_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestMatchNotificationPermission(): Promise<{
  granted: boolean;
  status: NotificationPermission | 'unsupported';
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, status: 'unsupported' };
  }
  if (Notification.permission === 'granted') {
    return { granted: true, status: 'granted' };
  }
  if (Notification.permission === 'denied') {
    return { granted: false, status: 'denied' };
  }
  try {
    const res = await Notification.requestPermission();
    return { granted: res === 'granted', status: res };
  } catch {
    return { granted: false, status: Notification.permission };
  }
}

function getSentNotifSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SENT_NOTIFS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.slice(-80) : []);
  } catch {
    return new Set();
  }
}

function markNotifSent(key: string): void {
  try {
    const set = getSentNotifSet();
    set.add(key);
    window.localStorage.setItem(SENT_NOTIFS_KEY, JSON.stringify(Array.from(set).slice(-80)));
  } catch {
    // ignore
  }
}

export async function dispatchMatchNotification(params: {
  dedupeKey: string;
  title: string;
  body: string;
  onFallbackToast?: (title: string, body: string) => void;
}): Promise<boolean> {
  const { dedupeKey, title, body, onFallbackToast } = params;
  const sent = getSentNotifSet();
  if (sent.has(dedupeKey)) return false;
  markNotifSent(dedupeKey);

  onFallbackToast?.(title, body);

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return true;
  }
  if (Notification.permission !== 'granted') {
    return true;
  }

  const iconUrl = `${import.meta.env.BASE_URL || '/'}pwa-192x192.png`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: iconUrl,
          badge: iconUrl,
          tag: dedupeKey,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: iconUrl,
      tag: dedupeKey,
    });
    return true;
  } catch {
    return true;
  }
}
