/**
 * What the rule selector says about each parameter: a title, one line on what it does, the group
 * it sits in, the rule it changes, and the sources it rests on. The sources are the "Basis"
 * columns of the rulebooks' §5 tables (counterpoint-rulebook.md and rulebook-*-species.md) and
 * rule-profile-comparison.md §8-§10; nothing here is new. Rules (CP1.*, MEL.*, TN.* and so on)
 * take their title and sources from feedback/explanations.ts instead. A test fails if a
 * parameter that a profile can change has no entry.
 */

export type Group =
  | "Opening and close"
  | "Intervals between the voices"
  | "Dissonance"
  | "Suspensions"
  | "Perfect intervals"
  | "Motion"
  | "Spacing and crossing"
  | "Melody"
  | "Rhythm"
  | "Harmony"
  | "Writing a cantus";

export const GROUP_ORDER: readonly Group[] = [
  "Opening and close",
  "Intervals between the voices",
  "Dissonance",
  "Suspensions",
  "Perfect intervals",
  "Motion",
  "Spacing and crossing",
  "Melody",
  "Rhythm",
  "Harmony",
  "Writing a cantus",
];

/** A choice's options: the stored value and what the student reads. */
export type Options = readonly (readonly [string, string])[];

export interface ParamMeta {
  title: string;
  what: string;
  group: Group;
  /** The rule whose findings this setting changes (for "Why?" and for "Change this rule"). */
  rule?: string;
  /** Options for a choice, or for a set (an array value: tick any of them). */
  options?: Options;
  /** For a number: its unit as the student reads it, and the range offered. */
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  /** The sources, as the rulebook's §5 table gives them. */
  basis: string;
  /** Not offered: an internal setting the student has no reason to change. */
  hidden?: boolean;
}

