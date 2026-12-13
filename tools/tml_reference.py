#!/usr/bin/env python3
"""
Punctus single-line tonal melody reference checker, after Kennan ch.2 ("The Single Melodic Line").

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-melody.md, used to prove that every fixture in fixtures/tonal-melody.json
produces exactly the findings the chapter says it should. It is not the product engine.

A melody is written on a grid of pulses (ML.SHAPE): a pitch strikes a note, "-" holds the note
before it. Bars are separated by "|"; a first bar shorter than the metre is an anacrusis. The
last struck note is the final, held to the end of the last bar.

The line rules that Kennan states for every line (pp.11-15) are the ones the two-voice tonal
checkers already apply to the counterpoint (TN.MEL.INTERVAL, TN.MINOR.SIX_SEVEN, TN2.MEL.*);
here they judge a melody on its own, with the rhythm of the line deciding the severity of the
step-then-leap rule (p.15, Ex.22-23). New are the frame of a whole melody (opening, ending,
range, climax: pp.5-11), the active tones (pp.11-12), the rhythm of the line (pp.16-18) and a
most charitable implied harmony, one chord a beat, which finds the notes no chord or
non-harmonic pattern explains (p.14 item 2).

Usage:
    python3 -I tools/tml_reference.py fixtures/tonal-melody.json
    python3 -I tools/tml_reference.py --analyse "C major" 4/4 "C4 - E4 - ... | ..." [grid]
"""
import json
import os
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Pitch, Finding, melodic  # noqa: E402
from tn_reference import Key, parse_key, melodic_interval_rule, SEV_WEIGHT, triad  # noqa: E402
from tn2_reference import FLORID_VOCAB, nht_kind, direction, step as second  # noqa: E402
from tnr_reference import beats_per_bar, compound  # noqa: E402

# --------------------------------------------------------------------------
# Parameters (rulebook-tonal-melody.md §8)
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class MelodyParams:
    range_warn_semis: int = 19          # "within the range of a 12th" (p.11)
    large_leap_semis: int = 8           # "large leaps (say of a 6th or more)" (p.15)
    tendency46: str = "suggestion"      # TML.ACTIVE.TENDENCY: off | suggestion | warning (Q216)
    subject: bool = False               # TML.OPEN.DEGREE applies to subjects and motives (p.10)
    max_values: int = 4                 # TML.RHYTHM.VALUES: different note values (p.17) [I]
    max_value_ratio: int = 8            # TML.RHYTHM.VALUES: longest to shortest (p.17) [I]
    sequence_corroborates: bool = True  # TML.CORROBORATION also counts a sequence (rulebook-tonal-sequence.md §6, Q228)
    sequence_limit: bool = True         # TSQ.LIMIT: a fourth statement in a row (rulebook-tonal-sequence.md §2)


DEFAULT = MelodyParams()


# --------------------------------------------------------------------------
# ML.SHAPE  parsing the melody
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class Note:
    pitch: Pitch
    onset: int          # pulse from the start of the melody (the anacrusis counted from 0)
    dur: int            # pulses
    index: int          # 0-based number of the struck note


def default_grid(metre: str) -> int:
    """Two pulses a beat in simple metre (eighths in 4/4), three in compound (eighths in 6/8)."""
    return 3 if compound(metre) else 2


def parse_melody(s: str, metre: str, grid: int):
    """The notes, the pulses in the first bar and the total pulse count."""
    per_bar = beats_per_bar(metre) * grid
    bars = [b.split() for b in s.split("|")]
    if not bars or not bars[0]:
        raise ValueError("empty melody")
    for k, b in enumerate(bars):
        if len(b) > per_bar or (0 < k < len(bars) - 1 and len(b) != per_bar):
            raise ValueError(f"bar {k + 1} has {len(b)} pulses, expected {per_bar}")
    if len(bars) > 1 and len(bars[-1]) != per_bar and len(bars[-1]) + len(bars[0]) != per_bar:
        raise ValueError("the last bar must be full, or complete the anacrusis")
    toks = [t for b in bars for t in b]
    if toks[0] in ("-", "r"):
        raise ValueError("the melody starts with a note")
    notes = []
    for t, tok in enumerate(toks):
        if tok == "-":
            n = notes[-1]
            notes[-1] = Note(n.pitch, n.onset, n.dur + 1, n.index)
        elif tok == "r":
            raise ValueError("no rests in a melody (an anacrusis is a short first bar)")
        else:
            notes.append(Note(P(tok), t, 1, len(notes)))
    return notes, len(bars[0]), len(toks)


