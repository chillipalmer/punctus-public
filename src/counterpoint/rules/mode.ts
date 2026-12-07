/** Mode membership (rulebook T.MODE and §3.6). */
import type { RawFinding, Rule } from "../types";
import { bars, CADENTIAL_RAISE, name } from "./util";

/** Sorts each altered note into allowed, ficta (warning) or chromatic (error). */
function alterations(
  ctx: Parameters<Rule["evaluate"]>[0],
  want: "ficta" | "chromatic",
): RawFinding[] {
  const out: RawFinding[] = [];
  for (const [i, p] of ctx.notes) {
    if (p.alter === 0) continue;
    if (p.step === "B" && p.alter === -1) continue; // B-flat: Fux Fig.14 (p.36); flats "nonessential" (p.54)
    const cadential = CADENTIAL_RAISE[ctx.final] === p.step && p.alter === 1;
    if (cadential && i === ctx.n - 2 && !ctx.fragment) continue; // raised 7th in the penultimate bar (Mann n.2 p.28)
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
  evaluate: (ctx) => alterations(ctx, want),
});

export const modeRules: Rule[] = [
  modeRule("CP1.MODE.FICTA_NONCADENTIAL", "ficta"),
  modeRule("CP1.MODE.CHROMATIC", "chromatic"),
];
