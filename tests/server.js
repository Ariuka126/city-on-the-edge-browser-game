// Checks the leaderboard server without going online: honest rounds get in, made-up ones do not, and players can only read.
// Needs Node 22.7 or newer. The database part runs the real migration in PGlite, a small Postgres that lives in memory.
// Install it in a folder outside this repository, then say where it is:
//   npm install --prefix /some/folder @electric-sql/pglite
//   NODE_PATH=/some/folder/node_modules node tests/server.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const at = (...p) => path.join(__dirname, '..', ...p);

let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const same = (n, got, want) => ok(n, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);

/* ---------- A simple player, playing by the rules in index.html itself (not the server's copy) ---------- */
const page = fs.readFileSync(at('index.html'), 'utf8');
const game = new Function(page.slice(page.indexOf('/* RULES BEGIN'), page.indexOf('/* RULES END */'))
  + '\nreturn { newGame, move, step, STEP, jobs, supply, demand, daily, dateAt, RULES, get S() { return S; }, set S(v) { S = v; } };')();
function play(seed, day, busy = true) {
  game.S = game.newGame(seed, day);
  while (!game.S.over) {
    game.step(game.STEP); const S = game.S;
    if (!busy || S.over || S.k % 90) continue;                                      // one decision every second and a half
    const broken = game.jobs(), fullest = S.d.reduce((m, d, i) => d.w > S.d[m].w ? i : m, 0);
    if (broken.length && S.crew.goal < 0 && !S.crew.need) { game.move('select', broken[broken.length - 1]); game.move('crew'); }
    else if (!S.batOn && S.bat > 60 && game.demand() > game.supply()) game.move('bat');
    else if (S.batOn && game.supply() - 25 > game.demand()) game.move('bat');
    else if (S.money >= 200 && S.up[1] < 1) game.move('up', 1);
    else if (S.busCd <= 0 && S.d[fullest].w > 20) { game.move('select', fullest); game.move('bus'); }
  }
  return { rules: game.RULES, seed: game.S.seed, day, date: null, score: Math.floor(game.S.score), log: game.S.log };
}

/* ---------- Talking to the server ---------- */
const env = { url: 'http://database.test', secret: 'secret-for-tests', publicKeys: ['sb_publishable_test', 'old-anon-key'], salt: 'pepper' };
const player = () => crypto.randomUUID();
const idOf = key => crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
let handler, calls = [], logged = '', addresses = 0;
console.error = (...a) => { logged += a.join(' ') + '\n'; };
async function send(body, { ip = '203.0.113.' + (++addresses % 250), apikey = env.publicKeys[0], method = 'POST' } = {}) {   // a new address each time, unless told otherwise
  const headers = { 'content-type': 'application/json', 'x-forwarded-for': `fake-${Math.random()}, ${ip}`, 'cf-connecting-ip': ip };   // a flooder can lie in the first header, not in the second
  if (apikey) headers.apikey = apikey;
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const r = await handler(new Request('http://server.test/functions/v1/score', { method, headers, body: method === 'POST' ? text : undefined }), env);
  const out = await r.text(); return { status: r.status, body: out ? JSON.parse(out) : null, headers: r.headers };
}
const refused = async (n, body, status, code, how) => { const r = await send(body, how); same(n, [r.status, r.body], [status, { error: code }]); };

// Stands in for the database's web address. `run` does the work, and is either a stub or the real thing in PGlite.
let run;
const stub = async (name, v) => name === 'score_gate' ? true : { best: { score: v.p_score, day: v.p_day, rank: 1, of: 1 }, ...(v.p_date && { [v.p_date]: { score: v.p_score, day: v.p_day, rank: 1, of: 1 } }) };
globalThis.fetch = async (url, o) => {
  const name = String(url).split('/rest/v1/rpc/')[1], values = JSON.parse(o.body);
  if (!name || o.method !== 'POST' || o.headers.apikey !== env.secret) return new Response('{"message":"no"}', { status: 401 });
  calls.push({ name, values });
  try { return new Response(JSON.stringify(await run(name, values)), { status: 200 }); }
  catch (e) { return new Response(JSON.stringify({ message: e.message }), { status: 500 }); }
};

