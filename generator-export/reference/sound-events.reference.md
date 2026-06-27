# Reference: Layer 11 — Sound cues

**Target registry:** `src/registries/soundEvents.ts`  
**Format confidence:** proposed-confirm-fields

## Implementation reference (renderer build sheet)

All cues live in a single file: `C:\Users\noski\Desktop\SLOT 1\src\sound.js` (Web Audio API, vanilla JS, `LF.sound = new SoundManager()`).

## Audio graph / global gains
- `master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination)` (sound.js:31-33). ALL procedural SFX route through `master`.
- `musicGain = ctx.createGain(); musicGain.gain.value = 0.42 (this.musicVolume); musicGain.connect(ctx.destination)` (sound.js:35-37, 23). Music is independent of SFX so the music toggle only mutes music.
- AudioContext is created lazily on first user gesture via `unlock()` (sound.js:26-42); `_loadMusic()` is called there.

## Synthesis primitives (the two building blocks)
`_tone({freq=440, dur=0.12, type='sine', gain=0.2, attack=0.005, slideTo=null, when=0})` (sound.js:154-167):
- `t = ctx.currentTime + when`; osc.type=type; `osc.frequency.setValueAtTime(freq, t)`.
- if slideTo: `osc.frequency.exponentialRampToValueAtTime(slideTo, t+dur)`.
- gain env: setValueAtTime(0.0001,t) -> linearRampToValueAtTime(gain, t+attack) -> exponentialRampToValueAtTime(0.0001, t+dur).
- osc.start(t); osc.stop(t+dur+0.02).

`_noise({dur=0.2, gain=0.12, freq=1200, sweepTo=null, type='bandpass'})` (sound.js:169-181):
- white-noise buffer filled with `Math.random()*2-1` (sound.js:174 — COSMETIC noise texture, NOT an outcome path).
- BiquadFilter(type), `f.frequency.setValueAtTime(freq,t)`; if sweepTo `f.frequency.exponentialRampToValueAtTime(sweepTo, t+dur)`.
- gain: setValueAtTime(gain,t) -> exponentialRampToValueAtTime(0.0001, t+dur). src.start(t); src.stop(t+dur).

## Per-cue exact params
- **click** (sound.js:184): `_tone{freq:680, dur:0.05, type:'triangle', gain:0.12}`.
- **toggle** (sound.js:185): `_tone{freq:520, dur:0.06, type:'square', gain:0.08}`.
- **spin** (sound.js:187-190): noise{dur:0.28, gain:0.07, freq:500, sweepTo:2600} + tone{freq:180, dur:0.22, type:sine, gain:0.06, slideTo:420}.
- **drop(col) / land(col)** (sound.js:193-200): `base = 165 - col*8`. tone{freq:base, dur:0.16, sine, gain:0.18, slideTo:base*0.62} (body) + tone{freq:base*1.5, dur:0.10, triangle, gain:0.07, slideTo:base} (warmth) + noise{dur:0.06, gain:0.09, freq:2200, sweepTo:500, type:lowpass} (click). `land()` aliases `drop()`.
- **connect(step)** (sound.js:204-212): `s=min(step,12); f=1500 + s*110`. tone{f, 0.045, square, 0.08} + noise{0.035, 0.05, 4200->2200, bandpass} + tone{f*1.18, 0.05, square, 0.075, when:0.06} + tone{f*0.88, 0.04, triangle, 0.04, when:0.06}. **THE rising-pitch-per-connection formula: f = 1500 + min(step,12)*110.**
- **tumble(step)** (sound.js:214-218): `f=480 + min(step,10)*55`. tone{f, 0.09, triangle, 0.12} + tone{f*1.5, 0.07, sine, 0.06}.
- **win(level)** (sound.js:221-228): notes=[523.25,659.25,783.99,1046.5,1318.5,1568]; `n=min(6, 3+level)`; each tone{notes[i], 0.2, sine, 0.16, when:i*0.075}. Tier 4 -> 6 notes spanning ~0.575s.
- **scatter** (sound.js:230-233): tone{1318.5, 0.22, sine, 0.18} + tone{1760, 0.22, sine, 0.10, when:0.02}.
- **scatterReveal** (sound.js:135-139): tone{1320, 0.16, sine, 0.16} + tone{1980, 0.18, sine, 0.10, when:0.04} + noise{0.12, 0.06, 5000->2500, bandpass}.
- **tension(step)** (sound.js:236-239): `f=280 + step*55`; tone{f, 0.34, sawtooth, 0.07, slideTo:f*1.25}.
- **scatterWin** (sound.js:141-147): calls `stopSweat()` first; notes=[523,659,784,1046,1318]; each tone{notes[i], 0.32, triangle, 0.16, when:i*0.085} + noise{0.5, 0.05, 800->4000, bandpass}. Total span: last note onset 4*0.085=0.34 + 0.32 dur ≈ **0.66s tones / 0.5s noise**.
- **whoosh** (sound.js:149-152): noise{0.5, 0.12, 300->3000, bandpass} + tone{400, 0.45, sine, 0.08, slideTo:90}.
- **siren(dur=1.4)** (sound.js:242-259): out gain node -> master. bandpass freq 1250, Q 5. Two sawtooth oscillators, o2.detune=10. Loop building freq schedule lo=660, hi=1180, period=0.30, stepping `tt` from 0..dur and exponentialRamping lo->hi each period on BOTH oscs. Envelope on `out`: linearRamp to 0.12 at t+0.05, hold to t+dur-0.14, expRamp to 0.0001 at t+dur. Default 1.4s.