class Grid:
    def __init__(self, metre, grid, first_bar):
        self.metre, self.grid = metre, grid
        self.per_bar = beats_per_bar(metre) * grid
        self.offset = self.per_bar - first_bar if first_bar < self.per_bar else 0   # anacrusis

    def first_downbeat(self):
        return 0 if self.offset == 0 else self.per_bar - self.offset

    def beat(self, pulse):
        """Global beat number (the anacrusis's beats count from 0)."""
        return pulse // self.grid

    def strength(self, pulse):
        """'S' downbeat, 's' beat 3 of four, 'w' weak beat, 'o' off the beat (tnr strengths)."""
        p = pulse + self.offset
        if p % self.grid:
            return "o"
        pos = (p % self.per_bar) // self.grid
        per = beats_per_bar(self.metre)
        return "S" if pos == 0 else ("s" if per == 4 and pos == 2 else "w")


def strong(x):
    return x in ("S", "s")


# --------------------------------------------------------------------------
# Scale degrees
# --------------------------------------------------------------------------
def tonic_triad(key: Key, p: Pitch) -> bool:
    d, diff = key.degree(p)
    return d in (0, 2, 4) and diff == 0


def v7_member(key: Key, p: Pitch) -> bool:
    """A note of the dominant seventh: 5, 7 (the leading tone), 2, 4; in minor also the lowered
    sixth, which makes the leading tone's diminished seventh (p.13 Ex.18)."""
    d, diff = key.degree(p)
    if d == 6:
        return key.is_lt(p)
    if d == 5 and key.mode == "minor":
        return diff == 0
    return d in (4, 1, 3) and diff == 0


def dim7_member(key: Key, p: Pitch) -> bool:
    """A note of vii°7 in minor: raised 7, 2, 4, lowered 6 (Kennan p.13 Ex.18)."""
    if key.mode != "minor":
        return False
    d, diff = key.degree(p)
    return (d == 6 and diff == 1) or (d in (1, 3, 5) and diff == 0)


def step(a: Pitch, b: Pitch) -> bool:
    """A step of the line: a minor or major second. The augmented 2nd sounds as a leap of three
    semitones, and in a diminished-seventh outline it is one (p.13 Ex.18) [I]."""
    return second(a, b) and abs(b.midi - a.midi) <= 2


# the chords consecutive leaps may outline: the florid vocabulary, and in minor the diminished
# seventh, whose outline Kennan names (p.13 Ex.18)
MELODY_VOCAB = {
    "major": FLORID_VOCAB["major"],
    "minor": FLORID_VOCAB["minor"] + [triad("vii°", 6, (1, 0, 0), 2.0, seventh=0)],
}


def leap(a: Pitch, b: Pitch) -> bool:
    return a.midi != b.midi and not step(a, b)


