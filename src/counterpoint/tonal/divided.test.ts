// Kennan's divided activity (rulebook-tonal-divided.md): the shared fixtures, and the engine
// against tools/tnd_reference.py.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parsePitch } from "../../music/pitch";
import { floridDefaults } from "./florid";
import { SYNC_SEVERITIES } from "./fourth";
import { analyseDivided, DIVIDED_SEVERITIES, parsePulseVoice } from "./divided";
import { label } from "./harmony";
import { keyOf, parseKey } from "./key";
import type { Strength } from "./rules";
import { analyse } from "../analysis";
import { dividedFixtureToScore } from "../../model/dividedLoader";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_TND } from "../../feedback/tonalDivided";
import { resolveProfile } from "../profiles";
import { DIVIDED_RULES } from "./divided";
import { checkInvariants } from "../../model/invariants";

interface Case {
  id: string;
  key: string;
  metre: string;
  pulse: number;
  basis: { upper: string; lower: string };
  upper: string;
  lower: string;
  fragment?: boolean;
}
interface Fx extends Case {
  description: string;
  expect: { rule: string; severity: string; beat: number }[];
  analysis?: string;
}
const fixtures = (
  JSON.parse(readFileSync("fixtures/tonal-divided.json", "utf8")) as { fixtures: Fx[] }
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

/** The divided defaults: its own rules, then fourth species, then the florid table. */
export const dividedDefaults = (rule: string, kase?: string) => {
  const d = DIVIDED_SEVERITIES[rule] ?? SYNC_SEVERITIES[rule];
  if (d === undefined) return floridDefaults(rule, kase);
  if (typeof d === "string") return d;
  return kase !== undefined ? (d[kase] ?? null) : null;
};

function run(c: Case) {
  const bu = barsOf(c.basis.upper);
  const basisUpper = bu.flat().map(parsePitch);
  const basisLower = barsOf(c.basis.lower).flat().map(parsePitch);
  const n = basisUpper.length;
  const u = parsePulseVoice(c.upper, n, c.pulse, parsePitch);
  const l = parsePulseVoice(c.lower, n, c.pulse, parsePitch);
  const r = analyseDivided(
    {
      key: keyOf(parseKey(c.key)),
      strength: strengthOf(c.metre, bu),
      pulse: c.pulse,
      basisUpper,
      basisLower,
      upper: u.notes,
      lower: l.notes,
      opening: { upper: u.opening, lower: l.opening },
      fragment: c.fragment ?? false,
    },
    dividedDefaults,
  );
  return {
    keys: [...new Set(r.findings.map((f) => `${f.rule}|${f.severity}|${f.beat}`))].sort(),
    analysis: r.reading.map((x) => (x ? label(x) : "?")),
  };
}

describe("tonal divided-activity fixtures (fixtures/tonal-divided.json)", () => {
  for (const f of fixtures)
    it(`${f.id}: ${f.description}`, () => {
      const got = run(f);
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.analysis).toEqual(f.analysis.split(/\s+/));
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

/** A fixture with one to three pulses changed: a note moved, held, or struck. */
function nearCase(seed: number): Case {
  const r = rng(seed);
  const m = r.pick(fixtures);
  const voice = r.chance(0.5) ? "upper" : "lower";
  const toks = m[voice].split(/\s+/).filter((t) => t !== "|");
  for (let k = r.int(1, 3); k > 0; k--) {
    const i = r.int(1, toks.length - 2);
    const p = toks[i] as string;
    if (p === "-") {
      let j = i - 1;
      while (j > 0 && toks[j] === "-") j--;
      const src = toks[j] as string;
      if (src !== "r" && r.chance(0.5)) toks[i] = src.replace(/\d$/, (o) => o);
      else continue;
      const letter = LETTERS.indexOf(src[0] as string);
      const idx = letter + r.pick([-1, 1]);
      toks[i] = `${LETTERS[(idx + 7) % 7]}${Number(src.slice(-1)) + Math.floor(idx / 7)}`;
    } else if (p !== "r") {
      if (r.chance(0.3)) toks[i] = "-";
      else {
        const letter = LETTERS.indexOf(p[0] as string);
        const oct = Number(p.slice(-1));
        const idx = letter + r.pick([-2, -1, 1, 2]);
        toks[i] = `${LETTERS[(idx + 7) % 7]}${oct + Math.floor(idx / 7)}`;
      }
    }
  }
  return {
    id: `N${seed}`,
    key: m.key,
    metre: m.metre,
    pulse: m.pulse,
    basis: m.basis,
    upper: voice === "upper" ? toks.join(" ") : m.upper,
    lower: voice === "lower" ? toks.join(" ") : m.lower,
    ...(m.fragment ? { fragment: true } : {}),
  };
}

function oracle(cases: Case[]): { keys: string[]; analysis: string[] | null }[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('tnd', 'tools/tnd_reference.py')",
    "tnd = importlib.util.module_from_spec(spec); spec.loader.exec_module(tnd)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F, an = tnd.analyse(tnd.parse_key(c['key']), c['metre'], c['pulse'], tnd.parse_bars(c['basis']['upper']), tnd.parse_bars(c['basis']['lower']), c['upper'], c['lower'], c.get('fragment', False))",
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

describe("tonal divided-activity engine against tools/tnd_reference.py", () => {
  it("agrees on 400 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 400 }, (_, k) => nearCase(9000 + k));
    const want = oracle(cases);
    const rules = new Set<string>();
    cases.forEach((c, k) => {
      const got = run(c);
      got.keys.forEach((x) => rules.add(x.split("|")[0] as string));
      expect({ id: c.id, ...got }).toEqual({ id: c.id, ...want[k] });
    });
    expect(rules.size).toBeGreaterThan(12);
  }, 120_000);
});

describe("tonal divided activity on the score model", () => {
  const profile = resolveProfile({ id: "kennan-tonal-1to1", version: "0.6.0" });
  it("the profile gives every divided-activity rule the fixtures' severity", () => {
    for (const [rule, cases] of Object.entries(DIVIDED_RULES)) {
      const s = profile.rules[rule];
      expect(s?.enabled, rule).toBe(true);
      for (const c of cases ?? [undefined])
        expect(c ? s?.cases?.[c] : s?.severity, `${rule} ${c ?? ""}`).toBe(
          dividedDefaults(rule, c),
        );
    }
  });
  for (const f of fixtures)
    it(`${f.id} through analyse()`, () => {
      const score = dividedFixtureToScore(f);
      expect(checkInvariants(score)).toEqual([]);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const got = [...new Set(r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[1]}`))];
      const want = [...new Set(f.expect.map((e) => `${e.rule}|${e.severity}|${e.beat}`))];
      expect(got.sort()).toEqual(want.sort());
      if (f.analysis) expect(r.harmony).toEqual(f.analysis.split(/\s+/));
      for (const x of r.findings) {
        const { title, text } = explain(score, x);
        expect(title, x.id).not.toBe(x.ruleId);
        expect(text, `${f.id} ${x.id}`).not.toMatch(/undefined|\bNaN\b|missing|unknown|\bnull\b/);
      }
    });
  it("every divided-activity rule has an explanation with a source", () => {
    for (const rule of Object.keys(DIVIDED_RULES)) {
      const ex = EXPLANATIONS_TND[rule];
      expect(ex, rule).toBeDefined();
      expect(ex?.sources.length, rule).toBeGreaterThan(0);
    }
  });
  it("starts from the basis, one note a beat, every voice editable", () => {
    const f = fixtures[0] as Fx;
    const score = dividedFixtureToScore({
      id: f.id,
      description: f.description,
      key: f.key,
      metre: f.metre,
      pulse: f.pulse,
      basis: f.basis,
    });
    expect(checkInvariants(score)).toEqual([]);
    expect(score.voices.every((v) => v.editable)).toBe(true);
    const r = analyse(score);
    expect(r.harmony).toEqual((f.analysis ?? "").split(/\s+/));
    expect(r.findings.map((x) => x.ruleId)).toContain("TND.PULSE.GAP");
  });
});
