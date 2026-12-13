#!/usr/bin/env python3
"""
Punctus suspension reference checker: Kennan's suspension exercises in two and three voices
(Counterpoint 4th ed. pp.65-75, 151-160; Workbook pp.31-34, 49).

Research aid, like the other tools/*_reference.py: the executable twin of
docs/rulebook-tonal-suspensions.md, used to prove that every fixture in
fixtures/tonal-suspensions.json produces exactly the findings the chapter says it should. It is
not the product engine.

It adds no new harmony. Each exercise is judged by the stage checker it already belongs to, and
this tool adds what the exercise asks for on top:

  label    a fourth-species line (Stage IV, tn4_reference.py), from a 1:1 setting with one voice
           delayed by half a beat (Workbook p.31 A) or from a kept answer. Each tied note is
           labelled S (suspension, with its figures), H (harmony tone), A (an anticipation
           arriving) or U (unsatisfactory): SU.LABEL.
  create   a given 1:1 setting in which the student creates suspensions with ties (Workbook
           p.31 B-C, p.32 D): the divided checker (tnd_reference.py) at two pulses a beat, with
           the rhythm rules off, plus SU.NOT_A_TIE, SU.SPOT, SU.COUNT, SU.BOTH_VOICES.
  create3  the same in three voices (Kennan p.160; Workbook p.49 A-B): the three-voice checker
           (t3k_reference.py, kind "suspension"), plus SU.COUNT and SU.CHAIN.
  passage  a mixed-figure line against a cantus with several suspensions (Workbook p.34 D):
           the Stage VI checker (tnf_reference.py), plus SU.COUNT.

Every kind accepts delayed resolutions (SU.DELAYED, p.69 Ex.19): tnd, tnr/tnf and t3k take an
option for it, on by default since the project owner's decision (Q251).

Usage:
    python3 -I tools/tsu_reference.py fixtures/tonal-suspensions.json
    python3 -I tools/tsu_reference.py --spots      (the suspension spots of every library basis)
"""
import json
import os
import re
import sys
from dataclasses import replace
from itertools import combinations

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs_reference import P, Finding, interval  # noqa: E402
from tn_reference import parse_key  # noqa: E402
from tn2_reference import direction  # noqa: E402
import tn4_reference as tn4  # noqa: E402
import tnd_reference as tnd  # noqa: E402
import tnr_reference as tnr  # noqa: E402
import tnf_reference as tnf  # noqa: E402
import t3k_reference as t3k  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# The divided checker's rhythm rules, which a tie-only exercise cannot meet: its beats without a
# suspension keep the 1:1 rhythm on purpose (as the three-voice suspension kind, p.160)
RHYTHM_RULES = {"TND.PULSE.GAP", "TND.ALTERNATION", "TND.RHYTHM.SNAP", "TND.UNDIVIDED"}


# --------------------------------------------------------------------------
# Figures (Workbook p.31: "add figures ... to describe the intervals involved")
# --------------------------------------------------------------------------
def span(a, b):
    """The generic size of the interval between two pitches, whichever is higher."""
    return interval(a, b).size if b.midi >= a.midi else interval(b, a).size


def figure(s_lo, s_hi, r_lo, r_hi):
    """Kennan's figures for a suspension: the interval at the suspension, then at the resolution
    (7-6, 4-3, 9-8, 2-3, 7-8, 9-10 ...). Compound intervals are reduced by octaves, but a ninth
    stays a ninth (9-8, not 2-1: p.68 keeps them apart), and the resolution keeps its distance
    from the suspension (9-10, p.153)."""
    s, r = span(s_lo, s_hi), span(r_lo, r_hi)
    d = r - s
    while s > 9:
        s -= 7
    return f"{s}-{s + d}"


def consonant(fig):
    """SU.CONSONANT: a suspension whose suspended note is consonant (6-5, 5-6, 3-4 ...): allowed
    (Ex.17a), but "those containing a 2nd or a 7th are somewhat more effective" (p.68)."""
    return int(fig.split("-")[0]) in (1, 3, 5, 6, 8)


# --------------------------------------------------------------------------
# label: a fourth-species line, tied note by tied note
# --------------------------------------------------------------------------
def shifted(basis_line):
    """A 1:1 voice delayed by half a beat, as Stage IV writes it: the same notes, entering off
    the beat (rulebook-tonal-fourth.md F4.SHAPE). The last note keeps its beat."""
    return list(basis_line)


