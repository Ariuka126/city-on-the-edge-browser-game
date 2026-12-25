// runs inside the page. react = seconds between decisions, skill 0..1
window.runBot=(kind,seed,over={})=>{const C=cityTest,T=C.TUNE;Object.assign(T,over);return C.quiet(()=>{
 C.S=C.newGame(seed,self.DAY||'winter');let next=1;const R=()=>Math.random();
 const react={nothing:1e9,novice:4.5,casual:3.2,ok:1.8,good:.8,masher:.5,odspam:1,cutspam:1,busonly:1.2}[kind];
 while(!C.S.over){C.step(1/60);const S=C.S;if(S.t<next)continue;next=S.t+react*(.6+R()*.8);
  if(kind==='masher'){C.move('select',Math.floor(R()*5));const a=['bus','crew','cut','over','bat','charge'][Math.floor(R()*6)];C.move(a);continue;}
  if(kind==='odspam'){ if(!S.od)C.move('over'); continue;}
  if(kind==='cutspam'){ if(!S.d[2].dark){C.move('select',2);C.move('cut');} continue;}
  if(kind==='busonly'){const w=S.d.map(d=>d.w);C.move('select',w.indexOf(Math.max(...w)));C.move('bus');continue;}
  // one action per decision, by priority
  const j=C.jobs(),cr=S.crew,rate=C.strainRate(),eta=rate?(1-S.strain)/rate:99,sup=C.supply(),dem=C.demand();
  const slip=kind==='novice'?.35:kind==='casual'?.25:kind==='ok'?.1:0; if(R()<slip)continue;
  if(S.od&&(S.heat>(kind==='good'?.45:kind==='ok'?.55:.7)||(sup-T.overdrivePower>dem+2))){C.move('over');continue;}
  // the warnings: cut a district before its transformer blows (casual players and better) or before a blackout reaches it (ok and good)
  const smart=kind==='ok'||kind==='good', fault=S.ev.find(e=>e.k==='fault'&&e.warn>0), to=smart?S.d.findIndex((d,i)=>!d.dark&&C.threat(i)>=0&&S.d[C.threat(i)].sp>7&&cr.goal!==C.threat(i)&&!(cr.at===C.threat(i)&&cr.need)):-1;
  if(fault&&kind!=='novice'&&!S.d[fault.d].dark){C.move('select',fault.d);C.move('cut');continue;}
  if(to>=0){C.move('select',to);C.move('cut');continue;}
  if(j.length&&cr.goal<0&&!cr.need){const o=j.includes(5)?5:j.find(n=>n<5&&S.d[n].dark===2)??j[0];C.move('select',o);C.move('crew');continue;}
  if(smart&&rate&&eta<8&&C.charging()&&!S.hold){C.move('charge');continue;}
  if(S.hold&&sup>dem+10){C.move('charge');continue;}
  if(rate&&eta<(kind==='novice'?4:kind==='casual'?6:10)){ if(!S.batOn&&S.bat>60){C.move('bat');continue;} if(!S.od&&S.heat<.3&&!S.plant){C.move('over');continue;}
    if(!['casual','novice'].includes(kind)&&eta<5){const q=C.atRisk();if(q>=0){C.move('select',q);C.move('cut');continue;}} }
  if(S.batOn&&sup-T.batteryPower>dem+3){C.move('bat');continue;}
  const c=S.d.findIndex((d,i)=>d.dark===1&&C.threat(i)<0&&!(fault&&fault.d===i));if(c>=0&&sup>dem+C.needOf(c,1)*.95){C.move('select',c);C.move('cut');continue;}
  const f=C.active('fuel');if(f&&S.money>=80&&f.left>10&&rate&&kind!=='casual'){C.move('rush');continue;}
  const pr=self.PRI,k=Array.isArray(pr)?pr.slice().sort((a,b)=>S.up[a]-S.up[b])[0]:pr===-1?0:pr>=0?[pr,(pr+1)%4,(pr+2)%4,(pr+3)%4].find(q=>S.up[q]<3)??0:[1,0,3,2].sort((a,b)=>S.up[a]-S.up[b])[0];if(pr!==-1&&S.up[k]<3&&S.money>=T.upgradeCost[S.up[k]]){C.move('up',k);continue;}
  const w=S.d.map(d=>d.w),m=w.indexOf(Math.max(...w));if(w[m]>(kind==='novice'?38:kind==='casual'?32:22)&&S.busCd<=0){C.move('select',m);C.move('bus');}
 }
 const S=C.S;return{win:S.over>0,t:S.t,trust:S.trust,score:S.score,bo:S.n.blackout,sp:S.n.spread,bl:S.n.blocked,pl:S.n.plant,up:S.up.join(''),rode:S.n.rode,cb:S.n.combo,lost:S.lost,inv:[S.trust,S.score,S.money,...S.d.map(d=>d.w+d.jam)].every(Number.isFinite)};
})};
window.batch=(n=150,over={})=>(self.KINDS||['nothing','novice','casual','ok','good','masher','odspam','cutspam','busonly']).map(k=>{const r=[];for(let i=0;i<n;i++)r.push(runBot(k,i*7919+1,over));const a=f=>r.reduce((s,x)=>s+f(x),0)/n;return `${k.padEnd(8)} win ${(a(x=>x.win)*100).toFixed(0)}%  end ${a(x=>x.t).toFixed(0)}s  trust ${a(x=>x.trust).toFixed(0)}  score ${a(x=>x.score).toFixed(0)}  blackouts ${a(x=>x.bo).toFixed(1)}  spread ${a(x=>x.sp).toFixed(1)}  blocked ${a(x=>x.bl).toFixed(1)}  plant ${a(x=>x.pl).toFixed(1)}  rode ${a(x=>x.rode).toFixed(0)} rode2700 ${(a(x=>x.rode>=2700)*100).toFixed(0)}% 100k ${(a(x=>x.score>=1e5)*100).toFixed(0)}% nobo ${(a(x=>x.win&&!x.bo)*100).toFixed(0)}% nopl ${(a(x=>x.win&&!x.pl)*100).toFixed(0)}% x5 ${(a(x=>x.cb>=5)*100).toFixed(0)}% lost b${a(x=>x.lost.blackout).toFixed(0)}/c${a(x=>x.lost.cut).toFixed(0)}/p${a(x=>x.lost.crowd).toFixed(0)}  up ${a(x=>[...x.up].reduce((p,q)=>p+ +q,0)).toFixed(1)} ok ${r.every(x=>x.inv)}`;}).join('\n');
