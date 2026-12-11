# Bach chorale phrases as exercises, with Bach's own answer

Status: draft 1 (2026-12-11), research only. Shared contract: `fixtures/bach-chorales.json` (40 fixtures), checked by `tools/bach_reference.py`. Profiles: Bach practice (`rulebook-bach-practice.md`) and Kennan's tonal profile.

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

Of the 1,599 phrases in 257 chorales, 196 have no error under Bach practice and 159 under Kennan. Most of the others have a passing note in the bass on the beat, or modulate. Of the 137 clean phrases that the DCML encoding confirms, with 6 to 12 beats, 40 were chosen, one per chorale, for variety: 15 keys (25 major, 15 minor), 35 in 4/4 and 5 in 3/4. Duplicate settings (the same melody and bass in two chorales) were dropped.

## 3. What the rules find in Bach's answers

* Under Bach practice no answer has an error. The warnings are mostly the distance between soprano and bass (`CP1.SPACING.WIDE`, 51: Bach's bass often lies more than two octaves below), an opening on a chord other than the tonic (`TN.OPEN.TONIC`, 18: most phrases are inner phrases), octaves on a strong beat (`TN.VERT.OCTAVE`, 16) and the share of perfect intervals (14).
* Under Kennan 6 of the 40 have an error, each a repeated note in the bass (`TN.MEL.REPEAT`): BC-168.6-5, BC-298-1, BC-309-1, BC-320-2, BC-336-2 and BC-391-2.

## 4. App plan (after review)

1. A library group "Bach chorales" in the tonal stage: the 40 phrases as metred cantus, the melody above, `kennan: ["above"]`, tagged with their BWV and phrase.
2. Offered under Bach practice (all 40) and Kennan (the 34 without an error under his rules).
3. Bach's bass is the exercise's model answer, labelled "Bach's answer", in the solution panel and the model view, like Fux's figures.
4. Tests: the fixtures through the TS engine under both profiles; one e2e test that loads a chorale and shows Bach's answer.

Later: Kennan's three-voice exercise "a middle voice for a chorale melody and bass" (p.161, Workbook p.51), with Bach's alto or tenor as the answer, after the same measurement.

## 5. Open questions

Q138–Q140 in `open-questions.md`.
