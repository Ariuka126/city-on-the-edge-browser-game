// GENERATED FILE, DO NOT EDIT. This is a copy of the rules in index.html.
// To change it, edit index.html and then run: node supabase/build.js

/* RULES BEGIN. The leaderboard server runs a copy of everything down to RULES END, so it can play a
   round again and work out the score itself. After changing anything here, update the server too. */
/* =====================================================================
   DIFFICULTY NUMBERS. Change these to make the game easier or harder.
   Nothing else in the file needs to change.
   ===================================================================== */
const TUNE = {
  roundSeconds: 300,        // length of one round in real seconds

  // Public trust (0 to 100)
  startTrust: 75,           // higher = easier
  trustGain: 0.30,          // trust won back each second while all is well
  blackoutPain: 0.95,       // trust lost each second per blacked-out district
  cutPain: 0.50,            // trust lost each second per district you cut on purpose
  crowdPain: 0.60,          // trust lost each second per overcrowded stop
  coldAfter: 14,            // seconds in the dark before the pain gets 50% worse

  // Electricity
  coalPower: 91,            // higher = easier
  windMin: 6, windMax: 28,  // wind keeps changing between these
  powerNeed: 1.0,           // all electricity demand. 1.1 = 10% harder
  batterySize: 300, batteryPower: 22,
  overdrivePower: 32,       // extra power while overdrive is on
  overdriveSeconds: 15,     // seconds until the plant is certain to break
  blackoutSpeed: 1.0,       // how fast a shortage becomes a blackout

  // Buses and passengers
  passengers: 1.0,          // number of passengers. 1.2 = 20% harder
  crowdLimit: 40,           // people a stop can hold before they get angry
  busSeats: 20, busSpeed: 1.0,
  sendBusWait: 5,           // seconds between "Send bus" presses

  // How failures spread
  jamGrowth: 0.05,          // how fast jams build in a dark district
  jamSpread: 0.016,         // how fast jams leak to neighbours
  jamSlow: 0.68,            // how much a full jam slows buses and crews (0 to 1)

  // Random events
  firstEvent: 24, eventGapStart: 21, eventGapEnd: 12,   // seconds
  coldSnapNeed: 1.24,       // power demand during a cold snap
  fuelDelayPower: 0.72,     // share of coal power left during a fuel delay
  concertCrowd: 46,         // extra people when a concert ends
  wrestlingCrowd: 58,       // the same for the wrestling final
  stadiumCrowd: 60,         // the same for the Naadam opening
  raceCrowd: 52,            // the same for the horse races
  smogSlow: 0.70,           // bus speed in thick smog. The wind also stops
  visitCrowd: 1.80,         // passengers everywhere while families visit
  visitPay: 2,              // each passenger pays this many times more then
  kitchenNeed: 1.18,        // power demand while everyone cooks
  stormJolt: 0.45,          // how far lightning pushes the grid towards a blackout (0 to 1)
  stormSlow: 0.85,          // bus speed in a thunderstorm

  // The three days you can play. 1.1 = 10% more
  days: {
    winter:  { power: 1.00, people: 1.00, coal: 1.00 },
    tsagaan: { power: 1.02, people: 0.93, coal: 0.98 },
    naadam:  { power: 1.01, people: 1.00, coal: 0.92 }
  },

  // Rush hours: when they start (0 = morning, 1 = midnight), and what they do
  rushTimes: [0.083, 0.639],
  rushCrowd: 1.30,          // passengers everywhere during a rush hour
  rushPay: 1.5,             // each passenger pays this many times more then

  // Electric buses
  evSpeed: 1.25, evPay: 1.5,   // faster, and each passenger earns more
  evDrain: 0.018,           // battery used each second of driving (1 = full)
  evCold: 1.6,              // a cold snap drains batteries this many times faster
  evLow: 0.30,              // plugs in by itself below this
  evCharge: 0.10,           // battery gained each second while charging
  evPower: 8,               // electricity each charging bus takes from the city
  evEmpty: 0.45,            // speed of a bus with an empty battery

  // Blackouts that spread
  spreadAfter: 18,          // seconds until an unrepaired blackout jumps to a neighbour
  spreadWarn: 8,            // how many of those seconds you can see it coming

  // Repairs, upgrades, scoring
  crewSpeed: 1.3, fixBlackout: 5, fixBus: 4, fixPlant: 7,
  upgradeCost: [200, 380, 600],
  comboStep: 40, comboMax: 5
};

