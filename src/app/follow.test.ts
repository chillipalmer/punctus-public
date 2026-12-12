import { describe, expect, it } from "vitest";
import { followScroll } from "./follow";

describe("followScroll", () => {
  it("leaves a score that fits alone", () => {
    expect(followScroll(900, 0, 1000, 1000)).toBeNull();
  });
  it("stays still while the playhead crosses the view", () => {
    expect(followScroll(100, 0, 1000, 3000)).toBeNull();
    expect(followScroll(800, 0, 1000, 3000)).toBeNull();
    expect(followScroll(1500, 1000, 1000, 3000)).toBeNull();
  });
  it("turns the page near the right edge, landing the playhead near the left", () => {
    expect(followScroll(820, 0, 1000, 3000)).toBe(670);
  });
  it("brings back a playhead that is out of view to the left (a loop, or a manual scroll)", () => {
    expect(followScroll(0, 1800, 1000, 3000)).toBe(0);
    expect(followScroll(1200, 1800, 1000, 3000)).toBe(1050);
  });
  it("never scrolls past the end", () => {
    expect(followScroll(2900, 1000, 1000, 3000)).toBe(2000);
    expect(followScroll(2950, 2000, 1000, 3000)).toBeNull();
  });
});
