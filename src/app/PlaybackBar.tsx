import type { Voice } from "../model/types";
import { SoundPicker } from "./SoundPicker";
import type { Playback } from "./usePlayback";

interface Props {
  player: Playback;
  /** What the tempo counts: "half notes", or the written metre's beat ("quarter notes"). */
  beatName?: string;
  voices: readonly Voice[];
  /** Whether a version B has been kept for comparison. */
  kept: boolean;
  hear: "A" | "B";
  onKeep: () => void;
  onHear: (v: "A" | "B") => void;
}

/** Play, stop, loop, tempo, the sound, the per-voice mixer and A/B comparison (Brief §18, AC6). */
export function PlaybackBar({
  player,
  voices,
  kept,
  hear,
  onKeep,
  onHear,
  beatName = "half notes",
}: Props) {
  return (
    <section className="playback" aria-label="Playback">
      <div className="playback-main">
        <button
          type="button"
          className="play primary"
          onClick={player.toggle}
          aria-pressed={player.playing}
          data-testid="play"
        >
          {player.playing ? "■ Stop" : "▶ Play"}
        </button>
        <label className="chip">
          <input
            type="checkbox"
            checked={player.loop}
            onChange={(e) => player.setLoop(e.target.checked)}
          />{" "}
          Loop
        </label>
        <label className="tempo">
          Tempo{" "}
          <input
            type="range"
            min={40}
            max={200}
            step={4}
            value={player.bpm}
            onChange={(e) => player.setBpm(Number(e.target.value))}
            aria-valuetext={`${player.bpm} ${beatName} per minute`}
          />{" "}
          <output>
            {player.bpm} {beatName} a minute
          </output>
        </label>
        <SoundPicker />
      </div>

      <details className="playback-more">
        <summary>Voices and comparison</summary>
        <div className="mixer">
          {voices.map((v) => {
            const m = player.mix[v.id];
            if (!m) return null;
            return (
              <fieldset key={v.id} className="channel">
                <legend>{v.name}</legend>
                <label>
                  Volume{" "}
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={m.volume}
                    onChange={(e) => player.setMix(v.id, { volume: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={m.muted}
                    onChange={(e) => player.setMix(v.id, { muted: e.target.checked })}
                  />{" "}
                  Mute {v.name.toLowerCase()}
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={m.solo}
                    onChange={(e) => player.setMix(v.id, { solo: e.target.checked })}
                  />{" "}
                  Solo {v.name.toLowerCase()}
                </label>
              </fieldset>
            );
          })}
        </div>
        <div className="compare">
          <button type="button" onClick={onKeep}>
            Keep this version as B
          </button>
          <fieldset className="ab" disabled={!kept}>
            <legend className="visually-hidden">Hear version</legend>
            <label>
              <input type="radio" name="hear" checked={hear === "A"} onChange={() => onHear("A")} />{" "}
              A: your current version
            </label>
            <label>
              <input type="radio" name="hear" checked={hear === "B"} onChange={() => onHear("B")} />{" "}
              B: the kept version
            </label>
          </fieldset>
        </div>
        <p className="hint">
          Keep a version, change some notes, then switch between A and B while it plays: the music
          keeps its place and tempo.
        </p>
      </details>
    </section>
  );
}
