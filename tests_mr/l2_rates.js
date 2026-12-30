// Every exchange rate on the page is drawn from left to right, also on a right-to-left page: in "1 EUR = 1.08 USD" the 1 stands left of EUR and EUR left of USD.
// Read the other way round it is the opposite rate, and in the currency window it stands over the box where the rate is typed.
//   MR_LANG=ar,ckb MR_SHOT=<prefix> node tests_mr/l2_rates.js
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const LANGS=(process.env.MR_LANG||'ar,ckb').split(',');
// all rates that can be seen now, with the ones whose parts stand in the wrong order
const look=()=>{ const seen=[], bad=[]; const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
  const at=(node,i,k)=>{ const g=document.createRange(); g.setStart(node,i); g.setEnd(node,i+k); const q=g.getBoundingClientRect(); return q.width?q.left+q.width/2:null; };
  while((n=tw.nextNode())){ const e=n.parentElement; if(!e||e.closest('script,style,option,[hidden]')) continue; const re=/([1١]) ([A-Z]{3}) =(?: (?:…|[\d.,٠-٩٫٬]+) ([A-Z]{3}))?/g; let m;
    while((m=re.exec(n.nodeValue))){ const a=at(n,m.index,1), b=at(n,m.index+2,3), c=m[3]?at(n,m.index+m[0].length-3,3):null; if(a==null||b==null) continue; const t=n.nodeValue.replace(/\s+/g,' ').trim().slice(0,90); seen.push(m[0]); if(!(a<b)||(c!=null&&!(b<c))) bad.push(m[0]+'   in: '+t); } }
  // a rate with a box between its two currencies
  document.querySelectorAll('.cc-row input').forEach(i=>{ const r=i.closest('.cc-row'), tx=[...r.querySelectorAll('span')].filter(s=>!s.children.length), a=tx.find(s=>/^1 [A-Z]{3} =$/.test(s.textContent.trim())), b=tx.find(s=>/^[A-Z]{3}$/.test(s.textContent.trim())); if(!a||!b) return; const x=q=>q.getBoundingClientRect().left; seen.push('row '+a.textContent+' [ ] '+b.textContent); if(!(x(a)<x(i)&&x(i)<x(b))) bad.push('row: '+a.textContent+' [ ] '+b.textContent); });
  return {seen,bad}; };
(async()=>{ const bad=[]; let h;
  try{ for(const lang of LANGS){ h=await start({}); const p=h.p; await p.addInitScript(l=>localStorage.setItem('bios_lang',l),lang);
      const see=async(w,least)=>{ await p.waitForTimeout(400); const r=await p.evaluate('('+look+')()'); assert(r.seen.length>=least,lang+' '+w+': '+least+' rates expected, seen '+JSON.stringify(r.seen)); r.bad.forEach(x=>bad.push(lang+' '+w+': '+x)); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+lang+'_'+w.replace(/\W+/g,'_')+'.png'}); };
      await h.restore('s8',{bios_lang:lang},db=>{ db[TEAM+'/log/zz1']={at:Date.now(),by:'kawa.pm',action:'Exchange rate',detail:'1 USD = 1,315 IQD'}; }); await h.as('u_owner');
      await p.click('[data-act=newProject]'); await p.waitForSelector('#npCur'); await p.selectOption('#npCur','USD'); await p.selectOption('#npCur2','EUR'); await see('new project',1); await h.closeModals();
      await h.openProject(); await see('project page',2);
      await p.evaluate(()=>{ window.__ev('void curConvert()'); }); await p.waitForSelector('#ccA'); await see('currencies, the same pair',2); await p.selectOption('#ccA','USD'); await p.selectOption('#ccB','EUR'); await p.waitForFunction(()=>/EUR/.test(document.querySelector('#ccFxL').textContent)); await see('currencies, a new pair',3); await h.closeModals();
      await p.evaluate(()=>{ window.__ev('void fxUpdate()'); }); await p.waitForSelector('#fxNewIn'); await see('update the rate',2); await h.closeModals();
      await h.tab('schedule'); await see('schedule',1);
      await h.tab('rates'); await p.click('[data-act=rateView][data-v=track]'); await p.waitForSelector('.ph-tbl'); await see('price tracker',1);
      await p.click('[data-act=phRecord]'); await p.waitForSelector('[data-pk]'); await see('record prices',2); await h.closeModals();
      await p.click('[data-act=phHist][data-k^=fx]'); await p.waitForSelector('.modal .ph-chart, .modal table'); await see('history of a rate',2); await h.closeModals();
      await p.evaluate(()=>{ window.__ev('PH.push({id:"zz",key:FXK("USD","IQD"),price:1400,cur:"IQD",date:today_(),createdAt:Date.now()}); void phReprice()'); }); await p.waitForSelector('#rpFx'); await see('re-price the bill',2); await h.closeModals();
      assert(!h.errs.length,'page errors: '+h.errs.join(' | ')); await h.b.close(); }
    assert(!bad.length,bad.length+' rates are drawn the wrong way round:\n  '+bad.join('\n  ')); console.log('PASS l2_rates');
  }catch(e){ console.log('FAIL l2_rates: '+e.message); if(h) await h.b.close(); process.exit(1); } })();
