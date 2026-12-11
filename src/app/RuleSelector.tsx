import { useEffect, useMemo, useRef, useState } from "react";
import { PROFILES } from "../counterpoint/profiles";
import {
  baseValue,
  cleanChanges,
  familyOf,
  GROUP_ORDER,
  sameValue,
  SCOPE_LABEL,
  scopesOf,
  settingById,
  settingsFor,
  valuesByProfile,
  type Changes,
  type Scope,
  type Setting,
  type Value,
} from "../counterpoint/settings";

/**
 * The rule selector (rule-profile-comparison.md §11): the settings where the books disagree, by
 * species, each with every profile's value and its sources. The student starts from a profile
 * and changes any of them; the changes are kept on the device (Settings.ruleChanges).
 */

type Page = "all" | Scope;

const SEV_LABEL: Record<string, string> = {
  off: "Off",
  info: "Note",
  suggestion: "Suggestion",
  warning: "Warning",
  error: "Error",
};

export const shortName = (id: string) => (PROFILES[id]?.label ?? id).replace(/ — draft$/, "");

/** A value as the student reads it. */
export function valueText(s: Setting, v: Value): string {
  const c = s.control;
  if (c.kind === "severity") return SEV_LABEL[String(v)] ?? String(v);
  if (c.kind === "number") return `${v}${c.unit ? ` ${c.unit}` : ""}`;
  const label = (x: unknown) => c.options.find(([k]) => k === String(x))?.[1] ?? String(x);
  if (c.kind === "set") {
    const xs = v as readonly unknown[];
    return xs.length ? xs.map(label).join(", ") : "None";
  }
  return label(v);
}

/** Where a shared setting applies, when it is not every species. */
function reach(s: Setting): string | null {
  if (s.targets.some((t) => t.scope === "t")) return "Every tonal stage, two voices and three";
  if (!s.shared) return null;
  const scopes = s.targets.map((t) => t.scope);
  return scopes.includes("1") ? "Every species" : "Second to fifth species";
}

