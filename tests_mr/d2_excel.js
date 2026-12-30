// Line 11: the Excel bill names the direct cost as such, goes on to the tender price, and says that it is an internal paper.
const {start,assert,eq,lastFile}=require('./s_lib.js');
const META='t/ezzc42c43qpg8iud29c7/x/meta', n=s=>+(s.replace(/\u00A0/g,' ').match(/IQD (-?[\d,]+)/)||[0,'0'])[1].replace(/,/g,'');
(async()=>{ let h, bad=[]; const no=(c,m)=>{ if(!c) bad.push(m); }, near=(a,b,m,by)=>no(typeof a==='number'&&Math.abs(a-b)<=(by||1),m+': '+a+', expected '+b);
  const open=async(o,extra,mut)=>{ h=await start(o||{}); await h.restore('s8',extra,mut); await h.as('u_owner'); await h.openProject(); await h.tab('boq'); await h.p.waitForSelector('[data-act=export]'); };
  const book=async()=>{ const p=h.p, b=(await h.downloads()).length; await p.click('[data-act=export]'); await p.waitForFunction(b=>JSON.parse(localStorage.getItem('__dl')||'[]').length>b,b,{timeout:20000}); return lastFile(h,/xlsx$/); };
  const done=async m=>{ no(!h.errs.length,m+': page errors '+h.errs.join(' | ')); await h.b.close(); if(bad.length) throw new Error(bad.length+' x\n  '+bad.slice(0,14).join('\n  ')); };
  // the row whose name starts with the text (English first, second language after " / ")
  const row=(rows,s)=>rows.find(r=>r&&typeof r[1]==='string'&&(r[1]===s||r[1].startsWith(s+' / ')))||[];
  const card=async()=>n(await h.p.locator('.card.tender .tg-row b').last().textContent());
  try{
    await open(); const tp=await card(); eq(tp,273152287,'the card on the screen'); const f=await book(); const S=f.rows('Summary'), B=f.rows('BOQ by Trade');
    const D='Direct cost (materials + labour)'; near(row(S,D)[6],232075010.4,'Summary, direct cost',0.01); near(row(S,'Contingency 0%')[6],0,'Summary, contingency'); near(row(S,'Overheads 7%')[6],16245250.73,'Summary, overheads'); near(row(S,'Profit 10%')[6],24832026.11,'Summary, profit'); near(row(S,'Tender price')[6],tp,'Summary, tender price');
    near(row(S,'Direct cost per m²')[6],297929.3,'direct cost per m²',0.1); near(row(S,'Tender price per m²')[6],350663,'tender price per m²'); no(S.findIndex(r=>r===row(S,'Tender price'))===S.findIndex(r=>r===row(S,D))+4,'the four rows follow the direct cost');
    near(row(B,D)[12],232075010.4,'BOQ by Trade, direct cost',0.01); near(row(B,'Tender price')[12],tp,'BOQ by Trade, tender price');
    for(const [k,R] of [['Summary',S],['BOQ by Trade',B]]){ const t=R.flat().filter(x=>typeof x==='string'); no(!t.some(x=>/GRAND TOTAL/i.test(x)),k+': GRAND TOTAL is still there'); no(R.slice(0,9).flat().some(x=>/^Internal cost bill: rates are cost rates/.test(x||'')),k+': no note that this is the internal bill'); no(t.some(x=>/^Date: [A-Z][a-z]{2} \d+, \d{4}$/.test(x)),k+': the date is not written with its month'); }
    // one floor: the same percentages on the cost of that floor, as on the screen; no figure per m²
    const v=await h.p.locator('select[data-chg=boqScope] option').evaluateAll(o=>(o.find(x=>/^f:/.test(x.value))||o[1]).value); await h.p.selectOption('select[data-chg=boqScope]',v); await h.p.waitForFunction(v=>document.querySelector('select[data-chg=boqScope]').value===v,v); await h.idle(); const c1=await card(), s1=(await book()).rows('Summary'); near(row(s1,'Tender price')[6],c1,'one floor, tender price'); no(!row(s1,'Tender price per m²').length,'one floor: no figure per m²'); await done('owner');
    // two currencies stay in their own columns; Kurdish as second language, digits 1, 2, 3
    await open({locale:'ar-IQ'},{bios_lang:'ckb',bios_nums:'1'},db=>{ db[META+'/lineItems/d2x']={item:'Steel beams',unit:'t',category:'Steel works',surface:'structure',opts:{},basis:'manual',qtyMode:'manual',quantity:10,unitCost:100,labourRate:0,cur:'USD',labCur:'IQD',details:'',roomId:null,unitId:null,floorId:null,total:0,createdAt:1795901087999}; });
    const k=await book(), K=k.rows('Summary'), t=row(K,'Tender price'); near(t[6],273152287.24,'two currencies, dinars',0.02); near(t[7],1177,'two currencies, dollars',0.01); no(/نرخی تەندەر/.test(t[1]||''),'the name in Kurdish: '+t[1]); near(row(K,'Overheads 7%')[7],70,'overheads in dollars',0.01); no(/^Overheads 7% \/ خەرجی گشتی$/.test(row(K,'Overheads 7%')[1]||''),'overheads: '+row(K,'Overheads 7%')[1]); no(!K.flat().some(x=>/[\u0660-\u0669\u06F0-\u06F9]/.test(String(x))),'digits'); await done('two currencies');
    console.log('PASS d2_excel');
  }catch(e){ console.log('FAIL d2_excel: '+e.message+(bad.length&&!e.message.includes(bad[0])?'\n  '+bad.slice(0,14).join('\n  '):'')); if(h) await h.b.close(); process.exit(1); } })();
