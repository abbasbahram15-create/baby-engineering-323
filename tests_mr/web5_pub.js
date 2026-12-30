// Stage C: the protected (scrambled) web page behaves like the readable one on the sign-in gate.
// For en, ar, ckb, tr at desk and phone width: the gate opens, the sign-in / sign-up / reset screens and the
// empty-form error show the SAME text as the readable build, no sideways scroll, no page error.
//   READ_URL=... PUB_URL=... node tests_mr/web5_pub.js
const {chromium}=require('playwright');
const READ=process.env.READ_URL||'http://127.0.0.1:8768/boq/baby-boq-web.html';
const PUB=process.env.PUB_URL||'http://127.0.0.1:8768/boq/baby-boq-web.pub.html';
let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('PASS '+m);} else {fail++;console.log('FAIL '+m);} };
async function screens(b,url,lang,vp){
  const c=await b.newContext({viewport:vp}); const p=await c.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(l=>{ localStorage.setItem('bios_lang',l); localStorage.setItem('babyVerSeen','99'); },lang);
  const out={}; const grab=async k=>{ await p.waitForTimeout(400); out[k]=(await p.locator('#main').innerText()).trim();
    out[k+':wide']=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth); };
  await p.goto(url); await p.waitForSelector('#wgMail',{timeout:30000}); await grab('sign-in');
  await p.click('#wgGo'); await grab('sign-in error');
  await p.click('#wgToUp'); await grab('sign-up');
  await p.click('#wgToIn'); await p.click('#wgToForgot'); await grab('reset');
  out.dir=await p.evaluate(()=>document.documentElement.dir||getComputedStyle(document.body).direction);
  out.errs=errs; await c.close(); return out;
}
(async()=>{ const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}:undefined});
  for(const lang of ['en','ar','ckb','tr']) for(const vp of [{width:1300,height:900},{width:390,height:844}]){
    const tag=lang+(vp.width<500?' phone':' desk');
    const r=await screens(b,READ,lang,vp), q=await screens(b,PUB,lang,vp);
    for(const k of ['sign-in','sign-in error','sign-up','reset']){
      ok(q[k]&&q[k]===r[k],tag+' '+k+': same text as the readable build'+(q[k]===r[k]?'':' | pub='+JSON.stringify((q[k]||'').slice(0,120))+' read='+JSON.stringify((r[k]||'').slice(0,120))));
      ok(q[k+':wide'],tag+' '+k+': no sideways scroll'); }
    if(lang==='ar'||lang==='ckb') ok(q.dir==='rtl',tag+' right-to-left');
    ok(q.errs.length===0,tag+' no page errors '+q.errs.join('|'));
  }
  console.log(fail?'FAIL web5_pub '+fail+' failed, '+pass+' passed':'ALL PASS web5_pub '+pass); await b.close(); process.exit(fail?1:0);
})().catch(e=>{ console.log('FAIL web5_pub: '+e.message); process.exit(1); });
