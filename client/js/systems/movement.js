import { angleBetween, ease } from '../utils/math.js';
import { advanceSwing, requestSwing } from './combat.js';

const SPEED = 3.4;              // units per second
const PICKUP = 9;               // how quickly a duck reaches full speed, or stops
const TURN = 9;                 // how quickly it turns while walking
const SWING_TURN = 22;          // ...and while swinging
const GRAVITY = 20;             // how quickly a duck picks up speed as it falls
const TUMBLE = 5;               // speed it moves away from the platform while falling
const SPACE = { side: -.32, front: .1, radius: 1.27 };   // circle around a duck and its bat

export function createPlayer() {
  return {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    heading: .35,               // direction it faces, in radians; 0 is toward the camera
    walk: 0,                    // 0 standing, 1 full speed
    swingTime: null,            // seconds into the current swing, or null
    aim: 0,                     // direction of the current swing
    nextAim: null,              // direction of a swing waiting to start, or null
    here: true,                 // false once it has puffed away
  };
}

// input is { x, z, swing }: the direction to walk, and a heading to swing at or null.
// ground is { edge, cliff }: how far it is from the middle to the edge, and if ducks can fall off.
// Returns true on the frame the bat connects.
export function step(player, input, dt, others, ground) {
  if (input.swing !== null) requestSwing(player, input.swing);
  move(player, input, dt);
  if (!isFalling(player)) keepApart(player, others);
  if (ground.cliff) fall(player, ground.edge, dt);
  else stayInside(player, ground.edge);
  return advanceSwing(player, dt);
}

export const isFalling = ({ y }) => y < 0;

function move(p, { x, z }, dt) {
  const length = Math.hypot(x, z) || 1;
  x /= length; z /= length;

  if (p.swingTime !== null) turn(p, p.aim, SWING_TURN, dt);
  else if (x || z) turn(p, Math.atan2(x, z), TURN, dt);

  p.vx += (x * SPEED - p.vx) * ease(PICKUP, dt);
  p.vz += (z * SPEED - p.vz) * ease(PICKUP, dt);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  p.walk = Math.min(1, Math.hypot(p.vx, p.vz) / SPEED);
}

function turn(p, heading, rate, dt) {
  p.heading += angleBetween(p.heading, heading) * ease(rate, dt);
}

function keepApart(p, others) {
  for (const other of others) {
    const mine = spaceAround(p), theirs = spaceAround(other);
    const x = mine.x - theirs.x, z = mine.z - theirs.z, distance = Math.hypot(x, z) || 1;
    const overlap = Math.max(0, SPACE.radius * 2 - distance);
    p.x += x / distance * overlap;
    p.z += z / distance * overlap;
  }
}

function stayInside(p, edge) {
  const overshoot = Math.max(1, Math.hypot(p.x, p.z) / edge);
  p.x /= overshoot;
  p.z /= overshoot;
}

// Once a duck is over the edge there's no way back
function fall(p, edge, dt) {
  const distance = Math.hypot(p.x, p.z);
  if (!isFalling(p) && distance < edge) return;
  p.vx = p.x / distance * TUMBLE;
  p.vz = p.z / distance * TUMBLE;
  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;
}

// The middle of a duck's circle, which sits toward the bat
function spaceAround({ x, z, heading }) {
  const sin = Math.sin(heading), cos = Math.cos(heading);
  return { x: x + SPACE.side * cos + SPACE.front * sin, z: z - SPACE.side * sin + SPACE.front * cos };
}
