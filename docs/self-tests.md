# Self-tests (Kennan's end-of-chapter questions)

Status: research and app (2026-12-13), package P9 of milestone M2a. In the app: lessons 10.7, 12.6 and 14.6. Questions: `fixtures/self-tests.json`, checked by `tools/st_reference.py`. Open questions Q280-Q283.

## 1. What Kennan does

Kennan ends chapters 3, 6, 7, 8, 9, 10, 11, 13 and later ones with a short "Self-Test": six to eight questions in a sentence or two each, on what the chapters just taught (4th ed. pp.34, 78, 90, 114, 123, 144, 162-163, 185, ...). The answers are not printed. The questions ask for terms ("What is a step-progression?"), reasons ("Why are parallel octaves ruled out?") and rules of thumb ("Which chord member is normally omitted?").

Only three of those chapters are built in Punctus so far, so this package covers three self-tests:

| Self-test | Kennan | Covers | Kennan's questions | Ours | Lands in |
|---|---|---|---|---|---|
| ST-K3 | p.34 | ch.2 (the single line), ch.3 (two-voice principles) | 8 | 10 | lesson 10.7, end of Unit 10 |
| ST-K6 | p.78 | ch.4 (1:1, 2:1), ch.5 (chromaticism), ch.6 (3:1, 4:1, syncopation) | 7 | 9 | lesson 12.6, end of Unit 12 |
| ST-K11 | pp.162-163 | ch.11 (three voices) | 8 | 8 | lesson 14.6, end of Unit 14 |

The other self-tests come with their chapters (suite forms, canon, invertible counterpoint, the invention, imitation, fugue), in M2b and later (Q281).

## 2. Format (owner decision, 2026-12-13)

Multiple choice, marked by Punctus, with an explanation after each answer. The questions and their wording are our own, on Kennan's topics; his text is not quoted (his book is in copyright). Each question has:

* `prompt`: one question, ending in "?";
* `options`: four answers, the right one first in the file (`answer: 0`); the app shuffles them;
* `explanation`: two or three sentences that give the reason, shown whether the answer was right or wrong;
* `kennanItem`: which of Kennan's questions it answers (each of his is answered at least once);
* `pages`: where Kennan teaches it, within the chapters the self-test covers;
* `taught`: the Punctus lessons that teach it (the app PR fills any gap, §4);
* `rules`: rule IDs that check it in the exercises, where there are any.

Where one of Kennan's questions has a two-part answer, there are two of ours (the fourth: how it is treated, and when it may be essential; the suspensions to avoid: 2-1, the resolution to a fourth, and 6-5 against 4-5). Kennan's "What is a step-progression?" comes with a second question on his eight factors that make a note stand out (p.8, KEN.02.03), since step-progressions are the last of the eight.

A wrong option is something a student might believe: often the reason for a neighbouring rule (parallel fifths imply parallel triads; a raised note is the third of an applied dominant). Options must not give the answer away by their length: `st_reference.py` fails a question whose right option is more than 1.6 times the median length of the wrong ones, or whose wrong option is more than twice the right one's.

## 3. The questions

### Self-test: chapters 2 and 3 (Kennan p.34; lesson 10.7)

| ID | Kennan's item | Pages | Our question | Taught in |
|---|---|---|---|---|
| ST3-01 | 1 | p.32 | In two-voice tonal counterpoint, how is a perfect fourth between the voices treated? | 10.1 |
| ST3-02 | 1 | pp.32-33 | When can a fourth between two voices belong to the chord (be essential)? | 10.1 |
| ST3-03 | 2 | p.20 | Why are parallel octaves ruled out between two voices? | 10.1 |
| ST3-04 | 3 | p.30 | What makes an interval between the voices unessential? | 10.1 |
| ST3-05 | 4 | p.31 | Which three intervals between the voices are the most usable in two-voice counterpoint of this style? | 10.1, 10.3 |
| ST3-06 | 5 | pp.25-27 | Which of these is NOT one of the proper uses of an implied 6/4 chord? | 10.2, 10.6 |
| ST3-07 | 6 | p.25 | How are iii6 and vi6 used in this style? | 10.2 |
| ST3-08 | 7 | p.8 | What is a step-progression? | 16.1 |
| ST3-09 | 8 | pp.14-15 | Why should a line avoid two leaps of a fourth in the same direction when every note is a chord tone? | 16.2 |
| ST3-10 | 7 | p.8 | Which of these does NOT normally make a note stand out in a melody? | 16.1 |

