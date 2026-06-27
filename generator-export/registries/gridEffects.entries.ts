// gridEffects.ts — GridEffectEntry items extracted from src/grid.js (Chain Games, prison theme).
// GridEffectEntry { id, name, description, version, implemented, trigger, scope, duration(s), intensity }
// All entries: compatibleGrids ['5x5'] (raw values are CELL=86 / GRID 438x438 specific; pattern generalizes),
// compatibleModels ['ways'].

export const gridEffects: GridEffectEntry[] = [
  // (a) Scatter SWEAT anticipation: remaining reels drop in slow-motion once 2+ scatters landed.
  {
    id: 'sweat-slow-drop',
    name: 'Scatter Sweat — Slow Reel Drop',
    description:
      'Once the 2nd scatter has landed, every not-yet-dropped reel falls in slow motion ' +
      '(dropDuration 430ms x sweatSlow 1.7 = 731ms), with a wider per-row stagger (70ms vs 30ms normal) ' +
      'and a 200ms hold (sweatPause) after each reel settles. Drives the anticipation that one more scatter triggers FS. ' +
      'Source: src/grid.js _animateDrop + _dropColumn.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2 (during reel drop, remaining reels)',
    scope: 'reel',
    duration: 0.731, // per remaining reel; full sweat sequence = sum over remaining reels (see implementationReference)
    intensity: 'strong',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // (b) Scatter ORBIT light: comets + track ring orbiting each landed scatter cell.
  {
    id: 'scatter-orbit-light',
    name: 'Scatter Orbit Light',
    description:
      'Two additive "comet" sprites (big R=cell*0.44 at angle 0, small cell*0.28 opposite) orbit a landed scatter ' +
      'on radius R=cell*0.48, behind a faint additive track ring (cell*1.1) that fades to alpha 0.6 over 300ms. ' +
      'Full 360deg rotation period = 820ms, looping until the FS-trigger burst. Couples a breathing glow pulse ' +
      '(see grid-glow-pulse). Per-scatter, anchored to the winning/scatter cell. Source: src/grid.js _buildOrbit/startScatterOrbit.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2 (per landed scatter cell)',
    scope: 'specific-cells',
    duration: 0.82, // one rotation; loops indefinitely while sweat is active
    intensity: 'medium',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // breathing glow pulse coupled to the orbit (startGlowPulse / _doPulse on the scatter cell)
  {
    id: 'scatter-glow-pulse',
    name: 'Scatter Glow Pulse (breathing)',
    description:
      'Symbol scale 1.0->1.12, radial glow alpha 0.34<->0.85, dark backdrop alpha 0.25<->0.5, each leg 340ms outQuad, ' +
      'ping-pong looping. Runs on each orbiting scatter cell for the "alive/tension" feel. Source: src/grid.js startGlowPulse/_doPulse.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2 (per landed scatter cell, coupled to orbit)',
    scope: 'specific-cells',
    duration: 0.68, // full ping-pong cycle (340ms up + 340ms down); loops
    intensity: 'medium',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // (c) POLICE lights: red/blue alternating glow over the whole grid during anticipation.
  {
    id: 'police-lights',
    name: 'Police Lights (red/blue alternating)',
    description:
      'Two large additive radial glows (red 255,48,48 at grid 16% width; blue 64,118,255 at 84% width; ' +
      'each sized GRID_W*0.95 x GRID_H*1.5, vertically centered). Alpha alternates 0.6<->0.12 every 230ms ' +
      '(setInterval) for the prison/siren mood. Fades to 0 over 260ms on stop. Full-grid wash. ' +
      'Source: src/grid.js _startPolice/_stopPolice.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2 (anticipation active)',
    scope: 'full-grid',
    duration: 0.23, // one alternation tick; persists (looping) for full sweat duration, 260ms fade-out
    intensity: 'strong',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // (d) COLUMN highlights: gold frame + dim strip + warm glow on reels where the next scatter could land.
  {
    id: 'sweat-column-highlight',
    name: 'Sweat Column Highlight',
    description:
      'Per pending reel: dark dim strip (0x070710, rounded r8) under a warm additive glow strip (glowTex, ' +
      'cell*1.6 x gridH*1.05) under a gold frame (4.5px 0xffd633 + 1.5px inner 0xffffff@0.7, rounded). ' +
      'Pending-but-inactive reel: dim 0.42 / glow 0.4 / frame 0.6. The ACTIVE (currently dropping) reel: ' +
      'dim 0.2 / glow 0.85->1.0 / frame 1.0 with a glow pulse (alpha 0.6<->1.0, 300ms legs). All transitions 200ms outQuad; ' +
      'fade-out 220-240ms. Marks "here the next scatter could fall". Source: src/grid.js _colHighlight/_setSweatColumns/_pulseCol/_fadeCol.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 2 (per pending reel; active reel pulses)',
    scope: 'reel',
    duration: 0.6, // active-reel pulse cycle (300ms up + 300ms down); persists while reel is pending
    intensity: 'strong',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // (e) SHOCKWAVE ring inside _juiceWin: expanding additive ring on each winning cell.
  {
    id: 'win-shockwave-ring',
    name: 'Win Shockwave Ring',
    description:
      'On each winning cell, an additive ring sprite (ringTex, starts cell*0.85, alpha 0.66) expands to scale 1.95x ' +
      'while fading alpha->0 over 330ms outQuad, then is destroyed. Part of the procedural win pop (_juiceWin). ' +
      'Anchored to the winning cell. Source: src/grid.js _juiceWin (ring block).',
    version: '1.0.0',
    implemented: false,
    trigger: 'any win (per winning cell, procedural-juice path)',
    scope: 'specific-cells',
    duration: 0.33,
    intensity: 'medium',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },

  // (f) FREE SPINS transition: whole grid rotates ~2.5 turns + shrinks to 0.02 + fades, then restores.
  {
    id: 'fs-transition-spin-out',
    name: 'Free Spins Transition — Spin/Shrink Out',
    description:
      'Whole grid pivots about its center (GRID_W/2,GRID_H/2): rotation 0->Math.PI*2.5 (2.5 turns), ' +
      'scale 1->0.02, alpha 1->0, all 600ms inQuad, mask removed during spin so it is not clipped; board cleared after. ' +
      'Source: src/grid.js playFSTransition.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 3 (free spins triggered)',
    scope: 'full-grid',
    duration: 0.6,
    intensity: 'strong',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },
  {
    id: 'fs-transition-spin-in',
    name: 'Free Spins Transition — Spin/Scale In (restore)',
    description:
      'Optional restore: grid from rotation -Math.PI*2, scale 0.05, alpha 0 back to rotation 0 (520ms outCubic), ' +
      'scale 1 (520ms outBack), alpha 1 (360ms outQuad); pivot/mask restored. Source: src/grid.js restoreFromTransition.',
    version: '1.0.0',
    implemented: false,
    trigger: 'free spins start (restore after spin-out)',
    scope: 'full-grid',
    duration: 0.52,
    intensity: 'strong',
    compatibleGrids: ['5x5'],
    compatibleModels: ['ways'],
  },
];
