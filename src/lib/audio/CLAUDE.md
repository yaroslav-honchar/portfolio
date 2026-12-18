# src/lib/audio/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose
The site's sounds over Web Audio: the shared start of every sound (`webAudio.ts`), the short sounds played whole on a press (`shortSound.ts`): the plant's harp "boing" (`plantSound.ts`), the Bulb's light-switch click (`switchSound.ts`) and the coffee rush's typing (`typingSound.ts`). The purr is its own module, `purr/` (`purr/CLAUDE.md`).

## Public API
- `index.ts`: `createPlantSound(download?, now?)` → `PlantSound`, playing `/sounds/harp-boing.m4a`; `createSwitchSound()` → `ShortSound`, playing `/sounds/click-light-switch.m4a`; `createTypingSound(download?, now?)` → `ShortSound`, playing `/sounds/typing.m4a`; all are `ShortSound` (`play()`, `dispose()`); `createAudioContext()`.
- `shortSound.ts` (inside `src/lib/audio/` only): `createShortSound(download, { now?, catchesUp? })`, the one implementation behind all three.
- `webAudio.ts` (inside `src/lib/audio/` only): `fetchRecording(url)`, `createRecording(context, download)` (`buffer()`, `load()`: downloads and decodes once, a failure lets the next `load` try again).

## Dependencies
`src/lib/sound.ts` (the Sound setting). Callers: `src/widgets/hero/hooks/useDeskScene.ts` (plant, typing), `src/widgets/layout/hooks/useBulbMotion.ts` (switch), `purr/purrPlayer.ts`, `src/widgets/game/model/field/WebAudioOutput.ts`.

## Invariants & gotchas
- Every site `AudioContext` is made by `createAudioContext()`, and only inside the visitor's press (iOS starts audio only from a gesture). It sets WebKit's `navigator.audioSession.type = 'playback'` first, so the iPhone's silent switch does not mute the page; other browsers lack it and skip it. Never call it at import or on the server.
- Short sounds (plant, switch, typing): nothing is made or downloaded until a press with sound on; the press makes the context, resumes it (at every press: iOS may leave a resume pending) and plays once it is running and the recording is decoded — unless that is more than `latestStartMs` (1 s) after the press, then that press stays silent (a late sound has no visible cause). The typing alone `catchesUp`: the keys run from the click, so a late recording starts at the time already elapsed (`start(0, offset)`) and stays on them; `latestStartMs` does not apply to it, it stays silent only once the offset reaches the recording's end. A new press stops the playing copy first (no stacking); sound off plays nothing, and turning it off stops a playing copy. Any failure (no Web Audio, download, decode, resume) stays silent: no throw, no unhandled rejection.
- Recordings ship only from `public/sounds/` and are fetched by script, never referenced by the page (`tests/build/export.test.ts`: the four files, their size limits, no WAV). The switch recording is CC BY-NC 3.0 and the purr CC BY 4.0: both are credited in the footer (`src/components/SoundCredits`); a new recording under an attribution licence needs a line there. The typing (from "Mechanical Keyboard" by bangcorrupt, freesound 833612) is CC0: no credit. Its keystroke times are copied into `src/widgets/hero/model/coffeeRush.ts`; a new cut needs them measured again.
- `webAudio.ts`, `shortSound.ts` and the three short sounds ship in the first page load: never call `createOscillator` here (the build test's marker of the lazy game sound).
- Tests: `plantSound.test.ts` covers `createShortSound` through the plant, and its catch-up through the typing; `switchSound.test.ts` its URL and laziness (stubbed `AudioContext`, `navigator`, `fetch`).
