# Reference: Layer 7/9/10 — Win screens, transitions, banner/counter text

**Target registry:** `src/registries/winScreenTiers.ts, src/registries/transitionAnimations.ts, src/registries/textAnimations.ts (+ one gridEffects.ts entry for the FS-intro radial scrim)`  
**Format confidence:** proposed-confirm-fields

## Implementation reference (renderer build sheet)

## Win Celebration — `ui.js:987 showWinCelebration(totalWin, winX)`
Gating: `engine.js:187` — `if (totalX >= 15) await showWinCelebration(win, totalX)`. Below 15× nothing shows (`else return` at `ui.js:992`).

Tier thresholds & styling (`ui.js:988-991`):
- `winX >= 120` -> **"EPIC WIN"**, level 4, color `0xff5da2`
- `winX >= 75`  -> **"SENSATIONAL"**, level 3, color `0xffd54f`
- `winX >= 15`  -> **"SUPERB"**, level 2, color `0x9ccc4a`

Pill (`ui.js:996-999`): shadow `roundRect(-188,-25,376,96,r48)` fill `0x000000@0.25`; white outline `lineStyle(4,0xffffff,0.9)`; body `roundRect(-182,-28,364,88,r44)` fill `0xe5208c`. Amount text fill white, stroke `0x14391a` thickness 6, offset y=+28 (`ui.js:980-982`).

Intro (`ui.js:1002-1009`): layer.alpha 0->1, scale 0.7->1.
- `tween.to(winLayer,{alpha:1},200,outQuad)`
- `tween.to(winLayer.scale,{x:1,y:1},280,outBack)` (run in parallel)
- `LF.sound.win(level)` at start (`ui.js:1005`).

Count-up (`ui.js:1011-1017`): `dur = 1100 + level*350`, `steps = 48`, per-step `p = outQuad(i/steps)`, text = `money(totalWin*p)`, `delay(dur/steps)`.
- level2=1800ms, level3=2150ms, level4=2500ms.

Hold + outro (`ui.js:1018-1020`): `delay(750)` then `tween.to(winLayer,{alpha:0},280,inQuad)`.

Total on-screen ≈ intro(280) + countUp + 750 + 280: SUPERB ≈ 3110ms, SENSATIONAL ≈ 3460ms, EPIC ≈ 3810ms (all × LF.speed; turbo 0.55/0.3).

## Free Spins Intro — `ui.js:1386 showFreeSpinsIntro(award)`
Called `engine.js:111,156`. Full-canvas overlay, blocking Promise resolved on START.
- Dim: `0x000000@0.80` full DESIGN_W×DESIGN_H (`ui.js:1392-1393`).
- Radial scrim `_radialScrim(720,440,0.5)` at center y-16 (`ui.js:1396`).
- Title "FREE SPINS": Arial Black, size 54, weight 900, fill `0xffd54f`, stroke `0x2a0f1a` thickness 8, at (cx, cy-92) (`ui.js:1398-1401`).
- Subtitle `award + " FREISPIELE"`: size 30, weight 900, fill `0xffffff`, at (cx, cy-32) (`ui.js:1403-1406`).
- START button: w248 h68 at (cx-124, cy+28); shadow `roundRect(-3,5,bw+6,bh,r16)@0x000000@0.25`; body `0x2e9e4a roundRect(0,0,bw,bh,r16)`; label "START" size 26 weight 900 fill white letterSpacing 3; hover alpha 0.9 (`ui.js:1408-1423`).
- On tap: `sound.unlock(); sound.win(2)`; resolve (`ui.js:1410-1411`).
- Award counts (`config.js:106`): 3 scatter=10 FS, 4=12, 5=15.

## Free Spins End — `ui.js:1355 showFreeSpinsEnd(total)`
Called `engine.js:270`. Blocking Promise, resolves on tap OR `delay(3500)` auto-close (`ui.js:1381`).
- Dim: `0x000000@0.65`, cursor pointer (`ui.js:1361-1363`).
- Title "FREE SPINS VORBEI": Arial Black size 30 weight 900 fill `0xffe27a` at (cx, cy-40) (`ui.js:1366-1369`).
- Body "GESAMTGEWINN\n<money(total)>": size 34 weight 900 fill white, lineHeight 40, stroke `0x402a00` thickness 5, at (cx, cy+36) (`ui.js:1372-1376`).

