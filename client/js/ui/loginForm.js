import { currentAccount, logIn, logOut, saveUsername, signUp } from '../connection/auth.js';

// What each version of the form asks for, and what happens when it's sent
const FORMS = {
  'log in': { fields: ['email', 'password'], submit: logIn },
  'sign up': { fields: ['email', 'password', 'username'], submit: signUp },
  'pick a name': { fields: ['username'], submit: saveUsername },
};

const [play, menu, hello, logout, form] = ['play', 'menu', 'hello', 'logout', 'login'].map(id => document.getElementById(id));
const [send, back, message] = ['.send', '.back', '.message'].map(name => form.querySelector(name));
const formButtons = menu.querySelectorAll('[data-form]');

export function createLoginForm() {
  for (const button of formButtons) button.addEventListener('click', () => showForm(button.dataset.form));
  for (const button of [back, logout]) button.addEventListener('click', leave);
  form.addEventListener('submit', submit);
  showAccount().catch(() => showMenu(null));      // can't reach Supabase: guests can still play
}

function showForm(name) {
  for (const input of form.querySelectorAll('input')) {
    input.hidden = input.disabled = !FORMS[name].fields.includes(input.name);
  }
  form.password.autocomplete = name === 'sign up' ? 'new-password' : 'current-password';
  send.textContent = name;
  message.textContent = '';
  form.hidden = false;
  play.hidden = menu.hidden = true;
  form.querySelector('input:enabled').focus();
}

function showMenu(account) {
  form.hidden = true;
  play.hidden = menu.hidden = false;
  hello.textContent = account ? `hi, ${account.username}!` : '';
  logout.hidden = !account;
  for (const button of formButtons) button.hidden = Boolean(account);
}

async function showAccount() {
  const account = await currentAccount();
  if (account && !account.username) showForm('pick a name');
  else showMenu(account);
}

async function leave() {
  await logOut().catch(() => {});
  showMenu(null);
}

async function submit(event) {
  event.preventDefault();
  const name = send.textContent;
  send.disabled = true;
  message.textContent = '';
  try {
    await FORMS[name].submit(Object.fromEntries(new FormData(form)));
    form.reset();
    await showAccount();
  } catch (error) {
    // If the account was made but the name wasn't saved, only the name is left to do
    if (name === 'sign up' && await currentAccount().catch(() => null)) showForm('pick a name');
    message.textContent = error.message;
  }
  send.disabled = false;
}
