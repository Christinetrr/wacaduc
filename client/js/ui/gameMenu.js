import { getVolume, setVolume } from "../effects/audio.js";

const [openMenu, menu, volume, quitToLobby, quitToMain] = [
  "open-menu",
  "game-menu",
  "volume",
  "quit-to-lobby",
  "quit-to-main",
].map((id) => document.getElementById(id));

// The menu button in the corner, and the menu it opens.
// Returns a function that shows or hides "quit to lobby".
export function createGameMenu(onQuitToLobby) {
  openMenu.hidden = false;
  volume.value = getVolume();

  openMenu.onclick = () => menu.showModal();
  menu.onclose = () => openMenu.blur(); // so space swings instead of opening it again
  volume.oninput = () => setVolume(volume.value);
  quitToLobby.onclick = onQuitToLobby;
  quitToMain.onclick = () => location.reload();

  return (canQuitToLobby) => {
    quitToLobby.hidden = !canQuitToLobby;
  };
}