/* ---------- City data (made-up numbers) ---------- */
const NAME = ['Songino','Chingeltei','Sükhbaatar','Bayanzürkh','Khan-Uul','Coal plant'];
const NEED = [20,16,27,23,18], CROWD = [1.2,1.05,1.6,1.35,1.05];
const NEAR = [[1,2],[0,2,3],[0,1,3,4],[1,2,4],[2,3]];
const DIST = [[0,5,5.5,9.5,7,4],[5,0,4,6,7.5,7],[5.5,4,0,5,4.5,5],[9.5,6,5,0,6,8.5],[7,7.5,4.5,6,0,5],[4,7,5,8.5,5,0]];
const POWER_DAY = [[0,.8],[.12,1.02],[.3,.95],[.5,.95],[.65,1.12],[.8,1.3],[.92,1.24],[1,1.1]];
const CROWD_DAY = [[0,.9],[.1,1.3],[.25,.95],[.5,1],[.66,1.45],[.82,1.5],[1,1]];
const PLANT = 5;
const UP = [['Seats','+7 seats, 10% faster'],['Power','+9 power, bigger battery'],['Crew','40% faster, clears jams'],['Electric','One more electric bus']];
// What each event does. The words in quotes after need, coal, slow, crowd, all and pay name a number in TUNE.
const EVT = {
  fault:    {i:'bolt', soon:'{0} transformer fails in',now:'{0} transformer',dur:4,named:1,fault:1,why:'a transformer burned out'},
  peak:     {i:'people',soon:'Rush hour in',       now:'Rush hour',      dur:20,all:'rushCrowd',pay:'rushPay',say:'Rush hour! Every stop fills up, and fares pay more'},
  cold:     {i:'snow', soon:'Cold snap in',        now:'Cold snap',      dur:22,need:'coldSnapNeed',chill:1,say:'Cold snap! Homes need more power',why:'the cold snap hit'},
  concert:  {i:'note', soon:'{0} concert ends in', now:'{0} crowd',      dur:14,crowd:'concertCrowd',named:1,say:'The concert is over. Send buses to {0}'},
  bus:      {i:'bus',  soon:'Bus failing in',      now:'',               dur:0},
  fuel:     {i:'truck',soon:'Fuel delay in',       now:'Fuel delay',     dur:24,coal:'fuelDelayPower',say:'Coal trucks are late. Less power for a while',why:'the coal was late'},
  smog:     {i:'haze', soon:'Smog in',             now:'Smog',           dur:20,slow:'smogSlow',wind:0,say:'Thick smog. Buses crawl and the wind has stopped',why:'the smog stopped the wind'},
  wrestling:{i:'medal',soon:'Wrestling final ends in',now:'Wrestling crowd',dur:15,crowd:'wrestlingCrowd',d:3,say:'We have a champion! Send buses to {0}'},
  visits:   {i:'gift', soon:'Family visits in',    now:'Family visits',  dur:16,all:'visitCrowd',pay:'visitPay',say:'Families are visiting. Every stop is busy, and fares are doubled'},
  buuz:     {i:'bowl', soon:'Buuz time in',        now:'Buuz time',      dur:18,need:'kitchenNeed',say:'Every kitchen is steaming buuz. Homes need more power',why:'every kitchen steamed buuz at once'},
  opening:  {i:'flag', soon:'Naadam opening ends in',now:'Stadium crowd',dur:15,crowd:'stadiumCrowd',d:4,say:'The opening ceremony is over. Send buses to {0}'},
  race:     {i:'horse',soon:'Horse race ends in',  now:'Race crowd',     dur:15,crowd:'raceCrowd',d:0,say:'The horses are in! Send buses to {0}'},
  storm:    {i:'storm',soon:'Thunderstorm in',     now:'Thunderstorm',   dur:18,slow:'stormSlow',wind:1,jolt:'stormJolt',say:'Lightning hit the grid! Strong wind, slow roads',why:'lightning hit the grid'},
  fry:      {i:'bowl', soon:'Khuushuur rush in',   now:'Khuushuur rush', dur:18,need:'kitchenNeed',say:'Every stall is frying khuushuur. Homes need more power',why:'every stall fried khuushuur at once'}
};
const DAY = {
  winter: {n:'Winter day', i:'snow',deck:['cold','concert','bus','fuel','smog','wrestling','fault'],p:'Keep the buses moving and the lights on until midnight.',hi:'Good morning. Keep the city running'},
  tsagaan:{n:'Tsagaan Sar',i:'gift',deck:['cold','visits','bus','buuz','wrestling','fuel','fault'], p:'Families visit all over the city and every kitchen steams buuz.',hi:'Happy Tsagaan Sar! Get everyone to their family'},
  naadam: {n:'Naadam',     i:'flag',deck:['opening','race','bus','fry','storm','fuel','fault'],     p:'Stadium crowds, horse races and summer storms.',hi:'Happy Naadam! The whole city is going out'}
};
const DAY_IDS = Object.keys(DAY);
const RULES = 3, STEP = 1/60;   // raise RULES when a change here would give an old round a different score

