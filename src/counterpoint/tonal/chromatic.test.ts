// Kennan's chromatic exercises (rulebook-tonal-chromatic.md): the shared fixtures, 1:1 and 2:1,
// and the engine against tools/tn_reference.py and tools/tn2_reference.py with chromatic=True.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { explain } from "../../feedback/explanations";
import { label, parseLabel, readings } from "./harmony";
import { keyOf, parseKey } from "./key";
import { parsePitch, type Pitch } from "../../music/pitch";
import { resolveProfile } from "../profiles";
import { analyseFlorid, FLORID_SEVERITIES, floridDefaults, floridNumerals } from "./florid";
import { rhythmFromBars, type Strength } from "./rules";

interface Fx extends TonalFixture {
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const load = (path: string) =>
  (JSON.parse(readFileSync(path, "utf8")) as { fixtures: Fx[] }).fixtures;
const oneToOne = load("fixtures/tonal-chromatic.json");
const florid = load("fixtures/tonal-chromatic-florid.json");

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

/**
 * 1:1 through the score model and the Kennan profile; 2:1 through the engine itself, because the
 * score marks a finding about motion into a beat from the beat before (floridScore.ts).
 */
const keysOf = (f: TonalFixture) => {
  if (!f.ratio) {
    const r = analyse(tonalFixtureToScore(f));
    return {
      keys: [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`))].sort(),
      harmony: r.harmony,
      unsupported: r.unsupported,
    };
  }
  const cfBars = barsOf(f.cf);
  const cf = cfBars.flat().map(parsePitch);
  const tokens = barsOf(f.cpt).flat().map(parsePitch);
  const n = cf.length;
  const beats: Pitch[][] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const size = i === n - 1 ? 1 : (f.ratio as number);
    beats.push(tokens.slice(k, k + size));
    k += size;
  }
  const pins = f.harmony
    ? barsOf(f.harmony)
        .flat()
        .map((x) => (x === "_" || x === "?" ? null : x))
    : [];
  const r = analyseFlorid(
    {
      key: keyOf(parseKey(f.key)),
      strength: strengthOf(f.metre, cfBars),
      cf,
      beats,
      ratio: f.ratio as 2 | 3 | 4,
      cfPosition: f.cfPosition as "lower" | "upper",
      fragment: f.fragment ?? false,
      pins,
      chromatic: f.chromatic ?? false,
      rhythm: rhythmFromBars(
        f.metre,
        cfBars.map((b) => b.length),
      ),
    },
    floridDefaults,
  );
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.beat}`))].sort(),
    harmony: r.reading ? floridNumerals(r.reading, f.cfPosition as "lower" | "upper") : null,
    unsupported: undefined,
  };
};

for (const [name, fixtures] of [
  ["fixtures/tonal-chromatic.json", oneToOne],
  ["fixtures/tonal-chromatic-florid.json", florid],
] as const)
  describe(`chromatic fixtures (${name})`, () => {
    for (const f of fixtures)
      it(`${f.id}: ${f.description}`, () => {
        const got = keysOf(f);
        expect(got.unsupported).toBeUndefined();
        const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
        expect(got.keys).toEqual(want);
        if (f.analysis) expect(got.harmony).toEqual(f.analysis.replaceAll("|", " ").split(/\s+/));
      });
  });

