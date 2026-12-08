import { useState } from "react";
import { LIBRARY } from "../library/cantus";
import { cantusExercise } from "../library/drills";
import {
  counterpointExercise,
  secondSpeciesExercise,
  thirdSpeciesExercise,
  fifthSpeciesExercise,
  fourthSpeciesExercise,
} from "../library/exercises";
import { BANDS, FINALS, type Band } from "../library/generator";
import type { Score } from "../model/types";
import type { Step } from "../music/pitch";
import type { Finding } from "../counterpoint/types";
import { Cancelled, run } from "../solver/client";

import type { Kind } from "../persistence/records";

export type { Kind };
const GENERATE = "generate";

export interface Loaded {
  score: Score;
  /** How the picker was set, so that reopening the exercise can set it again. */
  kind: Kind;
  source: string;
  /** Spot the error: the finding the student is looking for. */
  answer?: Finding;
  /** A line for the status of a generated exercise. */
  note?: string;
}

const KINDS: readonly [Kind, string][] = [
  ["above", "Counterpoint above"],
  ["below", "Counterpoint below"],
  ["spot", "Spot the error"],
  ["cantus", "Compose a cantus"],
];

const BAND_LABEL: Record<Band, string> = {
  introductory: "Introductory",
  standard: "Standard",
  challenging: "Challenging",
};

/** The species the picker offers. */
export type Species = 1 | 2 | 3 | 4 | 5;

const newSeed = () => Math.floor(Math.random() * 1_000_000);

