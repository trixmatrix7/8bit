# Chain Games → Generator preset export

> **Für Noski:** Das hier gibst du dem Dev. Es ist eine **read-only Extraktion** aus unserem
> laufenden Spiel (Chain Games, 5×5 WAYS) — am Spiel selbst wurde **nichts geändert**. Alles unten
> ist in *seinem* Registry-Format aufbereitet. Der wichtigste Teil für ihn sind die
> **"Open questions"** — das sind die Entscheidungen, die er treffen muss, damit wir den Rest sauber
> finalisieren und dann *ultra viele* Presets nachliefern können.

---

This package translates the **real, tuned** animation/feature parameters of the *Chain Games* slot
(vanilla Pixi.js v7, 5×5 ways) into the declarative typed-registry model from your spec
(`README.md` + `win-presentation.md`). It is a faithful one-way export — the game was not modified.

Every preset is shipped `implemented: false` (inert per your invariant) **except** trivial ones,
so nothing can break generation. The matching **renderer build-sheets** in `reference/` carry the
exact ms timings, scale factors, hex colors, easings and z-order needed to build each renderer.

## What's in the box

```
generator-export/
  README.md                         ← this file (fit assessment + open questions)
  registries/                       ← drop-in entries, in your format
    theme.entries.ts                proposed         (grid + 9-symbol placeholders + palette + bg)
    canvasLayers.entries.ts         proposed         (background · reel frame · reel backdrop)
    symbolAnimations.entries.ts     proposed         (5 entries)
    winPresentation.entries.ts      EXACT interface  (3 entries)
    gridEffects.entries.ts          EXACT interface  (8 entries)
    winScreens.entries.ts           proposed         (12 entries — tiers + transitions + text)
    soundEvents.entries.ts          proposed         (16 entries)
    waysPayModel.preset.ts          proposed         (1 pay-model — NO registry exists yet)
    spinMechanic.preset.ts          proposed         (reel/fill model + drop + anticipation + lifecycle)
  reference/                        ← the renderer build-sheets (exact params per layer)
    grid-theme-spin.reference.md    (grid metrics · frame draw · symbol set · spin mechanic)
    *.reference.md                  (per layer: impl reference · anchor mapping · invariant fit · gaps)
```

| Compose layer | Registry | File | Interface | Entries |
|---|---|---|---|---|
| 1/2/3 Background · frame · backdrop | `canvasLayers.ts` | `canvasLayers.entries.ts` | **proposed** | 3 (bg · reel frame · reel backdrop+grid) |
| 12 Theme + assets | `themes.ts` | `theme.entries.ts` | **proposed** | grid + 9 symbols (placeholders) + palette |
| 4 Symbol cells | `symbolAnimations.ts` | `symbolAnimations.entries.ts` | **proposed** | 5 (landing · win-juice · win-reset · idle-glow · removal*) |
| 5/6 Win highlight + win-line | `winPresentation.ts` | `winPresentation.entries.ts` | **exact** | 3 (sequential ways reveal · any-win glow · per-connection sub-fx) |
| 6/8 Grid effects | `gridEffects.ts` | `gridEffects.entries.ts` | **exact** | 8 (sweat-slow · scatter orbit · police lights · column highlight · shockwave ring · FS spin-in · …) |
| 7/9/10 Win screens · transitions · text | `winScreenTiers.ts` / `transitionAnimations.ts` / `textAnimations.ts` | `winScreens.entries.ts` | **proposed** | 12 (tiers 15/75/120× · FS intro/outro · multiplier badge · counter tick · flash banner) |
| 11 Sound cues | `soundEvents.ts` | `soundEvents.entries.ts` | **proposed** | 16 (procedural Web-Audio — no asset needed) |
| pay-model | *(none in spec)* | `waysPayModel.preset.ts` | **proposed** | 1 (full 5×5 ways model) |
| spin mechanic | *(none in spec)* | `spinMechanic.preset.ts` | **proposed** | 1 (reel/fill model + drop + anticipation + lifecycle) |

