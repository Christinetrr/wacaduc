import { Clock } from 'three';
import { gameScene } from './scenes/gameScene.js';
import { startScene } from './scenes/startScene.js';
import { createWorld } from './scenes/world.js';

// Each scene returns a function to call every frame
const world = createWorld();
let update = startScene(world, () => { update = gameScene(world); });

const clock = new Clock();
requestAnimationFrame(function frame() {
  update(Math.min(.05, clock.getDelta()));      // no big jumps after a pause
  requestAnimationFrame(frame);
});
