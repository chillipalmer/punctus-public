#!/usr/bin/env python3
"""
Punctus tonal modulation reference checker (Kennan ch.5 pp.53-54), note against note.

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-modulation.md, used to prove that every fixture in
fixtures/tonal-modulation.json produces exactly the findings the chapter says it should.
It is not the product engine.

A modulating exercise names a key plan: the home key and the closely related key (or keys)
the music must reach, in order, for example C major > G major, or C major > G major > C major.
Every beat is read in one key of the plan. The reading moves to the next key of the plan
either through a pivot beat, whose chord is diatonic in both keys (Kennan's common-chord
modulation, p.54 Ex.6), or directly (an error). Each key reached must be confirmed by a
cadence and by a note the previous key does not have.

Everything else is tools/tn_reference.py with chromatic=True, judged in the key of each beat.

Usage:
    python3 -I tools/tnm_reference.py fixtures/tonal-modulation.json
    python3 -I tools/tnm_reference.py --parity fixtures/tonal-first.json fixtures/tonal-chromatic.json
    python3 -I tools/tnm_reference.py --search "C major>G major" 4/4 upper "E4 ..." G2 D4 [width] [seed] [fixed] [allow]
    python3 -I tools/tnm_reference.py --analyse "C major>G major" 4/4 lower "C4 D4 ... | ..." "E4 ..."
"""
import json
import os
import sys
from dataclasses import dataclass, replace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import Finding, melodic  # noqa: E402
from tn_reference import (  # noqa: E402
    MAJOR, MINOR, SEV_WEIGHT, VOCAB, TONIC, FIG, KENNAN, Key, Ctx, parse_key, parse_label, readings,
    rules_at, trans_pref, beat_strength, strong, vertical_findings, cross_relations, chromatic_semitone,
    analyse as tn_analyse, parse_bars, parse_pins,
)

# rules that depend on the key: judged per beat in the key of the beat, not by tn_analyse
KEYED = {
    "TN.CHROM.SPELLING", "TN.VERT.DISSONANT", "TN.CHROM.UNEXPLAINED", "TN.HARM.NO_CHORD", "TN.VERT.DOUBLED_LT",
    "TN.VERT.OCTAVE", "TN.VERT.FIFTH", "TN.PERFECT.DIM_TO_PERFECT", "TN.CROSSING", "TN.MINOR.SIX_SEVEN",
    "TN.CROSS_RELATION", "TN.KEY.CHROMATIC",
}
# Preference costs of the key reading (below a suggestion, 100; above any chord preference, < 2):
REGION_COST = 2.0        # per beat and per key moved on: the latest pivot is preferred (Kennan Ex.6)
FOREIGN_COST = 20.0      # per note of the next key heard before the pivot, or of the last key after it


def parse_plan(s: str):
    return [parse_key(x.strip()) for x in s.split(">")]


def key_name(k: Key) -> str:
    acc = "#" * max(k.alter, 0) + "b" * max(-k.alter, 0)
    return (k.tonic + acc) if k.mode == "major" else (k.tonic.lower() + acc)


def scale_pcs(k: Key):
    """The pitch classes of the key, the minor with its raised sixth and seventh (Workbook p.6)."""
    sc = MAJOR if k.mode == "major" else MINOR
    out = {(k.pc + x) % 12 for x in sc}
    if k.mode == "minor":
        out |= {(k.pc + 9) % 12, (k.pc + 11) % 12}
    return out


def signature(k: Key) -> int:
    """Sharps (+) or flats (-) in the key signature."""
    from fs_reference import P
    major_pc = k.pc if k.mode == "major" else (k.pc + 3) % 12
    letter = k.tonic if k.mode == "major" else "CDEFGAB"[("CDEFGAB".index(k.tonic) + 2) % 7]
    # circle of fifths position of the relative major, spelled from its letter
    base = {"C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F": -1}[letter]
    natural_pc = P(letter + "4").midi % 12
    alter = (major_pc - natural_pc + 6) % 12 - 6
    return base + 7 * alter


def closely_related(a: Key, b: Key) -> bool:
    """Kennan p.54 ("foreign": a signature two or more sharps or flats away) and pp.138-139."""
    return abs(signature(a) - signature(b)) <= 1 and a != b


def chord_pcs(key: Key, ch):
    sc = MAJOR if key.mode == "major" else MINOR
    pcs = frozenset((key.pc + sc[d] + diff) % 12 for _, d, diff in ch.members)
    root = next((key.pc + sc[d] + diff) % 12 for r, d, diff in ch.members if r == "R")
    return pcs, root


