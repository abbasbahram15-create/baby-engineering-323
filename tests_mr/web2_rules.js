// B.A.B.Y BOQ web edition, test group (b): the server's rules, against the real Supabase project, through its public API
// with the publishable key only (what the page has). Accounts come from tests_mr/web_testusers.sql (run it first);
// remove them afterwards with web_testusers_drop.sql. Run: node tests_mr/web2_rules.js
const fs=require('fs'), path=require('path');
const supabase=new Function(fs.readFileSync(path.join(__dirname,'..','boq','vendor_web','supabase-js-2.119.2.umd.js'),'utf8')+';return supabase;')();
const URL='https://ypsxbtwmnovpvrgfwmkm.supabase.co', KEY='sb_publishable_g-PrsTY4iIDBq01kyLO6Kg_5psK3jg_';
const PW='Boq-test-pass-2026', mail=t=>'boqt-'+t+'@'+'example.com';
const ID={a:'b0000000-0000-4000-8000-00000000000a',b:'b0000000-0000-4000-8000-00000000000b',n:'b0000000-0000-4000-8000-00000000000e',k:'b0000000-0000-4000-8000-00000000000f',m:'b0000000-0000-4000-8000-000000000001'};
let pass=0, fail=0;
function ok(c,msg){ if(c){ pass++; console.log('PASS '+msg); } else { fail++; console.log('FAIL '+msg); } }
const client=()=>supabase.createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false}});
async function as(t){ const c=client(); const r=await c.auth.signInWithPassword({email:mail(t),password:PW}); if(r.error) throw new Error('sign in '+t+': '+r.error.message); return c; }
const refused=r=>!!r.error;
const png=()=>new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')],{type:'image/png'});

