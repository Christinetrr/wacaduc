import { getToken } from './auth.js';

// Stays connected to the server. Calls onPlayers with everyone else's latest position,
// and onHit with { hit, direction } when someone is hit. Returns a function to send messages.
export function connect({ onPlayers, onHit }) {
  let socket;
  open();

  function open() {
    socket = new WebSocket(location.origin.replace('http', 'ws'));
    socket.onopen = showToken;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (Array.isArray(message)) onPlayers(message);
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
