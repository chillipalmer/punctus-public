import { describe, expect, it } from "vitest";
import { cantusFixtures, engine, engineCantus, firstSpecies } from "../../tests/support/oracle";

const key = (e: { rule: string; severity: string; bar: number }) =>
  `${e.rule}|${e.severity}|${e.bar}`;

describe("first-species fixtures (fixtures/first-species.json)", () => {
  it.each(firstSpecies.map((f) => [f.id, f] as const))("%s", (_id, f) => {
    const got = engine(f);
    const starts = got.result.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`).sort();
    expect(starts).toEqual(f.expect.map(key).sort());
    for (const r of f.deferred ?? []) expect(got.deferred).toContain(r);
  });
});

describe("cantus fixtures (fixtures/cantus.json)", () => {
  it.each(cantusFixtures.map((f) => [f.id, f] as const))("%s", (_id, f) => {
    const got = engineCantus(f);
    const starts = got.result.findings.map((x) => `${x.ruleId}|${x.severity}|${x.bars[0]}`).sort();
    expect(starts).toEqual(f.expect.map(key).sort());
    for (const r of f.deferred ?? []) expect(got.deferred).toContain(r);
  });
});
