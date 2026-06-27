// ============================================================
// themes.ts — Layer 12 (theme: grid + symbol set + palette + bg)
// PROPOSED interface (confirm fields with dev). This is "the grid with symbol
// placeholders": the 9-symbol set, per-kind sizing, the placeholder colors/labels
// (real art is PNG -> asset-swap later), the board palette, and the grid metrics.
// SOURCE: src/config.js (COLS/ROWS/CELL/GAP/geometry, SYMBOLS, SYMBOL_SCALE),
//         src/ui.js (COL palette), styles.css (background).
// ============================================================

export interface ThemeSymbol {
  id: string;
  name: string;
  kind: 'royal' | 'mid' | 'high' | 'wild' | 'scatter';
  label: string;            // placeholder text drawn on the tile when no art is swapped in
  placeholderColor: number; // hex — placeholder fill until real art is asset-swapped
  baseScale: number;        // tile-size multiplier for this symbol (per-kind hierarchy)
  tex: string;              // real-art filename stem (assets/symbols/<tex>.png) for asset-swap
}

export interface ThemeEntry { // extends RegistryEntry { id,name,description,version,implemented }
  id: string;
  name: string;
  description: string;
  version: string;
  implemented: boolean;
  compatibleGrids: string[];
  compatibleModels: string[];

  // Grid metrics. Design space is a 16:9 logical canvas (renderer scales to device px).
  // All downstream layers use grid-relative anchors; these absolute values are the
  // single source the renderer derives cell metrics from.
  grid: {
    cols: number; rows: number; cell: number; gap: number;
    designW: number; designH: number;
    gridX: number; gridY: number; gridW: number; gridH: number; // gridX/Y = top-left of playfield
  };

  // Board / chrome palette (hex).
  palette: {
    frame: number;      // wood frame mid
    frameDark: number;  // wood frame outer/shadow
    panel: number;      // light board behind symbols
    cellLine: number;   // cell separator lines
  };

  symbols: ThemeSymbol[];
  wildId: string;
  scatterId: string;

  background: { src: string; fit: 'cover' | 'contain' };
}

export const chainGamesPrisonTheme: ThemeEntry = {
  id: 'theme-chaingames-prison',
  name: 'Chain Games — Prison',
  description:
    '5x5 prison-themed ways slot. 9 symbols (3 metal royals, 2 mid props, 2 character highs, wild, scatter). ' +
    'Real art is PNG (assets/symbols/*.png); placeholderColor/label render the set with zero art for the generator.',
  version: '1.0.0',
  implemented: true, // pure data — renders immediately with placeholders, swap art later

  compatibleGrids: ['5x5'],
  compatibleModels: ['ways'],

  grid: {
    cols: 5, rows: 5, cell: 86, gap: 2,
    designW: 1200, designH: 675,
    gridX: 381, gridY: 90, gridW: 438, gridH: 438, // (1200-438)/2 = 381 -> horizontally centered
  },

  palette: {
    frame: 0x6b3f1d,     // COL.wood
    frameDark: 0x4a2a12, // COL.woodDark
    panel: 0xd7dce1,     // COL.panel  (light board behind symbols)
    cellLine: 0xb4bbc3,  // COL.cellLine
  },

  // baseScale = CONFIG.SYMBOL_SCALE by kind (royal 0.82, mid/high/wild 1.0) + scatter 1.34 (overlaps cell).
  symbols: [
    { id: 'K',       name: 'K',        kind: 'royal',   label: 'K',       placeholderColor: 0x9aa1a9, baseScale: 0.82, tex: 'symbol_low_e' },
    { id: 'Q',       name: 'Q',        kind: 'royal',   label: 'Q',       placeholderColor: 0x9aa1a9, baseScale: 0.82, tex: 'symbol_low_f' },
    { id: 'J',       name: 'J',        kind: 'royal',   label: 'J',       placeholderColor: 0x9aa1a9, baseScale: 0.82, tex: 'symbol_low_g' },
    { id: 'CUFFS',   name: 'Hammer',   kind: 'mid',     label: 'Hammer',  placeholderColor: 0x8c8f96, baseScale: 1.0,  tex: 'symbol_mid_c' },
    { id: 'WHISKEY', name: 'Messer',   kind: 'mid',     label: 'Messer',  placeholderColor: 0xb5bcc4, baseScale: 1.0,  tex: 'symbol_mid_d' },
    { id: 'BOSS1',   name: 'Waerter',  kind: 'high',    label: 'Guard',   placeholderColor: 0x3a6ea5, baseScale: 1.0,  tex: 'symbol_high_a' },
    { id: 'BOSS2',   name: 'Haeftling', kind: 'high',   label: 'Inmate',  placeholderColor: 0xd2762e, baseScale: 1.0,  tex: 'symbol_high_b' },
    { id: 'W',       name: 'Wild',     kind: 'wild',    label: 'WILD',    placeholderColor: 0x8a5cff, baseScale: 1.0,  tex: 'symbol_wild' },
    { id: 'SC',      name: 'Scatter',  kind: 'scatter', label: 'SCATTER', placeholderColor: 0x22c7d6, baseScale: 1.34, tex: 'symbol_scatter' },
  ],
  wildId: 'W',
  scatterId: 'SC',

  background: { src: 'assets/background.jpg', fit: 'cover' },
};