### Self-test: chapters 4 to 6 (Kennan p.78; lesson 12.6)

| ID | Kennan's item | Pages | Our question | Taught in |
|---|---|---|---|---|
| ST6-01 | 1 | p.68 | Which two things make suspensions interesting? | 12.1, 12.2 |
| ST6-02 | 2 | pp.35, 65 | What is fourth species usually called? | 12.1 |
| ST6-03 | 3 | pp.53-54 | Which kind of modulation is by far the most common in eighteenth-century music? | 10.5 |
| ST6-04 | 4 | p.56 | A note that is chromatically lowered usually works best as which part of which chord? | 10.4 |
| ST6-05 | 5 | p.40 | What does the word appoggiatura mean? | 11.1 |
| ST6-06 | 6 | pp.42, 68 | What is a suspension that resolves upward sometimes called? | 12.2 |
| ST6-07 | 7 | p.68 | Which suspension should be avoided in two voices? | 12.2 |
| ST6-08 | 7 | p.68 | Why is a suspension that resolves to a perfect fourth (such as 5-4) avoided in two voices? | 12.2 |
| ST6-09 | 7 | p.68 | Of the two suspensions that resolve to a fifth, which is really usable? | 12.2 |

### Self-test: chapter 11 (Kennan pp.162-163; lesson 14.6)

| ID | Kennan's item | Pages | Our question | Taught in |
|---|---|---|---|---|
| ST11-01 | 1 | pp.145, 149 | What is gained by writing in three voices rather than two or four? | 14.1 |
| ST11-02 | 2 | pp.152-153 | In three voices, which two voices give a suspension its figures (such as 4-3)? | 14.2 |
| ST11-03 | 3 | p.154 | When a suspension lasts more than one beat, on which kind of beat must the suspended note fall? | 12.2, 14.2 |
| ST11-04 | 4 | p.156 | Why is the third of a triad seldom left out in three voices? | 14.1 |
| ST11-05 | 5 | p.157 | When three voices imply a seventh chord, which member is normally left out? | 14.1 |
| ST11-06 | 6 | p.158 | When is a diminished fifth moving to a perfect fifth acceptable in three-voice note against note? | 14.1 |
| ST11-07 | 7 | p.156 | When is a doubled fifth or doubled third acceptable in three-voice note against note? | 14.1 |
| ST11-08 | 8 | p.157 | Why is a fourth between voices treated differently in three voices? | 14.1 |

The explanations are in the fixture file.

## 4. In the app (next PR)

* A drill kind `quiz` in `src/learn/content.ts`: text questions, no score; the same card as the frame and mode drills (`ChoiceDrillCard`), with the options shuffled by the seed and every question asked once, in order.
* Lessons 10.7 "Self-test: chapters 2 and 3", 12.6 "Self-test: chapters 4 to 6" and 14.6 "Self-test: three voices", each a short introduction and the quiz.
* Lesson text added where a question asks for something not yet said: why parallel octaves are ruled out, essential and unessential intervals, the weak-beat essential fourth (10.1); "appoggiatura" means leaning (11.1); which notes stand out and step-progressions (16.1, KEN.02.03); the two ways suspensions create interest (12.1); a lowered note as the seventh of an applied dominant (10.4); the advantages of three voices, the fourth between the upper voices, sevenths without their fifth, d5 to P5 between the upper voices, doubled thirds and fifths (14.1); suspension figures from the bass, and the strong beat for longer suspensions (14.2).
* Coverage: KEN.03.ST, KEN.06.ST, KEN.11.ST full; KEN.02.03 full (taught in 16.1).
* A test that every lesson in `taught` comes before the self-test's lesson in the course order (Course B runs Units 16, 10, 11, 12, 14).

## 5. Reading pages

The package also lists reading pages (KEN.01.01, KEN.02.03, KEN.02.A3, KEN.08.09-10, KEN.17.04-05). Only the first two belong to built chapters:

* KEN.02.03, which notes stand out (p.8): a section of lesson 16.1, as above.
* KEN.01.01, Kennan's opening chapter (pp.1-4: what counterpoint is, the eighteenth-century style, strict and free counterpoint): a short introduction at the top of lesson 16.1, our own words, since Course B starts there.
* KEN.02.A3 (find step-progressions in Baroque music) needs PD scores to mark and waits for analysis (P11). KEN.08.09-10 (enigma and spiral canons) and KEN.17.04-05 (fugue types, fugue and the medium) come with canon and fugue (Q282).

## 6. Open questions

Q280-Q283 in `open-questions.md`.