/** Chooses the exercise: library or generated cantus, and the kind of exercise (Brief §17). */
export function ExercisePicker({
  onLoad,
  initial,
  classExercises = [],
}: {
  onLoad: (l: Loaded) => void;
  initial?: { kind: Kind; source: string; species?: Species };
  /** Library ids a teacher chose for the class, listed first. */
  classExercises?: readonly string[];
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "above");
  const [species, setSpecies] = useState<Species>(initial?.species ?? 1);
  const [source, setSource] = useState<string>(initial?.source ?? LIBRARY[0]?.id ?? "");
  const [final, setFinal] = useState<Step>("D");
  const [length, setLength] = useState(10);
  const [band, setBand] = useState<Band>("introductory");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const entry = LIBRARY.find((e) => e.id === source);

  const load = async (k: Kind, src: string, sp: Species = species) => {
    setMessage(null);
    const e = LIBRARY.find((x) => x.id === src);
    if (k === "cantus") {
      onLoad({ score: cantusExercise(final, length), kind: k, source: src });
      return;
    }
    if (k === "spot") {
      const cantus = e ?? LIBRARY[0];
      if (!cantus) return;
      const seed = newSeed();
      setBusy("Preparing an exercise with one mistake…");
      try {
        const r = await run({
          kind: "drill",
          cantus,
          position: seed % 2 ? "below" : "above",
          seed,
        });
        if (r.drill)
          onLoad({ score: r.drill.score, answer: r.drill.answer, kind: k, source: cantus.id });
        else
          setMessage("No suitable exercise was found for this cantus. Try again or pick another.");
      } catch (err) {
        if (!(err instanceof Cancelled)) setMessage("Something went wrong preparing the exercise.");
      } finally {
        setBusy(null);
      }
      return;
    }
    if (src === GENERATE) return; // waits for the Generate button
    if (e)
      onLoad({
        score:
          sp === 5
            ? fifthSpeciesExercise(e, k)
            : sp === 4
              ? fourthSpeciesExercise(e, k)
              : sp === 3
                ? thirdSpeciesExercise(e, k)
                : sp === 2
                  ? secondSpeciesExercise(e, k)
                  : counterpointExercise(e, k),
        kind: k,
        source: src,
      });
  };

  const generate = async () => {
    if (kind !== "above" && kind !== "below") return;
    const seed = newSeed();
    setBusy("Generating and checking a new cantus…");
    setMessage(null);
    try {
      const r = await run({
        kind: "generate",
        config: { final, length, position: kind, band, seed, species },
      });
      if (r.generated) {
        const g = r.generated;
        onLoad({
          score: g.score,
          kind,
          source: GENERATE,
          note:
            species === 1
              ? `Generated cantus in ${final}, ${length} notes, ${BAND_LABEL[g.difficulty.band].toLowerCase()} (seed ${seed}). Checked solvable before it was shown.`
              : `Generated cantus in ${final}, ${length} notes, ${BAND_LABEL[g.difficulty.band].toLowerCase()} (seed ${seed}; level judged on first species). Checked solvable in this species before it was shown.`,
        });
      } else {
        setMessage(
          "No cantus in that band was found this time. Try again, or another length or level.",
        );
      }
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong while generating.");
    } finally {
      setBusy(null);
    }
  };

  const generated = source === GENERATE && (kind === "above" || kind === "below");
  const counterpoint = kind === "above" || kind === "below";

  return (
    <section className="picker" aria-label="Exercise">
      <label>
        Cantus{" "}
        <select
          value={source}
          disabled={kind === "cantus"}
          onChange={(e) => {
            setSource(e.target.value);
            void load(kind, e.target.value);
          }}
        >
          {classExercises.length > 0 && (
            <optgroup label="Your class">
              {LIBRARY.filter((x) => classExercises.includes(x.id)).map((x) => (
                <option key={`class-${x.id}`} value={x.id}>
                  {x.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Historical">
            {LIBRARY.filter((x) => x.origin === "historical").map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Punctus originals">
            {LIBRARY.filter((x) => x.origin === "original").map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </optgroup>
          {kind !== "spot" && <option value={GENERATE}>Generate a new cantus…</option>}
        </select>
      </label>
      {counterpoint && (
        <label>
          Species{" "}
          <select
            data-testid="species"
            value={species}
            onChange={(e) => {
              const sp = Number(e.target.value) as Species;
              setSpecies(sp);
              // a generated cantus waits for the Generate button in every species
              void load(kind, source, sp);
            }}
          >
            <option value={1}>First (note against note)</option>
            <option value={2}>Second (two notes against one)</option>
            <option value={3}>Third (four notes against one)</option>
            <option value={4}>Fourth (syncopation)</option>
            <option value={5}>Fifth (florid)</option>
          </select>
        </label>
      )}
      <fieldset className="position">
        <legend className="visually-hidden">Kind of exercise</legend>
        {KINDS.map(([k, label]) => (
          <label key={k}>
            <input
              type="radio"
              name="kind"
              value={k}
              checked={kind === k}
              onChange={() => {
                setKind(k);
                const src = k === "spot" && source === GENERATE ? (LIBRARY[0]?.id ?? "") : source;
                setSource(src);
                void load(k, src);
              }}
            />{" "}
            {label}
          </label>
        ))}
      </fieldset>

      {(generated || kind === "cantus") && (
        <div className="generator" data-testid="generator">
          <label>
            Mode{" "}
            <select value={final} onChange={(e) => setFinal(e.target.value as Step)}>
              {FINALS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label>
            Notes{" "}
            <select value={length} onChange={(e) => setLength(Number(e.target.value))}>
              {Array.from({ length: 9 }, (_, i) => i + 8).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {generated && (
            <label>
              Level{" "}
              <select value={band} onChange={(e) => setBand(e.target.value as Band)}>
                {BANDS.map((b) => (
                  <option key={b} value={b}>
                    {BAND_LABEL[b]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            disabled={busy !== null}
            data-testid="generate"
            onClick={() => (generated ? void generate() : void load("cantus", source))}
          >
            {generated ? "Generate" : "Start"}
          </button>
        </div>
      )}
      {busy && (
        <p className="hint" role="status" data-testid="picker-busy">
          {busy}
        </p>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
      {entry && kind !== "cantus" && entry.origin === "original" && (
        <p className="hint">This cantus is Punctus's own; a teacher has not reviewed it yet.</p>
      )}
    </section>
  );
}
