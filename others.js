import { createDuck } from './duck3d.js';
import { SWING_TIME, ease, hitDirection } from './rules.js';

const SEND_EVERY = .05;     // seconds
const GLIDE = 14;           // how quickly the other ducks move to their latest position
const JUMP = 4;             // further than this, a duck started again somewhere else

// Sends duck to the server and draws everyone else's.
// Calls onHit with a direction when someone hits you.
export function createOthers(scene, onHit) {
  const others = new Map();               // id -> { duck, shown, latest }
  let socket, sinceSent = 0;
  connect();

  function connect() {
    socket = new WebSocket(location.origin.replace('http', 'ws'));
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if (Array.isArray(message)) receive(message);
      else if (message.hit === 'you') onHit(message.direction);
      else others.get(message.hit)?.duck.hit();
    };
    socket.onclose = () => { receive([]); setTimeout(connect, 1000); };
  }

  function receive(players) {
    const here = new Set();
    for (const [id, x, z, heading, walk, swingTime, health] of players) {
      here.add(id);
      const latest = { x, z, heading, walk, swingTime, health };
      if (others.has(id)) others.get(id).latest = latest;
      else {
        const duck = createDuck();
        scene.add(duck.group);
        others.set(id, { duck, shown: { ...latest }, latest });
      }
    }
    for (const [id, { duck }] of others) {
      if (here.has(id)) continue;
      duck.remove();
      others.delete(id);
    }
  }

  const positions = () => [...others.values()].map(({ shown }) => shown);
  const ducks = () => [...others.values()].map(({ duck }) => duck);

  // Hits every duck the bat can reach
  function whack(player) {
    for (const [id, { duck, shown }] of others) {
      if (shown.health === 0) continue;
      const direction = hitDirection(player, shown);
      if (direction === null) continue;
      duck.hit();
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ hit: id, direction }));
    }
  }

  function update({ x, z, heading, walk, swingTime, health }, dt, myDuck) {
    sinceSent += dt;
    if (sinceSent >= SEND_EVERY && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify([x, z, heading, walk, swingTime, health]));
      sinceSent = 0;
    }
    const everyone = [myDuck, ...ducks()];
    for (const { duck, shown, latest } of others.values()) {
      if (Math.hypot(latest.x - shown.x, latest.z - shown.z) > JUMP) Object.assign(shown, latest);
      const turn = latest.heading - shown.heading, amount = ease(GLIDE, dt);
      shown.x += (latest.x - shown.x) * amount;
      shown.z += (latest.z - shown.z) * amount;
      shown.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * amount;
      shown.walk += (latest.walk - shown.walk) * amount;
      shown.swingTime = latest.swingTime;
      shown.health = latest.health;
      if (latest.swingTime !== null) latest.swingTime = Math.min(SWING_TIME, latest.swingTime + dt);
      duck.show(shown, dt, everyone.filter(other => other !== duck));
    }
  }

  return { positions, ducks, whack, update };
}
