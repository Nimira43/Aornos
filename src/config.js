// All the "feel" numbers live here. The tuning panel (` key) edits this object live.
// Units: world pixels, seconds.
export const CONFIG = {
  // Ship
  thrust: 170, // acceleration while thrusting
  rotSpeed: 3.8, // radians per second
  drag: 0.12, // fraction of velocity lost per second
  maxSpeed: 420,
  shipRadius: 9,
  shipMass: 1,
  restitution: 0.45, // shield bounce off walls

  // Orb + tether
  orbMass: 1.6, // heavier than the ship, so it swings you around
  orbRadius: 8,
  orbDrag: 0.05,
  orbRestitution: 0.35,
  orbFriction: 0.85, // tangential velocity kept on wall contact
  tetherLength: 72,
  launchSpeed: 280,
  launchKick: 0.12, // fraction of launch speed pushed back into the ship
  recallAccel: 900,

  // Weapons
  shotSpeed: 520,
  fireCooldown: 0.09, // seconds between tap shots
  chargeDelay: 0.18, // hold longer than this and it becomes a charge
  chargeTime: 1.1, // seconds from empty to full charge
  beamSpeed: 600,
  recoil: 240, // kick from a full-charge beam (scales with charge²)
  orbFireInterval: 0.4, // a launched Orb fires on its own this often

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
  orbContactDps: 8, // the Orb grinds through turrets it touches

  // Tractor beam (Shift: shares the shield key, as in Thrust)
  tractorRange: 90,
  tractorPull: 160,
  fuelCellAmount: 300,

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
