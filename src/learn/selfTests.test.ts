import { describe, expect, it } from "vitest";
import { LESSONS } from "./content";
import { SELF_TESTS, makeQuizQuestions } from "./selfTests";

const at = (id: string) => LESSONS.findIndex((l) => l.id === id);

describe("self-tests (docs/self-tests.md)", () => {
  it("each self-test is the quiz of its lesson", () => {
    for (const t of SELF_TESTS) {
      const lesson = LESSONS.find((l) => l.id === t.lesson);
      expect(lesson, t.id).toBeDefined();
      expect(lesson?.drills.some((d) => d.kind === "quiz" && d.quiz === t.id)).toBe(true);
    }
  });

  it("asks only what earlier lessons teach (Course B order)", () => {
    for (const t of SELF_TESTS)
      for (const q of t.questions)
        for (const l of q.taught) {
          expect(at(l), `${q.id} ${l}`).toBeGreaterThanOrEqual(0);
          expect(at(l), `${q.id} taught in ${l}`).toBeLessThan(at(t.lesson));
        }
  });

  it("asks every question once, with its options shuffled and the right one accepted", () => {
    for (const t of SELF_TESTS) {
      const spec = {
        kind: "quiz" as const,
        pool: [],
        presentation: "melodic" as const,
        sense: "score" as const,
        questions: 0,
        title: "",
        quiz: t.id,
      };
      const qs = makeQuizQuestions(spec, 12345);
      expect(qs.map((q) => q.prompt)).toEqual(t.questions.map((q) => q.prompt));
      qs.forEach((q, i) => {
        const src = t.questions[i];
        expect([...q.options].sort()).toEqual([...(src?.options ?? [])].sort());
        expect(q.accepted).toEqual([src?.options[src.answer]]);
        for (const o of q.options)
          if (!q.accepted.includes(o)) expect(q.why[o]).toContain("the answer is");
      });
    }
  });

  it("the right answer is not always in the same place", () => {
    const spec = (quiz: string) => ({
      kind: "quiz" as const,
      pool: [],
      presentation: "melodic" as const,
      sense: "score" as const,
      questions: 0,
      title: "",
      quiz,
    });
    for (const seed of [1, 7, 99, 2024]) {
      const places = SELF_TESTS.flatMap((t) =>
        makeQuizQuestions(spec(t.id), seed).map((q) => q.options.indexOf(q.accepted[0] as string)),
      );
      expect(new Set(places).size, `seed ${seed}`).toBeGreaterThanOrEqual(3);
      expect(places.filter((p) => p === 0).length, `seed ${seed}`).toBeLessThan(places.length / 2);
    }
  });
});
