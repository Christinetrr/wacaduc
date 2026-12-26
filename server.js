import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 3000;
const FILES = {
  '/': 'main.html',
  '/duck3d.js': 'duck3d.js',
  '/input.js': 'input.js',
  '/others.js': 'others.js',
  '/quack.js': 'quack.js',
  '/quack.mp3': 'quack.mp3',
  '/rules.js': 'rules.js',
  '/start.js': 'start.js',
  '/world.js': 'world.js',
};

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mp3: 'audio/mpeg',
};

const server = createServer(async (request, response) => {
  const file = FILES[request.url.split('?')[0]];
  if (!file) return response.writeHead(404).end('Not found');
  const body = await readFile(new URL(file, import.meta.url));
  response.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] }).end(body);
});

const AWAY = 3000;                 // ms of silence before a duck disappears
const players = new Map();         // id -> { socket, duck, seen }
let nextId = 1;

new WebSocketServer({ server, maxPayload: 1024 }).on('connection', socket => {
  const id = nextId++;
  socket.on('error', () => socket.terminate());
  socket.on('close', () => players.delete(id));
  socket.on('message', data => {
    const message = readMessage(data);
    if (isDuck(message)) players.set(id, { socket, duck: message, seen: Date.now() });
    else if (players.has(message?.hit) && Number.isFinite(message.direction)) tellHit(id, message);
  });
});

function readMessage(data) {
  try { return JSON.parse(data); } catch { return null; }
}

// A duck is [x, z, heading, walk, swingTime, health], where swingTime can be null
function isDuck(message) {
  return Array.isArray(message) && message.length === 6
    && message.every((n, i) => Number.isFinite(n) || (i === 4 && n === null));
}

// Tell everyone but the attacker, who has already seen it
function tellHit(attacker, { hit, direction }) {
  for (const [id, { socket }] of players) {
    if (id !== attacker) socket.send(JSON.stringify({ hit: id === hit ? 'you' : hit, direction }));
  }
}

setInterval(() => {
  const here = [...players].filter(([, { seen }]) => Date.now() - seen < AWAY);
  for (const [id, { socket }] of here) {
    socket.send(JSON.stringify(here.filter(([other]) => other !== id).map(([other, { duck }]) => [other, ...duck])));
  }
}, 50);

server.listen(PORT, () => console.log(`Game running at http://localhost:${PORT}`));
