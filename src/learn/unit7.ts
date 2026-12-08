/**
 * Course A, Unit 7: fourth species (syncopation). Every two-voice example is judged by the
 * fourth-species checker, and the tests prove that each example raises exactly the findings
 * listed. All examples are original (Punctus), taken from fixtures/fourth-species.json; the
 * counterpoint is written with bar lines, "r" being the opening half rest and "~" the note
 * before tied over. Rules and sources: docs/rulebook-fourth-species.md.
 */
import type { DrillSpec, Example, Lesson } from "./content";
import type { Step } from "../music/pitch";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";

const duo4 = (
  id: string,
  caption: string,
  upper: string,
  lower: string,
  opts: {
    cantus?: "upper" | "lower";
    fragment?: boolean;
    findings?: string[];
    verdict: "good" | "faulty";
    final?: Step;
  },
): { example: Example } => {
  const cantus = opts.cantus ?? "lower";
  return {
    example: {
      id,
      caption,
      voices: [
        { notes: upper, name: cantus === "upper" ? "Cantus" : "Counterpoint" },
        { notes: lower, name: cantus === "lower" ? "Cantus" : "Counterpoint" },
      ],
      duo: { final: opts.final ?? "D", cantus, fragment: opts.fragment ?? true, species: 4 },
      findings: opts.findings ?? [],
      verdict: opts.verdict,
      showIntervals: true,
    },
  };
};

const CLASS_BY_EAR: DrillSpec = {
  kind: "class",
  pool: ["P1", "m2", "M2", "m3", "M3", "P4", "P5", "m6", "M6", "m7", "M7", "P8"],
  presentation: "harmonic",
  sense: "ear",
  questions: 10,
  title: "Hear the dissonance",
};
const MOTION_BY_EYE: DrillSpec = {
  kind: "motion",
  pool: [],
  presentation: "harmonic",
  sense: "score",
  questions: 8,
  title: "Name the motion",
};

