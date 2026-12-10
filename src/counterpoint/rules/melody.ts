/**
 * Melodic rules (rulebook §3.5). They judge `ctx.line`: the counterpoint, or the cantus when
 * a cantus is being composed. Loops mirror tools/fs_reference.py step for step, including
 * how they treat gaps left by empty slots.
 */
import { interval, intervalName } from "../../music/intervals";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { RawFinding, Rule } from "../types";
import { bars, mel, name } from "./util";

const counterpoint = ["counterpoint"] as const;
const both = ["counterpoint", "cantus"] as const;

/**
 * Two skips in one direction that outline a major or minor triad within an octave, or split
 * an octave into a fourth and a fifth (Gauldin 16c p.18; Kennan p.14; the maintainer 2026-12-03).
 */
export function acceptedOutline(p: Pitch, q: Pitch, r: Pitch): boolean {
  const a = mel(p, q);
  const b = mel(q, r);
  if (!(a.size >= 3 && b.size >= 3 && a.direction === b.direction && a.direction !== 0))
    return false;
  const span = Math.abs(midi(r) - midi(p));
  if (span === 12 && ((a.simple === 4 && b.simple === 5) || (a.simple === 5 && b.simple === 4)))
    return true;
  const pcs = [...new Set([p, q, r].map((x) => ((midi(x) % 12) + 12) % 12))].sort((x, y) => x - y);
  if (pcs.length !== 3 || span > 12) return false;
  return pcs.some((root) => {
    const shape = pcs
      .map((x) => (((x - root) % 12) + 12) % 12)
      .sort((x, y) => x - y)
      .join(",");
    return shape === "0,3,7" || shape === "0,4,7";
  });
}

/**
 * MEL.FLAT.MIXED (open question Q11) [P]: B-flat and B-natural at most `window` notes apart in
 * one line. `line` holds (position, pitch or null), positions counting notes. Returns index pairs
 * into `line`: each note whose nearest earlier B of the other kind lies within the window.
 * Mirrors flat_mixed() in tools/fs_reference.py.
 */
export function flatMixed(
  line: readonly (readonly [number, Pitch | null])[],
  window: number,
): [number, number][] {
  const isB = (p: Pitch | null): p is Pitch =>
    p !== null && p.step === "B" && (p.alter === 0 || p.alter === -1);
  const out: [number, number][] = [];
  line.forEach(([pj, q], j) => {
    if (!isB(q)) return;
    for (let k = j - 1; k >= 0; k--) {
      const [pk, p] = line[k] as readonly [number, Pitch | null];
      if (pj - pk > window) break;
      if (isB(p)) {
        if (p.alter !== q.alter) out.push([k, j]);
        break;
      }
    }
  });
  return out;
}

/** Adjacent filled notes of the line: k indexes ctx.notes, i and j are bars (0-based). */
function* contiguous(ctx: AnalysisContext) {
  for (let k = 0; k + 1 < ctx.notes.length; k++) {
    const [i, p] = ctx.notes[k] as readonly [number, Pitch];
    const [j, q] = ctx.notes[k + 1] as readonly [number, Pitch];
    if (j === i + 1) yield { k, i, j, p, q, iv: mel(p, q) };
  }
}

const noteAt = (ctx: AnalysisContext, k: number) => ctx.notes[k] as readonly [number, Pitch];

const melodic = (id: string, evaluate: Rule["evaluate"], extra: Partial<Rule> = {}): Rule => ({
  id,
  version: "1.0.0",
  window: "local-melodic",
  voices: "counterpoint",
  scope: counterpoint,
  origin: "style",
  ...extra,
  evaluate,
});

/** The consecutive-skip family shares one walk (rulebook "Consecutive skips"). */
function consecutiveSkips(
  ctx: AnalysisContext,
  which: "same-dir" | "no-turn" | "strict",
): RawFinding[] {
  const out: RawFinding[] = [];
  for (const { k, i, j, p, q, iv } of contiguous(ctx)) {
    if (k + 2 > ctx.notes.length - 1) continue;
    const r = noteAt(ctx, k + 2)[1];
    const iv2 = mel(q, r);
    if (!(iv.size >= 3 && iv2.size >= 3 && iv.direction === iv2.direction && iv.direction !== 0))
      continue;
    const triple = `${name(p)}-${name(q)}-${name(r)}`;
    if (!acceptedOutline(p, q, r)) {
      if (which === "same-dir") out.push(bars(i + 1, j + 2, triple));
      continue;
    }
    if (which === "no-turn" && k + 3 <= ctx.notes.length - 1) {
      const [l, s] = noteAt(ctx, k + 3);
      if (mel(r, s).direction === iv.direction) out.push(bars(i + 1, l + 1, `${triple} then on`));
    }
    if (which === "strict" && !(iv.size === 3 && iv2.size === 3))
      out.push(bars(i + 1, j + 2, triple));
  }
  return out;
}

