# Cinder Reliquary — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Aldy1993/cinder-reliquary-20261212/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Aldy1993/cinder-reliquary-20261212/reward.svg)

Entry for the make.fun bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Climb 9 floors of a burning tower as the Ember Warden. Draft your deck card
by card, read every enemy intent, spend 3 Energy a turn wisely, collect
relics and potions — and tear out the Reliquary Heart on floor 9.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts`, then the
printed address). No network, no build step, no assets: every figure, card
and sound is drawn/synthesised in code.

- **Map** — click a glowing room: ⚔ battle, ☠ elite (relic), 🔥 rest/upgrade,
  🪙 shop, ? event, ♥ the Heart. Every path ends at the boss.
- **Combat** — click a card (or press 1–9), then click its target. The bubble
  above each enemy is its exact intent for after your turn. `E`/Enter ends
  the turn, `D` views your deck, Esc cancels/pauses, `R` starts a new run.
- **Systems** — 24 draftable cards (attacks, skills, powers), Burn /
  Vulnerable / Weak / Strength / Dexterity / Thorns, card upgrades, card
  removal, 8 relics, 4 potions, events with real trade-offs, score + rank.

## Layout

- `game/index.html` + `game/src/` — the game (`cards.js` data, `engine.js`
  pure rules, `render.js` canvas art, `main.js` input/flow, `audio.js`
  synth, `rng.js` seeded RNG, `shots.js` screenshot staging)
- `main.ts` — hand-in program: mirrors `game/` + `screenshots/` to the
  output dir and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play
- `screenshots/` — 4 real renders of the game (cover combat, map, reward, title)
