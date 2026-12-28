const [lobby, code, startGame, waiting] = [
  "lobby",
  "game-code",
  "start-game",
  "waiting",
].map((id) => document.getElementById(id));

export function lobbyScene(world, player, send) {
  world.goTo('meadow');
  lobby.hidden = false;
  startGame.onclick = () => send({ start: true });
  startGame.onpointerdown = (event) => event.stopPropagation();
  return {
    showHealth: false,
    showRoom(room) {
      code.textContent = `game code: ${room.code}`;
      startGame.hidden = !room.host;
      waiting.hidden = room.host;
    },
    hit: (direction) => player.hit(direction, 0),
    leave() {
      lobby.hidden = true;
    },
  };
}
