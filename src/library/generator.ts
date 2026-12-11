/**
 * The exercise generator (exercise-generation.md §4–5; mvp-plan M7). Seeded throughout: the
 * seed, the generator version and the profile version fully determine the output (Brief §17).
 *
 *   config → generate a cantus (seeded search over the CF and melodic rules, steps preferred)
 *          → keep it only with no CF error or warning
 *          → solve above and below; an exercise is never shown unless it is solvable
 *          → estimate difficulty and keep it only in the requested band
 */
import { analyse } from "../counterpoint/analysis";
import { melodic } from "../music/intervals";
import { resolveProfile } from "../counterpoint/profiles";
import { counterpointIndex, seeded, solve, withLine } from "../counterpoint/solver";
import { fifthRhythm, withRhythm } from "../counterpoint/fifth/rhythms";
import { cantusFixtureToScore } from "../model/fixtureLoader";
import type { ProfileRef, Score } from "../model/types";
import { dia, pitch, pitchName, STEPS, type Pitch, type Step } from "../music/pitch";
import {
  counterpointExercise,
  fifthSpeciesExercise,
  fourthSpeciesExercise,
  secondSpeciesExercise,
  ternaryExercise,
  thirdSpeciesExercise,
  type Position,
  type Starter,
} from "./exercises";

export const GENERATOR_ID = "punctus-cf-generator";
/**
 * 1.1.0: a species in the config (species 1 gives the same exercise for a seed as 1.0.0).
 * 1.2.0: checked under the student's rules (config.profile), with a clean answer (no error or
 * warning) required and kept with the exercise.
 */
export const GENERATOR_VERSION = "1.2.0";

export type GeneratedSpecies = 1 | 2 | 3 | 4 | 5;

export type Band = "introductory" | "standard" | "challenging";
export const BANDS: readonly Band[] = ["introductory", "standard", "challenging"];
export const FINALS: readonly Step[] = ["D", "E", "F", "G", "A", "C"];

export interface GeneratorConfig {
  final: Step;
  /** Notes in the cantus, 8 to 16 (S&S p.4). */
  length: number;
  position: Position;
  band: Band;
  seed: number;
  /** The species of the exercise (default 1). */
  species?: GeneratedSpecies;
  /** Species 2 as ternary 3:1 (rulebook-second-species.md §8). */
  ternary?: boolean;
  /**
   * The rules the student works under: the profile with any rule changes. The exercise is
   * checked under these, not the default profile. Omitted: the default profile.
   */
  profile?: ProfileRef;
}

const EXERCISE: Record<GeneratedSpecies, (s: Starter, p: Position) => Score> = {
  1: counterpointExercise,
  2: secondSpeciesExercise,
  3: thirdSpeciesExercise,
  4: fourthSpeciesExercise,
  5: fifthSpeciesExercise,
};

const ORDINAL: Record<GeneratedSpecies, string> = {
  1: "First",
  2: "Second",
  3: "Third",
  4: "Fourth",
  5: "Fifth",
};

/**
 * A clean answer (no error and no warning, under the score's own profile) to an exercise, found by
 * the same short seeded searches "Show solutions" runs (solutions.ts), as the exercise filled in,
 * or null. Accepting only exercises this finds means the app always has a rule-abiding answer to
 * show, and it keeps this one with the exercise (ExerciseContext.answer). Fifth species builds a
 * rhythm per seed first, as other solutions do. The budgets are Punctus's choice [P]: species 1
 * gets one longer search; species 2–5 the short ones, measured 2026-12-11 at about 0.1–3 s per
 * exercise.
 */
export function cleanAnswer(score: Score, seeds = 12): Score | null {
  const species = score.context?.species ?? 1;
  const ci = counterpointIndex(score);
  const bars = score.voices[1 - ci]?.events.length ?? 0;
  const avoid = ["error", "warning"] as const;
  if (species === 1) {
    const r = solve({ score, avoid, maxNodes: 20_000, flats: "corrective" });
    const line = r.outcome === "solved" ? r.solutions[0] : undefined;
    return line ? withLine(score, line) : null;
  }
  for (let seed = 1; seed <= seeds; seed++) {
    const blank =
      species === 5 ? withRhythm(score, ci, fifthRhythm(bars, seeded(seed * 7919))) : score;
    const r = solve({
      score: blank,
      seed,
      avoid,
      maxNodes: species === 3 ? 1_500 : 3_000,
      flats: "corrective",
    });
    const line = r.outcome === "solved" ? r.solutions[0] : undefined;
    if (line) return withLine(blank, line);
  }
  return null;
}

/** Where each final sits, so the cantus fits a comfortable voice (alto/tenor territory). */
const HOME: Record<Step, number> = { C: 4, D: 4, E: 4, F: 3, G: 3, A: 3, B: 3 };

