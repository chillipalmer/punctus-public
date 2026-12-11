# Bach chorale phrases as exercises, with Bach's own answer

Status: draft 3 (2026-12-11); two voices in the app (§4); three voices researched (§6), not yet in the app. Shared contracts: `fixtures/bach-chorales.json` (40 fixtures, two voices), checked by `tools/bach_reference.py`, and `fixtures/bach-chorales-three.json` (33 fixtures, three voices), checked by `tools/t3k_reference.py`. Profiles: Bach practice (`rulebook-bach-practice.md`) and Kennan's tonal profile.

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

Q138–Q140 (two voices) and Q141–Q143 (three voices) in `open-questions.md`.

## 6. Three voices: Bach's alto or tenor as the answer

A chorale has four voices, and the two-voice exercise uses only the outer two. Kennan's own three-voice exercise fits the chorale better (p.161): the outer voices are given and the student writes the voice between them. Here the given voices are Bach's soprano and bass, and Bach's alto or tenor is the kept answer. The engine is the "middle" exercise of Kennan's later three-voice work (`rulebook-three-voice-kennan.md`, `three/kennan.ts`), so nothing new is needed in the rules.

### 6.1 How a phrase becomes an exercise

1. The phrase is cut at its fermata as in §2, and read in the same key.
2. Soprano, alto or tenor, and bass are written as Bach wrote them, one token per eighth (pulse 2). Phrases with shorter notes (sixteenths, dotted eighths) are left out: 492 of 1,583.
3. Each phrase gives two candidate exercises, one with the alto as the middle voice and one with the tenor. The voice that is left out is simply not there.
4. A phrase that opens or closes away from the tonic is judged as a fragment (no opening or final-cadence rules), as Kennan's inner phrases would be.

### 6.2 What the measurement found

Bach's inner voices rarely pass Kennan's three-voice rules once the fourth voice is gone, because they were written to complete a four-voice chord:

* As full exercises, 17 of the 1,102 phrases on the eighth grid have an alto or tenor with no error; as fragments, 48. Read one note a beat instead (as in §2), the numbers are 21 and 51 of 1,583.
* The commonest errors are a chord with no third (`TN3.CHORD.NO_THIRD`: the left-out voice had it), dissonances that resolve in the left-out voice (`TN2.NHT.UNRESOLVED`, `TN.VERT.DISSONANT`, `TND.NHT.CLASH`), and phrases that modulate (`TN.KEY.CHROMATIC`). Read one note a beat, 71 of the 99 lines with a single error have only the missing third.
* Bach practice does not change this: none of its settings touches chord completeness.

So the exercises keep Bach's lines exactly, as written, and accept the smaller set rather than reducing or editing them (Q141, Q142).

### 6.3 The fixtures

`fixtures/bach-chorales-three.json`: the 33 lines with no error that the DCML encoding confirms note for note in all three voices (18 more come from chorales DCML does not encode and were left out; one disagreed). Duplicate settings were dropped.

* 25 chorales; 20 alto and 13 tenor; 12 full phrases and 21 fragments.
* 12 keys, 29 in 4/4 and 4 in 3/4. Most are major (28 of 33).
* They are short: 4 to 10 beats (1 to 3 bars and the final note).
* What the rules still report: suggestions only, apart from 11 warnings (`TN.OPEN.TONIC` 7, `TN3.CHORD.DOUBLED_FIFTH` 2, `TN.HARM.HELD` 1, `TN.HARM.NO_CHORD` 1). The common suggestions are a pulse with no new note (`TND.PULSE.GAP`, 81: Bach's quarter-note chorale motion) and a middle voice that repeats (16).
* Ids `BC3-<BWV>-<phrase>-<A|T>`; `answerVoice` names the voice the answer came from.

### 6.4 App plan

1. `src/library/bachChoralesThree.ts`: the 33 exercises as "middle" exercises of the Kennan later three-voice unit, in a picker group "Bach chorales, with Bach's own answer", under Kennan's profile and Bach practice.
2. Offer only those with a solution free of errors and warnings (the existing middle-voice solver); the others stay as fixtures. Bach's own line may carry a warning and still be shown as the answer.
3. Bach's alto or tenor is shown as "Bach's own solution", read-only, like the two-voice chorales.
4. Tests: library and fixtures agree; Bach's line has no error in the TypeScript engine; each offered exercise has a clean solution; one e2e test.
