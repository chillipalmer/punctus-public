/**
 * The student's rule selector (rule-profile-comparison.md §11): the settings where the books
 * disagree, read from the profiles themselves, and a student's changes to them compiled into
 * the overrides a score's profile carries.
 *
 * A setting is "where the books disagree" when the species profiles (the modal ones and Prout) do
 * not all give it the same value in a species. That list is computed, never written by hand, so a new profile or a changed
 * setting shows up here by itself; settings/meta.ts only says what each one is called and where
 * it comes from.
 *
 * First species keeps its settings in the profile JSON (rules and Params); species 2-5 keep theirs
 * in their own tables (second/params.ts and on), where a first-species rule's severity is a plain
 * parameter (params.ts SEVERITY_OPTIONS). A setting that means the same in every species, and
 * that every profile sets the same way in each, is one shared setting: a change to it changes it
 * in every species at once.
 *
 * The tonal profiles (Kennan's and Bach practice, which is based on it) are a family of their
 * own, compared only with each other: one page for the rules every tonal stage reads from the
 * profile ("t", rules, their cases and parameters) and one for the three-voice table ("t3").
 * Their list is computed the same way, plus a few of Kennan's own named options
 * (TONAL_META's `always`) that both profiles happen to set alike.
 */
import { SEVERITY_OPTIONS, type Params } from "../params";
import {
  PROFILES,
  resolveProfile,
  type ProfileOverrides,
  type ResolvedProfile,
  type RuleSetting,
  type SpeciesKey,
} from "../profiles";
import { DEFAULT_PARAMS2, PROFILES2, params2 } from "../second/params";
import { DEFAULT_PARAMS3, PROFILES3, params3 } from "../third/params";
import { DEFAULT_PARAMS4, PROFILES4, params4 } from "../fourth/params";
import { DEFAULT_PARAMS5, PROFILES5, params5 } from "../fifth/params";
import { BACH_RELAX, FUX_RELAX, judgesThree, params3v, PROFILES_3V } from "../three/params";
import { judgesFour, params4v } from "../four/params";
import {
  FIFTH_DISSONANT_NEIGHBOUR,
  FOUR_META,
  GROUP_ORDER,
  PARAM_META,
  THREE_META,
  TONAL_META,
  type Group,
  type Options,
} from "./meta";

export { GROUP_ORDER, PARAM_META, type Group } from "./meta";

export type Scope = "1" | SpeciesKey | "3v" | "4v" | "t" | "t3";
/** The modal family's pages. */
export const SCOPES: readonly Scope[] = ["1", "2", "3", "4", "5", "3v", "4v"];
/** The tonal family's pages. */
export const TONAL_SCOPES: readonly Scope[] = ["t", "t3"];
export const SCOPE_LABEL: Record<Scope, string> = {
  "1": "First",
  "2": "Second and 3:1",
  "3": "Third",
  "4": "Fourth",
  "5": "Fifth",
  "3v": "Three voices",
  "4v": "Four voices",
  t: "Every stage",
  t3: "Three voices",
};

/** The pages a profile's family has: the species for the modal family, two for the tonal one. */
export function scopesOf(profileId: string): readonly Scope[] {
  if (familyOf(profileId).length === 0) return [];
  return isTonal(profileId) ? TONAL_SCOPES : SCOPES;
}

/** Where a setting lives in one species: a first-species rule or parameter, or a table entry. */
export interface Target {
  scope: Scope;
  /**
   * "rule": profile.rules[key] (first species, or any tonal stage); "case": one case of that
   * rule, `kase`, (tonal); "param": profile.params[key] or the table's key.
   */
  kind: "rule" | "case" | "param";
  key: string;
  kase?: string;
}

export type Control =
  | { kind: "severity" }
  | { kind: "choice"; options: Options }
  | { kind: "set"; options: Options }
  | { kind: "number"; unit: string; min: number; max: number; step: number };

export interface Setting {
  /** "all:<name>" for a shared setting, "<species>:<name>" otherwise. Stored in Settings. */
  id: string;
  /** The parameter name (settings/meta.ts). */
  name: string;
  title: string;
  what: string;
  group: Group;
  basis: string;
  /** The rule whose findings it changes. */
  rule?: string;
  control: Control;
  /** Shared: one value in every species it lives in. */
  shared: boolean;
  targets: readonly Target[];
}

