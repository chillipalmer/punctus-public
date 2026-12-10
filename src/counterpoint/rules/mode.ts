/** Mode membership (rulebook T.MODE and §3.6). */
import type { RawFinding, Rule } from "../types";
import { midi } from "../../music/pitch";
import { bars, CADENTIAL_RAISE, name } from "./util";

/** key_raised_degrees (Prout §§186, 219-220): the raised sixth or seventh above the tonic. Mirrors
 * key_raised() in tools/fs_reference.py. */
export function keyRaised(p: { alter: number }, pc: number, tonicPc: number): boolean {
  const d = (((pc - tonicPc) % 12) + 12) % 12;
  return p.alter === 1 && (d === 9 || d === 11);
}

/** Sorts each altered note into allowed, ficta (warning) or chromatic (error). */
function alterations(
  ctx: Parameters<Rule["evaluate"]>[0],
  params: Parameters<Rule["evaluate"]>[1],
  want: "ficta" | "chromatic",
): RawFinding[] {
  const tonicPc = (ctx.ltPc + 1) % 12;
  const out: RawFinding[] = [];
  for (const [i, p] of ctx.notes) {
    if (p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue; // B-flat: Fux Fig.14 (p.36); flats "nonessential" (p.54)
    const cadential = CADENTIAL_RAISE[ctx.final] === p.step && p.alter === 1;
    if (cadential && i === ctx.n - 2 && !ctx.fragment) continue; // raised 7th in the penultimate bar (Mann n.2 p.28)
    if (params.key_raised_degrees && keyRaised(p, midi(p) % 12, tonicPc)) continue; // a scale note of the key
    const ficta = p.alter === 1 && "CFG".includes(p.step);
    if ((want === "ficta") === ficta) out.push(bars(i + 1, i + 1, name(p)));
  }
  return out;
}

const modeRule = (id: string, want: "ficta" | "chromatic"): Rule => ({
  id,
  version: "1.0.0",
  window: "local-vertical",
  voices: "counterpoint",
  scope: ["counterpoint"],
  origin: "style",
  evaluate: (ctx, params) => alterations(ctx, params, want),
});

export const modeRules: Rule[] = [
  modeRule("CP1.MODE.FICTA_NONCADENTIAL", "ficta"),
  modeRule("CP1.MODE.CHROMATIC", "chromatic"),
];
