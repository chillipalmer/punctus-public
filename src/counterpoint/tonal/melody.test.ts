// Kennan's single melodic line (rulebook-tonal-melody.md): the fixtures, and the engine against
// tools/tml_reference.py on near-misses of them.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { keyOf, parseKey } from "./key";
import { analyseMelody, parseMelody } from "./melody";

interface Fx {
  id: string;
  key: string;
  metre: string;
  melody: string;
  grid?: number;
  subject?: boolean;
  harmony?: string;
  expect: { rule: string; severity: string; note: number }[];
  analysis?: string;
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/tonal-melody.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const pinsOf = (s: string | undefined) =>
  s
    ? s
        .replace(/\|/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .map((x) => (x === "_" || x === "?" ? null : x))
    : undefined;

interface Case {
  key: string;
  metre: string;
  melody: string;
  grid?: number;
  subject?: boolean;
  harmony?: string;
}

function run(c: Case) {
  const parsed = parseMelody(c.melody, c.metre, c.grid);
  const pins = pinsOf(c.harmony);
  const r = analyseMelody({
    key: keyOf(parseKey(c.key)),
    ...parsed,
    ...(pins ? { pins } : {}),
    params: { subject: c.subject ?? false },
  });
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.note}`))].sort(),
    analysis: r.harmony,
  };
}

describe("tonal melody: fixtures/tonal-melody.json", () => {
  for (const f of FIXTURES)
    it(f.id, () => {
      const got = run(f);
      expect(got.keys).toEqual(
        [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.note}`))].sort(),
      );
      if (f.analysis) expect(got.analysis).toEqual(f.analysis.replace(/\|/g, " ").split(/\s+/));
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

/** One fixture with one to three tokens moved, turned into a hold, or a hold struck again. */
function nearCase(seed: number): Case & { id: string } {
  const r = rng(seed);
  const f = FIXTURES[Math.floor(r() * FIXTURES.length)] as Fx;
  const bars = f.melody.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
  const flat = bars.flat();
  const edits = 1 + Math.floor(r() * 3);
  for (let e = 0; e < edits; e++) {
    const k = Math.floor(r() * flat.length);
    const tok = flat[k] as string;
    const roll = r();
    if (roll < 0.2 && k > 0) flat[k] = "-";
    else if (tok === "-") {
      let j = k;
      while (j > 0 && flat[j] === "-") j--;
      flat[k] = shift(flat[j] as string, [-1, 0, 1][Math.floor(r() * 3)] as number);
    } else flat[k] = shift(tok, [-3, -2, -1, 1, 2, 4][Math.floor(r() * 6)] as number);
  }
  let k = 0;
  const melody = bars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
  return {
    id: `${f.id}~${seed}`,
    key: f.key,
    metre: f.metre,
    melody,
    ...(f.grid ? { grid: f.grid } : {}),
    ...(f.subject ? { subject: true } : {}),
    ...(f.harmony ? { harmony: f.harmony } : {}),
  };
}

function oracle(cases: Case[]): ({ keys: string[]; analysis: string[] } | null)[] {
  const script = [
    "import json, sys",
    "sys.path.insert(0, 'tools')",
    "import tml_reference as tml",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    try:",
    "        F, an = tml.analyse(tml.parse_key(c['key']), c['metre'], c['melody'], c.get('grid'), tml.parse_pins(c.get('harmony')), tml.MelodyParams(subject=c.get('subject', False)))",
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

describe("tonal melody engine against tools/tml_reference.py", () => {
  it("agrees on 300 near-misses of the fixtures (moved notes, holds, notes struck again)", () => {
    const cases = Array.from({ length: 300 }, (_, k) => nearCase(9100 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    let compared = 0;
    cases.forEach((c, k) => {
      const w = want[k];
      if (!w) return;
      const got = run(c);
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      compared++;
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...w });
    });
    expect(compared).toBeGreaterThan(250);
    expect(rules.size).toBeGreaterThan(15);
  }, 300_000);
});
