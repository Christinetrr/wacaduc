import { createNpcDucks } from '../entities/npcDucks.js';
import { createLoginForm } from '../ui/loginForm.js';

const MIDDLE = { x: 0, z: 0 };

// The title, play button and log-in form, with ducks wandering behind them
export function startScene(world, onPlay) {
  const npcDucks = createNpcDucks(world);
  createLoginForm();
  document.getElementById('play').addEventListener('click', () => {
    document.getElementById('start').remove();
    npcDucks.remove();
    onPlay();
  });

  return dt => {
    npcDucks.update(dt);
    world.follow(MIDDLE, dt);
  };
}