@dataclass(frozen=True)
class KCand:
    """One reading of one beat: in key plan[region]; a pivot also has its reading in plan[region + 1]."""
    region: int
    reading: object          # tn_reference.Reading or None
    pivot: object = None

    @property
    def label(self):
        if self.reading is None:
            return "?"
        return f"{self.reading.label}={self.pivot.label}" if self.pivot else self.reading.label

    @property
    def ahead(self):
        """The key in which the beat's own rules are judged: a pivot looks ahead (Kennan Ex.6)."""
        return self.region + (1 if self.pivot else 0)

    @property
    def pref(self):
        if self.reading is None:
            return 0.0
        p = self.reading.pref if self.pivot is None else (self.reading.pref + self.pivot.pref) / 2
        return p + REGION_COST * self.ahead


class Mod:
    def __init__(self, plan, metre, cf_bars, cpt_bars, cf_position, params, pins, prefix=0):
        """prefix: judge only the first `prefix` beats (for the search): no ending, no final cadence."""
        self.plan = plan
        self.prefix = prefix
        self.cf_lower = cf_position == "lower"
        cf = [p for bar in cf_bars for p in bar]
        cpt = [p for bar in cpt_bars for p in bar]
        self.n = n = prefix or len(cf)
        self.strength = beat_strength(metre, cf_bars)
        self.lower, self.upper = (cf, cpt) if cf_position == "lower" else (cpt, cf)
        self.have = [cf[i] is not None and cpt[i] is not None for i in range(n)]
        self.ctx = [Ctx(k, self.lower, self.upper, self.strength, n, bool(prefix), True) for k in plan]
        self.pins = pins
        self._view = {}
        # notes the key has and the key before it has not: one must sound in the new key (TN.MOD.CONFIRM)
        self.new_pcs = [set()] + [scale_pcs(plan[r]) - scale_pcs(plan[r - 1]) for r in range(1, len(plan))]
        self.local = [[self.local_findings(r, i) for i in range(n)] for r in range(len(plan))]

    # ---- per-beat findings that depend on the key -------------------------------------------
    def local_findings(self, r, i):
        key, lower, upper, n = self.plan[r], self.lower, self.upper, self.n
        out = [(rule, sev, detail) for rule, sev, _, detail in
               vertical_findings(key, i, lower, upper, self.have, self.strength, n, True)]
        # the minor's sixth and seventh, for the counterpoint note sounding on this beat
        cpt = upper if self.cf_lower else lower
        if i + 1 < n and key.mode == "minor" and cpt[i] is not None and cpt[i + 1] is not None:
            p, q = cpt[i], cpt[i + 1]
            if p.midi != q.midi and not chromatic_semitone(p, q):
                _, d = melodic(p, q)
                dg, diff = key.degree(p)
                if dg == 5 and diff == 1 and d < 0:
                    out.append(("TN.MINOR.SIX_SEVEN", "warning", f"raised 6th {p} falls"))
                if dg == 6 and diff == 0 and d > 0:
                    out.append(("TN.MINOR.SIX_SEVEN", "warning", f"lowered 7th {p} rises"))
        voices = [[(j, j, p) for j, p in enumerate(line) if p is not None] for line in (lower, upper)]
        for beat, detail in cross_relations(key, voices):
            if beat == i:
                out.append(("TN.CROSS_RELATION", "error", detail))
        return out

    # ---- candidates ----------------------------------------------------------------------------
    def candidates(self, i):
        lo, hi = self.lower[i], self.upper[i]
        R = len(self.plan)
        out = []
        per = [readings(k, lo, hi, chromatic=True) for k in self.plan]
        for r in range(R):
            out += [KCand(r, x) for x in per[r]] or [KCand(r, None)]
            if r + 1 < R and 0 < i and (self.prefix or i < self.n - 1):
                for a in per[r]:
                    if a.chord not in VOCAB[self.plan[r].mode]:
                        continue
                    pa = chord_pcs(self.plan[r], a.chord)
                    for b in per[r + 1]:
                        if b.chord in VOCAB[self.plan[r + 1].mode] and chord_pcs(self.plan[r + 1], b.chord) == pa \
                                and b.chord.seventh == a.chord.seventh:
                            out.append(KCand(r, a, b))
        pin = self.pins[i] if self.pins else None
        if pin:
            keep = [c for c in out if c.reading is not None and pin_fits(pin, c)]
            if keep:
                return keep, None
            return out, ("TN.HARM.PIN", "error", f"{pin} does not fit {lo}-{hi}")
        return out, None

    def view(self, c, r, j):
        """Beat j's reading as heard in key plan[r] (None: no reading there)."""
        if c is None or c.reading is None:
            return None
        if c.region == r:
            return c.reading
        if c.pivot is not None and c.region + 1 == r:
            return c.pivot
        k = (c, r, j)
        if k not in self._view:
            own = c.pivot if c.pivot is not None and c.ahead != c.region else c.reading
            okey = self.plan[c.ahead]
            target = chord_pcs(okey, own.chord)
            same = [x for x in readings(self.plan[r], self.lower[j], self.upper[j], chromatic=True)
                    if chord_pcs(self.plan[r], x.chord) == target and x.chord.seventh == own.chord.seventh]
            self._view[k] = min(same, key=lambda x: x.pref) if same else None
        return self._view[k]

    def foreign(self, c, i):
        """Notes of beat i that belong to the key before or after c's key and not to c's own key:
        the reading prefers to change key where the new key's notes begin (Kennan Ex.6, the pivot
        comes right before A#)."""
        if c.pivot is not None:
            return 0
        r, R = c.region, len(self.plan)
        pcs = set()
        if r + 1 < R:
            pcs |= self.new_pcs[r + 1]
        if r > 0:
            pcs |= scale_pcs(self.plan[r - 1]) - scale_pcs(self.plan[r])
        out = sum(1 for p in (self.lower[i], self.upper[i]) if p.midi % 12 in pcs)
        # an altered chord here that a neighbouring key of the plan has as a diatonic chord
        # (V/III in A minor is V in C major): heard in that key
        if c.reading is not None and c.reading.chord not in VOCAB[self.plan[r].mode]:
            for k in (r - 1, r + 1):
                if 0 <= k < R and any(x.chord in VOCAB[self.plan[k].mode] for x in
                                      readings(self.plan[k], self.lower[i], self.upper[i])):
                    out += 1
                    break
        return out

    def local_cost_findings(self, c, i):
        if c.pivot is None:
            return self.local[c.region][i]
        # a pivot is diatonic in both keys: a finding counts only if both keys have it (charitable)
        both = {f[0] for f in self.local[c.region][i]}
        return [f for f in self.local[c.region + 1][i] if f[0] in both]

    def sounds_new(self, r, j):
        return any(p.midi % 12 in self.new_pcs[r] for p in (self.lower[j], self.upper[j]))

    # ---- one step of the reading: beat i-1 (b) between a and c -----------------------------------
    def step(self, a, b, c, i, flags):
        """Findings of beat i-1 (b) and of the move b -> c, with the region flags (cad, conf) of
        b's region. Returns (findings [(rule, sev, beat0, detail)], new flags) or None (not allowed)."""
        R, n = len(self.plan), self.n
        out = []
        cad, conf = flags
        # transitions
        if c is None:
            if not self.prefix and (b.region != R - 1 or b.pivot is not None):
                return None
        else:
            if b.pivot is not None and c.region != b.region + 1:
                return None
            if b.pivot is None and c.region not in (b.region, b.region + 1):
                return None
        # harmony rules of b, in the key it looks ahead to
        r = b.ahead
        ctx = self.ctx[r]
        prev = self.view(a, r, i - 2) if a is not None else None
        nxt = self.view(c, r, i) if c is not None else None
        cur = self.view(b, r, i - 1)
        for rule, sev, detail in rules_at(ctx, i - 1, prev, cur, nxt):
            out.append((rule, sev, i - 1, detail))
        if c is None:
            if not self.prefix and R > 1 and self.new_pcs[R - 1] and not conf:
                out.append(("TN.MOD.CONFIRM", "error", n - 1, f"no note of {key_name(self.plan[R - 1])} "
                                                               f"outside {key_name(self.plan[R - 2])}"))
            return out, flags
        # region bookkeeping for c
        if c.region == b.region:
            r = c.region
            x, y = self.view(b, r, i - 1), self.view(c, r, i)
            new_cad = 0 < r < R - 1 and not cad and self.cadence(r, x, y, i)
            conf2 = conf or self.sounds_new(r, i)
            if new_cad and self.new_pcs[r] and not conf2:
                out.append(("TN.MOD.CONFIRM", "error", i, f"no note of {key_name(self.plan[r])} "
                                                          f"outside {key_name(self.plan[r - 1])} before the cadence"))
            cad2 = cad or new_cad
            if c.pivot is not None and 0 < r and not cad2:
                out.append(("TN.MOD.CADENCE", "error", i, f"{key_name(self.plan[r])} is left without a cadence"))
            return out, (cad2, conf2)
        # c starts a new region
        r = c.region
        if b.pivot is None:
            out.append(("TN.MOD.PIVOT", "error", i, f"{key_name(self.plan[r - 1])} to {key_name(self.plan[r])} "
                                                     f"with no chord in common"))
            if r - 1 > 0 and not cad:
                out.append(("TN.MOD.CADENCE", "error", i, f"{key_name(self.plan[r - 1])} is left without a cadence"))
        x, y = self.view(b, r, i - 1), self.view(c, r, i)
        new_cad = 0 < r < R - 1 and self.cadence(r, x, y, i)
        conf2 = self.sounds_new(r, i)
        if new_cad and self.new_pcs[r] and not conf2:
            out.append(("TN.MOD.CONFIRM", "error", i, f"no note of {key_name(self.plan[r])} "
                                                      f"outside {key_name(self.plan[r - 1])} before the cadence"))
        if c.pivot is not None and not new_cad and 0 < r:
            out.append(("TN.MOD.CADENCE", "error", i, f"{key_name(self.plan[r])} is left without a cadence"))
        return out, (new_cad, conf2)

    def cadence(self, r, x, y, j):
        """V (root position, with or without its seventh) to the tonic in root position on a strong beat."""
        return (x is not None and y is not None and x.chord.name == "V" and x.root_pos
                and y.chord.name == TONIC[self.plan[r].mode] and y.root_pos and strong(self.strength[j]))

    # ---- the best reading ------------------------------------------------------------------------
    def best(self):
        n = self.n
        cands, pin_f = [], []
        for i in range(n):
            cs, pf = self.candidates(i)
            cands.append(cs)
            pin_f.append(pf)

        def own_cost(c, i):
            return c.pref + FOREIGN_COST * self.foreign(c, i) + sum(SEV_WEIGHT[s] for _, s, _ in self.local_cost_findings(c, i))

        states = {}
        for c in cands[0]:
            if c.region == 0 and c.pivot is None:
                states[(None, c, (False, False))] = (own_cost(c, 0) + trans_pref(None, self.view(c, 0, 0)), [c])
        for i in range(1, n + 1):
            new = {}
            for (a, b, fl), (cs, path) in states.items():
                for c in (cands[i] if i < n else [None]):
                    st = self.step(a, b, c, i, fl)
                    if st is None:
                        continue
                    f, fl2 = st
                    total = cs + sum(SEV_WEIGHT[s] for _, s, _, _ in f)
                    if c is not None:
                        rv = c.ahead
                        total += own_cost(c, i) + trans_pref(self.view(b, rv, i - 1), self.view(c, rv, i))
                    k = (b, c, fl2)
                    if k not in new or total < new[k][0] - 1e-9:
                        new[k] = (total, path + ([c] if c is not None else []))
            states = new
        if not states:
            return None, pin_f
        return min(states.values(), key=lambda v: v[0])[1], pin_f

    def replay(self, path):
        out = []
        for i, c in enumerate(path):
            for rule, sev, detail in self.local_cost_findings(c, i):
                if rule == "TN.MINOR.SIX_SEVEN":
                    rd = self.view(c, c.ahead, i)
                    if rd is not None and rd.chord not in VOCAB[self.plan[c.ahead].mode]:
                        continue       # a member of an altered chord follows that chord
                out.append((rule, sev, i, detail))
        fl = (False, False)
        for i in range(1, self.n + 1):
            a = path[i - 2] if i >= 2 else None
            c = path[i] if i < self.n else None
            f, fl = self.step(a, path[i - 1], c, i, fl)
            out += f
        return out


