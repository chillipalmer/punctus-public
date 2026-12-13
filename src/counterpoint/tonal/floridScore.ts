/**
 * Tonal florid counterpoint on the score model (rulebook-tonal-florid.md): Kennan's 2:1 and 3:1
 * (his second species, stage II) and 4:1 (his third, stage III). The cantus has one note per
 * beat; the counterpoint has `ratio` notes in each beat and one against the last. Only Kennan's
 * own rules run (florid.ts); the reading per beat is shown as Roman numerals, as in 1:1.
 */
import { add, rat, type Rational } from "../../music/rational";
import type { MusicEvent, NoteRef, Score, Voice } from "../../model/types";
import type { Pitch } from "../../music/pitch";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import { isRootless, isSixFour, label, matchesPin, type Reading } from "./harmony";
import { keyOf } from "./key";
import {
  analyseFlorid,
  beatReadings,
  floridNumerals,
  floridPrefixCost,
  type BeatReading,
  type FloridInput,
} from "./florid";
import {
  harmonicRhythm,
  pinsOf,
  severityOf,
  strengths,
  TONAL_RULE_VERSION,
  type PinOption,
} from "./score";
import type { SeverityOf } from "./rules";

/** Is this a tonal florid exercise (a key frame, second or third species)? */
export const isFlorid = (score: Score): boolean =>
  score.frame.kind === "key" && (score.context?.species === 2 || score.context?.species === 3);

/** The counterpoint's notes per beat: 2 or 3 in stage II, 4 in stage III. */
export function floridRatio(score: Score): 2 | 3 | 4 {
  const r = score.context?.ratio?.[0];
  if (r === 2 || r === 3 || r === 4) return r;
  return score.context?.species === 3 ? 4 : 2;
}

const lt = (a: Rational, b: Rational) => a.n * b.d < b.n * a.d;
const le = (a: Rational, b: Rational) => a.n * b.d <= b.n * a.d;

export interface FloridParts {
  cantus: Voice;
  cpt: Voice;
  cfPosition: "lower" | "upper";
  /** The cantus's notes, one per beat. */
  cf: Pitch[];
  /** The counterpoint's events that fall in each cantus beat (rests left out). */
  events: MusicEvent[][];
  /** Their pitches (null: an empty slot). */
  beats: (Pitch | null)[][];
}

/** The two voices of a florid exercise, grouped by cantus beat; null if it is not one. */
export function floridParts(score: Score): FloridParts | null {
  if (score.voices.length !== 2) return null;
  const id = score.context?.cantusVoiceId;
  const ci = score.voices.findIndex((v) => (id ? v.id === id : v.role === "cantus"));
  const cantus = score.voices[ci];
  const cpt = score.voices[1 - ci];
  if (!cantus || !cpt) return null;
  const cf: Pitch[] = [];
  const events: MusicEvent[][] = [];
  for (const e of cantus.events) {
    if (e.kind !== "note") return null;
    cf.push(e.pitch);
    const end = add(e.onset, e.duration);
    events.push(
      cpt.events.filter((x) => x.kind !== "rest" && le(e.onset, x.onset) && lt(x.onset, end)),
    );
  }
  return {
    cantus,
    cpt,
    cfPosition: ci === score.voices.length - 1 ? "lower" : "upper",
    cf,
    events,
    beats: events.map((b) => b.map((x) => (x.kind === "note" ? x.pitch : null))),
  };
}

function inputOf(score: Score, parts: FloridParts): FloridInput | null {
  if (score.frame.kind !== "key") return null;
  return {
    key: keyOf(score.frame),
    strength: strengths(score, parts.cantus),
    cf: parts.cf,
    beats: parts.beats,
    ratio: floridRatio(score),
    cfPosition: parts.cfPosition,
    fragment: score.context?.fragment ?? false,
    pins: pinsOf(parts.cantus),
    chromatic: score.context?.chromatic ?? false,
    rhythm: harmonicRhythm(score, parts.cantus),
  };
}

export interface FloridAnalysis {
  findings: Finding[];
  deferred: { ruleId: string; needs: string }[];
  /** The reading per beat (null: none yet, or no chord). */
  reading: (Reading | null)[];
  /** Per beat: every note of the beat is written. */
  have: boolean[];
  /**
   * The numerals once every note is written, where they say more than `reading`: a held beat
   * "(V)", a beat with two chords "I64+V" (rulebook-tonal-harmonic-rhythm.md).
   */
  labels?: string[];
  unsupported?: string;
}

/** Rules about the counterpoint as a line: their findings mark only its notes. */
const MELODIC = /^(TN\.MEL\.|TN2\.MEL\.|TN\.MINOR\.|TN\.KEY\.)/;

