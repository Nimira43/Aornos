// Wall segments bucketed into a uniform grid so each body only tests nearby walls.
export class SegmentGrid {
  constructor(cell = 128) {
    this.cell = cell
    this.cells = new Map()
    this.segs = []
    this.stamp = 0
    this._out = []
  }

  build(polys) {
    const c = this.cell
    for (const poly of polys) {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i]
        const b = poly[(i + 1) % poly.length]
        const s = { ax: a.x, ay: a.y, bx: b.x, by: b.y, mark: 0 }
        this.segs.push(s)

        const x0 = Math.floor(Math.min(a.x, b.x) / c)
        const x1 = Math.floor(Math.max(a.x, b.x) / c)
        const y0 = Math.floor(Math.min(a.y, b.y) / c)
        const y1 = Math.floor(Math.max(a.y, b.y) / c)
        for (let x = x0; x <= x1; x++) {
          for (let y = y0; y <= y1; y++) {
            const key = x + ',' + y
            let arr = this.cells.get(key)
            if (!arr) this.cells.set(key, (arr = []))
            arr.push(s)
          }
        }
      }
    }
  }

  query(x, y, r) {
    const out = this._out
    out.length = 0
    const st = ++this.stamp
    const c = this.cell
    const x0 = Math.floor((x - r) / c)
    const x1 = Math.floor((x + r) / c)
    const y0 = Math.floor((y - r) / c)
    const y1 = Math.floor((y + r) / c)
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const arr = this.cells.get(cx + ',' + cy)
        if (!arr) continue
        for (const s of arr) {
          if (s.mark !== st) {
            s.mark = st
            out.push(s)
          }
        }
      }
    }
    return out
  }
}

/**
 * Deepest contact between a circle and the walls, or null.
 * Returns the push-out normal (nx, ny) and penetration depth.
 */
export function collideCircle(grid, x, y, r) {
  let best = null
  for (const s of grid.query(x, y, r)) {
    const abx = s.bx - s.ax
    const aby = s.by - s.ay
    const len2 = abx * abx + aby * aby || 1e-9
    let t = ((x - s.ax) * abx + (y - s.ay) * aby) / len2
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const px = s.ax + abx * t
    const py = s.ay + aby * t
    const dx = x - px
    const dy = y - py
    const d2 = dx * dx + dy * dy
    if (d2 < r * r) {
      const d = Math.sqrt(d2)
      const depth = r - d
      if (!best || depth > best.depth) {
        let nx, ny
        if (d > 1e-6) {
          nx = dx / d
          ny = dy / d
        } else {
          const l = Math.sqrt(len2)
          nx = -aby / l
          ny = abx / l
        }
        best = { nx, ny, depth }
      }
    }
  }
  return best
}

/**
 * First wall crossed by the line (x0,y0)→(x1,y1), or null. Used for bullets,
 * which move too fast for a simple overlap test against zero-thickness walls.
 * Returns the hit point, t along the line, and the wall normal facing the shot.
 */
export function raycastWalls(grid, x0, y0, x1, y1) {
  const rx = x1 - x0
  const ry = y1 - y0
  const r = Math.hypot(rx, ry) / 2 + 1
  let best = null
  for (const s of grid.query((x0 + x1) / 2, (y0 + y1) / 2, r)) {
    const sx = s.bx - s.ax
    const sy = s.by - s.ay
    const den = rx * sy - ry * sx
    if (Math.abs(den) < 1e-9) continue
    const qx = s.ax - x0
    const qy = s.ay - y0
    const t = (qx * sy - qy * sx) / den
    const u = (qx * ry - qy * rx) / den
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (!best || t < best.t)) {
      let nx = -sy
      let ny = sx
      const l = Math.hypot(nx, ny) || 1
      nx /= l
      ny /= l
      if (nx * rx + ny * ry > 0) {
        nx = -nx
        ny = -ny
      }
      best = { t, x: x0 + rx * t, y: y0 + ry * t, nx, ny }
    }
  }
  return best
}

export function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside
    }
  }
  return inside
}
