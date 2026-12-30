// B.A.B.Y BOQ web edition: every screen of the sign-in gate and the admin panel is translated in Arabic, Kurdish and
// Turkish (no English word left except the app's name, e-mail addresses and the admin's own message). Real project, local server.
const {chromium}=require('playwright');
const URL=process.env.WEB_URL||'http://127.0.0.1:8767/boq/baby-boq-web.html', mail=t=>'boqt-'+t+'@'+'example.com';
let pass=0, fail=0; const ok=(c,m)=>{ if(c){pass++;console.log('PASS '+m);} else {fail++;console.log('FAIL '+m);} };
const strip=t=>t.replace(/B\.A\.B\.Y( BOQ)?|BOQ|\S+@\S+|\(\d+\)|Test \w+( renamed)?|test\.\w+/g,'');
// Turkish is written in Latin letters, so there the check looks for the English source words instead of any Latin word
const EN=/\b(Sign|sign|password|Password|account|Account|accounts|approval|approve|Approve|Approved|Waiting|Blocked|Block|Unblock|Created|Projects|Status|Name|Save|Close|owner|maintenance|Message|Forgot|Create|Repeat|Send|link|Check|again|Reset|enter|valid|Wrong|blocked|waiting|device|Stay|Let|new|without|only|admin|everyone)\b/g;
let LANG_NOW='';
const english=t=>LANG_NOW==='tr'?(strip(t).match(EN)||[]):(strip(t).match(/\b[A-Za-z]{3,}\b/g)||[]);
(async()=>{ const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}:undefined});
 for(const lang of ['ar','ckb','tr']){ for(const vp of [{width:1300,height:900},{width:390,height:844}]){
  LANG_NOW=lang; const c=await b.newContext({viewport:vp}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(l=>{ localStorage.setItem('bios_lang',l); localStorage.setItem('babyVerSeen','99'); },lang);
  const tag=lang+(vp.width<500?' phone':' desk');
  const look=async(name)=>{ await p.waitForTimeout(500); const t=await p.locator('#main').innerText(); const e=english(t); ok(e.length===0,tag+' '+name+' translated'+(e.length?': '+e.join(','):''));
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+' '+name+': no sideways scroll'); };
  await p.goto(URL); await p.waitForSelector('#wgMail'); await look('sign-in');
  await p.click('#wgGo'); await look('sign-in error');
  await p.click('#wgToUp'); await look('sign-up'); await p.click('#wgGo'); await look('sign-up error');
  await p.click('#wgToIn'); await p.click('#wgToForgot'); await look('reset'); await p.click('#wgGo'); await look('reset error');
  await p.click('#wgToIn'); await p.fill('#wgMail',mail('n')); await p.fill('#wgPass','Boq-test-pass-2026'); await p.click('#wgGo'); await p.waitForSelector('#wgWait'); await look('waiting');
  await p.click('#wgOut'); await p.waitForSelector('#wgMail');
  await p.fill('#wgMail',mail('k')); await p.fill('#wgPass','Boq-test-pass-2026'); await p.click('#wgGo'); await p.waitForSelector('#wgWait'); await look('blocked');
  await p.click('#wgOut'); await p.waitForSelector('#wgMail');
  await p.fill('#wgMail',mail('m')); await p.fill('#wgPass','Boq-test-pass-2026'); await p.click('#wgGo'); await p.waitForSelector('[data-act=account]:not([disabled])'); await p.waitForTimeout(2500);
  if(await p.locator('#suForm').count()){ const t=await p.locator('#suForm > p.muted').innerText(); ok(english(t).length===0,tag+' profile step sentence translated: '+t); }
  else { await p.click('[data-act=account]'); await p.click('#amAccounts'); await p.waitForSelector('.wadm'); await p.waitForTimeout(600);
    const t=await p.locator('.modal').innerText(); const e=english(t); ok(e.length===0,tag+' admin panel translated'+(e.length?': '+e.join(','):'')); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);
    await p.click('[data-act=account]'); await p.click('#accMenu [data-am=out]'); await p.waitForTimeout(300); const s=await p.locator('.modal').innerText(); ok(english(s).length===0,tag+' sign-out window translated'+(english(s).length?': '+english(s).join(','):'')); }
  ok(errs.length===0,tag+' no page errors '+errs.join('|'));
  await c.close(); } }
 console.log(fail?'FAIL web4_langs '+fail+' failed, '+pass+' passed':'ALL PASS web4_langs '+pass); await b.close(); process.exit(fail?1:0); })().catch(e=>{ console.log('FAIL web4_langs: '+e.message.split('\n')[0]); process.exit(1); });
