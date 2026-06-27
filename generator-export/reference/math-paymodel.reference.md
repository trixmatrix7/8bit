# Reference: Pay-model — Ways math (5x5, 3125 ways, FS multiplier, RTP)

**Target registry:** `NO TARGET REGISTRY EXISTS. The dev spec ships only a `compatibleModels: ["ways"]` tag and provides NO math/pay-model registry interface. This is the KEY OPEN QUESTION for the dev — see gapsMd. Proposed new file: src/registries/payModels.ts (interface PayModelEntry below).`  
**Format confidence:** proposed-confirm-fields

## Implementation reference (renderer build sheet)

## Ways pay-model — exact extracted spec (from `src/config.js`, `src/math.js`)

### Grid geometry (config.js:12-27) — cosmetic, NOT part of the math, but provided for the renderer
- `DESIGN_W=1200`, `DESIGN_H=675` (16:9 render space).
- `COLS=5`, `ROWS=5`. `CELL=86`, `GAP=2`.
- `GRID_W = 5*86 + 4*2 = 438`; `GRID_H = 438`.
- `GRID_X = round((1200-438)/2)` (centered); `GRID_Y = 90`.
- `SYMBOL_SCALE = { royal:0.82, mid:1.0, high:1.0, wild:1.0 }` (scatter handled at 1.34 elsewhere). Pure cosmetics — the pay-model does NOT depend on geometry.

### Ways constant
- 5x5 full strip => `ways = 5^5 = 3125`. The number 3125 is the THEORETICAL max ways (5 symbols per reel x 5 reels). In evaluation, actual ways for a line = product of per-reel match counts (each 1..5). The config does not store 3125 literally; it is implied by COLS/ROWS and computed per-line.
- `MIN_WAYS_REELS = 3` (config.js:163) — a symbol pays only on >= 3 consecutive reels from the left.

### The 9 symbols (config.js:81-96) — id | kind | weight | pays(perReelCount -> perWay)
| id | kind | weight | 3 | 4 | 5 |
|----|------|-------:|---:|---:|----:|
| K | royal | 26 | — | 1 | 4 |
| Q | royal | 24 | — | 1.2 | 5 |
| J | royal | 22 | — | 1.5 | 6 |
| CUFFS (Hammer) | mid | 16 | 0.8 | 4 | 26 |
| WHISKEY (Messer) | mid | 13 | 1 | 5 | 35 |
| BOSS1 (Waerter) | high | 10 | 2 | 14 | 140 |
| BOSS2 (Haeftling) | high | 8 | 3 | 25 | 250 |
| W (Wild) | wild | 5 | null (no own pay; substitutes all pay symbols) |
| SC (Scatter) | scatter | 2.0 | null (triggers FS, never pays a line) |

Total weight (with scatter) = 26+24+22+16+13+10+8+5+2 = **126**. Without scatter (tumble/refill pick `pickNoSc`) = **124**. Royals (K/Q/J) have NO 3-reel pay (start at 4). Mids/highs pay from 3 reels.

### waysPay (math.js:54-59) — per-WAY pay for a symbol on N reels
```
waysPay(def, reels) = max over thresholds th<=reels of def.pays[th]   x PAY_SCALE
```
- Picks the HIGHEST threshold not exceeding `reels` (so 5-reel uses the `5:` value, 3-or-4 use `3:`/`4:`).
- `PAY_SCALE = 0.003134` (config.js:174) is applied INSIDE waysPay — every payout is scaled by it. This is the single RTP calibration knob.