(async () => {
  const check = spawnSync(process.execPath, [at('supabase', 'build.js'), '--check'], { encoding: 'utf8' });
  ok('the server has the same rules as the game', check.status === 0, check.stderr);
  ({ handler } = await import(pathToFileURL(at('supabase', 'functions', 'score', 'handler.js')).href));
  const now = Date.now(), date = game.dateAt(now), yesterday = game.dateAt(now - 864e5), d = game.daily(date);
  const round = play(42, 'winter'), today = { ...play(d.seed, d.day), date }, lazy = play(42, 'winter', false);
  const from = (r, extra) => ({ key: player(), name: 'Bold', ...r, ...extra });

  /* ---------- What the server accepts and refuses. No database needed ---------- */
  run = stub;
  let r = await send(from(round));
  ok('an honest round is accepted', r.status === 200 && r.body.best.score === round.score && r.body.today === null, JSON.stringify(r.body));
  ok('the round had real moves in it', round.log.length > 60, round.log.length);
  const others = []; for (const day of ['winter', 'tsagaan', 'naadam']) for (const seed of [-7, 0, 2147483647]) others.push((await send(from(play(seed, day)))).status);
  ok('honest rounds on all three days are accepted', others.every(s => s === 200), others.join());
  await refused('a score one point too high is refused', from(round, { score: round.score + 1 }), 400, 'round');
  await refused('a score with a fraction is refused', from(round, { score: round.score + 0.5 }), 400, 'round');
  const edited = round.log.slice(); edited[edited.length - 3] += 400;
  await refused('a move at another moment is refused', from(round, { log: edited }), 400, 'round');
  await refused('a missing move is refused', from(round, { log: round.log.slice(3) }), 400, 'round');
  await refused('another seed is refused', from(round, { seed: 43 }), 400, 'round');
  for (const [n, x] of [['log is text', { log: 'x' }], ['log has text in it', { log: [0, 'push', 1] }], ['log has a fraction', { log: [0.5, 0, 1] }], ['log is cut short', { log: [0, 0] }], ['log is missing', { log: undefined }],
    ['unknown day', { day: 'moon' }], ['day is a built-in word', { day: 'constructor' }], ['seed is text', { seed: '42' }], ['seed is too big', { seed: 2 ** 40 }], ['score is zero', { score: 0 }], ['player key is missing', { key: undefined }], ['player key is not a uuid', { key: 'abc' }]])
    await refused('refused: ' + n, from(round, x), 400, 'round');
  await refused('an old version of the rules is refused', from(round, { rules: round.rules - 1 }), 400, 'rules');

  r = await send(from(today)); ok('today\'s challenge is accepted', r.status === 200 && r.body.today.score === today.score && !('day' in r.body.today), JSON.stringify(r.body));
  const dy = game.daily(yesterday); r = await send(from(play(dy.seed, dy.day), { date: yesterday })); same('yesterday\'s challenge is accepted', r.status, 200);
  const do2 = game.dateAt(now - 2 * 864e5), old = game.daily(do2), next = game.dateAt(now + 864e5), dn = game.daily(next);
  await refused('a challenge from two days ago is refused', from(play(old.seed, old.day), { date: do2 }), 400, 'date');
  await refused('tomorrow\'s challenge is refused', from(play(dn.seed, dn.day), { date: next }), 400, 'date');
  await refused('today\'s challenge with another seed is refused', from(play(d.seed + 1, d.day), { date }), 400, 'date');
  await refused('a date that is not a date is refused', from(today, { date: { a: 1 } }), 400, 'date');

  const many = n => Array.from({ length: n }, (_, i) => [i, 0, i % 5]).flat();
  await refused('a body over 64 KB is refused', from(round, { extra: 'x'.repeat(66000) }), 400, 'size');
  await refused('more than 4000 moves are refused', from(round, { log: many(4001) }), 400, 'size');
  for (const text of ['', '{', 'null', '[]', '"x"', '7']) await refused('not a proper request: ' + (text || 'empty'), text, 400, 'round');
  await refused('a wrong api key is refused', from(round), 401, 'key', { apikey: 'nope' });
  await refused('a missing api key is refused', from(round), 401, 'key', { apikey: '' });
  await refused('the secret key is not a way in', from(round), 401, 'key', { apikey: env.secret });
  await refused('reading with GET is refused', '', 405, 'method', { method: 'GET' });
  r = await send('', { method: 'OPTIONS' });
  ok('browsers on any site may ask', r.status === 204 && r.headers.get('access-control-allow-origin') === '*' && ['apikey', 'content-type', 'authorization'].every(h => r.headers.get('access-control-allow-headers').includes(h)));

  // Names. What reaches the database is what the player will see.
  const named = async name => { calls = []; const r = await send({ key: player(), name, rename: true }); return r.status === 200 ? calls.at(-1).values.p_name : r.body.error; };
  for (const [name, want] of [['Тэмүүлэн', 'Тэмүүлэн'], ['  Bat   Bold ', 'Bat Bold'], ['<b>Bold</b>', '<b>Bold</b>'], ['Fifteen letters', 'Fifteen letter'], ['Abcdefghijklm😀', 'Abcdefghijklm'], ['Bold 1234', 'Bold 1234'], ['Zoë', 'Zoë'], ['Цэцэгээ', 'Цэцэгээ'], ['A\u202eB\u0000', 'AB'], ['Б.Болд', 'Б.Болд'], ['小明 ★', '小明 ★'],
    ...['Баянхан', 'Баасандорж', 'Хуягбаатар', 'Ганхуяг', 'Сүхбаатар', 'Suhee', 'Bayankhan', 'Новшил', 'Scunthorpe', 'Hancock', 'Yoshitaka', 'Enkhtuya', 'Мөнхцэцэг', 'Э.Мөнх-Од', 'Mr. Bat'].map(n => [n, n])]) same('name kept: ' + JSON.stringify(name), await named(name), want);
  for (const name of ['', '   ', '\u200b\u200b', '\u3164', null, 7, 'a@b.mn', 'x://y', 'www.x', 'evil.com', 'EVIL.MN now', 'Fuck', 'sHiT', 'big PUSSY', 'Янхан', 'новшийн', 'pizda', 'ＦＵＣＫ', 'fu\u00adck', 'fu\u2060ck', 'fu\u034fck', 'f.u.c.k', '99112233', '9911-22 33', 'a\u0301\u0302\u0303\u0304b']) same('name refused: ' + JSON.stringify(name), await named(name), 'name');

  // When the database is down, the player learns nothing about the inside, and neither does the log.
  logged = ''; run = async () => { throw new Error('relation "scores" is broken, key ' + env.secret); };
  r = await send(from(round)); same('a broken database gives a plain error', [r.status, r.body], [500, { error: 'server' }]);
  const web = globalThis.fetch; globalThis.fetch = async () => { throw new TypeError('bad header ' + env.secret); };
  r = await send(from(round)); same('an unreachable database gives a plain error', [r.status, r.body], [500, { error: 'server' }]);
  globalThis.fetch = web; run = stub; ok('the secret key never reaches the log', logged && !logged.includes(env.secret), logged);

  // The most work one request can ask for: 4000 moves. It is a real round, so it has to be accepted.
  game.S = game.newGame(5, 'naadam'); const L = many(4000); let i = 0;
  while (!game.S.over) { while (i < L.length && L[i] === game.S.k) { game.move('select', L[i + 2]); i += 3; } game.step(game.STEP); }
  const longest = from({ rules: game.RULES, seed: 5, day: 'naadam', date: null, score: Math.floor(game.S.score), log: L }), used = process.cpuUsage(); r = await send(longest);
  const cpu = process.cpuUsage(used), ms = (cpu.user + cpu.system) / 1000;
  same('a round with 4000 moves is accepted', r.status, 200); ok('one post takes under 500 ms of processor time', ms < 500, ms); console.log('     it took', Math.round(ms), 'ms');

  /* ---------- The real database ---------- */
  let PGlite; try { ({ PGlite } = require('@electric-sql/pglite')); } catch { /* not installed */ }
  if (!PGlite) { console.log('SKIPPED the database part. PGlite is not installed: see the top of this file.\n' + (bad ? bad + ' FAILED' : 'ALL PASS, but the database part was SKIPPED')); process.exit(bad ? 1 : 0); }
  const db = await PGlite.create();
  const everyone = 'anon, authenticated, service_role';
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to ${everyone};
    alter default privileges in schema public grant all on tables to ${everyone};
    alter default privileges in schema public grant all on functions to ${everyone};
    alter default privileges in schema public grant all on sequences to ${everyone};
    create table public.canary (n int);`);   // Supabase starts out this generous, so the migration has to close the doors itself
  await db.exec(fs.readFileSync(at('supabase', 'migrations', '20261225000000_scores.sql'), 'utf8'));
  const as = async (role, sql, values = []) => { try { return await db.transaction(async t => { await t.exec('set local role ' + role); return (await t.query(sql, values)).rows; }); } catch (e) { return e.code; } };
  const sql = async (q, v) => (await db.query(q, v)).rows;
  run = async (name, v) => { const keys = Object.keys(v), rows = await as('service_role', `select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`)}) as r`, Object.values(v)); if (!Array.isArray(rows)) throw new Error(rows); return rows[0].r; };
  const wait = (who, time) => sql(`update public.score_limits set since = since - $2::interval where who = $1`, [who, time]);   // pretend time has passed

  const ann = player(), annId = idOf(ann);
  r = await send(from(today, { key: ann, name: 'Ann' }));
  same('a daily round goes on both boards', r.body, { id: annId, best: { of: 1, day: d.day, rank: 1, score: today.score }, today: { score: today.score, rank: 1, of: 1 } });
  same('both rows are there', await sql('select board, id, name, score from public.scores order by board'), [{ board: date, id: annId, name: 'Ann', score: today.score }, { board: 'best', id: annId, name: 'Ann', score: today.score }]);
  ok('the player key is stored nowhere', !JSON.stringify([await sql('select * from public.scores'), await sql('select * from public.score_limits')]).includes(ann));

  const bob = player(), bobId = idOf(bob), boardOf = async id => (await sql(`select name, score, day from public.scores where board = 'best' and id = $1`, [id]))[0];
  const [low, high] = [round, lazy].sort((a, b) => a.score - b.score); ok('the two test rounds have different scores', low.score < high.score);
  r = await send(from(low, { key: bob })); ok('an ordinary round goes on one board', r.body.today === null && (await sql('select 1 from public.scores where id = $1', [bobId])).length === 1);
  await refused('a second round within 20 seconds is refused', from(high, { key: bob }), 429, 'busy');
  same('and nothing was saved', (await boardOf(bobId)).score, low.score);
  await wait('id:' + bobId, '21 seconds'); r = await send(from(high, { key: bob })); same('after 20 seconds a better score replaces the old one', [r.status, (await boardOf(bobId)).score], [200, high.score]);
  await wait('id:' + bobId, '21 seconds'); r = await send(from(low, { key: bob, name: 'Bobby' }));
  same('a lower score changes the name only', [r.body.best.score, await boardOf(bobId)], [high.score, { name: 'Bobby', score: high.score, day: high.day }]);
  const cat = player(); await refused('a refused round does not use up the 20 seconds', from(round, { key: cat, score: round.score + 1 }), 400, 'round');
  same('so an honest one right after it is fine', (await send(from(round, { key: cat }))).status, 200);

  r = await send({ key: ann, name: 'Анна', rename: true }); same('a new name is accepted', r.body, { id: annId, ok: true });
  same('and changes on every board', (await sql('select distinct name from public.scores where id = $1', [annId])), [{ name: 'Анна' }]);
  const nobody = player(); r = await send({ key: nobody, name: 'New', rename: true }); same('a new name before the first round is fine', [r.status, r.body.ok], [200, true]);

  // Places on the board, and rows the owner has hidden
  await sql('delete from public.scores'); const put = (id, score, hidden = false) => sql(`insert into public.scores (board, id, name, score, day, hidden) values ('best', $1, 'X', $2, 'winter', $3)`, [id.repeat(16), score, hidden]);
  await put('a', round.score + 10); await put('b', round.score + 5); await put('c', round.score); await put('d', 10); await put('e', round.score + 99, true);
  const eve = player(), eveId = idOf(eve); r = await send(from(round, { key: eve, name: 'Eve' })); same('place and number of players skip hidden rows', r.body.best, { of: 5, day: 'winter', rank: 3, score: round.score });
  await sql('update public.scores set hidden = true where id = $1', [eveId]); await wait('id:' + eveId, '21 seconds'); await sql(`update public.scores set score = 5 where id = $1`, [eveId]);
  await send(from(today, { key: eve, name: 'Eve' })); same('a hidden player stays hidden, on the daily board too', await sql('select hidden from public.scores where id = $1', [eveId]), [{ hidden: true }, { hidden: true }]);

  // What a visitor can do with the public key alone
  for (const role of ['anon', 'authenticated']) {
    ok(role + ' would have been able to write without the migration', Array.isArray(await as(role, 'insert into public.canary values (1) returning n')));
    const rows = await as(role, `select id, name, score, day from public.scores where board = 'best' order by score desc, at asc limit 50`);
    ok(role + ' can read the board, without hidden rows', rows.length === 4 && rows[0].id === 'a'.repeat(16) && !rows.some(q => q.id === eveId), JSON.stringify(rows));
    for (const [n, q] of [['add a score', `insert into public.scores (board, id, name, score, day) values ('best', 'ffffffffffffffff', 'F', 9, 'winter')`], ['change a score', 'update public.scores set score = 9'], ['delete a score', 'delete from public.scores'], ['empty the table', 'truncate public.scores'],
      ['read the hidden column', 'select hidden from public.scores'], ['search by the hidden column', 'select id from public.scores where hidden'], ['read every column', 'select * from public.scores'], ['read the limits', 'select * from public.score_limits'], ['clear the limits', 'delete from public.score_limits'],
      ['call score_gate', `select public.score_gate('x')`], ['call score_save', `select public.score_save('ffffffffffffffff', 'F', 9, 'winter', null)`]]) same(`${role} cannot ${n}`, await as(role, q), '42501');
  }

  // The limit for one internet address
  const ip = '198.51.100.7', gate = crypto.createHmac('sha256', env.salt).update(ip).digest('hex'), codes = {};
  for (let n = 0; n < 201; n++) { const s = (await send({ key: nobody, name: 'New', rename: true }, { ip })).status; codes[s] = (codes[s] || 0) + 1; }
  same('200 posts an hour from one address, then no more', codes, { 200: 200, 429: 1 });
  await refused('that goes for rounds too', from(round), 429, 'busy', { ip }); same('another address is not affected', (await send(from(round), { ip: '198.51.100.8' })).status, 200);
  same('a refused post does not use up the limit for everyone', (await sql(`select posts from public.score_limits where who = 'ip:${gate}'`))[0].posts > 200 && (await sql(`select posts from public.score_limits where who = 'all'`))[0].posts < 3000, true);
  await sql(`update public.score_limits set posts = 3000 where who = 'all'`); await refused('3000 posts an hour from everyone is the most', from(round), 429, 'busy', { ip: '198.51.100.9' }); await wait('all', '61 minutes');
  await wait('ip:' + gate, '61 minutes'); same('an hour later it works again', (await send(from(round), { ip })).status, 200);
  ok('addresses are only stored scrambled', !/198\.51|203\.0/.test(JSON.stringify(await sql('select who from public.score_limits'))));

  // Tidying up
  await wait('ip:' + gate, '25 hours'); const day = n => game.dateAt(now - n * 864e5);
  await sql(`insert into public.scores (board, id, name, score, day) values ($1, 'ffffffffffffffff', 'F', 9, 'winter'), ($2, 'ffffffffffffffff', 'F', 9, 'winter')`, [day(42), day(38)]);
  await sql(`update public.scores set at = now() - interval '1 year' where board = 'best'`); const kept = (await sql(`select 1 from public.scores where board = 'best'`)).length;
  await send(from(round)); same('limits are forgotten after a day', (await sql('select 1 from public.score_limits where who = $1', ['ip:' + gate])).length, 0);
  same('daily boards go after 40 days, not before', (await sql(`select board from public.scores where id = 'ffffffffffffffff'`)), [{ board: day(38) }]);
  same('the all-time board is kept', (await sql(`select 1 from public.scores where board = 'best'`)).length, kept + 1);

  // The tables would refuse a visitor who calls a function, but the functions themselves must be closed too
  same('only the server may use the functions', await sql(`select r.role, count(*)::int as n from pg_proc p, unnest(array['anon', 'authenticated', 'service_role']) r(role) where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.role, p.oid, 'execute') group by 1`), [{ role: 'service_role', n: 2 }]);

  // The things Supabase's security advisor looks for
  same('every table has row security and a policy', await sql(`select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname <> 'canary' and not (c.relrowsecurity and exists (select 1 from pg_policy p where p.polrelid = c.oid))`), []);
  same('every function has a fixed search path and no extra powers', await sql(`select proname from pg_proc where pronamespace = 'public'::regnamespace and (prosecdef or not coalesce('search_path=""' = any(proconfig), false))`), []);

  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL the test itself stopped:', e); process.exit(1); });
