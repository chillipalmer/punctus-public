/**
 * "Find the frame" (Unit 9): one bar of a florid figure by Fux, with the bar before it for
 * context; the learner picks the note that carries the bar's note-against-note frame. Answers
 * come from the same frame reading the reduce exercises use (counterpoint/link.ts), so a note
 * the drill accepts is one the reduce check accepts, and the other notes are explained by the
 * same three reasons: a dissonance, a note held over, or a consonance on a weaker beat.
 */
import { frameBars, type FrameBar } from "../counterpoint/link";
import { REDUCIBLE } from "../library/linking";
import { modelScore, type HistoricalModel } from "../library/models";
import type { MusicEvent, Score } from "../model/types";
import { pitchName, samePitch, type Pitch } from "../music/pitch";
import { rat } from "../music/rational";
import type { DrillSpec } from "./content";
import { seeded } from "../counterpoint/solver";

const SPECIES = ["", "", "second", "third", "fourth", "fifth"];

/** "C♯5": the note's name as the learner reads it. */
export const noteLabel = (p: Pitch): string =>
  pitchName(p)
    .replace("#", "♯")
    .replace(/b(?=\d)/, "♭");

export interface FrameQuestion {
  /** The bar and the one before it, as a read-only score. */
  score: Score;
  /** Which bar of the two is asked about (always the second, 2). */
  bar: number;
  /** Where it comes from: "Fux, Fig.33, bar 5 (second species)". */
  source: string;
  species: number;
  options: string[];
  /** Every option that carries the frame (usually one). */
  accepted: string[];
  /** The one Punctus shows. */
  answer: string;
  explanation: string;
  /** Why each wrong option does not carry the frame. */
  why: Record<string, string>;
}

const barOf = (e: MusicEvent) => Math.floor(e.onset.n / e.onset.d);

/** Bars `from` and `from + 1` (0-based) of a score, as a two-bar score; ties out are cut. */
export function twoBars(score: Score, from: number): Score {
  return {
    ...score,
    id: `${score.id}-b${from + 1}`,
    voices: score.voices.map((v) => {
      const events = v.events
        .filter((e) => barOf(e) === from || barOf(e) === from + 1)
        .map((e): MusicEvent => ({ ...e, onset: rat(e.onset.n - from * e.onset.d, e.onset.d) }));
      const last = events[events.length - 1];
      if (last?.kind === "note" && last.tieToNext)
        events[events.length - 1] = { ...last, tieToNext: false };
      return { ...v, events };
    }),
  };
}

/** Why a note of the bar does not carry the frame. */
function reason(b: FrameBar, p: Pitch, species: number): string {
  const at = b.notes.filter((n) => samePitch(n.pitch, p));
  if (at.some((n) => !n.consonant))
    return `${noteLabel(p)} is a dissonance against the cantus, so it decorates the frame.`;
  if (at.every((n) => !n.struck))
    return `${noteLabel(p)} is held over from the bar before; it belongs to that bar's frame.`;
  return `${noteLabel(p)} is a consonance, but not on the beat that carries the frame in ${SPECIES[species]} species.`;
}

/** Every bar of Fux's florid figures that makes a question: more than one note, not all right. */
export function frameCandidates(): { model: HistoricalModel; bar: FrameBar }[] {
  const out: { model: HistoricalModel; bar: FrameBar }[] = [];
  for (const m of REDUCIBLE) {
    const bars = frameBars(modelScore(m));
    for (const b of bars.slice(1, -1)) {
      const names = [...new Set(b.notes.map((n) => noteLabel(n.pitch)))];
      const right = b.accepted.map(noteLabel);
      if (names.length >= 2 && names.some((n) => !right.includes(n)) && b.canonical)
        out.push({ model: m, bar: b });
    }
  }
  return out;
}

let cache: { model: HistoricalModel; bar: FrameBar }[] | null = null;

/** A seeded set of questions, spread over the four species. */
export function makeFrameQuestions(spec: DrillSpec, seed: number): FrameQuestion[] {
  cache ??= frameCandidates();
  const rand = seeded(seed);
  const wanted = spec.species ?? [2, 3, 4, 5];
  const pool = cache.filter((c) => wanted.includes(c.model.species as 2 | 3 | 4 | 5));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j] as (typeof pool)[number], pool[i] as (typeof pool)[number]];
  }
  // one species after another, so each species asked about comes up as often
  const bySpecies = wanted.map((sp) => pool.filter((c) => c.model.species === sp));
  const picked: typeof pool = [];
  for (let k = 0; picked.length < spec.questions && k < pool.length; k++) {
    const c = bySpecies[k % wanted.length]?.[Math.floor(k / wanted.length)];
    if (c) picked.push(c);
  }
  return picked.map(({ model: m, bar: b }) => {
    const options = [...new Set(b.notes.map((n) => noteLabel(n.pitch)))];
    const accepted = b.accepted.map(noteLabel).filter((a) => options.includes(a));
    const answer = noteLabel(b.canonical as Pitch);
    const why: Record<string, string> = {};
    for (const n of b.notes) {
      const label = noteLabel(n.pitch);
      if (!accepted.includes(label)) why[label] = reason(b, n.pitch, m.species);
    }
    const others = accepted.filter((a) => a !== answer);
    return {
      score: { ...twoBars(modelScore(m), b.bar - 2), title: "" },
      bar: 2,
      source: `Fux, ${m.figure}, bar ${b.bar} (${SPECIES[m.species]} species)`,
      species: m.species,
      options,
      accepted,
      answer,
      explanation: `The frame of this bar is ${answer}, ${b.why}.${others.length ? ` ${others.join(" and ")} is also accepted: it too is a consonance on a beat that carries the frame.` : ""}`,
      why,
    };
  });
}
