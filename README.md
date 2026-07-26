# 🦸 CodeQuest — un jeu pour apprendre à coder

CodeQuest est un petit jeu de programmation dans le navigateur, inspiré de
[CodeCombat](https://codecombat.com). On y écrit du **code JavaScript** pour
guider un héros à travers des niveaux : le déplacer, ramasser des gemmes,
combattre des ennemis et atteindre le portail de sortie.

Aucune installation, aucune dépendance : **ouvre simplement `index.html`** dans
ton navigateur et joue.

![Aperçu du jeu](docs/preview.png)

## ▶️ Lancer le jeu

```bash
# Option 1 : ouvrir directement le fichier
#   -> double-clique sur index.html

# Option 2 : servir en local (recommandé)
python3 -m http.server 8000
#   -> ouvre http://localhost:8000
```

## 🎮 Comment jouer

1. Choisis un niveau dans la colonne de gauche.
2. Lis l'objectif et écris ton code dans l'éditeur du centre.
3. Clique sur **▶ Exécuter** (ou `Ctrl`/`Cmd` + `Entrée`).
4. Regarde ton héros exécuter tes instructions sur le plateau à droite.
5. Bloqué ? Le bouton **💡 Indice** te donne des pistes progressives.

Ta progression, tes étoiles et ton code sont sauvegardés automatiquement dans
le navigateur (`localStorage`).

## 🐍 JavaScript ou Python

Un sélecteur en haut de l'éditeur permet de coder en **JavaScript** ou en
**Python**. En Python, les fonctions existent en `snake_case`
(`move_right`, `find_nearest_gem`, `move_to`…) et tu utilises l'indentation,
`def`, `range()`, `if/elif/else`, `and`/`or`/`not`, `True/False/None`. Le code
Python est traduit en JavaScript par un petit transpileur (sous-ensemble
pédagogique, sans dépendance — voir `js/python.js`). Ton code est sauvegardé
séparément pour chaque langage.

## ⭐ Étoiles

Chaque niveau a un « par » (nombre d'actions cible). À la victoire tu gagnes :

- ⭐⭐⭐ si tu réussis en **≤ par** actions,
- ⭐⭐ en ≤ 1,5 × par,
- ⭐ sinon (mais le niveau est réussi).

Ton meilleur score par niveau est conservé — rejoue pour optimiser ton code et
décrocher les 3 étoiles !

## 🛠️ Créer et partager des niveaux

Clique sur **« Créer un niveau »** (en haut du jeu) pour ouvrir l'éditeur
(`create.html`) :

- Choisis un pinceau (sol, mur 🧱, gemme 💎, ennemi 👹, départ 🦸, sortie 🌀)
  et **peins la grille** (clic ou clic-glissé).
- Règle la taille, l'objectif, les points de vie et le « par ».
- **Tester / Jouer** lance ton niveau ; **Copier le lien de partage** génère
  un lien `index.html#lvl=...` : le niveau est encodé dans l'URL, donc il
  suffit de partager le lien — aucun serveur nécessaire.

![L'éditeur de niveaux](docs/editor.png)

## 🧩 Les niveaux

Chaque niveau introduit un concept de programmation :

| #  | Niveau              | Concept                          |
|----|---------------------|----------------------------------|
| 1  | Premiers pas        | Appeler une fonction             |
| 2  | Le détour           | Enchaîner des instructions       |
| 3  | La grande ligne     | La boucle `for`                  |
| 4  | Chasse aux gemmes   | Boucle `while` + perception      |
| 5  | Le gardien          | Combat                           |
| 6  | Le labyrinthe       | Conditions + navigation          |
| 7  | L'arène             | Boucles imbriquées + combat      |
| 8  | Gemmes et gardiens  | Choisir avec `if` / `else`       |
| 9  | La patrouille       | Écrire ta propre fonction        |
| 10 | Le boss             | Combat prolongé + `say`          |
| 11 | Le comptable        | Variables & compteur             |
| 12 | L'escouade          | Fonction avec paramètre          |
| 13 | Le grand défi       | Tout combiner (donjon final)     |

## 📖 L'API du héros

Le code que tu écris dispose de ces fonctions :

| Fonction | Effet |
|----------|-------|
| `moveRight(n)`, `moveLeft(n)`, `moveUp(n)`, `moveDown(n)` | Avance de `n` cases (1 par défaut) |
| `moveTo(cible)` | Va vers une cible en suivant le plus court chemin (BFS, évite murs et ennemis) |
| `attack(ennemi)` | Frappe un ennemi adjacent |
| `say("texte")` | Affiche une bulle de dialogue |
| `findNearestGem()` | Renvoie la gemme la plus proche, ou `null` |
| `findNearestEnemy()` | Renvoie l'ennemi le plus proche, ou `null` |
| `hero.pos` | Position `{x, y}` du héros |
| `hero.health` | Points de vie du héros |
| `hero.distanceTo(cible)` | Distance (Manhattan) jusqu'à la cible |

Tu peux aussi utiliser tout le JavaScript standard : `for`, `while`, `if`,
variables, fonctions, etc.

## 🏗️ Architecture du code

Le projet est en HTML/CSS/JavaScript pur, sans build ni dépendance.

```
index.html        Page du jeu (éditeur + plateau)
css/style.css     Thème et mise en page
js/engine.js      Moteur de simulation (grille, héros, ennemis, "frames")
js/api.js         API exposée au code du joueur (+ pathfinding BFS)
js/runner.js      Exécution sécurisée du code (garde anti-boucle-infinie)
js/levels.js      Définition des niveaux (cartes ASCII, objectifs, indices)
js/game.js        Contrôleur : UI, rendu canvas, animation
```

**Principe de simulation.** Le code du joueur appelle l'API, qui modifie l'état
du monde de façon **synchrone** et enregistre une « frame » (photo de l'état)
après chaque action. Le rendu rejoue ensuite ces frames en les animant. Comme
l'état est mis à jour immédiatement, les boucles et conditions du joueur peuvent
lire l'état courant du monde (position des ennemis, gemmes restantes…), tout
comme dans CodeCombat.

**Sécurité d'exécution.** Deux garde-fous empêchent les blocages :
le moteur limite le nombre d'actions (`MAX_ACTIONS`), et une garde est injectée
dans les boucles `for`/`while`/`do` du joueur pour stopper aussi les boucles
sans effet (ex. `while (true) {}`).

## ➕ Ajouter un niveau

Ajoute un objet dans le tableau `LEVELS` de `js/levels.js` :

```js
{
  title: '11 · Mon niveau',
  concept: 'Ce que le niveau enseigne',
  goal: 'exit', // exit | collect | defeat | collectAndExit | defeatAndExit | clear | clearAndExit
  par: 10,      // nombre d'actions cible pour ⭐⭐⭐
  description: 'Consigne affichée au joueur.',
  map: [
    '#######',
    '#@...X#',   // @ héros  X sortie  G gemme  E ennemi  # mur  . sol
    '#######',
  ],
  starter: 'moveRight();\n',
  hints: ['Premier indice…', 'Deuxième indice…'],
}
```

## ✅ Tests & CI

Une petite suite Node (`tests/run.cjs`) vérifie que chaque niveau est résoluble
**dans son « par »** et que l'exécution du code est robuste (boucles infinies,
erreurs). Les modules du jeu, écrits pour le navigateur, sont chargés dans un
contexte simulant `window`.

```bash
npm test
```

La CI GitHub Actions (`.github/workflows/ci.yml`) lance ces tests à chaque push
et pull request (Node 18 et 20).