# --------------------------------------------------------------------------
# The analysis
# --------------------------------------------------------------------------
def analyse(key: Key, metre: str, s: str, grid: int = None, pins=None, params: MelodyParams = DEFAULT):
    grid = grid or default_grid(metre)
    notes, first_bar, total = parse_melody(s, metre, grid)
    G = Grid(metre, grid, first_bar)
    n = len(notes)
    F = []

    def add(rule, sev, k, detail=""):
        F.append(Finding(rule, sev, (k + 1,), detail))

    pitches = [x.pitch for x in notes]

    # ---- the key and the intervals (ML.LINE) --------------------------------------------------
    for x in notes:
        if not key.in_key(x.pitch):
            add("TN.KEY.CHROMATIC", "error", x.index, str(x.pitch))
    for k in range(n - 1):
        p, q = pitches[k], pitches[k + 1]
        if p.midi == q.midi:
            continue                       # a repeated note is allowed in a melody (p.16 Ex.27)
        iv, d = melodic(p, q)
        sev = melodic_interval_rule(iv, d)
        if sev and iv.simple == 2 and iv.quality == "A" and aug2_in_dim7(key, pitches, k):
            sev = None                     # p.13 Ex.18: "chiefly in passages that outline a diminished seventh chord"
        if sev:
            add("TN.MEL.INTERVAL", sev, k + 1, f"{iv.name} {'up' if d > 0 else 'down'}")
        if key.mode == "minor":
            dg, diff = key.degree(p)
            i0 = k - 1
            while i0 >= 0 and pitches[i0].midi == p.midi:
                i0 -= 1
            o = pitches[i0] if i0 >= 0 else None
            if not step(p, q):
                continue                   # p.13 speaks of scale passages; a leap outlines a chord (III, VII)
            # Ex.17: the raised forms in a falling passage that implies V (7#-6#-5), the lowered
            # forms in a rising one that implies iv (6-7-8), both by step
            if dg == 5 and diff == 1 and d < 0 and not (o is not None and key.is_lt(o) and step(o, p)):
                add("TN.MINOR.SIX_SEVEN", "warning", k, f"raised 6th {p} falls")        # p.13
            if dg == 6 and diff == 0 and d > 0 and not (o is not None and key.degree(o) == (5, 0) and step(o, p)
                                                      and step(p, q)):
                add("TN.MINOR.SIX_SEVEN", "warning", k, f"lowered 7th {p} rises")

    # ---- active tones (ML.ACTIVE, pp.11-12) ---------------------------------------------------
    for k in range(n):
        if key.is_lt(pitches[k]):
            why = leading_tone_unresolved(key, pitches, k)
            if why:
                add("TML.ACTIVE.LT", "warning", k, why)
        if params.tendency46 != "off":
            why = tendency_reversed(key, pitches, k)
            if why:
                add("TML.ACTIVE.TENDENCY", params.tendency46, k, why)

    # ---- leaps (ML.LEAP, pp.14-15) ------------------------------------------------------------
    for k in range(n - 2):
        a, b, c = pitches[k:k + 3]
        # step then leap in one direction (item 5; Ex.22, Ex.23)
        if step(a, b) and leap(b, c) and direction(a, b) == direction(b, c):
            sev = step_leap_severity(G, notes[k + 1], notes[k + 2])
            if sev:
                add("TN2.MEL.STEP_LEAP", sev, k + 2, f"{a} {b} {c}")
        # consecutive leaps in one direction (items 3, 4; Ex.20, Ex.21)
        if leap(a, b) and leap(b, c) and direction(a, b) == direction(b, c):
            large = params.large_leap_semis
            if abs(b.midi - a.midi) >= large and abs(c.midi - b.midi) >= large:
                add("TN2.MEL.LEAPS", "warning", k + 2, "two large leaps one way")
            elif not one_chord(key, (a, b, c)):
                d4 = pitches[k + 3] if k + 3 < n else None
                resolved = d4 is not None and step(c, d4) and direction(c, d4) != direction(b, c) \
                    and one_chord(key, (a, b, d4))
                if not resolved:           # "if the last note ... is heard as nonharmonic and is then resolved"
                    add("TN2.MEL.LEAPS", "warning", k + 2, f"{a} {b} {c} outline no chord")
        # after a large leap, turn (item 4)
        if abs(b.midi - a.midi) >= params.large_leap_semis and a.midi != b.midi and direction(b, c) == direction(a, b):
            add("TN2.MEL.LEAP_TURN", "suggestion", k + 2, f"{a} {b} {c}")

    # ---- the whole line: range, climax, contour (ML.FRAME, pp.5-11) ----------------------------
    hi = max(p.midi for p in pitches)
    lo = min(p.midi for p in pitches)
    if hi - lo > params.range_warn_semis:
        k = max(i for i, p in enumerate(pitches) if p.midi in (hi, lo))
        add("TML.RANGE", "warning", k, f"{hi - lo} semitones")
    kind, at = contour(pitches)
    add("TML.CONTOUR", "info", at, kind)
    arrivals = [k for k in range(n) if pitches[k].midi == hi and (k == 0 or pitches[k - 1].midi != hi)]
    if len(arrivals) > 1 and not kind.startswith("pivotal"):    # "in case a pitch climax is desired" (p.7)
        add("TML.CLIMAX.REPEATED", "suggestion", arrivals[1], f"{pitches[arrivals[0]]} reached {len(arrivals)} times")

    # ---- opening and ending (ML.OPEN, ML.END, p.10) -----------------------------------------
    down = first_downbeat_note(G, notes)
    # "at or near the beginning": the first note or the first downbeat belongs to the tonic triad
    if down is not None and not tonic_triad(key, down.pitch) and not tonic_triad(key, pitches[0]):
        add("TML.OPEN.TONIC", "warning", down.index, f"{down.pitch} on the first downbeat")
    if params.subject:
        d0, diff0 = key.degree(pitches[0])
        ok = (d0 in (0, 4) and diff0 == 0) or \
            (notes[0].onset < G.first_downbeat() and (key.is_lt(pitches[0]) or (d0 == 1 and diff0 == 0)))
        if not ok:
            add("TML.OPEN.DEGREE", "suggestion", 0, str(pitches[0]))
    last = notes[-1]
    if not tonic_triad(key, last.pitch):
        add("TML.END.TONIC", "warning", last.index, str(last.pitch))
    if not strong(G.strength(last.onset)):
        add("TML.END.STRONG", "warning", last.index, G.strength(last.onset))

    # ---- rhythm (ML.RHYTHM, pp.16-18) ---------------------------------------------------------
    by_beat = {}
    for x in notes:
        by_beat.setdefault(G.beat(x.onset), []).append(x)
    for b in sorted(by_beat):
        here, nxt = by_beat[b], by_beat.get(b + 1)
        if len(here) < 2 or not nxt or not strong(G.strength(b * grid)):
            continue
        y = nxt[0]
        if len(nxt) == 1 and y.onset == (b + 1) * grid and G.strength(y.onset) == "w" and y.dur >= grid \
                and y.index < n - 1:
            add("TML.RHYTHM.HALT", "suggestion", y.index, "motion on the strong beat, a halt on the weak")
    for x in notes[1:-1]:
        st = G.strength(x.onset)
        if strong(st):
            continue
        prev = notes[x.index - 1]
        crosses = any(strong(G.strength(t)) for t in range(x.onset + 1, x.onset + x.dur))
        if crosses and x.dur > prev.dur:
            add("TML.RHYTHM.WEAK_LONG", "suggestion", x.index, "a long note struck off the strong beat")
    body = [x.dur for x in notes[:-1]]
    if body:
        values = sorted(set(body))
        if len(values) > params.max_values:
            add("TML.RHYTHM.VALUES", "suggestion", 0, f"{len(values)} different note values")
        elif max(values) > params.max_value_ratio * min(values):
            add("TML.RHYTHM.VALUES", "suggestion", 0, f"values from {min(values)} to {max(values)} pulses")
    if not corroborated(G, notes, total, params.sequence_corroborates):
        add("TML.CORROBORATION", "suggestion", 0, "no figure or rhythm comes back")
    if params.sequence_limit:
        import tsq_reference as tsq   # package P3
        T = tsq.tones(notes)
        runs = tsq.find_sequences(T)
        for r in runs:
            if r.count > tsq.DEFAULT.limit:
                add("TSQ.LIMIT", tsq.DEFAULT.limit_severity, r.start + tsq.DEFAULT.limit * r.notes,
                    f"{r.count} statements of a {r.notes}-note figure")

    # ---- implied harmony (ML.HARMONY, p.9-10, p.14 item 2) -------------------------------------
    path, unexplained = implied_harmony(key, G, notes, total, pins)
    for k in unexplained:
        add("TML.NHT.UNRESOLVED", "warning", k, str(pitches[k]))
    return F, path


