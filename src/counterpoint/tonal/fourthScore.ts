/**
 * Tonal fourth species on the score model (rulebook-tonal-fourth.md): Kennan's syncopation,
 * stage IV. The score is laid out as the modal fourth species is, one cantus note per beat
 * instead of per bar: a rest and a note in the first beat, a note tied over and a note in each
 * beat after, one note on the last. Only Kennan's own rules run (fourth.ts); the reading per
 * beat is shown as Roman numerals, as in 1:1.
 */
import { add, rat } from "../../music/rational";
import { midi, type Pitch } from "../../music/pitch";
import type { NoteRef, Score } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import type { Finding, Severity } from "../types";
import { isRootless, isSixFour, label, type Reading } from "./harmony";
import { keyOf } from "./key";
import { floridParts, type FloridAnalysis, type FloridParts } from "./floridScore";
import { analyseSync, syncReadings, type SyncInput } from "./fourth";
import { checkLabels, suspensionLabels } from "./suspensionLabels";
import { pinsOf, severityOf, strengths, TONAL_RULE_VERSION, type PinOption } from "./score";

/** Is this a tonal fourth-species exercise (a key frame, fourth species)? */
export const isSync = (score: Score): boolean =>
  score.frame.kind === "key" && score.context?.species === 4;

/** The entering notes: the last of each beat (null: not written yet). */
const entering = (parts: FloridParts): (Pitch | null)[] =>
  parts.beats.map((b) => b[b.length - 1] ?? null);

function inputOf(score: Score, parts: FloridParts): SyncInput | null {
  if (score.frame.kind !== "key") return null;
  return {
    key: keyOf(score.frame),
    strength: strengths(score, parts.cantus),
    cf: parts.cf,
    cpt: entering(parts),
    cfPosition: parts.cfPosition,
    fragment: score.context?.fragment ?? false,
    // labelling the ties (rulebook-tonal-suspensions.md §2): the pins are labels, not numerals
    pins: score.context?.suspensionLabels ? [] : pinsOf(parts.cantus),
  };
}

/** Rules about the counterpoint as a line: their findings mark only its notes. */
const MELODIC = /^(TN\.MEL\.|TN2\.MEL\.|TN\.MINOR\.|TN\.KEY\.)/;
/** Findings about the move into a beat also mark the beat before it. */
const INTO = /PARALLEL|DIM_TO_PERFECT|REPEAT|INTERVAL|TIE\.BROKEN|SUSP|RETARDATION|TIE\.UNUSABLE/;

/** Kennan's fourth-species rules on a score. */
export function analyseSyncScore(score: Score, profile: ResolvedProfile): FloridAnalysis {
  const none = { findings: [], deferred: [], reading: [], have: [] };
  if (!profile.rules["TN4.TIE.UNUSABLE"])
    return {
      ...none,
      unsupported: "this exercise is in a key: choose the Tonal (Kennan) rules to check it",
    };
  const parts = floridParts(score);
  const inp = parts && inputOf(score, parts);
  if (!parts || !inp) return { ...none, unsupported: "not a two-voice tonal exercise" };
  const sev = severityOf(profile);
  const r = analyseSync(inp, sev);
  const n = parts.cf.length;
  // F4.SHAPE: each note is tied over into the next beat; one struck afresh breaks the species
  const broken: { beat: number; detail: string }[] = [];
  for (let i = 1; i < n - 1; i++) {
    const [head] = parts.events[i] ?? [];
    const before = (parts.events[i - 1] ?? []).at(-1);
    if (head?.kind !== "note" || before?.kind !== "note") continue;
    if (!before.tieToNext || midi(head.pitch) !== midi(before.pitch))
      broken.push({ beat: i + 1, detail: "the note before is not tied over" });
  }
  const brokenSev = sev("TN4.TIE.BROKEN");
  if (score.context?.suspensionLabels) {
    // the line is given: only the student's labels are judged
    const raw: { rule: string; severity: Severity; beat: number; detail: string }[] = [];
    if (r.reading) {
      const rows = suspensionLabels(
        parts.cf,
        inp.cpt as Pitch[],
        parts.cfPosition,
        r.reading,
        r.findings,
      );
      const pins = pinsOf(parts.cantus);
      const student = new Map(pins.map((p, i) => [i + 1, p ?? ""]));
      for (const f of checkLabels(rows, student, inp.fragment)) {
        const s = sev(f.rule);
        if (s) raw.push({ ...f, severity: s });
      }
    }
    return {
      findings: raw.map((f) => {
        const c = parts.cantus.events[f.beat - 1];
        const notes: NoteRef[] = [];
        for (const e of parts.events[f.beat - 1] ?? [])
          if (e.kind === "note") notes.push({ voiceId: parts.cpt.id, eventId: e.id });
        return {
          id: "",
          ruleId: f.rule,
          ruleVersion: TONAL_RULE_VERSION,
          severity: f.severity,
          origin: "style",
          status: "confirmed",
          bars: [f.beat, f.beat],
          span: {
            start: c?.onset ?? rat(0),
            end: c ? add(c.onset, c.duration) : rat(0),
            notes,
            voices: [parts.cpt.id],
          },
          message: { key: f.rule, args: { detail: f.detail, start: f.beat, end: f.beat } },
        } satisfies Finding;
      }),
      deferred: [],
      reading: (r.reading ?? []).map((x) => x?.reading ?? null),
      have: parts.beats.map((b) => b.every((p) => p !== null)),
    };
  }
  const raw: { rule: string; severity: Severity; beat: number; detail: string; case?: string }[] = [
    ...r.findings,
    ...(brokenSev
      ? broken.map((b) => ({ rule: "TN4.TIE.BROKEN", severity: brokenSev, ...b }))
      : []),
  ];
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
  const findings: Finding[] = raw.map((f) => {
    const melodic = MELODIC.test(f.rule);
    const b0 = INTO.test(f.rule) ? Math.max(1, f.beat - 1) : f.beat;
    const b1 = Math.min(f.beat, n);
    const kase = f.case;
    return {
      id: "",
      ruleId: f.rule,
      ruleVersion: TONAL_RULE_VERSION,
      severity: f.severity as Severity,
      origin: "style",
      status: "confirmed",
      bars: [b0, b1],
      span: spanOf(b0, b1, melodic),
      ...(kase === undefined ? {} : { case: kase }),
      message: { key: f.rule, args: { detail: f.detail, start: b0, end: b1 } },
    };
  });
  const have = parts.beats.map((b) => b.every((p) => p !== null));
  const deferred =
    r.reading === null && !inp.fragment ? [{ ruleId: "TN.HARM", needs: "every note" }] : [];
  const reading = r.reading
    ? r.reading.map((x) => x?.reading ?? null)
    : partialReading(inp, profile, have);
  return { findings, deferred, reading, have };
}

