import { setSound, SOUNDS, type Sound } from "../audio/sound";
import { useSound } from "./usePlayback";

/** The sound all music plays with: one choice for the whole app, saved with the settings. */
export function SoundPicker() {
  const sound = useSound();
  return (
    <label className="sound-picker">
      Sound{" "}
      <select value={sound} onChange={(e) => setSound(e.target.value as Sound)} data-testid="sound">
        {SOUNDS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
