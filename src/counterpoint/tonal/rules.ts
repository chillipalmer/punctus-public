/**
 * Kennan's note-against-note rules (rulebook-tonal.md §3), on plain pitch lists. Mirrors
 * tools/tn_reference.py; the shared first-species rules run separately (score.ts) through the
 * ordinary rule table with the profile's settings (§3.6).
 *
 * Severities come from the profile, through `sev`, so every rule is a named setting a student
 * may later switch off; the best reading is searched with the same severities, so a rule that is
 * off does not steer the harmony either.
 */
import { classify, interval, melodic, motion } from "../../music/intervals";
import { HELD_SIDE, practiceCases } from "./practice";
import {
  midi,
  pitch,
  pitchName,
  stepIndex,
  type Alter,
  type Pitch,
  type Step,
} from "../../music/pitch";

const STEPS = ["C", "D", "E", "F", "G", "A", "B"] as const;
import type { Severity } from "../types";
import {
  bestReading,
  leadingRole,
  VOCAB,
  type Chord,
  isRootPosition,
  isSixFour,
  label,
  matchesPin,
  readings,
  roleOf,
  sameHarmony,
  TONIC,
  type HarmonyFinding,
  type Reading,
} from "./harmony";
import { degreeOf, inKey, isLeadingTone, isTonic, type Key } from "./key";

/** Per note: "S" a bar's downbeat, "s" the third beat of a quadruple bar, "w" weak (T.METRE). */
export type Strength = "S" | "s" | "w";
export const isStrong = (x: Strength | undefined): boolean => x === "S" || x === "s";

/** The severity of a rule (and case) under the profile; null when the rule is switched off. */
export type SeverityOf = (rule: string, kase?: string) => Severity | null;

export interface TonalInput {
  key: Key;
  strength: readonly Strength[];
  cf: readonly (Pitch | null)[];
  cpt: readonly (Pitch | null)[];
  cfPosition: "lower" | "upper";
  fragment: boolean;
  /** The student's pinned numerals, per beat. */
  pins: readonly (string | null)[];
  /** A chromatic exercise (Kennan ch.5; rulebook-tonal-chromatic.md). */
  chromatic?: boolean;
  /** false: the line and vertical rules only, no harmony layer (modulation.ts reads the keys). */
  harmony?: boolean;
  /**
   * Kennan's harmonic rhythm (rulebook-tonal-harmonic-rhythm.md): bar positions and interior
   * phrase ends. Absent: those rules are not applied (tn_reference.py p4=False).
   */
  rhythm?: HarmonicRhythm;
}

/** The harmonic-rhythm setting of an analysis (rulebook-tonal-harmonic-rhythm.md). */
export interface HarmonicRhythm {
  /** Per note (or harmonic unit): its beat within the bar, from 0. */
  readonly pos: readonly number[];
  /** Beats per bar. */
  readonly beats: number;
  /** 0-based notes (or units) that end an interior phrase (TN.CAD.INTERIOR). */
  readonly cadences: ReadonlySet<number>;
}

/**
 * Per note, its beat within the bar from 0, from the onsets in bars (an anacrusis counts back
 * from the bar line), for HarmonicRhythm.pos.
 */
export const barPositions = (
  onsets: readonly { n: number; d: number }[],
  beats: number,
): number[] =>
  onsets.map((o) => {
    const f = o.n / o.d - Math.floor(o.n / o.d);
    return Math.round(f * beats);
  });

/**
 * HarmonicRhythm from a fixture's bars (tools/tn_reference.py bar_positions): `shape` holds the
 * notes per bar, an incomplete first bar is an anacrusis; `phrases` are 1-based.
 */
export function rhythmFromBars(
  metre: string,
  shape: readonly number[],
  phrases: readonly number[] = [],
): HarmonicRhythm {
  const beats = metre === "C" ? 4 : Number(metre.split("/")[0]);
  const pos: number[] = [];
  shape.forEach((count, b) => {
    const offset = b === 0 && count < beats ? beats - count : 0;
    for (let k = 0; k < count; k++) pos.push(k + offset);
  });
  return { pos, beats, cadences: new Set(phrases.map((b) => b - 1)) };
}

/**
 * The cadence that prev-cur makes at the end of an interior phrase, or null (Kennan pp.28-29):
 * authentic (V or V7 in root position, then the tonic in root position), deceptive (V then vi),
 * or half (ending on V in root position).
 */
