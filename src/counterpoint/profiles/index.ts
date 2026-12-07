/**
 * Profiles are data (data model §3). The effective profile is base ⊕ overrides, where the
 * base may itself be a delta on another profile (`basedOn`).
 */
import type { ProfileRef } from "../../model/types";
import type { Params } from "../params";
import type { Severity } from "../types";
import fuxLiteral from "./fux-literal.json";
import kennan from "./kennan-tonal-1to1.json";
import renaissance from "./renaissance-vocal.json";
import strict from "./strict-fux-2v.json";

export interface RuleSetting {
  enabled: boolean;
  severity?: Severity;
  cases?: Record<string, Severity>;
}

export interface Profile {
  id: string;
  version: string;
  status: "active" | "draft";
  basedOn?: { id: string; version: string };
  label: string;
  description: string;
  sources: string[];
  appliesTo: { voices: number[]; species: (number | string)[]; frames: string[] };
  params: Partial<Params>;
  rules: Record<string, Partial<RuleSetting>>;
}

export interface ProfileOverrides {
  params?: Partial<Params>;
  rules?: Record<string, Partial<RuleSetting>>;
}

/** A profile with every parameter and rule setting filled in. */
export interface ResolvedProfile {
  id: string;
  version: string;
  params: Params;
  rules: Record<string, RuleSetting>;
}

export const PROFILES: Readonly<Record<string, Profile>> = Object.fromEntries(
  ([strict, fuxLiteral, kennan, renaissance] as Profile[]).map((p) => [p.id, p]),
);

export const DEFAULT_PROFILE: ProfileRef = { id: "strict-fux-2v", version: strict.version };

function merge(base: Omit<ResolvedProfile, "id" | "version">, delta: ProfileOverrides) {
  const rules: Record<string, RuleSetting> = { ...base.rules };
  for (const [id, s] of Object.entries(delta.rules ?? {})) {
    const old = rules[id] ?? { enabled: false };
    const merged: RuleSetting = { ...old, ...s } as RuleSetting;
    if (s.cases) merged.cases = { ...old.cases, ...s.cases };
    rules[id] = merged;
  }
  return { params: { ...base.params, ...delta.params } as Params, rules };
}

/** Resolves a profile reference, following `basedOn` and applying the score's overrides. */
export function resolveProfile(
  ref: ProfileRef,
  profiles: Readonly<Record<string, Profile>> = PROFILES,
): ResolvedProfile {
  const chain: Profile[] = [];
  let cur: Profile | undefined = profiles[ref.id];
  if (!cur) throw new Error(`Unknown profile ${ref.id}`);
  while (cur) {
    if (chain.includes(cur)) throw new Error(`Profile ${cur.id} is based on itself`);
    chain.unshift(cur);
    cur = cur.basedOn ? profiles[cur.basedOn.id] : undefined;
  }
  let acc = { params: {} as Params, rules: {} as Record<string, RuleSetting> };
  for (const p of chain) acc = merge(acc, p);
  if (ref.overrides) acc = merge(acc, ref.overrides as ProfileOverrides);
  const top = chain[chain.length - 1] as Profile;
  return { id: top.id, version: top.version, ...acc };
}
