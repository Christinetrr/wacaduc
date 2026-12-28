import { gameExists } from '../connection/socket.js';

const [play, menu, open, form] = ['play', 'menu', 'open-join', 'join'].map(id => document.getElementById(id));
const [send, back, message] = ['.send', '.back', '.message'].map(name => form.querySelector(name));

// Asks for a friend's game code, and calls onJoin with it if that game exists
export function createJoinForm(onJoin) {
  open.addEventListener('click', () => show(true));
  back.addEventListener('click', () => show(false));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const code = form.code.value.toUpperCase();
    send.disabled = true;
    try {
      if (await gameExists(code)) onJoin(code);
      else message.textContent = "Can't find that game. Check the code!";
    } catch {
      message.textContent = "Can't connect right now. Try again!";
    }
    send.disabled = false;
  });
}

function show(joining) {
  form.reset();
  message.textContent = '';
  form.hidden = !joining;
  play.hidden = menu.hidden = joining;
  if (joining) form.code.focus();
}
