/**
 * The VexFlow 5 side of the engraving adapter (notation-evaluation.md §5). It draws a score to
 * the geometry in layout.ts and reports where each notehead landed. It owns no musical state:
 * selection, slots and findings are drawn by Punctus's own overlay layer.
 */
import type { MusicEvent, Score, Voice } from "../model/types";
import { type Pitch } from "../music/pitch";
import { keySignature, signatureFifths } from "../music/scales";
import { isTernary } from "../model/ternary";
import { barOf, barWidthOf, barX, eventX, writtenOctaveShift, type Layout } from "./layout";
import { pulseGrid } from "../model/dividedLoader";
import { add, eq, mul, rat } from "../music/rational";

type VF = typeof import("vexflow/bravura").default;
let loaded: Promise<VF> | null = null;

/** Loads VexFlow with its bundled Bravura font (no network: N5), once. */
export function loadVexFlow(): Promise<VF> {
  loaded ??= import("vexflow/bravura").then(async (m) => {
    if (typeof document !== "undefined" && "fonts" in document) {
      await document.fonts.load("30px Bravura");
      await document.fonts.ready;
    }
    return m.default;
  });
  return loaded;
}

export interface NoteheadPosition {
  x: number;
  y: number;
}

export interface Drawing {
  svg: SVGSVGElement;
  /** Notehead centre per event id, in layout units. */
  noteheads: Map<string, NoteheadPosition>;
}

const VF_CLEF = {
  treble: "treble",
  "treble-8vb": "treble",
  soprano: "soprano",
  alto: "alto",
  tenor: "tenor",
  bass: "bass",
} as const;
const ACC: Record<number, string> = { [-2]: "bb", [-1]: "b", 0: "n", 1: "#", 2: "##" };
const KEY_FOR_FIFTHS: Record<number, string> = {
  0: "C",
  1: "G",
  2: "D",
  3: "A",
  4: "E",
  5: "B",
  6: "F#",
  7: "C#",
  [-1]: "F",
  [-2]: "Bb",
  [-3]: "Eb",
  [-4]: "Ab",
  [-5]: "Db",
  [-6]: "Gb",
  [-7]: "Cb",
};

/** Rests sit on the middle line of the clef. */
const MIDDLE_LINE: Record<Voice["clef"], string> = {
  treble: "b/4",
  "treble-8vb": "b/4",
  soprano: "g/4",
  alto: "c/4",
  tenor: "a/3",
  bass: "d/3",
};
const restKey = (v: Voice) => MIDDLE_LINE[v.clef];
/** A whole rest hangs from the fourth line, a third above the middle line. */
const LETTERS = "cdefgab";
function wholeRestKey(v: Voice): string {
  const [l = "b", o = "4"] = restKey(v).split("/");
  const i = LETTERS.indexOf(l) + 2;
  return `${LETTERS[i % 7]}/${Number(o) + Math.floor(i / 7)}`;
}

const keyOf = (p: Pitch, v: Voice) =>
  `${p.step.toLowerCase()}/${p.octave + writtenOctaveShift(v.clef)}`;

