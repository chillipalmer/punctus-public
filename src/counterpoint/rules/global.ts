/**
 * Rules that need the whole exercise (window "global"): skipped in fragments, deferred until
 * every counterpoint note is in.
 */
import { classify, motion } from "../../music/intervals";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { RawFinding, Rule } from "../types";
import { at, bars, completePairs } from "./util";

const globalRule = (
  id: string,
  voices: Rule["voices"],
  evaluate: Rule["evaluate"],
  extra: Partial<Rule> = {},
): Rule => ({
  id,
  version: "1.0.0",
  window: "global",
  voices,
  scope: ["counterpoint"],
  origin: "style",
  applies: (ctx) => !ctx.fragment,
  deferred: (ctx) => (ctx.complete ? null : "the complete counterpoint"),
  ...extra,
  evaluate,
});

const cptMidis = (ctx: AnalysisContext) => ctx.cpt.map((p) => midi(p as Pitch));

export const globalRules: Rule[] = [
  globalRule(
    "MEL.RANGE.AMBITUS",
    "counterpoint",
    (ctx, params) => {
      const m = cptMidis(ctx);
      const amb = Math.max(...m) - Math.min(...m);
      const lowerLimit = ctx.cfPosition === "upper" ? (params.lower_ambitus_error_semis ?? 0) : 0;
      if (amb > Math.max(params.ambitus_error_semis, lowerLimit))
        return [bars(1, ctx.n, `${amb} semitones`, "extreme")];
      if (amb > params.ambitus_warn_semis) return [bars(1, ctx.n, `${amb} semitones`, "wide")];
      return [];
    },
    { cases: ["wide", "extreme"] },
  ),
  globalRule("MEL.CLIMAX.REPEATED", "counterpoint", (ctx) => {
    const m = cptMidis(ctx);
    const top = Math.max(...m);
    const count = m.filter((x) => x === top).length;
    return count > 1 ? [bars(1, ctx.n, `highest note x${count}`)] : [];
  }),
  globalRule("CP1.CLIMAX.COINCIDENT", "both", (ctx) => {
    const m = cptMidis(ctx);
    const c = ctx.cf.map((p) => midi(p as Pitch));
    const at1 = m.indexOf(Math.max(...m));
    return at1 === c.indexOf(Math.max(...c)) ? [bars(at1 + 1)] : [];
  }),
  globalRule("CP1.MOTION.SIMILAR_SHARE", "both", (ctx, params) => {
    let total = 0;
    let sim = 0;
    for (const i of completePairs(ctx)) {
      total++;
      const mo = motion(
        at(ctx.lower, i),
        at(ctx.upper, i),
        at(ctx.lower, i + 1),
        at(ctx.upper, i + 1),
      );
      if (mo === "similar" || mo === "parallel") sim++;
    }
    return total && sim / total > params.similar_share_suggest
      ? [bars(1, ctx.n, `${sim}/${total} similar or parallel`)]
      : [];
  }),
  globalRule("CP1.PROPORTION.PERFECT", "both", (ctx) => {
    let perf = 0;
    let imp = 0;
    for (let i = 1; i < ctx.n - 1; i++) {
      const c = classify(at(ctx.ivs, i));
      if (c === "perfect") perf++;
      if (c === "imperfect") imp++;
    }
    return perf >= imp ? [bars(1, ctx.n, `${perf} perfect / ${imp} imperfect`)] : [];
  }),
  globalRule("CP1.CROSSING.EXTENDED", "both", (ctx, params) => {
    // Fux permits crossing (p.36); only a long stretch earns a suggestion
    const out: RawFinding[] = [];
    let run = 0;
    for (let i = 0; i < ctx.n; i++) {
      run = midi(at(ctx.lower, i)) > midi(at(ctx.upper, i)) ? run + 1 : 0;
      if (run === params.crossing_suggest_bars + 1) out.push(bars(i + 1 - run + 1, i + 1));
    }
    return out;
  }),
];
