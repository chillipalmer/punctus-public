// Kennan's harmonic rhythm and cadences (rulebook-tonal-harmonic-rhythm.md): the shared fixtures
// through the app, and the engines against tools/tn_reference.py and tools/tn2_reference.py with
// the harmonic-rhythm layer on (p4).
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { explain } from "../../feedback/explanations";
import { parsePitch, type Pitch } from "../../music/pitch";
import { analyseFlorid, floridDefaults, floridNumerals } from "./florid";
import { keyOf, parseKey } from "./key";
import { rhythmFromBars, type Strength } from "./rules";

interface Fx extends TonalFixture {
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
  hornFifths?: boolean;
}
const load = (path: string) =>
  (JSON.parse(readFileSync(path, "utf8")) as { fixtures: Fx[] }).fixtures;
const ONE = load("fixtures/tonal-harmonic-rhythm.json");
const FLORID = load("fixtures/tonal-harmonic-rhythm-florid.json");
/** The app always reads the harmonic rhythm: the fixtures that switch it off are Python's only. */
const inApp = (f: Fx) => f.p4 !== false && f.hornFifths !== false;

const barsOf = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));
const keySet = (xs: { rule: string; severity: string; beat: number }[]) =>
  [...new Set(xs.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
const numerals = (s: string) => s.replaceAll("|", " ").split(/\s+/);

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

/** The florid engine on a fixture, with the harmonic rhythm. */
function runFlorid(c: TonalFixture) {
  const cfBars = barsOf(c.cf);
  const cf = cfBars.flat().map(parsePitch);
  const tokens = barsOf(c.cpt).flat().map(parsePitch);
  const n = cf.length;
  const ratio = c.ratio as 2 | 3 | 4;
  const beats: Pitch[][] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const size = i === n - 1 ? 1 : ratio;
    beats.push(tokens.slice(k, k + size));
    k += size;
  }
  const pins = c.harmony
    ? barsOf(c.harmony)
        .flat()
        .map((x) => (x === "_" || x === "?" ? null : x))
    : [];
  const cfPosition = c.cfPosition as "lower" | "upper";
  const r = analyseFlorid(
    {
      key: keyOf(parseKey(c.key)),
      strength: strengthOf(c.metre, cfBars),
      cf,
      beats,
      ratio,
      cfPosition,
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
    analysis: r.reading ? floridNumerals(r.reading, cfPosition) : null,
  };
}

describe("harmonic rhythm 1:1 fixtures through the app (fixtures/tonal-harmonic-rhythm.json)", () => {
  for (const f of ONE.filter(inApp))
    it(`${f.id}: ${f.description}`, () => {
      const score = tonalFixtureToScore(f);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`))];
      expect(got.sort()).toEqual(keySet(f.expect));
      if (f.analysis) expect(r.harmony).toEqual(numerals(f.analysis));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|unknown|\bnull\b/);
      }
    });
});

describe("harmonic rhythm florid fixtures (fixtures/tonal-harmonic-rhythm-florid.json)", () => {
  for (const f of FLORID.filter(inApp)) {
    it(`${f.id}: ${f.description}`, () => {
      const got = runFlorid(f);
      expect(got.keys).toEqual(keySet(f.expect));
      if (f.analysis) expect(got.analysis).toEqual(numerals(f.analysis));
    });
    it(`${f.id} through analyse()`, () => {
      const score = tonalFixtureToScore(f);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`))];
      expect(got.sort()).toEqual(keySet(f.expect));
      if (f.analysis) expect(r.harmony).toEqual(numerals(f.analysis));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|unknown|\bnull\b/);
      }
    });
  }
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
const PINS = ["I", "V", "IV", "ii6", "vi", "I64+V", "ii+V", "V7"];

/** A fixture with one to three counterpoint notes moved by a step or a third, maybe pins. */
function nearCase(seed: number, from: readonly Fx[], pins: boolean): TonalFixture {
  const r = rng(seed);
  const m = r.pick(from);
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
  const cfBars = barsOf(m.cf);
  const cpt = m.ratio
    ? flat.join(" ")
    : (() => {
        let k = 0;
        return cfBars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
      })();
  const n = cfBars.flat().length;
  const harmony =
    pins && r.chance(0.3)
      ? Array.from({ length: n }, () => (r.chance(0.2) ? r.pick(PINS) : "_")).join(" ")
      : undefined;
  return {
    id: `H${seed}`,
    description: "",
    key: m.key,
    metre: m.metre,
    cfPosition: m.cfPosition,
    cf: m.cf,
    cpt,
    ...(m.ratio ? { ratio: m.ratio } : {}),
    ...(m.phrases ? { phrases: m.phrases } : {}),
    ...(harmony ? { harmony } : {}),
  };
}

function oracle(cases: TonalFixture[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "def load(name):",
    "    spec = importlib.util.spec_from_file_location(name, f'tools/{name}_reference.py')",
    "    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m",
    "tn, tn2 = load('tn'), load('tn2')",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    if c.get('ratio'):",
    "        F, an = tn2.analyse(tn2.parse_key(c['key']), c['metre'], c['ratio'], tn2.parse_bars(c['cf']), tn2.parse_tokens(c['cpt']), c['cfPosition'], False, tn2.parse_pins(c.get('harmony')), p4=True, phrases=c.get('phrases'))",
    "    else:",
    "        F, an = tn.analyse(tn.parse_key(c['key']), c['metre'], tn.parse_bars(c['cf']), tn.parse_bars(c['cpt']), c['cfPosition'], False, tn.parse_pins(c.get('harmony')), p4=True, phrases=c.get('phrases'))",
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

describe("harmonic rhythm engines against the Python references", () => {
  it("agree on 300 florid near-misses", () => {
    const cases = Array.from({ length: 300 }, (_, k) => nearCase(11000 + k, FLORID, true));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const got = runFlorid(c);
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...want[k] });
    });
    expect(rules.has("TN2.HARM.SPLIT")).toBe(true);
  }, 180_000);

  it("agree on 300 1:1 near-misses", () => {
    const cases = Array.from({ length: 300 }, (_, k) => nearCase(12000 + k, ONE, false));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const r = analyse(tonalFixtureToScore(c));
      const keys = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`))];
      keys.forEach((x) => rules.add(x.split("|")[0] as string));
      const w = want[k] as { keys: string[]; analysis: string[] | null };
      expect({ id: c.id, keys: keys.sort() }).toEqual({ id: c.id, keys: w.keys });
      if (w.analysis) expect({ id: c.id, h: r.harmony }).toEqual({ id: c.id, h: w.analysis });
    });
    expect(rules.has("TN.CAD.INTERIOR")).toBe(true);
  }, 120_000);
});
