import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { playbackEvents, type PlaybackScore } from "../audio/events";
import { Scheduler } from "../audio/scheduler";
import { getSound, subscribeSound, type Sound } from "../audio/sound";
import { browserTimer, gains, WebAudioOut, type VoiceMix } from "../audio/synth";
import type { Score } from "../model/types";

export interface Playback {
  playing: boolean;
  /** Playhead in bars from the start (fractional), or null when stopped. */
  playhead: number | null;
  loop: boolean;
  setLoop: (v: boolean) => void;
  bpm: number;
  setBpm: (v: number) => void;
  mix: Record<string, VoiceMix>;
  setMix: (id: string, m: Partial<VoiceMix>) => void;
  toggle: () => void;
  stop: () => void;
  /** Stops whatever is playing and plays `score` from the start (the Learn section's examples). */
  playScore: (score: Score) => void;
}

declare global {
  interface Window {
    /** Read-only view of playback for end-to-end tests and debugging. */
    __punctusAudio?: {
      log: Scheduler["log"];
      gains: Record<string, number>;
      barSeconds: number;
      position: () => number | null;
      /** The sound the last note started with. */
      sound: () => Sound | null;
    };
  }
}

/** Do two playback scores sound exactly the same? */
export function sameEvents(a: PlaybackScore, b: PlaybackScore): boolean {
  return (
    a.length === b.length &&
    a.barSeconds === b.barSeconds &&
    a.events.length === b.events.length &&
    a.events.every((e, i) => {
      const f = b.events[i];
      return (
        f !== undefined &&
        e.voiceId === f.voiceId &&
        e.midi === f.midi &&
        e.startSeconds === f.startSeconds &&
        e.durationSeconds === f.durationSeconds &&
        e.velocity === f.velocity &&
        e.eventId === f.eventId
      );
    })
  );
}

const DEFAULT_MIX: VoiceMix = { volume: 0.8, muted: false, solo: false };

/** The sound chosen for the whole app (audio/sound.ts), as React state. */
export const useSound = (): Sound => useSyncExternalStore(subscribeSound, getSound, getSound);

/**
 * Plays `score` (architecture.md §6). Changing the score or the tempo while playing swaps the
 * events in place, so the music keeps its bar; that is also how A/B comparison works.
 */
export function usePlayback(score: Score): Playback {
  const out = useRef<WebAudioOut | null>(null);
  const sched = useRef<Scheduler | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [loop, setLoopState] = useState(false);
  const [bpm, setBpm] = useState(96);
  const [mixState, setMixState] = useState<Record<string, VoiceMix>>({});
  const sound = useSound();

  const mix = useMemo(
    () => Object.fromEntries(score.voices.map((v) => [v.id, mixState[v.id] ?? DEFAULT_MIX])),
    [score.voices, mixState],
  );
  const events: PlaybackScore = useMemo(
    () => playbackEvents(score, { beatsPerMinute: bpm }),
    [score, bpm],
  );

  // the voice gains follow the mixer live, without rescheduling
  useEffect(() => {
    const g = gains(mix);
    out.current?.setGains(g);
    if (window.__punctusAudio) window.__punctusAudio.gains = g;
  }, [mix]);

  // a new score or tempo while playing: keep the place
  // (a new score that sounds the same is left alone: a swap cuts and restarts every sounding note)
  const swapped = useRef<PlaybackScore | null>(null);
  useEffect(() => {
    const s = sched.current;
    const same = swapped.current !== null && sameEvents(swapped.current, events);
    swapped.current = events;
    if (s?.playing && !same) s.swap(events);
    if (window.__punctusAudio) window.__punctusAudio.barSeconds = events.barSeconds;
  }, [events]);

  // the playhead follows the audio clock, read once per frame
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const frame = () => {
      const pos = sched.current?.position() ?? null;
      setPlayhead(pos === null ? null : pos / events.barSeconds);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, events.barSeconds]);

  // a new sound applies from the next note, once its recordings have loaded
  useEffect(() => {
    const o = out.current;
    if (!o) return;
    o.sound = sound;
    void o.load(sound);
  }, [sound]);

  useEffect(() => () => sched.current?.stop(), []);

  const ensure = (): Scheduler => {
    if (sched.current) return sched.current;
    const o = new WebAudioOut();
    o.sound = getSound();
    out.current = o;
    const s = new Scheduler(o, browserTimer, o);
    s.onEnd = () => setPlaying(false);
    sched.current = s;
    const g = gains(mix);
    o.setGains(g);
    window.__punctusAudio = {
      log: s.log,
      gains: g,
      barSeconds: events.barSeconds,
      position: () => s.position(),
      sound: () => o.lastSound,
    };
    return s;
  };

  // a start waits for the audio clock to run; a stop in the meantime cancels it
  const starting = useRef(0);
  const pending = useRef(false);

  const stop = useCallback(() => {
    starting.current++;
    pending.current = false;
    sched.current?.stop();
    setPlaying(false);
  }, []);

  const start = (ev: PlaybackScore) => {
    const s = ensure();
    const token = ++starting.current;
    pending.current = true;
    setPlaying(true);
    // Schedule only once the context is running: until then its clock stands still, and
    // notes timed from it would land late once it starts (WebKit). A sampled sound waits for its
    // recordings too, so the first notes are not the plain tone.
    const o = out.current;
    void Promise.all([Promise.resolve(o?.resume()).catch(() => undefined), o?.load(o.sound)]).then(
      () => {
        if (token !== starting.current) return;
        pending.current = false;
        s.loop = loop;
        s.play(ev);
      },
    );
  };

  const toggle = () => {
    if (sched.current?.playing || pending.current) {
      stop();
      return;
    }
    start(events);
  };

  const playScore = (other: Score) => {
    stop();
    start(playbackEvents(other, { beatsPerMinute: bpm }));
  };

  const setLoop = (v: boolean) => {
    setLoopState(v);
    if (sched.current) sched.current.loop = v;
  };

  const setMix = (id: string, m: Partial<VoiceMix>) =>
    setMixState((prev) => ({ ...prev, [id]: { ...(prev[id] ?? DEFAULT_MIX), ...m } }));

  return {
    playing,
    playhead: playing ? playhead : null,
    loop,
    setLoop,
    bpm,
    setBpm,
    mix,
    setMix,
    toggle,
    stop,
    playScore,
  };
}
