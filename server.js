import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 3000;
const FILES = {
  '/': 'main.html',
  '/duck3d.js': 'duck3d.js',
  '/input.js': 'input.js',
  '/others.js': 'others.js',
  '/rules.js': 'rules.js',
  '/world.js': 'world.js',
};

const server = createServer(async (request, response) => {
  const file = FILES[request.url.split('?')[0]];
  if (!file) return response.writeHead(404).end('Not found');
  const type = file.endsWith('.js') ? 'text/javascript' : 'text/html';
  const body = await readFile(new URL(file, import.meta.url));
  response.writeHead(200, { 'content-type': `${type}; charset=utf-8` }).end(body);
});

const AWAY = 3000;                 // ms of silence before a duck disappears
const players = new Map();         // id -> { socket, duck, seen }
let nextId = 1;

new WebSocketServer({ server, maxPayload: 1024 }).on('connection', socket => {
  const id = nextId++;
  socket.on('error', () => socket.terminate());
  socket.on('close', () => players.delete(id));
  socket.on('message', data => {
    const duck = readDuck(data);
    if (duck) players.set(id, { socket, duck, seen: Date.now() });
  });
});

// A duck is [x, z, heading, walk, swingTime], where swingTime can be null
function readDuck(data) {
  try {
    const duck = JSON.parse(data);
    if (duck.length === 5 && duck.every((n, i) => Number.isFinite(n) || (i === 4 && n === null))) return duck;
  } catch {}
}

setInterval(() => {
  const here = [...players].filter(([, { seen }]) => Date.now() - seen < AWAY);
  for (const [id, { socket }] of here) {
    socket.send(JSON.stringify(here.filter(([other]) => other !== id).map(([other, { duck }]) => [other, ...duck])));
  }
}, 50);

server.listen(PORT, () => console.log(`Game running at http://localhost:${PORT}`));
