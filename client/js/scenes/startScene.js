import { createNpcDucks } from "../entities/npcDucks.js";
import { createJoinForm } from "../ui/joinForm.js";
import { createLoginForm } from "../ui/loginForm.js";

const MIDDLE = { x: 0, z: 0 };

// The title, buttons and forms, with ducks wandering behind them.
// Calls onPlay with a game code, or with nothing to start a new game.
export function startScene(world, onPlay) {
  const npcDucks = createNpcDucks(world);
  createLoginForm();
  createJoinForm(start);
  document
    .getElementById("play")
    .addEventListener("click", () => start());

  function start(code) {
    document.getElementById("start").remove();
    npcDucks.remove();
    onPlay(code);
  }

  return (dt) => {
    npcDucks.update(dt);
    world.follow(MIDDLE, dt);
  };
}
