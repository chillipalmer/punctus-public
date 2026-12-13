/**
 * Explanations of Kennan's rules (docs/rulebook-tonal.md §3). Citations and claim types are
 * copied from the rulebook; the "why" texts paraphrase Kennan rather than quote him. Findings
 * point at beats: a tonal exercise has one note per beat (rulebook-tonal.md T.METRE).
 */
import type { Explanation, Source, View } from "./explanations";

const K = "Kennan, Counterpoint (4th ed.)";
const G = "Gauldin, 18th-century counterpoint";
const S = (cite: string): Source => ({ cite, claim: "S" });
const Sex = (cite: string): Source => ({ cite, claim: "S-ex" });
const I = (cite: string): Source => ({ cite, claim: "I" });

const beat = (v: View) =>
  v.bars[0] === v.bars[1] ? `Beat ${v.bars[0]}` : `Beats ${v.bars[0]}–${v.bars[1]}`;
const at = (v: View) => `Beat ${v.bars[0]}`;
/** The numeral the finding names (its detail starts with it). */
const chord = (v: View) => {
  const c = v.detail.split(/[ ,]/)[0] ?? "";
  return c === "?" ? "no chord of the key" : c;
};

export const EXPLANATIONS_TN: Record<string, Explanation> = {
  "TN.VERT.DISSONANT": {
    title: "Not an essential interval",
    message: (v) =>
      `${at(v)}: a ${v.vertical(v.bars[0])}. In note against note use only thirds, sixths, fifths, octaves and unisons, and the tritone between the leading tone and the fourth degree as part of V7.`,
    why: "Every note in 1:1 belongs to the implied chord. A fourth over the bass is a dissonance in two voices, and the only dissonant interval that is part of a chord here is the tritone of V7.",
    sources: [S(`${K} p.37`), S(`${K} pp.31-32`)],
  },
  "TN.VERT.FIFTH": {
    title: "Fifth not framed by thirds or sixths",
    message: (v) =>
      `${at(v)}: a perfect fifth next to another perfect interval. A fifth sounds best between thirds or sixths.`,
    why: "Kennan prefers a fifth surrounded by thirds or sixths; perfect intervals side by side make the texture hollow.",
    sources: [S(`${K} p.37`), Sex(`${K} Ex.3a-b`)],
  },
  "TN.VERT.OCTAVE": {
    title: "Octave on a weak degree",
    message: (v) =>
      `${at(v)}: an octave on ${v.detail}. Inside the exercise an octave belongs on the tonic or dominant, or passing on a weak beat with both voices moving by step in contrary motion.`,
    why: "An octave is chiefly for the tonic at the beginning and end, sometimes the dominant; elsewhere it empties the harmony.",
    sources: [S(`${K} p.37`)],
  },
  "TN.VERT.DOUBLED_LT": {
    title: "Doubled leading tone",
    message: (v) =>
      v.detail.startsWith("leading tone of ")
        ? `${at(v)}: the voices double the leading tone of ${v.detail.slice(16)}, the note that must rise to the chord it leads to.`
        : `${at(v)}: the voices double the leading tone.`,
    why: "The leading tone must rise to the tonic. Doubled, either one voice fails to resolve or both rise in parallel octaves.",
    sources: [S(`${K} p.24`), S(`${K} p.37`), Sex(`${K} Ex.3e`)],
  },
  "TN.VERT.DOUBLED_THIRD": {
    title: "Doubled third",
    message: (v) =>
      `${at(v)}: both voices sound the third of ${chord(v) || "the chord"}. Doubling the third weakens the harmony unless both voices pass through it by step in contrary motion on a weak beat.`,
    why: "With only two notes the root and fifth define the chord best; a doubled third is a slight weakness in a prominent place.",
    sources: [S(`${K} p.24`), Sex(`${K} Ex.10`)],
  },
  "TN.CROSSING": {
    title: "Voices cross",
    message: (v) => `${at(v)}: the voices cross. For now keep each voice on its own side.`,
    why: "The lower voice is the bass of the implied harmony; when it crosses above the other voice the harmony changes position.",
    sources: [S(`${K} p.38`)],
  },
  "TN.PERFECT.DIM_TO_PERFECT": {
    title: "Diminished fifth to perfect fifth",
    message: (v) =>
      `Beats ${v.bars[0]}–${v.bars[0] + 1}: a diminished fifth moves to a perfect fifth. The tritone should resolve inward or outward, not slide to a fifth.`,
    why: "The diminished fifth is part of a dominant harmony and needs its resolution; moving to a perfect fifth leaves it unresolved.",
    sources: [S(`${K} p.21`), Sex(`${K} Ex.3c`)],
  },
  "TN.HARM.SIX_FOUR": {
    title: "Six-four chord out of place",
    message: (v) =>
      `${at(v)}: ${chord(v)} is a six-four chord. Use one only as a cadential I6/4 on a strong beat before V, as a passing chord over a stepwise bass, as a repetition of the chord beside it, or over a held bass.`,
    why: "A six-four is unstable: the fourth over the bass wants to resolve. Kennan lists the four ways it is used.",
    sources: [S(`${K} pp.25-27`)],
  },
  "TN.HARM.SIX_FOUR_LEAP": {
    title: "Leap to or from a six-four bass",
    message: (v) =>
      `${at(v)}: the bass of the six-four chord is ${v.detail}. Reach and leave it by step, except ii to a cadential I6/4 or when the chord is repeated.`,
    why: "A leap draws attention to the bass of the six-four, which should sound as a passing or embellishing note.",
    sources: [S(`${K} p.26`)],
  },
  "TN.HARM.SIX_FOUR_DEGREE": {
    title: "Six-four on ii, iii or vi",
    message: (v) =>
      `${at(v)}: ${chord(v)}. A six-four chord on ii, iii or vi is of little use in this style.`,
    why: "Only the tonic, subdominant and dominant six-fours have recognised uses.",
    sources: [S(`${K} p.27`)],
  },
  "TN.HARM.MEDIANT_SIX": {
    title: "Mediant or submediant sixth",
    message: (v) =>
      `${at(v)}: ${chord(v)}. A first-inversion iii or vi works only as a passing chord, with the bass moving by step in one direction.`,
    why: "iii6 and vi6 sound like a weak version of another chord unless they pass between two stronger ones.",
    sources: [S(`${K} p.25`), Sex(`${K} Ex.11c`)],
  },
  "TN.HARM.RETROGRESSION": {
    title: "Weak progression",
    message: (v) =>
      `Beats ${v.bars[0] - 1}–${v.bars[0]}: ${v.detail}. Avoid V to IV and ii to I with both chords in root position, as in four-part harmony.`,
    why: "These progressions move backwards against the pull of the key. V to IV6 is usable.",
    sources: [S(`${K} p.25`), Sex(`${K} Ex.11a-b`)],
  },
  "TN.HARM.HELD": {
    title: "Harmony held into a strong beat",
    message: (v) =>
      v.case === "same-bass"
        ? `${at(v)}: the same chord, over the same bass, carries over from a weak beat into a strong beat. Change the harmony on the strong beat.`
        : `${at(v)}: the same chord carries over from a weak beat into a strong beat. A new harmony on the strong beat moves the music forward.`,
    why: "Harmony normally changes from a weak beat to a strong one. Holding it sounds static, the more so when the bass does not move.",
    sources: [S(`${K} pp.27-28`), Sex(`${K} Ex.15`)],
  },
  "TN.HARM.SHORT_LONG": {
    title: "Short-long harmonic rhythm",
    message: (v) =>
      `${at(v)}: ${chord(v)} enters on the second beat and holds through the third. Change the harmony on beat 3 as well, or repeat the pattern in the next bar so that it sounds intended.`,
    why: "In triple metre a chord held from beat 2 into beat 3 gives the second beat an unnatural accent. Repeated from bar to bar, the pattern sounds deliberate and is acceptable.",
    sources: [S(`${K} p.28`), Sex(`${K} Ex.14`)],
  },
  "TN.HARM.NO_CHORD": {
    title: "No chord of the key",
    message: (v) =>
      `${at(v)}: ${v.detail.replace("-", " and ")} are consonant, but together they imply no chord of the key. In minor, the dominant needs the raised leading tone.`,
    why: "Every beat in 1:1 should imply a chord of the key. In minor, Kennan takes the harmony from the harmonic minor, so the dominant is major; a minor v sounds modal here.",
    sources: [S(`${K} p.14`), S(`${K} p.22`), I("Punctus: Q79, decided by the project owner")],
  },
  "TN.HARM.PIN": {
    title: "Your chord does not fit",
    message: (v) => `${at(v)}: ${v.detail}. Unpin it, or pin a chord that contains both notes.`,
    why: "A pinned chord must contain both sounding notes; otherwise Punctus reads the beat on its own.",
    sources: [I("Punctus: the student's reading (rulebook-tonal.md T.PIN)")],
  },
  "TN.LT.RESOLUTION": {
    title: "Leading tone does not rise",
    message: (v) =>
      `${at(v)}: the leading tone goes ${v.detail.replace(/^\S+ to /, "to ")} instead of rising to the tonic.`,
    why: "In a dominant chord the leading tone is an active tone that resolves up by step, except in a descending scale 1-7-6.",
    sources: [S(`${K} p.37`), S(`${K} pp.13-14`), S(`${G} p.42`)],
  },
  "TN.SEVENTH.RESOLUTION": {
    title: "Seventh does not fall",
    message: (v) =>
      `${at(v)}: the seventh of V7 moves ${v.detail.replace(/^\S+ to /, "to ")} instead of falling by step.`,
    why: "The seventh of a dominant seventh is a dissonance and resolves down by step.",
    sources: [S(`${K} p.21`), S(`${K} p.31`)],
  },
  "TN.OPEN.TONIC": {
    title: "Opening not on the tonic",
    message: (v) =>
      `${at(v)}: the exercise opens on ${chord(v)}. Establish the key with tonic harmony (or V after an upbeat).`,
    why: "The key is established at or near the beginning; a strong-beat opening almost always implies the tonic.",
    sources: [S(`${K} p.13`), S(`${G} p.43`)],
  },
  "TN.CAD.FINAL": {
    title: "Final chord not the tonic",
    message: (v) =>
      `${at(v)}: the last chord reads ${chord(v)}. End on the tonic in root position.`,
    why: "An authentic cadence ends on I in root position.",
    sources: [S(`${K} p.28`)],
  },
  "TN.CAD.DOMINANT": {
    title: "No root-position dominant",
    message: (v) =>
      `${at(v)}: the chord before the last reads ${chord(v)}. In an authentic cadence the dominant is always in root position, with the bass moving 5 to 1.`,
    why: "Kennan's cadence formulas all close V to I with V in root position.",
    sources: [S(`${K} p.28`)],
  },
  "TN.CAD.APPROACH": {
    title: "Cadence approached weakly",
    message: (v) =>
      `${at(v)}: ${v.detail}. Before the dominant use I, I6, vi, IV, ii or ii6, or a cadential I6/4 after one of them.`,
    why: "Kennan's cadence formulas: I(6) IV V I, I(6) ii(6) (I6/4) V I and I(6) (I6/4) V I, with vi for I.",
    sources: [S(`${K} p.28`)],
  },
  "TN.CAD.INTERIOR": {
    title: "Phrase ends without a cadence",
    message: (v) =>
      `${at(v)}: the phrase ends here (the breath mark), but ${v.detail.startsWith("?") ? "the beat has no chord of the key" : `${v.detail.split(":")[0]} is not a cadence`}. End it on V then I, V then vi, or on V for a half cadence.`,
    why: "A phrase inside the exercise still ends on a cadence: authentic, deceptive or half. The counterpoint keeps moving through it, so the music goes on.",
    sources: [S(`${K} pp.28-29`), Sex(`${K} Ex.16-17`)],
  },
  "TN.MEL.REPEAT": {
    title: "Repeated note",
    message: (v) =>
      `Beats ${v.bars[0]}–${v.bars[0] + 1}: the counterpoint repeats ${v.cpt(v.bars[0]) ? "its note" : "a note"}. Move to a new note on every beat.`,
    why: "A repeated note gives one note double value and changes the rhythmic ratio of the exercise.",
    sources: [S(`${K} p.38`)],
  },
  "TN.MEL.INTERVAL": {
    title: "Awkward leap",
    message: (v) =>
      v.case === "forbidden"
        ? `Beats ${v.bars[0]}–${v.bars[0] + 1}: the counterpoint moves ${v.move(v.bars[0])}. Augmented intervals and leaps wider than an octave are not used.`
        : `Beats ${v.bars[0]}–${v.bars[0] + 1}: the counterpoint moves ${v.move(v.bars[0])}, which is hard to sing. Use it rarely, and only where the line makes sense of it.`,
    why: "Augmented intervals are awkward and unvocal; sevenths, and diminished intervals upward, are possible but rare.",
    sources: [S(`${K} pp.14-15`), S(`${G} p.42`)],
  },
  "TN.MINOR.SIX_SEVEN": {
    title: "Sixth or seventh against its tendency",
    message: (v) =>
      `Beats ${v.bars[0]}–${v.bars[0] + 1}: the ${v.detail.replace(/ \S+ (falls|rises)$/, "")} ${v.detail.endsWith("falls") ? "falls" : "rises"}. In minor the raised sixth and seventh tend upward, the lowered ones downward.`,
    why: "The melodic minor raises the sixth and seventh going up to the tonic and lowers them coming down.",
    sources: [S(`${K} p.14`)],
  },
  "TN.KEY.CHROMATIC": {
    title: "Note outside the key",
    message: (v) =>
      `${at(v)}: ${v.detail} is not in the key. These exercises are diatonic (in minor, the raised sixth and seventh are allowed).`,
    why: "The first exercises stay in the key; chromatic notes come later.",
    sources: [S("Kennan, Counterpoint Workbook pp.3-8")],
  },
  "TN.CHROM.SPELLING": {
    title: "Chromatic note spelled the wrong way",
    message: (v) =>
      v.detail.startsWith("spell as ")
        ? `${at(v)}: no chord holds this note as written. ${v.detail.replace(/^spell/, "Spell it")}, the note of the chord you mean.`
        : `${at(v)}: ${v.detail.replace(/^(\S+) moves to (\S+):.*/, "$1 moves to $2")}. A chromatic note is spelled by where it goes: raised when it rises, lowered when it falls, each moving by a half step.`,
    why: "A raised note leads up and a lowered note leads down, so the spelling shows the direction; the wrong letter turns the half step into an augmented or diminished interval.",
    sources: [S(`${K} p.55`), Sex(`${K} Ex.7-8`)],
  },
  "TN.CHROM.UNEXPLAINED": {
    title: "Chromatic note no chord explains",
    message: (v) =>
      `${at(v)}: ${v.detail.replace("-", " against ")} belongs to no chord of the key and to no applied chord. Use the chromatic note as part of a secondary dominant or leading-tone chord, or the Neapolitan.`,
    why: "In these exercises a chromatic note is heard as part of an altered chord, most often the dominant or leading-tone chord of another degree; a note that fits none sounds like a wrong note.",
    sources: [S(`${K} p.56`), S(`${K} pp.51-53`)],
  },
  "TN.CHROM.RESOLUTION": {
    title: "Applied leading tone does not rise",
    message: (v) =>
      `${at(v)}: the leading tone of the applied chord goes ${v.detail.replace(/^\S+ to /, "to ")} instead of rising a half step to the root of the chord it leads to.`,
    why: "The raised note of a secondary dominant is a temporary leading tone: like the leading tone of the key it rises by a half step.",
    sources: [S(`${K} p.52`), S(`${K} pp.56-58`), Sex(`${K} Ex.11, Ex.15`)],
  },
  "TN.CHROM.TARGET": {
    title: "Applied chord does not reach its goal",
    message: (v) =>
      `${at(v)}: ${v.detail.replace(" to ", " moves to ")}. Secondary dominants and leading-tone chords normally go to the chord they belong to (V/V to V).`,
    why: "Every applied chord in Kennan's examples moves to its target; going elsewhere weakens the sense of key the chord sets up.",
    sources: [I(`${K} p.52`), Sex(`${K} Ex.4, Ex.11-15`)],
  },
  "TN.CROSS_RELATION": {
    title: "Cross relation",
    message: (v) =>
      `${at(v)}: ${v.detail.replace(" / ", " in one voice, then ")} in the other. Keep a note and its chromatic alteration in the same voice.`,
    why: "A note followed at once by its altered form in another voice sounds harsh and unclear; the voice that has the note should make the change itself.",
    sources: [S(`${K} p.55`), Sex(`${K} Ex.9-10`)],
  },
  "TN.MOD.PIVOT": {
    title: "Change of key without a common chord",
    message: (v) =>
      `${at(v)}: from ${v.detail.replace(" with no chord in common", "")} with no chord the two keys share. Turn through a pivot chord, one that belongs to both keys (I of C = IV of G), before the new key's own chords.`,
    why: "Kennan's modulations go through a chord the old and new keys have in common, heard first in the old key and then in the new; a jump straight into the new key's chords sounds abrupt.",
    sources: [S(`${K} pp.53-54`), Sex(`${K} Ex.6`)],
  },
  "TN.MOD.CADENCE": {
    title: "New key not confirmed by a cadence",
    message: (v) =>
      `${at(v)}: ${v.detail}. Before moving on, close in the new key with V (root position) to I on a strong beat.`,
    why: "A key counts as reached only once a cadence establishes it; without one the passage is a passing tonicization, not a modulation.",
    sources: [S(`${K} p.54`), I(`${G} pp.54-55`)],
  },
  "TN.MOD.CONFIRM": {
    title: "New key never sounds its own note",
    message: (v) =>
      `${at(v)}: ${v.detail}. Let the new key's characteristic note sound (F# for G major after C major) before its cadence.`,
    why: "Without the note that the old key lacks, the new key's cadence can still be heard in the old key (ii–V of C rather than V–I of G), so the modulation is not heard.",
    sources: [I(`${K} p.54`), Sex(`${K} Ex.6`)],
  },
  "TN.MOD.PLAN": {
    title: "Key plan cannot be read",
    message: (v) =>
      `${at(v)}: these beats cannot be read through the exercise's keys in order. Begin in the home key, turn through a chord each pair of keys shares, and end in the last key.`,
    why: "A modulating exercise follows a given key plan; the reading must visit each key in turn.",
    sources: [S(`${K} pp.53-54`)],
  },
};

export { beat as beatRange };
