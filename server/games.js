const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';          // no vowels, so codes never spell anything

const AWAY = 3000;              // ms of silence before a duck disappears

const games = new Map();        // code -> { code, players, started }

export const allGames = () => games.values();

export const isActive = ({ seen }) => Date.now() - seen < AWAY;

// The first player in the game. If they leave, it's whoever joined next.
export const hostOf = ({ players }) => players.keys().next().value;

// 204 if the game can be joined, 404 if it doesn't exist, 409 if it has already started
export function gameStatus(code) {
  if (!games.has(code)) return 404;
  return games.get(code).started ? 409 : 204;
}

// The game with this code, or a new game if there's no code
export function openGame(code = newCode()) {
  if (!games.has(code)) games.set(code, { code, players: new Map(), started: false });
  return games.get(code);
}

export function leaveGame({ code, players }, id) {
  players.delete(id);
  if (players.size === 0) games.delete(code);
}

function newCode() {
  const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
  return games.has(code) ? newCode() : code;
}
