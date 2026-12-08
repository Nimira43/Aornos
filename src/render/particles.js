// Fixed-size pool: no allocation during play.
export class Particles {
  constructor(max = 800) {
    this.pool = Array.from({ length: max }, () => ({ alive: false }))
    this.next = 0
  }

  spawn(x, y, vx, vy, life, color, size = 2, gravity = 0, drag = 0) {
    const p = this.pool[this.next]
    this.next = (this.next + 1) % this.pool.length
    p.alive = true
    p.x = x
    p.y = y
    p.vx = vx
    p.vy = vy
    p.life = p.max = life
    p.color = color
    p.size = size
    p.g = gravity
    p.drag = drag
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.alive) continue
      p.life -= dt
      if (p.life <= 0) {
        p.alive = false
        continue
      }
      p.vy += p.g * dt
      const k = 1 - p.drag * dt
      p.vx *= k
      p.vy *= k
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
  }

  draw(ctx) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const p of this.pool) {
      if (!p.alive) continue
      ctx.globalAlpha = p.life / p.max
      ctx.fillStyle = p.color
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
    ctx.restore()
  }
}