(async()=>{
  const A=await as('a'), B=await as('b'), N=await as('n'), K=await as('k'), M=await as('m'), anon=client();
  const pa='u/'+ID.a, pb='u/'+ID.b;
  // ---- own rows work ----
  let r=await A.from('documents').upsert({owner:ID.a,path:pa,data:{name:'A'}},{onConflict:'owner,path'});
  ok(!r.error,'A writes its own document '+(r.error?r.error.message:''));
  r=await A.rpc('doc_merge',{p_path:pa,p_data:{lang:'en'}}); ok(!r.error,'A merges into its own document');
  r=await A.from('documents').select('data').eq('path',pa).maybeSingle(); ok(r.data&&r.data.data.name==='A'&&r.data.data.lang==='en','A reads its own document back');
  r=await A.from('documents').upsert({owner:ID.a,path:pa+'/p/p1',data:{kind:'project',name:'Villa'}},{onConflict:'owner,path'}); ok(!r.error,'A makes a project');
  r=await B.from('documents').upsert({owner:ID.b,path:pb,data:{name:'B secret'}},{onConflict:'owner,path'}); ok(!r.error,'B writes its own document');
  // ---- A cannot read or write B's rows ----
  r=await A.from('documents').select('owner,path').eq('owner',ID.b); ok(!r.error&&r.data.length===0,'A sees none of B\'s rows when asking for them');
  r=await A.from('documents').select('owner,path'); ok(!r.error&&r.data.length>0&&r.data.every(x=>x.owner===ID.a),'A\'s full read returns only A\'s rows ('+(r.data&&r.data.length)+')');
  r=await A.from('documents').insert({owner:ID.b,path:pb+'/p/evil',data:{x:1}}); ok(refused(r),'A cannot insert a row owned by B');
  r=await A.from('documents').upsert({owner:ID.b,path:pb,data:{name:'overwritten'}},{onConflict:'owner,path'}); ok(refused(r),'A cannot upsert over B\'s row');
  r=await A.from('documents').update({data:{name:'hacked'}}).eq('owner',ID.b).select(); ok(!r.error&&r.data.length===0,'A\'s update of B\'s rows changes nothing');
  r=await A.from('documents').update({owner:ID.b}).eq('owner',ID.a).eq('path',pa).select(); ok(refused(r)||r.data.length===0,'A cannot hand its row over to B');
  r=await A.from('documents').delete().eq('owner',ID.b).select(); ok(!r.error&&r.data.length===0,'A\'s delete of B\'s rows removes nothing');
  r=await B.from('documents').select('data').eq('path',pb).maybeSingle(); ok(r.data&&r.data.data.name==='B secret','B\'s row is unchanged after A\'s attempts');
  // ---- migration 4: an address that names a person belongs to that person; doc_merge refuses when somebody else is signed in ----
  r=await A.from('documents').insert({owner:ID.a,path:pb+'/p/evil',data:{x:1}}); ok(refused(r)&&/documents_path_owner/.test(r.error.message),'A cannot put a row of its own at B\'s address');
  r=await A.from('documents').insert({owner:ID.a,path:pa+'1/p/evil',data:{x:1}}); ok(refused(r)&&/documents_path_owner/.test(r.error.message),'nor at an address that only begins like its own');
  r=await A.from('documents').update({path:pb+'/p/evil'}).eq('owner',ID.a).eq('path',pa+'/p/p1').select(); ok(refused(r),'A cannot move its project to B\'s address');
  r=await A.rpc('doc_merge',{p_path:pb,p_data:{name:'evil'}}); ok(refused(r)&&/documents_path_owner/.test(r.error.message),'A cannot merge at B\'s address');
  r=await A.rpc('doc_merge',{p_path:pa+'/p/p1',p_data:{floors:2},p_owner:ID.a}); ok(!r.error,'A merges with its own name on it (page of 3.2.2) '+(r.error?r.error.message:''));
  r=await B.rpc('doc_merge',{p_path:pa+'/p/p1',p_data:{floors:9},p_owner:ID.a}); ok(refused(r)&&/owner_mismatch/.test(r.error.message)&&r.error.code==='42501','work of A sent while B is signed in is refused as such: '+(r.error?r.error.code+' '+r.error.message:'accepted'));
  r=await B.rpc('doc_merge',{p_path:'sh/boqtest00001/x/meta',p_data:{z:1},p_owner:ID.a}); ok(refused(r)&&/owner_mismatch/.test(r.error.message),'also at an address that names nobody');
  r=await A.from('documents').select('data').eq('path',pa+'/p/p1').maybeSingle(); ok(r.data&&r.data.data.floors===2&&r.data.data.name==='Villa','A\'s project holds only what A sent');
  // ---- not approved: nothing ----
  r=await N.from('documents').select('*'); ok(!r.error&&r.data.length===0,'not approved: reads nothing');
  r=await N.from('documents').insert({owner:ID.n,path:'u/'+ID.n,data:{}}); ok(refused(r),'not approved: cannot write');
  r=await N.rpc('doc_merge',{p_path:'u/'+ID.n,p_data:{}}); ok(refused(r),'not approved: cannot merge');
  r=await N.from('profiles').select('approved,blocked,is_admin').maybeSingle(); ok(r.data&&r.data.approved===false,'not approved: can read its own profile (for the waiting screen)');
  // ---- blocked: nothing, not even its old rows ----
  r=await K.from('documents').select('*'); ok(!r.error&&r.data.length===0,'blocked: reads nothing (its old row is hidden)');
  r=await K.from('documents').insert({owner:ID.k,path:'u/'+ID.k+'/x',data:{}}); ok(refused(r),'blocked: cannot write');
  r=await K.from('documents').update({data:{}}).eq('owner',ID.k).select(); ok(!r.error&&r.data.length===0,'blocked: cannot change its old row');
  r=await K.from('documents').delete().eq('owner',ID.k).select(); ok(!r.error&&r.data.length===0,'blocked: cannot delete its old row');
  r=await K.rpc('doc_merge',{p_path:'u/'+ID.k,p_data:{}}); ok(refused(r),'blocked: cannot merge');
  // ---- nobody but the admin changes approved / blocked / is_admin / app_config ----
  for(const [who,c,id] of [['A',A,ID.a],['N',N,ID.n],['K',K,ID.k]]){
    for(const col of ['approved','blocked','is_admin']){
      const v=col==='blocked'?false:true; r=await c.from('profiles').update({[col]:v}).eq('id',id).select();
      ok(refused(r)||(r.data||[]).length===0,who+' cannot set its own '+col); }
  }
  r=await N.from('profiles').select('approved,is_admin').maybeSingle(); ok(r.data.approved===false&&r.data.is_admin===false,'N is still not approved and not admin');
  r=await K.from('profiles').select('blocked').maybeSingle(); ok(r.data.blocked===true,'K is still blocked');
  r=await A.from('profiles').update({name:'Test A renamed'}).eq('id',ID.a).select(); ok(!r.error&&r.data.length===1,'A may change its own name');
  r=await A.from('profiles').update({name:'x'}).eq('id',ID.b).select(); ok(!r.error&&r.data.length===0,'A cannot change B\'s name');
  r=await A.from('profiles').select('id'); ok(!r.error&&r.data.length===1&&r.data[0].id===ID.a,'A sees only its own profile');
  r=await A.from('profiles').insert({id:ID.a,name:'dup',approved:true}); ok(refused(r),'A cannot insert a profile');
  r=await A.from('profiles').delete().eq('id',ID.a).select(); ok(refused(r)||r.data.length===0,'A cannot delete its profile');
  r=await A.from('app_config').update({maintenance:true,open_signup:true}).eq('id',1).select(); ok(refused(r)||r.data.length===0,'A cannot change app_config');
  r=await A.from('app_config').insert({id:2}); ok(refused(r),'A cannot add app_config rows');
  r=await A.rpc('admin_list_accounts'); ok(refused(r),'A cannot list accounts');
  r=await A.rpc('admin_set_account',{target:ID.n,p_approved:true}); ok(refused(r),'A cannot approve N');
  r=await N.rpc('admin_set_account',{target:ID.n,p_approved:true}); ok(refused(r),'N cannot approve itself');
  r=await K.rpc('admin_set_account',{target:ID.k,p_blocked:false}); ok(refused(r),'K cannot unblock itself');
  r=await A.rpc('admin_set_config',{p_open_signup:true}); ok(refused(r),'A cannot open sign-up');
  r=await anon.from('app_config').select('*').eq('id',1).maybeSingle(); ok(r.data&&r.data.open_signup===false&&r.data.maintenance===false,'app_config readable without signing in, unchanged');
  // ---- without signing in ----
  r=await anon.from('documents').select('*'); ok(refused(r)||r.data.length===0,'signed out: no documents');
  r=await anon.from('profiles').select('*'); ok(refused(r)||r.data.length===0,'signed out: no profiles');
  r=await anon.rpc('admin_list_accounts'); ok(refused(r),'signed out: cannot list accounts');
  r=await anon.rpc('doc_merge',{p_path:'u/x',p_data:{}}); ok(refused(r),'signed out: cannot write');
  // ---- files: own folder only ----
  const fa=ID.a+'/t-'+Date.now()+'.png', fb=ID.b+'/t-'+Date.now()+'.png';
  r=await A.storage.from('uploads').upload(fa,png(),{contentType:'image/png'}); ok(!r.error,'A uploads into its own folder '+(r.error?r.error.message:''));
  r=await B.storage.from('uploads').upload(fb,png(),{contentType:'image/png'}); ok(!r.error,'B uploads into its own folder');
  r=await A.storage.from('uploads').upload(ID.b+'/evil.png',png(),{contentType:'image/png'}); ok(refused(r),'A cannot upload into B\'s folder');
  r=await A.storage.from('uploads').createSignedUrl(fb,60); ok(refused(r),'A cannot make a link to B\'s file');
  r=await A.storage.from('uploads').download(fb); ok(refused(r),'A cannot download B\'s file');
  r=await A.storage.from('uploads').list(ID.b); ok(!r.error&&r.data.length===0,'A sees no files in B\'s folder');
  r=await A.storage.from('uploads').remove([fb]); r=await B.storage.from('uploads').list(ID.b); ok(r.data&&r.data.length===1,'A cannot remove B\'s file');
  r=await A.storage.from('uploads').createSignedUrl(fa,3600); ok(!r.error,'A makes a link to its own file');
  if(!r.error){ const res=await fetch(r.data.signedUrl); ok(res.ok&&(await res.arrayBuffer()).byteLength>0,'the link opens the file'); }
  r=await N.storage.from('uploads').upload(ID.n+'/x.png',png(),{contentType:'image/png'}); ok(refused(r),'not approved: cannot upload');
  r=await K.storage.from('uploads').upload(ID.k+'/x.png',png(),{contentType:'image/png'}); ok(refused(r),'blocked: cannot upload');
  r=await A.storage.from('uploads').upload(ID.a+'/x.html',new Blob(['<b>x</b>'],{type:'text/html'}),{contentType:'text/html'}); ok(refused(r),'only pictures may be uploaded');
  r=await anon.storage.from('uploads').upload(ID.a+'/anon.png',png(),{contentType:'image/png'}); ok(refused(r),'signed out: cannot upload');
  // ---- the admin ----
  r=await M.rpc('admin_list_accounts'); ok(!r.error&&r.data.length>=5,'admin lists accounts ('+(r.data&&r.data.length)+')');
  const ra=(r.data||[]).find(x=>x.id===ID.a); ok(ra&&ra.email===mail('a')&&Number(ra.projects)===1&&ra.approved===true,'admin sees A: e-mail, approved, 1 project');
  r=await M.rpc('admin_set_account',{target:ID.n,p_approved:true}); ok(!r.error,'admin approves N');
  r=await N.from('documents').insert({owner:ID.n,path:'u/'+ID.n,data:{name:'N'}}); ok(!r.error,'N writes once approved');
  r=await M.rpc('admin_set_account',{target:ID.a,p_blocked:true}); ok(!r.error,'admin blocks A');
  r=await A.from('documents').select('*'); ok(!r.error&&r.data.length===0,'A reads nothing once blocked (same session)');
  r=await M.rpc('admin_set_account',{target:ID.a,p_blocked:false}); r=await A.from('documents').select('*'); ok(!r.error&&r.data.length===2,'A unblocked: its rows are back');
  r=await M.rpc('admin_set_account',{target:ID.m,p_blocked:true}); ok(refused(r),'admin cannot block itself');
  r=await M.from('profiles').update({is_admin:true}).eq('id',ID.a).select(); ok(refused(r)||r.data.length===0,'admin cannot make another admin from the page');
  r=await M.rpc('admin_set_config',{p_open_signup:true}); r=await anon.from('app_config').select('open_signup').maybeSingle(); ok(r.data.open_signup===true,'admin opens sign-up');
  r=await M.rpc('admin_set_config',{p_open_signup:false}); r=await anon.from('app_config').select('open_signup').maybeSingle(); ok(r.data.open_signup===false,'admin closes sign-up again');
  r=await M.from('documents').select('owner'); ok(!r.error&&r.data.every(x=>x.owner===ID.m),'admin\'s own reads also return only its own rows');
  // ---- clean up the files (the accounts go with web_testusers_drop.sql) ----
  await A.storage.from('uploads').remove([fa]); await B.storage.from('uploads').remove([fb]);
  await N.from('documents').delete().eq('owner',ID.n); await M.rpc('admin_set_account',{target:ID.n,p_approved:false});   // N back to "not approved", so the test can run again
  console.log(fail?'FAIL web2_rules '+fail+' failed, '+pass+' passed':'ALL PASS web2_rules '+pass);
  process.exit(fail?1:0);
})().catch(e=>{ console.log('FAIL web2_rules: '+e.message); process.exit(1); });
