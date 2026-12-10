import { describe, expect, it } from "vitest";
import { resolveProfile } from "../profiles";
import { params3 } from "../third/params";

describe("rule-set overrides reach species 2-5", () => {
  it("carries species changes through resolveProfile", () => {
    const p = resolveProfile({
      id: "strict-fux-2v",
      version: "1.0.0",
      overrides: { species: { "3": { cambiata_up: "off" } } },
    });
    expect(p.species["3"]).toEqual({ cambiata_up: "off" });
    expect(params3(p.id, p.species["3"]).cambiata_up).toBe("off");
    expect(params3(p.id).cambiata_up).toBe("error");
  });

  it("leaves a plain profile without species changes", () => {
    expect(resolveProfile({ id: "salzer-schachter", version: "0.2.0" }).species).toEqual({});
  });
});
