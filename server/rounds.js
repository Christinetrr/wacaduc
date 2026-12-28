import { isActive } from './games.js';

const SHOW_LEADERBOARD = 4000;       // ms before everyone goes back to the lobby

// The last duck standing wins. Someone playing alone keeps going until they fall.
export function startRound(game) {
  if (game.started) return;
  const fighters = [...game.players.values()].filter(isActive).length;
  Object.assign(game, { started: true, over: false, endsWith: fighters > 1 ? 1 : 0 });
}

// Ends the round once there's a winner, then goes back to the lobby
export function checkRound(game, tellRoom) {
  if (!game.started || game.over) return;
  const standing = [...game.players.values()].filter(player => isActive(player) && !hasFallen(player));
  if (standing.length > game.endsWith) return;

  for (const winner of standing) winner.wins++;
  game.over = true;
  tellRoom(game);
  setTimeout(() => {
    Object.assign(game, { started: false, over: false });
    tellRoom(game);
  }, SHOW_LEADERBOARD);
}

// Everyone in the game with the most wins first, or null until the round is over
export function leaderboardFor({ over, players }, id) {
  if (!over) return null;
  return Array.from(players, ([playerId, { name, wins }], i) => ({ name: name ?? `guest ${i + 1}`, wins, you: playerId === id }))
    .sort((a, b) => b.wins - a.wins);
}

const hasFallen = ({ duck: [, , , , , y] }) => y < 0;
