import { CONFIG } from './config.js'
import { input, NO_INPUT } from './input.js'
import { loadLevel } from './level/loader.js'
import { Ship } from './entities/ship.js'
import { Bullets } from './entities/bullets.js'
import { Turret } from './entities/turret.js'
import { Limpet } from './entities/limpet.js'
import { Reactor, Collapse, Shockwaves } from './entities/reactor.js'
import { Guardian } from './entities/guardian.js'
import { sfx } from './audio/sfx.js'
import { bestFor, recordBest } from './scores.js'
import {
  DIFFICULTIES,
  loadDifficulty,
  saveDifficulty,
  applyDifficulty,
} from './difficulty.js'
import { FuelCell } from './entities/fuelCell.js'
import { collideCircle } from './physics/collide.js'
import { Camera } from './camera.js'
import { Particles } from './render/particles.js'
import { LEVELS } from './level/levels/index.js'

// States: title | play | paused | dead | gameover
export class Game {
  constructor() {
    this.state = 'title'
    this.difficulty = loadDifficulty()
    this.flash = 0 // white screen flash on big events
    this.fade = 0 // black fade-in on each new life
    this.newBest = false
    applyDifficulty(this.difficulty)
    this.time = 0
    this.stateTime = 0
    this.ship = new Ship()
    this.bullets = new Bullets(240)
    this.camera = new Camera()
    this.particles = new Particles(1600)
    this.banner = { text: '', sub: '', t: 0 } // big centred announcements
    this.collapse = new Collapse()
    this.shockwaves = new Shockwaves()
    this.result = null // score breakdown when the cavern is cleared
    this.levelIndex = 0
    this.startLevel = 0 // chosen on the title screen; past cavern I is practice
    this.practice = false
    this.loadLevelIndex(0)
    this.lives = 3
    this.score = 0
    this.mooring = { active: false, timer: 0, hold: 1.8 }
    this.grace = 0 // turrets hold fire while this counts down after launch
    this.weapon = { hold: 0, cooldown: 0 }
    this.resetPositions()
  }

  /** Build cavern i and everything in it. */
  loadLevelIndex(i) {
    this.levelIndex = i
    this.level = loadLevel(LEVELS[i])
    this.turrets = this.level.turrets.map((t, k) => new Turret(t, k))
    this.limpets = this.level.limpets.map((l, k) => new Limpet(l, 100 + k))
    this.enemies = [...this.turrets, ...this.limpets]
    this.reactor = this.level.reactor ? new Reactor(this.level.reactor) : null
    this.guardian = this.level.guardian
      ? new Guardian(this.level.guardian)
      : null
    this.fuelCells = this.level.fuel.map((f) => new FuelCell(f))
    this.collapse.reset()
    this.shockwaves.list = []
    this.particles.pool.forEach((p) => (p.alive = false))
  }

  get isLastLevel() {
    return this.levelIndex === LEVELS.length - 1
  }

  get escapeTime() {
    return this.level.escapeTime ?? CONFIG.escapeTime
  }

  /** On to the next cavern, keeping score and ships. */
  nextLevel() {
    this.loadLevelIndex(this.levelIndex + 1)
    this.result = null
    this.resetPositions()
    this.setState('play')
  }

  setState(s) {
    this.state = s
    this.stateTime = 0
    input.clearPressed()
  }

  resetPositions() {
    const { x, y } = this.level.spawn
    this.ship.reset(x, y)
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
    this.grace = CONFIG.turretGrace
    for (const t of this.turrets) t.lock = 0
    for (const l of this.limpets) l.awake = false

    // dying mid-escape: the core reforms and you try again from the bay
    this.reactor?.reset()
    this.collapse.reset()
    this.guardian?.sleep() // it settles back to sleep, but keeps its wounds
    this.banner.t = 0
    this.fade = 1
  }

  get difficultyName() {
    return DIFFICULTIES[this.difficulty].name
  }

  bestFor(d) {
    return bestFor(d)
  }