export function cadenceKind(
  key: Key,
  prev: Reading | null,
  cur: Reading | null,
): "authentic" | "deceptive" | "half" | null {
  if (cur === null) return null;
  const vBefore = prev !== null && prev.chord.name === "V" && isRootPosition(prev);
  if (vBefore && cur.chord.name === TONIC[key.mode] && isRootPosition(cur)) return "authentic";
  if (vBefore && ["vi", "VI"].includes(cur.chord.name) && cur.chord.target === undefined)
    return "deceptive";
  if (cur.chord.name === "V" && isRootPosition(cur) && !cur.chord.seventh) return "half";
  return null;
}

/**
 * Kennan p.32 Ex.20, the horn fifth: the upper voice falls by step from the third scale degree
 * to the second while the lower falls a fourth (or rises a fifth) from the tonic to the dominant,
 * a third (or tenth) moving to a fifth.
 */
export function hornFifth(key: Key, lo1: Pitch, hi1: Pitch, lo2: Pitch, hi2: Pitch): boolean {
  const [d5, a5] = degreeOf(key, lo2);
  const fall = midi(lo1) - midi(lo2);
  return (
    degreeOf(key, hi1)[0] === 2 &&
    degreeOf(key, hi2)[0] === 1 &&
    midi(hi2) < midi(hi1) &&
    interval(hi1, hi2).size === 2 &&
    isTonic(key, lo1) &&
    d5 === 4 &&
    a5 === 0 &&
    (fall === 5 || fall === -7) &&
    interval(lo2, hi2).simple === 5 &&
    interval(lo1, hi1).simple === 3
  );
}

/**
 * Kennan p.28: the short-long pattern "can be made to sound quite acceptable by being
 * corroborated through repetition". A TN.HARM.SHORT_LONG with another in the bar before or after
 * is dropped, with that one.
 */
export function corroborateShortLong<X extends { rule: string; beat: number }>(
  F: X[],
  beats: number,
): X[] {
  const at = new Set(F.filter((f) => f.rule === "TN.HARM.SHORT_LONG").map((f) => f.beat));
  return F.filter(
    (f) => f.rule !== "TN.HARM.SHORT_LONG" || !(at.has(f.beat - beats) || at.has(f.beat + beats)),
  );
}

export interface TonalFinding {
  rule: string;
  severity: Severity;
  /** 1-based note index (beat). */
  beat: number;
  case?: string;
  detail: string;
}

export interface TonalResult {
  findings: TonalFinding[];
  /** The reading per beat, or null where the beat has no reading (or is not filled). */
  reading: (Reading | null)[] | null;
}

const D_DOWN = new Set(["d"]);

/** TN.MEL.INTERVAL (Kennan pp.14-15; Gauldin 18c p.42): the case, or null when allowed. */
export function leapCase(p: Pitch, q: Pitch, chromatic = false): "forbidden" | "awkward" | null {
  const iv = melodic(p, q);
  const s = iv.simple;
  const qual = iv.quality;
  if (chromatic && iv.size === 1 && qual === "A") return null; // C to C♯ (p.55 Ex.7, Ex.9a)
  if (iv.size > 8) return "forbidden";
  if (qual === "A" || qual === "AA") return "forbidden";
  if ((s === 5 || s === 7) && D_DOWN.has(qual)) return iv.direction < 0 ? null : "awkward";
  if (s === 7) return "awkward";
  if (qual === "d" || qual === "dd") return "awkward";
  return null;
}

