/**
 * Course A, Unit 8: fifth species (florid counterpoint). Every two-voice example is judged by the
 * fifth-species checker, and the tests prove that each example raises exactly the findings
 * listed. All examples are original (Punctus), taken from fixtures/fifth-species.json; each note
 * of the counterpoint carries its value ("A4/4" a quarter, "C5/2." a dotted half), "r" is a rest
 * and "~" the note before tied over. Rules and sources: docs/rulebook-fifth-species.md.
 */
import type { DrillSpec, Example, Lesson } from "./content";
import type { Step } from "../music/pitch";

const CF1 = "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4";
/** O5-01: a complete counterpoint above CF1, clean in every profile. */
const UP1 =
  "r/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | ~/2 C5/2 | ~/4 B4/8 A4/8 B4/2 | D5/4 E5/4 F5/2 | ~/4 E5/4 C5/2 | E5/2 D5/2 | ~/4 C5/4 D5/2 | ~/4 C#5/8 B4/8 C#5/2 | D5/1";

const duo5 = (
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
      duo: { final: opts.final ?? "D", cantus, fragment: opts.fragment ?? true, species: 5 },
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

export const lesson81: Lesson = {
  id: "8.1",
  title: "Mixing the values",
  status: "draft",
  sections: [
    {
      body: [
        "**Fifth species**, or **florid counterpoint**, brings the earlier species together. Against each whole note of the cantus the counterpoint mixes half notes (second species), quarters (third species) and halves tied over the bar line (fourth species), and adds two new values: the **eighth** and the **dotted half** (Fux/Mann p.64; S&S p.101; Jeppesen p.136; Cherubini p.19). Fux compares it to a garden full of flowers (Fux/Mann p.64).",
        "Each value keeps the rules of the species it comes from (S&S p.101, p.105; Jeppesen p.142). What is new is the art of combining them into a line with a rhythm of its own.",
        duo5(
          "ex-8.1-whole",
          "A complete counterpoint above CF1. It begins after a half rest, mixes halves and quarters with a pair of eighths in some bars, ties a half over the bar line in most bars, and ends with a decorated suspension into the final.",
          UP1,
          CF1,
          { fragment: false, verdict: "good" },
        ),
      ],
    },
    {
      heading: "Each value in its place",
      body: [
        "A dotted half begins a bar. A half begins on the first or third quarter; a half on the second quarter must not occur (S&S pp.102–103). A quarter may stand on any quarter. Eighths come in a pair on the second or fourth quarter, never on the downbeat or the third quarter (S&S p.103; Cherubini p.19; Jeppesen p.141, pp.93–94). A whole note belongs only in the last bar.",
        duo5(
          "ex-8.1-half-second",
          "C5 is a half note that begins on the second quarter of bar 1.",
          "A4/4 C5/2 A4/4 | G4/2 B4/2",
          "F4 E4",
          { findings: ["CP5.RHYTHM.PLACE"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.1-whole-inside",
          "C5 fills bar 2 as a whole note. Salzer and Schachter leave the whole note out because it would stop the motion (S&S p.101); Jeppesen uses it, so the Renaissance profile accepts it.",
          "A4/2 D5/2 | C5/1 | G4/2 B4/2",
          "D4 F4 E4",
          { findings: ["CP5.RHYTHM.WHOLE"], verdict: "faulty" },
        ),
        "The exercise begins after a rest, as Fux's do: a half rest, or a quarter rest before three quarters (S&S p.107). The strict profile suggests it; Jeppesen has no such rule. It ends on a whole note, struck.",
        duo5(
          "ex-8.1-no-rest",
          "The counterpoint of the first example, begun on D5 with the cantus instead of after a rest.",
          "D5/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | ~/2 C5/2 | ~/4 B4/8 A4/8 B4/2 | D5/4 E5/4 F5/2 | ~/4 E5/4 C5/2 | E5/2 D5/2 | ~/4 C5/4 D5/2 | ~/4 C#5/8 B4/8 C#5/2 | D5/1",
          CF1,
          { fragment: false, findings: ["CP5.RHYTHM.OPEN_REST"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "A rhythm that flows",
      body: [
        "Two quarters followed by a half on the third quarter make the line speed up and then stop short. Salzer and Schachter forbid it unless the half is tied over (S&S p.103); Jeppesen advises against it (p.140), and Fux gives it as advice rather than a rule (Fux/Mann p.67). The second-last bar is exempt, because the leading tone pulls on into the final (S&S p.110).",
        duo5(
          "ex-8.1-short-long",
          "A4 and B4 are quarters, then C5 is a half that is not tied over.",
          "A4/4 B4/4 C5/2 | G4/2 B4/2",
          "F4 E4",
          { findings: ["CP5.RHYTHM.SHORT_LONG"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.1-short-long-tied",
          "The same with C5 tied over into bar 2, where it is a sixth over E4: the tie keeps the line moving.",
          "A4/4 B4/4 C5/2 | ~/2 B4/2",
          "F4 E4",
          { verdict: "good" },
        ),
        "A mixture of values should prevail. Salzer and Schachter set the limit of a single value at about two bars, and eighths do not count as a change (S&S pp.102–104). Nor should one mixed rhythm come back in the next bar, or it becomes a motive (S&S p.103).",
        duo5(
          "ex-8.1-uniform",
          "A counterpoint below CF1. From the half note D4 in bar 2 to the end of bar 5 it moves only in half notes: three and a half bars of one value.",
          CF1,
          "r/2 D3/2 | ~/4 A3/4 D4/2 | ~/2 C4/2 | ~/2 B3/2 | D4/2 A3/2 | ~/4 B3/4 C4/2 | B3/4 C4/4 E4/2 | ~/4 D4/4 D4/2 | ~/2 C#4/2 | D4/1",
          { cantus: "upper", fragment: false, findings: ["CP5.RHYTHM.UNIFORM"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.1-repeat",
          "Bars 1 and 2 have the same rhythm, a half and two quarters.",
          "A4/2 B4/4 C5/4 | D5/2 E5/4 F5/4 | G5/2 E5/2",
          "D4 F4 E4",
          { findings: ["CP5.RHYTHM.REPEAT"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Ties and eighths",
      body: [
        "Only a half on the third quarter is tied, over the bar line, into a half or a quarter; a shorter note is never tied to a longer one (S&S p.103; Jeppesen p.141).",
        duo5(
          "ex-8.1-tie-quarter",
          "D5, a quarter on the fourth quarter, is tied over into bar 2.",
          "F5/2 E5/4 D5/4 | ~/4 C5/4 D5/2 | ~/2 C5/2",
          "D4 F4 E4",
          { findings: ["CP5.TIE.VALUE"], verdict: "faulty" },
        ),
        "Eighths are an ornament: one pair in a bar, moving by step. A leap from an eighth should never occur; a small leap into the first eighth is possible now and then (S&S p.103; Jeppesen pp.93–94). Cherubini allows two pairs when they fall on the two weak halves (p.19), which the Fux profile accepts with a warning.",
        duo5(
          "ex-8.1-two-pairs",
          "Two pairs of eighths in bar 1.",
          "A4/4 B4/8 C5/8 D5/4 C5/8 B4/8 | A4/2 C5/2",
          "D4 F4",
          { findings: ["CP5.EIGHTH.COUNT"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.1-eighth-leap",
          "The second eighth, D5, skips down a third to B4.",
          "F5/4 E5/8 D5/8 B4/2 | ~/2 D5/2",
          "D4 G4",
          { findings: ["CP5.EIGHTH.MOTION"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "The line",
      body: [
        "As in every species after the first, a note is not struck twice in a row: hold it with a tie instead (S&S p.101; Jeppesen p.94). The one exception, the anticipation, comes in Lesson 8.2.",
        duo5("ex-8.1-restruck", "D5 is struck twice in bar 1.", "D5/2 D5/2 | C5/2 A4/2", "D4 F4", {
          findings: ["CP5.MEL.REPEAT"],
          verdict: "faulty",
        }),
        "As a rule the note before a large leap should be a half rather than a quarter, though Salzer and Schachter call this a guide rather than an ironclad rule (S&S p.107).",
        duo5(
          "ex-8.1-leap-quarter",
          "A4, a quarter, leaps up a minor sixth to F5.",
          "D5/2 A4/4 F5/4 | E5/2 C5/2",
          "D4 E4",
          { findings: ["CP5.MEL.LEAP_FROM_QUARTER"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Mix halves, quarters, tied halves, a pair of eighths and the dotted half; end on a whole note.",
    "Each value has its place: never a half on the second quarter, eighths only on a weak quarter.",
    "Two quarters then a half stop the line, unless the half is tied over.",
    "Vary the values and do not repeat a rhythm in the next bar.",
    "Tie only a half on the third quarter; eighths come one pair a bar and move by step.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "The values: Fux/Mann p.64; S&S p.101; Jeppesen p.136; Cherubini p.19",
    "Each value keeps its species' rules: S&S p.101, p.105; Jeppesen p.142",
    "Places in the bar: S&S pp.102–103; Jeppesen p.141; Cherubini p.19",
    "Two quarters then a half: S&S p.103, p.110; Jeppesen p.140; Fux/Mann p.67",
    "Variety and repetition of rhythms: S&S pp.102–104",
    "Ties and eighths: S&S p.103; Jeppesen pp.93–94, p.141; Cherubini p.19",
    "Beginning and ending: S&S p.107; Fux/Mann Figs.82–89",
    "Leaps from short notes: S&S p.107",
  ],
};

export const lesson82: Lesson = {
  id: "8.2",
  title: "Dissonance and the decorated suspension",
  status: "draft",
  sections: [
    {
      body: [
        "Each value keeps the dissonance treatment of its own species (S&S p.105; Jeppesen p.142). The downbeat is consonant unless it holds a suspension; a dissonance struck there is the error of second species.",
        duo5(
          "ex-8.2-struck",
          "D5 is struck on the downbeat of bar 2, a seventh over E4.",
          "A4/2 B4/2 | D5/2 C5/2",
          "D4 E4",
          { findings: ["CP5.VERT.DOWNBEAT_DISSONANCE"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Halves and quarters off the beat",
      body: [
        "A dissonant half passes by step, as in second species. Jeppesen allows it only after a tie or another half, not after a quarter (p.142); the Fux profile does not make that distinction.",
        duo5(
          "ex-8.2-half-after-quarter",
          "In bar 2, B4 (an augmented fourth over F4) passes by step from C5 to A4, but it is a half that follows a quarter.",
          "F5/2 D5/2 | ~/4 C5/4 B4/2 | A4/2 C5/2",
          "D4 F4 C4",
          { findings: ["CP5.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "A dissonant quarter on the second or fourth quarter follows third species: a passing note, a lower neighbour, or a cambiata. Jeppesen also allows an upper neighbour when the note it returns to is a half or a whole note (p.144). Fux shows no dissonant neighbours, so the Fux profile rejects them.",
        duo5(
          "ex-8.2-lower-neighbour",
          "B4, an augmented fourth over F4, is a lower neighbour of C5 on the fourth quarter.",
          "A4/2 C5/4 B4/4 | C5/2 E5/2",
          "F4 A4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.2-upper-neighbour",
          "B4 is an upper neighbour of A4, and the A4 it returns to is a half note.",
          "C5/2 A4/4 B4/4 | A4/2 C5/2",
          "F4 C4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.2-upper-short",
          "The same upper neighbour returns to a quarter.",
          "C5/2 A4/4 B4/4 | A4/4 G4/4 E4/4 G4/4",
          "F4 C4",
          { findings: ["CP5.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.2-cambiata",
          "D5, a fourth over A4, steps down from E5 and skips down a third to B4, which is held as a dotted half: a cambiata whose third note is longer than a quarter (Jeppesen pp.144–145).",
          "C5/2 E5/4 D5/4 | B4/2. C5/4 | D5/2 A4/2",
          "A4 G4 F4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.2-skip",
          "E5, a seventh over F4, is left by a skip down to C5.",
          "A4/2 D5/4 E5/4 | C5/2 B4/2",
          "F4 E4",
          { findings: ["CP5.VERT.WEAK_DISSONANCE"], verdict: "faulty" },
        ),
        "The **anticipation** is new: an unaccented quarter, reached by step from above, that is struck again as the next note. Jeppesen notes that it does not matter whether it is dissonant (Jeppesen p.94, pp.148–149). It is the one note that may be struck twice.",
        duo5(
          "ex-8.2-anticipation",
          "A4, a fourth over E4, comes down by step from B4 and is struck again on the downbeat of bar 2.",
          "C5/2 B4/4 A4/4 | A4/2 C5/2",
          "E4 F4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.2-anticipation-bad",
          "Here A4 comes up from G4, so it is not an anticipation: the dissonance does not pass, and A4 struck again is a repetition.",
          "C5/2 G4/4 A4/4 | A4/2 C5/2",
          "E4 F4",
          {
            findings: ["CP5.VERT.WEAK_DISSONANCE", "CP5.MEL.REPEAT"],
            verdict: "faulty",
          },
        ),
        "On the third quarter, Fux's licence from third species holds: a dissonance may pass by step between consonances (Fux/Mann pp.50–51). Jeppesen allows it only after a half on the downbeat in a stepwise descent (pp.143–144), and the Renaissance profile follows him.",
        duo5(
          "ex-8.2-third",
          "E5, a seventh over F4, passes on the third quarter from D5 to F5. The strict profile accepts it; the Renaissance profile does not, because the line rises.",
          "D5/2 E5/4 F5/4 | E5/2 C5/2",
          "F4 A4",
          { verdict: "good" },
        ),
      ],
    },
    {
      heading: "The decorated suspension",
      body: [
        "The suspension works as in fourth species: prepared by a consonance, it resolves down by step to a consonance on the third quarter.",
        duo5(
          "ex-8.2-up",
          "D5, a seventh over E4, moves up to E5.",
          "A4/2 D5/2 | ~/2 E5/2",
          "D4 E4",
          { findings: ["CP5.SUSP.RESOLUTION"], verdict: "faulty" },
        ),
        "Now the suspension may be shortened to a quarter, and a consonant quarter or a pair of eighths placed before the resolution: the **decorated** resolution. Salzer and Schachter list a step to a neighbour, the anticipation of the resolution, and a leap down to a consonance; a leap up is less smooth (S&S p.104; Jeppesen p.148; Fux/Mann Figs.82–89). A dissonant quarter there would cloud the resolution; eighths may be dissonant.",
        duo5(
          "ex-8.2-decoration",
          "D5, a seventh over E4, is shortened to a quarter and leaps down to G4, a third, before resolving to C5, a sixth: a 7-6 with a decorated resolution.",
          "B4/4 C5/4 D5/2 | ~/4 G4/4 C5/2",
          "D4 E4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.2-decoration-dissonant",
          "The decorating quarter A4 is a fourth over E4, a dissonance.",
          "B4/4 C5/4 D5/2 | ~/4 A4/4 C5/2",
          "D4 E4",
          { findings: ["CP5.SUSP.DECORATION"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.2-decoration-up",
          "B4, an augmented fourth over F4, leaps up to D5 before resolving to A4: a decoration by a leap up, which the strict profile suggests avoiding.",
          "D5/4 C5/4 B4/2 | ~/4 D5/4 A4/2",
          "D4 F4",
          { findings: ["CP5.SUSP.DECORATION"], verdict: "faulty" },
        ),
        "Fux sometimes resolves the suspension already on the second quarter. Salzer and Schachter call it valid but do not recommend it, since it shifts the pulse to the quarter (S&S p.104); Jeppesen calls it outside the style of Palestrina (p.143, p.148). The strict profile suggests avoiding it, the Renaissance profile counts it as an error, and the Fux profile accepts it.",
        duo5(
          "ex-8.2-early",
          "D5, a seventh over E4, resolves to C5 on the second quarter.",
          "A4/2 D5/2 | ~/4 C5/4 G4/2",
          "D4 E4",
          { findings: ["CP5.SUSP.EARLY_RESOLUTION"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Each value keeps its species' treatment of dissonance; the downbeat holds only suspensions.",
    "A dissonant half passes by step, after a tie or a half.",
    "A dissonant weak quarter passes, is a lower neighbour or a cambiata, an upper neighbour before a long note, or an anticipation.",
    "A suspension may be decorated before it resolves: a consonant quarter, or a pair of eighths.",
    "Resolve on the third quarter rather than the second.",
  ],
  drills: [CLASS_BY_EAR],
  sources: [
    "Each value keeps its species' rules: S&S p.105; Jeppesen p.142",
    "Halves after quarters, upper neighbours: Jeppesen p.142, p.144",
    "The cambiata with a longer third note: Jeppesen pp.144–145",
    "The anticipation: Jeppesen p.94, pp.148–149; S&S p.104",
    "The third quarter: Fux/Mann pp.50–51; Jeppesen pp.143–144",
    "Decorated resolutions: S&S p.104; Jeppesen p.148; Fux/Mann Figs.82–89",
    "Resolution on the second quarter: S&S p.104; Jeppesen p.143, p.148",
  ],
};

export const lesson83: Lesson = {
  id: "8.3",
  title: "Fifths, octaves and the florid cadence",
  status: "draft",
  sections: [
    {
      body: [
        "Into a struck downbeat both voices move at once, and the motion rules of first species apply to that move.",
        duo5(
          "ex-8.3-parallel",
          "A4 over D4 to B4 over E4: parallel fifths across the bar line.",
          "F4/2 A4/2 | B4/2 C5/2",
          "D4 E4",
          { findings: ["CP1.PERFECT.SIMILAR"], verdict: "faulty" },
        ),
        "Perfect intervals on two downbeats in a row are fine when three quarters stand between them, as in third species. With only a half between, octaves should not occur and fifths must not be emphasised (S&S p.106). Punctus reads an emphasised fifth as one reached by a leap.",
        duo5(
          "ex-8.3-octaves",
          "Octaves on the downbeats of bars 1 and 2, with only the half F5 between them.",
          "D5/2 F5/2 | E5/2 C5/2",
          "D4 E4",
          { findings: ["CP5.PERFECT.ACCENTED"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.3-fifths",
          "Fifths on the downbeats of bars 1 and 2, the second reached by a leap from D5.",
          "A4/2 D5/2 | B4/2 C5/2",
          "D4 E4",
          { findings: ["CP5.PERFECT.ACCENTED"], verdict: "faulty" },
        ),
        "When a consonant syncopation is shortened to a quarter, perfect intervals on the third quarter of one bar and the second quarter of the next stand only a quarter apart. Reached by step they are good (5 6-5); after a leap they should be avoided (S&S p.106).",
        duo5(
          "ex-8.3-afterbeat-step",
          "A4 is a fifth over D4; tied over, it is a sixth over C4 and steps down to G4, a fifth: 5 6-5.",
          "B4/2 A4/2 | ~/4 G4/4 E4/2",
          "D4 C4",
          { verdict: "good" },
        ),
        duo5(
          "ex-8.3-afterbeat-leap",
          "A4 is a fifth over D4; tied over, it is a third over F4 and leaps up to C5, another fifth.",
          "D5/2 A4/2 | ~/4 C5/4 D5/2",
          "D4 F4",
          { findings: ["CP5.PERFECT.AFTERBEAT"], verdict: "faulty" },
        ),
        "A single quarter does not hide a pair of fifths or octaves either, as in third species, and a suspension does not hide them, as in fourth (Lesson 7.3).",
        duo5(
          "ex-8.3-near",
          "A4, a fifth over D4 on the third quarter, and G4, a fifth over C4 on the next downbeat: both voices go down from one fifth to the next.",
          "D5/2 A4/4 F4/4 | G4/2 E4/2",
          "D4 C4",
          { findings: ["CP3.PERFECT.NEAR"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Unisons",
      body: [
        "A unison reaches the downbeat only through a suspension. Elsewhere it is fine tied over or followed by a step (S&S p.106).",
        duo5(
          "ex-8.3-unison-struck",
          "E4 is struck on the downbeat of bar 2, a unison with the cantus.",
          "A4/2 F4/2 | E4/2 G4/2 | A4/2. C5/4",
          "D4 E4 F4",
          { findings: ["CP5.VERT.UNISON"], verdict: "faulty" },
        ),
        duo5(
          "ex-8.3-unison-skip",
          "D4, a unison on the fourth quarter, is left by a skip up to G4.",
          "F4/2 E4/4 D4/4 | G4/2 B4/2",
          "D4 E4",
          { findings: ["CP5.VERT.UNISON"], verdict: "faulty" },
        ),
      ],
    },
    {
      heading: "Beginning and ending",
      body: [
        "The first note is a perfect consonance, as in fourth species (Cherubini p.19). After a rest the Renaissance profile also accepts an imperfect one, as Jeppesen does in third species (p.125).",
        "The best ending is a suspension into the leading tone in the second-last bar, now with its resolution decorated: a 7-6 above the cantus, a 2-3 below it (S&S p.107; Fux/Mann Figs.82–89; Cherubini p.19).",
        duo5(
          "ex-8.3-cadence-below",
          "A complete counterpoint below CF1. D4 is held over into bar 9 as a second below E4 and steps down to C♯4: the 2-3 cadence. The suspension in bar 8 is decorated by an anticipation of its resolution.",
          CF1,
          "r/2 D3/2 | ~/4 A3/4 D4/2 | ~/2 C4/2 | ~/4 B3/8 A3/8 B3/2 | D4/2 A3/2 | ~/4 B3/4 C4/2 | B3/4 C4/4 E4/2 | ~/4 D4/4 D4/2 | ~/2 C#4/2 | D4/1",
          { cantus: "upper", fragment: false, verdict: "good" },
        ),
        duo5(
          "ex-8.3-no-suspension",
          "The first example of Lesson 8.1 with bar 9 struck instead of tied: E5, D5 and C♯5 lead to the final without a suspension.",
          "r/2 A4/2 | ~/4 B4/8 C5/8 D5/2 | ~/2 C5/2 | ~/4 B4/8 A4/8 B4/2 | D5/4 E5/4 F5/2 | ~/4 E5/4 C5/2 | E5/2 D5/2 | ~/4 C5/4 D5/2 | E5/4 D5/4 C#5/2 | D5/1",
          CF1,
          { fragment: false, findings: ["CP5.CAD.SUSPENSION"], verdict: "faulty" },
        ),
      ],
    },
  ],
  summary: [
    "Into a struck downbeat, the first-species motion rules apply.",
    "Perfect intervals on two downbeats need three quarters between them, not a half.",
    "Afterbeat perfects around a shortened syncopation: good by step, avoided after a leap.",
    "A unison reaches the downbeat only through a tie, and is left by step.",
    "End with a suspension into the leading tone, its resolution decorated.",
  ],
  drills: [MOTION_BY_EYE],
  sources: [
    "Perfects on downbeats and afterbeats, unisons: S&S p.106",
    "Each value keeps its species' rules: S&S p.105; Jeppesen p.142",
    "The opening: Cherubini p.19; Jeppesen p.125",
    "The cadence: S&S p.107; Fux/Mann Figs.82–89; Cherubini p.19",
  ],
};
