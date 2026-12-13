# Learn section

Status: milestones L1–L4 (2026-12-07), Unit 5 Second species (stage 3) Unit 6 Third species (stage 4) Unit 7 Fourth species (stage 5), Unit 8 Fifth species (stage 6) and Unit 9 Linking the species (2026-12-08); Course B Unit X Note against note in a key (2026-12-10). Stage 2 of the post-MVP roadmap. Brief §4 (Learn) and §5 (Course A).

## What is built

* **Navigation.** A Practice / Learn switch above the workspace. `#learn` opens the list of units and `#learn/1.2` opens a lesson, so lessons can be linked and the back button works. The workspace stays mounted while you read, so an exercise in progress keeps its place. A class link (`#class=`) still opens Practice.
* **Lessons** are data in `src/learn/content.ts`: sections of short paragraphs, musical examples, a summary ("In short"), one or more drills and the sources.
* **Examples** are ordinary scores (`src/learn/examples.ts`), engraved and played by the same code as the workspace. Two-voice examples show the interval numbers between the staves.
* **Drills** (`src/learn/drills.ts`): count the interval, name it, or sort it into perfect, imperfect or dissonant. Each drill is either by eye (the notes are shown) or by ear (the notes appear after answering). Questions are seeded, and every answer is recomputed by the theory layer.

## How correctness is kept

* Every example states what it shows (interval names or consonance classes). `src/learn/learn.test.ts` checks each statement against `music/intervals`, the same code the checker uses. An example can't teach something the checker contradicts.
* Line examples in Units 2 and 3 list every rule they break (none for a good line). The test judges each line with the app's own engine: as a counterpoint melody using only the melodic rules (`src/learn/lines.ts`), or as a cantus using the CF rules. So a "good" example is one the checker passes, and a "weak" one breaks exactly the rules the caption names.
* "Find the weak spot" drills use curated lines where the rules find exactly one place. The explanation shown is the app's own feedback text for that rule.
* Every drill question's answer is recomputed from its two notes, and the tests run each drill on several seeds.
* Text is original. It paraphrases the sources and cites pages where a source is used. Rudiments that no source in the project states specifically are marked "General music theory".

## Review

Each lesson is `draft` until the maintainer has reviewed it (roadmap decision 2). Draft lessons show "Draft lesson: not yet reviewed" to the learner. To mark a lesson reviewed, set its `status` to `"reviewed"`.

## Plan for the rest of stage 2

* **L1 (this milestone):** the Learn page, and Unit 1 Intervals (lessons 1.1–1.4 with drills).
* **L2 (done):** Unit 2 Melody (2.1–2.4) and Unit 3 The cantus firmus (3.1–3.2), with good and weak lines and "find the weak spot" drills; lesson 3.3 The modes (Fux 1725 pp.143–145, 221–231) with a "name the mode" drill, added 2026-12-13.
* **L3 (done):** Unit 4 First species (4.1 Note against note, 4.2 Four kinds of motion, 4.3 Parallel and hidden fifths and octaves, 4.4 The cadence), with motion drills by eye and by ear. Every example's findings are checked against the engine in learn.test.ts.
* **L4 (done):** recommendations. The progress history counts errors by rule; `src/learn/recommend.ts` maps each rule to the lesson that teaches it (rules no lesson teaches yet are listed as untaught, and a test keeps every rule in one list or the other). The Learn page shows "Suggested for you": up to three lessons for the learner's most frequent errors (Brief §20).

## Stage 3: Unit 5 Second species

* **5.1 Two notes against one**, **5.2 Dissonance on the weak beat**, **5.3 Fifths and octaves in second species**, **5.4 Three notes against one (3:1)** (`src/learn/unit5.ts`), drafts for review like the others.
* Examples can now divide a bar: a voice written with bar lines (`r D5 | A4 B4 | … | D5`) holds one whole note or two half notes per bar, with `r` for the opening half rest. The divided voice is the counterpoint.
* Two-voice 2:1 examples (`duo.species: 2`) are judged by the second-species checker, and learn.test.ts checks that each raises exactly the findings listed, as in Unit 4. All examples are original.
* Suggestions now cover second species: the CP2 rules each lesson teaches point to it; the three CP2 rules no lesson teaches yet (same interval on many downbeats, leap across the bar line, afterbeat fifths) are listed as untaught.

