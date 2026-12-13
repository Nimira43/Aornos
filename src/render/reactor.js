import { glowStroke } from './glow.js'

/** The reactor heart: a beating red core in a breathing membrane, rooted by tendrils. */
export function drawReactor(ctx, re, t) {
  if (!re) return
  const { x, y, r } = re

  if (re.destroyed) {
    // a dying ember where the heart was
    const fade = Math.max(0, 1 - re.deadTime / 6)
    if (fade <= 0) return
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.5)
    g.addColorStop(0, `rgba(255, 90, 74, ${0.35 * fade})`)
    g.addColorStop(1, 'rgba(255, 48, 32, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.fillRect(x - r * 2.5, y - r * 2.5, r * 5, r * 5)
    ctx.restore()
    return
  }

  // lub-dub heartbeat
  const ph = (t * 1.1) % 1
  const beat =
    Math.exp(-((ph - 0.1) ** 2) / 0.004) +
    0.6 * Math.exp(-((ph - 0.28) ** 2) / 0.004)
  const R = r * (1 + 0.07 * beat)

  // tendrils rooting it into the cavern
  const roots = new Path2D()
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3
    const sway = Math.sin(t * 0.9 + i * 2.1) * 0.25
    const x0 = x + Math.cos(a) * R
    const y0 = y + Math.sin(a) * R
    const x2 = x + Math.cos(a + sway) * r * 2.8
    const y2 = y + Math.sin(a + sway) * r * 2.8
    const x1 = x + Math.cos(a - sway) * r * 1.9
    const y1 = y + Math.sin(a - sway) * r * 1.9
    roots.moveTo(x0, y0)
    roots.quadraticCurveTo(x1, y1, x2, y2)
  }
  glowStroke(ctx, roots, '#8fa5ae', 1, 0.45)

  // glowing core
  const core = ctx.createRadialGradient(x, y, 0, x, y, R * 1.9)
  core.addColorStop(0, `rgba(255, 240, 235, ${0.75 + beat * 0.25})`)
  core.addColorStop(0.3, `rgba(255, 90, 74, ${0.55 + beat * 0.35})`)
  core.addColorStop(1, 'rgba(255, 48, 32, 0)')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(x, y, R * 1.9, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // breathing membrane
  const skin = new Path2D()
  const n = 18
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = R * (1 + 0.07 * Math.sin(t * 2.3 + i * 1.7))
    const px = x + Math.cos(a) * rr
    const py = y + Math.sin(a) * rr
    if (i === 0) skin.moveTo(px, py)
    else skin.lineTo(px, py)
  }
  glowStroke(ctx, skin, re.flash > 0 ? '#ffffff' : '#ff5a4a', 1.5, 0.9)

  // inner valve ring
  const ring = new Path2D()
  ring.arc(x, y, R * 0.55, t * 0.6, t * 0.6 + Math.PI * 1.6)
  glowStroke(ctx, ring, '#8fa5ae', 1, 0.6)
}

/** The rising collapse: a jagged glowing front with ruin beneath it. */
export function drawCollapse(ctx, collapse, bounds, t) {
  if (!collapse.active) return
  const y0 = collapse.y
  const x0 = bounds.minX - 200
  const x1 = bounds.maxX + 200

  const front = new Path2D()
  for (let x = x0, i = 0; x <= x1; x += 30, i++) {
    const y =
      y0 + Math.sin(i * 1.7 + t * 3) * 6 + Math.sin(i * 0.6 - t * 1.3) * 10
    if (i === 0) front.moveTo(x, y)
    else front.lineTo(x, y)
  }

  // ruin below the front
  const below = new Path2D(front)
  below.lineTo(x1, y0 + 2000)
  below.lineTo(x0, y0 + 2000)
  below.closePath()
  const g = ctx.createLinearGradient(0, y0 - 10, 0, y0 + 360)
  g.addColorStop(0, 'rgba(255, 60, 40, 0.45)')
  g.addColorStop(0.25, 'rgba(90, 20, 14, 0.75)')
  g.addColorStop(1, 'rgba(10, 4, 4, 0.97)')
  ctx.fillStyle = g
  ctx.fill(below)

  glowStroke(ctx, front, '#ff5a4a', 2.4, 0.9)
  glowStroke(ctx, front, '#ffffff', 0.8, 0.5 + 0.3 * Math.sin(t * 20))
}

export function drawShockwaves(ctx, waves) {
  for (const s of waves.list) {
    const k = 1 - s.life / s.max
    const ring = new Path2D()
    ring.arc(s.x, s.y, s.maxR * (0.15 + 0.85 * k), 0, Math.PI * 2)
    glowStroke(ctx, ring, s.color, 2 + 4 * (1 - k), 1 - k)
  }
}
