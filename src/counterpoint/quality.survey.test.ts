// The calibration survey of docs/quality-analysis.md §5. Slow: run with QUALITY_SURVEY=1.
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import { MODELS, modelScore } from "../library/models";
import { assessQuality, ASPECTS, type QualityReport } from "./quality";
import { counterpointLine, solve, withLine } from "./solver";
import { resolveProfile } from "./profiles";

const row = (id: string, r: QualityReport | null) =>
  r
    ? `${id.padEnd(22)} ${ASPECTS.map((a) => r.aspects[a].padEnd(6)).join(" ")} | ${r.observations
        .filter((o) => o.level !== "clear")
        .map((o) => `${o.id.replace("Q.", "")}=${o.level}(${o.value})`)
        .join(" ")}${r.rulesNoted.length ? " | rules: " + r.rulesNoted.join(",") : ""}`
    : `${id} null`;

it.skipIf(!process.env.QUALITY_SURVEY)(
  "surveys Fux and clean solver answers",
  { timeout: 600_000 },
  () => {
    const out: string[] = [];
    const base: string[] = [];
    const valid: string[] = [];
    for (const m of MODELS) {
      const s = modelScore(m);
      out.push(`${m.species} ` + row(m.id, assessQuality(s)));
      const blank = withLine(
        s,
        counterpointLine(s).map(() => null),
      );
      const profile = resolveProfile(s.profile);
      for (let seed = 1; seed <= 4; seed++) {
        const r = solve({
          score: blank,
          seed,
          avoid: ["error", "warning", "suggestion"],
          maxNodes: m.species === 3 ? 3000 : 6000,
          profile,
          flats: "corrective",
        });
        if (r.outcome !== "solved") continue;
        const sol = r.solutions[0];
        if (sol)
          base.push(`${m.species} ` + row(`${m.id}~s${seed}`, assessQuality(withLine(s, sol))));
        const v = solve({
          score: blank,
          seed: seed + 100,
          avoid: ["error"],
          maxNodes: 6000,
          profile,
          flats: "corrective",
        });
        const vs = v.outcome === "solved" ? v.solutions[0] : undefined;
        if (vs)
          valid.push(`${m.species} ` + row(`${m.id}~v${seed}`, assessQuality(withLine(s, vs))));
      }
    }
    writeFileSync("/tmp/qa/fux.txt", out.join("\n") + "\n");
    writeFileSync("/tmp/qa/base.txt", base.join("\n") + "\n");
    writeFileSync("/tmp/qa/valid.txt", valid.join("\n") + "\n");
  },
);
