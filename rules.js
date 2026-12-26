// The rules of the game: how a duck moves and swings. No graphics or browser
// code in here, so a game server can run exactly the same rules.
const SPEED = 3.4;          // units per second
const EDGE = 13;            // how far from the middle a duck can walk
const SPACE = { side: -.32, front: .1, radius: 1.27 };   // circle around a duck and its bat
const PICKUP = 9;           // how quickly a duck reaches full speed, or stops
const TURN = 9;             // how quickly it turns while walking
const SWING_TURN = 22;      // ...and while swinging
const REACH = 3.1;          // how far away the bat can hit a duck
const REACH_ANGLE = 1.2;    // ...and how far to either side, in radians
const KNOCKBACK = 20;       // speed a hit duck is pushed at
const HIT_TIME = .21;       // seconds into a swing when the bat connects
export const SWING_TIME = .6;
export const HEALTH = 5;     // hits a duck can take

export function createPlayer() {
  return {
    x: 0, z: 0, vx: 0, vz: 0,
    heading: .35,           // direction it faces, in radians; 0 is toward the camera
    walk: 0,                // 0 standing, 1 full speed
    swingTime: null,        // seconds into the current swing, or null
    aim: 0,                 // direction of the current swing
    nextAim: null,          // direction of a swing waiting to start, or null
    health: HEALTH,
  };
}

// How much of the remaining distance to cover this frame, at any frame rate
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// input: { x, z, swing }. x and z are the direction to walk, swing is a heading or null.
// Returns true on the frame the bat connects.
export function step(player, input, dt, others = []) {
  if (input.swing !== null) requestSwing(player, input.swing);
  move(player, input, dt);
  keepApart(player, others);
  return advanceSwing(player, dt);
}

// The direction from one duck to another if the bat can reach it, otherwise null
export function hitDirection(player, other) {
  const x = other.x - player.x, z = other.z - player.z, direction = Math.atan2(x, z);
  const angle = direction - player.heading;
  const inFront = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < REACH_ANGLE;
  return inFront && Math.hypot(x, z) < REACH ? direction : null;
}

export function knockBack(player, direction) {
  player.vx += Math.sin(direction) * KNOCKBACK;
  player.vz += Math.cos(direction) * KNOCKBACK;
}

function requestSwing(p, aim) {
  if (p.swingTime === null) { p.swingTime = 0; p.aim = aim; }
  else if (p.swingTime > HIT_TIME) p.nextAim = aim;     // late in a swing: go again after it
}

function move(p, { x, z }, dt) {
  const length = Math.hypot(x, z) || 1;
  x /= length; z /= length;

  if (p.swingTime !== null) turn(p, p.aim, ease(SWING_TURN, dt));
  else if (x || z) turn(p, Math.atan2(x, z), ease(TURN, dt));

  p.vx += (x * SPEED - p.vx) * ease(PICKUP, dt);
  p.vz += (z * SPEED - p.vz) * ease(PICKUP, dt);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  p.walk = Math.min(1, Math.hypot(p.vx, p.vz) / SPEED);
}

function keepApart(p, others) {
  for (const other of others) {
    const a = spaceAround(p), b = spaceAround(other);
    const x = a.x - b.x, z = a.z - b.z, distance = Math.hypot(x, z) || 1;
    const overlap = SPACE.radius * 2 - distance;
    if (overlap <= 0) continue;
    p.x += x / distance * overlap;
    p.z += z / distance * overlap;
  }
  const overshoot = Math.max(1, Math.hypot(p.x, p.z) / EDGE);
  p.x /= overshoot; p.z /= overshoot;
}

// The middle of that circle. The bat is on the right, so it isn't quite the middle of the duck.
function spaceAround({ x, z, heading }) {
  const sin = Math.sin(heading), cos = Math.cos(heading);
  return { x: x + SPACE.side * cos + SPACE.front * sin, z: z - SPACE.side * sin + SPACE.front * cos };
}

function turn(p, target, amount) {
  const angle = target - p.heading;
  p.heading += Math.atan2(Math.sin(angle), Math.cos(angle)) * amount;   // the short way round
}

function advanceSwing(p, dt) {
  if (p.swingTime === null) return false;
  const before = p.swingTime;
  p.swingTime += dt;
  const connected = before < HIT_TIME && p.swingTime >= HIT_TIME;
  if (p.swingTime >= SWING_TIME) {
    p.swingTime = null;
    if (p.nextAim !== null) { p.swingTime = 0; p.aim = p.nextAim; p.nextAim = null; }
  }
  return connected;
}
