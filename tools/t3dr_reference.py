#!/usr/bin/env python3
"""Three-voice error detection (docs/rulebook-tonal-drills.md §6; Kennan's Workbook pp.45-46).

A drill is a clean three-voice setting with one note changed so that the stage's checker finds
exactly one error or warning: 1:1 on tools/t3_reference.py (Kennan's three-voice rules), 2:1 on
tools/t3k_reference.py (a 1:1 converted to two notes a beat, the motion shared). This adds no
rules; it checks the shared fixtures (fixtures/three-voice-drills.json):

    python3 -I tools/t3dr_reference.py [fixtures/three-voice-drills.json]
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tn_reference as tn  # noqa: E402
import t3_reference as t3  # noqa: E402
import t3k_reference as t3k  # noqa: E402
import tdr_reference as tdr  # noqa: E402
from fs_reference import P  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VS = ("upper", "middle", "lower")


def verdict(fx, voices):
    """The stage checker's findings at error and warning for these voices."""
    if fx["stage"] == "1:1":
        bars = {v: t3.parse_bars(voices[v]) for v in VS}
        F, _ = t3.analyse_tonal(tn.parse_key(fx["key"]), fx["metre"], bars, fx["cf"])
    else:
        F, _ = t3k.analyse(dict(key=fx["key"], metre=fx["metre"], kind="convert", pulse=fx["pulse"],
                                cf=fx["cf"], basis_cf=fx["cf"], basis=fx["basis"], voices=voices,
                                edit=list(VS)))
    return [f for f in F if f.severity in ("error", "warning")]


def tokens(s):
    return s.replace("|", " ").split()


def drills(fx, voices, span=7):
    """Every one-note change that leaves exactly one error or warning: [(voice, index, pitch,
    finding)]. In 1:1 the cantus stays; in 2:1 every voice is the student's (the whole setting
    is converted), but the first and last notes of a voice stay."""
    key = tn.parse_key(fx["key"])
    out = []
    for v in VS:
        if fx["stage"] == "1:1" and v == fx["cf"]:
            continue
        toks = tokens(voices[v])
        struck = [i for i, t in enumerate(toks) if t not in ("-", "_")]
        for k in struck[1:-1]:
            p0 = P(toks[k])
            for p in tdr.scale_pitches(key, p0.midi - span, p0.midi + span):
                if p.midi == p0.midi:
                    continue
                nt = toks[:k] + [str(p)] + toks[k + 1:]
                F = verdict(fx, dict(voices, **{v: rebar(voices[v], nt)}))
                if len(F) == 1:
                    out.append((v, k, p, F[0]))
    return out


def rebar(barred, toks):
    """Tokens back into the bars of `barred`."""
    sizes = [len(b.split()) for b in barred.split("|")]
    out, k = [], 0
    for s in sizes:
        out.append(" ".join(toks[k:k + s]))
        k += s
    return " | ".join(out)


def run_fixtures(path):
    data = json.load(open(path))
    failures = 0
    for fx in data["fixtures"]:
        problems = []
        if verdict(fx, fx["clean"]):
            problems.append(f"the clean setting is not clean: {verdict(fx, fx['clean'])}")
        diff = [(v, i) for v in VS
                for i, (a, b) in enumerate(zip(tokens(fx["clean"][v]), tokens(fx["drill"][v]))) if a != b]
        if len(diff) != 1 or any(len(tokens(fx["clean"][v])) != len(tokens(fx["drill"][v])) for v in VS):
            problems.append(f"the drill differs from the clean setting in {len(diff)} notes")
        if fx["stage"] == "1:1" and diff and diff[0][0] == fx["cf"]:
            problems.append("a 1:1 drill changes the cantus")
        got = sorted(f"{f.rule} {f.severity} {f.at} {f.voices}" for f in verdict(fx, fx["drill"]))
        a = fx["answer"]
        want = [f"{a['rule']} {a['severity']} {a['at']} {a['voices']}"]
        if got != want:
            problems.append(f"found {got}, expected {want}")
        print(f"{'PASS' if not problems else 'FAIL'} {fx['id']}  {a['rule']}")
        for p in problems:
            print("    " + p)
        failures += bool(problems)
    print(f"\n{len(data['fixtures']) - failures}/{len(data['fixtures'])} fixtures pass")
    return failures


if __name__ == "__main__":
    a = sys.argv[1:]
    sys.exit(1 if run_fixtures(a[0] if a else os.path.join(ROOT, "fixtures/three-voice-drills.json")) else 0)