## Stage 4: Unit 6 Third species

* **6.1 Four notes against one**, **6.2 Dissonance in quarters**, **6.3 Fifths, octaves and the line in quarters** (`src/learn/unit6.ts`), drafts for review like the others.
* Examples can hold four quarters per bar. A one-bar third-species counterpoint needs no bar line (`A4 G4 A4 B4`); `duo.cantus` says which voice is the cantus.
* Two-voice 4:1 examples (`duo.species: 3`) are judged by the third-species checker, and learn.test.ts checks that each raises exactly the findings listed. All examples are original Punctus fixtures (`fixtures/third-species.json`).
* Suggestions cover third species: every CP3 rule points to the lesson that teaches it.

## Stage 5: Unit 7 Fourth species

* **7.1 Syncopation**, **7.2 Suspensions**, **7.3 Fifths, octaves and the cadence in syncopation** (`src/learn/unit7.ts`), drafts for review like the others.
* Examples can hold ties: `~` on the first half of a bar is the note before, tied over (`r A4 | ~ D5 | ~ C5`), and the engraving draws the tie.
* Two-voice examples with `duo.species: 4` are judged by the fourth-species checker, and learn.test.ts checks that each raises exactly the findings listed. All examples are original Punctus fixtures (`fixtures/fourth-species.json`).
* Suggestions cover fourth species: every CP4 rule points to the lesson that teaches it.

## Stage 6: Unit 8 Fifth species

* **8.1 Mixing the values**, **8.2 Dissonance and the decorated suspension**, **8.3 Fifths, octaves and the florid cadence** (`src/learn/unit8.ts`), drafts for review like the others.
* A fifth-species example gives each note its value, as the fixtures do: `r/2 A4/2 | ~/4 B4/8 C5/8 D5/2`, where `~` is the note before tied over. Long florid examples keep a readable size and scroll sideways.
* Two-voice examples with `duo.species: 5` are judged by the fifth-species checker, and learn.test.ts checks that each raises exactly the findings listed. All examples are original Punctus fixtures (`fixtures/fifth-species.json`).
* Suggestions cover fifth species: every CP5 rule points to the lesson that teaches it.

## Unit 9 Linking the species

* **9.1 The frame under the line**, **9.2 Elaborating and reducing** (`src/learn/unit9.ts`), drafts for review like the others. Design: `linking-species.md` §6.
* An example can carry `link`: the frame it keeps, or the florid passage it is the frame of. It is then judged as an elaborate or reduce exercise too, so its findings include the LINK.* checks, and learn.test.ts checks them like any other.
* A new drill kind, `frame` ("Find the frame", `src/learn/frameDrill.ts`), asks which note of a bar from Fux's florid figures carries the frame; `DrillSpec.species` chooses the species. Its answers come from the frame reading in `counterpoint/link.ts`, and frameDrill.test.ts checks every question on several seeds.


## Course B, Unit X Note against note in a key

* **10.1 Two voices, one harmony**, **10.2 Choosing the chords**, **10.3 Opening and closing in a key**, **10.4 Chromatic notes: applied chords**, **10.5 Modulation: the pivot chord** (`src/learn/unit10.ts`), drafts for review. They follow Kennan's 1:1 chapter (`rulebook-tonal.md`); the list of units shows a "Course B" heading before them.
* An example can carry `tonal` (key, metre, which voice is the cantus, optional pins and the expected reading). Its voices use the tonal fixture notation (one note per beat, bars separated by `|`). It is judged by the Kennan profile (`judgeTonal` in `src/learn/lines.ts`), and learn.test.ts checks its findings and, where given, the numerals Punctus reads. The numerals are shown under the example, read-only; pinned ones are marked.
* Every TN rule is mapped to the lesson that teaches it (`recommend.ts`), so a learner's tonal errors suggest these lessons too.
