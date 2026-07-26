/*
 * levels.js — Définition des niveaux.
 *
 * Chaque niveau : titre, description, carte ASCII, objectif, code de départ,
 * et éventuellement des indices (hints). Symboles de carte :
 *   # mur   . sol   @ héros   X sortie   G gemme   E ennemi
 *
 * goal :
 *   'exit'            atteindre X
 *   'collect'         ramasser toutes les gemmes
 *   'defeat'          vaincre tous les ennemis
 *   'collectAndExit'  toutes les gemmes puis X
 *   'defeatAndExit'   tous les ennemis puis X
 */

(function (global) {
  'use strict';

  const LEVELS = [
    {
      title: '1 · Premiers pas',
      concept: 'Appeler une fonction',
      goal: 'exit',
      description:
        "Amène le héros jusqu'au portail 🌀 à droite.\n" +
        "Chaque appel de moveRight() avance d'une case.",
      map: [
        '#########',
        '#@.....X#',
        '#########',
      ],
      starter:
        '// Fais avancer le héros vers le portail.\n' +
        '// Astuce : moveRight() avance d\'une case.\n' +
        'moveRight();\n',
      hints: [
        'Le portail est à 6 cases à droite.',
        'Tu peux appeler moveRight() plusieurs fois...',
        'moveRight(6) fait 6 pas d\'un coup !',
      ],
    },

    {
      title: '2 · Le détour',
      concept: 'Enchaîner des instructions',
      goal: 'exit',
      description:
        "Le chemin fait un coude. Combine moveRight, moveDown et moveLeft\n" +
        'pour rejoindre le portail.',
      map: [
        '#######',
        '#@....#',
        '#####.#',
        '#X....#',
        '#######',
      ],
      starter:
        '// Suis le couloir jusqu\'au portail.\n' +
        'moveRight(4);\n',
      hints: [
        'Va à droite, puis descends, puis va à gauche.',
        'moveRight(4); moveDown(2); moveLeft(4);',
      ],
    },

    {
      title: '3 · La grande ligne',
      concept: 'La boucle for',
      goal: 'exit',
      description:
        'Un long couloir ! Plutôt que répéter moveRight, utilise une boucle.',
      map: [
        '###############',
        '#@...........X#',
        '###############',
      ],
      starter:
        '// Répète un déplacement avec une boucle for.\n' +
        'for (let i = 0; i < 3; i++) {\n' +
        '  moveRight();\n' +
        '}\n',
      hints: [
        'Le portail est à 12 cases.',
        'for (let i = 0; i < 12; i++) { moveRight(); }',
      ],
    },

    {
      title: '4 · Chasse aux gemmes',
      concept: 'Boucle + perception',
      goal: 'collect',
      description:
        'Ramasse TOUTES les gemmes 💎. Utilise findNearestGem() et moveTo()\n' +
        'dans une boucle pour aller vers la plus proche à chaque fois.',
      map: [
        '#########',
        '#@..G...#',
        '#.......#',
        '#..G..G.#',
        '#...G...#',
        '#########',
      ],
      starter:
        '// Tant qu\'il reste des gemmes, va vers la plus proche.\n' +
        'while (findNearestGem()) {\n' +
        '  let gem = findNearestGem();\n' +
        '  moveTo(gem);\n' +
        '}\n',
      hints: [
        'findNearestGem() renvoie la gemme la plus proche (ou null).',
        'moveTo(gem) déplace le héros case par case vers la gemme.',
        'La boucle while s\'arrête quand findNearestGem() renvoie null.',
      ],
    },

    {
      title: '5 · Le gardien',
      concept: 'Combat',
      goal: 'defeatAndExit',
      description:
        'Un gardien 👹 bloque le passage. Approche-toi puis attack()\n' +
        'jusqu\'à le vaincre, puis file au portail.',
      map: [
        '###########',
        '#@..E....X#',
        '###########',
      ],
      enemyHp: 15,
      heroDamage: 5,
      heroHp: 30,
      starter:
        '// Approche l\'ennemi, frappe-le, puis va au portail.\n' +
        'let enemy = findNearestEnemy();\n' +
        '// Avance à côté de lui...\n' +
        '\n' +
        '// Attaque tant qu\'il est vivant...\n' +
        '\n' +
        '// Rejoins le portail !\n',
      hints: [
        'moveRight(2) pour arriver juste à gauche de l\'ennemi.',
        'while (enemy.alive) { attack(enemy); }',
        'Ensuite moveRight jusqu\'au portail (la case de l\'ennemi est libre).',
      ],
    },

    {
      title: '6 · Le labyrinthe',
      concept: 'Conditions',
      goal: 'collectAndExit',
      description:
        'Récupère les gemmes dispersées dans le labyrinthe, puis atteins\n' +
        'le portail. Combine perception, boucle et déplacement.',
      map: [
        '###########',
        '#@..#..G..#',
        '#.#.#.###.#',
        '#.#...#.#.#',
        '#.#####.#.#',
        '#G....#..G#',
        '#.###.###.#',
        '#...#....X#',
        '###########',
      ],
      starter:
        '// D\'abord toutes les gemmes, ensuite le portail.\n' +
        'while (findNearestGem()) {\n' +
        '  moveTo(findNearestGem());\n' +
        '}\n' +
        '// Puis rejoins la sortie (en bas à droite) :\n' +
        '// moveTo({ x: 9, y: 7 });\n',
      hints: [
        'moveTo suit un chemin simple ; s\'il se bloque contre un mur,',
        'décompose le trajet en plusieurs moveTo intermédiaires.',
        'La sortie est en (x:9, y:7).',
      ],
    },

    {
      title: '7 · L\'arène',
      concept: 'Boucle + condition + combat',
      goal: 'defeat',
      description:
        'Plusieurs ennemis ! Boucle : trouve le plus proche, approche-toi,\n' +
        'et attaque-le jusqu\'à ce que l\'arène soit nettoyée.',
      map: [
        '#########',
        '#@..E...#',
        '#.......#',
        '#...E..E#',
        '#.......#',
        '#..E....#',
        '#########',
      ],
      enemyHp: 10,
      heroDamage: 5,
      heroHp: 60,
      enemyDamage: 3,
      starter:
        '// Nettoie l\'arène ennemi par ennemi.\n' +
        'while (findNearestEnemy()) {\n' +
        '  let enemy = findNearestEnemy();\n' +
        '  // approche-toi puis frappe tant qu\'il vit\n' +
        '  moveTo(enemy);\n' +
        '  while (enemy.alive) {\n' +
        '    attack(enemy);\n' +
        '  }\n' +
        '}\n',
      hints: [
        'moveTo(enemy) s\'arrête juste à côté (il ne marche pas sur l\'ennemi).',
        'La riposte fait des dégâts : surveille hero.health si besoin.',
        'La boucle externe s\'arrête quand il ne reste plus d\'ennemi.',
      ],
    },
  ];

  global.Game = global.Game || {};
  global.Game.LEVELS = LEVELS;
})(window);
