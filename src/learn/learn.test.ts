import { EXPLANATIONS_SU } from "../feedback/suspensions";
import { describe, expect, it } from "vitest";
import { eventX, layoutScore } from "../engraving/layout";
import { isTernary } from "../model/ternary";
import { classify, interval, intervalName } from "../music/intervals";
import { parsePitch, pitchName } from "../music/pitch";
import { LESSONS, UNITS, findLesson, type Example } from "./content";
import {
  MOTION_WORDS,
  above,
  longName,
  makeQuestions,
  makeSpotQuestions,
  semitonesOf,
  weakSpot,
} from "./drills";
import { judgeDuo, judgeLine, judgeTonal } from "./lines";
import { motion } from "../music/intervals";
import { parsePitch as pp } from "../music/pitch";
import { exampleIntervals, scoreOfExample } from "./examples";
import { RULES } from "../counterpoint/rules";
import { EXPLANATIONS2 } from "../feedback/second";
import { EXPLANATIONS3 } from "../feedback/third";
import { EXPLANATIONS4 } from "../feedback/fourth";
import { EXPLANATIONS5 } from "../feedback/fifth";
import type { Progress } from "../persistence/progress";
import { RULE_LESSON, UNTAUGHT, recommend } from "./recommend";
import { EXPLANATIONS_LINK } from "../feedback/link";
import { EXPLANATIONS_TN } from "../feedback/tonal";
import { EXPLANATIONS_TSQ } from "../feedback/tonalSequence";
import { EXPLANATIONS_TV } from "../feedback/taskVariety";
import { EXPLANATIONS_TN2 } from "../feedback/tonalFlorid";
import { EXPLANATIONS_TN4 } from "../feedback/tonalFourth";
import { EXPLANATIONS_TND } from "../feedback/tonalDivided";
import { EXPLANATIONS_TML } from "../feedback/tonalMelody";

const examples: Example[] = LESSONS.flatMap((l) =>
  l.sections.flatMap((s) => s.body.flatMap((b) => (typeof b === "string" ? [] : [b.example]))),
);

describe("lesson content", () => {
  it("has unique lesson and example ids", () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const ex = examples.map((e) => e.id);
    expect(new Set(ex).size).toBe(ex.length);
    expect(findLesson("1.1")?.title).toBe("Counting intervals");
  });

  it("lists the units of Course A, then Course B, in order", () => {
    expect(UNITS.map((u) => u.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 15, 16, 10, 11, 12, 14]);
    expect(UNITS.filter((u) => u.course === "B").map((u) => u.id)).toEqual([16, 10, 11, 12, 14]);
    expect(UNITS.every((u) => u.lessons.length > 0)).toBe(true);
  });

  it("gives every lesson a summary, at least one drill and its sources", () => {
    for (const l of LESSONS) {
      expect(l.summary.length, l.id).toBeGreaterThan(0);
      expect(l.drills.length, l.id).toBeGreaterThan(0);
      expect(l.sources.length, l.id).toBeGreaterThan(0);
    }
  });

  it.each(examples.map((e) => [e.id, e] as const))(
    "example %s shows what its text says",
    (_id, ex) => {
      expect(
        ex.intervals ?? ex.classes ?? ex.findings,
        "an example must state what it shows",
      ).toBeDefined();
      if (ex.motions) {
        const [up, lo] = ex.voices.map((v) => v.notes.trim().split(/\s+/).map(pp));
        const got = (up ?? []).slice(1).map((_, k) => {
          const [a1, a2, b1, b2] = [up?.[k], up?.[k + 1], lo?.[k], lo?.[k + 1]];
          return a1 && a2 && b1 && b2 ? motion(a1, b1, a2, b2) : "static";
        });
        expect(got).toEqual(ex.motions);
      }
      if (ex.tonal || ex.three || ex.four) {
        const t = judgeTonal(ex);
        const found = t.findings.map((f) => f.ruleId);
        expect([...new Set(found)].sort()).toEqual([...(ex.findings ?? [])].sort());
        const harmony = ex.tonal?.harmony ?? ex.three?.harmony;
        if (harmony) expect(t.harmony.join(" ")).toBe(harmony);
        if (ex.verdict)
          expect(ex.verdict).toBe(
            t.findings.some((f) => f.severity === "error" || f.severity === "warning")
              ? "faulty"
              : "good",
          );
        return;
      }
      if (ex.duo) {
        const [up, lo] = ex.voices.map((v) => v.notes);
        const found = judgeDuo(
          ex.duo.final,
          up ?? "",
          lo ?? "",
          ex.duo.cantus,
          ex.duo.fragment,
          ex.duo.species,
          ex.link,
        ).findings.map((f) => f.ruleId);
        expect([...new Set(found)].sort()).toEqual([...(ex.findings ?? [])].sort());
        return;
      }
      if (ex.line) {
        const notes = ex.voices[0]?.notes ?? "";
        const found = judgeLine(ex.line.kind, ex.line.final, notes).findings.map((f) => f.ruleId);
        expect([...new Set(found)].sort()).toEqual([...(ex.findings ?? [])].sort());
        expect(ex.verdict).toBe(ex.findings?.length ? "faulty" : "good");
        return;
      }
      const ivs = exampleIntervals(ex);
      if (ex.intervals) expect(ivs.map(intervalName)).toEqual(ex.intervals);
      if (ex.classes) expect(ivs.map(classify)).toEqual(ex.classes);
    },
  );

  it.each(examples.map((e) => [e.id, e] as const))("example %s engraves", (_id, ex) => {
    const score = scoreOfExample(ex);
    const layout = layoutScore(score);
    expect(score.voices.length).toBe(ex.voices.length);
    expect(layout.staves.length).toBe(ex.voices.length);
    // notes that sound together line up across the staves, whatever their values
    const xs = new Map<number, Set<number>>();
    for (const v of score.voices)
      for (const e of v.events) {
        if (e.kind !== "note") continue;
        const t = e.onset.n / e.onset.d;
        xs.set(t, (xs.get(t) ?? new Set()).add(eventX(layout, e)));
      }
    for (const [t, at] of xs) expect(at.size, `onset ${t}`).toBe(1);
    // only a 3:1 example (three half notes against a dotted whole) is drawn in 3/2; a florid
    // example with three notes in a bar is not, or its values would be drawn half as long again
    if (ex.voices.some((v) => v.notes.includes("/"))) expect(isTernary(score)).toBe(false);
  });
});

