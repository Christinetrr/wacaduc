import { createDuck } from './duck3d.js';
import { SWING_TIME, ease } from './rules.js';

const SEND_EVERY = .05;     // seconds
const GLIDE = 14;           // how quickly the other ducks move to their latest position

// Sends your duck to the server and draws everyone else's
export function createOthers(scene) {
  const others = new Map();               // id -> { duck, shown, latest }
  let socket, sinceSent = 0;
  connect();

  function connect() {
    socket = new WebSocket(location.origin.replace('http', 'ws'));
    socket.onmessage = event => receive(JSON.parse(event.data));
    socket.onclose = () => { receive([]); setTimeout(connect, 1000); };
  }

  function receive(players) {
    const here = new Set();
    for (const [id, x, z, heading, walk, swingTime] of players) {
      here.add(id);
      const latest = { x, z, heading, walk, swingTime };
      if (others.has(id)) others.get(id).latest = latest;
      else {
        const duck = createDuck();
        scene.add(duck.group);
        others.set(id, { duck, shown: { ...latest }, latest });
      }
    }
    for (const [id, { duck }] of others) {
      if (here.has(id)) continue;
      scene.remove(duck.group);
      duck.group.traverse(part => { part.geometry?.dispose(); part.material?.dispose(); });
      others.delete(id);
    }
  }

  return function update({ x, z, heading, walk, swingTime }, dt) {
    sinceSent += dt;
    if (sinceSent >= SEND_EVERY && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify([x, z, heading, walk, swingTime]));
      sinceSent = 0;
    }
    for (const { duck, shown, latest } of others.values()) {
      const turn = latest.heading - shown.heading, amount = ease(GLIDE, dt);
      shown.x += (latest.x - shown.x) * amount;
      shown.z += (latest.z - shown.z) * amount;
      shown.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * amount;
      shown.walk += (latest.walk - shown.walk) * amount;
      shown.swingTime = latest.swingTime;
      if (latest.swingTime !== null) latest.swingTime = Math.min(SWING_TIME, latest.swingTime + dt);
      duck.show(shown, dt);
    }
  };
}
