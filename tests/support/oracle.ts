// Bridges between the fixture format, the reference checker (tools/fs_reference.py) and the engine.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { analyse } from "../../src/counterpoint/analysis";
import { SEVERITY_OPTIONS, type Params } from "../../src/counterpoint/params";
import {
  resolveProfile,
  type ProfileOverrides,
  type RuleSetting,
} from "../../src/counterpoint/profiles";
import type { Severity } from "../../src/counterpoint/types";
import {
  cantusFixtureToScore,
  fixtureToScore,
  type CantusFixture,
  type FirstSpeciesFixture,
} from "../../src/model/fixtureLoader";

export interface Expectation {
  rule: string;
  severity: string;
  bar: number;
}
export interface Fixture extends FirstSpeciesFixture {
  expect: Expectation[];
  deferred?: string[];
  params?: Record<string, unknown>;
}
export interface CantusFx extends CantusFixture {
  expect: Expectation[];
  deferred?: string[];
}

export const firstSpecies = (
  JSON.parse(readFileSync("fixtures/first-species.json", "utf8")) as { fixtures: Fixture[] }
).fixtures;
export const cantusFixtures = (
  JSON.parse(readFileSync("fixtures/cantus.json", "utf8")) as { fixtures: CantusFx[] }
).fixtures;

/** Reads reference-checker params (fixture `params`) as profile overrides. */
export function overridesFrom(params: Record<string, unknown> = {}): ProfileOverrides {
  const out: { params: Partial<Params>; rules: Record<string, Partial<RuleSetting>> } = {
    params: {},
    rules: {},
  };
  for (const [k, v] of Object.entries(params)) {
    const rule = SEVERITY_OPTIONS[k];
    if (rule)
      out.rules[rule] =
        v === "off" ? { enabled: false } : { enabled: true, severity: v as Severity };
    else (out.params as Record<string, unknown>)[k] = v;
  }
  return out;
}

export type Key = string; // "rule|severity|start|end"

/** Engine findings for a first-species fixture-shaped exercise. */
export function engine(f: FirstSpeciesFixture & { params?: Record<string, unknown> }) {
  const score = fixtureToScore(f);
  const profile = resolveProfile({
    ...score.profile,
    overrides: overridesFrom(f.params) as Record<string, unknown>,
  });
  const r = analyse(score, { profile });
  return {
    keys: r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort(),
    deferred: r.deferred.map((d) => d.ruleId).sort(),
    result: r,
  };
}

export function engineCantus(f: CantusFixture) {
  const r = analyse(cantusFixtureToScore(f));
  return {
    keys: r.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}|${x.bars[1]}`).sort(),
    deferred: r.deferred.map((d) => d.ruleId).sort(),
    result: r,
  };
}

export interface OracleCase {
  final: string;
  cf: string;
  cpt?: string;
  cfPosition?: string;
  fragment?: boolean;
  params?: Record<string, unknown>;
}

/** Runs the reference checker on many cases in one Python process. */
export function oracle(cases: OracleCase[]): { keys: Key[]; deferred: string[] }[] {
  const script = [
    "import importlib.util, json, sys",
    "spec = importlib.util.spec_from_file_location('fs', 'tools/fs_reference.py')",
    "fs = importlib.util.module_from_spec(spec); spec.loader.exec_module(fs)",
    "out = []",
    "for c in json.load(sys.stdin):",
    "    prm = fs.Params(**{k: (tuple(v) if isinstance(v, list) else v) for k, v in c.get('params', {}).items()})",
    "    cf = fs.parse_line(c['cf'])",
    "    if 'cpt' in c:",
    "        f, d = fs.analyse(c['final'], cf, fs.parse_line(c['cpt']), c['cfPosition'], c.get('fragment', False), prm)",
    "    else:",
    "        f, d = fs.analyse_cantus(c['final'], cf, prm)",
    "    out.append({'keys': sorted(f'{x.rule}|{x.severity}|{x.bars[0]}|{x.bars[-1]}' for x in f), 'deferred': sorted(d)})",
    "print(json.dumps(out))",
  ].join("\n");
  const raw = execFileSync("python3", ["-I", "-c", script], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 256 << 20,
  });
  return JSON.parse(raw) as { keys: Key[]; deferred: string[] }[];
}
