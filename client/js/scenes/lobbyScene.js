const [lobby, code, startGame, waiting] = [
  "lobby",
  "game-code",
  "start-game",
  "waiting",
].map((id) => document.getElementById(id));

export function lobbyScene(world, player, send) {
  world.goTo('meadow');
  player.restart();
  lobby.hidden = false;
  startGame.onclick = () => send({ start: true });
  startGame.onpointerdown = (event) => event.stopPropagation();
  return {
    showRoom(room) {
      code.textContent = `game code: ${room.code}`;
      startGame.hidden = !room.host;
      waiting.hidden = room.host;
    },
    leave() {
      lobby.hidden = true;
    },
  };
}
