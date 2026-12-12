// Kennan's modulation (rulebook-tonal-modulation.md): the shared fixtures through the score model,
// and the engine against tools/tnm_reference.py on near-misses of the models.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { explain } from "../../feedback/explanations";
import { keyOf, parseKey } from "./key";
import { closelyRelated, keyShort } from "./modulation";
import { resolveProfile } from "../profiles";

interface Fx extends TonalFixture {
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
  keyAnalysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-modulation.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

/**
 * The shown numerals ("C: I", "I=G: IV") back to the reference's two rows: the plain labels
 * ("I=IV") and the key of each beat ("C/G" on a pivot).
 */
function unkey(harmony: readonly (string | null)[]): {
  labels: string[] | null;
  keys: string[] | null;
} {
  if (harmony.some((h) => h === null)) return { labels: null, keys: null };
  let cur = "";
  const labels: string[] = [];
  const keys: string[] = [];
  for (const h of harmony as string[]) {
    const pivot = /^(.+)=(.+): (.+)$/.exec(h);
    if (pivot) {
      labels.push(`${pivot[1]}=${pivot[3]}`);
      keys.push(`${cur}/${pivot[2]}`);
      cur = pivot[2] as string;
      continue;
    }
    const start = /^([^:]+): (.+)$/.exec(h);
    if (start) {
      cur = start[1] as string;
      labels.push(start[2] as string);
    } else labels.push(h);
    keys.push(cur);
  }
  return { labels, keys };
}

const run = (f: TonalFixture) => {
  const r = analyse(tonalFixtureToScore(f));
  const u = unkey(r.harmony ?? []);
  return {
    keys: [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`))].sort(),
    labels: u.labels,
    keyAnalysis: u.keys,
    unsupported: r.unsupported,
  };
};

describe("modulation fixtures (fixtures/tonal-modulation.json)", () => {
  for (const f of fixtures)
    it(`${f.id}: ${f.description}`, () => {
      const got = run(f);
      expect(got.unsupported).toBeUndefined();
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.labels).toEqual(f.analysis.replaceAll("|", " ").split(/\s+/));
      if (f.keyAnalysis) expect(got.keyAnalysis).toEqual(f.keyAnalysis.split(/\s+/));
    });
});

describe("the key plan", () => {
  it("names keys as Kennan's numerals row does", () => {
    expect(keyShort(keyOf(parseKey("C major")))).toBe("C");
    expect(keyShort(keyOf(parseKey("A minor")))).toBe("a");
  });
  it("relates the five closely related keys", () => {
    const c = keyOf(parseKey("C major"));
    for (const k of ["G major", "F major", "A minor", "E minor", "D minor"])
      expect(closelyRelated(c, keyOf(parseKey(k))), k).toBe(true);
    for (const k of ["D major", "Bb major", "B minor", "C minor"])
      expect(closelyRelated(c, keyOf(parseKey(k))), k).toBe(false);
  });
  it("the Kennan profile judges every modulation rule as an error", () => {
    const p = resolveProfile({ id: "kennan-tonal-1to1", version: "0.6.0" });
    for (const r of ["TN.MOD.PIVOT", "TN.MOD.CADENCE", "TN.MOD.CONFIRM", "TN.MOD.PLAN"])
      expect(p.rules[r]?.severity, r).toBe("error");
  });
  it("shows no numerals until every beat is filled", () => {
    const f = fixtures[0] as Fx;
    const flat = f.cpt.split(/\s+/);
    const i = flat.findIndex((x) => x !== "|");
    flat[i] = "_";
    const r = analyse(tonalFixtureToScore({ ...f, cpt: flat.join(" ") }));
    expect(r.harmony?.every((h) => h === null)).toBe(true);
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
const PINS = ["I", "V", "IV", "ii6", "vi", "V/V", "I=IV", "vi=ii", "V=I", "iv6=ii6", "V7"];
const models = fixtures.filter((f) => !f.harmony);

/** A model with one to three notes moved a step or a third, or altered by a half step. */
function nearCase(seed: number): TonalFixture {
  const r = rng(seed);
  const m = r.pick(models);
  const bars = m.cpt.split("|").map((b) => b.trim().split(/\s+/));
  const flat = bars.flat();
  for (let k = r.int(1, 3); k > 0; k--) {
    const i = r.int(0, flat.length - 1);
    const p = flat[i] as string;
    const letter = LETTERS.indexOf(p[0] as string);
    const oct = Number(p.slice(-1));
    const acc = p.slice(1, -1);
    if (r.chance(0.4)) flat[i] = `${p[0]}${r.pick(["", "#", "b"].filter((a) => a !== acc))}${oct}`;
    else {
      const idx = letter + r.pick([-2, -1, 1, 2]);
      const nl = LETTERS[(idx + 7) % 7] as string;
      flat[i] = `${nl}${r.pick(["", "#", acc])}${oct + Math.floor(idx / 7)}`;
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
    keys: m.keys as string,
    metre: m.metre,
    cfPosition: m.cfPosition,
    cf: m.cf,
    cpt,
    chromatic: true,
    ...(harmony ? { harmony } : {}),
  };
}

function oracle(
  cases: TonalFixture[],
): { keys: string[]; labels: string[] | null; keyAnalysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('tnm', 'tools/tnm_reference.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F, labels, keys = m.analyse(m.parse_plan(c['keys']), c['metre'], m.parse_bars(c['cf']), m.parse_bars(c['cpt']), c['cfPosition'], m.parse_pins(c.get('harmony')))",
    "    out.append({'keys': sorted({f'{x.rule}|{x.severity}|{x.bars[0]}' for x in F}), 'labels': labels, 'keyAnalysis': keys})",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as ReturnType<typeof oracle>;
}

describe("the modulation engine against the reference checker", () => {
  it("agrees on 400 near-misses of the models", () => {
    const cases = Array.from({ length: 400 }, (_, k) => nearCase(17000 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const got = run(c);
      const w = want[k] as (typeof want)[number];
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      expect({ id: c.id, findings: got.keys, labels: got.labels, keys: got.keyAnalysis }).toEqual({
        id: c.id,
        findings: w.keys,
        labels: w.labels,
        keys: w.keyAnalysis,
      });
    });
    for (const r of ["TN.MOD.PIVOT", "TN.CROSS_RELATION"]) expect(rules).toContain(r);
  }, 180_000);
});

describe("modulation explanations", () => {
  it("read naturally for every finding", () => {
    for (const c of [...fixtures, ...Array.from({ length: 80 }, (_, k) => nearCase(19000 + k))]) {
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
