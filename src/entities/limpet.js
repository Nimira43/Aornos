import { CONFIG } from '../config.js'

// Thrust-style limpet gun: a small barnacle set into the rock. It never aims;
// it fires straight out from the wall in a fixed rhythm (a burst, then a pause),
// so you learn the pattern and time your way past. It sleeps until you're near,
// and its eye builds to a glow before each burst.
export class Limpet {
  constructor({ x, y, nx, ny, offset = 0, burst, gap }, id) {
    this.id = id
    this.x = x
    this.y = y
    this.nx = nx
    this.ny = ny
    this.base = Math.atan2(ny, nx)
    this.aim = this.base
    this.offset = offset // shifts this gun's rhythm against its neighbours
    this.burstOverride = burst
    this.gapOverride = gap
    this.r = 9
    this.score = 150
    this.reset()
  }

  reset() {
    this.hp = CONFIG.limpetHp
    this.dead = false
    this.flash = 0
    this.awake = false
    this.shotsLeft = 0
    this.burstT = 0
    this.timer = 0
  }

  get burst() {
    return this.burstOverride ?? CONFIG.limpetBurst
  }
  get gap() {
    return this.gapOverride ?? CONFIG.limpetGap
  }
  get shotSpeed() {
    return CONFIG.limpetShotSpeed
  }

  get cx() {
    return this.x + this.nx * 4
  }
  get cy() {
    return this.y + this.ny * 4
  }

  muzzle() {
    return { x: this.cx + this.nx * 11, y: this.cy + this.ny * 11 }
  }

  /** active: the game is live. armed: turret grace has passed. */
  update(dt, ship, level, active, armed) {
    this.flash = Math.max(0, this.flash - dt * 6)
    if (this.dead) return false

    const near =
      active &&
      ship.alive &&
      Math.hypot(ship.x - this.cx, ship.y - this.cy) < CONFIG.limpetRange

    if (!near) {
      // asleep: the rhythm restarts each time you approach,
      // always beginning with a warning glow
      this.awake = false
      this.shotsLeft = 0
      return false
    }
    if (!this.awake) {
      this.awake = true
      this.timer = 0.9 + this.offset
    }

    if (this.shotsLeft > 0) {
      this.burstT -= dt
      if (this.burstT <= 0) {
        this.shotsLeft--
        this.burstT = CONFIG.limpetSpacing
        return true
      }
      return false
    }

    // hold the rhythm still during the grace period, so neighbouring guns
    // keep their stagger instead of all opening up together
    if (!armed) return false
    this.timer -= dt
    if (this.timer <= 0) {
      this.shotsLeft = this.burst
      this.burstT = 0
      this.timer = this.gap
    }
    return false
  }

  /** 0..1 eye glow: builds through the last 0.7s of the pause, full while firing. */
  get readiness() {
    if (this.dead || !this.awake) return 0
    if (this.shotsLeft > 0) return 1
    return Math.max(0, 1 - this.timer / 0.7)
  }
}