def first_downbeat_note(G, notes):
    t = G.first_downbeat()
    for x in notes:
        if x.onset <= t < x.onset + x.dur:
            return x
    return None


def aug2_in_dim7(key, pitches, k):
    """The augmented 2nd at k->k+1 inside a vii°7 outline: both notes, and a leap to or from a
    third member next to them."""
    p, q = pitches[k], pitches[k + 1]
    if not (dim7_member(key, p) and dim7_member(key, q)):
        return False
    before = k > 0 and dim7_member(key, pitches[k - 1]) and leap(pitches[k - 1], p)
    after = k + 2 < len(pitches) and dim7_member(key, pitches[k + 2]) and leap(q, pitches[k + 2])
    return before or after


def one_chord(key, ps):
    return any(all(ch.role(key, x) for x in ps) for ch in MELODY_VOCAB[key.mode])


def next_different(pitches, k):
    j = k + 1
    while j < len(pitches) and pitches[j].midi == pitches[k].midi:
        j += 1
    return j


def leading_tone_unresolved(key, pitches, k):
    """TML.ACTIVE.LT (pp.11-12). None when the leading tone is resolved, else why not."""
    n = len(pitches)
    j = next_different(pitches, k)
    if j >= n:
        return None                         # the line ends on it: TML.END.TONIC reports that
    lt, q = pitches[k], pitches[j]
    if key.is_tonic(q) and step(lt, q) and q.midi > lt.midi:
        return None                         # up to the tonic
    i = k - 1
    while i >= 0 and pitches[i].midi == lt.midi:
        i -= 1
    if i >= 0 and step(pitches[i], lt) and pitches[i].midi > lt.midi and step(lt, q) and q.midi < lt.midi:
        return None                         # a descending scale, 8-7-6 (Ex.14a)
    # a leap to another note of the dominant seventh: the last of the series resolves (Ex.14b)
    cur = k
    while j < n and v7_member(key, pitches[j]) and (leap(pitches[cur], pitches[j])):
        cur = j
        j = next_different(pitches, j)
    if cur == k:
        return f"{lt} to {q}"
    if j >= n:
        return None                         # ends inside the dominant: TML.END.TONIC
    s, r = pitches[cur], pitches[j]
    d, _ = key.degree(s)
    if not tonic_triad(key, r):
        return f"{lt} … {s} to {r}"
    if key.is_lt(s):
        ok = key.is_tonic(r) and step(s, r) and r.midi > s.midi
    elif d == 3:
        ok = step(s, r) and r.midi < s.midi
    elif d == 1:
        ok = step(s, r)
    elif d == 5:                            # the lowered sixth of vii°7 falls
        ok = step(s, r) and r.midi < s.midi
    else:                                   # the fifth degree: on to the tonic chord
        ok = True
    return None if ok else f"{lt} … {s} to {r}"


