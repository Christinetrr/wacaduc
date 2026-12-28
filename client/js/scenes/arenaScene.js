const ARRIVE = 1000; // ms, enough to puff away
const RESTART = 1500; // ms, enough to bounce and puff away

export function arenaScene(world, player) {
  player.vanish();
  setTimeout(arrive, ARRIVE);

  function arrive() {
    world.goTo("sky");
    player.restart();
    scene.showHealth = true;
  }

  const scene = {
    showHealth: false,
    showRoom() {},
    hit(direction) {
      if (player.hit(direction, 1)) setTimeout(player.restart, RESTART);
    },
    leave() {},
  };
  return scene;
}
