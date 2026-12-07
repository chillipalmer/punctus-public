"""Solver experiments for docs/exercise-generation.md. Run: python3 -I prototypes/solver/solve_exp.py
Uses the reference checker's analyse() as the only judge (architecture §5.2)."""
import sys, time, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tools'))
import fs_reference as R

def candidates(final, lo, hi):
    lo, hi = R.P(lo).midi, R.P(hi).midi
    out = []
    for o in range(1, 7):
        for st in R.STEPS:
            for alt in (0, 1, -1):
                p = R.Pitch(st, alt, o)
                if lo <= p.midi <= hi and (alt == 0 or (st == "B" and alt == -1) or
                        (alt == 1 and final in R.CADENTIAL_RAISE and st == R.CADENTIAL_RAISE[final])):
                    out.append(p)
    return out

def solve(final, cf, pos, lo, hi, hard=("error",), lookahead=True, limit=1, budget_nodes=10**7):
    """Depth-first. Prunes on findings of the given severities whose range ends inside the prefix."""
    n = len(cf); cands = candidates(final, lo, hi); stats = {"nodes": 0}; sols = []
    doms = [list(cands) for _ in range(n)]
    if lookahead:   # sound domain filters derived from anchored rules (architecture §5.3)
        def ok_at(i, c):
            trial = [None] * n; trial[i] = c
            f, _ = R.analyse(final, cf, trial, pos)
            return not any(x.severity in hard and x.rule in ("CP1.OPEN.INTERVAL", "CP1.CLOSE.INTERVAL", "CP1.VERT.DISSONANCE",
                                                             "CP1.VERT.UNISON_INTERIOR", "CP1.MODE.CHROMATIC") for x in f)
        doms = [[c for c in doms[i] if ok_at(i, c)] for i in range(n)]
    def rec(prefix):
        if len(sols) >= limit or stats["nodes"] >= budget_nodes:
            return
        i = len(prefix)
        if i == n:
            f, _ = R.analyse(final, cf, prefix, pos)
            if not any(x.severity in hard for x in f):
                sols.append(list(prefix))
            return
        for c in doms[i]:
            stats["nodes"] += 1
            trial = prefix + [c] + [None] * (n - i - 1)
            f, _ = R.analyse(final, cf, trial, pos)
            if not any(x.severity in hard and x.bars[-1] <= i + 1 and x.rule != "MEL.REPEAT.COUNT" for x in f):
                rec(prefix + [c])
    t = time.time(); rec([])
    return sols, stats["nodes"], time.time() - t, [len(d) for d in doms]

if __name__ == "__main__":
    tests = [("CF1", "D", "D4 F4 E4 G4 F4 A4 G4 F4 E4 D4"),
             ("Fux D (Fig.5 cantus)", "D", "D4 F4 E4 D4 G4 F4 A4 G4 F4 E4 D4")]
    for name, fin, cf in tests:
        cfp = R.parse_line(cf)
        for pos, lo, hi in (("lower", "C4", "G5"), ("upper", "G2", "D4")):
            for la in (False, True):
                s, nodes, dt, doms = solve(fin, cfp, pos, lo, hi, lookahead=la)
                print(f"{name:22} cpt {'above' if pos=='lower' else 'below'} lookahead={la!s:5} first valid: {dt*1000:7.0f} ms, {nodes} nodes, domains {doms}", flush=True)
            s, nodes, dt, _ = solve(fin, cfp, pos, lo, hi, limit=2000, budget_nodes=10**6)
            print(f"{'':22} first 2000 valid answers (errors only): {len(s)} found in {nodes} nodes, {dt:.0f} s", flush=True)
