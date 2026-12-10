/** Motion between verticals (rulebook §3.3). Each loop runs over adjacent complete bars. */
import {
  classify,
  interval,
  intervalName,
  motion,
  perfectClass,
  type Interval,
} from "../../music/intervals";
import { midi, type Pitch } from "../../music/pitch";
import type { AnalysisContext } from "../context";
import type { RawFinding, Rule } from "../types";
import { at, bars, completePairs, mel, name } from "./util";

const counterpoint = ["counterpoint"] as const;

/** Everything a pair rule needs about bars i and i+1. */
interface Pair {
  i: number;
  a: Interval;
  b: Interval;
  lo1: Pitch;
  up1: Pitch;
  lo2: Pitch;
  up2: Pitch;
  cf1: Pitch;
  cf2: Pitch;
  cp1: Pitch;
  cp2: Pitch;
  motion: ReturnType<typeof motion>;
}

function* pairs(ctx: AnalysisContext): Generator<Pair> {
  for (const i of completePairs(ctx)) {
    const lo1 = at(ctx.lower, i);
    const up1 = at(ctx.upper, i);
    const lo2 = at(ctx.lower, i + 1);
    const up2 = at(ctx.upper, i + 1);
    yield {
      i,
      a: at(ctx.ivs, i),
      b: at(ctx.ivs, i + 1),
      lo1,
      up1,
      lo2,
      up2,
      cf1: at(ctx.cf, i),
      cf2: at(ctx.cf, i + 1),
      cp1: at(ctx.cpt, i),
      cp2: at(ctx.cpt, i + 1),
      motion: motion(lo1, up1, lo2, up2),
    };
  }
}

const pairRule = (
  id: string,
  f: (
    p: Pair,
    ctx: AnalysisContext,
    out: RawFinding[],
    params: Parameters<Rule["evaluate"]>[1],
  ) => void,
  extra: Partial<Rule> = {},
): Rule => ({
  id,
  version: "1.0.0",
  window: "local-pair",
  voices: "both",
  scope: counterpoint,
  origin: "style",
  ...extra,
  evaluate(ctx, params) {
    const out: RawFinding[] = [];
    for (const p of pairs(ctx)) f(p, ctx, out, params);
    return out;
  },
});

const similar = (m: string) => m === "similar" || m === "parallel";
const skipOf = (x: Pitch, y: Pitch) => mel(x, y).size >= 3;

