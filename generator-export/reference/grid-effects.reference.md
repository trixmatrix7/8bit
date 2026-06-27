# Reference: Layer 6/8 — Grid effects (sweat, orbit, police, columns, shockwave, FS spin-in)

**Target registry:** `src/registries/gridEffects.ts`  
**Format confidence:** exact-interface

## Implementation reference (renderer build sheet)

All constants from src/config.js: `CELL=86`, `GAP=2`, `COLS=5`, `ROWS=5`, `GRID_W=438`, `GRID_H=438`, `MAX_SCATTERS=5`. TIMING: `dropStagger=70`, `dropDuration=430`, `winHighlight=500`, `winHold=240`, `sweatSlow=1.7`, `sweatPause=200`. Easings used: `outQuad`, `outBack`, `outCubic`, `inQuad`, linear `(t)=>t`.

### (a) Scatter Sweat — slow reel drop (`src/grid.js:605-671` `_animateDrop`/`_dropColumn`)
- Sweat starts at `antStart` = first reel index after which `cum >= 2` scatters have already landed (computed `:610-611`). Reels before that drop normally (fast) and resolve first (`:613-616`).
- Per remaining reel (`:633-642`): call `_setSweatColumns(remaining.slice(i), c)`, optional tension sound, `await _dropColumn(c, true, 0)`, `_clearColHighlight(c)`, re-check `_orbitScatters()`, then `await LF.delay(sweatPause=200)`.
- `_dropColumn(c, slow=true)` (`:650-671`): `dur = dropDuration(430) * sweatSlow(1.7) = 731ms`; `rowGap = 70` (vs 30 normal); each row tween `position.y` over 731ms with `ease.outBack`; per-row start delay `(ROWS-1-r)*70` → bottom row first, top row +280ms. Landing anim fires on impact. Drop sound at `dur*0.8 ≈ 585ms`.
- Worst-case single sweat reel wall time ≈ `280ms (row stagger) + 731ms (fall) ≈ 1011ms`, then `+200ms sweatPause`. Across all 5 reels the sweat sequence can run several seconds (intentional anticipation). EXCEEDS the 1.5s win-clear invariant — but this is an ANTICIPATION/pre-result effect, not a win-clear; see invariantFit.

### (b) Scatter Orbit (`src/grid.js:438-471` `_buildOrbit`/`startScatterOrbit`/`stopScatterOrbit`)
- `_buildOrbit`: container at cell center `(s/2,s/2)`, `R = CELL*0.48 = 41.28px`. Track sprite `trackTex` sized `CELL*1.1 = 94.6px`, `BLEND_ADD`, alpha 0. Comet 1 = `mk(CELL*0.44=37.84)` at `(R,0)`; comet 2 = `mk(CELL*0.28=24.08)` at `(-R,0)`, both `BLEND_ADD`. Orbit container added on top (`addChild`).
- `startScatterOrbit`: orbit.alpha=1; track fades to `alpha 0.6` over `300ms outQuad`; couples `startGlowPulse()`. Spin loop: `rotation 0 -> Math.PI*2` over **820ms linear** `(t)=>t`, re-loops while `_orbitOn`.
- `stopScatterOrbit`: stop pulse; orbit fades `alpha->0` over `220ms outQuad`.
- Comet texture `cometTex` (`:35-46`): radial gradient stops `rgba(255,255,255,1)`@0, `rgba(255,236,170,0.95)`@0.22, `rgba(255,190,90,0.45)`@0.5, `rgba(255,170,60,0)`@1. Track texture `trackTex` (`:47-57`): `rgba(255,224,150,0)`@0, ...@0.4 start, `rgba(255,220,140,0.55)`@0.62, `rgba(255,220,140,0)`@1.

### Glow pulse (`src/grid.js:406-435` `startGlowPulse`/`_doPulse`/`stopGlowPulse`)
- Up leg (340ms outQuad): `sprite.scale 1->1.12`, `glow.alpha ->0.85`, `backdrop.alpha ->0.5`.
- Down leg (340ms outQuad): `scale ->1.0`, `glow.alpha ->0.34`, `backdrop.alpha ->0.25`. Ping-pong loops.
- Stop: scale->1 (200ms), glow->0 (200ms), backdrop->0 (200ms). `glowTex` radial: `rgba(255,208,112,0.92)`@0, `rgba(255,168,66,0.46)`@0.4, `rgba(238,134,44,0.14)`@0.75, `rgba(238,134,44,0)`@1. `backdropTex`: `rgba(6,5,10,0.92)`@0 → `rgba(6,5,10,0)`@1.

### (c) Police lights (`src/grid.js:674-717` `_glowTexture`/`_startPolice`/`_stopPolice`)
- Red glow rgb `255,48,48`; blue glow rgb `64,118,255`. Gradient stops `(rgb,0.95)`@0, `(rgb,0.32)`@0.5, `(rgb,0)`@1.
- Both: `anchor 0.5`, `BLEND_ADD`, `zIndex 8`, `width = GRID_W*0.95 = 416.1`, `height = GRID_H*1.5 = 657`.
- Positions: red at `(GRID_W*0.16=70.08, GRID_H/2=219)`; blue at `(GRID_W*0.84=367.92, 219)`.
- Initial: red.alpha 0.6, blue.alpha 0.12. `setInterval` every **230ms** flips: on→ red 0.6/blue 0.12, off→ red 0.12/blue 0.6.
- Stop: both fade `alpha->0` over **260ms**, then destroyed.