/** A setting's value: "off" or a severity for a rule, else the parameter's own value. */
export type Value = string | number | boolean | readonly string[] | readonly number[];

/** A first-species rule that is a parameter in species 2-5, by parameter name. */
const RULE_OF: Readonly<Record<string, string>> = SEVERITY_OPTIONS;
const PARAM_OF: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SEVERITY_OPTIONS).map(([p, r]) => [r, p]),
);

const TABLES: Record<SpeciesKey, [Record<string, unknown>, Readonly<Record<string, unknown>>]> = {
  "2": [DEFAULT_PARAMS2 as unknown as Record<string, unknown>, PROFILES2],
  "3": [DEFAULT_PARAMS3 as unknown as Record<string, unknown>, PROFILES3],
  "4": [DEFAULT_PARAMS4 as unknown as Record<string, unknown>, PROFILES4],
  "5": [DEFAULT_PARAMS5 as unknown as Record<string, unknown>, PROFILES5],
};

const PARAMS_OF: Record<SpeciesKey, (id: string, extra?: Record<string, unknown>) => unknown> = {
  "2": (id, x) => params2(id, x),
  "3": (id, x) => params3(id, x),
  "4": (id, x) => params4(id, x),
  "5": (id, x) => params5(id, x),
};

/**
 * A tonal stage's profile: Kennan's, or one based on it (Bach practice). The same test as
 * library/kennan.ts isTonalProfile, which this module cannot import.
 */
function isTonal(id: string): boolean {
  for (let p = PROFILES[id], hops = 0; p && hops < 8; hops++) {
    if (p.rules["TN.VERT.DISSONANT"] !== undefined) return true;
    p = p.basedOn ? (PROFILES[p.basedOn.id] as typeof p) : (undefined as unknown as typeof p);
  }
  return false;
}

/** The first profile of each family: where a setting's value type is read from. */
const TONAL_BASE = "kennan-tonal-1to1";

/**
 * The profiles whose settings are compared: the species profiles, modal and major/minor (Prout),
 * which share one set of engines; or the tonal profiles (Kennan and Bach practice), which share
 * theirs.
 */
export function familyOf(profileId: string): readonly string[] {
  if (PROFILES[profileId] && isTonal(profileId))
    return Object.values(PROFILES)
      .filter((q) => isTonal(q.id))
      .map((q) => q.id);
  if (!PROFILES[profileId] || !Object.hasOwn(PROFILES2, profileId)) return [];
  return Object.values(PROFILES)
    .filter((q) => Object.hasOwn(PROFILES2, q.id))
    .map((q) => q.id);
}

const resolvedCache = new Map<string, ResolvedProfile>();
function plain(id: string): ResolvedProfile {
  let r = resolvedCache.get(id);
  if (!r) {
    const p = PROFILES[id];
    if (!p) throw new Error(`Unknown profile ${id}`);
    resolvedCache.set(id, (r = resolveProfile({ id, version: p.version })));
  }
  return r;
}

function ruleValue(s: RuleSetting | undefined): string {
  if (!s?.enabled) return "off";
  return s.severity ?? "off";
}

/** A case's severity: its own, else the rule's; "off" when the rule is. */
function caseValue(s: RuleSetting | undefined, kase: string): string {
  if (!s?.enabled) return "off";
  return s.cases?.[kase] ?? s.severity ?? "off";
}

/** The value a target has in a resolved profile (with the score's species changes, if any). */
function valueAt(p: ResolvedProfile, t: Target): Value {
  if (t.scope === "3v" || t.scope === "t3") return value3v(p, t.key);
  if (t.scope === "4v") return value4v(p, t.key);
  if (t.scope === "t") {
    if (t.kind === "rule") return ruleValue(p.rules[t.key]);
    if (t.kind === "case") return caseValue(p.rules[t.key], t.kase as string);
    return (p.params as unknown as Record<string, Value>)[t.key] as Value;
  }
  if (t.scope === "1")
    return t.kind === "rule"
      ? ruleValue(p.rules[t.key])
      : ((p.params as unknown as Record<string, Value>)[t.key] as Value);
  const all = PARAMS_OF[t.scope](p.id, p.species[t.scope]) as Record<string, Value>;
  return all[t.key] as Value;
}

