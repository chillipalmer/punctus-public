import { describe, expect, it } from "vitest";
import { voicePans } from "./samples";
import { roomGains, roomImpulse } from "./synth";

describe("the strings' room and stereo places", () => {
  it("spread upper voices left and right, and keep a bass of three or more in the centre", () => {
    expect(voicePans(1)).toEqual([0]);
    expect(voicePans(2)).toEqual([-1, 1]);
    expect(voicePans(3)).toEqual([-1, 1, 0]);
    expect(voicePans(4)).toEqual([-1, 1, -0.5, 0]);
  });

  it("make a room that starts after the direct sound and has unit energy per channel", () => {
    const ir = roomImpulse(8000);
    expect(ir).toHaveLength(2);
    for (const ch of ir) {
      expect(ch).toHaveLength(Math.round(2.2 * 8000));
      expect(ch.slice(0, 96).every((v) => v === 0)).toBe(true);
      expect(ch.reduce((s, v) => s + v * v, 0)).toBeCloseTo(1, 4);
      // it decays: the last half second is far quieter than the first
      const energy = (a: Float32Array) => a.reduce((s, v) => s + v * v, 0);
      expect(energy(ch.slice(-4000))).toBeLessThan(energy(ch.slice(96, 4096)) / 100);
    }
    // the two channels differ (a wide room), and every visit hears the same one
    expect(ir[0]).not.toEqual(ir[1]);
    expect(roomImpulse(8000)[0]).toEqual(ir[0]);
  });

  it("keep the piano and tone dry", () => {
    expect(roomGains(0)).toEqual({ dry: 1, wet: 0 });
    expect(roomGains(0.25).wet).toBeCloseTo(0.3);
  });
});
