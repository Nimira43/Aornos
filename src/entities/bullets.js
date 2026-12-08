import { raycastWalls } from '../physics/collide.js'

// kind: 'shot' (tap fire, ship or Orb) | 'beam' (charged shot)
// enemy: true for turret fire
export class Bullets {
  constructor(max = 200) {
    this.pool = Array.from({ length: max }, () => ({ alive: false }))
    this.next = 0
  }

  spawn(x, y, vx, vy, opts) {
    const b = this.pool[this.next]
    this.next = (this.next + 1) % this.pool.length
    b.alive = true
    b.x = x
    b.y = y
    b.vx = vx
    b.vy = vy
    b.kind = opts.kind
    b.r = opts.r
    b.damage = opts.damage
    b.pierce = !!opts.pierce
    b.life = b.maxLife = opts.life
    b.charge = opts.charge ?? 0
    b.enemy = !!opts.enemy
    b.hits = b.hits || []
    b.hits.length = 0 // targets a piercing beam has already damaged
    return b
  }

  clear() {
    for (const b of this.pool) b.alive = false
  }

  /** onWall(bullet, hit) is called when a bullet strikes rock. */
  update(dt, level, onWall) {
    for (const b of this.pool) {
      if (!b.alive) continue
      b.life -= dt
      if (b.life <= 0) {
        b.alive = false
        continue
      }
      const nx = b.x + b.vx * dt
      const ny = b.y + b.vy * dt
      const hit = raycastWalls(level.grid, b.x, b.y, nx, ny)
      if (hit) {
        b.x = hit.x
        b.y = hit.y
        b.alive = false
        onWall(b, hit)
        continue
      }
      b.x = nx
      b.y = ny
    }
  }
}
