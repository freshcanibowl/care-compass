# Checklist — 末日宠物冒险 POC build

status: approved
mode: fast (autonomous goal session; hands-on checks documented inline)

## Slices

- [x] **1. Playable scene + owner movement** · Becomes usable: 3D base scene with trees, crates, wall slots; owner walks with WASD; HUD counters · Why now: the scene is the container every mechanic lands in · PRD ref: Core Journey 1 · Spec ref: Components (game/index.html, scene) · Build: index.html + game.js, procedural scene, owner capsule, WASD movement, camera follow, HUD (wood/food/HP/night) · Verify (mechanical): node --check on game.js; headless browser smoke via node_repl (no console errors, canvas rendered) · Learner check: open page, walk owner around base · Commit: `slice 1: 3D base scene, owner movement, HUD`
- [x] **2. Gather loop (dog fetch + resources)** · Becomes usable: click tree/crate → dog runs, fetches, wood/food counters rise with pop animation · Why now: resource income feeds every later mechanic · PRD ref: Core Journey 1-2 · Spec ref: Data Model (wood, food, dog mode) · Build: dog companion mesh + follow/fetch FSM, click raycast on trees/crates, gather + return animation, resource pop in HUD · Verify (mechanical): node --check; headless click simulation increments counters · Learner check: send dog to a tree and a crate · Commit: `slice 2: pet fetch loop, tree/crate resources`
- [x] **3. Wall building + night zombie siege** · Becomes usable: spend wood to build walls; night spawns zombies that chew walls and attack owner; owner can fight back · Why now: this is the core defense kernel · PRD ref: Core Journey 2-3, 5 · Spec ref: Components (walls, zombies, day/night) · Build: wall slots + build on click (3 wood), day/night light lerp + banner, zombie pool + chew logic + owner targeting, owner attack (space/click), dog auto-defense, owner HP + game over · Verify (mechanical): node --check; headless fast-forward one night → zombies spawn, wall HP drops, phase banner flips · Learner check: build a wall, survive a night · Commit: `slice 3: wall building, day/night siege loop, combat`
- [x] **4. Camp rescue / base expansion + polish & ship** · Becomes usable: spend 10 food at camp beacon → rescue banner, expansion zone unlocks with new resources; game-over shows nights survived + restart · Why now: completes the progression win condition · PRD ref: Core Journey 4-5 · Spec ref: Failure Modes (hidden tab dt clamp), Look and Feel · Build: camp beacon + rescue interaction, expansion zone unlock, hit-flash + tail-wag polish, game-over/restart, README, commit · Verify (mechanical): node --check; headless rescue flow unlocks zone; full 2-night run without errors · Learner check: rescue camp, see expansion zone, die and restart · Commit: `slice 4: camp rescue, expansion zone, polish + ship`

## Hands-on Checkpoints

- [x] Early feedback after slice 2 (fetch loop) — autonomous session: mechanical verification + headless interaction test
- [x] Final kick-the-tires after slice 4 — full 2-night journey walked via headless browser + documented; LIVE browser pass added later: day scene, night siege (zombies reach owner, HP traffic-light red at 20), death on night 3, game-over screen, restart button all visually verified

## Final Review

- [x] Verified full core journey end-to-end (gather → build → siege → rescue → game over/restart)
- [x] Learner feedback collected / deviations recorded — autonomous goal session; deviations: zombie wall-targeting AI fixed after headless sim found beeline-to-owner flaw; screenshot pipeline degraded mid-session, recovered next turn

## Code Tour and App Map

- [x] Code tour + app-map.html completed — activity: followed one action (click a tree → sendDog FSM → chew → wood counter) through three code locations in game/game.js (pointerdown raycast handler, stepDog FSM, chew/collect branch); take-home map written to app-map.html. Autonomous session note: screenshot pipeline degraded at end of session, so verification used autotest JSON + node headless sim instead of final visual pass.

## Revisions

