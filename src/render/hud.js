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
  const { ship, level } = game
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
  ctx.strokeRect(92.5, 20.5, 180, 10)
  ctx.fillStyle =
    low && Math.floor(t * 4) % 2 ? '#ff4a3a' : low ? '#a02a20' : '#7fe8ff'
  ctx.fillRect(94, 22, 177 * frac, 7)
  glowText(
    ctx,
    String(Math.ceil(ship.fuel)).padStart(4, '0'),
    284,
    18,
    '#7fe8ff',
  )

  // Shields
  const sf = ship.shields / CONFIG.shieldMax
  const empty = ship.shields <= 0
  const blink = Math.floor(t * 4) % 2 === 0
  glowText(ctx, 'SHIELDS', 20, 40, empty && blink ? '#ffffff' : '#7fe8ff')
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(92.5, 42.5, 180, 10)
  // segment marks, one per hit the bar can absorb
  const segs = Math.round(CONFIG.shieldMax / CONFIG.shieldHit)
  ctx.fillStyle = ship.invuln > 0 ? '#ffffff' : '#7fe8ff'
  ctx.fillRect(94, 44, 177 * sf, 7)
  ctx.fillStyle = '#030405'
  for (let i = 1; i < segs; i++) ctx.fillRect(93 + (178 * i) / segs, 44, 2, 7)
  if (empty && blink) {
    ctx.font = `22px ${WARN}`
    glowText(ctx, 'NO SHIELDS', 284, 37, '#ffffff', 10)
    ctx.font = `14px ${MONO}`
  }

  // Beam charge
  glowText(ctx, 'BEAM', 20, 62, '#7fe8ff')
  ctx.strokeStyle = 'rgba(127, 232, 255, 0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(92.5, 64.5, 180, 10)
  if (ship.charge > 0) {
    const full = ship.charge >= 1
    ctx.fillStyle = full && Math.floor(t * 12) % 2 ? '#ffffff' : '#7fe8ff'
    ctx.fillRect(94, 66, 177 * ship.charge, 7)
  }

  // Lives
  glowText(ctx, 'SHIPS', 20, 84, '#7fe8ff')
  ctx.strokeStyle = '#5fe8ff'
  ctx.lineWidth = 1.2
  for (let i = 0; i < Math.max(0, game.lives); i++) {
    const x = 100 + i * 18
    const y = 91
    ctx.beginPath()
    ctx.moveTo(x, y - 6)
    ctx.lineTo(x + 5, y + 6)
    ctx.lineTo(x, y + 3)
    ctx.lineTo(x - 5, y + 6)
    ctx.closePath()
    ctx.stroke()
  }

  // Gravity + score
  ctx.textAlign = 'right'
  const g = game.gravity * level.gravityMulAt(ship.x, ship.y)
  glowText(ctx, `G  ${g.toFixed(0)}`, w - 20, 18, '#7fe8ff')
  glowText(
    ctx,
    `SCORE  ${String(game.score).padStart(6, '0')}`,
    w - 20,
    40,
    '#7fe8ff',
  )

  // Level name
  ctx.textAlign = 'center'
  ctx.font = `600 16px ${TITLE}`
  ctx.globalAlpha = 0.8
  glowText(
    ctx,
    game.practice ? `${level.name}  ·  PRACTICE` : level.name,
    w / 2,
    18,
    '#9fb8c0',
    6,
  )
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

  // Reactor: weak hits don't do it
  if (game.reactor?.hint > 0 && Math.floor(t * 4) % 2 === 0) {
    ctx.font = `28px ${WARN}`
    glowText(
      ctx,
      game.reactor.hintText || 'FULL CHARGE REQUIRED',
      w / 2,
      h - 90,
      '#ffffff',
      12,
    )
  }

  // Guardian health
  const gd = game.guardian
  if (gd && gd.awake && !gd.dead && game.state === 'play') {
    const bw = 320
    const bx = w / 2 - bw / 2
    ctx.textAlign = 'center'
    ctx.font = `600 15px ${TITLE}`
    glowText(ctx, gd.name, w / 2, 44, '#9fb8c0', 6)
    ctx.strokeStyle = 'rgba(255, 90, 74, 0.7)'
    ctx.lineWidth = 1
    ctx.strokeRect(bx + 0.5, 66.5, bw, 8)
    ctx.fillStyle = gd.flash > 0 ? '#ffffff' : '#ff5a4a'
    ctx.fillRect(bx + 2, 68, (bw - 3) * Math.max(0, gd.hp / gd.hpMax), 5)
    // the halfway mark, where it turns angrier
    ctx.fillStyle = '#030405'
    ctx.fillRect(bx + bw / 2, 68, 2, 5)
  }

  // Banner: big announcements (the guardian waking, the ward breaking)
  const bn = game.banner
  if (bn.t > 0 && game.state === 'play') {
    const k = Math.min(1, bn.t / 0.6, (bn.max - bn.t) / 0.3)
    ctx.save()
    ctx.globalAlpha = Math.max(0, k)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `600 40px ${TITLE}`
    glowText(ctx, bn.text, w / 2, h * 0.3, '#bff6ff', 22)
    if (bn.sub) {
      ctx.font = `16px ${MONO}`
      glowText(ctx, bn.sub.toUpperCase(), w / 2, h * 0.3 + 38, '#9fb8c0', 6)
    }
    ctx.restore()
    ctx.textBaseline = 'top'
  }

  // Escape countdown + a chevron pointing home to the bay
  const c = game.collapse
  if (c.active && game.state === 'play') {
    const secs = Math.ceil(c.time)
    const urgent = c.time < 10
    ctx.font = `30px ${WARN}`
    glowText(ctx, 'CORE BREACH  -  RETURN TO THE BAY', w / 2, 52, '#7fe8ff', 12)
    ctx.font = `56px ${WARN}`
    const col = urgent && Math.floor(t * 6) % 2 ? '#ffffff' : '#7fe8ff'
    const mm = String(Math.floor(secs / 60)).padStart(2, '0')
    const ss = String(secs % 60).padStart(2, '0')
    glowText(ctx, `${mm}:${ss}`, w / 2, 80, col, 16)
    drawBayPointer(ctx, game, w, h, t)
  }

  // Fumes warning
  if (
    ship.alive &&
    level.fumeAt(ship.x, ship.y) &&
    Math.floor(t * 3) % 2 === 0
  ) {
    ctx.font = `30px ${WARN}`
    glowText(
      ctx,
      '! TOXIC FUMES !',
      w / 2,
      game.collapse.active ? 140 : 52,
      '#6dff8a',
      12,
    )
  }

  // Controls hint
  ctx.font = `12px ${MONO}`
  ctx.globalAlpha = 0.45
  ctx.fillStyle = '#9eefff'
  ctx.fillText(
    '← → ROTATE   ↑ THRUST   SHIFT DEFLECTOR/TRACTOR   SPACE FIRE (HOLD: BEAM)   R RESET   P PAUSE   M SOUND   ` TUNE',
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
  } else if (game.state === 'complete') {
    drawComplete(ctx, game, w, h, t)
  } else if (game.state === 'victory') {
    drawVictory(ctx, game, w, h, t)
  } else if (game.state === 'paused') {
    ctx.font = `64px ${WARN}`
    glowText(ctx, 'PAUSED', w / 2, h / 2, '#7fe8ff', 18)
  }

  ctx.restore()
}

