/**
 * Kennan's end-of-chapter self-tests (pp.34, 78, 162-163) as marked multiple choice
 * (docs/self-tests.md; owner decision 2026-12-13). The questions and wording are Punctus's own,
 * on Kennan's topics; tools/st_reference.py checks the bank. Every question is asked once, in
 * the order of the chapters (Q280); the seed shuffles only the options.
 */
import bank from "../../fixtures/self-tests.json";
import { seeded } from "../counterpoint/solver";
import type { DrillSpec } from "./content";

export interface SelfTestQuestion {
  id: string;
  kennanItem: number;
  pages: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  taught: string[];
  rules: string[];
}

export interface SelfTest {
  id: string;
  title: string;
  kennanPage: string;
  chapters: number[];
  lesson: string;
  coverage: string;
  questions: SelfTestQuestion[];
}

export const SELF_TESTS: SelfTest[] = bank.tests;

export function selfTest(id: string): SelfTest {
  const t = SELF_TESTS.find((s) => s.id === id);
  if (!t) throw new RangeError(`No self-test ${id}`);
  return t;
}

/** A question as the choice card asks it: no score, its own prompt. */
export interface QuizQuestion {
  source: string;
  prompt: string;
  options: string[];
  accepted: string[];
  explanation: string;
  why: Record<string, string>;
}

export function makeQuizQuestions(spec: DrillSpec, seed: number): QuizQuestion[] {
  if (!spec.quiz) throw new RangeError("A quiz drill names its self-test");
  const rand = seeded(seed);
  return selfTest(spec.quiz).questions.map((q) => {
    const options = [...q.options];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [options[i], options[j]] = [options[j] as string, options[i] as string];
    }
    const right = q.options[q.answer] as string;
    return {
      source: `Kennan ${q.pages}`,
      prompt: q.prompt,
      options,
      accepted: [right],
      explanation: q.explanation,
      why: Object.fromEntries(
        q.options.filter((o) => o !== right).map((o) => [o, `the answer is “${right}”.`]),
      ),
    };
  });
}
