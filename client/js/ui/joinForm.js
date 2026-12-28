import { gameStatus } from '../connection/socket.js';

const [play, menu, open, form] = ['play', 'menu', 'open-join', 'join'].map(id => document.getElementById(id));
const [send, back, message] = ['.send', '.back', '.message'].map(name => form.querySelector(name));

const PROBLEMS = {
  404: "Can't find that game. Check the code!",
  409: 'That game has already started!',
};

// Asks for a friend's game code, and calls onJoin with it if that game can be joined
export function createJoinForm(onJoin) {
  open.addEventListener('click', () => show(true));
  back.addEventListener('click', () => show(false));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const code = form.code.value.toUpperCase();
    send.disabled = true;
    const status = await gameStatus(code).catch(() => null);
    if (status === 204) onJoin(code);
    else message.textContent = PROBLEMS[status] ?? "Can't connect right now. Try again!";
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
