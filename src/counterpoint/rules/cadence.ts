/** Opening, cadence and close (rulebook §3.4): anchored rules, skipped in fragments. */
import { intervalName, perfectClass } from "../../music/intervals";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { Rule } from "../types";
import { at, bars, CADENTIAL_RAISE, mel, name } from "./util";

const anchored = (
  id: string,
  voices: Rule["voices"],
  deferred: Rule["deferred"],
  evaluate: Rule["evaluate"],
  window: Rule["window"] = "anchored",
): Rule => ({
  id,
  version: "1.0.0",
  window,
  voices,
  scope: ["counterpoint"],
  origin: "style",
  applies: (ctx) => !ctx.fragment,
  ...(deferred ? { deferred } : {}),
  evaluate,
});

/** The masters' Phrygian close on a fifth with the counterpoint above (phrygian_fifth_close;
 * Jeppesen p.112 rule 2): the final interval is a fifth, reached from a major third. */
const phrygianFifth = (ctx: AnalysisContext, params: Parameters<Rule["evaluate"]>[1]) => {
  const iv = ctx.ivs[ctx.n - 1];
  return (
    params.phrygian_fifth_close &&
    ctx.final === "E" &&
    ctx.cfPosition === "lower" &&
    !!iv &&
    iv.quality === "P" &&
    iv.simple === 5
  );
};

const cadenceDeferred = (ctx: AnalysisContext) =>
  ctx.have[ctx.n - 2] && ctx.have[ctx.n - 1] ? null : "the last two bars";

export const cadenceRules: Rule[] = [
  anchored(
    "CP1.OPEN.INTERVAL",
    "both",
    (ctx) => (ctx.have[0] ? null : "the first bar"),
    (ctx) => {
      const iv = at(ctx.ivs, 0);
      const allowed = ctx.cfPosition === "lower" ? ["1", "5", "8"] : ["1", "8"];
      return allowed.includes(perfectClass(iv) ?? "") ? [] : [bars(1, 1, intervalName(iv))];
    },
  ),
  anchored(
    "CP1.CLOSE.INTERVAL",
    "both",
    (ctx) => (ctx.have[ctx.n - 1] ? null : "the last bar"),
    (ctx, params) => {
      const iv = at(ctx.ivs, ctx.n - 1);
      const pc = perfectClass(iv);
      return (pc && params.closing_classes.includes(pc)) || phrygianFifth(ctx, params)
        ? []
        : [bars(ctx.n, ctx.n, intervalName(iv))];
    },
  ),
  {
    // 1.1.0: accepts the unraised quality where CP1.CAD.LEADING_TONE is not an error
    ...anchored("CP1.CAD.PENULT_INTERVAL", "both", cadenceDeferred, (ctx, params, rules) => {
      const pen = at(ctx.ivs, ctx.n - 2);
      const [q, s] = phrygianFifth(ctx, params)
        ? (["M", 3] as const)
        : ctx.cfPosition === "lower"
          ? (["M", 6] as const)
          : (["m", 3] as const);
      // where the raised leading tone is optional (gran-lectures), CP1.CAD.LEADING_TONE speaks
      // for the unraised note, so the unraised quality (m6 above, M3 below) is accepted here
      const lt = rules?.["CP1.CAD.LEADING_TONE"];
      const unraisedOk = lt !== undefined && (!lt.enabled || lt.severity !== "error");
      const unraised = ctx.cfPosition === "lower" ? "m" : "M";
      return (pen.quality === q || (unraisedOk && pen.quality === unraised)) && pen.simple === s
        ? []
        : [bars(ctx.n - 1, ctx.n - 1, `${intervalName(pen)}, expected ${q}${s} (or compound)`)];
    }),
    // 1.2.0: the masters' Phrygian close on a fifth (phrygian_fifth_close)
    version: "1.2.0",
  },
  anchored("CP1.CAD.APPROACH", "counterpoint", cadenceDeferred, (ctx) => {
    const m = mel(at(ctx.cpt, ctx.n - 2), at(ctx.cpt, ctx.n - 1));
    return m.size === 2
      ? []
      : [bars(ctx.n - 1, ctx.n, `counterpoint moves ${intervalName(m)} into the final`)];
  }),
  anchored("CP1.CAD.LEADING_TONE", "counterpoint", cadenceDeferred, (ctx) => {
    const step = CADENTIAL_RAISE[ctx.final];
    const p = at(ctx.cpt, ctx.n - 2);
    return step && p.step === step && p.alter === 0
      ? [bars(ctx.n - 1, ctx.n - 1, `${name(p)} should be raised`)]
      : [];
  }),
  // Jeppesen p.111: the leading tone is not reached by an ascending skip
  anchored(
    "MEL.LEADING_TONE.SKIP_UP",
    "counterpoint",
    undefined,
    (ctx) => {
      const n = ctx.n;
      const a = ctx.cpt[n - 3];
      const b = ctx.cpt[n - 2];
      if (n < 3 || !a || !b || ((midi(b) % 12) + 12) % 12 !== ctx.ltPc) return [];
      const m = mel(a, b);
      return m.size >= 3 && m.direction > 0
        ? [bars(n - 2, n - 1, `${name(a)} up to ${name(b)}`)]
        : [];
    },
    "local-melodic",
  ),
  // S&S p.8: the high point should not be the leading tone
  anchored(
    "MEL.CLIMAX.LEADING_TONE",
    "counterpoint",
    (ctx) => (ctx.complete ? null : "the complete counterpoint"),
    (ctx) => {
      const m = ctx.cpt.map((p) => midi(p as Pitch));
      const top = Math.max(...m);
      return ((top % 12) + 12) % 12 === ctx.ltPc ? [bars(m.indexOf(top) + 1)] : [];
    },
    "global",
  ),
];
