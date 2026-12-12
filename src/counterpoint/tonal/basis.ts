/**
 * Reduce to the basis (docs/rulebook-tonal-drills.md §2, Kennan Workbook p.35): the 1:1 basis of
 * a tonal florid or syncopated line, beat by beat, read by the stage's own checker, and the
 * judgement of a student's basis (DR.REDUCE.BASIS_NOTE) and chord symbols (DR.REDUCE.CHORD).
 *
 * The passage is a line against the reduce exercise's own cantus: `stage` notes a beat (2, 3 or
 * 4) and one on the last beat, or in syncopation the entering notes, one per cantus note.
 * Executable twin: tools/tdr_reference.py.
 */
import { classify, interval } from "../../music/intervals";
import { midi, parsePitch, pitchName, samePitch, type Pitch } from "../../music/pitch";
import type { Score, Voice } from "../../model/types";
import type { ResolvedProfile } from "../profiles";
import { analyseFlorid, beatReadings, type BeatReading } from "./florid";
import { analyseSync, syncBeats, syncReadings } from "./fourth";
import { figureOf, label, parseLabel, roleOf } from "./harmony";
import { keyOf, type Key } from "./key";
import { pinsOf, severityOf, strengths } from "./score";

/** A stage that can be reduced: 2:1, 3:1, 4:1, or the syncopated line. */
export type BasisStage = 2 | 3 | 4 | "sync";

export interface BasisBeat {
  /** 1-based cantus note. */
  beat: number;
  cantus: Pitch;
  /** The passage's notes in the beat (in syncopation: the tied note, then the struck one). */
  notes: Pitch[];
  /** The chord tones consonant with the cantus: each can stand for the beat. */
  accepted: Pitch[];
  /** The checker's own principal note (F.PRINCIPAL; F4.BASIS). */
  shown: Pitch;
  /** The chord, as a Roman numeral ("?" when no chord reads the beat). */
  label: string;
  reading: BeatReading | null;
  /** Every chord that can read the beat (its cantus note and a consonant chord tone). */
  options: BeatReading[];
  /** DR.REDUCE.CHORD: pinned on this beat, the chord adds no error or warning to the passage. */
  allows: (pin: string) => boolean;
  /** Why the shown note is the basis, in a phrase. */
  why: string;
}

/** The passage's notes per beat. */
export function passageBeats(stage: BasisStage, line: readonly Pitch[], n: number): Pitch[][] {
  if (stage === "sync") return syncBeats(line, n);
  const out: Pitch[][] = [];
  for (let i = 0; i < n; i++)
    out.push(line.slice(i * stage, i === n - 1 ? i * stage + 1 : (i + 1) * stage));
  return out;
}

export const parseLine = (s: string): Pitch[] => s.trim().split(/\s+/).map(parsePitch);

interface Frame {
  cantus: Voice;
  cf: Pitch[];
  cfPosition: "lower" | "upper";
}

function frameOf(score: Score): Frame | null {
  if (score.voices.length !== 2) return null;
  const id = score.context?.cantusVoiceId;
  const ci = score.voices.findIndex((v) => (id ? v.id === id : v.role === "cantus"));
  const cantus = score.voices[ci];
  if (!cantus) return null;
  const cf: Pitch[] = [];
  for (const e of cantus.events) {
    if (e.kind !== "note") return null;
    cf.push(e.pitch);
  }
  return { cantus, cf, cfPosition: ci === score.voices.length - 1 ? "lower" : "upper" };
}

