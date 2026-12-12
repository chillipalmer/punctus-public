// Kennan's mixed-ratio florid line (rulebook-tonal-mixed.md): the shared fixtures, and the engine
// (rhythm.ts with `mixed`) against tools/tnf_reference.py on near-misses: moved notes, changed
// figures and ties.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parsePitch } from "../../music/pitch";
import { parseKey, keyOf } from "./key";
import {
  analyseRhythm,
  mixedInputOf,
  mixedVoice,
  rhythmDefaults,
  rhythmNumerals,
  type MixedCase,
} from "./rhythm";

interface Fx {
  id: string;
  key: string;
  metre: string;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}

const MIXED = (JSON.parse(readFileSync("fixtures/tonal-mixed.json", "utf8")) as { fixtures: Fx[] })
  .fixtures;

const keyOfName = (s: string) => {
  const frame = parseKey(s);
  if (frame.kind !== "key") throw new RangeError(s);
  return keyOf(frame);
};

function run(c: MixedCase) {
  const r = analyseRhythm(mixedInputOf(c, parsePitch), rhythmDefaults);
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.beat}`))].sort(),
    analysis: r.reading ? rhythmNumerals(r.reading) : null,
  };
}

describe("beat notation", () => {
  it("spreads a beat's notes over twelve pulses by their weights", () => {
    expect(mixedVoice("C4:2+D4+E4 -+F4 | G4").split(" ")).toEqual([
      ...["C4", "-", "-", "-", "-", "-", "D4", "-", "-", "E4", "-", "-"],
      ...["-", "-", "-", "-", "-", "-", "F4", "-", "-", "-", "-", "-"],
      "|",
      "G4",
    ]);
  });
  it("refuses a beat in fifths", () => {
    expect(() => mixedVoice("C4+D4+E4+F4+G4 C4")).toThrow(RangeError);
  });
});

describe("tonal mixed figures: fixtures/tonal-mixed.json", () => {
  for (const f of MIXED)
    it(f.id, () => {
      const got = run({ ...f, key: keyOfName(f.key) });
      expect(got).toEqual({
        keys: [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort(),
        analysis: (f.analysis ?? "").split(/\s+/).filter(Boolean),
      });
    });
});

// ---- near-misses against the Python ---------------------------------------------------------
const STEPS = "CDEFGAB";
function shift(tok: string, d: number): string {
  const m = /^([A-G])([#b]*)(-?\d+)(:\d)?$/.exec(tok);
  if (!m) return tok;
  const k = STEPS.indexOf(m[1] as string) + d;
  const oct = Number(m[3]) + Math.floor(k / 7);
  return `${STEPS[((k % 7) + 7) % 7]}${m[2]}${oct}${m[4] ?? ""}`;
}
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
/** Figures a beat may be rewritten to, as weight lists ("-" in front: held from before). */
const FIGURES = ["1", "1,1", "1,1,1", "1,1,1,1", "2,1,1", "1,1,2", "3,1", "2,1", "1,2", "-1,1"];

function rewrite(beat: string, fig: string, r: () => number): string {
  const pitches = beat
    .split("+")
    .map((x) => x.split(":")[0] as string)
    .filter((x) => x !== "-" && x !== "r");
  const p0 = pitches[0] ?? "C4";
  const held = fig.startsWith("-");
  const ws = fig.replace("-", "").split(",").map(Number);
  const names = ws.map((_, k) =>
    held && k === 0
      ? "-"
      : (pitches[k] ?? shift(p0, [-1, 1, 2, -2][Math.floor(r() * 4)] as number)),
  );
  return names.map((x, k) => (ws[k] === 1 ? x : `${x}:${ws[k]}`)).join("+");
}

interface Near {
  id: string;
  key: string;
  metre: string;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
}
function nearCase(seed: number): Near {
  const r = rng(seed);
  const f = MIXED[Math.floor(r() * MIXED.length)] as Fx;
  const bars = f.cpt.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  const flat = bars.flat();
  const edits = 1 + Math.floor(r() * 2);
  for (let e = 0; e < edits; e++) {
    const k = Math.floor(r() * (flat.length - 1));
    const beat = flat[k] as string;
    if (r() < 0.5)
      flat[k] = beat
        .split("+")
        .map((x) => (r() < 0.5 ? shift(x, [-2, -1, 1, 2][Math.floor(r() * 4)] as number) : x))
        .join("+");
    else {
      const fig = FIGURES[Math.floor(r() * FIGURES.length)] as string;
      flat[k] = rewrite(beat, k === 0 ? fig.replace("-", "") : fig, r);
    }
  }
  let k = 0;
  const cpt = bars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
  return {
    id: `${f.id}~${seed}`,
    key: f.key,
    metre: f.metre,
    cfPosition: f.cfPosition,
    cf: f.cf,
    cpt,
  };
}

function oracle(cases: Near[]): ({ keys: string[]; analysis: string[] } | null)[] {
  const script = [
    "import json, sys",
    "sys.path.insert(0, 'tools')",
    "import tnf_reference as tnf",
    "from tn_reference import parse_key",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    try:",
    "        F, an = tnf.analyse(parse_key(c['key']), c['metre'], c['cf'], c['cpt'], c['cfPosition'])",
    "        out.append({'keys': sorted({f'{x.rule}|{x.severity}|{x.bars[0]}' for x in F}), 'analysis': an})",
    "    except ValueError:",
    "        out.append(None)",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as ({ keys: string[]; analysis: string[] } | null)[];
}

describe("tonal mixed-figure engine against tools/tnf_reference.py", () => {
  it("agrees on 300 near-misses of the fixtures (moved notes, other figures, ties)", () => {
    const cases = Array.from({ length: 300 }, (_, k) => nearCase(9100 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    let compared = 0;
    cases.forEach((c, k) => {
      const w = want[k];
      if (!w) return; // not a valid line
      const got = run({ ...c, key: keyOfName(c.key) });
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      compared++;
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...w });
    });
    expect(compared).toBeGreaterThan(250);
    expect(rules.size).toBeGreaterThan(15);
  }, 300_000);
});
