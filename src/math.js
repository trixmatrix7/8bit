/* ============================================================
   MATH — kanonische, reine Spiellogik (Browser + Node).
   Zieht Zufall NUR über eine übergebene rng()-Funktion [0,1).
   Dieselbe Datei wird vom Spiel (engine.js) und vom Simulator
   (sim.js) benutzt -> der gemessene RTP gilt 1:1 fürs echte Spiel.

   Scatter-Pays sind positionsunabhängig: ein Symbol zahlt nach
   ANZAHL im Raster. Deshalb genügt fürs Mathe-Modell ein flaches
   Array von 30 Symbolen (engine.js macht daraus die Animation).
   ============================================================ */
(function () {
  const root = typeof window !== "undefined" ? window : globalThis;
  const LF = (root.LF = root.LF || {});

  const M = {};

  // Lazily: Cumulative-Gewichtstabelle für schnelle gewichtete Auswahl
  let _cum = null, _cumTotal = 0, _cumSyms = null;
  function buildCum() {
    const C = LF.CONFIG;
    _cumSyms = C.SYMBOLS;
    _cum = new Float64Array(_cumSyms.length);
    let t = 0;
    for (let i = 0; i < _cumSyms.length; i++) { t += _cumSyms[i].weight; _cum[i] = t; }
    _cumTotal = t;
  }
  M.pick = function (rng) {
    if (!_cum) buildCum();
    const r = rng() * _cumTotal;
    for (let i = 0; i < _cum.length; i++) if (r < _cum[i]) return _cumSyms[i];
    return _cumSyms[_cumSyms.length - 1];
  };

  // Nachrutsch-Pick OHNE Scatter: Scatter landen nur beim initialen Walzendrop,
  // nicht beim Tumble-Nachfüllen (verhindert Scatter-Akkumulation/Endlos-Retrigger).
  let _cumP = null, _cumPTotal = 0, _cumPSyms = null;
  function buildCumP() {
    const C = LF.CONFIG;
    _cumPSyms = C.SYMBOLS.filter((s) => s.kind !== "scatter");
    _cumP = new Float64Array(_cumPSyms.length);
    let t = 0;
    for (let i = 0; i < _cumPSyms.length; i++) { t += _cumPSyms[i].weight; _cumP[i] = t; }
    _cumPTotal = t;
  }
  M.pickNoSc = function (rng) {
    if (!_cumP) buildCumP();
    const r = rng() * _cumPTotal;
    for (let i = 0; i < _cumP.length; i++) if (r < _cumP[i]) return _cumPSyms[i];
    return _cumPSyms[_cumPSyms.length - 1];
  };

  // WAYS-Pay eines Symbols bei N zusammenhängenden Walzen (von links), PRO WAY,
  // skaliert mit PAY_SCALE (RTP-Stellschraube).
  M.waysPay = function (def, reels) {
    if (!def.pays) return 0;
    let best = 0;
    for (const th in def.pays) if (reels >= +th) best = Math.max(best, def.pays[th]);
    return best * (LF.CONFIG.PAY_SCALE || 1);
  };

  // WAYS-Auswertung. reels[c] = Array der Symbol-ids in Walze c (Länge ROWS).
  // Ein Symbol gewinnt, wenn es (mit Wild als Joker) ab Walze 1 auf
  // zusammenhängenden Walzen liegt. Ways = Produkt der Treffer pro Walze.
  // Gewinn = waysPay(reels) × Ways. Jedes Symbol zahlt eigenständig (Summe).
  // -> { totalX, lines:[{id,reels,ways,x}] }
  M.waysEval = function (reels) {
    const C = LF.CONFIG, ID = LF.SYMBOL_BY_ID, minR = C.MIN_WAYS_REELS || 3;
    const cols = reels.length;
    const wildR = new Array(cols).fill(0);
    const cntR = new Array(cols);
    for (let c = 0; c < cols; c++) {
      cntR[c] = {};
      const col = reels[c];
      for (let r = 0; r < col.length; r++) {
        const id = col[r]; if (id == null) continue;
        const k = ID[id].kind;
        if (k === "wild") wildR[c]++;
        else if (k === "scatter") { /* zählt nicht für Pays */ }
        else cntR[c][id] = (cntR[c][id] || 0) + 1;
      }
    }
    let totalX = 0; const lines = [];
    for (const sym of C.SYMBOLS) {
      if (sym.kind === "wild" || sym.kind === "scatter" || !sym.pays) continue;
      let ways = 1, nr = 0;
      for (let c = 0; c < cols; c++) {
        const cnt = (cntR[c][sym.id] || 0) + wildR[c];
        if (cnt === 0) break;
        ways *= cnt; nr++;
      }
      if (nr >= minR) {
        const pay = M.waysPay(sym, nr);
        if (pay > 0) { const x = pay * ways; totalX += x; lines.push({ id: sym.id, reels: nr, ways, x }); }
      }
    }
    return { totalX, lines };
  };

  /* ---------- Sim/Modell (frische Walzen, KEIN Tumble) ---------- */
  function fillReels(rng) {
    const C = LF.CONFIG, cap = C.MAX_SCATTERS || 5;
    const reels = new Array(C.COLS); let sc = 0;
    for (let c = 0; c < C.COLS; c++) {
      reels[c] = new Array(C.ROWS);
      for (let r = 0; r < C.ROWS; r++) {
        let s = M.pick(rng);
        if (s.kind === "scatter") { if (sc >= cap) s = M.pickNoSc(rng); else sc++; }
        reels[c][r] = s.id;
      }
    }
    return reels;
  }
  M.newBoardReels = fillReels;
  function countScattersReels(reels) {
    let s = 0;
    for (let c = 0; c < reels.length; c++) for (let r = 0; r < reels[c].length; r++) if (reels[c][r] === "SC") s++;
    return Math.min(s, LF.CONFIG.MAX_SCATTERS || 5);
  }

  M.triggerAward = function (scatters) {
    const t = LF.CONFIG.FREESPINS.trigger;
    let a = 0;
    for (const k in t) if (scatters >= +k) a = t[k];
    return a;
  };

  // Retrigger-Spins für eine Scatter-Anzahl (analog triggerAward: höchste passende Schwelle).
  M.retriggerSpins = function (scatters) {
    const rt = LF.CONFIG.FREESPINS.retriggerByScatters || {};
    let a = 0;
    for (const k in rt) if (scatters >= +k) a = rt[k];
    return a;
  };

  M.runFreeSpins = function (rng, award) {
    const C = LF.CONFIG;
    const mc = C.FREESPINS.multiplier;
    const maxSpins = C.FREESPINS.maxSpins || 400;
    let left = award, fsWin = 0, done = 0;
    let m = mc.start || 1; // Gewinn-Multiplikator: gilt fürs ganze Feature, steigt JEDEN Spin
    while (left > 0 && done < maxSpins) {
      left--; done++;
      const reels = fillReels(rng);
      const w = M.waysEval(reels).totalX;
      fsWin += w * m;                                       // Spin-Win × aktueller Multi
      m = Math.min(mc.max || 100, m + (mc.perSpin || 1));   // Multi wächst mit JEDEM Freispiel
      left += M.retriggerSpins(countScattersReels(reels));  // Retrigger nach Config-Schwelle
    }
    return fsWin;
  };

  /* ============================================================
     BOOK FREE SPINS — Expanding-Symbol-Feature.
     1–3 zufällig gezogene Symbole expandieren voll auf jede Walze, auf der
     sie landen. Pay = base × coverMult[bedeckte Walzen] × payScale, je Special.
     KEIN Wild in FS. Nur die gezogenen Symbole zahlen. Reine Logik (Sim == Spiel).
     ============================================================ */
  // Gewichts-Cums OHNE Wild (FS-Fill). _B = inkl. Scatter (Retrigger), _BN = ohne Scatter.
  let _cumB = null, _cumBTotal = 0, _cumBSyms = null;
  let _cumBN = null, _cumBNTotal = 0, _cumBNSyms = null;
  function buildCumBook() {
    const C = LF.CONFIG;
    _cumBSyms = C.SYMBOLS.filter((s) => s.kind !== "wild");
    _cumB = new Float64Array(_cumBSyms.length);
    let t = 0; for (let i = 0; i < _cumBSyms.length; i++) { t += _cumBSyms[i].weight; _cumB[i] = t; } _cumBTotal = t;
    _cumBNSyms = C.SYMBOLS.filter((s) => s.kind !== "wild" && s.kind !== "scatter");
    _cumBN = new Float64Array(_cumBNSyms.length);
    t = 0; for (let i = 0; i < _cumBNSyms.length; i++) { t += _cumBNSyms[i].weight; _cumBN[i] = t; } _cumBNTotal = t;
  }
  function pickBook(rng) { if (!_cumB) buildCumBook(); const r = rng() * _cumBTotal; for (let i = 0; i < _cumB.length; i++) if (r < _cumB[i]) return _cumBSyms[i]; return _cumBSyms[_cumBSyms.length - 1]; }
  function pickBookNoSc(rng) { if (!_cumBN) buildCumBook(); const r = rng() * _cumBNTotal; for (let i = 0; i < _cumBN.length; i++) if (r < _cumBN[i]) return _cumBNSyms[i]; return _cumBNSyms[_cumBNSyms.length - 1]; }

  // `count` VERSCHIEDENE Specials aus dem Pool ziehen.
  M.pickBookSpecials = function (rng, count) {
    const pool = (LF.CONFIG.FREESPINS.book.eligible || []).slice();
    const out = [];
    for (let i = 0; i < count && pool.length; i++) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    return out;
  };

  // Ein FS-Spin: frische Walzen (kein Wild). Zählt je Special die VOLL bedeckten Walzen
  // (eine Walze expandiert zu HÖCHSTENS einem Special = höchste base) + Scatter (Retrigger).
  // -> { covered:{id:reelsCovered}, scatters }
  M.bookSpinReels = function (rng, specials) {
    const C = LF.CONFIG, bk = C.FREESPINS.book, scap = C.MAX_SCATTERS || 5;
    const cols = C.COLS, rows = C.ROWS;
    const q = bk.specialCellProb || 0.1, scp = bk.scatterCellProb || 0.03;
    const count = specials.length;
    const covered = {}; for (const id of specials) covered[id] = 0;
    let scatters = 0;
    for (let c = 0; c < cols; c++) {
      const inReel = {};
      for (let r = 0; r < rows; r++) {
        // 1) Scatter (Retrigger), 2) eines der gezogenen Specials (je q), 3) Filler (zahlt nicht).
        if (rng() < scp && scatters < scap) { scatters++; continue; }
        const v = rng();
        if (v < q * count) inReel[specials[Math.min(count - 1, Math.floor(v / q))]] = true;
      }
      // Walze expandiert zum höchstwertigen anwesenden Special.
      let best = null, bestBase = -1;
      for (const id in inReel) { const b = bk.base[id] || 0; if (b > bestBase) { bestBase = b; best = id; } }
      if (best) covered[best]++;
    }
    return { covered, scatters };
  };

  // Mindest-Walzen zum Aufklappen: Low (royal) braucht 3, Premium (mid/high) braucht 2.
  M.bookMinReels = function (kind) { return kind === "royal" ? 3 : 2; };

  // Pay eines FS-Spins (× Einsatz, gesamt). Symbol zahlt nur ab seiner Mindest-Walzenzahl.
  M.bookSpinX = function (rng, specials) {
    const bk = LF.CONFIG.FREESPINS.book, ID = LF.SYMBOL_BY_ID;
    const res = M.bookSpinReels(rng, specials);
    let x = 0;
    for (const id of specials) {
      const k = res.covered[id];
      if (k >= M.bookMinReels(ID[id].kind)) x += (bk.base[id] || 0) * (bk.coverMult[k] || 0) * (bk.payScale || 1);
    }
    return { x, scatters: res.scatters };
  };

  // Retrigger-Spins im Book-Modus (eigene Schwelle, Default 3+ -> +5).
  M.bookRetriggerSpins = function (scatters) {
    const rt = (LF.CONFIG.FREESPINS.book && LF.CONFIG.FREESPINS.book.retrigger) || {};
    let a = 0; for (const k in rt) if (scatters >= +k) a = rt[k]; return a;
  };

  // Komplettes Book-Feature (Sim). tier = 3 | 4 | 5.
  M.runBookFreeSpins = function (rng, tier) {
    const C = LF.CONFIG, bk = C.FREESPINS.book;
    const spins = C.FREESPINS.trigger[tier] || 10;
    const count = (bk.specials && bk.specials[tier]) || 1;
    const specials = M.pickBookSpecials(rng, count);
    let left = spins, done = 0, win = 0;
    const maxSpins = C.FREESPINS.maxSpins || 400;
    while (left > 0 && done < maxSpins) {
      left--; done++;
      const r = M.bookSpinX(rng, specials);
      win += r.x;
      left += M.bookRetriggerSpins(r.scatters);
    }
    return win;
  };

  // Erzeugt ein KONKRETES Book-FS-Board (für die Animation in engine/grid) mit
  // denselben Wahrscheinlichkeiten wie bookSpinReels (RTP bleibt 1:1 erhalten).
  //   -> { grid:[col][row]=id, covered:{id:reels}, scatters, reelPlan:[{col,id}] }
  // reelPlan = Walzen die voll expandieren (zum höchstwertigen anwesenden Special).
  M.bookBoard = function (rng, specials) {
    const C = LF.CONFIG, bk = C.FREESPINS.book, ID = LF.SYMBOL_BY_ID, scap = C.MAX_SCATTERS || 5;
    const cols = C.COLS, rows = C.ROWS, q = bk.specialCellProb || 0.1, scp = bk.scatterCellProb || 0.018;
    const count = specials.length;
    const fillers = C.SYMBOLS.filter((s) => s.kind !== "wild" && s.kind !== "scatter" && specials.indexOf(s.id) < 0);
    const grid = [], reelsBySym = {};
    for (const id of specials) reelsBySym[id] = [];
    let scatters = 0;
    for (let c = 0; c < cols; c++) {
      grid[c] = new Array(rows);
      const inReel = {};
      for (let r = 0; r < rows; r++) {
        let id;
        if (rng() < scp && scatters < scap) { scatters++; id = "SC"; }
        else {
          const v = rng();
          if (v < q * count) { id = specials[Math.min(count - 1, Math.floor(v / q))]; inReel[id] = true; }
          else { id = fillers[Math.floor(rng() * fillers.length)].id; }
        }
        grid[c][r] = id;
      }
      // Walze "gehört" dem höchstwertigen anwesenden Special.
      let best = null, bestBase = -1;
      for (const id in inReel) { const b = bk.base[id] || 0; if (b > bestBase) { bestBase = b; best = id; } }
      if (best) reelsBySym[best].push(c);
    }
    // Nur Symbole die ihre Mindest-Walzenzahl erreichen klappen auf (Premium 2, Low 3).
    const covered = {}, expansions = [];
    for (const id of specials) {
      const list = reelsBySym[id], k = list.length;
      covered[id] = k;
      if (k >= M.bookMinReels(ID[id].kind)) {
        const win = (bk.base[id] || 0) * (bk.coverMult[k] || 0) * (bk.payScale || 1);
        expansions.push({ id: id, cols: list, k: k, win: win, base: bk.base[id] || 0 });
      }
    }
    expansions.sort((a, b) => a.base - b.base);   // klein -> groß: stärkstes Symbol zuletzt (Klimax)
    return { grid, covered, scatters, expansions };
  };

  // Pay aus einer fertigen Coverage (identisch zu bookSpinX, mit Mindest-Walzen-Schwelle).
  M.bookPayFromCovered = function (covered, specials) {
    const bk = LF.CONFIG.FREESPINS.book, ID = LF.SYMBOL_BY_ID;
    let x = 0;
    for (const id of specials) { const k = covered[id]; if (k >= M.bookMinReels(ID[id].kind)) x += (bk.base[id] || 0) * (bk.coverMult[k] || 0) * (bk.payScale || 1); }
    return x;
  };

  // Ein kompletter Basis-Spin inkl. evtl. Free Spins, gedeckelt auf MAX_WIN_X.
  M.playSpinX = function (rng) {
    const C = LF.CONFIG;
    const reels = fillReels(rng);
    let total = M.waysEval(reels).totalX;
    const sc = countScattersReels(reels);
    if (sc >= 3) {
      total += (C.FREESPINS.mode === "book")
        ? M.runBookFreeSpins(rng, Math.min(5, sc))
        : M.runFreeSpins(rng, M.triggerAward(sc));
    }
    return Math.min(total, C.MAX_WIN_X);
  };

  // Nur das gekaufte Feature (für Buy-RTP). scatters = 3 oder 4.
  M.playBuyX = function (rng, scatters) {
    const C = LF.CONFIG;
    const tier = Math.min(5, scatters || 3);
    const fs = (C.FREESPINS.mode === "book")
      ? M.runBookFreeSpins(rng, tier)
      : M.runFreeSpins(rng, C.FREESPINS.trigger[tier] || 10);
    return Math.min(fs, C.MAX_WIN_X);
  };

  /* ---------- Positions-Auswertung (für die Animation in engine.js) ---------- */
  // idGrid[col][row] = id | null  ->  { totalX, winCells:[[c,r]], lines, scatters }
  M.evaluate = function (idGrid) {
    const C = LF.CONFIG, ID = LF.SYMBOL_BY_ID;
    const ws = M.waysEval(idGrid);
    // Gewinn-Zellen: pro Line alle Zellen mit dem Symbol/Wild auf den ersten N Walzen.
    // ln.cells = die Zellen DIESER Line (für sequenzielles Highlight nacheinander).
    const cellSet = new Set();
    for (const ln of ws.lines) {
      const cells = [];
      for (let c = 0; c < ln.reels; c++) {
        const col = idGrid[c];
        for (let r = 0; r < col.length; r++) {
          const id = col[r]; if (id == null) continue;
          if (id === ln.id || ID[id].kind === "wild") { cells.push([c, r]); cellSet.add(c + "," + r); }
        }
      }
      ln.cells = cells;
    }
    const winCells = Array.from(cellSet).map((k) => k.split(",").map(Number));
    let scatters = 0;
    for (let c = 0; c < idGrid.length; c++) for (let r = 0; r < idGrid[c].length; r++) { const id = idGrid[c][r]; if (id && ID[id].kind === "scatter") scatters++; }
    scatters = Math.min(scatters, C.MAX_SCATTERS || 5);
    return { totalX: ws.totalX, winCells, lines: ws.lines, scatters };
  };

  LF.Math = M;
  if (typeof module !== "undefined" && module.exports) module.exports = M;
})();
