import { CONFIG } from '../config.js'
import { glowStroke } from './glow.js'

const SHIP_PATH = (() => {
  const p = new Path2D()
  p.moveTo(12, 0)
  p.lineTo(-8, 7)
  p.lineTo(-4, 0)
  p.lineTo(-8, -7)
  p.closePath()
  return p
})()

export function drawShip(ctx, ship, t) {
  if (!ship.alive) return
  if (ship.invuln > 0 && Math.floor(t * 20) % 2 === 0) return // hit blink
  ctx.save()
  ctx.translate(ship.x, ship.y)
  ctx.rotate(ship.angle)

  if (ship.thrusting) {
    const flame = new Path2D()
    const len = 12 + Math.random() * 7
    flame.moveTo(-5, 3.5)
    flame.lineTo(-5 - len, 0)
    flame.lineTo(-5, -3.5)
    glowStroke(ctx, flame, '#ff8a3a', 1.3)
  }

  ctx.fillStyle = 'rgba(10, 30, 36, 0.9)'
  ctx.fill(SHIP_PATH)
  glowStroke(ctx, SHIP_PATH, '#5fe8ff', 1.5)
  ctx.restore()

  // beam charge gathering at the nose
  if (ship.charge > 0) {
    const nx = ship.x + Math.cos(ship.angle) * 13
    const ny = ship.y + Math.sin(ship.angle) * 13
    const full = ship.charge >= 1
    const r = 3 + ship.charge * 8 + (full ? Math.sin(t * 40) * 1.5 : 0)
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, r)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
    g.addColorStop(0.4, `rgba(140, 240, 255, ${0.4 + ship.charge * 0.4})`)
    g.addColorStop(1, 'rgba(95, 232, 255, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(nx, ny, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    if (full) {
      const ring = new Path2D()
      ring.arc(nx, ny, r + 3, 0, Math.PI * 2)
      glowStroke(ctx, ring, '#ffffff', 0.8, 0.5 + Math.random() * 0.4)
    }
  }

  if (ship.shield) {
    const ring = new Path2D()
    ring.arc(ship.x, ship.y, 16 + Math.sin(t * 30) * 0.8, 0, Math.PI * 2)
    glowStroke(ctx, ring, '#9ff6ff', 1.2, 0.6 + Math.random() * 0.3)
  }
}

export function drawOrb(ctx, orb, t) {
  const r = CONFIG.orbRadius

  const core = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, r)
  const pulse = 0.6 + 0.4 * Math.sin(t * 4)
  core.addColorStop(0, `rgba(230, 255, 255, ${0.9 * pulse})`)
  core.addColorStop(0.5, 'rgba(95, 232, 255, 0.35)')
  core.addColorStop(1, 'rgba(95, 232, 255, 0)')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const ring = new Path2D()
  ring.arc(orb.x, orb.y, r, 0, Math.PI * 2)
  glowStroke(ctx, ring, '#5fe8ff', 1.3)

  // three rotating claws
  const claws = new Path2D()
  for (let i = 0; i < 3; i++) {
    const a = orb.spin + (i * Math.PI * 2) / 3
    claws.moveTo(
      orb.x + Math.cos(a - 0.35) * (r + 3),
      orb.y + Math.sin(a - 0.35) * (r + 3),
    )
    claws.arc(orb.x, orb.y, r + 3, a - 0.35, a + 0.35)
  }
  const colour = orb.state === 'recalling' ? '#ffffff' : '#bff6ff'
  glowStroke(ctx, claws, colour, 1.2, 0.8)
}

export function drawTether(ctx, tether) {
  const path = new Path2D()
  tether.pts.forEach((p, i) =>
    i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y),
  )
  glowStroke(ctx, path, '#6fc8ff', 0.9, 0.8)
}

