// Where a note sits in its bar: the words hints and the "leads nowhere" warning use.
import { describe, expect, it } from "vitest";
import { rat } from "../music/rational";
import { placeOf } from "./place";

const at = (eighth: number, len: number) =>
  placeOf({ onset: rat(16 + eighth, 8), duration: rat(len, 8) });

describe("placeOf", () => {
  it("names halves, quarters and eighths", () => {
    expect(at(0, 8)).toEqual({ bar: 2 });
    expect(at(0, 4)).toEqual({ bar: 2, half: "first" });
    expect(at(4, 4)).toEqual({ bar: 2, half: "second" });
    expect(at(6, 2)).toEqual({ bar: 2, quarter: "fourth" });
    expect(at(3, 1)).toEqual({ bar: 2, quarter: "second", eighth: "second" });
  });

  it("never calls a half on the second quarter the second half (reliability pass)", () => {
    // fifth species lets the student write one, which CP5.RHYTHM.PLACE then marks
    expect(at(2, 4)).toEqual({ bar: 2, quarter: "second" });
    expect(at(2, 6)).toEqual({ bar: 2, quarter: "second" });
    expect(at(0, 6)).toEqual({ bar: 2 });
  });
});
