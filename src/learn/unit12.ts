/**
 * Course B, Unit 12: fourth species in a key, after Kennan (syncopation, suspensions and
 * anticipations; docs/rulebook-tonal-fourth.md). Every example is one of the fourth-species
 * fixtures (fixtures/tonal-fourth.json), all original (Punctus), judged by the Kennan profile;
 * the tests prove each raises exactly the findings listed and that Punctus reads the harmony
 * shown. Kennan's own examples are under copyright and are never shown here.
 */
import type { DrillSpec, Example, Lesson } from "./content";

const sync = (
  id: string,
  caption: string,
  upper: string,
  lower: string,
  t: Omit<NonNullable<Example["tonal"]>, "sync">,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: upper, name: t.cantus === "upper" ? "Cantus" : "Counterpoint" },
      { notes: lower, name: t.cantus === "lower" ? "Cantus" : "Counterpoint" },
    ],
    tonal: { ...t, sync: true },
    findings,
    verdict,
  },
});

const K1 = "E5 D5 C5 G4 | A4 F4 G4 B4 | C5";
const K5 = "G2 C3 B2 E3 | C3 A2 D3 D3 | G2";
const C_UP = { key: "C major", metre: "4/4", cantus: "upper" as const };
const C_LO = { key: "C major", metre: "4/4", cantus: "lower" as const };
const G_LO = { key: "G major", metre: "4/4", cantus: "lower" as const };
const FRAG = { fragment: true };

const SUSPENSION: DrillSpec = {
  kind: "class",
  pool: ["m2", "M2", "m3", "M3", "P4", "P5", "m6", "M6", "m7", "M7", "P8"],
  presentation: "harmonic",
  sense: "ear",
  questions: 10,
  title: "Consonant or dissonant",
};

