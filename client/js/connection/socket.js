import { getToken } from './auth.js';

// Stays connected to the game with this code, or to a new one if there's no code.
// Returns a function to send messages.
export function connect({ code = '', onRoom, onPlayers, onHit }) {
  let socket, playing = false;
  open();
  addEventListener('pagehide', () => socket.close());   // browsers can keep a page you've left connected

  function open() {
    socket = new WebSocket(`${location.origin.replace('http', 'ws')}?game=${code}${playing ? '&playing' : ''}`);
    socket.onopen = showToken;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (Array.isArray(message)) onPlayers(message);
      else if (message.hit) onHit(message);
      else {
        ({ code, playing } = message);    // for reconnecting
        onRoom(message);
      }
    };
    socket.onclose = () => {
      onPlayers([]);
      setTimeout(open, 1000);
    };
  }

  function send(message) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }

  // Lets the server check who we are. Guests have nothing to show.
  async function showToken() {
    const token = await getToken().catch(() => null);
    if (token) send({ token });
  }

  return send;
}

// 204 if the game can be joined, 404 if it doesn't exist, 409 if it has already started
export async function gameStatus(code) {
  const { status } = await fetch(`/games/${code}`);
  return status;
}
