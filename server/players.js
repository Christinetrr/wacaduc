import { WebSocketServer } from 'ws';
import { findUsername } from './accounts.js';
import { allGames, hostOf, leaveGame, openGame } from './games.js';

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
  const game = openGame(url.match(/\?game=([A-Z]{4})$/)?.[1]), { players } = game;
  const id = nextId++;
  const player = { socket, duck: null, name: null, seen: 0 };   // guests don't have a name
  let checked = false;          // each connection can show one token

  players.set(id, player);
  tellRoom(game);
  socket.on('error', () => socket.terminate());
  socket.on('close', () => {
    leaveGame(game, id);
    tellRoom(game);
  });
  socket.on('message', async data => {
    const message = parse(data);
    if (isDuck(message)) Object.assign(player, { duck: message, seen: Date.now() });
    else if (isHit(message, players)) tellHit(players, id, message);
    else if (message?.start && id === hostOf(game)) {
      game.started = true;
      tellRoom(game);
    }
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

// Tells everyone which game they're in, if it has started, and if they're the host
function tellRoom(game) {
  const { code, players, started } = game, host = hostOf(game);
  for (const [id, { socket }] of players) socket.send(JSON.stringify({ code, started, host: id === host }));
}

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
