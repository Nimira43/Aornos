import { CONFIG } from './config.js'
import { input, NO_INPUT } from './input.js'
import { loadLevel } from './level/loader.js'
import { Ship } from './entities/ship.js'
import { Orb } from './entities/orb.js'
import { Bullets } from './entities/bullets.js'
import { Tether, ropeConstraint } from './physics/tether.js'
import { collideCircle } from './physics/collide.js'
import { Camera } from './camera.js'
import { Particles } from './render/particles.js'
import level1 from './level/levels/01-the-throat.json'

// States: title | play | paused | dead | gameover
export class Game {
  constructor() {
    this.state = 'title'
    this.time = 0
    this.stateTime = 0
    this.level = loadLevel(level1)
    this.ship = new Ship()
    this.orb = new Orb()
    this.bullets = new Bullets(240)
    this.tether = new Tether(12)
    this.camera = new Camera()
    this.particles = new Particles(1200)
    this.lives = 3
    this.mooring = { active: false, timer: 0, hold: 1.8 }
    this.weapon = { hold: 0, cooldown: 0 }
    this.resetPositions()
  }

  setState(s) {
    this.state = s
    this.stateTime = 0
    input.clearPressed()
  }

  resetPositions() {
    const { x, y } = this.level.spawn
    this.ship.reset(x, y)
    this.orb.reset(x, y + CONFIG.tetherLength)
    this.tether.reset(x, y, this.orb.x, this.orb.y)
    this.camera.snap(x, y)
    this.bullets.clear()
    this.weapon.hold = 0
    this.weapon.cooldown = 0

    // Every life starts held in the launch bay (a nod to 1985: The Day After)
    const bay = this.level.bay
    this.mooring.active = !!bay
    this.mooring.timer = 0
    this.mooring.hold = bay ? bay.holdTime : 0
    this.ship.pinned = this.mooring.active
  }

  newGame() {
    this.lives = 3
    this.resetPositions()
    this.setState('play')
  }

  get gravity() {
    return this.level.gravity * CONFIG.gravityScale
  }

  update(dt) {
    this.time += dt
    this.stateTime += dt

    switch (this.state) {
      case 'title':
        if (input.consume('Space') || input.consume('Enter')) this.newGame()
        return

      case 'play':
        if (input.consume('KeyP') || input.consume('Escape')) {
          this.setState('paused')
          return
        }
        if (input.consume('KeyR')) this.resetPositions()
        this.stepWorld(dt, true)
        break

      case 'paused':
        if (input.consume('KeyP') || input.consume('Escape'))
          this.setState('play')
        return

      case 'dead':
        this.stepWorld(dt, false)
        if (this.stateTime > 2.2) {
          if (this.lives > 0) {
            this.resetPositions()
            this.setState('play')
          } else {
            this.setState('gameover')
          }
        }
        break

      case 'gameover':
        this.stepWorld(dt, false)
        if (
          this.stateTime > 1 &&
          (input.consume('Space') || input.consume('Enter'))
        ) {
          this.setState('title')
        }
        break
    }

    this.particles.update(dt)
    this.camera.update(dt, this.ship)
  }

  stepWorld(dt, controllable) {
    const { ship, orb, level } = this
    const g = this.gravity

    if (ship.alive) {
      if (this.mooring.active) {
        this.updateMooring(dt)
      } else {
        ship.update(dt, controllable ? input : NO_INPUT, level, g)
        if (ship.thrusting) this.emitThrust()
        if (controllable && input.consume('KeyX')) orb.toggle(ship)
      }
      this.updateWeapons(dt, controllable)
    }

    orb.update(dt, level, g, ship)
    if (orb.justAttached) this.tether.reset(ship.x, ship.y, orb.x, orb.y)
    this.updateOrbGun(dt)

    if (ship.alive && orb.state === 'attached') {
      for (let i = 0; i < 2; i++) ropeConstraint(ship, orb, CONFIG.tetherLength)
    }
    if (ship.pinned) this.holdShip()

    this.collideOrb()
    if (ship.alive) this.collideShip()

    this.bullets.update(dt, level, (b, hit) => this.bulletHitWall(b, hit))

    if (ship.alive && orb.state === 'attached') {
      this.tether.update(
        dt,
        ship.x,
        ship.y,
        orb.x,
        orb.y,
        CONFIG.tetherLength,
        g,
      )
    }
  }

  // mooring

  holdShip() {
    const { ship } = this
    ship.x = this.level.spawn.x
    ship.y = this.level.spawn.y
    ship.vx = 0
    ship.vy = 0
    ship.angle = -Math.PI / 2
    ship.thrusting = false
  }

  updateMooring(dt) {
    const m = this.mooring
    m.timer += dt
    this.holdShip()
    if (m.timer >= m.hold) this.releaseMooring()
  }

