/**
 * Explanations of the task-variety checks (docs/rulebook-tonal-task-variety.md): keeping a 1:1
 * frame while elaborating it (Kennan p.46), and implying an altered harmony at a marked beat
 * (Workbook p.15).
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const WB = "Kennan, Counterpoint Workbook";
const S = (cite: string): Source => ({ cite, claim: "S" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const at = (v: View) => `Beat ${v.bars[1]}`;

export const EXPLANATIONS_TV: Record<string, Explanation> = {
  "TV.ELABORATE.FRAME": {
    title: "The 1:1 frame is lost",
    message: (v) => `${at(v)}: ${v.detail}`,
    why: "Writing 2:1 (or 3:1, 4:1) from a 1:1 version keeps the 1:1 notes and adds notes between the beats: passing tones, leaps to chord tones, sometimes an accented passing tone before the 1:1 note.",
    sources: [
      S(`${K} pp.46-48`),
      S(`${K} p.64`),
      I("the 1:1 note may come after an accented non-harmonic tone, as the beat's basis (Q270)"),
    ],
  },
  "TV.MARKED.ALTERED": {
    title: "Imply an altered harmony here",
    message: (v) =>
      `${at(v)} is marked *, but your line makes it ${v.detail.replace(/^read as /, "")}, a chord of the key. Choose a note that implies an altered chord here, usually a secondary dominant of the next chord: often a raised note as its third, or a lowered one as its seventh.`,
    why: "At points marked *, imply an altered harmony, in most cases a secondary dominant (dominant embellishing chord).",
    sources: [
      S(`${WB} p.15`),
      S(`${K} pp.52-57`),
      I("any applied chord or the Neapolitan answers the mark (Q273)"),
    ],
  },
};
