import { CONFIG } from '../config.js'

// A fuel canister resting in the cavern. Hold Shift near it and the tractor
// beam draws it in, as in Thrust.
export class FuelCell {
  constructor({ x, y }) {
    this.homeX = x
    this.homeY = y
    this.reset()
  }

  reset() {
    this.x = this.homeX
    this.y = this.homeY
    this.taken = false
    this.beamed = false
  }

  /** Returns true on the step it's collected. */
  update(dt, ship) {
    this.beamed = false
    if (this.taken) return false

    if (ship.alive && ship.shield) {
      const dx = ship.x - this.x
      const dy = ship.y - this.y
      const d = Math.hypot(dx, dy)
      if (d < CONFIG.tractorRange) {
        this.beamed = true
        // pull harder the closer it gets
        const pull = CONFIG.tractorPull * (1.4 - d / CONFIG.tractorRange)
        this.x += (dx / d) * pull * dt
        this.y += (dy / d) * pull * dt
        if (d < 14) {
          this.taken = true
          return true
        }
      }
    }

    // drift back to rest when the beam lets go
    if (!this.beamed) {
      this.x += (this.homeX - this.x) * Math.min(1, dt * 2)
      this.y += (this.homeY - this.y) * Math.min(1, dt * 2)
    }
    return false
  }
}