/** Diatonic notes from a fourth below the final to a ninth above it. */
function cantusDomain(final: Step): Pitch[] {
  const base = dia(pitch(final, 0, HOME[final]));
  const out: Pitch[] = [];
  for (let d = base - 3; d <= base + 8; d++) {
    const step = STEPS[((d % 7) + 7) % 7] as Step;
    out.push(pitch(step, 0, Math.floor(d / 7)));
  }
  return out;
}

const avoid = (severity: string) => severity === "error" || severity === "warning";

/**
 * A cantus for this final and length with no CF error or warning, or null if the budget runs
 * out. The ends are fixed by the rules themselves: the final at both ends, in the same octave,
 * reached by step down from the second degree (CF.ENDS.*, CF.END.STEP_DOWN).
 */
export function generateCantus(
  final: Step,
  length: number,
  seed: number,
  maxNodes = 30_000,
): Pitch[] | null {
  const rand = seeded(seed);
  const domain = cantusDomain(final);
  const tonic = pitch(final, 0, HOME[final]);
  const second = domain[domain.findIndex((p) => pitchName(p) === pitchName(tonic)) + 1] as Pitch;
  const blank = cantusFixtureToScore({
    id: "gen",
    description: "",
    final,
    cf: Array.from({ length }, () => "_").join(" "),
  });
  const profile = resolveProfile(blank.profile);
  const v = blank.voices[0];
  if (!v) return null;
  const scoreOf = (l: readonly (Pitch | null)[]): Score => ({
    ...blank,
    voices: [
      {
        ...v,
        events: v.events.map((e, i) => {
          const p = l[i];
          const b = { id: e.id, onset: e.onset, duration: e.duration, locked: false };
          return p ? { ...b, kind: "note", pitch: p, tieToNext: false } : { ...b, kind: "slot" };
        }),
      },
    ],
  });
  const bad = (l: readonly (Pitch | null)[], filled: number) =>
    analyse(scoreOf(l), { profile }).findings.some(
      (f) => avoid(f.severity) && (filled === length || f.bars[1] < filled),
    );

  let nodes = 0;
  // The CF rules judge only the whole line, so a deep search can sink hours into a bad start.
  // Short searches from fresh random arches find a good line far sooner.
  while (nodes < maxNodes) {
    // an arch: rise to one climax somewhere in the middle, then fall to the final (S&S pp.4-8)
    const peakAt = 0.35 + rand() * 0.35;
    const height = 3 + Math.floor(rand() * 4);
    const base = dia(tonic);
    const target = (i: number) => {
      const x = i / (length - 1);
      return base + height * (x <= peakAt ? x / peakAt : (1 - x) / (1 - peakAt));
    };
    const line: (Pitch | null)[] = new Array<Pitch | null>(length).fill(null);
    line[0] = tonic;
    line[length - 2] = second;
    line[length - 1] = tonic;
    let local = 0;
    let leaps = 0;
    const uses = new Map<string, number>([[pitchName(tonic), 2]]);
    // Cheap filters for violations no later note can undo (repeated note, a move outside the
    // CF intervals, a fifth leap, a pitch used a fourth time, x-y-x-y). They only save time:
    // the engine still judges the finished line.
    const quick = (i: number, p: Pitch): boolean => {
      const prev = line[i - 1] as Pitch;
      const m = melodic(prev, p);
      if (m.semis === 0) return false;
      const okMove =
        ((m.quality === "M" || m.quality === "m") && [2, 3, 6].includes(m.size)) ||
        (m.quality === "P" && [4, 5, 8].includes(m.size));
      if (!okMove || (m.size === 6 && m.direction < 0)) return false;
      if (m.size >= 3 && leaps >= 4) return false;
      if ((uses.get(pitchName(p)) ?? 0) >= 3) return false;
      const back = line[i - 2];
      const back2 = line[i - 3];
      if (back && back2 && pitchName(back) === pitchName(p) && pitchName(back2) === pitchName(prev))
        return false;
      return true;
    };
    const rec = (i: number): boolean => {
      if (i === length - 2) {
        const m = melodic(line[i - 1] as Pitch, second);
        return m.semis !== 0 && leaps + (m.size >= 3 ? 1 : 0) >= 2 && !bad(line, length);
      }
      const prev = line[i - 1] as Pitch;
      const order = domain
        .filter((p) => quick(i, p))
        .map((p) => ({
          p,
          k: Math.abs(dia(p) - target(i)) + 0.5 * Math.abs(dia(p) - dia(prev)) + rand() * 2,
        }))
        .sort((a, b) => a.k - b.k)
        .map((x) => x.p);
      for (const p of order) {
        if (++local > 300 || ++nodes > maxNodes) return false;
        const leap = melodic(prev, p).size >= 3;
        line[i] = p;
        if (leap) leaps++;
        uses.set(pitchName(p), (uses.get(pitchName(p)) ?? 0) + 1);
        if (!bad(line, i + 1) && rec(i + 1)) return true;
        uses.set(pitchName(p), (uses.get(pitchName(p)) ?? 1) - 1);
        if (leap) leaps--;
        line[i] = null;
      }
      return false;
    };
    if (rec(1)) return line as Pitch[];
  }
  return null;
}

