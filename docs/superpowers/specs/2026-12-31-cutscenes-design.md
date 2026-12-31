# Cutscenes: short design

**Status:** built on 2026-12-31, all seven scenes. The code is described in `architecture.md`.

**Why:** give the characters a story. Each zombie was someone from this junction, and we hear their last words before they turned.

## Approaches
1. **Inside the game (chosen):** the existing 3D characters, moving cameras, black bars, subtitles and recorded voices. Matches the game, loads quickly, easy to change.
2. AI video clips: more film-like, but the characters may not match, and they cost more credits and loading time.

## Scenes
**Intro, before level 1, about 30 s.** Slow shot down the empty road, past the burning bus, to the hero loading the gun. Shapes appear in the smoke before the last line.
- Asha (radio): Hello? Anyone at 100 Feet Road? Please, answer!
- Hero: I'm here. The junction is still standing.
- Asha: We have forty people in the metro station. We need time, sir.
- Hero: How much time?
- Asha: Till morning.
- Hero: Then nobody crosses this road tonight.

**New zombies, 6-8 s each.** The camera finds the zombie while the person they were speaks.

| Level | Character | Line |
|---|---|---|
| 1 | Techie | One last call, then I'm going home. Promise. |
| 2 | Conductor | Last stop! Everybody get down! Run! |
| 3 | Runner | Just one more kilometre. Don't stop. Don't stop! |
| 4 | Constable | Stay behind me! Nobody gets past this barricade! |
| 5 | Vendor | Take the food, no money needed. Just go, child. |

**Giant, level 5, about 10 s.** The ground shakes and a huge shadow covers the hero.
- Asha: Sir... what is that sound?
- Hero: Lock the station doors.

## Voices (ElevenLabs)
English lines. Kannada accent: Vinay (Hero) `3VAhgS7J17QzwNhF5yap`, Sumana (Asha) `Y9G6USfMXcfAhzAXnCOK`, Kumaran (Techie) `3sT1PTnw6tA1SExMdfNP`, Naikseena (Vendor) `HlXm5hJn7mVHdj28wQ3s`.
Hindi accent: Nawab (Conductor) `iirkp5KaTVYsNbkHGbg3`, Krish (Runner) `GrLxjhWoLhMW0zKHXMik`, Danish Khan (Constable) `sTCG6jMCAoHRkltsFLca`.
The voices have not been confirmed by ear yet. To change one, replace its file in `assets/voice/`.

## Rules
- Any key or click skips a scene. P/Esc still pauses, M still mutes.
- The player cannot be hurt, and no zombies arrive, until the scene ends.
- "Try Again" does not replay scenes already seen in this visit.
- Subtitles always show, with the speaker's name. A missing sound file never blocks a scene.
- Asha's voice gets a radio effect, the last words a faint echo. Music gets quieter under speech.
- Lips do not move, so shots stay wide or behind the speaker.

## Left to the builder
Exact camera paths, a `CUTSCENE` game phase, and where the code lives (`js/cutscenes/`).

## Not included
Lip sync, new 3D models, branching dialogue, scenes after level 5.
