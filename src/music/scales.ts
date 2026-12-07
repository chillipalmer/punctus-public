/**
 * Modes, keys and signatures (data model §2.4). Membership judgements (what counts as
 * chromatic, when a raised seventh is allowed) belong to the rules, not here.
 */
import type { TonalFrame } from "../model/types";
import { STEPS, stepIndex, type Alter, type Pitch, type Step } from "./pitch";

/** Alteration of each step under the frame's signature. */
export type Signature = Readonly<Record<Step, Alter>>;

const NATURALS: Signature = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
const SHARP_ORDER: Step[] = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER: Step[] = [...SHARP_ORDER].reverse();

/** Number of sharps (positive) or flats (negative) of a major key on the given tonic. */
function majorFifths(tonic: Step, alter: number): number {
  // C=0, G=1, D=2, A=3, E=4, B=5, F=-1; each sharp on the tonic adds 7, each flat subtracts 7
  const base: Record<Step, number> = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
  return base[tonic] + 7 * alter;
}

function signatureFromFifths(fifths: number): Signature {
  if (Math.abs(fifths) > 7) throw new RangeError(`No signature with ${fifths} fifths`);
  const sig: Record<Step, Alter> = { ...NATURALS };
  const order = fifths >= 0 ? SHARP_ORDER : FLAT_ORDER;
  for (const s of order.slice(0, Math.abs(fifths))) sig[s] = fifths >= 0 ? 1 : -1;
  return sig;
}

/** Fifths in the signature: mode frames are 0 or −1 (one flat, Jeppesen p.107). */
export function signatureFifths(frame: TonalFrame): number {
  switch (frame.kind) {
    case "mode":
      return frame.transposition;
    case "key":
      return majorFifths(frame.tonic, frame.tonicAlter) - (frame.quality === "minor" ? 3 : 0);
    case "none":
      return 0;
  }
}

export const keySignature = (frame: TonalFrame): Signature =>
  signatureFromFifths(signatureFifths(frame));

/**
 * The final (or tonic) as written. A one-flat transposed mode moves the final down a fifth
 * (up a fourth): D dorian on G, with B♭ in the signature.
 */
export function finalOf(frame: TonalFrame): { step: Step; alter: Alter } | null {
  switch (frame.kind) {
    case "mode": {
      const step =
        frame.transposition === 0 ? frame.final : (STEPS[(stepIndex(frame.final) + 3) % 7] as Step);
      return { step, alter: keySignature(frame)[step] };
    }
    case "key":
      return { step: frame.tonic, alter: frame.tonicAlter };
    case "none":
      return null;
  }
}

/** Scale degree 1–7 of a pitch relative to the final or tonic, by letter (spelling decides). */
export function degree(p: Pitch, frame: TonalFrame): number | null {
  const f = finalOf(frame);
  if (!f) return null;
  return ((stepIndex(p.step) - stepIndex(f.step) + 7) % 7) + 1;
}

/** True when the pitch carries exactly the signature's alteration for its letter (diatonic to the frame). */
export const inSignature = (p: Pitch, frame: TonalFrame): boolean =>
  keySignature(frame)[p.step] === p.alter;
