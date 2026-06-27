// ============================================================
// winPresentation.ts  — EXACT interface (WinPresentationEntry)
// Extracted from src/engine.js _resolveBoard + src/grid.js highlightWins/playWin
// ============================================================

export const winPresentationEntries: WinPresentationEntry[] = [
  {
    id: 'sequential-ways-reveal',
    name: 'Sequential WAYS reveal',
    description:
      'Ways wins are revealed ONE connection at a time (never all at once). Order = symbol value ASCENDING (K,Q,J -> CUFFS,WHISKEY -> BOSS1,BOSS2), so the presentation builds toward the biggest win. Per connection: a rising "connect" sound (pitch steps up per step index), the win counter ticks up by that connection\'s contribution, then ALL cells of that symbol-group light up together via cell:winning (one synchronized Promise.all of per-cell win pops), held briefly, then reset to idle. A stepPause separates consecutive connections. This is a CHAIN of <=1.5s per-connection presentations, NOT one long animation. See invariantFitMd.',
    version: '1.0.0',
    implemented: false, // renderer must be built; orchestration + sub-effects below
    trigger: 'any win', // res.lines.length > 0 (ways win on >=3 connected reels)
    // Per-connection budget (one step), NOT the whole multi-connection chain:
    //   playWin(winHighlight 500ms, parallel across the group's cells)
    //   + winHold 240ms + resetWin 170ms = 910ms  => <= 1.5s  (PASS per step)
    // stepPause 150ms sits BETWEEN steps (engine, not inside a step).
    duration: 0.91,
    components: [
      'connection-cell-pop',   // gridEffects.ts — the per-cell win pop (cell:winning)
      'win-connect-sound',     // soundEvents.ts (proposed) — rising pitch per step
      'win-counter-tick',      // textAnimations.ts (proposed) — counter += ln.x per step
    ],
  },
  {
    id: 'any-win-glow',
    name: 'Any-win cell glow',
    description:
      'The atomic single-connection presentation used by the sequential chain (and usable standalone for a one-connection win). For every winning cell of one symbol-group: anticipation dip -> overshoot pop -> warm glow flare + shockwave ring + additive flash + slight rotation wobble + dark spotlight backdrop, then settle, hold, and ease back to idle. Pop strength scales by symbol kind (scatter 1.32 / wild 1.29 / high 1.28 / mid 1.24 / royal 1.18). Anchor: cell:winning (the spread of that group across reels).',
    version: '1.0.0',
    implemented: false,
    trigger: 'any win', // a single ln.cells set
    duration: 0.91, // playWin 0.5 + winHold 0.24 + resetWin 0.17
    components: ['connection-cell-pop'],
  },
];

// ============================================================
// gridEffects.ts — sub-effect referenced above (GridEffectEntry, EXACT interface)
// This is the renderer for ONE connection's cell pop (Layer 5 highlight).
// ============================================================

export const winGridEffects: GridEffectEntry[] = [
  {
    id: 'connection-cell-pop',
    name: 'Connection cell pop + glow',
    description:
      'Per-cell win juice for the cells of ONE winning connection, played in parallel (Promise.all) across that group: dip 0.88x (85ms,outQuad) -> pop overshoot (210ms,outBack) with warm glow flare (alpha->0.5,150ms), expanding additive shockwave ring (scale->1.95 + fade,330ms), additive flash tint #fff0cf (alpha->0.49,90ms then ->0,150ms), dark backdrop #06050a (alpha->0.57,130ms), rotation wobble (+0.05/-0.03/0 rad over ~285ms) -> settle 1.08x (120ms) -> hold (winHold 240ms) -> resetWin back to idle (scale 170ms, glow/backdrop fade 170ms, flash 120ms). If a per-symbol win spritesheet exists it plays instead (winHighlight 500ms = 30 frames @60Hz, 80ms crossfade-in). Anchor: cell:winning.',
    version: '1.0.0',
    implemented: false,
    trigger: 'any win',
    scope: 'specific-cells', // cell:winning — the group's cells across its reels
    duration: 0.91,          // pop+settle(~0.5) + winHold(0.24) + resetWin(0.17)
    intensity: 'strong',     // premiums knallier; full glow+ring+flash+backdrop+wobble
    // compatibleGrids: ['5x5'], compatibleModels: ['ways']  (see compat block)
  },
];

// Registry compatibility (applies to all entries above):
//   compatibleGrids: ['5x5']        (this game is fixed 5x5 / 3125 ways)
//   compatibleModels: ['ways']      (sequential reveal is inherently a ways concept;
//                                    'any-win-glow' alone is also payline-safe)