describe("the altered chords", () => {
  it("label applied chords with the figure before the slash", () => {
    const key = keyOf(parseKey("C major"));
    const labels = readings(key, parsePitch("D3"), parsePitch("F#4"), true).map(label);
    expect(labels).toContain("V/V");
    const sev = readings(key, parsePitch("F#3"), parsePitch("C5"), true).map(label);
    expect(sev).toContain("V65/V");
  });
  it("are read only in chromatic exercises", () => {
    const key = keyOf(parseKey("C major"));
    expect(readings(key, parsePitch("D3"), parsePitch("F#4")).length).toBe(0);
  });
  it("parse pinned numerals with a slash", () => {
    expect(parseLabel("V65/V")).toEqual(["V/V", "65"]);
    expect(parseLabel("vii°7/ii")).toEqual(["vii°/ii", "7"]);
    expect(parseLabel("N6")).toEqual(["N", "6"]);
    expect(parseLabel("V/vi")).toEqual(["V/vi", null]);
  });
  it("the Kennan profile gives every chromatic rule the reference's severity", () => {
    const p = resolveProfile({ id: "kennan-tonal-1to1", version: "0.6.0" });
    for (const r of [
      "TN.CHROM.SPELLING",
      "TN.CHROM.UNEXPLAINED",
      "TN.CHROM.RESOLUTION",
      "TN.CHROM.TARGET",
      "TN.CROSS_RELATION",
    ])
      expect(p.rules[r]?.severity, r).toBe(FLORID_SEVERITIES[r]);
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
const PINS = ["I", "V", "V6", "IV", "i", "V/V", "V65/V", "V6/vi", "V7/IV", "vii°7/V", "N6", "VII"];

/** A model with one to three notes moved a step or a third, or altered by a half step. */
function nearCase(seed: number, models: readonly Fx[]): TonalFixture {
  const r = rng(seed);
  const m = r.pick(models);
  const bars = m.cpt.split("|").map((b) => b.trim().split(/\s+/));
  const flat = bars.flat();
  for (let k = r.int(1, 3); k > 0; k--) {
    const i = r.int(0, flat.length - 1);
    const p = flat[i] as string;
    if (p === "_") continue;
    const letter = LETTERS.indexOf(p[0] as string);
    const oct = Number(p.slice(-1));
    const acc = p.slice(1, -1);
    if (r.chance(0.5)) {
      // alter by a half step: the same letter
      flat[i] = `${p[0]}${r.pick(["", "#", "b"].filter((a) => a !== acc))}${oct}`;
    } else {
      const idx = letter + r.pick([-2, -1, 1, 2]);
      const nl = LETTERS[(idx + 7) % 7] as string;
      flat[i] = `${nl}${r.pick(["", "#", "b", acc])}${oct + Math.floor(idx / 7)}`;
    }
  }
  let k = 0;
  const cpt = bars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
  const n = m.cf.split(/[|\s]+/).filter(Boolean).length;
  const harmony = r.chance(0.3)
    ? Array.from({ length: n }, () => (r.chance(0.2) ? r.pick(PINS) : "_")).join(" ")
    : undefined;
  return {
    id: `N${seed}`,
    description: "near-miss",
    key: m.key,
    metre: m.metre,
    cfPosition: m.cfPosition,
    cf: m.cf,
    cpt,
    chromatic: true,
    ...(m.ratio ? { ratio: m.ratio } : {}),
    ...(harmony ? { harmony } : {}),
  };
}

function oracle(cases: TonalFixture[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "def mod(name):",
    "    spec = importlib.util.spec_from_file_location(name, f'tools/{name}_reference.py')",
    "    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m",
    "tn, tn2 = mod('tn'), mod('tn2')",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    if c.get('ratio'):",
    "        F, an = tn2.analyse(tn2.parse_key(c['key']), c['metre'], c['ratio'], tn2.parse_bars(c['cf']), tn2.parse_tokens(c['cpt']), c['cfPosition'], False, tn2.parse_pins(c.get('harmony')), chromatic=True, p4=True)",
    "    else:",
    "        F, an = tn.analyse(tn.parse_key(c['key']), c['metre'], tn.parse_bars(c['cf']), tn.parse_bars(c['cpt']), c['cfPosition'], False, tn.parse_pins(c.get('harmony')), chromatic=True, p4=True)",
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

describe("the chromatic engine against the reference checkers", () => {
  for (const [name, models, count, seed] of [
    ["1:1", oneToOne, 500, 7000],
    ["2:1", florid, 300, 8000],
  ] as const)
    it(`agrees on ${count} ${name} near-misses of the fixtures`, () => {
      const cases = Array.from({ length: count }, (_, k) => nearCase(seed + k, models));
      const want = oracle(cases);
      const rules = new Set<string>();
      cases.forEach((c, k) => {
        const got = keysOf(c);
        const w = want[k] as { keys: string[]; analysis: string[] | null };
        got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
        expect({ id: c.id, keys: got.keys, harmony: got.harmony }).toEqual({
          id: c.id,
          keys: w.keys,
          harmony: w.analysis,
        });
      });
      for (const r of ["TN.CROSS_RELATION", "TN.CHROM.RESOLUTION"]) expect(rules).toContain(r);
    }, 120_000);
});

describe("chromatic explanations", () => {
  it("read naturally for every finding", () => {
    const cases = [
      ...oneToOne,
      ...florid,
      ...Array.from({ length: 80 }, (_, k) => nearCase(9500 + k, oneToOne)),
      ...Array.from({ length: 80 }, (_, k) => nearCase(9700 + k, florid)),
    ];
    for (const c of cases) {
      const score = tonalFixtureToScore(c);
      for (const f of analyse(score).findings) {
        const { title, text } = explain(score, f);
        expect(title, f.id).not.toBe(f.ruleId);
        expect(text, `${c.id} ${f.ruleId}`).not.toMatch(
          /undefined|\bNaN\b|missing|unknown|an empty bar|\b[aA] [aeio]|^Bars? /,
        );
      }
    }
  });
});
