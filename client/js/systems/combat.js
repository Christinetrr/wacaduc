import { angleBetween } from '../utils/math.js';

export const SWING_TIME = .6;   // seconds
export const HEALTH = 5;        // hits a duck can take
const HIT_TIME = .21;           // seconds into a swing when the bat connects
const REACH = 3.1;              // how far away the bat can hit a duck
const REACH_ANGLE = 1.2;        // ...and how far to either side, in radians
const KNOCKBACK = 20;           // speed a hit duck is pushed at

// The direction from one duck to another if the bat can reach it, otherwise null
export function hitDirection(player, other) {
  const x = other.x - player.x, z = other.z - player.z, direction = Math.atan2(x, z);
  const inFront = Math.abs(angleBetween(player.heading, direction)) < REACH_ANGLE;
  return inFront && Math.hypot(x, z) < REACH ? direction : null;
}

export function takeHit(player, direction, damage) {
  player.health -= damage;
  player.vx += Math.sin(direction) * KNOCKBACK;
  player.vz += Math.cos(direction) * KNOCKBACK;
}

export function requestSwing(p, aim) {
  if (p.swingTime === null) Object.assign(p, { swingTime: 0, aim });
  else if (p.swingTime > HIT_TIME) p.nextAim = aim;      // late in a swing: go again after it
}

// Returns true on the frame the bat connects
export function advanceSwing(p, dt) {
  if (p.swingTime === null) return false;
  const before = p.swingTime;
  p.swingTime += dt;
  const connects = before < HIT_TIME && p.swingTime >= HIT_TIME;
  if (p.swingTime >= SWING_TIME) {
    p.swingTime = null;
    if (p.nextAim !== null) Object.assign(p, { swingTime: 0, aim: p.nextAim, nextAim: null });
  }
  return connects;
}
