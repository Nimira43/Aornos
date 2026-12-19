// Builds caverns II and III from a compact description, then checks them.
//
//   node tools/build-levels.mjs
//
// A cavern is a winding centre path: points [x, y, halfWidth]. The outline is
// offset either side of it, roughened with seeded jitter, closed with a flat
// roof at the top (where the launch bay hangs) and a rounded floor at the end.
// Guns and fuel are given as rough positions and snapped onto the nearest wall,
// facing into the cavern. Then the checks:
//   - the outline doesn't cross itself and the rocks sit inside it
//   - the reactor, guardian and bay have room around them
//   - a ship can fly from the bay to the reactor (with clearance to spare)
//   - the escape is survivable for a careful pilot (front vs flight time)

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../src/level/levels')

const SPECS = [
  {
    file: '02-the-weeping-halls.json',
    name: 'II · The Weeping Halls',
    gravity: 62,
    escapeTime: 70,
    seed: 7,
    bay: { x: 700, y: 140, width: 90, depth: 200, wall: 22, holdTime: 1.8 },
    path: [
      [700, 0, 260],
      [700, 380, 230],
      [1250, 650, 150],
      [1850, 760, 240],
      [1950, 1200, 140],
      [1550, 1580, 240],
      [950, 1700, 135],
      [520, 2020, 150],
      [700, 2480, 310],
    ],
    rocks: [
      [1880, 790, 60],
      [1620, 1560, 55],
      [560, 2600, 50],
    ],
    turrets: [
      [1880, 720],
      [1890, 1520],
    ],
    limpets: [
      [1810, 1150, 0],
      [2090, 1260, 1.0],
      [1110, 1510, 0],
      [1000, 1830, 0.9],
      [370, 2050, 0.4],
    ],
    fuel: [
      [480, 450],
      [2080, 1000],
      [1450, 1810],
      [1005, 2620],
    ],
    fumes: [
      {
        poly: [
          [1300, 1680],
          [1820, 1680],
          [1820, 1900],
          [1300, 1900],
        ],
        gravityMul: 1.7,
        drain: 20,
      },
      {
        poly: [
          [380, 2620],
          [1050, 2620],
          [1050, 2950],
          [380, 2950],
        ],
        gravityMul: 1.6,
        drain: 15,
      },
    ],
    reactor: { x: 730, y: 2580, r: 24 },
    guardian: {
      x: 690,
      y: 2440,
      name: 'THE ELDER LAMASSU',
      hp: 55,
      rate: 1.15,
    },
  },
  {
    file: '03-the-heart-of-avernus.json',
    name: 'III · The Heart of Avernus',
    gravity: 70,
    escapeTime: 80,
    seed: 23,
    bay: { x: 800, y: 140, width: 90, depth: 200, wall: 22, holdTime: 1.8 },
    path: [
      [800, 0, 240],
      [800, 380, 200],
      [600, 720, 115],
      [620, 1080, 115],
      [1050, 1380, 270],
      [1450, 1720, 115],
      [1320, 2120, 120],
      [860, 2420, 140],
      [820, 2900, 330],
    ],
    rocks: [
      [1080, 1400, 70],
      [640, 2980, 45],
      [1000, 2980, 45],
    ],
    turrets: [
      [1080, 1320],
      [1575, 1915],
    ],
    limpets: [
      [485, 800, 0],
      [735, 950, 1.1],
      [1335, 1850, 0],
      [1545, 1990, 0.8],
      [1200, 2110, 0.4],
      [900, 2290, 0, 1.8],
    ],
    fuel: [
      [1010, 440],
      [1000, 1640],
      [605, 2560],
      [1040, 3110],
    ],
    fumes: [
      {
        poly: [
          [780, 1500],
          [1340, 1500],
          [1340, 1720],
          [780, 1720],
        ],
        gravityMul: 1.8,
        drain: 20,
      },
      {
        poly: [
          [1150, 2000],
          [1500, 2000],
          [1500, 2250],
          [1150, 2250],
        ],
        gravityMul: 1.5,
        drain: 10,
      },
      {
        poly: [
          [430, 3070],
          [1220, 3070],
          [1220, 3400],
          [430, 3400],
        ],
        gravityMul: 1.7,
        drain: 20,
      },
    ],
    reactor: { x: 820, y: 3030, r: 24 },
    guardian: {
      x: 820,
      y: 2860,
      name: 'THE LAMASSU OF AVERNUS',
      hp: 70,
      rate: 1.3,
    },
  },
]

