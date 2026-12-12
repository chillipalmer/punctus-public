/**
 * Recommendations from progress (Brief §20; docs/learn-section.md L4): the progress history
 * counts the learner's errors by rule, and each rule taught in a lesson points to that lesson.
 * A rule that no lesson teaches yet is listed in UNTAUGHT, so that a new rule must be placed in
 * one table or the other (learn.test.ts checks both against the rule table).
 */
import type { Progress } from "../persistence/progress";
import { findLesson } from "./content";

/** The lesson whose text and examples teach each rule. */
export const RULE_LESSON: Readonly<Record<string, string>> = {
  "MEL.INTERVAL.FORBIDDEN": "2.1",
  "MEL.REPEAT.TRIPLE": "2.1",
  "MEL.REPEAT.COUNT": "2.1",
  "MEL.STEPWISE.SHARE": "2.1",
  "MEL.LEAP.RECOVERY": "2.2",
  "MEL.LEAP.OUTLINE_NO_TURN": "2.2",
  "MEL.LEAP.CONSECUTIVE_SAME_DIR": "2.2",
  "MEL.LEAP.CONSECUTIVE_STRICT": "2.2",
  "MEL.LEAP.RUN": "2.2",
  "MEL.CLIMAX.REPEATED": "2.3",
  "MEL.CLIMAX.LEADING_TONE": "2.3",
  "MEL.RANGE.AMBITUS": "2.3",
  "MEL.OUTLINE.TRITONE": "2.4",
  "MEL.OUTLINE.DISSONANT": "2.2",
  "CF.END.STEP_DOWN": "3.1",
  "CF.CLIMAX.SINGLE": "3.2",
  "CF.CLIMAX.POSITION": "3.2",
  "CF.LEAP.COUNT": "3.2",
  "CF.SEQUENCE": "3.2",
  "CF.REPEAT": "3.2",
  "CF.VARIETY": "3.2",
  "CF.PITCH.DOMINANT": "3.2",
  "CP1.VERT.DISSONANCE": "4.1",
  "CP1.VERT.UNISON_INTERIOR": "4.1",
  "CP1.PROPORTION.PERFECT": "4.1",
  "CP1.OPEN.INTERVAL": "4.1",
  "CP1.CLOSE.INTERVAL": "4.1",
  "CP1.MOTION.SIMILAR_SHARE": "4.2",
  "CP1.IMPERFECT.RUN": "4.2",
  "CP1.PERFECT.SIMILAR": "4.3",
  "CP1.CAD.APPROACH": "4.4",
  "CP1.CAD.LEADING_TONE": "4.4",
  "CP1.CAD.PENULT_INTERVAL": "4.4",
  "CP2.RHYTHM.LAST_BAR": "5.1",
  "CP2.RHYTHM.REST": "5.1",
  "CP2.RHYTHM.WHOLE_NOTE": "5.1",
  "CP2.OPEN.INTERVAL": "5.1",
  "CP2.VERT.DOWNBEAT_DISSONANCE": "5.1",
  "CP2.CAD.PENULT_FIFTH": "5.1",
  "CP2.VERT.WEAK_DISSONANCE": "5.2",
  "CP2.PERFECT.ACCENTED": "5.3",
  "CP2.PERFECT.ACCENTED_DIRECT": "5.3",
  "CP2.VERT.UNISON_DOWNBEAT": "5.3",
  "CP2.UNISON.WEAK_EXIT": "5.3",
  "CP2.MEL.REPEAT": "5.3",
  "CP2.TERNARY.DISSONANT_BEAT": "5.4",
  "CP3.RHYTHM.LAST_BAR": "6.1",
  "CP3.RHYTHM.REST": "6.1",
  "CP3.RHYTHM.BAR": "6.1",
  "CP3.OPEN.INTERVAL": "6.1",
  "CP3.VERT.DOWNBEAT_DISSONANCE": "6.1",
  "CP3.VERT.THIRD_BEAT": "6.2",
  "CP3.VERT.WEAK_DISSONANCE": "6.2",
  "CP3.CAMBIATA.UP": "6.2",
  "CP3.PERFECT.NEAR": "6.3",
  "CP3.PERFECT.DOWNBEAT_RUN": "6.3",
  "CP3.VERT.UNISON_DOWNBEAT": "6.3",
  "CP3.MEL.REPEAT": "6.3",
  "CP3.MEL.SKIP_UP_FROM_ACCENTED": "6.3",
  "CP3.MEL.LOWER_THIRD_RECOVERY": "6.3",
  "CP3.MEL.LEAP_AFTER_RUN": "6.3",
  "CP4.RHYTHM.LAST_BAR": "7.1",
  "CP4.RHYTHM.REST": "7.1",
  "CP4.RHYTHM.OPEN_REST": "7.1",
  "CP4.RHYTHM.BAR": "7.1",
  "CP4.OPEN.INTERVAL": "7.1",
  "CP4.SYNC.BROKEN_RUN": "7.1",
  "CP4.SYNC.SHARE": "7.1",
  "CP4.MEL.REPEAT": "7.1",
  "CP4.VERT.WEAK_DISSONANCE": "7.2",
  "CP4.SUSP.UNPREPARED": "7.2",
  "CP4.SUSP.RESOLUTION": "7.2",
  "CP4.SUSP.KIND": "7.2",
  "CP4.SUSP.ALTERED": "7.2",
  "CP4.SUSP.CHAIN": "7.2",
  "CP4.SYNC.CONSONANT_SHARE": "7.2",
  "CP4.VERT.UNISON_STRUCK": "7.3",
  "CP4.PERFECT.SUSPENDED": "7.3",
  "CP4.PERFECT.WEAK_RUN": "7.3",
  "CP4.CAD.SUSPENSION": "7.3",
  "CP5.RHYTHM.VALUE": "8.1",
  "CP5.RHYTHM.BAR": "8.1",
  "CP5.RHYTHM.PLACE": "8.1",
  "CP5.RHYTHM.LAST_BAR": "8.1",
  "CP5.RHYTHM.REST": "8.1",
  "CP5.RHYTHM.OPEN_REST": "8.1",
  "CP5.RHYTHM.WHOLE": "8.1",
  "CP5.RHYTHM.SHORT_LONG": "8.1",
  "CP5.RHYTHM.UNIFORM": "8.1",
  "CP5.RHYTHM.REPEAT": "8.1",
  "CP5.TIE.VALUE": "8.1",
  "CP5.EIGHTH.COUNT": "8.1",
  "CP5.EIGHTH.MOTION": "8.1",
  "CP5.MEL.REPEAT": "8.1",
  "CP5.MEL.LEAP_FROM_QUARTER": "8.1",
  "CP5.VERT.DOWNBEAT_DISSONANCE": "8.2",
  "CP5.VERT.WEAK_DISSONANCE": "8.2",
  "CP5.VERT.THIRD_QUARTER": "8.2",
  "CP5.SUSP.RESOLUTION": "8.2",
  "CP5.SUSP.DECORATION": "8.2",
  "CP5.SUSP.EARLY_RESOLUTION": "8.2",
  "CP5.VERT.UNISON": "8.3",
  "CP5.PERFECT.ACCENTED": "8.3",
  "CP5.PERFECT.AFTERBEAT": "8.3",
  "CP5.OPEN.INTERVAL": "8.3",
  "CP5.CAD.SUSPENSION": "8.3",
  "LINK.REDUCE.FRAME_NOTE": "9.1",
  "LINK.ELABORATE.FRAME_KEPT": "9.2",
  "TN.VERT.DISSONANT": "10.1",
  "TN.VERT.FIFTH": "10.1",
  "TN.VERT.OCTAVE": "10.1",
  "TN.VERT.DOUBLED_LT": "10.1",
  "TN.VERT.DOUBLED_THIRD": "10.1",
  "TN.CROSSING": "10.1",
  "TN.PERFECT.DIM_TO_PERFECT": "10.1",
  "TN.MEL.REPEAT": "10.1",
  "TN.HARM.SIX_FOUR": "10.2",
  "TN.HARM.SIX_FOUR_LEAP": "10.2",
  "TN.HARM.SIX_FOUR_DEGREE": "10.2",
  "TN.HARM.MEDIANT_SIX": "10.2",
  "TN.HARM.RETROGRESSION": "10.2",
  "TN.HARM.HELD": "10.2",
  "TN.HARM.PIN": "10.2",
  "TN.HARM.NO_CHORD": "10.3",
  "TN.LT.RESOLUTION": "10.3",
  "TN.SEVENTH.RESOLUTION": "10.3",
  "TN.OPEN.TONIC": "10.3",
  "TN.CAD.FINAL": "10.3",
  "TN.CAD.DOMINANT": "10.3",
  "TN.CAD.APPROACH": "10.3",
  "TN.MEL.INTERVAL": "10.3",
  "TN.MINOR.SIX_SEVEN": "10.3",
  "TN.KEY.CHROMATIC": "10.3",
  "TN.CHROM.SPELLING": "10.4",
  "TN.CHROM.UNEXPLAINED": "10.4",
  "TN.CHROM.RESOLUTION": "10.4",
  "TN.CHROM.TARGET": "10.4",
  "TN.CROSS_RELATION": "10.4",
  "TN.MOD.PIVOT": "10.5",
  "TN.MOD.CADENCE": "10.5",
  "TN.MOD.CONFIRM": "10.5",
  "TN.MOD.PLAN": "10.5",
  "TN2.NHT.UNRESOLVED": "11.1",
  "TN2.BEAT.ESSENTIAL": "11.1",
  "TN2.PARALLEL": "11.1",
  "TN2.PARALLEL.OFFBEAT": "11.1",
  "TN2.PERFECT.DIRECT": "11.1",
  "TN2.MEL.STEP_LEAP": "11.1",
  "TN2.LINE.ARPEGGIO": "11.1",
  "TN2.MEL.LEAPS": "11.2",
  "TN2.MEL.LEAP_TURN": "11.2",
  "TN.SPACING.WIDE": "11.2",
  "TN2.MEL.ANTICIPATED": "11.3",
  "TN4.TIE.UNUSABLE": "12.1",
  "TN4.OFFBEAT.UNUSABLE": "12.1",
  "TN4.TIE.BROKEN": "12.1",
  "TN4.SUSP.AVOIDED": "12.2",
  "TN4.SUSP.FOUR_FIVE": "12.2",
  "TN4.SUSP.MINOR_NINTH": "12.2",
  "TN4.RETARDATION": "12.2",
  "TN4.ANTICIPATION.CHAIN": "12.3",
  "TN4.PARALLEL": "12.3",
  "TND.BASIS": "12.4",
  "TND.TIE.UNUSABLE": "12.4",
  "TND.NHT.CLASH": "12.4",
  "TND.PARALLEL": "12.4",
  "TND.PULSE.GAP": "12.4",
  "TND.RHYTHM.SNAP": "12.4",
  "TND.TIE.LONGER": "12.4",
  "TND.ALTERNATION": "12.4",
  "TND.UNDIVIDED": "12.4",
  "TNF.RHYTHM.OFFBEAT": "11.6",
  "TNF.RHYTHM.SQUARE": "11.6",
  "TNF.STALL": "11.6",
  "TNF.VARIETY": "11.6",
};