  releaseMooring() {
    const { ship } = this
    this.mooring.active = false
    ship.pinned = false

    // the beams snap: a spit of sparks at each emitter and around the hull
    for (const e of this.level.bay.emitters) {
      const nx = ship.x - e.x
      const ny = ship.y - e.y
      const l = Math.hypot(nx, ny) || 1
      this.sparks(e.x, e.y, nx / l, ny / l, '#9ff6ff')
    }
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2
      const s = 30 + Math.random() * 60
      this.particles.spawn(
        ship.x,
        ship.y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        0.3 + Math.random() * 0.3,
        '#bff6ff',
        1.4,
        0,
        3,
      )
    }
    this.camera.shake(2.5)
  }

  // weapons

  updateWeapons(dt, controllable) {
    const { ship } = this
    const w = this.weapon
    w.cooldown -= dt

    const canFire = controllable && !this.mooring.active
    if (canFire && input.fire) {
      w.hold += dt
    } else if (w.hold > 0) {
      if (canFire) {
        if (w.hold < CONFIG.chargeDelay) {
          if (w.cooldown <= 0) {
            this.fireShot()
            w.cooldown = CONFIG.fireCooldown
          }
        } else {
          this.fireBeam(this.chargeLevel())
        }
      }
      w.hold = 0
    }

    ship.charge = this.chargeLevel()
    if (ship.charge > 0) this.emitCharge(ship.charge)
  }

  chargeLevel() {
    const h = this.weapon.hold - CONFIG.chargeDelay
    return h > 0 ? Math.min(1, h / CONFIG.chargeTime) : 0
  }

  nose() {
    const { ship } = this
    const cx = Math.cos(ship.angle)
    const cy = Math.sin(ship.angle)
    return { x: ship.x + cx * 13, y: ship.y + cy * 13, cx, cy }
  }

  fireShot() {
    const { ship, orb } = this
    const n = this.nose()
    const s = CONFIG.shotSpeed
    this.bullets.spawn(n.x, n.y, ship.vx + n.cx * s, ship.vy + n.cy * s, {
      kind: 'shot',
      r: 2,
      damage: 1,
      life: 1.1,
    })
    this.muzzle(n.x, n.y, n.cx, n.cy, 4)

    // a tethered Orb fires with you, in the direction you're facing
    if (orb.state === 'attached') {
      this.bullets.spawn(orb.x, orb.y, orb.vx + n.cx * s, orb.vy + n.cy * s, {
        kind: 'shot',
        r: 2,
        damage: 1,
        life: 1.1,
      })
    }
  }

  fireBeam(charge) {
    const { ship } = this
    const n = this.nose()
    const s = CONFIG.beamSpeed
    this.bullets.spawn(n.x, n.y, ship.vx + n.cx * s, ship.vy + n.cy * s, {
      kind: 'beam',
      r: 4 + charge * 8,
      damage: 2 + charge * 10,
      pierce: true,
      life: 1.6,
      charge,
    })

    // Recoil: tiny for a weak charge, a real kick at full
    const kick = CONFIG.recoil * charge * charge
    ship.vx -= n.cx * kick
    ship.vy -= n.cy * kick

    this.muzzle(n.x, n.y, n.cx, n.cy, 10 + charge * 30)
    this.camera.shake(1.5 + charge * 7)
  }

  updateOrbGun(dt) {
    const { orb, ship } = this
    if (orb.state !== 'free' || !ship.alive) return
    orb.fireTimer -= dt
    if (orb.fireTimer > 0) return
    orb.fireTimer = CONFIG.orbFireInterval
    const cx = Math.cos(orb.aim)
    const cy = Math.sin(orb.aim)
    const s = CONFIG.shotSpeed
    this.bullets.spawn(
      orb.x + cx * (CONFIG.orbRadius + 2),
      orb.y + cy * (CONFIG.orbRadius + 2),
      orb.vx + cx * s,
      orb.vy + cy * s,
      { kind: 'shot', r: 2, damage: 1, life: 1.1 },
    )
  }

  bulletHitWall(b, hit) {
    if (b.kind === 'beam') {
      for (let i = 0; i < 2 + Math.round(b.charge * 3); i++) {
        this.sparks(hit.x, hit.y, hit.nx, hit.ny, '#bff6ff')
      }
      this.camera.shake(1 + b.charge * 4)
    } else {
      this.sparks(hit.x, hit.y, hit.nx, hit.ny, '#9ff6ff', 5)
    }
  }

  // collisions

  collideShip() {
    const { ship, level } = this
    for (let k = 0; k < 2; k++) {
      const hit = collideCircle(level.grid, ship.x, ship.y, CONFIG.shipRadius)
      if (!hit) return

      if (!ship.shield) {
        this.killShip()
        return
      }

      ship.x += hit.nx * hit.depth
      ship.y += hit.ny * hit.depth
      const vn = ship.vx * hit.nx + ship.vy * hit.ny
      if (vn < 0) {
        ship.vx -= (1 + CONFIG.restitution) * vn * hit.nx
        ship.vy -= (1 + CONFIG.restitution) * vn * hit.ny
        if (-vn > 40) {
          this.sparks(
            ship.x - hit.nx * CONFIG.shipRadius,
            ship.y - hit.ny * CONFIG.shipRadius,
            hit.nx,
            hit.ny,
            '#9ff6ff',
          )
          this.camera.shake(Math.min(6, -vn * 0.03))
        }
      }
    }
  }

  collideOrb() {
    const { orb, level } = this
    for (let k = 0; k < 2; k++) {
      const hit = collideCircle(level.grid, orb.x, orb.y, CONFIG.orbRadius)
      if (!hit) return

      orb.x += hit.nx * hit.depth
      orb.y += hit.ny * hit.depth
      const vn = orb.vx * hit.nx + orb.vy * hit.ny
      if (vn < 0) {
        // split into normal + tangential, bounce the first, rub the second
        const tx = orb.vx - vn * hit.nx
        const ty = orb.vy - vn * hit.ny
        orb.vx = tx * CONFIG.orbFriction - vn * CONFIG.orbRestitution * hit.nx
        orb.vy = ty * CONFIG.orbFriction - vn * CONFIG.orbRestitution * hit.ny
        if (-vn > 80) {
          this.sparks(
            orb.x - hit.nx * CONFIG.orbRadius,
            orb.y - hit.ny * CONFIG.orbRadius,
            hit.nx,
            hit.ny,
            '#bff6ff',
          )
        }
      }
    }
  }

  killShip() {
    const { ship, orb } = this
    ship.alive = false
    ship.thrusting = false
    ship.shield = false
    ship.charge = 0
    this.weapon.hold = 0
    if (orb.state !== 'free') orb.state = 'free' // the Orb drops away on its own

    const colours = ['#bff6ff', '#5fe8ff', '#ffffff', '#ffb347', '#ff6a2a']
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * Math.PI * 2
      const s = 40 + Math.random() * 240
      this.particles.spawn(
        ship.x,
        ship.y,
        ship.vx * 0.3 + Math.cos(a) * s,
        ship.vy * 0.3 + Math.sin(a) * s,
        0.6 + Math.random() * 0.9,
        colours[(Math.random() * colours.length) | 0],
        1.5 + Math.random() * 2,
        this.gravity * 0.5,
        0.8,
      )
    }
    this.camera.shake(14)
    this.lives--
    this.setState('dead')
  }

  //- particles

  emitThrust() {
    const { ship } = this
    const cx = Math.cos(ship.angle)
    const cy = Math.sin(ship.angle)
    const j = (Math.random() - 0.5) * 0.5
    this.particles.spawn(
      ship.x - cx * 7,
      ship.y - cy * 7,
      ship.vx - (cx + j * -cy) * 130,
      ship.vy - (cy + j * cx) * 130,
      0.25 + Math.random() * 0.2,
      Math.random() < 0.5 ? '#ffb347' : '#ff6a2a',
      1.6,
      0,
      2,
    )
  }

  /** Motes drawn into the nose while the beam charges. */
  emitCharge(charge) {
    if (Math.random() > 0.35 + charge * 0.6) return
    const n = this.nose()
    const a = Math.random() * Math.PI * 2
    const r = 18 + Math.random() * 14
    const life = 0.16
    const ox = Math.cos(a) * r
    const oy = Math.sin(a) * r
    this.particles.spawn(
      n.x + ox,
      n.y + oy,
      this.ship.vx - ox / life,
      this.ship.vy - oy / life,
      life,
      charge >= 1 ? '#ffffff' : '#9ff6ff',
      1.3,
      0,
      0,
    )
  }

  muzzle(x, y, cx, cy, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.atan2(cy, cx) + (Math.random() - 0.5) * 0.9
      const s = 80 + Math.random() * 160
      this.particles.spawn(
        x,
        y,
        this.ship.vx + Math.cos(a) * s,
        this.ship.vy + Math.sin(a) * s,
        0.12 + Math.random() * 0.15,
        Math.random() < 0.6 ? '#bff6ff' : '#5fe8ff',
        1.4,
        0,
        4,
      )
    }
  }

  sparks(x, y, nx, ny, colour, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.8
      const s = 60 + Math.random() * 140
      this.particles.spawn(
        x,
        y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        0.2 + Math.random() * 0.3,
        colour,
        1.4,
        0,
        3,
      )
    }
  }
}
