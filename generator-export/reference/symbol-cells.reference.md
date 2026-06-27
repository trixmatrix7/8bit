# Reference: Layer 4 — Symbol cell animations

**Target registry:** `src/registries/symbolAnimations.ts`  
**Format confidence:** proposed-confirm-fields

## Implementation reference (renderer build sheet)

All values extracted verbatim from `C:\Users\noski\Desktop\SLOT 1\src\grid.js` (class `SymbolSprite`) and `C:\Users\noski\Desktop\SLOT 1\src\config.js`. CELL = 86px, GAP = 2px. `b` = `_spBase` = the sprite's base scale.x captured after sizing in `setSymbol` (grid.js:310). Easings defined in `src\core.js:15-23`:
- `outQuad`: `1 - (1-t)*(1-t)`
- `outCubic`: `1 - (1-t)^3`
- `inQuad`: `t*t`
- `outBack`: `c1=1.70158, c3=c1+1; 1 + c3*(t-1)^3 + c1*(t-1)^2` (overshoot ~10%)
All tween durations are multiplied at runtime by `LF.speed` (turbo) in `core.js:39` — base values below are at speed 1.

### Per-kind base scale (× cell), `_baseScale()` grid.js:154-157, CONFIG.SYMBOL_SCALE config.js:170
- royal = 0.82
- mid = 1.0
- high = 1.0
- wild = 1.0
- scatter = 1.34 (hardcoded in `_baseScale`, overlaps neighbors; zIndex 5 vs 0 so scatter draws in front)

### Cell layer stack (z-order, back→front), built in `_build()` grid.js:88-148
All children centered at (CELL/2, CELL/2) = (43,43):
1. `backdrop` — dark radial spotlight, size 1.55×CELL (≈133px), alpha 0 idle. Texture `backdropTex()` radial: `rgba(6,5,10,0.92)`@0 → `0.62`@0.55 → `0`@1. Dims the bright reel behind a win so additive glow reads.
2. `glow` — warm radial flare, ADD blend, size 1.75×CELL (≈150px), alpha 0 idle. Texture `glowTex()`: `rgba(255,208,112,0.92)`@0 → `rgba(255,168,66,0.46)`@0.4 → `rgba(238,134,44,0.14)`@0.75 → `rgba(238,134,44,0)`@1.
3. `sprite` — the symbol, sized to CELL×_baseScale, `roundPixels=true`.
4. `flash` — same texture as sprite, ADD blend, tint `0xfff0cf`, alpha 0 idle. Drawn over the symbol.
5. `anim` — spritesheet overlay, hidden unless a sheet plays (`roundPixels=true`).
6. `label` — fallback PIXI.Text only if texture missing.
Shockwave `ring` is created on demand in `_juiceWin` and inserted at index 0 (behind backdrop) via `addChildAt(ring,0)`.

### Landing — `_squashLand()` grid.js:221-238 (procedural fallback; sheet path `playLanding` uses landingDur)
`sz = CELL * _baseScale()`. Three sequential `Promise.all` beats on `sprite.scale` + `sprite.position.y`:
1. Squash wide/flat: scale → (x: b*1.18, y: b*0.82), y → CELL/2 + sz*0.05, **70ms, outQuad**
2. Counter stretch tall/thin: scale → (x: b*0.92, y: b*1.10), y → CELL/2 − sz*0.015, **95ms, outQuad**
3. Settle with overshoot: scale → (x: b, y: b), y → CELL/2, **160ms, outBack**
Total 325ms. Triggered fire-and-forget from `Grid._dropColumn` after the drop tween (grid.js:664). NOT played on tumble refill. Sheet variant (`playLanding`, grid.js:210-217): `_playFrames(an.landing, CONFIG.TIMING.landingDur || 520, _baseScale())` — note config sets `landingDur: 260` but code falls back to 520 if absent; sheets currently disabled.

