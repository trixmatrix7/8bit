// symbolAnimations.ts — Layer 4 (per-cell symbol animations)
// SOURCE: Chain Games (prison theme) src/grid.js class SymbolSprite + src/config.js CONFIG.TIMING/SYMBOL_SCALE.
// interface SymbolAnimationEntry extends RegistryEntry — PROPOSED (confirm fields). Inferred shape:
//   trigger: string;            // 'symbol-land' | 'cell:winning' | 'scatterCount >= 2' ...
//   scope: 'cell';              // always single symbol cell
//   anchor: 'cell:self';        // grid-relative; renders at the cell the symbol occupies
//   duration: number;          // seconds (procedural sequence total)
//   loop: boolean;             // true for idle breathing
//   baseScalePerKind?: Record<string, number>;  // multiplier of cell size by symbol kind
//   easing?: string;           // dominant easing
//   compatibleGrids: string[];
//   compatibleModels: string[];

export const symbolAnimations: SymbolAnimationEntry[] = [
  {
    id: 'symbol-landing-squash',
    name: 'Landing impact (squash & stretch)',
    description:
      'Fire-and-forget impact on reel-stop. 3-step squash-stretch with a small y-dip that sells the "slammed onto the floor" impulse. Procedural fallback when no landing spritesheet present (currently always, since CONFIG.SYMBOL_ANIM = {}). Scatter kind is excluded (never plays landing sheet, but DOES run _squashLand procedurally).',
    version: '1.0.0',
    implemented: false,
    trigger: 'symbol-land',          // called from Grid._dropColumn after the position tween resolves
    scope: 'cell',
    anchor: 'cell:self',
    duration: 0.325,                 // 70 + 95 + 160 ms = 325 ms (procedural); sheet variant would be CONFIG.TIMING.landingDur 260ms
    loop: false,
    easing: 'outQuad -> outQuad -> outBack',
    baseScalePerKind: { royal: 0.82, mid: 1.0, high: 1.0, wild: 1.0, scatter: 1.34 },
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'symbol-win-juice',
    name: 'Win juice (anticipation dip + pop overshoot + glow/flash/ring/wobble + settle)',
    description:
      'Per-cell win highlight for any winning symbol. Sequence: (1) anticipation dip to 0.88, (2) pop overshoot to per-kind factor with outBack, plus warm additive flash tint 0xfff0cf, radial glow flare, dark spotlight backdrop, an expanding additive shockwave ring (scale 1.0->1.95, alpha 0.66->0), and a 3-beat rotation wobble (+0.05 / -0.03 / 0 rad), (3) settle to 1.08 with residual glow. Premiums pop harder. Procedural fallback (always, since SYMBOL_ANIM={}); sheet variant would play win frames over CONFIG.TIMING.winHighlight 500ms with 80ms crossfade.',
    version: '1.0.0',
    implemented: false,
    trigger: 'cell:winning',         // Grid.highlightWins -> sp.playWin() per winning cell
    scope: 'cell',
    anchor: 'cell:winning',
    duration: 0.6,                   // 85 + 210 + 120 ms core = 415ms, but ring/settle tails push perceived ~600ms; see invariantFit
    loop: false,
    easing: 'outQuad (dip) -> outBack (pop) -> outQuad (settle)',
    // popFactor per kind (b * pop): scatter 1.32, wild 1.29, high 1.28, mid 1.24, royal/low 1.18
    baseScalePerKind: { royal: 0.82, mid: 1.0, high: 1.0, wild: 1.0, scatter: 1.34 },
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'symbol-win-reset',
    name: 'Win reset (ways — symbol stays, pops back to normal)',
    description:
      'WAYS behavior: winning symbol is NOT removed; after winHold it eases scale back to base, glow/backdrop/flash to 0 over ~170ms, rotation reset to 0. Replaces the old tumble fadeOut removal. Always runs after symbol-win-juice + CONFIG.TIMING.winHold (240ms).',
    version: '1.0.0',
    implemented: false,
    trigger: 'win-clear',            // Grid.highlightWins -> after winHold -> sp.resetWin()
    scope: 'cell',
    anchor: 'cell:winning',
    duration: 0.17,                  // 170ms (glow/backdrop), flash 120ms
    loop: false,
    easing: 'outQuad',
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways'],
  },
  {
    id: 'symbol-idle-glow-pulse',
    name: 'Idle glow pulse (scatter tension breathing)',
    description:
      'Looping scatter-anticipation breathing while 2+ scatters are on board: scale base<->1.12, glow alpha 0.34<->0.85, dark backdrop alpha 0.25<->0.5, each leg 340ms (~0.68s cycle). Started by startGlowPulse / startScatterOrbit, stopped by stopGlowPulse (eases everything to base/0 over 200ms). Cosmetic, cancellable.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2',
    scope: 'cell',
    anchor: 'cell:self',             // applied per scatter cell
    duration: 0.68,                  // one cycle: 340 + 340 ms; loops until stop
    loop: true,
    easing: 'outQuad',
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'symbol-removal-burst',
    name: 'Removal burst (UNUSED in ways)',
    description:
      'Tumble-only removal: pop to 1.32 (90ms) then implode to 0.14 with +0.6 rad spin and container fade to 0 (165ms), glow/backdrop fade out. UNUSED since the WAYS conversion (no tumble); kept for a possible cascade mode. Listed for completeness, inert.',
    version: '1.0.0',
    implemented: false,
    trigger: 'cell-remove (tumble only)',
    scope: 'cell',
    anchor: 'cell:winning',
    duration: 0.255,                 // 90 + 165 ms
    loop: false,
    easing: 'outQuad (pop) -> inQuad (implode)',
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
  },
];