/** Draws the score into `host`, replacing what was there. */
export function drawScore(vf: VF, host: HTMLElement, score: Score, layout: Layout): Drawing {
  host.replaceChildren();
  const renderer = new vf.Renderer(host as HTMLDivElement, vf.Renderer.Backends.SVG);
  renderer.resize(layout.width, layout.height);
  const ctx = renderer.getContext();
  const svg = host.querySelector("svg") as SVGSVGElement;
  // scale with the page: the layout is in fixed units, the SVG fits its container
  svg.setAttribute("viewBox", `0 0 ${layout.width} ${layout.height}`);
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.style.removeProperty("width");
  svg.style.removeProperty("height");
  host.style.removeProperty("width"); // VexFlow sizes the host too
  host.style.removeProperty("height");
  svg.setAttribute("aria-hidden", "true");

  const signature = keySignature(score.frame);
  // 3:1 counts time in bars (model/ternary.ts): a third is a half note, the bar a dotted whole
  const ternary = isTernary(score);
  // the tonal stage writes its metre: a bar lasts top/bottom whole notes
  const written = score.metre.written;
  const fifths = signatureFifths(score.frame);
  const noteheads = new Map<string, NoteheadPosition>();
  const beats = score.metre.beats;
  const num = (r: { n: number; d: number }) => r.n / r.d;
  // eighths and shorter are beamed by the beat, as printed music has them, in every exercise:
  // a run of them inside one beat shares a beam; a longer note or a rest breaks the run
  const firstStaves: InstanceType<VF["Stave"]>[] = [];
  // the top line of each stave, by bar and voice, for the breath marks
  const staveTop = new Map<string, number>();

  for (let i = 0; i < layout.bars; i++) {
    const staves = score.voices.map((voice, vi) => {
      const g = layout.staves[vi];
      if (!g) throw new Error("Layout and score disagree");
      const stave = new vf.Stave(barX(layout, i), g.staveY, barWidthOf(layout, i));
      if (i === 0) {
        stave.addClef(
          VF_CLEF[voice.clef],
          "default",
          voice.clef === "treble-8vb" ? "8vb" : undefined,
        );
        if (fifths !== 0) stave.addKeySignature(KEY_FOR_FIFTHS[fifths] ?? "C");
        if (ternary) stave.addTimeSignature("3/2");
        else if (written) stave.addTimeSignature(`${written.top}/${written.bottom}`);
        firstStaves.push(stave);
      }
      if (i === layout.bars - 1) stave.setEndBarType(vf.BarlineType.END);
      stave.setContext(ctx).draw();
      staveTop.set(`${i}:${vi}`, stave.getYForLine(0));
      return stave;
    });

    score.voices.forEach((voice, vi) => {
      const stave = staves[vi];
      if (!stave) return;
      // an accidental holds to the end of the bar, so a later note on the same line and octave
      // shows its own accidental (or a natural) when it differs
      const shownAlter = new Map<string, number>();
      const triplets: { beat: number; x: number; y: number }[] = [];
      const beamGroups = new Map<string, InstanceType<VF["StaveNote"]>[]>();
      let run = 0; // counts breaks, so notes either side of a longer note or rest are not joined
      voice.events
        .filter((x) => barOf(x) === i)
        .forEach((e: MusicEvent) => {
          if (e.kind === "slot") return;
          const value = ternary
            ? (e.duration.n * 12) / e.duration.d
            : written
              ? (e.duration.n * 8 * written.top) / (e.duration.d * written.bottom)
              : (e.duration.n * 8) / e.duration.d;
          // a value that is not a whole number of sixteenths is a triplet (tonal 3:1): drawn as
          // the plain value it is two thirds of, with a 3 over the group
          const triplet = Math.abs(value * 2 - Math.round(value * 2)) > 1e-9;
          const eighths = Math.round((triplet ? (value * 3) / 2 : value) * 2) / 2;
          // fifth species adds eighths (drawn with flags, as in a vocal part) and the dotted half;
          // the tonal stage a dotted quarter, a breve for the last bar of 4/2, and in florid
          // counterpoint sixteenths and triplets
          const code =
            eighths === 0.5
              ? "16"
              : eighths === 1 || eighths === 1.5
                ? "8"
                : eighths === 2 || eighths === 3
                  ? "q"
                  : eighths === 4 || eighths === 6
                    ? "h"
                    : eighths === 16
                      ? "1/2"
                      : "w";
          const dotted = eighths === 1.5 || eighths === 3 || eighths === 6 || eighths === 12;
          const beamable = e.kind === "note" && (code === "8" || code === "16");
          if (!beamable) run++;
          if (e.kind === "rest") {
            const rest = new vf.StaveNote({
              keys: [code === "w" ? wholeRestKey(voice) : restKey(voice)],
              duration: `${code}${dotted ? "d" : ""}r`,
              clef: VF_CLEF[voice.clef],
            });
            if (dotted) vf.Dot.buildAndAttach([rest], { all: true });
            rest.setAttribute("id", `ev-${e.id}`);
            rest.setStave(stave);
            const tc = new vf.TickContext();
            tc.addTickable(rest).preFormat();
            tc.setX(eventX(layout, e) - rest.getGlyphWidth() / 2 - stave.getNoteStartX());
            rest.setContext(ctx).draw();
            return;
          }
          const note = new vf.StaveNote({
            keys: [keyOf(e.pitch, voice)],
            duration: dotted ? `${code}d` : code,
            // stems down from the middle line up, as engraved music has them
            autoStem: true,
            clef: VF_CLEF[voice.clef],
          });
          if (dotted) vf.Dot.buildAndAttach([note], { all: true });
          const line = `${e.pitch.step}${e.pitch.octave}`;
          const current = shownAlter.get(line) ?? signature[e.pitch.step];
          if (e.pitch.alter !== current)
            note.addModifier(new vf.Accidental(ACC[e.pitch.alter] ?? "n"), 0);
          shownAlter.set(line, e.pitch.alter);
          note.setAttribute("id", `ev-${e.id}`); // VexFlow prefixes it: the DOM id is vf-ev-<id>
          note.addClass(voice.editable && !e.locked ? "note-editable" : "note-locked");
          // no formatter: put each note near the layout's column, then correct it from the drawn
          // notehead so the overlay and the hit test line up exactly
          const target = eventX(layout, e);
          note.setStave(stave);
          const tc = new vf.TickContext();
          tc.addTickable(note).preFormat();
          tc.setX(target - note.getGlyphWidth() / 2 - stave.getNoteStartX());
          note.setContext(ctx).draw();
          // the note just drawn is the last element with its id: two voices of an example can
          // share event ids, and the first match would be the other voice's note
          const drawn = svg.querySelectorAll<SVGGElement>(`#vf-ev-${CSS.escape(e.id)}`);
          const group = drawn[drawn.length - 1];
          const head = group?.querySelector<SVGTextElement>(".vf-notehead text");
          const drawnX = head ? Number(head.getAttribute("x")) + note.getGlyphWidth() / 2 : target;
          if (beamable) {
            // beamed by the beat, so the note is drawn again with its beam, put where the first
            // drawing shows the head should go
            group?.remove();
            tc.setX(tc.getX() + (target - drawnX));
            const key = `${Math.floor(num(e.onset) * beats + 1e-9)}:${run}`;
            beamGroups.set(key, [...(beamGroups.get(key) ?? []), note]);
          } else if (group && Math.abs(drawnX - target) > 0.01)
            group.setAttribute("transform", `translate(${(target - drawnX).toFixed(2)} 0)`);
          noteheads.set(e.id, { x: target, y: note.getYs()[0] ?? 0 });
          if (triplet)
            triplets.push({
              beat: Math.floor(num(e.onset) * beats + 1e-9),
              x: target,
              y: note.getYs()[0] ?? 0,
            });
        });
      for (const notes of beamGroups.values()) {
        const beam = notes.length > 1 ? new vf.Beam(notes, true) : null;
        for (const n of notes) n.setContext(ctx).draw();
        beam?.setContext(ctx).draw();
      }
      drawTriplets(svg, triplets, layout, vi === 0 && score.voices.length > 1);
    });
  }

  // ties: a curve from notehead to notehead, away from the other voice (above in the upper
  // voice, below in the lower), drawn as a thin crescent as engravers do
  const NS = "http://www.w3.org/2000/svg";
  score.voices.forEach((voice, vi) => {
    const up = score.voices.length > 1 ? vi === 0 : true;
    voice.events.forEach((e, k) => {
      const next = voice.events[k + 1];
      if (e.kind !== "note" || !e.tieToNext || next?.kind !== "note") return;
      const a = noteheads.get(e.id);
      const b = noteheads.get(next.id);
      if (!a || !b) return;
      const sp = layout.space;
      const dir = up ? -1 : 1;
      const x1 = a.x + sp * 0.75;
      const x2 = b.x - sp * 0.75;
      const y = a.y + dir * sp * 0.6;
      const mx = (x1 + x2) / 2;
      const outer = y + dir * sp * 1.1;
      const inner = y + dir * sp * 0.85;
      const path = document.createElementNS(NS, "path");
      path.setAttribute(
        "d",
        `M${x1.toFixed(2)} ${y.toFixed(2)} Q${mx.toFixed(2)} ${(2 * outer - y).toFixed(2)} ${x2.toFixed(2)} ${y.toFixed(2)} ` +
          `Q${mx.toFixed(2)} ${(2 * inner - y).toFixed(2)} ${x1.toFixed(2)} ${y.toFixed(2)}Z`,
      );
      path.setAttribute("class", "tie");
      path.setAttribute("data-tie", `${e.id}-${next.id}`);
      svg.appendChild(path);
    });
  });

  drawBreathMarks(svg, score, noteheads, staveTop, layout);
  drawCantusSigns(svg, score, noteheads, staveTop, layout);

  if (firstStaves.length > 1) {
    const top = firstStaves[0] as InstanceType<VF["Stave"]>;
    const bottom = firstStaves[firstStaves.length - 1] as InstanceType<VF["Stave"]>;
    new vf.StaveConnector(top, bottom).setType("bracket").setContext(ctx).draw();
    new vf.StaveConnector(top, bottom).setType("singleLeft").setContext(ctx).draw();
  }
  return { svg, noteheads };
}

