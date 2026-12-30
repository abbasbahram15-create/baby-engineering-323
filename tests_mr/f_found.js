// Small faults found while 3.2.2 was built (design322/FOUND.md):
//  names   a room called "Living room" was half translated ("Living غرفة"): the row "{0} room" is for counts only
//  numbers a long amount never breaks inside the number, on any tab, on a 390 px phone and on a computer
//  daily   the daily summary adds up what the cash book shows (two old payments with half dinars on one day)
//  3d      the 3D library runs only when it is byte for byte the known file
//  paper   the tender paper, the RFI register and the list of variation orders head their number column with "number", not with an English or "pieces" word, and the area has its unit
//  home    the tiles of Home are the sum of the columns below them, also for contract and unpaid certificates
//  rates   "Rates used" in Kurdish on a phone: every rate reads "1 USD = 1,315 IQD" from left to right on one line
//  months  the month names of the schedule keep apart after a tablet is turned
//  hall    a room made from the empty space with the type picked in the window is not asked about
//  used    the purchase list names every work a material is used for in the person's language, also when there are two or three
//  boxes   the dark message and the red one stand in the middle and never on each other, also when the dark one has two lines
//   MR_URL=... [ONLY=daily] node tests_mr/f_found.js
const fs=require('fs'), path=require('path');
const {start,assert,eq,TEAM,SP}=require('./mr_lib.js'); const ONLY=process.env.ONLY||'', on=k=>!ONLY||ONLY.split(',').includes(k);
let bad=0; const check=async(name,fn)=>{ try{ await fn(); console.log('PASS '+name); }catch(e){ bad++; console.log('FAIL '+name+': '+String(e.message).replace(/^ASSERT FAILED: /,'').split('\n')[0]); } };
const broken=p=>p.evaluate(()=>{ const out=[], w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; const r=document.createRange();
  while((n=w.nextNode())){ const el=n.parentElement; if(!el||!el.getClientRects().length||el.closest('svg,canvas,script,style,textarea')) continue; const s=n.nodeValue; const re=/[\d٠-٩][\d٠-٩,.٬٫]*[\d٠-٩]/g; let m;
    while((m=re.exec(s))){ if(m[0].length<5) continue; r.setStart(n,m.index); r.setEnd(n,m.index+m[0].length); const tops=[...new Set([...r.getClientRects()].filter(x=>x.width>0.5).map(x=>Math.round(x.top/4)))]; if(tops.length>1&&Math.max(...tops)-Math.min(...tops)>2) out.push(m[0]+' in '+el.tagName.toLowerCase()+'.'+String(el.className).slice(0,30)+' < '+String(el.parentElement.className).slice(0,30)); } }
  return [...new Set(out)]; });