## FS Multiplier — badge + presentation
- Badge set: `ui.js:1049 setFSMultiplier(m) { multBoxText.text = "x"+m }` — instant. Engine calls it at `engine.js:231,237,254` every spin.
- Growth model (`config.js:113`, `engine.js:253`): `multiplier:{start:2, perSpin:3, max:5000}`; `m = min(max, m + perSpin)` AFTER each spin — grows EVERY free spin regardless of win. `showFreeSpins` resets badge text to "x1" (`ui.js:1054`) but engine immediately sets start=2.
- `flashMultiplier(value)` (`ui.js:1063-1092`): big pop at center (alpha 130 outQuad / scale 0.4->1.18 180 outBack), `delay(150)`, fly to `_multBoxPos` (pos+scale->0.32+alpha 240 inQuad), then `setFSMultiplier` + box bump 1.3->1 170 outBack. **NOT called by engine** (verified: only def site). Keep as alt, implemented:false.
- `multiplyWin(base, mult, final)` (`ui.js:1095-1131`): the multiplier flying onto the spin win. Called `engine.js:247` only when `spinBaseX>0 && m>1`.
  - center cx, cy=DESIGN_H/2+8.
  - base amount in: `alpha 150 outQuad` + `scale 0.8->1 200 outBack`, `delay(160)`.
  - "×m" token from `_multBoxPos` -> (cx,cy): `pos 320 inQuad` + `scale ->1.4 320 inQuad`; then alpha 0; `sound.win(2)`.
  - count-up: scale pop 1.32->1 (240 outBack), loop 22 steps `delay(14)` (~308ms) text=`money(base+(final-base)*i/22)`.
  - `delay(420)`, fade out `alpha 200 inQuad`.

## Banner / counter text
- `flashMessage(msg)` (`ui.js:1134-1140`): toast at grid center; alpha=1; scale 0.8; `scale->1 200 outBack`; `delay(900) -> alpha 0 400`. Used for "+N FREE SPINS" retrigger (`engine.js:260`) and "Guthaben zu niedrig".
- FS counter: `showFreeSpins(total)` sets "0 / total" + badge "x1" (`ui.js:1051-1055`); `updateFreeSpins(spin,total)` sets "spin / total" (`ui.js:1056-1058`); instant.
- Running win tick: `engine.js:204` setWin per resolved connection; `stepPause:150` between (`config.js:147`); per-step `sound.connect(step)` rising pitch.

## Global timing note
`LF.delay` and all tweens scale by `LF.speed` (`core.js:29,39`): turbo level1=0.55, level2=0.3 (`ui.js:1158`). All ms above are RAW (speed=1).

## Anchor mapping (pixels → grid-relative)

Our code positions everything at raw design pixels around `C.DESIGN_W/2, C.DESIGN_H/2` (canvas center) — there is NO per-cell or per-row positioning in this layer. Mapping to dev anchors:

- **Win celebration tiers** (`showWinCelebration`): pill + tier word + amount all at canvas center -> `grid:center`. They are a full-grid overlay, not tied to winning cells. The amount count-up is also `grid:center`.
- **FS intro / outro screens**: full-canvas dim + center content -> `scope:'full-canvas'`, `anchor:'grid:center'`. The radial scrim is decorative center glow -> a `gridEffects.ts` entry `scope:'full-canvas'` (see gaps).
- **flashMessage toast** ("+N FREE SPINS"): center -> `grid:center`.
- **multiplyWin fly-on**: base amount and final at `cx, cy=H/2+8` -> `grid:center`. The "×m" token starts at `_multBoxPos` (the HUD multiplier badge, a fixed HUD slot) and flies to `grid:center`. Map source as `anchor:'hud'`/badge slot, target `grid:center`. Dev has no `hud` anchor in the known win-layer set (only path:line, row:n, cell:winning) — recommend a HUD/badge anchor be added, OR treat the multiplier badge as a fixed-position HUD widget outside the grid-anchor system.
- **FS multiplier badge** (`setFSMultiplier`) and **FS counter** (`updateFreeSpins`): persistent HUD widgets, not grid-relative -> `anchor:'hud'` (proposed; outside grid-anchor invariant since they are chrome, not win effects).
- **Running win tick** per connection: the value text is HUD; the actual cell highlight is a separate layer (cell:winning) handled elsewhere. This layer's contribution is the HUD counter only -> `anchor:'hud'`.

None of these effects use `path:line(a,b)`, `row:n`, or `cell:winning` — this layer is celebration/screen/text chrome, so `grid:center` + a `hud` anchor cover all of it.

## Invariant fit