/** Harmony findings of beat i, given the readings either side (rulebook-tonal.md §3.3-3.4). */
export function harmonyAt(
  inp: TonalInput,
  lower: readonly Pitch[],
  upper: readonly Pitch[],
  sev: SeverityOf,
  i: number,
  prev: Reading | null,
  cur: Reading | null,
  nxt: Reading | null,
): HarmonyFinding[] {
  const out: HarmonyFinding[] = [];
  const { key, strength } = inp;
  const n = lower.length;
  const push = (rule: string, detail: string, kase?: string) => {
    const s = sev(rule, kase);
    if (s) out.push({ rule, severity: s, detail, ...(kase ? { case: kase } : {}) });
  };
  const hr = inp.rhythm;
  if (cur === null) {
    if (hr && hr.cadences.has(i) && i < n - 1) push("TN.CAD.INTERIOR", "?");
    // a beat no chord explains cannot open or close the exercise (Q79)
    if (!inp.fragment) {
      if (i === 0) push("TN.OPEN.TONIC", "?");
      if (i === n - 1) push("TN.CAD.FINAL", "?");
      if (i === n - 2) push("TN.CAD.DOMINANT", "?");
      if (i === n - 3 && n >= 3) push("TN.CAD.APPROACH", "?");
    }
    return out;
  }
  const tonic = TONIC[key.mode];
  const m = (j: number) => midi(lower[j] as Pitch);
  const bassStep = (a: number, b: number) =>
    interval(lower[a] as Pitch, lower[b] as Pitch).size === 2;
  const bassDir = (a: number, b: number) => Math.sign(m(b) - m(a));
  const passingBass = () =>
    i > 0 &&
    i < n - 1 &&
    bassStep(i - 1, i) &&
    bassStep(i, i + 1) &&
    bassDir(i - 1, i) === bassDir(i, i + 1);

  // TN.HARM.SIX_FOUR, SIX_FOUR_LEAP, SIX_FOUR_DEGREE (Kennan pp.25-27, Ex.3c)
  if (isSixFour(cur)) {
    if (["ii", "ii°", "iii", "III", "vi", "VI"].includes(cur.chord.name))
      push("TN.HARM.SIX_FOUR_DEGREE", label(cur));
    const cadential =
      cur.chord.name === tonic &&
      // in triple metre the cadential 6/4 may fall on beat 2 (p.28)
      (isStrong(strength[i]) || (hr?.beats === 3 && hr.pos[i] === 1)) &&
      nxt !== null &&
      nxt.chord.name === "V" &&
      isRootPosition(nxt);
    const repetition = sameHarmony(prev, cur) || sameHarmony(cur, nxt);
    const embellishing = i > 0 && i < n - 1 && m(i - 1) === m(i) && m(i) === m(i + 1);
    // an octave leap keeps the same bass note (Q78)
    const samePc = (a: number, b: number) => (m(a) - m(b)) % 12 === 0;
    if (!(cadential || repetition || passingBass() || embellishing)) {
      // Bach practice allows a bass held on one side (practice.ts); the detail says so
      const held = (i > 0 && samePc(i - 1, i)) || (i < n - 1 && samePc(i, i + 1));
      push("TN.HARM.SIX_FOUR", label(cur) + (held ? HELD_SIDE : ""));
    }
    if (i > 0 && prev !== null && !bassStep(i - 1, i) && !samePc(i - 1, i)) {
      const ok = sameHarmony(prev, cur) || (cadential && ["ii", "ii°"].includes(prev.chord.name));
      if (!ok) push("TN.HARM.SIX_FOUR_LEAP", "approached by leap");
    }
    if (i < n - 1 && nxt !== null && !bassStep(i, i + 1) && !samePc(i, i + 1))
      if (!sameHarmony(cur, nxt)) push("TN.HARM.SIX_FOUR_LEAP", "left by leap");
  }
  // TN.HARM.MEDIANT_SIX: iii6 and vi6 only as passing chords over a stepwise bass (p.25 Ex.11c)
  if (["iii", "vi", "III", "VI"].includes(cur.chord.name) && cur.bass === "3" && !passingBass())
    push("TN.HARM.MEDIANT_SIX", label(cur));
  // TN.HARM.RETROGRESSION: V-IV and ii-I, both in root position (p.25 Ex.11a-b)
  if (prev !== null && isRootPosition(prev) && isRootPosition(cur)) {
    const pair = `${prev.chord.name}-${cur.chord.name}`;
    if (["V-IV", "V-iv", "ii-I", "ii°-i", "ii-i"].includes(pair))
      push("TN.HARM.RETROGRESSION", `${label(prev)}-${label(cur)}`);
  }
  // TN.HARM.HELD: one harmony from a weak beat into a strong beat (p.27 Ex.15; p.37 Ex.3d)
  if (
    prev !== null &&
    isStrong(strength[i]) &&
    !isStrong(strength[i - 1]) &&
    sameHarmony(prev, cur) &&
    i !== n - 1
  ) {
    if (m(i - 1) === m(i))
      push("TN.HARM.HELD", `${label(prev)}-${label(cur)}, same bass`, "same-bass");
    else push("TN.HARM.HELD", `${label(prev)}-${label(cur)}`, "bass-moves");
  }
  // TN.HARM.SHORT_LONG: in triple metre, a harmony that enters on beat 2 and holds through beat 3
  // (p.28: "generally avoided because of the unnatural agogic accent it tends to give the second
  // beat"); reported on beat 2. Corroboration by repetition: corroborateShortLong.
  if (
    hr &&
    hr.beats === 3 &&
    prev !== null &&
    nxt !== null &&
    i + 1 < n &&
    hr.pos[i] === 1 &&
    hr.pos[i + 1] === 2 &&
    hr.pos[i - 1] === 0 &&
    sameHarmony(cur, nxt) &&
    !sameHarmony(prev, cur)
  )
    push("TN.HARM.SHORT_LONG", `${label(cur)} on beats 2-3`);
  // TN.CAD.INTERIOR: a phrase that ends inside the exercise ends on a cadence (pp.28-29, Ex.16-17)
  if (hr && hr.cadences.has(i) && i < n - 1 && cadenceKind(key, prev, cur) === null)
    push(
      "TN.CAD.INTERIOR",
      `${prev ? label(prev) : "?"}-${label(cur)}: not V-I, V-vi or a half cadence on V`,
    );
  // TN.LT.RESOLUTION: the leading tone of a dominant harmony rises to the tonic (p.37 Ex.3c)
  if (
    nxt !== null &&
    (cur.chord.name === "V" || cur.chord.name === "vii°") &&
    [tonic, "vi", "VI"].includes(nxt.chord.name)
  ) {
    for (const line of [lower, upper]) {
      const p = line[i] as Pitch;
      const q = line[i + 1] as Pitch;
      const rise = midi(q) - midi(p);
      if (isLeadingTone(key, p) && !(isTonic(key, q) && (rise === 1 || rise === 2))) {
        // a descending scale 1-7-6 (Kennan p.14, Ex.14a)
        const before = line[i - 1];
        const scaleDown =
          i > 0 &&
          before !== undefined &&
          isTonic(key, before) &&
          midi(before) - midi(p) > 0 &&
          midi(before) - midi(p) <= 2 &&
          midi(p) - midi(q) > 0 &&
          midi(p) - midi(q) <= 2;
        if (!scaleDown) push("TN.LT.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      }
    }
  }
  // TN.SEVENTH.RESOLUTION: the seventh of V7 falls by step (p.21 Ex.3d; p.31)
  if (cur.chord.seventh && nxt !== null && i < n - 1) {
    for (const line of [lower, upper]) {
      const p = line[i] as Pitch;
      const q = line[i + 1] as Pitch;
      if (roleOf(cur.chord, key, p) === "7") {
        const iv = melodic(p, q);
        if (!(iv.direction < 0 && iv.size === 2))
          push("TN.SEVENTH.RESOLUTION", `${pitchName(p)} to ${pitchName(q)}`);
      }
    }
  }
  // applied chords (rulebook-tonal-chromatic.md C.APPLIED; Kennan pp.52, 56-58)
  if (cur.chord.target !== undefined) {
    for (const f of appliedRules(key, cur, nxt, [
      [lower[i] as Pitch, i < n - 1 ? (lower[i + 1] as Pitch) : null],
      [upper[i] as Pitch, i < n - 1 ? (upper[i + 1] as Pitch) : null],
    ]))
      push(f.rule, f.detail);
    const lt = leadingRole(cur.chord);
    if (
      roleOf(cur.chord, key, lower[i] as Pitch) === lt &&
      roleOf(cur.chord, key, upper[i] as Pitch) === lt
    )
      push("TN.VERT.DOUBLED_LT", `leading tone of ${label(cur)}`);
  }
  // TN.VERT.DOUBLED_THIRD (p.24 Ex.9-10)
  if (cur.bass === "3" && cur.upper === "3" && !isLeadingTone(key, lower[i] as Pitch)) {
    const contrarySteps =
      i > 0 &&
      i < n - 1 &&
      !isStrong(strength[i]) &&
      [lower, upper].every(
        (line) =>
          interval(line[i - 1] as Pitch, line[i] as Pitch).size === 2 &&
          interval(line[i] as Pitch, line[i + 1] as Pitch).size === 2,
      ) &&
      motion(lower[i - 1] as Pitch, upper[i - 1] as Pitch, lower[i] as Pitch, upper[i] as Pitch) ===
        "contrary";
    if (!contrarySteps) push("TN.VERT.DOUBLED_THIRD", label(cur));
  }
  if (inp.fragment) return out;
  // TN.OPEN.TONIC (Gauldin 18c p.43; Kennan p.13)
  if (i === 0) {
    let ok = cur.chord.name === tonic && (cur.bass === "R" || cur.bass === "3");
    if (!isStrong(strength[0]))
      ok ||= cur.chord.name === "V" && (cur.bass === "R" || cur.bass === "3");
    if (!ok) push("TN.OPEN.TONIC", label(cur));
  }
  // TN.CAD.* (p.28): ... (I6/4) V I, the dominant in root position
  if (i === n - 1 && !(cur.chord.name === tonic && isRootPosition(cur)))
    push("TN.CAD.FINAL", label(cur));
  if (i === n - 2 && !(cur.chord.name === "V" && isRootPosition(cur)))
    push("TN.CAD.DOMINANT", label(cur));
  if (i === n - 3 && n >= 3) {
    const pre: ReadonlySet<string> =
      key.mode === "major"
        ? new Set(["I", "I6", "vi", "IV", "ii", "ii6"])
        : new Set(["i", "i6", "VI", "iv", "ii°", "ii°6", "ii", "ii6"]);
    if (
      inp.chromatic &&
      (cur.chord.target === "V" ||
        cur.chord.name === "N" ||
        (cur.chord.name === "V" && nxt !== null && nxt.chord.name === "V"))
    ) {
      // V/V, vii°7/V, N6, or V held over two beats (Ex.15a)
    } else if (isSixFour(cur) && cur.chord.name === tonic) {
      const before = new Set([...pre].filter((x) => !["IV", "iv", "vi", "VI"].includes(x)));
      const chromOk =
        !!inp.chromatic && prev !== null && (prev.chord.name === "N" || prev.chord.target === "V");
      if (prev !== null && !before.has(label(prev)) && !chromOk)
        push("TN.CAD.APPROACH", `${label(prev)} before the cadential 6/4`);
    } else if (!pre.has(label(cur))) push("TN.CAD.APPROACH", label(cur));
  }
  return out;
}

/**
 * C.APPLIED: an applied chord goes to its target, and its leading tone rises a semitone when the
 * harmony changes. `moves`: [note on this beat, next note] per voice. Severities come later.
 */
export function appliedRules(
  key: Key,
  cur: Reading,
  nxt: Reading | null,
  moves: readonly (readonly [Pitch | null, Pitch | null])[],
): { rule: string; detail: string }[] {
  const out: { rule: string; detail: string }[] = [];
  // resolved later, when the harmony changes (Ex.15b V6/iii V7/iii)
  if (nxt === null || nxt.chord.name === cur.chord.name) return out;
  const toTarget =
    nxt.chord.name === cur.chord.target ||
    nxt.chord.target === cur.chord.target ||
    (cur.chord.target === "V" && isSixFour(nxt) && nxt.chord.name === TONIC[key.mode]);
  if (!toTarget) out.push({ rule: "TN.CHROM.TARGET", detail: `${label(cur)} to ${label(nxt)}` });
  // V/V to vii°7/V: the same function, resolved later
  if (nxt.chord.target !== undefined && nxt.chord.target === cur.chord.target) return out;
  const lt = leadingRole(cur.chord);
  for (const [p, q] of moves) {
    if (p === null || q === null || roleOf(cur.chord, key, p) !== lt) continue;
    const iv = melodic(p, q);
    if (!(iv.direction > 0 && iv.simple === 2 && iv.quality === "m"))
      out.push({ rule: "TN.CHROM.RESOLUTION", detail: `${pitchName(p)} to ${pitchName(q)}` });
  }
  return out;
}

/** C to C♯: the same letter, a semitone apart (an augmented unison). */
export const chromaticSemitone = (p: Pitch, q: Pitch): boolean =>
  p.step === q.step && Math.abs(midi(p) - midi(q)) === 1;

/**
 * C.CROSS (Kennan p.55 Ex.9, p.56 Ex.10): a note's chromatic alteration in another voice.
 * `voices`: per voice, time-ordered [onset, beat, pitch]. Returns [beat, detail], one per beat.
 */
export function crossRelations(
  key: Key,
  voices: readonly (readonly (readonly [number, number, Pitch])[])[],
): [number, string][] {
  const out: [number, string][] = [];
  const pc = (p: Pitch) => ((midi(p) % 12) + 12) % 12;
  voices.forEach((B, vb) =>
    B.forEach(([tb, ib, b], kb) => {
      const prevB = kb > 0 ? (B[kb - 1] as readonly [number, number, Pitch])[2] : null;
      voices.forEach((A, va) => {
        if (va === vb) return;
        for (const [ta, ia, a] of A) {
          if (ta >= tb || ia < ib - 1 || a.step !== b.step || pc(a) === pc(b)) continue;
          // ascending and descending melodic minor (Ex.10)
          if (key.mode === "minor" && inKey(key, a) && inKey(key, b)) continue;
          // the voice that has just had the tone alters it (Ex.9a, e)
          if (prevB !== null && pc(prevB) === pc(a)) continue;
          // the other voice made the change itself first
          if (A.some(([tx, , x]) => ta < tx && tx <= tb && pc(x) === pc(b))) continue;
          out.push([ib, `${pitchName(a)} / ${pitchName(b)}`]);
        }
      });
    }),
  );
  const seen = new Set<number>();
  return out.filter(([ib]) => (seen.has(ib) ? false : (seen.add(ib), true)));
}

/** The enharmonic spellings of p a letter away (C♯ → D♭), for TN.CHROM.SPELLING. */
export function respellings(p: Pitch): Pitch[] {
  const out: Pitch[] = [];
  for (const d of [-1, 1]) {
    const k = stepIndex(p.step) + d;
    const octave = p.octave + Math.floor(k / 7);
    const step = STEPS[((k % 7) + 7) % 7] as Step;
    const alter = midi(p) - midi(pitch(step, 0, octave));
    if (alter >= -2 && alter <= 2) out.push(pitch(step, alter as Alter, octave));
  }
  return out;
}

/** A raw finding before its severity: the profile decides that (and whether it is off). */
export interface RawTonal {
  rule: string;
  beat: number;
  detail?: string;
  case?: string;
}

/**
 * The findings of beat i (0-based) that depend on its vertical and the key, not on the reading
 * (tn_reference.vertical_findings): the modulating exercises judge them in each beat's key.
 */
export function verticalFindings(
  key: Key,
  i: number,
  lower: readonly (Pitch | null)[],
  upper: readonly (Pitch | null)[],
  have: readonly boolean[],
  strength: readonly Strength[],
  chromatic: boolean,
): RawTonal[] {
  const out: RawTonal[] = [];
  if (!have[i]) return out;
  const n = lower.length;
  const add = (rule: string, beat: number, detail?: string) =>
    out.push({ rule, beat, ...(detail === undefined ? {} : { detail }) });
  const lo = (j: number) => lower[j] as Pitch;
  const hi = (j: number) => upper[j] as Pitch;
  const l = lo(i);
  const h = hi(i);
  const iv = interval(l, h);
  const tritone =
    (iv.simple === 4 || iv.simple === 5) &&
    (iv.quality === "A" || iv.quality === "d") &&
    (isLeadingTone(key, l) || isLeadingTone(key, h)) &&
    [l, h].some((p) => {
      const [d, diff] = degreeOf(key, p);
      return d === 3 && diff === 0;
    });
  const diatonic = inKey(key, l) && inKey(key, h);
  const triTone =
    (iv.simple === 4 || iv.simple === 5) && (iv.quality === "A" || iv.quality === "d");
  // the tritone as 3-7 of an applied V7 (p.57)
  const tritoneV7 = tritone || (chromatic && triTone && readings(key, l, h, true).length > 0);
  const fixes: Pitch[] = [];
  if (chromatic && !diatonic && readings(key, l, h, true).length === 0)
    for (const p0 of [l, h]) {
      if (inKey(key, p0)) continue;
      for (const x of respellings(p0))
        if (readings(key, p0 === l ? x : l, p0 === l ? h : x, true).length) fixes.push(x);
    }
  if (fixes.length)
    add("TN.CHROM.SPELLING", i + 1, `spell as ${pitchName(fixes[0] as Pitch)}`); // p.55
  else if (classify(iv) === "dissonant" && !tritoneV7)
    add("TN.VERT.DISSONANT", i + 1, `${iv.quality}${iv.size}`); // p.37, p.45
  else if (chromatic && !diatonic && readings(key, l, h, true).length === 0)
    add("TN.CHROM.UNEXPLAINED", i + 1, `${pitchName(l)}-${pitchName(h)}`); // p.56
  // Q79 (the project owner, 2026-12-10): consonant and diatonic, yet no chord of the key
  else if (diatonic && readings(key, l, h, chromatic).length === 0)
    add("TN.HARM.NO_CHORD", i + 1, `${pitchName(l)}-${pitchName(h)}`);
  if (iv.simple === 8 || iv.size === 1) {
    if (isLeadingTone(key, l))
      add("TN.VERT.DOUBLED_LT", i + 1); // p.24, p.37, Ex.3e
    else if (i > 0 && i < n - 1 && ![0, 4].includes(degreeOf(key, l)[0])) {
      const steps = (a: Pitch, b: Pitch) => interval(a, b).size === 2;
      const ok =
        !isStrong(strength[i]) &&
        have[i - 1] &&
        have[i + 1] &&
        motion(lo(i - 1), hi(i - 1), l, h) === "contrary" &&
        motion(l, h, lo(i + 1), hi(i + 1)) === "contrary" &&
        steps(lo(i - 1), l) &&
        steps(l, lo(i + 1)) &&
        steps(hi(i - 1), h) &&
        steps(h, hi(i + 1));
      if (!ok) add("TN.VERT.OCTAVE", i + 1, pitchName(l)); // p.37
    }
  }
  if (iv.simple === 5 && iv.quality === "P") {
    const around = [i - 1, i + 1].map((j) =>
      j >= 0 && j < n && have[j] ? interval(lo(j), hi(j)) : null,
    );
    if (around.some((a) => a !== null && classify(a) !== "imperfect")) add("TN.VERT.FIFTH", i + 1); // p.37, Ex.3a-b
  }
  if (i + 1 < n && have[i + 1]) {
    const nx = interval(lo(i + 1), hi(i + 1));
    if (iv.simple === 5 && iv.quality === "d" && nx.simple === 5 && nx.quality === "P")
      add("TN.PERFECT.DIM_TO_PERFECT", i + 1); // p.21 Ex.3c
  }
  if (midi(l) > midi(h)) add("TN.CROSSING", i + 1); // p.38
  return out;
}

/** Kennan's rules on a 1:1 exercise, and the reading they were judged against. */
export function analyseTonal(inp: TonalInput, sev: SeverityOf): TonalResult {
  const practice = <X extends { rule: string; severity: Severity; beat: number; detail: string }>(
    fs: X[],
  ): X[] =>
    practiceCases(fs, sev, inp.cf.length, (b, name) => {
      const p = (inp.cfPosition === "lower" ? inp.cf : inp.cpt)[b - 1];
      return !!p && pitchName(p) === name;
    });
  const { key, strength, cf, cpt, cfPosition } = inp;
  const chromatic = inp.chromatic ?? false;
  const n = cf.length;
  const [lower, upper] = cfPosition === "lower" ? [cf, cpt] : [cpt, cf];
  const F: TonalFinding[] = [];
  const add = (rule: string, beat: number, detail = "", kase?: string) => {
    const s = sev(rule, kase);
    if (s) F.push({ rule, severity: s, beat, detail, ...(kase ? { case: kase } : {}) });
  };
  const have = cf.map((p, i) => p !== null && cpt[i] !== null);

  for (let i = 0; i < n; i++)
    for (const f of verticalFindings(key, i, lower, upper, have, strength, chromatic))
      add(f.rule, f.beat, f.detail);

  // the counterpoint as a line
  const notes = cpt.flatMap((p, i) => (p ? [[i, p] as const] : []));
  for (let k = 0; k + 1 < notes.length; k++) {
    const [i, p] = notes[k] as readonly [number, Pitch];
    const [j, q] = notes[k + 1] as readonly [number, Pitch];
    if (j !== i + 1) continue;
    if (midi(p) === midi(q)) {
      add("TN.MEL.REPEAT", i + 1); // p.38 direction 1
      continue;
    }
    const iv = melodic(p, q);
    const c = leapCase(p, q, chromatic);
    if (c)
      add(
        "TN.MEL.INTERVAL",
        i + 1,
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
    for (const [i, p] of notes) if (!inKey(key, p)) add("TN.KEY.CHROMATIC", i + 1, pitchName(p));
  } else {
    const voices = [lower, upper].map((line) =>
      line.flatMap((p, i) => (p ? [[i, i, p] as const] : [])),
    );
    for (const [beat, detail] of crossRelations(key, voices))
      add("TN.CROSS_RELATION", beat + 1, detail); // p.55 Ex.9
  }

  // the harmony layer: judged once every beat is filled
  if (!have.every(Boolean) || n === 0 || inp.harmony === false)
    return { findings: practice(F), reading: null };
  const L = lower as readonly Pitch[];
  const U = upper as readonly Pitch[];
  const cands = L.map((l, i) => {
    let rs = readings(key, l, U[i] as Pitch, chromatic);
    const pin = inp.pins[i];
    if (pin) {
      const keep = rs.filter((r) => matchesPin(r, pin));
      if (keep.length) rs = keep;
      else
        add(
          "TN.HARM.PIN",
          i + 1,
          `${pin} does not fit ${pitchName(l)}-${pitchName(U[i] as Pitch)}`,
        );
    }
    return rs.length ? rs : [null];
  });
  const at = (i: number, a: Reading | null, b: Reading | null, c: Reading | null) =>
    harmonyAt(inp, L, U, sev, i, a, b, c);
  const path = bestReading(cands, at);
  if (chromatic) {
    // the raised or natural sixth or seventh as a member of an altered chord follows that chord
    const diatonic = new Set<Chord>(VOCAB[key.mode]);
    for (let x = F.length - 1; x >= 0; x--) {
      const f = F[x] as TonalFinding;
      const r = path[f.beat - 1];
      if (f.rule === "TN.MINOR.SIX_SEVEN" && r && !diatonic.has(r.chord)) F.splice(x, 1);
    }
  }
  for (let i = 0; i < n; i++) {
    for (const f of at(i, path[i - 1] ?? null, path[i] ?? null, path[i + 1] ?? null))
      F.push({
        rule: f.rule,
        severity: f.severity,
        beat: i + 1,
        detail: f.detail,
        ...(f.case ? { case: f.case } : {}),
      });
  }
  return {
    findings: practice(inp.rhythm ? corroborateShortLong(F, inp.rhythm.beats) : F),
    reading: path,
  };
}

/** Kennan's rules by id, with the cases a profile must give a severity (rulebook-tonal.md §3). */
export const TONAL_RULES: Readonly<Record<string, readonly string[] | null>> = {
  "TN.VERT.DISSONANT": null,
  "TN.HARM.NO_CHORD": null,
  "TN.VERT.FIFTH": null,
  "TN.VERT.OCTAVE": null,
  "TN.VERT.DOUBLED_LT": null,
  "TN.VERT.DOUBLED_THIRD": null,
  "TN.CROSSING": null,
  "TN.PERFECT.DIM_TO_PERFECT": null,
  "TN.HARM.SIX_FOUR": null,
  "TN.HARM.SIX_FOUR_LEAP": null,
  "TN.HARM.SIX_FOUR_DEGREE": null,
  "TN.HARM.MEDIANT_SIX": null,
  "TN.HARM.RETROGRESSION": null,
  "TN.HARM.HELD": ["same-bass", "bass-moves"],
  "TN.HARM.SHORT_LONG": null,
  "TN.HARM.PIN": null,
  "TN.LT.RESOLUTION": null,
  "TN.SEVENTH.RESOLUTION": null,
  "TN.OPEN.TONIC": null,
  "TN.CAD.FINAL": null,
  "TN.CAD.DOMINANT": null,
  "TN.CAD.APPROACH": null,
  "TN.CAD.INTERIOR": null,
  "TN.MEL.REPEAT": null,
  "TN.MEL.INTERVAL": ["forbidden", "awkward"],
  "TN.MINOR.SIX_SEVEN": null,
  "TN.KEY.CHROMATIC": null,
  "TN.CHROM.SPELLING": null,
  "TN.CHROM.UNEXPLAINED": null,
  "TN.CHROM.RESOLUTION": null,
  "TN.CHROM.TARGET": null,
  "TN.CROSS_RELATION": null,
  "TN.MOD.PIVOT": null,
  "TN.MOD.CADENCE": null,
  "TN.MOD.CONFIRM": null,
  "TN.MOD.PLAN": null,
};

const WEIGHTS: Readonly<Record<Severity, number>> = {
  error: 1e6,
  warning: 1e4,
  suggestion: 1e2,
  info: 1,
};

/**
 * For the solver: the least weight of harmony findings on beats 0..k-2 over every reading of the
 * first k beats (all filled). Those findings look at most one beat ahead, so no later note can
 * remove them: when even the best reading has an error there, no completion of the line is free
 * of errors. `inp` holds the whole exercise (later beats may be empty).
 */
export function harmonyPrefixCost(inp: TonalInput, sev: SeverityOf, k: number): number {
  if (k < 2) return 0;
  const [lower, upper] = inp.cfPosition === "lower" ? [inp.cf, inp.cpt] : [inp.cpt, inp.cf];
  const L = lower as readonly Pitch[];
  const U = upper as readonly Pitch[];
  const cands: (Reading | null)[][] = [];
  for (let i = 0; i < k; i++) {
    let rs = readings(inp.key, L[i] as Pitch, U[i] as Pitch, inp.chromatic ?? false);
    const pin = inp.pins[i];
    if (pin) {
      const keep = rs.filter((r) => matchesPin(r, pin));
      if (keep.length) rs = keep;
    }
    cands.push(rs.length ? rs : [null]);
  }
  const at = (i: number, a: Reading | null, b: Reading | null, c: Reading | null) =>
    harmonyAt({ ...inp, fragment: false }, L, U, sev, i, a, b, c).reduce(
      // a short-long pattern may yet be corroborated by the next bar
      (s, f) => (f.rule === "TN.HARM.SHORT_LONG" ? s : s + WEIGHTS[f.severity]),
      0,
    );
  // states after beat j: (reading j-1, reading j) -> least cost of findings on beats < j
  let states = new Map<string, { a: Reading | null; b: Reading | null; cost: number }>();
  (cands[0] as (Reading | null)[]).forEach((c, x) =>
    states.set(`x,${x}`, { a: null, b: c, cost: 0 }),
  );
  for (let j = 1; j < k; j++) {
    const next = new Map<string, { a: Reading | null; b: Reading | null; cost: number }>();
    const prevRow = cands[j - 1] as (Reading | null)[];
    for (const s of states.values()) {
      (cands[j] as (Reading | null)[]).forEach((c, x) => {
        const cost = s.cost + at(j - 1, s.a, s.b, c);
        const key = `${prevRow.indexOf(s.b)},${x}`;
        const old = next.get(key);
        if (!old || cost < old.cost) next.set(key, { a: s.b, b: c, cost });
      });
    }
    states = next;
  }
  let best = Infinity;
  for (const s of states.values()) best = Math.min(best, s.cost);
  return best;
}
