# Sound credits

Punctus plays music with a synthesised tone by default, or with one of two sampled instruments,
chosen in the playback bar, in Settings or on a lesson page. The recordings are in
`public/sounds/v1/`. They were trimmed to six seconds, mixed to mono and re-encoded at 80 kbit/s.
Both sets are used under the Creative Commons Attribution 3.0 licence
(<https://creativecommons.org/licenses/by/3.0/>).

| Sound | Source | Author | Notes used |
| --- | --- | --- | --- |
| Piano | Salamander Grand Piano V3 (<https://archive.org/details/SalamanderGrandPianoV3>), velocity layer 14, through the npm package `@audio-samples/piano-mp3-velocity14` 1.0.5 | Alexander Holm | Every minor third from A1 to C7 (22 notes) |
| Violin | tonejs-instruments violin, through the npm package `tonejs-instrument-violin-mp3` 1.1.1 (<https://github.com/Makefully-Studios/tonejs-instruments>) | The tonejs-instruments project | G3 to C7 (15 notes) |

A note between two recordings plays the nearest one, retuned by at most two semitones. The
violin has no recordings below its open G (G3), so a lower note is the G retuned downwards. A
violin note longer than its recording repeats a stretch of the sustained tone.