def labels(key, metre, cf_bars, cpt, cf_position):
    """SU.LABEL: the label of each tied note (beats 2 .. n-1), from the Stage IV checker."""
    info = {}
    F, _ = tn4.analyse(key, metre, cf_bars, cpt, cf_position, info=info)
    beats, path, cf = info["beats"], info["path"], info["cf"]
    n = len(cf)
    rows = []
    for i in range(1, n - 1):
        t, a = beats[i]
        here = [f for f in F if f.bars[0] == i + 1 and f.severity in ("error", "warning")]
        cur, prev = path[i], path[i - 1]
        fig, base = "", None
        if cur is not None:
            if cur.tones[0] is not None:
                arriving = prev is not None and prev.tones[-1] is None and beats[i - 1][-1].midi == t.midi
                base = "A" if arriving else "H"
            elif tn4.step(t, a) and cur.tones[1] is not None:
                base = "S"
                lo, hi = (cf[i], t) if cf_position == "lower" else (t, cf[i])
                rlo, rhi = (cf[i], a) if cf_position == "lower" else (a, cf[i])
                fig = figure(lo, hi, rlo, rhi)
        if base is None or any(f.severity == "error" for f in here):
            accept = {"U"}
        elif here:
            accept = {"U", base}
        else:
            accept = {base}
        shown = "U" if "U" in accept and (base is None or any(f.severity == "error" for f in here)) else base
        rows.append(dict(beat=i + 1, label=shown, accept=sorted(accept), figure=fig if base == "S" else "",
                         up=base == "S" and direction(t, a) > 0,
                         why=sorted({f.rule for f in here})))
    return rows


def check_labels(rows, student):
    """SU.LABEL and SU.FIGURE: the student's labels against the rows. student: {beat: "S 7-6"}."""
    F = []
    for row in rows:
        got = student.get(row["beat"], "")
        parts = got.split()
        lab = parts[0] if parts else ""
        if lab not in row["accept"]:
            F.append(Finding("SU.LABEL", "error", (row["beat"],), f"{lab or 'none'} for {row['label']}"))
        elif lab == "S" and row["figure"] and (len(parts) < 2 or parts[1] != row["figure"]):
            F.append(Finding("SU.FIGURE", "error", (row["beat"],),
                             f"{parts[1] if len(parts) > 1 else 'none'} for {row['figure']}"))
    return F


# --------------------------------------------------------------------------
# create: ties in a given 1:1 setting, two voices
# --------------------------------------------------------------------------
def suspensions_2v(info):
    """The suspensions the divided checker found, with their figures (between the two voices)."""
    voices = info["voices"]
    out = []
    for name, b, nt, nx, late in info["suspensions"]:
        other = voices["lower" if name == "upper" else "upper"][0]

        def at(t):
            return next(x for x in other if x.start <= t < x.end)
        # figures against the other voice as it sounds when the suspension begins: in two voices
        # it holds through the resolution (p.71; SU.MOVES otherwise)
        s_o = at(b * info["pulse"])
        r_o = s_o
        if name == "upper":
            fig = figure(s_o.pitch, nt.pitch, r_o.pitch, nx.pitch)
        else:
            fig = figure(nt.pitch, s_o.pitch, nx.pitch, r_o.pitch)
        moves = any(b * info["pulse"] < x.start <= nx.start for x in other)
        out.append(dict(voice=name, beat=b + 1, figure=fig, up=direction(nt.pitch, nx.pitch) > 0,
                        delayed=late, held=nt, resolution=nx, consonant=consonant(fig), moves=moves))
    return out


def chains(found):
    """SU.CHAIN: suspensions on successive beats in one voice, each resolution held over as the
    next suspension (p.70 Ex.21, p.154 Ex.13-14). Returns the chains of two or more, as beat lists."""
    out = []
    by_voice = {}
    for s in sorted(found, key=lambda s: (s["voice"], s["beat"])):
        by_voice.setdefault(s["voice"], []).append(s)
    for v, ss in by_voice.items():
        run = [ss[0]]
        for a, b in zip(ss, ss[1:]):
            if b["beat"] == a["beat"] + 1 and b["held"] == a["resolution"]:
                run.append(b)
            else:
                if len(run) > 1:
                    out.append((v, [x["beat"] for x in run]))
                run = [b]
        if len(run) > 1:
            out.append((v, [x["beat"] for x in run]))
    return out


