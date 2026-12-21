import { createContext } from "svelte";
import { Resin, Vitality } from "./db/energy";
import { m } from "./paraglide/messages.js";
import type { Config } from "./utils/config";
import { ServerResetHour, ServerTimeZones, SilverPalaceResetHour, SilverPalaceTimeZones } from "./utils/time";

/** Each tracker uses separate top-level sync keys. Existing Genshin data keeps its original names. */
export const games = {
  genshin: {
    id: "genshin",
    name: "Genshin Impact",
    title: m.genshin_schedule,
    other: "silver-palace",
    key: "resin",
    notifyEnabled: "resinNotifyEnabled",
    mark: "resinNotifyMark",
    buttons: "resinCalcButtons",
    server: "server",
    timeZone: "timeZone",
    zones: ServerTimeZones,
    resetHour: ServerResetHour,
    energy: Resin,
    estimateStep: 20,
    icon: "/resin.webp",
    color: "#63b3ed",
    label: m.resin,
    calculator: m.resin_calculator,
    heading: m.resin_calculator_title,
    picker: m.resin_calculator_buttons,
    full: m.resin_full,
    add: m.add_resin,
    subtract: m.subtract_resin,
    reset: m.server_reset,
    serverTime: m.time_in_teyvat,
    threshold: m.notification_threshold,
    intro: m.notifications_intro,
    notificationTitle: m.notification_title,
    notificationFull: m.notification_full,
    notificationValue: m.notification_value,
    disclaimer: m.disclaimer,
  },
  "silver-palace": {
    id: "silver-palace",
    name: "Silver Palace",
    title: m.silver_palace_schedule,
    other: "genshin",
    key: "vitality",
    notifyEnabled: "vitalityNotifyEnabled",
    mark: "vitalityNotifyMark",
    buttons: "vitalityCalcButtons",
    server: "silverPalaceServer",
    timeZone: "silverPalaceTimeZone",
    zones: SilverPalaceTimeZones,
    resetHour: SilverPalaceResetHour,
    energy: Vitality,
    estimateStep: 30,
    icon: "/vitality.png",
    color: "#59caba",
    label: m.vitality,
    calculator: m.vitality_calculator,
    heading: m.vitality_calculator_title,
    picker: m.vitality_calculator_buttons,
    full: m.vitality_full,
    add: m.add_vitality,
    subtract: m.subtract_vitality,
    reset: m.vitality_server_reset,
    serverTime: m.server_time,
    threshold: m.vitality_notification_threshold,
    intro: m.vitality_notifications_intro,
    notificationTitle: m.vitality_notification_title,
    notificationFull: m.vitality_notification_full,
    notificationValue: m.vitality_notification_value,
    disclaimer: m.silver_palace_disclaimer,
  },
} as const;

export type Game = (typeof games)[keyof typeof games];
export const [getGame, setGame] = createContext<Game>();

export function timeSettings(game: Game, config: Config) {
  return { server: config[game.server], timeZone: config[game.timeZone] };
}

export function buttonTitle(game: Game, delta: number) {
  return delta > 0 ? game.add({ amount: delta }) : game.subtract({ amount: -delta });
}
