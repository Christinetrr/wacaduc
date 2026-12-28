import { createServer } from 'node:http';
import { sendFile } from './files.js';
import { connectPlayers } from './players.js';

const PORT = process.env.PORT || 3000;

const server = createServer(sendFile);
connectPlayers(server);
server.listen(PORT, () => console.log(`Game running at http://localhost:${PORT}`));
