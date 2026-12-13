/**
 * Explanations per rule (Brief §15, mvp-plan M4): a name, the message for one finding, why the
 * rule exists, and where it comes from. Every citation and claim type is copied from
 * docs/counterpoint-rulebook.md; the "why" text paraphrases the sources rather than quoting the
 * modern editions. A test fails if a rule has no entry here.
 */
import { interval, melodic, motion, type Interval } from "../music/intervals";
import type { Pitch } from "../music/pitch";
import type { Finding } from "../counterpoint/types";
import type { Score, Voice } from "../model/types";
import { spokenInterval } from "../editor/describe";
import { EXPLANATIONS2, MESSAGES2, viewOf2 } from "./second";
import { EXPLANATIONS3, MESSAGES3, viewOf3 } from "./third";
import { EXPLANATIONS4, MESSAGES4, viewOf4 } from "./fourth";
import { EXPLANATIONS5, MESSAGES5, viewOf5 } from "./fifth";
import { EXPLANATIONS_LINK } from "./link";
import { EXPLANATIONS_TN } from "./tonal";
import { EXPLANATIONS_TN2 } from "./tonalFlorid";
import { EXPLANATIONS_TN4 } from "./tonalFourth";
import { EXPLANATIONS_TND } from "./tonalDivided";
import { EXPLANATIONS_SU } from "./suspensions";
import { EXPLANATIONS_TML } from "./tonalMelody";
import { EXPLANATIONS_TSQ, LICENSED_NOTE } from "./tonalSequence";
import { EXPLANATIONS_TV } from "./taskVariety";
import { EXPLANATIONS_T3K } from "./threeKennan";
import { EXPLANATIONS_3V } from "./three";
import { EXPLANATIONS_4V } from "./four";

/** Claim types (source-review.md §1). */
export type Claim = "S" | "S-ed" | "S-ex" | "E" | "I" | "P";

export const CLAIM_LABEL: Record<Claim, string> = {
  S: "stated by the author",
  "S-ed": "editor's note",
  "S-ex": "shown in the author's examples",
  E: "teaching convention, not in these sources",
  I: "Punctus's reading of the source",
  P: "Punctus default (a teacher can change it)",
};

export interface Source {
  cite: string;
  claim: Claim;
}

/** What a message can read about the score at a finding's bars. */
export interface View {
  readonly bars: readonly [number, number];
  readonly detail: string;
  readonly case: string | undefined;
  /** The counterpoint's note in a 1-based bar. */
  cpt(bar: number): Pitch | null;
  cf(bar: number): Pitch | null;
  /** "perfect fifth" between the voices in a bar. */
  vertical(bar: number): string;
  /** Motion from bar to bar+1: "parallel", "similar", … */
  motionInto(bar: number): string;
  /** The counterpoint's melodic interval from bar to bar+1: "a perfect fifth up". */
  move(bar: number): string;
  /** "below" or "above": where the counterpoint is written. */
  position: "above" | "below";
}

export interface Explanation {
  /** Short name used in lists and markers. */
  title: string;
  message: (v: View) => string;
  why: string;
  sources: Source[];
}

const ACC: Record<number, string> = { [-2]: "𝄫", [-1]: "♭", 0: "", 1: "♯", 2: "𝄪" };
/** "C♯5". */
export const shownPitch = (p: Pitch | null): string =>
  p ? `${p.step}${ACC[p.alter] ?? ""}${p.octave}` : "an empty bar";

const S = (cite: string): Source => ({ cite, claim: "S" });
const Sed = (cite: string): Source => ({ cite, claim: "S-ed" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });
const P = (cite: string): Source => ({ cite, claim: "P" });

const FUX = "Fux, trans. Mann (1965)";
const FUX_LATIN = "Fux, Gradus ad Parnassum (1725)";

const range = (v: View) =>
  v.bars[0] === v.bars[1] ? `Bar ${v.bars[0]}` : `Bars ${v.bars[0]}–${v.bars[1]}`;
const pair = (v: View) => `Bars ${v.bars[0]}–${v.bars[0] + 1}`;

