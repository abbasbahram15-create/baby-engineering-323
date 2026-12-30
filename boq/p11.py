a=open('app.js').read()
def ra(o,n,c=1):
    global a
    assert a.count(o)==c,(o[:80],a.count(o)); a=a.replace(o,n)
# render: site mode view + topbar
ra('''  if(view==="admin"){''','''  if(view==="sitemode"){
    crumb.textContent=P.name;
    tb.innerHTML="";
    main.innerHTML=renderSiteMode();
  } else if(view==="admin"){''')
ra('''    tb.innerHTML=(sharedMode||adminViewing?"":"<button class='btn ghost' data-act='share'>"''','''    tb.innerHTML="<button class='btn ghost' data-act='siteMode' title='Big-button mode for phones on site'>Site mode</button> "+(sharedMode||adminViewing?"":"<button class='btn ghost' data-act='share'>"''')
ra('''    tb.innerHTML=adminBtn+(baseCanWrite?"<button class='btn' data-act='newProject'>New project</button>":"");''','''    tb.innerHTML=adminBtn+(baseCanWrite?"<button class='btn ghost' data-act='templates'>My templates</button> <button class='btn' data-act='newProject'>New project</button>":"");''')
# tabs
ra('''tabBtn("versions","Versions & what-if")+tabBtn("site","Progress & payments")+''','''tabBtn("versions","Versions & what-if")+tabBtn("schedule","Schedule & status")+tabBtn("site","Progress & payments")+tabBtn("diary","Site diary")+''')
ra('''  else if(tab==="site") s+=renderSite();''','''  else if(tab==="site") s+=renderSite();
  else if(tab==="schedule") s+=renderSchedule();
  else if(tab==="diary") s+=renderDiary();''')
# BOQ toolbar: AI check + import, and card
ra('''    "<div class='grow'></div>"+(canWrite?"<button class='btn ghost' data-act='adjustRates'>Update prices %</button>":"")''','''    "<div class='grow'></div>"+(canWrite&&sampleCap?"<button class='btn ai-btn' data-act='aiCheck'>✦ Check with AI</button>":"")+(canWrite?"<label class='btn ghost'>Import Excel BOQ<input type='file' accept='.xlsx,.xls,.csv' hidden data-chg='xlsImport'></label><button class='btn ghost' data-act='adjustRates'>Update prices %</button>":"")''')
ra('''  if(!rows.length) return s+"<div class='empty-card'><h3>Nothing priced yet</h3>''','''  s+=aiCheckCard();
  if(!rows.length) return s+"<div class='empty-card'><h3>Nothing priced yet</h3>''')
# panels
ra('''  return s+generalItemsCard("project");''','''  if(canWrite) s+="<div class='btn-row tpl-row'><button class='btn small ghost' data-act='saveTplProj'>Save project as template</button></div>";
  return s+generalItemsCard("project")+activityCard();''')
ra('''<button class='btn small' data-act='addUnit' data-floor='"+h(f.id)+"'>+ Apartment</button></div>";''','''<div class='btn-row'><button class='btn small ghost' data-act='addUnitTpl' data-floor='"+h(f.id)+"'>+ From template</button><button class='btn small' data-act='addUnit' data-floor='"+h(f.id)+"'>+ Apartment</button></div></div>";''')
ra('''<button class='btn small ghost' data-act='dupUnit' data-id='"+h(u.id)+"'>Duplicate apartment</button>''','''<button class='btn small ghost' data-act='saveTplUnit' data-id='"+h(u.id)+"'>Save as template</button><button class='btn small ghost' data-act='dupUnit' data-id='"+h(u.id)+"'>Duplicate apartment</button>''')
open('app.js','w').write(a)

f=open('features.js').read()
o='''const patch={status:"issued",issuedAt:Date.now(),netToDate:r2(k.netToDate),toDate:r2(k.toDate),due:r2(k.due)};'''
assert o in f
f=f.replace(o,'''const patch={status:"issued",issuedAt:Date.now(),netToDate:r2(k.netToDate),toDate:r2(k.toDate),due:r2(k.due),payable:r2(k.payable!=null?k.payable:k.due)};''')
f=f.replace('''"IPC "+c.no+": "+h(money(k.due))''','''"IPC "+c.no+": "+h(money(k.payable!=null?k.payable:k.due))''')
open('features.js','w').write(f)

