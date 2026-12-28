import { currentAccount } from '../connection/auth.js';
import { takeHit } from '../systems/combat.js';
import { createInput } from '../systems/input.js';
import { createPlayer, isFalling, step } from '../systems/movement.js';
import { createDuck } from './duck.js';

const IDLE = { x: 0, z: 0, swing: null };
const MIDDLE = { x: 0, z: 0 };
const BOTTOM = -6;              // how far a duck falls before it puffs away

// Your duck, moved by your keys, clicks and taps
export function createLocalPlayer(world, remotePlayers) {
  const player = {}, duck = createDuck();
  const readInput = createInput(world.pick);
  world.scene.add(duck.group);
  currentAccount().then(account => duck.setName(account?.username), () => {});
  restart();

  // At a random spot so ducks don't all start on top of each other
  function restart() {
    Object.assign(player, createPlayer(), { x: Math.random() * 8 - 4, z: Math.random() * 8 - 4 });
  }

  // Puffs away until the next restart
  function vanish() {
    player.here = false;
  }

  function hit(direction) {
    duck.hit();
    if (player.here && !isFalling(player)) takeHit(player, direction);
  }

  function update(dt) {
    const input = readInput(player);
    if (player.here) {
      const batConnects = step(player, isFalling(player) ? IDLE : input, dt, remotePlayers.players(), world.ground());
      if (batConnects) remotePlayers.whack(player);
      if (player.y < BOTTOM) vanish();
    }
    duck.show(player, dt, remotePlayers.ducks());
    remotePlayers.update(player, duck, dt);
    const out = isFalling(player) && !player.here;
    world.follow(out ? MIDDLE : player, dt);    // watch the others once you're out
  }

  return { restart, vanish, hit, update };
}