/**
 * Difficulty (exercise-generation.md §5). Counting every clean answer takes seconds, so the live
 * measure is how many fully clean answers a fixed search of 6,000 nodes finds: many means a
 * forgiving cantus, few means one with narrow choices. Thresholds are Punctus's first guess [P],
 * set so that the starter and generated exercises spread over the three bands (2026-12-06), and
 * are to be checked against students' completion rates and hint use (Brief §20).
 */
export interface Difficulty {
  /** Fully clean answers found by the fixed search. */
  clean: number;
  band: Band;
}

export const DIFFICULTY_NODES = 6_000;

export function bandOf(clean: number): Band {
  if (clean >= 60) return "introductory";
  if (clean >= 15) return "standard";
  return "challenging";
}

export function difficulty(score: Score): Difficulty {
  const r = solve({
    score,
    avoid: ["error", "warning", "suggestion"],
    limit: 10_000,
    maxNodes: DIFFICULTY_NODES,
  });
  const clean = r.outcome === "solved" ? r.solutions.length : 0;
  return { clean, band: bandOf(clean) };
}

export interface Generated {
  score: Score;
  cantus: Pitch[];
  difficulty: Difficulty;
  /** Seeds tried before this one was accepted (for the log). */
  attempts: number;
}

/**
 * A verified exercise for the config: the first sub-seed whose cantus is clean, solvable at the
 * requested position (a valid answer exists) and in the requested band. Null if none is found
 * within `tries`; the caller says so rather than showing an unverified exercise.
 *
 * Species 2–5 use the same cantus and the same level, judged on the first-species exercise at
 * the same position: clean answers in the florid species are too rare to count in a browser,
 * and how hard a cantus is for each species is still to be measured (open question Q55). Such an
 * exercise is kept only if a quick search also finds a valid answer in that species.
 */
export function generateExercise(config: GeneratorConfig, tries = 40): Generated | null {
  const rand = seeded(config.seed);
  const species = config.species ?? 1;
  const ruled = (s: Score): Score => (config.profile ? { ...s, profile: config.profile } : s);
  for (let attempt = 1; attempt <= tries; attempt++) {
    const sub = Math.floor(rand() * 2 ** 31);
    const cantus = generateCantus(config.final, config.length, sub);
    if (!cantus) continue;
    const starter: Starter = {
      id: `gen-${config.final}-${config.length}-${config.seed}`,
      name: `Generated, ${config.final} mode`,
      final: config.final,
      cf: cantus.map(pitchName).join(" "),
      source: "Generated by Punctus",
    };
    const first = ruled(counterpointExercise(starter, config.position));
    const valid = solve({ score: first, maxNodes: 20_000 });
    if (valid.outcome !== "solved") continue; // unsolvable or unknown: never shown
    const d = difficulty(first);
    if (d.band !== config.band) continue;
    const score =
      species === 1
        ? first
        : ruled(
            species === 2 && config.ternary
              ? ternaryExercise(starter, config.position)
              : EXERCISE[species](starter, config.position),
          );
    // never shown without an answer that breaks no rule under the student's own rules
    const solved = cleanAnswer(score);
    const answer = solved?.voices[counterpointIndex(solved)];
    if (!answer) continue;
    const ctx = score.context;
    if (!ctx) continue;
    const title =
      species === 1
        ? `Counterpoint ${config.position}, generated cantus in ${config.final}`
        : species === 2 && config.ternary
          ? `3:1 ${config.position}, generated cantus in ${config.final}`
          : `${ORDINAL[species]} species ${config.position}, generated cantus in ${config.final}`;
    // the config as recorded: the profile is already on the score
    const recorded: Record<string, unknown> = { ...config };
    delete recorded.profile;
    return {
      cantus,
      difficulty: d,
      attempts: attempt,
      score: {
        ...score,
        title,
        context: {
          ...ctx,
          answer,
          provenance: {
            origin: "generated",
            generator: {
              id: GENERATOR_ID,
              version: GENERATOR_VERSION,
              seed: String(config.seed),
              config: recorded,
            },
            // first species: the clean answers counted; later species: the answer found
            verifiedSolutions: species === 1 ? d.clean : 1,
          },
        },
      },
    };
  }
  return null;
}

/** The CF findings of a cantus line, for tests and the library check. */
export function cantusFindings(final: Step, cf: readonly Pitch[]) {
  const s = cantusFixtureToScore({
    id: "check",
    description: "",
    final,
    cf: cf.map(pitchName).join(" "),
  });
  return analyse(s).findings;
}
