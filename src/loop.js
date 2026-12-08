// Fixed-timestep loop: physics always runs at 120 Hz, whatever the display rate.
export function startLoop(update, render, endFrame, step = 1 / 120) {
  let acc = 0
  let last = performance.now()

  function frame(now) {
    acc += Math.min((now - last) / 1000, 0.25) // avoid a spiral after a tab switch
    last = now

    let steps = 0
    while (acc >= step) {
      update(step)
      acc -= step
      steps++
    }

    render(acc / step)
    if (steps > 0) endFrame() // only drop key presses once an update has seen them
    requestAnimationFrame(frame)
  }

  requestAnimationFrame(frame)
}