export const EXPLANATIONS: Record<string, Explanation> = {
  // 3.2 verticals
  "CP1.VERT.DISSONANCE": {
    title: "Dissonance",
    message: (v) =>
      `${range(v)}: a ${v.vertical(v.bars[0])} is a dissonance. In first species every interval must be a unison, third, fifth, sixth or octave (or a compound of them).`,
    why: "First species uses consonances only; dissonance arrives in the later species. In two voices the fourth also counts as a dissonance.",
    sources: [S(`${FUX} p.27`), Sed("Mann n.1 p.20")],
  },
  "CP1.VERT.UNISON_INTERIOR": {
    title: "Unison inside the line",
    message: (v) =>
      `${range(v)}: the voices meet on a unison. A unison belongs only at the beginning or the end.`,
    why: "Inside the exercise a unison makes the two voices too hard to hear as two.",
    sources: [S(`${FUX} p.38`)],
  },
  "CP1.SPACING.WIDE": {
    title: "Voices far apart",
    message: (v) =>
      `${range(v)}: the voices are a ${v.vertical(v.bars[0])} apart, more than two octaves.`,
    why: "Close spacing sounds balanced; two voices normally stay within two octaves.",
    sources: [Sed("Mann n.10 p.36"), S("Kennan p.38")],
  },
  "CP1.SPACING.SUSTAINED": {
    title: "Wide spacing that lasts",
    message: (v) =>
      `${range(v)}: the voices stay more than a tenth apart for several notes in a row.`,
    why: "Wider spacing is fine for a moment, for the sake of a good line, but normal spacing should come back soon. The limit of two notes is Punctus's choice; the textbooks give no number.",
    sources: [
      S("Jeppesen p.112 rule 5"),
      S("S&S p.19"),
      P("two notes: Open Music Theory and the RWU open textbook"),
    ],
  },
  "CP1.SPACING.TWELFTH": {
    title: "Wider than a twelfth",
    message: (v) =>
      `${range(v)}: the voices are a ${v.vertical(v.bars[0])} apart, wider than a twelfth.`,
    why: "Some teachers never let two voices go beyond a twelfth. This check is off unless your teacher switches it on.",
    sources: [S("Gauldin 16c p.29"), P("profile option spacing_max_twelfth")],
  },
  "LESSON.NO_CROSSING": {
    title: "Voices cross",
    message: (v) =>
      `${range(v)}: the counterpoint, written ${v.position} the cantus, sounds on the other side of it. This exercise asks you to keep the voices uncrossed.`,
    why: "Crossing is allowed in the style, but early lessons keep the voices apart so that each line is easy to follow.",
    sources: [S(`${FUX} p.36`), S("S&S p.19"), S("Kennan p.38")],
  },

  // 3.3 motion
  "CP1.PERFECT.SIMILAR": {
    title: "Parallel or direct perfect consonance",
    message: (v) => {
      const b = v.bars[0];
      const into = v.vertical(b + 1);
      const parallel = v.detail.startsWith("parallel");
      return parallel
        ? `${pair(v)}: both voices move the same way from a ${v.vertical(b)} to a ${into}. Parallel perfect consonances make the two lines sound like one.`
        : `${pair(v)}: both voices move the same way into a ${into}. A perfect consonance must be reached by contrary or oblique motion.`;
    },
    why: "Perfect consonances are approached only by contrary or oblique motion. Parallel fifths and octaves take away the voices' independence, and direct (hidden) ones still stand out.",
    sources: [
      S(`${FUX_LATIN} p.42`),
      S(`${FUX} pp.30, 32–33`),
      Sed("Mann n.2 p.21"),
      S("Kennan pp.20–21"),
    ],
  },
  "CP1.PERFECT.CONSECUTIVE_CONTRARY": {
    title: "Consecutive perfects by contrary motion",
    message: (v) =>
      `${pair(v)}: a ${v.vertical(v.bars[0])} followed by a ${v.vertical(v.bars[0] + 1)} in contrary motion. Your teacher's settings count this as consecutive perfects.`,
    why: "Fux allows one perfect consonance to follow another by contrary motion, so this is off by default. Some teachers do not accept it.",
    sources: [
      S(`${FUX_LATIN} p.42`),
      Sex(`${FUX} Fig.11`),
      P("profile option consecutive_perfect_contrary"),
    ],
  },
  "CP1.PERFECT.LEAP_INTO_OCTAVE": {
    title: "Skip into an octave or unison",
    message: (v) =>
      v.case === "cantus"
        ? `${pair(v)}: the voices close in on a ${v.vertical(v.bars[0] + 1)} with a skip in the cantus. Since the cantus is fixed, this is tolerated.`
        : `${pair(v)}: the counterpoint skips (${v.move(v.bars[0])}) as the voices close in on a ${v.vertical(v.bars[0] + 1)}.`,
    why: "Reaching an octave or unison by a skip from a wider interval is not tolerated. When only the fixed cantus skips, Punctus reads it as allowed.",
    sources: [S(`${FUX} p.38 Figs.19–20`), I("cantus skip tolerated, by analogy with p.39")],
  },
  "CP1.UNISON.LEFT_BY_SKIP": {
    title: "Unison left by a skip",
    message: (v) =>
      v.case === "cantus"
        ? `${pair(v)}: the cantus leaves the unison by a skip. That is tolerated.`
        : `${pair(v)}: the counterpoint leaves the unison by a skip (${v.move(v.bars[0])}).`,
    why: "Moving from a unison to another consonance by a skip is bad in itself, unless the skip is in the cantus.",
    sources: [S(`${FUX} p.39`)],
  },
  "CP1.BATTUTA": {
    title: "Beaten octave (battuta)",
    message: (v) =>
      `${pair(v)}: a tenth moves to an octave, the upper voice stepping down and the lower voice stepping up.`,
    why: "Fux leaves this progression to the student's discretion; some teachers forbid it. Punctus only points it out.",
    sources: [S(`${FUX} pp.37–38`), Sed("Mann n.14")],
  },
  "CP1.CROSS_RELATION.CHROMATIC": {
    title: "False relation",
    message: (v) =>
      `${pair(v)}: one voice has ${v.detail.split("/")[0] ?? ""} and the other answers with ${v.detail.split("/")[1] ?? ""}, the same letter with a different accidental.`,
    why: "A note in one voice followed by its chromatic alteration in the other voice makes a harsh relation.",
    sources: [S(`${FUX} p.39`)],
  },
  "CP1.CROSS_RELATION.TRITONE": {
    title: "Tritone across the voices",
    message: (v) =>
      `${pair(v)}: a tritone sounds between the voices across the barline (mi against fa).`,
    why: "This relation is treated less strictly; Fux's own approved examples contain it, so Punctus only notes it.",
    sources: [Sed("Mann n.9 p.35"), Sex(`${FUX} Figs.5, 14`)],
  },
  "CP1.IMPERFECT.RUN": {
    title: "Too many parallel thirds or sixths",
    message: (v) =>
      `${range(v)}: the same imperfect interval moves in parallel ${v.detail.split(" ")[0] ?? ""} times in a row.`,
    why: "Parallel thirds or sixths are good, but more than three or four in a row take away the lines' independent shape. Punctus uses the stricter limit of three.",
    sources: [Sed("Mann n.2 p.21"), S("Kennan p.37"), P("max_parallel_imperfect_run = 3")],
  },
  "CP1.MOTION.SIMILAR_SHARE": {
    title: "Mostly similar motion",
    message: (v) =>
      `More than half of the moves are similar or parallel (${v.detail.split(" ")[0] ?? ""}). Try more contrary and oblique motion.`,
    why: "Contrary and oblique motion should be used as often as possible.",
    sources: [S(`${FUX} p.27`)],
  },
  "CP1.PROPORTION.PERFECT": {
    title: "Too many perfect consonances",
    message: (v) =>
      `Inside the exercise there are as many perfect consonances as imperfect ones or more (${v.detail}).`,
    why: "More imperfect than perfect consonances should be used; the ends, which must be perfect, are not counted.",
    sources: [S(`${FUX} p.28`)],
  },
  "CP1.CROSSING.EXTENDED": {
    title: "Long voice crossing",
    message: (v) => `${range(v)}: the voices stay crossed for a long stretch.`,
    why: "Crossing is allowed and can be valuable, but a long crossing makes the lines harder to follow.",
    sources: [
      Sex(`${FUX} p.36 Fig.14`),
      S("Jeppesen p.113 n.3"),
      S("Gauldin 16c pp.27, 29"),
      S("Belkin p.26"),
    ],
  },
  "CP1.CLIMAX.COINCIDENT": {
    title: "Both voices peak together",
    message: (v) => `${range(v)}: both voices reach their highest note at the same time.`,
    why: "Lines with independent high points sound more independent; a shared peak suggests something special is happening.",
    sources: [S("Belkin p.10"), S("Kennan p.20")],
  },
  "CP1.OVERLAP": {
    title: "Voices overlap",
    message: (v) =>
      `${pair(v)}: one voice moves past the note the other voice just had, without crossing it.`,
    why: "When one voice moves beyond the other voice's previous note, the lines become hard to tell apart.",
    sources: [S("S&S p.19"), I("detection by pitch")],
  },
  "CP1.LEAP.SIMULTANEOUS": {
    title: "Both voices skip the same way",
    message: (v) =>
      `${pair(v)}: both voices skip in the same direction, and one skip is larger than a fourth.`,
    why: "When both voices skip in the same direction, neither should skip more than a fourth (an octave is the exception).",
    sources: [S("Jeppesen p.112 rule 7"), S("S&S p.19"), S("Gauldin 18c p.45")],
  },

  // 3.4 anchored
  "CP1.OPEN.INTERVAL": {
    title: "Opening interval",
    message: (v) =>
      v.position === "above"
        ? `Bar 1: a ${v.vertical(1)}. Above the cantus, begin on a unison, fifth or octave.`
        : `Bar 1: a ${v.vertical(1)}. Below the cantus, begin on a unison or octave; a fifth below would put the music in another mode.`,
    why: "The beginning must be a perfect consonance and must establish the mode.",
    sources: [S(`${FUX} pp.28, 31`), Sex(`${FUX} Figs.14, 21`)],
  },
  "CP1.CLOSE.INTERVAL": {
    title: "Closing interval",
    message: (v) =>
      `Last bar: a ${v.vertical(v.bars[0])}. End on an octave or unison (or the perfect consonances your teacher allows).`,
    why: "The end must be a perfect consonance. Punctus asks for the octave or unison, as in all of Fux's two-voice examples, because the final must confirm the mode.",
    sources: [
      S(`${FUX} pp.28, 31`),
      Sex(`${FUX} Figs.5, 6, 11–15, 21–23`),
      I("octave or unison only"),
    ],
  },
  "CP1.CAD.PENULT_INTERVAL": {
    title: "Interval before the last bar",
    message: (v) =>
      `Bar ${v.bars[0]}: a ${v.vertical(v.bars[0])}. With the cantus ${v.position === "above" ? "below" : "above"}, the next-to-last bar needs a ${v.position === "above" ? "major sixth" : "minor third"} (or its compound).`,
    why: "The cadence is a major sixth opening to the octave when the cantus is below, or a minor third closing to the unison when it is above.",
    sources: [S(`${FUX} p.28`), I("compounds accepted")],
  },
  "CP1.CAD.APPROACH": {
    title: "Final reached by a skip",
    message: (v) =>
      `${pair(v)}: the counterpoint moves ${v.move(v.bars[0])} into the final. Approach it by step.`,
    why: "At the cadence the counterpoint moves by step into the final.",
    sources: [I(`follows from ${FUX} p.28 and Mann n.2 p.28 (degree 7 to 1)`)],
  },
  "CP1.CAD.LEADING_TONE": {
    title: "Leading tone not raised",
    message: (v) =>
      `Bar ${v.bars[0]}: raise ${shownPitch(v.cpt(v.bars[0]))} to make a leading tone.`,
    why: "In the D, G and A modes the seventh degree is raised at the cadence.",
    sources: [Sed("Mann n.2 p.28")],
  },

  // 3.5 melody
  "MEL.INTERVAL.FORBIDDEN": {
    title: "Forbidden melodic interval",
    message: (v) =>
      `${pair(v)}: the counterpoint moves ${v.move(v.bars[0])}, which is not a singable leap in this style.`,
    why: "Allowed moves are steps, thirds, the fourth, fifth and octave, and the ascending minor sixth. Augmented and diminished intervals, the major sixth, sevenths, the descending minor sixth and anything larger than an octave are forbidden.",
    sources: [S(`${FUX} pp.35, 37, 79`), Sed("Mann n.1")],
  },
  "MEL.REPEAT.TRIPLE": {
    title: "Note repeated twice",
    message: (v) => `${range(v)}: the counterpoint has the same note three times in a row.`,
    why: "A repeated note is occasional, and the same note is not repeated more than once.",
    sources: [Sed("Mann n.3 p.29")],
  },
  "MEL.REPEAT.COUNT": {
    title: "Too many repeated notes",
    message: (v) =>
      `The counterpoint repeats a note ${v.detail.split(" ")[0] ?? ""} times. Keep repetitions to two at most.`,
    why: "Repetition should be occasional; Fux's own Fig.5 has two.",
    sources: [Sed("Mann n.3 p.29"), P("max_repetitions_total = 2")],
  },
  "MEL.LEAP.RECOVERY": {
    title: "Large leap not recovered",
    message: (v) => `${range(v)}: after ${v.move(v.bars[0])}, the line does not turn back.`,
    why: "After a large leap (a fifth or more) the line should turn in the opposite direction.",
    sources: [Sed("Mann n.1"), S("Kennan p.15")],
  },
  "MEL.LEAP.CONSECUTIVE_SAME_DIR": {
    title: "Two skips the same way",
    message: (v) =>
      `${range(v)}: two skips in the same direction that do not outline a triad or split an octave.`,
    why: "Avoid successive skips in one direction unless they outline one chord (a major or minor triad, or a fourth and fifth filling an octave).",
    sources: [Sed("Mann n.1"), S("S&S pp.6–7"), S("Kennan pp.14–15"), S("Gauldin 16c p.18")],
  },
  "MEL.LEAP.OUTLINE_NO_TURN": {
    title: "No turn after a double skip",
    message: (v) =>
      `${range(v)}: after two skips outlining a chord, the line keeps going the same way.`,
    why: "After a double leap the line almost always changes direction; Fux's cantus do so every time.",
    sources: [S("Gauldin 16c p.18"), Sex(`${FUX_LATIN} pp.52–53`)],
  },
  "MEL.LEAP.CONSECUTIVE_STRICT": {
    title: "Double skip larger than two thirds",
    message: (v) =>
      `${range(v)}: two skips in one direction larger than two thirds. Your teacher's settings allow only thirds here.`,
    why: "A strict reading allows only skips of a third to continue in the same direction. It is off unless your teacher switches it on.",
    sources: [S("S&S pp.6–7"), P("profile option double_leap_strict")],
  },
  "MEL.LEAP.RUN": {
    title: "Three skips in a row",
    message: (v) => `${range(v)}: three skips in a row. Mix in some steps.`,
    why: "Avoid more than two consecutive leaps.",
    sources: [S("S&S p.7")],
  },
  "MEL.STEPWISE.SHARE": {
    title: "More skips than steps",
    message: (v) =>
      `More than half of the counterpoint's moves are skips (${v.detail.split(" ")[0] ?? ""}).`,
    why: "Steps are the vocal norm and skips act as accents, so a good line balances them.",
    sources: [S("Kennan p.20"), S("Belkin p.8")],
  },
  "MEL.OUTLINE.TRITONE": {
    title: "Stepwise tritone",
    message: (v) =>
      `${range(v)}: the line runs by step through a tritone (${v.detail.replace("..", " to ")}) and then turns.`,
    why: "A tritone filled in by step is avoided unless the line keeps going by step in the same direction.",
    sources: [Sed("Mann n.9 p.35")],
  },
  "MEL.FLAT.MIXED": {
    title: "B-flat and B-natural close together",
    message: (v) => `${range(v)}: the line has ${v.detail} within a few notes.`,
    why: "B-flat is an occasional correction of the tritone with F, not a second colour for B. Moving between B-flat and B-natural within a few notes sounds chromatic, which this style avoids.",
    sources: [S("Fux/Mann p.54"), S("Gauldin 16c p.19"), P("the window of four notes")],
  },
  "MEL.OUTLINE.DISSONANT": {
    title: "Dissonant outline",
    message: (v) =>
      `${range(v)}: the line's turning points (${v.detail.split(" (")[0]?.replace("..", " to ") ?? ""}) outline a dissonant interval.`,
    why: "The first and last notes of a motion in one direction should not form a dissonance, which this style cannot resolve. The diminished fifth is exempt, as in Fux's Fig.14.",
    sources: [S("S&S pp.7–8"), S("Gauldin 16c p.19"), I("which intervals count; d5 exempt")],
  },
  "MEL.LEADING_TONE.SKIP_UP": {
    title: "Leading tone reached by a skip up",
    message: (v) =>
      `${pair(v)}: the counterpoint skips up to the leading tone. A step, or a skip down of a third, is better.`,
    why: "It is not so good to approach the leading tone by an ascending skip; a descending third is fine.",
    sources: [S("Jeppesen p.111")],
  },
  "MEL.CLIMAX.LEADING_TONE": {
    title: "High point on the leading tone",
    message: (v) =>
      `Bar ${v.bars[0]}: the counterpoint's highest note is the leading tone, which wants to move on to the final.`,
    why: "The listener expects the leading tone to continue to the tonic, so it makes an unsatisfying high point.",
    sources: [S("S&S p.8"), I("applied to the counterpoint")],
  },
  "MEL.RANGE.AMBITUS": {
    title: "Range too wide",
    message: (v) =>
      `The counterpoint spans ${v.detail}, ${v.case === "extreme" ? "more than a twelfth" : "more than a tenth"}.`,
    why: "A line stays within the five lines of its clef, and lines tend to stay within a twelfth. The thresholds are Punctus defaults.",
    sources: [
      S(`${FUX} p.79`),
      S("Kennan p.11"),
      P("ambitus_warn_semis 16, ambitus_error_semis 19"),
    ],
  },
  "MEL.CLIMAX.REPEATED": {
    title: "High point reached more than once",
    message: () =>
      "The counterpoint reaches its highest note more than once. A single high point gives the line a clearer shape.",
    why: "If you want a climax, avoid returning to the same high point.",
    sources: [
      S("Kennan p.7"),
      Sex(`${FUX} Fig.5 touches its high point twice, so this is only a suggestion`),
    ],
  },

  // 3.6 mode
  "CP1.MODE.CHROMATIC": {
    title: "Note outside the mode",
    message: (v) => `Bar ${v.bars[0]}: ${shownPitch(v.cpt(v.bars[0]))} leaves the mode.`,
    why: "Apart from B♭ and the raised leading tone at the cadence, an alteration leaves the diatonic system.",
    sources: [S(`${FUX} p.34`)],
  },
  "CP1.MODE.FICTA_NONCADENTIAL": {
    title: "Sharp before the cadence",
    message: (v) =>
      `Bar ${v.bars[0]}: ${shownPitch(v.cpt(v.bars[0]))} is raised outside the cadence.`,
    why: "Sharps on C, F or G are generally kept for the cadence, though accepted when they support a rising line.",
    sources: [S(`${FUX} p.39`)],
  },

  // 3.7 cantus
  "CF.ENDS.TONIC": {
    title: "Cantus must start and end on the final",
    message: () => "The cantus must begin and end on the final of the mode.",
    why: "The ends establish and confirm the mode.",
    sources: [S("S&S p.9"), Sex("Fux's cantus firmi")],
  },
  "CF.ENDS.SAME_OCTAVE": {
    title: "Cantus ends in another octave",
    message: () => "The first and last notes of the cantus must be the same pitch.",
    why: "The cantus returns to where it began.",
    sources: [S("S&S p.9"), Sex("Fux's cantus firmi")],
  },
  "CF.END.STEP_DOWN": {
    title: "Cantus must end by step down",
    message: (v) => `${range(v)}: the cantus must reach the final by a descending step.`,
    why: "The cantus closes by stepping down to the final.",
    sources: [Sex(`${FUX} Figs.5, 14`), I("needed by the cadence intervals")],
  },
  "CF.END.LEAP_BEFORE": {
    title: "Leap before the cadence",
    message: (v) => `${range(v)}: the cantus leaps more than a third into its next-to-last note.`,
    why: "The approach to the cadence stays smooth.",
    sources: [S("S&S p.9")],
  },
  "CF.RANGE": {
    title: "Cantus range too wide",
    message: () => "The cantus spans more than a tenth.",
    why: "A cantus stays within a modest, singable range.",
    sources: [S("S&S p.4")],
  },
  "CF.CLIMAX.SINGLE": {
    title: "Cantus high point repeated",
    message: () => "The cantus reaches its highest note more than once.",
    why: "A cantus has a single high point.",
    sources: [S("S&S p.5"), S("Jeppesen p.110")],
  },
  "CF.REPEAT": {
    title: "Repeated note in the cantus",
    message: (v) => `${range(v)}: the cantus repeats a note.`,
    why: "A cantus does not repeat notes.",
    sources: [S("S&S p.8")],
  },
  "CF.INTERVAL": {
    title: "Forbidden interval in the cantus",
    message: (v) => `${range(v)}: this move is not allowed in a cantus.`,
    why: "A cantus moves only by seconds, thirds, fourths, fifths, sixths or the octave.",
    sources: [S("S&S p.4")],
  },
  "CF.LEAP.TURN": {
    title: "Cantus leap not recovered",
    message: (v) => `${range(v)}: after a leap the cantus keeps going the same way.`,
    why: "After a leap larger than a third the line turns back, unless the skips outline a chord.",
    sources: [S("S&S pp.6–7"), S("Kennan p.15"), S("Gauldin 16c p.18"), S("Gauldin 18c p.42")],
  },
  "CF.LEAP.COUNT": {
    title: "Number of leaps",
    message: (v) => `The cantus has ${v.detail}; two to four is the norm.`,
    why: "A cantus is mostly stepwise with a few leaps.",
    sources: [S("S&S p.6")],
  },
  "CF.PITCH.DOMINANT": {
    title: "One pitch too often",
    message: () => "One pitch appears more than three times in the cantus.",
    why: "A cantus uses its pitches evenly.",
    sources: [S("S&S p.8"), P("threshold of three")],
  },
  "CF.SEQUENCE": {
    title: "Sequence in the cantus",
    message: (v) => `${range(v)}: two notes alternate (x y x y).`,
    why: "A cantus avoids repeating patterns.",
    sources: [S("S&S p.9"), S("Jeppesen p.111")],
  },
  "CF.CLIMAX.POSITION": {
    title: "High point at an edge",
    message: (v) => `Bar ${v.bars[0]}: the high point comes too near the beginning or end.`,
    why: "The high point belongs inside the line.",
    sources: [I("S&S p.5")],
  },
  "CF.VARIETY": {
    title: "Too few pitches",
    message: () => "The cantus uses fewer than five different pitches.",
    why: "A cantus needs some variety.",
    sources: [I("S&S p.8; Gauldin 16c p.19"), P("threshold of five")],
  },
  "CF.CADENCE.CROSS": {
    title: "Unraised seventh before the cadence",
    message: (v) =>
      `Bar ${v.bars[0]}: this natural seventh would clash with the counterpoint's raised seventh in the next bar.`,
    why: "It would make a false relation with the leading tone at the cadence.",
    sources: [I("derived from CP1.CROSS_RELATION.CHROMATIC")],
  },
};

