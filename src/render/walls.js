import { glowStroke } from './glow.js'

/**
 * Biomechanical cave walls: vertices breathe slightly every frame (render only,
 * collision uses the static shape). Rock is filled with an even-odd trick: a huge
 * rectangle plus the cavern outline leaves the cavern hollow and rocks solid.
 */
export function drawCave(ctx, level, t) {
  const path = new Path2D()
  level.walls.forEach((poly, j) => {
    poly.forEach((p, i) => {
      const x = p.x + Math.sin(t * 1.1 + i * 0.9 + j * 3.1) * 1.6
      const y = p.y + Math.cos(t * 0.8 + i * 1.3 + j) * 1.6
      if (i === 0) path.moveTo(x, y)
      else path.lineTo(x, y)
    })
    path.closePath()
  })

  const b = level.bounds
  const fill = new Path2D()
  fill.rect(
    b.minX - 4000,
    b.minY - 4000,
    b.maxX - b.minX + 8000,
    b.maxY - b.minY + 8000,
  )
  fill.addPath(path)
  ctx.fillStyle = '#0b0c0e'
  ctx.fill(fill, 'evenodd')

  glowStroke(ctx, path, '#8fa5ae', 1.6, 0.9)
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.7)
  glowStroke(ctx, path, '#ff3020', 3, 0.22 * pulse)
}

export function drawFumes(ctx, level, t) {
  for (const f of level.fumes) {
    const path = new Path2D()
    f.poly.forEach((p, i) =>
      i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y),
    )
    path.closePath()

    const b = f.bbox
    const bw = b.maxX - b.minX
    const bh = b.maxY - b.minY

    ctx.save()
    ctx.clip(path)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(120, 170, 30, 0.06)'
    ctx.fillRect(b.minX, b.minY, bw, bh)
    for (let i = 0; i < 14; i++) {
      const cx = b.minX + ((i * 137.5 + t * 14 * ((i % 3) + 1)) % bw)
      const cy = b.minY + bh * (0.5 + 0.45 * Math.sin(t * 0.4 + i * 1.7))
      const r = 70 + 30 * Math.sin(i * 2.3 + t * 0.6)
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      g.addColorStop(0, 'rgba(180, 230, 60, 0.14)')
      g.addColorStop(1, 'rgba(180, 230, 60, 0)')
      ctx.fillStyle = g
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
    ctx.restore()
  }
}
