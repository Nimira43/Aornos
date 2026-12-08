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
