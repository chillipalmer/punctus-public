/**
 * Exercises that link the species (docs/linking-species.md): the note-against-note frame of a
 * florid counterpoint. Elaborate: keep a first-species frame while writing a later species over
 * the same cantus. Reduce: find the frame of a florid passage. Both rest on one deterministic
 * reading of which notes of a bar can carry its frame (LINK.FRAME in the doc):
 *
 * - a frame note is struck in its bar and consonant with the cantus;
 * - second and third species: it is the downbeat (the note the species requires to be
 *   consonant; Fux/Mann p.41, p.50), or after the opening rest the first note;
 * - fourth species: it is the second half, the consonance the syncopation delays (Fux/Mann p.56;
 *   Cherubini p.18; S&S Ex.4-3); where the syncopation is broken, the struck downbeat too;
 * - fifth species: a struck consonance on the downbeat or the half-bar, or the resolution of a
 *   suspension (the same reading, extended to the mixed values);
 * - the penultimate bar: the note each species judges its cadence on, the last note of the bar
 *   (or, in fifth species, the note before an anticipation of the final), as well as the above;
 * - the last bar's whole note always.
 *
 * Pure and dependency-light, so the analysis, the solver worker and the tests share it.
 */
import { classify, interval } from "../music/intervals";
import { midi, parsePitch, pitchName, samePitch, type Pitch } from "../music/pitch";
import type { MusicEvent, NoteEvent, Score, Voice } from "../model/types";
import {
  fifthFixtureToScore,
  fixtureToScore,
  fourthFixtureToScore,
  secondFixtureToScore,
  thirdFixtureToScore,
  type SecondSpeciesFixture,
} from "../model/fixtureLoader";

export type LinkSpecies = 1 | 2 | 3 | 4 | 5;

/** Version of the linking checks (LINK.* in docs/linking-species.md). */
export const LINK_VERSION = "1.0.0";

/** One counterpoint note in a bar, as the frame reading sees it. */
export interface BarNote {
  event: NoteEvent;
  pitch: Pitch;
  /** Position in the bar, in eighths (0 = downbeat, 4 = the half-bar). */
  pos: number;
  /** False: tied over from the note before (a continuation, not a new note). */
  struck: boolean;
  consonant: boolean;
}

export interface FrameBar {
  /** 1-based. */
  bar: number;
  cantus: Pitch | null;
  notes: BarNote[];
  /** Every note that can carry the frame here, in time order. */
  accepted: Pitch[];
  /** The reading Punctus shows as the answer: the first of `accepted` for the species' beat. */
  canonical: Pitch | null;
  /** Why the canonical note is the frame, in a phrase ("the downbeat", "the resolution …"). */
  why: string;
  /** The bar still has an empty place, so its frame cannot be read yet. */
  open: boolean;
}

const posOf = (e: MusicEvent) => ((e.onset.n % e.onset.d) / e.onset.d) * 8;
const barIndex = (e: MusicEvent) => Math.floor(e.onset.n / e.onset.d);

function voicesOf(score: Score): { cantus: Voice; cpt: Voice } | null {
  if (score.voices.length !== 2) return null;
  const ci = score.voices.findIndex(
    (v) =>
      v.id === score.context?.cantusVoiceId ||
      (!score.context?.cantusVoiceId && v.role === "cantus"),
  );
  const cantus = score.voices[ci];
  const cpt = score.voices[1 - ci];
  return cantus && cpt ? { cantus, cpt } : null;
}

const has = (list: readonly Pitch[], p: Pitch) => list.some((q) => samePitch(q, p));

/** The frame reading of each bar of a counterpoint exercise in species 1 to 5. */
export function frameBars(score: Score): FrameBar[] {
  const vs = voicesOf(score);
  if (!vs) return [];
  const species = Number(score.context?.species ?? 1) as LinkSpecies;
  const cf = vs.cantus.events.map((e) => (e.kind === "note" ? e.pitch : null));
  const byBar: MusicEvent[][] = cf.map(() => []);
  vs.cpt.events.forEach((e) => byBar[barIndex(e)]?.push(e));
  const tiedInto = new Set<string>();
  vs.cpt.events.forEach((e, i) => {
    const next = vs.cpt.events[i + 1];
    if (e.kind === "note" && e.tieToNext && next) tiedInto.add(next.id);
  });

  return byBar.map((events, i) => {
    const cantus = cf[i] ?? null;
    const notes: BarNote[] = events.flatMap((e) =>
      e.kind === "note"
        ? [
            {
              event: e,
              pitch: e.pitch,
              pos: posOf(e),
              struck: !tiedInto.has(e.id),
              consonant: cantus !== null && classify(interval(e.pitch, cantus)) !== "dissonant",
            },
          ]
        : [],
    );
    const open = events.some((e) => e.kind === "slot");
    const last = i === byBar.length - 1;
    let read = readBar(species, notes, last);
    if (i === byBar.length - 2 && species !== 1) {
      const final = byBar[i + 1]?.find((e): e is NoteEvent => e.kind === "note");
      const cad = cadenceNote(species, notes, final?.pitch ?? null);
      if (cad)
        read = {
          accepted: has(read.accepted, cad.pitch) ? read.accepted : [...read.accepted, cad.pitch],
          canonical: cad.pitch,
          why: "the note the cadence is judged on, which leads to the final",
        };
    }
    return { bar: i + 1, cantus, notes, ...read, open };
  });
}

