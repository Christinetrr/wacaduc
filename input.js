import * as THREE from 'three';

const HOLD = 200;           // ms: a shorter press swings, a longer one walks
const ARRIVED = .25;        // stop walking this close to the pointer
const DIRECTIONS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};

export function createInput(camera) {
  const keys = new Set();
  let press = null;         // { x, y, time } while the mouse or finger is down
  let tap = null;           // where a quick click landed, until the next read
  let space = false;

  addEventListener('keydown', e => {
    if (e.code === 'Space') space ||= !e.repeat;
    else if (DIRECTIONS[e.code]) keys.add(e.code);
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0) press = { x: e.clientX, y: e.clientY, time: performance.now() };
  });
  addEventListener('pointermove', e => {
    if (e.isPrimary && press) { press.x = e.clientX; press.y = e.clientY; }
  });
  addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (press && !isHeld()) tap = press;
    press = null;
  });
  addEventListener('pointercancel', () => press = null);
  addEventListener('blur', () => { keys.clear(); press = null; });

  const isHeld = () => performance.now() - press.time >= HOLD;

  // From the player to the spot on the ground under a screen position
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  function toGround({ x, y }, player) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
    const spot = ray.ray.intersectPlane(ground, new THREE.Vector3());
    return spot && { x: spot.x - player.x, z: spot.z - player.z };
  }

  function readMove(player) {
    let x = 0, z = 0;
    for (const key of keys) { x += DIRECTIONS[key][0]; z += DIRECTIONS[key][1]; }
    if (!x && !z && press && isHeld()) {
      const way = toGround(press, player);
      if (way && Math.hypot(way.x, way.z) > ARRIVED) return way;
    }
    return { x, z };
  }

  function readSwing(player) {
    const way = tap && toGround(tap, player), swing = tap || space;
    tap = null; space = false;
    if (!swing) return null;
    return way && Math.hypot(way.x, way.z) > ARRIVED ? Math.atan2(way.x, way.z) : player.heading;
  }

  return player => ({ ...readMove(player), swing: readSwing(player) });
}
