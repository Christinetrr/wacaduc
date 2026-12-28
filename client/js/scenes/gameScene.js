import { createDuck } from '../entities/duck.js';
import { createRemotePlayers } from '../entities/remotePlayers.js';
import { currentAccount } from '../connection/auth.js';
import { takeHit } from '../systems/combat.js';
import { createInput } from '../systems/input.js';
import { createPlayer, step } from '../systems/movement.js';

const RESTART = 1500;           // ms, enough to bounce and puff away
const IDLE = { x: 0, z: 0, swing: null };

// Your duck, everyone else's, and the fight between them. Without a code, it's a new game.
export function gameScene(world, code) {
  const player = {}, duck = createDuck();
  const readInput = createInput(world.pick);
  const remotePlayers = createRemotePlayers(world.scene, {
    code,
    onCode: showCode,
    onHit(direction) {
      duck.hit();
      if (player.health === 0) return;
      takeHit(player, direction);
      if (player.health === 0) setTimeout(restart, RESTART);
    },
  });
  world.scene.add(duck.group);
  currentAccount().then(account => duck.setName(account?.username), () => {});
  restart();

  // Full health, at a random spot so ducks don't all start on top of each other
  function restart() {
    Object.assign(player, createPlayer(), { x: Math.random() * 8 - 4, z: Math.random() * 8 - 4 });
  }

  return dt => {
    const input = readInput(player);
    const batConnects = step(player, player.health > 0 ? input : IDLE, dt, remotePlayers.players());
    if (batConnects) remotePlayers.whack(player);
    duck.show(player, dt, remotePlayers.ducks());
    remotePlayers.update(player, duck, dt);
    world.follow(player, dt);
  };
}

function showCode(code) {
  const label = document.getElementById('game-code');
  label.textContent = `game code: ${code}`;
  label.hidden = false;
}
