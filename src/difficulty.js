import { CONFIG } from './config.js'

// Chosen on the title screen. Each level sets how many segments the shields
// bar has; with the bar empty, one more hit destroys the ship.
export const DIFFICULTIES = [
  { name: 'VERY EASY', segments: 16 },
  { name: 'EASY', segments: 8 },
  { name: 'NORMAL', segments: 4 },
  { name: 'HARD', segments: 2 },
]

const KEY = 'aornos.difficulty'
const DEFAULT = 2 // NORMAL

export function loadDifficulty() {
  try {
    const i = parseInt(localStorage.getItem(KEY), 10)
    if (i >= 0 && i < DIFFICULTIES.length) return i
  } catch {
    /* storage unavailable: use the default */
  }
  return DEFAULT
}

export function saveDifficulty(i) {
  try {
    localStorage.setItem(KEY, String(i))
  } catch {
    /* ignore */
  }
}

/** Set the per-hit shield damage so the bar has the chosen number of segments. */
export function applyDifficulty(i) {
  CONFIG.shieldHit = CONFIG.shieldMax / DIFFICULTIES[i].segments
}