/** A three-voice setting's value; undefined for a profile that does not judge three voices. */
function value3v(p: ResolvedProfile, key: string): Value {
  if (!judgesThree(p.id)) return undefined as unknown as Value;
  const all = params3v(p.id, p.species["3v"]) as unknown as Record<string, Value> & {
    line: Record<string, Value>;
    line_relax: Record<string, string>;
  };
  if (key === "line_relax") return Object.keys(all.line_relax).length ? "relaxed" : "kept";
  // unset, a crossing of one beat is judged as any other (three/engine.ts practice3)
  if (key === "crossing_brief") return (all.crossing_brief ?? all.crossing) as Value;
  if (key.startsWith("line.")) return all.line[key.slice(5)] ?? "error";
  return all[key] as Value;
}

/** A four-voice setting's value; undefined for a profile that does not judge four voices. */
function value4v(p: ResolvedProfile, key: string): Value {
  if (!judgesFour(p.id)) return undefined as unknown as Value;
  return (params4v(p.id, p.species["4v"]) as unknown as Record<string, Value>)[key] as Value;
}

/** The four-voice settings where the profiles that judge four voices disagree. */
function fourSettings(): Setting[] {
  const family = familyOf("strict-fux-2v").filter(judgesFour);
  const out: Setting[] = [];
  for (const [name, m] of Object.entries(FOUR_META)) {
    const t: Target = { scope: "4v", kind: "param", key: name };
    const vs = family.map((id) => valueAt(plain(id), t));
    if (vs.every((v) => sameValue(v, vs[0]))) continue;
    out.push({
      id: `4v:${name}`,
      name,
      title: m.title,
      what: m.what,
      group: m.group,
      basis: m.basis,
      ...(m.rule ? { rule: m.rule } : {}),
      control: m.options ? { kind: "choice", options: m.options } : { kind: "severity" },
      shared: false,
      targets: [t],
    });
  }
  return out;
}

/** The three-voice settings where the modal profiles that judge three voices disagree. */
function threeSettings(): Setting[] {
  const family = familyOf("strict-fux-2v").filter(judgesThree);
  const out: Setting[] = [];
  for (const [name, m] of Object.entries(THREE_META)) {
    const t: Target = { scope: "3v", kind: "param", key: name };
    const vs = family.map((id) => valueAt(plain(id), t));
    if (vs.every((v) => sameValue(v, vs[0]))) continue;
    out.push({
      id: `3v:${name}`,
      name,
      title: m.title,
      what: m.what,
      group: m.group,
      basis: m.basis,
      ...(m.rule ? { rule: m.rule } : {}),
      control: m.options ? { kind: "choice", options: m.options } : { kind: "severity" },
      shared: false,
      targets: [t],
    });
  }
  return out;
}

/** A tonal setting from its id and target (TONAL_META says what it is called). */
function tonalSetting(id: string, t: Target): Setting {
  const m = TONAL_META[id];
  if (!m) throw new Error(`settings/meta.ts TONAL_META has no entry for ${id}`);
  const sample = valueAt(plain(TONAL_BASE), t);
  const control: Control = m.options
    ? { kind: "choice", options: m.options }
    : typeof sample === "number"
      ? { kind: "number", unit: m.unit ?? "", min: m.min ?? 0, max: m.max ?? 99, step: m.step ?? 1 }
      : { kind: "severity" };
  return {
    id,
    name: id.slice(id.indexOf(":") + 1),
    title: m.title,
    what: m.what,
    group: m.group,
    basis: m.basis,
    ...(m.rule ? { rule: m.rule } : {}),
    control,
    shared: false,
    targets: [t],
  };
}

/**
 * The settings where the tonal profiles disagree: rules (or one case of a rule), parameters and
 * the three-voice table; then Kennan's own named options that are offered anyway.
 */
