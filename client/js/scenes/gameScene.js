import { connect } from '../connection/socket.js';
import { createLocalPlayer } from '../entities/localPlayer.js';
import { createRemotePlayers } from '../entities/remotePlayers.js';
import { arenaScene } from './arenaScene.js';
import { lobbyScene } from './lobbyScene.js';

// Keeps everyone connected while they move between the lobby and the arena.
// Without a code, it's a new game.
export function gameScene(world, code) {
  const send = connect({ code, onRoom, onPlayers: players => remotePlayers.receive(players), onHit });
  const remotePlayers = createRemotePlayers(world.scene, send);
  const player = createLocalPlayer(world, remotePlayers);
  let createScene, scene;

  function onRoom(room) {
    const nextScene = room.started ? arenaScene : lobbyScene;
    if (nextScene !== createScene) {
      scene?.leave();
      createScene = nextScene;
      scene = createScene(world, player, send);
    }
    scene.showRoom(room);
  }

  function onHit({ hit, direction }) {
    if (hit === 'you') scene.hit(direction);
    else remotePlayers.hit(hit);
  }

  return dt => player.update(dt, scene?.showHealth);
}
