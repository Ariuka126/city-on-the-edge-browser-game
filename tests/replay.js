// Checks that a round played again from its moves gives exactly the same score, and that altered rounds do not. A few seconds.
const path=require('path'),GAME='file://'+path.join(__dirname,'..','index.html');
const {chromium}=require('playwright');let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,x)};
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>ok('no errors',false,e.message));await p.goto(GAME);await p.waitForTimeout(400);await p.addScriptTag({path:path.join(__dirname,'bots.js')});
const r=await p.evaluate(()=>{const C=cityTest,o={same:0,n:0,most:0,events:{}};
 for(const day of Object.keys(C.DAY))for(const kind of ['nothing','casual','ok','good','masher'])for(let s=1;s<=8;s++){self.DAY=day;runBot(kind,s*977);const S=C.S,R=C.replay(S.seed,day,JSON.parse(JSON.stringify(S.log)));o.n++;o.most=Math.max(o.most,S.log.length/3);if(R&&R.score===S.score&&R.trust===S.trust&&R.k===S.k)o.same++;else o.bad=[day,kind,s,S.score,R&&R.score]}
 self.DAY='winter';runBot('good',42);const S=C.S,L=S.log;
 const cut=L.slice(3),late=L.slice();late[0]+=9e6;const wild=L.slice();wild[1]=77;const over=[...L,S.k+5,0,1];
 o.altered=[C.replay(S.seed,'winter',late),C.replay(S.seed,'winter',wild),C.replay(S.seed,'winter',over),C.replay(S.seed,'moon',L),C.replay(S.seed,'winter',L.slice(1)),C.replay(S.seed,'winter',[0,7,9]),C.replay(S.seed,'winter',[NaN,0,1])].map(x=>x===null);
 o.other=C.replay(S.seed+1,'winter',L)?.score!==S.score;
 // the same seed gives the same events, whatever the player does
 const ev=kind=>{const seen=[];self.DAY='naadam';const st=C.step;C.S=C.newGame(7,'naadam');return C.quiet(()=>{let last=0;while(C.S.t<200&&!C.S.over){C.S.trust=90;if(kind&&C.S.k%90===0){C.move('select',C.S.k/90%5);C.move(['bus','over','cut','crew'][C.S.k/90%4])}C.step(1/60);if(C.S.evN!==last){last=C.S.evN;const e=C.S.ev[C.S.ev.length-1];seen.push(e.k+e.d+Math.round(C.S.t))}}return seen.join()})};
 o.evA=ev(0);o.evB=ev(1);
 const days={};let twice=0,prev='';for(let i=0;i<365;i++){const d=C.daily(C.dateAt(Date.UTC(2027,0,1)+i*864e5));days[d.day]=(days[d.day]||0)+1}o.days=days;
 o.dates=[C.dateAt(Date.UTC(2027,0,1,15,59)),C.dateAt(Date.UTC(2027,0,1,16,1)),C.daily('2027-07-12').day,JSON.stringify(C.daily('2027-01-01'))===JSON.stringify(C.daily('2027-01-01'))];return o});
ok('every replay gives exactly the same score',r.same===r.n,`${r.same} of ${r.n}, most moves ${r.most} ${r.bad||''}`);ok('altered rounds are refused',r.altered.every(Boolean),r.altered.join());ok('another seed gives another score',r.other);ok('events do not depend on the player',r.evA===r.evB&&r.evA.length>20,r.evA===r.evB?r.evA:r.evA+' / '+r.evB);ok('daily days are mixed',Object.values(r.days).every(n=>n>90),JSON.stringify(r.days));ok('a new day starts at midnight in Ulaanbaatar',r.dates.join()==='2027-01-01,2027-01-02,naadam,true',r.dates.join());
console.log(bad?bad+' FAILED':'ALL PASS');await b.close()})();
