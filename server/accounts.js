import { SUPABASE_KEY, SUPABASE_URL } from '../client/js/config.js';

// The username of whoever this token belongs to, or null if it isn't real
export async function findUsername(token) {
  try {
    const { id } = await askSupabase('/auth/v1/user', token);
    const [profile] = await askSupabase(`/rest/v1/profiles?select=username&id=eq.${id}`, token);
    return /^\w{3,16}$/.test(profile?.username ?? '') ? profile.username : null;
  } catch (error) {
    console.log('Could not check a player:', error.message);
    return null;
  }
}

async function askSupabase(path, token) {
  const response = await fetch(SUPABASE_URL + path, {
    headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Supabase said ${response.status}`);
  return response.json();
}
