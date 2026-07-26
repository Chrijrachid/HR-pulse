/*
 * runner.js — Exécute le code JavaScript écrit par le joueur.
 *
 * Deux protections contre les blocages :
 *   1. Le moteur limite le nombre d'ACTIONS (déplacements/attaques) — voir
 *      MAX_ACTIONS dans engine.js. Cela stoppe toute boucle qui agit.
 *   2. Une garde de boucle (__loopGuard) est injectée dans les boucles
 *      for/while/do du joueur, ce qui stoppe aussi les boucles "vides"
 *      (ex : while(true){}) qui n'appellent aucune action.
 *
 * La simulation étant synchrone, les erreurs volontaires (victoire, mort,
 * budget dépassé) remontent via SimHalt et ne sont pas des vraies erreurs.
 */

(function (global) {
  'use strict';

  const MAX_LOOP_ITERATIONS = 100000;

  // Injecte un appel à __loopGuard() au début du corps de chaque boucle.
  // Transformation textuelle simple : on repère "for(...){", "while(...){"
  // et "do{" et on insère la garde juste après l'accolade ouvrante.
  function instrumentLoops(code) {
    // do { ... }
    code = code.replace(/\bdo\s*\{/g, 'do{__loopGuard();');
    // while (...) {   et   for (...) {
    code = code.replace(/\b(while|for)\b(\s*\([^]*?\))\s*\{/g,
      (m, kw, cond) => `${kw}${cond}{__loopGuard();`);
    return code;
  }

  // Exécute `code` contre `world`. `lang` vaut 'js' (défaut) ou 'python'.
  // Retourne { ok, error }.
  function run(code, world, lang) {
    if (lang === 'python') {
      try {
        code = global.Game.transpilePython(code);
      } catch (e) {
        return { ok: false, error: 'Erreur de traduction Python : ' + e.message };
      }
    }
    const { globals } = global.Game.buildApi(world);

    let loopCount = 0;
    const loopGuard = () => {
      if (++loopCount > MAX_LOOP_ITERATIONS) {
        throw new global.Game.SimHalt('loop');
      }
    };

    const instrumented = instrumentLoops(code);

    // Noms injectés dans le sandbox (les clés de `globals` + la garde).
    const names = Object.keys(globals);
    const args = names.map((n) => globals[n]);
    names.push('__loopGuard');
    args.push(loopGuard);

    // 'use strict' pour éviter les fuites accidentelles dans le global.
    let fn;
    try {
      fn = new Function(...names, '"use strict";\n' + instrumented);
    } catch (syntaxErr) {
      return { ok: false, error: 'Erreur de syntaxe : ' + syntaxErr.message };
    }

    try {
      fn(...args);
    } catch (err) {
      if (err instanceof global.Game.SimHalt) {
        // Arrêt volontaire de la simulation — pas une erreur pour le joueur.
        if (err.reason === 'budget') {
          world.log('⏱️ Trop d\'actions : le héros s\'est épuisé. Optimise ton code !');
        } else if (err.reason === 'loop') {
          world.log('♾️ Boucle infinie détectée et stoppée.');
        }
        return { ok: true, halted: err.reason };
      }
      return { ok: false, error: err.message };
    }
    return { ok: true };
  }

  global.Game = global.Game || {};
  global.Game.run = run;
})(window);