/** Rules no lesson teaches yet. Each needs a lesson before it can be recommended. */
export const UNTAUGHT: readonly string[] = [
  "CF.CADENCE.CROSS",
  "CF.END.LEAP_BEFORE",
  "CF.ENDS.SAME_OCTAVE",
  "CF.ENDS.TONIC",
  "CF.INTERVAL",
  "CF.LEAP.TURN",
  "CF.RANGE",
  "CP1.BATTUTA",
  "CP1.CLIMAX.COINCIDENT",
  "CP1.CROSSING.EXTENDED",
  "CP1.CROSS_RELATION.CHROMATIC",
  "CP1.CROSS_RELATION.TRITONE",
  "CP1.LEAP.SIMULTANEOUS",
  "CP1.MODE.CHROMATIC",
  "CP1.MODE.FICTA_NONCADENTIAL",
  "CP1.OVERLAP",
  "CP1.PERFECT.CONSECUTIVE_CONTRARY",
  "CP1.PERFECT.LEAP_INTO_OCTAVE",
  "CP1.SPACING.SUSTAINED",
  "CP1.SPACING.TWELFTH",
  "CP1.SPACING.WIDE",
  "CP1.UNISON.LEFT_BY_SKIP",
  "CP2.DOWNBEAT.SAME_RUN",
  "CP2.MEL.LEAP_ACROSS_BAR",
  "CP2.PERFECT.AFTERBEAT",
  "DR.REDUCE.BASIS_NOTE",
  "DR.REDUCE.CHORD",
  "LESSON.NO_CROSSING",
  "MEL.FLAT.MIXED",
  "MEL.LEADING_TONE.SKIP_UP",
];