function tonalSettings(): Setting[] {
  const family = familyOf(TONAL_BASE);
  const resolved = family.map(plain);
  const differs = (t: Target) => {
    const vs = resolved.map((p) => valueAt(p, t));
    return vs.some((v) => !sameValue(v, vs[0]));
  };
  const targets: [string, Target][] = [];
  const ruleIds = new Set(resolved.flatMap((p) => Object.keys(p.rules)));
  for (const rule of ruleIds) {
    targets.push([`t:${rule}`, { scope: "t", kind: "rule", key: rule }]);
    const cases = new Set(resolved.flatMap((p) => Object.keys(p.rules[rule]?.cases ?? {})));
    for (const kase of cases)
      targets.push([`t:${rule}#${kase}`, { scope: "t", kind: "case", key: rule, kase }]);
  }
  for (const k of Object.keys(resolved[0]?.params ?? {}))
    targets.push([`t:${k}`, { scope: "t", kind: "param", key: k }]);
  const three = family.filter(judgesThree);
  const keys3 = new Set(three.flatMap((id) => Object.keys(PROFILES_3V[id] ?? {})));
  for (const k of keys3) {
    if (k === "family" || k === "line" || k === "ranges" || k === "species_extra") continue;
    targets.push([`t3:${k}`, { scope: "t3", kind: "param", key: k }]);
  }
  const out: Setting[] = [];
  for (const [id, t] of targets) if (differs(t)) out.push(tonalSetting(id, t));
  for (const [id, m] of Object.entries(TONAL_META))
    if (m.always && !out.some((s) => s.id === id)) {
      const [scope, key] = id.split(":") as [Scope, string];
      out.push(tonalSetting(id, { scope, kind: "param", key }));
    }
  return out;
}

/** A value as text, for comparing two values. */
export const sameValue = (a: Value | undefined, b: Value | undefined): boolean =>
  JSON.stringify(Array.isArray(a) ? [...a].map(String).sort() : a) ===
  JSON.stringify(Array.isArray(b) ? [...b].map(String).sort() : b);

/** Every target a parameter name has, species by species. */
function targetsOf(name: string): Target[] {
  const out: Target[] = [];
  const base = plain("strict-fux-2v");
  const rule = RULE_OF[name];
  if (rule && base.rules[rule]) out.push({ scope: "1", kind: "rule", key: rule });
  else if (Object.hasOwn(base.params, name)) out.push({ scope: "1", kind: "param", key: name });
  for (const s of ["2", "3", "4", "5"] as const)
    if (Object.hasOwn(TABLES[s][0], name)) out.push({ scope: s, kind: "param", key: name });
  return out;
}

/** The parameters a species' engine never reads, so a change to them would do nothing. */
const NOT_READ_2_TO_5 = [
  "max_parallel_imperfect_run",
  "spacing_suggest_semis",
  "spacing_suggest_notes",
  "opening_unison_leap",
];
const UNREAD: Record<Scope, readonly string[]> = {
  "1": [],
  "2": NOT_READ_2_TO_5,
  "3": NOT_READ_2_TO_5,
  "4": NOT_READ_2_TO_5,
  // fifth species reads `repeat`, not the first-species repeat_triple, and no imperfect_run
  "5": [...NOT_READ_2_TO_5, "repeat_triple", "imperfect_run"],
  "3v": [],
  "4v": [],
  t: [],
  t3: [],
};

function controlOf(name: string, scope: Scope, sample: Value): Control {
  const m = PARAM_META[name];
  if (name === "dissonant_neighbour" && scope === "5")
    return { kind: "choice", options: FIFTH_DISSONANT_NEIGHBOUR };
  if (Array.isArray(sample)) return { kind: "set", options: m?.options ?? [] };
  if (m?.options) return { kind: "choice", options: m.options };
  if (typeof sample === "number")
    return {
      kind: "number",
      unit: m?.unit ?? "",
      min: m?.min ?? 0,
      max: m?.max ?? 99,
      step: m?.step ?? 1,
    };
  return { kind: "severity" };
}

