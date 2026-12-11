// Three voices with mixed values (rulebook-three-voice-mixed.md, Fux Fig.134): the shared fixtures.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_3V } from "../../feedback/three";
import { threeFixtureToScore } from "../../model/threeLoader";
import type { Step } from "../../music/pitch";
import { analyse } from "../analysis";
import { PROFILES, resolveProfile } from "../profiles";
import { VOICES } from "./engine";
import { analyseMixed3 } from "./mixed";
import { params3v, type Voice3 } from "./params";
import { parseVoiceS } from "./species";

interface FxM {
  id: string;
  description: string;
  profile: string;
  final: string;
  cf: Voice3;
  voices: Record<Voice3, string>;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  params?: Record<string, unknown>;
  fragment?: boolean;
}

const FIXTURES_M = (
  JSON.parse(readFileSync("fixtures/three-voice-mixed.json", "utf8")) as { fixtures: FxM[] }
).fixtures;

const PROFILE_ID: Record<string, string> = { strict: "strict-fux-2v" };

/** A fixture's `params` (t3m_reference.ParamsM names) as three-voice settings. */
function mixedParams(params: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params))
    if (k === "halves_whole_bars") out.mixed_halves_whole_bars = v;
    else if (k === "s") Object.assign(out, v as Record<string, unknown>);
    else out[`mixed_${k}`] = v;
  return out;
}

const quartersOf = (v: Record<Voice3, string>) =>
  VOICES.find((x) => /\/(4|8)\b/.test(v[x])) as Voice3;
const halvesOf = (v: Record<Voice3, string>, cf: Voice3) =>
  VOICES.find((x) => x !== cf && x !== quartersOf(v)) as Voice3;

function runM(f: FxM): string[] {
  const id = PROFILE_ID[f.profile] ?? f.profile;
  const p = params3v(id, mixedParams(f.params));
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
  const voices = Object.fromEntries(VOICES.map((v) => [v, parseVoiceS(f.voices[v])])) as Record<
    Voice3,
    ReturnType<typeof parseVoiceS>
  >;
  const F = analyseMixed3(
    {
      final: f.final as Step,
      voices,
      quarters: quartersOf(f.voices),
      halves: halvesOf(f.voices, f.cf),
      cf: f.cf,
      fragment: f.fragment ?? false,
    },
    p,
    profile,
  );
  return [...new Set(F.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort();
}

describe("three-voice mixed fixtures (fixtures/three-voice-mixed.json)", () => {
  for (const f of FIXTURES_M)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(runM(f)).toEqual(want);
    });
});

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
    chance: (q: number) => next() < q,
  };
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];

function nudge(tokS: string, r: ReturnType<typeof rng>): string {
  const [x, d] = tokS.split("/") as [string, string | undefined];
  if (x === "~" || x === "r" || x === "_") return tokS;
  const letter = LETTERS.indexOf(x[0] as string);
  const oct = Number(x.slice(-1));
  const acc = x.slice(1, -1);
  const idx = letter + r.pick([-2, -1, 1, 2, 4, -3]);
  const nl = LETTERS[(idx + 7) % 7] as string;
  const accN = r.chance(0.1) ? r.pick(["#", "b", ""]) : r.chance(0.3) ? acc : "";
  const y = `${nl}${accN}${oct + Math.floor(idx / 7)}`;
  return d === undefined ? y : `${y}/${d}`;
}

/** Near-misses: a fixture with one to three notes moved in the moving voices. */
function nearCase(seed: number): FxM {
  const r = rng(seed);
  const base = r.pick(FIXTURES_M);
  const voices = { ...base.voices };
  const movable = VOICES.filter((v) => v !== base.cf);
  for (let k = r.int(1, 3); k > 0; k--) {
    const v = r.pick(movable);
    const bs = voices[v].split("|").map((b) => b.split(/\s+/).filter(Boolean));
    const flat = bs.flat();
    const i = r.int(0, flat.length - 1);
    flat[i] = nudge(flat[i] as string, r);
    let c = 0;
    voices[v] = bs.map((b) => b.map(() => flat[c++]).join(" ")).join(" | ");
  }
  return { ...base, id: `N${seed}`, voices, expect: [] };
}

function oracle(cases: FxM[]): string[][] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t3m', 'tools/t3m_reference.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F = m.analyse(c['final'], c['voices'], c['cf'], m.params_for(c), c.get('fragment', False))",
    "    out.append(sorted({f'{f.rule}|{f.severity}|{f.at}|{f.voices}' for f in F}))",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    cwd: process.cwd(),
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(raw.toString()) as string[][];
}

describe("three-voice mixed engine against tools/t3m_reference.py", () => {
  it("agrees on 400 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 400 }, (_, i) => nearCase(i + 1));
    const want = oracle(cases);
    const bad: string[] = [];
    cases.forEach((c, i) => {
      const got = runM(c);
      if (JSON.stringify(got) !== JSON.stringify(want[i]))
        bad.push(
          `${c.id} (${c.voices.upper} / ${c.voices.middle} / ${c.voices.lower}): got ${got.join(", ")} want ${(want[i] ?? []).join(", ")}`,
        );
    });
    const rules = new Set(want.flat().map((k) => k.split("|")[0]));
    expect(rules.size).toBeGreaterThan(20);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 120_000);
});

describe("mixed values on the score model", () => {
  const voicesKey = (ids: readonly string[]) =>
    ids.length === 3 ? "" : [...ids].reverse().join("-");
  for (const f of FIXTURES_M)
    it(`${f.id} gives the same findings through analyse()`, () => {
      const score = threeFixtureToScore({
        ...f,
        ...(f.params ? { params: mixedParams(f.params) } : {}),
      });
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const arrives = (x: (typeof r.findings)[number]) =>
        /^T3\.(PERFECT\.|CROSS_RELATION|OVERLAP)/.test(x.ruleId) ? x.bars[1] : x.bars[0];
      const got = [
        ...new Set(
          r.findings.map(
            (x) => `${x.ruleId}|${x.severity}|${arrives(x)}|${voicesKey(x.span.voices)}`,
          ),
        ),
      ].sort();
      expect(got).toEqual(runM(f));
    });
});

describe("mixed values explanations", () => {
  it("explain every T3M rule", () => {
    for (const id of ["T3M.VERT.STRUCK", "T3M.VERT.HELD", "T3M.PERFECT.STRUCK"])
      expect(EXPLANATIONS_3V[id], id).toBeDefined();
  });
  it("read every fixture finding in words", () => {
    for (const f of FIXTURES_M) {
      const score = threeFixtureToScore({
        ...f,
        ...(f.params ? { params: mixedParams(f.params) } : {}),
      });
      for (const x of analyse(score).findings) {
        const e = explain(score, x);
        expect(e.title, x.ruleId).not.toBe(x.ruleId);
        expect(e.text, `${f.id} ${x.ruleId}`).not.toMatch(
          /undefined|missing|NaN|\$\{|counterpoint/,
        );
      }
    }
  });
});
