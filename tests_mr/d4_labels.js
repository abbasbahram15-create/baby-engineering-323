// Line 22: every money figure says which price it is. The project card and the tile per m² speak of the tender price,
// the Home tile says why its total is above the card. On a phone the tiles are not cut off, in all four languages.
const {start}=require('./mr_lib.js');
(async()=>{ const bad=[], ck=(c,m)=>{ if(!c) bad.push(m); }, flat=t=>String(t||'').replace(/[\u00A0\s]+/g,' ').trim(); let h=null;
  const WORDS={en:['Tender price / m²','contract or tender prices + approved variations','Tender price'],ar:['سعر المناقصة / م²','أسعار العقود أو المناقصات + الأوامر التغييرية الموافق عليها','سعر المناقصة'],ckb:['نرخی تەندەر / م²','نرخی گرێبەست یان تەندەر + گۆڕانکارییە پەسەندکراوەکان','نرخی تەندەر'],tr:['Teklif fiyatı / m²','sözleşme veya teklif fiyatları + onaylı değişiklikler','Teklif fiyatı']};
  // a text that is wider than its box, or lies outside the screen
  const cut=sel=>h.p.locator(sel).evaluateAll(L=>L.flatMap(e=>[e,...e.querySelectorAll('span,b,em')]).filter(e=>{ const r=e.getBoundingClientRect(); return e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||r.left<-1||r.right>innerWidth+1; }).map(e=>e.textContent.slice(0,50)));
  try{ for(const phone of [false,true]){ h=await start({phone}); const p=h.p; await h.restore('s8');
      for(const l of phone?['en','ckb','ar','tr']:['en']){ await p.evaluate(l=>localStorage.setItem('bios_lang',l),l); await h.as('u_owner'); await p.waitForSelector('.co-k'); const W=WORDS[l], m=(phone?'phone ':'')+l+': ';
        const t=p.locator('.co-k>div').first(), home=flat(await t.innerText()); ck(home.includes('277,652,287'),m+'Home tile: '+home); ck(home.includes(W[1]),m+'Home tile has no small line: '+home);
        const card=p.locator('.proj-card').first(), c=flat(await card.innerText()); ck(c.includes(W[2]+' IQD 273,152,287'),m+'card: '+c); ck(/350,663\/(m²|م²)/.test(c),m+'card per m²: '+c); let x=await cut('.co-k>div,.pc-cap,.pc-total'); ck(!x.length,m+'cut off on Home: '+x.join(' | '));
        await h.openProject(); const K=p.locator('.ph-kpis .kpi'), k=(await K.allTextContents()).map(flat), i=k.findIndex(y=>y.startsWith(W[0])); ck(i>=0,m+'no tile "'+W[0]+'": '+k.join(' | ')); ck(i>=0&&k[i].includes('350,663')&&k[i].includes('297,929'),m+'tile per m²: '+k[i]); if(l==='en') ck(!k.some(y=>/^Cost \/ m²/i.test(y))&&/direct IQD 297,929/.test(k[i]||''),m+'names: '+k.join(' | '));
        x=await cut('.ph-kpis .kpi'); ck(!x.length,m+'cut off in the project: '+x.join(' | ')); if(process.env.PIC){ await p.screenshot({path:process.env.PIC+'/l22_'+(phone?'phone_':'')+l+'_project.png'}); await h.as('u_owner'); await p.waitForSelector('.co-k'); await p.screenshot({path:process.env.PIC+'/l22_'+(phone?'phone_':'')+l+'_home.png',fullPage:true}); } }
      ck(!h.errs.length,'page errors: '+h.errs.join(' | ')); await h.b.close(); h=null; }
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); console.log('PASS d4_labels');
  }catch(e){ console.log('FAIL d4_labels: '+e.message); if(h) await h.b.close().catch(()=>{}); process.exit(1); } })();
