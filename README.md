# Phaser Collector

A small Phaser 3 mini-game prototype built with Vite.

## Run

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

1. Push this project to a GitHub repository (branch: `main`).
2. In GitHub repo settings, open `Pages`.
3. Set source to `GitHub Actions`.
4. The included workflow `.github/workflows/deploy-pages.yml` will auto deploy on each push to `main`.
5. Site URL will be:
   `https://<your-username>.github.io/<your-repo-name>/`

## Gameplay

- Move with `Arrow Keys` / `WASD` or left-side touch joystick (mobile)
- Gold Star: combo-based score growth
- Red Risk Orb: `+5` score and `-3s` time penalty
- Round length: `30s`
- Combo window: `1.4s`
- Base score per gold collect: `+1`
- Combo bonus: every 2 combo levels adds +1 point
- Best score is saved in `localStorage` (`phaser-collector-best-score`)
- Press `P` or `Esc` to pause/resume

## Features Implemented

- Start menu and in-game loop
- End panel with `Play Again` and `Main Menu`
- Pause menu (`Resume` / `Restart` / `Main Menu`)
- Persistent best score
- Combo scoring and best combo tracking
- Risk/reward target system (red orb)
- Time-based warning effects (last 5 seconds)
- Dynamic difficulty:
  - target shrinks over time/score
  - target movement speed increases over time/score
- Procedural WebAudio feedback (no external sound assets)
- Mobile touch joystick input

## Project Structure

```text
src/
  constants.js
  main.js
  scenes/
    MainScene.js
  systems/
    audio.js
    storage.js
  ui/
    button.js
```

## Notes

- Current bundle size warning is expected because Phaser is bundled in a single client chunk.
- If needed later, split code with dynamic imports or custom Rollup chunk config.

## Next Suggested Milestones

1. Add scene split (`BootScene`, `MenuScene`, `GameScene`, `UIScene`).
2. Add testable config layer for balance values (combo window, scoring curve, difficulty curve).
3. Add deployment target (GitHub Pages / Netlify) with CI build workflow.