/**
 * The penultimate bar's cadence note: its last struck note, or in fifth species the one before a
 * last note that anticipates the final (rulebooks of species 2-5, "The cadence"). Consonant, or
 * none.
 */
function cadenceNote(
  species: LinkSpecies,
  notes: readonly BarNote[],
  final: Pitch | null,
): BarNote | null {
  const struck = notes.filter((n) => n.struck);
  let cad = struck[struck.length - 1];
  if (species === 5 && cad && final && samePitch(cad.pitch, final) && struck.length > 1)
    cad = struck[struck.length - 2];
  return cad?.consonant ? cad : null;
}

function readBar(
  species: LinkSpecies,
  notes: readonly BarNote[],
  last: boolean,
): { accepted: Pitch[]; canonical: Pitch | null; why: string } {
  const struck = notes.filter((n) => n.struck);
  const firstStruck = struck[0];
  // the bar starts with a rest (the opening bar): its first note is where the line begins
  const opening = notes.length > 0 && !notes.some((n) => n.pos === 0);
  const pick = (ns: readonly BarNote[], why: string) => ({
    accepted: ns
      .map((n) => n.pitch)
      .filter((p, k, all) => all.findIndex((q) => samePitch(q, p)) === k),
    canonical: ns[0]?.pitch ?? null,
    why,
  });
  if (notes.length === 1 && notes[0]?.pos === 0 && (last || species === 1))
    return pick(notes as BarNote[], last ? "the final whole note" : "the note of the bar");
  if (opening && firstStruck && species !== 1)
    return pick(
      firstStruck.consonant ? [firstStruck] : [],
      "the first note after the opening rest",
    );

  const main = (positions: readonly number[]) =>
    struck.filter((n) => n.consonant && positions.includes(n.pos));

  let accepted: BarNote[] = [];
  let canonical: BarNote | undefined;
  let why = "";
  switch (species) {
    case 1:
    case 2:
    case 3: {
      accepted = main([0]);
      canonical = accepted[0];
      why = "the downbeat";
      break;
    }
    case 4: {
      accepted = main([0, 4]);
      canonical = accepted.find((n) => n.pos === 4) ?? accepted[0];
      why =
        canonical?.pos === 4
          ? "the second half, the consonance the syncopation delays"
          : "the struck downbeat (the syncopation is broken here)";
      break;
    }
    case 5: {
      accepted = main([0, 4]);
      const held = notes.find((n) => n.pos === 0 && !n.struck);
      // a suspension: the frame is the consonance it resolves to, a step below
      if (held && !held.consonant) {
        const res = struck.find(
          (n) =>
            n.consonant &&
            n.pos > 0 &&
            midi(held.pitch) - midi(n.pitch) >= 1 &&
            midi(held.pitch) - midi(n.pitch) <= 2,
        );
        if (res) {
          if (!accepted.includes(res)) accepted = [...accepted, res].sort((a, b) => a.pos - b.pos);
          canonical = res;
          why = "the resolution of the suspension";
          break;
        }
      }
      canonical = accepted[0];
      why =
        canonical?.pos === 0
          ? "the downbeat"
          : "the consonance on the half-bar, after the note held over";
      break;
    }
  }
  if (accepted.length === 0) {
    // nothing consonant is struck on a main beat (a decorated bar, or a line that breaks the
    // species): a consonance held over into the downbeat, else any struck consonance
    const held = notes.filter((n) => n.pos === 0 && !n.struck && n.consonant);
    accepted = [...held, ...struck.filter((n) => n.consonant)];
    canonical = accepted[0];
    why = held.length
      ? "the consonance held over into the downbeat, which the rest of the bar decorates"
      : "the first consonance struck in the bar";
  }
  const unique = accepted.filter(
    (n, k) => accepted.findIndex((m) => samePitch(m.pitch, n.pitch)) === k,
  );
  return { accepted: unique.map((n) => n.pitch), canonical: canonical?.pitch ?? null, why };
}

/** The canonical frame of a whole counterpoint (null where a bar has none yet). */
export const reduction = (score: Score): (Pitch | null)[] =>
  frameBars(score).map((b) => b.canonical);

