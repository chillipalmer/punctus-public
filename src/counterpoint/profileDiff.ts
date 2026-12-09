/**
 * How a profile differs from another, generated from the profile data so that the text in
 * Settings cannot drift from the rules (mvp-plan M8, "Choosing a profile").
 */
import { DEFAULT_PROFILE, PROFILES, resolveProfile, type RuleSetting } from "./profiles";

export type Difference =
  | { kind: "rule"; ruleId: string; from: string; to: string }
  | { kind: "param"; name: string; from: string; to: string };

/** "off", "error", or "warning (cantus: info)". */
function settingText(s: RuleSetting | undefined): string {
  if (!s?.enabled) return "off";
  const cases = Object.entries(s.cases ?? {})
    .map(([c, sev]) => `${c}: ${sev}`)
    .join(", ");
  return `${s.severity ?? "on"}${cases ? ` (${cases})` : ""}`;
}

const show = (x: unknown) =>
  Array.isArray(x) ? x.join(", ") : typeof x === "string" ? x : JSON.stringify(x);

export function profileDifferences(id: string, baseId = DEFAULT_PROFILE.id): Difference[] {
  const p = PROFILES[id];
  const b = PROFILES[baseId];
  if (!p || !b) return [];
  const a = resolveProfile({ id: b.id, version: b.version });
  const z = resolveProfile({ id: p.id, version: p.version });
  const out: Difference[] = [];
  for (const r of [...new Set([...Object.keys(a.rules), ...Object.keys(z.rules)])].sort()) {
    const from = settingText(a.rules[r]);
    const to = settingText(z.rules[r]);
    if (from !== to) out.push({ kind: "rule", ruleId: r, from, to });
  }
  const params = a.params as unknown as Record<string, unknown>;
  const next = z.params as unknown as Record<string, unknown>;
  for (const k of [...new Set([...Object.keys(params), ...Object.keys(next)])].sort()) {
    if (show(params[k]) !== show(next[k]))
      out.push({ kind: "param", name: k, from: show(params[k]), to: show(next[k]) });
  }
  return out;
}
