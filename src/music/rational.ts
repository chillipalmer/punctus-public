/**
 * Exact rational numbers for musical time (data model D2).
 * Time is measured in whole notes from the start of the score; floating point never touches it.
 * Every value is kept reduced with a positive denominator, so structural equality is value equality.
 */
export interface Rational {
  readonly n: number;
  readonly d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function checkSafe(x: number): number {
  if (!Number.isSafeInteger(x)) throw new RangeError(`Rational overflow or non-integer: ${x}`);
  return x;
}

/** Builds a reduced rational. Throws on a zero denominator or a non-integer part. */
export function rat(n: number, d = 1): Rational {
  checkSafe(n);
  checkSafe(d);
  if (d === 0) throw new RangeError("Rational with zero denominator");
  const g = gcd(n, d) || 1;
  const sign = d < 0 ? -1 : 1;
  // `+ 0` turns -0 into 0 so that equal values are also structurally equal
  return { n: (sign * n) / g + 0, d: (sign * d) / g };
}

export const ZERO: Rational = rat(0);
export const ONE: Rational = rat(1);

export const add = (a: Rational, b: Rational): Rational =>
  rat(checkSafe(a.n * b.d + b.n * a.d), checkSafe(a.d * b.d));
export const sub = (a: Rational, b: Rational): Rational =>
  rat(checkSafe(a.n * b.d - b.n * a.d), checkSafe(a.d * b.d));
export const mul = (a: Rational, b: Rational): Rational =>
  rat(checkSafe(a.n * b.n), checkSafe(a.d * b.d));
export function div(a: Rational, b: Rational): Rational {
  if (b.n === 0) throw new RangeError("Division by zero");
  return rat(checkSafe(a.n * b.d), checkSafe(a.d * b.n));
}

/** -1, 0 or 1. */
export const cmp = (a: Rational, b: Rational): -1 | 0 | 1 => {
  const x = a.n * b.d - b.n * a.d;
  return x < 0 ? -1 : x > 0 ? 1 : 0;
};
export const eq = (a: Rational, b: Rational): boolean => a.n === b.n && a.d === b.d;
export const lt = (a: Rational, b: Rational): boolean => cmp(a, b) < 0;
export const le = (a: Rational, b: Rational): boolean => cmp(a, b) <= 0;
export const isPositive = (a: Rational): boolean => a.n > 0;
export const min = (a: Rational, b: Rational): Rational => (le(a, b) ? a : b);
export const max = (a: Rational, b: Rational): Rational => (le(a, b) ? b : a);

/** True when the object is a well-formed, reduced rational. */
export function isReduced(a: Rational): boolean {
  if (!Number.isSafeInteger(a.n) || !Number.isSafeInteger(a.d) || a.d <= 0) return false;
  return a.n === 0 ? a.d === 1 : gcd(a.n, a.d) === 1;
}

/** For display and audio only (seconds are derived, data model §5.5). */
export const toNumber = (a: Rational): number => a.n / a.d;
export const toString = (a: Rational): string => (a.d === 1 ? `${a.n}` : `${a.n}/${a.d}`);
