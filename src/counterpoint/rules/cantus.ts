/**
 * Cantus-firmus rules (rulebook §3.7, from exercise-generation.md §3). They need the whole
 * cantus, so they wait until every note is in. The shared melodic rules (MEL.LEAP.*,
 * MEL.OUTLINE.*) also run on the cantus; see melody.ts.
 */
import { acceptedOutline } from "./melody";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { RawFinding, Rule } from "../types";
import { bars, CADENTIAL_RAISE, mel } from "./util";

const line = (ctx: AnalysisContext) => ctx.cf as readonly Pitch[];

const cantusRule = (
  id: string,
  window: Rule["window"],
  evaluate: (cf: readonly Pitch[], ctx: AnalysisContext) => RawFinding[],
): Rule => ({
  id,
  version: "1.0.0",
  window,
  voices: "cantus",
  scope: ["cantus"],
  origin: "style",
  deferred: (ctx) => (ctx.cf.every((p) => p !== null) && ctx.n >= 3 ? null : "the complete cantus"),
  evaluate: (ctx) => evaluate(line(ctx), ctx),
});

/** m2 M2 m3 M3 P4 P5 m6 M6 P8 in either direction (S&S p.4). */
const allowedMove = (a: Pitch, b: Pitch) => {
  const iv = mel(a, b);
  return (
    ((iv.quality === "M" || iv.quality === "m") && [2, 3, 6].includes(iv.size)) ||
    (iv.quality === "P" && [4, 5, 8].includes(iv.size))
  );
};

export const cantusRules: Rule[] = [
  cantusRule("CF.ENDS.TONIC", "anchored", (cf, ctx) => {
    const n = cf.length;
    return (cf[0] as Pitch).step !== ctx.final || (cf[n - 1] as Pitch).step !== ctx.final
      ? [bars(1, n)]
      : [];
  }),
  cantusRule("CF.ENDS.SAME_OCTAVE", "anchored", (cf) =>
    midi(cf[0] as Pitch) !== midi(cf[cf.length - 1] as Pitch) ? [bars(1, cf.length)] : [],
  ),
  cantusRule("CF.END.STEP_DOWN", "anchored", (cf) => {
    const n = cf.length;
    const m = mel(cf[n - 2] as Pitch, cf[n - 1] as Pitch);
    return m.size === 2 && m.direction < 0 ? [] : [bars(n - 1, n)];
  }),
  cantusRule("CF.END.LEAP_BEFORE", "anchored", (cf) => {
    const n = cf.length;
    return mel(cf[n - 3] as Pitch, cf[n - 2] as Pitch).size > 3 ? [bars(n - 2, n - 1)] : [];
  }),
  cantusRule("CF.RANGE", "global", (cf) => {
    const m = cf.map(midi);
    return Math.max(...m) - Math.min(...m) > 16 ? [bars(1, cf.length)] : [];
  }),
  cantusRule("CF.CLIMAX.SINGLE", "global", (cf) => {
    const m = cf.map(midi);
    return m.filter((x) => x === Math.max(...m)).length > 1 ? [bars(1, cf.length)] : [];
  }),
  cantusRule("CF.REPEAT", "local-melodic", (cf) =>
    cf
      .slice(1)
      .flatMap((q, k) => (mel(cf[k] as Pitch, q).direction === 0 ? [bars(k + 1, k + 2)] : [])),
  ),
  cantusRule("CF.INTERVAL", "local-melodic", (cf) =>
    cf.slice(1).flatMap((q, k) => (allowedMove(cf[k] as Pitch, q) ? [] : [bars(k + 1, k + 2)])),
  ),
  cantusRule("CF.LEAP.TURN", "local-melodic", (cf) => {
    // after a leap larger than a third, change direction, unless the next skip completes an
    // accepted outline (the maintainer 2026-12-03)
    const out: RawFinding[] = [];
    for (let k = 0; k + 2 < cf.length; k++) {
      const [p, q, r] = [cf[k], cf[k + 1], cf[k + 2]] as [Pitch, Pitch, Pitch];
      const a = mel(p, q);
      if (a.size > 3 && mel(q, r).direction === a.direction && !acceptedOutline(p, q, r))
        out.push(bars(k + 1, k + 3));
    }
    return out;
  }),
  cantusRule("CF.LEAP.COUNT", "global", (cf) => {
    const leaps = cf.slice(1).filter((q, k) => mel(cf[k] as Pitch, q).size >= 3).length;
    return leaps >= 2 && leaps <= 4 ? [] : [bars(1, cf.length, `${leaps} leaps`)];
  }),
  cantusRule("CF.PITCH.DOMINANT", "global", (cf) => {
    const m = cf.map(midi);
    return Math.max(...m.map((x) => m.filter((y) => y === x).length)) > 3
      ? [bars(1, cf.length)]
      : [];
  }),
  cantusRule("CF.SEQUENCE", "local-melodic", (cf) => {
    const m = cf.map(midi);
    const out: RawFinding[] = [];
    for (let k = 0; k + 3 < m.length; k++)
      if (m[k] === m[k + 2] && m[k + 1] === m[k + 3]) out.push(bars(k + 1, k + 4));
    return out;
  }),
  cantusRule("CF.CLIMAX.POSITION", "global", (cf) => {
    const m = cf.map(midi);
    const top = m.indexOf(Math.max(...m));
    return top < 2 || top > m.length - 3 ? [bars(top + 1)] : [];
  }),
  cantusRule("CF.VARIETY", "global", (cf) =>
    new Set(cf.map(midi)).size < 5 ? [bars(1, cf.length)] : [],
  ),
  cantusRule("CF.CADENCE.CROSS", "anchored", (cf, ctx) => {
    // the counterpoint's raised 7th in the penultimate bar would clash with an unraised 7th
    // in the cantus one bar earlier (derived from CP1.CROSS_RELATION.CHROMATIC)
    const step = CADENTIAL_RAISE[ctx.final];
    const p = cf[cf.length - 3] as Pitch;
    return step && p.step === step && p.alter === 0 ? [bars(cf.length - 2)] : [];
  }),
];
