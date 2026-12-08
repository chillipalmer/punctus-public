/**
 * Musical-quality analysis, draft (docs/quality-analysis.md). It describes how a correct line
 * sounds, in five aspects: contour, climax, independence, variety and cadence. It is separate from
 * the rules: it never produces a finding, a severity or an error, and it never changes what is
 * correct. Every measure is a plain count with a stated threshold, so the reasons can be shown.
 *
 * The draft reads the same two layers as the linking exercises (link.ts): the surface line (every
 * struck note of the counterpoint) for the shape of the melody, and the frame (the
 * note-against-note skeleton, one note a bar) for how the two voices combine.
 */
import { interval, motion, perfectClass } from "../music/intervals";
import { midi, pitchClass, type Pitch } from "../music/pitch";
import type { Score } from "../model/types";
import { analyse } from "./analysis";
import { frameBars } from "./link";
import { resolveProfile, type ResolvedProfile } from "./profiles";

export const QUALITY_VERSION = "1.2.0";

export type Aspect = "contour" | "climax" | "independence" | "variety" | "cadence";
export const ASPECTS: readonly Aspect[] = [
  "contour",
  "climax",
  "independence",
  "variety",
  "cadence",
];

/** Never "error": "clear" reads well, "mixed" is worth a thought, "look" is worth another look. */
export type Level = "clear" | "mixed" | "look";

export interface Observation {
  /** Stable id, e.g. "Q.CLIMAX.PLACE". */
  id: string;
  aspect: Aspect;
  level: Level;
  /** The measured value (a share, a count, a position), as shown in "show the working". */
  value: number;
  /** Every 1-based bar the observation points at (empty for a whole-line measure). */
  bars: number[];
  /** A short plain-English reading, for the prototype; the app will use message keys. */
  text: string;
}

export interface QualityReport {
  /** The engine's version and the profile's quality settings version, e.g. "1.0.0/1.0.0". */
  version: string;
  observations: Observation[];
  /** Each aspect's level: its weakest observation ("none": nothing measured in this species). */
  aspects: Record<Aspect, Level | "none">;
  /** Rules (suggestions and warnings) that already speak to the same thing; shown, not repeated. */
  rulesNoted: string[];
}

/** Thresholds, all Punctus's first reading [P], to be checked against Fux and a teacher (Q66). */
export const QUALITY_PARAMS = {
  /** Longest run of notes in one direction, by species (S&S p.7: about five in a cantus). */
  runMax: { 1: 6, 2: 8, 3: 9, 4: 6, 5: 9 } as Record<number, number>,
  /** Bars of unbroken stepwise motion that read as "too even" (S&S p.43, p.47). */
  stepwiseBars: 6,
  /** Share of the most-used pitch that dominates (S&S p.8; Gauldin 16c p.18). */
  dominantShare: 0.34,
  /** Notes in a repeated group, by species (S&S p.8, p.22, p.47; Jeppesen p.114, in second species). */
  groupLength: { 1: 3, 2: 4, 3: 5, 4: 3, 5: 5 } as Record<number, number>,
  /** Climax position as a share of the line: clear inside [lo, hi] (Kennan p.5; Jeppesen p.122). */
  climaxClear: [0.3, 0.85] as const,
  /** Contrary motion between frame notes: clear at or above, look below the second value. */
  contrary: [0.4, 0.25] as const,
  /** Turning points shared by both voices, as a share of the counterpoint's (Kennan p.20). */
  sharedTurns: 0.5,
  /** Imperfect consonances inside the frame: clear at or above, look at or below. */
  imperfect: [0.55, 0.4] as const,
  /** Share of the most-used interval class inside the frame (S&S p.17). */
  intervalClassShare: 0.7,
  /** Same frame interval on successive bars (S&S p.17, p.84). */
  sameIntervalRun: 4,
  /** Gap-fill: a leap larger than this many semitones (a P4) opens a gap. */
  gapFillMinSemis: 5,
  /** Gap-fill: how many struck notes after the leap may enter the gap, by species. */
  gapFillWindow: { 1: 3, 2: 4, 3: 6, 4: 3, 5: 6 } as Record<number, number>,
};