### (d) Column highlight (`src/grid.js:721-777`)
- `_colHighlight(c)`: `x = c*(CELL+GAP) = c*88`, `h = GRID_H = 438`, zIndex 6. Dim `PIXI.Graphics` fill `0x070710` rounded `(x,0,86,438,r8)` alpha 0. Glow sprite `glowTex` at `(x+43, 219)`, `width CELL*1.6=137.6`, `height h*1.05=459.9`, `BLEND_ADD`, alpha 0. Frame: outer line `width 4.5, color 0xffd633, alignment 0` rect `(x-1,-1,88,440,r9)`; inner line `width 1.5, color 0xffffff, alpha 0.7` rect `(x+3,3,80,432,r7)`; alpha 0.
- `_setSweatColumns(cols, active)`: for wanted reel, tween over **200ms outQuad** → if active: dim 0.2 / glow 0.85 / frame 1.0 (+ `_pulseCol`); if inactive-pending: dim 0.42 / glow 0.4 / frame 0.6. Non-wanted reels `_fadeCol`.
- `_pulseCol`: active reel glow `->1.0` (300ms) then `->0.6` (300ms), loops while active.
- `_fadeCol`: frame->0 (220ms), dim->0 (240ms), glow->0 (240ms) then destroy.

### (e) Win shockwave ring (`src/grid.js:343-367`, inside `_juiceWin`)
- `ringTex` radial: inner `rgba(255,240,200,0)`@0, `rgba(255,236,186,0.95)`@0.55, `rgba(255,236,186,0)`@1.
- Ring sprite anchor 0.5 at cell center `(43,43)`, `BLEND_ADD`, start `width=height=CELL*0.85=73.1`, alpha 0.66, inserted at index 0 (behind symbol via `addChildAt(ring,0)`).
- Animated in the pop-phase `Promise.all`: `ring.scale -> 1.95` over **330ms outQuad** AND `ring.alpha -> 0` over **330ms outQuad**; then removed + destroyed. (Co-effects in same phase, for context: symbol pop to `b*pop` where pop = scatter 1.32 / wild 1.29 / high 1.28 / mid 1.24 / low 1.18 over 210ms outBack; backdrop->0.57 130ms; glow->0.5 150ms; flash->0.49 90ms; rotation wobble 0.05/-0.03/0.)

### (f) FS transition (`src/grid.js:788-817`)
- `playFSTransition` (spin-out): pivot set to center `(GRID_W/2, GRID_H/2)=(219,219)`, position offset accordingly; mask nulled; whoosh sound. `Promise.all` all **600ms inQuad**: `rotation -> Math.PI*2.5` (2.5 turns), `scale -> 0.02`, `alpha -> 0`. Then `_clear()` board.
- `restoreFromTransition(animate)` (spin-in): from `rotation -Math.PI*2`, `scale 0.05`, `alpha 0` → `rotation 0` (520ms outCubic), `scale 1` (520ms outBack), `alpha 1` (360ms outQuad). Then hard-reset rotation 0 / scale 1 / alpha 1, pivot back to (0,0), mask restored.

## Anchor mapping (pixels → grid-relative)

Mapping from raw-pixel/procedural impl → dev grid-relative anchors. Win-layer anchors available: `path:line(a,b)`, `row:n`, `cell:winning`. Grid-effects scopes: `full-canvas | full-grid | reel | symbol-row | specific-cells`.

| Effect | Raw impl | Dev anchor / scope |
|---|---|---|
| (a) sweat slow drop | per-reel `_dropColumn(c, slow)` | `scope:'reel'` — anchor = the currently dropping reel (reel:n). Sequence iterates reels `antStart..COLS-1`. |
| (b) scatter orbit | container at scatter cell center, R=cell*0.48 | `scope:'specific-cells'` → `cell:winning` (the landed scatter cells). Radius/size expressed as fractions of cell so it's grid-relative. |
| glow pulse | scale/glow/backdrop on scatter sprite | `scope:'specific-cells'` → `cell:winning` (same scatter cells). |
| (c) police lights | two glows positioned at GRID_W*0.16 / *0.84, centered | `scope:'full-grid'` → `grid:center` wash; the two lobes map to left/right thirds of `grid` (16%/84% of grid width). |
| (d) column highlight | per-reel graphics at `x=c*(CELL+GAP)` spanning GRID_H | `scope:'reel'` → `reel:n` for each pending reel (active reel = the one currently resolving). |
| (e) shockwave ring | ring sprite at each winning cell center | `scope:'specific-cells'` → `cell:winning`. Start 0.85*cell, expand to 1.95x. |
| (f) FS spin-out / spin-in | whole-grid transform about center pivot | `scope:'full-grid'` → `grid:center` (rotation/scale/alpha of the entire grid container). |