## File-loaded cues
- **sweat loop** `startSweat()` (sound.js:104-118): `_loadSfx('assets/audio/sweat_loop.ogg')`; if buffer -> bufferSource loop=true through gain 0.5 -> master; else `_sweatProc()` fallback. `stopSweat()` (sound.js:125-133) stops the source/timer.
- **_sweatProc()** fallback (sound.js:119-124): every 480ms (`setTimeout`) -> tone{220, 0.5, sawtooth, 0.05, slideTo:300} + noise{0.4, 0.03, 600->1400, bandpass}. Loops while `_sweatOn`.
- **music loop** (sound.js:22-23, 54-72): url `assets/audio/music_loop.ogg`, fetch->decodeAudioData->bufferSource loop=true -> musicGain (0.42) -> destination. `startMusic`/`stopMusic`/`setMusic(on)`.
- **_loadSfx/_playSfx** (sound.js:83-101): generic cached file SFX loader; missing file caches `false` and silently no-ops (default play gain 0.6). Currently only sweat_loop.ogg uses the file path; everything else is procedural.

## Anchor mapping (pixels → grid-relative)

Sound is non-spatial (single master bus, no panning), so most cues map to grid/event triggers rather than to a specific cell/path anchor. Where our code IS keyed off a grid position or sequence index, the mapping is:

| Cue | Our keying | Dev anchor / trigger |
|---|---|---|
| `connect(step)` | `step` = cascade/connection index; pitch `f=1500+min(step,12)*110` | fires per `cell:winning` as each connection resolves; sequence index = step. Engine should call once per newly-highlighted winning cell, incrementing step. |
| `drop(col)` | `col` = reel column 0..4; base pitch `165-col*8` | `reel(n)` anchor — one drop per reel as it stops; n maps to col. |
| `tension(step)` | `step` = reel index during scatter anticipation | `reel(n)` — rising per reel; pairs with the sweat loop. |
| `win(level)` | `level` = win tier 0..4 -> note count | `any win` / tiered: more notes at higher tier. No spatial anchor (grid:center conceptually). |
| `scatterWin` | global FS trigger | `scatterCount >= 3`; grid:center moment, plays once. |
| `whoosh` | FS grid transition | transition event (Layer 9 sibling). |
| `siren` / `sweatLoop` | global anticipation state | `full-grid` mood bed, not cell-anchored. |
| `click`/`toggle` | UI buttons | non-grid (UI layer). |
| `music.loop` | app lifecycle | non-grid, app unlock. |

Because none of these use raw-pixel positions (audio has no coordinates), the grid-relative-anchor invariant is satisfied trivially — the only "position-like" inputs are `col`/`step` integer indices which already are grid-relative (reel index / connection index), not pixels.

## Invariant fit

