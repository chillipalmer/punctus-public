/**
 * Interval drills for the Learn section. Each question is built from a spelled interval name and
 * a base note; the answer is then recomputed by the theory layer (music/intervals), so a question
 * can never carry a wrong answer.
 */
import { seeded } from "../counterpoint/solver";
import {
  classify,
  interval,
  motion,
  type ConsonanceClass,
  type Interval,
  type Motion,
} from "../music/intervals";
import { isAlter, midi, parsePitch, pitch, pitchName, stepBy, type Pitch } from "../music/pitch";
import { explain as explainFinding } from "../feedback/explanations";
import type { DrillKind, DrillSpec, SpotLine } from "./content";
import { judgeLine } from "./lines";

const NUMBER_WORDS = [
  "",
  "unison",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "octave",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
  "thirteenth",
  "fourteenth",
  "double octave",
];
const QUALITY_WORDS: Record<string, string> = {
  P: "perfect",
  M: "major",
  m: "minor",
  A: "augmented",
  d: "diminished",
  AA: "doubly augmented",
  dd: "doubly diminished",
  "?": "unusual",
};
const CLASS_WORDS: Record<ConsonanceClass, string> = {
  perfect: "Perfect consonance",
  imperfect: "Imperfect consonance",
  dissonant: "Dissonance",
};

export const numberWord = (size: number): string => NUMBER_WORDS[size] ?? `${size}th`;

/** "major third", "perfect fifth", "unison", "octave". */
export function longName(iv: Interval): string {
  if (iv.size === 1 && iv.quality === "P") return "unison";
  if (iv.size === 8 && iv.quality === "P") return "octave";
  if (iv.size === 15 && iv.quality === "P") return "double octave";
  return `${QUALITY_WORDS[iv.quality]} ${numberWord(iv.size)}`;
}

export const classWord = (c: ConsonanceClass): string => CLASS_WORDS[c];

const NAME_RE = /^(P|M|m|A|d)(\d+)$/;
const REF: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 };

/** The semitones of a named interval ("m10" → 15), or null if the name is not valid. */
export function semitonesOf(name: string): { size: number; semis: number } | null {
  const m = NAME_RE.exec(name);
  if (!m) return null;
  const size = Number(m[2]);
  const simple = size === 1 ? 1 : ((size - 2) % 7) + 2;
  const perfect = [1, 4, 5, 8].includes(simple);
  const q = m[1] ?? "";
  if (perfect && (q === "M" || q === "m")) return null;
  if (!perfect && q === "P") return null;
  const dev = perfect
    ? { P: 0, A: 1, d: -1 }[q as "P" | "A" | "d"]
    : { M: 0, m: -1, A: 1, d: -2 }[q as "M" | "m" | "A" | "d"];
  if (dev === undefined) return null;
  return { size, semis: (REF[simple] ?? 0) + 12 * ((size - simple) / 7) + dev };
}

/** The note `name` above `base`, spelled correctly, or null if it needs a double accidental. */
export function above(base: Pitch, name: string): Pitch | null {
  const s = semitonesOf(name);
  if (!s) return null;
  const top = stepBy({ ...base, alter: 0 }, s.size - 1);
  const alter = midi(base) + s.semis - midi(top);
  return isAlter(alter) && Math.abs(alter) <= 1 ? pitch(top.step, alter, top.octave) : null;
}

export interface Question {
  /** Top voice first (harmonic) or the two notes in order (melodic). */
  lower: Pitch;
  upper: Pitch;
  melodic: boolean;
  /** For melodic questions: true when the line goes down. */
  descending: boolean;
  options: string[];
  answer: string;
  /** "C4 up to E4: three letter names and four semitones." */
  explanation: string;
  /** Motion questions: two bars in two voices (upper and lower), instead of one interval. */
  pair?: { upper: [Pitch, Pitch]; lower: [Pitch, Pitch] };
}

export const MOTION_WORDS: Record<Exclude<Motion, "static">, string> = {
  contrary: "Contrary motion",
  similar: "Similar motion",
  parallel: "Parallel motion",
  oblique: "Oblique motion",
};

