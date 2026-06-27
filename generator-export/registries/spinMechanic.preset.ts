// ============================================================
// SPIN MECHANIC — reel/fill model + drop choreography + anticipation + lifecycle.
// PROPOSED — there is NO spin-mechanic registry in the dev spec. The spin ENGINE
// (fill -> drop -> evaluate -> present loop) is the GENERATOR'S core; this preset is the
// CONFIG + the REEL-MODEL CONTRACT so the engine reproduces our spin feel AND so the
// math stays valid. The single load-bearing fact: our reels are NOT physical strips —
// each cell is an INDEPENDENT weighted pick. The ways math (waysPayModel.preset.ts)
// assumes exactly this. If the generator uses strip reels, the RTP/profile will differ.
// SOURCE: src/grid.js (spawnAll/_animateDrop/_dropColumn, sweat), src/math.js (fillReels),
//         src/engine.js (spin lifecycle), src/config.js TIMING.
// ============================================================

export interface SpinMechanicPreset { // extends RegistryEntry
  id: string;
  name: string;
  description: string;
  version: string;
  implemented: boolean;
  compatibleGrids: string[];
  compatibleModels: ['ways'];

  // --- REEL / FILL MODEL (the contract the math depends on) ---
  reelModel: 'independent-weighted-cells'; // NOT 'physical-strips'
  fill: {
    perCellWeightedPick: true;          // every cell drawn independently from the symbol weight table
    weightsFrom: 'theme/payModel symbol.weight'; // same weight on every reel & row (flat model)
    scatterCapPerBoard: number;         // re-pick (no-scatter) once this many scatters already placed
    scatterMaxOnePerReel: boolean;      // sweat assumes at most one scatter per reel
    rngContract: '() => number /* [0,1) */ injected; NO Math.random in outcome (provably-fair)';
  };

  // --- DROP CHOREOGRAPHY (visual; engine drives, these are the timings) ---
  drop: {
    staggerMsPerColumn: number;  // each column starts this much later (left->right)
    durationMs: number;          // fall duration per symbol
    ease: 'outBack';             // settle/overshoot on land
    rowGapMs: { normal: number; slow: number }; // intra-column per-row stagger
  };

  // --- ANTICIPATION / "SWEAT" (scatter tease) ---
  anticipation: {
    trigger: '>=2 scatters already landed';
    slowFactor: number;            // remaining reels fall this much slower (dropDuration x factor)
    perReelPauseMs: number;        // pause between the slow reels
    markedReels: 'reels that could still complete a scatter line get a gold frame + dim strip + warm glow';
    extras: ['rotating scatter orbit light', 'red/blue police lights', 'sweat siren loop'];
    holdMs: { triggerThreeplus: number; twoOnly: number }; // tension hold by scatter count
  };

  // --- LIFECYCLE (engine order; what the generator must call) ---
  lifecycle: string[];

  // --- FREE SPINS pacing (math lives in waysPayModel.freeSpins) ---
  freeSpins: { betweenSpinsMs: number; multiplierGrowsEverySpin: true };
}

export const chainGamesSpin: SpinMechanicPreset = {
  id: 'spin-ways-5x5-chaingames',
  name: 'Chain Games 5x5 ways spin',
  description:
    'Independent-weighted-cell fill (no strips) + staggered column drop with outBack settle + a scatter ' +
    'anticipation "sweat" (slower remaining reels, marked reels, orbit/police/siren) + ways evaluate + ' +
    'sequential win reveal. The generator owns the loop; this is the config + reel-model contract.',
  version: '1.0.0',
  implemented: true, // config/contract; the renderer/engine pieces resolve in their own registries

  compatibleGrids: ['5x5'],
  compatibleModels: ['ways'],

  reelModel: 'independent-weighted-cells',
  fill: {
    perCellWeightedPick: true,
    weightsFrom: 'theme/payModel symbol.weight',
    scatterCapPerBoard: 5,
    scatterMaxOnePerReel: true,
    rngContract: '() => number /* [0,1) */ injected; NO Math.random in outcome (provably-fair)',
  },

  drop: {
    staggerMsPerColumn: 70,   // TIMING.dropStagger
    durationMs: 430,          // TIMING.dropDuration
    ease: 'outBack',
    rowGapMs: { normal: 30, slow: 70 },
  },

  anticipation: {
    trigger: '>=2 scatters already landed',
    slowFactor: 1.7,          // TIMING.sweatSlow
    perReelPauseMs: 200,      // TIMING.sweatPause
    markedReels: 'reels that could still complete a scatter line get a gold frame + dim strip + warm glow',
    extras: ['rotating scatter orbit light', 'red/blue police lights', 'sweat siren loop'],
    holdMs: { triggerThreeplus: 1300, twoOnly: 350 }, // TIMING.scatterTension / scatterTensionShort
  },

  lifecycle: [
    'spawnAll: fill all cells via independent weighted picks (scatter-capped)',
    'animateDrop: drop columns left->right (stagger); if >=2 scatters land -> sweat the remaining reels',
    'scatterTension: brief "moment of truth" hold while orbits run',
    'evaluate: ways (waysPayModel) -> per-symbol connections, summed',
    'present: sequential per-connection reveal (winPresentation) -> connections build up, one clean clear',
    'if scatters>=3: scatterWinBurst -> FS transition -> FS intro -> runFreeSpins (progressive multiplier)',
    'settle: cap total at maxWinX, credit, celebrate if >= tier threshold',
  ],

  freeSpins: { betweenSpinsMs: 720, multiplierGrowsEverySpin: true }, // TIMING.betweenSpinsFS
};
