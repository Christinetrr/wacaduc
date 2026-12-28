import { hideLeaderboard, showLeaderboard } from "../ui/leaderboard.js";

const ARRIVE = 1000; // ms, enough to puff away

export function arenaScene(world, player) {
  player.vanish();
  const arriving = setTimeout(() => {
    world.goTo("sky");
    player.restart();
  }, ARRIVE);

  return {
    showRoom({ leaderboard }) {
      if (leaderboard) showLeaderboard(leaderboard);
    },
    leave() {
      clearTimeout(arriving);
      hideLeaderboard();
    },
  };
}