const MOTION_WHY: Record<Exclude<Motion, "static">, string> = {
  contrary: "the voices move in opposite directions",
  similar: "both voices move the same way but the interval between them changes",
  parallel: "both voices move the same way and keep the same interval",
  oblique: "one voice holds its note while the other moves",
};

/** White-key notes from D3 to A5: the lower voice uses the bottom, the upper the top. */
const NATURALS = Array.from({ length: 19 }, (_, i) => stepBy(pitch("D", 0, 3), i));

/**
 * Two consonant verticals (thirds, fifths, sixths, octaves, tenths) a step or skip apart, in the
 * D mode's white notes, chosen so each kind of motion comes up about equally often.
 */
function motionQuestions(spec: DrillSpec, rand: () => number): Question[] {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)] as T;
  const kinds = Object.keys(MOTION_WORDS) as Exclude<Motion, "static">[];
  const out: Question[] = [];
  let guard = 0;
  while (out.length < spec.questions && guard++ < 5000) {
    const want = kinds[out.length % kinds.length] as Exclude<Motion, "static">;
    const lo1 = pick(NATURALS.slice(2, 10));
    const lo2 = want === "oblique" && rand() < 0.5 ? lo1 : stepBy(lo1, pick([-3, -2, -1, 1, 2, 3]));
    const up1 = stepBy(lo1, pick([2, 4, 5, 7, 9]));
    const up2 = stepBy(lo2, pick([2, 4, 5, 7, 9]));
    if ([up1, up2].some((p) => midi(p) > midi(pitch("A", 0, 5)))) continue;
    const ivs = [interval(up1, lo1), interval(up2, lo2)];
    if (ivs.some((iv) => classify(iv) === "dissonant")) continue;
    if (Math.abs(midi(up2) - midi(up1)) > 7) continue;
    const m = motion(up1, lo1, up2, lo2);
    if (m !== want) continue;
    const answer = MOTION_WORDS[m];
    out.push({
      lower: lo1,
      upper: up1,
      melodic: false,
      descending: false,
      options: kinds.map((k) => MOTION_WORDS[k]),
      answer,
      explanation: `${answer}: ${MOTION_WHY[m]} (${longName(ivs[0] as Interval)} to ${longName(ivs[1] as Interval)}).`,
      pair: { upper: [up1, up2], lower: [lo1, lo2] },
    });
  }
  // shuffle so the kinds do not come round in a fixed order
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as Question, out[i] as Question];
  }
  return out;
}

/** Base notes in a comfortable middle register; a few with accidentals for variety. */
const BASES = ["C4", "D4", "E4", "F4", "G4", "A4", "B3", "Bb3", "Eb4", "F#4"];

function answerFor(kind: DrillKind, iv: Interval): string {
  if (kind === "number") return numberWord(iv.size);
  if (kind === "class") return classWord(classify(iv));
  return longName(iv);
}

function explain(lower: Pitch, upper: Pitch, iv: Interval, kind: DrillKind): string {
  const pair = `${pitchName(lower)}–${pitchName(upper)}`;
  const letters = `${iv.size} letter names`;
  const semis = `${iv.semis} semitone${iv.semis === 1 ? "" : "s"}`;
  const name = longName(iv);
  if (kind === "number") return `${pair}: ${letters}, so a ${numberWord(iv.size)}.`;
  if (kind === "class") return `${pair} is a ${name}: ${classWord(classify(iv)).toLowerCase()}.`;
  return `${pair}: ${letters} and ${semis}, a ${name}.`;
}