### waysEval (math.js:66-97) — the core evaluation
```
reels[c] = array of symbol ids in reel c (length ROWS).
Per reel c, build: wildR[c] = count of wilds; cntR[c][id] = count of each pay symbol.
                   scatters are ignored for pays.
For each pay symbol sym (skip wild/scatter/no-pays):
    ways = 1; nr = 0
    for reel c = 0..cols-1:
        cnt = cntR[c][sym.id] + wildR[c]     // wild substitutes
        if cnt == 0: break                   // consecutive from the LEFT only
        ways *= cnt; nr++
    if nr >= MIN_WAYS_REELS(3):
        pay = waysPay(sym, nr)               // already x PAY_SCALE
        if pay > 0: x = pay * ways; totalX += x; lines.push({id, reels:nr, ways, x})
return { totalX, lines }
```
- **Each symbol pays independently and is SUMMED** into `totalX`.
- `ways` = product of per-reel hit counts (wilds counted in EVERY reel for EVERY symbol).
- Win in xBet = `totalX`. Cash = `totalX x bet` (bet applied by engine).
- Full pay formula per line: `pay = bestThresholdPay x PAY_SCALE x ways x bet`.

### Board fill (math.js:100-113, fillReels / newBoardReels)
- Each cell drawn via `M.pick(rng)` (weighted over all 9 symbols, weight total 126).
- Scatter cap enforced: if a scatter would exceed `MAX_SCATTERS=5`, re-pick via `M.pickNoSc(rng)` (scatter excluded). => at most 5 scatters per board, effectively <=1 per reel for the sweat.
- Refill/tumble picks use `pickNoSc` (scatters only on the initial drop; prevents scatter accumulation / infinite retrigger).

### Scatter / Free Spins (config.js:105-115, math.js:120-150)
- `triggerAward(scatters)`: highest matching `FREESPINS.trigger` threshold: **3 -> 10 FS, 4 -> 12 FS, 5 -> 15 FS** (>=3 required to trigger).
- `retriggerSpins(scatters)` during FS: **2 SC -> +5, 3+ SC -> +10** (`retriggerByScatters`).
- Progressive multiplier (`multiplier`): **start=2, +3 EVERY FS spin (perSpin), cap max=5000**. Feature-wide (Hacksaw style) — persists the whole feature; applied to each spin's win: `fsWin += spinWin x m`, then `m = min(5000, m + 3)`.
- `maxSpins=400` safety cap. `scatterInFreeSpins=true` (each FS spin is a fresh drop, scatters retrigger).
- `runFreeSpins(rng, award)` loops: fill -> evaluate -> add `win x m` -> grow m -> add retrigger spins.

### Full spin (math.js:153-160, playSpinX)
```
reels = fillReels(rng)
total = waysEval(reels).totalX
sc = countScattersReels(reels)              // capped at 5
if sc >= 3: total += runFreeSpins(rng, triggerAward(sc))
return min(total, MAX_WIN_X=10000)          // hard cap incl. feature
```

### Buy feature (config.js:117-130, math.js:163-167, playBuyX)
- `buy.feature`: **tier 3 -> cost 104x base bet (awards as 3 scatters = 10 FS)**; **tier 4 -> cost 144x (awards as 4 scatters = 12 FS)**. Both calibrated to buy-RTP ~96%.
- Boost toggle (`buy.boost`): bet x3/spin, scatter weight x3 (3x freespin-chance). Off by default. (Runtime/cosmetic toggle, not in base outcome.)
- `playBuyX(rng, scatters)` = `min(runFreeSpins(rng, trigger[scatters]), MAX_WIN_X)`.

### Bets / balance (config.js:133-137)
- `BET_LEVELS = [0.10,0.20,0.30,0.40,0.50,0.80,1,1.5,2,2.5,4,5,8,10,20,40,60,80,100]`, `DEFAULT_BET_INDEX=1` (0.20). `START_BALANCE=1000` (demo only).

### Calibrated profile (config.js:172-174 comments)
- Calibrated by `simfast.js` over ~50M spins/scale. **RTP 96.0%**, **hit ~80%**, **FS ~1-in-141**, base ~22.5% RTP / FS ~73.5% RTP, max-win 10000x reachable.

