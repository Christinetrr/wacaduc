import { connect } from '../connection/socket.js';
import { createLocalPlayer } from '../entities/localPlayer.js';
import { createRemotePlayers } from '../entities/remotePlayers.js';
import { createGameMenu } from '../ui/gameMenu.js';
import { arenaScene } from './arenaScene.js';
import { lobbyScene } from './lobbyScene.js';

// Keeps everyone connected while they move between the lobby and the arena.
// Without a code, it's a new game.
export function gameScene(world, code) {
  const send = connect({ code, onRoom, onPlayers: players => remotePlayers.receive(players), onHit });
  const remotePlayers = createRemotePlayers(world.scene, send);
  const player = createLocalPlayer(world, remotePlayers);
  const showQuitToLobby = createGameMenu(() => send({ quit: true }));
  let createScene, scene;

  function onRoom(room) {
    const nextScene = room.playing ? arenaScene : lobbyScene;
    if (nextScene !== createScene) {
      scene?.leave();
      createScene = nextScene;
      scene = createScene(world, player, send);
    }
    scene.showRoom(room);
    showQuitToLobby(room.playing);
  }

  function onHit({ hit, direction }) {
    if (hit === 'you') player.hit(direction);
    else remotePlayers.hit(hit);
  }

  return player.update;
}