describe("interval names", () => {
  it.each([
    ["C4", "E4", "major third"],
    ["D4", "F4", "minor third"],
    ["C4", "C5", "octave"],
    ["C4", "C4", "unison"],
    ["F4", "B4", "augmented fourth"],
    ["B4", "F5", "diminished fifth"],
    ["C4", "E5", "major tenth"],
    ["C4", "G5", "perfect twelfth"],
    ["C4", "Fb4", "diminished fourth"],
  ])("%s–%s is a %s", (a, b, name) => {
    expect(longName(interval(parsePitch(a), parsePitch(b)))).toBe(name);
  });

  it("spells the note above correctly", () => {
    const c = parsePitch("C4");
    expect(pitchName(above(c, "m3")!)).toBe("Eb4");
    expect(pitchName(above(c, "A4")!)).toBe("F#4");
    expect(pitchName(above(c, "d5")!)).toBe("Gb4");
    expect(pitchName(above(c, "M10")!)).toBe("E5");
    expect(pitchName(above(parsePitch("B3"), "P5")!)).toBe("F#4");
    expect(semitonesOf("P3")).toBeNull();
    expect(semitonesOf("M5")).toBeNull();
  });
});

describe("drills", () => {
  const all = LESSONS.flatMap((l) => l.drills.map((d) => [`${l.id} ${d.title}`, d] as const));
  const specs = all.filter(
    ([, d]) => d.kind !== "spot" && d.kind !== "motion" && d.kind !== "frame" && d.kind !== "mode",
  );
  const motions = all.filter(([, d]) => d.kind === "motion");
  const spots = all.filter(([, d]) => d.kind === "spot");

  it.each(motions)("%s: each answer is the motion the theory layer computes", (_t, spec) => {
    for (const seed of [1, 2, 3, 42]) {
      const qs = makeQuestions(spec, seed);
      expect(qs.length).toBe(spec.questions);
      const kinds = new Set<string>();
      for (const q of qs) {
        const pair = q.pair;
        expect(pair).toBeDefined();
        if (!pair) continue;
        const m = motion(pair.upper[0], pair.lower[0], pair.upper[1], pair.lower[1]);
        expect(m).not.toBe("static");
        if (m === "static") continue;
        expect(q.answer).toBe(MOTION_WORDS[m]);
        expect(q.options).toContain(q.answer);
        for (let k = 0; k < 2; k++)
          expect(classify(interval(pair.upper[k] as never, pair.lower[k] as never))).not.toBe(
            "dissonant",
          );
        kinds.add(m);
      }
      expect(kinds.size).toBe(4);
    }
  });

  it.each(spots)("%s: every line has exactly one weak spot, smaller than the line", (_t, spec) => {
    expect(spec.lines?.length).toBeGreaterThan(0);
    for (const l of spec.lines ?? []) {
      const spot = weakSpot(l);
      expect(spot, l.notes).not.toBeNull();
      const n = l.notes.trim().split(/\s+/).length;
      expect(spot && spot.bars[1] - spot.bars[0] + 1, l.notes).toBeLessThan(n);
      expect(spot?.text.length, l.notes).toBeGreaterThan(10);
    }
  });

  it.each(spots)("%s: questions point at the rules' answer among other ranges", (_t, spec) => {
    for (const seed of [1, 5, 99]) {
      const qs = makeSpotQuestions(spec, seed);
      expect(qs.length).toBe(Math.min(spec.questions, spec.lines?.length ?? 0));
      for (const q of qs) {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it.each(specs)("%s: every pool name is a valid interval", (_t, spec) => {
    for (const n of spec.pool) expect(above(parsePitch("C4"), n), n).not.toBeNull();
  });

  it.each(specs)("%s: questions carry the theory layer's answer", (_t, spec) => {
    for (const seed of [1, 2, 3, 42, 2026]) {
      const qs = makeQuestions(spec, seed);
      expect(qs.length).toBe(spec.questions);
      for (const q of qs) {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options.length).toBeLessThanOrEqual(4);
        const iv = interval(q.lower, q.upper);
        expect(spec.pool).toContain(intervalName(iv));
        if (spec.kind === "name") expect(q.answer).toBe(longName(iv));
      }
    }
  });

  it("gives the same questions for the same seed", () => {
    const spec = LESSONS[1]!.drills[0]!;
    expect(makeQuestions(spec, 7)).toEqual(makeQuestions(spec, 7));
  });
});

describe("recommendations from progress", () => {
  it("places every rule either with a lesson that exists or among the untaught", () => {
    // first-species rules and the second- and third-species rules (CP2.*, CP3.*)
    const ids = [
      ...RULES.map((r) => r.id),
      ...Object.keys(EXPLANATIONS2),
      ...Object.keys(EXPLANATIONS3),
      ...Object.keys(EXPLANATIONS4),
      ...Object.keys(EXPLANATIONS5),
      ...Object.keys(EXPLANATIONS_LINK),
      ...Object.keys(EXPLANATIONS_TN),
      ...Object.keys(EXPLANATIONS_TN2),
      ...Object.keys(EXPLANATIONS_TN4),
      ...Object.keys(EXPLANATIONS_TND),
      ...Object.keys(EXPLANATIONS_TML),
      ...Object.keys(EXPLANATIONS_SU),
      ...Object.keys(EXPLANATIONS_TSQ),
      ...Object.keys(EXPLANATIONS_TV),
    ];
    for (const id of ids) {
      const mapped = id in RULE_LESSON;
      expect(mapped !== UNTAUGHT.includes(id), id).toBe(true);
    }
    for (const [id, lessonId] of Object.entries(RULE_LESSON)) {
      expect(ids, id).toContain(id);
      expect(findLesson(lessonId), id).toBeDefined();
    }
    for (const id of UNTAUGHT) expect(ids, id).toContain(id);
  });

  it("points a rule a lesson's examples show to that lesson", () => {
    for (const l of LESSONS)
      for (const s of l.sections)
        for (const b of s.body) {
          if (typeof b === "string") continue;
          for (const f of b.example.findings ?? []) {
            const at = RULE_LESSON[f];
            // a mapped rule shown in an example belongs to this lesson or an earlier one,
            // unless the caption sends the reader on to the lesson that teaches it
            if (at && Number(at) > Number(l.id))
              expect(b.example.caption, `${b.example.id} ${f}`).toContain(`Lesson ${at}`);
          }
        }
  });

  const history = (errors: [string, number][][]): Progress => ({
    started: errors.length,
    completed: [],
    rules: [],
    hints: 0,
    exercises: errors.map((e, k) => ({
      key: `x${k}`,
      title: `Exercise ${k}`,
      species: 1,
      attempts: 1,
      completions: 0,
      done: false,
      errors: e.map(([ruleId, count]) => ({ ruleId, count })),
      hints: 0,
      submissions: 0,
      correctSubmissions: 0,
      lastActive: "",
    })),
  });

  it("suggests the lessons for the most frequent errors, summed across exercises", () => {
    const recs = recommend(
      history([
        [
          ["CP1.PERFECT.SIMILAR", 3],
          ["MEL.LEAP.RECOVERY", 1],
          ["CP1.SPACING.WIDE", 9],
        ],
        [
          ["MEL.LEAP.RUN", 2],
          ["CP1.CAD.LEADING_TONE", 1],
          ["CP1.VERT.DISSONANCE", 1],
        ],
      ]),
    );
    expect(recs.map((r) => [r.lessonId, r.count])).toEqual([
      ["2.2", 3],
      ["4.3", 3],
      ["4.1", 1],
    ]);
    expect(recs[0]?.rules.map((r) => r.ruleId)).toEqual(["MEL.LEAP.RUN", "MEL.LEAP.RECOVERY"]);
  });

  it("suggests nothing without errors", () => {
    expect(recommend(history([[]]))).toEqual([]);
    expect(recommend(history([[["CP1.SPACING.WIDE", 4]]]))).toEqual([]);
  });
});
