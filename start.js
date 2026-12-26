import * as THREE from 'three';
import { createDuck } from './duck3d.js';
import { createPlayer, step } from './rules.js';

const DUCKS = 6;
const SHY = 3;              // ducks walk away when the cursor is closer than this
const random = (min, max) => min + Math.random() * (max - min);

// Ducks wandering around behind the start screen, keeping away from the cursor
export function createWanderers(scene, camera) {
  let cursor = null;        // where it is on screen, from -1 to 1
  const onMove = e => { cursor = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); };
  const onLeave = () => { cursor = null; };
  addEventListener('pointermove', onMove);
  document.documentElement.addEventListener('pointerleave', onLeave);

  // The spot in the meadow under the cursor, measured at the height of a duck's tummy
  const ray = new THREE.Raycaster(), tummies = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1);
  function cursorSpot() {
    if (!cursor) return null;
    ray.setFromCamera(cursor, camera);
    return ray.ray.intersectPlane(tummies, new THREE.Vector3());
  }

  const wanderers = Array.from({ length: DUCKS }, () => {
    const duck = createDuck();
    scene.add(duck.group);
    const player = { ...createPlayer(), ...randomSpot(), heading: random(-3, 3), health: null };
    return { duck, player, goal: null, timeLeft: random(0, 2) };
  });

  function update(dt) {
    const scary = cursorSpot();
    for (const wanderer of wanderers) {
      const { duck, player } = wanderer, rest = wanderers.filter(other => other !== wanderer);
      wanderer.timeLeft -= dt;
      if (wanderer.timeLeft <= 0) {           // stand still for a bit, or walk somewhere new
        wanderer.goal = wanderer.goal ? null : randomSpot();
        wanderer.timeLeft = wanderer.goal ? random(2, 5) : random(.5, 2);
      }
      if (scary && Math.hypot(player.x - scary.x, player.z - scary.z) < SHY) {
        const away = Math.atan2(player.x - scary.x, player.z - scary.z);
        wanderer.goal = { x: player.x + Math.sin(away) * 2, z: player.z + Math.cos(away) * 2 };
        wanderer.timeLeft = 1;
      }
      const x = wanderer.goal ? wanderer.goal.x - player.x : 0;
      const z = wanderer.goal ? wanderer.goal.z - player.z : 0;
      if (Math.hypot(x, z) < .3) wanderer.goal = null;
      const input = wanderer.goal ? { x, z, swing: null } : { x: 0, z: 0, swing: null };
      step(player, input, dt, rest.map(other => other.player));
      duck.show(player, dt, rest.map(other => other.duck));
    }
  }

  function remove() {
    removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    wanderers.forEach(({ duck }) => duck.remove());
  }
  return { update, remove };
}

const randomSpot = () => ({ x: random(-6, 6), z: random(-6, 4) });
