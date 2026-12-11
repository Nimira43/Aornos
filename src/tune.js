import { CONFIG, DEFAULTS } from './config.js'

// [key, min, max, step]
const DEFS = [
  ['gravityScale', 0.2, 3, 0.05],
  ['thrust', 50, 400, 5],
  ['rotSpeed', 1, 8, 0.1],
  ['drag', 0, 1, 0.01],
  ['maxSpeed', 150, 700, 10],
  ['shipMass', 0.2, 5, 0.1],
  ['orbMass', 0.2, 6, 0.1],
  ['tetherLength', 30, 160, 1],
  ['restitution', 0, 1, 0.05],
  ['orbRestitution', 0, 1, 0.05],
  ['launchSpeed', 50, 600, 10],
  ['recallAccel', 100, 2000, 50],
  ['shotSpeed', 200, 900, 10],
  ['chargeTime', 0.3, 3, 0.05],
  ['beamSpeed', 200, 1000, 10],
  ['recoil', 0, 600, 10],
  ['turretInterval', 0.4, 4, 0.1],
  ['turretGrace', 0, 10, 0.5],
  ['turretLockTime', 0, 3, 0.1],
  ['shieldHit', 5, 100, 5],
  ['limpetGap', 0.6, 5, 0.1],
  ['limpetShotSpeed', 80, 400, 10],
  ['limpetRange', 150, 800, 10],
  ['enemyShotSpeed', 80, 500, 10],
  ['tractorRange', 40, 200, 5],
]

/** Live tuning panel for the feel numbers. Toggle with the ` key. */
export function initTuner() {
  const panel = document.createElement('div')
  panel.id = 'tuner'
  panel.innerHTML = '<h3>TUNING</h3>'

  const rows = []
  for (const [key, min, max, step] of DEFS) {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = `<label>${key}</label>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${CONFIG[key]}">
      <span class="val">${CONFIG[key]}</span>`
    const slider = row.querySelector('input')
    const val = row.querySelector('.val')
    slider.addEventListener('input', () => {
      CONFIG[key] = parseFloat(slider.value)
      val.textContent = slider.value
    })
    // stop the arrow keys nudging the slider and the ship at the same time
    slider.addEventListener('keydown', (e) => e.preventDefault())
    rows.push({ key, slider, val })
    panel.appendChild(row)
  }

  const buttons = document.createElement('div')
  buttons.className = 'buttons'
  const copy = document.createElement('button')
  copy.textContent = 'Copy values'
  copy.onclick = () => {
    const out = Object.fromEntries(DEFS.map(([k]) => [k, CONFIG[k]]))
    navigator.clipboard?.writeText(JSON.stringify(out, null, 2))
    copy.textContent = 'Copied'
    setTimeout(() => (copy.textContent = 'Copy values'), 1200)
  }
  const reset = document.createElement('button')
  reset.textContent = 'Reset'
  reset.onclick = () => {
    for (const r of rows) {
      CONFIG[r.key] = DEFAULTS[r.key]
      r.slider.value = DEFAULTS[r.key]
      r.val.textContent = DEFAULTS[r.key]
    }
  }
  buttons.append(copy, reset)
  panel.appendChild(buttons)
  document.body.appendChild(panel)

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Backquote') panel.classList.toggle('open')
  })
}
