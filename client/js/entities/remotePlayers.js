import { connect } from '../connection/socket.js';
import { SWING_TIME, hitDirection } from '../systems/combat.js';
import { angleBetween, ease } from '../utils/math.js';
import { createDuck } from './duck.js';

const SEND_EVERY = .05;         // seconds
const GLIDE = 14;               // how quickly the other ducks move to their latest position
const JUMP = 4;                 // further than this, a duck started again somewhere else

// Tells the server about your duck and draws everyone else's.
// Calls onCode with the game's code, and onHit with a direction when someone hits you.
export function createRemotePlayers(scene, { code, onCode, onHit }) {
  const others = new Map();     // id -> { duck, shown, latest }
  let sinceSent = 0;
  const send = connect({
    code,
    onCode,
    onPlayers: receive,
    onHit({ hit, direction }) {
      if (hit === 'you') onHit(direction);
      else others.get(hit)?.duck.hit();
    },
  });

  function receive(players) {
    const gone = new Set(others.keys());
    for (const [id, x, z, heading, walk, swingTime, health, name] of players) {
      const latest = { x, z, heading, walk, swingTime, health };
      gone.delete(id);
      if (!others.has(id)) join(id, latest);
      const other = others.get(id);
      other.latest = latest;
      other.duck.setName(name);
    }
    for (const id of gone) {
      others.get(id).duck.remove();
      others.delete(id);
    }
  }

  function join(id, player) {
    const duck = createDuck();
    scene.add(duck.group);
    others.set(id, { duck, shown: { ...player } });
  }

  // Hits every duck the bat can reach
  function whack(player) {
    for (const [id, { duck, shown }] of others) {
      const direction = hitDirection(player, shown);
      if (direction === null || shown.health === 0) continue;
      duck.hit();
      send({ hit: id, direction });
    }
  }

  function update({ x, z, heading, walk, swingTime, health }, myDuck, dt) {
    sinceSent += dt;
    if (sinceSent >= SEND_EVERY) {
      send([x, z, heading, walk, swingTime, health]);
      sinceSent = 0;
    }
    const everyone = [myDuck, ...ducks()];
    for (const { duck, shown, latest } of others.values()) {
      glide(shown, latest, dt);
      duck.show(shown, dt, everyone.filter(other => other !== duck));
    }
  }

  const players = () => Array.from(others.values(), ({ shown }) => shown).filter(({ health }) => health > 0);
  const ducks = () => Array.from(others.values(), ({ duck }) => duck);
  return { players, ducks, whack, update };
}

// Moves a duck smoothly between updates from the server
function glide(shown, latest, dt) {
  if (Math.hypot(latest.x - shown.x, latest.z - shown.z) > JUMP) Object.assign(shown, latest);
  const amount = ease(GLIDE, dt), { swingTime, health } = latest;
  shown.x += (latest.x - shown.x) * amount;
  shown.z += (latest.z - shown.z) * amount;
  shown.heading += angleBetween(shown.heading, latest.heading) * amount;
  shown.walk += (latest.walk - shown.walk) * amount;
  Object.assign(shown, { swingTime, health });
  if (swingTime !== null) latest.swingTime = Math.min(SWING_TIME, swingTime + dt);
}
