// Fux's combined species in four voices (rulebook-four-voice-combined.md, Fig.204): the shared
// fixtures, and the engine against tools/t4c_reference.py on near-misses of them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Step } from "../../music/pitch";
import { PROFILES, resolveProfile } from "../profiles";
import { parseVoiceS } from "../three/species";
import { analyseCombined4, type CombinedSpecies } from "./combined";
import { VOICES4 } from "./engine";
import { params4v, type Voice4 } from "./params";
import { analyse } from "../analysis";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_4V } from "../../feedback/four";
import { combinedFixtureToScore } from "../../model/fourLoader";

export interface FxC {
  id: string;
  description: string;
  profile: string;
  final: string;
  cf: Voice4;
  species: Partial<Record<Voice4, CombinedSpecies>>;
  voices: Record<Voice4, string>;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  fragment?: boolean;
}

export const FIXTURES_4C = (
  JSON.parse(readFileSync("fixtures/four-voice-combined.json", "utf8")) as { fixtures: FxC[] }
).fixtures;

const PROFILE_ID: Record<string, string> = { strict: "strict-fux-2v" };

export function runC(f: FxC): string[] {
  const id = PROFILE_ID[f.profile] ?? f.profile;
  const p = params4v(id, {});
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
  const voices = Object.fromEntries(VOICES4.map((v) => [v, parseVoiceS(f.voices[v])])) as Record<
    Voice4,
    ReturnType<typeof parseVoiceS>
  >;
  const F = analyseCombined4(
    { final: f.final as Step, voices, cf: f.cf, species: f.species, fragment: f.fragment ?? false },
    p,
    profile,
  );
  return [...new Set(F.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort();
}

describe("combined-species fixtures (fixtures/four-voice-combined.json)", () => {
  for (const f of FIXTURES_4C)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(runC(f)).toEqual(want);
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

/** Near-misses: a fixture with one to three notes moved, in any voice but the cantus. */
export function nearCaseC(seed: number): FxC {
  const r = rng(seed);
  const base = r.pick(FIXTURES_4C);
  const voices = { ...base.voices };
  const movable = VOICES4.filter((v) => v !== base.cf);
  for (let k = r.int(1, 3); k > 0; k--) {
    const v = r.pick(movable);
    const bs = voices[v].split("|").map((b) => b.split(/\s+/).filter(Boolean));
    const flat = bs.flat();
    const i = r.int(0, flat.length - 1);
    flat[i] = nudge(flat[i] as string, r);
    let c = 0;
    voices[v] = bs
      .map((b) => b.map(() => flat[c++]).join(" "))
      .join(voices[v].includes("|") ? " | " : " ");
  }
  return { ...base, id: `N${seed}`, voices, expect: [] };
}

function oracle(cases: FxC[]): string[][] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t4c', 'tools/t4c_reference.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F = m.run(c)",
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

describe("combined-species engine against tools/t4c_reference.py", () => {
  it("agrees on 600 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 600 }, (_, i) => nearCaseC(i + 1));
    const want = oracle(cases);
    const bad: string[] = [];
    cases.forEach((c, i) => {
      const got = runC(c);
      if (JSON.stringify(got) !== JSON.stringify(want[i]))
        bad.push(
          `${c.id} ${JSON.stringify(c.voices)}: got-want ${got.filter((x) => !want[i]?.includes(x)).join(", ")} want-got ${(want[i] ?? []).filter((x) => !got.includes(x)).join(", ")}`,
        );
    });
    const rules = new Set(want.flat().map((k) => k.split("|")[0]));
    expect(rules.size).toBeGreaterThan(25);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 120_000);
});

describe("the combined species on the score model", () => {
  for (const f of FIXTURES_4C)
    it(`${f.id} gives the same findings through analyse()`, () => {
      const score = combinedFixtureToScore(f);
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      const arrives = (x: (typeof r.findings)[number]) =>
        /^T4\.(PERFECT\.|CROSS_RELATION|OVERLAP)/.test(x.ruleId) ? x.bars[1] : x.bars[0];
      const voicesKey = (ids: readonly string[]) =>
        ids.length === 4
          ? ""
          : [...ids]
              .sort((a, b) => VOICES4.indexOf(b as Voice4) - VOICES4.indexOf(a as Voice4))
              .join("-");
      const got = [
        ...new Set(
          r.findings.map(
            (x) => `${x.ruleId}|${x.severity}|${arrives(x)}|${voicesKey(x.span.voices)}`,
          ),
        ),
      ].sort();
      expect(got).toEqual(runC(f));
    });
  it("reads a half-written exercise without failing", () => {
    const f = FIXTURES_4C[0] as FxC;
    const blank = (s: string) => s.replace(/[A-G][#b]?\d/g, "_");
    const score = combinedFixtureToScore({
      ...f,
      voices: { ...f.voices, alto: blank(f.voices.alto), soprano: blank(f.voices.soprano) },
    });
    const r = analyse(score);
    expect(r.unsupported).toBeUndefined();
    expect(r.findings.filter((x) => x.severity === "error")).toEqual([]);
  });
  it("explains every combined-species rule in words", () => {
    const src = readFileSync("src/counterpoint/four/combined.ts", "utf8");
    const ids = [...new Set(src.match(/"T4C\.[A-Z_.]+"/g) ?? [])].map((s) => s.slice(1, -1));
    expect(ids.length).toBe(4);
    for (const id of ids) expect(EXPLANATIONS_4V[id], id).toBeDefined();
    for (const f of FIXTURES_4C) {
      const score = combinedFixtureToScore(f);
      for (const x of analyse(score).findings) {
        const e = explain(score, x);
        expect(e.title, x.ruleId).not.toBe(x.ruleId);
      }
    }
  });
});
