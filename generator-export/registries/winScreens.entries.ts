// =====================================================================
// winScreenTiers.ts  — PROPOSED interface (confirm fields)
// Extends RegistryEntry { id, name, description, version, implemented }
// Inferred fields below: threshold (× bet), soundLevel, accentColor,
// countUp{durationMs,steps,easing}, intro{...}, hold(ms), outro{...}.
// All durations are RAW values from ui.js; they are multiplied by LF.speed
// at runtime (turbo: 0.55 or 0.3). compatibleGrids/Models added per task.
// =====================================================================
export interface WinScreenTierEntry extends RegistryEntry {
  threshold: number;        // minimum win in × bet
  intensity: 'subtle' | 'medium' | 'strong';
  accentColor: string;      // tier text fill
  soundLevel: number;       // LF.sound.win(level)
  anchor: 'grid:center';
  intro: { fadeInMs: number; scaleFromTo: [number, number]; scaleMs: number; scaleEasing: string; fadeEasing: string };
  countUp: { baseMs: number; perLevelMs: number; steps: number; easing: string }; // total = baseMs + level*perLevelMs
  holdMs: number;
  outro: { fadeOutMs: number; easing: string };
}

export const winScreenTiers: WinScreenTierEntry[] = [
  {
    id: 'win.tier.superb',
    name: 'SUPERB',
    description: 'Lowest celebration tier. Pink pill + green-tint tier word, amount counts up from 0.',
    version: '1.0.0',
    implemented: false,
    threshold: 15,                 // winX >= 15 && < 75
    intensity: 'medium',
    accentColor: '#9ccc4a',        // 0x9ccc4a
    soundLevel: 2,
    anchor: 'grid:center',
    intro: { fadeInMs: 200, scaleFromTo: [0.7, 1], scaleMs: 280, scaleEasing: 'outBack', fadeEasing: 'outQuad' },
    countUp: { baseMs: 1100, perLevelMs: 350, steps: 48, easing: 'outQuad' }, // level 2 -> 1800ms
    holdMs: 750,
    outro: { fadeOutMs: 280, easing: 'inQuad' },
    // @ts-expect-error proposed registry-wide fields:
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'win.tier.sensational',
    name: 'SENSATIONAL',
    description: 'Mid celebration tier. Gold tier word.',
    version: '1.0.0',
    implemented: false,
    threshold: 75,                 // winX >= 75 && < 120
    intensity: 'strong',
    accentColor: '#ffd54f',        // 0xffd54f
    soundLevel: 3,
    anchor: 'grid:center',
    intro: { fadeInMs: 200, scaleFromTo: [0.7, 1], scaleMs: 280, scaleEasing: 'outBack', fadeEasing: 'outQuad' },
    countUp: { baseMs: 1100, perLevelMs: 350, steps: 48, easing: 'outQuad' }, // level 3 -> 2150ms
    holdMs: 750,
    outro: { fadeOutMs: 280, easing: 'inQuad' },
    // @ts-expect-error proposed registry-wide fields:
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'win.tier.epic',
    name: 'EPIC WIN',
    description: 'Top celebration tier. Pink/magenta tier word.',
    version: '1.0.0',
    implemented: false,
    threshold: 120,                // winX >= 120
    intensity: 'strong',
    accentColor: '#ff5da2',        // 0xff5da2
    soundLevel: 4,
    anchor: 'grid:center',
    intro: { fadeInMs: 200, scaleFromTo: [0.7, 1], scaleMs: 280, scaleEasing: 'outBack', fadeEasing: 'outQuad' },
    countUp: { baseMs: 1100, perLevelMs: 350, steps: 48, easing: 'outQuad' }, // level 4 -> 2500ms
    holdMs: 750,
    outro: { fadeOutMs: 280, easing: 'inQuad' },
    // @ts-expect-error proposed registry-wide fields:
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
];

// =====================================================================
// transitionAnimations.ts — PROPOSED interface (confirm fields)
// Full-canvas overlay screens that gate the FS feature (intro/outro).
// Inferred fields: kind, blocking, dismiss, dimAlpha, durationMs/timeoutMs.
// =====================================================================
export interface TransitionEntry extends RegistryEntry {
  kind: 'feature-intro' | 'feature-outro';
  scope: 'full-canvas';
  anchor: 'grid:center';
  blocking: boolean;                 // awaits a Promise before play continues
  dismiss: 'button' | 'tap' | 'tap-or-timeout';
  dimColor: string; dimAlpha: number;
  timeoutMs?: number;                // auto-resolve
}

export const transitionAnimations: TransitionEntry[] = [
  {
    id: 'transition.freeSpins.intro',
    name: 'Free Spins Intro',
    description: 'Dark scrim + radial glow, "FREE SPINS" title, "<award> FREISPIELE", green START button. Resolves on START tap.',
    version: '1.0.0',
    implemented: false,
    kind: 'feature-intro',
    scope: 'full-canvas',
    anchor: 'grid:center',
    blocking: true,
    dismiss: 'button',               // no auto-timeout; waits for START
    dimColor: '#000000', dimAlpha: 0.80,
    // @ts-expect-error proposed extra fields (intro-specific):
    titleColor: '#ffd54f', titleSizePx: 54,
    awardSubtitleSizePx: 30,
    startButton: { color: '#2e9e4a', wPx: 248, hPx: 68, label: 'START', soundLevel: 2 },
    radialScrim: { wPx: 720, hPx: 440, alpha: 0.5 },
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'transition.freeSpins.outro',
    name: 'Free Spins End',
    description: '"FREE SPINS VORBEI" + "GESAMTGEWINN <total>". Auto-closes after 3500ms or on tap.',
    version: '1.0.0',
    implemented: false,
    kind: 'feature-outro',
    scope: 'full-canvas',
    anchor: 'grid:center',
    blocking: true,
    dismiss: 'tap-or-timeout',
    dimColor: '#000000', dimAlpha: 0.65,
    timeoutMs: 3500,
    // @ts-expect-error proposed extra fields (outro-specific):
    titleColor: '#ffe27a', titleSizePx: 30,
    totalColor: '#ffffff', totalSizePx: 34,
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
];

// =====================================================================
// textAnimations.ts — PROPOSED interface (confirm fields)
// Banner/counter/token text effects.
// Inferred fields: kind, anchor, durationMs, plus effect-specific params.
// =====================================================================
export interface TextAnimationEntry extends RegistryEntry {
  kind: 'counter-tick' | 'banner-flash' | 'badge-set' | 'fly-on-multiply' | 'fs-counter';
  anchor: 'grid:center' | 'cell:winning' | 'hud';
  durationMs: number;
}

export const textAnimations: TextAnimationEntry[] = [
  {
    id: 'text.win.countUp',
    name: 'Win Amount Count-Up (celebration)',
    description: 'Amount text ticks 0 -> total over 48 steps, outQuad-eased progress. Used inside win-screen tiers.',
    version: '1.0.0',
    implemented: false,
    kind: 'counter-tick',
    anchor: 'grid:center',
    durationMs: 1800, // representative (level 2); = 1100 + level*350
    // @ts-expect-error proposed: steps:48, easing:'outQuad', formatter: money()
    steps: 48, easing: 'outQuad',
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.win.runningTick',
    name: 'Running Win Tick (per connection)',
    description: 'HUD WIN value bumps each time a ways-connection resolves (engine setWin per line). No tween; discrete steps gated by 150ms stepPause + per-step connect sound (rising pitch).',
    version: '1.0.0',
    implemented: false,
    kind: 'counter-tick',
    anchor: 'hud',
    durationMs: 150, // stepPause between connections
    // @ts-expect-error proposed:
    perStepSound: 'connect(stepIndex)',
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.banner.flashMessage',
    name: 'Banner Flash (toast)',
    description: 'Center toast: pop in scale 0.8->1 outBack 200ms, hold 900ms, fade out 400ms. Used for "+N FREE SPINS" retrigger and balance warnings.',
    version: '1.0.0',
    implemented: false,
    kind: 'banner-flash',
    anchor: 'grid:center',
    durationMs: 1500, // 200 popIn + 900 hold + 400 fadeOut
    // @ts-expect-error proposed:
    popScale: [0.8, 1], popMs: 200, popEasing: 'outBack', holdMs: 900, fadeOutMs: 400,
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.fs.multiplierBadge',
    name: 'FS Multiplier Badge (sticky)',
    description: 'HUD "xN" box. Grows +perSpin EVERY free spin (start 2, +3/spin, cap 5000). Engine calls setFSMultiplier directly each spin; instant text swap.',
    version: '1.0.0',
    implemented: false,
    kind: 'badge-set',
    anchor: 'hud',
    durationMs: 0, // instant text set
    // @ts-expect-error proposed multiplier model:
    multiplierModel: { start: 2, perSpin: 3, max: 5000, growsEverySpin: true },
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.fs.multiplierBadge.flash',
    name: 'FS Multiplier Badge Flash (pop+fly, UNUSED in current engine)',
    description: 'flashMultiplier(): big xN pops at grid center (alpha 130ms outQuad, scale 0.4->1.18 180ms outBack), holds 150ms, flies up to badge (pos/scale->0.32/alpha 240ms inQuad), then badge bump 1.3->1 170ms outBack. Defined in ui.js but NOT called by engine (engine uses badge-set). Include as implemented:false alt presentation.',
    version: '1.0.0',
    implemented: false,
    kind: 'fly-on-multiply',
    anchor: 'grid:center',
    durationMs: 940, // 180 + 150 + 240 + 170 (overlapping fades)
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.fs.multiplyWin',
    name: 'FS Spin-End Multiply (token fly-on + count-up)',
    description: 'Per FS spin with base win and m>1: base amount pops at center (alpha 150ms, scale 0.8->1 200ms outBack), hold 160ms, "×m" token flies from badge to amount (pos 320ms + scale ->1.4 320ms inQuad) with win sound(2), amount count-up base->final over 22 steps x14ms (~308ms) with scale pop 1.32->1 240ms outBack, hold 420ms, fade out 200ms.',
    version: '1.0.0',
    implemented: false,
    kind: 'fly-on-multiply',
    anchor: 'grid:center',
    durationMs: 1558, // 200 + 160 + 320 + 308 + 420 + ~150 overlap; EXCEEDS 1.5s win-clear (see invariantFit)
    // @ts-expect-error proposed:
    countUpSteps: 22, stepMs: 14, soundLevel: 2,
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
  {
    id: 'text.fs.counter',
    name: 'Free Spins Counter "done / total"',
    description: 'HUD fsCountText updated each spin via updateFreeSpins(spin,total). Instant; total grows on retrigger.',
    version: '1.0.0',
    implemented: false,
    kind: 'fs-counter',
    anchor: 'hud',
    durationMs: 0,
    compatibleGrids: ['5x5'], compatibleModels: ['ways'],
  },
];
