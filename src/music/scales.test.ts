import { describe, expect, it } from "vitest";
import type { TonalFrame } from "../model/types";
import { parsePitch } from "./pitch";
import { degree, finalOf, inSignature, keySignature, signatureFifths } from "./scales";

const mode = (final: "C" | "D" | "E" | "F" | "G" | "A", transposition: 0 | -1 = 0): TonalFrame => ({
  kind: "mode",
  final,
  transposition,
});
const key = (
  tonic: "C" | "D" | "E" | "F" | "G" | "A" | "B",
  tonicAlter: -1 | 0 | 1,
  quality: "major" | "minor",
): TonalFrame => ({
  kind: "key",
  tonic,
  tonicAlter,
  quality,
});

describe("scales and signatures", () => {
  it("gives untransposed modes no signature and transposed modes one flat", () => {
    expect(signatureFifths(mode("D"))).toBe(0);
    expect(keySignature(mode("D", -1)).B).toBe(-1);
    expect(Object.values(keySignature(mode("D", -1))).filter((a) => a !== 0)).toHaveLength(1);
  });

  it("moves the final up a fourth in a one-flat transposition", () => {
    expect(finalOf(mode("D", -1))).toEqual({ step: "G", alter: 0 });
    expect(finalOf(mode("F", -1))).toEqual({ step: "B", alter: -1 });
    expect(finalOf(mode("E"))).toEqual({ step: "E", alter: 0 });
  });

  it("derives key signatures for major and minor keys", () => {
    expect(signatureFifths(key("C", 0, "major"))).toBe(0);
    expect(signatureFifths(key("A", 0, "minor"))).toBe(0);
    expect(signatureFifths(key("D", 0, "major"))).toBe(2);
    expect(signatureFifths(key("E", -1, "major"))).toBe(-3);
    expect(signatureFifths(key("F", 1, "minor"))).toBe(3);
    expect(signatureFifths(key("C", 1, "major"))).toBe(7);
    expect(keySignature(key("B", -1, "major"))).toMatchObject({ B: -1, E: -1, A: 0 });
    expect(() => keySignature(key("B", 1, "major"))).toThrow(RangeError);
  });

  it("numbers degrees by letter from the final", () => {
    expect(degree(parsePitch("C#4"), mode("D"))).toBe(7);
    expect(degree(parsePitch("D3"), mode("D"))).toBe(1);
    expect(degree(parsePitch("F4"), mode("D", -1))).toBe(7);
    expect(degree(parsePitch("C4"), { kind: "none" })).toBeNull();
  });

  it("tells diatonic pitches from altered ones", () => {
    expect(inSignature(parsePitch("B3"), mode("D"))).toBe(true);
    expect(inSignature(parsePitch("Bb3"), mode("D"))).toBe(false);
    expect(inSignature(parsePitch("Bb3"), mode("D", -1))).toBe(true);
  });
});