def pin_fits(pin, c):
    def fits(lbl, rd):
        name, fig = parse_label(lbl)
        return rd is not None and rd.chord.name == name and (fig is None or FIG[rd.chord.seventh][rd.bass] == fig)
    if "=" in pin:
        a, b = pin.split("=", 1)
        return c.pivot is not None and fits(a, c.reading) and fits(b, c.pivot)
    return fits(pin, c.reading) or (c.pivot is not None and fits(pin, c.pivot))


def analyse(plan, metre, cf_bars, cpt_bars, cf_position, pins=None, params=None):
    """Returns (findings, labels per beat, key name per beat) for a modulating 1:1 exercise."""
    params = params or KENNAN
    F, _ = tn_analyse(plan[0], metre, cf_bars, cpt_bars, cf_position, False, None, params, True, harmony=False, horn_fifths=True)
    F = [f for f in F if f.rule not in KEYED]
    m = Mod(plan, metre, cf_bars, cpt_bars, cf_position, params, pins)
    if not all(m.have):
        return F, None, None
    path, pin_f = m.best()
    for i, pf in enumerate(pin_f):
        if pf:
            F.append(Finding(pf[0], pf[1], (i + 1,), pf[2]))
    if path is None:
        F.append(Finding("TN.MOD.PLAN", "error", (1,), "the key plan cannot be read"))
        return F, None, None
    for rule, sev, i, detail in m.replay(path):
        F.append(Finding(rule, sev, (i + 1,), detail))
    labels = [c.label for c in path]
    keys = [key_name(plan[c.region]) + ("/" + key_name(plan[c.region + 1]) if c.pivot else "") for c in path]
    return F, labels, keys


