// Copies the game's rules out of index.html, so the leaderboard server plays by exactly the same rules.
//   node supabase/build.js           write the copy
//   node supabase/build.js --check   change nothing, only complain if the copy is out of date
const fs = require('fs'), path = require('path');
const GAME = path.join(__dirname, '..', 'index.html');
const COPY = path.join(__dirname, 'functions', 'score', 'rules.js');

const page = fs.readFileSync(GAME, 'utf8');
const from = page.indexOf('/* RULES BEGIN'), to = page.indexOf('/* RULES END */');
if (from < 0 || to < from) { console.error('Could not find RULES BEGIN and RULES END in index.html'); process.exit(1); }

const wanted = `// GENERATED FILE, DO NOT EDIT. This is a copy of the rules in index.html.
// To change it, edit index.html and then run: node supabase/build.js

${page.slice(from, to).trimEnd()}

export { RULES, DAY, DAY_IDS, TUNE, replay, daily, dateAt };
`;

if (process.argv.includes('--check')) {
  const now = fs.existsSync(COPY) ? fs.readFileSync(COPY, 'utf8') : '';
  if (now !== wanted) { console.error('rules.js is out of date. Run: node supabase/build.js'); process.exit(1); }
  console.log('rules.js is up to date');
} else {
  fs.writeFileSync(COPY, wanted);
  console.log('Wrote ' + path.relative(process.cwd(), COPY));
}
