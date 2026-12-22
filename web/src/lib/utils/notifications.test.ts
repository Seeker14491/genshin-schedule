import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDefaultConfig } from "./config";
import { updateNotifications } from "./notifications";

const client = vi.hoisted(() => ({ setNotification: vi.fn(), deleteNotification: vi.fn() }));
vi.mock("./auth", () => ({ createApiClient: () => client }));

const now = Date.now();
const enabled = { ...getDefaultConfig(now), resin: { value: 20, time: now } };
const disabled = { ...enabled, resinNotifyEnabled: false };

describe("reminder requests", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { location: { href: "https://example.com/genshin/home" } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("waits for a slow delete and sends only the latest threshold when re-enabled", async () => {
    const slow = Promise.withResolvers<void>();
    client.deleteNotification.mockReturnValueOnce(slow.promise);
    updateNotifications("a", enabled, disabled);
    updateNotifications("a", disabled, enabled);
    updateNotifications("a", enabled, { ...enabled, resinNotifyMark: 150 });
    expect(client.deleteNotification).toHaveBeenCalledExactlyOnceWith("resin");
    expect(client.setNotification).not.toHaveBeenCalled();

    slow.resolve();
    await slow.promise;
    expect(client.setNotification).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ key: "resin", time: now + 130 * 8 * 60000 }),
    );
  });

  it("waits for a slow put before muting, without blocking another game or account", async () => {
    const slow = Promise.withResolvers<void>();
    client.setNotification.mockReturnValueOnce(slow.promise);
    updateNotifications("a", disabled, enabled);
    updateNotifications("a", enabled, disabled);
    expect(client.deleteNotification).not.toHaveBeenCalled();

    updateNotifications("a", disabled, { ...disabled, vitalityNotifyEnabled: false });
    updateNotifications("b", enabled, disabled);
    expect(client.deleteNotification.mock.calls).toEqual([["vitality"], ["resin"]]);

    slow.resolve();
    await slow.promise;
    expect(client.deleteNotification.mock.calls).toEqual([["vitality"], ["resin"], ["resin"]]);
  });
});