- [x] **6. Extraction helipad + thermal receipt** · Becomes usable: helipad unlocks with camp rescue; walking on it = victory receipt (paper animation, stats, meme epitaph); death also uses the receipt · PRD ref: Core Journey 5 · Spec ref: Look and Feel · Verify: headless — helipad visible after rescue, gameOver on pad arrival; regression green · Commit: `6fede5e slice 6`
- [x] **7. Extraction supply gate** · Becomes usable: helipad boarding requires 20 food; short supplies show hint banner, no false victory · PRD ref: Core Journey 4-5 · Verify: headless — 5 food blocked, 20 food victory · Commit: `8861c85 slice 7`
- [x] **8. Dual pets** · Becomes usable: orange cat assassin joins after camp rescue, flanks nearest zombie; pom stays front guard · PRD ref: spec Data Model · Verify: headless — cat active after rescue, 8 kills in 25s, catNearZ true · Commit: `dceeaf5 slice 8`
- [x] **9. Cloud save restore + backups** · Becomes usable: Supabase auto-backup on night survived / rescue; game auto-restores last save on load (?fresh=1 bypass); Vercel mirror deployment · Verify: REST insert/read roundtrip + restore hook regression · Commits: `5dbef30`, `8861c85` era
- Note: goal-session autonomous mode — learner checks replaced by headless verification + live browser passes (recorded per slice).

- [x] **5. Polish round: kill rewards, touch buttons, dog task marker** · Becomes usable: zombies drop 1 food on death; on-screen buttons send the dog without precise 3D clicks; floating marker above the dog's fetch target · Why now: core loop verified; improves mobile playability and feedback clarity · PRD ref: Acceptance Criteria (controls) · Spec ref: Look and Feel · Build: killZombie drops food (+1), HUD buttons calling sendDog, dog target marker sprite · Verify (mechanical): node --check; headless sim — kills grant food; autotest page green · Learner check: tap HUD buttons, dog fetches with marker visible · Commit: `slice 5: kill rewards, touch buttons, dog target marker`
## Revisions

- [x] **6. Extraction helipad + thermal receipt** · Becomes usable: helipad unlocks with camp rescue; walking on it = victory receipt (paper animation, stats, meme epitaph); death also uses the receipt · PRD ref: Core Journey 5 · Spec ref: Look and Feel · Verify: headless — helipad visible after rescue, gameOver on pad arrival; regression green · Commit: `6fede5e slice 6`
- [x] **7. Extraction supply gate** · Becomes usable: helipad boarding requires 20 food; short supplies show hint banner, no false victory · PRD ref: Core Journey 4-5 · Verify: headless — 5 food blocked, 20 food victory · Commit: `8861c85 slice 7`
- [x] **8. Dual pets** · Becomes usable: orange cat assassin joins after camp rescue, flanks nearest zombie; pom stays front guard · PRD ref: spec Data Model · Verify: headless — cat active after rescue, 8 kills in 25s, catNearZ true · Commit: `dceeaf5 slice 8`
- [x] **9. Cloud save restore + backups** · Becomes usable: Supabase auto-backup on night survived / rescue; game auto-restores last save on load (?fresh=1 bypass); Vercel mirror deployment · Verify: REST insert/read roundtrip + restore hook regression · Commits: `5dbef30`, `8861c85` era
- Note: goal-session autonomous mode — learner checks replaced by headless verification + live browser passes (recorded per slice). (slice 6: extraction victory + receipt)
- Added (from parallel session, verified by this agent): helipad extraction zone unlocks on camp rescue (far north, visible flag + banner); owner standing on it triggers victory — first non-death ending. Game-over rebuilt as thermal-receipt settlement (printout animation): nights survived, kills, wood/food gathered, camp rescue, HP, meme epitaphs, restart re-bound. New counters: kills/woodGathered/foodGathered tracked in state. Verified: node --check PASS + 8/8 structural wiring checks (unlock logic, victory radius <5.2, restart rebind, CloudSave backup hook). Commit: `slice 6: helipad extraction victory, thermal receipt game-over with stats & epitaphs, kill/gather counters` (6fede5e).
