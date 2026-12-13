// Sequence (rulebook-tonal-sequence.md): fixtures/tonal-sequence.json through the app's scores,
// and the sequence finder against tools/tsq_reference.py on random lines.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { dividedFixtureToScore } from "../../model/dividedLoader";
import { kennan3FixtureToScore } from "../../model/kennan3Loader";
import { tonalFixtureToScore } from "../../model/tonalLoader";
import { parsePitch, pitchName } from "../../music/pitch";
import type { Score } from "../../model/types";
import { keyOf, parseKey } from "./key";
import { expectedPassage, findSequences, moveInKey, type Tone } from "./sequence";

type V = "upper" | "middle" | "lower";
interface Fx {
  id: string;
  kind: "complete" | "answer" | "melody";
  key: string;
  metre: string;
  pulse?: number;
  statementBeats?: number;
  step?: number;
  beats?: number;
  model?: { voices: Partial<Record<V, string>>; basis: Partial<Record<V, string>> };
  voices?: Partial<Record<V, string>>;
  cf?: string;
  cpt?: string;
  ratio?: number;
  expect: { rule: string; severity: string; at: number }[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/tonal-sequence.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const tokens = (s: string) => s.split(/\s+/).filter((t) => t !== "" && t !== "|");
const barred = (toks: readonly string[], per: number) => {
  const out: string[] = [];
  for (let i = 0; i < toks.length; i += per) out.push(toks.slice(i, i + per).join(" "));
  return out.join(" | ");
};

/** A "complete" fixture as the app's score. */
function completeScore(f: Fx): Score {
  const key = keyOf(parseKey(f.key));
  const names = Object.keys(f.model!.voices) as V[];
  const per = Number(f.metre.split("/")[0]);
  const basis = Object.fromEntries(
    names.map((v) => [
      v,
      barred(
        expectedPassage(key, tokens(f.model!.basis[v]!), f.step!, f.beats!, parsePitch, pitchName),
        per,
      ),
    ]),
  ) as Record<V, string>;
  const id = f.id;
  const s =
    names.length === 2
      ? dividedFixtureToScore({
          id,
          description: id,
          key: f.key,
          metre: f.metre,
          pulse: f.pulse!,
          basis: { upper: basis.upper, lower: basis.lower },
          cfPosition: "upper",
          upper: f.voices!.upper!,
          lower: f.voices!.lower!,
          fragment: true,
        })
      : kennan3FixtureToScore({
          id,
          description: id,
          key: f.key,
          metre: f.metre,
          kind: "convert",
          pulse: f.pulse!,
          basis,
          basis_cf: "upper",
          cf: "upper",
          voices: f.voices!,
          fragment: true,
        });
  return {
    ...s,
    context: {
      ...s.context!,
      sequence: {
        kind: "complete",
        statementBeats: f.statementBeats!,
        step: f.step!,
        model: Object.fromEntries(names.map((v) => [v, tokens(f.model!.voices[v]!)])),
      },
    },
  };
}

const keysOf = (s: Score, only?: (r: string) => boolean) =>
  [
    ...new Set(
      analyse(s)
        .findings.filter((x) => !only || only(x.ruleId))
        .map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`),
    ),
  ].sort();

describe("sequence: fixtures/tonal-sequence.json", () => {
  for (const f of FIXTURES.filter((x) => x.kind === "complete"))
    it(f.id, () => {
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.at}`))].sort();
      expect(keysOf(completeScore(f))).toEqual(want);
    });
  for (const f of FIXTURES.filter((x) => x.kind === "answer"))
    it(`${f.id} (the sequence findings)`, () => {
      const s = tonalFixtureToScore({
        id: f.id,
        description: f.id,
        key: f.key,
        metre: f.metre,
        cfPosition: "upper",
        cf: f.cf!,
        cpt: f.cpt!,
        ratio: 2,
      });
      const seq = { ...s, context: { ...s.context!, sequence: { kind: "answer" as const } } };
      const isTsq = (r: string) => r.startsWith("TSQ.");
      const want = f.expect
        .filter((e) => isTsq(e.rule))
        .map((e) => `${e.rule}|${e.severity}|${e.at}`);
      expect(keysOf(seq, isTsq)).toEqual(want.sort());
    });
});

