const ARRIVE = 1000; // ms, enough to puff away

const resultText = document.getElementById("result");

export function arenaScene(world, player) {
  player.vanish();
  const arriving = setTimeout(() => {
    world.goTo("sky");
    player.restart();
  }, ARRIVE);

  return {
    showRoom({ result }) {
      resultText.textContent = result;
      resultText.hidden = !result;
    },
    leave() {
      clearTimeout(arriving);
      resultText.hidden = true;
    },
  };
}
