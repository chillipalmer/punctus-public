// Merges the JSON lines written by src/library/libraryAnswers.build.test.ts into
// fixtures/library-answers.json: for each key, the answer with the fewest warnings.
// Usage: node tools/answers/merge.mjs out1.jsonl [out2.jsonl ...]
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const FILE = "fixtures/library-answers.json";
const old = JSON.parse(readFileSync(FILE, "utf8"));
const answers = { ...old.answers };
const warn = (e) => e?.warnings ?? 0;
for (const path of process.argv.slice(2))
  for (const row of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
    const r = JSON.parse(row);
    if (r.none) continue;
    const entry = { line: r.line, ...(r.seed !== undefined ? { seed: r.seed } : {}) };
    if (r.warnings > 0) entry.warnings = r.warnings;
    if (!answers[r.key] || warn(entry) < warn(answers[r.key])) answers[r.key] = entry;
  }
const sorted = Object.fromEntries(Object.keys(answers).sort().map((k) => [k, answers[k]]));
writeFileSync(
  FILE,
  JSON.stringify(
    {
      description:
        "A clean answer (no error, no warning) for each library exercise under each profile that offers it, found by the solver (src/library/libraryAnswers.build.test.ts). Keys: profile id, then exercise id. Fifth species keeps the seed of its rhythm. An entry with warnings is the error-free answer with the fewest warnings where no clean one was found.",
      version: "1",
      answers: sorted,
    },
    null,
    1,
  ) + "\n",
);
process.stdout.write(
  `${Object.keys(sorted).length} answers, ${Object.values(sorted).filter((e) => warn(e) > 0).length} with warnings\n`,
);
