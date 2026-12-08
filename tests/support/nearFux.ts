// Near misses of Fux's own figures (reliability pass, 2026-12-08): his counterpoints with a note
// or two moved, with notes not yet entered, and cut off part-way, as a student's work on the same
// exercise would be. The engine and the reference checker must agree on every one.
import { pitchName, stepBy, tryParsePitch } from "../../src/music/pitch";

export interface FuxFixture {
  id: string;
  final: string;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  profile?: string;
}

export interface NearCase {
  final: string;
  cf: string;
  cpt: string;
  cfPosition: "lower" | "upper";
  fragment: boolean;
  profile: string;
  params: Record<string, unknown>;
}

/** Small seeded PRNG (mulberry32), so a failure can be replayed. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Variants of each figure's counterpoint. Tokens are "x" (species 2-4) or "x/d" (species 5),
 * where x is a pitch, "r", "~" (the note before held over) or "_" (not entered). A held note
 * whose note before is emptied is struck instead, as the editor leaves it when a tied note is
 * cleared.
 */
export function nearFux(figures: readonly FuxFixture[], seed: number, perFigure = 12): NearCase[] {
  const next = rng(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  const out: NearCase[] = [];
  for (const f of figures) {
    const bars = f.cpt.split("|").map((b) => b.trim().split(/\s+/));
    const flat = bars.flatMap((b, i) => b.map((t, j) => ({ i, j, t })));
    const split = (t: string) => {
      const [x = "", d] = t.split("/");
      return { x, d: d === undefined ? "" : `/${d}` };
    };
    // the pitch each "~" holds, so that emptying the note before can strike it instead
    let held = "";
    const sounding = flat.map(({ t }) => {
      const { x } = split(t);
      if (x !== "~") held = tryParsePitch(x) ? x : "";
      return x === "~" ? held : x;
    });
    const notes = flat.map((_, k) => k).filter((k) => tryParsePitch(split(flat[k]!.t).x));
    for (let v = 0; v < perFigure; v++) {
      const toks = flat.map((e) => e.t);
      const kind = v % 3;
      const blank = (k: number) => {
        toks[k] = `_${split(toks[k]!).d}`;
        // a note held from the one emptied is now struck
        for (let m = k + 1; m < toks.length && split(toks[m]!).x === "~"; m++)
          toks[m] = `${sounding[m]}${split(toks[m]!).d}`;
      };
      if (kind === 0) {
        // one or two notes moved by a step, a third or a fourth
        for (let c = int(1, 2); c > 0; c--) {
          const k = notes[int(0, notes.length - 1)]!;
          const { x, d } = split(toks[k]!);
          const p = tryParsePitch(x);
          if (p) toks[k] = `${pitchName(stepBy(p, [-3, -2, -1, 1, 2, 3][int(0, 5)]!))}${d}`;
        }
      } else if (kind === 1) {
        // a few notes not yet entered
        for (let c = int(1, 4); c > 0; c--) blank(notes[int(0, notes.length - 1)]!);
      } else {
        // entered from the start, cut off part-way
        const from = int(1, toks.length - 1);
        for (let k = from; k < toks.length; k++)
          if (split(toks[k]!).x !== "r") toks[k] = `_${split(toks[k]!).d}`;
      }
      let k = 0;
      const cpt = bars.map((b) => b.map(() => toks[k++]).join(" ")).join(" | ");
      out.push({
        final: f.final,
        cf: f.cf,
        cpt,
        cfPosition: f.cfPosition,
        fragment: false,
        profile: f.profile ?? "strict-fux-2v",
        params: {},
      });
    }
  }
  return out;
}