/** A set of questions for a drill. The same seed gives the same questions. */
export function makeQuestions(spec: DrillSpec, seed: number): Question[] {
  const rand = seeded(seed);
  if (spec.kind === "motion") return motionQuestions(spec, rand);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)] as T;
  const kind = spec.kind;
  const C4 = pitch("C", 0, 4);
  const answers =
    kind === "class"
      ? ["Perfect consonance", "Imperfect consonance", "Dissonance"]
      : [
          ...new Set(
            spec.pool.flatMap((n) => {
              const top = above(C4, n);
              return top ? [answerFor(kind, interval(C4, top))] : [];
            }),
          ),
        ];
  const out: Question[] = [];
  let guard = 0;
  let last = "";
  while (out.length < spec.questions && guard++ < 500) {
    const name = pick(spec.pool);
    if (name === last && spec.pool.length > 1) continue;
    const lower = pitchFrom(pick(BASES));
    const upper = above(lower, name);
    if (!upper) continue;
    const iv = interval(lower, upper);
    const melodicQ =
      spec.presentation === "melodic" || (spec.presentation === "mixed" && rand() < 0.5);
    const answer = answerFor(kind, iv);
    let options = answers;
    if (kind !== "class" && answers.length > 4) {
      const others = answers.filter((a) => a !== answer);
      const chosen = new Set<string>([answer]);
      while (chosen.size < 4) chosen.add(pick(others));
      options = order(answers, [...chosen]);
    }
    out.push({
      lower,
      upper,
      melodic: melodicQ,
      descending: melodicQ && rand() < 0.35,
      options,
      answer,
      explanation: explain(lower, upper, iv, kind),
    });
    last = name;
  }
  return out;
}

/** Keeps the options in the pool's order (smallest interval first), so they are easy to scan. */
const order = (all: string[], chosen: string[]): string[] => all.filter((a) => chosen.includes(a));

const pitchFrom = (s: string): Pitch => parsePitch(s);

export interface SpotQuestion {
  line: SpotLine;
  options: string[];
  answer: string;
  /** What the rules say about the spot, and why. */
  explanation: string;
}

/** "notes 3–4: F B", naming the notes so the learner need not count. */
function rangeLabel(a: number, b: number, notes: string[]): string {
  const names = notes.slice(a - 1, b).map((n) =>
    n
      .replace(/-?\d+$/, "")
      .replace("#", "♯")
      .replace(/b$/, "♭"),
  );
  return `${a === b ? `note ${a}` : `notes ${a}–${b}`}: ${names.join(" ")}`;
}

/** The one place the rules find in a line (every finding there shares it), or null. */
export function weakSpot(l: SpotLine): { bars: readonly [number, number]; text: string } | null {
  const { score, findings } = judgeLine(l.kind, l.final, l.notes);
  const listed = findings.filter((f) => f.severity !== "info");
  const first = listed[0];
  if (!first || listed.some((f) => f.bars[0] !== first.bars[0] || f.bars[1] !== first.bars[1]))
    return null;
  const text = listed
    .map((f) => {
      const e = explainFinding(score, f);
      return `${e.text} ${e.ex.why}`.trim();
    })
    .join(" ")
    // one note per bar in these lines, and the learner is looking at a single line
    .replace(/\bBars (\d+)–(\d+)/g, "Notes $1–$2")
    .replace(/\bBar (\d+)/g, "Note $1")
    .replace(/\bthe counterpoint\b/g, "the line");
  return { bars: first.bars, text };
}

/** "Find the weak spot": the line, the true range and up to three other ranges of the same size. */
export function makeSpotQuestions(spec: DrillSpec, seed: number): SpotQuestion[] {
  const rand = seeded(seed);
  const lines = [...(spec.lines ?? [])];
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [lines[i], lines[j]] = [lines[j] as SpotLine, lines[i] as SpotLine];
  }
  const out: SpotQuestion[] = [];
  for (const l of lines.slice(0, spec.questions)) {
    const spot = weakSpot(l);
    if (!spot) continue;
    const notes = l.notes.trim().split(/\s+/);
    const n = notes.length;
    const [a, b] = spot.bars;
    const len = b - a;
    const others: [number, number][] = [];
    for (let s = 1; s + len <= n; s++) if (s + len < a || s > b) others.push([s, s + len]);
    const picked: [number, number][] = [];
    while (picked.length < 3 && others.length) {
      const k = Math.floor(rand() * others.length);
      const [o] = others.splice(k, 1);
      if (o && picked.every(([x, y]) => o[1] < x || o[0] > y)) picked.push(o);
    }
    const all = [...picked, [a, b] as [number, number]].sort((x, y) => x[0] - y[0]);
    out.push({
      line: l,
      options: all.map(([x, y]) => rangeLabel(x, y, notes)),
      answer: rangeLabel(a, b, notes),
      explanation: spot.text,
    });
  }
  return out;
}