export function drawBullets(ctx, bullets) {
  for (const b of bullets.pool) {
    if (!b.alive) continue
    const sp = Math.hypot(b.vx, b.vy) || 1
    const dx = b.vx / sp
    const dy = b.vy / sp

    if (b.enemy) {
      // turret fire: a hot red-pink spark, easy to read against the cyan
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.6)
      g.addColorStop(0, 'rgba(255, 235, 230, 1)')
      g.addColorStop(0.35, 'rgba(255, 90, 74, 0.85)')
      g.addColorStop(1, 'rgba(255, 48, 32, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r * 2.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      continue
    }

    if (b.kind === 'shot') {
      const trail = new Path2D()
      trail.moveTo(b.x - dx * 9, b.y - dy * 9)
      trail.lineTo(b.x, b.y)
      glowStroke(ctx, trail, '#9ff6ff', 1.3)
      continue
    }

    // charged beam: a white-hot core dragging a tapering cyan tail
    const len = 20 + b.charge * 50
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const tg = ctx.createLinearGradient(
      b.x,
      b.y,
      b.x - dx * len,
      b.y - dy * len,
    )
    tg.addColorStop(0, 'rgba(160, 245, 255, 0.7)')
    tg.addColorStop(1, 'rgba(95, 232, 255, 0)')
    ctx.strokeStyle = tg
    ctx.lineCap = 'round'
    ctx.lineWidth = b.r * 1.4
    ctx.beginPath()
    ctx.moveTo(b.x, b.y)
    ctx.lineTo(b.x - dx * len, b.y - dy * len)
    ctx.stroke()

    const r = b.r * (1.6 + Math.random() * 0.3)
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r)
    g.addColorStop(0, 'rgba(255, 255, 255, 1)')
    g.addColorStop(0.35, 'rgba(180, 248, 255, 0.8)')
    g.addColorStop(1, 'rgba(95, 232, 255, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

/** Emitter nodes in the launch bay, and the beams while the ship is held. */
export function drawMooring(ctx, game, t) {
  const bay = game.level.bay
  if (!bay) return
  const { ship, mooring } = game
  const holding = mooring.active && ship.alive

  for (const e of bay.emitters) {
    const node = new Path2D()
    node.arc(e.x, e.y, 3.5, 0, Math.PI * 2)
    glowStroke(ctx, node, '#5fe8ff', 1, holding ? 0.9 : 0.35)
  }
  if (!holding) return

  // steady pulse, then a nervous flicker just before release
  const left = mooring.hold - mooring.timer
  const flicker = left < 0.6
  if (flicker && Math.random() < 0.35) return
  const intensity = flicker
    ? 0.4 + Math.random() * 0.6
    : 0.65 + 0.25 * Math.sin(t * 18)

  const targets = [
    { x: ship.x - 6, y: ship.y + 2 },
    { x: ship.x + 6, y: ship.y + 2 },
    { x: ship.x, y: ship.y - 10 },
  ]
  const beams = new Path2D()
  bay.emitters.forEach((e, i) => {
    beams.moveTo(e.x, e.y)
    beams.lineTo(targets[i].x, targets[i].y)
  })
  glowStroke(ctx, beams, '#6fe0ff', 1.1, intensity)

  // energy ticks running down each beam
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = '#e6fbff'
  bay.emitters.forEach((e, i) => {
    for (let k = 0; k < 3; k++) {
      const f = (t * 1.8 + k / 3) % 1
      const x = e.x + (targets[i].x - e.x) * f
      const y = e.y + (targets[i].y - e.y) * f
      ctx.globalAlpha = intensity * 0.9
      ctx.fillRect(x - 1, y - 1, 2, 2)
    }
  })
  ctx.restore()
}

/** Biomechanical turrets: a steel dome with a red eye that brightens before it fires. */
export function drawTurrets(ctx, turrets, t) {
  for (const tu of turrets) {
    const cx = tu.cx
    const cy = tu.cy

    if (tu.dead) {
      // burnt-out stub
      const stub = new Path2D()
      stub.arc(cx, cy, 9, tu.base - Math.PI / 2, tu.base + Math.PI / 2)
      glowStroke(ctx, stub, '#8fa5ae', 1, 0.25)
      continue
    }

    // barrel
    const barrel = new Path2D()
    barrel.moveTo(cx + Math.cos(tu.aim) * 6, cy + Math.sin(tu.aim) * 6)
    barrel.lineTo(cx + Math.cos(tu.aim) * 15, cy + Math.sin(tu.aim) * 15)
    glowStroke(ctx, barrel, '#ff5a4a', 1.6, 0.9)

    // dome + ribs
    const dome = new Path2D()
    dome.arc(cx, cy, 12, tu.base - Math.PI / 2, tu.base + Math.PI / 2)
    dome.closePath()
    for (const k of [-0.9, 0, 0.9]) {
      const a = tu.base + k
      dome.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5)
      dome.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12)
    }
    ctx.fillStyle = 'rgba(20, 12, 12, 0.9)'
    ctx.fill(dome)
    glowStroke(
      ctx,
      dome,
      tu.flash > 0 ? '#ffffff' : '#8fa5ae',
      1.3,
      0.8 + tu.flash * 0.2,
    )

    // eye
    const ready = tu.readiness
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + tu.id)
    const r = 3.5 + ready * 3
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2)
    const a = 0.35 + pulse * 0.25 + ready * 0.6
    g.addColorStop(0, `rgba(255, 220, 210, ${Math.min(1, a)})`)
    g.addColorStop(0.4, `rgba(255, 60, 40, ${Math.min(1, a * 0.8)})`)
    g.addColorStop(1, 'rgba(255, 48, 32, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(cx, cy, r * 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

const CELL_PATH = (() => {
  const p = new Path2D()
  p.roundRect(-6, -8, 12, 16, 3)
  p.moveTo(-6, -2)
  p.lineTo(6, -2)
  p.moveTo(-6, 2)
  p.lineTo(6, 2)
  return p
})()

export function drawFuelCells(ctx, cells, t) {
  for (const f of cells) {
    if (f.taken) continue
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + f.homeX)
    ctx.save()
    ctx.translate(f.x, f.y)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 16)
    g.addColorStop(0, `rgba(109, 255, 138, ${0.18 + pulse * 0.15})`)
    g.addColorStop(1, 'rgba(109, 255, 138, 0)')
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.fillRect(-16, -16, 32, 32)
    ctx.globalCompositeOperation = 'source-over'
    glowStroke(ctx, CELL_PATH, '#6dff8a', 1.2, 0.75 + pulse * 0.25)
    ctx.restore()
  }
}

