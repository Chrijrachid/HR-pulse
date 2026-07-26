/*
 * engine.js — Moteur de simulation du jeu (type CodeCombat).
 *
 * Le monde est une grille. Le code du joueur appelle des fonctions de l'API
 * (voir api.js) qui modifient l'état du monde de façon SYNCHRONE et
 * enregistrent une "frame" (photo de l'état) après chaque action. Le rendu
 * (game.js) rejoue ensuite ces frames avec une animation.
 *
 * Enregistrer l'état après chaque action permet aux boucles/conditions du
 * joueur de lire l'état courant du monde (position des ennemis, gemmes, etc.),
 * exactement comme dans CodeCombat.
 */

(function (global) {
  'use strict';

  // Symboles utilisés dans les cartes (grilles ASCII des niveaux).
  //   '#' mur         '.' sol libre
  //   '@' départ héros 'X' sortie / objectif
  //   'G' gemme        'E' ennemi
  const TILE = {
    WALL: '#',
    FLOOR: '.',
    HERO: '@',
    EXIT: 'X',
    GEM: 'G',
    ENEMY: 'E',
  };

  // Erreur "propre" : arrêt volontaire de la simulation (victoire, mort,
  // budget d'actions dépassé…). On la distingue des vraies erreurs JS.
  class SimHalt extends Error {
    constructor(reason) {
      super(reason);
      this.name = 'SimHalt';
      this.reason = reason;
    }
  }

  const MAX_ACTIONS = 400; // garde-fou contre les boucles trop longues

  class World {
    constructor(level) {
      this.level = level;
      this.width = 0;
      this.height = 0;
      this.walls = [];      // walls[y][x] = true/false
      this.gems = [];       // { x, y, alive }
      this.enemies = [];    // { id, x, y, hp, maxHp, alive, damage }
      this.exit = null;     // { x, y } ou null
      this.hero = null;     // { x, y, hp, maxHp, dir, damage }
      this.frames = [];     // suite de snapshots pour l'animation
      this.actions = 0;     // nombre d'actions consommées
      this.logs = [];       // messages say() + événements
      this.status = 'running'; // 'running' | 'won' | 'lost'
      this._parse(level);
      this.recordFrame(null); // frame initiale
    }

    _parse(level) {
      const rows = level.map;
      this.height = rows.length;
      this.width = Math.max(...rows.map((r) => r.length));
      let enemyId = 0;
      for (let y = 0; y < this.height; y++) {
        this.walls[y] = [];
        const row = rows[y];
        for (let x = 0; x < this.width; x++) {
          const ch = row[x] || TILE.FLOOR;
          this.walls[y][x] = ch === TILE.WALL;
          if (ch === TILE.HERO) {
            this.hero = {
              x, y,
              hp: level.heroHp || 20,
              maxHp: level.heroHp || 20,
              dir: 'right',
              damage: level.heroDamage || 5,
            };
          } else if (ch === TILE.EXIT) {
            this.exit = { x, y };
          } else if (ch === TILE.GEM) {
            this.gems.push({ x, y, alive: true });
          } else if (ch === TILE.ENEMY) {
            const hp = level.enemyHp || 10;
            this.enemies.push({
              id: enemyId++, x, y,
              hp, maxHp: hp, alive: true,
              damage: level.enemyDamage || 4,
            });
          }
        }
      }
      if (!this.hero) throw new Error("Ce niveau n'a pas de héros ('@').");
    }

    // --- Requêtes sur le monde -------------------------------------------

    inBounds(x, y) {
      return x >= 0 && y >= 0 && x < this.width && y < this.height;
    }

    isWall(x, y) {
      return !this.inBounds(x, y) || this.walls[y][x];
    }

    enemyAt(x, y) {
      return this.enemies.find((e) => e.alive && e.x === x && e.y === y) || null;
    }

    gemAt(x, y) {
      return this.gems.find((g) => g.alive && g.x === x && g.y === y) || null;
    }

    isBlocked(x, y) {
      return this.isWall(x, y) || this.enemyAt(x, y) !== null;
    }

    aliveGems() { return this.gems.filter((g) => g.alive); }
    aliveEnemies() { return this.enemies.filter((e) => e.alive); }

    // --- Mutations (appelées par l'API) ----------------------------------

    consumeAction() {
      this.actions++;
      if (this.actions > MAX_ACTIONS) {
        throw new SimHalt('budget'); // trop d'actions -> on arrête
      }
    }

    // Déplace le héros d'une case dans une direction. Retourne true si bougé.
    step(dx, dy, dir) {
      if (this.status !== 'running') throw new SimHalt(this.status);
      this.consumeAction();
      this.hero.dir = dir;
      const nx = this.hero.x + dx;
      const ny = this.hero.y + dy;
      let moved = false;
      if (!this.isBlocked(nx, ny)) {
        this.hero.x = nx;
        this.hero.y = ny;
        moved = true;
        // Ramassage automatique d'une gemme sur la case.
        const gem = this.gemAt(nx, ny);
        if (gem) {
          gem.alive = false;
          this.log('💎 Gemme ramassée !');
        }
      } else {
        this.log('🚧 Chemin bloqué.', 'bump');
      }
      this._enemiesRetaliate();
      this.recordFrame(moved ? 'move' : 'bump');
      this._checkEnd();
      return moved;
    }

    attack(view) {
      if (this.status !== 'running') throw new SimHalt(this.status);
      this.consumeAction();
      // `view` peut être une "vue" renvoyée par l'API : on récupère l'entité
      // réelle du monde via _ref pour pouvoir la modifier.
      const target = view && view._ref ? view._ref : view;
      if (!target || !target.alive) {
        this.log('⚔️ Personne à attaquer ici.');
        this.recordFrame('idle');
        return false;
      }
      // Le héros doit être adjacent (4 directions) pour frapper.
      const dist = Math.abs(target.x - this.hero.x) + Math.abs(target.y - this.hero.y);
      if (dist > 1) {
        this.log('⚔️ Cible trop loin pour attaquer.');
        this.recordFrame('idle');
        return false;
      }
      this.hero.dir = target.x < this.hero.x ? 'left'
        : target.x > this.hero.x ? 'right' : this.hero.dir;
      target.hp -= this.hero.damage;
      this.log(`⚔️ Attaque ! Ennemi à ${Math.max(0, target.hp)} PV.`, 'attack');
      if (target.hp <= 0) {
        target.alive = false;
        this.log('☠️ Ennemi vaincu !');
      }
      this._enemiesRetaliate();
      this.recordFrame('attack');
      this._checkEnd();
      return true;
    }

    say(msg) {
      this.consumeAction();
      this.log('💬 ' + msg, 'say');
      this.recordFrame('say', String(msg));
      return msg;
    }

    // Les ennemis vivants adjacents ripostent en infligeant des dégâts.
    _enemiesRetaliate() {
      for (const e of this.aliveEnemies()) {
        const dist = Math.abs(e.x - this.hero.x) + Math.abs(e.y - this.hero.y);
        if (dist === 1) {
          this.hero.hp -= e.damage;
          if (this.hero.hp < 0) this.hero.hp = 0;
        }
      }
    }

    _checkEnd() {
      if (this.hero.hp <= 0) {
        this.status = 'lost';
        this.log('💀 Le héros est tombé...');
        this.recordFrame('death');
        throw new SimHalt('lost');
      }
      if (this._goalReached()) {
        this.status = 'won';
        this.log('🏆 Niveau réussi !');
        this.recordFrame('win');
        throw new SimHalt('won');
      }
    }

    // Objectif atteint selon le type de niveau.
    _goalReached() {
      const goal = this.level.goal || 'exit';
      const gemsDone = this.aliveGems().length === 0;
      const enemiesDone = this.aliveEnemies().length === 0;
      const atExit = this.exit && this.hero.x === this.exit.x && this.hero.y === this.exit.y;
      switch (goal) {
        case 'collect': return gemsDone;
        case 'defeat': return enemiesDone;
        case 'collectAndExit': return gemsDone && atExit;
        case 'defeatAndExit': return enemiesDone && atExit;
        case 'clear': return gemsDone && enemiesDone;
        case 'clearAndExit': return gemsDone && enemiesDone && atExit;
        case 'exit':
        default: return !!atExit;
      }
    }

    log(text, kind) {
      this.logs.push({ text, kind: kind || 'info' });
    }

    // Snapshot de l'état, ajouté à la liste des frames pour l'animation.
    recordFrame(action, msg) {
      this.frames.push({
        action: action || null,
        msg: msg || null,
        hero: { x: this.hero.x, y: this.hero.y, hp: this.hero.hp, maxHp: this.hero.maxHp, dir: this.hero.dir },
        gems: this.gems.map((g) => ({ x: g.x, y: g.y, alive: g.alive })),
        enemies: this.enemies.map((e) => ({ x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, alive: e.alive })),
        status: this.status,
      });
    }
  }

  global.Game = global.Game || {};
  global.Game.World = World;
  global.Game.SimHalt = SimHalt;
  global.Game.TILE = TILE;
})(window);
