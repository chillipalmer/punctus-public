// Kennan's later three-voice exercises (rulebook-three-voice-kennan.md): the shared fixtures,
// and the engine against tools/t3k_reference.py on cases near them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePitch } from "../../music/pitch";
import { PROFILES, resolveProfile } from "../profiles";
import { keyOf, parseKey } from "../tonal/key";
import { label } from "../tonal/harmony";
import { severityOf } from "../tonal/score";
import { parsePulseVoice } from "../tonal/divided";
import { VOICES } from "./engine";
import { params3v, type Voice3 } from "./params";
import { beatStrength } from "./score";
import { analyseKennan3, type KennanKind } from "./kennan";
import { analyse } from "../analysis";
import { kennan3FixtureToScore } from "../../model/kennan3Loader";
import { explain } from "../../feedback/explanations";

export interface FxK {
  id: string;
  description: string;
  key: string;
  metre: string;
  kind: KennanKind;
  pulse: number;
  cf?: Voice3;
  basis?: Record<Voice3, string>;
  basis_cf?: Voice3;
  harmony?: string;
  edit?: Voice3[];
  voices: Record<Voice3, string>;
  fragment?: boolean;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  analysis?: string | null;
}

export const FIXTURES_K = (
  JSON.parse(readFileSync("fixtures/three-voice-kennan.json", "utf8")) as { fixtures: FxK[] }
).fixtures;

const ID = "kennan-tonal-1to1";
const tok = (s: string) => s.replaceAll("|", " ").split(/\s+/).filter(Boolean);
const bars = (s: string) => s.split("|").map((b) => tok(b));

/** Beats per bar of a pulse voice (the last bar holds the final). */
const shapeOf = (s: string, p: number) =>
  bars(s).map((b) => (b.length === 1 ? 1 : Math.floor(b.length / p)));

export function runK(f: FxK): { keys: string[]; analysis: string[] | null } {
  const p3 = params3v(ID);
  const profile = resolveProfile({ id: ID, version: PROFILES[ID]?.version ?? "" });
  const shape = f.basis
    ? bars(f.basis.upper).map((b) => b.length)
    : shapeOf(f.voices.upper, f.pulse);
  const n = shape.reduce((a, b) => a + b, 0);
  const parsed = Object.fromEntries(
    VOICES.map((v) => [v, parsePulseVoice(f.voices[v], n, f.pulse, parsePitch)]),
  ) as Record<Voice3, ReturnType<typeof parsePulseVoice>>;
  const r = analyseKennan3(
    {
      key: keyOf(parseKey(f.key)),
      kind: f.kind,
      strength: beatStrength(f.metre, shape),
      pulse: f.pulse,
      n,
      voices: {
        upper: parsed.upper.notes,
        middle: parsed.middle.notes,
        lower: parsed.lower.notes,
      },
      opening: {
        upper: parsed.upper.opening,
        middle: parsed.middle.opening,
        lower: parsed.lower.opening,
      },
      ...(f.basis
        ? {
            basis: {
              upper: tok(f.basis.upper).map(parsePitch),
              middle: tok(f.basis.middle).map(parsePitch),
              lower: tok(f.basis.lower).map(parsePitch),
            },
          }
        : {}),
      basisCf: f.basis_cf ?? "upper",
      ...(f.harmony ? { harmony: tok(f.harmony) } : {}),
      cf: f.cf ?? "upper",
      ...(f.edit ? { edit: f.edit } : {}),
      fragment: f.fragment ?? false,
    },
    p3,
    profile,
    severityOf(profile),
  );
  return {
    keys: [...new Set(r.findings.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort(),
    analysis: r.reading ? r.reading.map((x) => (x ? label(x) : "?")) : null,
  };
}

describe("Kennan's later three-voice fixtures", () => {
  for (const f of FIXTURES_K)
    it(`${f.id}: ${f.description}`, () => {
      const got = runK(f);
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(got.keys).toEqual(want);
      if (f.analysis) expect(got.analysis?.join(" ")).toBe(f.analysis);
    });
});

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2 ** 32;
  };
  return {
    int: (a: number, b: number) => a + Math.floor(next() * (b - a + 1)),
    pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)] as T,
    chance: (q: number) => next() < q,
  };
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];

