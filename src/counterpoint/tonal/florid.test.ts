// Kennan 2:1, 3:1, 4:1 (rulebook-tonal-florid.md): the shared fixtures, and the engine against
// tools/tn2_reference.py.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parsePitch, type Pitch } from "../../music/pitch";
import { analyseFlorid, FLORID_RULES, floridDefaults, floridNumerals } from "./florid";
import { analyse } from "../analysis";
import { tonalFixtureToScore } from "../../model/tonalLoader";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_TN2 } from "../../feedback/tonalFlorid";
import { EXPLANATIONS_TN } from "../../feedback/tonal";
import { resolveProfile } from "../profiles";
import { keyOf, parseKey } from "./key";
import { rhythmFromBars, type Strength } from "./rules";

interface Case {
  id: string;
  key: string;
  metre: string;
  ratio: 2 | 3 | 4;
  cfPosition: "lower" | "upper";
  cf: string;
  cpt: string;
  harmony?: string;
  fragment?: boolean;
  phrases?: number[];
}
interface Fx extends Case {
  description: string;
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-florid.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const barsOf = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

/** tn_reference.beat_strength: an incomplete first bar is an anacrusis. */
function strengthOf(metre: string, bars: readonly (readonly string[])[]): Strength[] {
  const beats = metre === "C" ? 4 : Number(metre.split("/")[0]);
  const out: Strength[] = [];
  bars.forEach((notes, b) => {
    const offset = b === 0 && notes.length < beats ? beats - notes.length : 0;
    notes.forEach((_, k) => {
      const pos = k + offset;
      out.push(pos === 0 ? "S" : beats === 4 && pos === 2 ? "s" : "w");
    });
  });
  return out;
}

function run(c: Case) {
  const cfBars = barsOf(c.cf);
  const cf = cfBars.flat().map(parsePitch);
  const tokens = barsOf(c.cpt).flat().map(parsePitch);
  const n = cf.length;
  const beats: Pitch[][] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const size = i === n - 1 ? 1 : c.ratio;
    beats.push(tokens.slice(k, k + size));
    k += size;
  }
  const pins = c.harmony
    ? barsOf(c.harmony)
        .flat()
        .map((x) => (x === "_" || x === "?" ? null : x))
    : [];
  const r = analyseFlorid(
    {
      key: keyOf(parseKey(c.key)),
      strength: strengthOf(c.metre, cfBars),
      cf,
      beats,
      ratio: c.ratio,
      cfPosition: c.cfPosition,
      fragment: c.fragment ?? false,
      pins,
      rhythm: rhythmFromBars(
        c.metre,
        cfBars.map((b) => b.length),
        c.phrases,
      ),
    },
    floridDefaults,
  );
  return {
    keys: [...new Set(r.findings.map((f) => `${f.rule}|${f.severity}|${f.beat}`))].sort(),
    analysis: r.reading ? floridNumerals(r.reading, c.cfPosition) : null,
  };
}

describe("tonal florid fixtures (fixtures/tonal-florid.json)", () => {
  for (const f of fixtures)
    it(`${f.id}: ${f.description}`, () => {
      const got = run(f);
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.analysis).toEqual(f.analysis.replaceAll("|", " ").split(/\s+/));
    });
});

/** Small seeded PRNG (mulberry32), so a failure can be replayed. */
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] as T,
    chance: (p: number) => next() < p,
  };
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const PINS = ["I", "I6", "V", "V6", "IV", "ii6", "ii65", "vi", "i", "iv", "V7", "V42", "ii°65"];

/** A model with one to three counterpoint notes moved by a step or a third, maybe pins. */
function nearCase(seed: number): Case {
  const r = rng(seed);
  const m = r.pick(fixtures);
  const flat = barsOf(m.cpt).flat();
  for (let k = r.int(1, 3); k > 0; k--) {
    const i = r.int(0, flat.length - 1);
    const p = flat[i] as string;
    const letter = LETTERS.indexOf(p[0] as string);
    const oct = Number(p.slice(-1));
    const acc = p.slice(1, -1);
    const idx = letter + r.pick([-2, -1, 1, 2]);
    const nl = LETTERS[(idx + 7) % 7] as string;
    flat[i] = `${nl}${r.chance(0.5) ? acc : ""}${oct + Math.floor(idx / 7)}`;
  }
  const n = barsOf(m.cf).flat().length;
  const harmony = r.chance(0.3)
    ? Array.from({ length: n }, () => (r.chance(0.2) ? r.pick(PINS) : "_")).join(" ")
    : undefined;
  return {
    id: `N${seed}`,
    key: m.key,
    metre: m.metre,
    ratio: m.ratio,
    cfPosition: m.cfPosition,
    cf: m.cf,
    cpt: flat.join(" "),
    ...(harmony ? { harmony } : {}),
  };
}

function oracle(cases: Case[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('tn2', 'tools/tn2_reference.py')",
    "tn2 = importlib.util.module_from_spec(spec); spec.loader.exec_module(tn2)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F, an = tn2.analyse(tn2.parse_key(c['key']), c['metre'], c['ratio'], tn2.parse_bars(c['cf']), tn2.parse_tokens(c['cpt']), c['cfPosition'], False, tn2.parse_pins(c.get('harmony')), p4=True)",
    "    out.append({'keys': sorted({f'{x.rule}|{x.severity}|{x.bars[0]}' for x in F}), 'analysis': an})",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as { keys: string[]; analysis: string[] | null }[];
}

describe("tonal florid engine against tools/tn2_reference.py", () => {
  it("agrees on 400 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 400 }, (_, k) => nearCase(7000 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const got = run(c);
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...want[k] });
    });
    expect(rules.size).toBeGreaterThan(20);
  }, 120_000);
});

describe("tonal florid exercises on the score model", () => {
  const profile = resolveProfile({ id: "kennan-tonal-1to1", version: "0.6.0" });
  it("the profile gives every florid rule the fixtures' severity", () => {
    for (const [rule, cases] of Object.entries(FLORID_RULES)) {
      const s = profile.rules[rule];
      expect(s?.enabled, rule).toBe(true);
      for (const c of cases ?? [undefined])
        expect(c ? s?.cases?.[c] : s?.severity, `${rule} ${c ?? ""}`).toBe(floridDefaults(rule, c));
    }
  });
  for (const f of fixtures)
    it(`${f.id} through analyse()`, () => {
      const score = tonalFixtureToScore({ ...f, cfPosition: f.cfPosition });
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`))];
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))];
      expect(got.sort()).toEqual(want.sort());
      if (f.analysis) expect(r.harmony).toEqual(f.analysis.replaceAll("|", " ").split(/\s+/));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|missing|unknown|\bnull\b/);
      }
    });
  it("every florid rule has an explanation with a source", () => {
    for (const rule of Object.keys(FLORID_RULES)) {
      const ex = EXPLANATIONS_TN2[rule] ?? EXPLANATIONS_TN[rule];
      expect(ex, rule).toBeDefined();
      expect(ex?.sources.length, rule).toBeGreaterThan(0);
    }
  });
  it("shows numerals as the beats fill, and judges the harmony at the end", () => {
    const f = fixtures[0] as Fx;
    const tokens = barsOf(f.cpt).flat();
    const blank = tokens.map((t, k) => (k < 4 ? t : "_")).join(" ");
    const r = analyse(tonalFixtureToScore({ ...f, cpt: blank }));
    expect(r.harmony?.slice(0, 2).every((x) => x !== null)).toBe(true);
    expect(r.harmony?.[2]).toBeNull();
    expect(r.deferred.map((d) => d.ruleId)).toContain("TN.HARM");
  });
});
