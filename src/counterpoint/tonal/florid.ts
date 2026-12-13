/**
 * Kennan's florid two-voice counterpoint: 2:1, 3:1 and 4:1 (docs/rulebook-tonal-florid.md).
 * Mirrors tools/tn2_reference.py exactly, ties included, because the differential test
 * compares the two.
 *
 * The cantus has one note per beat; the counterpoint has `ratio` notes against each beat and
 * one against the last. Each beat implies one chord (F.READING), read from its principal
 * vertical: the cantus note against the first consonant chord tone of the beat. The other
 * notes are chord tones or non-harmonic tones of Kennan's kinds (F.NHT), and the 1:1 harmony
 * rules (rules.ts harmonyAt) judge the succession of chords.
 */
import { classify, interval, melodic, motion, type Interval } from "../../music/intervals";
import { practiceCases } from "./practice";
import { dia, midi, pitchName, type Pitch } from "../../music/pitch";
import type { Severity } from "../types";
import {
  CHROMATIC_VOCAB,
  label,
  leadingRole,
  matchesPin,
  parseLabel,
  roleOf,
  TONIC,
  transPref,
  triad,
  VOCAB,
  type Chord,
  type Reading,
  type Role,
} from "./harmony";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";
import {
  appliedRules,
  chromaticSemitone,
  corroborateShortLong,
  crossRelations,
  harmonyAt,
  hornFifth,
  isStrong,
  leapCase,
  type HarmonicRhythm,
  type SeverityOf,
  type Strength,
} from "./rules";

/** F.VOCAB: 1:1's chords plus the supertonic seventh (Kennan p.45 Ex.13). */
export const FLORID_VOCAB: Readonly<Record<Key["mode"], readonly Chord[]>> = {
  major: [...VOCAB.major, triad("ii", 1, [0, 0, 0], 2.0, 0)],
  minor: [...VOCAB.minor, triad("ii°", 1, [0, 0, 0], 2.0, 0)],
};

const DOMINANTS = new Set(["V", "vii°"]);
/** The 1:1 rules this checker replaces for the counterpoint line. */
const RESOLVED_HERE = new Set([
  "TN.LT.RESOLUTION",
  "TN.SEVENTH.RESOLUTION",
  "TN.CHROM.RESOLUTION",
  "TN.VERT.DOUBLED_LT",
]);

const diaStep = (a: Pitch, b: Pitch): boolean =>
  Math.abs(dia(a) - dia(b)) === 1 && midi(a) !== midi(b);
/** A step in a chromatic exercise: a second or a chromatic semitone (C to C♯, Kennan p.55). */
const cstep = (a: Pitch, b: Pitch): boolean => diaStep(a, b) || chromaticSemitone(a, b);
const dir = (a: Pitch, b: Pitch): number => Math.sign(midi(b) - midi(a));
const stepFor = (chromatic: boolean) => (chromatic ? cstep : diaStep);
const leapFor = (chromatic: boolean) => {
  const st = stepFor(chromatic);
  return (a: Pitch, b: Pitch): boolean => !st(a, b) && midi(a) !== midi(b);
};

/** A beat's chord, with the roles of its principal vertical (for the 1:1 harmony rules). */
export interface BeatReading {
  readonly reading: Reading;
  /** Index of the principal counterpoint note in the beat (-1: a held beat). */
  readonly principal: number;
  /** Per counterpoint note: its role in its chord, or null (a non-harmonic tone). */
  readonly tones: readonly (Role | null)[];
  /**
   * HR.TWO_BEATS (rulebook-tonal-harmonic-rhythm.md): the beat has no essential interval of its
   * own and takes its chord from the next or the previous beat.
   */
  readonly held?: "next" | "prev";
  /** HR.SPLIT: the chord of the second half of a 4:1 beat, and its principal note. */
  readonly second?: Reading;
  readonly principal2?: number;
  /** false: a held beat whose cantus note is an appoggiatura, not a member of the chord. */
  readonly cfTone?: boolean;
}

/** The chord in force at the end of the beat (the second chord of a split beat). */
const lastReading = (r: BeatReading): Reading => r.second ?? r.reading;
/** The chord that note j of the beat belongs to. */
const chordAt = (r: BeatReading, j: number): Chord =>
  r.second !== undefined && j >= 2 ? r.second.chord : r.reading.chord;

/** A beat's numeral: "(V)" for a held beat, "I64+V" for a split one. */
export const beatLabel = (r: BeatReading): string =>
  r.held
    ? `(${r.reading.chord.name})`
    : r.second
      ? `${label(r.reading)}+${label(r.second)}`
      : label(r.reading);

/**
 * F.READING: every chord that holds the cantus note and at least one consonant chord tone.
 * `chromatic`: the altered chords too, when a note of the beat is outside the key or no diatonic
 * chord reads the beat (rulebook-tonal-chromatic.md C.READING).
 */
export function beatReadings(
  key: Key,
  cf: Pitch,
  notes: readonly Pitch[],
  cfPosition: "lower" | "upper",
  last: boolean,
  chromatic = false,
): BeatReading[] {
  const out = beatReadingsFrom(key, cf, notes, cfPosition, last, FLORID_VOCAB[key.mode]);
  if (chromatic && (out.length === 0 || ![cf, ...notes].every((p) => inKey(key, p))))
    out.push(...beatReadingsFrom(key, cf, notes, cfPosition, last, CHROMATIC_VOCAB[key.mode]));
  return out;
}

