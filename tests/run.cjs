/*
 * tests/run.cjs — Vérifie sous Node que chaque niveau est résoluble et que
 * l'exécution du code joueur est robuste. Les modules du jeu sont écrits pour
 * le navigateur (global `window`) ; on les charge ici dans un contexte simulé.
 *
 * Usage : node tests/run.cjs
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = {};
sandbox.window = sandbox;
sandbox.Date = Date;
sandbox.Math = Math;
sandbox.console = console;
sandbox.document = { addEventListener() {} };
vm.createContext(sandbox);

for (const f of ['js/engine.js', 'js/api.js', 'js/python.js', 'js/runner.js', 'js/levels.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}

const G = sandbox.Game;
const LEVELS = G.LEVELS;
let failures = 0;

// --- 1. Chaque niveau doit être résoluble par une solution de référence ---
const solutions = [
  `moveRight(6);`,
  `moveRight(4); moveDown(2); moveLeft(4);`,
  `for (let i = 0; i < 12; i++) { moveRight(); }`,
  `while (findNearestGem()) { moveTo(findNearestGem()); }`,
  `let e = findNearestEnemy(); moveRight(2); while (e.alive) { attack(e); } moveRight(6);`,
  `while (findNearestGem()) { moveTo(findNearestGem()); } moveTo({x:9,y:7});`,
  `while (findNearestEnemy()) { let e = findNearestEnemy(); moveTo(e); while (e.alive) { attack(e); } }`,
  // 8 — if/else
  `while (findNearestEnemy() || findNearestGem()) {
     let e = findNearestEnemy();
     if (e) { moveTo(e); while (e.alive) attack(e); }
     else { moveTo(findNearestGem()); }
   }`,
  // 9 — fonction perso
  `function collectAll(){ while(findNearestGem()){ moveTo(findNearestGem()); } } collectAll();`,
  // 10 — boss
  `let b = findNearestEnemy(); moveTo(b); while (b.alive) { attack(b); } moveRight(5);`,
  // 11 — compteur
  `let c = 0; while (findNearestGem()) { moveTo(findNearestGem()); c++; } say("Gemmes : " + c);`,
  // 12 — fonction avec paramètre
  `function defeat(e){ moveTo(e); while(e.alive){ attack(e); } } while(findNearestEnemy()){ defeat(findNearestEnemy()); }`,
  // 13 — grand défi
  `while(findNearestEnemy()){ let e=findNearestEnemy(); moveTo(e); while(e.alive){attack(e);} }
   while(findNearestGem()){ moveTo(findNearestGem()); }
   moveTo({x:9,y:9});`,
];

console.log('— Résolvabilité des niveaux —');
LEVELS.forEach((lvl, i) => {
  const world = new G.World(lvl);
  const res = G.run(solutions[i], world);
  const ok = world.status === 'won';
  if (!ok) failures++;
  // La solution de référence doit aussi tenir dans le "par" (⭐⭐⭐).
  const parOk = lvl.par === undefined || world.actions <= lvl.par;
  if (!parOk) failures++;
  console.log(`${ok ? '✅' : '❌'} L${i + 1} ${lvl.title.padEnd(22)} status=${world.status} ` +
    `actions=${world.actions}/par=${lvl.par}${parOk ? '' : ' ⚠️>par'}` +
    (res.ok ? '' : `  ERR: ${res.error}`));
});

// --- 1b. Les niveaux sont aussi résolubles en Python (transpileur) ---------
const pySolutions = [
  `move_right(6)`,
  `move_right(4)\nmove_down(2)\nmove_left(4)`,
  `for i in range(12):\n    move_right()`,
  `while find_nearest_gem():\n    move_to(find_nearest_gem())`,
  `e = find_nearest_enemy()\nmove_right(2)\nwhile e.alive:\n    attack(e)\nmove_right(6)`,
  `while find_nearest_gem():\n    move_to(find_nearest_gem())\nmove_to({"x": 9, "y": 7})`,
  `while find_nearest_enemy():\n    e = find_nearest_enemy()\n    move_to(e)\n    while e.alive:\n        attack(e)`,
  `while find_nearest_enemy() or find_nearest_gem():\n    e = find_nearest_enemy()\n    if e:\n        move_to(e)\n        while e.alive:\n            attack(e)\n    else:\n        move_to(find_nearest_gem())`,
  `def collect_all():\n    while find_nearest_gem():\n        move_to(find_nearest_gem())\n\ncollect_all()`,
  `b = find_nearest_enemy()\nmove_to(b)\nwhile b.alive:\n    attack(b)\nmove_right(5)`,
  // 11
  `c = 0\nwhile find_nearest_gem():\n    move_to(find_nearest_gem())\n    c = c + 1\nsay("Gemmes : " + str(c))`,
  // 12
  `def defeat(e):\n    move_to(e)\n    while e.alive:\n        attack(e)\n\nwhile find_nearest_enemy():\n    defeat(find_nearest_enemy())`,
  // 13
  `while find_nearest_enemy():\n    e = find_nearest_enemy()\n    move_to(e)\n    while e.alive:\n        attack(e)\nwhile find_nearest_gem():\n    move_to(find_nearest_gem())\nmove_to({"x": 9, "y": 9})`,
];

console.log('\n— Résolvabilité en Python (transpileur) —');
LEVELS.forEach((lvl, i) => {
  const world = new G.World(lvl);
  const res = G.run(pySolutions[i], world, 'python');
  const ok = world.status === 'won';
  if (!ok) failures++;
  console.log(`${ok ? '✅' : '❌'} L${i + 1} ${lvl.title.padEnd(22)} status=${world.status}` +
    (res.ok ? '' : `  ERR: ${res.error}`));
});

// --- 2. Robustesse de l'exécution -----------------------------------------
console.log('\n— Robustesse de l\'exécution —');
function expect(name, code, check) {
  const w = new G.World(LEVELS[0]);
  const r = G.run(code, w);
  const ok = check(r, w);
  if (!ok) failures++;
  console.log(`${ok ? '✅' : '❌'} ${name}`);
}
expect('boucle infinie vide stoppée', 'while(true){}', (r) => r.ok && r.halted === 'loop');
expect('boucle qui agit stoppée (budget)', 'while(true){moveUp();}', (r) => r.ok && r.halted === 'budget');
expect('erreur de syntaxe rapportée', 'moveRight(', (r) => !r.ok && /syntaxe/i.test(r.error));
expect('erreur runtime rapportée', 'foo.bar();', (r) => !r.ok);
expect('code vide sans plantage', '', (r) => r.ok);

console.log(`\n${failures === 0 ? '✅ Tous les tests passent.' : '❌ ' + failures + ' test(s) en échec.'}`);
process.exit(failures === 0 ? 0 : 1);