def tendency_reversed(key, pitches, k):
    """TML.ACTIVE.TENDENCY (Q216): the fourth degree stepping up to 5, the sixth stepping up,
    unless a scale brought it there in the same direction (Ex.14a)."""
    p = pitches[k]
    d, diff = key.degree(p)
    if diff != 0 or d not in (3, 5):
        return None
    j = next_different(pitches, k)
    if j >= len(pitches):
        return None
    q = pitches[j]
    if not (step(p, q) and q.midi > p.midi):
        return None
    i = k - 1
    while i >= 0 and pitches[i].midi == p.midi:
        i -= 1
    if i >= 0 and step(pitches[i], p) and pitches[i].midi < p.midi:
        return None                         # an ascending scale: 3-4-5, 5-6-7
    if i >= 0 and pitches[i].midi == q.midi:
        return None                         # a lower neighbour: 5-4-5, 7-6-7 [I]
    if d == 5:
        r = next_different(pitches, j)
        if r < len(pitches) and key.is_lt(q) and key.is_tonic(pitches[r]) and step(q, pitches[r]) \
                and pitches[r].midi > q.midi:
            return None                     # 6-7-8: the series resolves from its last active tone (Ex.14b)
    return f"{'4th' if d == 3 else '6th'} degree {p} rises to {q}"


def step_leap_severity(G, mid: Note, land: Note):
    """TN2.MEL.STEP_LEAP in a melody: worse when fast, at the beat, over the bar line (Ex.22-23)."""
    st = G.strength(land.onset)
    fast = mid.dur < G.grid
    if st == "o":
        return "suggestion" if fast else None
    if fast:
        return "warning"                    # "between the last fraction of one beat and the first note of the next"
    return "suggestion" if st == "S" else None   # Ex.23a over the bar line "weak"; 23b-c "usable"