### Win juice — `_juiceWin()` grid.js:333-377 (procedural; sheet path winHighlight 500ms + 80ms fade)
Pop factor per kind (grid.js:337): `pop = scatter?1.32 : wild?1.29 : high?1.28 : mid?1.24 : 1.18` (royal/low = 1.18). Comment notes win intensity was reduced ~30%.
Setup: flash.texture = sprite.texture, flash.tint = `0xfff0cf`, flash.scale = b, alpha 0. Ring sprite from `ringTex()` (radial `rgba(255,236,186,0.95)`@0.55 band, ADD blend), initial size 0.85×CELL, alpha 0.66, inserted behind at index 0.
1. **Anticipation dip**: sprite.scale → (b*0.88, b*0.88), **85ms, outQuad**
2. **Pop + flare + ring + wobble** (`Promise.all`):
   - sprite.scale → (b*pop, b*pop), **210ms, outBack**
   - flash.scale → (b*pop, b*pop), **210ms, outBack**
   - backdrop.alpha → 0.57, **130ms, outQuad**
   - glow.alpha → 0.5, **150ms, outQuad**
   - flash.alpha → 0.49, **90ms, outQuad**
   - ring.scale → (1.95, 1.95), **330ms, outQuad**
   - ring.alpha → 0, **330ms, outQuad** (then ring removed/destroyed)
   - wobble (sequential): sprite.rotation 0→0.05 (**110ms outQuad**) → −0.03 (**95ms outQuad**) → 0 (**80ms outQuad**)
3. **Settle** (`Promise.all`):
   - sprite.scale → (b*1.08, b*1.08), **120ms, outQuad**
   - flash.alpha → 0, **150ms, outQuad**
   - glow.alpha → 0.29, **120ms, outQuad**
   - backdrop.alpha → 0.43, **120ms, outQuad**
Awaited critical path: 85 + max(210,330 ring) + 120 settle ≈ 535ms; with wobble (285ms) overlapped inside the pop it stays bounded by the 330ms ring. Effective ~600ms before reset.

### Win reset (ways) — `resetWin()` grid.js:392-403
`Promise.all`: sprite.scale → (b,b) **170ms outQuad**, glow.alpha → 0 **170ms outQuad**, backdrop.alpha → 0 **170ms outQuad**, flash.alpha → 0 **120ms outQuad**; then `sprite.rotation = 0`. Orchestrated by `Grid.highlightWins` (grid.js:870-881): `playWin()` on all winning cells → `await LF.delay(CONFIG.TIMING.winHold = 240ms)` → `resetWin()` on all.

### Idle glow pulse — `startGlowPulse`/`_doPulse`/`stopGlowPulse` grid.js:406-435
Loop, two legs of 340ms (`Promise.all` each):
- Up: sprite.scale → (b*1.12, b*1.12), glow.alpha → 0.85, backdrop.alpha → 0.5 — **340ms outQuad**
- Down: sprite.scale → (b,b), glow.alpha → 0.34, backdrop.alpha → 0.25 — **340ms outQuad**
Recurses while `_pulseOn`. Cycle ≈ 680ms. Stop (grid.js:427-435): scale→base, glow→0, backdrop→0, all **200ms outQuad**. Driven by scatter tension when 2+ scatters land; also nested inside `startScatterOrbit` (grid.js:459). Related config: `CONFIG.TIMING.scatterLoop = 600`, `scatterTension = 1300`, `scatterTensionShort = 350` (these gate how long the pulse/tension holds, set by engine, not by SymbolSprite itself).

### Removal burst — `fadeOut()` grid.js:474-488 (UNUSED in ways)
glow.alpha forced ≥0.35 then → 0 (230ms), backdrop → 0 (200ms). Then: sprite.scale → (b*1.32,b*1.32) **90ms outQuad**; then `Promise.all`: container alpha → 0 **165ms inQuad**, sprite.scale → (b*0.14,b*0.14) **165ms inQuad**, sprite.rotation += 0.6 **165ms inQuad**. Only called from `applyTumble` (grid.js:892), which is dead code post-ways-conversion.

