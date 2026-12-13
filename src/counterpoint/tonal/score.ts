/**
 * Tonal note-against-note on the score model (rulebook-tonal.md): Kennan's 1:1 exercises, one
 * note per beat in a metre, in a key. Runs the shared first-species rules that the profile keeps
 * (§3.6) through the ordinary rule table, then Kennan's own (rules.ts), and returns the reading
 * the harmony rules judged, so the score can show it as Roman numerals.
 */
import { add, rat, type Rational } from "../../music/rational";
import type { NoteRef, Score, Voice } from "../../model/types";
import { interval } from "../../music/intervals";
import type { Pitch } from "../../music/pitch";
import { buildContext } from "../context";
import type { ResolvedProfile } from "../profiles";
import { RULES } from "../rules";
import type { Finding, RawFinding, Severity } from "../types";
import { isRootless, isSixFour, label, readings, type Reading } from "./harmony";
import { keyOf, parseKey, type Key } from "./key";
import { analyseModulation, chordPcs, keyedLabel, keyShort, type KeyedReading } from "./modulation";
import {
  analyseTonal,
  barPositions,
  harmonyPrefixCost,
  hornFifth,
  type HarmonicRhythm,
  type SeverityOf,
  type Strength,
} from "./rules";

/** A modulating exercise's key plan (rulebook-tonal-modulation.md), or null for one key. */
export function keyPlan(score: Score): Key[] | null {
  const keys = score.context?.keys;
  return keys && keys.length > 1 ? keys.map((k) => keyOf(parseKey(k))) : null;
}

/** Is this a modulating exercise (a key plan of two keys or more)? */
export const isModulating = (score: Score): boolean => (score.context?.keys?.length ?? 0) > 1;

/**
 * The numerals of a modulating exercise: a key name where a key begins ("C: I"), a pivot as both
 * readings with the new key's name ("I=G: IV"), as Kennan prints Ex.6 (p.54).
 */
export function keyedNumerals(plan: readonly Key[], path: readonly KeyedReading[]): string[] {
  return path.map((c, i) => {
    const prev = i > 0 ? path[i - 1] : undefined;
    const lbl = keyedLabel(c);
    if (c.pivot && c.reading) {
      const [a, b] = lbl.split("=");
      return `${a}=${keyShort(plan[c.region + 1] as Key)}: ${b}`;
    }
    const starts = !prev || (prev.region !== c.region && !prev.pivot);
    return starts ? `${keyShort(plan[c.region] as Key)}: ${lbl}` : lbl;
  });
}

export const TONAL_RULE_VERSION = "0.3.0";

/** Is this a tonal 1:1 exercise (a key frame, first species)? */
export const isTonal = (score: Score): boolean =>
  score.frame.kind === "key" && (score.context?.species ?? 1) === 1;

const frac = (r: Rational) => r.n / r.d - Math.floor(r.n / r.d);

/** Strong and weak beats from the metre (rulebook-tonal.md T.METRE). */
export function strengths(score: Score, voice: Voice): Strength[] {
  const beats = score.metre.beats;
  return voice.events.map((e) => {
    const pos = Math.round(frac(e.onset) * beats);
    return pos === 0 ? "S" : beats === 4 && pos === 2 ? "s" : "w";
  });
}

/**
 * Kennan's harmonic rhythm on a score (rulebook-tonal-harmonic-rhythm.md): each cantus note's
 * beat in its bar, and the interior phrase ends of the exercise.
 */
export function harmonicRhythm(score: Score, voice: Voice): HarmonicRhythm {
  const beats = score.metre.beats;
  return {
    pos: barPositions(
      voice.events.map((e) => e.onset),
      beats,
    ),
    beats,
    cadences: new Set((score.context?.phrases ?? []).map((b) => b - 1)),
  };
}

/** The student's pinned numeral on each beat: a "label" annotation from the user on the cantus. */
export function pinsOf(cantus: Voice): (string | null)[] {
  return cantus.events.map(
    (e) => e.annotations?.find((a) => a.kind === "label" && a.source === "user")?.value ?? null,
  );
}

export function severityOf(profile: ResolvedProfile): SeverityOf {
  return (rule, kase) => {
    const s = profile.rules[rule];
    if (!s?.enabled) return null;
    if (kase !== undefined) {
      const c = s.cases?.[kase] ?? s.severity ?? null;
      return c === "off" ? null : c;
    }
    return s.severity ?? null;
  };
}

