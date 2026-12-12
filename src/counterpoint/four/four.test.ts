// Four voices after Fux (rulebook-four-voice.md): the shared fixtures, and the engine against
// tools/t4_reference.py on near-misses of them.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Step } from "../../music/pitch";
import { PROFILES, resolveProfile } from "../profiles";
import { parseVoiceS, type MovingSpecies } from "../three/species";
import { analyseFour, VOICES4 } from "./engine";
import { params4v, type Voice4 } from "./params";
import { analyse } from "../analysis";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_4V } from "../../feedback/four";
import { fourFixtureToScore } from "../../model/fourLoader";

export interface Fx4 {
  id: string;
  description: string;
  profile: string;
  final: string;
  species: 1 | MovingSpecies;
  cf: Voice4;
  moving?: Voice4;
  voices: Record<Voice4, string>;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  params?: Record<string, unknown>;
  fragment?: boolean;
}

export const FIXTURES_4 = (
  JSON.parse(readFileSync("fixtures/four-voice.json", "utf8")) as { fixtures: Fx4[] }
).fixtures;

export const PROFILE_ID_4: Record<string, string> = { strict: "strict-fux-2v" };

/** A fixture's `params` (t4_reference.Params4 names) as four-voice settings. */
export function fixtureParams4(params: Record<string, unknown> = {}): Record<string, unknown> {
  const { t3, t3s, triad_share, ...rest } = params as {
    t3?: Record<string, unknown>;
    t3s?: Record<string, unknown>;
    triad_share?: [number, number][];
  };
  return {
    ...rest,
    ...(triad_share ? { triad_share: Object.fromEntries(triad_share) } : {}),
    ...(t3 || t3s ? { base: { ...(t3 ?? {}), ...(t3s ?? {}) } } : {}),
  };
}

export function run4(f: Fx4): string[] {
  const id = PROFILE_ID_4[f.profile] ?? f.profile;
  const p = params4v(id, fixtureParams4(f.params));
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
  const voices = Object.fromEntries(VOICES4.map((v) => [v, parseVoiceS(f.voices[v])])) as Record<
    Voice4,
    ReturnType<typeof parseVoiceS>
  >;
  const F = analyseFour(
    {
      final: f.final as Step,
      species: f.species,
      voices,
      cf: f.cf,
      moving: f.moving ?? null,
      fragment: f.fragment ?? false,
    },
    p,
    profile,
  );
  return [...new Set(F.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort();
}

describe("four-voice fixtures (fixtures/four-voice.json)", () => {
  for (const f of FIXTURES_4)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(run4(f)).toEqual(want);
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
export function nearCase4(seed: number): Fx4 {
  const r = rng(seed);
  const base = r.pick(FIXTURES_4);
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

function oracle(cases: Fx4[]): string[][] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t4', 'tools/t4_reference.py')",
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

describe("four-voice engine against tools/t4_reference.py", () => {
  it("agrees on 600 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 600 }, (_, i) => nearCase4(i + 1));
    const want = oracle(cases);
    const bad: string[] = [];
    cases.forEach((c, i) => {
      const got = run4(c);
      if (JSON.stringify(got) !== JSON.stringify(want[i]))
        bad.push(
          `${c.id} ${JSON.stringify(c.voices)}: got-want ${got.filter((x) => !want[i]?.includes(x)).join(", ")} want-got ${(want[i] ?? []).filter((x) => !got.includes(x)).join(", ")}`,
        );
    });
    const rules = new Set(want.flat().map((k) => k.split("|")[0]));
    expect(rules.size).toBeGreaterThan(30);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 120_000);
});

describe("four voices on the score model", () => {
  const voicesKey = (ids: readonly string[]) =>
    ids.length === 4
      ? ""
      : [...ids]
          .sort((a, b) => VOICES4.indexOf(b as Voice4) - VOICES4.indexOf(a as Voice4))
          .join("-");
  for (const f of FIXTURES_4)
    it(`${f.id} gives the same findings through analyse()`, () => {
      const score = fourFixtureToScore({
        ...f,
        ...(f.params ? { params: fixtureParams4(f.params) } : {}),
      });
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      // a motion's finding spans the bars it moves between; the engine names the bar it arrives in
      const arrives = (x: (typeof r.findings)[number]) =>
        /^T4\.(PERFECT\.|CROSS_RELATION|OVERLAP)/.test(x.ruleId) ? x.bars[1] : x.bars[0];
      const got = [
        ...new Set(
          r.findings.map(
            (x) => `${x.ruleId}|${x.severity}|${arrives(x)}|${voicesKey(x.span.voices)}`,
          ),
        ),
      ].sort();
      expect(got).toEqual(run4(f));
    });
});

describe("four-voice explanations", () => {
  it("explain every four-voice rule the engine can raise", () => {
    const src = readFileSync("src/counterpoint/four/engine.ts", "utf8");
    const ids = [...new Set(src.match(/"T[34]S?\.[A-Z_.]+"/g) ?? [])].map((s) => s.slice(1, -1));
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) expect(EXPLANATIONS_4V[id], id).toBeDefined();
  });
  it("read every fixture finding in words, naming the voices", () => {
    for (const f of FIXTURES_4) {
      const score = fourFixtureToScore({
        ...f,
        ...(f.params ? { params: fixtureParams4(f.params) } : {}),
      });
      for (const x of analyse(score).findings) {
        const e = explain(score, x);
        expect(e.title, x.ruleId).not.toBe(x.ruleId);
        expect(e.text, `${f.id} ${x.ruleId}`).not.toMatch(
          /undefined|missing|NaN|\$\{|counterpoint|middle voice|lower voice/,
        );
      }
    }
  });
});
