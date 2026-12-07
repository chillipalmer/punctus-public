"""Prototype cantus-firmus generator for docs/exercise-generation.md.
Run: python3 -I prototypes/solver/cf_gen.py [count] [seed]

The CF.* rules moved to tools/fs_reference.py (analyse_cantus) with fixtures/cantus.json in M2.
"""
import sys, os, random, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tools'))
sys.path.insert(0, os.path.dirname(__file__))
import fs_reference as R
from solve_exp import solve

MODE_RANGE = {"D": ("C4", "F5"), "E": ("D4", "G5"), "F": ("E4", "A5"), "G": ("F4", "B5"), "A": ("G4", "C6"), "C": ("B3", "E5")}


def diatonic(final):
    lo, hi = MODE_RANGE[final]
    lo, hi = R.P(lo).midi, R.P(hi).midi
    return [R.Pitch(st, 0, o) for o in range(2, 7) for st in R.STEPS if lo <= R.Pitch(st, 0, o).midi <= hi]


def cf_findings(final, cf):
    """The CF rules now live in tools/fs_reference.py (analyse_cantus, rulebook §3.7)."""
    f, _ = R.analyse_cantus(final, cf)
    return [(x.rule, x.severity) for x in f]


LOCAL = {"CF.REPEAT", "CF.INTERVAL", "CF.LEAP.TURN", "CF.SEQUENCE"}


def prefix_ok(line):
    """Local CF rules on a prefix (same rules, windows already filled; architecture §5.2)."""
    mids = [p.midi for p in line]
    if max(mids) - min(mids) > 16:
        return False
    n = len(line)
    for k in range(n - 1):
        iv, d = R.melodic(line[k], line[k + 1])
        ok = (iv.quality in ("M", "m") and iv.size in (2, 3, 6)) or (iv.quality == "P" and iv.size in (4, 5, 8))
        if d == 0 or not ok:
            return False
        if k + 2 < n:
            iv2, d2 = R.melodic(line[k + 1], line[k + 2])
            if iv.size >= 3 and d2 == d and (iv.size > 3 or iv2.size >= 3):
                return False        # generator stays stricter than the checker: no turn-less or double leaps
    for k in range(n - 3):
        if mids[k] == mids[k + 2] and mids[k + 1] == mids[k + 3]:
            return False
    return True


def generate(final, length, rng, budget=20000):
    pool = diatonic(final)
    start = [p for p in pool if p.step == final]
    nodes = {"n": 0}

    def rec(line):
        nodes["n"] += 1
        if nodes["n"] > budget:
            return None
        if len(line) == length:
            return line if not cf_findings(final, line) else None   # generation is stricter: no warnings either
        if len(line) >= 3 and not prefix_ok(line):
            return None
        cands = [p for p in pool if p.midi != line[-1].midi and abs(p.dia - line[-1].dia) <= 4]
        rng.shuffle(cands)
        cands.sort(key=lambda p: abs(p.dia - line[-1].dia) > 1)      # prefer steps: most cantus motion is stepwise
        for c in cands:
            if len(line) == length - 1 and c.midi != line[0].midi:
                continue
            r = rec(line + [c])
            if r:
                return r
        return None
    return rec([rng.choice(start)]), nodes["n"]


if __name__ == "__main__":
    count = int(sys.argv[1]) if len(sys.argv) > 1 else 12
    rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
    made = solvable = 0
    t0 = time.time()
    for k in range(count):
        final = rng.choice(list(MODE_RANGE))
        length = rng.randint(8, 12)
        t = time.time()
        cf, nodes = generate(final, length, rng)
        if not cf:
            print(f"{final} len {length}: no cantus within budget"); continue
        made += 1
        cfs = " ".join(map(str, cf))
        lo, hi = R.P(MODE_RANGE[final][0]).midi, R.P(MODE_RANGE[final][1]).midi
        above = solve(final, cf, "lower", str(R.Pitch(cf[0].step, 0, cf[0].octave)), str(R.Pitch(cf[0].step, 0, cf[0].octave + 2)), budget_nodes=20000)
        below = solve(final, cf, "upper", str(R.Pitch(cf[0].step, 0, cf[0].octave - 2)), str(cf[0]), budget_nodes=20000)
        ok = bool(above[0]) and bool(below[0])
        solvable += ok
        print(flush=True, end="");print(f"{final} len {length:2}: {cfs:44} gen {nodes:5} nodes; first valid above {above[2]*1000:5.0f} ms, below {below[2]*1000:5.0f} ms -> {'solvable' if ok else 'NOT SOLVED within 20,000 nodes'}"
              f"{'' if not cf_findings(final, cf) else '  warnings: ' + ','.join(r for r, _ in cf_findings(final, cf))}")
    print(f"\n{made}/{count} generated, {solvable} solvable both ways, {time.time() - t0:.1f} s total")
