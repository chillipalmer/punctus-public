import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  add,
  cmp,
  div,
  eq,
  isReduced,
  lt,
  mul,
  ONE,
  rat,
  sub,
  toString,
  ZERO,
  type Rational,
} from "./rational";

const small = fc.integer({ min: -1000, max: 1000 });
const arbRat: fc.Arbitrary<Rational> = fc
  .tuple(small, fc.integer({ min: 1, max: 1000 }), fc.boolean())
  .map(([n, d, neg]) => rat(n, neg ? -d : d));

describe("rational", () => {
  it("reduces and normalises the sign", () => {
    expect(rat(2, 4)).toEqual({ n: 1, d: 2 });
    expect(rat(3, -6)).toEqual({ n: -1, d: 2 });
    expect(rat(0, -5)).toEqual({ n: 0, d: 1 });
    expect(Object.is(rat(-0, 3).n, 0)).toBe(true);
  });

  it("rejects zero denominators, fractions and overflow", () => {
    expect(() => rat(1, 0)).toThrow(RangeError);
    expect(() => rat(0.5)).toThrow(RangeError);
    expect(() => div(ONE, ZERO)).toThrow(RangeError);
    expect(() => mul(rat(2 ** 40), rat(2 ** 40))).toThrow(RangeError);
  });

  it("does exact triplet and dotted arithmetic", () => {
    const third = rat(1, 3);
    expect(add(add(third, third), third)).toEqual(ONE);
    expect(add(rat(1, 2), rat(1, 4))).toEqual(rat(3, 4));
    expect(toString(rat(3, 4))).toBe("3/4");
    expect(toString(rat(4, 2))).toBe("2");
  });

  it("keeps every result reduced", () => {
    fc.assert(
      fc.property(arbRat, arbRat, (a, b) => {
        for (const r of [add(a, b), sub(a, b), mul(a, b)]) expect(isReduced(r)).toBe(true);
      }),
    );
  });

  it("obeys the field laws", () => {
    fc.assert(
      fc.property(arbRat, arbRat, arbRat, (a, b, c) => {
        expect(add(a, b)).toEqual(add(b, a));
        expect(mul(a, b)).toEqual(mul(b, a));
        expect(add(add(a, b), c)).toEqual(add(a, add(b, c)));
        expect(mul(a, add(b, c))).toEqual(add(mul(a, b), mul(a, c)));
        expect(sub(add(a, b), b)).toEqual(a);
        if (b.n !== 0) expect(mul(div(a, b), b)).toEqual(a);
      }),
    );
  });

  it("orders consistently with floating point on small values", () => {
    fc.assert(
      fc.property(arbRat, arbRat, (a, b) => {
        expect(cmp(a, b)).toBe(Math.sign(a.n / a.d - b.n / b.d));
        expect(eq(a, b)).toBe(cmp(a, b) === 0);
        expect(lt(a, b)).toBe(cmp(a, b) < 0);
      }),
    );
  });

  it("recognises malformed values", () => {
    expect(isReduced({ n: 2, d: 4 })).toBe(false);
    expect(isReduced({ n: 1, d: -2 })).toBe(false);
    expect(isReduced({ n: 0, d: 3 })).toBe(false);
    expect(isReduced({ n: 1.5, d: 2 })).toBe(false);
    expect(isReduced(rat(5, 7))).toBe(true);
  });
});