/** The reading of an unfinished exercise: the gapless run from the start, as a prefix. */
function partialReading(
  inp: SyncInput,
  profile: ResolvedProfile,
  have: readonly boolean[],
): (Reading | null)[] {
  const out: (Reading | null)[] = inp.cf.map(() => null);
  let m = 0;
  while (m < inp.cpt.length && inp.cpt[m] !== null && have[m]) m++;
  if (m < 2) return out;
  const r = analyseSync(
    { ...inp, cpt: inp.cpt.slice(0, m), fragment: true, prefix: true },
    severityOf(profile),
  );
  r.reading?.forEach((x, k) => {
    out[k] = x?.reading ?? null;
  });
  return out;
}

/**
 * The solver's test on a gapless prefix of the line: true when the notes entered so far already
 * break a rule of these severities that no later note can mend (tools/tn4_reference.py search:
 * every beat but the last is judged, as a fragment).
 */
export function syncPrefixDead(
  score: Score,
  profile: ResolvedProfile,
  avoid: readonly Severity[],
): boolean {
  const parts = floridParts(score);
  const inp = parts && inputOf(score, parts);
  if (!parts || !inp) return false;
  const n = parts.cf.length;
  let m = 0;
  while (m < n && inp.cpt[m] !== null) m++;
  const sev = severityOf(profile);
  const bad = (s: Severity) => avoid.includes(s);
  if (m === n) {
    const line = analyseSync({ ...inp, lineOnly: true }, sev);
    if (line.findings.some((f) => bad(f.severity))) return true;
    const s = sev("TN.CAD.FINAL");
    if (inp.fragment || s === null || !bad(s)) return false;
    const tonic = inp.key.mode === "major" ? "I" : "i";
    return !syncReadings(
      inp.key,
      inp.cf[n - 1] as Pitch,
      [inp.cpt[n - 1] as Pitch],
      inp.cfPosition,
      true,
    ).some((x) => x.reading.chord.name === tonic && x.reading.bass === "R");
  }
  if (m === 0) return false;
  const r = analyseSync({ ...inp, cpt: inp.cpt.slice(0, m), fragment: true, prefix: true }, sev);
  return r.findings.some((f) => bad(f.severity) && f.beat < m);
}

/** The chords a student may pin on a beat (0-based) of a fourth-species exercise. */
export function syncPinOptions(score: Score, beat: number): PinOption[] {
  const parts = floridParts(score);
  if (!parts || score.frame.kind !== "key") return [];
  const notes = parts.beats[beat];
  const cf = parts.cf[beat];
  if (!notes || !cf || notes.some((p) => p === null)) return [];
  const key = keyOf(score.frame);
  const seen = new Set<string>();
  const out: (PinOption & { pref: number })[] = [];
  for (const { reading: r } of syncReadings(
    key,
    cf,
    notes as Pitch[],
    parts.cfPosition,
    beat === parts.cf.length - 1,
  )) {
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
