import { describe, expect, it } from "vitest";
import { planSunoPlacement } from "./sunoPlacement";

const rect = (width = 1000, height = 800, left = 240, top = 60) => ({
  left,
  top,
  width,
  height,
});

/** The key the helper gives a rectangle, so a test can pretend it was placed before. */
const keyOf = (r: ReturnType<typeof rect>) =>
  planSunoPlacement(r, "", { covered: true, force: true })!.key;

describe("planSunoPlacement", () => {
  it("does not show the page when a resize arrives under an open overlay", () => {
    // The page was placed at the old rectangle, then the palette opened and the window
    // was resized: the new rectangle must be recorded but never shown.
    const resized = rect(1120, 880);
    const placement = planSunoPlacement(resized, keyOf(rect()), {
      covered: true,
      force: false,
    });
    expect(placement).not.toBeNull();
    expect(placement!.show).toBe(false);
    expect(placement!.bounds).toEqual({ x: 240, y: 60, width: 1120, height: 880 });
  });

  it("skips an unchanged rectangle while covered, so nothing is painted", () => {
    expect(planSunoPlacement(rect(), keyOf(rect()), { covered: true, force: false })).toBeNull();
  });

  it("restores the page when the overlay closes, even at the same rectangle", () => {
    const placement = planSunoPlacement(rect(), keyOf(rect()), {
      covered: false,
      force: true,
    });
    expect(placement!.show).toBe(true);
  });

  it("shows the page again at the resized rectangle once the overlay closes", () => {
    const resized = rect(1120, 880);
    const placement = planSunoPlacement(resized, "", { covered: false, force: true });
    expect(placement!.show).toBe(true);
    expect(placement!.bounds).toEqual({ x: 240, y: 60, width: 1120, height: 880 });
  });

  it("shows the page on any real move or resize while nothing covers it", () => {
    const moved = planSunoPlacement(rect(1000, 800, 200, 40), keyOf(rect()), {
      covered: false,
      force: false,
    });
    expect(moved!.show).toBe(true);
  });

  it("ignores an unchanged rectangle when not forced", () => {
    expect(
      planSunoPlacement(rect(), keyOf(rect()), { covered: false, force: false }),
    ).toBeNull();
  });

  it("never places a collapsed rectangle", () => {
    expect(planSunoPlacement(rect(0, 0), "", { covered: false, force: true })).toBeNull();
    expect(planSunoPlacement(rect(1, 900), "", { covered: false, force: false })).toBeNull();
  });
});