No effect uses `path:line(a,b)` — sweat/orbit/police/columns are anticipation/scatter effects keyed to scatter cells, whole reels, or the whole grid, not to win-line paths. `row:n` / `symbol-row` is not used by this layer. No raw pixel anchors leak into the registry — every size/position is restated as a fraction of cell or grid.

## Invariant fit

**Invariant 1 — grid-relative anchors only (PASS, with restatement).** None of these effects need raw pixels in the registry. Orbit R=cell*0.48, track=cell*1.1, comets cell*0.44/0.28, ring start cell*0.85→1.95x, column glow cell*1.6 — all fractions of cell. Police lobes at 16%/84% of grid width, full-grid wash. FS is a whole-grid transform. The renderer must accept cell/grid-fraction params instead of the px literals in config.

**Invariant 2 — win animations clear within 1.5s (MIXED).**
- (e) Win shockwave ring: 330ms → PASS (well under 1.5s; it's the only true *win* effect in this layer).
- (a) Sweat slow drop, (b) orbit, (c) police, (d) column highlight: these are *anticipation* effects that run DURING reel drop BEFORE the win/scatter outcome is known — they are not win-clear animations, so the 1.5s win-clear rule does not apply. They are inherently open-ended (loop until the last reel lands). EXCEEDS 1.5s by design. Proposal: model these as anticipation/pre-result effects (a separate lifecycle from win-clear), explicitly cancellable — orbit/police/columns all have stop() paths (`stopScatterOrbit` 220ms fade, `_stopPolice` 260ms fade, `_fadeCol` ~240ms) and must be force-cleared on result reveal. If the registry only supports win-clear semantics, gate them on `trigger` strings (`scatterCount >= 2`) and flag them `cancellable`/`loop:true` so they don't count against the win-clear budget. Single sweat reel ≈ 1.0s wall; whole sweat sequence (up to 4 reels) is multi-second — acceptable as anticipation, NOT as win-clear.
- (f) FS transition: spin-out 600ms + spin-in 520ms → each PASS under 1.5s individually; this is a mega/feature transition and is cancellable (hard-reset of rotation/scale/alpha/pivot at the end).

**Invariant 3 — no Math.random() in outcome path (PASS).** Grep of grid.js shows randomness only via `this.rng` (seeded engine RNG) in board *fill* (`_randDef`, `spawnGuaranteed` scatter row pick) — that's the deterministic outcome generator, not Math.random. None of the Layer-6 visual effects (sweat/orbit/police/columns/shockwave/FS) call Math.random or rng; their motion is fully deterministic (fixed durations, fixed easings, fixed positions). Cosmetic state is time-driven only. Safe.

## Gaps / needed from dev

Things the dev still needs to resolve / confirm:

1. **Anticipation lifecycle not in the known interface.** `GridEffectEntry` only has `trigger/scope/duration/intensity`. Effects (a)-(d) are looping, open-ended anticipation effects that outlive a fixed `duration` and must be cancellable on result reveal. Need either: a `loop: boolean`, a `cancellable: boolean`, and/or a separate "anticipation" phase concept. Right now `duration` is encoded as one cycle/leg — confirm whether the engine drives looping itself or reads a flag.

2. **Per-reel sequencing / stagger.** Sweat drops reels sequentially with `sweatPause=200ms` between them and `dropStagger=70ms`. The interface has no field for inter-reel ordering or stagger. Confirm whether the renderer's `reel` scope auto-staggers, or we need a `stagger`/`sequence` field.

3. **`compatibleGrids`.** I tagged `['5x5']` because the literal sizes (CELL=86, GRID 438x438, police lobes, column geometry) were authored for 5x5. The math generalizes (everything is cell/grid fractions), so it may be safe to widen to `['5x3','5x5']` — confirm whether the dev wants me to claim broader compatibility.

4. **Color/texture params have nowhere to live.** The base `RegistryEntry` + `GridEffectEntry` have no color/gradient/blend fields. Police red `255,48,48` / blue `64,118,255`, gold frame `0xffd633`, glow gradient stops, `BLEND_ADD`, etc. need to come from the theme registry (themes.ts) or an effect-params sub-object. Need to know where renderer pulls colors from.

5. **Sound coupling out of scope but referenced.** Sweat/police/orbit fire `LF.sound.*` (startSweat/siren, tension, scatterReveal, whoosh). Those belong to soundEvents.ts (Layer 11); flagged here only so the dev wires `components`/soundEvents alongside these grid effects.

6. **Easing vocabulary.** Impl uses outQuad/outBack/outCubic/inQuad/linear. Confirm the renderer's easing names map 1:1, especially `outBack` (overshoot) on the FS spin-in scale and drop tweens — the overshoot is load-bearing for feel.

7. **Cross-registry component for `_juiceWin`.** The shockwave ring (e) is one slice of the larger procedural win pop in `_juiceWin` (symbol pop/flash/glow/backdrop/wobble). Those other slices belong to symbolAnimations.ts / winPresentation.ts (Layers 4-6). Confirm whether the ring should be its own gridEffect entry (as modeled) or a `component` of a win-presentation entry.
