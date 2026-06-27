// ============================================================
// PROPOSED preset — there is NO dev pay-model registry interface yet.
// File would be: src/registries/payModels.ts
// Interface PayModelEntry is a PROPOSAL (confirm fields with dev).
// All numbers are the REAL tuned values from src/config.js + src/math.js.
// ============================================================

export interface SymbolPay {
  // pays keyed by number of CONSECUTIVE reels from the left (3|4|5).
  // value = pay PER WAY (before xWays x PAY_SCALE x bet). Highest matching threshold wins.
  [reelCount: number]: number;
}

export interface WaysSymbol {
  id: string;
  name: string;
  kind: 'royal' | 'mid' | 'high' | 'wild' | 'scatter';
  weight: number;            // relative reel-fill weight (same weight every reel/row; flat strip model)
  pays: SymbolPay | null;    // null for wild + scatter
}

export interface FreeSpinsModel {
  trigger: { [scatterCount: number]: number };          // scatters on initial board -> FS awarded
  retriggerByScatters: { [scatterCount: number]: number }; // scatters DURING FS -> extra spins
  scatterInFreeSpins: boolean;                          // scatters can retrigger inside FS
  multiplier: { start: number; perSpin: number; max: number }; // progressive, feature-wide, +perSpin EVERY FS spin
  maxSpins: number;                                     // safety cap vs infinite retrigger
}

export interface BuyOption { cost: number; scatters: number; } // cost = xBaseBet, awards FS as if N scatters

export interface PayModelEntry {                        // extends RegistryEntry { id,name,description,version,implemented }
  id: string;
  name: string;
  description: string;
  version: string;
  implemented: boolean;
  compatibleGrids: string[];
  compatibleModels: ['ways'];
  model: 'ways';

  grid: { cols: number; rows: number };
  ways: number;                  // cols^rows for full-strip ways (5^5 = 3125)
  minWaysReels: number;          // min consecutive reels from left to pay

  symbols: WaysSymbol[];
  wildId: string;
  scatterId: string;

  payScale: number;              // global RTP knob applied to every pay
  maxWinX: number;               // hard cap on total spin win (incl. feature)
  maxScattersPerBoard: number;

  freeSpins: FreeSpinsModel;
  buy: { [tier: number]: BuyOption };
  boost: { betMultiplier: number; scatterWeightMultiplier: number };

  betLevels: number[];
  defaultBetIndex: number;

  // RNG contract — outcome path MUST receive injected rng()->[0,1); NO Math.random in outcome.
  rng: { injected: true; signature: '() => number /* [0,1) */'; provablyFair: 'keccak commit/reveal (deriveSeed+rngStream)' };

  // Calibrated profile (informational; measured by simfast.js @ ~50M spins/scale).
  profile: { rtp: number; hitRate: number; fsFrequency: string; baseRtpShare: number; fsRtpShare: number };
}

export const chainGamesWaysPayModel: PayModelEntry = {
  id: 'ways-5x5-3125-chaingames',
  name: 'Chain Games 5x5 Ways (3125)',
  description: '5x5 all-ways (3125) pay-model: left-to-right consecutive-reel ways, wild substitution, scatter free spins with progressive feature-wide win multiplier. Tuned to ~96% RTP via payScale.',
  version: '1.0.0',
  implemented: true, // pure math is portable & deterministic; renderer-independent

  compatibleGrids: ['5x5'],
  compatibleModels: ['ways'],
  model: 'ways',

  grid: { cols: 5, rows: 5 },
  ways: 3125,            // 5^5 (full strip: every reel can contribute up to ROWS=5)
  minWaysReels: 3,       // MIN_WAYS_REELS

  symbols: [
    { id: 'K',       name: 'K (royal)',         kind: 'royal',   weight: 26,  pays: { 4: 1,   5: 4 } },
    { id: 'Q',       name: 'Q (royal)',         kind: 'royal',   weight: 24,  pays: { 4: 1.2, 5: 5 } },
    { id: 'J',       name: 'J (royal)',         kind: 'royal',   weight: 22,  pays: { 4: 1.5, 5: 6 } },
    { id: 'CUFFS',   name: 'Hammer (mid)',      kind: 'mid',     weight: 16,  pays: { 3: 0.8, 4: 4,  5: 26 } },
    { id: 'WHISKEY', name: 'Messer (mid)',      kind: 'mid',     weight: 13,  pays: { 3: 1,   4: 5,  5: 35 } },
    { id: 'BOSS1',   name: 'Waerter (high)',    kind: 'high',    weight: 10,  pays: { 3: 2,   4: 14, 5: 140 } },
    { id: 'BOSS2',   name: 'Haeftling (high)',  kind: 'high',    weight: 8,   pays: { 3: 3,   4: 25, 5: 250 } },
    { id: 'W',       name: 'Wild',              kind: 'wild',    weight: 5,   pays: null },
    { id: 'SC',      name: 'Scatter',           kind: 'scatter', weight: 2.0, pays: null },
  ],
  wildId: 'W',
  scatterId: 'SC',

  payScale: 0.003134,   // PAY_SCALE — global RTP knob (calibrated, do NOT hardcode pays without it)
  maxWinX: 10000,       // MAX_WIN_X
  maxScattersPerBoard: 5, // MAX_SCATTERS (max one scatter per reel for the sweat)

  freeSpins: {
    trigger: { 3: 10, 4: 12, 5: 15 },
    retriggerByScatters: { 2: 5, 3: 10 },
    scatterInFreeSpins: true,
    multiplier: { start: 2, perSpin: 3, max: 5000 },
    maxSpins: 400,
  },
  buy: {
    3: { cost: 104, scatters: 3 },  // 104x base bet -> 10 FS (buy-RTP ~96%)
    4: { cost: 144, scatters: 4 },  // 144x base bet -> 12 FS (buy-RTP ~96%)
  },
  boost: { betMultiplier: 3, scatterWeightMultiplier: 3 },

  betLevels: [0.10, 0.20, 0.30, 0.40, 0.50, 0.80, 1, 1.5, 2, 2.5, 4, 5, 8, 10, 20, 40, 60, 80, 100],
  defaultBetIndex: 1,

  rng: { injected: true, signature: '() => number /* [0,1) */', provablyFair: 'keccak commit/reveal (deriveSeed+rngStream)' },

  profile: { rtp: 0.96, hitRate: 0.80, fsFrequency: '1-in-141', baseRtpShare: 0.225, fsRtpShare: 0.735 },
};