// ---------------------------------------------------------------- geometry

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const norm = (x, y) => {
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

/** Roughened polyline between a and b (endpoints kept exact). */
function rough(a, b, rand, jit = 11, step = 55) {
  const out = []
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(len / step))
  const [nx, ny] = norm(-(b[1] - a[1]), b[0] - a[0])
  for (let i = 1; i < n; i++) {
    const t = i / n
    const j = (rand() * 2 - 1) * jit
    out.push([
      a[0] + (b[0] - a[0]) * t + nx * j,
      a[1] + (b[1] - a[1]) * t + ny * j,
    ])
  }
  return out
}

function outline(spec) {
  const rand = rng(spec.seed)
  const P = spec.path
  const left = []
  const right = []
  for (let i = 0; i < P.length; i++) {
    const [x, y, hw] = P[i]
    const din = i > 0 ? norm(x - P[i - 1][0], y - P[i - 1][1]) : null
    const dout =
      i < P.length - 1 ? norm(P[i + 1][0] - x, P[i + 1][1] - y) : null
    const d =
      din && dout ? norm(din[0] + dout[0], din[1] + dout[1]) : din || dout
    const n = [-d[1], d[0]]
    // widen at bends so the corridor keeps its width round the corner
    const cosHalf =
      din && dout ? Math.max(0.55, d[0] * dout[0] + d[1] * dout[1]) : 1
    const w = hw / cosHalf
    left.push([x + n[0] * w, y + n[1] * w])
    right.push([x - n[0] * w, y - n[1] * w])
  }

  const poly = []
  for (let i = 0; i < left.length; i++) {
    poly.push(left[i])
    if (i < left.length - 1) poly.push(...rough(left[i], left[i + 1], rand))
  }

  // rounded, rough floor at the end of the path
  const last = P[P.length - 1]
  const prev = P[P.length - 2]
  const d = norm(last[0] - prev[0], last[1] - prev[1])
  const n = [-d[1], d[0]]
  const hw = last[2]
  for (let k = 1; k < 8; k++) {
    const a = Math.PI * (k / 8) // sweep from the left wall round to the right
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const r = hw * (1 + (rand() * 2 - 1) * 0.05)
    poly.push([
      last[0] + n[0] * ca * r + d[0] * sa * hw * 0.9,
      last[1] + n[1] * ca * r + d[1] * sa * hw * 0.9,
    ])
  }

  for (let i = right.length - 1; i >= 0; i--) {
    poly.push(right[i])
    if (i > 0) poly.push(...rough(right[i], right[i - 1], rand))
  }
  // the roof between right[0] and left[0] is left flat: the bay hangs there
  return poly.map(([x, y]) => [Math.round(x), Math.round(y)])
}

function rock(cx, cy, r, rand) {
  const pts = []
  const n = 7
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3
    const rr = r * (0.82 + rand() * 0.36)
    pts.push([
      Math.round(cx + Math.cos(a) * rr),
      Math.round(cy + Math.sin(a) * rr),
    ])
  }
  return pts
}

function pip(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i]
    const [bx, by] = poly[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside
  }
  return inside
}

function segsOf(polys) {
  const s = []
  for (const p of polys)
    for (let i = 0; i < p.length; i++) s.push([p[i], p[(i + 1) % p.length]])
  return s
}

function closest(px, py, [a, b]) {
  const abx = b[0] - a[0]
  const aby = b[1] - a[1]
  let t = ((px - a[0]) * abx + (py - a[1]) * aby) / (abx * abx + aby * aby || 1)
  t = Math.max(0, Math.min(1, t))
  return [a[0] + abx * t, a[1] + aby * t]
}

function wallDist(px, py, segs) {
  let best = Infinity
  for (const s of segs) {
    const [cx, cy] = closest(px, py, s)
    best = Math.min(best, Math.hypot(px - cx, py - cy))
  }
  return best
}

function cross(p, q, r, s) {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])
  if (Math.abs(d) < 1e-9) return false
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d
  const u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6
}

// ---------------------------------------------------------------- build + check