const clamp = (v,a,b) => v<a?a:v>b?b:v;
const curve = (c,x) => { for(let i=1;i<c.length;i++) if(x<=c[i][0]){const a=c[i-1],b=c[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);} return c[c.length-1][1]; };
const clock = t => { const m=Math.floor((6+18*Math.min(1,t/TUNE.roundSeconds))*6)*10; return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };

/* ---------- Game state: plain data only ---------- */
let S, emit = () => {};
function newGame(seed,day='winter'){
  seed=(seed??Math.random()*2**31)|0;
  return {day,seed,rs:seed,ro:seed^0x5bd1e995,k:0,log:[],t:0,over:0,trust:TUNE.startTrust,score:0,money:0,combo:1,cm:0,up:[0,0,0,0],hold:0,pk:0,sel:2,
    d:NEED.map(()=>({w:6,dark:0,dt:0,jam:0,full:0,sp:0,to:-1})),
    bus:[0,2,3].map((n,i)=>({at:n,from:n,to:-1,t:0,goal:-1,load:0,wait:.4+i*.5,broken:0,will:0,e:i?0:1,c:1,chg:0,plug:0})),
    crew:{at:2,from:2,to:-1,t:0,goal:-1,work:0,need:0},
    line:[0,1,2,3,4],draw:null,last:[-9,-9,-9,-9,-9],busCd:0,
    od:0,heat:0,plant:0,bat:TUNE.batterySize*.6,batOn:0,strain:0,wind:18,windTo:20,windT:6,
    ev:[],nextEv:TUNE.firstEvent,bag:[],evN:0,tut:0,need:1,
    lost:{blackout:0,cut:0,crowd:0},darkBy:[0,0,0,0,0],crowdBy:[0,0,0,0,0],cutBy:[0,0,0,0,0],n:{blackout:0,plant:0,fixed:0,rode:0,combo:1,spread:0,blocked:0},first:null};
}
// Two streams of chance: 'rs' for wind and events, 'ro' for overdrive. So what you do never changes which events come.
function rnd(q='rs'){ let t=S[q]=(S[q]+0x6D2B79F5)|0; t=Math.imul(t^t>>>15,1|t); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
const active = k => S.ev.find(e=>e.k===k&&e.warn<=0);
const today = () => TUNE.days[S.day]||TUNE.days.winter;
const effect = f => S.ev.reduce((a,e)=>e.warn<=0&&EVT[e.k][f]?a*TUNE[EVT[e.k][f]]:a,1);   // e.g. effect('need') = extra power demand right now
const crowdAt = i => S.ev.find(e=>e.warn<=0&&e.d===i&&EVT[e.k].crowd);
const batMax = () => TUNE.batterySize*(1+.35*S.up[1]);
const seats = () => TUNE.busSeats+7*S.up[0];
function needOf(i,raw){
  const d=S.d[i]; if(d.dark&&!raw) return 0;
  let v=NEED[i]*TUNE.powerNeed*today().power*S.need*effect('need')*curve(POWER_DAY,S.t/TUNE.roundSeconds);
  if(crowdAt(i)) v*=1.25;
  for(const n of NEAR[i]) if(S.d[n].dark===2) v*=1.05;   // neighbours carry the extra load
  return v;
}
const charging = () => S.bus.filter(b=>b.chg).length;
const demand = () => S.d.reduce((a,_,i)=>a+needOf(i),0)+charging()*TUNE.evPower;
const threat = i => S.d.findIndex(d=>d.dark===2&&d.to===i);   // which blackout is about to jump to district i, or -1
function supply(){
  let c=TUNE.coalPower*today().coal*(S.plant?.5:1)*effect('coal');
  if(S.od) c+=TUNE.overdrivePower;
  return c+S.wind+9*S.up[1]+(S.batOn?TUNE.batteryPower:0);
}
const atRisk = () => { let b=-1,m=0; S.d.forEach((d,i)=>{const n=needOf(i); if(n>m){m=n;b=i;}}); return b; };
const strainRate = () => { const n=demand(),s=supply(); return n>s ? ((n-s)/n*1.05+.02)*TUNE.blackoutSpeed : 0; };
const broken = n => (n<5&&S.d[n].dark===2)||(n===PLANT&&!!S.plant)||S.bus.some(b=>b.broken&&b.at===n);
const jobs = () => [0,1,2,3,4,5].filter(broken);

/* ---------- Movement, shared by buses and the crew ---------- */
const jamAt = n => n<5?S.d[n].jam:0;
function go(m,to){ m.from=m.at; m.to=to; m.t=0; m.at=-1; }
function redirect(m,d){
  if(m.at>=0){ if(m.at!==d) go(m,d); m.goal=d; return; }
  const L=DIST[m.from][m.to];
  if(m.to!==d && m.t*L+DIST[m.from][d] < (1-m.t)*L+DIST[m.to][d]){ [m.from,m.to]=[m.to,m.from]; m.t=1-m.t; }
  m.goal=d;
}
function travel(m,v,dt){
  const slow=1-TUNE.jamSlow*(jamAt(m.from)+jamAt(m.to))/2;
  m.t+=dt*v*slow/DIST[m.from][m.to];
  if(m.t<1) return false;
  m.at=m.to; m.to=-1; m.t=0;
  if(m.goal>=0&&m.goal!==m.at){ go(m,m.goal); return false; }
  return true;
}
function eta(m,d){
  if(m.at===d) return 0;
  if(m.at>=0) return DIST[m.at][d];
  const L=DIST[m.from][m.to]; if(m.to===d) return (1-m.t)*L;
  return Math.min(m.t*L+DIST[m.from][d],(1-m.t)*L+DIST[m.to][d]);
}
function nextStop(n){
  const k=S.line.indexOf(n); if(k>=0) return S.line[(k+1)%S.line.length];
  return S.line.reduce((a,b)=>DIST[n][b]<DIST[n][a]?b:a);
}

/* ---------- One small step of the simulation ---------- */
function step(dt){
  if(S.over) return;
  S.k++; const x=S.t/TUNE.roundSeconds;
  if(!S.tut) S.t+=dt;
  // wind
  S.windT-=dt; if(S.windT<=0){ S.windT=6+rnd()*7; S.windTo=TUNE.windMin+rnd()*(TUNE.windMax-TUNE.windMin); }
  const gust=S.ev.find(e=>e.warn<=0&&EVT[e.k].wind!=null);   // smog stops the wind, a storm drives it
  S.wind+=((gust?(EVT[gust.k].wind?TUNE.windMax+4:TUNE.windMin):S.windTo)-S.wind)*dt*(gust?.7:.35);
  // overdrive: push your luck
  if(S.od){
    S.heat+=dt/TUNE.overdriveSeconds;
    const h=S.heat-.35, risk=h>0?h*h*1.1:0;
    if(S.heat>=1||rnd('ro')<risk*dt){ S.od=0; S.heat=.5; if(!S.tut){ S.plant=1; S.n.plant++; emit('plant'); } else emit('odoff'); }
  } else S.heat=Math.max(0,S.heat-dt/26);
  // battery
  const sup=supply(), dem=demand();
  if(S.batOn){ S.bat-=TUNE.batteryPower*dt; if(S.bat<=0){ S.bat=0; S.batOn=0; emit('flat'); } }
  else if(sup>dem) S.bat=Math.min(batMax(),S.bat+Math.min(9,sup-dem)*dt);
  // a shortage strains the grid until something goes dark
  const r=strainRate();
  if(r>0){ S.strain+=r*dt; if(S.tut) S.strain=Math.min(S.strain,.85); if(S.strain>=1) blackout(atRisk()); }
  else S.strain=Math.max(0,S.strain-dt*.22);
  // districts
  let dark=0, full=0; const jam0=S.d.map(d=>d.jam), all=effect('all'), clear=1+.4*S.up[2];
  S.d.forEach((d,i)=>{
    if(d.dark){
      const bo=d.dark===2; dark++; d.dt+=dt;
      hurt(bo?'blackout':'cut',(bo?TUNE.blackoutPain:TUNE.cutPain)*(d.dt>TUNE.coldAfter?1.5:1)*dt); (bo?S.darkBy:S.cutBy)[i]+=dt;
      d.jam+=TUNE.jamGrowth*(bo?1:.7)/clear*dt;
    } else d.jam-=.045*clear*dt;
    for(const n of NEAR[i]) if(jam0[n]>.45) d.jam+=TUNE.jamSpread*jam0[n]*dt;
    if(S.bus.some(b=>b.broken&&b.at===i)) d.jam+=.055*dt;
    d.jam=clamp(d.jam,0,1);
    let inc=CROWD[i]*TUNE.passengers*curve(CROWD_DAY,x)*(1+.25*x)*today().people*all;
    const con=crowdAt(i); if(con&&con.left>EVT[con.k].dur-5) inc+=TUNE[EVT[con.k].crowd]/5;
    if(!S.tut) d.w=Math.min(99,d.w+inc*dt);
    const f=d.w>TUNE.crowdLimit;
    if(f){ full++; hurt('crowd',TUNE.crowdPain*(d.w>70?1.5:1)*dt); S.crowdBy[i]+=dt; }
    if(f&&!d.full){ S.combo=Math.max(1,S.combo-1); S.cm=0; emit('full',i); }
    d.full=f?1:0;
  });
  if(!S.tut) spread(dt);
  if(!dark&&!full) S.trust=Math.min(100,S.trust+TUNE.trustGain*dt);
  if(!S.tut) S.score+=(5-dark)*1.5*S.combo*dt;
  // buses
  S.busCd=Math.max(0,S.busCd-dt);
  for(const b of S.bus){
    if(b.broken){ b.chg=0; continue; }
    if(b.at>=0){
      if(b.chg){ // plugged in at a stop
        b.c=Math.min(1,b.c+TUNE.evCharge*(S.up[3]>2?2:1)*dt);
        if(b.c<1&&!S.hold&&!S.d[b.at].dark) continue; b.chg=0;
      }
      b.wait-=dt;   // buses keep a gap so they do not bunch up
      if(b.wait<=0&&(S.tut||S.t-S.last[b.at]>=3)){ S.last[b.at]=S.t; const n=nextStop(b.at); if(n!==b.at) go(b,n); else b.wait=1; }
      continue;
    }
    const v=TUNE.busSpeed*(1+.1*S.up[0])*(b.goal>=0?1.6:1)*(active('cold')?.87:1)*effect('slow')*(b.e?(b.c>0?TUNE.evSpeed:TUNE.evEmpty):1);
    b.chg=0; if(b.e&&b.c>0&&!S.tut){ b.c-=TUNE.evDrain*(active('cold')?TUNE.evCold:1)*dt; if(b.c<=0){ b.c=0; emit('evflat'); } }
    if(travel(b,v,dt)) serve(b);
  }
  // repair crew
  const c=S.crew, cv=TUNE.crewSpeed*(1+.4*S.up[2]);
  if(c.at<0){ if(travel(c,cv,dt)){ c.goal=-1; startWork(); } }
  else if(c.need>0){
    if(!broken(c.at)) c.need=c.work=0;
    else { c.work+=dt*(1+.4*S.up[2])/(1+jamAt(c.at)*.8); if(c.work>=c.need) finishWork(); }
  }
  events(dt);
  if(S.tut){ S.trust=Math.max(S.trust,60); return; }
  if(S.trust<=0){ S.trust=0; S.over=-1; }
  else if(S.t>=TUNE.roundSeconds){ S.over=1; S.score+=S.trust*25; }
  if(S.over) emit('end');
}
function hurt(k,p){ if(S.tut) return; S.trust-=p; S.lost[k]+=p; }
function serve(b){
  const d=S.d[b.at]; b.goal=-1;
  if(b.load){
    const n=b.load; b.load=0; S.n.rode+=n; S.money+=n*effect('pay')*(b.e?TUNE.evPay:1); S.score+=n*10*S.combo; S.trust=Math.min(100,S.trust+n*.012);
    if(!S.d.some(q=>q.dark)&&S.combo<TUNE.comboMax){ S.cm+=n; if(S.cm>=TUNE.comboStep*S.combo){ S.cm=0; S.combo++; S.n.combo=Math.max(S.n.combo,S.combo); emit('combo'); } }
    emit('deliver',{d:b.at,n});
  }
  if(b.will){ b.will=0; b.broken=1; emit('busbroke',b.at); return; }
  b.load=Math.min(seats(),Math.floor(d.w)); d.w-=b.load;
  b.wait=.7+d.jam*1.4;
  if(b.e&&!S.hold&&!S.tut&&!d.dark&&(b.c<TUNE.evLow||(b.plug&&b.c<.85))){ b.chg=1; emit('plug',b.at); }
  b.plug=0;
}
function spread(dt){ // a blackout nobody repairs jumps to a neighbour. A district you cut in time blocks it
  S.d.forEach((d,i)=>{
    if(d.dark!==2){ if(d.to>=0) emit('stopped',i); d.sp=0; d.to=-1; return; }
    d.sp+=dt;
    if(d.to<0&&d.sp>=TUNE.spreadAfter-TUNE.spreadWarn){
      const L=NEAR[i].filter(n=>!S.d[n].dark&&threat(n)<0); if(!L.length){ d.sp=0; return; }
      d.to=L.reduce((a,b)=>needOf(b)>needOf(a)?b:a); emit('spread',{from:i,to:d.to});
    }
    if(d.to>=0&&d.sp>=TUNE.spreadAfter){
      const n=d.to; d.to=-1; d.sp=0;
      if(S.d[n].dark===1){ S.n.blocked++; S.score+=300*S.combo; S.trust=Math.min(100,S.trust+2); emit('blocked',n); }
      else if(!S.d[n].dark){ S.n.spread++; blackout(n); }
    }
  });
}
function blackout(i){
  if(i<0) return;
  const d=S.d[i]; d.dark=2; d.dt=0; d.jam=Math.min(1,d.jam+.15); S.strain=.25; S.n.blackout++; S.combo=1; S.cm=0;
  if(!S.first&&!S.tut) S.first={t:S.t,d:i,why:S.plant?'the coal plant broke down':(S.ev.map(e=>e.warn<=0&&EVT[e.k].why).find(Boolean))||(S.wind<13?'the wind dropped':'demand outgrew your power')};
  emit('blackout',i);
}
function startWork(){
  const c=S.crew,n=c.at; c.work=0;
  c.need=(n<5&&S.d[n].dark===2?TUNE.fixBlackout:0)+(n===PLANT&&S.plant?TUNE.fixPlant:0)+S.bus.filter(b=>b.broken&&b.at===n).length*TUNE.fixBus;
  if(c.need) emit('work',n);
}
function finishWork(){
  const c=S.crew,n=c.at; c.need=c.work=0;
  if(n===PLANT) S.plant=0; else if(S.d[n].dark===2){ S.d[n].dark=0; S.d[n].dt=0; S.strain=0; }
  for(const b of S.bus) if(b.broken&&b.at===n){ b.broken=0; b.wait=.5; }
  S.n.fixed++; S.money+=25; S.score+=150*S.combo; S.trust=Math.min(100,S.trust+3); emit('fixed',n);
}
function events(dt){
  for(const e of S.ev){
    if(e.warn>0){ e.warn-=dt; if(e.warn<=0){
      if(e.k==='bus'){ const ok=S.bus.filter(b=>!b.broken&&!b.will), n=rnd(); if(ok.length) ok[Math.floor(n*ok.length)].will=1; }
      if(EVT[e.k].jolt) S.strain=Math.min(.9,S.strain+TUNE[EVT[e.k].jolt]);
      if(EVT[e.k].fault){ const c=S.d[e.d].dark===1; e.safe=c?1:0; if(!S.d[e.d].dark) blackout(e.d); if(c){ S.n.blocked++; S.score+=300*S.combo; } }
      emit('event',e); } }
    else { e.left-=dt; if(e.left<=0&&e.k!=='bus'){ S.score+=200*S.combo; emit('evend',e); } }
  }
  S.ev=S.ev.filter(e=>e.warn>0||e.left>0);
  if(S.tut) return;
  if(S.pk<TUNE.rushTimes.length&&S.t>=TUNE.rushTimes[S.pk]*TUNE.roundSeconds-5){ S.pk++; S.ev.push({k:'peak',d:-1,warn:5,left:EVT.peak.dur}); S.nextEv=Math.max(S.nextEv,9); emit('warn','peak'); }
  S.nextEv-=dt;
  if(S.nextEv<=0&&S.t<TUNE.roundSeconds-18){
    if(!S.bag.length){
      S.bag=(DAY[S.day]||DAY.winter).deck.slice(); for(let i=S.bag.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [S.bag[i],S.bag[j]]=[S.bag[j],S.bag[i]]; }
      if(!S.evN) { const easy=k=>EVT[k].crowd||k==='bus'?1:0; S.bag.sort((a,b)=>easy(a)-easy(b)); }   // the last in the bag is played first, so the easy events come first
    }
    const k=S.bag.pop(), x=S.t/TUNE.roundSeconds; S.evN++;
    S.ev.push({k,d:EVT[k].d??Math.floor(rnd()*5),warn:5,left:EVT[k].dur});
    S.nextEv=TUNE.eventGapStart+(TUNE.eventGapEnd-TUNE.eventGapStart)*x+rnd()*5; emit('warn',k);
  }
}

/* ---------- Things the player can do. Each returns true, or a reason ---------- */
const act = {
  select(i){ if(S.draw) return act.point(i); S.sel=i; emit('select',i); return true; },
  bus(){
    if(S.sel===PLANT) return 'Pick a district first';
    if(S.busCd>0) return ['Next bus in {0} s',Math.ceil(S.busCd)];
    const free=S.bus.filter(b=>!b.broken&&b.goal<0&&b.at!==S.sel);
    if(!free.length) return 'No bus is free right now';
    const b=free.reduce((a,c)=>eta(c,S.sel)<eta(a,S.sel)?c:a);
    redirect(b,S.sel); S.busCd=TUNE.sendBusWait; emit('sent',S.sel); return true;
  },
  crew(){
    const j=jobs(); if(!j.length) return 'Nothing is broken';
    let n=S.sel; if(!broken(n)){ if(j.length>1) return 'Tap the place you want to fix first'; n=j[0]; }
    const c=S.crew; if(c.goal===n||(c.at===n&&c.need>0)) return 'The crew is already on it';
    c.work=c.need=0; if(c.at===n) startWork(); else redirect(c,n);
    emit('crew',n); return true;
  },
  cut(){
    if(S.sel===PLANT) return 'Pick a district first';
    const d=S.d[S.sel]; if(d.dark===2) return 'Blackout here. Send the crew';
    d.dark=d.dark?0:1; d.dt=0; emit(d.dark?'cut':'uncut',S.sel); return true;
  },
  over(){
    if(S.plant){ const s=S.sel; S.sel=PLANT; const r=act.crew(); S.sel=s; return r; }
    S.od=S.od?0:1; emit(S.od?'odon':'odoff'); return true;
  },
  bat(){ if(!S.batOn&&S.bat<TUNE.batteryPower) return 'Battery is empty. It refills when you have spare power'; S.batOn=S.batOn?0:1; emit(S.batOn?'baton':'batoff'); return true; },
  line(){
    if(!S.draw){ S.draw=[]; emit('draw'); return true; }
    const l=S.draw; S.draw=null; if(l.length<2){ emit('drawx'); return true; }
    S.line=l; emit('drawn'); return true;
  },
  point(i){ if(i===PLANT||S.draw.includes(i)) return true; S.draw.push(i); emit('point',i); if(S.draw.length===5) act.line(); return true; },
  charge(){ S.hold=S.hold?0:1; if(!S.hold) for(const b of S.bus) b.plug=1; emit('hold'); return true; },
  up(k){
    const l=S.up[k]; if(l>=3) return 'Already fully upgraded';
    const c=TUNE.upgradeCost[l]; if(S.money<c) return ['You need ₮{0} more',c-Math.floor(S.money)];
    S.money-=c; S.up[k]++; if(k===3){ const b=S.bus.find(b=>!b.e); if(b){ b.e=1; b.c=1; } } emit('up',k); return true;
  },
  rush(){ const e=S.ev.find(e=>e.k==='fuel'); if(!e) return true; if(S.money<80) return 'You need ₮80 to rush the trucks'; S.money-=80; S.ev=S.ev.filter(q=>q!==e); emit('rush'); return true; },
  nodraw(){ S.draw=null; return true; }
};
/* ---------- A round is its seed, its day and the moves you made, so it can be played again exactly ---------- */
const ACTS = ['select','bus','crew','cut','over','bat','line','up','rush','nodraw','charge'];
function move(name,v=0){ // do something and write it down: when, what, where
  if(S.over) return 'The day is over'; const k=S.k, r=act[name](v); if(r===true&&S.log) S.log.push(k,ACTS.indexOf(name),v); return r;
}
function replay(seed,day,log){ // the state at the end of the round, or null if the moves do not fit the rules
  const mine=S, tell=emit; emit=()=>{};
  try{
    if(!DAY[day]||log.length%3) return null;
    S=newGame(seed,day); S.log=null;
    for(let i=0;i<log.length;i+=3){
      const k=log[i], a=ACTS[log[i+1]], v=log[i+2]; if(!a||!Number.isInteger(v)||v<0||v>(a==='up'?3:5)) return null;
      while(S.k<k&&!S.over) step(STEP);
      if(S.over||S.k!==k||act[a](v)!==true) return null;
    }
    while(!S.over) step(STEP);
    return S;
  } finally{ S=mine; emit=tell; }
}
/* ---------- Daily challenge: the date decides the day and its events, the same for everyone ---------- */
const dateAt = ms => new Date(ms+8*36e5).toISOString().slice(0,10);   // the date in Ulaanbaatar
function daily(date){
  let h=2166136261; for(const c of 'edge'+date) h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^h>>>15,0x85ebca6b); h=Math.imul(h^h>>>13,0xc2b2ae35); h^=h>>>16;
  const md=date.slice(5); return {date,seed:h|0,day:md>='07-11'&&md<='07-15'?'naadam':DAY_IDS[(h>>>0)%3]};
}

export { RULES, DAY, DAY_IDS, TUNE, replay, daily, dateAt };
