import { CONFIG } from '../config.js'
import { drawCave, drawFumes } from './walls.js'
import {
  drawShip,
  drawBullets,
  drawMooring,
  drawTurrets,
  drawLimpets,
  drawFuelCells,
  drawTractor,
} from './actors.js'
import { drawHud } from './hud.js'
import { drawReactor, drawCollapse, drawShockwaves } from './reactor.js'
import { drawGuardian, drawWard } from './guardian.js'
import { drawTitle } from './title.js'

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.dust = null
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.w = window.innerWidth
    this.h = window.innerHeight
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    this.canvas.style.width = this.w + 'px'
    this.canvas.style.height = this.h + 'px'
    this.makeVignette()
  }

  /** Dark edges, drawn once per resize: adds depth to the cavern. */
  makeVignette() {
    const v = document.createElement('canvas')
    v.width = this.canvas.width
    v.height = this.canvas.height
    const c = v.getContext('2d')
    const r = Math.hypot(v.width, v.height) / 2
    const g = c.createRadialGradient(
      v.width / 2,
      v.height / 2,
      r * 0.45,
      v.width / 2,
      v.height / 2,
      r,
    )
    g.addColorStop(0, 'rgba(0, 0, 0, 0)')
    g.addColorStop(1, 'rgba(0, 0, 0, 0.6)')
    c.fillStyle = g
    c.fillRect(0, 0, v.width, v.height)
    this.vignette = v
  }

  /** Vignette, then white flash and black fade overlays. */
  drawOverlays(game) {
    const ctx = this.ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.drawImage(this.vignette, 0, 0)
    if (game.flash > 0) {
      ctx.globalAlpha = Math.min(1, game.flash) * 0.55
      ctx.fillStyle = '#f2fdff'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
    if (game.fade > 0) {
      ctx.globalAlpha = Math.min(1, game.fade)
      ctx.fillStyle = '#030405'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
    ctx.globalAlpha = 1
  }

  makeDust(level) {
    const b = level.bounds
    this.dust = Array.from({ length: 420 }, () => ({
      x: b.minX + Math.random() * (b.maxX - b.minX),
      y: b.minY + Math.random() * (b.maxY - b.minY),
      r: 0.4 + Math.random() * 1.2,
      p: Math.random() * Math.PI * 2,
    }))
  }

  worldTransform(cx, cy) {
    const s = this.canvas.height / CONFIG.viewHeight
    this.ctx.setTransform(
      s,
      0,
      0,
      s,
      this.canvas.width / 2 - cx * s,
      this.canvas.height / 2 - cy * s,
    )
  }

  render(game) {
    const ctx = this.ctx
    if (this.dustLevel !== game.level) {
      this.makeDust(game.level)
      this.dustLevel = game.level
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = '#030405'
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    const t = game.time

    if (game.state === 'title') {
      // slow drift through the cavern behind the title
      const b = game.level.bounds
      const cx = (b.minX + b.maxX) / 2 + Math.sin(t * 0.07) * 300
      const cy = (b.minY + b.maxY) / 2 + Math.sin(t * 0.05) * 900
      this.worldTransform(cx, cy)
      this.drawWorld(game, t, false)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = 'rgba(3, 4, 5, 0.62)'
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
      drawTitle(ctx, game, this.w, this.h)
      return
    }

    const cam = game.camera
    this.worldTransform(cam.x + cam.sx, cam.y + cam.sy)
    this.drawWorld(game, t, true)
    this.drawOverlays(game)

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    drawHud(ctx, game, this.w, this.h)
  }

  drawWorld(game, t, actors) {
    const ctx = this.ctx

    // drifting spores
    ctx.save()
    ctx.fillStyle = '#8a9aa0'
    for (const d of this.dust) {
      ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 0.8 + d.p)
      ctx.fillRect(
        d.x + Math.sin(t * 0.3 + d.p) * 6,
        d.y + Math.cos(t * 0.25 + d.p) * 6,
        d.r,
        d.r,
      )
    }
    ctx.restore()

    drawFumes(ctx, game.level, t)
    drawCave(ctx, game.level, t)

    drawReactor(ctx, game.reactor, t)
    if (
      game.reactor &&
      !game.reactor.destroyed &&
      game.guardian &&
      !game.guardian.dead
    ) {
      drawWard(ctx, game.reactor, t)
    }
    drawGuardian(ctx, game.guardian, t)
    drawTurrets(ctx, game.turrets, t)
    drawLimpets(ctx, game.limpets, t)
    drawFuelCells(ctx, game.fuelCells, t)
    if (!actors) return
    drawTractor(ctx, game.ship, game.fuelCells, t)
    drawMooring(ctx, game, t)
    drawBullets(ctx, game.bullets)
    drawShip(ctx, game.ship, t)
    game.particles.draw(ctx)
    drawShockwaves(ctx, game.shockwaves)
    drawCollapse(ctx, game.collapse, game.level.bounds, t)
  }
}
