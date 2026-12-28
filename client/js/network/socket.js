import { getToken } from './auth.js';

// Stays connected to the game with this code, or to a new one if there's no code.
// Returns a function to send messages.
export function connect({ code = '', onCode, onPlayers, onHit }) {
  let socket;
  open();
  addEventListener('pagehide', () => socket.close());   // browsers can keep a page you've left connected

  function open() {
    socket = new WebSocket(`${location.origin.replace('http', 'ws')}?game=${code}`);
    socket.onopen = showToken;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (Array.isArray(message)) onPlayers(message);
      else if (message.code) onCode(code = message.code);    // kept for reconnecting
      else onHit(message);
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

export async function gameExists(code) {
  const response = await fetch(`/games/${code}`);
  return response.ok;
}
