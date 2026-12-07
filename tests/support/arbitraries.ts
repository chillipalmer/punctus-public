// fast-check generators shared by the property tests (testing-strategy.md).
import fc from "fast-check";
import { pitch, STEPS, type Alter, type Pitch } from "../../src/music/pitch";

export const arbAlter = fc.constantFrom<Alter>(-2, -1, 0, 1, 2);

export const arbPitch: fc.Arbitrary<Pitch> = fc
  .tuple(fc.constantFrom(...STEPS), arbAlter, fc.integer({ min: 0, max: 8 }))
  .map(([s, a, o]) => pitch(s, a, o));

/** Pitches in the vocal compass with at most one accidental, as exercises use. */
export const arbVocalPitch: fc.Arbitrary<Pitch> = fc
  .tuple(
    fc.constantFrom(...STEPS),
    fc.constantFrom<Alter>(-1, 0, 1),
    fc.integer({ min: 2, max: 5 }),
  )
  .map(([s, a, o]) => pitch(s, a, o));
