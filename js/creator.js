/*
 * creator.js — Éditeur de niveaux : peindre une grille, tester, partager.
 * Réutilise Game.encodeLevel (share.js) pour produire un lien jouable.
 */

(function (global) {
  'use strict';

  const G = global.Game;

  // Pinceaux disponibles (caractère de carte + libellé + emoji).
  const BRUSHES = [
    { ch: '.', label: 'Sol', emoji: '·' },
    { ch: '#', label: 'Mur', emoji: '🧱' },
    { ch: 'G', label: 'Gemme', emoji: '💎' },
    { ch: 'E', label: 'Ennemi', emoji: '👹' },
    { ch: '@', label: 'Départ', emoji: '🦸' },
    { ch: 'X', label: 'Sortie', emoji: '🌀' },
  ];

  const state = {
    w: 9, h: 6,
    grid: [],       // grid[y][x] = caractère
    brush: '#',
    painting: false,
    cell: 44,
  };

  let el = {};
  const $ = (id) => document.getElementById(id);

  // --- Initialisation de la grille ---------------------------------------
  function blankGrid(w, h) {
    const g = [];
    for (let y = 0; y < h; y++) {
      g[y] = [];
      for (let x = 0; x < w; x++) {
        // Bordure = mur, intérieur = sol.
        g[y][x] = (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? '#' : '.';
      }
    }
    g[1][1] = '@';                 // départ par défaut
    g[1][w - 2] = 'X';             // sortie par défaut
    return g;
  }

  // --- Peinture ----------------------------------------------------------
  function paintAt(x, y) {
    if (x < 0 || y < 0 || x >= state.w || y >= state.h) return;
    const ch = state.brush;
    // Un seul départ et une seule sortie : on efface l'ancien.
    if (ch === '@' || ch === 'X') {
      for (let j = 0; j < state.h; j++)
        for (let i = 0; i < state.w; i++)
          if (state.grid[j][i] === ch) state.grid[j][i] = '.';
    }
    state.grid[y][x] = ch;
    draw();
  }

  function cellFromEvent(e) {
    const rect = el.canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (el.canvas.width / rect.width);
    const py = (e.clientY - rect.top) * (el.canvas.height / rect.height);
    return { x: Math.floor(px / state.cell), y: Math.floor(py / state.cell) };
  }

  // --- Rendu -------------------------------------------------------------
  function fit() {
    const maxW = el.canvas.parentElement.clientWidth - 4;
    const maxH = Math.max(260, global.innerHeight - 320);
    state.cell = Math.max(24, Math.floor(Math.min(maxW / state.w, maxH / state.h)));
    el.canvas.width = state.w * state.cell;
    el.canvas.height = state.h * state.cell;
  }

  function draw() {
    const ctx = el.ctx, cell = state.cell;
    ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);
    for (let y = 0; y < state.h; y++) {
      for (let x = 0; x < state.w; x++) {
        const ch = state.grid[y][x];
        const px = x * cell, py = y * cell;
        if (ch === '#') {
          ctx.fillStyle = '#141b2e';
          ctx.fillRect(px, py, cell, cell);
          ctx.fillStyle = '#1e2a44';
          ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#20304f' : '#25375a';
          ctx.fillRect(px, py, cell, cell);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.strokeRect(px + 0.5, py + 0.5, cell, cell);
        const emoji = ({ 'G': '💎', 'E': '👹', '@': '🦸', 'X': '🌀' })[ch];
        if (emoji) {
          ctx.font = Math.floor(cell * 0.6) + 'px serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(emoji, px + cell / 2, py + cell / 2 + 1);
        }
      }
    }
  }

  // --- Construction / validation du niveau -------------------------------
  function buildLevel() {
    const map = state.grid.map((row) => row.join(''));
    return {
      title: '🔗 Niveau partagé',
      map,
      goal: el.goal.value,
      par: clampInt(el.par.value, 1, 999, 20),
      heroHp: clampInt(el.heroHp.value, 1, 999, 30),
      enemyHp: clampInt(el.enemyHp.value, 1, 999, 10),
    };
  }

  function clampInt(v, min, max, dflt) {
    const n = parseInt(v, 10);
    if (isNaN(n)) return dflt;
    return Math.min(max, Math.max(min, n));
  }

  // Renvoie un message d'erreur, ou null si le niveau est valide/jouable.
  function validate(level) {
    const flat = level.map.join('');
    const heroes = (flat.match(/@/g) || []).length;
    if (heroes !== 1) return 'Il faut exactement un départ 🦸 (actuellement ' + heroes + ').';
    const gems = (flat.match(/G/g) || []).length;
    const enemies = (flat.match(/E/g) || []).length;
    const exit = flat.includes('X');
    const g = level.goal;
    if ((g === 'exit' || g.endsWith('AndExit')) && !exit)
      return 'Cet objectif nécessite une sortie 🌀.';
    if ((g === 'collect' || g === 'collectAndExit' || g === 'clear' || g === 'clearAndExit') && gems === 0)
      return 'Cet objectif nécessite au moins une gemme 💎.';
    if ((g === 'defeat' || g === 'defeatAndExit' || g === 'clear' || g === 'clearAndExit') && enemies === 0)
      return 'Cet objectif nécessite au moins un ennemi 👹.';
    return null;
  }

  function shareUrl(level) {
    const enc = G.encodeLevel(level);
    const base = new URL('index.html', global.location.href).href;
    return base + '#lvl=' + enc;
  }

  function msg(text, kind) {
    el.msg.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'log log-' + (kind || 'info');
    div.textContent = text;
    el.msg.appendChild(div);
  }

  // --- Actions -----------------------------------------------------------
  function onPlay() {
    const level = buildLevel();
    const err = validate(level);
    if (err) { msg('❌ ' + err, 'error'); return; }
    global.location.href = shareUrl(level);
  }

  function onShare() {
    const level = buildLevel();
    const err = validate(level);
    if (err) { msg('❌ ' + err, 'error'); return; }
    const url = shareUrl(level);
    el.shareUrl.value = url;
    el.shareUrl.select();
    const done = () => msg('🔗 Lien copié ! Colle-le pour partager ton niveau.', 'say');
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(url).then(done, () => {
        try { document.execCommand('copy'); done(); }
        catch (e) { msg('Lien prêt ci-dessous — copie-le manuellement.', 'info'); }
      });
    } else {
      try { document.execCommand('copy'); done(); }
      catch (e) { msg('Lien prêt ci-dessous — copie-le manuellement.', 'info'); }
    }
  }

  function onResize() {
    const w = clampInt(el.w.value, 3, 20, 9);
    const h = clampInt(el.h.value, 3, 16, 6);
    const old = state.grid;
    state.w = w; state.h = h;
    const g = blankGrid(w, h);
    // Recopie ce qui rentre dans les nouvelles dimensions (hors bordure).
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++)
        if (old[y] && old[y][x] !== undefined && old[y][x] !== '#') g[y][x] = old[y][x];
    state.grid = g;
    el.w.value = w; el.h.value = h;
    fit(); draw();
  }

  // --- Câblage -----------------------------------------------------------
  function buildBrushes() {
    BRUSHES.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = 'brush' + (b.ch === state.brush ? ' active' : '');
      btn.dataset.ch = b.ch;
      btn.innerHTML = `<span class="brush-ico">${b.emoji}</span> ${b.label}`;
      btn.onclick = () => {
        state.brush = b.ch;
        [...el.brushes.children].forEach((c) => c.classList.toggle('active', c.dataset.ch === b.ch));
      };
      el.brushes.appendChild(btn);
    });
  }

  function init() {
    el = {
      canvas: $('editor-board'), brushes: $('brushes'),
      w: $('w'), h: $('h'), resize: $('resize'), goal: $('goal'),
      heroHp: $('heroHp'), enemyHp: $('enemyHp'), par: $('par'),
      play: $('play-btn'), share: $('share-btn'), clear: $('clear-btn'),
      msg: $('editor-msg'), shareUrl: $('share-url'),
    };
    el.ctx = el.canvas.getContext('2d');

    state.grid = blankGrid(state.w, state.h);
    buildBrushes();
    fit(); draw();

    // Peinture (souris + tactile via pointer events).
    el.canvas.addEventListener('pointerdown', (e) => {
      state.painting = true;
      el.canvas.setPointerCapture(e.pointerId);
      const c = cellFromEvent(e); paintAt(c.x, c.y);
    });
    el.canvas.addEventListener('pointermove', (e) => {
      if (!state.painting) return;
      const c = cellFromEvent(e); paintAt(c.x, c.y);
    });
    el.canvas.addEventListener('pointerup', () => { state.painting = false; });
    el.canvas.addEventListener('pointerleave', () => { state.painting = false; });

    el.resize.onclick = onResize;
    el.play.onclick = onPlay;
    el.share.onclick = onShare;
    el.clear.onclick = () => { state.grid = blankGrid(state.w, state.h); draw(); msg('Grille réinitialisée.', 'info'); };
    global.addEventListener('resize', () => { fit(); draw(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