/** Builds the view a message reads. */
export function viewOf(score: Score, f: Finding): View {
  const cantus = score.voices.find((v) => v.role === "cantus") as Voice | undefined;
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  const noteIn = (v: Voice | undefined, bar: number): Pitch | null => {
    const e = v?.events[bar - 1];
    return e?.kind === "note" ? e.pitch : null;
  };
  const position = score.voices[0]?.role === "counterpoint" ? "above" : "below";
  return {
    bars: f.bars,
    detail: String(f.message.args.detail ?? ""),
    case: f.case,
    position,
    cpt: (b) => noteIn(cpt, b),
    cf: (b) => noteIn(cantus, b),
    vertical: (b) => {
      const a = noteIn(cpt, b);
      const c = noteIn(cantus, b);
      return a && c ? spokenInterval(interval(a, c)) : "missing interval";
    },
    motionInto: (b) => {
      const [a1, a2, c1, c2] = [
        noteIn(cpt, b),
        noteIn(cpt, b + 1),
        noteIn(cantus, b),
        noteIn(cantus, b + 1),
      ];
      return a1 && a2 && c1 && c2 ? motion(c1, a1, c2, a2) : "unknown";
    },
    move: (b) => {
      const a = noteIn(cpt, b);
      const c = noteIn(cpt, b + 1);
      if (!a || !c) return "a missing note";
      const m = melodic(a, c);
      if (m.direction === 0) return "nowhere (a repeated note)";
      return `${articled(spokenInterval(m))} ${m.direction > 0 ? "up" : "down"}`;
    },
  };
}

