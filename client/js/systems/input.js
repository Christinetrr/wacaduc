const HOLD = 200;               // ms: a shorter press swings, a longer one walks
const ARRIVED = .25;            // stop walking this close to the pointer
const DIRECTIONS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};

// Returns a function that turns the latest keys, clicks and taps into { x, z, swing }
export function createInput(pick) {
  const keys = new Set();
  let press = null;             // { x, y, time } while the mouse or finger is down
  let tap = null;               // where a quick click landed, until the next read
  let space = false;

  // Buttons and menus shouldn't move the duck
  const isForMenu = e => e.target.closest('button, dialog');
  const isHeld = () => performance.now() - press.time >= HOLD;

  addEventListener('keydown', e => {
    if (isForMenu(e)) return;
    if (e.code === 'Space') space ||= !e.repeat;
    else if (DIRECTIONS[e.code]) keys.add(e.code);
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('pointerdown', e => {
    if (isForMenu(e)) return;
    const spot = { x: e.clientX, y: e.clientY };
    if (!e.isPrimary) tap = spot;               // a second finger swings while the first one walks
    else if (e.button === 0) press = { ...spot, time: performance.now() };
  });
  addEventListener('pointermove', e => {
    if (e.isPrimary && press) Object.assign(press, { x: e.clientX, y: e.clientY });
  });
  addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (press && !isHeld()) tap = press;
    press = null;
  });
  addEventListener('pointercancel', () => { press = null; });
  addEventListener('blur', () => { keys.clear(); press = null; });

  // The way from the player to a spot on the screen, or null if it's already there
  function wayTo({ x, y }, player) {
    const spot = pick(x, y);
    if (!spot) return null;
    const way = { x: spot.x - player.x, z: spot.z - player.z };
    return Math.hypot(way.x, way.z) > ARRIVED ? way : null;
  }

  function readMove(player) {
    let x = 0, z = 0;
    for (const key of keys) { x += DIRECTIONS[key][0]; z += DIRECTIONS[key][1]; }
    const walkToPress = !x && !z && press && isHeld();
    return walkToPress && wayTo(press, player) || { x, z };
  }

  function readSwing(player) {
    const swing = tap || space, way = tap && wayTo(tap, player);
    tap = null;
    space = false;
    if (!swing) return null;
    return way ? Math.atan2(way.x, way.z) : player.heading;
  }

  return player => ({ ...readMove(player), swing: readSwing(player) });
}