\* `symbol-removal-burst` is from the old tumble mode — inert in ways, included for completeness.

## Fit verdict — does it match your model?

**Yes, conceptually it maps cleanly.** Our effects are already authored per-cell / per-reel /
per-line, so they translate directly to your grid-relative anchors (`cell:winning`, `row:n`,
`path:line(a,b)`, `grid:center`, `reel`). We export every position/size as a **fraction of the cell**
(e.g. orbit `R = cell*0.48`, glow `1.75×cell`, ring `→1.95×`), never as raw px — so the same entry
works on 5×3 and 5×5, exactly as your hard invariant requires.

`winPresentation.ts` and `gridEffects.ts` are filled against your **exact** interfaces. The other
registries are filled as **proposed** entries (clearly marked) because their interfaces weren't in
the two spec docs — see open questions.

## Grid + symbols + spin mechanic + math — can you take it as a preset?

**Yes.** The whole game is handed over here as data, split the way your architecture wants it:

- **Grid + symbol placeholders** → `theme.entries.ts` (5×5 metrics, the 9-symbol set with
  `placeholderColor` + `label` so it renders with **zero art**, `baseScale` per kind, and the
  `tex` filename for later asset-swap) + `canvasLayers.entries.ts` (background, the reel frame —
  drawn procedurally now, art-swappable later — and the reel backdrop + cell grid).
- **Math** → `waysPayModel.preset.ts` (the full 5×5 / 3125-ways model, RTP-calibrated).
- **Spin mechanic** → `spinMechanic.preset.ts` (the config + lifecycle).

**One important distinction:** the spin *engine* — the `fill → drop → evaluate → present` loop — is
**your generator's core**, not a per-preset thing. So what we hand over for "spin mechanic" is the
**config + the reel-model contract**, not an engine. Your engine runs the loop; this preset makes it
*feel and pay* like ours.

**The one contract that must hold:** our reels are **independent weighted cells, not physical
strips** — every cell is its own weighted pick (scatter-capped). The ways math is calibrated on
exactly this. If your engine uses strip reels, the RTP/profile will differ and the math must be
re-tuned. This is called out in `spinMechanic.preset.ts` and the pay-model.

So: hand the dev all of `registries/` + `reference/`. The grid+symbols render immediately
(placeholders), the math drops into whatever pay-model home you agree on, and the spin preset tells
your engine how to reproduce our drop/anticipation/feel.

## Open questions — decisions only you (the dev) can make

These gate finalizing the rest. Answer these and we can lock the proposed registries and then mass-
produce presets.

**1. Where does the math live? (biggest one.)**
Your spec defines typed interfaces only for the two *visual* registries and otherwise exposes the
pay-model just as a `compatibleModels: ['ways']` tag — there is **no typed home for the math**.
`waysPayModel.preset.ts` is therefore a *proposal* (`PayModelEntry`). Decide:
- Is the pay-model a registry entry at all, or a separate config object that the visual registries
  merely `compatibleModels`-tag against? (Your 3 hard invariants are visual-layer rules; a math
  preset is conceptually orthogonal.)
- If it's a registry: what are the real base fields? Should `payScale` / `maxWinX` /
  `minWaysReels` / the FS multiplier schedule sit on it, or on a separate RTP/tuning object?
- **RNG contract:** our math pulls all randomness from an **injected `rng() → [0,1)`** (provably-fair),
  **never `Math.random()` in the outcome path** — which satisfies your invariant. Standardize the
  `rng` signature so a pay-model preset is portable.

**2. Confirm the unknown interface fields (5 registries).**
`symbolAnimations`, `winScreenTiers`, `transitionAnimations`, `textAnimations`, `soundEvents` —
we inferred reasonable shapes from `RegistryEntry` + the compose table and marked them
`proposed-confirm-fields`. Send the real field defs (or confirm ours) and we finalize.