/** When the bay is off-screen during the escape, a chevron at the edge points home. */
function drawBayPointer(ctx, game, w, h, t) {
  const bay = game.level.bay
  if (!bay) return
  const s = h / CONFIG.viewHeight
  const cam = game.camera
  const bx = w / 2 + (bay.x - cam.x) * s
  const by = h / 2 + (bay.y - cam.y) * s
  // inset frame: the top margin keeps clear of the countdown banner
  const left = 60
  const right = w - 60
  const top = 150
  const bottom = h - 60
  if (bx > left && bx < right && by > top && by < bottom) return

  const cx = w / 2
  const cy = (top + bottom) / 2
  const a = Math.atan2(by - cy, bx - cx)
  // clamp onto that frame
  const k = Math.min(
    (right - cx) / Math.abs(Math.cos(a) || 1e-6),
    (bottom - cy) / Math.abs(Math.sin(a) || 1e-6),
  )
  const px = cx + Math.cos(a) * k
  const py = cy + Math.sin(a) * k
  const bob = Math.sin(t * 6) * 4

  ctx.save()
  ctx.translate(px + Math.cos(a) * bob, py + Math.sin(a) * bob)
  ctx.rotate(a)
  ctx.strokeStyle = '#7fe8ff'
  ctx.shadowColor = '#7fe8ff'
  ctx.shadowBlur = 10
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-8, -12)
  ctx.lineTo(8, 0)
  ctx.lineTo(-8, 12)
  ctx.moveTo(-20, -12)
  ctx.lineTo(-4, 0)
  ctx.lineTo(-20, 12)
  ctx.stroke()
  ctx.restore()
}

