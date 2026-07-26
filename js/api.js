/*
 * api.js — L'API mise à la disposition du code du joueur.
 *
 * buildApi(world) construit l'objet `hero` et les fonctions globales
 * (moveRight, attack, findNearestEnemy...) qui manipulent le `world`.
 * Ces mêmes noms sont injectés comme variables dans le sandbox par runner.js.
 */

(function (global) {
  'use strict';

  function buildApi(world) {
    // Objet héros : lecture de l'état + actions "orientées objet".
    const hero = {
      // --- Déplacements ---
      moveRight(n) { return repeat(n, () => world.step(1, 0, 'right')); },
      moveLeft(n) { return repeat(n, () => world.step(-1, 0, 'left')); },
      moveUp(n) { return repeat(n, () => world.step(0, -1, 'up')); },
      moveDown(n) { return repeat(n, () => world.step(0, 1, 'down')); },

      // Va vers une cible ou une case en suivant le plus court chemin
      // (parcours en largeur / BFS) qui évite les murs et les ennemis.
      // Si la cible est occupée (ennemi), on s'arrête sur la case libre
      // adjacente la plus proche.
      moveTo(target) {
        const t = asPoint(target);
        if (!t) return;
        const path = findPath(world.hero, t);
        if (!path) return; // cible inaccessible
        for (const stepDir of path) {
          world.step(stepDir.dx, stepDir.dy, stepDir.dir);
        }
      },

      // --- Combat & interactions ---
      attack(target) { return world.attack(target || nearestEnemy()); },
      say(msg) { return world.say(msg); },

      // --- Perception (lecture de l'état du monde) ---
      get pos() { return { x: world.hero.x, y: world.hero.y }; },
      get health() { return world.hero.hp; },
      get maxHealth() { return world.hero.maxHp; },

      findNearestEnemy() { return nearestEnemy(); },
      findNearestGem() { return nearestGem(); },
      findEnemies() { return world.aliveEnemies().map(enemyView); },
      findGems() { return world.aliveGems().map(gemView); },

      isEnemyNear(range) {
        const e = nearestEnemy();
        return e ? hero.distanceTo(e) <= (range || 1) : false;
      },
      distanceTo(target) {
        const t = asPoint(target);
        if (!t) return Infinity;
        return Math.abs(t.x - world.hero.x) + Math.abs(t.y - world.hero.y);
      },
    };

    // Alias snake_case (pour le mode Python) — mêmes actions, autre nom.
    hero.move_right = hero.moveRight;
    hero.move_left = hero.moveLeft;
    hero.move_up = hero.moveUp;
    hero.move_down = hero.moveDown;
    hero.move_to = hero.moveTo;
    hero.find_nearest_enemy = hero.findNearestEnemy;
    hero.find_nearest_gem = hero.findNearestGem;
    hero.find_enemies = hero.findEnemies;
    hero.find_gems = hero.findGems;
    hero.is_enemy_near = hero.isEnemyNear;
    hero.distance_to = hero.distanceTo;

    // --- Helpers internes ---------------------------------------------------

    function repeat(n, fn) {
      const times = (n === undefined || n === null) ? 1 : Math.floor(n);
      for (let i = 0; i < times; i++) fn();
    }

    // BFS : plus court chemin depuis `start` jusqu'à `goal`. Renvoie une liste
    // de pas {dx, dy, dir}, ou null si inaccessible. Si `goal` est occupé
    // (ennemi), on vise la case libre adjacente atteignable la plus proche.
    function findPath(start, goal) {
      const DIRS = [
        { dx: 1, dy: 0, dir: 'right' },
        { dx: -1, dy: 0, dir: 'left' },
        { dx: 0, dy: 1, dir: 'down' },
        { dx: 0, dy: -1, dir: 'up' },
      ];
      const key = (x, y) => x + ',' + y;
      // Ensemble des cases d'arrivée acceptables.
      const goals = new Set();
      if (!world.isBlocked(goal.x, goal.y)) {
        goals.add(key(goal.x, goal.y));
      } else {
        for (const d of DIRS) {
          const nx = goal.x + d.dx, ny = goal.y + d.dy;
          if (!world.isBlocked(nx, ny)) goals.add(key(nx, ny));
        }
      }
      if (goals.size === 0) return null;
      if (goals.has(key(start.x, start.y))) return [];

      const prev = new Map();          // key -> { fromKey, step }
      const seen = new Set([key(start.x, start.y)]);
      let queue = [{ x: start.x, y: start.y }];
      let found = null;
      while (queue.length && !found) {
        const next = [];
        for (const cur of queue) {
          for (const d of DIRS) {
            const nx = cur.x + d.dx, ny = cur.y + d.dy;
            const k = key(nx, ny);
            if (seen.has(k) || world.isBlocked(nx, ny)) continue;
            seen.add(k);
            prev.set(k, { from: key(cur.x, cur.y), step: d });
            if (goals.has(k)) { found = k; break; }
            next.push({ x: nx, y: ny });
          }
          if (found) break;
        }
        queue = next;
      }
      if (!found) return null;
      // Remonte le chemin.
      const steps = [];
      let k = found;
      const startKey = key(start.x, start.y);
      while (k !== startKey) {
        const info = prev.get(k);
        steps.unshift(info.step);
        k = info.from;
      }
      return steps;
    }

    function nearestEnemy() { return pickNearest(world.aliveEnemies(), enemyView); }
    function nearestGem() { return pickNearest(world.aliveGems(), gemView); }

    function pickNearest(list, view) {
      let best = null;
      let bestD = Infinity;
      for (const item of list) {
        const d = Math.abs(item.x - world.hero.x) + Math.abs(item.y - world.hero.y);
        if (d < bestD) { bestD = d; best = item; }
      }
      return best ? view(best) : null;
    }

    // Vues : on renvoie un objet lié à l'entité réelle du monde, avec x/y/hp
    // et un getter `alive` toujours à jour. `_ref` pointe vers l'entité.
    function enemyView(e) {
      return {
        type: 'enemy', _ref: e,
        get x() { return e.x; }, get y() { return e.y; },
        get hp() { return e.hp; }, get health() { return e.hp; },
        get alive() { return e.alive; }, get pos() { return { x: e.x, y: e.y }; },
      };
    }
    function gemView(g) {
      return {
        type: 'gem', _ref: g,
        get x() { return g.x; }, get y() { return g.y; },
        get alive() { return g.alive; }, get pos() { return { x: g.x, y: g.y }; },
      };
    }

    function asPoint(target) {
      if (!target) return null;
      if (typeof target.x === 'number' && typeof target.y === 'number') {
        return { x: target.x, y: target.y };
      }
      return null;
    }

    // Fonctions globales "à plat" (style débutant, sans `hero.`)
    const globals = {
      hero,
      moveRight: (n) => hero.moveRight(n),
      moveLeft: (n) => hero.moveLeft(n),
      moveUp: (n) => hero.moveUp(n),
      moveDown: (n) => hero.moveDown(n),
      moveTo: (t) => hero.moveTo(t),
      attack: (t) => hero.attack(t),
      say: (m) => hero.say(m),
      findNearestEnemy: () => hero.findNearestEnemy(),
      findNearestGem: () => hero.findNearestGem(),
      distanceTo: (t) => hero.distanceTo(t),
    };

    // Quelques fonctions intégrées de Python, utiles dans le code du joueur.
    globals.str = (x) => String(x);
    globals.int = (x) => Math.trunc(Number(x));
    globals.abs = (x) => Math.abs(x);
    globals.len = (x) => (x && x.length != null ? x.length : 0);

    // Alias globaux snake_case pour le mode Python.
    globals.move_right = globals.moveRight;
    globals.move_left = globals.moveLeft;
    globals.move_up = globals.moveUp;
    globals.move_down = globals.moveDown;
    globals.move_to = globals.moveTo;
    globals.find_nearest_enemy = globals.findNearestEnemy;
    globals.find_nearest_gem = globals.findNearestGem;
    globals.distance_to = globals.distanceTo;

    return { hero, globals };
  }

  global.Game = global.Game || {};
  global.Game.buildApi = buildApi;
})(window);
