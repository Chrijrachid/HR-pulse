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
      par: 6, // ⭐⭐⭐ si résolu en 6 actions ou moins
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
      pyStarter:
        '# Fais avancer le héros vers le portail.\n' +
        '# Astuce : move_right() avance d\'une case.\n' +
        'move_right()\n',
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
      par: 10,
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
      pyStarter:
        '# Suis le couloir jusqu\'au portail.\n' +
        'move_right(4)\n',
      hints: [
        'Va à droite, puis descends, puis va à gauche.',
        'moveRight(4); moveDown(2); moveLeft(4);',
      ],
    },

    {
      title: '3 · La grande ligne',
      concept: 'La boucle for',
      goal: 'exit',
      par: 12,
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
      pyStarter:
        '# Répète un déplacement avec une boucle for.\n' +
        'for i in range(3):\n' +
        '    move_right()\n',
      hints: [
        'Le portail est à 12 cases.',
        'for (let i = 0; i < 12; i++) { moveRight(); }',
      ],
    },

    {
      title: '4 · Chasse aux gemmes',
      concept: 'Boucle + perception',
      goal: 'collect',
      par: 12,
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
      pyStarter:
        '# Tant qu\'il reste des gemmes, va vers la plus proche.\n' +
        'while find_nearest_gem():\n' +
        '    gem = find_nearest_gem()\n' +
        '    move_to(gem)\n',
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
      par: 12,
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
      pyStarter:
        '# Approche l\'ennemi, frappe-le, puis va au portail.\n' +
        'enemy = find_nearest_enemy()\n' +
        '# Avance à côté de lui...\n' +
        '\n' +
        '# Attaque tant qu\'il est vivant...\n' +
        '\n' +
        '# Rejoins le portail !\n',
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
      par: 34,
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
      pyStarter:
        '# D\'abord toutes les gemmes, ensuite le portail.\n' +
        'while find_nearest_gem():\n' +
        '    move_to(find_nearest_gem())\n' +
        '# Puis rejoins la sortie (en bas à droite) :\n' +
        '# move_to({"x": 9, "y": 7})\n',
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
      par: 26,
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
      pyStarter:
        '# Nettoie l\'arène ennemi par ennemi.\n' +
        'while find_nearest_enemy():\n' +
        '    enemy = find_nearest_enemy()\n' +
        '    # approche-toi puis frappe tant qu\'il vit\n' +
        '    move_to(enemy)\n' +
        '    while enemy.alive:\n' +
        '        attack(enemy)\n',
      hints: [
        'moveTo(enemy) s\'arrête juste à côté (il ne marche pas sur l\'ennemi).',
        'La riposte fait des dégâts : surveille hero.health si besoin.',
        'La boucle externe s\'arrête quand il ne reste plus d\'ennemi.',
      ],
    },

    {
      title: '8 · Gemmes et gardiens',
      concept: 'Choisir avec if / else',
      goal: 'clear',
      par: 22,
      description:
        'Ramasse les gemmes 💎 ET vaincs les ennemis 👹. À chaque tour,\n' +
        'décide : s\'il reste un ennemi, combats-le, sinon prends une gemme.',
      map: [
        '#########',
        '#@..G..E#',
        '#.......#',
        '#E..G...#',
        '#...G...#',
        '#########',
      ],
      enemyHp: 10,
      heroDamage: 5,
      heroHp: 45,
      enemyDamage: 3,
      starter:
        '// Tant qu\'il reste un ennemi OU une gemme...\n' +
        'while (findNearestEnemy() || findNearestGem()) {\n' +
        '  let enemy = findNearestEnemy();\n' +
        '  if (enemy) {\n' +
        '    // combats-le\n' +
        '    moveTo(enemy);\n' +
        '    while (enemy.alive) { attack(enemy); }\n' +
        '  } else {\n' +
        '    // prends la gemme la plus proche\n' +
        '    moveTo(findNearestGem());\n' +
        '  }\n' +
        '}\n',
      pyStarter:
        '# Tant qu\'il reste un ennemi OU une gemme...\n' +
        'while find_nearest_enemy() or find_nearest_gem():\n' +
        '    enemy = find_nearest_enemy()\n' +
        '    if enemy:\n' +
        '        # combats-le\n' +
        '        move_to(enemy)\n' +
        '        while enemy.alive:\n' +
        '            attack(enemy)\n' +
        '    else:\n' +
        '        # prends la gemme la plus proche\n' +
        '        move_to(find_nearest_gem())\n',
      hints: [
        'findNearestEnemy() renvoie null quand tous les ennemis sont vaincus.',
        'Le if choisit : combat si enemy existe, sinon ramassage.',
        'La boucle s\'arrête quand il n\'y a plus ni ennemi ni gemme.',
      ],
    },

    {
      title: '9 · La patrouille',
      concept: 'Écrire ta propre fonction',
      goal: 'collect',
      par: 26,
      description:
        'Beaucoup de gemmes dispersées entre des piliers. Écris TA fonction\n' +
        'pour tout ramasser, puis appelle-la.',
      map: [
        '#########',
        '#@.G.G..#',
        '#.#.#.#.#',
        '#G..G..G#',
        '#.#.#.#.#',
        '#..G.G..#',
        '#########',
      ],
      starter:
        '// Définis une fonction qui ramasse toutes les gemmes...\n' +
        'function collectAll() {\n' +
        '  while (findNearestGem()) {\n' +
        '    moveTo(findNearestGem());\n' +
        '  }\n' +
        '}\n' +
        '\n' +
        '// ... puis appelle-la !\n' +
        'collectAll();\n',
      pyStarter:
        '# Définis une fonction qui ramasse toutes les gemmes...\n' +
        'def collect_all():\n' +
        '    while find_nearest_gem():\n' +
        '        move_to(find_nearest_gem())\n' +
        '\n' +
        '# ... puis appelle-la !\n' +
        'collect_all()\n',
      hints: [
        'Une fonction se définit avec function nom() { ... }.',
        'À l\'intérieur, une boucle while ramasse tant qu\'il reste une gemme.',
        'N\'oublie pas d\'appeler collectAll(); après l\'avoir définie.',
      ],
    },

    {
      title: '10 · Le boss',
      concept: 'Combat prolongé + say',
      goal: 'defeatAndExit',
      par: 16,
      description:
        'Un boss coriace 👹 garde la sortie. Approche, frappe-le jusqu\'à\n' +
        'l\'abattre (ça prend plusieurs coups !), puis franchis le portail.',
      map: [
        '###########',
        '#@...E...X#',
        '###########',
      ],
      enemyHp: 40,
      heroDamage: 5,
      heroHp: 40,
      enemyDamage: 2,
      starter:
        '// Le boss a beaucoup de PV : la boucle while frappe jusqu\'au bout.\n' +
        'let boss = findNearestEnemy();\n' +
        'moveTo(boss);\n' +
        'say("En garde !");\n' +
        'while (boss.alive) {\n' +
        '  attack(boss);\n' +
        '}\n' +
        '// Le boss vaincu, la voie est libre : rejoins le portail.\n' +
        'moveRight(5);\n',
      pyStarter:
        '# Le boss a beaucoup de PV : la boucle while frappe jusqu\'au bout.\n' +
        'boss = find_nearest_enemy()\n' +
        'move_to(boss)\n' +
        'say("En garde !")\n' +
        'while boss.alive:\n' +
        '    attack(boss)\n' +
        '# Le boss vaincu, la voie est libre : rejoins le portail.\n' +
        'move_right(5)\n',
      hints: [
        '40 PV / 5 dégâts = 8 coups pour le vaincre.',
        'La boucle while (boss.alive) répète attack() automatiquement.',
        'Une fois le boss mort, sa case devient libre : avance vers X.',
      ],
    },

    {
      title: '11 · Le comptable',
      concept: 'Variables & compteur',
      goal: 'collect',
      par: 14,
      description:
        'Ramasse toutes les gemmes 💎 en les COMPTANT avec une variable,\n' +
        'puis annonce le total avec say().',
      map: [
        '#########',
        '#@.G.G..#',
        '#.......#',
        '#.G...G.#',
        '#########',
      ],
      starter:
        '// Une variable garde le compte des gemmes ramassées.\n' +
        'let count = 0;\n' +
        'while (findNearestGem()) {\n' +
        '  moveTo(findNearestGem());\n' +
        '  count = count + 1;\n' +
        '}\n' +
        'say("Gemmes : " + count);\n',
      pyStarter:
        '# Une variable garde le compte des gemmes ramassées.\n' +
        'count = 0\n' +
        'while find_nearest_gem():\n' +
        '    move_to(find_nearest_gem())\n' +
        '    count = count + 1\n' +
        'say("Gemmes : " + str(count))\n',
      hints: [
        'Initialise la variable AVANT la boucle : let count = 0;',
        'Incrémente-la à chaque gemme : count = count + 1;',
        'En Python, str(count) convertit le nombre en texte.',
      ],
    },

    {
      title: '12 · L\'escouade',
      concept: 'Fonction avec paramètre',
      goal: 'defeat',
      par: 24,
      description:
        'Beaucoup d\'ennemis 👹. Écris une fonction qui prend un ennemi en\n' +
        'PARAMÈTRE et le vainc, puis appelle-la sur chacun.',
      map: [
        '#########',
        '#@..E...#',
        '#...E...#',
        '#..E..E.#',
        '#########',
      ],
      enemyHp: 10,
      heroDamage: 5,
      heroHp: 80,
      enemyDamage: 2,
      starter:
        '// Une fonction qui reçoit un ennemi (paramètre) et le vainc.\n' +
        'function defeat(enemy) {\n' +
        '  moveTo(enemy);\n' +
        '  while (enemy.alive) {\n' +
        '    attack(enemy);\n' +
        '  }\n' +
        '}\n' +
        '\n' +
        'while (findNearestEnemy()) {\n' +
        '  defeat(findNearestEnemy());\n' +
        '}\n',
      pyStarter:
        '# Une fonction qui reçoit un ennemi (paramètre) et le vainc.\n' +
        'def defeat(enemy):\n' +
        '    move_to(enemy)\n' +
        '    while enemy.alive:\n' +
        '        attack(enemy)\n' +
        '\n' +
        'while find_nearest_enemy():\n' +
        '    defeat(find_nearest_enemy())\n',
      hints: [
        'La fonction se déclare avec un paramètre : function defeat(enemy) { ... }.',
        'À l\'intérieur, utilise enemy comme d\'habitude.',
        'Appelle defeat(findNearestEnemy()) tant qu\'il reste un ennemi.',
      ],
    },

    {
      title: '13 · Le grand défi',
      concept: 'Tout combiner',
      goal: 'clearAndExit',
      par: 60,
      description:
        'Le donjon final ! Vaincs tous les ennemis 👹, ramasse toutes les\n' +
        'gemmes 💎, puis rejoins le portail 🌀. À toi de tout combiner.',
      map: [
        '###########',
        '#@..G...E.#',
        '#.#.###.#.#',
        '#..G.G.G..#',
        '#.#.#.#.#.#',
        '#E..G.G..E#',
        '#.#.###.#.#',
        '#..G...G..#',
        '#####.###.#',
        '#........X#',
        '###########',
      ],
      enemyHp: 10,
      heroDamage: 5,
      heroHp: 90,
      enemyDamage: 2,
      starter:
        '// 1) vaincs les ennemis, 2) ramasse les gemmes, 3) va au portail.\n' +
        'while (findNearestEnemy()) {\n' +
        '  let e = findNearestEnemy();\n' +
        '  moveTo(e);\n' +
        '  while (e.alive) { attack(e); }\n' +
        '}\n' +
        'while (findNearestGem()) {\n' +
        '  moveTo(findNearestGem());\n' +
        '}\n' +
        'moveTo({ x: 9, y: 9 });\n',
      pyStarter:
        '# 1) vaincs les ennemis, 2) ramasse les gemmes, 3) va au portail.\n' +
        'while find_nearest_enemy():\n' +
        '    e = find_nearest_enemy()\n' +
        '    move_to(e)\n' +
        '    while e.alive:\n' +
        '        attack(e)\n' +
        'while find_nearest_gem():\n' +
        '    move_to(find_nearest_gem())\n' +
        'move_to({"x": 9, "y": 9})\n',
      hints: [
        'Traite les problèmes l\'un après l\'autre : ennemis, puis gemmes, puis sortie.',
        'Réutilise ce que tu as appris : boucles while, moveTo, attack.',
        'La sortie 🌀 est en bas à droite, en (x:9, y:9).',
      ],
    },
  ];

  global.Game = global.Game || {};
  global.Game.LEVELS = LEVELS;
})(window);
