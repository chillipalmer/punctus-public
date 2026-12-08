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
import {
  elaborateExercise,
  fuxFrame,
  REDUCIBLE,
  reduceExercise,
  reducibleName,
  type FloridSpecies,
  type Frame,
  type FrameOrigin,
} from "../library/linking";
import type { Position } from "../library/exercises";
import type { Pitch } from "../music/pitch";
import type { ProfileRef, Score } from "../model/types";
import { withoutOpeningRest } from "../counterpoint/linkSolve";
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
  ["elaborate", "Elaborate a frame"],
  ["reduce", "Reduce to the frame"],
];

const ORDINAL_NAME: Record<number, string> = { 2: "second", 3: "third", 4: "fourth", 5: "fifth" };

const FRAME_LABEL: Record<FrameOrigin, string> = {
  fux: "Fux's own first species",
  own: "My finished first species",
  punctus: "A first species Punctus writes",
};

/** An elaborate exercise's picker settings, kept in the work record's source. */
export function elaborateSource(cantusId: string, position: Position, origin: FrameOrigin) {
  return `${cantusId}|${position}|${origin}`;
}
function parseElaborate(src: string): {
  cantusId: string;
  position: Position;
  origin: FrameOrigin;
} {
  const [cantusId = "", position = "above", origin = "fux"] = src.split("|");
  return {
    cantusId,
    position: position === "below" ? "below" : "above",
    origin: origin === "own" || origin === "punctus" ? origin : "fux",
  };
}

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
  ownFrame,
  profile,
}: {
  onLoad: (l: Loaded) => void;
  initial?: { kind: Kind; source: string; species?: Species };
  /** Library ids a teacher chose for the class, listed first. */
  classExercises?: readonly string[];
  /** The student's own finished first-species line on this cantus and side, if there is one. */
  ownFrame?: (cantusId: string, position: Position) => Promise<Pitch[] | null>;
  /** The rules the exercise will be checked with, so the check before showing it uses them. */
  profile?: ProfileRef;
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "above");
  const [species, setSpecies] = useState<Species>(initial?.species ?? 1);
  const elab = initial?.kind === "elaborate" ? parseElaborate(initial.source) : null;
  const [source, setSource] = useState<string>(
    elab?.cantusId ??
      (initial?.kind === "reduce" ? undefined : initial?.source) ??
      LIBRARY[0]?.id ??
      "",
  );
  const [position, setPosition] = useState<Position>(elab?.position ?? "above");
  const [origin, setOrigin] = useState<FrameOrigin>(elab?.origin ?? "fux");
  const [figure, setFigure] = useState<string>(
    initial?.kind === "reduce" ? initial.source : (REDUCIBLE[0]?.id ?? ""),
  );
  const [final, setFinal] = useState<Step>("D");
  const [length, setLength] = useState(10);
  const [band, setBand] = useState<Band>("introductory");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const entry = LIBRARY.find((e) => e.id === source);

  /** The frame to elaborate, from where the student chose; null with a message if there is none. */
  const frameFor = async (
    cantusId: string,
    pos: Position,
    from: FrameOrigin,
  ): Promise<Frame | null> => {
    const e = LIBRARY.find((x) => x.id === cantusId);
    if (!e) return null;
    if (from === "fux") {
      const f = fuxFrame(cantusId, pos);
      if (!f)
        setMessage(
          `Fux wrote no first-species counterpoint ${pos} this cantus. Choose another frame, or one of his cantus in D, E, F, G or A.`,
        );
      return f;
    }
    if (from === "own") {
      const line = ownFrame ? await ownFrame(cantusId, pos) : null;
      if (!line)
        setMessage(
          `You have not finished a first-species counterpoint ${pos} this cantus yet. Write one first (Counterpoint ${pos}, first species), or choose another frame.`,
        );
      return line ? { origin: "own", pitches: line, label: "your own first species" } : null;
    }
    setBusy("Writing a first-species frame…");
    try {
      const r = await run({ kind: "solutions", score: counterpointExercise(e, pos), count: 1 });
      const best = r.solutions[0];
      if (!best) setMessage("No first-species frame was found for this cantus.");
      return best
        ? { origin: "punctus", pitches: best.line, label: "a first species Punctus wrote" }
        : null;
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong writing the frame.");
      return null;
    } finally {
      setBusy(null);
    }
  };

  const loadElaborate = async (cantusId: string, pos: Position, from: FrameOrigin, sp: Species) => {
    setMessage(null);
    const e = LIBRARY.find((x) => x.id === cantusId);
    const target: FloridSpecies = sp === 1 ? 2 : sp;
    if (!e) return;
    const frame = await frameFor(cantusId, pos, from);
    if (!frame) return;
    // shown only once the solver has found a way to keep every frame note without an error
    const built = elaborateExercise(e, pos, target, frame);
    const score = profile ? { ...built, profile } : built;
    setBusy("Checking that this frame can be elaborated…");
    try {
      const r = await run({ kind: "elaborate", score });
      if (r.outcome !== "solved") {
        setMessage(
          r.outcome === "unsolvable"
            ? `This frame cannot be elaborated into ${ORDINAL_NAME[target]} species without breaking a rule somewhere: some pair of its notes has no way between them. Try another species, side or frame.`
            : `No way to elaborate this frame into ${ORDINAL_NAME[target]} species was found within the search limit, so it is not offered. Try another species, side or frame.`,
        );
        return;
      }
      onLoad({
        score: r.noRest ? withoutOpeningRest(score) : score,
        kind: "elaborate",
        source: elaborateSource(cantusId, pos, from),
        ...(r.noRest
          ? {
              note: "With the opening rest this frame cannot be elaborated without breaking a rule (in Fux’s frames, the first note would be repeated into bar 2), so this exercise begins on the downbeat.",
            }
          : {}),
      });
    } catch (err) {
      if (!(err instanceof Cancelled)) setMessage("Something went wrong checking the frame.");
    } finally {
      setBusy(null);
    }
  };

  const loadReduce = (id: string) => {
    setMessage(null);
    const m = REDUCIBLE.find((x) => x.id === id);
    if (m) onLoad({ score: reduceExercise(m), kind: "reduce", source: m.id });
  };

  const load = async (k: Kind, src: string, sp: Species = species) => {
    setMessage(null);
    if (k === "elaborate") {
      const s = src === GENERATE ? (LIBRARY[0]?.id ?? "") : src;
      if (sp === 1) setSpecies(2);
      return loadElaborate(s, position, origin, sp);
    }
    if (k === "reduce") return loadReduce(figure);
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

  const elaborate = kind === "elaborate";
  const reduce = kind === "reduce";

  return (
    <section className="picker" aria-label="Exercise">
      {reduce ? (
        <label>
          Passage{" "}
          <select
            data-testid="figure"
            value={figure}
            onChange={(e) => {
              setFigure(e.target.value);
              loadReduce(e.target.value);
            }}
          >
            {([2, 3, 4, 5] as const).map((sp) => (
              <optgroup
                key={sp}
                label={`Fux, ${["", "", "second", "third", "fourth", "fifth"][sp]} species`}
              >
                {REDUCIBLE.filter((m) => m.species === sp).map((m) => (
                  <option key={m.id} value={m.id}>
                    {reducibleName(m)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      ) : (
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
            {kind !== "spot" && !elaborate && (
              <option value={GENERATE}>Generate a new cantus…</option>
            )}
          </select>
        </label>
      )}
      {(counterpoint || elaborate) && (
        <label>
          {elaborate ? "Into" : "Species"}{" "}
          <select
            data-testid="species"
            value={elaborate && species === 1 ? 2 : species}
            onChange={(e) => {
              const sp = Number(e.target.value) as Species;
              setSpecies(sp);
              // a generated cantus waits for the Generate button in every species
              void load(kind, source, sp);
            }}
          >
            {!elaborate && <option value={1}>First (note against note)</option>}
            <option value={2}>Second (two notes against one)</option>
            <option value={3}>Third (four notes against one)</option>
            <option value={4}>Fourth (syncopation)</option>
            <option value={5}>Fifth (florid)</option>
          </select>
        </label>
      )}
      {elaborate && (
        <>
          <label>
            Side{" "}
            <select
              data-testid="position"
              value={position}
              onChange={(e) => {
                const pos = e.target.value === "below" ? "below" : "above";
                setPosition(pos);
                void loadElaborate(source, pos, origin, species);
              }}
            >
              <option value="above">Above the cantus</option>
              <option value="below">Below the cantus</option>
            </select>
          </label>
          <label>
            Frame{" "}
            <select
              data-testid="frame-origin"
              value={origin}
              onChange={(e) => {
                const o = e.target.value as FrameOrigin;
                setOrigin(o);
                void loadElaborate(source, position, o, species);
              }}
            >
              {(Object.keys(FRAME_LABEL) as FrameOrigin[]).map((o) => (
                <option key={o} value={o}>
                  {FRAME_LABEL[o]}
                </option>
              ))}
            </select>
          </label>
        </>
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
                const src =
                  (k === "spot" || k === "elaborate") && source === GENERATE
                    ? (LIBRARY[0]?.id ?? "")
                    : source;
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
      {entry && kind !== "cantus" && kind !== "reduce" && entry.origin === "original" && (
        <p className="hint">This cantus is Punctus's own; a teacher has not reviewed it yet.</p>
      )}
    </section>
  );
}
