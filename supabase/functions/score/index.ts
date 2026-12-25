// The leaderboard server starts here. It collects its settings and hands every request to handler.js.
// Deploy with verify_jwt off: the game sends a publishable key, which handler.js checks itself.
import { handler } from './handler.js';

// Newer Supabase projects keep their keys as a small list, for example {"default":"..."}
function keyList(name: string): Record<string, string> {
  try { return JSON.parse(Deno.env.get(name) || '{}') || {}; } catch { return {}; }
}
const secretKeys = keyList('SUPABASE_SECRET_KEYS');
const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || secretKeys.default || Object.values(secretKeys)[0] || '';

const env = {
  url: Deno.env.get('SUPABASE_URL') || '',
  secret,                                         // never logged and never sent to a player
  publicKeys: [Deno.env.get('SUPABASE_ANON_KEY'), ...Object.values(keyList('SUPABASE_PUBLISHABLE_KEYS'))].filter(Boolean),
  salt: secret && 'city-on-the-edge ip ' + secret // scrambles internet addresses before they are stored
};

Deno.serve((req: Request) => handler(req, env));