const RULES_NOTED = new Set([
  "MEL.CLIMAX.REPEATED",
  "MEL.CLIMAX.LEADING_TONE",
  "CP1.CLIMAX.COINCIDENT",
  "CP1.MOTION.SIMILAR_SHARE",
  "MEL.STEPWISE.SHARE",
  "CP1.IMPERFECT.RUN",
  "MEL.REPEAT.COUNT",
  "MEL.LEAP.RUN",
]);

const RANK: Record<Level, number> = { clear: 0, mixed: 1, look: 2 };
const worst = (ls: Level[]): Level =>
  ls.reduce<Level>((a, b) => (RANK[b] > RANK[a] ? b : a), "clear");

interface Note {
  pitch: Pitch;
  /** 1-based bar. */
  bar: number;
  /** Position in the line, in bars from the start (bar 1 downbeat = 0). */
  at: number;
  /** On the downbeat or the half-bar. */
  strong: boolean;
  /** How long it sounds, in whole notes, ties included. */
  length: number;
  /** Its own written value, in whole notes (the first part of a tied note). */
  value: number;
}

/** Every bar from a to b, inclusive. */
const span = (a: number, b: number): number[] =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);

const sign = (a: Pitch, b: Pitch) => Math.sign(midi(b) - midi(a));
const isStep = (a: Pitch, b: Pitch) => {
  const d = Math.abs(midi(b) - midi(a));
  return d >= 1 && d <= 2;
};
const ivClass = (a: Pitch, b: Pitch): "8" | "5" | "3" | "6" | "other" => {
  const s = interval(a, b).simple;
  return s === 1 || s === 8 ? "8" : s === 5 ? "5" : s === 3 ? "3" : s === 6 ? "6" : "other";
};

/** Turning points of a line: indices where the direction changes (repeats skipped). */
function turns(line: readonly Pitch[]): { i: number; kind: "peak" | "trough" }[] {
  const out: { i: number; kind: "peak" | "trough" }[] = [];
  let prevDir = 0;
  let prevI = 0;
  for (let i = 1; i < line.length; i++) {
    const d = sign(line[i - 1] as Pitch, line[i] as Pitch);
    if (d === 0) continue;
    if (prevDir !== 0 && d !== prevDir)
      out.push({ i: prevI, kind: prevDir > 0 ? "peak" : "trough" });
    prevDir = d;
    prevI = i;
  }
  return out;
}

/**
 * Reads a finished counterpoint (null while any bar is empty). Which measures run in which species
 * comes from the profile (`quality.measures`); the thresholds are QUALITY_PARAMS.
 */
