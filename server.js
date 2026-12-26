import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = process.env.PORT || 3000;
const FILES = {
  '/': 'main.html',
  '/duck3d.js': 'duck3d.js',
  '/input.js': 'input.js',
  '/rules.js': 'rules.js',
  '/world.js': 'world.js',
};

createServer(async (request, response) => {
  const file = FILES[request.url.split('?')[0]];
  if (!file) return response.writeHead(404).end('Not found');
  const type = file.endsWith('.js') ? 'text/javascript' : 'text/html';
  const body = await readFile(new URL(file, import.meta.url));
  response.writeHead(200, { 'content-type': `${type}; charset=utf-8` }).end(body);
}).listen(PORT, () => console.log(`Game running at http://localhost:${PORT}`));