function build(spec) {
  const rand = rng(spec.seed * 31 + 5)
  const cave = outline(spec)
  const rocks = spec.rocks.map(([x, y, r]) => rock(x, y, r, rand))
  const walls = [cave, ...rocks]
  const segs = segsOf(walls)
  const open = (x, y) => pip(x, y, cave) && !rocks.some((r) => pip(x, y, r))
  const problems = []

  // 1. outline must not cross itself; rocks must sit inside without touching it
  const cs = segsOf([cave])
  for (let i = 0; i < cs.length; i++) {
    for (let j = i + 2; j < cs.length; j++) {
      if (i === 0 && j === cs.length - 1) continue
      if (cross(cs[i][0], cs[i][1], cs[j][0], cs[j][1]))
        problems.push(`outline crosses itself (edges ${i}, ${j})`)
    }
  }
  spec.rocks.forEach(([x, y, r], i) => {
    if (!pip(x, y, cave)) problems.push(`rock ${i} outside the cavern`)
    else if (wallDist(x, y, segsOf([cave])) < r * 1.2 + 45)
      problems.push(`rock ${i} too close to the cavern wall`)
  })

  // 2. snap guns and fuel onto the nearest wall, facing into the cavern
  const snap = (x, y, off) => {
    let best = null
    for (const s of segs) {
      const [cx, cy] = closest(x, y, s)
      const d = Math.hypot(x - cx, y - cy)
      if (!best || d < best.d) best = { d, cx, cy, s }
    }
    const [a, b] = best.s
    let [nx, ny] = norm(-(b[1] - a[1]), b[0] - a[0])
    if (!open(best.cx + nx * 6, best.cy + ny * 6)) {
      nx = -nx
      ny = -ny
    }
    if (!open(best.cx + nx * 6, best.cy + ny * 6))
      problems.push(`no open side at (${x}, ${y})`)
    if (best.d > 60)
      problems.push(`(${x}, ${y}) is ${Math.round(best.d)}px from any wall`)
    const r3 = (v) => Math.round(v * 1000) / 1000
    return {
      x: Math.round((best.cx + nx * off) * 10) / 10,
      y: Math.round((best.cy + ny * off) * 10) / 10,
      nx: r3(nx),
      ny: r3(ny),
    }
  }
  const turrets = spec.turrets.map(([x, y]) => snap(x, y, 0))
  const limpets = spec.limpets.map(([x, y, offset, gap]) => {
    const l = snap(x, y, 0)
    l.offset = offset
    if (gap) l.gap = gap
    return l
  })
  const fuel = spec.fuel.map(([x, y]) => {
    const { x: fx, y: fy } = snap(x, y, 10)
    return { x: fx, y: fy }
  })

  // 3. room around the set pieces
  const re = spec.reactor
  const gd = spec.guardian
  const b = spec.bay
  {
    const d = wallDist(re.x, re.y, segs)
    if (d < re.r * 2 + 30)
      problems.push(`reactor only ${Math.round(d)}px from rock`)
  }
  for (const sway of [-45, 0, 45]) {
    if (wallDist(gd.x + sway, gd.y, segs) < 34 + 60)
      problems.push(`guardian too close to rock at sway ${sway}`)
  }
  for (const x of [b.x - b.width / 2 - b.wall, b.x + b.width / 2 + b.wall]) {
    if (wallDist(x, b.depth / 2, segs) < 60)
      problems.push('bay pillars too close to the walls')
  }

  // 4. flyable route from the bay to above the reactor
  const cell = 10
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity
  for (const [x, y] of cave) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  const W = Math.ceil((maxX - minX) / cell) + 1
  const H = Math.ceil((maxY - minY) / cell) + 1
  const clear = new Float32Array(W * H)
  const bayPillars = [
    [
      [b.x - b.width / 2 - b.wall, 0],
      [b.x - b.width / 2, 0],
      [b.x - b.width / 2, b.depth],
      [b.x - b.width / 2 - b.wall, b.depth],
    ],
    [
      [b.x + b.width / 2, 0],
      [b.x + b.width / 2 + b.wall, 0],
      [b.x + b.width / 2 + b.wall, b.depth],
      [b.x + b.width / 2, b.depth],
    ],
  ]
  const allSegs = segsOf([...walls, ...bayPillars])
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = minX + i * cell
      const y = minY + j * cell
      clear[j * W + i] =
        open(x, y) && !bayPillars.some((p) => pip(x, y, p))
          ? wallDist(x, y, allSegs)
          : 0
    }
  }
  const route = (need) => {
    const idx = (x, y) =>
      Math.round((y - minY) / cell) * W + Math.round((x - minX) / cell)
    const start = idx(b.x, b.y)
    const goal = idx(re.x, re.y - re.r - 70)
    const prev = new Int32Array(W * H).fill(-1)
    prev[start] = start
    const q = [start]
    while (q.length) {
      const c = q.shift()
      if (c === goal) break
      const ci = c % W
      const cj = (c / W) | 0
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const ni = ci + di
        const nj = cj + dj
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue
        const n = nj * W + ni
        if (prev[n] !== -1 || clear[n] < need) continue
        prev[n] = c
        q.push(n)
      }
    }
    if (prev[goal] === -1) return null
    const pts = []
    for (let c = goal; c !== start; c = prev[c])
      pts.push([minX + (c % W) * cell, minY + ((c / W) | 0) * cell])
    pts.push([b.x, b.y])
    return pts.reverse()
  }
  const tight = route(22)
  const roomy = route(40)
  if (!tight) problems.push('no flyable route from the bay to the reactor')
  if (!roomy)
    problems.push('route needs more than 80px of room somewhere (very tight)')

  // 5. escape: does a careful pilot (100 px/s along the route) stay ahead of the front?
  let worst = Infinity
  if (tight) {
    const startY = re.y + 240
    const speed = startY / spec.escapeTime
    const back = [...tight].reverse() // reactor -> bay
    let s = 0
    for (let i = 0; i < back.length; i++) {
      if (i)
        s += Math.hypot(
          back[i][0] - back[i - 1][0],
          back[i][1] - back[i - 1][1],
        )
      const tShip = s / 100
      const tFront = (startY - back[i][1]) / speed
      worst = Math.min(worst, tFront - tShip)
    }
    if (worst < 6)
      problems.push(`escape too tight: worst margin ${worst.toFixed(1)}s`)
  }

  const data = {
    name: spec.name,
    gravity: spec.gravity,
    escapeTime: spec.escapeTime,
    bay: { ...b, top: 0 },
    walls,
    turrets,
    limpets,
    fuel,
    fumes: spec.fumes,
    reactor: re,
    guardian: gd,
  }
  if (process.argv.includes('--preview')) {
    const pad = 60
    const vb = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`
    const path = (p) => 'M' + p.map(([x, y]) => `${x},${y}`).join('L') + 'Z'
    const dots = (list, col, r) =>
      list
        .map((q) => `<circle cx="${q.x}" cy="${q.y}" r="${r}" fill="${col}"/>`)
        .join('')
    const want = (list, col) =>
      list
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${col}" stroke-width="3"/>`,
        )
        .join('')
    const grid = []
    for (let y = Math.ceil(minY / 200) * 200; y < maxY; y += 200)
      grid.push(
        `<text x="${minX - 50}" y="${y}" font-size="28" fill="#666">${y}</text><line x1="${minX}" x2="${maxX}" y1="${y}" y2="${y}" stroke="#222"/>`,
      )
    for (let x = Math.ceil(minX / 200) * 200; x < maxX; x += 200)
      grid.push(
        `<text x="${x}" y="${minY - 20}" font-size="28" fill="#666">${x}</text><line y1="${minY}" y2="${maxY}" x1="${x}" x2="${x}" stroke="#222"/>`,
      )
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${(maxX - minX + pad * 2) / 4}" height="${(maxY - minY + pad * 2) / 4}"><rect x="${minX - pad}" y="${minY - pad}" width="100%" height="100%" fill="#000"/>${grid.join('')}
      ${spec.fumes.map((f) => `<path d="${path(f.poly)}" fill="#3a5a10"/>`).join('')}
      <path d="${path(cave)}" fill="none" stroke="#ccc" stroke-width="4"/>${rocks.map((r) => `<path d="${path(r)}" fill="#333" stroke="#ccc" stroke-width="4"/>`).join('')}
      ${bayPillars.map((p) => `<path d="${path(p)}" fill="#0aa"/>`).join('')}
      ${tight ? `<polyline points="${tight.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#0ff" stroke-width="3" stroke-dasharray="10 10"/>` : ''}
      ${want(spec.turrets, '#f80')}${want(spec.limpets, '#f0f')}${want(spec.fuel, '#0f0')}
      ${dots(turrets, '#f80', 14)}${dots(limpets, '#f0f', 10)}${dots(fuel, '#0f0', 10)}
      <circle cx="${re.x}" cy="${re.y}" r="${re.r}" fill="#f33"/><circle cx="${gd.x}" cy="${gd.y}" r="40" fill="none" stroke="#f66" stroke-width="6"/></svg>`
    writeFileSync(`/tmp/${spec.file.replace('.json', '.svg')}`, svg)
  }

  return { data, problems, worst, routeLen: tight ? tight.length * cell : 0 }
}

let failed = false
for (const spec of SPECS) {
  const { data, problems, worst, routeLen } = build(spec)
  console.log(`\n${spec.name}`)
  console.log(
    `  outline ${data.walls[0].length} points, ${data.walls.length - 1} rocks, ${data.turrets.length} turrets, ${data.limpets.length} limpets, ${data.fuel.length} fuel`,
  )
  console.log(
    `  route ~${routeLen}px, escape margin for a careful pilot: ${worst.toFixed(1)}s`,
  )
  if (problems.length) {
    failed = true
    for (const p of problems) console.log(`  PROBLEM: ${p}`)
  } else {
    writeFileSync(join(OUT, spec.file), JSON.stringify(data))
    console.log(`  ok -> ${spec.file}`)
  }
}
process.exitCode = failed ? 1 : 0