// ---------------------------------------------------------------------------------------------
// What an exercise asks for (data model §2.7: lesson constraints)

/** Elaborate: keep this first-species frame. */
export interface FrameConstraint {
  id: "link.frame";
  params: { frame: string; origin: string };
}
/**
 * Reduce: the florid passage to reduce, in the fixture notation of its species. A tonal passage
 * (rulebook-tonal-drills.md §2) is a line of pitches against the exercise's own cantus, `stage`
 * notes a beat or the syncopated line's entering notes, with the library cantus and side it was
 * written on (to show it).
 */
export interface PassageConstraint {
  id: "link.passage";
  params: {
    species: 2 | 3 | 4 | 5;
    cpt: string;
    origin: string;
    tonal?: { stage: 2 | 3 | 4 | "sync"; cantus: string; side: "above" | "below" };
  };
}
export type LinkConstraint = FrameConstraint | PassageConstraint;

export function linkOf(score: Score): LinkConstraint | null {
  const c = score.context?.instructions.lessonConstraints?.find(
    (x) => x.id === "link.frame" || x.id === "link.passage",
  );
  return (c as LinkConstraint | undefined) ?? null;
}

export const parseFrame = (s: string): Pitch[] => s.trim().split(/\s+/).map(parsePitch);
export const frameText = (ps: readonly Pitch[]): string => ps.map(pitchName).join(" ");

const VALUE_TOKEN: Record<number, string> = { 8: "1", 6: "2.", 4: "2", 2: "4", 1: "8" };

/**
 * A score's counterpoint in the fixture notation of its species, the inverse of the fixture
 * loaders: bars separated by "|", "r" a rest, "_" a note not yet entered, "~" the note before
 * tied over; in fifth species each token carries its value ("D5/2", "~/4"). Lets a florid line
 * written by the solver or the student become a reduce exercise's passage.
 */
export function passageText(score: Score): string | null {
  const vs = voicesOf(score);
  if (!vs) return null;
  const florid = score.context?.species === 5;
  const bars: string[][] = [];
  let tied = false;
  for (const e of vs.cpt.events) {
    const tok = e.kind === "rest" ? "r" : e.kind === "slot" ? "_" : tied ? "~" : pitchName(e.pitch);
    tied = e.kind === "note" && e.tieToNext;
    const value = VALUE_TOKEN[Math.round((e.duration.n / e.duration.d) * 8)];
    if (florid && !value) return null;
    (bars[barIndex(e)] ??= []).push(florid ? `${tok}/${value}` : tok);
  }
  // first species: one whole note a bar, written without bar lines
  return score.context?.species === 1
    ? bars.map((b) => b.join(" ")).join(" ")
    : bars.map((b) => b.join(" ")).join(" | ");
}

/** The fixture a score's cantus and position make with this counterpoint. */
function fixtureOf(score: Score, cpt: string): SecondSpeciesFixture | null {
  const vs = voicesOf(score);
  if (!vs || score.frame.kind !== "mode") return null;
  return {
    id: `${score.id}-link`,
    description: score.title,
    final: score.frame.final,
    cfPosition: score.voices[0] === vs.cantus ? "upper" : "lower",
    cf: vs.cantus.events.map((e) => (e.kind === "note" ? pitchName(e.pitch) : "_")).join(" "),
    cpt,
  };
}

/** The frame an elaborate exercise keeps, as a first-species score (read-only). */
export function frameScore(score: Score, c: FrameConstraint): Score | null {
  const f = fixtureOf(score, c.params.frame);
  if (!f) return null;
  const s = fixtureToScore(f);
  return { ...s, id: `${score.id}-frame`, title: `The frame (${c.params.origin})` };
}

/** The florid passage a reduce exercise works from (read-only). */
export function passageScore(score: Score, c: PassageConstraint): Score | null {
  if (c.params.tonal) return null;
  const f = fixtureOf(score, c.params.cpt);
  if (!f) return null;
  const load = [null, null, secondFixtureToScore, thirdFixtureToScore, fourthFixtureToScore][
    c.params.species
  ];
  const s = (load ?? fifthFixtureToScore)(f);
  return s ? { ...s, id: `${score.id}-passage`, title: c.params.origin } : null;
}

/** A finding of the linking checks, before the analysis gives it its span and id. */
export interface LinkFinding {
  rule:
    | "LINK.REDUCE.FRAME_NOTE"
    | "LINK.ELABORATE.FRAME_KEPT"
    | "DR.REDUCE.BASIS_NOTE"
    | "DR.REDUCE.CHORD";
  bar: number;
  case: string;
  /** The whole message, already worded. */
  detail: string;
  /** The counterpoint events it points at. */
  events: string[];
}

const name = (p: Pitch) =>
  pitchName(p)
    .replace("#", "♯")
    .replace(/b(?=\d)/, "♭");

