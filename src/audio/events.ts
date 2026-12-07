/**
 * Playback events (data model §5.5): from the sounding timeline and the tempo, so ties sound as
 * one note. Seconds exist only here. Pure.
 */
import type { Score, VoiceId } from "../model/types";
import { midi } from "../music/pitch";
import { mul, rat, toNumber, type Rational } from "../music/rational";
import { soundingTimeline, voiceLength } from "../music/timeline";

export interface PlaybackEvent {
  voiceId: VoiceId;
  midi: number;
  startSeconds: number;
  durationSeconds: number;
  velocity: number;
  /** The attacking event, so the playhead and tests can name the note. */
  eventId: string;
}

export interface Tempo {
  /** Beats per minute, counted in the metre's beat unit (a half note in 2/2). */
  beatsPerMinute: number;
}

/** Seconds per whole note at this tempo for this score's beat unit. */
export function secondsPerWhole(score: Score, tempo: Tempo): number {
  // a beat lasts 60/bpm seconds and is `beatUnit` whole notes long
  return 60 / tempo.beatsPerMinute / toNumber(score.metre.beatUnit);
}

export const toSeconds = (t: Rational, spw: number): number => toNumber(t) * spw;

export interface PlaybackScore {
  events: PlaybackEvent[];
  /** Length of the score in seconds (the loop length). */
  length: number;
  /** Seconds per bar, for the playhead. */
  barSeconds: number;
}

export function playbackEvents(score: Score, tempo: Tempo): PlaybackScore {
  const spw = secondsPerWhole(score, tempo);
  const events: PlaybackEvent[] = [];
  let end = 0;
  for (const v of score.voices) {
    end = Math.max(end, toSeconds(voiceLength(v), spw));
    for (const seg of soundingTimeline(v)) {
      if (seg.kind !== "note") continue;
      events.push({
        voiceId: v.id,
        midi: midi(seg.pitch),
        startSeconds: toSeconds(seg.start, spw),
        durationSeconds: toSeconds(seg.end, spw) - toSeconds(seg.start, spw),
        velocity: 0.8,
        eventId: seg.events[0] ?? "",
      });
    }
  }
  events.sort((a, b) => a.startSeconds - b.startSeconds || a.voiceId.localeCompare(b.voiceId));
  const bar = mul(rat(score.metre.beats), score.metre.beatUnit);
  return { events, length: end, barSeconds: toNumber(bar) * spw };
}
