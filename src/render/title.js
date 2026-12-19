import { DIFFICULTIES } from '../difficulty.js'
import { LEVELS } from '../level/levels/index.js'

// Title screen. A bird crosses the sky above the lake... and drops.

export function drawBird(ctx, w, h, t) {
  const period = 10
  const ph = t % period
  const flyT = 3.5
  const speed = (w * 0.55) / flyT
  const y0 = h * 0.09
  let x,
    y,
    rot = 0,
    flap

  if (ph < flyT) {
    x = -30 + speed * ph
    y = y0 + Math.sin(ph * 2) * 8
    flap = Math.sin(ph * 14) * 6
  } else {
    const ft = ph - flyT
    x = -30 + speed * flyT + speed * 0.4 * ft
    y = y0 + 0.5 * h * 0.9 * ft * ft
    rot = ft * 3
    flap = 5 // wings locked
  }
  if (y > h + 40) return

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.strokeStyle = '#e8e2d0'
  ctx.shadowColor = '#e8e2d0'
  ctx.shadowBlur = 8
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(-11, -flap)
  ctx.quadraticCurveTo(-5, -flap * 0.3 - 2, 0, 0)
  ctx.quadraticCurveTo(5, -flap * 0.3 - 2, 11, -flap)
  ctx.stroke()
  ctx.restore()
}

export function drawTitle(ctx, game, w, h) {
  const t = game.time
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const size = Math.min(w * 0.13, 128)
  const ty = h * 0.3

  ctx.font = `600 ${size}px "Cinzel", serif`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(size * 0.08)}px`
  ctx.shadowColor = '#5fe8ff'
  ctx.shadowBlur = 30 + Math.sin(t * 1.5) * 6
  ctx.fillStyle = '#bff6ff'
  ctx.fillText('AORNOS', w / 2, ty)
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(95, 232, 255, 0.7)'
  ctx.lineWidth = 1
  ctx.strokeText('AORNOS', w / 2, ty)

  ctx.font = `${Math.max(12, size * 0.15)}px "Share Tech Mono", monospace`
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px'
  ctx.fillStyle = '#9fb8c0'
  ctx.shadowColor = '#9fb8c0'
  ctx.shadowBlur = 6
  ctx.fillText('BENEATH THE LAKE, NOTHING FLIES', w / 2, ty + size * 0.72)

  if (Math.floor(t * 2) % 2 === 0) {
    ctx.font = `${Math.max(22, size * 0.3)}px "VT323", monospace`
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px'
    ctx.fillStyle = '#e6f7fa'
    ctx.shadowColor = '#e6f7fa'
    ctx.shadowBlur = 10
    ctx.fillText('PRESS SPACE', w / 2, h * 0.9)
  }
  ctx.restore()

  drawDifficulty(ctx, game, w, h, t)
  drawBird(ctx, w, h, t)
}

/** ←  NORMAL  →  with a preview of the shields bar it gives you. */
function drawDifficulty(ctx, game, w, h, t) {
  const d = DIFFICULTIES[game.difficulty]
  const y = h * 0.55
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px'

  ctx.font = '13px "Share Tech Mono", monospace'
  ctx.fillStyle = '#9fb8c0'
  ctx.shadowColor = '#9fb8c0'
  ctx.shadowBlur = 4
  ctx.fillText('DIFFICULTY', w / 2, y - 30)

  // selected level, with chevrons either side
  ctx.font = '600 26px "Cinzel", serif'
  ctx.fillStyle = '#bff6ff'
  ctx.shadowColor = '#5fe8ff'
  ctx.shadowBlur = 14
  ctx.fillText(d.name, w / 2, y)

  const nudge = Math.sin(t * 4) * 3
  const half = Math.max(110, ctx.measureText(d.name).width / 2 + 40)
  ctx.strokeStyle = '#7fe8ff'
  ctx.lineWidth = 2
  ctx.shadowBlur = 8
  ctx.beginPath()
  ctx.moveTo(w / 2 - half - nudge + 7, y - 9)
  ctx.lineTo(w / 2 - half - nudge, y)
  ctx.lineTo(w / 2 - half - nudge + 7, y + 9)
  ctx.moveTo(w / 2 + half + nudge - 7, y - 9)
  ctx.lineTo(w / 2 + half + nudge, y)
  ctx.lineTo(w / 2 + half + nudge - 7, y + 9)
  ctx.stroke()

  // shields bar preview
  const bw = 200
  const bx = w / 2 - bw / 2
  const by = y + 24
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(bx + 0.5, by + 0.5, bw, 9)
  ctx.fillStyle = '#7fe8ff'
  ctx.fillRect(bx + 2, by + 2, bw - 3, 6)
  ctx.fillStyle = '#030405'
  for (let i = 1; i < d.segments; i++) {
    ctx.fillRect(bx + 1 + ((bw - 1) * i) / d.segments, by + 2, 2, 6)
  }

  ctx.font = '12px "Share Tech Mono", monospace'
  ctx.fillStyle = '#9fb8c0'
  ctx.fillText(
    `${d.segments} SHIELD SEGMENTS  ·  ${d.segments + 1} HITS`,
    w / 2,
    by + 26,
  )

  const best = game.bestFor(game.difficulty)
  if (best > 0) {
    ctx.fillStyle = '#bff6ff'
    ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, w / 2, by + 46)
  }

  // starting cavern: ↑ ↓
  const cy = by + 78
  const lv = LEVELS[game.startLevel]
  ctx.fillStyle = '#9fb8c0'
  ctx.fillText('CAVERN', w / 2, cy)
  ctx.font = '600 17px "Cinzel", serif'
  ctx.fillStyle = '#bff6ff'
  ctx.shadowColor = '#5fe8ff'
  ctx.shadowBlur = 8
  ctx.fillText(lv.name, w / 2, cy + 22)
  const cw = ctx.measureText(lv.name).width / 2 + 22
  ctx.strokeStyle = '#7fe8ff'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  // little up/down chevrons either side of the name
  for (const sx of [w / 2 - cw, w / 2 + cw]) {
    ctx.moveTo(sx - 5, cy + 18)
    ctx.lineTo(sx, cy + 13)
    ctx.lineTo(sx + 5, cy + 18)
    ctx.moveTo(sx - 5, cy + 26)
    ctx.lineTo(sx, cy + 31)
    ctx.lineTo(sx + 5, cy + 26)
  }
  ctx.stroke()
  ctx.shadowBlur = 0
  if (game.startLevel > 0) {
    ctx.font = '12px "Share Tech Mono", monospace'
    ctx.fillStyle = '#9fb8c0'
    ctx.fillText('PRACTICE  ·  SCORES NOT SAVED', w / 2, cy + 44)
  }

  ctx.font = '12px "Share Tech Mono", monospace'
  ctx.globalAlpha = 0.45
  ctx.fillStyle = '#9fb8c0'
  ctx.fillText('← →  DIFFICULTY     ↑ ↓  CAVERN     M  SOUND', w / 2, h - 28)
  ctx.restore()
}
