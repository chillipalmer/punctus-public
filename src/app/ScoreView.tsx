import { followScroll, sidewaysScroller } from "./follow";
import { scrollBehavior } from "./motion";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  barOf,
  barWidthOf,
  barX,
  eventAt,
  eventBox,
  eventX,
  hitTest,
  edgeX,
  timeX,
  pitchForY,
  yForPitch,
  type Layout,
} from "../engraving/layout";
import { drawScore, loadVexFlow, type NoteheadPosition } from "../engraving/vexflow";
import type { Finding, Severity } from "../counterpoint/types";
import { noteMarks } from "../feedback/feedback";
import type { MusicEvent, NoteRef, Score } from "../model/types";
import { interval, motion } from "../music/intervals";
import { pitch as makePitch, type Pitch } from "../music/pitch";
import { keySignature } from "../music/scales";
import type { PinOption } from "../counterpoint/tonal/score";
import { melodyParts } from "../counterpoint/tonal/melodyScore";

interface Props {
  score: Score;
  layout: Layout;
  selection: NoteRef | null;
  preview: { ref: NoteRef; pitch: Pitch } | null;
  onSelect: (ref: NoteRef) => void;
  onPreview: (p: { ref: NoteRef; pitch: Pitch } | null) => void;
  onCommit: (ref: NoteRef, pitch: Pitch) => void;
  /** Findings to mark on the score (already filtered by mode), their lane rows, and the one in focus. */
  findings?: readonly Finding[];
  rows?: ReadonlyMap<string, number>;
  /** Numbers shown in the markers, matching the feedback list. */
  numbers?: ReadonlyMap<string, number>;
  focused?: string | null;
  onFocusFinding?: (id: string) => void;
  showIntervals?: boolean;
  showMotion?: boolean;
  /** Bars from the start (fractional) while playing. */
  playhead?: number | null;
  /** Shows the score without accepting edits (version B in a comparison). */
  readOnly?: boolean;
  /** Bars (1-based) a musical-shape observation points at, shaded on the counterpoint staff. */
  shapeBars?: readonly number[];
  /** A tonal exercise: the implied harmony under the staves, and the student's pins. */
  harmony?: HarmonyRow;
}

export interface HarmonyRow {
  /** The numeral per beat (null: nothing to show yet). */
  labels: readonly (string | null)[];
  /** The student's pinned numeral per beat. */
  pins: readonly (string | null)[];
  options: (beat: number) => PinOption[];
  onPin: (beat: number, label: string | null) => void;
  /** The cantus event that carries each beat's numeral, where beats hold several (divided activity). */
  beats?: readonly MusicEvent[];
  /** The harmony is given (divided activity keeps the basis's chords): nothing to pin. */
  fixed?: boolean;
  /** The row holds the student's labels for the ties (rulebook-tonal-suspensions.md §2), not
   * numerals: a compact menu, worded for labels. */
  tieLabels?: boolean;
}

/** The horizontal extent of bars b0 to b1 (1-based, inclusive), in layout units. */
export function barSpanX(layout: Layout, b0: number, b1: number): { x0: number; x1: number } {
  const x0 = b0 === 1 ? edgeX(layout, 0) : barX(layout, b0 - 1);
  const x1 = barX(layout, b1 - 1) + barWidthOf(layout, b1 - 1);
  return { x0, x1 };
}

/**
 * The horizontal extent of a finding's bars; in a tonal exercise its numbers count beats (one note
 * each), so the extent runs from the first note's start to the last note's end.
 */
export function spanX(
  layout: Layout,
  score: Score,
  b0: number,
  b1: number,
): { x0: number; x1: number } {
  const at = (t: number) => edgeX(layout, t);
  if (score.context?.melody !== undefined) {
    // a single melodic line: the numbers count struck notes, each with the events tied to it
    const notes = melodyParts(score)?.notes ?? [];
    const a = notes[b0 - 1]?.events[0];
    const last = notes[b1 - 1]?.events;
    const b = last?.[last.length - 1];
    if (a && b)
      return {
        x0: at(a.onset.n / a.onset.d),
        x1: at(b.onset.n / b.onset.d + b.duration.n / b.duration.d),
      };
  }
  if (
    layout.harmonyY !== undefined ||
    (score.frame.kind === "key" && (score.context?.species ?? 1) === 1)
  ) {
    const evs = score.voices.find((v) => v.role === "cantus")?.events ?? [];
    const a = evs[b0 - 1];
    const b = evs[b1 - 1];
    if (a && b)
      return {
        x0: at(a.onset.n / a.onset.d),
        x1: at(b.onset.n / b.onset.d + b.duration.n / b.duration.d),
      };
  }
  return barSpanX(layout, b0, b1);
}

