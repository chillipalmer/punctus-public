// Musical-quality analysis (docs/quality-analysis.md): separate from the rules, calibrated on Fux.
import { describe, expect, it } from "vitest";
import { MODELS, modelScore } from "../library/models";
import { analyse } from "./analysis";
import { resolveProfile } from "./profiles";
import { ASPECTS, assessQuality, QUALITY_VERSION } from "./quality";
import { parsePitch } from "../music/pitch";
import { counterpointLine, withLine } from "./solver";

const reports = MODELS.map((m) => ({ m, r: assessQuality(modelScore(m)) }));

describe("musical-quality analysis", () => {
  it("reads every one of Fux's figures", () => {
    for (const { m, r } of reports) {
      expect(r, m.id).not.toBeNull();
      expect(r?.version).toBe(`${QUALITY_VERSION}/1.2.0`);
    }
  });

  it("finds Fux's own figures mostly reading well (§5)", () => {
    const levels = reports.flatMap(({ r }) => ASPECTS.map((a) => r?.aspects[a]));
    const clear = levels.filter((l) => l === "clear" || l === "none").length;
    expect(clear / levels.length).toBeGreaterThanOrEqual(0.85);
    // at most one "worth a look" among all 45 figures, and never two in one figure
    const looks = reports.map(({ r }) => ASPECTS.filter((a) => r?.aspects[a] === "look").length);
    expect(looks.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(1);
    expect(Math.max(...looks)).toBeLessThanOrEqual(1);
  });

  it("never touches the rule findings", () => {
    const s = modelScore(MODELS[0] as (typeof MODELS)[number]);
    const before = JSON.stringify(analyse(s));
    assessQuality(s);
    expect(JSON.stringify(analyse(s))).toBe(before);
  });

  it("waits for a finished line", () => {
    const s = modelScore(MODELS[0] as (typeof MODELS)[number]);
    const line = counterpointLine(s);
    expect(
      assessQuality(
        withLine(
          s,
          line.map((p, i) => (i === 3 ? null : p)),
        ),
      ),
    ).toBeNull();
  });

  it("points out a climax at the very end and an early cadence", () => {
    // Fux's D cantus (Fig.5) with a constructed line, not Fux's: it cadences on D in bar 4 (both
    // voices by step, contrary, into the octave) and climbs to its high point in bar 10
    const s = modelScore(MODELS[0] as (typeof MODELS)[number]);
    const line = "A4 A4 C5 D5 B4 C5 C5 B4 A4 E5 D5".split(" ").map(parsePitch);
    const r = assessQuality(withLine(s, line));
    const level = (id: string) => r?.observations.find((o) => o.id === id);
    expect(level("Q.CLIMAX.PLACE")).toMatchObject({ level: "look", bars: [10] });
    expect(level("Q.CADENCE.EARLY")).toMatchObject({ level: "mixed", bars: [4] });
    expect(r?.aspects.climax).toBe("look");
  });

  it("takes its measures from the profile, without moving the rule version", () => {
    const strict = resolveProfile({ id: "strict-fux-2v", version: "1.0.0" });
    const ren = resolveProfile({ id: "renaissance-vocal", version: "0.1.0" });
    expect(strict.quality.measures["Q.CONTOUR.REPEAT"]).toEqual([1]);
    // Jeppesen (p.114) also asks it of second species (Q68)
    expect(ren.quality.measures["Q.CONTOUR.REPEAT"]).toEqual([1, 2]);
    expect(ren.quality.measures["Q.CLIMAX.PLACE"]).toEqual([1, 2, 3, 4, 5]);
    expect(strict.version).toBe("1.0.0");
    const m = MODELS.find((x) => x.species === 2) as (typeof MODELS)[number];
    const s = modelScore(m);
    const ids = (p: typeof strict) => assessQuality(s, p)?.observations.map((o) => o.id) ?? [];
    expect(ids(strict)).not.toContain("Q.CONTOUR.REPEAT");
    expect(ids(ren)).toContain("Q.CONTOUR.REPEAT");
  });

  it("hears a large leap that never turns back into its gap", () => {
    // Fux's D cantus with a constructed line: the leap A4-E5 in bar 5 climbs on and never returns
    // inside A4-E5 within the next three notes. Fux's own figures in species 2, 4 and 5 all pass.
    const s = modelScore(MODELS[0] as (typeof MODELS)[number]);
    const p = resolveProfile(s.profile);
    const every = { ...p, quality: { ...p.quality, measures: { "Q.CONTOUR.GAPFILL": [1] } } };
    const gap = (line: string) =>
      assessQuality(withLine(s, line.split(" ").map(parsePitch)), every)?.observations.find(
        (o) => o.id === "Q.CONTOUR.GAPFILL",
      );
    expect(gap("A4 A4 G4 A4 E5 F5 G5 F5 E5 C#5 D5")).toMatchObject({ level: "mixed", bars: [5] });
    expect(gap("A4 A4 G4 A4 E5 F5 E5 D5 B4 C#5 D5")).toMatchObject({ level: "clear", value: 0 });
    for (const { m, r } of reports)
      if ([2, 4, 5].includes(m.species))
        expect(r?.observations.find((o) => o.id === "Q.CONTOUR.GAPFILL")?.level, m.id).toBe(
          "clear",
        );
  });
});
