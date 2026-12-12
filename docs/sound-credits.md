# Sound credits

Punctus plays music with a sampled piano by default, or with sampled section strings or a
synthesised tone, chosen in the playback bar, in Settings or on a lesson page. The recordings are
in `public/sounds/v1/`, mono, encoded at 80 kbit/s.

| Sound | Source | Author | Licence | Notes used |
| --- | --- | --- | --- | --- |
| Piano | Salamander Grand Piano V3 (<https://archive.org/details/SalamanderGrandPianoV3>), velocity layer 14, through the npm package `@audio-samples/piano-mp3-velocity14` 1.0.5 | Alexander Holm | Creative Commons Attribution 3.0 (<https://creativecommons.org/licenses/by/3.0/>) | Every minor third from A1 to C7 (22 notes), trimmed to six seconds |
| Strings | VS Chamber Orchestra 2: Community Edition (<https://github.com/sgossner/VSCO-2-CE>), sustained vibrato section samples: Cello Section `susvib` (loud layer), Viola Section `susvib` and Violin Section `susVib` (layer 2) | Versilian Studios (recorded by Sam Gossner and Simon Dalzell) | CC0 1.0, public domain dedication (<https://creativecommons.org/publicdomain/zero/1.0/>) | Cellos C2 to C4, violas D4 to A4, violins C5 to D6 (16 notes) |

A note between two recordings plays the nearest one, retuned by at most two semitones (strings:
from C2 to E6). So in the strings each voice sounds in the register of its section: a bass line is
played by the cellos and an upper voice by the violins.

The string samples were prepared by `tools/sounds/build_strings.py` from a checkout of
VSCO-2-CE (the library names its section samples an octave below the sounding pitch, which the
script's table corrects). Each recording starts where the bow's attack reaches half the sustained
level, so notes sound on the beat; it is 5.2 seconds long, with a seamless loop from 1.5 to 5.0
seconds for longer notes, and all are brought to the same sustained loudness.
