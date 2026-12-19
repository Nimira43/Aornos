import { SegmentGrid, pointInPoly } from '../physics/collide.js'

const toPts = (poly) => poly.map(([x, y]) => ({ x, y }))

function bboxOf(polys) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity
  for (const poly of polys) {
    for (const p of poly) {
      if (p.x < minX) minX = p.x
      if (p.y < minY) minY = p.y
      if (p.x > maxX) maxX = p.x
      if (p.y > maxY) maxY = p.y
    }
  }
  return { minX, minY, maxX, maxY }
}

/**
 * Level JSON:
 *  walls:  array of closed polygons [[x,y],...]. The first is the cavern outline
 *          (you fly inside it); later ones are rocks inside the cavern.
 *  fumes:  [{ poly, gravityMul, drain }]: toxic zones (heavier gravity, fuel drain)
 *  turrets: [{ x, y, nx, ny }]: wall turrets; (nx, ny) is the wall normal
 *          pointing into the cavern
 *  limpets: [{ x, y, nx, ny, offset?, burst?, gap? }]: fixed-direction guns
 *          that fire in a rhythm; offset staggers neighbouring guns
 *  fuel:   [{ x, y }]: fuel cells for the tractor beam
 *  reactor: { x, y, r }: the heart you overload with a full-charge beam
 *  guardian: { x, y }: the Lamassu; wards the reactor until destroyed
 *  bay:    { x, y, width, depth, wall, top, holdTime }: the launch bay. Two
 *          pillars hang from `top`; the ship is held at (x, y) by mooring beams.
 */
function buildBay(b) {
  const half = b.width / 2
  const wall = b.wall ?? 20
  const top = b.top ?? 0
  const bottom = top + b.depth
  const pillars = [
    [
      { x: b.x - half - wall, y: top },
      { x: b.x - half, y: top },
      { x: b.x - half, y: bottom },
      { x: b.x - half - wall, y: bottom },
    ],
    [
      { x: b.x + half, y: top },
      { x: b.x + half + wall, y: top },
      { x: b.x + half + wall, y: bottom },
      { x: b.x + half, y: bottom },
    ],
  ]
  const bay = {
    x: b.x,
    y: b.y,
    top,
    half,
    holdTime: b.holdTime ?? 1.8,
    // beam emitters: left pillar, right pillar, ceiling
    emitters: [
      { x: b.x - half, y: b.y },
      { x: b.x + half, y: b.y },
      { x: b.x, y: top },
    ],
  }
  return { pillars, bay }
}

export function loadLevel(data) {
  const built = data.bay ? buildBay(data.bay) : null
  const walls = [...data.walls.map(toPts), ...(built ? built.pillars : [])]
  const grid = new SegmentGrid(128)
  grid.build(walls)

  const fumes = (data.fumes || []).map((f) => {
    const poly = toPts(f.poly)
    return {
      poly,
      bbox: bboxOf([poly]),
      gravityMul: f.gravityMul ?? 1,
      drain: f.drain ?? 0,
    }
  })

  return {
    name: data.name,
    gravity: data.gravity,
    bay: built ? built.bay : null,
    spawn: built ? { x: built.bay.x, y: built.bay.y } : { ...data.spawn },
    walls,
    grid,
    fumes,
    turrets: data.turrets || [],
    limpets: data.limpets || [],
    reactor: data.reactor || null,
    guardian: data.guardian || null,
    escapeTime: data.escapeTime ?? null,
    fuel: data.fuel || [],
    bounds: bboxOf(walls),

    fumeAt(x, y) {
      for (const f of fumes) {
        const b = f.bbox
        if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) continue
        if (pointInPoly(x, y, f.poly)) return f
      }
      return null
    },

    gravityMulAt(x, y) {
      const f = this.fumeAt(x, y)
      return f ? f.gravityMul : 1
    },
  }
}
