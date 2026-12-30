// SI-4, found by the last check: "Expand repeats" after a site report on a repeated place. The report was the average of all its copies (the form says so), so it goes on counting for all of them.
// State villa1 with the ground floor built twice: the Hall of Type A stands 4 times (2 apartments x 2 floors). Its tiling is reported 40 %, with 80 m2 of tiles and 4 workers x 2 days; 90,000 wages were paid for it.
const {start,assert,eq}=require('./mr_lib.js');
const T='t/vg682jjb3xjbvir8ssu6/x/meta', SITE='w/hnp8pzypmdb2tt5da4z5/x/', HALL='r:ow8ck8m9b4nzhgvbu', GF='ozf6unhx3y2smq7f8';
const only=(process.env.ONLY||'').split(',').filter(Boolean), want=k=>!only.length||only.includes(k);
const rep=(loc,name,pct,at,o)=>Object.assign({kind:'daily',date:new Date(at).toISOString().slice(0,10),loc,locName:name,progress:pct==null?[]:[{trade:'Floor Tiling',pct,prev:0}],materials:[],labour:[],deliveries:[],note:'',photos:[],status:'ok',by:'hemn.site',uid:'u_eng',role:'engineer',createdAt:at},o);
const ring=async(h,sel)=>{ await h.p.waitForSelector(sel||'.sc-hero .ring b',{timeout:15000}); return h.text(sel||'.sc-hero .ring b'); };
const rows=h=>h.p.evaluate(()=>[...document.querySelectorAll('table.ctree tbody tr')].map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').replace(/ IQD$/,'').trim())));
const n=s=>+String(s).replace(/[^0-9.\-]/g,'');
(async()=>{ const h=await start({}), p=h.p; let step='start'; const now=Date.now();
  try{
  const mut=db=>{ db[T+'/floors/'+GF].repeat=2; Object.assign(db[T],{wages:{_default:25000},wagesCur:{_default:'IQD'},progNote:322}); for(const k in db) if(k.startsWith(SITE+'r/')) db[k].labour=[];
    db[SITE+'r/hall1']=rep(HALL,'Ground floor › Type A › Hall',40,now-7200e3,{materials:[{mat:'Floor tile adhesive (20 kg bag)',unit:'bag',qty:80,rec:80}],labour:[{trade:'Floor Tiling',workers:4,days:2}]});
    db[T+'/labourPay/lp1']={date:new Date(now).toISOString().slice(0,10),loc:HALL,trade:'Floor Tiling',amount:90000,cur:'IQD',createdAt:now-3600e3}; };
  await h.restore('villa1',null,mut); await h.as('u_owner'); await h.openProject(); await h.tab('control');
  step='before'; const r0=await ring(h), k0=await h.text('.sc-kpis'); assert(/Work done \(value\)—/.test(k0),'one report cannot be valued for several places: '+k0);
  const spent=s=>n((s.match(/Spent so farIQD ([\d,.]+)/)||[])[1]); assert(spent(k0)===90000+200000,'4 x 2 x 25,000 + 90,000 were spent: '+k0);
  step='expand'; await p.click('[data-act=expandRepeats]'); await p.waitForSelector('.modal [data-ok]'); const q=await h.text('.modal'); await h.modalOk(); await p.waitForFunction(()=>!document.querySelector('[data-act=expandRepeats]'),null,{timeout:30000}); await p.waitForTimeout(500);
  eq(await ring(h),r0,'the progress does not move when the repeats are expanded'); assert(q.includes('Reports sent so far count for every copy.'),'the question says it: '+q);
  const k1=await h.text('.sc-kpis'); eq(spent(k1),spent(k0),'nor does the money spent'); assert(/Work done \(value\)IQD [\d,]+/.test(k1),'now the work done has a value: '+k1);
  const db=await h.store(), key=k=>Object.keys(db).filter(x=>x.startsWith(T+'/'+k+'/')).map(x=>Object.assign({id:x.split('/').pop()},db[x])); const halls=key('rooms').filter(x=>x.name==='Hall'); const gr=key('floors').filter(x=>/^Ground floor/.test(x.name)).map(x=>x.id), mine=halls.filter(x=>gr.includes(x.floorId)); eq(mine.length,4,'four halls now stand on the two ground floors');
  if(want('rows')){ step='rows'; // every copy shows its share
    const val=key('lineItems').filter(x=>x.roomId==='ow8ck8m9b4nzhgvbu'&&x.category==='Floor Tiling').length; assert(val>0,'the hall has tiling');
    const agg=await p.evaluate(([ids])=>JSON.parse(window.__ev("JSON.stringify(((a,ids)=>ids.map(id=>[progOf('r:'+id,'Floor Tiling',a),nodeStats('r:'+id)].map((x,i)=>i?{p:x.progress,mat:x.used,lab:x.lab,earned:x.earned}:x)))(siteAgg(),"+JSON.stringify(ids)+"))")),[mine.map(x=>x.id)]);
    agg.forEach((x,i)=>{ eq(x[0],40,'hall '+(i+1)+' is at 40 %'); eq(Math.round(x[1].lab),72500,'and carries a quarter of the wages'); }); assert(new Set(agg.map(x=>Math.round(x[1].earned))).size===1,'the same value in each');
    const used=await p.evaluate(()=>JSON.parse(window.__ev("JSON.stringify(Object.entries(siteAgg().used).filter(([k])=>/adhesive/.test(k)).map(([k,v])=>[k.split('|')[0],v]))"))); eq([used.length,used.reduce((a,x)=>a+x[1],0)],[4,80],'the 80 bags are shared, not multiplied');
    const R=await rows(h); const g=R.filter(x=>/^Ground floor/.test(x[0])); eq([g.length,g[0][2],g[0][3]],[2,g[1][2],g[1][3]],'both ground floors read alike: '+JSON.stringify(g)); }
  if(want('late')){ step='late report'; // a phone that was offline sends now what was written before
    await p.evaluate(([k,v])=>window.__ev("db.doc("+JSON.stringify(k)+").set("+v+")"),[SITE+'r/hall2',JSON.stringify(rep(HALL,'Ground floor › Type A › Hall',60,now-1800e3))]);
    const c2=mine.find(x=>x.id!=='ow8ck8m9b4nzhgvbu'&&x.floorId!==GF); await p.evaluate(([k,v])=>window.__ev("db.doc("+JSON.stringify(k)+").set("+v+")"),[SITE+'r/hall3',JSON.stringify(rep('r:'+c2.id,'Ground floor (2) › Type A › Hall',90,Date.now()+1000))]);
    await h.as('u_owner'); await h.openProject(); await h.tab('control'); await ring(h);
    const P=await p.evaluate(([ids])=>JSON.parse(window.__ev("JSON.stringify("+JSON.stringify(ids)+".map(id=>progOf('r:'+id,'Floor Tiling')))")),[mine.map(x=>x.id)]); eq(P,mine.map(x=>x.id===c2.id?90:60),'written before: all copies; written after: its own place'); }
  if(want('phone')){ step='phone'; const office=await ring(h); await p.waitForTimeout(3200); await h.as('u_eng'); await h.openProject(); eq(await ring(h,'.wk-head .ring b'),office,'the phone reads the same figure');
    await h.wkTab('today'); await p.click('[data-act=wkReport]'); await p.waitForSelector('#rfLoc'); const o=await p.evaluate(()=>{ const x=[...document.querySelectorAll('#rfLoc option')].filter(o=>/Ground floor \(2\).*Hall/.test(o.textContent)); return x.map(o=>o.value); }); eq(o.length,2,'two halls on the copied floor'); await p.selectOption('#rfLoc',o[0]); const t=await h.text('.modal'); assert(/now (40|60|90)%/.test(t)&&!/equal ones/.test(t),'the form knows the progress of the copy: '+t.slice(-500)); await h.closeModals(); await h.as('u_owner'); await h.openProject(); }
  if(want('new')){ step='new apartments'; // what a person copies by hand afterwards is not built yet
    const u=key('units').find(x=>x.floorId!==GF&&gr.includes(x.floorId)); assert(u&&u.cp,'a copy knows where it comes from');
    await h.tab('building'); await p.evaluate(id=>{ window.__ev("void dupUnit('"+id+"')"); },u.id); await p.waitForSelector('.modal [data-ok]'); await h.modalOk(); await p.waitForTimeout(1500);
    const d2=await h.store(); const nu=Object.keys(d2).filter(x=>x.startsWith(T+'/units/')&&/\(copy\)/.test(d2[x].name)); eq(nu.length,1,'duplicated'); assert(!d2[nu[0]].cp,'a duplicate starts at 0 %'); const nr=Object.keys(d2).filter(x=>x.startsWith(T+'/rooms/')&&d2[x].unitId===nu[0].split('/').pop()); assert(nr.length&&nr.every(x=>!d2[x].cp),'and so do its rooms'); }
  await h.done('si4_expand');
}catch(e){ console.log('FAIL si4_expand ['+step+']: '+e.message.slice(0,900)); await h.b.close(); process.exit(1); } })();
