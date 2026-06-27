# Reference: Grid · Theme · Canvas chrome · Spin mechanic

Build-sheet for `theme.entries.ts`, `canvasLayers.entries.ts`, `spinMechanic.preset.ts`.
All px are **design-space** (1200×675 logical canvas; the renderer scales to device px).
Source: `src/config.js`, `src/ui.js _buildFrame`, `src/grid.js`, `src/math.js`, `src/engine.js`.

## Grid metrics (the single source)

```
designW=1200 designH=675   cols=5 rows=5   cell=86 gap=2
gridW = cols*cell + (cols-1)*gap = 438
gridH = rows*cell + (rows-1)*gap = 438
gridX = round((designW - gridW)/2) = 381   (horizontally centered)
gridY = 90                                   (room for the control bar below)
cell(c,r) top-left = (gridX + c*(cell+gap), gridY + r*(cell+gap))
cell center        = + (cell/2, cell/2)
```
Everything downstream (anims, win lines, effects) is **cell-relative** — these absolutes
exist only so the renderer can compute cell metrics. Swap cols/rows to retarget (5×3 etc.).

## Palette (hex)
`frame 0x6b3f1d · frameDark 0x4a2a12 · panel 0xd7dce1 · cellLine 0xb4bbc3`

## Reel frame (procedural placeholder) — exact draw
Three stacked rounded-rects, inset from the grid bounds (gridX,gridY,gridW,gridH):
```
outer  : fill 0x4a2a12  rect(gx-28, gy-28, gw+56, gh+56) radius 22
mid    : fill 0x6b3f1d  rect(gx-22, gy-22, gw+44, gh+44) radius 18
panel  : fill 0xd7dce1  rect(gx-8,  gy-8,  gw+16, gh+16) radius 12   (= reel-backdrop)
```
Plus a soft radial shadow scrim sized (gw+240)×(gh+220), alpha ~0.42, centered on the grid,
so the board sits in the scene. **Art-frame swap (Stage 3):** PNG whose transparent window
= gridW×gridH (438×438); ~28px bleed/side now, up to ~50px ("1cm") fine; bottom only ~15px
before the control bar (a thick bottom border tucks behind it).

## Reel backdrop — cell grid lines
Light panel 0xd7dce1; separator lines 0xb4bbc3, width 2, alpha 0.8:
```
verticals  : for c in 0..cols  x = gridX + c*(cell+gap) - gap/2 ; line (x, gy-4)->(x, gy+gh+4)
horizontals: for r in 0..rows  y = gridY + r*(cell+gap) - gap/2 ; line (gx-4, y)->(gx+gw+4, y)
```

## Symbol set (placeholders)
9 symbols; real art = `assets/symbols/<tex>.png`, placeholders = fill `placeholderColor` + `label`.
`baseScale` = CONFIG.SYMBOL_SCALE by kind (royal 0.82, mid/high/wild 1.0) + scatter 1.34 (overlaps cell;
scatter draws in front, zIndex 5 vs 0). See `theme.entries.ts` for the table.

## Spin mechanic

### Reel/fill model — **independent weighted cells (NOT strips)**
`fillReels(rng)` fills every cell with an independent weighted pick from the symbol weight table
(same weights every reel & row). Scatter handling: count scatters as placed; once `scatterCapPerBoard`
(5) reached, re-pick from the no-scatter table → at most one scatter per reel in practice.
**The ways math assumes exactly this model.** Strip reels would change the RTP/profile.
RNG: an injected `rng() → [0,1)` (provably-fair); **no `Math.random` in the outcome path**.

### Drop choreography
```
per column c (left->right): start delay = c * 70ms (dropStagger)
fall duration = 430ms (dropDuration), ease outBack (overshoot/settle)
intra-column per-row stagger: 30ms normal / 70ms during sweat
drop sound timed to ~80% of fall; landing squash on impact (see symbolAnimations)
```

### Anticipation ("sweat")
Detect the first column index from which **≥2 scatters have already landed** (cumulative left→right).
From there, the remaining reels:
- fall slower: durationMs × 1.7 (sweatSlow), with 200ms (sweatPause) between reels;
- the reels that could still complete a scatter line are **marked** (gold frame 0xffd633 + dark dim
  strip + warm glow); a rotating orbit light sits on each landed scatter; red/blue police lights wash
  the grid; the sweat siren loops — all force-cleared on reveal.
- tension hold by scatter count: 1300ms for a 3+ trigger, 350ms for 2-only.

### Lifecycle (engine order — the generator calls these)
`spawnAll → animateDrop(+sweat) → scatterTension → evaluate(ways) → present(sequential reveal)
→ [scatters≥3: scatterWinBurst → FS transition → FS intro → runFreeSpins] → settle(cap maxWinX, credit, celebrate)`

### Free spins pacing
720ms between FS spins (betweenSpinsFS); the win multiplier grows every FS spin (math in `waysPayModel.freeSpins`).