const articled = (s: string) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);

// "a augmented" → "an augmented"
const fixArticles = (text: string) => text.replace(/\b([aA]) (?=[aeio]|u(?!ni))/g, "$1n ");

/** A rule's short name, from whichever table explains it. */
export const ruleTitle = (id: string): string =>
  EXPLANATIONS[id]?.title ??
  EXPLANATIONS_3V[id]?.title ??
  EXPLANATIONS_TN[id]?.title ??
  EXPLANATIONS_TN2[id]?.title ??
  EXPLANATIONS_TN4[id]?.title ??
  EXPLANATIONS_TND[id]?.title ??
  EXPLANATIONS_T3K[id]?.title ??
  EXPLANATIONS_TML[id]?.title ??
  EXPLANATIONS_SU[id]?.title ??
  EXPLANATIONS_TSQ[id]?.title ??
  EXPLANATIONS_TV[id]?.title ??
  id;

export function explain(
  score: Score,
  f: Finding,
): { title: string; text: string; ex: Explanation } {
  const tsq = EXPLANATIONS_TSQ[f.ruleId];
  if (tsq) {
    const v = viewOf(score, f);
    const text = tsq.message(v);
    return {
      title: tsq.title,
      text: score.context?.melody ? text.replace(/^Beat/, "Note") : text,
      ex: tsq,
    };
  }
  const r = explainRule(score, f);
  return f.message.args.licensed ? { ...r, text: r.text + LICENSED_NOTE } : r;
}

