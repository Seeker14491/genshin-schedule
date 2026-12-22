import { createPatch, Pointer } from "rfc6902";
import type { ApiClient, WebData } from "./api";
import { type Config, ConfigStore } from "./config";

type SyncClient = Pick<ApiClient, "getSync" | "patchSync">;

/**
 * Keeps a config store synchronized with the server.
 *
 * Changes are debounced and sent as JSON patches computed against the last data the server is known to have.
 * Requests are sent one at a time. When another device changed the data in the meantime, which is noticed when the
 * server rejects a patch or when `refresh` downloads newer data, the settings changed on this device since the last
 * sync are reapplied on top of the server's data and sent again.
 */
export class ConfigSync {
  private token: string;
  private synced: Partial<Config>;
  // A timed-out patch may commit after a GET returns the old token. Keep it until a new
  // token or a definitive patch response lets us reconcile the saved settings.
  private unconfirmed?: Config;
  private timeout?: ReturnType<typeof setTimeout>;
  private running = false;
  private pending = false;
  private refreshPending = false;
  private refreshing = false;
  private updating = false;
  private stopped = false;
  private onSaved?: (previous: Config, current: Config) => void;

  constructor(
    private readonly store: ConfigStore,
    initial: WebData,
    private readonly withDefaults: (data: Partial<Config>) => Config,
    private readonly client: () => SyncClient,
    private readonly onError: (error: unknown, operation: "send" | "refresh") => void,
    private readonly delay = 200,
  ) {
    this.token = initial.token;

    // the server doesn't store defaults, so the first patch will add them
    this.synced = initial.data;
  }

  /**
   * Starts watching the store for changes. Returns a function that stops synchronizing, after which requests that are
   * still underway are ignored, so that they can't change the store of the next session.
   */
  start(onSaved?: (previous: Config, current: Config) => void) {
    this.onSaved = onSaved;
    const unsubscribe = this.store.subscribe(() => {
      // data from the server doesn't need to be sent back
      if (this.updating) {
        return;
      }

      clearTimeout(this.timeout);
      this.timeout = setTimeout(() => void this.flush(), this.delay);
    });

    return () => {
      this.stopped = true;
      unsubscribe();
      clearTimeout(this.timeout);
    };
  }

  /** Sends any unsynchronized changes immediately. */
  flush() {
    this.pending = true;
    return this.run();
  }

  /** Downloads the server's data, in case another device changed it. Does nothing if a download is already underway. */
  refresh() {
    if (!this.refreshing) {
      this.refreshPending = true;
    }

    return this.run();
  }

  private async run() {
    if (this.running) {
      return;
    }

    this.running = true;

    try {
      while (!this.stopped && (this.refreshPending || this.pending)) {
        const saving = this.pending;
        this.pending = false;

        // Check for a lost response before retrying, even if the user has since reverted the edit.
        // When this download is part of a save, a failure must be shown to the user.
        if (this.refreshPending || this.unconfirmed) {
          const remote = await this.pull(saving ? "send" : "refresh");
          if (!remote || this.stopped) continue;
          if (remote.token !== this.token) this.receive(remote);
        }

        // A background refresh can also uncover changes that still need to be sent.
        if (saving || this.unconfirmed || this.hasUnsentChanges()) await this.push();
      }
    } finally {
      this.running = false;
    }
  }

  private async pull(operation: "send" | "refresh") {
    this.refreshPending = false;
    this.refreshing = true;
    try {
      return await this.request(operation, (client) => client.getSync());
    } finally {
      this.refreshing = false;
    }
  }

  private async push() {
    const current = this.store.get();
    // If the user changed or undid a timed-out edit, retire its token before sending a
    // different patch. An empty patch either advances the token without changing settings
    // or returns the winning write. A second timeout still leaves just one possible edit.
    const retiring = this.unconfirmed && changedSettings(this.unconfirmed, current).size > 0;
    const patch = retiring ? [] : createPatch(this.synced, current);

    if (!retiring && !patch.length) {
      return;
    }

    const token = this.token;
    const result = await this.request("send", (client) => client.patchSync({ token, patch }));

    if (!result) {
      this.unconfirmed ??= current;
      return;
    }

    if (result.type === "success") {
      this.unconfirmed = undefined;
      this.token = result.token;
      if (retiring) {
        if (this.hasUnsentChanges()) this.pending = true;
        return;
      }

      // Compare the accepted patch with its actual base, including any changes merged after a conflict.
      const previous = this.withDefaults(this.synced);
      this.synced = current;
      this.onSaved?.(previous, current);
    } else if (result.token === token) {
      this.unconfirmed = undefined;
      // the server's data didn't change, but the patch couldn't be applied to it. Sending the same changes again
      // would fail the same way, so the server's data replaces them
      this.token = result.token;
      this.synced = result.data;
      this.update(this.withDefaults(result.data));
    } else {
      this.receive(result);

      if (this.hasUnsentChanges()) {
        this.pending = true;
      }
    }
  }

  /** Sends a request. Resolves to undefined if it fails, or if synchronization was stopped in the meantime. */
  private async request<T>(operation: "send" | "refresh", send: (client: SyncClient) => Promise<T>) {
    try {
      const result = await send(this.client());
      return this.stopped ? undefined : result;
    } catch (e) {
      if (!this.stopped) {
        this.onError(e, operation);
      }
    }
  }

  /** Whether settings were changed since the last sync. Defaults the server doesn't have yet don't count. */
  private hasUnsentChanges() {
    return changedSettings(this.withDefaults(this.synced), this.store.get()).size > 0;
  }

  /** Replaces the local data with newer data from the server, keeping the settings changed since the last sync. */
  private receive(remote: WebData) {
    const local = this.store.get();
    const previous = this.withDefaults(this.synced);
    const downloaded = this.withDefaults(remote.data);
    const changed = changedSettings(previous, local);

    if (this.unconfirmed) {
      // Recover edits whose response was lost. Keep unrelated remote changes on both sides
      // of the comparison so they don't trigger reminders on this device.
      const different = changedSettings(this.unconfirmed, downloaded);
      const confirmed = [...changedSettings(previous, this.unconfirmed)].filter((key) => !different.has(key));
      if (confirmed.length) {
        this.onSaved?.(copySettings(downloaded, previous, confirmed), downloaded);
        // Keep subsequent edits even if they revert to the last known value.
        for (const key of confirmed) changed.add(key);
      }
      this.unconfirmed = undefined;
    }

    this.token = remote.token;
    this.synced = remote.data;
    this.update(copySettings(downloaded, local, changed));
  }

  /** Sets the store to data that came from the server. */
  private update(config: Config) {
    this.updating = true;

    try {
      this.store.set(config);
    } finally {
      this.updating = false;
    }
  }
}

/** Returns the top-level keys whose values differ between two configs. */
function changedSettings(a: object, b: object) {
  return new Set(createPatch(a, b).map(({ path }) => Pointer.fromJSON(path).tokens[1]));
}

/** Take each setting as a whole so a counter's value and time always come from the same device. */
function copySettings(base: Config, source: Record<string, unknown>, keys: Iterable<string>): Config {
  const config: Record<string, unknown> = { ...base };
  for (const key of keys) {
    if (key in source) {
      config[key] = source[key];
    } else {
      delete config[key];
    }
  }
  return config as Config;
}