/**
 * A breath mark over the cantus after each interior phrase end (context.phrases,
 * rulebook-tonal-harmonic-rhythm.md): where a phrase inside the exercise ends on a cadence.
 */
function drawBreathMarks(
  svg: SVGSVGElement,
  score: Score,
  noteheads: ReadonlyMap<string, NoteheadPosition>,
  staveTop: ReadonlyMap<string, number>,
  layout: Layout,
): void {
  const phrases = score.context?.phrases ?? [];
  const id = score.context?.cantusVoiceId;
  const vi = score.voices.findIndex((v) => (id ? v.id === id : v.role === "cantus"));
  const voice = score.voices[vi];
  if (!phrases.length || !voice) return;
  const sp = layout.space;
  const notes = voice.events.filter((e) => e.kind !== "rest");
  for (const b of phrases) {
    const e = notes[b - 1];
    const head = e && noteheads.get(e.id);
    const top = e && staveTop.get(`${barOf(e)}:${vi}`);
    if (!e || !head || top === undefined) continue;
    const next = notes[b];
    const nextHead = next && noteheads.get(next.id);
    const x =
      nextHead && nextHead.x > head.x ? (head.x + nextHead.x) / 2 + sp * 0.6 : head.x + sp * 2;
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", x.toFixed(2));
    t.setAttribute("y", (top - sp * 0.4).toFixed(2));
    t.setAttribute("class", "breath-mark");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", (sp * 3.2).toFixed(1));
    t.setAttribute("font-weight", "bold");
    t.textContent = "’";
    svg.appendChild(t);
  }
}

