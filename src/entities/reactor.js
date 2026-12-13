// The reactor heart at the bottom of each cavern. Only a full-charge beam can
// overload it. Once it blows, the cavern collapses from below: a front of
// destruction rises towards the launch bay, and you have to outrun it and dock.
export class Reactor {
  constructor({ x, y, r = 24 }) {
    this.x = x
    this.y = y
    this.r = r
    this.reset()
  }

  reset() {
    this.destroyed = false
    this.flash = 0 // white flash when struck
    this.hint = 0 // seconds to show "FULL CHARGE REQUIRED"
    this.deadTime = 0
  }

  update(dt) {
    this.flash = Math.max(0, this.flash - dt * 4)
    this.hint = Math.max(0, this.hint - dt)
    if (this.destroyed) this.deadTime += dt
  }
}

export class Collapse {
  constructor() {
    this.reset()
  }

  reset() {
    this.active = false
    this.time = 0 // seconds left on the countdown
    this.total = 0
    this.y = 0 // world y of the destruction front
    this.speed = 0
  }

  /** Start the front at startY and have it reach endY after `seconds`. */
  start(startY, endY, seconds) {
    this.active = true
    this.time = this.total = seconds
    this.y = startY
    this.speed = (startY - endY) / seconds
  }

  update(dt) {
    if (!this.active) return
    this.time = Math.max(0, this.time - dt)
    this.y -= this.speed * dt
  }
}

export class Shockwaves {
  constructor() {
    this.list = []
  }
  add(x, y, maxR, life, color) {
    this.list.push({ x, y, maxR, life, max: life, color })
  }
  update(dt) {
    for (const s of this.list) s.life -= dt
    this.list = this.list.filter((s) => s.life > 0)
  }
}
