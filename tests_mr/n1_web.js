// The online version (B.A.B.Y BOQ with accounts) against an in-memory stand-in for its server: nothing leaves this machine.
//   const {open}=require('./n1_web.js'); const w=await open(url); await w.signIn(); ... w.blocked = what the page's content rule refused
// Made from the designer's stand-in (design322/online/mock.js), plus photo storage and the list of refused things.
const {chromium}=require('playwright'); const {lib}=require('./libs.js');
const SB='https://ypsxbtwmnovpvrgfwmkm.supabase.co', ME={id:'aaaaaaaa-0000-4000-8000-000000000000',name:'Azad'};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
function server(){ const docs=new Map(), files=[], log=[]; let seq=0; const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
  const user={id:ME.id,aud:'authenticated',role:'authenticated',email:'azad@example.com',app_metadata:{},user_metadata:{name:ME.name},created_at:'2026-12-01T00:00:00Z'};
  const ses=()=>{ const now=Math.floor(Date.now()/1000); return {access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:ME.id,exp:now+3600,role:'authenticated',n:++seq})+'.x',token_type:'bearer',expires_in:3600,expires_at:now+3600,refresh_token:'r'+seq,user}; };
  const route=async rt=>{ const r=rt.request(), u=new URL(r.url()), P=u.pathname, H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
    const J=(s,b)=>rt.fulfill({status:s,headers:H,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)}).catch(()=>{});
    log.push(r.method()+' '+P); if(r.method()==='OPTIONS') return rt.fulfill({status:200,headers:H});
    if(P.startsWith('/auth/')) return P.endsWith('/token')?J(200,ses()):P.endsWith('/user')?J(200,user):J(204);
    if(P.includes('/storage/v1/object/sign/')&&r.method()==='POST') return J(200,{signedURL:P.replace('/storage/v1','')+'?token=t'});
    if(P.includes('/storage/v1/object/')&&r.method()==='POST'){ files.push(P); return J(200,{Id:'f'+files.length,Key:P.split('/object/')[1]}); }
    if(P.includes('/storage/v1/object/')) return rt.fulfill({status:200,headers:H,contentType:'image/png',body:PNG});
    if(P.endsWith('/app_config')) return J(200,[{id:1,min_version:'0',maintenance:false,message:'',open_signup:false}]);
    if(P.endsWith('/profiles')) return J(200,[{id:ME.id,name:ME.name,approved:true,blocked:false,is_admin:false}]);
    const put=(path,data)=>{ const o=docs.get(path); docs.set(path,{path,data,n:o?o.n:++seq}); };
    if(P.endsWith('/rpc/doc_merge')){ const b=JSON.parse(r.postData()), o=docs.get(b.p_path); put(b.p_path,Object.assign({},o&&o.data,b.p_data)); return J(204); }
    if(P.endsWith('/documents')){ const eq=k=>{ const v=u.searchParams.get(k); return v==null?null:v.replace(/^eq\./,''); };
      if(r.method()==='GET'){ const o=+(u.searchParams.get('offset')||0), l=+(u.searchParams.get('limit')||1000);
        const L=[...docs.values()].filter(d=>(!eq('path')||eq('path')===d.path)&&(!eq('parent')||eq('parent')===d.path.replace(/\/[^/]*$/,''))).sort((a,b)=>a.n-b.n); return J(200,L.slice(o,o+l).map(d=>({path:d.path,data:d.data}))); }
      if(r.method()==='DELETE'){ docs.delete(eq('path')); return J(204); }
      const b=JSON.parse(r.postData()); put(b.path,b.data); return J(201); }
    return J(404,{message:'?'}); };
  const seed=()=>{ const t=Date.now(), B='u/'+ME.id+'/p/P1', put=(p,d)=>docs.set(p,{path:p,data:d,n:++seq});
    put('u/'+ME.id,{name:ME.name,username:'azad',age:35,termsAcceptedAt:t,termsVersion:99,lastSeenAt:t,createdAt:t});
    put(B,{kind:'project',name:'Villa Erbil',currency:'USD',createdAt:t,updatedAt:t}); put(B+'/floors/F1',{name:'Ground Floor',repeat:1,sortOrder:0,createdAt:t});
    for(let i=0;i<2;i++) put(B+'/rooms/R'+i,{name:'Room '+i,type:'bedroom',floorId:'F1',unitId:null,length:5,width:4,floorAreaM2:20,perimeterM:18,heightM:3,sortOrder:i,createdAt:t+i});
    for(let i=0;i<3;i++) put(B+'/lineItems/L'+i,{itemId:'f_porc120',item:'Porcelain floor tile 120x60 cm',unit:'m2',category:'Floor Tiling',surface:'floor',opts:{tile:'120x60',waste:10},basis:'floor_area',qtyMode:'auto',quantity:20,unitCost:20,labourRate:7,cur:'USD',labCur:'USD',details:'',roomId:'R'+(i%2),unitId:null,floorId:null,total:0,createdAt:t+i}); };
  seed(); return {docs,files,log,route}; }
async function open(url,o={}){ const srv=server(), b=await chromium.launch(), c=await b.newContext({viewport:{width:1300,height:900},reducedMotion:'reduce',acceptDownloads:true}); const asked=[], blocked=[], errs=[], downloads=[];
  await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{ const u=r.request().url(); asked.push(u); if(u.startsWith(SB+'/')) return srv.route(r); if(o.route&&o.route(r)) return; if(!lib(r)) r.abort(); });
  await c.addInitScript(()=>{ try{ localStorage.setItem('babyVerSeen','99'); localStorage.setItem('bios_theme','light'); }catch(e){}
    window.__blocked=[]; document.addEventListener('securitypolicyviolation',e=>window.__blocked.push(e.effectiveDirective+' '+(e.blockedURI||'')+' '+(e.sample||''))); });
  if(o.init) await c.addInitScript(o.init);
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('download',d=>downloads.push(d));
  p.on('console',m=>{ if(/Content Security|integrity|Refused|violat/i.test(m.text())) blocked.push(m.text().slice(0,260)); });
  const w={b,c,p,srv,asked,blocked,errs,downloads};
  w.signIn=async()=>{ await p.goto(url); await p.waitForSelector('#wgMail',{timeout:15000}); await p.fill('#wgMail','azad@example.com'); await p.fill('#wgPass','xxxxxxxx1'); await p.click('#wgGo'); await p.waitForSelector('.proj-card',{timeout:20000}); };
  w.idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'),null,{timeout:20000}).catch(()=>{});
  w.openProject=async()=>{ await p.click('.proj-card'); await p.waitForSelector('.tab[data-tab=building]',{timeout:15000}); await w.idle(); };
  w.tab=async k=>{ await p.click(`.tab[data-tab="${k}"]`); await p.waitForTimeout(500); await w.idle(); };
  w.save=async act=>{ const [d]=await Promise.all([p.waitForEvent('download',{timeout:15000}),act()]); const f=await d.path(); return {name:d.suggestedFilename(),buf:require('fs').readFileSync(f)}; };
  w.refused=async()=>[...new Set(blocked.concat(await p.evaluate(()=>window.__blocked)))];
  return w; }
module.exports={open,SB};