export interface TonalAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  /** The reading per beat (null: no reading yet). */
  reading: (Reading | null)[];
  /** A modulating exercise: the numerals with keys and pivots (keyedNumerals), once complete. */
  labels?: string[];
  unsupported?: string;
}

/** Kennan's rules on a score. */
export function analyseTonalScore(score: Score, profile: ResolvedProfile): TonalAnalysis {
  const none = { findings: [], deferred: [], reading: [] };
  if (score.frame.kind !== "key") return { ...none, unsupported: "a tonal exercise needs a key" };
  if (!profile.rules["TN.VERT.DISSONANT"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const built = buildContext(score);
  if (!built.ok) return { ...none, unsupported: built.problem };
  const ctx = built.ctx;
  if (ctx.kind !== "counterpoint")
    return { ...none, unsupported: "composing a tonal cantus is not offered yet" };
  const key = keyOf(score.frame);
  const sev = severityOf(profile);
  const findings: Finding[] = [];
  const spanOf = (b0: number, b1: number, melodicOnly: boolean): Finding["span"] => {
    const voices =
      melodicOnly || !ctx.cptVoice
        ? [ctx.cptVoice ?? ctx.cantusVoice]
        : [ctx.cantusVoice, ctx.cptVoice];
    const ref = ctx.cantusVoice;
    const first = ref.events[b0 - 1];
    const last = ref.events[b1 - 1];
    const notes: NoteRef[] = [];
    for (const v of voices)
      for (let b = b0; b <= b1; b++) {
        const e = v.events[b - 1];
        if (e?.kind === "note") notes.push({ voiceId: v.id, eventId: e.id });
      }
    return {
      start: first?.onset ?? rat(0),
      end: last ? add(last.onset, last.duration) : rat(0),
      notes,
      voices: voices.map((v) => v.id),
    };
  };

  // the shared rules the profile keeps (rulebook-tonal.md §3.6)
  for (const rule of RULES) {
    if (!rule.scope.includes("counterpoint") || rule.origin === "lesson") continue;
    if (!profile.rules[rule.id]?.enabled) continue;
    if (rule.applies && !rule.applies(ctx)) continue;
    if (rule.deferred?.(ctx)) continue;
    for (const raw of rule.evaluate(ctx, profile.params, profile.rules)) {
      if (rule.id === "CP1.PERFECT.SIMILAR" && cadentialOctave(ctx.lower, ctx.upper, raw)) continue;
      if (rule.id === "CP1.PERFECT.SIMILAR" && hornFifthAt(key, ctx.lower, ctx.upper, raw))
        continue;
      const s = profile.rules[rule.id];
      const sev = raw.severity ?? (raw.case !== undefined ? s?.cases?.[raw.case] : s?.severity);
      if (!sev || sev === "off") continue;
      const severity: Severity = sev;
      findings.push({
        id: "",
        ruleId: rule.id,
        ruleVersion: rule.version,
        severity,
        origin: "style",
        status: "confirmed",
        bars: raw.bars,
        span: spanOf(raw.bars[0], raw.bars[1], rule.voices === "counterpoint"),
        ...(raw.case === undefined ? {} : { case: raw.case }),
        message: {
          key: rule.id,
          args: { detail: raw.detail ?? "", start: raw.bars[0], end: raw.bars[1] },
        },
      });
    }
  }

  const plan = keyPlan(score);
  const inputBase = {
    strength: strengths(score, ctx.cantusVoice),
    cf: ctx.cf,
    cpt: ctx.cpt,
    cfPosition: ctx.cfPosition,
    fragment: ctx.fragment,
    pins: pinsOf(ctx.cantusVoice),
  };
  const m = plan ? analyseModulation({ ...inputBase, plan, chromatic: true }, sev) : null;
  const r = m
    ? {
        findings: m.findings,
        reading: m.reading ? m.reading.map((c) => c.reading) : null,
      }
    : analyseTonal(
        {
          key,
          strength: strengths(score, ctx.cantusVoice),
          cf: ctx.cf,
          cpt: ctx.cpt,
          cfPosition: ctx.cfPosition,
          fragment: ctx.fragment,
          pins: pinsOf(ctx.cantusVoice),
          chromatic: score.context?.chromatic ?? false,
          rhythm: harmonicRhythm(score, ctx.cantusVoice),
        },
        sev,
      );
  for (const f of r.findings) {
    const melodicOnly =
      f.rule.startsWith("TN.MEL.") ||
      f.rule === "TN.MINOR.SIX_SEVEN" ||
      f.rule === "TN.KEY.CHROMATIC";
    const end =
      f.rule === "TN.MEL.REPEAT" || f.rule === "TN.MEL.INTERVAL" || f.rule === "TN.MINOR.SIX_SEVEN"
        ? f.beat + 1
        : f.beat;
    findings.push({
      id: "",
      ruleId: f.rule,
      ruleVersion: TONAL_RULE_VERSION,
      severity: f.severity,
      origin: "style",
      status: "confirmed",
      bars: [f.beat, Math.min(end, ctx.n)],
      span: spanOf(f.beat, Math.min(end, ctx.n), melodicOnly),
      ...(f.case === undefined ? {} : { case: f.case }),
      message: {
        key: f.rule,
        args: { detail: f.detail, start: f.beat, end: Math.min(end, ctx.n) },
      },
    });
  }
  const deferred =
    r.reading === null && !ctx.fragment ? [{ ruleId: "TN.HARM", needs: "every beat" }] : [];
  if (plan)
    return {
      findings,
      deferred,
      reading: r.reading ?? ctx.cf.map(() => null),
      ...(m?.reading ? { labels: keyedNumerals(plan, m.reading) } : {}),
    };
  return { findings, deferred, reading: r.reading ?? partialReading(score, profile) };
}

/** Kennan p.21 Ex.4d: an octave reached with the upper voice stepping and the lower leaping. */
function cadentialOctave(
  lower: readonly (Pitch | null)[],
  upper: readonly (Pitch | null)[],
  raw: RawFinding,
): boolean {
  if (String(raw.detail ?? "").startsWith("parallel")) return false;
  const i = raw.bars[0] - 1;
  const [l0, l1, u0, u1] = [lower[i], lower[i + 1], upper[i], upper[i + 1]];
  if (!l0 || !l1 || !u0 || !u1) return false;
  return interval(l1, u1).simple === 8 && interval(u0, u1).size === 2 && interval(l0, l1).size > 2;
}

/** Kennan p.32 Ex.20: a horn fifth is not similar motion into a fifth to avoid. */
function hornFifthAt(
  key: Key,
  lower: readonly (Pitch | null)[],
  upper: readonly (Pitch | null)[],
  raw: RawFinding,
): boolean {
  if (String(raw.detail ?? "").startsWith("parallel")) return false;
  const i = raw.bars[0] - 1;
  const [l0, l1, u0, u1] = [lower[i], lower[i + 1], upper[i], upper[i + 1]];
  if (!l0 || !l1 || !u0 || !u1) return false;
  return hornFifth(key, l0, u0, l1, u1);
}

/**
 * The reading of a score that is not finished: each filled run of beats is read on its own as a
 * fragment, so the numerals appear as the student writes. Findings still wait for every beat.
 */
export function partialReading(score: Score, profile: ResolvedProfile): (Reading | null)[] {
  const built = buildContext(score);
  if (!built.ok || score.frame.kind !== "key") return [];
  const ctx = built.ctx;
  const key = keyOf(score.frame);
  const strength = strengths(score, ctx.cantusVoice);
  const pins = pinsOf(ctx.cantusVoice);
  const hr = harmonicRhythm(score, ctx.cantusVoice);
  const out: (Reading | null)[] = ctx.cf.map(() => null);
  let i = 0;
  while (i < ctx.n) {
    if (!ctx.have[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < ctx.n && ctx.have[j]) j++;
    const r = analyseTonal(
      {
        key,
        strength: strength.slice(i, j),
        cf: ctx.cf.slice(i, j),
        cpt: ctx.cpt.slice(i, j),
        cfPosition: ctx.cfPosition,
        fragment: true,
        pins: pins.slice(i, j),
        chromatic: score.context?.chromatic ?? false,
        rhythm: {
          pos: hr.pos.slice(i, j),
          beats: hr.beats,
          cadences: new Set([...hr.cadences].map((b) => b - i)),
        },
      },
      severityOf(profile),
    );
    r.reading?.forEach((x, k) => (out[i + k] = x));
    i = j;
  }
  return out;
}

/** The numerals to show under the score, per beat ("?" where a vertical has no reading). */
export const numerals = (
  reading: readonly (Reading | null)[],
  have: readonly boolean[],
): (string | null)[] =>
  have.map((h, i) => (h ? (reading[i] ? label(reading[i] as Reading) : "?") : null));

/**
 * The solver's test on a gapless prefix of `filled` beats: true when no completion can avoid a
 * harmony finding of one of these severities (rules.ts harmonyPrefixCost).
 */
export function tonalPrefixDead(
  score: Score,
  profile: ResolvedProfile,
  filled: number,
  avoid: readonly Severity[],
): boolean {
  if (filled < 2 || score.frame.kind !== "key" || keyPlan(score)) return false;
  const built = buildContext(score);
  if (!built.ok || built.ctx.kind !== "counterpoint") return false;
  const ctx = built.ctx;
  const weights: Record<Severity, number> = { error: 1e6, warning: 1e4, suggestion: 1e2, info: 1 };
  const threshold = Math.min(...avoid.map((s) => weights[s]));
  const cost = harmonyPrefixCost(
    {
      key: keyOf(score.frame),
      strength: strengths(score, ctx.cantusVoice),
      cf: ctx.cf,
      cpt: ctx.cpt,
      cfPosition: ctx.cfPosition,
      fragment: false,
      pins: pinsOf(ctx.cantusVoice),
      chromatic: score.context?.chromatic ?? false,
      rhythm: harmonicRhythm(score, ctx.cantusVoice),
    },
    severityOf(profile),
    filled,
  );
  return cost >= threshold;
}

/** A chord the student may pin on a beat: every reading of its two notes, best first. */
export interface PinOption {
  label: string;
  /** "root left out", "six-four", "seventh chord": what is unusual about the reading. */
  note?: string;
}

/** The chords that fit the two notes of a beat (0-based), for the pin menu (rulebook-tonal.md T.PIN). */
export function pinOptions(score: Score, beat: number): PinOption[] {
  const built = buildContext(score);
  if (!built.ok || score.frame.kind !== "key") return [];
  const { lower, upper } = built.ctx;
  const lo = lower[beat];
  const hi = upper[beat];
  if (!lo || !hi) return [];
  const plan = keyPlan(score);
  if (plan) return keyedPinOptions(plan, lo, hi);
  const key = keyOf(score.frame);
  const seen = new Set<string>();
  const out: (PinOption & { pref: number })[] = [];
  for (const r of readings(key, lo, hi, score.context?.chromatic ?? false)) {
    const l = label(r);
    if (seen.has(l)) continue;
    seen.add(l);
    const note = isSixFour(r)
      ? "six-four"
      : isRootless(r)
        ? "root left out"
        : r.chord.pref >= 2
          ? "melodic minor"
          : undefined;
    out.push({ label: l, pref: r.pref, ...(note ? { note } : {}) });
  }
  return out.sort((a, b) => a.pref - b.pref).map(({ pref: _p, ...o }) => (void _p, o));
}

/**
 * A modulating exercise's pin menu: the readings in each key of the plan, with the keys they
 * belong to, then the pivots between neighbouring keys, written old=new (rulebook-tonal-modulation.md
 * §2, Q180).
 */
function keyedPinOptions(plan: readonly Key[], lo: Pitch, hi: Pitch): PinOption[] {
  const plain = new Map<string, { pref: number; keys: string[] }>();
  const pivots: (PinOption & { pref: number })[] = [];
  const seenPivot = new Set<string>();
  plan.forEach((key, r) => {
    for (const x of readings(key, lo, hi, true)) {
      const l = label(x);
      const e = plain.get(l) ?? { pref: x.pref, keys: [] };
      if (!e.keys.includes(keyShort(key))) e.keys.push(keyShort(key));
      e.pref = Math.min(e.pref, x.pref);
      plain.set(l, e);
    }
    const next = plan[r + 1];
    if (!next) return;
    for (const a of readings(key, lo, hi, false))
      for (const b of readings(next, lo, hi, false)) {
        if (chordPcs(key, a.chord) !== chordPcs(next, b.chord)) continue;
        const l = `${label(a)}=${label(b)}`;
        if (seenPivot.has(l)) continue;
        seenPivot.add(l);
        pivots.push({
          label: l,
          pref: (a.pref + b.pref) / 2,
          note: `pivot, ${keyShort(key)} to ${keyShort(next)}`,
        });
      }
  });
  const out = [...plain].map(([l, e]) => ({
    label: l,
    pref: e.pref,
    note: `in ${e.keys.join(" or ")}`,
  }));
  return [...out.sort((a, b) => a.pref - b.pref), ...pivots.sort((a, b) => a.pref - b.pref)].map(
    ({ pref: _p, ...o }) => (void _p, o),
  );
}
