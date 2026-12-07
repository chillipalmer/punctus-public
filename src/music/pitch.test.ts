import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbPitch } from "../../tests/support/arbitraries";
import {
  dia,
  midi,
  parsePitch,
  pitch,
  pitchClass,
  pitchName,
  respell,
  stepBy,
  tryParsePitch,
} from "./pitch";

const theory = JSON.parse(readFileSync("fixtures/theory.json", "utf8")) as {
  pitches: { pitch: string; midi: number; dia: number }[];
};

describe("pitch", () => {
  it.each(theory.pitches)(
    "$pitch has MIDI $midi and diatonic index $dia",
    ({ pitch: name, midi: m, dia: d }) => {
      const p = parsePitch(name);
      expect(midi(p)).toBe(m);
      expect(dia(p)).toBe(d);
    },
  );

  it("keeps enharmonic spellings apart", () => {
    const cs = parsePitch("C#4");
    const db = parsePitch("Db4");
    expect(midi(cs)).toBe(midi(db));
    expect(pitchClass(cs)).toBe(pitchClass(db));
    expect(dia(cs)).not.toBe(dia(db));
  });

  it("gives pitch classes 0–11, wrapping Cb and B#", () => {
    expect(pitchClass(parsePitch("Cb4"))).toBe(11);
    expect(pitchClass(parsePitch("B#3"))).toBe(0);
    expect(pitchClass(parsePitch("A4"))).toBe(9);
  });

  it("names and parses round-trip", () => {
    fc.assert(
      fc.property(arbPitch, (p) => {
        expect(parsePitch(pitchName(p))).toEqual(p);
      }),
    );
  });

  it("rejects bad spellings", () => {
    for (const s of ["H4", "C", "C###4", "c4", "Cx4", "C#", ""])
      expect(tryParsePitch(s)).toBeNull();
    expect(() => parsePitch("H4")).toThrow(SyntaxError);
    expect(parsePitch("C-1")).toEqual(pitch("C", 0, -1));
  });

  it("steps diatonically across octaves, keeping the accidental", () => {
    expect(pitchName(stepBy(parsePitch("B3"), 1))).toBe("C4");
    expect(pitchName(stepBy(parsePitch("C4"), -1))).toBe("B3");
    expect(pitchName(stepBy(parsePitch("F#4"), 7))).toBe("F#5");
    fc.assert(
      fc.property(arbPitch, fc.integer({ min: -20, max: 20 }), (p, n) => {
        expect(dia(stepBy(p, n))).toBe(dia(p) + n);
        expect(stepBy(stepBy(p, n), -n)).toEqual(p);
      }),
    );
  });

  it("respells to the same sound on a neighbouring letter", () => {
    expect(pitchName(respell(parsePitch("C#4"))!)).toBe("Db4");
    expect(pitchName(respell(parsePitch("Db4"))!)).toBe("C#4");
    expect(pitchName(respell(parsePitch("B#3"))!)).toBe("C4");
    expect(pitchName(respell(parsePitch("C4"))!)).toBe("B#3");
    expect(pitchName(respell(parsePitch("E4"))!)).toBe("Fb4");
    expect(pitchName(respell(parsePitch("Bb3"))!)).toBe("A#3");
    fc.assert(
      fc.property(arbPitch, (p) => {
        const q = respell(p);
        if (q) {
          expect(midi(q)).toBe(midi(p));
          expect(Math.abs(dia(q) - dia(p))).toBe(1);
        }
      }),
    );
  });
});
