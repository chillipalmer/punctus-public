"""Coverage items for Fux, *Gradus ad Parnassum* (Vienna: van Ghelen, 1725).

Pages: "1725 p." is the original Latin edition, read from the University of North Carolina copy
on archive.org (item gradusadparnassu00fuxj_0, 280 pp., complete to FINIS p.279 and errata
p.280). Its pages were located from the OCR text by the lesson headings; "c." marks a page placed
from a nearby running head, within a page or two. "Mann p." is Alfred Mann's translation of
Exercises I-III, *The Study of Counterpoint* (1965), which the rulebooks cite. Mizler's German
translation (Leipzig, 1742; archive.org gradusadparnassu00fuxj) has the same order; its index
gives imitation p.121, double counterpoint at the tenth p.144 and twelfth p.148, the modes p.159,
taste p.177, the mixed style p.192.

Book II is a dialogue in five Exercises: I two voices, II three, III four (each in five species
lessons), IV imitation, V fugue and double counterpoint, the modes, taste and the styles.
Fields are as in kennan_items.py. Chapter numbers: 0 = Book I, 1-5 = Book II Exercises I-V.
"""

DRAFT = "lesson drafts await owner review; no teacher review"

ITEMS = [
    # ------------------------------------------------------------------ Book I
    dict(id="FUX.0.01", ch=0, pp="1725 pp.1-c.44", kind="background", status="unsuitable",
         title="Book I: sound, numbers, proportions and the mathematical theory of intervals",
         gap="Speculative theory; Mann leaves it out. A reading page at most."),
    dict(id="FUX.0.02", ch=0, pp="Mann pp.19-21", kind="concept", status="full",
         title="Intervals; perfect, imperfect and dissonant classes; the fourth",
         lessons=["1.1", "1.2", "1.3", "1.4"], docs=["docs/counterpoint-rulebook.md"], review=DRAFT),
    dict(id="FUX.0.03", ch=0, pp="Mann pp.21-22", kind="rule", status="full",
         title="The three motions and the four rules of motion",
         lessons=["4.2", "4.3"], rules=["CP1.PERFECT.SIMILAR"], docs=["docs/counterpoint-rulebook.md"],
         fixtures=["fixtures/first-species.json"], review=DRAFT),

    # ------------------------------------------------------------------ Exercise I: two voices
    dict(id="FUX.1.01", ch=1, pp="1725 p.45; Mann from p.27", kind="exercise", status="full",
         title="Two voices, first species: note against note, in each mode, cantus above and below",
         lessons=["4.1", "4.2", "4.3", "4.4"], docs=["docs/counterpoint-rulebook.md"], fixtures=["fixtures/first-species.json"],
         exercise="Fux's six cantus, both sides; generated cantus", answers="Fux's figures as historical answers; stored answers",
         review=DRAFT),
    dict(id="FUX.1.02", ch=1, pp="1725 p.56; Mann from p.41", kind="exercise", status="full",
         title="Two voices, second species: two half notes against one", lessons=["5.1", "5.2", "5.3"],
         docs=["docs/rulebook-second-species.md"], fixtures=["fixtures/second-species.json"], review=DRAFT),
    dict(id="FUX.1.03", ch=1, pp="1725 p.63; Mann from p.50", kind="exercise", status="full",
         title="Two voices, third species: four quarters against one; the cambiata", lessons=["6.1", "6.2", "6.3"],
         docs=["docs/rulebook-third-species.md"], fixtures=["fixtures/third-species.json"], review=DRAFT),
    dict(id="FUX.1.04", ch=1, pp="1725 p.69; Mann from p.55", kind="exercise", status="full",
         title="Two voices, fourth species: ligatures, suspensions and their resolution", lessons=["7.1", "7.2", "7.3"],
         docs=["docs/rulebook-fourth-species.md"], fixtures=["fixtures/fourth-species.json"], review=DRAFT),
    dict(id="FUX.1.05", ch=1, pp="1725 after p.69 (not located); Mann pp.64-70", kind="exercise", status="full",
         title="Two voices, fifth species: florid counterpoint, decorated suspensions, eighths", lessons=["8.1", "8.2", "8.3"],
         docs=["docs/rulebook-fifth-species.md"], fixtures=["fixtures/fifth-species.json"], review=DRAFT),
    dict(id="FUX.1.06", ch=1, pp="Mann pp.27-70", kind="technique", status="full",
         title="The species as stages of one line: reducing and elaborating between species",
         lessons=["9.1", "9.2"], docs=["docs/linking-species.md"], fixtures=["fixtures/linking.json"], review=DRAFT,
         gap="A Punctus exercise built on Fux's progression; Fux does not set it as a task."),

    # ------------------------------------------------------------------ Exercise II: three voices
    dict(id="FUX.2.01", ch=2, pp="1725 c.p.81; Mann from p.71", kind="exercise", status="full",
         title="Three voices, first species: the complete triad, motion between every pair, the close",
         lessons=["13.1"], docs=["docs/rulebook-three-voice.md"], fixtures=["fixtures/three-voice-first.json"], review=DRAFT),
    dict(id="FUX.2.02", ch=2, pp="1725 c.p.94; Mann Part II (pp.71-108)", kind="exercise", status="full",
         title="Three voices, second species", lessons=["13.2"], docs=["docs/rulebook-three-voice-species.md"],
         fixtures=["fixtures/three-voice-species.json"], review=DRAFT),
    dict(id="FUX.2.03", ch=2, pp="1725 c.p.99; Mann Part II (pp.71-108)", kind="exercise", status="full",
         title="Three voices, third species", lessons=["13.3"], docs=["docs/rulebook-three-voice-species.md"],
         fixtures=["fixtures/three-voice-species.json"], review=DRAFT),
    dict(id="FUX.2.04", ch=2, pp="1725 c.p.103; Mann Part II (pp.71-108)", kind="exercise", status="full",
         title="Three voices, fourth species", lessons=["13.4"], docs=["docs/rulebook-three-voice-species.md"],
         fixtures=["fixtures/three-voice-species.json"], review=DRAFT),
    dict(id="FUX.2.05", ch=2, pp="1725 between pp.103 and 113; Mann Part II (pp.71-108)", kind="exercise", status="full",
         title="Three voices, fifth species", lessons=["13.5"], docs=["docs/rulebook-three-voice-species.md"],
         fixtures=["fixtures/three-voice-species.json"], review=DRAFT),
    dict(id="FUX.2.06", ch=2, pp="Mann p.93 (Fig.134)", kind="exercise", status="full",
         title="Three voices with different species in different voices", lessons=["13.6"],
         docs=["docs/rulebook-three-voice-mixed.md"], fixtures=["fixtures/three-voice-mixed.json"], review=DRAFT),
    dict(id="FUX.2.07", ch=2, pp="1725 pp.81-111; Mann pp.71-108", kind="concept", status="full",
         title="Fux's shorter illustrations in the three-voice chapters (not numbered model solutions)",
         lessons=["13.1", "13.4"], rules=["T3S.WHOLE.PEDAL_PASSING"],
         docs=["docs/fux-leftovers.md"],
         fixtures=["fixtures/three-voice-illustrations.json", "fixtures/three-voice-illustrations-species.json"],
         q=["Q260", "Q261", "Q262"], review=DRAFT,
         gap="Fig.153 (a rest in a whole-note voice) is not encoded (Q261); Fux's advice in Figs.98B and 102 is taught, not checked (Q262)."),

    # ------------------------------------------------------------------ Exercise III: four voices
    dict(id="FUX.3.01", ch=3, pp="1725 c.p.113; Mann from p.109", kind="exercise", status="full",
         title="Four voices, first species: doubling, hidden fifths in inner voices", lessons=["15.1"],
         docs=["docs/rulebook-four-voice.md"], fixtures=["fixtures/four-voice.json"], q=["Q165"], review=DRAFT),
    dict(id="FUX.3.02", ch=3, pp="1725 p.121; Mann from p.117", kind="exercise", status="full",
         title="Four voices, second species", lessons=["15.2"], docs=["docs/rulebook-four-voice.md"], fixtures=["fixtures/four-voice.json"], review=DRAFT),
    dict(id="FUX.3.03", ch=3, pp="1725 p.123; Mann from p.120", kind="exercise", status="full",
         title="Four voices, third species", lessons=["15.3"], docs=["docs/rulebook-four-voice.md"], fixtures=["fixtures/four-voice.json"], review=DRAFT),
    dict(id="FUX.3.04", ch=3, pp="1725 p.130; Mann from p.127", kind="exercise", status="full",
         title="Four voices, fourth species (whole notes divided where Fux divides them: Divide/Join in the editor)",
         lessons=["15.4", "15.6"], docs=["docs/rulebook-four-voice.md", "docs/fux-leftovers.md"], fixtures=["fixtures/four-voice.json"],
         review=DRAFT),
    dict(id="FUX.3.05", ch=3, pp="1725 c.p.136; Mann c.pp.135-137", kind="exercise", status="full",
         title="Four voices, fifth species; the species combined (Fig.204)", lessons=["15.5", "15.6"],
         docs=["docs/rulebook-four-voice-combined.md"], fixtures=["fixtures/four-voice-combined.json"], review=DRAFT),
    dict(id="FUX.3.06", ch=3, pp="1725 p.81 and p.279; Mann p.71 and pp.138-139", kind="concept", status="full",
         title="More than four voices: rules relax as voices are added (closing remarks)",
         lessons=["15.6"], docs=["docs/fux-leftovers.md"], review=DRAFT,
         gap="A reading only: Fux gives no further rules to check."),

    # ------------------------------------------------------------------ Exercise IV: imitation
    dict(id="FUX.4.01", ch=4, pp="1725 c.pp.139-142", kind="rule", status="missing",
         title="Free of the cantus: further resolutions of dissonance (9 to 6, 10 to 3, 4 to 6 and others)",
         gap="Prerequisite for imitation and fugue. Kennan's tonal suspensions differ; a modal profile setting is needed."),
    dict(id="FUX.4.02", ch=4, pp="1725 c.pp.139-142", kind="technique", status="missing",
         title="Imitation: a voice imitating another at various intervals, before fugue", pre=["FUX.4.01", "FUX.1.05"]),

    # ------------------------------------------------------------------ Exercise V: fugue, double counterpoint, style
    dict(id="FUX.5.01", ch=5, pp="1725 p.143", kind="concept", status="missing",
         title="Fugue in general: definition, subject and answer within the mode's limits", pre=["FUX.4.02", "FUX.5.09"]),
    dict(id="FUX.5.02", ch=5, pp="1725 p.146", kind="exercise", status="missing", title="Two-part fugue", pre=["FUX.5.01"]),
    dict(id="FUX.5.03", ch=5, pp="1725 p.154", kind="exercise", status="missing", title="Three-part fugue", pre=["FUX.5.02", "FUX.2.05"]),
    dict(id="FUX.5.04", ch=5, pp="1725 c.p.166", kind="exercise", status="missing", title="Four-part fugue", pre=["FUX.5.03", "FUX.3.05"]),
    dict(id="FUX.5.05", ch=5, pp="1725 p.174", kind="technique", status="missing",
         title="Double counterpoint at the octave, and fugues built on it", pre=["FUX.1.05"]),
    dict(id="FUX.5.06", ch=5, pp="1725 p.184", kind="technique", status="missing", title="Double counterpoint at the tenth", pre=["FUX.5.05"]),
    dict(id="FUX.5.07", ch=5, pp="1725 p.193", kind="technique", status="missing", title="Double counterpoint at the twelfth", pre=["FUX.5.05"]),
    dict(id="FUX.5.08", ch=5, pp="1725 running heads p.215 and p.232", kind="exercise", status="missing",
         title="Fugues on two or more subjects with double counterpoint; various fugue subjects and how to answer them",
         pre=["FUX.5.04", "FUX.5.07"]),
    dict(id="FUX.5.09", ch=5, pp="1725 pp.143-145 and pp.221-231 (De Modis); p.149", kind="concept", status="full",
         title="The modes: their species of fifth and fourth, finals, transposition, which cadences belong",
         lessons=["3.3"], rules=["CP1.MODE.CHROMATIC", "CP1.MODE.FICTA_NONCADENTIAL"],
         docs=["docs/fux-leftovers.md", "docs/counterpoint-rulebook.md"], q=["Q263", "Q264", "Q265"], review=DRAFT,
         gap="Authentic and plagal ranges are explained, not checked, following Fux's advice (Q264)."),
    dict(id="FUX.5.10", ch=5, pp="1725 p.239", kind="concept", status="unsuitable", title="On taste",
         gap="Fux says it is learned by judgement and use, not rules. A reading page."),
    dict(id="FUX.5.11", ch=5, pp="1725 pp.243-272", kind="technique", status="missing",
         title="The church style a cappella, without and with organ; Fux's Kyrie, Christe and Amen as models",
         pre=["FUX.5.04", "FUX.3.05"], gap="Free composition on a text; analysis of Fux's own models (PD) is the deterministic part."),
    dict(id="FUX.5.12", ch=5, pp="1725 p.273", kind="concept", status="unsuitable", title="The mixed style (voices with instruments)",
         gap="Two paragraphs of advice; a reading page."),
    dict(id="FUX.5.13", ch=5, pp="1725 pp.274-279", kind="concept", status="unsuitable",
         title="The recitative style: affects, punctuation, cadences of speech",
         gap="Outside counterpoint; Fux says these are learned by judgement and use. Defer."),
]

PACKAGES = {
    "F1": ["FUX.2.07"],
    "F2": ["FUX.3.04", "FUX.3.06"],
    "F3": ["FUX.4.*"],
    "F4": ["FUX.5.05", "FUX.5.06", "FUX.5.07"],
    "F5": ["FUX.5.01", "FUX.5.02", "FUX.5.03", "FUX.5.04", "FUX.5.08"],
    "F6": ["FUX.5.09"],
    "F7": ["FUX.5.11"],
    "F8": ["FUX.0.01", "FUX.5.10", "FUX.5.12", "FUX.5.13"],
}