**1) Grid-relative anchors only (no raw pixels): PASS.** Audio has no pixel coordinates. The only position-like inputs are integer indices — `drop(col)` reel index 0..4 and `connect(step)`/`tension(step)` sequence indices — which are already grid-relative (reel n / connection n), never pixels.

**2) Win animations clear within 1.5s: MOSTLY PASS, two notes.**
- Most win cues are short: `win(level)` max span ≈ 0.575s (6 notes × 0.075s + 0.2s); `connect` ≈ 0.11s; `scatter` 0.24s; `scatterReveal` ≈ 0.22s. All well under 1.5s.
- `scatterWin` fanfare ≈ 0.66s (tones) — under 1.5s, fine.
- **`siren(dur=1.4)` is right at the cap (1.4s)** and **`sweatLoop` / `_sweatProc` loop indefinitely** (anticipation bed, not a win-clear effect). These are anticipation/ambient, not win-state animations, so the 1.5s win-clear rule does not strictly apply — but they MUST be explicitly cancellable. They already are: `stopSweat()` stops the loop, `scatterWin()` calls `stopSweat()`, and `siren` self-terminates at `dur`. Recommend the registry marks `siren` + `sweatLoop` as `cancellable: true` and the win-clear logic calls their stop on win-state exit.

**3) No Math.random() in any outcome path: PASS.** The only `Math.random()` is in `_noise()` (sound.js:174) filling the white-noise buffer — purely cosmetic audio texture, never feeds an outcome/RNG decision. `drop`/`connect`/`tension` pitch is deterministic from the passed index. Compliant.

**Portability advantage:** 14 of 16 cues are pure procedural Web Audio (no asset file). Only `sweatLoop` and `music.loop` load files, and `sweatLoop` has a built-in procedural fallback (`_sweatProc`). So the renderer can ship sound with effectively zero required audio assets (music_loop.ogg is the only hard file dependency, and only for ambience).

## Gaps / needed from dev

**Interface is PROPOSED — confirm with dev.** Only `winPresentation.ts` and `gridEffects.ts` interfaces are known exactly; `soundEvents.ts` is not. I inferred `SoundEventEntry extends RegistryEntry { trigger, type:'procedural'|'file', loop?, src?, fallback?, params?, compatibleGrids?, compatibleModels? }`. Confirm:
1. **Synth param schema.** I encoded synthesis as `params.tones[]` / `params.noise[]` mirroring our `_tone`/`_noise` primitives, plus formula strings (`stepFormula`, `freqExpr`, `slideToExpr`) for the index-driven cues (connect/drop/tension/win/tumble). The dev needs to decide whether the registry stores raw synth graphs or just references a `synth()` helper. The formulas that MUST survive verbatim: `connect: f=1500+min(step,12)*110`, `drop: base=165-col*8`, `tension: f=280+step*55`, `tumble: f=480+min(step,10)*55`, `win: n=min(6,3+level)`.
2. **Fallback linkage.** I modeled the sweat file->procedural fallback as a `fallback` id pointing at a second entry (`sfx.sweatLoop.fallback`). Confirm whether the registry supports per-entry fallback or whether file+proc should be one entry with a `proceduralFallback` sub-object.
3. **Master/music gain structure.** Our engine has TWO buses (master 0.5 for SFX, musicGain 0.42 for music, independent toggle). The registry may want a global `bus`/`channel` field per entry (`sfx` | `music`) — not present in the base interface. Recommend adding `channel: 'sfx'|'music'`.
4. **`cancellable` flag.** Needed for `siren` and `sweatLoop` to satisfy the cancellability requirement; not in base RegistryEntry. Recommend adding `cancellable?: boolean`.
5. **Trigger vocabulary.** I used strings like `'reel stop n'`, `'win connection step'`, `'scatterCount >= 3'`. Align these with the canonical trigger grammar the dev uses in winPresentation/gridEffects so sound cues sync to the same events.
6. **Sequencing.** `connect`/`drop`/`tension` are meant to fire once per reel/connection in sequence; the registry needs a way to express "re-trigger per anchor with incrementing index" (a `sequencePerAnchor` or `perAnchor` flag). Not expressible in the base interface today.

No source files other than `src/sound.js` were needed — all cues are defined there.
