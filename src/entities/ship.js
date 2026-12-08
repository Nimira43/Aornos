import { CONFIG } from '../config.js'

export class Ship {
  constructor() {
    this.reset(0, 0)
  }

  reset(x, y) {
    this.x = x
    this.y = y
    this.vx = 0
    this.vy = 0
    this.angle = -Math.PI / 2 // nose up
    this.fuel = CONFIG.fuelMax
    this.thrusting = false
    this.shield = false
    this.alive = true
    this.pinned = false // held by the mooring beams
    this.shields = CONFIG.shieldMax
    this.invuln = 0 // brief grace after taking a hit
    this.charge = 0 // 0..1 beam charge, for rendering
  }

  update(dt, inp, level, gravity) {
    this.invuln = Math.max(0, this.invuln - dt)
    if (inp.left) this.angle -= CONFIG.rotSpeed * dt
    if (inp.right) this.angle += CONFIG.rotSpeed * dt

    const fume = level.fumeAt(this.x, this.y)
    this.vy += gravity * (fume ? fume.gravityMul : 1) * dt

    this.thrusting = inp.thrust && this.fuel > 0
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * CONFIG.thrust * dt
      this.vy += Math.sin(this.angle) * CONFIG.thrust * dt
      this.fuel -= CONFIG.fuelBurnThrust * dt
    }

    this.shield = inp.shield && this.fuel > 0
    if (this.shield) this.fuel -= CONFIG.fuelBurnShield * dt
    if (fume) this.fuel -= fume.drain * dt // the fumes corrode your reserves
    this.fuel = Math.max(0, this.fuel)

    const k = 1 - CONFIG.drag * dt
    this.vx *= k
    this.vy *= k

    const sp = Math.hypot(this.vx, this.vy)
    if (sp > CONFIG.maxSpeed) {
      this.vx *= CONFIG.maxSpeed / sp
      this.vy *= CONFIG.maxSpeed / sp
    }

    this.x += this.vx * dt
    this.y += this.vy * dt
  }
}