/**
 * Reduce: each note of the student's frame must be one the passage's bar can carry
 * (LINK.REDUCE.FRAME_NOTE). Bars not yet filled are skipped.
 */
export function checkReduction(score: Score, c: PassageConstraint): LinkFinding[] {
  if (c.params.tonal) return [];
  const passage = passageScore(score, c);
  const vs = voicesOf(score);
  if (!passage || !vs) return [];
  const bars = frameBars(passage);
  const out: LinkFinding[] = [];
  vs.cpt.events.forEach((e, i) => {
    const b = bars[i];
    if (e.kind !== "note" || !b) return;
    const p = e.pitch;
    if (has(b.accepted, p)) return;
    const at = b.notes.filter((n) => samePitch(n.pitch, p));
    const sameClass = b.notes.find((n) => midi(n.pitch) % 12 === midi(p) % 12);
    const answerHint = b.canonical ? ` The frame here is ${name(b.canonical)}, ${b.why}.` : "";
    let kase: string;
    let text: string;
    if (at.some((n) => !n.consonant)) {
      kase = "dissonant";
      text = `Bar ${b.bar}: ${name(p)} is a dissonance against the cantus, so it decorates the frame rather than carrying it.`;
    } else if (at.length && at.every((n) => !n.struck)) {
      kase = "held-over";
      text = `Bar ${b.bar}: ${name(p)} is held over from the bar before; it belongs to that bar's frame.`;
    } else if (at.length) {
      kase = "weak";
      text = `Bar ${b.bar}: ${name(p)} is a consonance, but not on the beat that carries the frame in ${SPECIES_NAME[c.params.species]} species.`;
    } else if (sameClass) {
      kase = "octave";
      text = `Bar ${b.bar}: the passage has ${name(sameClass.pitch)} here, not ${name(p)}. Keep the register of the passage.`;
    } else {
      kase = "absent";
      text = `Bar ${b.bar}: the passage does not sound ${name(p)} in this bar.`;
    }
    out.push({
      rule: "LINK.REDUCE.FRAME_NOTE",
      bar: b.bar,
      case: kase,
      detail:
        kase === "dissonant" || kase === "weak" || kase === "held-over" ? text + answerHint : text,
      events: [e.id],
    });
  });
  return out;
}

/**
 * Elaborate: in each finished bar, the frame note must be one the student's bar can carry
 * (LINK.ELABORATE.FRAME_KEPT).
 */
export function checkElaboration(score: Score, c: FrameConstraint): LinkFinding[] {
  const frame = parseFrame(c.params.frame);
  const out: LinkFinding[] = [];
  for (const b of frameBars(score)) {
    const want = frame[b.bar - 1];
    if (!want || b.open || b.notes.length === 0) continue;
    if (has(b.accepted, want)) continue;
    const sounded = b.notes.find((n) => samePitch(n.pitch, want));
    const how = sounded
      ? sounded.struck
        ? sounded.consonant
          ? `it is there, but not on the beat that carries the frame (${placeWord(score, sounded)})`
          : "it is there, but as a dissonance"
        : "it is only held over from the bar before"
      : "the bar does not sound it";
    out.push({
      rule: "LINK.ELABORATE.FRAME_KEPT",
      bar: b.bar,
      case: sounded ? "displaced" : "missing",
      detail: `Bar ${b.bar}: the frame note is ${name(want)}, and ${how}.`,
      events: b.notes.map((n) => n.event.id),
    });
  }
  return out;
}

function placeWord(score: Score, n: BarNote): string {
  const species = score.context?.species;
  if (n.pos === 0) return "on the downbeat";
  if (n.pos === 4) return species === 2 || species === 3 ? "on the weak half" : "on the half-bar";
  return "on a weak quarter or eighth";
}

const SPECIES_NAME: Record<number, string> = {
  2: "second",
  3: "third",
  4: "fourth",
  5: "fifth",
};

/**
 * Reduce: what first-species rules say about the frame that matter to a reduction, shown as notes:
 * perfect consonances in a row or reached by similar motion, and unisons, which the decoration
 * had hidden (Cherubini p.18: leaving out the syncopation proves the counterpoint; Fux/Mann p.43
 * on fifths that the half note between does not hide). The frame's own melody is not judged: it
 * is not sung.
 */
export const REDUCTION_NOTES = (ruleId: string): boolean =>
  ruleId.startsWith("CP1.PERFECT.") ||
  ruleId === "CP1.VERT.UNISON_INTERIOR" ||
  ruleId === "TN.PERFECT.DIM_TO_PERFECT";

/** Whether a whole line keeps the frame (for filtering solver answers). */
export const keepsFrame = (score: Score, c: FrameConstraint): boolean =>
  checkElaboration(score, c).length === 0;