export const PARAM_META: Readonly<Record<string, ParamMeta>> = {
  // ---- first-species parameters (counterpoint-rulebook.md §5); every species carries them ----
  max_parallel_imperfect_run: {
    title: "Thirds or sixths in a row",
    what: "How many parallel thirds or sixths may follow one another before it is pointed out.",
    group: "Motion",
    rule: "CP1.IMPERFECT.RUN",
    unit: "in a row",
    min: 2,
    max: 8,
    basis: 'Mann n.2 p.21; Kennan p.37 ("three or four"); Gran Part 3',
  },
  leap_recovery_min_semis: {
    title: "Leap that needs a step back",
    what: "The size of leap, in semitones, above which the line should turn back by step.",
    group: "Melody",
    rule: "MEL.LEAP.RECOVERY",
    unit: "semitones",
    min: 3,
    max: 12,
    basis: "Punctus default; Kennan's profile uses 8",
  },
  ambitus_warn_semis: {
    title: "Range of the line: warning from",
    what: "The span, in semitones, at which a wide range becomes a warning.",
    group: "Melody",
    rule: "MEL.RANGE.AMBITUS",
    unit: "semitones",
    min: 12,
    max: 24,
    basis: "Kennan p.11; Fux p.79",
  },
  ambitus_error_semis: {
    title: "Range of the line: error from",
    what: "The span, in semitones, at which the range becomes an error.",
    group: "Melody",
    rule: "MEL.RANGE.AMBITUS",
    unit: "semitones",
    min: 12,
    max: 28,
    basis: "Kennan p.11; Fux p.79",
  },
  lower_ambitus_error_semis: {
    title: "Range of a lower line: error from",
    what: "For a counterpoint below the cantus, the span in semitones at which the range becomes an error, where it is wider than for an upper line (0: the same).",
    group: "Melody",
    rule: "MEL.RANGE.AMBITUS",
    unit: "semitones",
    min: 0,
    max: 28,
    basis: "Kennan Ex.15a p.59 (Q153)",
  },
  spacing_warn_semis: {
    title: "Widest spacing",
    what: "How far apart, in semitones, the voices may be before it is a warning.",
    group: "Spacing and crossing",
    rule: "CP1.SPACING.WIDE",
    unit: "semitones",
    min: 12,
    max: 36,
    basis: "Kennan p.38",
  },
  spacing_suggest_semis: {
    title: "Wide spacing that lasts: from",
    what: "The spacing, in semitones, that is pointed out when it lasts.",
    group: "Spacing and crossing",
    rule: "CP1.SPACING.SUSTAINED",
    unit: "semitones",
    min: 12,
    max: 24,
    basis: "Jeppesen p.112; S&S p.19",
  },
  spacing_suggest_notes: {
    title: "Wide spacing that lasts: for",
    what: "How many notes in a row the wide spacing must last to be pointed out.",
    group: "Spacing and crossing",
    rule: "CP1.SPACING.SUSTAINED",
    unit: "notes",
    min: 1,
    max: 8,
    basis: "Punctus default (Open Music Theory)",
  },
  similar_share_suggest: {
    title: "Share of similar motion",
    what: "The share of moves in similar or parallel motion above which it is pointed out.",
    group: "Motion",
    rule: "CP1.MOTION.SIMILAR_SHARE",
    unit: "share",
    min: 0.2,
    max: 1,
    step: 0.05,
    basis: "Fux p.27",
  },
  max_repetitions_total: {
    title: "Repeated notes in the line",
    what: "How many times the line may repeat a note before it is pointed out.",
    group: "Melody",
    rule: "MEL.REPEAT.COUNT",
    unit: "repeats",
    min: 0,
    max: 6,
    basis: "Mann n.3 p.29; Fux Fig.5",
  },
  crossing_suggest_bars: {
    title: "Voice crossing",
    what: "How many bars the voices may cross before it is pointed out (0: any crossing).",
    group: "Spacing and crossing",
    rule: "CP1.CROSSING.EXTENDED",
    unit: "bars",
    min: 0,
    max: 8,
    basis: "Fux Fig.14; S&S p.19 and Gran Part 3 point out any crossing",
  },
  closing_classes: {
    title: "Closing intervals",
    what: "Which perfect consonances the exercise may end on.",
    group: "Opening and close",
    rule: "CP1.CLOSE.INTERVAL",
    options: [
      ["1", "Unison"],
      ["5", "Fifth"],
      ["8", "Octave"],
    ],
    basis: "Fux p.28; Fux literal allows any perfect consonance (rule-profile-comparison.md §3)",
  },
  leap_share_suggest: {
    title: "Share of leaps",
    what: "The share of leaps in the line above which it is pointed out.",
    group: "Melody",
    rule: "MEL.STEPWISE.SHARE",
    unit: "share",
    min: 0.2,
    max: 1,
    step: 0.05,
    basis: "Kennan p.20",
  },
  simultaneous_leap_max_semis: {
    title: "Both voices leaping",
    what: "The largest leap, in semitones, both voices may make at once in the same direction.",
    group: "Motion",
    rule: "CP1.LEAP.SIMULTANEOUS",
    unit: "semitones",
    min: 3,
    max: 12,
    basis: "Jeppesen p.112; S&S p.19",
  },
  flat_mixed_window: {
    title: "B-flat and B-natural close together",
    what: "How many notes apart a B-flat and a B-natural must be.",
    group: "Melody",
    rule: "MEL.FLAT.MIXED",
    unit: "notes",
    min: 1,
    max: 8,
    basis: "Fux/Mann p.54; Gauldin 16c p.19; window a Punctus default (Q11)",
  },
  opening_unison_leap: {
    title: "Opening unison left by a skip",
    what: "Whether the counterpoint may leave an opening unison by a skip.",
    group: "Opening and close",
    rule: "CP1.UNISON.LEFT_BY_SKIP",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis:
      "Fux/Mann p.39 (not allowed); Jeppesen pp.112-113 and Kirnberger allow it (rule-profile-comparison.md §10)",
  },
  major_sixth_up: {
    title: "Rising major sixth",
    what: "A leap up by a major sixth in the counterpoint.",
    group: "Melody",
    rule: "MEL.INTERVAL.FORBIDDEN",
    basis:
      "Fux/Mann p.37; the masters write it, so it is off in Salzer and Schachter (rule-profile-comparison.md §10)",
  },
  phrygian_fifth_close: {
    title: "Phrygian close on the fifth",
    what: "In Phrygian with the counterpoint above, closing on a fifth reached from a major third.",
    group: "Opening and close",
    rule: "CP1.CLOSE.INTERVAL",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis:
      "Fux/Mann p.28 (not allowed); Jeppesen p.112 rule 2 and pp.113, 150 (rule-profile-comparison.md §10)",
  },
  major_sixth_down: {
    title: "Falling major sixth",
    what: "A leap down by a major sixth in the counterpoint.",
    group: "Melody",
    rule: "MEL.INTERVAL.FORBIDDEN",
    basis: "Fux/Mann p.37 (forbidden); Prout §17 allows every sixth",
  },
  dim_leap_return: {
    title: "Diminished leap that turns back",
    what: "A leap of a diminished fourth, fifth or seventh, when the next note lies within it.",
    group: "Melody",
    rule: "MEL.INTERVAL.FORBIDDEN",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux/Mann p.37 (not allowed); Prout §19 (allowed)",
  },
  open_tonic_chord: {
    title: "Opening on the tonic chord",
    what: "Beginning on a third or a fifth above the tonic in the lower voice, not only on a perfect consonance.",
    group: "Opening and close",
    rule: "CP1.OPEN.INTERVAL",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux pp.28, 31 (a perfect consonance); Prout §§123, 182, 229, 266 (the tonic chord)",
  },
  key_raised_degrees: {
    title: "Raised sixth and seventh as scale notes",
    what: "The raised sixth and seventh above the tonic (the minor key's leading tone and its major sixth) count as notes of the key, not as ficta.",
    group: "Melody",
    rule: "CP1.MODE.FICTA_NONCADENTIAL",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux p.39 (ficta, at the cadence); Prout §§186, 219-220 (scale notes of the minor key)",
  },
  cantus_lt_close: {
    title: "Cantus ending on the leading tone",
    what: "When the cantus ends 7-1, the counterpoint takes the second degree: a minor third above or a major sixth below.",
    group: "Opening and close",
    rule: "CP1.CAD.PENULT_INTERVAL",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux p.28 (the cantus ends 2-1); Prout §§120-122",
  },
  cadence_bass_dominant: {
    title: "Bass leaping from dominant to tonic",
    what: "The counterpoint below takes the dominant in the second-last bar and leaps to the tonic.",
    group: "Opening and close",
    rule: "CP1.CAD.APPROACH",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux p.28 (step into the final); Prout §§119-120, 184, 309",
  },

  // ---- first-species rule severities that species 2-5 keep as parameters ----
  spacing_max_twelfth: {
    title: "Voices more than a twelfth apart",
    what: "Spacing wider than a twelfth.",
    group: "Spacing and crossing",
    rule: "CP1.SPACING.TWELFTH",
    basis: "Gauldin 16c p.29; an option (Q17)",
  },
  overlap: {
    title: "Overlapping voices",
    what: "One voice moving past where the other just was.",
    group: "Spacing and crossing",
    rule: "CP1.OVERLAP",
    basis: "S&S p.19 (Q16)",
  },
  consecutive_perfect_contrary: {
    title: "Fifths or octaves in a row by contrary motion",
    what: "Two fifths or two octaves in a row, the voices moving in opposite directions.",
    group: "Perfect intervals",
    rule: "CP1.PERFECT.CONSECUTIVE_CONTRARY",
    basis: "Fux 1725 p.42 Rule 1 (off in strict); S&S p.18 (an error); Gran Part 3 (a warning)",
  },
  outline_dissonant: {
    title: "Dissonant outline",
    what: "A run in one direction that outlines a dissonant interval.",
    group: "Melody",
    rule: "MEL.OUTLINE.DISSONANT",
    basis: "S&S pp.7-8; Gauldin 16c p.19",
  },
  double_leap_strict: {
    title: "Two leaps in a row (strict)",
    what: "Two leaps in the same direction that are not both thirds.",
    group: "Melody",
    rule: "MEL.LEAP.CONSECUTIVE_STRICT",
    basis: "S&S pp.6-7; Jeppesen p.119; S&S p.65",
  },
  flat_mixed: {
    title: "B-flat and B-natural close together",
    what: "A B-flat and a B-natural within a few notes of each other.",
    group: "Melody",
    rule: "MEL.FLAT.MIXED",
    basis: "Fux/Mann p.54; Gauldin 16c p.19 (Q11)",
  },
  repeat_triple: {
    title: "Note held for three bars",
    what: "The same note three times in a row.",
    group: "Melody",
    rule: "MEL.REPEAT.TRIPLE",
    basis: "Fux Fig.15 (Q60)",
  },
  leading_tone: {
    title: "Raised leading tone at the cadence",
    what: "Whether the cadence must raise the leading tone.",
    group: "Opening and close",
    rule: "CP1.CAD.LEADING_TONE",
    basis: "Fux p.28; customary but optional in Gran Part 3",
  },
  imperfect_run: {
    title: "Too many thirds or sixths in a row",
    what: "How serious a long run of parallel thirds or sixths is.",
    group: "Motion",
    rule: "CP1.IMPERFECT.RUN",
    basis: "Mann n.2 p.21; Gran Part 3",
  },
  minor_sixth_down: {
    title: "Falling minor sixth",
    what: "A leap down by a minor sixth in the counterpoint.",
    group: "Melody",
    rule: "MEL.INTERVAL.FORBIDDEN",
    basis:
      "Fux/Mann p.37 (forbidden), but Fux writes it in Figs.41, 42, 57 and 75 (Q56); Prout §17 allows every sixth",
  },
  mel_leap_severity: {
    title: "Leaps not recovered",
    what: "Severity of a leap not followed by a step back, or two leaps in a row in one direction.",
    group: "Melody",
    rule: "MEL.LEAP.RECOVERY",
    basis: "Fux Fig.35; Jeppesen p.130",
  },
  lt_skip_up: {
    title: "Leading tone left by a skip up",
    what: "The leading tone left by an upward skip instead of rising to the final.",
    group: "Melody",
    rule: "MEL.LEADING_TONE.SKIP_UP",
    basis: "Jeppesen p.111; S&S p.8",
  },
  repeat: {
    title: "Repeated note",
    what: "The same note struck twice in a row in the counterpoint.",
    group: "Melody",
    options: [
      ["error", "Error"],
      ["warning", "Warning"],
      ["inherit", "As in first species"],
    ],
    basis: "Jeppesen p.114; S&S p.42, p.78, p.101; Fux literal follows first species",
  },

  // ---- second species and 3:1 (rulebook-second-species.md §5, §8) ----
  accented_perfects: {
    title: "Fifths or octaves on successive downbeats",
    what: "The same perfect interval on two downbeats in a row, with a note between.",
    group: "Perfect intervals",
    rule: "CP2.PERFECT.ACCENTED",
    basis: "Fux p.43; Jeppesen p.117; S&S pp.41-42 (avoided as a rule)",
  },
  accented_save_leap: {
    title: "Saved by a skip",
    what: "The skip inside the bar that saves fifths or octaves on successive downbeats (0: never saved).",
    group: "Perfect intervals",
    rule: "CP2.PERFECT.ACCENTED",
    options: [
      ["0", "Never saved"],
      ["3", "A third or more"],
      ["4", "A fourth or more"],
      ["5", "A fifth or more"],
    ],
    basis: "Fux pp.43-44 (a fourth); Jeppesen p.117 and S&S (never)",
  },
  accented_save_step: {
    title: "Saved by contrary steps",
    what: "Fifths or octaves on successive downbeats saved when the second is reached by step in contrary motion and left the same way.",
    group: "Perfect intervals",
    rule: "CP2.PERFECT.ACCENTED",
    options: [
      ["false", "Not saved"],
      ["true", "Saved"],
    ],
    basis: "S&S pp.41-42, Ex.2-7",
  },
  accented_direct: {
    title: "Direct fifth or octave between downbeats",
    what: "A perfect interval on a downbeat reached by similar motion from the previous downbeat.",
    group: "Perfect intervals",
    rule: "CP2.PERFECT.ACCENTED_DIRECT",
    basis: "Fux p.44, Figs.31-32 (Punctus's reading); S&S p.42 (no new problems)",
  },
  afterbeat_perfects: {
    title: "Fifths or octaves on successive weak beats",
    what: "The same perfect interval on two weak beats in a row.",
    group: "Perfect intervals",
    rule: "CP2.PERFECT.AFTERBEAT",
    basis: "S&S p.42 and p.106; Cherubini p.14",
  },
  weak_unison_exit: {
    title: "Weak-beat unison left in the same direction",
    what: "A weak-beat unison left by step in the same direction the counterpoint came in.",
    group: "Intervals between the voices",
    rule: "CP2.UNISON.WEAK_EXIT",
    basis: "Jeppesen pp.116-117; S&S p.41",
  },
  weak_unison_skip: {
    title: "Weak-beat unison left by a skip",
    what: "A unison on a weak beat left by a skip.",
    group: "Intervals between the voices",
    rule: "CP2.UNISON.WEAK_EXIT",
    basis: "Jeppesen pp.116-117; S&S p.41; Fux Fig.46",
  },
  penult_fifth: {
    title: "Fifth before the cadence",
    what: "Fux's fifth on the downbeat of the next-to-last bar (counterpoint above).",
    group: "Opening and close",
    rule: "CP2.CAD.PENULT_FIFTH",
    basis: "Fux p.42; Cherubini p.14; not asked for by S&S p.42",
  },
  whole_note_bars: {
    title: "Whole notes allowed near the end",
    what: "Which bars before the last may hold a whole note instead of two halves.",
    group: "Rhythm",
    rule: "CP2.RHYTHM.WHOLE_NOTE",
    options: [
      ["penultimate", "Next-to-last bar"],
      ["antepenultimate", "The bar before that"],
    ],
    basis: "S&S p.39; Fux figures; Jeppesen p.114",
  },
  downbeat_same_run: {
    title: "Same interval on many downbeats: after",
    what: "How many downbeats in a row may hold the same interval.",
    group: "Intervals between the voices",
    rule: "CP2.DOWNBEAT.SAME_RUN",
    unit: "downbeats",
    min: 2,
    max: 6,
    basis: "S&S p.41",
  },
  downbeat_same_run_severity: {
    title: "Same interval on many downbeats",
    what: "The same interval on several downbeats in a row.",
    group: "Intervals between the voices",
    rule: "CP2.DOWNBEAT.SAME_RUN",
    basis: "S&S p.41",
  },
  leap_across_bar: {
    title: "Skip across the bar line not turned",
    what: "A skip across the bar line not followed by a change of direction.",
    group: "Melody",
    rule: "CP2.MEL.LEAP_ACROSS_BAR",
    basis: "S&S pp.43, 46",
  },
  ternary_dissonant_beats: {
    title: "3:1: weak beats that may be dissonant",
    what: "Which weak beats of a 3:1 bar may hold a passing dissonance.",
    group: "Dissonance",
    rule: "CP2.TERNARY.DISSONANT_BEAT",
    options: [
      ["2", "The middle note"],
      ["3", "The last note"],
    ],
    basis: "Fux p.49 (middle only); S&S pp.76-77 (either); Jeppesen p.119 (none)",
  },
  passing_leap_third: {
    title: "Passing note left by a third",
    what: "A weak-beat dissonance reached by step from the downbeat and left by a third the other way, to a note a step from that downbeat (counterpoint above).",
    group: "Dissonance",
    rule: "CP2.VERT.WEAK_DISSONANCE",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux p.41, S&S p.40 (passing notes only); Prout §§165-166",
  },
  changing_notes: {
    title: "3:1: changing notes",
    what: "The second and third notes of a 3:1 bar a step either side of the next downbeat, a third apart, either of them dissonant.",
    group: "Dissonance",
    rule: "CP2.VERT.WEAK_DISSONANCE",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux p.49, S&S pp.76-77 (passing notes only); Prout §237",
  },

  // ---- third species (rulebook-third-species.md §5) ----
  rest_quarters: {
    title: "Opening rest",
    what: "The longest rest, in quarters, the counterpoint may begin with.",
    group: "Rhythm",
    rule: "CP3.RHYTHM.REST",
    unit: "quarters",
    min: 0,
    max: 3,
    basis: "Fux n.5 p.53; S&S p.56; Cherubini p.16; Jeppesen p.119",
  },
  penult_shapes: {
    title: "Rhythm of the next-to-last bar",
    what: "Which rhythms the next-to-last bar may have.",
    group: "Rhythm",
    rule: "CP3.RHYTHM.BAR",
    options: [
      ["quarters", "Four quarters"],
      ["halves", "Two halves"],
      ["whole", "A whole note"],
    ],
    basis: "Fux Figs.53-54; S&S p.56; Jeppesen p.119",
  },
  third_beat: {
    title: "Dissonance on the third quarter",
    what: "Whether the half-bar quarter may be dissonant, and how.",
    group: "Dissonance",
    rule: "CP3.VERT.THIRD_BEAT",
    options: [
      ["never", "Never"],
      ["passing", "Passing"],
      ["passing_or_neighbour", "Passing or neighbour"],
    ],
    basis: "Fux pp.50-51 (passing); Jeppesen pp.123-124 (never); S&S p.59 (also a neighbour)",
  },
  dissonant_neighbour: {
    title: "Dissonant neighbour notes",
    what: "Which neighbour notes a weak beat may hold as a dissonance (halves in second species, quarters in third and fifth).",
    group: "Dissonance",
    rule: "CP3.VERT.WEAK_DISSONANCE",
    options: [
      ["none", "None"],
      ["lower", "Lower only"],
      ["both", "Both"],
    ],
    basis:
      "Jeppesen pp.124-125 (lower); Fux shows none; S&S pp.58-59 (both); Prout §§171, 207-216 (both, also in second species)",
  },
  cambiata_up: {
    title: "Ascending cambiata",
    what: "The cambiata figure rising instead of falling.",
    group: "Dissonance",
    rule: "CP3.CAMBIATA.UP",
    basis: "Fux p.51 and Jeppesen p.125 give only the falling form; S&S pp.62-63 accept it rising",
  },
  double_neighbour: {
    title: "Double neighbour",
    what: "Upper and lower neighbours around one note, by skip between them.",
    group: "Dissonance",
    rule: "CP3.VERT.WEAK_DISSONANCE",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "S&S pp.59-62",
  },
  double_passing: {
    title: "Two passing dissonances in a row",
    what: "Two passing quarters filling a fourth, as in a master's setting.",
    group: "Dissonance",
    rule: "CP3.VERT.THIRD_BEAT",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "S&S Ex.3-41a (rule-profile-comparison.md §10)",
  },
  cadence_lt_leap: {
    title: "Leading tone that leaps to the final",
    what: "The leading tone on the next-to-last quarter, then a third down and a fourth up to the final.",
    group: "Opening and close",
    rule: "CP1.CAD.APPROACH",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Mozart in S&S p.70; Jeppesen p.126 (rule-profile-comparison.md §10)",
  },
  near_perfects: {
    title: "Fifths or octaves a few notes apart",
    what: "The same fifth or octave with only one or two quarters between them.",
    group: "Perfect intervals",
    rule: "CP3.PERFECT.NEAR",
    basis: "S&S p.64; Cherubini p.16; Jeppesen p.126",
  },
  downbeat_perfect_run: {
    title: "Same perfect consonance on many downbeats",
    what: "The same perfect interval on several downbeats in a row.",
    group: "Perfect intervals",
    rule: "CP3.PERFECT.DOWNBEAT_RUN",
    basis: "S&S pp.64-65",
  },
  open_imperfect_after_rest: {
    title: "Imperfect consonance after an opening rest",
    what: "Whether the first note after an opening rest may be a third or sixth.",
    group: "Opening and close",
    rule: "CP3.OPEN.INTERVAL",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Jeppesen p.125",
  },
  skip_up_accented: {
    title: "Upward skip from an accented quarter",
    what: "A skip up from the first or third quarter.",
    group: "Melody",
    rule: "CP3.MEL.SKIP_UP_FROM_ACCENTED",
    basis: "Jeppesen p.120",
  },
  weak_third_down: {
    title: "Skip of a third down not recovered",
    what: "A skip down a third from a weak quarter not filled in afterwards.",
    group: "Melody",
    rule: "CP3.MEL.LOWER_THIRD_RECOVERY",
    basis: "Jeppesen p.121 n.",
  },
  leap_after_run: {
    title: "Skip after a long run",
    what: "A skip the same way after four or more steps in one direction.",
    group: "Melody",
    rule: "CP3.MEL.LEAP_AFTER_RUN",
    basis: "S&S p.65",
  },

  // ---- fourth species (rulebook-fourth-species.md §5) ----
  open_rest: {
    title: "Opening rest",
    what: "Beginning after a rest.",
    group: "Rhythm",
    rule: "CP4.RHYTHM.OPEN_REST",
    basis: "Fux Figs.74-78; S&S pp.87, 107; Jeppesen p.133; Cherubini p.18",
  },
  penult_whole: {
    title: "Whole note in the next-to-last bar",
    what: "Whether the next-to-last bar may hold a whole note.",
    group: "Rhythm",
    rule: "CP4.RHYTHM.BAR",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Jeppesen p.134",
  },
  max_untied_run: {
    title: "Bars without a tie: after",
    what: "How many bars in a row may go without a tie.",
    group: "Suspensions",
    rule: "CP4.SYNC.BROKEN_RUN",
    unit: "bars",
    min: 1,
    max: 6,
    basis: "Cherubini p.18",
  },
  broken_run: {
    title: "Too many bars without a tie",
    what: "Several bars in a row without a tie.",
    group: "Suspensions",
    rule: "CP4.SYNC.BROKEN_RUN",
    basis: "Cherubini p.18",
  },
  sync_share_min: {
    title: "Ties written: at least",
    what: "The share of possible ties that should be written.",
    group: "Suspensions",
    rule: "CP4.SYNC.SHARE",
    unit: "share",
    min: 0,
    max: 1,
    step: 0.05,
    basis: "Punctus default",
  },
  sync_share: {
    title: "Too few ties",
    what: "Fewer ties than the share above.",
    group: "Suspensions",
    rule: "CP4.SYNC.SHARE",
    basis: "Punctus default",
  },
  susp_9_8: {
    title: "9-8 suspension",
    what: "A suspension of a ninth resolving to an octave (counterpoint above).",
    group: "Suspensions",
    rule: "CP4.SUSP.KIND",
    basis: "S&S p.81; Fux pp.56-57; Jeppesen p.132",
  },
  susp_2_1: {
    title: "2-1 suspension",
    what: "A suspension of a second resolving to a unison (counterpoint below).",
    group: "Suspensions",
    rule: "CP4.SUSP.KIND",
    basis: "S&S p.81; Fux pp.56-57, 59; Jeppesen p.132",
  },
  susp_4_5: {
    title: "4-5 suspension",
    what: "A suspension of a fourth resolving to a fifth (counterpoint below).",
    group: "Suspensions",
    rule: "CP4.SUSP.KIND",
    basis: "S&S pp.81-82; Fux p.58; Jeppesen p.132",
  },
  susp_7_8: {
    title: "7-8 suspension",
    what: "A suspension of a seventh resolving up to an octave.",
    group: "Suspensions",
    rule: "CP4.SUSP.KIND",
    basis: "All the sources",
  },
  susp_altered: {
    title: "Augmented or diminished suspension",
    what: "A suspension that is an augmented or diminished interval.",
    group: "Suspensions",
    rule: "CP4.SUSP.ALTERED",
    basis: "S&S p.81; Jeppesen p.132 n.12",
  },
  lt_suspension_up: {
    title: "Leading tone suspended below the tonic",
    what: "A suspended leading tone rising a step to the tonic instead of falling.",
    group: "Suspensions",
    rule: "CP4.SUSP.RESOLUTION",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Fux pp.56, 59-60, S&S pp.80-81 (every suspension falls); Prout §§255, 298",
  },
  susp_chain_max: {
    title: "One suspension in a row: after",
    what: "How many of the same suspension may follow one another.",
    group: "Suspensions",
    rule: "CP4.SUSP.CHAIN",
    unit: "in a row",
    min: 2,
    max: 8,
    basis: "S&S p.84",
  },
  susp_chain: {
    title: "Too many of one suspension in a row",
    what: "A long chain of the same suspension.",
    group: "Suspensions",
    rule: "CP4.SUSP.CHAIN",
    basis: "S&S p.84",
  },
  consonant_share: {
    title: "More consonant than dissonant ties",
    what: "More consonant syncopations than dissonant ones.",
    group: "Suspensions",
    rule: "CP4.SYNC.CONSONANT_SHARE",
    basis: "S&S p.83; Jeppesen p.132",
  },
  weak_perfect_run: {
    title: "Same perfect interval on second halves: after",
    what: "How many second halves in a row may hold the same perfect interval (0: no limit).",
    group: "Perfect intervals",
    rule: "CP4.PERFECT.WEAK_RUN",
    unit: "in a row",
    min: 0,
    max: 6,
    basis: "S&S p.84",
  },
  weak_perfect_run_severity: {
    title: "Same perfect interval on many second halves",
    what: "The same perfect interval on several second halves in a row.",
    group: "Perfect intervals",
    rule: "CP4.PERFECT.WEAK_RUN",
    basis: "S&S p.84",
  },
  cad_suspension: {
    title: "No cadential suspension",
    what: "A close without the suspension before the final.",
    group: "Opening and close",
    rule: "CP4.CAD.SUSPENSION",
    basis: "Fux p.60; Jeppesen p.133; Cherubini pp.18-19; S&S pp.87, 107",
  },
  suspended_fifths_4_5: {
    title: "Fifths behind a 4-5 suspension",
    what: "Parallel fifths around a 4-5 suspension below.",
    group: "Perfect intervals",
    rule: "CP4.PERFECT.SUSPENDED",
    basis: "Fux writes it in Fig.76 (Q57)",
  },

  // ---- fifth species (rulebook-fifth-species.md §5) ----
  whole: {
    title: "Whole note before the last bar",
    what: "A whole note anywhere but the last bar.",
    group: "Rhythm",
    rule: "CP5.RHYTHM.WHOLE",
    basis: "S&S p.101",
  },
  short_long: {
    title: "Two quarters, then a half",
    what: "A half on the third quarter straight after two quarters.",
    group: "Rhythm",
    rule: "CP5.RHYTHM.SHORT_LONG",
    basis: "S&S p.103; Fux p.67; Jeppesen p.140",
  },
  uniform_max: {
    title: "One note value for too long: after",
    what: "How many eighths' worth of one note value in a row (0: no limit).",
    group: "Rhythm",
    rule: "CP5.RHYTHM.UNIFORM",
    unit: "eighths",
    min: 0,
    max: 40,
    basis: "S&S pp.102-104; the length is a Punctus default",
  },
  uniform: {
    title: "One note value for too long",
    what: "A long stretch in a single note value.",
    group: "Rhythm",
    rule: "CP5.RHYTHM.UNIFORM",
    basis: "S&S pp.102-104",
  },
  rhythm_repeat: {
    title: "Same rhythm two bars running",
    what: "Two bars in a row with the same rhythm.",
    group: "Rhythm",
    rule: "CP5.RHYTHM.REPEAT",
    basis: "S&S p.103",
  },
  eighth_count: {
    title: "Too many eighths in a bar",
    what: "More than one pair of eighths in a bar.",
    group: "Rhythm",
    rule: "CP5.EIGHTH.COUNT",
    basis: "S&S p.103; Cherubini p.19",
  },
  four_eighths: {
    title: "Four eighths on the second half",
    what: "A group of four eighths on the second half of a bar, counted as one group.",
    group: "Rhythm",
    rule: "CP5.RHYTHM.PLACE",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "S&S pp.102-103 (pairs only); Prout §§304-305",
  },
  eighth_leap_in: {
    title: "Leap into eighths",
    what: "A leap into the first of a pair of eighths.",
    group: "Melody",
    rule: "CP5.EIGHTH.MOTION",
    basis: "S&S p.103; Jeppesen pp.93-94",
  },
  eighth_upper_neighbour: {
    title: "Eighths turning back above",
    what: "A pair of eighths forming an upper neighbour.",
    group: "Melody",
    rule: "CP5.EIGHTH.MOTION",
    basis: "Jeppesen p.94",
  },
  decoration_leap_up: {
    title: "Decoration that leaps up from the suspension",
    what: "An upward leap from the suspended note before it resolves.",
    group: "Suspensions",
    rule: "CP5.SUSP.DECORATION",
    basis: "S&S p.104",
  },
  early_resolution: {
    title: "Suspension resolved on the second quarter",
    what: "A suspension that resolves early, on the second quarter.",
    group: "Suspensions",
    rule: "CP5.SUSP.EARLY_RESOLUTION",
    basis: "S&S p.104; Jeppesen pp.143, 148",
  },
  half_after_quarter: {
    title: "Dissonant half after a quarter",
    what: "A dissonant half note on a weak beat following a quarter.",
    group: "Dissonance",
    rule: "CP5.VERT.WEAK_DISSONANCE",
    basis: "Jeppesen p.142",
  },
  third_quarter: {
    title: "Dissonance on the third quarter",
    what: "Whether the half-bar quarter may be dissonant, and how.",
    group: "Dissonance",
    rule: "CP5.VERT.THIRD_QUARTER",
    options: [
      ["passing", "Passing"],
      ["after_half_descending", "Descending, after a half"],
      ["passing_or_neighbour", "Passing or neighbour"],
    ],
    basis: "Fux pp.50-51; Jeppesen pp.143-144; S&S p.59",
  },
  third_quarter_neighbour: {
    title: "Neighbour on the third quarter after a half",
    what: "A dissonant neighbour on the third quarter after an accented half.",
    group: "Dissonance",
    rule: "CP5.VERT.THIRD_QUARTER",
    options: [
      ["false", "Not allowed"],
      ["true", "Allowed"],
    ],
    basis: "Zarlino in Gauldin 16c p.284 (rule-profile-comparison.md §10)",
  },
  unison_exit: {
    title: "Weak unison left by a skip",
    what: "A unison off the downbeat left by a skip.",
    group: "Intervals between the voices",
    rule: "CP5.VERT.UNISON",
    basis: "S&S p.106",
  },
  accented_octaves: {
    title: "Octaves on downbeats, a half between",
    what: "Octaves on successive downbeats with only a half between them.",
    group: "Perfect intervals",
    rule: "CP5.PERFECT.ACCENTED",
    basis: "S&S p.106",
  },
  accented_fifths: {
    title: "Fifths on downbeats, a half between",
    what: "Fifths on successive downbeats with only a half between them.",
    group: "Perfect intervals",
    rule: "CP5.PERFECT.ACCENTED",
    basis: "S&S p.106",
  },
  leap_from_quarter: {
    title: "Large leap from a short note",
    what: "A large leap from a quarter.",
    group: "Melody",
    rule: "CP5.MEL.LEAP_FROM_QUARTER",
    basis: "S&S p.107",
  },
};

