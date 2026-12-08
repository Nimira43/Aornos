import './style.css'
import { input } from './input.js'
import { startLoop } from './loop.js'
import { Game } from './game.js'
import { Renderer } from './render/renderer.js'
import { initTuner } from './tune.js'

async function boot() {
  // Web fonts aren't ready on the first frame; wait so the title doesn't flash a fallback.
  try {
    await Promise.all([
      document.fonts.load('600 64px "Cinzel"'),
      document.fonts.load('16px "Share Tech Mono"'),
      document.fonts.load('24px "VT323"'),
    ])
  } catch {
    /* offline: fall back to system fonts */
  }

  const renderer = new Renderer(document.getElementById('game'))
  const game = new Game()
  initTuner()
  if (import.meta.env.DEV) window.__aornos = game // console access while developing

  startLoop(
    (dt) => game.update(dt),
    () => renderer.render(game),
    () => input.endFrame(),
  )
}

boot()
