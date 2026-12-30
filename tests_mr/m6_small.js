// Small money points of the last review: the same sum, the same rate and the same percentage in every place that shows them.
//   node tests_mr/m6_small.js [part ...]   summary · rate · tile · owed · sub · line · count · sign
const {assert,eq,job,run,sp,TEAM}=Object.assign({},require('./mr_lib.js'),require('./c_lib.js')); const {payTools,ID}=require('./pay_lib.js');
const CERT=/\/meta\/certs\//, day=(()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); })(), at=1796281300000;
const flat=t=>sp(String(t||'').replace(/[\u2066-\u2069]/g,'')); const has=(t,x,m)=>assert(t.includes(x),m+': "'+x+'" is missing in: '+t.slice(0,400));
const cash=async S=>{ await S.h.tab('cash'); await S.p.locator('[data-act=cashView][data-v=book]').click().catch(()=>{}); await S.p.waitForSelector('.cash-hero'); };
// a certificate of dinars and dollars, paid with dinars alone; a variation in dollars, so that the contract has a dollar part too
const mixed=db=>{ const k=Object.keys(db).find(k=>CERT.test(k)), c=db[k]; db[TEAM+'/certs/ipc2']=Object.assign(JSON.parse(JSON.stringify(c)),{no:2,date:'2026-12-10',createdAt:c.createdAt+1000,issuedAt:c.issuedAt+864e5*3,payP:{IQD:1362817,USD:5974.48},netP:{IQD:c.netP.IQD+1362817,USD:5974.48},paidAt:null,paidNote:''});
  db[TEAM+'/variations/ovusd']={title:'Lift',kind:'add',amount:9499.54,cur:'USD',ref:'',date:'2026-12-04',status:'approved',no:2,createdAt:at};
  db[TEAM+'/receipts/orc2']={kind:'certificate',certId:'ipc2',amount:9249131,cur:'IQD',fx:1320,date:'2026-12-11',from:'Mr. Karwan Aziz',note:'',by:'shilan.acc',createdAt:at}; };