### Spritesheet path (optional, currently inert) — `_playFrames` grid.js:163-206, `CONFIG.SYMBOL_ANIM = {}`
When a per-id anim def exists (`LF.symbolAnims[id]`), landing/win play baked transparent sheets (Sprite Studio, 6×5 / 30 frames / 256px / 60fps / 500ms). `_playFrames(frames, duration, sizeMul, fade)` swaps `anim` texture in even floor-buckets over progress, hides static `sprite`, optional crossfade-in (`fade` ms, outQuad). Win sheets use `CONFIG.TIMING.winHighlight = 500` with `fade = 80`; scatter uses sizeMul 1.5. The old `SYMBOL_ANIM_OLD` (rapper/biker/cuffs/whiskey/wild/scatter sheets) is disabled — sheets removed from repo (~38MB) as they no longer match prison symbols. So in production every symbol uses the procedural paths above.

## Anchor mapping (pixels → grid-relative)

Our impl is **already cell-local**: every animated child lives inside the `SymbolSprite` container and is positioned relative to that cell's origin (CELL/2, CELL/2), never in raw canvas pixels. The container itself is placed by `Grid._xy(col,row) = (col*(CELL+GAP), row*(CELL+GAP))`. So mapping to the dev's grid-relative anchor model is clean:

- **Landing** (`_squashLand`) → anchor `cell:self` (the cell the symbol just landed in). No grid-wide anchor needed; purely intra-cell scale/position. Trigger fires per-cell on reel-stop, staggered by column in our drop logic — the dev's reel/transition layer owns the stagger, Layer 4 only owns the per-cell impact.
- **Win juice** (`_juiceWin`) → anchor `cell:winning`. This is the natural mapping: the dev resolves `cell:winning` to each winning cell and plays this entry there. Sub-effects (glow flare, additive flash, shockwave ring, backdrop dim) are all cell-local overlays — they should resolve as components, not separate grid anchors. Pixel sizes convert to cell-relative multipliers: backdrop 1.55×cell, glow 1.75×cell, ring 0.85→1.95×cell, flash = symbol size×pop.
- **Win reset** (`resetWin`) → also `cell:winning` (same cells, the clear phase of the win). In the dev's winPresentation flow this is the tail of the win duration; expose it as the "settle/clear" of the win entry rather than a standalone anchor.
- **Idle glow pulse** → anchor `cell:self` applied to each scatter cell (effectively `cell:scatter`). Not tied to a win line/row. If the dev only exposes `path:line(a,b) | row:n | cell:winning` to the win layer, this idle entry belongs to gridEffects/symbolAnimations idle scope, anchored per scatter cell, NOT the win layer.
- **Removal burst** → `cell:winning` if ever revived for a cascade mode; inert today.

No `row:n` or `path:line(a,b)` anchors are used at Layer 4 — those belong to Layers 5/6 (win highlight / win-line). Layer 4 is strictly `cell:*`. The win-line connecting effect in our game is handled elsewhere (separate layer), so do not fold it into these entries.

## Invariant fit

**Invariant 1 — grid-relative anchors only (PASS).** Every effect is intrinsically cell-local: children are positioned at (CELL/2, CELL/2) inside the symbol container, sizes are expressed as multiples of CELL (1.55/1.75/0.85–1.95×). No raw-canvas coordinates leak in. Direct map to `cell:self` / `cell:winning`. The only absolute numbers are CELL=86, GAP=2, which the dev replaces with computed cell metrics.

