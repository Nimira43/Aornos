// All the "feel" numbers live here. The tuning panel (` key) edits this object live.
// Units: world pixels, seconds.
export const CONFIG = {
  // Ship
  thrust: 170, // acceleration while thrusting
  rotSpeed: 3.8, // radians per second
  drag: 0.12, // fraction of velocity lost per second
  maxSpeed: 420,
  shipRadius: 9,
  restitution: 0.45, // shield bounce off walls

  // Weapons
  shotSpeed: 520,
  fireCooldown: 0.09, // seconds between tap shots
  chargeDelay: 0.18, // hold longer than this and it becomes a charge
  chargeTime: 1.1, // seconds from empty to full charge
  beamSpeed: 600,
  recoil: 240, // kick from a full-charge beam (scales with charge²)

  // Shields: turret hits wear these down. At zero, the next hit is fatal.
  shieldMax: 100,
  shieldHit: 25, // four hits empty the bar, the fifth destroys the ship
  hitInvuln: 0.7, // seconds of grace after a hit, so one volley can't chain-kill you

  // Turrets
  turretHp: 3,
  turretGrace: 4, // seconds after the mooring beams release before any turret may fire
  turretLockTime: 1.2, // a turret must watch you this long before its first shot
  turretRange: 520,
  turretTurn: 2.4, // radians per second
  turretInterval: 1.7, // seconds between shots
  enemyShotSpeed: 230,

  // Limpet guns: fixed direction, fire in a rhythm, sleep until you're near
  limpetHp: 2,
  limpetRange: 420,
  limpetBurst: 3, // shots per burst
  limpetSpacing: 0.2, // seconds between shots in a burst
  limpetGap: 2.4, // pause between bursts
  limpetShotSpeed: 200,

  // Tractor beam (Shift: shares the shield key, as in Thrust)
  tractorRange: 90,
  tractorPull: 160,
  fuelCellAmount: 300,

  // Guardian (the Lamassu)
  guardianHp: 40, // a full beam does 12, a tap shot 1
  guardianWake: 460, // wakes when you come this close
  guardianShotSpeed: 170,

  // Reactor + escape
  escapeTime: 45, // seconds from overload until the collapse reaches the bay
  dockSpeed: 150, // must be slower than this to dock in the bay

  // World
  gravityScale: 1, // multiplies each level's gravity

  // Fuel
  fuelMax: 1000,
  fuelBurnThrust: 22,
  fuelBurnShield: 55,

  // View
  viewHeight: 720, // world pixels visible vertically
}

export const DEFAULTS = { ...CONFIG }
