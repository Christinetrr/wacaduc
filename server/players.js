import { WebSocketServer } from 'ws';
import { findUsername } from './accounts.js';
import { allGames, leaveGame, openGame } from './games.js';

const SEND_EVERY = 50;          // ms
const AWAY = 3000;              // ms of silence before a duck disappears

let nextId = 1;

// Tells every player where the others in their game are, and who got hit
export function connectPlayers(server) {
  new WebSocketServer({ server, maxPayload: 8192 }).on('connection', join);
  setInterval(() => {
    for (const { players } of allGames()) tellPositions(players);
  }, SEND_EVERY);
}

// Players connect with ?game=CODE, or without a code to start a new game
function join(socket, { url }) {
  const game = openGame(url.match(/\?game=([A-Z]{4})$/)?.[1]), { code, players } = game;
  const id = nextId++;
  const player = { socket, duck: null, name: null, seen: 0 };   // guests don't have a name
  let checked = false;          // each connection can show one token

  players.set(id, player);
  socket.send(JSON.stringify({ code }));
  socket.on('error', () => socket.terminate());
  socket.on('close', () => leaveGame(game, id));
  socket.on('message', async data => {
    const message = parse(data);
    if (isDuck(message)) Object.assign(player, { duck: message, seen: Date.now() });
    else if (isHit(message, players)) tellHit(players, id, message);
    else if (isToken(message) && !checked) {
      checked = true;
      player.name = await findUsername(message.token);
    }
  });
}

function parse(data) {
  try { return JSON.parse(data); } catch { return null; }
}

// A duck is [x, z, heading, walk, swingTime, health], where swingTime can be null
function isDuck(message) {
  return Array.isArray(message) && message.length === 6
    && message.every((n, i) => Number.isFinite(n) || (i === 4 && n === null));
}

const isHit = (message, players) => players.has(message?.hit) && Number.isFinite(message.direction);
const isToken = message => /^[\w.-]+$/.test(message?.token ?? '');

function tellPositions(players) {
  const here = [...players].filter(([, { seen }]) => Date.now() - seen < AWAY);
  for (const [id, { socket }] of here) {
    const others = here.filter(([other]) => other !== id);
    socket.send(JSON.stringify(others.map(([other, { duck, name }]) => [other, ...duck, name])));
  }
}

// Tells everyone but the attacker, who has already seen it
function tellHit(players, attacker, { hit, direction }) {
  for (const [id, { socket }] of players) {
    if (id !== attacker) socket.send(JSON.stringify({ hit: id === hit ? 'you' : hit, direction }));
  }
}
