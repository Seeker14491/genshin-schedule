export type Counter = { value: number; time: number };

/** Natural recharge stops at the cap. Manual additions can have a higher limit. */
function energy(cap: number, minutes: number, max = cap) {
  const interval = minutes * 60000;
  const recharge = (ms: number) => ms / interval;
  const clamp = (value: number) => Math.max(0, Math.min(max, value));

  return {
    cap,
    max,
    recharge,
    clamp,
    round: (value: number) => Math.floor(clamp(value)),
    at(counter: Counter, ms: number) {
      if (counter.value >= cap) return counter.value;
      return Math.min(cap, counter.value + recharge(Math.max(0, ms - counter.time)));
    },
    timeAt(counter: Counter, value: number) {
      return counter.time + (value - counter.value) * interval;
    },
    add(value: number, delta: number) {
      const result = value + delta;
      if (result < 0 || result > max) return undefined;
      // progress towards the next point is lost when reaching the cap
      return result >= cap ? Math.floor(result) : result;
    },
  };
}

export const Resin = energy(200, 8, 2000);
// Silver Palace 1.0. Manual entry uses the natural cap until a separate limit is confirmed.
export const Vitality = energy(240, 6);

/** Values energy calculator buttons can be chosen from: subtracting or adding 10 to 90 energy, like the keyboard shortcuts. */
export const EnergyButtonValues = [-90, -80, -70, -60, -50, -40, -30, -20, -10, 10, 20, 30, 40, 50, 60, 70, 80, 90];

/** Energy calculator buttons in the order they're shown: from lowest to highest, without duplicates. */
export function sortEnergyButtons(values: readonly number[]) {
  return [...new Set(values)].sort((a, b) => a - b);
}

/** The text of an energy calculator button, e.g. "-20" or "+60". */
export function formatEnergyButton(delta: number) {
  return delta > 0 ? `+${delta}` : `${delta}`;
}