function explainRule(score: Score, f: Finding): { title: string; text: string; ex: Explanation } {
  const link = EXPLANATIONS_LINK[f.ruleId];
  if (link) return { title: link.title, text: String(f.message.args.detail), ex: link };
  // the suspension exercises' own checks, in any texture (rulebook-tonal-suspensions.md)
  const su = EXPLANATIONS_SU[f.ruleId];
  if (su) return { title: su.title, text: fixArticles(su.message(viewOf(score, f))), ex: su };
  // the task-variety checks (rulebook-tonal-task-variety.md)
  const tv = EXPLANATIONS_TV[f.ruleId];
  if (tv) return { title: tv.title, text: tv.message(viewOf(score, f)), ex: tv };
  if (score.voices.length === 3 || score.voices.length === 4) return explain3(score, f);
  if (score.context?.melody !== undefined) {
    // a single melodic line: findings point at struck notes
    const ex = EXPLANATIONS_TML[f.ruleId];
    if (ex) return { title: ex.title, text: fixArticles(ex.message(viewOf(score, f))), ex };
  }
  if (score.frame.kind === "key" && (score.context?.species ?? 1) === 1) {
    // a tonal exercise: one note per beat, so the shared rules' bars are beats
    const tn = EXPLANATIONS_TN[f.ruleId];
    const ex = tn ?? EXPLANATIONS[f.ruleId];
    if (ex) {
      const text = fixArticles(ex.message(viewOf(score, f)));
      return {
        title: ex.title,
        text: tn
          ? text
          : text.replace(
              /^(Last )?[Bb]ar(s?)\b/,
              (_, last: string | undefined, s: string) => `${last ? "Last b" : "B"}eat${s}`,
            ),
        ex,
      };
    }
  }
  if (score.frame.kind === "key" && score.context?.species === "mixed") {
    // divided activity: both voices move; name the voice a finding is about
    const ex =
      EXPLANATIONS_TND[f.ruleId] ??
      EXPLANATIONS_TN4[f.ruleId] ??
      EXPLANATIONS_TN2[f.ruleId] ??
      EXPLANATIONS_TN[f.ruleId];
    if (ex) {
      const only = f.span.voices.length === 1 ? f.span.voices[0] : undefined;
      const idx = score.voices.findIndex((v) => v.id === only);
      const who = idx === 0 ? "upper voice" : idx === 1 ? "lower voice" : null;
      let text = fixArticles(ex.message(viewOf(score, f)));
      if (who)
        text = text
          .replace(/^(Beats? [\d–]+):/, `$1, ${who}:`)
          .replaceAll("the counterpoint", `the ${who}`)
          .replaceAll("the tied note in the bass", "the held note in the bass")
          .replaceAll("the tied ", "the held ");
      return { title: ex.title, text, ex };
    }
  }
  if (score.frame.kind === "key" && [2, 3, 4].includes(score.context?.species as number)) {
    // tonal florid and syncopation: Kennan's rules only, by beat
    const ex =
      (score.context?.species === 4 ? EXPLANATIONS_TN4[f.ruleId] : undefined) ??
      EXPLANATIONS_TN2[f.ruleId] ??
      EXPLANATIONS_TN[f.ruleId];
    if (ex) return { title: ex.title, text: fixArticles(ex.message(viewOf(score, f))), ex };
  }
  if (score.context?.species === 2) {
    const ex = EXPLANATIONS[f.ruleId] ?? EXPLANATIONS2[f.ruleId];
    const message = MESSAGES2[f.ruleId];
    if (ex && message)
      return { title: ex.title, text: fixArticles(message(viewOf2(score, f))), ex };
  }
  if (score.context?.species === 3) {
    const ex = EXPLANATIONS[f.ruleId] ?? EXPLANATIONS3[f.ruleId];
    const message = MESSAGES3[f.ruleId];
    if (ex && message)
      return { title: ex.title, text: fixArticles(message(viewOf3(score, f))), ex };
  }
  if (score.context?.species === 4) {
    const ex = EXPLANATIONS[f.ruleId] ?? EXPLANATIONS4[f.ruleId];
    const message = MESSAGES4[f.ruleId];
    if (ex && message)
      return { title: ex.title, text: fixArticles(message(viewOf4(score, f))), ex };
  }
  if (score.context?.species === 5) {
    const ex =
      EXPLANATIONS[f.ruleId] ??
      EXPLANATIONS5[f.ruleId] ??
      EXPLANATIONS4[f.ruleId] ??
      EXPLANATIONS3[f.ruleId];
    const message = MESSAGES5[f.ruleId];
    if (ex && message)
      return { title: ex.title, text: fixArticles(message(viewOf5(score, f))), ex };
  }
  const ex = EXPLANATIONS[f.ruleId];
  if (!ex)
    return {
      title: f.ruleId,
      text: f.ruleId,
      ex: { title: f.ruleId, message: () => "", why: "", sources: [] },
    };
  return { title: ex.title, text: fixArticles(ex.message(viewOf(score, f))), ex };
}

