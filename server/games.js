const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';          // no vowels, so codes never spell anything

const games = new Map();        // code -> { code, players }

export const allGames = () => games.values();
export const gameExists = code => games.has(code);

// The game with this code, or a new game if there's no code
export function openGame(code = newCode()) {
  if (!games.has(code)) games.set(code, { code, players: new Map() });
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