### RNG / provably-fair (math.js:11-13,27-49; core.js:77-108; onchain.js:7-124; main.js:28-32)
- The math layer pulls randomness ONLY through an injected `rng()` returning `[0,1)` (`M.pick(rng)`, `M.pickNoSc(rng)`, `fillReels(rng)`). Same file drives game (engine.js) and simulator (sim.js) => measured RTP holds 1:1.
- Default `LF.rng = new RNG()` whose `.random()` wraps `Math.random()` (core.js:88-89), injected into Grid + Engine in main.js.
- Onchain mode (onchain.js) swaps `LF.rng` for `makeRNG(serverSeed, clientSeed, nonce)` — a deterministic **keccak commit/reveal** stream (`deriveSeed` + `rngStream`, mirroring `src/provableRng.ts`). Same board is reproducible => provably fair.

## Anchor mapping (pixels → grid-relative)

## Anchor mapping — N/A for this layer (with one caveat)

This is the **pay-model / math layer**, not a visual layer. It produces NO rendered effect, so it has no grid-relative anchors of its own. It is the *source of truth that downstream visual layers anchor against*.

What the math emits and which anchors consume it:
- `waysEval().lines[]` -> each line has `{ id, reels:nr, ways, x }`. In `M.evaluate` (math.js:171-193) each line also gets `ln.cells = [[c,r],...]` (the symbol+wild cells on the first `nr` reels) and a deduped `winCells` set.
  - These per-line cell lists map directly to the win-layer anchor **`cell:winning`** (the union `winCells`) and to per-line **`path:line(a,b)`** / **`reel`** sweeps (line is reels 0..nr-1, full-height — a left-to-right reel band, not a single payline).
  - Because ways wins span ALL matching rows on consecutive reels, the natural anchors are `cell:winning` (per-symbol highlight) and `reel` band (reels 0..nr-1), NOT `row:n` (ways have no single winning row).
- `scatters` count -> drives FS-trigger grid effects (anchor: `grid:center` for the trigger banner; `cell:winning` on the scatter cells for the sweat glow). Note `cell:winning` for scatters means scatter cells, which the win layer must distinguish from pay cells.
- `totalX` / cash win and `multiplier m` -> feed the counter/banner text layer (anchor `grid:center`).

No raw-pixel coordinates leak out of the math: cell references are always `[col,row]` indices, which map cleanly to grid-relative anchors. The only pixel data (CELL/GAP/GRID_X/GRID_Y) lives in config geometry and is consumed by the renderer, not by the pay-model.

## Invariant fit

## Fit vs the 3 hard invariants

### 1. Grid-relative anchors only (no raw pixels) — **PASS (for the math)**
The pay-model speaks purely in `[col,row]` indices, per-reel counts, and symbol ids. No pixel coordinates appear in any outcome value. Geometry constants (CELL=86, GAP=2, GRID_X, GRID_Y) live only in `config.js` for the renderer and are not referenced by `math.js`. Downstream anchors (`cell:winning`, `reel`, `grid:center`) consume the math output cleanly.

### 2. Win animations clear within 1.5s — **N/A to math, but FLAG: the FEATURE far exceeds 1.5s**
The pay-model itself has no animation duration. However it drives features whose *natural* presentation blows past 1.5s and must be handled by the renderer's "mega celebrations may run longer but must be cancellable" carve-out:
- FS trigger tension (`TIMING.scatterTension=1300ms`) is already near the limit; a single base win highlight (`winHighlight=500` + `winHold=240` + `stepPause=150` per sequential line) can exceed 1.5s when many lines highlight **sequentially** (recent commit "Gewinn-Verbindungen nacheinander hervorheben"). With several pay symbols summed, total base-win presentation can run >1.5s.
- Free-spins features (up to `maxSpins=400`, progressive multiplier to 5000, per-spin pause `betweenSpinsFS=720ms`) run for many seconds/minutes by design.
- **Proposal to fit:** classify base single-line wins as the 1.5s-bounded path; classify multi-line sequential highlight, FS-trigger, and the FS feature itself as **cancellable "mega" presentations** (skippable on next spin / turbo). The win-clear invariant should apply per-line-highlight (each <=~0.9s: 500+240+150), not to the summed sequence; the summed sequence must be interruptible.

