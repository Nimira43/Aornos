import { CONFIG } from '../config.js'
import { raycastWalls } from '../physics/collide.js'

// Biomechanical wall turret. Sits on a wall at (x, y), facing along its
// normal (nx, ny); tracks the ship within its arc and fires when it has a
// clear line of sight. Its eye brightens just before it shoots.
export class Turret {
  constructor({ x, y, nx, ny }, id) {
    this.id = id
    this.x = x
    this.y = y
    this.nx = nx
    this.ny = ny
    this.base = Math.atan2(ny, nx)
    this.r = 12 // hit radius
    this.score = 250
    this.reset()
  }

  reset() {
    this.aim = this.base
    this.hp = CONFIG.turretHp
    this.dead = false
    this.cool = Math.random() * CONFIG.turretInterval
    this.flash = 0 // white flash when hit
    this.hasTarget = false
    this.lock = 0 // how long it has had you in its sights
  }

  get shotSpeed() {
    return CONFIG.enemyShotSpeed
  }

  /** Centre of the hit circle, a little out from the wall. */
  get cx() {
    return this.x + this.nx * 6
  }
  get cy() {
    return this.y + this.ny * 6
  }

  muzzle() {
    return {
      x: this.cx + Math.cos(this.aim) * 14,
      y: this.cy + Math.sin(this.aim) * 14,
    }
  }

  /** Returns true when it wants to fire this step. */
  /** active: may track the ship. armed: may also fire. */
  update(dt, ship, level, active, armed) {
    this.flash = Math.max(0, this.flash - dt * 6)
    if (this.dead) return false

    this.hasTarget = false
    if (active && ship.alive) {
      const dx = ship.x - this.cx
      const dy = ship.y - this.cy
      const dist = Math.hypot(dx, dy)
      if (dist < CONFIG.turretRange) {
        const want = Math.atan2(dy, dx)
        // only within ~85° either side of the way it faces
        if (Math.abs(wrap(want - this.base)) < 1.48) {
          const m = this.muzzle()
          if (!raycastWalls(level.grid, m.x, m.y, ship.x, ship.y)) {
            this.hasTarget = true
            const diff = wrap(want - this.aim)
            const step = CONFIG.turretTurn * dt
            this.aim += Math.max(-step, Math.min(step, diff))
          }
        }
      }
    }

    // lock-on: build up while it can see you, fade when it can't
    if (this.hasTarget)
      this.lock = Math.min(CONFIG.turretLockTime, this.lock + dt)
    else this.lock = Math.max(0, this.lock - dt * 2)

    this.cool = Math.max(0, this.cool - dt)
    const locked = this.lock >= CONFIG.turretLockTime
    if (armed && locked && this.cool <= 0 && this.hasTarget) {
      const dx = ship.x - this.cx
      const dy = ship.y - this.cy
      if (Math.abs(wrap(Math.atan2(dy, dx) - this.aim)) < 0.2) {
        this.cool = CONFIG.turretInterval * (0.8 + Math.random() * 0.4)
        return true
      }
    }
    return false
  }

  /** 0..1, how close it is to firing; drives the eye glow. */
  get readiness() {
    if (this.dead || !this.hasTarget) return 0
    // glows faintly while locking on, then brightens just before each shot
    if (this.lock < CONFIG.turretLockTime || CONFIG.turretLockTime === 0) {
      return (this.lock / (CONFIG.turretLockTime || 1)) * 0.35
    }
    return 0.35 + 0.65 * Math.max(0, 1 - this.cool / 0.4)
  }
}

function wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}
