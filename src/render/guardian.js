import { glowStroke } from './glow.js'
import { GUARDIAN_SLOTS, GUARDIAN_GAPS } from '../entities/guardian.js'

/**
 * The Lamassu: swept wings, a rotating ring of armour plates with two gaps,
 * a ribbed shell and a single red eye that tracks you and flares before it fires.
 */
export function drawGuardian(ctx, gd, t) {
  if (!gd) return
  if (gd.dead) {
    const fade = Math.max(0, 1 - gd.deadTime / 5)
    if (fade <= 0) return
    const g = ctx.createRadialGradient(gd.x, gd.y, 0, gd.x, gd.y, 60)
    g.addColorStop(0, `rgba(255, 90, 74, ${0.3 * fade})`)
    g.addColorStop(1, 'rgba(255, 48, 32, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.fillRect(gd.x - 60, gd.y - 60, 120, 120)
    ctx.restore()
    return
  }

  const { x, y } = gd
  const steel = gd.flash > 0 ? '#ffffff' : '#8fa5ae'
  const live = gd.awake ? 1 : 0.55

  // --- wings: swept, feathered, slowly beating
  const beat = gd.awake ? Math.sin(t * 1.6) * 0.12 : Math.sin(t * 0.5) * 0.04
  const wings = new Path2D()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const lift = -0.35 - i * 0.14 + beat
      const len = 46 + i * 9
      const bx = x + side * (gd.ringR + 4)
      const by = y - 6 + i * 3
      const ex = bx + side * Math.cos(lift) * len
      const ey = by + Math.sin(lift) * len
      wings.moveTo(bx, by)
      wings.quadraticCurveTo(
        bx + side * len * 0.55,
        by + Math.sin(lift) * len * 0.2 - 8,
        ex,
        ey,
      )
    }
  }
  glowStroke(ctx, wings, steel, 1, 0.5 * live + 0.15)

  // --- armour ring: plates with two gaps
  const slotW = (Math.PI * 2) / GUARDIAN_SLOTS
  const plates = new Path2D()
  for (let s = 0; s < GUARDIAN_SLOTS; s++) {
    if (GUARDIAN_GAPS.has(s)) continue
    const a0 = gd.ringA + s * slotW + slotW * 0.08
    const a1 = gd.ringA + (s + 1) * slotW - slotW * 0.08
    plates.arc(x, y, gd.ringR + 5, a0, a1)
    plates.arc(x, y, gd.ringR - 5, a1, a0, true)
    plates.closePath()
  }
  ctx.fillStyle = 'rgba(20, 14, 14, 0.92)'
  ctx.fill(plates)
  glowStroke(ctx, plates, steel, 1.2, 0.85 * live + 0.1)

  // --- inner shell
  const shell = new Path2D()
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    const px = x + Math.cos(a) * 22
    const py = y + Math.sin(a) * 22
    if (i === 0) shell.moveTo(px, py)
    else shell.lineTo(px, py)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    shell.moveTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15)
    shell.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22)
  }
  ctx.fillStyle = 'rgba(14, 10, 10, 0.95)'
  ctx.fill(shell)
  glowStroke(ctx, shell, steel, 1, 0.7 * live + 0.1)

  // --- the eye
  const open = gd.awake ? Math.min(1, gd.wakeT / 1.2) : 0.12
  const tele = gd.tele
  const lx = Math.cos(gd.look)
  const ly = Math.sin(gd.look)

  // telegraph: a glow swelling round the core before each attack
  if (tele > 0) {
    const r = 18 + tele * 26
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(255, 220, 210, ${0.5 * tele})`)
    g.addColorStop(0.5, `rgba(255, 60, 40, ${0.35 * tele})`)
    g.addColorStop(1, 'rgba(255, 48, 32, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // almond lid
  const lid = new Path2D()
  const ew = 13
  const eh = 7 * open
  lid.moveTo(x - ew, y)
  lid.quadraticCurveTo(x, y - eh * 2, x + ew, y)
  lid.quadraticCurveTo(x, y + eh * 2, x - ew, y)
  glowStroke(ctx, lid, '#ff5a4a', 1.1, 0.6 + open * 0.4)

  // iris, drifting toward you
  if (open > 0.2) {
    const ix = x + lx * 4 * open
    const iy = y + ly * 2.5 * open
    const ir = 4 + tele * 2
    const g = ctx.createRadialGradient(ix, iy, 0, ix, iy, ir * 2.2)
    g.addColorStop(
      0,
      tele > 0.6 ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 230, 220, 0.95)',
    )
    g.addColorStop(0.4, 'rgba(255, 70, 50, 0.9)')
    g.addColorStop(1, 'rgba(255, 48, 32, 0)')
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(ix, iy, ir * 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

/** The ward: a slow, shimmering ring of runes around the heart while the guardian lives. */
export function drawWard(ctx, re, t) {
  const r = re.r * 2
  const ward = new Path2D()
  const n = 12
  for (let i = 0; i < n; i++) {
    const a0 = t * 0.4 + (i / n) * Math.PI * 2
    const a1 = a0 + (Math.PI * 2) / n - 0.12
    ward.moveTo(re.x + Math.cos(a0) * r, re.y + Math.sin(a0) * r)
    ward.arc(re.x, re.y, r, a0, a1)
    // little rune ticks
    const am = (a0 + a1) / 2
    ward.moveTo(re.x + Math.cos(am) * (r - 4), re.y + Math.sin(am) * (r - 4))
    ward.lineTo(re.x + Math.cos(am) * (r + 4), re.y + Math.sin(am) * (r + 4))
  }
  const shimmer = 0.45 + 0.25 * Math.sin(t * 3) + (re.flash > 0 ? 0.4 : 0)
  glowStroke(ctx, ward, '#bff6ff', 1, Math.min(1, shimmer))
}