s=open('actions.js').read()
def rs(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:80],s.count(o)); s=s.replace(o,n)
rs('''const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","actuals"];''','''const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","actuals","variations","diary","deliveries","log"];''')
rs('''    {name:"fx",label:"Exchange rate: 1 USD = … IQD",type:"number",value:"1310",hint:"Used to convert rates between IQD and USD. You can change it later."}
  ]});''','''    {name:"fx",label:"Exchange rate: 1 USD = … IQD",type:"number",value:"1310",hint:"Used to convert rates between IQD and USD. You can change it later."}
  ].concat(templates.filter(t=>t.kind==="project").length?[{name:"tpl",label:"Start from",type:"select",value:"",options:[{value:"",label:"Empty project"}].concat(templates.filter(t=>t.kind==="project").map(t=>({value:t.id,label:T("Template")+": "+t.name})))}]:[])});''')
rs('''  for(let i=0;i<nF;i++){
    const fr=await pcol("floors").add(''','''  const tplSel = f.tpl ? templates.find(t=>t.id===f.tpl) : null;
  if(tplSel){ P=Object.assign({},P,{name:f.name.trim()}); await applyProjectTemplate(tplSel); }
  else for(let i=0;i<nF;i++){
    const fr=await pcol("floors").add(''')
rs('''  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; versions=[];''','''  aiCheck=null; variations=[]; diary=[]; deliveries=[]; actLog=[]; smRoom=null;
  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; versions=[];''')
rs('''  tender:()=>exportTender(), rfq:()=>rfqDialog(),''','''  tender:()=>exportTender(), rfq:()=>rfqDialog(),
  aiCheck:()=>runAiCheck(), aiCheckClose:()=>{ aiCheck=null; render(); },
  newVO:()=>editVariation(null), editVO:d=>editVariation(d.id),
  newDiary:()=>diaryModal(null), editDiary:d=>diaryModal(diary.find(x=>x.id===d.id)),
  delDiary:async d=>{ if(!await confirmBox("Delete report?","","Delete")) return; await pdoc("diary",d.id).delete(); diary=diary.filter(x=>x.id!==d.id); render(); },
  photo:d=>viewPhoto(d.url), addDelivery, delDelivery:async d=>{ await pdoc("deliveries",d.id).delete(); deliveries=deliveries.filter(x=>x.id!==d.id); render(); },
  admSuspend:d=>admSuspend(d.id), matStats:()=>matStatsRun(),
  siteMode:()=>{ view="sitemode"; if(!P.__sloaded){ P.__sloaded=true; Promise.all([loadSite(),loadVariations()]).then(()=>render()); } render(); window.scrollTo(0,0); },
  siteModeOff:()=>{ view="project"; render(); }, smRoom:d=>{ smRoom=d.id; render(); }, smOp:d=>smOp(d.k,parseInt(d.d,10)),
  saveTplUnit:d=>saveTemplate("unit",d.id), saveTplProj:()=>saveTemplate("project"), addUnitTpl:d=>addUnitFromTemplate(d.floor), templates:()=>manageTemplates(),
  nums:()=>{ setNums(!NUMS); },''')
rs('''const RO_ACTS=new Set(["home",''','''const RO_ACTS=new Set(["photo","siteMode","siteModeOff","smRoom","matStats","admSuspend","nums","home",''')
rs('''  rfqPick:el=>{''','''  xlsImport:el=>onXlsImport(el),
  projStart:async el=>{ P.startDate=el.value; await touch({startDate:el.value}); render(); },
  sched:el=>{ const k=el.dataset.k; setSched(el.dataset.t,k,k==="start"?el.value:num(el.value)); },
  smPct:el=>setSched(el.dataset.t,"pct",num(el.value)),
  smPhoto:el=>{ const files=[...el.files]; el.value=""; const today=new Date().toISOString().slice(0,10); const e=diary.find(d=>d.date===today); (diary.length||P.__dloaded?Promise.resolve():loadDiary().then(()=>{P.__dloaded=true;})).then(()=>diaryModal(diary.find(d=>d.date===today)||null,files)); },
  admNote:async el=>{ const id=el.dataset.id; const d=Object.assign({},admMap[id]||{},{note:el.value,updatedAt:Date.now()}); await db.doc("adm/"+id).set(d); admMap[id]=d; toast("Saved"); },
  rfqPick:el=>{''')
