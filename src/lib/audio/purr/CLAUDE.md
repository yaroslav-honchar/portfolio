# src/lib/audio/purr/

> ⚠️ Update policy: if you change this module's purpose, public API or invariants, update this file in the same change.

## Purpose

The Purr session (`tasks/16-sound-and-purr.md`, `GLOSSARY.md` → Purr, Purr session): what a click on the desk cat starts — the recorded purr's timing, fades, continue-or-restart and the Sound setting rules — as a plain module over an injected clock, sound setting and audio output. The session runs with sound off too, so the cat and the signs over it (`src/widgets/hero/model/deskSigns.ts`, notes while `now() < endsAt()`) follow one timing.

## Public API

- `purrSession.ts`: `createPurrSession({ createOutput, now })` → `PurrSession` (`click()`, `endsAt()`, `dispose()`); `purrTiming` (`clickMs` 2500, `fadeInMs` 250, `fadeOutMs` 400, `muteFadeMs` 300, `continueWithinMs` 1000, `recordingMs` 8000); `envelope(atMs, fromLevel, endMs)`, `levelAt(levels, atMs)`; types `PurrOutput` (the audio seam: `isReady`, `prepare`, `play(offsetSeconds, levels)`, `shape(levels)`, `close`), `LevelPoint` (`atMs`, `level` 0–1).
- `purrPlayer.ts`: `createWebAudioPurr(download?, now?)` — the browser's `PurrOutput`; `purrRecordingUrl` (`/sounds/purr.mp3`).

## Dependencies

No React or DOM at import. `purrSession.ts` reads and follows the Sound setting of `src/lib/sound.ts`; `purrPlayer.ts` makes its `AudioContext` and downloads through `../webAudio.ts` (`src/lib/audio/CLAUDE.md`), only when called. Caller: `src/widgets/hero/hooks/useDeskScene.ts` (one session per mount; `now` = `performance.now()`). "Is a session running, and until when": `now() < endsAt()`.

## Invariants & gotchas

- Timing: a click ends the session `clickMs` after it, never past the recording's end (`recordingMs` from where the session started in the recording), so it never loops; the end only moves later. A new session continues from where the last went silent if that was under `continueWithinMs` ago and at least `clickMs` of recording is left there, else starts from 0 (so a purr silent at the recording's end restarts — Decision 3; with under `clickMs` left it restarts too — orchestrator decision, task 16, so no session is shorter than a click's purr).
- Level: every play starts at 0 and every session ends at 0 (`envelope`); a click while sounding re-shapes from the current level, never above 1 (the recording's own level — the gain is never > 1). Sound off mid-purr ramps to 0 within `muteFadeMs`; the session runs on silently. Sound turned on mid-session waits for the next click. No fall is steeper than `fadeOutMs`, even for clicks just before the recording's end: every envelope ends by the cap with that slope, so the level at a later click is already low enough (tested).
- Nothing is made or downloaded until a click with sound on: that click makes the output (the `AudioContext`) and `prepare()` fetches and decodes the recording once per visit; a failed download or refused resume rejects, is swallowed, and the next click tries again. The session never waits on an earlier `prepare`: each click while not ready asks again (the adapter re-asks `resume()` and shares one download), so a resume the browser leaves pending (iOS) cannot silence the visit. A session whose recording becomes ready late starts at its current place with a fresh fade-in, or stays silent when less than a fade in and out is left or sound went off.
- `purrPlayer.ts` ships in the first page load: it must never call `createOscillator` (the build test's marker of the lazy game sound). Each play is an `AudioBufferSourceNode` → `GainNode`; `shape` uses `cancelScheduledValues` + `setValueAtTime(current)` + linear ramps, and moves the source's `stop` (the last call before it ends counts) to just after the last point.
- `recordingMs` must not exceed the shipped file's length: `tests/build/export.test.ts` reads the MP3's frames (mono, 44.1 kHz, 8–8.3 s, ≤ 80 KB) and checks only it and the plant's recording ship, and no WAV. The source WAV lives outside `public/` (`.work/16-sound-and-purr/source/`).
- Tests: `src/lib/audio/purr/purrSession.test.ts` (fake clock and output: every timing rule, smooth levels), `src/lib/audio/purr/purrPlayer.test.ts` (fake `AudioContext`).