const VOICE_WORD3 = ["upper", "middle", "lower"] as const;
const VOICE_WORD4 = ["soprano", "alto", "tenor", "bass"] as const;

/** The view of a three-voice finding: "counterpoint" is the higher voice it names, "cantus" the lower. */
export function viewOf3v(score: Score, f: Finding): View {
  const named = score.voices.filter((v) => f.span.voices.includes(v.id));
  const editable = score.voices.filter((v) => v.role !== "cantus");
  const hi = (named.length ? named[0] : editable[0]) as Voice | undefined;
  const lo =
    named.length > 1
      ? named[named.length - 1]
      : (score.voices.filter((v) => v !== hi).at(-1) as Voice | undefined);
  const base = viewOf(score, f);
  // the note sounding at the bar's downbeat (one voice may move in species 2-5)
  const noteIn = (v: Voice | undefined, bar: number): Pitch | null => {
    const e = v?.events.find((x) => x.onset.n === (bar - 1) * x.onset.d);
    return e?.kind === "note" ? e.pitch : null;
  };
  // an interval the engine names in the finding's detail ("A4"), heard where it was found
  const said = /^(P|M|m|A|d)(\d+)$/.exec(String(f.message.args.detail ?? ""));
  return {
    ...base,
    position:
      score.voices.indexOf(hi as Voice) < score.voices.indexOf(lo as Voice) ? "above" : "below",
    cpt: (b) => noteIn(hi, b),
    cf: (b) => noteIn(lo, b),
    vertical: (b) => {
      if (said && b === f.bars[0]) {
        const size = Number(said[2]);
        const simple = size === 1 ? 1 : ((size - 2) % 7) + 2;
        return spokenInterval({ quality: said[1] as Interval["quality"], size, simple, semis: 0 });
      }
      const a = noteIn(hi, b);
      const c = noteIn(lo, b);
      return a && c ? spokenInterval(interval(a, c)) : "missing interval";
    },
    motionInto: (b) => {
      const [a1, a2, c1, c2] = [noteIn(hi, b), noteIn(hi, b + 1), noteIn(lo, b), noteIn(lo, b + 1)];
      return a1 && a2 && c1 && c2 ? motion(c1, a1, c2, a2) : "unknown";
    },
    move: (b) => {
      const a = noteIn(hi, b);
      const c = noteIn(hi, b + 1);
      if (!a || !c) return "a missing note";
      const m = melodic(a, c);
      if (m.direction === 0) return "nowhere (a repeated note)";
      return `${articled(spokenInterval(m))} ${m.direction > 0 ? "up" : "down"}`;
    },
  };
}

