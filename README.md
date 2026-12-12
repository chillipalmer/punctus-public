# Punctus

An interactive counterpoint tutor (working name, from _punctus contra punctum_, "note against note").

## What it does

Punctus teaches two-voice species counterpoint in the strict style of Fux's _Gradus ad Parnassum_ (1725), with a Renaissance vocal profile after Jeppesen and Gauldin. A tonal profile after Kennan and Gauldin is planned.

- **Workspace.** Write a counterpoint above or below a cantus firmus in any of the five species, and get feedback as you go: each finding is explained, with graded hints and a suggested correction.
- **Musical shape.** Once a counterpoint is correct, a separate panel describes how it sounds as music (contour, climax, independence, variety and the cadence), with the working and the sources. These are observations, never errors ([docs/quality-analysis.md](docs/quality-analysis.md)).
- **Solutions.** See other correct counterpoints to the same cantus, ranked by the textbooks' priorities.
- **Playback** of the exercise, and of the original against a correction, with a sampled piano (the default), sampled section strings or a plain tone (credits in [docs/sound-credits.md](docs/sound-credits.md)).
- **Library.** Historical cantus firmi (Fux, Cherubini) and original ones, a cantus generator, "spot the error" exercises and composing your own cantus.
- **Learn.** Short lessons with engraved, playable examples and drills, from intervals through all five species, with suggestions based on the mistakes you make.
- **Progress** is kept in the browser and works offline. A backup file moves it between devices; there are no accounts and no server.

Every rule is cited to the page in the sources (see `docs/source-review.md`). Explanations and examples are original; only public-domain music (Fux 1725, Cherubini) is reproduced.

| Document                                                           | What it is                                   |
| ------------------------------------------------------------------ | -------------------------------------------- |
| [docs/source-review.md](docs/source-review.md)                     | The sources and citation conventions         |
| [docs/rule-profile-comparison.md](docs/rule-profile-comparison.md) | How the traditions differ; the rule profiles |
| [docs/counterpoint-rulebook.md](docs/counterpoint-rulebook.md)     | First-species rulebook                       |
| [docs/rulebook-second-species.md](docs/rulebook-second-species.md) | Second-species rulebook                      |
| [docs/rulebook-third-species.md](docs/rulebook-third-species.md)   | Third-species rulebook                       |
| [docs/rulebook-fourth-species.md](docs/rulebook-fourth-species.md) | Fourth-species rulebook                      |
| [docs/rulebook-fifth-species.md](docs/rulebook-fifth-species.md)   | Fifth-species rulebook                       |
| [docs/open-questions.md](docs/open-questions.md)                   | Open musical questions and decisions taken   |
| [docs/musical-data-model.md](docs/musical-data-model.md)           | Musical data model                           |
| [docs/architecture.md](docs/architecture.md)                       | Technical architecture                       |
| [docs/exercise-generation.md](docs/exercise-generation.md)         | Solver, generator and cantus-firmus rules    |
| [docs/cantus-sources.md](docs/cantus-sources.md)                   | Public-domain cantus firmus sources          |
| [docs/learn-section.md](docs/learn-section.md)                     | The Learn section                            |
| [docs/quality-analysis.md](docs/quality-analysis.md)               | Musical-quality analysis                     |
| [docs/mvp-plan.md](docs/mvp-plan.md)                               | MVP plan and milestones                      |
| [docs/testing-strategy.md](docs/testing-strategy.md)               | Testing strategy                             |

## Development

Requires Node 22 or later and Python 3.

```
npm install
npm run dev          # local app
npm run check        # lint, typecheck, unit tests, and the Python reference checker
npm run test:e2e     # Playwright end-to-end tests
```

## Reference checkers

`tools/fs_reference.py`, `tools/ss_reference.py`, `tools/ts_reference.py`, `tools/s4_reference.py` and `tools/s5_reference.py` are dependency-free Python versions of the first- to fifth-species rulebooks. They are the oracle the TypeScript engine is tested against (`npm run oracle`).

```
python3 -I tools/fs_reference.py fixtures/first-species.json
```

## Sources and copyright

The test fixtures are original, apart from a few figures and cantus firmi by Fux (1725) and Cherubini, which are in the public domain. Quotations from modern textbooks in `docs/` are short and cited for commentary.