/** Move one token by a step or a leap, or turn it into a held pulse; keep "-" and "r". */
function nudge(x: string, r: ReturnType<typeof rng>, first: boolean): string {
  if (x === "-" || x === "r") return first ? x : r.chance(0.5) ? x : "E4";
  if (!first && r.chance(0.15)) return "-";
  const letter = LETTERS.indexOf(x[0] as string);
  const oct = Number(x.slice(-1));
  const acc = x.slice(1, -1);
  const idx = letter + r.pick([-2, -1, 1, 2, 4, -3]);
  const nl = LETTERS[(idx + 7) % 7] as string;
  const accN = r.chance(0.1) ? r.pick(["#", "b", ""]) : r.chance(0.3) ? acc : "";
  return `${nl}${accN}${oct + Math.floor(idx / 7)}`;
}

/** Near-misses: a fixture with one to three tokens changed in the voices the student writes. */
function nearCase(seed: number): FxK {
  const r = rng(seed);
  const base = r.pick(FIXTURES_K);
  const voices = { ...base.voices };
  const edit =
    base.edit ??
    (
      {
        suspension: [],
        convert: VOICES,
        middle: ["middle"],
        below: ["middle", "lower"],
      } as Record<KennanKind, readonly Voice3[]>
    )[base.kind];
  const movable = edit.length ? edit : (["middle", "lower"] as Voice3[]);
  for (let k = r.int(1, 3); k > 0; k--) {
    const v = r.pick(movable);
    const bs = voices[v].split("|").map((b) => b.split(/\s+/).filter(Boolean));
    const flat = bs.flat();
    const i = r.int(0, flat.length - 2);
    flat[i] = nudge(flat[i] as string, r, i === 0);
    let c = 0;
    voices[v] = bs.map((b) => b.map(() => flat[c++]).join(" ")).join(" | ");
  }
  return { ...base, id: `N${seed}`, voices, expect: [], analysis: null };
}

function oracle(cases: FxK[]): (string[] | null)[] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t3k', 'tools/t3k_reference.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    try:",
    "        F, _ = m.analyse(c)",
    "        out.append(sorted({f'{f.rule}|{f.severity}|{f.at}|{f.voices}' for f in F}))",
    "    except (ValueError, IndexError):",
    "        out.append(None)",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    cwd: process.cwd(),
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(raw.toString()) as (string[] | null)[];
}

describe("Kennan three-voice engine against tools/t3k_reference.py", () => {
  it("agrees on 600 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 600 }, (_, i) => nearCase(i + 1));
    const want = oracle(cases);
    const bad: string[] = [];
    let compared = 0;
    cases.forEach((c, i) => {
      const w = want[i];
      if (w === null || w === undefined) return;
      compared++;
      const got = runK(c).keys;
      if (JSON.stringify(got) !== JSON.stringify(w))
        bad.push(
          `${c.id} ${c.kind} (${c.voices.upper} / ${c.voices.middle} / ${c.voices.lower}): got ${got.join(", ")} want ${w.join(", ")}`,
        );
    });
    const rules = new Set(want.flatMap((k) => k ?? []).map((k) => k.split("|")[0]));
    expect(bad.slice(0, 5)).toEqual([]);
    expect(compared).toBeGreaterThan(500);
    expect(rules.size).toBeGreaterThan(15);
  }, 120_000);
});

describe("Kennan's later three-voice fixtures on the score model", () => {
  for (const f of FIXTURES_K)
    it(`${f.id} through analyse()`, () => {
      const score = kennan3FixtureToScore(f);
      const a = analyse(score);
      expect(a.unsupported).toBeUndefined();
      const got = [...new Set(a.findings.map((x) => `${x.ruleId}|${x.severity}`))].sort();
      const want = [...new Set((f.expect ?? []).map((e) => `${e.rule}|${e.severity}`))].sort();
      expect(got).toEqual(want);
      if (f.analysis) expect(a.harmony?.join(" ")).toBe(f.analysis);
      for (const x of a.findings) {
        const e = explain(score, x);
        expect(e.text, x.ruleId).not.toBe(x.ruleId);
        expect(e.text).not.toMatch(/undefined|NaN|counterpoint|cantus/);
      }
    });
});
