// Stand-in for the online version's server (Supabase), for tests of the app with accounts (build boq-web). It lives in the
// memory of the test: every request to the project's address is answered here, nothing ever reaches the real project.
//   build:  python3 build.py boq-web; python3 mkpage.py boq/baby-boq-web.html page_web.html open
//   run:    WEB_URL=http://127.0.0.1:8765/wt/NAME/page_web.html node tests_mr/<test>.js
//   const {M,start,login,seed,uuid,ses}=require('./web_mock.js');
//   const h=await start({viewport}); seed('a'); const p=await h.page(); await login(p,'a'); await h.b.close();
//   people: a and b (approved), m (admin). M.docs = the rows, key "<person id>|<path>"; M.users[k].approved / .blocked; M.cfg = app_config
//   M.down=true          no signal (every request is cut)         M.authDown=true   only the sign-in service cannot be reached
//   M.revoked=true       a sign-in cannot be renewed any more     M.ttl=60          sign-ins last this many seconds
//   M.fail={on:'/doc_merge',status:503,body:{code,message}}       requests whose address holds "on" get this answer (write:true = not the reading ones) (null = off)
//   M.lat=300            every answer takes ms longer             M.slow={on,q,ms}  only for addresses that hold "on" (and "q")
//   M.rule=false         the server without migration 4 (an address may belong to somebody else)
//   M.log                the requests so far: "POST /rest/v1/…"
const {chromium}=require('playwright'); const path=require('path');
const S=process.env.MR_SP||path.resolve(__dirname,'..');   // the work folder this copy of the tests belongs to
const URL_=process.env.WEB_URL||'http://127.0.0.1:8765/page_web.html';
const uuid=c=>c.repeat(8)+'-0000-4000-8000-000000000000';
const M={docs:new Map(),users:{a:{id:uuid('a'),approved:true,blocked:false,is_admin:false,name:'Azad'},b:{id:uuid('b'),approved:true,blocked:false,is_admin:false,name:'Berivan'},m:{id:uuid('c'),approved:true,blocked:false,is_admin:true,name:'Admin'}},
 cfg:{id:1,min_version:'0',maintenance:false,message:'',open_signup:false},down:false,authDown:false,fail:null,rule:true,log:[],lat:0,seq:0};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const ses=(u,ttl=3600)=>{ const now=Math.floor(Date.now()/1000); return {access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:u.id,exp:now+ttl,role:'authenticated',n:++M.seq})+'.x'+M.seq,token_type:'bearer',expires_in:ttl,expires_at:now+ttl,refresh_token:'r-'+u.id+'-'+M.seq,user:{id:u.id,aud:'authenticated',role:'authenticated',email:u.name.toLowerCase()+'@example.com',app_metadata:{},user_metadata:{name:u.name},created_at:new Date().toISOString()}}; };
const who=r=>{ const t=(r.headers()['authorization']||'').slice(7).split('.'); if(t.length!==3) return null; const p=JSON.parse(Buffer.from(t[1],'base64url')); if(p.exp*1000<Date.now()) return 'exp'; return Object.values(M.users).find(u=>u.id===p.sub)||null; };
async function route(rt){ const r=rt.request(), u=new URL(r.url()), P=u.pathname, me=who(r), H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
  const J=(s,b)=>rt.fulfill({status:s,headers:H,contentType:'application/json',body:b===undefined?'':JSON.stringify(b)});
  if(r.method()==='OPTIONS') return rt.fulfill({status:200,headers:H});
  M.log.push(r.method()+' '+P+u.search.slice(0,120)); if(M.lat) await new Promise(z=>setTimeout(z,M.lat));
  if(M.slow&&P.includes(M.slow.on)&&(!M.slow.q||u.search.includes(M.slow.q))) await new Promise(z=>setTimeout(z,M.slow.ms)); if(M.down) return rt.abort('internetdisconnected');
  if(P.startsWith('/auth/')){ if(M.authDown) return rt.abort('connectionreset'); const b=JSON.parse(r.postData()||'{}');
    if(P.endsWith('/token')){ if(u.searchParams.get('grant_type')==='password') return b.password!=='xxxxxxxx1'?J(400,{code:'invalid_credentials',message:'Invalid login credentials'}):J(200,ses(M.users[b.email[0]],M.ttl||3600)); const x=Object.values(M.users).find(z=>b.refresh_token.includes(z.id)); return M.revoked?J(400,{code:'refresh_token_not_found',message:'Invalid Refresh Token: Refresh Token Not Found'}):J(200,ses(x)); }
    if(P.endsWith('/user')) return J(200,ses(me).user); return J(204); }
  if(me==='exp') return J(401,{code:'PGRST303',message:'JWT expired',details:null,hint:null});
  if(P.endsWith('/app_config')) return J(200,[M.cfg]);
  const DEN={code:'42501',message:'permission denied for table documents',details:null,hint:null}, RLS={code:'42501',message:'new row violates row-level security policy for table "documents"',details:null,hint:null};
  if(M.fail&&P.includes(M.fail.on)&&(!M.fail.write||r.method()!=='GET')) return J(M.fail.status,M.fail.body);
  if(!me) return J(401,DEN); const act=me.approved&&!me.blocked;
  if(P.endsWith('/profiles')) return J(200,[{id:me.id,name:me.name,approved:me.approved,blocked:me.blocked,is_admin:me.is_admin}]);
  const foreign=p=>M.rule&&/^u(\/|$)/.test(p)&&p!=='u/'+me.id&&!p.startsWith('u/'+me.id+'/'), CHK={code:'23514',message:'new row for relation "documents" violates check constraint "documents_path_owner"',details:null,hint:null};
  if(P.endsWith('/rpc/doc_merge')){ const b=JSON.parse(r.postData()); if(M.rule&&b.p_owner&&b.p_owner!==me.id) return J(403,{code:'42501',message:'owner_mismatch',details:null,hint:null}); if(!act) return J(403,RLS); if(foreign(b.p_path)) return J(400,CHK); const k=me.id+'|'+b.p_path, o=M.docs.get(k); M.docs.set(k,{owner:me.id,path:b.p_path,data:Object.assign({},o&&o.data,b.p_data),n:o?o.n:++M.seq}); return J(204); }
  if(P.includes('/rpc/admin_list')) return J(200,Object.values(M.users).map(x=>({id:x.id,email:'x@example.com',name:x.name,approved:x.approved,blocked:x.blocked,is_admin:x.is_admin,created_at:null,last_sign_in_at:null,projects:0})));
  if(P.includes('/rpc/admin_set_config')){ const b=JSON.parse(r.postData()); M.cfg.maintenance=b.p_maintenance; M.cfg.open_signup=b.p_open_signup; M.cfg.message=b.p_message; return J(204); }
  if(P.endsWith('/documents')){ const eq=k=>{ const v=u.searchParams.get(k); return v==null?null:v.replace(/^eq\./,''); };
    if(r.method()==='GET'){ let L=[...M.docs.values()].filter(d=>act&&d.owner===me.id&&(!eq('owner')||eq('owner')===d.owner)&&(!eq('path')||eq('path')===d.path)&&(!eq('parent')||eq('parent')===d.path.replace(/\/[^/]*$/,''))).sort((a,b)=>a.n-b.n); const o=+(u.searchParams.get('offset')||0), l=+(u.searchParams.get('limit')||1000); return J(200,L.slice(o,o+l).map(d=>({path:d.path,data:d.data}))); }
    if(r.method()==='DELETE'){ for(const [k,d] of M.docs) if(act&&d.owner===me.id&&d.path===eq('path')&&eq('owner')===d.owner) M.docs.delete(k); return J(204); }
    const b=JSON.parse(r.postData()); if(!act||b.owner!==me.id) return J(403,RLS); if(foreign(b.path)) return J(400,CHK); const k=b.owner+'|'+b.path, o=M.docs.get(k); M.docs.set(k,{owner:b.owner,path:b.path,data:b.data,n:o?o.n:++M.seq}); return J(201); }
  return J(404,{message:'?'}); }
