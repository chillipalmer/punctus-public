import { useMemo, useState } from "react";
import { profileDifferences } from "../counterpoint/profileDiff";
import { familyOf } from "../counterpoint/settings";
import { PROFILES } from "../counterpoint/profiles";
import { ruleTitle } from "../feedback/explanations";
import { ALL_CANTUS } from "../library/cantus";
import { SoundPicker } from "./SoundPicker";
import { classHash } from "../persistence/classLink";
import type {
  ClassSettings,
  Mode,
  Motion,
  Settings,
  TextSize,
  Theme,
} from "../persistence/records";

/**
 * Each profile by the book or tradition it follows, with one line on when to use it (mvp-plan
 * M8, the maintainer 2026-12-06). `unavailable` says why a profile cannot be chosen yet.
 */
export const PROFILE_TEXT: Record<string, { line: string; draft?: string; unavailable?: string }> =
  {
    "strict-fux-2v": {
      line: "Strict species after Fux, in the modes. Use this with Fux's Gradus, or if you are not sure.",
    },
    "fux-literal": {
      line: "Fux exactly as he wrote it, for example any perfect consonance at the close. For comparison and research.",
    },
    "renaissance-vocal": {
      line: "Renaissance vocal style, after Jeppesen and Gauldin's sixteenth-century book, in all five species. It follows Jeppesen where the books differ: for example all three half notes of 3:1 consonant, only the lower dissonant neighbour in quarters, and only the good suspensions. Voices more than a twelfth apart are pointed out.",
      draft: "Draft: text setting and the freer dissonance of the repertoire are not judged.",
    },
    "gran-lectures": {
      line: "Strict species as taught in Jacob Gran's video lectures. The raised leading tone is optional, perfect intervals in a row are avoided even in contrary motion, and three thirds or sixths in a row or any crossing are pointed out.",
      draft:
        "Draft: built from the lecture transcripts. Everything they do not mention follows the strict profile.",
    },
    "salzer-schachter": {
      line: "Species as Salzer and Schachter teach it in Counterpoint in Composition, in major and minor or in the modes. Fifths or octaves in a row are wrong even in contrary motion, overlap and crossing are pointed out, and quarters may use both neighbour notes, the double neighbour and the upward cambiata.",
      draft:
        "Draft: built from their two-part chapters. It offers both the modal cantus and the major and minor ones, since they allow the modes (p.10). Anything they leave open follows the strict profile.",
    },
    prout: {
      line: "Species in major and minor as Prout teaches it in Counterpoint: Strict and Free (1890). Like Salzer and Schachter, fifths or octaves in a row are wrong even in contrary motion; it also allows every sixth, a diminished leap that turns back within itself, an opening on the tonic chord, auxiliary and changing notes, the leading tone suspended below the tonic, and the bass leaping from dominant to tonic at the close.",
      draft:
        "Draft: built from his two-part chapters. His harmonic rules (root progressions, implied second inversions) are not judged yet. Anything he leaves open follows the strict profile.",
    },
    "kennan-tonal-1to1": {
      line: "Tonal counterpoint in major and minor, after Kennan (with Gauldin's eighteenth-century book where Kennan is silent). Short metred exercises, one note per beat, judged by the harmony the two voices imply, shown as Roman numerals you can pin.",
      draft:
        "Draft: all five stages are ready (note against note, 2:1 and 3:1, 4:1, syncopation, divided activity). Kennan's chromatic chapter and 6:1 are not covered yet.",
    },
    "bach-practice": {
      line: "Kennan's tonal counterpoint, relaxed where Bach's own two- and three-voice writing is freer, measured in 48 of his inventions, sinfonias and fugues. Both voices may leap together; a repeated note, a unison or a wide range is only pointed out; a crossing that lasts one beat is allowed; a leading tone in an upper voice may leave freely except at the final cadence; up to six thirds or sixths in a row. Harmony is freer too: more uses of iii6, vi6 and 6/4 chords, two chords in a beat, a key confirmed by any dominant reaching its tonic, and two more key plans. Everything else is Kennan's.",
      draft:
        "Experimental: these rules come from a measurement of Bach's music, not from a textbook. Compare its results with Kennan's.",
    },
  };