export function assessQuality(score: Score, profile?: ResolvedProfile): QualityReport | null {
  const bars = frameBars(score);
  if (bars.length < 3 || bars.some((b) => b.open || !b.cantus)) return null;
  const species = Number(score.context?.species ?? 1);
  const n = bars.length;
  const cf = bars.map((b) => b.cantus as Pitch);
  const frame = bars.map((b) => b.canonical);
  if (frame.some((p) => !p)) return null;
  const fr = frame as Pitch[];
  const surface: Note[] = [];
  for (const b of bars)
    for (const x of b.notes) {
      const d = x.event.duration.n / x.event.duration.d;
      const last = surface[surface.length - 1];
      if (!x.struck && last) last.length += d;
      else if (x.struck)
        surface.push({
          pitch: x.pitch,
          bar: b.bar,
          at: b.bar - 1 + x.pos / 8,
          strong: x.pos === 0 || x.pos === 4,
          length: d,
          value: d,
        });
    }
  const line = surface.map((s) => s.pitch);
  const above = fr.reduce((t, p, i) => t + midi(p) - midi(cf[i] as Pitch), 0) >= 0;
  const obs: Observation[] = [];
  const P = QUALITY_PARAMS;
  const prof = profile ?? resolveProfile(score.profile);
  const add = (o: Observation) => {
    if (prof.quality.measures[o.id]?.includes(species)) obs.push(o);
  };

  // ---- contour -------------------------------------------------------------------------------
  // longest run in one direction (repeats and tied notes do not break or extend it)
  {
    let best = 1;
    let bestEnd = 0;
    let cur = 1;
    let dir = 0;
    for (let i = 1; i < line.length; i++) {
      const d = sign(line[i - 1] as Pitch, line[i] as Pitch);
      if (d === 0) continue;
      if (d === dir) cur++;
      else {
        dir = d;
        cur = 2;
      }
      if (cur > best) {
        best = cur;
        bestEnd = i;
      }
    }
    const max = P.runMax[species] ?? 5;
    const endBar = surface[bestEnd]?.bar ?? 1;
    add({
      id: "Q.CONTOUR.RUN",
      aspect: "contour",
      level: best > max + 2 ? "look" : best > max ? "mixed" : "clear",
      value: best,
      bars: best > max ? span(surface[bestEnd - best + 1]?.bar ?? 1, endBar) : [],
      text: `Longest motion in one direction: ${best} notes (up to ${max} reads as balanced).`,
    });
  }
  // unbroken stepwise stretches, counted in bars
  {
    let start = 0;
    let longest: [number, number] = [1, 1];
    for (let i = 1; i <= line.length; i++) {
      const brk = i === line.length || !isStep(line[i - 1] as Pitch, line[i] as Pitch);
      if (brk) {
        const b0 = surface[start]?.bar ?? 1;
        const b1 = surface[i - 1]?.bar ?? 1;
        if (b1 - b0 > longest[1] - longest[0]) longest = [b0, b1];
        start = i;
      }
    }
    const len = longest[1] - longest[0];
    const leaps = line
      .slice(1)
      .filter((p, i) => Math.abs(midi(p) - midi(line[i] as Pitch)) > 2).length;
    const level: Level =
      leaps === 0 ? "look" : len >= P.stepwiseBars && len >= (n - 1) / 2 ? "mixed" : "clear";
    add({
      id: "Q.CONTOUR.EVEN",
      aspect: "contour",
      level,
      value: len,
      bars: level === "clear" ? [] : span(longest[0], longest[1]),
      text:
        leaps === 0
          ? "The line never leaps: a leap now and then gives it relief and profile."
          : `Longest stretch of steps only: ${len} bars.`,
    });
  }
  // one pitch dominating
  {
    const counts = new Map<number, number>();
    for (const p of line) counts.set(midi(p), (counts.get(midi(p)) ?? 0) + 1);
    const [top, k] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] as [number, number];
    const share = k / line.length;
    add({
      id: "Q.CONTOUR.CENTRE",
      aspect: "contour",
      level: share > P.dominantShare + 0.1 ? "look" : share > P.dominantShare ? "mixed" : "clear",
      value: Math.round(share * 100) / 100,
      bars:
        share > P.dominantShare
          ? surface.filter((s) => midi(s.pitch) === top).map((s) => s.bar)
          : [],
      text: `The most-used note takes ${Math.round(share * 100)} % of the line.`,
    });
  }
  // a repeated group of notes (exact pitches), three notes or more
  {
    const L = P.groupLength[species] ?? 3;
    const key = (i: number) =>
      line
        .slice(i, i + L)
        .map(midi)
        .join(",");
    const seen = new Map<string, number>();
    let found: [number, number] | null = null;
    for (let i = 0; i + L <= line.length && !found; i++) {
      const k = key(i);
      const j = seen.get(k);
      // only when the two statements do not overlap
      if (j !== undefined && i - j >= L) found = [j, i];
      else if (j === undefined) seen.set(k, i);
    }
    add({
      id: "Q.CONTOUR.REPEAT",
      aspect: "contour",
      level: found ? "mixed" : "clear",
      value: found ? 1 : 0,
      bars: found ? [surface[found[0]]?.bar ?? 1, surface[found[1]]?.bar ?? 1] : [],
      text: found
        ? `A group of ${L} notes comes back unchanged (bars ${surface[found[0]]?.bar} and ${surface[found[1]]?.bar}).`
        : "No group of notes is repeated.",
    });
  }

  // gap-fill: after a leap larger than a fourth, the line turns back into the space it skipped.
  // After a leap "the ear expects a compensating motion" (S&S pp.8-9); turn in the opposite
  // direction (Kennan p.15). Filling the gap is the stronger form, the "gap-and-fill" of Gran's
  // lecture series (Part 2, 2019). Successive leaps in one direction count as one gap.
  {
    const W = P.gapFillWindow[species] ?? 3;
    const open: number[] = [];
    let leaps = 0;
    for (let i = 0; i + 1 < line.length;) {
      const a = line[i] as Pitch;
      const d = sign(a, line[i + 1] as Pitch);
      if (d === 0 || Math.abs(midi(line[i + 1] as Pitch) - midi(a)) <= P.gapFillMinSemis) {
        i++;
        continue;
      }
      // extend through further skips in the same direction (an outline is one gap)
      let j = i + 1;
      while (
        j + 1 < line.length &&
        sign(line[j] as Pitch, line[j + 1] as Pitch) === d &&
        Math.abs(midi(line[j + 1] as Pitch) - midi(line[j] as Pitch)) > 2
      )
        j++;
      // a leap into the last note, or into the cadence, has no room to be answered
      if (j < line.length - 2) {
        leaps++;
        const lo = Math.min(midi(a), midi(line[j] as Pitch));
        const hi = Math.max(midi(a), midi(line[j] as Pitch));
        const filled = line.slice(j + 1, j + 1 + W).some((p) => midi(p) > lo && midi(p) < hi);
        if (!filled) open.push(surface[j]?.bar ?? 1);
      }
      i = j;
    }
    add({
      id: "Q.CONTOUR.GAPFILL",
      aspect: "contour",
      level: open.length ? "mixed" : "clear",
      value: open.length,
      bars: open,
      text: !leaps
        ? "No large leaps to answer."
        : open.length
          ? `${open.length} of ${leaps} large leap${leaps > 1 ? "s are" : " is"} not followed by a move back into the space ${leaps > 1 ? "they" : "it"} skipped.`
          : `Every large leap is answered by a move back into the space it skipped.`,
    });
  }

  // ---- climax --------------------------------------------------------------------------------
  {
    const total = n - 1; // the final bar's downbeat is the end of the line
    const pick = (high: boolean) => {
      const val = (p: Pitch) => (high ? midi(p) : -midi(p));
      const top = Math.max(...line.map(val));
      const idx = line.map(val).findIndex((v) => v === top);
      const count = line.filter((p) => val(p) === top).length;
      return { idx, count, pos: (surface[idx]?.at ?? 0) / total, high };
    };
    const hi = pick(true);
    const lo = pick(false);
    const placeLevel = (c: { pos: number; idx: number }): Level => {
      const bar = surface[c.idx]?.bar ?? 1;
      // at the very end it sounds sudden (Jeppesen p.122); at the start it is possible but rare
      // (Jeppesen p.95 n.)
      if (bar >= n - 1) return "look";
      if (bar <= 1) return "mixed";
      return c.pos >= P.climaxClear[0] && c.pos <= P.climaxClear[1] ? "clear" : "mixed";
    };
    // a lower counterpoint may shape itself round a low point instead (S&S p.20)
    let c = hi;
    if (!above && (hi.count > 1 || placeLevel(hi) !== "clear") && lo.count === 1)
      if (RANK[placeLevel(lo)] < RANK[placeLevel(hi)] || hi.count > 1) c = lo;
    const bar = surface[c.idx]?.bar ?? 1;
    add({
      id: "Q.CLIMAX.PLACE",
      aspect: "climax",
      level: placeLevel(c),
      value: Math.round(c.pos * 100) / 100,
      bars: [bar],
      text: `The ${c.high ? "high" : "low"} point comes in bar ${bar}, ${Math.round(c.pos * 100)} % of the way through.`,
    });
    // a subsidiary high (or low) point before or after the main one (S&S p.43 for second
    // species; "essential" in third, p.66): a turn of the same kind, on another pitch, at least
    // two bars from the climax
    {
      const kind = c.high ? "peak" : "trough";
      const cBar = surface[c.idx]?.bar ?? 1;
      const top = line[c.idx] as Pitch;
      const sub = turns(line).find(
        (t) =>
          t.kind === kind &&
          midi(line[t.i] as Pitch) !== midi(top) &&
          Math.abs((surface[t.i]?.bar ?? 0) - cBar) >= 2,
      );
      const subBar = sub ? (surface[sub.i]?.bar ?? 1) : 0;
      add({
        id: "Q.CLIMAX.SUBSIDIARY",
        aspect: "climax",
        level: sub ? "clear" : "mixed",
        value: sub ? 1 : 0,
        bars: sub ? [subBar] : [],
        text: sub
          ? `A smaller ${c.high ? "high" : "low"} point in bar ${subBar} prepares or answers the main one.`
          : `There is no smaller ${c.high ? "high" : "low"} point to prepare or answer the main one, so the long line has a single arch.`,
      });
    }
    // fifth species: the climax given time, a half or longer (Jeppesen p.137, the line dwells on
    // its high notes; S&S p.107, quarters lead up to it)
    {
      const len = surface[c.idx]?.length ?? 1;
      add({
        id: "Q.RHYTHM.CLIMAX",
        aspect: "climax",
        level: len >= 0.5 ? "clear" : "mixed",
        value: len,
        bars: len >= 0.5 ? [] : [surface[c.idx]?.bar ?? 1],
        text:
          len >= 0.5
            ? "The climax is held long enough to be felt."
            : "The climax goes by as a quick note, so it is passed over rather than reached.",
      });
    }
    // isolated by leaps on both sides (S&S p.21)
    const i = c.idx;
    const before = line[i - 1];
    const after = line[i + 1];
    const p = line[i] as Pitch;
    const leapIn = before ? Math.abs(midi(p) - midi(before)) : 0;
    const leapOut = after ? Math.abs(midi(after) - midi(p)) : 0;
    // leaps on both sides, one of them larger than a third (S&S p.21, Ex.1-46)
    const isolated = leapIn > 2 && leapOut > 2 && Math.max(leapIn, leapOut) > 4;
    add({
      id: "Q.CLIMAX.APPROACH",
      aspect: "climax",
      level: isolated ? "mixed" : "clear",
      value: isolated ? 1 : 0,
      bars: isolated ? [bar] : [],
      text: isolated
        ? "The climax is reached and left by leap, so it stands apart from the line."
        : "The climax belongs to the line: it is reached or left by step.",
    });
    // on a strong beat in the species with quarters (S&S p.66)
    if (species === 3 || species === 5) {
      const strong = surface[i]?.strong ?? true;
      add({
        id: "Q.CLIMAX.BEAT",
        aspect: "climax",
        level: strong ? "clear" : "mixed",
        value: strong ? 1 : 0,
        bars: strong ? [] : [bar],
        text: strong
          ? "The climax falls on a strong beat."
          : "The climax falls on a weak beat, where it carries less weight.",
      });
    }
  }

  // ---- later species: the line in time ------------------------------------------------------
  // the frame standing still from bar to bar: decoration without progress (S&S p.66, Ex.3-35;
  // S&S p.106, guide 2)
  {
    const still: number[] = [];
    for (let k = 0; k + 1 < n - 1; k++)
      if (midi(fr[k] as Pitch) === midi(fr[k + 1] as Pitch)) still.push(k + 2);
    const share = still.length / Math.max(1, n - 2);
    add({
      id: "Q.CONTOUR.STATIC",
      aspect: "contour",
      level: share > 0.4 ? "look" : share > 0.25 ? "mixed" : "clear",
      value: Math.round(share * 100) / 100,
      bars: share > 0.25 ? still : [],
      text: still.length
        ? `The main note stays the same from one bar to the next ${still.length} time${still.length > 1 ? "s" : ""}, so the line decorates more than it moves.`
        : "From bar to bar the line keeps moving on.",
    });
  }
  // fourth species: consonant syncopations give relief from the falling chain of suspensions,
  // but should not predominate (S&S p.83)
  {
    const held = bars.filter((b) => b.notes.some((x) => x.pos === 0 && !x.struck));
    const cons = held.filter((b) => b.notes.some((x) => x.pos === 0 && !x.struck && x.consonant));
    const share = held.length ? cons.length / held.length : 0;
    const level: Level =
      held.length >= 4 && cons.length === 0 ? "mixed" : share > 0.6 ? "mixed" : "clear";
    add({
      id: "Q.VARIETY.SYNCOPATION",
      aspect: "variety",
      level,
      value: Math.round(share * 100) / 100,
      bars: [],
      text:
        cons.length === 0
          ? `All ${held.length} syncopations are dissonant suspensions; a consonant one now and then would vary the line.`
          : `${cons.length} of ${held.length} syncopations are consonant.`,
    });
  }
  // fifth species: rhythm shaping the contour (S&S pp.106-107)
  {
    // guide 4: the note before a large leap is a half rather than a quarter
    const quick: number[] = [];
    for (let k = 0; k + 1 < surface.length; k++) {
      const a = surface[k] as Note;
      const b = surface[k + 1] as Note;
      if (Math.abs(midi(b.pitch) - midi(a.pitch)) > 5 && a.length < 0.5) quick.push(a.bar);
    }
    add({
      id: "Q.RHYTHM.LEAP",
      aspect: "contour",
      level: quick.length >= 2 ? "mixed" : "clear",
      value: quick.length,
      bars: quick.length >= 2 ? quick : [],
      text: quick.length
        ? `${quick.length} large leap${quick.length > 1 ? "s are" : " is"} taken from a quick note; a singer needs a longer note to prepare a leap.`
        : "Large leaps are taken from longer notes, as a singer needs.",
    });
    // guide 5: begin with half notes and steps, and let the motion grow
    const early = surface.filter((x) => x.bar <= 2 && x.value < 0.5).length;
    add({
      id: "Q.RHYTHM.OPENING",
      aspect: "contour",
      level: early > 0 ? "mixed" : "clear",
      value: early,
      bars: early > 0 ? [1, 2] : [],
      text: early
        ? "The line starts with quick notes, which leaves less room to build up."
        : "The line starts calmly, in longer notes, and has room to grow.",
    });
  }

  // ---- independence (frame) ------------------------------------------------------------------
  // Fourth species: the frame of a chain of suspensions moves in parallel by the species' nature,
  // and the independence lies in the syncopation itself, so motion is not measured there. In
  // fifth species, a move into a bar that begins with a note held over is left out for the same
  // reason.
  if (species !== 4) {
    let contrary = 0;
    let parallel = 0;
    let moves = 0;
    for (let b = 0; b + 1 < n; b++) {
      if (species === 5 && bars[b + 1]?.notes.some((x) => x.pos === 0 && !x.struck)) continue;
      const m = motion(cf[b] as Pitch, fr[b] as Pitch, cf[b + 1] as Pitch, fr[b + 1] as Pitch);
      if (m === "static") continue;
      moves++;
      if (m === "contrary") contrary++;
      if (m === "parallel") parallel++;
    }
    const share = moves ? contrary / moves : 1;
    add({
      id: "Q.INDEP.CONTRARY",
      aspect: "independence",
      level: share >= P.contrary[0] ? "clear" : share < P.contrary[1] ? "look" : "mixed",
      value: Math.round(share * 100) / 100,
      bars: [],
      text: `Contrary motion in ${contrary} of ${moves} moves between bars.`,
    });
    // between downbeats a half or more apart, parallels are heard less (Fux allows them freely)
    const [pm, pl] = species === 1 ? [0.35, 0.5] : [0.5, 0.65];
    const pShare = moves ? parallel / moves : 0;
    add({
      id: "Q.INDEP.PARALLEL",
      aspect: "independence",
      level: pShare > pl ? "look" : pShare > pm ? "mixed" : "clear",
      value: Math.round(pShare * 100) / 100,
      bars: [],
      text: `Parallel motion in ${parallel} of ${moves} moves.`,
    });
  }
  {
    // turning points in the same bar and the same way (both peak, or both trough)
    const ct = turns(fr);
    const kt = turns(cf);
    const shared = ct.filter((t) => kt.some((u) => u.i === t.i && u.kind === t.kind));
    const s = ct.length ? shared.length / ct.length : 0;
    add({
      id: "Q.INDEP.TURNS",
      aspect: "independence",
      level: ct.length >= 2 && s > P.sharedTurns ? "mixed" : "clear",
      value: Math.round(s * 100) / 100,
      bars: shared.map((t) => t.i + 1),
      text: `${shared.length} of the counterpoint's ${ct.length} turns come at the same place, and the same way, as the cantus's.`,
    });
  }

  // ---- variety (frame, inner bars) -----------------------------------------------------------
  {
    const inner = fr.slice(1, -1).map((p, k) => ivClass(cf[k + 1] as Pitch, p));
    const imp = inner.filter((c) => c === "3" || c === "6").length;
    const share = inner.length ? imp / inner.length : 1;
    // Fux p.28 states it for first species; later species read it on the frame, more loosely
    const [ic, il] = species === 1 ? P.imperfect : [0.45, 0.3];
    add({
      id: "Q.VARIETY.IMPERFECT",
      aspect: "variety",
      level: share >= ic ? "clear" : share < il ? "look" : "mixed",
      value: Math.round(share * 100) / 100,
      bars: [],
      text: `Thirds and sixths in ${imp} of ${inner.length} inner bars.`,
    });
    const counts = new Map<string, number>();
    for (const c of inner) counts.set(c, (counts.get(c) ?? 0) + 1);
    const [cls, k] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    const cs = inner.length ? k / inner.length : 0;
    add({
      id: "Q.VARIETY.SPREAD",
      aspect: "variety",
      level:
        cs > P.intervalClassShare + 0.15 ? "look" : cs > P.intervalClassShare ? "mixed" : "clear",
      value: Math.round(cs * 100) / 100,
      bars: [],
      text: `The most-used interval (${cls === "8" ? "octave or unison" : cls === "5" ? "fifth" : cls === "3" ? "third or tenth" : "sixth"}) takes ${Math.round(cs * 100)} % of the inner bars.`,
    });
    // the same interval on successive bars
    let run = 1;
    let best = 1;
    let end = 0;
    for (let b = 1; b < n; b++) {
      const same =
        interval(cf[b] as Pitch, fr[b] as Pitch).size ===
        interval(cf[b - 1] as Pitch, fr[b - 1] as Pitch).size;
      run = same ? run + 1 : 1;
      if (run > best) {
        best = run;
        end = b;
      }
    }
    // fourth species: a chain of the same suspension is the species' nature (S&S p.84 limits it
    // to three, Fux does not), so it reads one bar more loosely; later species one more again
    const lim = P.sameIntervalRun + (species === 1 ? 0 : 1);
    add({
      id: "Q.VARIETY.SAME",
      aspect: "variety",
      level: best >= lim + 2 ? "look" : best >= lim ? "mixed" : "clear",
      value: best,
      bars: best >= lim ? span(end - best + 2, end + 1) : [],
      text: `At most ${best} bars in a row on the same interval.`,
    });
  }

  // ---- cadence -------------------------------------------------------------------------------
  {
    const finalPc = pitchClass(cf[n - 1] as Pitch);
    // the cadence foreshadowed (S&S p.47): inside the exercise, both voices move by step in
    // contrary motion into an octave or unison on the final, the way the real ending does
    const early: number[] = [];
    for (let b = 1; b < n - 2; b++) {
      const c = cf[b] as Pitch;
      const p = fr[b] as Pitch;
      const c0 = cf[b - 1] as Pitch;
      const p0 = fr[b - 1] as Pitch;
      if (
        pitchClass(c) === finalPc &&
        pitchClass(p) === finalPc &&
        perfectClass(interval(c, p)) !== null &&
        perfectClass(interval(c, p)) !== "5" &&
        isStep(c0, c) &&
        isStep(p0, p) &&
        motion(c0, p0, c, p) === "contrary"
      )
        early.push(b + 1);
    }
    add({
      id: "Q.CADENCE.EARLY",
      aspect: "cadence",
      level: early.length >= 2 ? "look" : early.length === 1 ? "mixed" : "clear",
      value: early.length,
      bars: early,
      text: early.length
        ? `The voices make a cadence on the final before the end (bar${early.length > 1 ? "s" : ""} ${early.join(", ")}), which takes some weight from the real ending.`
        : "The cadence on the final is kept for the end.",
    });
    // the approach: the cadence note itself (the frame note of the penultimate bar) is not
    // reached by a leap larger than a third (S&S p.9, said of the cantus) [I]
    const pen = fr[n - 2] as Pitch;
    const penIdx = surface.findIndex((x) => x.bar === n - 1 && midi(x.pitch) === midi(pen));
    const into = penIdx > 0 ? Math.abs(midi(pen) - midi(line[penIdx - 1] as Pitch)) : 0;
    add({
      id: "Q.CADENCE.APPROACH",
      aspect: "cadence",
      level: into > 4 ? "mixed" : "clear",
      value: into,
      bars: into > 4 ? [n - 1] : [],
      text:
        into > 4
          ? "The note before the final is reached by a leap larger than a third, so the ending sounds detached from the line."
          : "The ending grows out of the line: the note before the final is reached smoothly.",
    });
  }

  const aspects = Object.fromEntries(
    ASPECTS.map((a) => {
      const ls = obs.filter((o) => o.aspect === a).map((o) => o.level);
      return [a, ls.length ? worst(ls) : "none"];
    }),
  ) as Record<Aspect, Level | "none">;
  const rulesNoted = [
    ...new Set(
      analyse(score, { profile: prof })
        .findings.filter((f) => RULES_NOTED.has(f.ruleId))
        .map((f) => f.ruleId),
    ),
  ];
  return {
    version: `${QUALITY_VERSION}/${prof.quality.version}`,
    observations: obs,
    aspects,
    rulesNoted,
  };
}
