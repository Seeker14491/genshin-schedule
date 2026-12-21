import type { Notification } from "./api";
import { createApiClient } from "./auth";
import { games } from "#lib/game.ts";
import type { Config } from "./config";

// pending updates per account and notification key; kept outside components so navigating away doesn't cancel them
const pending: Record<string, ReturnType<typeof setTimeout>> = {};

function scheduleUpdate(token: string, key: string, delay: number, notification: Notification | null) {
  // the notification goes to the account whose data it was made from, even if another tab signs in to another account
  const id = `${token} ${key}`;

  clearTimeout(pending[id]);

  pending[id] = setTimeout(async () => {
    delete pending[id];

    try {
      const client = createApiClient(undefined, token);

      if (notification) {
        await client.setNotification({
          ...notification,
          url: new URL(notification.url, window.location.href).href,
          icon: new URL(notification.icon, window.location.href).href,
        });
      } else {
        await client.deleteNotification(key);
      }
    } catch (e) {
      console.error(e);
    }
  }, delay);
}

/** Each game has its own queue entry. Restoring a backup can change both at once. */
export function updateNotifications(token: string | undefined, before: Config, after: Config) {
  if (!token) return;

  for (const game of Object.values(games)) {
    const wasEnabled = before[game.notifyEnabled];
    // Debounce typing, but apply checkbox changes immediately.
    const delay = wasEnabled === after[game.notifyEnabled] ? 1000 : 0;
    if (!after[game.notifyEnabled]) {
      if (wasEnabled) scheduleUpdate(token, game.key, delay, null);
      continue;
    }

    const mark = after[game.mark];
    const time = game.energy.timeAt(after[game.key], mark);
    const previous = game.energy.timeAt(before[game.key], before[game.mark]);
    if (wasEnabled && time === previous && mark === before[game.mark]) continue;

    // Only natural recharge sends a notification. Setting the counter past the threshold
    // cancels an outstanding reminder. Time passing on its own must leave it queued.
    const now = Date.now();
    if (time <= now) {
      if (wasEnabled && previous > now) scheduleUpdate(token, game.key, delay, null);
      continue;
    }

    scheduleUpdate(token, game.key, delay, {
      key: game.key,
      time,
      icon: game.icon,
      title: game.notificationTitle(),
      description: mark === game.energy.cap ? game.notificationFull() : game.notificationValue({ value: mark }),
      url: `/${game.id}/home`,
      color: game.color,
    });
  }
}
