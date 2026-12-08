import { describe, expect, it } from "vitest";
import { LESSONS } from "./content";
import { glossOf, isReference, movesToMargin, parseParagraph } from "./margin";

describe("margin notes", () => {
  it("moves references, and only references, to the margin", () => {
    for (const r of [
      "Fux/Mann p.41",
      "p.42",
      "S&S pp.84–85; Cherubini p.18",
      "Fux/Mann p.43, Fig.26",
      "Fux 1725 p.42; Mann pp.30, 32",
      "Mann n.9 p.35",
      "S&S pp.7–8; Gauldin 16c p.19",
      "Fux/Mann p.53, Mann's note 5; S&S p.56; Cherubini p.16",
    ])
      expect(isReference(r), r).toBe(true);
    for (const r of [
      "Jeppesen p.124 notes this",
      "the first or third; Jeppesen p.120",
      "Unit 9",
      "1, 2",
      "upper against lower",
    ])
      expect(isReference(r), r).toBe(false);
    expect(movesToMargin("p.42")).toBe(false);
    expect(movesToMargin("Fux/Mann p.41")).toBe(true);
  });

  it("keeps the text the same when read inline", () => {
    const text =
      "In **second species** the counterpoint has two half notes (Fux/Mann p.41). Jeppesen allows it (p.114), which (Jeppesen p.124 notes this) is rare.";
    const runs = parseParagraph(text);
    const inline = runs
      .map((r) =>
        r.kind === "term" ? `**${r.text}**` : r.kind === "ref" ? `${r.lead}(${r.text})` : r.text,
      )
      .join("");
    expect(inline).toBe(text);
    // a bare page stays in the text: its source is the one the sentence names
    expect(runs.flatMap((r) => (r.kind === "ref" ? [[r.text, r.margin]] : []))).toEqual([
      ["Fux/Mann p.41", true],
      ["p.114", false],
    ]);
    expect(glossOf(runs)).toEqual(["second species"]);
  });

  it("reads every lesson paragraph back unchanged", () => {
    let refs = 0;
    for (const l of LESSONS)
      for (const s of l.sections)
        for (const b of s.body) {
          if (typeof b !== "string") continue;
          const runs = parseParagraph(b);
          refs += runs.filter((r) => r.kind === "ref" && r.margin).length;
          expect(
            runs
              .map((r) =>
                r.kind === "term"
                  ? `**${r.text}**`
                  : r.kind === "ref"
                    ? `${r.lead}(${r.text})`
                    : r.text,
              )
              .join(""),
          ).toBe(b);
        }
    expect(refs).toBeGreaterThan(80);
  });
});
