# Reference: Layer 5/6 — Win presentation & win-line

**Target registry:** `src/registries/winPresentation.ts (primary) + src/registries/gridEffects.ts (the per-connection glow/backdrop/ring sub-effect)`  
**Format confidence:** exact-interface

## Implementation reference (renderer build sheet)

## Renderer build sheet — EXACT extracted params

### Orchestration — sequential reveal (src/engine.js `_resolveBoard`, lines 193–216)
- `res = LF.Math.evaluate(grid.toIdGrid())` then `lines = res.lines.filter(ln => ln.cells && ln.cells.length)`.
- Loop over `lines` in array order. **Order is value-ASCENDING** — proven below (see Ordering).
- Per step (engine.js:200–207):
  1. `step++`
  2. `this._runningX += ln.x;`  (accumulate this connection's win in x)
  3. `LF.sound.connect(step)` — rising pitch keyed to `step` (1-based).
  4. `this.ui.setWin(this._runningX * this.stake)` — counter ticks up per connection.
  5. `await this.grid.highlightWins(ln.cells)` — the per-connection presentation (blocks).
  6. `if (step < lines.length) await LF.delay(C.TIMING.stepPause)` — **stepPause = 150ms**, only BETWEEN steps (not after the last).
- Fallback branch (engine.js:208–214, "should not occur"): if no lines but `res.totalX>0`, single `connect(1)` + `highlightWins(res.winCells)` for all cells at once.

### Per-connection presentation (src/grid.js `highlightWins`, lines 870–881)
```
for each cell in cells -> sp.playWin()   // collected, then:
await Promise.all(plays)                  // all cells of THIS group pop in parallel
await LF.delay(C.TIMING.winHold || 220)   // actual config winHold = 240ms
await Promise.all(sprites.map(sp => sp.resetWin()))
```
- `winHold` config value = **240ms** (config.js:144). (The `|| 220` is a dead fallback.)

### Per-cell win pop — spritesheet path (src/grid.js `playWin`, lines 321–329)
- If symbol has a win sheet: `_playFrames(an.win, C.TIMING.winHighlight, scale, 80)`.
- `winHighlight = 500ms` (config.js:143) = 30 frames over 500ms (1 frame / 60Hz tick).
- crossfade-in = **80ms** (outQuad), scale = scatter 1.5 else per-kind base scale.

### Per-cell win pop — procedural `_juiceWin` (src/grid.js, lines 333–377) — the real default
- pop strength by kind: scatter **1.32**, wild **1.29**, high **1.28**, mid **1.24**, royal **1.18** (line 337).
- (1) Anticipation dip: scale -> 0.88x, **85ms**, ease outQuad.
- (2) Pop + flare + ring + wobble (all Promise.all):
  - sprite scale -> pop, **210ms**, **outBack**.
  - flash scale -> pop, 210ms outBack; flash tint **#fff0cf (0xfff0cf)**, additive (BLEND_MODES.ADD).
  - backdrop alpha -> **0.57**, 130ms outQuad; backdrop color **#06050a (rgba 6,5,10)**, radial.
  - glow alpha -> **0.5**, 150ms outQuad; glow gradient warm amber `rgba(255,208,112,0.92)->(255,168,66,0.46)->(238,134,44,0.14)->0`.
  - flash alpha -> **0.49**, 90ms outQuad.
  - shockwave ring: scale 0.85x->**1.95x** + alpha 0.66->0, **330ms** outQuad; ring color `rgba(255,236,186,…)` additive, drawn at child index 0.
  - wobble: rotation +0.05 (110ms) -> -0.03 (95ms) -> 0 (80ms), all outQuad (~285ms total).
- (3) Settle: scale -> **1.08x** (120ms outQuad); flash -> 0 (150ms); glow -> 0.29 (120ms); backdrop -> 0.43 (120ms).
- Total `_juiceWin` ≈ 85 + 210 + 120 = **~415ms** active (rings/wobble overlap).

### resetWin (src/grid.js, lines 392–403) — WAYS: symbol STAYS, juice eases off
- scale -> base (b), **170ms** outQuad.
- glow alpha -> 0, 170ms outQuad.
- backdrop alpha -> 0, 170ms outQuad.
- flash alpha -> 0, 120ms outQuad.
- then `sprite.rotation = 0`.

### Sound per step (engine.js:203) — `LF.sound.connect(step)`; rising pitch by step index.

### Win counter (engine.js:204) — `ui.setWin(_runningX * stake)` ticks per connection. Math.min cap MAX_WIN_X=10000 applied later at `_settleWin` (engine.js:181). Win celebration (separate, Layer 7) only at totalX >= 15.

### Z-order inside one cell (SymbolSprite._build, grid.js:88–142, back->front):
backdrop (dark spotlight) -> glow (additive amber) -> sprite (symbol) -> flash (additive, symbol-tex) -> anim (sheet overlay) -> label. Ring is inserted at index 0 during the pop. Scatter sprites z=5 above others.

## Anchor mapping (pixels → grid-relative)

## Raw-pixel/procedural -> grid-relative anchor mapping

Our renderer addresses cells by integer `[col,row]` (grid.cells[c][r]) and animates raw pixel scale/alpha/rotation on each sprite. Map to the dev's grid-relative anchors as follows.

| Our concept | Dev anchor | Notes |
|---|---|---|
| `ln.cells` = `[[c,r],…]` for ONE symbol-group | **cell:winning** | Each connection resolves to the set of winning cells for that symbol (wilds included). The sequential chain sets `cell:winning` to a DIFFERENT subset per step. |
| The group spread across reels 0..ln.reels-1 | **cell:winning** per reel column | Our group always spans contiguous reels from reel 0 (ways rule). If the dev wants per-reel emphasis, decompose into one `cell:winning` set per reel; we emit them together (Promise.all) so a single `cell:winning` set is faithful. |
| Multi-connection sequential reveal | ordered series of `cell:winning` states | path:line(a,b) is NOT used — ways wins are reel-spread groups, not point-to-point lines. Use `cell:winning` re-targeted each step; `path:line(a,b)` and `row:n` are not natural fits here. |
| Per-cell pixel pop/glow/ring/flash/backdrop/wobble | the GridEffectEntry `connection-cell-pop` rendered AT `cell:winning` | All raw offsets (scale 1.32x, ring 1.95x, glow alpha 0.5, backdrop #06050a, flash #fff0cf) are cosmetic and grid-relative once the anchor centers them on each cell. |
| `_runningX` counter + `connect(step)` sound | not spatial | belong to textAnimations / soundEvents, keyed to step index (1..N). |

Available win-layer anchors: `path:line(a,b)`, `row:n`, `cell:winning`. We use ONLY `cell:winning`. No raw pixels cross the boundary — the dip/pop/glow geometry is intrinsic to a cell and reproduces under any grid size.

## Invariant fit

## Fit vs the 3 hard invariants

### 1) Grid-relative anchors only — PASS
Everything resolves to `cell:winning` (per-connection cell sets). No raw pixels escape; the pixel scale/alpha/rotation values are intrinsic per-cell cosmetics, valid at any cell anchor. We do NOT use `path:line` or `row:n`.

### 2) Win animations clear within 1.5s — PASS PER CONNECTION, but the FULL multi-connection reveal EXCEEDS 1.5s. **IMPORTANT TENSION — called out explicitly:**
- A SINGLE connection costs: playWin(`winHighlight` 500ms parallel, or procedural ~415ms) + `winHold` 240ms + `resetWin` 170ms = **~910ms <= 1.5s** (PASS).
- But `_resolveBoard` chains N connections with `stepPause` 150ms between them. With B distinct paying symbols the wall-clock is roughly:
  `N*910ms + (N-1)*150ms`. For N=2 => ~1.97s; N=4 => ~4.1s; up to N=7 (all paying symbols) => ~7.3s. This BLOWS the 1.5s clear invariant for the aggregate.
- **How to model it for the dev:** treat the sequential reveal as a CANCELLABLE CHAIN of independent <=1.5s `any-win-glow` presentations, NOT a single >1.5s animation. Each chain element individually satisfies the invariant; the chain as a whole is a "mega"/extended celebration that "may run longer but must be cancellable." Concretely:
  - Model `sequential-ways-reveal` as a WinPresentationEntry whose `duration` (0.91s) describes ONE element; it owns a step list and a `stepPause` (0.15s).
  - Mark it cancellable: a new spin / skip must abort the chain, snap all `cell:winning` back to idle (call resetWin immediately on the in-flight group), and clear pending steps — exactly like our `_dead`/`killOf` guards do per sprite.
  - Optional fast-path (matches our turbo intent): when skipped, collapse remaining steps into a single parallel `any-win-glow` over the union of remaining cells so the board still clears < 1.5s.

### 3) No Math.random() in any outcome path — PASS
The reveal order and which cells light are deterministic: `evaluate()` derives `lines`/`cells` purely from the board ids, iterating `C.SYMBOLS` in fixed order. `connect(step)` pitch is keyed to the integer step. The only randomness in the codebase is board fill (rng.weightedPick) and cosmetic sweat — none in this presentation layer. (Note: cosmetic ring/glow values are constants, not random.)

## Gaps / needed from dev

## Gaps / what the dev still needs to confirm or supply

1. **Ordering source (CONFIRMED, no gap but document it):** Sequential order = the order of `C.SYMBOLS` (config.js:81–95), which is authored value-ASCENDING (K,Q,J -> CUFFS,WHISKEY -> BOSS1,BOSS2). `waysEval` (math.js:83) iterates `C.SYMBOLS` and pushes to `lines` in that order; `_resolveBoard` consumes `lines` in order. So "order = symbol value ascending" is an emergent property of SYMBOLS array order, NOT an explicit sort. If the dev re-orders the symbol table, the reveal order changes. Recommend the dev encode an explicit `sortBy: 'symbolValue asc'` in the registry rather than relying on table order.

2. **Per-step contribution for the counter:** each step adds `ln.x = pay * ways` (math.js:93). The dev's `win-counter-tick` component needs access to per-connection x, not just the total. Confirm textAnimations.ts can receive a per-step amount.

3. **Sound registry fields unknown (proposed):** `win-connect-sound` -> soundEvents.ts. We only know `LF.sound.connect(step)` = rising pitch indexed by step. Propose fields `{ trigger, cuePerStep:true, pitchCurve:'rising', stepKeyed:true }` — MARK PROPOSED (confirm fields).

4. **Text/counter registry fields unknown (proposed):** `win-counter-tick` -> textAnimations.ts. Propose `{ trigger, mode:'increment', perStep:true }` — MARK PROPOSED (confirm fields).

5. **Spritesheet vs procedural:** `playWin` prefers a per-symbol win SHEET (`an.win`, winHighlight 500ms, 80ms fade) and falls back to procedural `_juiceWin`. The dev must decide whether `connection-cell-pop` is asset-driven (sheet) or fully procedural; we supplied exact params for both. The two paths have different durations (sheet 500ms vs procedural ~415ms active) — pick one for `duration`.

6. **Cancellation contract:** the dev needs a defined cancel/skip API for the chain (see invariantFitMd #2). Our impl relies on per-sprite `_dead` flags + `LF.tween.killOf`. There is no single "abort reveal" entry point today; the dev must add one (registry-level cancellable flag).

7. **`winHold` literal mismatch (minor):** `highlightWins` reads `C.TIMING.winHold || 220` but config defines `winHold: 240`, so the real value is **240ms** (the 220 fallback is dead). Use 240ms.

8. **compatibleGrids/Models:** game is hard-coded 5x5 / ways (config COLS/ROWS, MIN_WAYS_REELS:3). `sequential-ways-reveal` is ways-specific; `any-win-glow` is grid/model-agnostic. Confirm the dev wants ['5x5'] only or a generalized cell:winning that works on ['5x3','5x5'].
