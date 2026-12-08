// Cheap vector glow: stroke the same path several times, wide-and-faint to
// thin-and-bright, with additive blending. Much faster than shadowBlur.
const PASSES = [
  [6, 0.05],
  [3.2, 0.1],
  [1.8, 0.3],
  [1, 0.9],
]

export function glowStroke(ctx, path, color, width = 1.5, intensity = 1) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = color
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const [mul, alpha] of PASSES) {
    ctx.globalAlpha = alpha * intensity
    ctx.lineWidth = width * mul
    ctx.stroke(path)
  }
  ctx.restore()
}
