// Kennan's suspension exercises (rulebook-tonal-suspensions.md): the shared fixtures in
// fixtures/tonal-suspensions.json, run through the engines the app uses (divided activity for
// two voices, three/kennan.ts for three, the mixed-figure engine for a passage, Stage IV for
// labelling).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePitch } from "../../music/pitch";
import { analyseDivided, parsePulseVoice } from "./divided";
import { DIVIDED_SEVERITIES } from "./divided";
import { floridDefaults } from "./florid";
import { SYNC_SEVERITIES } from "./fourth";
import { keyOf, parseKey } from "./key";
import type { Strength } from "./rules";
import { analyseSync } from "./fourth";
import { checkLabels, normaliseLabel, suspensionLabels } from "./suspensionLabels";
import { analyseRhythm, mixedInputOf, rhythmDefaults } from "./rhythm";
import {
  chains,
  figure,
  resolutionOf,
  SUSPENSION_SEVERITIES,
  type FoundSuspension,
  type SuspensionTask,
  type SuspVoice,
} from "./suspension";
import { PROFILES, resolveProfile } from "../profiles";
import { severityOf } from "./score";
import { analyseKennan3 } from "../three/kennan";
import { VOICES } from "../three/engine";
import { params3v, type Voice3 } from "../three/params";
import { beatStrength } from "../three/score";

interface Exp {
  rule: string;
  severity: string;
  beat: number;
}
interface Fx {
  id: string;
  description: string;
  kind: "label" | "create" | "delayed" | "create3" | "passage";
  key: string;
  metre: string;
  pulse?: number;
  cantus?: "upper" | "lower";
  basis?: { upper: string; lower: string; middle?: string };
  basis_cf?: Voice3;
  voices?: Record<Voice3, string>;
  edit?: Voice3[];
  upper?: string;
  lower?: string;
  task?: { spots?: [SuspVoice, number][]; count?: number; both?: boolean; chain?: boolean };
  cf?: string;
  cpt?: string;
  cfPosition?: "upper" | "lower";
  fragment?: boolean;
  expect: Exp[];
  labels?: string[];
  student?: Record<string, string>;
  suspensions?: string[];
  chains?: string[];
}

const FIXTURES = (
  JSON.parse(readFileSync("fixtures/tonal-suspensions.json", "utf8")) as { fixtures: Fx[] }
).fixtures;

const barsOf = (s: string) => s.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean));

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

const taskOf = (t: Fx["task"]): SuspensionTask => ({
  ...(t?.spots ? { spots: t.spots.map(([voice, beat]) => ({ voice, beat })) } : {}),
  ...(t?.count ? { count: t.count } : {}),
  ...(t?.both ? { both: true } : {}),
  ...(t?.chain ? { chain: true } : {}),
  tiesOnly: true,
});

const dividedDefaults = (rule: string, kase?: string) => {
  const d = DIVIDED_SEVERITIES[rule] ?? SYNC_SEVERITIES[rule];
  if (d === undefined) return floridDefaults(rule, kase);
  if (typeof d === "string") return d;
  return kase !== undefined ? (d[kase] ?? null) : null;
};

const withSu = (base: typeof rhythmDefaults) => (rule: string, kase?: string) =>
  SUSPENSION_SEVERITIES[rule] ?? base(rule, kase);

const keysOf = (fs: readonly { rule: string; severity: string; beat: number }[]) =>
  [...new Set(fs.map((f) => `${f.rule}|${f.severity}|${f.beat}`))].sort();

const named = (found: readonly FoundSuspension[]) =>
  [...found]
    .sort((a, b) => a.beat - b.beat || a.voice.localeCompare(b.voice))
    .map(
      (s) => `${s.voice} ${s.beat} ${s.figure}${s.up ? " up" : ""}${s.delayed ? " delayed" : ""}`,
    );

const tok = (s: string) => s.replaceAll("|", " ").split(/\s+/).filter(Boolean);

/** Three voices: three/kennan.ts as the app runs it, under the Kennan profile. */
function run3(f: Fx) {
  const ID = "kennan-tonal-1to1";
  const profile = resolveProfile({ id: ID, version: PROFILES[ID]?.version ?? "" });
  const b = f.basis as Record<Voice3, string>;
  const shape = barsOf(b.upper).map((x) => x.length);
  const n = shape.reduce((a, x) => a + x, 0);
  const pulse = f.pulse ?? 2;
  const v = f.voices as Record<Voice3, string>;
  const parsed = Object.fromEntries(
    VOICES.map((w) => [w, parsePulseVoice(v[w], n, pulse, parsePitch)]),
  ) as Record<Voice3, ReturnType<typeof parsePulseVoice>>;
  const r = analyseKennan3(
    {
      key: keyOf(parseKey(f.key)),
      kind: "suspension",
      strength: beatStrength(f.metre, shape),
      pulse,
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
      basis: {
        upper: tok(b.upper).map(parsePitch),
        middle: tok(b.middle as string).map(parsePitch),
        lower: tok(b.lower).map(parsePitch),
      },
      basisCf: f.basis_cf ?? "upper",
      cf: (f.cf as Voice3 | undefined) ?? "upper",
      ...(f.edit ? { edit: f.edit } : {}),
      fragment: f.fragment ?? false,
      task: taskOf(f.task),
    },
    params3v(ID),
    profile,
    severityOf(profile),
  );
  return {
    keys: keysOf(r.findings.map((x) => ({ rule: x.rule, severity: x.severity, beat: x.at }))),
    suspensions: r.suspensions ?? [],
  };
}

