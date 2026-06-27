// ============================================================
// canvasLayers.ts — Layers 1/2/3 (background · reel frame/chrome · reel backdrop)
// PROPOSED interface (confirm fields with dev). These are the static chrome layers
// behind the symbols. Reel frame is currently DRAWN procedurally (placeholder wood);
// the spec marks "image = Stage 3" so an art frame can replace it later via asset-swap.
// SOURCE: src/ui.js _buildFrame() + COL palette; styles.css background.
// ============================================================

export interface CanvasLayerEntry { // extends RegistryEntry { id,name,description,version,implemented }
  id: string;
  name: string;
  description: string;
  version: string;
  implemented: boolean;
  layer: 'background' | 'reel-frame' | 'reel-backdrop';
  scope: 'full-canvas' | 'full-grid';
  compatibleGrids: string[];
  compatibleModels: string[];
  // free-form per-layer params (renderer reads these); kept declarative + grid-relative.
  params: Record<string, unknown>;
}

export const canvasLayers: CanvasLayerEntry[] = [
  {
    id: 'bg-prison-yard',
    name: 'Background — prison yard',
    description: 'Full-canvas themed background image behind everything (watchtowers + spotlights). Asset-swappable.',
    version: '1.0.0',
    implemented: true,
    layer: 'background',
    scope: 'full-canvas',
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
    params: { src: 'assets/background.jpg', fit: 'cover', position: 'center' },
  },
  {
    id: 'reel-frame-wood',
    name: 'Reel frame — wood (procedural placeholder)',
    description:
      'Rounded wood frame around the playfield. Window = the grid (gridW x gridH) at (gridX,gridY). ' +
      'Procedural placeholder: 3 stacked rounded-rects (outer dark, mid wood, inner light panel). ' +
      'Replace with a frame PNG (Stage 3) whose transparent window = grid size; ~28px bleed/side is current, up to ~50px ("1cm") is fine. ' +
      'Bottom has only ~15px before the control bar — a thick bottom border tucks behind it cleanly.',
    version: '1.0.0',
    implemented: true,
    layer: 'reel-frame',
    scope: 'full-grid',
    compatibleGrids: ['5x5'], // geometry authored for 5x5; window math generalizes
    compatibleModels: ['ways', 'payline'],
    params: {
      // anchor: grid:bounds (the playfield rectangle). All px below are design-space; map to cell metrics.
      pad: 22,
      cornerRadius: { outer: 22, mid: 18, panel: 12 },
      // draw order (back->front), each as a rounded-rect inset from the grid bounds:
      layers: [
        { fill: 0x4a2a12, inset: -28, radius: 22 }, // woodDark outer  (gx-28, gy-28, gw+56, gh+56)
        { fill: 0x6b3f1d, inset: -22, radius: 18 }, // wood mid
        { fill: 0xd7dce1, inset: -8,  radius: 12 }, // light inner panel (== reel-backdrop top)
      ],
      shadowScrim: { sizePlus: [240, 220], alpha: 0.42 }, // soft radial scrim so the board "sits" in the scene
      assetVariant: { src: 'assets/ui/overlays/<frame>.png (Stage 3)', windowMustMatch: 'gridW x gridH' },
    },
  },
  {
    id: 'reel-backdrop-light',
    name: 'Reel backdrop — light panel + cell grid',
    description:
      'Light board behind the symbols (makes dark symbols read) plus the thin cell separator lines. ' +
      'Grid lines drawn at every cell boundary (COLS+1 verticals, ROWS+1 horizontals).',
    version: '1.0.0',
    implemented: true,
    layer: 'reel-backdrop',
    scope: 'full-grid',
    compatibleGrids: ['5x5', '5x3'],
    compatibleModels: ['ways', 'payline'],
    params: {
      panelColor: 0xd7dce1,
      cellLineColor: 0xb4bbc3,
      cellLineWidth: 2,
      cellLineAlpha: 0.8,
      // line positions: x = gridX + c*(cell+gap) - gap/2 for c in 0..cols; y likewise for rows.
    },
  },
];
