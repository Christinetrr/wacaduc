import { createPlayer, step } from '../systems/movement.js';
import { createDuck } from './duck.js';

const DUCKS = 6;
const SHY = 3;                  // ducks walk away when the cursor is closer than this
const TUMMY = 1;                // height of a duck's middle

const random = (min, max) => min + Math.random() * (max - min);
const randomSpot = () => ({ x: random(-6, 6), z: random(-6, 4) });

// Ducks wandering around behind the start screen, keeping away from the cursor
export function createNpcDucks({ scene, pick, edge }) {
  const listeners = new AbortController(), { signal } = listeners;
  let cursor = null;
  addEventListener('pointermove', e => { cursor = { x: e.clientX, y: e.clientY }; }, { signal });
  document.documentElement.addEventListener('pointerleave', () => { cursor = null; }, { signal });

  const npcDucks = Array.from({ length: DUCKS }, () => {
    const duck = createDuck();
    scene.add(duck.group);
    const player = { ...createPlayer(), ...randomSpot(), heading: random(-3, 3), health: null };
    return { duck, player, goal: null, timeLeft: random(0, 2) };
  });

  function update(dt) {
    const scary = cursor && pick(cursor.x, cursor.y, TUMMY);
    for (const npc of npcDucks) {
      const { duck, player } = npc, rest = npcDucks.filter(other => other !== npc);
      chooseGoal(npc, scary, dt);
      const goal = npc.goal ?? player;
      const input = { x: goal.x - player.x, z: goal.z - player.z, swing: null };
      step(player, input, dt, rest.map(other => other.player), edge());
      duck.show(player, dt, rest.map(other => other.duck));
    }
  }

  function remove() {
    listeners.abort();
    npcDucks.forEach(({ duck }) => duck.remove());
  }

  return { update, remove };
}

// Take turns between walking somewhere and standing still, unless something scary is near
function chooseGoal(npc, scary, dt) {
  const { x, z } = npc.player;
  npc.timeLeft -= dt;
  if (npc.timeLeft <= 0) {
    npc.goal = npc.goal ? null : randomSpot();
    npc.timeLeft = npc.goal ? random(2, 5) : random(.5, 2);
  }
  if (scary && Math.hypot(x - scary.x, z - scary.z) < SHY) {
    const away = Math.atan2(x - scary.x, z - scary.z);
    npc.goal = { x: x + Math.sin(away) * 2, z: z + Math.cos(away) * 2 };
    npc.timeLeft = 1;
  }
  const { goal } = npc;
  if (goal && Math.hypot(goal.x - x, goal.z - z) < .3) npc.goal = null;
}
