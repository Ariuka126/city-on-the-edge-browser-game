// Lets simulated players of different skill play many rounds of each day. Use it after changing the numbers in TUNE.
// node balance.js                                      the game as it is
// node balance.js '[["naadam",{"power":1.05}]]' 100     try a number first, 100 rounds each
const path=require('path'),GAME='file://'+path.join(__dirname,'..','index.html'),shot=f=>path.join(__dirname,'shots',f);
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const G=JSON.parse(process.argv[2]||'[["winter",{}],["tsagaan",{}],["naadam",{}]]');const N=+process.argv[3]||60;const out=[];let i=0;
await Promise.all([0,1,2,3].map(async()=>{const p=await b.newPage();await p.goto(GAME);await p.waitForTimeout(400);await p.addScriptTag({path:path.join(__dirname,'bots.js')});
while(i<G.length){const k=i++,[d,o,t]=G[k];const r=await p.evaluate(([d,o,t,n])=>{self.DAY=d;Object.assign(cityTest.TUNE.days[d],o);Object.assign(cityTest.TUNE,t||{});self.KINDS=['nothing','novice','casual','ok','good'];return batch(n)},[d,o,t,N]);
out[k]=JSON.stringify(G[k])+'\n'+r.split('\n').map(l=>'  '+l.replace(/ blackouts.*rode2700/,' rode2700').replace(/lost.*/,'')).join('\n');}}));console.log(out.join('\n'));await b.close()})();