/** Kennan's florid rules on a score. */
export function analyseFloridScore(score: Score, profile: ResolvedProfile): FloridAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!profile.rules["TN2.NHT.UNRESOLVED"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = floridParts(score);
  const inp = parts && inputOf(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not a two-voice tonal exercise" };
  const r = analyseFlorid(inp, severityOf(profile));
  const n = parts.cf.length;
  const spanOf = (b0: number, b1: number, melodic: boolean): Finding["span"] => {
    const notes: NoteRef[] = [];
    for (let b = b0; b <= b1; b++) {
      const c = parts.cantus.events[b - 1];
      if (!melodic && c) notes.push({ voiceId: parts.cantus.id, eventId: c.id });
      for (const e of parts.events[b - 1] ?? [])
        if (e.kind === "note") notes.push({ voiceId: parts.cpt.id, eventId: e.id });
    }
    const first = parts.cantus.events[b0 - 1];
    const last = parts.cantus.events[b1 - 1];
    return {
      start: first?.onset ?? rat(0),
      end: last ? add(last.onset, last.duration) : rat(0),
      notes,
      voices: melodic ? [parts.cpt.id] : [parts.cantus.id, parts.cpt.id],
    };
  };
  const findings: Finding[] = r.findings.map((f) => {
    const melodic = MELODIC.test(f.rule);
    // a finding about motion into the beat also marks the beat before it
    const b0 = /PARALLEL|DIRECT|DIM_TO_PERFECT|REPEAT|INTERVAL|ANTICIPATED/.test(f.rule)
      ? Math.max(1, f.beat - 1)
      : f.beat;
    const b1 = Math.min(f.beat, n);
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: TONAL_RULE_VERSION,
      severity: f.severity as Severity,
      origin: "style",
      status: "confirmed",
      bars: [b0, b1],
      span: spanOf(b0, b1, melodic),
      ...(f.case === undefined ? {} : { case: f.case }),
      message: { key: f.rule, args: { detail: f.detail, start: b0, end: b1 } },
    };
  });
  const have = parts.beats.map((b) => b.every((p) => p !== null));
  const deferred =
    r.reading === null && !inp.fragment ? [{ ruleId: "TN.HARM", needs: "every note" }] : [];
  const reading = r.reading
    ? r.reading.map((x) => x?.reading ?? null)
    : partialFloridReading(inp, profile, have);
  return {
    findings,
    deferred,
    reading,
    have,
    ...(r.reading ? { labels: floridNumerals(r.reading, inp.cfPosition) } : {}),
  };
}

/**
 * The reading of an unfinished exercise: each run of full beats is read on its own as a
 * fragment, so the numerals appear as the student writes (findings still wait for every note).
 */
