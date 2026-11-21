import { describe, expect, it } from "vitest";

import { formatMonth, monthRange, toISODate } from "./format";

describe("toISODate", () => {
  it("uses local date parts, zero-padded", () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("monthRange", () => {
  it("covers the first to last day of the month", () => {
    expect(monthRange(new Date(2026, 1, 14))).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("handles leap years", () => {
    expect(monthRange(new Date(2028, 1, 1)).to).toBe("2028-02-29");
  });
});

describe("formatMonth", () => {
  it("includes the year", () => {
    expect(formatMonth("2026-11")).toContain("2026");
  });
});