### 3. NO Math.random() in any outcome path — **PASS**
Verified across `src/`:
- `math.js` (the canonical outcome path used by both engine and simulator) draws ONLY through injected `rng()` — `M.pick(rng)`, `M.pickNoSc(rng)`, `fillReels(rng)`, `runFreeSpins(rng,...)`, `playSpinX(rng)`. No `Math.random` anywhere in `math.js`.
- The injected default (`core.js` RNG.random -> Math.random) is the *substitutable* source; onchain.js replaces it with a keccak commit/reveal stream (provably fair). The architecture is explicitly "engine pulls only through this object -> one swap suffices" (core.js:81).
- `Math.random` occurrences are all NON-outcome / cosmetic: `sound.js:174` (white-noise buffer), `ui.js:652` (clientSeed hex generation — provably-fair input the player supplies, not the result), and onchain.js comments. None touch board fill, ways eval, FS, or payout.
- **One note for the dev:** `grid.js` uses the richer `rng` *object* (`weightedPick`, `int`) for the *visual* board, while `math.js` uses a bare `rng()` *function*. The portable pay-model must standardize on the bare `() => number` form (the canonical math path). Confirm the visual grid is reconciled to the same seed stream so display == outcome.

## Gaps / needed from dev

## Gaps / open questions for the dev

### KEY OPEN QUESTION (flagged prominently): there is NO pay-model registry interface
The dev spec defines exact interfaces only for `winPresentation.ts` and `gridEffects.ts`, and otherwise exposes the pay-model solely through a `compatibleModels: ["ways"]` tag. **There is no typed home for the math.** The `PayModelEntry` interface in `entriesTs` is therefore a PROPOSAL — the dev must decide:
1. Does a `src/registries/payModels.ts` (or `mathModels.ts`) registry exist / should it be created? What are its real base fields beyond `RegistryEntry`?
2. Is the pay-model a *registry entry* at all, or a separate config object the registries merely `compatibleModels`-tag against? (The 3 hard invariants are about visual layers; a math preset is conceptually orthogonal.)
3. How is `ways=3125` represented — derived from grid dims, or stored? My preset stores both `grid` and a derived `ways`.

### Unknown interface fields (proposed, confirm)
- `SymbolPay` keyed by reel-count, `WaysSymbol`, `FreeSpinsModel`, `BuyOption`, `boost`, `profile`, `rng` contract block — all invented to capture the real values. Confirm naming/shape.
- Whether `payScale`, `maxWinX`, `maxScattersPerBoard`, `minWaysReels` belong on the pay-model entry or a separate tuning/RTP object.

### Things the dev still needs to supply / decide
- **RNG signature standardization:** math.js uses `rng(): number [0,1)`; grid.js uses an `rng` object (`.int`, `.weightedPick`). The portable preset assumes the bare function. Dev must confirm the provably-fair stream (`provableRng.ts` keccak commit/reveal) is the single source for BOTH outcome and display.
- **Win-clear invariant reconciliation** (see invariantFitMd #2): dev must mark FS feature + sequential multi-line highlight as cancellable "mega" presentations; the 1.5s rule cannot apply to the summed sequence.
- **Anchor type for ways wins:** ways span all matching rows on consecutive reels. The available win anchors (`path:line(a,b)`, `row:n`, `cell:winning`) lack a clean "reel-band(0..nr)" concept. Dev should confirm `cell:winning` (per-symbol) is the intended highlight, or add a `reels:0..n` band anchor.
- **Scatter cells vs pay cells:** `cell:winning` currently would conflate scatter-glow cells and pay cells. Dev needs a way to distinguish (separate anchor or a `cellKind` discriminator).
- **Boost mode** (bet x3, scatter weight x3) changes the weighted strip at runtime — confirm whether presets need a boosted variant or a runtime modifier hook.
- **Profile values** (RTP 96%, hit 80%, FS 1-in-141, splits) are simulator-measured comments, not asserted by code. Dev should treat them as metadata, re-verifiable via `simfast.js`, not guarantees baked into the preset.