/** Docked: the cavern cleared, with the score breakdown. */
function drawComplete(ctx, game, w, h, t) {
  const r = game.result
  const fade = Math.min(1, game.stateTime / 1)
  ctx.save()
  ctx.globalAlpha = fade * 0.7
  ctx.fillStyle = '#030405'
  ctx.fillRect(0, 0, w, h)
  ctx.globalAlpha = fade
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = `600 52px ${TITLE}`
  glowText(ctx, 'CAVERN CLEARED', w / 2, h / 2 - 120, '#bff6ff', 24)
  ctx.font = `600 18px ${TITLE}`
  glowText(
    ctx,
    `${game.level.name}  ·  ${game.difficultyName}`,
    w / 2,
    h / 2 - 78,
    '#9fb8c0',
    6,
  )

  if (r) {
    const rows = [
      ['REACTOR OVERLOAD', 1000],
      ['TIME BONUS', r.timeBonus],
      ['SHIELDS BONUS', r.shieldBonus],
      ['FUEL BONUS', r.fuelBonus],
    ]
    ctx.font = `18px ${MONO}`
    rows.forEach(([label, v], i) => {
      const y = h / 2 - 30 + i * 28
      if (game.stateTime < 0.6 + i * 0.35) return
      ctx.textAlign = 'left'
      glowText(ctx, label, w / 2 - 170, y, '#7fe8ff', 6)
      ctx.textAlign = 'right'
      glowText(ctx, String(v).padStart(5, ' '), w / 2 + 170, y, '#ffffff', 6)
    })
    if (game.stateTime > 2) {
      ctx.textAlign = 'center'
      ctx.font = `22px ${MONO}`
      if (game.newBest && Math.floor(t * 3) % 2 === 0) {
        ctx.font = `600 18px ${TITLE}`
        glowText(ctx, 'NEW BEST', w / 2, h / 2 + 72, '#ffffff', 12)
        ctx.font = `22px ${MONO}`
      }
      glowText(
        ctx,
        `SCORE  ${String(game.score).padStart(6, '0')}`,
        w / 2,
        h / 2 + 100,
        '#bff6ff',
        10,
      )
      if (r.ship) {
        ctx.font = `15px ${MONO}`
        glowText(ctx, '+1 SHIP', w / 2, h / 2 + 128, '#9fb8c0', 4)
      }
      if (Math.floor(t * 2) % 2 === 0) {
        ctx.font = `30px ${WARN}`
        glowText(
          ctx,
          game.isLastLevel ? 'PRESS SPACE' : 'PRESS SPACE TO DESCEND',
          w / 2,
          h / 2 + 165,
          '#7fe8ff',
          10,
        )
      }
    }
  }
  ctx.restore()
}

/** The ending: all three hearts stilled, and a bird crosses the lake safely. */
function drawVictory(ctx, game, w, h, t) {
  const k = Math.min(1, game.stateTime / 1.5)
  ctx.save()
  ctx.globalAlpha = k
  ctx.fillStyle = '#030405'
  ctx.fillRect(0, 0, w, h)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = `600 ${Math.min(64, w * 0.07)}px ${TITLE}`
  glowText(ctx, 'AORNOS IS SILENT', w / 2, h * 0.36, '#bff6ff', 26)

  if (game.stateTime > 1) {
    ctx.globalAlpha = Math.min(1, (game.stateTime - 1) / 1)
    ctx.font = `16px ${MONO}`
    glowText(
      ctx,
      'THE HEART OF AVERNUS IS STILLED',
      w / 2,
      h * 0.36 + 56,
      '#9fb8c0',
      6,
    )
    glowText(
      ctx,
      'AND BIRDS FLY OVER THE LAKE AGAIN',
      w / 2,
      h * 0.36 + 82,
      '#9fb8c0',
      6,
    )
  }

  if (game.stateTime > 2) {
    ctx.globalAlpha = Math.min(1, (game.stateTime - 2) / 1)
    ctx.font = `600 16px ${TITLE}`
    glowText(ctx, game.difficultyName, w / 2, h * 0.6, '#9fb8c0', 6)
    ctx.font = `26px ${MONO}`
    glowText(
      ctx,
      `FINAL SCORE  ${String(game.score).padStart(6, '0')}`,
      w / 2,
      h * 0.6 + 36,
      '#ffffff',
      12,
    )
    if (game.newBest && Math.floor(t * 3) % 2 === 0) {
      ctx.font = `600 18px ${TITLE}`
      glowText(ctx, 'NEW BEST', w / 2, h * 0.6 + 72, '#bff6ff', 12)
    }
  }

  if (game.stateTime > 3 && Math.floor(t * 2) % 2 === 0) {
    ctx.globalAlpha = 1
    ctx.font = `30px ${WARN}`
    glowText(ctx, 'PRESS SPACE', w / 2, h * 0.85, '#7fe8ff', 10)
  }
  ctx.restore()

  // this time the bird makes it across
  if (game.stateTime > 1.5) {
    const span = 9
    const ph = (game.stateTime - 1.5) % span
    const x = -30 + (w + 60) * (ph / span)
    const y = h * 0.16 + Math.sin(ph * 2) * 10
    ctx.save()
    ctx.translate(x, y)
    ctx.strokeStyle = '#e8e2d0'
    ctx.shadowColor = '#e8e2d0'
    ctx.shadowBlur = 8
    ctx.lineWidth = 1.6
    const flap = Math.sin(ph * 14) * 6
    ctx.beginPath()
    ctx.moveTo(-11, -flap)
    ctx.quadraticCurveTo(-5, -flap * 0.3 - 2, 0, 0)
    ctx.quadraticCurveTo(5, -flap * 0.3 - 2, 11, -flap)
    ctx.stroke()
    ctx.restore()
  }
}
