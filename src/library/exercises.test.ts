import { describe, expect, it } from "vitest";
import { checkInvariants } from "../model/invariants";
import { parsePitch } from "../music/pitch";
import { clefFor, STARTERS, starterScore } from "./exercises";

const ps = (s: string) => s.split(" ").map(parsePitch);

describe("starter exercises", () => {
  it("picks the clef with the fewest ledger lines", () => {
    expect(clefFor(ps("D4 F4 A4 G4"))).toBe("treble");
    expect(clefFor(ps("A3 C4 E4 F4"))).toBe("treble-8vb");
    expect(clefFor(ps("D3 F3 A2 C3"))).toBe("bass");
  });

  it("builds a valid score for every starter in both positions", () => {
    for (const s of STARTERS) {
      for (const pos of ["above", "below"] as const) {
        const score = starterScore(s, pos);
        expect(checkInvariants(score), `${s.id} ${pos}`).toEqual([]);
        const cpt = score.voices.find((v) => v.role === "counterpoint");
        expect(cpt?.events.every((e) => e.kind === "slot")).toBe(true);
        expect(score.voices[0]?.role).toBe(pos === "above" ? "counterpoint" : "cantus");
      }
    }
  });
});
