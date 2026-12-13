// Three voices, one moving in species 2-5 (rulebook-three-voice-species.md): the shared fixtures.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { explain } from "../../feedback/explanations";
import { EXPLANATIONS_3V } from "../../feedback/three";
import { describe, expect, it } from "vitest";
import type { Step } from "../../music/pitch";
import { PROFILES, resolveProfile } from "../profiles";
import { VOICES } from "./engine";
import { analyse } from "../analysis";
import { threeFixtureToScore } from "../../model/threeLoader";
import { params3v, type Voice3 } from "./params";
import { analyseSpecies3, parseVoiceS, type MovingSpecies } from "./species";

export interface FxS {
  id: string;
  description: string;
  profile: string;
  final: string;
  species: MovingSpecies;
  cf: Voice3;
  voices: Record<Voice3, string>;
  expect?: { rule: string; severity: string; at: number; voices?: string }[];
  params?: Record<string, unknown>;
  fragment?: boolean;
}

export const FIXTURES_S = (
  JSON.parse(readFileSync("fixtures/three-voice-species.json", "utf8")) as { fixtures: FxS[] }
).fixtures;

const PROFILE_ID: Record<string, string> = { strict: "strict-fux-2v" };

/** A fixture's `params` (t3s_reference.ParamsS names) as three-voice settings. */
export function fixtureParams(params: Record<string, unknown> = {}): Record<string, unknown> {
  const { t3, species_extra, ...rest } = params as {
    t3?: Record<string, unknown>;
    species_extra?: [number, [string, unknown][]][];
  };
  const out: Record<string, unknown> = { ...rest, ...(t3 ?? {}) };
  if (species_extra)
    out.species_extra = Object.fromEntries(
      species_extra.map(([s, kv]) => [s, Object.fromEntries(kv)]),
    );
  return out;
}

export function runS(f: FxS): string[] {
  const id = PROFILE_ID[f.profile] ?? f.profile;
  const p = params3v(id, fixtureParams(f.params));
  const profile = resolveProfile({ id, version: PROFILES[id]?.version ?? "" });
  const voices = Object.fromEntries(VOICES.map((v) => [v, parseVoiceS(f.voices[v])])) as Record<
    Voice3,
    ReturnType<typeof parseVoiceS>
  >;
  const moving = VOICES.find((v) => f.voices[v].includes("/")) as Voice3;
  const F = analyseSpecies3(
    {
      final: f.final as Step,
      species: f.species,
      voices,
      moving,
      cf: f.cf,
      fragment: f.fragment ?? false,
    },
    p,
    profile,
  );
  return [...new Set(F.map((x) => `${x.rule}|${x.severity}|${x.at}|${x.voices}`))].sort();
}

describe("three-voice species fixtures (fixtures/three-voice-species.json)", () => {
  for (const f of FIXTURES_S)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(runS(f)).toEqual(want);
    });
});

describe("Fux's three-voice illustrations, species (fixtures/three-voice-illustrations-species.json)", () => {
  const ill = (
    JSON.parse(readFileSync("fixtures/three-voice-illustrations-species.json", "utf8")) as {
      fixtures: FxS[];
    }
  ).fixtures;
  for (const f of ill)
    it(`${f.id}: ${f.description}`, () => {
      const want = [
        ...new Set(
          (f.expect ?? []).map((e) => `${e.rule}|${e.severity}|${e.at}|${e.voices ?? ""}`),
        ),
      ].sort();
      expect(runS(f)).toEqual(want);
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

/** Move one pitch token ("F#4" or "F#4/2") by a step or a leap; keep "~", "r" and the value. */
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
function nearCase(seed: number): FxS {
  const r = rng(seed);
  const base = r.pick(FIXTURES_S);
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

function oracle(cases: FxS[]): string[][] {
  const script = [
    "import importlib.util, json, sys",
    "sys.path.insert(0, 'tools')",
    "spec = importlib.util.spec_from_file_location('t3s', 'tools/t3s_reference.py')",
    "m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    F = m.analyse(c['final'], c['species'], c['voices'], c['cf'], m.params_for(c), c.get('fragment', False))",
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

describe("three-voice species engine against tools/t3s_reference.py", () => {
  it("agrees on 600 near-misses of the fixtures", () => {
    const cases = Array.from({ length: 600 }, (_, i) => nearCase(i + 1));
    const want = oracle(cases);
    const bad: string[] = [];
    cases.forEach((c, i) => {
      const got = runS(c);
      if (JSON.stringify(got) !== JSON.stringify(want[i]))
        bad.push(
          `${c.id} (${c.voices.upper} / ${c.voices.middle} / ${c.voices.lower}): got ${got.join(", ")} want ${(want[i] ?? []).join(", ")}`,
        );
    });
    const rules = new Set(want.flat().map((k) => k.split("|")[0]));
    expect(rules.size).toBeGreaterThan(30);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 120_000);
});

describe("three voices in species 2-5 on the score model", () => {
  const voicesKey = (ids: readonly string[]) =>
    ids.length === 3 ? "" : [...ids].reverse().join("-");
  for (const f of FIXTURES_S)
    it(`${f.id} gives the same findings through analyse()`, () => {
      const score = threeFixtureToScore({
        ...f,
        ...(f.params ? { params: fixtureParams(f.params) } : {}),
      });
      const r = analyse(score);
      expect(r.unsupported).toBeUndefined();
      // a motion's finding spans the bars it moves between; the engine names the bar it arrives in
      const arrives = (x: (typeof r.findings)[number]) =>
        /^T3\.(PERFECT\.|CROSS_RELATION|OVERLAP)/.test(x.ruleId) ? x.bars[1] : x.bars[0];
      const got = [
        ...new Set(
          r.findings.map(
            (x) => `${x.ruleId}|${x.severity}|${arrives(x)}|${voicesKey(x.span.voices)}`,
          ),
        ),
      ].sort();
      expect(got).toEqual(runS(f));
    });
});

describe("three-voice species explanations", () => {
  it("explain every species rule the engine can raise", () => {
    const src = readFileSync("src/counterpoint/three/species.ts", "utf8");
    const ids = [...new Set(src.match(/"T3S?\.[A-Z_.]+"/g) ?? [])].map((s) => s.slice(1, -1));
    expect(ids.length).toBeGreaterThan(15);
    for (const id of ids) expect(EXPLANATIONS_3V[id], id).toBeDefined();
  });
  it("read every fixture finding in words, naming the voices", () => {
    const seen: string[] = [];
    for (const f of FIXTURES_S) {
      const score = threeFixtureToScore({
        ...f,
        ...(f.params ? { params: fixtureParams(f.params) } : {}),
      });
      for (const x of analyse(score).findings) {
        const e = explain(score, x);
        expect(e.title, x.ruleId).not.toBe(x.ruleId);
        expect(e.text, `${f.id} ${x.ruleId}`).not.toMatch(
          /undefined|missing|NaN|\$\{|counterpoint/,
        );
        seen.push(`${f.id} ${x.ruleId}: ${e.text}`);
      }
    }
    if (process.env.SHOW3) writeFileSync("/tmp/seen3s.txt", seen.join("\n"));
  });
});