Invariant 1 — grid-relative anchors (no raw pixels): **Needs adaptation.** Source uses raw pixels (DESIGN_W/2 etc.) and a fixed HUD badge slot (`_multBoxPos`). All map cleanly to `grid:center`; the multiplier badge/counter need a `hud` anchor that isn't in the known win-layer set. Recommend adding a `hud` anchor (or declaring the FS badge/counter as chrome widgets exempt from the grid-anchor rule, since they are not win-highlight effects).

Invariant 2 — win animations clear within 1.5s:
- **PASS (text layer):** `flashMessage` total = 200+900+400 = 1500ms (exactly at the bound; recommend trimming hold to 800ms to stay safely under). Running-win tick step = 150ms.
- **FAIL / over-budget but ALLOWED as celebration:** `showWinCelebration` runs ~3.1s (SUPERB) to ~3.8s (EPIC). This is a mega-celebration tier — by the invariant, allowed to run longer **but must be cancellable**. Our version is NOT cancellable mid-count (it awaits delays sequentially). To fit: add a skip/cancel handler (tap-to-skip jumps amount to final, fade out) and mark these as `mega:true` celebrations. Thresholds (15/75/120×) confirm they are intentional big-win screens.
- **FAIL (borderline) `multiplyWin` ≈ 1.56s:** slightly exceeds 1.5s (200 in + 160 hold + 320 fly + ~308 count-up + 420 hold + 200 fade). This fires once PER free spin, so it's a per-spin win presentation, not a mega screen. To fit: drop the trailing `delay(420)` to ~300 and the `delay(160)` to ~120, or shorten the fly to 260ms -> brings it under 1.5s. Flag explicitly: **this is the one win-presentation effect that breaks the 1.5s rule and should be tightened.**
- **PASS:** `flashMultiplier` (unused) ≈ 0.94s.

Invariant 3 — no Math.random() in outcome path: **PASS.** This layer reads only `totalWin`, `winX`, `award`, `mult`, `total` (all deterministic engine outputs). No randomness, cosmetic or otherwise, in any of these functions. Tier selection, multiplier growth (`min(max, m+perSpin)`), and award counts are all deterministic from config.

## Gaps / needed from dev

Interfaces NOT known exactly — all three target registries (winScreenTiers.ts, transitionAnimations.ts, textAnimations.ts) are PROPOSED. Confirm with dev:

1. **winScreenTiers.ts fields:** Does the dev want intro/countUp/outro as nested objects (as proposed) or flattened? Is `threshold` in × bet, and is tiering `>=` band-based (15..75, 75..120, 120+) as ours? Need a place for `soundLevel` (couples to soundEvents.ts `win(level)`).

2. **HUD anchor:** The known win-layer anchors are only `path:line(a,b)`, `row:n`, `cell:winning`, `grid:center`. Our FS multiplier badge, FS counter, and the running-win HUD value are **HUD chrome at fixed positions** with no grid anchor. Need either a new `hud` / `badge:multiplier` anchor or a ruling that HUD widgets are exempt. The `multiplyWin` token fly-on needs a source anchor = the badge slot (`_multBoxPos`).

3. **Multiplier model registry:** The progressive multiplier (start 2, +3 every spin, cap 5000, grows EVERY free spin even on no-win) is a MATH/pay-model fact, not purely cosmetic. It belongs in a pay-model/feature registry, not textAnimations — but the badge presentation references it. Need to know where the multiplier schedule lives so the badge entry can point to it rather than duplicate `{start,perSpin,max}`.

4. **Cancellability / mega flag:** winScreenTiers need a `cancellable`/`mega` field to satisfy the >1.5s exemption. Our current impl is not cancellable — confirm the dev's renderer adds tap-to-skip.

5. **Radial scrim:** `_radialScrim(720,440,0.5)` in the FS intro is a `full-canvas` gridEffect (background glow). One `gridEffects.ts` entry needed for it (scope:'full-canvas', intensity:'subtle', trigger:'feature-intro'); I left it described in transition.freeSpins.intro.radialScrim — confirm whether it should be a standalone gridEffects entry instead.

6. **LF.speed scaling:** All durations are raw (speed=1) and get globally scaled by turbo (0.55 / 0.3). Confirm whether dev's `duration` (seconds) is the raw value and turbo is a separate global multiplier, or whether per-entry durations should already bake a speed assumption.

7. **`flashMultiplier` is dead code** in the current engine (engine uses `setFSMultiplier` + `multiplyWin`). Included as implemented:false alt presentation — confirm whether to keep or drop.