# suspension + templates at boot
rs('''async function continueBoot(){
''','''async function continueBoot(){
  if(!isOwnerUser && await checkSuspended()){ document.getElementById("tbActions").innerHTML=""; document.getElementById("main").innerHTML="<div class='empty-card'><h3>Your account is suspended</h3><p>Contact the owner of BIOS BOQ to have it reactivated.</p></div>"; return; }
  loadTemplates();
''')
open('actions.js','w').write(s)

# i18n numerals
i=open('i18n.js').read()
def ri(o,n):
    global i
    assert i.count(o)==1,(o[:60]); i=i.replace(o,n)
ri('''let LANG = "en";''','''let LANG = "en"; let NUMS=false;
try{ NUMS=localStorage.getItem("bios_nums")==="1"; }catch(e){}
const AR_DIG="٠١٢٣٤٥٦٧٨٩";
function toArDigits(s){ return s.replace(/(\\d)[.](?=\\d)/g,"$1٫").replace(/(\\d),(?=\\d)/g,"$1٬").replace(/\\d/g,d=>AR_DIG[d]); }''')
ri('''function trTo(s, lg){
  if(lg==="en" || s==null) return s;
  s=String(s); const c=trCache[lg].get(s); if(c!=null) return c;
  const mm=s.match(/^(\\s*)([\\s\\S]*?)(\\s*)$/); const out=mm[1]+trCore(mm[2],lg)+mm[3];
  if(trCache[lg].size<20000) trCache[lg].set(s,out); return out;
}''','''function trTo(s, lg, raw){
  if(lg==="en" || s==null) return s;
  s=String(s); let out=trCache[lg].get(s);
  if(out==null){ const mm=s.match(/^(\\s*)([\\s\\S]*?)(\\s*)$/); out=mm[1]+trCore(mm[2],lg)+mm[3]; if(trCache[lg].size<20000) trCache[lg].set(s,out); }
  return (NUMS && !raw && lg===LANG) ? toArDigits(out) : out;
}''')
ri('''function setLang(lg){''','''function setNums(on){ NUMS=!!on; try{ localStorage.setItem("bios_nums",NUMS?"1":"0"); }catch(e){} retranslateAll(); const b=document.getElementById("numBtn"); if(b) b.classList.toggle("on",NUMS); }
function setLang(lg){''')
ri('''  document.body.classList.toggle("rtl", rtl);''','''  document.body.classList.toggle("rtl", rtl);
  const nb=document.getElementById("numBtn"); if(nb){ nb.hidden=!rtl; nb.classList.toggle("on",NUMS); }''')
open('i18n.js','w').write(i)

# excel exports keep western digits
s=open('actions.js').read()
s=s.replace('''const L2=LANG==="ckb"?"ckb":"ar"; const tl=x=>trTo(x,L2);''','''const L2=LANG==="ckb"?"ckb":"ar"; const tl=x=>trTo(x,L2,true);''')
open('actions.js','w').write(s)
f=open('features.js').read()
f=f.replace('''const lg=f.lg, t=s=>trTo(s,lg);''','''const lg=f.lg, t=s=>trTo(s,lg,true);''')
open('features.js','w').write(f)

h=open('shell.html').read()
def rh(o,n):
    global h
    assert h.count(o)==1,(o[:60]); h=h.replace(o,n)
rh('''  <label class="lang">''','''  <button class="icon-round num-btn" id="numBtn" data-act="nums" hidden aria-label="١٢٣ / 123" title="١٢٣ / 123">١٢٣</button>
  <label class="lang">''')
