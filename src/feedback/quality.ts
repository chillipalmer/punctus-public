/**
 * Words for the musical-quality analysis (docs/quality-analysis.md): what each aspect is, why it
 * matters with its sources, and what each measure counts. Original wording; short quotations are
 * cited. Kept apart from the rule explanations, because nothing here is a rule.
 */
import type { Aspect, Level } from "../counterpoint/quality";

export const LEVEL_WORD: Record<Level | "none", string> = {
  clear: "Reads well",
  mixed: "Mixed",
  look: "Worth another look",
  none: "Not measured in this species",
};

export interface AspectInfo {
  title: string;
  why: string;
  sources: string;
}

export const ASPECT_INFO: Record<Aspect, AspectInfo> = {
  contour: {
    title: "Contour",
    why: "A good line goes somewhere: it has a beginning, a goal and an end, it turns now and then, and no single note holds it in place. Mostly steps, with a leap now and then for relief.",
    sources:
      "Salzer & Schachter pp.3–8, p.43, p.47; Jeppesen p.110; Kennan p.5, p.38; Gauldin (16th c.) p.19; Belkin p.8; later species: Salzer & Schachter p.66, p.106.",
  },
  climax: {
    title: "Climax",
    why: "The high point is the goal of the first part of the line and the start of the descent to the end. It works best somewhere after the middle, and not right at the end, where it sounds sudden.",
    sources:
      "Salzer & Schachter pp.4–5, p.20, p.43, p.66, p.107; Kennan p.5; Jeppesen p.95 n., p.122, p.137.",
  },
  independence: {
    title: "Independence",
    why: "Each voice should keep its own shape rather than shadow the other. Contrary motion does most for this; long stretches of parallel motion make the counterpoint sound like an accompaniment.",
    sources:
      "Fux (Mann) p.27; Salzer & Schachter pp.15–18; Jeppesen p.112; Kennan p.19, p.20, p.37; Gauldin (16th c.) p.27.",
  },
  variety: {
    title: "Variety",
    why: "Thirds and sixths sound fuller than fifths and octaves, and a mix of them keeps the sound alive. Fux asks for more imperfect than perfect consonances.",
    sources: "Fux (Mann) p.28; Salzer & Schachter p.17, p.19, p.83; Kennan p.37.",
  },
  cadence: {
    title: "Cadence",
    why: "The end should sound like an arrival. It loses force if the voices have already cadenced on the final earlier, or if the last notes leap in from nowhere.",
    sources: "Fux (Mann) p.28; Salzer & Schachter pp.8–9, p.47; Kennan p.37.",
  },
};

/** The sentence an aspect leads with when everything in it reads well, where one helps. */
export const CLEAR_LEAD: Partial<Record<Aspect, string>> = {
  contour:
    "The line keeps moving: it turns often enough, mixes steps with the odd leap, and no note holds it in place.",
};

/** What each measure counts, and where its threshold lies (all thresholds are Punctus's own). */
export const MEASURE_RULE: Record<string, string> = {
  "Q.CONTOUR.RUN":
    "The longest run of notes in one direction. Mixed beyond 6 notes (8 in second species, 9 in third and fifth).",
  "Q.CONTOUR.EVEN":
    "The longest stretch of steps only. Mixed at 6 bars or more when that is half the exercise; worth a look if the line never leaps.",
  "Q.CONTOUR.CENTRE": "The share of the line taken by its most-used note. Mixed above 34 %.",
  "Q.CONTOUR.REPEAT": "The same group of notes heard twice.",
  "Q.CONTOUR.GAPFILL":
    "Leaps larger than a fourth, and whether the next few notes turn back into the space the leap skipped. Mixed if any does not.",
  "Q.CONTOUR.STATIC":
    "The main note of a bar repeated in the next bar, as a share of the bars. Mixed above 25 %; worth a look above 40 %.",
  "Q.CLIMAX.PLACE":
    "Where the first highest note falls (or, below the cantus, a single low point). Reads well between 30 % and 85 % of the way through; worth a look in the last two bars.",
  "Q.CLIMAX.BEAT": "Whether the climax falls on the downbeat or the half-bar.",
  "Q.CLIMAX.APPROACH": "Whether the climax is reached and left by leap.",
  "Q.CLIMAX.SUBSIDIARY":
    "A smaller high point (or low point, below the cantus) on another note, at least two bars from the climax. Mixed if there is none.",
  "Q.RHYTHM.CLIMAX": "Whether the climax note lasts at least a half. Mixed if it is quicker.",
  "Q.RHYTHM.LEAP":
    "Leaps larger than a fourth taken from a note shorter than a half. Mixed at two.",
  "Q.RHYTHM.OPENING":
    "Quick notes in the first two bars (not used: Fux often opens with quarters).",
  "Q.INDEP.CONTRARY":
    "Contrary motion between the main notes of successive bars. Reads well at 40 % or more; worth a look below 25 %.",
  "Q.INDEP.PARALLEL": "Parallel motion between bars. Mixed above 35 %.",
  "Q.INDEP.TURNS": "Turns that both voices make at the same place.",
  "Q.VARIETY.IMPERFECT":
    "Thirds and sixths in the inner bars. Reads well at 55 % or more; worth a look below 40 %.",
  "Q.VARIETY.SPREAD": "The share of the most-used interval in the inner bars. Mixed above 70 %.",
  "Q.VARIETY.SAME": "The longest run of bars on the same interval. Mixed at 4.",
  "Q.VARIETY.SYNCOPATION":
    "Of the bars that begin with a held-over note, how many hold a consonance. Mixed if none of four or more do, or if more than 60 % do.",
  "Q.CADENCE.EARLY":
    "Bars before the end where both voices step, in contrary motion, into an octave or unison on the final.",
  "Q.CADENCE.APPROACH":
    "The leap into the note before the final. Mixed when it is larger than a third.",
};
