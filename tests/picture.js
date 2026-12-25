// Checks the picture players share after a round: size, saving, words that fit, and that the map on screen is left alone. Pictures go to tests/shots. Half a minute.
const path=require('path'),fs=require('fs'),GAME='file://'+path.join(__dirname,'..','index.html'),shot=f=>path.join(__dirname,'shots',f);
const {chromium}=require('playwright');let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,x)};
const link='ariuka126.github.io/city-on-the-edge-browser-game';
const EN={title:'City on the Edge',place:'Улаанбаатар',head:'The city made it to midnight',score:'124,673',scoreWord:'Score',stats:[['Trust','72'],['People moved','2,659'],['Best combo','×5']],badges:['Midnight','Combo master'],name:'Тэмүүлэн',dare:'Can you beat me?',link,won:true};
const MN={...EN,title:'Ирмэг дээрх хот',head:'Хот шөнө дунд хүртэл тэсэж чадлаа',scoreWord:'Оноо',stats:[['Иргэдийн итгэл','72'],['Зөөсөн хүн','2,659'],['Дээд комбо','×5']],badges:['Шөнө дунд','Гэрэл тасраагүй өдөр'],dare:'Чи намайг хожиж чадах уу?'};
const OUT={won:false,score:'41,208',badges:[]},NINE=['Анхны ээлж','Комбоны эзэн','Хот хөдөлгөгч','Зургаан оронтой тоо','Цагаан сарын баяр','Наадмын аварга','Шөнө дунд','Тогтвортой гар','Гэрэл тасраагүй өдөр'];
const CARDS={
 'naadam-won':[{...EN,day:'naadam',dayName:'Naadam'}],
 'winter-won':[{...EN,day:'winter',dayName:'Winter day',score:'98,410'},{bus:'blue',lights:'party'}],
 'tsagaan-won':[{...EN,day:'tsagaan',dayName:'Tsagaan Sar'},{bus:'khadag',lights:'ice'}],
 'winter-lost':[{...EN,...OUT,day:'winter',dayName:'Winter day',head:'The city lost its trust in you'},{dark:[0,1,0,2,0],plant:1}],
 'naadam-lost':[{...EN,...OUT,day:'naadam',dayName:'Daily challenge, 25 December',head:'The city lost its trust in you'},{bus:'red',dark:[2,0,0,0,2]}],
 'tsagaan-lost':[{...EN,...OUT,day:'tsagaan',dayName:'Tsagaan Sar',head:'The city lost its trust in you',name:''},{bus:'green',dark:[2,2,2,2,2],line:[4,2,0]}],
 'mn-won':[{...MN,day:'naadam',dayName:'Наадам'},{mn:1,bus:'naadam'}],
 'mn-lost':[{...MN,...OUT,day:'tsagaan',dayName:'Цагаан сар',head:'Хот танд итгэхээ больсон'},{mn:1}],
 'mn-long':[{...MN,day:'winter',dayName:'Өдрийн сорил, 12-р сарын 25',score:'1,234,567',badges:NINE,name:'ШШШШШШШШШШШШШШ',stats:[['Иргэдийн итгэл','100'],['Зөөсөн хүн','12,659'],['Дээд комбо','×5']]},{mn:1,bus:'gold',lights:'rainbow'}],
 'too-long':[{...MN,day:'winter',title:'Ирмэг дээр тэнцвэрээ олж буй хот',head:'Хот шөнө дунд хүртэл гэрэлтэй, дулаан, хөдөлгөөнтэй байж чадлаа',dayName:'Өдрийн тусгай сорилт тоглоом, арванхоёрдугаар сарын 25',dare:'Чи миний энэ өндөр оноог хожиж чадах уу, найз минь?',scoreWord:'Нийт цуглуулсан оноо',score:'1,234,567',badges:NINE.map(b=>b+' бөгөөд '+b)},{mn:1}],
 'empty':[{...EN,day:'winter',place:'',dayName:'',name:'',scoreWord:'',score:'0',stats:[],badges:[]}],
 'nothing-known':[{title:'City on the Edge',score:'5'}]
};
// Runs in the page: makes one picture and notes every word painted on it
const make=async([o,x={}])=>{
 const C=cityTest;C.prof.bus=x.bus||'orange';C.prof.lights=x.lights||'warm';C.layout();document.documentElement.style.setProperty('--sign',x.mn?'"Golos Text",system-ui,sans-serif':'');
 if(o.day){const S=o.S=C.newGame(5,o.day);S.t=o.won?300:210;(x.dark||[]).forEach((d,i)=>S.d[i].dark=d);S.plant=x.plant||0;if(x.line)S.line=x.line}
 const said=[],P=CanvasRenderingContext2D.prototype,real=P.fillText;P.fillText=function(t,X,Y){if(this.canvas.width===1080&&this.canvas.height===1350){const m=this.measureText(t);said.push({t,n:parseFloat(this.font.match(/([\d.]+)px/)[1]),x0:X-m.actualBoundingBoxLeft,x1:X+m.actualBoundingBoxRight,y0:Y-m.actualBoundingBoxAscent,y1:Y+m.actualBoundingBoxDescent})}return real.apply(this,arguments)};
 const given=JSON.stringify(o),t=performance.now();let c;try{c=await C.shareCard(o)}finally{P.fillText=real}const ms=performance.now()-t;
 const b=await new Promise(r=>c.toBlob(r)),small=document.createElement('canvas');small.width=270;small.height=338;const k=small.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(c,0,0,270,338);
 return {w:c.width,h:c.height,ms,said:said.filter(s=>s.t),kept:given===JSON.stringify(o),type:b&&b.type,size:b&&b.size,url:c.toDataURL(),small:small.toDataURL()};
};
const words=o=>[o.title,o.place,o.head,o.dayName,o.score,o.scoreWord,o.name,o.dare,o.link,...(o.stats||[]).flat(),...(o.badges||[])].filter(Boolean);
const keep=(n,r)=>{for(const [f,u] of [[n,r.url],[n+'-270',r.small]])fs.writeFileSync(shot(`card-${f}.png`),Buffer.from(u.split(',')[1],'base64'))};
// With the page's clock stopped every frame of the map is the same, so any change to it would show. Selecting another district and back makes the game paint its map again.
// Differences of 1 to 3 out of 255 are let through: the horizon has a hairline that settles over the first few repaints, with or without a picture
const CLOCK=()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>f(window.still??t))};
const map=p=>p.evaluate(async()=>{const S=cityTest.S,sel=S.sel,wait=async()=>{for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r))};S.sel=(sel+1)%5;await wait();S.sel=sel;await wait();const c=document.querySelector('#cv');return [c.width,c.height,cityTest.sc,JSON.stringify(cityTest.pos),cityTest.prof.day,cityTest.mode,JSON.stringify(cityTest.S),(()=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=window.seen;window.seen=d;let n=0;if(o)for(let i=0;i<d.length;i++)if(Math.abs(d[i]-o[i])>3)n++;return o&&o.length===d.length?n:-1})()]});
(async()=>{fs.mkdirSync(shot(''),{recursive:true});const b=await chromium.launch();
const open=async(o={},before)=>{const c=await b.newContext({viewport:{width:1366,height:768},...o});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.addInitScript(CLOCK);if(before)await before(p);await p.goto(GAME,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.cityTest&&cityTest.pos.length);return p};

{const p=await open();await p.waitForTimeout(800);let slow=0;
 for(const [n,c] of Object.entries(CARDS)){const r=await p.evaluate(make,c);keep(n,r);slow=Math.max(slow,r.ms);const o=c[0],S=r.said,all=S.map(s=>s.t);
  ok(`${n}: 1080 x 1350 and can be saved`,r.w===1080&&r.h===1350&&r.type==='image/png'&&r.size>2e5,`${Math.round(r.size/1024)} KB, ${Math.round(r.ms)} ms`);
  const lost=words(o).filter(w=>!all.includes(w)),extra=all.filter(w=>!words(o).includes(w));ok(`${n}: every word is there, and no others`,!lost.length&&!extra.length&&r.kept,[...lost,...extra].join(' | '));
  const out=S.filter(s=>s.x0<20||s.x1>1060||s.y0<10||s.y1>1340).map(s=>s.t),hit=[];S.forEach((a,i)=>S.slice(i+1).forEach(z=>{if(a.x0<z.x1&&z.x0<a.x1&&a.y0<z.y1&&z.y0<a.y1)hit.push(a.t+' / '+z.t)}));
  ok(`${n}: nothing cut off or on top of something else`,!out.length&&!hit.length,[...out,...hit].join(' | '));
  const size=w=>S.find(s=>s.t===w)?.n||0;if(o.dare&&n!=='too-long')ok(`${n}: score is the biggest, title and dare read when small`,Math.max(...S.map(s=>s.n))===size(o.score)&&Math.min(size(o.title),size(o.dare))>=60,[o.score,o.title,o.dare].map(w=>Math.round(size(w)/4)+' px').join(', ')+' in a 270 px picture')}
 ok('quick enough',slow<1500,Math.round(slow)+' ms at most');ok('no errors',!p.errs.length,p.errs.join());await p.close()}

for(const [n,v] of Object.entries({phone:{viewport:{width:390,height:760},deviceScaleFactor:3,isMobile:true,hasTouch:true},computer:{viewport:{width:1366,height:768}}})){
 const p=await open(v);await p.waitForTimeout(800);await p.click('#go2');await p.waitForTimeout(1500);await p.evaluate(()=>{window.still=performance.now()});
 const a=await map(p),r=await p.evaluate(async o=>{const c=await cityTest.shareCard({...o,S:cityTest.S});return[c.width,c.height,c.toDataURL().length]},{...EN,day:'naadam',dayName:'Naadam',won:false}),z=await map(p);
 ok(`${n}: picture has the same size`,r[0]===1080&&r[1]===1350&&r[2]>2e5);ok(`${n}: map size, day and round are as before`,a.slice(0,7).join()===z.slice(0,7).join(),a.slice(0,3).join(' '));ok(`${n}: map on screen is the same, pixel by pixel`,z[7]===0,z[7]+' differences');
 await p.evaluate(()=>{window.still=undefined});const t=await p.evaluate(()=>cityTest.S.t);await p.waitForTimeout(500);ok(`${n}: the game goes on`,await p.evaluate(()=>cityTest.S.t)>t&&!p.errs.length,p.errs.join());await p.close()}

{const p=await open({},p=>p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort()));const r=await p.evaluate(make,CARDS['mn-long']);keep('no-fonts',r);ok('works with fonts blocked',r.w===1080&&r.size>2e5&&!p.errs.length,Math.round(r.ms)+' ms');
 const out=r.said.filter(s=>s.x0<20||s.x1>1060).map(s=>s.t);ok('words still fit with fonts blocked',!out.length,out.join(' | '));await p.close()}
{const css=`@font-face{font-family:"Golos Text";font-weight:500 700;src:url(https://fonts.gstatic.com/slow.woff2)}@font-face{font-family:"Russo One";src:url(https://fonts.gstatic.com/slow2.woff2)}`;
 const p=await open({},async p=>{await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',body:css}));await p.route(/fonts\.gstatic\.com/,()=>{})});const r=await p.evaluate(make,CARDS['naadam-won']);ok('fonts that never arrive hold it up for 1.5 s at most',r.ms>1300&&r.ms<3000&&r.w===1080,Math.round(r.ms)+' ms');await p.close()}
console.log(bad?bad+' FAILED':'ALL PASS');await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
