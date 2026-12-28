import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export async function logIn({ email, password }) {
  check(await supabase.auth.signInWithPassword({ email, password }));
}

export async function logOut() {
  check(await supabase.auth.signOut({ scope: 'local' }));
}

// Signing up is two steps: make the account, then save its username
export async function signUp({ email, password, username }) {
  check(await supabase.auth.signUp({ email, password }));
  await saveUsername({ username });
}

export async function saveUsername({ username }) {
  const { user } = await getSession();
  check(await supabase.from('profiles').insert({ id: user.id, username }));
}

// null if nobody is logged in. username is missing if they haven't picked one yet.
export async function currentAccount() {
  const session = await getSession();
  if (!session) return null;
  const profile = await supabase.from('profiles').select('username').eq('id', session.user.id).maybeSingle();
  return { username: check(profile)?.username };
}

// The "wristband" that proves to our server who is logged in. Guests don't have one.
export async function getToken() {
  const session = await getSession();
  return session?.access_token;
}

async function getSession() {
  return check(await supabase.auth.getSession()).session;
}

// Supabase returns errors instead of throwing them, so this throws them for us
function check({ data, error }) {
  if (!error) return data;
  throw new Error(error.code === '23505' ? 'That name is taken. Try another!' : error.message);
}
