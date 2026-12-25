// Checks electric buses, spreading blackouts, rush hours and failing transformers. A few seconds.
const path = require('path'), GAME = 'file://' + path.join(__dirname, '..', 'index.html');
const { chromium } = require('playwright'); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', n, x); };
(async () => {
  const b = await chromium.launch();
  const open = async o => { const p = await b.newPage(o); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(GAME); await p.waitForTimeout(400); return p; };

  await Promise.all([
    (async () => { // the rules, without waiting for real time
      const p = await open({ viewport: { width: 390, height: 760 }, locale: 'en-US' });
      const r = await p.evaluate(() => {
        const C = cityTest, T = C.TUNE, o = {}, run = s => { for (let i = 0; i < s * 60; i++) C.step(1 / 60); };
        const calm = (seed = 5) => { const S = C.S = C.newGame(seed, 'winter'); S.nextEv = 1e9; S.pk = 9; S.od = 0; S.need = .5; return S; };   // no events, plenty of power
        return C.quiet(() => {
          // spreading
          let S = calm(); S.d[1].dark = 2; S.crew.at = 4; run(T.spreadAfter - T.spreadWarn - .5); o.early = S.d[1].to; run(1); const to = S.d[1].to; o.warned = to >= 0 && C.threat(to) === 1; run(T.spreadWarn); o.jumped = S.d[to].dark === 2 && S.n.spread === 1;
          S = calm(); S.d[1].dark = 2; run(T.spreadAfter - T.spreadWarn + 1); const q = S.d[1].to; C.move('select', q); C.move('cut'); const sc = S.score; run(T.spreadWarn); o.blocked = S.n.blocked === 1 && S.n.spread === 0 && S.d[q].dark === 1 && S.score - sc > 300; C.move('cut'); o.backOn = S.d[q].dark === 0;
          S = calm(); S.d[1].dark = 2; S.crew.at = 1; C.move('select', 1); C.move('crew'); run(T.fixBlackout + 1); o.fixed = S.d[1].dark === 0 && S.d[1].to < 0; run(T.spreadAfter + 1); o.noSpread = S.n.spread === 0;
          // transformer
          const boom = cut => { const S = calm(); S.ev = [{ k: 'fault', d: 3, warn: 2, left: 4 }]; if (cut) { C.move('select', 3); C.move('cut'); } run(2.2); return S; };
          S = boom(0); o.boom = S.d[3].dark === 2 && S.n.blackout === 1; S = boom(1); o.saved = S.d[3].dark === 1 && S.n.blackout === 0 && S.n.blocked === 1;
          // rush hours: always at the same two times
          const at = seed => { const S = C.S = C.newGame(seed, 'naadam'), L = []; let on = 0; while (S.t < 290) { S.trust = 90; C.step(1 / 60); const e = C.active('peak'); if (e && !on) L.push(Math.round(S.t)); on = !!e; } return L.join(); };
          o.rush = [at(1), at(2)]; S = calm(); run(1); const w0 = S.d[0].w; run(1); const slow = S.d[0].w - w0; S.ev = [{ k: 'peak', d: -1, warn: 0, left: 9 }]; const w1 = S.d[0].w; run(.5); o.rushBusy = (S.d[0].w - w1) * 2 / slow;
          // electric buses
          S = calm(); o.start = S.bus.map(b => b.e).join(''); run(10); o.drains = S.bus[0].c < 1 && S.bus[1].c === 1;
          S.bus[0].c = .1; let n = 0; while (!S.bus[0].chg && n++ < 3000) C.step(1 / 60); const dem = C.demand(); o.plugs = S.bus[0].chg === 1; S.bus[0].chg = 0; o.uses = Math.round((dem - C.demand()) * 10) / 10; S.bus[0].chg = 1; const c0 = S.bus[0].c; run(1); o.fills = S.bus[0].c > c0; C.move('charge'); run(.1); o.hold = S.hold === 1 && C.charging() === 0; run(8); o.holds = C.charging() === 0;
          S.bus[0].c = 0; const x = S.bus[0]; o.crawl = (() => { const v = c => { const S = calm(); S.bus[0].c = c; run(.6); const a = S.bus[0].t; run(.5); return S.bus[0].t - a; }; return v(0) / v(1); })();
          S = calm(); S.money = 5000; for (let i = 0; i < 3; i++) C.move('up', 3); o.all = S.bus.every(b => b.e) && S.up[3] === 3; o.max = C.act.up(3) !== true; o.log = JSON.stringify(S.log.slice(-3)) !== '[]' && C.ACTS.includes('charge');
          // a round with holds and electric upgrades plays again exactly
          S = C.S = C.newGame(99, 'tsagaan'); while (!S.over) { if (S.k % 240 === 0) C.move('charge'); if (S.k % 600 === 0) C.move('up', 3); if (S.k % 90 === 0) { C.move('select', S.k / 90 % 5); C.move(S.k % 180 ? 'bus' : 'crew'); } C.step(1 / 60); }
          const R = C.replay(S.seed, S.day, S.log); o.replay = R && R.score === S.score && S.up[3] > 0; const w = S.log.slice(); w[w.lastIndexOf(10) + 1] = 9; o.wrong = C.replay(S.seed, S.day, w) === null;
          return o;
        });
      });
      ok('no spread before the warning', r.early === -1, r.early); ok('the next district is warned', r.warned); ok('an unrepaired blackout jumps to a neighbour', r.jumped);
      ok('cutting the neighbour blocks it and pays points', r.blocked); ok('the neighbour can be turned back on', r.backOn); ok('a repaired blackout does not spread', r.fixed && r.noSpread);
      ok('a transformer causes a blackout', r.boom); ok('cutting power first saves the district', r.saved);
      ok('two rush hours, at the same times for everyone', r.rush[0] === r.rush[1] && r.rush[0].split(',').length === 2, r.rush.join(' / ')); ok('rush hour brings more people', r.rushBusy > 1.2 && r.rushBusy < 1.4, r.rushBusy.toFixed(2));
      ok('one electric bus at the start', r.start === '100', r.start); ok('only electric buses use charge', r.drains); ok('a low bus plugs in by itself', r.plugs); ok('charging uses city power', r.uses === 8, r.uses); ok('charging fills the bus', r.fills); ok('hold stops charging', r.hold && r.holds);
      ok('an empty bus crawls', r.crawl > .3 && r.crawl < .45, r.crawl.toFixed(2)); ok('the Electric upgrade works three times', r.all && r.max); ok('charging is written down as a move', r.log); ok('a round with charging plays again exactly', r.replay); ok('a wrong charging move is refused', r.wrong);
      ok('rules: no errors', !p.errs.length, p.errs.join());
    })(),
    (async () => { // the button by touch, and every new message in both languages
      const p = await open({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'mn-MN' });
      await p.tap('#go2'); await p.waitForTimeout(300); const hold = () => p.evaluate(() => cityTest.S.hold);
      await p.tap('#bE'); ok('tap the bus bar to hold charging', await hold() === 1); await p.waitForTimeout(200); ok('the bar says so', /зогссон/.test(await p.textContent('#bE')), await p.textContent('#bE')); await p.tap('#bE'); ok('tap again to charge', await hold() === 0);
      const box = await p.locator('#bE').boundingBox(); ok('the bar is big enough for a thumb', box.height >= 44, Math.round(box.height) + ' px');
      await p.evaluate(() => { const S = cityTest.S; S.d[2].dark = 2; S.d[2].sp = cityTest.TUNE.spreadAfter - cityTest.TUNE.spreadWarn - .1; S.trust = 90; S.money = 700; S.bus[0].c = .2; S.sel = 3; });
      await p.waitForFunction(() => cityTest.S.d[2].to >= 0); await p.waitForTimeout(300); const to = await p.evaluate(() => cityTest.S.d[2].to); await p.evaluate(i => { cityTest.S.sel = i; }, to); await p.waitForTimeout(250);
      ok('the cut button offers to block it', /Тархахгүй/.test(await p.textContent('#kC')), await p.textContent('#kC')); await p.screenshot({ path: path.join(__dirname, 'shots', 'spread-phone.png') });
      await p.tap('#kC'); await p.waitForFunction(() => cityTest.S.n.blocked === 1, null, { timeout: 12000 }); ok('blocked with a real tap', true); await p.tap('#u3'); ok('buy an electric bus', await p.evaluate(() => cityTest.S.bus.filter(b => b.e).length) === 2);
      await p.evaluate(() => { const S = cityTest.S; S.d.forEach(d => { d.dark = 0; }); S.ev = [{ k: 'fault', d: 0, warn: .3, left: 3 }, { k: 'peak', d: -1, warn: .3, left: 3 }]; S.bus[0].c = .0001; }); await p.waitForTimeout(900);
      await p.evaluate(() => { const C = cityTest, S = C.S; S.d.forEach(d => { d.dark = 0; }); S.d[0].dark = 1; S.ev = [{ k: 'fault', d: 0, warn: .2, left: 3 }]; S.up[3] = 2; S.money = 900; }); await p.waitForTimeout(500); await p.tap('#u3'); await p.waitForTimeout(200);
      await p.evaluate(() => { const S = cityTest.S; S.n.spread = 3; S.n.blocked = 2; S.lost.blackout = 40; S.darkBy[1] = 30; S.t = 299.8; S.trust = 60; }); await p.waitForFunction(() => cityTest.mode === 'end'); await p.waitForTimeout(600);
      ok('the end screen counts spreads', /3 удаа/.test(await p.textContent('#why')), await p.textContent('#why')); ok('Firebreak badge', /Хотын хамгаалагч/.test(await p.textContent('#won')));
      await p.tap('#rw2'); await p.waitForTimeout(300); const miss = await p.evaluate(() => [...cityTest.missed]); ok('every new line is translated', !miss.length, miss.join(' | ')); ok('phone: no errors', !p.errs.length, p.errs.join());
    })(),
    (async () => { // the key on a computer
      const p = await open({ viewport: { width: 1366, height: 640 }, locale: 'en-US' }); await p.click('#go2'); await p.waitForTimeout(300);
      await p.keyboard.press('e'); ok('key E holds charging', await p.evaluate(() => cityTest.S.hold) === 1); await p.click('#bE'); ok('click charges again', await p.evaluate(() => cityTest.S.hold) === 0);
      const f = await p.evaluate(() => document.querySelector('#u3').getBoundingClientRect().bottom <= innerHeight); ok('all four upgrades fit on a small laptop', f); ok('computer: no errors', !p.errs.length, p.errs.join());
    })()
  ]);
  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