def judge_prefix(plan, metre, cf_bars, line, cf_position, params=None):
    """Findings of a counterpoint's first beats (for the search)."""
    params = params or KENNAN
    cf = [p for bar in cf_bars for p in bar]
    n, t = len(cf), len(line)
    cpt = line + [None] * (n - t)
    bars, k = [], 0
    for bar in cf_bars:
        bars.append(cpt[k:k + len(bar)])
        k += len(bar)
    F, _ = tn_analyse(plan[0], metre, cf_bars, bars, cf_position, True, None, params, True, harmony=False, horn_fifths=True)
    F = [f for f in F if f.rule not in KEYED]
    m = Mod(plan, metre, cf_bars, bars, cf_position, params, None, prefix=t)
    path, _ = m.best()
    if path is None:
        return F + [Finding("TN.MOD.PLAN", "error", (1,), "")]
    return F + [Finding(r, s_, (i + 1,), d) for r, s_, i, d in m.replay(path)]


def search(plan, metre, cf_bars, cf_position, lo, hi, width=40, seed=1, limit=5, fixed=None, allow=()):
    """Beam search for counterpoints with no error or warning (for writing fixtures and answers).
    fixed: {beat index: Pitch} notes given in advance; allow: rules tolerated (to write a fault)."""
    fixed = fixed or {}
    import random
    from fs_reference import P, STEPS
    rng = random.Random(seed)
    cf = [p for bar in cf_bars for p in bar]
    n = len(cf)
    pcs = set().union(*(scale_pcs(k) for k in plan))
    if os.environ.get("TNM_POOL"):                     # e.g. TNM_POOL=0: only the home key's notes
        pcs = scale_pcs(plan[int(os.environ["TNM_POOL"])])
    lo_m, hi_m = P(lo).midi, P(hi).midi
    pool = []
    for o in range(1, 7):
        for st in STEPS:
            for acc in ("", "#", "b"):
                p = P(f"{st}{acc}{o}")
                if lo_m <= p.midi <= hi_m and p.midi % 12 in pcs and \
                        any(k.in_key(p) for k in plan) and str(p) not in {str(x) for x in pool} and \
                        (not os.environ.get("TNM_POOL") or plan[int(os.environ["TNM_POOL"])].in_key(p)):
                    if not any(x.midi == p.midi for x in pool) or any(k.in_key(p) for k in plan):
                        pool.append(p)
    from collections import Counter
    beam = [([], 0.0)]
    for t in range(n):
        nxt = []
        blocked = Counter()
        for line, sc in beam:
            for p in ([fixed[t]] if t in fixed else pool):
                if line and (p.midi == line[-1].midi or abs(p.midi - line[-1].midi) > 12):
                    continue
                trial = line + [p]
                lo_, hi_ = (cf[t], p) if cf_position == "lower" else (p, cf[t])
                need = {0: (plan[0], TONIC[plan[0].mode], ("R", "3")), n - 2: (plan[-1], "V", ("R",)),
                        n - 1: (plan[-1], TONIC[plan[-1].mode], ("R",))}.get(t)
                if need and t not in fixed and not any(x.chord.name == need[1] and x.bass in need[2]
                                    for x in readings(need[0], lo_, hi_, chromatic=True)):
                    continue
                if t == n - 1:
                    bars, k = [], 0
                    for bar in cf_bars:
                        bars.append(trial[k:k + len(bar)])
                        k += len(bar)
                    F, labels, keys = analyse(plan, metre, cf_bars, bars, cf_position)
                else:
                    F = judge_prefix(plan, metre, cf_bars, trial, cf_position)
                if any(f.severity in ("error", "warning") and f.rule not in allow for f in F):
                    for f in F:
                        if f.severity in ("error", "warning") and f.rule not in allow:
                            blocked[(f.bars[0], f.rule)] += 1
                    continue
                leap = abs(p.midi - line[-1].midi) > 2 if line else False
                score = sc + leap * 1.0 + rng.random() * 0.8
                if t == n - 1:
                    score = sum(f.severity == "suggestion" for f in F) * 10 + score
                    nxt.append((trial, score, labels, keys))
                else:
                    nxt.append((trial, score))
        nxt.sort(key=lambda x: x[1])
        beam = nxt[:width] if t < n - 1 else nxt[:limit]
        if not beam:
            print(f"no line past beat {t + 1}; blocked by", blocked.most_common(8), file=sys.stderr)
            return []
    return beam


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def params_for(fx):
    prm = fx.get("params", {})
    return replace(KENNAN, **{k: (tuple(v) if isinstance(v, list) else v) for k, v in prm.items()})


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        plan = parse_plan(fx["keys"])
        found, labels, keys = analyse(plan, fx["metre"], parse_bars(fx["cf"]), parse_bars(fx["cpt"]),
                                      fx["cfPosition"], parse_pins(fx.get("harmony")), params_for(fx))
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["beat"]) for e in fx.get("expect", [])}
        ok = got == exp
        for field, have in (("analysis", labels), ("keyAnalysis", keys)):
            want = fx.get(field)
            if want and have != want.replace("|", " ").split():
                ok = False
                print(f"    {field}: {' '.join(have or [])}\n    expected {want}")
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}")
        if not ok:
            failures += 1
            for g in sorted(got - exp):
                print("    unexpected:", g, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == g])
            for e in sorted(exp - got):
                print("    missing:   ", e)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def parity(paths):
    """With a one-key plan this checker must agree with tn_reference (chromatic=True) exactly."""
    bad = total = 0
    for path in paths:
        for fx in json.load(open(path))["fixtures"]:
            if fx.get("fragment"):
                continue
            total += 1
            key = parse_key(fx["key"])
            args = (fx["metre"], parse_bars(fx["cf"]), parse_bars(fx["cpt"]), fx["cfPosition"])
            a, la = tn_analyse(key, *args, False, parse_pins(fx.get("harmony")), params_for(fx), True, horn_fifths=True)
            b, lb, _ = analyse([key], *args, parse_pins(fx.get("harmony")), params_for(fx))
            if {(f.rule, f.severity, f.bars[0]) for f in a} != {(f.rule, f.severity, f.bars[0]) for f in b} or la != lb:
                bad += 1
                print("DIFF", fx["id"])
    print(f"one-key parity with tn_reference: {total - bad}/{total}")
    return bad


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--parity":
        sys.exit(1 if parity(a[1:]) else 0)
    if a and a[0] == "--analyse":
        plan, metre, pos, cf, cpt = a[1:6]
        pins = parse_pins(a[6]) if len(a) > 6 else None
        F, labels, keys = analyse(parse_plan(plan), metre, parse_bars(cf), parse_bars(cpt), pos, pins)
        for f in sorted(F, key=lambda f: f.bars):
            print(f.bars[0], f.rule, f.severity, f.detail)
        print("analysis:", " ".join(labels or []))
        print("keys:    ", " ".join(keys or []))
    elif a and a[0] == "--search":
        plan, metre, pos, cf, lo, hi = a[1:7]
        width = int(a[7]) if len(a) > 7 else 40
        seed = int(a[8]) if len(a) > 8 else 1
        from fs_reference import P
        fixed = {int(x.split("=")[0]) - 1: P(x.split("=")[1]) for x in a[9].split(",")} if len(a) > 9 and a[9] else {}
        allow = tuple(a[10].split(",")) if len(a) > 10 else ()
        for line, score, labels, keys in search(parse_plan(plan), metre, parse_bars(cf), pos, lo, hi, width, seed,
                                                5, fixed, allow):
            print(f"{score:.1f}", " ".join(str(p) for p in line))
            print("     ", " ".join(labels))
            print("     ", " ".join(keys))
    else:
        sys.exit(1 if run_fixtures(a[0] if a else "fixtures/tonal-modulation.json") else 0)
