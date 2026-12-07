import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arbPitch } from "../../tests/support/arbitraries";
import { classify, direction, interval, intervalName, melodic, perfectClass } from "./intervals";
import {
  dia,
  midi,
  parsePitch,
  pitch,
  pitchName,
  spellingConflict,
  STEPS,
  stepBy,
  type Alter,
  type Pitch,
} from "./pitch";

const theory = JSON.parse(readFileSync("fixtures/theory.json", "utf8")) as {
  intervals: {
    a: string;
    b: string;
    name: string;
    size: number;
    semis: number;
    simple: number;
    class: string;
  }[];
  directions: { a: string; b: string; direction: number }[];
};

describe("intervals (fixtures/theory.json)", () => {
  it.each(theory.intervals)("$a–$b is $name ($class)", (c) => {
    const iv = interval(parsePitch(c.a), parsePitch(c.b));
    expect(intervalName(iv)).toBe(c.name);
    expect(iv.size).toBe(c.size);
    expect(iv.semis).toBe(c.semis);
    expect(iv.simple).toBe(c.simple);
    expect(classify(iv)).toBe(c.class);
  });

  it.each(theory.directions)("$a→$b has direction $direction", (c) => {
    expect(direction(parsePitch(c.a), parsePitch(c.b))).toBe(c.direction);
  });
});

describe("interval properties", () => {
  it("does not depend on argument order", () => {
    fc.assert(
      fc.property(arbPitch, arbPitch, (a, b) => {
        expect(interval(a, b)).toEqual(interval(b, a));
      }),
    );
  });

  it("adds 7 to the size and 12 semitones per octave, keeping quality and simple size", () => {
    fc.assert(
      fc.property(arbPitch, arbPitch, (a, b) => {
        // spellings that contradict their sound are refused by the model (rulebook T.INTERVAL)
        fc.pre(!spellingConflict(a, b));
        const [lo, hi] =
          dia(a) < dia(b) || (dia(a) === dia(b) && midi(a) <= midi(b)) ? [a, b] : [b, a];
        const iv = interval(lo, hi);
        const up = interval(lo, stepBy(hi, 7));
        expect(up.size).toBe(iv.size + 7);
        expect(up.semis).toBe(iv.semis + 12);
        expect(up.quality).toBe(iv.quality);
        expect(up.simple === iv.simple || (iv.simple === 1 && up.simple === 8)).toBe(true);
      }),
    );
  });

  it("gives melodic direction opposite when reversed", () => {
    fc.assert(
      fc.property(arbPitch, arbPitch, (a, b) => {
        expect(direction(b, a)).toBe(-direction(a, b) || 0);
      }),
    );
    const m = melodic(parsePitch("D4"), parsePitch("A3"));
    expect(intervalName(m)).toBe("P4");
    expect(m.direction).toBe(-1);
  });

  it("tells unisons, octaves and fifths apart, including compounds", () => {
    const pc = (a: string, b: string) => perfectClass(interval(parsePitch(a), parsePitch(b)));
    expect(pc("C4", "C4")).toBe("1");
    expect(pc("C4", "C5")).toBe("8");
    expect(pc("C3", "C5")).toBe("8");
    expect(pc("C3", "G4")).toBe("5");
    expect(pc("C4", "E4")).toBeNull();
    expect(pc("B3", "F4")).toBeNull();
  });
});

// Differential test against the Python oracle (testing-strategy.md §4): every pair of pitches
// from C2 to C6 with one flat, natural or sharp must give the same size, semitones and quality.
describe("intervals agree with tools/fs_reference.py", () => {
  const pitches: Pitch[] = [];
  for (let o = 2; o <= 5; o++)
    for (const s of STEPS) for (const a of [-1, 0, 1] as Alter[]) pitches.push(pitch(s, a, o));
  pitches.push(pitch("C", -1, 6), pitch("C", 0, 6), pitch("C", 1, 6));
  const names = pitches.map(pitchName);

  it(`matches on all ${names.length ** 2} ordered pairs`, () => {
    const script = [
      "import importlib.util, json, sys",
      "spec = importlib.util.spec_from_file_location('fs', 'tools/fs_reference.py')",
      "fs = importlib.util.module_from_spec(spec); spec.loader.exec_module(fs)",
      "names = json.load(sys.stdin)",
      "ps = [fs.P(n) for n in names]",
      "out = []",
      "for a in ps:",
      "    for b in ps:",
      "        iv, d = fs.melodic(a, b)",
      "        out.append([iv.size, iv.semis, iv.simple, iv.quality, d, fs.classify(iv)])",
      "print(json.dumps(out))",
    ].join("\n");
    const raw = execFileSync("python3", ["-I", "-c", script], {
      input: JSON.stringify(names),
      encoding: "utf8",
      maxBuffer: 64 << 20,
    });
    const oracle = JSON.parse(raw) as [number, number, number, string, number, string][];
    let k = 0;
    const mismatches: string[] = [];
    for (const a of pitches)
      for (const b of pitches) {
        const m = melodic(a, b);
        const mine = [m.size, m.semis, m.simple, m.quality, m.direction, classify(m)];
        const theirs = oracle[k++];
        if (JSON.stringify(mine) !== JSON.stringify(theirs))
          mismatches.push(
            `${pitchName(a)}–${pitchName(b)}: ${JSON.stringify(mine)} vs ${JSON.stringify(theirs)}`,
          );
      }
    expect(k).toBe(oracle.length);
    expect(mismatches.slice(0, 10)).toEqual([]);
  });
});
