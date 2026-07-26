/*
 * game.js — Contrôleur principal : UI, rendu canvas, animation des frames.
 */

(function (global) {
  'use strict';

  const G = global.Game;
  // Copie modifiable : un niveau partagé (via #lvl=...) est ajouté à la fin.
  const LEVELS = G.LEVELS.slice();

  // --- État global du contrôleur -----------------------------------------
  const state = {
    levelIndex: 0,
    world: null,          // World courant (résultat de la dernière exécution)
    frames: [],           // frames à animer
    frameTime: 260,       // ms par frame
    animating: false,
    hintIndex: 0,
    solved: loadSolved(), // set des niveaux réussis
    stars: loadStars(),   // { levelIndex: meilleur nombre d'étoiles }
    lastFrame: null,      // dernière frame affichée (pour le rendu au repos)
    lang: loadLang(),     // 'js' | 'python'
  };

  // --- Éléments du DOM ----------------------------------------------------
  let el = {};

  function $(id) { return document.getElementById(id); }

  function cacheDom() {
    el = {
      canvas: $('board'),
      code: $('code'),
      run: $('run-btn'),
      reset: $('reset-btn'),
      hint: $('hint-btn'),
      solution: $('solution-btn'),
      levelList: $('level-list'),
      title: $('level-title'),
      concept: $('level-concept'),
      desc: $('level-desc'),
      goal: $('goal-text'),
      console: $('console'),
      health: $('health-fill'),
      healthText: $('health-text'),
      overlay: $('overlay'),
      overlayTitle: $('overlay-title'),
      overlayText: $('overlay-text'),
      overlayNext: $('overlay-next'),
      overlayRetry: $('overlay-retry'),
      status: $('status-badge'),
      gutter: $('gutter'),
      langJs: $('lang-js'),
      langPy: $('lang-py'),
    };
    el.ctx = el.canvas.getContext('2d');
  }

  // Change de langage : sauvegarde le code courant, bascule, recharge le
  // code (ou le starter) de ce niveau pour le nouveau langage.
  function setLang(lang) {
    if (state.animating || lang === state.lang) return;
    saveCode(state.levelIndex, el.code.value); // sauve dans l'ancien langage
    state.lang = lang;
    saveLang();
    el.langJs.classList.toggle('active', lang === 'js');
    el.langPy.classList.toggle('active', lang === 'python');
    loadLevel(state.levelIndex);
  }

  // --- Persistance (localStorage) ----------------------------------------
  // Le code est sauvegardé séparément par niveau ET par langage.
  function codeKey(i) { return 'codequest.code.' + state.lang + '.' + i; }
  function loadCode(i) {
    try { return localStorage.getItem(codeKey(i)); } catch (e) { return null; }
  }
  function saveCode(i, code) {
    try { localStorage.setItem(codeKey(i), code); } catch (e) {}
  }
  function loadLang() {
    try { return localStorage.getItem('codequest.lang') === 'python' ? 'python' : 'js'; }
    catch (e) { return 'js'; }
  }
  function saveLang() {
    try { localStorage.setItem('codequest.lang', state.lang); } catch (e) {}
  }
  // Code de départ du niveau selon le langage courant.
  function starterFor(level) {
    const js = state.lang === 'python' ? (level.pyStarter || level.starter) : level.starter;
    if (js != null) return js;
    // Niveau sans starter (ex. niveau partagé) : commentaire générique.
    return state.lang === 'python'
      ? '# À toi de jouer ! Écris ton code ici.\n'
      : '// À toi de jouer ! Écris ton code ici.\n';
  }
  function loadSolved() {
    try { return new Set(JSON.parse(localStorage.getItem('codequest.solved') || '[]')); }
    catch (e) { return new Set(); }
  }
  function saveSolved() {
    try { localStorage.setItem('codequest.solved', JSON.stringify([...state.solved])); }
    catch (e) {}
  }
  function loadStars() {
    try { return JSON.parse(localStorage.getItem('codequest.stars') || '{}'); }
    catch (e) { return {}; }
  }
  function saveStars() {
    try { localStorage.setItem('codequest.stars', JSON.stringify(state.stars)); }
    catch (e) {}
  }

  // Étoiles selon le nombre d'actions vs le "par" du niveau :
  //   ⭐⭐⭐ <= par   |   ⭐⭐ <= par*1.5   |   ⭐ sinon (mais réussi)
  function starsFor(level, actions) {
    const par = level.par || actions;
    if (actions <= par) return 3;
    if (actions <= Math.ceil(par * 1.5)) return 2;
    return 1;
  }
  function starString(n) {
    return '★★★☆☆☆'.slice(3 - n, 6 - n); // n pleines + (3-n) vides
  }

  // --- Chargement d'un niveau --------------------------------------------
  function loadLevel(i) {
    state.levelIndex = i;
    state.hintIndex = 0;
    const lvl = LEVELS[i];
    // Monde "aperçu" (frame initiale) pour l'affichage avant exécution.
    state.world = new G.World(lvl);
    state.frames = state.world.frames.slice();

    const saved = loadCode(i);
    el.code.value = (saved != null ? saved : starterFor(lvl));
    updateGutter();

    el.title.textContent = lvl.title;
    el.concept.textContent = '📘 ' + lvl.concept;
    el.desc.textContent = lvl.description;
    el.goal.textContent = goalText(lvl.goal);
    clearConsole();
    hideOverlay();
    setStatus('prêt', 'idle');
    renderStatic(state.world);
    renderLevelList();
    fitCanvas();
    updateHealth(state.world.hero.hp, state.world.hero.maxHp);
    drawFrame(state.frames[0], state.frames[0], 1);
  }

  function goalText(goal) {
    switch (goal) {
      case 'collect': return 'Objectif : ramasser toutes les gemmes 💎';
      case 'defeat': return 'Objectif : vaincre tous les ennemis 👹';
      case 'collectAndExit': return 'Objectif : toutes les gemmes 💎 puis le portail 🌀';
      case 'defeatAndExit': return 'Objectif : tous les ennemis 👹 puis le portail 🌀';
      case 'clear': return 'Objectif : toutes les gemmes 💎 et tous les ennemis 👹';
      case 'clearAndExit': return 'Objectif : gemmes 💎 + ennemis 👹 puis le portail 🌀';
      default: return 'Objectif : atteindre le portail 🌀';
    }
  }

  function renderLevelList() {
    el.levelList.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const li = document.createElement('button');
      li.className = 'level-item' +
        (i === state.levelIndex ? ' active' : '') +
        (state.solved.has(i) ? ' solved' : '');
      const mark = state.solved.has(i) ? '✅' : (i + 1);
      const stars = state.stars[i]
        ? `<span class="lv-stars">${starString(state.stars[i])}</span>` : '';
      li.innerHTML = `<span class="lv-num">${mark}</span> <span class="lv-name">${lvl.title.replace(/^\d+\s*·\s*/, '')}</span>${stars}`;
      li.onclick = () => { if (!state.animating) loadLevel(i); };
      el.levelList.appendChild(li);
    });
  }

  // --- Console ------------------------------------------------------------
  function clearConsole() { el.console.innerHTML = ''; }
  function logLine(text, kind) {
    const div = document.createElement('div');
    div.className = 'log log-' + (kind || 'info');
    div.textContent = text;
    el.console.appendChild(div);
    el.console.scrollTop = el.console.scrollHeight;
  }

  function setStatus(text, kind) {
    el.status.textContent = text;
    el.status.className = 'badge badge-' + kind;
  }

  // --- Exécution du code --------------------------------------------------
  function runCode() {
    if (state.animating) return;
    saveCode(state.levelIndex, el.code.value);
    clearConsole();
    hideOverlay();
    setStatus('exécution…', 'run');

    const world = new G.World(LEVELS[state.levelIndex]);
    const result = G.run(el.code.value, world, state.lang);

    state.world = world;
    state.frames = world.frames;

    if (!result.ok) {
      logLine('❌ ' + result.error, 'error');
      setStatus('erreur', 'error');
    }
    animate(() => onRunFinished(world, result));
  }

  function onRunFinished(world, result) {
    // Rejoue les logs du monde dans la console.
    world.logs.forEach((l) => logLine(l.text, l.kind));

    if (world.status === 'won') {
      const lvl = LEVELS[state.levelIndex];
      const earned = starsFor(lvl, world.actions);
      const best = Math.max(state.stars[state.levelIndex] || 0, earned);
      state.stars[state.levelIndex] = best;
      saveStars();
      setStatus('réussi ' + starString(earned), 'win');
      state.solved.add(state.levelIndex);
      saveSolved();
      renderLevelList();
      logLine(`⭐ ${earned}/3 étoiles — ${world.actions} actions (objectif : ${lvl.par}).`, 'hint');
      showOverlay('win', { earned, best, actions: world.actions, par: lvl.par });
    } else if (world.status === 'lost') {
      setStatus('perdu 💀', 'error');
      showOverlay('lose');
    } else if (result.ok) {
      setStatus('objectif non atteint', 'idle');
      logLine('🎯 Objectif pas encore atteint — ajuste ton code et relance.', 'info');
    }
  }

  // --- Animation des frames ----------------------------------------------
  function animate(done) {
    const frames = state.frames;
    if (frames.length <= 1) { drawFrame(frames[0], frames[0], 1); done && done(); return; }
    state.animating = true;
    el.run.disabled = true;
    let idx = 0;
    let start = null;

    function tick(ts) {
      if (start == null) start = ts;
      const elapsed = ts - start;
      const dur = state.frameTime;
      const t = Math.min(1, elapsed / dur);
      const from = frames[idx];
      const to = frames[idx + 1];
      drawFrame(from, to, t);
      updateHealth(lerp(from.hero.hp, to.hero.hp, t), to.hero.maxHp);

      if (t >= 1) {
        idx++;
        start = null;
        if (idx >= frames.length - 1) {
          drawFrame(frames[frames.length - 1], frames[frames.length - 1], 1);
          state.animating = false;
          el.run.disabled = false;
          done && done();
          return;
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // --- Rendu canvas -------------------------------------------------------
  let cell = 48;
  function fitCanvas() {
    const w = state.world.width;
    const h = state.world.height;
    const maxW = el.canvas.parentElement.clientWidth - 4;
    const maxH = Math.max(300, window.innerHeight - 220);
    cell = Math.max(24, Math.floor(Math.min(maxW / w, maxH / h)));
    el.canvas.width = w * cell;
    el.canvas.height = h * cell;
  }

  function renderStatic() { /* le fond est redessiné à chaque frame */ }

  function drawFrame(from, to, t) {
    const ctx = el.ctx;
    const world = state.world;
    state.lastFrame = t >= 1 ? to : from;
    ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);

    // Sol + murs
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const px = x * cell, py = y * cell;
        if (world.isWall(x, y)) {
          ctx.fillStyle = '#141b2e';
          ctx.fillRect(px, py, cell, cell);
          ctx.fillStyle = '#1e2a44';
          ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#20304f' : '#25375a';
          ctx.fillRect(px, py, cell, cell);
        }
      }
    }

    // Portail de sortie
    if (world.exit) {
      const px = world.exit.x * cell, py = world.exit.y * cell;
      const cx = px + cell / 2, cy = py + cell / 2;
      const r = cell * 0.32;
      for (let k = 3; k >= 1; k--) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * k / 3, 0, Math.PI * 2);
        ctx.fillStyle = ['#5b8cff', '#7aa2ff', '#a9c2ff'][k - 1];
        ctx.globalAlpha = 0.5;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawEmoji('🌀', cx, cy);
    }

    // Gemmes (fondu si ramassées)
    const gemsFrom = from.gems, gemsTo = to.gems;
    for (let i = 0; i < gemsTo.length; i++) {
      const gA = gemsFrom[i], gB = gemsTo[i];
      const alpha = lerp(gA.alive ? 1 : 0, gB.alive ? 1 : 0, t);
      if (alpha <= 0.02) continue;
      const cx = gB.x * cell + cell / 2, cy = gB.y * cell + cell / 2;
      ctx.globalAlpha = alpha;
      drawEmoji('💎', cx, cy - Math.sin(Date.now() / 300 + i) * 2);
      ctx.globalAlpha = 1;
    }

    // Ennemis (interpolation + fondu à la mort + barre de vie)
    const eFrom = from.enemies, eTo = to.enemies;
    for (let i = 0; i < eTo.length; i++) {
      const a = eFrom[i], b = eTo[i];
      const alpha = lerp(a.alive ? 1 : 0, b.alive ? 1 : 0, t);
      if (alpha <= 0.02) continue;
      const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
      const cx = x * cell + cell / 2, cy = y * cell + cell / 2;
      ctx.globalAlpha = alpha;
      drawEmoji('👹', cx, cy);
      ctx.globalAlpha = 1;
      drawHpBar(cx, cy - cell * 0.42, lerp(a.hp, b.hp, t), b.maxHp, '#ff5d5d');
    }

    // Héros (interpolation + petit "punch" à l'attaque)
    const hx = lerp(from.hero.x, to.hero.x, t);
    const hy = lerp(from.hero.y, to.hero.y, t);
    let cx = hx * cell + cell / 2, cy = hy * cell + cell / 2;
    if (to.action === 'attack' && t < 1) {
      const dir = to.hero.dir;
      const punch = Math.sin(t * Math.PI) * cell * 0.18;
      if (dir === 'right') cx += punch;
      else if (dir === 'left') cx -= punch;
      else if (dir === 'up') cy -= punch;
      else if (dir === 'down') cy += punch;
    }
    if (to.action === 'bump' && t < 1) {
      cx += Math.sin(t * Math.PI * 3) * 3;
    }
    drawEmoji(heroFace(to.hero.dir), cx, cy);
    drawHpBar(cx, cy - cell * 0.42, lerp(from.hero.hp, to.hero.hp, t), to.hero.maxHp, '#57d97a');

    // Bulle de dialogue say()
    if (to.action === 'say' && to.msg && t < 1) {
      drawBubble(cx, cy - cell * 0.55, to.msg);
    }
  }

  function heroFace(dir) {
    return '🦸';
  }

  function drawEmoji(ch, cx, cy) {
    const ctx = el.ctx;
    ctx.font = Math.floor(cell * 0.62) + 'px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, cx, cy + 1);
  }

  function drawHpBar(cx, cy, hp, maxHp, color) {
    if (maxHp <= 0) return;
    const ctx = el.ctx;
    const w = cell * 0.6, h = 5;
    const x = cx - w / 2, y = cy;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#333';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, hp) / maxHp, h);
  }

  function drawBubble(cx, cy, msg) {
    const ctx = el.ctx;
    ctx.font = Math.floor(cell * 0.28) + 'px sans-serif';
    const text = String(msg).slice(0, 24);
    const w = ctx.measureText(text).width + 14;
    const h = cell * 0.4;
    const x = cx - w / 2, y = cy - h;
    ctx.fillStyle = '#fff';
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, y + h / 2);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function updateHealth(hp, maxHp) {
    const pct = Math.max(0, Math.round(100 * hp / maxHp));
    el.health.style.width = pct + '%';
    el.health.style.background = pct > 50 ? '#57d97a' : pct > 25 ? '#f0b429' : '#ff5d5d';
    el.healthText.textContent = Math.max(0, Math.round(hp)) + ' / ' + maxHp + ' PV';
  }

  // --- Overlay victoire / défaite ----------------------------------------
  function showOverlay(kind, info) {
    el.overlay.classList.add('show');
    if (kind === 'win') {
      el.overlayTitle.innerHTML = '🏆 Niveau réussi !' +
        (info ? `<div class="overlay-stars">${starString(info.earned)}</div>` : '');
      const hasNext = state.levelIndex < LEVELS.length - 1;
      const detail = info
        ? `${info.actions} actions (objectif ${info.par}). `
        : '';
      const perfect = info && info.earned < 3
        ? 'Refais-le en ' + info.par + ' actions ou moins pour ⭐⭐⭐. '
        : '';
      el.overlayText.textContent = detail + perfect + (hasNext
        ? 'Prêt pour le défi suivant ?'
        : 'Tu as terminé tous les niveaux. 🎉');
      el.overlayNext.style.display = hasNext ? '' : 'none';
    } else {
      el.overlayTitle.textContent = '💀 Le héros est tombé';
      el.overlayText.textContent = 'Ajuste ta stratégie et réessaie.';
      el.overlayNext.style.display = 'none';
    }
  }
  function hideOverlay() { el.overlay.classList.remove('show'); }

  // --- Indices & solution -------------------------------------------------
  function showHint() {
    const lvl = LEVELS[state.levelIndex];
    if (!lvl.hints || !lvl.hints.length) { logLine('Pas d\'indice pour ce niveau.', 'info'); return; }
    const i = Math.min(state.hintIndex, lvl.hints.length - 1);
    logLine('💡 Indice : ' + lvl.hints[i], 'hint');
    state.hintIndex = Math.min(state.hintIndex + 1, lvl.hints.length);
  }

  // --- Éditeur : gouttière (numéros) + touche Tab -------------------------
  function updateGutter() {
    const lines = el.code.value.split('\n').length;
    let s = '';
    for (let i = 1; i <= lines; i++) s += i + '\n';
    el.gutter.textContent = s;
  }

  function onEditorKey(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = el.code.selectionStart, en = el.code.selectionEnd;
      el.code.value = el.code.value.slice(0, s) + '  ' + el.code.value.slice(en);
      el.code.selectionStart = el.code.selectionEnd = s + 2;
      updateGutter();
    }
    // Ctrl/Cmd + Entrée = lancer
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  // --- Init ---------------------------------------------------------------
  function init() {
    cacheDom();
    el.run.onclick = runCode;
    el.reset.onclick = () => {
      el.code.value = starterFor(LEVELS[state.levelIndex]);
      saveCode(state.levelIndex, el.code.value);
      updateGutter();
      loadLevel(state.levelIndex);
    };
    el.langJs.onclick = () => setLang('js');
    el.langPy.onclick = () => setLang('python');
    el.hint.onclick = showHint;
    el.overlayNext.onclick = () => {
      if (state.levelIndex < LEVELS.length - 1) loadLevel(state.levelIndex + 1);
    };
    el.overlayRetry.onclick = () => { hideOverlay(); };
    el.code.addEventListener('input', updateGutter);
    el.code.addEventListener('keydown', onEditorKey);
    el.code.addEventListener('scroll', () => { el.gutter.scrollTop = el.code.scrollTop; });
    window.addEventListener('resize', () => { if (state.world) { fitCanvas(); drawFrame(state.frames[0], state.frames[0], 1); } });

    // Reflète le langage sauvegardé sur les boutons.
    el.langJs.classList.toggle('active', state.lang === 'js');
    el.langPy.classList.toggle('active', state.lang === 'python');

    // Niveau partagé dans l'URL (#lvl=...) : on l'ajoute et on l'ouvre.
    let startIndex = 0;
    const shared = G.levelFromHash();
    if (shared) {
      shared.title = shared.title || '🔗 Niveau partagé';
      shared.shared = true;
      LEVELS.push(shared);
      startIndex = LEVELS.length - 1;
    }

    loadLevel(startIndex);
    // Boucle de rendu au repos : redessine la dernière frame affichée pour
    // garder l'état final visible et animer le flottement des gemmes.
    (function idle() {
      if (!state.animating && state.lastFrame) {
        drawFrame(state.lastFrame, state.lastFrame, 1);
      }
      requestAnimationFrame(idle);
    })();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