/** Twin tractor lines from the ship to any cell it's pulling in. */
export function drawTractor(ctx, ship, cells, t) {
  if (!ship.alive || !ship.shield) return
  for (const f of cells) {
    if (!f.beamed || f.taken) continue
    const dx = f.x - ship.x
    const dy = f.y - ship.y
    const d = Math.hypot(dx, dy) || 1
    const px = (-dy / d) * 7
    const py = (dx / d) * 7
    const beam = new Path2D()
    beam.moveTo(ship.x, ship.y)
    beam.lineTo(f.x + px, f.y + py)
    beam.moveTo(ship.x, ship.y)
    beam.lineTo(f.x - px, f.y - py)
    glowStroke(ctx, beam, '#6dff8a', 0.9, 0.5 + Math.random() * 0.3)

    // rings travelling up the beam
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = '#6dff8a'
    ctx.lineWidth = 1
    for (let k = 0; k < 3; k++) {
      const fr = 1 - ((t * 2.2 + k / 3) % 1)
      ctx.globalAlpha = 0.6 * fr
      ctx.beginPath()
      ctx.arc(ship.x + dx * fr, ship.y + dy * fr, 3 + 5 * fr, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }
}

/** Limpet guns: small spiked barnacles in the rock, with a red slit eye. */
export function drawLimpets(ctx, limpets, t) {
  for (const l of limpets) {
    const cx = l.cx
    const cy = l.cy
    const a0 = l.base

    if (l.dead) {
      const stub = new Path2D()
      stub.arc(cx, cy, 6, a0 - Math.PI / 2, a0 + Math.PI / 2)
      glowStroke(ctx, stub, '#8fa5ae', 0.9, 0.25)
      continue
    }

    // half-octagon shell with spines
    const shell = new Path2D()
    for (let i = 0; i <= 4; i++) {
      const a = a0 - Math.PI / 2 + (i * Math.PI) / 4
      const x = cx + Math.cos(a) * l.r
      const y = cy + Math.sin(a) * l.r
      if (i === 0) shell.moveTo(x, y)
      else shell.lineTo(x, y)
    }
    shell.closePath()
    ctx.fillStyle = 'rgba(20, 12, 12, 0.9)'
    ctx.fill(shell)
    for (const k of [-1.15, -0.55, 0.55, 1.15]) {
      const a = a0 + k
      shell.moveTo(cx + Math.cos(a) * l.r, cy + Math.sin(a) * l.r)
      shell.lineTo(cx + Math.cos(a) * (l.r + 4), cy + Math.sin(a) * (l.r + 4))
    }
    glowStroke(
      ctx,
      shell,
      l.flash > 0 ? '#ffffff' : '#8fa5ae',
      1.1,
      0.8 + l.flash * 0.2,
    )

    // nozzle: fixed, straight out of the wall
    const nozzle = new Path2D()
    nozzle.moveTo(cx + Math.cos(a0) * 5, cy + Math.sin(a0) * 5)
    nozzle.lineTo(cx + Math.cos(a0) * 11, cy + Math.sin(a0) * 11)
    glowStroke(ctx, nozzle, '#ff5a4a', 1.4, l.awake ? 0.9 : 0.4)

    // slit eye across the shell, glowing up before each burst
    const ready = l.readiness
    const px = -Math.sin(a0)
    const py = Math.cos(a0)
    const len = 3 + ready * 2
    const eye = new Path2D()
    eye.moveTo(cx - px * len, cy - py * len)
    eye.lineTo(cx + px * len, cy + py * len)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2 + l.id)
    const glow = l.awake ? 0.45 + pulse * 0.2 + ready * 0.6 : 0.2
    glowStroke(
      ctx,
      eye,
      ready > 0.6 ? '#ffd8d0' : '#ff5a4a',
      1.2 + ready,
      Math.min(1, glow),
    )
  }
}
