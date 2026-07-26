# CLAUDE.md

Guidance for AI assistants (and humans) working in this repository.

---

## 1. Project overview

- **Name:** CodeQuest (repo: `hr-pulse`)
- **Purpose:** A browser-based "learn to code" game inspired by
  [CodeCombat](https://codecombat.com). The player writes JavaScript to guide a
  hero across grid-based levels — moving, collecting gems, fighting enemies, and
  reaching the exit portal. It teaches functions, loops, conditions and simple
  algorithms through play.
- **Status:** Working game, 10 levels, star scoring, GitHub Actions CI. No
  build step, no dependencies.

## 2. Repository structure

```
index.html        Game page (code editor + game board)
css/style.css     Dark theme and layout
js/engine.js      Simulation engine (grid, hero, enemies, animation "frames")
js/api.js         API exposed to the player's code + BFS pathfinding (moveTo)
js/runner.js      Safe execution of player code (infinite-loop guards)
js/levels.js      Level definitions (ASCII maps, goals, hints)
js/game.js        Controller: UI, canvas rendering, animation
tests/run.cjs     Node test suite (solvability within par + execution robustness)
docs/preview.png  Screenshot used in the README
.github/workflows/ci.yml   Runs `npm test` on push/PR (Node 18 & 20)
```

## 3. Tech stack

- **Language:** Vanilla JavaScript (ES2017+), HTML5 Canvas, CSS.
- **Framework(s):** None — intentionally dependency-free.
- **Package manager:** npm (only for the `start`/`test` scripts; no installs).
- **Storage:** Browser `localStorage` (saved code, solved levels, best stars).

## 4. Development workflow

- **Install dependencies:** none required.
- **Run locally:** `npm start` (serves on http://localhost:8000) — or just open
  `index.html` directly in a browser.
- **Build:** none (static files).
- **Run tests:** `npm test` (runs `node tests/run.cjs`).
- **Lint / format / type-check:** not configured.

## 5. Conventions

- Plain JS wrapped in IIFEs that attach to a single global namespace `window.Game`
  (`Game.World`, `Game.buildApi`, `Game.run`, `Game.LEVELS`). No modules/bundler.
- Comments and player-facing UI strings are in **French**; code identifiers are
  in English.
- The simulation is **synchronous**: the player's code mutates world state
  immediately and each action records a "frame"; `game.js` replays frames with
  animation. This is what lets player loops/conditions read live world state.
- Keep it dependency-free and runnable by opening `index.html` — don't introduce
  a build step without a strong reason.

## 6. Adding a level

Append an object to the `LEVELS` array in `js/levels.js` (see the README's
"Ajouter un niveau" section). Map symbols: `#` wall, `.` floor, `@` hero start,
`X` exit, `G` gem, `E` enemy. Then add a reference solution to `tests/run.cjs`
so the level stays provably solvable.

## 7. Git & branching

- Create a feature branch for changes; keep commit messages clear and descriptive.
- Run `npm test` before committing changes to the engine, API, runner, or levels.

## 8. Notes for AI assistants

- Prefer the project's own scripts (`npm start`, `npm test`) over ad-hoc commands.
- When changing the engine/API, re-run `tests/run.cjs`; it catches broken levels
  and execution-safety regressions (infinite-loop handling, error reporting).
