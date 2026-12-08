# Aornos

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
| X             | Launch / recall the Orb                                |
| R             | Reset to spawn                                         |
| P / Esc       | Pause                                                  |
| `             | Tuning panel                                           |

## Status: milestones 1–4

- [x] Ship physics: fixed 120 Hz timestep, gravity, drag, fuel
- [x] Vector cave levels from JSON, spatial-hash collision, death and respawn
- [x] Orb on a rope tether, with mass-weighted coupling so its swing drags the ship
- [x] Orb launch and recall
- [x] Fumes: heavier gravity and fuel drain
- [x] Glow rendering, breathing walls, particles, screen shake, title screen
- [x] Launch bay with mooring beams (a nod to _1985: The Day After_)
- [x] 4: Tap fire, charge beam with recoil, Orb gun (fires with you, or on its own when launched)
- [ ] 5: Turrets, fuel cells, tractor beam
- [ ] 6: Reactor, countdown, forced-scroll escape
- [ ] 7: Guardian boss
- [ ] 8: Sound and polish
- [ ] 9: Caverns II–VI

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
  input.js
  physics/
    collide.js   segment grid, circle-vs-wall, point-in-polygon
    tether.js    rope constraint (gameplay) + Verlet chain (visual)
  entities/
    ship.js  orb.js  bullets.js
  level/
    loader.js
    levels/01-the-throat.json
  render/
    renderer.js  walls.js  actors.js  particles.js  glow.js  hud.js  title.js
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

The first wall polygon is the cavern outline (you fly inside it). Any further
polygons are rocks inside the cavern. `bay` builds the launch bay's two pillars
from `top` downwards and holds the ship at `(x, y)` for `holdTime` seconds.