**Invariant 2 — win animations clear within 1.5s (PASS, with one caveat to flag).**
- `symbol-win-juice`: awaited critical path ≈ 85 (dip) + 330 (longest pop-phase tween = ring) + 120 (settle) ≈ **535ms** at speed 1. The wobble (285ms total) and flash/glow tweens run inside the pop phase and do not extend it. Well under 1.5s. ✔
- `symbol-win-reset`: **170ms**. ✔
- BUT the *orchestrated* per-win-group total in `Grid.highlightWins` is `playWin (~535ms) + winHold (240ms) + resetWin (170ms) ≈ 945ms` per group. Still < 1.5s for a single group. ✔ **CAVEAT:** in `engine.js` win groups are highlighted **sequentially** (per the recent commit "Gewinn-Verbindungen nacheinander hervorheben") — N winning ways played back-to-back can exceed 1.5s total. That sequencing lives in Layers 5/6 (winPresentation/gridEffects), NOT Layer 4. Layer 4 entries individually satisfy the invariant; flag to the dev that the *win presentation* layer must cap or parallelize groups, or mark the multi-group celebration as a cancellable mega sequence.
- `symbol-idle-glow-pulse`: a loop, not a win-clear. It is `loop:true` and cancellable via `stopGlowPulse` (200ms ease-out). It is tension/anticipation, not a post-win state, so the 1.5s clear rule does not apply; it must simply be cancellable — it is. ✔

**Invariant 3 — no Math.random() in any outcome path (PASS).** SymbolSprite animations contain zero randomness; durations, scales, colors are all constants. The only RNG in grid.js is in `Grid` board-fill (`rng.weightedPick`, `rng.int`) which is the *outcome* generator using the seeded `this.rng`, not `Math.random`, and is not part of Layer 4. Cosmetic values here are deterministic. ✔

## Gaps / needed from dev

**Interface unknown — `SymbolAnimationEntry` fields are PROPOSED (confirm with dev):** I inferred `trigger`, `scope:'cell'`, `anchor`, `duration` (seconds), `loop`, `baseScalePerKind`, `easing`, `compatibleGrids`, `compatibleModels` from the RegistryEntry base + compose table. Confirm the real field names — especially whether per-kind variation (pop factor, base scale) is expressed as a map on one entry, or as separate entries/variants per symbol kind.

**Per-kind variation needs a home.** Our win pop factor varies by kind (scatter 1.32 / wild 1.29 / high 1.28 / mid 1.24 / royal 1.18) and base scale varies by kind (royal 0.82, scatter 1.34). The dev model has one entry per animation *state*, not per symbol. Need a decision: (a) a `byKind` parameter block on the single entry, or (b) a small `symbolKindProfiles` sub-registry the entries reference. Recommend (a).

**Sub-effect decomposition.** `symbol-win-juice` bundles five sub-effects (scale pop, additive flash tint `0xfff0cf`, radial glow flare, dark spotlight backdrop, expanding shockwave ring) + rotation wobble. If the dev wants these as separately-resolvable `components[]` (like WinPresentationEntry), they need ids in their own registries (e.g. `fx-glow-flare`, `fx-shockwave-ring`, `fx-additive-flash`, `fx-spotlight-backdrop`). Provide a target registry for these procedural canvas-texture FX — they are raster radial gradients today, not declarative.

**Easing vocabulary.** Confirm the dev's easing enum supports `outBack` (overshoot, c1=1.70158) and `inQuad`/`outQuad`/`outCubic`, or provide a mapping. Our squash/pop *rely* on outBack overshoot for the snappy feel — a pure ease-out will look flat.

**Turbo/speed scaling.** All our durations are multiplied by `LF.speed` at runtime. Confirm whether the registry `duration` is base (speed 1) and the renderer applies a global speed multiplier, or durations are fixed.

**Texture assets.** The procedural radial-gradient textures (glow/ring/backdrop/comet/track) are generated in-code (grid.js:10-72). If the dev wants assets, these need baking to PNG or re-expressing as renderer gradients. Exact stops are in the implementation reference.

**Spritesheet hook.** `CONFIG.SYMBOL_ANIM = {}` today (all procedural). The `_playFrames` machinery (6×5/30f/256px/500ms sheets) exists but is disabled. Confirm whether the dev wants the sheet path represented as a separate `implemented:false` variant per symbol, or omitted until matching prison-symbol sheets exist.

**Win-line / sequencing ownership.** Flag explicitly: the "highlight groups one after another" behavior and any win-line drawing are NOT in these Layer-4 entries — they live in winPresentation/gridEffects. The dev must own the 1.5s cap across multiple sequential win groups (see invariantFit caveat).