export const lesson121: Lesson = {
  id: "12.1",
  title: "Syncopation",
  status: "draft",
  sections: [
    {
      body: [
        'Kennan\'s **fourth species** is "simply a 1:1 counterpoint with one of the voices shifted by half a beat" (p.66). The counterpoint rests for the first half beat; then each note enters half-way through a beat and is **tied** over into the next. The note entering on the second-last beat lasts half a beat, and the last note falls with the cantus.',
        "So every beat but the first and last holds two notes of the counterpoint: the **tied note** on the beat, held over, and the **offbeat note** that enters half-way. Each beat still implies one chord, and Punctus writes it under the staves as before.",
        "Kennan calls this **syncopated** counterpoint. Its chief device, the suspension, brings two things a 1:1 lacks: a **dissonance** on the beat, where the held note meets the new chord, and a rhythm that **flows across the beat** instead of stopping on each one (pp.65–68).",
        sync(
          "ex-12.1-model",
          "Below K1: a chain of suspensions in the bass on beats 2 and 3, a 7-8 on beat 4, a held chord tone, and the cadence.",
          K1,
          "C4 B3 A3 G3 F3 C3 D3 G3 C3",
          { ...C_UP, harmony: "I V6 IV6 I64 IV IV I V I" },
          [],
          "good",
        ),
      ],
    },
    {
      heading: "Three ways to tie",
      body: [
        'The tie makes musical sense in three ways (p.67): the tied note is a **suspension**, an **anticipation**, or a **chord tone** of the new beat. "When the tied or repeated note is a suspension, an anticipation, or a chord tone, the result is usually successful."',
        "A **suspension** is prepared as a chord tone, held into a beat whose chord it does not belong to, and resolved **down by step** to the offbeat note. The usual ones above the bass are 7-6, 4-3 and 9-8; in the bass, 2-3 (pp.67–68).",
        sync(
          "ex-12.1-chain",
          "A chain of 4-3 suspensions over a falling bass: each tied note is a fourth above the bass, resolved down to a third.",
          "E4 D4 C4 B3 A3",
          "C3 B2 A2 G2 F2",
          { ...C_LO, ...FRAG, harmony: "I V6 IV6 V ii6" },
          [],
          "good",
        ),
        'A tie that is none of these "does not make musical sense" (p.73), and neither does an offbeat note that is neither a chord tone nor an anticipation of the next beat (p.67). Both are errors, and so is a broken tie: every note but the last is held over.',
        sync(
          "ex-12.1-unusable",
          "The model with C4 in place of G3 off beat 4: the A3 held into beat 4 under G4 now leaps up to C4 instead of resolving to G3. It is not in the chord, does not resolve by step, and anticipates nothing.",
          K1,
          "C4 B3 A3 C4 F3 C3 D3 G3 C3",
          C_UP,
          ["TN4.TIE.UNUSABLE"],
          "faulty",
        ),
        "Which note carries the harmony? Fourth species is a 1:1 setting shifted, so Punctus reads the beat from the note of that 1:1 **basis**: the offbeat note when it is a consonant chord tone (the resolution of a suspension), else the tied note. A 5-6 over a rising bass therefore implies parallel sixths, not fifths, and is fine (p.73).",
        sync(
          "ex-12.1-five-six",
          "5-6 over a rising bass: the fifths on the beats are heard as the sixths that follow them.",
          "B3 C4 D4 B3 C4",
          "D3 E3 F3 G3 C3",
          { ...C_LO, ...FRAG, harmony: "vii°6 I6 IV V I" },
          [],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "The counterpoint is a 1:1 setting shifted by half a beat: each note enters off the beat and is tied over.",
    "A tied note is a suspension, an anticipation, or a chord tone of the new beat.",
    "A suspension is prepared as a chord tone and resolves down by step; the basis of the beat is its resolution.",
  ],
  drills: [SUSPENSION],
  sources: [
    "Kennan pp.65–67 (syncopation, the three devices)",
    "Kennan pp.67–68 (the suspension), p.73 (syncopated parallels, 5-6)",
  ],
};

export const lesson122: Lesson = {
  id: "12.2",
  title: "Which suspensions",
  status: "draft",
  sections: [
    {
      body: [
        'Some suspensions are to be avoided (p.68). The **2-1** "is awkward because the note of resolution is heard along with the suspended note in the same octave"; **3-4** and **5-4** resolve to a perfect fourth, "normally unusable as an essential interval".',
        sync(
          "ex-12.2-two-one",
          "D4 held over the cantus C4 on beat 2 and resolved down to C4: a 2-1, the resolution sounding with the cantus in the same octave.",
          "D4 C4 E4 B3",
          "G3 C4 A3 G3",
          { ...C_LO, ...FRAG },
          ["TN4.SUSP.AVOIDED"],
          "faulty",
        ),
        sync(
          "ex-12.2-three-four",
          "C4 held under the cantus E4 on beat 2 and resolved down to B3: a 3-4, resolving to a fourth.",
          "G4 E4 F4 D4",
          "C4 B3 A3 B3",
          { ...C_UP, ...FRAG },
          ["TN4.SUSP.AVOIDED"],
          "faulty",
        ),
        'Of the bass suspensions, **6-5** is "possible" and **4-5** poor: the two perfect intervals one after the other sound bare (p.68). Punctus warns of a 4-5. A 9-8 from a **minor** ninth is acceptable, "though less so".',
        sync(
          "ex-12.2-four-five",
          "E3 held in the bass under A4 on beat 2 and resolved down to D3: a 4-5, two perfect intervals in a row.",
          "C5 A4 G4 F4 E4",
          "E3 D3 G3 D3 E3",
          { ...C_UP, ...FRAG },
          ["TN4.SUSP.FOUR_FIVE"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Upward resolution",
      body: [
        'A tied note may resolve **up** by step, a **retardation**: "occasionally found ... especially in the case of the leading tone" (p.67). In the bass retardations "are scarcely ever used" (p.73), so Punctus warns of them there; above, it suggests a downward resolution unless the note is the leading tone rising to the tonic.',
        sync(
          "ex-12.2-retardation",
          "C3 held in the bass under B4 on beat 2 and resolved up to D3: a retardation in the bottom voice.",
          "C5 B4 A4 G4 C5",
          "C3 D3 G3 D3 F3",
          { ...C_UP, ...FRAG },
          ["TN4.RETARDATION"],
          "faulty",
        ),
        "A chordal **seventh** that is tied over behaves like a suspension: prepared, held, and resolved down by step to the offbeat note (p.21).",
        sync(
          "ex-12.2-seventh",
          "F3 under the cantus B4 on beat 2 is the seventh of V4/2, held from beat 1 and then left upward to A3: it must step down.",
          "C5 B4 A4 G4 C5",
          "F3 A3 F3 E3 A3",
          { ...C_UP, ...FRAG },
          ["TN.SEVENTH.RESOLUTION"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "Avoid 2-1 and the suspensions that resolve to a fourth, 3-4 and 5-4.",
    "In the bass 6-5 is fine and 4-5 is bare; 9-8 from a minor ninth is less good.",
    "Resolve down; a retardation is occasional above and scarcely used in the bass. A tied seventh resolves down like a suspension.",
  ],
  drills: [SUSPENSION],
  sources: [
    "Kennan pp.67–69 (the usual suspensions, those to avoid, retardations)",
    "Kennan p.73 Ex.25 (retardation in the bass)",
  ],
};

export const lesson123: Lesson = {
  id: "12.3",
  title: "Anticipations and parallels",
  status: "draft",
  sections: [
    {
      body: [
        'When the offbeat note does not belong to its beat\'s chord but to the next one, held over, it is an **anticipation** (p.71). It is the usual way to approach the final in a cadence. Anticipations are used "considerably less frequently" than suspensions and "seldom ... in chain fashion".',
        sync(
          "ex-12.3-model",
          "Above K5 in G major: suspensions, a held chord tone, and an anticipation of the final on the last beat but one.",
          "B3 A3 G3 B3 A3 B3 G3 F#3 G3",
          K5,
          { ...G_LO, harmony: "I ii6 I6 vi ii6 ii I64 V I" },
          [],
          "good",
        ),
        sync(
          "ex-12.3-chain",
          "Two anticipations in a row at the cadence, the last repeating the final.",
          "B3 A3 G3 B3 A3 B3 A3 G3 G3",
          K5,
          G_LO,
          ["TN4.ANTICIPATION.CHAIN"],
          "good",
        ),
      ],
    },
    {
      heading: "Syncopated parallels",
      body: [
        '"Syncopated parallel octaves and 5ths are avoided just as simultaneous parallel octaves and 5ths are in 1:1 counterpoint" (p.73). Punctus compares the basis of each beat with the next: a chain of 9-8 suspensions is a chain of octaves in disguise.',
        sync(
          "ex-12.3-nine-eight",
          "9-8 suspensions one after another: the resolutions are octaves, beat after beat. The one over E3 also comes from a minor ninth.",
          "G4 F4 E4 D4",
          "C3 F3 E3 D3",
          { ...C_LO, ...FRAG },
          ["TN4.PARALLEL", "TN4.SUSP.MINOR_NINTH"],
          "faulty",
        ),
        "Like any line, the counterpoint does not repeat a note across beats: a note held for two beats loses the syncopation (p.38). Only an anticipation of the final may be repeated as the last note.",
        sync(
          "ex-12.3-repeat",
          "G3 enters on beat 3, is tied into beat 4, and enters again there.",
          "B3 A3 G3 G3 A3 B3 G3 F#3 G3",
          K5,
          G_LO,
          ["TN.MEL.REPEAT"],
          "faulty",
        ),
      ],
    },
  ],
  summary: [
    "An offbeat note may anticipate the next beat's chord, most often at the cadence; not beat after beat.",
    "Syncopated fifths and octaves are parallels too: Punctus compares the basis of each beat.",
    "Do not repeat a note across beats, except an anticipation of the final.",
  ],
  drills: [SUSPENSION],
  sources: [
    "Kennan pp.71–73 (the anticipation, unusable patterns, syncopated parallels)",
    "Kennan p.38 (repeated notes)",
  ],
};

/**
 * A divided-activity example (rulebook-tonal-divided.md) on the 1:1 setting of K1 that the
 * fixtures convert (fixtures/tonal-divided.json, on T1-K1-MODEL): one token per pulse.
 */
const K1_BASIS = { upper: K1, lower: "E3 F3 C3 E3 | F3 A3 E3 G3 | C3" };
const div = (
  id: string,
  caption: string,
  pulse: 2 | 3 | 4,
  upper: string,
  lower: string,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: upper, name: "Upper voice" },
      { notes: lower, name: "Lower voice" },
    ],
    tonal: { ...C_UP, divided: { pulse, ...K1_BASIS } },
    findings,
    verdict,
  },
});
const UP2 = "E5 F5 D5 B4 C5 - G4 E4 | A4 - F4 - G4 A4 B4 - | C5";

export const lesson124: Lesson = {
  id: "12.4",
  title: "Dividing the motion",
  status: "draft",
  sections: [
    {
      body: [
        'The last step of the two-voice work converts a note-against-note setting into quicker values "with the rhythmic activity distributed between the two voices as desired" (p.77). Punctus gives the setting, the **basis**, and a **pulse** of two, three or four notes a beat; you rewrite both voices on that grid.',
        "Each beat keeps its basis chord, which Punctus shows under the staves. The bass begins each beat on its basis note, since that note decides the inversion; the upper voice sounds its basis note somewhere in the beat. The other notes are chord tones and the non-harmonic tones of Stage II.",
        div(
          "ex-12.4-eighths",
          "K1's note-against-note setting in eighths: the motion passes between the voices, sometimes both together, never in a fixed order.",
          2,
          UP2,
          "E3 - F3 - C3 D3 E3 C3 | F3 G3 A3 F3 E3 - G3 D3 | C3",
          [],
          "good",
        ),
        div(
          "ex-12.4-sixteenths",
          "The same setting in sixteenths.",
          4,
          "E5 - - - D5 C5 B4 A4 C5 - - - G4 F4 E4 G4 | A4 - - - F4 G4 A4 F4 G4 - A4 - B4 A4 G4 B4 | C5",
          "E3 F3 G3 E3 F3 - - - C3 D3 E3 D3 E3 - C3 - | F3 G3 A3 G3 A3 - - - E3 F3 G3 F3 G3 - - - | C3",
          [],
          "good",
        ),
        div(
          "ex-12.4-bass",
          "The bass begins beat 3 on E3: a note of the chord, but not the basis C3, so the beat would turn into I6.",
          2,
          UP2,
          "E3 - F3 - E3 D3 E3 C3 | F3 G3 A3 F3 E3 - G3 D3 | C3",
          ["TND.BASIS"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Held notes",
      body: [
        'A note may be held across the beat. Held into a chord it belongs to, it is a chord tone; otherwise it must be a **suspension**, resolved by step to a chord tone within the beat, as in Stage IV. A note struck off the beat is not held for longer than it sounded: "it is normally weak to tie a note to another note of longer value" (p.78).',
        div(
          "ex-12.4-suspension",
          "C5 enters off beat 7 and is held into beat 8 over G3, then falls to B4: a 4-3 suspension.",
          2,
          "E5 F5 D5 B4 C5 - G4 E4 | A4 C5 F4 E4 G4 C5 B4 - | C5",
          "E3 - F3 - C3 D3 E3 C3 | F3 - A3 F3 E3 - G3 D3 | C3",
          [],
          "good",
        ),
        div(
          "ex-12.4-tie",
          "D5 is held from beat 3 into beat 4, where it is not in I6, and then leaps away: a tie that is no suspension.",
          2,
          "E5 F5 D5 B4 C5 D5 - G4 | A4 - F4 - G4 A4 B4 - | C5",
          "E3 - F3 - C3 - E3 C3 | F3 G3 A3 F3 E3 - G3 D3 | C3",
          ["TND.TIE.UNUSABLE"],
          "faulty",
        ),
      ],
    },
    {
      heading: "Keeping the motion going",
      body: [
        '"A cessation of motion in both voices at the same time gives a static and undesirable effect ... but an occasional brief slackening of the motion is quite acceptable" (p.77). And the alternation between the voices "must not occur with mathematical regularity".',
        div(
          "ex-12.4-stop",
          "Nothing moves for the last three sixteenths of beat 2.",
          4,
          "E5 - - - D5 - - - C5 - - - G4 F4 E4 G4 | A4 - - - F4 G4 A4 F4 G4 - A4 - B4 A4 G4 B4 | C5",
          "E3 F3 G3 E3 F3 - - - C3 D3 E3 D3 E3 - C3 - | F3 G3 A3 G3 A3 - - - E3 F3 G3 F3 G3 - - - | C3",
          ["TND.PULSE.GAP"],
          "faulty",
        ),
        div(
          "ex-12.4-alternation",
          "From beat 2 to beat 5 the voices take turns, one beat each, like clockwork.",
          2,
          UP2,
          "E3 - F3 - C3 D3 E3 - | F3 G3 A3 F3 E3 - G3 D3 | C3",
          ["TND.ALTERNATION"],
          "good",
        ),
      ],
    },
    {
      heading: "Your own 1:1 as the basis",
      body: [
        "The Workbook (p.30) chains the stages: write a 1:1, then convert it into quarters, triplets and eighths with the motion shared. In Stage V, choose **Basis: Mine** to rewrite your own finished Stage I on that cantus instead of the given one. It must have no error or warning first. Punctus keeps no answer for your own basis, so the solution button has none to show.",
      ],
    },
  ],
  summary: [
    "Keep each beat's basis chord: the bass on its basis note at the beat, the upper voice sounding its basis note in the beat.",
    "Hold a note across the beat only as a chord tone or a suspension, and not for longer than it sounded.",
    "Share the motion between the voices, without stopping both or taking turns like clockwork.",
  ],
  drills: [SUSPENSION],
  sources: [
    "Kennan p.77 (converting 1:1 with the activity divided, cessation of motion, alternation)",
    "Kennan p.78 (ties into longer values, short rests)",
  ],
};

/** Mixed-ratio florid lines in beat notation (rulebook-tonal-mixed.md), cantus K1 above. */
const MIXED_K1 = { key: "C major", metre: "4/4", cantus: "upper" as const, figures: true };
const florid = (
  id: string,
  caption: string,
  lower: string,
  findings: string[],
  verdict: "good" | "faulty",
): { example: Example } => ({
  example: {
    id,
    caption,
    voices: [
      { notes: K1, name: "Cantus" },
      { notes: lower, name: "Counterpoint" },
    ],
    tonal: MIXED_K1,
    findings,
    verdict,
  },
});

export const lesson125: Lesson = {
  id: "12.5",
  title: "Working with suspensions",
  status: "draft",
  sections: [
    {
      body: [
        "Every tied note is one of four things. Name it before you write on: **S**, a suspension, a note foreign to the new chord that steps down to a chord tone; **H**, a harmony tone kept, a note that belongs to the new chord too; **A**, an anticipation arriving, the note that came early now meeting its chord; **U**, unusable, a tie that is none of these.",
        "A suspension also gets its **figures**: the interval with the other voice as the tied note meets the new beat, then as it resolves. Above the bass the usual ones are 7-6, 4-3 and 9-8; with the suspension in the bass, 2-3 (p.67). The **Label the ties** exercise (Stage IV, Suspensions) delays one voice of a note-against-note setting by half a beat and asks you to label each tie.",
        "To **make** suspensions, take a setting and delay single notes: where a voice steps down from one beat to the next, holding the earlier note over the beat turns it into a suspension. The **Ties** exercise (Stage V, Suspensions) asks for a suspension at a marked beat, or for several, some in each voice.",
      ],
    },
    {
      heading: "Delayed and ornamented resolutions",
      body: [
        "The resolution need not come at once. Kennan shows suspensions whose resolution is **delayed** by a note between, a leap to another chord tone or a step the other way, before the suspended note falls to its resolution (p.69 Ex.19). Punctus accepts these: the held note must still reach the step below within the beat.",
        div(
          "ex-12.5-delayed",
          "D5 held into beat 3 over C3 (a ninth), then B4, then the resolution C5: a 9-8 delayed by a note between.",
          4,
          "E5 D5 C5 - | D5 - - - | - B4 C5 - | G4 A4 - G4 | A4 B4 A4 G4 | F4 - G4 A4 | G4 - A4 - | B4 - - - | C5",
          "E3 - D3 E3 | F3 E3 D3 E3 | C3 D3 C3 D3 | E3 - F3 G3 | F3 - G3 - | A3 G3 - F3 | E3 D3 E3 F3 | G3 F3 G3 D3 | C3",
          [],
          "good",
        ),
      ],
    },
    {
      heading: "Several suspensions, and chains",
      body: [
        "In a florid line suspensions keep the motion pressing forward. A **chain** is a run of them in one voice, each resolution held over as the next suspension (p.70 Ex.21): the bass below falls 9-10, 9-10, 7-8, 9-10, the second resolved late after a G. Stage VI with suspensions asks for at least three; in three voices, **A chain of suspensions** asks for a chain in any voice.",
        florid(
          "ex-12.5-passage",
          "Below K1: four bass suspensions on beats 2 to 5, each a tied note falling by step, the one on beat 3 delayed by G.",
          "r+C4 -+B3 -+G3+A3:2 -+G3 | -+F3 -+E3 -+D3 G3 | C3",
          ["TN2.MEL.STEP_LEAP", "TNF.STALL"],
          "good",
        ),
      ],
    },
  ],
  summary: [
    "Label every tie: S (with figures), H, A or U.",
    "Make a suspension by delaying a note that steps down from the beat before.",
    "A resolution may be delayed by a note between; a chain holds each resolution over as the next suspension.",
  ],
  drills: [SUSPENSION],
  sources: [
    "Kennan pp.65–68 (the tied note's functions, the figures)",
    "Kennan p.69 Ex.19–20 (delayed and ornamented resolutions), p.70 Ex.21 (chains)",
    "Kennan Workbook pp.31–34, p.49 (the suspension exercises)",
  ],
};

export const lesson126: Lesson = {
  id: "12.6",
  title: "Self-test: chapters 4 to 6",
  status: "draft",
  sections: [
    {
      body: [
        "Kennan's self-test after the two-voice species (p.78) asks about suspensions, fourth species, modulation, chromatic notes and the names of non-harmonic tones. These are Punctus's own questions on those points.",
        "Pick an answer and Punctus marks it, says why and names Kennan's page. Nothing is recorded: take the test as often as you like.",
      ],
    },
  ],
  summary: [
    "Suspensions bring dissonance on the beat and keep the rhythm moving.",
    "2-1, 3-4 and 5-4 are avoided in two voices; 6-5 is the usable suspension into a fifth.",
  ],
  drills: [
    {
      kind: "quiz",
      pool: [],
      presentation: "melodic",
      sense: "score",
      questions: 0,
      title: "Questions on chapters 4 to 6",
      quiz: "ST-K6",
    },
  ],
  sources: ["Kennan p.78 (self-test on chapters 4–6); the pages of each answer are given with it"],
};
