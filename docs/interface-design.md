# Interface design

The look of Punctus: a quiet composition studio around the score, and a Learn section that reads
like a published treatise. This is a visual and interaction layer only; it never changes the
musical logic, the rule profiles or the exercises.

References the design borrows principles from (not copies): Dorico's unobtrusive tools, the Henle
and Bärenreiter Urtext page, StaffPad's score-first space, and Linear's control hierarchy. Things
it avoids: heavy rounded cards, gradients, glass, big shadows, streaks, mascots, badges, fake
parchment and medieval ornament.

The Practice workspace, light and dark:

![Practice, light theme](img/interface-workspace-light.png)
![Practice, dark theme](img/interface-workspace-dark.png)

## Tokens

All colours, fonts, corner radii and transition times are custom properties in
`src/app/tokens.css`. Components use the tokens, never raw colours. Each colour is a
`light-dark()` pair, so the theme follows the device unless Settings picks one (Settings sets
`color-scheme` on the root).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--canvas` | #F0EDE6 | #181A19 | the page behind everything |
| `--score` | #FDFBF6 | #232623 | the score paper, selected segments |
| `--surface` | #F7F5F0 | #1E201F | buttons, menus, control strips |
| `--ink` | #242520 | #EAE5D9 | text and engraving |
| `--muted` | #5F5C53 | #A9A497 | secondary text (at least 5:1 on every surface) |
| `--rule` | #DCD7CB | #33362F | dividers that carry no meaning |
| `--control-edge` | #8E887B | #6E716A | a control's border (at least 3:1, WCAG 1.4.11) |
| `--accent` | #852E35 | #CF8585 | burgundy: selection, the main action, the current section |
| `--brass` | #B4A17A | #B4A17A | decoration only |

Contrast checked: the accent is 8.3:1 on the light score paper and 5.4:1 on the dark one. Brass
is 2.4:1 on the light paper, so it never carries text or a control's edge.

Errors, warnings, suggestions and success keep their own colours (`--sev-*`, `--ok`), apart from
the burgundy accent, and the score still marks severity by shape (solid, dashed, dotted rings) so
colour is never the only cue.

## Type

| Role | Font |
| --- | --- |
| Wordmark, exercise and lesson titles | EB Garamond |
| Lesson prose | Source Serif 4 |
| Interface | Inter |
| Notation | the engraving font VexFlow draws with (unchanged) |

The fonts ship with the app in `src/assets/fonts/` (Latin subsets of the variable fonts, about
240 kB in all), so Punctus loads nothing from a font service and works offline: the build puts
them in `precache.json` like every other file. All three are under the SIL Open Font License 1.1;
the licence texts are beside the font files.

| Font | Source | Copyright |
| --- | --- | --- |
| Inter | npm `@fontsource-variable/inter` 5.3.1 | The Inter Project Authors |
| Source Serif 4 | npm `@fontsource-variable/source-serif-4` 5.3.2 | Adobe |
| EB Garamond | npm `@fontsource-variable/eb-garamond` 5.3.1 | The EB Garamond Project Authors |

The wordmark is "Punctus" in widely spaced small capitals, a short burgundy rule and the italic
line "The art of counterpoint" (hidden on narrow screens). The app icon is two voices in contrary
motion, note against note, on a faint staff (`public/icon.svg`, with PNGs drawn from it).

## Controls

One set of controls, defined in `tokens.css`, all at least 44 px tall for touch:

- **Button**: quiet by default (surface fill, control edge). `aria-pressed` or `aria-expanded`
  shows it in burgundy. `.primary` is the one main action of a view (Play, Submit). `.link`
  reads as a link; `.icon` is a square icon button whose name is in `aria-label` and `title`.
- **Segmented control** (`.seg` on a fieldset of radio buttons): real radio inputs, laid over
  their labels and invisible, so arrow keys, focus and screen readers work as before.
- **Toggle chip** (`.chip` on a label holding a checkbox), for overlays and Loop.
- **Menu** (`select`): native, with a drawn chevron that follows the theme.
- **Focus**: a 2 px burgundy outline on every focusable thing (`:focus-visible`).
- **Motion**: transitions of about 160 ms, none when the device asks for reduced motion.

## The Practice workspace

From the top:

- **Top bar**: the wordmark; Practice, Learn and Progress; a settings button. Progress and
  Settings open as a sheet from the right (a modal dialog: focus stays in it, Esc or the close
  button or a click on the dimmed page closes it, and focus returns to the button).
- **Exercise heading**: a small capitals line ("Species counterpoint · II"), the title in EB
  Garamond ("Second species") and an italic subtitle ("Two notes against one").
- **The picker** (below) and the exercise's instructions and source.
- **The studio**: on screens 1,100 px and wider, the score and playback take about 70% and the
  inspector 30%; narrower, the inspector follows the score.
  - Above the score, one bar: the notation toolbar (previous and next bar, step up and down,
    sharp, flat, clear, undo, redo, then the species' rest, tie and duration buttons, then
    keyboard help and full screen), the feedback mode and the Intervals and Motion overlays.
    Icon buttons carry their name in `aria-label` and a tooltip in `title`.
  - The score on its paper, the live status line, then playback (play, loop, tempo, sound,
    voices and A/B comparison).
  - A footer: one line on where the exercise stands ("2 errors to look at · 8 bars still to
    write", "Complete, with no errors.") and the actions, Hint and, in traditional mode,
    Submit.
  - **The inspector**: the selected bar (bar, both notes, the interval and its class, read
    from the score; the rules' verdict stays in Feedback), the hint card, Feedback, Musical
    shape, other solutions and Fux's own. On wide screens it stays in view as the page scrolls.
- **Hints by the notes**: Hint opens its card just under the score, with a small pointer under
  the bars the hint is about; those bars are marked on the score as a click on their marker
  would. The card follows the score as it scrolls sideways, never covers the music, and is the
  width of the screen on a phone. It is a labelled group ("Hint about bars 1 to 2"); Esc or
  Close shuts it and gives focus back to the Hint button. A hint with no place to point at
  ("Nothing to fix so far") and a hint asked while a solution is on show stay in the inspector.
  The card works in full screen too.

![A hint beside its bars](img/interface-hint-popover.png)
- **Full screen** hides everything but the score, its toolbar, playback and the footer, and
  asks the browser for full screen; Esc leaves it.

![Progress sheet](img/interface-progress-sheet.png)
![Full screen](img/interface-full-screen.png)

## Phones

Under 700 px the notation toolbar stays pinned at the top of the score area and scrolls sideways
rather than wrapping; the footer stays pinned at the bottom with a play button, the line on
where the exercise stands and Hint. The inspector follows the score as a panel. The exercise
strip scrolls sideways too, and the top bar tightens down to a 320 px screen with nothing
spilling over the edge. Scrolling to something (a finding's marker, a bar) leaves room for the
pinned bars (`scroll-padding`).

![Practice on a phone](img/interface-practice-phone.png)
![Progress on a phone](img/interface-progress-phone.png)

## Finishing details

- **Completion**: when the exercise is complete with no errors, the footer's line turns to an
  italic Garamond "Complete, with no errors." after a short burgundy rule. No confetti.
- **Progress**: the five species as milestones, I to V, each with the number of exercises
  finished in it (`species` on each exercise in `persistence/progress.ts`, read from the stored
  score).
- **Motion**: transitions of about 160 ms; the Settings choice "Reduce motion" (or the
  device's, when Settings follows it) turns transitions and animations off.

## Learn

Learn reads like a published treatise: Source Serif 4 for the prose, EB Garamond for titles.

- **Contents**: each unit under a burgundy Roman numeral, its lessons listed beneath with their
  numbers in old-style figures.
- **A lesson**: a small capitals line with the unit ("Unit IV · First species"), the lesson
  number above an EB Garamond title, then the prose. Musical examples are figures between
  hairlines on score paper, with the caption in italic beside the play button. "In short"
  becomes numbered principles (01, 02, …). Drills sit on the control surface. Sources close
  the page as notes in a smaller size.

- **Margin notes**: on a page 1,220 px or wider, as in a printed treatise, the terms a paragraph
  defines (its bold words) stand in the left margin in burgundy italic, and its references
  (Fux/Mann p.41) move to the right margin beside their line, behind a brass hairline. Nothing
  is written by hand (`src/learn/margin.ts`): only a parenthesis that holds references and
  nothing else moves, and only when it names its source, since a bare "(p.114)" belongs to the
  source the sentence names. Narrower, the bold terms alone mark the definitions and the
  references stay in their parentheses in a quieter type. Screen readers read the text as
  written; the gloss is hidden from them, since it repeats the bold terms.

![Margin notes in a lesson](img/interface-learn-margins.png)

![A lesson](img/interface-learn-lesson.png)
![The contents](img/interface-learn-contents.png)

## The exercise picker

Three rows, each a labelled control with a small capitals label above it:

- **Exercise**: Counterpoint, Spot the error, Compose a cantus, Elaborate a frame, Reduce to the
  frame. On a phone the strip scrolls sideways.
- **Cantus** (or the passage to reduce), a menu.
- **Species**: I to V. Each segment's accessible name is the species in words ("Second species,
  two notes against one"), and its tooltip says the same. Elaborating and reducing start at II.
- **Your voice**: Above or Below, each with a small drawing of two lines, the student's in
  burgundy. It replaces the old "Counterpoint above / below" choices and the elaborate and reduce
  "Side" menu; the stored exercise kinds (`above`, `below`) are unchanged, so saved work opens as
  before.

## The tonal stage (Kennan)

With the Tonal (Kennan) rules chosen in Settings:

- **The picker** offers only Kennan's exercises: the metred originals ("Punctus originals, in a
  metre") and the whole-note tonal cantus ("Historical, whole notes"). The stage control reads
  I 1:1, II 2:1, II 3:1, III 4:1, IV sync, V div (Kennan's numbering); only I is enabled for
  now. The ratio control is hidden, and a side the cantus does not offer is disabled.
- **The heading** reads "Tonal counterpoint (Kennan) · Stage I", "Note against note", and the
  key and metre.
- **The harmony row**: under the staves, one Roman numeral per beat, figures stacked
  (I⁶₄). A numeral is a button: it opens a small menu above it, "Beat 5: hear it as", with the
  chords that hold both notes and a note on each ("six-four", "root left out", "melodic
  minor"); a pinned numeral is drawn in the accent colour, and the menu offers "Unpin: let
  Punctus read it". `?` marks a beat no chord explains. The Harmony chip in the toolbar hides
  the row.
- **Beats, not bars**: the status line ("Beat 5 of 9 (bar 2, beat 1)"), the selection card,
  feedback, hints and playback name beats. The time signature is engraved, an anacrusis bar is
  drawn at full width with its note at the end, and the Musical shape panel is hidden (it is
  calibrated on Fux).
