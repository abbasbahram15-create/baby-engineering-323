// Read-only: how a right-to-left page draws number-only dates joined by an arrow, a dash, or a time. No app code, no network.
let pw; for (const p of ['playwright','/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/node_modules/playwright','/home/user/node_modules/playwright','playwright-core']) { try { pw=require(p); break; } catch(e){} }
if(!pw){ console.log('NO PLAYWRIGHT'); process.exit(0); }
(async()=>{
  const b=await pw.chromium.launch(); const p=await b.newPage();
  const samples=['3/12/2026 → 10/12/2026','Plaster · 3/12/2026 → 10/12/2026 · 12','٣/١٢/٢٠٢٦ → ١٠/١٢/٢٠٢٦','Dec 3, 2026 → Dec 10, 2026','3 كانون الأول 2026 → 10 كانون الأول 2026','28/11 – 4/12/2026','3/12 07:01','@ali · 3/12 07:01'];
  await p.setContent('<html dir="rtl" lang="ckb"><head><style>[dir=rtl] .num{direction:ltr;unicode-bidi:isolate}</style></head><body style="font:16px sans-serif">'+samples.map((s,i)=>'<p id="a'+i+'"></p><p><b class="num" id="n'+i+'"></b></p>').join('')+'</body></html>');
  const r=await p.evaluate((samples)=>{ const out=[]; const vis=(el)=>{ const tn=el.firstChild, txt=tn.nodeValue, pos=[]; for(let k=0;k<txt.length;k++){ const rg=document.createRange(); rg.setStart(tn,k); rg.setEnd(tn,k+1); const rc=rg.getBoundingClientRect(); if(txt[k]!==' ') pos.push([txt[k],rc.left]); } return pos.sort((a,b)=>a[1]-b[1]).map(x=>x[0]).join(''); };
    samples.forEach((s,i)=>{ const a=document.getElementById('a'+i), n=document.getElementById('n'+i); a.textContent=s; n.textContent=s; out.push({src:s,plainLeftToRight:vis(a),inNumClassLeftToRight:vis(n)}); }); return out; },samples);
  for(const x of r) console.log(JSON.stringify(x));
  await b.close();
})().catch(e=>{ console.log('FAILED '+String(e).slice(0,300)); });