export const motionRules: Rule[] = [
  pairRule("CP1.PERFECT.SIMILAR", (p, _c, out) => {
    const pcB = perfectClass(p.b);
    if (pcB && similar(p.motion)) {
      const kind = (perfectClass(p.a) === pcB ? "parallel" : "direct") + pcB;
      out.push(bars(p.i + 1, p.i + 2, `${kind}: ${intervalName(p.a)}->${intervalName(p.b)}`));
    }
  }),
  pairRule("CP1.PERFECT.CONSECUTIVE_CONTRARY", (p, _c, out) => {
    const pcB = perfectClass(p.b);
    if (pcB && p.motion === "contrary" && perfectClass(p.a) === pcB) {
      out.push(bars(p.i + 1, p.i + 2, `${intervalName(p.a)}->${intervalName(p.b)}`));
    }
  }),
  // Jeppesen p.112 rule 7; S&S p.19; Gauldin 18c p.45. The octave skip is exempt (Jeppesen).
  pairRule("CP1.LEAP.SIMULTANEOUS", (p, _c, out, params) => {
    const ci = mel(p.cp1, p.cp2);
    const fi = mel(p.cf1, p.cf2);
    const big = (x: Interval) =>
      x.semis > params.simultaneous_leap_max_semis && !(x.size === 8 && x.quality === "P");
    if (
      ci.size >= 3 &&
      fi.size >= 3 &&
      ci.direction === fi.direction &&
      ci.direction !== 0 &&
      (big(ci) || big(fi))
    ) {
      out.push(bars(p.i + 1, p.i + 2, `cpt ${intervalName(ci)}, cf ${intervalName(fi)}`));
    }
  }),
  // Fux p.38: octave or unison reached by a skip from a wider consonance, in contrary motion
  pairRule(
    "CP1.PERFECT.LEAP_INTO_OCTAVE",
    (p, _c, out) => {
      const pcB = perfectClass(p.b);
      if ((pcB === "1" || pcB === "8") && p.motion === "contrary" && p.a.semis > p.b.semis) {
        if (skipOf(p.cp1, p.cp2))
          out.push(
            bars(p.i + 1, p.i + 2, `cpt skips ${intervalName(mel(p.cp1, p.cp2))}`, "counterpoint"),
          );
        else if (skipOf(p.cf1, p.cf2))
          out.push(bars(p.i + 1, p.i + 2, "only the fixed cantus skips", "cantus"));
      }
    },
    { cases: ["counterpoint", "cantus"] },
  ),
  // Fux p.39: leaving a unison by skip
  // The masters leave the opening unison by skip (opening_unison_leap, rule-profile-comparison §10)
  pairRule(
    "CP1.UNISON.LEFT_BY_SKIP",
    (p, ctx, out, params) => {
      if (p.a.size !== 1) return;
      if (skipOf(p.cp1, p.cp2)) {
        if (p.i === 0 && !ctx.fragment && params.opening_unison_leap) return;
        out.push(
          bars(p.i + 1, p.i + 2, `cpt skips ${intervalName(mel(p.cp1, p.cp2))}`, "counterpoint"),
        );
      } else if (skipOf(p.cf1, p.cf2))
        out.push(bars(p.i + 1, p.i + 2, "only the fixed cantus skips", "cantus"));
    },
    { cases: ["counterpoint", "cantus"], version: "1.1.0" },
  ),
  // Fux pp.37–38: tenth to octave, upper voice down by step, lower up by step
  pairRule("CP1.BATTUTA", (p, ctx, out) => {
    const finalPair = p.i + 1 === ctx.n - 1 && !ctx.fragment;
    if (
      p.b.simple === 8 &&
      p.b.size > 1 &&
      p.a.size === p.b.size + 2 &&
      p.motion === "contrary" &&
      !finalPair
    ) {
      const u = mel(p.up1, p.up2);
      const l = mel(p.lo1, p.lo2);
      if (u.size === 2 && u.direction < 0 && l.size === 2 && l.direction > 0)
        out.push(bars(p.i + 1, p.i + 2));
    }
  }),
  // Fux p.39 "harsh relation"; Mann n.9 p.35
  pairRule("CP1.CROSS_RELATION.CHROMATIC", (p, _c, out) => {
    for (const [x, y] of [
      [p.lo1, p.up2],
      [p.up1, p.lo2],
    ] as const) {
      if (x.step === y.step && x.alter !== y.alter)
        out.push(bars(p.i + 1, p.i + 2, `${name(x)}/${name(y)}`));
    }
  }),
  pairRule("CP1.CROSS_RELATION.TRITONE", (p, _c, out) => {
    for (const [x, y] of [
      [p.lo1, p.up2],
      [p.up1, p.lo2],
    ] as const) {
      if (x.step === y.step && x.alter !== y.alter) continue;
      const xi = interval(x, y);
      if (
        (xi.simple === 4 || xi.simple === 5) &&
        (xi.quality === "A" || xi.quality === "d") &&
        !(xi.simple === 5 && xi.quality === "A")
      ) {
        out.push(bars(p.i + 1, p.i + 2, `${name(x)}/${name(y)}`));
      }
    }
  }),
  // S&S p.19: overlap without crossing
  pairRule("CP1.OVERLAP", (p, _c, out) => {
    const [l1, u1, l2, u2] = [midi(p.lo1), midi(p.up1), midi(p.lo2), midi(p.up2)];
    if (l1 > u1 || l2 > u2) return;
    if (l1 === u1) return; // leaving a unison is not an overlap
    if (l2 > u1 || u2 < l1) out.push(bars(p.i + 1, p.i + 2));
  }),
  {
    // Mann n.2 p.21; Kennan p.37: parallel imperfects of one size, more than the limit in a row
    id: "CP1.IMPERFECT.RUN",
    version: "1.0.0",
    window: "local-pair",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx, params) {
      const out: RawFinding[] = [];
      let start: number | null = null;
      for (let i = 0; i < ctx.n; i++) {
        let cont = false;
        if (i > 0 && ctx.have[i] && ctx.have[i - 1]) {
          const iv = at(ctx.ivs, i);
          const prev = at(ctx.ivs, i - 1);
          cont =
            classify(iv) === "imperfect" &&
            iv.simple === prev.simple &&
            motion(
              at(ctx.lower, i - 1),
              at(ctx.upper, i - 1),
              at(ctx.lower, i),
              at(ctx.upper, i),
            ) === "parallel";
        }
        if (cont) start ??= i - 1;
        if ((!cont || i === ctx.n - 1) && start !== null) {
          const end = cont ? i : i - 1;
          const length = end - start + 1;
          if (length > params.max_parallel_imperfect_run)
            out.push(bars(start + 1, end + 1, `${length} consecutive`));
          start = null;
        }
      }
      return out;
    },
  },
];
