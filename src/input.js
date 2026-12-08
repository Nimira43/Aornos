const held = new Set()
const pressed = new Set()

const BLOCK = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'ShiftLeft',
  'ShiftRight',
])

window.addEventListener('keydown', (e) => {
  if (!held.has(e.code)) pressed.add(e.code)
  held.add(e.code)
  if (BLOCK.has(e.code)) e.preventDefault()
})

window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('blur', () => held.clear())

export const input = {
  get left() {
    return held.has('ArrowLeft') || held.has('KeyA')
  },
  get right() {
    return held.has('ArrowRight') || held.has('KeyD')
  },
  get thrust() {
    return held.has('ArrowUp') || held.has('KeyW')
  },
  get shield() {
    return held.has('ShiftLeft') || held.has('ShiftRight')
  },
  get fire() {
    return held.has('Space') || held.has('KeyZ')
  },

  /** True once per key press. */
  consume(code) {
    if (pressed.has(code)) {
      pressed.delete(code)
      return true
    }
    return false
  },

  clearPressed() {
    pressed.clear()
  },
  endFrame() {
    pressed.clear()
  },
}

export const NO_INPUT = {
  left: false,
  right: false,
  thrust: false,
  shield: false,
  fire: false,
}