/** dim_leap_return (Prout §19): a diminished fourth, fifth or seventh whose next note lies within
 * it. Mirrors dim_leap_returns() in tools/fs_reference.py. */
export function dimLeapReturns(p: Pitch, q: Pitch, r: Pitch | null | undefined): boolean {
  const iv = interval(p, q);
  if (!(iv.quality === "d" && [4, 5, 7].includes(iv.simple) && iv.size <= 8) || !r) return false;
  return Math.min(midi(p), midi(q)) < midi(r) && midi(r) < Math.max(midi(p), midi(q));
}

type SixthSev = "error" | "warning" | "suggestion" | "info" | "off";
/** MEL.INTERVAL.FORBIDDEN severity for a falling sixth (minor_sixth_down, major_sixth_down), or
 * undefined for another interval. Mirrors sixth_down_severity() in tools/fs_reference.py. */
export function sixthDownSeverity(
  name: string,
  direction: number,
  params: { minor_sixth_down?: SixthSev; major_sixth_down?: SixthSev },
): SixthSev | undefined {
  if (direction < 0 && name === "m6") return params.minor_sixth_down ?? "error";
  if (direction < 0 && name === "M6") return params.major_sixth_down ?? "error";
  return undefined;
}

export const melodyRules: Rule[] = [
  melodic("MEL.INTERVAL.FORBIDDEN", (ctx, params) => {
    const out: RawFinding[] = [];
    for (const { k, i, j, p, q, iv } of contiguous(ctx)) {
      let ok =
        ((iv.quality === "M" || iv.quality === "m") &&
          (iv.simple === 2 || iv.simple === 3) &&
          iv.size <= 3) ||
        (iv.quality === "P" && [1, 4, 5, 8].includes(iv.size)) ||
        (intervalName(iv) === "m6" && iv.direction > 0);
      if (iv.size === 1 && iv.quality !== "P") ok = false;
      if (!ok && params.dim_leap_return && dimLeapReturns(p, q, ctx.notes[k + 2]?.[1])) ok = true;
      if (ok) continue;
      const detail = `${intervalName(iv)} ${iv.direction > 0 ? "up" : "down"}`;
      // the masters' rising major sixth (major_sixth_up, rule-profile-comparison.md §10) and
      // Prout's falling sixths (minor_sixth_down, major_sixth_down; Prout §17)
      const sev =
        sixthDownSeverity(intervalName(iv), iv.direction, params) ??
        (intervalName(iv) === "M6" && iv.direction > 0 ? params.major_sixth_up : undefined);
      if (sev === undefined) out.push(bars(i + 1, j + 1, detail));
      else if (sev !== "off") out.push({ ...bars(i + 1, j + 1, detail), severity: sev });
    }
    return out;
  }),
  melodic("MEL.REPEAT.TRIPLE", (ctx) => {
    const out: RawFinding[] = [];
    for (const { k, i, j, p, iv } of contiguous(ctx)) {
      if (!(iv.size === 1 && iv.quality === "P") || k === 0) continue;
      const [h, o] = noteAt(ctx, k - 1);
      if (h === i - 1 && midi(o) === midi(p)) out.push(bars(i, j + 1));
    }
    return out;
  }),
  melodic("MEL.REPEAT.COUNT", (ctx, params) => {
    let reps = 0;
    for (const { iv } of contiguous(ctx)) if (iv.size === 1 && iv.quality === "P") reps++;
    return reps > params.max_repetitions_total ? [bars(1, ctx.n, `${reps} repetitions`)] : [];
  }),
  melodic("MEL.LEAP.RECOVERY", (ctx, params) => {
    const out: RawFinding[] = [];
    for (const { k, i, j, p, q, iv } of contiguous(ctx)) {
      if (!(iv.semis > params.leap_recovery_min_semis && k + 2 < ctx.notes.length)) continue;
      const r = noteAt(ctx, k + 2)[1];
      const d2 = mel(q, r).direction;
      // a skip continuing an accepted outline is judged by MEL.LEAP.OUTLINE_NO_TURN instead
      if ((d2 === iv.direction || d2 === 0) && !(d2 === iv.direction && acceptedOutline(p, q, r))) {
        out.push(
          bars(
            i + 1,
            j + 2,
            `${intervalName(iv)} not followed by motion in the opposite direction`,
          ),
        );
      }
    }
    return out;
  }),
  melodic("MEL.LEAP.CONSECUTIVE_SAME_DIR", (ctx) => consecutiveSkips(ctx, "same-dir"), {
    scope: both,
  }),
  melodic("MEL.LEAP.OUTLINE_NO_TURN", (ctx) => consecutiveSkips(ctx, "no-turn"), { scope: both }),
  melodic("MEL.LEAP.CONSECUTIVE_STRICT", (ctx) => consecutiveSkips(ctx, "strict"), { scope: both }),
  melodic(
    "MEL.LEAP.RUN",
    (ctx) => {
      // three or more skips in a row, in any directions (S&S p.7)
      const out: RawFinding[] = [];
      let run = 0;
      for (let k = 0; k + 1 < ctx.notes.length; k++) {
        const [i, p] = noteAt(ctx, k);
        const [j, q] = noteAt(ctx, k + 1);
        run = j === i + 1 && mel(p, q).size >= 3 ? run + 1 : 0;
        if (run === 3) out.push(bars(noteAt(ctx, k - 2)[0] + 1, j + 1, "three skips in a row"));
      }
      return out;
    },
    { scope: both },
  ),
  melodic(
    "MEL.STEPWISE.SHARE",
    (ctx, params) => {
      const moves = [...contiguous(ctx)];
      const leaps = moves.filter((m) => m.iv.size >= 3).length;
      return moves.length && leaps / moves.length > params.leap_share_suggest
        ? [bars(1, ctx.n, `${leaps}/${moves.length} moves are skips`)]
        : [];
    },
    {
      window: "global",
      applies: (ctx) => !ctx.fragment,
      deferred: (ctx) => (ctx.complete ? null : "the complete counterpoint"),
    },
  ),
  melodic(
    "MEL.OUTLINE.TRITONE",
    (ctx) => {
      // a stepwise run in one direction spanning a tritone (Mann n.9 p.35)
      const out: RawFinding[] = [];
      const ns = ctx.notes;
      let k = 0;
      while (k < ns.length - 1) {
        const start = k;
        const d0 = mel(noteAt(ctx, k)[1], noteAt(ctx, k + 1)[1]).direction;
        while (k < ns.length - 1 && noteAt(ctx, k + 1)[0] === noteAt(ctx, k)[0] + 1) {
          const m = mel(noteAt(ctx, k)[1], noteAt(ctx, k + 1)[1]);
          if (!(m.size === 2 && m.direction === d0)) break;
          k++;
        }
        if (k > start) {
          const ov = interval(noteAt(ctx, start)[1], noteAt(ctx, k)[1]);
          if ((ov.simple === 4 || ov.simple === 5) && (ov.quality === "A" || ov.quality === "d")) {
            out.push(
              bars(
                noteAt(ctx, start)[0] + 1,
                noteAt(ctx, k)[0] + 1,
                `${name(noteAt(ctx, start)[1])}..${name(noteAt(ctx, k)[1])}`,
              ),
            );
          }
        } else k++;
      }
      return out;
    },
    { scope: both },
  ),
  melodic("MEL.FLAT.MIXED", (ctx, params) =>
    flatMixed(ctx.notes, params.flat_mixed_window).map(([k, j]) =>
      bars(
        noteAt(ctx, k)[0] + 1,
        noteAt(ctx, j)[0] + 1,
        `${name(noteAt(ctx, k)[1])} and ${name(noteAt(ctx, j)[1])}`,
      ),
    ),
  ),
  melodic(
    "MEL.OUTLINE.DISSONANT",
    (ctx) => {
      // dissonant interval between turning points (S&S pp.7–8; Gauldin 16c p.19), the d5 exempt
      const out: RawFinding[] = [];
      const seq: (readonly [number, Pitch])[] = ctx.notes.length ? [noteAt(ctx, 0)] : [];
      for (let k = 1; k < ctx.notes.length; k++) {
        if (noteAt(ctx, k)[0] !== noteAt(ctx, k - 1)[0] + 1) break;
        const last = seq[seq.length - 1] as readonly [number, Pitch];
        if (midi(noteAt(ctx, k)[1]) !== midi(last[1])) seq.push(noteAt(ctx, k));
      }
      const s = (x: number) => seq[x] as readonly [number, Pitch];
      const dir = (x: number) => (midi(s(x + 1)[1]) > midi(s(x)[1]) ? 1 : -1);
      let k = 0;
      while (k < seq.length - 1) {
        const start = k;
        const d0 = dir(k);
        let hasSkip = false;
        while (k < seq.length - 1 && dir(k) === d0) {
          if (mel(s(k)[1], s(k + 1)[1]).size >= 3) hasSkip = true;
          k++;
        }
        if (hasSkip && k - start >= 2) {
          const ov = interval(s(start)[1], s(k)[1]);
          const bad =
            ((ov.simple === 2 || ov.simple === 7) && ov.size > 1) ||
            ((ov.quality === "A" || ov.quality === "d") &&
              !(ov.simple === 5 && ov.quality === "d"));
          if (bad)
            out.push(
              bars(
                s(start)[0] + 1,
                s(k)[0] + 1,
                `${name(s(start)[1])}..${name(s(k)[1])} (${intervalName(ov)})`,
              ),
            );
        }
      }
      return out;
    },
    { scope: both },
  ),
];