/** The fifth species' wider choice of dissonant neighbours (rulebook-fifth-species.md §5). */
export const FIFTH_DISSONANT_NEIGHBOUR: Options = [
  ["none", "None"],
  ["lower", "Lower only"],
  ["lower_or_upper_before_long", "Lower, or upper before a long note"],
  ["both", "Both"],
];

/**
 * The three-voice settings where fux-literal and strict differ (rulebook-three-voice.md §5), by
 * their name in three/params.ts. `line_relax` stands for the set of line rules Fux's
 * three-voice lines do not keep; `line.minor_sixth_down` for the falling minor sixth.
 */
export const THREE_META: Readonly<Record<string, ParamMeta>> = {
  sync_rest: {
    title: "Rest in a chain of ties (three voices)",
    what: "Fourth species in three voices: a rest that breaks the chain of tied notes. Fux uses one where a tie is not possible.",
    group: "Suspensions",
    rule: "T3S.SYNC.REST",
    basis: "Fux p.103, Figs.151, 153 (Q116)",
  },
  cadence_dim_fifth: {
    title: "Leading tone in the bass under a diminished fifth",
    what: "Fourth and fifth species in three voices: the moving bass resolves onto the leading tone at the cadence, a diminished fifth below another voice.",
    group: "Opening and close",
    rule: "T3S.CAD.DIM_FIFTH",
    basis: "Fux Figs.123, 144, 151, 156 (Q117)",
  },
  ficta_step_up: {
    title: "Raised note rising a semitone (three voices)",
    what: "A sharp outside the cadence that rises a half step, as in Fux's quarters and florid lines in three voices.",
    group: "Melody",
    rule: "CP1.MODE.FICTA_NONCADENTIAL",
    options: [
      ["suggestion", "Only a suggestion, as Fux writes"],
      ["", "As anywhere else"],
    ],
    basis: "Fux Figs.130, 133, 154, 155, 158 (Q118)",
  },
  mixed_flat_mixed: {
    title: "B-flat and B-natural close together (mixed values)",
    what: "Quarters, half notes and whole notes together: B-flat and B-natural within a few notes of each other in one moving voice, as in Fux's half notes rising B, C-sharp, D and falling D, B-flat, G.",
    group: "Melody",
    rule: "MEL.FLAT.MIXED",
    options: [
      ["suggestion", "Only a suggestion, as Fux writes"],
      ["", "As anywhere else"],
    ],
    basis: "Fux Fig.134 bars 3-5 (Q144)",
  },
  clausula_bass_step: {
    title: "Close without a clausula, the bass stepping down",
    what: "No pair of voices closes by contrary steps, but the bass steps down to the final (Fig.125, the cantus in the bass on E).",
    group: "Opening and close",
    rule: "T3.CAD.CLAUSULA",
    basis: "Fux Fig.125 (Q114)",
  },
  pedal_passing: {
    title: "Passing dissonance over a held bass",
    what: "Fourth species in three voices: over a bass held for three bars, the other whole-note voice passes by step through a dissonance with it, as in Fux's Fig.142.",
    group: "Intervals between the voices",
    rule: "T3S.WHOLE.PEDAL_PASSING",
    basis: "Fux 1725 p.107, Fig.142; Mann n.3 p.98 (Q260)",
  },
  whole_fourth: {
    title: "Whole-note voices a fourth apart",
    what: "The two whole-note voices a fourth apart, consonant only while the moving voice is below them.",
    group: "Intervals between the voices",
    rule: "T3S.WHOLE.FOURTH",
    basis: "Mann n.4 p.92 (Q121)",
  },
  direct_outer: {
    title: "Hidden fifths and octaves in the outer voices",
    what: "Similar motion into a perfect interval between the lowest and highest voice. Fux tolerates it there when nothing else is possible.",
    group: "Perfect intervals",
    rule: "T3.PERFECT.DIRECT",
    basis: "Fux pp.76-77, Fig.101 bars 7-8; Mann n.7 p.103",
  },
  direct_upper: {
    title: "Hidden fifths in the upper voices",
    what: "Similar motion into a perfect interval, or a diminished fifth, between the two upper voices.",
    group: "Perfect intervals",
    rule: "T3.PERFECT.DIRECT",
    basis: "Fux pp.76-77, Fig.99",
  },
  direct_inner: {
    title: "Hidden fifths between bass and middle voice",
    what: "Similar motion into a perfect interval between the lowest and the middle voice.",
    group: "Perfect intervals",
    rule: "T3.PERFECT.DIRECT",
    basis: "Mann n.7 p.103",
  },
  upper_tritone: {
    title: "Tritone between the upper voices",
    what: "A tritone between the two upper voices over a consonant bass, as in a 6/3 chord on mi.",
    group: "Intervals between the voices",
    rule: "T3.VERT.UPPER_TRITONE",
    basis: "Punctus reading (Q103); Fux Fig.110 bar 6",
  },
  repeat: {
    title: "Repeated notes in three voices",
    what: "Repeated notes in a line. Fux repeats notes freely in three voices (Figs.109, 110).",
    group: "Melody",
    rule: "MEL.REPEAT.TRIPLE",
    basis: "Fux Figs.109, 110, 113",
  },
  line_relax: {
    title: "Leaps in three-voice lines",
    what: "Fux's three-voice lines, the bass above all, leap like a harmonic bass. Relaxed: leap recovery, consecutive leaps, dissonant and tritone outlines and the range are only suggestions.",
    group: "Melody",
    rule: "MEL.LEAP.RECOVERY",
    options: [
      ["relaxed", "Relaxed, as Fux writes"],
      ["kept", "As in two voices"],
    ],
    basis: "Fux Figs.101-119 (Q104)",
  },
  "line.minor_sixth_down": {
    title: "Falling minor sixth in three voices",
    what: "A falling minor sixth in a line. Fux writes one in Figs.110 (bass) and 114 (top).",
    group: "Melody",
    rule: "MEL.INTERVAL.FORBIDDEN",
    basis: "Fux Figs.110, 114 (Q56)",
  },
  crossing: {
    title: "Voices crossing",
    what: "Two neighbouring voices cross. Fux lets them (Fig.113 opens crossed).",
    group: "Spacing and crossing",
    rule: "T3.CROSSING",
    basis: "Fux Fig.113; Kennan p.38",
  },
  overlap: {
    title: "Voices overlapping",
    what: "A voice moves past the note its neighbour has just left.",
    group: "Spacing and crossing",
    rule: "T3.OVERLAP",
    basis: "S&S p.19 (two voices)",
  },
  unison: {
    title: "Unisons inside the exercise",
    what: "Two voices meet on a unison between the first and last bar.",
    group: "Intervals between the voices",
    rule: "T3.VERT.UNISON",
    basis: "Fux p.79",
  },
  triad_share_sev: {
    title: "Too few full triads",
    what: "Fewer than half of the bars inside the exercise sound the full triad.",
    group: "Harmony",
    rule: "T3.TRIAD.SHARE",
    basis: "Fux p.71, p.78 (Q106)",
  },
  close_major_third: {
    title: "Major third in the final chord",
    what: "A major third in the last chord, which Fux allows where a fifth would make fifths in a row.",
    group: "Opening and close",
    rule: "T3.CLOSE.MAJOR_THIRD",
    basis: "Fux pp.81-82, Figs.106, 108 (Q107)",
  },
};

