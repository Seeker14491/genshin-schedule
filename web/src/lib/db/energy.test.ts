import { describe, expect, it } from "vitest";
import { Resin, Vitality, sortEnergyButtons, formatEnergyButton } from "./energy";

const Minute = 60000;

describe("resin", () => {
  it("recharges one resin every 8 minutes", () => {
    expect(Resin.recharge(8 * Minute)).toBe(1);
    expect(Resin.recharge(Resin.cap * 8 * Minute)).toBe(Resin.cap);
  });

  it("recharges up to the cap", () => {
    const resin = { value: 100, time: 0 };

    expect(Resin.at(resin, 80 * Minute)).toBe(110);
    expect(Resin.at(resin, 1000 * 8 * Minute)).toBe(Resin.cap);

    // times before the last change count as the time of the change
    expect(Resin.at(resin, -80 * Minute)).toBe(100);
  });

  it("tells when it recharges to a value", () => {
    const resin = { value: 100.5, time: 1000 };

    expect(Resin.timeAt(resin, 110)).toBe(1000 + 76 * Minute);
    expect(Resin.at(resin, Resin.timeAt(resin, Resin.cap))).toBe(Resin.cap);
  });

  it("doesn't recharge above the cap", () => {
    expect(Resin.at({ value: 250, time: 0 }, 80 * Minute)).toBe(250);
    expect(Resin.at({ value: Resin.cap, time: 0 }, 80 * Minute)).toBe(Resin.cap);
  });

  it("clamps and rounds down to the maximum", () => {
    expect(Resin.clamp(-5)).toBe(0);
    expect(Resin.clamp(Resin.cap + 1)).toBe(Resin.cap + 1);
    expect(Resin.clamp(Resin.max + 1)).toBe(Resin.max);
    expect(Resin.round(19.99)).toBe(19);
    expect(Resin.round(Resin.max + 0.5)).toBe(Resin.max);
  });
});

describe("Resin.add", () => {
  it("adds and subtracts, keeping progress towards the next resin below the cap", () => {
    expect(Resin.add(100.5, -20)).toBe(80.5);
    expect(Resin.add(100.5, 20)).toBe(120.5);
  });

  it("goes above the cap, dropping the progress towards the next resin", () => {
    expect(Resin.add(199.5, 60)).toBe(259);
    expect(Resin.add(190.5, 10)).toBe(Resin.cap);
    expect(Resin.add(Resin.max - 60, 60)).toBe(Resin.max);
  });

  it("refuses to go below 0 or above the maximum", () => {
    expect(Resin.add(19.9, -20)).toBeUndefined();
    expect(Resin.add(20, -20)).toBe(0);
    expect(Resin.add(Resin.max - 50, 60)).toBeUndefined();
  });
});

describe("resin buttons", () => {
  it("are sorted from lowest to highest, without duplicates", () => {
    expect(sortEnergyButtons([10, -20, 60, -20, -100])).toEqual([-100, -20, 10, 60]);
    expect(sortEnergyButtons([])).toEqual([]);
  });

  it("show a sign", () => {
    expect(formatEnergyButton(-20)).toBe("-20");
    expect(formatEnergyButton(60)).toBe("+60");
  });
});

describe("Vitality", () => {
  it("recharges one point in six minutes, from empty to 240 in a day", () => {
    const start = { value: 0, time: 1234 };
    expect(Vitality.at(start, start.time + 6 * Minute)).toBe(1);
    expect(Vitality.timeAt(start, 240)).toBe(start.time + 1440 * Minute);
    expect(Vitality.at(start, start.time + 1441 * Minute)).toBe(240);
    expect(Vitality.add(180, 60)).toBe(240);
    expect(Vitality.add(181, 60)).toBeUndefined();
  });
});
