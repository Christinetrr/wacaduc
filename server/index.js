import { createServer } from 'node:http';
import { sendFile } from './files.js';
import { gameExists } from './games.js';
import { connectPlayers } from './players.js';

const PORT = process.env.PORT || 3000;

const server = createServer((request, response) => {
  const code = request.url.match(/^\/games\/(\w+)$/)?.[1];
  if (code) response.writeHead(gameExists(code) ? 204 : 404).end();
  else sendFile(request, response);
});
connectPlayers(server);
server.listen(PORT, () => console.log(`Game running at http://localhost:${PORT}`));