/** Height of one marker row, in staff spaces. */
export const MARKER_ROW = 2.4;

const MOTION_ABBR: Record<string, string> = {
  contrary: "con",
  similar: "sim",
  parallel: "par",
  oblique: "obl",
  static: "—",
};

interface Drag {
  ref: NoteRef;
  pointerId: number;
  startY: number;
  /** The note's pitch when the drag began; null for an empty bar. */
  original: Pitch | null;
  current: Pitch | null;
}

/** The engraved score (VexFlow) with Punctus's own overlay layer on top for slots, selection and pointer input. */
export function ScoreView({
  score,
  layout,
  selection,
  preview,
  onSelect,
  onPreview,
  onCommit,
  findings = [],
  rows = new Map(),
  numbers = new Map(),
  focused = null,
  onFocusFinding,
  showIntervals = false,
  showMotion = false,
  playhead = null,
  readOnly = false,
  shapeBars = [],
  harmony,
}: Props) {
  const [pinMenu, setPinMenu] = useState<number | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const overlay = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [heads, setHeads] = useState<Map<string, NoteheadPosition>>(new Map());
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    let cancelled = false;
    void loadVexFlow().then((vf) => {
      if (cancelled || !host.current) return;
      const d = drawScore(vf, host.current, score, layout);
      setHeads(d.noteheads);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [score, layout]);

  // keep the selected bar in view when the score is wider than the screen
  useEffect(() => {
    const scroller = host.current?.parentElement?.parentElement;
    if (!scroller || !selection) return;
    const voice = score.voices.find((v) => v.id === selection.voiceId);
    const ev = voice?.events.find((e) => e.id === selection.eventId);
    if (!ev || scroller.scrollWidth <= scroller.clientWidth) return;
    const scale = scroller.scrollWidth / layout.width;
    const x = eventX(layout, ev) * scale;
    if (x < scroller.scrollLeft + 40 || x > scroller.scrollLeft + scroller.clientWidth - 40) {
      scroller.scrollTo({ left: x - scroller.clientWidth / 2, behavior: scrollBehavior() });
    }
  }, [selection, score, layout]);

  // while playing, the view follows the playhead (follow.ts); scrolling the score by hand stops
  // that until the next play, so the student can look elsewhere without being pulled back
  const playing = playhead !== null;
  const follow = useRef<{ manual: boolean; target: number | null }>({
    manual: false,
    target: null,
  });
  useEffect(() => {
    follow.current = { manual: false, target: null };
    const scroller = playing ? sidewaysScroller(host.current) : null;
    if (!scroller) return;
    const byHand = () => {
      follow.current.manual = true;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) byHand();
    };
    // a press on the box itself is on its scroll bar; a press on the score is a note
    const onPointer = (e: PointerEvent) => {
      if (e.target === scroller) byHand();
    };
    // keys that move the view or the selection (Space only plays or stops)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Spacebar") byHand();
    };
    scroller.addEventListener("wheel", onWheel, { passive: true });
    scroller.addEventListener("touchstart", byHand, { passive: true });
    scroller.addEventListener("pointerdown", onPointer);
    scroller.addEventListener("keydown", onKey);
    return () => {
      scroller.removeEventListener("wheel", onWheel);
      scroller.removeEventListener("touchstart", byHand);
      scroller.removeEventListener("pointerdown", onPointer);
      scroller.removeEventListener("keydown", onKey);
    };
  }, [playing]);

  useEffect(() => {
    if (playhead === null || follow.current.manual) return;
    const svg = overlay.current;
    const scroller = sidewaysScroller(host.current);
    if (!svg || !scroller || scroller.scrollWidth <= scroller.clientWidth) return;
    const box = svg.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    const lx = timeX(layout, playhead);
    const x =
      box.left -
      view.left -
      scroller.clientLeft +
      scroller.scrollLeft +
      (lx / layout.width) * box.width;
    // while a smooth scroll is on its way, judge from where it is going
    const f = follow.current;
    if (f.target !== null && Math.abs(scroller.scrollLeft - f.target) < 1) f.target = null;
    const left = followScroll(
      x,
      f.target ?? scroller.scrollLeft,
      scroller.clientWidth,
      scroller.scrollWidth,
    );
    if (left === null || left === f.target) return;
    f.target = left;
    scroller.scrollTo({ left, behavior: scrollBehavior() });
  }, [playhead, layout]);

  const toLayout = (e: ReactPointerEvent): { x: number; y: number } | null => {
    const svg = overlay.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const signature = keySignature(score.frame);
  const spell = (p: Pitch, original: Pitch | null): Pitch =>
    original && original.step === p.step
      ? original
      : makePitch(p.step, signature[p.step], p.octave);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const pt = toLayout(e);
    const hit = pt && hitTest(layout, pt.x, pt.y);
    if (!pt || !hit) return;
    const voice = score.voices.find((v) => v.id === hit.voiceId);
    const event = voice ? eventAt(voice.events, hit.time) : undefined;
    if (!voice || !event) return;
    const ref = { voiceId: voice.id, eventId: event.id };
    onSelect(ref);
    if (!voice.editable || event.locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    const original = event.kind === "note" ? event.pitch : null;
    // an empty bar is filled where it is touched; a note moves only once it is dragged
    const current = original ? null : spell(hit.pitch, null);
    drag.current = { ref, pointerId: e.pointerId, startY: pt.y, original, current };
    if (current) onPreview({ ref, pitch: current });
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    const pt = toLayout(e);
    if (!d || d.pointerId !== e.pointerId || !pt) return;
    if (d.original && !d.current && Math.abs(pt.y - d.startY) < layout.space / 2) return;
    const vi = score.voices.findIndex((v) => v.id === d.ref.voiceId);
    const staff = layout.staves[vi];
    if (!staff) return;
    const p = spell(pitchForY(staff, layout.space, pt.y), d.original);
    if (!d.current || p.step !== d.current.step || p.octave !== d.current.octave) {
      d.current = p;
      onPreview({ ref: d.ref, pitch: p });
    }
  };

  const finish = (e: ReactPointerEvent<SVGSVGElement>, commit: boolean) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    onPreview(null);
    if (commit && d.current) onCommit(d.ref, d.current);
  };

  // overlay geometry
  const slots: { key: string; x: number; y: number; w: number; h: number }[] = [];
  score.voices.forEach((v, vi) => {
    const g = layout.staves[vi];
    if (!g || !v.editable) return;
    v.events.forEach((ev) => {
      if (ev.kind !== "slot") return;
      slots.push({
        key: ev.id,
        x: eventX(layout, ev) - layout.space * 1.2,
        y: g.topLineY + layout.space * 0.5,
        w: layout.space * 2.4,
        h: layout.space * 3,
      });
    });
  });
  let sel: { x: number; y: number; w: number; h: number } | null = null;
  if (selection) {
    const vi = score.voices.findIndex((v) => v.id === selection.voiceId);
    const ev = score.voices[vi]?.events.find((e) => e.id === selection.eventId);
    const g = layout.staves[vi];
    if (g && ev) {
      const box = eventBox(layout, ev);
      sel = {
        x: box.x + 2,
        y: g.topLineY - layout.space * 2.5,
        w: box.w - 4,
        h: layout.space * 9,
      };
    }
  }
  // where the layout expects each notehead: an end-to-end test checks VexFlow put them there
  const anchors = score.voices.flatMap((v, vi) => {
    const g = layout.staves[vi];
    return g
      ? v.events.flatMap((ev) =>
          ev.kind === "note"
            ? [{ key: ev.id, x: eventX(layout, ev), y: yForPitch(g, layout.space, ev.pitch) }]
            : [],
        )
      : [];
  });
  let ghost: { x: number; y: number } | null = null;
  if (preview) {
    const vi = score.voices.findIndex((v) => v.id === preview.ref.voiceId);
    const ev = score.voices[vi]?.events.find((e) => e.id === preview.ref.eventId);
    const g = layout.staves[vi];
    if (g && ev)
      ghost = {
        x: heads.get(preview.ref.eventId)?.x ?? eventX(layout, ev),
        y: yForPitch(g, layout.space, preview.pitch),
      };
  }

  // feedback geometry
  const sp = layout.space;
  const tonal = layout.harmonyY !== undefined;
  const barSpan = (b0: number, b1: number) => spanX(layout, score, b0, b1);
  const notePos = new Map(anchors.map((a) => [a.key, a]));
  const rings = [...noteMarks(findings)].flatMap(([id, sev]) => {
    const a = notePos.get(id);
    return a ? [{ id, sev, x: a.x, y: a.y }] : [];
  });
  const focus = findings.find((f) => f.id === focused) ?? null;
  const bands = focus
    ? focus.span.voices.flatMap((vid) => {
        const g = layout.staves.find((st) => st.voiceId === vid);
        if (!g) return [];
        const { x0, x1 } = barSpan(focus.bars[0], focus.bars[1]);
        return [{ key: vid, x: x0 + 2, y: g.topLineY - sp * 2, w: x1 - x0 - 4, h: sp * 8 }];
      })
    : [];
  const cantus =
    score.voices.find((v) => v.role === "cantus") ??
    (score.context?.melody !== undefined ? score.voices[0] : undefined);
  const cpt = score.voices.find((v) => v.role === "counterpoint");
  // musical-shape bars: neutral bands on the counterpoint staff, one per run of adjacent bars
  const shapeStaff = layout.staves.find((st) => st.voiceId === cpt?.id);
  const shapeRuns: [number, number][] = [];
  for (const b of [...new Set(shapeBars)].sort((x, y) => x - y)) {
    const last = shapeRuns[shapeRuns.length - 1];
    if (last && b === last[1] + 1) last[1] = b;
    else shapeRuns.push([b, b]);
  }
  const shapeBands = shapeStaff
    ? shapeRuns.map(([b0, b1]) => {
        const { x0, x1 } = barSpan(b0, b1);
        return {
          key: `${b0}-${b1}`,
          x: x0 + 2,
          y: shapeStaff.topLineY - sp * 2,
          w: x1 - x0 - 4,
          h: sp * 8,
        };
      })
    : [];
  const midY = layout.splits[0] ?? layout.footerY;
  const figures: { key: string; x: number; y: number; text: string }[] = [];
  if (cantus && cpt && (showIntervals || showMotion)) {
    // the cantus note sounding with each counterpoint note (one whole note per bar)
    const against = (e: (typeof cpt.events)[number]) =>
      eventAt(cantus.events, e.onset.n / e.onset.d + 1e-6);
    cpt.events.forEach((e, k) => {
      const c = against(e);
      if (e.kind !== "note" || c?.kind !== "note") return;
      if (showIntervals)
        figures.push({
          key: `i${e.id}`,
          x: eventX(layout, e),
          y: midY,
          text: String(interval(e.pitch, c.pitch).size),
        });
      // motion is judged where the cantus moves: across the bar line
      const e2 = cpt.events[k + 1];
      const c2 = e2 ? against(e2) : undefined;
      if (showMotion && e2?.kind === "note" && c2?.kind === "note" && c2 !== c)
        figures.push({
          key: `m${e.id}`,
          x: tonal ? (eventX(layout, e) + eventX(layout, e2)) / 2 : barX(layout, barOf(e2)),
          y: midY + (showIntervals ? sp * 1.6 : 0),
          text: MOTION_ABBR[motion(c.pitch, e.pitch, c2.pitch, e2.pitch)] ?? "",
        });
    });
  }
  const markers = findings.map((f) => {
    const { x0, x1 } = barSpan(f.bars[0], f.bars[1]);
    const row = rows.get(f.id) ?? 0;
    const y = layout.footerY + sp * (MARKER_ROW * row + MARKER_ROW / 2 + 0.3);
    const cx = f.bars[0] === f.bars[1] ? (x0 + x1) / 2 - sp * 0.6 : x0 + sp * 1.2;
    return { f, x0: x0 + 4, x1: x1 - 4, y, cx, n: numbers.get(f.id) ?? 0 };
  });
  const shape = (sev: Severity, x: number, y: number, r: number) => {
    if (sev === "error") return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} />;
    if (sev === "warning")
      return (
        <polygon
          points={`${x},${y - r * 1.2} ${x + r * 1.15},${y + r * 0.85} ${x - r * 1.15},${y + r * 0.85}`}
        />
      );
    return <circle cx={x} cy={y} r={r} />;
  };

  return (
    <div
      className="score-canvas"
      style={{ ["--score-w" as string]: `${layout.width}` }}
      data-ready={ready ? "true" : "false"}
    >
      <svg
        className="score-underlay"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        aria-hidden="true"
      >
        {sel && (
          <rect className="selection" x={sel.x} y={sel.y} width={sel.w} height={sel.h} rx={6} />
        )}
        {shapeBands.map((b) => (
          <rect
            key={`shape-${b.key}`}
            className="shape-band"
            data-testid="shape-band"
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={6}
          />
        ))}
        {focus &&
          bands.map((b) => (
            <rect
              key={b.key}
              className={`focus-band sev-${focus.severity}`}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx={6}
            />
          ))}
      </svg>
      <div ref={host} className="score-engraving" />
      <svg
        ref={overlay}
        className="score-overlay"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finish(e, true)}
        onPointerCancel={(e) => finish(e, false)}
        data-testid="score-overlay"
      >
        {slots.map((s) => (
          <rect
            key={s.key}
            className="slot"
            data-slot={s.key}
            x={s.x}
            y={s.y}
            width={s.w}
            height={s.h}
            rx={4}
          />
        ))}
        {rings.map((r) => (
          <circle
            key={`ring-${r.id}`}
            className={`ring sev-${r.sev}`}
            data-ring={r.id}
            data-severity={r.sev}
            cx={r.x}
            cy={r.y}
            r={sp * 1.15}
          />
        ))}
        {figures.map((t) => (
          <text key={t.key} className="figure" x={t.x} y={t.y} dy="0.35em" textAnchor="middle">
            {t.text}
          </text>
        ))}
        {markers.map(({ f, x0, x1, y, cx, n }) => (
          <g
            key={f.id}
            className={`marker sev-${f.severity}${f.id === focused ? " focused" : ""}`}
            data-marker={f.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              onFocusFinding?.(f.id);
            }}
          >
            <rect
              className="marker-hit"
              x={x0}
              y={y - sp}
              width={Math.max(x1 - x0, sp * 2.4)}
              height={sp * 2}
            />
            {f.bars[0] !== f.bars[1] && (
              <line x1={Math.min(cx + sp * 2.4, x1)} x2={x1} y1={y} y2={y} />
            )}
            <g className="marker-shape">{shape(f.severity, cx, y, sp * 0.7)}</g>
            <text x={cx + sp * 1.1} y={y} dy="0.35em">
              {n}
            </text>
          </g>
        ))}
        {anchors.map((a) => (
          <circle key={a.key} className="anchor" data-anchor={a.key} cx={a.x} cy={a.y} r={1} />
        ))}
        {playhead !== null && layout.staves.length > 0 && (
          <line
            className="playhead"
            data-testid="playhead"
            data-bar={Math.floor(playhead) + 1}
            x1={timeX(layout, playhead)}
            x2={timeX(layout, playhead)}
            y1={(layout.staves[0]?.topLineY ?? 0) - sp * 2}
            y2={(layout.staves[layout.staves.length - 1]?.topLineY ?? 0) + sp * 6}
          />
        )}
        {ghost && (
          <ellipse
            className="ghost"
            cx={ghost.x}
            cy={ghost.y}
            rx={layout.space * 0.9}
            ry={layout.space * 0.55}
          />
        )}
      </svg>
      {harmony && layout.harmonyY !== undefined && cantus && (
        <div
          className="harmony-row"
          role="group"
          aria-label="Implied harmony"
          data-testid="harmony-row"
        >
          {(harmony.beats ?? cantus.events).map((e, i) => {
            const text = harmony.labels[i] ?? null;
            const pin = harmony.pins[i] ?? null;
            if (text === null && pin === null) return null;
            const left = (eventX(layout, e) / layout.width) * 100;
            const top = ((layout.harmonyY as number) / layout.height) * 100;
            const open = pinMenu === i;
            const options = open ? harmony.options(i) : [];
            return (
              <div key={e.id} className="numeral-slot" style={{ left: `${left}%`, top: `${top}%` }}>
                <button
                  type="button"
                  className={`numeral${pin ? " pinned" : ""}${text === "?" ? " unread" : ""}`}
                  data-testid="numeral"
                  data-beat={i + 1}
                  aria-expanded={open}
                  aria-label={
                    harmony.tieLabels
                      ? `Beat ${i + 1}: ${pin ? `your label ${pin}` : "not labelled yet"}. Label the tie`
                      : `Beat ${i + 1}: ${text === "?" ? "no chord" : text || pin || "not named yet"}${pin ? `, your pinned ${pin}` : ""}${harmony.fixed ? ", the setting's chord" : ". Choose a chord"}`
                  }
                  disabled={readOnly || harmony.fixed}
                  onClick={() => setPinMenu(open ? null : i)}
                >
                  {harmony.tieLabels ? pin || "?" : numeralText(text || pin || "")}
                </button>
                {open && (
                  <div
                    className={`pin-menu${harmony.tieLabels ? " compact" : ""}`}
                    role="menu"
                    data-testid="pin-menu"
                    onKeyDown={(ev) => {
                      if (ev.key === "Escape") setPinMenu(null);
                    }}
                  >
                    <p className="eyebrow">
                      Beat {i + 1}: {harmony.tieLabels ? "the tie is" : "hear it as"}
                    </p>
                    {options.length === 0 && <p className="hint">No chord holds both notes.</p>}
                    {options.map((o) => (
                      <button
                        key={o.label}
                        type="button"
                        role="menuitemradio"
                        aria-checked={pin === o.label}
                        data-testid="pin-option"
                        onClick={() => {
                          harmony.onPin(i, o.label);
                          setPinMenu(null);
                        }}
                      >
                        <span className="numeral-text">{numeralText(o.label)}</span>
                        {o.note && !harmony.tieLabels && <span className="pin-note">{o.note}</span>}
                        {pin === o.label && !harmony.tieLabels && (
                          <span className="pin-note">pinned</span>
                        )}
                      </button>
                    ))}
                    {pin && (
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="unpin"
                        onClick={() => {
                          harmony.onPin(i, null);
                          setPinMenu(null);
                        }}
                      >
                        {harmony.tieLabels ? "Clear the label" : "Unpin: let Punctus read it"}
                      </button>
                    )}
                    <button type="button" role="menuitem" onClick={() => setPinMenu(null)}>
                      Close
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * "V65" as figures: the inversion digits set apart, so I64 reads as I with 6 over 4. In a
 * modulating exercise a key name leads the beat where a key begins ("G: V"), and a pivot stacks
 * its two readings, the old key's over the new one's ("I" over "G: IV"), as Kennan prints Ex.6.
 */
function numeralText(label: string): React.ReactNode {
  const pivot = /^([^=:]+)=([^:]+): (.+)$/.exec(label);
  if (pivot)
    return (
      <span className="pivot-stack" data-testid="pivot">
        <span>{numeralText(pivot[1] as string)}</span>
        <span>
          <span className="key-label">{pivot[2]}:</span>
          {numeralText(pivot[3] as string)}
        </span>
      </span>
    );
  const keyed = /^([^:=]+): (.+)$/.exec(label);
  if (keyed)
    return (
      <>
        <span className="key-label">{keyed[1]}:</span>
        {numeralText(keyed[2] as string)}
      </>
    );
  const m = /^([ivIV]+°?)(\d*)$/.exec(label);
  if (!m) return label;
  const [, name, fig = ""] = m;
  if (fig.length === 2)
    return (
      <>
        {name}
        <span className="fig-stack">
          <sup>{fig[0]}</sup>
          <sub>{fig[1]}</sub>
        </span>
      </>
    );
  return (
    <>
      {name}
      {fig && <sup>{fig}</sup>}
    </>
  );
}