function partialFloridReading(
  inp: FloridInput,
  profile: ResolvedProfile,
  have: readonly boolean[],
): (Reading | null)[] {
  const n = inp.cf.length;
  const out: (Reading | null)[] = inp.cf.map(() => null);
  let i = 0;
  while (i < n) {
    if (!have[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && have[j]) j++;
    const r = analyseFlorid(
      {
        ...inp,
        strength: inp.strength.slice(i, j),
        cf: inp.cf.slice(i, j),
        beats: inp.beats.slice(i, j),
        pins: inp.pins.slice(i, j),
        ...(inp.rhythm
          ? {
              rhythm: {
                pos: inp.rhythm.pos.slice(i, j),
                beats: inp.rhythm.beats,
                cadences: new Set([...inp.rhythm.cadences].map((b) => b - i)),
              },
            }
          : {}),
        fragment: true,
        prefix: j < n,
      },
      severityOf(profile),
    );
    r.reading?.forEach((x, k) => (out[i + k] = x?.reading ?? null));
    i = j;
  }
  return out;
}

/**
 * The solver's test on a gapless prefix of the line: true when the notes written so far already
 * break a rule of these severities that no later note can mend (tools/tn2_reference.py search:
 * every full beat is judged as a fragment, the last full beat without the rules that need the
 * next one).
 */
export function floridPrefixDead(
  score: Score,
  profile: ResolvedProfile,
  avoid: readonly Severity[],
): boolean {
  const parts = floridParts(score);
  const inp = parts && inputOf(score, parts);
  if (!parts || !inp) return false;
  const n = parts.cf.length;
  let full = 0;
  while (full < n && parts.beats[full]?.every((p) => p !== null)) full++;
  // the notes of the beat being written, up to the first gap
  const partial = (parts.beats[full] ?? []).slice();
  const gap = partial.indexOf(null);
  const head = gap < 0 ? partial : partial.slice(0, gap);
  const sev = severityOf(profile);
  const bad = (s: Severity) => avoid.includes(s);
  if (full === n) {
    // the whole analysis judges a finished line; first the cheap test that the last beat can
    // read as the tonic in root position (TN.CAD.FINAL)
    const line = analyseFlorid({ ...inp, lineOnly: true }, sev);
    if (line.findings.some((f) => bad(f.severity))) return true;
    const s = sev("TN.CAD.FINAL");
    if (inp.fragment || s === null || !bad(s)) return false;
    const tonic = inp.key.mode === "major" ? "I" : "i";
    return !beatReadings(
      inp.key,
      inp.cf[n - 1] as Pitch,
      inp.beats[n - 1] as Pitch[],
      inp.cfPosition,
      true,
      inp.chromatic ?? false,
    ).some((r) => r.reading.chord.name === tonic && r.reading.bass === "R");
  }
  const beats = [...inp.beats.slice(0, full), ...(head.length ? [head] : [])];
  // line and vertical rules: every finding among written notes is settled
  const lineOnly = analyseFlorid(
    { ...inp, cf: inp.cf.slice(0, beats.length), beats, fragment: true, lineOnly: true },
    sev,
  );
  if (lineOnly.findings.some((f) => bad(f.severity) && !HARMONY.test(f.rule))) return true;
  // the harmony changes only when a beat is completed: inside a beat it was judged already
  if (head.length > 0) return false;
  // the opening and the cadence ask for certain chords on certain beats: when no reading of a
  // finished beat offers one, no completion can (Kennan p.13, p.28)
  if (!inp.fragment && full > 0) {
    const tonic = inp.key.mode === "major" ? "I" : "i";
    const options = (i: number) => {
      const rs = beatReadings(
        inp.key,
        inp.cf[i] as Pitch,
        inp.beats[i] as Pitch[],
        inp.cfPosition,
        false,
        inp.chromatic ?? false,
      );
      const pin = inp.pins[i];
      const kept = pin ? rs.filter((r) => matchesPin(r.reading, pin)) : rs;
      return (kept.length ? kept : rs).map((r) => r.reading);
    };
    const need = (i: number, rule: string, ok: (r: Reading) => boolean) => {
      const s = sev(rule);
      return s !== null && bad(s) && !options(i).some(ok);
    };
    if (
      full === 1 &&
      need(
        0,
        "TN.OPEN.TONIC",
        (r) =>
          (r.chord.name === tonic ||
            (inp.strength[0] !== "S" && inp.strength[0] !== "s" && r.chord.name === "V")) &&
          (r.bass === "R" || r.bass === "3"),
      )
    )
      return true;
    if (
      full === n - 1 &&
      need(n - 2, "TN.CAD.DOMINANT", (r) => r.chord.name === "V" && r.bass === "R")
    )
      return true;
  }
  if (full < 2) return false;
  // the harmony of the full beats: dead only when every reading has an avoided finding on a
  // beat the next notes cannot change (floridPrefixCost)
  const weights: Record<Severity, number> = { error: 1e6, warning: 1e4, suggestion: 1e2, info: 1 };
  const threshold = Math.min(...avoid.map((x) => weights[x]));
  const only: SeverityOf = (rule, kase) => {
    const s = sev(rule, kase);
    return s && bad(s) ? s : null;
  };
  return (
    floridPrefixCost({ ...inp, beats: inp.beats.slice(0, full), fragment: true }, only) >= threshold
  );
}

/** Findings of the harmony layer (they need whole beats). */
const HARMONY =
  /^(TN\.HARM|TN2\.BEAT|TN2\.NHT|TN\.LT|TN\.SEVENTH|TN\.VERT|TN\.OPEN|TN\.CAD|TN2\.LINE)/;

/** The chords a student may pin on a beat (0-based) of a florid exercise. */
export function floridPinOptions(score: Score, beat: number): PinOption[] {
  const parts = floridParts(score);
  if (!parts || score.frame.kind !== "key") return [];
  const notes = parts.beats[beat];
  const cf = parts.cf[beat];
  if (!notes || !cf || notes.some((p) => p === null)) return [];
  const key = keyOf(score.frame);
  const seen = new Set<string>();
  const out: (PinOption & { pref: number })[] = [];
  const rs: BeatReading[] = beatReadings(
    key,
    cf,
    notes as Pitch[],
    parts.cfPosition,
    beat === parts.cf.length - 1,
  );
  for (const { reading: r } of rs) {
    const l = label(r);
    if (seen.has(l)) continue;
    seen.add(l);
    const note = isSixFour(r)
      ? "six-four"
      : isRootless(r)
        ? "root left out"
        : r.chord.pref >= 2
          ? r.chord.seventh
            ? "supertonic seventh"
            : "melodic minor"
          : undefined;
    out.push({ label: l, pref: r.pref, ...(note ? { note } : {}) });
  }
  return out.sort((a, b) => a.pref - b.pref).map(({ pref: _p, ...o }) => (void _p, o));
}
