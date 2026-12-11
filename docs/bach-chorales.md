# Bach chorale phrases as exercises, with Bach's own answer

Status: draft 2 (2026-12-11); in the app (§4). Shared contract: `fixtures/bach-chorales.json` (40 fixtures), checked by `tools/bach_reference.py`. Profiles: Bach practice (`rulebook-bach-practice.md`) and Kennan's tonal profile.

The project owner asked for "Bach's answers wherever possible" (2026-12-11). Bach never set Punctus's cantus, so the exercise has to come from him too. His chorale phrases fit Kennan's note-against-note stage closely: one melody note a beat, two to four bars, a cadence at the fermata. The student is given the melody and writes the bass; Bach's own bass is the kept answer, shown the way Fux's figures are.

## 1. Source and licence

* Notes: Craig Stuart Sapp's Humdrum edition of the 371 four-part chorales (`craigsapp/bach-370-chorales`), as normalised in the project owner's Bach corpus (`chillipalmer/Bach-corpus`, branch `phase1/bulk`, source `sapp370`, encodings graded A). Its fermatas mark the phrase ends.
* Licence: the edition's repository states CC BY-NC-SA 4.0, but Sapp gave permission by email on 2026-12-08 to reuse his encodings as essentially public domain, with no attribution required (recorded in the corpus at `sources/permissions/2026-12-08-sapp.md`). The project owner confirmed on 2026-12-11 that this permission covers Punctus. The music itself is public domain.
* Check: every phrase was extracted again from the independent DCML chorale encoding (CC0) and agrees note for note.

## 2. How a phrase becomes an exercise

1. The melody (the soprano spine) is cut after each fermata.
2. On each beat (a quarter in 4/4 and 3/4), the soprano and bass notes sounding at that moment are taken. Passing and neighbour eighths between beats are left out, as in Kennan's reductions of Bach.
3. The phrase is read in the key of its last bass note, major or minor, whichever gives fewer errors.
4. It is judged as a full exercise: opening and cadence rules apply.

Of the 1,599 phrases in 257 chorales, 196 have no error under Bach practice and 159 under Kennan. Most of the others have a passing note in the bass on the beat, or modulate. Of the 137 clean phrases that the DCML encoding confirms, 129 have 6 to 12 beats, and 90 of those can be answered with no error or warning under Kennan's rules (the solver finds such a bass; the app offers only exercises that can). From these 40 were chosen, one per chorale, for variety: 15 keys (24 major, 16 minor), 36 in 4/4 and 4 in 3/4. Duplicate settings (the same melody and bass in two chorales) were dropped.

## 3. What the rules find in Bach's answers

* Under Bach practice no answer has an error. The warnings are mostly the distance between soprano and bass (`CP1.SPACING.WIDE`, 45: Bach's bass often lies more than two octaves below), octaves on a strong beat (`TN.VERT.OCTAVE`, 14), the share of perfect intervals (13) and an opening on a chord other than the tonic (`TN.OPEN.TONIC`, 13: most phrases are inner phrases).
* Under Kennan 5 of the 40 have an error, each a repeated note in the bass (`TN.MEL.REPEAT`): BC-168.6-5, BC-298-1, BC-309-1, BC-320-2 and BC-333-2.

## 4. In the app

Built 2026-12-11 after the project owner's review:

1. `src/library/bachChorales.ts`: the 40 phrases as metred cantus of the tonal stage (ids `bach-bwv<BWV>-p<phrase>`), the melody above and the bass to write, in a picker group "Bach chorales, with Bach's own answer". Stage I only: the later stages offer only cantus with kept answers.
2. Offered under Bach practice (all 40) and Kennan's profile (the 35 his rules pass), by the entry's `profiles` (Q140).
3. Bach's bass is the exercise's model solution ("Bach's own solution"), read-only beside the exercise like Fux's figures (`library/models.ts`, `tonal` models).
4. Tests: `src/library/bachChorales.test.ts` (the library and the fixtures agree; Bach's answer has no error under Bach practice; what each profile offers), `src/library/kennan.test.ts` (each exercise has a solution free of errors and warnings), `tests/e2e/bachChorales.spec.ts`.

## 5. Open questions

Q138–Q140 in `open-questions.md`.
