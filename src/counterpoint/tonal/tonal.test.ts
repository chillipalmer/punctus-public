// Kennan 1:1 (rulebook-tonal.md): the shared fixtures, and the engine against tools/tn_reference.py.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { analyse } from "../analysis";
import { tonalFixtureToScore, type TonalFixture } from "../../model/tonalLoader";
import { EXPLANATIONS_TN } from "../../feedback/tonal";
import { explain } from "../../feedback/explanations";
import { TONAL_RULES } from "./rules";

interface Fx extends TonalFixture {
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-first.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const keysOf = (f: TonalFixture) => {
  const r = analyse(tonalFixtureToScore(f));
  return {
    keys: [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`))].sort(),
    harmony: r.harmony,
    unsupported: r.unsupported,
  };
};

describe("tonal 1:1 fixtures (fixtures/tonal-first.json)", () => {
  for (const f of fixtures)
    it(`${f.id}: ${f.description}`, () => {
      const got = keysOf(f);
      expect(got.unsupported).toBeUndefined();
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.harmony).toEqual(f.analysis.replaceAll("|", " ").split(/\s+/));
    });
});

export { keysOf };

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

const KEYS = [
  "C major",
  "G major",
  "F major",
  "Bb major",
  "D major",
  "A minor",
  "E minor",
  "D minor",
  "G minor",
  "C minor",
  "F# minor",
];
const METRES = ["4/4", "3/4", "2/2", "4/2"];
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const PINS = [
  "I",
  "I6",
  "V",
  "V6",
  "IV",
  "ii6",
  "vi",
  "i",
  "iv",
  "V7",
  "vii°6",
  "I64",
  "ii°6",
  "VI",
];

function scaleNote(r: ReturnType<typeof rng>, key: string, lo: number, hi: number): string {
  const [tonic = "C", mode] = key.split(" ");
  // diatonic letters with the key's accidentals, from the signature of the parallel spelling
  const sig: Record<string, string> = {
    "C major": "",
    "G major": "F#",
    "F major": "Bb",
    "Bb major": "Bb Eb",
    "D major": "F# C#",
    "A minor": "",
    "E minor": "F#",
    "D minor": "Bb",
    "G minor": "Bb Eb",
    "C minor": "Bb Eb Ab",
    "F# minor": "F# C# G#",
  };
  const acc = new Map(
    (sig[key] ?? "")
      .split(" ")
      .filter(Boolean)
      .map((x) => [x[0] as string, x.slice(1)]),
  );
  const oct = r.int(lo, hi);
  const letter = r.pick(LETTERS);
  let a = acc.get(letter) ?? "";
  if (mode === "minor" && r.chance(0.35)) {
    // raise the sixth or seventh degree
    const t = LETTERS.indexOf(tonic[0] as string);
    const deg = (LETTERS.indexOf(letter) - t + 7) % 7;
    if (deg === 5 || deg === 6) a = a === "b" ? "" : a === "" ? "#" : "##";
  }
  if (r.chance(0.04)) a = a === "" ? "#" : "";
  if (a === "##") a = "#";
  return `${letter}${a}${oct}`;
}

function randomCase(seed: number) {
  const r = rng(seed);
  const key = r.pick(KEYS);
  const metre = r.pick(METRES);
  const beats = Number(metre.split("/")[0]);
  const nbars = r.int(2, 4);
  const pickup = r.chance(0.2) ? r.int(1, beats - 1) : 0;
  const shape = [...(pickup ? [pickup] : []), ...Array.from({ length: nbars }, () => beats), 1];
  const cfPosition = r.chance(0.5) ? "lower" : "upper";
  const [cfLo, cfHi, cpLo, cpHi] = cfPosition === "lower" ? [2, 3, 3, 5] : [4, 5, 2, 3];
  const mk = (lo: number, hi: number, blanks: boolean) =>
    shape
      .map((c) =>
        Array.from({ length: c }, () =>
          blanks && r.chance(0.05) ? "_" : scaleNote(r, key, lo, hi),
        ).join(" "),
      )
      .join(" | ");
  const cf = mk(cfLo, cfHi, false);
  const cpt = mk(cpLo, cpHi, true);
  const harmony = r.chance(0.3)
    ? shape
        .map((c) => Array.from({ length: c }, () => (r.chance(0.2) ? r.pick(PINS) : "_")).join(" "))
        .join(" | ")
    : undefined;
  return {
    id: `R${seed}`,
    description: "random",
    key,
    metre,
    cfPosition,
    cf,
    cpt,
    ...(harmony ? { harmony } : {}),
  };
}

function tnOracle(cases: TonalFixture[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('tn', 'tools/tn_reference.py')",
    "tn = importlib.util.module_from_spec(spec); spec.loader.exec_module(tn)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F, an = tn.analyse(tn.parse_key(c['key']), c['metre'], tn.parse_bars(c['cf']), tn.parse_bars(c['cpt']), c['cfPosition'], False, tn.parse_pins(c.get('harmony')), p4=True)",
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

describe("tonal engine against tools/tn_reference.py", () => {
  it("agrees on 600 random exercises", () => {
    const cases = Array.from({ length: 600 }, (_, k) => randomCase(1000 + k));
    const want = tnOracle(cases);
    let complete = 0;
    cases.forEach((c, k) => {
      const got = keysOf(c);
      const w = want[k] as { keys: string[]; analysis: string[] | null };
      expect({ id: c.id, keys: got.keys }).toEqual({ id: c.id, keys: w.keys });
      if (w.analysis) {
        complete++;
        expect({ id: c.id, harmony: got.harmony }).toEqual({ id: c.id, harmony: w.analysis });
      }
    });
    const rules = new Set(cases.flatMap((c) => keysOf(c).keys.map((k) => k.split("|")[0])));
    expect(rules.size).toBeGreaterThan(25);
    expect(complete).toBeGreaterThan(200);
  });
});

/** Near-misses: a model solution with one or two notes moved a step or a third, maybe a pin. */
function nearCase(seed: number) {
  const r = rng(seed);
  const models = fixtures.filter((f) => f.id.endsWith("MODEL") || f.analysis);
  const m = r.pick(models);
  const bars = m.cpt.split("|").map((b) => b.trim().split(/\s+/));
  const flat = bars.flat();
  for (let k = r.int(1, 2); k > 0; k--) {
    const i = r.int(0, flat.length - 1);
    const p = flat[i] as string;
    if (p === "_") continue;
    const letter = LETTERS.indexOf(p[0] as string);
    const oct = Number(p.slice(-1));
    const acc = p.slice(1, -1);
    const move = r.pick([-2, -1, 1, 2]);
    const idx = letter + move;
    const nl = LETTERS[(idx + 7) % 7] as string;
    const no = oct + Math.floor(idx / 7);
    flat[i] = `${nl}${nl === p[0] ? acc : r.chance(0.3) ? acc : ""}${no}`;
  }
  let k = 0;
  const cpt = bars.map((b) => b.map(() => flat[k++]).join(" ")).join(" | ");
  const n = flat.length;
  const harmony = r.chance(0.4)
    ? bars.map((b) => b.map(() => (r.chance(0.15) ? r.pick(PINS) : "_")).join(" ")).join(" | ")
    : undefined;
  void n;
  return {
    ...m,
    id: `N${seed}`,
    cpt,
    ...(harmony ? { harmony } : { harmony: undefined }),
    fragment: false,
  };
}

describe("tonal engine against tools/tn_reference.py, near the models", () => {
  it("agrees on 400 near-misses", () => {
    const cases = Array.from({ length: 400 }, (_, k) => nearCase(5000 + k)).map(
      ({ id, description, key, metre, cfPosition, cf, cpt, harmony }) => ({
        id,
        description,
        key,
        metre,
        cfPosition,
        cf,
        cpt,
        ...(harmony ? { harmony } : {}),
      }),
    );
    const want = tnOracle(cases);
    cases.forEach((c, k) => {
      const got = keysOf(c);
      const w = want[k] as { keys: string[]; analysis: string[] | null };
      expect({ id: c.id, keys: got.keys, harmony: got.harmony }).toEqual({
        id: c.id,
        keys: w.keys,
        harmony: w.analysis,
      });
    });
  });
});

describe("tonal explanations", () => {
  it("cover every tonal rule, each with a source", () => {
    expect(Object.keys(EXPLANATIONS_TN).sort()).toEqual(Object.keys(TONAL_RULES).sort());
    for (const ex of Object.values(EXPLANATIONS_TN)) expect(ex.sources.length).toBeGreaterThan(0);
  });

  it("read naturally for every finding, in beats", () => {
    const cases = [...fixtures, ...Array.from({ length: 150 }, (_, k) => randomCase(9000 + k))];
    for (const c of cases) {
      const score = tonalFixtureToScore(c);
      for (const f of analyse(score).findings) {
        const { title, text } = explain(score, f);
        expect(title, f.id).not.toBe(f.ruleId);
        expect(text, `${c.id} ${f.id}`).not.toMatch(
          /undefined|\bNaN\b|missing|unknown|an empty bar|\b[aA] [aeio]|^Bars? /,
        );
        expect(text.length, f.id).toBeGreaterThan(15);
      }
    }
  });
});
