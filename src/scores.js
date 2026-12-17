// Best score per difficulty, kept in the browser.
const KEY = 'aornos.best'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export function bestFor(difficulty) {
  return load()[difficulty] || 0
}

/** Records the score if it beats the best for this difficulty. Returns true if it did. */
export function recordBest(difficulty, score) {
  const all = load()
  if (score <= (all[difficulty] || 0)) return false
  all[difficulty] = score
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    /* ignore */
  }
  return true
}