/** Three voices: the three-voice table, then the family's two-voice rules, naming the voices. */
function explain3(score: Score, f: Finding): { title: string; text: string; ex: Explanation } {
  const tonal = score.frame.kind === "key";
  const four = score.voices.length === 4;
  const VOICE_WORD: readonly string[] = four ? VOICE_WORD4 : VOICE_WORD3;
  // mixed values (Fig.134): a two-voice rule of the half notes is explained as the second species
  const halvesId = score.context?.halvesVoiceId;
  const onHalves =
    !!halvesId &&
    f.span.voices.includes(halvesId) &&
    !f.span.voices.includes(score.context?.movingVoiceId ?? "");
  // the species combined (Fig.204): the one added voice a two-voice rule is about, in its species
  const qId = score.context?.quartersVoiceId;
  const combined = qId
    ? (
        [
          [score.context?.movingVoiceId, 4],
          [halvesId, 2],
          [qId, 3],
        ] as const
      ).filter(([id]) => id && f.span.voices.includes(id))
    : [];
  const comb = combined.length === 1 ? combined[0] : undefined;
  const mvId = qId ? comb?.[0] : onHalves ? halvesId : score.context?.movingVoiceId;
  if (
    mvId &&
    !EXPLANATIONS_3V[f.ruleId] &&
    !(four && EXPLANATIONS_4V[f.ruleId]) &&
    f.span.voices.includes(mvId)
  ) {
    // species 2-5: a two-voice rule between the moving voice and one whole-note voice (or the
    // moving line itself, judged against the cantus): explained as in two voices
    const cfId = score.context?.cantusVoiceId;
    const otherId = f.span.voices.find((v) => v !== mvId) ?? cfId;
    const two = score.voices.filter((v) => v.id === mvId || v.id === otherId);
    if (two.length === 2) {
      const sub: Score = {
        ...score,
        voices: two.map((v) => ({ ...v, role: v.id === mvId ? "counterpoint" : "cantus" })),
        context: {
          ...(score.context as NonNullable<Score["context"]>),
          cantusVoiceId: otherId as string,
          ...(onHalves && !qId ? { species: 2 as const } : {}),
          ...(comb ? { species: comb[1] } : {}),
        },
      };
      delete sub.context?.movingVoiceId;
      delete sub.context?.halvesVoiceId;
      delete sub.context?.quartersVoiceId;
      const r = explain(sub, f);
      const idx = score.voices
        .map((v, i) => (f.span.voices.includes(v.id) ? i : -1))
        .filter((i) => i >= 0);
      const words = idx.map((i) => VOICE_WORD[i] ?? "");
      const who =
        idx.length === 1
          ? `${words[0]} voice`
          : idx.length === 2
            ? `${words[0]} and ${words[1]} voices`
            : null;
      const mvWord = `${VOICE_WORD[score.voices.findIndex((v) => v.id === mvId)] ?? "moving"} voice`;
      const otherWord = `${VOICE_WORD[score.voices.findIndex((v) => v.id === otherId)] ?? "other"} voice`;
      let text = r.text
        .replaceAll("the counterpoint", `the ${mvWord}`)
        .replaceAll("The counterpoint", `The ${mvWord}`);
      if (otherId !== cfId)
        text = text
          .replaceAll("the cantus", `the ${otherWord}`)
          .replaceAll("The cantus", `The ${otherWord}`);
      if (who) text = text.replace(/^((?:Last )?Bars? [\d–]+):/, `$1, ${who}:`);
      return { ...r, text };
    }
  }
  const kennan = !!score.context?.kennan3;
  const ex =
    (four ? EXPLANATIONS_4V[f.ruleId] : undefined) ??
    (kennan ? EXPLANATIONS_T3K[f.ruleId] : undefined) ??
    EXPLANATIONS_3V[f.ruleId] ??
    (kennan
      ? (EXPLANATIONS_TND[f.ruleId] ?? EXPLANATIONS_TN4[f.ruleId] ?? EXPLANATIONS_TN2[f.ruleId])
      : undefined) ??
    (tonal ? EXPLANATIONS_TN[f.ruleId] : undefined) ??
    EXPLANATIONS[f.ruleId];
  if (!ex)
    return {
      title: f.ruleId,
      text: f.ruleId,
      ex: { title: f.ruleId, message: () => "", why: "", sources: [] },
    };
  const idx = score.voices
    .map((v, i) => (f.span.voices.includes(v.id) ? i : -1))
    .filter((i) => i >= 0);
  const words = idx.map((i) => VOICE_WORD[i] ?? "");
  const who =
    idx.length === 1
      ? `${words[0]} voice`
      : idx.length === 2 && f.ruleId !== "T3.PERFECT.DIRECT"
        ? `${words[0]} and ${words[1]} voices`
        : null;
  let text = fixArticles(ex.message(viewOf3v(score, f)));
  if (kennan)
    text = text
      .replaceAll("the tied note in the bass", "the held note in the bass")
      .replaceAll("the tied ", "the held ")
      .replaceAll("both voices", idx.length === 2 ? "both voices" : "two voices");
  if (tonal)
    text = text.replace(
      /^(Last )?[Bb]ar(s?)\b/,
      (_, last: string | undefined, s: string) => `${last ? "Last b" : "B"}eat${s}`,
    );
  if (who) {
    text = text.replace(/^((?:Last )?(?:Bars?|Beats?) [\d–]+):/, `$1, ${who}:`);
    if (idx.length === 1)
      text = text
        .replaceAll("the counterpoint", `the ${who}`)
        .replaceAll("The counterpoint", `The ${who}`);
  }
  return { title: ex.title, text, ex };
}
