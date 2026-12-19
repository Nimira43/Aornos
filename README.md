# Aornos

## by Nick Rabone

_Beneath the lake, nothing flies._

A Thrust / Gravitar-style cave flyer with R-Type elements. Vanilla JS, Canvas 2D, Vite.

## Run

```bash
npm install
npm run dev
```

## Controls

| Key           | Action                                                 |
| ------------- | ------------------------------------------------------ |
| ← / → (A / D) | Rotate                                                 |
| ↑ (W)         | Thrust                                                 |
| Shift         | Shield (burns fuel; bounce off walls instead of dying) |
| M             | Sound on / off                                         |
| R             | Reset to spawn                                         |
| P / Esc       | Pause                                                  |
| `             | Tuning panel                                           |

## Status: complete (milestones 1–9)

- [x] Ship physics: fixed 120 Hz timestep, gravity, drag, fuel
- [x] Vector cave levels from JSON, spatial-hash collision, death and respawn
- [x] Fumes: heavier gravity and fuel drain
- [x] Glow rendering, breathing walls, particles, screen shake, title screen
- [x] Launch bay with mooring beams (a nod to _1985: The Day After_)
- [x] 4: Tap fire, charge beam with recoil
- [x] Shields bar: turret hits drain it (4 hits), the next hit with it empty is fatal; brief invulnerability after each hit
- [x] Turret grace period after launch, plus lock-on time before a turret's first shot
- [x] Limpet guns: fixed-direction, rhythmic bursts with a warning glow, staggered pairs, asleep until you're near (5 in The Throat; turrets cut to 2)
- [x] 5: Wall turrets (track, telegraph, fire), beam swallows enemy shots, fuel cells and tractor beam, score
- [x] 6: Reactor heart (full-charge beam to overload), rising collapse front with countdown, bay pointer, dock in the bay to clear the cavern, score breakdown
- [x] Orb and tether removed after play-testing (didn't earn its place)
- [x] Difficulty on the title screen (← →, remembered): Very Easy 16 / Easy 8 / Normal 4 / Hard 2 shield segments
- [x] 7: The Lamassu guardian: wards the reactor, rotating armour ring with gaps (tap shots blocked, beams pierce), telegraphed fans then spirals below half health, wake/ward banners, health bar
- [x] 8: Synthesised sound (Web Audio, no files): thrust, deflector, charge, tractor, shots, hits, explosions, the reactor's heartbeat, the Lamassu's growl, countdown beeps, collapse rumble, cave drone, docking chime; M to mute (remembered). Polish: screen flashes, fade-in on each life, vignette, best score per difficulty
- [x] 9: Three caverns in sequence (I The Throat, II The Weeping Halls, III The Heart of Avernus), a stronger Lamassu in each, +1 ship per cavern cleared (max 5), and an ending

## Debugging

Under `npm run dev`, the game is available in the console as `window.__aornos`
(for example `__aornos.ship.fuel = 1000`). It is not exposed in production builds.

## Caverns

On the title screen, **← →** picks the difficulty and **↑ ↓** picks the starting
cavern. Starting anywhere past cavern I is **practice**: it's marked in the HUD and
its score isn't saved as a best.

|     | Cavern               | Gravity | Escape | Guardian                                           |
| --- | -------------------- | ------- | ------ | -------------------------------------------------- |
| I   | The Throat           | 55      | 45s    | The Lamassu (40 hp)                                |
| II  | The Weeping Halls    | 62      | 70s    | The Elder Lamassu (55 hp, attacks 15% faster)      |
| III | The Heart of Avernus | 70      | 80s    | The Lamassu of Avernus (70 hp, attacks 30% faster) |

Caverns II and III are generated from compact descriptions in
`tools/build-levels.mjs` (a winding centre path with widths, plus rocks, guns,
fuel, fumes, reactor and guardian). Run `node tools/build-levels.mjs` after
editing them: it checks that the outline doesn't cross itself, that everything
has room, that there's a flyable route from the bay to the reactor, and that the
escape is survivable for a careful pilot, then writes the JSON. Add
`--preview` to also write an SVG map of each cavern to `/tmp`.

## Tuning

Press **`** for live sliders. When it feels right, hit **Copy values** and paste
the numbers into `src/config.js`.

## Structure

```
src/
  main.js        boot, font loading
  loop.js        fixed-timestep loop
  game.js        states, world step, collisions, death
  config.js      every feel number
  tune.js        live tuning panel
  camera.js      follow, lookahead, shake
  difficulty.js  difficulty levels (shield segments), saved choice
  scores.js      best score per difficulty
  audio/
    sfx.js       all sound, synthesised with Web Audio
  input.js
  physics/
    collide.js   segment grid, circle-vs-wall, point-in-polygon
  entities/
    ship.js  bullets.js  turret.js  limpet.js  fuelCell.js  reactor.js  guardian.js
  level/
    loader.js
    levels/index.js            the order of the descent
    levels/01-the-throat.json
    levels/02-the-weeping-halls.json
    levels/03-the-heart-of-avernus.json
tools/
  build-levels.mjs  generates and checks caverns II and III
  render/
    renderer.js  walls.js  actors.js  reactor.js  guardian.js  particles.js  glow.js  hud.js  title.js
```

## Level format

```json
{
  "name": "I · The Throat",
  "gravity": 55,
  "bay": { "x": 800, "y": 140, "width": 90, "depth": 200, "wall": 22, "top": 0, "holdTime": 1.8 },
  "walls": [ [[x,y], ...], [[x,y], ...] ],
  "fumes": [ { "poly": [[x,y], ...], "gravityMul": 1.8, "drain": 20 } ]
}
```

`turrets` are `{ x, y, nx, ny }`, where `(nx, ny)` is the wall normal pointing into
the cavern. `limpets` are `{ x, y, nx, ny, offset?, burst?, gap? }`: they fire straight along
the normal; `offset` (seconds) staggers neighbouring guns, and `burst`/`gap`
override the defaults in `config.js`. `fuel` cells are `{ x, y }`. `reactor` is `{ x, y, r }`. `guardian` is `{ x, y }`; while it lives, the reactor is warded.

The first wall polygon is the cavern outline (you fly inside it). Any further
polygons are rocks inside the cavern. `bay` builds the launch bay's two pillars
from `top` downwards and holds the ship at `(x, y)` for `holdTime` seconds.
