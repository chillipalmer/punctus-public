/**
 * A hint shown beside the bars it is about (docs/interface-design.md, "Hints by the notes"): a
 * card just under the score whose pointer sits below those bars, following the score as it
 * scrolls sideways. It never covers the music, so the learner can read the hint and the notes
 * together, and on a phone it is the width of the screen with the pointer still on the bars.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import type { Layout } from "../engraving/layout";
import { scrollBehavior } from "./motion";
import { spanX } from "./ScoreView";
import type { Score } from "../model/types";

interface Props {
  /** The scrolling box around the score. */
  scroller: RefObject<HTMLElement | null>;
  layout: Layout;
  /** The bars the hint is about (1-based, inclusive; beats in a tonal exercise). */
  bars: readonly [number, number];
  score: Score;
  onClose: () => void;
  children: ReactNode;
}

/** Keeps the pointer this far from the card's corners, in pixels. */
const CARET_INSET = 18;

export function HintPopover({ scroller, layout, bars, score, onClose, children }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; caret: number } | null>(null);
  const [b0, b1] = bars;
  const { x0, x1 } = spanX(layout, score, b0, b1);
  const mid = (x0 + x1) / 2;

  // where the bars are on screen, relative to the card's own row
  useLayoutEffect(() => {
    const box = scroller.current;
    const row = wrap.current;
    if (!box || !row) return;
    const place = () => {
      const canvas = box.querySelector<HTMLElement>(".score-canvas");
      const c = card.current;
      if (!canvas || !c) return;
      const cr = canvas.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      const x = cr.left + (mid / layout.width) * cr.width - rr.left;
      const w = c.offsetWidth;
      const left = Math.max(0, Math.min(x - w / 2, rr.width - w));
      const caret = Math.max(CARET_INSET, Math.min(x - left, w - CARET_INSET));
      setPos((p) => (p && p.left === left && p.caret === caret ? p : { left, caret }));
    };
    place();
    box.addEventListener("scroll", place, { passive: true });
    const ro = new ResizeObserver(place);
    ro.observe(box);
    ro.observe(row);
    return () => {
      box.removeEventListener("scroll", place);
      ro.disconnect();
    };
  }, [scroller, layout, mid]);

  // when the hint opens on other bars: bring them, and the card, into view
  useEffect(() => {
    const box = scroller.current;
    const canvas = box?.querySelector<HTMLElement>(".score-canvas");
    if (box && canvas && box.scrollWidth > box.clientWidth) {
      const scale = canvas.offsetWidth / layout.width;
      const a = x0 * scale;
      const b = x1 * scale;
      if (a < box.scrollLeft || b > box.scrollLeft + box.clientWidth)
        box.scrollTo({ left: (a + b) / 2 - box.clientWidth / 2, behavior: scrollBehavior() });
    }
    card.current?.scrollIntoView?.({ block: "nearest", behavior: scrollBehavior() });
    // only when the bars change, not on every new layout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b0, b1]);

  const where = b0 === b1 ? `bar ${b0}` : `bars ${b0} to ${b1}`;
  return (
    <div ref={wrap} className="hint-pop-row" data-testid="hint-popover">
      <div
        ref={card}
        className="hint-pop"
        role="group"
        aria-label={`Hint about ${where}`}
        data-bars={`${b0}-${b1}`}
        style={
          pos
            ? {
                left: `${pos.left}px`,
                ["--caret" as string]: `${pos.caret}px`,
              }
            : { visibility: "hidden" }
        }
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