/**
 * The tonal family's settings (Kennan and Bach practice), by setting id: "t:<rule>" for a rule's
 * severity, "t:<rule>#<case>" for one case of it, "t:<param>" for a parameter, and "t3:<name>"
 * for the three-voice table (three/params.ts). The sources are rulebook-bach-practice.md §3 and
 * rulebook-three-voice.md §4-§5. `always`: one of Kennan's own named options, offered although
 * the tonal profiles set it alike.
 */
export interface TonalMeta extends Omit<ParamMeta, "hidden"> {
  always?: boolean;
}

export const TONAL_META: Readonly<Record<string, TonalMeta>> = {
  "t:CP1.LEAP.SIMULTANEOUS": {
    title: "Both voices leap at once",
    what: "Both voices leap in the same direction at the same time. Bach leaps in both voices about once every three bars.",
    group: "Motion",
    rule: "CP1.LEAP.SIMULTANEOUS",
    basis: "Gauldin 18c p.45; Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t:TN.MEL.REPEAT": {
    title: "Repeated notes",
    what: 'A note repeated in a line. Kennan forbids it, as it "would alter the intended rhythmic ratio"; every voice in Bach repeats now and then.',
    group: "Melody",
    rule: "TN.MEL.REPEAT",
    basis: "Kennan p.38; Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t:CP1.VERT.UNISON_INTERIOR": {
    title: "Unisons inside the exercise",
    what: "The two voices meet on a unison between the first and last beat.",
    group: "Intervals between the voices",
    rule: "CP1.VERT.UNISON_INTERIOR",
    basis: "Punctus default (Q7, provisional); Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t:TN.CROSSING#brief": {
    title: "Voices crossing for one beat",
    what: 'The voices cross for a single beat and uncross at once. Kennan forbids crossing "for the time being"; Bach\'s crossings are all brief. A crossing of two beats or more keeps its own severity.',
    group: "Spacing and crossing",
    rule: "TN.CROSSING",
    basis: "Kennan p.38; Bach corpus study (rulebook-bach-practice.md §3, §5)",
  },
  "t:TN.LT.RESOLUTION#inner": {
    title: "Leading tone in an upper voice, mid-phrase",
    what: "The leading tone of a dominant away from the final cadence, in a voice above the bass, does not rise to the tonic. At the final cadence and in the bass it must still rise.",
    group: "Harmony",
    rule: "TN.LT.RESOLUTION",
    basis: "Kennan p.37, pp.13-14; Bach corpus study (rulebook-bach-practice.md §3, §5)",
  },
  "t:TN.HARM.MEDIANT_SIX#not_passing": {
    title: "iii6 and vi6 away from a stepwise bass",
    what: "A first-inversion iii or vi whose bass does not pass by step in one direction. Kennan allows these chords only in passing; Bach uses most of his otherwise.",
    group: "Harmony",
    rule: "TN.HARM.MEDIANT_SIX",
    basis: "Kennan p.25; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:TN.HARM.SIX_FOUR#held": {
    title: "6/4 chord with the bass held on one side",
    what: "A 6/4 chord outside Kennan's four uses, whose bass note is also the bass of the beat before or after.",
    group: "Harmony",
    rule: "TN.HARM.SIX_FOUR",
    basis: "Kennan pp.25-27; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:TN.HARM.SIX_FOUR#other": {
    title: "6/4 chord with no preparation",
    what: "A 6/4 chord outside Kennan's four uses, whose bass is held on neither side.",
    group: "Harmony",
    rule: "TN.HARM.SIX_FOUR",
    basis: "Kennan pp.25-27; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:TN.CHROM.TARGET#elsewhere": {
    title: "Applied chord going elsewhere",
    what: "A secondary dominant or leading-tone chord that does not go to the chord it belongs to.",
    group: "Harmony",
    rule: "TN.CHROM.TARGET",
    basis: "Kennan p.52; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:TN2.HARM.SPLIT#beat": {
    title: "Two chords in one beat",
    what: "The harmony changes inside a beat. Kennan allows it occasionally; Bach does it often.",
    group: "Harmony",
    rule: "TN2.HARM.SPLIT",
    basis: "Kennan p.64; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:TN.MOD.CADENCE#any_position": {
    title: "Key confirmed without a root-position cadence",
    what: "A new key is left after V, V7 or vii° has reached its tonic, but never as V to I in root position on a strong beat.",
    group: "Harmony",
    rule: "TN.MOD.CADENCE",
    basis: "Kennan p.54; Bach harmony study (rulebook-bach-practice.md §3b)",
  },
  "t:MEL.RANGE.AMBITUS#wide": {
    title: "A line wider than a tenth",
    what: "A line that spans more than a tenth.",
    group: "Melody",
    rule: "MEL.RANGE.AMBITUS",
    basis: "Kennan p.11; Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t:MEL.RANGE.AMBITUS#extreme": {
    title: "A line wider than a twelfth",
    what: "A line that spans more than a twelfth.",
    group: "Melody",
    rule: "MEL.RANGE.AMBITUS",
    basis: "Kennan p.11; Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t:max_parallel_imperfect_run": {
    title: "Thirds or sixths in a row",
    what: "How many parallel thirds or sixths may follow one another before it is pointed out.",
    group: "Motion",
    rule: "CP1.IMPERFECT.RUN",
    unit: "in a row",
    min: 2,
    max: 8,
    basis: 'Kennan p.37 ("three or four"); Bach corpus study (rulebook-bach-practice.md §3)',
  },
  "t3:unison": {
    title: "Unisons in three voices",
    what: "Two of the three voices meet on a unison between the first and last beat.",
    group: "Intervals between the voices",
    rule: "T3.VERT.UNISON",
    basis: "Punctus default (Q7, provisional); Bach corpus study (rulebook-bach-practice.md §3)",
  },
  "t3:crossing_brief": {
    title: "Voices crossing for one beat, three voices",
    what: "Two neighbouring voices cross for a single beat. A crossing of two beats or more keeps its own severity.",
    group: "Spacing and crossing",
    rule: "T3.CROSSING",
    basis: "Kennan p.38; Bach corpus study (rulebook-bach-practice.md §3, §5)",
  },
  "t3:line_relax": {
    title: "Leaps in the added voices",
    what: "Bach's upper voices leap almost as much as his bass. Relaxed: leaps in a row, leap recovery, the share of steps and the range are only suggestions in every voice you write.",
    group: "Melody",
    rule: "MEL.LEAP.RECOVERY",
    options: [
      ["relaxed", "Relaxed, as Bach writes"],
      ["kept", "As in two voices"],
    ],
    basis: "Bach corpus study (rulebook-bach-practice.md §3); Kennan Ex.25 p.160",
  },
  "t3:harmonic_bass": {
    title: "Harmonic bass",
    what: "The bass may leap more than the upper voices, as in Kennan's own models: no findings for leaps in a row, too few steps or a wide range in the bass, and it may rise to D4. Leap sizes and recovery are judged as before.",
    group: "Melody",
    rule: "MEL.LEAP.RUN",
    options: [
      ["true", "On, as Kennan's models"],
      ["false", "Off, as his text"],
    ],
    basis: "Kennan Ex.2 p.36, Ex.24-25 p.160 (Q130)",
    always: true,
  },
  "t3:repeat_middle": {
    title: "Repeated notes in the middle voice",
    what: 'A note repeated in the middle voice, which Kennan allows "only where a change of note is awkward or impossible". The outer voices follow "Repeated notes".',
    group: "Melody",
    rule: "TN3.MEL.REPEAT_MIDDLE",
    basis: "Kennan p.159",
    always: true,
  },
};

/**
 * Four voices (four/params.ts, rulebook-four-voice.md §5): the settings whose own values differ
 * between the profiles that judge four voices.
 */
export const FOUR_META: Readonly<Record<string, ParamMeta>> = {
  direct_outer: {
    title: "Hidden fifths and octaves in the outer voices (four voices)",
    what: "Soprano and bass moving the same way into a fifth or an octave. Fux tolerates them in four voices by necessity, but rather in the inner voices.",
    group: "Perfect intervals",
    rule: "T4.PERFECT.DIRECT",
    basis: "Fux pp.110, 123",
  },
  direct_upper: {
    title: "Hidden fifths and octaves between upper voices (four voices)",
    what: "Two voices above the bass, one of them the soprano, moving the same way into a fifth or an octave.",
    group: "Perfect intervals",
    rule: "T4.PERFECT.DIRECT",
    basis: "Fux pp.110, 123",
  },
  low_third: {
    title: "A third close above a low bass",
    what: "A third right above a bass in the low register, which sounds thick. Fux writes it without comment.",
    group: "Spacing and crossing",
    rule: "T4.CHORD.LOW_THIRD",
    basis: "Fux pp.111-112 (Q161)",
  },
  divided: {
    title: "A whole-note voice divided into halves",
    what: "One of the whole-note voices takes two half notes in a bar, as Fux allows when it is needed.",
    group: "Rhythm",
    rule: "T4.WHOLE.DIVIDED",
    basis: "Fux pp.129-130, Figs.191, 193, 195, 202 (Q157)",
  },
  upper_tritone: {
    title: "A tritone between two upper voices",
    what: "An augmented fourth or diminished fifth between two voices above the bass, both consonant with the bass.",
    group: "Intervals between the voices",
    rule: "T4.VERT.UPPER_TRITONE",
    basis: "Fux p.112, Fig.183 (Q156)",
  },
  penult_whole: {
    title: "A whole note in the next-to-last bar of the moving voice",
    what: "The moving voice takes a whole note before the close instead of its own note values.",
    group: "Opening and close",
    rule: "T4S.PENULT.WHOLE",
    basis: "Fux p.118 (Q158)",
  },
  quarter_run: {
    title: "Two dissonant quarters in a stepwise run",
    what: "In quarters, two dissonances in a row inside a run of steps, as in Fux's Fig.186.",
    group: "Dissonance",
    rule: "T4S.QUARTER.RUN",
    basis: "Fux Fig.186 bar 1 (Q159)",
  },
  cross_relation_lt: {
    title: "False relation into the raised leading tone",
    what: "A note and its sharpened form in two voices, one bar apart, where the sharp is the leading tone of the close.",
    group: "Motion",
    rule: "T4.CROSS_RELATION",
    basis: "Fux Fig.203 bars 8-9 (Q160)",
  },
  combined_flat_mixed: {
    title: "B and B-flat close together in the species combined",
    what: "In the species combined, a voice using B-flat and B-natural within a few notes, as Fux's soprano does in Fig.204.",
    group: "Melody",
    rule: "MEL.FLAT.MIXED",
    basis: "Fux Fig.204 bars 3-5 (Q163)",
  },
};