function beatReadingsFrom(
  key: Key,
  cf: Pitch,
  notes: readonly Pitch[],
  cfPosition: "lower" | "upper",
  last: boolean,
  vocab: readonly Chord[],
): BeatReading[] {
  const out: BeatReading[] = [];
  for (const ch of vocab) {
    const rc = roleOf(ch, key, cf);
    if (rc === null) continue;
    const tones = notes.map((p) => roleOf(ch, key, p));
    if (ch.seventh && !tones.includes("7") && rc !== "7") continue; // the triad covers it
    let principal: number | null = null;
    for (let j = 0; j < notes.length; j++) {
      if (tones[j] === null) continue;
      const iv = interval(cf, notes[j] as Pitch);
      const tritone =
        (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
      if (classify(iv) === "dissonant" && !(tritone && ch.seventh)) continue; // never essential
      principal = j;
      break;
    }
    if (principal === null) continue;
    const rp = tones[principal] as Role;
    const [rb, ru] = cfPosition === "lower" ? [rc, rp] : [rp, rc];
    if (ch.name === "N" && rb === "5") continue; // the Neapolitan: first inversion or root
    let pref = ch.pref + 0.6 * tones.filter((t) => t === null).length;
    // a chromatic note is heard as part of the harmony where a chord can hold it (Kennan p.56):
    // it is read as a non-harmonic tone only where that avoids a warning or an error
    pref += 5 * 1e2 * notes.filter((p, j) => tones[j] === null && !inKey(key, p)).length;
    if (rb === "3") pref += 0.3;
    if (rb === "5") pref += 1.0;
    if (rb === "3" && ru === "3") pref += 1.0;
    if (ch.seventh) pref += 1.0;
    if (ch.name.startsWith("vii") && rb === "R") pref += 2.0;
    if (last && tones[0] === null) continue;
    out.push({ reading: { chord: ch, bass: rb, upper: ru, pref }, principal, tones });
  }
  return out;
}

/** A two-beat harmony is "seen less frequently" (p.45): a normal reading wins a tie. */
const HELD_PREF = 50.0;

/** Is cf against p an essential interval of the chord (consonant, or V7's tritone)? */
function essential(cf: Pitch, p: Pitch, cfPosition: "lower" | "upper", ch: Chord): boolean {
  const [lo, hi] = cfPosition === "lower" ? [cf, p] : [p, cf];
  const iv = interval(lo, hi);
  const tritone =
    (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
  return classify(iv) !== "dissonant" || (tritone && !!ch.seventh);
}

/**
 * HR.TWO_BEATS (Kennan p.45 Ex.12; pp.32-33 Ex.22): beat i has no essential interval of its own
 * and takes its chord from the neighbouring beat of the same two-beat harmony, which has one.
 * The harmony begins on a strong beat. As the first beat, its cantus note may be an appoggiatura
 * that resolves by step to the next cantus note, a member of the chord; as the second, the
 * cantus note is a member of the chord. The partner is checked in heldOk.
 */
export function heldReadings(
  key: Key,
  cf: Pitch,
  i: number,
  cfs: readonly Pitch[],
  notes: readonly Pitch[],
  cfPosition: "lower" | "upper",
  strength: readonly Strength[],
): BeatReading[] {
  const n = cfs.length;
  const out: BeatReading[] = [];
  for (const ch of FLORID_VOCAB[key.mode]) {
    const tones = notes.map((p) => roleOf(ch, key, p));
    const rc = roleOf(ch, key, cf);
    if (ch.seventh && !tones.includes("7") && rc !== "7") continue;
    if (tones.every((t) => t === null)) continue; // the counterpoint touches the chord (Ex.12)
    if (rc !== null && notes.some((p, j) => tones[j] !== null && essential(cf, p, cfPosition, ch)))
      continue; // the beat has an essential interval of this chord: no hold
    const pref = ch.pref + 0.6 * tones.filter((t) => t === null).length + HELD_PREF;
    // the first beat of the harmony, the essential interval on the next
    if (isStrong(strength[i]) && i + 1 < n - 1) {
      const nextCf = cfs[i + 1] as Pitch;
      if (rc !== null || (diaStep(cf, nextCf) && roleOf(ch, key, nextCf) !== null)) {
        const [rb, ru] = cfPosition === "lower" ? [rc, null] : [null, rc];
        out.push({
          reading: { chord: ch, bass: rb ?? "R", upper: ru ?? "R", pref },
          principal: -1,
          tones,
          held: "next",
          cfTone: rc !== null,
        });
      }
    }
    // the second beat of the harmony, the essential interval on the one before
    if (i >= 1 && isStrong(strength[i - 1]) && !isStrong(strength[i]) && i < n - 1 && rc !== null)
      out.push({
        reading: { chord: ch, bass: "R", upper: "R", pref },
        principal: -1,
        tones,
        held: "prev",
      });
  }
  return out;
}

/**
 * HR.SPLIT (Kennan p.64): "occasionally the harmony may change once within the beat if
 * necessary". In 4:1 only: notes 1-2 under one chord, notes 3-4 under another; the cantus note
 * belongs to both, and each half has its own principal note.
 */
export function splitReadings(
  key: Key,
  cf: Pitch,
  notes: readonly Pitch[],
  cfPosition: "lower" | "upper",
  chromatic = false,
): BeatReading[] {
  if (notes.length !== 4) return [];
  const a = beatReadings(key, cf, notes.slice(0, 2), cfPosition, false, chromatic);
  const b = beatReadings(key, cf, notes.slice(2), cfPosition, false, chromatic);
  const out: BeatReading[] = [];
  for (const x of a)
    for (const y of b) {
      if (x.reading.chord.name === y.reading.chord.name) continue;
      out.push({
        reading: { ...x.reading, pref: x.reading.pref + y.reading.pref },
        principal: x.principal,
        tones: [...x.tones, ...y.tones],
        second: y.reading,
        principal2: 2 + y.principal,
      });
    }
  return out;
}

/** A pin names the beat's chord ("V6", or "V" in any position); "I64+V" names a split beat's two. */
export function pinMatches(pin: string, r: BeatReading | null): boolean {
  if (r === null) return false;
  const plus = pin.indexOf("+");
  if (plus >= 0)
    return (
      r.second !== undefined &&
      matchesPin(r.reading, pin.slice(0, plus)) &&
      matchesPin(r.second, pin.slice(plus + 1))
    );
  if (r.second !== undefined) return false;
  if (r.held) return parseLabel(pin)?.[0] === r.reading.chord.name;
  return matchesPin(r.reading, pin);
}

/**
 * The readings of every beat (F.READING), with the held and split readings of the harmonic
 * rhythm when `rhythm` is set; a pin that fits no reading is reported through `misfit`.
 */
function candidates(
  inp: FloridInput,
  cf: readonly Pitch[],
  prefix: boolean,
  misfit?: (i: number, pin: string) => void,
): (BeatReading | null)[][] {
  const { key, cfPosition, beats, pins, ratio } = inp;
  const chromatic = inp.chromatic ?? false;
  const n = cf.length;
  return cf.map((c, i) => {
    const notes = beats[i] as Pitch[];
    const lastBeat = i === n - 1 && !prefix;
    let rs = beatReadings(key, c, notes, cfPosition, lastBeat, chromatic);
    if (inp.rhythm && !lastBeat) {
      // a split only where it explains more notes than one chord can ("if necessary", p.64)
      const nht = (r: BeatReading) => r.tones.filter((t) => t === null).length;
      const fewest = rs.length ? Math.min(...rs.map(nht)) : 5;
      // a hold only where no chord gives the beat an essential interval
      if (!rs.length) rs = heldReadings(key, c, i, cf, notes, cfPosition, inp.strength);
      if (ratio === 4)
        rs = [
          ...rs,
          ...splitReadings(key, c, notes, cfPosition, chromatic).filter(
            (r) => nht(r) < Math.min(fewest, 2),
          ),
        ];
    }
    const pin = pins[i];
    if (pin) {
      const keep = rs.filter((r) => pinMatches(pin, r));
      if (keep.length) rs = keep;
      else misfit?.(i, pin);
    }
    return rs.length ? rs : [null];
  });
}

/**
 * A held beat needs its partner: a normal reading of the same chord, with an essential interval.
 * As the second beat over a bass on the chord's fifth (Kennan's essential 4th, Ex.22), the root
 * must have been heard in the bass: the partner is in root position.
 */
function heldOk(
  path: readonly (BeatReading | null)[],
  i: number,
  cfPosition: "lower" | "upper",
): boolean {
  const r = path[i] as BeatReading;
  const partner = r.held === "next" ? i + 1 : i - 1;
  if (partner < 0 || partner >= path.length) return false;
  const pr = path[partner] ?? null;
  if (pr === null) return true; // unknown yet (outside the search window)
  if (pr.held || pr.second !== undefined || pr.reading.chord.name !== r.reading.chord.name)
    return false;
  if (
    r.held === "prev" &&
    cfPosition === "upper" &&
    r.tones.some((t) => t === "5") &&
    pr.reading.bass !== "R"
  )
    return false;
  return true;
}

/** A harmonic unit (HR.UNITS): a chord span for the 1:1 harmony rules. */
interface Unit {
  beat: number;
  reading: Reading | null;
  lower: Pitch;
  upper: Pitch;
  strength: Strength;
  pos: number;
}

/**
 * HR.UNITS: the harmonic units of the exercise under the readings in `path`. A held beat joins
 * its partner's unit (which starts where the harmony starts); a split beat gives two units, the
 * second weak.
 */
function units(
  inp: FloridInput,
  cf: readonly Pitch[],
  path: readonly (BeatReading | null)[],
  hr: HarmonicRhythm,
): Unit[] {
  const { beats, cfPosition, strength } = inp;
  const n = cf.length;
  const out: Unit[] = [];
  const vert = (i: number, p: Pitch): [Pitch, Pitch] =>
    cfPosition === "lower" ? [cf[i] as Pitch, p] : [p, cf[i] as Pitch];
  for (let x = 0; x < n; x++) {
    const r = path[x] ?? null;
    const b = beats[x] as Pitch[];
    let pos = hr.pos[x] as number;
    if (r !== null && r.held) {
      const partner = r.held === "next" ? x + 1 : x - 1;
      const pr = partner >= 0 && partner < n ? (path[partner] ?? null) : null;
      if (
        pr !== null &&
        !pr.held &&
        pr.second === undefined &&
        pr.reading.chord.name === r.reading.chord.name
      )
        continue; // carried by the partner's unit
      const [lower, upper] = vert(x, b[0] as Pitch);
      out.push({ beat: x, reading: null, lower, upper, strength: strength[x] as Strength, pos });
      continue;
    }
    const [lower, upper] = vert(x, b[r !== null ? r.principal : 0] as Pitch);
    let st = strength[x] as Strength;
    const before = x > 0 ? (path[x - 1] ?? null) : null;
    if (
      r !== null &&
      before !== null &&
      before.held === "next" &&
      before.reading.chord.name === r.reading.chord.name &&
      r.second === undefined
    ) {
      st = strength[x - 1] as Strength; // the harmony began on the beat before
      pos = hr.pos[x - 1] as number;
    }
    out.push({ beat: x, reading: r?.reading ?? null, lower, upper, strength: st, pos });
    if (r !== null && r.second !== undefined) {
      const [l2, u2] = vert(x, b[r.principal2 as number] as Pitch);
      out.push({ beat: x, reading: r.second, lower: l2, upper: u2, strength: "w", pos: pos + 0.5 });
    }
  }
  return out;
}

/** The kind of non-harmonic tone (Kennan pp.39-43). */
export type NhtKind = "P" | "N" | "Ch" | "App" | "E";

/**
 * F.NHT: the kind of the non-harmonic tone at position k of the line, or null when it is
 * none. `seq` holds each note with whether it is a chord tone under the chosen readings.
 */
export function nhtKind(
  seq: readonly (readonly [Pitch, boolean])[],
  k: number,
  chromatic = false,
): NhtKind | null {
  const step = stepFor(chromatic);
  const leap = leapFor(chromatic);
  const x = (seq[k] as readonly [Pitch, boolean])[0];
  const [p, pCt] = seq[k - 1] ?? [null, false];
  const [q, qCt] = seq[k + 1] ?? [null, false];
  const [r, rCt] = seq[k + 2] ?? [null, false];
  if (p === null || q === null) return null;
  // passing: steps on one way from a chord tone (or a passing tone) to a chord tone (or a
  // passing tone that then reaches one): "two in succession" (Ex.7)
  if (step(p, x) && step(x, q) && dir(p, x) === dir(x, q)) {
    const before = k > 1 ? seq[k - 2] : undefined;
    const fromOk =
      pCt ||
      (before !== undefined && step(before[0], p) && dir(before[0], p) === dir(p, x) && before[1]);
    const toOk = qCt || (r !== null && rCt && step(q, r) && dir(q, r) === dir(x, q));
    if (fromOk && toOk) return "P";
  }
  // neighbour: a step away from a chord tone and back to it
  if (pCt && step(p, x) && midi(q) === midi(p)) return "N";
  // changing tones: two neighbours of one chord tone, on either side, then that tone
  if (r !== null && rCt && !qCt && step(x, r) && step(q, r) && dir(x, r) !== dir(q, r)) return "Ch";
  if (qCt && !pCt && step(p, q) && step(x, q) && dir(p, q) !== dir(x, q)) return "Ch";
  // appoggiatura (or incomplete neighbour): leapt to, then resolved by step to a chord tone
  if (!step(p, x) && midi(p) !== midi(x) && step(x, q) && qCt) return "App";
  // escape tone: a step from a chord tone, then a leap the other way to a chord tone
  if (pCt && step(p, x) && qCt && leap(x, q) && dir(p, x) !== dir(x, q)) return "E";
  return null;
}

export interface FloridInput {
  key: Key;
  /** Per cantus beat (T.METRE). */
  strength: readonly Strength[];
  cf: readonly Pitch[];
  /**
   * The counterpoint, grouped by cantus beat: `ratio` notes, one on the last beat (null: not
   * written yet). The harmony layer waits for every note.
   */
  beats: readonly (readonly (Pitch | null)[])[];
  ratio: 2 | 3 | 4;
  cfPosition: "lower" | "upper";
  fragment: boolean;
  pins: readonly (string | null)[];
  /** The first beats of an exercise, every beat full (for the solver): no closing rules. */
  prefix?: boolean;
  /** Only the line and the verticals, no harmony (for the solver, inside a beat). */
  lineOnly?: boolean;
  /** A chromatic exercise (Kennan ch.5; rulebook-tonal-chromatic.md). */
  chromatic?: boolean;
  /**
   * Kennan's harmonic rhythm (rulebook-tonal-harmonic-rhythm.md), per cantus beat: held and split
   * beats, TN.HARM.SHORT_LONG, TN.CAD.INTERIOR, the horn fifth. Absent: one chord a beat
   * (tools/tn2_reference.py p4=False).
   */
  rhythm?: HarmonicRhythm;
}

export interface FloridFinding {
  rule: string;
  severity: Severity;
  /** 1-based cantus note. */
  beat: number;
  case?: string;
  detail: string;
}

export interface FloridResult {
  findings: FloridFinding[];
  /** The reading per beat (null: no chord), or null when some beat is not filled. */
  reading: (BeatReading | null)[] | null;
}

type Perfect = "5" | "8" | null;
const perf = (iv: Interval): Perfect =>
  iv.quality !== "P"
    ? null
    : iv.simple === 5
      ? "5"
      : iv.simple === 1 || iv.simple === 8
        ? "8"
        : null;

/** Kennan's florid rules, and the reading they were judged against. */
export function analyseFlorid(inp: FloridInput, sev: SeverityOf): FloridResult {
  const practice = <X extends { rule: string; severity: Severity; beat: number; detail: string }>(
    fs: X[],
  ): X[] =>
    practiceCases(fs, sev, inp.cf.length, (b, name) => {
      const c = inp.cf[b - 1];
      const same = !!c && pitchName(c) === name;
      return inp.cfPosition === "lower" ? same : !same;
    });
  const { key, ratio, cfPosition, beats } = inp;
  const prefix = inp.prefix ?? false;
  const chromatic = inp.chromatic ?? false;
  const cf = prefix ? inp.cf.slice(0, beats.length) : inp.cf;
  const n = cf.length;
  const F: FloridFinding[] = [];
  const add = (rule: string, beat: number, detail = "", kase?: string) => {
    const s = sev(rule, kase);
    if (s) F.push({ rule, severity: s, beat, detail, ...(kase ? { case: kase } : {}) });
  };
  const C = (i: number) => cf[i] as Pitch;
  const vertical = (i: number, p: Pitch) => interval(C(i), p);
  const line: [number, number, Pitch | null][] = [];
  beats.forEach((b, i) => b.forEach((p, j) => line.push([i, j, p])));
  const filled = line.filter((x): x is [number, number, Pitch] => x[2] !== null);

  // ---- the counterpoint as a line (F.LINE) ------------------------------------------------
  for (let k = 0; k + 1 < line.length; k++) {
    const [i, , p] = line[k] as [number, number, Pitch | null];
    const [i2, , q] = line[k + 1] as [number, number, Pitch | null];
    if (p === null || q === null) continue;
    if (midi(p) === midi(q)) {
      add("TN.MEL.REPEAT", i2 + 1, pitchName(p)); // p.38; p.61 (c)
      continue;
    }
    const iv = melodic(p, q);
    const c = leapCase(p, q, chromatic);
    if (c)
      add(
        "TN.MEL.INTERVAL",
        i2 + 1,
        `${iv.quality}${iv.size} ${iv.direction > 0 ? "up" : "down"}`,
        c,
      );
    if (key.mode === "minor" && !(chromatic && chromaticSemitone(p, q))) {
      const [dg, diff] = degreeOf(key, p);
      if (dg === 5 && diff === 1 && iv.direction < 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `raised 6th ${pitchName(p)} falls`); // p.14
      if (dg === 6 && diff === 0 && iv.direction > 0)
        add("TN.MINOR.SIX_SEVEN", i + 1, `lowered 7th ${pitchName(p)} rises`);
    }
  }
  if (!chromatic) {
    for (const [i, , p] of filled) if (!inKey(key, p)) add("TN.KEY.CHROMATIC", i + 1, pitchName(p));
  } else {
    const cpv = filled.map(
      ([i, j, p]) =>
        [i * 12 + Math.floor((j * 12) / (beats[i] as unknown[]).length), i, p] as const,
    );
    const cfv = cf.flatMap((p, i) => (i < beats.length ? [[i * 12, i, p] as const] : []));
    for (const [beat, detail] of crossRelations(key, [cfv, cpv]))
      add("TN.CROSS_RELATION", beat + 1, detail); // p.55 Ex.9
  }
  // a chromatic semitone is not a leap
  const step = stepFor(chromatic);
  const leap = leapFor(chromatic);
  for (let k = 0; k + 2 < line.length; k++) {
    const [, , a] = line[k] as [number, number, Pitch | null];
    const [, , b] = line[k + 1] as [number, number, Pitch | null];
    const [i2, j2, c] = line[k + 2] as [number, number, Pitch | null];
    if (a === null || b === null || c === null) continue;
    const names = `${pitchName(a)} ${pitchName(b)} ${pitchName(c)}`;
    // step then leap one way (p.15 item 5; p.61 Ex.3a; p.64 Ex.8a)
    if (step(a, b) && leap(b, c) && dir(a, b) === dir(b, c))
      add("TN2.MEL.STEP_LEAP", i2 + 1, names, j2 === 0 ? "into-beat" : "within-beat");
    // consecutive leaps one way outline one chord; two large leaps are avoided (p.15)
    if (leap(a, b) && leap(b, c) && dir(a, b) === dir(b, c)) {
      if (Math.abs(midi(b) - midi(a)) >= 8 && Math.abs(midi(c) - midi(b)) >= 8)
        add("TN2.MEL.LEAPS", i2 + 1, "two large leaps one way");
      else if (
        ![...FLORID_VOCAB[key.mode], ...(chromatic ? CHROMATIC_VOCAB[key.mode] : [])].some((ch) =>
          [a, b, c].every((x) => roleOf(ch, key, x) !== null),
        )
      )
        add("TN2.MEL.LEAPS", i2 + 1, `${names} outline no chord`);
    }
    // after a leap of a sixth or more, turn (p.15 item 4)
    if (Math.abs(midi(b) - midi(a)) >= 8 && dir(b, c) === dir(a, b))
      add("TN2.MEL.LEAP_TURN", i2 + 1, names);
  }
  // 4:1: the third note of a group anticipates the next beat's first note (p.64 Ex.8e)
  if (ratio === 4)
    for (let i = 0; i + 1 < n; i++) {
      const b = beats[i] ?? [];
      const nb = beats[i + 1] ?? [];
      const third = b[2];
      const head = nb[0];
      if (b.length === 4 && third && head && midi(third) === midi(head))
        add("TN2.MEL.ANTICIPATED", i + 2, pitchName(head));
    }

  // ---- verticals and motion (F.VERT, F.PARALLEL) -----------------------------------------
  for (const [i, j, p] of filled) {
    const [lo, hi] = cfPosition === "lower" ? [C(i), p] : [p, C(i)];
    if (midi(lo) > midi(hi)) add("TN.CROSSING", i + 1); // p.38 direction 2
    const iv = vertical(i, p);
    if (j === 0 && iv.semis > 24) add("TN.SPACING.WIDE", i + 1, `${iv.quality}${iv.size}`);
  }
  const pair = (i: number, p: Pitch): [Pitch, Pitch] =>
    cfPosition === "lower" ? [C(i), p] : [p, C(i)];
  const kind = (x: Perfect) => (x === "5" ? "fifths" : "octaves");
  for (let i = 0; i + 1 < n; i++) {
    if (midi(C(i)) === midi(C(i + 1))) continue;
    const cur = beats[i] ?? [];
    const following = beats[i + 1] ?? [];
    const nxt = following[0];
    if (!nxt || cur.length === 0) continue;
    const b = perf(vertical(i + 1, nxt));
    cur.forEach((p, j) => {
      if (p === null) return;
      const a = perf(vertical(i, p));
      if (a && a === b && midi(p) !== midi(nxt)) {
        const m = motion(...pair(i, p), ...pair(i + 1, nxt));
        if (m === "parallel" || (m === "contrary" && j === cur.length - 1))
          add(
            "TN2.PARALLEL",
            i + 2,
            `${kind(a)} from note ${j + 1}`,
            ratio === 4 && j === 1 ? "second-of-four" : "any",
          ); // p.48, p.62, p.65 Ex.9
      }
    });
    // similar motion into a perfect interval on the beat (p.21; Ex.4d: step above, leap below)
    const last = cur[cur.length - 1];
    if (!last) continue;
    const [lo1, hi1] = pair(i, last);
    const [lo2, hi2] = pair(i + 1, nxt);
    if (b && motion(lo1, hi1, lo2, hi2) === "similar") {
      const ok =
        (b === "8" && step(hi1, hi2) && !step(lo1, lo2)) ||
        (!!inp.rhythm && hornFifth(key, lo1, hi1, lo2, hi2)); // p.32 Ex.20
      if (!ok)
        add("TN2.PERFECT.DIRECT", i + 2, `similar motion into a ${b === "5" ? "fifth" : "octave"}`);
    }
    // the diminished fifth to a perfect fifth (p.20)
    const iv1 = vertical(i, last);
    const iv2 = vertical(i + 1, nxt);
    if (iv1.simple === 5 && iv1.quality === "d" && iv2.simple === 5 && iv2.quality === "P")
      add("TN.PERFECT.DIM_TO_PERFECT", i + 2);
    // symmetrical parallels between weak parts of the beat (p.48 item 2b and n.3)
    for (let j = 1; j < Math.min(cur.length, following.length); j++) {
      const x1 = cur[j];
      const x2 = following[j];
      if (!x1 || !x2) continue;
      const a = perf(vertical(i, x1));
      const c = perf(vertical(i + 1, x2));
      if (a && a === c && midi(x1) !== midi(x2)) {
        const dissonant = [i, i + 1].some((x) => {
          const h = beats[x]?.[0];
          return h ? classify(vertical(x, h)) === "dissonant" : false;
        });
        add(
          "TN2.PARALLEL.OFFBEAT",
          i + 2,
          `${kind(a)} on note ${j + 1}`,
          dissonant ? "dissonant-beat" : "consonant",
        );
      }
    }
  }

  // ---- the harmony layer (F.READING, F.NHT, then 1:1's harmony rules) --------------------
  const have =
    filled.length === line.length &&
    (prefix ||
      (beats.length === n && beats.every((b, i) => b.length === (i === n - 1 ? 1 : ratio))));
  if (!have || n === 0 || inp.lineOnly) return { findings: practice(F), reading: null };
  const fragment = prefix || inp.fragment;
  const cands = candidates(inp, cf, prefix, (i, pin) =>
    add("TN.HARM.PIN", i + 1, `${pin} does not fit`),
  );
  const ctx: Ctx = { inp, cf, n, fragment, sev, lower: cf.slice(), upper: cf.slice() };
  const path = bestPath(ctx, cands);
  for (let i = 0; i < (prefix ? n - 1 : n); i++)
    for (const f of beatRules(ctx, path, i))
      F.push({
        rule: f.rule,
        severity: f.severity,
        beat: i + 1,
        detail: f.detail,
        ...(f.case ? { case: f.case } : {}),
      });
  return {
    findings: practice(inp.rhythm ? corroborateShortLong(F, inp.rhythm.beats) : F),
    reading: path,
  };
}

interface Ctx {
  inp: FloridInput;
  cf: readonly Pitch[];
  n: number;
  fragment: boolean;
  sev: SeverityOf;
  /** Scratch principal lines (beatRules sets the beats it reads). */
  lower: Pitch[];
  upper: Pitch[];
}

interface BeatFinding {
  rule: string;
  severity: Severity;
  detail: string;
  case?: string;
}

/** Harmony and non-harmonic-tone findings of beat i, given the readings in `path`. */
function beatRules(ctx: Ctx, path: readonly (BeatReading | null)[], i: number): BeatFinding[] {
  const { inp, cf, n, sev } = ctx;
  const { key, beats, cfPosition } = inp;
  const out: BeatFinding[] = [];
  const push = (rule: string, detail: string) => {
    const s = sev(rule);
    if (s) out.push({ rule, severity: s, detail });
  };
  const at = (x: number) => (x >= 0 && x < n ? (path[x] ?? null) : null);
  let cur = at(i);
  const prev = at(i - 1);
  const nxt = i < n - 1 ? at(i + 1) : null;
  if (cur !== null && cur.held && !heldOk(path, i, cfPosition)) cur = null;
  if (cur === null)
    push("TN2.BEAT.ESSENTIAL", "no chord holds the cantus note and a consonant counterpoint note");
  const keep = (f: BeatFinding) =>
    !RESOLVED_HERE.has(f.rule) ||
    (f.rule === "TN.VERT.DOUBLED_LT" && !f.detail.includes("leading tone of"));
  const hr = inp.rhythm;
  if (hr) {
    // the 1:1 harmony rules over harmonic units (HR.UNITS)
    const U = units(inp, cf, path, hr);
    const lastUnit = new Map<number, number>();
    U.forEach((u, k) => lastUnit.set(u.beat, k));
    const cad = new Set<number>();
    for (const b of hr.cadences) {
      if (b >= n) continue;
      const x = path[b]?.held === "next" ? b + 1 : b;
      const k = lastUnit.get(x);
      if (k !== undefined) cad.add(k);
    }
    const uctx = {
      key,
      strength: U.map((u) => u.strength),
      cf,
      cpt: [],
      cfPosition,
      fragment: ctx.fragment,
      pins: [],
      chromatic: inp.chromatic ?? false,
      rhythm: { pos: U.map((u) => u.pos), beats: hr.beats, cadences: cad },
    };
    const L = U.map((u) => u.lower);
    const H = U.map((u) => u.upper);
    U.forEach((u, k) => {
      if (u.beat !== i) return;
      const pu = k > 0 ? (U[k - 1] as Unit).reading : null;
      const nu = k + 1 < U.length ? (U[k + 1] as Unit).reading : null;
      for (const f of harmonyAt(uctx, L, H, sev, k, pu, u.reading, nu)) if (keep(f)) out.push(f);
    });
  } else {
    // the principal lines, under the readings in the path: the harmony rules of beat i read
    // only beats i-1 to i+1, so only those are set (the arrays are shared, for speed)
    oneChordABeat(ctx, path, i, prev, cur, nxt, keep, out);
  }
  if (cur === null) return out;
  const notes = beats[i] as Pitch[];
  const c = cf[i] as Pitch;
  if (cur.second !== undefined) push("TN2.HARM.SPLIT", `${beatLabel(cur)}: two chords in one beat`);
  // the leading tone is never doubled (p.24, p.37), wherever in the beat
  notes.forEach((p, j) => {
    const ch = chordAt(cur, j);
    if (
      cur.tones[j] !== null &&
      isLeadingTone(key, p) &&
      isLeadingTone(key, c) &&
      cur.cfTone !== false
    )
      push("TN.VERT.DOUBLED_LT", pitchName(p));
    else if (
      ch.target !== undefined &&
      cur.tones[j] === leadingRole(ch) &&
      roleOf(ch, key, c) === leadingRole(ch)
    )
      push("TN.VERT.DOUBLED_LT", `leading tone of ${beatLabel(cur)}`);
  });
  return [...out, ...afterLeadingTone(ctx, path, i, cur, nxt)];
}

/** The 1:1 harmony rules of beat i, one chord a beat (no harmonic-rhythm layer). */
function oneChordABeat(
  ctx: Ctx,
  path: readonly (BeatReading | null)[],
  i: number,
  prev: BeatReading | null,
  cur: BeatReading | null,
  nxt: BeatReading | null,
  keep: (f: BeatFinding) => boolean,
  out: BeatFinding[],
): void {
  const { inp, cf, n, sev } = ctx;
  const { key, beats, cfPosition } = inp;
  const { lower, upper } = ctx;
  for (let x = Math.max(0, i - 1); x < Math.min(n, i + 2); x++) {
    const r = path[x] ?? null;
    const b = beats[x] as Pitch[];
    const p = b[r !== null ? r.principal : 0] as Pitch;
    const c = cf[x] as Pitch;
    lower[x] = cfPosition === "lower" ? c : p;
    upper[x] = cfPosition === "lower" ? p : c;
  }
  const hctx = {
    key,
    strength: inp.strength,
    cf,
    cpt: [],
    cfPosition,
    fragment: ctx.fragment,
    pins: [],
    chromatic: inp.chromatic ?? false,
  };
  for (const f of harmonyAt(
    hctx,
    lower,
    upper,
    sev,
    i,
    prev?.reading ?? null,
    cur?.reading ?? null,
    nxt?.reading ?? null,
  ))
    if (keep(f)) out.push(f);
}

/** The findings of beat i after the leading tone: non-harmonic tones, resolutions, arpeggios. */
function afterLeadingTone(
  ctx: Ctx,
  path: readonly (BeatReading | null)[],
  i: number,
  cur: BeatReading,
  nxt: BeatReading | null,
): BeatFinding[] {
  const { inp, cf, n, sev } = ctx;
  const { key, beats } = inp;
  const out: BeatFinding[] = [];
  const push = (rule: string, detail: string) => {
    const s = sev(rule);
    if (s) out.push({ rule, severity: s, detail });
  };
  const chromatic = inp.chromatic ?? false;
  const notes = beats[i] as Pitch[];
  const c = cf[i] as Pitch;
  // non-harmonic tones of this beat (they need the chord tones either side)
  const seq: [Pitch, boolean][] = [];
  const mine: number[] = [];
  for (let x = Math.max(0, i - 1); x < Math.min(n, i + 2); x++) {
    const r = path[x] ?? null;
    (beats[x] as Pitch[]).forEach((p, j) => {
      if (x === i) mine.push(seq.length);
      seq.push([p, r !== null && r.tones[j] !== null]);
    });
  }
  for (const k of mine) {
    const [p, ct] = seq[k] as [Pitch, boolean];
    if (ct) continue;
    if (nhtKind(seq, k, chromatic) === null)
      push(
        "TN2.NHT.UNRESOLVED",
        `${pitchName(p)} is not a chord tone and does not resolve by step`,
      );
    else if (chromatic && !inKey(key, p) && k + 1 < seq.length) {
      const q = (seq[k + 1] as [Pitch, boolean])[0];
      const iv = interval(p, q);
      // spelled by where it goes: raised going up, lowered going down (p.55 Ex.7-8)
      if (!(iv.size === 2 && iv.quality === "m"))
        push(
          "TN.CHROM.SPELLING",
          `${pitchName(p)} moves to ${pitchName(q)}: spell it as the note it leads to`,
        );
    }
  }
  // the leading tone and the seventh: the last active tone of the beat resolves (pp.13-14, p.21)
  if (nxt !== null) {
    const tonic = TONIC[key.mode];
    const lastR = lastReading(cur);
    const last = lastR.chord;
    for (const voice of ["cf", "cp"] as const) {
      let p: Pitch, q: Pitch, role: Role | null;
      if (voice === "cf") {
        p = c;
        q = cf[i + 1] as Pitch;
        role = roleOf(last, key, c);
      } else {
        const j = notes.length - 1;
        p = notes[j] as Pitch;
        q = (beats[i + 1] as Pitch[])[0] as Pitch;
        role = cur.tones[j] ?? null;
      }
      if (role === null) continue;
      const rise = midi(q) - midi(p);
      if (
        DOMINANTS.has(last.name) &&
        [tonic, "vi", "VI"].includes(nxt.reading.chord.name) &&
        isLeadingTone(key, p) &&
        !(isTonic(key, q) && rise > 0 && rise <= 2)
      )
        push("TN.LT.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      if (last.seventh && role === "7") {
        const iv = melodic(p, q);
        if (!(iv.direction < 0 && iv.size === 2))
          push("TN.SEVENTH.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      }
    }
    if (last.target !== undefined) {
      const j = notes.length - 1;
      const moves: [Pitch, Pitch][] = [[c, cf[i + 1] as Pitch]];
      if (cur.tones[j] !== null && cur.tones[j] !== undefined)
        moves.push([notes[j] as Pitch, (beats[i + 1] as Pitch[])[0] as Pitch]);
      for (const f of appliedRules(key, lastR, nxt.reading, moves))
        if (f.rule === "TN.CHROM.RESOLUTION") push(f.rule, f.detail);
    }
  }
  // too many beats of chord tones alone (p.46; p.64)
  const plain = (x: number) => {
    const r = path[x] ?? null;
    return r !== null && r.tones.every((t) => t !== null) && (beats[x] as Pitch[]).length > 1;
  };
  if (i >= 2 && plain(i - 2) && plain(i - 1) && plain(i) && !(i >= 3 && plain(i - 3)))
    push("TN2.LINE.ARPEGGIO", "three beats of chord tones alone");
  return out;
}

const WEIGHT: Readonly<Record<Severity, number>> = {
  error: 1e6,
  warning: 1e4,
  suggestion: 1e2,
  info: 1,
};

/** Viterbi over pairs of beat readings, as tools/tn2_reference.py best_path does. */
function bestPath(
  ctx: Ctx,
  cands: readonly (readonly (BeatReading | null)[])[],
): (BeatReading | null)[] {
  const n = cands.length;
  const score = (window: Map<number, BeatReading | null>, i: number) => {
    const path: (BeatReading | null)[] = Array.from({ length: n }, () => null);
    for (const [x, r] of window) path[x] = r;
    const cur = path[i] ?? null;
    const badHold = cur !== null && !!cur.held && !heldOk(path, i, ctx.inp.cfPosition);
    return beatRules(ctx, path, i).reduce(
      (s, f) => s + WEIGHT[f.severity],
      badHold ? WEIGHT.error : 0,
    );
  };
  type State = {
    a: BeatReading | null;
    b: BeatReading | null;
    cost: number;
    path: (BeatReading | null)[];
  };
  let states = new Map<string, State>();
  (cands[0] ?? []).forEach((c, k) => {
    const key = `x,${k}`;
    if (!states.has(key))
      states.set(key, {
        a: null,
        b: c,
        cost: c ? c.reading.pref + transPref(null, c.reading) : 0,
        path: [c],
      });
  });
  for (let i = 1; i <= n; i++) {
    const next = new Map<string, State>();
    const bIndex = new Map<BeatReading | null, number>();
    (cands[i - 1] ?? []).forEach((c, k) => bIndex.set(c, k));
    for (const s of states.values()) {
      const row: readonly (BeatReading | null)[] = i < n ? (cands[i] ?? []) : [null];
      row.forEach((c, k) => {
        const window = new Map<number, BeatReading | null>();
        window.set(i - 1, s.b);
        if (i - 2 >= 0) window.set(i - 2, s.a);
        if (i < n) window.set(i, c);
        if (i - 3 >= 0) window.set(i - 3, s.path[i - 3] ?? null);
        let total = s.cost + score(window, i - 1);
        if (c !== null) total += c.reading.pref + transPref(s.b?.reading ?? null, c.reading);
        const key = `${bIndex.get(s.b) ?? "x"},${i < n ? k : "end"}`;
        const old = next.get(key);
        if (!old || total < old.cost - 1e-9)
          next.set(key, { a: s.b, b: c, cost: total, path: i < n ? [...s.path, c] : s.path });
      });
    }
    states = next;
  }
  let best: State | null = null;
  for (const s of states.values()) if (!best || s.cost < best.cost) best = s;
  return best ? best.path : [];
}

/**
 * The numerals of a florid reading ("?" where a beat has no chord, or a held beat lacks its
 * partner). `cfPosition` is needed only to judge held beats.
 */
export const floridNumerals = (
  reading: readonly (BeatReading | null)[],
  cfPosition: "lower" | "upper" = "lower",
): string[] =>
  reading.map((r, i) =>
    r === null || (r.held && !heldOk(reading, i, cfPosition)) ? "?" : beatLabel(r),
  );

/** Kennan's florid rules by id, with the cases a profile must give a severity. */
export const FLORID_RULES: Readonly<Record<string, readonly string[] | null>> = {
  "TN2.NHT.UNRESOLVED": null,
  "TN2.BEAT.ESSENTIAL": null,
  "TN2.PARALLEL": ["any", "second-of-four"],
  "TN2.PARALLEL.OFFBEAT": ["consonant", "dissonant-beat"],
  "TN2.PERFECT.DIRECT": null,
  "TN2.MEL.STEP_LEAP": ["into-beat", "within-beat"],
  "TN2.MEL.LEAPS": null,
  "TN2.MEL.LEAP_TURN": null,
  "TN2.MEL.ANTICIPATED": null,
  "TN2.LINE.ARPEGGIO": null,
  "TN2.HARM.SPLIT": null,
  "TN.SPACING.WIDE": null,
};

type Default = Severity | Readonly<Record<string, Severity>>;

/** The severities of docs/rulebook-tonal-florid.md (and tools/tn2_reference.py). */
export const FLORID_SEVERITIES: Readonly<Record<string, Default>> = {
  "TN2.NHT.UNRESOLVED": "error",
  "TN2.BEAT.ESSENTIAL": "error",
  "TN2.PARALLEL": { any: "error", "second-of-four": "warning" },
  "TN2.PARALLEL.OFFBEAT": { consonant: "suggestion", "dissonant-beat": "warning" },
  "TN2.PERFECT.DIRECT": "error",
  "TN2.MEL.STEP_LEAP": { "into-beat": "warning", "within-beat": "suggestion" },
  "TN2.MEL.LEAPS": "warning",
  "TN2.MEL.LEAP_TURN": "suggestion",
  "TN2.MEL.ANTICIPATED": "warning",
  "TN2.LINE.ARPEGGIO": "suggestion",
  "TN2.HARM.SPLIT": "suggestion",
  "TN.SPACING.WIDE": "warning",
  // carried over from 1:1 (rulebook-tonal.md §3)
  "TN.VERT.DOUBLED_LT": "error",
  "TN.VERT.DOUBLED_THIRD": "suggestion",
  "TN.CROSSING": "error",
  "TN.PERFECT.DIM_TO_PERFECT": "error",
  "TN.HARM.SIX_FOUR": "error",
  "TN.HARM.SIX_FOUR_LEAP": "error",
  "TN.HARM.SIX_FOUR_DEGREE": "error",
  "TN.HARM.MEDIANT_SIX": "error",
  "TN.HARM.RETROGRESSION": "error",
  "TN.HARM.HELD": { "same-bass": "warning", "bass-moves": "suggestion" },
  "TN.HARM.SHORT_LONG": "suggestion",
  "TN.CAD.INTERIOR": "warning",
  "TN.HARM.PIN": "error",
  "TN.LT.RESOLUTION": "error",
  "TN.SEVENTH.RESOLUTION": "error",
  "TN.OPEN.TONIC": "warning",
  "TN.CAD.FINAL": "error",
  "TN.CAD.DOMINANT": "error",
  "TN.CAD.APPROACH": "error",
  "TN.MEL.REPEAT": "error",
  "TN.MEL.INTERVAL": { forbidden: "error", awkward: "warning" },
  "TN.MINOR.SIX_SEVEN": "warning",
  "TN.KEY.CHROMATIC": "error",
  // chromatic exercises (rulebook-tonal-chromatic.md §3)
  "TN.CHROM.SPELLING": "error",
  "TN.CHROM.UNEXPLAINED": "error",
  "TN.CHROM.RESOLUTION": "error",
  "TN.CHROM.TARGET": "warning",
  "TN.CROSS_RELATION": "error",
};

/** The default severities as a SeverityOf. */
export const floridDefaults: SeverityOf = (rule, kase) => {
  const d = FLORID_SEVERITIES[rule];
  if (d === undefined) return null;
  if (typeof d === "string") return d;
  return kase !== undefined ? (d[kase] ?? null) : null;
};

/**
 * For the solver: the least weight of the findings on beats 0..n-2 of a prefix of full beats,
 * over every reading of the beats (no preference costs). The last beat's own findings wait for
 * the next beat; every earlier finding depends only on readings inside the prefix, so when even
 * the least weight reaches an avoided severity, no completion of the line can avoid it.
 */
export function floridPrefixCost(inp: FloridInput, sev: SeverityOf): number {
  const n = inp.beats.length;
  if (n < 2) return 0;
  const cf = inp.cf.slice(0, n);
  const cands = candidates(inp, cf, true);
  const ctx: Ctx = {
    inp,
    cf,
    n,
    fragment: true,
    sev,
    lower: cf.slice(),
    upper: cf.slice(),
  };
  type State = {
    a: BeatReading | null;
    b: BeatReading | null;
    cost: number;
    path: (BeatReading | null)[];
  };
  let states = new Map<string, State>();
  (cands[0] ?? []).forEach((c, k) => states.set(`x,${k}`, { a: null, b: c, cost: 0, path: [c] }));
  // after choosing beat i, score beat i-1 (it needs i-2..i); the last beat is never scored
  for (let i = 1; i < n; i++) {
    const next = new Map<string, State>();
    const bIndex = new Map<BeatReading | null, number>();
    (cands[i - 1] ?? []).forEach((c, k) => bIndex.set(c, k));
    for (const s of states.values())
      (cands[i] ?? []).forEach((c, k) => {
        const path: (BeatReading | null)[] = Array.from({ length: n }, () => null);
        path[i - 1] = s.b;
        if (i >= 2) path[i - 2] = s.a;
        path[i] = c;
        if (i >= 3) path[i - 3] = s.path[i - 3] ?? null;
        // a short-long pattern may yet be corroborated by the next bar
        const cost =
          s.cost +
          beatRules(ctx, path, i - 1).reduce(
            (t, f) => (f.rule === "TN.HARM.SHORT_LONG" ? t : t + WEIGHT[f.severity]),
            0,
          );
        const key = `${bIndex.get(s.b) ?? "x"},${k}`;
        const old = next.get(key);
        if (!old || cost < old.cost) next.set(key, { a: s.b, b: c, cost, path: [...s.path, c] });
      });
    states = next;
  }
  let best = Infinity;
  for (const s of states.values()) best = Math.min(best, s.cost);
  return best;
}