/** A chord tone that can stand for its beat: consonant (a tritone only in a seventh chord). */
function essential(cf: Pitch, p: Pitch, r: BeatReading, j: number): boolean {
  if (r.tones[j] === null) return false;
  const iv = interval(cf, p);
  const tritone =
    (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
  return classify(iv) !== "dissonant" || (tritone && !!r.reading.chord.seventh);
}

/**
 * DR.REDUCE.BASIS: the basis of a passage against the score's cantus, as the stage's checker
 * reads it; null if the passage does not fit the cantus.
 */
export function readBasis(
  score: Score,
  stage: BasisStage,
  line: readonly Pitch[],
  profile: ResolvedProfile,
): BasisBeat[] | null {
  const f = frameOf(score);
  if (!f || score.frame.kind !== "key") return null;
  const n = f.cf.length;
  const want = stage === "sync" ? n : (n - 1) * stage + 1;
  if (line.length !== want) return null;
  const key = keyOf(score.frame);
  const strength = strengths(score, f.cantus);
  const sev = severityOf(profile);
  const beats = passageBeats(stage, line, n);
  const judge = (pins: readonly (string | null)[]) => {
    const r =
      stage === "sync"
        ? analyseSync(
            { key, strength, cf: f.cf, cpt: line, cfPosition: f.cfPosition, fragment: false, pins },
            sev,
          )
        : analyseFlorid(
            {
              key,
              strength,
              cf: f.cf,
              beats,
              ratio: stage,
              cfPosition: f.cfPosition,
              fragment: false,
              pins,
              chromatic: score.context?.chromatic ?? false,
            },
            sev,
          );
    const faults = r.findings.filter((x) => x.severity === "error" || x.severity === "warning");
    return { reading: r.reading, faults: faults.length };
  };
  const r = judge(f.cf.map(() => null));
  /** A chord symbol the passage allows on beat i: pinned there, it adds no error or warning. */
  const allows = (i: number, pin: string): boolean => {
    const pins = f.cf.map((_, k) => (k === i ? pin : null));
    return judge(pins).faults <= r.faults;
  };
  const path = r.reading;
  if (!path) return null;
  const chromatic = score.context?.chromatic ?? false;
  return beats.map((notes, i) => {
    const cf = f.cf[i] as Pitch;
    const rd = path[i] ?? null;
    const options =
      stage === "sync"
        ? syncReadings(key, cf, notes, f.cfPosition, i === n - 1)
        : beatReadings(key, cf, notes, f.cfPosition, i === n - 1, chromatic);
    const pinOk = (pin: string) => allows(i, pin);
    if (!rd) {
      const acc = notes.filter((p) => classify(interval(cf, p)) !== "dissonant");
      return {
        beat: i + 1,
        cantus: cf,
        notes,
        accepted: acc.length ? acc : notes.slice(0, 1),
        shown: (acc[0] ?? notes[0]) as Pitch,
        label: "?",
        reading: null,
        options,
        allows: pinOk,
        why: "a consonance with the cantus (no chord reads this beat)",
      };
    }
    const accepted: Pitch[] = [];
    notes.forEach((p, j) => {
      if (essential(cf, p, rd, j) && !accepted.some((q) => samePitch(q, p))) accepted.push(p);
    });
    const shown = notes[rd.principal] as Pitch;
    const name = label(rd.reading);
    return {
      beat: i + 1,
      cantus: cf,
      notes,
      accepted,
      shown,
      label: name,
      reading: rd,
      options,
      allows: pinOk,
      why: whyOf(stage, rd, i === 0, i === n - 1, name),
    };
  });
}

function whyOf(
  stage: BasisStage,
  r: BeatReading,
  first: boolean,
  last: boolean,
  name: string,
): string {
  if (last) return `the final, ${name}`;
  if (stage === "sync")
    return r.principal === 0
      ? `the tied note, a chord tone of ${name}`
      : first
        ? `the first note, ${name}`
        : `the note the tie delays, a chord tone of ${name}`;
  return r.principal === 0
    ? `the note on the beat, a chord tone of ${name}`
    : `the first chord tone of ${name} after a non-harmonic tone on the beat`;
}

/** A finding of the reduce checks, before the analysis gives it its span and id. */
export interface BasisFinding {
  rule: "DR.REDUCE.BASIS_NOTE" | "DR.REDUCE.CHORD";
  bar: number;
  case: string;
  detail: string;
  /** The counterpoint events it points at. */
  events: string[];
}

const nice = (p: Pitch) =>
  pitchName(p)
    .replace("#", "♯")
    .replace(/b(?=\d)/, "♭");

/**
 * DR.REDUCE.BASIS_NOTE: each note of the student's basis must be one its beat accepts.
 * DR.REDUCE.CHORD: each chord symbol the student pins must be one the passage's beat can carry
 * (Workbook p.35, the second step). Beats not yet written are skipped.
 */
export function checkBasis(score: Score, rows: readonly BasisBeat[]): BasisFinding[] {
  const f = frameOf(score);
  if (!f || score.frame.kind !== "key") return [];
  const key = keyOf(score.frame);
  const cpt = score.voices.find((v) => v !== f.cantus);
  const out: BasisFinding[] = [];
  const pins = pinsOf(f.cantus);
  rows.forEach((b, i) => {
    const e = cpt?.events[i];
    if (e?.kind === "note") {
      const p = e.pitch;
      if (!b.accepted.some((q) => samePitch(q, p))) {
        const inBeat = b.notes.some((q) => samePitch(q, p));
        const sameClass = b.accepted.find(
          (q) => q.step === p.step && midi(q) % 12 === midi(p) % 12,
        );
        const [kase, text] = inBeat
          ? [
              "not-essential",
              `Beat ${b.beat}: ${nice(p)} is in the passage here, but as a non-harmonic tone or a dissonance against the cantus, so it decorates the basis rather than carrying it. The basis here is ${nice(b.shown)}, ${b.why}.`,
            ]
          : sameClass
            ? [
                "octave",
                `Beat ${b.beat}: the passage has ${nice(sameClass)} here, not ${nice(p)}. Keep the register of the passage.`,
              ]
            : ["absent", `Beat ${b.beat}: the passage does not sound ${nice(p)} on this beat.`];
        out.push({
          rule: "DR.REDUCE.BASIS_NOTE",
          bar: b.beat,
          case: kase,
          detail: text,
          events: [e.id],
        });
      }
    }
    const pin = pins[i];
    if (pin && !chordFits(key, b, pin, e?.kind === "note" ? e.pitch : null, f.cfPosition)) {
      const fits = b.reading ? ` Punctus reads ${b.label} here.` : "";
      out.push({
        rule: "DR.REDUCE.CHORD",
        bar: b.beat,
        case: "wrong",
        detail: `Beat ${b.beat}: the passage's notes on this beat do not make ${pin} against the cantus.${fits}`,
        events: e ? [e.id] : [],
      });
    }
  });
  return out;
}

/**
 * A chord symbol fits a beat if the stage's checker allows it there: pinned on the passage, it
 * adds no error or warning. Its figure may follow the passage or, where the counterpoint is the
 * bass, the student's own basis note (rulebook-tonal-drills.md §2).
 */
function chordFits(
  key: Key,
  b: BasisBeat,
  pin: string,
  basis: Pitch | null,
  cfPosition: "lower" | "upper",
): boolean {
  const parsed = parseLabel(pin);
  if (!parsed) return false;
  if (b.allows(pin)) return true;
  const [name, fig] = parsed;
  if (fig === null || !basis || cfPosition !== "upper") return false;
  const ch = b.options.find((o) => o.reading.chord.name === name)?.reading.chord;
  const own = ch ? roleOf(ch, key, basis) : null;
  return !!ch && !!own && figureOf(ch, own) === fig && b.allows(name);
}
