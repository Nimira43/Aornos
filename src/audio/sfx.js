// Every sound in Aornos is synthesised live with the Web Audio API: no audio
// files. One-shots (shots, explosions, chimes) are built from short tone and
// noise envelopes; continuous sounds (thrust, deflector, charge, tractor,
// collapse rumble, cave drone) are loops whose volume follows the game.

const MUTE_KEY = 'aornos.muted'
const MASTER = 0.6

class Sfx {
  constructor() {
    this.ctx = null
    this.last = {}
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1'
    } catch {
      this.muted = false
    }
  }

  /** Browsers only allow audio after a user gesture: call this on the first key press. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const c = (this.ctx = new AC())

    // a gentle compressor keeps big explosions from clipping
    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 4
    comp.connect(c.destination)
    this.master = c.createGain()
    this.master.gain.value = this.muted ? 0 : MASTER
    this.master.connect(comp)

    this.white = this.makeNoise(false)
    this.brown = this.makeNoise(true)
    this.initLoops()
  }

  toggleMute() {
    this.muted = !this.muted
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0')
    } catch {
      /* ignore */
    }
    if (this.ctx) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : MASTER,
        this.ctx.currentTime,
        0.02,
      )
    }
  }

  makeNoise(brown) {
    const c = this.ctx
    const len = c.sampleRate * 3
    const buf = c.createBuffer(1, len, c.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (brown) {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.5
      } else {
        d[i] = w
      }
    }
    return buf
  }

  /** Throttle: false if muted, not started, or this sound played < gap seconds ago. */
  ok(name, gap = 0) {
    if (!this.ctx || this.muted) return false
    const now = performance.now()
    if (gap && this.last[name] && now - this.last[name] < gap * 1000)
      return false
    this.last[name] = now
    return true
  }

  // ------------------------------------------------------------ building blocks

  tone({
    type = 'sine',
    f0,
    f1 = f0,
    dur,
    vol = 0.2,
    attack = 0.004,
    delay = 0,
  }) {
    const c = this.ctx
    const t = c.currentTime + delay
    const o = c.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(f0, t)
    if (f1 !== f0)
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  noise({
    dur,
    vol = 0.2,
    type = 'lowpass',
    f0 = 2000,
    f1 = f0,
    q = 0.7,
    delay = 0,
    attack = 0.003,
    brown = false,
  }) {
    const c = this.ctx
    const t = c.currentTime + delay
    const src = c.createBufferSource()
    src.buffer = brown ? this.brown : this.white
    const f = c.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(f0, t)
    if (f1 !== f0)
      f.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(this.master)
    const offset = Math.random() * Math.max(0, 2.9 - dur)
    src.start(t, offset, dur + 0.05)
  }

  // ---------------------------------------------------------------- loops

  initLoops() {
    const c = this.ctx
    const out = (node) => {
      const g = c.createGain()
      g.gain.value = 0
      node.connect(g).connect(this.master)
      return g
    }
    const loopNoise = (buf, type, freq, q = 0.7) => {
      const s = c.createBufferSource()
      s.buffer = buf
      s.loop = true
      const f = c.createBiquadFilter()
      f.type = type
      f.frequency.value = freq
      f.Q.value = q
      s.connect(f)
      s.start()
      return f
    }

    // thrust: a low roar with a little hiss on top
    this.thrustF = loopNoise(this.brown, 'lowpass', 520)
    this.thrustG = out(this.thrustF)
    this.hissG = out(loopNoise(this.white, 'bandpass', 3200, 0.8))

    // deflector: a tremolo hum
    const hum = c.createBiquadFilter()
    hum.type = 'lowpass'
    hum.frequency.value = 700
    for (const f of [98, 147.5]) {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      o.connect(hum)
      o.start()
    }
    const trem = c.createGain()
    trem.gain.value = 0.65
    hum.connect(trem)
    const lfo = c.createOscillator()
    lfo.frequency.value = 7
    const lfoG = c.createGain()
    lfoG.gain.value = 0.35
    lfo.connect(lfoG).connect(trem.gain)
    lfo.start()
    this.shieldG = out(trem)

    // beam charge: a rising, slightly detuned whine
    const chargeMix = c.createGain()
    this.chargeO = [c.createOscillator(), c.createOscillator()]
    this.chargeO[0].type = 'triangle'
    this.chargeO[1].type = 'sine'
    for (const o of this.chargeO) {
      o.frequency.value = 200
      o.connect(chargeMix)
      o.start()
    }
    this.chargeG = out(chargeMix)

    // tractor: a warbling tone
    const to = c.createOscillator()
    to.frequency.value = 420
    const tl = c.createOscillator()
    tl.frequency.value = 9
    const tlg = c.createGain()
    tlg.gain.value = 60
    tl.connect(tlg).connect(to.frequency)
    to.start()
    tl.start()
    this.tractorG = out(to)

    // collapse: deep rumble
    this.rumbleG = out(loopNoise(this.brown, 'lowpass', 110))

    // cave drone: two low sines beating slowly against each other
    const drone = c.createGain()
    for (const f of [55, 55.4, 82.6]) {
      const o = c.createOscillator()
      o.frequency.value = f
      o.connect(drone)
      o.start()
    }
    this.droneG = out(drone)
  }

  /** Called every frame with the current state of the continuous sounds. */
  updateLoops(s) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const set = (g, v, k = 0.04) => g.gain.setTargetAtTime(v, t, k)
    set(this.thrustG, s.thrust ? 0.34 : 0)
    set(this.hissG, s.thrust ? 0.045 : 0)
    this.thrustF.frequency.setTargetAtTime(
      s.thrust ? 520 + Math.random() * 120 : 300,
      t,
      0.05,
    )
    set(this.shieldG, s.shield ? 0.06 : 0, 0.03)
    const ch = s.charge
    const f = 180 + 720 * ch + (ch >= 1 ? Math.sin(t * 40) * 25 : 0)
    this.chargeO[0].frequency.setTargetAtTime(f, t, 0.02)
    this.chargeO[1].frequency.setTargetAtTime(f * 1.012, t, 0.02)
    set(this.chargeG, ch > 0 ? 0.035 + 0.05 * ch : 0, 0.02)
    set(this.tractorG, s.tractor ? 0.05 : 0)
    set(this.rumbleG, s.rumble * 0.55, 0.25)
    set(this.droneG, s.drone ? 0.05 : 0, 0.8)
  }

  // ---------------------------------------------------------------- one-shots

  shot() {
    if (!this.ok('shot', 0.03)) return
    this.tone({ type: 'square', f0: 1100, f1: 380, dur: 0.07, vol: 0.07 })
  }

  beam(charge) {
    if (!this.ok('beam')) return
    this.tone({
      type: 'sawtooth',
      f0: 220 + 600 * charge,
      f1: 60,
      dur: 0.35 + 0.3 * charge,
      vol: 0.18,
    })
    this.noise({
      dur: 0.3 + 0.2 * charge,
      vol: 0.12 + 0.2 * charge,
      f0: 3000,
      f1: 300,
    })
    this.tone({ f0: 95, f1: 35, dur: 0.45, vol: 0.15 + 0.35 * charge })
  }

  enemyShot() {
    if (!this.ok('enemyShot', 0.05)) return
    this.tone({ type: 'triangle', f0: 520, f1: 250, dur: 0.1, vol: 0.06 })
  }

  guardianShot() {
    if (!this.ok('guardianShot', 0.04)) return
    this.tone({ type: 'sawtooth', f0: 320, f1: 150, dur: 0.13, vol: 0.045 })
  }

  tick() {
    if (!this.ok('tick', 0.025)) return
    this.noise({ dur: 0.04, vol: 0.05, type: 'highpass', f0: 4000 })
  }

  deflect() {
    if (!this.ok('deflect', 0.04)) return
    this.tone({ f0: 1500, f1: 900, dur: 0.09, vol: 0.07 })
    this.noise({ dur: 0.05, vol: 0.05, type: 'bandpass', f0: 3000 })
  }

  hullHit() {
    if (!this.ok('hullHit', 0.1)) return
    this.noise({
      dur: 0.25,
      vol: 0.3,
      type: 'bandpass',
      f0: 1300,
      f1: 400,
      q: 1.5,
    })
    this.tone({ type: 'square', f0: 190, f1: 90, dur: 0.22, vol: 0.12 })
  }

  enemyHit() {
    if (!this.ok('enemyHit', 0.04)) return
    this.tone({ type: 'square', f0: 320, f1: 210, dur: 0.05, vol: 0.06 })
  }

  armour() {
    if (!this.ok('armour', 0.04)) return
    this.tone({ type: 'triangle', f0: 2200, f1: 1700, dur: 0.06, vol: 0.05 })
  }

  explode(size = 1) {
    if (!this.ok('explode', 0.05)) return
    this.noise({
      dur: 0.45 + size * 0.5,
      vol: 0.28 + size * 0.12,
      f0: 2400,
      f1: 140,
    })
    this.tone({ f0: 120, f1: 38, dur: 0.5 + size * 0.2, vol: 0.18 * size })
  }

  shipExplode() {
    if (!this.ok('shipExplode', 0.2)) return
    this.noise({ dur: 1.1, vol: 0.4, f0: 3000, f1: 120 })
    this.noise({ dur: 1.8, vol: 0.35, brown: true, f0: 400, f1: 60 })
    this.tone({ f0: 140, f1: 30, dur: 1, vol: 0.3 })
  }

  bigExplode() {
    if (!this.ok('bigExplode', 0.2)) return
    this.noise({ dur: 1.6, vol: 0.45, f0: 3500, f1: 90 })
    this.noise({ dur: 2.4, vol: 0.4, brown: true, f0: 500, f1: 40 })
    this.tone({ f0: 90, f1: 25, dur: 1.8, vol: 0.4 })
    this.tone({ type: 'sawtooth', f0: 600, f1: 80, dur: 0.6, vol: 0.08 })
  }

  overload() {
    if (!this.ok('overload', 0.5)) return
    this.bigExplode()
    this.noise({
      dur: 2.8,
      vol: 0.4,
      brown: true,
      f0: 300,
      f1: 30,
      delay: 0.25,
    })
    this.tone({ f0: 60, f1: 22, dur: 2.5, vol: 0.45, delay: 0.1 })
  }

  fuel() {
    if (!this.ok('fuel', 0.1)) return
    ;[660, 880, 1320].forEach((f, i) =>
      this.tone({ f0: f, dur: 0.14, vol: 0.09, delay: i * 0.07 }),
    )
  }

  release() {
    if (!this.ok('release', 0.2)) return
    this.noise({ dur: 0.07, vol: 0.14, type: 'highpass', f0: 2500 })
    this.tone({ f0: 700, f1: 260, dur: 0.3, vol: 0.08 })
  }

  dock() {
    if (!this.ok('dock', 0.5)) return
    ;[523.3, 659.3, 784, 1046.5].forEach((f, i) =>
      this.tone({
        type: 'triangle',
        f0: f,
        dur: 1.2,
        vol: 0.07,
        attack: 0.02,
        delay: i * 0.12,
      }),
    )
  }

  /** The Lamassu wakes: a deep, opening growl. */
  wake() {
    if (!this.ok('wake', 1)) return
    const c = this.ctx
    const t = c.currentTime
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 6
    f.frequency.setValueAtTime(120, t)
    f.frequency.exponentialRampToValueAtTime(1400, t + 0.9)
    f.frequency.exponentialRampToValueAtTime(200, t + 1.8)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.3)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9)
    for (const fr of [55, 56.5, 82]) {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = fr
      o.connect(f)
      o.start(t)
      o.stop(t + 2)
    }
    f.connect(g).connect(this.master)
  }

  /** One beat of the reactor heart, quieter the further away you are. */
  heartbeat(vol, soft) {
    if (!this.ok(soft ? 'beat2' : 'beat1') || vol < 0.04) return
    const v = vol * (soft ? 0.6 : 1)
    this.tone({ f0: 75, f1: 38, dur: 0.2, vol: 0.38 * v })
    this.noise({ dur: 0.12, vol: 0.12 * v, f0: 220 })
  }

  countdown(urgent) {
    if (!this.ok('countdown', 0.3)) return
    this.tone({ type: 'square', f0: urgent ? 1320 : 880, dur: 0.08, vol: 0.06 })
    if (urgent)
      this.tone({ type: 'square', f0: 1320, dur: 0.08, vol: 0.06, delay: 0.14 })
  }

  ui() {
    if (!this.ok('ui', 0.03)) return
    this.tone({ type: 'triangle', f0: 660, dur: 0.06, vol: 0.07 })
  }

  start() {
    if (!this.ok('start', 0.3)) return
    ;[440, 660, 880].forEach((f, i) =>
      this.tone({
        type: 'triangle',
        f0: f,
        dur: 0.18,
        vol: 0.08,
        delay: i * 0.08,
      }),
    )
  }
}

export const sfx = new Sfx()
