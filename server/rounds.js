import { isActive } from './games.js';

const SHOW_RESULT = 4000;       // ms before everyone goes back to the lobby

// The last duck standing wins. Someone playing alone keeps going until they fall.
export function startRound(game) {
  if (game.started) return;
  const fighters = [...game.players.values()].filter(isActive).length;
  Object.assign(game, { started: true, over: false, winner: null, endsWith: fighters > 1 ? 1 : 0 });
}

// Ends the round once there's a winner, then goes back to the lobby
export function checkRound(game, tellRoom) {
  if (!game.started || game.over) return;
  const standing = [...game.players].filter(([, player]) => isActive(player) && !hasFallen(player));
  if (standing.length > game.endsWith) return;

  const [winner] = standing.map(([id, { name }]) => ({ id, name }));
  Object.assign(game, { over: true, winner });
  tellRoom(game);
  setTimeout(() => {
    Object.assign(game, { started: false, over: false });
    tellRoom(game);
  }, SHOW_RESULT);
}

// What to tell a player at the end of a round, or null before then
export function resultFor({ over, winner }, id) {
  if (!over) return null;
  if (!winner) return 'nobody wins!';
  return winner.id === id ? 'you win!' : `${winner.name ?? 'a guest'} wins!`;
}

const hasFallen = ({ duck: [, , , , , y] }) => y < 0;