def contour(pitches):
    """TML.CONTOUR: Kennan's broad types (pp.5-7). Returns (description, note index)."""
    n = len(pitches)
    m = [p.midi for p in pitches]
    hi, lo = max(m), min(m)
    ih, il = m.index(hi), m.index(lo)
    ih_last = n - 1 - m[::-1].index(hi)
    counts = {}
    for x in m:
        counts[x] = counts.get(x, 0) + 1
    centre, times = max(counts.items(), key=lambda kv: (kv[1], -abs(kv[0] - (hi + lo) / 2)))
    if times >= 4 and times * 3 >= n and lo < centre < hi:
        return f"pivotal, around {pitches[m.index(centre)]}", m.index(centre)
    third = lambda i: ("first third", "middle third", "last third")[min(2, 3 * i // max(1, n))]
    if il == 0 and ih_last == n - 1:
        return "rising: lowest first, highest last", n - 1
    if ih == 0 and m[-1] == lo:
        return "falling: highest first, lowest last", n - 1
    if 0 < ih < n - 1 and (il == 0 or m[-1] == lo or il > ih):
        return f"arch: high point in the {third(ih)}", ih
    if 0 < il < n - 1 and ih_last > il:
        if m[-1] - m[0] > 2:
            return "dip, then a climb above the start", ih_last
        return "dip and return", il
    return f"arch: high point in the {third(ih)}", ih


def corroborated(G, notes, total, sequences=False):
    """TML.CORROBORATION (p.16 item 6) [I]: a melodic figure of four notes (its intervals in scale
    steps; a plain scale does not count) or a full bar's rhythm comes back."""
    dia = [x.pitch.dia for x in notes]
    shapes = {}
    for k in range(len(dia) - 3):
        sh = tuple(dia[k + i + 1] - dia[k + i] for i in range(3))
        if sh in ((1, 1, 1), (-1, -1, -1)):
            continue                       # a plain scale is not a figure
        if sh in shapes and k - shapes[sh] >= 3:
            return True
        shapes.setdefault(sh, k)
    bars = {}
    for x in notes[:-1]:
        b = (x.onset + G.offset) // G.per_bar
        bars.setdefault(b, []).append(((x.onset + G.offset) % G.per_bar, x.dur))
    rhythms = [tuple(v) for b, v in sorted(bars.items()) if sum(d for _, d in v) == G.per_bar and len(v) > 1]
    if len(set(rhythms)) < len(rhythms):
        return True
    if not sequences:
        return False
    import tsq_reference as tsq      # a sequence of a shorter figure counts too (p.16; package P3)
    return bool(tsq.find_sequences(tsq.tones(notes)))


# --------------------------------------------------------------------------
# ML.HARMONY  the most charitable implied harmony, one chord a beat
# --------------------------------------------------------------------------
def implied_harmony(key, G, notes, total, pins=None):
    """Second-order Viterbi over one chord a beat. A note is explained when it is a tone of its
    beat's chord, or a non-harmonic tone of a kind Kennan names (nht_kind: passing, neighbour,
    changing tones, appoggiatura, escape tone), an anticipation, or a note held or struck again
    over the beat that resolves by step (a suspension). Returns (chord names per beat, indices of
    unexplained notes)."""
    vocab = FLORID_VOCAB[key.mode]
    nbeats = (total + G.grid - 1) // G.grid
    # the notes sounding in each beat: (note index, held from before)
    sounding = []
    for b in range(nbeats):
        t0, t1 = b * G.grid, (b + 1) * G.grid
        ev = [(x.index, x.onset < t0) for x in notes if x.onset < t1 and x.onset + x.dur > t0]
        sounding.append(ev)
    beat_of = {x.index: G.beat(x.onset) for x in notes}
    cands = []
    for b in range(nbeats):
        cs = [c for c in vocab if not (c.seventh and not any(c.role(key, notes[i].pitch) == "7" for i, _ in sounding[b]))]
        if pins and b < len(pins) and pins[b]:
            cs = [c for c in cs if c.name == pins[b]] or cs
        cands.append(cs)
    pitches = [x.pitch for x in notes]

    def ct(i, chords):
        """Is note i a chord tone of the beat it is struck in? Beats outside the window count as yes."""
        c = chords.get(beat_of[i])
        return True if c is None else c.role(key, pitches[i]) is not None

    def explained(b, chords, nht=None):
        bad = []
        c = chords[b]
        for i, held in sounding[b]:
            if c.role(key, pitches[i]):
                continue
            if held or (i > 0 and pitches[i - 1].midi == pitches[i].midi and beat_of[i] == b
                        and notes[i].onset == b * G.grid):
                # a suspension: held (or struck again) into the beat, then down by step
                # (the leading tone up) to a tone of this beat's chord
                j = i + 1
                if j < len(notes) and beat_of[j] == b and step(pitches[i], pitches[j]) and c.role(key, pitches[j]) \
                        and (pitches[j].midi < pitches[i].midi or key.is_lt(pitches[i])):
                    if nht is not None:
                        nht.append(i)
                    continue
                if held:
                    bad.append(i)
                    continue
            seq = []
            lo_i, hi_i = max(0, i - 2), min(len(notes), i + 3)
            for x in range(lo_i, hi_i):
                seq.append((pitches[x], ct(x, chords)))
            if nht_kind(seq, i - lo_i):
                if nht is not None:
                    nht.append(i)
                continue
            j = i + 1
            if j < len(notes) and pitches[j].midi == pitches[i].midi and beat_of[j] == b + 1 and ct(j, chords):
                if nht is not None:
                    nht.append(i)
                continue                       # an anticipation (p.42)
            bad.append(i)
        return bad

    def cost(b, chords):
        nht = []
        bad = explained(b, chords, nht)
        c = chords[b]
        # a chord that holds the notes is preferred to one that needs non-harmonic tones (tn2: 0.6)
        # and an accented or long one costs more: it is heard as part of the harmony (p.44)
        extra = sum((0.8 if notes[i].onset % G.grid == 0 else 0) + (0.8 if notes[i].dur >= G.grid else 0)
                    for i in nht)
        return len(bad) * SEV_WEIGHT["warning"] + 0.6 * len(nht) + extra + c.pref + (1.0 if c.seventh else 0.0)

    # states: (chord b-1, chord b) -> (cost, path)
    states = {(None, c): (0.0, [c]) for c in cands[0]}
    for b in range(1, nbeats + 1):
        new = {}
        for (a, c), (cs, path) in states.items():
            for d in (cands[b] if b < nbeats else [None]):
                window = {b - 1: c}
                if a is not None:
                    window[b - 2] = a
                if d is not None:
                    window[b] = d
                total_cost = cs + cost(b - 1, window)
                if d is not None and c is not None and d.name != c.name:
                    total_cost += 0.2          # display only: keep a chord rather than change it
                k = (c, d)
                if k not in new or total_cost < new[k][0] - 1e-9:
                    new[k] = (total_cost, path + ([d] if d is not None else []))
        states = new
    best = min(states.values(), key=lambda v: v[0])[1]
    chords = dict(enumerate(best))
    bad = sorted({i for b in range(nbeats) for i in explained(b, chords)})
    return [c.name + ("7" if c.seventh else "") for c in best], bad


# --------------------------------------------------------------------------
# Fixtures and command line
# --------------------------------------------------------------------------
def params_for(fx):
    kw = {k: fx[k] for k in ("tendency46", "subject") if k in fx}
    return MelodyParams(**kw)


def parse_pins(s):
    if not s:
        return None
    return [None if x in ("_", "?") else x for x in s.replace("|", " ").split()]


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        found, analysis = analyse(parse_key(fx["key"]), fx["metre"], fx["melody"], fx.get("grid"),
                                  parse_pins(fx.get("harmony")), params_for(fx))
        got = {(f.rule, f.severity, f.bars[0]) for f in found}
        exp = {(e["rule"], e["severity"], e["note"]) for e in fx.get("expect", [])}
        ok = got == exp
        want = fx.get("analysis")
        if want:
            ok = ok and analysis == want.replace("|", " ").split()
        print(f"{'PASS' if ok else 'FAIL'} {fx['id']}  {' '.join(analysis)}")
        if not ok:
            failures += 1
            for x in sorted(got - exp):
                print("    unexpected:", x, [f.detail for f in found if (f.rule, f.severity, f.bars[0]) == x])
            for e in sorted(exp - got):
                print("    missing:   ", e)
            if want and analysis != want.replace("|", " ").split():
                print("    analysis:  ", " ".join(analysis), "expected", want)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


def main(argv):
    if len(argv) >= 2 and argv[1] == "--analyse":
        key, metre, s = parse_key(argv[2]), argv[3], argv[4]
        grid = int(argv[5]) if len(argv) > 5 else None
        F, an = analyse(key, metre, s, grid)
        for f in sorted(F, key=lambda f: f.bars[0]):
            print(f"  note {f.bars[0]:>2}  {f.severity:<10} {f.rule:<22} {f.detail}")
        print("  harmony:", " ".join(an))
        return 0
    return 1 if run_fixtures(argv[1]) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