/** The names a setting can have, in a stable order: first-species rules, then the parameters. */
function allNames(): string[] {
  const names = new Set<string>();
  for (const r of Object.keys(plain("strict-fux-2v").rules))
    if (PARAM_OF[r]) names.add(PARAM_OF[r]);
  for (const k of Object.keys(plain("strict-fux-2v").params)) names.add(k);
  for (const s of ["2", "3", "4", "5"] as const)
    for (const k of Object.keys(TABLES[s][0])) names.add(k);
  return [...names];
}

let catalogue: Setting[] | null = null;

/**
 * Every setting where the modal profiles disagree, in group order. A parameter the profiles set
 * alike in some species and not in others is offered only in the species where they differ.
 */
export function disagreements(): readonly Setting[] {
  if (catalogue) return catalogue;
  const family = familyOf("strict-fux-2v");
  const out: Setting[] = [];
  for (const name of allNames()) {
    const targets = targetsOf(name).filter((t) => !UNREAD[t.scope].includes(name));
    const differs = targets.filter((t) => {
      const vs = family.map((id) => valueAt(plain(id), t));
      return vs.some((v) => !sameValue(v, vs[0]));
    });
    if (differs.length === 0) continue;
    const m = PARAM_META[name];
    if (!m) throw new Error(`settings/meta.ts has no entry for ${name}`);
    if (m.hidden) continue;
    // shared: it differs in every species it lives in, and each profile sets it alike in each
    const shared =
      differs.length === targets.length &&
      targets.length >= 4 &&
      family.every((id) => {
        const vs = targets.map((t) => valueAt(plain(id), t));
        return vs.every((v) => sameValue(v, vs[0]));
      });
    const make = (ts: Target[], id: string): Setting => ({
      id,
      name,
      title: m.title,
      what: m.what,
      group: m.group,
      basis: m.basis,
      ...(m.rule ? { rule: m.rule } : {}),
      control: controlOf(
        name,
        (ts[0] as Target).scope,
        valueAt(plain("strict-fux-2v"), ts[0] as Target),
      ),
      shared,
      targets: ts,
    });
    if (shared) out.push(make(targets, `all:${name}`));
    else for (const t of differs) out.push(make([t], `${t.scope}:${name}`));
  }
  out.push(...threeSettings());
  out.push(...fourSettings());
  out.push(...tonalSettings());
  const g = (s: Setting) => GROUP_ORDER.indexOf(s.group);
  catalogue = out.sort((a, b) => g(a) - g(b));
  return catalogue;
}

export function settingById(id: string): Setting | undefined {
  return disagreements().find((s) => s.id === id);
}

/** The settings offered on one species' page: its own and the shared ones. */
export function settingsFor(scope: Scope | "all"): readonly Setting[] {
  return disagreements().filter((s) =>
    scope === "all" ? s.shared : !s.shared && (s.targets[0] as Target).scope === scope,
  );
}

/** A setting's value under a profile, without the student's changes. */
export function baseValue(profileId: string, s: Setting): Value {
  return valueAt(plain(profileId), s.targets[0] as Target);
}

/** Each profile of the family with its value, for the chips beside a setting. */
export function valuesByProfile(profileId: string, s: Setting): { id: string; value: Value }[] {
  const three = s.targets.some((t) => t.scope === "3v" || t.scope === "t3");
  const four = s.targets.some((t) => t.scope === "4v");
  return familyOf(profileId)
    .filter((id) => (!three || judgesThree(id)) && (!four || judgesFour(id)))
    .map((id) => ({ id, value: baseValue(id, s) }));
}

/** Whether a value is one this setting can take. */
export function validValue(s: Setting, v: unknown): v is Value {
  const c = s.control;
  if (c.kind === "severity")
    return typeof v === "string" && ["off", "info", "suggestion", "warning", "error"].includes(v);
  if (c.kind === "number")
    return typeof v === "number" && Number.isFinite(v) && v >= c.min && v <= c.max;
  const keys = c.options.map(([k]) => k);
  if (c.kind === "set") return Array.isArray(v) && v.every((x) => keys.includes(String(x)));
  return keys.includes(String(v));
}

