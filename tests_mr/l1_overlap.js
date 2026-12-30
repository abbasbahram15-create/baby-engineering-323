// No text may lie on another text: every tab of a project in two currencies, on a phone and on a computer, in four languages.
// The amounts "IQD 273,152,287 + $ 34,535.56" are the longest texts of the app.
//   LANGS=en,ar,ckb,tr SIZES=phone,desk node tests_mr/l1_overlap.js [tab ...]      LIST=1 only lists (to compare two versions)
const {start,assert,TEAM}=require('./mr_lib.js');
const LANGS=(process.env.LANGS||'en,ar,ckb,tr').split(','), SIZES=(process.env.SIZES||'phone,desk').split(','), only=process.argv.slice(2);
const dollars=db=>{ let i=0; for(const k in db) if(k.startsWith(TEAM+'/lineItems/')&&i++%3===0){ const x=db[k]; x.unitCost=Math.round((x.unitCost||0)/1310*100)/100; x.labourRate=Math.round((x.labourRate||0)/1310*100)/100; x.cur='USD'; x.labCur='USD'; }
  for(const k in db) if(/\/meta\/(certs|contract|receipts)\//.test(k)) delete db[k]; };   // the contract is then the tender price, in both currencies
// pairs of texts whose lines lie on each other (the letters, 1.5 x their size: the line of an Arabic font is twice as high as its letters); menus, fixed bars, drawings and the watermark lie over the page on purpose
const find=()=>{ const out=new Set(), L=[], over=new Map(); const isOver=e=>{ if(!e||e===document.body) return false; if(over.has(e)) return over.get(e); const s=getComputedStyle(e), v=/fixed|sticky/.test(s.position)||s.visibility==='hidden'||+s.opacity===0||isOver(e.parentElement); over.set(e,v); return v; };
  const box=(e,r)=>{ let a={l:r.left,t:r.top,r:r.right,b:r.bottom}; for(let x=e;x&&x!==document.body;x=x.parentElement){ const s=getComputedStyle(x); if(/auto|scroll|hidden|clip/.test(s.overflowX+s.overflowY)){ const q=x.getBoundingClientRect(); a={l:Math.max(a.l,q.left),t:Math.max(a.t,q.top),r:Math.min(a.r,q.right),b:Math.min(a.b,q.bottom)}; } } return a; };
  const tw=document.createTreeWalker(document.querySelector('#main')||document.body,NodeFilter.SHOW_TEXT); let n; while((n=tw.nextNode())){ const e=n.parentElement; if(!n.nodeValue.trim()||e.closest('svg,script,style,option,select,.wm,.ctip,[hidden],details:not([open])>:not(summary)')||isOver(e)) continue;
    const g=document.createRange(); g.selectNodeContents(n); const fs=parseFloat(getComputedStyle(e).fontSize)*.75; for(const q of g.getClientRects()){ if(q.width<2||q.height<4) continue; const m=(q.top+q.bottom)/2, r={left:q.left,right:q.right,top:Math.max(q.top,m-fs),bottom:Math.min(q.bottom,m+fs)}, b=box(e,r); if(b.r-b.l>1&&b.b-b.t>3) L.push(Object.assign(b,{n,e,x:n.nodeValue.trim().replace(/\s+/g,' ').slice(0,46)})); } }
  L.sort((a,b)=>a.t-b.t); for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length&&L[j].t<L[i].b;j++){ const a=L[i], b=L[j]; if(a.n===b.n) continue; const w=Math.min(a.r,b.r)-Math.max(a.l,b.l), t=Math.min(a.b,b.b)-Math.max(a.t,b.t); if(w>2&&t>Math.min(a.b-a.t,b.b-b.t)*.35) out.add(a.x+' / '+b.x); }
  return [...out]; };
(async()=>{ const bad=[]; let n=0;
  for(const size of SIZES) for(const lang of LANGS){ const h=await start({phone:size==='phone'}), p=h.p, tag=lang+'/'+size;
    const look=async w=>{ await p.waitForTimeout(350); n++; (await p.evaluate('('+find+')()')).forEach(x=>{ bad.push(tag+' '+w+': '+x); if(process.env.LIST) console.log(bad[bad.length-1]); }); };
    try{ await p.addInitScript(l=>{ if(!sessionStorage.getItem('__l1')){ localStorage.setItem('bios_lang',l); sessionStorage.setItem('__l1','1'); } },lang);
      await h.restore('s8',{bios_lang:lang},dollars); await h.as('u_owner'); if(!only.length) await look('Home'); await h.openProject(); await p.waitForTimeout(2500);
      const tabs=await p.locator('.tab[data-tab]').evaluateAll(L=>L.map(x=>x.dataset.tab)); for(const t of tabs.filter(t=>!only.length||only.includes(t))){ await h.tab(t); await p.waitForTimeout(500); await look(t);
        for(const a of ['scView','cashView','estView']){ const v=await p.locator(`#main [data-act=${a}]`).evaluateAll(L=>L.map(x=>x.dataset.v)).catch(()=>[]); for(const x of [...new Set(v)]){ const b=p.locator(`#main [data-act=${a}][data-v="${x}"]`).first(); if(await b.count()&&await b.isVisible()){ await b.click(); await p.waitForTimeout(600); await h.idle(); await look(t+' > '+x); } } }
        if(t==='site'){ await p.click('[data-act=newCert]'); await p.waitForSelector('[data-act=issueCert]'); await h.idle(); const put=async(q,v)=>{ const l=p.locator(q).first(); if(!await l.count()) return; await l.fill(String(v)); await l.press('Tab'); await h.idle(); };
          for(const [k,v] of [['retentionPct',10],['advancePct',15],['recoveryPct',30],['taxPct',3],['penalties',250000]]) await put(`[data-chg=certField][data-k=${k}]`,v); const c=await p.locator('[data-chg=certPct]').count(); for(let i=0;i<Math.min(c,9);i++) await put(`:nth-match([data-chg=certPct],${i+1})`,100); await look('site > certificate');
          if(process.env.SHOT) await p.locator('.cert-sum').first().screenshot({path:process.env.SHOT+'_'+lang+'_'+size+'.png'}); } }
      await h.b.close();
    }catch(e){ bad.push(tag+' stopped: '+e.message.slice(0,300)); if(process.env.LIST) console.log(bad[bad.length-1]); await h.b.close(); } }
  if(process.env.LIST){ console.log('('+n+' screens)'); return; }
  if(bad.length){ console.log('FAIL l1_overlap: '+bad.length+' texts lie on others\n  '+bad.slice(0,60).join('\n  ')); process.exit(1); } console.log('PASS l1_overlap ('+n+' screens)'); })();
