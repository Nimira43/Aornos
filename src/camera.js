export class Camera {
  constructor() {
    this.x = 0
    this.y = 0
    this.shakeAmt = 0
    this.sx = 0
    this.sy = 0
  }

  snap(x, y) {
    this.x = x
    this.y = y
  }

  shake(amount) {
    this.shakeAmt = Math.max(this.shakeAmt, amount)
  }

  update(dt, ship) {
    if (ship.alive) {
      // Look ahead in the direction of travel so you can see where you're falling.
      const tx = ship.x + ship.vx * 0.35
      const ty = ship.y + ship.vy * 0.35
      const k = 1 - Math.exp(-4 * dt)
      this.x += (tx - this.x) * k
      this.y += (ty - this.y) * k
    }
    this.shakeAmt *= Math.exp(-6 * dt)
    this.sx = (Math.random() * 2 - 1) * this.shakeAmt
    this.sy = (Math.random() * 2 - 1) * this.shakeAmt
  }
}
