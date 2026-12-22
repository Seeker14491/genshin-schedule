import type { Notification } from "./api";
import { createApiClient } from "./auth";
import { games } from "#lib/game.ts";
import type { Config } from "./config";

// A PUT and DELETE for the same reminder must reach the server in order. While one is in flight,
// keep only the latest change. Other games and accounts can update independently.
type Queue = { next?: Notification | null };
const active = new Map<string, Queue>();

async function scheduleUpdate(token: string, key: string, notification: Notification | null) {
  const id = `${token} ${key}`;
  const running = active.get(id);
  if (running) {
    running.next = notification;
    return;
  }

  const queue: Queue = { next: notification };
  active.set(id, queue);
  while (queue.next !== undefined) {
    const next = queue.next;
    queue.next = undefined;

    try {
      const client = createApiClient(undefined, token);
      if (next) {
        await client.setNotification({
          ...next,
          url: new URL(next.url, window.location.href).href,
          icon: new URL(next.icon, window.location.href).href,
        });
      } else {
        await client.deleteNotification(key);
      }
    } catch (e) {
      console.error(e);
    }
  }
  active.delete(id);
}

/** Each game has its own queue entry. Restoring a backup can change both at once. */
export function updateNotifications(token: string | undefined, before: Config, after: Config) {
  if (!token) return;

  for (const game of Object.values(games)) {
    const wasEnabled = before[game.notifyEnabled];
    if (!after[game.notifyEnabled]) {
      if (wasEnabled) void scheduleUpdate(token, game.key, null);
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
      if (wasEnabled && previous > now) void scheduleUpdate(token, game.key, null);
      continue;
    }

    void scheduleUpdate(token, game.key, {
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