describe("sequence: moving in a key", () => {
  it("keeps a raised seventh where it stays in the key, else takes the key's note", () => {
    const k = keyOf(parseKey("A minor"));
    expect(pitchName(moveInKey(k, parsePitch("G#4"), -1))).toBe("F#4");
    expect(pitchName(moveInKey(k, parsePitch("G#4"), -2))).toBe("E4");
    const f = keyOf(parseKey("F major"));
    expect(pitchName(moveInKey(f, parsePitch("C4"), -1))).toBe("Bb3");
  });
});

// ---- the finder against the Python ---------------------------------------------------------
function rng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 2 ** 32;
  };
}

/** A random line built from a figure repeated by a step, with some notes disturbed. */
function lineCase(seed: number): { dia: number[]; midi: number[]; onset: number[] } {
  const r = rng(seed);
  const m = 3 + Math.floor(r() * 4);
  const fig = Array.from({ length: m }, () => Math.floor(r() * 7) - 3);
  const step = [-2, -1, 1, 2][Math.floor(r() * 4)] as number;
  const count = 2 + Math.floor(r() * 4);
  const dias: number[] = [28];
  for (let k = 0; k < count; k++)
    for (let j = 0; j < m; j++) dias.push(28 + k * step + (fig[j] as number));
  for (let k = 0; k < 3; k++) dias.push(28 + Math.floor(r() * 9) - 4);
  for (let k = 0; k < 2; k++) {
    const i = Math.floor(r() * dias.length);
    dias[i] = (dias[i] as number) + (r() < 0.5 ? 1 : -1);
  }
  const SEMI = [0, 2, 4, 5, 7, 9, 11];
  const midis = dias.map(
    (d) => 12 * (Math.floor(d / 7) + 1) + (SEMI[d % 7] as number) + (r() < 0.1 ? 1 : 0),
  );
  const onset: number[] = [];
  let t = 0;
  const durs = Array.from({ length: m }, () => 1 + Math.floor(r() * 2));
  dias.forEach((_, i) => {
    onset.push(t);
    t += r() < 0.1 ? 3 : (durs[i % m] as number);
  });
  return { dia: dias, midi: midis, onset };
}

describe("sequence finder against tools/tsq_reference.py", () => {
  it("agrees on 300 random lines with sequences in them", () => {
    const cases = Array.from({ length: 300 }, (_, k) => lineCase(7700 + k));
    const script = [
      "import json, sys",
      "sys.path.insert(0, 'tools')",
      "import tsq_reference as t",
      "out = []",
      "for c in json.load(sys.stdin):",
      "    T = [t.Tone(o, 1, d, m) for o, d, m in zip(c['onset'], c['dia'], c['midi'])]",
      "    out.append([[r.start, r.notes, r.count, r.step, r.loose, r.real] for r in t.find_sequences(T)])",
      "print(json.dumps(out))",
    ].join("\n");
    const want = JSON.parse(
      execFileSync("python3", ["-I", "-c", script], {
        input: JSON.stringify(cases),
        encoding: "utf8",
      }),
    ) as unknown[][];
    let found = 0;
    cases.forEach((c, k) => {
      const T: Tone[] = c.dia.map((d, i) => ({
        onset: c.onset[i] as number,
        dia: d,
        midi: c.midi[i] as number,
      }));
      const got = findSequences(T).map((r) => [r.start, r.notes, r.count, r.step, r.loose, r.real]);
      found += got.length;
      expect(got, `case ${k}`).toEqual(want[k]);
    });
    expect(found).toBeGreaterThan(200);
  }, 120_000);
});