/**
 * Signs over the cantus (rulebook-tonal-task-variety.md): a * over each note where the student
 * implies an altered harmony (context.marks, by note), a fermata over each note that ends a
 * chorale phrase (context.fermatas, by beat on the pulse grid).
 */
function drawCantusSigns(
  svg: SVGSVGElement,
  score: Score,
  noteheads: ReadonlyMap<string, NoteheadPosition>,
  staveTop: ReadonlyMap<string, number>,
  layout: Layout,
): void {
  const marks = score.context?.marks ?? [];
  const fermatas = score.context?.fermatas ?? [];
  if (!marks.length && !fermatas.length) return;
  const id = score.context?.cantusVoiceId;
  const vi = score.voices.findIndex((v) => (id ? v.id === id : v.role === "cantus"));
  const voice = score.voices[vi];
  if (!voice) return;
  const sp = layout.space;
  const notes = voice.events.filter((e) => e.kind === "note");
  const NS = "http://www.w3.org/2000/svg";
  const place = (e: MusicEvent | undefined) => {
    const head = e && noteheads.get(e.id);
    const top = e && staveTop.get(`${barOf(e)}:${vi}`);
    return head && top !== undefined
      ? { x: head.x, y: Math.min(top, head.y - sp) - sp * 0.8 }
      : null;
  };
  for (const b of marks) {
    const at = place(notes[b - 1]);
    if (!at) continue;
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", at.x.toFixed(2));
    t.setAttribute("y", at.y.toFixed(2));
    t.setAttribute("class", "mark-sign");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", (sp * 2.4).toFixed(1));
    t.textContent = "*";
    svg.appendChild(t);
  }
  if (fermatas.length) {
    const g = pulseGrid(score);
    const beat = mul(g.unit, rat(g.pulse));
    for (const b of fermatas) {
      const onset = add(g.start, mul(beat, rat(b - 1)));
      const at = place(notes.find((e) => eq(e.onset, onset)));
      if (!at) continue;
      const r = sp * 1.1;
      const arc = document.createElementNS(NS, "path");
      arc.setAttribute(
        "d",
        `M ${(at.x - r).toFixed(2)} ${at.y.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(at.x + r).toFixed(2)} ${at.y.toFixed(2)}`,
      );
      arc.setAttribute("class", "fermata");
      arc.setAttribute("fill", "none");
      arc.setAttribute("stroke", "currentColor");
      arc.setAttribute("stroke-width", (sp * 0.18).toFixed(2));
      svg.appendChild(arc);
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", at.x.toFixed(2));
      dot.setAttribute("cy", (at.y - sp * 0.25).toFixed(2));
      dot.setAttribute("r", (sp * 0.22).toFixed(2));
      dot.setAttribute("fill", "currentColor");
      svg.appendChild(dot);
    }
  }
}

/** A "3" over (or under, in the lower voice) each group of triplet notes in one beat. */
function drawTriplets(
  svg: SVGSVGElement,
  notes: readonly { beat: number; x: number; y: number }[],
  layout: Layout,
  above: boolean,
): void {
  const groups = new Map<number, { x: number; y: number }[]>();
  for (const n of notes) groups.set(n.beat, [...(groups.get(n.beat) ?? []), n]);
  const sp = layout.space;
  for (const g of groups.values()) {
    const xs = g.map((n) => n.x);
    const ys = g.map((n) => n.y);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    // clear of the stems: three and a half spaces past the outermost notehead
    const y = above ? Math.min(...ys) - sp * 4 : Math.max(...ys) + sp * 4.8;
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", x.toFixed(2));
    t.setAttribute("y", y.toFixed(2));
    t.setAttribute("class", "tuplet");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("font-size", (sp * 1.3).toFixed(1));
    t.setAttribute("font-style", "italic");
    t.textContent = "3";
    svg.appendChild(t);
  }
}
