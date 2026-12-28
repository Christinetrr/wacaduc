import { WebSocketServer } from 'ws';
import { findUsername } from './accounts.js';

const SEND_EVERY = 50;          // ms
const AWAY = 3000;              // ms of silence before a duck disappears

const players = new Map();      // id -> { socket, duck, name, seen }
let nextId = 1;

// Tells every player where the others are, and who got hit
export function connectPlayers(server) {
  new WebSocketServer({ server, maxPayload: 8192 }).on('connection', socket => {
    const id = nextId++;
    let name = null;              // guests don't have one
    let checked = false;          // each connection can show one token

    socket.on('error', () => socket.terminate());
    socket.on('close', () => players.delete(id));
    socket.on('message', async data => {
      const message = parse(data);
      if (isDuck(message)) players.set(id, { socket, duck: message, name, seen: Date.now() });
      else if (isHit(message)) tellHit(id, message);
      else if (isToken(message) && !checked) {
        checked = true;
        name = await findUsername(message.token);
      }
    });
  });

  setInterval(() => {
    const here = [...players].filter(([, { seen }]) => Date.now() - seen < AWAY);
    for (const [id, { socket }] of here) {
      const others = here.filter(([other]) => other !== id);
      socket.send(JSON.stringify(others.map(([other, { duck, name }]) => [other, ...duck, name])));
    }
  }, SEND_EVERY);
}

function parse(data) {
  try { return JSON.parse(data); } catch { return null; }
}

// A duck is [x, z, heading, walk, swingTime, health], where swingTime can be null
function isDuck(message) {
  return Array.isArray(message) && message.length === 6
    && message.every((n, i) => Number.isFinite(n) || (i === 4 && n === null));
}

const isHit = message => players.has(message?.hit) && Number.isFinite(message.direction);
const isToken = message => /^[\w.-]+$/.test(message?.token ?? '');

// Tells everyone but the attacker, who has already seen it
function tellHit(attacker, { hit, direction }) {
  for (const [id, { socket }] of players) {
    if (id !== attacker) socket.send(JSON.stringify({ hit: id === hit ? 'you' : hit, direction }));
  }
}
