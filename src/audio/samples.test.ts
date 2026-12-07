import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INSTRUMENTS, nearestSample, noteMidi, sampleUrl, type SampledSound } from "./samples";

describe("sampled instruments", () => {
  it("name notes by MIDI number", () => {
    expect(noteMidi("C4")).toBe(60);
    expect(noteMidi("A4")).toBe(69);
    expect(noteMidi("Ds2")).toBe(39);
    expect(noteMidi("G3")).toBe(55);
  });

  it("have a recording for every listed note", () => {
    for (const sound of Object.keys(INSTRUMENTS) as SampledSound[])
      for (const note of INSTRUMENTS[sound].notes)
        expect(existsSync(`public/${sampleUrl(sound, note)}`), `${sound} ${note}`).toBe(true);
  });

  it("retune the nearest recording by at most two semitones inside the range", () => {
    for (let midi = noteMidi("A1"); midi <= noteMidi("C7"); midi++)
      expect(Math.abs(nearestSample("piano", midi).shift)).toBeLessThanOrEqual(2);
    for (let midi = noteMidi("G3"); midi <= noteMidi("C7"); midi++)
      expect(Math.abs(nearestSample("violin", midi).shift)).toBeLessThanOrEqual(2);
    expect(nearestSample("piano", 61)).toEqual({ note: "C4", shift: 1 });
    // below the violin's G string: the G retuned downwards
    expect(nearestSample("violin", noteMidi("D3"))).toEqual({ note: "G3", shift: -5 });
  });
});
