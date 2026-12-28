import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const CLIENT = new URL('../client/', import.meta.url);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
};

// Sends a file from the client folder, and nothing from outside it
export async function sendFile(request, response) {
  try {
    const path = request.url.split('?')[0].slice(1) || 'index.html';
    const file = new URL(`./${path}`, CLIENT), type = TYPES[extname(file.pathname)];
    if (!type || !file.href.startsWith(CLIENT.href)) throw new Error('Not a client file');
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': type }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}
