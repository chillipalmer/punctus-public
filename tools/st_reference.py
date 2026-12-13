#!/usr/bin/env python3
"""
Punctus self-test reference: checks the question bank for Kennan's end-of-chapter self-tests
(docs/self-tests.md, fixtures/self-tests.json).

Kennan closes chapters 3, 6 and 11 with short questions on what the chapters taught (pp.34, 78,
162-163). Punctus asks its own multiple-choice questions on the same topics (owner decision
2026-12-13: multiple choice, marked by Punctus with an explanation; Kennan's wording stays his).
There is nothing to compute, so this tool checks what can go wrong in a bank of questions:

  * shape: every question has a prompt ending in "?", four different options, one answer
    (an index into the options), and an explanation;
  * sources: every page cited lies in the chapters the self-test covers, and every one of
    Kennan's own questions (kennanItems) is answered by at least one of ours;
  * links: every lesson named in `taught` exists in src/learn, every rule ID in `rules` is
    defined in a rulebook under docs/, and the coverage item exists in tools/coverage;
  * fairness: the right option does not give itself away by its length. No wrong option is
    more than twice as long as the right one, and the right one is at most 1.6 times the median
    length of the wrong ones.

Usage:
    python3 -I tools/st_reference.py fixtures/self-tests.json
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Printed pages of Kennan's chapters (4th ed.).
CHAPTER_PAGES = {1: (1, 4), 2: (5, 18), 3: (19, 34), 4: (35, 50), 5: (51, 64), 6: (65, 78),
                 11: (145, 163)}


def pages_of(cite: str) -> list[int]:
    """'pp.32-33' -> [32, 33]; 'pp.35, 65' -> [35, 65]."""
    out: list[int] = []
    for a, b in re.findall(r"(\d+)(?:-(\d+))?", cite):
        out.extend(range(int(a), int(b or a) + 1))
    return out


def lesson_ids() -> set[str]:
    ids: set[str] = set()
    for f in (ROOT / "src" / "learn").glob("*.ts"):
        ids.update(re.findall(r'^\s+id: "(\d+\.\d+)",$', f.read_text(), re.M))
    return ids


def rulebook_text() -> str:
    return "\n".join(f.read_text() for f in (ROOT / "docs").glob("*.md"))


def coverage_ids() -> set[str]:
    text = (ROOT / "tools" / "coverage" / "kennan_items.py").read_text()
    return set(re.findall(r'id="([A-Z]+\.[0-9A-Z.]+)"', text))


def check(bank: dict) -> list[str]:
    errs: list[str] = []
    lessons, rules, cov = lesson_ids(), rulebook_text(), coverage_ids()
    seen: set[str] = set()
    for t in bank["tests"]:
        tid = t["id"]
        if t["coverage"] not in cov:
            errs.append(f"{tid}: coverage item {t['coverage']} unknown")
        lo = min(CHAPTER_PAGES[c][0] for c in t["chapters"])
        hi = max(CHAPTER_PAGES[c][1] for c in t["chapters"])
        items = set()
        for q in t["questions"]:
            qid = q["id"]
            if qid in seen:
                errs.append(f"{qid}: duplicate id")
            seen.add(qid)
            items.add(q["kennanItem"])
            if not q["prompt"].endswith("?"):
                errs.append(f"{qid}: prompt does not end with '?'")
            opts = q["options"]
            if len(opts) != 4 or len(set(opts)) != 4:
                errs.append(f"{qid}: needs four different options")
            if not (0 <= q["answer"] < len(opts)):
                errs.append(f"{qid}: answer index out of range")
            elif len(opts) == 4:
                right = len(opts[q["answer"]])
                wrong = sorted(len(o) for i, o in enumerate(opts) if i != q["answer"])
                if right > 1.6 * wrong[1]:
                    errs.append(f"{qid}: the right option is much longer than the others")
                for o in opts:
                    if len(o) > 2 * right + 10:
                        errs.append(f"{qid}: option much longer than the answer: {o!r}")
            if len(q["explanation"]) < 40:
                errs.append(f"{qid}: explanation too short")
            for p in pages_of(q["pages"]):
                if not lo <= p <= hi:
                    errs.append(f"{qid}: page {p} outside chapters {t['chapters']}")
            if not q["taught"]:
                errs.append(f"{qid}: no lesson named")
            for lid in q["taught"]:
                if lid not in lessons:
                    errs.append(f"{qid}: lesson {lid} not found in src/learn")
            for r in q["rules"]:
                if not re.search(rf"\b{re.escape(r)}\b", rules):
                    errs.append(f"{qid}: rule {r} not found in docs/")
        want = set(range(1, bank["kennanItems"][tid] + 1))
        if items != want:
            errs.append(f"{tid}: Kennan's items {sorted(want - items)} unanswered, {sorted(items - want)} unknown")
    return errs


def main(argv: list[str]) -> int:
    path = Path(argv[1]) if len(argv) > 1 else ROOT / "fixtures" / "self-tests.json"
    bank = json.loads(path.read_text())
    errs = check(bank)
    n = sum(len(t["questions"]) for t in bank["tests"])
    for e in errs:
        print("FAIL", e)
    print(f"{n - len({e.split(':')[0] for e in errs if e.startswith('ST')})}/{n} questions pass, "
          f"{len(bank['tests'])} self-tests, {len(errs)} problems")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