  /** Save the score if it's a new best for this difficulty. */
  recordScore() {
    // practice runs (started past cavern I) don't count towards the best
    this.newBest = !this.practice && recordBest(this.difficulty, this.score)
  }

  newGame() {
    sfx.start()
    this.newBest = false
    applyDifficulty(this.difficulty)
    this.practice = this.startLevel > 0
    if (this.levelIndex !== this.startLevel)
      this.loadLevelIndex(this.startLevel)
    this.lives = 3
    this.score = 0
    // destroyed turrets and collected fuel stay gone between lives, as in Thrust
    for (const e of this.enemies) e.reset()
    this.guardian?.reset()
    for (const f of this.fuelCells) f.reset()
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
      case 'title': {
        const left = input.consume('ArrowLeft') || input.consume('KeyA')
        const right = input.consume('ArrowRight') || input.consume('KeyD')
        if (left || right) {
          const n = DIFFICULTIES.length
          this.difficulty = (this.difficulty + (right ? 1 : -1) + n) % n
          this.difficultyFlash = 1
          sfx.ui()
          saveDifficulty(this.difficulty)
          applyDifficulty(this.difficulty)
        }
        // ↑ ↓ picks the starting cavern (practice, if it isn't the first)
        const up = input.consume('ArrowUp') || input.consume('KeyW')
        const down = input.consume('ArrowDown') || input.consume('KeyS')
        if (up || down) {
          const n = LEVELS.length
          this.startLevel = (this.startLevel + (down ? 1 : -1) + n) % n
          sfx.ui()
          this.loadLevelIndex(this.startLevel) // the title drifts through it
          this.resetPositions()
        }
        if (input.consume('Space') || input.consume('Enter')) this.newGame()
        return
      }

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
            this.recordScore()
            this.setState('gameover')
          }
        }
        break

      case 'complete':
        this.stepWorld(dt, false)
        if (
          this.stateTime > 2 &&
          (input.consume('Space') || input.consume('Enter'))
        ) {
          if (this.isLastLevel) this.setState('victory')
          else this.nextLevel()
        }
        break

      case 'victory':
        if (
          this.stateTime > 3 &&
          (input.consume('Space') || input.consume('Enter'))
        ) {
          this.loadLevelIndex(this.startLevel)
          this.resetPositions()
          this.setState('title')
        }
        break

      case 'gameover':
        this.stepWorld(dt, false)
        if (
          this.stateTime > 1 &&
          (input.consume('Space') || input.consume('Enter'))
        ) {
          this.loadLevelIndex(this.startLevel)
          this.resetPositions()
          this.setState('title')
        }
        break
    }

    this.particles.update(dt)
    this.shockwaves.update(dt)
    this.banner.t = Math.max(0, this.banner.t - dt)
    this.flash = Math.max(0, this.flash - dt * 1.6)
    this.fade = Math.max(0, this.fade - dt * 2.5)
    this.camera.update(dt, this.ship)
  }

  stepWorld(dt, controllable) {
    const { ship, level } = this
    const g = this.gravity

    if (ship.alive) {
      if (this.mooring.active) {
        this.updateMooring(dt)
      } else {
        ship.update(dt, controllable ? input : NO_INPUT, level, g)
        if (ship.thrusting) this.emitThrust()
      }
      this.updateWeapons(dt, controllable)
    }

    if (ship.pinned) this.holdShip()

    if (ship.alive) this.collideShip()

    this.updateTurrets(dt)
    this.updateGuardian(dt)
    this.updateEscape(dt)
    this.updateHeartbeat()
    this.updateFuel(dt)
    this.bullets.update(dt, level, (b, hit) => this.bulletHitWall(b, hit))
    this.resolveBullets()
  }

  // ---------------------------------------------------------------- mooring

  holdShip(dt = 0) {
    const { ship } = this
    const { x, y } = this.level.spawn
    ship.vx = 0
    ship.vy = 0
    ship.thrusting = false
    if (this.state === 'complete') {
      // docking: the beams draw the ship smoothly into the bay
      const k = 1 - Math.exp(-4 * dt)
      ship.x += (x - ship.x) * k
      ship.y += (y - ship.y) * k
      let da = -Math.PI / 2 - ship.angle
      da = Math.atan2(Math.sin(da), Math.cos(da))
      ship.angle += da * k
      return
    }
    ship.x = x
    ship.y = y
    ship.angle = -Math.PI / 2
  }

  updateMooring(dt) {
    const m = this.mooring
    m.timer += dt
    this.holdShip(dt)
    if (m.timer >= m.hold && this.state === 'play') this.releaseMooring()
  }

  releaseMooring() {
    sfx.release()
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

  // ---------------------------------------------------------------- weapons

  updateWeapons(dt, controllable) {
    const { ship } = this
    const w = this.weapon
    w.cooldown -= dt

    const canFire = controllable && !this.mooring.active
    // a tap so quick it began and ended between physics steps still counts
    // only read taps when you can fire, so menus and the results screen still get Space
    const tapped = canFire && (input.consume('Space') || input.consume('KeyZ'))
    if (canFire && tapped && !input.fire && w.hold === 0) {
      if (w.cooldown <= 0) {
        this.fireShot()
        w.cooldown = CONFIG.fireCooldown
      }
    } else if (canFire && input.fire) {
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
    const { ship } = this
    const n = this.nose()
    const s = CONFIG.shotSpeed
    this.bullets.spawn(n.x, n.y, ship.vx + n.cx * s, ship.vy + n.cy * s, {
      kind: 'shot',
      r: 2,
      damage: 1,
      life: 1.1,
    })
    this.muzzle(n.x, n.y, n.cx, n.cy, 4)
    sfx.shot()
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
    sfx.beam(charge)
  }

  bulletHitWall(b, hit) {
    sfx.tick()
    if (b.kind === 'beam') {
      for (let i = 0; i < 2 + Math.round(b.charge * 3); i++) {
        this.sparks(hit.x, hit.y, hit.nx, hit.ny, '#bff6ff')
      }
      this.camera.shake(1 + b.charge * 4)
    } else {
      this.sparks(hit.x, hit.y, hit.nx, hit.ny, '#9ff6ff', 5)
    }
  }

  // ---------------------------------------------------------------- enemies

  updateTurrets(dt) {
    const active = this.state === 'play' && !this.mooring.active
    if (active) this.grace = Math.max(0, this.grace - dt)
    const armed = active && this.grace <= 0
    for (const t of this.enemies) {
      if (!t.update(dt, this.ship, this.level, active, armed)) continue
      const m = t.muzzle()
      sfx.enemyShot()
      const s = t.shotSpeed
      this.bullets.spawn(m.x, m.y, Math.cos(t.aim) * s, Math.sin(t.aim) * s, {
        kind: 'shot',
        r: 3,
        damage: 1,
        life: 3,
        enemy: true,
      })
      for (let i = 0; i < 4; i++) {
        const a = t.aim + (Math.random() - 0.5) * 0.8
        const v = 40 + Math.random() * 80
        this.particles.spawn(
          m.x,
          m.y,
          Math.cos(a) * v,
          Math.sin(a) * v,
          0.2,
          '#ff5a4a',
          1.4,
          0,
          4,
        )
      }
    }
  }

  damageTurret(t, amount) {
    if (t.dead) return
    sfx.enemyHit()
    t.hp -= amount
    t.flash = 1
    if (t.hp <= 0) this.destroyTurret(t)
  }

  destroyTurret(t) {
    sfx.explode(t.r > 10 ? 1 : 0.7)
    t.dead = true
    this.score += t.score
    const colours = ['#ff5a4a', '#ff3020', '#ffffff', '#8fa5ae', '#bff6ff']
    for (let i = 0; i < 70; i++) {
      const a = t.base + (Math.random() - 0.5) * 2.6
      const v = 40 + Math.random() * 220
      this.particles.spawn(
        t.cx,
        t.cy,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.4 + Math.random() * 0.8,
        colours[(Math.random() * colours.length) | 0],
        1.4 + Math.random() * 1.8,
        this.gravity * 0.6,
        1,
      )
    }
    this.camera.shake(6)
  }

  /** Bullet-vs-entity hits, after bullets have moved. */
  resolveBullets() {
    const { ship } = this
    const pool = this.bullets.pool

    for (const b of pool) {
      if (!b.alive) continue

      if (b.enemy) {
        if (
          ship.alive &&
          Math.hypot(b.x - ship.x, b.y - ship.y) < CONFIG.shipRadius + b.r
        ) {
          b.alive = false
          if (ship.shield) {
            this.sparks(b.x, b.y, b.x - ship.x, b.y - ship.y, '#9ff6ff', 8)
            sfx.deflect()
          } else {
            this.hitShip(b)
          }
        }
        continue
      }

      // player fire vs the guardian
      if (this.hitGuardian(b)) continue

      // player fire vs the reactor heart
      const re = this.reactor
      if (re && !re.destroyed) {
        const warded = this.guardian && !this.guardian.dead
        const reach = warded ? re.r * 2 : re.r
        if (Math.hypot(b.x - re.x, b.y - re.y) < reach + b.r) {
          b.alive = false
          re.flash = 1
          if (warded) {
            re.hint = 2.5
            re.hintText = `${this.guardian.name} WARDS THE HEART`
            this.sparks(b.x, b.y, b.x - re.x, b.y - re.y, '#bff6ff', 8)
          } else if (b.hits.includes(999)) {
            // spent on the guardian: it can't also overload the heart
            this.sparks(b.x, b.y, b.x - re.x, b.y - re.y, '#bff6ff', 8)
          } else if (b.kind === 'beam' && b.charge >= 0.98) {
            this.overload()
          } else {
            re.hint = 2.5
            re.hintText = 'FULL CHARGE REQUIRED'
            this.sparks(b.x, b.y, b.x - re.x, b.y - re.y, '#ff7a6a', 6)
          }
          continue
        }
      }

      // player fire vs turrets and limpets
      for (const t of this.enemies) {
        if (t.dead || b.hits.includes(t.id)) continue
        if (Math.hypot(b.x - t.cx, b.y - t.cy) > t.r + b.r) continue
        this.damageTurret(t, b.damage)
        this.sparks(
          b.x,
          b.y,
          -b.vx,
          -b.vy,
          '#ff7a6a',
          b.kind === 'beam' ? 14 : 5,
        )
        if (b.pierce) {
          b.hits.push(t.id)
        } else {
          b.alive = false
          break
        }
      }

      // a charged beam swallows enemy shots in its path
      if (b.alive && b.kind === 'beam') {
        for (const e of pool) {
          if (!e.alive || !e.enemy) continue
          if (Math.hypot(e.x - b.x, e.y - b.y) < b.r * 1.6 + e.r) {
            e.alive = false
            this.sparks(e.x, e.y, e.vx, e.vy, '#bff6ff', 4)
          }
        }
      }
    }

    // the heart is solid: touching it is like touching rock
    const re = this.reactor
    if (ship.alive && re && !re.destroyed) {
      const dx = ship.x - re.x
      const dy = ship.y - re.y
      const d = Math.hypot(dx, dy)
      if (d < re.r + CONFIG.shipRadius) {
        if (!ship.shield) {
          this.killShip()
          return
        }
        const push = re.r + CONFIG.shipRadius - d
        ship.x += (dx / d) * push
        ship.y += (dy / d) * push
        const vn = (ship.vx * dx + ship.vy * dy) / d
        if (vn < 0) {
          ship.vx -= (1 + CONFIG.restitution) * vn * (dx / d)
          ship.vy -= (1 + CONFIG.restitution) * vn * (dy / d)
        }
      }
    }

    // the guardian's body is as deadly as rock
    const gd = this.guardian
    if (ship.alive && gd && !gd.dead) {
      const dx = ship.x - gd.x
      const dy = ship.y - gd.y
      const d = Math.hypot(dx, dy) || 1
      const min = gd.ringR + 6 + CONFIG.shipRadius
      if (d < min) {
        if (!ship.shield) {
          this.killShip()
          return
        }
        ship.x += (dx / d) * (min - d)
        ship.y += (dy / d) * (min - d)
        const vn = (ship.vx * dx + ship.vy * dy) / d
        if (vn < 0) {
          ship.vx -= (1 + CONFIG.restitution) * vn * (dx / d)
          ship.vy -= (1 + CONFIG.restitution) * vn * (dy / d)
        }
      }
    }

    // flying into a turret is as fatal as flying into rock
    if (ship.alive) {
      for (const t of this.enemies) {
        if (t.dead) continue
        const dx = ship.x - t.cx
        const dy = ship.y - t.cy
        const d = Math.hypot(dx, dy)
        if (d >= t.r + CONFIG.shipRadius) continue
        if (!ship.shield) {
          this.killShip()
          return
        }
        const push = t.r + CONFIG.shipRadius - d
        ship.x += (dx / d) * push
        ship.y += (dy / d) * push
        const vn = (ship.vx * dx + ship.vy * dy) / d
        if (vn < 0) {
          ship.vx -= (1 + CONFIG.restitution) * vn * (dx / d)
          ship.vy -= (1 + CONFIG.restitution) * vn * (dy / d)
        }
      }
    }
  }

  /** A turret shot strikes the hull: drain the shields, or destroy the ship if they're gone. */
  hitShip(b) {
    const { ship } = this
    if (ship.invuln > 0) return
    if (ship.shields <= 0) {
      this.killShip()
      return
    }
    ship.shields = Math.max(0, ship.shields - CONFIG.shieldHit)
    ship.invuln = CONFIG.hitInvuln
    sfx.hullHit()

    // a small shove in the direction of the shot
    const sp = Math.hypot(b.vx, b.vy) || 1
    ship.vx += (b.vx / sp) * 40
    ship.vy += (b.vy / sp) * 40

    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2
      const v = 40 + Math.random() * 120
      this.particles.spawn(
        ship.x,
        ship.y,
        ship.vx + Math.cos(a) * v,
        ship.vy + Math.sin(a) * v,
        0.25 + Math.random() * 0.3,
        Math.random() < 0.5 ? '#ffffff' : '#ff7a6a',
        1.5,
        0,
        3,
      )
    }
    this.camera.shake(ship.shields <= 0 ? 7 : 4)
  }

  // ------------------------------------------------------------------- fuel

  updateFuel(dt) {
    const { ship } = this
    for (const f of this.fuelCells) {
      if (!f.update(dt, ship)) continue
      ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.fuelCellAmount)
      this.score += 100
      sfx.fuel()
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 30 + Math.random() * 90
        this.particles.spawn(
          ship.x,
          ship.y,
          ship.vx + Math.cos(a) * v,
          ship.vy + Math.sin(a) * v,
          0.4 + Math.random() * 0.3,
          Math.random() < 0.5 ? '#6dff8a' : '#ffffff',
          1.5,
          0,
          3,
        )
      }
    }
  }

  // ------------------------------------------------------------- collisions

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

  // --------------------------------------------------------------- guardian

  showBanner(text, sub = '', time = 3) {
    this.banner.text = text
    this.banner.sub = sub
    this.banner.t = time
    this.banner.max = time
  }

  updateGuardian(dt) {
    const gd = this.guardian
    if (!gd) return
    const armed =
      this.state === 'play' && !this.mooring.active && this.grace <= 0
    const s = CONFIG.guardianShotSpeed
    const ev = gd.update(dt, this.ship, armed, (a) => {
      const r = gd.ringR + 8
      sfx.guardianShot()
      this.bullets.spawn(
        gd.x + Math.cos(a) * r,
        gd.y + Math.sin(a) * r,
        Math.cos(a) * s,
        Math.sin(a) * s,
        { kind: 'shot', r: 3.5, damage: 1, life: 4, enemy: true },
      )
    })
    if (ev === 'wake') {
      sfx.wake()
      this.showBanner(`${gd.name} WAKES`, 'find the gaps in its armour')
      this.shockwaves.add(gd.x, gd.y, 140, 0.7, '#ff5a4a')
      this.camera.shake(5)
    }
  }

  /** Returns true if the bullet was stopped by the guardian. */
  hitGuardian(b) {
    const gd = this.guardian
    if (!gd || gd.dead) return false
    const dx = b.x - gd.x
    const dy = b.y - gd.y
    const d = Math.hypot(dx, dy)

    // the core: the only place it can be hurt
    if (d < gd.coreR + b.r) {
      if (b.hits.includes(gd.id)) return false
      gd.hp -= b.damage
      sfx.enemyHit()
      if (!gd.awake) sfx.wake()
      gd.flash = 1
      if (!gd.awake) {
        gd.awake = true
        gd.wakeT = 0
        this.showBanner(`${gd.name} WAKES`, 'find the gaps in its armour')
      }
      this.sparks(b.x, b.y, -b.vx, -b.vy, '#ffffff', b.kind === 'beam' ? 18 : 6)
      if (gd.hp <= 0) this.destroyGuardian()
      if (b.pierce) {
        b.hits.push(gd.id)
        return false
      }
      b.alive = false
      return true
    }

    // the armour ring: tap shots glance off the plates, beams punch through
    if (Math.abs(d - gd.ringR) < 5 + b.r && b.kind !== 'beam') {
      if (gd.plateAt(Math.atan2(dy, dx))) {
        b.alive = false
        this.sparks(b.x, b.y, dx, dy, '#8fa5ae', 4)
        sfx.armour()
        return true
      }
    }
    return false
  }

  destroyGuardian() {
    sfx.bigExplode()
    this.flash = 0.8
    const gd = this.guardian
    gd.dead = true
    this.score += 2500
    const colours = ['#ffffff', '#ff5a4a', '#ff3020', '#8fa5ae', '#bff6ff']
    for (let i = 0; i < 220; i++) {
      const a = Math.random() * Math.PI * 2
      const v = 50 + Math.random() * 320
      this.particles.spawn(
        gd.x,
        gd.y,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.6 + Math.random() * 1.2,
        colours[(Math.random() * colours.length) | 0],
        1.5 + Math.random() * 2.5,
        this.gravity * 0.5,
        0.9,
      )
    }
    this.shockwaves.add(gd.x, gd.y, 320, 1, '#ffffff')
    const re = this.reactor
    if (re) this.shockwaves.add(re.x, re.y, 120, 0.8, '#bff6ff')
    this.camera.shake(16)
    this.showBanner(
      'THE WARD IS BROKEN',
      'overload the heart with a full charge',
    )
  }

  // ------------------------------------------------------------------ audio

  /** The reactor's lub-dub, heard more loudly the closer you fly. */
  updateHeartbeat() {
    const re = this.reactor
    if (!re || re.destroyed || this.state !== 'play') {
      this.prevBeat = null
      return
    }
    const ph = (this.time * 1.1) % 1 // same rhythm as the drawn heart
    const prev = this.prevBeat ?? ph
    this.prevBeat = ph
    const d = Math.hypot(this.ship.x - re.x, this.ship.y - re.y)
    const vol = Math.max(0, 1 - d / 1100)
    if (prev < 0.1 && ph >= 0.1) sfx.heartbeat(vol, false)
    if (prev < 0.28 && ph >= 0.28) sfx.heartbeat(vol, true)
  }

  /** Called once per rendered frame: mute key and the continuous sounds. */
  updateAudio() {
    if (input.consume('KeyM')) sfx.toggleMute()
    const live =
      this.state === 'play' && this.ship.alive && !this.mooring.active
    const c = this.collapse
    sfx.updateLoops({
      thrust: live && this.ship.thrusting,
      shield: live && this.ship.shield,
      charge: live ? this.ship.charge : 0,
      tractor: live && this.fuelCells.some((f) => f.beamed && !f.taken),
      rumble:
        c.active && this.state !== 'paused'
          ? 0.4 + 0.6 * (1 - c.time / c.total)
          : 0,
      drone: this.state !== 'title' && this.state !== 'paused',
    })
  }

  // ---------------------------------------------------- reactor + escape

  overload() {
    sfx.overload()
    this.flash = 1
    this.lastSec = Math.ceil(this.escapeTime)
    const re = this.reactor
    re.destroyed = true
    re.hint = 0
    this.score += 1000

    const colours = [
      '#ffffff',
      '#ffd8d0',
      '#ff5a4a',
      '#ff3020',
      '#8fa5ae',
      '#bff6ff',
    ]
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2
      const v = 60 + Math.random() * 380
      this.particles.spawn(
        re.x + Math.cos(a) * re.r * 0.5,
        re.y + Math.sin(a) * re.r * 0.5,
        Math.cos(a) * v,
        Math.sin(a) * v,
        0.6 + Math.random() * 1.4,
        colours[(Math.random() * colours.length) | 0],
        1.5 + Math.random() * 2.5,
        this.gravity * 0.4,
        0.9,
      )
    }
    this.shockwaves.add(re.x, re.y, 420, 1.1, '#ffffff')
    this.shockwaves.add(re.x, re.y, 260, 0.8, '#ff5a4a')
    this.camera.shake(22)

    // the collapse starts below the heart and reaches the bay roof at zero
    const bay = this.level.bay
    const endY = bay ? bay.top : this.level.bounds.minY
    this.collapse.start(re.y + 240, endY, this.escapeTime)
  }

  updateEscape(dt) {
    this.reactor?.update(dt)
    const c = this.collapse
    if (!c.active) return
    c.update(dt)
    const sec = Math.ceil(c.time)
    if (sec !== this.lastSec) {
      if (this.state === 'play') sfx.countdown(sec <= 10)
      this.lastSec = sec
    }
    const { ship } = this

    // the cavern shakes and sheds debris the whole way up
    this.camera.shake(1.2 + (1 - c.time / c.total) * 1.8)
    if (Math.random() < 0.5) {
      const x = this.camera.x + (Math.random() - 0.5) * 1400
      const y = this.camera.y - 420
      this.particles.spawn(
        x,
        y,
        (Math.random() - 0.5) * 20,
        40 + Math.random() * 60,
        2.5,
        Math.random() < 0.7 ? '#8fa5ae' : '#ff7a6a',
        1.5 + Math.random() * 2,
        this.gravity * 1.5,
        0,
      )
    }

    if (!ship.alive || this.state !== 'play') return

    // caught by the front, or out of time
    if (ship.y + CONFIG.shipRadius > c.y || c.time <= 0) {
      this.killShip()
      return
    }

    // back inside the bay, slowly enough: the beams take you
    const bay = this.level.bay
    if (bay && !this.mooring.active) {
      const inside =
        Math.abs(ship.x - bay.x) < bay.half - 4 &&
        ship.y < bay.y + 60 &&
        ship.y > bay.top
      if (inside && Math.hypot(ship.vx, ship.vy) < CONFIG.dockSpeed) this.dock()
    }
  }

  dock() {
    sfx.dock()
    const { ship } = this
    const c = this.collapse
    c.active = false
    this.mooring.active = true
    this.mooring.timer = 0
    this.mooring.hold = Infinity
    ship.pinned = true
    ship.thrusting = false
    ship.charge = 0
    this.weapon.hold = 0

    const timeBonus = Math.ceil(c.time) * 50
    const shieldBonus = Math.round(ship.shields) * 10
    const fuelBonus = Math.round(ship.fuel)
    this.result = { timeBonus, shieldBonus, fuelBonus, before: this.score }
    this.score += timeBonus + shieldBonus + fuelBonus
    this.camera.shake(3)
    const before = this.lives
    this.lives = Math.min(5, this.lives + 1) // a ship for every cavern cleared
    this.result.ship = this.lives > before
    this.recordScore()
    this.setState('complete')
  }

  killShip() {
    sfx.shipExplode()
    this.flash = Math.max(this.flash, 0.35)
    const { ship } = this
    ship.alive = false
    ship.thrusting = false
    ship.shield = false
    ship.charge = 0
    this.weapon.hold = 0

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

  // -------------------------------------------------------------- particles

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