export const PROFILE_ORDER = [
  "strict-fux-2v",
  "fux-literal",
  "renaissance-vocal",
  "gran-lectures",
  "salzer-schachter",
  "prout",
  "kennan-tonal-1to1",
  "bach-practice",
] as const;

const ruleName = ruleTitle;

function Differences({ id }: { id: string }) {
  // Bach practice is a delta on Kennan's tonal profile: compare it with that
  const tonalDelta = id === "bach-practice";
  const diffs = useMemo(
    () => (tonalDelta ? profileDifferences(id, "kennan-tonal-1to1") : profileDifferences(id)),
    [id, tonalDelta],
  );
  if (id === "strict-fux-2v") return null;
  return (
    <details className="profile-diff">
      <summary>
        {tonalDelta
          ? "How it differs from Kennan's profile"
          : "How it differs from the strict profile"}
      </summary>
      {diffs.length === 0 ? (
        <p>No differences in first species.</p>
      ) : (
        <ul>
          {diffs.map((d) =>
            d.kind === "rule" ? (
              <li key={d.ruleId}>
                {ruleName(d.ruleId)}: {d.from} → {d.to}
              </li>
            ) : (
              <li key={d.name}>
                {d.name.replace(/_/g, " ")}: {d.from} → {d.to}
              </li>
            ),
          )}
        </ul>
      )}
    </details>
  );
}

function Choice<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  disabled,
}: {
  name: string;
  legend: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v}>
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            disabled={disabled}
            onChange={() => onChange(v)}
          />{" "}
          {label}
        </label>
      ))}
    </fieldset>
  );
}

