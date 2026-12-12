/**
 * Keeping the playhead in view while the score plays (a score wider than its box scrolls
 * sideways). The view turns like a page: it stays still while the playhead crosses it, and once
 * the playhead nears the right edge (or is out of view, as after a loop back to the start) it
 * moves so the playhead sits near the left edge again, with the bars to come in view.
 */

/** Past this share of the visible width the view moves on. */
export const TURN_AT = 0.8;
/** Where the playhead lands after a turn, as a share of the visible width. */
export const LAND_AT = 0.15;

/**
 * The new scroll position for a playhead at `x` (pixels from the left of the scrolled content),
 * or null when the view can stay where it is.
 */
export function followScroll(
  x: number,
  viewLeft: number,
  viewWidth: number,
  contentWidth: number,
): number | null {
  if (contentWidth <= viewWidth || viewWidth <= 0) return null;
  const rel = x - viewLeft;
  if (rel >= 0 && rel <= viewWidth * TURN_AT) return null;
  const max = contentWidth - viewWidth;
  const left = Math.round(Math.min(max, Math.max(0, x - viewWidth * LAND_AT)));
  return Math.abs(left - viewLeft) < 1 ? null : left;
}

/** The nearest ancestor of `el` that scrolls sideways. */
export function sidewaysScroller(el: Element | null): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX;
    if (o === "auto" || o === "scroll") return p;
  }
  return null;
}
