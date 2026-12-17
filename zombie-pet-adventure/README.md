# 主人与宠物：末日冒险 (Owner & Pet: Apocalypse Adventure)

A hybrid-casual 3D survival prototype built with Three.js: you and your pet dog defend your home base from nightly zombie sieges, gather resources by day, and rescue a survivor camp to expand your territory.

## Play

```bash
cd zombie-pet-adventure
python -m http.server 8130
# open http://localhost:8130/game/index.html
```

## Play online

- GitHub Pages: https://freshcanibowl.github.io/care-compass/zombie-pet-adventure/game/index.html
- Vercel mirror: https://zombie-pet-adventure.vercel.app/game/

## Controls

- **WASD** — move the owner
- **Click a tree / crate** — send the dog to fetch wood (🪵+3) or food (🍖+3)
- **Click a wall slot / wall** — build or repair for 3 wood (HP 100, darkens as it's chewed)
- **Space or click a zombie** — swing the bat (the dog auto-attacks anything near you)
- **Click the camp flag (10 food)** — rescue the survivor camp → unlocks the north expansion zone (extra trees/crates) + a healing campfire

## Loop

Day (60s): gather & build → Night (40s): zombies swarm from the map edge and chew walls; anything that breaks through hunts the owner. Survive as many nights as you can.

## Backups

- **Vercel**: https://zombie-pet-adventure.vercel.app/game/ (same build, static hosting backup)
- **Supabase**: cloud saves in table `game_saves` (project `yebtylydasvutwakplpb`, RLS-protected anon policies). The game auto-backs-up wood/food/night/HP/camp status at each survived night and camp rescue (`game/cloudsave.js`, config in `game/config.js`).

## Dev / testing

`game/index.html?autotest=1` runs a scripted headless-friendly verification of the whole loop (fetch → build → siege → combat) and prints JSON results to `#autotest-out` and `window.__game.testResults`.

## Design docs

See `devpost/` for scope, PRD, spec, and the build checklist.
