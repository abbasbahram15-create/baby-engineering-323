// B.A.B.Y BOQ web edition, test group (a): the storage adapter (boq/web_store.js) against a fake Supabase client.
// The adapter must give the app the same interface as claude.use("db") / ("assets") / ("user") (see test13.js's mock).
// Run: node tests_mr/web1_adapter.js
const path=require('path');
const W=require(path.join(__dirname,'..','boq','web_store.js'));
let pass=0, fail=0;
function ok(c,msg){ if(c){ pass++; console.log('PASS '+msg); } else { fail++; console.log('FAIL '+msg); } }
function eq(a,b,msg){ ok(JSON.stringify(a)===JSON.stringify(b), msg+(JSON.stringify(a)===JSON.stringify(b)?'':' — expected '+JSON.stringify(b)+', got '+JSON.stringify(a))); }

// ---- a fake of the parts of supabase-js the adapter uses: from(table) query chains, rpc, storage ----
function fakeSb(uid){
  const rows=[]; let seq=0; const calls=[]; let failNext=null;
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const parentOf=p=>p.replace(/\/[^/]*$/,'');
  function q(table){
    const st={table,op:'select',f:[],order:[],range:null,payload:null,single:false};
    const run=async()=>{ calls.push(clone(Object.assign({},st,{payload:st.payload}))); if(failNext){ const e=failNext; failNext=null; return {data:null,error:e,status:e.__st}; }
      const match=r=>st.f.every(([c,v])=>(c==='parent'?parentOf(r.path):r[c])===v);
      if(st.op==='select'){ let L=rows.filter(match).sort((a,b)=>a.created-b.created||(a.path<b.path?-1:1));
        if(st.range) L=L.slice(st.range[0],st.range[1]+1); else L=L.slice(0,1000);       // PostgREST max rows
        const out=L.map(r=>({path:r.path,data:clone(r.data)}));
        if(st.single){ if(out.length>1) return {data:null,error:{message:'multiple rows'}}; return {data:out[0]||null,error:null}; }
        return {data:out,error:null}; }
      if(st.op==='upsert'){ const p=st.payload; if(p.owner!==uid) return {data:null,error:{message:'new row violates row-level security policy',code:'42501'}};
        const r=rows.find(x=>x.path===p.path); if(r) r.data=clone(p.data); else rows.push({owner:uid,path:p.path,data:clone(p.data),created:++seq}); return {data:null,error:null}; }
      if(st.op==='delete'){ for(let i=rows.length-1;i>=0;i--) if(match(rows[i])) rows.splice(i,1); return {data:null,error:null}; }
    };
    const b={ select(){ st.op=st.op==='select'?'select':st.op; return b; }, eq(c,v){ st.f.push([c,v]); return b; }, order(c){ st.order.push(c); return b; },
      range(a,z){ st.range=[a,z]; return b; }, maybeSingle(){ st.single=true; return b; },
      upsert(p,o){ st.op='upsert'; st.payload=p; st.opts=o; return b; }, delete(){ st.op='delete'; return b; },
      then(res,rej){ return run().then(res,rej); } };
    return b;
  }
  const sb={ from:t=>q(t),
    rpc:async(fn,args)=>{ calls.push({rpc:fn,args:clone(args)}); if(failNext){ const e=failNext; failNext=null; return {data:null,error:e,status:e.__st}; }
      if(fn!=='doc_merge') return {data:null,error:{message:'no such function'}};
      const r=rows.find(x=>x.path===args.p_path); if(r) r.data=Object.assign(r.data,clone(args.p_data)); else rows.push({owner:uid,path:args.p_path,data:clone(args.p_data),created:++seq}); return {data:null,error:null}; },
    storage:{ from:bucket=>({
      upload:async(name,blob,o)=>{ calls.push({upload:bucket,name,type:o&&o.contentType}); return {data:{path:name},error:null}; },
      createSignedUrl:async(name,sec)=>{ if(failNext){ const e=failNext; failNext=null; return {data:null,error:e}; } calls.push({sign:name,sec}); return {data:{signedUrl:'https://x.test/'+bucket+'/'+name+'?token=t'},error:null}; } }) } };
  return {sb,rows,calls,failWith:e=>{ failNext=e; }};
}