/** A teacher makes a class link: profile, feedback mode and, optionally, a set of exercises. */
function ClassLinkMaker() {
  const [c, setC] = useState<ClassSettings>({
    title: "",
    profileId: "strict-fux-2v",
    mode: "guided",
    exercises: [],
  });
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}${classHash(c)}`;
  const set = (patch: Partial<ClassSettings>) => {
    setC({ ...c, ...patch });
    setCopied(false);
  };
  return (
    <details className="class-maker" data-testid="class-maker">
      <summary>For teachers: make a class link</summary>
      <p className="hint">
        Students who open the link get these settings on their own device. Nothing is sent to a
        server, and there are no accounts.
      </p>
      <label>
        Class name{" "}
        <input
          type="text"
          value={c.title}
          maxLength={80}
          onChange={(e) => set({ title: e.target.value })}
        />
      </label>
      <label>
        Profile{" "}
        <select value={c.profileId} onChange={(e) => set({ profileId: e.target.value })}>
          {PROFILE_ORDER.filter((id) => !PROFILE_TEXT[id]?.unavailable).map((id) => (
            <option key={id} value={id}>
              {PROFILES[id]?.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Feedback{" "}
        <select value={c.mode} onChange={(e) => set({ mode: e.target.value as Mode })}>
          <option value="guided">Guided (live feedback)</option>
          <option value="traditional">Traditional (feedback on submit)</option>
        </select>
      </label>
      <fieldset className="class-exercises">
        <legend>Cantus firmi for the class (none ticked: any)</legend>
        {ALL_CANTUS.map((e) => (
          <label key={e.id}>
            <input
              type="checkbox"
              checked={c.exercises.includes(e.id)}
              onChange={(ev) =>
                set({
                  exercises: ev.target.checked
                    ? ALL_CANTUS.map((x) => x.id).filter(
                        (id) => id === e.id || c.exercises.includes(id),
                      )
                    : c.exercises.filter((id) => id !== e.id),
                })
              }
            />{" "}
            {e.name}
          </label>
        ))}
      </fieldset>
      <label>
        Link{" "}
        <input
          type="text"
          readOnly
          value={link}
          data-testid="class-link"
          onFocus={(e) => e.target.select()}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(link).then(() => setCopied(true));
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </details>
  );
}

export function SettingsPanel({
  settings,
  onChange,
  onLeaveClass,
  onRules,
  durable,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onLeaveClass: () => void;
  /** Opens the rule selector. */
  onRules: () => void;
  durable: boolean;
}) {
  const cls = settings.class;
  const profileId = cls?.profileId ?? settings.profileId;
  const changed = Object.keys(settings.ruleChanges[profileId] ?? {}).length;
  return (
    <section className="settings" data-testid="settings" aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      {!durable && (
        <p className="hint" role="status">
          This browser is not letting Punctus save, so your work will be lost when you close the
          page.
        </p>
      )}
      {cls && (
        <div className="class-banner" data-testid="class-banner">
          <p>
            Class{cls.title ? `: ${cls.title}` : ""}. Your teacher has set the profile and the
            feedback mode for this class.
          </p>
          <button type="button" onClick={onLeaveClass}>
            Leave the class
          </button>
        </div>
      )}
      <fieldset className="profiles">
        <legend>Rules{cls ? " (set by your teacher)" : ""}</legend>
        {PROFILE_ORDER.map((id) => {
          const p = PROFILES[id];
          const t = PROFILE_TEXT[id];
          if (!p || !t) return null;
          return (
            <div key={id} className="profile-option">
              <label>
                <input
                  type="radio"
                  name="profile"
                  value={id}
                  checked={profileId === id}
                  disabled={cls !== null || t.unavailable !== undefined}
                  onChange={() => onChange({ profileId: id })}
                />{" "}
                <strong>{p.label.replace(/ — draft$/, "")}</strong>
                {p.status === "draft" && <span className="badge">draft</span>}
              </label>
              <p className="profile-line">{t.line}</p>
              {t.draft && <p className="profile-line hint">{t.draft}</p>}
              {t.unavailable && <p className="profile-line hint">{t.unavailable}</p>}
              <Differences id={id} />
            </div>
          );
        })}
        {!cls && familyOf(profileId).length > 0 && (
          <div className="customise">
            <button type="button" data-testid="customise-rules" onClick={onRules}>
              Customise these rules
            </button>{" "}
            <span className="hint">
              {changed
                ? `${changed} ${changed === 1 ? "change" : "changes"} from ${PROFILES[profileId]?.label.replace(/ — draft$/, "")}`
                : "Change any rule where the books disagree"}
            </span>
          </div>
        )}
      </fieldset>
      <Choice<Theme>
        name="theme"
        legend="Theme"
        value={settings.theme}
        options={[
          ["system", "Same as the device"],
          ["light", "Light"],
          ["dark", "Dark"],
        ]}
        onChange={(theme) => onChange({ theme })}
      />
      <Choice<Motion>
        name="motion"
        legend="Motion"
        value={settings.motion}
        options={[
          ["system", "Same as the device"],
          ["reduce", "Reduce motion"],
          ["full", "Full motion"],
        ]}
        onChange={(motion) => onChange({ motion })}
      />
      <Choice<TextSize>
        name="text-size"
        legend="Text size"
        value={settings.textSize}
        options={[
          ["normal", "Normal"],
          ["large", "Large"],
          ["larger", "Larger"],
        ]}
        onChange={(textSize) => onChange({ textSize })}
      />
      <fieldset className="sound">
        <legend>Sound</legend>
        <SoundPicker />
        <p className="hint">
          The piano is the Salamander Grand Piano by Alexander Holm, shared under the Creative
          Commons Attribution 3.0 licence. The strings are the cello, viola and violin sections of
          the VS Chamber Orchestra Community Edition by Versilian Studios, in the public domain
          (CC0); low notes are played by the cellos and high ones by the violins. Each sound loads
          the first time it plays.
        </p>
      </fieldset>
      <ClassLinkMaker />
    </section>
  );
}
