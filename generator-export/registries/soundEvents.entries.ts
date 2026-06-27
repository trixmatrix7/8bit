// src/registries/soundEvents.ts
// PROPOSED interface (confirm fields with dev) — inferred from RegistryEntry base + compose table.
//
// interface SoundEventEntry extends RegistryEntry {
//   trigger: string;                       // 'any win' | 'win connection' | 'reel stop n' | ...
//   type: 'procedural' | 'file';
//   loop?: boolean;                        // default false
//   src?: string;                          // when type==='file'
//   fallback?: string;                     // id of a procedural entry to use when src 404s
//   params?: SynthParams;                  // when type==='procedural'
//   compatibleGrids?: string[];
//   compatibleModels?: ('ways' | 'payline')[];
// }
//
// All procedural cues feed a master GainNode (master.gain = 0.5) -> ctx.destination.
// Music uses its own gain node (musicGain.gain = 0.42) -> ctx.destination (independent toggle).
// SynthParams below mirror the engine's two primitives:
//   _tone({freq,dur,type,gain,attack=0.005,slideTo,when=0})
//       envelope: gain 0.0001 -> linearRamp(gain) over `attack`s -> expRamp(0.0001) over `dur`s;
//       slideTo => osc.frequency.exponentialRampToValueAtTime over `dur`.
//   _noise({dur,gain,freq,sweepTo,type='bandpass'})
//       white-noise buffer (Math.random fill — COSMETIC, not outcome) through BiquadFilter(type);
//       filter freq expRamps freq->sweepTo over dur; gain expRamps gain->0.0001 over dur.

