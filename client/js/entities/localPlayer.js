import { currentAccount } from '../connection/auth.js';
import { takeHit } from '../systems/combat.js';
import { createInput } from '../systems/input.js';
import { createPlayer, step } from '../systems/movement.js';
import { createDuck } from './duck.js';

const IDLE = { x: 0, z: 0, swing: null };

// Your duck, moved by your keys, clicks and taps
export function createLocalPlayer(world, remotePlayers) {
  const player = {}, duck = createDuck();
  const readInput = createInput(world.pick);
  world.scene.add(duck.group);
  currentAccount().then(account => duck.setName(account?.username), () => {});
  restart();

  // Full health, at a random spot so ducks don't all start on top of each other
  function restart() {
    Object.assign(player, createPlayer(), { x: Math.random() * 8 - 4, z: Math.random() * 8 - 4 });
  }

  // Puffs away until the next restart
  function vanish() {
    player.health = 0;
  }

  // Returns true if this hit used up the last of its health
  function hit(direction, damage) {
    duck.hit();
    if (player.health === 0) return false;
    takeHit(player, direction, damage);
    return player.health === 0;
  }

  function update(dt, showHealth) {
    const input = readInput(player);
    const batConnects = step(player, player.health > 0 ? input : IDLE, dt, remotePlayers.players(), world.edge());
    if (batConnects) remotePlayers.whack(player);
    duck.show(player, dt, remotePlayers.ducks(), showHealth);
    remotePlayers.update(player, duck, dt, showHealth);
    world.follow(player, dt);
  }

  return { restart, vanish, hit, update };
}