def requirements(F, found, basis, notes_of, beat_of, task, mk=None):
    """SU.NOT_A_TIE, SU.SPOT, SU.COUNT, SU.BOTH_VOICES, SU.CHAIN, SU.CONSONANT.
    mk(rule, severity, beat, voice, detail) makes a finding (two- or three-voice kind)."""
    def add(rule, sev, beat, voice, detail):
        F.append(mk(rule, sev, beat, voice, detail) if mk else Finding(rule, sev, (beat,), detail))
    for v, notes in notes_of.items():
        for nt in notes:
            i = beat_of(nt.start)
            if nt.pitch.midi != basis[v][i].midi:
                add("SU.NOT_A_TIE", "error", i + 1, v, f"{nt.pitch} for {basis[v][i]}")
    for v, beat in task.get("spots", []):
        if not any(s["voice"] == v and s["beat"] == beat and not s["up"] for s in found):
            add("SU.SPOT", "error", beat, v, "no suspension here")
    need = task.get("count", 0)
    if need and len(found) < need:
        add("SU.COUNT", "error", 1, "", f"{len(found)} of {need}")
    if task.get("both") and not ({"upper", "lower"} <= {s["voice"] for s in found}):
        add("SU.BOTH_VOICES", "error", 1, "", "suspensions in one voice only")
    if task.get("chain") and not chains(found):
        add("SU.CHAIN", "error", 1, "", "no chain of suspensions")
    for x in found:
        if x["consonant"]:
            add("SU.CONSONANT", "suggestion", x["beat"], x["voice"], x["figure"])   # p.68
    return F


