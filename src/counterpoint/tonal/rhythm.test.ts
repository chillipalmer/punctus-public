// Kennan's freer rhythm (rulebook-tonal-rhythm.md): the shared fixtures, the 2:1-4:1 fixtures
// read on the pulse grid (with one cantus note a beat the engine is florid.ts), and the engine
// against tools/tnr_reference.py on near-misses.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parsePitch } from "../../music/pitch";
import { parseKey, keyOf } from "./key";
import {
  analyseRhythm,
  rhythmDefaults,
  rhythmInputOf,
  rhythmNumerals,
  type RhythmCase,
} from "./rhythm";

interface Fx {
  id: string;
  key: string;
  metre: string;
  ratio: number;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  fragment?: boolean;
  chromatic?: boolean;
  harmony?: string;
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}

const load = (path: string) =>
  (JSON.parse(readFileSync(path, "utf8")) as { fixtures: Fx[] }).fixtures;
const RHYTHM = load("fixtures/tonal-rhythm.json");
const FLORID = [
  ...load("fixtures/tonal-florid.json"),
  ...load("fixtures/tonal-chromatic-florid.json"),
].filter((f) => !f.fragment);

const keyOfName = (s: string) => {
  const frame = parseKey(s);
  if (frame.kind !== "key") throw new RangeError(s);
  return keyOf(frame);
};
const pinsOf = (s: string | undefined) =>
  s
    ? s
        .split("|")
        .flatMap((b) => b.trim().split(/\s+/).filter(Boolean))
        .map((x) => (x === "_" || x === "?" ? null : x))
    : undefined;

/** A tn2 fixture on the pulse grid: each cantus note held for the beat (tnr from_tn2). */
function fromTn2(f: Fx): string {
  const bars = f.cf.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  return bars
    .map((b, bi) =>
      b
        .map((x, k) =>
          bi === bars.length - 1 && k === b.length - 1
            ? x
            : [x, ...Array(f.ratio - 1).fill("-")].join(" "),
        )
        .join(" "),
    )
    .join(" | ");
}

const caseOf = (f: Fx, cf = f.cf): RhythmCase => ({
  key: keyOfName(f.key),
  metre: f.metre,
  ratio: f.ratio,
  cfPosition: f.cfPosition,
  cf,
  cpt: f.cpt,
  fragment: f.fragment ?? false,
  ...(f.harmony ? { pins: pinsOf(f.harmony) as (string | null)[] } : {}),
  chromatic: f.chromatic ?? false,
});

function run(c: RhythmCase) {
  const r = analyseRhythm(rhythmInputOf(c, parsePitch), rhythmDefaults);
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.beat}`))].sort(),
    analysis: r.reading ? rhythmNumerals(r.reading) : null,
  };
}

const want = (f: Fx) => ({
  keys: [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort(),
  ...(f.analysis ? { analysis: f.analysis.replace(/\|/g, " ").split(/\s+/).filter(Boolean) } : {}),
});

describe("tonal freer rhythm: fixtures/tonal-rhythm.json", () => {
  for (const f of RHYTHM)
    it(f.id, () => {
      const got = run(caseOf(f));
      expect(f.analysis ? got : { keys: got.keys }).toEqual(want(f));
    });
});

/** The harmonic-rhythm layer (rulebook-tonal-harmonic-rhythm.md) is not read in freer rhythm. */
const HARMONIC_RHYTHM = /^(TN\.HARM\.SHORT_LONG|TN\.CAD\.INTERIOR|TN2\.HARM\.SPLIT)\|/;

describe("tonal freer rhythm reads the 2:1-4:1 fixtures as florid.ts does", () => {
  for (const f of FLORID)
    it(f.id, () => {
      const got = run(caseOf(f, fromTn2(f)));
      const w = want(f);
      w.keys = w.keys.filter((k) => !HARMONIC_RHYTHM.test(k));
      expect(f.analysis ? got : { keys: got.keys }).toEqual(w);
    });
});

// ---- near-misses against the Python ---------------------------------------------------------
const STEPS = "CDEFGAB";
function shift(tok: string, d: number): string {
  const m = /^([A-G])([#b]*)(-?\d+)$/.exec(tok);
  if (!m) return tok;
  const k = STEPS.indexOf(m[1] as string) + d;
  const oct = Number(m[3]) + Math.floor(k / 7);
  return `${STEPS[((k % 7) + 7) % 7]}${m[2]}${oct}`;
}
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
interface Near {
  id: string;
  key: string;
  metre: string;
  ratio: number;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  chromatic: boolean;
}
/** One fixture with one or two of its counterpoint's tokens moved, or turned into a hold. */
function nearCase(seed: number): Near {
  const r = rng(seed);
  const pool = [...RHYTHM, ...FLORID];
  const f = pool[Math.floor(r() * pool.length)] as Fx;
  const cf = RHYTHM.includes(f) ? f.cf : fromTn2(f);
  const bars = f.cpt.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  const flat = bars.flat();
  const edits = 1 + Math.floor(r() * 2);
  for (let e = 0; e < edits; e++) {
    const k = Math.floor(r() * (flat.length - 1));
    const tok = flat[k] as string;
    if (r() < 0.3 && k > 0 && flat[k - 1] !== "r") flat[k] = "-";
    else if (tok !== "-" && tok !== "r")
      flat[k] = shift(tok, [-2, -1, 1, 2][Math.floor(r() * 4)] as number);
  }
  let k = 0;
  const cpt = bars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
  return {
    id: `${f.id}~${seed}`,
    key: f.key,
    metre: f.metre,
    ratio: f.ratio,
    cfPosition: f.cfPosition,
    cf,
    cpt,
    chromatic: f.chromatic ?? false,
  };
}

function oracle(cases: Near[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import json, sys",
    "sys.path.insert(0, 'tools')",
    "import tnr_reference as tnr",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    try:",
    "        F, an = tnr.analyse(tnr.parse_key(c['key']), c['metre'], c['ratio'], c['cf'], c['cpt'], c['cfPosition'], chromatic=c['chromatic'])",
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
  return JSON.parse(raw) as { keys: string[]; analysis: string[] | null }[];
}

describe("tonal freer-rhythm engine against tools/tnr_reference.py", () => {
  it("agrees on 300 near-misses of the fixtures (moved notes and holds)", () => {
    const cases = Array.from({ length: 300 }, (_, k) => nearCase(7000 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    let compared = 0;
    cases.forEach((c, k) => {
      const w = want[k];
      if (!w) return; // not a valid exercise (a hold at the start)
      const got = run({ ...c, key: keyOfName(c.key) });
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      compared++;
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...w });
    });
    expect(compared).toBeGreaterThan(250);
    expect(rules.size).toBeGreaterThan(15);
  }, 300_000);
});