function Control({
  s,
  value,
  onChange,
}: {
  s: Setting;
  value: Value;
  onChange: (v: Value) => void;
}) {
  const c = s.control;
  if (c.kind === "number")
    return (
      <label className="rule-number">
        <input
          type="number"
          min={c.min}
          max={c.max}
          step={c.step}
          value={Number(value)}
          aria-label={s.title}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n) && n >= c.min && n <= c.max) onChange(n);
          }}
        />{" "}
        {c.unit}
      </label>
    );
  if (c.kind === "set") {
    const xs = (value as readonly unknown[]).map(String);
    return (
      <fieldset className="rule-set">
        <legend className="visually-hidden">{s.title}</legend>
        {c.options.map(([k, label]) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={xs.includes(k)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? c.options.map(([o]) => o).filter((o) => o === k || xs.includes(o))
                    : xs.filter((o) => o !== k),
                )
              }
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>
    );
  }
  const options: (readonly [string, string])[] =
    c.kind === "choice"
      ? [...c.options]
      : (["off", "suggestion", "warning", "error"] as const).map((k) => [k, SEV_LABEL[k] ?? k]);
  if (c.kind === "severity" && value === "info") options.splice(1, 0, ["info", "Note"]);
  return (
    <div className="seg rule-seg" role="group" aria-label={s.title}>
      {options.map(([k, label]) => (
        <button
          key={k}
          type="button"
          aria-pressed={String(value) === k}
          onClick={() => onChange(k)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Row({
  s,
  profileId,
  value,
  focused,
  onChange,
}: {
  s: Setting;
  profileId: string;
  value: Value;
  focused: boolean;
  onChange: (v: Value | null) => void;
}) {
  const base = baseValue(profileId, s);
  const changed = !sameValue(value, base);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center" });
  }, [focused]);
  // profiles with the same value share one chip
  const chips: { ids: string[]; value: Value }[] = [];
  for (const { id, value: v } of valuesByProfile(profileId, s)) {
    const c = chips.find((x) => sameValue(x.value, v));
    if (c) c.ids.push(id);
    else chips.push({ ids: [id], value: v });
  }
  const where = reach(s);
  return (
    <article
      ref={ref}
      className={`rule-row${focused ? " focused" : ""}`}
      data-setting={s.id}
      aria-labelledby={`rule-${s.id}`}
    >
      <div className="rule-head">
        <div className="rule-what">
          <h4 id={`rule-${s.id}`}>
            {changed && <span className="rule-dot" aria-label="changed" />}
            {s.title}
          </h4>
          <p>
            {s.what}
            {where ? ` ${where}.` : ""}
          </p>
        </div>
        <Control s={s} value={value} onChange={(v) => onChange(v)} />
      </div>
      <ul className="rule-chips" aria-label="What each profile does">
        {chips.map((c) => (
          <li key={c.ids.join()} className={sameValue(c.value, value) ? "current" : undefined}>
            <b>{c.ids.map(shortName).join(", ")}</b> {valueText(s, c.value)}
          </li>
        ))}
      </ul>
      <p className="rule-basis">Sources: {s.basis}</p>
      {changed && (
        <p className="rule-changed">
          Changed from {valueText(s, base)}.{" "}
          <button type="button" className="link" onClick={() => onChange(null)}>
            Reset
          </button>
        </p>
      )}
    </article>
  );
}

export function RuleSelector({
  profileId,
  changes,
  focus,
  onProfile,
  onChanges,
  onBack,
}: {
  profileId: string;
  changes: Changes;
  /** Settings to show first and highlight ("Change this rule" beside a finding). */
  focus: readonly string[];
  onProfile: (id: string) => void;
  onChanges: (c: Changes) => void;
  onBack: () => void;
}) {
  const family = familyOf(profileId);
  const scopes = scopesOf(profileId);
  // the tonal family has no settings shared across species: it opens on its first page
  const tonal = scopes.includes("t");
  const first = focus.length ? settingById(focus[0] as string) : undefined;
  const [page, setPage] = useState<Page>(
    first ? (first.shared ? "all" : (first.targets[0]?.scope ?? "all")) : tonal ? "t" : "all",
  );
  const [onlyMine, setOnlyMine] = useState(false);
  const count = Object.keys(changes).length;

  const set = (s: Setting, v: Value | null) => {
    const next = Object.fromEntries(Object.entries(changes).filter(([id]) => id !== s.id));
    if (v !== null) next[s.id] = v;
    onChanges(cleanChanges(profileId, next));
  };

  const pages: { page: Page; label: string }[] = [
    ...(tonal ? [] : [{ page: "all" as Page, label: "Every species" }]),
    ...scopes.map((s) => ({ page: s as Page, label: SCOPE_LABEL[s] })),
  ];
  const shown = useMemo(
    () => settingsFor(page).filter((s) => !onlyMine || s.id in changes),
    [page, onlyMine, changes],
  );

  if (family.length === 0)
    return (
      <section className="rules" data-testid="rule-selector" aria-labelledby="rules-title">
        <button type="button" className="link" onClick={onBack}>
          ← Settings
        </button>
        <h2 id="rules-title">Your rules</h2>
        <p>
          {shortName(profileId)} has no other profile to compare it with yet, so there are no
          settings where the books disagree to choose between.
        </p>
      </section>
    );

  return (
    <section className="rules" data-testid="rule-selector" aria-labelledby="rules-title">
      <button type="button" className="link" onClick={onBack}>
        ← Settings
      </button>
      <h2 id="rules-title">Your rules</h2>
      <p className="hint">
        Only the rules where the books disagree are here; everything else follows the profile you
        start from. Your changes apply to feedback, hints, the solver and the solutions it shows,
        and they stay on this device.
      </p>
      <div className="rules-bar">
        <label>
          Start from{" "}
          <select
            value={profileId}
            data-testid="rules-base"
            onChange={(e) => onProfile(e.target.value)}
          >
            {family.map((id) => (
              <option key={id} value={id}>
                {shortName(id)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={count === 0}
          data-testid="rules-reset"
          onClick={() => onChanges({})}
        >
          Reset all to {shortName(profileId)}
        </button>
      </div>
      {tonal && (
        <p className="hint" data-testid="rules-tonal-note">
          The tonal profiles are compared with each other: Kennan&apos;s book and Bach practice,
          which is measured in Bach&apos;s own two- and three-voice writing. Harmonic bass and
          repeated notes in the middle voice are Kennan&apos;s own options, offered although both
          profiles set them alike.
        </p>
      )}
      <nav className="rules-pages" aria-label={tonal ? "Stages" : "Species"}>
        {pages.map(({ page: p, label }) => {
          const n = settingsFor(p).length;
          const k = settingsFor(p).filter((s) => s.id in changes).length;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={page === p}
              data-testid={`rules-page-${p}`}
              onClick={() => setPage(p)}
            >
              {label}{" "}
              <span className="rules-count">
                {n}
                {k ? `, ${k} changed` : ""}
              </span>
            </button>
          );
        })}
      </nav>
      <label className="rules-only">
        <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />{" "}
        Show only my changes
      </label>
      {GROUP_ORDER.map((g) => {
        const rows = shown.filter((s) => s.group === g);
        if (!rows.length) return null;
        return (
          <section key={g} className="rules-group" aria-label={g}>
            <h3>{g}</h3>
            {rows.map((s) => (
              <Row
                key={s.id}
                s={s}
                profileId={profileId}
                value={changes[s.id] ?? baseValue(profileId, s)}
                focused={focus.includes(s.id)}
                onChange={(v) => set(s, v)}
              />
            ))}
          </section>
        );
      })}
      {shown.length === 0 && <p className="hint">You have not changed any of these.</p>}
    </section>
  );
}
