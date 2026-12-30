// SI-1 in the B.A.B.Y BOQ app: "Materials to order" has the choice too; until then the volume is one open line on the screen, in the quotation and in Excel.
// Run: MR_URL=http://127.0.0.1:8765/wt/NAME/page_boq.html node tests_mr/si1_boq.js
const {start,assert,eq,SP}=require('./mr_lib.js'); const XLSX=require(SP+'/xlsx.full.min.js'); const T='t/vg682jjb3xjbvir8ssu6/x/meta', SHOT=process.env.SHOT;
const OPEN='Concrete C30/37 · ready-mix or mixed on site?', R1='Ready-mix concrete C30/37', CEM='Cement (50 kg bag) for C30/37';
(async()=>{ for(const lang of ['en','ckb']){ const h=await start({phone:lang==='ckb'}), p=h.p; p.setDefaultTimeout(9000); try{
  const until=async(f,m)=>{ for(const t=Date.now();;){ const v=await f().catch(()=>0); if(v) return v; if(Date.now()-t>15000) throw new Error('waited for: '+m); await p.waitForTimeout(150); } };
  const wide=()=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth), meta=async()=>(await h.store())[T];
  const rows=()=>p.$$eval('#main table tbody tr',l=>l.map(r=>[r.querySelector('b')?r.querySelector('b').textContent.trim():'',(r.querySelector('td.num,.num')||{}).textContent,!!r.querySelector('input[type=checkbox]')]).filter(x=>/C30\/37/.test(x[0])));
  const sheet=async()=>{ const n=(await h.downloads()).length; await p.click('[data-act=export]'); const D=await until(async()=>(await h.downloads()).slice(n).find(d=>/xlsx$/.test(d.filename)),'the Excel file'); const wb=XLSX.read(Buffer.from(D.b64,'base64'),{type:'buffer'}); return wb.SheetNames.map(s=>XLSX.utils.sheet_to_csv(wb.Sheets[s])).join('\n'); };
  await h.restore('villa1',{bios_lang:lang}); await h.as('u_owner'); await h.openProject(); await h.tab('purchase'); 
  eq(await p.$$eval('#main [data-way]',l=>l.map(b=>b.getAttribute('aria-checked'))),['false','false'],'two buttons, neither pressed'); const bill=()=>p.evaluate(()=>window.__ev('Math.round(items.reduce((a,li)=>a+liTotal(li),0))')), b0=await bill(); eq(await wide(),0,'no sideways scroll'); if(SHOT) await p.screenshot({path:SHOT+'/si1_boq_'+lang+'.png'});
  if(lang==='en'){ eq(await rows(),[[OPEN,'28.84',false]],'one open line'); const x=await sheet(); assert(x.includes(OPEN)&&!/alternative/i.test(x)&&!x.includes(CEM),'the open line in Excel'); }
  await p.click('#main [data-way=site]'); await until(async()=>(await meta()).concMix==='site','saved'); if(lang==='en') eq(await rows(),[[CEM,'231',true]],'cement only'); assert(!/alternative|بديل|جێگرەوە/i.test(await h.text()),'the old word');
  await p.click('#main [data-way=ready]'); await until(async()=>(await meta()).concMix==='ready','saved'); eq(await bill(),b0,'the bill is the same');
  if(lang==='en'){ eq(await rows(),[[R1,'28.84',true]],'ready-mix only'); const x=await sheet(); assert(x.includes(R1)&&!/alternative/i.test(x)&&!x.includes(CEM),'Excel'); await p.click('#main [data-act=rfq]'); await p.click('.modal [data-ok]'); await p.waitForSelector('#rfqText'); assert((await p.inputValue('#rfqText')).includes(R1),'the quotation'); await h.closeModals(); }
  eq(h.errs,[],'no page errors'); await h.b.close(); }catch(e){ console.log('FAIL si1_boq '+lang+': '+e.message.split('\n')[0].slice(0,400)); await h.b.close(); process.exit(1); } }
  console.log('PASS si1_boq'); })();