(async()=>{
  const UID='11111111-2222-3333-4444-555555555555';
  const F=fakeSb(UID); const api=W.sbApi(F.sb,UID); const db=W.makeDb(api);
  // ---- doc: get / set / update / delete ----
  let s=await db.doc('u/'+UID).get();
  eq(s.exists,false,'missing doc: exists false');
  eq(s.data(),{},'missing doc: data() is {} (as the mock the app was tested with)');
  await db.doc('u/'+UID).set({name:'A',n:1,a:[1,{b:2}],skip:undefined,when:new Date(0)});
  s=await db.doc('u/'+UID).get();
  eq(s.exists,true,'set then get: exists');
  eq(s.data(),{name:'A',n:1,a:[1,{b:2}],when:'1970-01-01T00:00:00.000Z'},'set then get: same data (JSON round trip, undefined dropped)');
  const d1=s.data(); d1.name='changed'; eq((await db.doc('u/'+UID).get()).data().name,'A','data() is a copy');
  const inp={x:1}; await db.doc('u/'+UID+'/s/cons').set(inp); inp.x=2; eq((await db.doc('u/'+UID+'/s/cons').get()).data(),{x:1},'set keeps a copy of its input');
  await db.doc('u/'+UID).update({n:2,lang:'ar'});
  eq((await db.doc('u/'+UID).get()).data(),{name:'A',n:2,a:[1,{b:2}],when:'1970-01-01T00:00:00.000Z',lang:'ar'},'update merges top-level fields');
  await db.doc('u/'+UID+'/new').update({k:1});
  eq((await db.doc('u/'+UID+'/new').get()).data(),{k:1},'update on a missing doc creates it (as the mock)');
  await db.doc('u/'+UID+'/new').set({z:9});
  eq((await db.doc('u/'+UID+'/new').get()).data(),{z:9},'set replaces the whole doc');
  await db.doc('u/'+UID+'/new').delete();
  eq((await db.doc('u/'+UID+'/new').get()).exists,false,'delete removes the doc');
  // ---- collection: add / get / doc ----
  const P='u/'+UID+'/p';
  const r1=await db.collection(P).add({name:'Villa'}); const r2=await db.collection(P).add({name:'Tower'});
  ok(typeof r1.id==='string'&&/^[A-Za-z0-9]{20}$/.test(r1.id),'add returns a 20-character id: '+r1.id);
  ok(r1.id!==r2.id,'ids differ');
  eq((await db.doc(P+'/'+r1.id).get()).data(),{name:'Villa'},'added doc is at collection/id');
  await db.doc(P+'/'+r1.id+'/rooms/r1').set({area:12});           // a grandchild is not a child
  let q=await db.collection(P).get();
  eq(q.docs.map(d=>d.id),[r1.id,r2.id],'collection get: direct children only, in the order they were made');
  eq(q.docs.map(d=>d.data().name),['Villa','Tower'],'collection get: data()');
  eq(q.docs.every(d=>d.exists===true),true,'collection docs: exists true');
  eq(q.docs.map(d=>Object.assign({id:d.id},d.data()))[0],{id:r1.id,name:'Villa'},'app pattern q.docs.map(d=>Object.assign({id:d.id},d.data()))');
  eq((await db.collection(P).doc(r2.id).get()).data(),{name:'Tower'},'collection(...).doc(id) = doc(path/id)');
  await db.collection(P).doc(r2.id).update({floors:3});
  eq((await db.doc(P+'/'+r2.id).get()).data(),{name:'Tower',floors:3},'collection(...).doc(id).update');
  eq((await db.collection('u/'+UID+'/none').get()).docs,[],'empty collection: no docs');
  const ch=db.collection(P); ok(ch.orderBy('x')===ch&&ch.limit(5)===ch,'orderBy/limit chain (as the mock)');
  // ---- more than one page (PostgREST returns at most 1000 rows per request) ----
  for(let i=0;i<2345;i++) F.rows.push({owner:UID,path:'u/'+UID+'/big/i'+String(i).padStart(5,'0'),data:{i},created:100000+i});
  q=await db.collection('u/'+UID+'/big').get();
  eq(q.docs.length,2345,'collection with 2345 docs: all read (paged)');
  eq(q.docs[2344].data(),{i:2344},'last page read');
  // ---- calls made to Supabase ----
  const c=F.calls.filter(x=>x.table==='documents');
  ok(c.every(x=>x.op==='upsert'?x.payload.owner===UID:x.f.some(([k,v])=>k==='owner'&&v===UID)),'every documents query is limited to the signed-in owner');
  ok(F.calls.some(x=>x.rpc==='doc_merge'),'update goes through the doc_merge function (one atomic step)');
  ok(c.filter(x=>x.op==='upsert').every(x=>x.opts&&x.opts.onConflict==='owner,path'),'set is an upsert on (owner, path)');
  // ---- errors are thrown as Error with the server's message ----
  F.failWith({message:'new row violates row-level security policy for table "documents"',code:'42501'});
  let err=null; try{ await db.doc('u/x').set({a:1}); }catch(e){ err=e; }
  ok(err instanceof Error&&/row-level security/.test(err.message),'a refused write throws an Error with the reason');
  F.failWith({message:'TypeError: Failed to fetch'}); err=null; try{ await db.doc('u/x').get(); }catch(e){ err=e; }
  ok(err&&/Failed to fetch/.test(err.message),'a network failure throws (the app\'s offline queue recognises "Failed to fetch")');
  F.failWith({message:'boom'}); err=null; try{ await db.collection(P).get(); }catch(e){ err=e; } ok(!!err,'collection get error throws');
  F.failWith({message:'boom'}); err=null; try{ await db.doc(P+'/q').update({a:1}); }catch(e){ err=e; } ok(!!err,'update error throws');
  // ---- and they carry the HTTP status (3.2.2): without it a sign-in that is gone looks like a refusal ----
  const st=async(e,fn)=>{ F.failWith(e); try{ await fn(); return 'no error'; }catch(x){ return [x.status,x.code||'']; } }; const DEN={message:'permission denied for table documents',code:'42501',__st:401};
  eq(await st(DEN,()=>db.doc('u/x').get()),[401,'42501'],'read: status 401'); eq(await st(DEN,()=>db.collection(P).get()),[401,'42501'],'list: status 401');
  eq(await st(DEN,()=>db.doc('u/x').set({a:1})),[401,'42501'],'set: status 401'); eq(await st(DEN,()=>db.doc('u/x').update({a:1})),[401,'42501'],'update: status 401'); eq(await st(DEN,()=>db.doc('u/x').delete()),[401,'42501'],'delete: status 401');
  eq(await st({message:'TypeError: Load failed',code:'',__st:0},()=>db.doc('u/x').set({a:1})),[0,''],'no answer: status 0'); eq(await st({message:'x'},()=>db.doc('u/x').get()),[undefined,''],'no status given: none made up');
  // ---- whose sign-in it is (3.2.2, NC-4): the person goes with every update, and a tab of the one before neither reads nor writes with the next one's sign-in ----
  eq(F.calls.filter(x=>x.rpc==='doc_merge').every(x=>x.args.p_owner===UID),true,'doc_merge names the person');
  let now=UID; const G=fakeSb(UID), gd=W.makeDb(W.sbApi(G.sb,UID,()=>now)), other=async fn=>{ try{ await fn(); return 'no error'; }catch(x){ return [x.status,x.message]; } }, NO=[403,'owner_mismatch'];
  await gd.doc('u/'+UID).set({a:1}); eq((await gd.doc('u/'+UID).get()).data(),{a:1},'his own sign-in: as before'); for(const w of ['',null]){ now=w; eq((await gd.doc('u/'+UID).get()).exists,true,'nobody or not known ('+JSON.stringify(w)+'): the server decides'); }
  now='someone else'; const n0=G.calls.length; for(const [k,fn] of [['get',()=>gd.doc('u/x').get()],['list',()=>gd.collection('u/x/p').get()],['set',()=>gd.doc('u/x').set({})],['update',()=>gd.doc('u/x').update({})],['delete',()=>gd.doc('u/x').delete()]]) eq(await other(fn),NO,'another person: '+k+' is not asked'); eq(G.calls.length,n0,'no request went out');
  let turn=0; const late=W.makeDb(W.sbApi(G.sb,UID,()=>turn++?'someone else':UID)); eq(await other(()=>late.doc('u/'+UID).get()),NO,'the person changed while the answer was under way: it does not count'); turn=0; eq(await other(()=>late.collection('u/'+UID+'/p').get()),NO,'the same for a list');
  // ---- user and assets ----
  const user=W.makeUser(UID);
  eq(await user.id(),UID,'user.id() = account id');
  eq(await user.can('data.write'),true,'user.can(data.write)');
  eq(await user.isOwner(),false,'user.isOwner() false: the Claude admin panel is replaced by the Supabase one');
  eq(await user.canEdit(),true,'user.canEdit()');
  const assets=W.makeAssets(api);
  const fakeBlob={type:'image/jpeg',size:3,arrayBuffer:async()=>new ArrayBuffer(3)};
  const a=await assets.upload(fakeBlob);
  const up=F.calls.find(x=>x.upload);
  ok(up&&up.upload==='uploads'&&up.name.indexOf(UID+'/')===0&&/\.jpg$/.test(up.name),'upload goes to bucket "uploads", own folder: '+(up&&up.name));
  eq(up.type,'image/jpeg','upload keeps the content type');
  eq(a.id,up.name,'upload returns id = stored name');
  ok(/^https:\/\/x\.test\/uploads\//.test(a.url),'upload returns a link to the file');
  ok(F.calls.find(x=>x.sign).sec>=5*365*24*3600,'the link lasts at least five years (the app stores it)');
  eq(await st({message:'jwt expired',statusCode:'401'},()=>W.makeAssets(api).upload({type:'image/png'})),[401,''],'photo storage: its own status field');
  // ---- claude.use shape ----
  const caps=W.makeCaps({api,uid:UID,download:async()=>true});
  eq(await caps.use('db')!==null,true,'use("db")');
  eq(await caps.use('sample'),null,'use("sample") is null: no AI check outside Claude (the button hides itself)');
  ok(typeof (await caps.use('downloads')).save==='function','use("downloads").save');
  ok(typeof (await caps.use('assets')).upload==='function','use("assets").upload');
  eq(await (await caps.use('user')).id(),UID,'use("user").id()');
  console.log(fail?'FAIL web1_adapter '+fail+' failed, '+pass+' passed':'ALL PASS web1_adapter '+pass);
  process.exit(fail?1:0);
})().catch(e=>{ console.log('FAIL web1_adapter: '+e.message); process.exit(1); });