export interface Recommendation {
  lessonId: string;
  title: string;
  /** The rules behind it, most frequent first, with how often each went wrong. */
  rules: { ruleId: string; count: number }[];
  count: number;
}

/**
 * The lessons for the learner's most frequent errors, summed over every exercise and attempt,
 * most errors first (ties: the earlier lesson). At most `limit` lessons.
 */
export function recommend(p: Progress, limit = 3): Recommendation[] {
  const errors = new Map<string, number>();
  for (const e of p.exercises)
    for (const r of e.errors) errors.set(r.ruleId, (errors.get(r.ruleId) ?? 0) + r.count);
  const byLesson = new Map<string, Recommendation>();
  for (const [ruleId, count] of errors) {
    const lessonId = RULE_LESSON[ruleId];
    const lesson = lessonId ? findLesson(lessonId) : undefined;
    if (!lesson) continue;
    const r = byLesson.get(lesson.id) ?? {
      lessonId: lesson.id,
      title: lesson.title,
      rules: [],
      count: 0,
    };
    r.rules.push({ ruleId, count });
    r.count += count;
    byLesson.set(lesson.id, r);
  }
  const order = (id: string) => id.split(".").map(Number);
  return [...byLesson.values()]
    .map((r) => ({
      ...r,
      rules: r.rules.sort((a, b) => b.count - a.count || a.ruleId.localeCompare(b.ruleId)),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const [x, y] = [order(a.lessonId), order(b.lessonId)];
      return (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0);
    })
    .slice(0, limit);
}
