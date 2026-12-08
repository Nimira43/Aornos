import { CONFIG } from '../config.js'

// States: 'attached' (on the tether), 'free' (launched), 'recalling' (homing back)
export class Orb {
  constructor() {
    this.reset(0, 0)
  }

  reset(x, y) {
    this.x = x
    this.y = y
    this.vx = 0
    this.vy = 0
    this.state = 'attached'
    this.justAttached = false
    this.spin = 0
    this.aim = -Math.PI / 2 // direction a launched Orb keeps firing
    this.fireTimer = 0
  }

  /** X key: launch if attached, otherwise call it home. */
  toggle(ship) {
    if (this.state === 'attached') {
      this.state = 'free'
      this.aim = ship.angle
      this.fireTimer = 0.15
      const cx = Math.cos(ship.angle)
      const cy = Math.sin(ship.angle)
      this.vx = ship.vx + cx * CONFIG.launchSpeed
      this.vy = ship.vy + cy * CONFIG.launchSpeed
      // small recoil on the ship
      ship.vx -= cx * CONFIG.launchSpeed * CONFIG.launchKick
      ship.vy -= cy * CONFIG.launchSpeed * CONFIG.launchKick
    } else {
      this.state = 'recalling'
    }
  }

  update(dt, level, gravity, ship) {
    this.justAttached = false
    this.spin += dt * (this.state === 'attached' ? 1.5 : 5)

    if (this.state === 'recalling' && ship.alive) {
      const dx = ship.x - this.x
      const dy = ship.y - this.y
      const d = Math.hypot(dx, dy) || 1
      this.vx += (dx / d) * CONFIG.recallAccel * dt
      this.vy += (dy / d) * CONFIG.recallAccel * dt
      const damp = 1 - 2.5 * dt // stops it orbiting the ship
      this.vx *= damp
      this.vy *= damp
      if (d < CONFIG.tetherLength * 0.9) {
        this.state = 'attached'
        this.justAttached = true
      }
    } else {
      this.vy += gravity * level.gravityMulAt(this.x, this.y) * dt
    }

    const k = 1 - CONFIG.orbDrag * dt
    this.vx *= k
    this.vy *= k

    const sp = Math.hypot(this.vx, this.vy)
    if (sp > 700) {
      this.vx *= 700 / sp
      this.vy *= 700 / sp
    }

    this.x += this.vx * dt
    this.y += this.vy * dt
  }
}