(async()=>{
  if(on('daily')){ const h=await start(), p=h.p; await check('daily summary',async()=>{
      await h.restore('s8',{},db=>{ const k=Object.keys(db).find(k=>k.startsWith(TEAM+'/wagePays/')); db[TEAM+'/wagePays/ohalf000000000001']=Object.assign({},db[k],{gross:100000.5,net:100000.5}); });
      await h.as('u_owner'); await p.click('[data-act=dailySum]'); await p.waitForSelector('#dsDate'); await p.fill('#dsDate','2026-12-03'); await p.waitForFunction(()=>document.querySelector('#dsOut .ds-p')&&!document.querySelector('#dsOut .spinner')); await p.waitForTimeout(500);
      const N=s=>+String(s).replace(/[^\d.]/g,''), sum=(await h.text('#dsOut')).replace(/\u00A0/g,' '), out=N((sum.match(/Money out: ([^·]*?IQD(?: ?[\d,.]+)?)/)||[])[1]); await h.closeModals();
      await h.openProject(); await h.tab('cash'); await p.waitForSelector('.cash-tbl');
      const rows=await p.evaluate(()=>[...document.querySelectorAll('.cash-tbl tbody tr')].map(r=>[...r.children].map(c=>c.textContent.replace(/\u00A0/g,' ').trim()))); const day=rows.filter(r=>/2026-12-03|3 Dec 2026|Dec 3, 2026|03\/12\/2026/.test(r[0])&&/IQD/.test(r[4]));
      assert(day.length>=2,'the two payments stand in the cash book: '+JSON.stringify(rows.slice(0,3))); eq(out,day.reduce((a,r)=>a+N(r[4].split('@')[0]),0),'money out of the day'); }); await h.b.close(); }
  if(on('3d')) for(const [name,extra] of [['3d known file',''],['3d changed file',';window.__foreign=1;']]){ const h=await start(), p=h.p; await check(name,async()=>{
      await p.route(/three\.min\.js/,r=>r.fulfill({body:fs.readFileSync(path.join(SP,'vendor/package/build/three.min.js'),'utf8')+extra,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
      await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await p.locator('.tr[data-type=unit]').first().click(); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400); await p.click('[data-act=plTab][data-v="3d"]');
      if(!extra){ await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); return; }
      await p.waitForFunction(()=>{ const m=document.querySelector('.pl-3d-msg'); return m&&m.textContent&&!/Loading/.test(m.textContent)||window.__foreign; },null,{timeout:20000}); eq(await p.evaluate(()=>[typeof THREE,typeof __foreign]),['undefined','undefined'],'a changed file does not run');
    }); await h.b.close(); }
  if(on('home')||on('rates')){ for(const [lg,phone] of [['en',false],['ckb',true]]){ if(lg==='en'&&!on('home')||lg==='ckb'&&!on('rates')) continue; const h=await start({phone}), p=h.p; await check(lg==='en'?'home tiles':'rates used',async()=>{ await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await h.restore('s8'); await h.as('u_owner');
      await p.evaluate(()=>window.__ev("(()=>{ const q=projects.find(x=>x.sum); [1,2].forEach(k=>{ const v={IQD:k*1000000+0.5,USD:0}; projects.push(Object.assign({},q,{id:'zz'+k,name:'Own '+k,kind:'project',fx:k===1?1400:q.fx,sum:Object.assign({},q.sum,{contract:v,unpaid:{n:1,p:v},recv:v,spent:{IQD:0,USD:0}})})); }); lsSet('babyCoCur','USD'); view='dashboard'; render(); })()")); await p.waitForTimeout(700);
      if(lg==='en'){ const r=await p.evaluate(()=>{ const N=s=>+((String(s).replace(/\u00A0/g,' ').match(/([\d,]+(?:\.\d+)?) IQD|IQD ([\d,]+(?:\.\d+)?)/)||[]).slice(1).find(Boolean)||'0').replace(/,/g,''); const T=document.querySelector('.co-tbl'), H=[...T.tHead.rows[0].cells].map(c=>c.textContent.trim()); const col=k=>[...T.tBodies[0].rows].reduce((a,x)=>a+N(x.cells[H.indexOf(k)].textContent),0);
          const tile=k=>{ const e=[...document.querySelectorAll('.co-k > div')].find(s=>s.firstElementChild.textContent.trim()===k); return e?N([...e.querySelectorAll('.num')].map(x=>x.textContent).join(' ; ')):null; }; return {H,contract:[col('Contract')||col('Contract value'),tile('Contract value')],unpaid:[col('Unpaid')||col('Unpaid certificates'),tile('Unpaid certificates')]}; });
        assert(r.contract[0]>280000000&&r.unpaid[0]>=3000002,'the columns were read: '+JSON.stringify(r)); eq(r.contract[1],r.contract[0],'contract tile against its column'); eq(r.unpaid[1],r.unpaid[0],'unpaid tile against its column'); }
      else { const L=await p.evaluate(()=>{ const e=document.querySelector('.co-all .hint .notr'), out=[]; const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); let n; const r=document.createRange(); let full='', at=[]; while((n=w.nextNode())){ for(let i=0;i<n.nodeValue.length;i++){ r.setStart(n,i); r.setEnd(n,i+1); const b=r.getBoundingClientRect(); at.push([n.nodeValue[i],Math.round(b.left),Math.round(b.top)]); full+=n.nodeValue[i]; } }
          const re=/1 [A-Z]{3} = [\d.,]+ [A-Z]{3}/g; let m; while((m=re.exec(full))){ const s=at.slice(m.index,m.index+m[0].length).filter(x=>x[0]!==' '); let ok=true; for(let i=1;i<s.length;i++) if(s[i][2]!==s[0][2]||s[i][1]<s[i-1][1]) ok=false; out.push([m[0],ok]); } return out; });
        assert(L.length>=2,'two rates in the line: '+JSON.stringify(L)); eq(L.filter(x=>!x[1]),[],'rates drawn in a wrong order or broken'); }
      }); await h.b.close(); } }
  if(on('months')) for(const lg of ['en','ar']){ const h=await start(), p=h.p; await check('months '+lg,async()=>{ await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await p.setViewportSize({width:1180,height:820}); await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('schedule'); await p.waitForSelector('.gantt');
      await p.evaluate(()=>window.__ev("(()=>{ P.sched=P.sched||{}; const t=schedTrades().slice(-1)[0].trade; P.sched[t]=Object.assign({},P.sched[t],{weeks:58}); render(); })()")); await p.waitForTimeout(400);
      const over=()=>p.evaluate(()=>{ const L=[...document.querySelectorAll('.gantt .g-head span')].map(s=>s.getBoundingClientRect()).filter(b=>b.width).sort((a,b)=>a.left-b.left); return [L.length,L.slice(1).filter((b,i)=>b.left<L[i].right-0.5).length]; });
      const a=await over(); assert(a[0]>=8&&a[1]===0,'drawn wide: '+a); await p.setViewportSize({width:820,height:1180}); await p.waitForTimeout(700); const b=await over(); assert(b[0]>=4&&b[1]===0,'names on each other after turning: '+b[1]+' of '+b[0]);
      await p.setViewportSize({width:1180,height:820}); await p.waitForTimeout(700); eq(await over(),a,'turned back'); }); await h.b.close(); }
  if(on('hall')){ const h=await start(), p=h.p; await check('hall',async()=>{ await h.restore('s8'); await h.as('u_owner'); await h.openProject();
      const r=await p.evaluate(()=>window.__ev("(async()=>{ const u=units[0], n=rooms.length; plMakeRoom({kind:'unit',id:u.id},[[20,20],[23,20],[23,22],[20,22]]); for(let i=0;i<40&&!document.querySelector('.modal [data-ok]');i++) await new Promise(r=>setTimeout(r,100)); const F=[...document.querySelectorAll('.modal [data-f]')]; F[0].value='Guest room'; F[1].value='bedroom'; F[2].value='no'; document.querySelector('.modal [data-ok]').click(); for(let i=0;i<60&&rooms.length===n;i++) await new Promise(r=>setTimeout(r,100)); const x=rooms.find(r=>r.name==='Guest room'&&r.source==='plan'); return x?[x.type,!!typeHint(x)]:['none',rooms.length-n]; })()"));
      eq(r,['bedroom',false],'type picked in the window, no question afterwards'); }); await h.b.close(); }
  if(on('paper')){ const {lastFile}=require('./s_lib.js'); const NO={en:'No.',ar:'ت',ckb:'ژ',tr:'Sıra'}, M={en:'m²',ar:'م²',ckb:'م²',tr:'m²'};
    for(const lg of ['en','ar','ckb','tr']) await check('paper '+lg,async()=>{ const h=await start(), p=h.p; try{ await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await h.restore('s8'); await h.as('u_owner'); await h.openProject();
      const heads=f=>p.evaluate(t=>{ const d=new DOMParser().parseFromString(t,'text/html'); return {no:[...d.querySelectorAll('thead tr')].map(r=>r.cells[0].textContent.trim()),area:[...d.querySelectorAll('.meta td')].map(c=>c.textContent.trim()).filter(x=>/²/.test(x))}; },f.text);
      await h.tab('boq'); await p.click('[data-act=tender]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900); const T=await heads(await lastFile(h,/Tender/)); eq(T.no,[NO[lg],NO[lg]],'number columns of the tender paper'); assert(T.area.length===1&&T.area[0].endsWith(' '+M[lg]),'area with its unit: '+T.area);
      await p.evaluate(()=>window.__ev("downloadsCap.save({filename:'reg.html',data:new Blob([latinDigits(rfiRegister())],{type:'text/html'})})")); await p.waitForTimeout(500); eq((await heads(await lastFile(h,/^reg/))).no,[NO[lg],NO[lg]],'number columns of the RFI register');
      await h.tab('site'); await p.waitForFunction(()=>[...document.querySelectorAll('table')].some(t=>t.tHead&&/VO \d/.test(t.textContent)),null,{timeout:15000}); await p.waitForTimeout(300); const vo=await p.evaluate(()=>[...document.querySelectorAll('table')].filter(t=>t.tHead&&/VO \d/.test(t.textContent)).map(t=>t.tHead.rows[0].cells[0].textContent.trim())); eq(vo[0],NO[lg],'number column of the variation orders');
    }finally{ await h.b.close(); } }); }
  if(on('names')){ const h=await start(), p=h.p; try{ await h.restore('s8'); await h.as('u_owner'); await h.openProject();
      for(const lg of ['ar','ckb','tr']) await check('names '+lg,async()=>{
        const r=await p.evaluate(([lg,names])=>names.map(n=>[n,window.__ev('trTo('+JSON.stringify(n)+','+JSON.stringify(lg)+')')]),[lg,['Living room','Dining room','Prayer room','Safety issues','Second coat','Karwan projects']]);
        for(const [n,t] of r) assert(t===n||!/[A-Za-z]/.test(t)||(lg==='tr'&&t!==n&&!n.split(' ').some(w=>t.split(' ').includes(w))),n+' -> '+t);
        const c=await p.evaluate(lg=>['1 room','12 rooms','2 coats','1 coat','4 issues','3 projects','14 days left','12 mm thick'].map(n=>[n,window.__ev('trTo('+JSON.stringify(n)+','+JSON.stringify(lg)+',true)')]),lg);
        for(const [n,t] of c) assert(t!==n&&t.includes(n.split(' ')[0]),'count '+n+' -> '+t); });
    }catch(e){ await check('names',()=>{ throw e; }); } await h.b.close(); }
  if(on('used')) for(const lg of ['ar','ckb','tr']){ const h=await start(), p=h.p; await check('used for '+lg,async()=>{ await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('purchase');
      const r=await p.evaluate(()=>{ const want=window.__ev("purchaseList(scopedItems()).map(e=>[...e.uses].slice(0,3).map(x=>T(x)).join(', '))"), got=[...document.querySelectorAll('#main table tbody tr')].map(r=>r.cells[r.cells.length-1].textContent.replace(/ \+[\d٠-٩]+$/,'')); return {n:want.filter(x=>x.includes(', ')).length,bad:want.map((x,i)=>[x,got[i]]).filter(x=>x[0]!==x[1])}; });
      assert(r.n>=3,'materials with several uses: '+r.n); eq(r.bad,[],'uses not in the person\'s language'); }); await h.b.close(); }
  if(on('numbers')) for(const phone of [true,false]) for(const lg of ['en','ckb']){ const tag='numbers '+lg+(phone?' phone':' computer'); const h=await start({phone}), p=h.p; try{ await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await h.restore('s8'); await h.as('u_owner');
      const all=[]; for(const x of await broken(p)) all.push('My projects: '+x);
      await h.openProject(); const tabs=await p.locator('.tab').evaluateAll(L=>L.map(x=>x.dataset.tab).filter(Boolean));
      for(const t of tabs){ await h.tab(t).catch(()=>{}); await p.waitForTimeout(350); for(const x of await broken(p)) all.push(t+': '+x); }
      await check(tag,()=>eq(all,[],'numbers broken over two lines'));
    }catch(e){ await check(tag,()=>{ throw e; }); } await h.b.close(); }
  if(on('boxes')) for(const phone of [true,false]) for(const lg of ['en','ckb']){ const h=await start({phone,motion:true}), p=h.p; await check('boxes '+lg+(phone?' phone':' computer'),async()=>{
      await p.addInitScript(l=>{ try{ localStorage.setItem('bios_lang',l); }catch(e){} },lg); await h.restore('s8',{bios_lang:lg}); await h.as('u_owner'); eq(await p.evaluate(()=>document.documentElement.dir||'ltr'),lg==='en'?'ltr':'rtl','direction');
      const r=await p.evaluate(async()=>{ window.__ev('toast(T("Choose ready-mix or mixed on site first. If you need no concrete now, set the volume to 0."),4000)'); window.__ev('errToast(new Error("invalid argument: too large"))'); await new Promise(r=>setTimeout(r,700));
        const at=s=>{ const b=document.querySelector(s).getBoundingClientRect(); return {mid:Math.round((b.left+b.right-document.documentElement.clientWidth)/2),t:b.top,b:b.bottom,h:b.height}; }; return {dark:at('body>.toast'),red:at('.err-toast'),H:innerHeight}; });
      assert(Math.abs(r.dark.mid)<=1&&Math.abs(r.red.mid)<=1,'in the middle: '+JSON.stringify(r)); assert(r.red.b<=r.dark.t,'not on each other: '+JSON.stringify(r)); assert(r.red.t>=0&&r.dark.b<=r.H,'inside the screen: '+JSON.stringify(r)); if(phone) assert(r.dark.h>45,'the dark one has two lines here: '+JSON.stringify(r)); }); await h.b.close(); }
  console.log(bad?'FAIL f_found: '+bad+' failed':'PASS f_found'); process.exit(bad?1:0); })();
