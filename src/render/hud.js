import { CONFIG } from '../config.js'

const MONO = '"Share Tech Mono", monospace'
const WARN = '"VT323", monospace'
const TITLE = '"Cinzel", serif'

function glowText(ctx, text, x, y, color, blur = 8) {
  ctx.shadowColor = color
  ctx.shadowBlur = blur
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
  ctx.shadowBlur = 0
}

export function drawHud(ctx, game, w, h) {
  const { ship, orb, level } = game
  const t = game.time
  ctx.save()
  ctx.textBaseline = 'top'

  // Fuel
  ctx.font = `14px ${MONO}`
  ctx.textAlign = 'left'
  glowText(ctx, 'FUEL', 20, 18, '#7fe8ff')
  const frac = ship.fuel / CONFIG.fuelMax
  const low = frac < 0.2
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.6)'
  ctx.strokeRect(70.5, 20.5, 180, 10)
  ctx.fillStyle =
    low && Math.floor(t * 4) % 2 ? '#ff4a3a' : low ? '#a02a20' : '#7fe8ff'
  ctx.fillRect(72, 22, 177 * frac, 7)
  glowText(
    ctx,
    String(Math.ceil(ship.fuel)).padStart(4, '0'),
    262,
    18,
    '#7fe8ff',
  )

  // Lives
  glowText(ctx, 'SHIPS', 20, 40, '#7fe8ff')
  ctx.strokeStyle = '#5fe8ff'
  ctx.lineWidth = 1.2
  for (let i = 0; i < Math.max(0, game.lives); i++) {
    const x = 82 + i * 18
    const y = 47
    ctx.beginPath()
    ctx.moveTo(x, y - 6)
    ctx.lineTo(x + 5, y + 6)
    ctx.lineTo(x, y + 3)
    ctx.lineTo(x - 5, y + 6)
    ctx.closePath()
    ctx.stroke()
  }

  // Beam charge
  glowText(ctx, 'BEAM', 20, 62, '#7fe8ff')
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(70.5, 64.5, 180, 10)
  if (ship.charge > 0) {
    const full = ship.charge >= 1
    ctx.fillStyle = full && Math.floor(t * 12) % 2 ? '#ffffff' : '#7fe8ff'
    ctx.fillRect(72, 66, 177 * ship.charge, 7)
  }

  // Orb + gravity
  ctx.textAlign = 'right'
  const orbLabel = {
    attached: 'TETHERED',
    free: 'FREE',
    recalling: 'RECALLING',
  }[orb.state]
  glowText(
    ctx,
    `ORB  ${orbLabel}`,
    w - 20,
    18,
    orb.state === 'recalling' ? '#ffffff' : '#7fe8ff',
  )
  const g = game.gravity * level.gravityMulAt(ship.x, ship.y)
  glowText(ctx, `G  ${g.toFixed(0)}`, w - 20, 40, '#7fe8ff')

  // Level name
  ctx.textAlign = 'center'
  ctx.font = `600 16px ${TITLE}`
  ctx.globalAlpha = 0.8
  glowText(ctx, level.name, w / 2, 18, '#9fb8c0', 6)
  ctx.globalAlpha = 1

  // Launch bay
  if (game.mooring.active && ship.alive && game.state === 'play') {
    const left = game.mooring.hold - game.mooring.timer
    ctx.font = `28px ${WARN}`
    ctx.textBaseline = 'middle'
    if (left > 0.6) {
      glowText(ctx, 'MOORING BEAMS ENGAGED', w / 2, h / 2 + 110, '#7fe8ff', 10)
    } else if (Math.floor(t * 10) % 2 === 0) {
      glowText(ctx, 'RELEASE', w / 2, h / 2 + 110, '#ffffff', 12)
    }
    ctx.textBaseline = 'top'
  }

  // Fumes warning
  if (
    ship.alive &&
    level.fumeAt(ship.x, ship.y) &&
    Math.floor(t * 3) % 2 === 0
  ) {
    ctx.font = `30px ${WARN}`
    glowText(ctx, '! TOXIC FUMES !', w / 2, 52, '#6dff8a', 12)
  }

  // Controls hint
  ctx.font = `12px ${MONO}`
  ctx.globalAlpha = 0.45
  ctx.fillStyle = '#9eefff'
  ctx.fillText(
    '← → ROTATE   ↑ THRUST   SHIFT SHIELD   SPACE FIRE (HOLD: BEAM)   X ORB   R RESET   P PAUSE   ` TUNE',
    w / 2,
    h - 26,
  )
  ctx.globalAlpha = 1

  // State messages
  ctx.textBaseline = 'middle'
  if (game.state === 'dead') {
    ctx.font = `64px ${WARN}`
    glowText(ctx, 'SHIP LOST', w / 2, h / 2 - 20, '#5fe8ff', 18)
  } else if (game.state === 'gameover') {
    ctx.font = `64px ${WARN}`
    glowText(ctx, 'THE LAKE CLAIMS YOU', w / 2, h / 2 - 30, '#5fe8ff', 18)
    if (game.stateTime > 1 && Math.floor(t * 2) % 2 === 0) {
      ctx.font = `28px ${WARN}`
      glowText(ctx, 'PRESS SPACE', w / 2, h / 2 + 25, '#5fe8ff', 10)
    }
  } else if (game.state === 'paused') {
    ctx.font = `64px ${WARN}`
    glowText(ctx, 'PAUSED', w / 2, h / 2, '#7fe8ff', 18)
  }

  ctx.restore()
}
