# EMBER ARCADE — 12 waves, 9 enemy types, 6 power-ups, 3 bosses, 10 combo trials, training mode

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/didinska21/arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/didinska21/arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A lone ember-powered turret ship holds the last violet horizon. Move, shoot the falling threats, and protect both your hull and the ground line. Original canvas art and synthesized Web Audio sound run entirely from static local files.

Consecutive hits raise your multiplier. Close-range kills pay an additional risk bonus. Damage breaks the combo, and three lost hearts end the run. Clear all twelve waves and the final boss to win; continue from the victory screen into endless scaling waves. Your best score lasts for the current page session.

## Play locally

Run `node serve.ts`, then open `http://127.0.0.1:8080`. Node.js 22.18 or later is required for the server and the packaging entrypoint. The game itself has no build step, dependencies, or external assets.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move through the lower defense zone |
| Mouse movement | Steer the ship |
| Space / left mouse | Hold to fire |
| X / right mouse | Detonate a stored nova bomb |
| Shift | Precision movement |
| Enter / click Play | Begin a run |
| T / click Training | Start unlimited-life training |
| P / Escape | Pause or resume |
| M | Toggle synthesized sound |
| R / click after game over | Restart immediately |
| E / click Continue after victory | Enter endless waves |

## Twelve-wave route

1. First Spark — basic cinders, a gentle opening.
2. Needle Rain — fast darts join the descent.
3. Fracture Field — splitters and sine-wave weavers.
4. Ashen Bell — the first guardian and cinder escorts.
5. Iron Weather — three-hit bulwarks protect stingers.
6. Satellite Drift — orbiters circle through the defense lanes.
7. Unstable Sky — drifting mines and erratic wisps.
8. Violet Engine — a mechanical guardian with rotating volleys.
9. Crossfire — all nine enemy families mix.
10. Emberstorm — dense formations and overlapping threats.
11. Last Light — the fastest full-composition assault.
12. Crown of Cinders — the final guardian and its shifting barrage.

## Nine enemy types

- **Cinder:** steady falling meteor.
- **Dart:** small, fast, diagonal needle.
- **Splitter:** breaks into three small cinder fragments.
- **Weaver:** follows a sine-wave path.
- **Bulwark:** armored meteor with three hit points.
- **Stinger:** drone that fires aimed shots.
- **Orbiter:** circles a drifting center.
- **Mine:** drifts, then explodes into a radial volley.
- **Wisp:** fast enemy that changes direction unpredictably.

## Six power-ups

- **Spread:** a three-way shot for a limited time.
- **Rapid:** a faster firing cadence for a limited time.
- **Shield:** absorbs one hit.
- **Nova:** adds a screen-clearing bomb to your stock.
- **Magnet:** pulls nearby power-ups toward the ship for a limited time.
- **Extra life:** restores one heart, up to three.

## Three bosses

- **Ashen Bell, wave 4:** a hanging furnace with fan-shaped volleys.
- **Violet Engine, wave 8:** a rotating ring that launches spiral patterns.
- **Crown of Cinders, wave 12:** a many-pointed crown with aimed bursts and drone reinforcements.

Each boss has its own silhouette, name, health bar, and attack pattern.

## Ten combo trials

The checklist tracks first blood; hit streaks of 5, 10, and 25; a wave cleared without damage; three enemies destroyed by one nova; a boss defeated; five power-ups collected in one wave; 5,000 points earned in one wave; and reaching wave 6. Training slows the spawn rhythm, gives unlimited lives, draws collision hitboxes, and shows damage numbers.

## Repository map

`game/src/` separates configuration, seeded randomness, input, world rules, rendering, screenshot staging, synthesized audio, and boot logic. `shots.json` names four reproducible browser scenes. `main.ts` copies the static game and screenshots and calls the kit's unchanged dossier library. `LICENSE` is MIT.

## Reproducible scenes and tests

The four screenshots are the game's own 1280 × 720 canvas in Chromium. `?shot=cover`, `?shot=boss`, `?shot=gameover`, and `?shot=training` start a fresh seeded world, feed ordinary steering, fire, and bomb inputs through the real rules, and freeze a qualifying frame. Staging never grants health, changes a wave number, or fabricates enemies or scores. `shots.json` records each full query. The frozen scene exposes a read-only simulation report at `window.emberArcade.staged`.

- `node --test tools/rules.test.mjs` verifies content counts, combat, pickup effects, splitting, risk scoring, training, a full twelve-wave victory, all ten trials, endless continuation, and deterministic staging.
- `node tools/browser.mjs` runs keyboard and mouse play checks in real Chromium, including a visible meteor collision, lost hearts, game over, restart, pause, mute, and training entry.
- `node tools/browser.mjs --capture` captures all four staged scenes as JPEGs, reducing browser JPEG quality if necessary to meet the 256 KiB cap. This development helper uses the preinstalled Playwright and explicit Chromium path documented in its source; the shipped game and `main.ts` need no package install.
- `MAKEFUN_OUTPUT_DIR=/tmp/ember-output node main.ts` writes a handoff into a fresh empty directory. It checks the plain-file game tree and screenshot inventory before copying and reports a specific refusal on stderr if packaging cannot complete.
- `node tools/verify.mjs` checks local references and source syntax, verifies every JPEG's dimensions and byte cap, confirms the vendor and license copies, runs `main.ts` into two fresh temporary directories, and compares every output file byte for byte, including `dossier.json`.

The game stores no cookies or persistent scores. The packaging entrypoint makes no network calls. Publishing this repository does not submit an entry to make.fun.