async function start(o={}){ const b=await chromium.launch(); const c=await b.newContext(Object.assign({viewport:{width:1300,height:900},reducedMotion:'reduce'},o)); await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await c.route(/^https:\/\/[a-z0-9]+\.supabase\.co\//,route); /* anything else outside this computer is cut */
  await c.route(/xlsx\.full\.min\.js|three\.min\.js/,r=>r.fulfill({path:path.join(S,/xlsx/.test(r.request().url())?'xlsx.full.min.js':'vendor/package/build/three.min.js'),contentType:'text/javascript'}));
  await c.addInitScript(()=>{ try{ localStorage.setItem('babyVerSeen','99'); localStorage.setItem('bios_theme','light'); }catch(e){} });
  return {b,c,page:async()=>{ const p=await c.newPage(); p.on('pageerror',e=>console.log('  pageerror',e.message)); return p; }}; }
const mode=p=>p.evaluate(()=>({mode:WEB_GATE.open?WEB_GATE.mode:'app',text:document.getElementById('main').innerText.replace(/\s+/g,' ').slice(0,260)}));
async function login(p,k){ await p.goto(URL_); await p.waitForSelector('#wgMail'); await p.fill('#wgMail',k+'@example.com'); await p.fill('#wgPass','xxxxxxxx1'); await p.click('#wgGo'); await p.waitForTimeout(1500); if(await p.locator('#suForm').count()){ await p.fill('#suUser','user'+k); await p.fill('#suAge','35'); await p.check('#suTerms'); await p.click('#suForm button[type=submit]'); await p.waitForTimeout(1200); } }
const toast=p=>p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' | '));
function seed(u,n=2,rooms=2){ const id=M.users[u].id, B='u/'+id+'/p/P1', put=(p,d)=>M.docs.set(id+'|'+p,{owner:id,path:p,data:d,n:++M.seq}); const t=Date.now();
  put('u/'+id,{name:M.users[u].name,username:'user'+u,age:35,termsAcceptedAt:t,termsVersion:99,lastSeenAt:t,createdAt:t});
  put(B,{kind:'project',name:'Villa Erbil',currency:'USD',createdAt:t,updatedAt:t}); put(B+'/floors/F1',{name:'Ground Floor',repeat:1,sortOrder:0,createdAt:t});
  for(let i=0;i<rooms;i++) put(B+'/rooms/R'+i,{name:'Room '+i,type:'bedroom',floorId:'F1',unitId:null,length:5,width:4,floorAreaM2:20,perimeterM:18,heightM:3,sortOrder:i,createdAt:t+i});
  for(let i=0;i<n;i++) put(B+'/lineItems/L'+i,{item:'Item '+i,trade:'Flooring',unit:'m²',quantity:10,unitCost:5,labourRate:2,wastagePct:5,roomId:'R'+(i%rooms),createdAt:t+i,note:'x'.repeat(80)}); }
module.exports={M,start,mode,login,toast,seed,uuid,ses,S,URL_};
