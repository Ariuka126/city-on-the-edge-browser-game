// The leaderboard server. A player sends the moves of a finished round. The server plays the round again
// with the same rules, works out the score itself, and only then writes it on the board.
// It runs in Supabase (Deno) and in Node, where tests/server.js checks it.
import { RULES, DAY_IDS, replay, daily, dateAt } from './rules.js';

const MAX_BYTES = 64 * 1024, MAX_MOVES = 4000;
const CORS = {   // lets the game call this server from any web address
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'apikey, content-type, authorization',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400'
};
const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } });

// Something is wrong with the request. The player gets the short code and nothing else.
class Refused extends Error { constructor(status, code) { super(code); this.status = status; } }
const need = (ok, code, status = 400) => { if (!ok) throw new Refused(status, code); };

/* ---------- Names ---------- */
// The same cleaning as cleanName in index.html, plus one repair: cutting at 14 can leave half an emoji, which the database refuses.
const cleanName = n => String(n ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14)
  .replace(/\p{Surrogate}/gu, '').trim();

const LINK = /@|:\/\/|www\.|[\p{L}\d-]{2,}\.(com|net|org|info|mn|ru|cn|io|me|co|gg|tv|ly|xyz|app|dev|site|online|shop|link|top|club|bet|рф)(?!\p{L})/u;
const RUDE = [   // short on purpose. For anything else, set "hidden" to true on the player's row in the database
  /fuck|bitch|nigg(er|a)|faggot|asshole|whore|пизд|бляд|пид[ао]р/u,                                              // never part of a real name
  /(?<!\p{L})(новш(?!ил)|гичий|янхан|янхны|[үу]трээ|шодой|novsh|gichii|yank?han|[uvy]tree|shodoi|pi?zda)/u,   // only at the start of a word: Баянхан is a fine name, and новшил is a new idea
  /(?<!\p{L})(shit|cunt|dick|cock|pussy|penis|slut|porno?|хуй|сука)(?!\p{L})/u                                  // only as a whole word
];
function goodName(raw) {
  need(typeof raw === 'string', 'name');
  const name = cleanName(raw);
  const plain = name.normalize('NFKC').toLowerCase().replace(/[\p{Default_Ignorable_Code_Point}\p{M}\u2800]/gu, '');   // without invisible letters and stacked accents, which could hide a word
  need(/\S/.test(plain) && !/\p{M}{3}/u.test(name), 'name');       // something must be visible, and accents may not pile up over other rows
  need((plain.match(/\p{Nd}/gu) || []).length < 7, 'name');         // looks like a phone number. Children play too
  need(!LINK.test(plain) && !RUDE.some(r => r.test(plain)) && !RUDE[0].test(plain.replace(/[^\p{L}]/gu, '')), 'name');   // the last one catches f.u.c.k
  return name;
}

/* ---------- Rounds ---------- */
// Everything that can be checked quickly, before the slower work of playing the round again.
function checkRound(b) {
  need(b.rules === RULES, 'rules');
  if (b.date != null) {   // the daily challenge: today's or yesterday's, with the seed and day that belong to that date
    need([dateAt(Date.now()), dateAt(Date.now() - 864e5)].includes(b.date), 'date');
    const d = daily(b.date); need(b.seed === d.seed && b.day === d.day, 'date');
  }
  need(Number.isInteger(b.seed) && b.seed >= -(2 ** 31) && b.seed < 2 ** 32, 'round');
  need(DAY_IDS.includes(b.day) && Number.isInteger(b.score) && b.score > 0, 'round');
  need(Array.isArray(b.log), 'round'); need(b.log.length <= MAX_MOVES * 3, 'size');
  need(b.log.every(n => Number.isInteger(n) && n >= 0), 'round');
}
function checkScore(b) {
  const end = replay(b.seed, b.day, b.log);
  need(end && Math.floor(end.score) === b.score, 'round');
}

/* ---------- Small helpers ---------- */
const bytes = text => new TextEncoder().encode(text);
const hex = buffer => [...new Uint8Array(buffer)].map(n => n.toString(16).padStart(2, '0')).join('');
const publicId = async key => hex(await crypto.subtle.digest('SHA-256', bytes(key))).slice(0, 16);

// An internet address is only stored scrambled, so the database never knows where anyone plays.
async function scrambledAddress(req, salt) {
  // cf-connecting-ip is written by the network in front of Supabase. A sender can add lies to x-forwarded-for, so that is only the spare.
  const address = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const key = await crypto.subtle.importKey('raw', bytes(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, bytes(address)));
}
async function readBody(req) {   // stops reading as soon as it is too long
  const read = new TextDecoder(); let size = 0, text = '';
  for await (const part of req.body ?? []) { size += part.length; need(size <= MAX_BYTES, 'size'); text += read.decode(part, { stream: true }); }
  let body = null; try { body = JSON.parse(text + read.decode()); } catch { /* not JSON, so body stays null */ }
  need(body && typeof body === 'object', 'round');
  return body;
}
// Runs one of the functions in supabase/migrations. Only the secret key may do that.
async function database(env, name, values) {
  const headers = { apikey: env.secret, 'content-type': 'application/json' };
  if (env.secret.startsWith('eyJ')) headers.authorization = 'Bearer ' + env.secret;   // the older kind of key is sent twice
  const r = await fetch(`${env.url}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(values), signal: AbortSignal.timeout(8000) });
  if (!r.ok) { console.error(`score: ${name} failed with status ${r.status}`); throw new Error('database'); }
  return r.json();
}

/* ---------- One request, from start to end ---------- */
async function post(req, env) {
  need(env.publicKeys.includes(req.headers.get('apikey')), 'key', 401);
  const b = await readBody(req);
  need(typeof b.key === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.key), 'round');
  if (b.rename !== true) checkRound(b);
  const name = goodName(b.name), id = await publicId(b.key);

  need(await database(env, 'score_gate', { p_ip: await scrambledAddress(req, env.salt) }) === true, 'busy', 429);
  if (b.rename === true) { await database(env, 'score_save', { p_id: id, p_name: name }); return { id, ok: true }; }

  checkScore(b);
  const boards = await database(env, 'score_save', { p_id: id, p_name: name, p_score: b.score, p_day: b.day, p_date: b.date ?? null });
  need(boards, 'busy', 429);   // the database saves nothing when this player's last round was under 20 seconds ago
  const today = b.date != null && boards[b.date];
  return { id, best: boards.best, today: today ? { score: today.score, rank: today.rank, of: today.of } : null };
}

export async function handler(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return answer(405, { error: 'method' });
  try { return answer(200, await post(req, env)); }
  catch (e) {
    if (e instanceof Refused) return answer(e.status, { error: e.message });
    console.error('score: could not answer, ' + e?.name);   // the kind of error only: its text could hold a key
    return answer(500, { error: 'server' });
  }
}