run('m6_small',{
 async summary(on){ const S=await job('s8',{home:true,mut:db=>{ db[TEAM+'/equip/oeqb']={name:'Bobcat',owned:false,rate:1333.5,cur:'IQD',per:'hour',createdAt:at}; [[3,11],[1,1]].forEach(([q,f],i)=>{ db[TEAM+'/equipLog/oeql'+i]={equipId:'oeqb',date:day,qty:q,fuelL:f,fuelPrice:750.5,fuelCur:'IQD',fx:1310,loc:'pg',trade:'',note:'',by:'shilan.acc',createdAt:at+i}; }); }}); on(S); const {h,p}=S;
  await p.click('[data-act=dailySum]'); await p.waitForSelector('.ds-p'); const l=flat(await p.locator('.ds-l',{hasText:'Money out'}).first().textContent()); await h.closeModals();
  await h.openProject(); await cash(S); const rows=(await p.locator('.cash-tbl tbody tr',{hasText:'Bobcat'}).locator('td:nth-child(5)').allTextContents()).map(x=>+x.replace(/[^\d]/g,'')); eq(rows,[2084,12256],'the cash book: 1 h and 1 L, 3 h and 11 L');
  has(l,'Money out: IQD 14,340','the daily summary says what the cash book adds up to'); has(l,'Money in: IQD 0','nothing came in: a zero in the project\'s own currency'); },

 async rate(on){ const S=await job('s8',{mut:db=>{ mixed(db);
    db[TEAM+'/supPays/osp1']={sup:'Tile Co',supKey:'tile co',cur:'IQD',amount:133000,fx:1330,date:'2026-12-09',method:'cash',ref:'',note:'',target:null,forCur:'USD',by:'shilan.acc',createdAt:at};
    db[TEAM+'/subs/osubd']={name:'Zagros',trade:'',phone:'',amount:3333,cur:'USD',retPct:0,auto:false,pct:37.5,scope:'',createdAt:at}; db[TEAM+'/subPays/ospd']={subId:'osubd',amount:500000,cur:'IQD',fx:1305,date:'2026-12-08',note:'',loc:'pg',by:'shilan.acc',createdAt:at};
    db[TEAM+'/workers/owd']={name:'Bako',trade:'',phone:'',wage:20,cur:'USD',otRate:0,active:true,createdAt:at}; db[TEAM+'/advances/oad']={workerId:'owd',amount:30000,cur:'IQD',fx:1290,date:'2026-12-07',note:'',by:'shilan.acc',createdAt:at}; }}); on(S); const {h,p}=S;
  await cash(S); const row=async q=>flat(await p.locator('.cash-tbl tbody tr',{hasText:q}).first().textContent()); for(const [q,r] of [['9,249,131','@ 1,320'],['Tile Co','@ 1,330'],['Zagros','@ 1,305'],['Bako','@ 1,290']]) has(await row(q),r,'cash book, '+q);
  const own=await row('50,000,000'); assert(!own.includes('@'),'dinars that paid dinars carry no rate: '+own);
  const x=(await S.paper('exportCash',/xlsx$/)).rows(), rate=n=>{ const r=x.find(r=>r&&r.some(c=>c===n)); return r&&r[7]; }; eq([9249131,133000,500000,30000,50000000].map(n=>rate(n)||null),[1320,1330,1305,1290,null],'column Exchange rate in the Excel file'); },

 async tile(on){ const S=await job('s8',{mut:mixed}); on(S); const {p}=S; await cash(S); await p.waitForFunction(()=>/IQD/.test((document.querySelectorAll('.cash-hero .ch-k')[3]||{}).textContent||''),null,{timeout:20000});
  const k=p.locator('.cash-hero .ch-k').nth(3), b=flat(await k.locator('b').textContent()), c=flat(await k.locator('em').textContent()); const rev=c.match(/IQD ([\d,]+) \+ \$ ([\d,.]+)/); assert(rev,'the contract has two parts: '+c);
  const n=s=>+s.replace(/,/g,''), I=n(rev[1])-56454683-1362817; eq(b,'IQD '+I.toLocaleString('en-US')+' + $ 3,525.06','still to receive: the dinars that paid the dollar part come off the dollars'); },

 async owed(on){ const S=await job('s8',{mut:db=>{ db[TEAM+'/supPays/osp1']={sup:'Zagros Steel',supKey:'zagros steel',cur:'USD',amount:49.59,fx:1310,date:'2026-12-09',method:'cash',ref:'',note:'',target:null,forCur:'USD',by:'shilan.acc',createdAt:at}; }}); on(S); const {h,p}=S;
  await h.tab('cash'); await p.click('[data-act=cashView][data-v=owed]'); await p.waitForSelector('[data-act=mrExportOwed]'); has(flat(await h.text('#main')),'Paid in advance','the screen');
  const x=(await S.paper('mrExportOwed',/xlsx$/)).rows(), r=x.find(r=>r&&r[0]==='Zagros Steel'); assert(r,'the first sheet has no row for Zagros Steel'); eq([r[1],r[2],r[6]],['USD','Paid in advance',49.59],'the row'); },

 async sub(on){ const S=await job('s8',{mut:db=>{ const k=Object.keys(db).find(k=>/\/meta\/subs\//.test(k)); db[k].pct=37.5; }}); on(S); const {h,p}=S;
  await h.tab('control'); await p.click('[data-act=scView][data-v=subs]'); await p.waitForSelector('.sub-tbl'); has(flat(await p.textContent('.sub-tbl tbody tr:first-child td:nth-child(3)')),'37.5%','the table');
  await p.click('[data-act=subWa]'); await p.waitForSelector('.modal #waText'); has(flat(await p.inputValue('.modal #waText')),'Work done: 37.5%','the WhatsApp statement'); await h.closeModals(); has(flat((await S.paper('subStmt',/html$/)).text),'37.5%','the printed statement'); },

 // the window for the currencies opens with the pair the project has: nothing is counted for it
 async count(on){ const S=await job('s8',{mut:db=>{ db[TEAM+'/receipts/usd1']={kind:'other',amount:500,cur:'USD',fx:1315,date:'2026-12-02',from:'Mr. Karwan Aziz',note:'',by:'shilan.acc',createdAt:at}; }}); on(S); const {p}=S; await p.locator('.cur-chg').first().click(); await p.waitForSelector('#ccA'); const now=()=>p.evaluate(()=>document.querySelector('#ccCount').textContent.trim()); await p.waitForTimeout(3500); eq(await now(),'','the pair the project has');
  await p.selectOption('#ccB','EUR'); await p.waitForFunction(()=>/Converted to the new currencies: \d/.test(document.querySelector('#ccCount').textContent),null,{timeout:20000}); await p.selectOption('#ccB',await p.inputValue('#ccA')); await p.waitForTimeout(300); eq(await now(),'','the same currency twice'); },

 // a sign stands left of its number, also in front of an Arabic or Kurdish unit
 async sign(on){ for(const lang of ['ar','ckb']){ const S=await job('s8',{phone:true,ls:{bios_lang:lang}}); on(S); const {h,p}=S; await h.tab('control'); await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{ const out=[]; document.querySelectorAll('#main td.r.num').forEach(td=>{ const m=/^\s*([−+])\s*([\d٠-٩])/.exec(td.textContent); if(!m) return; const w=document.createTreeWalker(td,4), at=(re)=>{ w.currentNode=td; for(let n;n=w.nextNode();){ const i=n.data.search(re); if(i>=0){ const g=document.createRange(); g.setStart(n,i); g.setEnd(n,i+1); return g.getBoundingClientRect().left; } } }; const a=at(/[−+]/), b=at(/[\d٠-٩]/); out.push([td.textContent.trim(),a<b]); }); return out; });
  assert(r.length>=3&&r.some(x=>/−/.test(x[0]))&&r.some(x=>/\+/.test(x[0])),lang+': movements in and out: '+JSON.stringify(r)); eq(r.filter(x=>!x[1]).map(x=>x[0]),[],lang+': the sign stands right of the number'); await h.b.close(); } },

 // an amount never breaks between the currency and its number, on a phone too
 async line(on){ const S=await job('s8',{phone:true,user:'u_acc',mut:db=>{ for(const k in db) if(/\/wagePays\//.test(k)&&db[k].workerId===ID.hama) delete db[k]; db[TEAM+'/workers/'+ID.hama].active=false; }}); on(S); const {p}=S; const T=payTools(S.h); await T.go(); await T.demo(); await T.week(7); await p.waitForSelector('.pay-gap');
  const cut=await p.evaluate(()=>{ const out=[]; document.querySelectorAll('.pay-gap,.pay-note').forEach(e=>{ const w=document.createTreeWalker(e,4); for(let n;n=w.nextNode();) for(const m of n.data.matchAll(/IQD[\s\u00a0][\d,]+/g)){ const r=document.createRange(); r.setStart(n,m.index); r.setEnd(n,m.index+m[0].length); const y=[...r.getClientRects()].map(q=>Math.round(q.top)); if(new Set(y).size>1) out.push(m[0]); } if(/IQD \d/.test(e.textContent)) out.push('can break: '+e.textContent.match(/IQD [\d,]+/)[0]); }); return out; }); eq(cut,[],'amounts that break over two lines'); }
});