function run2(f: Fx, withTask: boolean) {
  const b = f.basis as { upper: string; lower: string };
  const bu = barsOf(b.upper);
  const basisUpper = bu.flat().map(parsePitch);
  const basisLower = barsOf(b.lower).flat().map(parsePitch);
  const n = basisUpper.length;
  const pulse = f.pulse ?? 2;
  const u = parsePulseVoice(f.upper as string, n, pulse, parsePitch);
  const l = parsePulseVoice(f.lower as string, n, pulse, parsePitch);
  return analyseDivided(
    {
      key: keyOf(parseKey(f.key)),
      strength: strengthOf(f.metre, bu),
      pulse,
      basisUpper,
      basisLower,
      upper: u.notes,
      lower: l.notes,
      opening: { upper: u.opening, lower: l.opening },
      cantus: f.cantus ?? "upper",
      fragment: f.fragment ?? false,
      ...(withTask ? { task: taskOf(f.task) } : {}),
    },
    withSu(dividedDefaults),
  );
}

const syncDefaults = (rule: string, kase?: string) => {
  const d = SYNC_SEVERITIES[rule];
  if (d === undefined) return floridDefaults(rule, kase);
  if (typeof d === "string") return d;
  return kase !== undefined ? (d[kase] ?? null) : null;
};

describe("suspension fixtures (fixtures/tonal-suspensions.json)", () => {
  for (const f of FIXTURES.filter((x) => x.kind === "label"))
    it(`${f.id}: ${f.description}`, () => {
      const cfBars = barsOf(f.cf as string);
      const cf = cfBars.flat().map(parsePitch);
      const cpt = tok(f.cpt as string).map(parsePitch);
      const cfPosition = f.cfPosition as "upper" | "lower";
      const r = analyseSync(
        {
          key: keyOf(parseKey(f.key)),
          strength: strengthOf(f.metre, cfBars),
          cf,
          cpt,
          cfPosition,
          fragment: false,
          pins: [],
        },
        syncDefaults,
      );
      const rows = suspensionLabels(cf, cpt, cfPosition, r.reading ?? [], r.findings);
      if (f.labels)
        expect(
          rows.map((x) => `${x.beat}:${x.accept.join("/")}${x.figure ? ` ${x.figure}` : ""}`),
        ).toEqual(f.labels);
      const student = Object.fromEntries(
        Object.entries(f.student ?? {}).map(([k, v]) => [Number(k), v]),
      );
      const got = checkLabels(rows, student).map((x) => ({ ...x, severity: "error" }));
      expect(keysOf(got)).toEqual(keysOf(f.expect));
    });

  for (const f of FIXTURES.filter((x) => x.kind === "create"))
    it(`${f.id}: ${f.description}`, () => {
      const r = run2(f, true);
      expect(keysOf(r.findings)).toEqual(keysOf(f.expect));
      if (f.suspensions) expect(named(r.suspensions)).toEqual(f.suspensions);
    });

  for (const f of FIXTURES.filter((x) => x.kind === "delayed"))
    it(`${f.id}: ${f.description}`, () => {
      const r = run2(f, false);
      expect(keysOf(r.findings)).toEqual(keysOf(f.expect));
    });

  for (const f of FIXTURES.filter((x) => x.kind === "create3"))
    it(`${f.id}: ${f.description}`, () => {
      const got = run3(f);
      expect(got.keys).toEqual(keysOf(f.expect));
      if (f.suspensions) expect(named(got.suspensions)).toEqual(f.suspensions);
      if (f.chains)
        expect(chains(got.suspensions).map((c) => `${c.voice} ${c.beats.join("-")}`)).toEqual(
          f.chains,
        );
    });

  for (const f of FIXTURES.filter((x) => x.kind === "passage"))
    it(`${f.id}: ${f.description}`, () => {
      const frame = parseKey(f.key);
      if (frame.kind !== "key") throw new RangeError(f.key);
      const inp = mixedInputOf(
        {
          key: keyOf(frame),
          metre: f.metre,
          cfPosition: f.cfPosition as "upper" | "lower",
          cf: f.cf as string,
          cpt: f.cpt as string,
        },
        parsePitch,
      );
      const r = analyseRhythm({ ...inp, task: taskOf(f.task) }, withSu(rhythmDefaults));
      expect(keysOf(r.findings)).toEqual(keysOf(f.expect));
      if (f.suspensions) expect(named(r.suspensions ?? [])).toEqual(f.suspensions);
    });
});

describe("figures and resolutions", () => {
  it("reads a typed label loosely", () => {
    expect(normaliseLabel("s7-6")).toBe("S 7-6");
    expect(normaliseLabel(" S 9 8")).toBe("S 9-8");
    expect(normaliseLabel("h")).toBe("H");
  });
  const P = parsePitch;
  it("names a ninth as 9-8 and keeps a compound 7th's figure", () => {
    expect(figure(P("C3"), P("D4"), P("C3"), P("C4"))).toBe("9-8");
    expect(figure(P("C3"), P("B4"), P("C3"), P("A4"))).toBe("7-6");
    expect(figure(P("D3"), P("E4"), P("C3"), P("E4"))).toBe("9-10");
  });
  it("finds a delayed resolution, and not an upward step taken first (Ex.19b)", () => {
    const n = (p: string, s: number) => ({ pitch: P(p), start: s });
    const held = n("D5", 0);
    const later = [n("E5", 1), n("C5", 2)];
    expect(resolutionOf(held, later, () => true)).toEqual({ note: later[1], delayed: true });
    expect(resolutionOf(held, later, () => true, false)).toEqual({
      note: later[0],
      delayed: false,
    });
  });
});
