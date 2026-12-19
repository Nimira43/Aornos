import { CONFIG } from '../config.js'

const SLOTS = 8 // armour ring slots
const GAPS = new Set([0, 4]) // two open slots, opposite each other

// The Lamassu: a biomechanical sentinel that floats above the reactor and
// wards it. Its eye sits in a core ringed by rotating armour plates; tap shots
// must find the gaps, a charged beam punches straight through. It sleeps until
// you come near, and every attack is telegraphed by a glow building in the eye.
export class Guardian {
  constructor({ x, y, name = 'THE LAMASSU', hp, rate = 1 }) {
    this.homeX = x
    this.homeY = y
    this.name = name
    this.baseHp = hp // falls back to CONFIG.guardianHp
    this.rate = rate // >1 attacks more often
    this.coreR = 14
    this.ringR = 34
    this.id = 999 // for piercing-beam hit tracking
    this.reset()
  }

  reset() {
    this.hpMax = this.baseHp ?? CONFIG.guardianHp
    this.hp = this.hpMax
    this.dead = false
    this.deadTime = 0
    this.sleep()
  }

  /** Back to dormant (after the player dies). Damage dealt is kept. */
  sleep() {
    this.awake = false
    this.wakeT = 0
    this.x = this.homeX
    this.y = this.homeY
    this.t = 0
    this.ringA = 0
    this.attackT = 2.2
    this.tele = 0 // 0..1 telegraph glow before an attack
    this.pattern = 0
    this.spiral = 0
    this.spiralT = 0
    this.spiralA = 0
    this.flash = 0
    this.look = Math.PI / 2
  }

  get phase2() {
    return this.hp <= this.hpMax * 0.5
  }

  /** Is there an armour plate at this world angle around the core? */
  plateAt(angle) {
    const slotW = (Math.PI * 2) / SLOTS
    let rel = (angle - this.ringA) % (Math.PI * 2)
    if (rel < 0) rel += Math.PI * 2
    const slot = Math.floor(rel / slotW)
    const f = rel / slotW - slot
    return !GAPS.has(slot) && f > 0.08 && f < 0.92
  }

  /**
   * fire(angle) spawns one shot. Returns 'wake' on the step it wakes.
   * armed: the turret grace period is over.
   */
  update(dt, ship, armed, fire) {
    this.flash = Math.max(0, this.flash - dt * 5)
    if (this.dead) {
      this.deadTime += dt
      return null
    }

    if (!this.awake) {
      this.ringA += 0.25 * dt
      const near =
        ship.alive &&
        Math.hypot(ship.x - this.x, ship.y - this.y) < CONFIG.guardianWake
      if (armed && near) {
        this.awake = true
        this.wakeT = 0
        return 'wake'
      }
      return null
    }

    this.t += dt
    this.wakeT += dt

    // slow sway and bob
    this.x = this.homeX + Math.sin(this.t * 0.5) * 45
    this.y = this.homeY + Math.sin(this.t * 0.9) * 10

    // armour turns faster, and the other way, once it's hurt
    this.ringA += (this.phase2 ? -1.4 : 0.7) * dt

    // the eye follows you
    if (ship.alive) {
      const want = Math.atan2(ship.y - this.y, ship.x - this.x)
      let d = want - this.look
      d = Math.atan2(Math.sin(d), Math.cos(d))
      this.look += d * Math.min(1, dt * 4)
    }

    // the eye opens before it fights
    if (this.wakeT < 1.4 || !ship.alive || !armed) {
      this.tele = 0
      return null
    }

    // spiral in progress
    if (this.spiral > 0) {
      this.spiralT -= dt
      if (this.spiralT <= 0) {
        fire(this.spiralA)
        this.spiralA += 0.5
        this.spiral--
        this.spiralT = 0.09
      }
      return null
    }

    this.attackT -= dt
    this.tele = Math.max(0, Math.min(1, 1 - this.attackT / 0.8))
    if (this.attackT > 0) return null

    const aim = Math.atan2(ship.y - this.y, ship.x - this.x)
    if (this.phase2 && this.pattern % 2 === 1) {
      // a sweeping spiral
      this.spiral = 14
      this.spiralT = 0
      this.spiralA = aim - 1.2
    } else {
      // an aimed fan
      const n = this.phase2 ? 7 : 5
      const spread = this.phase2 ? 0.9 : 0.6
      for (let i = 0; i < n; i++) fire(aim + spread * (i / (n - 1) - 0.5))
    }
    this.pattern++
    this.attackT = (this.phase2 ? 2.6 : 3.2) / this.rate
    this.tele = 0
    return null
  }
}

export const GUARDIAN_SLOTS = SLOTS
export const GUARDIAN_GAPS = GAPS