export const lesson71: Lesson = {
  id: "7.1",
  title: "Syncopation",
  status: "draft",
  sections: [
    {
      body: [
        "In **fourth species** the counterpoint has two half notes against each whole note of the cantus, and the second half is **tied over** into the next bar (Fux/Mann p.55; S&S p.78; Cherubini p.17). The tie is called a **ligature**, and the rhythm it makes a **syncopation**: the counterpoint moves while the cantus holds, and holds while the cantus moves.",
        "Only the second halves are new notes. Taking the ties away leaves a note-against-note framework, the second halves against the cantus, shifted by half a bar (Jeppesen p.130; S&S pp.78–79). The tied first halves are, in Fux's words, retardations of the notes that follow (Fux/Mann p.56).",
        duo4(
          "ex-7.1-whole",
          "A complete counterpoint above CF1. It begins after a half rest, and every second half is tied over. The tied notes in bars 3, 7, 8 and 9 clash with the new cantus note and step down (Lesson 7.2); the others are consonant. The exercise ends on a struck whole note.",
          "r D5 | ~ A5 | ~ G5 | ~ D5 | ~ C5 | ~ F5 | ~ E5 | ~ D5 | ~ C#5 | D5",
          CF1,
          { fragment: false, verdict: "good" },
        ),
      ],
    },
    {
      heading: "Beginning and ending",
      body: [
        "Fux's examples begin after a half rest, and Salzer and Schachter say they must, because the rest stresses the second half from the very start (S&S p.87; Fux/Mann Figs.74–78). Jeppesen and Cherubini allow the rest without requiring it (Jeppesen p.133; Cherubini p.18). The strict profile suggests it; the Renaissance profile leaves it free.",
        "The first note is a perfect consonance: a fifth or octave above the cantus, a unison or octave below (S&S p.87; Jeppesen p.133).",
        duo4(
          "ex-7.1-open",
          "F5 over D4 is a tenth, an imperfect consonance, so it cannot begin the exercise.",
          "r F5 | ~ A5 | ~ G5 | ~ D5 | ~ C5 | ~ F5 | ~ E5 | ~ D5 | ~ C#5 | D5",
          CF1,
          { fragment: false, findings: ["CP4.OPEN.INTERVAL"], verdict: "faulty" },
        ),
        "The last bar is one whole note, struck afresh: the second half before it is never tied over (S&S p.78).",
      ],
    },
    {
      heading: "Breaking the syncopation",
      body: [
        "Sometimes a tie is impossible, or would spoil the line. Then the second half moves on to a new note on the next downbeat, the syncopation is **broken**, and the rules of second species govern those notes (Fux/Mann p.60; Jeppesen p.133; S&S pp.85–86). Every source treats this as a last resort: tie wherever possible, and break for a bar or two at most (Cherubini p.18).",
        duo4(
          "ex-7.1-broken-ok",
          "In bars 5 and 6 the first half is struck, not tied: two bars without a ligature, which the strict profile accepts. The suggestion at bar 3 is for three skips in a row.",
          "r D5 | ~ C5 | ~ B4 | ~ G5 | D5 F5 | E5 F5 | ~ E5 | ~ D5 | ~ C#5 | D5",
          CF1,
          { fragment: false, findings: ["MEL.LEAP.RUN"], verdict: "good" },
        ),
        duo4(
          "ex-7.1-broken",
          "Bars 4, 5 and 6 are all struck: three bars without a tie is too many. With so few ties the exercise also has too few ligatures overall, the line skips three times in a row from bar 2, and its high note G5 comes twice.",
          "r D5 | ~ C5 | ~ G5 | E5 G5 | D5 F5 | E5 F5 | ~ E5 | ~ D5 | ~ C#5 | D5",
          CF1,
          {
            fragment: false,
            findings: [
              "CP4.SYNC.BROKEN_RUN",
              "CP4.SYNC.SHARE",
              "MEL.LEAP.RUN",
              "MEL.CLIMAX.REPEATED",
            ],
            verdict: "faulty",
          },
        ),
      ],
    },
    {
      heading: "Tie, don't repeat",
      body: [
        "A note struck again where a tie belongs is a different thing: a suspension by repetition, which belongs to other styles. In fourth species a suspension arises only from a tie (S&S p.78). The strict and Renaissance profiles count a repeated note as an error.",
        duo4(
          "ex-7.1-restruck",
          "A4 is struck again on the downbeat of bar 2 instead of being tied over.",
          "r A4 | A4 C5",
          "D4 F4",
          { findings: ["CP4.MEL.REPEAT"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Two half notes against each cantus note; the second is tied over into the next bar.",
    "Begin after a half rest, on a perfect consonance; end on a struck whole note.",
    "Without the ties, the second halves form a note-against-note framework.",
    "Break the syncopation only when you must, for a bar or two at most.",
    "Tie the note over; do not strike it again.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "The ligature: Fux/Mann p.55; S&S p.78; Cherubini p.17",
    "The framework without ties: Fux/Mann p.56; Jeppesen p.130; S&S pp.78–79",
    "The opening rest and first note: Fux/Mann Figs.74–78; S&S p.87; Jeppesen p.133; Cherubini p.18",
    "Breaking the species: Fux/Mann p.60; Jeppesen p.133; S&S pp.85–86; Cherubini p.18",
    "No repetition: S&S p.78",
  ],
};

export const lesson72: Lesson = {
  id: "7.2",
  title: "Suspensions",
  status: "draft",
  sections: [
    {
      body: [
        "When the cantus moves to its next note, the tied note may clash with it. This dissonance on the downbeat is a **suspension**. It is allowed because it is **prepared**: the same note was consonant on the second half of the bar before. It must then **resolve** by stepping down to a consonance on the second half of its own bar (Fux/Mann pp.55–56; Jeppesen p.131; S&S pp.80–81; Cherubini p.17).",
        duo4(
          "ex-7.2-sevensix",
          "D5 is a sixth over F4 in bar 2. Held over, it is a seventh over E4 in bar 3, and it steps down to C5, a sixth: a 7-6 suspension. The ties into bars 2 and 4 are consonant.",
          "r A4 | ~ D5 | ~ C5 | ~ B4",
          "D4 F4 E4 G4",
          { verdict: "good" },
        ),
        "A tie that stays consonant (a **consonant syncopation**) is allowed too, but the point of the species is the suspension: use as many as the cantus allows (S&S p.83; Jeppesen p.132).",
      ],
    },
    {
      heading: "Preparation and resolution",
      body: [
        "A dissonance struck on the downbeat, rather than tied, is the error of second species.",
        duo4(
          "ex-7.2-unprepared",
          "D5 is struck on the downbeat of bar 3, a seventh over E4.",
          "r A4 | ~ C5 | D5 C5",
          "D4 F4 E4",
          { findings: ["CP4.SUSP.UNPREPARED"], verdict: "faulty" },
        ),
        "The resolution goes down by step. Fux advises resolving every dissonance downward (Fux/Mann pp.59–60).",
        duo4(
          "ex-7.2-up",
          "The suspended D5, a seventh over E4, moves up to E5.",
          "r A4 | ~ D5 | ~ E5",
          "D4 F4 E4",
          { findings: ["CP4.SUSP.RESOLUTION"], verdict: "faulty" },
        ),
        duo4(
          "ex-7.2-leap",
          "The same D5 leaps down to G4 instead of stepping.",
          "r A4 | ~ D5 | ~ G4",
          "D4 F4 E4",
          { findings: ["CP4.SUSP.RESOLUTION"], verdict: "faulty" },
        ),
        "The second half itself must be consonant, since it prepares the next suspension or resolves this one. A dissonance there cannot be tied over.",
        duo4(
          "ex-7.2-tied-dissonance",
          "G4 on the second half of bar 2 is a second over F4, and it is tied over.",
          "r A4 | ~ G4 | ~ C5",
          "D4 F4 E4",
          { findings: ["CP4.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "Only after a consonant tie may the second half be a passing dissonance, as in second species; the next downbeat is then struck (Jeppesen p.133; S&S p.86).",
        duo4(
          "ex-7.2-passing",
          "A4 is tied over consonantly; B4 passes by step to C5, and the syncopation is broken in bar 3.",
          "r A4 | ~ B4 | C5 B4",
          "D4 F4 E4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "The forms",
      body: [
        "A suspension is named by its dissonance and its resolution, counted from the cantus: 7-6, 4-3, 9-8 and 2-1 with the counterpoint above; 2-3, 9-10, 4-5 and 7-8 with it below (S&S pp.81–82). Every source accepts 7-6 and 4-3 above, and 2-3 and 9-10 below. The others divide them (Fux/Mann pp.56–59; Jeppesen p.132; S&S pp.81–82; Cherubini p.18), and each profile judges them in its own way: the strict profile follows Salzer and Schachter's grading, the Fux profile accepts what Fux lists, and the Renaissance profile follows Jeppesen, who disregards all four.",
        duo4(
          "ex-7.2-ninetenth",
          "Below the cantus: G3 is a ninth below A4 and steps down to F3, a tenth: a 9-10.",
          "E4 G4 A4",
          "r C4 | ~ G3 | ~ F3",
          { cantus: "upper", verdict: "good" },
        ),
        duo4(
          "ex-7.2-nineeight",
          "F5 over E4 is a ninth that resolves to the octave E5: a 9-8, one of the weaker forms (a suggestion in the strict profile).",
          "r A4 | ~ F5 | ~ E5",
          "F4 D4 E4",
          { findings: ["CP4.SUSP.KIND"], verdict: "faulty" },
        ),
        duo4(
          "ex-7.2-twoone",
          "E4 over D4 is a second that resolves to the unison D4: a 2-1, which the strict profile warns about.",
          "r A4 | ~ E4 | ~ D4",
          "A3 C4 D4",
          { findings: ["CP4.SUSP.KIND"], verdict: "faulty" },
        ),
        duo4(
          "ex-7.2-sevenEight",
          "Below the cantus: B3 is a seventh below A4 and resolves to the octave A3. Fux says the masters never use this 7-8 (Fux/Mann pp.58–59), and every profile counts it as an error.",
          "E4 G4 A4",
          "r C4 | ~ B3 | ~ A3",
          { cantus: "upper", findings: ["CP4.SUSP.KIND"], verdict: "faulty" },
        ),
        "An augmented or diminished suspension divides the sources too. Jeppesen avoids them (p.132, note 12); Salzer and Schachter accept the augmented 4-3 in a convincing line (pp.81–82). The Renaissance profile warns about them; the others do not.",
        duo4(
          "ex-7.2-altered",
          "B4, a third over G4 in bar 2, is held over as an augmented fourth over F4 and resolves to A4, a third: an augmented 4-3.",
          "r D5 | ~ B4 | ~ A4",
          "D4 G4 F4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "Variety",
      body: [
        "A long chain of the same suspension grows monotonous. Salzer and Schachter ask for variety, much as first species limits parallel thirds and sixths (S&S p.84).",
        duo4(
          "ex-7.2-chain",
          "Four 7-6 suspensions in a row over a falling cantus, in bars 2 to 5.",
          "r E5 | ~ D5 | ~ C5 | ~ B4 | ~ A4",
          "G4 F4 E4 D4 C4",
          { findings: ["CP4.SUSP.CHAIN"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "A suspension is a tied note that clashes with the new cantus note.",
    "It is prepared by a consonance and resolves down by step to a consonance.",
    "The second half is consonant, unless it passes after a consonant tie.",
    "7-6 and 4-3 above, 2-3 and 9-10 below are the good forms; the others depend on the profile.",
    "Vary the suspensions, and prefer them to consonant ties.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "Preparation and resolution: Fux/Mann pp.55–56; Jeppesen p.131; S&S pp.80–81; Cherubini p.17",
    "As many suspensions as possible: S&S p.83; Jeppesen p.132; Fux/Mann p.60",
    "Passing after a consonant tie: Jeppesen p.133; S&S p.86",
    "The forms: Fux/Mann pp.56–59; Jeppesen p.132; S&S pp.81–82; Cherubini p.18",
    "Altered suspensions: Jeppesen p.132 n.12; S&S pp.81–82",
    "Variety: S&S p.84",
  ],
};

export const lesson73: Lesson = {
  id: "7.3",
  title: "Fifths, octaves and the cadence in syncopation",
  status: "draft",
  sections: [
    {
      body: [
        "A dissonance cannot separate two perfect intervals. An octave followed by a 9-8 into another octave, or a fifth followed by a 4-5 into another fifth, is a thinly disguised parallel: take the tie away and the two octaves or fifths follow directly (Fux/Mann p.57, Fig.65; S&S p.84; Cherubini p.18). Fux himself writes the fifths around a 4-5 below the cantus (Fig.76), so Punctus marks that case as a warning, not an error.",
        duo4(
          "ex-7.3-suspended",
          "F5 is an octave over F4. Held over, it is a ninth over E4 and resolves to E5, another octave. The 9-8 also earns a suggestion of its own (Lesson 7.2).",
          "r A4 | ~ F5 | ~ E5",
          "D4 F4 E4",
          { findings: ["CP4.PERFECT.SUSPENDED", "CP4.SUSP.KIND"], verdict: "faulty" },
        ),
        "With a consonance between them, perfect intervals on consecutive second halves may occur, but not many: Salzer and Schachter allow three in a stepwise 5-6 or 6-5 series, and two when one is reached by a skip (S&S p.84). Cherubini's test of leaving out the ties is stricter still (p.18).",
        duo4(
          "ex-7.3-run-ok",
          "Fifths on three second halves in a row, with a sixth on each tied note between them and every move a step: a 6-5 series.",
          "r E5 | ~ D5 | ~ C5",
          "A4 G4 F4",
          { verdict: "good" },
        ),
        duo4(
          "ex-7.3-run",
          "Fifths on the second halves of bars 1 to 4, some of them reached by a skip.",
          "r A4 | ~ C5 | ~ B4 | ~ D5",
          "D4 F4 E4 G4",
          { findings: ["CP4.PERFECT.WEAK_RUN"], verdict: "faulty" },
        ),
        "Where the syncopation is broken, both voices move at once, and the motion rules of first species apply to that move (S&S pp.84–85).",
        duo4(
          "ex-7.3-broken-fifths",
          "In bar 3 B4 is struck against E4: C5 over F4 to B4 over E4 is a pair of parallel fifths.",
          "r A4 | ~ C5 | B4 G4",
          "D4 F4 E4",
          { findings: ["CP1.PERFECT.SIMILAR"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Unisons",
      body: [
        "A unison is free in fourth species when it is tied or on a second half, because the voices never move together (Jeppesen p.133; S&S p.85).",
        duo4(
          "ex-7.3-unison-tied",
          "F4 is held over into bar 2, where it is a unison with the cantus.",
          "r F4 | ~ A4",
          "D4 F4",
          { verdict: "good" },
        ),
        duo4(
          "ex-7.3-unison-struck",
          "F4 is struck on the downbeat of bar 2, a unison with the cantus: the second-species rule returns.",
          "r G4 | F4 A4",
          "C4 F4",
          { findings: ["CP4.VERT.UNISON_STRUCK"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "The cadence",
      body: [
        "The next-to-last bar holds the **cadential suspension**: a 7-6 with the cantus below, resolving to the major sixth before the octave; a 2-3 with the cantus above, resolving to the minor third before the unison or octave (Fux/Mann p.60; Jeppesen p.133; Cherubini p.18). Salzer and Schachter also accept the 9-10 below, and call the suspension into the leading tone the most effective ending (S&S p.87). The cadence intervals themselves are judged on the second half, as in second species.",
        duo4(
          "ex-7.3-cadence-below",
          "A complete counterpoint below CF1. In bar 9 D4 is held over as a second below E4 and steps down to C♯4: the 2-3 cadence.",
          CF1,
          "r D3 | ~ D4 | ~ C4 | ~ B3 | ~ A3 | ~ C4 | ~ E4 | ~ D4 | ~ C#4 | D4",
          { cantus: "upper", fragment: false, verdict: "good" },
        ),
        duo4(
          "ex-7.3-no-suspension",
          "The tie into bar 4 is a consonant fifth, B4 over E4, so the cadence has no suspension. The exercise also has more consonant ties than suspensions (Lesson 7.2), and its high note D5 comes twice.",
          "r A4 | ~ D5 | ~ B4 | ~ C#5 | D5",
          "D4 F4 G4 E4 D4",
          {
            fragment: false,
            findings: ["CP4.CAD.SUSPENSION", "CP4.SYNC.CONSONANT_SHARE", "MEL.CLIMAX.REPEATED"],
            verdict: "faulty",
          },
        ),
      ],
    },
  ],
  summary: [
    "A suspension does not hide parallel octaves or fifths: 8 9-8 and 5 4-5 are parallels.",
    "Perfect intervals on consecutive second halves: three at most in a stepwise series, two after a skip.",
    "Where the syncopation is broken, the first-species motion rules apply.",
    "A unison is fine tied or on a second half, not struck on a downbeat.",
    "End with the cadential suspension: 7-6 above the cantus, 2-3 below it.",
  ],
  drills: [MOTION_BY_EYE],
  sources: [
    "Parallels behind a suspension: Fux/Mann p.57, Fig.65; S&S p.84; Cherubini p.18",
    "Perfect intervals on second halves: S&S p.84; Cherubini p.18",
    "Motion where the species is broken: S&S pp.84–85",
    "Unisons: Jeppesen p.133; S&S p.85",
    "The cadential suspension: Fux/Mann p.60; Jeppesen p.133; Cherubini p.18; S&S p.87",
  ],
};