rh("/*ACTIONS*/\n","/*ACTIONS*/\n/*FEATURES2*/\n")
css=r'''
/* ---------- v7 ---------- */
:root{--c1:#0B5CAD;--c2:#C27A00}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--c1:#4A90DC;--c2:#C98A22} }
:root[data-theme="dark"]{--c1:#4A90DC;--c2:#C98A22}
.ctip{position:fixed;z-index:400;background:var(--ink);color:var(--surface);font-size:12px;padding:6px 9px;border-radius:6px;pointer-events:none;max-width:280px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.chip.bad{background:var(--danger-bg);color:var(--danger)} .chip.muted{background:var(--surface-2);color:var(--muted)}
.num-btn{font-size:12px;font-weight:700;width:auto;padding:0 10px;border-radius:17px} .num-btn.on{background:var(--ink);color:var(--surface)}
.ai-btn{background:linear-gradient(120deg,var(--accent),color-mix(in srgb,var(--accent) 60%,#7a4dd8));border-color:transparent}
.ai-check{border-top:3px solid var(--accent)} .ai-check.err{border-top-color:var(--danger);display:flex;justify-content:space-between;align-items:center;gap:10px}
.ai-load{display:flex;gap:10px;align-items:center;color:var(--muted)}
.ai-head{display:flex;gap:16px;align-items:center;margin-bottom:10px}
.score{display:flex;align-items:baseline;gap:2px;border-radius:12px;padding:8px 14px;background:var(--surface-2)} .score b{font-size:30px;font-weight:600} .score.ok b{color:var(--ok)} .score.warn b{color:var(--warn)} .score.bad b{color:var(--danger)}
.issues{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.issues li{display:flex;gap:10px;align-items:flex-start;padding:9px 10px;border:1px solid var(--line);border-radius:8px;border-inline-start-width:4px}
.issues .sev{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;min-width:58px}
.sev-high{border-inline-start-color:var(--danger)!important} .sev-high .sev{color:var(--danger)} .sev-medium{border-inline-start-color:var(--mark)!important} .sev-medium .sev{color:var(--warn)} .sev-low{border-inline-start-color:var(--line)} .sev-low .sev{color:var(--muted)}
.issues .fix{color:var(--muted);font-size:12.5px;margin-top:3px}
.act-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.act-list li{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px}
.act-dot{width:8px;height:8px;border-radius:50%;background:var(--accent);margin-top:6px;flex:none}
.tpl-row{margin:-4px 0 4px}
.status-hero{display:flex;gap:18px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:12px;animation:rise .38s ease both}
.ring{--p:0;width:96px;height:96px;border-radius:50%;flex:none;display:grid;place-items:center;align-content:center;background:conic-gradient(var(--accent) calc(var(--p)*1%),var(--surface-2) 0);position:relative}
.ring::before{content:"";position:absolute;inset:9px;border-radius:50%;background:var(--surface)}
.ring b,.ring span{position:relative} .ring b{font-size:22px;font-weight:600;line-height:1} .ring span{font-size:11px;color:var(--muted)}
.ring.big{width:120px;height:120px} .ring.big b{font-size:30px}
.sh-txt p{margin:4px 0}
.gantt{display:flex;flex-direction:column;min-width:0;overflow-x:auto}
.g-head,.g-row{display:grid;grid-template-columns:minmax(260px,330px) minmax(380px,1fr);gap:12px;align-items:center}
.g-head{border-bottom:1px solid var(--line);padding-bottom:6px}
.g-head .g-r{position:relative;height:18px} .g-head .g-r span{position:absolute;top:0;font-size:11px;color:var(--muted);white-space:nowrap}
.g-row{padding:8px 0;border-bottom:1px dashed var(--line)}
.g-l b{font-size:13px;display:block;margin-bottom:4px}
.g-ctl{display:flex;gap:5px;align-items:center;flex-wrap:wrap} .g-ctl input{width:auto;padding:4px 6px;font-size:12px} .g-ctl input[type=number]{width:58px}
.g-r{position:relative;height:28px;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/12 - 1px),var(--line) calc(100%/12 - 1px) calc(100%/12))}
.g-bar{position:absolute;top:6px;height:16px;border-radius:4px;background:color-mix(in srgb,var(--c1) 28%,var(--surface));border:1px solid var(--c1);overflow:hidden;cursor:default}
.g-bar i{display:block;height:100%;background:var(--c1)}
.g-today{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--danger)}
.charts2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:18px}
.chart{margin:0;min-width:0} .chart figcaption{font-weight:600;font-size:13px;margin-bottom:4px} .chart svg{width:100%;height:auto;display:block;overflow:visible}
.chart .grid{stroke:var(--line);stroke-width:1} .chart .base{stroke:var(--muted);stroke-width:1}
.chart .ax{fill:var(--muted);font-size:11px;font-family:var(--f-mono)} .chart .ax.lbl{fill:var(--ink);font-family:var(--f-body)} .chart .dl{fill:var(--ink);font-family:var(--f-body);font-weight:600}
.chart .bar{fill:var(--c1)} .chart .hit{fill:transparent} .chart g:hover .bar{opacity:.8}
.chart .l1{fill:none;stroke:var(--c1);stroke-width:2} .chart .l2{fill:none;stroke:var(--c2);stroke-width:2} .chart .pt2{fill:var(--c2);stroke:var(--surface);stroke-width:2}
.chart .legend{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted);margin-bottom:4px}
.chart .legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-inline-start:6px} .lg-c1{background:var(--c1)} .lg-c2{background:var(--c2)}
.stat-cta{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:6px;border:1px dashed var(--line);border-radius:8px;padding:16px}
.diary{display:flex;flex-direction:column;gap:12px}
.d-txt{white-space:pre-wrap;margin:0 0 8px} .d-iss{white-space:pre-wrap;margin:0 0 8px;color:var(--warn)}
.ph-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:6px}
.ph{position:relative;aspect-ratio:4/3;border-radius:8px;overflow:hidden;border:1px solid var(--line);background:var(--surface-2);padding:0;cursor:zoom-in;max-width:100%}
.ph img{width:100%;height:100%;object-fit:cover;display:block} .ph.pend{display:grid;place-items:center;font-size:11px;color:var(--muted);cursor:default}
.ph>button{position:absolute;top:4px;inset-inline-end:4px;border:0;border-radius:50%;width:22px;height:22px;background:rgba(0,0,0,.6);color:#fff;cursor:pointer}
.ph-big{width:100%;border-radius:8px}
textarea{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:7px 9px;width:100%;color:var(--ink);font:inherit}
/* site mode */
.sm{max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.sm-top{display:flex;gap:16px;align-items:center} .sm-top h2{font-size:22px}
.sm-photo{display:flex;gap:12px;align-items:center;justify-content:center;background:var(--accent);color:var(--accent-ink);border-radius:14px;padding:18px;font-size:17px;cursor:pointer;box-shadow:0 8px 22px rgba(11,92,173,.25)} .sm-photo span{font-size:26px}
.sm-h{font-size:15px;margin:6px 0 0}
.sm-trades{display:flex;flex-direction:column;gap:10px}
.sm-t{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.sm-tn{display:flex;justify-content:space-between;margin-bottom:6px} .sm-tn .num{font-size:18px;font-weight:600;color:var(--accent)}
.sm-t input[type=range]{width:100%;height:32px;accent-color:var(--accent)}
.sm-rooms{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sm-r{display:flex;flex-direction:column;gap:2px;align-items:flex-start;padding:14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);font-size:15px;font-weight:600;cursor:pointer;color:var(--ink)} .sm-r span{font-size:12px;color:var(--muted);font-weight:400} .sm-r.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-2)}
.sm-meas{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:12px}
.sm-in{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px} .sm-in label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)} .sm-in input{font-size:20px;padding:12px 10px;text-align:center}
.sm-step{display:flex;align-items:center;gap:14px;font-size:16px} .sm-step span{flex:1} .sm-step button{width:48px;height:48px;border-radius:50%;border:1px solid var(--line);background:var(--surface-2);font-size:24px;cursor:pointer;color:var(--ink)} .sm-step b{min-width:30px;text-align:center;font-size:20px}
.sm-exit{align-self:center;margin-top:8px}
@media (max-width:560px){ .status-hero{flex-direction:column;align-items:flex-start} .g-head,.g-row{grid-template-columns:200px 360px} }
'''
rh("@media (max-width:900px){",css+"\n@media (max-width:900px){")
open('shell.html','w').write(h)
b=open('build.py').read()
if 'features2' not in b:
    b=b.replace("('/*ACTIONS*/','actions.js')","('/*ACTIONS*/','actions.js'),('/*FEATURES2*/','features2.js')"); open('build.py','w').write(b)