def create(key, metre, basis_up, basis_lo, cantus, upper_s, lower_s, task, fragment=False):
    info = {}
    F, labs = tnd.analyse(key, metre, 2, basis_up, basis_lo, upper_s, lower_s, fragment, cantus,
                          delayed=True, out=info)
    F = [f for f in F if f.rule not in RHYTHM_RULES]
    info["pulse"] = 2
    found = suspensions_2v(info)
    basis = info["basis"]
    notes = {v: info["voices"][v][0] for v in ("upper", "lower")}
    n = info["n"]
    requirements(F, found, basis, notes, lambda t: min(t // 2, n - 1), task)
    for x in found:
        if x["moves"]:
            F.append(Finding("SU.MOVES", "warning", (x["beat"],), f"{x['voice']} {x['figure']}"))   # p.71
    return F, labs, found


def tie_voice(basis, ties):
    """A voice on two pulses a beat with ties at the given beats (1-based): the note of the beat
    before held over the first half, the beat's own note on the second."""
    out = []
    for i, x in enumerate(basis):
        if i == len(basis) - 1:
            out.append(str(x))
        elif i + 1 in ties:
            out += ["-", str(x)]
        else:
            out += [str(x), "-"]
    return " ".join(out)


def line_next(line, nt):
    k = line.index(nt)
    return line[k + 1] if k + 1 < len(line) else None


# --------------------------------------------------------------------------
# create3: three voices
# --------------------------------------------------------------------------
def create3(fx):
    task = fx.get("task", {})
    params = replace(t3k.PARAMS, none="off", delayed=True)
    info = {}
    F, labs = t3k.analyse(dict(fx, kind="suspension"), params, info=info)
    p, n, notes = info["pulse"], info["n"], info["notes"]
    edit = fx.get("edit", [])
    found = []
    for v, b, nt, nx in info["suspensions"]:
        if v not in edit:
            continue

        def at(w, t):
            return next(x for x in notes[w] if x.start <= t < x.end)
        # named as t3k_reference names them (p.153): from the lowest voice at the resolution, or
        # between the outer voices when the bass is suspended
        if v == "lower":
            name = t3k.suspension_name(at("upper", nx.start).pitch, nt.pitch, nx.pitch)
        else:
            lowest = min((at(w, nx.start) for w in ("upper", "middle", "lower")), key=lambda x: x.pitch.midi)
            name = t3k.suspension_name(lowest.pitch, nt.pitch, nx.pitch)
        found.append(dict(voice=v, beat=b + 1, figure=name, up=direction(nt.pitch, nx.pitch) > 0,
                          delayed=nx is not line_next(notes[v], nt), held=nt, resolution=nx,
                          consonant=consonant(name)))
    basis = {v: [P(x) for x in fx["basis"][v].replace("|", " ").split()] for v in ("upper", "middle", "lower")}
    requirements(F, found, basis, {v: notes[v] for v in edit}, lambda t: min(t // p, n - 1), task,
                 mk=lambda rule, sev, beat, voice, detail: t3k.Finding(rule, sev, beat, voice, detail))
    return F, labs, found


# --------------------------------------------------------------------------
# passage: a Stage VI line with several suspensions
# --------------------------------------------------------------------------
def passage(key, metre, cf_s, cp_s, cf_position, task):
    info = {}
    old = tnr.DELAYED
    tnr.DELAYED = True
    try:
        F, labs = tnf.analyse(key, metre, cf_s, cp_s, cf_position, info=info)
        found = passage_suspensions(info)
    finally:
        tnr.DELAYED = old
    need = task.get("count", 0)
    if need and len(found) < need:
        F.append(Finding("SU.COUNT", "error", (1,), f"{len(found)} of {need}"))
    for x in found:
        if x["consonant"]:
            F.append(Finding("SU.CONSONANT", "suggestion", (x["beat"],), x["figure"]))
    return F, labs, found


def passage_suspensions(info):
    g, path = info["grid"], info["path"]
    found = []
    for i in range(1, g.n):
        lo, hi = g.span(i)
        r = path[i]
        if r is None:
            continue
        own = g.inside(g.cp, i)
        for nt in own:
            if not nt.start < lo < nt.end or r.tones[own.index(nt)] is not None:
                continue
            later = [x for x in g.cp[g.cp.index(nt) + 1:] if x.start < hi]
            nx = tnr.resolution_of(nt, later, lambda x: x in own and r.tones[own.index(x)] is not None)
            if nx is None:
                continue
            a1, a2 = g.cf_at(lo), g.cf_at(nx.start)
            lo1, hi1 = g.lower_upper(a1.pitch, nt.pitch)
            lo2, hi2 = g.lower_upper(a2.pitch, nx.pitch)
            fig = figure(lo1, hi1, lo2, hi2)
            found.append(dict(voice="cp", beat=i + 1, figure=fig, up=direction(nt.pitch, nx.pitch) > 0,
                              delayed=later.index(nx) > 0, held=nt, resolution=nx, consonant=consonant(fig)))
    return found


# --------------------------------------------------------------------------
# The library's bases: where a single tie makes a clean suspension (for the exercise builder)
# --------------------------------------------------------------------------
def load_library():
    src = open(os.path.join(ROOT, "src/library/kennan.ts")).read()
    cantus = {}
    for m in re.finditer(r'original\(\s*"(kennan-k\d+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"(above|below)"', src):
        cantus[m.group(1)] = dict(key=m.group(2), metre=m.group(3), cf=m.group(4), side=m.group(5))
    body = src.split("export const KENNAN_BASES", 1)[1].split("};", 1)[0]
    bases = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', body))
    return cantus, bases


def bars_like(cf_s, line):
    lens = [len(b.split()) for b in cf_s.split("|")]
    out, i = [], 0
    for k in lens:
        out.append([str(x) for x in line[i:i + k]])
        i += k
    return out


def setting(c, basis_s):
    cf = [P(x) for x in c["cf"].replace("|", " ").split()]
    cp = [P(x) for x in basis_s.split()]
    cf_bars = tnd.parse_bars(c["cf"])
    cp_bars = bars_like(c["cf"], cp)
    if c["side"] == "below":
        return "upper", cf_bars, cp_bars, cf, cp
    return "lower", cp_bars, cf_bars, cp, cf


def spots_of(c, basis_s):
    """Every single tie that gives a suspension with no error or warning, and the largest clean
    set of them (for SU.COUNT), by brute force over the subsets."""
    cantus, up_bars, lo_bars, up, lo = setting(c, basis_s)
    key = parse_key(c["key"])
    n = len(up)
    single = []
    for v in ("upper", "lower"):
        for b in range(2, n):
            ties = {"upper": set(), "lower": set()}
            ties[v].add(b)
            F, _, found = create(key, c["metre"], up_bars, lo_bars, cantus,
                                 tie_voice(up, ties["upper"]), tie_voice(lo, ties["lower"]), {})
            bad = [f for f in F if f.severity in ("error", "warning")]
            if found and not bad and not found[0]["up"]:
                single.append((v, b, found[0]["figure"]))
    best = []
    for k in range(len(single), 0, -1):
        for combo in combinations(single, k):
            ties = {"upper": {b for v, b, _ in combo if v == "upper"}, "lower": {b for v, b, _ in combo if v == "lower"}}
            F, _, found = create(key, c["metre"], up_bars, lo_bars, cantus,
                                 tie_voice(up, ties["upper"]), tie_voice(lo, ties["lower"]), {})
            if not [f for f in F if f.severity in ("error", "warning")]:
                best = list(combo)
                break
        if best:
            break
    return single, best


def spots_report():
    cantus, bases = load_library()
    for cid, basis_s in bases.items():
        single, best = spots_of(cantus[cid], basis_s)
        s = ", ".join(f"{v[0]}{b} {fg}" for v, b, fg in single)
        bst = ", ".join(f"{v[0]}{b}" for v, b, _ in best)
        print(f"{cid:11} single: {s or '-'}\n{'':11} best set ({len(best)}): {bst or '-'}")


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------
def where(f):
    return f.bars[0] if hasattr(f, "bars") else f.at


def run_fixture(fx):
    key = parse_key(fx["key"]) if "key" in fx else None
    kind = fx["kind"]
    found = []
    if kind == "label":
        cf_bars = tn4.parse_bars(fx["cf"])
        cpt = tn4.parse_tokens(fx["cpt"])
        rows = labels(key, fx["metre"], cf_bars, cpt, fx["cfPosition"])
        F = check_labels(rows, {int(k): v for k, v in fx.get("student", {}).items()})
        got_rows = [f"{r['beat']}:{'/'.join(r['accept'])}{(' ' + r['figure']) if r['figure'] else ''}" for r in rows]
        want_rows = fx.get("labels")
        if want_rows is not None and got_rows != want_rows:
            return False, f"labels\n  got  {got_rows}\n  want {want_rows}"
    elif kind == "create":
        F, _, found = create(key, fx["metre"], tnd.parse_bars(fx["basis"]["upper"]), tnd.parse_bars(fx["basis"]["lower"]),
                             fx.get("cantus", "upper"), fx["upper"], fx["lower"], fx.get("task", {}),
                             fx.get("fragment", False))
    elif kind == "create3":
        F, _, found = create3(fx)
    elif kind == "passage":
        F, _, found = passage(key, fx["metre"], fx["cf"], fx["cpt"], fx["cfPosition"], fx.get("task", {}))
        if "expectOff" in fx:
            old = tnr.DELAYED
            tnr.DELAYED = False
            try:
                off, _ = tnf.analyse(key, fx["metre"], fx["cf"], fx["cpt"], fx["cfPosition"])
            finally:
                tnr.DELAYED = old
            got_off = sorted((f.rule, f.severity, f.bars[0]) for f in off)
            want_off = sorted((e["rule"], e["severity"], e["beat"]) for e in fx["expectOff"])
            if got_off != want_off:
                return False, f"delayed off\n  got  {got_off}\n  want {want_off}"
    elif kind == "delayed":
        # the same texture with delayed resolutions off and on: Q251's difference
        args = (key, fx["metre"], fx["pulse"], tnd.parse_bars(fx["basis"]["upper"]), tnd.parse_bars(fx["basis"]["lower"]),
                fx["upper"], fx["lower"], False, fx.get("cantus", "upper"))
        off, _ = tnd.analyse(*args, delayed=False)
        info = {}
        F, _ = tnd.analyse(*args, delayed=True, out=info)
        info["pulse"] = fx["pulse"]
        found = suspensions_2v(info)
        got_off = sorted((f.rule, f.severity, f.bars[0]) for f in off)
        want_off = sorted((e["rule"], e["severity"], e["beat"]) for e in fx["expectOff"])
        if got_off != want_off:
            return False, f"delayed off\n  got  {got_off}\n  want {want_off}"
    else:
        return False, f"unknown kind {kind}"
    got = sorted((f.rule, f.severity, where(f)) for f in F)
    want = sorted((e["rule"], e["severity"], e["beat"]) for e in fx["expect"])
    if got != want:
        return False, f"\n  got  {got}\n  want {want}\n" + "\n".join(f"    {f}" for f in F)
    if "suspensions" in fx:
        g = [f"{s['voice']} {s['beat']} {s['figure']}{' up' if s['up'] else ''}{' delayed' if s['delayed'] else ''}"
             for s in sorted(found, key=lambda s: (s["beat"], s["voice"]))]
        if g != fx["suspensions"]:
            return False, f"suspensions\n  got  {g}\n  want {fx['suspensions']}"
    if "chains" in fx:
        g = [f"{v} {'-'.join(map(str, bs))}" for v, bs in chains(found)]
        if g != fx["chains"]:
            return False, f"chains\n  got  {g}\n  want {fx['chains']}"
    return True, ""


def run_fixtures(path):
    data = json.load(open(path))
    ok = 0
    for fx in data["fixtures"]:
        good, why = run_fixture(fx)
        print(f"{'ok  ' if good else 'FAIL'} {fx['id']} {why}")
        ok += good
    print(f"\n{ok}/{len(data['fixtures'])} fixtures pass")
    return ok == len(data["fixtures"])


def main(argv):
    if len(argv) >= 2 and argv[1] == "--spots":
        spots_report()
        return 0
    if len(argv) >= 2 and argv[1] == "--labels":
        key, metre, pos, cf, cpt = argv[2:7]
        for r in labels(parse_key(key), metre, tn4.parse_bars(cf), tn4.parse_tokens(cpt), pos):
            print(r)
        return 0
    return 0 if all(run_fixtures(p) for p in argv[1:]) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
