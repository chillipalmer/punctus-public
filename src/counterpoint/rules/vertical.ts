/** Verticals and spacing (rulebook §3.2, and the spacing rules of §3.3). */
import { classify, intervalName } from "../../music/intervals";
import type { Interval } from "../../music/intervals";
import { midi as midiOf } from "../../music/pitch";
import type { Rule } from "../types";
import { at, bars } from "./util";

const counterpoint = ["counterpoint"] as const;

function eachVertical(
  ctx: { n: number; ivs: readonly (Interval | null)[] },
  f: (iv: Interval, i: number) => void,
) {
  for (let i = 0; i < ctx.n; i++) {
    const iv = ctx.ivs[i];
    if (iv) f(iv, i);
  }
}

export const verticalRules: Rule[] = [
  {
    id: "CP1.VERT.DISSONANCE",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx) {
      const out: ReturnType<Rule["evaluate"]> = [];
      eachVertical(ctx, (iv, i) => {
        if (classify(iv) === "dissonant") out.push(bars(i + 1, i + 1, intervalName(iv)));
      });
      return out;
    },
  },
  {
    id: "CP1.VERT.UNISON_INTERIOR",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx) {
      const out: ReturnType<Rule["evaluate"]> = [];
      eachVertical(ctx, (iv, i) => {
        // a fragment has no ends, so every (perfect) unison counts as interior (T.FRAGMENT)
        const interior = ctx.fragment
          ? iv.size === 1 && iv.quality === "P"
          : iv.size === 1 && i > 0 && i < ctx.n - 1;
        if (interior) out.push(bars(i + 1));
      });
      return out;
    },
  },
  {
    id: "CP1.SPACING.TWELFTH",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx) {
      const out: ReturnType<Rule["evaluate"]> = [];
      eachVertical(ctx, (iv, i) => {
        if (iv.semis > 19) out.push(bars(i + 1, i + 1, intervalName(iv)));
      });
      return out;
    },
  },
  {
    id: "CP1.SPACING.WIDE",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx, p) {
      const out: ReturnType<Rule["evaluate"]> = [];
      eachVertical(ctx, (iv, i) => {
        if (iv.semis > p.spacing_warn_semis) out.push(bars(i + 1, i + 1, intervalName(iv)));
      });
      return out;
    },
  },
  {
    id: "CP1.SPACING.SUSTAINED",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "style",
    evaluate(ctx, p) {
      const out: ReturnType<Rule["evaluate"]> = [];
      let run = 0;
      for (let i = 0; i <= ctx.n; i++) {
        const iv = i < ctx.n ? ctx.ivs[i] : null;
        if (iv && iv.semis > p.spacing_suggest_semis) run++;
        else {
          if (run > p.spacing_suggest_notes)
            out.push(bars(i - run + 1, i, `${run} notes in a row wider than a tenth`));
          run = 0;
        }
      }
      return out;
    },
  },
  {
    id: "LESSON.NO_CROSSING",
    version: "1.0.0",
    window: "local-vertical",
    voices: "both",
    scope: counterpoint,
    origin: "lesson",
    applies: (ctx) => ctx.lessonConstraints.includes("no-crossing"),
    evaluate(ctx) {
      const out: ReturnType<Rule["evaluate"]> = [];
      eachVertical(ctx, (_iv, i) => {
        if (
          at(ctx.lower, i) &&
          at(ctx.upper, i) &&
          midiOf(at(ctx.lower, i)) > midiOf(at(ctx.upper, i))
        )
          out.push(bars(i + 1));
      });
      return out;
    },
  },
];
