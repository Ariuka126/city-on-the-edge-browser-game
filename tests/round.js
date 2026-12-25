// Plays one full five-minute round with real taps or keys.
// node round.js phone|pc|idle winter|tsagaan|naadam     (idle does nothing, to check that you lose)
const path=require('path'),GAME='file://'+path.join(__dirname,'..','index.html'),shot=f=>path.join(__dirname,'shots',f);
const {chromium}=require('playwright');const who=process.argv[2],day=process.argv[3]||'winter';(async()=>{
const b=await chromium.launch();const phone=who!=='pc';const p=await b.newPage(phone?{viewport:{width:390,height:760},hasTouch:true,isMobile:true}:{viewport:{width:1366,height:768}});
let errs=0;p.on('pageerror',e=>{errs++;console.log('ERR',e.message)});p.on('console',m=>{if(['error','warning'].includes(m.type())){errs++;console.log('CON',m.text())}});
await p.goto(GAME);await p.waitForTimeout(800);
const hit=async s=>{const r=await p.locator(s).boundingBox();if(!r)return;const x=r.x+r.width/2,y=r.y+r.height/2;phone?await p.touchscreen.tap(x,y):await p.mouse.click(x,y)};
await hit(`[data-d=${day}]`);await p.waitForTimeout(400);await hit('#go2');const t0=Date.now();
const map=await p.locator('#cv').boundingBox();
const sel=async i=>{if(!phone&&i<5)return p.keyboard.press(String(i+1));const q=await p.evaluate(i=>[cityTest.pos[i][0],cityTest.pos[i][1]-20*cityTest.sc],i);phone?await p.touchscreen.tap(map.x+q[0],map.y+q[1]):await p.mouse.click(map.x+q[0],map.y+q[1])};
const K={bus:['#kB','b'],crew:['#kR','r'],cut:['#kC','c'],over:['#kO','o'],bat:['#kV','v']};let n=0;const use=a=>{n++;return phone?hit(K[a][0]):p.keyboard.press(K[a][1])};
let minute=0;
while(true){
 await p.waitForTimeout(700);
 const s=await p.evaluate(()=>{const C=cityTest,S=C.S,r=C.strainRate();return{mode:C.mode,t:S.t,trust:S.trust,j:C.jobs(),busy:S.crew.goal>=0||S.crew.need>0,eta:r?(1-S.strain)/r:99,fault:S.ev.find(e=>e.k==='fault'&&e.warn>0)?.d??-1,next:S.d.findIndex((d,i)=>!d.dark&&C.threat(i)>=0&&S.d[C.threat(i)].sp>14),safe:S.d.map((d,i)=>C.threat(i)<0),hold:S.hold,chg:C.charging(),od:S.od,heat:S.heat,plant:S.plant,bat:S.bat,on:S.batOn,sup:C.supply(),dem:C.demand(),money:S.money,up:S.up,w:S.d.map(d=>d.w),cd:S.busCd,dark:S.d.map(d=>d.dark),need:S.d.map((d,i)=>C.needOf(i,1)),risk:C.atRisk(),sel:S.sel}});
 if(s.mode!=='play')break; if(who==='idle')continue;
 if(s.t>60*(minute+1)){minute++;await p.screenshot({path:shot(`${who}-${day}-t${minute}.png`)});}
 if(s.od&&(s.heat>.5||s.sup-32>s.dem+2)){await use('over');continue}
 const cut=s.fault>=0&&!s.dark[s.fault]?s.fault:s.next;if(cut>=0){await sel(cut);await use('cut');continue}   // a warning: cut it in time
 if(s.hold?s.sup>s.dem+10:s.eta<6&&s.chg){n++;phone?await hit('#bE'):await p.keyboard.press('e');continue}
 if(s.j.length&&!s.busy){const o=s.j.includes(5)?5:s.j.find(n=>n<5&&s.dark[n]===2)??s.j[0];if(s.sel!==o)await sel(o);await use('crew');continue}
 if(s.eta<9){if(!s.on&&s.bat>60){await use('bat');continue}if(!s.od&&s.heat<.3&&!s.plant){await use('over');continue}if(s.eta<5&&s.risk>=0){await sel(s.risk);await use('cut');continue}}
 if(s.on&&s.sup-22>s.dem+3){await use('bat');continue}
 const c=s.dark.findIndex((d,i)=>d===1&&s.safe[i]&&s.fault!==i);if(c>=0&&s.sup>s.dem+s.need[c]){await sel(c);await use('cut');continue}
 const k=[1,0,3,2].sort((a,b)=>s.up[a]-s.up[b])[0];if(s.up[k]<3&&s.money>=[200,380,600][s.up[k]]){await hit('#u'+k);n++;continue}
 const m=s.w.indexOf(Math.max(...s.w));if(s.w[m]>24&&s.cd<=0){if(s.sel!==m)await sel(m);await use('bus')}
}
await p.waitForTimeout(900);await p.screenshot({path:shot(`${who}-${day}-end.png`)});
console.log(who,day,'real seconds',((Date.now()-t0)/1000).toFixed(0),'| actions',n,'|',await p.textContent('#eH'),'|',await p.textContent('#eP'),'| score',await p.textContent('#eS'),'best',await p.textContent('#eB'),'| errors',errs,'| quality',await p.evaluate(()=>cityTest.frameQuality));
await hit('#again');await p.waitForTimeout(400);console.log(who,'replay:',await p.evaluate(()=>cityTest.mode+' t='+cityTest.S.t.toFixed(1)+' trust='+cityTest.S.trust.toFixed(0)+' score='+cityTest.S.score.toFixed(0)));
await b.close();})();