**3. The sequential win-reveal vs the 1.5s invariant.**
Our signature presentation reveals winning ways **one connection at a time** (rising sound + counter
tick per step). A *single* connection is ~0.91s (✓ ≤1.5s), but a multi-symbol win chains them:
`N·0.91s + (N−1)·0.15s` → ~2.0s for 2 symbols, up to ~7s for all 7. **Model it as a cancellable
chain of ≤1.5s presentations**, not one >1.5s animation — i.e. your "mega celebrations may run
longer but must be cancellable" carve-out. Decide whether you want this sequential mode as a
selectable preset (vs. an all-at-once variant we can also provide).

**Secondary recurring gaps (smaller, but real):**
- **No home for color / gradient / blend params.** `GridEffectEntry` has no color fields, but our
  effects need them: police `rgb(255,48,48)`/`rgb(64,118,255)`, gold frame `0xffd633`, warm flash
  `0xfff0cf`, the radial-gradient stops, `BLEND_ADD`. Add a `style`/`palette` block or a theme ref.
- **Per-kind variation.** Win pop factor and base scale vary by symbol kind (scatter 1.32 / wild 1.29
  / high 1.28 / mid 1.24 / royal 1.18; base scale royal 0.82 … scatter 1.34). Recommend a `byKind`
  block on the single entry rather than one entry per symbol.
- **Anticipation lifecycle.** Orbit / police / column-highlight are *looping, open-ended* effects that
  run during the drop and must be force-cleared on result reveal — they don't fit a fixed-`duration`
  win-clear model. Add `loop` + `cancellable`, or a distinct "anticipation" phase.
- **HUD anchor.** The FS multiplier badge and counter are HUD chrome at fixed slots, not grid-anchored.
  Add a `hud` / `badge:multiplier` anchor, or rule HUD widgets exempt from the grid-anchor invariant.
- **Sub-effect FX as `components[]`.** Our win-juice bundles glow-flare / shockwave-ring / additive-
  flash / spotlight-backdrop. If you want these as separately-resolvable `components` ids, give them a
  target registry (they're procedural radial-gradient canvas textures — portable, no art needed).

## Conformance to your hard invariants

- **Grid-relative only** — ✅ everything exported as cell/grid fractions; the only literals
  (CELL=86, GAP=2) are noted so you swap in computed cell metrics.
- **≤1.5s win clear** — ✅ per individual presentation; ⚠️ the sequential chain and the celebration
  tiers (~3–4s) are intentional "mega/cancellable" cases — flagged per entry in the reference sheets.
- **No `Math.random()` in outcome** — ✅ the math uses an injected provably-fair `rng()`. The only
  `Math.random()` in the codebase is cosmetic white-noise audio texture (`sound.js _noise`), never an
  outcome path.

## How to integrate (dev)

1. Reconcile field names: keep `winPresentation` / `gridEffects` as-is (exact); align the 5 proposed
   files to your real interfaces.
2. Build renderers from `reference/<layer>.reference.md` (exact timings/colors/easings/z-order), using
   resolved anchors — no raw px.
3. Keep each win presentation ≤1.5s; mark the sequential chain + celebration tiers `cancellable`/`mega`.
4. Flip `implemented: true` per entry as its renderer lands. `npx tsc --noEmit`, run a spin; the
   validator confirms `components[]` resolve and the timing budget holds.

## Provenance

Source: `Chain Games` (trixmatrix7/slot1), `src/{config,math,engine,grid,ui,sound,core}.js`.
Extraction was read-only and adversarially cross-checked. Values are at `LF.speed = 1` (turbo scales
all tween durations at runtime). If you re-order the symbol table, the sequential reveal order
changes (it follows `CONFIG.SYMBOLS` order, value-ascending) — encode `sortBy: 'symbolValue asc'`
explicitly rather than relying on table order.
