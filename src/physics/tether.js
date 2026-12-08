import { CONFIG } from '../config.js'

/**
 * The gameplay link between ship and Orb: a rope that only pulls when taut.
 * Corrections are shared by inverse mass, so a heavy swinging Orb drags the
 * ship around. This is what gives the Thrust pod its weight.
 */
export function ropeConstraint(ship, orb, length) {
  const dx = orb.x - ship.x
  const dy = orb.y - ship.y
  const d = Math.hypot(dx, dy)
  if (d <= length || d === 0) return

  const nx = dx / d
  const ny = dy / d
  const wS = ship.pinned ? 0 : 1 / CONFIG.shipMass // held by the mooring beams
  const wO = 1 / CONFIG.orbMass
  const w = wS + wO
  const excess = d - length

  // Position correction
  ship.x += nx * excess * (wS / w)
  ship.y += ny * excess * (wS / w)
  orb.x -= nx * excess * (wO / w)
  orb.y -= ny * excess * (wO / w)

  // Remove the separating velocity along the rope (inelastic tug)
  const vrel = (orb.vx - ship.vx) * nx + (orb.vy - ship.vy) * ny
  if (vrel > 0) {
    ship.vx += nx * vrel * (wS / w)
    ship.vy += ny * vrel * (wS / w)
    orb.vx -= nx * vrel * (wO / w)
    orb.vy -= ny * vrel * (wO / w)
  }
}

/**
 * The visible rope: a Verlet chain pinned at both ends. Purely cosmetic.
 * It sags when slack and snaps straight when the Orb pulls taut.
 */
export class Tether {
  constructor(n = 12) {
    this.n = n
    this.pts = Array.from({ length: n }, () => ({ x: 0, y: 0, px: 0, py: 0 }))
  }

  reset(ax, ay, bx, by) {
    for (let i = 0; i < this.n; i++) {
      const t = i / (this.n - 1)
      const p = this.pts[i]
      p.x = p.px = ax + (bx - ax) * t
      p.y = p.py = ay + (by - ay) * t
    }
  }

  update(dt, ax, ay, bx, by, length, gravity) {
    const p = this.pts
    const n = this.n

    for (let i = 1; i < n - 1; i++) {
      const q = p[i]
      const vx = (q.x - q.px) * 0.985
      const vy = (q.y - q.py) * 0.985
      q.px = q.x
      q.py = q.y
      q.x += vx
      q.y += vy + gravity * dt * dt
    }

    p[0].x = ax
    p[0].y = ay
    p[n - 1].x = bx
    p[n - 1].y = by

    const seg = length / (n - 1)
    for (let k = 0; k < 10; k++) {
      for (let i = 0; i < n - 1; i++) {
        const a = p[i]
        const b = p[i + 1]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 1e-6
        const diff = (d - seg) / d
        const wa = i === 0 ? 0 : 1
        const wb = i + 1 === n - 1 ? 0 : 1
        const w = wa + wb
        if (!w) continue
        a.x += dx * diff * (wa / w)
        a.y += dy * diff * (wa / w)
        b.x -= dx * diff * (wb / w)
        b.y -= dy * diff * (wb / w)
      }
    }
  }
}