export const soundEvents: SoundEventEntry[] = [
  {
    id: 'sfx.click',
    name: 'UI Click',
    description: 'Short bright triangle blip on any primary button press (spin, bet +/-).',
    version: '1.0.0',
    implemented: false,
    trigger: 'ui button press',
    type: 'procedural',
    params: { tones: [{ freq: 680, dur: 0.05, type: 'triangle', gain: 0.12 }] },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.toggle',
    name: 'UI Toggle',
    description: 'Square-wave tick for on/off switches (sound/music toggles).',
    version: '1.0.0',
    implemented: false,
    trigger: 'ui toggle switch',
    type: 'procedural',
    params: { tones: [{ freq: 520, dur: 0.06, type: 'square', gain: 0.08 }] },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.spin',
    name: 'Spin Start',
    description: 'Filtered noise sweep up + low sine pitch-up at the moment reels start spinning.',
    version: '1.0.0',
    implemented: false,
    trigger: 'spin start',
    type: 'procedural',
    params: {
      noise: [{ dur: 0.28, gain: 0.07, freq: 500, sweepTo: 2600, type: 'bandpass' }],
      tones: [{ freq: 180, dur: 0.22, type: 'sine', gain: 0.06, slideTo: 420 }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.drop',
    name: 'Reel Drop / Land',
    description: 'Per-reel thud on stop: low sine body + warm triangle + lowpass click transient. Pitch lowers per reel index (reel anchor).',
    version: '1.0.0',
    implemented: false,
    trigger: 'reel stop n', // anchor: reel(n); n = column 0..4
    type: 'procedural',
    params: {
      // base = 165 - col*8  -> col0=165, col1=157, col2=149, col3=141, col4=133 Hz
      perReel: { baseFormula: '165 - col*8' },
      tones: [
        { freqExpr: 'base', dur: 0.16, type: 'sine', gain: 0.18, slideToExpr: 'base*0.62' },
        { freqExpr: 'base*1.5', dur: 0.10, type: 'triangle', gain: 0.07, slideToExpr: 'base' },
      ],
      noise: [{ dur: 0.06, gain: 0.09, freq: 2200, sweepTo: 500, type: 'lowpass' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.connect',
    name: 'Win Connection (handcuff click-clack)',
    description: 'Metallic square click-clack per win connection; pitch rises per cascade/connection step. Anchored to each newly-connecting cell:winning.',
    version: '1.0.0',
    implemented: false,
    trigger: 'win connection step', // anchor: cell:winning, sequenced per connection
    type: 'procedural',
    params: {
      // s = min(step,12); f = 1500 + s*110  (rising pitch per connection)
      stepFormula: 'f = 1500 + min(step,12)*110',
      tones: [
        { freqExpr: 'f', dur: 0.045, type: 'square', gain: 0.08, when: 0 },
        { freqExpr: 'f*1.18', dur: 0.05, type: 'square', gain: 0.075, when: 0.06 },
        { freqExpr: 'f*0.88', dur: 0.04, type: 'triangle', gain: 0.04, when: 0.06 },
      ],
      noise: [{ dur: 0.035, gain: 0.05, freq: 4200, sweepTo: 2200, type: 'bandpass' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways'],
  },
  {
    id: 'sfx.tumble',
    name: 'Tumble Refill',
    description: 'Triangle + sine pair on each tumble/cascade refill; pitch rises per step.',
    version: '1.0.0',
    implemented: false,
    trigger: 'tumble/cascade step',
    type: 'procedural',
    params: {
      // f = 480 + min(step,10)*55
      stepFormula: 'f = 480 + min(step,10)*55',
      tones: [
        { freqExpr: 'f', dur: 0.09, type: 'triangle', gain: 0.12 },
        { freqExpr: 'f*1.5', dur: 0.07, type: 'sine', gain: 0.06 },
      ],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways'],
  },
  {
    id: 'sfx.win',
    name: 'Win Arpeggio',
    description: 'Ascending sine arpeggio for a win; more/higher notes at higher win tiers (level 0..4 -> n = min(6, 3+level) notes, 75ms apart).',
    version: '1.0.0',
    implemented: false,
    trigger: 'any win', // intensity scales with win tier `level`
    type: 'procedural',
    params: {
      notes: [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568],
      noteCountFormula: 'n = min(6, 3 + level)',
      perNote: { dur: 0.2, type: 'sine', gain: 0.16, stagger: 0.075 },
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.scatter',
    name: 'Scatter Note',
    description: 'Two stacked sine notes (1318.5 + 1760 Hz) when a scatter symbol resolves.',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatter symbol resolved',
    type: 'procedural',
    params: {
      tones: [
        { freq: 1318.5, dur: 0.22, type: 'sine', gain: 0.18, when: 0 },
        { freq: 1760, dur: 0.22, type: 'sine', gain: 0.10, when: 0.02 },
      ],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.scatterReveal',
    name: 'Scatter Reveal Ding',
    description: 'Bright two-sine ding + airy noise when an additional scatter is revealed during anticipation.',
    version: '1.0.0',
    implemented: false,
    trigger: 'additional scatter revealed during anticipation',
    type: 'procedural',
    params: {
      tones: [
        { freq: 1320, dur: 0.16, type: 'sine', gain: 0.16, when: 0 },
        { freq: 1980, dur: 0.18, type: 'sine', gain: 0.10, when: 0.04 },
      ],
      noise: [{ dur: 0.12, gain: 0.06, freq: 5000, sweepTo: 2500, type: 'bandpass' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.tension',
    name: 'Scatter Tension Riser',
    description: 'Per-reel rising sawtooth (slide up 25%) building tension at 2+ scatters.',
    version: '1.0.0',
    implemented: false,
    trigger: 'reel stop with 2+ scatters', // anchor: reel(n), step increments per reel
    type: 'procedural',
    params: {
      // f = 280 + step*55
      stepFormula: 'f = 280 + step*55',
      tones: [{ freqExpr: 'f', dur: 0.34, type: 'sawtooth', gain: 0.07, slideToExpr: 'f*1.25' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.scatterWin',
    name: 'Scatter Win Fanfare (Free Spins trigger)',
    description: 'Procedural fanfare on FS trigger: 5-note rising triangle arpeggio (C5..E6, 85ms apart) + long bandpass noise sweep. Stops the sweat siren first. ~840ms total — exceeds the 1.5s win-clear cap is fine here (mega-celebration, cancellable).',
    version: '1.0.0',
    implemented: false,
    trigger: 'scatterCount >= 3 (free spins trigger)',
    type: 'procedural',
    params: {
      preAction: 'stopSweat()',
      notes: [523, 659, 784, 1046, 1318],
      perNote: { dur: 0.32, type: 'triangle', gain: 0.16, stagger: 0.085 },
      noise: [{ dur: 0.5, gain: 0.05, freq: 800, sweepTo: 4000, type: 'bandpass' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.whoosh',
    name: 'Free-Spins Transition Whoosh',
    description: 'Transition whoosh when the grid spins into Free Spins: bandpass noise sweep up + descending sine.',
    version: '1.0.0',
    implemented: false,
    trigger: 'free-spins grid transition',
    type: 'procedural',
    params: {
      noise: [{ dur: 0.5, gain: 0.12, freq: 300, sweepTo: 3000, type: 'bandpass' }],
      tones: [{ freq: 400, dur: 0.45, type: 'sine', gain: 0.08, slideTo: 90 }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.siren',
    name: 'Police Siren (Yelp)',
    description: 'Themed "yelp" siren: two detuned sawtooth oscillators (detune +10c) through a bandpass (1250 Hz, Q=5), sweeping 660->1180 Hz every 0.30s for `dur` (default 1.4s). Envelope: ramp to 0.12 over 50ms, hold, expRamp out over last 140ms.',
    version: '1.0.0',
    implemented: false,
    trigger: 'prison/alarm themed win moment',
    type: 'procedural',
    params: {
      defaultDur: 1.4,
      bandpass: { freq: 1250, Q: 5 },
      oscillators: [
        { type: 'sawtooth', detune: 0 },
        { type: 'sawtooth', detune: 10 },
      ],
      sweep: { lo: 660, hi: 1180, period: 0.30 },
      envelope: { attack: 0.05, peak: 0.12, releaseStart: 'dur-0.14', releaseTo: 0.0001 },
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.sweatLoop',
    name: 'Sweat / Anticipation Siren Loop',
    description: 'Looped anticipation bed. Primary: file assets/audio/sweat_loop.ogg (loop=true, gain 0.5). If the file 404s, falls back to procedural rising pulse (sfx.sweatLoop.fallback). Started by startSweat(), stopped by stopSweat()/scatterWin().',
    version: '1.0.0',
    implemented: false,
    trigger: 'anticipation start (1+ scatter landing)',
    type: 'file',
    loop: true,
    src: 'assets/audio/sweat_loop.ogg',
    fallback: 'sfx.sweatLoop.fallback',
    params: { gain: 0.5 },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'sfx.sweatLoop.fallback',
    name: 'Sweat Loop Procedural Fallback',
    description: 'Procedural fallback when sweat_loop.ogg is missing: a rising pulse re-triggered every 480ms (sawtooth tone sliding 220->300 Hz + bandpass noise sweep 600->1400 Hz). Loops until stopSweat().',
    version: '1.0.0',
    implemented: false,
    trigger: 'anticipation start (file missing)',
    type: 'procedural',
    loop: true,
    params: {
      retriggerMs: 480,
      tones: [{ freq: 220, dur: 0.5, type: 'sawtooth', gain: 0.05, slideTo: 300 }],
      noise: [{ dur: 0.4, gain: 0.03, freq: 600, sweepTo: 1400, type: 'bandpass' }],
    },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
  {
    id: 'music.loop',
    name: 'Background Music Loop',
    description: 'Background music bed. File assets/audio/music_loop.ogg, loop=true, on its own gain node (0.42) independent of SFX so the music toggle only affects this. Loaded + started on first user gesture (unlock).',
    version: '1.0.0',
    implemented: false,
    trigger: 'app unlock / first user gesture (toggle: music on)',
    type: 'file',
    loop: true,
    src: 'assets/audio/music_loop.ogg',
    params: { gain: 0.42, ownGainNode: true, independentToggle: true },
    compatibleGrids: ['5x3', '5x5'],
    compatibleModels: ['ways', 'payline'],
  },
];
