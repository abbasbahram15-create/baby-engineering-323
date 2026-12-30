// Nothing on a screen may keep moving while nobody touches it: an endless animation makes the browser paint the whole screen
// again and again (about half a processor core for every open page here; heat and battery on a phone). 3.2.1: the rays of the sun
// (and the star of the moon) in the light/dark switch never stop.
//   MR_URL=... node tests_mr/m_still.js
const {start,assert,eq}=require('./mr_lib.js');
let bad=0; const check=async(name,fn)=>{ try{ await fn(); console.log('PASS '+name); }catch(e){ bad++; console.log('FAIL '+name+': '+String(e.message).replace(/^ASSERT FAILED: /,'').split('\n')[0]); } };
// endless animations of things on the screen; a short one that is still running gets time to end
const endless=p=>p.evaluate(()=>[...new Set(document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getComputedTiming().endTime===Infinity).map(a=>{ const e=a.effect.target; return (a.animationName||'?')+' on '+e.tagName.toLowerCase()+'.'+(e.className.baseVal!=null?e.className.baseVal:e.className); }))]);
const running=p=>p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length);
const still=async p=>{ await p.mouse.move(650,700); await p.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'),null,{timeout:6000}).catch(()=>{}); eq(await endless(p),[],'moves for ever'); eq(await running(p),0,'running animations'); };
(async()=>{ for(const theme of ['light','dark']) for(const phone of [false,true]){ const tag=theme+(phone?' phone':' computer'); const h=await start({motion:true,phone}), p=h.p; try{
   await p.addInitScript(t=>{ try{ localStorage.setItem('bios_theme',t); }catch(e){} },theme); await h.restore('s8'); await h.as('u_owner');
   await check(tag+': my projects',()=>still(p));
   await h.openProject(); await check(tag+': the project screen',()=>still(p));
   await h.ctx.setOffline(true); await p.evaluate(()=>window.dispatchEvent(new Event('offline'))); await check(tag+': the offline mark',async()=>{ await p.waitForSelector('.net-b.off',{timeout:4000}); await still(p); }); await h.ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online')));
   if(!phone){ const n=await p.evaluate(()=>{ const s=document.querySelector('#themeSw [aria-checked=true]'); return s&&s.dataset.themeV; }); eq(n,theme,'the look');
     await check(tag+': the drawing moves while the pointer is on the switch',async()=>{ await p.hover('#themeSw [aria-checked=true]'); await p.waitForTimeout(200); assert((await endless(p)).some(x=>/^(rays|twinkle) /.test(x)),'it stands still'); }); await check(tag+': and stops when the pointer leaves',()=>still(p));
     for(const t of await p.locator('.tab').evaluateAll(L=>L.filter(x=>x.getClientRects().length).map(x=>x.dataset.tab))){ await h.tab(t); await check(tag+': tab '+t,()=>still(p)); } }
  }catch(e){ await check(tag,()=>{ throw e; }); } await h.b.close(); }
  console.log(bad?'FAIL m_still: '+bad+' failed':'PASS m_still'); process.exit(bad?1:0); })();
