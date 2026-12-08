// Title screen. A bird crosses the sky above the lake... and drops.

function drawBird(ctx, w, h, t) {
  const period = 10
  const ph = t % period
  const flyT = 3.5
  const speed = (w * 0.55) / flyT
  const y0 = h * 0.18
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
  const ty = h * 0.42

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
    ctx.fillText('PRESS SPACE', w / 2, h * 0.72)
  }
  ctx.restore()

  drawBird(ctx, w, h, t)
}