/** A choice's stored text back to the parameter's own type (true/false, numbers). */
function typed(s: Setting, v: Value): Value {
  const tonal = s.targets.some((t) => TONAL_SCOPES.includes(t.scope));
  const sample = baseValue(tonal ? TONAL_BASE : "strict-fux-2v", s);
  if (typeof sample === "boolean" && typeof v === "string") return v === "true";
  if (typeof sample === "number" && typeof v === "string") return Number(v);
  if (Array.isArray(sample) && Array.isArray(v) && typeof sample[0] === "number")
    return (v as readonly (string | number)[]).map(Number).sort((a, b) => a - b);
  if (s.name === "closing_classes" && Array.isArray(v)) return [...(v as readonly string[])].sort();
  return v;
}

/** The student's changes, by setting id. Only values that differ from the profile are kept. */
export type Changes = Readonly<Record<string, Value>>;

/** Changes kept only where the setting exists, the value is valid and differs from the base. */
export function cleanChanges(profileId: string, raw: unknown): Record<string, Value> {
  const out: Record<string, Value> = {};
  const scopes = scopesOf(profileId);
  if (typeof raw !== "object" || raw === null || scopes.length === 0) return out;
  for (const [id, v] of Object.entries(raw)) {
    const s = settingById(id);
    if (!s || !s.targets.every((t) => scopes.includes(t.scope)) || !validValue(s, v)) continue;
    const t = typed(s, v);
    if (!sameValue(t, baseValue(profileId, s))) out[id] = t;
  }
  return out;
}

/** The overrides a score's profile carries for these changes (profiles/index.ts). */
export function compile(changes: Changes): ProfileOverrides | undefined {
  const o: ProfileOverrides = {};
  for (const [id, raw] of Object.entries(changes)) {
    const s = settingById(id);
    if (!s) continue;
    const v = typed(s, raw);
    for (const t of s.targets) {
      if (t.scope === "t" && t.kind !== "param") {
        o.rules ??= {};
        const old = o.rules[t.key] ?? {};
        if (t.kind === "case")
          // a case keeps the rule on; "off" silences that case alone
          o.rules[t.key] = { ...old, cases: { ...old.cases, [t.kase as string]: v as never } };
        else
          o.rules[t.key] = {
            ...old,
            ...(v === "off" ? { enabled: false } : { enabled: true, severity: v as never }),
          };
      } else if (t.scope === "t") {
        o.params ??= {};
        (o.params as Record<string, unknown>)[t.key] = v;
      } else if (t.scope === "t3") {
        o.species ??= {};
        const three = (o.species["3v"] ??= {}) as Record<string, unknown>;
        if (t.key === "line_relax") three.line_relax = v === "relaxed" ? BACH_RELAX : {};
        else three[t.key] = v;
      } else if (t.scope === "1" && t.kind === "rule") {
        o.rules ??= {};
        o.rules[t.key] = v === "off" ? { enabled: false } : { enabled: true, severity: v as never };
      } else if (t.scope === "1") {
        o.params ??= {};
        (o.params as Record<string, unknown>)[t.key] = v;
      } else if (t.scope === "4v") {
        o.species ??= {};
        (o.species["4v"] ??= {})[t.key] = v;
      } else if (t.scope === "3v") {
        o.species ??= {};
        const three = (o.species["3v"] ??= {}) as Record<string, unknown>;
        if (t.key === "line_relax") three.line_relax = v === "relaxed" ? FUX_RELAX : {};
        else if (t.key.startsWith("line."))
          three.line = { ...((three.line as object) ?? {}), [t.key.slice(5)]: v };
        else three[t.key] = v;
      } else {
        o.species ??= {};
        (o.species[t.scope] ??= {})[t.key] = v;
      }
    }
  }
  return Object.keys(o).length ? o : undefined;
}

/** A setting's value under a score's profile, the student's changes included. */
export function currentValue(p: ResolvedProfile, s: Setting): Value {
  return valueAt(p, s.targets[0] as Target);
}

/** The settings whose rule is this one, for "Change this rule" beside a finding. */
export function settingsForRule(ruleId: string, scope: Scope): readonly Setting[] {
  return disagreements().filter(
    (s) => s.rule === ruleId && s.targets.some((t) => t.scope === scope),
  );
}

export type { Params };
